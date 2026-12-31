import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { toast, bindBattleGate } from '../lib/toastGate';
import { playClick, getSoundPrefs, setSoundPrefs, subscribeSoundPrefs, syncEnvironmentAudio, triggerDistantSiren, triggerDistantHorn, triggerHarbourHorn } from '../lib/sound';
import { createPlayer, calcDerived, executeAction, migratePlayer, tickPlayer, applyServerCredit, recordCash, recordHeatAudit, addCash, addStoryDirtyEarned, addStoryCleanEarned, grantGear, buildConfirmPrompt, triggerArrest, applyCrewPostFightHp, unassignEverywhere, awardCrewCombatXp, awardCrewCarChaseXp, isTestToolsEnabled, type CrewMember, type Player } from '../engine/gameEngine';
let _archMod: typeof import('../lib/archrivalSuccession') | null = null;
let _loadoutMod: typeof import('../lib/enemyLoadout') | null = null;
export function registerArenaCombatDeps(
  archMod: typeof import('../lib/archrivalSuccession'),
  loadoutMod: typeof import('../lib/enemyLoadout')
) {
  _archMod = archMod;
  _loadoutMod = loadoutMod;
}
function clearProfileCache() {
  import('../lib/multiplayer').then((m) => m.clearProfileCache()).catch(() => {});
}
import type { WorldSimState } from '../types/worldSim';
let _debugBusMod: typeof import('../lib/debugBus') | null = null;
function installDebugListeners() {
  if (isTestToolsEnabled()) {
    import('../lib/debugBus').then((m) => { _debugBusMod = m; m.installDebugListeners(); }).catch(() => {});
  }
}
function recordDebugAction(entry: { action: string; ok: boolean; durationMs: number; error?: string; payload?: unknown }) {
  _debugBusMod?.recordDebugAction(entry);
}
function sendNotification(title: string, options?: any, category?: any) {
  import('../lib/notifications').then((m) => m.sendNotification(title, options, category)).catch(() => {});
}
import { ensureWorldSimState, stepWorldSimTick, worldSimController } from '../engine/WorldSimEngine';
import { migrateV2toV3 } from '../engine/migrateV2toV3';
import { useWorldStore } from '../stores/useWorldStore';
import { playDistantHeatSiren } from '../audio/sfxEngine';
import { clearStoryProgressStorage, createStorySlice, getSystemUnlockChapterDef, getTurfPlotStoryGate, isSystemUnlocked, type StorySlice } from './slices/storySlice';
import { getBuildingFogLockInfo } from '../engine/fogLock';
import type { ArenaOutcomePayload, CombatOverrideState, PreFightModalPayload, TacticalArenaModalPayload } from './slices/combatSlice';
import {
  auth,
  loginWithGoogle,
  logoutGoogle,
  savePlayerToCloud,
  savePlayerToCloudDebounced,
  loadPlayerFromCloud,
  setServerSaveListener,
  signUpWithEmail,
  signInWithEmail,
  signInAsGuest,
  linkGuestToGoogle,
  linkGuestToEmail,
  sendPasswordReset,
  purgeLegacyTesterData,
  isTesterUser,
  isFirestoreQuotaExceeded,
  acknowledgePlayerRaid,
  subscribeToUserRaidAlerts,
  pingServerPresence,
  getSaveTimestampMs,
  resetCloudSyncState,
  subscribeAuthState,
} from '../lib/firebase';
import { subscribeServerEvents } from '../lib/server';
import type { User } from 'firebase/auth';
import {
  DISTRICTS,
  HUSTLES,
  FRONTS,
  RIVALS,
  BLACK_MARKET,
  ALL_GEAR_ITEMS,
  COSMETICS,
  FARM,
  STRAINS,
  WORKSHOP,
  ROBBERIES,
  GIRLFRIENDS,
  ASSASSIN_CONTACT,
  PASS_TIERS,
  PASS_XP_PER_TIER,
  SELL_RATE,
  WEAPON_MAX_LVL,
  DAILY_HEIST_BASE_LIMIT,
  HEISTS,
  ROLES,
  HEIST_APPROACHES,
  HEIST_PREP,
  AVATAR_OPTIONS,
  CREW_TRAITS,
} from '../data/gameData';
export const SAVE_KEY = 'ge_player_v1';
export const SAVE_BACKUP_KEY = 'ge_player_backup_v1';
export const storage = {
  get: (k: string) => {try { return typeof window !== 'undefined' ? localStorage.getItem(k) : null; } catch { return null; }},
  set: (k: string, v: string) => {try { if (typeof window !== 'undefined') localStorage.setItem(k, v); } catch {}},
  remove: (k: string) => {try { if (typeof window !== 'undefined') localStorage.removeItem(k); } catch {}},
};
const TEST_CLOCK_KEY = 'ge_test_clock_v1';
const loadTestClock = () => {
  const baseReal = Date.now() / 1000;
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(TEST_CLOCK_KEY) : null;
    if (raw) {const parsed = JSON.parse(raw); return {warp: Number(parsed?.warp) || 0, scale: Math.max(1, Number(parsed?.scale) || 1), anchorReal: Number(parsed?.anchorReal) || baseReal,};}
  } catch {}
  return { warp: 0, scale: 1, anchorReal: baseReal };
};
export const testClock = loadTestClock();
export const saveTestClock = () => {testClock.anchorReal = Date.now() / 1000; try {if (typeof window !== 'undefined') {localStorage.setItem(TEST_CLOCK_KEY, JSON.stringify(testClock));}} catch {}};
export const gameClock = () => {
  const real = Date.now() / 1000;
  if (!testClock.warp && testClock.scale === 1) return real;
  const elapsed = Math.max(0, real - (testClock.anchorReal || real));
  return real + (testClock.warp || 0) + elapsed * ((testClock.scale || 1) - 1);
};
export const testToolsReady = Promise.resolve(true);
function generateProceduralStory(playerName: string): string {
  const rivals = ["Bantama Waleed", "Kpakpa Red", "Iron Kwame", "Mama Gold", "Ghost Fiifi", "Blade Selasi"];
  const districts = ["Dockside", "Osu", "Circle", "Zongo", "Cantonments", "Labadi", "Accra Central"];
  const r = rivals[Math.floor(Math.random() * rivals.length)];
  const dist = districts[Math.floor(Math.random() * districts.length)];
  const stories = [
    `Street rumor: ${r} dey plan heavy turf expansion around ${dist}. Enforcers on high alert!`,
    `Accra Intelligence: Police intercept coded comms between ${r} and local informants in ${dist}.`,
    `Underworld Gossip: ${r} spotted splashing cash at an Osu pub after a massive smuggling run.`,
    `Turf Heat: Tension rising between ${r}'s syndicate and ${playerName}'s crew near ${dist}.`,
    `Arch-rival update: ${r} is putting a price on local heists. Watch your back, chale!`,
  ];
  return stories[Math.floor(Math.random() * stories.length)];
}
export type CrewArchetype = 'Driver' | 'Enforcer' | 'Infiltrator' | 'Hacker';
export interface ActiveBuff {
  id: 'raid_deterrence' | 'street_hustle_2x' | 'gear_overclock' | 'getaway_buffer';
  label: string;
  expiresAt: number;
}
export interface MiniGameRewardPayload {
  crewId: string;
  archetype: CrewArchetype;
  dirtyCash?: number;
  cleanCash?: number;
  gearParts?: number;
  heatDelta?: number;
  buff?: ActiveBuff;
  score?: number;
  elapsedSec?: number;
  crewXp?: number;
  isCarChase?: boolean;
}
export interface CarChaseModalPayload {
  open: boolean;
  targetSec?: number;
  chapterId?: string;
  chapterNumber?: number;
  label?: string;
  deployedCrew?: any;
}
const ARCHETYPE_STAT_MAP: Record<CrewArchetype, { archKey: string; primaryStat: string }> = {
  Driver: { archKey: 'driver', primaryStat: 'wheels' },
  Enforcer: { archKey: 'enforcer', primaryStat: 'muscle' },
  Infiltrator: { archKey: 'infiltrator', primaryStat: 'stealth' },
  Hacker: { archKey: 'hacker', primaryStat: 'brains' },
};
const VALID_BUFF_IDS = new Set<ActiveBuff['id']>(['raid_deterrence', 'street_hustle_2x', 'gear_overclock', 'getaway_buffer',]);
function normalizeActiveBuffs(raw: unknown): ActiveBuff[] {
  if (!Array.isArray(raw)) return [];
  const nowMs = Date.now();
  return raw.filter((item): item is ActiveBuff => {
    if (!item || typeof item !== 'object') return false;
    const rec = item as Record<string, unknown>;
    return (typeof rec.id === 'string' && VALID_BUFF_IDS.has(rec.id as ActiveBuff['id']) && typeof rec.label === 'string' && typeof rec.expiresAt === 'number' && Number.isFinite(rec.expiresAt) && rec.expiresAt > nowMs);
  });
}
function isCrewAssignedInEmpire(crew: CrewMember, player: Player): boolean {
  if (crew.assign) return true;
  if (Object.values(player.front_assign || {}).includes(crew.id)) return true;
  if (Object.values(player.hustle_assign || {}).includes(crew.id)) return true;
  if (Object.values(player.hustle_managers || {}).some((ids) => Array.isArray(ids) && ids.includes(crew.id))) return true;
  if (Object.values(player.plot_hustle_managers || {}).some((ids) => Array.isArray(ids) && ids.includes(crew.id))) return true;
  if (Object.values(player.facility_assign || {}).some((ids) => Array.isArray(ids) && ids.includes(crew.id))) return true;
  return false;
}
function isCrewUnavailableState(crew: CrewMember, nowSec: number): boolean {
  if (crew.status === 'kidnapped') return true;
  if (crew.injury) return true;
  if (typeof crew.injured_until === 'number' && crew.injured_until > nowSec) return true;
  return false;
}
function isCrewOnLockedAssignment(crew: CrewMember): boolean {
  if (!crew.assign) return false;
  return (crew.assign.startsWith('heist') || crew.assign.startsWith('listed') || crew.assign.startsWith('build:') || crew.assign.startsWith('raid'));
}
interface GameState extends StorySlice {
  player: any;
  activeBuffs: ActiveBuff[];
  getEligibleCrewForMiniGame: (archetype: CrewArchetype) => CrewMember | null;
  getAssignedReleasableCrew: (archetype: CrewArchetype) => CrewMember | null;
  claimMiniGameReward: (payload: MiniGameRewardPayload) => { ok: boolean; error?: string };
  loaded: boolean;
  noPlayer: boolean;
  skipAutoStart: boolean;
  online: boolean;
  welcome: any;
  dismissWelcome: () => void;
  tab: string;
  moreTab: string | null;
  navHistory: Array<{ tab: string; moreTab: string | null }>;
  empireExitPromptOpen: boolean;
  quickJumpOpen: boolean;
  setQuickJumpOpen: (open: boolean) => void;
  readyOpsOpen: boolean;
  setReadyOpsOpen: (open: boolean) => void;
  lockerTarget?: string | null;
  setLockerTarget?: (target: string) => void;
  setTab: (tab: string, opts?: { skipPrompt?: boolean }) => void;
  goBack: () => void;
  confirmGoOutToEmpire: () => void;
  cancelGoOutToEmpire: () => void;
  openMore: (tab: string) => void;
  closeMore: () => void;
  openLocker: (target?: string) => void;
  load: () => Promise<void>;
  save: () => Promise<void>;
  act: (action: string, payload?: any, opts?: any) => any;
  pendingConfirm: any | null;
  confirmPendingAction: () => any;
  cancelPendingAction: () => void;
  tap: () => void;
  now: () => number;
  config: any;
  news: string[];
  derived: any;
  ad: string | null;
  showAd: (kind?: string) => void;
  closeAd: () => void;
  seenViews: Record<string, boolean>;
  seenTabCounts: Record<string, number>;
  markViewSeen: (view: string) => void;
  markTabSeen: (tab: string, count: number) => void;
  createOfflineBoss: (name: string, district: string, preset: string, avatar?: Record<string, any>) => void;
  ensureAutoStarted: () => void;
  logout: () => void;
  restart: () => void;
  resetTutorial: () => void;
  restartStoryFromBeginning: () => void;
  authUser: User | null;
  authChecked: boolean;
  cloudSyncing: boolean;
  lastCloudSyncAt: number | null;
  saveCloudNow: () => Promise<boolean>;
  googleLogin: () => Promise<User>;
  googleLogout: () => Promise<void>;
  emailSignIn: (email: string, password: string) => Promise<User>;
  emailSignUp: (email: string, password: string, bossName?: string) => Promise<User>;
  guestLogin: () => Promise<User>;
  linkGoogle: () => Promise<User>;
  linkEmail: (email: string, password: string) => Promise<User>;
  passwordReset: (email: string) => Promise<void>;
  syncPendingRent: () => Promise<number>;
  raidAlert: any | null;
  dismissRaidAlert: () => void;
  mapHour: number;
  setMapHour: (hour: number) => void;
  lunarDay: number;
  setLunarDay: (day: number) => void;
  cityDay: number;
  setCityDay: (day: number) => void;
  advanceCityDay: (days?: number) => number;
  isAutoCycle: boolean;
  setIsAutoCycle: (val: boolean) => void;
  mapWeather: string;
  setMapWeather: (weather: string) => void;
  isAutoWeather: boolean;
  setIsAutoWeather: (val: boolean) => void;
  isAudioEnabled: boolean;
  setIsAudioEnabled: (val: boolean) => void;
  turfOverlayMode: "borders" | "full" | "off";
  setTurfOverlayMode: (mode: "borders" | "full" | "off") => void;
  worldSim: WorldSimState | null;
  pinnedObjective: any | null;
  setPinnedObjective: (obj: any) => void;
  preFightModal: PreFightModalPayload | null;
  openPreFightLoadout: (payload: Omit<PreFightModalPayload, "open">) => void;
  closePreFightLoadout: () => void;
  tacticalArenaModal: TacticalArenaModalPayload | null;
  openTacticalArena: (payload: Omit<TacticalArenaModalPayload, "open">) => void;
  closeTacticalArena: () => void;
  carChaseModal: CarChaseModalPayload | null;
  openCarChaseModal: (payload?: Omit<CarChaseModalPayload, "open">) => void;
  closeCarChaseModal: () => void;
  pendingHeistDraft: { heistId: string; crewId: string; roleHint?: string; requestTitle?: string } | null;
  setPendingHeistDraft: (draft: { heistId: string; crewId: string; roleHint?: string; requestTitle?: string } | null) => void;
  clearPendingHeistDraft: () => void;
  combatOverrides: CombatOverrideState;
  triggerTacticalStim: () => void;
  toggleFocusTarget: (targetId?: string) => void;
  triggerEmergencyRetreat: () => void;
  resetCombatOverrides: () => void;
  applyV3Mutation: (mutator: (draft: any, now: number) => void, opts?: { saveImmediate?: boolean }) => void;
}
export function getLocalCalendarDayIndex(tsMs = Date.now()): number {return Math.floor((tsMs - new Date(tsMs).getTimezoneOffset() * 60000) / 86400000);}
let pendingLocalSaveTimer: ReturnType<typeof setTimeout> | null = null;
function cancelPendingLocalSave() {if (pendingLocalSaveTimer) {clearTimeout(pendingLocalSaveTimer); pendingLocalSaveTimer = null;}}
const RUN_LOCAL_STORAGE_KEYS = [
  SAVE_KEY,
  SAVE_BACKUP_KEY,
  'uw_tut_hide',
  'uw_prison_inside_quests_v1',
  'quick_jump_recent',
  'ge_sim_pvp_shields_v1',
  'ge_car_chase_best',
  'ge_car_chase_coins',
  'ge_car_chase_unlocked',
  'ge_car_chase_selected',
  'ge_gauntlet_active_run_v1',
  'ge_gauntlet_daily_seed_v1',
  'ge_gauntlet_first_free_used_v1',
  'ge_gauntlet_cooldown_until_v1',
  'ge_gauntlet_underworld_rep_v1',
  'ge_city_day',
  'ge_city_last_real_day',
];
const RUN_LOCAL_STORAGE_PREFIXES = ['ge_story_progress_', 'uw_music_artists_meta_', 'uw_assassins_school_meta_', 'uw_cyber_biz_meta_', 'uw_streaming_biz_meta_', 'uw_church_ministry_meta_',];
function clearAllRunLocalStorage(uid?: string) {
  if (uid) {clearStoryProgressStorage(uid);}
  if (typeof window === "undefined") return;
  try {
    RUN_LOCAL_STORAGE_KEYS.forEach((key) => {try { localStorage.removeItem(key); } catch {}});
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {const key = localStorage.key(i); if (key && RUN_LOCAL_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix))) {keysToRemove.push(key);}}
    keysToRemove.forEach((key) => {try { localStorage.removeItem(key); } catch {}});
  } catch {}
}
const IMMEDIATE_CLOUD_ACTIONS = new Set([
  "store_buy", "shop_buy", "crew_train", "crew_rehab", "crew_dismiss", "dismiss_crew",
  "convert_crew", "crew_bonus", "set_crew_pay", "assign", "unassign_crew", "unassign_business",
  "assign_plot_hustle", "equip", "equip_gear", "unequip", "upgrade", "upgrade_facility",
  "complete_facility_build", "complete_all_pending", "repair_all", "claim_first_business",
  "buy_hustle", "land_buy", "plot_unlock", "buy_front", "heist_start", "heist_claim",
  "heist_resolve", "upgrade_boss_stat", "upgrade_boss_perk", "buy_black_market", "buy_luxury",
  "buy_street_vendor", "test_tool", "rent_mercenary", "rent_crew", "list_crew_market",
  "cancel_market_listing", "claim_rent_earnings", "pvp_raid_loot", "apply_incoming_pvp_raid",
  "ranked_clash", "turf_war_action", "bank_loan_take", "bank_loan_pay", "bank_loan_miss",
  "bank_loan_payoff", "onboarding_complete", "create_boss", "update_boss_profile", "prestige",
  "buy_district", "side_biz_op", "crew_unlock_perk", "repair_save",
  "buy_apartment", "assign_apartment_crew",
]);
const CONFIRM_ACTIONS = new Set([
  "buy_hustle", "buy_land_hustle", "land_buy", "plot_unlock", "buy_front", "claim_first_business",
  "complete_hustle_build", "rush_hustle_build", "heist_start", "heist_claim", "hire",
  "upgrade_facility", "complete_facility_build", "prestige", "shop_buy", "pass_claim",
  "claim_achievement", "claim_all_achievements", "daily_claim", "contract_claim",
  "buy_big_man_perk", "turf_war_action",
  "bank_loan_take", "bank_loan_pay", "bank_loan_payoff",
  "buy_apartment",
]);
const DEFAULT_COMBAT_OVERRIDES: CombatOverrideState = {stimCooldownMs: 0, focusTargetId: null, retreatAvailable: true, stimActiveUntilMs: 0, retreated: false, lastOverrideMsg: null,};
function cloneFast<T>(val: T): T {if (typeof structuredClone === "function") {try { return structuredClone(val); } catch {}} try {return JSON.parse(JSON.stringify(val));} catch {return val;}}
function writeLocalSave(player: any): void {
  if (!player) return;
  try {
    const serialized = JSON.stringify(player);
    storage.set(SAVE_KEY, serialized);
    storage.set(SAVE_BACKUP_KEY, serialized);
  } catch (e) {console.warn("Failed to save player:", e);}
}
function isNavBlockedByFog(st: GameState, key: string): boolean {
  if (!st.player) return false;
  const fogLock = getBuildingFogLockInfo(key, st.player.player_plots, st.player.area_don);
  if (!fogLock?.locked) return false;
  playClick("error");
  toast.error(`${fogLock.buildingName} is under fog — buy Plot #${fogLock.plotNumber} (${fogLock.turfName}) to unlock.`, {
    id: `fog-lock-${fogLock.zoneId}`,
  });
  return true;
}
function isNavBlockedByStory(st: GameState, key: string): boolean {
  if (!st.player || isSystemUnlocked(key, st.storyProgress)) return false;
  const req = getSystemUnlockChapterDef(key);
  playClick("error");
  toast.info(`Locked until Story Ch.${req.number}: ${req.title}`, { id: `story-lock-${key}` });
  return true;
}
function nextNavHistory(st: GameState, isSame: boolean, clearAll = false) {
  if (clearAll) return [];
  if (isSame || st.tab === 'empire') return st.navHistory;
  const last = st.navHistory[st.navHistory.length - 1];
  if (last && last.tab === st.tab && last.moreTab === st.moreTab) return st.navHistory;
  return [...st.navHistory.slice(-14), { tab: st.tab, moreTab: st.moreTab }];
}
function flushPendingLocalSave(player: any, authUser: User | null) {
  cancelPendingLocalSave();
  if (!player) return;
  writeLocalSave(player);
  if (authUser) savePlayerToCloudDebounced(authUser, player);
}
function scheduleDebouncedLocalSave(getFn: () => GameState, delayMs = 1200) {
  if (pendingLocalSaveTimer) return;
  pendingLocalSaveTimer = setTimeout(() => {
    pendingLocalSaveTimer = null;
    const st = getFn();
    if (st.player) flushPendingLocalSave(st.player, st.authUser);
  }, delayMs);
}
if (typeof window !== "undefined") {
  const flushOnHide = () => {if (pendingLocalSaveTimer) {const st = useGame.getState(); flushPendingLocalSave(st.player, st.authUser);}};
  window.addEventListener("pagehide", flushOnHide);
  window.addEventListener("beforeunload", flushOnHide);
  document.addEventListener("visibilitychange", () => {if (document.visibilityState === "hidden") flushOnHide();});
}
export const useGame = create<GameState>((set, get, api) => ({
  ...createStorySlice(set, get, api),
  authUser: null,
  authChecked: false,
  cloudSyncing: false,
  lastCloudSyncAt: null,
  player: null,
  activeBuffs: [],
  getEligibleCrewForMiniGame: (archetype: CrewArchetype): CrewMember | null => {
    const player = get().player as Player | null;
    if (!player || !Array.isArray(player.crew) || player.crew.length === 0) return null;
    const nowSec = gameClock();
    const { archKey, primaryStat } = ARCHETYPE_STAT_MAP[archetype];
    const eligible = player.crew.filter((crew) => {
      if ((crew.arch || '').toLowerCase() !== archKey) return false;
      if (isCrewAssignedInEmpire(crew, player)) return false;
      if (isCrewUnavailableState(crew, nowSec)) return false;
      return true;
    });
    if (eligible.length === 0) return null;
    eligible.sort((a, b) => {
      const statDiff = Number(b.stats?.[primaryStat] ?? 0) - Number(a.stats?.[primaryStat] ?? 0);
      if (statDiff !== 0) return statDiff;
      return Number(b.lvl ?? 1) - Number(a.lvl ?? 1);
    });
    return eligible[0];
  },
  getAssignedReleasableCrew: (archetype: CrewArchetype): CrewMember | null => {
    const player = get().player as Player | null;
    if (!player || !Array.isArray(player.crew) || player.crew.length === 0) return null;
    const nowSec = gameClock();
    const { archKey, primaryStat } = ARCHETYPE_STAT_MAP[archetype];
    const assigned = player.crew.filter((crew) => {
      if ((crew.arch || '').toLowerCase() !== archKey) return false;
      if (!isCrewAssignedInEmpire(crew, player)) return false;
      if (isCrewUnavailableState(crew, nowSec)) return false;
      if (isCrewOnLockedAssignment(crew)) return false;
      return true;
    });
    if (assigned.length === 0) return null;
    assigned.sort((a, b) => Number(a.stats?.[primaryStat] ?? 0) - Number(b.stats?.[primaryStat] ?? 0));
    return assigned[0];
  },
  claimMiniGameReward: (payload: MiniGameRewardPayload) => {
    const current = get().player as (Player & { activeBuffs?: ActiveBuff[]; gear_parts?: number }) | null;
    if (!current) return { ok: false, error: 'No active player profile' };
    const nowSec = gameClock();
    const cloned = cloneFast(current) as Player & {activeBuffs?: ActiveBuff[]; gear_parts?: number;};
    const MAX_MINIGAME_CASH = 500_000;
    const dirtyDelta = Math.max(-MAX_MINIGAME_CASH, Math.min(MAX_MINIGAME_CASH, Math.trunc(Number(payload.dirtyCash ?? 0))));
    const cleanDelta = Math.max(-MAX_MINIGAME_CASH, Math.min(MAX_MINIGAME_CASH, Math.trunc(Number(payload.cleanCash ?? 0))));
    const partsDelta = Math.trunc(Number(payload.gearParts ?? 0));
    const heatDelta = Number(payload.heatDelta ?? 0);
    if (dirtyDelta !== 0) {
      addCash(cloned, 'dirty', BigInt(dirtyDelta));
      recordCash(cloned, nowSec, dirtyDelta, 'dirty', 'Crew Ops', `${payload.archetype} Op payout`);
      if (dirtyDelta > 0) {
        cloned.lifetime = (BigInt(cloned.lifetime || '0') + BigInt(dirtyDelta)).toString();
        (cloned as any).dirty_hustle_earned = Number((cloned as any).dirty_hustle_earned || 0) + dirtyDelta;
        addStoryDirtyEarned(cloned, dirtyDelta);
      }
    }
    if (cleanDelta !== 0) {
      addCash(cloned, 'clean', BigInt(cleanDelta));
      recordCash(cloned, nowSec, cleanDelta, 'clean', 'Crew Ops', `${payload.archetype} Op payout`);
      if (cleanDelta > 0) {cloned.lifetime = (BigInt(cloned.lifetime || '0') + BigInt(cleanDelta)).toString(); addStoryCleanEarned(cloned, cleanDelta);}
    }
    if (partsDelta !== 0) {cloned.gear_parts = Math.max(0, Number(cloned.gear_parts ?? 0) + partsDelta);}
    if (heatDelta !== 0 && Number.isFinite(heatDelta)) {
      const prevHeat = Math.round(Math.max(0, Math.min(100, Number(cloned.heat ?? 0))) * 100) / 100;
      const currentWantedStars = Math.max(0, Math.min(5, prevHeat / 20));
      const nextWantedStars = Math.max(0, Math.min(5, currentWantedStars + heatDelta));
      cloned.heat = Math.round(nextWantedStars * 20 * 100) / 100;
      cloned.heat_ts = nowSec;
      const actualDelta = Math.round((cloned.heat - prevHeat) * 100) / 100;
      const opLabel = payload.archetype ? `${payload.archetype} Op` : 'Crew Op';
      recordHeatAudit(cloned, nowSec, actualDelta, 'Crew Ops', opLabel, prevHeat, cloned.heat, 'crew_op');
      if (cloned.heat >= 100 && (!cloned.arrested_until || nowSec >= cloned.arrested_until)) {triggerArrest(cloned, nowSec);}
    }
    if (payload.score && Number(payload.score) > 0) {cloned.minigames_score = Number(cloned.minigames_score || 0) + Number(payload.score);}
    if (payload.archetype === 'Driver' || payload.isCarChase) {
      const elapsedSec = Math.min(3600, Math.max(0, Math.round(Number(payload.elapsedSec ?? 0))));
      (cloned as any).car_chase_runs = Number((cloned as any).car_chase_runs || 0) + 1;
      if (elapsedSec > 0) {
        (cloned as any).car_chase_last_sec = elapsedSec;
        (cloned as any).car_chase_best_sec = Math.max(Number((cloned as any).car_chase_best_sec || 0), elapsedSec);
      }
    }
    const crewXpResult = payload.crewId && Number(payload.crewXp || 0) > 0
      ? awardCrewCarChaseXp(cloned, payload.crewId, Number(payload.crewXp))
      : null;
    const existingBuffs = normalizeActiveBuffs(cloned.activeBuffs ?? get().activeBuffs);
    const nextBuffs: ActiveBuff[] = payload.buff ? [...existingBuffs.filter((b) => b.id !== payload.buff!.id), payload.buff] : existingBuffs;
    cloned.activeBuffs = nextBuffs;
    const derived = calcDerived(cloned, nowSec);
    set({player: cloned, activeBuffs: nextBuffs, derived,});
    if (dirtyDelta > 0 || cleanDelta > 0) {playClick('cash');} else {playClick('confirm');}
    flushPendingLocalSave(cloned, get().authUser);
    get().onGameStoryAction?.('minigame_reward');
    return { ok: true, crewXpResult };
  },
  loaded: false,
  noPlayer: false,
  skipAutoStart: false,
  online: true,
  welcome: null,
  dismissWelcome: () => set({ welcome: null }),
  raidAlert: null,
  dismissRaidAlert: () => {set({ raidAlert: null }); get().act("acknowledge_raid_alert", {}, { silent: true });},
  mapHour: (() => {
    let initialHour: number;
    try {const saved = storage.get("ge_map_hour"); if (saved && Number.isFinite(Number(saved))) {initialHour = Number(saved);} else {const d = new Date(); initialHour = d.getHours() + d.getMinutes() / 60;}} catch {const d = new Date(); initialHour = d.getHours() + d.getMinutes() / 60;}
    syncEnvironmentAudio(initialHour, "clear");
    return initialHour;
  })(),
  setMapHour: (hour: number) => {
    try { storage.set("ge_map_hour", String(hour)); } catch {}
    const curP = get().player;
    const prevHr = Number(curP?.world_atmo?.hour ?? -99);
    set({ mapHour: hour });
    syncEnvironmentAudio(hour, get().mapWeather);
    if (curP && Math.abs(hour - prevHr) >= 0.5) {
      curP.world_atmo = { hour: Math.round(hour * 100) / 100, weather: get().mapWeather, updated_at: gameClock() };
    }
  },
  lunarDay: (() => {try {const saved = storage.get("ge_lunar_day"); if (saved !== null && Number.isFinite(Number(saved))) {return ((Number(saved) % 29.53) + 29.53) % 29.53;}} catch {} return 14.77;})(),
  setLunarDay: (day: number) => {
    const normalized = ((Number(day) % 29.53) + 29.53) % 29.53;
    const rounded = Number(normalized.toFixed(2));
    try { storage.set("ge_lunar_day", String(rounded)); } catch {}
    set({ lunarDay: rounded });
  },
  cityDay: (() => {
    const todayIdx = getLocalCalendarDayIndex();
    let day = 0;
    try {
      const savedDay = storage.get("ge_city_day");
      const savedReal = storage.get("ge_city_last_real_day");
      if (savedDay !== null && Number.isFinite(Number(savedDay))) {day = Math.max(0, Math.floor(Number(savedDay)));}
      if (savedReal !== null && Number.isFinite(Number(savedReal))) {const lastReal = Math.floor(Number(savedReal)); if (todayIdx > lastReal) {day += todayIdx - lastReal;}}
      storage.set("ge_city_day", String(day));
      storage.set("ge_city_last_real_day", String(todayIdx));
    } catch {}
    return day;
  })(),
  setCityDay: (day: number) => {
    const next = Math.max(0, Math.floor(Number(day) || 0));
    try {storage.set("ge_city_day", String(next)); storage.set("ge_city_last_real_day", String(getLocalCalendarDayIndex()));} catch {}
    set({ cityDay: next });
  },
  advanceCityDay: (days = 1) => {
    const delta = Math.max(0, Math.floor(Number(days) || 0));
    const current = Math.max(0, Math.floor(Number(get().cityDay) || 0));
    const next = current + delta;
    try {storage.set("ge_city_day", String(next)); storage.set("ge_city_last_real_day", String(getLocalCalendarDayIndex()));} catch {}
    if (delta > 0) {set({ cityDay: next });}
    return next;
  },
  isAutoCycle: true,
  setIsAutoCycle: (isAutoCycle: boolean) => set({ isAutoCycle }),
  mapWeather: "clear",
  setMapWeather: (mapWeather: string) => {
    set({ mapWeather });
    syncEnvironmentAudio(get().mapHour, mapWeather);
    const curP = get().player;
    if (curP) {
      const next = cloneFast(curP);
      next.world_atmo = { hour: Math.round(get().mapHour * 100) / 100, weather: mapWeather, updated_at: gameClock() };
      set({ player: next, derived: calcDerived(next, gameClock()) });
    }
  },
  isAutoWeather: true,
  setIsAutoWeather: (isAutoWeather: boolean) => set({ isAutoWeather }),
  isAudioEnabled: getSoundPrefs().enabled,
  setIsAudioEnabled: (isAudioEnabled: boolean) => {setSoundPrefs({ enabled: isAudioEnabled }); set({ isAudioEnabled });},
  turfOverlayMode: (() => {try {const saved = storage.get("ge_turf_overlay_mode"); if (saved === "borders" || saved === "full" || saved === "off") return saved;} catch {} return "borders";})(),
  setTurfOverlayMode: (mode: "borders" | "full" | "off") => {
    const next = mode === "full" || mode === "off" ? mode : "borders";
    try { storage.set("ge_turf_overlay_mode", next); } catch {}
    set({ turfOverlayMode: next });
  },
  worldSim: null,
  pendingConfirm: null,
  confirmPendingAction: () => {
    const pc = get().pendingConfirm;
    if (!pc) return null;
    set({ pendingConfirm: null });
    return get().act(pc.action, pc.payload, { ...(pc.opts || {}), confirmed: true });
  },
  cancelPendingAction: () => {set({ pendingConfirm: null });},
  pinnedObjective: null,
  setPinnedObjective: (pinnedObjective: any) => set({ pinnedObjective }),
  readyOpsOpen: false,
  setReadyOpsOpen: (readyOpsOpen: boolean) => set({ readyOpsOpen }),
  preFightModal: null,
  openPreFightLoadout: (payload) => set({readyOpsOpen: false, preFightModal: {...payload, open: true,},}),
  closePreFightLoadout: () => set({ preFightModal: null }),
  tacticalArenaModal: null,
  openTacticalArena: (payload) => set({readyOpsOpen: false, preFightModal: null, tacticalArenaModal: {...payload, open: true,},}),
  closeTacticalArena: () => set({ tacticalArenaModal: null }),
  carChaseModal: null,
  openCarChaseModal: (payload) => set({ readyOpsOpen: false, carChaseModal: { ...(payload || {}), open: true } }),
  closeCarChaseModal: () => set({ carChaseModal: null }),
  pendingHeistDraft: null,
  setPendingHeistDraft: (pendingHeistDraft) => set({ pendingHeistDraft }),
  clearPendingHeistDraft: () => set({ pendingHeistDraft: null }),
  combatOverrides: { ...DEFAULT_COMBAT_OVERRIDES },
  triggerTacticalStim: () => {
    const nowMs = Date.now();
    const cur = get().combatOverrides;
    if (cur.stimCooldownMs > nowMs) return;
    playClick("confirm");
    set({combatOverrides: {...cur, stimCooldownMs: nowMs + 8000, stimActiveUntilMs: nowMs + 5500, lastOverrideMsg: "TACTICAL STIM DEPLOYED: +25% Evasion & Stress Purged!",},});
  },
  toggleFocusTarget: (targetId = "area_don_primary") => {
    const cur = get().combatOverrides;
    const nextId = cur.focusTargetId ? null : targetId;
    playClick("confirm");
    set({combatOverrides: {...cur, focusTargetId: nextId, lastOverrideMsg: nextId ? "FOCUS FIRE LOCKED: All crew targeting Area Don (+30% Burst Damage)" : "Focus Target released — standard squad fire",},});
  },
  triggerEmergencyRetreat: () => {
    const cur = get().combatOverrides;
    if (!cur.retreatAvailable) return;
    playClick("confirm");
    set({combatOverrides: {...cur, retreatAvailable: false, retreated: true, lastOverrideMsg: "GETAWAY DRIVER CALLED: Extracting squad — Zero Lockup/Clinic penalties!",},});
    get().act("emergency_retreat_battle", {}, { silent: true });
    toast.info("Getaway Driver extracted your squad! Raid loot forfeited; zero Lockup/Clinic penalties.");
  },
  resetCombatOverrides: () => set({ combatOverrides: { ...DEFAULT_COMBAT_OVERRIDES } }),
  tab: 'empire',
  moreTab: null,
  navHistory: [],
  empireExitPromptOpen: false,
  quickJumpOpen: false,
  setQuickJumpOpen: (open: boolean) => set({ quickJumpOpen: open }),
  lockerTarget: null,
  setTab: (tab: string, opts?: { skipPrompt?: boolean }) => {
    const st = get();
    if (isNavBlockedByFog(st, tab)) return;
    if (isNavBlockedByStory(st, tab)) return;
    if (tab === 'empire' && st.tab !== 'empire' && !opts?.skipPrompt) {set({ empireExitPromptOpen: true, quickJumpOpen: false }); return;}
    const isSame = st.tab === tab && st.moreTab === null;
    set({tab, moreTab: null, navHistory: nextNavHistory(st, isSame, tab === 'empire'), quickJumpOpen: false, empireExitPromptOpen: false,});
  },
  goBack: () => {
    const st = get();
    if (st.navHistory.length > 0) {
      const prev = st.navHistory[st.navHistory.length - 1];
      set({tab: prev.tab, moreTab: prev.moreTab, navHistory: st.navHistory.slice(0, -1), quickJumpOpen: false, empireExitPromptOpen: false,});
      return;
    }
    if (st.tab === 'more' && st.moreTab) {set({ tab: 'more', moreTab: null, quickJumpOpen: false, empireExitPromptOpen: false }); return;}
    set({ tab: 'empire', moreTab: null, navHistory: [], quickJumpOpen: false, empireExitPromptOpen: false });
  },
  confirmGoOutToEmpire: () => {set({ tab: 'empire', moreTab: null, navHistory: [], quickJumpOpen: false, empireExitPromptOpen: false });},
  cancelGoOutToEmpire: () => set({ empireExitPromptOpen: false }),
  openMore: (tab: string) => {
    const st = get();
    if (isNavBlockedByFog(st, tab)) return;
    if (isNavBlockedByStory(st, tab)) return;
    set({tab: 'more', moreTab: tab, navHistory: nextNavHistory(st, st.tab === 'more' && st.moreTab === tab), quickJumpOpen: false, empireExitPromptOpen: false,});
  },
  closeMore: () => set({ tab: 'more', moreTab: null }),
  setLockerTarget: (target: string) => set({ lockerTarget: target }),
  openLocker: (target?: string) => {
    const st = get();
    if (isNavBlockedByStory(st, 'locker')) return;
    set({tab: 'more', moreTab: 'locker', navHistory: nextNavHistory(st, st.tab === 'more' && st.moreTab === 'locker'), lockerTarget: target || 'boss', quickJumpOpen: false,});
  },
  load: async () => {
    try {
      const rawPrimary = storage.get(SAVE_KEY);
      const rawBackup = storage.get(SAVE_BACKUP_KEY);
      let p: any = null;
      if (rawPrimary) {try {p = JSON.parse(rawPrimary);} catch {p = null;}}
      if (!p && rawBackup) {try {p = JSON.parse(rawBackup); if (p) storage.set(SAVE_KEY, JSON.stringify(p));} catch {p = null;}}
      if (p && typeof p === "object") {
        const now = gameClock();
        try { migratePlayer(p, now); } catch (e) { console.warn("Save migration on load failed:", e); }
        p = migrateV2toV3(p) || p;
        p.worldSim = ensureWorldSimState(p.worldSim, p, now);
        try { tickPlayer(p, now); } catch (e) { console.warn("Offline tick on load failed:", e); }
        const d = calcDerived(p, now);
        const story = generateProceduralStory(p.name);
        const hydratedBuffs = normalizeActiveBuffs((p as { activeBuffs?: unknown }).activeBuffs);
        (p as { activeBuffs?: ActiveBuff[] }).activeBuffs = hydratedBuffs;
        if (p.worldSim?.era?.eraId) {useWorldStore.getState().setActiveEraId(p.worldSim.era.eraId);}
        set({
          player: p,
          activeBuffs: hydratedBuffs,
          derived: d,
          worldSim: { ...p.worldSim },
          loaded: true,
          news: [story, `${p.name} returned to Accra underworld operations. All assets synced.`, "Accra police tighten patrols across Osu and Cantonments.",],
        });
        get().hydrateStoryForPlayer(p.user_id);
        ensureWorldSimLoopStarted();
        return;
      }
    } catch (e) {console.warn("Failed to load save:", e);}
    set({ loaded: true });
  },
  save: async () => {const p = get().player; if (p) {flushPendingLocalSave(p, get().authUser);}},
  saveCloudNow: async () => {
    const p = get().player;
    const user = get().authUser;
    if (!p) return false;
    flushPendingLocalSave(p, null);
    if (!user) return false;
    const ok = await savePlayerToCloud(user, p, { force: true }).catch(() => false);
    if (ok) {set({ lastCloudSyncAt: Date.now() }); clearProfileCache();}
    return ok;
  },
  act: (action: string, payload?: any, opts?: any) => {
    const p = get().player;
    if (!p) return { ok: false, error: "No player" };
    const isTester = isTesterUser(get().authUser);
    if (action === "test_tool" || action.startsWith("dev_")) {
      if (!isTester) {
        const err = "Access denied: Test tools & cheats are restricted to authorized Tester accounts.";
        if (!opts?.silent) toast.error(err);
        return { ok: false, error: err };
      }
    }
    const safePayload = !isTester && payload && typeof payload === "object" ? { ...payload, force_outcome: undefined, vip: undefined, tester_free: undefined } : payload;
    if (action === "land_buy" || action === "plot_unlock") {
      const targetPlotIdx = typeof safePayload?.plot === "number" ? safePayload.plot : (p.player_plots || []).find((pl: any) => !pl.isUnlocked)?.plotID ?? -1;
      if (targetPlotIdx >= 1) {
        const storyGate = getTurfPlotStoryGate(targetPlotIdx, get().storyProgress);
        if (!storyGate.allowed) {if (!opts?.silent) toast.error(storyGate.reason); return { ok: false, error: storyGate.reason };}
      }
    }
    const now = gameClock();
    const actStartMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    const cloned = cloneFast(p);
    if (!isTester) {delete (cloned as any).test_force_fight;}
    const safePayloadSnapshot = safePayload && typeof safePayload === "object" ? cloneFast(safePayload) : safePayload;
    const execPayload = opts?.arenaOutcome && (action === "hit_rival" || action === "confront_raid")
      ? {
          ...(safePayload && typeof safePayload === "object" ? safePayload : {}),
          _arenaManaged: true,
          _arenaWon: Boolean(opts.arenaOutcome.won),
          _arenaDraw: Boolean(opts.arenaOutcome.isDraw),
          ...(Number(opts.arenaOutcome.enemyPower) > 0 ? { _arenaEnemyPower: Math.round(Number(opts.arenaOutcome.enemyPower)) } : {}),
        }
      : safePayload;
    let res: any;
    try {res = executeAction(cloned, action, execPayload, now);} catch (e: any) {res = { ok: false, error: e?.message || "Action failed" };}
    if (res.ok && !opts?.confirmed && !opts?.silent) {
      const confirmInfo = buildConfirmPrompt(p, cloned, action, safePayloadSnapshot, res);
      if (confirmInfo) {set({pendingConfirm: {...confirmInfo, action, payload: safePayloadSnapshot, opts,},}); return { ok: false, pendingConfirm: true };}
    }
    if (res.ok && opts?.arenaOutcome && _archMod && _loadoutMod && (action === "hit_rival" || action === "confront_raid" || action === "claim_elite_bounty" || action === "defend_turf_threat" || action === "resolve_heist_ambush")) {
      const { applyCrewPermadeath, parseRivalTierBucketFromGeneralId, promoteArchrivalSuccessor, recordRivalTierDefeat, RIVAL_GENERAL_MAX_MAX, RIVAL_GENERAL_MIN_POWER, rollEnemyLossPowerSurge } = _archMod;
      const { buildEnemyLoadout, CORPSE_LOOT_CHANCE, getEnemyHpKey, pickCorpseLootItem, resetSurvivingEnemyHp, setEnemyDead } = _loadoutMod;
      const outcome = opts.arenaOutcome as ArenaOutcomePayload;
      const engagedFighterId = (outcome.fighterId && outcome.fighterId !== "boss" ? outcome.fighterId : null) || (safePayload?.fighterId && safePayload.fighterId !== "boss" ? safePayload.fighterId : null);
      const isLethalPlayer = Boolean(outcome.playerDied) || (outcome.playerHp !== undefined && outcome.playerHp !== null && Number.isFinite(Number(outcome.playerHp)) && Number(outcome.playerHp) <= 0);
      const isLethalCpu = Boolean(outcome.cpuKilled) || (outcome.cpuHp !== undefined && outcome.cpuHp !== null && Number.isFinite(Number(outcome.cpuHp)) && Number(outcome.cpuHp) <= 0);
      const resolvedRivalId =
        outcome.rivalId || safePayload?.rival || safePayload?.rid || (cloned.last_raid_alert?.rivalId as string | undefined) ||
        RIVALS.find((r) => r.name === cloned.last_raid_alert?.attackerName || r.name === cloned.last_raid_alert?.rival)?.id;
      const resolvedBossId = outcome.bountyBossId || safePayload?.bossId;
      const resolvedGeneralId = outcome.enemyGeneralId || safePayload?.generalId;
      const resolvedEnemyLabel =
        outcome.enemyName || safePayload?.generalName || safePayload?.bossName || RIVALS.find((r) => r.id === resolvedRivalId)?.name || cloned.last_raid_alert?.attackerName || cloned.last_raid_alert?.rival || "Archrival";
      const isMutualKo = Boolean(outcome.isDraw && isLethalPlayer && isLethalCpu);
      const isDrawStandoff = Boolean(outcome.isDraw);
      const enemyHpKey = getEnemyHpKey({
        actionType: action,
        rivalId: resolvedRivalId,
        bossId: resolvedBossId,
        generalId: resolvedGeneralId,
        enemyName: resolvedEnemyLabel,
      });
      const ensurePlayerPermadeath = (reason: string, killedByLabel: string, fallbackRivalId?: string) => {
        if (!isLethalPlayer) return null;
        if (res.result?.permadeath || res.result?.fallenCrew) {
          const existing = res.result.permadeath || res.result.fallenCrew;
          res.result = {...(res.result || {}), playerDied: true, permadeath: existing, fallenCrew: existing,};
          return existing;
        }
        if (!engagedFighterId) return null;
        const fallen = applyCrewPermadeath(
          cloned,
          engagedFighterId,
          killedByLabel || resolvedEnemyLabel,
          now,
          unassignEverywhere,
          {rivalId: resolvedRivalId || fallbackRivalId, bossId: resolvedBossId, generalId: resolvedGeneralId, reason,}
        );
        if (fallen) {res.result = {...(res.result || {}), playerDied: true, permadeath: fallen, fallenCrew: fallen,};}
        return fallen;
      };
      const maybePromoteSuccessorOnCpuKill = (fallbackRivalId?: string) => {
        if (!isLethalCpu) return;
        if (res.result?.successor) return;
        const rivalId = resolvedRivalId || fallbackRivalId;
        const promo = promoteArchrivalSuccessor(
          cloned,
          {
            kind: action,
            rivalId,
            bossId: resolvedBossId,
            generalId: resolvedGeneralId,
            enemyName: resolvedEnemyLabel,
            enemyRank: outcome.enemyGeneralRank,
            enemyPower: outcome.enemyPower || Number(res.result?.rivalPower || 0) || undefined,
            syndicateName: outcome.syndicateName,
            accentColor: outcome.accentColor,
            suppressAvengeBounty: isDrawStandoff,
          },
          now
        );
        if (promo) {
          if (!res.result) res.result = {};
          res.result.successor = promo;
          if (!isDrawStandoff && promo.avengeBounty && promo.avengeBounty > 0) {
            addCash(cloned, "dirty", BigInt(promo.avengeBounty));
            addStoryDirtyEarned(cloned, promo.avengeBounty);
            recordCash(cloned, now, promo.avengeBounty, "dirty", "Archrival Blood Debt", `Avenged ${(promo.avengedCrewNames || []).join(", ")}`);
            res.result.avengeBounty = promo.avengeBounty;
            res.result.avengedCrewNames = promo.avengedCrewNames;
            res.result.loot = Number(res.result.loot || 0) + promo.avengeBounty;
          } else if (isDrawStandoff) {
            promo.avengeBounty = 0;
            promo.avengedCrewNames = [];
            res.result.avengeBounty = 0;
          }
        }
      };
      const maybeClaimCorpseLootOnCpuKill = () => {
        if (!outcome.won || !isLethalCpu) return;
        if (res.result?.corpseLoot) return;
        const sourceLoadout =
          outcome.enemyGear && Object.keys(outcome.enemyGear).length > 0
            ? outcome.enemyGear
            : buildEnemyLoadout({
                id: `${resolvedRivalId || resolvedBossId || resolvedGeneralId || resolvedEnemyLabel}`,
                power: Number(outcome.enemyPower || res.result?.rivalPower || 18),
                role: outcome.enemyGeneralRank,
              });
        const ownedIds = new Set<string>((cloned.gear || []).map((g: any) => String(g?.id || "")).filter(Boolean));
        const lootItem = pickCorpseLootItem(sourceLoadout, Math.random(), Math.random(), { ownedIds });
        if (!lootItem) return;
        const isNewGear = !ownedIds.has(lootItem.id);
        const granted = grantGear(cloned, lootItem.id, "corpse_loot");
        const corpseLoot = {
          uid: granted.uid,
          id: lootItem.id,
          name: lootItem.name,
          slot: lootItem.slot,
          rarity: lootItem.rarity,
          power: lootItem.power || 0,
          stat: lootItem.stat || null,
          mod: lootItem.mod || 0,
          tier: lootItem.tier || 1,
          color: lootItem.color || "#F5A623",
          chancePct: Math.round(CORPSE_LOOT_CHANCE * 100),
          fromEnemy: resolvedEnemyLabel,
          isNewGear,
        };
        res.result = { ...(res.result || {}), corpseLoot };
        cloned.log.unshift({
          t: now,
          msg: `Corpse Looted: Claimed ${lootItem.name} (${lootItem.slot.toUpperCase()}${isNewGear ? " · NEW" : " · Duplicate"}) off ${resolvedEnemyLabel}'s body!`,
          kind: "good",
        });
      };
      const maybeRollEnemyPowerSurgeOnLoss = (fallbackRivalId?: string) => {
        if (outcome.won || outcome.isDraw || isLethalCpu) return;
        if (res.result?.enemyPowerSurge) return;
        const surge = rollEnemyLossPowerSurge(
          cloned,
          {
            kind: action,
            rivalId: resolvedRivalId || fallbackRivalId,
            bossId: resolvedBossId,
            generalId: resolvedGeneralId,
            enemyName: resolvedEnemyLabel,
            enemyPower: outcome.enemyPower || Number(res.result?.rivalPower || 0) || undefined,
            syndicateName: outcome.syndicateName,
          },
          now
        );
        if (surge) {res.result = { ...(res.result || {}), enemyPowerSurge: surge };}
      };
      if (!isLethalPlayer && engagedFighterId && outcome.playerHp !== undefined && outcome.playerHp !== null) {applyCrewPostFightHp(cloned, engagedFighterId, outcome.playerHp);}
      if (isLethalCpu) {
        setEnemyDead(cloned, enemyHpKey);
      } else {
        resetSurvivingEnemyHp(cloned, enemyHpKey);
      }
      if (isMutualKo && res.result) {
        res.result.mutualKo = true;
      }
      if (action === "defend_turf_threat" || action === "resolve_heist_ambush") {
        if (isLethalPlayer) {ensurePlayerPermadeath(action === "defend_turf_threat" ? `Turf Defense vs ${resolvedEnemyLabel}` : "Heist Ambush", resolvedEnemyLabel);}
        maybePromoteSuccessorOnCpuKill();
        maybeClaimCorpseLootOnCpuKill();
        maybeRollEnemyPowerSurgeOnLoss();
      } else {
        if (cloned.last_battle) cloned.last_battle.seen = true;
        if (cloned.last_raid_alert) cloned.last_raid_alert.seen = true;
        const preInjuryMap = new Map<string, { injury: any; injured_until: number; combat_recovery: any }>();
        (p.crew || []).forEach((prevC: CrewMember) => {
          if (prevC?.id) {preInjuryMap.set(prevC.id, {injury: prevC.injury ?? null, injured_until: Number(prevC.injured_until || 0), combat_recovery: (prevC as any).combat_recovery ?? null,});}
        });
        const clearEncounterInjuries = () => {
          (cloned.crew || []).forEach((c: CrewMember) => {
            const prev = c?.id ? preInjuryMap.get(c.id) : null;
            if (!prev || (!prev.injury && prev.injured_until <= now)) {
              c.injury = null;
              c.injured_until = 0;
              (c as any).combat_recovery = {status: "READY", releaseTimestamp: null, bailOrClinicCostCleanCedi: 0,};
            } else {
              c.injury = prev.injury;
              c.injured_until = prev.injured_until;
              if (prev.combat_recovery) (c as any).combat_recovery = prev.combat_recovery;
            }
          });
          cloned._inj = [];
          if (res.result) res.result.injuries = [];
          if (cloned.last_battle) cloned.last_battle.injuries = [];
          if (res.result?.battle) res.result.battle.injuries = [];
        };
        const applyFighterLossOutcome = (_sevVal: number, reason: string, killedByLabel: string, fallbackRivalId?: string) => {
          clearEncounterInjuries();
          if (isLethalPlayer) {ensurePlayerPermadeath(reason, killedByLabel, fallbackRivalId); return;}
          const target = engagedFighterId ? (cloned.crew || []).find((c: CrewMember) => c.id === engagedFighterId) : null;
          if (target) {
            applyCrewPostFightHp(cloned, target.id, outcome.playerHp);
            cloned.log.unshift({t: now, msg: `${target.name} survived ${reason} at ${Math.round(target.hp ?? 0)}/${target.max_hp || 330} HP — assign to Clinic or use a Jollof Tonic to recover.`, kind: "bad",});
          }
        };
        if (action === "claim_elite_bounty") {
          if (isLethalPlayer) {
            clearEncounterInjuries();
            ensurePlayerPermadeath(`Elite Archrival Contract (${resolvedEnemyLabel})`, resolvedEnemyLabel);
            if (res.result) res.result.arrested = [];
          } else if (outcome.won || outcome.isDraw) {clearEncounterInjuries();} else {
            if (engagedFighterId) {applyCrewPostFightHp(cloned, engagedFighterId, outcome.playerHp);}
            if (cloned.last_battle) cloned.last_battle.injuries = cloned._inj || [];
            if (res.result?.battle) res.result.battle.injuries = cloned._inj || [];
          }
          maybePromoteSuccessorOnCpuKill();
          maybeClaimCorpseLootOnCpuKill();
          maybeRollEnemyPowerSurgeOnLoss();
        } else if (action === "hit_rival") {
          const rid = safePayload?.rival || safePayload?.rid || outcome.rivalId;
          const rivalObj = RIVALS.find((r) => r.id === rid);
          const enemyLabel = outcome.enemyName || safePayload?.generalName || rivalObj?.name || rid || "Rival";
          const engWon = Boolean(res.result?.won);
          if (outcome.won) {
            clearEncounterInjuries();
            if (rid) {
              const targetGenId = outcome.enemyGeneralId || safePayload?.generalId;
              const targetBucket = safePayload?.isBossTarget
                ? "boss"
                : targetGenId
                ? parseRivalTierBucketFromGeneralId(String(targetGenId))
                : (safePayload?.tierBucket === "mid" || safePayload?.tierBucket === "high" ? safePayload.tierBucket : "low");
              const bossUnlockProgress = recordRivalTierDefeat(cloned, rid, targetBucket);
              res.result = { ...(res.result || {}), tierBucket: targetBucket, bossUnlockProgress };
            }
            if (!engWon) {
              const rPow = Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, Number(outcome.enemyPower || res.result?.rivalPower || RIVAL_GENERAL_MIN_POWER)));
              const isBow = Boolean(RIVALS[Math.floor(now / (7 * 86400)) % RIVALS.length]?.id === rid);
              const loot = Math.floor((rPow * 18 + (cloned.level || 1) * 100) * (isBow ? 2 : 1));
              addCash(cloned, "dirty", BigInt(loot));
              addStoryDirtyEarned(cloned, loot);
              recordCash(cloned, now, loot, "dirty", "Fights & rivals", "Tactical PvE Arena rival victory");
              cloned.lifetime = (BigInt(cloned.lifetime || "0") + BigInt(loot)).toString();
              cloned.xp = Number(cloned.xp || 0) + (isBow ? 45 : 20);
              if (cloned.bests) cloned.bests.hits_won = Number(cloned.bests.hits_won || 0) + 1;
              if (cloned.season) cloned.season.points = Number(cloned.season.points || 0) + (isBow ? 50 : 25);
              if (cloned.last_battle) {
                cloned.last_battle.won = true;
                cloned.last_battle.loot = loot;
                cloned.last_battle.lost = 0;
              }
              res.result = { ...(res.result || {}), won: true, isDraw: false, loot, lost: 0, bossOfWeek: isBow };
            } else {res.result = { ...(res.result || {}), won: true, isDraw: false };}
            if (isLethalPlayer) {ensurePlayerPermadeath(`Tactical Arena clash vs ${enemyLabel}`, enemyLabel, rid);}
            maybePromoteSuccessorOnCpuKill(rid);
            maybeClaimCorpseLootOnCpuKill();
          } else if (outcome.isDraw) {
            const engLoot = BigInt(res.result?.loot || 0);
            if (engWon && engLoot > 0n) {addCash(cloned, "dirty", -engLoot);}
            if (cloned.last_battle) {
              cloned.last_battle.won = false;
              cloned.last_battle.loot = 0;
              cloned.last_battle.lost = 0;
            }
            res.result = { ...(res.result || {}), won: false, isDraw: true, loot: 0, cleanLoot: 0, lost: 0, avengeBounty: 0, drop: undefined, corpseLoot: undefined };
            if (isLethalPlayer) {applyFighterLossOutcome(3, `Tactical Arena clash vs ${enemyLabel}`, enemyLabel, rid);} else {clearEncounterInjuries();}
            maybePromoteSuccessorOnCpuKill(rid);
          } else {
            const engLoot = BigInt(res.result?.loot || 0);
            if (engWon && engLoot > 0n) {addCash(cloned, "dirty", -engLoot);}
            if (cloned.last_battle) {cloned.last_battle.won = false; cloned.last_battle.loot = 0;}
            res.result = { ...(res.result || {}), won: false, isDraw: false, loot: 0 };
            const sev = Math.max(1, Math.min(3, Number(outcome.injurySeverity?.sev || (isLethalPlayer ? 3 : 2))));
            applyFighterLossOutcome(sev, `Tactical Arena clash vs ${enemyLabel}`, enemyLabel, rid);
            maybePromoteSuccessorOnCpuKill(rid);
            maybeRollEnemyPowerSurgeOnLoss(rid);
          }
        } else if (action === "confront_raid") {
          const engBattle = cloned.last_battle;
          const engWon = Boolean(engBattle?.won);
          const raidEnemyLabel = outcome.enemyName || cloned.last_raid_alert?.attackerName || cloned.last_raid_alert?.rival || engBattle?.them?.name || "Rival Raider";
          if (outcome.won) {
            clearEncounterInjuries();
            if (!engWon) {
              const lostAmt = BigInt(engBattle?.lost || 0);
              if (lostAmt > 0n) {addCash(cloned, "dirty", lostAmt);}
              const atkPow = Math.max(50, Number(cloned.last_raid_alert?.attackPower || engBattle?.them?.power || 80));
              const defLoot = Math.floor(atkPow * 25 + (cloned.level || 1) * 60);
              addCash(cloned, "dirty", BigInt(defLoot));
              addStoryDirtyEarned(cloned, defLoot);
              recordCash(cloned, now, defLoot, "dirty", "Raids", "Tactical PvE Arena raid defense victory");
              if (engBattle) {
                engBattle.won = true;
                engBattle.loot = defLoot;
                engBattle.lost = 0;
              }
              if (cloned.last_raid_alert) {
                cloned.last_raid_alert.won = true;
                cloned.last_raid_alert.loot = 0;
                cloned.last_raid_alert.wonLoot = defLoot;
              }
              res.result = { ...(res.result || {}), won: true, isDraw: false, loot: defLoot, lost: 0, battle: engBattle };
            } else {res.result = { ...(res.result || {}), won: true, isDraw: false, loot: Number(engBattle?.loot || 0), lost: 0, battle: engBattle };}
            if (isLethalPlayer) {ensurePlayerPermadeath("Compound Raid Defense", raidEnemyLabel);}
            maybePromoteSuccessorOnCpuKill();
            maybeClaimCorpseLootOnCpuKill();
          } else if (outcome.isDraw) {
            const engLoot = BigInt(engBattle?.loot || 0);
            const engLost = BigInt(engBattle?.lost || 0);
            if (engWon && engLoot > 0n) addCash(cloned, "dirty", -engLoot);
            if (!engWon && engLost > 0n) addCash(cloned, "dirty", engLost);
            if (engBattle) {
              engBattle.won = false;
              engBattle.loot = 0;
              engBattle.lost = 0;
            }
            res.result = { ...(res.result || {}), won: false, isDraw: true, loot: 0, cleanLoot: 0, lost: 0, avengeBounty: 0, drop: undefined, corpseLoot: undefined, battle: engBattle };
            if (isLethalPlayer) {applyFighterLossOutcome(3, "Compound Raid Defense", raidEnemyLabel);} else {clearEncounterInjuries();}
            maybePromoteSuccessorOnCpuKill();
          } else {
            if (engWon) {
              const engLoot = BigInt(engBattle?.loot || 0);
              if (engLoot > 0n) addCash(cloned, "dirty", -engLoot);
              const dirtyBal = BigInt(cloned.dirty || "0");
              const breachLost = dirtyBal > 0n ? (dirtyBal * 15n) / 100n : 0n;
              if (breachLost > 0n) {addCash(cloned, "dirty", -breachLost); recordCash(cloned, now, -Number(breachLost), "dirty", "Raids", "Tactical PvE Arena breach loss");}
              if (engBattle) {
                engBattle.won = false;
                engBattle.loot = 0;
                engBattle.lost = Number(breachLost);
              }
              res.result = { ...(res.result || {}), won: false, isDraw: false, loot: 0, lost: Number(breachLost), battle: engBattle };
              const sev = Math.max(1, Math.min(3, Number(outcome.injurySeverity?.sev || (isLethalPlayer ? 3 : 2))));
              applyFighterLossOutcome(sev, "Compound Raid Defense", raidEnemyLabel);
            } else {
              res.result = { ...(res.result || {}), won: false, isDraw: false, loot: 0, lost: Number(engBattle?.lost || 0), battle: engBattle };
              const sev = Math.max(1, Math.min(3, Number(outcome.injurySeverity?.sev || (isLethalPlayer ? 3 : 2))));
              applyFighterLossOutcome(sev, "Compound Raid Defense", raidEnemyLabel);
            }
            maybePromoteSuccessorOnCpuKill();
            maybeRollEnemyPowerSurgeOnLoss();
          }
        }
      }
      if (!isLethalPlayer && engagedFighterId && !outcome.isDojo) {
        const xpRes = awardCrewCombatXp(cloned, engagedFighterId, {
          won: outcome.won,
          isDraw: outcome.isDraw,
          enemyPower: outcome.enemyPower || Number(res.result?.rivalPower || 0),
          roundsPlayed: outcome.roundsPlayed,
          isDojo: false,
        });
        if (xpRes && xpRes.xpGained > 0) {
          res.result = { ...(res.result || {}), crewCombatXp: xpRes };
          if (xpRes.leveledUp) {
            cloned.log.unshift({
              t: now,
              msg: `Combat Veteran: ${xpRes.crewName} gained +${xpRes.xpGained} XP and reached Level ${xpRes.newLvl}!`,
              kind: "good",
            });
          }
        }
      }
    }
    if (res.ok) {
      if (action !== "tick") {cloned.last_seen = now;}
      const d = calcDerived(cloned, now);
      const prevEvId = get().derived?.global_city_event?.id || null;
      const nextEv = d?.global_city_event || null;
      const nextEvId = nextEv?.id || null;
      let updatedNews = get().news || [];
      if (nextEvId && nextEvId !== prevEvId) {
        updatedNews = [`CITY EVENT: ${nextEv.name} — ${nextEv.desc}`, ...updatedNews].slice(0, 20);
        if (!opts?.silent || action === "tick" || action === "test_tool") {
          const msg = `${nextEv.name}: ${nextEv.desc}`;
          if (nextEv.tone === "good") toast.success(msg, { id: `gce-${nextEv.id}` }); else if (nextEv.tone === "danger") toast.error(msg, { id: `gce-${nextEv.id}` }); else toast(msg, { id: `gce-${nextEv.id}` });
          sendNotification(`City Event: ${nextEv.name}`, {body: nextEv.desc, tag: `gce_${nextEv.id}`, data: { url: "/?tab=empire" },}, "city_events");
        }
        if (nextEv.audio === "siren") triggerDistantSiren(); else if (nextEv.audio === "harbour") triggerHarbourHorn(); else triggerDistantHorn();
      } else if (!nextEvId && prevEvId) {updatedNews = ["Normal street rhythm resumes across Accra districts.", ...updatedNews].slice(0, 20);}
      if (Number(cloned.level || 1) > Number(p.level || 1) && action !== "tick" && !action.startsWith("test_")) {
        sendNotification("LEVEL UP", {body: `Level Up! Boss is now Level ${cloned.level}. Street respect increased! +1 Attribute Point gained!`, tag: `level_up_${cloned.level}`, data: { url: "/?tab=skills" },});
      }
      if (action !== "tick" && !action.startsWith("test_")) {
        (cloned as any).story_action_tick = Number((cloned as any).story_action_tick || 0) + 1;
        const actionName = action.replace(/_/g, " ");
        const actionNews = `${p.name} executed "${actionName}" across Accra!`;
        const archStory = generateProceduralStory(p.name);
        updatedNews = [actionNews, archStory, ...updatedNews].slice(0, 20);
      }
      const syncedBuffs = normalizeActiveBuffs((cloned as { activeBuffs?: unknown }).activeBuffs ?? get().activeBuffs);
      (cloned as { activeBuffs?: ActiveBuff[] }).activeBuffs = syncedBuffs;
      set({
        player: cloned,
        activeBuffs: syncedBuffs,
        derived: d,
        worldSim: cloned.worldSim ? { ...cloned.worldSim } : get().worldSim,
        news: updatedNews,
        ...(cloned.last_raid_alert && !cloned.last_raid_alert.seen && !get().raidAlert ? { raidAlert: cloned.last_raid_alert } : {}),
      });
      if (!action.startsWith("test_") && (action !== "tick" || Date.now() >= Number(get().storyProgress?.objectiveCooldownUntilMs || 0))) {get().onGameStoryAction?.(action);}
      if (!opts?.silent && action !== "tick" && !action.startsWith("test_")) {
        let cashIncreased = false;
        try {cashIncreased = BigInt(cloned.dirty || "0") > BigInt(p.dirty || "0") || BigInt(cloned.clean || "0") > BigInt(p.clean || "0");} catch {}
        if (cashIncreased) {playClick("cash");} else if (CONFIRM_ACTIONS.has(action)) {playClick("confirm");}
      }
      const user = get().authUser;
      if (user && IMMEDIATE_CLOUD_ACTIONS.has(action)) {
        flushPendingLocalSave(cloned, null);
        clearProfileCache();
        savePlayerToCloud(user, cloned, { force: true }) .then((ok) => {if (ok) set({ lastCloudSyncAt: Date.now() });}) .catch(() => {});
      } else if (action === "tap" || action === "tick" || action === "map_tap_encounter") {scheduleDebouncedLocalSave(get, 1000);} else {get().save();}
    } else if (res.error) {
      if (!opts?.silent) playClick("error");
      if (opts?.onError) {try { opts.onError(res.error); } catch (e) { console.warn("onError callback failed:", e); }} else if (!opts?.silent) {toast.error(res.error);}
    }
    if (opts?.onResult && res.ok) {try { opts.onResult(res.result || res); } catch (e) { console.warn("onResult callback failed:", e); }}
    recordDebugAction({
      action,
      ok: Boolean(res?.ok),
      durationMs: (typeof performance !== "undefined" ? performance.now() : Date.now()) - actStartMs,
      error: res?.error,
      payload: safePayloadSnapshot,
    });
    return res;
  },
  tap: () => {get().act("tap", {}, {onResult: (res: any) => {if (Number(res?.heatDelta || 0) > 0) {toast.warning(`Street Hustle drew attention (+${res.heatDelta} Heat)`, { id: "hustle-tap-heat" });}},});},
  now: () => gameClock(),
  config: {
    districts: DISTRICTS,
    hustles: HUSTLES,
    fronts: FRONTS,
    rivals: RIVALS,
    black_market: BLACK_MARKET,
    gear: ALL_GEAR_ITEMS,
    cosmetics: COSMETICS,
    farm: FARM,
    strains: STRAINS,
    workshop: WORKSHOP,
    robberies: ROBBERIES,
    girlfriends: GIRLFRIENDS,
    assassin_contact: ASSASSIN_CONTACT,
    pass: { tiers: PASS_TIERS, xp_per_tier: PASS_XP_PER_TIER },
    sell_rate: SELL_RATE,
    weapon_slots: ["primary", "secondary", "melee"],
    weapon_max_lvl: WEAPON_MAX_LVL,
    daily_heist_base_limit: DAILY_HEIST_BASE_LIMIT,
    heists: HEISTS,
    roles: ROLES,
    approaches: HEIST_APPROACHES,
    prep: HEIST_PREP,
    avatar_options: AVATAR_OPTIONS,
    crew_traits: CREW_TRAITS,
  },
  news: ["Accra underworld reports massive movement across Dockside and Osu.", "Police tighten patrols around Circle and Cantonments.",],
  derived: {},
  ad: null,
  showAd: (kind: string = "double") => set({ ad: kind }),
  closeAd: () => set({ ad: null }),
  seenViews: {},
  seenTabCounts: {},
  markViewSeen: (view: string) => set((state) => ({ seenViews: { ...state.seenViews, [view]: true } })),
  markTabSeen: (tab: string, count: number) => set((state) => ({ seenTabCounts: { ...state.seenTabCounts, [tab]: count } })),
  createOfflineBoss: (name: string, district: string, preset: string, avatar?: Record<string, any>) => {
    const now = gameClock();
    const user = get().authUser;
    const isTester = isTesterUser(user);
    const allowedPreset = isTester ? (preset || "newbie") : "newbie";
    const userId = user?.uid || "boss_local";
    cancelPendingLocalSave();
    clearAllRunLocalStorage(userId);
    const p: any = migrateV2toV3(createPlayer(userId, name || "Kofi Bullet", district || "dockside", allowedPreset as any));
    if (avatar && typeof avatar === "object") {p.avatar = { ...p.avatar, ...avatar };}
    p.last_seen = now;
    const d = calcDerived(p, now);
    const story = generateProceduralStory(p.name);
    (p as { activeBuffs?: ActiveBuff[] }).activeBuffs = [];
    set({
      player: p,
      activeBuffs: [],
      derived: d,
      noPlayer: false,
      skipAutoStart: false,
      cityDay: 0,
      worldSim: p.worldSim ? { ...p.worldSim } : null,
      tab: 'empire',
      moreTab: null,
      navHistory: [],
      quickJumpOpen: false,
      welcome: null,
      raidAlert: null,
      seenViews: {},
      seenTabCounts: {},
      news: [story, `New boss ${p.name} established turf in ${district.toUpperCase()}!`, "Rival syndicates are watching closely.",],
    });
    get().resetStoryCampaign({ openModal: false });
    ensureWorldSimLoopStarted();
    writeLocalSave(p);
    if (user) {savePlayerToCloud(user, p, { force: true }) .then((ok) => {clearProfileCache(); if (ok) set({ lastCloudSyncAt: Date.now() });}) .catch(() => {});}
  },
  ensureAutoStarted: () => {
    const st = get();
    if (st.cloudSyncing || !st.loaded || !st.authChecked || !st.authUser || st.player || st.skipAutoStart) return;
    const bossName = resolveDefaultBossName(st.authUser);
    st.createOfflineBoss(bossName, "dockside", "newbie");
  },
  logout: () => {
    cancelPendingLocalSave();
    storage.remove(SAVE_KEY);
    storage.remove(SAVE_BACKUP_KEY);
    set({ player: null, activeBuffs: [], derived: {}, lastCloudSyncAt: null, skipAutoStart: false, tab: 'hustle_plots', moreTab: null, navHistory: [] });
  },
  restart: () => {
    const uid = get().player?.user_id || get().storyProgress?.userId || "boss_local";
    cancelPendingLocalSave();
    clearAllRunLocalStorage(uid);
    get().resetStoryCampaign({ openModal: false });
    resetCloudSyncState();
    set({
      player: null,
      activeBuffs: [],
      derived: {},
      worldSim: null,
      welcome: null,
      raidAlert: null,
      noPlayer: true,
      skipAutoStart: true,
      cityDay: 0,
      lastCloudSyncAt: null,
      seenViews: {},
      seenTabCounts: {},
      quickJumpOpen: false,
      tab: 'empire',
      moreTab: null,
      navHistory: [],
    });
  },
  restartStoryFromBeginning: () => {
    const prev = get().player;
    const user = get().authUser;
    const now = gameClock();
    cancelPendingLocalSave();
    if (prev) {
      const uid = prev.user_id || "boss_local";
      clearAllRunLocalStorage(uid);
      resetCloudSyncState();
      const freshPlayer: any = migrateV2toV3(
        createPlayer(uid, prev.name || "Kofi Bullet", prev.district || "dockside", "newbie")
      );
      if (prev.avatar && typeof prev.avatar === "object") {freshPlayer.avatar = { ...freshPlayer.avatar, ...prev.avatar };}
      freshPlayer.last_seen = now;
      freshPlayer.worldSim = ensureWorldSimState(null, freshPlayer, now);
      const d = calcDerived(freshPlayer, now);
      (freshPlayer as { activeBuffs?: ActiveBuff[] }).activeBuffs = [];
      set({
        player: freshPlayer,
        activeBuffs: [],
        derived: d,
        worldSim: freshPlayer.worldSim ? { ...freshPlayer.worldSim } : null,
        cityDay: 0,
        tab: "hustle_plots",
        moreTab: null,
        navHistory: [],
        quickJumpOpen: false,
        welcome: null,
        raidAlert: null,
        seenViews: {},
        seenTabCounts: {},
      });
      get().resetStoryCampaign({ openModal: true });
      writeLocalSave(freshPlayer);
      if (user) {savePlayerToCloud(user, freshPlayer, { force: true }) .then((ok) => {clearProfileCache(); if (ok) set({ lastCloudSyncAt: Date.now() });}) .catch(() => {});}
      toast.info("Story restarted from Chapter 1: No Roof, No Parents.");
    } else {clearAllRunLocalStorage(); get().resetStoryCampaign({ openModal: true });}
  },
  resetTutorial: () => {get().restartStoryFromBeginning();},
  googleLogin: async () => {
    try {
      purgeLegacyTesterData();
      const user = await loginWithGoogle();
      await afterSignIn(user, set, get, true);
      return user;
    } catch (e: any) {toast.error(`Google Sign-In failed: ${e?.message || "Please try again"}`); throw e;}
  },
  googleLogout: async () => {
    try {
      const currentUser = get().authUser;
      const currentPlayer = get().player;
      if (currentUser && currentPlayer && !isFirestoreQuotaExceeded()) {try {writeLocalSave(currentPlayer); await savePlayerToCloud(currentUser, currentPlayer, { force: true }).catch(() => {});} catch {}}
      resetCloudSyncState();
      if (raidUnsub) {raidUnsub(); raidUnsub = null;}
      if (rentEventUnsub) {rentEventUnsub(); rentEventUnsub = null;}
      subscribedUid = null;
      await logoutGoogle();
      storage.remove(SAVE_KEY);
      storage.remove(SAVE_BACKUP_KEY);
      set({authUser: null, player: null, activeBuffs: [], derived: {}, cloudSyncing: false, lastCloudSyncAt: null, skipAutoStart: false, tab: 'empire', moreTab: null,});
      toast.info("Progress saved and logged out from account");
    } catch (e: any) {toast.error(`Logout failed: ${e?.message || "Error"}`);}
  },
  emailSignIn: async (email, password) => {
    const user = await signInWithEmail(email, password);
    await afterSignIn(user, set, get);
    return user;
  },
  emailSignUp: async (email, password, bossName) => {
    const user = await signUpWithEmail(email, password, bossName);
    await afterSignIn(user, set, get);
    toast.success("Account created. Check your inbox to verify your email.");
    return user;
  },
  guestLogin: async () => {
    const user = await signInAsGuest();
    await afterSignIn(user, set, get);
    return user;
  },
  linkGoogle: async () => {
    const user = await linkGuestToGoogle();
    set({ authUser: user });
    toast.success("Boss linked to Google. Your progress is kept.");
    const p = get().player; if (p) savePlayerToCloud(user, p, { force: true }).catch(() => {});
    return user;
  },
  linkEmail: async (email, password) => {
    const user = await linkGuestToEmail(email, password);
    set({ authUser: user });
    toast.success("Boss linked to your email. Check your inbox to verify it.");
    const p = get().player; if (p) savePlayerToCloud(user, p, { force: true }).catch(() => {});
    return user;
  },
  passwordReset: async (email) => {await sendPasswordReset(email); toast.success("Password reset email sent (if that email has an account).");},
  syncPendingRent: async () => claimAndApplyPendingRent(get().authUser),
  applyV3Mutation: (mutator, opts) => {
    const cur = get().player;
    if (!cur) return;
    const now = gameClock();
    const draft = migrateV2toV3(cloneFast(cur)) || cloneFast(cur);
    try {
      mutator(draft, now);
    } catch (e) {
      console.warn("[v3Mutation]", e);
      return;
    }
    draft.last_seen = now;
    const nextDerived = calcDerived(draft, now);
    set({ player: draft, derived: nextDerived, ...(draft.worldSim ? { worldSim: { ...draft.worldSim } } : {}) });
    if (opts?.saveImmediate) {
      flushPendingLocalSave(draft, get().authUser);
    } else {
      scheduleDebouncedLocalSave(useGame.getState, 800);
    }
  },
}));
let activeRentClaimPromise: Promise<number> | null = null;
async function claimAndApplyPendingRent(user: any): Promise<number> {
  if (!user?.uid) return 0;
  const pl = useGame.getState().player;
  if (!pl) return 0;
  if (activeRentClaimPromise) return activeRentClaimPromise;
  activeRentClaimPromise = (async () => {
    try {
      const { claimPendingRentEarnings } = await import('../lib/multiplayer');
      const { amount, notice } = await claimPendingRentEarnings(user.uid);
      if (amount > 0) {
        const current = useGame.getState().player;
        if (!current) return 0;
        const patched = cloneFast(current);
        applyServerCredit(patched, "rent", amount);
        useGame.setState({ player: patched });
        const res = useGame.getState().act("claim_rent_earnings", { amount, notice }, { silent: true });
        const credited = Number(res?.result?.amount ?? amount);
        if (credited > 0) {toast.success(`Payment received! GH₵${credited.toLocaleString()} was deposited from other bosses recruiting your crew!`);}
        return credited;
      }
      return 0;
    } catch {return 0;} finally {activeRentClaimPromise = null;}
  })();
  return activeRentClaimPromise;
}
function resolveDefaultBossName(user: any): string {
  const raw = auth.currentUser?.displayName || user?.displayName || (typeof user?.email === "string" && user.email.includes("@") ? user.email.split("@")[0] : "") || "Kofi Bullet";
  return String(raw).trim().slice(0, 24) || "Kofi Bullet";
}
function readMatchingLocalSave(uid: string): any | null {
  const statePlayer = useGame.getState().player;
  if (statePlayer && typeof statePlayer === "object") {
    if (statePlayer.user_id !== uid) {
      storage.remove(SAVE_KEY);
      storage.remove(SAVE_BACKUP_KEY);
      useGame.setState({ player: null, derived: {} });
    } else {return statePlayer;}
  }
  const raw = storage.get(SAVE_KEY) || storage.get(SAVE_BACKUP_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.user_id !== uid) {
      storage.remove(SAVE_KEY);
      storage.remove(SAVE_BACKUP_KEY);
      useGame.setState({ player: null, derived: {} });
      return null;
    }
    return parsed;
  } catch {return null;}
}
let activeSyncPromise: Promise<void> | null = null;
let activeSyncUid: string | null = null;
async function syncUserSession(
  user: any,
  set: any,
  get: any,
  { showWelcomeToast = false }: { showWelcomeToast?: boolean } = {}
): Promise<void> {
  if (!user?.uid) {set({ authUser: null, authChecked: true, cloudSyncing: false }); return;}
  if (activeSyncPromise && activeSyncUid === user.uid) {await activeSyncPromise; return;}
  activeSyncUid = user.uid;
  const run = (async () => {
    set({ authUser: user, cloudSyncing: true, skipAutoStart: false });
    try {
      const localMatch = readMatchingLocalSave(user.uid);
      attachRaidSubscription(user);
      const cloudSave = await loadPlayerFromCloud(user).catch(() => null);
      const now = gameClock();
      const hydrateAndCommit = (target: any, extra: Record<string, any> = {}) => {
        target.user_id = user.uid;
        try { migratePlayer(target, now); } catch {}
        const migrated = migrateV2toV3(target) || target;
        migrated.worldSim = ensureWorldSimState(migrated.worldSim, migrated, now);
        try { tickPlayer(migrated, now); } catch {}
        const buffs = normalizeActiveBuffs((migrated as { activeBuffs?: unknown }).activeBuffs);
        (migrated as { activeBuffs?: ActiveBuff[] }).activeBuffs = buffs;
        if (migrated.worldSim?.era?.eraId) {useWorldStore.getState().setActiveEraId(migrated.worldSim.era.eraId);}
        set({player: migrated, activeBuffs: buffs, derived: calcDerived(migrated, now), worldSim: { ...migrated.worldSim }, loaded: true, ...extra,});
        get().hydrateStoryForPlayer(migrated.user_id);
        ensureWorldSimLoopStarted();
        writeLocalSave(migrated);
      };
      const pushLocalToCloud = async (target: any) => {
        if (isFirestoreQuotaExceeded()) return;
        const ok = await savePlayerToCloud(user, target, { force: true }).catch(() => false);
        if (ok) {set({ lastCloudSyncAt: Date.now() }); clearProfileCache();}
      };
      if (cloudSave) {
        const pendingRaid = (cloudSave as any)._pendingRaidAlert;
        const cloudTs = getSaveTimestampMs(cloudSave);
        const localTs = localMatch ? getSaveTimestampMs(localMatch) : -1;
        const sameOwnerLocal = Boolean(localMatch && (!localMatch.user_id || localMatch.user_id === "boss_local" || localMatch.user_id === user.uid));
        if (sameOwnerLocal && localTs > cloudTs) {
          hydrateAndCommit(localMatch);
          await pushLocalToCloud(localMatch);
          if (pendingRaid) {handleIncomingRaidAlert(user, pendingRaid, false);} else if (localMatch.last_raid_alert && !localMatch.last_raid_alert.seen) {set({ raidAlert: localMatch.last_raid_alert });}
          if (showWelcomeToast) toast.success(`Welcome back, Boss ${localMatch.name}! Progress resumed.`);
          return;
        }
        delete (cloudSave as any)._pendingRaidAlert;
        delete (cloudSave as any)._cloudSavedAt;
        hydrateAndCommit(cloudSave, {
          lastCloudSyncAt: Date.now(),
          news: [generateProceduralStory(cloudSave.name), `${cloudSave.name} resumed Accra underworld operations. Cloud turf synced.`, "Rival syndicates are scanning active districts.",],
        });
        if (showWelcomeToast) toast.success(`Welcome back, Boss ${cloudSave.name}! Cloud turf loaded.`);
        if (pendingRaid) {handleIncomingRaidAlert(user, pendingRaid, true);} else if (cloudSave.last_raid_alert && !cloudSave.last_raid_alert.seen) {set({ raidAlert: cloudSave.last_raid_alert });}
        clearProfileCache();
        return;
      }
      if (localMatch) {
        hydrateAndCommit(localMatch);
        await pushLocalToCloud(localMatch);
        if (showWelcomeToast) toast.success(`Signed in as ${user.displayName || user.email || "Boss"}! Boss synced.`);
        return;
      }
      set({ player: null, derived: {}, noPlayer: true, loaded: true });
    } finally {
      set({ authChecked: true, cloudSyncing: false });
      activeSyncPromise = null;
      activeSyncUid = null;
    }
    if (useGame.getState().player) {pingServerPresence().catch(() => {}); await claimAndApplyPendingRent(user);}
  })();
  activeSyncPromise = run;
  await run;
}
async function afterSignIn(user: any, set: any, get: any, showWelcomeToast = false) {await syncUserSession(user, set, get, { showWelcomeToast });}
let raidUnsub: (() => void) | null = null;
let rentEventUnsub: (() => void) | null = null;
let subscribedUid: string | null = null;
function handleIncomingRaidAlert(user: any, lastRaid: any, alreadyDeductedInSave: boolean) {
  if (!user || !lastRaid) return;
  const state = useGame.getState();
  if (!state.player) return;
  const res = state.act("apply_incoming_pvp_raid", {...lastRaid, alreadyDeductedInSave,}, { silent: true });
  acknowledgePlayerRaid(user.uid, lastRaid).catch(() => {});
  if (res?.ok && !res?.result?.alreadySeen) {
    const deducted = Number(res.result?.deducted ?? lastRaid.loot ?? 0);
    const vaultProt = Number(res.result?.vaultProtected ?? lastRaid.vaultProtected ?? 0);
    const attacker = lastRaid.attackerName || "A Rival Player";
    const alertData = res.result?.raidAlert || {
      id: lastRaid.id || `pvp_${Date.now()}`,
      attackerName: attacker,
      loot: deducted,
      vaultProtected: vaultProt,
      attackPower: lastRaid.attackPower,
      defensePower: lastRaid.defensePower,
      timestamp: lastRaid.timestamp || Date.now(),
      won: false,
      seen: false,
      kind: "pvp",
    };
    useGame.setState({ raidAlert: alertData });
    const alertText =
      deducted > 0
        ? `YOU WERE RAIDED BY ${attacker.toUpperCase()}! -GH₵${deducted.toLocaleString()} unprotected dirty cash was deducted from your stash (Vault protected GH₵${vaultProt.toLocaleString()}).`
        : `YOU WERE RAIDED BY ${attacker.toUpperCase()}! Your Vault protected all GH₵${vaultProt.toLocaleString()} of your dirty cash (GH₵0 deducted).`;
    toast.error(alertText, { duration: 10000 });
    sendNotification("Compound Raided!", {body: alertText, tag: `pvp_raid_${lastRaid.id || Date.now()}`, data: { url: "/?tab=more&moreTab=rivals" },}, "rival_raids");
  }
}
function attachRaidSubscription(activeUser: any) {
  if (!activeUser?.uid) return;
  if (subscribedUid === activeUser.uid && raidUnsub && rentEventUnsub) return;
  if (raidUnsub) {raidUnsub(); raidUnsub = null;}
  if (rentEventUnsub) {rentEventUnsub(); rentEventUnsub = null;}
  subscribedUid = activeUser.uid;
  raidUnsub = subscribeToUserRaidAlerts(activeUser.uid, (lastRaid) => {handleIncomingRaidAlert(activeUser, lastRaid, false);});
  rentEventUnsub = subscribeServerEvents(["market"], (ev) => {if (ev?.action === "rent" && ev?.ownerId === activeUser.uid) {claimAndApplyPendingRent(activeUser).catch(() => {});}});
}
bindBattleGate(useGame as any);
subscribeSoundPrefs((prefs) => {if (useGame.getState().isAudioEnabled !== prefs.enabled) {useGame.setState({ isAudioEnabled: prefs.enabled });}});
setServerSaveListener((fixed) => {
  try {useGame.setState({ player: fixed, derived: calcDerived(fixed, gameClock()), lastCloudSyncAt: Date.now() }); writeLocalSave(fixed);} catch (e) { console.warn("Could not apply server-checked save", e); }
});
if (typeof window !== "undefined") {
  purgeLegacyTesterData();
  try { localStorage.removeItem("ge_guest_uid"); localStorage.removeItem("ge_guest_secret"); } catch {}
  subscribeAuthState(
    async (user) => {
      try {
        if (user && !user.isAnonymous) {await syncUserSession(user, useGame.setState, useGame.getState, { showWelcomeToast: false }); ensureWorldSimLoopStarted();} else {
          if (user?.isAnonymous) {logoutGoogle().catch(() => {});}
          if (raidUnsub) { raidUnsub(); raidUnsub = null; }
          if (rentEventUnsub) { rentEventUnsub(); rentEventUnsub = null; }
          subscribedUid = null;
          clearProfileCache();
          useGame.setState({ authUser: null, authChecked: true, cloudSyncing: false });
        }
      } catch (err) {console.warn("Auth state sync failed cleanly:", err); useGame.setState({ authChecked: true, cloudSyncing: false });}
    },
    (err) => {console.warn("Auth observer error:", err); useGame.setState({ authUser: null, authChecked: true, cloudSyncing: false });}
  );
}
let worldSimStarted = false;
function ensureWorldSimLoopStarted() {
  if (worldSimStarted || typeof window === "undefined") return;
  worldSimStarted = true;
  installDebugListeners();
  worldSimController.start(() => {
    const st = useGame.getState();
    const p = st.player;
    if (!p) return;
    const now = gameClock();
    if (!p.worldSim) {p.worldSim = ensureWorldSimState(null, p, now);}
    const prevEraId = p.worldSim.era?.eraId;
    const res = stepWorldSimTick(p.worldSim, p, now, {agents: worldSimController.agents,});
    const rawDirtyDelta = Math.round(res.dirtyDelta || 0);
    const dirtyDelta = rawDirtyDelta < 0 ? rawDirtyDelta : 0;
    if (dirtyDelta < 0) {
      try {
        const cur = BigInt(p.dirty || "0");
        const next = cur + BigInt(dirtyDelta);
        const clamped = next < 0n ? 0n : next;
        const applied = Number(clamped - cur);
        if (applied < 0) {addCash(p, "dirty", BigInt(applied)); recordCash(p, now, applied, "dirty", "Underworld Sim", "Street revolt / district skim");}
      } catch {}
    }
    let arrestTriggered = false;
    if (res.heatDelta !== 0) {
      const prevHeat = Math.round(Math.max(0, Math.min(100, Number(p.heat || 0))) * 100) / 100;
      const nextHeat = Math.round(Math.max(0, Math.min(100, prevHeat + res.heatDelta)) * 100) / 100;
      p.heat = nextHeat;
      recordHeatAudit(p, now, Math.round((nextHeat - prevHeat) * 100) / 100, 'World', res.heatDelta > 0 ? 'Street Crackdown' : 'Patrol Lull', prevHeat, nextHeat, 'worldsim');
      if (nextHeat >= 100 && (!p.arrested_until || p.arrested_until <= now)) {triggerArrest(p, now); arrestTriggered = true;}
    }
    const eraChanged = Boolean(prevEraId && p.worldSim.era?.eraId && prevEraId !== p.worldSim.era.eraId);
    if (eraChanged && p.worldSim.era?.eraId) {useWorldStore.getState().setActiveEraId(p.worldSim.era.eraId);}
    if (Number(p.heat || 0) >= 70 && p.worldSim.tickCount % 12 === 0) {playDistantHeatSiren(Number(p.heat || 0));}
    const hasWorldEvents = Array.isArray(res.events) && res.events.length > 0;
    const stateMutated = dirtyDelta < 0 || res.heatDelta !== 0 || arrestTriggered || eraChanged || hasWorldEvents;
    let nextNews = st.news;
    if (hasWorldEvents) {const headlines = res.events .map((ev: any) => ev?.summary || ev?.title || ev?.message) .filter(Boolean); if (headlines.length > 0) {nextNews = [...headlines, ...(st.news || [])].slice(0, 20);}}
    if (stateMutated) {
      useGame.setState({player: { ...p }, derived: calcDerived(p, now), worldSim: { ...p.worldSim }, ...(nextNews !== st.news ? { news: nextNews } : {}),});
      scheduleDebouncedLocalSave(useGame.getState, 2000);
    } else if (st.tab === "empire" && p.worldSim.tickCount % 3 === 0) {useGame.setState({ worldSim: { ...p.worldSim } });}
    if (p.worldSim.tickCount % 60 === 0) {writeLocalSave(p);}
  });
}
export function useGamePick<K extends keyof GameState>(...keys: K[]): Pick<GameState, K> {
  return useGame(
    useShallow((state) => {
      const out = {} as Pick<GameState, K>;
      for (let i = 0; i < keys.length; i++) out[keys[i]] = state[keys[i]];
      return out;
    })
  );
}
