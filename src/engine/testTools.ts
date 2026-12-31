import { getRivalTierBucketLabel, pickRivalRaidUnit } from "../lib/archrivalSuccession";
import {
  type Player,
  type CrewMember,
  addCash,
  recordCash,
  ensurePlots,
  injureCrew,
  makeRivalEvent,
  logRivalEvent,
  xpNeeded,
  genCrew,
  migratePlayer,
  uid,
  makeArchCrisis,
  ledgerSummary,
  RIVAL_EVENT_TYPES,
  archRivalId,
  makeBattle,
  calcPower,
  triggerArrest,
  accruedPlot,
  tickPlayer,
  forceGlobalCityEvent,
  clearGlobalCityEvent,
  dayKey,
  recordHeatAudit,
  ensureCrewHp,
  syncCrewProgression,
  awardCrewCombatXp,
  getHeistDailyRepeatInfo,
  recordHeistDailyRun,
  getMethlabSiteConfig,
  crewCapLimit,
} from "./gameEngine";
import {
  HUSTLE_MAP,
  FRONT_MAP,
  MANSION_FACILITIES,
  HEISTS,
  ARCHETYPES,
  RIVALS,
  RIVAL_MAP,
  HEIST_EVENTS,
  TRAFFICKING_ROUTES,
  ROBBERIES,
  METHLAB_PRODUCTS,
  WORKSHOP_PRODUCTS,
} from "../data/gameData";
import { LUXURY_MAP } from "../data/luxury";
import {
  CITY_ERA_ORDER,
  ERA_MODIFIERS,
  DISTRICT_ORDER,
  INITIAL_RIVAL_DONS,
  LOCKDOWN_TRIGGER_HEAT,
  LOCKDOWN_CLEAR_HEAT,
  POWER_VACUUM_TICKS,
  ensureWorldSimState,
  stepWorldSimTick,
  pushYamMessage,
  triggerRivalPowerVacuum,
} from "./WorldSimEngine";
import {
  SIDE_BIZ_SPECS,
  ensureSideBusinesses,
  ensureWorkshopSite,
  buildDefaultSideBiz,
  type SideBizKey,
} from "./sideBusinesses";
import { selectCrewPerkNode, getCrewSkillTree } from "./crewProgression";
import { repairPlayerSave } from "./saveAudit";
import { normalizeHour, normalizeWeather, computeWorldAtmosphereModifiers } from "./worldAtmosphereMods";
import type { CityEraId, DistrictId, VisiblePlotType } from "../types/worldSim";

const num = (v: any, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clampI = (v: any, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.floor(num(v))));
const log = (p: Player, now: number, msg: string) => {
  p.log = p.log || [];
  p.log.unshift({ t: now, msg: `[TEST] ${msg}`, kind: "info" });
};

function cashTo(p: Player, now: number, cur: "dirty" | "clean", target: bigint, why: string) {
  const delta = target - BigInt(p[cur] || "0");
  if (delta === 0n) return 0;
  addCash(p, cur, delta);
  recordCash(p, now, Number(delta), cur, "TEST", why);
  return Number(delta);
}

export const TEST_OPS = [
  "tick",
  "economy",
  "land",
  "hustle",
  "front",
  "facility",
  "cooldown",
  "finish_timers",
  "reset_heist_limit",
  "heist_repeat",
  "collect_all_plots",
  "area_don_reset",
  "trigger_news",
  "rival_event",
  "crisis",
  "set_hate",
  "force_fight",
  "raid_now",
  "alliance_raid",
  "heist_event",
  "assassin_hit",
  "pass_xp",
  "fight_now",
  "arrest",
  "injure",
  "heal",
  "add_crew",
  "crew_xp",
  "edit_crew",
  "crew_perk",
  "combat_xp",
  "side_biz",
  "site_facility",
  "world_atmo",
  "heat_log",
  "repair_save",
  "grant_item",
  "refresh_boutique",
  "migrate",
  "ledger",
  "global_event",
  "worldsim",
] as const;

