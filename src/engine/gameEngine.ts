import { MASTERY_TIERS } from "../data/masteryData";
import {type ActiveGlobalCityEvent, GLOBAL_CITY_EVENTS, GLOBAL_CITY_EVENT_MAP, activeGlobalCityEvent, globalCityMods, evaluateGlobalCityEvents, forceGlobalCityEvent, clearGlobalCityEvent, derivedGlobalCityEvent,} from "./globalCityEvents";
export {GLOBAL_CITY_EVENTS, GLOBAL_CITY_EVENT_MAP, activeGlobalCityEvent, globalCityMods, forceGlobalCityEvent, clearGlobalCityEvent,};
import {
  RIVAL_CRISIS_SCENARIOS,
  RIVAL_EVENT_LABELS,
  RIVAL_EVENT_SCENARIOS,
  buildRivalEventChoices,
  rollInt,
  rollMoney,
  rollSeverity,
} from "./rivalEventCatalog";
import { STREET_VENDOR_OFFERING_MAP } from "../data/streetVendors";
import {clampEnemyPowerToBracket, resolveWeaponVfxProfile, hasBallisticArmorEquipped, type CrewCombatStatus, type CrewRecoveryState, type WeaponVfxProfile,} from "../store/slices/combatSlice";
import type { DistrictId, WorldSimState } from "../types/worldSim";
import {
  createInitialWorldSim,
  ensureWorldSimState,
  fastForwardOffline,
  FRONT_ID_TO_DISTRICT,
  getDistrictHustleHeatMult,
  getDistrictYieldModifier,
  getEraModifiers,
  HUSTLE_TO_DISTRICT,
  LOCKDOWN_TRIGGER_HEAT,
  pushYamMessage,
  resolvePlotDistrict,
  triggerRivalPowerVacuum,
} from "./WorldSimEngine";
import { DISTRICTS, HUSTLES, HUSTLE_MAP, FRONTS, FRONT_MAP, HEAT_TIERS, ROLES, ARCHETYPES, ROLE_ARCH, STRENGTHS, FLAWS, FIRST_NAMES, FEMALE_NAMES, NICKNAMES, HEISTS, HEIST_MAP, HEIST_APPROACHES, HEIST_PREP, RIVALS, RIVAL_MAP, UPGRADES, BLACK_MARKET, BM_MAP, COSMETICS, COSMETIC_MAP, GEAR, GEAR_MAP, WEAPON_SLOTS, CLOTHING_SLOTS, STRAINS, STRAIN_MAP, FARM, DEFAULT_AVATAR, AVATAR_OPTIONS, CONTRACT_TYPES, PRODUCTS, PASS_TIERS, PASS_XP_PER_TIER, WEAPON_MAX_LVL, CREW_STAT_MAX, CREW_FRONT_TRAITS, MANSION_FACILITIES, BOSS_PERKS, HEIST_EVENTS, HEIST_EVENT_MAP, TIER2_CATEGORIES, TIER2_LIST, BOUTIQUE_SUBCATEGORIES, BOUTIQUE_CATALOG, ALL_GEAR_ITEMS, CREW_BACKGROUNDS, DAILY_HEIST_BASE_LIMIT, Rival, ASSASSIN_CONTACT, DAILY_HUSTLE_CAP, GUN_SHOP_SUBCATEGORIES, BETTING_TIERS, BETTING_CONFIG, WORKSHOP_CRAFTING, INITIAL_PLAYER_PLOTS, PlayerPlot, CONDITION_THRESHOLDS, CONDITION_MULTIPLIERS, COOLDOWNS, BOSS_PERK_MAX_RANK, VAULT_BASE_CAP, VAULT_CAP_PER_LEVEL, VAULT_COST_GROWTH, WEAR_RATES, STATION_REPAIR_RATE, QUICK_SERVICE_AMOUNT, LAND_COUNT, LAND_FEES, FIRST_FREE_HUSTLE, RIVAL_LAUNDER_BASE_COMMISSION, rollRivalLaunderCap, pickDailyLaunderRivals, calcRivalCommission, GHANA_STREET_NAMES, CRAFTABLE_WEAPONS, WORKSHOP, WORKSHOP_MAP, ROBBERY_MAP, TRAFFICKING_MAP, GIRLFRIEND_MAP, ROBBERIES, GIRLFRIENDS, MUSIC_MAP, STUDIO, CREW_TRAITS, METHLAB, METHLAB_MAP, MINING, MINERAL_MAP, BIG_MAN_PERKS, SMUGGLE_COMMODITIES, COMMODITY_MAP, TURF_ZONES, TURF_PLOT_ZONE_IDS, AREA_DON_ARCHETYPES, AREA_DON_TACTICS, AREA_DON_NAMES, CREW_RECRUIT_TIERS, APARTMENTS, APARTMENT_MAP } from "../data/gameData";
export { WEAPON_SLOTS, CLOTHING_SLOTS };
import { LEGACY_PERKS, LEGACY_MAP, RETIRE_MIN_LIFETIME, retireTokens, GATED_CONTENT, CITY_EVENTS, CITY_BOSS_MILESTONES, FRONT_DISTRICT, INFLUENCE_MAX, influenceCost, INFLUENCE_FX, OFFSHORE, offshoreRate, LIEUTENANT, KINGPIN_TABLES, CHIP_SHOP, PROJECTS, PROJECT_MAP, LEGENDARY_BACKGROUNDS, ELITE_CONTRACTS, ELITE_MIN_LEVEL, TOP_HEISTS } from "../data/lateGame";
import { LUXURY_CATALOG, LUXURY_MAP, LUXURY_SETS, LUXURY_CAPS, LUXURY_CATEGORIES, LUXURY_ROTATION_SIZE, LUXURY_ROTATION_HOURS, LUXURY_DEAL_DISCOUNT, LUXURY_TIER_NAMES, type LuxuryEffects } from "../data/luxury";
import { getDailyHeists } from "../data/heistsData";
import {getRushHustleFee, getPlasmaBoostCost,} from "../lib/valueOverrides";
import { ACHIEVEMENTS_CATALOG, SEASON_MILESTONES, evaluateAchievements, getAchievementBadgeName, getDivisionForPoints, type AchievementBadge } from "../data/achievementsData";
import {applyCrewPermadeath, getActiveRivalBoss, getArchrivalBloodDebt, getRivalBossUnlockProgress, getRivalTierBucketLabel, getRivalTierFromPower, parseRivalTierBucketFromGeneralId, pickRivalRaidUnit, promoteArchrivalSuccessor, purgeDeadCrew, recordRivalTierDefeat, rollEnemyLossPowerSurge, RIVAL_GENERAL_MAX_MAX, RIVAL_GENERAL_MIN_POWER, type ArchrivalKillLink, type EnemyPowerSurge, type RivalRaidTierBucket,} from "../lib/archrivalSuccession";
import {ARCHETYPE_LABELS, CREW_SYNERGY_DEFS, evaluateCrewSynergies,} from "./crewSynergies";
import {HERB_SHORT_LABELS, RECOVERY_TONIC_RECIPES, TONIC_RECIPE_ORDER, calcTonicHealAmount, consumeFarmHerbsForRecipe, ensureJollofBrews, getAvailableFarmHerbs, getJollofBrewState, getRecoveryTonicStatus, getTonicJollofCost, hasHerbsForTonicRecipe, type TonicId,} from "./recoveryTonics";
import {FORGE_METAL_KEYS, FORGE_METAL_LABELS, WEAPON_UPGRADE_ORDER, WEAPON_UPGRADE_RECIPES, consumeMineMetalsForRecipe, ensureHqForgeSlots, getAvailableMineMetals, getHqForgeSlotCount, getHqForgeState, getWeaponUpgradeCost, getWeaponUpgradeStatus, hasMetalsForWeaponUpgrade, isUpgradeableWeaponSlot, type WeaponForgeMod, type WeaponUpgradeId,} from "./weaponUpgrades";
import {consumeFarmWeedForMeth, getAvailableFarmWeed, hasFarmWeedForMeth,} from "./methSynthesis";
import {
  applySideBizSetState,
  collectSideBizConvertedEntries,
  countReadySideBizSlots,
  ensureSideBusinesses,
  ensureWorkshopSite,
  getSideBizState,
  migrateLegacyLocalBusinesses,
  type SideBizKey,
  type WorkshopSiteState,
} from "./sideBusinesses";
import { validateAndAuditPlayerSave, repairPlayerSave, type SaveAuditReport, type SaveRepairResult } from "./saveAudit";
import { CREW_PERK_TREE, getCrewPerkTotals, getCrewSkillTree, selectCrewPerkNode, type CrewPerkNode, type CrewPerkTotals } from "./crewProgression";
import {
  computeWorldAtmosphereModifiers,
  type WorldAtmosphereModifiers,
} from "./worldAtmosphereMods";
import {
  PRESTIGE_LEGACY_PERKS,
  LEGACY_PERK_MAP,
  getLegacyPerkRank,
  getLegacyPerkCost,
  getPrestigeLegacyBonuses,
  computeRespectGain,
  getPrestigeTierTitle,
} from "./prestigeLegacy";
import {
  computeAreaDonDefense,
  clearRivalRacket,
  computeDiplomaticTruceOffer,
  getEnforcerSuppressedPlotIds,
  getPlotRacketEffects,
  plotIndexToRacketPlotId,
  spawnRivalRacket,
  stepRivalRackets,
} from "./rivalThreats";
import { buildAreaDonProfile, buildRacketEnemyProfile, pickCorpseLootItem } from "../lib/enemyLoadout";
import {
  abandonPrisonerAndRollInformant,
  arrestCrewToNsawam,
  bailCrewFromNsawam,
  clearInformantHeatFloor,
  computeHardcoreHeistMult,
  computeHardcoreLegacyMult,
  computeVengeanceAttackMult,
  getInformantHeatFloor,
  isHardcoreMode,
} from "./hardcoreStakes";
import {
  HEIST_PREP_CONFIG,
  HEIST_PREP_TIER_SUCCESS,
  createDefaultHeistPrep,
  ensureHeistPrep,
  getRequiredHeistPlans,
  getHeistPrepMaxPlans,
  getHeistPrepFee,
  getHeistPrepUpgradeCost,
  getHeistPrepNextTableCost,
  getHeistPrepDuration,
  getInfiltratorTier,
  getHeistPrepSuccessChance,
  isCrewHardBusyForPrep,
  getHeistPrepStatus,
  type HeistPrepState,
  type HeistPrepTable,
  type HeistPrepUpgradeDef,
} from "./heistPrep";
export {
  HEIST_PREP_CONFIG,
  HEIST_PREP_TIER_SUCCESS,
  createDefaultHeistPrep,
  ensureHeistPrep,
  getRequiredHeistPlans,
  getHeistPrepMaxPlans,
  getHeistPrepFee,
  getHeistPrepUpgradeCost,
  getHeistPrepNextTableCost,
  getHeistPrepDuration,
  getInfiltratorTier,
  getHeistPrepSuccessChance,
  isCrewHardBusyForPrep,
  getHeistPrepStatus,
  type HeistPrepState,
  type HeistPrepTable,
  type HeistPrepUpgradeDef,
};
export {
  PRESTIGE_LEGACY_PERKS,
  LEGACY_PERK_MAP,
  getLegacyPerkRank,
  getLegacyPerkCost,
  getPrestigeLegacyBonuses,
  computeRespectGain,
  getPrestigeTierTitle,
  ARCHETYPE_LABELS,
  CREW_SYNERGY_DEFS,
  evaluateCrewSynergies,
  HERB_SHORT_LABELS,
  RECOVERY_TONIC_RECIPES,
  TONIC_RECIPE_ORDER,
  calcTonicHealAmount,
  ensureJollofBrews,
  getAvailableFarmHerbs,
  getJollofBrewState,
  getRecoveryTonicStatus,
  getTonicJollofCost,
  FORGE_METAL_KEYS,
  FORGE_METAL_LABELS,
  WEAPON_UPGRADE_ORDER,
  WEAPON_UPGRADE_RECIPES,
  ensureHqForgeSlots,
  getAvailableMineMetals,
  getHqForgeSlotCount,
  getHqForgeState,
  getWeaponUpgradeCost,
  getWeaponUpgradeStatus,
  isUpgradeableWeaponSlot,
  applySideBizSetState,
  collectSideBizConvertedEntries,
  countReadySideBizSlots,
  ensureSideBusinesses,
  ensureWorkshopSite,
  getSideBizState,
  migrateLegacyLocalBusinesses,
  validateAndAuditPlayerSave,
  repairPlayerSave,
  CREW_PERK_TREE,
  getCrewPerkTotals,
  getCrewSkillTree,
  selectCrewPerkNode,
  computeWorldAtmosphereModifiers,
};
export type { SideBizKey, WorkshopSiteState, SaveAuditReport, SaveRepairResult, CrewPerkNode, CrewPerkTotals, WorldAtmosphereModifiers };
const _NativeBigInt = globalThis.BigInt;
function BigInt(v: any): bigint {
  if (typeof v === "bigint") return v;
  if (typeof v === "number") {if (!Number.isFinite(v)) return 0n; return _NativeBigInt(Math.trunc(v));}
  if (typeof v === "boolean") return v ? 1n : 0n;
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return 0n;
    if (/^-?\d+$/.test(s)) {try {return _NativeBigInt(s);} catch {return 0n;}}
    const n = Number(s);
    return Number.isFinite(n) ? _NativeBigInt(Math.trunc(n)) : 0n;
  }
  return 0n;
}
declare const __GE_TEST_TOOLS__: boolean | undefined;
const TEST_TOOLS_STORAGE_KEY = "ge_test_tools_enabled";
let RUNTIME_TEST_TOOLS: boolean | null = null;
export function isTestToolsEnabled(): boolean {
  if (typeof window === "undefined") {return typeof __GE_TEST_TOOLS__ !== "undefined" && __GE_TEST_TOOLS__ === true;}
  if (RUNTIME_TEST_TOOLS !== null) return RUNTIME_TEST_TOOLS;
  try {
    const stored = window.localStorage?.getItem(TEST_TOOLS_STORAGE_KEY);
    if (stored === "true") {RUNTIME_TEST_TOOLS = true; return true;}
    if (stored === "false") {RUNTIME_TEST_TOOLS = false; return false;}
  } catch {}
  const baseUrl = (import.meta as any)?.env?.BASE_URL || "/";
  const initial = typeof baseUrl === "string" && baseUrl.startsWith("/dev") && typeof __GE_TEST_TOOLS__ !== "undefined" && __GE_TEST_TOOLS__ === true;
  RUNTIME_TEST_TOOLS = initial;
  return initial;
}
export function setRuntimeTestToolsEnabled(on: boolean): boolean {
  if (typeof window === "undefined") return false;
  const next = !!on;
  RUNTIME_TEST_TOOLS = next;
  try {window.localStorage?.setItem(TEST_TOOLS_STORAGE_KEY, next ? "true" : "false");} catch {}
  return next;
}
const AD_HEIST_SLOT_MAX_PER_DAY = 3;
const H = 3600;
export interface CrewMember {
  id: string;
  name: string;
  arch: string;
  stats: Record<string, number>;
  base_stats?: Record<string, number>;
  strength: string;
  flaw: string;
  front_trait: string;
  traits?: string[];
  unlocked_traits?: string[];
  perks?: string[];
  morale: number;
  xp: number;
  lvl: number;
  assign: string | null;
  look: any;
  loadout: Record<string, string>;
  origin?: string;
  bio?: string;
  temperament?: string;
  specialty_biz?: string;
  trait_reason?: string;
  merc?: boolean;
  merc_until?: number;
  price?: number;
  clean_price?: number;
  elite?: boolean;
  daily_rate?: number;
  pay_tier?: "cut" | "standard" | "generous";
  last_pay_raise_day?: string;
  last_wage_day?: string | number;
  bonus_cd_until?: number;
  need?: number;
  inspiration?: number;
  idle_since?: number;
  active_request?: CrewRequest | null;
  request_cd_until?: number;
  spark_cd_until?: number;
  status?: "active" | "kidnapped";
  hp?: number;
  max_hp?: number;
  injured_until?: number;
  injury?: { sev: number; need: number; done: number; at: number; src?: string } | null;
  initial_gear?: Array<{ uid: string; id: string; slot: string; source: string; lvl?: number }>;
  recruit_tier?: number;
  tier_name?: string;
  hire_cost?: number;
  stats_locked?: boolean;
  origin_listing?: any;
  listing_id?: string;
  original_crew_id?: string;
  owner_id?: string;
  owner_name?: string;
  rent_price?: number;
  rent_hours?: number;
}
export interface CrewRequest {
  id: string;
  kind: "heist" | "assignment";
  title: string;
  quote: string;
  created_at: number;
  expires_at: number;
  heist_id?: string;
  heist_name?: string;
  heist_reward?: number;
  suggested_role?: string;
  bonus_odds_pct?: number;
  station_type?: "defense" | "front" | "hustle" | "facility";
  target_id?: string | number;
  target_label?: string;
  perk_note?: string;
}
export interface CrewCrisis {
  id: string;
  type: "leave_demand" | "conflict";
  title: string;
  crew_id: string;
  crew_name: string;
  crew_arch: string;
  crew_look?: any;
  rival_crew_id?: string;
  rival_crew_name?: string;
  reason: string;
  quote: string;
  compensation_clean: number;
  compensation_dirty: number;
  morale: number;
  created_at: number;
}
export interface RaidAlert {
  id: string;
  rivalId?: string;
  attackerName: string;
  rivalBoss?: string;
  loot: number;
  wonLoot?: number;
  vaultProtected: number;
  attackPower?: number;
  defensePower?: number;
  timestamp: number;
  won: boolean;
  seen: boolean;
  kind?: "pvp" | "npc";
  tierBucket?: RivalRaidTierBucket;
  generalRank?: string;
}
export interface Player {
  user_id: string;
  name: string;
  district: string;
  created: number;
  last_seen: number;
  version: number;
  island_seed?: number;
  island_layout?: string;
  mastery?: { claimed: Record<string, boolean>; active_title: string };
  active_title?: string;
  stats?: { heists_completed?: number; heists?: number; [key: string]: any };
  minigames_score?: number;
  total_earned?: string | number;
  last_raid_alert?: RaidAlert | null;
  global_city_event?: ActiveGlobalCityEvent | null;
  global_city_event_next_check?: number;
  age_confirmed: boolean;
  is_bot: boolean;
  dirty: string;
  clean: string;
  lifetime: string;
  dirty_story_earned?: number;
  clean_story_earned?: number;
  farm_harvest_count?: number;
  farm_harvested_by?: Record<string, number>;
  mining_claim_count?: number;
  mining_claimed_by?: Record<string, number>;
  methlab_claim_count?: number;
  methlab_claimed_by?: Record<string, number>;
  smuggled_units_total?: number;
  smuggled_by_item?: Record<string, number>;
  rival_raids_by?: Record<string, number>;
  xp: number;
  level: number;
  heat: number;
  heat_ts: number;
  arrested_until: number;
  lie_low_until: number;
  shield_until: number;
  newbie_until: number;
  hustles: Record<string, { ts: number; bank?: number; last?: number; paused?: boolean }>;
  fronts: Record<string, number>;
  batches: Array<{id: string; front: string; dirty: number; clean: number; amount?: number; out?: number; start?: number; end: number;}>;
  build_slots: number;
  crew: CrewMember[];
  converted_crew_ids?: string[];
  market_listings?: Array<{ id: string; crew: CrewMember; price: number; hours: number; owner_name?: string; owner_id?: string; ownerId?: string; ownerName?: string; createdAt?: number }>;
  market_next_refresh?: number;
  robberies?: Array<{id: string; target: string; crew_ids: string[]; start: number; end: number; reward: number; heat: number; status: "active" | "completed";}>;
  trafficking?: Array<{id: string; route_id: string; strain: string; amount: number; crew_id: string; start: number; end: number; payout: number; heat: number; status: "active" | "completed";}>;
  girlfriend?: {
    active_id: string | null;
    companions: Record<string, { status: "courting" | "dating"; impress_score: number; happiness: number; last_date: number; last_gift: number }>;
  };
  heists: Array<{
    id: string;
    tpl: string;
    sel: Record<string, string>;
    start?: number;
    end: number;
    pct: number;
    reward: number;
    heat: number;
    approach: string;
    prep?: string[];
    events?: Array<{
      uid: string;
      event_id: string;
      trigger_at: number;
      expires_at: number;
      resolved: boolean;
      choice?: string;
      outcome?: string;
      chance_delta?: number;
      heat_delta?: number;
      penalty_applied?: boolean;
      ambush_in_progress?: boolean;
    }>;
  }>;
  upgrades: Record<string, number>;
  inv: Record<string, number>;
  cosmetics: string[];
  equipped: { drip: string | null; car: string | null; decor: string | null };
  raid: {rival: string; start: number; resolve_at: number; attack: number; fortify: number; taunt: string; generalId?: string; generalRank?: string; rankNumber?: number; badgeCode?: string; tierBucket?: RivalRaidTierBucket;} | null;
  raid_log: Array<{t: number; rival: string; defence: number; attack: number; won: boolean; amount: string; pct?: number; drop?: string | null;}>;
  smuggler_shipments: Array<{
    id: string;
    items: Array<{ type: 'farm'|'weapon'|'luxury', id: string, uid?: string, qty: number }>;
    start: number;
    end: number;
    payout: number;
    status: 'active' | 'completed';
  }>;
  luxury: Record<string, number>;
  grudges: Record<string, number>;
  rival_relations?: Record<string, number>;
  rival_truces?: Record<string, number>;
  rival_op_cd?: Record<string, number>;
  compound_visit_cd?: Record<string, number>;
  compound_visit_last?: number;
  rival_launder_caps?: Record<string, number>;
  rival_launder_day?: { day: string; active_syndicates: string[]; used: Record<string, boolean> };
  rival_cd: Record<string, number>;
  rival_hits_used?: Record<string, number>;
  rival_tier_defeats?: Record<string, { low: number; mid: number; high: number }>;
  store: { slot: number; offset: number; bought: string[]; agency?: CrewMember[] };
  ads: { day: string; double: boolean; restock: boolean };
  daily: {day: string; contracts: Array<{idx: number; type: string; label: string; target: number; progress: number; claimed: boolean; reward_clean: number; reward_pass: number;}>; login_claimed: boolean;};
  streak: { count: number; last_day: string; grace_used: boolean };
  prestige: { count: number; respect: number; perks?: Record<string, number> };
  world_encounter_cd?: Record<string, number>;
  counter_raid_windows?: Record<string, number>;
  pass: { season: string; xp: number; premium: boolean; free: number[]; prem: number[] };
  season: { id: string; points: number };
  lawyer_week: { week: string; count: number };
  tap_ts: number;
  pvp_cd: number;
  pvp_stats?: { wins: number; losses: number };
  ledger_done: string[];
  offline_bonus: { amount: string; until: number; away: number } | null;
  flags: number;
  log: Array<{ t: number; msg: string; kind: "info" | "good" | "bad" }>;
  nw_score: number;
  power: number;
  avatar: any;
  loadout: Record<string, string>;
  gear: Array<{ uid: string; id: string; source: string; lvl?: number; tier2?: string | null }>;
  reward_cosmetics: string[];
  farm: {
    plots: Array<{ idx: number; strain: string | null; planted: number; end: number; yield: number; start?: number }>;
    stash: Record<string, number>;
    up: Record<string, number>;
    heat?: number;
    heat_reset_at?: number;
  };
  workshop: {
    benches: Array<{ weaponId: string | null; productId?: string | null; start: number; end: number; yield: number }>;
    stash: Record<string, number>;
    up: Record<string, number>;
    heat?: number;
    heat_reset_at?: number;
  };
  methlab?: {
    benches: Array<{ productId: string | null; start: number; end: number; yield: number }>;
    stash: Record<string, number>;
    up: Record<string, number>;
    heat?: number;
    heat_reset_at?: number;
  };
  mining?: {
    rigs: Array<{ mineralId: string | null; start: number; end: number; yield: number }>;
    stash: Record<string, number>;
    up: Record<string, number>;
    heat?: number;
    heat_reset_at?: number;
  };
  music_studio: {
    booths: Array<{ trackId: string | null; start: number; end: number; cooldownUntil?: number }>;
    up: Record<string, number>;
  };
  facility_sites?: {
    farm?: Record<string, {
      plots: Array<{ idx?: number; strain: string | null; start?: number; planted?: number; end: number; yield: number }>;
      stash: Record<string, number>;
      up: Record<string, number>;
      heat?: number;
      heat_reset_at?: number;
    }>;
    methlab?: Record<string, {
      benches: Array<{ productId: string | null; start: number; end: number; yield: number }>;
      stash: Record<string, number>;
      up: Record<string, number>;
      heat?: number;
      heat_reset_at?: number;
    }>;
    mining?: Record<string, {
      rigs: Array<{ mineralId: string | null; start: number; end: number; yield: number }>;
      stash: Record<string, number>;
      up: Record<string, number>;
      heat?: number;
      heat_reset_at?: number;
    }>;
    music_studio?: Record<string, {
      booths: Array<{ trackId: string | null; start: number; end: number; cooldownUntil?: number }>;
      up: Record<string, number>;
    }>;
    workshop?: Record<string, {
      benches: Array<{ weaponId: string | null; productId?: string | null; start: number; end: number; yield: number }>;
      stash: Record<string, number>;
      up: Record<string, number>;
      heat?: number;
      heat_reset_at?: number;
    }>;
  };
  side_businesses?: Record<string, Record<string, any>>;
  side_biz_migrated?: Record<string, number>;
  world_atmo?: { hour: number; weather: string; updated_at?: number };
  heist_prep?: HeistPrepState;
  last_heist_day: string;
  facilities: Record<string, number>;
  facility_condition?: Record<string, number>;
  facility_assign?: Record<string, string[]>;
  last_battle?: BattleReport | null;
  last_facility_decay?: number;
  installed_facilities?: Array<{ slotIdx: number; facilityId: string }>;
  facility_builds?: Array<{ fid: string; start: number; end: number; crew_id: string; slotIdx?: number }>;
  last_crew_duty_xp?: number;
  hustle_condition?: Record<string, number>;
  front_condition?: Record<string, number>;
  apartments?: Record<string, { owned: boolean; boughtAt: number; lastMaintAt?: number }>;
  apartment_condition?: Record<string, number>;
  apartment_assign?: Record<string, string | null>;
  last_biz_wear?: number;
  cooldowns?: {
    launder_until: number;
    heist_until: number;
    front: Record<string, number>;
    heist_by?: Record<string, number>;
    heist_set_at?: Record<string, number>;
    robbery_by?: Record<string, number>;
    robbery_until?: number;
    gf_date_by?: Record<string, number>;
    gf_court_by?: Record<string, number>;
    smuggling_by?: Record<string, number>;
    blackmail_until?: number;
    blackmail_day?: string;
    methlab_until?: number;
    mining_until?: number;
    workshop_until?: number;
    farm_until?: number;
    commodity_until?: number;
  };
  player_plots?: PlayerPlot[];
  player_front_plots?: Array<{ plotID: number; locationName?: string; frontID: string | null }>;
  boss_perks: Record<string, number>;
  boss_stats?: { brains: number; wheels: number; muscle: number; stealth: number };
  crew_crisis?: CrewCrisis | null;
  crew_crisis_cooldown?: number;
  skill_points: number;
  front_assign: Record<string, string>;
  hustle_assign?: Record<string, string>;
  hustle_managers?: Record<string, string[]>;
  plot_hustle_managers?: Record<number, string[]>;
  heist_daily_runs?: { day: string; counts: Record<string, number> };
  active_consumable_buffs?: Array<{id: string; name: string; category: string; stat_label: string; started_at: number; expires_at: number; buff: any;}>;
  cash_statement?: Array<CashTransaction>;
  cash_daily?: Record<string, Record<string, { din: number; dout: number; cin: number; cout: number }>>;
  heat_log?: Array<HeatAuditEntry>;
  last_lie_low_day?: string;
  bribe_day?: { day: string; count: number };
  archrival_event?: any;
  first_business_claimed?: boolean;
  rival_ev?: { last: number };
  rival_event_log?: RivalEventLogEntry[];
  away_summary?: { from: number; to: number; ids: string[] } | null;
  betting?: {
    history: Array<{
      bet_id: string;
      created_at: number;
      stake_currency: "clean" | "dirty";
      stake_amount: number;
      multiplier: number;
      win_probability: number;
      take_rate: number;
      outcome: "WIN" | "LOSS";
      gross_payout: number;
      take_amount: number;
      net_clean_payout: number;
      stake_forfeited: number;
    }>;
    stats: {
      total_bets: number;
      total_won: number;
      total_lost: number;
      total_staked_clean: number;
      total_staked_dirty: number;
      total_clean_paid_out: number;
      total_fees_collected: number;
      current_streak: number;
      best_win: number;
    };
    operator: {level: number; reputation: number; max_stake: number;};
  };
  hustle_daily?: Record<string, { day: string; amount: number }>;
  heist_day?: { day: string; count: number; ad_extra: number };
  rentals?: Array<{id: string; crew_id: string; crew_name: string; arch: string; lvl: number; price: number; hours: number; start: number; end: number; status: "open" | "rented"; paid?: boolean;}>;
  assassin_hits?: Record<string, {contract_type: string; power_cut: number; until: number;}>;
  consumable_cooldowns?: Record<string, number>;
  blackmail?: Record<string, number>;
  last_wage_day?: string | number;
  last_crew_need_tick?: number;
  area_don?: {
    id: string;
    name: string;
    archetypeId: string;
    tacticId: string;
    archetypeName?: string;
    tacticName?: string;
    archetypeDesc?: string;
    tacticDesc?: string;
    power: number;
    defense?: number;
    hp: number;
    maxHp: number;
    bounty: number;
    rewardType?: "dirty" | "clean";
    next_attack_at?: number;
    defeatedCount: number;
    spawnedAt: number;
    log?: string[];
  } | null;
  area_don_cooldown_until?: number;
  area_don_defeated_count?: number;
  big_man_perks?: string[];
  trotro_last_payout?: number;
  commodities_held?: Record<string, number>;
  turf_control?: Record<string, number>;
  last_turf_decay?: number;
  achievements_claimed?: string[];
  achievement_badges?: AchievementBadge[];
  season_milestones_claimed?: string[];
  ranked_wins?: number;
  ranked_losses?: number;
  ranked_clash_cd?: number;
  worldSim?: WorldSimState;
  converted_crew_salaries?: Record< string, {id: string; name: string; salary: number; daily_rate?: number; pay_tier?: string; destination?: string;} >;
  bank_loan?: BankLoanState | null;
  bank_loan_cooldown_until?: number;
  pacified_turfs?: Record<string, number>;
  turfs_captured_count?: number;
}
export interface BankLoanState {
  principal: number;
  remainingBalance: number;
  termDays: number;
  daysRemaining: number;
  dailyPayment: number;
  createdAt: number;
  lastBilledAt?: number;
  nextDueAt?: number;
  consecutiveMissed: number;
  totalPenaltyFees?: number;
  liquidated?: boolean;
  liquidatedAt?: number;
}
export interface CashTransaction {
  id: string;
  t: number;
  type: "inflow" | "outflow";
  currency: "clean" | "dirty";
  amount: number;
  category: string;
  description: string;
  balance_dirty?: string;
  balance_clean?: string;
}
export interface HeatAuditEntry {
  id: string;
  t: number;
  delta: number;
  before: number;
  after: number;
  category: string;
  charge: string;
  action?: string;
}
export const dayKey = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);
export const LEDGER_DAYS = 30;
export const LEDGER_CATEGORY_ALIASES: Record<string, string> = {"Side Hustle": "Street Hustles", "Street Hustle": "Street Hustles", "Plots & Hustles": "Street Hustles", Plots: "Land", "Plot Income": "Street Hustles",};
const ledgerCat = (c: string) => LEDGER_CATEGORY_ALIASES[c] || c;
const LEDGER_STACK: { dirty: bigint; clean: bigint }[] = [];
const HEAT_STACK: { logged: number }[] = [];
const HEAT_LOG_MAX = 250;
export function recordHeatAudit(
  p: Player,
  now: number,
  delta: number,
  category: string,
  charge: string,
  beforeHeat: number,
  afterHeat: number,
  action?: string
) {
  if (!Array.isArray(p.heat_log)) p.heat_log = [];
  const before = round2(Math.max(0, Math.min(100, Number(beforeHeat) || 0)));
  const after = round2(Math.max(0, Math.min(100, Number(afterHeat) || 0)));
  const d = round2(Number.isFinite(delta) ? delta : after - before);
  const isArrest = category === "Arrest";
  if (!isArrest && Math.abs(d) < 0.05) return;
  HEAT_STACK.forEach((fr) => { fr.logged = round2(fr.logged + d); });
  if (category === "Cooling" && d < 0 && p.heat_log.length > 0) {
    const top = p.heat_log[0];
    if (top.category === "Cooling" && top.charge === charge && dayKey(top.t) === dayKey(now)) {
      top.after = after;
      top.delta = round2(after - top.before);
      top.t = now;
      return;
    }
  }
  const entry: HeatAuditEntry = {
    id: `heat_${Math.floor(now * 1000)}_${Math.random().toString(36).slice(2, 6)}`,
    t: now,
    delta: d,
    before,
    after,
    category,
    charge,
    ...(action ? { action } : {}),
  };
  if (!isArrest && d > 0 && p.heat_log.length > 0 && p.heat_log[0].category === "Arrest" && Math.abs(p.heat_log[0].t - now) < 1) {
    p.heat_log.splice(1, 0, entry);
  } else {
    p.heat_log.unshift(entry);
  }
  const cutoff = now - LEDGER_DAYS * 86400;
  p.heat_log = p.heat_log.filter((x) => x.t >= cutoff).slice(0, HEAT_LOG_MAX);
}
export function describeHeatAction(p: Player, type: string, payload: any = {}): { category: string; charge: string } {
  const t = type || "";
  if (t === "test_tool") return { category: "TEST", charge: `Test: ${String(payload?.op || "heat").replace(/_/g, " ")}` };
  if (t === "heist_claim") {
    const h = (p.heists || []).find((x: any) => x.id === payload?.id);
    const tpl = h ? HEIST_MAP[h.tpl] : payload?.tpl ? HEIST_MAP[payload.tpl] : null;
    return { category: "Heists", charge: tpl?.name || "Heist Job" };
  }
  if (t === "resolve_heist_ambush") return { category: "Heists", charge: "Heist Ambush" };
  if (t === "robbery_claim") {
    const r = (p.robberies || []).find((x: any) => x.id === payload?.id);
    const tpl = r ? ROBBERY_MAP[r.target] : null;
    return { category: "Robbery", charge: tpl?.name || "Armed Robbery" };
  }
  if (t === "trafficking_claim") return { category: "Smuggling", charge: "Trafficking Run" };
  if (t === "smuggle_all_stash") return { category: "Smuggling", charge: "Bulk Smuggle" };
  if (t === "launder") return { category: "Laundering", charge: "Front Wash" };
  if (t === "street_launder") return { category: "Laundering", charge: "Street Launder" };
  if (t === "offshore_wash") return { category: "Laundering", charge: "Offshore Wash" };
  if (t === "bribe") return { category: "Police", charge: "Precinct Bribe" };
  if (t === "lie_low") return { category: "Police", charge: "Lie Low" };
  if (t === "post_bail") {
    const m = payload?.method;
    return { category: "Police", charge: m === "lawyer" ? "Lawyer Bail" : m === "dirty" ? "Dirty Bail" : "Clean Bail" };
  }
  if (t === "use_item") {
    const map: Record<string, string> = {
      burner: "Burner Phone",
      envelope: "Brown Envelope",
      receipt: "Tax Receipt",
      donation: "Chief Donation",
      lawyer: "Retained Lawyer",
    };
    return { category: "Police", charge: map[String(payload?.item || "")] || "Cooling Item" };
  }
  if (t === "chips_redeem") return { category: "Police", charge: "Heat Wipe" };
  if (t === "buy_street_vendor") return { category: "Street", charge: "Vendor Cool" };
  if (t === "tap") return { category: "Street", charge: "Street Hustle" };
  if (t === "collect") return { category: "Street", charge: "Hustle Collect" };
  if (t === "car_chase_reward") return { category: "Police", charge: "Car Chase" };
  if (t === "blackmail_extort") return { category: "Extortion", charge: "Blackmail" };
  if (t === "hit_rival") return { category: "Rivals", charge: "Rival Hit" };
  if (t === "defend_turf_threat") return { category: "Turf", charge: "Turf Defense" };
  if (t === "turf_war_action") return { category: "Turf", charge: "Turf Clash" };
  if (t === "attack_area_don") return { category: "Rivals", charge: "Area Don Raid" };
  if (t === "resolve_archrival_event") return { category: "Rivals", charge: "Rival Crisis" };
  if (t === "farm_harvest" || t === "farm_sell") return { category: "Facility", charge: t === "farm_sell" ? "Farm Sale" : "Farm Harvest" };
  if (t === "methlab_claim" || t === "methlab_sell") return { category: "Facility", charge: t === "methlab_sell" ? "Lab Sale" : "Meth Cook" };
  if (t === "mining_claim" || t === "mining_sell") return { category: "Facility", charge: t === "mining_sell" ? "Mine Sale" : "Illegal Mining" };
  if (t === "workshop_claim" || t === "workshop_sell") return { category: "Facility", charge: t === "workshop_sell" ? "Arms Sale" : "Arms Forge" };
  if (t === "bank_loan_pay" || t === "bank_loan_payoff" || t === "bank_loan_miss") {
    return { category: "Finance", charge: t === "bank_loan_miss" ? "Loan Default" : "Dirty Loan Pay" };
  }
  if (t === "pedestrian_intel") return { category: "Street", charge: "Street Intel" };
  if (t === "worldsim_counter_plot") return { category: "Rivals", charge: "Counter Plot" };
  if (t === "prestige" || t === "retire_rebuild") return { category: "Police", charge: "Fresh Identity" };
  return { category: actionLedgerCategory(t), charge: t.replace(/_/g, " ") };
}
export function passTierSpReward(tier: number, isPrem: boolean): number {
  const isMilestone = tier % 5 === 0;
  if (isPrem) return isMilestone ? 4 : 2;
  return isMilestone ? 2 : 1;
}
function heatFrame<T>(p: Player, now: number, category: string, charge: string, fn: () => T, action?: string): T {
  const h0 = round2(Math.max(0, Math.min(100, Number(p.heat || 0))));
  const fr = { logged: 0 };
  HEAT_STACK.push(fr);
  try { return fn(); } finally {
    HEAT_STACK.pop();
    const h1 = round2(Math.max(0, Math.min(100, Number(p.heat || 0))));
    const rem = round2((h1 - h0) - fr.logged);
    if (Math.abs(rem) >= 0.05) {
      const targetAfter = round2(Math.max(0, Math.min(100, h0 + rem)));
      recordHeatAudit(p, now, rem, category, charge, h0, targetAfter, action);
    }
  }
}
export function addCash(p: Player, currency: "clean" | "dirty", delta: number | bigint) {
  const d = typeof delta === "bigint" ? delta : BigInt(Math.trunc(Number(delta) || 0));
  const cur = BigInt(safeIntStr(currency === "dirty" ? p.dirty : p.clean));
  const next = cur + d;
  const out = (next < 0n ? 0n : next).toString();
  if (currency === "dirty") p.dirty = out; else p.clean = out;
}
export function addStoryDirtyEarned(p: Player, amount: number) {
  const amt = Math.trunc(Number(amount) || 0);
  if (!Number.isFinite(amt) || amt <= 0) return;
  const raw = (p as any).dirty_story_earned;
  const base = raw !== undefined && raw !== null ? Number(raw) || 0 : Number((p as any).dirty_hustle_earned || 0);
  (p as any).dirty_story_earned = base + amt;
}
export function addStoryCleanEarned(p: Player, amount: number) {
  const amt = Math.trunc(Number(amount) || 0);
  if (!Number.isFinite(amt) || amt <= 0) return;
  const raw = (p as any).clean_story_earned;
  const base = raw !== undefined && raw !== null ? Number(raw) || 0 : Number((p as any).clean_laundered_earned || 0);
  (p as any).clean_story_earned = base + amt;
}
export function moveCash(p: Player, now: number, currency: "clean" | "dirty", delta: number, category: string, description: string) {
  addCash(p, currency, delta);
  recordCash(p, now, delta, currency, category, description);
}
export function ledgerFrame<T>(p: Player, now: number, category: string, description: string, fn: () => T): T {
  const d0 = BigInt(p.dirty || "0");
  const c0 = BigInt(p.clean || "0");
  const fr = { dirty: 0n, clean: 0n };
  if (LEDGER_STACK.length === 0) { // v2: daily opening-balance snapshot, so the 30-day statement has a true opening balance
    const L = p as any; const day = dayKey(now);
    if (!L.cash_open || typeof L.cash_open !== "object") L.cash_open = {};
    if (!L.cash_open[day]) {
      L.cash_open[day] = { d: d0.toString(), c: c0.toString() };
      const keep = dayKey(now - LEDGER_DAYS * 86400);
      Object.keys(L.cash_open).forEach((k) => { if (k < keep) delete L.cash_open[k]; });
    }
  }
  LEDGER_STACK.push(fr);
  try {return fn();} finally {
    LEDGER_STACK.pop();
    const rd = BigInt(p.dirty || "0") - d0 - fr.dirty;
    const rc = BigInt(p.clean || "0") - c0 - fr.clean;
    if (rd !== 0n) recordCash(p, now, Number(rd), "dirty", category, description);
    if (rc !== 0n) recordCash(p, now, Number(rc), "clean", category, description);
  }
}
export function actionLedgerCategory(type: string): string {
  const t = type || "";
  const R: [RegExp, string][] = [
    [/^dev_|^test_tool$/, "TEST"],
    [/bank_loan/, "Bank Loan"],
    [/claim_first|land|plot/, "Land"],
    [/launder|wash|batch/, "Laundering"],
    [/front/, "Fronts"],
    [/hustle|collect|tap/, "Street Hustles"],
    [/heist/, "Heists"],
    [/arch|rival_event|event_choice/, "Rival events"],
    [/fight|pvp|battle|attack|raid|hit|turf|rival/, "Fights & rivals"],
    [/bet|exchange|chip|casino|dice|roulette|spin/, "Betting & exchange"],
    [/med|heal|injur|patient/, "Medical"],
    [/daily|streak|contract|pass|login|reward|achiev/, "Daily rewards"],
    [/crew|hire|recruit|payroll|wage|merc|bonus/, "Crew & wages"],
    [/bribe|lie_low|burner|heat/, "Bribes & heat"],
    [/repair|overhaul|maint|service/, "Maintenance"],
    [/vault|facility|mansion|upgrade/, "Facilities & vault"],
    [/perk|skill/, "Perks"],
    [/lux|boutique/, "Boutique"],
    [/equip|gear|weapon|market|buy|sell|shop/, "Purchases & gear"],
    [/retire|prestige|kingpin|offshore|city_fund/, "Late game"],
    [/farm|seed|harvest|stash/, "Farm"],
    [/fortify|defen/, "Defence"],
  ];
  for (const [re, c] of R) if (re.test(t)) return c;
  return "Other";
}
export function recordCash(
  p: Player,
  now: number,
  amount: number,
  currency: "clean" | "dirty",
  category: string,
  description: string
) {
  if (!p.cash_statement) p.cash_statement = [];
  amount = Math.trunc(Number(amount) || 0);
  if (amount === 0) return;
  category = ledgerCat(category);
  LEDGER_STACK.forEach((fr) => { fr[currency] += BigInt(amount); });
  const today = dayKey(now);
  if (!p.cash_daily) p.cash_daily = {};
  const day = (p.cash_daily[today] = p.cash_daily[today] || {});
  const agg = (day[category] = day[category] || { din: 0, dout: 0, cin: 0, cout: 0 });
  if (currency === "dirty") { if (amount > 0) agg.din += amount; else agg.dout += -amount; } else { if (amount > 0) agg.cin += amount; else agg.cout += -amount; }
  const dayCut = dayKey(now - LEDGER_DAYS * 86400);
  Object.keys(p.cash_daily).forEach((k) => { if (k < dayCut) delete p.cash_daily![k]; });
  const isHustle = category === "Street Hustles" && amount > 0;
  if (isHustle) {
    const existing = p.cash_statement.find((tx) => tx.category === "Street Hustles" && tx.type === "inflow" && tx.currency === currency && dayKey(tx.t) === today);
    if (existing) {
      existing.amount += amount;
      existing.t = now;
      existing.description = `Street hustle income, bundled for ${today}`;
      existing.balance_dirty = p.dirty;
      existing.balance_clean = p.clean;
      return;
    }
  }
  const isFront = category === "Fronts" && amount > 0;
  if (isFront) {
    const existing = p.cash_statement.find((tx) => tx.category === "Fronts" && tx.type === "inflow" && tx.currency === currency && dayKey(tx.t) === today);
    if (existing) {
      existing.amount += amount;
      existing.t = now;
      existing.description = `Front business income, bundled for ${today}`;
      existing.balance_dirty = p.dirty;
      existing.balance_clean = p.clean;
      return;
    }
  }
  const entry: CashTransaction = {
    id: `txn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    t: now,
    type: amount > 0 ? "inflow" : "outflow",
    currency,
    amount: Math.abs(amount),
    category,
    description: isHustle ? `Street hustle income, bundled for ${today}` : description,
    balance_dirty: p.dirty,
    balance_clean: p.clean,
  };
  p.cash_statement.unshift(entry);
  const cutoff = now - LEDGER_DAYS * 86400;
  p.cash_statement = p.cash_statement.filter((tx) => tx.t >= cutoff).slice(0, 1500);
}
export const LEDGER_OTHER = "Other (unaccounted)";
export function ledgerSummary(p: Player, now: number) {
  const cut = dayKey(now - (LEDGER_DAYS - 1) * 86400);
  const snaps: Record<string, { d: string; c: string }> = (p as any).cash_open || {};
  const snapDays = Object.keys(snaps).filter((k) => k >= cut).sort();
  const openDay = snapDays[0] || cut;
  const openingDirty = snapDays[0] ? BigInt(snaps[openDay].d || "0") : BigInt((p as any).starting_dirty || "0");
  const openingClean = snapDays[0] ? BigInt(snaps[openDay].c || "0") : BigInt((p as any).starting_clean || "0");
  const cats: Record<string, { din: number; dout: number; cin: number; cout: number }> = {};
  Object.entries(p.cash_daily || {}).forEach(([day, byCat]) => {
    if (day < openDay) return;
    Object.entries(byCat).forEach(([c, v]) => {
      const a = (cats[c] = cats[c] || { din: 0, dout: 0, cin: 0, cout: 0 });
      a.din += v.din; a.dout += v.dout; a.cin += v.cin; a.cout += v.cout;
    });
  });
  let net_dirty = Object.values(cats).reduce((s, v) => s + (v.din - v.dout), 0);
  let net_clean = Object.values(cats).reduce((s, v) => s + (v.cin - v.cout), 0);
  const driftDirty = Number(BigInt(p.dirty || "0") - (openingDirty + BigInt(Math.trunc(net_dirty))));
  const driftClean = Number(BigInt(p.clean || "0") - (openingClean + BigInt(Math.trunc(net_clean))));
  if (driftDirty || driftClean) {
    const o = (cats[LEDGER_OTHER] = cats[LEDGER_OTHER] || { din: 0, dout: 0, cin: 0, cout: 0 });
    if (driftDirty > 0) o.din += driftDirty; else o.dout += -driftDirty;
    if (driftClean > 0) o.cin += driftClean; else o.cout += -driftClean;
    net_dirty += driftDirty; net_clean += driftClean;
  }
  const rows = Object.entries(cats).map(([category, v]) => ({ category, ...v, net_dirty: v.din - v.dout, net_clean: v.cin - v.cout })).sort((a, b) => Math.abs(b.net_dirty) + Math.abs(b.net_clean) - (Math.abs(a.net_dirty) + Math.abs(a.net_clean)));
  return {
    days: LEDGER_DAYS,
    rows,
    net_dirty,
    net_clean,
    dirty_now: p.dirty,
    clean_now: p.clean,
    opening_dirty: openingDirty.toString(),
    opening_clean: openingClean.toString(),
    unaccounted_dirty: driftDirty,
    unaccounted_clean: driftClean,
  };
}
export const uid = () =>
  (typeof window !== "undefined" && window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`).replace(/[^a-z0-9]/gi, "").slice(0, 10);
const weekKey = (t: number) => {
  const d = new Date(t * 1000);
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
};
const seasonKey = (t: number) => new Date(t * 1000).toISOString().slice(0, 7);
export function randomLook(seedStr?: string) {
  const hash = (seedStr || uid()).split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const pick = (arr: any[], offset = 0) => arr[(hash + offset) % arr.length];
  const gender = pick(AVATAR_OPTIONS.gender, 1);
  return {
    gender,
    skin: pick(AVATAR_OPTIONS.skin, 2),
    hair: pick(AVATAR_OPTIONS.hair, 3),
    hair_color: pick(AVATAR_OPTIONS.hair_color, 4),
    build: pick(AVATAR_OPTIONS.build, 5),
    height: pick(AVATAR_OPTIONS.height, 6),
    face: pick(AVATAR_OPTIONS.face, 7),
    nose: pick(AVATAR_OPTIONS.nose, 8),
    brows: pick(AVATAR_OPTIONS.brows, 9),
    ears: pick(AVATAR_OPTIONS.ears, 10),
    marks: pick(AVATAR_OPTIONS.marks, 11),
    glasses: pick(AVATAR_OPTIONS.glasses, 12),
    beard: gender === "female" ? "none" : pick(AVATAR_OPTIONS.beard, 13),
  };
}
export function spawnAreaDon(defeatedCount = 0) {
  const name = AREA_DON_NAMES[defeatedCount % AREA_DON_NAMES.length] || `Don of Zone ${defeatedCount + 1}`;
  const archIndex = Math.floor(Math.random() * AREA_DON_ARCHETYPES.length);
  const tacticIndex = Math.floor(Math.random() * AREA_DON_TACTICS.length);
  const archetype = AREA_DON_ARCHETYPES[archIndex];
  const tactic = AREA_DON_TACTICS[tacticIndex];
  const baseHp = 4500 + defeatedCount * 2500;
  const defense = 120 + defeatedCount * 50;
  const power = 250 + defeatedCount * 120;
  const bounty = Math.min(20000, 10000 + defeatedCount * 2500);
  return {
    id: `area_don_${Date.now()}_${defeatedCount}`,
    name,
    archetypeId: archetype.id,
    tacticId: tactic.id,
    archetypeName: archetype.name,
    tacticName: tactic.name,
    archetypeDesc: archetype.desc,
    tacticDesc: tactic.desc,
    power,
    defense,
    hp: baseHp,
    maxHp: baseHp,
    bounty,
    rewardType: "dirty" as "dirty" | "clean",
    next_attack_at: 0,
    defeatedCount,
    spawnedAt: Math.floor(Date.now() / 1000),
    log: [`${name} seized street dominance as ${archetype.name} utilizing ${tactic.name}!`],
  };
}
export function calcCrewDailyRate(c: {
  lvl: number;
  stats?: Record<string, number>;
  base_stats?: Record<string, number>;
  xp?: number;
  front_trait?: string;
  strength?: string;
  arch?: string;
  traits?: string[];
  daily_rate?: number;
  stats_locked?: boolean;
}): number {
  if (c.daily_rate && typeof c.daily_rate === "number" && c.daily_rate > 0) {return c.daily_rate;}
  const rawBase = c.base_stats || c.stats || {};
  const bMus = Math.max(1, Number(rawBase.muscle) || 8);
  const bWhl = Math.max(1, Number(rawBase.wheels) || 8);
  const bBrn = Math.max(1, Number(rawBase.brains) || 8);
  const bStl = Math.max(1, Number(rawBase.stealth) || 8);
  const totalBase = bMus + bWhl + bBrn + bStl;
  const clampedTotal = Math.max(18, Math.min(68, totalBase));
  let rate = 120 + Math.round(((clampedTotal - 18) / 50) * 1680);
  if (c.traits && c.traits.includes("greedy_eyes")) {rate = Math.round(rate * TRAIT_FX.greedy_eyes_wage);}
  return Math.max(120, Math.min(3500, Math.round(rate)));
}
export function calcEffectiveDailyRate(c: CrewMember): number {
  const base = c.daily_rate || calcCrewDailyRate(c);
  if (c.pay_tier === "cut") return Math.max(80, Math.round(base * 0.65));
  if (c.pay_tier === "generous") return Math.round(base * 1.4);
  return base;
}
export const CREW_BASE_HP = 330;
export const CREW_MAX_HP_CAP = 350;
export const CLINIC_BASE_HP_PER_SEC = 0.35;
export const POLICE_HOLDING_CELL_IDS = ["cell_1", "cell_2", "cell_3", "cell_4", "cell_5", "cell_6", "cell_7", "cell_8", "cell_9",] as const;
export function calcCrewMaxHp(c: CrewMember | null | undefined): number {
  if (!c) return CREW_BASE_HP;
  const st = c.stats || c.base_stats || {};
  const muscle = Math.max(0, Number(st.muscle) || 0);
  const brains = Math.max(0, Number(st.brains) || 0);
  const stealth = Math.max(0, Number(st.stealth) || 0);
  const wheels = Math.max(0, Number(st.wheels) || 0);
  const weighted = muscle * 2 + brains + stealth + wheels;
  const perkHp = getCrewPerkTotals(c).hpBonus;
  const bonus = Math.min(CREW_MAX_HP_CAP - CREW_BASE_HP, Math.max(0, Math.floor(Math.max(0, weighted - 20) / 4)));
  return Math.min(CREW_MAX_HP_CAP + 60, Math.max(CREW_BASE_HP, CREW_BASE_HP + bonus + perkHp));
}
export function ensureCrewHp(c: CrewMember | null | undefined): { hp: number; max_hp: number } {
  if (!c) return { hp: CREW_BASE_HP, max_hp: CREW_BASE_HP };
  const maxHp = calcCrewMaxHp(c);
  c.max_hp = maxHp;
  if (c.hp === undefined || c.hp === null || !Number.isFinite(Number(c.hp))) {c.hp = maxHp;} else {c.hp = Math.max(0, Math.min(maxHp, Number(c.hp)));}
  return { hp: Math.round(c.hp), max_hp: maxHp };
}
export function applyCrewPostFightHp(
  p: Player,
  cid: string | null | undefined,
  remainingHp: number,
  lethalOpts?: { killedBy?: string; now?: number } & ArchrivalKillLink
): CrewMember | null {
  if (!p || !cid || cid === "boss") return null;
  const c = (p.crew || []).find((x) => x?.id === cid);
  if (!c) return null;
  const { max_hp } = ensureCrewHp(c);
  const nextHp = Number.isFinite(Number(remainingHp)) ? Math.max(0, Math.min(max_hp, Math.round(Number(remainingHp)))) : max_hp;
  c.hp = nextHp;
  if (nextHp <= 0) {applyCrewPermadeath(p, c.id, lethalOpts?.killedBy || "Combat", lethalOpts?.now ?? Date.now() / 1000, unassignEverywhere, lethalOpts); return null;}
  return c;
}
export function pickPoliceHoldingCell(p: Player, now: number, excludeCrewId?: string): string {
  const occupied = new Set<string>();
  const bossArrested = Number(p?.arrested_until || 0) > now;
  if (bossArrested) occupied.add("cell_3");
  (p?.crew || []).forEach((x) => {
    if (!x || x.id === excludeCrewId) return;
    const rec: any = (x as any).combat_recovery;
    const locked = rec?.status === "LOCKUP" && Boolean(x.injury || (x.injured_until && x.injured_until > now));
    if (locked && rec?.cellId) occupied.add(String(rec.cellId));
  });
  const preferredOrder: string[] = [...POLICE_HOLDING_CELL_IDS.filter((id) => id !== "cell_3"), "cell_3"];
  const freeCell = preferredOrder.find((id) => !occupied.has(id));
  if (freeCell) return freeCell;
  const idx = Math.max(0, (p?.crew || []).findIndex((x) => x?.id === excludeCrewId));
  return POLICE_HOLDING_CELL_IDS[idx % POLICE_HOLDING_CELL_IDS.length];
}
export function syncCrewProgression(c: CrewMember) {
  const lvl = c.lvl || 1;
  c.unlocked_traits = (c.traits || []).filter((_, idx) => {const req = idx === 0 ? 5 : idx === 1 ? 18 : 30; return lvl >= req;});
  if (!c.daily_rate) {c.daily_rate = calcCrewDailyRate(c);} else if (c.daily_rate < 80) {
    const rawBase = c.base_stats || c.stats || {};
    const totalBase = (Number(rawBase.muscle) || 0) + (Number(rawBase.wheels) || 0) + (Number(rawBase.brains) || 0) + (Number(rawBase.stealth) || 0);
    const tierDef = CREW_RECRUIT_TIERS.find((t) => t.tier === c.recruit_tier) || CREW_RECRUIT_TIERS[0];
    const expectedMin = totalBase > 0 ? totalBase * tierDef.salaryMultiplier : 120;
    if (c.daily_rate < expectedMin * 0.5) {c.daily_rate = Math.round(c.daily_rate * 10);}
  }
  ensureCrewHp(c);
}
export function generateRandomCrewLoadout(lvl = 1): {
  loadout: Record<string, string>;
  initial_gear: Array<{ uid: string; id: string; slot: string; source: string; lvl?: number }>;
} {
  const possibleSlots: Array<"melee" | "primary" | "secondary" | "hat" | "top" | "bottom" | "shoes"> = ["melee", "primary", "secondary", "hat", "top", "bottom", "shoes"];
  const numSlots = Math.floor(Math.random() * 4) + 1;
  const shuffledSlots = [...possibleSlots].sort(() => Math.random() - 0.5).slice(0, numSlots);
  const loadout: Record<string, string> = {};
  const initial_gear: Array<{ uid: string; id: string; slot: string; source: string; lvl?: number }> = [];
  shuffledSlots.forEach((slot) => {
    const matchingItems = GEAR.filter((g) => g.slot === slot && (g.unlock || 1) <= lvl + 2);
    const pool = matchingItems.length > 0 ? matchingItems : GEAR.filter((g) => g.slot === slot);
    if (pool.length > 0) {
      const picked = pool[Math.floor(Math.random() * pool.length)];
      const itemUid = uid();
      loadout[slot] = itemUid;
      initial_gear.push({uid: itemUid, id: picked.id, slot, source: "crew_recruit", lvl: 0,});
    }
  });
  return { loadout, initial_gear };
}
export function genCrew(arch?: string, level = 1, giveGear = true): CrewMember {
  const archKeys = Object.keys(ARCHETYPES);
  const pickedArch = arch || archKeys[Math.floor(Math.random() * archKeys.length)];
  const roll = Math.random();
  let rTier = CREW_RECRUIT_TIERS[0];
  let acc = 0;
  for (const t of CREW_RECRUIT_TIERS) {acc += t.probability; if (roll <= acc) {rTier = t; break;}}
  const sMin = rTier.statMin;
  const sMax = rTier.statMax;
  const stats: Record<string, number> = {
    brains: Math.floor(Math.random() * (sMax - sMin + 1)) + sMin,
    wheels: Math.floor(Math.random() * (sMax - sMin + 1)) + sMin,
    muscle: Math.floor(Math.random() * (sMax - sMin + 1)) + sMin,
    stealth: Math.floor(Math.random() * (sMax - sMin + 1)) + sMin,
  };
  const primaryStat = ARCHETYPES[pickedArch];
  stats[primaryStat] = Math.min(25, Math.floor(stats[primaryStat] * 1.25) + 1);
  const totalBase = stats.brains + stats.wheels + stats.muscle + stats.stealth;
  const hireCost = totalBase * rTier.hireMultiplier;
  const dailyRate = totalBase * rTier.salaryMultiplier;
  const strength = STRENGTHS[Math.floor(Math.random() * STRENGTHS.length)].id;
  const flaw = FLAWS[Math.floor(Math.random() * FLAWS.length)].id;
  const matchingBgs = CREW_BACKGROUNDS.filter((b) => b.arch === pickedArch);
  const bg = matchingBgs.length > 0 ? matchingBgs[Math.floor(Math.random() * matchingBgs.length)] : CREW_BACKGROUNDS[Math.floor(Math.random() * CREW_BACKGROUNDS.length)];
  const look = randomLook();
  const first = look.gender === "female" ? FEMALE_NAMES[Math.floor(Math.random() * FEMALE_NAMES.length)] : FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
  const nick = NICKNAMES[Math.floor(Math.random() * NICKNAMES.length)];
  const goodPool = CREW_TRAITS.filter((t) => t.type === "good").sort(() => Math.random() - 0.5);
  const badPool = CREW_TRAITS.filter((t) => t.type === "bad").sort(() => Math.random() - 0.5);
  const pickedTraits = [goodPool[0]?.id, badPool[0]?.id, goodPool[1]?.id].filter(Boolean);
  const unlocked_traits = pickedTraits.filter((_, idx) => {const req = idx === 0 ? 5 : idx === 1 ? 18 : 30; return level >= req;});
  const member: CrewMember = {
    id: uid(),
    name: `${first} '${nick}'`,
    arch: pickedArch,
    stats,
    base_stats: { ...stats },
    recruit_tier: rTier.tier,
    tier_name: rTier.name,
    hire_cost: hireCost,
    stats_locked: true,
    strength,
    flaw,
    front_trait: bg.trait,
    traits: pickedTraits,
    unlocked_traits,
    origin: bg.origin,
    bio: bg.bio,
    temperament: bg.temperament,
    specialty_biz: bg.specialty_biz,
    trait_reason: bg.trait_reason,
    morale: 85,
    need: 20,
    inspiration: 60,
    xp: 0,
    lvl: level,
    assign: null,
    look,
    loadout: {},
    daily_rate: dailyRate,
  };
  ensureCrewHp(member);
  if (giveGear) {
    const { loadout, initial_gear } = generateRandomCrewLoadout(level);
    member.loadout = loadout;
    member.initial_gear = initial_gear;
  }
  return member;
}
export function grantGear(p: Player, id: string, source = "shop", tier2?: string | null): { uid: string; id: string; lvl: number; tier2?: string | null } {
  const g: any = { uid: uid(), id, source, lvl: 0 };
  if (tier2) g.tier2 = tier2;
  p.gear.push(g);
  return g;
}
export function createPlayer(
  userId = "boss_offline_1",
  name = "Kofi Bullet",
  district = "dockside",
  preset: "newbie" | "mid" | "kingpin" = "newbie"
): Player {
  const now = Date.now() / 1000;
  const p: Player = {
    user_id: userId,
    name: name.slice(0, 24),
    district,
    created: now,
    last_seen: now,
    version: SAVE_VERSION,
    age_confirmed: true,
    is_bot: false,
    island_seed: Math.floor(Math.random() * 5),
    island_layout: ["crescent_bay", "serpentine_atoll", "archipelago_curve", "emerald_peninsula", "granite_cove"][Math.floor(Math.random() * 5)],
    dirty: preset === "kingpin" ? "50000000" : preset === "mid" ? "4500" : "0",
    clean: preset === "kingpin" ? "100000000" : preset === "mid" ? "50000" : "10000",
    lifetime: preset === "kingpin" ? "150000000" : preset === "mid" ? "15000" : "0",
    dirty_story_earned: 0,
    clean_story_earned: 0,
    achievements_claimed: [],
    achievement_badges: [],
    assassin_hits: {},
    xp: 0,
    level: preset === "kingpin" ? 100 : preset === "mid" ? 12 : 0,
    heat: 0,
    heat_ts: now,
    arrested_until: 0,
    lie_low_until: 0,
    shield_until: 0,
    newbie_until: now + 72 * H,
    hustles: {
      ...(preset !== "newbie" ? { okada: { ts: now } } : {}),
      ...(preset !== "newbie" ? { phones: { ts: now } } : {}),
      ...(preset !== "newbie" ? { jerseys: { ts: now } } : {}),
      ...(preset === "kingpin" ? { fuel: { ts: now }, container: { ts: now } } : {}),
    },
    fronts: {...(preset !== "newbie" ? { chopbar: preset === "kingpin" ? 8 : 4 } : {}), ...(preset !== "newbie" ? { spare: preset === "kingpin" ? 6 : 2 } : {}), ...(preset === "kingpin" ? { momo: 5, trotro: 3 } : {}),},
    batches: [],
    build_slots: preset === "kingpin" ? 2 : preset === "mid" ? 1 : 0,
    crew: [
      (() => {
        const starterDriver = genCrew("driver", 1, false);
        const t1 = CREW_RECRUIT_TIERS[0];
        const minStat = t1?.statMin ?? 3;
        const primaryWheel = Math.min(25, Math.floor(minStat * 1.25) + 1);
        const baseStats = {brains: minStat, wheels: primaryWheel, muscle: minStat, stealth: minStat,};
        const totalBase = baseStats.brains + baseStats.wheels + baseStats.muscle + baseStats.stealth;
        starterDriver.stats = { ...baseStats };
        starterDriver.base_stats = { ...baseStats };
        starterDriver.recruit_tier = 1;
        starterDriver.tier_name = t1?.name || "Corner Runner";
        (starterDriver as any).rarity = "common";
        (starterDriver as any).hired = true;
        starterDriver.lvl = 1;
        starterDriver.hire_cost = totalBase * (t1?.hireMultiplier ?? 120);
        starterDriver.daily_rate = totalBase * (t1?.salaryMultiplier ?? 95);
        starterDriver.morale = 85;
        starterDriver.need = 20;
        starterDriver.inspiration = 60;
        starterDriver.assign = null;
        return starterDriver;
      })(),
    ],
    heists: [],
    upgrades: {
      vault: preset === "kingpin" ? 6 : preset === "mid" ? 2 : 0,
      walls: preset === "kingpin" ? 8 : preset === "mid" ? 3 : 0,
      safehouse: preset === "kingpin" ? 1 : 0,
      studio: preset === "kingpin" ? 5 : preset === "mid" ? 2 : 0,
      okada: preset === "kingpin" ? 4 : preset === "mid" ? 1 : 0,
      trotro: preset === "kingpin" ? 5 : preset === "mid" ? 2 : 0,
      quarters: preset === "kingpin" ? 3 : preset === "mid" ? 1 : 0,
      cruiser: preset === "kingpin" ? 5 : preset === "mid" ? 1 : 0,
    },
    inv: preset === "newbie" ? {} : {
      burner: preset === "kingpin" ? 5 : 2,
      timeskip: preset === "kingpin" ? 8 : 3,
      lawyer: preset === "kingpin" ? 2 : 1,
      envelope: preset === "kingpin" ? 3 : 0,
      vest: preset === "kingpin" ? 4 : 0,
      cctv: preset === "kingpin" ? 2 : 0,
      spikes: preset === "kingpin" ? 3 : 0,
      dog: preset === "kingpin" ? 1 : 0,
      energy: preset === "kingpin" ? 5 : 1,
      feast: preset === "kingpin" ? 3 : 0,
      donation: preset === "kingpin" ? 2 : 0,
      radio: 0,
      goggles: 0,
      scanner: 0,
      blueprints: 0,
      lockpick: 0,
      plates: 0,
      okada_key: 0,
      receipt: 0,
    },
    cosmetics: preset === "kingpin" ? ["drip_kente", "car_benz", "decor_art"] : [],
    equipped: {drip: preset === "kingpin" ? "drip_kente" : null, car: preset === "kingpin" ? "car_benz" : null, decor: preset === "kingpin" ? "decor_art" : null,},
    raid: null,
    raid_log: [],
    smuggler_shipments: [],
    luxury: {},
    grudges: Object.fromEntries(RIVALS.map((r) => [r.id, 0])),
    rival_relations: Object.fromEntries(RIVALS.map((r) => [r.id, 50])),
    rival_launder_caps: Object.fromEntries(RIVALS.map((r) => [r.id, rollRivalLaunderCap()])),
    rival_launder_day: { day: dayKey(now), active_syndicates: pickDailyLaunderRivals(RIVALS.map((r) => r.id), 3), used: {} },
    rival_cd: {},
    rival_hits_used: {},
    rival_tier_defeats: {},
    store: { slot: 0, offset: 0, bought: [] },
    ads: { day: dayKey(now), double: false, restock: false },
    daily: {day: dayKey(now), contracts: generateDailyContracts(name, dayKey(now), preset === "kingpin" ? 25 : preset === "mid" ? 12 : 1), login_claimed: false,},
    streak: { count: preset === "kingpin" ? 14 : preset === "mid" ? 5 : 1, last_day: dayKey(now), grace_used: false },
    prestige: { count: preset === "kingpin" ? 2 : 0, respect: preset === "kingpin" ? 2 : 0 },
    pass: { season: seasonKey(now), xp: preset === "kingpin" ? 1400 : 150, premium: preset === "kingpin", free: [], prem: [] },
    season: { id: seasonKey(now), points: preset === "kingpin" ? 3500 : 400 },
    lawyer_week: { week: weekKey(now), count: 0 },
    tap_ts: now,
    pvp_cd: 0,
    ledger_done: [],
    offline_bonus: null,
    flags: 0,
    log: [{ t: now, msg: `Welcome to the streets of Accra, Boss ${name}. Empyr initialized!`, kind: "good" },],
    nw_score: 50,
    power: 0,
    avatar: { ...DEFAULT_AVATAR },
    loadout: {},
    gear: [],
    reward_cosmetics: [],
    farm: {
      plots: preset === "newbie" ? [] : [{ idx: 0, strain: null, planted: 0, end: 0, yield: 0 }],
      stash: {},
      up: { lights: preset === "kingpin" ? 2 : 0, irrigation: preset === "kingpin" ? 2 : 0, greenhouse: preset === "kingpin" ? 1 : 0 },
      heat: 0,
      heat_reset_at: 0,
    },
    last_heist_day: "",
    heist_day: { day: dayKey(now), count: 0, ad_extra: 0 },
    heist_prep: createDefaultHeistPrep(),
    facilities: {
      infirmary: preset === "kingpin" ? 3 : preset === "mid" ? 1 : 0,
      armoury: preset === "kingpin" ? 4 : preset === "mid" ? 1 : 0,
      radio_tower: preset === "kingpin" ? 2 : 0,
      barracks: preset === "kingpin" ? 3 : preset === "mid" ? 1 : 0,
      generator: preset === "kingpin" ? 2 : 0,
      vault: preset === "kingpin" ? 3 : preset === "mid" ? 1 : 0,
      walls: preset === "kingpin" ? 4 : preset === "mid" ? 1 : 0,
    },
    facility_condition: {infirmary: 100, armoury: 100, radio_tower: 100, barracks: 100, generator: 100, vault: 100, walls: 100,},
    facility_assign: {},
    last_facility_decay: now,
    boss_perks: {negotiator: preset === "kingpin" ? 3 : 0, street_king: preset === "kingpin" ? 3 : 0, iron_jaw: preset === "kingpin" ? 2 : 0, ghost: preset === "kingpin" ? 2 : 0, commander: preset === "kingpin" ? 2 : 0,},
    boss_stats: {
      brains: preset === "kingpin" ? 35 : preset === "mid" ? 18 : 6,
      wheels: preset === "kingpin" ? 35 : preset === "mid" ? 18 : 6,
      muscle: preset === "kingpin" ? 40 : preset === "mid" ? 20 : 8,
      stealth: preset === "kingpin" ? 30 : preset === "mid" ? 15 : 6,
    },
    crew_crisis: null,
    crew_crisis_cooldown: 0,
    skill_points: preset === "kingpin" ? 10 : preset === "mid" ? 5 : 0,
    front_assign: {},
    hustle_assign: {},
    hustle_managers: {},
    plot_hustle_managers: {},
    heist_daily_runs: { day: dayKey(now), counts: {} },
    active_consumable_buffs: [],
    cash_statement: [],
    heat_log: [],
    last_lie_low_day: "",
    bribe_day: { day: dayKey(now), count: 0 },
    rival_truces: {},
    rival_op_cd: {},
    compound_visit_cd: {},
    archrival_event: null,
    betting: {
      history: [],
      stats: {total_bets: 0, total_won: 0, total_lost: 0, total_staked_clean: 0, total_staked_dirty: 0, total_clean_paid_out: 0, total_fees_collected: 0, current_streak: 0, best_win: 0,},
        operator: {level: 1, reputation: 0, max_stake: BETTING_CONFIG.max_stake_base,},
      },
      workshop: {benches: preset === "newbie" ? [] : [{ weaponId: null, productId: null, start: 0, end: 0, yield: 0 }], stash: {}, up: { forge_speed: 0, bomb_yield: 0, weapon_quality: 0 }, heat: 0, heat_reset_at: 0,},
      music_studio: {booths: preset === "newbie" ? [] : [{ trackId: null, start: 0, end: 0 }], up: { acoustics: 0, mixing: 0 },},
      methlab: {benches: preset === "newbie" ? [] : [{ productId: null, start: 0, end: 0, yield: 0 }], stash: {}, up: { cook_speed: 0, chem_yield: 0, purity_bonus: 0 }, heat: 0, heat_reset_at: 0,},
      mining: {rigs: preset === "newbie" ? [] : [{ mineralId: null, start: 0, end: 0, yield: 0 }], stash: {}, up: { excavator_speed: 0, sluice_yield: 0, smelter_purity: 0 }, heat: 0, heat_reset_at: 0,},
      area_don: spawnAreaDon(0),
      big_man_perks: [],
      commodities_held: {},
      turf_control: {timber_yard: 20, copper_wharf: 15, laterite_pits: 10, lorry_park: 25, neon_zongo: 10,},
      last_turf_decay: now,
      worldSim: createInitialWorldSim(undefined, now),
    };
  if (preset !== "newbie") {
    const cutlass = grantGear(p, "w_cutlass", "reward");
    const shirt = grantGear(p, "c_flower_shirt", "reward");
    const cargo = grantGear(p, "c_cargo", "reward");
    p.loadout.melee = cutlass.uid;
    p.loadout.top = shirt.uid;
    p.loadout.bottom = cargo.uid;
  }
  if (preset === "kingpin") {
    const goldAr = grantGear(p, "w_gold_ar", "reward");
    const desertHawk = grantGear(p, "w_hawk", "reward");
    p.loadout.primary = goldAr.uid;
    p.loadout.secondary = desertHawk.uid;
  }
  p.crew.forEach((c) => {
    if (c.initial_gear && c.initial_gear.length > 0) {c.initial_gear.forEach((ig) => {if (!p.gear.some((g) => g.uid === ig.uid)) {p.gear.push({uid: ig.uid, id: ig.id, source: "crew_recruit", lvl: ig.lvl || 0,});}});}
  });
  (p as any).first_business_claimed = Object.keys(p.hustles || {}).length > 0;
  p.player_plots = INITIAL_PLAYER_PLOTS.map((x) => ({ ...x }));
  ensurePlots(p, undefined, true);
  (p.player_plots || []).forEach((pl) => {
    if (pl.building && now >= pl.building.end) {
      (pl.building.crew_ids || []).forEach((cid: string) => {const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `build:plot_${pl.plotID}`) c.assign = null;});
      if (pl.building.fid) {
        const fid = pl.building.fid;
        const f = FRONT_MAP[fid];
        pl.building = null;
        p.fronts[fid] = Math.max(1, p.fronts[fid] || 0);
        (p as any).front_income_ts = (p as any).front_income_ts || {};
        (p as any).front_income_ts[fid] = now;
        if (!p.front_condition) p.front_condition = {};
        p.front_condition[fid] = 100;
        (p.player_plots || []).forEach((other) => {if (other.plotID !== pl.plotID && other.frontID === fid) other.frontID = null;});
        pl.frontID = fid;
        pl.hustleID = null;
        pl.ts = 0;
        pl.bank = 0;
        pl.condition = 100;
        p.xp = (p.xp || 0) + 10;
        p.log.unshift({t: now, msg: `Construction complete! ${f?.name || fid} is operational on Land plot ${pl.plotID + 1}.`, kind: "good",});
      } else if (pl.building.hid) {
        const hid = pl.building.hid;
        const h = HUSTLE_MAP[hid];
        pl.hustleID = hid;
        pl.building = null;
        pl.ts = now;
        pl.bank = 0;
        pl.condition = 100;
        p.hustles[hid] = { ts: now, bank: 0 };
        if (!p.hustle_condition) p.hustle_condition = {};
        p.hustle_condition[hid] = 100;
        p.xp = (p.xp || 0) + 10;
        p.log.unshift({t: now, msg: `Construction complete! ${h?.name || hid} is operational on Land plot ${pl.plotID + 1}.`, kind: "good",});
      }
    }
  });
  p.power = calcPower(p);
  (p as any).starting_dirty = p.dirty;
  (p as any).starting_clean = p.clean;
  return p;
}
export function generateDailyContracts(
  userId: string,
  day: string,
  level: number,
  seedSalt = 0,
  playerState?: Partial<Player> | null
) {
  const unlockedPlotsCount = Array.isArray(playerState?.player_plots) ? playerState!.player_plots.filter((pl) => pl?.isUnlocked).length : 0;
  const allowLaunder = playerState ? Object.keys(playerState.fronts || {}).length > 0 || Number((playerState as any).wash_batches_done || 0) > 0 : level >= 4;
  const allowHeist = playerState ? unlockedPlotsCount >= 3 || Number((playerState as any).heists_completed || 0) > 0 : level >= 4;
  const allowHit = playerState ? unlockedPlotsCount >= 6 || Number((playerState as any).hits_count || 0) > 0 || level >= 5 : level >= 5;
  const eligiblePool = CONTRACT_TYPES.filter((c) => {
    if (c.type === "launder") return allowLaunder;
    if (c.type === "heist") return allowHeist;
    if (c.type === "hit") return allowHit;
    return true;
  });
  const pool = eligiblePool.length >= 3 ? eligiblePool : CONTRACT_TYPES.slice(0, 3);
  const seedStr = seedSalt ? `${userId}:${day}:${seedSalt}` : `${userId}${day}`;
  const hash = seedStr.split("").reduce((acc, c, idx) => acc + c.charCodeAt(0) * (idx + 1), 0);
  const shuffled = [...pool].sort((a, b) => ((hash + a.type.charCodeAt(0) * 17 + a.type.length * 11) % 97) - ((hash + b.type.charCodeAt(0) * 17 + b.type.length * 11) % 97));
  const picks = shuffled.slice(0, 3);
  const targets: Record<string, number> = {collect: Math.max(15, 25 * level), launder: 2, heist: 1, tap: 30, hit: 1, upgrade: 1,};
  const list = picks.map((c, i) => {
    const t = targets[c.type] || 1;
    return {idx: i, type: c.type, label: c.label.replace("{t}", t.toLocaleString()), target: t, progress: 0, claimed: false, reward_clean: Math.round(1200 * level + 2500), reward_pass: 75,};
  });
  if (level >= ELITE_MIN_LEVEL) {
    const e = ELITE_CONTRACTS[hash % ELITE_CONTRACTS.length];
    const t = e.type === "elite_launder" ? (level >= 30 ? 25_000_000 : 3_000_000) : 1;
    list.push({ idx: list.length, type: e.type, label: e.label.replace("{t}", t.toLocaleString()), target: t, progress: 0, claimed: false, reward_clean: Math.round(4000 * level + 15000), reward_pass: 250, elite: true } as any);
  }
  return list;
}
export function luxuryOwnedIds(p: Player): string[] {return Object.keys((p as any).luxury || {}).filter((id) => LUXURY_MAP[id] && Number((p as any).luxury[id]) > 0);}
export function luxurySetProgress(p: Player) {
  const owned = luxuryOwnedIds(p);
  return LUXURY_SETS.map((st) => {
    const count = owned.filter((id) => LUXURY_MAP[id].set === st.id).length;
    const total = LUXURY_CATALOG.filter((i) => i.set === st.id).length;
    const active = st.tiers.filter((t) => count >= t.need);
    const next = st.tiers.find((t) => count < t.need) || null;
    return { id: st.id, name: st.name, icon: st.icon, desc: st.desc, count, total, tiers: st.tiers, active: active.length, next };
  });
}
export function luxuryEffects(p: Player): Required<LuxuryEffects> {
  const e: Required<LuxuryEffects> = { income: 0, launder: 0, heat: 0, power: 0, intimidation: 0, loyalty: 0, influence: 0 };
  const add = (x: LuxuryEffects) => (Object.keys(x) as (keyof LuxuryEffects)[]).forEach((k) => (e[k] += x[k] || 0));
  luxuryOwnedIds(p).forEach((id) => add(LUXURY_MAP[id].effects));
  luxurySetProgress(p).forEach((sp) => sp.tiers.filter((t) => sp.count >= t.need).forEach((t) => add(t.effects)));
  (Object.keys(e) as (keyof LuxuryEffects)[]).forEach((k) => (e[k] = Math.round(Math.min(e[k], LUXURY_CAPS[k]) * 100) / 100));
  return e;
}
export function masteryBonuses(p?: Player): {heist_mult: number; launder_eff: number; crew_wage: number; passive_income: number;} {
  const out = { heist_mult: 0, launder_eff: 0, crew_wage: 0, passive_income: 0 };
  const claimed = p?.mastery?.claimed;
  if (!claimed) return out;
  (["heist", "launder", "crew", "territory"] as const).forEach((cat) => {
    const tiers = (MASTERY_TIERS as any)[cat] || [];
    for (const t of tiers) {
      if (!claimed[`${cat}_${t.tier}`]) continue;
      if (t.bonus?.heist_mult !== undefined) out.heist_mult = Math.max(out.heist_mult, t.bonus.heist_mult);
      if (t.bonus?.launder_eff !== undefined) out.launder_eff = Math.max(out.launder_eff, t.bonus.launder_eff);
      if (t.bonus?.crew_wage !== undefined) out.crew_wage = Math.min(out.crew_wage, t.bonus.crew_wage);
      if (t.bonus?.passive_income !== undefined) out.passive_income = Math.max(out.passive_income, t.bonus.passive_income);
    }
  });
  return out;
}
const FOOD_HUSTLE_IDS = new Set(["fanice_cart", "bofrot_stand", "coconuts", "waakye_pot", "kenkey_smokehouse", "sobolo_brewery", "suya_cattle",]);
const FOOD_FRONT_IDS = new Set(["chopbar", "front_9", "front_16", "front_31"]);
const TRANSIT_HUSTLE_IDS = new Set(["okada", "trotro_dispatch", "scooter", "sprinter_park"]);
export function turfZoneBonus(p: Player | undefined, zoneId: string, maxBonus: number): number {
  if (!p?.turf_control) return 0;
  const ctrl = Math.max(0, Math.min(100, Number(p.turf_control[zoneId] || 0)));
  return (ctrl / 100) * maxBonus;
}
export function isGirlfriendActive(p: Player | undefined, gid: string): boolean {
  const gf = p?.girlfriend;
  if (!gf || gf.active_id !== gid) return false;
  const comp = gf.companions?.[gid];
  return !!comp && (comp.happiness || 0) >= 70;
}
function topLockedPlotId(p: Player | undefined): number | null {
  if (!p || p.area_don?.tacticId !== "container_lockout" || (p.heat || 0) <= 75) return null;
  const activePlots = (p.player_plots || []).filter((pl) => pl.isUnlocked && pl.hustleID);
  if (activePlots.length === 0) return null;
  return activePlots.reduce((best, pl) => (pl.plotID > best.plotID ? pl : best), activePlots[0]).plotID;
}
function hasAssignedFrontTrait(p: Player | undefined, trait: string, now = Date.now() / 1000): boolean {
  if (!p) return false;
  const assignedIds = new Set<string>();
  Object.values(p.front_assign || {}).forEach((cid) => cid && assignedIds.add(cid));
  Object.values(p.hustle_assign || {}).forEach((cid) => cid && assignedIds.add(cid));
  Object.values(p.plot_hustle_managers || {}).forEach((arr) => (arr || []).forEach((cid) => cid && assignedIds.add(cid)));
  Object.values(p.facility_assign || {}).forEach((arr) => (arr || []).forEach((cid) => cid && assignedIds.add(cid)));
  for (const cid of assignedIds) {const c = (p.crew || []).find((x) => x.id === cid); if (c && !crewOut(c, now) && c.front_trait === trait) return true;}
  return false;
}
export function activeTier2Effects(p: Player | undefined, now = Date.now() / 1000) {
  const fx = {
    heatReduce: 0,
    negateHeatChance: 0,
    heistHeatReduce: 0,
    raidDefense: 0,
    attackPower: 0,
    grudgeDecayBonus: 0,
    heatCoolMult: 1,
    doubleCleanChance: 0,
    rivalLootBonus: 0,
    lossProtect: 0,
    farmSpeedBonus: 0,
    frontCapBonus: 0,
    royalRespectBonus: 0,
    raidWarningBonus: 0,
    vaultBoost: 0,
    heistSpeedBonus: 0,
    feeReduce: 0,
    crewMoraleFloor: 0,
    crewXpBonus: 0,
    heistSuccessBonus: 0,
    hustleIncomeBonus: 0,
    transportSpeedBonus: 0,
    arrestHalf: false,
    bossXpBonus: 0,
    preventPoliceRaid: false,
    launderSpeedBonus: 0,
    crewHeistStealth: 0,
    bribeDiscount: 0,
    escapeHeistChance: 0,
    sellBonus: 0,
    lockMorale100: false,
  };
  if (!p) return fx;
  const seenUids = new Set<string>();
  const applyLoadout = (loadout?: Record<string, string>, crew?: CrewMember) => {
    if (!loadout) return;
    Object.values(loadout).forEach((uid) => {
      if (!uid || seenUids.has(uid)) return;
      seenUids.add(uid);
      const gi = resolveCrewGearItem(p, crew, uid);
      const t2 = gi?.tier2 ? TIER2_CATEGORIES[gi.tier2] : null;
      if (!t2) return;
      switch (t2.effect) {
        case "heat_reduce": fx.heatReduce += t2.bonus; break;
        case "negate_heat": fx.negateHeatChance = Math.min(0.65, fx.negateHeatChance + t2.bonus); break;
        case "heist_heat": fx.heistHeatReduce = Math.min(0.85, fx.heistHeatReduce + t2.bonus); break;
        case "raid_defense": fx.raidDefense += t2.bonus; break;
        case "attack_power": fx.attackPower += t2.bonus; break;
        case "grudge_decay": fx.grudgeDecayBonus = Math.min(0.9, fx.grudgeDecayBonus + t2.bonus); fx.heatCoolMult = Math.max(fx.heatCoolMult, 2); break;
        case "double_clean": fx.doubleCleanChance = Math.min(0.6, fx.doubleCleanChance + t2.bonus); break;
        case "rival_loot": fx.rivalLootBonus += t2.bonus; break;
        case "loss_protect": fx.lossProtect = Math.min(0.75, fx.lossProtect + t2.bonus); break;
        case "farm_speed": fx.farmSpeedBonus = Math.min(0.7, fx.farmSpeedBonus + t2.bonus); break;
        case "front_cap": fx.frontCapBonus += t2.bonus; break;
        case "royal_defense": fx.raidDefense += t2.bonus; fx.royalRespectBonus += 0.15; break;
        case "raid_warning": fx.raidWarningBonus += t2.bonus; break;
        case "vault_boost": fx.vaultBoost += t2.bonus; break;
        case "wall_boost": fx.raidDefense += t2.bonus; break;
        case "heist_speed": fx.heistSpeedBonus = Math.min(0.6, fx.heistSpeedBonus + t2.bonus); break;
        case "fee_reduce": fx.feeReduce += t2.bonus; break;
        case "crew_morale_exp": fx.crewMoraleFloor = Math.max(fx.crewMoraleFloor, t2.bonus); fx.crewXpBonus += 0.10; break;
        case "heist_success": fx.heistSuccessBonus += t2.bonus; break;
        case "predator_combat": fx.raidDefense += t2.bonus; fx.attackPower += 12; break;
        case "hustle_income": fx.hustleIncomeBonus += t2.bonus; break;
        case "transport_speed": fx.transportSpeedBonus = Math.min(0.6, fx.transportSpeedBonus + t2.bonus); break;
        case "arrest_half": fx.arrestHalf = true; break;
        case "boss_xp": fx.bossXpBonus += t2.bonus; break;
        case "prevent_police_raid": fx.preventPoliceRaid = true; break;
        case "launder_speed": fx.launderSpeedBonus = Math.min(0.6, fx.launderSpeedBonus + t2.bonus); break;
        case "crew_stealth": fx.crewHeistStealth += t2.bonus; break;
        case "bribe_discount": fx.bribeDiscount = Math.min(0.75, fx.bribeDiscount + t2.bonus); break;
        case "escape_heist": fx.escapeHeistChance = Math.min(0.6, fx.escapeHeistChance + t2.bonus); break;
        case "sell_bonus": fx.sellBonus += t2.bonus; break;
        case "supreme_sovereign": fx.raidDefense += t2.bonus; fx.hustleIncomeBonus += 0.20; fx.lockMorale100 = true; break;
      }
    });
  };
  applyLoadout(p.loadout);
  (p.crew || []).forEach((c) => {if (crewOut(c, now) || c.assign === "listed" || (c.merc && c.merc_until && now >= c.merc_until)) return; applyLoadout(c.loadout, c);});
  return fx;
}
export interface HeroPerkSpec {
  hustleIncomePct?: number;
  heistPayoutPct?: number;
  heistOddsPct?: number;
  heistSpeedPct?: number;
  frontCapPct?: number;
  washSpeedPct?: number;
  feeCut?: number;
  heatReducePct?: number;
  vaultCapPct?: number;
  defenseFlat?: number;
  crewXpPct?: number;
  healSpeedPct?: number;
}
const HERO_PERK_SPECS: Record<string, HeroPerkSpec> = {
  bookkeeper: { feeCut: 0.015, frontCapPct: 0.10 },
  chop_master: { washSpeedPct: 0.08, hustleIncomePct: 0.06 },
  night_owl: { heistSpeedPct: 0.08, washSpeedPct: 0.08 },
  cleaner: { heatReducePct: 0.08 },
  smooth_talker: { feeCut: 0.015, heistOddsPct: 0.04 },
  hustle_plug: { hustleIncomePct: 0.08 },
  iron_guard: { defenseFlat: 35 },
  tech_whiz: { heistOddsPct: 0.05, crewXpPct: 0.08 },
  fleet_captain: { heistSpeedPct: 0.10, hustleIncomePct: 0.06 },
  high_society: { heistPayoutPct: 0.10, frontCapPct: 0.08 },
  customs_insider: { heistPayoutPct: 0.10, heatReducePct: 0.06 },
  grease_monkey: { vaultCapPct: 0.15, healSpeedPct: 0.20 },
  loan_shark: { hustleIncomePct: 0.10, vaultCapPct: 0.10 },
  fuel_siphoner: { hustleIncomePct: 0.08, heistPayoutPct: 0.08 },
};
export function getHeroPerkSpec(frontTraitId?: string | null): HeroPerkSpec | null {if (!frontTraitId) return null; return HERO_PERK_SPECS[frontTraitId] || null;}
export function getCrewStandingTierMultiplier(lvl = 1): number {
  const rank = Math.max(1, Number(lvl) || 1);
  if (rank >= 30) return 2.0;
  if (rank >= 18) return 1.5;
  if (rank >= 5) return 1.25;
  return 1.0;
}
export interface SyndicateHeroPerkTotals {
  hustleIncomePct: number;
  heistPayoutPct: number;
  heistOddsPct: number;
  heistSpeedPct: number;
  frontCapPct: number;
  washSpeedPct: number;
  feeCut: number;
  heatReducePct: number;
  vaultCapPct: number;
  defenseFlat: number;
  crewXpPct: number;
  healSpeedPct: number;
}
export function syndicateHeroPerkBonuses(p?: Player, now = Date.now() / 1000): SyndicateHeroPerkTotals {
  const out: SyndicateHeroPerkTotals = {
    hustleIncomePct: 0,
    heistPayoutPct: 0,
    heistOddsPct: 0,
    heistSpeedPct: 0,
    frontCapPct: 0,
    washSpeedPct: 0,
    feeCut: 0,
    heatReducePct: 0,
    vaultCapPct: 0,
    defenseFlat: 0,
    crewXpPct: 0,
    healSpeedPct: 0,
  };
  if (!p || !Array.isArray(p.crew)) return out;
  for (const c of p.crew) {
    if (!c || !c.front_trait) continue;
    if (crewOut(c, now) || c.assign === "listed") continue;
    if (c.merc && c.merc_until && now >= c.merc_until) continue;
    const spec = HERO_PERK_SPECS[c.front_trait];
    if (!spec) continue;
    const m = getCrewStandingTierMultiplier(c.lvl || 1);
    if (spec.hustleIncomePct) out.hustleIncomePct += spec.hustleIncomePct * m;
    if (spec.heistPayoutPct) out.heistPayoutPct += spec.heistPayoutPct * m;
    if (spec.heistOddsPct) out.heistOddsPct += spec.heistOddsPct * m;
    if (spec.heistSpeedPct) out.heistSpeedPct += spec.heistSpeedPct * m;
    if (spec.frontCapPct) out.frontCapPct += spec.frontCapPct * m;
    if (spec.washSpeedPct) out.washSpeedPct += spec.washSpeedPct * m;
    if (spec.feeCut) out.feeCut += spec.feeCut * m;
    if (spec.heatReducePct) out.heatReducePct += spec.heatReducePct * m;
    if (spec.vaultCapPct) out.vaultCapPct += spec.vaultCapPct * m;
    if (spec.defenseFlat) out.defenseFlat += Math.round(spec.defenseFlat * m);
    if (spec.crewXpPct) out.crewXpPct += spec.crewXpPct * m;
    if (spec.healSpeedPct) out.healSpeedPct += spec.healSpeedPct * m;
  }
  out.hustleIncomePct = Math.min(0.60, out.hustleIncomePct);
  out.heistPayoutPct = Math.min(0.65, out.heistPayoutPct);
  out.heistOddsPct = Math.min(0.18, out.heistOddsPct);
  out.heistSpeedPct = Math.min(0.35, out.heistSpeedPct);
  out.frontCapPct = Math.min(0.60, out.frontCapPct);
  out.washSpeedPct = Math.min(0.35, out.washSpeedPct);
  out.feeCut = Math.min(0.10, out.feeCut);
  out.heatReducePct = Math.min(0.40, out.heatReducePct);
  out.vaultCapPct = Math.min(0.80, out.vaultCapPct);
  out.crewXpPct = Math.min(0.50, out.crewXpPct);
  out.healSpeedPct = Math.min(1.0, out.healSpeedPct);
  return out;
}
export function playerAtmosphereMods(p: Player | null | undefined): WorldAtmosphereModifiers {
  const hour = p?.world_atmo?.hour ?? 14;
  const weather = p?.world_atmo?.weather ?? "clear";
  const heat = Math.max(0, Math.min(100, Number(p?.heat || 0)));
  const wantedStars = heat >= 85 ? 5 : heat >= 65 ? 4 : heat >= 45 ? 3 : heat >= 25 ? 2 : heat >= 10 ? 1 : 0;
  const angryRivalCount = Object.values(p?.grudges || {}).filter((g) => Number(g || 0) >= 60).length;
  return computeWorldAtmosphereModifiers({ hour, weather, heat, wantedStars, angryRivalCount });
}
export interface EmpireInterlinks {
  activeHustles: number;
  ownedFronts: number;
  farmTier: number;
  methTier: number;
  mineTier: number;
  workshopTier: number;
  studioTier: number;
  frontCapPct: number;
  hustleIncomePct: number;
  heatReducePct: number;
  launderFeeCut: number;
  smugglePayoutPct: number;
  methYieldPct: number;
  combatPowerPct: number;
  musicPayoutPct: number;
  links: Array<{ id: string; from: string; to: string; effect: string; active: boolean }>;
}

function sumUpgrades(up?: Record<string, number> | null): number {
  if (!up || typeof up !== "object") return 0;
  return Object.values(up).reduce((acc, v) => acc + Math.max(0, Number(v) || 0), 0);
}

export function computeEmpireInterlinks(p: Player): EmpireInterlinks {
  const plotHustles = (p.player_plots || []).filter((pl) => pl.isUnlocked && pl.hustleID).length;
  const activeHustles = Math.max(plotHustles, Object.keys(p.hustles || {}).filter((k) => Number((p.hustles as any)?.[k]?.lvl || 0) > 0).length);
  const ownedFronts = Object.values(p.fronts || {}).filter((v) => Number(v) > 0).length;
  const farmTier = Math.max(0, (p.farm?.plots?.length || 1) - 1) + sumUpgrades(p.farm?.up);
  const methTier = Math.max(0, (p.methlab?.benches?.length || 1) - 1) + sumUpgrades(p.methlab?.up) + (Number((p as any).methlab_claim_count || 0) > 0 ? 1 : 0);
  const mineTier = Math.max(0, (p.mining?.rigs?.length || 1) - 1) + sumUpgrades(p.mining?.up) + (Number((p as any).mining_claim_count || 0) > 0 ? 1 : 0);
  const workshopTier = Math.max(0, (p.workshop?.benches?.length || 1) - 1) + sumUpgrades(p.workshop?.up);
  const studioTier = Math.max(0, (p.music_studio?.booths?.length || 1) - 1) + sumUpgrades(p.music_studio?.up);

  const frontCapPct = Math.min(0.45, round2(activeHustles * 0.03 + studioTier * 0.04));
  const hustleIncomePct = Math.min(0.55, round2(farmTier * 0.04 + methTier * 0.04 + studioTier * 0.03));
  const heatReducePct = Math.min(0.24, round2(ownedFronts * 0.03));
  const launderFeeCut = Math.min(0.036, Math.round(mineTier * 0.006 * 1000) / 1000);
  const smugglePayoutPct = Math.min(0.5, round2(ownedFronts * 0.04 + methTier * 0.05));
  const methYieldPct = Math.min(0.3, round2(farmTier * 0.06));
  const combatPowerPct = Math.min(0.4, round2(workshopTier * 0.04 + mineTier * 0.04));
  const musicPayoutPct = Math.min(0.45, round2(activeHustles * 0.04 + ownedFronts * 0.03));

  const links = [
    { id: "hustles_to_fronts", from: "Side Hustles + X-Studio", to: "Front Capacity", effect: `+${Math.round(frontCapPct * 100)}% wash cap`, active: frontCapPct > 0 },
    { id: "ops_to_hustles", from: "Farm + Lab + X-Studio", to: "Side Hustles", effect: `+${Math.round(hustleIncomePct * 100)}% street cash`, active: hustleIncomePct > 0 },
    { id: "fronts_to_heat", from: "Front Businesses", to: "Heat Cover", effect: `-${Math.round(heatReducePct * 100)}% heat gain`, active: heatReducePct > 0 },
    { id: "mines_to_launder", from: "Galamsey / Gold Mines", to: "Front Fees", effect: `-${(launderFeeCut * 100).toFixed(1)}% wash fee`, active: launderFeeCut > 0 },
    { id: "fronts_lab_to_smuggle", from: "Fronts + Meth Lab", to: "Smuggling", effect: `+${Math.round(smugglePayoutPct * 100)}% stash value`, active: smugglePayoutPct > 0 },
    { id: "farm_to_lab", from: "Weed Farm", to: "Meth Lab", effect: `+${Math.round(methYieldPct * 100)}% cook yield`, active: methYieldPct > 0 },
    { id: "arms_mines_to_combat", from: "Workshop + Gold Mines", to: "Crew Combat", effect: `+${Math.round(combatPowerPct * 100)}% ATK & DEF`, active: combatPowerPct > 0 },
    { id: "street_to_music", from: "Hustles + Fronts", to: "X-Studio", effect: `+${Math.round(musicPayoutPct * 100)}% royalties`, active: musicPayoutPct > 0 },
  ];

  return {
    activeHustles,
    ownedFronts,
    farmTier,
    methTier,
    mineTier,
    workshopTier,
    studioTier,
    frontCapPct,
    hustleIncomePct,
    heatReducePct,
    launderFeeCut,
    smugglePayoutPct,
    methYieldPct,
    combatPowerPct,
    musicPayoutPct,
    links,
  };
}

export function heatGain(p: Player, amount: number, now = Date.now() / 1000): number {
  const tier2 = activeTier2Effects(p, now);
  if (tier2.negateHeatChance > 0 && Math.random() < tier2.negateHeatChance) return 0;
  const buffs = aggregateBuffs(p, now);
  const heroPerks = syndicateHeroPerkBonuses(p, now);
  const synHeatRed = evaluateCrewSynergies(p.crew, now).totals.heatReducePct;
  const luxuryRed = luxuryEffects(p).heat / 100;
  const consumableRed = buffs.heat_reduction_pct || 0;
  const turfRed = turfZoneBonus(p, "lorry_park", 0.25);
  const interlinkHeatRed = computeEmpireInterlinks(p).heatReducePct;
  let red = Math.min(0.9, luxuryRed + consumableRed + turfRed + tier2.heatReduce + heroPerks.heatReducePct + synHeatRed + interlinkHeatRed);
  if (p.boss_perks?.ghost) {red = Math.min(0.95, red + p.boss_perks.ghost * 0.15);}
  const abenaMult = isGirlfriendActive(p, "abena") ? 0.7 : 1;
  const eraHeatMult = getEraModifiers(p.worldSim?.era?.eraId).heatGainMult;
  const atmoHeatMult = playerAtmosphereMods(p).heistHeatMult;
  return Math.round(amount * (1 - red) * abenaMult * cityMods(p).heat * globalCityMods(p, now).riskMult * eraHeatMult * atmoHeatMult * 100) / 100;
}
export function chaseFinishHeat(heatLevel: unknown): number {const stars = Math.max(1, Math.min(5, Math.round(Number(heatLevel || 1)))); return round2(6 + (stars - 1) * 2.0);}
export function aggregateBuffs(p: Player, now = Date.now() / 1000) {
  const nowMs = now * 1000;
  const buffs: any = {};
  (p.active_consumable_buffs || []).forEach(b => {if (b.expires_at > now) {Object.entries(b.buff || {}).forEach(([k, v]) => {if (typeof v === 'number') {buffs[k] = (buffs[k] || 0) + v;}});}});
  const miniBuffs: Array<{ id?: string; expiresAt?: number }> = Array.isArray((p as any)?.activeBuffs) ? (p as any).activeBuffs : [];
  miniBuffs.forEach((mb) => {
    if (!mb || typeof mb.expiresAt !== "number" || mb.expiresAt <= nowMs) return;
    if (mb.id === "street_hustle_2x") {buffs.hustle_income_pct = (buffs.hustle_income_pct || 0) + 1.0;} else if (mb.id === "raid_deterrence") {
      buffs.raid_defence_flat = (buffs.raid_defence_flat || 0) + 60;
      buffs.combat_power_pct = (buffs.combat_power_pct || 0) + 0.15;
      buffs.heat_reduction_pct = (buffs.heat_reduction_pct || 0) + 0.2;
    } else if (mb.id === "gear_overclock") {
      buffs.launder_speed_pct = (buffs.launder_speed_pct || 0) + 0.25;
      buffs.combat_power_pct = (buffs.combat_power_pct || 0) + 0.2;
      buffs.hustle_income_pct = (buffs.hustle_income_pct || 0) + 0.25;
    } else if (mb.id === "getaway_buffer") {buffs.heat_reduction_pct = (buffs.heat_reduction_pct || 0) + 0.35; buffs.raid_defence_flat = (buffs.raid_defence_flat || 0) + 35;}
  });
  return buffs;
}
let LUX_SHIFT = 0;
function syncTestShift(p: Player) { LUX_SHIFT = isTestToolsEnabled() ? (Number((p as any)?.test_lux_shift) || 0) : 0; }
export function luxuryRotation(now: number) {
  const base = Math.floor(now / (LUXURY_ROTATION_HOURS * 3600));
  const idx = base + LUX_SHIFT;
  const limited = LUXURY_CATALOG.filter((i) => i.limited);
  const pool = [...limited];
  const ids: string[] = [];
  let seed = (idx * 2654435761) >>> 0;
  for (let k = 0; k < LUXURY_ROTATION_SIZE && pool.length; k++) {seed = (seed * 1103515245 + 12345) >>> 0; ids.push(pool.splice(seed % pool.length, 1)[0].id);}
  const regular = LUXURY_CATALOG.filter((i) => !i.limited && !i.prestige);
  seed = (seed * 1103515245 + 12345) >>> 0;
  const deal = regular[seed % regular.length].id;
  return { idx, ids, deal, ends: (base + 1) * LUXURY_ROTATION_HOURS * 3600 };
}
export function luxuryPrice(id: string, now: number, p?: Player): number {
  const it = LUXURY_MAP[id];
  if (!it) return 0;
  let price = luxuryRotation(now).deal === id ? Math.round(it.price * (1 - LUXURY_DEAL_DISCOUNT)) : it.price;
  if (isGirlfriendActive(p, "efua")) {price = Math.max(1, Math.round(price * 0.75));}
  return price;
}
export function mult(p: Player, now: number) {
  if (p.arrested_until && now < p.arrested_until) return 0;
  const base = p.lie_low_until > now ? 0.5 : 1;
  const legacyMult = 1 + getPrestigeLegacyBonuses(p).incomePct;
  return base * legacyMult;
}
export type ConditionTier = "pristine" | "operational" | "worn" | "critical";
export function conditionTier(c: number): ConditionTier {
  if (c >= CONDITION_THRESHOLDS.pristine) return "pristine";
  if (c >= CONDITION_THRESHOLDS.operational) return "operational";
  if (c >= CONDITION_THRESHOLDS.worn) return "worn";
  return "critical";
}
export function conditionMult(c: number): number {return CONDITION_MULTIPLIERS[conditionTier(c)];}
export function conditionPenalty(c: number): number {return Math.min(1, conditionMult(c));}
const round2 = (n: number) => Math.round(n * 100) / 100;
export function facilityCond(p: Player, fid: string): number {return p.facility_condition?.[fid] ?? 100;}
export function hustleCond(p: Player, hid: string, plotIndex?: number): number {
  if (plotIndex !== undefined && p.player_plots?.[plotIndex]) {const pl = p.player_plots[plotIndex]; if (pl.condition !== undefined) return pl.condition;}
  return p.hustle_condition?.[hid] ?? 100;
}
export function frontCond(p: Player, fid: string): number {return p.front_condition?.[fid] ?? 100;}
export function apartmentCond(p: Player, aid: string): number {return p.apartment_condition?.[aid] ?? 100;}
export function isTurfZoneUnlockedForPlayer(p: Player, zoneId: string): boolean {
  if (!zoneId || zoneId === "zone_21") return true;
  if (p.pacified_turfs?.[zoneId]) return true;
  const plots = p.player_plots || [];
  return plots.some((pl) => pl?.isUnlocked && (pl.turfZoneId || TURF_PLOT_ZONE_IDS[pl.plotID] || `zone_${pl.plotID + 1}`) === zoneId);
}
export function apartmentCrewBonus(p: Player): number {
  let bonus = 0;
  for (const apt of APARTMENTS) {
    if (p.apartments?.[apt.id]?.owned && apartmentCond(p, apt.id) >= CONDITION_THRESHOLDS.worn) {
      bonus += apt.crewBonus;
    }
  }
  return bonus;
}
export function crewCapLimit(p: Player): number {
  return 9 + Math.min(5, p.upgrades?.quarters || 0) + apartmentCrewBonus(p);
}
export function activeAssignedApartmentCrew(p: Player, aid: string, now: number): CrewMember | null {
  const cid = p.apartment_assign?.[aid];
  if (!cid) return null;
  const c = (p.crew || []).find((x) => x.id === cid);
  return c && !crewOut(c, now) && c.assign === `apartment:${aid}` ? c : null;
}
export function facilityPerk(p: Player, fid: string): number {if ((p.facilities?.[fid] || 0) < 1) return 0; return conditionMult(facilityCond(p, fid));}
export const INJURY_SEV: Record<number, { name: string; need: number }> = {
  1: { name: "Minor", need: 900 },     // 15 min of clinic care
  2: { name: "Serious", need: 3000 },  // 50 min
  3: { name: "Critical", need: 7200 }, // 2 h
};
export const REST_RATE = 0.25;
export function crewOut(c: CrewMember, now = Date.now() / 1000) {return c.status === "kidnapped" || !!c.injury || !!(c.injured_until && c.injured_until > now);}
export function assertFit(c: CrewMember, now = Date.now() / 1000) {
  if (c.status === "kidnapped") throw new Error(`${c.name} is kidnapped`);
  const recStatus = (c as any).combat_recovery?.status;
  if (recStatus === "LOCKUP" && (c.injury || (c.injured_until && c.injured_until > now))) {
    const remH = Math.max(1, Math.ceil(Math.max(0, (c.injured_until || now) - now) / 3600));
    throw new Error(`${c.name} is in Police Lockup (~${remH}h left) and can't work or fight until released or bailed`);
  }
  if (c.injury) throw new Error(`${c.name} is injured (${INJURY_SEV[c.injury.sev]?.name || "hurt"}) and must serve clinic recovery time`);
  if (c.injured_until && c.injured_until > now) throw new Error(`${c.name} is recovering in the clinic and can't work or fight until healed`);
}
export function unassignEverywhere(p: Player, cid: string, removePermanentRefs = false) {
  Object.keys(p.front_assign || {}).forEach((fid) => { if (p.front_assign[fid] === cid) delete p.front_assign[fid]; });
  Object.keys(p.hustle_assign || {}).forEach((hid) => { if (p.hustle_assign[hid] === cid) delete p.hustle_assign[hid]; });
  Object.keys(p.hustle_managers || {}).forEach((hid) => {
    p.hustle_managers![hid] = (p.hustle_managers![hid] || []).filter((x) => x !== cid);
    if (p.hustle_managers![hid][0]) p.hustle_assign![hid] = p.hustle_managers![hid][0];
  });
  Object.keys(p.plot_hustle_managers || {}).forEach((plotKey) => {
    const pIdx = Number(plotKey);
    if (Array.isArray(p.plot_hustle_managers![pIdx])) {p.plot_hustle_managers![pIdx] = p.plot_hustle_managers![pIdx].filter((x) => x !== cid);}
  });
  Object.keys(p.facility_assign || {}).forEach((fid) => { p.facility_assign![fid] = (p.facility_assign![fid] || []).filter((x) => x !== cid); });
  Object.keys(p.apartment_assign || {}).forEach((aid) => { if (p.apartment_assign![aid] === cid) delete p.apartment_assign![aid]; });
  if (removePermanentRefs) {
    if ((p as any).lieutenants && (p as any).lieutenants[cid]) {delete (p as any).lieutenants[cid];}
    if (p.worldSim?.districts) {Object.values(p.worldSim.districts).forEach((wd: any) => {if (wd && wd.assignedLieutenantId === cid) wd.assignedLieutenantId = null;});}
  }
}
function collectConvertedCrewIds(p: Player): Set<string> {
  const ids = new Set<string>();
  if (Array.isArray(p.converted_crew_ids)) {for (const id of p.converted_crew_ids) {if (typeof id === "string" && id) ids.add(id);}}
  const addEntry = (entry: any) => {
    if (!entry) return;
    if (typeof entry === "string") {ids.add(entry); return;}
    if (typeof entry.sourceCrewId === "string" && entry.sourceCrewId) {ids.add(entry.sourceCrewId);}
    if (typeof entry.id === "string" && entry.id) {
      ids.add(entry.id);
      const match = entry.id.match(/^(?:artist_crew|crew_assassin|cyber_crew|streamer_crew|pastor_crew)_(.+)_\d{10,}$/);
      if (match?.[1]) ids.add(match[1]);
    }
  };
  for (const entry of collectSideBizConvertedEntries(p)) {
    addEntry(entry);
  }
  if (typeof localStorage !== "undefined") {
    const metaIds = new Set<string>();
    if (p.user_id) metaIds.add(`${p.user_id}_${p.created || 0}`);
    if ((p as any).id) metaIds.add(String((p as any).id));
    const keySpecs: Array<{ prefix: string; fields: string[] }> = [
      { prefix: "uw_music_artists_meta_v1_", fields: ["convertedArtists"] },
    ];
    for (const metaId of metaIds) {
      for (const spec of keySpecs) {
        try {
          const raw = localStorage.getItem(`${spec.prefix}${metaId}`);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          for (const field of spec.fields) {if (Array.isArray(parsed?.[field])) {parsed[field].forEach(addEntry);}}
        } catch {}
      }
    }
  }
  return ids;
}
export function estimateConvertedSpecialistSalary(entry: any): number {
  if (!entry || typeof entry === "string") return 1500;
  const direct = Number(entry.dailyRate ?? entry.daily_rate ?? entry.salary ?? 0);
  if (Number.isFinite(direct) && direct > 0) return Math.round(direct);
  const rating = Number(entry.rating ?? entry.crewRating ?? 0);
  const originLvl = Math.max(1, Number(entry.originLvl ?? entry.sourceLvl ?? 1));
  if (Number.isFinite(rating) && rating > 0) {
    const estimatedBase = Math.max(12, Math.round(rating - (originLvl - 1) * 3));
    if (estimatedBase >= 60) return estimatedBase * 300;
    if (estimatedBase >= 44) return estimatedBase * 200;
    if (estimatedBase >= 28) return estimatedBase * 150;
    return Math.max(1200, estimatedBase * 100);
  }
  const tier = Math.max(1, Number(entry.tier || 1));
  return Math.max(1500, tier * 1500);
}
export interface SpecialistPayrollEntry {
  id: string;
  sourceCrewId?: string;
  name: string;
  operation: string;
  dailyRate: number;
}
export function collectSpecialistPayrollEntries(p: Player): SpecialistPayrollEntry[] {
  const entries: SpecialistPayrollEntry[] = [];
  const seenKeys = new Set<string>();
  const activeCrewIds = new Set((p.crew || []).filter((c) => c && !c.merc && c.id).map((c) => c.id));
  const savedSalaries = p.converted_crew_salaries || {};
  const registerKeys = (entry: any, fallbackId?: string): string[] => {
    const keys: string[] = [];
    if (typeof entry === "string" && entry) {keys.push(entry);} else if (entry && typeof entry === "object") {
      if (typeof entry.sourceCrewId === "string" && entry.sourceCrewId) keys.push(entry.sourceCrewId);
      if (typeof entry.id === "string" && entry.id) {
        keys.push(entry.id);
        const match = entry.id.match(/^(?:artist_crew|crew_assassin|cyber_crew|streamer_crew|pastor_crew)_(.+)_\d{10,}$/);
        if (match?.[1]) keys.push(match[1]);
      }
    }
    if (fallbackId) keys.push(fallbackId);
    return keys;
  };
  for (const item of collectSideBizConvertedEntries(p)) {
    const keys = registerKeys(item);
    if (keys.length === 0) continue;
    if (keys.some((k) => seenKeys.has(k) || activeCrewIds.has(k))) continue;
    keys.forEach((k) => seenKeys.add(k));
    const matchedSaved = keys.map((k) => savedSalaries[k]).find((s) => s && Number(s.salary) > 0);
    const dailyRate = item.dailyRate > 0 ? item.dailyRate : matchedSaved ? Math.round(Number(matchedSaved.salary)) : estimateConvertedSpecialistSalary(item);
    entries.push({ id: item.id, sourceCrewId: item.sourceCrewId, name: item.name, operation: item.operation, dailyRate });
  }
  if (typeof localStorage !== "undefined") {
    const metaIds = new Set<string>();
    if (p.user_id) metaIds.add(`${p.user_id}_${p.created || 0}`);
    if ((p as any).id) metaIds.add(String((p as any).id));
    const keySpecs: Array<{ prefix: string; fields: string[]; operation: string }> = [
      { prefix: "uw_music_artists_meta_v1_", fields: ["convertedArtists"], operation: "Music Studio" },
    ];
    for (const metaId of metaIds) {
      for (const spec of keySpecs) {
        try {
          const raw = localStorage.getItem(`${spec.prefix}${metaId}`);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          for (const field of spec.fields) {
            const arr = parsed?.[field];
            if (!Array.isArray(arr)) continue;
            for (const item of arr) {
              if (!item) continue;
              const keys = registerKeys(item);
              if (keys.length === 0) continue;
              if (keys.some((k) => seenKeys.has(k) || activeCrewIds.has(k))) continue;
              keys.forEach((k) => seenKeys.add(k));
              const matchedSaved = keys.map((k) => savedSalaries[k]).find((s) => s && Number(s.salary) > 0);
              const dailyRate =
                Number(typeof item === "object" ? item.dailyRate ?? item.daily_rate ?? 0 : 0) > 0
                  ? Math.round(Number(item.dailyRate ?? item.daily_rate))
                  : matchedSaved ? Math.round(Number(matchedSaved.salary)) : estimateConvertedSpecialistSalary(item);
              const id = typeof item === "string" ? item : String(item.id || keys[0]);
              const sourceCrewId = typeof item === "object" && typeof item.sourceCrewId === "string" ? item.sourceCrewId : undefined;
              const name = typeof item === "object" && item.name ? String(item.name) : matchedSaved?.name || "Specialist Agent";
              entries.push({id, sourceCrewId, name, operation: spec.operation, dailyRate,});
            }
          }
        } catch {}
      }
    }
  }
  for (const [cid, rec] of Object.entries(savedSalaries)) {
    if (!rec || seenKeys.has(cid) || activeCrewIds.has(cid)) continue;
    const rate = Math.round(Number(rec.salary || rec.daily_rate || 0));
    if (rate <= 0) continue;
    seenKeys.add(cid);
    entries.push({id: cid, sourceCrewId: cid, name: String(rec.name || "Specialist Agent"), operation: String(rec.destination || "Specialist Ops"), dailyRate: rate,});
  }
  return entries;
}
export function calcCrewAndSpecialistPayroll(p: Player): {crewPayroll: number; specialistPayroll: number; totalPayroll: number; specialistCount: number; specialistEntries: SpecialistPayrollEntry[];} {
  const rawCrewPayroll = (p.crew || []) .filter((c) => !c.merc) .reduce((sum, c) => sum + calcEffectiveDailyRate(c), 0);
  const wageCut = masteryBonuses(p).crew_wage;
  const crewPayroll = wageCut < 0 ? Math.round(rawCrewPayroll * Math.max(0.5, 1 + wageCut)) : rawCrewPayroll;
  const specialistEntries = collectSpecialistPayrollEntries(p);
  const specialistPayroll = specialistEntries.reduce((sum, s) => sum + s.dailyRate, 0);
  return {crewPayroll, specialistPayroll, totalPayroll: crewPayroll + specialistPayroll, specialistCount: specialistEntries.length, specialistEntries,};
}
export function reconcileCrewAssignments(p: Player, now = Date.now() / 1000) {
  if (!Array.isArray(p.crew)) return;
  const convertedIds = collectConvertedCrewIds(p);
  if (convertedIds.size > 0) {
    const removedIds: string[] = [];
    p.crew = p.crew.filter((c) => {
      if (!c || c.merc || !convertedIds.has(c.id)) return true;
      const preConvertSalary = calcEffectiveDailyRate(c);
      if (!p.converted_crew_salaries) p.converted_crew_salaries = {};
      if (!p.converted_crew_salaries[c.id]) {p.converted_crew_salaries[c.id] = {id: c.id, name: c.name, salary: preConvertSalary, daily_rate: c.daily_rate || calcCrewDailyRate(c), pay_tier: c.pay_tier || "standard",};}
      unassignEverywhere(p, c.id, true);
      if (p.rentals) {p.rentals = p.rentals.filter((l) => l.crew_id !== c.id);}
      if (c.loadout) {c.loadout = {};}
      removedIds.push(c.id);
      return false;
    });
    if (removedIds.length > 0) {
      const existing = new Set(Array.isArray(p.converted_crew_ids) ? p.converted_crew_ids : []);
      removedIds.forEach((id) => existing.add(id));
      p.converted_crew_ids = Array.from(existing);
    }
  }
  const byId = new Map<string, CrewMember>();
  p.crew.forEach((c) => { if (c?.id) byId.set(c.id, c); });
  const activeKidnapId = p.archrival_event?.type === "kidnap" ? p.archrival_event.crew_id : null;
  p.crew.forEach((c) => {
    if (c.status === "kidnapped" && c.id !== activeKidnapId) {c.status = "active";}
    if (c.injured_until && c.injured_until <= now && !c.injury) {c.injured_until = 0;} else if (c.injured_until && c.injured_until > now && !c.injury && !c.merc) {
      const rem = Math.max(1, Math.ceil(c.injured_until - now));
      c.injury = {sev: 1, need: rem, done: 0, at: now, src: (c as any).combat_recovery?.reason || "Street Clash",};
    }
    if (crewOut(c, now)) {
      if (c.assign && !String(c.assign).startsWith("heist:")) c.assign = null;
      unassignEverywhere(p, c.id);
      return;
    }
    const a = c.assign ? String(c.assign) : "";
    if (!a) return;
    if (a.startsWith("build:plot_")) {
      const idx = Number(a.slice("build:plot_".length));
      const pl = (p.player_plots || [])[idx];
      if (!pl?.building || !(pl.building.crew_ids || []).includes(c.id)) c.assign = null;
    } else if (a.startsWith("build:")) {const fid = a.slice("build:".length); if (!(p.facility_builds || []).some((b) => b.fid === fid && b.crew_id === c.id)) c.assign = null;} else if (a.startsWith("heist:")) {const hid = a.slice("heist:".length); if (!(p.heists || []).some((h: any) => h.tpl === hid || Object.values(h.sel || {}).includes(c.id))) c.assign = null;} else if (a === "listed") {if (!(p.rentals || []).some((r) => r.crew_id === c.id)) c.assign = null;} else if (a.startsWith("trafficking:")) {const sid = a.slice("trafficking:".length); if (!(p.trafficking || []).some((t: any) => t.id === sid && t.status === "active")) c.assign = null;} else if (a.startsWith("front:")) {const fid = a.slice("front:".length); if ((p.fronts?.[fid] || 0) <= 0 || p.front_assign?.[fid] !== c.id) c.assign = null;} else if (a.startsWith("facility:")) {const fid = a.slice("facility:".length); if ((p.facilities?.[fid] || 0) <= 0 || !(p.facility_assign?.[fid] || []).includes(c.id)) c.assign = null;} else if (a.startsWith("hustle:plot_")) {
      const idx = Number(a.slice("hustle:plot_".length));
      const pl = (p.player_plots || [])[idx];
      if (!pl?.isUnlocked || !pl?.hustleID || !(p.plot_hustle_managers?.[idx] || []).includes(c.id)) c.assign = null;
    } else if (a.startsWith("project:")) {const pid = a.slice("project:".length); if (!(p as any).projects?.[pid]?.running) c.assign = null;} else if (a.startsWith("apartment:")) {const aid = a.slice("apartment:".length); if (!p.apartments?.[aid]?.owned || p.apartment_assign?.[aid] !== c.id) c.assign = null;}
  });
  (p.heists || []).forEach((h: any) => {
    const hid = String(h?.tpl || h?.id || "op");
    const ids = new Set<string>();
    if (Array.isArray(h?.crew)) h.crew.forEach((cid: any) => cid && ids.add(String(cid)));
    if (h?.sel && typeof h.sel === "object") Object.values(h.sel).forEach((cid: any) => cid && ids.add(String(cid)));
    ids.forEach((cid) => {const c = byId.get(cid); if (c && !crewOut(c, now) && (!c.assign || !String(c.assign).startsWith("heist:"))) {c.assign = `heist:${hid}`;}});
  });
  Object.keys(p.front_assign || {}).forEach((fid) => {
    const cid = p.front_assign[fid];
    const c = byId.get(cid);
    const isPlaced = (p.player_plots || []).some((pl) => pl.isUnlocked && pl.frontID === fid);
    if (!c || crewOut(c, now) || (p.fronts?.[fid] || 0) <= 0 || !isPlaced) {if (c && c.assign === `front:${fid}`) c.assign = null; delete p.front_assign[fid];} else if (!c.assign) {c.assign = `front:${fid}`;}
  });
  Object.keys(p.apartment_assign || {}).forEach((aid) => {
    const cid = p.apartment_assign?.[aid];
    const c = cid ? byId.get(cid) : undefined;
    if (!c || crewOut(c, now) || !p.apartments?.[aid]?.owned) {
      if (c && c.assign === `apartment:${aid}`) c.assign = null;
      delete p.apartment_assign![aid];
    } else if (!c.assign) {
      c.assign = `apartment:${aid}`;
    }
  });
  Object.keys(p.facility_assign || {}).forEach((fid) => {
    const next = (p.facility_assign![fid] || []).filter((cid) => {const c = byId.get(cid); return !!(c && !crewOut(c, now) && (p.facilities?.[fid] || 0) > 0);});
    if (next.length > 0) {p.facility_assign![fid] = next; next.forEach((cid) => {const c = byId.get(cid); if (c && !c.assign) c.assign = `facility:${fid}`;});} else {delete p.facility_assign![fid];}
  });
  Object.keys(p.plot_hustle_managers || {}).forEach((k) => {
    const idx = Number(k);
    const pl = (p.player_plots || [])[idx];
    const next = (p.plot_hustle_managers![idx] || []).filter((cid) => {const c = byId.get(cid); return !!(c && !crewOut(c, now) && pl?.isUnlocked && pl?.hustleID);});
    if (next.length > 0) {p.plot_hustle_managers![idx] = next; next.forEach((cid) => {const c = byId.get(cid); if (c && !c.assign) c.assign = `hustle:plot_${idx}`;});} else {delete p.plot_hustle_managers![idx];}
  });
  Object.keys(p.hustle_managers || {}).forEach((hid) => {
    const next = (p.hustle_managers![hid] || []).filter((cid) => {const c = byId.get(cid); return !!(c && !crewOut(c, now));});
    p.hustle_managers![hid] = next;
    if (next[0]) {if (!p.hustle_assign) p.hustle_assign = {}; p.hustle_assign[hid] = next[0];} else if (p.hustle_assign?.[hid]) {delete p.hustle_assign[hid];}
  });
  Object.keys(p.hustle_assign || {}).forEach((hid) => {const c = byId.get(p.hustle_assign[hid]); if (!c || crewOut(c, now)) delete p.hustle_assign[hid];});
}
export interface RivalEventLogEntry {
  id: string; t: number; rival_id: string; rival: string; arch: boolean; type: string; title: string;
  choice: string | null; offline: boolean; resolved_t?: number;
  outcome?: { dirty: number; clean: number; respect: number; heat: number; injuries: string[]; won?: boolean; note?: string };
}
export const RIVAL_EVENT_SLOT = 480;
export const RIVAL_EVENT_MAX_OFFLINE = 4;
export const RIVAL_EVENT_TYPES: Record<string, { label: string; title: (r: string, x: string) => string; desc: (r: string, x: string, loc?: string) => string }> = {
  hustle_attack: {
    label: RIVAL_EVENT_LABELS.hustle_attack,
    title: (r, x) => RIVAL_EVENT_SCENARIOS.hustle_attack[0].title({ rival: r, boss: r, target: x, loc: "Obuasi", dirtyFee: 1800, cleanFee: 900, loot: 2800, condLoss: 25, heatDelta: 8, grudgeDelta: 10 }),
    desc: (r, x, loc) => RIVAL_EVENT_SCENARIOS.hustle_attack[0].desc({ rival: r, boss: r, target: x, loc: loc || "Obuasi", dirtyFee: 1800, cleanFee: 900, loot: 2800, condLoss: 25, heatDelta: 8, grudgeDelta: 10 }),
  },
  turf_raid: {
    label: RIVAL_EVENT_LABELS.turf_raid,
    title: (r, x) => RIVAL_EVENT_SCENARIOS.turf_raid[0].title({ rival: r, boss: r, target: x, loc: x || "Obuasi", dirtyFee: 2200, cleanFee: 1100, loot: 3200, condLoss: 25, heatDelta: 9, grudgeDelta: 12 }),
    desc: (r, x, loc) => RIVAL_EVENT_SCENARIOS.turf_raid[0].desc({ rival: r, boss: r, target: x, loc: loc || x || "Obuasi", dirtyFee: 2200, cleanFee: 1100, loot: 3200, condLoss: 25, heatDelta: 9, grudgeDelta: 12 }),
  },
  robbery: {
    label: RIVAL_EVENT_LABELS.robbery,
    title: (r, x) => RIVAL_EVENT_SCENARIOS.robbery[0].title({ rival: r, boss: r, target: x, loc: "Obuasi", dirtyFee: 1900, cleanFee: 950, loot: 2600, condLoss: 20, heatDelta: 8, grudgeDelta: 9 }),
    desc: (r, x, loc) => RIVAL_EVENT_SCENARIOS.robbery[0].desc({ rival: r, boss: r, target: x, loc: loc || "Obuasi", dirtyFee: 1900, cleanFee: 950, loot: 2600, condLoss: 20, heatDelta: 8, grudgeDelta: 9 }),
  },
  sabotage: {
    label: RIVAL_EVENT_LABELS.sabotage,
    title: (r, x) => RIVAL_EVENT_SCENARIOS.sabotage[0].title({ rival: r, boss: r, target: x, loc: "Obuasi", dirtyFee: 1700, cleanFee: 850, loot: 2500, condLoss: 30, heatDelta: 7, grudgeDelta: 10 }),
    desc: (r, x, loc) => RIVAL_EVENT_SCENARIOS.sabotage[0].desc({ rival: r, boss: r, target: x, loc: loc || "Obuasi", dirtyFee: 1700, cleanFee: 850, loot: 2500, condLoss: 30, heatDelta: 7, grudgeDelta: 10 }),
  },
  threat: {
    label: RIVAL_EVENT_LABELS.threat,
    title: (r, x) => RIVAL_EVENT_SCENARIOS.threat[0].title({ rival: r, boss: r, target: x, loc: "Central Obuasi", dirtyFee: 1600, cleanFee: 800, loot: 2400, condLoss: 15, heatDelta: 6, grudgeDelta: 10 }),
    desc: (r, x, loc) => RIVAL_EVENT_SCENARIOS.threat[0].desc({ rival: r, boss: r, target: x, loc: loc || "Central Obuasi", dirtyFee: 1600, cleanFee: 800, loot: 2400, condLoss: 15, heatDelta: 6, grudgeDelta: 10 }),
  },
  poach: {
    label: RIVAL_EVENT_LABELS.poach,
    title: (r, x) => RIVAL_EVENT_SCENARIOS.poach[0].title({ rival: r, boss: r, target: x, loc: "Obuasi Central", dirtyFee: 1500, cleanFee: 750, loot: 2200, condLoss: 10, heatDelta: 5, grudgeDelta: 8 }),
    desc: (r, x, loc) => RIVAL_EVENT_SCENARIOS.poach[0].desc({ rival: r, boss: r, target: x, loc: loc || "Obuasi Central", dirtyFee: 1500, cleanFee: 750, loot: 2200, condLoss: 10, heatDelta: 5, grudgeDelta: 8 }),
  },
  supply_hijack: {
    label: RIVAL_EVENT_LABELS.supply_hijack,
    title: (r, x) => RIVAL_EVENT_SCENARIOS.supply_hijack[0].title({ rival: r, boss: r, target: x, loc: "Boete Rail", dirtyFee: 2400, cleanFee: 1100, loot: 3400, condLoss: 20, heatDelta: 10, grudgeDelta: 11 }),
    desc: (r, x, loc) => RIVAL_EVENT_SCENARIOS.supply_hijack[0].desc({ rival: r, boss: r, target: x, loc: loc || "Boete Rail", dirtyFee: 2400, cleanFee: 1100, loot: 3400, condLoss: 20, heatDelta: 10, grudgeDelta: 11 }),
  },
  informant_leak: {
    label: RIVAL_EVENT_LABELS.informant_leak,
    title: (r, x) => RIVAL_EVENT_SCENARIOS.informant_leak[0].title({ rival: r, boss: r, target: x, loc: "Central Precinct", dirtyFee: 2000, cleanFee: 1000, loot: 2600, condLoss: 0, heatDelta: 12, grudgeDelta: 8 }),
    desc: (r, x, loc) => RIVAL_EVENT_SCENARIOS.informant_leak[0].desc({ rival: r, boss: r, target: x, loc: loc || "Central Precinct", dirtyFee: 2000, cleanFee: 1000, loot: 2600, condLoss: 0, heatDelta: 12, grudgeDelta: 8 }),
  },
  turf_ceasefire: {
    label: RIVAL_EVENT_LABELS.turf_ceasefire,
    title: (r, x) => RIVAL_EVENT_SCENARIOS.turf_ceasefire[0].title({ rival: r, boss: r, target: x, loc: "Tutuka", dirtyFee: 1500, cleanFee: 900, loot: 4200, condLoss: 0, heatDelta: 8, grudgeDelta: 20 }),
    desc: (r, x, loc) => RIVAL_EVENT_SCENARIOS.turf_ceasefire[0].desc({ rival: r, boss: r, target: x, loc: loc || "Tutuka", dirtyFee: 1500, cleanFee: 900, loot: 4200, condLoss: 0, heatDelta: 8, grudgeDelta: 20 }),
  },
  mole_offer: {
    label: RIVAL_EVENT_LABELS.mole_offer,
    title: (r, x) => RIVAL_EVENT_SCENARIOS.mole_offer[0].title({ rival: r, boss: r, target: x, loc: "Anyinam", dirtyFee: 1800, cleanFee: 950, loot: 4600, condLoss: 0, heatDelta: 7, grudgeDelta: 10 }),
    desc: (r, x, loc) => RIVAL_EVENT_SCENARIOS.mole_offer[0].desc({ rival: r, boss: r, target: x, loc: loc || "Anyinam", dirtyFee: 1800, cleanFee: 950, loot: 4600, condLoss: 0, heatDelta: 7, grudgeDelta: 10 }),
  },
};
function pickActiveTurfContext(p: Player, rnd: () => number = Math.random): { zoneId: string; name: string; plotNum: number } {
  const unlocked = (p.player_plots || []).filter((l) => l.isUnlocked);
  if (unlocked.length > 0) {
    const picked = unlocked[Math.floor(rnd() * unlocked.length)];
    const zid = picked.turfZoneId || TURF_PLOT_ZONE_IDS[picked.plotID] || "zone_21";
    const tz = (TURF_ZONES as any)?.find?.((z: any) => z.id === zid);
    return {zoneId: zid, name: tz?.name || picked.streetName || `Plot #${picked.plotID + 1}`, plotNum: picked.plotID + 1,};
  }
  return { zoneId: "zone_21", name: "Central High Street", plotNum: 1 };
}
export function archRivalId(p: Player): string | null {
  let best: string | null = null, bv = 39;
  RIVALS.forEach((r) => {
    const debt = getArchrivalBloodDebt(p, { rivalId: r.id });
    const g = (p.grudges?.[r.id] || 0) + debt.count * 45;
    if (g > bv) { bv = g; best = r.id; }
  });
  return best;
}
export const RIVAL_RAID_GRACE_SECONDS = 300;
export const RIVAL_SOLIDARITY_MIN_COOLDOWN = 180;
export function computeLockupRaidChance(heat: number): number {
  const h = Math.max(0, Math.min(100, Number(heat) || 0));
  return Number((0.02 + (h / 100) * 0.025).toFixed(4));
}
export function computeSolidarityRaidChance(grudge: number, snitched = false): number {
  const g = Math.max(0, Math.min(100, Number(grudge) || 0));
  if (g < 50) return 0;
  const base = 0.35 + ((g - 50) / 50) * 0.4;
  return Number(Math.max(0, Math.min(0.9, base + (snitched ? 0.15 : 0))).toFixed(4));
}
export function rivalEventChance(p: Player, now = Date.now() / 1000) {
  const maxG = Math.max(0, ...RIVALS.map((r) => p.grudges?.[r.id] || 0));
  const resp = Math.min(10, p.prestige?.respect || 0);
  const base = 0.055 + (maxG / 100) * 0.14 + ((p.heat || 0) / 100) * 0.08 + resp * 0.008;
  const loud = (p.crew || []).some((c) => !c.merc && c.status !== "kidnapped" && hasTrait(c, "loudmouth")) ? TRAIT_FX.loudmouth_retaliation : 1;
  const gRisk = globalCityMods(p, now).riskMult;
  return Math.max(0.008, Math.min(0.08, (base * loud * gRisk) / 6));
}
function pickRival(p: Player, rnd: () => number) {
  const w = RIVALS.map((r) => {const debt = getArchrivalBloodDebt(p, { rivalId: r.id }); return 1 + (p.grudges?.[r.id] || 0) + debt.count * 40;});
  let x = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < RIVALS.length; i++) { x -= w[i]; if (x <= 0) return RIVALS[i]; }
  return RIVALS[RIVALS.length - 1];
}
export function makeRivalEvent(p: Player, now: number, rnd: () => number = Math.random, forceType?: string, forceRival?: string): any {
  const r = (forceRival && RIVALS.find((x) => x.id === forceRival)) || pickRival(p, rnd);
  const activeBoss = getActiveRivalBoss(p, r);
  const bossName = activeBoss.name || r.boss;
  const hids = Object.keys(p.hustles || {});
  const crew = (p.crew || []).filter((c) => !c.merc && !crewOut(c));
  const fronts = Object.keys((p as any).fronts || {});
  const types = ["robbery", "threat", "turf_raid", "supply_hijack", "informant_leak", "turf_ceasefire", "mole_offer"];
  if (hids.length) types.push("hustle_attack", "hustle_attack");
  if (hids.length || fronts.length) types.push("sabotage", "sabotage");
  if (crew.length > 1) types.push("poach");
  const type = forceType && RIVAL_EVENT_TYPES[forceType] ? forceType : types[Math.floor(rnd() * types.length)];
  const turfCtx = pickActiveTurfContext(p, rnd);
  const lvl = Math.max(1, Number(p.level || 1));
  const grudge = Number(p.grudges?.[r.id] || 0);
  const sev = rollSeverity(lvl, grudge, activeBoss.bloodDebtCount, rnd);
  const levelBaseDirty = (1200 + lvl * 380) * sev.mult;
  const feeDirty = rollMoney(levelBaseDirty, 0.72, 1.42, rnd, 50);
  const feeClean = rollMoney(levelBaseDirty * 0.48, 0.72, 1.38, rnd, 50);
  const repairCost = rollMoney(levelBaseDirty * 0.42, 0.75, 1.35, rnd, 50);
  const lootReward = rollMoney((1900 + lvl * 520) * sev.mult, 0.78, 1.48, rnd, 100);
  const condLoss = rollInt(sev.condMin, sev.condMax, rnd);
  const heatDelta = rollInt(sev.heatMin, sev.heatMax, rnd);
  const grudgeDelta = rollInt(sev.grudgeMin, sev.grudgeMax, rnd);
  const respectDelta = Math.round((sev.respectBase * (0.8 + rnd() * 0.5)) * 100) / 100;
  const decisionSec = rollInt(28, 45, rnd);

  const ev: any = {
    id: `rev_${Math.floor(now)}_${Math.floor(rnd() * 1e6)}`,
    type,
    created_at: now,
    decision_sec: decisionSec,
    expires_at: now + decisionSec,
    rival_id: r.id,
    rival_name: r.name,
    rival_boss: bossName,
    rival_bloc: r.bloc,
    location: turfCtx.name,
    turf_name: turfCtx.name,
    source: "rival",
    arch: archRivalId(p) === r.id,
    severity: sev.id,
    severity_label: sev.label,
    fee_dirty: feeDirty,
    fee_clean: feeClean,
    ransom_dirty: feeDirty,
    ransom_clean: feeClean,
    bribe_cost: feeDirty,
    bribe_clean_cost: feeClean,
    repair_cost: repairCost,
    loot_reward: lootReward,
    cond_loss: condLoss,
    heat_delta: heatDelta,
    grudge_delta: grudgeDelta,
    respect_delta: respectDelta,
  };
  let x = "";
  if (type === "hustle_attack" || (type === "sabotage" && hids.length && (!fronts.length || rnd() < 0.5))) {
    const hid = hids[Math.floor(rnd() * hids.length)] || "okada";
    ev.hid = hid; x = HUSTLE_MAP[hid]?.name || hid;
  } else if (type === "sabotage") {
    ev.front = fronts[Math.floor(rnd() * fronts.length)];
    x = (FRONT_MAP as any)[ev.front]?.name || ev.front || "Compound Front";
  } else if (type === "turf_raid" || type === "turf_ceasefire") { x = turfCtx.name; }
  else if (type === "poach") {
    const c = [...crew].sort((a, b) => (a.morale ?? 85) - (b.morale ?? 85))[0];
    ev.crew_id = c?.id; ev.crew_name = c?.name || "a crew member"; x = ev.crew_name;
  }
  ev.target = x;
  const pool = RIVAL_EVENT_SCENARIOS[type] || RIVAL_EVENT_SCENARIOS.threat;
  const variant = pool[Math.floor(rnd() * pool.length)];
  const ctx = { rival: r.name, boss: bossName, target: x || turfCtx.name, loc: turfCtx.name, dirtyFee: feeDirty, cleanFee: feeClean, loot: lootReward, condLoss, heatDelta, grudgeDelta };
  ev.variant_id = variant.id;
  ev.title = (ev.arch ? "ARCH RIVAL: " : "") + variant.title(ctx);
  ev.label = RIVAL_EVENT_TYPES[type]?.label || RIVAL_EVENT_LABELS[type] || type;
  const bloodFeudLine = activeBoss.bloodDebtCount > 0 ? ` Blood Feud active (${activeBoss.bloodDebtNames[0]} KIA).` : "";
  ev.desc = variant.desc(ctx) + bloodFeudLine;
  ev.chatter = variant.chatter(ctx);
  ev.stakes = variant.stakes(ctx);
  ev.choices = buildRivalEventChoices(ev);
  return ev;
}
export function applyRivalIgnore(p: Player, ev: any, now: number): string {
  const tName = ev.rival_name || "rivals";
  const dirty = BigInt(p.dirty);
  const take = (n: number) => { const lose = BigInt(Math.max(0, Math.min(Number(dirty), Math.floor(n)))); if (lose > 0n) { addCash(p, "dirty", -lose); recordCash(p, now, -Number(lose), "dirty", "Rival events", `${RIVAL_EVENT_TYPES[ev.type]?.label || ev.type} by ${tName}`); } return Number(lose); };
  const injureOne = (sev: number) => { const c = p.crew.filter((x) => !x.merc && !crewOut(x)); if (c.length) injureCrew(p, c[Math.floor(Math.random() * c.length)], sev, `the ${tName} ${ev.type === "turf_raid" ? "raid" : "attack"}`, now); };
  const condLoss = Number(ev.cond_loss) > 0 ? Number(ev.cond_loss) : 25;
  const heatUp = Number(ev.heat_delta) > 0 ? Number(ev.heat_delta) : 10;
  const grudgeUp = Number(ev.grudge_delta) > 0 ? Number(ev.grudge_delta) : 10;
  if (!p.hustle_condition) p.hustle_condition = {};
  if (!p.front_condition) p.front_condition = {};
  switch (ev.type) {
    case "hustle_attack": {
      const hid = ev.hid;
      if ((hid && hustleHasFrontTrait(p, hid, "iron_guard")) || hasAssignedFrontTrait(p, "iron_guard", now)) {return `${ev.target} defended by Compound Sentry — shakedown blocked`;}
      if (hid && p.hustles[hid] && !fuelNoWaste(p, hid)) p.hustle_condition[hid] = Math.max(0, (p.hustle_condition[hid] ?? 100) - condLoss);
      const l = take(Math.min(Number(dirty) * (0.04 + (condLoss / 500)), Number(ev.fee_dirty || (1800 + p.level * 150))));
      return `${ev.target} damaged (−${condLoss}% condition)${l ? `, −GH₵${l.toLocaleString()} dirty` : ""}`;
    }
    case "turf_raid": { const l = take(Math.max(500, Math.min(Number(dirty) * 0.1, Number(ev.fee_dirty || 2500)))); injureOne(1); return `−GH₵${l.toLocaleString()} dirty, crew hurt`; }
    case "robbery": {
      if (hasAssignedFrontTrait(p, "iron_guard", now)) return "Blocked by Compound Sentry — shakedown repelled";
      const l = take(Math.max(500, Math.min(Number(dirty) * 0.08, Number(ev.fee_dirty || 2000))));
      return `−GH₵${l.toLocaleString()} dirty`;
    }
    case "supply_hijack": {
      const l = take(Math.max(600, Math.min(Number(dirty) * 0.09, Number(ev.fee_dirty || 2400))));
      return `Cargo cut lost (−GH₵${l.toLocaleString()} dirty)`;
    }
    case "informant_leak": {
      p.heat = Math.min(100, p.heat + heatGain(p, heatUp));
      return `Leak spread — police heat +${heatUp}%`;
    }
    case "turf_ceasefire": {
      p.grudges[ev.rival_id] = Math.min(100, (p.grudges[ev.rival_id] || 0) + Math.max(3, Math.floor(grudgeUp * 0.4)));
      return `${tName} envoy left empty-handed`;
    }
    case "mole_offer": {
      return `Tip ignored — ${tName} mole vanished`;
    }
    case "sabotage": {
      if (ev.hid && p.hustles[ev.hid]) { if (!fuelNoWaste(p, ev.hid)) p.hustle_condition[ev.hid] = Math.max(0, (p.hustle_condition[ev.hid] ?? 100) - condLoss); }
      else if (ev.front) p.front_condition[ev.front] = Math.max(0, (p.front_condition[ev.front] ?? 100) - condLoss);
      return `${ev.target} sabotaged (−${condLoss}% condition)`;
    }
    case "threat": {
      if (hasAssignedFrontTrait(p, "iron_guard", now)) return "Compound Sentry deterred rival extortion threat";
      p.grudges[ev.rival_id] = Math.min(100, (p.grudges[ev.rival_id] || 0) + grudgeUp);
      return `${tName} grudge +${grudgeUp}`;
    }
    case "poach": {
      const c = p.crew.find((x) => x.id === ev.crew_id);
      if (c) {
        const mDrop = Math.min(18, Math.max(8, Math.round(condLoss * 0.5)));
        c.morale = Math.max(35, (c.morale ?? 85) - mDrop);
        p.log.unshift({ t: now, msg: `${tName} tried to poach ${c.name} while you were away. Loyalty held, morale −${mDrop}%.`, kind: "bad" });
        return `${c.name} stayed loyal (morale −${mDrop}%)`;
      }
      return "poach attempt failed";
    }
  }
  return "";
}
export function logRivalEvent(p: Player, ev: any, now: number, upd: Partial<RivalEventLogEntry>) {
  if (!p.rival_event_log) p.rival_event_log = [];
  let e = p.rival_event_log.find((x) => x.id === ev.id);
  if (!e) {
    e = { id: ev.id, t: ev.created_at || now, rival_id: ev.rival_id || ev.rival1_id || "", rival: ev.rival_name || ev.rival1_name || "", arch: !!ev.arch, type: ev.type, title: ev.title || ev.type, choice: null, offline: false };
    p.rival_event_log.unshift(e);
  }
  Object.assign(e, upd);
  const cut = now - 30 * 86400;
  p.rival_event_log = p.rival_event_log.filter((x) => x.t >= cut).slice(0, 150);
  return e;
}
export function rivalEventTick(p: Player, now: number, rnd: () => number = Math.random) {
  if (!p.rival_ev || !Number.isFinite(p.rival_ev.last)) p.rival_ev = { last: now };
  if (!p.first_business_claimed || (p.level || 1) < 2) { p.rival_ev.last = now; return; }
  const slots = Math.floor((now - p.rival_ev.last) / RIVAL_EVENT_SLOT);
  if (slots <= 0) return;
  const start = p.rival_ev.last;
  p.rival_ev.last += slots * RIVAL_EVENT_SLOT;
  const first = Math.max(0, slots - 48);
  let offline = 0;
  const awayIds: string[] = [];
  const maxG = Math.max(0, ...RIVALS.map((r) => p.grudges?.[r.id] || 0));
  const peacefulCool = maxG === 0 && (p.heat || 0) < 15;
  for (let i = first; i < slots; i++) {
    const t = start + (i + 1) * RIVAL_EVENT_SLOT;
    if (rnd() >= rivalEventChance(p)) continue;
    const live = i === slots - 1 && now - t < RIVAL_EVENT_SLOT && slots <= 2;
    if (!live && peacefulCool) continue;
    const ev = makeRivalEvent(p, t, rnd);
    if (live) {
      if (p.archrival_event) continue;
      p.archrival_event = ev;
      logRivalEvent(p, ev, now, {});
      p.log.unshift({ t, msg: `[RIVAL EVENT] ${ev.title}`, kind: "bad" });
    } else {
      if (offline >= RIVAL_EVENT_MAX_OFFLINE) continue;
      offline++;
      const s0 = { d: BigInt(p.dirty), c: BigInt(p.clean), r: p.prestige?.respect || 0, h: p.heat };
      (p as any)._inj = [];
      if (p.prestige) p.prestige.respect = Math.max(0, Math.round(((p.prestige.respect || 0) - 0.1) * 100) / 100);
      const note = applyRivalIgnore(p, ev, t);
      const inj = ((p as any)._inj || []).map((x: any) => `${x.name} (${x.sev_name})`);
      delete (p as any)._inj;
      logRivalEvent(p, ev, now, { choice: "away (ignored)", offline: true, resolved_t: t, outcome: { dirty: Number(BigInt(p.dirty) - s0.d), clean: Number(BigInt(p.clean) - s0.c), respect: Math.round(((p.prestige?.respect || 0) - s0.r) * 100) / 100, heat: Math.round(p.heat - s0.h), injuries: inj, note } });
      awayIds.push(ev.id);
      p.log.unshift({ t, msg: `[WHILE AWAY] ${ev.title}: ${note}`, kind: "bad" });
    }
  }
  if (awayIds.length) {const prev = p.away_summary; p.away_summary = { from: prev?.from || start, to: now, ids: [...(prev?.ids || []), ...awayIds].slice(-12) };}
}
export function getPoliceArrestDurationSec(tier = 1, maxTier = 5): number {
  const maxT = Math.max(2, Math.round(maxTier));
  const clamped = Math.max(1, Math.min(maxT, Math.round(Number(tier) || 1)));
  const ratio = (clamped - 1) / (maxT - 1);
  const hours = Math.round(8 + ratio * 16);
  return hours * 3600;
}
export function arrestCrew(
  p: Player,
  c: CrewMember,
  durationSec: number,
  src: string,
  now: number,
  tier = 1,
  opts?: { unskippable?: boolean; cellId?: string }
) {
  if (!c) return null;
  ensureCrewHp(c);
  const durSec = Math.max(8 * 3600, Math.min(24 * 3600, Math.round(durationSec || 8 * 3600)));
  const hours = Math.round(durSec / 3600);
  const sev = tier >= 4 ? 3 : tier >= 2 ? 2 : 1;
  const unskippable = Boolean(opts?.unskippable);
  const cellId = opts?.cellId || pickPoliceHoldingCell(p, now, c.id);
  const cellNumber = Math.max(1, Math.min(9, Number(String(cellId).replace("cell_", "")) || 1));
  c.injury = { sev, need: durSec, done: 0, at: now, src };
  if (c.assign) c.assign = null;
  unassignEverywhere(p, c.id);
  const releaseTimestamp = now + durSec;
  c.injured_until = releaseTimestamp;
  const bailCost = unskippable ? 0 : Math.max(5000, Math.round(hours * (2500 + Math.max(1, tier) * 1500)));
  (c as any).combat_recovery = {status: "LOCKUP", releaseTimestamp, bailOrClinicCostCleanCedi: bailCost, reason: src, tier: Math.max(1, Math.min(5, Math.round(tier || 1))), arrestHours: hours, unskippable, cellId,} as CrewRecoveryState;
  const out = {
    id: c.id,
    name: c.name,
    sev,
    sev_name: `Lockup (${hours}h)`,
    recovery_status: "LOCKUP" as CrewCombatStatus,
    bail_or_clinic_cost: bailCost,
    release_at: releaseTimestamp,
    arrest_hours: hours,
    tier: Math.max(1, Math.min(5, Math.round(tier || 1))),
    unskippable,
    cell_id: cellId,
    cell_number: cellNumber,
    hp: Math.round(c.hp ?? calcCrewMaxHp(c)),
    max_hp: calcCrewMaxHp(c),
  };
  ((p as any)._inj ||= []).push(out);
  p.log.unshift({
    t: now,
    msg: unskippable
      ? `POLICE ARREST: ${c.name} locked in Precinct Cell #${cellNumber} for ${hours}h (${src}). Sentence cannot be sped up; HP remains ${out.hp}/${out.max_hp}.`
      : `POLICE ARREST: ${c.name} arrested in Precinct Cell #${cellNumber} for ${hours}h (${src}). All equipped gear preserved.`,
    kind: "bad",
  });
  return out;
}
export function injureCrew(
  p: Player,
  c: CrewMember,
  sev: number,
  src: string,
  now: number,
  recoveryKind?: "LOCKUP" | "CLINIC"
) {
  if (!c || c.merc) return null;
  ensureCrewHp(c);
  sev = Math.max(1, Math.min(3, Math.round(sev)));
  const isPoliceLockup =
    recoveryKind === "LOCKUP" ||
    (!recoveryKind && (String(src || "").toLowerCase().includes("police") || String(src || "").toLowerCase().includes("lockup") || String(src || "").toLowerCase().includes("bust") || (p.heat || 0) >= 65));
  if (isPoliceLockup) {return arrestCrew(p, c, getPoliceArrestDurationSec(sev, 3), src, now, sev);}
  if (c.injury) {c.injury.sev = Math.max(c.injury.sev, sev); c.injury.need += Math.floor(INJURY_SEV[sev].need / 2);} else {c.injury = { sev, need: INJURY_SEV[sev].need, done: 0, at: now, src };}
  if (c.assign && !String(c.assign).startsWith("heist:")) c.assign = null;
  unassignEverywhere(p, c.id);
  const lvl = p.facilities?.infirmary || 0;
  const perk = lvl > 0 ? facilityPerk(p, "infirmary") : 0;
  const capacity = lvl > 0 ? Math.min(10, 1 + Math.floor(lvl / 2)) : 0;
  const boostMult = ((p as any).medical_boost_until || 0) > now ? 1.5 : 1;
  const clinicSpeed = (lvl > 0 ? Math.max(REST_RATE, (1 + 0.25 * lvl) * perk) : REST_RATE) * boostMult;
  const existingClinicCount = p.crew.filter((x) => x.id !== c.id && x.injury && (x as any).combat_recovery?.status !== "LOCKUP").length;
  const inBed = existingClinicCount < capacity;
  const heroHealMult = 1 + syndicateHeroPerkBonuses(p, now).healSpeedPct + evaluateCrewSynergies(p.crew, now).totals.healSpeedPct;
  const medicMult = hasTrait(c, "street_medic") ? TRAIT_FX.street_medic_heal : 1;
  const effectiveRate = Math.max(0.05, (inBed ? clinicSpeed : REST_RATE) * heroHealMult * medicMult);
  const hpRate = Math.max(0.08, CLINIC_BASE_HP_PER_SEC * effectiveRate);
  const missingHp = Math.max(0, (c.max_hp || calcCrewMaxHp(c)) - Number(c.hp ?? calcCrewMaxHp(c)));
  const hpRemSec = missingHp > 0 ? Math.ceil(missingHp / hpRate) : 0;
  const injRemSec = Math.ceil(Math.max(0, c.injury.need - c.injury.done) / effectiveRate);
  const remSec = Math.max(injRemSec, hpRemSec);
  const releaseTimestamp = now + remSec;
  (c as any).combat_recovery = {status: "CLINIC", releaseTimestamp, bailOrClinicCostCleanCedi: 0, reason: src, hpRecovery: missingHp > 0,} as CrewRecoveryState;
  c.injured_until = releaseTimestamp;
  const out = {
    id: c.id,
    name: c.name,
    sev: c.injury.sev,
    sev_name: INJURY_SEV[c.injury.sev].name,
    recovery_status: "CLINIC" as CrewCombatStatus,
    bail_or_clinic_cost: 0,
    release_at: releaseTimestamp,
    hp: Math.round(c.hp ?? calcCrewMaxHp(c)),
    max_hp: c.max_hp || calcCrewMaxHp(c),
  };
  ((p as any)._inj ||= []).push(out);
  p.log.unshift({t: now, msg: `${c.name} admitted to Clinic Recovery (${out.sev_name}, ${out.hp}/${out.max_hp} HP) after ${src}. All equipped gear preserved.`, kind: "bad",});
  return out;
}
export function medicalInfo(p: Player, now: number) {
  const lvl = p.facilities?.infirmary || 0;
  const perk = lvl > 0 ? facilityPerk(p, "infirmary") : 0;
  const capacity = lvl > 0 ? Math.min(10, 1 + Math.floor(lvl / 2)) : 0;
  const boostMult = ((p as any).medical_boost_until || 0) > now ? 1.5 : 1;
  const speed = (lvl > 0 ? Math.max(REST_RATE, (1 + 0.25 * lvl) * perk) : REST_RATE) * boostMult;
  const heroHealMult = 1 + syndicateHeroPerkBonuses(p, now).healSpeedPct + evaluateCrewSynergies(p.crew, now).totals.healSpeedPct;
  const allDowned = p.crew .filter((c) => Boolean(c.injury || (c.injured_until && c.injured_until > now))) .sort((a, b) => (b.injury?.sev || 1) - (a.injury?.sev || 1) || (a.injury?.at || 0) - (b.injury?.at || 0));
  let clinicSlotIdx = 0;
  const patients = allDowned.map((c) => {
    const { hp, max_hp } = ensureCrewHp(c);
    const rec: any = (c as any).combat_recovery;
    const isLockup =
      rec?.status === "LOCKUP" ||
      (!rec?.status && (String(c.injury?.src || "").toLowerCase().includes("police") || String(c.injury?.src || "").toLowerCase().includes("arrest") || String(c.injury?.src || "").toLowerCase().includes("lockup")));
    const recoveryStatus: CrewCombatStatus = isLockup ? "LOCKUP" : "CLINIC";
    if (isLockup) {
      const totalSec = Math.max(1, Number(c.injury?.need || (rec?.arrestHours ? rec.arrestHours * 3600 : 8 * 3600)));
      const releaseAt = Number(rec?.releaseTimestamp || c.injured_until || ((c.injury?.at || now) + totalSec));
      const left = Math.max(0, Math.ceil(releaseAt - now));
      const pct = Math.min(100, Math.max(0, Math.round(((totalSec - left) / totalSec) * 100)));
      const unskippable = Boolean(rec?.unskippable);
      const costClean = unskippable ? 0 : fastHealCost(c, now);
      const hoursLabel = Math.max(1, Math.round(totalSec / 3600));
      const cellId = rec?.cellId || null;
      const cellNumber = cellId ? Math.max(1, Math.min(9, Number(String(cellId).replace("cell_", "")) || 1)) : null;
      return {
        id: c.id,
        name: c.name,
        gender: (c as any).look?.gender || "male",
        sev: c.injury?.sev || 2,
        sev_name: cellNumber ? `Cell #${cellNumber} · ${hoursLabel}h` : `Lockup · ${hoursLabel}h`,
        src: c.injury?.src || rec?.reason || "Police Arrest",
        recovery_status: recoveryStatus,
        in_clinic: false,
        rate: 1,
        hp_rate: 0,
        hp,
        max_hp,
        left,
        release_at: releaseAt,
        total_sec: totalSec,
        pct,
        heal_cost: costClean,
        bail_or_clinic_cost: costClean,
        can_bail: !unskippable,
        unskippable,
        cell_id: cellId,
        cell_number: cellNumber,
        must_serve_time: unskippable,
        tier: Number(rec?.tier || c.injury?.sev || 1),
      };
    }
    const inClinic = clinicSlotIdx < capacity;
    clinicSlotIdx += 1;
    const medicMult = hasTrait(c, "street_medic") ? TRAIT_FX.street_medic_heal : 1;
    const rate = Math.max(0.05, (inClinic ? speed : REST_RATE) * heroHealMult * medicMult);
    const hpRate = Math.max(0.08, CLINIC_BASE_HP_PER_SEC * rate);
    const missingHp = Math.max(0, max_hp - Number(c.hp ?? max_hp));
    const hpLeft = missingHp > 0 ? Math.ceil(missingHp / hpRate) : 0;
    const need = Math.max(1, Number(c.injury?.need || Math.max(60, (c.injured_until || now) - now)));
    const done = Math.max(0, Math.min(need, Number(c.injury?.done || 0)));
    const rem = Math.max(0, need - done);
    const injLeft = rec?.hpRecovery ? 0 : Math.ceil(rem / rate);
    const left = Math.max(injLeft, hpLeft);
    const releaseAt = now + left;
    const pct = rec?.hpRecovery ? Math.min(100, Math.max(0, Math.round((hp / max_hp) * 100))) : Math.min(100, Math.max(0, Math.round((done / need) * 100)));
    return {
      id: c.id,
      name: c.name,
      gender: (c as any).look?.gender || "male",
      sev: c.injury?.sev || 1,
      sev_name: rec?.hpRecovery ? `HP ${hp}/${max_hp}` : INJURY_SEV[c.injury?.sev || 1]?.name || "Injured",
      src: c.injury?.src || rec?.reason || "Street Clash",
      recovery_status: recoveryStatus,
      in_clinic: inClinic,
      rate,
      hp_rate: hpRate,
      hp,
      max_hp,
      hp_recovery: Boolean(rec?.hpRecovery),
      left,
      release_at: releaseAt,
      total_sec: rec?.hpRecovery ? Math.max(1, Math.ceil(max_hp / hpRate)) : Math.max(1, Math.ceil(need / rate)),
      pct,
      heal_cost: 0,
      bail_or_clinic_cost: 0,
      can_bail: false,
      unskippable: false,
      cell_id: null,
      cell_number: null,
      must_serve_time: true,
      tier: Number(c.injury?.sev || 1),
    };
  });
  const downedSet = new Set(patients.map((pt) => pt.id));
  const wounded_ready = (p.crew || [])
    .filter((c) => {
      if (!c || downedSet.has(c.id) || c.status === "kidnapped" || c.assign === "listed") return false;
      const { hp, max_hp } = ensureCrewHp(c);
      return hp < max_hp;
    })
    .map((c) => {const { hp, max_hp } = ensureCrewHp(c); return {id: c.id, name: c.name, arch: c.arch, lvl: c.lvl || 1, hp, max_hp, missing_hp: Math.max(0, max_hp - hp), assign: c.assign || null,};})
    .sort((a, b) => a.hp - b.hp);
  const lockupCount = patients.filter((pt) => pt.recovery_status === "LOCKUP").length;
  const clinicCount = patients.filter((pt) => pt.recovery_status !== "LOCKUP").length;
  return {level: lvl, capacity, speed, rest_rate: REST_RATE, patients, wounded_ready, injured: patients.length, lockup_count: lockupCount, clinic_count: clinicCount, waiting: Math.max(0, clinicCount - capacity),};
}
export function fastHealCost(c: CrewMember, now = Date.now() / 1000) {
  const rec: any = (c as any)?.combat_recovery;
  if (rec?.unskippable) return 0;
  const isLockup =
    rec?.status === "LOCKUP" ||
    (!rec?.status && (String(c?.injury?.src || "").toLowerCase().includes("police") || String(c?.injury?.src || "").toLowerCase().includes("arrest") || String(c?.injury?.src || "").toLowerCase().includes("lockup")));
  if (!isLockup) return 0;
  const releaseAt = Number(rec?.releaseTimestamp || c?.injured_until || 0);
  const remSec = releaseAt > now ? Math.max(0, releaseAt - now) : Math.max(0, Number(c?.injury?.need || 0) - Number(c?.injury?.done || 0));
  const remHours = Math.max(1, Math.ceil(remSec / 3600));
  const tier = Math.max(1, Math.min(5, Number(rec?.tier || c?.injury?.sev || 1)));
  return Math.max(5000, remHours * (2500 + tier * 1500));
}
function medicalTick(p: Player, now: number) {
  const last = Number((p as any).med_last) || now;
  const dt = Math.max(0, Math.min(7 * 86400, now - last));
  (p as any).med_last = now;
  if (!dt) return;
  const m = medicalInfo(p, now);
  m.patients.forEach((pt) => {
    const c = p.crew.find((x) => x.id === pt.id);
    if (!c) return;
    const { max_hp } = ensureCrewHp(c);
    const rec: any = (c as any).combat_recovery;
    const isLockup = pt.recovery_status === "LOCKUP";
    if (isLockup) {
      const releaseAt = Number(rec?.releaseTimestamp || c.injured_until || ((c.injury?.at || now) + (c.injury?.need || 8 * 3600)));
      if (c.injury) {c.injury.done = Math.min(c.injury.need, Math.max(0, now - (c.injury.at || now)));}
      if (now >= releaseAt || (c.injury && c.injury.done >= c.injury.need)) {
        c.injury = null;
        c.injured_until = 0;
        (c as any).combat_recovery = { status: "READY", releaseTimestamp: null, bailOrClinicCostCleanCedi: 0 };
        (p as any).med_healed = (Number((p as any).med_healed) || 0) + 1;
        const curHp = Math.round(c.hp ?? max_hp);
        const hpNote = curHp < max_hp ? ` HP remains ${curHp}/${max_hp} — assign to Clinic or use a Jollof Tonic to heal.` : "";
        p.log.unshift({ t: now, msg: `${c.name} served police lockup time and was released with all gear intact.${hpNote}`, kind: "good" });
      } else {c.injured_until = releaseAt; if (rec) rec.bailOrClinicCostCleanCedi = rec.unskippable ? 0 : fastHealCost(c, now);}
      return;
    }
    const hpRate = Math.max(0.08, Number(pt.hp_rate || CLINIC_BASE_HP_PER_SEC * Math.max(0.05, pt.rate)));
    if (Number(c.hp ?? max_hp) < max_hp) {c.hp = Math.min(max_hp, Number(c.hp ?? 0) + dt * hpRate); if (max_hp - c.hp < 0.01) c.hp = max_hp;}
    if (c.injury) {c.injury.done = Math.min(c.injury.need, c.injury.done + dt * pt.rate);}
    const hpDone = Number(c.hp ?? max_hp) >= max_hp;
    const injDone = Boolean(rec?.hpRecovery) || !c.injury || c.injury.done >= c.injury.need;
    if (hpDone && injDone) {
      c.hp = max_hp;
      c.injury = null;
      c.injured_until = 0;
      (c as any).combat_recovery = { status: "READY", releaseTimestamp: null, bailOrClinicCostCleanCedi: 0 };
      (p as any).med_healed = (Number((p as any).med_healed) || 0) + 1;
      p.log.unshift({ t: now, msg: `${c.name} recovered to ${max_hp}/${max_hp} HP in the Clinic and is READY for duty.`, kind: "good" });
    } else {
      const hpRemSec = hpDone ? 0 : Math.ceil(Math.max(0, max_hp - Number(c.hp ?? 0)) / hpRate);
      const injRemSec = injDone || !c.injury ? 0 : Math.ceil(Math.max(0, c.injury.need - c.injury.done) / Math.max(0.05, pt.rate));
      const remSec = Math.max(1, hpRemSec, injRemSec);
      c.injured_until = now + remSec;
      if (rec) {rec.releaseTimestamp = c.injured_until; rec.bailOrClinicCostCleanCedi = 0;}
    }
  });
}
export type FightRound = { a: "us" | "them"; by: string; move: "jab" | "punch" | "kick" | "combo"; def: "hit" | "block" | "dodge"; dmg: number; us: number; them: number; kd?: boolean; ko?: boolean };
export function genRounds(b: { won: boolean; us: { name: string; power: number; crew?: { name: string }[] }; them: { name: string; boss?: string; power: number } }, rnd: () => number = Math.random): FightRound[] {
  const us = Math.max(1, b.us.power || 1), them = Math.max(1, b.them.power || 1);
  const ratio = Math.min(us, them) / Math.max(us, them);
  const winnerLeft = Math.max(12, Math.min(92, Math.round(100 * (1 - 0.75 * ratio))));
  const usEnd = b.won ? winnerLeft : 0, themEnd = b.won ? 0 : winnerLeft;
  const win: "us" | "them" = b.won ? "us" : "them", lose: "us" | "them" = b.won ? "them" : "us";
  const n = Math.min(7, 4 + Math.min(3, (b.us.crew || []).length));
  const att: ("us" | "them")[] = [];
  for (let i = 0; i < n - 1; i++) att.push(rnd() < 0.58 ? win : lose);
  if (!att.includes(lose)) att[0] = lose;
  if (att.filter((x) => x === win).length < 1) att[att.length - 1] = win;
  att.push(win);
  const defs: FightRound["def"][] = att.map((_, i) => (i === n - 1 ? "hit" : (() => { const r = rnd(); return r < 0.55 ? "hit" : r < 0.85 ? "block" : "dodge"; })()));
  (["us", "them"] as const).forEach((side) => {
    const need = side === "us" ? 100 - usEnd : 100 - themEnd;
    const idx = att.map((a, i) => (a !== side ? i : -1)).filter((i) => i >= 0);
    if (need > 0 && idx.length && !idx.some((i) => defs[i] !== "dodge")) defs[idx[0]] = "hit";
  });
  const W = { hit: 1, block: 0.35, dodge: 0 } as const;
  const dmg = new Array(n).fill(0);
  (["us", "them"] as const).forEach((side) => {
    const need = side === "us" ? 100 - usEnd : 100 - themEnd;
    const idx = att.map((a, i) => (a !== side ? i : -1)).filter((i) => i >= 0 && defs[i] !== "dodge");
    if (!idx.length) return;
    const w = idx.map((i) => W[defs[i]] * (0.7 + rnd() * 0.6) * (i === n - 1 ? 1.6 : 1));
    const tot = w.reduce((a, x) => a + x, 0);
    let left = need;
    idx.forEach((i, k) => { const d = k === idx.length - 1 ? left : Math.min(left, Math.round((need * w[k]) / tot)); dmg[i] = d; left -= d; });
  });
  const crew = (b.us.crew || []).map((c) => c.name);
  let hu = 100, ht = 100, kdUsed = false;
  const moves: FightRound["move"][] = ["jab", "punch", "kick", "combo"];
  return att.map((a, i) => {
    if (a === "us") ht -= dmg[i]; else hu -= dmg[i];
    const last = i === n - 1;
    const r: FightRound = {
      a, by: a === "us" ? (i > 0 && crew.length && rnd() < 0.5 ? crew[i % crew.length] : b.us.name) : (b.them.boss || b.them.name),
      move: last ? (rnd() < 0.5 ? "combo" : "kick") : dmg[i] >= 22 ? (rnd() < 0.5 ? "kick" : "combo") : moves[Math.floor(rnd() * 2)],
      def: defs[i], dmg: dmg[i], us: Math.max(0, hu), them: Math.max(0, ht),
    };
    if (last) r.ko = true; else if (!kdUsed && defs[i] === "hit" && dmg[i] >= 20 && a === win) { r.kd = true; kdUsed = true; }
    return r;
  });
}
export function radioWarning(p: Player): number {
  const lvl = p.facilities?.radio_tower || 0;
  const radioBonus = Math.floor(Math.min(60, lvl * 10) * Math.min(1, facilityPerk(p, "radio_tower")));
  const abenaBonus = isGirlfriendActive(p, "abena") ? 45 : 0;
  const tier2Bonus = activeTier2Effects(p).raidWarningBonus;
  return radioBonus + abenaBonus + tier2Bonus;
}
export function facilityArchMatch(fac: any, arch: string): boolean {if (!fac) return false; return fac.recommended_arch === arch || (fac.alt_archs || []).includes(arch);}
export function repairCosts(kind: "facility" | "hustle" | "front", id: string, lvl: number, cond: number) {
  const L = Math.max(1, lvl);
  const missing = Math.max(0, (100 - cond) / 100);
  if (kind === "facility") {
    return {
      quick_dirty: Math.max(200, Math.floor(500 * L)),
      quick_clean: 0,
      overhaul_dirty: Math.max(300, Math.floor(1400 * L * Math.max(0.1, missing))),
      overhaul_clean: Math.max(100, Math.floor(350 * L * Math.max(0.1, missing))),
    };
  }
  if (kind === "hustle" || kind === "front") {
    return { quick_dirty: 0, quick_clean: 0, overhaul_dirty: 0, overhaul_clean: 0 };
  }
  return { quick_dirty: 0, quick_clean: 0, overhaul_dirty: 0, overhaul_clean: 0 };
}
export function hustleManagers(p: Player, hid: string, plot?: number): string[] {
  if (plot !== undefined) {return p.plot_hustle_managers?.[plot] || [];}
  const foundPlot = (p.player_plots || []).find((pl) => pl.hustleID === hid);
  if (foundPlot && foundPlot.plotID !== undefined) {return p.plot_hustle_managers?.[foundPlot.plotID] || [];}
  return [];
}
export function activeAssignedHustleCrew(p: Player, hid: string, now: number, plot?: number): CrewMember[] {
  const mgrIds = hustleManagers(p, hid, plot);
  const fallbackIds = mgrIds.length === 0 && Array.isArray(p.hustle_managers?.[hid]) ? p.hustle_managers![hid] : [];
  const ids = mgrIds.length > 0 ? mgrIds : fallbackIds;
  return ids
    .map((cid) => (p.crew || []).find((c) => c.id === cid))
    .filter((c): c is CrewMember => Boolean(c && !crewOut(c, now)));
}
export function activeAssignedFrontCrew(p: Player, fid: string, now: number): CrewMember | null {
  const cid = p.front_assign?.[fid];
  if (!cid) return null;
  const c = (p.crew || []).find((x) => x.id === cid);
  return c && !crewOut(c, now) ? c : null;
}
export function getCombinedStashSummary(p: any): {totalCount: number; totalValue: number; unitPrice: number;} {
  if (!p) return { totalCount: 0, totalValue: 0, unitPrice: 0 };
  let totalValue = 0;
  let totalCount = 0;
  const hasForex = Boolean(p.big_man_perks?.includes("forex_bureau"));
  const farmSites = [p.farm, ...Object.values(p.facility_sites?.farm || {})];
  for (const farmSite of farmSites) {
    if (!farmSite?.stash) continue;
    Object.entries(farmSite.stash).forEach(([strainId, qty]) => {
      const count = Number(qty) || 0;
      if (count > 0) {
        const def = STRAIN_MAP[strainId];
        const price = def?.price || 150;
        totalValue += count * price;
        totalCount += count;
      }
    });
  }
  const methSites = [p.methlab, ...Object.values(p.facility_sites?.methlab || {})];
  for (const labSite of methSites) {
    if (!labSite?.stash) continue;
    const purityLvl = labSite.up?.purity || labSite.up?.purity_bonus || 0;
    Object.entries(labSite.stash).forEach(([prodId, qty]) => {
      const count = Number(qty) || 0;
      if (count > 0) {
        const def = METHLAB_MAP[prodId];
        const basePrice = def?.sellPriceClean || def?.price || 500;
        const pricePerUnit = Math.floor(basePrice * (1 + purityLvl * 0.15));
        let payout = count * pricePerUnit;
        if (hasForex) payout = Math.floor(payout * 1.2);
        totalValue += payout;
        totalCount += count;
      }
    });
  }
  const workshopSites = [p.workshop, ...Object.values(p.facility_sites?.workshop || {})];
  for (const wSite of workshopSites as any[]) {
    if (!wSite?.stash) continue;
    const qualityLvl = wSite.up?.weapon_quality || 0;
    Object.entries(wSite.stash).forEach(([prodId, qty]) => {
      const count = Number(qty) || 0;
      if (count > 0) {
        const def = WORKSHOP_MAP[prodId];
        const basePrice = def?.sellPriceClean || 1000;
        const pricePerUnit = Math.floor(basePrice * (1 + qualityLvl * 0.15));
        totalValue += count * pricePerUnit;
        totalCount += count;
      }
    });
  }
  const mineSites = [p.mining, ...Object.values(p.facility_sites?.mining || {})];
  for (const mineSite of mineSites) {
    if (!mineSite?.stash) continue;
    const purityLvl = mineSite.up?.sifting || mineSite.up?.smelter_purity || 0;
    Object.entries(mineSite.stash).forEach(([minId, qty]) => {
      const count = Number(qty) || 0;
      if (count > 0) {
        const def = MINERAL_MAP[minId];
        const basePrice = def?.sellPriceClean || def?.price || 800;
        const pricePerUnit = Math.floor(basePrice * (1 + purityLvl * 0.15));
        let payout = count * pricePerUnit;
        if (hasForex) payout = Math.floor(payout * 1.2);
        totalValue += payout;
        totalCount += count;
      }
    });
  }
  const unitPrice = totalCount > 0 ? Math.max(1, Math.round(totalValue / totalCount)) : 0;
  return { totalCount, totalValue, unitPrice };
}
export const HUSTLE_MAX_LVL = 25;
export const HUSTLE_UPGRADE_GROWTH = 1.6;
/** Migration-only record of the retired v8/v9 "plot business modules": original (dirty) build price for refunds and
 *  the tier-paired street hustle a module converts into. Not a business list: nothing can be built from it. */
const RETIRED_MODULES: Record<string, { name: string; hustle: string; refund: number; perSec: number; mult: number; upBase: number; upMult: number }> = {
  okada_dispatch: { name: "Okada Express Courier", hustle: "okada", refund: 500, perSec: 10, mult: 1.25, upBase: 400, upMult: 1.45 },
  chop_bar: { name: "Bukom Chop Bar & Grill", hustle: "phones", refund: 1500, perSec: 28, mult: 1.25, upBase: 1200, upMult: 1.45 },
  phone_hub: { name: "Tip-Toe Lane Phone Hub", hustle: "jerseys", refund: 4000, perSec: 75, mult: 1.25, upBase: 3200, upMult: 1.5 },
  kantamanto_bale: { name: "Kantamanto Vintage Bale", hustle: "fuel", refund: 12000, perSec: 210, mult: 1.25, upBase: 9500, upMult: 1.5 },
  suame_magazine: { name: "Magazine Chop Shop & Parts", hustle: "container", refund: 35000, perSec: 580, mult: 1.3, upBase: 28000, upMult: 1.55 },
  fuel_bunkering: { name: "Tema Pipeline Fuel Bunkering", hustle: "gold", refund: 95000, perSec: 1500, mult: 1.3, upBase: 75000, upMult: 1.55 },
  kejetia_gold: { name: "Kejetia Gold Brokerage", hustle: "estate", refund: 260000, perSec: 3900, mult: 1.35, upBase: 200000, upMult: 1.6 },
  osu_vip_penthouse: { name: "Osu Strip VIP Penthouse", hustle: "port_cartel", refund: 750000, perSec: 11000, mult: 1.35, upBase: 580000, upMult: 1.6 },
};
export const landFee = (i: number) => Number(LAND_FEES[i] ?? LAND_FEES[LAND_FEES.length - 1]);
export function migrateLandV6(p: Player, now: number) {
  const L = p as any;
  const old: any[] = Array.isArray(L.player_plots) ? L.player_plots : [];
  const nowMs = Math.floor(now * 1000);
  const log: string[] = [];
  let refund = 0;
  let payout = 0;
  old.forEach((pl: any, i: number) => {
    const m = pl && pl.assignedBusinessID ? RETIRED_MODULES[pl.assignedBusinessID] : null;
    if (!m) return;
    const lvl = Math.max(1, Math.min(HUSTLE_MAX_LVL, Number(pl.localLevel) || 1));
    const secs = Math.min(Math.max(0, nowMs - Number(pl.lastTickTimestamp || nowMs)) / 1000, offlineCap(p));
    payout += Math.floor(m.perSec * Math.pow(m.mult, lvl - 1) * secs);
    const taken = !!p.hustles[m.hustle] || old.some((o: any, j: number) => j !== i && o?.hustleID === m.hustle);
    if (!taken && HUSTLE_MAP[m.hustle] && isUnlocked(p, (HUSTLE_MAP[m.hustle] as any).gate)) {
      p.hustles[m.hustle] = { lvl, ts: now, bank: 0 } as any;
      if (!p.hustle_condition) p.hustle_condition = {};
      p.hustle_condition[m.hustle] = 100;
      pl.hustleID = m.hustle;
      log.push(`${m.name} LV${lvl} became ${HUSTLE_MAP[m.hustle].name} LV${lvl}`);
    } else {
      let spent = m.refund;
      for (let l = 1; l < lvl; l++) spent += Math.floor(m.upBase * Math.pow(m.upMult, l - 1));
      refund += spent;
      pl.hustleID = pl.hustleID || null;
      log.push(`${m.name} LV${lvl} (duplicate) refunded GH₵${spent.toLocaleString()}`);
    }
    pl.assignedBusinessID = null;
  });
  if (payout + refund > 0) addCash(p, "dirty", BigInt(payout + refund));
  if (old.some((pl: any) => pl?.isUnlocked) || Object.keys(p.hustles || {}).length) L.first_business_claimed = true;
  delete L.legacy_lots;
  delete L.plot_income_today;
  if (log.length) p.log?.unshift({ t: now, msg: `Plots became land: ${log.join("; ")}.${payout ? ` Module payout GH₵${payout.toLocaleString()}.` : ""}`, kind: "info" });
  return { refund, payout, log };
}
export const TURF_ZONE_PARENT_DISTRICT: Record<string, DistrictId> = {
  zone_1: "nima", zone_2: "nima", zone_3: "nima", zone_4: "east_legon", zone_5: "east_legon",
  zone_6: "kaneshie", zone_7: "kaneshie", zone_8: "east_legon", zone_9: "labadi", zone_10: "tema", zone_11: "tema",
  zone_12: "kaneshie", zone_13: "kaneshie", zone_14: "nima", zone_15: "makola", zone_16: "east_legon", zone_17: "tema",
  zone_18: "jamestown", zone_19: "makola", zone_20: "osu", zone_21: "osu", zone_22: "osu", zone_23: "labadi",
  zone_24: "jamestown", zone_25: "kaneshie", zone_26: "jamestown", zone_27: "labadi", zone_28: "tema",
  zone_29: "jamestown", zone_30: "jamestown", zone_31: "makola", zone_32: "labadi", zone_33: "tema",
};
export function frontDistrictId(p: Player | null | undefined, fid: string): DistrictId {
  const placed = (p?.player_plots || []).find((pl) => pl.isUnlocked && pl.frontID === fid);
  if (placed?.turfZoneId && TURF_ZONE_PARENT_DISTRICT[placed.turfZoneId]) {return TURF_ZONE_PARENT_DISTRICT[placed.turfZoneId];}
  return (FRONT_ID_TO_DISTRICT[fid] || FRONT_DISTRICT[fid] || "makola") as DistrictId;
}
export function ensurePlots(p: Player, _nowMs?: number, allowLegacyMigration = false) {
  const old: any[] = Array.isArray(p.player_plots) ? (p.player_plots as any[]) : [];
  const nowSec = _nowMs ? _nowMs / 1000 : Date.now() / 1000;
  p.player_plots = Array.from({ length: LAND_COUNT }, (_, i) => {
    const o = old[i] || {};
    const hid = o.hustleID || null;
    const fid = o.frontID && FRONT_MAP[o.frontID] ? o.frontID : null;
    const activeHid = fid || o.building ? null : (o.isUnlocked && hid && p.hustles?.[hid] ? hid : null);
    const globalHs = activeHid ? p.hustles?.[activeHid] : null;
    return {
      plotID: i,
      turfZoneId: o.turfZoneId || TURF_PLOT_ZONE_IDS[i] || `zone_${i + 1}`,
      streetName: o.streetName || GHANA_STREET_NAMES[i] || `Turf Plot ${i + 1}`,
      customName: o.customName || undefined,
      isUnlocked: !!o.isUnlocked,
      plotUnlockFee: landFee(i),
      hustleID: fid || o.building ? null : hid,
      frontID: o.building ? null : fid,
      building: o.building || null,
      lvl: 1,
      ts: activeHid ? Number(o.ts || globalHs?.ts || nowSec) : 0,
      bank: activeHid ? Number(o.bank || globalHs?.bank || 0) : 0,
      condition: Number(o.condition !== undefined ? o.condition : (hid ? (p.hustle_condition?.[hid] ?? 100) : fid ? (p.front_condition?.[fid] ?? 100) : 100)),
    };
  });
  p.player_plots.forEach((pl) => {
    if (pl.hustleID && (!p.hustles?.[pl.hustleID] || !pl.isUnlocked || pl.building)) {
      pl.hustleID = null;
      pl.ts = 0;
      pl.bank = 0;
    }
    if (pl.frontID && ((p.fronts?.[pl.frontID] || 0) <= 0 || !pl.isUnlocked || pl.building)) pl.frontID = null;
    if (pl.frontID) {
      pl.hustleID = null;
      pl.ts = 0;
      pl.bank = 0;
    }
  });
  const hasUnlockedPlots = p.player_plots.some((pl) => pl.isUnlocked);
  if (allowLegacyMigration && !hasUnlockedPlots) {
    Object.keys(p.hustles || {}).forEach((hid) => {
      if (!HUSTLE_MAP[hid]) return;
      const isAlreadyOnSomePlot = p.player_plots!.some((pl) => pl.isUnlocked && (pl.hustleID === hid || pl.building?.hid === hid));
      if (isAlreadyOnSomePlot) return;
      const spot = p.player_plots!.find((pl) => pl.isUnlocked && !pl.hustleID && !pl.frontID && !pl.building) || p.player_plots!.find((pl) => !pl.isUnlocked);
      if (!spot) return;
      spot.isUnlocked = true;
      spot.hustleID = hid;
      spot.ts = Number(p.hustles[hid]?.ts || nowSec);
      spot.bank = Number(p.hustles[hid]?.bank || 0);
      spot.condition = p.hustle_condition?.[hid] ?? 100;
    });
    const legacyFrontPlots = Array.isArray(p.player_front_plots) ? p.player_front_plots : [];
    const legacyFrontMeta: Record<string, { customName?: string }> = {};
    const legacyOrderedFids: string[] = [];
    legacyFrontPlots.forEach((lp: any) => {
      const fid = lp?.frontID;
      if (fid && FRONT_MAP[fid] && (p.fronts?.[fid] || 0) > 0) {if (!legacyOrderedFids.includes(fid)) legacyOrderedFids.push(fid); if (lp?.customName) legacyFrontMeta[fid] = { customName: lp.customName };}
    });
    Object.keys(p.fronts || {}).forEach((fid) => {if (FRONT_MAP[fid] && (p.fronts[fid] || 0) > 0 && !legacyOrderedFids.includes(fid)) {legacyOrderedFids.push(fid);}});
    legacyOrderedFids.forEach((fid) => {
      const alreadyPlaced = p.player_plots!.some((pl) => pl.isUnlocked && (pl.frontID === fid || pl.building?.fid === fid));
      if (alreadyPlaced) return;
      const spot = p.player_plots!.find((pl) => pl.isUnlocked && !pl.hustleID && !pl.frontID && !pl.building) || p.player_plots!.find((pl) => !pl.isUnlocked);
      if (!spot) return;
      spot.isUnlocked = true;
      spot.frontID = fid;
      if (legacyFrontMeta[fid]?.customName && !spot.customName) {spot.customName = legacyFrontMeta[fid].customName;}
    });
    if (Array.isArray(p.player_front_plots) && p.player_front_plots.length > 0) {p.player_front_plots = [];}
  } else {
    if (allowLegacyMigration && Array.isArray(p.player_front_plots) && p.player_front_plots.length > 0) {
      p.player_front_plots.forEach((lp: any) => {
        const fid = lp?.frontID;
        if (!fid || !FRONT_MAP[fid] || (p.fronts?.[fid] || 0) <= 0) return;
        const alreadyPlaced = p.player_plots!.some((pl) => pl.isUnlocked && (pl.frontID === fid || pl.building?.fid === fid));
        if (alreadyPlaced) return;
        const vacantUnlocked = p.player_plots!.find((pl) => pl.isUnlocked && !pl.hustleID && !pl.frontID && !pl.building);
        if (!vacantUnlocked) return;
        vacantUnlocked.frontID = fid;
        if (lp?.customName && !vacantUnlocked.customName) {vacantUnlocked.customName = lp.customName;}
      });
      p.player_front_plots = [];
    }
    Object.keys(p.hustles || {}).forEach((hid) => {const onAnyPlot = p.player_plots!.some((pl) => pl.isUnlocked && (pl.hustleID === hid || pl.building?.hid === hid)); if (!onAnyPlot) {delete p.hustles[hid];}});
    Object.keys(p.fronts || {}).forEach((fid) => {
      const onAnyPlot = p.player_plots!.some((pl) => pl.isUnlocked && (pl.frontID === fid || pl.building?.fid === fid));
      if (!onAnyPlot) {
        const mgrId = p.front_assign?.[fid];
        if (mgrId && Array.isArray(p.crew)) {
          const mgr = p.crew.find((x) => x.id === mgrId);
          if (mgr && mgr.assign === `front:${fid}`) mgr.assign = null;
          delete p.front_assign![fid];
        }
        delete p.fronts[fid];
        if (p.front_condition) delete p.front_condition[fid];
      }
    });
  }
  if (Object.keys(p.hustles || {}).length || Object.values(p.fronts || {}).some((v) => (v || 0) > 0)) {(p as any).first_business_claimed = true;}
  return p.player_plots;
}
export const SAVE_VERSION = 6;
export function migratePlayer(p: Player, now: number): Player {
  const from = Number(p.version || 1);
  if (!p.dirty) p.dirty = "0";
  if (!p.clean) p.clean = "0";
  if (!p.lifetime) p.lifetime = "20";
  if ((p as any).dirty_story_earned === undefined || (p as any).dirty_story_earned === null) {(p as any).dirty_story_earned = Number((p as any).dirty_hustle_earned || 0);}
  if ((p as any).clean_story_earned === undefined || (p as any).clean_story_earned === null) {(p as any).clean_story_earned = Number((p as any).clean_laundered_earned || 0);}
  if (!p.level) p.level = 1;
  if (typeof p.heat !== "number") p.heat = 0;
  if (!p.name) p.name = "Kofi Bullet";
  if (!p.district) p.district = "dockside";
  if (!p.user_id) p.user_id = "boss_offline_1";
  if (!Array.isArray(p.crew)) p.crew = [];
  p.crew.forEach((c) => {
    if (!Array.isArray(c.traits) || c.traits.length < 3) {
      const goodPool = CREW_TRAITS.filter((t) => t.type === "good").sort(() => Math.random() - 0.5);
      const badPool = CREW_TRAITS.filter((t) => t.type === "bad").sort(() => Math.random() - 0.5);
      const existing = Array.isArray(c.traits) ? [...c.traits] : [];
      while (existing.length < 3) {
        if (existing.length === 1 && badPool[0]?.id && !existing.includes(badPool[0].id)) {existing.push(badPool[0].id);} else {const nextGood = goodPool.find((t) => !existing.includes(t.id)); if (nextGood) existing.push(nextGood.id); else existing.push("iron_jaw");}
      }
      c.traits = existing;
    }
    syncCrewProgression(c);
  });
  purgeDeadCrew(p, now, unassignEverywhere);
  if (p.store?.agency) {
    p.store.agency.forEach((c: any) => {
      c.lvl = 1;
      c.xp = 0;
      if (!Array.isArray(c.traits) || c.traits.length < 3) {
        const goodPool = CREW_TRAITS.filter((t) => t.type === "good").sort(() => Math.random() - 0.5);
        const badPool = CREW_TRAITS.filter((t) => t.type === "bad").sort(() => Math.random() - 0.5);
        c.traits = [goodPool[0]?.id, badPool[0]?.id, goodPool[1]?.id].filter(Boolean);
      }
      syncCrewProgression(c);
    });
  }
  if (!p.hustles || typeof p.hustles !== "object") p.hustles = {};
  if (!p.fronts || typeof p.fronts !== "object") p.fronts = {};
  if (!p.facilities || typeof p.facilities !== "object") p.facilities = {};
  if (!p.facility_condition || typeof p.facility_condition !== "object") p.facility_condition = {};
  if (!p.facility_assign || typeof p.facility_assign !== "object") p.facility_assign = {};
  if (!p.hustle_condition || typeof p.hustle_condition !== "object") p.hustle_condition = {};
  if (!p.front_condition || typeof p.front_condition !== "object") p.front_condition = {};
  if (!p.apartments || typeof p.apartments !== "object") p.apartments = {};
  if (!p.apartment_condition || typeof p.apartment_condition !== "object") p.apartment_condition = {};
  if (!p.apartment_assign || typeof p.apartment_assign !== "object") p.apartment_assign = {};
  if (!p.upgrades || typeof p.upgrades !== "object") p.upgrades = { vault: 0, walls: 0, safehouse: 0, studio: 0, okada: 0, trotro: 0, quarters: 0, cruiser: 0 };
  if (!p.inv || typeof p.inv !== "object") p.inv = { burner: 2, timeskip: 3, lawyer: 1, envelope: 0, vest: 0, cctv: 0, spikes: 0, dog: 0, energy: 1, feast: 0, donation: 0, radio: 0, goggles: 0, scanner: 0, blueprints: 0, lockpick: 0, plates: 0, okada_key: 0, receipt: 0 };
  if (!p.loadout || typeof p.loadout !== "object") p.loadout = {};
  if (!Array.isArray(p.gear)) p.gear = [];
  if (!Array.isArray(p.heists)) p.heists = [];
  if (!Array.isArray(p.batches)) p.batches = [];
  if (!Array.isArray(p.log)) p.log = [];
  if (!p.hustle_assign || typeof p.hustle_assign !== "object") p.hustle_assign = {};
  if (!p.hustle_managers || typeof p.hustle_managers !== "object") p.hustle_managers = {};
  if (!p.plot_hustle_managers || typeof p.plot_hustle_managers !== "object") p.plot_hustle_managers = {};
  if (!p.rival_cd || typeof p.rival_cd !== "object") p.rival_cd = {};
  if (!p.rival_hits_used || typeof p.rival_hits_used !== "object") p.rival_hits_used = {};
  if (!p.rival_tier_defeats || typeof p.rival_tier_defeats !== "object") p.rival_tier_defeats = {};
  if ((p as any).pending_deliveries) delete (p as any).pending_deliveries;
  if (!p.heist_daily_runs || typeof p.heist_daily_runs !== "object" || typeof p.heist_daily_runs.day !== "string") {
    p.heist_daily_runs = { day: dayKey(now), counts: {} };
  }
  if (!p.heist_daily_runs.counts || typeof p.heist_daily_runs.counts !== "object") {
    p.heist_daily_runs.counts = {};
  } else {
    const cleanCounts: Record<string, number> = {};
    for (const [k, v] of Object.entries(p.heist_daily_runs.counts)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) cleanCounts[k] = Math.floor(n);
    }
    p.heist_daily_runs.counts = cleanCounts;
  }
  if (p.facility_sites && typeof p.facility_sites === "object") {
    const normalizeSiteMap = (map: any, arrKey: string) => {
      if (!map || typeof map !== "object") return;
      for (const site of Object.values(map) as any[]) {
        if (!site || typeof site !== "object") continue;
        if (!Array.isArray(site[arrKey])) site[arrKey] = [];
        if (!site.stash || typeof site.stash !== "object") site.stash = {};
        if (!site.up || typeof site.up !== "object") site.up = {};
        site.heat = Number.isFinite(Number(site.heat)) ? Math.max(0, Number(site.heat)) : 0;
        site.heat_reset_at = Number.isFinite(Number(site.heat_reset_at)) ? Math.max(0, Number(site.heat_reset_at)) : 0;
      }
    };
    normalizeSiteMap(p.facility_sites.farm, "plots");
    normalizeSiteMap(p.facility_sites.methlab, "benches");
    normalizeSiteMap(p.facility_sites.mining, "rigs");
    normalizeSiteMap(p.facility_sites.music_studio, "booths");
    normalizeSiteMap(p.facility_sites.workshop, "benches");
  }
  migrateLegacyLocalBusinesses(p, now);
  repairPlayerSave(p, now);
  if (!Array.isArray(p.active_consumable_buffs)) p.active_consumable_buffs = [];
  const sanitizeIntCash = (val: unknown, fallback = "0") => {
    const s = String(val ?? "").trim();
    if (/^\d+$/.test(s)) return s;
    const n = Number(s);
    return Number.isFinite(n) && n >= 0 ? String(Math.floor(n)) : fallback;
  };
  p.clean = sanitizeIntCash(p.clean, "0");
  p.dirty = sanitizeIntCash(p.dirty, "0");
  p.lifetime = sanitizeIntCash(p.lifetime, "20");
  if ((p as any).jollof_brews !== undefined) ensureJollofBrews(p);
  if ((p as any).hq_forge_slots !== undefined) ensureHqForgeSlots(p);
  ensureHeistPrep(p);
  if (!p.front_assign || typeof p.front_assign !== "object") p.front_assign = {};
  if (!Array.isArray(p.cash_statement)) p.cash_statement = [];
  if (!Array.isArray(p.heat_log)) p.heat_log = [];
  if (!p.last_biz_wear) p.last_biz_wear = now;
  if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
  if (!p.cooldowns.front) p.cooldowns.front = {};
  if (!p.cooldowns.robbery_by || typeof p.cooldowns.robbery_by !== "object") p.cooldowns.robbery_by = {};
  p.cooldowns.robbery_until = Number(p.cooldowns.robbery_until || 0);
  if (!p.cooldowns.gf_date_by || typeof p.cooldowns.gf_date_by !== "object") p.cooldowns.gf_date_by = {};
  if (!p.cooldowns.gf_court_by || typeof p.cooldowns.gf_court_by !== "object") p.cooldowns.gf_court_by = {};
  p.cooldowns.launder_until = 0;
  p.cooldowns.heist_until = Number(p.cooldowns.heist_until || 0);
  if (!p.cooldowns.heist_by || typeof p.cooldowns.heist_by !== "object") p.cooldowns.heist_by = {};
  if (!p.cooldowns.heist_set_at || typeof p.cooldowns.heist_set_at !== "object") p.cooldowns.heist_set_at = {};
  if (p.cooldowns.heist_until > 0) {
    const last = (p.heists || [])[(p.heists || []).length - 1];
    if (last && p.cooldowns.heist_until > now) {
      p.cooldowns.heist_by[last.tpl] = Math.max(p.cooldowns.heist_by[last.tpl] || 0, Number(last.end || now) + COOLDOWNS.heist);
      p.cooldowns.heist_set_at[last.tpl] = Number(last.start || now);
    }
    p.cooldowns.heist_until = 0;
  }
  (p.heists || []).forEach((h: any) => {if (p.cooldowns?.heist_by?.[h.tpl]) delete p.cooldowns.heist_by[h.tpl]; if (p.cooldowns?.heist_set_at?.[h.tpl]) delete p.cooldowns.heist_set_at[h.tpl];});
  if (!p.boss_perks) p.boss_perks = {};
  if (!p.streak) p.streak = { count: 0, last_day: "", grace_used: false };
  Object.keys(p.boss_perks).forEach((k) => {
    const cap = Math.min(BOSS_PERKS[k]?.max ?? BOSS_PERK_MAX_RANK, BOSS_PERK_MAX_RANK);
    if ((p.boss_perks[k] || 0) > cap) {p.skill_points = (p.skill_points || 0) + (p.boss_perks[k] - cap); p.boss_perks[k] = cap;}
  });
  [p.facility_condition, p.hustle_condition, p.front_condition, p.apartment_condition].forEach((m) => {Object.keys(m!).forEach((k) => {const v = Number(m![k]); m![k] = isFinite(v) ? Math.max(0, Math.min(100, v)) : 100;});});
  if (!p.farm || typeof p.farm !== "object") {p.farm = { plots: [], stash: {}, up: {} };}
  if (!Array.isArray(p.farm.plots)) {p.farm.plots = [];}
  if (!p.farm.stash) p.farm.stash = {};
  if (!p.farm.up) p.farm.up = {};
  if (typeof p.farm.heat !== "number") p.farm.heat = 0;
  if (typeof p.farm.heat_reset_at !== "number") p.farm.heat_reset_at = 0;
  if (!p.workshop || typeof p.workshop !== "object") {p.workshop = {benches: [], stash: {}, up: { forge_speed: 0, bomb_yield: 0, weapon_quality: 0 },};}
  if (!Array.isArray(p.workshop.benches)) {p.workshop.benches = [];}
  if (!p.workshop.stash) p.workshop.stash = {};
  if (!p.workshop.up || typeof p.workshop.up !== "object") p.workshop.up = { forge_speed: 0, bomb_yield: 0, weapon_quality: 0 };
  if (typeof p.workshop.heat !== "number") p.workshop.heat = 0;
  if (typeof p.workshop.heat_reset_at !== "number") p.workshop.heat_reset_at = 0;
  if (!p.music_studio || typeof p.music_studio !== "object") {p.music_studio = {booths: [], up: { acoustics: 0, mixing: 0 },};}
  if (!Array.isArray(p.music_studio.booths)) p.music_studio.booths = [];
  if (!p.music_studio.up || typeof p.music_studio.up !== "object") p.music_studio.up = { acoustics: 0, mixing: 0 };
  if (!p.methlab || typeof p.methlab !== "object") {p.methlab = { benches: [], stash: {}, up: {} };}
  if (!Array.isArray(p.methlab.benches)) {p.methlab.benches = [];}
  if (!p.methlab.stash) p.methlab.stash = {};
  if (!p.methlab.up) p.methlab.up = {};
  if (typeof p.methlab.heat !== "number") p.methlab.heat = 0;
  if (typeof p.methlab.heat_reset_at !== "number") p.methlab.heat_reset_at = 0;
  if (!p.mining || typeof p.mining !== "object") {p.mining = { rigs: [], stash: {}, up: {} };}
  if (!Array.isArray(p.mining.rigs)) {p.mining.rigs = [];}
  if (!p.mining.stash) p.mining.stash = {};
  if (!p.mining.up) p.mining.up = {};
  if (typeof p.mining.heat !== "number") p.mining.heat = 0;
  if (typeof p.mining.heat_reset_at !== "number") p.mining.heat_reset_at = 0;
  if (p.area_don === undefined) {if (!p.area_don_cooldown_until || now >= p.area_don_cooldown_until) {p.area_don = spawnAreaDon(p.area_don_defeated_count || 0);} else {p.area_don = null;}}
  if (!Array.isArray(p.big_man_perks)) p.big_man_perks = [];
  if (!p.commodities_held || typeof p.commodities_held !== "object") p.commodities_held = {};
  if (!p.rival_truces || typeof p.rival_truces !== "object") p.rival_truces = {};
  if (!p.turf_control || typeof p.turf_control !== "object") {p.turf_control = { timber_yard: 20, copper_wharf: 15, laterite_pits: 10, lorry_park: 25, neon_zongo: 10 };} else {
    const tc = p.turf_control as Record<string, number>;
    const legacyMap: Record<string, string> = {jamestown_wharf: "timber_yard", tema_port: "copper_wharf", alajo_scrap: "laterite_pits", nima_highway: "lorry_park", osu_strip: "neon_zongo",};
    const defaults: Record<string, number> = {timber_yard: 20, copper_wharf: 15, laterite_pits: 10, lorry_park: 25, neon_zongo: 10,};
    Object.entries(legacyMap).forEach(([oldKey, newKey]) => {if (tc[oldKey] !== undefined && tc[newKey] === undefined) {tc[newKey] = tc[oldKey];} delete tc[oldKey];});
    Object.entries(defaults).forEach(([k, v]) => {if (tc[k] === undefined) tc[k] = v;});
  }
  Object.values(p.hustles).forEach((hs: any) => {if (!hs.lvl || hs.lvl < 1) hs.lvl = 1; if (typeof hs.bank !== "number") hs.bank = 0;});
  if (!Array.isArray(p.robberies)) p.robberies = [];
  if (!Array.isArray(p.trafficking)) p.trafficking = [];
  if (!p.girlfriend || typeof p.girlfriend !== "object") p.girlfriend = { active_id: null, companions: {} };
  if (!p.girlfriend.companions) p.girlfriend.companions = {};
  Object.entries(p.girlfriend.companions).forEach(([gid, comp]: [string, any]) => {
    if (!comp.status) comp.status = "dating";
    if (typeof comp.impress_score !== "number") comp.impress_score = comp.status === "dating" ? 100 : 0;
  });
  if (from < 6) migrateLandV6(p, now);
  if (typeof (p as any).first_business_claimed !== "boolean") (p as any).first_business_claimed = false;
  const hasUnlockedPlot = Array.isArray(p.player_plots) && p.player_plots.some((pl) => pl?.isUnlocked);
  const hasLegacyFrontPlots = Array.isArray(p.player_front_plots) && p.player_front_plots.length > 0;
  const needsLegacyPlotMigration = !hasUnlockedPlot || hasLegacyFrontPlots;
  ensurePlots(p, now * 1000, needsLegacyPlotMigration);
  if (!(p as any).luxury || typeof (p as any).luxury !== "object") (p as any).luxury = {};
  Object.keys((p as any).luxury).forEach((id) => { if (!LUXURY_MAP[id]) delete (p as any).luxury[id]; });
  if (!Array.isArray((p as any).lux_seen)) (p as any).lux_seen = [];
  if (typeof (p as any).lux_rot_seen !== "number") (p as any).lux_rot_seen = -1;
  {
    const L = p as any;
    const obj = (v: any) => v && typeof v === "object" && !Array.isArray(v);
    if (!obj(L.legacy)) L.legacy = { tokens: 0, earned: 0, retires: 0, perks: {} };
    L.legacy.tokens = Math.max(0, Number(L.legacy.tokens) || 0);
    L.legacy.earned = Math.max(0, Number(L.legacy.earned) || 0);
    L.legacy.retires = Math.max(0, Number(L.legacy.retires) || 0);
    if (!obj(L.legacy.perks)) L.legacy.perks = {};
    Object.keys(L.legacy.perks).forEach((k) => { const m = LEGACY_MAP[k]; if (!m) delete L.legacy.perks[k]; else L.legacy.perks[k] = Math.max(0, Math.min(m.max, Number(L.legacy.perks[k]) || 0)); });
    if (!Array.isArray(L.unlocks)) L.unlocks = [];
    if (!obj(L.influence)) L.influence = {};
    Object.keys(L.influence).forEach((k) => (L.influence[k] = Math.max(0, Math.min(INFLUENCE_MAX, Number(L.influence[k]) || 0))));
    if (!obj(L.lieutenants)) L.lieutenants = {};
    if (!obj(L.projects)) L.projects = {};
    if (!obj(L.bests)) L.bests = {};
    L.chips = Math.max(0, Number(L.chips) || 0);
    if (!obj(L.syndicate)) L.syndicate = { day: "", rivals: {}, seized: {} };
    if (!obj(L.front_income_ts)) L.front_income_ts = {};
    Object.keys(p.fronts || {}).forEach((fid) => { if (!Number(L.front_income_ts[fid])) L.front_income_ts[fid] = now; });
    L.street_launder_until = Number(L.street_launder_until) || 0;
    if (L.city && (!obj(L.city.dmg) || !Array.isArray(L.city.claimed))) L.city = null;
    if (!Array.isArray(p.cosmetics)) p.cosmetics = [];
  }
  if (!Number((p as any).med_last)) (p as any).med_last = now;
  (p as any).med_healed = Math.max(0, Number((p as any).med_healed) || 0);
  (p as any).snitch_until = Number((p as any).snitch_until) || 0;
  (p.crew || []).forEach((c) => {
    const j: any = c.injury;
    if (j && (typeof j !== "object" || !INJURY_SEV[j.sev] || !(Number(j.need) > 0))) c.injury = null; else if (j) { j.done = Math.max(0, Math.min(j.need, Number(j.done) || 0)); j.at = Number(j.at) || now; }
  });
  if (!p.boss_stats) {const base = Math.max(5, (p.level || 1) * 2); p.boss_stats = { brains: base, wheels: base, muscle: base + 2, stealth: base };}
  if (!p.rival_relations || typeof p.rival_relations !== "object") p.rival_relations = {};
  RIVALS.forEach((r) => { if (p.rival_relations![r.id] === undefined) p.rival_relations![r.id] = 50; });
  if (!p.rival_launder_caps || typeof p.rival_launder_caps !== "object") p.rival_launder_caps = {};
  RIVALS.forEach((r) => { if (!p.rival_launder_caps![r.id]) p.rival_launder_caps![r.id] = rollRivalLaunderCap(); });
  const todayKey = dayKey(now);
  if (!p.rival_launder_day || typeof p.rival_launder_day !== "object" || p.rival_launder_day.day !== todayKey) {
    p.rival_launder_day = {day: todayKey, active_syndicates: pickDailyLaunderRivals(RIVALS.map((r) => r.id), 3), used: p.rival_launder_day?.day === todayKey ? (p.rival_launder_day.used || {}) : {},};
  } else if (!Array.isArray(p.rival_launder_day.active_syndicates) || p.rival_launder_day.active_syndicates.length === 0) {p.rival_launder_day.active_syndicates = pickDailyLaunderRivals(RIVALS.map((r) => r.id), 3);}
  (p.player_plots || []).forEach((pl) => {if (pl.building === undefined) pl.building = null; if (pl.frontID === undefined) pl.frontID = null;});
  ensurePlots(p);
  if (p.crew_crisis === undefined) p.crew_crisis = null;
  if (!p.crew_crisis_cooldown) p.crew_crisis_cooldown = 0;
  if (!Array.isArray(p.achievements_claimed)) p.achievements_claimed = [];
  if (!Array.isArray(p.achievement_badges)) p.achievement_badges = [];
  {
    const existingBadgeIds = new Set(p.achievement_badges.filter((b) => b?.id).map((b) => b.id));
    for (const achId of p.achievements_claimed) {
      if (existingBadgeIds.has(achId)) continue;
      const ach = ACHIEVEMENTS_CATALOG.find((a) => a.id === achId);
      if (!ach) continue;
      p.achievement_badges.push({
        id: ach.id,
        badge_name: getAchievementBadgeName(ach),
        tier: ach.tier,
        category: ach.category,
        earned_at: Number(p.last_seen || now || 0),
      });
      existingBadgeIds.add(ach.id);
    }
  }
  p.worldSim = ensureWorldSimState(p.worldSim, p, now);
  reconcileCrewAssignments(p, now);
  if (from < SAVE_VERSION) p.version = SAVE_VERSION;
  return p;
}
export function hustleCost(
  h: { cost: number; id?: string },
  lvl: number,
  _now = Date.now() / 1000
) {
  if (h.id === "okada") return 0;
  if (lvl > 0) return Math.ceil(Math.max(1, h.cost) * 5 * Math.pow(HUSTLE_UPGRADE_GROWTH, lvl - 1));
  return Math.max(1, h.cost);
}
export function hustleRate(
  h: { id?: string; income: number; district?: string },
  _lvl: number,
  p?: Player,
  _now = Date.now() / 1000,
  _plotIndex?: number
) {
  let rate = Number(h.income) || 1;
  if (p && h.id) {
    if (p.arrested_until && _now < p.arrested_until) return 0;
    if (_plotIndex !== undefined && topLockedPlotId(p) === _plotIndex) return 0;
    const condFactor = p.hustles?.[h.id] || _plotIndex !== undefined ? conditionPenalty(hustleCond(p, h.id, _plotIndex)) : 1;
    if (condFactor <= 0) return 0;
    if (p.hustles?.[h.id] && seizedBy(p, "hustle", h.id)) return 0;
    if (p.lie_low_until > _now) rate *= 0.5;
    const mgrs = hustleManagers(p, h.id, _plotIndex).filter((cid) => {const c = p.crew.find((x) => x.id === cid); return c && !crewOut(c, _now);});
    if (mgrs.length > 0) {rate *= 1 + mgrs.length * 0.10;}
    rate *= frontTraitHustleMult(p, h.id, mgrs, _now);
    const buffs = aggregateBuffs(p, _now);
    const tier2 = activeTier2Effects(p, _now);
    const studioBonus = (p.upgrades?.studio || 0) * 0.05;
    const streetKingBonus = (p.boss_perks?.street_king || 0) * 0.12;
    const luxIncomeBonus = luxuryEffects(p).income / 100;
    const consumableBonus = (buffs.hustle_income_pct || 0) + (buffs.income_pct || 0);
    const turfBonus = turfZoneBonus(p, "timber_yard", 0.15);
    const distInfBonus = influenceLvl(p, h.district) * INFLUENCE_FX.income;
    const masteryBonus = masteryBonuses(p).passive_income;
    const heroPerks = syndicateHeroPerkBonuses(p, _now);
    const interlinkIncomeBonus = computeEmpireInterlinks(p).hustleIncomePct;
    const incomeMult = 1 + studioBonus + streetKingBonus + luxIncomeBonus + tier2.hustleIncomeBonus + consumableBonus + turfBonus + distInfBonus + masteryBonus + heroPerks.hustleIncomePct + interlinkIncomeBonus;
    const atmoHustleMult = playerAtmosphereMods(p).hustleIncomeMult;
    rate *= incomeMult * cityMods(p).income * globalCityMods(p, _now).incomeMult * atmoHustleMult;
    if (p.worldSim) {
      const hustleDistId = _plotIndex !== undefined ? resolvePlotDistrict(_plotIndex) : ((HUSTLE_TO_DISTRICT[h.id] || "makola") as DistrictId);
      const turfHeatInfo = getDistrictHustleHeatMult(p.worldSim, hustleDistId);
      if (turfHeatInfo.mult < 1) {rate *= turfHeatInfo.mult;}
    }
    rate *= condFactor;
  }
  return Math.max(1, Math.floor(rate));
}
export function getHustleTodayEarned(p: Player, hid: string, now = Date.now() / 1000, plotIndex?: number): number {
  const today = dayKey(now);
  const key = plotIndex !== undefined ? `plot_${plotIndex}` : hid;
  if (p.hustle_daily?.[key]?.day === today) {return p.hustle_daily[key].amount;}
  return 0;
}
export function totalRate(p: Player, now: number) {
  if (p.arrested_until && now < p.arrested_until) return 0;
  let sum = 0;
  (p.player_plots || []).forEach((pl) => {
    if (!pl.isUnlocked || !pl.hustleID) return;
    const h = HUSTLE_MAP[pl.hustleID];
    if (!h) return;
    const lvl = 1;
    const cm = conditionMult(hustleCond(p, pl.hustleID, pl.plotID));
    if (cm <= 0) return;
    if (seizedBy(p, "hustle", pl.hustleID)) return;
    sum += hustleRate(h, lvl, p, now, pl.plotID);
  });
  return sum;
}
export function bestHustleId(p: Player): string | null {
  let best: string | null = null, top = -1;
  Object.entries(p.hustles || {}).forEach(([k, v]: any) => { const h = HUSTLE_MAP[k]; if (!h) return; const r = h.income; if (r > top) { top = r; best = k; } });
  return best;
}
export function offlineCap(p: Player) {return (p.upgrades?.safehouse ? 24 : 12) * H;}
export interface OfflinePlotEarningItem {
  plotID: number;
  streetName: string;
  hustleID: string;
  hustleName: string;
  ratePerMin: number;
  earned: number;
  autoCollected: boolean;
  managersCount: number;
  condition: number;
}
export interface OfflineIncomeSummary {
  from: number;
  to: number;
  elapsedSec: number;
  cappedSec: number;
  capHours: number;
  totalEarned: number;
  autoCollected: number;
  readyToCollect: number;
  plots: OfflinePlotEarningItem[];
}
export function calculateOfflineHustleEarnings(
  p: Player,
  fromSec: number,
  nowSec: number
): OfflineIncomeSummary | null {
  const elapsedSec = Math.max(0, Math.floor(nowSec - fromSec));
  if (elapsedSec < 60) return null;
  if (p.arrested_until && nowSec < p.arrested_until) return null;
  const capSec = offlineCap(p);
  const cappedSec = Math.min(elapsedSec, capSec);
  const capHours = Math.round(capSec / 3600);
  const plots: OfflinePlotEarningItem[] = [];
  let totalEarned = 0;
  let autoCollected = 0;
  let readyToCollect = 0;
  (p.player_plots || []).forEach((pl) => {
    if (!pl || !pl.isUnlocked || !pl.hustleID) return;
    const hid = pl.hustleID;
    const h = HUSTLE_MAP[hid];
    const hs = p.hustles?.[hid];
    if (!h || !hs || hs.paused) return;
    if (seizedBy(p, "hustle", hid)) return;
    const cond = Math.round(hustleCond(p, hid, pl.plotID));
    const cm = conditionMult(cond);
    if (cm <= 0) return;
    const ratePerMin = hustleRate(h, 1, p, nowSec, pl.plotID);
    const mgrs = hustleManagers(p, hid, pl.plotID);
    if (mgrs.length === 0) return;
    const plotCap = legacyRank(p, "uncapped") > 0 && bestHustleId(p) === hid ? elapsedSec : capSec;
    const effSec = Math.max(0, Math.min(elapsedSec, plotCap));
    const earned = Math.max(0, Math.floor(ratePerMin * (effSec / 60)));
    if (earned <= 0) return;
    const isAuto = true;
    totalEarned += earned;
    autoCollected += earned;
    plots.push({
      plotID: pl.plotID,
      streetName: pl.customName || pl.streetName || `Plot ${pl.plotID + 1}`,
      hustleID: hid,
      hustleName: h.name,
      ratePerMin,
      earned,
      autoCollected: isAuto,
      managersCount: mgrs.length,
      condition: cond,
    });
  });
  if (plots.length === 0 || totalEarned <= 0) return null;
  return {from: fromSec, to: nowSec, elapsedSec, cappedSec, capHours, totalEarned, autoCollected, readyToCollect, plots,};
}
function bankAcrossTiers(p: Player, pl: any, h: any, cur: number, next: number, now: number, mins: number, ratePerMin: number): number {
  const hs = p.hustles?.[pl.hustleID];
  if (!hs || hs.paused) return Math.floor(hs?.bank || 0);
  const savedCond = pl.condition;
  const savedEv = p.global_city_event;
  const rateAt = (c: number) => {
    pl.condition = c;
    p.global_city_event = null;
    const r = conditionMult(c) > 0 ? hustleRate(h, 1, p, now, pl.plotID) : 0;
    p.global_city_event = savedEv;
    pl.condition = savedCond;
    return r;
  };
  const windowStart = now - mins * 60;
  const capSecs = legacyRank(p, "uncapped") > 0 && bestHustleId(p) === pl.hustleID ? Infinity : offlineCap(p);
  let budget = Math.max(0, Math.min(now - hs.ts, capSecs)) / 60;
  let total = 0;
  const before = Math.max(0, Math.min(budget, (windowStart - hs.ts) / 60));
  total += rateAt(cur) * before; budget -= before;
  const perMin = ratePerMin;
  const bounds = [CONDITION_THRESHOLDS.pristine, CONDITION_THRESHOLDS.operational, CONDITION_THRESHOLDS.worn] .filter((b) => (perMin < 0 ? b <= cur && b > next : b > cur && b <= next)).sort((a, b) => (perMin < 0 ? b - a : a - b));
  let c = cur, left = Math.min(mins, Math.max(0, (now - Math.max(hs.ts, windowStart)) / 60));
  const inside = (x: number, first: boolean) => (first ? x : x + (perMin < 0 ? -0.0001 : 0.0001));
  let first = true;
  for (const b of [...bounds, next]) {
    if (left <= 0 || budget <= 0) break;
    const seg = perMin !== 0 ? Math.min(left, Math.abs((b - c) / perMin)) : left;
    const use = Math.min(seg, budget);
    total += rateAt(inside(c, first)) * use;
    budget -= use; left -= seg; c = b; first = false;
  }
  if (left > 0 && budget > 0) total += rateAt(next) * Math.min(left, budget);
  return Math.floor(total) + Math.floor(hs.bank || 0);
}
export function accruedPlot(p: Player, plotIndex: number, now: number) {
  if (p.arrested_until && now < p.arrested_until) return 0;
  const pl = (p.player_plots || [])[plotIndex];
  if (!pl || !pl.isUnlocked || !pl.hustleID || pl.building) return 0;
  const hid = pl.hustleID;
  const hs = p.hustles?.[hid];
  if (!hs || hs.paused) return 0;
  const h = HUSTLE_MAP[hid];
  if (!h) return 0;
  const cm = conditionMult(hustleCond(p, hid, plotIndex));
  const baseBank = Math.floor(Number(pl.bank || 0)) + (plotIndex === 0 || !(p.player_plots || []).some((other, idx) => idx < plotIndex && other?.isUnlocked && other?.hustleID === hid) ? Math.floor(Number(hs.bank || 0)) : 0);
  if (cm <= 0) return baseBank;
  if (seizedBy(p, "hustle", hid)) return baseBank;
  if (topLockedPlotId(p) === plotIndex) return baseBank;
  const lastTs = Number(pl.ts || hs.ts || now);
  const secs = Math.max(0, Math.min(now - lastTs, legacyRank(p, "uncapped") > 0 && bestHustleId(p) === hid ? Infinity : offlineCap(p)));
  const mins = secs / 60;
  const rate = hustleRate(h, 1, p, now, plotIndex);
  return Math.floor(rate * mins) + baseBank;
}
export function accrued(p: Player, hid: string, now: number) {
  if (p.arrested_until && now < p.arrested_until) return 0;
  let total = 0;
  (p.player_plots || []).forEach((pl) => {if (pl.isUnlocked && pl.hustleID === hid) {total += accruedPlot(p, pl.plotID, now);}});
  return total > 0 ? total : (p.hustles?.[hid]?.bank || 0);
}
export function frontCost(f: { cost: number; id?: string }, lvl: number) {if (f.id === "chopbar") return 0; return Math.floor(f.cost * Math.pow(1.6, lvl));}
export function frontBuildCrew(f: { tier?: number; build_crew?: number }): number {
  if (typeof f.build_crew === "number" && f.build_crew > 0) return f.build_crew;
  const tier = Number(f.tier || 1);
  if (tier >= 6) return 3;
  if (tier >= 4) return 2;
  return 1;
}
export function frontBuildTime(f: { tier?: number; build_time?: number }): number {
  if (typeof f.build_time === "number" && f.build_time > 0) return f.build_time;
  const tier = Number(f.tier || 1);
  const byTier: Record<number, number> = { 1: 120, 2: 240, 3: 360, 4: 540, 5: 780, 6: 1020, 7: 1260, 8: 1500 };
  return byTier[tier] || 360;
}
export function frontDuration(f: { id?: string; dur: number }, p?: Player, now = Date.now() / 1000) {
  let dur = f.dur;
  if (p && f.id && p.front_assign?.[f.id]) {
    const mgr = p.crew.find((c) => c.id === p.front_assign[f.id]);
    if (mgr && !crewOut(mgr, now)) {
      let speedMult = 1.0;
      if (mgr.front_trait === "chop_master") speedMult -= 0.40;
      if (mgr.front_trait === "night_owl") speedMult -= 0.30;
      if (mgr.front_trait === "fleet_captain" && f.id === "trotro") speedMult -= 0.50;
      if (mgr.front_trait === "grease_monkey" && (f.id === "carwash" || f.id === "spare")) speedMult -= 0.40;
      if (mgr.specialty_biz === f.id) speedMult -= 0.10;
      dur = Math.max(10, Math.floor(dur * Math.max(0.35, speedMult)));
    }
  }
  if (p) {
    const genSpeed = Math.min(1, facilityPerk(p, "generator")) * 0.20;
    const tier2Speed = activeTier2Effects(p, now).launderSpeedBonus;
    const buffSpeed = aggregateBuffs(p, now).launder_speed_pct || 0;
    const wharfSpeed = turfZoneBonus(p, "copper_wharf", 0.20);
    const heroWashSpeed = syndicateHeroPerkBonuses(p, now).washSpeedPct;
    const playerSpeedMult = Math.max(0.25, 1 - genSpeed - tier2Speed - buffSpeed - wharfSpeed - heroWashSpeed);
    dur = Math.max(10, Math.floor(dur * playerSpeedMult));
    if (p.area_don?.archetypeId === "customs_shark" && (f.id === "chopbar" || f.id === "carwash")) {dur = Math.floor(dur * 2);}
    const cityDurMult = Math.max(0.25, cityMods(p).front_dur);
    const globalDurMult = Math.max(0.25, globalCityMods(p, now).frontDurMult);
    dur = Math.max(10, Math.floor(dur * cityDurMult * globalDurMult));
  }
  return dur;
}
export function frontCapacity(p: Player, f: { id?: string; cap: number }, _lvl: number) {
  let cap = Math.floor(f.cap);
  const trotroBonus = (p.upgrades?.trotro || 0) * 0.10;
  const fDist = f.id ? (frontDistrictId(p, f.id) || FRONT_DISTRICT[f.id]) : undefined;
  const infCapBonus = influenceLvl(p, fDist) * INFLUENCE_FX.front_cap;
  const tier2CapBonus = activeTier2Effects(p).frontCapBonus;
  const heroCapBonus = syndicateHeroPerkBonuses(p).frontCapPct;
  const interlinkCapBonus = computeEmpireInterlinks(p).frontCapPct;
  let capBonus = trotroBonus + infCapBonus + tier2CapBonus + heroCapBonus + interlinkCapBonus;
  if (f.id && p.front_assign?.[f.id]) {
    const mgr = p.crew.find((c) => c.id === p.front_assign[f.id]);
    if (mgr && !crewOut(mgr)) {
      if (mgr.front_trait === "bookkeeper") capBonus += 0.40;
      if (mgr.front_trait === "night_owl") capBonus += 0.35;
      if (mgr.front_trait === "high_society" && f.id === "club") capBonus += 0.60;
      if (mgr.front_trait === "grease_monkey" && (f.id === "spare" || f.id === "carwash")) capBonus += 0.50;
      if (mgr.front_trait === "chop_master" && FOOD_FRONT_IDS.has(f.id)) capBonus += 0.30;
      if (mgr.specialty_biz === f.id) capBonus += 0.15;
      if ((mgr.morale ?? 85) >= 80) capBonus += 0.10;
    }
  }
  cap = Math.floor(cap * (1 + capBonus) * cityMods(p).launder_cap);
  if (f.id && p.fronts?.[f.id]) cap = Math.floor(cap * conditionPenalty(frontCond(p, f.id)));
  return cap;
}
export function heatStars(heat: number): number {
  const h = Math.max(0, Math.min(100, Number(heat) || 0));
  if (h <= 0) return 0;
  return Math.min(5, Math.ceil(h / 20));
}
export function heatTier(heat: number) {return Math.max(1, heatStars(heat));}
function coolWorldSimDistrictHeat(p: Player, drop: number) {
  if (!p.worldSim?.districts || drop <= 0) return;
  const distDrop = Math.max(1, Math.round(drop * 0.6));
  Object.values(p.worldSim.districts).forEach((wd: any) => {if (wd && wd.controllerId === "player") {wd.heat = Math.max(0, (wd.heat || 0) - distDrop); if (wd.heat < 50) wd.isLockdown = false;}});
}
export function launderFee(heat: number, p?: Player, fid?: string, now = Date.now() / 1000) {
  let fee = 0.06 + 0.025 * (heatTier(heat) - 1);
  if (p) {
    if (fid && p.front_assign?.[fid]) {
      const mgr = p.crew.find((c) => c.id === p.front_assign[fid]);
      if (mgr && !crewOut(mgr, now)) {
        if (mgr.front_trait === "bookkeeper") fee -= 0.04;
        if (mgr.front_trait === "smooth_talker") fee -= 0.06;
        if (mgr.front_trait === "high_society") fee -= 0.04;
        if (mgr.specialty_biz === fid) fee -= 0.02;
      }
    }
    const negotiatorCut = (p.boss_perks?.negotiator || 0) * 0.02;
    const luxCut = luxuryEffects(p).launder / 100;
    const tier2Cut = activeTier2Effects(p, now).feeReduce;
    const buffDelta = aggregateBuffs(p, now).launder_fee_pct || 0;
    const respectCut = respectFeeCut(p);
    const heroFeeCut = syndicateHeroPerkBonuses(p, now).feeCut;
    const interlinkFeeCut = computeEmpireInterlinks(p).launderFeeCut;
    fee = fee - negotiatorCut - luxCut - tier2Cut - respectCut - heroFeeCut - interlinkFeeCut + buffDelta;
    const masteryEff = masteryBonuses(p).launder_eff;
    if (masteryEff > 0 && fee > 0) {fee = fee * (1 - masteryEff);}
    const eraFeeMult = Math.max(0.5, getEraModifiers(p.worldSim?.era?.eraId).launderFeeMult);
    fee = Math.max(0.02, Math.min(0.65, fee * eraFeeMult));
  }
  return Number(fee.toFixed(3));
}
export function vaultCap(p: Player) {
  const facilityLevel = p.facilities?.vault || 0;
  const legacyLevel = p.upgrades?.vault || 0;
  const eff = facilityLevel > 0 ? conditionPenalty(facilityCond(p, "vault")) : 1;
  const legacyCap = legacyLevel <= 3 ? VAULT_CAP_PER_LEVEL * legacyLevel : VAULT_CAP_PER_LEVEL * 3 + Math.floor(15000 * (Math.pow(1.42, legacyLevel - 3) - 1) / 0.42);
  const baseCap = VAULT_BASE_CAP + legacyCap + Math.floor(25000 * facilityLevel * eff) + activeTier2Effects(p).vaultBoost;
  const heroVaultMult = 1 + syndicateHeroPerkBonuses(p).vaultCapPct + getPrestigeLegacyBonuses(p).vaultCapPct;
  return Math.floor(baseCap * heroVaultMult);
}
export function vaultUpgradeCost(lvl: number) {return Math.floor(UPGRADES.vault.cost * Math.pow(VAULT_COST_GROWTH, lvl));}
export function facilityUpgradeCost(fid: string, lvl: number, p?: Player) {
  const fac = MANSION_FACILITIES[fid];
  const gd = fid === "vault" ? VAULT_COST_GROWTH : 1.7;
  const baseClean = fid === "vault" ? 5000 : Math.max(35000, fac?.base_cost_clean || fac?.base_cost_dirty || 35000);
  let cost = Math.floor(baseClean * Math.pow(gd, lvl));
  if (p) {
    const negotiatorRank = p.boss_perks?.negotiator || 0;
    if (negotiatorRank > 0) {cost = Math.floor(cost * (1 - negotiatorRank * 0.03));}
    if (p.big_man_perks?.includes("forex_bureau") || p.big_man_perks?.includes("trotro_union")) {cost = Math.floor(cost * 0.95);}
    if (facilityPerk(p, "generator") > 0) {cost = Math.floor(cost * 0.95);}
  }
  return {dirty: 0, clean: cost,};
}
export const TRAIT_FX = {
  iron_jaw_def: 1.25,            // +25% melee defense
  glass_jaw_def: 1 / 1.2,        // takes 20% more damage -> effective defence / 1.2
  tactician_squad_def: 1.15,     // +15% squad defense bonus (whole squad, once)
  heavy_hitter_atk: 1.135 / 1.1, // +35% critical melee damage: 1 + 0.2*0.5*1.35 vs 1 + 0.2*0.5
  deadeye_atk: 1.12 / 1.1,       // +20% (relative) ranged crit chance: 1 + 0.24*0.5 vs 1 + 0.2*0.5
  quick_draw_atk: 1 + 0.25 * 0.5,       // +25% reload & shooting speed on the firearm half of attacks
  slow_reloader_atk: 1 / (1 + 0.25 * 0.5), // reload actions take 25% longer
  ghost_step_heat: 0.8,          // -20% heat generated on operations
  loose_cannon_heat: 1.25,       // +25% police heat
  big_mouth_heat: 1.25,          // flaw: extra heat on heists
  lead_foot_detect_pct: 5,       // enemies notice ambush faster: -5 success points per Lead Foot on a heist (-8 on quiet)
  gold_hound_loot: 0.15,         // +15% cash loot recovered on heists & hits
  street_medic_heal: 1.5,        // 50% faster natural injury recovery
  loudmouth_retaliation: 1.15,   // +15% chance to trigger rival retaliation
  lazy_bones_xp: 0.75,           // flaw: learns 25% slower
  greedy_eyes_wage: 1.2,         // demands +20% higher daily wage
} as const;
const TRAIT_REQ = [5, 18, 30];
export function frontTraitHustleMult(p: Player, hid: string, plotMgrs?: string[], now = Date.now() / 1000): number {
  const ids = new Set<string>(plotMgrs ?? []);
  if (plotMgrs === undefined) {const a = (p as any).hustle_assign?.[hid]; if (a) ids.add(a);}
  let m = 1;
  let hasOwnPlug = false;
  ids.forEach((cid) => {
    const c = p.crew.find((x) => x.id === cid); if (!c || !c.front_trait || crewOut(c, now)) return;
    switch (c.front_trait) {
      case "hustle_plug": m *= 1.35; hasOwnPlug = true; break;
      case "tech_whiz": if (hid === "phones" || hid === "momo") m *= 1.40; break;
      case "customs_insider": if (hid === "container" || hid === "port_cartel") m *= 1.45; break;
      case "loan_shark": m *= 1.35 * 1.10; break;
      case "fuel_siphoner": if (hid === "fuel") m *= 1.50; break;
      case "chop_master": if (FOOD_HUSTLE_IDS.has(hid)) m *= 1.25; break;
      case "fleet_captain": if (TRANSIT_HUSTLE_IDS.has(hid)) m *= 1.50; break;
    }
  });
  if (!hasOwnPlug) {
    const targetDist = HUSTLE_MAP[hid]?.district;
    if (targetDist) {
      const hasDistrictPlug = (p.player_plots || []).some((pl) => {
        if (!pl.isUnlocked || !pl.hustleID || HUSTLE_MAP[pl.hustleID]?.district !== targetDist) return false;
        const pMgrs = hustleManagers(p, pl.hustleID, pl.plotID);
        return pMgrs.some((cid) => {const cr = p.crew.find((x) => x.id === cid); return cr && !crewOut(cr, now) && cr.front_trait === "hustle_plug";});
      }) || Object.entries((p as any).hustle_assign || {}).some(([otherHid, cid]) => {
        if (HUSTLE_MAP[otherHid]?.district !== targetDist) return false;
        const cr = p.crew.find((x) => x.id === cid);
        return cr && !crewOut(cr, now) && cr.front_trait === "hustle_plug";
      });
      if (hasDistrictPlug) m *= 1.15;
    }
  }
  return m;
}
function hustleHasFrontTrait(p: Player, hid: string, trait: string, plotMgrs?: string[]): boolean {
  const ids = new Set<string>(plotMgrs ?? (p.player_plots || []).filter((pl) => pl.hustleID === hid).flatMap((pl) => p.plot_hustle_managers?.[pl.plotID] || []));
  const a = (p as any).hustle_assign?.[hid]; if (a) ids.add(a);
  for (const cid of ids) { const c = p.crew.find((x) => x.id === cid); if (c?.front_trait === trait) return true; }
  return false;
}
export function frontTraitHeatMult(p: Player, hid: string, plotMgrs?: string[]): number {return (hid === "container" || hid === "port_cartel") && hustleHasFrontTrait(p, hid, "customs_insider", plotMgrs) ? 0.5 : 1;}
export function fuelNoWaste(p: Player, hid: string, plotMgrs?: string[]): boolean {return hid === "fuel" && hustleHasFrontTrait(p, hid, "fuel_siphoner", plotMgrs);}
export interface BossHeistOddsFactor {
  bossStealth: number;
  bossMuscle: number;
  stealthBonus: number;
  muscleBonus: number;
  totalBonus: number;
  totalBonusPct: number;
  stealthBonusPct: number;
  muscleBonusPct: number;
  biasDesc: string;
}
export function bossHeistFactor(p: Player, approach = "balanced"): BossHeistOddsFactor {
  const eff = typeof bossEffectiveStats === "function" ? bossEffectiveStats(p)?.effective : null;
  const raw = p?.boss_stats || { brains: 5, wheels: 5, muscle: 7, stealth: 5 };
  const bossStealth = Math.max(1, Number(eff?.stealth ?? raw.stealth ?? 5));
  const bossMuscle = Math.max(1, Number(eff?.muscle ?? raw.muscle ?? 7));
  const stealthDelta = bossStealth - 5;
  const muscleDelta = bossMuscle - 7;
  let stealthWeight = 0.0045;
  let muscleWeight = 0.0045;
  let biasDesc = "Balanced: Equal Stealth & Muscle scaling";
  const ap = String(approach || "balanced").toLowerCase();
  if (ap === "quiet" || ap === "stealth") {
    stealthWeight = 0.007;
    muscleWeight = 0.002;
    biasDesc = "Quiet: Heavy Stealth scaling (3.5x)";
  } else if (ap === "loud" || ap === "aggressive") {
    stealthWeight = 0.002;
    muscleWeight = 0.007;
    biasDesc = "Loud: Heavy Muscle scaling (3.5x)";
  }
  const stealthBonus = Math.max(-0.06, Math.min(0.25, stealthDelta * stealthWeight));
  const muscleBonus = Math.max(-0.06, Math.min(0.25, muscleDelta * muscleWeight));
  const totalBonus = Math.max(-0.10, Math.min(0.40, stealthBonus + muscleBonus));
  return {
    bossStealth,
    bossMuscle,
    stealthBonus,
    muscleBonus,
    totalBonus,
    totalBonusPct: Math.round(totalBonus * 100),
    stealthBonusPct: Math.round(stealthBonus * 100),
    muscleBonusPct: Math.round(muscleBonus * 100),
    biasDesc,
  };
}
export function heistChance(p: Player, tpl: any, sel: Record<string, string>, approach = "balanced", prep: string[] = [], now = Date.now() / 1000): number {
  const d: any = calcDerived(p, now);
  const ROLE_ARCH_L: Record<string, string> = { Hacker: "hacker", Driver: "driver", Enforcer: "enforcer", Infiltrator: "infiltrator" };
  let score = 0;
  let inspBonus = 0;
  let pitchBonus = 0;
  Object.entries(sel || {}).forEach(([slotKey, cid]) => {
    const role = slotKey.split("::")[1] || slotKey;
    const baseRole = role.split(" ")[0];
    const c = p.crew.find((x) => x.id === cid); if (!c) return;
    const statKey = ROLES[baseRole] || "muscle";
    let sc = ((d?.crew_eff?.[cid as string]?.[statKey]) ?? ((c.stats as any)?.[statKey] || 5)) * 3 + c.lvl * 2 + (d?.crew_wpow?.[cid as string] || 0) * 0.5;
    if (c.arch === ROLE_ARCH_L[baseRole]) sc *= 1.25;
    score += sc;
    if ((c.inspiration ?? 60) >= 70) inspBonus += 0.03;
    if (c.active_request?.kind === "heist" && c.active_request.heist_id === tpl?.id) {pitchBonus = Math.max(pitchBonus, (c.active_request.bonus_odds_pct || 8) / 100);}
  });
  const ap = HEIST_APPROACHES[approach] || HEIST_APPROACHES.balanced;
  const owned = BLACK_MARKET.filter((i) => i.kind === "heist_boost" && (p.inv?.[i.id] || 0) > 0);
  const bossOdds = bossHeistFactor(p, approach);
  const tier2 = activeTier2Effects(p, now);
  const turfRepBonus = turfHeistBonus(p, p.district);
  const heroPerks = syndicateHeroPerkBonuses(p, now);
  const synRoster = evaluateCrewSynergies(p.crew, now);
  const atmoMods = playerAtmosphereMods(p);
  const crewPerkOdds = Object.values(sel || {}).reduce((acc, cid) => {
    const c = p.crew.find((x) => x.id === cid);
    return acc + (c ? getCrewPerkTotals(c).heistOddsPct / 100 : 0);
  }, 0);
  score += tier2.crewHeistStealth * 3 * Object.keys(sel || {}).length;
  const boost = (ap.chance || 0) + (prep.includes("intel") ? 0.12 : 0) + owned.reduce((acc, i) => acc + i.value, 0) + tier2.heistSuccessBonus + heroPerks.heistOddsPct + synRoster.totals.heistOddsPct + globalCityMods(p, now).heistRiskShift / 100 + bossOdds.totalBonus + Math.min(0.12, inspBonus) + pitchBonus + (turfRepBonus.chanceBonusPct || 0) / 100 + atmoMods.heistOddsDeltaPct / 100 + crewPerkOdds;
  const seed = (tpl.id + p.level + p.xp).split("").reduce((a: number, b: string) => (a << 5) - a + b.charCodeAt(0), 0);
  const base = 0.4 + (-0.05 - Math.abs(seed % 15) / 100);
  const rawPct = Math.round(Math.max(0.1, Math.min(0.95, base + (score / tpl.diff - 1) * 0.6 + boost)) * 100);
  const leadFootPenalty = Object.values(sel || {}).reduce((n, cid) => {
    const c = p.crew.find((x) => x.id === cid);
    return n + (hasTrait(c, "lead_foot_clumsy") ? (approach === "quiet" ? 8 : TRAIT_FX.lead_foot_detect_pct) : 0);
  }, 0);
  return Math.max(5, Math.min(95, rawPct - leadFootPenalty));
}
export interface HeistDailyRepeatInfo {
  day: string;
  runsToday: number;
  isDailyRepeat: boolean;
  durMult: number;
  heatMult: number;
}
export function getHeistDailyRepeatInfo(p: Player | null | undefined, heistId: string, now = Date.now() / 1000): HeistDailyRepeatInfo {
  const today = dayKey(now);
  const runsToday = p?.heist_daily_runs?.day === today ? Math.max(0, Math.floor(Number(p.heist_daily_runs.counts?.[heistId] || 0))) : 0;
  const isDailyRepeat = runsToday >= 1;
  return {
    day: today,
    runsToday,
    isDailyRepeat,
    durMult: isDailyRepeat ? 1.5 : 1,
    heatMult: isDailyRepeat ? 2 : 1,
  };
}
export function recordHeistDailyRun(p: Player, heistId: string, now = Date.now() / 1000): HeistDailyRepeatInfo {
  const today = dayKey(now);
  if (!p.heist_daily_runs || p.heist_daily_runs.day !== today) {
    p.heist_daily_runs = { day: today, counts: {} };
  }
  if (!p.heist_daily_runs.counts || typeof p.heist_daily_runs.counts !== "object") {
    p.heist_daily_runs.counts = {};
  }
  const prev = Math.max(0, Math.floor(Number(p.heist_daily_runs.counts[heistId] || 0)));
  p.heist_daily_runs.counts[heistId] = prev + 1;
  return getHeistDailyRepeatInfo(p, heistId, now);
}
export function heistPlanPreview(p: Player, tpl: any, sel: Record<string, string>, approach = "balanced", prep: string[] = [], now = Date.now() / 1000) {
  const prepArr = Array.isArray(prep) ? prep : [];
  const ap = HEIST_APPROACHES[approach] || HEIST_APPROACHES.balanced;
  const generatorLvl = (p.facilities?.generator || 0) * Math.min(1, facilityPerk(p, "generator"));
  const buffs = aggregateBuffs(p, now);
  const tier2Heist = activeTier2Effects(p, now);
  const heroHeist = syndicateHeroPerkBonuses(p, now);
  const syn = evaluateCrewSynergies(p.crew, now);
  const speedBuff = buffs.heist_speed_pct || 0;
  const repeatInfo = getHeistDailyRepeatInfo(p, tpl?.id || "", now);
  const baseDurSeconds = Math.max(
    15,
    Math.floor(tpl.dur * Math.max(0.25, 1 - 0.05 * (p.upgrades?.okada || 0) - generatorLvl * 0.05 - speedBuff - (buffs.heist_speed_reduction || 0) - tier2Heist.heistSpeedBonus - heroHeist.heistSpeedPct - syn.totals.heistSpeedPct) * ap.dur * (prepArr.includes("getaway") ? 0.7 : 1))
  );
  const durSeconds = Math.max(15, Math.round(baseDurSeconds * repeatInfo.durMult));
  const crewList = Object.values(sel || {}) .map((cid) => p.crew.find((x) => x.id === cid)) .filter(Boolean) as CrewMember[];
  const crewPerkHeatMult = crewList.reduce((acc, c) => acc * getCrewPerkTotals(c).heatMult, 1);
  const atmoHeatMult = playerAtmosphereMods(p).heistHeatMult;
  const turfRepBonus = turfHeistBonus(p, p.district);
  const rawBaseHeat = Math.max(0, Math.round(tpl.heat * ap.heat * crewHeatMult(crewList) * crewPerkHeatMult * atmoHeatMult * (1 - tier2Heist.heistHeatReduce) * (1 - syn.totals.heistHeatReducePct) * turfRepBonus.heatMult));
  const baseHeat = Math.max(0, Math.round(rawBaseHeat * repeatInfo.heatMult));
  const heatRed = Math.min(0.95, buffs.heist_heat_reduction || 0);
  const effectiveHeat = Math.max(0, Math.round(baseHeat * (1 - heatRed)));
  const baseReward = Math.floor(tpl.reward * (1 + 0.08 * p.level) * ap.reward);
  const infMult = 1 + Math.min(1, luxuryEffects(p).influence * 0.005);
  const rewardBoost = 1 + (buffs.heist_reward_pct || 0) + heroHeist.heistPayoutPct + syn.totals.heistPayoutPct;
  const masteryHeistMult = 1 + masteryBonuses(p).heist_mult;
  let payoutEst = Math.floor(baseReward * infMult * respectHeistMult(p) * rewardBoost * turfRepBonus.payoutMult * masteryHeistMult);
  if (p.big_man_perks?.includes("bullion_ambush")) payoutEst = Math.floor(payoutEst * 1.25);
  if (crewList.some((c) => hasTrait(c, "gold_hound"))) payoutEst = Math.floor(payoutEst * (1 + TRAIT_FX.gold_hound_loot));
  if (p.area_don?.tacticId === "depot_monopoly") payoutEst = Math.floor(payoutEst * 0.75);
  const activeHeistBuffs = (p.active_consumable_buffs || []).filter((b) => b.expires_at > now && (b.category === "heist_boost" || b.category === "heist_heat" || b.category === "heist_speed"));
  return {
    pct: heistChance(p, tpl, sel, approach, prepArr, now),
    durSeconds,
    baseDurSeconds,
    baseHeat,
    heat: effectiveHeat,
    baseReward,
    payoutEst,
    turfPayoutPct: Math.round((turfRepBonus.payoutMult - 1) * 100),
    activeHeistBuffs,
    synergyBonusPct: Math.round(syn.totals.heistPayoutPct * 100),
    isDailyRepeat: repeatInfo.isDailyRepeat,
    runsToday: repeatInfo.runsToday,
    durMult: repeatInfo.durMult,
    heatMult: repeatInfo.heatMult,
  };
}
export function applyServerCredit(p: Player, kind: "rent", amount: number) {
  const sc = ((p as any).server_credits ||= {});
  sc[kind] = Math.min(MAX_RENT_CLAIM, Math.max(0, Math.floor(Number(sc[kind]) || 0) + Math.max(0, Math.floor(Number(amount) || 0))));
}
export const PVP_LOOT_CAP = 150000;
export const MAX_RENT_CLAIM = 5_000_000;
export function hasTrait(c: any, tid: string): boolean {
  if (!c || !Array.isArray(c.traits)) return false;
  const idx = c.traits.indexOf(tid);
  return idx >= 0 && (c.lvl || 1) >= (TRAIT_REQ[idx] ?? 30);
}
export function hasFlaw(c: any, fid: string): boolean { return !!c && c.flaw === fid; }
export function traitAtkMult(c: any): number {
  let m = 1;
  if (hasTrait(c, "heavy_hitter")) m *= TRAIT_FX.heavy_hitter_atk;
  if (hasTrait(c, "deadeye")) m *= TRAIT_FX.deadeye_atk;
  if (hasTrait(c, "quick_draw")) m *= TRAIT_FX.quick_draw_atk;
  if (hasTrait(c, "slow_reloader")) m *= TRAIT_FX.slow_reloader_atk;
  m *= getCrewPerkTotals(c).atkMult;
  return m;
}
export function traitDefMult(c: any): number {
  let m = 1;
  if (hasTrait(c, "iron_jaw")) m *= TRAIT_FX.iron_jaw_def;
  if (hasTrait(c, "glass_jaw")) m *= TRAIT_FX.glass_jaw_def;
  m *= getCrewPerkTotals(c).defMult;
  return m;
}
export function crewHeatMult(crew: any[]): number {
  let m = 1;
  (crew || []).forEach((c) => {
    if (hasTrait(c, "ghost_step")) m *= TRAIT_FX.ghost_step_heat;
    if (hasTrait(c, "loose_cannon")) m *= TRAIT_FX.loose_cannon_heat;
    if (hasFlaw(c, "big_mouth")) m *= TRAIT_FX.big_mouth_heat;
  });
  return Math.max(0.5, Math.min(2, m));
}
export function crewXpGain(c: any, amt: number, p?: Player): number {
  const inspMult = (c?.inspiration ?? 60) >= 70 ? 1.25 : 1.0;
  const tier2XpMult = 1 + activeTier2Effects(p).crewXpBonus + syndicateHeroPerkBonuses(p).crewXpPct;
  const raw = round2(amt * inspMult * tier2XpMult);
  return hasFlaw(c, "lazy_bones") ? round2(raw * TRAIT_FX.lazy_bones_xp) : raw;
}
export interface CrewCombatXpResult {
  crewId: string;
  crewName: string;
  xpGained: number;
  leveledUp: boolean;
  levelsGained: number;
  newLvl: number;
  newXp: number;
  xpNeeded: number;
  isDojo: boolean;
}
export function awardCrewCombatXp(
  p: Player,
  crewId: string | null | undefined,
  opts: { won?: boolean; isDraw?: boolean; enemyPower?: number; roundsPlayed?: number; isDojo?: boolean } = {}
): CrewCombatXpResult | null {
  if (!p || !crewId || crewId === "boss") return null;
  const c = (p.crew || []).find((m) => m.id === crewId);
  if (!c) return null;
  const curLvl = Math.max(1, Math.floor(Number(c.lvl || 1)));
  const curXp = Math.max(0, Number.isFinite(Number(c.xp)) ? Number(c.xp) : 0);
  if (opts.isDojo) {
    return {
      crewId: c.id,
      crewName: c.name,
      xpGained: 0,
      leveledUp: false,
      levelsGained: 0,
      newLvl: curLvl,
      newXp: round2(curXp),
      xpNeeded: 30 * curLvl,
      isDojo: true,
    };
  }
  const base = opts.won ? 32 : opts.isDraw ? 18 : 14;
  const enemyPow = Math.max(0, Number.isFinite(Number(opts.enemyPower)) ? Number(opts.enemyPower) : 0);
  const diffBonus = Math.min(48, Math.floor(enemyPow * 0.14));
  const roundsBonus = Math.min(18, Math.max(0, Math.floor(Number(opts.roundsPlayed || 1))) * 2);
  const xpGained = Math.max(1, Math.round(crewXpGain(c, base + diffBonus + roundsBonus, p)));
  c.lvl = curLvl;
  c.xp = round2(curXp + xpGained);
  let levelsGained = 0;
  while (c.xp >= 30 * c.lvl) {
    c.xp = round2(c.xp - 30 * c.lvl);
    c.lvl += 1;
    levelsGained += 1;
    syncCrewProgression(c);
  }
  return {
    crewId: c.id,
    crewName: c.name,
    xpGained,
    leveledUp: levelsGained > 0,
    levelsGained,
    newLvl: c.lvl,
    newXp: round2(c.xp),
    xpNeeded: 30 * c.lvl,
    isDojo: false,
  };
}
export function awardCrewCarChaseXp(
  p: Player,
  crewId: string | null | undefined,
  rawXp: number
): CrewCombatXpResult | null {
  if (!p || !crewId || crewId === "boss" || crewId === "__boss__") return null;
  const c = (p.crew || []).find((m) => m.id === crewId);
  if (!c) return null;
  const curLvl = Math.max(1, Math.floor(Number(c.lvl || 1)));
  const curXp = Math.max(0, Number.isFinite(Number(c.xp)) ? Number(c.xp) : 0);
  const clampedRaw = Math.min(250, Math.max(1, Math.round(Number(rawXp || 0))));
  const xpGained = Math.max(1, Math.round(crewXpGain(c, clampedRaw, p)));
  c.lvl = curLvl;
  c.xp = round2(curXp + xpGained);
  let levelsGained = 0;
  while (c.xp >= 30 * c.lvl) {
    c.xp = round2(c.xp - 30 * c.lvl);
    c.lvl += 1;
    levelsGained += 1;
    syncCrewProgression(c);
  }
  return {
    crewId: c.id,
    crewName: c.name,
    xpGained,
    leveledUp: levelsGained > 0,
    levelsGained,
    newLvl: c.lvl,
    newXp: round2(c.xp),
    xpNeeded: 30 * c.lvl,
    isDojo: false,
  };
}
function resolveCrewGearItem(p: Player, c: CrewMember | undefined, uid: string): any {
  const fromPlayer = p.gear?.find((g) => g.uid === uid);
  if (fromPlayer) return fromPlayer;
  const fromInitial = (c as any)?.initial_gear?.find((g: any) => g.uid === uid);
  if (fromInitial) return fromInitial;
  if (GEAR_MAP[uid]) return { uid, id: uid, lvl: 0, source: "shop" };
  return null;
}
export function crewStat(c: CrewMember, stat: string, p: Player) {
  let val = c.stats[stat] || 0;
  const strength = STRENGTHS.find((s) => s.id === c.strength);
  if (strength && strength.stat === stat) val += strength.mod;
  const flaw = FLAWS.find((f) => f.id === c.flaw);
  if (flaw && (flaw as any).stat === stat) val += (flaw as any).mod;
  (c.traits || []).forEach((tid, idx) => {
    const req = idx === 0 ? 5 : idx === 1 ? 18 : 30;
    if ((c.lvl || 1) >= req) {const t = CREW_TRAITS.find((x) => x.id === tid); if (t && t.statBonus && t.statBonus[stat]) {val += t.statBonus[stat];}}
  });
  Object.values(c.loadout || {}).forEach((uid) => {
    const gi = resolveCrewGearItem(p, c, uid);
    const def = gi && GEAR_MAP[gi.id];
    if (def) {
      if (def.stat === stat) val += (def.mod || 0) + (gi.lvl || 0);
      if (def.effects && def.effects[stat]) val += def.effects[stat];
      if ((def as any).tier && stat === "muscle") val += (def as any).tier;
    }
    const t2 = gi?.tier2 ? TIER2_CATEGORIES[gi.tier2] : null;
    if (t2) {if (t2.stat_bonus?.stat === stat) val += t2.stat_bonus.mod || 0; if (t2.effect === "all_stats") val += t2.bonus || 0;}
    const fMod = gi?.forge_mod as WeaponForgeMod | undefined;
    if (fMod?.statBonuses && Number(fMod.statBonuses[stat as keyof typeof fMod.statBonuses] || 0) > 0) {
      val += Number(fMod.statBonuses[stat as keyof typeof fMod.statBonuses] || 0);
    }
  });
  const perkStatBonus = getCrewPerkTotals(c).statBonuses[stat as "muscle" | "wheels" | "brains" | "stealth"] || 0;
  val += perkStatBonus;
  if (p.boss_perks?.commander) {val += p.boss_perks.commander;}
  const morale = c.morale !== undefined ? c.morale : 85;
  if (morale < 40) {val = Math.max(1, Math.floor(val * 0.75));} else if (morale >= 80) {val = Math.floor(val * 1.15);}
  return Math.min(CREW_STAT_MAX, Math.max(1, val));
}
const WEAPON_SLOT_SET = new Set<string>(WEAPON_SLOTS);
const CLOTHING_SLOT_SET = new Set<string>(CLOTHING_SLOTS);
export function isWeaponSlot(slot?: string | null): boolean {return Boolean(slot && WEAPON_SLOT_SET.has(slot));}
export function isClothingSlot(slot?: string | null): boolean {return Boolean(slot && CLOTHING_SLOT_SET.has(slot));}
export function gearItemPower(def: any, gi?: any, foundryMult = 1): number {
  if (!def) return 0;
  const isWep = isWeaponSlot(def.slot);
  if (!isWep && !(def.effects && def.effects.power)) return 0;
  let basePow = isWep
    ? (def.power || 0) + (gi?.lvl || 0) * 2 + (def.tier ? def.tier * 15 : 0)
    : 0;
  if (def.effects && def.effects.power) {basePow += def.effects.power;}
  const fMod = gi?.forge_mod as WeaponForgeMod | undefined;
  if (isWep && fMod && Number(fMod.bonusPower || 0) > 0) {basePow += Number(fMod.bonusPower || 0);}
  if (isWep && gi?.source === "workshop") {basePow *= foundryMult;}
  return Math.round(basePow);
}
export function gearItemDefense(def: any, gi?: any): number {
  if (!def) return 0;
  const isCloth = isClothingSlot(def.slot);
  if (!isCloth && !def.defense && !(def.effects && def.effects.defense)) return 0;
  let baseDef = Number(def.defense || 0);
  if (isCloth) {
    if (baseDef <= 0) {
      baseDef = def.rarity === "legendary" ? 20 : def.rarity === "rare" ? 10 : 5;
    }
    baseDef += (gi?.lvl || 0) * 2 + (def.tier ? def.tier * 10 : 0);
    if (gi?.tier2) baseDef += 6;
  }
  if (def.effects && def.effects.defense) {baseDef += Number(def.effects.defense || 0);}
  return Math.round(baseDef);
}
export function loadoutPower(p: Player, loadout?: Record<string, string>, crew?: CrewMember) {
  if (!loadout) return 0;
  let pow = 0;
  const foundryLvl = p.workshop?.up?.foundry || p.workshop?.up?.weapon_quality || 0;
  const foundryMult = 1 + foundryLvl * 0.05;
  Object.values(loadout).forEach((uid) => {
    const gi = resolveCrewGearItem(p, crew, uid);
    const def = gi && GEAR_MAP[gi.id];
    if (def) {pow += gearItemPower(def, gi, foundryMult);}
  });
  return pow;
}
export function loadoutDefense(p: Player, loadout?: Record<string, string>, crew?: CrewMember) {
  if (!loadout) return 0;
  let defTotal = 0;
  Object.values(loadout).forEach((uid) => {
    const gi = resolveCrewGearItem(p, crew, uid);
    const def = gi && GEAR_MAP[gi.id];
    if (def) {defTotal += gearItemDefense(def, gi);}
  });
  return defTotal;
}
export interface BossStatBreakdown {
  base: Record<"muscle" | "brains" | "wheels" | "stealth", number>;
  gear: Record<"muscle" | "brains" | "wheels" | "stealth", number>;
  perks: Record<"muscle" | "brains" | "wheels" | "stealth", number>;
  effective: Record<"muscle" | "brains" | "wheels" | "stealth", number>;
  recommended: Record<"muscle" | "brains" | "wheels" | "stealth", number>;
  totalEffective: number;
  totalRecommended: number;
}
export function recommendedBossStats(p: Player): Record<"muscle" | "brains" | "wheels" | "stealth", number> {
  const lvl = Math.max(1, Number(p?.level || 1));
  const baseTarget = Math.min(100, 5 + lvl * 2);
  const dist = String(p?.district || "dockside");
  return {
    muscle: Math.min(100, baseTarget + (dist === "dockside" || dist === "zongo" ? 2 : 0)),
    brains: Math.min(100, baseTarget + (dist === "osu" || dist === "hills" || dist === "cantonments" ? 2 : 0)),
    wheels: Math.min(100, baseTarget + (dist === "market" || dist === "kejetia" || dist === "circle" ? 2 : 0)),
    stealth: Math.min(100, baseTarget + (dist === "zongo" || dist === "osu" ? 1 : 0)),
  };
}
export function bossEffectiveStats(p: Player): BossStatBreakdown {
  const raw = p?.boss_stats || { brains: 5, wheels: 5, muscle: 7, stealth: 5 };
  const base = {muscle: Math.max(1, Number(raw.muscle || 7)), brains: Math.max(1, Number(raw.brains || 5)), wheels: Math.max(1, Number(raw.wheels || 5)), stealth: Math.max(1, Number(raw.stealth || 5)),};
  const gear = { muscle: 0, brains: 0, wheels: 0, stealth: 0 };
  Object.values(p?.loadout || {}).forEach((uid) => {
    const gi = resolveCrewGearItem(p, undefined, uid);
    const def = gi && GEAR_MAP[gi.id];
    if (def) {
      const st = def.stat as "muscle" | "brains" | "wheels" | "stealth";
      if (st && gear[st] !== undefined) {gear[st] += (def.mod || 0) + (gi.lvl || 0);}
      if (def.effects) {(["muscle", "brains", "wheels", "stealth"] as const).forEach((k) => {if (def.effects[k]) gear[k] += Number(def.effects[k] || 0);});}
      if ((def as any).tier) {gear.muscle += Number((def as any).tier || 0);}
    }
    const t2 = gi?.tier2 ? TIER2_CATEGORIES[gi.tier2] : null;
    if (t2) {
      const t2s = t2.stat_bonus?.stat;
      if (t2s && gear[t2s] !== undefined) {gear[t2s] += Number(t2.stat_bonus.mod || 0);}
      if (t2.effect === "all_stats") {(["muscle", "brains", "wheels", "stealth"] as const).forEach((k) => {gear[k] += Number(t2.bonus || 0);});}
    }
    const fMod = gi?.forge_mod as WeaponForgeMod | undefined;
    if (fMod?.statBonuses) {
      (["muscle", "brains", "wheels", "stealth"] as const).forEach((k) => {
        if (fMod.statBonuses[k]) gear[k] += Number(fMod.statBonuses[k] || 0);
      });
    }
  });
  const bp = p?.boss_perks || {};
  const cmd = Number(bp.commander || 0);
  const perks = {muscle: Number(bp.iron_jaw || 0) * 2 + cmd, brains: Number(bp.negotiator || 0) * 2 + cmd, wheels: Number(bp.street_king || 0) * 2 + cmd, stealth: Number(bp.ghost || 0) * 2 + cmd,};
  const effective = {
    muscle: base.muscle + gear.muscle + perks.muscle,
    brains: base.brains + gear.brains + perks.brains,
    wheels: base.wheels + gear.wheels + perks.wheels,
    stealth: base.stealth + gear.stealth + perks.stealth,
  };
  const recommended = recommendedBossStats(p);
  return {
    base,
    gear,
    perks,
    effective,
    recommended,
    totalEffective: effective.muscle + effective.brains + effective.wheels + effective.stealth,
    totalRecommended: recommended.muscle + recommended.brains + recommended.wheels + recommended.stealth,
  };
}
export function turfHeistBonus(p: Player, districtId?: string) {
  const repMap: Record<string, number> = (p as any)?.gang_reputation || {};
  const dId = districtId || p?.district || "osu";
  const rep = Math.max(0, Math.min(100, Number(repMap[dId] ?? 35)));
  const unlocked = rep >= 50;
  return {
    districtId: dId,
    reputation: rep,
    unlocked,
    payoutMult: unlocked ? 1 + Math.min(0.25, 0.08 + (rep - 50) * 0.003) : 1 + rep * 0.001,
    heatMult: unlocked ? Math.max(0.75, 1 - (rep - 40) * 0.004) : 1,
    chanceBonusPct: Math.floor(rep / 20),
  };
}
export function calcDefence(p: Player) {
  let d = 15;
  const wallEff = conditionMult(facilityCond(p, "walls"));
  d += Math.round((p.facilities?.walls || 0) * 30 * wallEff);
  const armEff = conditionMult(facilityCond(p, "armoury"));
  d += Math.round((p.facilities?.armoury || 0) * 25 * armEff);
  d += (p.boss_perks?.iron_jaw || 0) * 20;
  d += luxuryEffects(p).power;
  d += (p.upgrades?.walls || 0) * 15;
  d += (p.upgrades?.cruiser || 0) * 10;
  const buffs = aggregateBuffs(p);
  d += (buffs.raid_defence_flat || 0);
  BLACK_MARKET.filter((i) => i.kind === "defence").forEach((i) => {d += Math.min(i.max || 99, p.inv[i.id] || 0) * i.value;});
  let squad = 0, tactician = false;
  (p.crew || []).forEach((c) => {
    if (crewOut(c) || c.assign === "listed") return;
    if (c.assign === "defense") {
      const m = (c.morale ?? 85) < 40 ? 0.75 : (c.morale ?? 85) >= 80 ? 1.2 : 1.0;
      squad += Math.floor((crewStat(c, "muscle", p) * 3 + (c.lvl || 1) * 3 + loadoutDefense(p, c.loadout, c)) * m * traitDefMult(c));
      if (hasTrait(c, "tactician")) tactician = true;
    } else if (!c.assign) {
      const m = (c.morale ?? 85) < 40 ? 0.75 : (c.morale ?? 85) >= 80 ? 1.2 : 1.0;
      squad += Math.floor((crewStat(c, "muscle", p) * 2 + (c.lvl || 1) * 2 + loadoutDefense(p, c.loadout, c)) * m * traitDefMult(c));
      if (hasTrait(c, "tactician")) tactician = true;
    }
  });
  d += tactician ? Math.floor(squad * TRAIT_FX.tactician_squad_def) : squad;
  (p.facility_assign?.walls || []).forEach((cid) => {
    const c = p.crew.find((x) => x.id === cid);
    if (c && !crewOut(c)) {
      const muscle = crewStat(c, "muscle", p);
      const isSynergy = c.arch === "enforcer";
      d += Math.floor(muscle * (isSynergy ? 2.5 : 1.5) + c.lvl * 2 + 10 + loadoutDefense(p, c.loadout, c));
    }
  });
  (p.facility_assign?.armoury || []).forEach((cid) => {
    const c = p.crew.find((x) => x.id === cid);
    if (c && !crewOut(c)) {
      const muscle = crewStat(c, "muscle", p);
      const isSynergy = c.arch === "enforcer";
      d += Math.floor(muscle * (isSynergy ? 2.0 : 1.2) + c.lvl * 2 + 8 + loadoutDefense(p, c.loadout, c));
    }
  });
  d += syndicateHeroPerkBonuses(p).defenseFlat;
  const tier2 = activeTier2Effects(p);
  d += tier2.raidDefense;
  d += loadoutDefense(p, p.loadout);
  const bEff = bossEffectiveStats(p).effective;
  d += (bEff.muscle * 2) + bEff.stealth;
  if (p.raid) d += (p.raid.fortify || 0) * 15;
  d += lieutenantDefence(p);
  const neonZongoBonus = turfZoneBonus(p, "neon_zongo", 0.20);
  if (neonZongoBonus > 0) d = Math.round(d * (1 + neonZongoBonus));
  const synDef = evaluateCrewSynergies(p.crew).totals.defensePct;
  if (synDef > 0) d = Math.round(d * (1 + synDef));
  const interlinkDef = computeEmpireInterlinks(p).combatPowerPct;
  if (interlinkDef > 0) d = Math.round(d * (1 + interlinkDef));
  return d;
}
export function canAssignCompoundDefense(c: CrewMember | null | undefined): boolean {
  return String(c?.arch || "").toLowerCase() === "enforcer";
}
export function isCrewFree(c: CrewMember, nowSec?: number): boolean {
  const now = nowSec || Date.now() / 1000;
  if (c.merc && c.merc_until && now >= c.merc_until) return false;
  if (c.assign) return false;
  if (c.status === "kidnapped" || (c.status as any) === "prison_nsawam" || (c.status as any) === "kia") return false;
  if (c.injury) return false;
  if (c.injured_until && c.injured_until > now) return false;
  return true;
}
function isCrewCombatActive(c: CrewMember, now: number): boolean {
  if (isCrewFree(c, now)) return true;
  if (c.assign === "defense") {
    if (c.merc && c.merc_until && now >= c.merc_until) return false;
    if (c.status === "kidnapped" || (c.status as any) === "prison_nsawam" || (c.status as any) === "kia" || c.injury) return false;
    if (c.injured_until && c.injured_until > now) return false;
    return true;
  }
  return false;
}
export function calcPower(p: Player, nowSec?: number) {
  const now = nowSec || Date.now() / 1000;
  const activeCrew = (p.crew || []).filter((c) => isCrewCombatActive(c, now));
  const crewPow = activeCrew.reduce(
    (acc, c) => acc + Math.round((Object.values(c.stats || {}).reduce((a, b) => a + (Number(b) || 0), 0) + (c.lvl || 1) * 2 + loadoutPower(p, c.loadout, c)) * traitAtkMult(c)), // v2: combat traits (includes rented crew & base defenders)
    0
  );
  const bEff = bossEffectiveStats(p).effective;
  const bossStatsPower = (bEff.brains + bEff.wheels + bEff.muscle + bEff.stealth) * 2;
  const foundryBonus = 1 + (p.workshop?.up?.foundry || p.workshop?.up?.weapon_quality || 0) * 0.05;
  const tier2 = activeTier2Effects(p, now);
  let pow = Math.round((
    (p.level || 1) * 4 + bossStatsPower + crewPow + (p.upgrades?.walls || 0) * 10 + (p.upgrades?.cruiser || 0) * 8 + loadoutPower(p, p.loadout) + tier2.attackPower + (p.boss_perks?.commander || 0) * 4 * activeCrew.length
  ) * foundryBonus) + luxuryEffects(p).power;
  const buffs = aggregateBuffs(p, now);
  if (buffs.combat_power_pct) {pow = Math.round(pow * (1 + buffs.combat_power_pct));}
  const synAtk = evaluateCrewSynergies(p.crew, now).totals.attackPct;
  if (synAtk > 0) {pow = Math.round(pow * (1 + synAtk));}
  const legacyPowPct = getPrestigeLegacyBonuses(p).powerPct;
  if (legacyPowPct > 0) {pow = Math.round(pow * (1 + legacyPowPct));}
  const interlinkPowPct = computeEmpireInterlinks(p).combatPowerPct;
  if (interlinkPowPct > 0) {pow = Math.round(pow * (1 + interlinkPowPct));}
  const vengeanceMult = computeVengeanceAttackMult(p, now);
  if (vengeanceMult > 1) {pow = Math.round(pow * vengeanceMult);}
  return pow;
}
export function xpNeeded(level: number) {return Math.floor(50 * Math.pow(1.24, Math.max(0, level - 1)));}
export function heatCoolRatePerHour(p: Player, now = Date.now() / 1000): number {
  if (p.arrested_until && now < p.arrested_until) return 0;
  const dirtyDigits = /^\d+$/.test(String(p.dirty ?? "0")) ? String(p.dirty) : "0";
  const overVaultLimit = BigInt(dirtyDigits) > BigInt(Math.max(0, Math.floor(vaultCap(p))));
  const radioBonus = 2 * Math.min(1, facilityPerk(p, "radio_tower"));
  const tierBonus = 0.5 * Math.max(0, heatTier(p.heat) - 1);
  const snitchMult = p.area_don?.archetypeId === "checkpoint_snitch" ? 0.7 : 1;
  const tier2CoolMult = activeTier2Effects(p, now).heatCoolMult;
  const legacyCoolMult = 1 + getPrestigeLegacyBonuses(p).heatCoolPct;
  const vaultMult = overVaultLimit ? 0.35 : 1;
  return round2((5.0 + radioBonus + tierBonus) * snitchMult * tier2CoolMult * legacyCoolMult * vaultMult);
}
export function triggerArrest(p: Player, now: number) {
  const prevHeat = round2(Math.max(0, Math.min(100, Number(p.heat || 0))));
  p.heat = 100;
  const isCellblock = p.area_don?.tacticId === "cellblock_charge";
  const extraTime = isCellblock ? 1200 : 0;
  const baseLockup = activeTier2Effects(p, now).arrestHalf ? 3600 : 7200;
  p.arrested_until = now + baseLockup + extraTime;
  p.heat_ts = now;
  recordHeatAudit(p, now, round2(100 - prevHeat), "Arrest", isCellblock ? "Arrested · Cellblock" : "Arrested · Lockup", prevHeat, 100, "arrest");
  const lockLabel = activeTier2Effects(p, now).arrestHalf ? "1 hour" : "2 hours";
  p.log.unshift({
    t: now,
    msg: isCellblock
      ? `ARRESTED BY GHANA POLICE! Heat hit 100%. CID & SWAT locked you up for ${lockLabel} and 20 minutes (Cellblock Charge enforced by Area Don ${p.area_don?.name})! All businesses frozen.`
      : `ARRESTED BY GHANA POLICE! Heat hit 100%. CID & SWAT locked you up for ${lockLabel}! All businesses frozen. Compound can still be raided!`,
    kind: "bad",
  });
}
export function settleHeat(p: Player, now: number) {
  if (p.arrested_until && now >= p.arrested_until) {
    const prevHeat = round2(Math.max(0, Math.min(100, Number(p.heat || 0))));
    p.arrested_until = 0;
    p.heat = 20;
    p.heat_ts = now;
    recordHeatAudit(p, now, round2(20 - prevHeat), "Police", "Lockup Released", prevHeat, 20, "release");
    p.log.unshift({t: now, msg: "Released from police lockup after serving your sentence! Businesses resumed.", kind: "good",});
  }
  if (p.arrested_until && now < p.arrested_until) {
    p.heat = 100;
    p.heat_ts = now;
    return;
  }
  const prevTs = Number(p.heat_ts || now);
  if (now > prevTs && p.heat > 0) {
    const prevHeat = round2(Math.max(0, Math.min(100, Number(p.heat || 0))));
    const coolPerHr = heatCoolRatePerHour(p, now);
    const cool = ((now - prevTs) / 3600) * coolPerHr;
    const heatFloor = getInformantHeatFloor(p);
    p.heat = Math.max(heatFloor, round2(p.heat - cool));
    const top = p.heat_log?.[0];
    const canMergeTop = Boolean(top && top.category === "Cooling" && top.charge === "Passive Cooldown" && dayKey(top.t) === dayKey(now));
    if (canMergeTop && p.heat < prevHeat) {
      recordHeatAudit(p, now, round2(p.heat - prevHeat), "Cooling", "Passive Cooldown", prevHeat, p.heat, "cool_tick");
    } else {
      const refBefore = top ? top.after : prevHeat;
      if (refBefore - p.heat >= 1 || (p.heat === 0 && refBefore >= 0.5)) {
        recordHeatAudit(p, now, round2(p.heat - refBefore), "Cooling", "Passive Cooldown", refBefore, p.heat, "cool_tick");
      }
    }
  }
  p.heat_ts = now;
  if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
}
const MINE_LAB_HEAT_RESET_SEC = 12 * 3600;
function recordMineOrLabHeat(op: { heat?: number; heat_reset_at?: number } | undefined, amount: number, now: number) {
  if (!op || amount <= 0) return;
  op.heat = round2(Math.max(0, Number(op.heat || 0)) + amount);
  if (!op.heat_reset_at || op.heat_reset_at <= now || op.heat_reset_at > now + MINE_LAB_HEAT_RESET_SEC) {op.heat_reset_at = now + MINE_LAB_HEAT_RESET_SEC;}
}
function getFarmSite(p: Player, siteKey?: string | null) {
  if (!siteKey || siteKey === "farm") {
    if (!p.farm) p.farm = { plots: [], stash: {}, up: {} } as any;
    if (!p.farm.plots) p.farm.plots = [];
    if (!p.farm.stash) p.farm.stash = {};
    if (!p.farm.up) p.farm.up = {};
    return p.farm;
  }
  if (!p.facility_sites) p.facility_sites = {};
  if (!p.facility_sites.farm) p.facility_sites.farm = {};
  if (!p.facility_sites.farm[siteKey]) {p.facility_sites.farm[siteKey] = { plots: [], stash: {}, up: {} };}
  const f = p.facility_sites.farm[siteKey];
  if (!f.plots) f.plots = [];
  if (!f.stash) f.stash = {};
  if (!f.up) f.up = {};
  return f;
}
export interface MethlabSiteConfig {
  siteKey: string;
  maxBenches: number;
  benchCost: number;
  benchGrowth: number;
  label: string;
}
export const METHLAB_SITE_CONFIGS: Record<string, MethlabSiteConfig> = {
  methlab: {
    siteKey: "methlab",
    maxBenches: METHLAB.max_benches,
    benchCost: METHLAB.bench_cost,
    benchGrowth: METHLAB.bench_growth,
    label: "Underground Lab",
  },
  hq_syndicate_lab: {
    siteKey: "hq_syndicate_lab",
    maxBenches: 4,
    benchCost: 6000,
    benchGrowth: 1.65,
    label: "HQ Syndicate Lab",
  },
};
export function getMethlabSiteConfig(siteKey?: string | null): MethlabSiteConfig {
  if (siteKey && METHLAB_SITE_CONFIGS[siteKey]) return METHLAB_SITE_CONFIGS[siteKey];
  return METHLAB_SITE_CONFIGS.methlab;
}
function getMethlabSite(p: Player, siteKey?: string | null) {
  if (!siteKey || siteKey === "methlab") {
    if (!p.methlab) p.methlab = { benches: [], stash: {}, up: {} };
    if (!p.methlab.benches) p.methlab.benches = [];
    if (!p.methlab.stash) p.methlab.stash = {};
    if (!p.methlab.up) p.methlab.up = {};
    return p.methlab;
  }
  if (!p.facility_sites) p.facility_sites = {};
  if (!p.facility_sites.methlab) p.facility_sites.methlab = {};
  if (!p.facility_sites.methlab[siteKey]) {p.facility_sites.methlab[siteKey] = { benches: [], stash: {}, up: {} };}
  const lab = p.facility_sites.methlab[siteKey];
  if (!lab.benches) lab.benches = [];
  if (!lab.stash) lab.stash = {};
  if (!lab.up) lab.up = {};
  return lab;
}
function getMiningSite(p: Player, siteKey?: string | null) {
  if (!siteKey || siteKey === "mining") {
    if (!p.mining) p.mining = { rigs: [], stash: {}, up: {} };
    if (!p.mining.rigs) p.mining.rigs = [];
    if (!p.mining.stash) p.mining.stash = {};
    if (!p.mining.up) p.mining.up = {};
    return p.mining;
  }
  if (!p.facility_sites) p.facility_sites = {};
  if (!p.facility_sites.mining) p.facility_sites.mining = {};
  if (!p.facility_sites.mining[siteKey]) {p.facility_sites.mining[siteKey] = { rigs: [], stash: {}, up: {} };}
  const mine = p.facility_sites.mining[siteKey];
  if (!mine.rigs) mine.rigs = [];
  if (!mine.stash) mine.stash = {};
  if (!mine.up) mine.up = {};
  return mine;
}
function getMusicStudioSite(p: Player, siteKey?: string | null) {
  if (!siteKey || siteKey === "musicstudio") {
    if (!p.music_studio) p.music_studio = { booths: [], up: {} };
    if (!p.music_studio.booths) p.music_studio.booths = [];
    if (!p.music_studio.up) p.music_studio.up = {};
    return p.music_studio;
  }
  if (!p.facility_sites) p.facility_sites = {};
  if (!p.facility_sites.music_studio) p.facility_sites.music_studio = {};
  if (!p.facility_sites.music_studio[siteKey]) {p.facility_sites.music_studio[siteKey] = { booths: [], up: {} };}
  const st = p.facility_sites.music_studio[siteKey];
  if (!st.booths) st.booths = [];
  if (!st.up) st.up = {};
  return st;
}
export function settleMineAndLabHeat(p: Player, now: number) {
  const lockedUp = Boolean(p.arrested_until && now < p.arrested_until);
  if (p.farm) {
    if ((p.farm.heat_reset_at || 0) > now + MINE_LAB_HEAT_RESET_SEC) {p.farm.heat_reset_at = now + MINE_LAB_HEAT_RESET_SEC;}
    const resetAt = Number(p.farm.heat_reset_at || 0);
    if (resetAt > 0 && now >= resetAt) {
      const accrued = Math.max(0, Number(p.farm.heat || 0));
      p.farm.heat = 0;
      p.farm.heat_reset_at = 0;
      if (p.cooldowns) p.cooldowns.farm_until = 0;
      if (accrued > 0) {
        if (!lockedUp) {
          const prevHeat = round2(Number(p.heat || 0));
          p.heat = Math.max(0, round2(prevHeat - accrued));
          p.heat_ts = now;
          recordHeatAudit(p, now, round2(p.heat - prevHeat), "Cooling", "12h Farm Scrub", prevHeat, p.heat, "facility_scrub");
        }
        p.log.unshift({t: now, msg: `12h Farm Scrub: Grow Farm heat reset (-${round2(accrued)} Heat).`, kind: "good",});
      }
    }
  }
  if (p.workshop) {
    if ((p.workshop.heat_reset_at || 0) > now + MINE_LAB_HEAT_RESET_SEC) {p.workshop.heat_reset_at = now + MINE_LAB_HEAT_RESET_SEC;}
    const resetAt = Number(p.workshop.heat_reset_at || 0);
    if (resetAt > 0 && now >= resetAt) {
      const accrued = Math.max(0, Number(p.workshop.heat || 0));
      p.workshop.heat = 0;
      p.workshop.heat_reset_at = 0;
      if (p.cooldowns) (p.cooldowns as any).workshop_until = 0;
      if (accrued > 0) {
        if (!lockedUp) {
          const prevHeat = round2(Number(p.heat || 0));
          p.heat = Math.max(0, round2(prevHeat - accrued));
          p.heat_ts = now;
          recordHeatAudit(p, now, round2(p.heat - prevHeat), "Cooling", "12h Forge Reset", prevHeat, p.heat, "facility_scrub");
        }
        p.log.unshift({t: now, msg: `12h Forge Reset: Workshop heat reset (-${round2(accrued)} Heat).`, kind: "good",});
      }
    }
  }
  if (p.methlab) {
    if ((p.methlab.heat_reset_at || 0) > now + MINE_LAB_HEAT_RESET_SEC) {p.methlab.heat_reset_at = now + MINE_LAB_HEAT_RESET_SEC;}
    const resetAt = Number(p.methlab.heat_reset_at || 0);
    if (resetAt > 0 && now >= resetAt) {
      const accrued = Math.max(0, Number(p.methlab.heat || 0));
      p.methlab.heat = 0;
      p.methlab.heat_reset_at = 0;
      if (p.cooldowns) p.cooldowns.methlab_until = 0;
      if (accrued > 0) {
        if (!lockedUp) {
          const prevHeat = round2(Number(p.heat || 0));
          p.heat = Math.max(0, round2(prevHeat - accrued));
          p.heat_ts = now;
          recordHeatAudit(p, now, round2(p.heat - prevHeat), "Cooling", "12h Lab Scrub", prevHeat, p.heat, "facility_scrub");
        }
        p.log.unshift({t: now, msg: `12h Lab Scrub: Meth Lab heat reset (-${round2(accrued)} Heat).`, kind: "good",});
      }
    }
  }
  if (p.mining) {
    if ((p.mining.heat_reset_at || 0) > now + MINE_LAB_HEAT_RESET_SEC) {p.mining.heat_reset_at = now + MINE_LAB_HEAT_RESET_SEC;}
    const resetAt = Number(p.mining.heat_reset_at || 0);
    if (resetAt > 0 && now >= resetAt) {
      const accrued = Math.max(0, Number(p.mining.heat || 0));
      p.mining.heat = 0;
      p.mining.heat_reset_at = 0;
      if (p.cooldowns) p.cooldowns.mining_until = 0;
      if (accrued > 0) {
        if (!lockedUp) {
          const prevHeat = round2(Number(p.heat || 0));
          p.heat = Math.max(0, round2(prevHeat - accrued));
          p.heat_ts = now;
          recordHeatAudit(p, now, round2(p.heat - prevHeat), "Cooling", "12h Pit Reset", prevHeat, p.heat, "facility_scrub");
        }
        p.log.unshift({t: now, msg: `12h Pit Reset: Illegal Mining heat reset (-${round2(accrued)} Heat).`, kind: "good",});
      }
    }
  }
  const settleClonedSites = (map: Record<string, { heat?: number; heat_reset_at?: number }> | undefined, label: string) => {
    if (!map) return;
    Object.values(map).forEach((site) => {
      if (!site) return;
      if ((site.heat_reset_at || 0) > now + MINE_LAB_HEAT_RESET_SEC) {site.heat_reset_at = now + MINE_LAB_HEAT_RESET_SEC;}
      const resetAt = Number(site.heat_reset_at || 0);
      if (resetAt > 0 && now >= resetAt) {
        const accrued = Math.max(0, Number(site.heat || 0));
        site.heat = 0;
        site.heat_reset_at = 0;
        if (accrued > 0) {
          if (!lockedUp) {
            const prevHeat = round2(Number(p.heat || 0));
            p.heat = Math.max(0, round2(prevHeat - accrued));
            p.heat_ts = now;
            recordHeatAudit(p, now, round2(p.heat - prevHeat), "Cooling", `12h ${label} Scrub`, prevHeat, p.heat, "facility_scrub");
          }
          p.log.unshift({t: now, msg: `12h ${label} Scrub: Facility heat reset (-${round2(accrued)} Heat).`, kind: "good",});
        }
      }
    });
  };
  if (p.facility_sites) {
    settleClonedSites(p.facility_sites.farm, "Farm");
    settleClonedSites(p.facility_sites.methlab, "Lab");
    settleClonedSites(p.facility_sites.mining, "Mine");
    settleClonedSites(p.facility_sites.workshop, "Forge");
  }
}
export interface RivalDailyProfile {
  id: string;
  basePower: number;
  scaledBase: number;
  attack: number;
  defense: number;
  effectivePower: number;
  atkMult: number;
  defMult: number;
  lootMult: number;
  atkDeltaPct: number;
  defDeltaPct: number;
  stanceId: string;
  stanceName: string;
  stanceTip: string;
  counterMove: string;
  daySeedKey: string;
}
const RIVAL_DAILY_STANCES = [
  {
    id: "iron_lockdown",
    name: "Iron Lockdown",
    atkMult: 0.88,
    defMult: 1.28,
    lootMult: 1.12,
    tip: "Heavy compound barricades today (+28% DEF, -12% ATK). Break through with Heavy Strike or high-muscle Enforcers.",
    counterMove: "heavy_strike",
  },
  {
    id: "street_blitz",
    name: "Street Blitz",
    atkMult: 1.26,
    defMult: 0.85,
    lootMult: 1.22,
    tip: "Aggressive street push (+26% ATK, -15% DEF). Guard & Counter or strike their exposed corners!",
    counterMove: "guard_counter",
  },
  {
    id: "exposed_convoy",
    name: "Exposed Convoy",
    atkMult: 0.94,
    defMult: 0.78,
    lootMult: 1.38,
    tip: "Cash runners moving with light escorts (-22% DEF, +38% Loot). Prime target for Quick Flank!",
    counterMove: "quick_flank",
  },
  {id: "mercenary_guard", name: "Mercenary Guard", atkMult: 1.15, defMult: 1.16, lootMult: 1.28, tip: "Hired gunmen on payroll (+15% ATK, +16% DEF). Soften with Assassin Hit or Kojo Tag-Team.", counterMove: "kojo_tag",},
  {
    id: "payday_dispute",
    name: "Payday Dispute",
    atkMult: 0.82,
    defMult: 0.86,
    lootMult: 0.96,
    tip: "Internal payroll dispute (-18% ATK, -14% DEF). Their corners are fractured and easy to overwhelm.",
    counterMove: "heavy_strike",
  },
  {
    id: "ambush_patrol",
    name: "Ambush Patrol",
    atkMult: 1.20,
    defMult: 1.06,
    lootMult: 1.18,
    tip: "Active rooftop lookouts (+20% ATK, +6% DEF). Outmaneuver with Quick Flank or boost your Defense.",
    counterMove: "quick_flank",
  },
];
export function getRivalDailyProfile(
  rival: Rival,
  p: Player,
  now = Date.now() / 1000,
  opts: { raid?: boolean; raw?: boolean } = {}
): RivalDailyProfile {
  const districtPower: Record<string, number> = {dockside: 24, market: 48, zongo: 75, osu: 108, kejetia: 145, hills: 185,};
  const districtScaleFactor: Record<string, number> = {dockside: 0.72, market: 0.84, zongo: 0.94, osu: 1.05, kejetia: 1.16, hills: 1.28,};
  const base = districtPower[rival.district] || 100;
  let mult = 1.0;
  if (rival.id === "kpakpa") mult = 0.9;
  if (rival.id === "coastal") mult = 1.1;
  if (rival.id === "lions") mult = 1.25;
  if (rival.id === "nima") mult = 1.15;
  if (rival.id === "silk") mult = 1.2;
  if (rival.id === "cantonments") mult = 1.35;
  if (rival.id === "ashanti") mult = 1.25;
  if (rival.id === "kings") mult = 1.15;
  if (rival.id === "tema") mult = 1.2;
  if (rival.id === "circle") mult = 1.0;
  if (rival.id === "spintex") mult = 1.05;
  const grudge = p.grudges?.[rival.id] || 0;
  const grudgeMod = 1 + (grudge / 100) * 0.25;
  const assassinHit = p.assassin_hits?.[rival.id];
  let assassinMult = 1.0;
  if (assassinHit && assassinHit.until > now) {assassinMult = Math.max(0.2, 1.0 - assassinHit.power_cut);}
  const intim = 1 - luxuryEffects(p).intimidation / 100;
  const rawBase = Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, Math.round(base * mult)));
  const myAtk = Math.max(15, calcPower(p, now));
  const myDef = Math.max(10, calcDefence(p));
  const scaleFactor = districtScaleFactor[rival.district] || 0.92;
  const playerScaledTarget = Math.round((myAtk * 0.58 + myDef * 0.27 + Math.max(0, (p.level - 1) * 9)) * scaleFactor);
  const blendedBase = opts.raw ? rawBase : Math.max(rawBase, Math.round(rawBase * 0.45 + playerScaledTarget * 0.55));
  const growth = opts.raw ? 0 : Number((p as any).syndicate?.rivals?.[rival.id]?.growth || 0) * (opts.raid ? 0.5 : 1);
  const infl = opts.raw ? 1 : 1 - Math.min(0.4, influenceLvl(p, rival.district) * INFLUENCE_FX.rival_cut);
  const fear = opts.raw ? 1 : 1 - 0.05 * legacyRank(p, "rival_cut");
  const scaledBase = Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, Math.round(blendedBase * grudgeMod * assassinMult * intim * (1 + growth) * infl * fear)));
  const dKey = dayKey(now);
  const seedStr = `${dKey}:${rival.id}`;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {hash ^= seedStr.charCodeAt(i); hash = Math.imul(hash, 16777619);}
  const absHash = Math.abs(hash);
  const stance = RIVAL_DAILY_STANCES[absHash % RIVAL_DAILY_STANCES.length];
  const atkJitter = (((absHash >> 4) % 13) - 6) / 100;
  const defJitter = (((absHash >> 9) % 13) - 6) / 100;
  const finalAtkMult = Math.max(0.74, Math.min(1.38, Number((stance.atkMult + atkJitter).toFixed(2))));
  const finalDefMult = Math.max(0.74, Math.min(1.38, Number((stance.defMult + defJitter).toFixed(2))));
  const rawAttack = Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, Math.round(scaledBase * finalAtkMult)));
  const rawDefense = Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, Math.round(scaledBase * finalDefMult)));
  const rawEffectivePower = opts.raw ? scaledBase : Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, Math.round(rawAttack * 0.5 + rawDefense * 0.5)));
  const attack = opts.raw ? rawAttack : Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, clampEnemyPowerToBracket(myAtk, rawAttack, 0.85, 1.15)));
  const defense = opts.raw ? rawDefense : Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, clampEnemyPowerToBracket(myAtk, rawDefense, 0.85, 1.15)));
  const effectivePower = opts.raw ? rawEffectivePower : Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, clampEnemyPowerToBracket(myAtk, rawEffectivePower, 0.85, 1.15)));
  return {
    id: rival.id,
    basePower: rawBase,
    scaledBase,
    attack,
    defense,
    effectivePower,
    atkMult: finalAtkMult,
    defMult: finalDefMult,
    lootMult: stance.lootMult,
    atkDeltaPct: Math.round((finalAtkMult - 1) * 100),
    defDeltaPct: Math.round((finalDefMult - 1) * 100),
    stanceId: stance.id,
    stanceName: stance.name,
    stanceTip: stance.tip,
    counterMove: stance.counterMove,
    daySeedKey: dKey,
  };
}
export function getRivalPower(rival: Rival, p: Player, now = Date.now() / 1000, opts: { raid?: boolean; raw?: boolean } = {}): number {return getRivalDailyProfile(rival, p, now, opts).effectivePower;}
export const RIVAL_HITS_BEFORE_COOLDOWN = 3;
export const RIVAL_LOCKDOWN_SECONDS = 360;
export interface RivalStrikeStatus {
  maxStrikes: number;
  usedStrikes: number;
  remainingStrikes: number;
  cdLeft: number;
  onCooldown: boolean;
}
export function getRivalStrikeStatus(
  p: Pick<Player, "rival_cd" | "rival_hits_used"> | null | undefined,
  rid: string,
  now = Date.now() / 1000
): RivalStrikeStatus {
  const cdUntil = Number(p?.rival_cd?.[rid] || 0);
  const cdLeft = Math.max(0, cdUntil - now);
  const onCooldown = cdLeft > 0;
  const rawUsed = Number(p?.rival_hits_used?.[rid] || 0);
  const usedStrikes = onCooldown ? RIVAL_HITS_BEFORE_COOLDOWN : Math.max(0, Math.min(RIVAL_HITS_BEFORE_COOLDOWN - 1, Math.floor(Number.isFinite(rawUsed) ? rawUsed : 0)));
  const remainingStrikes = onCooldown ? 0 : RIVAL_HITS_BEFORE_COOLDOWN - usedStrikes;
  return {maxStrikes: RIVAL_HITS_BEFORE_COOLDOWN, usedStrikes, remainingStrikes, cdLeft, onCooldown,};
}
const lgs = (p: Player): any => p as any;
const DAY_S = 86400;
const DISTRICT_TARGET: Record<string, number> = { dockside: 0.5, market: 0.65, zongo: 0.8, osu: 0.95, kejetia: 1.05, hills: 1.2 };
export const SYNDICATE_MIN_LEVEL = 8;
const NEUTRAL_EVENT = { id: "none", name: "Quiet week", desc: "", heat: 1, launder_cap: 1, front_dur: 1, bribe_cost: 1, bribe_loot: 0, income: 1, offshore: 0 };
let LT_AUTOMATING = false;
export function legacyRank(p: Player, id: string): number { return Number(lgs(p).legacy?.perks?.[id] || 0); }
export function isUnlocked(_p: Player, _gate?: string): boolean {return true;}
export const MAX_CONCURRENT_FRONT_WASHES = 2;
export function batchSlots(p: Player) {return MAX_CONCURRENT_FRONT_WASHES + legacyRank(p, "batch_slot") + Math.min(3, Math.max(0, Number((p as any).build_slots || 0)));}
export function heistLimit(p: Player, now: number) {const today = p.heist_day?.day === dayKey(now); return DAILY_HEIST_BASE_LIMIT + legacyRank(p, "heist_slot") + (today ? p.heist_day.ad_extra || 0 : 0);}
export const DAILY_BRIBE_LIMIT = 4;
export const DAILY_BRIBE_SCALE_MULT = [1, 1.35, 1.85, 2.5] as const;
export function getDailyBribeCount(p: Player, now: number): number {
  const dk = dayKey(now);
  if (p.bribe_day && p.bribe_day.day === dk) {return Math.max(0, Math.floor(Number(p.bribe_day.count) || 0));}
  return 0;
}
export function getDailyBribeMultiplier(usedToday: number): number {const idx = Math.max(0, Math.min(DAILY_BRIBE_SCALE_MULT.length - 1, Math.floor(usedToday))); return DAILY_BRIBE_SCALE_MULT[idx];}
export function computeBribeCost(p: Player, now: number): number {
  const usedToday = getDailyBribeCount(p, now);
  const scaleMult = getDailyBribeMultiplier(usedToday);
  const eraBribeMult = getEraModifiers(p.worldSim?.era?.eraId).bribeCostMult;
  const bribeDiscount = activeTier2Effects(p, now).bribeDiscount;
  const lvl = Math.max(1, Number(p?.level || 1));
  const baseBribe = Math.min(80000, 450 + (lvl - 1) * 1400);
  return Math.floor(baseBribe * scaleMult * cityMods(p).bribe_cost * eraBribeMult * (1 - bribeDiscount));
}
export function computeBailAmounts(p: Player): { bailClean: number; bailDirty: number } {
  const lvl = Math.max(1, Number(p?.level || 1));
  const cleanN = Math.max(0, Number(p?.clean || 0));
  const dirtyN = Math.max(0, Number(p?.dirty || 0));
  const bailClean = Math.min(1200 + lvl * 2200, Math.floor(cleanN / 3));
  const bailDirty = Math.min(2500 + lvl * 4500, Math.floor(dirtyN / 2));
  return { bailClean, bailDirty };
}
export function cityMods(p?: Player) {const id = p && (p.level || 1) >= SYNDICATE_MIN_LEVEL ? lgs(p).city?.event : null; return CITY_EVENTS.find((e) => e.id === id) || NEUTRAL_EVENT;}
export function influenceLvl(p: Player, district?: string) { return district ? Number(lgs(p).influence?.[district] || 0) : 0; }
export function hourlyIncome(p: Player, now: number) {return Math.floor(totalRate(p, now) * 60);}
export function respectFeeCut(p: Player) { return Math.min(0.05, (p.prestige?.respect || 0) * 0.0025); }
export function respectHeistMult(p: Player) { return (1 + Math.min(0.6, (p.prestige?.respect || 0) * 0.02)) * (1 + activeTier2Effects(p).royalRespectBonus); }
function synState(p: Player) {
  const L = lgs(p);
  if (!L.syndicate || typeof L.syndicate !== "object") L.syndicate = { day: "", rivals: {}, seized: {} };
  if (!L.syndicate.rivals) L.syndicate.rivals = {};
  if (!L.syndicate.seized) L.syndicate.seized = {};
  return L.syndicate as { day: string; rivals: Record<string, { growth: number; last_hit: number; turf: number }>; seized: Record<string, string> };
}
function rivalSt(p: Player, rid: string, now: number) {
  const s = synState(p);
  if (!s.rivals[rid]) s.rivals[rid] = { growth: 0, last_hit: now, turf: 0 };
  return s.rivals[rid];
}
export function seizedBy(p: Player, kind: "hustle" | "front", id: string): string | null {return lgs(p).syndicate?.seized?.[`${kind}:${id}`] || null;}
export function seizeAsset(p: Player, rival: Rival, now: number): string | null {
  if (!(p as any).turf_war_opt_in) return null;
  if (p.level < SYNDICATE_MIN_LEVEL) return null;
  if (influenceLvl(p, rival.district) >= 5) return null;
  if (activeLieutenants(p).some((l) => l.district === rival.district)) return null;
  const s = synState(p);
  if (Object.values(s.seized).includes(rival.id)) return null;
  const hid = Object.keys(p.hustles || {}).find((k) => HUSTLE_MAP[k]?.district === rival.district && !s.seized[`hustle:${k}`]);
  let key = "";
  let name = "";
  if (hid) {
    const hs = p.hustles[hid];
    (hs as any).bank = accrued(p, hid, now);
    hs.ts = now;
    key = `hustle:${hid}`;
    name = HUSTLE_MAP[hid].name;
  } else {
    const fid = Object.keys(p.fronts || {}).find((k) => (p.fronts[k] || 0) > 0 && FRONT_DISTRICT[k] === rival.district && !s.seized[`front:${k}`]);
    if (!fid) return null;
    key = `front:${fid}`;
    name = FRONT_MAP[fid]?.name || fid;
  }
  s.seized[key] = rival.id;
  rivalSt(p, rival.id, now).turf += 1;
  p.log.unshift({ t: now, msg: `TURF LOST: ${rival.name} seized your ${name}! It is offline until you win a hit, sign a treaty or contract the Ghost on them.`, kind: "bad" });
  return key;
}
export function releaseAssets(p: Player, rid: string, now: number): string[] {
  const s = synState(p);
  const freed: string[] = [];
  Object.entries(s.seized).forEach(([key, owner]) => {
    if (owner !== rid) return;
    delete s.seized[key];
    const [kind, id] = key.split(":");
    if (kind === "hustle" && p.hustles[id]) p.hustles[id].ts = now;
    freed.push(kind === "hustle" ? HUSTLE_MAP[id]?.name || id : FRONT_MAP[id]?.name || id);
  });
  if (freed.length) p.log.unshift({ t: now, msg: `TURF RETAKEN from ${RIVAL_MAP[rid]?.name || rid}: ${freed.join(", ")} back online.`, kind: "good" });
  return freed;
}
export function isRivalTruced(p: Player, rid: string, now: number): boolean {const until = Number(p?.rival_truces?.[rid] || 0); return Number.isFinite(until) && until > now;}
export function deriveTerritoryAlerts(p: Player, now: number) {
  const s = synState(p);
  const incomingRaid = p.raid
    ? {
        rivalId: p.raid.rival,
        rivalName: RIVAL_MAP[p.raid.rival]?.name || p.raid.rival,
        rivalBoss: RIVAL_MAP[p.raid.rival]?.boss || "Raid Commander",
        attack: Number(p.raid.attack || 0),
        resolveAt: Number(p.raid.resolve_at || 0),
        timeLeft: Math.max(0, Number(p.raid.resolve_at || 0) - now),
        taunt: p.raid.taunt || "",
      }
    : null;
  const seizedAssets = Object.entries(s.seized || {}).map(([key, rivalId]) => {
    const [kind, id] = key.split(":");
    const assetName = kind === "hustle" ? HUSTLE_MAP[id]?.name || id : FRONT_MAP[id]?.name || id;
    const rival = RIVAL_MAP[rivalId];
    return {key, kind, id, name: assetName, rivalId, rivalName: rival?.name || rivalId, rivalBoss: rival?.boss || "Rival Boss",};
  });
  const defPow = Math.max(15, calcDefence(p));
  const encroachingThreats = RIVALS.filter((r) => {
    if (isRivalTruced(p, r.id, now)) return false;
    const st = s.rivals[r.id] || { growth: 0, last_hit: now, turf: 0 };
    const uncheckedDays = Math.floor((now - (st.last_hit || now)) / DAY_S);
    const rivalPow = getRivalPower(r, p, now);
    const grudge = Number(p.grudges?.[r.id] || 0);
    const isUncheckedThreat = (p.level || 1) >= SYNDICATE_MIN_LEVEL && uncheckedDays >= 2 && rivalPow > defPow;
    const isGrudgeThreat = grudge >= 50;
    return isUncheckedThreat || isGrudgeThreat;
  }).map((r) => {
    const st = s.rivals[r.id] || { growth: 0, last_hit: now, turf: 0 };
    const uncheckedDays = Math.floor((now - (st.last_hit || now)) / DAY_S);
    const rivalPow = getRivalPower(r, p, now);
    const grudge = Number(p.grudges?.[r.id] || 0);
    return {
      rivalId: r.id,
      rivalName: r.name,
      rivalBoss: r.boss,
      bloc: r.bloc,
      allyId: r.ally_id,
      rivalPower: rivalPow,
      grudge,
      uncheckedDays,
      isAlliancePact: grudge >= 50,
      isImminent: uncheckedDays >= 2 && rivalPow > defPow,
    };
  });
  const activeTruces = RIVALS.map((r) => {
    const until = Number(p.rival_truces?.[r.id] || 0);
    if (!Number.isFinite(until) || until <= now) return null;
    return {rivalId: r.id, rivalName: r.name, rivalBoss: r.boss, bloc: r.bloc, until, timeLeft: Math.max(0, until - now),};
  }).filter(Boolean) as Array<{rivalId: string; rivalName: string; rivalBoss: string; bloc: string; until: number; timeLeft: number;}>;
  const urgentCount = (incomingRaid ? 1 : 0) + seizedAssets.length + encroachingThreats.length;
  return {incoming_raid: incomingRaid, seized_assets: seizedAssets, encroaching_threats: encroachingThreats, active_truces: activeTruces, urgent_count: urgentCount,};
}
export function syndicateDaily(p: Player, now: number) {
  const s = synState(p);
  const first = !s.day;
  s.day = dayKey(now);
  const pow = calcPower(p);
  let seizedToday = 0;
  RIVALS.forEach((r) => {
    const st = rivalSt(p, r.id, now);
    if (first) return;
    if ((p.level || 1) < SYNDICATE_MIN_LEVEL) { st.last_hit = now; return; }
    const cur = getRivalPower(r, p, now);
    const target = pow * (DISTRICT_TARGET[r.district] || 0.8);
    let g = (st.growth || 0) + 0.02;
    if (cur < target) g += Math.min(0.5, (target / Math.max(1, cur) - 1) * 0.35);
    st.growth = Math.min(20, Math.round(g * 1000) / 1000);
    if (seizedToday === 0 && !isRivalTruced(p, r.id, now) && now - (st.last_hit || now) >= 3 * DAY_S && getRivalPower(r, p, now) > calcDefence(p)) {if (seizeAsset(p, r, now)) seizedToday++;}
  });
}
export function activeLieutenants(p: Player) {
  const L = lgs(p).lieutenants || {};
  return Object.entries(L).map(([cid, v]: any) => ({ cid, ...v, crew: p.crew.find((c) => c.id === cid) })) .filter((l: any) => l.crew && l.active !== false) as any[];
}
export function lieutenantUpkeep(p: Player, now: number) { return Math.max(LIEUTENANT.upkeep_min, hourlyIncome(p, now) * 2); }
function lieutenantDefence(p: Player) {return activeLieutenants(p).reduce((a, l) => a + Math.floor((crewStat(l.crew, "muscle", p) * 3 + l.crew.lvl * 3 + loadoutDefense(p, l.crew.loadout, l.crew)) * LIEUTENANT.defence_share), 0);}
function lieutenantAutomation(p: Player, now: number) {
  const L = lgs(p);
  if (LT_AUTOMATING || (L.lt_last_auto || 0) > now - 60) return;
  const lts = activeLieutenants(p);
  if (!lts.length) return;
  L.lt_last_auto = now;
  if (p.arrested_until && now < p.arrested_until) return;
  LT_AUTOMATING = true;
  try {
    lts.forEach((l) => {
      const hids = Object.keys(p.hustles).filter((k) => HUSTLE_MAP[k]?.district === l.district && !seizedBy(p, "hustle", k));
      hids.forEach((hid) => { if (accrued(p, hid, now) > 0) executeAction(p, "collect", { hid }, now); });
      Object.keys(p.fronts).filter((f) => (p.fronts[f] || 0) > 0 && FRONT_DISTRICT[f] === l.district).forEach((fid) => {
        if (Number(p.dirty) > 0 && !p.batches.some((b) => b.front === fid)) executeAction(p, "launder", { fid }, now);
      });
    });
  } finally {LT_AUTOMATING = false;}
}
export function cityBossHp(p: Player) { return Math.max(5000, (calcPower(p) + 100) * 200); }
function cityEnsure(p: Player, now: number) {
  const L = lgs(p);
  const wk = weekKey(now);
  if (L.city?.week === wk) return L.city;
  const idx = Math.floor(now / (7 * DAY_S));
  const hp = cityBossHp(p);
  L.city = { week: wk, boss: RIVALS[idx % RIVALS.length].id, event: CITY_EVENTS[idx % CITY_EVENTS.length].id, hp, max_hp: hp, claimed: [], funded: 0, dmg: { heist: 0, hit: 0, cash: 0 } };
  const ev = CITY_EVENTS[idx % CITY_EVENTS.length];
  p.log.unshift({ t: now, msg: `NEW WEEK: ${RIVAL_MAP[L.city.boss]?.boss || "The city boss"} rules Accra this week. City event: ${ev.name}.`, kind: "info" });
  return L.city;
}
export function cityDamage(p: Player, amount: number, source: "heist" | "hit" | "cash", now: number) {
  const C = cityEnsure(p, now);
  const dmg = Math.max(0, Math.floor(Math.min(amount, C.hp)));
  if (dmg <= 0) return 0;
  const wasAlive = C.hp > 0;
  C.hp -= dmg;
  C.dmg[source] = (C.dmg[source] || 0) + dmg;
  if (wasAlive && C.hp <= 0) {
    bestsInc(p, "city_kills");
    p.log.unshift({ t: now, msg: `CITY BOSS DOWN! ${RIVAL_MAP[C.boss]?.boss || "The boss"} is finished for the week. Claim the 100% loot in Kingpin HQ.`, kind: "good" });
  }
  return dmg;
}
function cityFundCostPerPct(p: Player, now: number) { return Math.max(2000, Math.floor(hourlyIncome(p, now) * 0.5)); }
function auctionEnsure(p: Player, now: number) {
  const L = lgs(p);
  const dk = dayKey(now);
  if (L.auction?.day === dk) return L.auction;
  const dayIdx = Math.floor(now / DAY_S);
  const archs = Object.keys(ARCHETYPES);
  const c = genCrew(archs[dayIdx % archs.length], Math.max(8, Math.min(40, p.level + 3)));
  Object.keys(c.stats).forEach((k) => (c.stats[k] = Math.min(CREW_STAT_MAX, c.stats[k] + 4)));
  const bg = LEGENDARY_BACKGROUNDS[dayIdx % LEGENDARY_BACKGROUNDS.length];
  (c as any).legendary = true;
  c.origin = bg.title;
  c.bio = bg.bio;
  c.morale = 100;
  c.daily_rate = calcCrewDailyRate(c);
  const start = Math.max(1_000_000, hourlyIncome(p, now) * 48);
  L.auction = { day: dk, t0: dayIdx * DAY_S, crew: c, start, floor: Math.floor(start * 0.4), bought: false };
  return L.auction;
}
export function auctionPrice(a: any, now: number) {const f = Math.max(0, Math.min(1, (now - a.t0) / DAY_S)); return Math.floor(a.start - (a.start - a.floor) * f);}
function bests(p: Player) { const L = lgs(p); if (!L.bests || typeof L.bests !== "object") L.bests = {}; return L.bests as Record<string, number>; }
function bestsMax(p: Player, k: string, v: number) { const b = bests(p); if (!(b[k] >= v)) b[k] = v; }
function bestsInc(p: Player, k: string, by = 1) { const b = bests(p); b[k] = (b[k] || 0) + by; }
export function netWorth(p: Player) {
  const lux = luxuryOwnedIds(p).reduce((a, id) => a + (LUXURY_MAP[id]?.price || 0), 0);
  const biz = Object.entries(p.hustles || {}).reduce((a, [k, v]: any) => a + (HUSTLE_MAP[k]?.cost || 0), 0) + Object.entries(p.fronts || {}).reduce((a, [k, v]: any) => a + (FRONT_MAP[k]?.cost || 0) * (v || 0), 0);
  return Number(p.dirty || 0) + Number(p.clean || 0) + lux + biz;
}
export const BANK_LOAN_MAX_NET_WORTH_PCT = 0.6;
export const BANK_LOAN_COOLDOWN_SEC = 3 * 86400;
export function getMaxBankLoan(p: Player): number {
  return Math.max(0, Math.floor(Math.max(0, Number(netWorth(p) || 0)) * BANK_LOAN_MAX_NET_WORTH_PCT));
}
export const FRONT_DECLARED_RATE = 0.012;
export function frontDeclaredPerHour(p: Player, fid: string) {
  const f = FRONT_MAP[fid]; const lvl = p.fronts?.[fid] || 0;
  if (!f || lvl < 1 || seizedBy(p, "front", fid)) return 0;
  const isPlaced = (p.player_plots || []).some((pl) => pl.isUnlocked && pl.frontID === fid);
  if (!isPlaced) return 0;
  const cm = conditionPenalty(frontCond(p, fid));
  return Math.max(0, Math.floor(f.cost * FRONT_DECLARED_RATE * cm));
}
export const STREET_LAUNDER = { rate: 0.72, cd: 300, heat: 2, base: 6000, per_level: 8000 };
export function streetLaunderMax(p: Player) { return STREET_LAUNDER.base + STREET_LAUNDER.per_level * Math.max(1, p.level || 1); }
function lateGameTick(p: Player, now: number) {
  const L = lgs(p);
  const dk = dayKey(now);
  cityEnsure(p, now);
  if (synState(p).day !== dk) syndicateDaily(p, now);
  if (L.lg_day !== dk) {
    const firstDay = !L.lg_day;
    L.lg_day = dk;
    if (!firstDay) {
      Object.entries(L.lieutenants || {}).forEach(([cid, lt]: any) => {
        const c = p.crew.find((x) => x.id === cid);
        if (!c) { delete L.lieutenants[cid]; return; }
        const up = lieutenantUpkeep(p, now);
        if (BigInt(p.clean) >= BigInt(up)) {
          addCash(p, "clean", -BigInt(up));
          recordCash(p, now, -up, "clean", "Lieutenants", `Daily upkeep for ${c.name}`);
          lt.active = true;
        } else {
          lt.active = false;
          c.morale = Math.max(0, (c.morale ?? 85) - 20);
          p.log.unshift({ t: now, msg: `Lieutenant ${c.name} went unpaid (needs GH₵${up.toLocaleString()} clean) and stood down for the day.`, kind: "bad" });
        }
      });
      const grudgeDecayBonus = activeTier2Effects(p, now).grudgeDecayBonus;
      if (grudgeDecayBonus > 0 && p.grudges) {
        Object.keys(p.grudges).forEach((rid) => {const g = Number(p.grudges[rid] || 0); if (g > 0) {p.grudges[rid] = Math.max(0, g - Math.max(1, Math.round(g * grudgeDecayBonus)));}});
      }
    }
  }
  Object.entries(L.projects || {}).forEach(([pid, st]: any) => {
    const P = PROJECT_MAP[pid];
    if (!P || !st.running || now < st.ready_at) return;
    st.running = false;
    st.stage += 1;
    p.crew.forEach((c) => { if (c.assign === `project:${pid}`) c.assign = null; });
    if (st.stage >= P.stages.length) {
      st.done = true;
      if (!L.unlocks.includes(P.unlock)) L.unlocks.push(P.unlock);
      p.log.unshift({ t: now, msg: `EMPYR PROJECT COMPLETE: ${P.name}! ${P.unlock_label} unlocked.`, kind: "good" });
    } else {p.log.unshift({ t: now, msg: `${P.name}: stage ${st.stage}/${P.stages.length} finished. Fund the next stage to continue.`, kind: "info" });}
  });
  lieutenantAutomation(p, now);
  bestsMax(p, "net_worth", netWorth(p));
  bestsMax(p, "lifetime", Number(p.lifetime || 0));
  bestsMax(p, "level", p.level);
  bestsMax(p, "respect", p.prestige?.respect || 0);
}
export function lateGameDerived(p: Player, now: number) {
  const L = lgs(p);
  const C = cityEnsure(p, now);
  const hourly = hourlyIncome(p, now);
  const cleanN = Number(p.clean || 0);
  const dirtyN = Number(p.dirty || 0);
  const ev = cityMods(p);
  const claimable = CITY_BOSS_MILESTONES.filter((m) => C.hp <= C.max_hp * (1 - m / 100) && !C.claimed.includes(m));
  const A = auctionEnsure(p, now);
  const s = synState(p);
  const rivals = Object.fromEntries(RIVALS.map((r) => {
    const st = s.rivals[r.id] || { growth: 0, last_hit: now, turf: 0 };
    const seized = Object.entries(s.seized).filter(([, o]) => o === r.id).map(([k]) => k);
    const unchecked = now - (st.last_hit || now);
    return [r.id, { growth: st.growth || 0, turf: st.turf || 0, seized, unchecked_days: Math.floor(unchecked / DAY_S), threat: p.level >= SYNDICATE_MIN_LEVEL && unchecked >= 2 * DAY_S && getRivalPower(r, p, now) > calcDefence(p) }];
  }));
  const tokens = Number(L.legacy?.tokens || 0);
  const perks = LEGACY_PERKS.map((x) => ({ ...x, rank: legacyRank(p, x.id), can_buy: legacyRank(p, x.id) < x.max && tokens >= x.cost }));
  const projects = PROJECTS.map((P) => {
    const st = L.projects?.[P.id] || { stage: 0, running: false, ready_at: 0, done: false };
    const next = st.done ? null : P.stages[st.stage];
    const idle = p.crew.filter((c) => !c.assign && !c.merc && !crewOut(c)).length;
    const can_fund = !!next && !st.running && dirtyN >= next.dirty && cleanN >= next.clean && idle >= next.crew;
    return { ...P, stage: st.stage, running: !!st.running, ready_at: st.ready_at || 0, done: !!st.done, next, can_fund, locked: false };
  });
  const influence = DISTRICTS.map((d: any) => {
    const lvl = influenceLvl(p, d.id);
    return { id: d.id, name: d.name, lvl, max: INFLUENCE_MAX, cost: lvl < INFLUENCE_MAX ? influenceCost(lvl) : 0, income_pct: Math.round(lvl * INFLUENCE_FX.income * 100), front_pct: Math.round(lvl * INFLUENCE_FX.front_cap * 100), rival_pct: Math.round(lvl * INFLUENCE_FX.rival_cut * 100), fronts: Object.keys(FRONT_DISTRICT).filter((f) => FRONT_DISTRICT[f] === d.id) };
  });
  const off = L.offshore?.day === dayKey(now) ? L.offshore : { count: 0, total: 0 };
  const hasHacker = offshoreHacker(p);
  const lts = Object.entries(L.lieutenants || {}).map(([cid, v]: any) => ({ cid, ...v, name: p.crew.find((c) => c.id === cid)?.name || "?" }));
  const scaled = {
    daily: Math.max(100 * ((p.streak?.count || 0) + 1), Math.floor(hourly * 0.15 * Math.min(10, (p.streak?.count || 0) + 1))),
    contract: Math.floor(hourly * 0.25),
    elite: Math.floor(hourly * 2),
    pass_per_tier: Math.floor(hourly * 0.05),
  };
  const gated = Object.fromEntries(Object.keys(GATED_CONTENT).map((g) => [g, { unlocked: isUnlocked(p, g), label: GATED_CONTENT[g].label }]));
  const projBadge = projects.filter((x) => x.can_fund).length;
  const perkBadge = perks.some((x) => x.can_buy) ? 1 : 0;
  const badge = claimable.length + projBadge + perkBadge;
  const P = p as any;
  const street = { rate: STREET_LAUNDER.rate, max: streetLaunderMax(p), cd_left: Math.max(0, (Number(P.street_launder_until) || 0) - now), cd: STREET_LAUNDER.cd };
  const declared = Object.fromEntries(Object.keys(p.fronts || {}).map((fid) => [fid, frontDeclaredPerHour(p, fid)]));
  return {
    street,
    declared,
    declared_total: Object.values(declared).reduce((a: number, b: any) => a + b, 0),
    hourly,
    event: ev,
    city: { ...C, boss_name: RIVAL_MAP[C.boss]?.boss, boss_gang: RIVAL_MAP[C.boss]?.name, pct: Math.round((1 - C.hp / C.max_hp) * 1000) / 10, claimable, milestones: CITY_BOSS_MILESTONES, fund_cost_per_pct: cityFundCostPerPct(p, now), fund_left_pct: Math.max(0, 50 - Math.floor((C.dmg.cash / C.max_hp) * 100)) },
    rivals,
    seized: s.seized,
    legacy: { tokens, earned: Number(L.legacy?.earned || 0), retires: Number(L.legacy?.retires || 0), perks, retire_tokens: retireTokens(Number(p.lifetime || 0)), retire_min: RETIRE_MIN_LIFETIME, retire_respect: 2 * Math.max(1, Math.floor(Math.sqrt(Math.max(0, Number(p.lifetime || 0)) / 1_000_000))), fee_cut_pct: Math.round(respectFeeCut(p) * 1000) / 10, heist_bonus_pct: Math.round((respectHeistMult(p) - 1) * 100) },
    gated,
    influence,
    offshore: { ...OFFSHORE, rate: offshoreRate(Math.floor(now / DAY_S), p.heat, ev.offshore), risk: Math.min(OFFSHORE.max_risk, (OFFSHORE.base_risk + p.heat * OFFSHORE.risk_per_heat) * globalCityMods(p, now).riskMult), used: off.count || 0, used_total: off.total || 0, has_hacker: hasHacker },
    lieutenants: { list: lts, max: LIEUTENANT.max, min_lvl: LIEUTENANT.min_lvl, upkeep: lieutenantUpkeep(p, now), promote_cost: LIEUTENANT.promote_cost(lts.length) },
    auction: { ...A, price: auctionPrice(A, now), ends: A.t0 + DAY_S },
    kingpin: { tables: KINGPIN_TABLES, chips: Number(L.chips || 0), shop: CHIP_SHOP },
    projects,
    bests: { ...bests(p), net_worth_now: netWorth(p) },
    scaled,
    elite_min_level: ELITE_MIN_LEVEL,
    upgrade_clean: Object.fromEntries(Object.keys(UPGRADES).filter((k) => k !== "vault").map((k) => [k, upgradeCleanCost(p.upgrades?.[k] || 0)])),
    badge,
    badges: { city: claimable.length, projects: projBadge, legacy: perkBadge },
  };
}
function offshoreHacker(p: Player) {const ids = [...Object.values(p.front_assign || {}), ...activeLieutenants(p).map((l) => l.cid)]; return p.crew.some((c) => c.arch === "hacker" && ids.includes(c.id));}
export function upgradeCleanCost(current: number) { return current < 1 ? 0 : Math.floor(2500 * Math.pow(3, current - 1)); }
export function generateAgencyRecruits(p: Player): any[] {
  const archKeys = Object.keys(ARCHETYPES) as Array<"driver" | "enforcer" | "hacker" | "infiltrator">;
  const count = 6;
  const shuffledPool = [...archKeys, ...archKeys, ...archKeys].sort(() => Math.random() - 0.5);
  const recruits: any[] = [];
  for (let i = 0; i < count; i++) {
    const arch = shuffledPool[i % shuffledPool.length];
    const lvl = 1;
    const crewBase = genCrew(arch, lvl, true);
    const isElite = (crewBase.recruit_tier || 1) >= 3;
    const hirePrice = crewBase.hire_cost || 9000;
    const cleanPrice = Math.round(hirePrice * 0.6);
    const r = {...crewBase, price: hirePrice, clean_price: cleanPrice, elite: isElite, daily_rate: crewBase.daily_rate || calcCrewDailyRate(crewBase),};
    recruits.push(r);
  }
  return recruits;
}
function seededMarketRng(seed: number) {
  let s = (seed | 0) ^ 0x9e3779b9;
  return () => {
    s = Math.imul(s ^ (s >>> 16), 0x85ebca6b);
    s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35);
    return ((s ^ (s >>> 16)) >>> 0) / 4294967296;
  };
}
function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  const rng = seededMarketRng(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
export function generateStore(p: Player, now: number) {
  const currentSlot = Math.floor(now / (12 * H)) + (p.store?.offset || 0);
  if (!p.store) {p.store = { slot: currentSlot, offset: 0, bought: [] };}
  if (!p.store.agency || p.store.slot !== currentSlot) {
    p.store.slot = currentSlot;
    p.store.agency = generateAgencyRecruits(p);
    p.store.bought = [];
  }
  const bought = p.store.bought || [];
  const countBought = (id: string) => bought.filter((x) => x === id).length;
  const bmShuffled = seededShuffle(BLACK_MARKET, currentSlot * 7919 + 101);
  const bmLimit = p.area_don?.archetypeId === "wharf_queen" ? 3 : 5;
  const bmList = bmShuffled.slice(0, bmLimit).map((item) => ({
    ...item,
    price: Math.max(3000, item.price),
    left: Math.max(0, 1 - countBought(item.id)), // Quantity is 1 per cycle for black market items
  }));
  const meleePool = seededShuffle(GEAR.filter((g) => g.slot === "melee"), currentSlot * 4219 + 17);
  const secondaryPool = seededShuffle(GEAR.filter((g) => g.slot === "secondary"), currentSlot * 5381 + 31);
  const primaryPool = seededShuffle(GEAR.filter((g) => g.slot === "primary"), currentSlot * 6577 + 53);
  const pickRotatingWeapons = (pool: typeof GEAR, limit: number) => {
    const picked = pool.slice(0, Math.min(limit, pool.length));
    const hasStarter = picked.some((w) => (w.tier || 1) <= 2);
    if (!hasStarter) {const starter = pool.find((w) => (w.tier || 1) <= 2); if (starter && picked.length > 0) {picked[picked.length - 1] = starter;}}
    return picked;
  };
  const rotatedWeapons = seededShuffle([...pickRotatingWeapons(meleePool, 4), ...pickRotatingWeapons(secondaryPool, 4), ...pickRotatingWeapons(primaryPool, 4),], currentSlot * 9137 + 89);
  const weapons = rotatedWeapons.map((g) => ({
    ...g,
    subcategory: g.slot,
    left: Math.max(0, 1 - countBought(g.id)), // Weapons in Gun Shop restricted to 1 per cycle
  }));
  const efuaDiscount = isGirlfriendActive(p, "efua") ? 0.75 : 1;
  const clothes = seededShuffle(GEAR.filter((g) => ["hat", "top", "bottom", "shoes"].includes(g.slot)), currentSlot * 3571 + 409).map((g) => ({...g, clean: Math.max(1, Math.round(g.price * efuaDiscount)), left: Math.max(0, 1 - countBought(g.id)),}));
  const agencyRecruits: CrewMember[] = (p.store.agency || []) .filter((c) => !p.crew.some((x) => x.id === c.id) && !bought.includes(c.id))
    .map((c) => ({...c, daily_rate: c.daily_rate || calcCrewDailyRate(c), hired: false,} as any));
  const boutiqueBySubcat = ["hat", "top", "bottom", "shoes"].flatMap((sc, scIdx) => {
    const scItems = BOUTIQUE_CATALOG.filter((item) => item.subcategory === sc);
    return seededShuffle(scItems, currentSlot * 6133 + (scIdx + 1) * 997).slice(0, Math.min(12, scItems.length));
  });
  const boutiqueRotated = seededShuffle(boutiqueBySubcat, currentSlot * 8291 + 211);
  const boutique = boutiqueRotated.map((item, idx) => {
    const idHash = item.id.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0);
    const seed = Math.abs((idHash ^ (currentSlot * 2654435761)) >>> 0);
    const hasTier2 = (seed % 100) < Math.floor((item.tier2_chance || 0.65) * 100);
    const t2Key = hasTier2 ? TIER2_LIST[(seed + idx) % TIER2_LIST.length].id : null;
    return {...item, tier2: t2Key, tier2_cat: t2Key ? TIER2_CATEGORIES[t2Key] : null, clean: Math.max(1, Math.round(item.price * efuaDiscount)), left: Math.max(0, 1 - countBought(item.id)),};
  });
  return {black_market: bmList, gun_shop: weapons, gun_shop_subcategories: GUN_SHOP_SUBCATEGORIES, clothes: clothes, boutique: boutique, boutique_subcategories: BOUTIQUE_SUBCATEGORIES, agency: agencyRecruits,};
}
export const MERCHANT_ROTATION_SECONDS = 3 * 86400;
export function generateRandomMerchantListings(p: Player, now: number): Array<{id: string; crew: CrewMember; price: number; hours: number; owner_name: string; createdAt?: number;}> {
  const syndicates = ["Tema Syndicate", "Osu Boys", "Nima Cartel", "Cantonments Shadow", "Jamestown Syndicate", "Ashaiman Network", "Airport Hills Syndicate", "Labadi Smugglers", "Kokomlemle Outfit", "Dansoman Crew",];
  const archetypes = ["hacker", "driver", "enforcer", "infiltrator"];
  const durationOptions = [4, 6, 8, 12, 24, 72];
  const cycleIndex = Math.floor(now / MERCHANT_ROTATION_SECONDS);
  const playerLvl = Math.max(1, p.level || 1);
  const count = 4 + (cycleIndex % 2);
  const listings: Array<{id: string; crew: CrewMember; price: number; hours: number; owner_name: string; createdAt?: number;}> = [];
  for (let i = 0; i < count; i++) {
    const arch = archetypes[i % archetypes.length];
    const lvlVariance = ((cycleIndex * 7 + i * 3) % 5) - 2;
    const targetLvl = Math.max(1, Math.min(50, playerLvl + lvlVariance));
    const crew = genCrew(arch, targetLvl, true);
    const syndicate = syndicates[(cycleIndex * 3 + i * 2) % syndicates.length];
    const hours = durationOptions[(cycleIndex + i * 2) % durationOptions.length];
    const statSum = Object.values(crew.stats || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    const baseRate = Math.floor(targetLvl * 220 + statSum * 18);
    const price = Math.max(1000, Math.floor(baseRate * (hours / 4) * 0.85));
    const listingId = `m_merc_${cycleIndex}_${i}_${arch}`;
    listings.push({id: listingId, crew: {...crew, id: listingId, owner_name: syndicate,}, price, hours, owner_name: syndicate, createdAt: now,});
  }
  const activeMercListingIds = new Set((p.crew || []).filter((c) => c.merc && c.listing_id).map((c) => c.listing_id));
  return listings.filter((l) => !activeMercListingIds.has(l.id));
}
export function calcDerived(p: Player, now: number) {
  if (!p.market_next_refresh || now >= p.market_next_refresh || !p.market_listings || p.market_listings.length === 0) {
    p.market_next_refresh = (Math.floor(now / MERCHANT_ROTATION_SECONDS) + 1) * MERCHANT_ROTATION_SECONDS;
    p.market_listings = generateRandomMerchantListings(p, now);
  }
  if (p.crew && p.crew.length > 0) {
    const expiredMercs = p.crew.filter((c) => c.merc && c.merc_until && now >= c.merc_until);
    if (expiredMercs.length > 0) {
      expiredMercs.forEach((m) => {
        const isSystem = !m.owner_id || m.owner_id === "system_npc" || (m.origin_listing && (m.origin_listing.ownerId === "system_npc" || !m.origin_listing.ownerId));
        if (isSystem) {
          if (!p.market_listings) p.market_listings = [];
          if (m.origin_listing) {if (!p.market_listings.some((l) => l.id === m.origin_listing.id)) {p.market_listings.push({...m.origin_listing, status: "available",});}} else if (m.listing_id && !p.market_listings.some((l) => l.id === m.listing_id)) {
            p.market_listings.push({
              id: m.listing_id,
              crew: { ...m, merc: false, merc_until: undefined, assign: null },
              price: m.rent_price || 2000,
              hours: m.rent_hours || 4,
              owner_name: m.owner_name || "Merchant Exchange",
            });
          }
        }
        unassignEverywhere(p, m.id, true);
        if (!p.log) p.log = [];
        p.log.unshift({
          t: now,
          msg: isSystem
            ? `Mercenary contract ended: ${m.name} (${m.arch?.toUpperCase()}) returned back to the merchant page.`
            : `Mercenary contract ended: ${m.name} (${m.arch?.toUpperCase()}) contract finished and returned back to ${m.owner_name || "their owner"}.`,
          kind: "info",
        });
      });
      p.crew = p.crew.filter((c) => !(c.merc && c.merc_until && now >= c.merc_until));
    }
  }
  if (p.facility_builds && p.facility_builds.length > 0) {
    const completedBuilds = p.facility_builds.filter(b => now >= b.end);
    completedBuilds.forEach(b => {
        const fac = MANSION_FACILITIES[b.fid];
        const curLvl = p.facilities[b.fid] || 0;
        p.facilities[b.fid] = curLvl + 1;
        if (!p.facility_condition) p.facility_condition = {};
        p.facility_condition[b.fid] = 100;
        if (curLvl === 0 && b.slotIdx !== undefined) {
            if (!p.installed_facilities) p.installed_facilities = [];
            p.installed_facilities = p.installed_facilities.filter(f => f.facilityId !== b.fid && f.slotIdx !== b.slotIdx);
            p.installed_facilities.push({ slotIdx: b.slotIdx, facilityId: b.fid });
        }
        const crew = p.crew.find(c => c.id === b.crew_id);
        if (crew && crew.assign === `build:${b.fid}`) crew.assign = null;
        p.xp = (p.xp || 0) + 50;
        p.log.unshift({t: now, msg: `${fac?.name || b.fid} construction completed!`, kind: "good",});
    });
    p.facility_builds = p.facility_builds.filter(b => now < b.end);
  }
  reconcileCrewAssignments(p, now);
  syncTestShift(p);
  settleHeat(p, now);
  const stars = heatStars(p.heat);
  const tier = heatTier(p.heat);
  const tierObj = stars === 0 ? { tier: 0, name: "Low Profile" } : (HEAT_TIERS[tier - 1] || { tier: 0, name: "Low Profile" });
  const rate = totalRate(p, now);
  const vCap = vaultCap(p);
  const def = calcDefence(p);
  const pow = calcPower(p);
  const fee = launderFee(p.heat, p, undefined, now);
  const hustlesAcc: Record<string, {
    rate: number;
    next_rate: number;
    cost: number;
    today_earned: number;
    daily_cap: number | null;
    daily_capped: boolean;
    has_manager?: boolean;
    managers?: string[];
    remaining_today: number;
    real_range: string;
    real_desc?: string;
    lvl: number;
    max_lvl: number;
    upgrade_cost: number;
    condition: number;
    condition_state: ConditionTier;
    repair: ReturnType<typeof repairCosts>;
    accrued: number;
  }> = {};
  HUSTLES.forEach((h) => {
    const lvl = 1;
    const todayEarned = getHustleTodayEarned(p, h.id, now);
    const plot = (p.player_plots || []).find((pl) => pl.hustleID === h.id);
    const hc = hustleCond(p, h.id, plot?.plotID);
    const activeMgrs = activeAssignedHustleCrew(p, h.id, now, plot?.plotID);
    const hasManager = plot ? hustleManagers(p, h.id, plot.plotID).length > 0 : activeMgrs.length > 0;
    const mgrs = plot ? hustleManagers(p, h.id, plot.plotID) : [];
    const baseHustleRate = hustleRate(h, 1, p, now, plot?.plotID);
    hustlesAcc[h.id] = {
      rate: baseHustleRate,
      next_rate: baseHustleRate,
      cost: hustleCost(h, lvl, now),
      today_earned: todayEarned,
      daily_cap: null, // v9: managers no longer cap income
      daily_capped: false,
      has_manager: hasManager,
      can_repair: activeMgrs.length > 0,
      managers: mgrs,
      remaining_today: Infinity,
      lvl: 1,
      max_lvl: 1,
      upgrade_cost: 0, // Side hustle upgrade removed
      condition: round2(hc),
      condition_state: conditionTier(hc),
      repair: repairCosts("hustle", h.id, lvl || 1, hc),
      accrued: lvl > 0 ? accrued(p, h.id, now) : 0,
      real_range: `GH₵${h.income}/min (base)`,
      real_desc: h.real_desc,
      seized_by: seizedBy(p, "hustle", h.id),
      locked: !isUnlocked(p, h.gate),
    } as any;
  });
  const cds = p.cooldowns || { launder_until: 0, heist_until: 0, front: {} };
  const slotsMax = batchSlots(p);
  const activeWashBatches = (p.batches || []).filter((b) => Number(b.end || 0) > now);
  const activeWashCount = activeWashBatches.length;
  const nextWashSlotAt = activeWashCount >= slotsMax ? Math.min(...activeWashBatches.map((b) => Number(b.end || 0))) : 0;
  const launderLeft = nextWashSlotAt > now ? Math.max(0, nextWashSlotAt - now) : 0;
  const frontsAcc: Record<string, any> = {};
  FRONTS.forEach((f) => {
    const lvl = p.fronts[f.id] || 0;
    const fc = frontCond(p, f.id);
    const placedPlot = (p.player_plots || []).find((pl) => pl.isUnlocked && pl.frontID === f.id);
    const buildingPlot = (p.player_plots || []).find((pl) => pl.building?.fid === f.id);
    frontsAcc[f.id] = {
      cap: frontCapacity(p, f, Math.max(1, lvl)),
      cost: frontCost(f, lvl),
      dur: frontDuration(f, p, now),
      fee: launderFee(p.heat, p, f.id, now),
      condition: round2(fc),
      condition_state: conditionTier(fc),
      repair: repairCosts("front", f.id, lvl || 1, fc),
      has_manager: !!p.front_assign?.[f.id],
      can_repair: Boolean(activeAssignedFrontCrew(p, f.id, now)),
      seized_by: seizedBy(p, "front", f.id),
      locked: !isUnlocked(p, f.gate),
      district: frontDistrictId(p, f.id) || FRONT_DISTRICT[f.id] || null,
      placed_plot: placedPlot ? placedPlot.plotID : null,
      cooldown_left: Math.max(0, (cds.front?.[f.id] || 0) - now),
      currency: f.currency || (f.id === "chopbar" ? "dirty" : "clean"),
      build_crew: frontBuildCrew(f),
      build_time: frontBuildTime(f),
      is_building: Boolean(buildingPlot),
      building_plot: buildingPlot ? buildingPlot.plotID : null,
    };
  });
  const upgradesAcc: Record<string, number> = {};
  Object.entries(UPGRADES).forEach(([k, up]) => {const current = p.upgrades[k] || 0; upgradesAcc[k] = k === "vault" ? vaultUpgradeCost(current) : Math.floor(up.cost * Math.pow(1.5, current));});
  const growTimes: Record<string, number> = {};
  const prices: Record<string, number> = {};
  const lightUp = p.farm?.up?.lights || 0;
  const farmSpeedBonus = activeTier2Effects(p, now).farmSpeedBonus;
  STRAINS.forEach((s) => {growTimes[s.id] = Math.max(10, Math.floor(s.grow * Math.max(0.25, 1 - lightUp * 0.1 - farmSpeedBonus))); prices[s.id] = s.price;});
  const upCost: Record<string, number> = {};
  Object.entries(FARM.upgrades).forEach(([k, up]) => {const lvl = p.farm?.up?.[k] || 0; upCost[k] = Math.floor(up.cost * Math.pow(3, lvl));});
  const plotCost = Math.floor(FARM.plot_cost * Math.pow(FARM.plot_growth, p.farm?.plots?.length || 0));
  const crewEff: Record<string, Record<string, number>> = {};
  const crewWpow: Record<string, number> = {};
  const crewWdef: Record<string, number> = {};
  p.crew.forEach((c) => {
    crewEff[c.id] = {brains: crewStat(c, "brains", p), wheels: crewStat(c, "wheels", p), muscle: crewStat(c, "muscle", p), stealth: crewStat(c, "stealth", p),};
    crewWpow[c.id] = loadoutPower(p, c.loadout, c);
    crewWdef[c.id] = loadoutDefense(p, c.loadout, c);
  });
  const store = generateStore(p, now);
  const storeNext = (Math.floor(now / (12 * H)) + 1) * (12 * H);
  const facCondition = p.facility_condition || {};
  const facAssign = p.facility_assign || {};
  let totalBuiltCond = 0;
  let builtCount = 0;
  const facilitiesList = Object.entries(MANSION_FACILITIES).map(([fid, fac]) => {
    const lvl = p.facilities?.[fid] || 0;
    const condition = round2(facCondition[fid] !== undefined ? facCondition[fid] : 100);
    if (lvl > 0) {totalBuiltCond += condition; builtCount += 1;}
    const condition_state = conditionTier(condition);
    const assignedCids = facAssign[fid] || [];
    const assignedCrew = assignedCids.map((cid) => p.crew.find((c) => c.id === cid)).filter(Boolean);
    const maxCrewSlots = lvl >= 2 ? 2 : 1;
    const canUpgrade = lvl < fac.max;
    const uc = facilityUpgradeCost(fid, lvl, p);
    const costDirty = uc.dirty;
    const costClean = uc.clean;
    const rc = repairCosts("facility", fid, lvl, condition);
    const quickRepairDirty = rc.quick_dirty;
    const overhaulRepairDirty = rc.overhaul_dirty;
    const overhaulRepairClean = rc.overhaul_clean;
    return {
      ...fac,
      lvl,
      condition,
      condition_state,
      assigned_crew: assignedCrew,
      max_crew_slots: maxCrewSlots,
      can_upgrade: canUpgrade,
      cost_dirty: costDirty,
      cost_clean: costClean,
      quick_repair_dirty: quickRepairDirty,
      overhaul_repair_dirty: overhaulRepairDirty,
      overhaul_repair_clean: overhaulRepairClean,
    };
  });
  const baseIntegrity = builtCount > 0 ? Math.round(totalBuiltCond / builtCount) : 100;
  const bossPerksList = Object.entries(BOSS_PERKS).map(([pid, perk]) => {
    const rank = p.boss_perks?.[pid] || 0;
    const max = Math.min(perk.max, BOSS_PERK_MAX_RANK);
    return {...perk, max, rank: Math.min(rank, max), can_upgrade: rank < max,};
  });
  const plots = (p.player_plots || INITIAL_PLAYER_PLOTS).map((pl) => ({
    plotID: pl.plotID,
    turfZoneId: pl.turfZoneId || TURF_PLOT_ZONE_IDS[pl.plotID] || `zone_${pl.plotID + 1}`,
    streetName: pl.streetName || GHANA_STREET_NAMES[pl.plotID] || `Plot ${pl.plotID + 1}`,
    customName: pl.customName || undefined,
    isUnlocked: !!pl.isUnlocked,
    plotUnlockFee: landFee(pl.plotID),
    hustleID: pl.frontID ? null : (pl.hustleID || null),
    hustle: !pl.frontID && pl.hustleID ? HUSTLE_MAP[pl.hustleID] || null : null,
    frontID: pl.frontID || null,
    frontObj: pl.frontID ? FRONT_MAP[pl.frontID] || null : null,
    front: pl.frontID ? frontsAcc[pl.frontID] || null : null,
    building: pl.building || null,
  }));
  const freePlots = plots.filter((pl) => pl.isUnlocked && !pl.hustleID && !pl.frontID && !pl.building).length;
  const nextLand = plots.find((pl) => !pl.isUnlocked) || null;
  const firstClaimed = !!(p as any).first_business_claimed;
  const heistLeft = Math.max(0, (cds.heist_until || 0) - now);
  const cooldowns = {
    launder_left: launderLeft,
    launder_until: nextWashSlotAt,
    active_washes: activeWashCount,
    max_washes: slotsMax,
    heist_left: heistLeft,
    heist_until: cds.heist_until || 0,
    heist_left_by: Object.fromEntries(HEISTS.map((t) => [t.id, heistCooldownLeft(p, t.id, now)])),
    heist_until_by: Object.fromEntries(HEISTS.map((t) => [t.id, Number(cds.heist_by?.[t.id] || 0)])),
    front_left: Object.fromEntries(FRONTS.map((f) => [f.id, Math.max(0, (cds.front?.[f.id] || 0) - now)])),
    front_until: Object.fromEntries(FRONTS.map((f) => [f.id, cds.front?.[f.id] || 0])),
    robbery_left_by: Object.fromEntries(ROBBERIES.map((t) => [t.id, Math.max(0, (cds.robbery_by?.[t.id] || 0) - now)])),
    robbery_until_by: Object.fromEntries(ROBBERIES.map((t) => [t.id, Number(cds.robbery_by?.[t.id] || 0)])),
    robbery_global_left: Math.max(0, (cds.robbery_until || 0) - now),
    robbery_global_until: cds.robbery_until || 0,
    gf_date_left_by: Object.fromEntries(GIRLFRIENDS.map((g) => [g.id, Math.max(0, (cds.gf_date_by?.[g.id] || 0) - now)])),
    gf_date_until_by: Object.fromEntries(GIRLFRIENDS.map((g) => [g.id, Number(cds.gf_date_by?.[g.id] || 0)])),
    gf_court_left_by: Object.fromEntries(GIRLFRIENDS.map((g) => [g.id, Math.max(0, (cds.gf_court_by?.[g.id] || 0) - now)])),
    gf_court_until_by: Object.fromEntries(GIRLFRIENDS.map((g) => [g.id, Number(cds.gf_court_by?.[g.id] || 0)])),
  };
  const dirtyN = Number(p.dirty || 0);
  const cleanN = Number(p.clean || 0);
  const isArr = p.arrested_until ? now < p.arrested_until : false;
  const ownedHustles = Object.keys(p.hustles || {}).filter((k) => HUSTLE_MAP[k]);
  const placedFrontIds = new Set(plots.filter((pl) => pl.isUnlocked && pl.frontID).map((pl) => pl.frontID!));
  const ownedFronts = FRONTS.filter((f) => (p.fronts[f.id] || 0) > 0 && placedFrontIds.has(f.id));
  const hustleCollect = ownedHustles.filter((k) => !hustlesAcc[k].has_manager && hustlesAcc[k].accrued >= Math.max(1, hustlesAcc[k].rate * 5)).length;
  const hustleWorn = ownedHustles.filter((k) => hustleCond(p, k) < CONDITION_THRESHOLDS.operational).length;
  const hustleUpg = 0;
  const freeSlot = activeWashCount < slotsMax;
  const frontReadyIds = ownedFronts .filter((f) => freeSlot && !isArr && cooldowns.front_left[f.id] <= 0 && frontsAcc[f.id].cap > 0 && dirtyN > 0 && !p.batches.some((b) => b.front === f.id)) .map((f) => f.id);
  const batchReady = p.batches.filter((b) => now >= b.end).length;
  const frontWorn = ownedFronts.filter((f) => frontCond(p, f.id) < CONDITION_THRESHOLDS.operational).length;
  const frontUpg = 0;
  const idleCrew = p.crew.filter((c) => !c.assign && !c.merc && !crewOut(c)).length;
  const nextLandCash = cleanN;
  const buildCashForStart = Math.max(cleanN, dirtyN);
  const startable = HUSTLES.filter((h) => isUnlocked(p, h.gate) && buildCashForStart >= hustleCost(h, 0) && idleCrew >= (h.build_crew || 1));
  const landClaim = firstClaimed ? 0 : 1;
  const plotUnlock = firstClaimed && nextLand && nextLandCash >= nextLand.plotUnlockFee && startable.length ? 1 : 0;
  const plotUpg = firstClaimed && freePlots > 0 && startable.length ? 1 : 0;
  const facWornIds = facilitiesList.filter((f) => f.lvl > 0 && f.condition < CONDITION_THRESHOLDS.operational).map((f) => f.id || "");
  const facUpgIds = facilitiesList.filter((f) => f.can_upgrade && dirtyN >= f.cost_dirty && cleanN >= f.cost_clean).map((f) => f.id || "");
  const facStationIds = idleCrew > 0 ? facilitiesList.filter((f) => f.lvl > 0 && f.assigned_crew.length < f.max_crew_slots).map((f) => f.id || "") : [];
  const vaultUpg = (p.upgrades?.vault || 0) < UPGRADES.vault.max && cleanN >= upgradesAcc.vault ? 1 : 0;
  const heistClaim = p.heists.filter((h: any) => h.end <= now).length;
  const heistLimitHit = (p.heist_day?.day === dayKey(now) ? p.heist_day.count : 0) >= heistLimit(p, now);
  const heistReadyIds = HEISTS.filter((t) => !(t as any).storyOnly && !(p.heists || []).some((h: any) => h.tpl === t.id) && (p.cooldowns?.heist_by?.[t.id] || 0) > 0 && heistCooldownLeft(p, t.id, now) <= 0 && isUnlocked(p, t.gate)).map((t) => t.id);
  const heistReady = !isArr && !heistLimitHit ? heistReadyIds.length : 0;
  const facilitiesBadge = facWornIds.length + facUpgIds.length + facStationIds.length;
  const compoundBadge = vaultUpg;
  const bossBadge = 0;
  const empireBadge = hustleCollect + hustleWorn + frontReadyIds.length + batchReady + frontWorn + frontUpg + landClaim + plotUnlock + plotUpg;
  const luxRot = luxuryRotation(now);
  const luxOwned = (p as any).luxury || {};
  const luxItems = LUXURY_CATALOG.map((it) => {
    const price = luxuryPrice(it.id, now, p);
    const available = !it.limited || luxRot.ids.includes(it.id);
    const ownedQty = typeof luxOwned[it.id] === "number" ? (luxOwned[it.id] > 1000000000 ? 1 : luxOwned[it.id]) : (luxOwned[it.id] ? 1 : 0);
    const isOwned = ownedQty > 0;
    const canBuyMore = available && ownedQty < 999999 && cleanN >= price;
    return {...it, price, base_price: it.price, owned: isOwned, owned_qty: ownedQty, owned_at: luxOwned[it.id] || 0, available, deal: luxRot.deal === it.id, affordable: canBuyMore, can_buy_more: canBuyMore,};
  });
  const luxAffordableNew = luxItems.filter((i) => i.affordable && !((p as any).lux_seen || []).includes(i.id)).map((i) => i.id);
  const luxRotNew = (p as any).lux_rot_seen !== luxRot.idx ? 1 : 0;
  const luxNext = luxItems.filter((i) => !i.owned && i.available).sort((a, b) => a.price - b.price)[0] || null;
  const luxury = {
    items: luxItems,
    categories: LUXURY_CATEGORIES,
    effects: luxuryEffects(p),
    sets: luxurySetProgress(p),
    rotation: luxRot,
    owned_count: luxItems.filter((i) => i.owned).length,
    total: luxItems.length,
    estate_value: luxItems.reduce((a, i) => a + i.base_price * (i.owned_qty || 0), 0),
    next_id: luxNext?.id || null,
    affordable_new: luxAffordableNew,
    badge: luxAffordableNew.length + luxRotNew,
  };
  const workshopBenches = (p.workshop?.benches || []).map((b, i) => {
    const w = CRAFTABLE_WEAPONS.find((x) => x.id === b.weaponId);
    return {...b, idx: i, weapon: w, ready: b.weaponId && now >= b.end, rem: b.weaponId ? Math.max(0, b.end - now) : 0, pct: b.weaponId ? Math.min(100, Math.round(((now - b.start) / (b.end - b.start)) * 100)) : 0,};
  });
  const workshopUpCosts = Object.fromEntries(
    Object.entries({ ...WORKSHOP.upgrades, ...WORKSHOP_CRAFTING.upgrades }).map(([k, up]) => {const lvl = p.workshop?.up?.[k] || 0; return [k, Math.round(up.cost * Math.pow(3, lvl))];})
  );
  const workshopBenchCost = Math.floor(WORKSHOP.bench_cost * Math.pow(WORKSHOP.bench_growth, p.workshop?.benches?.length || 0));
  const methlabBenches = (p.methlab?.benches || []).map((b, idx) => {
    const prod = b.productId ? METHLAB_MAP[b.productId] : null;
    const ready = b.productId && b.start > 0 ? now >= b.end : false;
    const pct = b.productId && b.start > 0 && b.end > b.start ? Math.min(100, Math.round(((now - b.start) / (b.end - b.start)) * 100)) : 0;
    return {...b, idx, product: prod, ready, pct, left: b.end > now ? Math.max(0, Math.ceil(b.end - now)) : 0,};
  });
  const methlabUpCosts = Object.fromEntries(Object.entries(METHLAB.upgrades).map(([k, up]) => {const lvl = p.methlab?.up?.[k] || 0; return [k, Math.round(up.cost * Math.pow(3, lvl))];}));
  const methlabBenchCost = Math.floor(METHLAB.bench_cost * Math.pow(METHLAB.bench_growth, p.methlab?.benches?.length || 0));
  const miningRigs = (p.mining?.rigs || []).map((r, idx) => {
    const min = r.mineralId ? MINERAL_MAP[r.mineralId] : null;
    const ready = r.mineralId && r.start > 0 ? now >= r.end : false;
    const pct = r.mineralId && r.start > 0 && r.end > r.start ? Math.min(100, Math.round(((now - r.start) / (r.end - r.start)) * 100)) : 0;
    return {...r, idx, mineral: min, ready, pct, left: r.end > now ? Math.max(0, Math.ceil(r.end - now)) : 0,};
  });
  const miningUpCosts = Object.fromEntries(Object.entries(MINING.upgrades).map(([k, up]) => {const lvl = p.mining?.up?.[k] || 0; return [k, Math.round(up.cost * Math.pow(3, lvl))];}));
  const miningRigCost = Math.floor(MINING.rig_cost * Math.pow(MINING.rig_growth, p.mining?.rigs?.length || 0));
  const currentHour = Math.floor(now / 3600);
  const stockVolMult = getEraModifiers(p.worldSim?.era?.eraId).stockVolatilityMult;
  const commoditiesList = SMUGGLE_COMMODITIES.map(c => {
    const seed = (c.id.split("").reduce((a, b) => a + b.charCodeAt(0), 0) + currentHour) % 100;
    const variance = ((seed - 50) / 200) * stockVolMult;
    const buyPrice = Math.max(100, Math.floor(c.basePrice * (1 + variance)));
    const sellPrice = Math.min(buyPrice - 1, Math.max(90, Math.floor(c.basePrice * (1 + variance) * 0.92)));
    const held = p.commodities_held?.[c.id] || 0;
    return {...c, buyPrice, sellPrice, held, variancePct: Math.round(variance * 100),};
  });
  const bigManPerksList = BIG_MAN_PERKS.map(perk => ({...perk, owned: (p.big_man_perks || []).includes(perk.id),}));
  const turfZonesList = TURF_ZONES.map(z => ({...z, control: p.turf_control?.[z.id] || 0,}));
  const late = lateGameDerived(p, now);
  const medical = medicalInfo(p, now);
  const achievementsEval = evaluateAchievements(p, { power: pow, defence: def });
  const seasonMilestonesClaimable = SEASON_MILESTONES.filter((m) => (p.season?.points || 0) >= m.points && !(p.season_milestones_claimed || []).includes(m.id)).length;
  const crewRequestCount = (p.crew || []).filter((c) => !c.merc && !c.assign && !crewOut(c, now) && c.active_request && c.active_request.expires_at > now).length;
  const methlabReadyAny = methlabBenches.some((b) => b.ready) || Object.values(p.facility_sites?.methlab || {}).some((site) => (site?.benches || []).some((b) => b?.productId && b.start > 0 && now >= b.end));
  const miningReadyAny = miningRigs.some((r) => r.ready) || Object.values(p.facility_sites?.mining || {}).some((site) => (site?.rigs || []).some((r) => r?.mineralId && r.start > 0 && now >= r.end));
  const badges = {
    medical: { injured: medical.injured, healed: Number((p as any).med_healed) || 0, total: medical.injured + (Number((p as any).med_healed) || 0) },
    late: late.badge,
    empire: empireBadge,
    crew: facStationIds.length + crewRequestCount,
    crew_requests: crewRequestCount,
    heists: heistReady + heistClaim,
    workshop: workshopBenches.some((b) => b.ready) ? 1 : 0,
    methlab: methlabReadyAny ? 1 : 0,
    mining: miningReadyAny ? 1 : 0,
    market: luxury.badge,
    boutique: luxury.badge,
    stats: achievementsEval.claimableCount,
    season: seasonMilestonesClaimable,
    more: facilitiesBadge + compoundBadge + bossBadge + late.badge + achievementsEval.claimableCount + seasonMilestonesClaimable + (workshopBenches.some((b) => b.ready) ? 1 : 0) + (methlabReadyAny ? 1 : 0) + (miningReadyAny ? 1 : 0),
    mansion: facilitiesBadge + compoundBadge + bossBadge,
    skills: facilitiesBadge + compoundBadge + bossBadge,
    skill_tabs: { boss: bossBadge, compound: compoundBadge, garage: 0 },
    mansion_tabs: { facilities: facilitiesBadge, mansion: compoundBadge, garage: 0, boss: bossBadge, compound: compoundBadge },
    hustles: { collect: hustleCollect, worn: hustleWorn, upgrade: hustleUpg, total: hustleCollect + hustleWorn + hustleUpg },
    fronts: { ready: frontReadyIds, batch_ready: batchReady, worn: frontWorn, upgrade: frontUpg, total: frontReadyIds.length + batchReady + frontWorn + frontUpg },
    land: { claim: landClaim, buy: plotUnlock, start: plotUpg, total: landClaim + plotUnlock + plotUpg },
    facilities: { worn: facWornIds, upgrade: facUpgIds, station: facStationIds },
    heist: { ready: heistReady, claim: heistClaim, ready_ids: heistReadyIds },
    vault_upgrade: vaultUpg,
  };
  return {
    late,
    luxury,
    medical,
    interlinks: computeEmpireInterlinks(p),
    crew_synergies: evaluateCrewSynergies(p.crew, now),
    achievements: achievementsEval,
    global_city_event: derivedGlobalCityEvent(p, now),
    rival_events: { log: (p.rival_event_log || []).slice(0, 60), chance_pct: Math.round(rivalEventChance(p, now) * 10000) / 100, arch_rival: archRivalId(p), away: p.away_summary || null, unseen: (p.rival_event_log || []).filter((e) => e.t > (Number((p as any).rival_log_seen) || 0)).length },
    territory_alerts: deriveTerritoryAlerts(p, now),
    rival_truces: p.rival_truces || {},
    land: plots,
    free_land: freePlots,
    next_land: nextLand,
    first_business_claimed: firstClaimed,
    first_free_hustle: FIRST_FREE_HUSTLE,
    hustle_catalog: HUSTLES.map((h) => ({
      hid: h.id,
      name: h.name,
      income: h.income,
      cost: hustleCost(h, 0),
      owned: false,
      plot_count: (p.player_plots || []).filter((pl) => pl.isUnlocked && pl.hustleID === h.id).length,
      tier: h.tier || 1,
      build_crew: h.build_crew || 1,
      build_time: h.build_time || 20,
      locked: !isUnlocked(p, (h as any).gate),
      lock_label: (h as any).gate ? GATED_CONTENT[(h as any).gate]?.label || "" : "",
    })),
    active_launder_syndicates: p.rival_launder_day?.active_syndicates || [],
    rival_launder: Object.fromEntries(
      RIVALS.map((r) => {
        const rel = p.rival_relations?.[r.id] ?? 50;
        const grudge = p.grudges?.[r.id] ?? 0;
        const cap = p.rival_launder_caps?.[r.id] ?? 5000;
        const comm = calcRivalCommission(RIVAL_LAUNDER_BASE_COMMISSION, rel, grudge);
        const rel_label = rel >= 80 ? "Trusted Ally" : rel >= 60 ? "Friendly" : rel >= 40 ? "Neutral" : rel >= 20 ? "Tense" : "Hostile";
        const dk = dayKey(now);
        const activeSyndicates = p.rival_launder_day?.active_syndicates || [];
        const isActiveToday = activeSyndicates.includes(r.id);
        const usedToday = p.rival_launder_day?.day === dk && !!p.rival_launder_day?.used?.[r.id];
        return [
          r.id,
          {
            cap,
            relationship: rel,
            relationship_label: rel_label,
            grudge,
            commission_rate: comm,
            clean_rate: Math.round((1 - comm) * 1000) / 1000,
            is_active_today: isActiveToday,
            used_today: usedToday,
            can_launder_today: isActiveToday && !usedToday,
          },
        ];
      })
    ),
    cooldowns,
    badges,
    world_atmo: playerAtmosphereMods(p),
    stars,
    tier,
    tier_name: tierObj.name,
    rate,
    tap_value: Math.max(1, Math.min(2500, Math.floor((Math.floor(rate * 0.25) + (p.level || 1) * 10 + 4) / 10))),
    fee,
    vault_cap: vCap,
    defence: def,
    power: pow,
    boss_power: loadoutPower(p, p.loadout),
    boss_defense: loadoutDefense(p, p.loadout),
    crew_cap: crewCapLimit(p),
    apartment_crew_bonus: apartmentCrewBonus(p),
    apartments: APARTMENTS.map((apt) => {
      const owned = Boolean(p.apartments?.[apt.id]?.owned);
      const condition = round2(apartmentCond(p, apt.id));
      const active = owned && condition >= CONDITION_THRESHOLDS.worn;
      const assigned_crew_id = p.apartment_assign?.[apt.id] || null;
      const turf_unlocked = isTurfZoneUnlockedForPlayer(p, apt.turfId);
      return { ...apt, owned, condition, active, maint_due: 0, assigned_crew_id, turf_unlocked };
    }),
    bribe_cost: computeBribeCost(p, now),
    bribes_used_today: getDailyBribeCount(p, now),
    bribe_daily_limit: DAILY_BRIBE_LIMIT,
    bribe_scale_mult: getDailyBribeMultiplier(getDailyBribeCount(p, now)),
    can_bribe_today: getDailyBribeCount(p, now) < DAILY_BRIBE_LIMIT,
    can_lie_low: p.last_lie_low_day !== dayKey(now),
    heat_cooling_per_hour: heatCoolRatePerHour(p, now),
    assassin_contact: ASSASSIN_CONTACT,
    daily_hustle_cap: DAILY_HUSTLE_CAP,
    xp_needed: xpNeeded(p.level),
    slots: batchSlots(p),
    offline_cap_h: p.upgrades?.safehouse ? 24 : 12,
    hustles: hustlesAcc,
    fronts: frontsAcc,
    upgrades: upgradesAcc,
    facilities: facilitiesList,
    boss_perks: bossPerksList,
    base_integrity: baseIntegrity,
    facility_condition: facCondition,
    facility_assign: facAssign,
    farm: {
      grow: growTimes,
      speed_bonus: farmSpeedBonus,
      prices: prices,
      up_cost: upCost,
      plot_cost: plotCost,
      heat: p.farm?.heat_reset_at && now >= p.farm.heat_reset_at ? 0 : Math.max(0, round2(Number(p.farm?.heat || 0))),
      heat_reset_in: p.farm?.heat_reset_at && p.farm.heat_reset_at > now ? Math.max(0, Math.ceil(p.farm.heat_reset_at - now)) : 0,
    },
    store: store,
    store_next: storeNext,
    workshop: {
      benches: workshopBenches,
      up_costs: workshopUpCosts,
      bench_cost: workshopBenchCost,
      is_max_benches: (p.workshop?.benches?.length || 0) >= WORKSHOP.max_benches,
      heat: p.workshop?.heat_reset_at && now >= p.workshop.heat_reset_at ? 0 : Math.max(0, round2(Number(p.workshop?.heat || 0))),
      heat_reset_in: p.workshop?.heat_reset_at && p.workshop.heat_reset_at > now ? Math.max(0, Math.ceil(p.workshop.heat_reset_at - now)) : 0,
    },
    methlab: {
      benches: methlabBenches,
      up_costs: methlabUpCosts,
      bench_cost: methlabBenchCost,
      is_max_benches: (p.methlab?.benches?.length || 0) >= METHLAB.max_benches,
      stash: p.methlab?.stash || {},
      heat: p.methlab?.heat_reset_at && now >= p.methlab.heat_reset_at ? 0 : Math.max(0, round2(Number(p.methlab?.heat || 0))),
      heat_reset_in: p.methlab?.heat_reset_at && p.methlab.heat_reset_at > now ? Math.max(0, Math.ceil(p.methlab.heat_reset_at - now)) : 0,
    },
    mining: {
      rigs: miningRigs,
      up_costs: miningUpCosts,
      rig_cost: miningRigCost,
      is_max_rigs: (p.mining?.rigs?.length || 0) >= MINING.max_rigs,
      stash: p.mining?.stash || {},
      heat: p.mining?.heat_reset_at && now >= p.mining.heat_reset_at ? 0 : Math.max(0, round2(Number(p.mining?.heat || 0))),
      heat_reset_in: p.mining?.heat_reset_at && p.mining.heat_reset_at > now ? Math.max(0, Math.ceil(p.mining.heat_reset_at - now)) : 0,
    },
    area_don: p.area_don || null,
    area_don_cooldown_left: Math.max(0, (p.area_don_cooldown_until || 0) - now),
    big_man_perks: bigManPerksList,
    commodities: commoditiesList,
    turf_zones: turfZonesList,
    restock_cost: Math.floor(250 * (1 - activeTier2Effects(p, now).bribeDiscount)),
    crew_eff: crewEff,
    crew_wpow: crewWpow,
    crew_wdef: crewWdef,
    fortify_cost: 40 + (p.raid?.fortify || 0) * 25,
    lawyer_left: Math.max(0, 2 - (p.lawyer_week?.count || 0)),
    boss: RIVALS[Math.floor(now / (7 * 86400)) % RIVALS.length].id,
    respect_gain: computeRespectGain(p),
    legacy_bonuses: getPrestigeLegacyBonuses(p),
    prestige_tier: getPrestigeTierTitle(p.prestige?.count || 0),
    counter_raid_windows: p.counter_raid_windows || {},
    mult: Number(mult(p, now).toFixed(2)),
    is_arrested: p.arrested_until ? now < p.arrested_until : false,
    arrest_left: p.arrested_until ? Math.max(0, p.arrested_until - now) : 0,
    bail_cost: 250,
    rival_powers: Object.fromEntries(RIVALS.map((r) => [r.id, getRivalPower(r, p, now)])),
    rival_profiles: Object.fromEntries(RIVALS.map((r) => [r.id, getRivalDailyProfile(r, p, now)])),
    heist_count: (p.heist_day?.day === dayKey(now) ? p.heist_day.count : 0),
    heist_limit: heistLimit(p, now),
    ...(() => {
      const hpStatus = getHeistPrepStatus(p, now);
      return {
        heist_plans: hpStatus.plans,
        heist_prep: {
          plans: hpStatus.plans,
          maxPlans: hpStatus.maxPlans,
          readyCount: hpStatus.readyCount,
          activeCount: hpStatus.activeCount,
          tableCount: hpStatus.tableCount,
        },
      };
    })(),
    turf_heist_bonus: Math.round((turfHeistBonus(p, p.district).payoutMult - 1) * 10000) / 10000,
    ...(() => {
      const payrollStats = calcCrewAndSpecialistPayroll(p);
      return {
        crew_daily_payroll: payrollStats.totalPayroll,
        crew_roster_payroll: payrollStats.crewPayroll,
        specialist_daily_payroll: payrollStats.specialistPayroll,
        specialist_payroll_count: payrollStats.specialistCount,
        payroll_can_afford: BigInt(p.clean) >= BigInt(payrollStats.totalPayroll) || BigInt(p.dirty) >= BigInt(payrollStats.totalPayroll),
      };
    })(),
    seconds_to_midnight: Math.max(0, Math.ceil(now / 86400) * 86400 - now),
    next_payroll_in: (() => {
      const parsedLW = Number(p.last_wage_day || 0);
      const lastW = Number.isFinite(parsedLW) && parsedLW > 100000 ? parsedLW : now;
      return Math.max(0, Math.ceil(lastW + 24 * 3600 - now));
    })(),
    crew_requests: crewRequestCount,
    active_consumable_buffs: (p.active_consumable_buffs || []).filter((b) => b.expires_at > now),
    plot_hustle_managers: p.plot_hustle_managers || {},
    merchant_next_refresh: p.market_next_refresh || (Math.floor(now / MERCHANT_ROTATION_SECONDS) + 1) * MERCHANT_ROTATION_SECONDS,
    merchant_refresh_seconds: Math.max(0, (p.market_next_refresh || (Math.floor(now / MERCHANT_ROTATION_SECONDS) + 1) * MERCHANT_ROTATION_SECONDS) - now),
  };
}
function safeIntStr(v: any): string {
  const s = typeof v === "bigint" ? v.toString() : String(v ?? "0").trim();
  return /^\d+$/.test(s) ? s : /^-\d+$/.test(s) ? "0" : (Number.isFinite(Number(s)) && Number(s) > 0 ? String(Math.floor(Number(s))) : "0");
}
export function sanitizePlayer(p: Player) {
  const a: any = p;
  for (const k of ["clean", "dirty", "lifetime"]) a[k] = safeIntStr(a[k]);
  const num = (v: any, lo: number, hi = Infinity, dflt = lo) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; };
  a.xp = num(a.xp, 0); a.level = Math.floor(num(a.level, 1, Infinity, 1)); a.heat = num(a.heat, 0, 100); a.skill_points = Math.floor(num(a.skill_points, 0));
  (a.crew || []).forEach((c: any) => {
    Object.keys(c.stats || {}).forEach((k) => { c.stats[k] = num(c.stats[k], 0, Infinity, 5); });
    if (c.morale !== undefined) c.morale = num(c.morale, 0, 100, 85);
    if (c.need !== undefined) c.need = num(c.need, 0, 100, c.assign ? 15 : 25);
    if (c.inspiration !== undefined) c.inspiration = num(c.inspiration, 0, 100, 60);
    if ((c.assign === "defense" || c.assign === "guard") && !canAssignCompoundDefense(c)) {
      c.assign = null;
    }
  });
  Object.keys(a.boss_stats || {}).forEach((k) => { a.boss_stats[k] = num(a.boss_stats[k], 0, Infinity, 5); });
  Object.keys(a.inv || {}).forEach((k) => { a.inv[k] = Math.floor(num(a.inv[k], 0)); });
  for (const mk of ["farm_harvested_by", "mining_claimed_by", "methlab_claimed_by", "smuggled_by_item", "rival_raids_by"]) {
    if (a[mk] && typeof a[mk] === "object") {
      for (const k of Object.keys(a[mk])) a[mk][k] = Math.floor(num(a[mk][k], 0));
    }
  }
  if (a.smuggled_units_total !== undefined) a.smuggled_units_total = Math.floor(num(a.smuggled_units_total, 0));
  if (a.fights_won_count !== undefined) a.fights_won_count = Math.floor(num(a.fights_won_count, 0));
  if (a.car_chase_runs !== undefined) a.car_chase_runs = Math.floor(num(a.car_chase_runs, 0));
  if (a.car_chase_last_sec !== undefined) a.car_chase_last_sec = Math.floor(num(a.car_chase_last_sec, 0, 3600));
  if (a.car_chase_best_sec !== undefined) a.car_chase_best_sec = Math.floor(num(a.car_chase_best_sec, 0, 3600));
  if (Array.isArray(a.chase_vehicles)) {
    a.chase_vehicles = Array.from(new Set(a.chase_vehicles.map((id: any) => String(id || "").trim()).filter(Boolean)));
  }
  if (a.story_fights_won && typeof a.story_fights_won === "object") {
    for (const k of Object.keys(a.story_fights_won)) a.story_fights_won[k] = Boolean(a.story_fights_won[k]);
  }
  return p;
}
export function tickPlayer(p: Player, now: number) {
  sanitizePlayer(p);
  syncTestShift(p);
  ledgerFrame(p, now, "Passive & offline", "Timers, offline earnings and events", () => tickPlayerCore(p, now));
}
function buildDormantCrewRequest(p: Player, c: CrewMember, now: number, force = false): CrewRequest | null {
  if (!c || c.merc || crewOut(c, now) || (c.assign && !force)) return null;
  const dk = dayKey(now);
  const dailyPool = getDailyHeists(dk);
  const allHeistCandidates = [...dailyPool, ...HEISTS.filter((h) => !dailyPool.some((d) => d.id === h.id))];
  const readyHeists = allHeistCandidates.filter((tpl) => {
    if (!isUnlocked(p, tpl.gate)) return false;
    if ((p.heists || []).some((h: any) => h.tpl === tpl.id)) return false;
    if (heistCooldownLeft(p, tpl.id, now) > 0) return false;
    return true;
  });
  const archToRole = (arch?: string) => {
    if (arch === "hacker") return "Hacker";
    if (arch === "driver") return "Driver";
    if (arch === "infiltrator") return "Infiltrator";
    return "Enforcer";
  };
  const preferredRole = archToRole(c.arch);
  const matchingHeist = readyHeists.find((h) => Array.isArray(h.roles) && h.roles.some((r: string) => r.startsWith(preferredRole))) || null;
  const assignmentCandidates: Array<{station_type: "front" | "hustle" | "facility" | "defense"; target_id: string | number; target_label: string; title: string; quote: string; perk_note: string;}> = [];
  FRONTS.forEach((f) => {
    const placedPlot = (p.player_plots || []).find((pl) => pl.isUnlocked && pl.frontID === f.id);
    if ((p.fronts?.[f.id] || 0) > 0 && placedPlot && !p.front_assign?.[f.id]) {
      assignmentCandidates.push({
        station_type: "front",
        target_id: f.id,
        target_label: `Plot ${placedPlot.plotID + 1} · ${f.name}`,
        title: `Manage ${f.name} (Plot ${placedPlot.plotID + 1})`,
        quote: `${c.name}: "Boss, ${f.name} on Plot ${placedPlot.plotID + 1} is running without an overseer. Put me on the register so dirty cash clears faster."`,
        perk_note: "+25 Inspiration, +10% Morale, boosts front laundering speed",
      });
    }
  });
  (p.player_plots || []).forEach((pl) => {
    if (pl.isUnlocked && pl.hustleID && (p.plot_hustle_managers?.[pl.plotID] || []).length === 0) {
      const hName = HUSTLE_MAP[pl.hustleID]?.name || pl.hustleID;
      assignmentCandidates.push({
        station_type: "hustle",
        target_id: pl.plotID,
        target_label: `Plot ${pl.plotID + 1} · ${hName}`,
        title: `Run ${hName} (Plot ${pl.plotID + 1})`,
        quote: `${c.name}: "Nobody's watching ${hName} on Plot ${pl.plotID + 1}. Station me there to auto-collect & maintain it."`,
        perk_note: "+25 Inspiration, +10% Morale, automates collection & upkeep",
      });
    }
  });
  Object.entries(p.facilities || {}).forEach(([fid, lvl]) => {
    if (Number(lvl) > 0) {
      const fac = MANSION_FACILITIES[fid];
      const maxSlots = Number(lvl) >= 2 ? 2 : 1;
      const curCount = (p.facility_assign?.[fid] || []).length;
      if (curCount < maxSlots) {
        assignmentCandidates.push({
          station_type: "facility",
          target_id: fid,
          target_label: fac?.name || fid,
          title: `Staff ${fac?.name || fid}`,
          quote: `${c.name}: "I'm ready to run shifts inside ${fac?.name || fid} instead of sitting idle in the compound."`,
          perk_note: "+25 Inspiration, +10% Morale, keeps facility at peak output",
        });
      }
    }
  });
  if (assignmentCandidates.length === 0 && canAssignCompoundDefense(c)) {
    assignmentCandidates.push({
      station_type: "defense",
      target_id: "defense",
      target_label: "Compound Perimeter Defense",
      title: "Guard Compound Perimeter",
      quote: `${c.name}: "Too quiet out here, Boss. Let me walk perimeter watch and sharpen security."`,
      perk_note: "+25 Inspiration, +10% Morale, +50% perimeter defense boost",
    });
  }
  const heistLimitHit = (p.heist_day?.day === dayKey(now) ? p.heist_day.count : 0) >= heistLimit(p, now);
  const preferHeist = Boolean(matchingHeist && !heistLimitHit && ((c.inspiration ?? 60) >= 50 || force || assignmentCandidates.length === 0 || assignmentCandidates[0]?.station_type === "defense"));
  if (preferHeist && matchingHeist) {
    const suggestedRole = matchingHeist.roles?.find((r: string) => r.startsWith(preferredRole)) || matchingHeist.roles?.[0] || preferredRole;
    const estReward = Math.floor(matchingHeist.reward * (1 + 0.08 * (p.level || 1)));
    return {
      id: `req_${uid()}`,
      kind: "heist",
      title: `Heist Pitch: ${matchingHeist.name}`,
      quote: `${c.name}: "Boss, let's hit ${matchingHeist.name}! Put me on ${suggestedRole} — I already mapped the blind spots."`,
      created_at: now,
      expires_at: now + 4 * 3600,
      heist_id: matchingHeist.id,
      heist_name: matchingHeist.name,
      heist_reward: estReward,
      suggested_role: suggestedRole,
      bonus_odds_pct: 8,
      perk_note: "+8% Inspired Odds & +25 Inspiration when launched",
    };
  }
  const pick = assignmentCandidates[0];
  if (!pick) return null;
  return {
    id: `req_${uid()}`,
    kind: "assignment",
    title: pick.title,
    quote: pick.quote,
    created_at: now,
    expires_at: now + 4 * 3600,
    station_type: pick.station_type,
    target_id: pick.target_id,
    target_label: pick.target_label,
    perk_note: pick.perk_note,
  };
}
function tickCrewNeedAndInspiration(p: Player, now: number) {
  if (!Array.isArray(p.crew) || p.crew.length === 0) {p.last_crew_need_tick = now; return;}
  const prevTick = Number(p.last_crew_need_tick || 0);
  if (!Number.isFinite(prevTick) || prevTick <= 0) {p.last_crew_need_tick = now;}
  const dt = prevTick > 0 ? Math.max(0, Math.min(6 * 3600, now - prevTick)) : 0;
  p.last_crew_need_tick = now;
  p.crew.forEach((c) => {if (c.active_request && c.active_request.expires_at <= now) {c.active_request = null; c.request_cd_until = now + 90;}});
  let activeReqCount = p.crew.filter((c) => !c.merc && !c.assign && !crewOut(c, now) && c.active_request && c.active_request.expires_at > now).length;
  p.crew.forEach((c) => {
    if (c.merc) return;
    if (c.need === undefined) c.need = c.assign ? 15 : 25;
    if (c.inspiration === undefined) c.inspiration = 60;
    if (crewOut(c, now)) {
      c.idle_since = undefined;
      c.active_request = null;
      return;
    }
    if (c.assign) {
      c.idle_since = undefined;
      if (dt > 0) {c.need = Math.max(0, round2((c.need ?? 15) - (dt / 60) * 1.5)); c.inspiration = Math.min(100, round2((c.inspiration ?? 60) + (dt / 60) * 0.35));}
      if (c.active_request && !String(c.assign).startsWith("heist:")) {c.active_request = null;}
      return;
    }
    if (!c.idle_since) {c.idle_since = now;}
    if (dt > 0) {c.need = Math.min(100, round2((c.need ?? 25) + (dt / 60) * 4.0)); if (c.need >= 30) {c.inspiration = Math.min(95, round2((c.inspiration ?? 60) + (dt / 60) * 1.2));}}
    const dormantSecs = now - (c.idle_since || now);
    const readyToPitch = !c.active_request && activeReqCount < 5 && now >= (c.request_cd_until || 0) && (dormantSecs >= 45 || (c.need ?? 0) >= 30);
    if (readyToPitch) {
      const req = buildDormantCrewRequest(p, c, now, false);
      if (req) {
        c.active_request = req;
        activeReqCount += 1;
        p.log.unshift({t: now, msg: `${c.name} is restless (${Math.round(c.need || 0)}% Need) and pitched "${req.title}".`, kind: "info",});
      }
    }
  });
}
function tickPlayerCore(p: Player, now: number) {
  ledgerFrame(p, now, "Save migration", "Save upgrade (refunds / payouts)", () => migratePlayer(p, now));
  const prevSeen = Number(p.last_seen || now);
  if (now - prevSeen >= 60) {
    const report = calculateOfflineHustleEarnings(p, prevSeen, now);
    if (report && report.totalEarned > 0) {
      const existing: OfflineIncomeSummary | null = (p as any).offline_income_summary || null;
      if (existing && existing.totalEarned > 0) {
        const mergedMap = new Map<number, OfflinePlotEarningItem>();
        (existing.plots || []).forEach((item) => mergedMap.set(item.plotID, { ...item }));
        report.plots.forEach((item) => {
          const prev = mergedMap.get(item.plotID);
          if (prev) {
            prev.earned += item.earned;
            prev.ratePerMin = item.ratePerMin;
            prev.condition = item.condition;
            prev.autoCollected = item.autoCollected;
          } else {mergedMap.set(item.plotID, { ...item });}
        });
        (p as any).offline_income_summary = {
          from: Math.min(existing.from, report.from),
          to: now,
          elapsedSec: existing.elapsedSec + report.elapsedSec,
          cappedSec: Math.min(existing.cappedSec + report.cappedSec, offlineCap(p)),
          capHours: report.capHours,
          totalEarned: existing.totalEarned + report.totalEarned,
          autoCollected: existing.autoCollected + report.autoCollected,
          readyToCollect: existing.readyToCollect + report.readyToCollect,
          plots: Array.from(mergedMap.values()),
        } as OfflineIncomeSummary;
      } else {(p as any).offline_income_summary = report;}
    }
    p.last_seen = now;
  } else if (!p.last_seen || now > p.last_seen) {p.last_seen = now;}
  ledgerFrame(p, now, "Global city events", "City-wide short-term occurrences", () => evaluateGlobalCityEvents(p, now));
  ledgerFrame(p, now, "Rival events", "Rival events while away", () => rivalEventTick(p, now));
  const heatBeforeOffline = Number(p.heat || 0);
  let awaySummary: ReturnType<typeof fastForwardOffline> = null;
  if (p.worldSim) {
    awaySummary = fastForwardOffline(p.worldSim, p, now);
    if (awaySummary && awaySummary.netDirtyDelta !== 0) {
      const availDirty = Number(p.dirty || "0");
      const delta = awaySummary.netDirtyDelta < 0 ? -Math.min(availDirty, Math.abs(awaySummary.netDirtyDelta)) : awaySummary.netDirtyDelta;
      if (delta !== 0) {
        addCash(p, "dirty", BigInt(Math.round(delta)));
        if (delta > 0) addStoryDirtyEarned(p, Math.round(delta));
        recordCash(p, now, Math.round(delta), "dirty", "Underworld Sim", "Autonomous runner net activity while away");
      }
    }
  }
  settleHeat(p, now);
  settleMineAndLabHeat(p, now);
  if (awaySummary) {
    const playerHeatDelta = Math.round((Number(p.heat || 0) - heatBeforeOffline) * 10) / 10;
    if (playerHeatDelta !== 0) {
      awaySummary.heatDelta = playerHeatDelta;
    }
  }
  const sk = seasonKey(now);
  if (p.season?.id !== sk) p.season = { id: sk, points: 0 };
  if (p.pass?.season !== sk) p.pass = { season: sk, xp: 0, premium: false, free: [], prem: [] };
  const dk = dayKey(now);
  if (p.daily?.day !== dk) {
    p.daily = {day: dk, contracts: generateDailyContracts(p.name, dk, p.level, 0, p), login_claimed: false,};
    if (p.heat > 0) {
      const prevHeat = round2(Number(p.heat || 0));
      p.heat = Math.max(0, round2(prevHeat - 20));
      recordHeatAudit(p, now, round2(p.heat - prevHeat), "Cooling", "Dawn Patrol Shift", prevHeat, p.heat, "dawn_reset");
      p.log.unshift({t: now, msg: `Dawn reset: Police patrols rotate across Accra. Heat reduced by -20 (now ${Math.round(p.heat)}/100).`, kind: "good",});
    }
  }
  if (p.active_consumable_buffs && p.active_consumable_buffs.length > 0) {p.active_consumable_buffs = p.active_consumable_buffs.filter((b) => b.expires_at > now);}
  if (!p.heist_day || p.heist_day.day !== dk) {p.heist_day = { day: dk, count: 0, ad_extra: 0 };}
  if (p.ads?.day !== dk) p.ads = { day: dk, double: false, restock: false };
  if (!p.rival_launder_day || p.rival_launder_day.day !== dk) {
    p.rival_launder_day = {day: dk, active_syndicates: pickDailyLaunderRivals(RIVALS.map((r) => r.id), 3), used: {},};
    if (!p.rival_launder_caps) p.rival_launder_caps = {};
    RIVALS.forEach((r) => {p.rival_launder_caps![r.id] = rollRivalLaunderCap();});
  }
  ensurePlots(p);
  const TROTRO_PAYOUT_INTERVAL = 24 * 3600;
  if (p.big_man_perks?.includes("trotro_union")) {
    if (!p.trotro_last_payout) p.trotro_last_payout = now;
    const elapsedPayout = now - p.trotro_last_payout;
    if (elapsedPayout >= TROTRO_PAYOUT_INTERVAL) {
      const periods = Math.floor(elapsedPayout / TROTRO_PAYOUT_INTERVAL);
      const payout = periods * 150000;
      addCash(p, "clean", BigInt(payout));
      addStoryCleanEarned(p, payout);
      p.trotro_last_payout += periods * TROTRO_PAYOUT_INTERVAL;
      recordCash(p, now, payout, "clean", "Big Man Perk", "Trotro Fleet Union clean revenue");
      p.log.unshift({t: now, msg: `Trotro Fleet Union paid GH₵${payout.toLocaleString()} daily clean revenue!`, kind: "good",});
    }
  }
  if (!p.area_don) {
    if (!p.area_don_cooldown_until || now >= p.area_don_cooldown_until) {
      p.area_don = spawnAreaDon(p.area_don_defeated_count || 0);
      p.area_don_cooldown_until = 0;
      p.log.unshift({t: now, msg: `New underworld power rises! ${p.area_don.name} has seized territory as ${p.area_don.archetypeName}!`, kind: "bad",});
    }
  } else if (p.area_don.archetypeId === "okada_raider" && (p.heat || 0) > 70) {
    const lastOkadaSiphon = Number((p as any)._last_okada_siphon || 0);
    if (!p.area_don.spawnedAt || now - lastOkadaSiphon >= 120) {
      (p as any)._last_okada_siphon = now;
      const currentDirty = Number(p.dirty || 0);
      if (currentDirty > 1000) {
        let siphonPct = 0.04;
        if (p.big_man_perks?.includes("iron_compound")) {siphonPct *= 0.40;}
        const siphoned = Math.floor(currentDirty * siphonPct);
        if (siphoned > 0) {
          moveCash(p, now, "dirty", -siphoned, "Okada Raid", `The Okada Raider ambushed cash runners!`);
          p.log.unshift({
            t: now,
            msg: `OKADA RAID! ${p.area_don.name}'s bike raiders siphoned GH₵${siphoned.toLocaleString()} Dirty Cash under high heat!${p.big_man_perks?.includes("iron_compound") ? " (Iron-Gate Compound prevented 60% loss)" : ""}`,
            kind: "bad",
          });
        }
      }
    }
  }
  {
    const nowMs = now * 1000;
    const elapsedSinceSeen = Math.max(0, now - prevSeen);
    const isOfflineTick = elapsedSinceSeen >= 120;
    const truceFreezeUntil = Number((p as any).truceFreezeUntil || 0);
    const enforcerPlotIds = getEnforcerSuppressedPlotIds(p);
    if (Array.isArray((p as any).rivalRackets) && (p as any).rivalRackets.length > 0) {
      const stepped = stepRivalRackets((p as any).rivalRackets, nowMs, {
        isOffline: isOfflineTick,
        truceFreezeUntil: truceFreezeUntil > 0 ? truceFreezeUntil : null,
        enforcerPlotIds,
      });
      (p as any).rivalRackets = stepped.rackets;
      if (stepped.escalatedCount > 0) {
        const worstStage = stepped.rackets.reduce((m, r) => Math.max(m, r.stage), 1);
        p.log.unshift({
          t: now,
          msg: `[RIVAL RACKET ESCALATION] ${stepped.escalatedCount} Rival Racket${stepped.escalatedCount > 1 ? "s" : ""} escalated (now up to Stage ${worstStage})! Adjacent Front Shops face heavier penalties — clear them in Area Don HQ.`,
          kind: "bad",
        });
      }
    }
    const storyChapter = Math.max(Number((p as any).story?.chapter || 1), Number((p as any).story_chapter || 1));
    const RACKET_AUTO_SPAWN_INTERVAL_SEC = 2700;
    const activeRackets = Array.isArray((p as any).rivalRackets) ? (p as any).rivalRackets : [];
    if (storyChapter >= 6 && p.area_don && !(truceFreezeUntil > nowMs) && activeRackets.length < 3) {
      const lastSpawn = Number((p as any).racket_last_spawn_at || 0);
      if (!lastSpawn) {
        (p as any).racket_last_spawn_at = now - (RACKET_AUTO_SPAWN_INTERVAL_SEC - 600);
      } else if (now - lastSpawn >= RACKET_AUTO_SPAWN_INTERVAL_SEC) {
        const unlockedPlots = (p.player_plots || []).filter((pl) => pl.isUnlocked);
        const occupied = new Set(activeRackets.map((r: any) => String(r.targetPlotId)));
        const frontPlots = unlockedPlots.filter((pl) => pl.frontID && !occupied.has(plotIndexToRacketPlotId(pl.plotID)));
        const fallbackPlots = unlockedPlots.filter((pl) => !occupied.has(plotIndexToRacketPlotId(pl.plotID)));
        const candidatePool = frontPlots.length > 0 ? frontPlots : fallbackPlots;
        if (candidatePool.length > 0) {
          const pick = candidatePool[Math.floor((now / 31 + activeRackets.length) % candidatePool.length)];
          const targetPlotId = plotIndexToRacketPlotId(pick.plotID);
          const sp = spawnRivalRacket({
            rackets: activeRackets,
            parentDonId: p.area_don.id,
            parentDonName: p.area_don.name,
            targetPlotId,
            targetPlotName: `Plot ${pick.plotID + 1}`,
            nowMs,
            truceFreezeUntil: truceFreezeUntil > 0 ? truceFreezeUntil : null,
            suppressedByEnforcer: enforcerPlotIds.has(targetPlotId),
          });
          if (sp.spawned) {
            (p as any).rivalRackets = sp.rackets;
            (p as any).racket_last_spawn_at = now;
            p.log.unshift({
              t: now,
              msg: `[RIVAL RACKET] ${p.area_don.name} planted a Stage 1 Scouted Racket on Plot ${pick.plotID + 1}! Adjacent Front Shops take -10% yield until cleared.`,
              kind: "bad",
            });
          }
        }
      }
    }
  }
  (p.player_plots || []).forEach((pl) => {
    if (pl.building && now >= pl.building.end) {
      (pl.building.crew_ids || []).forEach((cid: string) => {const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `build:plot_${pl.plotID}`) c.assign = null;});
      let completedName = "";
      if (pl.building.fid) {
        const fid = pl.building.fid;
        const f = FRONT_MAP[fid];
        completedName = f?.name || fid;
        pl.building = null;
        p.fronts[fid] = Math.max(1, p.fronts[fid] || 0);
        (p as any).front_income_ts = (p as any).front_income_ts || {};
        (p as any).front_income_ts[fid] = now;
        if (!p.front_condition) p.front_condition = {};
        p.front_condition[fid] = 100;
        (p.player_plots || []).forEach((other) => {if (other.plotID !== pl.plotID && other.frontID === fid) other.frontID = null;});
        pl.frontID = fid;
        pl.hustleID = null;
        pl.ts = 0;
        pl.bank = 0;
        pl.condition = 100;
      } else if (pl.building.hid) {
        const hid = pl.building.hid;
        const h = HUSTLE_MAP[hid];
        completedName = h?.name || hid;
        pl.hustleID = hid;
        pl.building = null;
        pl.ts = now;
        pl.bank = 0;
        pl.condition = 100;
        p.hustles[hid] = { ts: now, bank: 0 };
        if (!p.hustle_condition) p.hustle_condition = {};
        p.hustle_condition[hid] = 100;
      } else {pl.building = null; return;}
      const xpGain = Math.round(10 * (1 + activeTier2Effects(p, now).bossXpBonus));
      p.xp = (p.xp || 0) + xpGain;
      while (p.xp >= xpNeeded(p.level)) {
        p.xp -= xpNeeded(p.level);
        p.level += 1;
        p.skill_points = (p.skill_points || 0) + 1;
        p.log.unshift({ t: now, msg: `Level Up! Boss is now Level ${p.level}. Street respect increased! +1 Attribute Point gained!`, kind: "good" });
      }
      p.log.unshift({t: now, msg: `Construction complete! ${completedName} is operational on Land plot ${pl.plotID + 1}.`, kind: "good",});
    }
  });
  {
    const tier2Morale = activeTier2Effects(p, now);
    const luxuryFloor = luxuryEffects(p).loyalty;
    const commanderBonus = (p.boss_perks?.commander || 0) * 10;
    const totalFloor = Math.max(luxuryFloor, commanderBonus, tier2Morale.crewMoraleFloor);
    if (tier2Morale.lockMorale100) {p.crew.forEach((c) => { c.morale = 100; });} else if (totalFloor > 0) {p.crew.forEach((c) => {if ((c.morale ?? 85) < totalFloor) c.morale = totalFloor;});}
  }
  if (!p.last_biz_wear) p.last_biz_wear = now;
  const bizElapsed = now - p.last_biz_wear;
  if (bizElapsed >= 15) {
    p.last_biz_wear = now;
    const mins = bizElapsed / 60;
    (p.player_plots || []).forEach((pl) => {
      if (!pl.isUnlocked || !pl.hustleID) return;
      const hid = pl.hustleID;
      const h = HUSTLE_MAP[hid];
      if (!h) return;
      const hs = p.hustles?.[hid];
      const cur = hustleCond(p, hid, pl.plotID);
      const mgrs = hustleManagers(p, hid, pl.plotID);
      const activeMgrs = activeAssignedHustleCrew(p, hid, now, pl.plotID);
      let next: number;
      let speed = -WEAR_RATES.hustle;
      if (activeMgrs.length > 0) {
        let r = 0;
        activeMgrs.forEach((c) => { r += STATION_REPAIR_RATE + (c.specialty_biz === hid ? 1.0 : 0); });
        next = Math.min(100, cur + r * mins);
        speed = r;
      } else if (fuelNoWaste(p, hid, mgrs)) {next = cur; speed = 0;} else {next = Math.max(0, cur - WEAR_RATES.hustle * mins);}
      next = round2(next);
      if (conditionTier(next) !== conditionTier(cur)) {
        if (hs) { hs.bank = bankAcrossTiers(p, pl, h, cur, next, now, mins, speed); hs.ts = now; }
        if (next < CONDITION_THRESHOLDS.worn && cur >= CONDITION_THRESHOLDS.worn) {
          p.log.unshift({ t: now, msg: `[HUSTLE WEAR] ${h.name} on Land ${pl.plotID + 1} is Critical (${Math.round(next)}%) and has shut down. Assign a crew member to repair it.`, kind: "bad" });
        }
      }
      pl.condition = next;
    });
    FRONTS.forEach((f) => {
      if ((p.fronts[f.id] || 0) < 1) return;
      const placedPlot = (p.player_plots || []).find((pl) => pl.isUnlocked && pl.frontID === f.id);
      const isPlaced = Boolean(placedPlot);
      const cur = frontCond(p, f.id);
      const mgr = activeAssignedFrontCrew(p, f.id, now);
      if (!isPlaced && !(mgr && cur < 100)) return;
      const racketFx = placedPlot ? getPlotRacketEffects(plotIndexToRacketPlotId(placedPlot.plotID), (p as any).rivalRackets) : null;
      const decayMult = racketFx?.decayMult || 1;
      let next = mgr ? Math.min(100, cur + (STATION_REPAIR_RATE + (mgr.specialty_biz === f.id ? 1.0 : 0)) * mins) : Math.max(0, cur - WEAR_RATES.front * decayMult * mins);
      next = round2(next);
      if (next < CONDITION_THRESHOLDS.worn && cur >= CONDITION_THRESHOLDS.worn) {
        p.log.unshift({ t: now, msg: `[FRONT WEAR] ${f.name} is Critical (${Math.round(next)}%) and cannot launder. Assign a crew member to repair it.`, kind: "bad" });
      }
      if (!p.front_condition) p.front_condition = {};
      p.front_condition[f.id] = next;
    });
    APARTMENTS.forEach((apt) => {
      if (!p.apartments?.[apt.id]?.owned) return;
      const cur = apartmentCond(p, apt.id);
      const caretaker = activeAssignedApartmentCrew(p, apt.id, now);
      let next = caretaker
        ? Math.min(100, cur + STATION_REPAIR_RATE * mins)
        : Math.max(0, cur - (WEAR_RATES.apartment ?? 0.2) * mins);
      next = round2(next);
      if (next < CONDITION_THRESHOLDS.worn && cur >= CONDITION_THRESHOLDS.worn) {
        p.log.unshift({ t: now, msg: `[APARTMENT WEAR] ${apt.name} is Critical (${Math.round(next)}%). Its +${apt.crewBonus} crew cap bonus is suspended. Assign an active crew member to repair it.`, kind: "bad" });
      }
      if (!p.apartment_condition) p.apartment_condition = {};
      p.apartment_condition[apt.id] = next;
    });
  }
  if (!p.last_crew_duty_xp) {p.last_crew_duty_xp = now;} else {
    const elapsedSecs = Math.max(0, Math.min(3600, now - p.last_crew_duty_xp));
    if (elapsedSecs >= 1) {
      const dutyMins = elapsedSecs / 60;
      p.last_crew_duty_xp = now;
      (p.crew || []).forEach((c) => {
        const isNotFree = Boolean(c.assign && !c.assign.startsWith("heist") && !c.assign.startsWith("listed") && !c.injury && (!c.injured_until || c.injured_until <= now));
        if (isNotFree && !c.merc) {
          c.xp = round2((c.xp || 0) + crewXpGain(c, dutyMins * 3.5, p));
          while (c.xp >= 30 * c.lvl) {
            c.xp -= 30 * c.lvl;
            c.lvl += 1;
            syncCrewProgression(c);
            p.log.unshift({t: now, msg: `★ RANK UP! ${c.name} reached Rank ${c.lvl} through active duty experience!`, kind: "good",});
          }
        }
      });
    }
  }
  if (!p.hustle_daily) p.hustle_daily = {};
  if (!p.hustle_managers) p.hustle_managers = {};
  (p.player_plots || []).forEach((pl) => {
    if (!pl.isUnlocked || !pl.hustleID) return;
    const hid = pl.hustleID;
    const h = HUSTLE_MAP[hid];
    if (!h) return;
    const hs = p.hustles?.[hid];
    if (!hs) return;
    const mgrs = hustleManagers(p, hid, pl.plotID);
    const plotDkKey = `plot_${pl.plotID}`;
    if (!p.hustle_daily[plotDkKey] || p.hustle_daily[plotDkKey].day !== dk) {p.hustle_daily[plotDkKey] = { day: dk, amount: 0 };}
    if (mgrs.length > 0) {
      const toCollect = accruedPlot(p, pl.plotID, now);
      if (toCollect > 0) {
        addCash(p, "dirty", BigInt(toCollect));
        p.lifetime = (BigInt(p.lifetime) + BigInt(toCollect)).toString();
        (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + toCollect;
        addStoryDirtyEarned(p, toCollect);
        (p as any).idle_collections = Number((p as any).idle_collections || 0) + 1;
        p.hustle_daily[plotDkKey].amount += toCollect;
        p.daily?.contracts?.forEach((c: any) => {if (c.type === "collect" && !c.claimed) {c.progress = Math.min(c.target, c.progress + toCollect);}});
        hs.ts = now;
        hs.bank = 0;
        pl.ts = now;
        pl.bank = 0;
        recordCash(p, now, toCollect, "dirty", "Side Hustle", `${h.name} (Land ${pl.plotID + 1}) Manager Auto-Collect (${mgrs.length} assigned)`);
      }
    }
  });
  const WAGE_INTERVAL_SEC = 24 * 3600;
  const parsedLastWage = Number(p.last_wage_day || 0);
  const lastWage = Number.isFinite(parsedLastWage) && parsedLastWage > 100000 ? parsedLastWage : 0;
  if (!lastWage) {p.last_wage_day = now;} else if (now - lastWage >= WAGE_INTERVAL_SEC) {
    p.last_wage_day = now;
    const activeCrew = (p.crew || []).filter((c) => !c.merc);
    const payrollStats = calcCrewAndSpecialistPayroll(p);
    const totalPayroll = payrollStats.totalPayroll;
    const headcount = activeCrew.length + payrollStats.specialistCount;
    const headcountLabel = payrollStats.specialistCount > 0 ? `${activeCrew.length} crew + ${payrollStats.specialistCount} specialists` : `${activeCrew.length} crew`;
    if (totalPayroll > 0 && headcount > 0) {
      if (BigInt(p.clean) >= BigInt(totalPayroll)) {
        addCash(p, "clean", -BigInt(totalPayroll));
        activeCrew.forEach((c) => {
          const delta = c.pay_tier === "generous" ? 10 : c.pay_tier === "cut" ? -6 : 5;
          c.morale = Math.max(0, Math.min(100, (c.morale ?? 85) + delta));
          if (c.pay_tier === "generous") {c.inspiration = Math.min(100, (c.inspiration ?? 60) + 10);}
        });
        p.log.unshift({t: now, msg: `[24H PAYROLL] Deducted crew & specialist salary GH₵${totalPayroll.toLocaleString()} clean wages (${headcountLabel}). Morale updated by pay rate.`, kind: "good",});
        recordCash(p, now, -totalPayroll, "clean", "Crew Payroll", `24-hour crew & specialist salary (${headcountLabel})`);
      } else if (BigInt(p.dirty) >= BigInt(totalPayroll)) {
        addCash(p, "dirty", -BigInt(totalPayroll));
        activeCrew.forEach((c) => {
          const delta = c.pay_tier === "generous" ? 6 : c.pay_tier === "cut" ? -10 : 3;
          c.morale = Math.max(0, Math.min(100, (c.morale ?? 85) + delta));
          if (c.pay_tier === "generous") {c.inspiration = Math.min(100, (c.inspiration ?? 60) + 6);}
        });
        p.log.unshift({t: now, msg: `[24H PAYROLL] Deducted crew & specialist salary GH₵${totalPayroll.toLocaleString()} dirty wages (${headcountLabel}). Morale updated by pay rate.`, kind: "info",});
        recordCash(p, now, -totalPayroll, "dirty", "Crew Payroll", `24-hour crew & specialist salary from dirty cash (${headcountLabel})`);
      } else {
        const cleanLost = Number(BigInt(p.clean || "0"));
        const dirtyLost = Number(BigInt(p.dirty || "0"));
        if (cleanLost > 0) {addCash(p, "clean", -BigInt(cleanLost)); recordCash(p, now, -cleanLost, "clean", "Crew Payroll", `24-hour payroll shortfall (Needed GH₵${totalPayroll})`);}
        if (dirtyLost > 0) {addCash(p, "dirty", -BigInt(dirtyLost)); recordCash(p, now, -dirtyLost, "dirty", "Crew Payroll", `24-hour payroll shortfall (Needed GH₵${totalPayroll})`);}
        activeCrew.forEach((c) => {c.morale = Math.max(0, (c.morale ?? 85) - 30); c.inspiration = Math.max(10, (c.inspiration ?? 60) - 15);});
        p.log.unshift({t: now, msg: `[24H PAYROLL FAILED] Insufficient funds to pay GH₵${totalPayroll.toLocaleString()} crew & specialist salary! Crew morale plummeted (-30%)!`, kind: "bad",});
      }
    }
  }
  tickCrewNeedAndInspiration(p, now);
  if (p.rentals && p.rentals.length > 0) {
    const expired: any[] = [];
    p.rentals = p.rentals.filter((l) => {if (now >= l.end) {expired.push(l); return false;} return true;});
    expired.forEach((l) => {
      const c = p.crew.find((x) => x.id === l.crew_id);
      if (c && c.assign === "listed") {c.assign = null;}
      if (l.status === "rented" && !l.paid) {
        l.paid = true;
        moveCash(p, now, "clean", Number(l.price), "Crew & wages", `Mercenary contract paid: ${l.crew_name}`);
        addStoryCleanEarned(p, Number(l.price));
        p.log.unshift({t: now, msg: `Mercenary contract completed! ${l.crew_name} returned from duty. Collected GH₵${Number(l.price).toLocaleString()} payment!`, kind: "good",});
      } else if (l.status === "rented" && l.paid) {p.log.unshift({t: now, msg: `Mercenary contract completed! ${l.crew_name} returned from duty to active reserve.`, kind: "info",});} else {p.log.unshift({t: now, msg: `Mercenary listing expired: ${l.crew_name} was not hired and returned to active reserve.`, kind: "info",});}
    });
  }
  if (!p.facility_condition) {p.facility_condition = {infirmary: 100, armoury: 100, radio_tower: 100, barracks: 100, generator: 100, vault: 100, walls: 100,};}
  if (!p.facility_assign) {p.facility_assign = {};}
  if (!p.last_facility_decay) {p.last_facility_decay = now;}
  const elapsedDecay = now - p.last_facility_decay;
  if (elapsedDecay >= 15) {
    p.last_facility_decay = now;
    const mins = elapsedDecay / 60;
    Object.entries(MANSION_FACILITIES).forEach(([fid, fac]) => {
      const lvl = p.facilities?.[fid] || 0;
      if (lvl <= 0) return;
      const curCond = p.facility_condition![fid] !== undefined ? p.facility_condition![fid] : 100;
      const assignedCids = p.facility_assign![fid] || [];
      if (assignedCids.length > 0) {
        let totalMaintRate = 0;
        assignedCids.forEach((cid) => {
          const c = p.crew.find((x) => x.id === cid);
          if (!c) return;
          let crewRate = 2.0;
          if (facilityArchMatch(fac, c.arch)) {crewRate += 1.8;}
          if (c.front_trait === "iron_guard" && (fid === "walls" || fid === "armoury")) crewRate += 2.5;
          if ((c.front_trait === "grease_monkey" || c.front_trait === "fuel_siphoner") && fid === "generator") crewRate += 2.5;
          if (c.front_trait === "tech_whiz" && (fid === "radio_tower" || fid === "vault")) crewRate += 2.5;
          if (c.front_trait === "cleaner" && fid === "infirmary") crewRate += 2.5;
          c.xp = round2((c.xp || 0) + crewXpGain(c, mins * 2, p));
          while (c.xp >= 30 * c.lvl) {
            c.xp -= 30 * c.lvl;
            c.lvl += 1;
            syncCrewProgression(c);
          }
          totalMaintRate += crewRate;
        });
        const conditionGain = totalMaintRate * mins;
        p.facility_condition![fid] = Math.min(100, round2(curCond + conditionGain));
      } else {
        const decayRate = 0.5;
        const conditionLoss = decayRate * mins;
        const newCond = Math.max(0, round2(curCond - conditionLoss));
        p.facility_condition![fid] = newCond;
        if (curCond >= 25 && newCond < 25) {
          p.log.unshift({t: now, msg: `[COMPOUND WEAR ALERT] ${fac.name} is Critical (${Math.round(newCond)}%) and its perks are shut down! Station crew or service it to restore them.`, kind: "bad",});
        }
      }
    });
    const infPerk = facilityPerk(p, "infirmary");
    if (infPerk > 0) {p.crew.forEach((c) => {if ((c.morale ?? 85) < 100) {c.morale = Math.min(100, round2((c.morale ?? 85) + (10 / 60) * mins * infPerk));}});}
    if (facilityPerk(p, "barracks") > 0) {p.crew.forEach((c) => {if ((c.morale ?? 85) < 25) c.morale = 25;});}
  }
  if (p.assassin_hits) {
    for (const [rid, hit] of Object.entries(p.assassin_hits)) {
      if (hit.until <= now) {
        delete p.assassin_hits[rid];
        const rDef = RIVAL_MAP[rid];
        p.log.unshift({t: now, msg: `Assassin contract on ${rDef?.name || rid} completed and expired. Rival syndicate defenses normalizing.`, kind: "info",});
      }
    }
  }
  const bastionBlocksRaid = (p.heat || 0) > 75 && activeTier2Effects(p, now).preventPoliceRaid;
  const lastRaidAt = Number((p as any).last_raid_at || 0);
  const raidGraceClear = now - lastRaidAt >= RIVAL_RAID_GRACE_SECONDS;
  if (!p.raid && (p.shield_until || 0) <= now && !bastionBlocksRaid && raidGraceClear) {
    const isArrested = p.arrested_until ? now < p.arrested_until : false;
    if (isArrested && Math.random() < computeLockupRaidChance(p.heat || 0)) {
      const attacker = RIVALS[Math.floor(Math.random() * RIVALS.length)];
      const atkGrudge = Math.max(0, Math.min(100, Number(p.grudges?.[attacker.id] || 0)));
      const raidUnit = pickRivalRaidUnit(p, attacker.id, atkGrudge);
      const tierLabel = getRivalTierBucketLabel(raidUnit.tierBucket);
      (p as any).last_raid_at = now;
      p.raid = {
        rival: attacker.id,
        start: now,
        resolve_at: now + 50 + radioWarning(p),
        attack: raidUnit.power,
        fortify: 0,
        generalId: raidUnit.generalId,
        generalRank: raidUnit.generalRank,
        rankNumber: raidUnit.rankNumber,
        badgeCode: raidUnit.badgeCode,
        tierBucket: raidUnit.tierBucket,
        taunt: `[POLICE LOCKUP RAID · ${tierLabel}] ${raidUnit.generalRank} (${attacker.name}): "Boss is in handcuffs! Strip their compound bare!"`,
      };
      p.log.unshift({t: now, msg: `COMPOUND RAIDED WHILE IN JAIL! ${attacker.name} (${tierLabel} · ${raidUnit.generalRank}) attacked while you are in custody! Resolve in 50s.`, kind: "bad",});
    } else {
      const angryRivals = RIVALS.filter((r) => (p.grudges?.[r.id] || 0) >= 50 && !isRivalTruced(p, r.id, now));
      const snitched = (Number((p as any).snitch_until) || 0) > now;
      const peakGrudge = angryRivals.length > 0 ? Math.max(...angryRivals.map((r) => Number(p.grudges?.[r.id] || 0))) : 0;
      const raidRollChance = snitched ? 0.055 : 0.02 + Math.max(0, peakGrudge - 50) / 50 * 0.02;
      if (angryRivals.length > 0 && Math.random() < raidRollChance) {
        const angry = angryRivals[Math.floor(Math.random() * angryRivals.length)];
        const angryGrudge = Math.max(50, Math.min(100, Number(p.grudges?.[angry.id] || 50)));
        const candidateAlly = RIVAL_MAP[angry.ally_id] || angry;
        const ally = !isRivalTruced(p, candidateAlly.id, now) ? candidateAlly : angry;
        const allyGrudge = Math.max(angryGrudge, Math.min(100, Number(p.grudges?.[ally.id] || 0)));
        const raidUnit = pickRivalRaidUnit(p, ally.id, allyGrudge);
        const tierLabel = getRivalTierBucketLabel(raidUnit.tierBucket);
        (p as any).last_raid_at = now;
        p.raid = {
          rival: ally.id,
          start: now,
          resolve_at: now + 50 + radioWarning(p),
          attack: raidUnit.power,
          fortify: 0,
          generalId: raidUnit.generalId,
          generalRank: raidUnit.generalRank,
          rankNumber: raidUnit.rankNumber,
          badgeCode: raidUnit.badgeCode,
          tierBucket: raidUnit.tierBucket,
          taunt: `[ALLIANCE SOLIDARITY RAID · ${tierLabel}] ${raidUnit.generalRank} (${ally.name}): "Our ally ${angry.name} is at war with you! The ${angry.bloc} strikes back!"`,
        };
        p.log.unshift({t: now, msg: `ALLIANCE SOLIDARITY RAID! ${ally.name} sent a ${tierLabel} squad (${raidUnit.generalRank}) to back ${angry.name}! Defend your compound!`, kind: "bad",});
      }
    }
  }
  if (p.raid && now >= p.raid.resolve_at) {resolveRaid(p, now);}
  medicalTick(p, now);
  lateGameTick(p, now);
  processBankLoanTick(p, now);
  p.heists?.forEach((h) => {
    if (!h.events || now >= h.end) return;
    h.events.forEach((ev) => {
      if (!ev.resolved && !ev.ambush_in_progress && now >= ev.expires_at && ev.expires_at <= h.end) {
        const evDef = HEIST_EVENT_MAP[ev.event_id];
        if (evDef) {
          ev.resolved = true;
          ev.penalty_applied = true;
          ev.outcome = `CRISIS UNADDRESSED: ${evDef.fail_penalty.desc}`;
          h.pct = Math.max(5, h.pct - evDef.fail_penalty.chance_drop);
          h.heat = Math.min(100, h.heat + evDef.fail_penalty.heat_spike);
          const prevHeat = round2(Number(p.heat || 0));
          p.heat = Math.min(100, round2(prevHeat + heatGain(p, Math.floor(evDef.fail_penalty.heat_spike / 2), now)));
          recordHeatAudit(p, now, round2(p.heat - prevHeat), "Heists", `Crisis: ${evDef.title}`, prevHeat, p.heat, "heist_crisis");
          if (p.heat >= 100) triggerArrest(p, now);
          Object.values(h.sel || {}).forEach((cid) => {const c = p.crew.find((x) => x.id === cid); if (c) c.morale = Math.max(0, (c.morale ?? 85) - evDef.fail_penalty.morale_loss);});
          p.log.unshift({t: now, msg: `[HEIST CRISIS UNRESOLVED] ${evDef.title} timed out! Heist chance plunged by ${evDef.fail_penalty.chance_drop}% and heat surged!`, kind: "bad",});
        }
      }
    });
  });
}
function applyBankLoanMissPenalty(p: Player, now: number, isAuto: boolean) {
  const loan = p.bank_loan;
  if (!loan || loan.liquidated) return { liquidated: false, strikes: 0, penaltyFee: 0, heatDelta: 0, moraleDrop: 0 };
  loan.consecutiveMissed = (loan.consecutiveMissed || 0) + 1;
  loan.lastBilledAt = now;
  loan.nextDueAt = now + 86400;
  const strikes = loan.consecutiveMissed;
  if (strikes >= 3) {
    loan.liquidated = true;
    loan.liquidatedAt = now;
    const cleanBig = BigInt(safeIntStr(p.clean));
    const dirtyBig = BigInt(safeIntStr(p.dirty));
    if (cleanBig > 0n) {
      const cleanAmt = Number(cleanBig);
      addCash(p, "clean", -cleanBig);
      recordCash(p, now, -cleanAmt, "clean", "Bank Loan", "Commercial Bank default liquidation — clean cash seized");
    }
    if (dirtyBig > 0n) {
      const dirtyAmt = Number(dirtyBig);
      addCash(p, "dirty", -dirtyBig);
      recordCash(p, now, -dirtyAmt, "dirty", "Bank Loan", "Commercial Bank default liquidation — dirty cash seized");
    }
    p.log.unshift({t: now, msg: `BANK LIQUIDATION (3/3 MISSED): Commercial Bank seized all liquid assets and froze your syndicate after 3 consecutive missed loan payments!`, kind: "bad",});
    return { liquidated: true, strikes, penaltyFee: 0, heatDelta: 0, moraleDrop: 0 };
  }
  const penaltyRate = strikes === 1 ? 0.05 : 0.10;
  const minFee = strikes === 1 ? 500 : 1000;
  const penaltyFee = Math.max(minFee, Math.round((loan.remainingBalance || 0) * penaltyRate));
  const heatDelta = strikes === 1 ? 8 : 15;
  const moraleDrop = strikes === 1 ? 10 : 15;
  loan.remainingBalance = Math.max(0, (loan.remainingBalance || 0) + penaltyFee);
  loan.totalPenaltyFees = (loan.totalPenaltyFees || 0) + penaltyFee;
  const prevHeat = round2(Number(p.heat || 0));
  p.heat = Math.min(100, round2(prevHeat + heatDelta));
  recordHeatAudit(p, now, round2(p.heat - prevHeat), "Finance", `Loan Miss (${strikes}/3)`, prevHeat, p.heat, "bank_loan_miss");
  (p.crew || []).forEach((c) => {if (!c.merc) c.morale = Math.max(0, (c.morale ?? 85) - moraleDrop);});
  p.log.unshift({
    t: now,
    msg: `${isAuto ? "AUTO-DEBIT FAILED" : "LOAN PAYMENT MISSED"} (${strikes}/3): +GH₵${penaltyFee.toLocaleString()} late penalty added to balance, +${heatDelta} Heat, -${moraleDrop} Crew Morale. ${strikes === 2 ? "FINAL WARNING: Next miss triggers full liquidation!" : ""}`,
    kind: "bad",
  });
  if (p.heat >= 100) triggerArrest(p, now);
  return { liquidated: false, strikes, penaltyFee, heatDelta, moraleDrop };
}
function processBankLoanTick(p: Player, now: number) {
  const loan = p.bank_loan;
  if (!loan || loan.liquidated) return;
  if (!loan.lastBilledAt) loan.lastBilledAt = loan.createdAt || now;
  if (!loan.nextDueAt) loan.nextDueAt = loan.lastBilledAt + 86400;
  let guard = 0;
  while (p.bank_loan && !p.bank_loan.liquidated && now >= (p.bank_loan.nextDueAt || 0) && guard < 14) {
    guard += 1;
    const cur = p.bank_loan;
    const dueAt = cur.nextDueAt || now;
    const interest = Math.round((cur.remainingBalance || 0) * 0.03);
    const principalPart = Math.min(cur.remainingBalance || 0, Math.max(1, cur.dailyPayment || 0));
    const totalDue = principalPart + interest;
    if (BigInt(safeIntStr(p.clean)) >= BigInt(totalDue)) {
      moveCash(p, dueAt, "clean", -totalDue, "Bank Loan", `Auto-debited daily loan installment (Principal GH₵${principalPart.toLocaleString()} + 3% interest GH₵${interest.toLocaleString()})`);
      cur.remainingBalance = Math.max(0, (cur.remainingBalance || 0) - principalPart);
      cur.daysRemaining = Math.max(0, (cur.daysRemaining || 1) - 1);
      cur.consecutiveMissed = 0;
      cur.lastBilledAt = dueAt;
      cur.nextDueAt = dueAt + 86400;
      if (cur.remainingBalance <= 0 || cur.daysRemaining <= 0) {p.bank_loan = null; p.bank_loan_cooldown_until = Math.max(Number(p.bank_loan_cooldown_until || 0), dueAt + BANK_LOAN_COOLDOWN_SEC); p.log.unshift({ t: dueAt, msg: `Commercial Bank loan fully paid off via automatic clean debit! (3-day loan cooldown active)`, kind: "good" });} else {p.log.unshift({ t: dueAt, msg: `Auto-debited GH₵${totalDue.toLocaleString()} Clean for daily bank loan installment (${cur.daysRemaining}d left).`, kind: "info" });}
    } else if (BigInt(safeIntStr(p.dirty)) >= BigInt(totalDue)) {
      moveCash(p, dueAt, "dirty", -totalDue, "Bank Loan", `Auto-debited daily loan installment from Dirty Cash (+3 Heat AML flag)`);
      const prevHeat = round2(Number(p.heat || 0));
      p.heat = Math.min(100, round2(prevHeat + 3));
      recordHeatAudit(p, dueAt, round2(p.heat - prevHeat), "Finance", "Dirty Loan Debit", prevHeat, p.heat, "bank_loan_debit");
      cur.remainingBalance = Math.max(0, (cur.remainingBalance || 0) - principalPart);
      cur.daysRemaining = Math.max(0, (cur.daysRemaining || 1) - 1);
      cur.consecutiveMissed = 0;
      cur.lastBilledAt = dueAt;
      cur.nextDueAt = dueAt + 86400;
      if (cur.remainingBalance <= 0 || cur.daysRemaining <= 0) {p.bank_loan = null; p.bank_loan_cooldown_until = Math.max(Number(p.bank_loan_cooldown_until || 0), dueAt + BANK_LOAN_COOLDOWN_SEC); p.log.unshift({ t: dueAt, msg: `Commercial Bank loan settled via Dirty Cash debit (+3 Heat). (3-day loan cooldown active)`, kind: "good" });} else {p.log.unshift({ t: dueAt, msg: `Clean balance short — auto-debited GH₵${totalDue.toLocaleString()} Dirty for loan installment (+3 Heat, ${cur.daysRemaining}d left).`, kind: "info" });}
      if (p.heat >= 100) triggerArrest(p, dueAt);
    } else {applyBankLoanMissPenalty(p, dueAt, true);}
  }
}
export interface BattleCrew {
  id: string;
  name: string;
  gender: string;
  arch: string;
  power: number;
  xp: number;
  morale: number;
  vfxProfile?: WeaponVfxProfile;
  hasArmor?: boolean;
  weaponName?: string;
}
export interface BattleReport {
  id: string; kind: "raid" | "hit" | "turf" | "ambush" | "rescue" | "attack"; t: number; won: boolean; seen: boolean;
  title: string; us: { name: string; gender: string; power: number; crew: BattleCrew[]; vfxProfile?: WeaponVfxProfile; hasArmor?: boolean; weaponName?: string };
  them: { name: string; boss: string; power: number; vfxProfile?: WeaponVfxProfile; hasArmor?: boolean };
  loot: number; lost: number; heat: number; damage: Record<string, number>; drop?: string; notes: string[];
  rounds?: FightRound[]; injuries?: { id: string; name: string; sev: number; sev_name: string; recovery_status?: CrewCombatStatus; bail_or_clinic_cost?: number }[]; respect?: number;
  retreated?: boolean;
}
function crewPow(c: CrewMember) { return Object.values(c.stats || {}).reduce((a: number, b: any) => a + (b as number), 0) + c.lvl * 2; }
function resolveFighterVfxMeta(p: Player, loadout?: Record<string, string>, crew?: CrewMember) {
  const itemIds: string[] = [];
  let weaponName = "Street Cutlass";
  let primaryItemKey = "";
  Object.entries(loadout || {}).forEach(([slot, uid]) => {
    if (!uid) return;
    const gi = resolveCrewGearItem(p, crew, uid);
    const def = gi && (GEAR_MAP[gi.id] || (ALL_GEAR_ITEMS as any)?.find?.((x: any) => x.id === gi.id));
    const itemId = def?.id || gi?.id || String(uid);
    const itemName = def?.name || itemId;
    itemIds.push(itemId, itemName);
    if (slot === "primary" || slot === "weapon" || slot === "secondary" || slot === "melee" || !primaryItemKey) {primaryItemKey = `${itemId} ${itemName}`; if (def?.name) weaponName = def.name;}
  });
  return {vfxProfile: resolveWeaponVfxProfile(primaryItemKey), hasArmor: hasBallisticArmorEquipped(itemIds), weaponName,};
}
export function battleCrew(p: Player, ids?: string[]): BattleCrew[] {
  const pool = ids && ids.length ? p.crew.filter((c) => ids.includes(c.id)) : p.crew.filter((c) => c.assign !== "listed" && !crewOut(c)).sort((a, b) => crewPow(b) - crewPow(a)).slice(0, 3);
  return pool.slice(0, 4).map((c) => {
    const meta = resolveFighterVfxMeta(p, c.loadout as any, c);
    return {id: c.id, name: c.name, gender: (c as any).look?.gender || "male", arch: c.arch, power: crewPow(c), xp: 0, morale: 0, vfxProfile: meta.vfxProfile, hasArmor: meta.hasArmor, weaponName: meta.weaponName,};
  });
}
function isCrewTrulyFreeForRaid(p: Player, c: CrewMember, now: number): boolean {
  if (!c || !c.id || c.assign) return false;
  const cid = c.id;
  if (Object.values(p.front_assign || {}).includes(cid)) return false;
  if (Object.values(p.hustle_assign || {}).includes(cid)) return false;
  if (Object.values(p.hustle_managers || {}).some((ids) => Array.isArray(ids) && ids.includes(cid))) return false;
  if (Object.values(p.plot_hustle_managers || {}).some((ids) => Array.isArray(ids) && ids.includes(cid))) return false;
  if (Object.values(p.facility_assign || {}).some((ids) => Array.isArray(ids) && ids.includes(cid))) return false;
  if ((p.heists || []).some((h: any) => (Array.isArray(h?.crew) && h.crew.includes(cid)) || (h?.sel && Object.values(h.sel).includes(cid)))) return false;
  if ((p.facility_builds || []).some((b: any) => b?.crew_id === cid)) return false;
  if ((p.trafficking || []).some((t: any) => t?.status === "active" && t?.end > now && (t?.crew_id === cid || (Array.isArray(t?.crew) && t.crew.includes(cid))))) return false;
  if ((p.rentals || []).some((r: any) => r?.crew_id === cid)) return false;
  return true;
}
export function makeBattle(p: Player, now: number, b: Omit<BattleReport, "id" | "t" | "seen" | "us"> & { us?: Partial<BattleReport["us"]> }): BattleReport {
  const bossMeta = resolveFighterVfxMeta(p, p.loadout as any, undefined);
  const enemyProfiles: WeaponVfxProfile[] = ["BALLISTIC_SUPPRESS", "HEAVY_PIERCE", "BLUNT_KNOCKBACK", "TACTICAL_STUN"];
  const enemySeed = Math.abs(String(b.them?.name || "rival") .split("") .reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7));
  const rep: BattleReport = {
    ...b,
    id: `${b.kind}_${Math.floor(now * 1000)}`,
    t: now,
    seen: false,
    us: {
      name: p.name,
      gender: p.avatar?.gender || "male",
      power: 0,
      crew: battleCrew(p),
      vfxProfile: bossMeta.vfxProfile,
      hasArmor: bossMeta.hasArmor || (p.inv?.vest || 0) > 0,
      weaponName: bossMeta.weaponName,
      ...(b.us || {}),
    },
    them: {vfxProfile: enemyProfiles[enemySeed % enemyProfiles.length], hasArmor: (b.them?.power || 0) >= 65 || enemySeed % 2 === 0, ...b.them,},
  } as BattleReport;
  if (!rep.rounds || !rep.rounds.length) rep.rounds = genRounds(rep);
  if (!(b as any).no_injury) {
    const before = ((p as any)._inj || []).length;
    const ratio = Math.min(rep.us.power || 1, rep.them.power || 1) / Math.max(rep.us.power || 1, rep.them.power || 1);
    const isPoliceOrHighHeat = String(rep.title || "").toLowerCase().includes("police") || String(rep.them?.name || "").toLowerCase().includes("police") || (p.heat || 0) >= 70;
    const recoveryKind: "LOCKUP" | "CLINIC" = isPoliceOrHighHeat ? "LOCKUP" : "CLINIC";
    if (rep.kind === "raid") {
      if (!rep.won) {
        const raidPool = (p.crew || []).filter(
          (c) => !c.merc && c.status !== "kidnapped" && !crewOut(c, now) && (c.assign === "defense" || isCrewTrulyFreeForRaid(p, c, now))
        );
        raidPool.forEach((c) => {
          const r = Math.random();
          if (r < 0.55) injureCrew(p, c, r < 0.12 && ratio < 0.6 ? 3 : r < 0.3 ? 2 : 1, rep.title || rep.kind, now, recoveryKind);
        });
      }
    } else {
      (rep.us.crew || []).forEach((bc) => {
        const c = p.crew.find((x) => x.id === bc.id);
        if (!c || c.merc || c.status === "kidnapped") return;
        const r = Math.random();
        if (!rep.won && r < 0.55) injureCrew(p, c, r < 0.12 && ratio < 0.6 ? 3 : r < 0.3 ? 2 : 1, rep.title || rep.kind, now, recoveryKind);
        else if (rep.won && c.assign === "defense" && r < 0.12) injureCrew(p, c, 1, rep.title || rep.kind, now, "CLINIC");
      });
    }
    rep.injuries = ((p as any)._inj || []).slice(before);
  }
  p.last_battle = rep;
  return rep;
}
export function resolveRaid(p: Player, now: number) {
  if (!p.raid) return;
  const r = p.raid;
  const rival = RIVAL_MAP[r.rival] || RIVALS[0];
  const activeRivalBoss = getActiveRivalBoss(p, rival).name;
  const baseDef = Math.max(15, calcDefence(p));
  const raidUnitAtk = Math.max(RIVAL_GENERAL_MIN_POWER, Math.round(Number(r.attack) || RIVAL_GENERAL_MIN_POWER));
  const raidTierBucket: RivalRaidTierBucket = r.tierBucket === "high" || r.tierBucket === "mid" || r.tierBucket === "low" ? r.tierBucket : "low";
  const raidTierLabel = getRivalTierBucketLabel(raidTierBucket);
  const def = baseDef * (0.9 + Math.random() * 0.2);
  const atk = raidUnitAtk * (0.9 + Math.random() * 0.2);
  const won = testForce(p, def >= atk);
  let battleLoot = 0, battleLost = 0;
  const defenders = p.crew.filter((c) => c.assign === "defense").map((c) => c.id);
  const bCrew = battleCrew(p, defenders);
  const moraleBefore: Record<string, number> = {}; p.crew.forEach((c) => (moraleBefore[c.id] = c.morale ?? 85));
  const vCap = BigInt(vaultCap(p));
  const dirtyTotal = BigInt(p.dirty);
  const exposed = dirtyTotal > vCap ? dirtyTotal - vCap : 0n;
  if (won) {
    const loot = Math.floor(r.attack * 25 + p.level * 60);
    addCash(p, "dirty", BigInt(loot));
    addStoryDirtyEarned(p, loot);
    recordCash(p, now, loot, "dirty", "Raids", `Raid defended vs ${r.rival}: loot`);
    p.grudges[r.rival] = Math.max(0, (p.grudges[r.rival] || 0) - 15);
    p.log.unshift({t: now, msg: `Raid Defended! Crushed ${rival.name}'s assault force! Seized GH₵${loot.toLocaleString()} dirty cash and repelled the syndicate!`, kind: "good",});
    p.raid_log.unshift({t: now, rival: rival.name, defence: Math.round(def), attack: Math.round(atk), won: true, amount: loot.toString(),});
    battleLoot = loot;
    bestsInc(p, "raids_won");
    p.last_raid_alert = {
      id: `raid_${Math.floor(now * 1000)}`,
      rivalId: rival.id,
      attackerName: rival.name,
      rivalBoss: activeRivalBoss,
      loot: 0,
      wonLoot: loot,
      vaultProtected: Number(dirtyTotal),
      attackPower: Math.round(atk),
      defensePower: Math.round(def),
      timestamp: now * 1000,
      won: true,
      seen: false,
      kind: "npc",
      tierBucket: raidTierBucket,
      generalRank: r.generalRank,
    };
  } else {
    const pct = 0.2 + Math.random() * 0.15;
    let lost = 0n;
    if (exposed > 0n) {
      lost = (exposed * BigInt(Math.floor(pct * 100))) / 100n;
      const vaultedCash = dirtyTotal - exposed;
      lost += (vaultedCash * 10n) / 100n;
    } else if (dirtyTotal > 0n) {
      const breachPct = 15 + Math.floor(Math.random() * 11);
      lost = (dirtyTotal * BigInt(breachPct)) / 100n;
      if (lost === 0n && dirtyTotal > 0n) lost = 1n;
    }
    if (lost > 0n) {const lossProtect = activeTier2Effects(p, now).lossProtect; if (lossProtect > 0) {lost = (lost * BigInt(Math.round((1 - lossProtect) * 100))) / 100n;}}
    if (lost > dirtyTotal) lost = dirtyTotal;
    addCash(p, "dirty", -lost);
    const lostNum = Number(lost);
    recordCash(p, now, -lostNum, "dirty", "Raids", `Raid by ${rival.name}: lost cash in compound breach`);
    p.grudges[r.rival] = Math.max(0, (p.grudges[r.rival] || 0) - 20);
    p.log.unshift({t: now, msg: `Compound Breached! ${rival.name} broke perimeter and stole GH₵${lostNum.toLocaleString()} dirty cash.`, kind: "bad",});
    p.raid_log.unshift({t: now, rival: rival.name, defence: Math.round(def), attack: Math.round(atk), won: false, amount: lost.toString(), pct: Math.round(pct * 100),});
    battleLost = lostNum;
    const took = seizeAsset(p, rival, now);
    if (took) (r as any).seized = took;
    const remainingDirty = dirtyTotal > lost ? Number(dirtyTotal - lost) : 0;
    p.last_raid_alert = {
      id: `raid_${Math.floor(now * 1000)}`,
      rivalId: rival.id,
      attackerName: rival.name,
      rivalBoss: activeRivalBoss,
      loot: lostNum,
      vaultProtected: Math.min(remainingDirty, Number(vCap)),
      attackPower: Math.round(atk),
      defensePower: Math.round(def),
      timestamp: now * 1000,
      won: false,
      seen: false,
      kind: "npc",
      tierBucket: raidTierBucket,
      generalRank: r.generalRank,
    };
  }
  p.crew.forEach((c) => {
    if (c.assign === "defense") {
      c.xp += crewXpGain(c, won ? 25 : 10, p);
      c.morale = won ? Math.min(100, (c.morale ?? 85) + 15) : Math.max(0, (c.morale ?? 85) - 10);
      while (c.xp >= 30 * c.lvl) {
        c.xp -= 30 * c.lvl;
        c.lvl += 1;
        syncCrewProgression(c);
      }
    }
  });
  if (!p.facility_condition) p.facility_condition = {};
  const wallDmg = won ? 6 : 18;
  const armDmg = won ? 4 : 12;
  const wallHasEnforcer = (p.facility_assign?.walls || []).some((cid) => p.crew.find((x) => x.id === cid)?.arch === "enforcer");
  const actualWallDmg = wallHasEnforcer ? Math.ceil(wallDmg / 2) : wallDmg;
  p.facility_condition.walls = Math.max(0, (p.facility_condition.walls ?? 100) - actualWallDmg);
  p.facility_condition.armoury = Math.max(0, (p.facility_condition.armoury ?? 100) - armDmg);
  bCrew.forEach((bc) => {const c = p.crew.find((x) => x.id === bc.id); if (c && c.assign === "defense") { bc.xp = won ? 25 : 10; bc.morale = (c.morale ?? 85) - moraleBefore[c.id]; }});
  makeBattle(p, now, {
    kind: "raid", won, title: won ? `Raid defended (${raidTierLabel})` : `Compound breached (${raidTierLabel})`,
    us: { power: Math.round(def), crew: bCrew },
    them: { name: rival.name, boss: r.generalRank || rival.boss, power: Math.round(atk) },
    loot: battleLoot, lost: battleLost, heat: 0,
    damage: { walls: actualWallDmg, armoury: armDmg },
    notes: [`${raidTierLabel} raid squad${r.generalRank ? ` · ${r.generalRank}` : ""}`, defenders.length ? `${defenders.length} on defence duty` : "No crew on defence duty", wallHasEnforcer ? "Enforcer on the walls halved wall damage" : "", r.fortify ? `Fortified x${r.fortify}` : ""].filter(Boolean),
  });
  p.raid = null;
  p.shield_until = now + 4 * H;
}
export function pendingCompletion(p: Player, now: number) {
  const endOf = (x: any) => Number(x?.end ?? x?.arrive_at ?? x?.buildEnd ?? 0);
  let running = 0, total = 0;
  const add = (x: any, active = true) => { if (!active) return; total++; if (endOf(x) > now) running++; };
  (p.facility_builds || []).forEach((b: any) => add(b));
  (p.batches || []).forEach((b: any) => add(b));
  (p.heists || []).forEach((h: any) => add(h));
  (p.player_plots || []).forEach((pl: any) => {if (pl.building) add({ end: Number(pl.building.end) || 0 }); else add(pl, !!(pl.isBuilding || (pl.buildEnd && pl.buildEnd > now)));});
  ((p as any).farm?.plots || []).forEach((x: any) => add(x, !!(x.strain && x.end > now)));
  ((p as any).workshop?.benches || []).forEach((x: any) => add(x, !!(x.weaponId && x.end > now)));
  ((p as any).methlab?.benches || []).forEach((x: any) => add(x, !!(x.productId && x.end > now)));
  Object.values((p as any).facility_sites?.methlab || {}).forEach((site: any) => (site?.benches || []).forEach((x: any) => add(x, !!(x.productId && x.end > now))));
  ((p as any).mining?.rigs || []).forEach((x: any) => add(x, !!(x.mineralId && x.end > now)));
  ((p as any).music_studio?.booths || []).forEach((x: any) => add(x, !!(x.trackId && x.end > now)));
  ((p as any).robberies || []).forEach((x: any) => add(x, x.status === "active" && x.end > now));
  ((p as any).trafficking || []).forEach((x: any) => add(x, x.status === "active" && x.end > now));
  ((p as any).smuggler_shipments || []).forEach((x: any) => add(x, x.status === "active" && x.end > now));
  const fee = Math.max(1, Math.round(getRushHustleFee()));
  return { total, running, fee_each: fee, cost: running * fee };
}
export function heistCooldownLeft(p: Player, tpl: string, now: number) {
  const active = (p.heists || []).find((h: any) => h.tpl === tpl);
  if (active) return Math.max(1, Number(active.end || 0) - now);
  const until = Number(p.cooldowns?.heist_by?.[tpl] || 0);
  const setAt = Number(p.cooldowns?.heist_set_at?.[tpl] || 0);
  if (setAt && now < setAt) return Math.max(1, until - setAt);
  return Math.max(0, until - now);
}
export type TestToolHandler = (p: Player, op: string, payload: any, now: number) => any;
let TEST_HANDLER: TestToolHandler | null = null;
export function registerTestTools(fn: TestToolHandler | null) { TEST_HANDLER = fn; }
export function testForce(p: Player, won: boolean): boolean {
  if (!isTestToolsEnabled()) return won;
  const f = (p as any).test_force_fight;
  return f === "win" ? true : f === "lose" ? false : won;
}
export function makeArchCrisis(p: Player, now: number, forceType?: "rival_war" | "kidnap" | "ambush", rnd: () => number = Math.random) {
  const isRivalWar = forceType ? forceType === "rival_war" : rnd() < 0.45;
  const turfCtx = pickActiveTurfContext(p, rnd);
  const lvl = Math.max(1, Number(p.level || 1));
  if (isRivalWar) {
    const r1 = pickRival(p, rnd);
    const r2 = RIVALS.find((r) => r.id !== r1.id && r.id === r1.ally_id) || RIVALS.find((r) => r.id !== r1.id) || RIVALS[0];
    const r1Boss = getActiveRivalBoss(p, r1).name;
    const r2Boss = getActiveRivalBoss(p, r2).name;
    const sev = rollSeverity(lvl, Math.max(p.grudges?.[r1.id] || 0, p.grudges?.[r2.id] || 0), 0, rnd);
    const corridors = [`${turfCtx.name} Junction`, "Anyinam Ore Bypass", "Horso Market Strip", "Kunka Weighbridge", "Sika Fuel Corridor", "Boete Rail Approach"];
    const loc = corridors[Math.floor(rnd() * corridors.length)];
    const interveneLoot = rollMoney((4200 + lvl * 950) * sev.mult, 0.78, 1.45, rnd, 100);
    const scavengeLoot = rollMoney(interveneLoot * 0.56, 0.78, 1.25, rnd, 100);
    const heatDelta = rollInt(sev.heatMin, sev.heatMax, rnd);
    const variant = RIVAL_CRISIS_SCENARIOS.rival_war[Math.floor(rnd() * RIVAL_CRISIS_SCENARIOS.rival_war.length)];
    const ctx = { rival: r1.name, boss: r1Boss, rival2: r2.name, boss2: r2Boss, target: loc, loc, dirtyFee: 0, cleanFee: 0, loot: interveneLoot, condLoss: 0, heatDelta, grudgeDelta: 20 };
    const ev: any = {
      id: `ev_${Math.floor(now)}_${Math.floor(rnd() * 1e6)}`,
      type: "rival_war",
      variant_id: variant.id,
      severity: sev.id,
      severity_label: sev.label,
      created_at: now,
      decision_sec: 35,
      expires_at: now + 35,
      rival1_id: r1.id,
      rival1_name: r1.name,
      rival1_boss: r1Boss,
      rival2_id: r2.id,
      rival2_name: r2.name,
      rival2_boss: r2Boss,
      location: loc,
      turf_name: turfCtx.name,
      intervene_loot: interveneLoot,
      scavenge_loot: scavengeLoot,
      loot_reward: interveneLoot,
      heat_delta: heatDelta,
      chatter: variant.chatter(ctx),
      stakes: variant.stakes(ctx),
      title: variant.title(ctx),
      desc: variant.desc(ctx),
    };
    ev.choices = buildRivalEventChoices(ev);
    p.archrival_event = ev;
    p.log.unshift({t: now, msg: `[ARCHRIVAL EVENT] ${r1.name} and ${r2.name} are clashing in ${loc}!`, kind: "info",});
  } else {
    const attackingRival = pickRival(p, rnd);
    const activeBoss = getActiveRivalBoss(p, attackingRival);
    const bossName = activeBoss.name;
    const sev = rollSeverity(lvl, p.grudges?.[attackingRival.id] || 0, activeBoss.bloodDebtCount, rnd);
    const bloodFeudHint = activeBoss.bloodDebtCount > 0 ? ` After killing ${activeBoss.bloodDebtNames[0]}, ${bossName} is hunting your squad.` : "";
    const targetCrew = (p.crew || []).filter((c) => !c.merc && !crewOut(c));
    const isKidnap = targetCrew.length > 0 && (forceType ? forceType === "kidnap" : rnd() < 0.55);
    if (isKidnap) {
      const victim = targetCrew[Math.floor(rnd() * targetCrew.length)];
      victim.status = "kidnapped";
      if (victim.assign && !String(victim.assign).startsWith("heist:")) victim.assign = null;
      unassignEverywhere(p, victim.id);
      const ransomDirty = rollMoney((3200 + lvl * 650) * sev.mult, 0.75, 1.45, rnd, 100);
      const ransomClean = rollMoney(ransomDirty * 0.44, 0.75, 1.35, rnd, 50);
      const rescueLoot = rollMoney((3800 + lvl * 700) * sev.mult, 0.8, 1.45, rnd, 100);
      const variant = RIVAL_CRISIS_SCENARIOS.kidnap[Math.floor(rnd() * RIVAL_CRISIS_SCENARIOS.kidnap.length)];
      const ctx = { rival: attackingRival.name, boss: bossName, target: victim.name, loc: turfCtx.name, dirtyFee: ransomDirty, cleanFee: ransomClean, loot: rescueLoot, condLoss: 0, heatDelta: rollInt(sev.heatMin, sev.heatMax, rnd), grudgeDelta: 25 };
      const ev: any = {
        id: `ev_${Math.floor(now)}_${Math.floor(rnd() * 1e6)}`,
        type: "kidnap",
        variant_id: variant.id,
        severity: sev.id,
        severity_label: sev.label,
        created_at: now,
        decision_sec: 35,
        expires_at: now + 35,
        rival_id: attackingRival.id,
        rival_name: attackingRival.name,
        rival_boss: bossName,
        rival_bloc: attackingRival.bloc,
        location: turfCtx.name,
        turf_name: turfCtx.name,
        crew_id: victim.id,
        crew_name: victim.name,
        crew_arch: victim.arch,
        ransom_dirty: ransomDirty,
        ransom_clean: ransomClean,
        fee_dirty: ransomDirty,
        fee_clean: ransomClean,
        rescue_loot: rescueLoot,
        loot_reward: rescueLoot,
        chatter: variant.chatter(ctx),
        stakes: variant.stakes(ctx),
        title: variant.title(ctx),
        desc: variant.desc(ctx) + bloodFeudHint,
      };
      ev.choices = buildRivalEventChoices(ev);
      p.archrival_event = ev;
      p.log.unshift({t: now, msg: `[CRISIS ALERT] ${victim.name} was kidnapped by ${attackingRival.name}!`, kind: "bad",});
    } else {
      const bribeCost = rollMoney((1900 + lvl * 450) * sev.mult, 0.72, 1.45, rnd, 50);
      const bribeCleanCost = rollMoney(bribeCost * 0.48, 0.72, 1.35, rnd, 50);
      const ambushLoot = rollMoney((2400 + lvl * 520) * sev.mult, 0.78, 1.45, rnd, 100);
      const variant = RIVAL_CRISIS_SCENARIOS.ambush[Math.floor(rnd() * RIVAL_CRISIS_SCENARIOS.ambush.length)];
      const ctx = { rival: attackingRival.name, boss: bossName, target: turfCtx.name, loc: turfCtx.name, dirtyFee: bribeCost, cleanFee: bribeCleanCost, loot: ambushLoot, condLoss: 0, heatDelta: rollInt(sev.heatMin, sev.heatMax, rnd), grudgeDelta: 15 };
      const ev: any = {
        id: `ev_${Math.floor(now)}_${Math.floor(rnd() * 1e6)}`,
        type: "ambush",
        variant_id: variant.id,
        severity: sev.id,
        severity_label: sev.label,
        created_at: now,
        decision_sec: 35,
        expires_at: now + 35,
        rival_id: attackingRival.id,
        rival_name: attackingRival.name,
        rival_boss: bossName,
        rival_bloc: attackingRival.bloc,
        location: turfCtx.name,
        turf_name: turfCtx.name,
        bribe_cost: bribeCost,
        bribe_clean_cost: bribeCleanCost,
        fee_dirty: bribeCost,
        fee_clean: bribeCleanCost,
        ambush_loot: ambushLoot,
        loot_reward: ambushLoot,
        chatter: variant.chatter(ctx),
        stakes: variant.stakes(ctx),
        title: variant.title(ctx),
        desc: variant.desc(ctx) + bloodFeudHint,
      };
      ev.choices = buildRivalEventChoices(ev);
      p.archrival_event = ev;
      p.log.unshift({t: now, msg: `[AMBUSH ALERT] ${attackingRival.name} ambushed your transport!`, kind: "bad",});
    }
  }
  return p.archrival_event;
}
export function executeAction(
  p: Player,
  type: string,
  payload: any = {},
  now = Date.now() / 1000
): { ok: boolean; result?: any; error?: string } {
  if (/^dev_|^test_tool$/.test(type)) {
    if (!isTestToolsEnabled() || !TEST_HANDLER) {return { ok: false, error: "Test tools are only available in the /dev tester app." };}
    const handler = TEST_HANDLER;
    if (type !== "test_tool") return { ok: false, error: `Legacy cheat ${type} was replaced by the Test Tools panel` };
    tickPlayer(p, now);
    const meta = describeHeatAction(p, type, payload);
    return ledgerFrame(p, now, "TEST", `Test tool: ${String(payload?.op || "?").replace(/_/g, " ")}`, () =>
      heatFrame(p, now, meta.category, meta.charge, () => {
        try { return { ok: true, result: handler(p, String(payload?.op || ""), payload || {}, now) }; }
        catch (err: any) { return { ok: false, error: err?.message || "Test tool failed" }; }
      }, type)
    );
  }
  tickPlayer(p, now);
  const heatMeta = describeHeatAction(p, type, payload);
  try {
    return ledgerFrame(p, now, actionLedgerCategory(type), `Action: ${type.replace(/_/g, " ")}`, () =>
      heatFrame(p, now, heatMeta.category, heatMeta.charge, () => executeActionCore(p, type, payload, now), type)
    );
  } catch (err: any) {
    return { ok: false, error: err?.message || "Action failed" };
  }
}
function executeActionCore(
  p: Player,
  type: string,
  payload: any = {},
  now = Date.now() / 1000
): { ok: boolean; result?: any; error?: string } {
  const gainXp = (amt: number) => {
    const scaledAmt = Math.round(amt * (1 + activeTier2Effects(p, now).bossXpBonus));
    p.xp = (p.xp || 0) + scaledAmt;
    while (p.xp >= xpNeeded(p.level)) {
      p.xp -= xpNeeded(p.level);
      p.level += 1;
      p.skill_points = (p.skill_points || 0) + 1;
      const upMsg = `Level Up! Boss is now Level ${p.level}. Street respect increased! +1 Attribute Point gained!`;
      p.log.unshift({ t: now, msg: upMsg, kind: "good" });
    }
  };
  const dismissUnfit = () => {
    const unfit = p.crew.filter((c) => !c.assign && !c.merc && (crewOut(c, now) || (c.morale ?? 85) < 30));
    if (unfit.length === 0) return 0;
    const ids = unfit.map((c) => c.id);
    ids.forEach((cid) => unassignEverywhere(p, cid, true));
    p.crew = p.crew.filter((c) => !ids.includes(c.id));
    return unfit.length;
  };
  const progress = (ctype: string, amt = 1) => {p.daily?.contracts?.forEach((c) => {if (c.type === ctype && !c.claimed) {c.progress = Math.min(c.target, c.progress + amt);}});};
  const checkArchrivalClickTrigger = (actionName: string) => {
    if (p.archrival_event || LT_AUTOMATING || actionName.startsWith("dev_") || actionName === "test_tool" || actionName === "resolve_archrival_event" || actionName === "tap") {return;}
    if (Math.random() < 0.0005) makeArchCrisis(p, now);
  };
  try {
    const hadEv = p.archrival_event;
    checkArchrivalClickTrigger(type);
    if (!hadEv && p.archrival_event) { p.archrival_event.source = "street"; logRivalEvent(p, p.archrival_event, now, {}); }
    switch (type) {
      case "rent_mercenary": {
        const { listing_id, listing } = payload;
        if (!p.market_next_refresh || now >= p.market_next_refresh || !p.market_listings || p.market_listings.length === 0) {
          p.market_next_refresh = (Math.floor(now / MERCHANT_ROTATION_SECONDS) + 1) * MERCHANT_ROTATION_SECONDS;
          p.market_listings = generateRandomMerchantListings(p, now);
        }
        let l: any = null;
        let fromLocalMarket = false;
        if (listing && listing.ownerId && listing.ownerId !== "system_npc") {l = listing; fromLocalMarket = false;} else {l = p.market_listings?.find((x) => x.id === listing_id); if (l) {fromLocalMarket = true;} else if (listing) {l = listing; fromLocalMarket = false;}}
        if (!l) throw new Error("That mercenary is no longer available");
        if (
          (l.ownerId && l.ownerId === p.user_id) || p.rentals?.some((r) => r.id === l.id || (l.crew?.id && r.crew_id === l.crew.id))
        ) {throw new Error("You cannot rent your own listed crew member. Cancel the listing instead.");}
        if (p.crew.some((c) => c.merc && (c.listing_id === l.id || c.id === `merc_${l.id}_${l.crew?.id}`))) {throw new Error("This mercenary is already serving in your crew roster on active contract.");}
        if (p.crew.length >= 60) {throw new Error("Your crew roster is full (max 60). Dismiss or return a crew member first.");}
        const priceNum = Math.max(0, Math.floor(Number(l.price) || 0));
        const dirtyBal = BigInt(p.dirty);
        const cleanBal = BigInt(p.clean);
        const totalBal = dirtyBal + cleanBal;
        if (totalBal < BigInt(priceNum)) {throw new Error(`Not enough cash to rent mercenary (requires GH₵${priceNum.toLocaleString()})`);}
        if (dirtyBal >= BigInt(priceNum)) {moveCash(p, now, "dirty", -priceNum, "Crew & wages", `Rented ${l.crew.name} from ${l.ownerName || "Syndicate"}`);} else if (cleanBal >= BigInt(priceNum)) {moveCash(p, now, "clean", -priceNum, "Crew & wages", `Rented ${l.crew.name} from ${l.ownerName || "Syndicate"}`);} else {
          const dPart = Number(dirtyBal);
          const cPart = priceNum - dPart;
          moveCash(p, now, "dirty", -dPart, "Crew & wages", `Rented ${l.crew.name} from ${l.ownerName || "Syndicate"} (dirty cash)`);
          moveCash(p, now, "clean", -cPart, "Crew & wages", `Rented ${l.crew.name} from ${l.ownerName || "Syndicate"} (clean cash)`);
        }
        if (payload.server_charge_id) {
          const sa: string[] = Array.isArray((p as any).server_applied) ? (p as any).server_applied : [];
          sa.push(String(payload.server_charge_id).slice(0, 120));
          (p as any).server_applied = sa.slice(-100);
        }
        const recruit = l.crew;
        const uniqueHiredId = `merc_${l.id}_${recruit.id || Math.random().toString(36).slice(2, 8)}`;
        const hiredMember: CrewMember = {
          id: uniqueHiredId,
          name: recruit.name,
          arch: recruit.arch,
          stats: recruit.stats ? { ...recruit.stats } : genCrew(recruit.arch, recruit.lvl || 1).stats,
          base_stats: recruit.base_stats ? { ...recruit.base_stats } : genCrew(recruit.arch, recruit.lvl || 1).base_stats,
          strength: recruit.strength,
          flaw: recruit.flaw,
          traits: recruit.traits ? [...recruit.traits] : [],
          loadout: recruit.loadout ? { ...recruit.loadout } : {},
          initial_gear: Array.isArray(recruit.initial_gear) ? recruit.initial_gear.map((g: any) => ({ ...g })) : undefined,
          lvl: recruit.lvl || 1,
          xp: recruit.xp || 0,
          morale: recruit.morale || 90,
          merc: true,
          merc_until: now + (l.hours || 4) * 3600,
          assign: null,
          front_trait: recruit.front_trait || null,
          look: recruit.look || 0,
          daily_rate: recruit.daily_rate || 0,
          origin_listing: l,
          listing_id: l.id,
          original_crew_id: recruit.id,
          owner_id: l.ownerId || l.owner_id || undefined,
          owner_name: l.ownerName || l.owner_name || "Merchant Syndicate",
          rent_price: l.price,
          rent_hours: l.hours,
          stats_locked: true,
        };
        p.crew.push(hiredMember);
        (p as any).mercs_rented_count = Number((p as any).mercs_rented_count || 0) + 1;
        if (fromLocalMarket && p.market_listings) {const idx = p.market_listings.findIndex((x) => x.id === listing_id); if (idx !== -1) p.market_listings.splice(idx, 1);}
        p.log.unshift({t: now, msg: `Hired mercenary ${hiredMember.name} (${hiredMember.arch.toUpperCase()}, Lv ${hiredMember.lvl}) for ${l.hours} hours! Moved to your crew roster. (Loadout locked)`, kind: "good",});
        return { ok: true, result: { crew: hiredMember } };
      }
      case "refresh_merchants": {
        p.market_next_refresh = (Math.floor(now / MERCHANT_ROTATION_SECONDS) + 1) * MERCHANT_ROTATION_SECONDS;
        p.market_listings = generateRandomMerchantListings(p, now);
        return { ok: true, result: { listings: p.market_listings, next_refresh: p.market_next_refresh } };
      }
      case "cancel_market_listing": {
        const { listing_id } = payload;
        if (!p.rentals) throw new Error("Listing not found");
        const idx = p.rentals.findIndex((x) => x.id === listing_id);
        if (idx === -1) throw new Error("Listing not found");
        const l = p.rentals[idx];
        if (l.status === "rented") throw new Error("This crew member is already out on a rental");
        const c = p.crew.find((x) => x.id === l.crew_id);
        if (c) c.assign = null;
        p.rentals.splice(idx, 1);
        p.log.unshift({ t: now, msg: `Cancelled mercenary rental listing for ${l.crew_name}.`, kind: "info" });
        return { ok: true, result: { cancelled: true } };
      }
      case "rent_crew":
      case "list_crew_market": {
        const { crew_id, price, hours } = payload;
        const pPrice = Math.floor(Number(price));
        const pHours = Math.floor(Number(hours));
        if (!Number.isFinite(pPrice) || pPrice < 100 || pPrice > MAX_RENT_CLAIM) throw new Error(`Price must be between GH₵100 and GH₵${MAX_RENT_CLAIM.toLocaleString()}`);
        if (!Number.isFinite(pHours) || pHours < 1 || pHours > 72) throw new Error("Contract length must be 1 to 72 hours");
        const c = p.crew.find((x) => x.id === crew_id);
        if (!c) throw new Error("Crew member not found");
        assertFit(c, now);
        if (c.assign || c.merc) throw new Error(`${c.name} is busy or on loan and cannot be listed right now`);
        if (!p.rentals) p.rentals = [];
        c.assign = "listed";
        p.rentals.push({
          id: payload?.listing_id || `my_listing_${Date.now()}`,
          crew_id: c.id,
          crew_name: c.name,
          arch: c.arch,
          lvl: c.lvl,
          price: pPrice,
          hours: pHours,
          start: now,
          end: now + pHours * 3600,
          status: "open" as const,
        });
        p.log.unshift({t: now, msg: `Listed ${c.name} on the Mercenary Market for GH₵${pPrice.toLocaleString()} (${pHours}h contract).`, kind: "info",});
        return { ok: true, result: { listed: true } };
      }
      case "claim_rent_earnings": {
        const verified = Math.max(0, Math.floor(Number((p as any).server_credits?.rent) || 0));
        const amt = Math.max(0, Math.min(MAX_RENT_CLAIM, verified, Math.floor(Number(payload?.amount ?? verified) || 0)));
        if ((p as any).server_credits) (p as any).server_credits.rent = verified - amt;
        if (amt > 0) {
          addCash(p, "clean", BigInt(amt));
          addStoryCleanEarned(p, amt);
          recordCash(p, now, amt, "clean", "Crew & wages", payload?.notice || "Mercenary rental payout from rival syndicate");
          p.log.unshift({t: now, msg: `Received GH₵${amt.toLocaleString()} in clean cash! Another player hired your crew member on the Mercenary Market.`, kind: "good",});
        }
        return { ok: true, result: { amount: amt } };
      }
      case "pvp_raid_loot": {
        const loot = Math.max(0, Math.min(PVP_LOOT_CAP, Math.floor(Number(payload?.loot) || 0)));
        const won = payload?.won !== false;
        const targetName = payload?.target_name || "Offline Syndicate";
        if ((p.pvp_cd || 0) > now) throw new Error("Raid cooldown still running");
        p.pvp_cd = now + 2 * 3600;
        if (!p.cooldowns) (p as any).cooldowns = {};
        (p.cooldowns as any).pvp_until = now + 2 * 3600;
        if (!p.pvp_stats) p.pvp_stats = { wins: 0, losses: 0 };
        if (!p.season) p.season = { id: seasonKey(now), points: 0 };
        if (won) {
          p.pvp_stats.wins = (p.pvp_stats.wins || 0) + 1;
          const ptsEarned = Math.floor(50 + loot / 1000);
          p.season.points = (p.season.points || 0) + ptsEarned;
          addCash(p, "dirty", BigInt(loot));
          addStoryDirtyEarned(p, loot);
          recordCash(p, now, loot, "dirty", "Fights & rivals", `Offline compound raid on ${targetName}`);
          p.lifetime = (BigInt(p.lifetime) + BigInt(loot)).toString();
          p.log.unshift({t: now, msg: `Successful offline raid against ${targetName}! Plundered GH₵${loot.toLocaleString()} dirty cash. Earned +${ptsEarned} Season Pts. (2h Raid Cooldown)`, kind: "good",});
        } else {
          p.pvp_stats.losses = (p.pvp_stats.losses || 0) + 1;
          p.season.points = Math.max(0, (p.season.points || 0) - 10);
          p.log.unshift({t: now, msg: `Repelled during offline compound raid against ${targetName}. Lost 10 Season Pts. Crew regrouping for 2 hours.`, kind: "bad",});
        }
        return { ok: true, result: { loot, won, cooldown_until: p.pvp_cd } };
      }
      case "syndicate_donate_settle": {
        const amt = Math.max(0, Math.min(50_000_000, Math.floor(Number(payload?.amount) || 0)));
        if (amt <= 0) throw new Error("Invalid donation amount");
        if (BigInt(p.dirty || "0") < BigInt(amt)) throw new Error("Insufficient dirty cash for syndicate donation");
        addCash(p, "dirty", -BigInt(amt));
        if (typeof payload?.donationId === "string" && payload.donationId) {
          const sa: string[] = Array.isArray((p as any).server_applied) ? (p as any).server_applied : [];
          sa.push(payload.donationId.slice(0, 80));
          (p as any).server_applied = sa.slice(-100);
        }
        recordCash(p, now, -amt, "dirty", "Syndicate", `Contributed to ${String(payload?.syndicate_name || "Syndicate")} treasury`);
        if (p.season) p.season.points = (p.season.points || 0) + Math.min(100, Math.max(5, Math.floor(amt / 5000)));
        p.log.unshift({ t: now, msg: `Contributed GH₵${amt.toLocaleString()} dirty cash to your Syndicate War Treasury.`, kind: "good" });
        return { ok: true, result: { amount: amt } };
      }
      case "syndicate_war_reward": {
        const won = Boolean(payload?.won);
        const legacyWarBonus = 1 + getPrestigeLegacyBonuses(p).warLootPct;
        const rawBounty = Math.max(0, Math.min(10_000_000, Math.floor(Number(payload?.bounty) || 0)));
        const bounty = won ? Math.floor(rawBounty * legacyWarBonus) : 0;
        const pts = Math.max(0, Math.min(1000, Math.floor(Number(payload?.points) || 0)));
        const targetName = String(payload?.target_name || "Rival Syndicate").slice(0, 60);
        if (!p.season) p.season = { id: seasonKey(now), points: 0 };
        p.season.points = (p.season.points || 0) + Math.max(10, Math.floor(pts * 0.5));
        if (won && bounty > 0) {
          addCash(p, "dirty", BigInt(bounty));
          addStoryDirtyEarned(p, bounty);
          recordCash(p, now, bounty, "dirty", "Syndicate", `War strike bounty vs ${targetName}`);
          p.lifetime = (BigInt(p.lifetime) + BigInt(bounty)).toString();
          gainXp(45);
          p.log.unshift({ t: now, msg: `Syndicate War Strike victory vs ${targetName}! +GH₵${bounty.toLocaleString()} dirty & +${pts} War Pts.`, kind: "good" });
        } else {
          gainXp(15);
          p.log.unshift({ t: now, msg: `Syndicate War Strike skirmish vs ${targetName}. Earned +${pts} War Pts.`, kind: "info" });
        }
        return { ok: true, result: { won, bounty, points: pts } };
      }
      case "p2p_trade_post": {
        const itemId = String(payload?.itemId || "");
        const itemLabel = String(payload?.itemLabel || itemId).slice(0, 48);
        const qty = Math.max(1, Math.min(999, Math.floor(Number(payload?.qty) || 1)));
        const takeItem = () => {
          if (itemId === "gold_ore" && Number(p.mining?.stash?.gold_ore || 0) >= qty) { p.mining!.stash.gold_ore -= qty; return true; }
          if (itemId === "raw_herbs" && Number(p.farm?.stash?.raw_herbs || 0) >= qty) { p.farm!.stash.raw_herbs -= qty; return true; }
          if (itemId === "synth_pack" && Number(p.methlab?.stash?.synth_pack || 0) >= qty) { p.methlab!.stash.synth_pack -= qty; return true; }
          if (p.inv && Number((p.inv as any)[itemId] || 0) >= qty) { (p.inv as any)[itemId] -= qty; return true; }
          return false;
        };
        if (!takeItem()) throw new Error(`Not enough ${itemLabel} in inventory/stash`);
        p.log.unshift({ t: now, msg: `Listed ${qty}x ${itemLabel} on the Black-Market P2P Exchange.`, kind: "info" });
        return { ok: true, result: { itemId, qty } };
      }
      case "p2p_trade_buy": {
        const itemId = String(payload?.itemId || "");
        const itemLabel = String(payload?.itemLabel || itemId).slice(0, 48);
        const qty = Math.max(1, Math.min(999, Math.floor(Number(payload?.qty) || 1)));
        const price = Math.max(500, Math.min(25_000_000, Math.floor(Number(payload?.price) || 500)));
        const currency = payload?.currency === "clean" ? "clean" : "dirty";
        const sellerName = String(payload?.sellerName || "Boss").slice(0, 40);
        const bal = BigInt(currency === "clean" ? p.clean || "0" : p.dirty || "0");
        if (bal < BigInt(price)) throw new Error(`Insufficient ${currency} cash`);
        addCash(p, currency, -BigInt(price));
        if (typeof payload?.tradeId === "string" && payload.tradeId) {
          const sa: string[] = Array.isArray((p as any).server_applied) ? (p as any).server_applied : [];
          sa.push(payload.tradeId.slice(0, 80));
          (p as any).server_applied = sa.slice(-100);
        }
        recordCash(p, now, -price, currency, "Market", `P2P bought ${qty}x ${itemLabel} from ${sellerName}`);
        if (itemId === "gold_ore" && p.mining?.stash) p.mining.stash.gold_ore = (p.mining.stash.gold_ore || 0) + qty;
        else if (itemId === "raw_herbs" && p.farm?.stash) p.farm.stash.raw_herbs = (p.farm.stash.raw_herbs || 0) + qty;
        else if (itemId === "synth_pack" && p.methlab?.stash) p.methlab.stash.synth_pack = (p.methlab.stash.synth_pack || 0) + qty;
        else { p.inv = p.inv || ({} as any); (p.inv as any)[itemId] = Number((p.inv as any)[itemId] || 0) + qty; }
        p.log.unshift({ t: now, msg: `P2P Exchange: Bought ${qty}x ${itemLabel} from ${sellerName} for GH₵${price.toLocaleString()} ${currency}.`, kind: "good" });
        return { ok: true, result: { itemId, qty, price, currency } };
      }
      case "p2p_trade_cancel": {
        const itemId = String(payload?.itemId || "");
        const itemLabel = String(payload?.itemLabel || itemId).slice(0, 48);
        const qty = Math.max(1, Math.min(999, Math.floor(Number(payload?.qty) || 1)));
        if (itemId === "gold_ore" && p.mining?.stash) p.mining.stash.gold_ore = (p.mining.stash.gold_ore || 0) + qty;
        else if (itemId === "raw_herbs" && p.farm?.stash) p.farm.stash.raw_herbs = (p.farm.stash.raw_herbs || 0) + qty;
        else if (itemId === "synth_pack" && p.methlab?.stash) p.methlab.stash.synth_pack = (p.methlab.stash.synth_pack || 0) + qty;
        else { p.inv = p.inv || ({} as any); (p.inv as any)[itemId] = Number((p.inv as any)[itemId] || 0) + qty; }
        p.log.unshift({ t: now, msg: `P2P Listing cancelled: ${qty}x ${itemLabel} returned to stash.`, kind: "info" });
        return { ok: true, result: { itemId, qty } };
      }
      case "p2p_trade_claim": {
        const dirty = Math.max(0, Math.min(500_000_000, Math.floor(Number(payload?.dirty) || 0)));
        const clean = Math.max(0, Math.min(500_000_000, Math.floor(Number(payload?.clean) || 0)));
        if (dirty > 0) {
          addCash(p, "dirty", BigInt(dirty));
          recordCash(p, now, dirty, "dirty", "Market", "P2P Exchange sales payout");
        }
        if (clean > 0) {
          addCash(p, "clean", BigInt(clean));
          recordCash(p, now, clean, "clean", "Market", "P2P Exchange sales payout");
        }
        p.log.unshift({ t: now, msg: `Claimed P2P Exchange proceeds (+GH₵${dirty.toLocaleString()} dirty, +GH₵${clean.toLocaleString()} clean).`, kind: "good" });
        return { ok: true, result: { dirty, clean } };
      }
      case "claim_world_encounter": {
        const kind = String(payload?.kind || "supply_drop");
        const label = String(payload?.label || "Street Encounter").slice(0, 60);
        if (!p.world_encounter_cd) p.world_encounter_cd = {};
        const cdUntil = Number(p.world_encounter_cd[kind] || 0);
        if (cdUntil > now) {
          throw new Error(`Intel cooling down (${Math.ceil(cdUntil - now)}s left)`);
        }
        const legacy = getPrestigeLegacyBonuses(p);
        const lootMult = 1 + legacy.encounterLootPct;
        const lvlScale = 1 + Math.max(0, (p.level || 1) - 1) * 0.14;
        let dirtyReward = 0;
        let cleanReward = 0;
        let heatDelta = 0;
        let dropItemId = "intel_drive";
        let dropLabel = "Encrypted Intel Drive";
        let dropQty = 1;
        let cdSec = 55;
        if (kind === "armored_convoy") {
          dirtyReward = Math.floor((6500 + (p.level || 1) * 1400) * lvlScale * lootMult);
          heatDelta = 6;
          dropItemId = "gold_ore";
          dropLabel = "Obuasi Gold Ore";
          dropQty = 2;
          cdSec = 85;
        } else if (kind === "smuggler_boat") {
          cleanReward = Math.floor((4800 + (p.level || 1) * 1100) * lvlScale * lootMult);
          dirtyReward = Math.floor((2600 + (p.level || 1) * 600) * lvlScale * lootMult);
          heatDelta = 4;
          dropItemId = "synth_pack";
          dropLabel = "Blue Lab Pack";
          dropQty = 2;
          cdSec = 75;
        } else if (kind === "rival_convoy") {
          dirtyReward = Math.floor((5200 + (p.level || 1) * 1200) * lvlScale * lootMult);
          heatDelta = 5;
          dropItemId = "ammo_crate";
          dropLabel = "Tactical Ammo Crate";
          dropQty = 1;
          cdSec = 70;
        } else {
          dirtyReward = Math.floor((3400 + (p.level || 1) * 850) * lvlScale * lootMult);
          heatDelta = 2;
          dropItemId = "medkit";
          dropLabel = "Trauma Medkit";
          dropQty = 1;
          cdSec = 50;
        }
        p.world_encounter_cd[kind] = now + cdSec;
        if (dirtyReward > 0) {
          addCash(p, "dirty", BigInt(dirtyReward));
          addStoryDirtyEarned(p, dirtyReward);
          recordCash(p, now, dirtyReward, "dirty", "Streets", `Intercepted ${label}`);
          p.lifetime = (BigInt(p.lifetime) + BigInt(dirtyReward)).toString();
        }
        if (cleanReward > 0) {
          addCash(p, "clean", BigInt(cleanReward));
          recordCash(p, now, cleanReward, "clean", "Streets", `Smuggler cargo from ${label}`);
        }
        if (dropItemId === "gold_ore" && p.mining?.stash) p.mining.stash.gold_ore = (p.mining.stash.gold_ore || 0) + dropQty;
        else if (dropItemId === "synth_pack" && p.methlab?.stash) p.methlab.stash.synth_pack = (p.methlab.stash.synth_pack || 0) + dropQty;
        else { p.inv = p.inv || ({} as any); (p.inv as any)[dropItemId] = Number((p.inv as any)[dropItemId] || 0) + dropQty; }
        p.heat = Math.min(99, round2((p.heat || 0) + heatDelta));
        gainXp(25);
        p.log.unshift({
          t: now,
          msg: `Intercepted ${label}! Seized ${dirtyReward > 0 ? `GH₵${dirtyReward.toLocaleString()} dirty ` : ""}${cleanReward > 0 ? `GH₵${cleanReward.toLocaleString()} clean ` : ""}+ ${dropQty}x ${dropLabel}.`,
          kind: "good",
        });
        return {
          ok: true,
          result: { kind, label, dirty: dirtyReward, clean: cleanReward, dropItemId, dropLabel, dropQty, heat: heatDelta, cooldownSec: cdSec },
        };
      }
      case "launch_counter_raid": {
        const rivalId = String(payload?.rival || "");
        const rival = RIVAL_MAP[rivalId];
        if (!rival) throw new Error("Unknown rival syndicate");
        const grudge = Number(p.grudges?.[rivalId] || 0);
        const windowUntil = Number(p.counter_raid_windows?.[rivalId] || 0);
        if (grudge < 45 && windowUntil <= now) {
          throw new Error(`${rival.name} must have 45+ Grudge or an active Counter-Raid opening`);
        }
        const myPow = Math.max(15, calcPower(p, now));
        const rivalPow = Math.max(20, getRivalPower(rival, p, now));
        const winChance = Math.max(28, Math.min(90, Math.round(52 + ((myPow - rivalPow) / Math.max(25, rivalPow)) * 42)));
        const won = payload?.force_win === true ? true : testForce(p, Math.random() * 100 <= winChance);
        if (!p.counter_raid_windows) p.counter_raid_windows = {};
        p.counter_raid_windows[rivalId] = 0;
        const legacyWarMult = 1 + getPrestigeLegacyBonuses(p).warLootPct;
        if (won) {
          const loot = Math.floor((rivalPow * 42 + (p.level || 1) * 1800) * 2.2 * legacyWarMult);
          addCash(p, "dirty", BigInt(loot));
          addStoryDirtyEarned(p, loot);
          recordCash(p, now, loot, "dirty", "Fights & rivals", `Counter-raid compound strike on ${rival.name}`);
          p.lifetime = (BigInt(p.lifetime) + BigInt(loot)).toString();
          p.grudges[rivalId] = Math.max(0, grudge - 35);
          if (!p.rival_truces) p.rival_truces = {};
          p.rival_truces[rivalId] = Math.max(Number(p.rival_truces[rivalId] || 0), now + 18 * 3600);
          p.inv = p.inv || ({} as any);
          (p.inv as any).armor_plate = Number((p.inv as any).armor_plate || 0) + 1;
          (p.inv as any).intel_drive = Number((p.inv as any).intel_drive || 0) + 1;
          if (p.season) p.season.points = (p.season.points || 0) + 95;
          gainXp(70);
          p.log.unshift({
            t: now,
            msg: `Counter-Raid Blitz crushed ${rival.name}! Seized GH₵${loot.toLocaleString()} dirty, 1x Armor Plate, 1x Intel Drive, -35 Grudge & 18h forced truce.`,
            kind: "good",
          });
          return { ok: true, result: { won: true, rival: rivalId, loot, grudge: p.grudges[rivalId], truceHours: 18 } };
        } else {
          p.heat = Math.min(99, round2((p.heat || 0) + 10));
          p.grudges[rivalId] = Math.min(100, grudge + 12);
          p.log.unshift({
            t: now,
            msg: `Counter-Raid on ${rival.name} was ambushed! +10 Heat and +12 Grudge.`,
            kind: "bad",
          });
          return { ok: true, result: { won: false, rival: rivalId, loot: 0, grudge: p.grudges[rivalId] } };
        }
      }
      case "apply_incoming_pvp_raid": {
        const raidId = String(payload?.id || "");
        if (!Array.isArray((p as any).seen_pvp_raids)) (p as any).seen_pvp_raids = [];
        if (raidId && (p as any).seen_pvp_raids.includes(raidId)) {return { ok: true, result: { alreadySeen: true } };}
        if (raidId) {(p as any).seen_pvp_raids.push(raidId); if ((p as any).seen_pvp_raids.length > 50) {(p as any).seen_pvp_raids = (p as any).seen_pvp_raids.slice(-50);}}
        const attackerName = String(payload?.attackerName || "Rival Boss");
        const curDirty = BigInt(p.dirty || "0");
        const rawLoot = BigInt(Math.max(0, Math.floor(Number(payload?.loot) || 0)));
        const alreadyDeductedInSave = Boolean(payload?.alreadyDeductedInSave);
        const deducted = alreadyDeductedInSave ? rawLoot : (rawLoot > curDirty ? curDirty : rawLoot);
        if (!alreadyDeductedInSave && deducted > 0n) {addCash(p, "dirty", -deducted);}
        const deductedNum = Number(deducted);
        const vaultProtNum = Number(payload?.vaultProtected ?? Math.max(0, Number(curDirty - deducted)));
        if (deductedNum > 0 && !p.cash_statement?.some((l: any) => l.description?.includes(raidId) || (l.category === "Raids" && l.amount === -deductedNum && Math.abs(l.t - now) < 60))) {
          recordCash(p, now, -deductedNum, "dirty", "Raids", `Raided by ${attackerName} (-GH₵${deductedNum.toLocaleString()} dirty cash)`);
        }
        const shieldUntilSec = Math.floor(Number(payload?.timestamp || Date.now()) / 1000) + 2 * 3600;
        if ((p.shield_until || 0) < shieldUntilSec) {p.shield_until = shieldUntilSec;}
        const logMsg =
          deductedNum > 0
            ? `Compound Raided by ${attackerName}! -GH₵${deductedNum.toLocaleString()} dirty cash deducted (Vault protected GH₵${vaultProtNum.toLocaleString()}). 2h Shield active.`
            : `Compound Raided by ${attackerName}! Your Vault protected all GH₵${vaultProtNum.toLocaleString()} dirty cash (GH₵0 deducted).`;
        if (!p.log?.some((entry: any) => entry?.msg === logMsg)) {p.log.unshift({t: now, msg: logMsg, kind: "bad",});}
        p.last_raid_alert = {
          id: raidId || `raid_${Math.floor(now * 1000)}`,
          attackerName,
          loot: deductedNum,
          vaultProtected: vaultProtNum,
          attackPower: payload?.attackPower || payload?.attack,
          defensePower: payload?.defensePower || payload?.defence,
          timestamp: Number(payload?.timestamp || now * 1000),
          won: false,
          seen: false,
          kind: "pvp",
        };
        return { ok: true, result: { deducted: deductedNum, vaultProtected: vaultProtNum, raidAlert: p.last_raid_alert } };
      }
      case "acknowledge_raid_alert": {if (p.last_raid_alert) {p.last_raid_alert.seen = true;} return { ok: true };}
      case "lux_seen": {
        if (!Array.isArray((p as any).lux_seen)) (p as any).lux_seen = [];
        LUXURY_CATALOG.forEach((it) => {if (!(p as any).lux_seen.includes(it.id)) (p as any).lux_seen.push(it.id);});
        return { ok: true };
      }
      case "vault_deposit_verify": {
        const cap = vaultCap(p);
        const protectedAmt = Math.min(Math.max(0, Number(p.dirty || 0)), cap);
        (p as any).vault_balance = protectedAmt;
        (p as any).vault_cash = protectedAmt;
        (p as any).vault_actions_count = Number((p as any).vault_actions_count || 0) + 1;
        (p as any).fortifications_count = Number((p as any).fortifications_count || 0) + 1;
        p.log.unshift({t: now, msg: `Secured & verified GH₵${protectedAmt.toLocaleString()} inside Compound Vault.`, kind: "good",});
        return { ok: true, result: { vault_balance: protectedAmt, cap } };
      }
      case "mark_statement_viewed": {
        (p as any).statement_viewed = true;
        (p as any).statement_viewed_count = Number((p as any).statement_viewed_count || 0) + 1;
        return { ok: true, result: { statement_viewed_count: (p as any).statement_viewed_count } };
      }
      case "tap": {
        const count = Math.max(1, Math.min(25, Math.floor(Number(payload.count) || 1)));
        const maxTapReward = Math.max(25000, Number(p.level || 1) * 5000);
        const explicitAmount = payload.amount !== undefined && Number.isFinite(Number(payload.amount)) ? Math.min(maxTapReward, Math.max(0, Math.round(Number(payload.amount)))) : null;
        const earned = explicitAmount !== null ? explicitAmount : 1;
        if (earned > 0) {
          addCash(p, "dirty", BigInt(earned));
          recordCash(p, now, earned, "dirty", "Street Hustles", "Street hustle taps");
          p.lifetime = (BigInt(p.lifetime) + BigInt(earned)).toString();
          (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + earned;
          addStoryDirtyEarned(p, earned);
        }
        (p as any).total_taps = Number((p as any).total_taps || 0) + count;
        (p as any).hustle_taps_count = Number((p as any).hustle_taps_count || 0) + count;
        let heatDelta = Number(payload.heatDelta || 0);
        if (heatDelta > 0) {
          p.heat = Math.min(100, Number(p.heat || 0) + heatDelta);
          p.log.unshift({ t: now, msg: `Redline Bust / Heat Overload (+${heatDelta} Heat).`, kind: "bad" });
          if (p.heat >= 100) triggerArrest(p, now);
        } else if (heatDelta < 0) {p.heat = Math.max(0, Number(p.heat || 0) + heatDelta); p.log.unshift({ t: now, msg: `Diverted Obuasi patrol away from your plots (${heatDelta} Heat).`, kind: "good" });} else if (Math.random() < 0.01) {
          heatDelta = 2;
          p.heat = Math.min(100, Number(p.heat || 0) + heatDelta);
          p.log.unshift({ t: now, msg: "Hustle tap drew street attention (+2 Heat).", kind: "bad" });
          if (p.heat >= 100) triggerArrest(p, now);
        }
        gainXp(count / 8);
        progress("tap", count);
        return { ok: true, result: { earned: earned.toString(), count, heatDelta } };
      }
      case "car_chase_reward": {
        const score = Math.min(100_000, Math.max(0, Math.round(Number(payload?.score || 0))));
        const cashEarned = Math.min(500_000, Math.max(0, Math.round(Number(payload?.cash || Math.round(score * 15)))));
        const respectEarned = Math.max(0, Math.round(score / 50));
        const stars = Math.max(1, Math.min(5, Math.round(Number(payload?.heatLevel || 1))));
        const elapsedSec = Math.min(3600, Math.max(0, Math.round(Number(payload?.elapsed ?? payload?.elapsedSec ?? 0))));
        const heatDelta = payload?.heatDelta !== undefined && Number.isFinite(Number(payload.heatDelta))
          ? Math.max(0, Math.min(25, round2(Number(payload.heatDelta))))
          : chaseFinishHeat(stars);
        const crewId = payload?.crewId ? String(payload.crewId) : null;
        const crewXpRaw = Math.max(0, Math.round(Number(payload?.crewXp || 0)));
        if (score > 0) {p.minigames_score = Number(p.minigames_score || 0) + score;}
        (p as any).car_chase_runs = Number((p as any).car_chase_runs || 0) + 1;
        if (elapsedSec > 0) {
          (p as any).car_chase_last_sec = elapsedSec;
          (p as any).car_chase_best_sec = Math.max(Number((p as any).car_chase_best_sec || 0), elapsedSec);
        }
        if (cashEarned > 0) {
          addCash(p, "dirty", BigInt(cashEarned));
          recordCash(p, now, cashEarned, "dirty", "Car Chase", `Car Chase Escape: Score ${score}`);
          p.lifetime = (BigInt(p.lifetime) + BigInt(cashEarned)).toString();
          (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + cashEarned;
          addStoryDirtyEarned(p, cashEarned);
        }
        if (respectEarned > 0) {if (!p.prestige || typeof p.prestige !== "object") {p.prestige = { count: 0, respect: 0 };} p.prestige.respect = Number(p.prestige.respect || 0) + respectEarned;}
        const crewXpResult = crewId && crewXpRaw > 0 ? awardCrewCarChaseXp(p, crewId, crewXpRaw) : null;
        p.heat = Math.min(100, round2(Number(p.heat || 0) + heatDelta));
        p.heat_ts = now;
        gainXp(Math.max(10, Math.round(score / 10)));
        const crewNote = crewXpResult ? ` · ${crewXpResult.crewName} +${crewXpResult.xpGained} XP${crewXpResult.leveledUp ? ` (LV ${crewXpResult.newLvl})` : ""}` : "";
        p.log.unshift({ t: now, msg: `Car Chase Escaped (${stars}★${elapsedSec > 0 ? ` · ${elapsedSec}s` : ""})! Scored ${score} pts, earned GH₵${cashEarned.toLocaleString()} dirty cash (+${heatDelta} Heat)${crewNote}.`, kind: "good" });
        if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
        return { ok: true, result: { score, cashEarned, respectEarned, heatDelta, heatLevel: stars, elapsedSec, crewXpResult } };
      }
      case "buy_chase_vehicle": {
        const vehicleId = String(payload?.vehicleId || "").trim();
        const name = String(payload?.name || vehicleId || "Getaway Ride").trim();
        const cost = Math.max(0, Math.round(Number(payload?.cost || 0)));
        if (!vehicleId) throw new Error("Invalid vehicle selection");
        const owned = Array.isArray((p as any).chase_vehicles) ? [...(p as any).chase_vehicles] : ["getaway_coupe"];
        if (owned.includes(vehicleId)) {
          return { ok: true, result: { vehicleId, alreadyOwned: true, chase_vehicles: owned } };
        }
        if (cost > 0) {
          if (BigInt(p.clean || "0") < BigInt(cost)) {
            throw new Error(`Need GH₵${cost.toLocaleString()} Clean Cash to unlock ${name}.`);
          }
          addCash(p, "clean", -BigInt(cost));
          recordCash(p, now, -cost, "clean", "Garage", `Unlocked getaway ride: ${name}`);
        }
        owned.push(vehicleId);
        (p as any).chase_vehicles = Array.from(new Set(owned));
        p.log.unshift({ t: now, msg: `Unlocked getaway vehicle ${name} (-GH₵${cost.toLocaleString()} clean).`, kind: "good" });
        return { ok: true, result: { vehicleId, cost, chase_vehicles: (p as any).chase_vehicles } };
      }
      case "story_fight_reward": {
        const chapterId = String(payload?.chapterId || "").trim() || `ch_${Number(payload?.chapterNumber || 1)}`;
        const chapterNumber = Math.max(1, Math.min(34, Number(payload?.chapterNumber || 1)));
        const enemyName = String(payload?.enemyName || `Turf ${chapterNumber} Challenger`);
        const won = Boolean(payload?.won !== undefined ? payload.won : true);
        const isDraw = Boolean(payload?.isDraw);
        const cashEarned = won ? Math.min(250_000, Math.max(500, Math.round(Number(payload?.rewardCash || (1200 * Math.pow(1.14, chapterNumber - 1)))))) : 0;
        const respectEarned = won ? Math.max(4, Math.round(8 + chapterNumber * 1.5)) : 0;
        if (won) {
          if (!(p as any).story_fights_won || typeof (p as any).story_fights_won !== "object") {(p as any).story_fights_won = {};}
          const alreadyWonChapter = Boolean((p as any).story_fights_won[chapterId]);
          (p as any).story_fights_won[chapterId] = true;
          if (alreadyWonChapter) {
            (p as any).fights_won_count = Number((p as any).fights_won_count || 0) + 1;
          }
          if (cashEarned > 0) {
            addCash(p, "dirty", BigInt(cashEarned));
            recordCash(p, now, cashEarned, "dirty", "Story Fight", `Defeated ${enemyName} (Turf ${chapterNumber})`);
            p.lifetime = (BigInt(p.lifetime) + BigInt(cashEarned)).toString();
            (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + cashEarned;
            addStoryDirtyEarned(p, cashEarned);
          }
          if (!p.prestige || typeof p.prestige !== "object") {p.prestige = { count: 0, respect: 0 };}
          p.prestige.respect = Number(p.prestige.respect || 0) + respectEarned;
          gainXp(Math.max(20, Math.round(24 + chapterNumber * 4)));
          const heatGain = Math.min(6, 2 + Math.floor(chapterNumber / 10));
          p.heat = Math.min(100, round2(Number(p.heat || 0) + heatGain));
          p.heat_ts = now;
          p.log.unshift({ t: now, msg: `Story Fight Won vs ${enemyName}! Earned GH₵${cashEarned.toLocaleString()} dirty cash & +${respectEarned} respect.`, kind: "good" });
          if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
          return { ok: true, result: { won: true, isDraw: false, chapterId, chapterNumber, enemyName, cashEarned, dirty: cashEarned, respectEarned } };
        }
        p.log.unshift({ t: now, msg: isDraw ? `Story Fight vs ${enemyName} ended in a draw.` : `Story Fight lost vs ${enemyName}.`, kind: isDraw ? "info" : "bad" });
        return { ok: true, result: { won: false, isDraw, chapterId, chapterNumber, enemyName, cashEarned: 0, dirty: 0, respectEarned: 0 } };
      }
      case "collect": {
        let total = 0;
        let heatWeighted = 0;
        const today = dayKey(now);
        if (!p.hustle_daily) p.hustle_daily = {};
        const hid = payload.hid || "all";
        const targetPlot = payload.plot !== undefined ? Number(payload.plot) : undefined;
        const collectedHustleIds = new Set<string>();
        const lockedPlotId = topLockedPlotId(p);
        (p.player_plots || []).forEach((pl) => {
          if (!pl.isUnlocked || !pl.hustleID) return;
          if (lockedPlotId === pl.plotID) return;
          collectedHustleIds.add(pl.hustleID);
          if (targetPlot !== undefined && pl.plotID !== targetPlot) return;
          if (targetPlot === undefined && hid !== "all" && pl.hustleID !== hid) return;
          const mgrs = hustleManagers(p, pl.hustleID, pl.plotID);
          if (targetPlot === undefined && mgrs.length > 0) {return;}
          const amt = accruedPlot(p, pl.plotID, now);
          if (amt > 0) {
            total += amt;
            const traitHeatM = frontTraitHeatMult(p, pl.hustleID, mgrs);
            heatWeighted += amt * traitHeatM;
            const plotDkKey = `plot_${pl.plotID}`;
            const currentToday = p.hustle_daily![plotDkKey]?.day === today ? p.hustle_daily![plotDkKey].amount : 0;
            p.hustle_daily![plotDkKey] = { day: today, amount: currentToday + amt };
            if (p.worldSim?.districts) {
              const distId = resolvePlotDistrict(pl.plotID);
              const dNode = p.worldSim.districts[distId];
              if (dNode) {
                const heroHeatRed = syndicateHeroPerkBonuses(p, now).heatReducePct;
                const eraHeat = getEraModifiers(p.worldSim.era?.eraId).heatGainMult;
                const sinkMult = now < (dNode.heatSinkUntil || 0) ? 0.35 : 1;
                const distBump = Math.min(8, Math.max(1.5, amt / 2000)) * traitHeatM * (1 - heroHeatRed) * eraHeat * sinkMult;
                dNode.heat = Math.min(100, Math.round((dNode.heat + distBump) * 100) / 100);
                if (dNode.heat >= LOCKDOWN_TRIGGER_HEAT) dNode.isLockdown = true;
              }
            }
          }
          const hs = p.hustles?.[pl.hustleID];
          if (hs) {
            (p.player_plots || []).forEach((otherPl) => {if (otherPl && otherPl.plotID !== pl.plotID && otherPl.isUnlocked && otherPl.hustleID === pl.hustleID && !otherPl.ts) {otherPl.ts = hs.ts || now;}});
            hs.ts = now;
            (hs as any).bank = 0;
          }
          pl.bank = 0;
          pl.ts = now;
        });
        if (targetPlot === undefined) {
          const collectLegacyHustle = (k: string) => {
            if (collectedHustleIds.has(k)) return;
            const amt = accrued(p, k, now);
            if (amt > 0) {
              total += amt;
              heatWeighted += amt * frontTraitHeatMult(p, k);
              const currentToday = p.hustle_daily![k]?.day === today ? p.hustle_daily![k].amount : 0;
              p.hustle_daily![k] = { day: today, amount: currentToday + amt };
            }
            if (p.hustles[k]) {p.hustles[k].ts = now; (p.hustles[k] as any).bank = 0;}
          };
          if (hid === "all") {Object.keys(p.hustles || {}).forEach(collectLegacyHustle);} else if (p.hustles[hid]) {collectLegacyHustle(hid);}
        }
        if (total > 0) {
          addCash(p, "dirty", BigInt(total));
          p.lifetime = (BigInt(p.lifetime) + BigInt(total)).toString();
          (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + total;
          addStoryDirtyEarned(p, total);
          (p as any).idle_collections = Number((p as any).idle_collections || 0) + 1;
          progress("collect", total);
          p.heat = Math.min(100, p.heat + heatGain(p, Math.min(4, total / 150) * (heatWeighted / total)));
          recordCash(p, now, total, "dirty", "Street Hustles", `Collected street hustle revenue (${today})`);
          p.log.unshift({t: now, msg: `Collected GH₵${total.toLocaleString()} dirty cash from side hustle${targetPlot !== undefined ? ` (Plot ${targetPlot + 1})` : ""}.`, kind: "good",});
        }
        return { ok: true, result: { collected: total.toString() } };
      }
      case "buy_land_hustle":
      case "buy_hustle": {
        const hid = payload.hid;
        const h = HUSTLE_MAP[hid];
        if (!h) throw new Error("Hustle not found");
        if (!isUnlocked(p, h.gate)) throw new Error(`${h.name} is locked: ${GATED_CONTENT[h.gate!]?.label}`);
        const cost = hustleCost(h, 0, now);
        const hPlots = ensurePlots(p);
        if (!(p as any).first_business_claimed) throw new Error("Claim your free first business first");
        const target = payload.plot !== undefined && payload.plot !== null ? hPlots.find((x) => x.plotID === Number(payload.plot)) : hPlots.find((x) => x.isUnlocked && !x.hustleID && !x.frontID && !x.building);
        if (!target) throw new Error("No empty land: buy land first");
        if (!target.isUnlocked) throw new Error("Buy this land first");
        if (target.building) throw new Error(`Land plot ${target.plotID + 1} is already under construction`);
        if (target.hustleID === hid) throw new Error(`${h.name} is already running on Land plot ${target.plotID + 1}`);
        if (target.frontID && (p.batches || []).some((b) => b.front === target.frontID)) {throw new Error(`Wait for the active laundering batch on ${FRONT_MAP[target.frontID]?.name || "this front"} to finish first.`);}
        const ownedElsewhere = hPlots.some((pl) => pl.isUnlocked && (pl.hustleID === hid || pl.building?.hid === hid) && pl.plotID !== Number(target.plotID));
        if (ownedElsewhere) {throw new Error(`You already own ${h.name} on another land plot. Only one of each side business can be purchased.`);}
        if (BigInt(p.clean || "0") < BigInt(cost)) {throw new Error(`Needs GH₵${cost.toLocaleString()} clean cash to build ${h.name}`);}
        const requiredCrew = h.build_crew || 1;
        const freeNow = p.crew.filter((c) => !c.assign && !c.merc && !crewOut(c));
        const freedFromTarget = p.crew.filter((c) => {
          if (c.merc || crewOut(c)) return false;
          if (target.hustleID && c.assign === `hustle:plot_${target.plotID}`) return true;
          if (target.frontID && c.assign === `front:${target.frontID}`) return true;
          return false;
        });
        if (freeNow.length + freedFromTarget.length < requiredCrew) {throw new Error(`Requires ${requiredCrew} free crew to build ${h.name} (${freeNow.length} ready)`);}
        if (target.frontID) {
          const prevFid = target.frontID;
          const prevMgrId = p.front_assign?.[prevFid];
          if (prevMgrId) {
            const mgr = p.crew.find((x) => x.id === prevMgrId);
            if (mgr && mgr.assign === `front:${prevFid}`) mgr.assign = null;
            delete p.front_assign[prevFid];
          }
          target.frontID = null;
          const otherFrontPlots = hPlots.filter((x) => x.plotID !== target.plotID && x.isUnlocked && (x.frontID === prevFid || x.building?.fid === prevFid));
          if (otherFrontPlots.length === 0) {if (p.fronts) delete p.fronts[prevFid]; if (p.front_condition) delete p.front_condition[prevFid];}
        }
        if (target.hustleID) {
          const prevHid = target.hustleID;
          const prevAmt = accruedPlot(p, target.plotID, now);
          if (prevAmt > 0) {
            addCash(p, "dirty", BigInt(prevAmt));
            p.lifetime = (BigInt(p.lifetime) + BigInt(prevAmt)).toString();
            (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + prevAmt;
            addStoryDirtyEarned(p, prevAmt);
            progress("collect", prevAmt);
            recordCash(p, now, prevAmt, "dirty", "Street Hustles", `Final revenue from replacing ${HUSTLE_MAP[prevHid]?.name || prevHid}`);
          }
          p.crew.forEach((c) => {if (c.assign === `hustle:plot_${target.plotID}`) c.assign = null;});
          if (p.plot_hustle_managers) delete p.plot_hustle_managers[target.plotID];
          target.hustleID = null;
          const otherPlots = hPlots.filter((x) => x.plotID !== target.plotID && x.isUnlocked && (x.hustleID === prevHid || x.building?.hid === prevHid));
          if (otherPlots.length === 0) {
            (p.hustle_managers?.[prevHid] || []).forEach((cid) => {const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `hustle:${prevHid}`) c.assign = null;});
            if (p.hustle_managers) delete p.hustle_managers[prevHid];
            if (p.hustle_assign) delete p.hustle_assign[prevHid];
            if (p.hustles && p.hustles[prevHid]) delete p.hustles[prevHid];
          }
        }
        const availableCrew = p.crew.filter((c) => !c.assign && !c.merc && !crewOut(c));
        if (availableCrew.length < requiredCrew) {throw new Error(`Requires ${requiredCrew} free crew to build ${h.name} (${availableCrew.length} ready)`);}
        let builders: CrewMember[] = [];
        if (Array.isArray(payload.crew_ids) && payload.crew_ids.length > 0) {builders = availableCrew.filter((c) => payload.crew_ids.includes(c.id));}
        if (builders.length < requiredCrew) {builders = availableCrew.slice(0, requiredCrew);}
        addCash(p, "clean", -BigInt(cost));
        recordCash(p, now, -cost, "clean", "Street Hustles", `Built ${h.name} on land plot ${target.plotID + 1}`);
        builders.forEach((c) => {c.assign = `build:plot_${target.plotID}`;});
        const duration = h.build_time || 600;
        target.building = {hid, start: now, end: now + duration, crew_ids: builders.map((c) => c.id),};
        target.hustleID = null;
        target.ts = 0;
        target.bank = 0;
        if (!p.hustle_condition) p.hustle_condition = {};
        if (p.hustle_condition[hid] === undefined) p.hustle_condition[hid] = 100;
        gainXp(5);
        p.log.unshift({t: now, msg: `Started construction of ${h.name} on Land plot ${target.plotID + 1} (${requiredCrew} crew, ${duration}s).`, kind: "info",});
        return { ok: true, result: { building: true, hid, cost, plot: target.plotID, duration } };
      }
      case "remove_hustle_plot":
      case "demolish_hustle":
      case "clear_plot": {
        const plotIdx = Number(payload.plot !== undefined ? payload.plot : payload.plot_id);
        const plots = ensurePlots(p);
        const target = plots.find((x) => x.plotID === plotIdx);
        if (!target) throw new Error("Land plot not found");
        if (!target.isUnlocked) throw new Error("This land is not owned");
        if (target.building) {
          const fid = target.building.fid;
          const hid = target.building.hid;
          const bName = fid ? FRONT_MAP[fid]?.name || fid : hid ? HUSTLE_MAP[hid]?.name || hid : "Business";
          (target.building.crew_ids || []).forEach((cid) => {const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `build:plot_${target.plotID}`) c.assign = null;});
          target.building = null;
          target.ts = 0;
          target.bank = 0;
          if (hid && p.hustles && p.hustles[hid] && !plots.some((x) => x.isUnlocked && x.hustleID === hid)) {delete p.hustles[hid];}
          p.log.unshift({t: now, msg: `Cancelled construction of ${bName} on Land plot ${target.plotID + 1}. Builders returned to available crew.`, kind: "info",});
          return { ok: true, result: { plot: plotIdx, cleared: true } };
        }
        if (!target.hustleID && !target.frontID) {throw new Error("No business is currently on this land plot");}
        if (target.frontID) {
          const fid = target.frontID;
          const fName = FRONT_MAP[fid]?.name || fid;
          if ((p.batches || []).some((b) => b.front === fid)) {throw new Error(`Cannot clear ${fName} while a laundering batch is active.`);}
          const prevMgrId = p.front_assign?.[fid];
          if (prevMgrId) {
            const mgr = p.crew.find((x) => x.id === prevMgrId);
            if (mgr && mgr.assign === `front:${fid}`) mgr.assign = null;
            delete p.front_assign[fid];
          }
          target.frontID = null;
          const otherFrontPlots = plots.filter((x) => x.plotID !== target.plotID && x.isUnlocked && (x.frontID === fid || x.building?.fid === fid));
          if (otherFrontPlots.length === 0) {if (p.fronts) delete p.fronts[fid]; if (p.front_condition) delete p.front_condition[fid];}
          p.log.unshift({t: now, msg: `Removed front business ${fName} from Land plot ${target.plotID + 1}. Plot is now empty and ready for a new business.`, kind: "info",});
          return { ok: true, result: { plot: plotIdx, cleared: true, front: fid } };
        }
        const hid = target.hustleID;
        const hName = HUSTLE_MAP[hid]?.name || hid;
        const prevAmt = accruedPlot(p, target.plotID, now);
        if (prevAmt > 0) {
          addCash(p, "dirty", BigInt(prevAmt));
          p.lifetime = (BigInt(p.lifetime) + BigInt(prevAmt)).toString();
          (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + prevAmt;
          addStoryDirtyEarned(p, prevAmt);
          progress("collect", prevAmt);
          recordCash(p, now, prevAmt, "dirty", "Street Hustles", `Final revenue from removing ${hName}`);
        }
        target.hustleID = null;
        target.building = null;
        target.ts = 0;
        target.bank = 0;
        p.crew.forEach((c) => {if (c.assign === `hustle:plot_${plotIdx}` || c.assign === `build:plot_${plotIdx}`) {c.assign = null;}});
        if (p.plot_hustle_managers) delete p.plot_hustle_managers[plotIdx];
        const otherPlots = plots.filter((x) => x.plotID !== target.plotID && x.isUnlocked && x.hustleID === hid);
        if (otherPlots.length === 0) {
          (p.hustle_managers?.[hid] || []).forEach((cid) => {const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `hustle:${hid}`) c.assign = null;});
          if (p.hustle_managers) delete p.hustle_managers[hid];
          if (p.hustle_assign) delete p.hustle_assign[hid];
          if (p.hustles && p.hustles[hid]) delete p.hustles[hid];
          if (p.hustle_condition && p.hustle_condition[hid]) delete p.hustle_condition[hid];
        }
        p.log.unshift({t: now, msg: `Removed ${hName} from Land plot ${target.plotID + 1}. Plot is now empty and ready for a new hustle.`, kind: "info",});
        return { ok: true, result: { plot: plotIdx, cleared: true, hustle: hid } };
      }
      case "complete_hustle_build": {
        const plotIdx = Number(payload.plot);
        const plots = ensurePlots(p);
        const pl = plots.find((x) => x.plotID === plotIdx);
        if (!pl || !pl.building) throw new Error("Plot is not under construction");
        if (now < pl.building.end) throw new Error("Construction is still in progress");
        (pl.building.crew_ids || []).forEach((cid: string) => {const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `build:plot_${pl.plotID}`) c.assign = null;});
        if (pl.building.fid) {
          const fid = pl.building.fid;
          const f = FRONT_MAP[fid];
          pl.building = null;
          p.fronts[fid] = Math.max(1, p.fronts[fid] || 0);
          (p as any).front_income_ts = (p as any).front_income_ts || {};
          (p as any).front_income_ts[fid] = now;
          if (!p.front_condition) p.front_condition = {};
          p.front_condition[fid] = 100;
          plots.forEach((other) => {if (other.plotID !== pl.plotID && other.frontID === fid) other.frontID = null;});
          pl.frontID = fid;
          pl.hustleID = null;
          pl.ts = 0;
          pl.bank = 0;
          pl.condition = 100;
          gainXp(10);
          progress("upgrade", 1);
          p.log.unshift({t: now, msg: `Construction complete! ${f?.name || fid} is operational on Land plot ${pl.plotID + 1}.`, kind: "good",});
          return { ok: true, result: { plot: plotIdx, fid } };
        }
        const hid = pl.building.hid!;
        const h = HUSTLE_MAP[hid];
        pl.hustleID = hid;
        pl.building = null;
        pl.ts = now;
        pl.bank = 0;
        pl.condition = 100;
        p.hustles[hid] = { ts: now, bank: 0 };
        if (!p.hustle_condition) p.hustle_condition = {};
        p.hustle_condition[hid] = 100;
        gainXp(10);
        p.log.unshift({t: now, msg: `Construction complete! ${h?.name || hid} is operational on Land plot ${pl.plotID + 1}.`, kind: "good",});
        return { ok: true, result: { plot: plotIdx, hid } };
      }
      case "rush_hustle_build": {
        const plotIdx = Number(payload.plot);
        const plots = ensurePlots(p);
        const pl = plots.find((x) => x.plotID === plotIdx);
        if (!pl || !pl.building) throw new Error("Plot is not under construction");
        const rushFee = Math.max(1, Math.round(getRushHustleFee()));
        if (BigInt(p.clean) < BigInt(rushFee)) {throw new Error(`Needs GH₵${rushFee.toLocaleString()} clean cash to rush construction`);}
        addCash(p, "clean", -BigInt(rushFee));
        recordCash(p, now, -rushFee, "clean", "Construction", `Rushed build on Land plot ${pl.plotID + 1}`);
        (pl.building.crew_ids || []).forEach((cid: string) => {const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `build:plot_${pl.plotID}`) c.assign = null;});
        if (pl.building.fid) {
          const fid = pl.building.fid;
          const f = FRONT_MAP[fid];
          pl.building = null;
          p.fronts[fid] = Math.max(1, p.fronts[fid] || 0);
          (p as any).front_income_ts = (p as any).front_income_ts || {};
          (p as any).front_income_ts[fid] = now;
          if (!p.front_condition) p.front_condition = {};
          p.front_condition[fid] = 100;
          plots.forEach((other) => {if (other.plotID !== pl.plotID && other.frontID === fid) other.frontID = null;});
          pl.frontID = fid;
          pl.hustleID = null;
          pl.ts = 0;
          pl.bank = 0;
          pl.condition = 100;
          gainXp(10);
          progress("upgrade", 1);
          p.log.unshift({t: now, msg: `Fast-tracked construction! ${f?.name || fid} is now open on Land plot ${pl.plotID + 1}.`, kind: "good",});
          return { ok: true, result: { plot: plotIdx, fid, rushed: true } };
        }
        const hid = pl.building.hid!;
        const h = HUSTLE_MAP[hid];
        pl.hustleID = hid;
        pl.building = null;
        pl.ts = now;
        pl.bank = 0;
        pl.condition = 100;
        p.hustles[hid] = { ts: now, bank: 0 };
        if (!p.hustle_condition) p.hustle_condition = {};
        p.hustle_condition[hid] = 100;
        gainXp(10);
        p.log.unshift({t: now, msg: `Fast-tracked construction! ${h?.name || hid} is now open on Land plot ${pl.plotID + 1}.`, kind: "good",});
        return { ok: true, result: { plot: plotIdx, hid, rushed: true } };
      }
      case "swap_hustle": {
        const plotIdx = Number(payload.plot);
        const hid = payload.hid;
        const h = HUSTLE_MAP[hid];
        if (!h) throw new Error("Hustle not found");
        const plots = ensurePlots(p);
        const plot = plots.find((x) => x.plotID === plotIdx);
        if (!plot) throw new Error("Land not found");
        if (!plot.isUnlocked) throw new Error("Buy this land first");
        if (plot.building) throw new Error(`Land plot ${plotIdx + 1} is already under construction`);
        if (!isUnlocked(p, h.gate)) throw new Error(`${h.name} is locked: ${GATED_CONTENT[h.gate!]?.label}`);
        const oldHid = plot.hustleID;
        if (oldHid === hid) return { ok: true, result: { plot: plotIdx, hid } };
        if (plots.some((pl) => pl.plotID !== plotIdx && pl.isUnlocked && (pl.hustleID === hid || pl.building?.hid === hid))) {throw new Error(`You already own ${h.name} on another land plot.`);}
        if (plot.frontID && (p.batches || []).some((b) => b.front === plot.frontID)) {throw new Error(`Wait for the active laundering batch on ${FRONT_MAP[plot.frontID]?.name || "this front"} to finish first.`);}
        const cost = hustleCost(h, 0, now);
        if (!p.hustles[hid]) {
          if (BigInt(p.clean || "0") < BigInt(cost)) throw new Error(`Needs GH₵${cost.toLocaleString()} clean cash to start ${h.name}`);
          addCash(p, "clean", -BigInt(cost));
          p.hustles[hid] = { ts: now, bank: 0 };
          recordCash(p, now, -cost, "clean", "Street Hustles", `Started ${h.name} on land plot ${plotIdx + 1}`);
        }
        if (plot.frontID) {
          const prevFid = plot.frontID;
          const prevMgr = p.front_assign?.[prevFid];
          if (prevMgr) {
            const mgr = p.crew.find((x) => x.id === prevMgr);
            if (mgr && mgr.assign === `front:${prevFid}`) mgr.assign = null;
            delete p.front_assign[prevFid];
          }
          plot.frontID = null;
          const otherFrontPlots = plots.filter((x) => x.plotID !== plotIdx && x.isUnlocked && (x.frontID === prevFid || x.building?.fid === prevFid));
          if (otherFrontPlots.length === 0) {if (p.fronts) delete p.fronts[prevFid]; if (p.front_condition) delete p.front_condition[prevFid];}
        }
        if (oldHid) {
          const oldAmt = accruedPlot(p, plotIdx, now);
          if (oldAmt > 0) {
            addCash(p, "dirty", BigInt(oldAmt));
            p.lifetime = (BigInt(p.lifetime) + BigInt(oldAmt)).toString();
            (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + oldAmt;
            addStoryDirtyEarned(p, oldAmt);
            progress("collect", oldAmt);
            recordCash(p, now, oldAmt, "dirty", "Street Hustles", `Final revenue from swapping ${HUSTLE_MAP[oldHid]?.name || oldHid}`);
          }
          p.crew.forEach((c) => {if (c.assign === `hustle:plot_${plotIdx}`) c.assign = null;});
          if (p.plot_hustle_managers) delete p.plot_hustle_managers[plotIdx];
          const otherPlots = plots.filter((x) => x.plotID !== plotIdx && x.isUnlocked && (x.hustleID === oldHid || x.building?.hid === oldHid));
          if (otherPlots.length === 0) {
            (p.hustle_managers?.[oldHid] || []).forEach((cid) => { const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `hustle:${oldHid}`) c.assign = null; });
            if (p.hustle_managers) delete p.hustle_managers[oldHid];
            if (p.hustle_assign) delete p.hustle_assign[oldHid];
            if (p.hustles && p.hustles[oldHid]) delete p.hustles[oldHid];
            if (p.hustle_condition && p.hustle_condition[oldHid]) delete p.hustle_condition[oldHid];
          }
        }
        plot.hustleID = hid;
        plot.ts = now;
        plot.bank = 0;
        p.hustles[hid] = { ts: now, bank: 0 };
        if (!p.hustle_condition) p.hustle_condition = {};
        if (p.hustle_condition[hid] === undefined) p.hustle_condition[hid] = 100;
        plot.condition = p.hustle_condition[hid];
        p.log.unshift({t: now, msg: `Swapped Land ${plotIdx + 1} to ${h.name}!`, kind: "good",});
        return { ok: true, result: { plot: plotIdx, from: oldHid, to: hid } };
      }
      case "swap_plot_hustles": {
        const plotA = Number(payload.plotA);
        const plotB = Number(payload.plotB);
        const plots = ensurePlots(p);
        const pA = plots.find((x) => x.plotID === plotA);
        const pB = plots.find((x) => x.plotID === plotB);
        if (!pA || !pB) throw new Error("Invalid plots");
        if (!pA.isUnlocked || !pB.isUnlocked) throw new Error("Both lands must be owned");
        const tempH = pA.hustleID;
        const tempF = pA.frontID || null;
        const tempB = pA.building || null;
        const tempTs = pA.ts || 0;
        const tempBank = pA.bank || 0;
        const tempCond = pA.condition;
        pA.hustleID = pB.hustleID;
        pA.frontID = pB.frontID || null;
        pA.building = pB.building || null;
        pA.ts = pB.ts || 0;
        pA.bank = pB.bank || 0;
        pA.condition = pB.condition;
        pB.hustleID = tempH;
        pB.frontID = tempF;
        pB.building = tempB;
        pB.ts = tempTs;
        pB.bank = tempBank;
        pB.condition = tempCond;
        p.log.unshift({ t: now, msg: `Swapped businesses between Plot ${plotA + 1} and Plot ${plotB + 1}.`, kind: "info" });
        return { ok: true, result: { plotA, plotB } };
      }
      case "update_front_plots": {
        ensurePlots(p);
        p.player_front_plots = [];
        return { ok: true, result: { plots: p.player_plots } };
      }
      case "update_land_plots": {
        if (Array.isArray(payload.plots)) {
          ensurePlots(p);
          p.player_plots = (p.player_plots || []).map((pl, idx) => {
            const incoming = payload.plots.find((up: any) => up.plotID === pl.plotID) || payload.plots[idx];
            if (incoming) {
              return {
                ...pl,
                customName: incoming.customName !== undefined ? (incoming.customName?.trim() || undefined) : pl.customName,
                streetName: incoming.streetName !== undefined ? incoming.streetName : pl.streetName,
              };
            }
            return pl;
          });
        }
        return { ok: true, result: { plots: p.player_plots } };
      }
      case "customize_plot": {
        const { plotIdx, customName } = payload;
        ensurePlots(p);
        if (p.player_plots && p.player_plots[plotIdx]) {p.player_plots[plotIdx].customName = customName?.trim() || undefined;}
        return { ok: true, result: { plotIdx, customName } };
      }
      case "buy_front": {
        const fid = payload.fid;
        const f = FRONT_MAP[fid];
        if (!f) throw new Error("Front not found");
        const plots = ensurePlots(p);
        if (!isUnlocked(p, f.gate)) {throw new Error(`${f.name} is locked: ${GATED_CONTENT[f.gate!]?.label || "Locked"}`);}
        const target = payload.plot !== undefined && payload.plot !== null ? plots.find((x) => x.plotID === Number(payload.plot)) : plots.find((x) => x.isUnlocked && !x.hustleID && !x.frontID && !x.building);
        if (!target) throw new Error("No empty land plot available — unlock a plot first");
        if (!target.isUnlocked) throw new Error("Unlock this land plot first");
        if (target.building) throw new Error(`Land plot ${target.plotID + 1} is currently under construction`);
        if (target.frontID === fid) throw new Error(`${f.name} is already running on Land plot ${target.plotID + 1}`);
        if (target.frontID && target.frontID !== fid && (p.batches || []).some((b) => b.front === target.frontID)) {
          throw new Error(`Wait for the active laundering batch on ${FRONT_MAP[target.frontID]?.name || "current front"} to finish first.`);
        }
        const ownedElsewhere = plots.some((pl) => pl.isUnlocked && (pl.frontID === fid || pl.building?.fid === fid) && pl.plotID !== Number(target.plotID));
        if (ownedElsewhere) {throw new Error(`You already own ${f.name} on another land plot. Only one of each front business can be built.`);}
        const cost = fid === "chopbar" ? 0 : f.cost;
        const isDirtyCost = fid === "chopbar" || f.currency === "dirty";
        const payCur: "dirty" | "clean" = isDirtyCost ? "dirty" : "clean";
        const requiredCrew = frontBuildCrew(f);
        if (BigInt(p[payCur] || "0") < BigInt(cost)) {throw new Error(`Needs ${payCur} cash: GH₵${cost.toLocaleString()} ${payCur} to buy ${f.name}`);}
        const freeNow = p.crew.filter((c) => !c.assign && !c.merc && !crewOut(c));
        const freedFromTarget = p.crew.filter((c) => {
          if (c.merc || crewOut(c)) return false;
          if (target.hustleID && c.assign === `hustle:plot_${target.plotID}`) return true;
          if (target.frontID && target.frontID !== fid && c.assign === `front:${target.frontID}`) return true;
          return false;
        });
        const potentialFreeCount = freeNow.length + freedFromTarget.length;
        if (potentialFreeCount < requiredCrew) {throw new Error(`Requires ${requiredCrew} free crew to build ${f.name} (${freeNow.length} ready)`);}
        if (target.hustleID) {
          const prevHid = target.hustleID;
          const prevAmt = accruedPlot(p, target.plotID, now);
          if (prevAmt > 0) {
            addCash(p, "dirty", BigInt(prevAmt));
            p.lifetime = (BigInt(p.lifetime) + BigInt(prevAmt)).toString();
            (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + prevAmt;
            addStoryDirtyEarned(p, prevAmt);
            progress("collect", prevAmt);
            recordCash(p, now, prevAmt, "dirty", "Street Hustles", `Final revenue from replacing ${HUSTLE_MAP[prevHid]?.name || prevHid}`);
          }
          p.crew.forEach((c) => {if (c.assign === `hustle:plot_${target.plotID}`) c.assign = null;});
          if (p.plot_hustle_managers) delete p.plot_hustle_managers[target.plotID];
          target.hustleID = null;
          const otherPlots = plots.filter((x) => x.plotID !== target.plotID && x.isUnlocked && (x.hustleID === prevHid || x.building?.hid === prevHid));
          if (otherPlots.length === 0) {
            (p.hustle_managers?.[prevHid] || []).forEach((cid) => {const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `hustle:${prevHid}`) c.assign = null;});
            if (p.hustle_managers) delete p.hustle_managers[prevHid];
            if (p.hustle_assign) delete p.hustle_assign[prevHid];
            if (p.hustles && p.hustles[prevHid]) delete p.hustles[prevHid];
            if (p.hustle_condition && p.hustle_condition[prevHid]) delete p.hustle_condition[prevHid];
          }
        }
        if (target.frontID && target.frontID !== fid) {
          const oldFid = target.frontID;
          const oldMgr = p.front_assign?.[oldFid];
          if (oldMgr) {
            const c = p.crew.find((x) => x.id === oldMgr);
            if (c && c.assign === `front:${oldFid}`) c.assign = null;
            delete p.front_assign[oldFid];
          }
          target.frontID = null;
          const otherFrontPlots = plots.filter((x) => x.plotID !== target.plotID && x.isUnlocked && (x.frontID === oldFid || x.building?.fid === oldFid));
          if (otherFrontPlots.length === 0) {if (p.fronts) delete p.fronts[oldFid]; if (p.front_condition) delete p.front_condition[oldFid];}
        }
        const availableCrew = p.crew.filter((c) => !c.assign && !c.merc && !crewOut(c));
        if (availableCrew.length < requiredCrew) {throw new Error(`Requires ${requiredCrew} free crew to build ${f.name} (${availableCrew.length} ready)`);}
        let builders: CrewMember[] = [];
        if (Array.isArray(payload.crew_ids) && payload.crew_ids.length > 0) {builders = availableCrew.filter((c) => payload.crew_ids.includes(c.id));}
        if (builders.length < requiredCrew) {builders = availableCrew.slice(0, requiredCrew);}
        addCash(p, payCur, -BigInt(cost));
        recordCash(p, now, -cost, payCur, "Fronts", `Started building ${f.name} on Plot ${target.plotID + 1}`);
        builders.forEach((c) => {c.assign = `build:plot_${target.plotID}`;});
        const duration = frontBuildTime(f);
        target.building = {fid, kind: "front", start: now, end: now + duration, crew_ids: builders.map((c) => c.id),};
        target.frontID = null;
        target.hustleID = null;
        target.ts = 0;
        target.bank = 0;
        if (!p.front_condition) p.front_condition = {};
        if (p.front_condition[fid] === undefined) p.front_condition[fid] = 100;
        gainXp(5);
        p.log.unshift({t: now, msg: `Started construction of ${f.name} on Land plot ${target.plotID + 1} (${requiredCrew} crew, ${duration}s).`, kind: "info",});
        return { ok: true, result: { building: true, fid, cost, plot: target.plotID, duration } };
      }
      case "launder": {
        const fid = payload.fid;
        const f = FRONT_MAP[fid];
        if (!f) throw new Error("Front not found");
        const lvl = p.fronts[fid] || 0;
        if (lvl < 1) throw new Error("Front not owned yet");
        const plots = ensurePlots(p);
        const placedPlot = plots.find((pl) => pl.isUnlocked && pl.frontID === fid);
        if (!placedPlot) throw new Error(`Deploy ${f.name} onto an unlocked plot first before laundering cash.`);
        { const by = seizedBy(p, "front", fid); if (by) throw new Error(`${f.name} was seized by ${RIVAL_MAP[by]?.name || by}. Take it back first.`); }
        if ((p.batches || []).some((b) => b.front === fid)) {throw new Error(`${f.name} already has a batch washing or ready to collect`);}
        const slotsMax = batchSlots(p);
        const activeWashCount = (p.batches || []).filter((b) => Number(b.end || 0) > now).length;
        if (activeWashCount >= slotsMax) {throw new Error(`Maximum ${slotsMax} front businesses can wash at the same time`);}
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        p.cooldowns.launder_until = 0;
        if ((p.cooldowns.front?.[fid] || 0) > now) {
          const minsTotal = Math.ceil((p.cooldowns.front[fid] - now) / 60);
          const remLabel = minsTotal >= 60 ? `${Math.floor(minsTotal / 60)}h${minsTotal % 60 ? ` ${minsTotal % 60}m` : ""}` : `${minsTotal} min`;
          throw new Error(`${f.name} is resting after its last run (${remLabel} left)`);
        }
        if (conditionTier(frontCond(p, fid)) === "critical") throw new Error(`${f.name} is Critical and shut down. Assign an active crew member so it can repair.`);
        const plotRacketFx = getPlotRacketEffects(plotIndexToRacketPlotId(placedPlot.plotID), (p as any).rivalRackets);
        if (plotRacketFx.launderingBlocked) {
          throw new Error(`${f.name} is cut off by a Stage 3 Rival Siege Node (0% laundering)! Clear the Rival Racket in Area Don HQ first.`);
        }
        const fDistId = frontDistrictId(p, fid);
        const cap = frontCapacity(p, f, lvl);
        const requested = payload.amount !== undefined ? Math.floor(Number(payload.amount)) : Infinity;
        if (!(requested > 0)) throw new Error("Enter an amount to wash");
        const amount = Math.min(cap, parseInt(p.dirty), requested);
        if (amount <= 0) throw new Error("No dirty cedis to wash");
        const feeRate = launderFee(p.heat, p, fid, now);
        let cleanEarned = Math.floor(amount * (1 - feeRate));
        const mgr = p.front_assign?.[fid] ? p.crew.find((c) => c.id === p.front_assign[fid]) : null;
        const activeMgr = mgr && !crewOut(mgr, now) ? mgr : null;
        if (activeMgr) {
          if (activeMgr.front_trait === "bookkeeper") cleanEarned = Math.floor(cleanEarned * 1.15);
          if (activeMgr.front_trait === "chop_master" && FOOD_FRONT_IDS.has(fid)) cleanEarned = Math.floor(cleanEarned * 1.25);
          if (activeMgr.front_trait === "smooth_talker") cleanEarned = Math.floor(cleanEarned * 1.10);
        }
        if (p.worldSim) {const distMod = getDistrictYieldModifier(p.worldSim, fDistId); if (distMod.skimMult < 1) {cleanEarned = Math.max(1, Math.floor(cleanEarned * distMod.skimMult));}}
        if (plotRacketFx.yieldMult < 1) {
          cleanEarned = Math.max(1, Math.floor(cleanEarned * plotRacketFx.yieldMult));
        }
        const runDur = frontDuration(f, p, now);
        addCash(p, "dirty", -BigInt(amount));
        p.batches.push({id: uid(), front: fid, dirty: amount, clean: cleanEarned, amount: amount, out: cleanEarned, start: now, end: now + runDur,});
        progress("launder", 1);
        p.daily?.contracts?.forEach((c: any) => { if (c.type === "elite_launder" && !c.claimed && amount >= c.target) c.progress = c.target; });
        const cleanerMult = activeMgr?.front_trait === "cleaner" ? 0.25 : 1;
        p.heat = Math.min(100, p.heat + heatGain(p, 1.5 * cleanerMult, now));
        const racketNote = plotRacketFx.maxStage > 0 ? ` (Rival Racket Stage ${plotRacketFx.maxStage}: -${Math.round((1 - plotRacketFx.yieldMult) * 100)}% yield)` : "";
        p.log.unshift({t: now, msg: `Washing GH₵${amount.toLocaleString()} through ${f.name} (Plot ${placedPlot.plotID + 1}). Yields GH₵${cleanEarned.toLocaleString()} clean.${racketNote}`, kind: "info",});
        return { ok: true, result: { clean: cleanEarned, duration: runDur, fee: feeRate, racketStage: plotRacketFx.maxStage, racketYieldMult: plotRacketFx.yieldMult } };
      }
      case "collect_batch": {
        const bid = payload.bid || payload.id;
        const idx = p.batches.findIndex((b) => b.id === bid);
        if (idx === -1) throw new Error("Batch not found");
        const b = p.batches[idx];
        if (now < b.end) throw new Error("Batch still being laundered");
        p.batches.splice(idx, 1);
        let amt = b.clean || (b as any).out || 0;
        const doubleChance = activeTier2Effects(p, now).doubleCleanChance;
        let doubledClean = false;
        if (doubleChance > 0 && Math.random() < doubleChance) {amt *= 2; doubledClean = true;}
        if (p.area_don?.tacticId === "forex_skim") {
          const skim = Math.floor(amt * 0.20);
          amt = Math.max(1, amt - skim);
          p.log.unshift({t: now, msg: `FOREX SKIM TAX: Area Don ${p.area_don.name} skimmed 20% (GH₵${skim.toLocaleString()}) of your washed cash!`, kind: "bad",});
        }
        addCash(p, "clean", BigInt(amt));
        (p as any).clean_laundered_earned = Number((p as any).clean_laundered_earned || 0) + amt;
        addStoryCleanEarned(p, amt);
        (p as any).wash_batches = Number((p as any).wash_batches || 0) + 1;
        (p as any).laundering_batches_completed = Number((p as any).laundering_batches_completed || 0) + 1;
        gainXp(15);
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        p.cooldowns.launder_until = 0;
        if (!p.cooldowns.front) p.cooldowns.front = {};
        p.cooldowns.front[b.front] = now + COOLDOWNS.front;
        const frontName = FRONT_MAP[b.front]?.name || b.front;
        const frontCdLabel = COOLDOWNS.front >= 3600 && COOLDOWNS.front % 3600 === 0 ? `${COOLDOWNS.front / 3600}h` : `${Math.ceil(COOLDOWNS.front / 60)}m`;
        p.log.unshift({t: now, msg: `${doubledClean ? "[2× CLEAN BONUS] " : ""}Clean cash in the bag! Collected GH₵${amt.toLocaleString()} from ${frontName}. ${frontName} rests for ${frontCdLabel}.`, kind: "good",});
        return { ok: true, result: { clean: amt, doubled: doubledClean } };
      }
      case "bribe": {
        const dk = dayKey(now);
        const usedToday = getDailyBribeCount(p, now);
        if (usedToday >= DAILY_BRIBE_LIMIT) {throw new Error(`Daily police bribe limit reached (${DAILY_BRIBE_LIMIT}/${DAILY_BRIBE_LIMIT} today). Resets tomorrow.`);}
        const scaleMult = getDailyBribeMultiplier(usedToday);
        const cost = computeBribeCost(p, now);
        const payCur: "clean" | "dirty" = BigInt(p.clean || "0") >= BigInt(cost) ? "clean" : "dirty";
        if (BigInt(p[payCur] || "0") < BigInt(cost)) {throw new Error(`Need GH₵${cost.toLocaleString()} cedis to bribe Accra Police Command`);}
        if (p.heat <= 0) throw new Error("No heat to drop");
        addCash(p, payCur, -BigInt(cost));
        p.bribe_day = { day: dk, count: usedToday + 1 };
        (p as any).bribe_paid = true;
        (p as any).bribes_count = Number((p as any).bribes_count || 0) + 1;
        p.heat = Math.max(0, round2(p.heat - 25));
        coolWorldSimDistrictHeat(p, 25);
        if (cityMods(p).bribe_loot) {
          const loot = Math.max(2000, Math.floor(hourlyIncome(p, now) * 0.5));
          addCash(p, "dirty", BigInt(loot));
          addStoryDirtyEarned(p, loot);
          recordCash(p, now, loot, "dirty", "Bribes & heat", "Crackdown bonus loot");
          p.log.unshift({ t: now, msg: `Crackdown bonus: the inspector "lost" GH₵${loot.toLocaleString()} of seized cash to you.`, kind: "good" });
        }
        p.log.unshift({
          t: now,
          msg: `High-level payoff delivered to CID Command (GH₵${cost.toLocaleString()} ${payCur}, ${scaleMult}× rate). Dropped 25 Heat! (${usedToday + 1}/${DAILY_BRIBE_LIMIT} bribes used today).`,
          kind: "good",
        });
        return { ok: true, result: { heat: p.heat, cost, bribes_used_today: usedToday + 1, bribe_daily_limit: DAILY_BRIBE_LIMIT, scale_mult: scaleMult } };
      }
      case "lie_low": {
        const dk = dayKey(now);
        if (p.last_lie_low_day === dk) {throw new Error("You can only lie low once per day!");}
        p.last_lie_low_day = dk;
        p.heat = Math.max(0, round2(p.heat - 40));
        coolWorldSimDistrictHeat(p, 40);
        p.lie_low_until = now + 1800;
        (p as any).lied_low = true;
        (p as any).lie_low_used = true;
        (p as any).lie_low_count = Number((p as any).lie_low_count || 0) + 1;
        p.log.unshift({t: now, msg: "Laying low in the village safehouse! Police heat dropped by 40. (Daily limit: 1/1 used).", kind: "good",});
        return { ok: true, result: { heat: p.heat, until: p.lie_low_until } };
      }
      case "use_item": {
        const itemId = payload.item;
        const hasInv = (p.inv[itemId] || 0) > 0;
        if (!hasInv) {
          if (itemId === "lawyer") {
            const retainerFee = 25000;
            const payCur: "clean" | "dirty" = BigInt(p.clean || "0") >= BigInt(retainerFee) ? "clean" : "dirty";
            if (BigInt(p[payCur] || "0") < BigInt(retainerFee)) {throw new Error(`No Lawyer in inventory — need GH₵${retainerFee.toLocaleString()} clean or dirty cash to retain one directly`);}
            addCash(p, payCur, -BigInt(retainerFee));
            recordCash(p, now, -retainerFee, payCur, "Heat & Legal", "Retained Syndicate Lawyer directly");
          } else {throw new Error("Item not in inventory");}
        }
        if ((itemId === "spikes" || itemId === "dog") && !p.raid) throw new Error("Use this when a raid is coming");
        if (hasInv) p.inv[itemId] -= 1;
        if (itemId === "burner" || itemId === "envelope" || itemId === "receipt" || itemId === "donation") {
          const drop = BM_MAP[itemId].value || 0;
          p.heat = Math.max(0, round2(p.heat - drop));
          coolWorldSimDistrictHeat(p, drop);
        } else if (itemId === "timeskip") {
          p.batches.forEach((b) => (b.end = Math.max(now, b.end - 3600)));
          p.heists.forEach((h) => {h.end = Math.max(now, h.end - 3600);});
          p.farm?.plots?.forEach((pl) => (pl.end = Math.max(now, pl.end - 3600)));
          p.log.unshift({ t: now, msg: "Time Skip activated: pushed all operations 1 hour ahead!", kind: "good" });
        } else if (itemId === "lawyer") {
          p.heat = Math.max(0, round2(p.heat - 20));
          coolWorldSimDistrictHeat(p, 20);
          p.shield_until = now + 4 * H;
          if (p.raid) p.raid = null;
          (p as any).lawyer_retained_count = Number((p as any).lawyer_retained_count || 0) + 1;
          p.log.unshift({ t: now, msg: "Lawyer stepped in! Raid cancelled & 4hr shield active.", kind: "good" });
        } else if (itemId === "energy") {
          let clinicHelped = 0;
          p.crew.forEach((c) => {
            if (!c.assign) {
              c.xp += crewXpGain(c, BM_MAP.energy.value || 200, p);
              c.morale = Math.min(100, Number(c.morale ?? 80) + 10);
              while (c.xp >= 30 * c.lvl) {
                c.xp -= 30 * c.lvl;
                c.lvl += 1;
                syncCrewProgression(c);
              }
            }
            if (c.injury && (c as any).combat_recovery?.status !== "LOCKUP") {
              const { max_hp } = ensureCrewHp(c);
              c.hp = Math.min(max_hp, Number(c.hp ?? max_hp) + 30);
              c.injury.done = Math.min(c.injury.need, c.injury.done + 900);
              clinicHelped += 1;
              if (c.hp >= max_hp && (Boolean((c as any).combat_recovery?.hpRecovery) || c.injury.done >= c.injury.need)) {
                c.hp = max_hp;
                c.injury = null;
                c.injured_until = 0;
                (c as any).combat_recovery = { status: "READY", releaseTimestamp: null, bailOrClinicCostCleanCedi: 0 };
              }
            }
          });
          p.log.unshift({t: now, msg: `Crew refreshed with Malt & Energy! +${BM_MAP.energy.value || 200} XP & +10 morale given${clinicHelped ? ` · Shaved 15m off ${clinicHelped} clinic patient(s)` : ""}.`, kind: "good",});
        } else if (itemId === "feast") {
          p.crew.forEach((c) => {
            if (!c.assign) {
              c.xp += crewXpGain(c, BM_MAP.feast.value || 500, p);
              c.morale = Math.min(100, Number(c.morale ?? 80) + 20);
              while (c.xp >= 30 * c.lvl) {
                c.xp -= 30 * c.lvl;
                c.lvl += 1;
                syncCrewProgression(c);
              }
            }
          });
          p.log.unshift({ t: now, msg: `Jollof feast shared! +${BM_MAP.feast.value || 500} XP & +20 morale to all free crew members.`, kind: "good" });
        } else if (itemId === "radio" || itemId === "goggles" || itemId === "scanner" || itemId === "blueprints" || itemId === "lockpick") {
          const boost = itemId === "radio" ? 0.15 : itemId === "goggles" ? 0.25 : itemId === "scanner" ? 0.35 : itemId === "blueprints" ? 0.45 : 0.55;
          p.active_consumable_buffs.push({
            id: itemId,
            name: BM_MAP[itemId].name,
            category: "heist_boost",
            stat_label: "Heist Reward Boost",
            started_at: now,
            expires_at: now + 7 * 86400, // v2 fix: "next heist" boosts last until that heist is claimed (was 1h)
            buff: { heist_reward_pct: boost }
          });
          p.log.unshift({ t: now, msg: `Activated ${BM_MAP[itemId].name}: +${Math.round(boost * 100)}% on next heist!`, kind: "good" });
        } else if (itemId === "plates") {
           p.active_consumable_buffs.push({
            id: itemId,
            name: BM_MAP[itemId].name,
            category: "heist_heat",
            stat_label: "Heist Heat Reduction",
            started_at: now,
            expires_at: now + 7 * 86400, // v2 fix: lasts until the next heist is claimed
            buff: { heist_heat_reduction: 0.8 }
          });
          p.log.unshift({ t: now, msg: `Activated ${BM_MAP[itemId].name}: Next heist will bring 80% less heat!`, kind: "good" });
        } else if (itemId === "okada_key") {
           p.active_consumable_buffs.push({
            id: itemId,
            name: BM_MAP[itemId].name,
            category: "heist_speed",
            stat_label: "Heist Speed Boost",
            started_at: now,
            expires_at: now + 7 * 86400, // v2 fix: lasts until the next heist starts
            buff: { heist_speed_reduction: 0.5 }
          });
          p.log.unshift({ t: now, msg: `Activated ${BM_MAP[itemId].name}: Next heist will finish 50% faster!`, kind: "good" });
        } else if (itemId === "spikes" || itemId === "dog") {const v = BM_MAP[itemId].value || 0; if (p.raid) p.raid.fortify = Math.min(Math.max(7, v), (p.raid.fortify || 0) + v);}
        return { ok: true, result: { item: itemId } };
      }
      case "buy_street_vendor": {
        const offeringId = String(payload?.offering_id || "");
        const vendorName = String(payload?.vendor_name || "Street Vendor");
        const offering = STREET_VENDOR_OFFERING_MAP[offeringId];
        if (!offering) throw new Error("Street vendor item unavailable");
        const price = Math.max(1, Math.trunc(Number(offering.price || 0)));
        const cleanBal = BigInt(p.clean || "0");
        const dirtyBal = BigInt(p.dirty || "0");
        if (cleanBal + dirtyBal < BigInt(price)) {throw new Error(`Need GH₵${price.toLocaleString()} cash for ${offering.name}`);}
        let currency: "clean" | "dirty" = "clean";
        if (cleanBal >= BigInt(price)) {addCash(p, "clean", -BigInt(price)); recordCash(p, now, -price, "clean", "OPS", `${vendorName}: ${offering.name}`);} else if (dirtyBal >= BigInt(price)) {
          currency = "dirty";
          addCash(p, "dirty", -BigInt(price));
          recordCash(p, now, -price, "dirty", "OPS", `${vendorName}: ${offering.name}`);
        } else {
          const cleanPart = Number(cleanBal);
          const dirtyPart = price - cleanPart;
          if (cleanPart > 0) {addCash(p, "clean", -BigInt(cleanPart)); recordCash(p, now, -cleanPart, "clean", "OPS", `${vendorName}: ${offering.name}`);}
          if (dirtyPart > 0) {addCash(p, "dirty", -BigInt(dirtyPart)); recordCash(p, now, -dirtyPart, "dirty", "OPS", `${vendorName}: ${offering.name}`);}
        }
        if (offering.instant?.xp) gainXp(offering.instant.xp);
        if (offering.instant?.heatDrop) {p.heat = Math.max(0, (p.heat || 0) - offering.instant.heatDrop);}
        if (offering.instant?.crewMorale) {p.crew.forEach((c) => {c.morale = Math.min(100, (c.morale ?? 85) + offering.instant!.crewMorale!);});}
        if (offering.instant?.passXp) {if (!p.pass) p.pass = { season: seasonKey(now), xp: 0, premium: false, free: [], prem: [] }; p.pass.xp = (p.pass.xp || 0) + offering.instant.passXp;}
        if (offering.uniqueItemId) {if (!p.inv) p.inv = {}; p.inv[offering.uniqueItemId] = (p.inv[offering.uniqueItemId] || 0) + 1;}
        if (offering.buff) {
          if (!p.active_consumable_buffs) p.active_consumable_buffs = [];
          p.active_consumable_buffs = [
            ...p.active_consumable_buffs.filter((b) => b.id !== offering.buff!.id && b.expires_at > now),
            {
              id: offering.buff.id,
              name: offering.buff.name,
              category: offering.buff.category,
              stat_label: offering.buff.stat_label,
              started_at: now,
              expires_at: now + offering.buff.durationSecs,
              buff: offering.buff.data,
            },
          ];
        }
        const msg = `Bought ${offering.name} from ${vendorName} (${offering.shortDesc})!`;
        p.log.unshift({ t: now, msg, kind: "good" });
        return {ok: true, result: {msg, offering: offering.name, price, currency, uniqueItemId: offering.uniqueItemId || null, buff: offering.buff?.stat_label || null,},};
      }
      case "assign": {
        const cid = payload.crew_id || payload.cid;
        const assign = payload.assign;
        const c = p.crew.find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.assign?.startsWith("heist")) throw new Error("Crew member is currently on a heist");
        if (c.assign?.startsWith("listed")) throw new Error("Crew member is currently listed on the mercenary market");
        if ((assign === "defense" || assign === "guard") && !canAssignCompoundDefense(c)) {
          throw new Error("Only Enforcers can be assigned to defend the compound");
        }
        if (assign) assertFit(c, now);
        unassignEverywhere(p, cid);
        c.assign = assign === "guard" ? "defense" : assign || null;
        p.log.unshift({t: now, msg: c.assign === "defense" ? `${c.name} assigned to Compound Defense perimeter (+Muscle/Gear to Defense).` : `${c.name} relieved from duty. Now in reserve.`, kind: "info",});
        return { ok: true, result: { assign: c.assign } };
      }
      case "station_crew": {
        const { cid, station_type, target_id, slot } = payload;
        const c = p.crew.find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.assign?.startsWith("heist")) throw new Error(`${c.name} is on an active heist operation`);
        if (c.assign?.startsWith("listed")) throw new Error(`${c.name} is listed on the mercenary market`);
        if (c.assign?.startsWith("build:")) throw new Error(`${c.name} is currently assigned to construction`);
        if (c.assign?.startsWith("trafficking:")) throw new Error(`${c.name} is on an active smuggling run`);
        if (c.assign?.startsWith("project:")) throw new Error(`${c.name} is working on a syndicate project`);
        if (c.status === "kidnapped") throw new Error(`${c.name} is currently kidnapped`);
        if (!station_type || station_type === "reserve") {
          unassignEverywhere(p, cid);
          c.assign = null;
          c.idle_since = now;
          p.log.unshift({ t: now, msg: `${c.name} relieved to reserve roster. Ready for operations.`, kind: "info" });
          return { ok: true, result: { assign: null } };
        }
        assertFit(c, now);
        const fulfillAssignmentRequest = () => {
          const req = c.active_request;
          c.idle_since = undefined;
          const matchedReq = req?.kind === "assignment" && req.station_type === station_type && (station_type === "defense" || String(req.target_id) === String(target_id));
          if (matchedReq) {
            c.need = 10;
            c.inspiration = Math.min(100, (c.inspiration ?? 60) + 25);
            c.morale = Math.min(100, (c.morale ?? 85) + 10);
            c.xp = round2((c.xp || 0) + crewXpGain(c, 15, p));
            while (c.xp >= 30 * c.lvl) {
              c.xp -= 30 * c.lvl;
              c.lvl += 1;
              syncCrewProgression(c);
            }
            c.active_request = null;
            c.request_cd_until = now + 600;
            p.log.unshift({t: now, msg: `★ REQUEST FULFILLED! ${c.name} is fired up about the ${req.target_label || station_type} assignment (+25 Inspiration, +10% Morale)!`, kind: "good",});
          } else {
            c.need = Math.max(5, round2((c.need ?? 30) - 45));
            c.inspiration = Math.min(100, (c.inspiration ?? 60) + 8);
            if (req?.kind === "assignment") c.active_request = null;
          }
        };
        if (station_type === "defense") {
          if (!canAssignCompoundDefense(c)) {
            throw new Error("Only Enforcers can be assigned to defend the compound");
          }
          unassignEverywhere(p, cid);
          c.assign = "defense";
          fulfillAssignmentRequest();
          p.log.unshift({t: now, msg: `${c.name} stationed on Compound Defense perimeter (+Muscle & Gear to base defense).`, kind: "info",});
          return { ok: true, result: { assign: "defense" } };
        }
        if (station_type === "front") {
          const fid = target_id;
          const f = FRONT_MAP[fid];
          if (!f) throw new Error("Front business not found");
          if ((p.fronts?.[fid] || 0) <= 0) {throw new Error(`Must acquire ${f.name} before assigning a manager`);}
          unassignEverywhere(p, cid);
          const prevCid = p.front_assign?.[fid];
          if (prevCid && prevCid !== cid) {const prev = p.crew.find((x) => x.id === prevCid); if (prev) {prev.assign = null; prev.idle_since = now;}}
          if (!p.front_assign) p.front_assign = {};
          p.front_assign[fid] = cid;
          c.assign = `front:${fid}`;
          fulfillAssignmentRequest();
          const isSynergy = c.specialty_biz === fid;
          p.log.unshift({t: now, msg: `Assigned ${c.name} as Manager of ${f.name}!${isSynergy ? " ★ SPECIALTY SYNERGY (+15%)" : ""}`, kind: "good",});
          return { ok: true, result: { assign: c.assign, front: fid } };
        }
        if (station_type === "hustle") {
          const plotIdx = Number(target_id);
          const pl = (p.player_plots || [])[plotIdx];
          if (!pl || !pl.isUnlocked || !pl.hustleID || pl.building) {throw new Error("Build an active side hustle on this plot before stationing a manager");}
          unassignEverywhere(p, cid);
          if (!p.plot_hustle_managers) p.plot_hustle_managers = {};
          let list = [...(p.plot_hustle_managers[plotIdx] || [])].filter((id) => id !== cid);
          const targetSlot = slot !== undefined ? Number(slot) : list.length;
          if (slot !== undefined && targetSlot >= 0 && targetSlot < list.length) {
            const oldCid = list[targetSlot];
            const oldC = p.crew.find((x) => x.id === oldCid);
            if (oldC) {oldC.assign = null; oldC.idle_since = now;}
            list[targetSlot] = cid;
          } else if (list.length >= 3) {
            const oldCid = list[0];
            const oldC = p.crew.find((x) => x.id === oldCid);
            if (oldC) {oldC.assign = null; oldC.idle_since = now;}
            list[0] = cid;
          } else {list.push(cid);}
          list = list.slice(0, 3);
          p.plot_hustle_managers[plotIdx] = list;
          c.assign = `hustle:plot_${plotIdx}`;
          fulfillAssignmentRequest();
          const hName = pl?.hustleID ? HUSTLE_MAP[pl.hustleID]?.name || `Plot ${plotIdx + 1}` : `Plot ${plotIdx + 1}`;
          p.log.unshift({t: now, msg: `Stationed ${c.name} as Manager on ${hName} (+10% income & plot defense).`, kind: "good",});
          return { ok: true, result: { assign: c.assign, plot: plotIdx } };
        }
        if (station_type === "facility") {
          const fid = target_id;
          const fac = MANSION_FACILITIES[fid];
          if (!fac) throw new Error("Compound facility not found");
          if (!p.facilities || (p.facilities[fid] || 0) < 1) {throw new Error(`Must construct ${fac.name} before stationing crew.`);}
          unassignEverywhere(p, cid);
          if (!p.facility_assign) p.facility_assign = {};
          const facLvl = p.facilities[fid] || 1;
          const maxSlots = facLvl >= 2 ? 2 : 1;
          let assigned = [...(p.facility_assign[fid] || [])];
          if (assigned.length >= maxSlots) {
            const oldCid = assigned[0];
            const oldC = p.crew.find((x) => x.id === oldCid);
            if (oldC) {oldC.assign = null; oldC.idle_since = now;}
            assigned[0] = cid;
          } else {assigned.push(cid);}
          p.facility_assign[fid] = assigned;
          c.assign = `facility:${fid}`;
          fulfillAssignmentRequest();
          const isMatch = facilityArchMatch(fac, c.arch);
          p.log.unshift({t: now, msg: `Stationed ${c.name} (${c.arch.toUpperCase()}) at ${fac.name}! Auto-repair & wear prevention active${isMatch ? " ★ Specialist synergy" : ""}.`, kind: "good",});
          return { ok: true, result: { assign: c.assign, facility: fid } };
        }
        throw new Error(`Invalid station type: ${station_type}`);
      }
      case "unassign_crew":
      case "unassign_business": {
        const cid = payload.crew_id || payload.cid;
        const c = p.crew.find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.assign?.startsWith("heist")) throw new Error(`${c.name} is on an active heist operation`);
        if (c.assign?.startsWith("listed")) throw new Error(`${c.name} is listed on the mercenary market`);
        if (c.assign?.startsWith("build:")) throw new Error(`${c.name} is currently assigned to construction`);
        if (c.assign?.startsWith("trafficking:")) throw new Error(`${c.name} is on an active smuggling run`);
        if (c.assign?.startsWith("project:")) throw new Error(`${c.name} is working on a syndicate project`);
        unassignEverywhere(p, cid);
        c.assign = null;
        c.idle_since = now;
        p.log.unshift({ t: now, msg: `Unassigned ${c.name}. Ready for operations.`, kind: "info" });
        return { ok: true, result: { unassigned: true, crew_id: cid } };
      }
      case "dismiss_crew": {
        const cid = payload.crew_id || payload.cid;
        const idx = p.crew.findIndex((x) => x.id === cid);
        if (idx === -1) throw new Error("Crew member not found");
        const c = p.crew[idx];
        if (c.assign?.startsWith("heist")) throw new Error(`${c.name} is on an active heist and cannot be dismissed`);
        if (c.assign?.startsWith("listed")) throw new Error(`${c.name} is listed on the mercenary market and cannot be dismissed`);
        if (c.assign?.startsWith("build:")) throw new Error(`${c.name} is currently on a construction crew and cannot be dismissed`);
        if (c.assign?.startsWith("trafficking:")) throw new Error(`${c.name} is on an active smuggling run and cannot be dismissed`);
        if (c.assign?.startsWith("project:")) throw new Error(`${c.name} is working on a syndicate project and cannot be dismissed`);
        unassignEverywhere(p, cid, true);
        if (p.rentals) {p.rentals = p.rentals.filter((l) => l.crew_id !== cid);}
        if (c.merc) {
          const isSystem = !c.owner_id || c.owner_id === "system_npc" || (c.origin_listing && (c.origin_listing.ownerId === "system_npc" || !c.origin_listing.ownerId));
          if (isSystem) {
            if (!p.market_listings) p.market_listings = [];
            if (c.origin_listing) {if (!p.market_listings.some((l) => l.id === c.origin_listing.id)) {p.market_listings.push({...c.origin_listing, status: "available",});}} else if (c.listing_id && !p.market_listings.some((l) => l.id === c.listing_id)) {
              p.market_listings.push({
                id: c.listing_id,
                crew: { ...c, merc: false, merc_until: undefined, assign: null },
                price: c.rent_price || 2000,
                hours: c.rent_hours || 4,
                owner_name: c.owner_name || "Merchant Exchange",
              });
            }
          }
          p.crew.splice(idx, 1);
          p.log.unshift({
            t: now,
            msg: isSystem ? `Returned rented mercenary ${c.name} back to the merchant page.` : `Returned rented mercenary ${c.name} back to ${c.owner_name || "their syndicate owner"}.`,
            kind: "info",
          });
          return { ok: true, result: { dismissed: true, returned_to_merchant: true, crew_id: cid, listing_id: c.listing_id } };
        }
        if (!c.merc && p.crew.filter((x) => !x.merc).length <= 1) {throw new Error("Cannot dismiss your last crew member");}
        if (c.loadout) {c.loadout = {};}
        p.crew.splice(idx, 1);
        p.log.unshift({ t: now, msg: `Fired ${c.name} from the syndicate. Space cleared in roster.`, kind: "info" });
        return { ok: true, result: { dismissed: true, crew_id: cid } };
      }
      case "convert_crew": {
        const cid = payload.crew_id || payload.cid;
        const reconcile = Boolean(payload.reconcile);
        const destination = String(payload.destination || "specialist operations");
        const idx = p.crew.findIndex((x) => x.id === cid);
        if (idx === -1) {
          if (reconcile) {
            const existing = new Set(Array.isArray(p.converted_crew_ids) ? p.converted_crew_ids : []);
            if (cid) existing.add(cid);
            p.converted_crew_ids = Array.from(existing);
            return { ok: true, result: { converted: true, crew_id: cid, already_removed: true } };
          }
          throw new Error("Crew member not found");
        }
        const c = p.crew[idx];
        if (c.merc) throw new Error("Rented mercenaries cannot be permanently converted");
        if (!reconcile) {
          if (c.status === "kidnapped") throw new Error(`${c.name} is currently kidnapped and cannot be converted`);
          if (c.assign?.startsWith("heist")) throw new Error(`${c.name} is on an active heist and cannot be converted`);
          if (c.assign?.startsWith("listed")) throw new Error(`${c.name} is listed on the mercenary market and cannot be converted`);
          if (c.assign?.startsWith("build:")) throw new Error(`${c.name} is currently on a construction crew and cannot be converted`);
          if (c.assign?.startsWith("trafficking:")) throw new Error(`${c.name} is on an active smuggling run and cannot be converted`);
          if (c.assign?.startsWith("project:")) throw new Error(`${c.name} is working on a syndicate project and cannot be converted`);
          if (p.crew.filter((x) => !x.merc).length <= 1) {throw new Error("Cannot convert your last crew member. Hire another recruit in Crew Agency first.");}
        }
        const preConvertSalary = calcEffectiveDailyRate(c);
        if (!p.converted_crew_salaries) p.converted_crew_salaries = {};
        if (!reconcile || !p.converted_crew_salaries[cid]) {
          p.converted_crew_salaries[cid] = {id: cid, name: c.name, salary: preConvertSalary, daily_rate: c.daily_rate || calcCrewDailyRate(c), pay_tier: c.pay_tier || "standard", destination,};
        }
        unassignEverywhere(p, cid, true);
        if (p.rentals) {p.rentals = p.rentals.filter((l) => l.crew_id !== cid);}
        if (c.loadout) {c.loadout = {};}
        p.crew.splice(idx, 1);
        const existing = new Set(Array.isArray(p.converted_crew_ids) ? p.converted_crew_ids : []);
        existing.add(cid);
        p.converted_crew_ids = Array.from(existing);
        if (!reconcile) {p.log.unshift({t: now, msg: `${c.name} moved out of the crew roster and permanently joined ${destination} (Salary kept at GH₵${preConvertSalary.toLocaleString()}/d).`, kind: "good",});}
        return {ok: true, result: {converted: true, crew_id: cid, destination, salary: preConvertSalary, daily_rate: preConvertSalary,},};
      }
      case "dismiss_unfit_crew": {
        const count = dismissUnfit();
        if (count === 0) throw new Error("No unfit crew members found (injured or <30% morale)");
        p.log.unshift({ t: now, msg: `Dismissed ${count} unfit crew members (injured or low morale). Roster purged.`, kind: "info" });
        return { ok: true, result: { count } };
      }
      case "heist_start": {
        if (p.arrested_until && now < p.arrested_until) {throw new Error("Can't launch a heist from a police cell");}
        const hid = payload.tpl || payload.hid;
        const sel = payload.crew || payload.sel || {};
        const { approach = "balanced", prep = [] } = payload;
        const today = dayKey(now);
        if (!p.heist_day || p.heist_day.day !== today) {p.heist_day = { day: today, count: 0, ad_extra: 0 };}
        const tpl = HEIST_MAP[hid];
        if (!tpl) throw new Error("Heist target not found");
        const isStoryHeist = Boolean((tpl as any).storyOnly || payload?.story_target);
        const maxAllowed = heistLimit(p, now);
        if (!isStoryHeist && p.heist_day.count >= maxAllowed) {throw new Error(`Daily Heist Limit reached (${p.heist_day.count}/${maxAllowed})! Watch a street broadcast ad to unlock another heist operation.`);}
        if (!isUnlocked(p, tpl.gate)) throw new Error(`${tpl.name} is locked: ${GATED_CONTENT[tpl.gate!]?.label}`);
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        if (!p.cooldowns.heist_by) p.cooldowns.heist_by = {};
        if (!p.cooldowns.heist_set_at) p.cooldowns.heist_set_at = {};
        if (p.heists.some((h) => h.tpl === hid)) throw new Error(`${tpl.name} is already underway`);
        const hcd = isStoryHeist ? 0 : heistCooldownLeft(p, hid, now);
        if (hcd > 0) {
          const totMin = Math.ceil(hcd / 60), hh = Math.floor(totMin / 60), mm = totMin % 60;
          const cdHrs = Math.round((COOLDOWNS.heist * (p.area_don?.tacticId === "highway_toll" ? 2 : 1)) / 3600);
          throw new Error(`${tpl.name} is locked: next run in ${hh}h ${mm}m (${cdHrs}h cooldown after completion)`);
        }
        const selEntries = Object.entries(sel).filter(([, cid]) => Boolean(cid)) as Array<[string, string]>;
        const crewIds: string[] = selEntries.map(([, cid]) => cid);
        if (crewIds.length < tpl.roles.length) throw new Error("Fill all required roles for this operation");
        if (new Set(crewIds).size !== crewIds.length) throw new Error("Assign distinct crew members to each role");
        const selectedCrew: CrewMember[] = [];
        const selectedArchCounts: Record<string, number> = {};
        selEntries.forEach(([slotKey, cid]) => {
          const c = p.crew.find((x) => x.id === cid);
          if (!c) throw new Error("Invalid crew selection");
          if (c.assign) {
            const a = String(c.assign);
            if (a.startsWith("heist") || a.startsWith("build:") || a.startsWith("trafficking:") || a.startsWith("project:") || a === "listed") {throw new Error(`${c.name} is already busy (${c.assign})`);}
          }
          assertFit(c);
          const roleLabel = slotKey.includes("::") ? slotKey.split("::")[1] : slotKey;
          const baseRole = String(roleLabel || "").trim().split(" ")[0];
          const requiredArch = ROLE_ARCH[baseRole];
          if (requiredArch && c.arch !== requiredArch) {
            throw new Error(`${c.name} cannot fill ${baseRole} — requires ${baseRole}`);
          }
          const archKey = String(c.arch || "").toLowerCase();
          selectedArchCounts[archKey] = (selectedArchCounts[archKey] || 0) + 1;
          selectedCrew.push(c);
        });
        const requiredArchCounts: Record<string, { count: number; label: string }> = {};
        for (const role of tpl.roles) {
          const baseRole = String(role || "").trim().split(" ")[0];
          const reqArch = ROLE_ARCH[baseRole];
          if (!reqArch) continue;
          if (!requiredArchCounts[reqArch]) requiredArchCounts[reqArch] = { count: 0, label: baseRole };
          requiredArchCounts[reqArch].count += 1;
        }
        for (const [reqArch, reqInfo] of Object.entries(requiredArchCounts)) {
          if ((selectedArchCounts[reqArch] || 0) < reqInfo.count) {
            throw new Error(`Missing required ${reqInfo.label} crew member for ${tpl.name}`);
          }
        }
        const requiredPlans = getRequiredHeistPlans(Number(tpl.tier || 1));
        const heistPrep = ensureHeistPrep(p);
        if (heistPrep.plans < requiredPlans) {
          throw new Error(`Requires ${requiredPlans} Heist Plan${requiredPlans > 1 ? "s" : ""} for Tier ${tpl.tier || 1} (you have ${heistPrep.plans}). Allocate an Infiltrator in Boss Den to craft plans.`);
        }
        const prepArr: string[] = Array.isArray(prep) ? prep : [];
        const baseReward = Math.floor(tpl.reward * (1 + 0.08 * p.level));
        const prepCost = prepArr.reduce((s: number, k: string) => s + (HEIST_PREP[k] ? Math.floor(baseReward * HEIST_PREP[k].cost) : 0), 0);
        if (prepCost > 0) {
          if (BigInt(p.dirty) < BigInt(prepCost)) {throw new Error(`Insufficient dirty cash for heist prep (need GH₵${prepCost.toLocaleString()})`);}
          addCash(p, "dirty", -BigInt(prepCost));
          recordCash(p, now, -prepCost, "dirty", "Heists", `Prep operational costs: ${tpl.name}`);
        }
        heistPrep.plans = Math.max(0, heistPrep.plans - requiredPlans);
        selectedCrew.forEach((c) => {
          unassignEverywhere(p, c.id);
          c.assign = `heist:${hid}`;
          c.idle_since = undefined;
          if (c.active_request?.kind === "heist" && c.active_request.heist_id === hid) {
            const bonusPct = c.active_request.bonus_odds_pct || 8;
            c.need = 10;
            c.inspiration = Math.min(100, (c.inspiration ?? 60) + 25);
            c.morale = Math.min(100, (c.morale ?? 85) + 8);
            c.active_request = null;
            c.request_cd_until = now + 600;
            p.log.unshift({t: now, msg: `★ INSPIRED STRIKE! Greenlit ${c.name}'s heist pitch '${tpl.name}' (+${bonusPct}% Inspired Odds, +25 Inspiration)!`, kind: "good",});
          } else {
            c.need = Math.max(5, round2((c.need ?? 25) - 45));
            c.inspiration = Math.min(100, (c.inspiration ?? 60) + 10);
            if (c.active_request) c.active_request = null;
          }
        });
        if (!isStoryHeist) {p.heist_day.count += 1; p.last_heist_day = today;}
        const ap = HEIST_APPROACHES[approach] || HEIST_APPROACHES.balanced;
        const generatorLvl = (p.facilities?.generator || 0) * Math.min(1, facilityPerk(p, "generator"));
        const buffs = aggregateBuffs(p, now);
        const tier2Heist = activeTier2Effects(p, now);
        const turfRepBonus = turfHeistBonus(p, p.district);
        const speedBuff = buffs.heist_speed_pct || 0;
        const heroHeistStart = syndicateHeroPerkBonuses(p, now);
        const synHeistStart = evaluateCrewSynergies(p.crew, now);
        const repeatInfo = getHeistDailyRepeatInfo(p, hid, now);
        const baseDurSeconds = Math.max(
          15,
          Math.floor(tpl.dur * Math.max(0.25, 1 - 0.05 * (p.upgrades?.okada || 0) - generatorLvl * 0.05 - speedBuff - (buffs.heist_speed_reduction || 0) - tier2Heist.heistSpeedBonus - heroHeistStart.heistSpeedPct - synHeistStart.totals.heistSpeedPct) * ap.dur * (prepArr.includes("getaway") ? 0.7 : 1))
        );
        const durSeconds = Math.max(15, Math.round(baseDurSeconds * repeatInfo.durMult));
        const ev1Time = now + Math.max(8, Math.floor(durSeconds * 0.30));
        const ev2Time = now + Math.max(20, Math.floor(durSeconds * 0.60));
        const shuffledEvs = [...HEIST_EVENTS].sort(() => Math.random() - 0.5);
        const plannedEvents = durSeconds >= 45
          ? [
              {uid: uid(), event_id: shuffledEvs[0].id, trigger_at: ev1Time, expires_at: Math.min(now + durSeconds - 4, ev1Time + Math.max(30, Math.floor(durSeconds * 0.30))), resolved: false,},
              ...(durSeconds > 90 && shuffledEvs.length > 1
                ? [{uid: uid(), event_id: shuffledEvs[1].id, trigger_at: ev2Time, expires_at: Math.min(now + durSeconds - 4, ev2Time + Math.max(30, Math.floor(durSeconds * 0.30))), resolved: false,},]
                : []),
            ]
          : [];
        const pct = heistChance(p, tpl, sel, approach, prepArr, now);
        const crewPerkHeatMult = selectedCrew.reduce((acc, c) => acc * getCrewPerkTotals(c).heatMult, 1);
        const atmoHeatMult = playerAtmosphereMods(p).heistHeatMult;
        const rawHeistHeat = Math.max(0, Math.round(tpl.heat * ap.heat * crewHeatMult(selectedCrew) * crewPerkHeatMult * atmoHeatMult * (1 - tier2Heist.heistHeatReduce) * (1 - synHeistStart.totals.heistHeatReducePct) * turfRepBonus.heatMult));
        const effectiveStartHeat = Math.max(0, Math.round(rawHeistHeat * repeatInfo.heatMult));
        p.heists.push({
          id: uid(),
          tpl: hid,
          sel,
          start: now,
          end: now + durSeconds,
          pct,
          reward: Math.floor(tpl.reward * (1 + 0.08 * p.level) * ap.reward),
          heat: effectiveStartHeat,
          approach,
          prep: prepArr,
          events: plannedEvents,
          story_target: isStoryHeist,
          daily_repeat: repeatInfo.isDailyRepeat,
          dur_mult: repeatInfo.durMult,
          heat_mult: repeatInfo.heatMult,
        } as any);
        recordHeistDailyRun(p, hid, now);
        p.active_consumable_buffs = (p.active_consumable_buffs || []).filter((b) => b.category !== "heist_speed");
        delete p.cooldowns.heist_by[hid];
        delete p.cooldowns.heist_set_at[hid];
        p.log.unshift({
          t: now,
          msg: `Deployed crew on ${isStoryHeist ? "Story" : "Daily"} Heist: ${tpl.name}${repeatInfo.isDailyRepeat ? " (Same-Day Repeat: x1.5 Timer, x2 Heat)" : ""}! High-stakes operation underway.`,
          kind: repeatInfo.isDailyRepeat ? "bad" : "info",
        });
        return {
          ok: true,
          result: {
            heist: hid,
            dailyRepeat: repeatInfo.isDailyRepeat,
            durMult: repeatInfo.durMult,
            heatMult: repeatInfo.heatMult,
            durSeconds,
            heat: effectiveStartHeat,
          },
        };
      }
      case "resolve_heist_event": {
        const { hid, event_uid, choice_id } = payload;
        const h = p.heists.find((x) => x.id === hid || x.tpl === hid);
        if (!h) throw new Error("Heist not found");
        if (now >= h.end) throw new Error("Heist operation has already ended");
        const ev = h.events?.find((e) => e.uid === event_uid);
        if (!ev) throw new Error("Crisis event not found");
        if (ev.resolved) throw new Error("Crisis event already resolved");
        if (ev.trigger_at && now < ev.trigger_at) throw new Error("Crisis event is not active yet");
        if (ev.expires_at && now >= ev.expires_at) throw new Error("Crisis window expired");
        const evDef = HEIST_EVENT_MAP[ev.event_id];
        if (!evDef) throw new Error("Event definition missing");
        const choice = evDef.choices.find((c) => c.id === choice_id);
        if (!choice) throw new Error("Invalid tactical choice");
        if (choice.req_role) {
          const req = choice.req_role;
          const hasRole = Object.values(h.sel || {}).some((cid) => {const crewM = p.crew.find((c) => c.id === cid); return crewM && (crewM.arch === ROLE_ARCH[req] || crewM.arch === req.toLowerCase());});
          if (!hasRole) {throw new Error(`Requires a ${req} on the heist team!`);}
        }
        if (choice.cost_clean && BigInt(p.clean) < BigInt(choice.cost_clean)) {throw new Error(`Need GH₵${choice.cost_clean} clean cedis`);}
        if (choice.cost_dirty && BigInt(p.dirty) < BigInt(choice.cost_dirty)) {throw new Error(`Need GH₵${choice.cost_dirty} dirty cedis`);}
        if (choice.cost_clean) {addCash(p, "clean", -BigInt(choice.cost_clean)); recordCash(p, now, -Number(choice.cost_clean), "clean", "Heists", `Tactical response (${evDef.title}): ${choice.label}`);}
        if (choice.cost_dirty) {addCash(p, "dirty", -BigInt(choice.cost_dirty)); recordCash(p, now, -Number(choice.cost_dirty), "dirty", "Heists", `Tactical response (${evDef.title}): ${choice.label}`);}
        ev.resolved = true;
        ev.choice = choice.id;
        ev.outcome = choice.success_msg;
        ev.chance_delta = choice.chance_mod;
        ev.heat_delta = choice.heat_mod;
        h.pct = Math.min(99, Math.max(5, h.pct + choice.chance_mod));
        h.heat = Math.max(0, h.heat + choice.heat_mod);
        h.reward = Math.floor(h.reward * choice.payout_mod);
        p.log.unshift({t: now, msg: `[HEIST TACTICAL SAVE] ${choice.label}: ${choice.success_msg} (${choice.chance_mod >= 0 ? "+" : ""}${choice.chance_mod}% success chance)`, kind: "good",});
        return { ok: true, result: { outcome: choice.success_msg, chance: h.pct } };
      }
      case "engage_heist_ambush": {
        const { hid, event_uid } = payload || {};
        const h = p.heists.find((x) => x.id === hid || x.tpl === hid);
        if (!h) throw new Error("Heist not found");
        const ev = h.events?.find((e) => e.uid === event_uid);
        if (!ev) throw new Error("Crisis event not found");
        if (ev.resolved) throw new Error("Crisis event already resolved");
        ev.ambush_in_progress = true;
        ev.expires_at = Math.max(Number(ev.expires_at || 0), now + 180);
        h.end = Math.max(Number(h.end || 0), now + 180);
        return { ok: true, result: { hid: h.id, event_uid: ev.uid } };
      }
      case "resolve_heist_ambush": {
        const { hid, event_uid, choice_id, won, isDraw, playerHp, cpuHp, fighterId, playerDied, cpuKilled, rivalId, enemyName, enemyPower } = payload || {};
        const h = p.heists.find((x) => x.id === hid || x.tpl === hid);
        if (!h) throw new Error("Heist not found");
        const ev = h.events?.find((e) => e.uid === event_uid);
        if (!ev) throw new Error("Crisis event not found");
        if (ev.resolved) throw new Error("Crisis event already resolved");
        const evDef = HEIST_EVENT_MAP[ev.event_id];
        const choice = evDef?.choices?.find((c) => c.id === choice_id) || evDef?.choices?.find((c) => (c as any).launches_ambush);
        ev.ambush_in_progress = false;
        ev.resolved = true;
        ev.choice = choice?.id || choice_id || "ambush";
        const heistCrewIds = Object.values(h.sel || {}).filter(Boolean) as string[];
        const engagedCrew = (fighterId && fighterId !== "boss" ? p.crew.find((c) => c.id === fighterId) : null) || p.crew.find((c) => heistCrewIds.includes(c.id)) || null;
        const killerLabel = String(enemyName || evDef?.title || "Heist Ambush Squad");
        const isLethalPlayer = Boolean(playerDied) || (playerHp !== undefined && playerHp !== null && Number.isFinite(Number(playerHp)) && Number(playerHp) <= 0);
        const isLethalCpu = Boolean(cpuKilled) || (cpuHp !== undefined && cpuHp !== null && Number.isFinite(Number(cpuHp)) && Number(cpuHp) <= 0);
        let fallenCrew: any = null;
        if (engagedCrew && isLethalPlayer) {
          fallenCrew = applyCrewPermadeath(p, engagedCrew.id, killerLabel, now, unassignEverywhere, {rivalId: rivalId || undefined, reason: `Heist Ambush (${evDef?.title || "Crisis"})`,});
        } else if (engagedCrew && playerHp !== undefined && playerHp !== null) {
          applyCrewPostFightHp(p, engagedCrew.id, Number(playerHp), {killedBy: killerLabel, now, rivalId: rivalId || undefined, reason: `Heist Ambush (${evDef?.title || "Crisis"})`,});
        }
        let successor: any = null;
        if (isLethalCpu && rivalId) {
          successor = promoteArchrivalSuccessor(p, {kind: "resolve_heist_ambush", rivalId: String(rivalId), enemyName: killerLabel, enemyPower: Number(enemyPower || 0) || undefined, suppressAvengeBounty: isDraw,}, now);
          if (!isDraw && successor?.avengeBounty > 0) {
            addCash(p, "dirty", BigInt(successor.avengeBounty));
            addStoryDirtyEarned(p, successor.avengeBounty);
            recordCash(p, now, successor.avengeBounty, "dirty", "Archrival Blood Debt", `Avenged ${successor.avengedCrewNames.join(", ")}`);
          }
        }
        if (won) {
          const chanceBoost = Math.max(20, Number(choice?.chance_mod || 24));
          const payoutMult = Number((choice as any)?.ambush_bonus_payout_mult || choice?.payout_mod || 1.25);
          const heatAdd = Math.max(0, Math.min(8, Number(choice?.heat_mod || 5)));
          h.pct = Math.min(99, Math.max(5, h.pct + chanceBoost));
          h.heat = Math.max(0, h.heat + heatAdd);
          h.reward = Math.floor(h.reward * payoutMult);
          ev.chance_delta = chanceBoost;
          ev.heat_delta = heatAdd;
          ev.outcome = choice?.success_msg || "Ambush crushed! Extraction corridor cleared with bonus stash.";
          gainXp(25);
          if (engagedCrew && !fallenCrew) {engagedCrew.morale = Math.min(100, (engagedCrew.morale ?? 85) + 10);}
          p.log.unshift({t: now, msg: `[AMBUSH CLEARED] ${choice?.label || "Tactical Ambush"} won! +${chanceBoost}% heist chance & payout boosted to ${Math.round(payoutMult * 100)}%.`, kind: "good",});
          return {
            ok: true,
            result: {
              won: true,
              isDraw: false,
              outcome: ev.outcome,
              chance: h.pct,
              reward: h.reward,
              heat: p.heat,
              playerDied: Boolean(fallenCrew),
              permadeath: fallenCrew || undefined,
              fallenCrew: fallenCrew || undefined,
              successor: successor || undefined,
              avengeBounty: successor?.avengeBounty || 0,
            },
          };
        }
        if (isDraw) {
          ev.chance_delta = 0;
          ev.heat_delta = 0;
          ev.outcome = fallenCrew && successor
            ? `Mutual KO! Both ${fallenCrew.name} and ${killerLabel} fell at 0 HP — no rewards added or deducted.`
            : fallenCrew
              ? `Mutual standoff! ${fallenCrew.name} fell at 0 HP — no rewards added or deducted.`
              : "Mutual standoff — both fighters kept remaining HP with no rewards added or deducted.";
          p.log.unshift({t: now, msg: `[AMBUSH DRAW] ${ev.outcome}`, kind: fallenCrew ? "bad" : "info",});
          return {
            ok: true,
            result: {
              won: false,
              isDraw: true,
              outcome: ev.outcome,
              chance: h.pct,
              reward: h.reward,
              heat: p.heat,
              loot: 0,
              lost: 0,
              playerDied: Boolean(fallenCrew),
              permadeath: fallenCrew || undefined,
              fallenCrew: fallenCrew || undefined,
              successor: successor || undefined,
              avengeBounty: 0,
            },
          };
        }
        ev.penalty_applied = true;
        h.pct = Math.max(5, h.pct - 18);
        const heatSpike = heatGain(p, 18, now);
        h.heat = Math.min(100, h.heat + 18);
        p.heat = Math.min(100, (p.heat || 0) + heatSpike);
        ev.chance_delta = -18;
        ev.heat_delta = heatSpike;
        const sev = Number(playerHp || 0) <= 82 ? 2 : 1;
        if (engagedCrew && !fallenCrew) {engagedCrew.morale = Math.max(0, (engagedCrew.morale ?? 85) - 12); injureCrew(p, engagedCrew, sev, `Heist ambush (${evDef?.title || "Crisis"})`, now, "CLINIC");}
        if (p.heat >= 100) triggerArrest(p, now);
        ev.outcome = fallenCrew
          ? `Ambush fatal! ${fallenCrew.name} was killed in action (0 HP · Permadeath); -18% heist chance & +${heatSpike} heat.`
          : engagedCrew ? `Ambush overwhelmed! ${engagedCrew.name} admitted to Clinic; -18% heist chance & +${heatSpike} heat.` : `Ambush overwhelmed! -18% heist chance & +${heatSpike} heat.`;
        let enemyPowerSurge: EnemyPowerSurge | null = null;
        if (rivalId) {
          enemyPowerSurge = rollEnemyLossPowerSurge(
            p,
            {
              kind: "resolve_heist_ambush",
              rivalId: String(rivalId),
              generalId: payload?.generalId ? String(payload.generalId) : undefined,
              enemyName: killerLabel,
              enemyPower: Number(enemyPower || 0) || undefined,
              rngRoll: payload?.surgeRoll,
              gainRoll: payload?.surgeGainRoll,
            },
            now
          );
        }
        p.log.unshift({t: now, msg: `[AMBUSH SETBACK] ${ev.outcome}`, kind: "bad",});
        return {
          ok: true,
          result: {
            won: false,
            isDraw: false,
            outcome: ev.outcome,
            chance: h.pct,
            reward: h.reward,
            heat: p.heat,
            injuredCrew: fallenCrew ? null : engagedCrew?.name || null,
            playerDied: Boolean(fallenCrew),
            permadeath: fallenCrew || undefined,
            fallenCrew: fallenCrew || undefined,
            successor: successor || undefined,
            enemyPowerSurge: enemyPowerSurge || undefined,
          },
        };
      }
      case "heist_claim": {
        const hid = payload.hid || payload.id;
        const idx = p.heists.findIndex((h) => h.id === hid || h.tpl === hid);
        if (idx === -1) throw new Error("Heist not found");
        const h = p.heists[idx];
        if (now < h.end) throw new Error("Heist still in progress");
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        if (!p.cooldowns.heist_by) p.cooldowns.heist_by = {};
        if (!p.cooldowns.heist_set_at) p.cooldowns.heist_set_at = {};
        const isStoryHeist = Boolean((HEIST_MAP[h.tpl] as any)?.storyOnly || (h as any).story_target);
        if (!isStoryHeist) {
          const heistCd = COOLDOWNS.heist * (p.area_don?.tacticId === "highway_toll" ? 2 : 1);
          p.cooldowns.heist_by[h.tpl] = now + heistCd;
          p.cooldowns.heist_set_at[h.tpl] = now;
        } else {delete p.cooldowns.heist_by[h.tpl]; delete p.cooldowns.heist_set_at[h.tpl];}
        p.heists.splice(idx, 1);
        const crewList = Object.values(h.sel) .map((cid) => p.crew.find((x) => x.id === cid)) .filter(Boolean) as CrewMember[];
        crewList.forEach((c) => (c.assign = null));
        const roll = Math.random() * 100;
        const won = roll <= h.pct;
        const eventLogs: string[] = [];
        (h.events || []).forEach((ev) => {
          const evDef = HEIST_EVENT_MAP[ev.event_id];
          if (ev.penalty_applied) {eventLogs.push(`Crisis: ${evDef?.title || "Incident"} was ignored! Major setback occurred.`);} else if (ev.resolved && ev.outcome) {eventLogs.push(`Tactical Save: ${ev.outcome}`);}
        });
        if (won) {
          const infMult = 1 + Math.min(1, luxuryEffects(p).influence * 0.005);
          const buffs = aggregateBuffs(p, now);
          const heroHeistClaim = syndicateHeroPerkBonuses(p, now);
          const synHeistClaim = evaluateCrewSynergies(p.crew, now);
          const rewardBoost = 1 + (buffs.heist_reward_pct || 0) + heroHeistClaim.heistPayoutPct + synHeistClaim.totals.heistPayoutPct;
          const turfRepBonus = turfHeistBonus(p, p.district);
          const masteryHeistMult = 1 + masteryBonuses(p).heist_mult;
          let rawReward = Math.floor(Number(h.reward) * infMult * respectHeistMult(p) * rewardBoost * turfRepBonus.payoutMult * masteryHeistMult * computeHardcoreHeistMult(p));
          if (!(p as any).gang_reputation) (p as any).gang_reputation = {};
          const curDistRep = Number((p as any).gang_reputation[p.district || "osu"] ?? 35);
          (p as any).gang_reputation[p.district || "osu"] = Math.min(100, curDistRep + 4);
          if (p.big_man_perks?.includes("bullion_ambush")) { // v2 fix: was checking the non-existent id "bullion_van"
            rawReward = Math.floor(rawReward * 1.25);
          }
          if (crewList.some((c) => hasTrait(c, "gold_hound"))) rawReward = Math.floor(rawReward * (1 + TRAIT_FX.gold_hound_loot));
          if (p.area_don?.tacticId === "depot_monopoly") {rawReward = Math.floor(rawReward * 0.75);}
          h.reward = rawReward as any;
          { const hi = Math.max(0, HEISTS.findIndex((x) => x.id === h.tpl)); const C = cityEnsure(p, now); cityDamage(p, Math.ceil(C.max_hp * 0.04 * (1 + hi * 0.5)), "heist", now); }
          bestsMax(p, "biggest_heist", Number(h.reward));
          bestsInc(p, "heists_won");
          if ((h as any).approach === "quiet" && (TOP_HEISTS.includes(h.tpl) || Number(HEIST_MAP[h.tpl]?.tier || 0) >= 5)) p.daily?.contracts?.forEach((c: any) => { if (c.type === "elite_quiet" && !c.claimed) c.progress = c.target; });
          addCash(p, "dirty", BigInt(h.reward));
          addStoryDirtyEarned(p, Number(h.reward));
          recordCash(p, now, Number(h.reward), "dirty", "Heists", `Heist score: ${h.tpl}`);
          p.lifetime = (BigInt(p.lifetime) + BigInt(h.reward)).toString();
          gainXp(40);
          p.pass.xp += 60;
          p.season.points += 50;
          const heatRed = Math.min(0.95, buffs.heist_heat_reduction || 0);
          p.heat = Math.min(100, p.heat + heatGain(p, Math.floor(h.heat * (1 - heatRed) + 1e-9), now));
          if (p.worldSim?.districts) {
            const dMap: Record<string, DistrictId> = { dockside: "tema", market: "makola", zongo: "nima", kejetia: "kaneshie", hills: "east_legon", osu: "osu", jamestown: "jamestown", labadi: "labadi" };
            const activeD = p.worldSim.districts[dMap[p.district] || "makola"];
            if (activeD) {
              const distHeatAdd = Math.max(2, Math.round(h.heat * 0.45 * (1 - heroHeistClaim.heatReducePct) * getEraModifiers(p.worldSim.era?.eraId).heatGainMult));
              activeD.heat = Math.min(100, Math.round((activeD.heat + distHeatAdd) * 100) / 100);
              if (activeD.heat >= LOCKDOWN_TRIGGER_HEAT) activeD.isLockdown = true;
            }
          }
          if (p.heat >= 100) triggerArrest(p, now);
          p.active_consumable_buffs = p.active_consumable_buffs.filter(b => b.category !== "heist_boost" && b.category !== "heist_heat" && b.category !== "heist_speed");
          progress("heist", 1);
          (p as any).heists_completed_count = Number((p as any).heists_completed_count || 0) + 1;
          if (!Array.isArray((p as any).completed_heist_ids)) (p as any).completed_heist_ids = [];
          (p as any).completed_heist_ids.push(h.tpl);
          crewList.forEach((c) => {
            c.xp += crewXpGain(c, 40, p);
            c.morale = Math.min(100, (c.morale ?? 85) + 20);
            c.inspiration = Math.min(100, (c.inspiration ?? 60) + 15);
            c.need = 10;
            c.idle_since = now;
            while (c.xp >= 30 * c.lvl) {
              c.xp -= 30 * c.lvl;
              c.lvl += 1;
              syncCrewProgression(c);
            }
          });
          let dropId: string | null = null;
          let dropName = "";
          if (Math.random() < 0.4) {
            const pool = GEAR.filter((g) => (g.unlock || 1) <= p.level + 2);
            const drop = pool[Math.floor(Math.random() * pool.length)];
            grantGear(p, drop.id, "reward");
            dropId = drop.id;
            dropName = drop.name;
          }
          let luxDropName = "";
          const extHeist = HEIST_MAP[h.tpl];
          if (extHeist?.luxury_drop_chance && Math.random() < extHeist.luxury_drop_chance) {
            const targetTier = extHeist.luxury_drop_tier || (extHeist.tier === 5 ? 5 : 3);
            const eligibleLux = LUXURY_CATALOG.filter((lx) => lx.tier <= targetTier && !(p as any).luxury?.[lx.id]);
            if (eligibleLux.length > 0) {
              const droppedLux = eligibleLux[Math.floor(Math.random() * eligibleLux.length)];
              if (!(p as any).luxury) (p as any).luxury = {};
              (p as any).luxury[droppedLux.id] = now;
              luxDropName = droppedLux.name;
              p.log.unshift({t: now, msg: `RARE LUXURY ASSET RECOVERED: Plundered ${droppedLux.name} (${droppedLux.category.toUpperCase()}) from ${h.tpl}!`, kind: "good",});
            }
          }
          p.log.unshift({
            t: now,
            msg: `Heist Success! Hit the score for GH₵${h.reward.toLocaleString()} dirty.${dropName ? ` Loot drop: ${dropName}!` : ""}${luxDropName ? ` Luxury Drop: ${luxDropName}!` : ""}`,
            kind: "good",
          });
          return {
            ok: true,
            result: {
              outcome: "success",
              chance: h.pct,
              reward: h.reward,
              drop: dropId,
              luxury_drop: luxDropName || null,
              log: [
                "Target security systems bypassed by crew",
                `Vault cracked: extracted GH₵${h.reward.toLocaleString()} cash`,
                ...eventLogs,
                dropName ? `Secured rare loot drop: ${dropName}` : "Crew extracted cleanly without casualties",
                luxDropName ? `Recovered rare luxury asset: ${luxDropName}` : "",
              ].filter(Boolean),
            },
          };
        } else {
          if (isStoryHeist && p.cooldowns?.heist_by) {delete p.cooldowns.heist_by[h.tpl];}
          const lossBuffs = aggregateBuffs(p, now);
          const lossHeatRed = Math.min(0.95, lossBuffs.heist_heat_reduction || 0);
          p.active_consumable_buffs = p.active_consumable_buffs.filter(b => b.category !== "heist_boost" && b.category !== "heist_heat" && b.category !== "heist_speed");
          const escapeChance = activeTier2Effects(p, now).escapeHeistChance;
          const escapedClean = escapeChance > 0 && Math.random() < escapeChance;
          if (!escapedClean) {p.heat = Math.min(100, p.heat + heatGain(p, Math.floor(h.heat * 1.5 * (1 - lossHeatRed) + 1e-9), now)); if (p.heat >= 100) triggerArrest(p, now);}
          crewList.forEach((c) => {
            c.xp += crewXpGain(c, 15, p);
            c.morale = Math.max(0, (c.morale ?? 85) - 20);
            c.inspiration = Math.max(10, (c.inspiration ?? 60) - 10);
            c.idle_since = now;
            while (c.xp >= 30 * c.lvl) {
              c.xp -= 30 * c.lvl;
              c.lvl += 1;
              syncCrewProgression(c);
            }
          });
          const heistDef: any = HEIST_MAP[h.tpl];
          const heistTier = Math.max(1, Math.min(5, Number(heistDef?.tier || Math.min(5, Math.max(1, (heistDef?.roles?.length || crewList.length || 1))))));
          const arrestDurSec = getPoliceArrestDurationSec(heistTier, 5);
          const arrestHours = Math.round(arrestDurSec / 3600);
          const arrestedList: Array<{ id: string; name: string; hours: number; tier: number; release_at: number; cell_id: string; cell_number: number; unskippable: boolean }> = [];
          crewList.forEach((c) => {
            const arr = arrestCrew(p, c, arrestDurSec, `Failed Tier ${heistTier} Heist (${heistDef?.name || h.tpl})`, now, heistTier, { unskippable: true });
            if (arr) {arrestedList.push({id: arr.id, name: arr.name, hours: arrestHours, tier: heistTier, release_at: arr.release_at, cell_id: arr.cell_id, cell_number: arr.cell_number, unskippable: true,});}
          });
          let nsawamArrestName: string | null = null;
          if (isHardcoreMode(p) && !escapedClean) {
            const nsRes = arrestCrewToNsawam(p, now, `Heist Bust: ${heistDef?.name || h.tpl}`, crewList[0]?.id);
            if (nsRes.arrestedCrew) {
              nsawamArrestName = nsRes.arrestedCrew.name;
            }
          }
          const arrestedNames = arrestedList.map((a) => `${a.name} (Cell #${a.cell_number})`).join(", ");
          const nsawamNote = nsawamArrestName ? ` [HARDCORE] ${nsawamArrestName} transferred to Nsawam Max Security (24h).` : "";
          p.log.unshift({
            t: now,
            msg: (arrestedList.length > 0 ? `Heist failed (Tier ${heistTier})! Police arrested ${arrestedNames} for ${arrestHours}h.` : "Alarm sounded during heist! Crew slipped away with no loot, and heat increased.") + nsawamNote,
            kind: "bad",
          });
          return {
            ok: true,
            result: {
              outcome: "botched",
              chance: h.pct,
              reward: 0,
              drop: null,
              tier: heistTier,
              arrestHours,
              arrested: arrestedList,
              log: [
                "Alarm tripped during breach phase",
                ...eventLogs,
                "Police Task Force converged on the location",
                arrestedList.length > 0 ? `Police arrested ${arrestedNames} for ${arrestHours}h (Tier ${heistTier} Heist Lockup)` : "Crew forced to abandon loot and flee via back alleys",
              ],
            },
          };
        }
      }
      case "blackmail_extort": {
        const { target_id } = payload;
        const BLACKMAIL_TARGETS = [
          { id: "judge", name: "Justice Kojo Mensah", tier: 1, cost: 50000, reward: 150000, heatRed: 30 },
          { id: "commissioner", name: "ACP Emmanuel Addo", tier: 2, cost: 80000, reward: 250000, heatRed: 50 },
          { id: "minister", name: "Hon. Kofi Darko", tier: 3, cost: 200000, reward: 600000, heatRed: 80 },
        ];
        const target = BLACKMAIL_TARGETS.find(t => t.id === target_id);
        if (!target) throw new Error("Invalid blackmail target");
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        const cdUntil = p.cooldowns.blackmail_until || 0;
        if (cdUntil > now) throw new Error(`Strategic silence required (${Math.ceil((cdUntil - now) / 60)}m left)`);
        const today = dayKey(now);
        if (p.cooldowns.blackmail_day === today) throw new Error("Only one political operation permitted per day");
        if (BigInt(p.dirty) < BigInt(target.cost)) throw new Error("Insufficient dirty cash for extortion logistics");
        moveCash(p, now, "dirty", -target.cost, "Blackmail", `Blackmail logistics: ${target.name}`);
        addCash(p, "clean", BigInt(target.reward));
        addStoryCleanEarned(p, target.reward);
        recordCash(p, now, target.reward, "clean", "Blackmail", `Extorted clean payoff from ${target.name}`);
        const clearedInformant = clearInformantHeatFloor(p).clearedAmount;
        p.heat = Math.max(0, p.heat - target.heatRed);
        p.cooldowns.blackmail_until = now + 8 * 3600;
        p.cooldowns.blackmail_day = today;
        if (!p.blackmail) p.blackmail = {};
        p.blackmail[target_id] = (p.blackmail[target_id] || 0) + 1;
        p.log.unshift({ t: now, msg: `Political pressure applied to ${target.name}! Secured GH₵${target.reward.toLocaleString()} clean and reduced heat by ${target.heatRed}.${clearedInformant > 0 ? ` Informant heat floor (-${clearedInformant}) silenced!` : ""}`, kind: "good" });
        return { ok: true, result: { payout: target.reward, clearedInformant } };
      }
      case "lux_buy": {
        const it = LUXURY_MAP[payload.id];
        if (!it) throw new Error("Item not in the boutique");
        const lux = (p as any).luxury as Record<string, number>;
        const curQty = typeof lux[it.id] === "number" ? (lux[it.id] > 1000000000 ? 1 : lux[it.id]) : 0;
        if (curQty > 0) throw new Error("You already own this item");
        if (it.limited && !luxuryRotation(now).ids.includes(it.id)) throw new Error("Limited stock: not in rotation right now");
        const price = luxuryPrice(it.id, now, p);
        if (BigInt(p.clean) < BigInt(price)) throw new Error("Not enough clean cedis");
        const before = luxuryEffects(p);
        addCash(p, "clean", -BigInt(price));
        lux[it.id] = curQty + 1;
        if (!(p as any).lux_seen.includes(it.id)) (p as any).lux_seen.push(it.id);
        gainXp(Math.min(400, 20 * it.tier));
        const after = luxuryEffects(p);
        const sets = luxurySetProgress(p).filter((sp) => sp.tiers.some((t) => t.need === sp.count));
        p.log.unshift({ t: now, msg: `Bought ${it.name} (${it.brand || LUXURY_TIER_NAMES[it.tier]}) for GH₵${price.toLocaleString()} clean (Owned: ${lux[it.id]}/999,999).${sets.length ? ` Set bonus unlocked: ${sets.map((x) => x.name).join(", ")}!` : ""}`, kind: "good" });
        return { ok: true, result: { item: it.id, price, before, after, qty: lux[it.id], sets: sets.map((x) => x.id) } };
      }
      case "lux_sell": {
        const { id, action } = payload;
        const it = LUXURY_MAP[id];
        if (!it) throw new Error("Item not found");
        const lux = (p as any).luxury as Record<string, number>;
        if (!lux[id] || lux[id] <= 0) throw new Error("Item not owned");
        if (action === "resell") {
          const sellBonus = activeTier2Effects(p, now).sellBonus;
          const resalePrice = Math.floor(luxuryPrice(id, now) * 0.5 * (1 + sellBonus));
          addCash(p, "clean", BigInt(resalePrice));
          recordCash(p, now, resalePrice, "clean", "Luxury", `Sold ${it.name}`);
          const count = lux[id] > 1000 ? 1 : Math.floor(lux[id]);
          if (count - 1 <= 0) delete lux[id]; else lux[id] = count - 1;
          p.log.unshift({ t: now, msg: `Sold ${it.name} for GH₵${resalePrice.toLocaleString()} clean.`, kind: "info" });
          return { ok: true, result: { item: id, price: resalePrice } };
        }
        throw new Error("Invalid action");
      }
      case "store_buy": {
        const id = payload.id || payload.item;
        const storeType = payload.store;
        if (storeType === "agency") {
          const maxCrew = crewCapLimit(p);
          const ownCount = p.crew.filter((c) => !c.merc).length;
          if (ownCount >= maxCrew) {throw new Error(`Crew cap full (${ownCount}/${maxCrew}). Upgrade Quarters or buy & maintain Apartments on the Empyr Map!`);}
          let recruit = p.store?.agency?.find((c: any) => c.id === id);
          if (!recruit) {calcDerived(p, now); recruit = p.store?.agency?.find((c: any) => c.id === id);}
          if (!recruit) throw new Error("Recruit no longer available");
          if (p.crew.some((x) => x.id === recruit.id) || p.store.bought.includes(recruit.id)) {throw new Error("Recruit already hired!");}
          const recruitDirtyCost = Math.max(500, Number(recruit.price || recruit.hire_cost || 2500));
          const recruitCleanCost = Math.max(500, Number(recruit.clean_price || Math.round(recruitDirtyCost * 0.6)));
          if (recruit.elite) {
            if (BigInt(p.clean) < BigInt(recruitCleanCost)) throw new Error(`Need GH₵${recruitCleanCost.toLocaleString()} clean cedis for elite recruit`);
            addCash(p, "clean", -BigInt(recruitCleanCost));
            recordCash(p, now, -recruitCleanCost, "clean", "Crew & Agency", `Hired elite ${recruit.name} (${recruit.arch.toUpperCase()})`);
          } else {
            if (BigInt(p.dirty) < BigInt(recruitDirtyCost)) throw new Error(`Recruit costs GH₵${recruitDirtyCost.toLocaleString()} dirty cedis`);
            addCash(p, "dirty", -BigInt(recruitDirtyCost));
            recordCash(p, now, -recruitDirtyCost, "dirty", "Crew & Agency", `Hired ${recruit.name} (${recruit.arch.toUpperCase()})`);
          }
          if (recruit.initial_gear && recruit.initial_gear.length > 0) {
            recruit.initial_gear.forEach((ig: any) => {if (!p.gear.some((g) => g.uid === ig.uid)) {p.gear.push({uid: ig.uid, id: ig.id, source: "crew_recruit", lvl: ig.lvl || 0,});}});
          }
          p.store.agency = (p.store?.agency || []).filter((c: any) => c.id !== id);
          const targetLvl = 1;
          const adjustedStats = { ...recruit.stats };
          const dailyWage = Math.max(120, recruit.daily_rate || calcCrewDailyRate(recruit));
          const hiredMember: CrewMember = {
            id: recruit.id,
            name: recruit.name,
            arch: recruit.arch,
            stats: { ...adjustedStats },
            base_stats: recruit.base_stats ? { ...recruit.base_stats } : { ...adjustedStats },
            strength: recruit.strength,
            flaw: recruit.flaw,
            front_trait: recruit.front_trait,
            traits: recruit.traits || [],
            unlocked_traits: [],
            origin: recruit.origin,
            bio: recruit.bio,
            temperament: recruit.temperament,
            specialty_biz: recruit.specialty_biz,
            trait_reason: recruit.trait_reason,
            morale: 90,
            xp: 0,
            lvl: targetLvl,
            assign: null,
            idle_since: now,
            need: 20,
            inspiration: 60,
            look: recruit.look,
            loadout: { ...(recruit.loadout || {}) },
            elite: recruit.elite,
            recruit_tier: recruit.recruit_tier,
            tier_name: recruit.tier_name,
            hire_cost: recruit.hire_cost || recruitDirtyCost,
            stats_locked: true,
            daily_rate: dailyWage,
            initial_gear: recruit.initial_gear,
          };
          syncCrewProgression(hiredMember);
          p.crew.push(hiredMember);
          p.store.bought.push(id);
          p.pass.xp = (p.pass.xp || 0) + 15;
          p.season.points = (p.season.points || 0) + 15;
          gainXp(20);
          const equippedCount = Object.keys(hiredMember.loadout || {}).length;
          p.log.unshift({
            t: now,
            msg: `Hired ${recruit.name} (${recruit.arch.toUpperCase()}, Lv 1)! Daily wage: GH₵${dailyWage}/day. Joined with ${equippedCount} pre-equipped item${equippedCount === 1 ? "" : "s"}!`,
            kind: "good",
          });
          return { ok: true, result: { crew: recruit.id, daily_rate: dailyWage } };
        }
        const activeStore = generateStore(p, now);
        const bm = BM_MAP[id];
        const gear = GEAR_MAP[id];
        const cos = COSMETIC_MAP[id];
        if (storeType === "black_market" || bm) {
          const item = bm || BLACK_MARKET.find((x) => x.id === id);
          if (!item) throw new Error("Item not found");
          const bmEntry = activeStore.black_market.find((x) => x.id === item.id);
          if (!bmEntry) {throw new Error(p.area_don?.archetypeId === "wharf_queen" ? "Item locked by Wharf Queen naval blockade" : "Item not in current Black Market rotation");}
          if (bmEntry.left <= 0) throw new Error("Already sold out for this cycle");
          if (BigInt(p.dirty) < BigInt(item.price)) throw new Error("Not enough dirty cedis");
          addCash(p, "dirty", -BigInt(item.price));
          recordCash(p, now, -item.price, "dirty", "Black Market", `Bought ${item.name}`);
          p.inv[item.id] = (p.inv[item.id] || 0) + 1;
          p.store.bought.push(id);
          p.pass.xp = (p.pass.xp || 0) + 10;
          p.season.points = (p.season.points || 0) + 10;
          p.log.unshift({ t: now, msg: `Bought ${item.name} from Black Market (${item.desc})`, kind: "good" });
          return { ok: true, result: { item: id } };
        }
        if (storeType === "gun_shop" || (gear && ["melee", "primary", "secondary"].includes(gear.slot))) {
          if (!gear) throw new Error("Weapon not found");
          const gunEntry = activeStore.gun_shop.find((x) => x.id === gear.id);
          if (!gunEntry) throw new Error("Weapon not in current Gun Shop rotation");
          if (gunEntry.left <= 0) throw new Error("Weapon already sold out for this cycle");
          if (BigInt(p.dirty) < BigInt(gear.price)) throw new Error("Not enough dirty cedis");
          addCash(p, "dirty", -BigInt(gear.price));
          recordCash(p, now, -gear.price, "dirty", "Armory & Weapons", `Purchased ${gear.name}`);
          grantGear(p, gear.id, "shop");
          p.store.bought.push(id);
          p.pass.xp = (p.pass.xp || 0) + 12;
          p.season.points = (p.season.points || 0) + 12;
          gainXp(15);
          p.log.unshift({ t: now, msg: `Acquired weapon: ${gear.name}! Check Locker or Crew Inventory.`, kind: "good" });
          return { ok: true, result: { item: id } };
        }
        if (storeType === "boutique") {
          const derived = calcDerived(p, now);
          const bItem = derived.store?.boutique?.find((b: any) => b.id === id);
          if (!bItem) throw new Error("Item not in Boutique catalog");
          const price = bItem.clean || 500;
          if (BigInt(p.clean) < BigInt(price)) throw new Error("Not enough clean cedis for designer item");
          addCash(p, "clean", -BigInt(price));
          recordCash(p, now, -price, "clean", "Boutique & Design Wear", `Purchased ${bItem.name}`);
          grantGear(p, bItem.id, "boutique", bItem.tier2);
          if (!p.cosmetics.includes(bItem.id)) p.cosmetics.push(bItem.id);
          p.store.bought.push(id);
          p.pass.xp = (p.pass.xp || 0) + 15;
          p.season.points = (p.season.points || 0) + 15;
          gainXp(30);
          p.log.unshift({t: now, msg: `Purchased ${bItem.name}${bItem.tier2_cat ? ` [★ Tier 2: ${bItem.tier2_cat.name}]` : ""}! Equip to Boss or Crew in Locker / Inventory.`, kind: "good",});
          return { ok: true, result: { item: id, tier2: bItem.tier2 } };
        }
        if (gear && ["hat", "top", "bottom", "shoes"].includes(gear.slot) || cos) {
          const basePrice = gear?.price || cos?.clean || 500;
          const price = Math.max(1, Math.round(basePrice * (isGirlfriendActive(p, "efua") ? 0.75 : 1)));
          if (BigInt(p.clean) < BigInt(price)) throw new Error("Not enough clean cedis");
          addCash(p, "clean", -BigInt(price));
          recordCash(p, now, -price, "clean", "Boutique & Design Wear", `Purchased ${gear?.name || cos?.name}`);
          if (gear) grantGear(p, gear.id, "shop");
          if (cos && !p.cosmetics.includes(cos.id)) p.cosmetics.push(cos.id);
          p.store.bought.push(id);
          p.pass.xp = (p.pass.xp || 0) + 10;
          p.season.points = (p.season.points || 0) + 10;
          p.log.unshift({ t: now, msg: `Purchased fit: ${gear?.name || cos?.name}`, kind: "good" });
          return { ok: true, result: { item: id } };
        }
        throw new Error("Item not available in store");
      }
      case "shop_buy": {
        const id = String(payload?.id || "");
        const SHOP_CLEAN_PRICES: Record<string, number> = {street_pass: 250000, timeskip_pack: 50000, lawyer: 75000, build_slot: 180000, drip_crate: 45000, car_v8: 90000, drip_gold: 80000, decor_stool: 80000,};
        if (!(id in SHOP_CLEAN_PRICES)) throw new Error("Unknown shop product");
        const cleanCost = isTestToolsEnabled() && payload?.tester_free === true ? 0 : SHOP_CLEAN_PRICES[id];
        if (id === "street_pass" && p.pass?.premium) throw new Error("Street Pass already unlocked");
        if (id === "build_slot" && (p.build_slots || 0) >= 3) throw new Error("Maximum build slots (3) reached");
        if (id !== "drip_crate" && id !== "timeskip_pack" && id !== "lawyer" && id !== "street_pass" && id !== "build_slot" && p.cosmetics?.includes(id)) {throw new Error("Cosmetic already owned");}
        if (cleanCost > 0) {
          if (BigInt(p.clean || "0") < BigInt(cleanCost)) {throw new Error(`Insufficient clean cash! Requires GH₵${cleanCost.toLocaleString()} clean cedis.`);}
          addCash(p, "clean", -BigInt(cleanCost));
          recordCash(p, now, -cleanCost, "clean", "Purchases & gear", `Syndicate Shop: ${PRODUCTS[id as keyof typeof PRODUCTS]?.name || id}`);
        }
        p.inv = p.inv || ({} as any);
        p.cosmetics = p.cosmetics || [];
        p.pass = p.pass || { season: seasonKey(now), xp: 0, premium: false, free: [], prem: [] };
        let unlockedCosmetic: string | null = null;
        if (id === "street_pass") {p.pass.premium = true; p.log.unshift({ t: now, msg: "Unlocked Street Pass Premium track for this season!", kind: "good" });} else if (id === "timeskip_pack") {p.inv.timeskip = (p.inv.timeskip || 0) + 3; p.log.unshift({ t: now, msg: "Acquired +3 Time Skips from Syndicate Shop.", kind: "good" });} else if (id === "lawyer") {p.inv.lawyer = (p.inv.lawyer || 0) + 1; p.log.unshift({ t: now, msg: "Retained +1 Lawyer Shield from Syndicate Shop.", kind: "good" });} else if (id === "build_slot") {p.build_slots = (p.build_slots || 0) + 1; p.log.unshift({ t: now, msg: `Unlocked Extra Laundering Build Slot (${p.build_slots}/3).`, kind: "good" });} else if (id === "drip_crate") {
          const pool = ["drip_kente", "car_benz", "decor_art", "drip_fugu", "car_corolla", "decor_drum"];
          const unowned = pool.filter((cid) => !p.cosmetics.includes(cid));
          const pickFrom = unowned.length > 0 ? unowned : pool;
          const won = pickFrom[Math.floor(Math.random() * pickFrom.length)];
          if (!p.cosmetics.includes(won)) p.cosmetics.push(won);
          unlockedCosmetic = won;
          p.log.unshift({ t: now, msg: `Opened Drip Crate: unlocked ${won.replace(/_/g, " ").toUpperCase()}!`, kind: "good" });
        } else {
          if (!p.cosmetics.includes(id)) p.cosmetics.push(id);
          unlockedCosmetic = id;
          p.log.unshift({ t: now, msg: `Unlocked cosmetic: ${PRODUCTS[id as keyof typeof PRODUCTS]?.name || id}!`, kind: "good" });
        }
        p.pass.xp = (p.pass.xp || 0) + 20;
        p.season.points = (p.season.points || 0) + 20;
        gainXp(25);
        return { ok: true, result: { id, cost: cleanCost, unlockedCosmetic } };
      }
      case "store_restock": {
        const cost = Math.floor(250 * (1 - activeTier2Effects(p, now).bribeDiscount));
        if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Need GH₵${cost.toLocaleString()} clean cedis to restock`);
        addCash(p, "clean", -BigInt(cost));
        recordCash(p, now, -cost, "clean", "Market Restock", "Paid runner for fresh store stock");
        p.store.offset = (p.store.offset || 0) + 1;
        p.store.bought = [];
        p.store.agency = generateAgencyRecruits(p);
        p.log.unshift({ t: now, msg: "Bribed market runner to bring fresh stock & new recruits!", kind: "good" });
        return { ok: true, result: { restocked: true } };
      }
      case "simulate_midnight_payroll": {
        const activeCrew = (p.crew || []).filter((c) => !c.merc);
        const payrollStats = calcCrewAndSpecialistPayroll(p);
        const totalPayroll = payrollStats.totalPayroll;
        const headcount = activeCrew.length + payrollStats.specialistCount;
        if (headcount === 0 || totalPayroll <= 0) throw new Error("No active crew or specialists to pay salary");
        const headcountLabel = payrollStats.specialistCount > 0 ? `${activeCrew.length} crew + ${payrollStats.specialistCount} specialists` : `${activeCrew.length} members`;
        p.last_wage_day = now;
        let paidFrom = "";
        if (BigInt(p.clean) >= BigInt(totalPayroll)) {
          addCash(p, "clean", -BigInt(totalPayroll));
          activeCrew.forEach((c) => {const delta = c.pay_tier === "generous" ? 10 : c.pay_tier === "cut" ? -6 : 5; c.morale = Math.max(0, Math.min(100, (c.morale ?? 85) + delta));});
          paidFrom = "clean";
          p.log.unshift({ t: now, msg: `[MIDNIGHT PAYROLL] Deducted GH₵${totalPayroll.toLocaleString()} daily salary from clean cedis (${headcountLabel}). Morale updated by pay rate.`, kind: "good" });
          recordCash(p, now, -totalPayroll, "clean", "Crew Payroll", `Midnight crew & specialist salary (${headcountLabel})`);
        } else if (BigInt(p.dirty) >= BigInt(totalPayroll)) {
          addCash(p, "dirty", -BigInt(totalPayroll));
          activeCrew.forEach((c) => {const delta = c.pay_tier === "generous" ? 6 : c.pay_tier === "cut" ? -10 : 3; c.morale = Math.max(0, Math.min(100, (c.morale ?? 85) + delta));});
          paidFrom = "dirty";
          p.log.unshift({ t: now, msg: `[MIDNIGHT PAYROLL] Deducted GH₵${totalPayroll.toLocaleString()} daily salary from dirty cedis (${headcountLabel}). Morale updated by pay rate.`, kind: "info" });
          recordCash(p, now, -totalPayroll, "dirty", "Crew Payroll", `Midnight crew & specialist salary from dirty cash (${headcountLabel})`);
        } else {
          const cleanLost = Number(BigInt(p.clean || "0"));
          const dirtyLost = Number(BigInt(p.dirty || "0"));
          if (cleanLost > 0) {addCash(p, "clean", -BigInt(cleanLost)); recordCash(p, now, -cleanLost, "clean", "Crew Payroll", `Payroll shortfall default (Needed GH₵${totalPayroll})`);}
          if (dirtyLost > 0) {addCash(p, "dirty", -BigInt(dirtyLost)); recordCash(p, now, -dirtyLost, "dirty", "Crew Payroll", `Payroll shortfall default (Needed GH₵${totalPayroll})`);}
          activeCrew.forEach((c) => { c.morale = Math.max(0, (c.morale ?? 85) - 30); });
          paidFrom = "insufficient";
          p.log.unshift({ t: now, msg: `[MIDNIGHT PAYROLL FAILED] Insufficient funds to pay GH₵${totalPayroll.toLocaleString()} daily crew & specialist salary! Morale plummeted (-30%)!`, kind: "bad" });
        }
        return { ok: true, result: { totalPayroll, paidFrom } };
      }
      case "gear_upgrade": {
        const uid = payload.uid;
        const g = p.gear.find((x) => x.uid === uid);
        if (!g) throw new Error("Gear not found");
        const def = GEAR_MAP[g.id];
        if (!def) throw new Error("Gear definition not found");
        if ((g.lvl || 0) >= WEAPON_MAX_LVL) throw new Error(`Weapon already at maximum level (+${WEAPON_MAX_LVL})`);
        const cost = Math.floor(def.price * 0.75 * Math.pow(1.5, g.lvl || 0));
        if (BigInt(p.dirty) < BigInt(cost)) throw new Error("Not enough dirty cedis for upgrade");
        addCash(p, "dirty", -BigInt(cost));
        recordCash(p, now, -cost, "dirty", "Armory & Weapons", `Upgraded ${def.name} to +${(g.lvl || 0) + 1}`);
        g.lvl = (g.lvl || 0) + 1;
        p.pass.xp = (p.pass.xp || 0) + 8;
        p.season.points = (p.season.points || 0) + 8;
        gainXp(10);
        p.log.unshift({ t: now, msg: `Upgraded ${def.name} to +${g.lvl}! Power increased.`, kind: "good" });
        return { ok: true, result: { lvl: g.lvl } };
      }
      case "sell_gear": {throw new Error("Direct sales are disabled. Use the Smuggler to sell your items.");}
      case "sell_cosmetic": {throw new Error("Direct sales are disabled. Use the Smuggler to sell your items.");}
      case "upgrade": {
        const key = payload.key;
        const up = UPGRADES[key];
        if (!up) throw new Error("Upgrade not found");
        const current = p.upgrades[key] || 0;
        const maxLevel = key === "quarters" ? 5 : up.max;
        if (current >= maxLevel) throw new Error(`Already maxed level (${maxLevel})`);
        let spentAp = 0;
        if (key === "vault") {
          const cost = vaultUpgradeCost(current);
          const payCur: "clean" | "dirty" = BigInt(p.clean || "0") >= BigInt(cost) ? "clean" : "dirty";
          if (BigInt(p[payCur] || "0") < BigInt(cost)) {throw new Error(`Need GH₵${cost.toLocaleString()} cedis to upgrade Vault`);}
          addCash(p, payCur, -BigInt(cost));
          recordCash(p, now, -cost, payCur, "Mansion Upgrade", `Upgraded Vault to Level ${current + 1}`);
          (p as any).vault_actions_count = Number((p as any).vault_actions_count || 0) + 1;
          (p as any).fortifications_count = Number((p as any).fortifications_count || 0) + 1;
        } else {
          const apCost = key === "safehouse" ? 5 : ((up as any).ap_cost || 1);
          if ((p.skill_points || 0) < apCost) {throw new Error(`Need ${apCost} Attribute Point${apCost > 1 ? "s" : ""} for ${up.name}. Level up your Boss to earn more points!`);}
          p.skill_points = (p.skill_points || 0) - apCost;
          spentAp = apCost;
        }
        p.upgrades[key] = current + 1;
        gainXp(12);
        progress("upgrade", 1);
        p.log.unshift({t: now, msg: `Upgraded ${up.name} to Level ${current + 1} (${key === "vault" ? "Cash" : `${spentAp} Attribute Point${spentAp > 1 ? "s" : ""}`})`, kind: "good",});
        return { ok: true, result: { lvl: current + 1, skill_points: p.skill_points } };
      }
      case "hit_rival": {
        const rid = payload.rival || payload.rid;
        const rival = RIVAL_MAP[rid];
        if (!rival) throw new Error("Rival syndicate not found");
        const requestedGeneralId = payload?.generalId ? String(payload.generalId) : undefined;
        const isBossTarget = Boolean(payload?.isBossTarget) || (requestedGeneralId ? parseRivalTierBucketFromGeneralId(requestedGeneralId) === "boss" : false);
        const targetBucket = isBossTarget ? "boss" : requestedGeneralId ? parseRivalTierBucketFromGeneralId(requestedGeneralId) : (payload?.tierBucket === "mid" || payload?.tierBucket === "high" ? payload.tierBucket : "low");
        if (targetBucket === "boss") {
          const gate = getRivalBossUnlockProgress(p, rid);
          if (!gate.bossUnlocked) {
            throw new Error(`Boss locked — defeat ${gate.missingSummary} of ${rival.name} first.`);
          }
        }
        if ((p.rival_cd[rid] || 0) > now) throw new Error("Rival corner is still on alert. Regrouping.");
        const myPower = calcPower(p);
        const myDef = Math.max(10, calcDefence(p));
        const dailyProfile = getRivalDailyProfile(rival, p, now);
        const rivalVariance = 0.9 + Math.random() * 0.2;
        const playerVariance = 0.95 + Math.random() * 0.15;
        const arenaEnemyPower = payload?._arenaManaged && Number(payload?._arenaEnemyPower) > 0 ? Math.round(Number(payload._arenaEnemyPower)) : 0;
        const effectiveRivalPower = arenaEnemyPower > 0 ? arenaEnemyPower : Math.round((dailyProfile.defense * 0.65 + dailyProfile.attack * 0.35) * rivalVariance);
        const effectivePlayerPower = Math.round((myPower * 0.78 + myDef * 0.28) * playerVariance);
        const isArenaDraw = Boolean(payload?._arenaManaged && payload?._arenaDraw);
        const won = payload?._arenaManaged && typeof payload?._arenaWon === "boolean"
          ? Boolean(payload._arenaWon) && !isArenaDraw
          : testForce(p, effectivePlayerPower >= effectiveRivalPower);
        progress("hit", 1);
        (p as any).rival_hits_count = Number((p as any).rival_hits_count || 0) + 1;
        if (!p.rival_raids_by || typeof p.rival_raids_by !== "object") p.rival_raids_by = {};
        p.rival_raids_by[rid] = Number(p.rival_raids_by[rid] || 0) + 1;
        const hitCrew = p.crew.filter((c) => c.assign !== "listed" && !crewOut(c)).sort((a, b) => crewPow(b) - crewPow(a)).slice(0, 3);
        const appliedHeat = heatGain(p, 10 * crewHeatMult(hitCrew), now);
        p.heat = Math.min(100, p.heat + appliedHeat);
        if (isRivalTruced(p, rid, now)) {
          delete p.rival_truces![rid];
          p.grudges[rid] = Math.min(100, (p.grudges[rid] || 0) + 15);
          p.log.unshift({t: now, msg: `TRUCE BROKEN: You struck ${rival.name} while under a peace pact! +15 betrayal grudge.`, kind: "bad",});
        }
        p.grudges[rid] = Math.min(100, (p.grudges[rid] || 0) + 15);
        if (!p.rival_relations) p.rival_relations = {};
        p.rival_relations[rid] = Math.max(0, (p.rival_relations[rid] ?? 50) - 10);
        if (!p.rival_hits_used || typeof p.rival_hits_used !== "object") p.rival_hits_used = {};
        const prevHitsUsed = Math.max(0, Math.floor(Number(p.rival_hits_used[rid] || 0)));
        const nextHitsUsed = prevHitsUsed + 1;
        const cooldownTriggered = nextHitsUsed >= RIVAL_HITS_BEFORE_COOLDOWN;
        if (cooldownTriggered) {p.rival_hits_used[rid] = 0; p.rival_cd[rid] = now + RIVAL_LOCKDOWN_SECONDS;} else {p.rival_hits_used[rid] = nextHitsUsed;}
        const remainingStrikes = cooldownTriggered ? 0 : RIVAL_HITS_BEFORE_COOLDOWN - nextHitsUsed;
        rivalSt(p, rid, now).last_hit = now;
        const isBossOfWeek = RIVALS[Math.floor(now / (7 * 86400)) % RIVALS.length].id === rid;
        const currentGrudge = p.grudges[rid];
        let retaliated = false;
        const ally = RIVAL_MAP[rival.ally_id];
        const lastRaidAtHit = Number((p as any).last_raid_at || 0);
        const snitchedNow = (Number((p as any).snitch_until) || 0) > now;
        if (currentGrudge >= 50 && ally && !isRivalTruced(p, ally.id, now)) {
          p.grudges[ally.id] = Math.min(100, (p.grudges[ally.id] || 0) + 10);
          if (!p.raid && (p.shield_until || 0) <= now && now - lastRaidAtHit >= RIVAL_SOLIDARITY_MIN_COOLDOWN && Math.random() < computeSolidarityRaidChance(currentGrudge, snitchedNow)) {
            retaliated = true;
            const raidGrudge = Math.max(currentGrudge, Math.min(100, Number(p.grudges?.[ally.id] || 0)));
            const raidUnit = pickRivalRaidUnit(p, ally.id, raidGrudge);
            const tierLabel = getRivalTierBucketLabel(raidUnit.tierBucket);
            (p as any).last_raid_at = now;
            p.raid = {
              rival: ally.id,
              start: now,
              resolve_at: now + 50 + radioWarning(p),
              attack: raidUnit.power,
              fortify: 0,
              generalId: raidUnit.generalId,
              generalRank: raidUnit.generalRank,
              rankNumber: raidUnit.rankNumber,
              badgeCode: raidUnit.badgeCode,
              tierBucket: raidUnit.tierBucket,
              taunt: `[MUTUAL DEFENSE PACT · ${tierLabel}] ${raidUnit.generalRank} (${ally.name}): "You assaulted our brothers ${rival.name}! The ${rival.bloc} will tear your compound apart!"`,
            };
            p.log.unshift({t: now, msg: `ALLIANCE SOLIDARITY RAID TRIGGERED! ${ally.name} sent a ${tierLabel} squad (${raidUnit.generalRank}) to retaliate for ${rival.name}! Raid hits in 50s.`, kind: "bad",});
          }
        }
        if (won) {
          const bossUnlockProgress = !payload?._arenaManaged ? recordRivalTierDefeat(p, rid, targetBucket) : getRivalBossUnlockProgress(p, rid);
          let loot = Math.floor((effectiveRivalPower * 18 + p.level * 100) * (dailyProfile.lootMult || 1));
          if (isBossOfWeek) {loot *= 2;}
          if (hitCrew.some((c) => hasTrait(c, "gold_hound"))) loot = Math.floor(loot * (1 + TRAIT_FX.gold_hound_loot));
          const rivalLootBonus = activeTier2Effects(p, now).rivalLootBonus;
          if (rivalLootBonus > 0) loot = Math.floor(loot * (1 + rivalLootBonus));
          addCash(p, "dirty", BigInt(loot));
          addStoryDirtyEarned(p, Number(loot));
          recordCash(p, now, Number(loot), "dirty", "Fights & rivals", "Rival hit loot");
          p.lifetime = (BigInt(p.lifetime) + BigInt(loot)).toString();
          gainXp(isBossOfWeek ? 45 : 20);
          const retaken = releaseAssets(p, rid, now);
          { const st = rivalSt(p, rid, now); st.growth = Math.round((st.growth || 0) * 0.9 * 1000) / 1000; }
          const cityDmg = cityDamage(p, effectivePlayerPower * 20 * (lgs(p).city?.boss === rid ? 2 : 1), "hit", now);
          bestsInc(p, "hits_won");
          p.season.points += isBossOfWeek ? 50 : 25;
          let dropName = "";
          const dropChance = isBossOfWeek ? 0.6 : 0.32;
          if (Math.random() < dropChance) {
            const maxDropTier = Math.min(8, Math.max(2, getRivalTierFromPower(effectiveRivalPower).rankNumber + 1));
            const tieredPool = GEAR.filter((g) => Number(g.tier || 1) <= maxDropTier);
            const pool = tieredPool.length > 0 ? tieredPool : GEAR;
            const drop = pool[Math.floor(Math.random() * pool.length)];
            grantGear(p, drop.id, "reward");
            dropName = drop.name;
          }
          p.log.unshift({
            t: now,
            msg: `Hit landed on ${rival.name}! Defeated their crew (Your Pow: ${effectivePlayerPower} vs ${effectiveRivalPower}). Seized GH₵${loot.toLocaleString()} dirty cash${isBossOfWeek ? " (2x Boss of Week Bonus!)" : ""}.${dropName ? ` Loot drop: ${dropName}!` : ""}`,
            kind: "good",
          });
          const battle = makeBattle(p, now, {
            kind: "hit", won: true, title: `Hit on ${rival.name}`,
            us: { power: effectivePlayerPower }, them: { name: rival.name, boss: rival.boss, power: effectiveRivalPower },
            loot, lost: 0, heat: appliedHeat, damage: {}, drop: dropName || undefined,
            notes: [isBossOfWeek ? "Boss of the Week: 2x loot" : "", retaliated ? `${ally?.name} launched a solidarity raid` : "", retaken.length ? `Turf retaken: ${retaken.join(", ")}` : "", cityDmg ? `City boss −${cityDmg.toLocaleString()} HP` : ""].filter(Boolean),
          });
          return {
            ok: true,
            result: {
              battle,
              won: true,
              loot,
              drop: dropName,
              bossOfWeek: isBossOfWeek,
              retaliated,
              playerPower: effectivePlayerPower,
              rivalPower: effectiveRivalPower,
              remainingStrikes,
              maxStrikes: RIVAL_HITS_BEFORE_COOLDOWN,
              cooldownTriggered,
              tierBucket: targetBucket,
              bossUnlockProgress,
            },
          };
        } else {
          let enemyPowerSurge: EnemyPowerSurge | null = null;
          if (!payload?._arenaManaged) {
            enemyPowerSurge = rollEnemyLossPowerSurge(
              p,
              {
                kind: "hit_rival",
                rivalId: rid,
                generalId: payload?.generalId ? String(payload.generalId) : undefined,
                enemyName: payload?.generalName ? String(payload.generalName) : getActiveRivalBoss(p, rival).name,
                enemyPower: effectiveRivalPower,
                syndicateName: rival.name,
                rngRoll: payload?.surgeRoll,
                gainRoll: payload?.surgeGainRoll,
              },
              now
            );
          }
          p.log.unshift({
            t: now,
            msg: isArenaDraw
              ? `Standoff with ${rival.name} (${effectivePlayerPower} vs ${effectiveRivalPower}) — both squads disengaged.`
              : `Clashed with ${rival.name}! Their squad was too heavy (Your Pow: ${effectivePlayerPower} vs ${effectiveRivalPower}). Retreated under fire.`,
            kind: isArenaDraw ? "info" : "bad",
          });
          const battle = makeBattle(p, now, {
            kind: "hit", won: false, title: `Hit on ${rival.name}`,
            us: { power: effectivePlayerPower }, them: { name: rival.name, boss: rival.boss, power: effectiveRivalPower },
            loot: 0, lost: 0, heat: appliedHeat, damage: {},
            notes: [isArenaDraw ? "Standoff draw" : "", retaliated ? `${ally?.name} launched a solidarity raid` : ""].filter(Boolean),
          });
          return {
            ok: true,
            result: {
              battle,
              won: false,
              isDraw: isArenaDraw,
              retaliated,
              playerPower: effectivePlayerPower,
              rivalPower: effectiveRivalPower,
              remainingStrikes,
              maxStrikes: RIVAL_HITS_BEFORE_COOLDOWN,
              cooldownTriggered,
              enemyPowerSurge: enemyPowerSurge || undefined,
            },
          };
        }
      }
      case "claim_elite_bounty": {
        const won = Boolean(payload?.won);
        const isDraw = Boolean(payload?.isDraw);
        const bossId = payload?.bossId ? String(payload.bossId) : undefined;
        const bossName = String(payload?.bossName || "Elite Archrival");
        const weaponId = String(payload?.weaponId || "");
        const dirtyReward = Math.max(0, Math.round(Number(payload?.dirtyReward || 180000)));
        const cleanReward = Math.max(0, Math.round(Number(payload?.cleanReward || 45000)));
        const weaponDef = weaponId ? GEAR_MAP[weaponId] : null;
        const fighterId = payload?.fighterId && payload.fighterId !== "boss" ? String(payload.fighterId) : null;
        const isLethalPlayer = Boolean(payload?.playerDied) || (payload?.playerHp !== undefined && payload?.playerHp !== null && Number.isFinite(Number(payload.playerHp)) && Number(payload.playerHp) <= 0);
        const isLethalCpu = Boolean(payload?.cpuKilled) || (payload?.cpuHp !== undefined && payload?.cpuHp !== null && Number.isFinite(Number(payload.cpuHp)) && Number(payload.cpuHp) <= 0);
        let fallenCrew: any = null;
        if (fighterId && isLethalPlayer) {
          fallenCrew = applyCrewPermadeath(p, fighterId, bossName, now, unassignEverywhere, {bossId, rivalId: payload?.rivalId ? String(payload.rivalId) : undefined, reason: `Elite Archrival Contract (${bossName})`,});
        } else if (fighterId && payload?.playerHp !== undefined && payload?.playerHp !== null) {
          applyCrewPostFightHp(p, fighterId, Number(payload.playerHp), {killedBy: bossName, now, bossId, rivalId: payload?.rivalId ? String(payload.rivalId) : undefined, reason: `Elite Archrival Contract (${bossName})`,});
        }
        let successor: any = null;
        if (isLethalCpu && bossId) {
          successor = promoteArchrivalSuccessor(
            p,
            {kind: "claim_elite_bounty", bossId, rivalId: payload?.rivalId ? String(payload.rivalId) : undefined, enemyName: bossName, enemyPower: Number(payload?.enemyPower || 0) || undefined, suppressAvengeBounty: isDraw,},
            now
          );
          if (!isDraw && successor?.avengeBounty > 0) {
            addCash(p, "dirty", BigInt(successor.avengeBounty));
            addStoryDirtyEarned(p, successor.avengeBounty);
            recordCash(p, now, successor.avengeBounty, "dirty", "Archrival Blood Debt", `Avenged ${successor.avengedCrewNames.join(", ")}`);
          }
        }
        if (won) {
          addCash(p, "dirty", BigInt(dirtyReward));
          addStoryDirtyEarned(p, dirtyReward);
          recordCash(p, now, dirtyReward, "dirty", "Fights & rivals", `Daily Elite Contract: ${bossName}`);
          let totalClean = cleanReward;
          let dropName = "";
          let alreadyOwned = false;
          if (weaponDef) {
            const hasWeapon = (p.gear || []).some((g) => g?.id === weaponDef.id);
            if (!hasWeapon) {grantGear(p, weaponDef.id, "elite_bounty"); dropName = weaponDef.name;} else {
              alreadyOwned = true;
              totalClean += 35000;
              dropName = `${weaponDef.name} (Owned · +GH₵35,000 Clean)`;
            }
          }
          if (totalClean > 0) {addCash(p, "clean", BigInt(totalClean)); recordCash(p, now, totalClean, "clean", "Fights & rivals", `Daily Elite Contract Bonus: ${bossName}`);}
          const totalDirty = dirtyReward + Number(successor?.avengeBounty || 0);
          p.lifetime = (BigInt(p.lifetime || "0") + BigInt(totalDirty + totalClean)).toString();
          gainXp(90);
          bestsInc(p, "hits_won");
          if (p.season) p.season.points = Number(p.season.points || 0) + 120;
          p.log.unshift({
            t: now,
            msg: `Daily Elite Contract claimed! Defeated ${bossName} for GH₵${totalDirty.toLocaleString()} dirty + GH₵${totalClean.toLocaleString()} clean${dropName ? ` · Cosmetic Weapon: ${dropName}` : ""}.`,
            kind: "good",
          });
          return {
            ok: true,
            result: {
              won: true,
              isDraw: false,
              loot: totalDirty,
              cleanLoot: totalClean,
              drop: dropName || undefined,
              weaponId: weaponDef?.id || undefined,
              alreadyOwned,
              playerDied: Boolean(fallenCrew),
              permadeath: fallenCrew || undefined,
              fallenCrew: fallenCrew || undefined,
              successor: successor || undefined,
              avengeBounty: successor?.avengeBounty || 0,
            },
          };
        }
        if (isDraw) {
          p.log.unshift({
            t: now,
            msg: fallenCrew && successor
              ? `Mutual KO vs ${bossName}! Both ${fallenCrew.name} and ${bossName} fell at 0 HP — no rewards added or deducted.`
              : fallenCrew
                ? `Mutual elimination vs ${bossName}! ${fallenCrew.name} was killed in action (0 HP) — no rewards added or deducted.`
                : `Daily Elite Contract standoff vs ${bossName}. Both kept remaining HP — no rewards added or deducted.`,
            kind: fallenCrew ? "bad" : "info",
          });
          return {
            ok: true,
            result: {
              won: false,
              isDraw: true,
              loot: 0,
              cleanLoot: 0,
              lost: 0,
              playerDied: Boolean(fallenCrew),
              permadeath: fallenCrew || undefined,
              fallenCrew: fallenCrew || undefined,
              successor: successor || undefined,
              avengeBounty: 0,
            },
          };
        }
        const enemyPowerSurge = rollEnemyLossPowerSurge(
          p,
          {
            kind: "claim_elite_bounty",
            bossId,
            rivalId: payload?.rivalId ? String(payload.rivalId) : undefined,
            enemyName: bossName,
            enemyPower: Number(payload?.enemyPower || 0) || undefined,
            rngRoll: payload?.surgeRoll,
            gainRoll: payload?.surgeGainRoll,
          },
          now
        );
        if (fallenCrew) {
          return {
            ok: true,
            result: {
              won: false,
              isDraw: false,
              loot: 0,
              cleanLoot: 0,
              playerDied: true,
              permadeath: fallenCrew,
              fallenCrew,
              arrested: [],
              injuries: [],
              successor: successor || undefined,
              enemyPowerSurge: enemyPowerSurge || undefined,
            },
          };
        }
        const rawPow = Number(payload?.enemyPower || 0);
        const inferredTier = rawPow >= 445 ? 4 : rawPow >= 405 ? 3 : rawPow >= 365 ? 2 : 1;
        const contractTier = Math.max(1, Math.min(4, Math.round(Number(payload?.tier || inferredTier))));
        const arrestDurSec = getPoliceArrestDurationSec(contractTier, 4);
        const arrestHours = Math.round(arrestDurSec / 3600);
        const activeCrew = (p.crew || []).filter((c) => c.assign !== "listed" && !c.injury && !(c.injured_until && c.injured_until > now));
        const target = fighterId ? (p.crew || []).find((c) => c.id === fighterId) || activeCrew[0] : activeCrew[0];
        const arrestedList: Array<{ id: string; name: string; hours: number; tier: number; release_at: number; cell_id: string; cell_number: number; unskippable: boolean }> = [];
        if (target) {
          const arr = arrestCrew(p, target, arrestDurSec, `Failed Tier ${contractTier} Elite Contract vs ${bossName}`, now, contractTier, { unskippable: true });
          if (arr) {arrestedList.push({id: arr.id, name: arr.name, hours: arrestHours, tier: contractTier, release_at: arr.release_at, cell_id: arr.cell_id, cell_number: arr.cell_number, unskippable: true,});}
        } else {
          p.arrested_until = Math.max(Number(p.arrested_until || 0), now + arrestDurSec);
          p.log.unshift({t: now, msg: `POLICE ARREST: Boss arrested for ${arrestHours}h after Failed Tier ${contractTier} Elite Contract vs ${bossName}.`, kind: "bad",});
        }
        return {
          ok: true,
          result: {won: false, isDraw: false, loot: 0, cleanLoot: 0, tier: contractTier, arrestHours, arrested: arrestedList, injuries: (p as any)._inj || [], enemyPowerSurge: enemyPowerSurge || undefined,},
        };
      }
      case "truce_rival": {
        const rid = payload.rival || payload.rid;
        const rival = RIVAL_MAP[rid];
        if (!rival) throw new Error("Rival syndicate not found");
        const currentGrudge = p.grudges[rid] || 0;
        const holdsTurf = Object.values(synState(p).seized).includes(rid);
        const hasIncomingRaid = p.raid?.rival === rid || (payload.kind === "treaty" && p.raid?.rival === rival.ally_id);
        const kind = payload.kind || "gift";
        if (currentGrudge <= 0 && !holdsTurf && !hasIncomingRaid && isRivalTruced(p, rid, now)) {throw new Error(`${rival.name} is already under an active peace truce.`);}
        if (!p.rival_truces || typeof p.rival_truces !== "object") p.rival_truces = {};
        if (kind === "treaty") {
          const costClean = Math.floor(5500 + currentGrudge * 140);
          if (BigInt(p.clean) < BigInt(costClean)) {throw new Error(`Need GH₵${costClean.toLocaleString()} clean cedis for official diplomatic peace treaty`);}
          addCash(p, "clean", -BigInt(costClean));
          recordCash(p, now, -costClean, "clean", "Rival Truce", `Peace treaty with ${rival.name}`);
          p.grudges[rid] = Math.max(0, currentGrudge - 50);
          if (!p.rival_relations) p.rival_relations = {};
          p.rival_relations[rid] = Math.min(100, (p.rival_relations[rid] ?? 50) + 30);
          p.rival_truces[rid] = Math.max(Number(p.rival_truces[rid] || 0), now + 24 * 3600);
          releaseAssets(p, rid, now);
          rivalSt(p, rid, now).last_hit = now;
          if (rival.ally_id) {
            if (p.grudges[rival.ally_id]) {p.grudges[rival.ally_id] = Math.max(0, p.grudges[rival.ally_id] - 25);}
            p.rival_truces[rival.ally_id] = Math.max(Number(p.rival_truces[rival.ally_id] || 0), now + 12 * 3600);
          }
          if (p.raid && (p.raid.rival === rid || p.raid.rival === rival.ally_id)) {p.raid = null;}
          p.log.unshift({t: now, msg: `Signed 24h Peace Treaty with ${rival.name} (GH₵${costClean.toLocaleString()} clean). Grudge dropped to ${p.grudges[rid]}/100 & bloc ally truce secured!`, kind: "good",});
        } else {
          const costDirty = Math.floor(2500 + currentGrudge * 80);
          if (BigInt(p.dirty) < BigInt(costDirty)) {throw new Error(`Need GH₵${costDirty.toLocaleString()} dirty cedis for street peace gift`);}
          addCash(p, "dirty", -BigInt(costDirty));
          recordCash(p, now, -costDirty, "dirty", "Rival Truce", `Peace offering to ${rival.name}`);
          p.grudges[rid] = Math.max(0, currentGrudge - 25);
          if (!p.rival_relations) p.rival_relations = {};
          p.rival_relations[rid] = Math.min(100, (p.rival_relations[rid] ?? 50) + 15);
          p.rival_truces[rid] = Math.max(Number(p.rival_truces[rid] || 0), now + 12 * 3600);
          rivalSt(p, rid, now).last_hit = now;
          if (p.raid && p.raid.rival === rid) {p.raid = null;}
          p.log.unshift({t: now, msg: `Secured 12h Street Truce with ${rival.name} (GH₵${costDirty.toLocaleString()} dirty). Grudge lowered to ${p.grudges[rid]}/100.`, kind: "good",});
        }
        return {ok: true, result: {grudge: p.grudges[rid], relationship: p.rival_relations?.[rid], truceUntil: p.rival_truces[rid],},};
      }
      case "rival_player_op": {
        const rid = String(payload?.rival || payload?.rid || "");
        const rival = RIVAL_MAP[rid];
        if (!rival) throw new Error("Rival syndicate not found");
        const op = String(payload?.op || "recon");
        if (!["recon", "provoke", "parley"].includes(op)) throw new Error("Invalid rival operation");
        if (!p.rival_op_cd || typeof p.rival_op_cd !== "object") p.rival_op_cd = {};
        const cdUntil = Number(p.rival_op_cd[rid] || 0);
        if (cdUntil > now) {
          throw new Error(`Op team cooling down (${Math.ceil((cdUntil - now) / 60)}m left for ${rival.name})`);
        }
        const lvl = Math.max(1, Number(p.level || 1));
        if (op === "recon") {
          const fee = Math.floor(1200 + lvl * 150);
          if (BigInt(p.clean) < BigInt(fee)) throw new Error(`Need GH₵${fee.toLocaleString()} clean cash for Intel Recon`);
          addCash(p, "clean", -BigInt(fee));
          recordCash(p, now, -fee, "clean", "Rival Intel", `Recon op against ${rival.name}`);
          p.rival_op_cd[rid] = now + 600;
          const hitScore = Math.random() < 0.65;
          if (hitScore) {
            const loot = Math.round(fee * (2.2 + Math.random() * 1.1) / 50) * 50;
            addCash(p, "dirty", BigInt(loot));
            addStoryDirtyEarned(p, loot);
            recordCash(p, now, loot, "dirty", "Rival Intel", `Intel drop raided from ${rival.name}`);
            if (p.prestige) p.prestige.respect = Math.round(((p.prestige.respect || 0) + 0.12) * 100) / 100;
            p.heat = Math.max(0, (p.heat || 0) - 4);
            p.log.unshift({ t: now, msg: `Intel Recon on ${rival.name} scored GH₵${loot.toLocaleString()} dirty from an unguarded drop! (−4 Heat)`, kind: "good" });
            return { ok: true, result: { op, hitScore: true, fee, loot, heatDelta: -4 } };
          }
          if (!p.counter_raid_windows) p.counter_raid_windows = {};
          p.counter_raid_windows[rid] = Math.max(Number(p.counter_raid_windows[rid] || 0), now + 2 * 3600);
          p.grudges[rid] = Math.max(0, (p.grudges[rid] || 0) - 4);
          p.log.unshift({ t: now, msg: `Recon mapped ${rival.name}'s perimeter! Counter-Raid Blitz window unlocked for 2h (Grudge −4).`, kind: "info" });
          return { ok: true, result: { op, hitScore: false, fee, counterWindow: true } };
        }
        if (op === "provoke") {
          if (p.archrival_event) throw new Error("Resolve your active rival event first");
          const ev = makeRivalEvent(p, now, Math.random, undefined, rid);
          if (!ev) throw new Error("Could not trigger rival event right now");
          ev.source = "player_op";
          p.archrival_event = ev;
          p.rival_op_cd[rid] = now + 600;
          p.grudges[rid] = Math.min(100, (p.grudges[rid] || 0) + 10);
          logRivalEvent(p, ev, now, {});
          p.log.unshift({ t: now, msg: `You baited ${rival.name} into action! Active event: ${ev.title}.`, kind: "bad" });
          return { ok: true, result: { op, eventId: ev.id, eventType: ev.type, title: ev.title } };
        }
        // parley
        if (p.archrival_event) throw new Error("Resolve your active rival event first");
        const parleyFee = Math.floor(800 + lvl * 100);
        if (BigInt(p.clean) < BigInt(parleyFee)) throw new Error(`Need GH₵${parleyFee.toLocaleString()} clean cash to send a parley envoy`);
        addCash(p, "clean", -BigInt(parleyFee));
        recordCash(p, now, -parleyFee, "clean", "Rival Diplomacy", `Sent parley envoy to ${rival.name}`);
        const ev = makeRivalEvent(p, now, Math.random, "turf_ceasefire", rid);
        if (!ev) throw new Error("Could not open parley right now");
        ev.source = "player_op";
        p.archrival_event = ev;
        p.rival_op_cd[rid] = now + 600;
        logRivalEvent(p, ev, now, {});
        p.log.unshift({ t: now, msg: `Parley envoy reached ${rival.name} (GH₵${parleyFee.toLocaleString()} clean). Ready to sign truce or double-cross.`, kind: "info" });
        return { ok: true, result: { op, fee: parleyFee, eventId: ev.id, eventType: ev.type } };
      }
      case "compound_visitor_action": {
        const slotKey = String(payload?.slotKey || "").trim();
        const opKey = String(payload?.opKey || "compound").trim();
        const actionId = String(payload?.actionId || "");
        const plotId = payload?.plotId !== undefined && payload?.plotId !== null ? Number(payload.plotId) : undefined;
        const frontId = payload?.frontId ? String(payload.frontId) : undefined;
        if (!slotKey || !["serve_customer", "accept_delivery", "chase_scout", "handle_patrol"].includes(actionId)) {
          throw new Error("Invalid compound visitor action");
        }
        const slotMatch = /^([a-zA-Z0-9_-]{1,48}):(\d+)$/.exec(slotKey);
        if (!slotMatch || slotMatch[1] === "__proto__" || slotMatch[1] === "constructor" || slotMatch[1] === "prototype") {
          throw new Error("Invalid visitor slot");
        }
        const slotNum = Number(slotMatch[2]);
        const curSlot = Math.floor(now / 45);
        if (!Number.isFinite(slotNum) || Math.abs(slotNum - curSlot) > 1) {
          throw new Error("Visitor has already left");
        }
        if (Number(p.compound_visit_last || 0) > now - 20) {
          throw new Error("Wait a moment before handling another visitor");
        }
        if (!p.compound_visit_cd || typeof p.compound_visit_cd !== "object") p.compound_visit_cd = {};
        if (Number(p.compound_visit_cd[slotKey] || 0) > now) {
          throw new Error("Already handled this visitor");
        }
        p.compound_visit_cd[slotKey] = now + 90;
        p.compound_visit_last = now;
        // Keep map compact
        const keys = Object.keys(p.compound_visit_cd);
        if (keys.length > 40) {
          for (const k of keys) {
            if (Number(p.compound_visit_cd[k] || 0) <= now) delete p.compound_visit_cd[k];
          }
        }
        const lvl = Math.max(1, Number(p.level || 1));
        if (actionId === "serve_customer") {
          const tip = Math.round((180 + lvl * 28) / 10) * 10;
          addCash(p, "clean", BigInt(tip));
          recordCash(p, now, tip, "clean", "Operations", `VIP buyer tip at ${opKey}`);
          p.log.unshift({ t: now, msg: `Served VIP buyer at ${opKey} for +GH₵${tip.toLocaleString()} clean cash tip.`, kind: "good" });
          return { ok: true, result: { actionId, reward: tip, currency: "clean" } };
        }
        if (actionId === "accept_delivery") {
          let boosted = false;
          if (plotId !== undefined && Number.isFinite(plotId)) {
            const pl = (p.player_plots || []).find((x: any) => x.plotID === plotId);
            if (pl?.hustleID) {
              if (!p.hustle_condition) p.hustle_condition = {};
              const cur = Number(p.hustle_condition[pl.hustleID] ?? 100);
              if (cur < 100) {
                p.hustle_condition[pl.hustleID] = Math.min(100, cur + 8);
                boosted = true;
              }
            }
          } else if (frontId && p.fronts?.[frontId]) {
            if (!p.front_condition) p.front_condition = {};
            const cur = Number(p.front_condition[frontId] ?? 100);
            if (cur < 100) {
              p.front_condition[frontId] = Math.min(100, cur + 8);
              boosted = true;
            }
          }
          const bonus = boosted ? 0 : Math.round((160 + lvl * 22) / 10) * 10;
          if (bonus > 0) {
            addCash(p, "dirty", BigInt(bonus));
            addStoryDirtyEarned(p, bonus);
            recordCash(p, now, bonus, "dirty", "Operations", `Courier surplus at ${opKey}`);
          }
          p.log.unshift({
            t: now,
            msg: boosted
              ? `Delivery unpacked at ${opKey} (+8% condition restored).`
              : `Delivery surplus flipped at ${opKey} (+GH₵${bonus.toLocaleString()} dirty).`,
            kind: "good",
          });
          return { ok: true, result: { actionId, boosted, reward: bonus } };
        }
        if (actionId === "chase_scout") {
          const loot = Math.round((150 + lvl * 25) / 10) * 10;
          addCash(p, "dirty", BigInt(loot));
          addStoryDirtyEarned(p, loot);
          recordCash(p, now, loot, "dirty", "Operations", `Shook down rival scout at ${opKey}`);
          if (p.prestige) p.prestige.respect = Math.round(((p.prestige.respect || 0) + 0.06) * 100) / 100;
          const topRival = RIVALS[Math.floor(Math.random() * RIVALS.length)]?.id;
          if (topRival) p.grudges[topRival] = Math.min(100, (p.grudges[topRival] || 0) + 3);
          p.log.unshift({ t: now, msg: `Chased a rival scout out of ${opKey}! Pocketed GH₵${loot.toLocaleString()} dirty (+0.06 Respect).`, kind: "good" });
          return { ok: true, result: { actionId, reward: loot, respect: 0.06 } };
        }
        // handle_patrol
        const curHeat = Number(p.heat || 0);
        if (curHeat < 20) {
          p.log.unshift({ t: now, msg: `Waved off a routine patrol outside ${opKey}. Clean storefront kept things quiet.`, kind: "info" });
          return { ok: true, result: { actionId, fee: 0, heatDrop: 0 } };
        }
        const fee = Math.max(150, Math.round(computeBribeCost(p, now) * 0.25 / 10) * 10);
        if (BigInt(p.clean) < BigInt(fee)) throw new Error(`Need GH₵${fee.toLocaleString()} clean cash to cool off the patrol`);
        addCash(p, "clean", -BigInt(fee));
        recordCash(p, now, -fee, "clean", "Police Bribes", `Side-street patrol tip at ${opKey}`);
        p.heat = Math.max(0, curHeat - 4);
        p.log.unshift({ t: now, msg: `Slipped GH₵${fee.toLocaleString()} clean to patrol outside ${opKey}. Heat dropped −4.`, kind: "good" });
        return { ok: true, result: { actionId, fee, heatDrop: 4 } };
      }
      case "defend_turf_threat": {
        const rid = payload?.rival || payload?.rid;
        const rival = RIVAL_MAP[rid];
        if (!rival) throw new Error("Rival syndicate not found");
        const activeRivalBoss = getActiveRivalBoss(p, rival).name;
        const dailyProfile = getRivalDailyProfile(rival, p, now);
        const effRivalPow = Math.round(dailyProfile.attack * 0.55 + dailyProfile.defense * 0.45);
        const effPlayerPow = Math.round(calcDefence(p) * 0.65 + calcPower(p) * 0.45);
        const won = payload?.won !== undefined ? Boolean(payload.won) : testForce(p, effPlayerPow >= effRivalPow);
        const isDraw = Boolean(payload?.isDraw);
        const fighterId = payload?.fighterId && payload.fighterId !== "boss" ? String(payload.fighterId) : null;
        const isLethalPlayer = Boolean(payload?.playerDied) || (payload?.playerHp !== undefined && payload?.playerHp !== null && Number.isFinite(Number(payload.playerHp)) && Number(payload.playerHp) <= 0);
        const isLethalCpu = Boolean(payload?.cpuKilled) || (payload?.cpuHp !== undefined && payload?.cpuHp !== null && Number.isFinite(Number(payload.cpuHp)) && Number(payload.cpuHp) <= 0);
        let fallenCrew: any = null;
        if (fighterId && isLethalPlayer) {fallenCrew = applyCrewPermadeath(p, fighterId, activeRivalBoss || rival.name, now, unassignEverywhere, {rivalId: rid, reason: `Turf Defense vs ${rival.name}`,});} else if (fighterId && payload?.playerHp !== undefined && payload?.playerHp !== null) {
          applyCrewPostFightHp(p, fighterId, Number(payload.playerHp), {killedBy: activeRivalBoss || rival.name, now, rivalId: rid, reason: `Turf Defense vs ${rival.name}`,});
        }
        let successor: any = null;
        if (isLethalCpu) {
          successor = promoteArchrivalSuccessor(
            p,
            {kind: "defend_turf_threat", rivalId: rid, enemyName: activeRivalBoss || rival.name, enemyPower: Number(payload?.enemyPower || effRivalPow) || undefined, syndicateName: rival.name, suppressAvengeBounty: isDraw,},
            now
          );
          if (!isDraw && successor?.avengeBounty > 0) {
            addCash(p, "dirty", BigInt(successor.avengeBounty));
            addStoryDirtyEarned(p, successor.avengeBounty);
            recordCash(p, now, successor.avengeBounty, "dirty", "Archrival Blood Debt", `Avenged ${successor.avengedCrewNames.join(", ")}`);
          }
        }
        rivalSt(p, rid, now).last_hit = now;
        if (isRivalTruced(p, rid, now)) {delete p.rival_truces![rid];}
        if (won) {
          const bounty = Math.floor(effRivalPow * 16 + (p.level || 1) * 90);
          const totalLoot = bounty + Number(successor?.avengeBounty || 0);
          addCash(p, "dirty", BigInt(bounty));
          addStoryDirtyEarned(p, bounty);
          recordCash(p, now, bounty, "dirty", "Turf Defense", `Repelled encroachment by ${rival.name}`);
          p.grudges[rid] = Math.max(0, (p.grudges[rid] || 0) - 10);
          const retaken = releaseAssets(p, rid, now);
          const heatAdd = heatGain(p, 6, now);
          p.heat = Math.min(100, (p.heat || 0) + heatAdd);
          bestsInc(p, "hits_won");
          gainXp(25);
          p.log.unshift({t: now, msg: `TURF DEFENDED! Drove ${rival.name} out of your district (+GH₵${totalLoot.toLocaleString()} dirty${retaken.length ? `, reclaimed ${retaken.join(", ")}` : ""}).`, kind: "good",});
          return {
            ok: true,
            result: {
              won: true,
              isDraw: false,
              loot: totalLoot,
              retaken,
              playerDied: Boolean(fallenCrew),
              permadeath: fallenCrew || undefined,
              fallenCrew: fallenCrew || undefined,
              successor: successor || undefined,
              avengeBounty: successor?.avengeBounty || 0,
            },
          };
        }
        if (isDraw) {
          p.log.unshift({
            t: now,
            msg: fallenCrew && successor
              ? `Turf mutual KO vs ${rival.name}! Both ${fallenCrew.name} and ${activeRivalBoss || rival.name} fell at 0 HP — no rewards added or deducted.`
              : fallenCrew
                ? `Turf clash mutual elimination vs ${rival.name}! ${fallenCrew.name} was killed in action (0 HP) — no rewards added or deducted.`
                : `Turf skirmish vs ${rival.name} ended in a standoff — both kept remaining HP with no rewards added or deducted.`,
            kind: fallenCrew ? "bad" : "info",
          });
          return {
            ok: true,
            result: {
              won: false,
              isDraw: true,
              loot: 0,
              lost: 0,
              retaken: [],
              playerDied: Boolean(fallenCrew),
              permadeath: fallenCrew || undefined,
              fallenCrew: fallenCrew || undefined,
              successor: successor || undefined,
              avengeBounty: 0,
            },
          };
        }
        const heatSpike = heatGain(p, 14, now);
        p.heat = Math.min(100, (p.heat || 0) + heatSpike);
        const activeCrew = (p.crew || []).filter((c) => !c.merc && c.assign !== "listed" && !crewOut(c));
        const fighter = !fallenCrew ? ((fighterId ? activeCrew.find((c) => c.id === fighterId) : null) || activeCrew[0] || null) : null;
        const sev = Number(payload?.playerHp || 0) <= 82 ? 2 : 1;
        if (fighter) {injureCrew(p, fighter, sev, `Turf defense vs ${rival.name}`, now, "CLINIC");}
        if (p.heat >= 100) triggerArrest(p, now);
        const enemyPowerSurge = rollEnemyLossPowerSurge(
          p,
          {
            kind: "defend_turf_threat",
            rivalId: rid,
            generalId: payload?.generalId ? String(payload.generalId) : undefined,
            enemyName: payload?.generalName ? String(payload.generalName) : activeRivalBoss || rival.name,
            enemyPower: Number(payload?.enemyPower || effRivalPow) || undefined,
            syndicateName: rival.name,
            rngRoll: payload?.surgeRoll,
            gainRoll: payload?.surgeGainRoll,
          },
          now
        );
        p.log.unshift({
          t: now,
          msg: fallenCrew
            ? `Turf skirmish fatal! ${fallenCrew.name} was killed in action (0 HP) by ${rival.name} (+${heatSpike} heat).`
            : `Turf skirmish repelled by ${rival.name}! +${heatSpike} heat${fighter ? `, ${fighter.name} sent to Clinic` : ""}.`,
          kind: "bad",
        });
        return {
          ok: true,
          result: {
            won: false,
            isDraw: false,
            loot: 0,
            retaken: [],
            injuredCrew: fighter?.name || null,
            playerDied: Boolean(fallenCrew),
            permadeath: fallenCrew || undefined,
            fallenCrew: fallenCrew || undefined,
            successor: successor || undefined,
            enemyPowerSurge: enemyPowerSurge || undefined,
          },
        };
      }
      case "rival_launder": {
        const rid = payload.rival || payload.rid;
        const rival = RIVAL_MAP[rid];
        if (!rival) throw new Error("Rival syndicate not found");
        const dk = dayKey(now);
        if (!p.rival_launder_day || p.rival_launder_day.day !== dk) {p.rival_launder_day = {day: dk, active_syndicates: pickDailyLaunderRivals(RIVALS.map((r) => r.id), 3), used: {},};}
        if (!p.rival_launder_day.active_syndicates?.includes(rid)) {throw new Error(`${rival.name} is not taking money laundering drops today. Only 3 rival syndicates offer laundering per day.`);}
        if (p.rival_launder_day.used?.[rid]) {throw new Error(`${rival.name} has already laundered dirty cash for you today. Each rival syndicate can only launder once per day. Return tomorrow!`);}
        const amt = Math.floor(Number(payload.amount));
        if (!Number.isFinite(amt) || amt <= 0) throw new Error("Enter a valid amount to launder");
        const cap = p.rival_launder_caps?.[rid] || 5000;
        if (amt > cap) throw new Error(`${rival.name} will only take up to GH₵${cap.toLocaleString()} dirty cash per day`);
        if (BigInt(p.dirty) < BigInt(amt)) throw new Error(`Not enough dirty cash (have GH₵${Number(p.dirty).toLocaleString()})`);
        const rel = p.rival_relations?.[rid] ?? 50;
        const grudge = p.grudges?.[rid] ?? 0;
        const commRate = calcRivalCommission(RIVAL_LAUNDER_BASE_COMMISSION, rel, grudge);
        const cut = Math.round(amt * commRate);
        const cleanGot = amt - cut;
        addCash(p, "dirty", -BigInt(amt));
        recordCash(p, now, -amt, "dirty", "Rival Laundering", `Sent to ${rival.name}`);
        addCash(p, "clean", BigInt(cleanGot));
        recordCash(p, now, cleanGot, "clean", "Rival Laundering", `Clean payout from ${rival.name} (${Math.round((1 - commRate) * 100)}% return)`);
        if (!p.rival_relations) p.rival_relations = {};
        p.rival_relations[rid] = Math.min(100, (p.rival_relations[rid] ?? 50) + 3);
        const rolledGrudge = Math.random() < 0.80;
        if (rolledGrudge) {
          p.grudges[rid] = Math.min(100, (p.grudges[rid] || 0) + 30);
          p.log.unshift({t: now, msg: `RIVAL SUSPICION: ${rival.name} suspects you are using their channels to mask your empyr expansion! +30 Grudge added (${p.grudges[rid]}/100).`, kind: "bad",});
        }
        p.rival_launder_day.used[rid] = true;
        progress("launder", 1);
        (p as any).clean_laundered_earned = Number((p as any).clean_laundered_earned || 0) + cleanGot;
        addStoryCleanEarned(p, cleanGot);
        (p as any).wash_batches = Number((p as any).wash_batches || 0) + 1;
        (p as any).laundering_batches_completed = Number((p as any).laundering_batches_completed || 0) + 1;
        gainXp(Math.max(5, Math.floor(cleanGot / 500)));
        p.log.unshift({
          t: now,
          msg: `${rival.name} laundered GH₵${amt.toLocaleString()} dirty cash -> GH₵${cleanGot.toLocaleString()} clean (cut: ${Math.round(commRate * 100)}%). Daily quota completed. Relationship +3.${rolledGrudge ? " (+30 Grudge from suspicion!)" : ""}`,
          kind: "good",
        });
        return {ok: true, result: {rival: rid, dirty_in: amt, clean_out: cleanGot, commission_cut: cut, commission_rate: commRate, new_cap: p.rival_launder_caps[rid], new_rel: p.rival_relations[rid],},};
      }
      case "assassin_contract": {
        const rid = payload.rival || payload.rid;
        const contractType = payload.contract || payload.contract_type || "sabotage";
        const skipCost = Boolean(payload.skip_cost);
        const rival = RIVAL_MAP[rid];
        if (!rival) throw new Error("Rival syndicate not found");
        const contract = ASSASSIN_CONTACT.contracts.find((c) => c.id === contractType);
        if (!contract) throw new Error("Invalid assassin contract tier");
        if (!skipCost) {
          if (contract.cost_clean > 0 && BigInt(p.clean) < BigInt(contract.cost_clean)) {throw new Error(`Need GH₵${contract.cost_clean.toLocaleString()} clean cedis to contract ${ASSASSIN_CONTACT.name}`);}
          if (contract.cost_dirty > 0 && BigInt(p.dirty) < BigInt(contract.cost_dirty)) {throw new Error(`Need GH₵${contract.cost_dirty.toLocaleString()} dirty cedis to contract ${ASSASSIN_CONTACT.name}`);}
          if (contract.cost_clean > 0) addCash(p, "clean", -BigInt(contract.cost_clean));
          if (contract.cost_dirty > 0) addCash(p, "dirty", -BigInt(contract.cost_dirty));
        }
        if (!p.assassin_hits) p.assassin_hits = {};
        const durationSecs = (contract.duration_mins || 60) * 60;
        rivalSt(p, rid, now).last_hit = now;
        if (contract.id === "boss_hit") releaseAssets(p, rid, now);
        p.assassin_hits[rid] = {contract_type: contract.id, power_cut: contract.power_cut_pct, until: now + durationSecs,};
        if (contract.id === "sabotage") {
          p.grudges[rid] = Math.max(0, (p.grudges[rid] || 0) - (contract.grudge_drop || 30));
          p.rival_cd[rid] = Math.max(p.rival_cd[rid] || 0, now + (contract.lockdown_mins * 60));
          if (p.rival_hits_used) p.rival_hits_used[rid] = 0;
          p.log.unshift({t: now, msg: `[ASSASSIN CONTRACT] Salifu "The Ghost" raided ${rival.name}'s supply depots! Power cut by 15%, corner locked down 30m, and grudge calmed (-${contract.grudge_drop}).`, kind: "good",});
        } else if (contract.id === "kneecap") {
          p.rival_cd[rid] = Math.max(p.rival_cd[rid] || 0, now + (contract.lockdown_mins * 60));
          if (p.rival_hits_used) p.rival_hits_used[rid] = 0;
          p.grudges[rid] = Math.max(0, (p.grudges[rid] || 0) - (contract.grudge_drop || 50));
          p.log.unshift({t: now, msg: `[ASSASSIN CONTRACT] Salifu "The Ghost" neutralized key enforcers of ${rival.name}! Combat muscle slashed by 35% for 60m! Corner locked down 45m.`, kind: "good",});
        } else if (contract.id === "boss_hit") {
          p.grudges[rid] = 0;
          if (rival.ally_id && p.grudges[rival.ally_id]) {p.grudges[rival.ally_id] = Math.max(0, p.grudges[rival.ally_id] - 50);}
          p.rival_cd[rid] = Math.max(p.rival_cd[rid] || 0, now + (contract.lockdown_mins * 60));
          if (p.rival_hits_used) p.rival_hits_used[rid] = 0;
          p.prestige.respect = (p.prestige.respect || 0) + 15;
          gainXp(50);
          p.log.unshift({
            t: now,
            msg: `[ARCHRIVAL HIT EXECUTED] Salifu "The Ghost" eliminated top command of ${rival.name}! Power gutted by 60%, grudge wiped clean, corner locked down 2 hours, +15 Syndicate Respect!`,
            kind: "good",
          });
        }
        return { ok: true, result: { rival: rid, contract: contract.id, until: p.assassin_hits[rid].until } };
      }
      case "retire_rebuild": {
        const life = Number(p.lifetime || 0);
        const baseTokens = retireTokens(life);
        if (!baseTokens) throw new Error(`Retire & Rebuild needs GH₵${RETIRE_MIN_LIFETIME.toLocaleString()} lifetime earnings`);
        const tokens = Math.max(baseTokens, Math.round(baseTokens * computeHardcoreLegacyMult(p)));
        if (!payload.confirm) throw new Error("Confirm the Retire & Rebuild first");
        const L = lgs(p);
        const respectGain = 2 * Math.max(1, Math.floor(Math.sqrt(life / 1_000_000)));
        L.legacy.tokens += tokens;
        L.legacy.earned += tokens;
        L.legacy.retires += 1;
        p.prestige.count += 1;
        p.prestige.respect += respectGain;
        p.level = 1;
        p.xp = 0;
        addCash(p, "dirty", 200n - BigInt(p.dirty));
        addCash(p, "clean", 4000n - BigInt(p.clean));
        p.heat = 0;
        p.hustles = {} as any;
        p.hustle_condition = {};
        p.player_plots = INITIAL_PLAYER_PLOTS.map((x) => ({ ...x }));
        (p as any).first_business_claimed = false;
        p.hustle_managers = {};
        p.hustle_assign = {};
        p.hustle_daily = {};
        p.fronts = {};
        p.player_front_plots = [];
        p.front_condition = {};
        p.front_assign = {};
        p.batches = [];
        p.heists = [];
        p.facilities = {};
        p.facility_condition = {};
        p.facility_assign = {};
        p.upgrades = {};
        p.skill_points = 0;
        p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        p.crew.forEach((c) => { if (c.assign && c.assign !== "lieutenant" && !String(c.assign).startsWith("project:")) c.assign = null; });
        synState(p).seized = {};
        const startFronts = FRONTS.filter((f) => !f.gate).slice(0, legacyRank(p, "start_front"));
        startFronts.forEach((f, idx) => {
          p.fronts[f.id] = 1;
          p.front_condition![f.id] = 100;
          if (p.player_plots && p.player_plots[idx]) {
            p.player_plots[idx].isUnlocked = true;
            p.player_plots[idx].frontID = f.id;
            p.player_plots[idx].hustleID = null;
          }
        });
        if (startFronts.length > 0) (p as any).first_business_claimed = true;
        bestsInc(p, "retires");
        p.log.unshift({ t: now, msg: `RETIRE & REBUILD: the old empyr is sold off. +${respectGain} Respect, +${tokens} Legacy Token${tokens > 1 ? "s" : ""}.${startFronts.length ? ` Old connections reopened: ${startFronts.map((f) => f.name).join(", ")}.` : ""}`, kind: "good" });
        return { ok: true, result: { tokens, respect: respectGain, start_fronts: startFronts.map((f) => f.id) } };
      }
      case "legacy_buy": {
        const perk = LEGACY_MAP[payload.id];
        if (!perk) throw new Error("Legacy perk not found");
        const L = lgs(p);
        const rank = legacyRank(p, perk.id);
        if (rank >= perk.max) throw new Error(`${perk.name} is maxed`);
        if (L.legacy.tokens < perk.cost) throw new Error(`Need ${perk.cost} Legacy Tokens`);
        L.legacy.tokens -= perk.cost;
        L.legacy.perks[perk.id] = rank + 1;
        p.log.unshift({ t: now, msg: `Legacy perk: ${perk.name} rank ${rank + 1}.`, kind: "good" });
        return { ok: true, result: { id: perk.id, rank: rank + 1, tokens: L.legacy.tokens } };
      }
      case "city_fund": {
        const C = cityEnsure(p, now);
        if (C.hp <= 0) throw new Error("The city boss is already down this week");
        const pct = Math.floor(Number(payload.pct || 1));
        if (!(pct >= 1 && pct <= 50)) throw new Error("Fund between 1% and 50% of the boss's HP");
        const leftPct = Math.max(0, 50 - Math.floor((C.dmg.cash / C.max_hp) * 100));
        if (pct > leftPct) throw new Error(`Cash can only deal ${leftPct}% more this week. Use heists and hits for the rest.`);
        const cost = cityFundCostPerPct(p, now) * pct;
        if (BigInt(p.dirty) < BigInt(cost)) throw new Error(`Need GH₵${cost.toLocaleString()} dirty cash`);
        addCash(p, "dirty", -BigInt(cost));
        recordCash(p, now, -cost, "dirty", "City Boss", `Funded ${pct}% damage against the city boss`);
        const dmg = cityDamage(p, Math.ceil((C.max_hp * pct) / 100), "cash", now);
        return { ok: true, result: { cost, dmg, hp: C.hp } };
      }
      case "city_claim": {
        const C = cityEnsure(p, now);
        const m = Number(payload.m);
        if (!CITY_BOSS_MILESTONES.includes(m)) throw new Error("Unknown milestone");
        if (C.claimed.includes(m)) throw new Error("Already claimed");
        if (C.hp > C.max_hp * (1 - m / 100)) throw new Error(`Boss must be ${m}% down first`);
        C.claimed.push(m);
        const L = lgs(p);
        const dirty = Math.max(5000, Math.floor(hourlyIncome(p, now) * (m / 25) * 2));
        addCash(p, "dirty", BigInt(dirty));
        addStoryDirtyEarned(p, dirty);
        recordCash(p, now, dirty, "dirty", "City Boss", `City boss ${m}% loot`);
        const extras: string[] = [];
        if (m === 50) { L.chips = (L.chips || 0) + 10; extras.push("10 Kingpin chips"); }
        if (m === 75) { const g = GEAR[Math.floor(Math.random() * GEAR.length)]; grantGear(p, g.id, "reward"); extras.push(g.name); }
        if (m === 100) {
          L.legacy.tokens += 1; L.chips = (L.chips || 0) + 50; extras.push("1 Legacy Token", "50 chips");
          const cos = COSMETICS.find((x) => !p.cosmetics.includes(x.id));
          if (cos) { p.cosmetics.push(cos.id); extras.push(cos.name); }
        }
        p.log.unshift({ t: now, msg: `City boss ${m}% loot: +GH₵${dirty.toLocaleString()} dirty${extras.length ? `, ${extras.join(", ")}` : ""}.`, kind: "good" });
        return { ok: true, result: { m, dirty, clean: 0, extras } };
      }
      case "influence_buy": {
        const did = payload.district;
        if (!DISTRICTS.some((d) => d.id === did)) throw new Error("District not found");
        const L = lgs(p);
        const lvl = influenceLvl(p, did);
        if (lvl >= INFLUENCE_MAX) throw new Error("Influence is maxed in this district");
        const cost = influenceCost(lvl);
        if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Need GH₵${cost.toLocaleString()} clean cash`);
        Object.keys(p.hustles).forEach((k) => { if (HUSTLE_MAP[k]?.district === did) { (p.hustles[k] as any).bank = accrued(p, k, now); p.hustles[k].ts = now; } });
        addCash(p, "clean", -BigInt(cost));
        L.influence[did] = lvl + 1;
        recordCash(p, now, -cost, "clean", "District Influence", `${did} influence level ${lvl + 1}`);
        p.log.unshift({ t: now, msg: `Bought influence in ${DISTRICTS.find((d) => d.id === did)?.name}: level ${lvl + 1}.`, kind: "good" });
        return { ok: true, result: { district: did, lvl: lvl + 1, cost } };
      }
      case "street_launder": {
        if (p.arrested_until && now < p.arrested_until) throw new Error("Can't wash cash from a police cell");
        const P = p as any;
        const left = Math.max(0, (Number(P.street_launder_until) || 0) - now);
        if (left > 0) throw new Error(`The changer is lying low for ${Math.ceil(left / 60)} more min`);
        const max = streetLaunderMax(p);
        let amount = Math.min(max, Math.floor(Number(payload.amount) || max));
        const dirtyExact = BigInt(p.dirty || "0");
        if (BigInt(amount) > dirtyExact) amount = Number(dirtyExact);
        if (!(amount >= 100)) throw new Error("Need at least GH₵100 dirty cash");
        const clean = Math.floor(amount * STREET_LAUNDER.rate);
        addCash(p, "dirty", -BigInt(amount));
        addCash(p, "clean", BigInt(clean));
        P.street_launder_until = now + STREET_LAUNDER.cd;
        p.heat = Math.min(100, p.heat + heatGain(p, STREET_LAUNDER.heat));
        recordCash(p, now, -amount, "dirty", "Street Changer", "Dirty cash handed to the changer");
        recordCash(p, now, clean, "clean", "Street Changer", `Washed at ${Math.round(STREET_LAUNDER.rate * 100)}%`);
        progress("launder", 1);
        (p as any).clean_laundered_earned = Number((p as any).clean_laundered_earned || 0) + clean;
        addStoryCleanEarned(p, clean);
        (p as any).wash_batches = Number((p as any).wash_batches || 0) + 1;
        (p as any).laundering_batches_completed = Number((p as any).laundering_batches_completed || 0) + 1;
        p.log.unshift({ t: now, msg: `Street changer washed GH₵${amount.toLocaleString()} dirty → GH₵${clean.toLocaleString()} clean (${Math.round((1 - STREET_LAUNDER.rate) * 100)}% cut).`, kind: "info" });
        if (p.heat >= 100) triggerArrest(p, now);
        return { ok: true, result: { amount, clean } };
      }
      case "offshore_wash": {
        const amount = Math.floor(Number(payload.amount));
        if (!Number.isFinite(amount) || !(amount >= OFFSHORE.min)) throw new Error(`Offshore washes start at GH₵${OFFSHORE.min.toLocaleString()}`);
        if (!offshoreHacker(p)) throw new Error("You need a Hacker managing a front (or serving as lieutenant) to open offshore accounts");
        if (p.arrested_until && now < p.arrested_until) throw new Error("Can't wire money from a police cell");
        const L = lgs(p);
        const dk = dayKey(now);
        if (L.offshore?.day !== dk) L.offshore = { day: dk, count: 0, total: 0, seized: L.offshore?.seized || 0 };
        if (L.offshore.count >= OFFSHORE.daily_count) throw new Error(`Offshore desk is closed until tomorrow (${OFFSHORE.daily_count}/day)`);
        if (L.offshore.total + amount > OFFSHORE.daily_cap) throw new Error(`Daily offshore cap is GH₵${OFFSHORE.daily_cap.toLocaleString()}`);
        if (BigInt(p.dirty) < BigInt(amount)) throw new Error("Not enough dirty cash");
        const rate = offshoreRate(Math.floor(now / DAY_S), p.heat, cityMods(p).offshore);
        const risk = Math.min(OFFSHORE.max_risk, (OFFSHORE.base_risk + p.heat * OFFSHORE.risk_per_heat) * globalCityMods(p, now).riskMult);
        L.offshore.count += 1;
        L.offshore.total += amount;
        addCash(p, "dirty", -BigInt(amount));
        if (Math.random() < risk) {
          const back = Math.floor(amount * (1 - OFFSHORE.seize_loss));
          addCash(p, "dirty", BigInt(back));
          L.offshore.seized = (L.offshore.seized || 0) + 1;
          p.heat = Math.min(100, p.heat + heatGain(p, 15));
          recordCash(p, now, -(amount - back), "dirty", "Offshore", "Offshore wire frozen by regulators");
          p.log.unshift({ t: now, msg: `OFFSHORE SEIZURE: regulators froze the wire. Lost GH₵${(amount - back).toLocaleString()}, recovered GH₵${back.toLocaleString()} dirty.`, kind: "bad" });
          if (p.heat >= 100) triggerArrest(p, now);
          return { ok: true, result: { seized: true, lost: amount - back, returned: back, rate, risk } };
        }
        const clean = Math.floor(amount * rate);
        addCash(p, "clean", BigInt(clean));
        (p as any).clean_laundered_earned = Number((p as any).clean_laundered_earned || 0) + clean;
        addStoryCleanEarned(p, clean);
        (p as any).wash_batches = Number((p as any).wash_batches || 0) + 1;
        (p as any).laundering_batches_completed = Number((p as any).laundering_batches_completed || 0) + 1;
        p.heat = Math.min(100, p.heat + heatGain(p, 5));
        recordCash(p, now, clean, "clean", "Offshore", `Offshore wash at ${(rate * 100).toFixed(1)}%`);
        p.log.unshift({ t: now, msg: `Offshore wash cleared: GH₵${amount.toLocaleString()} dirty → GH₵${clean.toLocaleString()} clean (rate ${(rate * 100).toFixed(1)}%).`, kind: "good" });
        return { ok: true, result: { seized: false, clean, rate, risk } };
      }
      case "lt_promote": {
        const c = p.crew.find((x) => x.id === payload.cid);
        if (!c || c.merc) throw new Error("Crew member not found");
        const did = payload.district;
        if (!DISTRICTS.some((d) => d.id === did)) throw new Error("Pick a district");
        const L = lgs(p);
        const n = Object.keys(L.lieutenants).length;
        if (L.lieutenants[c.id]) throw new Error(`${c.name} is already a lieutenant`);
        if (n >= LIEUTENANT.max) throw new Error(`Max ${LIEUTENANT.max} lieutenants`);
        if (c.lvl < LIEUTENANT.min_lvl) throw new Error(`${c.name} needs level ${LIEUTENANT.min_lvl}`);
        if (c.assign) throw new Error(`${c.name} is busy (${c.assign})`);
        assertFit(c);
        const cost = LIEUTENANT.promote_cost(n);
        if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Need GH₵${cost.toLocaleString()} clean cash`);
        addCash(p, "clean", -BigInt(cost));
        recordCash(p, now, -cost, "clean", "Lieutenants", `Promoted ${c.name}`);
        L.lieutenants[c.id] = { district: did, since: now, active: true };
        c.assign = "lieutenant";
        p.log.unshift({ t: now, msg: `${c.name} promoted to Lieutenant of ${DISTRICTS.find((d) => d.id === did)?.name}.`, kind: "good" });
        return { ok: true, result: { cid: c.id, district: did, cost } };
      }
      case "lt_assign": {
        const L = lgs(p);
        const lt = L.lieutenants[payload.cid];
        if (!lt) throw new Error("Not a lieutenant");
        if (!DISTRICTS.some((d) => d.id === payload.district)) throw new Error("Pick a district");
        lt.district = payload.district;
        return { ok: true, result: { district: lt.district } };
      }
      case "lt_dismiss": {
        const L = lgs(p);
        if (!L.lieutenants[payload.cid]) throw new Error("Not a lieutenant");
        delete L.lieutenants[payload.cid];
        const c = p.crew.find((x) => x.id === payload.cid);
        if (c && c.assign === "lieutenant") c.assign = null;
        return { ok: true, result: { cid: payload.cid } };
      }
      case "auction_buy": {
        const A = auctionEnsure(p, now);
        if (A.bought) throw new Error("Today's legend has already signed");
        const cap = crewCapLimit(p);
        if (p.crew.filter((c) => !c.merc).length >= cap) throw new Error(`Crew is full (${cap}). Upgrade Quarters or buy & maintain Apartments first.`);
        const price = auctionPrice(A, now);
        if (BigInt(p.clean) < BigInt(price)) throw new Error(`Need GH₵${price.toLocaleString()} clean cash`);
        addCash(p, "clean", -BigInt(price));
        recordCash(p, now, -price, "clean", "Crew Auction", `Signed legend ${A.crew.name}`);
        const c = { ...A.crew, id: uid(), assign: null };
        p.crew.push(c);
        A.bought = true;
        p.log.unshift({ t: now, msg: `LEGEND SIGNED: ${c.name} (${c.origin}) joins for GH₵${price.toLocaleString()} clean.`, kind: "good" });
        return { ok: true, result: { crew: c.id, price } };
      }
      case "kingpin_bet": {
        const t = KINGPIN_TABLES.find((x) => x.id === payload.table);
        if (!t) throw new Error("Table not found");
        const cur = (payload.currency || "dirty") as "clean" | "dirty";
        if (!["clean", "dirty"].includes(cur)) throw new Error("Invalid currency");
        const stake = Math.floor(Number(payload.amount));
        if (!Number.isFinite(stake) || !(stake >= t.min)) throw new Error(`${t.name} minimum is GH₵${t.min.toLocaleString()}`);
        if (BigInt(p[cur]) < BigInt(stake)) throw new Error(`Not enough ${cur} cash`);
        const L = lgs(p);
        addCash(p, cur, -BigInt(stake));
        recordCash(p, now, -stake, cur, "Kingpin Table", `${t.name} stake`);
        const won = Math.random() < t.prob;
        let payout = 0;
        let chips = 0;
        if (won) {
          const gross = Math.floor(stake * t.mult);
          payout = gross - Math.floor(gross * BETTING_CONFIG.take_rate);
          addCash(p, "clean", BigInt(payout));
          const cleanGain = cur === "clean" ? Math.max(0, payout - stake) : payout;
          if (cleanGain > 0) addStoryCleanEarned(p, cleanGain);
          recordCash(p, now, payout, "clean", "Kingpin Table", `${t.name} win`);
          chips = Math.max(1, Math.floor((stake / 100_000) * Math.sqrt(t.mult) / 10));
          bestsMax(p, "biggest_win", payout);
        } else {chips = Math.max(1, Math.floor(stake / 1_000_000));}
        L.chips = (L.chips || 0) + chips;
        (p as any).bets_placed_count = Number((p as any).bets_placed_count || 0) + 1;
        p.log.unshift({ t: now, msg: `${t.name}: ${won ? `WON GH₵${payout.toLocaleString()} clean` : `lost GH₵${stake.toLocaleString()}`} · +${chips} Kingpin chips.`, kind: won ? "good" : "bad" });
        return { ok: true, result: { won, payout, chips, table: t.id } };
      }
      case "chips_redeem": {
        const item = CHIP_SHOP.find((x) => x.id === payload.id);
        if (!item) throw new Error("Item not found");
        const L = lgs(p);
        if ((L.chips || 0) < item.chips) throw new Error(`Need ${item.chips} chips`);
        let got = item.name;
        if (item.id === "heat_wipe") {if (p.arrested_until && now < p.arrested_until) throw new Error("Can't clear heat while arrested"); p.heat = 0;} else if (item.id === "cosmetic") {
          const pool = COSMETICS.filter((x) => !p.cosmetics.includes(x.id));
          if (!pool.length) throw new Error("You own every cosmetic");
          const cos = pool[Math.floor(Math.random() * pool.length)];
          p.cosmetics.push(cos.id);
          got = cos.name;
        } else if (item.id === "token") {L.legacy.tokens += 1;}
        L.chips -= item.chips;
        p.log.unshift({ t: now, msg: `Redeemed ${item.chips} chips: ${got}.`, kind: "good" });
        return { ok: true, result: { id: item.id, got, chips: L.chips } };
      }
      case "project_fund": {
        const P = PROJECT_MAP[payload.pid];
        if (!P) throw new Error("Project not found");
        const L = lgs(p);
        const st = L.projects[P.id] || (L.projects[P.id] = { stage: 0, running: false, ready_at: 0, done: false });
        if (st.done) throw new Error("Already complete");
        if (st.running) throw new Error("This stage is still being built");
        const S = P.stages[st.stage];
        if (BigInt(p.dirty) < BigInt(S.dirty)) throw new Error(`Need GH₵${S.dirty.toLocaleString()} dirty cash`);
        if (BigInt(p.clean) < BigInt(S.clean)) throw new Error(`Need GH₵${S.clean.toLocaleString()} clean cash`);
        const idle = p.crew.filter((c) => !c.assign && !c.merc && !crewOut(c));
        const picked = (payload.crew || []).length ? idle.filter((c) => payload.crew.includes(c.id)) : idle.slice(0, S.crew);
        if (picked.length < S.crew) throw new Error(`Needs ${S.crew} idle crew`);
        addCash(p, "dirty", -BigInt(S.dirty));
        addCash(p, "clean", -BigInt(S.clean));
        recordCash(p, now, -S.dirty, "dirty", "Empyr Project", `${P.name} stage ${st.stage + 1}`);
        recordCash(p, now, -S.clean, "clean", "Empyr Project", `${P.name} stage ${st.stage + 1}`);
        picked.slice(0, S.crew).forEach((c) => (c.assign = `project:${P.id}`));
        st.running = true;
        st.ready_at = now + S.hours * H;
        p.log.unshift({ t: now, msg: `${P.name}: stage ${st.stage + 1}/${P.stages.length} funded. Crew on site for ${S.hours}h.`, kind: "info" });
        return { ok: true, result: { pid: P.id, stage: st.stage + 1, ready_at: st.ready_at } };
      }
      case "confront_raid": {
        if (!p.raid) throw new Error("No active raid incoming");
        const raidRivalId = p.raid.rival;
        resolveRaid(p, now);
        let enemyPowerSurge: EnemyPowerSurge | null = null;
        if (!payload?._arenaManaged && p.last_battle && !p.last_battle.won) {
          const rObj = RIVAL_MAP[raidRivalId];
          enemyPowerSurge = rollEnemyLossPowerSurge(
            p,
            {
              kind: "confront_raid",
              rivalId: raidRivalId,
              enemyName: p.last_raid_alert?.attackerName || rObj?.boss || raidRivalId,
              enemyPower: Number(p.last_raid_alert?.attackPower || p.last_battle?.them?.power || 0) || undefined,
              syndicateName: rObj?.name,
              rngRoll: payload?.surgeRoll,
              gainRoll: payload?.surgeGainRoll,
            },
            now
          );
        }
        return { ok: true, result: { resolved: true, battle: p.last_battle, enemyPowerSurge: enemyPowerSurge || undefined } };
      }
      case "battle_seen": {if (p.last_battle && (!payload.id || p.last_battle.id === payload.id)) p.last_battle.seen = true; return { ok: true, result: {} };}
      case "battle_record": {
        const b = payload || {};
        const rep = makeBattle(p, now, {
          kind: "turf", won: !!b.won, title: `Turf war vs ${String(b.target || "rival").slice(0, 40)}`,
          us: { power: Math.round(Number(b.my_power) || 0) },
          them: { name: String(b.target || "Rival").slice(0, 40), boss: String(b.target || "Rival").slice(0, 40), power: Math.round(Number(b.opp_power) || 0) },
          loot: Math.max(0, Math.round(Number(b.loot) || 0)), lost: 0, heat: 0, damage: {}, notes: [],
        });
        return { ok: true, result: { battle: rep } };
      }
      case "fortify": {
        if (!p.raid) throw new Error("No active raid");
        if (p.raid.fortify >= 5) throw new Error("Max fortify reached for this raid");
        const cost = 500 + p.raid.fortify * 300;
        if (BigInt(p.dirty) < BigInt(cost)) throw new Error("Not enough dirty cedis to fortify");
        addCash(p, "dirty", -BigInt(cost));
        p.raid.fortify += 1;
        (p as any).fortifications_count = Number((p as any).fortifications_count || 0) + 1;
        p.log.unshift({ t: now, msg: `Fortified gates! +15 Defence against incoming raid.`, kind: "good" });
        return { ok: true, result: { fortify: p.raid.fortify } };
      }
      case "daily_claim": {
        if (p.daily?.login_claimed) throw new Error("Already claimed today");
        p.daily.login_claimed = true;
        if (!p.streak) p.streak = { count: 0, last_day: "", grace_used: false };
        const today = dayKey(now);
        const yesterday = dayKey(now - 86400);
        const dayBefore = dayKey(now - 2 * 86400);
        let graceUsedNow = false;
        if (p.streak.last_day === today) {
          // already counted today (shouldn't happen, login_claimed guards it)
        } else if (p.streak.last_day === yesterday) {p.streak.count += 1;} else if (p.streak.last_day === dayBefore && !p.streak.grace_used) {
          p.streak.count += 1;
          p.streak.grace_used = true;
          graceUsedNow = true;
        } else {p.streak.count = 1; p.streak.grace_used = false;}
        if (p.streak.count % 7 === 0) p.streak.grace_used = false;
        const streak = p.streak.count;
        p.streak.last_day = today;
        const dirtyReward = Math.max(100 * streak, Math.floor(hourlyIncome(p, now) * 0.15 * Math.min(10, streak)));
        moveCash(p, now, "dirty", dirtyReward, "Daily Streak", `Day ${streak} login streak reward`);
        addStoryDirtyEarned(p, dirtyReward);
        p.pass.xp += 50;
        p.log.unshift({ t: now, msg: `Day ${streak} streak reward: +GH₵${dirtyReward.toLocaleString()} dirty & +50 Pass XP!`, kind: "good" });
        return { ok: true, result: { reward: dirtyReward, dirty: dirtyReward, clean: 0, streak, grace_used: graceUsedNow } };
      }
      case "contract_claim": {
        const idx = payload.idx;
        const c = p.daily?.contracts?.[idx];
        if (!c) throw new Error("Contract not found");
        if (c.progress < c.target) throw new Error("Contract requirements not met");
        if (c.claimed) throw new Error("Already claimed");
        c.claimed = true;
        (p as any).contracts_claimed_count = Number((p as any).contracts_claimed_count || 0) + 1;
        const isElite = String(c.type).startsWith("elite_");
        const reward = Math.max(c.reward_clean, Math.floor(hourlyIncome(p, now) * (isElite ? 2 : 0.25)));
        moveCash(p, now, "dirty", reward, "Contracts", `Contract fulfilled: ${c.label}`);
        addStoryDirtyEarned(p, reward);
        p.pass.xp += c.reward_pass;
        if (isElite) (p as any).chips = ((p as any).chips || 0) + 5;
        p.log.unshift({ t: now, msg: `Contract fulfilled: +GH₵${reward.toLocaleString()} dirty & +${c.reward_pass} Pass XP${isElite ? " & 5 Kingpin chips" : ""}!`, kind: "good" });
        return { ok: true, result: { reward, dirty: reward } };
      }
      case "contract_refresh": {
        const dk = dayKey(now);
        if (!p.daily || p.daily.day !== dk) {p.daily = {day: dk, contracts: [], login_claimed: Boolean(p.daily?.login_claimed),};}
        const nextRefresh = Number((p.daily as any).refresh_count || 0) + 1;
        (p.daily as any).refresh_count = nextRefresh;
        p.daily.contracts = generateDailyContracts(p.name || p.user_id || "boss", dk, p.level || 1, nextRefresh, p);
        p.log.unshift({ t: now, msg: `Syndicate Dispatch issued 3 fresh contracts.`, kind: "info" });
        return { ok: true, result: { contracts: p.daily.contracts } };
      }
      case "pass_claim": {
        const { track } = payload;
        const tier = Number(payload.tier);
        if (!Number.isInteger(tier) || tier < 1 || tier > PASS_TIERS) throw new Error("Invalid Season Pass tier");
        const unlockedTier = Math.min(PASS_TIERS, Math.floor(p.pass.xp / PASS_XP_PER_TIER));
        if (tier > unlockedTier) throw new Error("Tier not reached yet");
        const isPrem = track === "prem" || track === "premium";
        if (isPrem && !p.pass.premium) throw new Error("Season Pass Premium required");
        const claimedList = isPrem ? p.pass.prem : p.pass.free;
        if (claimedList.includes(tier)) throw new Error("Already claimed");
        claimedList.push(tier);
        const spReward = passTierSpReward(tier, isPrem);
        p.skill_points = (p.skill_points || 0) + spReward;
        p.log.unshift({t: now, msg: `Season Pass Tier ${tier} (${isPrem ? "Paid" : "Free"}) claimed: +${spReward} SP for Crew Training!`, kind: "good",});
        return { ok: true, result: { tier, track: isPrem ? "prem" : "free", sp: spReward, skill_points: p.skill_points, dirty: 0, clean: 0, timeskip: 0 } };
      }
      case "buy_legacy_perk": {
        const perkId = String(payload?.perkId || "");
        const def = LEGACY_PERK_MAP[perkId];
        if (!def) throw new Error("Unknown Legacy Perk");
        if (!p.prestige) p.prestige = { count: 0, respect: 0, perks: {} };
        if (!p.prestige.perks) p.prestige.perks = {};
        const curRank = getLegacyPerkRank(p, perkId);
        if (curRank >= def.maxRank) throw new Error(`${def.name} is already maxed`);
        const cost = getLegacyPerkCost(perkId, curRank);
        if (Number(p.prestige.respect || 0) < cost) {
          throw new Error(`Need ${cost} Syndicate Respect to upgrade ${def.name}`);
        }
        p.prestige.respect -= cost;
        p.prestige.perks[perkId] = curRank + 1;
        p.log.unshift({
          t: now,
          msg: `Unlocked Legacy Perk: ${def.name} Rank ${curRank + 1}/${def.maxRank} (${def.perRankLabel(curRank + 1)}).`,
          kind: "good",
        });
        return { ok: true, result: { perkId, rank: curRank + 1, respect: p.prestige.respect } };
      }
      case "prestige": {
        const gain = computeRespectGain(p);
        if (Number(p.lifetime || 0) < 500000) throw new Error("Need at least GH₵500,000 lifetime earnings to establish respect when retiring");
        if (!p.prestige) p.prestige = { count: 0, respect: 0, perks: {} };
        const keptPerks = { ...(p.prestige.perks || {}) };
        p.prestige.count += 1;
        p.prestige.respect += gain;
        p.prestige.perks = keptPerks;
        const legacy = getPrestigeLegacyBonuses(p);
        const inheritanceClean = legacy.starterCleanCash;
        p.level = 1;
        p.xp = 0;
        addCash(p, "dirty", 200n - BigInt(p.dirty));
        if (inheritanceClean > 0) {
          addCash(p, "clean", BigInt(inheritanceClean));
          recordCash(p, now, inheritanceClean, "clean", "Prestige", "Dynasty Inheritance seed capital");
        }
        p.heat = 0;
        p.hustles = {};
        p.player_plots = INITIAL_PLAYER_PLOTS.map((x) => ({ ...x }));
        (p as any).first_business_claimed = false;
        p.fronts = {};
        p.player_front_plots = [];
        p.batches = [];
        p.heists = [];
        p.log.unshift({
          t: now,
          msg: `Retired to the village as ${getPrestigeTierTitle(p.prestige.count).title}! Gained +${gain} Syndicate Respect${inheritanceClean > 0 ? ` & GH₵${inheritanceClean.toLocaleString()} clean inheritance` : ""}.`,
          kind: "good",
        });
        return { ok: true, result: { respect: gain, count: p.prestige.count, inheritanceClean } };
      }
      case "equip": {
        const { slot } = payload;
        const id = payload.cosmetic !== undefined ? payload.cosmetic : payload.id;
        if (p.equipped && slot in p.equipped) {(p.equipped as any)[slot] = id || null;}
        return { ok: true, result: { equipped: p.equipped } };
      }
      case "equip_gear": {
        const { target, slot, uid: itemUid } = payload;
        if (target !== "boss") {
          const c = p.crew.find((x) => x.id === target);
          if (c?.merc) {throw new Error("Rented mercenary loadout is locked by contract and cannot be edited");}
          if (c?.assign?.startsWith("listed")) {throw new Error(`${c.name} is listed on the multiplayer mercenary market — cancel the listing before editing gear`);}
        }
        if (itemUid) {
          const equippedOnMerc = (p.crew || []).find((c) => c.merc && Object.values(c.loadout || {}).includes(itemUid));
          if (equippedOnMerc) {throw new Error(`Cannot reassign gear from rented mercenary ${equippedOnMerc.name} - loadout is locked by contract`);}
          const equippedOnListed = (p.crew || []).find((c) => c.assign?.startsWith("listed") && Object.values(c.loadout || {}).includes(itemUid));
          if (equippedOnListed) {throw new Error(`Cannot reassign gear from ${equippedOnListed.name} while listed on the multiplayer mercenary market`);}
          const gItem = (p.gear || []).find((g) => g.uid === itemUid);
          const def = gItem && (GEAR_MAP[gItem.id] || (ALL_GEAR_ITEMS as any).find((x: any) => x.id === gItem.id));
          if (def && def.slot && def.slot !== slot) {throw new Error(`Cannot equip ${def.name} (${def.slot}) into ${slot} slot - category must match loadout`);}
          if (p.loadout) {Object.keys(p.loadout).forEach((s) => {if (p.loadout[s] === itemUid) p.loadout[s] = null;});}
          (p.crew || []).forEach((c) => {if (c.loadout && !c.merc && !c.assign?.startsWith("listed")) {Object.keys(c.loadout).forEach((s) => {if (c.loadout[s] === itemUid) c.loadout[s] = null;});}});
        }
        if (target === "boss") {if (!p.loadout) p.loadout = {}; p.loadout[slot] = itemUid || null;} else {
          const c = p.crew.find((x) => x.id === target);
          if (c) {
            if (c.merc) {throw new Error("Rented mercenary loadout is locked by contract and cannot be edited");}
            if (c.assign?.startsWith("listed")) {throw new Error(`${c.name} is listed on the multiplayer mercenary market — cancel the listing before editing gear`);}
            if (!c.loadout) c.loadout = {};
            c.loadout[slot] = itemUid || null;
          }
        }
        return { ok: true, result: { target, slot } };
      }
      case "set_avatar": {p.avatar = { ...p.avatar, ...payload }; return { ok: true, result: { avatar: p.avatar } };}
      case "ad_reward": {
        const kind = payload.kind;
        if (kind === "double") {
          if (p.ads?.double) throw new Error("Today's broadcast bonus has already been claimed");
          let bonus = BigInt(p.dirty || "0") / 4n;
          if (bonus === 0n) bonus = 500n;
          addCash(p, "dirty", bonus);
          addStoryDirtyEarned(p, Number(bonus));
          p.ads.double = true;
          return { ok: true, result: { earned: bonus.toString() } };
        } else if (kind === "heist_slot") {
          const today = dayKey(now);
          if (!p.heist_day || p.heist_day.day !== today) {p.heist_day = { day: today, count: 0, ad_extra: 0 };}
          if ((p.heist_day.ad_extra || 0) >= AD_HEIST_SLOT_MAX_PER_DAY) {throw new Error(`You can unlock at most ${AD_HEIST_SLOT_MAX_PER_DAY} extra heist slots per day from broadcasts`);}
          p.heist_day.ad_extra = (p.heist_day.ad_extra || 0) + 1;
          p.log.unshift({t: now, msg: `Street broadcast ad viewed! +1 Heist Slot unlocked for today (${p.heist_day.count}/${heistLimit(p, now)}).`, kind: "good",});
          return { ok: true, result: { heist_slot: true, count: p.heist_day.count, max: heistLimit(p, now) } };
        } else {
          if (p.ads?.restock) throw new Error("Stores were already restocked by a broadcast today");
          p.store.bought = [];
          p.ads.restock = true;
          return { ok: true, result: { restocked: true } };
        }
      }
      case "farm_buy_plot": {
        const farm = getFarmSite(p, payload?.siteKey);
        const plots = farm.plots || [];
        if (plots.length >= FARM.max_plots) throw new Error("Max farm plots reached");
        const cost = Math.floor(FARM.plot_cost * Math.pow(FARM.plot_growth, plots.length));
        if (BigInt(p.clean || "0") < BigInt(cost)) throw new Error(`Needs GH₵${cost.toLocaleString()} clean cash for a farm plot`);
        addCash(p, "clean", -BigInt(cost));
        recordCash(p, now, -cost, "clean", "Grow Farm", `Farm plot #${plots.length + 1}`);
        plots.push({ idx: plots.length, strain: null, planted: 0, end: 0, yield: 0 });
        farm.plots = plots;
        p.log.unshift({ t: now, msg: `Cleared plot #${plots.length} for organic crops!`, kind: "good" });
        return { ok: true, result: { plots: plots.length } };
      }
      case "farm_upgrade": {
        const farm = getFarmSite(p, payload?.siteKey);
        const key = payload.key;
        const up = FARM.upgrades[key as keyof typeof FARM.upgrades];
        if (!up) throw new Error("Farm upgrade not found");
        const current = farm.up?.[key] || 0;
        if (current >= up.max) throw new Error("Already maxed level");
        const cost = Math.floor(up.cost * Math.pow(1.9, current));
        if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Needs clean cash: GH₵${cost.toLocaleString()} clean for ${up.name}`);
        addCash(p, "clean", -BigInt(cost));
        recordCash(p, now, -cost, "clean", "Grow Farm", `${up.name} level ${current + 1}`);
        if (!farm.up) farm.up = {};
        farm.up[key] = current + 1;
        gainXp(10);
        p.log.unshift({ t: now, msg: `Upgraded ${up.name} to Level ${current + 1}`, kind: "good" });
        return { ok: true, result: { lvl: current + 1 } };
      }
      case "farm_plant": {
        const farm = getFarmSite(p, payload?.siteKey);
        const idx = payload.plot !== undefined ? payload.plot : payload.idx;
        const strain = payload.strain;
        settleMineAndLabHeat(p, now);
        const pl = farm.plots[idx];
        if (!pl) throw new Error("Plot not found");
        if (pl.strain) throw new Error("Plot already planted");
        const str = STRAIN_MAP[strain];
        if (!str) throw new Error("Strain not found");
        const seedCurrency: "clean" | "dirty" = str.seedCurrency === "clean" || str.category === "herb" ? "clean" : "dirty";
        if (BigInt(p[seedCurrency] || "0") < BigInt(str.seed)) {throw new Error(seedCurrency === "clean" ? `Needs GH₵${str.seed.toLocaleString()} clean cash for ${str.name} seeds` : "Not enough dirty cedis for seeds");}
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        if ((p.cooldowns.farm_until || 0) > now + 300) p.cooldowns.farm_until = now + 300;
        if ((p.cooldowns.farm_until || 0) > now) throw new Error("Farm is cooling down");
        addCash(p, seedCurrency, -BigInt(str.seed));
        recordCash(p, now, -str.seed, seedCurrency, "Grow Farm", `Planted ${str.name} seeds`);
        const lightUp = farm.up?.lights || 0;
        const farmSpeedBonus = activeTier2Effects(p, now).farmSpeedBonus;
        const atmoGrowMult = playerAtmosphereMods(p).farmGrowDurationMult;
        const dur = Math.max(10, Math.floor(str.grow * Math.max(0.25, 1 - lightUp * 0.1 - farmSpeedBonus) * atmoGrowMult));
        const irrUp = farm.up?.irrigation || 0;
        const yieldAmt = Math.floor((str.yield[0] + Math.random() * (str.yield[1] - str.yield[0])) * (1 + irrUp * 0.15));
        pl.strain = strain;
        pl.start = now;
        pl.planted = now;
        pl.end = now + dur;
        pl.yield = yieldAmt;
        p.log.unshift({ t: now, msg: `Planted ${str.name} on plot #${idx + 1}.`, kind: "info" });
        return { ok: true, result: { plot: idx, strain } };
      }
      case "farm_harvest": {
        const farm = getFarmSite(p, payload?.siteKey);
        settleMineAndLabHeat(p, now);
        const ghMult = Math.max(0.1, 1 - (farm.up?.greenhouse || 0) * 0.2);
        if (payload.plot === "all") {
          const harvestMap: Record<string, number> = {};
          let totalYield = 0;
          let totalHeat = 0;
          farm.plots.forEach((pl) => {
            if (pl.strain && now >= pl.end) {
              const s = pl.strain;
              const y = pl.yield;
              farm.stash[s] = (farm.stash[s] || 0) + y;
              harvestMap[s] = (harvestMap[s] || 0) + y;
              if (!p.farm_harvested_by || typeof p.farm_harvested_by !== "object") p.farm_harvested_by = {};
              p.farm_harvested_by[s] = Number(p.farm_harvested_by[s] || 0) + y;
              totalYield += y;
              totalHeat += (STRAIN_MAP[s]?.heat || 0) * ghMult;
              pl.strain = null;
              pl.start = 0;
              pl.planted = 0;
              pl.end = 0;
              pl.yield = 0;
            }
          });
          if (totalYield > 0) {(p as any).farm_harvest_count = Number((p as any).farm_harvest_count || 0) + 1;}
          if (totalHeat > 0) {
            const addedHeat = heatGain(p, totalHeat, now);
            p.heat = Math.min(100, round2((p.heat || 0) + addedHeat));
            recordMineOrLabHeat(farm, addedHeat, now);
          }
          gainXp(25);
          if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
          p.cooldowns.farm_until = 0;
          p.log.unshift({ t: now, msg: `Harvested all crops (${totalYield} total units) into stash!`, kind: "good" });
          return { ok: true, result: { harvest: harvestMap, total: totalYield } };
        }
        const idx = payload.plot !== undefined ? payload.plot : payload.idx;
        const pl = farm.plots[idx];
        if (!pl || !pl.strain) throw new Error("Nothing to harvest");
        if (now < pl.end) throw new Error("Crops still maturing");
        const s = pl.strain;
        const y = pl.yield;
        const str = STRAIN_MAP[s];
        farm.stash[s] = (farm.stash[s] || 0) + y;
        pl.strain = null;
        pl.start = 0;
        pl.planted = 0;
        pl.end = 0;
        pl.yield = 0;
        if (str?.heat) {
          const addedHeat = heatGain(p, str.heat * ghMult, now);
          p.heat = Math.min(100, round2((p.heat || 0) + addedHeat));
          recordMineOrLabHeat(farm, addedHeat, now);
        }
        (p as any).farm_harvest_count = Number((p as any).farm_harvest_count || 0) + 1;
        if (!p.farm_harvested_by || typeof p.farm_harvested_by !== "object") p.farm_harvested_by = {};
        p.farm_harvested_by[s] = Number(p.farm_harvested_by[s] || 0) + y;
        gainXp(15);
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        p.cooldowns.farm_until = 0;
        p.log.unshift({
          t: now,
          msg: str?.category === "herb" ? `Harvested ${y} bunches of ${str?.name || s}! Stashed for Recovery Tonics.` : `Harvested ${y} bunches of ${str?.name || s}! Stashed for sale.`,
          kind: "good",
        });
        return { ok: true, result: { strain: s, amount: y, harvest: { [s]: y }, category: str?.category || "contraband" } };
      }
      case "farm_sell": {
        if (!payload.smuggled) {throw new Error("Complete the Smuggling Run mini-game to sell your stash.");}
        const farm = getFarmSite(p, payload?.siteKey);
        settleMineAndLabHeat(p, now);
        const strainId = String(payload.strain || "");
        const s = STRAIN_MAP[strainId];
        if (!s) throw new Error("Invalid strain");
        if (s.category === "herb") {throw new Error(`${s.name} is a medicinal herb reserved for Recovery Tonics, not contraband smuggling.`);}
        const current = Number(farm?.stash?.[strainId] || 0);
        if (current <= 0) throw new Error("None of that strain in stash");
        const toSell = payload.amount ? Math.min(current, Math.max(1, Math.floor(Number(payload.amount)))) : current;
        const stars = Math.max(1, Math.min(5, Math.round(Number(payload.heatLevel || 1))));
        const heatDelta = chaseFinishHeat(stars);
        const payout = toSell * s.price;
        farm.stash[strainId] -= toSell;
        const remaining = Number(farm.stash[strainId] || 0);
        p.heat = Math.min(100, round2(Number(p.heat || 0) + heatDelta));
        p.heat_ts = now;
        recordMineOrLabHeat(farm, heatDelta, now);
        if (payload.forfeited) {
          p.log.unshift({ t: now, msg: `Smuggling busted (${stars}★)! Police confiscated ${toSell}x ${s.name} (GH₵${payout.toLocaleString()} lost, +${heatDelta} Heat).`, kind: "bad" });
          if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
          return { ok: true, result: { strain: strainId, lost: toSell, lostValue: payout, remaining, forfeited: true, heatDelta, heatLevel: stars } };
        }
        moveCash(p, now, "dirty", payout, "Farm Smuggling", `Smuggled ${toSell}x ${s.name}`);
        addStoryDirtyEarned(p, payout);
        if (!p.smuggled_by_item || typeof p.smuggled_by_item !== "object") p.smuggled_by_item = {};
        p.smuggled_by_item[strainId] = Number(p.smuggled_by_item[strainId] || 0) + toSell;
        p.smuggled_units_total = Number(p.smuggled_units_total || 0) + toSell;
        p.log.unshift({ t: now, msg: `Smuggled ${toSell}x ${s.name} (${stars}★)! Earned GH₵${payout.toLocaleString()} Dirty Cash (+${heatDelta} Heat).`, kind: "good" });
        if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
        return { ok: true, result: { strain: strainId, sold: toSell, cash: payout, payout, remaining, heatDelta, heatLevel: stars } };
      }
      case "workshop_start": {
        const benchIdx = Number(payload.benchIdx !== undefined ? payload.benchIdx : (payload.bench !== undefined ? payload.bench : payload.idx));
        const productId = String(payload.productId || payload.weaponId || "");
        const isStrapForge = payload?.siteKey === "strap_forge";
        const wSite = ensureWorkshopSite(p, payload?.siteKey);
        const siteLabel = isStrapForge ? "Strap Room Forge" : "Workshop";
        settleMineAndLabHeat(p, now);
        const bench = wSite.benches[benchIdx];
        if (!bench) throw new Error("Bench not found");
        if (bench.weaponId || bench.productId) throw new Error("Bench is already in use");
        if (isStrapForge) {
          const upgradeRecipe = WEAPON_UPGRADE_RECIPES[productId as WeaponUpgradeId];
          if (!upgradeRecipe) {
            throw new Error("Strap Room Forge only produces Weapon Upgrade Kits from mined ores");
          }
          const costDirty = Math.max(0, Math.floor(getWeaponUpgradeCost(p, upgradeRecipe.id)));
          const metals = getAvailableMineMetals(p);
          const metalCheck = hasMetalsForWeaponUpgrade(metals, upgradeRecipe, 1);
          if (!metalCheck.ok) {
            const detail = metalCheck.missing.map((m) => `${m.need}x ${FORGE_METAL_LABELS[m.metal]} (have ${m.have})`).join(", ");
            throw new Error(`Needs ${detail} from Obuasi Gold Mine`);
          }
          const dirtyStr = /^\d+$/.test(String(p.dirty ?? "0").trim()) ? String(p.dirty).trim() : String(Math.max(0, Math.floor(Number(p.dirty) || 0)));
          if (BigInt(dirtyStr) < BigInt(costDirty)) {
            throw new Error(`Need GH₵${costDirty.toLocaleString()} dirty cash for Strap Room forging`);
          }
          const metalsUsed = consumeMineMetalsForRecipe(p, upgradeRecipe, 1);
          moveCash(p, now, "dirty", -costDirty, siteLabel, `Started forging ${upgradeRecipe.shortName}`);
          const toolsUp = wSite.up?.forge_speed || wSite.up?.tools || 0;
          const forgeDur = Math.max(10, Math.floor(upgradeRecipe.forgeTimeSec * (1 - toolsUp * 0.1)));
          bench.weaponId = upgradeRecipe.id;
          bench.productId = upgradeRecipe.id;
          bench.start = now;
          bench.end = now + forgeDur;
          bench.yield = 1;
          p.log.unshift({ t: now, msg: `Started forging ${upgradeRecipe.name} at ${siteLabel}.`, kind: "good" });
          return {
            ok: true,
            result: {
              productId: upgradeRecipe.id,
              weaponId: upgradeRecipe.id,
              upgradeId: upgradeRecipe.id,
              end: bench.end,
              forgeSec: forgeDur,
              cost: costDirty,
              metalsUsed,
              siteKey: "strap_forge",
            },
          };
        }
        const prod = WORKSHOP_MAP[productId] || CRAFTABLE_WEAPONS.find((w) => w.id === productId);
        if (!prod) throw new Error("Invalid product or weapon blueprint");
        const costDirty = (prod as any).costDirty ?? (prod as any).cost ?? 5000;
        if (BigInt(p.dirty || "0") < BigInt(costDirty)) throw new Error(`Need GH₵${costDirty.toLocaleString()} dirty cash for materials`);
        moveCash(p, now, "dirty", -costDirty, siteLabel, `Started crafting ${prod.name}`);
        bench.weaponId = productId;
        bench.productId = productId;
        bench.start = now;
        const cookDur = (prod as any).cookTime ?? (prod as any).dur ?? 3600;
        const toolsUp = wSite.up?.forge_speed || wSite.up?.tools || 0;
        bench.end = now + Math.max(10, Math.floor(cookDur * (1 - toolsUp * 0.1)));
        const baseYield = (prod as any).yieldMax ? Math.floor(Math.random() * ((prod as any).yieldMax - (prod as any).yieldMin + 1) + (prod as any).yieldMin) : 1;
        const bombYieldLvl = (productId === "molotov" || productId === "pipe_bomb") ? (wSite.up?.bomb_yield || 0) : 0;
        bench.yield = bombYieldLvl > 0 ? Math.max(baseYield + bombYieldLvl, Math.floor(baseYield * (1 + bombYieldLvl * 0.2))) : baseYield;
        p.log.unshift({ t: now, msg: `Started crafting ${prod.name} at ${siteLabel} bench #${benchIdx + 1}.`, kind: "info" });
        return { ok: true, result: { productId, weaponId: productId, end: bench.end, siteKey: payload?.siteKey || null } };
      }
      case "workshop_claim": {
        const isStrapForge = payload?.siteKey === "strap_forge";
        const wSite = ensureWorkshopSite(p, payload?.siteKey);
        const siteLabel = isStrapForge ? "Strap Room Forge" : "Workshop";
        settleMineAndLabHeat(p, now);
        const reqBench = payload.benchIdx !== undefined ? payload.benchIdx : (payload.bench !== undefined ? payload.bench : payload.idx);
        if (reqBench === "all") {
          let totalYield = 0;
          let totalHeat = 0;
          let upgradeKitsClaimed = 0;
          const claimedMap: Record<string, number> = {};
          wSite.benches.forEach((bench: any) => {
            const pid = bench.productId || bench.weaponId;
            if (pid && now >= bench.end) {
              const upgradeRecipe = WEAPON_UPGRADE_RECIPES[pid as WeaponUpgradeId];
              const qty = Math.max(1, Math.floor(Number(bench.yield || 1)));
              if (upgradeRecipe) {
                if (!p.inv || typeof p.inv !== "object") p.inv = {};
                p.inv[pid] = Math.max(0, Math.floor(Number(p.inv[pid] || 0))) + qty;
                upgradeKitsClaimed += qty;
              } else {
                const prod = WORKSHOP_MAP[pid] || CRAFTABLE_WEAPONS.find((w) => w.id === pid);
                if (!wSite.stash) wSite.stash = {};
                wSite.stash[pid] = (wSite.stash[pid] || 0) + qty;
                if (CRAFTABLE_WEAPONS.some((w) => w.id === pid)) {grantGear(p, pid, "workshop");}
                totalHeat += Number((prod as any)?.heat || 0);
              }
              claimedMap[pid] = (claimedMap[pid] || 0) + qty;
              totalYield += qty;
              bench.weaponId = null;
              bench.productId = null;
              bench.start = 0;
              bench.end = 0;
              bench.yield = 0;
            }
          });
          if (totalYield === 0) throw new Error("No finished workshop batches ready to claim");
          if (totalHeat > 0) {
            const addedHeat = heatGain(p, totalHeat, now);
            p.heat = Math.min(100, round2((p.heat || 0) + addedHeat));
            recordMineOrLabHeat(wSite, addedHeat, now);
          }
          (p as any).workshop_claim_count = Number((p as any).workshop_claim_count || 0) + 1;
          gainXp(upgradeKitsClaimed > 0 ? 20 * upgradeKitsClaimed : 50);
          p.log.unshift({
            t: now,
            msg: upgradeKitsClaimed > 0
              ? `Claimed ${upgradeKitsClaimed}x forged weapon upgrade kit${upgradeKitsClaimed > 1 ? "s" : ""} from ${siteLabel}!`
              : `Claimed all finished ${siteLabel} batches (${totalYield} total units) into stash!`,
            kind: "good",
          });
          return { ok: true, result: { total: totalYield, claimed: claimedMap, stash: wSite.stash, upgradeKitsClaimed, siteKey: payload?.siteKey || null } };
        }
        const benchIdx = Number(reqBench);
        const bench = wSite.benches[benchIdx];
        const pid = bench?.productId || bench?.weaponId;
        if (!bench || !pid) throw new Error("Nothing crafting on this bench");
        if (now < bench.end) throw new Error("Still crafting!");
        const upgradeRecipe = WEAPON_UPGRADE_RECIPES[pid as WeaponUpgradeId];
        const qty = Math.max(1, Math.floor(Number(bench.yield || 1)));
        if (upgradeRecipe) {
          if (!p.inv || typeof p.inv !== "object") p.inv = {};
          p.inv[pid] = Math.max(0, Math.floor(Number(p.inv[pid] || 0))) + qty;
          bench.weaponId = null;
          bench.productId = null;
          bench.start = 0;
          bench.end = 0;
          bench.yield = 0;
          (p as any).workshop_claim_count = Number((p as any).workshop_claim_count || 0) + 1;
          gainXp(20 * qty);
          p.log.unshift({ t: now, msg: `Claimed ${qty}x ${upgradeRecipe.name} (${siteLabel})! Ready to fit onto a weapon.`, kind: "good" });
          return {
            ok: true,
            result: {
              weaponId: pid,
              productId: pid,
              upgradeId: pid,
              quantity: qty,
              stock: p.inv[pid],
              stash: wSite.stash,
              siteKey: payload?.siteKey || null,
            },
          };
        }
        const prod = WORKSHOP_MAP[pid] || CRAFTABLE_WEAPONS.find((w) => w.id === pid);
        if (!wSite.stash) wSite.stash = {};
        wSite.stash[pid] = (wSite.stash[pid] || 0) + qty;
        if (CRAFTABLE_WEAPONS.some((w) => w.id === pid)) {grantGear(p, pid, "workshop");}
        bench.weaponId = null;
        bench.productId = null;
        bench.start = 0;
        bench.end = 0;
        bench.yield = 0;
        const prodHeat = Number((prod as any)?.heat || 0);
        if (prodHeat > 0) {
          const addedHeat = heatGain(p, prodHeat, now);
          p.heat = Math.min(100, round2((p.heat || 0) + addedHeat));
          recordMineOrLabHeat(wSite, addedHeat, now);
        }
        (p as any).workshop_claim_count = Number((p as any).workshop_claim_count || 0) + 1;
        gainXp(30);
        p.log.unshift({ t: now, msg: `Claimed ${qty}x ${prod?.name || pid} (${siteLabel})! Added to stash.`, kind: "good" });
        return { ok: true, result: { weaponId: pid, productId: pid, quantity: qty, stash: wSite.stash, siteKey: payload?.siteKey || null } };
      }
      case "workshop_sell": {
        const { productId, amount, forfeited, siteKey } = payload;
        const wSite = ensureWorkshopSite(p, siteKey);
        const siteLabel = siteKey === "strap_forge" ? "Strap Room Forge" : "Workshop";
        if (!wSite?.stash?.[productId]) throw new Error("None of that product in workshop stash");
        settleMineAndLabHeat(p, now);
        const current = wSite.stash[productId];
        const toSell = amount ? Math.min(current, Number(amount)) : current;
        if (toSell <= 0) throw new Error("Invalid quantity to sell");
        const prod = WORKSHOP_MAP[productId];
        if (!prod) throw new Error("Invalid product");
        const qualityLvl = wSite.up?.weapon_quality || 0;
        const pricePerUnit = Math.floor(prod.sellPriceClean * (1 + qualityLvl * 0.15));
        const payout = toSell * pricePerUnit;
        const stars = Math.max(1, Math.min(5, Math.round(Number(payload.heatLevel || 1))));
        const heatDelta = chaseFinishHeat(stars);
        wSite.stash[productId] -= toSell;
        const remaining = Number(wSite.stash[productId] || 0);
        p.heat = Math.min(100, round2(Number(p.heat || 0) + heatDelta));
        p.heat_ts = now;
        recordMineOrLabHeat(wSite, heatDelta, now);
        if (forfeited) {
          p.log.unshift({ t: now, msg: `Smuggling busted (${stars}★)! Police seized ${toSell}x ${prod.name} (GH₵${payout.toLocaleString()} lost, +${heatDelta} Heat).`, kind: "bad" });
          if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
          return { ok: true, result: { productId, lost: toSell, lostValue: payout, remaining, forfeited: true, heatDelta, heatLevel: stars } };
        }
        moveCash(p, now, "dirty", payout, siteLabel, `Sold ${toSell}x ${prod.name}`);
        addStoryDirtyEarned(p, payout);
        p.log.unshift({ t: now, msg: `Smuggled ${toSell}x ${prod.name} (${stars}★)! Received GH₵${payout.toLocaleString()} Dirty Cash (+${heatDelta} Heat).`, kind: "good" });
        if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
        return { ok: true, result: { productId, sold: toSell, payout, remaining, heatDelta, heatLevel: stars } };
      }
      case "workshop_upgrade": {
        const { upId, siteKey } = payload;
        const up = WORKSHOP_CRAFTING.upgrades[upId as keyof typeof WORKSHOP_CRAFTING.upgrades] || (WORKSHOP.upgrades as any)?.[upId];
        if (!up) throw new Error("Invalid workshop upgrade");
        const wSite = ensureWorkshopSite(p, siteKey);
        const siteLabel = siteKey === "strap_forge" ? "Strap Room Forge" : "Workshop";
        const lvl = wSite.up[upId] || 0;
        if (lvl >= (up.max || 3)) throw new Error("Upgrade is already at max level");
        const cost = Math.round(up.cost * Math.pow(1.9, lvl));
        if (BigInt(p.clean || "0") < BigInt(cost)) throw new Error(`Not enough clean cash (requires GH₵${cost.toLocaleString()} clean)`);
        moveCash(p, now, "clean", -cost, siteLabel, `Upgraded ${up.name} to LV${lvl + 1}`);
        wSite.up[upId] = lvl + 1;
        p.log.unshift({ t: now, msg: `${siteLabel} ${up.name} upgraded to Level ${lvl + 1}!`, kind: "good" });
        return { ok: true, result: { upId, level: lvl + 1, siteKey: siteKey || null } };
      }
      case "workshop_buy_bench": {
        const siteKey = payload?.siteKey || null;
        const wSite = ensureWorkshopSite(p, siteKey);
        const isStrap = siteKey === "strap_forge";
        const maxBenches = isStrap ? 1 : (WORKSHOP_CRAFTING?.max_benches || WORKSHOP?.max_benches || 6);
        if (wSite.benches.length >= maxBenches) throw new Error("Max benches reached");
        const cost = isStrap ? 6000 : (WORKSHOP_CRAFTING?.bench_cost || WORKSHOP?.bench_cost || 5000);
        if (BigInt(p.clean || "0") < BigInt(cost)) throw new Error(`Not enough clean cash for new crafting bench (requires GH₵${cost.toLocaleString()} clean)`);
        moveCash(p, now, "clean", -cost, isStrap ? "Strap Room Forge" : "Workshop", "Bought new crafting bench");
        wSite.benches.push({ weaponId: null, productId: null, start: 0, end: 0, yield: 0 });
        p.log.unshift({ t: now, msg: `Installed new ${isStrap ? "Strap Room Forge" : "workshop"} bench! (${wSite.benches.length}/${maxBenches})`, kind: "good" });
        return { ok: true, result: { benches: wSite.benches.length, siteKey } };
      }
      case "heist_prep_buy_table": {
        const hp = ensureHeistPrep(p);
        const nextCost = getHeistPrepNextTableCost(hp.tables.length);
        if (nextCost === null) throw new Error("Maximum War Tables already installed");
        if (BigInt(p.clean || "0") < BigInt(nextCost)) {
          throw new Error(`Not enough clean cash for War Table #${hp.tables.length + 1} (need GH₵${nextCost.toLocaleString()} clean)`);
        }
        moveCash(p, now, "clean", -nextCost, "Boss Den", `Installed Heist Prep Table #${hp.tables.length + 1}`);
        hp.tables.push({ slot: hp.tables.length, crewId: null, crewName: null, start: 0, end: 0, yield: 0 });
        p.log.unshift({ t: now, msg: `Installed Heist Prep War Table #${hp.tables.length} (${hp.tables.length}/${HEIST_PREP_CONFIG.maxTables}).`, kind: "good" });
        return { ok: true, result: { tables: hp.tables.length, cost: nextCost } };
      }
      case "heist_prep_start": {
        const hp = ensureHeistPrep(p);
        const slotIdx = Number(payload?.slot ?? payload?.tableIdx ?? 0);
        const crewId = String(payload?.crewId || payload?.cid || "");
        const table = hp.tables[slotIdx];
        if (!table) throw new Error("Planning table not found");
        if (table.crewId && table.end > 0) throw new Error("Planning table is already occupied");
        const inf = p.crew.find((c) => c.id === crewId);
        if (!inf) throw new Error("Select an Infiltrator to draft the plan");
        if (String(inf.arch || "").toLowerCase() !== "infiltrator") {
          throw new Error(`${inf.name} is not an Infiltrator — only Infiltrators can draft Heist Plans`);
        }
        const busyReason = isCrewHardBusyForPrep(inf, now);
        if (busyReason) throw new Error(`${inf.name} is unavailable (${busyReason})`);
        assertFit(inf, now);
        const maxPlans = getHeistPrepMaxPlans(p);
        const pendingYield = hp.tables.reduce((acc, t) => acc + (t.crewId && t.end > 0 ? Math.max(1, t.yield || 1) : 0), 0);
        if (hp.plans + pendingYield >= maxPlans) {
          throw new Error(`War Room Dossiers full (${hp.plans}/${maxPlans} plans stored or in progress). Spend plans on a heist or upgrade storage.`);
        }
        const fee = getHeistPrepFee(p);
        if (BigInt(p.dirty || "0") < BigInt(fee)) {
          throw new Error(`Need GH₵${fee.toLocaleString()} dirty cash for recon & blueprints`);
        }
        moveCash(p, now, "dirty", -fee, "Boss Den", `Heist blueprint recon (${inf.name})`);
        unassignEverywhere(p, inf.id);
        inf.assign = `heist_prep:${slotIdx}`;
        inf.idle_since = undefined;
        const durSec = getHeistPrepDuration(p, inf);
        const tier = getInfiltratorTier(inf);
        const successPct = getHeistPrepSuccessChance(p, inf);
        table.crewId = inf.id;
        table.crewName = inf.name;
        table.start = now;
        table.end = now + durSec;
        table.yield = 1;
        table.tier = tier;
        table.successPct = successPct;
        p.log.unshift({ t: now, msg: `Assigned Infiltrator ${inf.name} (T${tier}) to War Table #${slotIdx + 1} to draft +1 Heist Plan (${successPct}% chance, ${durSec}s).`, kind: "info" });
        return { ok: true, result: { slot: slotIdx, crewId: inf.id, end: table.end, durSec, fee, tier, successPct } };
      }
      case "heist_prep_claim": {
        const hp = ensureHeistPrep(p);
        const maxPlans = getHeistPrepMaxPlans(p);
        const reqSlot = payload?.slot !== undefined ? payload.slot : (payload?.all ? "all" : 0);
        const claimOne = (table: HeistPrepTable) => {
          if (!table.crewId || table.end <= 0) return { status: "empty" as const, gained: 0, slot: table.slot, crewName: "", tier: 1, successPct: 0 };
          if (now < table.end) return { status: "pending" as const, gained: 0, slot: table.slot, crewName: table.crewName || "Infiltrator", tier: table.tier || 1, successPct: table.successPct || 0 };
          if (hp.plans >= maxPlans) return { status: "cap" as const, gained: 0, slot: table.slot, crewName: table.crewName || "Infiltrator", tier: table.tier || 1, successPct: table.successPct || 0 };
          const gain = Math.max(1, table.yield || 1);
          const cm = p.crew.find((c) => c.id === table.crewId);
          const crewName = table.crewName || cm?.name || "Infiltrator";
          const tier = Number.isFinite(Number(table.tier)) && Number(table.tier) >= 1
            ? Math.max(1, Math.min(4, Math.floor(Number(table.tier))))
            : getInfiltratorTier(cm);
          const successPct = Number.isFinite(Number(table.successPct)) && Number(table.successPct) >= 1
            ? Math.max(1, Math.min(100, Math.round(Number(table.successPct))))
            : getHeistPrepSuccessChance(p, cm || { recruit_tier: tier });
          const succeeded = Math.random() * 100 < successPct;
          let credited = 0;
          if (succeeded) {
            credited = Math.min(gain, maxPlans - hp.plans);
            hp.plans += credited;
            hp.totalCrafted += credited;
          }
          if (cm && cm.assign === `heist_prep:${table.slot}`) {
            cm.assign = null;
            cm.idle_since = now;
            if (succeeded) cm.xp = (cm.xp || 0) + 12;
          }
          table.crewId = null;
          table.crewName = null;
          table.start = 0;
          table.end = 0;
          table.yield = 0;
          table.tier = undefined;
          table.successPct = undefined;
          return { status: succeeded ? ("success" as const) : ("failed" as const), gained: credited, slot: table.slot, crewName, tier, successPct };
        };
        if (reqSlot === "all") {
          let total = 0;
          let failed = 0;
          let hitCap = false;
          const outcomes: Array<{ status: string; gained: number; slot: number; crewName: string; tier: number; successPct: number }> = [];
          for (const t of hp.tables) {
            const out = claimOne(t);
            if (out.status === "cap") hitCap = true;
            else if (out.status === "success") {
              total += out.gained;
              outcomes.push(out);
            } else if (out.status === "failed") {
              failed += 1;
              outcomes.push(out);
            }
          }
          if (total === 0 && failed === 0) {
            if (hitCap) throw new Error(`War Room Dossiers full (${hp.plans}/${maxPlans}). Use a plan on a heist or upgrade storage.`);
            throw new Error("No finished Heist Plans ready to collect");
          }
          if (total > 0) gainXp(20 * total);
          if (total > 0 && failed === 0) {
            p.log.unshift({ t: now, msg: `Collected +${total} Heist Plan${total > 1 ? "s" : ""} from Boss Den War Tables (Stock: ${hp.plans}/${maxPlans}).`, kind: "good" });
          } else if (total > 0 && failed > 0) {
            p.log.unshift({ t: now, msg: `War Tables resolved: +${total} Heist Plan${total > 1 ? "s" : ""} secured, ${failed} failed (Stock: ${hp.plans}/${maxPlans}).`, kind: "info" });
          } else {
            p.log.unshift({ t: now, msg: `${failed} Heist Plan draft${failed > 1 ? "s" : ""} failed — intel compromised (Stock: ${hp.plans}/${maxPlans}).`, kind: "bad" });
          }
          return { ok: true, result: { total, failed, plans: hp.plans, maxPlans, outcomes } };
        }
        const slotIdx = Number(reqSlot);
        const table = hp.tables[slotIdx];
        if (!table || !table.crewId || table.end <= 0) throw new Error("No active plan on this table");
        if (now < table.end) throw new Error("Infiltrator is still drafting this blueprint");
        const outcome = claimOne(table);
        if (outcome.status === "cap") throw new Error(`War Room Dossiers full (${hp.plans}/${maxPlans}). Use a plan on a heist or upgrade storage.`);
        if (outcome.status === "success") {
          gainXp(20);
          p.log.unshift({ t: now, msg: `Collected +${outcome.gained} Heist Plan from War Table #${slotIdx + 1} (${outcome.successPct}% chance, T${outcome.tier} · Stock: ${hp.plans}/${maxPlans}).`, kind: "good" });
          return { ok: true, result: { total: outcome.gained, failed: 0, succeeded: true, slot: slotIdx, tier: outcome.tier, successPct: outcome.successPct, plans: hp.plans, maxPlans, outcomes: [outcome] } };
        }
        p.log.unshift({ t: now, msg: `${outcome.crewName}'s plan on War Table #${slotIdx + 1} failed (${outcome.successPct}% chance, T${outcome.tier}). Intel lost.`, kind: "bad" });
        return { ok: true, result: { total: 0, failed: 1, succeeded: false, slot: slotIdx, tier: outcome.tier, successPct: outcome.successPct, plans: hp.plans, maxPlans, outcomes: [outcome] } };
      }
      case "heist_prep_cancel": {
        const hp = ensureHeistPrep(p);
        const slotIdx = Number(payload?.slot ?? 0);
        const table = hp.tables[slotIdx];
        if (!table || !table.crewId || table.end <= 0) throw new Error("No active planning job on this table");
        const cm = p.crew.find((c) => c.id === table.crewId);
        if (cm && cm.assign === `heist_prep:${table.slot}`) {
          cm.assign = null;
          cm.idle_since = now;
        }
        const prevName = table.crewName || "Infiltrator";
        table.crewId = null;
        table.crewName = null;
        table.start = 0;
        table.end = 0;
        table.yield = 0;
        table.tier = undefined;
        table.successPct = undefined;
        p.log.unshift({ t: now, msg: `Recalled ${prevName} from War Table #${slotIdx + 1}. Planning aborted.`, kind: "info" });
        return { ok: true, result: { slot: slotIdx, cancelled: true } };
      }
      case "heist_prep_upgrade": {
        const hp = ensureHeistPrep(p);
        const upId = String(payload?.upId || "");
        const def = HEIST_PREP_CONFIG.upgrades[upId];
        if (!def) throw new Error("Invalid Heist Prep upgrade");
        const curLvl = hp.up[upId] || 0;
        if (curLvl >= def.max) throw new Error(`${def.name} is already maxed`);
        const cost = getHeistPrepUpgradeCost(upId, curLvl);
        if (BigInt(p.clean || "0") < BigInt(cost)) {
          throw new Error(`Not enough clean cash (need GH₵${cost.toLocaleString()} clean)`);
        }
        moveCash(p, now, "clean", -cost, "Boss Den", `Upgraded ${def.name} to LV${curLvl + 1}`);
        hp.up[upId] = curLvl + 1;
        p.log.unshift({ t: now, msg: `Boss Den ${def.name} upgraded to Level ${curLvl + 1}/${def.max}!`, kind: "good" });
        return { ok: true, result: { upId, level: curLvl + 1, cost } };
      }
      case "crew_train": {
        const cid = payload.crew_id || payload.cid;
        const c = p.crew.find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.merc) throw new Error("Rented mercenaries cannot be trained");
        assertFit(c, now);
        if (c.assign?.startsWith("heist")) throw new Error(`${c.name} is on an active heist operation`);
        if (c.assign?.startsWith("listed")) throw new Error(`${c.name} is listed on the mercenary market`);
        if (c.assign?.startsWith("build:")) throw new Error(`${c.name} is currently assigned to construction`);
        if (c.assign?.startsWith("trafficking:")) throw new Error(`${c.name} is on an active smuggling run`);
        if (c.assign?.startsWith("project:")) throw new Error(`${c.name} is working on a syndicate project`);
        const useCashDrill = payload.mode === "cash";
        if (useCashDrill) {
          const dirtyFee = 3000;
          const cleanFee = 1500;
          const payCur: "clean" | "dirty" = BigInt(p.clean || "0") >= BigInt(cleanFee) ? "clean" : "dirty";
          const fee = payCur === "clean" ? cleanFee : dirtyFee;
          if (BigInt(p[payCur] || "0") < BigInt(fee)) {throw new Error(`Need GH₵${cleanFee.toLocaleString()} clean or GH₵${dirtyFee.toLocaleString()} dirty cash for a Street Drill`);}
          addCash(p, payCur, -BigInt(fee));
          recordCash(p, now, -fee, payCur, "Crew Training", `Street Drill for ${c.name}`);
          c.xp = (c.xp || 0) + crewXpGain(c, 25, p);
          while (c.xp >= 30 * c.lvl) {
            c.xp -= 30 * c.lvl;
            c.lvl += 1;
            syncCrewProgression(c);
          }
          c.morale = Math.min(100, (c.morale ?? 85) + 5);
          (p as any).crew_trained_count = Number((p as any).crew_trained_count || 0) + 1;
          p.log.unshift({t: now, msg: `${c.name} completed a Street Drill (+25 XP, +5% Morale)!`, kind: "good",});
          return { ok: true, result: { mode: "cash", xp: c.xp, lvl: c.lvl, morale: c.morale } };
        }
        if ((p.skill_points || 0) < 1) {throw new Error(`Need 1 SP for Intensive Drill — claim SP from Season Pass or run a Street Drill with cash!`);}
        p.skill_points = (p.skill_points || 0) - 1;
        const stats = ["muscle", "wheels", "brains", "stealth"];
        const stat = stats[Math.floor(Math.random() * stats.length)];
        if (!c.base_stats) c.base_stats = { muscle: 8, wheels: 8, brains: 8, stealth: 8 };
        c.base_stats[stat] = (c.base_stats[stat] || 1) + 1;
        c.stats[stat] = (c.stats[stat] || 1) + 1;
        c.morale = Math.min(100, (c.morale ?? 85) + 5);
        (p as any).crew_trained_count = Number((p as any).crew_trained_count || 0) + 1;
        p.log.unshift({t: now, msg: `Trained ${c.name} with 1 SP! Permanent ${stat.toUpperCase()} upgraded to ${c.stats[stat]}.`, kind: "good",});
        return { ok: true, result: { stat, value: c.stats[stat], skill_points: p.skill_points } };
      }
      case "crew_bonus": {
        const cid = payload.crew_id || payload.cid;
        const c = p.crew.find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.assign?.startsWith("listed")) throw new Error(`${c.name} is listed on the multiplayer mercenary market`);
        const cdUntil = Number(c.bonus_cd_until || 0);
        if (cdUntil > now) {
          const remSec = Math.ceil(cdUntil - now);
          const remHrs = Math.floor(remSec / 3600);
          const remMin = Math.floor((remSec % 3600) / 60);
          throw new Error(`${c.name} is on Spot Morale Bonus cooldown (${remHrs > 0 ? `${remHrs}h ${remMin}m` : `${Math.max(1, remMin)}m`} left)`);
        }
        const isClean = payload.currency === "clean";
        if (isClean) {
          const cost = 4000;
          if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Need GH₵${cost.toLocaleString()} clean cedis for luxury bonus`);
          moveCash(p, now, "clean", -cost, "Crew & wages", `Spot morale bonus for ${c.name}`);
          c.morale = Math.min(100, (c.morale ?? 85) + 40);
          c.inspiration = Math.min(100, (c.inspiration ?? 60) + 25);
        } else {
          const cost = 10000;
          if (BigInt(p.dirty) < BigInt(cost)) throw new Error(`Need GH₵${cost.toLocaleString()} dirty cedis for street bonus`);
          moveCash(p, now, "dirty", -cost, "Crew & wages", `Spot morale bonus for ${c.name}`);
          c.morale = Math.min(100, (c.morale ?? 85) + 25);
          c.inspiration = Math.min(100, (c.inspiration ?? 60) + 15);
        }
        c.bonus_cd_until = now + 12 * 3600;
        p.log.unshift({t: now, msg: `Paid bonus to ${c.name}! Morale rose to ${c.morale}%, Inspiration to ${c.inspiration}%. (12h bonus cooldown)`, kind: "good",});
        return { ok: true, result: { morale: c.morale, inspiration: c.inspiration, bonus_cd_until: c.bonus_cd_until } };
      }
      case "set_crew_pay": {
        const cid = payload.crew_id || payload.cid;
        const tier = payload.pay_tier;
        if (tier !== "cut" && tier !== "standard" && tier !== "generous") {throw new Error("Invalid pay rate tier");}
        const c = p.crew.find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.merc) throw new Error("Rented mercenary pay is fixed by contract");
        const prev = c.pay_tier || "standard";
        if (prev === tier) return { ok: true, result: { pay_tier: tier, morale: c.morale ?? 85, daily_rate: calcEffectiveDailyRate(c) } };
        c.pay_tier = tier;
        const today = dayKey(now);
        let delta = 0;
        if (tier === "cut") {delta = -10;} else if (c.last_pay_raise_day !== today) {delta = tier === "generous" ? 10 : prev === "cut" ? 5 : 0; if (delta > 0) c.last_pay_raise_day = today;}
        c.morale = Math.max(0, Math.min(100, (c.morale ?? 85) + delta));
        const newRate = calcEffectiveDailyRate(c);
        p.log.unshift({
          t: now,
          msg: `Adjusted ${c.name}'s pay rate to ${tier.toUpperCase()} (GH₵${newRate.toLocaleString()}/d). Morale ${delta >= 0 ? "is" : "dropped to"} ${c.morale}%.`,
          kind: delta < 0 ? "bad" : "good",
        });
        return { ok: true, result: { pay_tier: tier, morale: c.morale, daily_rate: newRate } };
      }
      case "accept_crew_request": {
        const cid = payload.cid || payload.crew_id;
        const c = p.crew.find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.merc) throw new Error("Mercenaries do not make syndicate requests");
        assertFit(c, now);
        const req = c.active_request;
        if (!req) throw new Error(`${c.name} has no active request right now`);
        if (req.kind === "heist") {
          c.inspiration = Math.min(100, (c.inspiration ?? 60) + 10);
          return {ok: true, result: {kind: "heist", heist_id: req.heist_id, crew_id: c.id, suggested_role: req.suggested_role, inspiration: c.inspiration,},};
        }
        if (c.assign && c.assign !== "defense") {unassignEverywhere(p, c.id);}
        let appliedStation: string = req.station_type || "defense";
        let appliedLabel = req.target_label || "Compound Defense";
        if (req.station_type === "front" && req.target_id && (p.fronts?.[String(req.target_id)] || 0) > 0) {
          const fid = String(req.target_id);
          const prevCid = p.front_assign?.[fid];
          if (prevCid && prevCid !== c.id) {const prev = p.crew.find((x) => x.id === prevCid); if (prev) { prev.assign = null; prev.idle_since = now; }}
          if (!p.front_assign) p.front_assign = {};
          p.front_assign[fid] = c.id;
          c.assign = `front:${fid}`;
          appliedLabel = FRONT_MAP[fid]?.name || appliedLabel;
        } else if (req.station_type === "hustle" && req.target_id !== undefined) {
          const plotIdx = Number(req.target_id);
          const pl = (p.player_plots || [])[plotIdx];
          if (pl?.isUnlocked && pl?.hustleID) {
            if (!p.plot_hustle_managers) p.plot_hustle_managers = {};
            let list = [...(p.plot_hustle_managers[plotIdx] || [])].filter((id) => id !== c.id);
            if (list.length >= 3) {
              const oldCid = list[0];
              const oldC = p.crew.find((x) => x.id === oldCid);
              if (oldC) { oldC.assign = null; oldC.idle_since = now; }
              list[0] = c.id;
            } else {list.push(c.id);}
            p.plot_hustle_managers[plotIdx] = list;
            c.assign = `hustle:plot_${plotIdx}`;
            appliedLabel = `Plot ${plotIdx + 1} (${HUSTLE_MAP[pl.hustleID]?.name || "Hustle"})`;
          } else if (canAssignCompoundDefense(c)) {
            appliedStation = "defense";
            c.assign = "defense";
            appliedLabel = "Compound Defense";
          } else {
            appliedStation = "reserve";
            c.assign = null;
            appliedLabel = "Reserve Roster";
          }
        } else if (req.station_type === "facility" && req.target_id && (p.facilities?.[String(req.target_id)] || 0) > 0) {
          const fid = String(req.target_id);
          const fac = MANSION_FACILITIES[fid];
          const facLvl = p.facilities[fid] || 1;
          const maxSlots = facLvl >= 2 ? 2 : 1;
          if (!p.facility_assign) p.facility_assign = {};
          let assigned = [...(p.facility_assign[fid] || [])].filter((id) => id !== c.id);
          if (assigned.length >= maxSlots) {
            const oldCid = assigned[0];
            const oldC = p.crew.find((x) => x.id === oldCid);
            if (oldC) { oldC.assign = null; oldC.idle_since = now; }
            assigned[0] = c.id;
          } else {assigned.push(c.id);}
          p.facility_assign[fid] = assigned;
          c.assign = `facility:${fid}`;
          appliedLabel = fac?.name || appliedLabel;
        } else {
          if (req.station_type === "defense" && !canAssignCompoundDefense(c)) {
            throw new Error("Only Enforcers can be assigned to defend the compound");
          }
          if (canAssignCompoundDefense(c)) {
            appliedStation = "defense";
            c.assign = "defense";
            appliedLabel = "Compound Perimeter Defense";
          } else {
            appliedStation = "reserve";
            c.assign = null;
            appliedLabel = "Reserve Roster";
          }
        }
        c.idle_since = undefined;
        c.need = 10;
        c.inspiration = Math.min(100, (c.inspiration ?? 60) + 25);
        c.morale = Math.min(100, (c.morale ?? 85) + 10);
        c.xp = round2((c.xp || 0) + crewXpGain(c, 15, p));
        while (c.xp >= 30 * c.lvl) {
          c.xp -= 30 * c.lvl;
          c.lvl += 1;
          syncCrewProgression(c);
        }
        c.active_request = null;
        c.request_cd_until = now + 600;
        p.log.unshift({t: now, msg: `★ ASSIGNED BY REQUEST! ${c.name} took post at ${appliedLabel} (+25 Inspiration, +10% Morale, +15 XP).`, kind: "good",});
        return { ok: true, result: { kind: "assignment", station_type: appliedStation, target_label: appliedLabel, inspiration: c.inspiration, morale: c.morale } };
      }
      case "dismiss_crew_request": {
        const cid = payload.cid || payload.crew_id;
        const c = p.crew.find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (!c.active_request) return { ok: true, result: { dismissed: false } };
        const reqTitle = c.active_request.title;
        c.active_request = null;
        c.request_cd_until = now + 300;
        c.inspiration = Math.max(15, (c.inspiration ?? 60) - 8);
        p.log.unshift({t: now, msg: `Told ${c.name} to stand down on "${reqTitle}" for now.`, kind: "info",});
        return { ok: true, result: { dismissed: true, inspiration: c.inspiration } };
      }
      case "spark_crew_inspiration": {
        const cid = payload.cid || payload.crew_id;
        const c = p.crew.find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.merc) throw new Error("Cannot inspire rented mercenaries");
        assertFit(c, now);
        const cdUntil = Number(c.spark_cd_until || 0);
        if (cdUntil > now) {
          const remMin = Math.max(1, Math.ceil((cdUntil - now) / 60));
          const hh = Math.floor(remMin / 60);
          const mm = remMin % 60;
          throw new Error(`${c.name} needs ${hh > 0 ? `${hh}h ${mm}m` : `${mm}m`} before another briefing`);
        }
        c.inspiration = Math.min(100, (c.inspiration ?? 60) + 20);
        c.morale = Math.min(100, (c.morale ?? 85) + 5);
        c.spark_cd_until = now + 4 * 3600;
        let pitched: CrewRequest | null = null;
        if (!c.assign && !c.active_request) {pitched = buildDormantCrewRequest(p, c, now, true); if (pitched) {c.active_request = pitched;}}
        p.log.unshift({
          t: now,
          msg: pitched ? `Tactical briefing sparked ${c.name}! Inspired (${c.inspiration}%) & pitched: "${pitched.title}".` : `Held a tactical briefing with ${c.name}. Inspiration rose to ${c.inspiration}%!`,
          kind: "good",
        });
        return { ok: true, result: { inspiration: c.inspiration, morale: c.morale, request: pitched } };
      }
      case "assign_front": {
        const { fid, cid } = payload;
        const f = FRONT_MAP[fid];
        if (!f) throw new Error("Front business not found");
        if (cid) {
          if ((p.fronts?.[fid] || 0) <= 0) {throw new Error(`Must acquire ${f.name} before assigning a manager`);}
          const c = p.crew.find((x) => x.id === cid);
          if (!c) throw new Error("Crew member not found");
          assertFit(c, now);
          if (c.assign?.startsWith("heist")) {throw new Error(`${c.name} is on an active heist operation`);}
          if (c.assign?.startsWith("listed")) {throw new Error(`${c.name} is listed on the mercenary market`);}
          if (c.assign?.startsWith("build:")) {throw new Error(`${c.name} is currently assigned to construction`);}
          if (c.assign?.startsWith("trafficking:")) {throw new Error(`${c.name} is on an active smuggling run`);}
          if (c.assign?.startsWith("project:")) {throw new Error(`${c.name} is working on a syndicate project`);}
          unassignEverywhere(p, cid);
          const prevCid = p.front_assign?.[fid];
          if (prevCid && prevCid !== cid) {const prev = p.crew.find((x) => x.id === prevCid); if (prev) {prev.assign = null; prev.idle_since = now;}}
          c.assign = `front:${fid}`;
          c.idle_since = undefined;
          c.need = Math.max(5, round2((c.need ?? 30) - 45));
          if (c.active_request?.kind === "assignment") c.active_request = null;
          if (!p.front_assign) p.front_assign = {};
          p.front_assign[fid] = cid;
          const trait = CREW_FRONT_TRAITS.find((t) => t.id === c.front_trait);
          const isSynergy = c.specialty_biz === fid;
          p.log.unshift({
            t: now,
            msg: `Assigned ${c.name} (${c.origin || "Operative"}) as manager of ${f.name}! Active trait: ${trait?.name || "Manager"} (${trait?.desc || ""})${isSynergy ? " ★ PERFECT FIT SYNERGY (+15%)" : ""}`,
            kind: "good",
          });
          return { ok: true, result: { front: fid, crew: cid } };
        } else {
          const prevCid = p.front_assign?.[fid];
          if (prevCid) {
            const prev = p.crew.find((x) => x.id === prevCid);
            if (prev) {prev.assign = null; prev.idle_since = now;}
            delete p.front_assign[fid];
          }
          p.log.unshift({ t: now, msg: `Unassigned manager from ${f.name}.`, kind: "info" });
          return { ok: true, result: { front: fid, crew: null } };
        }
      }
      case "assign_hustle": {
        const { hid, cid, slot, plot } = payload;
        const h = HUSTLE_MAP[hid];
        if (!h) throw new Error("Hustle business not found");
        if (!p.hustle_managers) p.hustle_managers = {};
        if (!p.plot_hustle_managers) p.plot_hustle_managers = {};
        if (!p.hustle_assign) p.hustle_assign = {};
        const plotIdx = plot !== undefined ? Number(plot) : undefined;
        let list = plotIdx !== undefined ? [...(p.plot_hustle_managers[plotIdx] || [])] : [];
        if (cid) {
          const c = p.crew.find((x) => x.id === cid);
          if (!c) throw new Error("Crew member not found");
          assertFit(c, now);
          if (c.assign?.startsWith("heist")) {throw new Error(`${c.name} is on an active heist operation`);}
          if (c.assign?.startsWith("listed")) {throw new Error(`${c.name} is listed on the mercenary market`);}
          if (c.assign?.startsWith("build:")) {throw new Error(`${c.name} is currently assigned to construction`);}
          if (c.assign?.startsWith("trafficking:")) {throw new Error(`${c.name} is on an active smuggling run`);}
          if (c.assign?.startsWith("project:")) {throw new Error(`${c.name} is working on a syndicate project`);}
          unassignEverywhere(p, cid);
          list = plotIdx !== undefined ? [...(p.plot_hustle_managers[plotIdx] || [])] : [];
          list = list.filter((id) => id !== cid);
          const targetSlot = slot !== undefined ? Number(slot) : list.length;
          if (slot !== undefined && targetSlot >= 0 && targetSlot < list.length) {
            const oldCid = list[targetSlot];
            const oldC = p.crew.find((x) => x.id === oldCid);
            if (oldC) {oldC.assign = null; oldC.idle_since = now;}
            list[targetSlot] = cid;
          } else if (list.length >= 3) {
            const oldCid = list[0];
            const oldC = p.crew.find((x) => x.id === oldCid);
            if (oldC) {oldC.assign = null; oldC.idle_since = now;}
            list[0] = cid;
          } else {list.push(cid);}
          list = list.slice(0, 3);
          p.plot_hustle_managers[plotIdx] = list;
          c.assign = `hustle:plot_${plotIdx}`;
          c.idle_since = undefined;
          c.need = Math.max(5, round2((c.need ?? 30) - 45));
          if (c.active_request?.kind === "assignment") c.active_request = null;
          let autoCollected = 0;
          if (plotIdx !== undefined) {
            const plotAmt = accruedPlot(p, plotIdx, now);
            if (plotAmt > 0) {
              autoCollected = plotAmt;
              addCash(p, "dirty", BigInt(plotAmt));
              p.lifetime = (BigInt(p.lifetime) + BigInt(plotAmt)).toString();
              (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + plotAmt;
              addStoryDirtyEarned(p, plotAmt);
              (p as any).idle_collections = Number((p as any).idle_collections || 0) + 1;
              progress("collect", plotAmt);
              const plotDkKey = `plot_${plotIdx}`;
              const today = dayKey(now);
              if (!p.hustle_daily) p.hustle_daily = {};
              const currentToday = p.hustle_daily[plotDkKey]?.day === today ? p.hustle_daily[plotDkKey].amount : 0;
              p.hustle_daily[plotDkKey] = { day: today, amount: currentToday + plotAmt };
              const hs = p.hustles?.[hid];
              if (hs) {hs.ts = now; (hs as any).bank = 0;}
              const plObj = (p.player_plots || [])[plotIdx];
              if (plObj) {plObj.bank = 0; plObj.ts = now;}
              recordCash(p, now, plotAmt, "dirty", "Street Hustles", `${h.name} (Plot ${plotIdx + 1}) Crew Auto-Collect on assignment`);
            }
          }
          const slotNum = list.indexOf(cid) + 1;
          const slotBonus = slotNum > 1 ? ` (+10% Slot ${slotNum} Compounding Bonus)` : "";
          const autoMsg = autoCollected > 0 ? ` Auto-collected GH₵${autoCollected.toLocaleString()} dirty cash!` : " Auto-collect active.";
          p.log.unshift({t: now, msg: `Assigned ${c.name} to Slot ${slotNum} on Plot ${plotIdx + 1}!${slotBonus} Traits compounded &${autoMsg}`, kind: "good",});
          return { ok: true, result: { plot: plotIdx, managers: list, autoCollected } };
        } else {
          if (slot !== undefined && list[slot]) {
            const removedCid = list[slot];
            const oldC = p.crew.find((x) => x.id === removedCid);
            if (oldC) oldC.assign = null;
            list.splice(slot, 1);
          } else {list.forEach((id) => {const oldC = p.crew.find((x) => x.id === id); if (oldC) oldC.assign = null;}); list = [];}
          p.plot_hustle_managers[plotIdx] = list;
          p.log.unshift({ t: now, msg: `Unassigned manager from ${h.name}${plotIdx !== undefined ? ` (Plot ${plotIdx + 1})` : ""}. (Manual collection now active)`, kind: "info" });
          return { ok: true, result: { hustle: hid, plot: plotIdx, managers: list } };
        }
      }
      case "heist_ad_slot": {
        const today = dayKey(now);
        if (!p.heist_day || p.heist_day.day !== today) {p.heist_day = { day: today, count: 0, ad_extra: 0 };}
        if ((p.heist_day.ad_extra || 0) >= AD_HEIST_SLOT_MAX_PER_DAY) throw new Error(`Ad heist slots maxed for today (${AD_HEIST_SLOT_MAX_PER_DAY}/day)`);
        p.heist_day.ad_extra = (p.heist_day.ad_extra || 0) + 1;
        p.log.unshift({t: now, msg: `Street broadcast ad viewed! +1 Heist Slot unlocked for today (${p.heist_day.count}/${heistLimit(p, now)}).`, kind: "good",});
        return { ok: true, result: { count: p.heist_day.count, max: heistLimit(p, now) } };
      }
      case "post_bail": {
        if (!p.arrested_until || now >= p.arrested_until) throw new Error("You are not currently in police custody");
        const method = payload?.method;
        const cleanN = Number(p.clean || 0);
        const dirtyN = Number(p.dirty || 0);
        const { bailClean, bailDirty } = computeBailAmounts(p);
        if (method === "lawyer" || (!method && (p.inv.lawyer || 0) >= 1 && bailClean <= 0 && bailDirty <= 0)) {
          if ((p.inv.lawyer || 0) < 1) throw new Error("No Lawyer Shield available");
          p.inv.lawyer -= 1;
          p.log.unshift({ t: now, msg: "Your attorney filed an emergency motion! Released from custody immediately.", kind: "good" });
        } else if (method === "dirty") {
          if (bailDirty <= 0 || BigInt(p.dirty) < BigInt(bailDirty)) {throw new Error("Not enough dirty money to pay bribe");}
          moveCash(p, now, "dirty", -bailDirty, "Police", "Police dirty bail bribe");
          p.log.unshift({ t: now, msg: `Bribe of GH₵${bailDirty.toLocaleString()} dirty paid to officers. Released from custody!`, kind: "good" });
        } else if (method === "clean") {
          if (bailClean <= 0 || BigInt(p.clean) < BigInt(bailClean)) {throw new Error("Not enough clean cash to pay bribe");}
          moveCash(p, now, "clean", -bailClean, "Police", "Police clean bail payment");
          p.log.unshift({ t: now, msg: `Bribe of GH₵${bailClean.toLocaleString()} clean paid to officials. Released from custody!`, kind: "good" });
        } else {
          if (bailClean > 0 && cleanN >= bailClean) {moveCash(p, now, "clean", -bailClean, "Police", "Police clean bail payment"); p.log.unshift({ t: now, msg: `Bribe of GH₵${bailClean.toLocaleString()} clean paid. Released from custody!`, kind: "good" });} else if (bailDirty > 0 && dirtyN >= bailDirty) {
            moveCash(p, now, "dirty", -bailDirty, "Police", "Police dirty bail bribe");
            p.log.unshift({ t: now, msg: `Bribe of GH₵${bailDirty.toLocaleString()} dirty paid. Released from custody!`, kind: "good" });
          } else if ((p.inv.lawyer || 0) >= 1) {p.inv.lawyer -= 1; p.log.unshift({ t: now, msg: "Your attorney secured your release!", kind: "good" });} else {throw new Error("Insufficient funds to pay bribe");}
        }
        p.arrested_until = 0;
        p.heat = 20;
        p.heat_ts = now;
        return { ok: true, result: { released: true } };
      }
      case "upgrade_facility": {
        const fid = payload.facility_id;
        const cid = payload.crew_id;
        const slotIdx = payload.slot_idx !== undefined ? payload.slot_idx : null;
        const fac = MANSION_FACILITIES[fid];
        if (!fac) throw new Error("Compound facility not found");
        if (!p.facilities) p.facilities = {};
        const curLvl = p.facilities[fid] || 0;
        if (curLvl >= fac.max) throw new Error(`${fac.name} is already at maximum level (${fac.max})`);
        const crew = p.crew.find(c => c.id === cid);
        if (!crew || crew.assign || crew.merc || crewOut(crew, now)) {throw new Error("Invalid crew for facility construction");}
        const costObj = facilityUpgradeCost(fid, curLvl, p);
        const cost = costObj.clean;
        if (BigInt(p.clean || "0") < BigInt(cost)) {throw new Error(`Need GH₵ ${cost.toLocaleString()} Clean Cash to build/upgrade ${fac.name}.`);}
        addCash(p, "clean", -cost);
        recordCash(p, now, -cost, "clean", "Facilities & vault", curLvl === 0 ? `Started building ${fac.name}` : `Started upgrading ${fac.name}`);
        crew.assign = `build:${fid}`;
        if (!p.facility_builds) p.facility_builds = [];
        p.facility_builds.push({
            fid,
            start: now,
            end: now + 600, // 10 minutes
            crew_id: cid,
            slotIdx: slotIdx !== null ? slotIdx : undefined
        });
        if (fid === "vault") {(p as any).vault_actions_count = Number((p as any).vault_actions_count || 0) + 1; (p as any).fortifications_count = Number((p as any).fortifications_count || 0) + 1;} else if (["walls", "watchtower", "armory", "gate", "turret", "bunker"].includes(String(fid))) {(p as any).fortifications_count = Number((p as any).fortifications_count || 0) + 1;}
        p.log.unshift({t: now, msg: `${curLvl === 0 ? "Started construction of" : "Started upgrade of"} ${fac.name} with ${crew.name}. Takes 10m.`, kind: "info",});
        return { ok: true, result: { facility: fid, building: true } };
      }
      case "complete_facility_build": {
        const fid = payload.facility_id || payload.fid;
        if (!p.facility_builds || p.facility_builds.length === 0) {throw new Error("No active facility construction to complete");}
        const buildsToFinish = fid ? p.facility_builds.filter(b => b.fid === fid) : [...p.facility_builds];
        if (buildsToFinish.length === 0) {throw new Error("No active construction found for that facility");}
        buildsToFinish.forEach(b => {
          const fac = MANSION_FACILITIES[b.fid];
          const curLvl = p.facilities[b.fid] || 0;
          p.facilities[b.fid] = curLvl + 1;
          if (!p.facility_condition) p.facility_condition = {};
          p.facility_condition[b.fid] = 100;
          if (curLvl === 0 && b.slotIdx !== undefined) {
            if (!p.installed_facilities) p.installed_facilities = [];
            p.installed_facilities = p.installed_facilities.filter(f => f.facilityId !== b.fid && f.slotIdx !== b.slotIdx);
            p.installed_facilities.push({ slotIdx: b.slotIdx, facilityId: b.fid });
          }
          const crew = p.crew.find(c => c.id === b.crew_id);
          if (crew && crew.assign === `build:${b.fid}`) crew.assign = null;
          gainXp(50);
          p.log.unshift({t: now, msg: `Construction complete! ${fac?.name || b.fid} is now fully operational!`, kind: "good",});
        });
        const finishedFids = new Set(buildsToFinish.map(b => b.fid));
        p.facility_builds = p.facility_builds.filter(b => !finishedFids.has(b.fid));
        return { ok: true, result: { completed: buildsToFinish.length } };
      }
      case "complete_all_pending": {
        const quote = pendingCompletion(p, now);
        if (quote.total === 0) throw new Error("Nothing is waiting to be completed");
        if (BigInt(p.clean) < BigInt(quote.cost)) throw new Error(`Needs GH₵${quote.cost.toLocaleString()} clean cash to complete ${quote.running} running task${quote.running === 1 ? "" : "s"} now`);
        if (quote.cost > 0) {addCash(p, "clean", -BigInt(quote.cost)); recordCash(p, now, -quote.cost, "clean", "Construction", `Completed ${quote.running} running task(s) early`);}
        let count = 0;
        if (p.facility_builds && p.facility_builds.length > 0) {
          p.facility_builds.forEach((b) => {
            const curLvl = p.facilities[b.fid] || 0;
            p.facilities[b.fid] = curLvl + 1;
            if (!p.facility_condition) p.facility_condition = {};
            p.facility_condition[b.fid] = 100;
            if (curLvl === 0 && b.slotIdx !== undefined) {
              if (!p.installed_facilities) p.installed_facilities = [];
              p.installed_facilities = p.installed_facilities.filter(f => f.facilityId !== b.fid && f.slotIdx !== b.slotIdx);
              p.installed_facilities.push({ slotIdx: b.slotIdx, facilityId: b.fid });
            }
            const crew = p.crew.find(c => c.id === b.crew_id);
            if (crew && crew.assign === `build:${b.fid}`) crew.assign = null;
            gainXp(50);
            count++;
          });
          p.facility_builds = [];
        }
        if (p.batches && p.batches.length > 0) {p.batches.forEach((b: any) => {b.end = now - 1; count++;});}
        if (p.heists && p.heists.length > 0) {p.heists.forEach((h: any) => {h.end = now - 1; count++;});}
        (p.player_plots || []).forEach((pl: any) => {
          if (pl.building && Number(pl.building.end) > now) { pl.building.end = now - 1; count++; return; }
          if (pl.isBuilding || (pl.buildEnd && pl.buildEnd > now)) {
            pl.isBuilding = false;
            pl.buildEnd = now - 1;
            count++;
          }
        });
        p.farm?.plots?.forEach((pl: any) => {if (pl.strain && pl.end > now) {pl.end = now - 1; count++;}});
        p.workshop?.benches?.forEach((b: any) => {if (b.weaponId && b.end > now) {b.end = now - 1; count++;}});
        p.methlab?.benches?.forEach((b: any) => {if (b.productId && b.end > now) {b.end = now - 1; count++;}});
        Object.values(p.facility_sites?.methlab || {}).forEach((site: any) => {
          (site?.benches || []).forEach((b: any) => {if (b.productId && b.end > now) {b.end = now - 1; count++;}});
        });
        p.mining?.rigs?.forEach((r: any) => {if (r.mineralId && r.end > now) {r.end = now - 1; count++;}});
        p.music_studio?.booths?.forEach((b: any) => {if (b.trackId && b.end > now) {b.end = now - 1; count++;}});
        p.robberies?.forEach((r: any) => {if (r.status === "active" && r.end > now) {r.end = now - 1; count++;}});
        p.trafficking?.forEach((t: any) => {if (t.status === "active" && t.end > now) {t.end = now - 1; count++;}});
        p.smuggler_shipments?.forEach((s: any) => {if (s.status === "active" && s.end > now) {s.end = now - 1; count++;}});
        p.log.unshift({t: now, msg: `Completed all pending operations and timers (${count} active tasks finished).`, kind: "good",});
        return { ok: true, result: { completedCount: count, cost: quote.cost } };
      }
      case "update_installed_facilities": {
        const facilitiesList = Array.isArray(payload.facilities) ? payload.facilities : [];
        const prevInstalled = Array.isArray((p as any).installed_facilities) ? (p as any).installed_facilities : [];
        const nextIds = new Set(facilitiesList.map((f: any) => f?.facilityId).filter(Boolean));
        prevInstalled.forEach((prev: any) => {
          const fid = prev?.facilityId;
          if (fid && !nextIds.has(fid)) {
            if (p.facilities) p.facilities[fid] = 0;
            if (p.facility_assign?.[fid]) {
              p.facility_assign[fid].forEach((cid: string) => {const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `facility:${fid}`) c.assign = null;});
              delete p.facility_assign[fid];
            }
          }
        });
        (p as any).installed_facilities = facilitiesList;
        return { ok: true, result: { installed_facilities: facilitiesList } };
      }
      case "assign_facility_crew": {
        const fid = payload.facility_id || payload.fid;
        const cid = payload.crew_id || payload.cid;
        const slot = payload.slot !== undefined ? Number(payload.slot) : undefined;
        const fac = MANSION_FACILITIES[fid];
        if (!fac) throw new Error("Compound facility not found");
        if (!p.facilities || (p.facilities[fid] || 0) < 1) {throw new Error(`Must construct ${fac.name} before stationing crew.`);}
        if (!p.facility_assign) p.facility_assign = {};
        if (!p.facility_condition) p.facility_condition = {};
        const facLvl = p.facilities[fid] || 1;
        const maxSlots = facLvl >= 2 ? 2 : 1;
        let assigned = [...(p.facility_assign[fid] || [])];
        if (cid) {
          const c = p.crew.find((x) => x.id === cid);
          if (!c) throw new Error("Crew member not found");
          assertFit(c, now);
          if (c.assign && !c.assign.startsWith(`facility:${fid}`)) {throw new Error(`${c.name} is currently assigned to ${c.assign}. Reassign from their current duty first.`);}
          assigned = assigned.filter((id) => id !== cid);
          if (slot !== undefined && slot < maxSlots) {
            if (slot < assigned.length) {
              const oldCid = assigned[slot];
              const oldC = p.crew.find((x) => x.id === oldCid);
              if (oldC) oldC.assign = null;
              assigned[slot] = cid;
            } else {assigned.push(cid);}
          } else {
            if (assigned.length >= maxSlots) {
              const oldCid = assigned[0];
              const oldC = p.crew.find((x) => x.id === oldCid);
              if (oldC) oldC.assign = null;
              assigned[0] = cid;
            } else {assigned.push(cid);}
          }
          c.assign = `facility:${fid}`;
          p.facility_assign[fid] = assigned;
          const isMatch = facilityArchMatch(fac, c.arch);
          p.log.unshift({
            t: now,
            msg: `Stationed ${c.name} (${c.arch.toUpperCase()}) at ${fac.name}! Wear stopped and auto-repair active${isMatch ? " ★ Specialist synergy: +1.8%/min faster repairs" : ""}.`,
            kind: "good",
          });
          return { ok: true, result: { facility: fid, assigned } };
        } else {
          if (slot !== undefined && assigned[slot]) {
            const oldCid = assigned[slot];
            const oldC = p.crew.find((x) => x.id === oldCid);
            if (oldC) oldC.assign = null;
            assigned.splice(slot, 1);
          } else {assigned.forEach((id) => {const oldC = p.crew.find((x) => x.id === id); if (oldC) oldC.assign = null;}); assigned = [];}
          p.facility_assign[fid] = assigned;
          p.log.unshift({t: now, msg: `Unassigned crew from ${fac.name} maintenance station.`, kind: "info",});
          return { ok: true, result: { facility: fid, assigned } };
        }
      }
      case "unassign_facility_crew": {
        const fid = payload.facility_id || payload.fid;
        const cid = payload.crew_id || payload.cid;
        const fac = MANSION_FACILITIES[fid];
        if (!p.facility_assign) p.facility_assign = {};
        let assigned = [...(p.facility_assign[fid] || [])];
        if (cid) {
          const c = p.crew.find((x) => x.id === cid);
          if (c && c.assign === `facility:${fid}`) c.assign = null;
          assigned = assigned.filter((id) => id !== cid);
        } else {assigned.forEach((id) => {const c = p.crew.find((x) => x.id === id); if (c) c.assign = null;}); assigned = [];}
        p.facility_assign[fid] = assigned;
        p.log.unshift({t: now, msg: `Unassigned maintenance crew from ${fac?.name || fid}.`, kind: "info",});
        return { ok: true, result: { facility: fid, assigned } };
      }
      case "repair_facility": {
        const fid = payload.facility_id || payload.fid;
        const repairType = payload.type || "quick";
        const fac = MANSION_FACILITIES[fid];
        if (!fac) throw new Error("Compound facility not found");
        if (!p.facilities || (p.facilities[fid] || 0) < 1) {throw new Error(`Facility ${fac.name} has not been constructed yet.`);}
        if (!p.facility_condition) p.facility_condition = {};
        const curCondition = p.facility_condition[fid] !== undefined ? p.facility_condition[fid] : 100;
        if (curCondition >= 100) {throw new Error(`${fac.name} is already in 100% pristine condition!`);}
        const facLvl = p.facilities[fid] || 1;
        const rc = repairCosts("facility", fid, facLvl, curCondition);
        if (repairType === "overhaul") {
          const costDirty = rc.overhaul_dirty;
          const costClean = rc.overhaul_clean;
          if (BigInt(p.dirty) < BigInt(costDirty)) {throw new Error(`Need GH₵${costDirty.toLocaleString()} dirty cash for overhaul replacement parts.`);}
          if (BigInt(p.clean) < BigInt(costClean)) {throw new Error(`Need GH₵${costClean.toLocaleString()} clean cash for certified engineering contractor.`);}
          addCash(p, "dirty", -BigInt(costDirty));
          addCash(p, "clean", -BigInt(costClean));
          p.facility_condition[fid] = 100;
          recordCash(p, now, -costClean, "clean", "Base Maintenance", `Full overhaul certified repair on ${fac.name}`);
          recordCash(p, now, -costDirty, "dirty", "Base Maintenance", `Parts and labor for ${fac.name} overhaul`);
          p.log.unshift({t: now, msg: `[COMPOUND OVERHAUL] ${fac.name} restored to 100% PRISTINE condition! All perks maximized.`, kind: "good",});
          (p as any).repair_actions = Number((p as any).repair_actions || 0) + 1;
          return { ok: true, result: { facility: fid, condition: 100 } };
        } else {
          const costDirty = rc.quick_dirty;
          if (BigInt(p.dirty) < BigInt(costDirty)) {throw new Error(`Need GH₵${costDirty.toLocaleString()} dirty cash for street scrap & quick maintenance.`);}
          addCash(p, "dirty", -BigInt(costDirty));
          const newCond = round2(Math.min(100, curCondition + QUICK_SERVICE_AMOUNT));
          p.facility_condition[fid] = newCond;
          recordCash(p, now, -costDirty, "dirty", "Base Maintenance", `Quick maintenance service on ${fac.name}`);
          p.log.unshift({t: now, msg: `[BASE SERVICE] Serviced ${fac.name} with street scrap. Condition restored by +35% to ${Math.round(newCond)}%.`, kind: "good",});
          (p as any).repair_actions = Number((p as any).repair_actions || 0) + 1;
          return { ok: true, result: { facility: fid, condition: newCond } };
        }
      }
      case "overhaul_all_facilities": {
        if (!p.facilities) p.facilities = {};
        if (!p.facility_condition) p.facility_condition = {};
        const builtFids = Object.keys(p.facilities).filter((fid) => (p.facilities[fid] || 0) > 0);
        if (builtFids.length === 0) throw new Error("No compound facilities built yet.");
        let totalCostDirty = 0;
        let totalCostClean = 0;
        let damagedCount = 0;
        builtFids.forEach((fid) => {
          const facLvl = p.facilities[fid] || 1;
          const cond = p.facility_condition![fid] !== undefined ? p.facility_condition![fid] : 100;
          if (cond < 100) {
            damagedCount += 1;
            const missingPct = (100 - cond) / 100;
            totalCostDirty += Math.max(200, Math.floor(1100 * facLvl * missingPct));
            totalCostClean += Math.max(75, Math.floor(280 * facLvl * missingPct));
          }
        });
        if (damagedCount === 0) {throw new Error("All built facilities are already in 100% pristine condition!");}
        if (BigInt(p.dirty) < BigInt(totalCostDirty)) {throw new Error(`Need GH₵${totalCostDirty.toLocaleString()} dirty cash for bulk overhaul.`);}
        if (BigInt(p.clean) < BigInt(totalCostClean)) {throw new Error(`Need GH₵${totalCostClean.toLocaleString()} clean cash for engineering crew.`);}
        addCash(p, "dirty", -BigInt(totalCostDirty));
        addCash(p, "clean", -BigInt(totalCostClean));
        builtFids.forEach((fid) => {p.facility_condition![fid] = 100;});
        recordCash(p, now, -totalCostClean, "clean", "Base Maintenance", `Full compound overhaul on ${damagedCount} facilities`);
        recordCash(p, now, -totalCostDirty, "dirty", "Base Maintenance", `Bulk replacement parts for compound facilities`);
        p.log.unshift({t: now, msg: `[BASE OVERHAUL] Emergency overhaul complete! All ${damagedCount} facilities restored to 100% PRISTINE condition.`, kind: "good",});
        (p as any).repair_actions = Number((p as any).repair_actions || 0) + 1;
        return { ok: true, result: { restored: damagedCount, base_integrity: 100 } };
      }
      case "pause_hustle": {
        const hid = payload.hid;
        if (!p.hustles[hid]) throw new Error("Hustle not found");
        p.hustles[hid].paused = payload.paused;
        p.log.unshift({ t: now, msg: `Side hustle ${payload.paused ? "paused" : "resumed"}: ${HUSTLE_MAP[hid].name}`, kind: "info" });
        return { ok: true };
      }
      case "repair_hustle":
      case "repair_front":
      case "overhaul_all_hustles":
      case "overhaul_all_fronts":
      case "maintain_apartment": {
        throw new Error("Manual repairs are disabled. Assign an active crew member and the property will slowly repair over time.");
      }
      case "buy_apartment": {
        const id = String(payload.id || "");
        const apt = APARTMENT_MAP[id];
        if (!apt) throw new Error("Apartment not found");
        if (!isTurfZoneUnlockedForPlayer(p, apt.turfId)) {
          throw new Error(`Unlock ${apt.turfLabel} (Tier ${apt.tier}) first before buying ${apt.name}.`);
        }
        if (!p.apartments) p.apartments = {};
        if (p.apartments[id]?.owned) throw new Error(`You already own ${apt.name}.`);
        const curKey = apt.currency === "clean" ? "clean" : "dirty";
        if (BigInt(p[curKey] || "0") < BigInt(apt.cost)) {
          throw new Error(`Need GH₵${apt.cost.toLocaleString()} ${curKey} cash to buy ${apt.name}.`);
        }
        addCash(p, curKey, -BigInt(apt.cost));
        recordCash(p, now, -apt.cost, curKey, "Apartments", `Bought ${apt.name} (+${apt.crewBonus} crew cap)`);
        p.apartments[id] = { owned: true, boughtAt: now, lastMaintAt: now };
        if (!p.apartment_condition) p.apartment_condition = {};
        p.apartment_condition[id] = 100;
        const newCap = crewCapLimit(p);
        p.log.unshift({ t: now, msg: `APARTMENT ACQUIRED: ${apt.name} (Tier ${apt.tier}) adds +${apt.crewBonus} crew cap (now ${newCap}). Assign a crew member to repair & maintain it above ${CONDITION_THRESHOLDS.worn}%!`, kind: "good" });
        return { ok: true, result: { id, crew_cap: newCap, bonus: apt.crewBonus } };
      }
      case "assign_apartment_crew": {
        const id = String(payload.id || "");
        const cid = payload.cid ? String(payload.cid) : null;
        const apt = APARTMENT_MAP[id];
        if (!apt) throw new Error("Apartment not found");
        if (!p.apartments?.[id]?.owned) throw new Error(`You do not own ${apt.name}.`);
        if (!p.apartment_assign) p.apartment_assign = {};
        const prevCid = p.apartment_assign[id];
        if (prevCid) {
          const prev = (p.crew || []).find((c) => c.id === prevCid);
          if (prev && prev.assign === `apartment:${id}`) prev.assign = null;
          delete p.apartment_assign[id];
        }
        if (cid) {
          const c = (p.crew || []).find((x) => x.id === cid);
          if (!c) throw new Error("Crew member not found");
          if (c.merc) throw new Error("Mercenaries cannot be assigned to apartment maintenance.");
          assertFit(c, now);
          if (c.assign && c.assign !== `apartment:${id}`) {
            throw new Error(`${c.name} is currently busy (${c.assign}). Unassign them first.`);
          }
          unassignEverywhere(p, cid);
          c.assign = `apartment:${id}`;
          p.apartment_assign[id] = cid;
          p.log.unshift({ t: now, msg: `${c.name} assigned as caretaker at ${apt.name} (+${STATION_REPAIR_RATE}%/min upkeep).`, kind: "info" });
        } else {
          p.log.unshift({ t: now, msg: `Cleared caretaker from ${apt.name}.`, kind: "info" });
        }
        return { ok: true, result: { id, cid } };
      }
      case "claim_first_business": {
        const L = p as any;
        const plots = ensurePlots(p);
        if (L.first_business_claimed || Object.keys(p.hustles || {}).length || plots.some((x) => x.isUnlocked)) throw new Error("Your free first business was already claimed");
        const hid = FIRST_FREE_HUSTLE;
        const land = plots[0];
        land.isUnlocked = true;
        land.hustleID = hid;
        land.building = null;
        land.ts = now;
        land.bank = 0;
        land.condition = 100;
        p.hustles[hid] = { lvl: 1, ts: now, bank: 0 } as any;
        if (!p.hustle_condition) p.hustle_condition = {};
        p.hustle_condition[hid] = 100;
        L.first_business_claimed = true;
        gainXp(5);
        p.log.unshift({ t: now, msg: `Claimed your first business FREE: land plot 1 + ${HUSTLE_MAP[hid].name}.`, kind: "good" });
        return { ok: true, result: { plot: 0, hid } };
      }
      case "land_buy":
      case "plot_unlock": {
        const plots = ensurePlots(p);
        const next = plots.find((x) => !x.isUnlocked);
        if (!next) throw new Error("You own every land plot");
        if (!(p as any).first_business_claimed) throw new Error("Claim your free first business first");
        const idx = payload.plot === undefined || payload.plot === null ? next.plotID : Number(payload.plot);
        const plot = plots.find((x) => x.plotID === idx);
        if (!plot) throw new Error("Land not found");
        if (plot.isUnlocked) throw new Error("You already own this land");
        const fee = landFee(idx);
        const payCur = "clean" as const;
        if (BigInt(p.clean || "0") < BigInt(fee)) {throw new Error(`Needs GH₵${fee.toLocaleString()} clean cash to unlock ${plot.streetName || `Plot ${idx + 1}`}`);}
        addCash(p, payCur, -BigInt(fee));
        recordCash(p, now, -fee, payCur, "Land", `Unlocked ${plot.streetName || `Plot ${idx + 1}`}`);
        plot.isUnlocked = true;
        plot.ts = 0;
        plot.bank = 0;
        const unlockedZoneId = plot.turfZoneId || TURF_PLOT_ZONE_IDS[idx] || `zone_${idx + 1}`;
        const unlockedZoneLabel = plot.streetName || `Plot ${idx + 1}`;
        if (!(p as any).gang_reputation) (p as any).gang_reputation = {};
        const prevZoneRep = Number((p as any).gang_reputation[unlockedZoneId] ?? 40);
        const boostedZoneRep = Math.max(prevZoneRep, 60);
        (p as any).gang_reputation[unlockedZoneId] = boostedZoneRep;
        if (!p.pacified_turfs) p.pacified_turfs = {};
        if (!p.pacified_turfs[unlockedZoneId]) {p.pacified_turfs[unlockedZoneId] = now; p.turfs_captured_count = Number(p.turfs_captured_count || 0) + 1;}
        const parentSimId = TURF_ZONE_PARENT_DISTRICT[unlockedZoneId];
        if (parentSimId && p.worldSim?.districts?.[parentSimId]) {
          const wd = p.worldSim.districts[parentSimId];
          wd.loyalty = Math.min(100, (wd.loyalty || 50) + 6);
          if (wd.controllerId === "neutral" || wd.loyalty >= 60) {wd.controllerId = "player";}
        }
        if (!Array.isArray((p as any).turf_feed)) (p as any).turf_feed = [];
        (p as any).turf_feed.unshift({
          id: `plotcap_${Math.floor(now * 1000)}`,
          t: now,
          districtId: unlockedZoneId,
          districtName: unlockedZoneLabel,
          faction: p.name || "Your Syndicate",
          kind: "captured",
          msg: `${p.name || "Your Syndicate"} claimed deed to ${unlockedZoneLabel} (Gang Rep → ${boostedZoneRep}%).`,
        });
        (p as any).turf_feed = (p as any).turf_feed.slice(0, 25);
        p.log.unshift({ t: now, msg: `Unlocked ${unlockedZoneLabel} for GH₵${fee.toLocaleString()} clean cash. Equip any business on it!`, kind: "good" });
        return { ok: true, result: { plot: idx, cost: fee, zoneId: unlockedZoneId, reputation: boostedZoneRep } };
      }
      case "close_hustle":
      case "plot_demolish": {
        const plots = ensurePlots(p);
        const plot = payload.plot !== undefined && payload.plot !== null ? plots.find((x) => x.plotID === Number(payload.plot)) : plots.find((x) => x.hustleID === payload.hid);
        if (!plot || !plot.hustleID) throw new Error("No hustle on that land");
        const hid = plot.hustleID;
        const idx = plot.plotID;
        if (!payload.confirm) throw new Error("Confirm closing this hustle");
        const amt = accruedPlot(p, idx, now);
        if (amt > 0) {
          addCash(p, "dirty", BigInt(amt));
          p.lifetime = (BigInt(p.lifetime) + BigInt(amt)).toString();
          (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + amt;
          addStoryDirtyEarned(p, amt);
          progress("collect", amt);
          recordCash(p, now, amt, "dirty", "Street Hustles", `Final revenue from closing ${HUSTLE_MAP[hid]?.name || hid}`);
        }
        plot.hustleID = null;
        plot.building = null;
        plot.ts = 0;
        plot.bank = 0;
        p.crew.forEach((c) => {if (c.assign === `hustle:plot_${idx}` || c.assign === `build:plot_${idx}`) {c.assign = null;}});
        if (p.plot_hustle_managers) delete p.plot_hustle_managers[idx];
        const remaining = plots.some((pl) => pl.isUnlocked && pl.hustleID === hid);
        if (!remaining) {
          (p.hustle_managers?.[hid] || []).forEach((cid) => {const c = p.crew.find((x) => x.id === cid); if (c && c.assign === `hustle:${hid}`) c.assign = null;});
          if (p.hustle_managers) delete p.hustle_managers[hid];
          if (p.hustle_assign) delete p.hustle_assign[hid];
          if (p.hustle_condition) delete p.hustle_condition[hid];
          delete p.hustles[hid];
        } else if (p.hustles[hid]) {p.hustles[hid].last = now;}
        const hn = HUSTLE_MAP[hid]?.name || hid;
        p.log.unshift({ t: now, msg: `Cleared ${hn} from land plot ${idx + 1} (banked GH₵${amt.toLocaleString()} dirty).`, kind: "info" });
        return { ok: true, result: { plot: idx, credited: amt } };
      }
      case "upgrade_boss_perk": {
        const perkId = String(payload.perk_id || "");
        const perk = Object.prototype.hasOwnProperty.call(BOSS_PERKS, perkId) ? BOSS_PERKS[perkId] : null;
        if (!perk) throw new Error("Boss perk not found");
        if (!p.boss_perks) p.boss_perks = {};
        const curRank = p.boss_perks[perkId] || 0;
        const maxRank = Math.min(perk.max, BOSS_PERK_MAX_RANK);
        if (curRank >= maxRank) throw new Error(`${perk.name} already at maximum rank (${maxRank})`);
        if ((p.skill_points || 0) < 1) throw new Error("No Attribute Points available. Level up your Boss to earn more!");
        p.skill_points -= 1;
        p.boss_perks[perkId] = curRank + 1;
        (p as any).skills_upgraded_count = Number((p as any).skills_upgraded_count || 0) + 1;
        p.log.unshift({t: now, msg: `Boss unlocked rank ${curRank + 1} in ${perk.name}! ${perk.desc}.`, kind: "good",});
        return { ok: true, result: { perk: perkId, rank: p.boss_perks[perkId], skill_points: p.skill_points } };
      }
      case "upgrade_boss_stat":
      case "boss_train": {
        const stat = payload.stat as "brains" | "wheels" | "muscle" | "stealth";
        if (!p.boss_stats) {const base = Math.max(5, (p.level || 1) * 2); p.boss_stats = { brains: base, wheels: base, muscle: base + 2, stealth: base };}
        if (!["brains", "wheels", "muscle", "stealth"].includes(stat as any)) { // v2: only the four real stats
          throw new Error("Invalid stat to train. Choose Brains, Wheels, Muscle, or Stealth.");
        }
        const cur = p.boss_stats[stat] || 5;
        const maxStat = 100;
        if (cur >= maxStat) throw new Error(`Boss ${stat.toUpperCase()} is already maxed at ${maxStat}!`);
        if (payload.currency === "clean" || payload.currency === "dirty") {throw new Error("Boss stats use Attribute Points, not cash! Level up your Boss to earn Attribute Points.");}
        if ((p.skill_points || 0) < 1) {throw new Error("Need 1 Attribute Point to increase Boss stats! Level up your Boss to earn more.");}
        p.skill_points -= 1;
        p.boss_stats[stat] = cur + 1;
        (p as any).skills_upgraded_count = Number((p as any).skills_upgraded_count || 0) + 1;
        gainXp(20);
        p.log.unshift({t: now, msg: `Spent 1 Attribute Point: Boss ${stat.toUpperCase()} increased to ${p.boss_stats[stat]}!`, kind: "good",});
        return { ok: true, result: { stat, value: p.boss_stats[stat], skill_points: p.skill_points } };
      }
      case "auto_tally_boss_stats": {
        if (!p.boss_stats) {const base = Math.max(5, (p.level || 1) * 2); p.boss_stats = { brains: base, wheels: base, muscle: base + 2, stealth: base };}
        const statsOrder: Array<"muscle" | "brains" | "wheels" | "stealth"> = ["muscle", "brains", "wheels", "stealth"];
        let upgradesDone = 0;
        while ((p.skill_points || 0) > 0 && upgradesDone < 40) {
          const curBreak = bossEffectiveStats(p);
          const needy = statsOrder .filter((k) => p.boss_stats[k] < 100 && curBreak.effective[k] < curBreak.recommended[k])
            .sort((a, b) => (curBreak.effective[a] - curBreak.recommended[a]) - (curBreak.effective[b] - curBreak.recommended[b]));
          const pick = needy[0] || statsOrder.filter((k) => p.boss_stats[k] < 100).sort((a, b) => p.boss_stats[a] - p.boss_stats[b])[0];
          if (!pick) break;
          p.skill_points -= 1;
          p.boss_stats[pick] = (p.boss_stats[pick] || 5) + 1;
          upgradesDone += 1;
        }
        if (upgradesDone === 0) {
          const allMaxed = statsOrder.every((k) => (p.boss_stats?.[k] || 5) >= 100);
          if (allMaxed) throw new Error("All Boss attributes are already at maximum (100)!");
          throw new Error("No Attribute Points available! Level up your Boss or complete milestones to earn Attribute Points.");
        }
        gainXp(upgradesDone * 15);
        (p as any).skills_upgraded_count = Number((p as any).skills_upgraded_count || 0) + upgradesDone;
        const after = bossEffectiveStats(p);
        p.log.unshift({t: now, msg: `Tallied Boss Attributes (+${upgradesDone} pt${upgradesDone > 1 ? "s" : ""})! Effective Attribute Tally: ${after.totalEffective}/${after.totalRecommended}.`, kind: "good",});
        return { ok: true, result: { upgradesDone, boss_stats: p.boss_stats, skill_points: p.skill_points, effective: after.effective } };
      }
      case "set_gang_logo": {
        const logoUrl = String(payload?.logo_url || "").trim();
        const logoTitle = String(payload?.logo_title || "Syndicate Crest").trim().slice(0, 48);
        const motto = String(payload?.motto || "Gold Coast Sovereign").trim().slice(0, 64);
        if (!logoUrl) throw new Error("Select or generate a valid Gang Logo first");
        (p as any).gang_logo = {url: logoUrl, title: logoTitle, motto, updated_at: now,};
        p.log.unshift({t: now, msg: `Updated Syndicate Faction Branding: "${logoTitle}" (${motto}).`, kind: "good",});
        return { ok: true, result: (p as any).gang_logo };
      }
      case "turf_war_action": {
        const districtId = String(payload?.district_id || p.district || "osu");
        const mode = String(payload?.mode || "capture");
        if (!(p as any).gang_reputation) {(p as any).gang_reputation = {osu: 48, dockside: 52, market: 42, zongo: 38, hills: 34, kejetia: 40, jamestown: 46, east_legon: 36,};}
        if (!Array.isArray((p as any).turf_feed)) (p as any).turf_feed = [];
        const curRep = Math.max(0, Math.min(100, Number((p as any).gang_reputation[districtId] ?? 40)));
        const districtLabel = String(payload?.district_name || districtId.toUpperCase());
        const rawParentId = String(payload?.parent_district_id || "");
        const simDistrictId: DistrictId | null =
          (p.worldSim?.districts?.[districtId as DistrictId] ? (districtId as DistrictId) : null) || (TURF_ZONE_PARENT_DISTRICT[districtId] || null) ||
          (p.worldSim?.districts?.[rawParentId as DistrictId] ? (rawParentId as DistrictId) : null);
        if (mode === "fortify") {
          const costClean = 4500 + (p.level || 1) * 400;
          if (BigInt(p.clean || "0") < BigInt(costClean)) {throw new Error(`Need GH₵${costClean.toLocaleString()} Clean Cash to fortify ${districtLabel} checkpoints`);}
          addCash(p, "clean", -BigInt(costClean));
          recordCash(p, now, -costClean, "clean", "Turf War", `Fortified ${districtLabel} turf`);
          const nextRep = Math.min(100, curRep + 10);
          (p as any).gang_reputation[districtId] = nextRep;
          (p as any).fortifications_count = Number((p as any).fortifications_count || 0) + 1;
          if (simDistrictId && p.worldSim?.districts?.[simDistrictId]) {
            const wd = p.worldSim.districts[simDistrictId];
            wd.loyalty = Math.min(100, wd.loyalty + 10);
            wd.fortifiedUntil = now + 180;
          }
          const entry = {
            id: `tw_${Math.floor(now * 1000)}`,
            t: now,
            districtId,
            districtName: districtLabel,
            faction: p.name || "Your Syndicate",
            kind: "fortify",
            msg: `${p.name || "Your Syndicate"} fortified checkpoints in ${districtLabel} (+10% Gang Reputation → ${nextRep}%).`,
          };
          (p as any).turf_feed.unshift(entry);
          (p as any).turf_feed = (p as any).turf_feed.slice(0, 25);
          p.log.unshift({ t: now, msg: entry.msg, kind: "good" });
          return { ok: true, result: { districtId, reputation: nextRep, entry } };
        }
        const myPow = Math.max(15, calcPower(p, now));
        const rawReqPow = Number(payload?.rival_power || Math.max(25, Math.round(myPow * 0.96)));
        const reqPow = clampEnemyPowerToBracket(myPow, rawReqPow, 0.85, 1.15);
        const optInHighStakes = Boolean((p as any).turf_war_opt_in || payload?.opt_in);
        const winChance = Math.max(25, Math.min(92, Math.round(55 + ((myPow - reqPow) / Math.max(20, reqPow)) * 45)));
        const won = payload?.force_win === true ? true : testForce(p, Math.random() * 100 <= winChance);
        const rivalFaction = String(payload?.rival_faction || "Osu Night Kings");
        if (won) {
          const repGain = optInHighStakes ? 22 : 14;
          const nextRep = Math.min(100, curRep + repGain);
          (p as any).gang_reputation[districtId] = nextRep;
          if (nextRep >= 55) {if (!p.pacified_turfs) p.pacified_turfs = {}; if (!p.pacified_turfs[districtId]) {p.pacified_turfs[districtId] = now; p.turfs_captured_count = Number(p.turfs_captured_count || 0) + 1;}}
          if (simDistrictId && p.worldSim?.districts?.[simDistrictId]) {
            const wd = p.worldSim.districts[simDistrictId];
            const inPowerVacuum = wd.vacuumUntilTick > 0 && (p.worldSim.tickCount || 0) <= wd.vacuumUntilTick;
            if (nextRep >= 55 || inPowerVacuum) {wd.controllerId = "player";}
            wd.loyalty = Math.min(100, wd.loyalty + (optInHighStakes ? 18 : 14));
            wd.heat = Math.min(100, wd.heat + (optInHighStakes ? 9 : 6));
          }
          const legacyOpMult = 1 + getPrestigeLegacyBonuses(p).opPayoutPct;
          const stakesMult = optInHighStakes ? 1.45 : 1;
          const dirtyBounty = Math.floor((8000 + (p.level || 1) * 1500) * (1 + nextRep / 100) * stakesMult * legacyOpMult);
          (p as any).rival_hits_count = Number((p as any).rival_hits_count || 0) + 1;
          addCash(p, "dirty", BigInt(dirtyBounty));
          addStoryDirtyEarned(p, dirtyBounty);
          recordCash(p, now, dirtyBounty, "dirty", "Turf War", `Captured ${districtLabel} turf${optInHighStakes ? " (High-Stakes)" : ""}`);
          if (optInHighStakes) {
            p.inv = p.inv || ({} as any);
            (p.inv as any).bribe_dossier = Number((p.inv as any).bribe_dossier || 0) + 1;
            const matchedRival = RIVALS.find((rv) => rv.name === rivalFaction || rv.district === districtId);
            if (matchedRival) {
              if (!p.counter_raid_windows) p.counter_raid_windows = {};
              p.counter_raid_windows[matchedRival.id] = now + 1800;
            }
          }
          if (p.season) p.season.points = (p.season.points || 0) + (optInHighStakes ? 70 : 45);
          gainXp(optInHighStakes ? 50 : 35);
          const entry = {
            id: `tw_${Math.floor(now * 1000)}`,
            t: now,
            districtId,
            districtName: districtLabel,
            faction: p.name || "Your Syndicate",
            rivalFaction,
            kind: "captured",
            msg: `${p.name || "Your Syndicate"} seized turf in ${districtLabel} from ${rivalFaction}! (+${repGain}% Gang Rep → ${nextRep}%, +GH₵${dirtyBounty.toLocaleString()} Dirty${optInHighStakes ? " · +1 Bribe Dossier & Counter-Raid Opening" : ""}).`,
          };
          (p as any).turf_feed.unshift(entry);
          (p as any).turf_feed = (p as any).turf_feed.slice(0, 25);
          p.log.unshift({ t: now, msg: entry.msg, kind: "good" });
          const battle = makeBattle(p, now, {
            kind: "turf",
            won: true,
            title: `Turf War: ${districtLabel}`,
            us: { power: myPow },
            them: { name: rivalFaction, boss: `${rivalFaction} Area Don`, power: reqPow },
            loot: dirtyBounty,
            lost: 0,
            heat: optInHighStakes ? 6 : 4,
            damage: {},
            notes: [`+${repGain}% Gang Rep in ${districtLabel} (Now ${nextRep}%)`, optInHighStakes ? "High-Stakes +45% Loot & Counter-Raid Window Unlocked" : "Tier-Bracketed Turf Push",],
          });
          return { ok: true, result: { won: true, districtId, reputation: nextRep, bounty: dirtyBounty, entry, battle } };
        } else {
          const nextRep = Math.max(5, curRep - 6);
          (p as any).gang_reputation[districtId] = nextRep;
          p.heat = Math.min(99, (p.heat || 0) + 6);
          const entry = {
            id: `tw_${Math.floor(now * 1000)}`,
            t: now,
            districtId,
            districtName: districtLabel,
            faction: rivalFaction,
            rivalFaction: p.name || "Your Syndicate",
            kind: "lost",
            msg: `${rivalFaction} repelled your push in ${districtLabel} (-6% Gang Rep → ${nextRep}%). Owned plots & upgrades protected.`,
          };
          (p as any).turf_feed.unshift(entry);
          (p as any).turf_feed = (p as any).turf_feed.slice(0, 25);
          p.log.unshift({ t: now, msg: entry.msg, kind: "bad" });
          const battle = makeBattle(p, now, {
            kind: "turf",
            won: false,
            title: `Turf War: ${districtLabel}`,
            us: { power: myPow },
            them: { name: rivalFaction, boss: `${rivalFaction} Area Don`, power: reqPow },
            loot: 0,
            lost: 0,
            heat: 6,
            damage: {},
            notes: [`Repelled at ${districtLabel} (-6% Rep)`, "Flat-cost plots & upgrades remain 100% protected",],
          });
          return { ok: true, result: { won: false, districtId, reputation: nextRep, bounty: 0, entry, battle } };
        }
      }
      case "bank_loan_take": {
        if (p.bank_loan?.liquidated) throw new Error("Your syndicate is liquidated by the Commercial Bank.");
        if (p.bank_loan) throw new Error("You already have an active bank loan. Settle it first.");
        const cdUntil = Number(p.bank_loan_cooldown_until || 0);
        if (cdUntil > now) {
          const remSec = Math.max(1, Math.ceil(cdUntil - now));
          const remDays = Math.floor(remSec / 86400);
          const remHours = Math.ceil((remSec % 86400) / 3600);
          throw new Error(`Commercial Bank loan cooldown active (${remDays}d ${remHours}h remaining · 3-day cooldown between loans).`);
        }
        const amt = Math.round(Number(payload?.amount) || 0);
        const days = Math.max(1, Math.min(90, Math.round(Number(payload?.term_days || payload?.days) || 7)));
        if (amt <= 0) throw new Error("Enter a valid loan amount");
        const maxLoan = getMaxBankLoan(p);
        if (maxLoan <= 0) throw new Error("Build your Net Worth first to qualify for a Commercial Bank loan.");
        if (amt > maxLoan) {throw new Error(`Loan maximum cannot exceed 60% of your Net Worth (GH₵${maxLoan.toLocaleString()})`);}
        const dailyPayment = Math.max(1, Math.round(amt / days));
        p.bank_loan = {
          principal: amt,
          remainingBalance: amt,
          termDays: days,
          daysRemaining: days,
          dailyPayment,
          createdAt: now,
          lastBilledAt: now,
          nextDueAt: now + 86400,
          consecutiveMissed: 0,
          totalPenaltyFees: 0,
          liquidated: false,
        };
        p.bank_loan_cooldown_until = now + BANK_LOAN_COOLDOWN_SEC;
        moveCash(p, now, "clean", amt, "Bank Loan", `Secured commercial bank loan of GH₵${amt.toLocaleString()} (${days}-day term)`);
        p.log.unshift({t: now, msg: `Secured GH₵${amt.toLocaleString()} Commercial Bank loan (${days}d term · GH₵${dailyPayment.toLocaleString()}/day + 3% interest).`, kind: "good",});
        return { ok: true, result: { loan: p.bank_loan, amount: amt, days, cooldownUntil: p.bank_loan_cooldown_until } };
      }
      case "bank_loan_pay": {
        const loan = p.bank_loan;
        if (!loan) throw new Error("No active bank loan");
        if (loan.liquidated) throw new Error("Syndicate assets have already been liquidated");
        const currency: "clean" | "dirty" = payload?.currency === "dirty" ? "dirty" : "clean";
        const interest = Math.round((loan.remainingBalance || 0) * 0.03);
        const principalPart = Math.min(loan.remainingBalance || 0, Math.max(1, loan.dailyPayment || 0));
        const totalDue = principalPart + interest;
        const available = BigInt(safeIntStr(currency === "dirty" ? p.dirty : p.clean));
        if (available < BigInt(totalDue)) {throw new Error(`Needs GH₵${totalDue.toLocaleString()} ${currency} cash for daily payment (Principal + 3% interest).`);}
        moveCash(p, now, currency, -totalDue, "Bank Loan", `Loan payment (${currency}): principal GH₵${principalPart.toLocaleString()} + 3% interest GH₵${interest.toLocaleString()}`);
        if (currency === "dirty") {p.heat = Math.min(100, (p.heat || 0) + 3);}
        loan.remainingBalance = Math.max(0, (loan.remainingBalance || 0) - principalPart);
        loan.daysRemaining = Math.max(0, (loan.daysRemaining || 1) - 1);
        loan.consecutiveMissed = 0;
        loan.lastBilledAt = now;
        loan.nextDueAt = now + 86400;
        const paidOff = loan.remainingBalance <= 0 || loan.daysRemaining <= 0;
        if (paidOff) {p.bank_loan = null; p.bank_loan_cooldown_until = Math.max(Number(p.bank_loan_cooldown_until || 0), now + BANK_LOAN_COOLDOWN_SEC); p.log.unshift({ t: now, msg: `Commercial Bank loan fully settled and cleared! (3-day loan cooldown active)`, kind: "good" });} else {
          p.log.unshift({
            t: now,
            msg: `Paid GH₵${totalDue.toLocaleString()} (${currency}) bank loan installment${currency === "dirty" ? " (+3 Heat)" : ""}. Remaining: GH₵${loan.remainingBalance.toLocaleString()}.`,
            kind: "good",
          });
        }
        if (p.heat >= 100) triggerArrest(p, now);
        return { ok: true, result: { paidOff, totalDue, currency, remainingBalance: p.bank_loan?.remainingBalance ?? 0 } };
      }
      case "bank_loan_miss": {
        const loan = p.bank_loan;
        if (!loan) throw new Error("No active bank loan");
        if (loan.liquidated) throw new Error("Syndicate assets have already been liquidated");
        const penalty = applyBankLoanMissPenalty(p, now, false);
        return { ok: true, result: penalty };
      }
      case "bank_loan_payoff": {
        const loan = p.bank_loan;
        if (!loan) throw new Error("No active bank loan");
        if (loan.liquidated) throw new Error("Syndicate assets have already been liquidated");
        const currency: "clean" | "dirty" = payload?.currency === "dirty" ? "dirty" : "clean";
        const totalPayoff = Math.round((loan.remainingBalance || 0) * 1.03);
        const available = BigInt(safeIntStr(currency === "dirty" ? p.dirty : p.clean));
        if (available < BigInt(totalPayoff)) {throw new Error(`Needs GH₵${totalPayoff.toLocaleString()} ${currency} cash for early payoff.`);}
        moveCash(p, now, currency, -totalPayoff, "Bank Loan", `Early payoff of remaining loan balance using ${currency} cash`);
        if (currency === "dirty") {p.heat = Math.min(100, (p.heat || 0) + 5);}
        p.bank_loan = null;
        p.bank_loan_cooldown_until = Math.max(Number(p.bank_loan_cooldown_until || 0), now + BANK_LOAN_COOLDOWN_SEC);
        p.log.unshift({t: now, msg: `Commercial Bank loan paid off early for GH₵${totalPayoff.toLocaleString()} (${currency})${currency === "dirty" ? " (+5 Heat)" : ""}! (3-day loan cooldown active)`, kind: "good",});
        if (p.heat >= 100) triggerArrest(p, now);
        return { ok: true, result: { paidOff: true, totalPayoff, currency, cooldownUntil: p.bank_loan_cooldown_until } };
      }
      case "set_turf_war_opt_in": {
        const enabled = Boolean(payload?.enabled);
        (p as any).turf_war_opt_in = enabled;
        p.log.unshift({
          t: now,
          msg: enabled
            ? "High-Stakes Opt-In Turf Wars ENABLED (+25% Rep & Clean/Dirty Bounties; enemy power bracketed 85%–115%)."
            : "High-Stakes Turf Wars set to Safe Opt-Out Mode (Zero compound plot seizures while away).",
          kind: "info",
        });
        return { ok: true, result: { turf_war_opt_in: enabled } };
      }
      case "claim_offline_income": {
        const summary: OfflineIncomeSummary | null = (p as any).offline_income_summary || null;
        let collectedNow = 0;
        (p.player_plots || []).forEach((pl) => {
          if (!pl || !pl.isUnlocked || !pl.hustleID) return;
          const hid = pl.hustleID;
          const h = HUSTLE_MAP[hid];
          const hs = p.hustles?.[hid];
          if (!h || !hs) return;
          const amt = accruedPlot(p, pl.plotID, now);
          if (amt > 0) {
            collectedNow += amt;
            hs.ts = now;
            hs.bank = 0;
            pl.ts = now;
            pl.bank = 0;
          }
        });
        if (collectedNow > 0) {
          addCash(p, "dirty", BigInt(collectedNow));
          p.lifetime = (BigInt(p.lifetime || "0") + BigInt(collectedNow)).toString();
          (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + collectedNow;
          addStoryDirtyEarned(p, collectedNow);
          (p as any).idle_collections = Number((p as any).idle_collections || 0) + 1;
          recordCash(p, now, collectedNow, "dirty", "Offline Hustles", "Collected offline street hustle earnings");
          p.log.unshift({t: now, msg: `Collected GH₵${collectedNow.toLocaleString()} dirty cash from offline hustle operations!`, kind: "good",});
        }
        (p as any).offline_income_summary = null;
        return {ok: true, result: {collectedNow, totalOfflineEarned: (summary?.autoCollected || 0) + collectedNow,},};
      }
      case "dismiss_offline_income": {(p as any).offline_income_summary = null; return { ok: true, result: {} };}
      case "emergency_retreat_battle": {
        const b = p.last_battle;
        if (b && !b.seen) {
          b.retreated = true;
          b.seen = true;
          if (Array.isArray(b.injuries) && b.injuries.length > 0) {
            b.injuries.forEach((inj) => {
              const c = p.crew.find((x) => x.id === inj.id);
              if (c) {
                c.injury = null;
                c.injured_until = 0;
                (c as any).combat_recovery = { status: "READY", releaseTimestamp: null, bailOrClinicCostCleanCedi: 0 };
              }
            });
            b.injuries = [];
          }
          if (b.won && b.loot > 0) {
            const availDirty = BigInt(p.dirty || "0");
            const forfeit = availDirty >= BigInt(b.loot) ? BigInt(b.loot) : availDirty;
            if (forfeit > 0n) {addCash(p, "dirty", -forfeit); recordCash(p, now, -Number(forfeit), "dirty", "Getaway Driver", "Forfeited raid loot during emergency extraction");}
            b.loot = 0;
          }
          b.notes = [...(b.notes || []), "Emergency Getaway Driver extracted squad — Zero Lockup/Clinic casualties (loot forfeited)"];
          p.log.unshift({t: now, msg: "Emergency Getaway Driver extracted your crew! All Lockup & Clinic casualties avoided (loot forfeited).", kind: "info",});
        }
        return { ok: true, result: { retreated: true } };
      }
      case "resolve_crew_crisis": {
        const crisis = p.crew_crisis;
        if (!crisis) throw new Error("No active crew crisis to resolve");
        const action = payload.action;
        const c = p.crew.find((x) => x.id === crisis.crew_id);
        if (action === "compensate_clean") {
          const cost = crisis.compensation_clean || 500;
          if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Need GH₵${cost.toLocaleString()} clean cash for retention compensation`);
          addCash(p, "clean", -BigInt(cost));
          recordCash(p, now, -cost, "clean", "Crew Retention", `Retention bonus for ${crisis.crew_name}`);
          if (c) c.morale = 95;
          p.crew_crisis = null;
          p.crew_crisis_cooldown = now + 600;
          p.log.unshift({t: now, msg: `Compensated ${crisis.crew_name} with GH₵${cost.toLocaleString()} clean cash! Dispute resolved, morale raised to 95%.`, kind: "good",});
          return { ok: true, result: { resolved: true, action, morale: c?.morale } };
        }
        if (action === "compensate_dirty") {
          const cost = crisis.compensation_dirty || 1200;
          if (BigInt(p.dirty) < BigInt(cost)) throw new Error(`Need GH₵${cost.toLocaleString()} dirty cash for retention bonus`);
          addCash(p, "dirty", -BigInt(cost));
          recordCash(p, now, -cost, "dirty", "Crew Retention", `Street retention bonus for ${crisis.crew_name}`);
          if (c) c.morale = 80;
          p.crew_crisis = null;
          p.crew_crisis_cooldown = now + 600;
          p.log.unshift({t: now, msg: `Handed street cash bonus of GH₵${cost.toLocaleString()} dirty to ${crisis.crew_name}! Dispute settled.`, kind: "info",});
          return { ok: true, result: { resolved: true, action, morale: c?.morale } };
        }
        if (action === "intimidate") {
          const bossPow = (p.boss_stats?.muscle || 5) * 2 + (p.boss_stats?.brains || 5) + p.level * 2;
          const successChance = Math.min(85, Math.max(30, 45 + bossPow));
          const roll = Math.random() * 100;
          if (roll <= successChance) {
            if (c) c.morale = 65;
            p.crew_crisis = null;
            p.crew_crisis_cooldown = now + 900;
            p.log.unshift({t: now, msg: `Boss Authority prevailed! Put ${crisis.crew_name} in their place. They fell back into line (+respect).`, kind: "good",});
            return { ok: true, result: { resolved: true, action, success: true } };
          } else {
            if (c) c.morale = Math.max(5, (c.morale || 30) - 15);
            crisis.compensation_clean = Math.floor(crisis.compensation_clean * 1.35);
            crisis.compensation_dirty = Math.floor(crisis.compensation_dirty * 1.35);
            p.log.unshift({t: now, msg: `Intimidation backfired! ${crisis.crew_name} stood their ground and demanded higher severance compensation!`, kind: "bad",});
            return { ok: true, result: { resolved: false, action, success: false } };
          }
        }
        if (action === "let_leave") {
          const name = crisis.crew_name;
          const cid = crisis.crew_id;
          if (c) {
            c.assign = null;
            unassignEverywhere(p, cid, true);
            p.crew = p.crew.filter((x) => x.id !== cid);
          }
          p.crew_crisis = null;
          p.crew_crisis_cooldown = now + 600;
          p.log.unshift({t: now, msg: `${name} walked out and permanently parted ways with the syndicate.`, kind: "bad",});
          return { ok: true, result: { resolved: true, action, departed: cid } };
        }
        if (action === "mediate") {
          const bonusCost = 800;
          if (BigInt(p.dirty) >= BigInt(bonusCost)) {addCash(p, "dirty", -BigInt(bonusCost));}
          if (c) c.morale = 85;
          if (crisis.rival_crew_id) {const c2 = p.crew.find((x) => x.id === crisis.rival_crew_id); if (c2) c2.morale = 85;}
          p.crew_crisis = null;
          p.crew_crisis_cooldown = now + 900;
          p.log.unshift({t: now, msg: `Mediated internal crew friction between ${crisis.crew_name} and ${crisis.rival_crew_name || "syndicate members"}. Morale restored.`, kind: "good",});
          return { ok: true, result: { resolved: true, action } };
        }
        throw new Error("Invalid crisis resolution action");
      }
      case "trigger_crew_crisis": {
        const activeCrew = (p.crew || []).filter((c) => !c.merc);
        if (!activeCrew.length) throw new Error("No active crew members in the syndicate");
        const isConflict = payload.type === "conflict" && activeCrew.length >= 2;
        const c1 = activeCrew[Math.floor(Math.random() * activeCrew.length)];
        const c2 = isConflict ? activeCrew.find((x) => x.id !== c1.id) || activeCrew[0] : null;
        const cleanCost = Math.max(500, Math.floor(c1.lvl * 250 + (c1.daily_rate || 1500) * 3));
        const dirtyCost = Math.max(1200, Math.floor(c1.lvl * 600 + (c1.daily_rate || 1500) * 7));
        if (isConflict && c2) {
          p.crew_crisis = {
            id: `crisis-${now}`,
            type: "conflict",
            title: "Internal Crew Brawl & Feud!",
            crew_id: c1.id,
            crew_name: c1.name,
            crew_arch: c1.arch,
            crew_look: c1.look,
            rival_crew_id: c2.id,
            rival_crew_name: c2.name,
            reason: "Heated argument over street territory cuts and assignment favoritism.",
            quote: `"${c1.name} and ${c2.name} are going at each other's throats! If you don't mediate or compensate them, one of them is packing their bags."`,
            compensation_clean: cleanCost,
            compensation_dirty: dirtyCost,
            morale: c1.morale || 50,
            created_at: now,
          };
        } else {
          p.crew_crisis = {
            id: `crisis-${now}`,
            type: "leave_demand",
            title: "Operative Demands Compensation or Walking Out!",
            crew_id: c1.id,
            crew_name: c1.name,
            crew_arch: c1.arch,
            crew_look: c1.look,
            reason: "Discontent with recent operations, street heat, and wage disputes.",
            quote: `"Boss, I've had other syndicates in Accra making offers. Either give me fair compensation or I'm walking out today."`,
            compensation_clean: cleanCost,
            compensation_dirty: dirtyCost,
            morale: c1.morale || 35,
            created_at: now,
          };
        }
        return { ok: true, result: { crisis: p.crew_crisis } };
      }
      case "crew_rehab": {
        const cid = payload.crew_id || payload.cid;
        const c = p.crew.find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.merc) throw new Error("Rented mercenary traits are locked by contract");
        if (c.assign?.startsWith("listed")) throw new Error(`${c.name} is listed on the multiplayer mercenary market`);
        if (!c.flaw || c.flaw === "none") throw new Error(`${c.name} has no active street flaw to clear`);
        const discount = facilityPerk(p, "infirmary") > 0 ? 0.75 : 1.0;
        const cost = Math.floor(800 * c.lvl * discount);
        if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Need GH₵${cost.toLocaleString()} clean cedis for specialist rehab`);
        moveCash(p, now, "clean", -cost, "Crew & wages", `Specialist rehab for ${c.name}`);
        c.flaw = "none";
        c.morale = Math.min(100, (c.morale ?? 85) + 30);
        (p as any).crew_healed_count = Number((p as any).crew_healed_count || 0) + 1;
        p.log.unshift({ t: now, msg: `${c.name} completed rehab and cleared their street flaw!`, kind: "good" });
        return { ok: true, result: { cleared: true } };
      }
      case "crew_dismiss": {
        const cid = payload.crew_id || payload.cid;
        const dismissed = p.crew.find((x) => x.id === cid);
        if (!dismissed) throw new Error("Crew member not found");
        if (!dismissed.merc && p.crew.filter((x) => !x.merc).length <= 1) {throw new Error("Cannot dismiss your last crew member");}
        if (dismissed.assign) throw new Error(`${dismissed.name} is busy (${dismissed.assign}) and cannot be dismissed. Unassign them first.`);
        unassignEverywhere(p, cid, true);
        if (p.rentals) {p.rentals = p.rentals.filter((l) => l.crew_id !== cid);}
        if (dismissed.merc) {
          const isSystem = !dismissed.owner_id || dismissed.owner_id === "system_npc" || (dismissed.origin_listing && (dismissed.origin_listing.ownerId === "system_npc" || !dismissed.origin_listing.ownerId));
          if (isSystem) {
            if (!p.market_listings) p.market_listings = [];
            if (dismissed.origin_listing) {
              if (!p.market_listings.some((l) => l.id === dismissed.origin_listing.id)) {
                p.market_listings.push({ ...dismissed.origin_listing, status: "available" });
              }
            } else if (dismissed.listing_id && !p.market_listings.some((l) => l.id === dismissed.listing_id)) {
              p.market_listings.push({
                id: dismissed.listing_id,
                crew: { ...dismissed, merc: false, merc_until: undefined, assign: null },
                price: dismissed.rent_price || 2000,
                hours: dismissed.rent_hours || 4,
                owner_name: dismissed.owner_name || "Merchant Exchange",
              });
            }
          }
          p.crew = p.crew.filter((x) => x.id !== cid);
          p.log.unshift({ t: now, msg: `Returned rented mercenary ${dismissed.name} back to ${isSystem ? "the merchant page" : dismissed.owner_name || "their syndicate owner"}.`, kind: "info" });
          return { ok: true, result: { dismissed: true, returned_to_merchant: true, crew_id: cid, listing_id: dismissed.listing_id } };
        }
        if (dismissed.loadout) {dismissed.loadout = {};}
        p.crew = p.crew.filter((x) => x.id !== cid);
        p.log.unshift({ t: now, msg: `Dismissed ${dismissed?.name || "crew member"} from the syndicate.`, kind: "info" });
        return { ok: true, result: { dismissed: true } };
      }
      case "pvp_attack": {
        if ((p.pvp_cd || 0) > now) throw new Error("Your crew is still regrouping");
        const pow = Math.max(1, Math.floor(calcPower(p, now)));
        const reqOpp = Math.floor(Number(payload.opp_power));
        const oppPower = Number.isFinite(reqOpp) && reqOpp > 0 ? Math.max(Math.floor(pow * 0.85), Math.min(Math.ceil(pow * 1.15), reqOpp)) : Math.floor(pow * (0.85 + Math.random() * 0.3));
        const won = testForce(p, pow * (0.9 + Math.random() * 0.2) >= oppPower);
        const loot = won ? Math.floor(oppPower * 30 + (p.level || 1) * 100) : 0;
        if (loot > 0) {moveCash(p, now, "dirty", loot, "Fights & rivals", `Turf fight win vs ${String(payload.target_name || "a rival crew").slice(0, 40)}`); addStoryDirtyEarned(p, loot);}
        if (!p.pvp_stats) p.pvp_stats = { wins: 0, losses: 0 };
        if (!p.season) p.season = { id: seasonKey(now), points: 0 };
        if (won) {
          p.pvp_stats.wins = (p.pvp_stats.wins || 0) + 1;
          (p as any).rival_hits_count = Number((p as any).rival_hits_count || 0) + 1;
          const ptsEarned = Math.floor(30 + loot / 2000);
          p.season.points = (p.season.points || 0) + ptsEarned;
          p.log.unshift({ t: now, msg: `Won a turf fight (+GH₵${loot.toLocaleString()} dirty, +${ptsEarned} Season Pts).`, kind: "good" });
        } else {
          p.pvp_stats.losses = (p.pvp_stats.losses || 0) + 1;
          p.season.points = Math.max(0, (p.season.points || 0) - 5);
          p.log.unshift({ t: now, msg: "Lost a turf fight. -5 Season Pts.", kind: "bad" });
        }
        p.pvp_cd = now + 2 * 3600;
        return { ok: true, result: { won, loot, my_power: pow, opp_power: oppPower } };
      }
      case "ranked_clash": {
        if ((p.ranked_clash_cd || 0) > now) {throw new Error(`Crew regrouping for ranked clash (${Math.ceil((p.ranked_clash_cd || 0) - now)}s left)`);}
        const myPow = Math.max(10, Math.floor(calcPower(p, now)));
        const rivalName = String(payload.rival_name || "Rival Syndicate").slice(0, 48);
        const srv = payload.server && typeof payload.server === "object" ? payload.server : null;
        const rivalPower = srv
          ? Math.max(10, Math.floor(Number(srv.rival_power) || myPow))
          : Math.max(10, Math.floor(Math.max(myPow * (0.95 + Math.random() * 0.2), Math.min(myPow * 1.15, Number(payload.rival_power) || 0))));
        const div = getDivisionForPoints(p.season?.points || 0);
        const divBonusMult = div.id === "supreme_kingpin" ? 2.0 : div.id === "high_council" ? 1.75 : div.id === "underboss_elite" ? 1.5 : div.id === "district_enforcer" ? 1.3 : div.id === "block_captain" ? 1.15 : 1.0;
        const myRoll = myPow * (0.88 + Math.random() * 0.28);
        const oppRoll = rivalPower * (0.88 + Math.random() * 0.24);
        const won = srv ? !!srv.won : testForce(p, myRoll >= oppRoll);
        p.ranked_clash_cd = now + 45;
        if (!p.season) p.season = { id: seasonKey(now), points: 0 };
        if (won) {
          const underdogBonus = rivalPower > myPow ? Math.min(120, Math.floor((rivalPower - myPow) * 0.4)) : 0;
          const ptsEarned = Math.floor((95 + underdogBonus) * divBonusMult);
          const bountyDirty = Math.floor((rivalPower * 35 + (p.level || 1) * 400) * divBonusMult);
          p.season.points = (p.season.points || 0) + ptsEarned;
          p.ranked_wins = (p.ranked_wins || 0) + 1;
          (p as any).rival_hits_count = Number((p as any).rival_hits_count || 0) + 1;
          moveCash(p, now, "dirty", bountyDirty, "Ranked Clash", `Defeated ${rivalName} in Ranked Turf Clash`);
          addStoryDirtyEarned(p, bountyDirty);
          gainXp(45);
          p.log.unshift({t: now, msg: `[RANKED VICTORY] Crushed ${rivalName}! Earned +${ptsEarned} Season Pts & GH₵${bountyDirty.toLocaleString()} dirty bounty.`, kind: "good",});
          return { ok: true, result: { won: true, points_delta: ptsEarned, bounty: bountyDirty, my_power: myPow, rival_power: rivalPower } };
        } else {
          const ptsLost = Math.min(p.season.points || 0, 25);
          p.season.points = Math.max(0, (p.season.points || 0) - ptsLost);
          p.ranked_losses = (p.ranked_losses || 0) + 1;
          p.log.unshift({t: now, msg: `[RANKED DEFEAT] Repelled by ${rivalName} (Power ${rivalPower}). Lost ${ptsLost} Season Pts. Upgrade gear & crew!`, kind: "bad",});
          return { ok: true, result: { won: false, points_delta: -ptsLost, bounty: 0, my_power: myPow, rival_power: rivalPower } };
        }
      }
      case "claim_season_milestone": {
        const msId = payload.id;
        const ms = SEASON_MILESTONES.find((m) => m.id === msId);
        if (!ms) throw new Error("Milestone not found");
        if (!p.season_milestones_claimed) p.season_milestones_claimed = [];
        if (p.season_milestones_claimed.includes(ms.id)) throw new Error("Milestone already claimed");
        if ((p.season?.points || 0) < ms.points) throw new Error(`Need ${ms.points.toLocaleString()} Season Points to claim ${ms.title}`);
        p.season_milestones_claimed.push(ms.id);
        const spGain = Math.max(1, Number(ms.reward_ap || 1));
        p.skill_points = (p.skill_points || 0) + spGain;
        p.log.unshift({t: now, msg: `[SEASON PASS] Claimed "${ms.title}" (+${spGain} SP for Crew Training)!`, kind: "good",});
        return { ok: true, result: { id: ms.id, sp: spGain, reward_ap: spGain, reward_dirty: 0, reward_clean: 0, skill_points: p.skill_points } };
      }
      case "claim_mastery": {
        const { category, tier } = payload;
        const tiers = MASTERY_TIERS[category];
        if (!tiers) throw new Error("Invalid mastery category");
        const tDef = tiers.find((t) => t.tier === Number(tier));
        if (!tDef) throw new Error("Mastery tier not found");
        if (!p.mastery) p.mastery = { claimed: {}, active_title: "Street Runner" };
        if (!p.mastery.claimed) p.mastery.claimed = {};
        const key = `${category}_${tDef.tier}`;
        if (p.mastery.claimed[key]) throw new Error("Mastery tier already claimed");
        const stats = {
          heist: Number(p.stats?.heists_completed || p.stats?.heists || 0),
          launder: Number(p.lifetime || p.total_earned || 0),
          crew: (p.crew || []).length,
          territory: Object.values(p.player_plots || {}).filter(pl => pl.isUnlocked).length + Object.values(p.fronts || {}).reduce((a, b) => a + Number(b), 0),
        };
        const curVal = stats[category] || 0;
        if (curVal < tDef.req) throw new Error(`Progress incomplete (${curVal}/${tDef.req})`);
        p.mastery.claimed[key] = true;
        addCash(p, "dirty", BigInt(tDef.rewardDirty));
        addStoryDirtyEarned(p, tDef.rewardDirty);
        recordCash(p, now, tDef.rewardDirty, "dirty", "Mastery", `Crime Mastery Unlocked: ${tDef.title}`);
        p.skill_points = (p.skill_points || 0) + tDef.rewardSp;
        p.log.unshift({t: now, msg: `[CRIME MASTERY] Unlocked title "${tDef.title}"! +GH₵${tDef.rewardDirty.toLocaleString()} dirty, +${tDef.rewardSp} SP.`, kind: "good",});
        return { ok: true, result: { category, tier: tDef.tier, rewardDirty: tDef.rewardDirty, rewardSp: tDef.rewardSp, title: tDef.title } };
      }
      case "set_active_title": {
        const { title } = payload;
        if (!title) throw new Error("Invalid title");
        if (!p.mastery) p.mastery = { claimed: {}, active_title: "Street Runner" };
        p.active_title = title;
        p.mastery.active_title = title;
        return { ok: true, result: { active_title: title } };
      }
      case "claim_achievement": {
        const achId = payload.id;
        const ach = ACHIEVEMENTS_CATALOG.find((a) => a.id === achId);
        if (!ach) throw new Error("Achievement not found");
        if (!p.achievements_claimed) p.achievements_claimed = [];
        if (!Array.isArray(p.achievement_badges)) p.achievement_badges = [];
        if (p.achievements_claimed.includes(ach.id)) throw new Error("Achievement reward already claimed");
        const curPow = calcPower(p);
        const curDef = calcDefence(p);
        const curVal = ach.getValue(p, { power: curPow, defence: curDef });
        if (curVal < ach.target) throw new Error(`Progress incomplete (${curVal}/${ach.target})`);
        p.achievements_claimed.push(ach.id);
        const badge: AchievementBadge = {
          id: ach.id,
          badge_name: getAchievementBadgeName(ach),
          tier: ach.tier,
          category: ach.category,
          earned_at: now,
        };
        if (!p.achievement_badges.some((b) => b.id === ach.id)) {
          p.achievement_badges.push(badge);
        }
        p.skill_points = (p.skill_points || 0) + ach.reward_ap;
        if (!p.season) p.season = { id: seasonKey(now), points: 0 };
        p.season.points = (p.season.points || 0) + ach.reward_season;
        gainXp(ach.reward_xp);
        p.log.unshift({
          t: now,
          msg: `[ACHIEVEMENT] Unlocked "${ach.name}"! Earned Badge "${badge.badge_name}" (${ach.tier.toUpperCase()}), +${ach.reward_ap} AP, +${ach.reward_season} Season Pts.`,
          kind: "good",
        });
        return {
          ok: true,
          result: {
            id: ach.id,
            badge,
            reward_dirty: 0,
            reward_clean: 0,
            reward_ap: ach.reward_ap,
            reward_season: ach.reward_season,
          },
        };
      }
      case "claim_all_achievements": {
        if (!p.achievements_claimed) p.achievements_claimed = [];
        if (!Array.isArray(p.achievement_badges)) p.achievement_badges = [];
        const curPow = calcPower(p);
        const curDef = calcDefence(p);
        const evalRes = evaluateAchievements(p, { power: curPow, defence: curDef });
        const claimable = evalRes.items.filter((i) => i.claimable);
        if (!claimable.length) throw new Error("No unlocked achievements waiting to be claimed");
        let totalAp = 0;
        let totalSeason = 0;
        let totalXp = 0;
        const badges: AchievementBadge[] = [];
        claimable.forEach((ach) => {
          p.achievements_claimed!.push(ach.id);
          const badge: AchievementBadge = {
            id: ach.id,
            badge_name: getAchievementBadgeName(ach),
            tier: ach.tier,
            category: ach.category,
            earned_at: now,
          };
          if (!p.achievement_badges!.some((b) => b.id === ach.id)) {
            p.achievement_badges!.push(badge);
          }
          badges.push(badge);
          totalAp += ach.reward_ap;
          totalSeason += ach.reward_season;
          totalXp += ach.reward_xp;
        });
        p.skill_points = (p.skill_points || 0) + totalAp;
        if (!p.season) p.season = { id: seasonKey(now), points: 0 };
        p.season.points = (p.season.points || 0) + totalSeason;
        gainXp(totalXp);
        p.log.unshift({
          t: now,
          msg: `[ACHIEVEMENTS] Claimed ${claimable.length} achievements! Earned ${badges.length} Badge(s), +${totalAp} AP, +${totalSeason} Season Pts.`,
          kind: "good",
        });
        return {
          ok: true,
          result: {
            count: claimable.length,
            badges,
            totalDirty: 0,
            totalClean: 0,
            totalAp,
            totalSeason,
          },
        };
      }
      case "heal_crew": {
        const isInjuredNow = (c: CrewMember) => Boolean(c.injury || (c.injured_until && c.injured_until > now));
        const isLockupCrew = (c: CrewMember) => {
          const st = (c as any).combat_recovery?.status;
          if (st === "LOCKUP") return true;
          if (st === "CLINIC") return false;
          const src = String(c.injury?.src || "").toLowerCase();
          return src.includes("police") || src.includes("arrest") || src.includes("lockup");
        };
        if (payload.checkup) {
          const injuredCount = p.crew.filter(isInjuredNow).length;
          if (injuredCount === 0) {
            (p as any).crew_healed_count = Number((p as any).crew_healed_count || 0) + 1;
            p.log.unshift({t: now, msg: "Medical Check-Up complete: entire crew roster verified 100% READY for duty.", kind: "good",});
            return { ok: true, result: { healed: [], cost: 0, checkup: true } };
          }
        }
        const ids: string[] = payload.all ? p.crew .filter((c) => isInjuredNow(c) && isLockupCrew(c) && !(c as any).combat_recovery?.unskippable) .map((c) => c.id) : [payload.cid || payload.crew_id];
        if (!ids.length || !ids[0]) {throw new Error(payload.all ? "No bailable crew in Police Lockup — unskippable sentences and clinic patients must serve their timers." : "Nobody needs bail release");}
        const list = ids .map((id) => p.crew.find((c) => c.id === id)) .filter((c): c is CrewMember => !!c && isInjuredNow(c));
        if (!list.length) throw new Error("That crew member is already READY for duty");
        const clinicOnly = list.filter((c) => !isLockupCrew(c));
        if (clinicOnly.length > 0) {const names = clinicOnly.map((c) => c.name).join(", "); throw new Error(`${names} must serve Clinic Recovery time. Use Jollof Recovery Tonics for instant healing.`);}
        const unskippableList = list.filter((c) => Boolean((c as any).combat_recovery?.unskippable));
        if (unskippableList.length > 0) {const names = unskippableList.map((c) => c.name).join(", "); throw new Error(`${names} is serving an unskippable Police Precinct sentence and cannot be bailed out or sped up.`);}
        const cost = list.reduce((a, c) => a + fastHealCost(c, now), 0);
        if (BigInt(p.clean) < BigInt(cost)) {throw new Error(`Needs clean cash: GH₵${cost.toLocaleString()} clean to post Police Lockup bail`);}
        addCash(p, "clean", -BigInt(cost));
        const label = "Police Lockup Bail Release";
        recordCash(p, now, -cost, "clean", "Medical & Bail", `${label} for ${list.map((c) => c.name).join(", ")}`);
        list.forEach((c) => {
          c.injury = null;
          c.injured_until = 0;
          (c as any).combat_recovery = { status: "READY", releaseTimestamp: null, bailOrClinicCostCleanCedi: 0 };
        });
        (p as any).crew_healed_count = Number((p as any).crew_healed_count || 0) + list.length;
        p.log.unshift({t: now, msg: `${label} cleared ${list.map((c) => c.name).join(", ")} (GH₵${cost.toLocaleString()} clean). All gear intact & READY for duty.`, kind: "good",});
        return { ok: true, result: { healed: list.map((c) => c.id), cost } };
      }
      case "assign_clinic": {
        const cid = String(payload?.cid || payload?.crew_id || "");
        const c = (p.crew || []).find((x) => x?.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.status === "kidnapped") throw new Error(`${c.name} is currently kidnapped`);
        if (c.assign === "listed") throw new Error(`${c.name} is listed on the market`);
        const rec: any = (c as any).combat_recovery;
        const isOut = Boolean(c.injury || (c.injured_until && c.injured_until > now));
        if (isOut && rec?.status === "LOCKUP") {throw new Error(`${c.name} is locked in a Police Holding Cell and cannot enter the Clinic until released.`);}
        if (isOut) throw new Error(`${c.name} is already admitted to the Clinic`);
        const { hp, max_hp } = ensureCrewHp(c);
        if (hp <= 0) {applyCrewPermadeath(p, c.id, "Fatal Wounds", now, unassignEverywhere, { reason: "0 HP Fatal Wounds" }); throw new Error(`${c.name} is KIA (0 HP) and cannot be admitted to the Clinic.`);}
        if (hp >= max_hp) throw new Error(`${c.name} is already at full HP (${max_hp}/${max_hp})`);
        if (c.assign) c.assign = null;
        unassignEverywhere(p, c.id);
        const medBefore = medicalInfo(p, now);
        const inBed = medBefore.clinic_count < medBefore.capacity;
        const heroHealMult = 1 + syndicateHeroPerkBonuses(p, now).healSpeedPct + evaluateCrewSynergies(p.crew, now).totals.healSpeedPct;
        const medicMult = hasTrait(c, "street_medic") ? TRAIT_FX.street_medic_heal : 1;
        const rate = Math.max(0.05, (inBed ? medBefore.speed : REST_RATE) * heroHealMult * medicMult);
        const hpRate = Math.max(0.08, CLINIC_BASE_HP_PER_SEC * rate);
        const missingHp = Math.max(1, max_hp - Number(c.hp ?? 0));
        const remSec = Math.max(1, Math.ceil(missingHp / hpRate));
        const releaseTimestamp = now + remSec;
        c.injury = {sev: missingHp > 200 ? 3 : missingHp > 100 ? 2 : 1, need: remSec, done: 0, at: now, src: "Clinic HP Recovery",};
        c.injured_until = releaseTimestamp;
        (c as any).combat_recovery = {status: "CLINIC", hpRecovery: true, releaseTimestamp, bailOrClinicCostCleanCedi: 0, reason: "Clinic HP Recovery",} as CrewRecoveryState;
        (p as any).med_last = now;
        p.log.unshift({t: now, msg: `${c.name} assigned to the Clinic (${hp}/${max_hp} HP). Gradual recovery active until full HP.`, kind: "info",});
        return { ok: true, result: { cid: c.id, name: c.name, hp, max_hp, remSec, release_at: releaseTimestamp } };
      }
      case "discharge_clinic": {
        const cid = String(payload?.cid || payload?.crew_id || "");
        const c = (p.crew || []).find((x) => x?.id === cid);
        if (!c) throw new Error("Crew member not found");
        const rec: any = (c as any).combat_recovery;
        if (rec?.status === "LOCKUP") {throw new Error(`${c.name} is in Police Lockup and cannot be discharged from the Clinic.`);}
        const { hp, max_hp } = ensureCrewHp(c);
        c.injury = null;
        c.injured_until = 0;
        (c as any).combat_recovery = { status: "READY", releaseTimestamp: null, bailOrClinicCostCleanCedi: 0 };
        p.log.unshift({t: now, msg: `${c.name} discharged from Clinic at ${hp}/${max_hp} HP.`, kind: "info",});
        return { ok: true, result: { cid: c.id, name: c.name, hp, max_hp } };
      }
      case "arrest_smuggle_driver": {
        const reqId = payload?.driverId ? String(payload.driverId) : "";
        const stars = Math.max(1, Math.min(5, Math.round(Number(payload?.heatLevel || payload?.tier || 1))));
        const tier = Math.max(1, Math.min(5, Math.round(Number(payload?.tier || stars))));
        const cargoName = String(payload?.cargoName || "Contraband");
        let driver = reqId ? p.crew.find((c) => c.id === reqId) : undefined;
        if (!driver) {driver = p.crew .filter((c) => !crewOut(c, now) && String(c.arch || "").toLowerCase() === "driver") .sort((a, b) => Number(b.stats?.wheels || 0) - Number(a.stats?.wheels || 0))[0];}
        if (!driver) {return { ok: true, result: { arrested: null, arrestHours: 0, tier } };}
        const durSec = getPoliceArrestDurationSec(tier, 5);
        const hours = Math.round(durSec / 3600);
        const arr = arrestCrew(p, driver, durSec, `Smuggling Busted (${cargoName} · ${stars}★ Tier ${tier})`, now, tier);
        return {ok: true, result: {arrested: arr ? { id: arr.id, name: arr.name, hours, tier, release_at: arr.release_at } : null, arrestHours: hours, tier,},};
      }
      case "buy_item_effect": {
        const { effect } = payload;
        const PRICES: Record<string, number> = { medical_boost: Math.max(1, Math.round(getPlasmaBoostCost())) };
        if (!(effect in PRICES)) throw new Error("Unknown item effect");
        const cleanCost = PRICES[effect];
        if (BigInt(p.clean) < BigInt(cleanCost)) {throw new Error(`Needs clean cash: GH₵${cleanCost.toLocaleString()} clean`);}
        addCash(p, "clean", -BigInt(cleanCost));
        if (effect === "medical_boost") {
          (p as any).medical_boost_until = now + 24 * 3600;
          recordCash(p, now, -cleanCost, "clean", "Medical", "Plasma Infusion Boost (24h)");
          p.log.unshift({ t: now, msg: `Plasma Infusion Boost activated (+50% crew recovery speed for 24h).`, kind: "good" });
        }
        return { ok: true, result: { effect, medical_boost_until: (p as any).medical_boost_until } };
      }
      case "start_tonic_brew":
      case "craft_recovery_tonic": {
        const tonicId = String(payload?.tonicId || payload?.tonic_id || payload?.tonic || "jollof_herb_tonic") as TonicId;
        const recipe = RECOVERY_TONIC_RECIPES[tonicId];
        if (!recipe) throw new Error("Unknown recovery tonic recipe");
        const pots = ensureJollofBrews(p);
        const rawSlot = payload?.slot !== undefined && payload?.slot !== null ? Number(payload.slot) : -1;
        const requestedSlot = Number.isFinite(rawSlot) ? Math.floor(rawSlot) : -1;
        const pot = requestedSlot >= 0 ? pots[requestedSlot] : pots.find((s) => !s.tonicId);
        if (!pot) {throw new Error(requestedSlot >= 0 ? `Jollof Pot #${requestedSlot + 1} is not unlocked yet.` : "All Jollof Kitchen brew pots are busy. Bottle a finished tonic or wait for a pot to free up.");}
        if (pot.tonicId) {throw new Error(`Jollof Pot #${pot.slot + 1} is already brewing.`);}
        const rawQty = Number(payload?.qty ?? 1);
        const qty = Math.max(1, Math.min(5, Number.isFinite(rawQty) ? Math.floor(rawQty) : 1));
        const totalCost = Math.max(0, Math.floor(getTonicJollofCost(p, tonicId) * qty));
        const herbs = getAvailableFarmHerbs(p);
        const herbCheck = hasHerbsForTonicRecipe(herbs, recipe, qty);
        if (!herbCheck.ok) {
          if (recipe.ingredients && herbCheck.missing.length > 0) {
            const detail = herbCheck.missing.map((m) => `${m.need}x ${HERB_SHORT_LABELS[m.herbId]} (have ${m.have})`).join(", ");
            throw new Error(`Needs ${detail} from your Farm`);
          }
          const herbsNeeded = recipe.herbQty * qty;
          const herbAvail = tonicId === "sobolo_trauma_elixir" ? herbs.premiumTotal : herbs.total;
          throw new Error(`Needs ${herbsNeeded} harvested ${tonicId === "sobolo_trauma_elixir" ? "premium " : ""}medicinal herbs from your Farm (weed cannot be used; have ${herbAvail})`);
        }
        const cleanStr = /^\d+$/.test(String(p.clean ?? "0").trim()) ? String(p.clean).trim() : String(Math.max(0, Math.floor(Number(p.clean) || 0)));
        if (BigInt(cleanStr) < BigInt(totalCost)) {throw new Error(`Needs GH₵${totalCost.toLocaleString()} clean cash for Jollof Kitchen prep`);}
        const herbsUsed = consumeFarmHerbsForRecipe(p, recipe, qty);
        addCash(p, "clean", -BigInt(totalCost));
        recordCash(p, now, -totalCost, "clean", "Jollof Kitchen", `Started brewing ${qty}x ${recipe.shortName}`);
        const brewSec = Math.max(1, Math.floor(recipe.brewTimeSec * qty));
        pot.tonicId = tonicId;
        pot.started = now;
        pot.end = now + brewSec;
        pot.qty = qty;
        if (!Array.isArray(p.log)) p.log = [];
        p.log.unshift({t: now, msg: `Simmering ${qty}x ${recipe.name} in Jollof Pot #${pot.slot + 1} (${Math.ceil(brewSec / 60)}m).`, kind: "good",});
        return {ok: true, result: {slot: pot.slot, tonicId, qty, started: pot.started, end: pot.end, brewSec, cost: totalCost, herbsUsed,},};
      }
      case "harvest_tonic_brew":
      case "collect_recovery_tonic": {
        const pots = ensureJollofBrews(p);
        const collectAll = Boolean(payload?.all);
        const targets = collectAll
          ? pots.filter((s) => Boolean(s.tonicId) && now >= s.end)
          : (() => {
              const rawSlot = payload?.slot !== undefined && payload?.slot !== null ? Number(payload.slot) : -1;
              const requestedSlot = Number.isFinite(rawSlot) ? Math.floor(rawSlot) : -1;
              const pot = requestedSlot >= 0 ? pots[requestedSlot] : pots.find((s) => Boolean(s.tonicId) && now >= s.end);
              if (!pot || !pot.tonicId) throw new Error("No active tonic brew in that Jollof pot.");
              if (now < pot.end) {throw new Error(`Tonic is still simmering (${Math.ceil(pot.end - now)}s left).`);}
              return [pot];
            })();
        if (targets.length === 0) {throw new Error("No brewed tonics are ready to bottle yet.");}
        if (!p.inv || typeof p.inv !== "object") p.inv = {};
        const collected: Array<{ slot: number; tonicId: TonicId; qty: number; stock: number }> = [];
        let totalQty = 0;
        for (const pot of targets) {
          const tid = pot.tonicId as TonicId;
          const qty = Math.max(1, Math.floor(Number(pot.qty) || 1));
          p.inv[tid] = Math.max(0, Math.floor(Number(p.inv[tid] || 0))) + qty;
          gainXp(6 * qty);
          collected.push({ slot: pot.slot, tonicId: tid, qty, stock: p.inv[tid] });
          totalQty += qty;
          pot.tonicId = null;
          pot.started = 0;
          pot.end = 0;
          pot.qty = 0;
        }
        if (!Array.isArray(p.log)) p.log = [];
        p.log.unshift({t: now, msg: `Bottled ${totalQty}x recovery tonic${totalQty > 1 ? "s" : ""} from the Jollof Kitchen.`, kind: "good",});
        return {ok: true, result: {collected, totalQty, stock: collected.length === 1 ? collected[0].stock : totalQty,},};
      }
      case "use_recovery_tonic": {
        const tonicId = String(payload?.tonicId || payload?.tonic_id || payload?.tonic || "jollof_herb_tonic") as TonicId;
        const recipe = RECOVERY_TONIC_RECIPES[tonicId];
        if (!recipe) throw new Error("Unknown recovery tonic");
        if (!p.inv || Math.floor(Number(p.inv[tonicId] || 0)) < 1) {throw new Error(`No ${recipe.shortName} in stash. Brew one in the Compound Jollof Kitchen first.`);}
        const hasEmpireEffect = Boolean(recipe.timedBuff || (recipe.heatDrop && recipe.heatDrop > 0));
        const applyEmpireTonicEffects = () => {
          let heatDropped = 0;
          if (recipe.heatDrop && recipe.heatDrop > 0) {
            const prevHeat = round2(Math.max(0, Math.min(100, Number(p.heat || 0))));
            const nextHeat = round2(Math.max(0, prevHeat - recipe.heatDrop));
            heatDropped = round2(prevHeat - nextHeat);
            p.heat = nextHeat;
            p.heat_ts = now;
            if (heatDropped > 0) {
              recordHeatAudit(p, now, -heatDropped, "Jollof Kitchen", recipe.shortName, prevHeat, nextHeat, "cool");
            }
          }
          let buffApplied: { name: string; durationSec: number; statLabel: string } | null = null;
          if (recipe.timedBuff) {
            if (!Array.isArray(p.active_consumable_buffs)) p.active_consumable_buffs = [];
            p.active_consumable_buffs = [
              ...p.active_consumable_buffs.filter((b) => b.id !== recipe.timedBuff!.id && b.expires_at > now),
              {
                id: recipe.timedBuff.id,
                name: recipe.timedBuff.name,
                category: recipe.timedBuff.category,
                stat_label: recipe.timedBuff.statLabel,
                started_at: now,
                expires_at: now + recipe.timedBuff.durationSec,
                buff: { ...recipe.timedBuff.buff },
              },
            ];
            buffApplied = {
              name: recipe.timedBuff.name,
              durationSec: recipe.timedBuff.durationSec,
              statLabel: recipe.timedBuff.statLabel,
            };
          }
          return { heatDropped, buffApplied };
        };
        const cid = String(payload?.cid || payload?.crew_id || "");
        const bossSelf = Boolean(payload?.boss_self) || (!cid && hasEmpireEffect && !(Array.isArray(p.crew) ? p.crew : []).some((c) => {
          if (!c || (c as any).combat_recovery?.status === "LOCKUP") return false;
          const { hp, max_hp } = ensureCrewHp(c);
          return Boolean(c.injury || (c.injured_until && c.injured_until > now) || hp < max_hp);
        }));
        if (bossSelf && hasEmpireEffect) {
          p.inv[tonicId] = Math.max(0, Math.floor(Number(p.inv[tonicId] || 0)) - 1);
          const { heatDropped, buffApplied } = applyEmpireTonicEffects();
          const summaryParts: string[] = [];
          if (heatDropped > 0) summaryParts.push(`-${heatDropped} Heat`);
          if (buffApplied) summaryParts.push(`${buffApplied.statLabel} (${Math.round(buffApplied.durationSec / 60)}m)`);
          p.log.unshift({ t: now, msg: `Activated ${recipe.shortName}: ${summaryParts.join(" · ")}.`, kind: "good" });
          return {
            ok: true,
            result: {
              tonicId,
              selfBuff: true,
              heatDropped,
              buffApplied,
              stock: p.inv[tonicId],
            },
          };
        }
        const crewList = Array.isArray(p.crew) ? p.crew.filter(Boolean) : [];
        const target = cid
          ? crewList.find((c) => c.id === cid)
          : crewList.find((c) => {
              if ((c as any).combat_recovery?.status === "LOCKUP") return false;
              const { hp, max_hp } = ensureCrewHp(c);
              return Boolean(c.injury || (c.injured_until && c.injured_until > now) || hp < max_hp);
            });
        if (!target) throw new Error("Select a crew operative to receive the tonic");
        const rec: any = (target as any).combat_recovery;
        const isLockup =
          rec?.status === "LOCKUP" || (target.injury as any)?.kind === "arrested" ||
          (!rec?.status &&
            (String(target.injury?.src || "").toLowerCase().includes("police") || String(target.injury?.src || "").toLowerCase().includes("arrest") || String(target.injury?.src || "").toLowerCase().includes("lockup")));
        if (isLockup && (target.injury || (target.injured_until && target.injured_until > now))) {throw new Error(`${target.name} is in Police Lockup — wait until release before using a Jollof recovery tonic.`);}
        const { hp: hpBefore, max_hp: maxHp } = ensureCrewHp(target);
        if (hpBefore <= 0) {
          applyCrewPermadeath(p, target.id, "Fatal Wounds", now, unassignEverywhere, { reason: "0 HP Fatal Wounds" });
          throw new Error(`${target.name} is KIA (0 HP) and cannot be revived with a tonic.`);
        }
        const isInjured = Boolean(target.injury || (target.injured_until && target.injured_until > now));
        const missingHp = Math.max(0, maxHp - hpBefore);
        const rawMorale = Number(target.morale ?? 85);
        const curMorale = Number.isFinite(rawMorale) ? Math.max(0, Math.min(100, rawMorale)) : 85;
        if (!isInjured && missingHp <= 0 && curMorale >= 99 && !hasEmpireEffect) {throw new Error(`${target.name} is already at full HP (${maxHp}/${maxHp}) and peak morale.`);}
        p.inv[tonicId] = Math.max(0, Math.floor(Number(p.inv[tonicId] || 0)) - 1);
        target.morale = Math.min(100, curMorale + recipe.moraleGain);
        let hpRestored = 0;
        if (missingHp > 0) {
          const healAmt = calcTonicHealAmount(tonicId, hpBefore, maxHp);
          target.hp = Math.min(maxHp, hpBefore + healAmt);
          hpRestored = Math.round(target.hp - hpBefore);
        }
        const hpAfter = Math.round(target.hp ?? maxHp);
        let discharged = false;
        let remSecAfter = 0;
        if (isInjured) {
          const med = medicalInfo(p, now);
          const pt = med.patients.find((x) => x.id === target.id);
          const rate = Math.max(0.05, Number(pt?.rate || 1));
          const hpRate = Math.max(0.08, Number(pt?.hp_rate || CLINIC_BASE_HP_PER_SEC * rate));
          const leftSec = pt ? Number(pt.left || 0) : Math.max(0, Math.ceil((target.injured_until || now) - now));
          const shouldInstantDischarge = recipe.clinicSlashPct >= 1 || (hpAfter >= maxHp && (Boolean(rec?.hpRecovery) || leftSec <= recipe.instantDischargeThresholdSec));
          if (shouldInstantDischarge) {
            target.hp = maxHp;
            target.injury = null;
            target.injured_until = 0;
            (target as any).combat_recovery = { status: "READY", releaseTimestamp: null, bailOrClinicCostCleanCedi: 0 };
            discharged = true;
            (p as any).crew_healed_count = Number((p as any).crew_healed_count || 0) + 1;
          } else if (target.injury) {
            const remainingWork = Math.max(0, target.injury.need - target.injury.done);
            const cutWork = Math.ceil(remainingWork * recipe.clinicSlashPct);
            target.injury.done = Math.min(target.injury.need, target.injury.done + cutWork);
            const leftWork = Math.max(0, target.injury.need - target.injury.done);
            const hpLeftSec = hpAfter >= maxHp ? 0 : Math.ceil(Math.max(0, maxHp - hpAfter) / hpRate);
            const injLeftSec = rec?.hpRecovery ? 0 : Math.ceil(leftWork / rate);
            const totalLeft = Math.max(hpLeftSec, injLeftSec);
            if (totalLeft <= 0) {
              target.hp = maxHp;
              target.injury = null;
              target.injured_until = 0;
              (target as any).combat_recovery = { status: "READY", releaseTimestamp: null, bailOrClinicCostCleanCedi: 0 };
              discharged = true;
              (p as any).crew_healed_count = Number((p as any).crew_healed_count || 0) + 1;
            } else {
              remSecAfter = totalLeft;
              target.injured_until = now + remSecAfter;
              (target as any).combat_recovery = {...(rec || {}), status: "CLINIC", releaseTimestamp: target.injured_until, bailOrClinicCostCleanCedi: 0,};
            }
          } else {
            const newLeft = Math.max(0, Math.floor(leftSec * (1 - recipe.clinicSlashPct)));
            if (newLeft <= 0 && hpAfter >= maxHp) {
              target.injured_until = 0;
              (target as any).combat_recovery = { status: "READY", releaseTimestamp: null, bailOrClinicCostCleanCedi: 0 };
              discharged = true;
              (p as any).crew_healed_count = Number((p as any).crew_healed_count || 0) + 1;
            } else {remSecAfter = Math.max(newLeft, hpAfter >= maxHp ? 0 : Math.ceil((maxHp - hpAfter) / hpRate)); target.injured_until = now + remSecAfter;}
          }
        }
        const { heatDropped, buffApplied } = applyEmpireTonicEffects();
        const finalHp = Math.round(target.hp ?? maxHp);
        const bonusNote = buffApplied ? ` · ${buffApplied.statLabel}` : heatDropped > 0 ? ` · -${heatDropped} Heat` : "";
        p.log.unshift({
          t: now,
          msg: discharged
            ? `${recipe.shortName} restored ${target.name} to ${finalHp}/${maxHp} HP & READY duty (+${recipe.moraleGain} Morale)${bonusNote}.`
            : hpRestored > 0
            ? `${recipe.shortName} healed ${target.name} +${hpRestored} HP (${finalHp}/${maxHp} HP) & +${recipe.moraleGain} Morale${bonusNote}.`
            : isInjured
            ? `${recipe.shortName} slashed ${target.name}'s Clinic recovery time (+${recipe.moraleGain} Morale)${bonusNote}.`
            : `${recipe.shortName} boosted ${target.name}'s morale to ${Math.round(target.morale)}%${bonusNote}.`,
          kind: "good",
        });
        return {ok: true, result: {tonicId, cid: target.id, name: target.name, discharged, remSecAfter, hp: finalHp, max_hp: maxHp, hpRestored, morale: target.morale, heatDropped, buffApplied, stock: p.inv[tonicId],},};
      }
      case "start_weapon_upgrade":
      case "craft_weapon_upgrade": {
        const upgradeId = String(payload?.upgradeId || payload?.upgrade_id || "forge_steel_barrel") as WeaponUpgradeId;
        const recipe = WEAPON_UPGRADE_RECIPES[upgradeId];
        if (!recipe) throw new Error("Unknown weapon upgrade kit recipe");
        const slots = ensureHqForgeSlots(p);
        const rawSlot = payload?.slot !== undefined && payload?.slot !== null ? Number(payload.slot) : -1;
        const requestedSlot = Number.isFinite(rawSlot) ? Math.floor(rawSlot) : -1;
        const slotObj = requestedSlot >= 0 ? slots[requestedSlot] : slots.find((s) => !s.upgradeId);
        if (!slotObj) {
          throw new Error(requestedSlot >= 0 ? `Forge Bay #${requestedSlot + 1} is not unlocked yet.` : "All HQ Forge bays are busy. Claim a finished kit or wait for a bay to free up.");
        }
        if (slotObj.upgradeId) {
          throw new Error(`Forge Bay #${slotObj.slot + 1} is already forging.`);
        }
        const rawQty = Number(payload?.qty ?? 1);
        const qty = Math.max(1, Math.min(5, Number.isFinite(rawQty) ? Math.floor(rawQty) : 1));
        const totalCost = Math.max(0, Math.floor(getWeaponUpgradeCost(p, upgradeId) * qty));
        const metals = getAvailableMineMetals(p);
        const metalCheck = hasMetalsForWeaponUpgrade(metals, recipe, qty);
        if (!metalCheck.ok) {
          const detail = metalCheck.missing.map((m) => `${m.need}x ${FORGE_METAL_LABELS[m.metal]} (have ${m.have})`).join(", ");
          throw new Error(`Needs ${detail} from Obuasi Gold Mine`);
        }
        const dirtyStr = /^\d+$/.test(String(p.dirty ?? "0").trim()) ? String(p.dirty).trim() : String(Math.max(0, Math.floor(Number(p.dirty) || 0)));
        if (BigInt(dirtyStr) < BigInt(totalCost)) {
          throw new Error(`Needs GH₵${totalCost.toLocaleString()} dirty cash for Strap Room forging`);
        }
        const metalsUsed = consumeMineMetalsForRecipe(p, recipe, qty);
        addCash(p, "dirty", -BigInt(totalCost));
        recordCash(p, now, -totalCost, "dirty", "Strap Room Forge", `Forging ${qty}x ${recipe.shortName}`);
        const forgeSec = Math.max(1, Math.floor(recipe.forgeTimeSec * qty));
        slotObj.upgradeId = upgradeId;
        slotObj.started = now;
        slotObj.end = now + forgeSec;
        slotObj.qty = qty;
        if (!Array.isArray(p.log)) p.log = [];
        p.log.unshift({ t: now, msg: `Forging ${qty}x ${recipe.name} in Forge Bay #${slotObj.slot + 1} (${Math.ceil(forgeSec / 60)}m).`, kind: "good" });
        return { ok: true, result: { slot: slotObj.slot, upgradeId, qty, started: slotObj.started, end: slotObj.end, forgeSec, cost: totalCost, metalsUsed } };
      }
      case "collect_weapon_upgrade": {
        const slots = ensureHqForgeSlots(p);
        const collectAll = Boolean(payload?.all);
        const targets = collectAll
          ? slots.filter((s) => Boolean(s.upgradeId) && now >= s.end)
          : (() => {
              const rawSlot = payload?.slot !== undefined && payload?.slot !== null ? Number(payload.slot) : -1;
              const requestedSlot = Number.isFinite(rawSlot) ? Math.floor(rawSlot) : -1;
              const slotObj = requestedSlot >= 0 ? slots[requestedSlot] : slots.find((s) => Boolean(s.upgradeId) && now >= s.end);
              if (!slotObj || !slotObj.upgradeId) throw new Error("No active weapon upgrade in that Forge bay.");
              if (now < slotObj.end) throw new Error(`Upgrade kit is still forging (${Math.ceil(slotObj.end - now)}s left).`);
              return [slotObj];
            })();
        if (targets.length === 0) throw new Error("No forged weapon upgrades are ready to claim yet.");
        if (!p.inv || typeof p.inv !== "object") p.inv = {};
        const collected: Array<{ slot: number; upgradeId: WeaponUpgradeId; qty: number; stock: number }> = [];
        let totalQty = 0;
        for (const slotObj of targets) {
          const uid = slotObj.upgradeId as WeaponUpgradeId;
          const qty = Math.max(1, Math.floor(Number(slotObj.qty) || 1));
          p.inv[uid] = Math.max(0, Math.floor(Number(p.inv[uid] || 0))) + qty;
          gainXp(8 * qty);
          collected.push({ slot: slotObj.slot, upgradeId: uid, qty, stock: p.inv[uid] });
          totalQty += qty;
          slotObj.upgradeId = null;
          slotObj.started = 0;
          slotObj.end = 0;
          slotObj.qty = 0;
        }
        if (!Array.isArray(p.log)) p.log = [];
        p.log.unshift({ t: now, msg: `Claimed ${totalQty}x forged weapon upgrade kit${totalQty > 1 ? "s" : ""} from the Strap Room Forge.`, kind: "good" });
        return { ok: true, result: { collected, totalQty, stock: collected.length === 1 ? collected[0].stock : totalQty } };
      }
      case "apply_weapon_upgrade": {
        const upgradeId = String(payload?.upgradeId || payload?.upgrade_id || "") as WeaponUpgradeId;
        const recipe = WEAPON_UPGRADE_RECIPES[upgradeId];
        if (!recipe) throw new Error("Unknown weapon upgrade kit");
        if (!p.inv || Math.floor(Number(p.inv[upgradeId] || 0)) < 1) {
          throw new Error(`No ${recipe.shortName} in stash. Forge one in the Command HQ Strap Room first.`);
        }
        const gearUid = String(payload?.uid || payload?.gearUid || "");
        const g = (p.gear || []).find((x) => x.uid === gearUid);
        if (!g) throw new Error("Select a weapon from your Armory to upgrade");
        const def = GEAR_MAP[g.id];
        if (!def || !isUpgradeableWeaponSlot(def.slot)) {
          throw new Error("Weapon upgrade kits can only be fitted onto Primary, Secondary, or Melee weapons");
        }
        const prevLvl = Math.max(0, Math.floor(Number(g.lvl || 0)));
        const nextLvl = Math.min(WEAPON_MAX_LVL, prevLvl + recipe.lvlGain);
        const existingMod = (g as any).forge_mod as WeaponForgeMod | undefined;
        if (prevLvl >= WEAPON_MAX_LVL && existingMod?.id === upgradeId) {
          throw new Error(`${def.name} already has ${recipe.shortName} fitted at max level (+${WEAPON_MAX_LVL})`);
        }
        p.inv[upgradeId] = Math.max(0, Math.floor(Number(p.inv[upgradeId] || 0)) - 1);
        g.lvl = nextLvl;
        const newMod: WeaponForgeMod = {
          id: upgradeId,
          name: recipe.name,
          shortName: recipe.shortName,
          bonusPower: recipe.bonusPower,
          statBonuses: { ...recipe.statBonuses },
          appliedAt: now,
        };
        (g as any).forge_mod = newMod;
        p.pass.xp = (p.pass.xp || 0) + 12;
        p.season.points = (p.season.points || 0) + 12;
        gainXp(14);
        p.log.unshift({
          t: now,
          msg: `Fitted ${recipe.shortName} onto ${def.name} (+${nextLvl} Lv · +${recipe.bonusPower} Power).`,
          kind: "good",
        });
        return {
          ok: true,
          result: {
            upgradeId,
            uid: g.uid,
            name: def.name,
            prevLvl,
            lvl: nextLvl,
            forge_mod: newMod,
            stock: p.inv[upgradeId],
          },
        };
      }
      case "rival_log_seen": {(p as any).rival_log_seen = now; return { ok: true, result: {} };}
      case "away_summary_seen": {p.away_summary = null; return { ok: true, result: {} };}
      case "medical_seen": {(p as any).med_healed = 0; return { ok: true, result: {} };}
      case "resolve_archrival_event": {
        const ev = p.archrival_event;
        if (!ev) throw new Error("No active archrival event");
        if (payload.event_id && ev.id && payload.event_id !== ev.id) throw new Error("That crisis was already resolved");
        const ALIAS: Record<string, string> = { rescue: "rescue_raid", fight: "fight_back", police_tip: "snitch" };
        let choice = ALIAS[payload.choice] || payload.choice;
        if (choice === "pay_ransom") choice = BigInt(p.dirty) >= BigInt(ev.ransom_dirty || 5000) ? "pay_ransom_dirty" : "pay_ransom_clean";
        const VALID: Record<string, string[]> = {
          rival_war: ["intervene", "scavenge", "observe", "snitch", "ignore", "attack", "payoff_dirty", "payoff_clean"],
          kidnap: ["rescue_raid", "pay_ransom_dirty", "pay_ransom_clean", "snitch", "ignore", "attack"],
          ambush: ["fight_back", "bribe", "bribe_clean", "evade", "snitch", "ignore", "attack"],
        };
        Object.keys(RIVAL_EVENT_TYPES).forEach((k) => (VALID[k] = ["snitch", "ignore", "attack", "payoff_dirty", "payoff_clean", "bribe", "repair", "retain", "evade", "truce", "ambush_envoy", "fund_mole"]));
        if (!(VALID[ev.type] || []).includes(choice)) throw new Error(`Unknown choice "${payload.choice}" for this crisis`);
        if (!p.prestige) p.prestige = { count: 0, respect: 0 };
        const snap = { dirty: BigInt(p.dirty), clean: BigInt(p.clean), heat: p.heat, respect: p.prestige.respect || 0 };
        (p as any)._inj = [];
        const target = ev.rival_id || ev.rival1_id;
        const tName = ev.rival_name || ev.rival1_name || "the rivals";
        const tRival = RIVAL_MAP[target];
        const victimC = ev.type === "kidnap" ? p.crew.find((c) => c.id === ev.crew_id) : null;
        const addRespect = (d: number) => { p.prestige.respect = Math.max(0, Math.round(((p.prestige.respect || 0) + d) * 100) / 100); };
        const evHeat = Number(ev.heat_delta) > 0 ? Number(ev.heat_delta) : 10;
        const evGrudge = Number(ev.grudge_delta) > 0 ? Number(ev.grudge_delta) : 10;
        let battleRep: any = null;
        if (choice === "snitch") {
          RIVALS.forEach((r) => { if (r.id !== target && r.id !== ev.rival2_id) p.grudges[r.id] = Math.min(100, (p.grudges[r.id] || 0) + 15); });
          (p as any).snitch_until = Math.max(Number((p as any).snitch_until) || 0, now) + 3600;
          p.heat = Math.max(0, p.heat - 10);
          if (victimC) victimC.status = "active";
          p.log.unshift({ t: now, msg: `You tipped the police about ${tName}. Heat −10, but word spread: every other syndicate's grudge +15 and they will hit harder for the next hour.`, kind: "info" });
        } else if (choice === "ignore") {
          const rLoss = ev.type === "mole_offer" ? 0 : -(Number(ev.respect_delta) > 0 ? Number(ev.respect_delta) * 0.65 : 0.1);
          if (rLoss) addRespect(rLoss);
          if (ev.type === "kidnap" && victimC) {
            victimC.status = "active";
            injureCrew(p, victimC, 2, `captivity with ${tName}`, now);
            p.log.unshift({ t: now, msg: `You ignored ${tName}'s demands. ${ev.crew_name} was beaten and dumped back on the street. Respect lost.`, kind: "bad" });
          } else if (ev.type === "ambush") {
            const lose = BigInt(Math.min(Number(p.dirty), Number(ev.fee_dirty || (1500 + p.level * 100))));
            addCash(p, "dirty", -lose);
            if (lose > 0n) recordCash(p, now, -Number(lose), "dirty", "Ambush", `Convoy robbed by ${tName}`);
            p.log.unshift({ t: now, msg: `You let ${tName} take the convoy (−GH₵${Number(lose).toLocaleString()} dirty). The street noticed. Respect lost.`, kind: "bad" });
          } else if (RIVAL_EVENT_TYPES[ev.type]) {(p as any)._note = applyRivalIgnore(p, ev, now); p.log.unshift({ t: now, msg: `You ignored ${tName}: ${(p as any)._note}.`, kind: "bad" });} else {p.log.unshift({ t: now, msg: `You ignored the war in ${ev.location}. The street sees you as soft. Respect lost.`, kind: "bad" });}
        } else if (choice === "attack") {
          const myP = calcPower(p);
          const theirP = tRival ? Math.max(10, Math.round(getRivalPower(tRival, p, now) * 0.7)) : Math.round(myP * 0.9);
          const chance = Math.max(0.12, Math.min(0.9, myP / (myP + theirP)));
          const won = testForce(p, Math.random() < chance);
          const baseLoot = Number(ev.loot_reward || (2600 + p.level * 400 + Math.floor(theirP * 20)));
          const loot = won ? rollMoney(baseLoot, 0.85, 1.25, Math.random, 100) : 0;
          const lost = won ? 0 : Math.min(Number(p.dirty), Math.max(800, Math.min(Number(ev.fee_dirty || 3000), Math.floor(Number(p.dirty) * 0.1))));
          if (won) {
            addCash(p, "dirty", BigInt(loot));
            addStoryDirtyEarned(p, loot);
            recordCash(p, now, loot, "dirty", "Archrival Attack", `Attacked ${tName}`);
            addRespect(Math.max(0.12, Number(ev.respect_delta) || 0.2));
            p.grudges[target] = Math.min(100, (p.grudges[target] || 0) + evGrudge);
            if (ev.type === "informant_leak") p.heat = Math.max(0, p.heat - 8);
            if (victimC) victimC.status = "active";
            p.heat = Math.min(100, p.heat + heatGain(p, Math.max(4, Math.floor(evHeat * 0.55))));
          } else {
            addCash(p, "dirty", -BigInt(lost));
            if (lost > 0) recordCash(p, now, -lost, "dirty", "Archrival Attack", `Beaten back by ${tName}`);
            addRespect(-0.2);
            p.heat = Math.min(100, p.heat + heatGain(p, evHeat));
            if (victimC) { victimC.status = "active"; injureCrew(p, victimC, 3, `the failed attack on ${tName}`, now); }
            else if (RIVAL_EVENT_TYPES[ev.type]) { const fit = p.crew.filter((c) => !c.merc && !crewOut(c)); if (fit.length) injureCrew(p, fit[Math.floor(Math.random() * fit.length)], 2, `the failed attack on ${tName}`, now); }
          }
          battleRep = makeBattle(p, now, {
            kind: "attack", won, title: `Attack on ${tName}`,
            us: { power: myP }, them: { name: tName, boss: tRival?.boss || tName, power: theirP },
            loot, lost, heat: won ? heatGain(p, Math.max(4, Math.floor(evHeat * 0.55))) : heatGain(p, evHeat), damage: {}, notes: [won ? `${tName} driven off their corner` : `${tName} beat your crew back`],
          } as any);
          bestsInc(p, won ? "hits_won" : "hits_lost");
          p.log.unshift({ t: now, msg: won ? `You hit ${tName} first and won! +GH₵${loot.toLocaleString()} dirty, respect up.` : `Your attack on ${tName} failed. −GH₵${lost.toLocaleString()} dirty, respect down.`, kind: won ? "good" : "bad" });
        }
        if (choice === "snitch" || choice === "ignore" || choice === "attack") {
          p.archrival_event = null;
          const res: any = {
            resolved: true, choice, type: ev.type, won: battleRep ? battleRep.won : undefined,
            dirty: (BigInt(p.dirty) - snap.dirty).toString(), clean: (BigInt(p.clean) - snap.clean).toString(),
            heat: Math.round(p.heat - snap.heat), respect: Math.round(((p.prestige.respect || 0) - snap.respect) * 100) / 100,
            injuries: (p as any)._inj || [], battle: battleRep,
          };
          if (battleRep) { battleRep.respect = res.respect; battleRep.injuries = res.injuries; }
          delete (p as any)._inj;
          res.note = (p as any)._note; delete (p as any)._note;
          logRivalEvent(p, ev, now, { choice, resolved_t: now, outcome: { dirty: Number(res.dirty), clean: Number(res.clean), respect: res.respect, heat: res.heat, injuries: res.injuries.map((x: any) => `${x.name} (${x.sev_name})`), won: res.won, note: res.note } });
          (p as any).last_crisis = { t: now, ...res, battle: undefined };
          return { ok: true, result: res };
        }
        if (ev.type === "rival_war") {
          if (choice === "intervene") {
            p.grudges[ev.rival1_id] = Math.max(0, (p.grudges[ev.rival1_id] || 0) - 20);
            p.grudges[ev.rival2_id] = Math.min(100, (p.grudges[ev.rival2_id] || 0) + 25);
            const loot = Number(ev.intervene_loot || ev.loot_reward || 6500);
            addCash(p, "dirty", BigInt(loot));
            addStoryDirtyEarned(p, loot);
            recordCash(p, now, loot, "dirty", "Rival War", `Intervened in ${ev.location} war`);
            p.log.unshift({t: now, msg: `Backed ${ev.rival1_name} in ${ev.location}! Seized GH₵${loot.toLocaleString()} dirty loot. ${ev.rival1_name} allied, ${ev.rival2_name} enraged!`, kind: "good",});
          } else if (choice === "scavenge") {
            const loot = Number(ev.scavenge_loot || 3500);
            addCash(p, "dirty", BigInt(loot));
            addStoryDirtyEarned(p, loot);
            p.heat = Math.min(100, p.heat + heatGain(p, evHeat));
            recordCash(p, now, loot, "dirty", "Rival War", `Scavenged ruins in ${ev.location}`);
            p.log.unshift({t: now, msg: `Scavenged the shootout aftermath in ${ev.location}! Recovered GH₵${loot.toLocaleString()} dirty cash (+${evHeat} heat).`, kind: "good",});
          } else {addRespect(0.08); p.log.unshift({t: now, msg: `Observed ${ev.rival1_name} and ${ev.rival2_name} exhaust their forces. Zero syndicate casualties.`, kind: "info",});}
        } else if (ev.type === "kidnap") {
          const victim = p.crew.find((c) => c.id === ev.crew_id);
          if (choice === "pay_ransom_dirty") {
            const ransom = Number(ev.ransom_dirty || ev.fee_dirty || 4000);
            if (BigInt(p.dirty) < BigInt(ransom)) throw new Error("Not enough dirty cash for ransom!");
            addCash(p, "dirty", -BigInt(ransom));
            recordCash(p, now, -ransom, "dirty", "Rival Kidnap", `Paid ransom for ${ev.crew_name}`);
            if (victim) {victim.status = "active"; victim.morale = Math.max(20, (victim.morale || 85) - 10);}
            p.log.unshift({t: now, msg: `Paid GH₵${ransom.toLocaleString()} ransom to ${ev.rival_name}! ${ev.crew_name} returned safely.`, kind: "info",});
          } else if (choice === "pay_ransom_clean") {
            const ransom = Number(ev.ransom_clean || ev.fee_clean || 1800);
            if (BigInt(p.clean) < BigInt(ransom)) throw new Error("Not enough clean cash for ransom!");
            addCash(p, "clean", -BigInt(ransom));
            recordCash(p, now, -ransom, "clean", "Rival Kidnap", `Diplomatic clean payment for ${ev.crew_name}`);
            if (victim) {victim.status = "active";}
            p.log.unshift({t: now, msg: `Secured diplomatic release of ${ev.crew_name} with GH₵${ransom.toLocaleString()} clean tribute.`, kind: "good",});
          } else if (choice === "rescue_raid") {
            const myPower = calcPower(p);
            const won = testForce(p, myPower >= 40 || Math.random() < 0.75);
            if (victim) victim.status = "active";
            const rv = RIVAL_MAP[ev.rival_id];
            const loot = Number(ev.rescue_loot || ev.loot_reward || 4500);
            makeBattle(p, now, {
              kind: "rescue", won, title: `Rescue ${ev.crew_name}`,
              us: { power: myPower, crew: battleCrew(p, victim ? [victim.id] : undefined).concat(battleCrew(p).filter((c) => c.id !== victim?.id)).slice(0, 3) },
              them: { name: ev.rival_name || "Kidnappers", boss: rv?.boss || ev.rival_name || "Kidnappers", power: rv ? Math.round(getRivalPower(rv, p, now) * 0.5) : 40 },
              loot: won ? loot : 0, lost: 0, heat: won ? 0 : heatGain(p, 20), damage: {}, notes: [`${ev.crew_name} freed`],
            });
            if (won) {
              addCash(p, "dirty", BigInt(loot));
              addStoryDirtyEarned(p, loot);
              p.grudges[ev.rival_id] = Math.min(100, (p.grudges[ev.rival_id] || 0) + 25);
              recordCash(p, now, loot, "dirty", "Rescue Raid", `Assaulted ${ev.rival_name} hideout`);
              p.log.unshift({t: now, msg: `RESCUE SUCCESS! Stormed ${ev.rival_name} safehouse, freed ${ev.crew_name}, and seized GH₵${loot.toLocaleString()} cash!`, kind: "good",});
            } else {p.heat = Math.min(100, p.heat + heatGain(p, 20)); p.log.unshift({t: now, msg: `Messy rescue: ${ev.crew_name} broke out under gunfire, but police heat spiked +20!`, kind: "bad",});}
          }
        } else if (ev.type === "ambush") {
          if (choice === "fight_back") {
            const won = testForce(p, Math.random() < 0.7);
            const rv = RIVAL_MAP[ev.rival_id];
            const myP = calcPower(p);
            const loot = Number(ev.ambush_loot || ev.loot_reward || 3200);
            makeBattle(p, now, {
              kind: "ambush", won, title: `Ambush by ${ev.rival_name || "rivals"}`,
              us: { power: myP }, them: { name: ev.rival_name || "Ambushers", boss: rv?.boss || ev.rival_name || "Gunmen", power: rv ? Math.round(getRivalPower(rv, p, now) * 0.6) : Math.round(myP * 0.8) },
              loot: won ? loot : 0, lost: 0, heat: won ? 0 : heatGain(p, evHeat), damage: won ? {} : { vehicle: 1 }, notes: [won ? "Ambushers wiped out" : "Escaped with vehicle damage"],
            });
            if (won) {
              addCash(p, "dirty", BigInt(loot));
              addStoryDirtyEarned(p, loot);
              recordCash(p, now, loot, "dirty", "Ambush", `Repelled ${ev.rival_name} ambush`);
              p.log.unshift({t: now, msg: `Ambush repelled! Wiped out ${ev.rival_name} ambushers and seized GH₵${loot.toLocaleString()} street cash.`, kind: "good",});
            } else {p.heat = Math.min(100, p.heat + heatGain(p, evHeat)); p.log.unshift({t: now, msg: `Fought off ambushers with vehicle damage. Heat increased +${evHeat}.`, kind: "bad",});}
          } else if (choice === "bribe") {
            const cost = Number(ev.bribe_cost || ev.fee_dirty || 2500);
            if (BigInt(p.dirty) < BigInt(cost)) throw new Error("Not enough dirty cash for bribe!");
            addCash(p, "dirty", -BigInt(cost));
            recordCash(p, now, -cost, "dirty", "Ambush", `Bribed ${ev.rival_name} corner`);
            p.log.unshift({t: now, msg: `Bribed corner gunmen (GH₵${cost.toLocaleString()} dirty) to pass safely.`, kind: "info",});
          } else if (choice === "bribe_clean") {
            const cost = Number(ev.bribe_clean_cost || ev.fee_clean || 1200);
            if (BigInt(p.clean) < BigInt(cost)) throw new Error("Not enough clean cash for diplomatic clearance!");
            addCash(p, "clean", -BigInt(cost));
            recordCash(p, now, -cost, "clean", "Ambush", `Diplomatic pass tribute to ${ev.rival_name}`);
            p.log.unshift({t: now, msg: `Secured safe passage through ${ev.rival_name}'s territory with GH₵${cost.toLocaleString()} clean cash.`, kind: "good",});
          } else if (choice === "evade") {
            const slipped = Math.random() < 0.72;
            if (slipped) { addRespect(0.05); p.log.unshift({t: now, msg: `High-speed evasion through traffic! Outmaneuvered ambushers with zero cash loss.`, kind: "good",}); }
            else { p.heat = Math.min(100, p.heat + heatGain(p, Math.max(5, Math.floor(evHeat * 0.6)))); p.log.unshift({t: now, msg: `Scrambled out of the trap — zero cash lost, but sirens spotted you (+${Math.max(5, Math.floor(evHeat * 0.6))} heat).`, kind: "bad",}); }
          }
        } else if (choice === "repair") {
          const cost = Number(ev.repair_cost || ev.fee_clean || 1200);
          if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Not enough clean cash! Need GH₵${cost.toLocaleString()} clean.`);
          addCash(p, "clean", -BigInt(cost));
          recordCash(p, now, -cost, "clean", "Rival events", `Emergency repair at ${ev.target}`);
          if (ev.hid && p.hustles[ev.hid]) { if (!p.hustle_condition) p.hustle_condition = {}; p.hustle_condition[ev.hid] = Math.min(100, (p.hustle_condition[ev.hid] ?? 100) + 15); }
          else if (ev.front) { if (!p.front_condition) p.front_condition = {}; p.front_condition[ev.front] = Math.min(100, (p.front_condition[ev.front] ?? 100) + 15); }
          p.log.unshift({t: now, msg: `Dispatched emergency tech crew to ${ev.target} (GH₵${cost.toLocaleString()} clean). Condition reinforced +15%!`, kind: "good",});
        } else if (choice === "retain") {
          const cost = Number(ev.fee_clean || ev.ransom_clean || 1000);
          if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Not enough clean cash! Need GH₵${cost.toLocaleString()} clean.`);
          addCash(p, "clean", -BigInt(cost));
          recordCash(p, now, -cost, "clean", "Rival events", `Retention bonus for ${ev.crew_name || "crew"}`);
          const c = p.crew.find((x) => x.id === ev.crew_id);
          if (c) { c.morale = Math.min(100, (c.morale ?? 85) + 18); }
          addRespect(0.08);
          p.log.unshift({t: now, msg: `Paid GH₵${cost.toLocaleString()} clean retention bonus to ${ev.crew_name || "operative"} (+18 morale). ${tName} scouts walked away empty-handed.`, kind: "good",});
        } else if (choice === "evade") {
          if (Math.random() < 0.65) { addRespect(0.06); p.log.unshift({t: now, msg: `Rerouted around ${tName} along back roads with zero cash loss.`, kind: "good",}); }
          else { const lose = Math.min(Number(p.dirty), Math.round(Number(ev.fee_dirty || 1800) * 0.45)); if (lose > 0) { addCash(p, "dirty", -BigInt(lose)); recordCash(p, now, -lose, "dirty", "Rival events", `Partial spill dodging ${tName}`); } p.heat = Math.min(100, p.heat + heatGain(p, 6)); p.log.unshift({t: now, msg: `Slipped past ${tName} after a rough chase (−GH₵${lose.toLocaleString()} dirty, +6 heat).`, kind: "bad",}); }
        } else if (choice === "truce") {
          const cost = Number(ev.fee_clean || ev.ransom_clean || 900);
          if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Not enough clean cash! Need GH₵${cost.toLocaleString()} clean.`);
          addCash(p, "clean", -BigInt(cost));
          recordCash(p, now, -cost, "clean", "Rival Diplomacy", `Signed ceasefire with ${tName}`);
          p.grudges[target] = Math.max(0, (p.grudges[target] || 0) - 22);
          p.heat = Math.max(0, p.heat - 8);
          addRespect(0.12);
          if (!p.rival_relations) p.rival_relations = {};
          p.rival_relations[target] = Math.min(100, (p.rival_relations[target] || 50) + 15);
          p.log.unshift({t: now, msg: `Signed a quiet truce with ${tName} (GH₵${cost.toLocaleString()} clean). Grudge −22, heat −8, standing improved.`, kind: "good",});
        } else if (choice === "ambush_envoy") {
          const loot = Number(ev.loot_reward || 4000);
          addCash(p, "dirty", BigInt(loot));
          addStoryDirtyEarned(p, loot);
          recordCash(p, now, loot, "dirty", "Rival War", `Double-crossed ${tName} envoy`);
          p.grudges[target] = Math.min(100, (p.grudges[target] || 0) + 25);
          const hAdd = heatGain(p, 10, now);
          p.heat = Math.min(100, p.heat + hAdd);
          addRespect(0.18);
          p.log.unshift({t: now, msg: `Double-crossed ${tName}'s envoy! Seized GH₵${loot.toLocaleString()} dirty cash, but grudge jumped +25 and heat +${hAdd}.`, kind: "bad",});
        } else if (choice === "fund_mole") {
          const cost = Number(ev.fee_dirty || 1800);
          if (BigInt(p.dirty) < BigInt(cost)) throw new Error(`Not enough dirty cash! Need GH₵${cost.toLocaleString()} dirty.`);
          addCash(p, "dirty", -BigInt(cost));
          recordCash(p, now, -cost, "dirty", "Rival Intel", `Funded mole inside ${tName}`);
          if (Math.random() < 0.72) {
            const loot = Number(ev.loot_reward || Math.round(cost * 2.1));
            addCash(p, "dirty", BigInt(loot));
            addStoryDirtyEarned(p, loot);
            recordCash(p, now, loot, "dirty", "Rival Intel", `${tName} mole stash score`);
            addRespect(0.15);
            p.grudges[target] = Math.max(0, (p.grudges[target] || 0) - 6);
            p.log.unshift({t: now, msg: `Mole delivered! Raided ${tName}'s unguarded drop for GH₵${loot.toLocaleString()} dirty cash.`, kind: "good",});
          } else {
            p.heat = Math.min(100, p.heat + heatGain(p, 8));
            p.grudges[target] = Math.min(100, (p.grudges[target] || 0) + 12);
            p.log.unshift({t: now, msg: `The mole was a setup! Lost GH₵${cost.toLocaleString()} dirty, ${tName} grudge +12, heat +8.`, kind: "bad",});
          }
        } else if (choice === "payoff_dirty" || choice === "bribe") {
          const cost = Number(ev.fee_dirty || ev.ransom_dirty || ev.bribe_cost || 2500);
          if (BigInt(p.dirty) < BigInt(cost)) throw new Error(`Not enough dirty cash! Need GH₵${cost.toLocaleString()} dirty.`);
          addCash(p, "dirty", -BigInt(cost));
          recordCash(p, now, -cost, "dirty", "Archrival Payoff", `Settled ${ev.label || ev.type} with ${tName}`);
          p.grudges[target] = Math.max(0, (p.grudges[target] || 0) - evGrudge);
          if (!p.rival_relations) p.rival_relations = {};
          p.rival_relations[target] = Math.min(100, (p.rival_relations[target] || 50) + 5);
          p.log.unshift({t: now, msg: `Paid off ${tName} with GH₵${cost.toLocaleString()} dirty cash to settle ${ev.title || "the crisis"}. Grudge −${evGrudge}.`, kind: "info",});
        } else if (choice === "payoff_clean") {
          const cost = Number(ev.fee_clean || ev.ransom_clean || ev.bribe_clean_cost || 1200);
          if (BigInt(p.clean) < BigInt(cost)) throw new Error(`Not enough clean cash! Need GH₵${cost.toLocaleString()} clean.`);
          addCash(p, "clean", -BigInt(cost));
          recordCash(p, now, -cost, "clean", "Archrival Payoff", `Diplomatic settlement of ${ev.label || ev.type} with ${tName}`);
          p.grudges[target] = Math.max(0, (p.grudges[target] || 0) - 15);
          if (ev.type === "informant_leak" || ev.type === "mole_offer") p.heat = Math.max(0, p.heat - 10);
          if (!p.rival_relations) p.rival_relations = {};
          p.rival_relations[target] = Math.min(100, (p.rival_relations[target] || 50) + 10);
          p.log.unshift({t: now, msg: `Delivered diplomatic payment of GH₵${cost.toLocaleString()} clean to ${tName}. Grudge −15, relationship +10.`, kind: "good",});
        }
        p.archrival_event = null;
        if (victimC && victimC.status === "kidnapped") victimC.status = "active";
        const battleNow = p.last_battle && p.last_battle.t === now ? p.last_battle : null;
        const res2: any = {
          resolved: true, choice, type: ev.type, won: battleNow ? battleNow.won : undefined,
          dirty: (BigInt(p.dirty) - snap.dirty).toString(), clean: (BigInt(p.clean) - snap.clean).toString(),
          heat: Math.round(p.heat - snap.heat), respect: Math.round(((p.prestige.respect || 0) - snap.respect) * 100) / 100,
          injuries: (p as any)._inj || [], battle: battleNow,
        };
        delete (p as any)._inj;
        logRivalEvent(p, ev, now, { choice, resolved_t: now, outcome: { dirty: Number(res2.dirty), clean: Number(res2.clean), respect: res2.respect, heat: res2.heat, injuries: res2.injuries.map((x: any) => `${x.name} (${x.sev_name})`), won: res2.won } });
        (p as any).last_crisis = { t: now, ...res2, battle: undefined };
        return { ok: true, result: res2 };
      }
      case "bet_place": {
        const stake_currency = (payload.stake_currency || payload.currency) as "clean" | "dirty";
        const rawAmount = payload.stake_amount !== undefined ? payload.stake_amount : payload.stake !== undefined ? payload.stake : payload.amount;
        const { multiplier } = payload;
        const testToolsOn = isTestToolsEnabled();
        const force_outcome = testToolsOn ? payload.force_outcome : undefined;
        const vipTable = testToolsOn && !!payload.vip;
        if (!stake_currency || !["clean", "dirty"].includes(stake_currency)) {throw new Error("Invalid stake currency. Choose Clean or Dirty.");}
        const stake = Math.floor(Number(rawAmount));
        if (isNaN(stake) || stake < BETTING_CONFIG.min_stake) {throw new Error(`Minimum stake is GH₵${BETTING_CONFIG.min_stake.toLocaleString()} cedis.`);}
        if (stake > BETTING_CONFIG.max_stake_base && !vipTable) {throw new Error(`Table maximum is GH₵${BETTING_CONFIG.max_stake_base.toLocaleString()} cedis.`);}
        if (BigInt(p[stake_currency]) < BigInt(stake)) {throw new Error(`Insufficient ${stake_currency} cedis in your wallet!`);}
        const tier = BETTING_TIERS.find((t) => Math.abs(t.multiplier - Number(multiplier)) < 0.01) || BETTING_TIERS[2];
        const prob = tier.probability;
        const takeRate = BETTING_CONFIG.take_rate;
        addCash(p, stake_currency, -BigInt(stake));
        recordCash(p, now, -stake, stake_currency, "Betting Exchange", `Placed ${tier.multiplier}x wager (${stake_currency})`);
        const roll = Math.random();
        const won = force_outcome === "win" ? true : force_outcome === "loss" ? false : roll < prob;
        const betId = `bet_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        let grossPayout = 0;
        let takeAmount = 0;
        let netCleanPayout = 0;
        if (!p.betting) {
          p.betting = {
            history: [],
            stats: {total_bets: 0, total_won: 0, total_lost: 0, total_staked_clean: 0, total_staked_dirty: 0, total_clean_paid_out: 0, total_fees_collected: 0, current_streak: 0, best_win: 0,},
            operator: { level: 1, reputation: 0, max_stake: BETTING_CONFIG.max_stake_base },
          };
        }
        const bStats = p.betting.stats;
        bStats.total_bets += 1;
        if (stake_currency === "clean") bStats.total_staked_clean += stake; else bStats.total_staked_dirty += stake;
        if (won) {
          grossPayout = Math.floor(stake * tier.multiplier);
          takeAmount = Math.floor(grossPayout * takeRate);
          netCleanPayout = grossPayout - takeAmount;
          addCash(p, "clean", BigInt(netCleanPayout));
          const cleanGain = stake_currency === "clean" ? Math.max(0, netCleanPayout - stake) : netCleanPayout;
          if (cleanGain > 0) addStoryCleanEarned(p, cleanGain);
          recordCash(p, now, netCleanPayout, "clean", "Betting Exchange", `Bet WON! ${tier.multiplier}x Net Payout`);
          bStats.total_won += 1;
          bStats.total_clean_paid_out += netCleanPayout;
          bStats.total_fees_collected += takeAmount;
          bStats.current_streak = (bStats.current_streak > 0 ? bStats.current_streak : 0) + 1;
          bStats.best_win = Math.max(bStats.best_win, netCleanPayout);
          p.betting.operator.reputation += 5;
          gainXp(25);
          p.log.unshift({
            t: now,
            msg: `[BET WON!] Staked GH₵${stake.toLocaleString()} ${stake_currency} at ${tier.multiplier}x! Gross: GH₵${grossPayout.toLocaleString()}, 10% Fee: GH₵${takeAmount.toLocaleString()}, Net Clean Credited: +GH₵${netCleanPayout.toLocaleString()} clean!`,
            kind: "good",
          });
        } else {
          bStats.total_lost += 1;
          bStats.current_streak = 0;
          p.betting.operator.reputation += 1;
          p.log.unshift({t: now, msg: `[BET LOST] Staked GH₵${stake.toLocaleString()} ${stake_currency} at ${tier.multiplier}x. Stake forfeited to the house.`, kind: "bad",});
        }
        const record = {
          bet_id: betId,
          created_at: now,
          t: now,
          won,
          stake,
          currency: stake_currency,
          stake_currency,
          stake_amount: stake,
          multiplier: tier.multiplier,
          win_probability: prob,
          take_rate: takeRate,
          outcome: won ? ("WIN" as const) : ("LOSS" as const),
          gross_payout: grossPayout,
          grossPayout,
          take_amount: takeAmount,
          fee: takeAmount,
          net_clean_payout: netCleanPayout,
          payout: netCleanPayout,
          stake_forfeited: won ? 0 : stake,
          roll,
          target: prob,
        };
        (p as any).bets_placed_count = Number((p as any).bets_placed_count || 0) + 1;
        p.betting.history.unshift(record);
        p.betting.history = p.betting.history.slice(0, 50);
        return {
          ok: true,
          result: {won, bet: record, clean: p.clean, dirty: p.dirty, payout: netCleanPayout, fee: takeAmount, grossPayout, stake, currency: stake_currency, multiplier: tier.multiplier, roll, target: prob,},
        };
      }
      case "robbery_start": {
        const { target_id } = payload;
        const t = ROBBERY_MAP[target_id];
        if (!t) throw new Error("Invalid robbery target");
        const fmtCdLeft = (sec: number) => sec >= 3600 ? `${Math.ceil(sec / 3600)}h` : `${Math.max(1, Math.ceil(sec / 60))}m`;
        const globalCd = p.cooldowns?.robbery_until || 0;
        if (globalCd > now) {throw new Error(`Syndicate is cooling down from last operation (${fmtCdLeft(globalCd - now)} left)`);}
        const robCd = p.cooldowns?.robbery_by?.[target_id] || 0;
        if (robCd > now) {throw new Error(`Target is cooling down (${fmtCdLeft(robCd - now)} left)`);}
        const currentPower = calcPower(p);
        const currentDefense = calcDefence(p);
        if (currentPower < t.minPower) {throw new Error(`Insufficient Syndicate Power! Need ${t.minPower.toLocaleString()} power for this target (Current: ${currentPower.toLocaleString()}).`);}
        if (currentDefense < (t.minDefense || 0)) {throw new Error(`Insufficient Compound Defense! Need ${t.minDefense.toLocaleString()} defense for this target (Current: ${currentDefense.toLocaleString()}).`);}
        let cost = t.cost;
        const gf = p.girlfriend;
        if (gf?.active_id === "akosua" && (gf.companions["akosua"]?.happiness || 0) >= 70) {cost = Math.floor(cost * 0.8);}
        if (BigInt(p.dirty || "0") < BigInt(cost)) throw new Error("Not enough dirty cash for prep costs");
        moveCash(p, now, "dirty", -cost, "Robbery", `Prep cost for robbery: ${t.name}`);
        const robId = `rob_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        if (!p.robberies) p.robberies = [];
        p.robberies.push({id: robId, target: t.id, crew_ids: [], start: now, end: now + t.duration, reward: t.reward, heat: t.heat, status: "active",});
        p.log.unshift({ t: now, msg: `Initiated robbery on ${t.name}.`, kind: "info" });
        return { ok: true, result: { robId } };
      }
      case "robbery_claim": {
        const { robbery_id } = payload;
        if (!p.robberies) p.robberies = [];
        const r = p.robberies.find((x) => x.id === robbery_id);
        if (!r) throw new Error("Robbery operation not found");
        if (r.status !== "active") throw new Error("Robbery already claimed");
        if (now < r.end) throw new Error("Robbery is still in progress");
        const t = ROBBERY_MAP[r.target];
        r.status = "completed";
        let reward = r.reward;
        if (isGirlfriendActive(p, "akosua")) {reward = Math.floor(reward * 1.15);}
        const appliedHeat = heatGain(p, r.heat, now);
        const powRatio = Math.min(3.0, calcPower(p) / Math.max(1, t?.minPower || 50));
        const defSurplus = t?.minDefense ? Math.max(0, (calcDefence(p) - t.minDefense) / Math.max(50, t.minDefense)) : 0.5;
        let bustChance = Math.max(0.06, 0.30 - (powRatio - 1) * 0.11 - Math.min(0.10, defSurplus * 0.08));
        if (p.area_don?.archetypeId === "macho_boss") bustChance = Math.min(0.50, bustChance + 0.12);
        if (Math.random() < bustChance) {
          triggerArrest(p, now);
          p.log.unshift({ t: now, msg: `ROBBERY BUSTED! The Ghana Police intercepted the operation on ${t?.name || r.target}. You've been locked up and the loot was seized!`, kind: "bad" });
          if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} } as any;
          if (!p.cooldowns!.robbery_by) p.cooldowns!.robbery_by = {};
          p.cooldowns!.robbery_by![r.target] = now + COOLDOWNS.robbery;
          p.cooldowns!.robbery_until = now + COOLDOWNS.robbery;
          return { ok: true, result: { reward: 0, arrested: true } };
        }
        moveCash(p, now, "dirty", reward, "Robbery", `Successful robbery payout: ${t?.name || r.target}`);
        addStoryDirtyEarned(p, reward);
        p.heat = Math.min(100, (p.heat || 0) + appliedHeat);
        gainXp(50);
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        if (!p.cooldowns.robbery_by) p.cooldowns.robbery_by = {};
        p.cooldowns.robbery_by[r.target] = now + COOLDOWNS.robbery;
        p.cooldowns.robbery_until = now + COOLDOWNS.robbery;
        p.log.unshift({ t: now, msg: `Successfully robbed ${t?.name || r.target}! Secured GH₵${reward.toLocaleString()} dirty cash.`, kind: "good" });
        return { ok: true, result: { reward } };
      }
      case "trafficking_start": {
        const { route_id, crew_id } = payload;
        const route = TRAFFICKING_MAP[route_id];
        if (!route) throw new Error("Invalid smuggling route");
        const allFarmSites = [p.farm, ...Object.values(p.facility_sites?.farm || {})].filter(Boolean) as any[];
        let strain: string | undefined;
        if (route.strainReq) {
          const reqTotal = allFarmSites.reduce((sum, fs) => sum + Number(fs?.stash?.[route.strainReq!] || 0), 0);
          if (reqTotal > 0) strain = route.strainReq;
        }
        if (!strain) {
          for (const fs of allFarmSites) {
            const found = Object.keys(fs?.stash || {}).find((s) => (fs.stash[s] || 0) > 0 && STRAIN_MAP[s]?.category !== "herb");
            if (found) {strain = found; break;}
          }
        }
        if (!strain) throw new Error("No contraband crops in farm stash to smuggle");
        const amt = allFarmSites.reduce((sum, fs) => sum + Number(fs?.stash?.[strain!] || 0), 0);
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        if (!p.cooldowns.smuggling_by) p.cooldowns.smuggling_by = {};
        const smCd = p.cooldowns.smuggling_by[route_id] || 0;
        if (smCd > now) {throw new Error(`Smuggler is cooling down (${Math.ceil((smCd - now) / 3600)} hours left)`);}
        const c = p.crew.find((x) => x.id === crew_id);
        if (!c) throw new Error("Assigned courier crew member not found");
        if (String(c.arch || "").toLowerCase() !== "driver") {throw new Error("Only a free Driver-archetype crew member can be assigned to smuggling");}
        assertFit(c, now);
        if (c.assign) throw new Error(`${c.name} is busy (${c.assign})`);
        allFarmSites.forEach((fs) => {if (fs?.stash && fs.stash[strain!] > 0) fs.stash[strain!] = 0;});
        const shipId = `traf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        c.assign = `trafficking:${shipId}`;
        const yaaSpeedMult = isGirlfriendActive(p, "yaa") ? 0.7 : 1;
        const transportSpeedMult = Math.max(0.4, 1 - activeTier2Effects(p, now).transportSpeedBonus);
        const trafDur = Math.max(60, Math.floor(2 * 3600 * yaaSpeedMult * transportSpeedMult));
        const unitPrice = STRAIN_MAP[strain]?.price || 25;
        const routeMult = route.id === "airport_run" ? 2.5 : route.id === "tema_port" ? 2.2 : route.id === "makola_hub" ? 1.9 : 1.6;
        const routeBatchPay = Math.round(route.payout * (amt / Math.max(1, route.amountReq)));
        const fairPay = Math.max(Math.floor(amt * unitPrice * routeMult), routeBatchPay);
        if (!p.trafficking) p.trafficking = [];
        p.trafficking.push({
          id: shipId,
          route_id: route.id,
          strain,
          amount: amt,
          crew_id,
          start: now,
          end: now + trafDur,
          payout: fairPay,
          heat: route.heat,
          status: "active",
        });
        p.cooldowns.smuggling_by[route_id] = now + COOLDOWNS.smuggling;
        p.log.unshift({ t: now, msg: `Dispatched ${amt} units of ${strain.toUpperCase()} via ${route.name}. Smuggler cooling down.`, kind: "info" });
        return { ok: true, result: { shipId } };
      }
      case "trafficking_claim": {
        const { shipment_id } = payload;
        if (!p.trafficking) p.trafficking = [];
        const s = p.trafficking.find((x) => x.id === shipment_id);
        if (!s) throw new Error("Shipment not found");
        if (s.status !== "active") throw new Error("Shipment already claimed");
        if (now < s.end) throw new Error("Shipment is still in transit");
        const route = TRAFFICKING_MAP[s.route_id];
        s.status = "completed";
        const c = p.crew.find((x) => x.id === s.crew_id);
        if (c && c.assign === `trafficking:${s.id}`) {c.assign = null; c.xp = (c.xp || 0) + crewXpGain(c, 25, p);}
        let payout = s.payout;
        if (isGirlfriendActive(p, "yaa")) {payout = Math.floor(payout * 1.3);}
        const appliedHeat = heatGain(p, s.heat, now);
        moveCash(p, now, "dirty", payout, "Drug Trafficking", `Trafficking distribution payout: ${route?.name || s.route_id}`);
        addStoryDirtyEarned(p, payout);
        p.heat = Math.min(100, (p.heat || 0) + appliedHeat);
        gainXp(40);
        p.log.unshift({ t: now, msg: `Drug trafficking shipment successfully delivered! Earned GH₵${payout.toLocaleString()} dirty cash.`, kind: "good" });
        return { ok: true, result: { payout } };
      }
      case "smuggle_all_stash": {
        const { amount, forfeited, heatLevel } = payload || {};
        const hasForex = Boolean(p.big_man_perks?.includes("forex_bureau"));
        type StashBucket = {stashObj: Record<string, number>; key: string; count: number; pricePerUnit: number; applyForex: boolean; effectiveUnitPrice: number;};
        const buckets: StashBucket[] = [];
        const allFarmSites = [p.farm, ...Object.values(p.facility_sites?.farm || {})];
        for (const farmSite of allFarmSites) {
          if (!farmSite?.stash) continue;
          Object.entries(farmSite.stash).forEach(([strainId, qty]) => {
            const count = Math.floor(Number(qty) || 0);
            if (count > 0) {
              const def = STRAIN_MAP[strainId];
              const pricePerUnit = def?.price || 150;
              buckets.push({stashObj: farmSite.stash, key: strainId, count, pricePerUnit, applyForex: false, effectiveUnitPrice: pricePerUnit,});
            }
          });
        }
        const allMethSites = [p.methlab, ...Object.values(p.facility_sites?.methlab || {})];
        for (const labSite of allMethSites) {
          if (!labSite?.stash) continue;
          const purityLvl = labSite.up?.purity || labSite.up?.purity_bonus || 0;
          Object.entries(labSite.stash).forEach(([prodId, qty]) => {
            const count = Math.floor(Number(qty) || 0);
            if (count > 0) {
              const def = METHLAB_MAP[prodId];
              const basePrice = def?.sellPriceClean || def?.price || 500;
              const pricePerUnit = Math.floor(basePrice * (1 + purityLvl * 0.15));
              buckets.push({stashObj: labSite.stash, key: prodId, count, pricePerUnit, applyForex: hasForex, effectiveUnitPrice: hasForex ? pricePerUnit * 1.2 : pricePerUnit,});
            }
          });
        }
        const allWorkshopSites = [p.workshop, ...Object.values(p.facility_sites?.workshop || {})];
        for (const wSite of allWorkshopSites as any[]) {
          if (!wSite?.stash) continue;
          const qualityLvl = wSite.up?.weapon_quality || 0;
          Object.entries(wSite.stash).forEach(([prodId, qty]) => {
            const count = Math.floor(Number(qty) || 0);
            if (count > 0) {
              const def = WORKSHOP_MAP[prodId];
              const basePrice = def?.sellPriceClean || 1000;
              const pricePerUnit = Math.floor(basePrice * (1 + qualityLvl * 0.15));
              buckets.push({stashObj: wSite.stash, key: prodId, count, pricePerUnit, applyForex: false, effectiveUnitPrice: pricePerUnit,});
            }
          });
        }
        const allMineSites = [p.mining, ...Object.values(p.facility_sites?.mining || {})];
        for (const mineSite of allMineSites) {
          if (!mineSite?.stash) continue;
          const purityLvl = mineSite.up?.sifting || mineSite.up?.smelter_purity || 0;
          Object.entries(mineSite.stash).forEach(([minId, qty]) => {
            const count = Math.floor(Number(qty) || 0);
            if (count > 0) {
              const def = MINERAL_MAP[minId];
              const basePrice = def?.sellPriceClean || def?.price || 800;
              const pricePerUnit = Math.floor(basePrice * (1 + purityLvl * 0.15));
              buckets.push({stashObj: mineSite.stash, key: minId, count, pricePerUnit, applyForex: hasForex, effectiveUnitPrice: hasForex ? pricePerUnit * 1.2 : pricePerUnit,});
            }
          });
        }
        const totalAvailable = buckets.reduce((sum, b) => sum + b.count, 0);
        if (totalAvailable <= 0) {throw new Error("No stash items available across farm, lab, workshop, or mine to smuggle!");}
        const requestedQty = amount !== undefined && amount !== null && Number.isFinite(Number(amount)) ? Math.min(totalAvailable, Math.max(1, Math.floor(Number(amount)))) : totalAvailable;
        buckets.sort((a, b) => b.effectiveUnitPrice - a.effectiveUnitPrice);
        let remainingToTake = requestedQty;
        let itemsCount = 0;
        let totalVal = 0;
        for (const bucket of buckets) {
          if (remainingToTake <= 0) break;
          const take = Math.min(bucket.count, remainingToTake);
          if (take <= 0) continue;
          bucket.stashObj[bucket.key] = Math.max(0, bucket.count - take);
          let bucketVal = take * bucket.pricePerUnit;
          if (bucket.applyForex) bucketVal = Math.floor(bucketVal * 1.2);
          totalVal += bucketVal;
          itemsCount += take;
          remainingToTake -= take;
        }
        if (itemsCount <= 0 || totalVal <= 0) {throw new Error("No stash items available across farm, lab, workshop, or mine to smuggle!");}
        const remaining = Math.max(0, totalAvailable - itemsCount);
        const stars = Math.max(1, Math.min(5, Math.round(Number(heatLevel || 1))));
        const heatDelta = chaseFinishHeat(stars);
        p.heat = Math.min(100, round2(Number(p.heat || 0) + heatDelta));
        p.heat_ts = now;
        if (forfeited) {
          p.log.unshift({t: now, msg: `Smuggling busted (${stars}★)! Police confiscated ${itemsCount}x empyr stash items (GH₵${totalVal.toLocaleString()} lost, +${heatDelta} Heat).`, kind: "bad",});
          if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
          return {ok: true, result: {lost: itemsCount, lostValue: totalVal, remaining, forfeited: true, heatDelta, heatLevel: stars,},};
        }
        const smuggleInterlink = computeEmpireInterlinks(p).smugglePayoutPct;
        const finalVal = Math.round(totalVal * (1 + smuggleInterlink));
        moveCash(p, now, "dirty", finalVal, "Smuggle Stash", `Smuggled ${itemsCount}x empyr stash items`);
        addStoryDirtyEarned(p, finalVal);
        gainXp(Math.max(15, Math.floor(itemsCount * 5)));
        p.log.unshift({t: now, msg: `Smuggled ${itemsCount}x empyr stash items (${stars}★) for GH₵${finalVal.toLocaleString()} Dirty Cash (+${heatDelta} Heat)!`, kind: "good",});
        if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
        return {ok: true, result: {sold: itemsCount, payout: finalVal, cash: finalVal, totalVal: finalVal, itemsCount, remaining, heatDelta, heatLevel: stars,},};
      }
      case "smuggler_start": {
        const { items } = payload;
        if (!items || !items.length) throw new Error("No items selected");
        let totalValue = 0;
        const processedItems: any[] = [];
        const sellBonus = activeTier2Effects(p, now).sellBonus;
        items.forEach((item: any) => {
            if (item.type === 'farm') {
                const farmSites = [p.farm, ...Object.values(p.facility_sites?.farm || {})].filter(Boolean) as any[];
                const totalCount = farmSites.reduce((sum, fs) => sum + Number(fs?.stash?.[item.id] || 0), 0);
                if (totalCount < item.qty) throw new Error(`Not enough ${item.id} in stash`);
                let leftToTake = item.qty;
                for (const fs of farmSites) {
                  if (leftToTake <= 0) break;
                  const have = Number(fs?.stash?.[item.id] || 0);
                  if (have <= 0) continue;
                  const take = Math.min(have, leftToTake);
                  fs.stash[item.id] = have - take;
                  leftToTake -= take;
                }
                const str = STRAIN_MAP[item.id];
                totalValue += item.qty * str.price;
            } else if (item.type === 'weapon') {
                const idx = p.gear.findIndex(g => g.uid === item.uid);
                if (idx === -1) throw new Error("Weapon not found");
                const def = GEAR_MAP[p.gear[idx].id];
                p.gear.splice(idx, 1);
                totalValue += Math.floor(def.price * (1 + sellBonus));
            } else if (item.type === 'luxury') {
                const lux = p.luxury?.[item.id] || 0;
                if (lux < item.qty) throw new Error("Luxury item not found");
                p.luxury[item.id] -= item.qty;
                const luxDef = LUXURY_MAP[item.id];
                totalValue += Math.floor(item.qty * luxDef.price * (1 + sellBonus));
            }
            processedItems.push(item);
        });
        const payout = Math.floor(totalValue * 1.5);
        const transportSpeedMult = Math.max(0.4, 1 - activeTier2Effects(p, now).transportSpeedBonus);
        const duration = Math.max(1800, Math.floor(Math.max(2 * 3600, Math.floor(totalValue / 1000) * 3600) * transportSpeedMult));
        if (!p.smuggler_shipments) p.smuggler_shipments = [];
        p.smuggler_shipments.push({id: `smug_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, items: processedItems, start: now, end: now + duration, payout, status: 'active'});
        p.log.unshift({ t: now, msg: `Smuggler dispatched! Expected payout: GH₵${payout.toLocaleString()} clean.`, kind: "info" });
        return { ok: true, result: { duration } };
      }
      case "smuggler_claim": {
        const { shipment_id } = payload;
        const s = p.smuggler_shipments?.find(x => x.id === shipment_id);
        if (!s || s.status === 'completed') throw new Error("Shipment not found or already claimed");
        if (now < s.end) throw new Error("Shipment still in transit");
        s.status = 'completed';
        addCash(p, "clean", BigInt(s.payout));
        addStoryCleanEarned(p, s.payout);
        recordCash(p, now, s.payout, "clean", "Smuggling", "Smuggler shipment returned");
        p.log.unshift({ t: now, msg: `Smuggler returned! Collected GH₵${s.payout.toLocaleString()} clean.`, kind: "good" });
        return { ok: true, result: { payout: s.payout } };
      }
      case "gf_select": {
        const { id } = payload;
        if (!GIRLFRIEND_MAP[id] && id !== null) throw new Error("Invalid girlfriend");
        if (!p.girlfriend) p.girlfriend = { active_id: null, companions: {} };
        if (id && !p.girlfriend.companions[id]) {p.girlfriend.companions[id] = { status: "courting", impress_score: 0, happiness: 50, last_date: 0, last_gift: 0 };}
        if (id && p.girlfriend.companions[id]?.status !== "dating") {throw new Error("You must impress and commit to this partner before making her your official girlfriend.");}
        p.girlfriend.active_id = id || null;
        return { ok: true, result: { active_id: p.girlfriend.active_id } };
      }
      case "gf_court": {
        const { id } = payload;
        const gfProfile = GIRLFRIEND_MAP[id];
        if (!gfProfile) throw new Error("Girlfriend not found");
        const cdUntil = p.cooldowns?.gf_court_by?.[id] || 0;
        if (cdUntil > now) {
          const cd = cdUntil - now;
          const h = Math.floor(cd / 3600);
          const m = Math.floor((cd % 3600) / 60);
          const timeStr = h > 0 ? `${h}h ${m}m` : `${m}m`;
          throw new Error(`You must wait before making another move on ${gfProfile.name} (${timeStr} left)`);
        }
        if (!p.girlfriend) p.girlfriend = { active_id: null, companions: {} };
        if (!p.girlfriend.companions[id]) {p.girlfriend.companions[id] = { status: "courting", impress_score: 0, happiness: 50, last_date: 0, last_gift: 0 } as any;}
        const comp = p.girlfriend.companions[id] as any;
        if (comp.status === "dating") throw new Error("Already dating this partner!");
        const count = comp.court_count || 0;
        const cost = Math.floor(gfProfile.courtCost * Math.pow(1.5, count));
        if (BigInt(p.dirty || "0") < BigInt(cost)) throw new Error(`Not enough dirty cash for court effort (Needs GH₵${cost.toLocaleString()})`);
        moveCash(p, now, "dirty", -cost, "Girlfriend", `Courtship effort to impress ${gfProfile.name}`);
        comp.impress_score = Math.min(100, (comp.impress_score || 0) + 25);
        comp.court_count = count + 1;
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        if (!p.cooldowns.gf_court_by) p.cooldowns.gf_court_by = {};
        p.cooldowns.gf_court_by[id] = now + (3 * 24 * 3600);
        p.log.unshift({ t: now, msg: `Courtship with ${gfProfile.name}: Impression score is now ${comp.impress_score}%. Next attempt will cost more.`, kind: "good" });
        return { ok: true, result: { impress_score: comp.impress_score } };
      }
      case "gf_commit": {
        const { id } = payload;
        const gfProfile = GIRLFRIEND_MAP[id];
        if (!gfProfile) throw new Error("Girlfriend not found");
        if (!p.girlfriend || !p.girlfriend.companions[id]) throw new Error("No courting progress with this partner");
        const comp = p.girlfriend.companions[id];
        if ((comp.impress_score || 0) < 100) throw new Error("You haven't impressed her enough yet (Need 100% impression score)");
        comp.status = "dating";
        comp.happiness = 75;
        p.girlfriend.active_id = id;
        p.log.unshift({ t: now, msg: `${gfProfile.name} agreed to be your official girlfriend! Perks unlocked.`, kind: "good" });
        return { ok: true, result: { status: comp.status, active_id: p.girlfriend.active_id } };
      }
      case "gf_gift": {
        const { id } = payload;
        const gfProfile = GIRLFRIEND_MAP[id];
        if (!gfProfile) throw new Error("Girlfriend not found");
        const comp = p.girlfriend?.companions?.[id];
        if (!comp || comp.status !== "dating") throw new Error("You must commit and become official partners before sending relationship gifts.");
        if (BigInt(p.dirty || "0") < BigInt(gfProfile.giftCost)) throw new Error("Not enough dirty cash for gift");
        moveCash(p, now, "dirty", -gfProfile.giftCost, "Girlfriend", `Sent luxury gift to ${gfProfile.name}`);
        comp.happiness = Math.min(100, comp.happiness + 25);
        comp.last_gift = now;
        p.log.unshift({ t: now, msg: `Sent a lavish gift to ${gfProfile.name}! Happiness is now ${comp.happiness}%.`, kind: "good" });
        return { ok: true, result: { happiness: comp.happiness } };
      }
      case "gf_date": {
        const { id } = payload;
        const gfProfile = GIRLFRIEND_MAP[id];
        if (!gfProfile) throw new Error("Girlfriend not found");
        const comp = p.girlfriend?.companions?.[id];
        if (!comp || comp.status !== "dating") throw new Error("You must commit and become official partners before going on relationship dates.");
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        if (!p.cooldowns.gf_date_by) p.cooldowns.gf_date_by = {};
        const dateCd = p.cooldowns.gf_date_by[id] || 0;
        if (dateCd > now) {throw new Error(`You recently took ${gfProfile.name} on a date! Cooldown: ${Math.ceil((dateCd - now) / 60)} min left`);}
        if (BigInt(p.dirty || "0") < BigInt(gfProfile.dateCost)) throw new Error("Not enough dirty cash for date");
        moveCash(p, now, "dirty", -gfProfile.dateCost, "Girlfriend", `Took ${gfProfile.name} out on a VIP date`);
        comp.happiness = Math.min(100, comp.happiness + 35);
        comp.last_date = now;
        p.cooldowns.gf_date_by[id] = now + COOLDOWNS.gf_date;
        p.log.unshift({ t: now, msg: `Took ${gfProfile.name} out on a romantic Osu date! Happiness is now ${comp.happiness}%.`, kind: "good" });
        return { ok: true, result: { happiness: comp.happiness } };
      }
      case "music_start": {
        const { booth, trackId, siteKey } = payload;
        const studio = getMusicStudioSite(p, siteKey);
        const tr = MUSIC_MAP[trackId];
        if (!tr) throw new Error("Invalid track");
        if (!studio || !studio.booths[booth]) throw new Error("Invalid recording booth");
        const b = studio.booths[booth];
        if (b.trackId) throw new Error("Booth is already recording a track");
        const cdUntil = Number(b.cooldownUntil || 0);
        if (cdUntil > now) {const leftMin = Math.max(1, Math.ceil((cdUntil - now) / 60)); throw new Error(`Booth #${booth + 1} is on 4h win cooldown (${leftMin}m left)`);}
        if (BigInt(p.dirty || "0") < BigInt(tr.cost)) throw new Error("Not enough dirty cash for studio production costs");
        moveCash(p, now, "dirty", -tr.cost, "Music Studio", `Production cost for track: ${tr.name}`);
        const acousticsLvl = studio.up?.acoustics || 0;
        const durSeconds = Math.max(30, Math.floor(tr.dur * Math.pow(0.9, acousticsLvl)));
        b.trackId = trackId;
        b.start = now;
        b.end = now + durSeconds;
        b.cooldownUntil = 0;
        p.log.unshift({ t: now, msg: `Started recording track "${tr.name}" (${tr.genre}) in studio booth ${booth + 1}.`, kind: "info" });
        return { ok: true, result: { booth, trackId } };
      }
      case "music_claim": {
        const { booth, siteKey } = payload;
        const studio = getMusicStudioSite(p, siteKey);
        if (!studio || !studio.booths[booth]) throw new Error("Invalid booth");
        const b = studio.booths[booth];
        if (!b.trackId) throw new Error("Nothing recording on this booth");
        if (now < b.end) throw new Error("Recording is still in production");
        const tr = MUSIC_MAP[b.trackId];
        b.trackId = null;
        b.start = 0;
        b.end = 0;
        const hitChance = Number(tr?.baseChance ?? STUDIO.hit_chance ?? 0.35);
        const isHit = Math.random() < hitChance;
        if (!isHit) {
          b.cooldownUntil = 0;
          const residual = Math.max(0, Math.floor((tr?.cost || 0) * 0.25));
          if (residual > 0) {
            moveCash(p, now, "clean", residual, "Music Studio", `Streaming residual royalties: ${tr?.name || "Track"}`);
            addStoryCleanEarned(p, residual);
          }
          gainXp(10);
          p.log.unshift({t: now, msg: `Released "${tr?.name || "Track"}" — missed the top charts, earned GH₵${residual.toLocaleString()} streaming residuals.`, kind: "info",});
          return { ok: true, result: { hit: false, payout: residual, respect: 0, trackName: tr?.name || "Track" } };
        }
        b.cooldownUntil = now + 4 * 3600;
        const mixingLvl = studio.up?.mixing || 0;
        const musicLinkPct = computeEmpireInterlinks(p).musicPayoutPct;
        const payout = Math.floor(tr.payout * (1 + mixingLvl * 0.1 + musicLinkPct));
        moveCash(p, now, "clean", payout, "Music Studio", `Hit single royalty payout: ${tr?.name || "Track"}`);
        addStoryCleanEarned(p, payout);
        if (!p.prestige) p.prestige = { count: 0, respect: 0 };
        p.prestige.respect = Math.max(0, Math.round(((p.prestige.respect || 0) + tr.respect) * 100) / 100);
        p.xp = (p.xp || 0) + 40;
        p.log.unshift({t: now, msg: `HIT SINGLE! "${tr?.name || "Track"}" blew up! Earned GH₵${payout.toLocaleString()} clean royalties +${tr.respect} respect. (Booth #${booth + 1} 4h cooldown)`, kind: "good",});
        return { ok: true, result: { hit: true, payout, respect: tr.respect, trackName: tr?.name || "Track", cooldownUntil: b.cooldownUntil } };
      }
      case "music_booth_cooldown": {
        const booth = Number(payload?.booth);
        const studio = getMusicStudioSite(p, payload?.siteKey);
        if (!studio || !studio.booths?.[booth]) throw new Error("Invalid booth");
        const b = studio.booths[booth];
        const until = Math.min(now + 4 * 3600, Math.max(now, Number(payload?.until || now + 4 * 3600)));
        b.cooldownUntil = Math.max(Number(b.cooldownUntil || 0), until);
        return { ok: true, result: { booth, cooldownUntil: b.cooldownUntil } };
      }
      case "music_buy_booth": {
        const studio = getMusicStudioSite(p, payload?.siteKey);
        const booths = studio.booths;
        if (booths.length >= STUDIO.max_booths) throw new Error("Maximum studio booths reached");
        const cost = Math.floor(STUDIO.booth_cost * Math.pow(STUDIO.booth_growth, booths.length));
        if (BigInt(p.clean || "0") < BigInt(cost)) throw new Error("Not enough clean cash for new studio booth");
        moveCash(p, now, "clean", -cost, "Music Studio", "Expanded studio recording booth");
        booths.push({ trackId: null, start: 0, end: 0 });
        p.log.unshift({ t: now, msg: `Built new studio recording booth #${booths.length}.`, kind: "good" });
        return { ok: true, result: { booths: booths.length } };
      }
      case "music_upgrade": {
        const { upId, siteKey } = payload;
        const studio = getMusicStudioSite(p, siteKey);
        const up = STUDIO.upgrades[upId as keyof typeof STUDIO.upgrades];
        if (!up) throw new Error("Invalid studio upgrade");
        if (!studio.up) studio.up = {};
        const lvl = studio.up[upId] || 0;
        if (lvl >= up.max) throw new Error("Upgrade is already at max level");
        const cost = Math.round(up.cost * Math.pow(1.8, lvl));
        if (BigInt(p.clean || "0") < BigInt(cost)) throw new Error("Not enough clean cash for upgrade");
        moveCash(p, now, "clean", -cost, "Music Studio", `Upgraded studio ${up.name} to LV${lvl + 1}`);
        studio.up[upId] = lvl + 1;
        p.log.unshift({ t: now, msg: `Upgraded studio ${up.name} to level ${lvl + 1}.`, kind: "good" });
        return { ok: true, result: { upId, level: lvl + 1 } };
      }
      case "music_artist_spend": {
        const MAX_SPECIALIST_PAYOUT = 10_000_000;
        const MAX_SPECIALIST_RESPECT = 500;
        const cost = Math.max(0, Math.round(Number(payload.cost || 0)));
        const rewardDirty = Math.min(MAX_SPECIALIST_PAYOUT, Math.max(0, Math.round(Number(payload.rewardDirty || 0))));
        const rewardClean = Math.min(MAX_SPECIALIST_PAYOUT, Math.max(0, Math.round(Number(payload.rewardClean || 0))));
        const respectGain = Math.min(MAX_SPECIALIST_RESPECT, Math.max(0, Number(payload.respect || 0)));
        const category = String(payload.category || "Music Studio");
        const label = String(payload.label || "Artist Label Expense");
        const preferDirty = Boolean(payload.preferDirty);
        const cleanOnly = Boolean(payload.cleanOnly);
        if (cost > 0) {
          if (cleanOnly) {if (BigInt(p.clean || "0") >= BigInt(cost)) {moveCash(p, now, "clean", -cost, category, label);} else {throw new Error(`Not enough clean cash (GH₵${cost.toLocaleString()} clean required)`);}} else if (preferDirty) {
            if (BigInt(p.dirty || "0") >= BigInt(cost)) {moveCash(p, now, "dirty", -cost, category, label);} else if (BigInt(p.clean || "0") >= BigInt(cost)) {moveCash(p, now, "clean", -cost, category, label);} else {throw new Error(`Not enough cash (${cost.toLocaleString()} required)`);}
          } else {
            if (BigInt(p.clean || "0") >= BigInt(cost)) {moveCash(p, now, "clean", -cost, category, label);} else if (BigInt(p.dirty || "0") >= BigInt(cost)) {moveCash(p, now, "dirty", -cost, category, label);} else {throw new Error(`Not enough cash (${cost.toLocaleString()} required)`);}
          }
        }
        if (rewardDirty > 0) {
          moveCash(p, now, "dirty", rewardDirty, category, label);
          p.lifetime = (BigInt(p.lifetime || "0") + BigInt(rewardDirty)).toString();
          (p as any).dirty_hustle_earned = Number((p as any).dirty_hustle_earned || 0) + rewardDirty;
          addStoryDirtyEarned(p, rewardDirty);
        }
        if (rewardClean > 0) {moveCash(p, now, "clean", rewardClean, category, label); addStoryCleanEarned(p, rewardClean);}
        if (respectGain > 0) {
          if (!p.prestige) p.prestige = { count: 0, respect: 0 };
          p.prestige.respect = Math.max(0, Math.round(((p.prestige.respect || 0) + respectGain) * 100) / 100);
          p.xp = (p.xp || 0) + 40;
        }
        return { ok: true, result: { spent: cost, rewardDirty, rewardClean, respect: respectGain } };
      }
      case "methlab_buy_bench": {
        const cfg = getMethlabSiteConfig(payload?.siteKey);
        const lab = getMethlabSite(p, payload?.siteKey);
        const benches = lab.benches;
        if (benches.length >= cfg.maxBenches) throw new Error(`Maximum ${cfg.label} cooking stations (${cfg.maxBenches}) reached`);
        const cost = Math.floor(cfg.benchCost * Math.pow(cfg.benchGrowth, benches.length));
        if (BigInt(p.clean || "0") < BigInt(cost)) throw new Error(`Not enough clean cash for lab station (requires GH₵${cost.toLocaleString()} clean)`);
        moveCash(p, now, "clean", -cost, cfg.label, `Expanded ${cfg.label} cooking station #${benches.length + 1}`);
        benches.push({ productId: null, start: 0, end: 0, yield: 0 });
        p.log.unshift({ t: now, msg: `Installed ${cfg.label} station #${benches.length}.`, kind: "good" });
        return { ok: true, result: { benches: benches.length, maxBenches: cfg.maxBenches, siteKey: cfg.siteKey } };
      }
      case "methlab_start": {
        const { benchIdx, productId, siteKey } = payload;
        const cfg = getMethlabSiteConfig(siteKey);
        const lab = getMethlabSite(p, siteKey);
        settleMineAndLabHeat(p, now);
        if (siteKey && siteKey !== "methlab") {
          const siteLock = Number((lab as any).lockout_until || 0);
          if (siteLock > now + 300) (lab as any).lockout_until = now + 300;
          if (Number((lab as any).lockout_until || 0) > now) throw new Error(`${cfg.label} is cooling down`);
        } else {
          if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
          if ((p.cooldowns.methlab_until || 0) > now + 300) p.cooldowns.methlab_until = now + 300;
          if ((p.cooldowns.methlab_until || 0) > now) throw new Error("Methlab is cooling down");
        }
        const bench = lab.benches[benchIdx];
        if (!bench) throw new Error("Invalid lab bench");
        if (bench.start > 0 && now < bench.end) throw new Error("Bench is currently cooking");
        const prod = METHLAB_MAP[productId];
        if (!prod) throw new Error("Invalid lab product");
        if (BigInt(p.dirty || "0") < BigInt(prod.costDirty)) throw new Error(`Not enough dirty cash (requires GH₵${prod.costDirty.toLocaleString()} dirty for precursors)`);
        const weedCheck = hasFarmWeedForMeth(getAvailableFarmWeed(p), prod, 1);
        if (!weedCheck.ok) {
          const first = weedCheck.missing[0];
          throw new Error(`Needs ${first.need}x ${first.label} (have ${first.have}) from Herbal Farmstead to cook ${prod.name}`);
        }
        const consumedCrops = consumeFarmWeedForMeth(p, prod, 1);
        moveCash(p, now, "dirty", -prod.costDirty, cfg.label, `Started cook: ${prod.name}`);
        const speedLvl = lab.up?.filters || lab.up?.cook_speed || 0;
        const speedMod = Math.max(0.35, 1 - speedLvl * 0.1);
        const cookTime = Math.max(15, Math.floor(prod.cookTime * speedMod));
        const yieldLvl = lab.up?.purity || lab.up?.chem_yield || 0;
        const roll = Math.floor(Math.random() * (prod.yieldMax - prod.yieldMin + 1)) + prod.yieldMin;
        const batchYield = Math.max(1, Math.floor(roll * (1 + yieldLvl * 0.10)));
        bench.productId = productId;
        bench.start = now;
        bench.end = now + cookTime;
        bench.yield = batchYield;
        const blendText = prod.ingredientLabel ? ` · Fed ${prod.ingredientLabel}` : "";
        p.log.unshift({ t: now, msg: `Fired up cook for ${prod.name} on bench #${benchIdx + 1}${blendText}. Precursors paid GH₵${prod.costDirty.toLocaleString()} dirty.`, kind: "info" });
        return { ok: true, result: { benchIdx, end: bench.end, consumedCrops } };
      }
      case "methlab_claim": {
        const lab = getMethlabSite(p, payload?.siteKey);
        settleMineAndLabHeat(p, now);
        const reqBench = payload.benchIdx !== undefined ? payload.benchIdx : payload.bench;
        const ventMult = Math.max(0.1, 1 - (lab.up?.ventilation || 0) * 0.15);
        const interlinkMethMult = 1 + computeEmpireInterlinks(p).methYieldPct;
        if (reqBench === "all") {
          let totalYield = 0;
          let totalHeat = 0;
          const claimedMap: Record<string, number> = {};
          (lab.benches || []).forEach((bench) => {
            if (bench.productId && now >= bench.end) {
              const pid = bench.productId;
              const prod = METHLAB_MAP[pid];
              const baseQty = bench.yield || prod?.yieldMin || 1;
              const qty = Math.max(1, Math.round(baseQty * interlinkMethMult));
              if (!lab.stash) lab.stash = {};
              lab.stash[pid] = (lab.stash[pid] || 0) + qty;
              claimedMap[pid] = (claimedMap[pid] || 0) + qty;
              if (!p.methlab_claimed_by || typeof p.methlab_claimed_by !== "object") p.methlab_claimed_by = {};
              p.methlab_claimed_by[pid] = Number(p.methlab_claimed_by[pid] || 0) + qty;
              totalYield += qty;
              totalHeat += (prod?.heat || 0) * ventMult;
              bench.productId = null;
              bench.start = 0;
              bench.end = 0;
              bench.yield = 0;
            }
          });
          if (totalYield === 0) throw new Error("No synthesized batches ready to claim");
          if (totalHeat > 0) {
            const addedHeat = heatGain(p, totalHeat, now);
            p.heat = Math.min(100, round2((p.heat || 0) + addedHeat));
            recordMineOrLabHeat(lab, addedHeat, now);
          }
          (p as any).methlab_claim_count = Number((p as any).methlab_claim_count || 0) + 1;
          gainXp(25);
          p.log.unshift({ t: now, msg: `Collected all synthesized lab batches (${totalYield} total units) into product vault!`, kind: "good" });
          if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
          p.cooldowns.methlab_until = 0;
          return { ok: true, result: { total: totalYield, claimed: claimedMap, stash: lab.stash } };
        }
        const benchIdx = Number(reqBench);
        const bench = lab.benches[benchIdx];
        if (!bench || !bench.productId) throw new Error("Nothing cooking on this bench");
        if (now < bench.end) throw new Error("Batch still synthesizing!");
        const pid = bench.productId;
        const prod = METHLAB_MAP[pid];
        const qty = Math.max(1, Math.round((bench.yield || prod?.yieldMin || 1) * interlinkMethMult));
        if (!lab.stash) lab.stash = {};
        lab.stash[pid] = (lab.stash[pid] || 0) + qty;
        bench.productId = null;
        bench.start = 0;
        bench.end = 0;
        bench.yield = 0;
        if (prod?.heat) {
          const addedHeat = heatGain(p, prod.heat * ventMult, now);
          p.heat = Math.min(100, round2((p.heat || 0) + addedHeat));
          recordMineOrLabHeat(lab, addedHeat, now);
        }
        (p as any).methlab_claim_count = Number((p as any).methlab_claim_count || 0) + 1;
        if (!p.methlab_claimed_by || typeof p.methlab_claimed_by !== "object") p.methlab_claimed_by = {};
        p.methlab_claimed_by[pid] = Number(p.methlab_claimed_by[pid] || 0) + qty;
        gainXp(15);
        p.log.unshift({ t: now, msg: `Cooled and packed ${qty} units of ${prod?.name || pid}! Added to lab stash.`, kind: "good" });
        return { ok: true, result: { productId: pid, quantity: qty, stash: lab.stash } };
      }
      case "methlab_sell": {
        const { productId, amount, forfeited, siteKey } = payload;
        const lab = getMethlabSite(p, siteKey);
        if (!lab?.stash?.[productId]) throw new Error("None of that product in lab stash");
        settleMineAndLabHeat(p, now);
        const current = lab.stash[productId];
        const toSell = amount ? Math.min(current, Number(amount)) : current;
        if (toSell <= 0) throw new Error("Invalid quantity to sell");
        const prod = METHLAB_MAP[productId];
        if (!prod) throw new Error("Invalid product");
        const purityLvl = lab.up?.purity || lab.up?.purity_bonus || 0;
        const pricePerUnit = Math.floor(prod.sellPriceClean * (1 + purityLvl * 0.15));
        let payout = toSell * pricePerUnit;
        if (p.big_man_perks?.includes("forex_bureau")) {payout = Math.floor(payout * 1.20);}
        const stars = Math.max(1, Math.min(5, Math.round(Number(payload.heatLevel || 1))));
        const heatDelta = chaseFinishHeat(stars);
        lab.stash[productId] -= toSell;
        const remaining = Number(lab.stash[productId] || 0);
        p.heat = Math.min(100, round2(Number(p.heat || 0) + heatDelta));
        p.heat_ts = now;
        recordMineOrLabHeat(lab, heatDelta, now);
        if (forfeited) {
          p.log.unshift({ t: now, msg: `Smuggling busted (${stars}★)! Police seized ${toSell}x ${prod.name} (GH₵${payout.toLocaleString()} lost, +${heatDelta} Heat).`, kind: "bad" });
          if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
          return { ok: true, result: { productId, lost: toSell, lostValue: payout, remaining, forfeited: true, heatDelta, heatLevel: stars } };
        }
        const cfg = getMethlabSiteConfig(siteKey);
        moveCash(p, now, "dirty", payout, cfg.label, `Sold ${toSell}x ${prod.name}`);
        addStoryDirtyEarned(p, payout);
        if (!p.smuggled_by_item || typeof p.smuggled_by_item !== "object") p.smuggled_by_item = {};
        p.smuggled_by_item[productId] = Number(p.smuggled_by_item[productId] || 0) + toSell;
        p.smuggled_units_total = Number(p.smuggled_units_total || 0) + toSell;
        gainXp(Math.max(10, Math.floor(toSell * 5)));
        p.log.unshift({ t: now, msg: `Smuggled ${toSell}x ${prod.name} (${stars}★)! Received GH₵${payout.toLocaleString()} Dirty Cash (+${heatDelta} Heat).`, kind: "good" });
        if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
        return { ok: true, result: { productId, sold: toSell, payout, remaining, heatDelta, heatLevel: stars } };
      }
      case "methlab_upgrade": {
        const { upId, siteKey } = payload;
        const cfg = getMethlabSiteConfig(siteKey);
        const lab = getMethlabSite(p, siteKey);
        const up = METHLAB.upgrades[upId as keyof typeof METHLAB.upgrades];
        if (!up) throw new Error("Invalid lab upgrade");
        if (!lab.up) lab.up = {};
        const lvl = lab.up[upId] || 0;
        if (lvl >= up.max) throw new Error("Upgrade is already at max level");
        const cost = Math.round(up.cost * Math.pow(1.9, lvl));
        if (BigInt(p.clean || "0") < BigInt(cost)) throw new Error(`Not enough clean cash for lab upgrade (requires GH₵${cost.toLocaleString()} clean)`);
        moveCash(p, now, "clean", -cost, cfg.label, `Upgraded ${up.name} to LV${lvl + 1}`);
        lab.up[upId] = lvl + 1;
        p.log.unshift({ t: now, msg: `Upgraded ${cfg.label} ${up.name} to level ${lvl + 1}.`, kind: "good" });
        return { ok: true, result: { upId, level: lvl + 1 } };
      }
      case "mining_buy_rig": {
        const mine = getMiningSite(p, payload?.siteKey);
        const rigs = mine.rigs;
        if (rigs.length >= MINING.max_rigs) throw new Error("Maximum mining rigs reached");
        const cost = Math.floor(MINING.rig_cost * Math.pow(MINING.rig_growth, rigs.length));
        if (BigInt(p.clean || "0") < BigInt(cost)) throw new Error(`Not enough clean cash for new excavator rig (requires GH₵${cost.toLocaleString()} clean)`);
        moveCash(p, now, "clean", -cost, "Illegal Mining", "Deployed heavy pit excavator rig");
        rigs.push({ mineralId: null, start: 0, end: 0, yield: 0 });
        p.log.unshift({ t: now, msg: `Deployed Galamsey excavator pit rig #${rigs.length} for GH₵${cost.toLocaleString()} clean cash.`, kind: "good" });
        return { ok: true, result: { rigs: rigs.length } };
      }
      case "mining_start": {
        const { rigIdx, mineralId, siteKey } = payload;
        const mine = getMiningSite(p, siteKey);
        settleMineAndLabHeat(p, now);
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        if ((p.cooldowns.mining_until || 0) > now + 300) p.cooldowns.mining_until = now + 300;
        if ((p.cooldowns.mining_until || 0) > now) throw new Error("Mining is cooling down");
        const rig = mine.rigs[rigIdx];
        if (!rig) throw new Error("Invalid rig");
        if (rig.start > 0 && now < rig.end) throw new Error("Rig is currently excavating");
        const min = MINERAL_MAP[mineralId];
        if (!min) throw new Error("Invalid mineral");
        if (BigInt(p.dirty || "0") < BigInt(min.costDirty)) throw new Error(`Not enough dirty cash (requires GH₵${min.costDirty.toLocaleString()} dirty fuel & diesel)`);
        moveCash(p, now, "dirty", -min.costDirty, "Illegal Mining", `Started excavation: ${min.name}`);
        const speedLvl = mine.up?.drills || mine.up?.excavator_speed || 0;
        const speedMod = Math.max(0.35, 1 - speedLvl * 0.1);
        const mineTime = Math.max(15, Math.floor(min.mineTime * speedMod));
        const yieldLvl = mine.up?.sifting || mine.up?.sluice_yield || 0;
        const lateriteBonus = turfZoneBonus(p, "laterite_pits", 0.25);
        const roll = Math.floor(Math.random() * (min.yieldMax - min.yieldMin + 1)) + min.yieldMin;
        const batchYield = Math.max(1, Math.floor(roll * (1 + yieldLvl * 0.10 + lateriteBonus)));
        rig.mineralId = mineralId;
        rig.start = now;
        rig.end = now + mineTime;
        rig.yield = batchYield;
        p.log.unshift({ t: now, msg: `Started dredge & pit excavation for ${min.name} on rig #${rigIdx + 1}.`, kind: "info" });
        return { ok: true, result: { rigIdx, end: rig.end } };
      }
      case "mining_claim": {
        const mine = getMiningSite(p, payload?.siteKey);
        settleMineAndLabHeat(p, now);
        const reqRig = payload.rigIdx !== undefined ? payload.rigIdx : payload.rig;
        const chiefMult = Math.max(0.1, 1 - (mine.up?.bribe_chiefs || 0) * 0.15);
        if (reqRig === "all") {
          let totalYield = 0;
          let totalHeat = 0;
          const claimedMap: Record<string, number> = {};
          (mine.rigs || []).forEach((rig) => {
            if (rig.mineralId && now >= rig.end) {
              const mid = rig.mineralId;
              const min = MINERAL_MAP[mid];
              const qty = rig.yield || min?.yieldMin || 1;
              if (!mine.stash) mine.stash = {};
              mine.stash[mid] = (mine.stash[mid] || 0) + qty;
              claimedMap[mid] = (claimedMap[mid] || 0) + qty;
              if (!p.mining_claimed_by || typeof p.mining_claimed_by !== "object") p.mining_claimed_by = {};
              p.mining_claimed_by[mid] = Number(p.mining_claimed_by[mid] || 0) + qty;
              totalYield += qty;
              totalHeat += (min?.heat || 0) * chiefMult;
              rig.mineralId = null;
              rig.start = 0;
              rig.end = 0;
              rig.yield = 0;
            }
          });
          if (totalYield === 0) throw new Error("No mining rigs ready to claim");
          if (totalHeat > 0) {
            const addedHeat = heatGain(p, totalHeat, now);
            p.heat = Math.min(100, round2((p.heat || 0) + addedHeat));
            recordMineOrLabHeat(mine, addedHeat, now);
          }
          (p as any).mining_claim_count = Number((p as any).mining_claim_count || 0) + 1;
          gainXp(25);
          p.log.unshift({ t: now, msg: `Claimed all excavated minerals (${totalYield} total oz) into bullion vault!`, kind: "good" });
          if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
          p.cooldowns.mining_until = 0;
          return { ok: true, result: { total: totalYield, claimed: claimedMap, stash: mine.stash } };
        }
        const rigIdx = Number(reqRig);
        const rig = mine.rigs[rigIdx];
        if (!rig || !rig.mineralId) throw new Error("Nothing excavated on this rig");
        if (now < rig.end) throw new Error("Pit excavation in progress!");
        const mid = rig.mineralId;
        const min = MINERAL_MAP[mid];
        const qty = rig.yield || min?.yieldMin || 1;
        if (!mine.stash) mine.stash = {};
        mine.stash[mid] = (mine.stash[mid] || 0) + qty;
        rig.mineralId = null;
        rig.start = 0;
        rig.end = 0;
        rig.yield = 0;
        if (min?.heat) {
          const addedHeat = heatGain(p, min.heat * chiefMult, now);
          p.heat = Math.min(100, round2((p.heat || 0) + addedHeat));
          recordMineOrLabHeat(mine, addedHeat, now);
        }
        (p as any).mining_claim_count = Number((p as any).mining_claim_count || 0) + 1;
        if (!p.mining_claimed_by || typeof p.mining_claimed_by !== "object") p.mining_claimed_by = {};
        p.mining_claimed_by[mid] = Number(p.mining_claimed_by[mid] || 0) + qty;
        gainXp(15);
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        p.cooldowns.mining_until = 0;
        p.log.unshift({ t: now, msg: `Smelted & secured ${qty} oz of ${min?.name || mid}! Stashed in pit vault.`, kind: "good" });
        return { ok: true, result: { mineralId: mid, quantity: qty, stash: mine.stash } };
      }
      case "mining_sell": {
        const { mineralId, amount, forfeited, siteKey } = payload;
        const mine = getMiningSite(p, siteKey);
        if (!mine?.stash?.[mineralId]) throw new Error("None of that mineral in pit stash");
        settleMineAndLabHeat(p, now);
        const current = mine.stash[mineralId];
        const toSell = amount ? Math.min(current, Number(amount)) : current;
        if (toSell <= 0) throw new Error("Invalid quantity to sell");
        const min = MINERAL_MAP[mineralId];
        if (!min) throw new Error("Invalid mineral");
        const purityLvl = mine.up?.sifting || mine.up?.smelter_purity || 0;
        const pricePerUnit = Math.floor(min.sellPriceClean * (1 + purityLvl * 0.15));
        let payout = toSell * pricePerUnit;
        if (p.big_man_perks?.includes("forex_bureau")) {payout = Math.floor(payout * 1.20);}
        const stars = Math.max(1, Math.min(5, Math.round(Number(payload.heatLevel || 1))));
        const heatDelta = chaseFinishHeat(stars);
        mine.stash[mineralId] -= toSell;
        const remaining = Number(mine.stash[mineralId] || 0);
        p.heat = Math.min(100, round2(Number(p.heat || 0) + heatDelta));
        p.heat_ts = now;
        recordMineOrLabHeat(mine, heatDelta, now);
        if (forfeited) {
          p.log.unshift({ t: now, msg: `Smuggling busted (${stars}★)! Police confiscated ${toSell}x ${min.name} (GH₵${payout.toLocaleString()} lost, +${heatDelta} Heat).`, kind: "bad" });
          if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
          return { ok: true, result: { mineralId, lost: toSell, lostValue: payout, remaining, forfeited: true, heatDelta, heatLevel: stars } };
        }
        moveCash(p, now, "dirty", payout, "Illegal Mining", `Sold ${toSell}x ${min.name}`);
        addStoryDirtyEarned(p, payout);
        if (!p.smuggled_by_item || typeof p.smuggled_by_item !== "object") p.smuggled_by_item = {};
        p.smuggled_by_item[mineralId] = Number(p.smuggled_by_item[mineralId] || 0) + toSell;
        p.smuggled_units_total = Number(p.smuggled_units_total || 0) + toSell;
        gainXp(Math.max(10, Math.floor(toSell * 5)));
        p.log.unshift({ t: now, msg: `Smuggled and liquidated ${toSell}x ${min.name} (${stars}★)! Received GH₵${payout.toLocaleString()} Dirty Cash (+${heatDelta} Heat).`, kind: "good" });
        if (p.heat >= 100 && (!p.arrested_until || now >= p.arrested_until)) {triggerArrest(p, now);}
        return { ok: true, result: { mineralId, sold: toSell, payout, remaining, heatDelta, heatLevel: stars } };
      }
      case "mining_upgrade": {
        const { upId, siteKey } = payload;
        const mine = getMiningSite(p, siteKey);
        const up = MINING.upgrades[upId as keyof typeof MINING.upgrades];
        if (!up) throw new Error("Invalid mining upgrade");
        if (!mine.up) mine.up = {};
        const lvl = mine.up[upId] || 0;
        if (lvl >= up.max) throw new Error("Upgrade is already at max level");
        const cost = Math.round(up.cost * Math.pow(1.9, lvl));
        if (BigInt(p.clean || "0") < BigInt(cost)) throw new Error(`Not enough clean cash for mining upgrade (requires GH₵${cost.toLocaleString()} clean)`);
        moveCash(p, now, "clean", -cost, "Illegal Mining", `Upgraded ${up.name} to LV${lvl + 1}`);
        mine.up[upId] = lvl + 1;
        p.log.unshift({ t: now, msg: `Upgraded mining concession ${up.name} to level ${lvl + 1}.`, kind: "good" });
        return { ok: true, result: { upId, level: lvl + 1 } };
      }
      case "buy_big_man_perk": {
        const { perkId } = payload;
        const perk = BIG_MAN_PERKS.find(x => x.id === perkId);
        if (!perk) throw new Error("Perk not found in Big Man directory");
        if (!p.big_man_perks) p.big_man_perks = [];
        if (p.big_man_perks.includes(perkId)) throw new Error("Perk already acquired");
        if (BigInt(p.clean || "0") < BigInt(perk.flatCost)) {throw new Error(`Requires GH₵${perk.flatCost.toLocaleString()} Clean Cash flat fee`);}
        moveCash(p, now, "clean", -perk.flatCost, "Big Man Connections", `Enlisted connection: ${perk.name}`);
        p.big_man_perks.push(perkId);
        if (perkId === "trotro_union") {p.trotro_last_payout = now;}
        p.log.unshift({t: now, msg: `High-level connection secured: "${perk.name}"! ${perk.desc}`, kind: "good",});
        return { ok: true, result: { perkId, perks: p.big_man_perks } };
      }
      case "attack_area_don": {
        if (!p.area_don) p.area_don = spawnAreaDon(0);
        const don = p.area_don;
        if (don.next_attack_at && now < don.next_attack_at) {
          const waitSec = Math.ceil(don.next_attack_at - now);
          throw new Error(`Enforcers are regrouping! Must wait ${waitSec}s before clashing with ${don.name} again.`);
        }
        const crewList = (p.crew || []).filter((c) => c.assign !== "listed" && !c.injury && (!c.injured_until || c.injured_until <= now) && !(c.merc && c.merc_until && now >= c.merc_until));
        const crewPow = crewList.reduce((acc, c) => {
          const mus = Number(c.stats?.muscle || 5);
          const whl = Number(c.stats?.wheels || 5);
          let gearBonus = 0;
          Object.values(c.loadout || {}).forEach((uid) => {
            const gi = resolveCrewGearItem(p, c, uid);
            const def = gi && GEAR_MAP[gi.id];
            if (def?.power) gearBonus += def.power;
          });
          return acc + mus * 3 + whl * 2 + gearBonus;
        }, 0);
        let bossGearBonus = 0;
        Object.values(p.loadout || {}).forEach((uid) => {
          const gi = p.gear?.find((g) => g.uid === uid);
          const def = gi && GEAR_MAP[gi.id];
          if (def?.power) bossGearBonus += def.power;
        });
        const bossPow = (Number(p.boss_stats?.muscle || 10) * 4) + (Number(p.boss_stats?.wheels || 10) * 3) + bossGearBonus + activeTier2Effects(p, now).attackPower;
        const totalPlayerPow = Math.max(30, Math.round((crewPow + bossPow) * computeVengeanceAttackMult(p, now)));
        const donDef = computeAreaDonDefense(Number(don.defense || 120), (p as any).rivalRackets || [], don.id);
        const donProfile = buildAreaDonProfile({ ...don, defense: donDef });
        const effectiveDonDef = Math.round((donDef + donProfile.gearDefense * 0.35) * Math.max(0.9, Math.min(1.18, donProfile.defMult || 1)));
        let rawDmg = Math.max(12, Math.floor((totalPlayerPow - effectiveDonDef * 0.45) * (0.45 + Math.random() * 0.35)));
        const isMacho = don.archetypeId === "macho_boss";
        if (isMacho) {rawDmg = Math.max(10, Math.floor(rawDmg * 0.60));}
        const damage = rawDmg;
        don.hp = Math.max(0, don.hp - damage);
        don.next_attack_at = now + 24 * 3600;
        p.heat = Math.min(100, (p.heat || 0) + heatGain(p, 12, now));
        if (p.heat >= 100) triggerArrest(p, now);
        let injuryMsg = "";
        const retaliationChance = isMacho ? 0.65 : 0.35;
        if (don.hp > 0 && crewList.length > 0 && Math.random() < retaliationChance) {
          const victim = crewList[Math.floor(Math.random() * crewList.length)];
          const severity = isMacho ? 2 : 1;
          injureCrew(p, victim, severity, `Clash with Area Don ${don.name}`, now);
          injuryMsg = ` ${victim.name} took severe damage from ${don.name}'s goons and was hospitalized!`;
        }
        if (don.hp <= 0) {
          const defeatedCount = (don.defeatedCount || 0) + 1;
          const bounty = Math.min(180000, Math.max(don.bounty || 15000, 15000 + defeatedCount * 12000));
          moveCash(p, now, "dirty", bounty, "Area Don Takedown", `Defeated Area Don ${don.name}`);
          addStoryDirtyEarned(p, bounty);
          gainXp(180 + defeatedCount * 35);
          let corpseLoot: any = null;
          if (Math.random() < 0.25) {
            const picked = pickCorpseLootItem(donProfile.loadout, 0.05, Math.random());
            if (picked?.id) {
              grantGear(p, picked.id, "area_don_loot");
              corpseLoot = picked;
            }
          }
          if (Array.isArray((p as any).rivalRackets)) {
            (p as any).rivalRackets = (p as any).rivalRackets.filter((r: any) => r.parentDonId !== don.id);
          }
          if (p.worldSim?.rivalDons) {
            const activeRivalDons = Object.values(p.worldSim.rivalDons).filter((rd) => !rd.defeated);
            if (activeRivalDons.length > 0) {const targetDon = activeRivalDons[defeatedCount % activeRivalDons.length]; triggerRivalPowerVacuum(p.worldSim, targetDon.id, now);}
          }
          p.log.unshift({t: now, msg: `AREA DON TOPPLED! You executed ${don.name}! Claimed GH₵${bounty.toLocaleString()} Dirty Cash bounty.${corpseLoot ? ` Looted ${corpseLoot.name}!` : ""}${injuryMsg}`, kind: "good",});
          p.area_don = spawnAreaDon(defeatedCount);
          p.log.unshift({t: now, msg: `Power vacuum filled: ${p.area_don.name} has claimed the district under ${p.area_don.archetypeName}!`, kind: "info",});
          return { ok: true, result: { defeated: true, bounty, corpseLoot, enemyProfile: donProfile, newDon: p.area_don } };
        } else {
          p.log.unshift({
            t: now,
            msg: `Clashed with ${don.name}'s enforcers! Dealt ${damage} damage (HP remaining: ${don.hp}/${don.maxHp}).${isMacho ? " (The Macho Boss's iron body resisted 40% damage!)" : ""}${injuryMsg}`,
            kind: "bad",
          });
          return { ok: true, result: { defeated: false, damage, hp: don.hp, maxHp: don.maxHp, next_attack_at: don.next_attack_at, enemyProfile: donProfile } };
        }
      }
      case "set_difficulty": {
        const nextMode = payload?.difficulty === "hardcore" ? "hardcore" : "standard";
        (p as any).difficulty = nextMode;
        p.log.unshift({
          t: now,
          msg: nextMode === "hardcore"
            ? "HARDCORE NSAWAM STAKES ENABLED: +25% Heist Payouts, +35% Legacy Points, Nsawam Prison & Lethal KIA active."
            : "Switched to Standard Mode.",
          kind: "info",
        });
        return { ok: true, result: { difficulty: nextMode } };
      }
      case "clear_rival_racket": {
        const racketId = String(payload?.racketId || "");
        const res = clearRivalRacket((p as any).rivalRackets || [], racketId);
        if (!res.cleared) throw new Error("Rival Racket not found");
        const racketProfile = buildRacketEnemyProfile(res.cleared, p.area_don);
        (p as any).rivalRackets = res.rackets;
        if (res.dirtyBounty > 0) {
          moveCash(p, now, "dirty", res.dirtyBounty, "Racket Skirmish", `Cleared Stage ${res.cleared.stage} Rival Racket on ${res.cleared.targetPlotName || res.cleared.targetPlotId}`);
        }
        let corpseLoot: any = null;
        if (res.cleared.stage >= 2 && Math.random() < 0.15) {
          const picked = pickCorpseLootItem(racketProfile.loadout, 0.05, Math.random());
          if (picked?.id) {
            grantGear(p, picked.id, "racket_loot");
            corpseLoot = picked;
          }
        }
        const racketXp = 45 * res.cleared.stage;
        gainXp(racketXp);
        p.heat = Math.max(0, Math.min(100, (p.heat || 0) + heatGain(p, res.cleared.stage * 2, now) - 4));
        let donChipNote = "";
        if (p.area_don && p.area_don.hp > 0 && (!res.cleared.parentDonId || res.cleared.parentDonId === p.area_don.id)) {
          const chipDmg = Math.max(15, Math.round((p.area_don.maxHp || 300) * 0.10));
          p.area_don.hp = Math.max(1, p.area_don.hp - chipDmg);
          donChipNote = ` Weakened ${p.area_don.name} (−${chipDmg} HP)!`;
        }
        p.log.unshift({
          t: now,
          msg: `SUPPLY LINE CUT! Cleared Stage ${res.cleared.stage} Rival Racket (${res.cleared.targetPlotName || res.cleared.targetPlotId}) for GH₵${res.dirtyBounty.toLocaleString()} dirty cash & +${racketXp} XP.${donChipNote}${corpseLoot ? ` Seized ${corpseLoot.name}!` : ""}`,
          kind: "good",
        });
        return { ok: true, result: { ...res, xp: racketXp, corpseLoot, enemyProfile: racketProfile } };
      }
      case "sign_racket_truce": {
        const offer = computeDiplomaticTruceOffer(p.level || 1, now * 1000);
        if (BigInt(p.clean) < BigInt(offer.cleanCost)) {
          throw new Error(`Need GH₵${offer.cleanCost.toLocaleString()} Clean Bank Cash to sign a 2h Diplomatic Truce`);
        }
        moveCash(p, now, "clean", -offer.cleanCost, "Diplomatic Truce", "2-hour Rival Racket expansion freeze");
        (p as any).truceFreezeUntil = offer.truceFreezeUntil;
        p.log.unshift({
          t: now,
          msg: `Diplomatic Truce signed (-GH₵${offer.cleanCost.toLocaleString()} clean). Rival Racket expansion frozen for 6 hours.`,
          kind: "good",
        });
        return { ok: true, result: offer };
      }
      case "nsawam_bail": {
        const crewId = String(payload?.crewId || "");
        const res = bailCrewFromNsawam(p, crewId);
        if (!res.ok) throw new Error(res.error || "Could not post Big Man Bail");
        recordCash(p, now, -res.costClean, "clean", "Nsawam Bail", `Big Man Bail for ${res.crewName}`);
        p.log.unshift({ t: now, msg: `BIG MAN BAIL: ${res.crewName} released from Nsawam Prison (-GH₵${res.costClean.toLocaleString()} clean).`, kind: "good" });
        return { ok: true, result: res };
      }
      case "nsawam_abandon": {
        const crewId = String(payload?.crewId || "");
        const res = abandonPrisonerAndRollInformant(p, crewId);
        if (!res.ok) throw new Error("Prisoner not found in Nsawam");
        p.log.unshift({
          t: now,
          msg: res.snitched
            ? `INFORMANT ALERT! ${res.crewName} talked to CID after being abandoned — permanent Heat Floor raised to ${res.newHeatFloor} (clear via Blackmail)!`
            : `${res.crewName} served out their Nsawam sentence and kept silent.`,
          kind: res.snitched ? "bad" : "info",
        });
        return { ok: true, result: res };
      }
      case "blackmail_clear_informant": {
        const floor = getInformantHeatFloor(p);
        if (floor <= 0) throw new Error("No active Informant Heat Floor to silence");
        const costClean = floor * 2_000;
        if (BigInt(p.clean) < BigInt(costClean)) {
          throw new Error(`Need GH₵${costClean.toLocaleString()} Clean Bank Cash to silence the CID informant`);
        }
        moveCash(p, now, "clean", -costClean, "Blackmail Counter-Op", "Silenced CID informant & reset heat floor");
        clearInformantHeatFloor(p);
        p.log.unshift({ t: now, msg: `BLACKMAIL COUNTER-OP: Informant silenced (-GH₵${costClean.toLocaleString()} clean). Permanent Heat Floor reset to 0.`, kind: "good" });
        return { ok: true, result: { clearedAmount: floor, costClean } };
      }
      case "commodity_buy": {
        const { commodityId, quantity } = payload;
        const cDef = COMMODITY_MAP[commodityId];
        if (!cDef) throw new Error("Invalid commodity");
        const qty = Math.max(1, Number(quantity) || 1);
        if (p.cooldowns?.commodity_until) delete p.cooldowns.commodity_until;
        const hour = Math.floor(now / 3600);
        const seed = (commodityId.split("").reduce((a: number, b: string) => a + b.charCodeAt(0), 0) + hour) % 100;
        const volMult = getEraModifiers(p.worldSim?.era?.eraId).stockVolatilityMult;
        const variance = ((seed - 50) / 200) * volMult;
        const buyPrice = Math.max(100, Math.floor(cDef.basePrice * (1 + variance)));
        const totalCost = buyPrice * qty;
        if (BigInt(p.dirty || "0") < BigInt(totalCost)) throw new Error(`Not enough dirty cash (requires GH₵${totalCost.toLocaleString()} dirty)`);
        moveCash(p, now, "dirty", -totalCost, "Crypto Exchange", `Bought ${qty} ${cDef.unit} (${cDef.name})`);
        if (!p.commodities_held) p.commodities_held = {};
        p.commodities_held[commodityId] = (p.commodities_held[commodityId] || 0) + qty;
        p.log.unshift({ t: now, msg: `Bought ${qty} ${cDef.unit} (${cDef.name}) on crypto exchange at GH₵${buyPrice.toLocaleString()} each.`, kind: "info" });
        return { ok: true, result: { commodityId, qty, held: p.commodities_held[commodityId] } };
      }
      case "commodity_sell": {
        const { commodityId, quantity } = payload;
        const cDef = COMMODITY_MAP[commodityId];
        if (!cDef) throw new Error("Invalid cryptocurrency");
        if (!p.commodities_held?.[commodityId]) throw new Error("No holdings of this cryptocurrency");
        const current = p.commodities_held[commodityId];
        const toSell = quantity ? Math.min(current, Number(quantity)) : current;
        if (toSell <= 0) throw new Error("Invalid quantity");
        const hour = Math.floor(now / 3600);
        const seed = (commodityId.split("").reduce((a: number, b: string) => a + b.charCodeAt(0), 0) + hour) % 100;
        const volMult = getEraModifiers(p.worldSim?.era?.eraId).stockVolatilityMult;
        const variance = ((seed - 50) / 200) * volMult;
        const buyPrice = Math.max(100, Math.floor(cDef.basePrice * (1 + variance)));
        const rawSell = Math.max(90, Math.floor(cDef.basePrice * (1 + variance) * 0.92));
        let unitSell = Math.min(buyPrice - 1, rawSell);
        if (p.big_man_perks?.includes("forex_bureau")) {unitSell = Math.min(buyPrice - 1, Math.floor(unitSell * 1.04));}
        const totalPayout = unitSell * toSell;
        p.commodities_held[commodityId] -= toSell;
        moveCash(p, now, "dirty", totalPayout, "Crypto Exchange", `Sold ${toSell} ${cDef.unit} (${cDef.name})`);
        addStoryDirtyEarned(p, totalPayout);
        gainXp(Math.max(5, Math.floor(toSell * 2)));
        p.log.unshift({ t: now, msg: `Sold ${toSell} ${cDef.unit} (${cDef.name}) on crypto exchange for GH₵${totalPayout.toLocaleString()} Dirty Cash.`, kind: "good" });
        return { ok: true, result: { commodityId, toSell, payout: totalPayout, currency: "dirty" } };
      }
      case "turf_tribute": {
        const { zoneId } = payload;
        const zDef = TURF_ZONES.find(z => z.id === zoneId);
        if (!zDef) throw new Error("Turf zone not found");
        if (!p.turf_control) p.turf_control = {};
        const currentControl = p.turf_control[zoneId] || 0;
        if (currentControl >= 100) throw new Error("Zone is already at 100% full syndicate domination");
        if (BigInt(p.clean || "0") < BigInt(zDef.tributeCost)) {throw new Error(`Requires GH₵${zDef.tributeCost.toLocaleString()} clean tribute`);}
        moveCash(p, now, "clean", -zDef.tributeCost, "Turf Ledger", `Paid tribute to control ${zDef.name}`);
        p.turf_control[zoneId] = Math.min(100, currentControl + 25);
        p.log.unshift({t: now, msg: `Paid tribute in ${zDef.name}! Control increased to ${p.turf_control[zoneId]}%. (${zDef.perk})`, kind: "good",});
        return { ok: true, result: { zoneId, control: p.turf_control[zoneId] } };
      }
      case "update_boss_profile": {
        const nextNameRaw = payload?.name !== undefined ? String(payload.name).replace(/[\u0000-\u001F\u007F]/g, "").trim() : p.name;
        if (!nextNameRaw || nextNameRaw.length < 2) {throw new Error("Boss name must be at least 2 characters.");}
        const nextName = nextNameRaw.slice(0, 24);
        const nextDistrict = payload?.district !== undefined ? String(payload.district).trim() : p.district;
        const distDef = DISTRICTS.find((d) => d.id === nextDistrict);
        if (!distDef) {throw new Error("Invalid district selected.");}
        const oldName = p.name;
        const oldDistrict = p.district;
        p.name = nextName;
        p.district = distDef.id;
        p.log.unshift({t: now, msg: `Updated syndicate identity: Boss ${p.name} operating out of ${distDef.name}.`, kind: "info",});
        return {ok: true, result: {name: p.name, district: p.district, district_name: distDef.name, old_name: oldName, old_district: oldDistrict,},};
      }
      case "pedestrian_intel": {
        const { pedName, rivalId, alignment, routineTask } = payload || {};
        if (!p.cooldowns) p.cooldowns = { launder_until: 0, heist_until: 0, front: {} };
        const cdUntil = Number((p.cooldowns as any).ped_intel_until || 0);
        if (cdUntil > now) {const waitSec = Math.max(1, Math.ceil(cdUntil - now)); throw new Error(`Street contacts are keeping low — wait ${waitSec}s before pressing another citizen.`);}
        const rival = RIVAL_MAP[rivalId] || RIVALS[0];
        const currentArch = archRivalId(p);
        const isArchRival = currentArch === rival.id;
        if (!p.grudges) p.grudges = {};
        const prevGrudge = p.grudges[rival.id] || 0;
        const citizenLabel = String(pedName || "Accra Citizen").slice(0, 48);
        const taskLabel = String(routineTask || "daily street routine").slice(0, 64);
        (p.cooldowns as any).ped_intel_until = now + 20;
        if (alignment === "wicked") {
          const cash = Math.round((450 + (p.level || 1) * 95) * (isArchRival ? 2.0 : 1.0));
          moveCash(p, now, "dirty", cash, "Street Intel", `Shook down ${rival.name} operative (${citizenLabel})`);
          addStoryDirtyEarned(p, cash);
          p.grudges[rival.id] = isArchRival ? Math.max(0, prevGrudge - 3) : Math.min(100, prevGrudge + 2);
          p.heat = Math.min(100, (p.heat || 0) + 1);
          gainXp(isArchRival ? 25 : 15);
          const msg = isArchRival
            ? `Busted Arch-Rival scout ${citizenLabel} (${rival.name}) during "${taskLabel}"! Seized GH₵${cash.toLocaleString()} dirty cash & disrupted cell (-3 Grudge).`
            : `Intercepted ${rival.name} runner ${citizenLabel} during "${taskLabel}"! Seized GH₵${cash.toLocaleString()} dirty cash.`;
          p.log.unshift({ t: now, msg, kind: "good" });
          return {ok: true, result: {cash, cashType: "dirty", rivalId: rival.id, rivalName: rival.name, isArchRival, grudge: p.grudges[rival.id], msg,},};
        } else {
          const cash = Math.round((320 + (p.level || 1) * 70) * (isArchRival ? 1.5 : 1.0));
          moveCash(p, now, "clean", cash, "Street Intel", `Street tip from ${citizenLabel} on ${rival.name}`);
          addStoryCleanEarned(p, cash);
          p.grudges[rival.id] = Math.max(0, prevGrudge - 4);
          p.heat = Math.max(0, (p.heat || 0) - 1);
          gainXp(isArchRival ? 22 : 15);
          const msg = `${citizenLabel} leaked ${rival.name} (${rival.boss}) routine during "${taskLabel}"! +GH₵${cash.toLocaleString()} clean tip, -4 Grudge, -1% Heat.`;
          p.log.unshift({ t: now, msg, kind: "good" });
          return {ok: true, result: {cash, cashType: "clean", rivalId: rival.id, rivalName: rival.name, isArchRival, grudge: p.grudges[rival.id], msg,},};
        }
      }
      case "worldsim_tribute": {
        if (!p.worldSim) p.worldSim = createInitialWorldSim(p, now);
        const districtId = String(payload?.districtId || "") as DistrictId;
        const dist = p.worldSim.districts?.[districtId];
        if (!dist) throw new Error("District not found");
        const cost = 2500 + (p.level || 1) * 500;
        if (BigInt(p.dirty || "0") < BigInt(cost)) {throw new Error(`Need GH₵${cost.toLocaleString()} Dirty Cash for Elder Tribute`);}
        moveCash(p, now, "dirty", -cost, "Elder Tribute", `Paid respect tribute in ${dist.name}`);
        dist.loyalty = Math.min(100, Math.round((dist.loyalty + 18) * 100) / 100);
        dist.heat = Math.max(0, Math.round((dist.heat - 8) * 100) / 100);
        if (dist.isLockdown && dist.heat < 50) dist.isLockdown = false;
        p.log.unshift({ t: now, msg: `Paid Elder Tribute in ${dist.name} (+18% Loyalty → ${Math.round(dist.loyalty)}%, -8% Heat).`, kind: "good" });
        return { ok: true, result: { districtId, loyalty: dist.loyalty, heat: dist.heat } };
      }
      case "worldsim_assign_lt": {
        if (!p.worldSim) p.worldSim = createInitialWorldSim(p, now);
        const districtId = String(payload?.districtId || "") as DistrictId;
        const crewId = payload?.crewId ? String(payload.crewId) : null;
        const dist = p.worldSim.districts?.[districtId];
        if (!dist) throw new Error("District not found");
        if (crewId) {
          const member = p.crew.find((c) => c.id === crewId);
          if (!member) throw new Error("Crew member not found");
          if (member.injury || member.status === "kidnapped") throw new Error(`${member.name} is unavailable`);
          Object.values(p.worldSim.districts).forEach((d) => {if (d.assignedLieutenantId === crewId) d.assignedLieutenantId = null;});
          dist.assignedLieutenantId = crewId;
          p.log.unshift({ t: now, msg: `Assigned Lt. ${member.name} to stabilize ${dist.name}.`, kind: "good" });
        } else {dist.assignedLieutenantId = null;}
        return { ok: true, result: { districtId, assignedLieutenantId: dist.assignedLieutenantId } };
      }
      case "worldsim_heat_sink": {
        if (!p.worldSim) p.worldSim = createInitialWorldSim(p, now);
        const districtId = String(payload?.districtId || "") as DistrictId;
        const dist = p.worldSim.districts?.[districtId];
        if (!dist) throw new Error("District not found");
        const eraBribeMult = getEraModifiers(p.worldSim.era?.eraId).bribeCostMult;
        const cost = Math.floor((3500 + (p.level || 1) * 600) * eraBribeMult);
        if (BigInt(p.clean || "0") < BigInt(cost)) {throw new Error(`Need GH₵${cost.toLocaleString()} Clean Cash to deploy Heat Sink`);}
        moveCash(p, now, "clean", -cost, "Heat Sink", `Deployed Heat Sink in ${dist.name}`);
        dist.heatSinkUntil = now + 180;
        dist.heat = Math.max(0, Math.round((dist.heat - 16) * 100) / 100);
        if (dist.isLockdown && dist.heat < 50) dist.isLockdown = false;
        p.log.unshift({ t: now, msg: `Deployed Heat Sink in ${dist.name} (-16% Heat, 3m bleed dampener active).`, kind: "good" });
        return { ok: true, result: { districtId, heat: dist.heat, heatSinkUntil: dist.heatSinkUntil } };
      }
      case "worldsim_counter_plot": {
        if (!p.worldSim) p.worldSim = createInitialWorldSim(p, now);
        const plotId = String(payload?.plotId || "");
        const strategy = String(payload?.strategy || "defend");
        const plot = p.worldSim.activePlots.find((ap) => ap.id === plotId && ap.status === "active");
        if (!plot) throw new Error("Plot is no longer active");
        const target = p.worldSim.districts?.[plot.targetDistrictId];
        const don = p.worldSim.rivalDons?.[plot.donId];
        if (strategy === "bribe_big_man") {
          const cost = Math.floor((6000 + (p.level || 1) * 700) * getEraModifiers(p.worldSim.era?.eraId).bribeCostMult);
          if (BigInt(p.clean || "0") < BigInt(cost)) {throw new Error(`Need GH₵${cost.toLocaleString()} Clean Cash to bribe Big Man connection`);}
          moveCash(p, now, "clean", -cost, "Big Man Counter", `Quashed ${plot.donName} plot on ${plot.targetDistrictName}`);
          plot.status = "bribed";
          plot.outcomeText = `Big Man connection shut down ${plot.donName}'s ${plot.type}`;
          if (target) target.heat = Math.max(0, target.heat - 10);
        } else if (strategy === "preemptive_strike") {
          const pow = calcPower(p, now);
          const cost = 4000 + (p.level || 1) * 400;
          if (BigInt(p.dirty || "0") < BigInt(cost)) {throw new Error(`Need GH₵${cost.toLocaleString()} Dirty Cash for preemptive strike`);}
          moveCash(p, now, "dirty", -cost, "Preemptive Strike", `Hit ${plot.donName} staging house`);
          const won = pow >= (don?.power || 120) * 0.7 || Math.random() < 0.7;
          if (won) {
            plot.status = "preempted";
            plot.outcomeText = `Preemptive strike routed ${plot.donName}'s cell!`;
            const bounty = 5500 + (p.level || 1) * 900;
            moveCash(p, now, "dirty", bounty, "Preemptive Strike", `Seized warchest from ${plot.donName}`);
            addStoryDirtyEarned(p, bounty);
            if (don) {don.power = Math.max(40, don.power - 35); if (don.power <= 45) {triggerRivalPowerVacuum(p.worldSim, don.id, now);}}
          } else {
            plot.status = "defended";
            plot.outcomeText = `Skirmish disrupted ${plot.donName}'s plot at high heat`;
            p.heat = Math.min(100, (p.heat || 0) + heatGain(p, 6));
          }
        } else {
          const crewCount = (p.crew || []).filter((c) => !c.injury && c.status !== "kidnapped").length;
          if (crewCount < 1) throw new Error("Need at least 1 healthy crew member to deploy defense");
          plot.status = "defended";
          plot.outcomeText = `Crew perimeter repelled ${plot.donName}'s ${plot.type}`;
          if (target) {target.loyalty = Math.min(100, target.loyalty + 6); target.fortifiedUntil = now + 120;}
        }
        p.worldSim.lastStats.plotsFoiled += 1;
        pushYamMessage(p.worldSim, {t: now, kind: "intel", title: `PLOT FOILED: ${plot.donName.toUpperCase()}`, body: plot.outcomeText || "Threat neutralized.", districtId: plot.targetDistrictId,});
        p.log.unshift({ t: now, msg: `Countered ${plot.donName}'s plot on ${plot.targetDistrictName}: ${plot.outcomeText}`, kind: "good" });
        return { ok: true, result: { plotId, status: plot.status, outcomeText: plot.outcomeText } };
      }
      case "worldsim_mark_yam_read": {if (p.worldSim?.yamMessages) {p.worldSim.yamMessages.forEach((m) => { m.read = true; });} return { ok: true, result: { read: true } };}
      case "worldsim_dismiss_away": {if (p.worldSim) {p.worldSim.yamAwaySummary = null;} return { ok: true, result: { dismissed: true } };}
      case "gauntlet_cash": {
        const dDelta = Math.trunc(Number(payload?.dirtyDelta || 0));
        const cDelta = Math.trunc(Number(payload?.cleanDelta || 0));
        const reason = String(payload?.reason || "Midnight Gauntlet");
        if (dDelta < 0 && BigInt(p.dirty || "0") < BigInt(-dDelta)) {throw new Error("Insufficient dirty cash for Gauntlet entry");}
        if (cDelta < 0 && BigInt(p.clean || "0") < BigInt(-cDelta)) {throw new Error("Insufficient clean cash");}
        if (dDelta !== 0) {
          addCash(p, "dirty", BigInt(dDelta));
          if (dDelta > 0) addStoryDirtyEarned(p, dDelta);
          recordCash(p, now, dDelta, "dirty", "Raids", reason);
        }
        if (cDelta !== 0) {
          addCash(p, "clean", BigInt(cDelta));
          if (cDelta > 0) addStoryCleanEarned(p, cDelta);
          recordCash(p, now, cDelta, "clean", "Raids", reason);
        }
        return { ok: true, result: { dirtyDelta: dDelta, cleanDelta: cDelta } };
      }
      case "gauntlet_wipe": {
        const ids = new Set((Array.isArray(payload?.crewIds) ? payload.crewIds : []).map(String));
        let injuredCount = 0;
        p.crew.forEach((c) => {
          if (ids.has(c.id)) {
            injureCrew(p, c, 1, "Midnight Gauntlet", now, "CLINIC");
            c.injury = { sev: 1, need: 180, done: 0, at: now, src: "Midnight Gauntlet" };
            c.injured_until = now + 180;
            (c as any).combat_recovery = {status: "CLINIC", releaseTimestamp: now + 180, bailOrClinicCostCleanCedi: fastHealCost(c), reason: "Midnight Gauntlet",};
            injuredCount++;
          }
        });
        if (injuredCount > 0) {p.log.unshift({t: now, msg: `Midnight Gauntlet squad wiped: ${injuredCount} crew member(s) unassigned and sent to clinic (3m).`, kind: "bad",});}
        return { ok: true, result: { injured: injuredCount } };
      }
      case "side_biz_op": {
        const bizKey = String(payload?.bizKey || "");
        const op = String(payload?.op || "set_state");
        if (op !== "set_state") throw new Error(`Unsupported side_biz_op: ${op}`);
        const saved = applySideBizSetState(p, bizKey, payload?.state, now);
        reconcileCrewAssignments(p, now);
        return { ok: true, result: { bizKey, state: saved } };
      }
      case "crew_unlock_perk": {
        const cid = payload?.crew_id || payload?.cid;
        const perkId = String(payload?.perk_id || "");
        const c = (p.crew || []).find((x) => x.id === cid);
        if (!c) throw new Error("Crew member not found");
        if (c.merc) throw new Error("Mercenaries cannot specialize skill trees");
        const resPerk = selectCrewPerkNode(c, perkId);
        ensureCrewHp(c);
        p.log.unshift({ t: now, msg: `${c.name} unlocked Tier ${resPerk.perk.tier} specialization: ${resPerk.perk.name} (${resPerk.perk.summary}).`, kind: "good" });
        return { ok: true, result: { crewId: c.id, perk: resPerk.perk, totals: resPerk.totals } };
      }
      case "set_atmosphere": {
        const atmo = computeWorldAtmosphereModifiers({ hour: payload?.hour, weather: payload?.weather, heat: p.heat });
        p.world_atmo = { hour: atmo.hour, weather: atmo.weather, updated_at: now };
        return { ok: true, result: { world_atmo: p.world_atmo } };
      }
      case "repair_save": {
        const rep = repairPlayerSave(p, now);
        p.log.unshift({ t: now, msg: rep.repairedCount > 0 ? `Save audit repaired ${rep.repairedCount} schema issue(s).` : "Save audit passed with 0 issues.", kind: rep.repairedCount > 0 ? "good" : "info" });
        return { ok: true, result: rep };
      }
      case "tick": {return { ok: true, result: { ticked: true } };}
      default:
        throw new Error(`Unknown action: ${type}`);
    }
  } catch (err: any) {return { ok: false, error: err.message || "Action failed" };}
}
export interface ConfirmPromptInfo {
  title: string;
  category: "purchase" | "repair" | "upgrade" | "sale";
  itemLabel: string;
  description?: string;
  levelChange?: string;
  costLabel?: string;
  costText: string;
  cleanCost: number;
  dirtyCost: number;
  apCost: number;
  warning: string;
}
const CONFIRMABLE_ACTIONS: Record<string, { title: string; category: "purchase" | "repair" | "upgrade" | "sale"; fallbackLabel: string }> = {
  repair_facility: { title: "Confirm Facility Repair", category: "repair", fallbackLabel: "Compound Facility Service" },
  overhaul_all_facilities: { title: "Confirm Overhaul All Facilities", category: "repair", fallbackLabel: "All Worn Compound Facilities" },
  upgrade: { title: "Confirm Upgrade", category: "upgrade", fallbackLabel: "Compound Upgrade" },
  upgrade_facility: { title: "Confirm Facility Build / Upgrade", category: "upgrade", fallbackLabel: "Compound Facility" },
  gear_upgrade: { title: "Confirm Gear Upgrade", category: "upgrade", fallbackLabel: "Armoury Gear Upgrade" },
  farm_upgrade: { title: "Confirm Farm Upgrade", category: "upgrade", fallbackLabel: "Grow Farm Upgrade" },
  methlab_upgrade: { title: "Confirm Lab Upgrade", category: "upgrade", fallbackLabel: "Meth Lab Upgrade" },
  mining_upgrade: { title: "Confirm Mining Upgrade", category: "upgrade", fallbackLabel: "Mining Concession Upgrade" },
  workshop_upgrade: { title: "Confirm Workshop Upgrade", category: "upgrade", fallbackLabel: "Workshop Upgrade" },
  music_upgrade: { title: "Confirm Studio Upgrade", category: "upgrade", fallbackLabel: "Music Studio Upgrade" },
  music_artist_spend: { title: "Confirm Upgrade", category: "upgrade", fallbackLabel: "Operations Upgrade" },
  upgrade_boss_stat: { title: "Confirm Attribute Upgrade", category: "upgrade", fallbackLabel: "Boss Attribute Point" },
  boss_train: { title: "Confirm Attribute Upgrade", category: "upgrade", fallbackLabel: "Boss Attribute Training" },
  auto_tally_boss_stats: { title: "Confirm Auto-Tally Attributes", category: "upgrade", fallbackLabel: "Allocate Boss Attribute Points" },
  upgrade_boss_perk: { title: "Confirm Boss Perk Upgrade", category: "upgrade", fallbackLabel: "Boss Perk Rank" },
  crew_train: { title: "Confirm Crew Training", category: "upgrade", fallbackLabel: "Crew Tactical Drill" },
  buy_hustle: { title: "Confirm Hustle Purchase", category: "purchase", fallbackLabel: "Street Hustle" },
  buy_land_hustle: { title: "Confirm Business Build", category: "purchase", fallbackLabel: "Side Hustle Construction" },
  land_buy: { title: "Confirm Land Plot Unlock", category: "purchase", fallbackLabel: "New Land Plot" },
  plot_unlock: { title: "Confirm Land Plot Unlock", category: "purchase", fallbackLabel: "New Land Plot" },
  buy_front: { title: "Confirm Front Purchase", category: "purchase", fallbackLabel: "Commercial Front" },
  buy_apartment: { title: "Confirm Apartment Purchase", category: "purchase", fallbackLabel: "Tiered Crew Apartment" },
  rush_hustle_build: { title: "Confirm Rush Construction", category: "purchase", fallbackLabel: "Instant Hustle Finish" },
  complete_hustle_build: { title: "Confirm Rush Completion", category: "purchase", fallbackLabel: "Finish Hustle Early" },
  complete_facility_build: { title: "Confirm Rush Completion", category: "purchase", fallbackLabel: "Finish Facility Early" },
  complete_all_pending: { title: "Confirm Rush All Pending", category: "purchase", fallbackLabel: "Rush Running Builds & Operations" },
  store_buy: { title: "Confirm Purchase", category: "purchase", fallbackLabel: "Store Item" },
  shop_buy: { title: "Confirm Shop Purchase", category: "purchase", fallbackLabel: "Syndicate Shop Item" },
  lux_buy: { title: "Confirm Luxury Purchase", category: "purchase", fallbackLabel: "Luxury Item" },
  buy_luxury: { title: "Confirm Luxury Purchase", category: "purchase", fallbackLabel: "Luxury Item" },
  buy_black_market: { title: "Confirm Black Market Purchase", category: "purchase", fallbackLabel: "Black Market Item" },
  buy_street_vendor: { title: "Confirm Street Purchase", category: "purchase", fallbackLabel: "Street Vendor Item" },
  buy_item_effect: { title: "Confirm Medical Purchase", category: "purchase", fallbackLabel: "Plasma Infusion Boost (24h)" },
  heal_crew: { title: "Confirm Clinic Treatment", category: "repair", fallbackLabel: "Private Doctor Treatment" },
  crew_rehab: { title: "Confirm Specialist Rehab", category: "repair", fallbackLabel: "Crew Specialist Rehab" },
  crew_bonus: { title: "Confirm Morale Bonus", category: "purchase", fallbackLabel: "Crew Cash Bonus" },
  rent_mercenary: { title: "Confirm Mercenary Rental", category: "purchase", fallbackLabel: "Mercenary Contract" },
  auction_buy: { title: "Confirm Auction Signing", category: "purchase", fallbackLabel: "Sign Legend Operative" },
  buy_big_man_perk: { title: "Confirm Connection Purchase", category: "purchase", fallbackLabel: "Big Man Connection" },
  buy_district: { title: "Confirm District Unlock", category: "purchase", fallbackLabel: "District Operations" },
  influence_buy: { title: "Confirm Influence Purchase", category: "upgrade", fallbackLabel: "District Influence" },
  project_fund: { title: "Confirm Project Funding", category: "purchase", fallbackLabel: "Empyr Project Stage" },
  city_fund: { title: "Confirm City Boss Funding", category: "purchase", fallbackLabel: "City Boss Assault" },
  farm_buy_plot: { title: "Confirm Plot Purchase", category: "purchase", fallbackLabel: "New Farm Plot" },
  farm_plant: { title: "Confirm Seed Purchase", category: "purchase", fallbackLabel: "Plant Crop Strain" },
  methlab_buy_bench: { title: "Confirm Station Purchase", category: "purchase", fallbackLabel: "New Cooking Station" },
  methlab_start: { title: "Confirm Precursor Purchase", category: "purchase", fallbackLabel: "Start Lab Batch" },
  mining_buy_rig: { title: "Confirm Excavator Purchase", category: "purchase", fallbackLabel: "Deploy Pit Rig" },
  mining_start: { title: "Confirm Fuel Purchase", category: "purchase", fallbackLabel: "Start Excavation" },
  workshop_buy_bench: { title: "Confirm Bench Purchase", category: "purchase", fallbackLabel: "Install Crafting Bench" },
  workshop_start: { title: "Confirm Materials Purchase", category: "purchase", fallbackLabel: "Start Workshop Craft" },
  music_buy_booth: { title: "Confirm Booth Expansion", category: "purchase", fallbackLabel: "New Studio Booth" },
  music_start: { title: "Confirm Studio Session", category: "purchase", fallbackLabel: "Studio Production" },
  commodity_buy: { title: "Confirm Crypto Purchase", category: "purchase", fallbackLabel: "Cryptocurrency" },
  commodity_sell: { title: "Confirm Crypto Sale", category: "sale", fallbackLabel: "Cryptocurrency" },
  bribe: { title: "Confirm Police Bribe", category: "purchase", fallbackLabel: "Bribe Authorities" },
  post_bail: { title: "Confirm Bail Payment", category: "purchase", fallbackLabel: "Post Police Bail" },
  fortify: { title: "Confirm Fortification", category: "upgrade", fallbackLabel: "District Fortification" },
  turf_war_action: { title: "Confirm Turf Fortification", category: "upgrade", fallbackLabel: "District Checkpoints" },
  worldsim_heat_sink: { title: "Confirm Heat Sink", category: "purchase", fallbackLabel: "Deploy District Heat Sink" },
  worldsim_counter_plot: { title: "Confirm Counter-Operation", category: "purchase", fallbackLabel: "Counter Rival Plot" },
  gf_court: { title: "Confirm Courting Expense", category: "purchase", fallbackLabel: "Court Companion" },
  gf_gift: { title: "Confirm Gift Purchase", category: "purchase", fallbackLabel: "Send Luxury Gift" },
  gf_date: { title: "Confirm VIP Date", category: "purchase", fallbackLabel: "VIP Date Night" },
};
function resolveConfirmItemLabel(p: Player, action: string, payload: any, fallbackLabel: string): string {
  const pl = payload || {};
  switch (action) {
    case "repair_hustle": {const name = HUSTLE_MAP[pl.hid]?.name || pl.hid || "Hustle"; return `${pl.type === "overhaul" ? "Full Overhaul" : "Quick Service"} · ${name}`;}
    case "repair_front": {const name = FRONT_MAP[pl.fid]?.name || pl.fid || "Front"; return `${pl.type === "overhaul" ? "Full Overhaul" : "Quick Service"} · ${name}`;}
    case "repair_facility": {
      const fid = pl.facility_id || pl.fid;
      const name = (MANSION_FACILITIES as any)?.[fid]?.name || fid || "Facility";
      return `${pl.type === "overhaul" ? "Full Overhaul" : "Quick Service"} · ${name}`;
    }
    case "music_start":
      return (MUSIC_MAP as any)?.[pl.trackId]?.name || fallbackLabel;
    case "music_upgrade":
      return (STUDIO.upgrades as any)?.[pl.upId]?.name || fallbackLabel;
    case "music_artist_spend":
      return String(pl.confirmUpgrade?.name || pl.label || fallbackLabel);
    case "turf_war_action":
      return `Fortify ${pl.district_name || pl.districtName || pl.district_id || "District"} Checkpoints`;
    case "crew_rehab": {const c = (p.crew || []).find((x) => x.id === (pl.crew_id || pl.cid)); return c ? `Specialist Rehab · ${c.name}` : fallbackLabel;}
    case "buy_hustle":
    case "buy_land_hustle": {
      const h = HUSTLE_MAP[pl.hid];
      if (!h) return fallbackLabel;
      const reqCrew = h.build_crew || 1;
      return `${h.name} (Requires ${reqCrew} Crew)`;
    }
    case "rush_hustle_build":
    case "complete_hustle_build": {
      const bPlot = pl.plot !== undefined ? (p.player_plots || []).find((x) => x.plotID === Number(pl.plot)) : null;
      const bFid = pl.fid || bPlot?.building?.fid;
      const bHid = pl.hid || bPlot?.building?.hid;
      return (bFid && FRONT_MAP[bFid]?.name) || (bHid && HUSTLE_MAP[bHid]?.name) || fallbackLabel;
    }
    case "buy_front": {
      const f = FRONT_MAP[pl.fid];
      if (!f) return fallbackLabel;
      if ((p.fronts?.[pl.fid] || 0) > 0) return f.name;
      return `${f.name} (Requires ${frontBuildCrew(f)} Crew)`;
    }
    case "upgrade":
      return (UPGRADES as any)?.[pl.key]?.name || (pl.key === "vault" ? "Safehouse Vault" : pl.key) || fallbackLabel;
    case "upgrade_facility":
    case "complete_facility_build":
      return (MANSION_FACILITIES as any)?.[pl.facility_id || pl.fid]?.name || fallbackLabel;
    case "shop_buy":
      return (PRODUCTS as any)?.[pl.id]?.name || fallbackLabel;
    case "lux_buy":
    case "buy_luxury":
      return (LUXURY_MAP as any)?.[pl.id]?.name || fallbackLabel;
    case "buy_black_market":
      return (BM_MAP as any)?.[pl.id]?.name || fallbackLabel;
    case "buy_street_vendor":
      return (STREET_VENDOR_OFFERING_MAP as any)?.[pl.id]?.name || fallbackLabel;
    case "buy_big_man_perk":
      return BIG_MAN_PERKS.find((x) => x.id === pl.perkId)?.name || fallbackLabel;
    case "farm_plant":
      return (STRAIN_MAP as any)?.[pl.strain]?.name || fallbackLabel;
    case "farm_upgrade":
      return (FARM.upgrades as any)?.[pl.key]?.name || fallbackLabel;
    case "methlab_start": {
      const m = (METHLAB_MAP as any)?.[pl.productId];
      return m ? `${m.name}${m.ingredientLabel ? ` (${m.ingredientLabel})` : ""}` : fallbackLabel;
    }
    case "methlab_upgrade":
      return (METHLAB.upgrades as any)?.[pl.upId]?.name || fallbackLabel;
    case "mining_start":
      return (MINERAL_MAP as any)?.[pl.mineralId]?.name || fallbackLabel;
    case "mining_upgrade":
      return (MINING.upgrades as any)?.[pl.upId]?.name || fallbackLabel;
    case "workshop_start":
      return (WORKSHOP_MAP as any)?.[pl.productId]?.name || fallbackLabel;
    case "workshop_upgrade":
      return (WORKSHOP_CRAFTING.upgrades as any)?.[pl.upId]?.name || (WORKSHOP.upgrades as any)?.[pl.upId]?.name || fallbackLabel;
    case "commodity_buy": {
      const name = (COMMODITY_MAP as any)?.[pl.commodityId]?.name || fallbackLabel;
      const qty = Math.max(1, Number(pl.quantity) || 1);
      return `${qty}x ${name}`;
    }
    case "commodity_sell": {
      const name = (COMMODITY_MAP as any)?.[pl.commodityId]?.name || fallbackLabel;
      const held = Number(p.commodities_held?.[pl.commodityId] || 0);
      const qty = pl.quantity ? Math.min(held, Math.max(1, Number(pl.quantity) || 1)) : held;
      return `${qty}x ${name}`;
    }
    case "gear_upgrade": {const g = (p.gear || []).find((x) => x.uid === pl.uid); return GEAR_MAP[g?.id || ""]?.name || ALL_GEAR_ITEMS?.find?.((x: any) => x.id === g?.id)?.name || fallbackLabel;}
    case "upgrade_boss_stat":
    case "boss_train":
      return `${String(pl.stat || "Stat").toUpperCase()} (+1 Attribute)`;
    case "upgrade_boss_perk":
      return (BOSS_PERKS as any)?.[pl.perk_id]?.name || fallbackLabel;
    case "store_buy": {if (pl.store === "agency") {const rec = (p.store?.agency || []).find((x: any) => x.id === pl.id); return rec ? `Hire ${rec.name} (${rec.arch})` : "Hire Agency Operative";} return fallbackLabel;}
    case "crew_train": {const c = (p.crew || []).find((x) => x.id === pl.crew_id); return c ? `Tactical Drill · ${c.name}` : fallbackLabel;}
    case "crew_bonus": {const c = (p.crew || []).find((x) => x.id === pl.crew_id); return c ? `Morale Bonus · ${c.name}` : fallbackLabel;}
    case "heal_crew": {
      if (pl.all) return "Heal All Injured Crew";
      const c = (p.crew || []).find((x) => x.id === (pl.cid || pl.crew_id));
      return c ? `Treat ${c.name}` : fallbackLabel;
    }
    case "buy_district": {const dist = DISTRICTS.find((d) => d.id === pl.did); return dist ? `Unlock ${dist.name}` : fallbackLabel;}
    case "influence_buy": {const dist = DISTRICTS.find((d) => d.id === pl.district); return dist ? `Buy Influence · ${dist.name}` : fallbackLabel;}
    default:
      return fallbackLabel;
  }
}
function resolveConfirmItemDetails(
  prevPlayer: Player,
  nextPlayer: Player,
  action: string,
  payload: any
): { description?: string; levelChange?: string } {
  const pl = payload || {};
  switch (action) {
    case "upgrade": {
      const key = String(pl.key || "");
      const up = (UPGRADES as any)?.[key];
      const curLvl = Number(prevPlayer.upgrades?.[key] || 0);
      const maxLvl = key === "quarters" ? 5 : Number(up?.max || 0);
      const levelChange = maxLvl > 0 ? `LV ${curLvl} → LV ${curLvl + 1} / ${maxLvl}` : `LV ${curLvl} → LV ${curLvl + 1}`;
      if (key === "vault") {
        const curCap = vaultCap(prevPlayer);
        const nextCap = vaultCap(nextPlayer);
        const capGain = Math.max(VAULT_CAP_PER_LEVEL, nextCap - curCap);
        return {
          levelChange,
          description: `Adds +GH₵${capGain.toLocaleString()} Protected Vault Cash capacity (GH₵${curCap.toLocaleString()} → GH₵${nextCap.toLocaleString()}), shielding dirty cash from rival siphons and police raids.`,
        };
      }
      return {levelChange, description: up?.desc ? String(up.desc) : undefined,};
    }
    case "upgrade_facility": {
      const fid = String(pl.facility_id || pl.fid || "");
      const fac = (MANSION_FACILITIES as any)?.[fid];
      if (!fac) return {};
      const curLvl = Number(prevPlayer.facilities?.[fid] || 0);
      const maxLvl = Number(fac.max || 2);
      const perksText = Array.isArray(fac.perks) && fac.perks.length > 0 ? ` Perks: ${fac.perks.join(" · ")}.` : "";
      return {levelChange: curLvl === 0 ? `Build LV 1 / ${maxLvl}` : `LV ${curLvl} → LV ${curLvl + 1} / ${maxLvl}`, description: `${fac.desc}${perksText}`,};
    }
    case "gear_upgrade": {
      const g = (prevPlayer.gear || []).find((x) => x.uid === pl.uid);
      const def = g ? GEAR_MAP[g.id] : null;
      if (!g || !def) return {};
      const curLvl = Number(g.lvl || 0);
      const curPower = Math.floor((def.power || 0) * (1 + 0.25 * curLvl));
      const nextPower = Math.floor((def.power || 0) * (1 + 0.25 * (curLvl + 1)));
      const statInfo = def.stat ? ` and +1 ${String(def.stat).toUpperCase()} gear bonus` : "";
      return {
        levelChange: `+${curLvl} → +${curLvl + 1} / +${WEAPON_MAX_LVL}`,
        description: `Upgrades ${def.name} (${def.rarity} ${def.slot}) power from ${curPower} to ${nextPower} (+25% base power per level)${statInfo}.`,
      };
    }
    case "farm_upgrade": {
      const up = (FARM.upgrades as any)?.[pl.key];
      if (!up) return {};
      const curLvl = Number(prevPlayer.farm?.up?.[pl.key] || 0);
      return {levelChange: `LV ${curLvl} → LV ${curLvl + 1} / ${up.max}`, description: up.desc,};
    }
    case "methlab_upgrade": {
      const up = (METHLAB.upgrades as any)?.[pl.upId];
      if (!up) return {};
      const labSite = pl.siteKey && pl.siteKey !== "methlab" ? prevPlayer.facility_sites?.methlab?.[pl.siteKey] : prevPlayer.methlab;
      const curLvl = Number(labSite?.up?.[pl.upId] || 0);
      return {levelChange: `LV ${curLvl} → LV ${curLvl + 1} / ${up.max}`, description: up.desc,};
    }
    case "mining_upgrade": {
      const up = (MINING.upgrades as any)?.[pl.upId];
      if (!up) return {};
      const curLvl = Number(prevPlayer.mining?.up?.[pl.upId] || 0);
      return {levelChange: `LV ${curLvl} → LV ${curLvl + 1} / ${up.max}`, description: up.desc,};
    }
    case "workshop_upgrade": {
      const upId = String(pl.upId || "");
      const up = (WORKSHOP_CRAFTING.upgrades as any)?.[upId] || (WORKSHOP.upgrades as any)?.[upId];
      if (!up) return {};
      const wSite = pl.siteKey ? prevPlayer.facility_sites?.workshop?.[pl.siteKey] : prevPlayer.workshop;
      const curLvl = Number(wSite?.up?.[upId] || 0);
      const maxLvl = Number(up.max || 3);
      const WORKSHOP_DETAIL_DESCS: Record<string, string> = {
        forge_speed: "Reduces workshop crafting time by 10% per level.",
        bomb_yield: "Increases Molotov & Pipe Bomb output (+20% / +1 bonus unit per level).",
        weapon_quality: "Increases crafted weapon & ordnance sell price by +15% per level.",
      };
      return {levelChange: `LV ${curLvl} → LV ${curLvl + 1} / ${maxLvl}`, description: WORKSHOP_DETAIL_DESCS[upId] || up.desc,};
    }
    case "music_upgrade": {
      const up = (STUDIO.upgrades as any)?.[pl.upId];
      if (!up) return {};
      const curLvl = Number(prevPlayer.music_studio?.up?.[pl.upId] || 0);
      return {levelChange: `LV ${curLvl} → LV ${curLvl + 1} / ${up.max}`, description: up.desc,};
    }
    case "music_artist_spend": {
      const cu = pl.confirmUpgrade;
      if (!cu) return {};
      const curLvl = Number(cu.level ?? 0);
      const nextLvl = Number(cu.nextLevel ?? curLvl + 1);
      const maxLvl = Number(cu.max || 0);
      return {levelChange: maxLvl > 0 ? `LV ${curLvl} → LV ${nextLvl} / ${maxLvl}` : `LV ${curLvl} → LV ${nextLvl}`, description: cu.desc ? String(cu.desc) : undefined,};
    }
    case "upgrade_boss_stat":
    case "boss_train": {
      const stat = String(pl.stat || "").toLowerCase();
      const curVal = Number((prevPlayer.boss_stats as any)?.[stat] || 5);
      const STAT_DESC: Record<string, string> = {
        muscle: "Boosts Boss Muscle (+1), increasing crew raid power, compound defense, and combat strike strength.",
        brains: "Boosts Boss Brains (+1), improving heist planning, tactical efficiency, and syndicate operations.",
        wheels: "Boosts Boss Wheels (+1), improving getaway speed, chase evasion, and smuggling route execution.",
        stealth: "Boosts Boss Stealth (+1), improving covert infiltration, ambush odds, and heat control.",
      };
      return {levelChange: `${stat.toUpperCase()} ${curVal} → ${curVal + 1} / 100`, description: STAT_DESC[stat] || "Permanently increases this Boss attribute by +1.",};
    }
    case "auto_tally_boss_stats": {
      const statsOrder: Array<"muscle" | "brains" | "wheels" | "stealth"> = ["muscle", "brains", "wheels", "stealth"];
      const diffs = statsOrder .map((k) => {const delta = Number(nextPlayer.boss_stats?.[k] || 0) - Number(prevPlayer.boss_stats?.[k] || 0); return delta > 0 ? `${k.toUpperCase()} +${delta}` : null;}) .filter(Boolean);
      return {
        description: diffs.length > 0
          ? `Allocates available Attribute Points toward your recommended Boss targets: ${diffs.join(", ")}.`
          : "Automatically allocates available Attribute Points toward your recommended Boss attribute targets.",
      };
    }
    case "upgrade_boss_perk": {
      const perkId = String(pl.perk_id || "");
      const perk = (BOSS_PERKS as any)?.[perkId];
      if (!perk) return {};
      const curRank = Number(prevPlayer.boss_perks?.[perkId] || 0);
      const maxRank = Math.min(perk.max, BOSS_PERK_MAX_RANK);
      const SYNERGY_DESC: Record<string, string> = {
        negotiator: "-2% laundering fee per rank and +2 effective Boss Brains per rank.",
        street_king: "+12% all hustle income per rank and +2 effective Boss Wheels per rank.",
        iron_jaw: "+20 compound defense per rank and +2 effective Boss Muscle per rank.",
        ghost: "-15% heat generated from operations and +2 effective Boss Stealth per rank.",
        commander: "+1 to all Boss & Crew base stats and +10 base crew morale per rank.",
      };
      return {levelChange: `Rank ${curRank} → Rank ${curRank + 1} / ${maxRank}`, description: SYNERGY_DESC[perkId] || perk.desc,};
    }
    case "crew_train": {
      const c = (prevPlayer.crew || []).find((x) => x.id === (pl.crew_id || pl.cid));
      const cname = c ? c.name : "this operative";
      if (pl.mode === "cash") {return {description: `Street Drill for ${cname}: grants +25 Crew XP toward leveling up and restores +5% Morale.`,};}
      return {description: `Intensive Drill for ${cname}: permanently upgrades a random base stat by +1 and boosts Morale by +5%.`,};
    }
    case "influence_buy": {
      const dist = DISTRICTS.find((d) => d.id === pl.district);
      const curLvl = influenceLvl(prevPlayer, pl.district);
      const incPct = Math.round(INFLUENCE_FX.income * 100);
      const capPct = Math.round(INFLUENCE_FX.front_cap * 100);
      const rivalPct = Math.round(INFLUENCE_FX.rival_cut * 100);
      return {
        levelChange: `LV ${curLvl} → LV ${curLvl + 1} / ${INFLUENCE_MAX}`,
        description: `Expands control in ${dist?.name || "this district"}: +${incPct}% hustle income, +${capPct}% front laundering cap, and -${rivalPct}% rival pressure per level (locks out seizures at LV 5+).`,
      };
    }
    case "fortify": {
      const curFort = Number(prevPlayer.raid?.fortify || 0);
      return {levelChange: `Fortify ${curFort} → ${curFort + 1} / 5`, description: "Reinforces compound gates with +15 Defence against the incoming rival raid.",};
    }
    case "turf_war_action": {
      const districtName = pl.district_name || pl.districtName || pl.district_id || "this district";
      if (pl.mode === "fortify") {return {description: `Fortifies street checkpoints in ${districtName}: adds +10% Gang Reputation and boosts district loyalty for 3 minutes.`,};}
      return {};
    }
    case "buy_hustle":
    case "buy_land_hustle": {
      const h = HUSTLE_MAP[pl.hid];
      if (!h) return {};
      return {description: h.real_desc ? `${h.real_desc} Generates GH₵${Number(h.income || 0).toLocaleString()}/min base dirty income.` : undefined,};
    }
    case "buy_front": {
      const f = FRONT_MAP[pl.fid];
      if (!f) return {};
      return {description: `Commercial laundering front with GH₵${Number(f.cap || 0).toLocaleString()} base wash capacity per cycle.`,};
    }
    case "buy_big_man_perk": {const perk = BIG_MAN_PERKS.find((x) => x.id === pl.perkId); return perk?.desc ? { description: perk.desc } : {};}
    case "buy_black_market": {const bm = BM_MAP[pl.id]; return bm?.desc ? { description: bm.desc } : {};}
    case "shop_buy": {const prod = (PRODUCTS as any)?.[pl.id]; return prod?.desc ? { description: prod.desc } : {};}
    case "bribe": {
      const nextCount = Number(nextPlayer.bribe_day?.count || 1);
      const scaleMult = getDailyBribeMultiplier(Math.max(0, nextCount - 1));
      const nextMult = nextCount < DAILY_BRIBE_LIMIT ? getDailyBribeMultiplier(nextCount) : null;
      return {
        levelChange: `Daily Bribe ${nextCount} / ${DAILY_BRIBE_LIMIT} (${scaleMult}× rate)`,
        description: nextMult
          ? `Drops Police Heat by -25 immediately. Bribes are capped at ${DAILY_BRIBE_LIMIT} per day and escalate in cost (next bribe today: ${nextMult}× rate).`
          : `Drops Police Heat by -25 immediately. This is your final police bribe for today (${DAILY_BRIBE_LIMIT}/${DAILY_BRIBE_LIMIT}); resets tomorrow.`,
      };
    }
    default:
      return {};
  }
}
export function buildConfirmPrompt(
  prevPlayer: Player,
  nextPlayer: Player,
  action: string,
  payload: any,
  _res?: any
): ConfirmPromptInfo | null {
  if (action === "music_artist_spend" && !payload?.confirmUpgrade) {return null;}
  const meta = CONFIRMABLE_ACTIONS[action];
  if (!meta) return null;
  const cleanCost = Math.max(0, Number(BigInt(prevPlayer.clean || "0") - BigInt(nextPlayer.clean || "0")));
  const dirtyCost = Math.max(0, Number(BigInt(prevPlayer.dirty || "0") - BigInt(nextPlayer.dirty || "0")));
  const apCost = Math.max(0, Number(prevPlayer.skill_points || 0) - Number(nextPlayer.skill_points || 0));
  if ((action === "complete_hustle_build" || action === "complete_facility_build") && cleanCost === 0 && dirtyCost === 0 && apCost === 0) {return null;}
  if (action === "commodity_sell") {
    const dirtyGain = Math.max(0, Number(BigInt(nextPlayer.dirty || "0") - BigInt(prevPlayer.dirty || "0")));
    if (dirtyGain <= 0) return null;
    return {
      title: meta.title,
      category: meta.category,
      itemLabel: resolveConfirmItemLabel(prevPlayer, action, payload, meta.fallbackLabel),
      costLabel: "Expected Payout",
      costText: `+GH₵${dirtyGain.toLocaleString()} Dirty Cash`,
      cleanCost: 0,
      dirtyCost: 0,
      apCost: 0,
      warning: "This sale cannot be undone. Sold crypto is liquidated immediately at the current market bid price.",
    };
  }
  if (cleanCost === 0 && dirtyCost === 0 && apCost === 0 && action !== "shop_buy") {return null;}
  const parts: string[] = [];
  if (cleanCost > 0) parts.push(`GH₵${cleanCost.toLocaleString()} Clean Cash`);
  if (dirtyCost > 0) parts.push(`GH₵${dirtyCost.toLocaleString()} Dirty Cash`);
  if (apCost > 0) parts.push(`${apCost} Ability Point${apCost === 1 ? "" : "s"}`);
  const costText = parts.length > 0 ? parts.join(" + ") : "Free (Tester Mode)";
  const details = resolveConfirmItemDetails(prevPlayer, nextPlayer, action, payload);
  return {
    title: payload?.confirmUpgrade?.title || meta.title,
    category: meta.category,
    itemLabel: resolveConfirmItemLabel(prevPlayer, action, payload, meta.fallbackLabel),
    ...(details?.description ? { description: details.description } : {}),
    ...(details?.levelChange ? { levelChange: details.levelChange } : {}),
    costText,
    cleanCost,
    dirtyCost,
    apCost,
    warning: "This action cannot be undone. Once confirmed, no cash or points can be refunded.",
  };
}
export function describeConfirmableAction(
  p: Player,
  action: string,
  payload: any = {},
  now = Date.now() / 1000
): ConfirmPromptInfo | null {
  if (!CONFIRMABLE_ACTIONS[action]) return null;
  const sim = JSON.parse(JSON.stringify(p));
  const dry = executeAction(sim, action, payload, now);
  if (!dry?.ok) return null;
  return buildConfirmPrompt(p, sim, action, payload, dry);
}
