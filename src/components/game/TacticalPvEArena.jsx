import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast, flushToastQueue } from "../../lib/toastGate";
import {
  AlertTriangle,
  ArrowLeftRight,
  Brain,
  Car,
  CheckCircle2,
  ChevronRight,
  Coins,
  Crosshair,
  Crown,
  Droplets,
  Dumbbell,
  EyeOff,
  Flame,
  Footprints,
  Glasses,
  HardHat,
  HeartPulse,
  Layers,
  Lock,
  Play,
  Radio,
  RotateCcw,
  Shield,
  ShieldCheck,
  Shirt,
  Skull,
  Sparkles,
  Sword,
  Swords,
  Target,
  TrendingUp,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useGame, registerArenaCombatDeps } from "../../store/game";
import { cedi } from "../../lib/fmt";
import { TIER_PALETTE } from "../../data/gameData";
import { holderOf } from "../../lib/gear";
import { getRivalLeaderPersona } from "../../lib/npcPersonas";
import {calcCrewMaxHp, crewStat, fastHealCost, loadoutPower, traitAtkMult,} from "../../engine/gameEngine";
import {hasBallisticArmorEquipped, resolveWeaponVfxProfile,} from "../../store/slices/combatSlice";
import * as _archrivalSuccessionMod from "../../lib/archrivalSuccession";
import * as _enemyLoadoutMod from "../../lib/enemyLoadout";
const { getRivalTierFromPower } = _archrivalSuccessionMod;
const { buildEnemyLoadoutEntries, buildEnemyProfile, getEnemyHpKey, getStoredEnemyHp } = _enemyLoadoutMod;
registerArenaCombatDeps(_archrivalSuccessionMod, _enemyLoadoutMod);
import { DOJO_MIN_FREE_CREW, getCrewBusyReason, isCrewFreeForTacticalPvE, resolveDojoOutcome } from "../../lib/dojoSpar";
import { DOJO_DRILLS, getDojoDrillDef, resolveEnemyExchange, resolvePlayerExchange, stepRoundStatusMap } from "../../engine/tacticalCombatEngine";
import { arrestCrewToNsawam, isHardcoreMode, resolveHardcoreLethalOutcome, VENGEANCE_DURATION_SEC } from "../../engine/hardcoreStakes";
import { playClick, playCombatSfx, playSuspenseSfx } from "../../lib/sound";
import { triggerHaptic } from "../../lib/haptics";
import CrewTypeIcon from "./CrewTypeIcon";
import { Portrait } from "./v9";
import FightScene, { classifyWeaponVisual } from "./FightScene";
import EnemyCrewStrip from "./EnemyCrewStrip";
import { pauseCityCanvas, resumeCityCanvas } from "../three/pixel";
export const MAX_HP = 330;
export const MAX_ROUNDS = 6;
export const CRITICAL_HP_THRESHOLD = 82;
export const COUNTDOWN_SECONDS = 3;
export const COMBO_START_HITS = 3;
export const COMBO_DMG_MULT = 1.5;
export const ARCHRIVAL_MIN_POWER = 330;
export const ARCHRIVAL_MAX_POWER = 433;
export const RIVAL_GENERAL_MIN_POWER = 16;
export const RIVAL_GENERAL_MAX_POWER = 220;
export const POWER_BASE = 10;
export const PREDICTABLE_PENALTY_MULT = 0.7;
export const COUNTER_WIN_MULT = 1.45;
export const MIN_HIT_DMG = 12;
export const CLASH_MULT = 1.0;
export const MIN_CLASH_DMG = 8;
export const COMBAT_EDGE_DMG = 6;
export const BASE_EVADE = 0.1;
export const EVADE_DRV_SCALE = 0.025;
export const EVADE_DIFF_SCALE = 0.015;
export const EVADE_MIN = 0.05;
export const EVADE_MAX = 0.55;
export const EVADE_DMG_MULT = 0.5;
export const DEADEYE_INTEL_MULT = 1.35;
export const DEADEYE_EVADE_PIERCE = 0.5;
export const OVERWATCH_MULT = 1.25;
export const BUCKSHOT_BONUS_DMG = 8;
export const DOUBLE_TAP_MULT = 1.2;
export const ARMOR_PIERCER_CRIT = 14;
export const ARMOR_PIERCER_EVADE_MULT = 0.75;
export const BLEED_DURATION = 2;
export const BLEED_DMG = 8;
export const BACKSTAB_MULT = 1.35;
export const STUN_EVADE_MULT = 0.4;
export const BASE_WEIGHT = 1.0;
export const REPEAT_DAMPING = 0.65;
export const TRAIT_SYNERGY_WEIGHT = 0.4;
export const BASE_READ = 0.2;
export const CHR_READ_SCALE = 0.025;
export const MAX_READ_WEIGHT = 0.85;
export const SPAM_COUNTER_MULT = 1.4;
export const FAV_COUNTER_MULT = 1.25;
export const HIGH_INTEL_ACC = 0.85;
export const LOW_INTEL_ACC = 0.55;
export const BOOSTED_INTEL_ACCURACY = 0.95;
export const LIGHT_WOUND_MIN_HP = 198;
export const MODERATE_WOUND_MIN_HP = 82;
export const LIGHT_RECOVERY_TIME = "15 minutes";
export const MODERATE_RECOVERY_TIME = "1 hour";
export const CRITICAL_RECOVERY_TIME = "4 hours";
export const SLOTS = {
  primary: { key: "primary", name: "Primary", beats: "secondary", label: "Rifle / SMG" },
  secondary: { key: "secondary", name: "Secondary", beats: "melee", label: "Sidearm" },
  melee: { key: "melee", name: "Melee", beats: "primary", label: "Blade / Baton" },
};
const CREW_EQUIPMENT_SLOTS = [
  { id: "primary", name: "Primary", icon: Crosshair },
  { id: "secondary", name: "Sidearm", icon: Target },
  { id: "melee", name: "Melee", icon: Sword },
  { id: "hat", name: "Hat", icon: HardHat },
  { id: "top", name: "Top", icon: Shirt },
  { id: "bottom", name: "Bottom", icon: Layers },
  { id: "shoes", name: "Shoes", icon: Footprints },
];
export const WEAPON_CATALOG = [
  {
    id: "w_prim_1",
    slot: "primary",
    name: "AK-47 Deadeye",
    rarity: "Epic",
    tier: 3,
    powerBonus: 12,
    statBonus: { combat: 4, stealth: 5, driving: 0, charisma: 0 },
    trait: "DEADEYE",
    traitDesc: "Precision intel & evasion pierce.",
  },
  {
    id: "w_prim_2",
    slot: "primary",
    name: "FN FAL Overwatch",
    rarity: "Rare",
    tier: 2,
    powerBonus: 10,
    statBonus: { combat: 5, stealth: 2, driving: 1, charisma: 0 },
    trait: "OVERWATCH",
    traitDesc: "Surge on swap into Primary.",
  },
  {
    id: "w_prim_3",
    slot: "primary",
    name: "Remington 870 Buckshot",
    rarity: "Uncommon",
    tier: 1,
    powerBonus: 8,
    statBonus: { combat: 6, stealth: 0, driving: 0, charisma: 0 },
    trait: "BUCKSHOT",
    traitDesc: "Bonus damage on mirror clashes.",
  },
  {
    id: "w_sec_1",
    slot: "secondary",
    name: "Glock 18 Double Tap",
    rarity: "Rare",
    tier: 2,
    powerBonus: 8,
    statBonus: { combat: 2, driving: 4, stealth: 2, charisma: 0 },
    trait: "DOUBLE TAP",
    traitDesc: "Surge on swap into Secondary.",
  },
  {
    id: "w_sec_2",
    slot: "secondary",
    name: "Colt Python Piercer",
    rarity: "Epic",
    tier: 3,
    powerBonus: 11,
    statBonus: { combat: 4, driving: 3, stealth: 1, charisma: 0 },
    trait: "ARMOR PIERCER",
    traitDesc: "Heavy crit on counter win.",
  },
  {
    id: "w_sec_3",
    slot: "secondary",
    name: "Beretta Ghost 9mm",
    rarity: "Epic",
    tier: 3,
    powerBonus: 7,
    statBonus: { combat: 2, driving: 3, stealth: 4, charisma: 2 },
    trait: "GHOST ROUND",
    traitDesc: "Clears heat & sharpens intel.",
  },
  {
    id: "w_melee_1",
    slot: "melee",
    name: "Osu Butcher Machete",
    rarity: "Rare",
    tier: 2,
    powerBonus: 9,
    statBonus: { combat: 5, stealth: 3, driving: 0, charisma: 0 },
    trait: "BLEED OUT",
    traitDesc: "Inflicts Bleed on counter win.",
  },
  {
    id: "w_melee_2",
    slot: "melee",
    name: "Silent Stiletto",
    rarity: "Epic",
    tier: 3,
    powerBonus: 10,
    statBonus: { combat: 4, stealth: 6, driving: 0, charisma: 0 },
    trait: "BACKSTAB",
    traitDesc: "Punishes enemy Primary rounds.",
  },
  {
    id: "w_melee_3",
    slot: "melee",
    name: "Shock Baton Stunner",
    rarity: "Uncommon",
    tier: 1,
    powerBonus: 6,
    statBonus: { combat: 3, stealth: 2, driving: 2, charisma: 0 },
    trait: "STUN LOCK",
    traitDesc: "Stuns target on counter win.",
  },
];
function compressArenaStat(raw) {
  const n = Math.max(4, Math.round(Number(raw) || 8));
  if (n <= 24) return n;
  return 24 + Math.round(Math.sqrt(n - 24) * 2.8);
}
function getCounterSlot(move) {
  if (move === "primary") return "secondary";
  if (move === "secondary") return "melee";
  return "primary";
}
function clamp(v, lo, hi) {return Math.max(lo, Math.min(hi, v));}
function slotToVfxProfile(slotKey, weapon) {
  if (weapon?.equipped && weapon?.gearDef) {return resolveWeaponVfxProfile(`${weapon.gearDef.id || ""} ${weapon.gearDef.name || ""}`);}
  if (slotKey === "primary") return "BALLISTIC_SUPPRESS";
  if (slotKey === "secondary") return "TACTICAL_STUN";
  return "BLUNT_KNOCKBACK";
}
function slotToMovePose(slotKey, isCombo = false) {
  if (isCombo) return "combo";
  if (slotKey === "melee") return "kick";
  return "punch";
}
export function getEffectiveStats(base, loadout) {
  const stats = {combat: base.combat, driving: base.driving, stealth: base.stealth, charisma: base.charisma,};
  Object.values(loadout || {}).forEach((w) => {
    if (w?.statBonus) {
      stats.combat += Number(w.statBonus.combat || 0);
      stats.driving += Number(w.statBonus.driving || 0);
      stats.stealth += Number(w.statBonus.stealth || 0);
      stats.charisma += Number(w.statBonus.charisma || 0);
    }
  });
  return stats;
}
export function getSlotPower(slotKey, base, loadout) {
  const eff = getEffectiveStats(base, loadout);
  const weapon = loadout?.[slotKey];
  const pBonus = Number(weapon?.powerBonus || 0) + Number(weapon?.armoryBonus || 0);
  let secTerm = 0;
  if (slotKey === "primary") secTerm = eff.stealth * 0.3; else if (slotKey === "secondary") secTerm = eff.driving * 0.3; else if (slotKey === "melee") secTerm = eff.stealth * 0.3;
  return Math.round(POWER_BASE + eff.combat * 0.5 + secTerm + pBonus);
}
export function calcEvadeChance(defBase, defLoadout, atkBase, atkLoadout) {
  const defEff = getEffectiveStats(defBase, defLoadout);
  const atkEff = getEffectiveStats(atkBase, atkLoadout);
  const chance = BASE_EVADE + defEff.driving * EVADE_DRV_SCALE + Math.max(0, defEff.driving - atkEff.driving) * EVADE_DIFF_SCALE;
  return clamp(chance, EVADE_MIN, EVADE_MAX);
}
export function evaluateInjurySeverity(hp, isLoser, allowPermadeath = true) {
  if (hp <= 0) {
    if (!allowPermadeath) {
      return {label: "CLINIC TRAUMA", badgeClass: "text-rose-400", recovery: CRITICAL_RECOVERY_TIME, sev: 2, permadeath: false, desc: "Operative evacuated to Underground Clinic for recovery after tactical setback.",};
    }
    return {
      label: "KIA — PERMADEATH",
      badgeClass: "text-rose-400",
      recovery: "PERMANENT LOSS",
      sev: 4,
      permadeath: true,
      desc: "Operative was killed in action and permanently lost from your roster. Equipped gear returned to armory.",
    };
  }
  if (!isLoser) {return {label: "NOT INJURED", badgeClass: "text-emerald-400", recovery: "0 minutes", sev: 0, permadeath: false, desc: "Winning fighter is unharmed and ready for duty.",};}
  if (hp >= LIGHT_WOUND_MIN_HP) {return {label: "LIGHT WOUNDS", badgeClass: "text-amber-400", recovery: LIGHT_RECOVERY_TIME, sev: 1, permadeath: false, desc: "Minor bruising. Brief clinic recovery needed.",};}
  if (hp >= MODERATE_WOUND_MIN_HP) {
    return {label: "MODERATE INJURY", badgeClass: "text-orange-400", recovery: MODERATE_RECOVERY_TIME, sev: 2, permadeath: false, desc: "Requires clinic treatment before next deployment.",};
  }
  return {label: "CRITICAL TRAUMA", badgeClass: "text-rose-400", recovery: CRITICAL_RECOVERY_TIME, sev: 3, permadeath: false, desc: "Heavy trauma. Intensive clinic recovery required.",};
}
function mapOwnedGearToArenaWeapon(slot, gearDef, ownedItem) {
  if (!gearDef) {
    return {
      id: `empty_${slot}`,
      slot,
      name: "Base Power",
      displayName: "Base Power",
      equipped: false,
      equippedGearName: null,
      gearDef: null,
      rarity: "Base",
      tier: 0,
      tierColor: "#71717a",
      powerBonus: 0,
      armoryBonus: 0,
      statBonus: { combat: 0, driving: 0, stealth: 0, charisma: 0 },
      trait: "BASE POWER",
      traitDesc: "Empty slot — fights using operative base stats only.",
    };
  }
  const key = `${gearDef?.id || ""} ${gearDef?.name || ""}`.toLowerCase();
  const slotWeapons = WEAPON_CATALOG.filter((w) => w.slot === slot);
  let matched = slotWeapons[0];
  if (slot === "primary") {
    if (key.includes("shot") || key.includes("pump") || key.includes("buck") || key.includes("breach") || key.includes("dbl")) {matched = WEAPON_CATALOG.find((w) => w.id === "w_prim_3") || slotWeapons[0];} else if (key.includes("fal") || key.includes("smg") || key.includes("viper") || key.includes("uzi") || key.includes("lmg")) {matched = WEAPON_CATALOG.find((w) => w.id === "w_prim_2") || slotWeapons[0];} else {matched = WEAPON_CATALOG.find((w) => w.id === "w_prim_1") || slotWeapons[0];}
  } else if (slot === "secondary") {
    if (key.includes("revolver") || key.includes("python") || key.includes("hawk") || key.includes("phantom") || key.includes("pierc")) {matched = WEAPON_CATALOG.find((w) => w.id === "w_sec_2") || slotWeapons[0];} else if (key.includes("ghost") || key.includes("silenc") || key.includes("stun") || key.includes("taser") || key.includes("380")) {matched = WEAPON_CATALOG.find((w) => w.id === "w_sec_3") || slotWeapons[0];} else {matched = WEAPON_CATALOG.find((w) => w.id === "w_sec_1") || slotWeapons[0];}
  } else if (slot === "melee") {
    if (key.includes("bat") || key.includes("stun") || key.includes("chain") || key.includes("knuckle")) {matched = WEAPON_CATALOG.find((w) => w.id === "w_melee_3") || slotWeapons[0];} else if (key.includes("stiletto") || key.includes("spear") || key.includes("dagger") || key.includes("cleaver")) {matched = WEAPON_CATALOG.find((w) => w.id === "w_melee_2") || slotWeapons[0];} else {matched = WEAPON_CATALOG.find((w) => w.id === "w_melee_1") || slotWeapons[0];}
  }
  const upgradeLvl = Number(ownedItem?.lvl || 0);
  const rawGearPower = Number(gearDef.power || 0);
  const realPowerBonus = Math.max(2, Math.round(rawGearPower * 0.4 + upgradeLvl * 1.5));
  const tierVal = Math.max(1, Number(gearDef.tier || 1));
  const armoryBonus = Math.min(12, Math.max(0, tierVal - 1 + upgradeLvl));
  const realStatBonus = { combat: 0, driving: 0, stealth: 0, charisma: 0 };
  const modVal = Number(gearDef.mod || 0);
  if (gearDef.stat === "muscle") realStatBonus.combat += modVal;
  else if (gearDef.stat === "wheels") realStatBonus.driving += modVal; else if (gearDef.stat === "stealth") realStatBonus.stealth += modVal; else if (gearDef.stat === "brains") realStatBonus.charisma += modVal;
  const displayName = upgradeLvl > 0 ? `${gearDef.name} +${upgradeLvl}` : gearDef.name;
  return {
    id: gearDef.id,
    slot,
    name: gearDef.name,
    displayName,
    equipped: true,
    equippedGearName: gearDef.name,
    gearDef,
    rarity: gearDef.rarity || matched.rarity,
    tier: tierVal,
    tierColor: TIER_PALETTE[tierVal] || gearDef.color || "#F5A623",
    powerBonus: realPowerBonus,
    armoryBonus,
    statBonus: realStatBonus,
    trait: matched.trait,
    traitDesc: matched.traitDesc,
  };
}
function resolveCrewSlotGear(crewMember, slot, safePlayer, gearMap) {
  const uid = crewMember?.loadout?.[slot];
  if (!uid) return { owned: null, def: null };
  const initialGear = Array.isArray(crewMember?.initial_gear) ? crewMember.initial_gear : [];
  const owned = safePlayer.gear.find((g) => g?.uid === uid) || initialGear.find((g) => g?.uid === uid || g?.id === uid) || (gearMap[uid] ? { uid, id: uid, lvl: 0 } : null);
  const def = owned ? gearMap[owned.id] || owned : gearMap[uid] || null;
  if (!def || def.slot !== slot) return { owned: null, def: null };
  return { owned, def };
}
function resolveCrewArenaProfile(crewMember, safePlayer, gearMap) {
  const safeCrewStat = (stat) => {try {return crewStat(crewMember, stat, safePlayer);} catch {return Number(crewMember?.stats?.[stat] || 5);}};
  const rawStats = {combat: safeCrewStat("muscle"), driving: safeCrewStat("wheels"), stealth: safeCrewStat("stealth"), charisma: safeCrewStat("brains"),};
  const weaponLoadout = {};
  const visualGear = {};
  const equippedIds = [];
  CREW_EQUIPMENT_SLOTS.forEach(({ id: slot }) => {
    const { owned, def } = resolveCrewSlotGear(crewMember, slot, safePlayer, gearMap);
    if (def) {visualGear[slot] = def; equippedIds.push(`${def.id || ""} ${def.name || ""}`);}
    if (slot === "primary" || slot === "secondary" || slot === "melee") {weaponLoadout[slot] = mapOwnedGearToArenaWeapon(slot, def, owned);}
  });
  const lvl = Number(crewMember?.lvl || 1);
  const rawStatSum = rawStats.combat + rawStats.driving + rawStats.stealth + rawStats.charisma;
  let crewPwr = 0;
  try {
    const gearPow = Number(loadoutPower(safePlayer, crewMember.loadout, crewMember)) || 0;
    const foundryBonus = 1 + (safePlayer?.workshop?.up?.foundry || safePlayer?.workshop?.up?.weapon_quality || 0) * 0.05;
    const commanderBonus = Number(safePlayer?.boss_perks?.commander || 0) * 4;
    const computed = Math.round((Math.round((rawStatSum + lvl * 2 + gearPow) * traitAtkMult(crewMember)) + commanderBonus) * foundryBonus);
    crewPwr = Number.isFinite(computed) ? computed : Math.round(rawStatSum + lvl * 4);
  } catch {crewPwr = Math.round(rawStatSum + lvl * 4);}
  const maxHp = calcCrewMaxHp(crewMember);
  const rawHp = crewMember?.hp;
  const currentHp = rawHp !== undefined && rawHp !== null && Number.isFinite(Number(rawHp)) ? Math.max(0, Math.min(maxHp, Math.round(Number(rawHp)))) : maxHp;
  return {
    id: crewMember.id,
    crew: crewMember,
    name: crewMember.name || "Operative",
    role: crewMember.arch || "enforcer",
    lvl,
    merc: Boolean(crewMember.merc),
    look: crewMember.look || {},
    gender: crewMember.look?.gender || crewMember.gender || "male",
    rawStats,
    weaponLoadout,
    visualGear,
    hasArmor: hasBallisticArmorEquipped(equippedIds),
    power: Math.max(15, Number.isFinite(crewPwr) ? crewPwr : 15),
    maxHp,
    currentHp,
  };
}
function hashSeed(str = "") {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {h ^= str.charCodeAt(i); h = Math.imul(h, 16777619);}
  return h >>> 0;
}
export default function TacticalPvEArena() {
  const isOpen = useGame((s) => Boolean(s.tacticalArenaModal?.open));
  if (!isOpen) return null;
  return <TacticalPvEArenaInner />;
}
function TacticalPvEArenaInner() {
  const p = useGame((s) => s.player);
  const config = useGame((s) => s.config);
  const tacticalArenaModal = useGame((s) => s.tacticalArenaModal);
  const closeTacticalArena = useGame((s) => s.closeTacticalArena);
  const resetCombatOverrides = useGame((s) => s.resetCombatOverrides);
  const act = useGame((s) => s.act);
  const gearMap = useMemo(() => {
    const map = {};
    (config?.gear || []).forEach((g) => {if (g?.id) map[g.id] = g;});
    return map;
  }, [config?.gear]);
  const safePlayer = useMemo(() => {if (!p) return null; return {...p, gear: Array.isArray(p.gear) ? p.gear : [], boss_perks: p.boss_perks || {}, loadout: p.loadout || {},};}, [p]);
  const isDojo = tacticalArenaModal?.kind === "dojo_spar";
  const allowHeistId = tacticalArenaModal?.kind === "heist_ambush" ? tacticalArenaModal?.heistId || null : null;
  const { crewFighters, unavailableCrew } = useMemo(() => {
    if (!safePlayer) return { crewFighters: [], unavailableCrew: [] };
    const nowSec = Date.now() / 1000;
    const free = [];
    const busy = [];
    for (const c of safePlayer.crew || []) {
      if (!c) continue;
      const busyReason = getCrewBusyReason(c, safePlayer, nowSec, { allowHeistId });
      const profile = resolveCrewArenaProfile(c, safePlayer, gearMap);
      if (busyReason === null) free.push(profile);
      else busy.push({ ...profile, busyReason });
    }
    return { crewFighters: free, unavailableCrew: busy };
  }, [safePlayer, gearMap, allowHeistId]);
  const [selectedCrewId, setSelectedCrewId] = useState(null);
  const [opponentCrewId, setOpponentCrewId] = useState(null);
  const [lockedFighter, setLockedFighter] = useState(null);
  const [lockedOpponentCrew, setLockedOpponentCrew] = useState(null);
  const [lockedArenaData, setLockedArenaData] = useState(null);
  const [crewPickerOpen, setCrewPickerOpen] = useState(false);
  const [crewPickerTarget, setCrewPickerTarget] = useState("player");
  const [editingSlot, setEditingSlot] = useState(null);
  const [screen, setScreen] = useState("loadout");
  const [matchState, setMatchState] = useState(null);
  const [intel, setIntel] = useState(null);
  const [combatLog, setCombatLog] = useState([]);
  const [countdown, setCountdown] = useState(null);
  const [halftimeInfo, setHalftimeInfo] = useState(null);
  const [queuedMove, setQueuedMove] = useState(null);
  const [sceneBeat, setSceneBeat] = useState(null);
  const [impactFx, setImpactFx] = useState(null);
  const [commitResult, setCommitResult] = useState(null);
  const [debriefInfo, setDebriefInfo] = useState(null);
  const [dojoDrillId, setDojoDrillId] = useState("standard_spar");
  const mountedRef = useRef(true);
  const matchConcludedRef = useRef(false);
  const countdownTimerRef = useRef(null);
  const halftimeTimerRef = useRef(null);
  const halftimePendingRef = useRef(null);
  const beatTimersRef = useRef(new Set());
  const pendingMoveRef = useRef(null);
  const matchStateRef = useRef(null);
  const combatLogRef = useRef([]);
  const queuedMoveRef = useRef(null);
  const activeCrewRef = useRef(null);
  const activeOpponentRef = useRef(null);
  const handleSelectMoveRef = useRef(null);
  const clearHalftimeTimer = () => {if (halftimeTimerRef.current) {clearTimeout(halftimeTimerRef.current); halftimeTimerRef.current = null;} halftimePendingRef.current = null;};
  const clearBeatTimers = () => {beatTimersRef.current.forEach((t) => clearTimeout(t)); beatTimersRef.current.clear();};
  const scheduleBeatTimer = (fn, ms) => {
    const id = setTimeout(() => {
      beatTimersRef.current.delete(id);
      if (!mountedRef.current) return;
      fn();
    }, Math.max(0, Math.round(ms)));
    beatTimersRef.current.add(id);
    return id;
  };
  const setQueuedMoveSafe = (slot) => {queuedMoveRef.current = slot; setQueuedMove(slot);};
  useEffect(() => {matchStateRef.current = matchState;}, [matchState]);
  useEffect(() => {combatLogRef.current = combatLog;}, [combatLog]);
  useEffect(() => {
    if (!crewFighters.length) return;
    if (!selectedCrewId || !crewFighters.some((f) => f.id === selectedCrewId)) {
      const healthiest = [...crewFighters].sort((a, b) => b.currentHp - a.currentHp)[0];
      setSelectedCrewId(healthiest?.id || crewFighters[0].id);
    }
  }, [crewFighters, selectedCrewId]);
  useEffect(() => {
    if (!isDojo || crewFighters.length < DOJO_MIN_FREE_CREW) return;
    if (!opponentCrewId || opponentCrewId === selectedCrewId || !crewFighters.some((f) => f.id === opponentCrewId)) {
      const alt = crewFighters.find((f) => f.id !== selectedCrewId) || null;
      if (alt) setOpponentCrewId(alt.id);
    }
  }, [isDojo, crewFighters, selectedCrewId, opponentCrewId]);
  const selectedCrew = useMemo(() => {if (!crewFighters.length) return null; return crewFighters.find((f) => f.id === selectedCrewId) || crewFighters[0];}, [crewFighters, selectedCrewId]);
  const opponentCrew = useMemo(() => {
    if (!isDojo || crewFighters.length < DOJO_MIN_FREE_CREW) return null;
    return crewFighters.find((f) => f.id === opponentCrewId && f.id !== selectedCrew?.id) || crewFighters.find((f) => f.id !== selectedCrew?.id) || null;
  }, [isDojo, crewFighters, opponentCrewId, selectedCrew]);
  const derivedArenaData = useMemo(() => {
    if (!safePlayer || !tacticalArenaModal?.open || !selectedCrew) return null;
    const rawPlayerStats = selectedCrew.rawStats;
    const playerBase = {
      combat: compressArenaStat(rawPlayerStats.combat),
      driving: compressArenaStat(rawPlayerStats.driving),
      stealth: compressArenaStat(rawPlayerStats.stealth),
      charisma: compressArenaStat(rawPlayerStats.charisma),
    };
    const myPow = selectedCrew.power;
    if (isDojo) {
      if (!opponentCrew) return null;
      const drillScale = getDojoDrillDef(dojoDrillId).enemyPowerScale;
      const cpuBase = {
        combat: Math.max(1, Math.round(compressArenaStat(opponentCrew.rawStats.combat) * drillScale)),
        driving: Math.max(1, Math.round(compressArenaStat(opponentCrew.rawStats.driving) * drillScale)),
        stealth: Math.max(1, Math.round(compressArenaStat(opponentCrew.rawStats.stealth) * drillScale)),
        charisma: Math.max(1, Math.round(compressArenaStat(opponentCrew.rawStats.charisma) * drillScale)),
      };
      const enemyStats = {
        muscle: opponentCrew.rawStats.combat,
        wheels: opponentCrew.rawStats.driving,
        brains: opponentCrew.rawStats.charisma,
        stealth: opponentCrew.rawStats.stealth,
      };
      return {
        rawPlayerStats,
        playerBase,
        cpuBase,
        myPow,
        bracketedEnemyPow: Math.max(15, Math.round(opponentCrew.power * drillScale)),
        fighterLoadout: selectedCrew.weaponLoadout,
        cpuLoadout: opponentCrew.weaponLoadout,
        enemyLook: opponentCrew.look,
        enemyGender: opponentCrew.gender,
        enemyGear: opponentCrew.visualGear,
        enemyStats,
        cpuMaxHp: opponentCrew.maxHp,
        cpuHasArmor: opponentCrew.hasArmor,
        opponentName: opponentCrew.name,
      };
    }
    const seed = hashSeed(`${tacticalArenaModal.enemyName}:${tacticalArenaModal.rivalId || ""}:${tacticalArenaModal.enemyGeneralId || ""}`);
    let bracketedEnemyPow;
    if (tacticalArenaModal.kind === "elite_bounty") {bracketedEnemyPow = clamp(Math.round(Number(tacticalArenaModal.enemyPower) || 380), ARCHRIVAL_MIN_POWER, ARCHRIVAL_MAX_POWER);} else if (tacticalArenaModal.enemyGeneralId) {
      const rawGenPow = Math.max(RIVAL_GENERAL_MIN_POWER, Math.round(Number(tacticalArenaModal.enemyPower) || RIVAL_GENERAL_MIN_POWER));
      bracketedEnemyPow = clamp(rawGenPow, RIVAL_GENERAL_MIN_POWER, RIVAL_GENERAL_MAX_POWER);
    } else {
      const explicitPow = Number(tacticalArenaModal.enemyPower);
      if (Number.isFinite(explicitPow) && explicitPow > 0) {
        bracketedEnemyPow = clamp(Math.round(explicitPow), RIVAL_GENERAL_MIN_POWER, RIVAL_GENERAL_MAX_POWER);
      } else {
        const isTopTier = seed % 4 === 0 || Boolean(tacticalArenaModal.isBossOfWeek);
        bracketedEnemyPow = isTopTier ? ARCHRIVAL_MIN_POWER + (seed % (ARCHRIVAL_MAX_POWER - ARCHRIVAL_MIN_POWER + 1)) : RIVAL_GENERAL_MIN_POWER + (seed % (145 - RIVAL_GENERAL_MIN_POWER + 1));
      }
    }
    const fallbackProfile = buildEnemyProfile({
      id: `${tacticalArenaModal.rivalId || tacticalArenaModal.bountyBossId || tacticalArenaModal.enemyGeneralId || tacticalArenaModal.enemyName || "enemy"}`,
      name: tacticalArenaModal.enemyName || "Rival Operative",
      title: tacticalArenaModal.enemyGeneralRank || tacticalArenaModal.enemyBoss,
      category:
        tacticalArenaModal.actionType === "claim_elite_bounty"
          ? "elite_bounty"
          : tacticalArenaModal.kind === "heist_ambush"
            ? "heist_ambush"
            : tacticalArenaModal.kind === "story_fight"
              ? "story_boss"
              : tacticalArenaModal.kind === "confront_raid"
                ? "raid_commander"
                : "rival_general",
      power: bracketedEnemyPow,
      role: tacticalArenaModal.enemyGeneralRank || tacticalArenaModal.enemyBoss,
      traits: tacticalArenaModal.enemyTraits,
      signatureWeaponId: tacticalArenaModal.cosmeticWeaponId,
      isElite: tacticalArenaModal.actionType === "claim_elite_bounty" || Boolean(tacticalArenaModal.isBossOfWeek),
      existingLoadout: tacticalArenaModal.enemyGear,
      existingStats: tacticalArenaModal.enemyStats,
      look: tacticalArenaModal.enemyLook,
      gender: tacticalArenaModal.enemyGender,
    });
    const enemyStats = fallbackProfile.stats;
    const cpuBase = {
      combat: compressArenaStat(enemyStats.muscle ?? fallbackProfile.stats.muscle),
      driving: compressArenaStat(enemyStats.wheels ?? fallbackProfile.stats.wheels),
      stealth: compressArenaStat(enemyStats.stealth ?? fallbackProfile.stats.stealth),
      charisma: compressArenaStat(enemyStats.brains ?? fallbackProfile.stats.brains),
    };
    const mergedEnemyGear = {
      ...fallbackProfile.loadout,
      ...(tacticalArenaModal.enemyGear || {}),
    };
    const primList = WEAPON_CATALOG.filter((w) => w.slot === "primary");
    const secList = WEAPON_CATALOG.filter((w) => w.slot === "secondary");
    const meleeList = WEAPON_CATALOG.filter((w) => w.slot === "melee");
    const matchCatalogWeapon = (slotKey, fallbackList, shift) => {
      const equipped = mergedEnemyGear[slotKey];
      if (equipped?.name) {
        const hit = fallbackList.find((w) => w.id === equipped.id);
        if (hit) return hit;
        const fallbackWpn = fallbackList[seed % fallbackList.length];
        const rawEquipPow = Number(equipped.powerBonus ?? equipped.power ?? fallbackWpn.powerBonus ?? 10);
        const scaledPowerBonus = equipped.powerBonus != null ? clamp(Math.round(rawEquipPow), 5, 22) : clamp(Math.round(rawEquipPow * 0.55), 5, 22);
        return {
          ...fallbackWpn,
          id: equipped.id,
          name: equipped.name,
          powerBonus: scaledPowerBonus,
          power: Number(equipped.power || fallbackWpn.power || scaledPowerBonus),
        };
      }
      return fallbackList[(seed >>> shift) % fallbackList.length];
    };
    const cpuLoadout = {
      primary: matchCatalogWeapon("primary", primList, 0),
      secondary: matchCatalogWeapon("secondary", secList, 3),
      melee: matchCatalogWeapon("melee", meleeList, 6),
    };
    const fallbackPersona = tacticalArenaModal.rivalId ? getRivalLeaderPersona(tacticalArenaModal.rivalId) : null;
    const enemyLook = tacticalArenaModal.enemyLook || fallbackPersona?.look || {
      skin: "#5a351e",
      hair: "fade",
      hairColor: "#111111",
      facial: "goatee",
      glasses: "shades",
      outfit: { top: "#991b1b", bottom: "#18181b", shoes: "#111111" },
      accessory: "gold_chain",
    };
    const enemyGender = tacticalArenaModal.enemyGender || fallbackPersona?.gender || "male";
    const enemyGear = {
      ...mergedEnemyGear,
      primary: {
        ...(mergedEnemyGear.primary || {}),
        id: cpuLoadout.primary.id,
        name: cpuLoadout.primary.name,
        slot: "primary",
        model: classifyWeaponVisual("primary", cpuLoadout.primary.name, true),
        color: mergedEnemyGear.primary?.color || "#b91c1c",
      },
      secondary: {
        ...(mergedEnemyGear.secondary || {}),
        id: cpuLoadout.secondary.id,
        name: cpuLoadout.secondary.name,
        slot: "secondary",
        model: classifyWeaponVisual("secondary", cpuLoadout.secondary.name, true),
        color: mergedEnemyGear.secondary?.color || "#3f3f46",
      },
      melee: {
        ...(mergedEnemyGear.melee || {}),
        id: cpuLoadout.melee.id,
        name: cpuLoadout.melee.name,
        slot: "melee",
        model: classifyWeaponVisual("melee", cpuLoadout.melee.name, true),
        color: mergedEnemyGear.melee?.color || "#d4d4d8",
      },
    };
    const enemyProfile = {
      ...fallbackProfile,
      loadout: enemyGear,
      stats: enemyStats,
      look: enemyLook,
      gender: enemyGender,
    };
    return {rawPlayerStats, playerBase, cpuBase, myPow, bracketedEnemyPow, fighterLoadout: selectedCrew.weaponLoadout, cpuLoadout, enemyLook, enemyGender, enemyGear, enemyStats, enemyProfile, cpuMaxHp: MAX_HP, cpuHasArmor: Boolean(enemyProfile.hasArmor || bracketedEnemyPow >= ARCHRIVAL_MIN_POWER), opponentName: tacticalArenaModal.enemyName,};
  }, [safePlayer, tacticalArenaModal, selectedCrew, isDojo, opponentCrew, dojoDrillId]);
  useEffect(() => {
    if (countdownTimerRef.current) {clearInterval(countdownTimerRef.current); countdownTimerRef.current = null;}
    clearHalftimeTimer();
    clearBeatTimers();
    matchConcludedRef.current = false;
    if (!tacticalArenaModal?.open) {
      setHalftimeInfo(null);
      setQueuedMoveSafe(null);
      flushToastQueue();
      return;
    }
    const preferred = tacticalArenaModal.preselectedCrewId && crewFighters.find((f) => f.id === tacticalArenaModal.preselectedCrewId);
    const initialPlayerId = preferred ? preferred.id : crewFighters[0]?.id || null;
    setSelectedCrewId(initialPlayerId);
    if (tacticalArenaModal.kind === "dojo_spar") {
      const preferredOpp = tacticalArenaModal.opponentCrewId && crewFighters.find((f) => f.id === tacticalArenaModal.opponentCrewId && f.id !== initialPlayerId);
      const fallbackOpp = crewFighters.find((f) => f.id !== initialPlayerId) || null;
      setOpponentCrewId(preferredOpp ? preferredOpp.id : fallbackOpp?.id || null);
    } else {
      setOpponentCrewId(null);
    }
    setLockedFighter(null);
    setLockedOpponentCrew(null);
    setLockedArenaData(null);
    setCrewPickerOpen(false);
    setCrewPickerTarget("player");
    setEditingSlot(null);
    setScreen("loadout");
    setMatchState(null);
    matchStateRef.current = null;
    setIntel(null);
    setCombatLog([]);
    combatLogRef.current = [];
    setCountdown(null);
    setHalftimeInfo(null);
    setQueuedMoveSafe(null);
    setSceneBeat(null);
    setImpactFx(null);
    setCommitResult(null);
    setDebriefInfo(null);
    setDojoDrillId(tacticalArenaModal.actionPayload?.drillId || "standard_spar");
  }, [tacticalArenaModal?.open, tacticalArenaModal?.enemyName, tacticalArenaModal?.kind, tacticalArenaModal?.enemyGeneralId, tacticalArenaModal?.opponentCrewId,]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (screen !== "arena" || !matchState || matchConcludedRef.current || countdown || halftimeInfo) {return;}
    const isCritical = matchState.playerHp <= CRITICAL_HP_THRESHOLD || matchState.cpuHp <= CRITICAL_HP_THRESHOLD;
    const isFinalRound = matchState.round >= MAX_ROUNDS;
    if (!isCritical && !isFinalRound) return;
    const intervalMs = matchState.playerHp <= CRITICAL_HP_THRESHOLD ? 1750 : 2300;
    const id = setInterval(() => {if (!mountedRef.current || matchConcludedRef.current) return; playSuspenseSfx("heartbeat");}, intervalMs);
    return () => clearInterval(id);
  }, [screen, matchState?.playerHp, matchState?.cpuHp, matchState?.round, Boolean(countdown), Boolean(halftimeInfo),]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (screen !== "arena") return;
    pauseCityCanvas();
    return () => {resumeCityCanvas();};
  }, [screen]);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (countdownTimerRef.current) {clearInterval(countdownTimerRef.current); countdownTimerRef.current = null;}
      clearHalftimeTimer();
      clearBeatTimers();
      flushToastQueue();
    };
  }, []);
  if (!tacticalArenaModal?.open || !p) return null;
  const downedCrew = (p.crew || []).filter((c) => c?.injury);
  const activeCrew = screen === "loadout" ? selectedCrew : lockedFighter || selectedCrew;
  const activeOpponentCrew = screen === "loadout" ? opponentCrew : lockedOpponentCrew || opponentCrew;
  activeCrewRef.current = activeCrew;
  activeOpponentRef.current = activeOpponentCrew;
  const activeArenaData = screen === "loadout" ? derivedArenaData : lockedArenaData || derivedArenaData;
  if (!activeCrew || !activeArenaData || (isDojo && (!activeOpponentCrew || crewFighters.length < DOJO_MIN_FREE_CREW))) {
    const emptyModal = (
      <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal="true" aria-label={isDojo ? "Scrap Gym Dojo" : "EMPYR — Tactical PvE Arena"} data-testid="tactical-pve-arena" >
        <div className="w-full max-w-[420px] rounded-[6px] border border-[#2A3240] bg-[#11151C] text-zinc-100 overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#252D3A] bg-[#151A22] px-4 py-3">
            <span className="inline-flex items-center gap-2 font-display text-sm font-black uppercase text-white">
              {isDojo && <Dumbbell className="h-4 w-4 text-[#f97316]" />}
              <span>{isDojo ? "Scrap Gym Dojo" : "Tactical PvE Arena"}</span>
            </span>
            <button
              type="button"
              onClick={closeTacticalArena}
              aria-label="Close Arena"
              className="btn-press flex h-8 w-8 items-center justify-center rounded-[4px] border border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="p-4 space-y-3 text-center">
            {isDojo ? <Dumbbell className="h-8 w-8 mx-auto text-[#f97316]" /> : <Users className="h-8 w-8 mx-auto text-zinc-500" />}
            <div className="space-y-1">
              <div className="text-sm font-bold text-white">{isDojo ? `Need 2 Free Crew (${crewFighters.length}/2)` : "No Free Crew Available"}</div>
              <p className="text-xs text-zinc-400">
                {isDojo ? "Unassign or recruit at least 2 free crew to spar." : "Only free crew can start a PvE match. Unassign busy crew or heal injured operatives."}
              </p>
            </div>
            {unavailableCrew.length > 0 && (
              <div className="space-y-1.5 text-left pt-1 max-h-48 overflow-y-auto">
                {unavailableCrew.map((f, idx) => {
                  const c = f.crew;
                  const cid = c?.id || `crew_${idx}`;
                  const isDowned = Boolean(c?.injury);
                  const status = c?.combat_recovery?.status || "CLINIC";
                  const isLockup = status === "LOCKUP";
                  const costClean = isDowned ? fastHealCost(c) : 0;
                  const canAfford = Number(p?.clean || 0) >= costClean;
                  return (
                    <div key={cid} className="flex items-center justify-between gap-2 rounded border border-zinc-800 bg-zinc-900/80 px-2.5 py-2 text-xs" >
                      <span className="inline-flex items-center gap-1.5 truncate font-semibold text-zinc-300">
                        <Lock className="h-3 w-3 shrink-0 text-zinc-500" />
                        <span className="truncate">{f.name}</span>
                      </span>
                      {!isDojo && isDowned ? (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => act("heal_crew", { cid })}
                          className="btn-press shrink-0 rounded border border-emerald-500/60 bg-emerald-950/50 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300 hover:bg-emerald-900/60 disabled:opacity-40"
                        >
                          {isLockup ? "Bail" : "Heal"} {cedi(costClean)}
                        </button>
                      ) : (
                        <span className="shrink-0 rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-400">
                          {f.busyReason}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <button type="button" onClick={closeTacticalArena} className="btn-press w-full rounded-[5px] border border-zinc-700 bg-zinc-900 py-2.5 text-xs font-bold text-zinc-200 hover:text-white" >Close</button>
          </div>
        </div>
      </div>
    );
    return typeof document !== "undefined" ? createPortal(emptyModal, document.body) : emptyModal;
  }
  const {playerBase, cpuBase, fighterLoadout: playerLoadout, cpuLoadout, rawPlayerStats, myPow, bracketedEnemyPow, enemyLook, enemyGender, enemyGear, enemyStats, enemyProfile, cpuMaxHp, cpuHasArmor, opponentName,} = activeArenaData;
  const displayEnemyName = opponentName || tacticalArenaModal.enemyName;
  const swapDojoSides = () => {
    if (!isDojo || !selectedCrew || !opponentCrew) return;
    playClick("tap");
    const nextPlayerId = opponentCrew.id;
    const nextCpuId = selectedCrew.id;
    setSelectedCrewId(nextPlayerId);
    setOpponentCrewId(nextCpuId);
    setEditingSlot(null);
  };
  const effPlayerStats = getEffectiveStats(playerBase, playerLoadout);
  const effCpuStats = getEffectiveStats(cpuBase, cpuLoadout);
  const handleEquipGear = (slot, gearUid) => {
    if (selectedCrew.merc) {toast.error("Rented mercenary loadout is locked by contract!"); return;}
    const holder = gearUid ? holderOf(safePlayer, gearUid) : null;
    act("equip_gear", { target: selectedCrew.id, slot, uid: gearUid || null });
    playClick("confirm");
    if (!gearUid) {toast.info(`Unequipped ${slot} slot on ${selectedCrew.name} (using Base Power)`);} else if (holder && holder !== selectedCrew.name) {toast.success(`Swapped gear from ${holder} to ${selectedCrew.name}`);} else {toast.success(`Equipped to ${selectedCrew.name}`);}
  };
  const planCpuMoveAndIntel = (state) => {
    const enemyTier = getRivalTierFromPower(bracketedEnemyPow);
    const tierNum = clamp(Number(enemyTier?.rankNumber || 1), 1, 8);
    const tierRatio = (tierNum - 1) / 7;
    const weights = {primary: BASE_WEIGHT, secondary: BASE_WEIGHT, melee: BASE_WEIGHT,};
    if (state.lastCpuMove) {weights[state.lastCpuMove] *= tierNum >= 6 ? REPEAT_DAMPING * 0.72 : REPEAT_DAMPING;}
    const synergyScale = 0.65 + tierRatio * 0.85;
    if (cpuLoadout.primary.trait === "OVERWATCH" && state.lastCpuMove !== "primary") {weights.primary += TRAIT_SYNERGY_WEIGHT * synergyScale;}
    if (cpuLoadout.secondary.trait === "DOUBLE TAP" && state.lastCpuMove !== "secondary") {weights.secondary += TRAIT_SYNERGY_WEIGHT * synergyScale;}
    if (cpuLoadout.melee.trait === "BACKSTAB" && state.lastPlayerMove === "primary") {weights.melee += TRAIT_SYNERGY_WEIGHT * synergyScale;}
    const readWeight = Math.min(MAX_READ_WEIGHT * (0.85 + tierRatio * 0.55), BASE_READ * (0.7 + tierRatio * 0.75) + effCpuStats.charisma * CHR_READ_SCALE);
    const hist = state.playerMoveHistory;
    if (hist.length >= 2) {
      const last = hist[hist.length - 1];
      const secondLast = hist[hist.length - 2];
      if (last === secondLast) {weights[getCounterSlot(last)] += readWeight * SPAM_COUNTER_MULT * (0.65 + tierRatio * 0.7);}
      const counts = { primary: 0, secondary: 0, melee: 0 };
      for (let hIdx = 0; hIdx < hist.length; hIdx++) {
        const m = hist[hIdx];
        if (counts[m] !== undefined) counts[m] += 1;
      }
      const favEntry = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (favEntry && favEntry[1] > 0) {weights[getCounterSlot(favEntry[0])] += readWeight * FAV_COUNTER_MULT * (0.35 + tierRatio * 0.55);}
    }
    if (tierNum >= 4 && state.comboCount >= 2 && state.lastPlayerMove) {
      weights[getCounterSlot(state.lastPlayerMove)] += readWeight * (0.55 + tierRatio * 0.6);
    }
    if (tierNum >= 6 && state.playerHp <= (state.playerMaxHp || MAX_HP) * 0.35) {
      const bestSlot = ["primary", "secondary", "melee"].sort((a, b) => getSlotPower(b, cpuBase, cpuLoadout) - getSlotPower(a, cpuBase, cpuLoadout))[0];
      weights[bestSlot] += 1.2 + tierRatio * 1.1;
    }
    if (tierNum >= 5 && state.round > Math.floor(MAX_ROUNDS * 0.5) && state.lastPlayerMove) {
      weights[getCounterSlot(state.lastPlayerMove)] += 0.6 + tierRatio * 0.75;
    }
    const totalW = weights.primary + weights.secondary + weights.melee;
    const rand = Math.random() * totalW;
    let cpuMove = "primary";
    if (rand < weights.primary) cpuMove = "primary"; else if (rand < weights.primary + weights.secondary) cpuMove = "secondary"; else cpuMove = "melee";
    let effectivePlayerBrains = Math.max(effPlayerStats.stealth, effPlayerStats.charisma);
    if (playerLoadout.primary.trait === "DEADEYE") {effectivePlayerBrains *= DEADEYE_INTEL_MULT;}
    const brainsDiff = effectivePlayerBrains - (effCpuStats.stealth + Math.max(0, tierNum - 4) * 0.6);
    let accuracy = brainsDiff >= 0 ? HIGH_INTEL_ACC : LOW_INTEL_ACC;
    if (tierNum <= 2) accuracy = Math.min(0.9, accuracy + 0.08);
    else if (tierNum >= 7) accuracy = Math.max(0.35, accuracy - 0.06);
    let intelBoostConsumed = false;
    if (state.playerIntelBoostNext) {accuracy = BOOSTED_INTEL_ACCURACY; intelBoostConsumed = true;}
    const isAccurate = Math.random() < accuracy;
    const otherMoves = ["primary", "secondary", "melee"].filter((m) => m !== cpuMove);
    const reportedMove = isAccurate ? cpuMove : otherMoves[Math.floor(Math.random() * otherMoves.length)];
    return {cpuMove, intelBoostConsumed, intelReport: {accurate: isAccurate, pct: Math.round(accuracy * 100), reportedMove, enemyTier: tierNum,},};
  };
  const enemyHpKey = useMemo(
    () =>
      getEnemyHpKey({
        actionType: tacticalArenaModal?.actionType,
        rivalId: tacticalArenaModal?.rivalId,
        bossId: tacticalArenaModal?.bountyBossId,
        generalId: tacticalArenaModal?.enemyGeneralId,
        enemyName: tacticalArenaModal?.enemyName,
      }),
    [
      tacticalArenaModal?.actionType,
      tacticalArenaModal?.rivalId,
      tacticalArenaModal?.bountyBossId,
      tacticalArenaModal?.enemyGeneralId,
      tacticalArenaModal?.enemyName,
    ]
  );
  const enemyStartHp = useMemo(
    () => (isDojo ? Math.max(MAX_HP, Number(cpuMaxHp || MAX_HP)) : getStoredEnemyHp(safePlayer, enemyHpKey, MAX_HP)),
    [isDojo, cpuMaxHp, safePlayer, enemyHpKey]
  );
  const startArenaMatch = () => {
    if (!selectedCrew) return;
    const nowSec = Date.now() / 1000;
    const busyReason = getCrewBusyReason(selectedCrew.crew, safePlayer, nowSec, { allowHeistId });
    if (busyReason) {toast.error(`${selectedCrew.name} is unavailable (${busyReason}). Only free crew can fight.`); return;}
    if (isDojo) {
      if (!opponentCrew || opponentCrew.id === selectedCrew.id) {toast.error("Need 2 free crew members to start a Dojo spar."); return;}
      const oppBusy = getCrewBusyReason(opponentCrew.crew, safePlayer, nowSec);
      if (oppBusy) {toast.error(`${opponentCrew.name} is unavailable (${oppBusy}).`); return;}
    }
    if (!isDojo && enemyStartHp <= 0) {toast.error(`${tacticalArenaModal.enemyName} is already dead (0 HP) and cannot reset HP.`); return;}
    const fighterMaxHp = Math.max(MAX_HP, Number(selectedCrew.maxHp || MAX_HP));
    const fighterStartHp = isDojo ? fighterMaxHp : Math.max(0, Math.min(fighterMaxHp, Math.round(Number(selectedCrew.currentHp ?? fighterMaxHp))));
    const opponentMaxHpVal = isDojo ? Math.max(MAX_HP, Number(opponentCrew?.maxHp || MAX_HP)) : MAX_HP;
    const opponentStartHpVal = isDojo ? opponentMaxHpVal : enemyStartHp;
    if (!isDojo && fighterStartHp <= 0) {toast.error(`${selectedCrew.name} is at 0/${fighterMaxHp} HP — assign to the Clinic or serve a Jollof Tonic first.`); return;}
    playClick("confirm");
    resetCombatOverrides();
    if (countdownTimerRef.current) {clearInterval(countdownTimerRef.current); countdownTimerRef.current = null;}
    clearHalftimeTimer();
    clearBeatTimers();
    matchConcludedRef.current = false;
    setLockedFighter(selectedCrew);
    setLockedOpponentCrew(isDojo ? opponentCrew : null);
    activeCrewRef.current = selectedCrew;
    activeOpponentRef.current = isDojo ? opponentCrew : null;
    setLockedArenaData(derivedArenaData);
    const initState = {
      round: 1,
      playerHp: fighterStartHp,
      playerMaxHp: fighterMaxHp,
      cpuHp: opponentStartHpVal,
      cpuMaxHp: opponentMaxHpVal,
      lastPlayerMove: null,
      lastCpuMove: null,
      playerGhostUsed: false,
      cpuGhostUsed: false,
      playerIntelBoostNext: false,
      cpuIntelBoostNext: false,
      playerBleedTurns: 0,
      cpuBleedTurns: 0,
      playerStunnedNext: false,
      cpuStunnedNext: false,
      comboCount: 0,
      isResolvingRound: false,
      playerStatuses: {},
      cpuStatuses: {},
      playerMoveHistory: [],
      cpuMoveHistory: [],
    };
    const firstRead = planCpuMoveAndIntel(initState);
    if (firstRead.intelBoostConsumed) initState.playerIntelBoostNext = false;
    pendingMoveRef.current = firstRead.cpuMove;
    matchStateRef.current = initState;
    setMatchState(initState);
    setIntel(firstRead.intelReport);
    combatLogRef.current = [];
    setCombatLog([]);
    setHalftimeInfo(null);
    setQueuedMoveSafe(null);
    setCrewPickerOpen(false);
    setEditingSlot(null);
    setImpactFx(null);
    setSceneBeat({id: `approach_${Date.now()}`, phase: "approach", us: Math.round((fighterStartHp / fighterMaxHp) * 100), them: Math.round((opponentStartHpVal / opponentMaxHpVal) * 100),});
    setScreen("arena");
  };
  const concludeMatch = (finalState, latestLogs) => {
    if (matchConcludedRef.current || !mountedRef.current) return;
    matchConcludedRef.current = true;
    if (countdownTimerRef.current) {clearInterval(countdownTimerRef.current); countdownTimerRef.current = null;}
    clearHalftimeTimer();
    setCountdown(null);
    setHalftimeInfo(null);
    setQueuedMoveSafe(null);
    const fighter = activeCrewRef.current || activeCrew || {id: "", name: "Operative", role: "enforcer", lvl: 1, maxHp: MAX_HP,};
    const pMaxHp = Math.max(MAX_HP, Number(finalState?.playerMaxHp || fighter.maxHp || MAX_HP));
    const cMaxHp = Math.max(MAX_HP, Number(finalState?.cpuMaxHp || cpuMaxHp || MAX_HP));
    const pHp = Math.max(0, Math.min(pMaxHp, Math.round(Number(finalState?.playerHp) || 0)));
    const cHp = Math.max(0, Math.min(cMaxHp, Math.round(Number(finalState?.cpuHp) || 0)));
    if (isDojo) {
      const opp = activeOpponentRef.current || activeOpponentCrew;
      const dojoSummary = resolveDojoOutcome({
        playerHp: pHp,
        playerMaxHp: pMaxHp,
        cpuHp: cHp,
        cpuMaxHp: cMaxHp,
        roundsPlayed: Math.min(MAX_ROUNDS, finalState.round),
      });
      playCombatSfx(dojoSummary.won ? "ko" : "hit");
      setCombatLog(latestLogs);
      setCommitResult(null);
      setDebriefInfo({
        isDojo: true,
        resultTitle: dojoSummary.resultTitle,
        resultBadgeText: dojoSummary.resultBadgeText,
        won: dojoSummary.won,
        isDraw: dojoSummary.isDraw,
        playerDied: false,
        cpuKilled: false,
        fighterId: fighter.id,
        fighterName: fighter.name,
        fighterRole: fighter.role,
        fighterLvl: fighter.lvl,
        opponentName: opp?.name || displayEnemyName,
        playerHp: dojoSummary.playerHpEnd,
        playerMaxHp: pMaxHp,
        cpuHp: dojoSummary.cpuHpEnd,
        cpuMaxHp: cMaxHp,
        playerHpReset: dojoSummary.playerHpReset,
        cpuHpReset: dojoSummary.cpuHpReset,
        roundsPlayed: dojoSummary.roundsPlayed,
        injurySeverity: { label: "SAFE SPAR", badgeClass: "text-emerald-400", recovery: "0 minutes", sev: 0, permadeath: false },
      });
      const endWinner = dojoSummary.isDraw ? "draw" : dojoSummary.won ? "us" : "them";
      setSceneBeat({id: `end_${Date.now()}`, phase: "end", winner: endWinner, us: Math.round((pHp / pMaxHp) * 100), them: Math.round((cHp / cMaxHp) * 100),});
      scheduleBeatTimer(() => {setScreen("debrief");}, 950);
      return;
    }
    const isEliteContract = tacticalArenaModal.actionType === "claim_elite_bounty";
    let resultTitle = "";
    let resultBadgeText = "";
    let won = false;
    let isDraw = false;
    let isPlayerLoser = false;
    const playerDied = pHp <= 0;
    const cpuKilled = cHp <= 0;
    if (playerDied && cpuKilled) {
      resultTitle = "Mutual KO";
      resultBadgeText = "MUTUAL KO";
      isDraw = true;
    } else if (playerDied) {
      resultTitle = "KIA";
      resultBadgeText = "KIA";
      isPlayerLoser = true;
    } else if (cpuKilled) {
      resultTitle = "KO";
      resultBadgeText = "KO";
      won = true;
    } else if (pHp > cHp) {
      resultTitle = "Victory";
      resultBadgeText = "VICTORY";
      won = true;
    } else if (cHp > pHp) {
      resultTitle = isEliteContract ? "Arrested" : "Defeat";
      resultBadgeText = isEliteContract ? "ARRESTED" : "DEFEAT";
      isPlayerLoser = true;
    } else {
      resultTitle = "Draw";
      resultBadgeText = "DRAW";
      isDraw = true;
    }
    const injurySeverity = evaluateInjurySeverity(pHp, isPlayerLoser, true);
    playCombatSfx(won ? "ko" : "hit");
    if (won) {scheduleBeatTimer(() => playClick("cash"), 960);}
    setCombatLog(latestLogs);
    setDebriefInfo({
      resultTitle,
      resultBadgeText,
      won,
      isDraw,
      playerDied,
      cpuKilled,
      fighterId: fighter.id,
      fighterName: fighter.name,
      fighterRole: fighter.role,
      fighterLvl: fighter.lvl,
      playerHp: pHp,
      playerMaxHp: pMaxHp,
      cpuHp: cHp,
      roundsPlayed: Math.min(MAX_ROUNDS, finalState.round),
      injurySeverity,
    });
    const outcomePayload = {
      won,
      isDraw,
      isDojo: false,
      playerHp: pHp,
      playerMaxHp: pMaxHp,
      cpuHp: cHp,
      isPlayerLoser,
      playerDied,
      cpuKilled,
      roundsPlayed: Math.min(MAX_ROUNDS, finalState.round),
      injurySeverity,
      fighterId: fighter.id,
      fighterName: fighter.name,
      rivalId: tacticalArenaModal.rivalId,
      bountyBossId: tacticalArenaModal.bountyBossId,
      enemyName: tacticalArenaModal.enemyName,
      enemyBoss: tacticalArenaModal.enemyBoss,
      enemyPower: bracketedEnemyPow,
      enemyGeneralId: tacticalArenaModal.enemyGeneralId,
      enemyGeneralRank: tacticalArenaModal.enemyGeneralRank,
      enemyGear,
      enemyStats,
    };
    const forwardsOutcomePayload = tacticalArenaModal.actionType === "claim_elite_bounty" || tacticalArenaModal.actionType === "resolve_heist_ambush" || tacticalArenaModal.actionType === "defend_turf_threat" || tacticalArenaModal.actionType === "story_fight_reward";
    const actionPayload = forwardsOutcomePayload
      ? {
          ...tacticalArenaModal.actionPayload,
          won,
          isDraw,
          playerHp: pHp,
          cpuHp: cHp,
          playerDied,
          cpuKilled,
          rivalId: tacticalArenaModal.rivalId || tacticalArenaModal.actionPayload?.rivalId,
          enemyName: tacticalArenaModal.enemyName,
          enemyPower: bracketedEnemyPow,
          fighterId: fighter.id,
          fighterName: fighter.name,
        }
      : tacticalArenaModal.actionPayload;
    try {
      const res = act(tacticalArenaModal.actionType, actionPayload, {
        silent: true,
        confirmed: true,
        arenaOutcome: outcomePayload,
        onResult: (r) => {
          if (mountedRef.current) setCommitResult(r);
          try {tacticalArenaModal.onConfirmCallback?.(r);} catch {
            // Isolate external callback errors so debrief transition never breaks
          }
        },
      });
      if (res?.ok && res?.result && mountedRef.current) {setCommitResult(res.result);}
    } catch {
      // Ensure combat debrief still renders even if commit hook throws
    }
    if (isPlayerLoser && !won && !isDraw && isHardcoreMode(p)) {
      const isLethalEncounter =
        ["area_don_strike", "rival_attack", "claim_elite_bounty", "archrival_strike", "story_boss_fight", "defend_turf_threat"].includes(
          String(tacticalArenaModal.actionType || "")
        ) || Boolean(tacticalArenaModal.rivalId || tacticalArenaModal.bountyBossId || tacticalArenaModal.enemyBoss);
      const causeLabel = tacticalArenaModal.enemyBoss || tacticalArenaModal.enemyName || "Boss Arena";
      const mutateV3 = useGame.getState().applyV3Mutation;
      if (typeof mutateV3 === "function") {
        let hcNotice = null;
        mutateV3(
          (draft, now) => {
            if (isLethalEncounter && playerDied) {
              const survivingOthers = (Array.isArray(draft.crew) ? draft.crew : []).filter(
                (c) => c.id !== fighter.id && c.status !== "prison_nsawam" && c.status !== "kia"
              );
              const kiaRes = resolveHardcoreLethalOutcome(draft, {
                didWinOrDraw: false,
                isLethalEncounter: true,
                fallenCrewId: fighter.id,
                squadExtracted: survivingOthers.length > 0,
                cause: causeLabel,
                nowSec: now,
              });
              if (kiaRes.kiaTriggered && kiaRes.fallenEntry) {
                hcNotice = {
                  kind: "kia",
                  msg: `[HARDCORE KIA] ${kiaRes.fallenEntry.name} fell vs ${causeLabel} & is engraved on the Mansion Memorial Wall. 24h Vengeance (+15% ATK) active!`,
                };
              } else {
                const existingFallen = (Array.isArray(draft.fallen_crew) ? draft.fallen_crew : []).find((fc) => fc.id === fighter.id);
                if (existingFallen) {
                  if (!Array.isArray(draft.fallenCrewWall)) draft.fallenCrewWall = [];
                  if (!draft.fallenCrewWall.some((e) => e.id === fighter.id)) {
                    draft.fallenCrewWall = [
                      {
                        id: String(fighter.id),
                        name: String(fighter.name || "Syndicate Soldier"),
                        arch: String(fighter.role || "enforcer"),
                        lvl: Math.max(1, Number(fighter.lvl || 1)),
                        cause: causeLabel,
                        fallenAt: now,
                        fallenNote: `Fell fighting ${causeLabel} · Gear recovered to Armory`,
                        gearRecovered: true,
                      },
                      ...draft.fallenCrewWall,
                    ].slice(0, 40);
                  }
                  draft.vengeanceUntil = now + VENGEANCE_DURATION_SEC;
                  hcNotice = {
                    kind: "kia",
                    msg: `[HARDCORE KIA] ${fighter.name} fell vs ${causeLabel} & is engraved on the Mansion Memorial Wall. 24h Vengeance (+15% ATK) active!`,
                  };
                }
              }
            } else {
              const arrRes = arrestCrewToNsawam(draft, now, `Boss Arena Defeat vs ${causeLabel}`, fighter.id);
              if (arrRes.arrestedCrew) {
                hcNotice = {
                  kind: "prison",
                  msg: `[HARDCORE] ${arrRes.arrestedCrew.name} was captured and transferred to Nsawam Max Security Prison (24h).`,
                };
              }
            }
          },
          { saveImmediate: true }
        );
        if (hcNotice?.msg) {
          toast.error(hcNotice.msg, { id: "hardcore-arena-stakes" });
        }
      }
    }
    const endWinner = playerDied && cpuKilled ? "mutual_ko" : isDraw ? "draw" : won ? "us" : "them";
    setSceneBeat({id: `end_${Date.now()}`, phase: "end", winner: endWinner, us: Math.round((pHp / Math.max(1, pMaxHp)) * 100), them: Math.round((cHp / Math.max(1, cMaxHp)) * 100),});
    scheduleBeatTimer(() => {setScreen("debrief");}, 950);
  };
  const handleSelectMove = (playerSlot, stateOverride = null) => {
    const activeState = stateOverride || matchStateRef.current || matchState;
    if (!activeState || screen !== "arena" || matchConcludedRef.current) return;
    if (activeState.isResolvingRound) {
      if (activeState.round >= MAX_ROUNDS || activeState.playerHp <= 0 || activeState.cpuHp <= 0) {return;}
      playClick("tap");
      setQueuedMoveSafe(queuedMoveRef.current === playerSlot ? null : playerSlot);
      return;
    }
    playSuspenseSfx("countdown_3");
    const lockedCpuMove = pendingMoveRef.current || planCpuMoveAndIntel(activeState).cpuMove;
    const lockedState = { ...activeState, isResolvingRound: true };
    matchStateRef.current = lockedState;
    setMatchState(lockedState);
    if (countdownTimerRef.current) {clearInterval(countdownTimerRef.current); countdownTimerRef.current = null;}
    setCountdown({ num: COUNTDOWN_SECONDS, slot: playerSlot });
    let remaining = COUNTDOWN_SECONDS;
    countdownTimerRef.current = setInterval(() => {
      if (!mountedRef.current || matchConcludedRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
        return;
      }
      remaining -= 1;
      if (remaining > 0) {playSuspenseSfx(remaining === 2 ? "countdown_2" : "countdown_1"); setCountdown({ num: remaining, slot: playerSlot });} else {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
        setCountdown(null);
        resolveRound(playerSlot, lockedCpuMove);
      }
    }, 460);
  };
  handleSelectMoveRef.current = handleSelectMove;
  const resumeFromHalftime = () => {
    const pending = halftimePendingRef.current;
    clearHalftimeTimer();
    setHalftimeInfo(null);
    if (!pending || !mountedRef.current || matchConcludedRef.current) return;
    const { advanced, nextPlan } = pending;
    pendingMoveRef.current = nextPlan.cpuMove;
    matchStateRef.current = advanced;
    setMatchState(advanced);
    setIntel(nextPlan.intelReport);
    const nextQueued = queuedMoveRef.current;
    if (nextQueued) {setQueuedMoveSafe(null); scheduleBeatTimer(() => {handleSelectMoveRef.current?.(nextQueued, advanced);}, 90);}
  };
  const resolveRound = (playerSlot, cpuMove) => {
    const baseState = matchStateRef.current || matchState;
    if (!baseState || matchConcludedRef.current || !mountedRef.current) return;
    const fighterName = activeCrewRef.current?.name || activeCrew?.name || "Operative";
    const next = { ...baseState };
    const currentLogs = combatLogRef.current || combatLog;
    const roundLogs = [];
    const rNum = next.round;
    const addLog = (tone, data) => roundLogs.push({ id: `r${rNum}_${roundLogs.length}_${Math.random()}`, tone, round: rNum, ...data });
    const pStep = stepRoundStatusMap(next.playerStatuses || {}, next.playerMaxHp || MAX_HP);
    const cStep = stepRoundStatusMap(next.cpuStatuses || {}, next.cpuMaxHp || MAX_HP);
    next.playerStatuses = pStep.next;
    next.cpuStatuses = cStep.next;
    if (next.playerBleedTurns > 0) {
      next.playerHp = Math.max(0, next.playerHp - BLEED_DMG);
      next.playerBleedTurns -= 1;
      addLog("loss", { kind: "bleed", dmg: BLEED_DMG });
    }
    if (next.cpuBleedTurns > 0) {
      next.cpuHp = Math.max(0, next.cpuHp - BLEED_DMG);
      next.cpuBleedTurns -= 1;
      addLog("win", { kind: "bleed", dmg: BLEED_DMG });
    }
    if (next.playerHp <= 0 || next.cpuHp <= 0) {
      const merged = [...roundLogs.reverse(), ...currentLogs].slice(0, 20);
      next.isResolvingRound = false;
      matchStateRef.current = next;
      combatLogRef.current = merged;
      setMatchState(next);
      setQueuedMoveSafe(null);
      concludeMatch(next, merged);
      return;
    }
    let pPow = getSlotPower(playerSlot, playerBase, playerLoadout);
    let cPow = getSlotPower(cpuMove, cpuBase, cpuLoadout);
    const pWeapon = playerLoadout[playerSlot];
    const cWeapon = cpuLoadout[cpuMove];
    if (playerSlot === next.lastPlayerMove) {if (pWeapon.trait === "GHOST ROUND" && !next.playerGhostUsed) {next.playerGhostUsed = true; next.playerIntelBoostNext = true;} else {pPow *= PREDICTABLE_PENALTY_MULT;}}
    if (cpuMove === next.lastCpuMove) {if (cWeapon.trait === "GHOST ROUND" && !next.cpuGhostUsed) {next.cpuGhostUsed = true; next.cpuIntelBoostNext = true;} else {cPow *= PREDICTABLE_PENALTY_MULT;}}
    if (pWeapon.trait === "OVERWATCH" && next.lastPlayerMove !== "primary") pPow *= OVERWATCH_MULT;
    if (pWeapon.trait === "DOUBLE TAP" && next.lastPlayerMove !== "secondary") pPow *= DOUBLE_TAP_MULT;
    if (pWeapon.trait === "BACKSTAB" && next.lastCpuMove === "primary") pPow *= BACKSTAB_MULT;
    if (cWeapon.trait === "OVERWATCH" && next.lastCpuMove !== "primary") cPow *= OVERWATCH_MULT;
    if (cWeapon.trait === "DOUBLE TAP" && next.lastCpuMove !== "secondary") cPow *= DOUBLE_TAP_MULT;
    if (cWeapon.trait === "BACKSTAB" && next.lastPlayerMove === "primary") cPow *= BACKSTAB_MULT;
    if (!isDojo && enemyProfile) {
      const enemyAtkScale = clamp(Number(enemyProfile.atkMult || 1), 0.88, 1.16);
      const armorMit = clamp(1 - Math.min(0.16, Number(enemyProfile.gearDefense || 0) * 0.002), 0.84, 1.0);
      const enemyDefScale = clamp(armorMit / clamp(Number(enemyProfile.defMult || 1), 0.9, 1.18), 0.76, 1.08);
      pPow *= enemyDefScale;
      cPow *= enemyAtkScale;
    }
    pPow = Math.round(pPow);
    cPow = Math.round(cPow);
    const pBeats = SLOTS[playerSlot].beats === cpuMove;
    const cBeats = SLOTS[cpuMove].beats === playerSlot;
    const pVfx = slotToVfxProfile(playerSlot, pWeapon);
    const cEquipped = isDojo ? Boolean(cWeapon.equipped) : true;
    const cVfx = slotToVfxProfile(cpuMove, cEquipped ? { equipped: true, gearDef: { id: cWeapon.id, name: cWeapon.name } } : null);
    const pWeaponKind = classifyWeaponVisual(playerSlot, `${pWeapon.id || ""} ${pWeapon.name || ""}`, Boolean(pWeapon.equipped));
    const cWeaponKind = classifyWeaponVisual(cpuMove, `${cWeapon.id || ""} ${cWeapon.name || ""}`, cEquipped);
    const pWeaponColor = pWeapon.gearDef?.color || pWeapon.tierColor || null;
    const cWeaponColor = enemyGear?.[cpuMove]?.color || cWeapon.tierColor || "#b91c1c";
    const cMaxHp = baseState.cpuMaxHp || MAX_HP;
    if (playerSlot === cpuMove) {
      const pEdge = effPlayerStats.combat > effCpuStats.combat ? COMBAT_EDGE_DMG : 0;
      const cEdge = effCpuStats.combat > effPlayerStats.combat ? COMBAT_EDGE_DMG : 0;
      const pBuck = pWeapon.trait === "BUCKSHOT" ? BUCKSHOT_BONUS_DMG : 0;
      const cBuck = cWeapon.trait === "BUCKSHOT" ? BUCKSHOT_BONUS_DMG : 0;
      const rawClashToCpu = Math.max(MIN_CLASH_DMG, Math.round(pPow * CLASH_MULT) + pEdge + pBuck);
      const rawClashToPlayer = Math.max(MIN_CLASH_DMG, Math.round(cPow * CLASH_MULT) + cEdge + cBuck);
      const clashPlayerEx = resolvePlayerExchange({
        baseDamage: rawClashToCpu,
        playerStatuses: next.playerStatuses || {},
        enemyStatuses: next.cpuStatuses || {},
      });
      next.playerStatuses = clashPlayerEx.nextPlayerStatuses;
      next.cpuStatuses = clashPlayerEx.nextEnemyStatuses;
      const clashEnemyEx = resolveEnemyExchange({
        baseDamage: rawClashToPlayer,
        isBlocking: true,
        isDojo,
        drillId: dojoDrillId,
        playerStatuses: next.playerStatuses || {},
        enemyStatuses: next.cpuStatuses || {},
      });
      const dmgToCpu = clashPlayerEx.damage + clashEnemyEx.reflectedDamage;
      const dmgToPlayer = clashEnemyEx.damageToPlayer;
      const midCpuHp = Math.max(0, next.cpuHp - dmgToCpu);
      next.cpuHp = midCpuHp;
      next.playerHp = Math.max(0, next.playerHp - dmgToPlayer);
      const isLethalClash = next.playerHp <= 0 || next.cpuHp <= 0;
      addLog("clash", { kind: "clash", slot: playerSlot, dmg: dmgToCpu, enemyDmg: dmgToPlayer });
      playSuspenseSfx(isLethalClash ? "lethal_impact" : "clash_impact");
      setImpactFx({
        id: `fx_clash_${Date.now()}`,
        side: "clash",
        dmg: dmgToCpu,
        enemyDmg: dmgToPlayer,
        isCrit: false,
        isDodge: false,
        isLethal: isLethalClash,
        intensity: isLethalClash ? "lethal" : "heavy",
        combo: 0,
      });
      scheduleBeatTimer(() => setImpactFx(null), 820);
      const pMaxHp = baseState.playerMaxHp || MAX_HP;
      setSceneBeat({
        id: `r${rNum}_clash_us_${Date.now()}`,
        phase: "fight",
        us: Math.round((baseState.playerHp / pMaxHp) * 100),
        them: Math.round((next.cpuHp / cMaxHp) * 100),
        r: {
          a: "us",
          slot: playerSlot,
          weaponKind: pWeaponKind,
          weaponName: pWeapon.name,
          weaponColor: pWeaponColor,
          equipped: Boolean(pWeapon.equipped),
          move: slotToMovePose(playerSlot, false),
          def: "block",
          dmg: dmgToCpu,
          kd: next.cpuHp <= 0,
          by: fighterName,
          vfxProfile: pVfx,
        },
      });
      scheduleBeatTimer(() => {
        setSceneBeat({
          id: `r${rNum}_clash_them_${Date.now()}`,
          phase: "fight",
          us: Math.round((next.playerHp / pMaxHp) * 100),
          them: Math.round((next.cpuHp / cMaxHp) * 100),
          r: {
            a: "them",
            slot: cpuMove,
            weaponKind: cWeaponKind,
            weaponName: cWeapon.name,
            weaponColor: cWeaponColor,
            equipped: cEquipped,
            move: slotToMovePose(cpuMove, false),
            def: "block",
            dmg: dmgToPlayer,
            kd: next.playerHp <= 0,
            vfxProfile: cVfx,
          },
        });
      }, 390);
    } else if (pBeats) {
      next.comboCount = (next.comboCount || 0) + 1;
      const isFinisher = next.comboCount >= COMBO_START_HITS;
      const rawDmg = Math.round(pPow * COUNTER_WIN_MULT * (isFinisher ? COMBO_DMG_MULT : 1.0));
      const critAdd = pWeapon.trait === "ARMOR PIERCER" ? ARMOR_PIERCER_CRIT : 0;
      let finalDmg = Math.max(MIN_HIT_DMG, rawDmg + critAdd);
      let evadeChance = calcEvadeChance(cpuBase, cpuLoadout, playerBase, playerLoadout);
      if (next.cpuStunnedNext) {evadeChance *= STUN_EVADE_MULT; next.cpuStunnedNext = false;}
      if (pWeapon.trait === "DEADEYE") evadeChance *= DEADEYE_EVADE_PIERCE;
      if (isFinisher) evadeChance = 0;
      let defResult = "hit";
      if (Math.random() < evadeChance) {
        const mult = pWeapon.trait === "ARMOR PIERCER" ? ARMOR_PIERCER_EVADE_MULT : EVADE_DMG_MULT;
        finalDmg = Math.max(1, Math.round(finalDmg * mult));
        defResult = "dodge";
      }
      const playerEx = resolvePlayerExchange({
        baseDamage: finalDmg,
        playerStatuses: next.playerStatuses || {},
        enemyStatuses: next.cpuStatuses || {},
      });
      finalDmg = playerEx.damage;
      next.playerStatuses = playerEx.nextPlayerStatuses;
      next.cpuStatuses = playerEx.nextEnemyStatuses;
      if (defResult === "dodge") {
        addLog("win", { kind: "dodge", slot: playerSlot, dmg: finalDmg });
      } else if (isFinisher) {
        addLog("win", { kind: "combo", slot: playerSlot, dmg: finalDmg, combo: next.comboCount });
      } else {
        addLog("win", { kind: "hit", slot: playerSlot, dmg: finalDmg });
      }
      next.cpuHp = Math.max(0, next.cpuHp - finalDmg);
      if (pWeapon.trait === "BLEED OUT") next.cpuBleedTurns = BLEED_DURATION;
      if (pWeapon.trait === "STUN LOCK") {
        next.cpuStunnedNext = true;
        next.cpuStatuses = { ...(next.cpuStatuses || {}), stun: 1 };
      }
      const isCritHit = Boolean(isFinisher || critAdd > 0 || next.cpuHp <= 0);
      const isLethalHit = next.cpuHp <= 0 || next.cpuHp <= CRITICAL_HP_THRESHOLD;
      if (next.cpuHp <= 0 || isLethalHit) {playSuspenseSfx("lethal_impact");} else if (defResult === "dodge") {triggerHaptic("tap");} else if (isCritHit) {playSuspenseSfx("crit_impact");} else {triggerHaptic("confirm");}
      setImpactFx({
        id: `fx_us_${Date.now()}`,
        side: "them",
        dmg: finalDmg,
        isCrit: isCritHit,
        isDodge: defResult === "dodge",
        isLethal: isLethalHit,
        intensity: next.cpuHp <= 0 ? "lethal" : isCritHit || isFinisher ? "heavy" : "light",
        combo: next.comboCount,
      });
      scheduleBeatTimer(() => setImpactFx(null), 860);
      setSceneBeat({
        id: `r${rNum}_us_${Date.now()}`,
        phase: "fight",
        us: Math.round((next.playerHp / (baseState.playerMaxHp || MAX_HP)) * 100),
        them: Math.round((next.cpuHp / cMaxHp) * 100),
        r: {
          a: "us",
          slot: playerSlot,
          weaponKind: pWeaponKind,
          weaponName: pWeapon.name,
          weaponColor: pWeaponColor,
          equipped: Boolean(pWeapon.equipped),
          isFinisher,
          isCrit: isCritHit,
          move: slotToMovePose(playerSlot, isFinisher),
          def: defResult,
          dmg: finalDmg,
          kd: isFinisher || next.cpuHp <= 0,
          by: fighterName,
          vfxProfile: pVfx,
        },
      });
    } else if (cBeats) {
      next.comboCount = 0;
      const rawDmg = Math.round(cPow * COUNTER_WIN_MULT);
      const critAdd = cWeapon.trait === "ARMOR PIERCER" ? ARMOR_PIERCER_CRIT : 0;
      let finalDmg = Math.max(MIN_HIT_DMG, rawDmg + critAdd);
      let evadeChance = calcEvadeChance(playerBase, playerLoadout, cpuBase, cpuLoadout);
      if (next.playerStunnedNext) {evadeChance *= STUN_EVADE_MULT; next.playerStunnedNext = false;}
      if (cWeapon.trait === "DEADEYE") evadeChance *= DEADEYE_EVADE_PIERCE;
      let defResult = "hit";
      if (Math.random() < evadeChance) {
        const mult = cWeapon.trait === "ARMOR PIERCER" ? ARMOR_PIERCER_EVADE_MULT : EVADE_DMG_MULT;
        finalDmg = Math.max(1, Math.round(finalDmg * mult));
        defResult = "dodge";
      }
      const enemyEx = resolveEnemyExchange({
        baseDamage: finalDmg,
        isBlocking: false,
        isDojo,
        drillId: dojoDrillId,
        playerStatuses: next.playerStatuses || {},
        enemyStatuses: next.cpuStatuses || {},
      });
      finalDmg = enemyEx.damageToPlayer;
      if (enemyEx.reflectedDamage > 0) {
        next.cpuHp = Math.max(0, next.cpuHp - enemyEx.reflectedDamage);
      }
      if (defResult === "dodge") {
        addLog("win", { kind: "dodge", slot: cpuMove, dmg: finalDmg });
      } else {
        addLog("loss", { kind: "hit", slot: cpuMove, dmg: finalDmg });
      }
      next.playerHp = Math.max(0, next.playerHp - finalDmg);
      if (cWeapon.trait === "BLEED OUT") next.playerBleedTurns = BLEED_DURATION;
      if (cWeapon.trait === "STUN LOCK") {
        next.playerStunnedNext = true;
        next.playerStatuses = { ...(next.playerStatuses || {}), stun: 1 };
      }
      const isCritHit = Boolean(critAdd > 0 || next.playerHp <= 0);
      const isLethalHit = next.playerHp <= 0 || next.playerHp <= CRITICAL_HP_THRESHOLD;
      if (next.playerHp <= 0 || isLethalHit) {playSuspenseSfx("lethal_impact");} else if (defResult === "dodge") {triggerHaptic("tap");} else if (isCritHit) {playSuspenseSfx("crit_impact");} else {triggerHaptic("warning");}
      setImpactFx({
        id: `fx_them_${Date.now()}`,
        side: "us",
        dmg: finalDmg,
        isCrit: isCritHit,
        isDodge: defResult === "dodge",
        isLethal: isLethalHit,
        intensity: next.playerHp <= 0 ? "lethal" : isCritHit || isLethalHit ? "heavy" : "light",
        combo: 0,
      });
      scheduleBeatTimer(() => setImpactFx(null), 860);
      setSceneBeat({
        id: `r${rNum}_them_${Date.now()}`,
        phase: "fight",
        us: Math.round((next.playerHp / (baseState.playerMaxHp || MAX_HP)) * 100),
        them: Math.round((next.cpuHp / cMaxHp) * 100),
        r: {
          a: "them",
          slot: cpuMove,
          weaponKind: cWeaponKind,
          weaponName: cWeapon.name,
          weaponColor: cWeaponColor,
          equipped: cEquipped,
          isCrit: isCritHit,
          move: slotToMovePose(cpuMove, false),
          def: defResult,
          dmg: finalDmg,
          kd: next.playerHp <= 0,
          vfxProfile: cVfx,
        },
      });
    }
    next.lastPlayerMove = playerSlot;
    next.lastCpuMove = cpuMove;
    next.playerMoveHistory = [...next.playerMoveHistory, playerSlot];
    next.cpuMoveHistory = [...next.cpuMoveHistory, cpuMove];
    const updatedLogs = [...roundLogs.reverse(), ...currentLogs].slice(0, 20);
    const matchEnded = next.playerHp <= 0 || next.cpuHp <= 0 || next.round >= MAX_ROUNDS;
    if (matchEnded) {
      next.isResolvingRound = true;
      matchStateRef.current = next;
      combatLogRef.current = updatedLogs;
      setMatchState(next);
      setCombatLog(updatedLogs);
      setQueuedMoveSafe(null);
      scheduleBeatTimer(() => {
        const finalSt = { ...next, isResolvingRound: false };
        matchStateRef.current = finalSt;
        concludeMatch(finalSt, updatedLogs);
      }, 680);
      return;
    }
    const resolvingSt = { ...next, isResolvingRound: true };
    matchStateRef.current = resolvingSt;
    combatLogRef.current = updatedLogs;
    setMatchState(resolvingSt);
    setCombatLog(updatedLogs);
    scheduleBeatTimer(() => {
      const advanced = { ...next, round: next.round + 1, isResolvingRound: false };
      const nextPlan = planCpuMoveAndIntel(advanced);
      if (nextPlan.intelBoostConsumed) advanced.playerIntelBoostNext = false;
      const isHalftimeBreak = next.round === Math.floor(MAX_ROUNDS / 2);
      if (isHalftimeBreak) {
        playSuspenseSfx("halftime");
        halftimePendingRef.current = { advanced, nextPlan };
        setHalftimeInfo({playerHp: next.playerHp, cpuHp: next.cpuHp, threatSlot: nextPlan.intelReport?.reportedMove || nextPlan.cpuMove,});
        scheduleBeatTimer(() => {if (halftimePendingRef.current) {playSuspenseSfx("heartbeat");}}, 1150);
        halftimeTimerRef.current = setTimeout(() => {resumeFromHalftime();}, 2550);
        return;
      }
      pendingMoveRef.current = nextPlan.cpuMove;
      matchStateRef.current = advanced;
      setMatchState(advanced);
      setIntel(nextPlan.intelReport);
      const nextQueued = queuedMoveRef.current;
      if (nextQueued) {setQueuedMoveSafe(null); scheduleBeatTimer(() => {handleSelectMoveRef.current?.(nextQueued, advanced);}, 90);}
    }, 620);
  };
  const armorySlotItems = editingSlot ? safePlayer.gear.filter((gi) => {const def = gearMap[gi?.id]; return def && def.slot === editingSlot;}) : [];
  const sceneUs = {look: activeCrew.look, gear: activeCrew.visualGear,};
  const sceneThem = {look: enemyLook, gear: enemyGear,};
  const activeUsSlot = countdown?.slot || matchState?.lastPlayerMove || "primary";
  const activeUsWeapon = playerLoadout[activeUsSlot];
  const activeUsVfx = slotToVfxProfile(activeUsSlot, activeUsWeapon);
  const activeUsWeaponKind = classifyWeaponVisual(activeUsSlot, `${activeUsWeapon?.id || ""} ${activeUsWeapon?.name || ""}`, Boolean(activeUsWeapon?.equipped));
  const activeThemSlot = matchState?.lastCpuMove || "primary";
  const activeThemWeapon = cpuLoadout[activeThemSlot];
  const activeThemEquipped = isDojo ? Boolean(activeThemWeapon?.equipped) : true;
  const activeThemVfx = slotToVfxProfile(activeThemSlot, activeThemEquipped ? {equipped: true, gearDef: { id: activeThemWeapon?.id, name: activeThemWeapon?.name },} : null);
  const activeThemWeaponKind = classifyWeaponVisual(activeThemSlot, `${activeThemWeapon?.id || ""} ${activeThemWeapon?.name || ""}`, activeThemEquipped);
  const sceneBattle = {
    us: {name: activeCrew.name, vfxProfile: activeUsVfx, activeSlot: activeUsSlot, weaponKind: activeUsWeaponKind, hasArmor: activeCrew.hasArmor,},
    them: {
      name: displayEnemyName,
      boss: isDojo ? displayEnemyName : tacticalArenaModal.enemyGeneralId ? tacticalArenaModal.enemyName : tacticalArenaModal.enemyBoss || tacticalArenaModal.enemyName,
      vfxProfile: activeThemVfx,
      activeSlot: activeThemSlot,
      weaponKind: activeThemWeaponKind,
      hasArmor: Boolean(cpuHasArmor),
    },
  };
  const isEliteBounty = tacticalArenaModal.kind === "elite_bounty";
  const isGeneralDuel = Boolean(tacticalArenaModal.enemyGeneralId);
  const slotIconOf = (slotKey) => (slotKey === "primary" ? Crosshair : slotKey === "secondary" ? Target : Sword);
  const modal = (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/85 p-2 sm:p-4" role="dialog" aria-modal="true" aria-label={isDojo ? "Scrap Gym Dojo" : "Combat Arena"} data-testid="tactical-pve-arena" >
      <div className="noir-surface relative flex max-h-[94dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-[6px] border border-[#2A3240] bg-[#0F131A] text-zinc-100" style={{ maxHeight: "min(94vh, 94dvh)" }} >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#252D3A] bg-[#151A22] px-3.5 py-2">
          <div className="flex items-center gap-2 min-w-0">
            {isDojo ? (<Dumbbell className="h-4 w-4 shrink-0 text-[#f97316]" />) : isEliteBounty ? (<Crown className="h-4 w-4 shrink-0 text-[#C5A059]" />) : isGeneralDuel ? (<Swords className="h-4 w-4 shrink-0 text-rose-400" />) : (<Crosshair className="h-4 w-4 shrink-0 text-[#C5A059]" />)}
            <div className="truncate font-display text-sm font-black uppercase text-white">{tacticalArenaModal.title}</div>
          </div>
          {screen !== "arena" ? (
            <button
              type="button"
              onClick={closeTacticalArena}
              aria-label="Close Arena"
              className="btn-press flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#2A3240] bg-[#1B222E] text-zinc-300 hover:border-[#A62C2B] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <span className="rounded-[4px] border border-[#C5A059]/45 bg-[#1C1A15] px-2 py-1 font-mono text-[11px] font-black text-[#C5A059] tabular-nums whitespace-nowrap">R{matchState?.round || 1}/{MAX_ROUNDS}</span>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-3 space-y-3" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))" }} >
          {screen === "loadout" && (
            <div className="space-y-3" data-testid="arena-screen-loadout">
              <div className={`flex items-center justify-between gap-2.5 rounded-[6px] border px-3 py-2 ${isDojo ? "border-[#f97316]/45 bg-[#f97316]/10" : "border-rose-500/40 bg-rose-950/20"}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  {isDojo && opponentCrew ? (
                    <Portrait crew={opponentCrew.crew} player={safePlayer} config={config} gender={opponentCrew.gender} size={38} className="!rounded-[6px] !border-[#f97316]/80 !bg-[#141821] shrink-0" title={displayEnemyName} />
                  ) : (
                    <Portrait look={enemyLook} gender={enemyGender} size={38} className="!rounded-[6px] !border-rose-500/80 !bg-[#141821] shrink-0" title={displayEnemyName} />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-xs font-black uppercase text-white truncate">{displayEnemyName}</span>
                      {isDojo ? (
                        <span className="rounded border border-[#f97316]/50 bg-[#f97316]/15 px-1 font-mono text-[9px] font-black uppercase text-[#f97316]">CPU</span>
                      ) : (() => {
                        const tierBand = getRivalTierFromPower(bracketedEnemyPow);
                        return (
                          <span className={`font-mono text-[10px] font-black tabular-nums ${tierBand.rankNumber >= 7 ? "text-amber-300" : tierBand.rankNumber >= 5 ? "text-[#F5A623]" : "text-zinc-400"}`}>
                            T{tierBand.rankNumber}
                          </span>
                        );
                      })()}
                    </div>
                    {!isDojo && tacticalArenaModal.cosmeticWeaponName && (
                      <div className="flex items-center gap-1 text-[10px] font-mono text-[#F5A623] truncate">
                        <Trophy className="h-3 w-3 shrink-0" />
                        <span className="truncate">{tacticalArenaModal.cosmeticWeaponName}</span>
                      </div>
                    )}
                    {isDojo && opponentCrew && (
                      <div className="mt-0.5 flex items-center gap-2 font-mono text-[10.5px] font-black tabular-nums">
                        <span className="inline-flex items-center gap-1 text-[#f97316]"><Swords className="h-3 w-3" />{bracketedEnemyPow}</span>
                        <span className="inline-flex items-center gap-1 text-emerald-400"><HeartPulse className="h-3 w-3" />{opponentCrew.maxHp}</span>
                      </div>
                    )}
                  </div>
                </div>
                {isDojo ? (
                  <div className="shrink-0 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={swapDojoSides}
                      title="Swap Fighter & CPU"
                      aria-label="Swap Fighter & CPU"
                      data-testid="dojo-swap-sides-btn"
                      className="btn-press flex h-9 w-9 items-center justify-center rounded-[5px] border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-[#f97316] hover:text-[#f97316]"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {playClick("tap"); setCrewPickerTarget("cpu"); setCrewPickerOpen(true);}}
                      data-testid="open-dojo-cpu-picker-btn"
                      className="btn-press inline-flex min-h-[36px] items-center gap-1 rounded-[5px] border border-[#f97316]/60 bg-[#f97316]/15 px-2 py-1 font-mono text-[10.5px] font-black text-[#f97316] hover:bg-[#f97316]/25"
                    >
                      <Users className="h-3.5 w-3.5" />
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="shrink-0 flex items-center gap-2 font-mono text-xs font-black tabular-nums">
                    <span className="inline-flex items-center gap-1 text-rose-400"><Swords className="h-3.5 w-3.5" />{bracketedEnemyPow}</span>
                    <span className="inline-flex items-center gap-1 text-zinc-300"><HeartPulse className="h-3.5 w-3.5 text-rose-400" />{enemyStartHp}</span>
                  </div>
                )}
              </div>
              {enemyProfile ? (
                <EnemyCrewStrip profile={enemyProfile} testId="arena-enemy-profile" />
              ) : (() => {
                const enemyLoadoutEntries = buildEnemyLoadoutEntries(enemyGear);
                return (
                  <div className="rounded-[5px] border border-rose-500/25 bg-[#121620] px-2.5 py-2 space-y-1.5" data-testid="arena-enemy-profile">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] tabular-nums">
                      <span className="inline-flex items-center gap-3 text-zinc-300">
                        <span className="inline-flex items-center gap-1" title="Muscle"><Dumbbell className="h-3 w-3 text-rose-400" /><b>{cpuBase.combat}</b></span>
                        <span className="inline-flex items-center gap-1" title="Wheels"><Car className="h-3 w-3 text-amber-400" /><b>{cpuBase.driving}</b></span>
                        <span className="inline-flex items-center gap-1" title="Brains"><Brain className="h-3 w-3 text-sky-400" /><b>{cpuBase.charisma}</b></span>
                        <span className="inline-flex items-center gap-1" title="Stealth"><Glasses className="h-3 w-3 text-emerald-400" /><b>{cpuBase.stealth}</b></span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-zinc-400 text-[10px]"><Layers className="h-3 w-3" />{enemyLoadoutEntries.length}/7</span>
                    </div>
                  </div>
                );
              })()}
              <div className="rounded-[5px] border border-[#2A3240] bg-[#151A22] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <Portrait crew={selectedCrew.crew} player={safePlayer} config={config} gender={selectedCrew.gender} size={44} className="!rounded-[4px] !border !border-[#C5A059]/60 !bg-[#1B222E]" />
                      <span className="absolute -bottom-1 -right-1 rounded-[3px] border border-[#2A3240] bg-[#C5A059] px-1 font-mono text-[9px] font-black text-[#0E1218] tabular-nums">{selectedCrew.lvl}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <CrewTypeIcon role={selectedCrew.role} size="xs" />
                        <span className="truncate font-display text-sm font-black uppercase text-white leading-tight">{selectedCrew.name}</span>
                        {selectedCrew.merc && (<Lock className="h-3 w-3 text-sky-400 shrink-0" title="Mercenary" />)}
                      </div>
                      <div className="mt-1 flex items-center gap-2.5 font-mono text-[11px] tabular-nums">
                        <span className="inline-flex items-center gap-1 font-black text-[#C5A059]"><Swords className="h-3 w-3" />{myPow}</span>
                        <span
                          className={`inline-flex items-center gap-1 font-black ${isDojo ? "text-emerald-400" : selectedCrew.currentHp <= 0 ? "text-rose-400" : selectedCrew.currentHp < selectedCrew.maxHp ? "text-amber-300" : "text-emerald-400"}`}
                          data-testid="arena-selected-hp"
                        >
                          <HeartPulse className="h-3 w-3" />{isDojo ? selectedCrew.maxHp : selectedCrew.currentHp}/{selectedCrew.maxHp}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {playClick("tap"); setCrewPickerTarget("player"); setCrewPickerOpen(true);}}
                    data-testid="open-crew-picker-btn"
                    className="btn-press inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[5px] border border-[#F5A623]/60 bg-[#F5A623]/12 px-2.5 py-1.5 font-mono text-[11px] font-black text-[#F5A623] hover:bg-[#F5A623]/20 tabular-nums whitespace-nowrap"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>{crewFighters.length}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                {!isDojo && selectedCrew.currentHp < selectedCrew.maxHp && (
                  <div className="flex items-center justify-between gap-2 rounded-[5px] border border-amber-500/45 bg-amber-950/25 px-2.5 py-1.5 font-mono text-[10.5px] tabular-nums">
                    <span className="inline-flex items-center gap-1.5 text-amber-200"><HeartPulse className="h-3.5 w-3.5 text-rose-400" />{selectedCrew.currentHp}/{selectedCrew.maxHp}</span>
                    <button
                      type="button"
                      onClick={() => {act("assign_clinic", { cid: selectedCrew.id }, {onResult: () => toast.success(`${selectedCrew.name} → Clinic`),});}}
                      className="btn-press rounded border border-rose-500/60 bg-rose-500/20 px-2.5 py-0.5 font-mono text-[10px] font-black uppercase text-rose-200 hover:bg-rose-500/35"
                    >
                      Clinic
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { key: "MUS", label: "Muscle", val: rawPlayerStats.combat, Icon: Dumbbell, col: "text-rose-400" },
                    { key: "WHL", label: "Wheels", val: rawPlayerStats.driving, Icon: Car, col: "text-amber-400" },
                    { key: "BRN", label: "Brains", val: rawPlayerStats.charisma, Icon: Brain, col: "text-sky-400" },
                    { key: "STL", label: "Stealth", val: rawPlayerStats.stealth, Icon: Glasses, col: "text-emerald-400" },
                  ].map(({ key, label, val, Icon, col }) => (
                    <div key={key} title={label} className="flex items-center justify-center gap-1.5 rounded-[5px] border border-zinc-800 bg-[#0C1018] py-1.5 px-1.5" >
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${col}`} />
                      <span className="font-mono text-sm font-black text-white tabular-nums">{val}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 border-t border-zinc-800/80 pt-2">
                  <div className="grid grid-cols-7 gap-1.5">
                    {CREW_EQUIPMENT_SLOTS.map((s) => {
                      const def = selectedCrew.visualGear[s.id] || null;
                      const active = editingSlot === s.id;
                      const tierColor = def ? TIER_PALETTE[def.tier] || def.color || "#F5A623" : "#71717a";
                      const SlotIcon = s.icon;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {playClick("tap"); setEditingSlot((prev) => (prev === s.id ? null : s.id));}}
                          title={def ? `${s.name}: ${def.name}` : s.name}
                          aria-label={s.name}
                          data-testid={`arena-slot-btn-${s.id}`}
                          className={`btn-press flex h-9 flex-col items-center justify-center rounded-[5px] border transition-all ${
                            active
                              ? "border-[#F5A623] bg-[#F5A623]/15 text-[#F5A623]"
                              : def ? "border-zinc-700 bg-zinc-900/90 text-zinc-200 hover:border-zinc-500" : "border-dashed border-zinc-800 bg-black/35 text-zinc-500 hover:border-zinc-700"
                          }`}
                        >
                          <SlotIcon className="h-4 w-4" style={def ? { color: tierColor } : undefined} />
                        </button>
                      );
                    })}
                  </div>
                  {editingSlot && (
                    <div className="rounded-[5px] border border-[#F5A623]/40 bg-[#0B0E15] p-2.5 space-y-2" data-testid="arena-armory-swapper" >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] font-black uppercase text-[#F5A623] tabular-nums">{CREW_EQUIPMENT_SLOTS.find((s) => s.id === editingSlot)?.name} ({armorySlotItems.length})</span>
                        <div className="flex items-center gap-1.5">
                          {selectedCrew.crew?.loadout?.[editingSlot] && !selectedCrew.merc && (
                            <button
                              type="button"
                              onClick={() => handleEquipGear(editingSlot, null)}
                              className="btn-press rounded border border-rose-500/50 bg-rose-950/50 px-2 py-0.5 text-[10px] font-bold text-rose-300 hover:bg-rose-900/60"
                            >
                              Unequip
                            </button>
                          )}
                          <button type="button" onClick={() => setEditingSlot(null)} aria-label="Close Armory" className="text-zinc-400 hover:text-white"><X className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                      {selectedCrew.merc ? (
                        <div className="flex items-center gap-1.5 text-[11px] text-sky-300"><Lock className="h-3 w-3" /><span>Locked</span></div>
                      ) : armorySlotItems.length === 0 ? (
                        <div className="text-[11px] font-mono text-zinc-500">0</div>
                      ) : (
                        <div className="max-h-36 overflow-y-auto space-y-1.5 pr-0.5">
                          {armorySlotItems.map((gi) => {
                            const def = gearMap[gi.id];
                            if (!def) return null;
                            const isEquippedHere = selectedCrew.crew?.loadout?.[editingSlot] === gi.uid;
                            const holder = holderOf(safePlayer, gi.uid);
                            const tCol = TIER_PALETTE[def.tier] || def.color || "#F5A623";
                            return (
                              <div
                                key={gi.uid}
                                className={`flex items-center justify-between gap-2 rounded border px-2 py-1.5 text-xs ${isEquippedHere ? "border-[#F5A623]/60 bg-[#F5A623]/10" : "border-zinc-800 bg-zinc-900/80"}`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: tCol }} />
                                  <div className="min-w-0">
                                    <div className="truncate font-bold text-zinc-100">{def.name}{(gi.lvl || 0) > 0 && (<span className="ml-1 font-mono text-[10px] text-[#F5A623]">+{gi.lvl}</span>)}</div>
                                    <div className="flex items-center gap-2 font-mono text-[10px] text-zinc-400 tabular-nums truncate">
                                      {def.power ? <span className="inline-flex items-center gap-0.5"><Swords className="h-2.5 w-2.5 text-[#F5A623]" />+{def.power}</span> : null}
                                      {def.stat ? <span>+{def.mod || 0}</span> : null}
                                      {holder && !isEquippedHere ? <span className="truncate">· {holder}</span> : null}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleEquipGear(editingSlot, isEquippedHere ? null : gi.uid)}
                                  className={`btn-press shrink-0 rounded px-2.5 py-1 text-[10px] font-black uppercase ${
                                    isEquippedHere ? "border border-zinc-600 bg-zinc-800 text-zinc-300" : "border border-[#F5A623] bg-[#F5A623] text-black"
                                  }`}
                                >
                                  {isEquippedHere ? "Off" : holder ? "Swap" : "Equip"}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {["primary", "secondary", "melee"].map((slotKey) => {
                  const meta = SLOTS[slotKey];
                  const w = playerLoadout[slotKey];
                  const slotPow = getSlotPower(slotKey, playerBase, playerLoadout);
                  const SlotIcon = slotIconOf(slotKey);
                  const BeatsIcon = slotIconOf(meta.beats);
                  return (
                    <button
                      key={slotKey}
                      type="button"
                      onClick={() => {playClick("tap"); setEditingSlot((prev) => (prev === slotKey ? null : slotKey));}}
                      title={`${meta.name} › ${SLOTS[meta.beats].name}`}
                      className={`btn-press flex flex-col justify-between gap-1.5 rounded-[5px] border p-2 text-left transition ${
                        editingSlot === slotKey
                          ? "border-[#F5A623] bg-[#F5A623]/10"
                          : w.equipped ? "border-zinc-800 bg-[#121620] hover:border-zinc-600" : "border-dashed border-zinc-800 bg-[#0E1119] hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <SlotIcon className="h-3.5 w-3.5 shrink-0" style={{ color: w.equipped ? w.tierColor : "#71717a" }} />
                        <span className="font-mono text-xs font-black text-[#F5A623] tabular-nums">{slotPow}</span>
                      </div>
                      <div className="truncate text-[10.5px] font-bold text-zinc-100">{w.equipped ? w.displayName : "—"}</div>
                      <div className="flex items-center gap-1 text-[9.5px] font-mono text-emerald-400">
                        <ChevronRight className="h-2.5 w-2.5" />
                        <BeatsIcon className="h-3 w-3" />
                      </div>
                    </button>
                  );
                })}
              </div>
              {tacticalArenaModal.rewardPreview && (
                <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 border-t border-zinc-800/80 pt-2">
                  <Coins className="h-3.5 w-3.5 text-[#F5A623] shrink-0" />
                  <span className="font-mono font-bold text-[#F5A623] text-right truncate">{tacticalArenaModal.rewardPreview}</span>
                </div>
              )}
              {!isDojo && enemyStartHp <= 0 && (
                <div className="flex items-center justify-between gap-2 rounded-[5px] border border-rose-500/60 bg-rose-950/35 px-3 py-1.5 font-mono text-[11px] text-rose-200 tabular-nums" data-testid="arena-enemy-dead-banner">
                  <span className="inline-flex items-center gap-1.5"><Skull className="h-3.5 w-3.5 text-rose-400" />{displayEnemyName}</span>
                  <b className="text-rose-300">0 HP · KIA</b>
                </div>
              )}
              {isDojo ? (
                <>
                  <div className="space-y-1.5 rounded-[5px] border border-zinc-800 bg-[#0F131D] p-2" data-testid="dojo-drill-selector">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                      <span>Dojo Training Drill</span>
                      <span className="text-emerald-400 font-bold">0 XP · Safe</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                      {Object.values(DOJO_DRILLS).map((d) => {
                        const active = dojoDrillId === d.id;
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => { playClick("tap"); setDojoDrillId(d.id); }}
                            title={d.desc}
                            data-testid={`dojo-drill-${d.id}`}
                            className={`rounded-[4px] border px-2 py-1 text-left transition ${active ? "border-[#F5A623] bg-[#F5A623]/15 text-white" : "border-zinc-800 bg-[#141925] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"}`}
                          >
                            <div className="truncate font-mono text-[10px] font-bold">{d.label}</div>
                            <div className="font-mono text-[9px] text-zinc-500">x{d.enemyPowerScale.toFixed(2)}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-[5px] border border-emerald-500/40 bg-emerald-950/20 px-2.5 py-1.5 font-mono text-[10.5px] text-emerald-200 tabular-nums" data-testid="arena-dojo-safe-notice" >
                    <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />Safe Spar · HP Reset</span>
                    <span className="text-emerald-300 font-bold">0 KIA · 0 XP</span>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-[5px] border border-rose-500/35 bg-rose-950/20 px-2.5 py-1.5 font-mono text-[10.5px] text-rose-200/90 tabular-nums" data-testid="arena-permadeath-notice" >
                  <span className="inline-flex items-center gap-1.5"><Skull className="h-3.5 w-3.5 text-rose-400 shrink-0" />0 HP = KIA</span>
                  <span className="text-zinc-400 truncate">{selectedCrew.name}</span>
                </div>
              )}
              <div className="flex gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={closeTacticalArena}
                  aria-label="Cancel"
                  className="btn-press min-h-[44px] rounded-[5px] border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-300 hover:text-white whitespace-nowrap"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={startArenaMatch}
                  disabled={
                    isDojo
                      ? !selectedCrew || !opponentCrew || selectedCrew.id === opponentCrew.id || !isCrewFreeForTacticalPvE(selectedCrew.crew, safePlayer) || !isCrewFreeForTacticalPvE(opponentCrew.crew, safePlayer)
                      : !selectedCrew || selectedCrew.currentHp <= 0 || enemyStartHp <= 0 || !isCrewFreeForTacticalPvE(selectedCrew.crew, safePlayer, Date.now() / 1000, { allowHeistId })
                  }
                  data-testid="arena-deploy-btn"
                  className="btn-press min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-[5px] border border-[#F5A623] bg-[#F5A623] px-4 py-2 text-xs font-black uppercase text-black hover:bg-amber-400 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <Swords className="h-4 w-4" />
                  <span>{isDojo ? "Spar" : enemyStartHp <= 0 ? "0 HP" : selectedCrew?.currentHp <= 0 ? "0 HP" : "Fight"}</span>
                </button>
              </div>
            </div>
          )}
          {screen === "arena" && matchState && (() => {
            const criticalSide =
              matchState.playerHp <= CRITICAL_HP_THRESHOLD && matchState.cpuHp <= CRITICAL_HP_THRESHOLD
                ? "both"
                : matchState.playerHp <= CRITICAL_HP_THRESHOLD ? "us" : matchState.cpuHp <= CRITICAL_HP_THRESHOLD ? "them" : null;
            const hpGap = Math.abs(matchState.playerHp - matchState.cpuHp);
            const suspenseLevel =
              halftimeInfo || criticalSide || matchState.round >= MAX_ROUNDS ? 3 : matchState.round >= 4 || (matchState.round >= 2 && hpGap <= 36) || (matchState.comboCount || 0) >= 2 ? 2 : matchState.round >= 2 ? 1 : 0;
            const suspenseVisual = {level: suspenseLevel, countdownNum: countdown?.num || null, halftime: Boolean(halftimeInfo), criticalSide,};
            const CountdownSlotIcon = countdown ? slotIconOf(countdown.slot) : Crosshair;
            const HalftimeThreatIcon = halftimeInfo ? slotIconOf(halftimeInfo.threatSlot) : Radio;
            const IntelSlotIcon = intel ? slotIconOf(intel.reportedMove) : Radio;
            const intelBars = intel ? (intel.pct >= 85 ? 3 : intel.pct >= 65 ? 2 : 1) : 1;
            return (
            <div className="space-y-2.5" data-testid="arena-screen-combat">
              <div
                className={`relative overflow-hidden rounded-[5px] border bg-[#161C2A] transition-colors duration-200 ${
                  halftimeInfo
                    ? "border-amber-500/85"
                    : criticalSide === "us" || countdown?.num === 1
                    ? "border-rose-500/90"
                    : (matchState.comboCount || 0) >= 2 ? "border-amber-400/90 shadow-[0_0_24px_rgba(245,158,11,0.28)]" : suspenseLevel >= 2 ? "border-[#C5A059]/65" : "border-[#2A3240]"
                }`}
              >
                <FightScene
                  us={sceneUs}
                  them={sceneThem}
                  beat={sceneBeat}
                  playing
                  usHpRaw={matchState.playerHp}
                  themHpRaw={matchState.cpuHp}
                  maxHp={matchState.playerMaxHp || MAX_HP}
                  themMaxHp={matchState.cpuMaxHp || MAX_HP}
                  practiceMode={isDojo}
                  battle={sceneBattle}
                  height={232}
                  roundLabel={halftimeInfo ? "HT" : `R${matchState.round}/${MAX_ROUNDS}`}
                  suspense={suspenseVisual}
                  hideFloats
                />
                {criticalSide === "us" && !halftimeInfo && (
                  <div className="suspense-heartbeat-vignette pointer-events-none absolute inset-0 z-[8]" style={{boxShadow: "inset 0 0 42px rgba(220, 38, 38, 0.5)",}} aria-hidden="true" />
                )}
                {impactFx && (
                  <div key={impactFx.id} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true" >
                    {(impactFx.isCrit || impactFx.isLethal || impactFx.side === "clash") && (
                      <div className="combat-hitstop-flash absolute inset-0" style={{background: impactFx.side === "us" ? "rgba(254, 202, 202, 0.34)" : "rgba(254, 249, 195, 0.32)",}} />
                    )}
                    <div
                      className="suspense-impact-flash absolute inset-0"
                      style={{
                        background:
                          impactFx.side === "us"
                            ? "radial-gradient(circle at 28% 48%, rgba(239, 68, 68, 0.62), transparent 68%)"
                            : impactFx.side === "clash" ? "radial-gradient(circle at 50% 48%, rgba(245, 166, 35, 0.58), transparent 68%)" : "radial-gradient(circle at 72% 48%, rgba(251, 191, 36, 0.58), transparent 68%)",
                      }}
                    />
                    {(impactFx.isCrit || impactFx.isLethal || impactFx.side === "clash") && (
                      <>
                        <div
                          className="suspense-shock-ring absolute left-1/2 top-1/2 h-24 w-24 -ml-12 -mt-12 rounded-full border-2"
                          style={{borderColor: impactFx.side === "us" ? "rgba(248, 113, 113, 0.92)" : "rgba(251, 191, 36, 0.92)",}}
                        />
                        <div
                          className="suspense-shock-ring absolute left-1/2 top-1/2 h-36 w-36 -ml-[72px] -mt-[72px] rounded-full border"
                          style={{borderColor: impactFx.side === "us" ? "rgba(239, 68, 68, 0.58)" : "rgba(254, 240, 138, 0.6)",}}
                        />
                      </>
                    )}
                    {(impactFx.isCrit || impactFx.isLethal) && <div className="combat-crit-slash" />}
                    {impactFx.isLethal && <div className="combat-crit-slash-alt" />}
                    {impactFx.side === "clash" ? (
                      <>
                        <span className="combat-dmg-mega absolute left-[22%] top-[42%] inline-flex items-center gap-1 rounded-[3px] border border-[#A62C2B]/85 bg-[#1A1012]/90 px-2 py-0.5 font-mono text-sm font-black text-[#F87171] tabular-nums shadow">
                          <Swords className="h-3 w-3" />−{impactFx.enemyDmg}
                        </span>
                        <span className="combat-dmg-mega absolute right-[22%] top-[42%] inline-flex items-center gap-1 rounded-[3px] border border-[#C5A059]/85 bg-[#1B1710]/90 px-2 py-0.5 font-mono text-sm font-black text-[#FDE047] tabular-nums shadow">
                          <Swords className="h-3 w-3" />−{impactFx.dmg}
                        </span>
                      </>
                    ) : (
                      <span
                        className={`${
                          impactFx.isCrit || impactFx.isLethal ? "combat-dmg-mega text-lg" : "combat-dmg-float text-sm"
                        } absolute top-[38%] inline-flex items-center gap-1 rounded-[3px] border px-2 py-0.5 font-mono font-black tabular-nums shadow-lg ${
                          impactFx.side === "them"
                            ? impactFx.isCrit || impactFx.isLethal ? "right-[18%] border-amber-300 bg-[#23190C]/92 text-[#FDE047]" : "right-[20%] border-[#C5A059]/80 bg-[#1B1710]/90 text-[#E5C17B]"
                            : "left-[18%] border-[#F87171]/85 bg-[#1D1114]/92 text-[#FCA5A5]"
                        }`}
                      >
                        {impactFx.isLethal ? <Skull className="h-3.5 w-3.5" /> : impactFx.isDodge ? <Shield className="h-3.5 w-3.5 text-sky-300" /> : impactFx.isCrit ? <Zap className="h-3.5 w-3.5" /> : null}
                        <span>−{impactFx.dmg}</span>
                        {impactFx.combo >= 2 && <span className="text-[11px] text-amber-300">×{impactFx.combo}</span>}
                      </span>
                    )}
                  </div>
                )}
                {countdown && (
                  <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center" data-testid="arena-countdown-overlay" >
                    <div
                      key={`ring-${countdown.num}`}
                      className="suspense-shock-ring absolute h-20 w-20 rounded-full border-2"
                      style={{borderColor: countdown.num === 1 ? "rgba(239, 68, 68, 0.9)" : "rgba(245, 166, 35, 0.72)",}}
                    />
                    <div
                      key={`card-${countdown.num}`}
                      className={`suspense-countdown-pop relative flex flex-col items-center justify-center rounded-full border-2 bg-[#0E1219]/82 h-16 w-16 shadow-[0_8px_24px_rgba(0,0,0,0.6)] ${
                        countdown.num === 1 ? "border-rose-500 text-rose-400" : "border-[#C5A059] text-[#C5A059]"
                      }`}
                    >
                      <CountdownSlotIcon className="h-3.5 w-3.5 opacity-85" />
                      <div className="font-display text-3xl font-black tabular-nums leading-none">{countdown.num}</div>
                    </div>
                  </div>
                )}
                {halftimeInfo && (
                  <div className="suspense-halftime-enter absolute inset-0 z-30 flex items-end justify-center bg-[#090D16]/30 p-3" data-testid="arena-halftime-overlay" >
                    <div className="relative flex w-full max-w-[320px] items-center justify-between gap-2 overflow-hidden rounded-[5px] border border-[#C5A059]/80 bg-[#0D1118]/94 px-3 py-2 shadow-xl">
                      <div className="flex items-center gap-2.5 font-mono text-xs font-black tabular-nums">
                        <span className="text-[#F5A623]">R4/{MAX_ROUNDS}</span>
                        <span className="inline-flex items-center gap-1 text-emerald-300"><HeartPulse className="h-3.5 w-3.5" />{halftimeInfo.playerHp}</span>
                        <span className="text-zinc-600">:</span>
                        <span className="inline-flex items-center gap-1 text-rose-300">{halftimeInfo.cpuHp}<Skull className="h-3.5 w-3.5" /></span>
                        <span className="inline-flex items-center gap-1 text-amber-300"><Radio className="h-3 w-3" /><HalftimeThreatIcon className="h-3.5 w-3.5" /></span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {playClick("confirm"); resumeFromHalftime();}}
                        data-testid="arena-halftime-continue"
                        aria-label="Resume"
                        className="btn-press inline-flex h-9 items-center justify-center gap-1 rounded-[4px] border border-[#C5A059] bg-[#C5A059] px-3 text-xs font-black text-black hover:bg-amber-400 whitespace-nowrap"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 rounded-[5px] border border-zinc-800 bg-[#121620] px-2.5 py-1.5 font-mono text-[11px] tabular-nums" data-testid="arena-status-strip" >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className={`inline-flex items-center gap-1 font-black ${matchState.playerHp <= CRITICAL_HP_THRESHOLD ? "text-rose-400" : "text-[#F5A623]"}`}>
                    <HeartPulse className="h-3.5 w-3.5 shrink-0" />{matchState.playerHp}
                  </span>
                  {matchState.playerHp <= 0 ? (
                    <span className="inline-flex items-center justify-center rounded bg-rose-950 border border-rose-500 p-0.5 text-rose-200" data-testid="arena-status-downed" title="Downed">
                      <Skull className="h-3 w-3" />
                    </span>
                  ) : matchState.playerHp <= CRITICAL_HP_THRESHOLD ? (
                    <span className="inline-flex items-center justify-center rounded bg-rose-950/90 border border-rose-500/80 p-0.5 text-rose-300" data-testid="arena-status-lethal-risk" title="Critical">
                      <AlertTriangle className="h-3 w-3" />
                    </span>
                  ) : null}
                  {(matchState.comboCount || 0) >= 2 && (
                    <span className={`inline-flex items-center gap-0.5 rounded border px-1 text-[10px] font-black ${(matchState.comboCount || 0) >= COMBO_START_HITS ? "bg-amber-500/25 border-amber-400 text-amber-200" : "bg-amber-950/60 border-amber-500/50 text-amber-300"}`}>
                      <Flame className="h-2.5 w-2.5" />{matchState.comboCount}×
                    </span>
                  )}
                  {matchState.playerBleedTurns > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-rose-950/70 border border-rose-500/50 px-1 text-[9.5px] font-bold text-rose-300" title="Bleed">
                      <Droplets className="h-2.5 w-2.5" />{matchState.playerBleedTurns}
                    </span>
                  )}
                  {matchState.playerStunnedNext && (
                    <span className="inline-flex items-center justify-center rounded bg-sky-950/70 border border-sky-500/50 p-0.5 text-sky-300" title="Stunned">
                      <Zap className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0" aria-label={`Round ${matchState.round} of ${MAX_ROUNDS}`}>
                  {Array.from({ length: MAX_ROUNDS }).map((_, idx) => (
                    <span key={idx} className={`h-1.5 w-3 rounded-full ${idx + 1 < matchState.round ? "bg-[#F5A623]" : idx + 1 === matchState.round ? "bg-white" : "bg-zinc-700"}`} />
                  ))}
                </div>
                <div className="flex items-center gap-1.5 min-w-0 justify-end">
                  {matchState.cpuBleedTurns > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-emerald-950/70 border border-emerald-500/50 px-1 text-[9.5px] font-bold text-emerald-300" title="Enemy Bleed">
                      <Droplets className="h-2.5 w-2.5" />{matchState.cpuBleedTurns}
                    </span>
                  )}
                  {matchState.cpuStunnedNext && (
                    <span className="inline-flex items-center justify-center rounded bg-sky-950/70 border border-sky-500/50 p-0.5 text-sky-300" title="Enemy Stunned">
                      <Zap className="h-2.5 w-2.5" />
                    </span>
                  )}
                  {matchState.cpuHp > 0 && matchState.cpuHp <= CRITICAL_HP_THRESHOLD && (
                    <span className="inline-flex items-center justify-center rounded bg-amber-500/20 border border-amber-500/70 p-0.5 text-amber-300" title="Finish">
                      <Crosshair className="h-2.5 w-2.5" />
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 font-black text-rose-400">
                    {matchState.cpuHp}{isDojo ? <Dumbbell className="h-3.5 w-3.5 shrink-0 text-[#f97316]" /> : <Skull className="h-3.5 w-3.5 shrink-0" />}
                  </span>
                </div>
              </div>
              {intel && (
                <div className="flex items-center justify-between gap-2 rounded-[5px] border border-zinc-800/90 bg-[#0F131D] px-2.5 py-1.5 text-xs" data-testid="arena-intel-box" >
                  <span className="flex items-center gap-2 text-zinc-200 min-w-0">
                    <Radio className={`h-3.5 w-3.5 shrink-0 ${intel.accurate ? "text-emerald-400" : "text-rose-400"}`} />
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-black text-[#F5A623]">
                      <IntelSlotIcon className="h-3.5 w-3.5" />
                      <span>{SLOTS[intel.reportedMove]?.name || intel.reportedMove}</span>
                    </span>
                  </span>
                  <span className="flex items-end gap-0.5 shrink-0" aria-label="Signal Strength">
                    {[1, 2, 3].map((lvl) => (
                      <span key={lvl} className={`w-1 rounded-xs ${lvl === 1 ? "h-1.5" : lvl === 2 ? "h-2.5" : "h-3.5"} ${lvl <= intelBars ? "bg-[#F5A623]" : "bg-zinc-700"}`} />
                    ))}
                  </span>
                </div>
              )}
              <div className="space-y-1.5">
                {queuedMove && (
                  <div
                    className="flex items-center justify-between gap-2 rounded-[4px] border border-sky-500/60 bg-sky-950/30 px-2.5 py-1 font-mono text-[10.5px] text-sky-200"
                    data-testid="arena-queue-status"
                  >
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="h-3.5 w-3.5 text-sky-300" />
                      <span>{SLOTS[queuedMove]?.name}</span>
                    </span>
                    <button type="button" onClick={() => setQueuedMoveSafe(null)} aria-label="Clear Queued Move" className="shrink-0 text-amber-300 hover:text-white" >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2" data-testid="arena-bottom-actions">
                  {["primary", "secondary", "melee"].map((slotKey) => {
                    const meta = SLOTS[slotKey];
                    const w = playerLoadout[slotKey];
                    const pwr = getSlotPower(slotKey, playerBase, playerLoadout);
                    const isRepeat = matchState.lastPlayerMove === slotKey;
                    const ghostCanClear = isRepeat && w.trait === "GHOST ROUND" && !matchState.playerGhostUsed;
                    const heatActive = isRepeat && !ghostCanClear;
                    const isLockedChoice = countdown?.slot === slotKey;
                    const isQueuedChoice = queuedMove === slotKey;
                    const canQueueNow = matchState.isResolvingRound && matchState.round < MAX_ROUNDS && matchState.playerHp > 0 && matchState.cpuHp > 0;
                    const SlotIcon = slotIconOf(slotKey);
                    const BeatsIcon = slotIconOf(meta.beats);
                    return (
                      <button
                        key={slotKey}
                        type="button"
                        disabled={matchState.isResolvingRound && !canQueueNow}
                        onClick={() => handleSelectMove(slotKey)}
                        data-testid={`arena-move-${slotKey}`}
                        title={`${meta.name} (${pwr}) › ${SLOTS[meta.beats].name}`}
                        className={`btn-press touch-manipulation flex min-h-[76px] flex-col justify-between rounded-[5px] border p-2 text-left transition disabled:opacity-50 ${
                          isQueuedChoice
                            ? "border-sky-400/75 bg-[#12202E]"
                            : isLockedChoice ? "border-[#C5A059] bg-[#211C13]" : heatActive ? "border-[#A62C2B]/70 bg-[#1E1416] hover:border-[#A62C2B]" : "border-[#2A3240] bg-[#151A22] hover:border-[#C5A059]"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <SlotIcon className="h-4 w-4 text-[#C5A059] shrink-0" />
                          <span className="font-mono text-sm font-black text-[#C5A059] tabular-nums shrink-0">{pwr}</span>
                        </div>
                        <div className="truncate text-[10.5px] font-bold text-zinc-200">{w.equipped ? w.displayName : meta.name}</div>
                        <div className="flex w-full items-center justify-between gap-1 text-[10px] font-mono">
                          <span className="inline-flex items-center gap-0.5 text-emerald-400">
                            <ChevronRight className="h-3 w-3" />
                            <BeatsIcon className="h-3 w-3" />
                          </span>
                          {isQueuedChoice ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-sky-300" />
                          ) : isLockedChoice ? (
                            <Lock className="h-3.5 w-3.5 text-[#F5A623]" />
                          ) : heatActive ? (
                            <Flame className="h-3.5 w-3.5 text-orange-400" />
                          ) : ghostCanClear ? (
                            <EyeOff className="h-3.5 w-3.5 text-sky-300" />
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              {combatLog.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar border-t border-zinc-800/80 pt-2 font-mono text-[10.5px] tabular-nums" data-testid="arena-combat-log" >
                  {combatLog.slice(0, 4).map((entry) => {
                    const EntryIcon = entry.kind === "bleed" ? Droplets : entry.kind === "clash" ? Swords : entry.kind === "dodge" ? Shield : entry.kind === "combo" ? Flame : slotIconOf(entry.slot);
                    return (
                      <span
                        key={entry.id}
                        className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 ${
                          entry.tone === "win"
                            ? "border-emerald-500/35 bg-emerald-950/30 text-emerald-300"
                            : entry.tone === "loss"
                            ? "border-rose-500/35 bg-rose-950/30 text-rose-300"
                            : "border-amber-500/35 bg-amber-950/30 text-amber-300"
                        }`}
                      >
                        <span className="text-[9px] opacity-70">R{entry.round}</span>
                        <EntryIcon className="h-3 w-3" />
                        {entry.kind === "clash" ? (
                          <span>−{entry.dmg}/−{entry.enemyDmg}</span>
                        ) : (
                          <span>−{entry.dmg}{entry.combo ? ` ×${entry.combo}` : ""}</span>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
            );
          })()}
          {screen === "debrief" && debriefInfo && (
            <div className="space-y-3" data-testid="arena-screen-debrief">
              <div
                className={`relative rounded-[5px] border p-3.5 text-center space-y-2 ${
                  debriefInfo.won ? "border-[#2F8A5C]/50 bg-[#15201B] payout-hero-burst" : debriefInfo.isDraw ? "border-[#C5A059]/45 bg-[#1B1813]" : "border-[#A62C2B]/55 bg-[#1E1316] combat-hit-recoil"
                }`}
              >
                <div className="relative inline-flex items-center justify-center gap-2">
                  {debriefInfo.won && <span className="payout-ring-pulse text-[#C5A059]" />}
                  {debriefInfo.won ? <Trophy className="h-6 w-6 text-[#4ADE80]" /> : debriefInfo.isDraw ? <Swords className="h-6 w-6 text-[#C5A059]" /> : debriefInfo.isDojo ? <Dumbbell className="h-6 w-6 text-[#f97316]" /> : <Skull className="h-6 w-6 text-[#E05252]" />}
                  <div className={`font-display text-2xl font-black uppercase ${debriefInfo.won ? "text-[#4ADE80] payout-value-pop" : debriefInfo.isDraw ? "text-[#C5A059]" : "text-[#E05252]"}`} >
                    {debriefInfo.resultBadgeText}
                  </div>
                </div>
                <div className="flex items-center justify-center gap-4 font-mono text-xs tabular-nums text-zinc-300">
                  <span className="inline-flex items-center gap-1"><HeartPulse className="h-3.5 w-3.5 text-[#F5A623]" /><b className="text-white">{debriefInfo.playerHp}/{debriefInfo.playerMaxHp || MAX_HP}</b></span>
                  <span className="text-zinc-500">R{debriefInfo.roundsPlayed}/{MAX_ROUNDS}</span>
                  <span className="inline-flex items-center gap-1"><b className="text-white">{debriefInfo.cpuHp}/{debriefInfo.cpuMaxHp || MAX_HP}</b>{debriefInfo.isDojo ? <Dumbbell className="h-3.5 w-3.5 text-[#f97316]" /> : <Skull className="h-3.5 w-3.5 text-rose-400" />}</span>
                </div>
              </div>
              {debriefInfo.isDojo ? (
                <>
                  <div className="rounded-[5px] border border-emerald-500/45 bg-emerald-950/20 p-3 space-y-2 font-mono text-xs tabular-nums" data-testid="arena-dojo-reset-card">
                    <div className="flex items-center justify-between gap-2 text-emerald-300 font-black uppercase text-[11px]">
                      <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-400" />Full HP Restored</span>
                      <span>0 KIA</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-center justify-between gap-1.5 rounded border border-emerald-500/25 bg-[#0C1218] px-2.5 py-1.5">
                        <span className="truncate text-zinc-200 font-semibold">{debriefInfo.fighterName}</span>
                        <span className="inline-flex items-center gap-1 font-black text-emerald-400 shrink-0"><HeartPulse className="h-3 w-3" />{debriefInfo.playerHpReset || debriefInfo.playerMaxHp}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1.5 rounded border border-emerald-500/25 bg-[#0C1218] px-2.5 py-1.5">
                        <span className="truncate text-zinc-200 font-semibold">{debriefInfo.opponentName || displayEnemyName}</span>
                        <span className="inline-flex items-center gap-1 font-black text-emerald-400 shrink-0"><HeartPulse className="h-3 w-3" />{debriefInfo.cpuHpReset || debriefInfo.cpuMaxHp || MAX_HP}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between rounded border border-zinc-800 bg-[#0C1218] px-2.5 py-1.5 text-[11px] font-mono tabular-nums" data-testid="arena-dojo-no-xp">
                      <span className="text-zinc-400 font-semibold">Practice Sparring</span>
                      <span className="font-black text-zinc-400">0 XP</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playClick("tap");
                        setDebriefInfo(null);
                        setScreen("loadout");
                      }}
                      data-testid="arena-dojo-loadout-btn"
                      className="btn-press min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[5px] border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-black uppercase text-zinc-200 hover:border-[#f97316] hover:text-white"
                    >
                      <Users className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={startArenaMatch}
                      data-testid="arena-dojo-rematch-btn"
                      className="btn-press min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-[5px] border border-[#f97316] bg-[#f97316] px-3 py-2 text-xs font-black uppercase text-black hover:bg-orange-400"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Spar Again</span>
                    </button>
                    <button
                      type="button"
                      onClick={closeTacticalArena}
                      data-testid="arena-close-btn"
                      className="btn-press min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[5px] border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-black uppercase text-zinc-200 hover:text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Done</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
              {debriefInfo.isDraw && (
                <div className="rounded-[5px] border border-[#C5A059]/45 bg-[#1B1813] px-3 py-2 font-mono text-xs text-amber-200 flex items-center justify-between gap-2 tabular-nums" data-testid="arena-mutual-draw-card">
                  <span className="inline-flex items-center gap-1.5">
                    {debriefInfo.playerDied && debriefInfo.cpuKilled ? <Skull className="h-4 w-4 text-rose-400" /> : <Swords className="h-4 w-4 text-[#F5A623]" />}
                    <span>{debriefInfo.playerDied && debriefInfo.cpuKilled ? "0 HP · 0 HP" : "Draw"}</span>
                  </span>
                  <span className="font-black text-[#F5A623]">0</span>
                </div>
              )}
              {debriefInfo.playerDied || commitResult?.permadeath ? (
                <div className="rounded-[6px] border-2 border-rose-500/75 bg-[#1B0D11] p-3 flex items-center justify-between gap-2 text-xs font-mono tabular-nums" data-testid="arena-permadeath-card" >
                  <span className="font-black uppercase text-rose-300 flex items-center gap-1.5 truncate"><Skull className="h-4 w-4 text-rose-400 shrink-0" /><span className="truncate">{commitResult?.permadeath?.name || debriefInfo.fighterName} · 0 HP</span></span>
                  <span className="font-black text-[#F5A623] shrink-0">+GH₵15,000</span>
                </div>
              ) : commitResult?.arrested?.length > 0 ? (
                <div className="rounded-[6px] border-2 border-amber-500/70 bg-amber-950/30 p-3 flex items-center justify-between gap-2 text-xs font-mono tabular-nums" data-testid="arena-arrested-card" >
                  <span className="font-black text-amber-300 flex items-center gap-1.5 truncate"><Lock className="h-4 w-4 text-amber-400 shrink-0" />{commitResult.arrested[0]?.name || debriefInfo.fighterName}</span>
                  <span className="font-black text-amber-200 shrink-0">#{commitResult.arrested[0]?.cell_number || 1} · {commitResult.arrestHours || 8}h</span>
                </div>
              ) : (
                <div className="rounded-[5px] border border-zinc-800 bg-[#121620] px-3 py-2 flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                  <span className="font-semibold text-zinc-200 flex items-center gap-1.5 truncate"><HeartPulse className="h-3.5 w-3.5 text-rose-400 shrink-0" />{debriefInfo.fighterName} · <b className="text-amber-300">{debriefInfo.playerHp}/{debriefInfo.playerMaxHp || MAX_HP}</b></span>
                  {debriefInfo.playerHp > 0 && debriefInfo.playerHp < (debriefInfo.playerMaxHp || MAX_HP) && debriefInfo.fighterId && (p?.crew || []).some((c) => c.id === debriefInfo.fighterId) &&
                    !(p?.crew || []).find((c) => c.id === debriefInfo.fighterId)?.injury && (
                      <button
                        type="button"
                        data-testid="arena-assign-clinic-btn"
                        onClick={() => {act("assign_clinic", { cid: debriefInfo.fighterId }, {onResult: () => toast.success(`${debriefInfo.fighterName} → Clinic`),});}}
                        className="btn-press shrink-0 rounded-[4px] border border-rose-500/60 bg-rose-500/20 px-2.5 py-1 font-mono text-[10px] font-black uppercase text-rose-200 hover:bg-rose-500/35"
                      >
                        Clinic
                      </button>
                    )}
                </div>
              )}
              {commitResult?.crewCombatXp && commitResult.crewCombatXp.xpGained > 0 && (
                <div className="rounded-[5px] border border-sky-500/45 bg-[#101826] px-3 py-2 flex items-center justify-between gap-2 text-xs font-mono tabular-nums" data-testid="arena-crew-xp-card">
                  <span className="inline-flex items-center gap-1.5 font-bold text-sky-300 truncate">
                    <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{commitResult.crewCombatXp.crewName}</span>
                  </span>
                  <span className="inline-flex items-center gap-2 shrink-0">
                    <b className="text-emerald-300">+{commitResult.crewCombatXp.xpGained} XP</b>
                    {commitResult.crewCombatXp.leveledUp && (
                      <span className="rounded-[3px] border border-gold/60 bg-gold/15 px-1.5 py-0.5 text-[10px] font-black text-gold">
                        LVL {commitResult.crewCombatXp.newLvl}
                      </span>
                    )}
                  </span>
                </div>
              )}
              {commitResult?.successor && (
                <div className="rounded-[5px] border border-[#C5A059]/55 bg-[#17181E] p-3 space-y-2" data-testid="arena-successor-card" >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] tabular-nums">
                    <span className="flex items-center gap-1.5 font-black uppercase text-[#F5A623]"><Crown className="h-3.5 w-3.5 shrink-0" />GEN {commitResult.successor.generation}</span>
                    <span className="inline-flex items-center gap-1 font-black text-rose-300"><Swords className="h-3 w-3" />{commitResult.successor.successorPower}</span>
                  </div>
                  {Array.isArray(commitResult.successor.avengedCrewNames) && commitResult.successor.avengedCrewNames.length > 0 && (
                      <div className="rounded-[4px] border border-emerald-500/50 bg-emerald-950/35 px-2.5 py-1 flex items-center justify-between gap-2 text-[10.5px] font-mono tabular-nums">
                        <span className="text-emerald-300 font-bold truncate">{commitResult.successor.avengedCrewNames.join(", ")}</span>
                        <span className="text-[#F5A623] font-black shrink-0">+{cedi(commitResult.successor.avengeBounty || 0)}</span>
                      </div>
                    )}
                  <div className="flex items-center gap-2.5">
                    {commitResult.successor.look && (
                      <Portrait
                        look={commitResult.successor.look}
                        gender={commitResult.successor.gender || "male"}
                        size={40}
                        className="!rounded-[6px] !border-[#F5A623]/80 !bg-[#141821] shrink-0"
                        title={commitResult.successor.successorName}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-display text-sm font-black uppercase text-white truncate">{commitResult.successor.successorName}</div>
                      <div className="text-[10.5px] font-mono text-[#F5A623] truncate">{commitResult.successor.successorRank}</div>
                    </div>
                  </div>
                </div>
              )}
              {commitResult?.enemyPowerSurge && (
                <div className="rounded-[5px] border border-rose-500/70 bg-[#1B1016] px-3 py-2 flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums" data-testid="arena-enemy-surge-card" >
                  <span className="flex items-center gap-1.5 font-bold text-white truncate">
                    <TrendingUp className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                    <span className="truncate">{commitResult.enemyPowerSurge.enemyName}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span className="text-rose-200">{commitResult.enemyPowerSurge.previousPower}→{commitResult.enemyPowerSurge.newPower}</span>
                    <span className="font-black text-amber-300">+{commitResult.enemyPowerSurge.powerGain}</span>
                    {commitResult.enemyPowerSurge.rankPromoted && (
                      <span className="text-amber-200">#{commitResult.enemyPowerSurge.newRankNumber}</span>
                    )}
                  </span>
                </div>
              )}
              {commitResult && !debriefInfo.isDraw && (Number(commitResult.loot || 0) > 0 || Number(commitResult.cleanLoot || 0) > 0 || Number(commitResult.lost || 0) > 0 || commitResult.drop || commitResult.corpseLoot || commitResult.retaliated) && (
                  <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
                    {Number(commitResult.loot || 0) > 0 && (
                      <div className="flex items-center justify-between rounded-[5px] border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs">
                        <Coins className="h-3.5 w-3.5 text-[#F5A623]" />
                        <b className="text-[#F5A623]">+{cedi(commitResult.loot)}</b>
                      </div>
                    )}
                    {Number(commitResult.cleanLoot || 0) > 0 && (
                      <div className="flex items-center justify-between rounded-[5px] border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs">
                        <Coins className="h-3.5 w-3.5 text-emerald-400" />
                        <b className="text-emerald-400">+{cedi(commitResult.cleanLoot)}</b>
                      </div>
                    )}
                    {Number(commitResult.lost || 0) > 0 && (
                      <div className="flex items-center justify-between rounded-[5px] border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs">
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                        <b className="text-rose-400">−{cedi(commitResult.lost)}</b>
                      </div>
                    )}
                    {commitResult.drop && (
                      <div className="flex items-center justify-between gap-2 rounded-[5px] border border-[#F5A623]/50 bg-[#F5A623]/10 px-3 py-2 text-xs col-span-2">
                        {isEliteBounty ? (<Sparkles className="h-3.5 w-3.5 text-[#F5A623] shrink-0" />) : (<Trophy className="h-3.5 w-3.5 text-[#F5A623] shrink-0" />)}
                        <b className="text-white text-right truncate">{commitResult.drop}</b>
                      </div>
                    )}
                    {commitResult.corpseLoot && (
                      <div className="flex items-center justify-between gap-2 rounded-[5px] border border-emerald-500/60 bg-emerald-950/35 px-3 py-2 text-xs col-span-2" data-testid="arena-corpse-loot-card">
                        <span className="flex items-center gap-1.5 text-emerald-300 font-bold shrink-0">
                          <Skull className="h-3.5 w-3.5" />
                          {commitResult.corpseLoot.isNewGear && (<Sparkles className="h-3 w-3 text-amber-300" />)}
                        </span>
                        <b className="text-white text-right truncate">{commitResult.corpseLoot.name}</b>
                      </div>
                    )}
                    {commitResult.retaliated && (
                      <div className="col-span-2 rounded-[5px] border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-300 flex items-center gap-1.5">
                        <Flame className="h-3.5 w-3.5 shrink-0" />
                        <span>Raid Incoming</span>
                      </div>
                    )}
                  </div>
                )}
              {downedCrew.length > 0 && (
                <div className="rounded-[5px] border border-amber-500/40 bg-zinc-950/90 p-2.5 space-y-1.5">
                  {downedCrew.map((c, idx) => {
                    const cid = c?.id || `crew_${idx}`;
                    const rec = c?.combat_recovery || {};
                    const status = rec.status || "CLINIC";
                    const isLockup = status === "LOCKUP";
                    const isUnskippable = Boolean(rec.unskippable);
                    const costClean = isLockup && !isUnskippable ? fastHealCost(c) : 0;
                    const canAfford = Number(p?.clean || 0) >= costClean;
                    const cellNum = rec.cellId ? String(rec.cellId).replace("cell_", "") : null;
                    return (
                      <div key={cid} className="flex items-center justify-between gap-2 rounded border border-zinc-800 bg-zinc-900/80 px-2.5 py-1.5 text-xs font-mono tabular-nums" >
                        <span className="inline-flex items-center gap-1.5 truncate font-semibold text-zinc-100">
                          {isLockup ? <Lock className="h-3 w-3 text-amber-400 shrink-0" /> : <HeartPulse className="h-3 w-3 text-rose-400 shrink-0" />}
                          <span className="truncate">{c?.name || "Operative"}{isLockup && cellNum ? ` #${cellNum}` : ""}</span>
                        </span>
                        {isLockup && !isUnskippable && costClean > 0 ? (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => act("heal_crew", { cid })}
                            className="btn-press shrink-0 rounded border border-emerald-500/60 bg-emerald-950/50 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-900/60 disabled:opacity-40"
                          >
                            {cedi(costClean)}
                          </button>
                        ) : (
                          <span className="shrink-0 text-[10px] font-bold uppercase text-amber-300">
                            {isLockup ? "Lockup" : "Clinic"}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <button
                type="button"
                onClick={closeTacticalArena}
                data-testid="arena-close-btn"
                className="btn-press min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 rounded-[5px] border border-[#F5A623] bg-[#F5A623] py-2.5 text-xs font-black uppercase text-black hover:bg-amber-400"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Done</span>
              </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      {crewPickerOpen && screen === "loadout" && (
        <div
          className="fixed inset-0 z-[140] flex items-center justify-center bg-black/80 p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isDojo && crewPickerTarget === "cpu" ? "Select CPU Sparring Partner" : "Select Crew Member"}
          data-testid="crew-picker-modal"
          onClick={() => setCrewPickerOpen(false)}
        >
          <div
            className="flex max-h-[84dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-[6px] border border-[#2A3240] bg-[#0E1218] text-zinc-100"
            style={{ maxHeight: "min(84vh, 84dvh)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 bg-[#141821] px-4 py-2.5">
              <div className="flex items-center gap-2 font-display text-sm font-black uppercase text-white">
                <Users className={`h-4 w-4 ${isDojo && crewPickerTarget === "cpu" ? "text-[#f97316]" : "text-[#F5A623]"}`} />
                <span>{isDojo ? (crewPickerTarget === "cpu" ? "CPU" : "YOU") : ""} {crewFighters.length}</span>
              </div>
              <button
                type="button"
                onClick={() => setCrewPickerOpen(false)}
                aria-label="Close Crew Picker"
                className="btn-press flex h-9 w-9 items-center justify-center rounded-[4px] border border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-2">
              {crewFighters.map((fighter) => {
                const isPlayerSide = fighter.id === selectedCrew.id;
                const isCpuSide = isDojo && opponentCrew && fighter.id === opponentCrew.id;
                const isSelected = crewPickerTarget === "cpu" ? isCpuSide : isPlayerSide;
                return (
                  <button
                    key={fighter.id}
                    type="button"
                    onClick={() => {
                      playClick("confirm");
                      if (isDojo && crewPickerTarget === "cpu") {
                        if (fighter.id === selectedCrew.id && opponentCrew) {
                          setSelectedCrewId(opponentCrew.id);
                        }
                        setOpponentCrewId(fighter.id);
                      } else {
                        if (isDojo && opponentCrew && fighter.id === opponentCrew.id) {
                          setOpponentCrewId(selectedCrew.id);
                        }
                        setSelectedCrewId(fighter.id);
                      }
                      setEditingSlot(null);
                      setCrewPickerOpen(false);
                    }}
                    data-testid={`arena-fighter-${fighter.id}`}
                    className={`btn-press w-full rounded-[6px] border p-2.5 text-left transition space-y-2 ${isSelected ? "border-[#F5A623] bg-[#F5A623]/12" : "border-zinc-800 bg-[#121620] hover:border-zinc-600"}`}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Portrait crew={fighter.crew} player={safePlayer} config={config} gender={fighter.gender} size={36} className="!rounded-[6px] !border-zinc-700 !bg-[#1A1F2B] shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <CrewTypeIcon role={fighter.role} size="xs" />
                            <span className="truncate text-sm font-bold text-white">{fighter.name}</span>
                            <span className="font-mono text-[10px] text-zinc-400">L{fighter.lvl}</span>
                            {isDojo && isPlayerSide && <span className="rounded bg-[#F5A623]/20 px-1 font-mono text-[9px] font-black text-[#F5A623]">YOU</span>}
                            {isDojo && isCpuSide && <span className="rounded bg-[#f97316]/20 px-1 font-mono text-[9px] font-black text-[#f97316]">CPU</span>}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 font-mono text-xs tabular-nums">
                        <span className="inline-flex items-center gap-1 font-black text-[#F5A623]"><Swords className="h-3 w-3" />{fighter.power}</span>
                        <span className={`inline-flex items-center gap-1 font-bold ${isDojo ? "text-emerald-400" : fighter.currentHp <= 0 ? "text-rose-400" : fighter.currentHp < fighter.maxHp ? "text-amber-300" : "text-emerald-400"}`} >
                          <HeartPulse className="h-3 w-3" />{isDojo ? fighter.maxHp : fighter.currentHp}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between font-mono text-[10.5px] text-zinc-300 tabular-nums">
                      <span className="inline-flex items-center gap-1"><Dumbbell className="h-3 w-3 text-rose-400" />{fighter.rawStats.combat}</span>
                      <span className="inline-flex items-center gap-1"><Car className="h-3 w-3 text-amber-400" />{fighter.rawStats.driving}</span>
                      <span className="inline-flex items-center gap-1"><Brain className="h-3 w-3 text-sky-400" />{fighter.rawStats.charisma}</span>
                      <span className="inline-flex items-center gap-1"><Glasses className="h-3 w-3 text-emerald-400" />{fighter.rawStats.stealth}</span>
                    </div>
                  </button>
                );
              })}
              {unavailableCrew.length > 0 && (
                <div className="pt-2 space-y-1.5 border-t border-zinc-800/80">
                  <div className="flex items-center gap-1.5 px-0.5 font-mono text-[10px] font-black uppercase text-zinc-500">
                    <Lock className="h-3 w-3" />
                    <span>Unavailable ({unavailableCrew.length})</span>
                  </div>
                  {unavailableCrew.map((fighter) => (
                    <button
                      key={fighter.id}
                      type="button"
                      disabled
                      data-testid={`arena-fighter-busy-${fighter.id}`}
                      className="w-full rounded-[6px] border border-zinc-800/70 bg-[#0D1017] p-2.5 text-left opacity-45 cursor-not-allowed space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Portrait crew={fighter.crew} player={safePlayer} config={config} gender={fighter.gender} size={34} className="!rounded-[6px] !border-zinc-800 !bg-[#141821] shrink-0 grayscale" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <CrewTypeIcon role={fighter.role} size="xs" />
                              <span className="truncate text-sm font-bold text-zinc-400">{fighter.name}</span>
                              <span className="font-mono text-[10px] text-zinc-500">L{fighter.lvl}</span>
                            </div>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-400">
                          <Lock className="h-2.5 w-2.5" />
                          <span>{fighter.busyReason}</span>
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
  return typeof document !== "undefined" ? createPortal(modal, document.body) : modal;
}
