import { DISTRICTS } from "../data/gameData";
export const SIMULATED_PLAYER_COUNT = 15000;
export interface SimLeaderboardRow {
  id: string;
  rank: number;
  name: string;
  syndicate?: string;
  title?: string;
  level: number;
  district: string;
  power: number;
  defence: number;
  nw_score: number;
  season: { points: number };
  prestige: { count: number };
  wins?: number;
  lastActive: number;
  isOnline: boolean;
  isRealPlayer?: boolean;
  isSimulated?: boolean;
  me: boolean;
  trend: number;
  shieldUntil?: number;
  minigames_score?: number;
  dividerBefore?: boolean;
  dividerLabel?: string;
}
export interface LiveActivityEvent {
  id: string;
  actor: string;
  district: string;
  action: string;
  agoText: string;
}
export interface CompetitiveLeaderboardResult {
  rows: SimLeaderboardRow[];
  totalSyndicates: number;
  simulatedCount: number;
  realPlayerCount: number;
  onlineCount: number;
  myRank: number;
  percentile: number;
  bracketTitle: string;
  liveFeed: LiveActivityEvent[];
}
const DISTRICT_IDS = DISTRICTS.map((d) => d.id);
const APEX_LEGENDS = [
  { name: "Oheneba Kofi", syndicate: "Golden Stool Cartel", district: "airport" },
  { name: "Mama Gold", syndicate: "Sanso Tarmac Connect", district: "airport" },
  { name: "Ghost Fiifi", syndicate: "Cantonments Shadow", district: "cantonments" },
  { name: "Alhaji Simba", syndicate: "Zongo Lions Sovereign", district: "zongo" },
  { name: "Nana Prempeh IX", syndicate: "Black Star Syndicate", district: "cantonments" },
  { name: "Madam Silk", syndicate: "Osu Velvet Cell", district: "osu" },
  { name: "Nii Armah Bullion", syndicate: "Obuasi Mint Baron", district: "dockside" },
  { name: "Blade Selasi", syndicate: "Labadi Reef Sharks", district: "osu" },
  { name: "Iron Kwame", syndicate: "Circle Overpass Kings", district: "circle" },
  { name: "Dada Boateng", syndicate: "Sanso Ridge Sovereign", district: "cantonments" },
  { name: "Empress Abena", syndicate: "Boete Rail Trust", district: "dockside" },
  { name: "General Mensah", syndicate: "Ridge Command Unit", district: "airport" },
  { name: "Bantama Waleed", syndicate: "Zongo Vanguard", district: "zongo" },
  { name: "Kpakpa Red", syndicate: "Tutuka Raiders", district: "circle" },
  { name: "Torgbui Razor", syndicate: "Anyinam Iron Fist", district: "dockside" },
];
const FIRST_POOL = [
  "Kwame", "Kofi", "Kojo", "Yaw", "Kwabena", "Kwaku", "Fiifi", "Ebo", "Nii", "Ato",
  "Kweku", "Edem", "Selasi", "Keli", "Mawuli", "Elorm", "Torgbui", "Papa", "Nana", "Okyeame",
  "Ama", "Abena", "Akosua", "Adjoa", "Akua", "Yaa", "Afia", "Efua", "Esi", "Mansa",
  "Dede", "Adoley", "Korkor", "Sika", "Dzifa", "Enyonam", "Gifty", "Serwaa", "Naa", "Narkie",
];
const LAST_POOL = [
  "Mensah", "Appiah", "Boateng", "Osei", "Owusu", "Acheampong", "Baffour", "Darko", "Amoah", "Asante",
  "Quaye", "Quartey", "Lartey", "Tagoe", "Addo", "Tetteh", "Aryee", "Lamptey", "Ocansey", "Annan",
  "Alhassan", "Iddrisu", "Sulemana", "Mahama", "Yakubu", "Ziblim", "Agbo", "Dzokoto", "Kuma", "Banson",
];
const CLAN_POOL = ["Syndicate", "Cartel", "Connect", "Crew", "Kings", "Vanguard", "Runners", "Trust", "Lions", "Sharks", "Barons", "Outlaws", "Enforcers", "Network", "Order", "Watch",];
const EPITHET_POOL = ["Gold", "Blackstar", "Red", "Shadow", "Iron", "Viper", "Slick", "Heavy", "Bullion", "Turbo", "Ghost", "Velvet", "Swift", "Crown", "Razor", "Midnight",];
function hashU32(x: number): number {
  let h = (x + 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
export function getBracketTitle(rank: number, total: number): string {
  if (rank === 1) return "Supreme Sovereign (#1)";
  if (rank <= 3) return "Apex Podium Trio";
  if (rank <= 15) return "Accra High Council";
  if (rank <= 100) return "Top 100 Inner Syndicate";
  if (rank <= 500) return "Underboss Elite";
  if (rank <= 2000) return "District Enforcer";
  if (rank <= 6000) return "Block Captain";
  if (rank <= 11000) return "Hustle Contender";
  if (rank <= total) return "Street Runner";
  return "Rookie Hustler";
}
function simPlayProgress(nowMs: number): { monthFactor: number; tickBucket: number } {
  const d = new Date(nowMs);
  const startMonth = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  const nextMonth = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  const frac = Math.min(1, Math.max(0, (nowMs - startMonth) / Math.max(1, nextMonth - startMonth)));
  return {
    monthFactor: 0.9 + frac * 0.24,
    tickBucket: Math.floor(nowMs / 60000), // advances every 60s
  };
}
function baseCurveScore(idx: number, poolMax: number, scope: string, monthFactor: number): number {
  const t = Math.min(1, Math.max(0, idx / Math.max(1, poolMax - 1)));
  if (scope === "power") {
    const raw = 14 + 6820 * Math.pow(1 - t, 15.5) + 1450 * Math.pow(1 - t, 5.2) * 0.45 + 195 * Math.pow(1 - t, 1.6) + 12 * (1 - t);
    return Math.max(12, Math.round(raw * (0.94 + (monthFactor - 0.9) * 0.55)));
  }
  if (scope === "season") {const raw = 15 + 999_000_000_000_000 * Math.pow(1 - t, 200.0) + 28000 * Math.pow(1 - t, 5.8) * 0.45 + 3600 * Math.pow(1 - t, 2.0) + 120 * (1 - t); return Math.max(10, Math.round(raw));}
  if (scope === "minigames") {
    const raw = 200 + 250_000 * Math.pow(1 - t, 14.0) + 45_000 * Math.pow(1 - t, 5.0) * 0.5 + 8_000 * Math.pow(1 - t, 1.8) + 350 * (1 - t);
    return Math.max(200, Math.round(raw * (0.94 + (monthFactor - 0.9) * 0.55)));
  }
  const raw = 8500 + 999_000_000_000_000 * Math.pow(1 - t, 200.0) + 800_000_000 * Math.pow(1 - t, 12.0) * 0.45 + 60_000_000 * Math.pow(1 - t, 4.0) * 0.35 + 1_500_000 * Math.pow(1 - t, 1.8) + 60000 * (1 - t);
  return Math.max(5000, Math.round(raw));
}
export function buildSimPlayer(
  idx: number,
  poolSize: number,
  scope: string,
  nowMs: number,
  forcedDistrict?: string
): SimLeaderboardRow {
  const { monthFactor, tickBucket } = simPlayProgress(nowMs);
  const scopeSalt = scope === "power" ? 4999 : scope === "season" ? 9973 : scope === "minigames" ? 7919 : 1;
  const swapPhase = Math.floor(tickBucket / 2);
  const localJitter = idx >= 3 && idx < poolSize - 2 ? ((hashU32(idx * 97 + swapPhase * 31) % 3) - 1) : 0;
  const swappedIdx = Math.max(0, Math.min(SIMULATED_PLAYER_COUNT - 1, idx + localJitter));
  const identityIdx = swappedIdx < APEX_LEGENDS.length ? swappedIdx : APEX_LEGENDS.length + ((swappedIdx * scopeSalt + 137) % (SIMULATED_PLAYER_COUNT - APEX_LEGENDS.length));
  const h1 = hashU32(identityIdx * 7919 + 17);
  const h2 = hashU32(identityIdx * 3571 + 91 + swapPhase);
  const hLive = hashU32(identityIdx * 613 + tickBucket);
  const legend = identityIdx < APEX_LEGENDS.length ? APEX_LEGENDS[identityIdx] : null;
  const district = forcedDistrict || legend?.district || DISTRICT_IDS[h1 % DISTRICT_IDS.length];
  const distMeta = DISTRICTS.find((d) => d.id === district) || DISTRICTS[0];
  let displayName: string;
  let syndicateName: string;
  if (legend) {displayName = `${legend.name} (${legend.syndicate})`; syndicateName = legend.syndicate;} else {
    const f = FIRST_POOL[h1 % FIRST_POOL.length];
    const l = LAST_POOL[(h1 >>> 8) % LAST_POOL.length];
    const clanWord = CLAN_POOL[(h1 >>> 16) % CLAN_POOL.length];
    const epi = EPITHET_POOL[(h1 >>> 22) % EPITHET_POOL.length];
    const useEpithet = h1 % 3 === 0;
    const prefix = distMeta.name.split(" ")[0];
    syndicateName = useEpithet ? `${epi} ${prefix} ${clanWord}` : `${prefix} ${clanWord}`;
    displayName = `${f} ${l} (${syndicateName})`;
  }
  const nw =
    scope === "national" || scope === "district"
      ? baseCurveScore(idx, poolSize, "national", monthFactor)
      : baseCurveScore(Math.min(poolSize - 1, Math.floor((idx * 0.72 + (h1 % 350)) % poolSize)), poolSize, "national", monthFactor);
  const pwr = scope === "power" ? baseCurveScore(idx, poolSize, "power", monthFactor) : baseCurveScore(Math.min(poolSize - 1, Math.floor((idx * 0.85 + (h1 % 420)) % poolSize)), poolSize, "power", monthFactor);
  const sPts = scope === "season" ? baseCurveScore(idx, poolSize, "season", monthFactor) : baseCurveScore(Math.min(poolSize - 1, Math.floor((idx * 0.88 + (h1 % 390)) % poolSize)), poolSize, "season", monthFactor);
  const mgScore =
    scope === "minigames" ? baseCurveScore(idx, poolSize, "minigames", monthFactor) : baseCurveScore(Math.min(poolSize - 1, Math.floor((idx * 0.82 + (h1 % 310)) % poolSize)), poolSize, "minigames", monthFactor);
  const t = idx / Math.max(1, poolSize - 1);
  const level = Math.max(1, Math.min(75, Math.round(72 * Math.pow(1 - t, 3.2) + 2 + (h1 % 4))));
  const prestigeCount = idx < 15 ? Math.max(2, 8 - Math.floor(idx / 2)) : idx < 250 ? 2 : idx < 1500 ? 1 : 0;
  const def = Math.max(12, Math.round(pwr * (0.78 + ((h1 % 45) / 100))));
  const activeThreshold = idx < 200 ? 22 : 10;
  const isOnline = (hLive % 100) < activeThreshold;
  const trendRoll = hLive % 11;
  const trend = trendRoll <= 3 ? 1 : trendRoll <= 5 ? -1 : 0;
  return {
    id: `sim_${scope}_${idx}`,
    rank: idx + 1,
    name: displayName,
    syndicate: syndicateName,
    title: getBracketTitle(idx + 1, poolSize),
    level,
    district,
    power: pwr,
    defence: def,
    nw_score: nw,
    season: { points: sPts },
    prestige: { count: prestigeCount },
    wins: Math.max(1, Math.round((1 - t) * 280 + (h2 % 18))),
    lastActive: nowMs - (isOnline ? (hLive % 120) * 1000 : ((hLive % 60) + 5) * 60000),
    isOnline,
    isRealPlayer: false,
    isSimulated: true,
    me: false,
    trend,
    minigames_score: mgScore,
  };
}
function scoreOfRow(row: { nw_score?: number; power?: number; season?: { points?: number }; minigames_score?: number }, scope: string): number {
  if (scope === "season") return Number(row.season?.points || 0);
  if (scope === "power") return Number(row.power || 0);
  if (scope === "minigames") return Number(row.minigames_score || 0);
  return Number(row.nw_score || 0);
}
function findSimInsertIndex(targetScore: number, poolSize: number, scope: string, nowMs: number, forcedDistrict?: string): number {
  let lo = 0;
  let hi = poolSize;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const row = buildSimPlayer(mid, poolSize, scope, nowMs, forcedDistrict);
    const s = scoreOfRow(row, scope);
    if (s > targetScore) {lo = mid + 1;} else {hi = mid;}
  }
  return lo;
}
export function generateSimulatedActivityFeed(
  scope: string,
  myDistrict: string,
  nowMs: number = Date.now()
): LiveActivityEvent[] {
  const bucket = Math.floor(nowMs / 45000);
  const actionsByScope: Record<string, string[]> = {
    national: ["laundered GH₵18.4M via Forex Bureau", "cleared a Sanso Airfield Vault Payout (+GH₵34.2M)", "upgraded Commercial Fronts to LV 9", "seized cargo container profits (+GH₵12.8M)",],
    district: ["overtook +3 rivals in local turf wealth", "opened a new Front Operation on High St", "cashed out Black Market Street Hustles", "completed Syndicate Vault expansion",],
    season: ["won a Ranked Turf Clash (+240 Season Pts)", "surged +4 ranks into the upper bracket", "defeated a rival District Enforcer (+185 pts)", "completed a Season League Bounty run",],
    power: ["equipped Obsidian Heavy Rifle (+120 PWR)", "promoted 2 Enforcers to Level 25", "constructed Weapons Armory (+185 PWR)", "trained Mercenary Strike Squad",],
  };
  const verbs = actionsByScope[scope] || actionsByScope.national;
  return Array.from({ length: 4 }, (_, i) => {
    const h = hashU32(bucket * 131 + i * 977 + scope.length * 37);
    const rankSample = (h % 450) + (i === 0 ? 1 : 25);
    const sim = buildSimPlayer(rankSample, SIMULATED_PLAYER_COUNT, scope, nowMs, scope === "district" ? myDistrict : undefined);
    const distName = DISTRICTS.find((d) => d.id === sim.district)?.name || sim.district;
    return {id: `feed_${bucket}_${i}`, actor: `${sim.name.split(" (")[0]} (#${rankSample + 1})`, district: distName, action: verbs[(h >>> 4) % verbs.length], agoText: i === 0 ? "Just now" : `${i * 1 + (h % 2)}m ago`,};
  });
}
export function buildCompetitiveLeaderboard(
  scope: string,
  realPlayers: SimLeaderboardRow[],
  currentPlayerDistrict = "dockside",
  nowMs: number = Date.now()
): CompetitiveLeaderboardResult {
  const isDistrict = scope === "district";
  const simPoolSize = isDistrict ? Math.floor(SIMULATED_PLAYER_COUNT / DISTRICT_IDS.length) : SIMULATED_PLAYER_COUNT;
  const forcedDist = isDistrict ? currentPlayerDistrict : undefined;
  const filteredReal = (realPlayers || []) .filter((r) => !isDistrict || r.district === currentPlayerDistrict) .map((r) => ({ ...r, isRealPlayer: true, isSimulated: false }));
  const sortedReal = [...filteredReal].sort((a, b) => scoreOfRow(b, scope) - scoreOfRow(a, scope));
  const realWithGlobalRank = sortedReal.map((rp, rIdx) => {
    const sc = scoreOfRow(rp, scope);
    const simIdx = findSimInsertIndex(sc, simPoolSize, scope, nowMs, forcedDist);
    return {...rp, simInsertIdx: simIdx, rank: simIdx + rIdx + 1,};
  });
  const meReal = realWithGlobalRank.find((r) => r.me);
  const myRank = meReal ? meReal.rank : simPoolSize + realWithGlobalRank.length;
  const mySimIdx = meReal ? meReal.simInsertIdx : simPoolSize;
  const totalSyndicates = simPoolSize + realWithGlobalRank.length;
  const rowMap = new Map<string, SimLeaderboardRow>();
  const insertSimWindow = (fromIdx: number, toIdx: number) => {
    const a = Math.max(0, fromIdx);
    const b = Math.min(simPoolSize - 1, toIdx);
    for (let idx = a; idx <= b; idx++) {
      const simRow = buildSimPlayer(idx, simPoolSize, scope, nowMs, forcedDist);
      const strongerRealAhead = realWithGlobalRank.filter((r) => r.simInsertIdx <= idx).length;
      simRow.rank = idx + 1 + strongerRealAhead;
      rowMap.set(simRow.id, simRow);
    }
  };
  insertSimWindow(0, 14);
  if (mySimIdx > 10) {insertSimWindow(mySimIdx - 5, mySimIdx + 3);}
  for (const r of realWithGlobalRank) {const { simInsertIdx: _ignore, ...cleanRow } = r; rowMap.set(cleanRow.id, cleanRow);}
  const combined = Array.from(rowMap.values()).sort((a, b) => {if (a.rank !== b.rank) return a.rank - b.rank; return scoreOfRow(b, scope) - scoreOfRow(a, scope);});
  for (let i = 1; i < combined.length; i++) {
    if (combined[i].rank - combined[i - 1].rank > 1) {
      combined[i] = {...combined[i], dividerBefore: true, dividerLabel: `${(combined[i].rank - combined[i - 1].rank - 1).toLocaleString()} Syndicates Ranked Between #${combined[i - 1].rank} and #${combined[i].rank}`,};
    }
  }
  const { tickBucket } = simPlayProgress(nowMs);
  const simOnlineCount = Math.round(simPoolSize * (0.095 + ((tickBucket % 19) * 0.001)));
  const realOnlineCount = realWithGlobalRank.filter((r) => r.isOnline).length;
  const percentile = Math.max(0.01, Math.min(100, Number(((myRank / Math.max(1, totalSyndicates)) * 100).toFixed(myRank < 150 ? 2 : 1))));
  return {
    rows: combined,
    totalSyndicates,
    simulatedCount: simPoolSize,
    realPlayerCount: realWithGlobalRank.length,
    onlineCount: simOnlineCount + realOnlineCount,
    myRank,
    percentile,
    bracketTitle: getBracketTitle(myRank, totalSyndicates),
    liveFeed: generateSimulatedActivityFeed(scope, currentPlayerDistrict, nowMs),
  };
}
export function getSimulatedDistrictTurfLeaders(nowMs: number = Date.now()) {
  const distPool = Math.floor(SIMULATED_PLAYER_COUNT / DISTRICT_IDS.length);
  const out: Record<string, { boss: string; syndicate: string; basePts: number; power: number }> = {};
  DISTRICT_IDS.forEach((did, idx) => {
    const topSim = buildSimPlayer(idx, distPool, "season", nowMs, did);
    const districtPts = Math.round(6200 + (6 - idx) * 2950 + (topSim.season?.points || 0) * 0.14);
    const districtPow = Math.max(280, Math.round(420 + (6 - idx) * 195 + (topSim.power || 0) * 0.08));
    out[did] = {boss: topSim.name.split(" (")[0], syndicate: topSim.syndicate || `${did} Cartel`, basePts: districtPts, power: districtPow,};
  });
  return out;
}
export interface SimPvpTarget {
  uid: string;
  name: string;
  district: string;
  level: number;
  power: number;
  defence: number;
  dirtyCash: number;
  vaultCap: number;
  unprotectedCash: number;
  shieldUntil: number;
  lastActive: number;
  isShielded: boolean;
  isSimulated: true;
}
const SIM_PVP_OFFLINE_MINS = [14, 27, 46, 82, 135, 210];
const SIM_PVP_DEF_MULT = [0.68, 0.84, 0.96, 1.08, 1.24, 1.42];
const SIM_PVP_UNPROTECTED_MULT = [0.65, 0.9, 1.25, 1.65, 2.2, 2.9];
export function buildSimPvpTarget(targetUid: string, nowMs: number = Date.now()): SimPvpTarget | null {
  const m = /^sim_pvp_(\d+)_([0-5])$/.exec(String(targetUid || ""));
  if (!m) return null;
  const band = Math.max(1, Math.min(2000, Number(m[1])));
  const slot = Number(m[2]);
  const baseAtk = band * 25;
  const seed = hashU32(band * 97 + slot * 313 + 7421);
  const district = DISTRICT_IDS[seed % DISTRICT_IDS.length] || "dockside";
  const first = FIRST_POOL[seed % FIRST_POOL.length];
  const last = LAST_POOL[(seed >>> 6) % LAST_POOL.length];
  const ep = EPITHET_POOL[(seed >>> 12) % EPITHET_POOL.length];
  const clan = CLAN_POOL[(seed >>> 18) % CLAN_POOL.length];
  const name = slot % 2 === 0 ? `${first} ${last}` : `${ep} ${first} (${clan})`;
  const defence = Math.max(15, Math.round(baseAtk * SIM_PVP_DEF_MULT[slot] + ((seed % 11) - 5)));
  const power = Math.max(15, Math.round(defence * (0.95 + (seed % 17) * 0.01)));
  const level = Math.max(1, Math.min(250, Math.round(1 + band * 0.85 + slot * 0.5)));
  const vaultLvls = Math.min(12, Math.floor(band / 5) + (slot >= 4 ? 1 : 0));
  const vaultCap = 5000 + vaultLvls * 5000;
  const baseUnprotected = Math.round((4500 + band * 1450) * SIM_PVP_UNPROTECTED_MULT[slot]);
  const jitter = 0.92 + ((seed % 17) / 100);
  const unprotectedCash = Math.max(2500, Math.round(baseUnprotected * jitter));
  const dirtyCash = vaultCap + unprotectedCash;
  const minsAgo = SIM_PVP_OFFLINE_MINS[slot] + (seed % 19);
  const lastActive = nowMs - minsAgo * 60_000;
  return {uid: `sim_pvp_${band}_${slot}`, name, district, level, power, defence, dirtyCash, vaultCap, unprotectedCash, shieldUntil: 0, lastActive, isShielded: false, isSimulated: true,};
}
export function getSimPvpTargetsForPower(
  attackPower: number,
  count: number = 6,
  nowMs: number = Date.now()
): SimPvpTarget[] {
  const safeAtk = Math.max(25, Math.round(Number(attackPower) || 50));
  const band = Math.max(1, Math.min(2000, Math.round(safeAtk / 25)));
  const n = Math.max(1, Math.min(6, count));
  const out: SimPvpTarget[] = [];
  for (let slot = 0; slot < n; slot++) {const t = buildSimPvpTarget(`sim_pvp_${band}_${slot}`, nowMs); if (t) out.push(t);}
  return out;
}
