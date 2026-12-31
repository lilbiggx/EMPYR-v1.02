export const FIRST_SAVE_STAT_CAP = 1500;
export const STAT_GROWTH_PER_HOUR = 0.25;
export const SEASON_POINTS_PER_HOUR = 300;
export const MAX_SAVE_BYTES = 700_000;
const MAX_CREW = 60, MAX_STAT = 9999, MAX_LEVEL = 1000, LEDGER_MAX = 60;
const n = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
const big = (v) => { try { return BigInt(String(v ?? "0").split(".")[0] || "0"); } catch { return 0n; } };
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
function stripDangerousKeys(val, depth = 0) {
  if (depth > 24) throw Object.assign(new Error("Save structure too deep"), { code: 400 });
  if (!val || typeof val !== "object") return val;
  if (Array.isArray(val)) return val.map((item) => stripDangerousKeys(item, depth + 1));
  const clean = {};
  for (const [k, v] of Object.entries(val)) {
    if (DANGEROUS_KEYS.has(k)) continue;
    clean[k] = stripDangerousKeys(v, depth + 1);
  }
  return clean;
}
export function growCap(prev, hours) {const h = Math.max(0, Math.min(48, hours)); return Math.floor(prev * (1 + STAT_GROWTH_PER_HOUR * h) + 150 * h + 50);}
export function guardSave(engine, incoming, state, nowMs, uid) {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) throw Object.assign(new Error("Bad save"), { code: 400 });
  const save = stripDangerousKeys(incoming);
  const nowSec = Math.floor(nowMs / 1000);
  engine.migratePlayer(save, nowSec);
  engine.sanitizePlayer(save);
  const notes = [];
  if (save.level > MAX_LEVEL) { save.level = MAX_LEVEL; notes.push("level"); }
  if (Array.isArray(save.crew) && save.crew.length > MAX_CREW) { save.crew = save.crew.slice(0, MAX_CREW); notes.push("crew"); }
  for (const c of save.crew || []) for (const k of Object.keys(c.stats || {})) if (c.stats[k] > MAX_STAT) { c.stats[k] = MAX_STAT; notes.push("stats"); }
  for (const k of Object.keys(save.boss_stats || {})) if (save.boss_stats[k] > MAX_STAT) { save.boss_stats[k] = MAX_STAT; notes.push("stats"); }
  const st = { ...(state || {}) };
  let adjusted = notes.length > 0;
  const applied = new Set([...(Array.isArray(save.server_applied) ? save.server_applied : []), ...(Array.isArray(save.seen_pvp_raids) ? save.seen_pvp_raids : [])]);
  const ledger = Array.isArray(st.ledger) ? st.ledger.slice(-LEDGER_MAX) : [];
  for (const e of ledger) {
    if (e.applied || applied.has(e.id)) { e.applied = true; continue; }
    for (const k of ["dirty", "clean"]) {
      const d = Math.floor(n(e[k]));
      if (!d) continue;
      let v = big(save[k]) + BigInt(d);
      if (v < 0n) { // pay what's missing from the other balance, never below zero
        const other = k === "dirty" ? "clean" : "dirty";
        const ov = big(save[other]) + v; save[other] = String(ov < 0n ? 0n : ov); v = 0n;
      }
      save[k] = String(v);
    }
    (save.server_applied ||= []).push(e.id);
    e.applied = true; adjusted = true;
  }
  if (Array.isArray(save.server_applied) && save.server_applied.length > 100) save.server_applied = save.server_applied.slice(-100);
  st.ledger = ledger.filter((e) => !e.applied || nowMs - n(e.at) < 14 * 86400_000);
  const hours = st.verifiedAt ? (nowMs - n(st.verifiedAt)) / 3600_000 : 0;
  const rawP = Math.floor(n(engine.calcPower(save, nowSec))), rawD = Math.floor(n(engine.calcDefence(save)));
  const rentAllow = Math.max(0, Math.min(1200, Math.floor(n(st.rentAllowance, 0))));
  const capP = (st.verifiedAt ? growCap(n(st.verifiedPower, 50), hours) : FIRST_SAVE_STAT_CAP) + rentAllow;
  const capD = (st.verifiedAt ? growCap(n(st.verifiedDefence, 50), hours) : FIRST_SAVE_STAT_CAP) + rentAllow;
  st.verifiedPower = Math.max(10, Math.min(rawP, capP));
  st.verifiedDefence = Math.max(10, Math.min(rawD, capD));
  st.verifiedAt = nowMs;
  st.rentAllowance = 0;
  if (save.season && typeof save.season === "object") {
    const pts = Math.max(0, Math.floor(n(save.season.points)));
    const sameSeason = st.seasonId === save.season.id;
    const allowed = sameSeason ? n(st.seasonPoints) + n(st.seasonAllowance) + Math.ceil(SEASON_POINTS_PER_HOUR * Math.max(hours, 0)) + 100 : 5000 + n(st.seasonAllowance);
    const finalPts = Math.min(pts, allowed);
    if (finalPts !== pts) { save.season.points = finalPts; adjusted = true; notes.push("season"); }
    st.seasonId = save.season.id; st.seasonPoints = finalPts; st.seasonAllowance = 0;
  }
  const dirty = big(save.dirty), clean = big(save.clean);
  const lvl = Math.floor(n(save.level, 1));
  const MAX_SHIELD_SEC = 4 * 3600 + 300;
  const rawShieldSec = Math.max(0, Math.floor(n(save.shield_until)));
  const maxAllowedShieldSec = nowSec + MAX_SHIELD_SEC;
  const shieldSec = Math.min(rawShieldSec, maxAllowedShieldSec);
  if (shieldSec !== rawShieldSec) {
    save.shield_until = shieldSec;
    adjusted = true;
    notes.push("shield");
  }
  const profile = {
    uid,
    isPublic: true,
    name: String(save.name || "Accra Boss").slice(0, 40),
    displayName: String(save.name || "Accra Boss").slice(0, 40),
    district: String(save.district || "dockside").slice(0, 24),
    level: lvl,
    power: st.verifiedPower,
    defence: st.verifiedDefence,
    vaultCap: Math.floor(n(engine.vaultCap(save), 5000)),
    dirty: String(dirty),
    nw_score: Number(dirty + clean) + lvl * 2500,
    season_points: Math.floor(n(save.season?.points)),
    prestige_count: Math.floor(n(save.prestige?.count)),
    shieldUntil: shieldSec > 0 ? shieldSec * 1000 : 0,
    lastActive: nowMs,
  };
  return { save, state: st, profile, adjusted, notes: [...new Set(notes)] };
}
export function profileChanged(prev, next, nowMs) {
  if (!prev) return true;
  if (nowMs - n(prev.lastActive) > 600_000) return true;
  for (const k of ["name", "district", "level", "power", "defence", "vaultCap", "season_points", "prestige_count", "shieldUntil"]) if (prev[k] !== next[k]) return true;
  const pd = n(prev.dirty), nd = n(next.dirty);
  return Math.abs(pd - nd) > Math.max(10_000, pd * 0.05);
}