export function runTestTool(p: Player, op: string, a: any, now: number): any {
  switch (op) {
    case "tick": {
      tickPlayer(p, now);
      log(p, now, "Triggered manual game tick");
      return { ok: true };
    }
    case "economy": {
      const mode = a.mode === "add" ? "add" : "set";
      const out: any = {};
      (["dirty", "clean"] as const).forEach((cur) => {
        if (a[cur] === undefined || a[cur] === "") return;
        let v: bigint;
        try {
          v = BigInt(String(a[cur]).replace(/[^0-9-]/g, "") || "0");
        } catch {
          throw new Error(`Bad ${cur} amount`);
        }
        const target = mode === "add" ? BigInt(p[cur] || "0") + v : v;
        out[cur] = cashTo(p, now, cur, target < 0n ? 0n : target, `Test tools: ${mode} ${cur} cash`);
      });
      if (a.respect !== undefined && a.respect !== "") {
        p.prestige = p.prestige || { count: 0, respect: 0 };
        p.prestige.respect = Math.max(0, Math.floor(mode === "add" ? (p.prestige.respect || 0) + num(a.respect) : num(a.respect)));
      }
      if (a.heat !== undefined && a.heat !== "") {
        const prevHeat = Math.max(0, Math.min(100, Number(p.heat || 0)));
        const nextHeat = clampI(mode === "add" ? prevHeat + num(a.heat) : a.heat, 0, 100);
        p.heat = nextHeat;
        p.heat_ts = now;
        if (nextHeat !== prevHeat) {
          recordHeatAudit(
            p,
            now,
            nextHeat - prevHeat,
            "TEST",
            `Test tools: ${mode} heat (${prevHeat} -> ${nextHeat})`,
            prevHeat,
            nextHeat,
            "test_tool"
          );
        }
      }
      if (a.level !== undefined && a.level !== "") {
        p.level = clampI(mode === "add" ? (p.level || 1) + num(a.level) : a.level, 1, 999);
        p.xp = 0;
      }
      if (a.xp !== undefined && a.xp !== "") {
        p.xp = Math.max(0, Math.floor(mode === "add" ? (p.xp || 0) + num(a.xp) : num(a.xp)));
        while (p.xp >= xpNeeded(p.level)) {
          p.xp -= xpNeeded(p.level);
          p.level += 1;
          p.skill_points = (p.skill_points || 0) + 1;
        }
      }
      if (a.points !== undefined && a.points !== "") {
        p.skill_points = Math.max(0, Math.floor(mode === "add" ? (p.skill_points || 0) + num(a.points) : num(a.points)));
      }
      log(
        p,
        now,
        `Economy ${mode}: ${Object.keys(a)
          .filter((k) => !["op", "mode"].includes(k) && a[k] !== "" && a[k] !== undefined)
          .join(", ")}`
      );
      return {
        dirty: p.dirty,
        clean: p.clean,
        respect: p.prestige?.respect || 0,
        heat: p.heat,
        level: p.level,
        xp: p.xp,
        points: p.skill_points,
        ...out,
      };
    }
    case "land": {
      const plots = ensurePlots(p);
      const ids = a.idx === "all" ? plots.map((x) => x.plotID) : [clampI(a.idx, 0, plots.length - 1)];
      ids.forEach((i) => {
        const pl = plots[i];
        if (!pl) return;
        if (a.action === "unlock") {
          pl.isUnlocked = true;
          if (!pl.hustleID) {
            pl.ts = 0;
            pl.bank = 0;
          }
        } else if (a.action === "lock" || a.action === "reset" || a.action === "clear") {
          if (pl.hustleID) {
            delete p.hustles?.[pl.hustleID];
            delete p.hustle_condition?.[pl.hustleID];
          }
          if (pl.frontID) {
            delete p.fronts?.[pl.frontID];
            delete p.front_condition?.[pl.frontID];
            delete p.front_assign?.[pl.frontID];
          }
          if (p.plot_hustle_managers?.[pl.plotID]) {
            delete p.plot_hustle_managers[pl.plotID];
          }
          pl.hustleID = null;
          pl.frontID = null;
          pl.building = null;
          pl.ts = 0;
          pl.bank = 0;
          if (a.action === "lock" || a.action === "reset") pl.isUnlocked = false;
        } else {
          throw new Error("Unknown land action");
        }
      });
      if (a.action === "reset" && a.idx === "all") (p as any).first_business_claimed = false;
      ensurePlots(p);
      log(p, now, `Land ${a.idx === "all" ? "all plots" : `plot ${ids[0] + 1}`}: ${a.action}`);
      return { plots: p.player_plots };
    }
    case "hustle": {
      const h = HUSTLE_MAP[a.id];
      if (!h) throw new Error("Unknown hustle");
      p.hustles = p.hustles || {};
      const lvl = clampI(a.lvl, 0, 25);
      if (lvl === 0) {
        delete p.hustles[a.id];
        delete p.hustle_condition?.[a.id];
        (p.player_plots || []).forEach((pl) => {
          if (pl.hustleID === a.id) {
            pl.hustleID = null;
            pl.ts = 0;
            pl.bank = 0;
          }
        });
      } else {
        if (!p.hustles[a.id]) {
          const plots = ensurePlots(p);
          const spot = plots.find((x) => x.isUnlocked && !x.hustleID && !x.frontID && !x.building) || plots.find((x) => !x.isUnlocked);
          if (!spot) throw new Error("All land plots are full: clear one first");
          spot.isUnlocked = true;
          spot.hustleID = a.id;
          spot.building = null;
          spot.ts = now;
          spot.bank = 0;
          spot.condition = 100;
          p.hustles[a.id] = { lvl, ts: now, bank: 0 } as any;
          p.hustle_condition = p.hustle_condition || {};
          p.hustle_condition[a.id] = 100;
          (p as any).first_business_claimed = true;
        } else {
          (p.hustles[a.id] as any).lvl = lvl;
        }
      }
      if (a.condition !== undefined && a.condition !== "" && lvl > 0) {
        p.hustle_condition = p.hustle_condition || {};
        p.hustle_condition[a.id] = clampI(a.condition, 0, 100);
      }
      ensurePlots(p);
      log(p, now, `${h.name} set to level ${lvl}`);
      return { id: a.id, lvl };
    }
    case "front": {
      const f = FRONT_MAP[a.id];
      if (!f) throw new Error("Unknown front");
      p.fronts = p.fronts || {};
      const lvl = clampI(a.lvl, 0, 50);
      if (lvl === 0) {
        delete p.fronts[a.id];
        delete p.front_condition?.[a.id];
        delete p.front_assign?.[a.id];
        (p.player_plots || []).forEach((pl) => {
          if (pl.frontID === a.id) pl.frontID = null;
        });
      } else {
        if (!p.fronts[a.id]) {
          (p as any).front_income_ts = (p as any).front_income_ts || {};
          (p as any).front_income_ts[a.id] = now;
          p.front_condition = p.front_condition || {};
          p.front_condition[a.id] = 100;
        }
        p.fronts[a.id] = lvl;
      }
      if (a.condition !== undefined && a.condition !== "" && lvl > 0) {
        p.front_condition = p.front_condition || {};
        p.front_condition[a.id] = clampI(a.condition, 0, 100);
      }
      log(p, now, `${f.name} set to level ${lvl}`);
      return { id: a.id, lvl };
    }
    case "facility": {
      const fac = MANSION_FACILITIES[a.id];
      if (!fac) throw new Error("Unknown facility");
      const lvl = clampI(a.lvl, 0, fac.max);
      p.facilities = p.facilities || {};
      p.facility_condition = p.facility_condition || {};
      if (lvl === 0) delete p.facilities[a.id];
      else {
        p.facilities[a.id] = lvl;
        if (p.facility_condition[a.id] === undefined) p.facility_condition[a.id] = 100;
      }
      if (a.condition !== undefined && a.condition !== "") p.facility_condition[a.id] = clampI(a.condition, 0, 100);
      log(p, now, `${fac.name} set to level ${lvl}`);
      return { id: a.id, lvl };
    }
    case "cooldown": {
      const cd: any = (p.cooldowns = p.cooldowns || { launder_until: 0, heist_until: 0, front: {} });
      cd.front = cd.front || {};
      cd.heist_by = cd.heist_by || {};
      cd.heist_set_at = cd.heist_set_at || {};
      cd.smuggling_by = cd.smuggling_by || {};
      cd.robbery_by = cd.robbery_by || {};
      const secs = Math.max(0, Math.floor(num(a.seconds)));
      const until = secs > 0 ? now + secs : 0;
      const k = String(a.kind || "all");
      const setMap = (m: Record<string, number>, key: string | undefined, all: string[], stamp?: Record<string, number>) => {
        (key ? [key] : all).forEach((id) => {
          if (until) {
            m[id] = until;
            if (stamp) stamp[id] = now;
          } else {
            delete m[id];
            if (stamp) delete stamp[id];
          }
        });
      };
      if (k === "all") {
        if (secs) throw new Error("Pick a single cooldown to set a time");
        cd.launder_until = 0;
        cd.heist_until = 0;
        cd.robbery_until = 0;
        cd.methlab_until = 0;
        cd.workshop_until = 0;
        cd.mining_until = 0;
        cd.farm_until = 0;
        cd.commodity_until = 0;
        cd.blackmail_until = 0;
        cd.front = {};
        cd.heist_by = {};
        cd.heist_set_at = {};
        cd.smuggling_by = {};
        cd.robbery_by = {};
        cd.ped_intel_until = 0;
        p.rival_cd = {};
        p.rival_hits_used = {};
        p.pvp_cd = 0;
        p.arrested_until = 0;
        (p.crew || []).forEach((c: any) => {
          c.injured_until = 0;
          c.combat_recovery = null;
        });
        Object.values(p.facility_sites?.methlab || {}).forEach((s: any) => {
          if (s) s.lockout_until = 0;
        });
        Object.values(p.facility_sites?.workshop || {}).forEach((s: any) => {
          if (s) s.lockout_until = 0;
        });
      } else if (k === "launder") cd.launder_until = until;
      else if (k === "heist") cd.heist_until = until;
      else if (k === "heist_by") setMap(cd.heist_by, a.key || undefined, HEISTS.map((h) => h.id), cd.heist_set_at);
      else if (k === "front") setMap(cd.front, a.key || undefined, Object.keys(p.fronts || {}));
      else if (k === "smuggling") setMap(cd.smuggling_by, a.key || undefined, TRAFFICKING_ROUTES.map((r) => r.id));
      else if (k === "robbery") {
        cd.robbery_until = until;
        setMap(cd.robbery_by, a.key || undefined, ROBBERIES.map((r) => r.id));
      } else if (k === "facility_lock") {
        cd.methlab_until = until;
        cd.workshop_until = until;
        cd.mining_until = until;
        cd.farm_until = until;
        Object.values(p.facility_sites?.methlab || {}).forEach((s: any) => {
          if (s) s.lockout_until = until;
        });
        Object.values(p.facility_sites?.workshop || {}).forEach((s: any) => {
          if (s) s.lockout_until = until;
        });
      } else if (k === "ped_intel") cd.ped_intel_until = until;
      else if (k === "rival") {
        p.rival_cd = p.rival_cd || {};
        p.rival_hits_used = p.rival_hits_used || {};
        setMap(p.rival_cd, a.key || undefined, RIVALS.map((r) => r.id));
        (a.key ? [a.key] : RIVALS.map((r) => r.id)).forEach((id) => {
          delete p.rival_hits_used![id];
        });
      } else if (k === "pvp") p.pvp_cd = until;
      else if (k === "arrest") {
        if (until) {
          triggerArrest(p, now);
          p.arrested_until = until;
        } else p.arrested_until = 0;
      } else throw new Error("Unknown cooldown");
      log(p, now, secs ? `Cooldown ${k}${a.key ? `:${a.key}` : ""} set to ${secs}s` : `Cleared cooldown ${k}${a.key ? `:${a.key}` : ""}`);
      return { cooldowns: p.cooldowns, until };
    }
    case "finish_timers": {
      (p.batches || []).forEach((b: any) => (b.end = now - 1));
      (p.heists || []).forEach((h: any) => (h.end = now - 1));
      (p.player_plots || []).forEach((pl: any) => {
        if (pl?.building && Number(pl.building.end || 0) > now) pl.building.end = now - 1;
      });
      p.farm?.plots?.forEach((pl: any) => {
        if (pl.strain) pl.end = now - 1;
      });
      p.methlab?.benches?.forEach((b: any) => {
        if (b.productId) b.end = now - 1;
      });
      p.workshop?.benches?.forEach((b: any) => {
        if (b.productId || b.weaponId) b.end = now - 1;
      });
      Object.values(p.facility_sites?.methlab || {}).forEach((site: any) => {
        (site?.benches || []).forEach((b: any) => {
          if (b.productId) b.end = now - 1;
        });
      });
      Object.values(p.facility_sites?.workshop || {}).forEach((site: any) => {
        (site?.benches || []).forEach((b: any) => {
          if (b.productId || b.weaponId) b.end = now - 1;
        });
      });
      Object.values((p as any).side_businesses || {}).forEach((biz: any) => {
        if (!biz || typeof biz !== "object") return;
        ["sanctuaries", "studios", "stages", "hubs", "cells"].forEach((k) => {
          if (Array.isArray(biz[k])) {
            biz[k].forEach((slot: any) => {
              if (slot && Number(slot.end || 0) > now) slot.end = now - 1;
            });
          }
        });
      });
      if (Array.isArray((p as any).jollof_brews)) {
        (p as any).jollof_brews.forEach((pot: any) => {
          if (pot?.tonicId && Number(pot.end || 0) > now) pot.end = now - 1;
        });
      }
      if (Array.isArray((p as any).hq_forge_slots)) {
        (p as any).hq_forge_slots.forEach((bay: any) => {
          if (bay?.upgradeId && Number(bay.end || 0) > now) bay.end = now - 1;
        });
      }
      if (Array.isArray((p as any).heist_prep?.tables)) {
        (p as any).heist_prep.tables.forEach((t: any) => {
          if (t?.crewId && Number(t.end || 0) > now) t.end = now - 1;
        });
      }
      p.facility_builds?.forEach((b: any) => (b.end = now - 1));
      log(p, now, "Finished laundering batches, running heists, heist prep tables, plot builds, farm grows, labs, forges, jollof pots, side ops, and facility builds");
      return { ready: true };
    }
    case "reset_heist_limit": {
      const today = dayKey(now);
      p.last_heist_day = "";
      p.heist_day = { day: today, count: 0, ad_extra: 0 };
      p.heist_daily_runs = { day: today, counts: {} };
      log(p, now, "Daily heist limit & same-day repeat penalties reset");
      return { reset: true, day: today };
    }
    case "heist_repeat": {
      const hid = String(a.heistId || HEISTS[0].id);
      const count = clampI(a.count ?? 1, 0, 10);
      const today = dayKey(now);
      if (!p.heist_daily_runs || p.heist_daily_runs.day !== today) {
        p.heist_daily_runs = { day: today, counts: {} };
      }
      if (count === 0) {
        delete p.heist_daily_runs.counts[hid];
      } else {
        p.heist_daily_runs.counts[hid] = 0;
        for (let i = 0; i < count; i++) recordHeistDailyRun(p, hid, now);
      }
      const info = getHeistDailyRepeatInfo(p, hid, now);
      log(p, now, `Heist ${hid} today runs = ${info.runsToday} (timer x${info.durMult}, heat x${info.heatMult})`);
      return info;
    }
    case "collect_all_plots": {
      let total = 0;
      (p.player_plots || []).forEach((pl) => {
        if (pl.isUnlocked && pl.hustleID) {
          const amt = accruedPlot(p, pl.plotID, now);
          if (amt > 0) {
            total += amt;
            pl.bank = 0;
            pl.ts = now;
            if (p.hustles?.[pl.hustleID]) {
              p.hustles[pl.hustleID].ts = now;
              (p.hustles[pl.hustleID] as any).bank = 0;
            }
          }
        }
      });
      if (total > 0) {
        addCash(p, "dirty", BigInt(total));
        recordCash(p, now, total, "dirty", "Street Hustles", "Test tool: collect all side hustles");
      }
      log(p, now, `Collected all plots: GH₵${total.toLocaleString()} dirty cash`);
      return { collected: total.toString() };
    }
    case "area_don_reset": {
      p.area_don_cooldown_until = 0;
      log(p, now, "Area Don clash cooldown reset to 0");
      return { ok: true };
    }
    case "trigger_news": {
      const rival = RIVALS[Math.floor(Math.random() * RIVALS.length)];
      const msg = `BREAKING HOOD NEWS: Arch-rival ${rival.name} spotted moving heavy cargo through ${rival.district || "the block"}!`;
      p.log = p.log || [];
      p.log.unshift({ t: now, msg, kind: "good" });
      log(p, now, "Triggered procedural street news");
      return { ok: true, msg };
    }
    case "rival_event": {
      if (a.type && a.type !== "random" && !RIVAL_EVENT_TYPES[a.type]) throw new Error("Unknown event type");
      if (p.archrival_event && !a.replace) throw new Error("A crisis is already open (tick 'replace' to swap it)");
      let rival = a.rival && a.rival !== "random" ? a.rival : undefined;
      if (a.arch) {
        const top = archRivalId(p) || rival || RIVALS[0].id;
        p.grudges[top] = Math.max(p.grudges[top] || 0, 75);
        rival = archRivalId(p) || top;
      }
      const ev = makeRivalEvent(p, now, Math.random, a.type && a.type !== "random" ? a.type : undefined, rival);
      p.archrival_event = ev;
      logRivalEvent(p, ev, now, {});
      return { event: ev };
    }
    case "crisis": {
      const t = ["rival_war", "kidnap", "ambush"].includes(a.type)
        ? a.type
        : (["rival_war", "kidnap", "ambush"] as const)[Math.floor(Math.random() * 3)];
      if (p.archrival_event && !a.replace) throw new Error("A crisis is already open (tick 'replace' to swap it)");
      p.archrival_event = null;
      const ev = makeArchCrisis(p, now, t as any);
      if (!ev || ev.type !== t) throw new Error(t === "kidnap" ? "Kidnap needs a fit crew member" : "Crisis failed");
      return { event: ev };
    }
    case "set_hate": {
      const v = clampI(a.value, 0, 100);
      p.grudges = p.grudges || {};
      (a.rival && a.rival !== "all" ? [a.rival] : RIVALS.map((r) => r.id)).forEach((id) => {
        if (!RIVALS.find((r) => r.id === id)) throw new Error("Unknown rival");
        p.grudges[id] = v;
      });
      log(p, now, `Gang hate for ${a.rival && a.rival !== "all" ? a.rival : "all rivals"} set to ${v}`);
      return { grudges: p.grudges, arch: archRivalId(p) };
    }
    case "force_fight": {
      const m = a.mode === "win" || a.mode === "lose" ? a.mode : null;
      if (m) (p as any).test_force_fight = m;
      else delete (p as any).test_force_fight;
      log(p, now, m ? `Every fight is forced to ${m.toUpperCase()}` : "Fight outcomes back to normal odds");
      return { force: m };
    }
    case "raid_now": {
      const r = RIVALS.find((x) => x.id === a.rival) || RIVALS[Math.floor(Math.random() * RIVALS.length)];
      const curGrudge = Math.max(0, Math.min(100, Number(p.grudges?.[r.id] || 0)));
      const raidUnit = pickRivalRaidUnit(p, r.id, curGrudge);
      const tierLabel = getRivalTierBucketLabel(raidUnit.tierBucket);
      p.raid = {
        rival: r.id,
        start: now,
        resolve_at: now + Math.max(5, Math.floor(num(a.seconds, 45))),
        attack: raidUnit.power,
        fortify: 0,
        generalId: raidUnit.generalId,
        generalRank: raidUnit.generalRank,
        rankNumber: raidUnit.rankNumber,
        badgeCode: raidUnit.badgeCode,
        tierBucket: raidUnit.tierBucket,
        taunt: `[${tierLabel}] ${raidUnit.generalRank} (${r.name}): "Test raid incoming."`,
      } as any;
      log(p, now, `Raid from ${r.name} (${tierLabel} · ${raidUnit.generalRank}) incoming`);
      return { raid: p.raid };
    }
    case "alliance_raid": {
      const r = RIVALS.find((x) => x.id === a.rival) || RIVALS[Math.floor(Math.random() * RIVALS.length)];
      const ally = RIVAL_MAP[r.ally_id] || RIVALS[0];
      const curGrudge = Math.max(50, Math.min(100, Number(p.grudges?.[ally.id] || p.grudges?.[r.id] || 50)));
      const raidUnit = pickRivalRaidUnit(p, ally.id, curGrudge);
      const tierLabel = getRivalTierBucketLabel(raidUnit.tierBucket);
      p.raid = {
        rival: ally.id,
        start: now,
        resolve_at: now + Math.max(5, Math.floor(num(a.seconds, 45))),
        attack: raidUnit.power,
        fortify: 0,
        generalId: raidUnit.generalId,
        generalRank: raidUnit.generalRank,
        rankNumber: raidUnit.rankNumber,
        badgeCode: raidUnit.badgeCode,
        tierBucket: raidUnit.tierBucket,
        taunt: `[ALLIANCE RAID · ${tierLabel}] ${raidUnit.generalRank} (${ally.name}): "You messed with the ${r.bloc}!"`,
      } as any;
      log(p, now, `Alliance raid from ${ally.name} (${tierLabel} · ${raidUnit.generalRank}) & ${r.name} incoming`);
      return { raid: p.raid };
    }
    case "heist_event": {
      const h = (p.heists || [])[0] as any;
      if (!h) throw new Error("No heist running. Start a heist first");
      const ev = HEIST_EVENTS.find((e) => e.id === a.id) || HEIST_EVENTS[Math.floor(Math.random() * HEIST_EVENTS.length)];
      h.events = h.events || [];
      h.events.unshift({ uid: uid(), event_id: ev.id, trigger_at: now, expires_at: now + 120, resolved: false });
      log(p, now, `Heist crisis: ${ev.title}`);
      return { event: ev.title };
    }
    case "assassin_hit": {
      const rid = RIVALS.find((x) => x.id === a.rival)?.id || RIVALS[0].id;
      (p as any).assassin_hits = (p as any).assassin_hits || {};
      (p as any).assassin_hits[rid] = { contract_type: "boss_hit", power_cut: 0.6, until: now + 3600 };
      log(p, now, `Boss hit contract on ${rid} for 1 hour`);
      return { rival: rid };
    }
    case "pass_xp": {
      (p as any).pass = (p as any).pass || { xp: 0 };
      (p as any).pass.xp = Math.max(0, num((p as any).pass.xp) + Math.floor(num(a.xp, 500)));
      return { pass_xp: (p as any).pass.xp };
    }
    case "fight_now": {
      const r = RIVALS.find((x) => x.id === a.rival) || RIVALS[0];
      const won = a.mode === "lose" ? false : a.mode === "win" ? true : Math.random() < 0.5;
      const pow = calcPower(p);
      const rep = makeBattle(p, now, {
        kind: "hit",
        title: `Test fight vs ${r.name}`,
        won,
        us: { power: pow },
        them: { name: r.name, boss: r.boss, power: Math.floor(pow * (won ? 0.8 : 1.3)) },
        loot: 0,
        lost: 0,
        heat: 0,
        damage: {},
        notes: ["Test tools fight (no cash, loot or injuries)"],
        no_injury: true,
      } as any);
      return { battle: rep };
    }
    case "arrest": {
      triggerArrest(p, now);
      return { until: p.arrested_until };
    }
    case "injure": {
      p.crew = p.crew || [];
      const sev = clampI(a.sev || 2, 1, 3);
      const list =
        a.cid === "all"
          ? p.crew.filter((c) => !c.merc)
          : [p.crew.find((x) => x.id === a.cid) || p.crew.find((x) => !x.merc && !x.injury)].filter(Boolean) as CrewMember[];
      if (!list.length) throw new Error("No crew to injure");
      list.forEach((c) => {
        c.injury = null;
        injureCrew(p, c, sev, "a test", now);
      });
      delete (p as any)._inj;
      return { injured: list.map((c) => c.id), sev };
    }
    case "heal": {
      p.crew = p.crew || [];
      const list = a.cid === "all" || !a.cid ? p.crew.filter((c) => c.injury || Number(c.injured_until || 0) > now) : p.crew.filter((c) => c.id === a.cid);
      list.forEach((c: any) => {
        c.injury = null;
        c.injured_until = 0;
        c.combat_recovery = null;
        if (c.status === "kidnapped") c.status = "active";
        const { max_hp } = ensureCrewHp(c);
        c.hp = max_hp;
      });
      log(p, now, `Healed & restored HP for ${list.length} crew`);
      return { healed: list.map((c) => c.id) };
    }
    case "add_crew": {
      p.crew = p.crew || [];
      const cap = crewCapLimit(p);
      const currentCount = p.crew.filter((c) => !c.merc).length;
      const allowed = Math.max(0, cap - currentCount);
      if (allowed <= 0) throw new Error(`Crew team limit reached (${cap} max). Cannot exceed team limit.`);
      const n = clampI(a.count || 1, 1, allowed);
      const lvl = clampI(a.lvl || 1, 1, 50);
      const arch = a.arch && ARCHETYPES[a.arch] ? a.arch : undefined;
      const added: string[] = [];
      for (let i = 0; i < n; i++) {
        const c = genCrew(arch, lvl);
        syncCrewProgression(c);
        ensureCrewHp(c);
        p.crew.push(c);
        added.push(c.name);
      }
      log(p, now, `Added ${n} crew (Lvl ${lvl}${arch ? ` ${arch}` : ""}): ${added.join(", ")}`);
      return { added };
    }
    case "crew_xp": {
      p.crew = p.crew || [];
      const xp = Math.max(0, Math.floor(num(a.xp, 250)));
      const targets = a.cid && a.cid !== "all" ? p.crew.filter((c) => c.id === a.cid) : p.crew;
      if (!targets.length) throw new Error("No crew target found");
      targets.forEach((c) => {
        c.lvl = Math.max(1, Math.floor(Number(c.lvl || 1)));
        c.xp = Math.max(0, Number(c.xp || 0)) + xp;
        c.morale = Math.min(100, (c.morale || 85) + 30);
        while (c.xp >= 30 * c.lvl) {
          c.xp -= 30 * c.lvl;
          c.lvl += 1;
          syncCrewProgression(c);
        }
        ensureCrewHp(c);
      });
      log(p, now, `+${xp} XP and +30 morale to ${targets.length === 1 ? targets[0].name : `${targets.length} crew`}`);
      return { xp, count: targets.length };
    }
    case "edit_crew": {
      p.crew = p.crew || [];
      const c = p.crew.find((x) => x.id === a.cid);
      if (!c) throw new Error("Crew member not found");
      if (a.stats) c.stats = { ...c.stats, ...a.stats };
      if (a.morale !== undefined) c.morale = clampI(a.morale, 0, 100);
      if (a.assign !== undefined) c.assign = a.assign === "null" ? null : a.assign;
      if (a.lvl !== undefined) {
        c.lvl = clampI(a.lvl, 1, 99);
        syncCrewProgression(c);
      }
      if (a.xp !== undefined) c.xp = Math.max(0, num(a.xp));
      if (a.hp !== undefined) {
        const { max_hp } = ensureCrewHp(c);
        c.hp = clampI(a.hp, 0, max_hp);
      } else {
        ensureCrewHp(c);
      }
      log(p, now, `Edited crew ${c.name}`);
      return { id: c.id, ...c };
    }
    case "crew_perk": {
      p.crew = p.crew || [];
      const c = p.crew.find((x) => x.id === a.cid) || p.crew.find((x) => !x.merc);
      if (!c) throw new Error("No eligible operative found");
      if (a.clear) {
        c.perks = [];
        ensureCrewHp(c);
        log(p, now, `Cleared specialization perks for ${c.name}`);
        return { id: c.id, perks: [] };
      }
      if (a.unlock_all) {
        c.lvl = Math.max(c.lvl || 1, 9);
        syncCrewProgression(c);
        const tree = getCrewSkillTree(c.arch);
        const picked: string[] = [];
        ([1, 2, 3] as const).forEach((t) => {
          const node = tree.find((n) => n.tier === t);
          if (node) {
            selectCrewPerkNode(c, node.id);
            picked.push(node.name);
          }
        });
        ensureCrewHp(c);
        log(p, now, `Unlocked Tiers 1-3 perks for ${c.name}: ${picked.join(", ")}`);
        return { id: c.id, perks: c.perks };
      }
      const res = selectCrewPerkNode(c, String(a.perk_id || ""));
      ensureCrewHp(c);
      log(p, now, `Unlocked ${res.perk.name} for ${c.name}`);
      return { id: c.id, perk: res.perk.id, perks: c.perks };
    }
    case "combat_xp": {
      const cid = a.cid || (p.crew || []).find((c) => !c.merc)?.id;
      if (!cid) throw new Error("No crew member available");
      const res = awardCrewCombatXp(p, cid, {
        won: a.won !== false,
        isDraw: Boolean(a.isDraw),
        enemyPower: num(a.enemyPower, 180),
        roundsPlayed: num(a.roundsPlayed, 4),
        isDojo: Boolean(a.isDojo),
      });
      if (!res) throw new Error("Could not compute combat XP");
      log(
        p,
        now,
        res.isDojo
          ? `Dojo drill checked for ${res.crewName}: +0 XP (non-lethal)`
          : `Street fight XP for ${res.crewName}: +${res.xpGained} XP -> Lv ${res.newLvl}`
      );
      return res;
    }
    case "side_biz": {
      ensureSideBusinesses(p, now);
      const bizKey = String(a.bizKey || "church") as SideBizKey;
      const spec = SIDE_BIZ_SPECS[bizKey];
      if (!spec) throw new Error(`Unknown side business: ${bizKey}`);
      const action = String(a.action || "finish");
      const st = p.side_businesses![bizKey];
      if (action === "clear") {
        p.side_businesses![bizKey] = buildDefaultSideBiz(bizKey, now);
        log(p, now, `Reset side business: ${spec.operationLabel}`);
        return { bizKey, cleared: true };
      }
      if (action === "finish") {
        const arr = Array.isArray(st[spec.slotField]) ? st[spec.slotField] : [];
        let touched = 0;
        arr.forEach((slot: any) => {
          if (slot && Number(slot.end || 0) > now) {
            slot.end = now - 1;
            touched++;
          }
        });
        log(p, now, `Finished ${touched} active slot(s) in ${spec.operationLabel}`);
        return { bizKey, finished: touched };
      }
      if (action === "upgrade_max") {
        Object.keys(st.up || {}).forEach((k) => {
          st.up[k] = 5;
        });
        if (st.upgrades && typeof st.upgrades === "object") {
          Object.keys(st.up || {}).forEach((k) => {
            st.upgrades[k] = 5;
          });
        }
        log(p, now, `Maxed upgrades for ${spec.operationLabel}`);
        return { bizKey, up: st.up };
      }
      throw new Error(`Unsupported side_biz action: ${action}`);
    }
    case "site_facility": {
      const kind = a.kind === "workshop" ? "workshop" : "methlab";
      const action = String(a.action || "add_bench");
      if (kind === "methlab") {
        const siteKey = a.siteKey === "hq_syndicate_lab" ? "hq_syndicate_lab" : "methlab";
        const cfg = getMethlabSiteConfig(siteKey);
        let site: any;
        if (siteKey === "hq_syndicate_lab") {
          p.facility_sites = p.facility_sites || {};
          p.facility_sites.methlab = p.facility_sites.methlab || {};
          site = p.facility_sites.methlab.hq_syndicate_lab = p.facility_sites.methlab.hq_syndicate_lab || { benches: [], stash: {}, up: {}, heat: 0, heat_reset_at: 0 };
        } else {
          site = p.methlab = p.methlab || { benches: [], stash: {}, up: {} };
        }
        if (action === "add_bench") {
          if (site.benches.length < cfg.maxBenches) {
            site.benches.push({ productId: null, start: 0, end: 0, yield: 0 });
          }
        } else if (action === "finish") {
          (site.benches || []).forEach((b: any) => {
            if (b?.productId) b.end = now - 1;
          });
        } else if (action === "clear_heat") {
          site.heat = 0;
          site.heat_reset_at = 0;
          site.lockout_until = 0;
          if (siteKey === "methlab" && p.cooldowns) p.cooldowns.methlab_until = 0;
        } else if (action === "seed_stash") {
          const prod = METHLAB_PRODUCTS[0];
          site.stash[prod.id] = Number(site.stash[prod.id] || 0) + 10;
        }
        log(p, now, `${cfg.label}: ${action}`);
        return { siteKey, benches: site.benches.length, maxBenches: cfg.maxBenches, heat: site.heat || 0 };
      } else {
        const siteKey = a.siteKey === "strap_forge" ? "strap_forge" : null;
        const maxBenches = siteKey === "strap_forge" ? 1 : 6;
        const site = ensureWorkshopSite(p, siteKey);
        if (action === "add_bench") {
          if (site.benches.length < maxBenches) {
            site.benches.push({ weaponId: null, productId: null, start: 0, end: 0, yield: 0 });
          }
        } else if (action === "finish") {
          (site.benches || []).forEach((b: any) => {
            if (b?.productId || b?.weaponId) b.end = now - 1;
          });
        } else if (action === "clear_heat") {
          site.heat = 0;
          site.heat_reset_at = 0;
          (site as any).lockout_until = 0;
          if (!siteKey && p.cooldowns) p.cooldowns.workshop_until = 0;
        } else if (action === "seed_stash") {
          const prod = WORKSHOP_PRODUCTS[0];
          site.stash[prod.id] = Number(site.stash[prod.id] || 0) + 10;
        }
        log(p, now, `${siteKey === "strap_forge" ? "Strap Forge" : "Workshop"}: ${action}`);
        return { siteKey: siteKey || "workshop", benches: site.benches.length, maxBenches, heat: site.heat || 0 };
      }
    }
    case "world_atmo": {
      const hour = normalizeHour(a.hour ?? p.world_atmo?.hour ?? 14);
      const weather = normalizeWeather(a.weather ?? p.world_atmo?.weather ?? "clear");
      p.world_atmo = { hour, weather, updated_at: now };
      const heat = Math.max(0, Math.min(100, Number(p.heat || 0)));
      const wantedStars = heat >= 85 ? 5 : heat >= 65 ? 4 : heat >= 45 ? 3 : heat >= 25 ? 2 : heat >= 10 ? 1 : 0;
      const angryRivalCount = Object.values(p.grudges || {}).filter((g) => Number(g || 0) >= 60).length;
      const mods = computeWorldAtmosphereModifiers({ hour, weather, heat, wantedStars, angryRivalCount });
      log(p, now, `Atmosphere set to ${mods.statusTag}`);
      return mods;
    }
    case "heat_log": {
      p.heat_log = Array.isArray(p.heat_log) ? p.heat_log : [];
      if (a.action === "clear") {
        p.heat_log = [];
        log(p, now, "Cleared Police Crime History (heat_log)");
        return { count: 0 };
      }
      const before = Math.max(0, Math.min(100, Number(p.heat || 0)));
      const delta = Number.isFinite(Number(a.delta)) ? Number(a.delta) : 12;
      const after = Math.max(0, Math.min(100, before + delta));
      p.heat = after;
      p.heat_ts = now;
      recordHeatAudit(
        p,
        now,
        delta,
        String(a.category || "Heists"),
        String(a.charge || "Test Police Surveillance Spike"),
        before,
        after,
        "test_tool"
      );
      log(p, now, `Recorded Crime History entry (${before} -> ${after})`);
      return { count: p.heat_log.length, latest: p.heat_log[0] };
    }
    case "repair_save": {
      const rep = repairPlayerSave(p, now);
      log(p, now, `Save audit repair ran (${rep.repairedCount} fixed)`);
      return rep;
    }
    case "grant_item": {
      const it = LUXURY_MAP[a.id];
      if (!it) throw new Error("Unknown boutique item");
      const lux = ((p as any).luxury = (p as any).luxury || {});
      if (a.remove) delete lux[a.id];
      else lux[a.id] = now;
      log(p, now, `${a.remove ? "Removed" : "Granted"} ${it.name}`);
      return { id: a.id, owned: !a.remove };
    }
    case "refresh_boutique": {
      (p as any).test_lux_shift = (Number((p as any).test_lux_shift) || 0) + 1;
      p.store = p.store || { slot: 0, offset: 0, bought: [] };
      p.store.offset = (p.store.offset || 0) + 1;
      p.store.bought = [];
      log(p, now, "Boutique stock, limited rotation and daily deal refreshed");
      return { shift: (p as any).test_lux_shift };
    }
    case "migrate": {
      migratePlayer(p, now);
      return { migrated: true };
    }
    case "ledger": {
      const s = ledgerSummary(p, now);
      return { summary: s, reconciled: s.opening_dirty !== undefined };
    }
    case "global_event": {
      if (a.clear) {
        clearGlobalCityEvent(p, now);
        log(p, now, "Cleared active Global City Event");
        return { cleared: true };
      }
      const ev = forceGlobalCityEvent(p, a.id || undefined, now);
      log(p, now, `Triggered Global City Event: ${ev.name}`);
      return { event: ev };
    }
    case "worldsim": {
      const sim = ensureWorldSimState(p.worldSim, p, now);
      p.worldSim = sim;
      const action = String(a.action || "set_district");
      if (action === "set_district") {
        const ids: DistrictId[] =
          a.districtId === "all"
            ? [...DISTRICT_ORDER]
            : [DISTRICT_ORDER.includes(a.districtId) ? (a.districtId as DistrictId) : "makola"];
        ids.forEach((id) => {
          const d = sim.districts[id];
          if (!d) return;
          if (a.controllerId !== undefined && a.controllerId !== "") d.controllerId = String(a.controllerId);
          if (a.loyalty !== undefined && a.loyalty !== "") d.loyalty = clampI(a.loyalty, 0, 100);
          if (a.heat !== undefined && a.heat !== "") {
            d.heat = clampI(a.heat, 0, 100);
            if (a.isLockdown === undefined) {
              if (d.heat >= LOCKDOWN_TRIGGER_HEAT) d.isLockdown = true;
              else if (d.heat < LOCKDOWN_CLEAR_HEAT) d.isLockdown = false;
            }
          }
          if (a.isLockdown !== undefined) {
            d.isLockdown = Boolean(a.isLockdown);
            if (d.isLockdown && a.heat === undefined && d.heat < LOCKDOWN_TRIGGER_HEAT) d.heat = 90;
            else if (!d.isLockdown && a.heat === undefined && d.heat >= LOCKDOWN_CLEAR_HEAT) d.heat = 25;
          }
          if (a.heatSinkSec !== undefined) {
            const s = Math.max(0, Math.floor(num(a.heatSinkSec)));
            d.heatSinkUntil = s > 0 ? now + s : 0;
          }
          if (a.fortifySec !== undefined) {
            const s = Math.max(0, Math.floor(num(a.fortifySec)));
            d.fortifiedUntil = s > 0 ? now + s : 0;
          }
          if (a.assignedLieutenantId !== undefined) {
            d.assignedLieutenantId = a.assignedLieutenantId === "null" || !a.assignedLieutenantId ? null : String(a.assignedLieutenantId);
          }
        });
        log(p, now, `WorldSim district update (${a.districtId || "makola"})`);
        return { districts: sim.districts };
      }
      if (action === "set_era") {
        const eraId: CityEraId = CITY_ERA_ORDER.includes(a.eraId)
          ? (a.eraId as CityEraId)
          : CITY_ERA_ORDER[(sim.era.eraIndex + 1) % CITY_ERA_ORDER.length];
        const eraIdx = CITY_ERA_ORDER.indexOf(eraId);
        const mod = ERA_MODIFIERS[eraId];
        sim.era = { eraId, eraIndex: eraIdx, startedAt: now, endsAt: now + 1800, durationSec: 1800 };
        pushYamMessage(sim, {
          t: now,
          kind: "era",
          title: `CITY ERA: ${mod.name.toUpperCase()}`,
          body: mod.description,
        });
        log(p, now, `WorldSim Era switched to ${mod.name}`);
        return { era: sim.era };
      }
      if (action === "spawn_plot") {
        const targetId: DistrictId = DISTRICT_ORDER.includes(a.districtId) ? (a.districtId as DistrictId) : "makola";
        const target = sim.districts[targetId];
        const fallbackDon = Object.values(sim.rivalDons).find((x) => !x.defeated) || INITIAL_RIVAL_DONS[0];
        const don = (a.donId && sim.rivalDons[a.donId]) || fallbackDon;
        const plotType: VisiblePlotType = (["RAID", "POACH_FRONT", "SNITCH_LEAK"].includes(a.type) ? a.type : "RAID") as VisiblePlotType;
        const warningSec = Math.max(10, Math.min(300, Math.floor(num(a.seconds, 45))));
        const plot = {
          id: `plot_tt_${Math.floor(now)}_${Math.floor(Math.random() * 1e5).toString(36)}`,
          donId: don.id,
          donName: don.name,
          trait: don.trait,
          type: plotType,
          targetDistrictId: target.id,
          targetDistrictName: target.name,
          startedAtTick: sim.tickCount,
          startedAt: now,
          resolvesAt: now + warningSec,
          status: "active" as const,
        };
        sim.activePlots = [plot, ...(sim.activePlots || []).filter((x) => x.status === "active")].slice(0, 12);
        pushYamMessage(sim, {
          t: now,
          kind: "plot",
          title: `INTEL ALERT: ${don.name.toUpperCase()} (${don.trait.toUpperCase()})`,
          body: `[TEST] ${don.name} launched a ${plotType.replace("_", " ")} plot on ${target.shortName}! Impact in ${warningSec}s.`,
          districtId: target.id,
          plotId: plot.id,
          actionable: true,
        });
        log(p, now, `WorldSim plot spawned: ${don.name} (${plotType}) -> ${target.shortName}`);
        return { plot };
      }
      if (action === "clear_plots") {
        sim.activePlots = [];
        if (a.clearSummary) sim.yamAwaySummary = null;
        log(p, now, "Cleared active WorldSim rival plots");
        return { cleared: true };
      }
      if (action === "power_vacuum") {
        const donId = a.donId && sim.rivalDons[a.donId] ? String(a.donId) : Object.keys(sim.rivalDons)[0];
        const fractured = triggerRivalPowerVacuum(sim, donId, now);
        log(p, now, `Triggered Power Vacuum on ${donId} (${fractured.length} fractured districts for ${POWER_VACUUM_TICKS} ticks)`);
        return { donId, fractured, vacuumTicks: POWER_VACUUM_TICKS };
      }
      if (action === "step_ticks") {
        const count = clampI(a.ticks || 10, 1, 360);
        const dtSec = Math.max(1, Math.min(60, Math.floor(num(a.dtSec, 1))));
        let netDirty = 0;
        let netHeat = 0;
        let lastOutcome: any = null;
        for (let i = 1; i <= count; i++) {
          lastOutcome = stepWorldSimTick(sim, p, now + i * dtSec, { dtSec });
          netDirty += lastOutcome.dirtyDelta;
          netHeat += lastOutcome.heatDelta;
        }
        if (netDirty !== 0) {
          const curDirty = BigInt(p.dirty || "0");
          const nextDirty = curDirty + BigInt(Math.round(netDirty));
          cashTo(p, now, "dirty", nextDirty < 0n ? 0n : nextDirty, `WorldSim +${count} ticks yield`);
        }
        if (netHeat !== 0) {
          p.heat = clampI((p.heat || 0) + netHeat, 0, 100);
        }
        log(p, now, `Stepped WorldSim +${count} ticks (Era: ${sim.era.eraId})`);
        return { ticks: count, dirtyDelta: netDirty, heatDelta: netHeat, era: sim.era.eraId };
      }
      if (action === "yam_message") {
        const msg = pushYamMessage(sim, {
          t: now,
          kind: (["plot", "revolt", "lockdown", "era", "runner", "vacuum", "intel"].includes(a.kind) ? a.kind : "intel") as any,
          title: String(a.title || "YAM PHONE: TEST DISPATCH"),
          body: String(a.body || "Test underworld dispatch sent to your Yam Phone inbox."),
          districtId: DISTRICT_ORDER.includes(a.districtId) ? (a.districtId as DistrictId) : undefined,
          actionable: Boolean(a.actionable),
        });
        log(p, now, `Sent Yam Phone dispatch: ${msg.title}`);
        return { message: msg };
      }
      throw new Error(`Unknown worldsim test action: ${action}`);
    }
    default:
      throw new Error(`Unknown test tool: ${op}`);
  }
}
