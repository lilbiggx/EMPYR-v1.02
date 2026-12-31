import {AREA_DON_ARCHETYPES, AREA_DON_TACTICS, BIG_MAN_PERKS, BOSS_PERKS, FRONT_MAP, GIRLFRIENDS, HEAT_TIERS, HUSTLE_MAP, MANSION_FACILITIES, RIVAL_MAP, TURF_ZONES,} from "../data/gameData";
import { evaluateBossSkillTree } from "../engine/specialistSkillTree";
import { LEGACY_PERKS } from "../data/lateGame";
import {
  activeTier2Effects,
  cityMods,
  conditionTier,
  evaluateCrewSynergies,
  facilityCond,
  frontCond,
  heatStars,
  heatTier,
  hustleCond,
  isGirlfriendActive,
  luxuryEffects,
  masteryBonuses,
  medicalInfo,
  syndicateHeroPerkBonuses,
} from "../engine/gameEngine";
import { activeGlobalCityEvent } from "../engine/globalCityEvents";
import { getEraModifiers } from "../engine/WorldSimEngine";
import type { ActiveBuff } from "../store/game";
export type StatusEffectKind = "buff" | "debuff";
export type StatusEffectSource =
  | "Timed Boost" | "City Event" | "City Era" | "Confidante" | "Big Man" | "Turf Zone" | "Luxury" | "Gear & Perks" | "Facility" | "Crew Standing" | "Heat & Custody" | "Area Don" | "Rivals & Raid" | "Crew & Assets";
export interface StatusEffectEntry {
  id: string;
  kind: StatusEffectKind;
  title: string;
  source: StatusEffectSource;
  effect: string;
  remainingSec: number | null;
  statusTag?: string;
  severity?: "normal" | "high" | "critical";
}
export interface ActiveStatusEffectsSummary {
  buffs: StatusEffectEntry[];
  debuffs: StatusEffectEntry[];
  totalBuffs: number;
  totalDebuffs: number;
}
const MINI_BUFF_DESCRIPTIONS: Record<ActiveBuff["id"], { title: string; effect: string }> = {
  street_hustle_2x: {title: "Street Hustle 2x", effect: "+100% Street Hustle income",},
  raid_deterrence: {title: "Raid Deterrence", effect: "+60 Raid Defence · +15% Combat Power · −20% Heat Gain",},
  gear_overclock: {title: "Gear Overclock", effect: "+25% Launder Speed · +20% Combat Power · +25% Hustle Income",},
  getaway_buffer: {title: "Getaway Buffer", effect: "−35% Heat Gain · +35 Raid Defence",},
};
function safeNum(value: unknown, fallback = 0): number {const n = Number(value); return Number.isFinite(n) ? n : fallback;}
function formatBuffRecord(buffObj: Record<string, unknown> | undefined): string {
  if (!buffObj || typeof buffObj !== "object") return "Active temporary boost";
  const parts: string[] = [];
  const pct = (val: unknown, label: string, invert = false) => {
    const n = safeNum(val, 0);
    if (!n) return;
    const signed = invert ? -Math.round(n * 100) : Math.round(n * 100);
    parts.push(`${signed > 0 ? "+" : ""}${signed}% ${label}`);
  };
  pct(buffObj.hustle_income_pct, "Hustle Income");
  pct(buffObj.combat_power_pct, "Combat Power");
  pct(buffObj.launder_speed_pct, "Launder Speed");
  pct(buffObj.heat_reduction_pct, "Heat Gain", true);
  pct(buffObj.heist_reward_pct, "Heist Payout");
  pct(buffObj.heist_heat_reduction, "Heist Heat", true);
  pct(buffObj.heist_speed_reduction, "Heist Time", true);
  const feePct = safeNum(buffObj.launder_fee_pct, 0);
  if (feePct !== 0) {const feePoints = Math.round(feePct * 100); parts.push(`${feePoints > 0 ? "+" : ""}${feePoints}% Launder Fee`);}
  const raidDef = safeNum(buffObj.raid_defence_flat, 0);
  if (raidDef > 0) parts.push(`+${Math.round(raidDef)} Raid Defence`);
  return parts.length > 0 ? parts.join(" · ") : "Active temporary boost";
}
function formatPct(val: number): string {return `${Math.round(val * 100)}%`;}
export function collectActiveStatusEffects({player, activeBuffs, nowSec,}: {player: any; activeBuffs?: ActiveBuff[]; nowSec: number;}): ActiveStatusEffectsSummary {
  const buffs: StatusEffectEntry[] = [];
  const debuffs: StatusEffectEntry[] = [];
  const now = Number.isFinite(nowSec) ? nowSec : Date.now() / 1000;
  const nowMs = now * 1000;
  if (!player) {return { buffs, debuffs, totalBuffs: 0, totalDebuffs: 0 };}
  const seenIds = new Set<string>();
  const push = (entry: StatusEffectEntry) => {
    if (seenIds.has(entry.id)) return;
    seenIds.add(entry.id);
    if (entry.kind === "buff") buffs.push(entry); else debuffs.push(entry);
  };
  if (Array.isArray(player.active_consumable_buffs)) {
    player.active_consumable_buffs.forEach((b: any, idx: number) => {
      const exp = safeNum(b?.expires_at, 0);
      if (exp <= now) return;
      const rem = Math.max(0, Math.ceil(exp - now));
      const cat = String(b?.category || "");
      const isNextHeist = cat.startsWith("heist_") && rem > 2 * 86400;
      push({
        id: `cons_${b?.id || idx}_${exp}`,
        kind: "buff",
        title: String(b?.name || b?.item_name || "Consumable Boost"),
        source: "Timed Boost",
        effect: String(b?.stat_label || formatBuffRecord(b?.buff)),
        remainingSec: isNextHeist ? null : rem,
        statusTag: isNextHeist ? "NEXT HEIST" : undefined,
      });
    });
  }
  const mergedMiniBuffs: ActiveBuff[] = [...(Array.isArray(activeBuffs) ? activeBuffs : []), ...(Array.isArray(player.activeBuffs) ? player.activeBuffs : []),];
  mergedMiniBuffs.forEach((mb) => {
    if (!mb || typeof mb.id !== "string") return;
    const expMs = safeNum(mb.expiresAt, 0);
    if (expMs <= nowMs) return;
    const rem = Math.max(0, Math.ceil((expMs - nowMs) / 1000));
    const meta = MINI_BUFF_DESCRIPTIONS[mb.id];
    push({id: `mini_${mb.id}`, kind: "buff", title: meta?.title || mb.label || mb.id, source: "Timed Boost", effect: meta?.effect || mb.label || "Active Street Ops Boost", remainingSec: rem,});
  });
  const shieldUntil = safeNum(player.shield_until, 0);
  if (shieldUntil > now) {
    push({id: "timed_shield", kind: "buff", title: "Compound Shield", source: "Timed Boost", effect: "Blocks incoming rival syndicate raids", remainingSec: Math.max(0, Math.ceil(shieldUntil - now)),});
  }
  const medBoostUntil = safeNum(player.medical_boost_until, 0);
  if (medBoostUntil > now) {
    push({id: "timed_plasma_boost", kind: "buff", title: "Recovery Boost", source: "Timed Boost", effect: "1.5x–2x clinic trauma recovery speed & protection", remainingSec: Math.max(0, Math.ceil(medBoostUntil - now)),});
  }
  const lieLowUntil = safeNum(player.lie_low_until, 0);
  if (lieLowUntil > now) {
    const rem = Math.max(0, Math.ceil(lieLowUntil - now));
    push({id: "timed_lie_low", kind: "buff", title: "Lying Low (Heat Cool-Down)", source: "Timed Boost", effect: "Pauses ambient heat spikes & boosts heat decay", remainingSec: rem,});
    push({id: "debuff_lie_low_income", kind: "debuff", title: "Low Profile Slowdown", source: "Heat & Custody", effect: "Hustle & income output halved (0.5x) while lying low", remainingSec: rem, severity: "normal",});
  }
  const arrestedUntil = safeNum(player.arrested_until, 0);
  if (arrestedUntil > now) {
    push({
      id: "debuff_arrested",
      kind: "debuff",
      title: "Boss In Police Custody",
      source: "Heat & Custody",
      effect: "All hustles, laundering & heists frozen (0x output)",
      remainingSec: Math.max(0, Math.ceil(arrestedUntil - now)),
      severity: "critical",
    });
  }
  const heatVal = Math.max(0, Math.min(100, safeNum(player.heat, 0)));
  const stars = heatStars(heatVal);
  const tier = heatTier(heatVal);
  if (stars >= 2 || heatVal >= 65) {
    const tierInfo = HEAT_TIERS[tier - 1] || { tier, name: "Police Watch" };
    const feePenaltyPct = Math.max(0, (tier - 1) * 3);
    const notes: string[] = [];
    if (feePenaltyPct > 0) notes.push(`+${feePenaltyPct}% laundering fee`);
    if (heatVal >= 75) notes.push("Max arrest & Don lockout threshold"); else if (heatVal >= 65) notes.push("High police raid & bust risk");
    push({
      id: "debuff_police_heat",
      kind: "debuff",
      title: `${tierInfo.name} (${stars} Star · ${Math.round(heatVal)}% Heat)`,
      source: "Heat & Custody",
      effect: notes.join(" · "),
      remainingSec: null,
      statusTag: "ONGOING",
      severity: heatVal >= 80 ? "critical" : heatVal >= 60 ? "high" : "normal",
    });
  }
  const crewSyn = evaluateCrewSynergies(player.crew, now);
  for (const combo of crewSyn.active) {
    push({id: `synergy_${combo.id}`, kind: "buff", title: `Squad Synergy: ${combo.name}`, source: "Crew Standing", effect: combo.summary, remainingSec: null, statusTag: combo.tier === "full" ? "FULL STACK" : "SYNERGY",});
  }
  const gEvent = activeGlobalCityEvent(player, now);
  if (gEvent) {
    const rem = Math.max(0, Math.ceil(safeNum(gEvent.endsAt, now) - now));
    const stats: string[] = [];
    if (gEvent.incomeMult !== 1) {const pct = Math.round((gEvent.incomeMult - 1) * 100); stats.push(`${pct > 0 ? "+" : ""}${pct}% Hustle Income`);}
    if (gEvent.riskMult !== 1) {const pct = Math.round((gEvent.riskMult - 1) * 100); stats.push(`${pct > 0 ? "+" : ""}${pct}% Heat & Risk`);}
    if (gEvent.heistRiskShift !== 0) {stats.push(`${gEvent.heistRiskShift > 0 ? "+" : ""}${gEvent.heistRiskShift}% Heist Odds`);}
    if (gEvent.frontDurMult !== 1) {const washSpeedPct = Math.round((1 - gEvent.frontDurMult) * 100); stats.push(`${washSpeedPct > 0 ? "+" : ""}${washSpeedPct}% Wash Speed`);}
    const isGood = gEvent.tone === "good";
    push({
      id: `global_ev_${gEvent.id}`,
      kind: isGood ? "buff" : "debuff",
      title: gEvent.name,
      source: "City Event",
      effect: stats.join(" · ") || gEvent.desc,
      remainingSec: rem,
      severity: gEvent.tone === "danger" ? "high" : "normal",
    });
  }
  const weekly = cityMods(player);
  if (weekly && weekly.id !== "neutral") {
    const isBuff = weekly.id === "festival";
    push({
      id: `weekly_city_${weekly.id}`,
      kind: isBuff ? "buff" : "debuff",
      title: `Weekly City: ${weekly.name}`,
      source: "City Event",
      effect: weekly.desc,
      remainingSec: null,
      statusTag: "WEEKLY",
      severity: weekly.id === "crackdown" ? "high" : "normal",
    });
  }
  const eraState = player.worldSim?.era;
  if (eraState?.eraId) {
    const era = getEraModifiers(eraState.eraId);
    const eraEndsAt = safeNum(eraState.endsAt, 0);
    const eraRem = eraEndsAt > now ? Math.max(0, Math.ceil(eraEndsAt - now)) : null;
    const isEraDebuff = era.id === "ELECTION_CRACKDOWN" || era.id === "HARBOR_STRIKE";
    push({
      id: `city_era_${era.id}`,
      kind: isEraDebuff ? "debuff" : "buff",
      title: `City Era: ${era.name}`,
      source: "City Era",
      effect: era.description,
      remainingSec: eraRem,
      statusTag: eraRem === null ? "ACTIVE ERA" : undefined,
      severity: era.id === "ELECTION_CRACKDOWN" ? "high" : "normal",
    });
  }
  GIRLFRIENDS.forEach((gf) => {
    if (isGirlfriendActive(player, gf.id)) {push({id: `gf_${gf.id}`, kind: "buff", title: `${gf.name} · ${gf.title}`, source: "Confidante", effect: gf.perkDesc, remainingSec: null, statusTag: "ACTIVE",});}
  });
  const ownedBigMan: string[] = Array.isArray(player.big_man_perks) ? player.big_man_perks : [];
  BIG_MAN_PERKS.forEach((perk) => {if (ownedBigMan.includes(perk.id)) {push({id: `bigman_${perk.id}`, kind: "buff", title: perk.name, source: "Big Man", effect: perk.desc, remainingSec: null, statusTag: "PERMANENT",});}});
  TURF_ZONES.forEach((zone) => {
    const ctrl = Math.max(0, Math.min(100, safeNum(player.turf_control?.[zone.id], 0)));
    if (ctrl <= 0) return;
    push({id: `turf_${zone.id}`, kind: "buff", title: `${zone.name} (${Math.round(ctrl)}% Control)`, source: "Turf Zone", effect: zone.perk, remainingSec: null, statusTag: "TERRITORY",});
  });
  const lux = luxuryEffects(player);
  const luxParts: string[] = [];
  if (lux.income > 0) luxParts.push(`+${lux.income}% Income`);
  if (lux.launder > 0) luxParts.push(`−${lux.launder}% Launder Fee`);
  if (lux.heat > 0) luxParts.push(`−${lux.heat}% Heat Gain`);
  if (lux.power > 0) luxParts.push(`+${lux.power} Fight & Defence Power`);
  if (lux.intimidation > 0) luxParts.push(`−${lux.intimidation}% Rival Power`);
  if (lux.loyalty > 0) luxParts.push(`${lux.loyalty}% Crew Morale Floor`);
  if (lux.influence > 0) luxParts.push(`+${Math.round(Math.min(1, lux.influence * 0.005) * 100)}% Heist Payout`);
  if (luxParts.length > 0) {push({id: "luxury_portfolio", kind: "buff", title: "Luxury Estate & Collection Sets", source: "Luxury", effect: luxParts.join(" · "), remainingSec: null, statusTag: "PASSIVE",});}
  const t2 = activeTier2Effects(player, now);
  const t2Parts: string[] = [];
  if (t2.attackPower > 0) t2Parts.push(`+${t2.attackPower} Attack`);
  if (t2.raidDefense > 0) t2Parts.push(`+${t2.raidDefense} Raid Defence`);
  if (t2.heatReduce > 0) t2Parts.push(`−${formatPct(t2.heatReduce)} Heat`);
  if (t2.negateHeatChance > 0) t2Parts.push(`${formatPct(t2.negateHeatChance)} Zero-Heat Chance`);
  if (t2.heistSuccessBonus > 0) t2Parts.push(`+${formatPct(t2.heistSuccessBonus)} Heist Odds`);
  if (t2.heistSpeedBonus > 0) t2Parts.push(`+${formatPct(t2.heistSpeedBonus)} Heist Speed`);
  if (t2.launderSpeedBonus > 0) t2Parts.push(`+${formatPct(t2.launderSpeedBonus)} Launder Speed`);
  if (t2.feeReduce > 0) t2Parts.push(`−${formatPct(t2.feeReduce)} Wash Fee`);
  if (t2.doubleCleanChance > 0) t2Parts.push(`${formatPct(t2.doubleCleanChance)} 2x Wash Chance`);
  if (t2.hustleIncomeBonus > 0) t2Parts.push(`+${formatPct(t2.hustleIncomeBonus)} Hustle Income`);
  if (t2.farmSpeedBonus > 0) t2Parts.push(`+${formatPct(t2.farmSpeedBonus)} Farm Speed`);
  if (t2.bribeDiscount > 0) t2Parts.push(`−${formatPct(t2.bribeDiscount)} Bribe Cost`);
  if (t2.preventPoliceRaid) t2Parts.push("Blocks Police Raids");
  if (t2.arrestHalf) t2Parts.push("−50% Arrest Time");
  if (t2.lockMorale100) t2Parts.push("Crew Morale Locked 100%");
  if (t2Parts.length > 0) {push({id: "tier2_gear_effects", kind: "buff", title: "Equipped Tier-2 Gear Traits", source: "Gear & Perks", effect: t2Parts.join(" · "), remainingSec: null, statusTag: "EQUIPPED",});}
  const hero = syndicateHeroPerkBonuses(player, now);
  const heroParts: string[] = [];
  if (hero.hustleIncomePct > 0) heroParts.push(`+${formatPct(hero.hustleIncomePct)} Hustle Income`);
  if (hero.heistPayoutPct > 0) heroParts.push(`+${formatPct(hero.heistPayoutPct)} Heist Payout`);
  if (hero.heistOddsPct > 0) heroParts.push(`+${formatPct(hero.heistOddsPct)} Heist Odds`);
  if (hero.heistSpeedPct > 0) heroParts.push(`+${formatPct(hero.heistSpeedPct)} Heist Speed`);
  if (hero.frontCapPct > 0) heroParts.push(`+${formatPct(hero.frontCapPct)} Front Cap`);
  if (hero.washSpeedPct > 0) heroParts.push(`+${formatPct(hero.washSpeedPct)} Wash Speed`);
  if (hero.feeCut > 0) heroParts.push(`−${formatPct(hero.feeCut)} Wash Fee`);
  if (hero.heatReducePct > 0) heroParts.push(`−${formatPct(hero.heatReducePct)} Heat`);
  if (hero.defenseFlat > 0) heroParts.push(`+${hero.defenseFlat} Defence`);
  if (hero.healSpeedPct > 0) heroParts.push(`+${formatPct(hero.healSpeedPct)} Clinic Speed`);
  if (heroParts.length > 0) {push({id: "syndicate_hero_perks", kind: "buff", title: "Syndicate Crew Trait Bonuses", source: "Crew Standing", effect: heroParts.join(" · "), remainingSec: null, statusTag: "ROSTER",});}
  Object.entries(BOSS_PERKS).forEach(([pid, perk]) => {
    const rank = safeNum(player.boss_perks?.[pid], 0);
    if (rank <= 0) return;
    push({id: `boss_perk_${pid}`, kind: "buff", title: `${perk.name} (R${rank})`, source: "Gear & Perks", effect: perk.desc, remainingSec: null, statusTag: "BOSS PERK",});
  });
  const mastery = masteryBonuses(player);
  const masteryParts: string[] = [];
  if (mastery.heist_mult > 0) masteryParts.push(`+${formatPct(mastery.heist_mult)} Heist Payout`);
  if (mastery.launder_eff > 0) masteryParts.push(`−${formatPct(mastery.launder_eff)} Wash Fee`);
  if (mastery.crew_wage < 0) masteryParts.push(`${Math.round(mastery.crew_wage * 100)}% Crew Wages`);
  if (mastery.passive_income > 0) masteryParts.push(`+${formatPct(mastery.passive_income)} Passive Income`);
  if (masteryParts.length > 0) {push({id: "mastery_bonuses", kind: "buff", title: "Syndicate Mastery Tiers", source: "Gear & Perks", effect: masteryParts.join(" · "), remainingSec: null, statusTag: "MASTERY",});}
  const legacyPerks = player.late_game?.legacy?.perks || {};
  LEGACY_PERKS.forEach((lp) => {
    const rank = safeNum(legacyPerks[lp.id], 0);
    if (rank <= 0) return;
    push({id: `legacy_${lp.id}`, kind: "buff", title: `${lp.name} (R${rank})`, source: "Gear & Perks", effect: lp.desc, remainingSec: null, statusTag: "LEGACY",});
  });
  Object.entries(MANSION_FACILITIES).forEach(([fid, fac]) => {
    const lvl = safeNum(player.facilities?.[fid], 0);
    if (lvl <= 0) return;
    const cond = facilityCond(player, fid);
    const tierState = conditionTier(cond);
    if (tierState === "critical") {
      push({
        id: `fac_crit_${fid}`,
        kind: "debuff",
        title: `${fac.name} Shut Down (${Math.round(cond)}%)`,
        source: "Facility",
        effect: "Critical wear — facility perks disabled until repaired",
        remainingSec: null,
        statusTag: "CRITICAL",
        severity: "high",
      });
    } else if (tierState === "worn") {
      push({
        id: `fac_worn_${fid}`,
        kind: "debuff",
        title: `${fac.name} Worn (${Math.round(cond)}%)`,
        source: "Facility",
        effect: `Perks halved until serviced (${fac.perks.join(" · ")})`,
        remainingSec: null,
        statusTag: "WORN",
        severity: "normal",
      });
    } else {
      push({
        id: `fac_ok_${fid}`,
        kind: "buff",
        title: `${fac.name} L${lvl}${tierState === "pristine" ? " · Pristine" : ""}`,
        source: "Facility",
        effect: `${tierState === "pristine" ? "1.15x Pristine boost · " : ""}${fac.perks.join(" · ")}`,
        remainingSec: null,
        statusTag: `LVL ${lvl}`,
      });
    }
  });
  if (player.area_don) {
    const don = player.area_don;
    const arch = AREA_DON_ARCHETYPES.find((a) => a.id === don.archetypeId);
    const tactic = AREA_DON_TACTICS.find((t) => t.id === don.tacticId);
    if (arch) {
      const highHeatTriggered = arch.id === "okada_raider" && heatVal > 70;
      push({
        id: `area_don_arch_${arch.id}`,
        kind: "debuff",
        title: `${don.name}: ${arch.name}`,
        source: "Area Don",
        effect: arch.desc,
        remainingSec: null,
        statusTag: highHeatTriggered ? "ACTIVE NOW" : "RIVAL DON",
        severity: highHeatTriggered ? "critical" : "normal",
      });
    }
    if (tactic) {
      const lockoutTriggered = tactic.id === "container_lockout" && heatVal > 75;
      push({
        id: `area_don_tactic_${tactic.id}`,
        kind: "debuff",
        title: `Area Don Tactic: ${tactic.name}`,
        source: "Area Don",
        effect: tactic.desc,
        remainingSec: null,
        statusTag: lockoutTriggered ? "LOCKED" : "TACTIC",
        severity: lockoutTriggered ? "high" : "normal",
      });
    }
  }
  if (player.raid && safeNum(player.raid.resolve_at, 0) > now) {
    const rivalName = RIVAL_MAP[player.raid.rival]?.name || player.raid.rival || "Rival Syndicate";
    push({
      id: "debuff_incoming_raid",
      kind: "debuff",
      title: `Incoming Raid: ${rivalName}`,
      source: "Rivals & Raid",
      effect: `Attack power ${Math.round(safeNum(player.raid.attack, 0))} targeting compound cash`,
      remainingSec: Math.max(0, Math.ceil(safeNum(player.raid.resolve_at, now) - now)),
      severity: "critical",
    });
  }
  const highGrudges = Object.entries(player.grudges || {}) .filter(([, g]) => safeNum(g, 0) >= 50) .map(([rid, g]) => ({name: RIVAL_MAP[rid]?.name || rid, val: Math.round(safeNum(g, 0)),}));
  if (highGrudges.length > 0) {
    const maxG = Math.max(...highGrudges.map((x) => x.val));
    push({
      id: "debuff_rival_grudges",
      kind: "debuff",
      title: `Hostile Rival Grudges (${highGrudges.length})`,
      source: "Rivals & Raid",
      effect: `${highGrudges.map((x) => `${x.name} (${x.val})`).join(", ")} — counter-raids & +${Math.round((maxG / 100) * 25)}% power`,
      remainingSec: null,
      statusTag: "HOSTILE",
      severity: maxG >= 80 ? "high" : "normal",
    });
  }
  const seizedMap = player.late_game?.syndicate?.seized || {};
  const seizedList = Object.entries(seizedMap).map(([key, rid]) => {
    const [kind, id] = key.split(":");
    const assetName = kind === "hustle" ? HUSTLE_MAP[id]?.name || id : FRONT_MAP[id]?.name || id;
    const rivalName = RIVAL_MAP[String(rid)]?.name || String(rid);
    return `${assetName} (${rivalName})`;
  });
  if (seizedList.length > 0) {
    push({
      id: "debuff_seized_turf",
      kind: "debuff",
      title: `Seized Operations (${seizedList.length})`,
      source: "Rivals & Raid",
      effect: `${seizedList.join(", ")} offline until retaken or settled`,
      remainingSec: null,
      statusTag: "SEIZED",
      severity: "high",
    });
  }
  const lockedDistricts = Object.values(player.worldSim?.districts || {}).filter((d: any) => Boolean(d?.isLockdown)) as any[];
  if (lockedDistricts.length > 0) {
    push({
      id: "debuff_district_lockdown",
      kind: "debuff",
      title: `District Lockdown (${lockedDistricts.length})`,
      source: "Heat & Custody",
      effect: `${lockedDistricts.map((d) => d.shortName || d.name).join(", ")}: side hustles −55% until heat < 50%`,
      remainingSec: null,
      statusTag: "LOCKDOWN",
      severity: "high",
    });
  }
  const med = medicalInfo(player, now);
  med.patients.forEach((pt: any) => {
    const isLockup = pt.recovery_status === "LOCKUP";
    push({
      id: `crew_out_${pt.id}`,
      kind: "debuff",
      title: `${pt.name}: ${isLockup ? "Police Lockup" : `Clinic (${pt.sev_name})`}`,
      source: "Crew & Assets",
      effect: isLockup ? `${pt.src} — out of action until released or bailed` : `${pt.src} — serving mandatory recovery (${pt.in_clinic ? "Clinic Bed" : "Resting 25%"})`,
      remainingSec: Math.max(0, safeNum(pt.left, 0)),
      severity: isLockup ? "high" : "normal",
    });
  });
  (player.crew || []).forEach((c: any) => {
    if (!c) return;
    if (c.status === "kidnapped") {
      push({
        id: `crew_kidnapped_${c.id}`,
        kind: "debuff",
        title: `${c.name}: Kidnapped`,
        source: "Crew & Assets",
        effect: "Operative missing and unavailable until rescued",
        remainingSec: null,
        statusTag: "MISSING",
        severity: "critical",
      });
    }
    const morale = safeNum(c.morale, 85);
    if (morale < 40) {
      push({
        id: `crew_low_morale_${c.id}`,
        kind: "debuff",
        title: `${c.name}: Low Morale (${Math.round(morale)}%)`,
        source: "Crew & Assets",
        effect: "−25% to all effective operative stats until rested or paid",
        remainingSec: null,
        statusTag: "MORALE",
      });
    }
  });
  const highMoraleCrew = (player.crew || []).filter((c: any) => c && safeNum(c.morale, 85) >= 80);
  if (highMoraleCrew.length > 0) {
    push({
      id: "crew_high_morale",
      kind: "buff",
      title: `Peak Crew Morale (${highMoraleCrew.length} Operative${highMoraleCrew.length === 1 ? "" : "s"})`,
      source: "Crew Standing",
      effect: "+15% effective Muscle, Brains, Wheels & Stealth at 80%+ morale",
      remainingSec: null,
      statusTag: "MORALE 80%+",
    });
  }
  const skillEval = evaluateBossSkillTree(player.v3_skill_tree);
  if (skillEval.totalHired > 0) {
    const parts: string[] = [];
    if (skillEval.totalYieldBonusPct > 0) parts.push(`+${skillEval.totalYieldBonusPct}% Yield`);
    if (skillEval.totalHeatReductionPct > 0) parts.push(`-${skillEval.totalHeatReductionPct}% Heat`);
    parts.push(`${skillEval.totalLinks} Synergy Link${skillEval.totalLinks === 1 ? "" : "s"}`);
    push({
      id: "boss_specialist_skill_tree",
      kind: "buff",
      title: `Boss Specialist Skill Tree (${skillEval.totalHired}/${skillEval.totalSlots})`,
      source: "Gear & Perks",
      effect: parts.join(" · "),
      remainingSec: null,
      statusTag: `${skillEval.totalLinks} LINKS`,
    });
  }
  let wornAssets = 0;
  let criticalAssets = 0;
  Object.keys(player.hustles || {}).forEach((hid) => {
    if (!HUSTLE_MAP[hid]) return;
    const t = conditionTier(hustleCond(player, hid));
    if (t === "critical") criticalAssets += 1; else if (t === "worn") wornAssets += 1;
  });
  Object.entries(player.fronts || {}).forEach(([fid, lvl]) => {
    if (safeNum(lvl, 0) <= 0 || !FRONT_MAP[fid]) return;
    const t = conditionTier(frontCond(player, fid));
    if (t === "critical") criticalAssets += 1; else if (t === "worn") wornAssets += 1;
  });
  if (criticalAssets > 0 || wornAssets > 0) {
    const parts: string[] = [];
    if (criticalAssets > 0) parts.push(`${criticalAssets} shut down (0% output)`);
    if (wornAssets > 0) parts.push(`${wornAssets} worn (−50% output)`);
    push({
      id: "debuff_asset_wear",
      kind: "debuff",
      title: "Business Maintenance Needed",
      source: "Crew & Assets",
      effect: parts.join(" · "),
      remainingSec: null,
      statusTag: criticalAssets > 0 ? "CRITICAL" : "WORN",
      severity: criticalAssets > 0 ? "high" : "normal",
    });
  }
  if (player.bank_loan && (player.bank_loan.liquidated || safeNum(player.bank_loan.consecutiveMissed, 0) > 0)) {
    const missed = safeNum(player.bank_loan.consecutiveMissed, 0);
    push({
      id: "debuff_bank_loan",
      kind: "debuff",
      title: player.bank_loan.liquidated ? "Bank Loan Liquidated" : "Overdue Bank Loan",
      source: "Crew & Assets",
      effect: player.bank_loan.liquidated ? "Collateral seized due to defaulted loan payments" : `${missed} missed daily payment${missed === 1 ? "" : "s"} — penalty fees accruing`,
      remainingSec: null,
      statusTag: "DEBT",
      severity: player.bank_loan.liquidated ? "critical" : "high",
    });
  }
  const severityWeight: Record<NonNullable<StatusEffectEntry["severity"]>, number> = {critical: 3, high: 2, normal: 1,};
  buffs.sort((a, b) => {
    const aTimed = a.remainingSec !== null ? 0 : 1;
    const bTimed = b.remainingSec !== null ? 0 : 1;
    if (aTimed !== bTimed) return aTimed - bTimed;
    if (a.remainingSec !== null && b.remainingSec !== null) return a.remainingSec - b.remainingSec;
    return a.title.localeCompare(b.title);
  });
  debuffs.sort((a, b) => {
    const sa = severityWeight[a.severity || "normal"];
    const sb = severityWeight[b.severity || "normal"];
    if (sa !== sb) return sb - sa;
    const aTimed = a.remainingSec !== null ? 0 : 1;
    const bTimed = b.remainingSec !== null ? 0 : 1;
    if (aTimed !== bTimed) return aTimed - bTimed;
    return a.title.localeCompare(b.title);
  });
  return {buffs, debuffs, totalBuffs: buffs.length, totalDebuffs: debuffs.length,};
}
