import { StateCreator } from "zustand";
import { toast } from "../../lib/toastGate";
import type {
  ChapterBaselineSnapshot,
  KojoChoiceImpact,
  StoryCampaignProgress,
  StoryChapterDefinition,
  StoryCharacter,
  StoryCharacterId,
  StoryChoice,
  StoryCircleBeatNumber,
  StoryDialogueLine,
  StoryGreedPillar,
  StoryObjectiveEval,
  StorySystemIconKey,
  StoryTriggerEvent,
  StoryTutorialStep,
} from "../../types/storyCampaign";
import { addCash, calcDerived, calcPower, recordCash, xpNeeded } from "../../engine/gameEngine";
import {enforceSequentialObjectives,} from "../../engine/objectiveTracker";
import { playClick } from "../../lib/sound";
import { getLifetimeWealth } from "./storyHelpers";
import {buildChapterFiveObjectives, getChapterCarChaseSpec, getChapterTutorialSteps, getConvertedAgentsByOp, getFightsWonTotal, getRaidsSurvivedTotal,} from "./storyChapterObjectives";
import {STORY_TRAGEDY_CHAPTERS, TRAGEDY_ACT_META, TRAGEDY_CHARACTERS, getTragedyActMeta,} from "./storyTragedyData";
import {EMPIRE_TURF_BY_ID, NEW_TURF_PLOT_ORDER,} from "../../components/three/ObuasiMapData";
export { TRAGEDY_ACT_META };
const STORY_STORAGE_PREFIX = "ge_obuasi_story_v35_";
const STORY_OBJECTIVE_COOLDOWN_MS = 0;
const STORY_CHAPTER_COOLDOWN_MS = 0;
const STORY_ACT_COOLDOWN_MS = 0;
function isActFinalChapter(ch?: StoryChapterDefinition | null): boolean {
  if (!ch) return false;
  const idx = STORY_CHAPTERS.findIndex((c) => c.id === ch.id || c.number === ch.number);
  const nextCh = idx >= 0 ? STORY_CHAPTERS[idx + 1] : undefined;
  return !nextCh || nextCh.actNumber !== ch.actNumber;
}
export const STORY_CHARACTERS: Record<StoryCharacterId, StoryCharacter> = TRAGEDY_CHARACTERS;
function getMasterActMeta(num: number): {actNumber: 1 | 2 | 3 | 4 | 5; actTitle: string; district: string; atmosphere: string;} {const act = getTragedyActMeta(num); return {actNumber: act.actNumber, actTitle: `${act.actTitle} (Ch. ${act.chapterRange[0]}–${act.chapterRange[1]})`, district: act.setting, atmosphere: act.dynamic,};}
function adaptRawChapterToDefinition(raw: any): StoryChapterDefinition {
  const num = Number(raw.number || 1);
  const masterAct = getMasterActMeta(num);
  const actNumber = masterAct.actNumber;
  const circleStep = (((num - 1) % 8) + 1) as StoryCircleBeatNumber;
  const greedMap: StoryGreedPillar[] = ["self_made", "coalition", "political", "chieftaincy", "corporate",];
  const greedPillar = greedMap[(num - 1) % greedMap.length];
  const tragedy = STORY_TRAGEDY_CHAPTERS[num] || STORY_TRAGEDY_CHAPTERS[1];
  const openingScene: StoryDialogueLine[] = tragedy.openingScene.map((line, idx) => ({
    ...line,
    panelId: `ch${num}_beat_${idx + 1}`,
    panelIndex: idx,
    sceneCaption: idx === 0 ? `${tragedy.location} — ${tragedy.subtitle}` : tragedy.location,
    visualTag: `CH.${String(num).padStart(2, "0")} · ${masterAct.district.toUpperCase()}`,
    accentColor: TRAGEDY_CHARACTERS[line.speaker]?.accentHex || "#D4A44C",
    location: tragedy.location,
  }));
  const options: StoryChoice[] = tragedy.choice.options.map((opt, cIdx) => {
    const bondDelta = Number(opt.bondDelta ?? 1);
    const safetyDelta = Number(opt.safetyDelta ?? 0);
    const kojoImpact: KojoChoiceImpact = safetyDelta >= 2 || bondDelta >= 2 ? "protect" : safetyDelta < 0 ? "endanger" : "empower";
    return {
      id: opt.id || `ch${num}_choice_${cIdx + 1}`,
      label: opt.label,
      description: opt.consequenceText,
      reply: opt.consequenceText,
      speakerAfter: opt.speakerAfter || "kojo",
      reputationTone: opt.reputationTone,
      kojoImpact,
      kojoFateNote: `Brotherhood ${bondDelta >= 0 ? "+" : ""}${bondDelta}`,
      heatDelta: safetyDelta < 0 ? 4 : 0,
      rivalryDelta: 10,
      rivalTargetName:
        num <= 7
          ? "Inner Ring Rivals & Zongo Lions"
          : num <= 14 ? "Tema Cartel & Magistrate Owusu" : num <= 21 ? "Dr. Kwesi Mensah-Bonsu (Accra)" : num <= 28 ? "Kobby Mensah & Northern Ring" : "Dr. Kwesi & Sovereign Directorate",
      rewardClean: 0,
      rewardDirty: 0,
      rewardXp: 60 + num * 12,
      rewardSp: num >= 20 && cIdx === 0 ? 1 : 0,
      specialAchievementId: `ach_tragedy_ch${num}_${cIdx + 1}`,
      specialAchievementTitle: tragedy.title,
    };
  });
  const closingScene: StoryDialogueLine[] = tragedy.closingScene.map((line, idx) => ({
    ...line,
    panelId: `ch${num}_closing_${idx + 1}`,
    visualTag: `CHAPTER ${num} LOGGED`,
    accentColor: TRAGEDY_CHARACTERS[line.speaker]?.accentHex || "#3FA66C",
    location: tragedy.location,
  }));
  const tutorialSteps: StoryTutorialStep[] = getChapterTutorialSteps(num);
  const primaryIconKey: StorySystemIconKey = tutorialSteps[0]?.iconKey || "empire";
  return {
    id: raw.id,
    number: num,
    actNumber,
    actTitle: masterAct.actTitle,
    actAtmosphere: masterAct.atmosphere,
    circleStep,
    greedPillar,
    title: tragedy.title,
    subtitle: tragedy.subtitle,
    arcNote: tragedy.coverQuote,
    voltaGoalpost: tragedy.voltaGoalpost,
    lungTollLevel: tragedy.lungTollLevel,
    yamPhoneClue: tragedy.yamPhoneClue,
    tabloidShred: tragedy.tabloidShred,
    journalEntry: tragedy.journalEntry,
    objectiveFlavor: tragedy.objectiveFlavor,
    strategyTip: tragedy.fight.thrillerHook,
    kojoStakes: tragedy.voltaGoalpost,
    location: tragedy.location,
    systemFocus: tragedy.systemFocus,
    primaryIconKey,
    themeColor: raw.themeColor || "#D4A44C",
    completionReward: {dirtyCash: 0, cleanCash: 0, xp: Number(raw.completionReward?.xp || 60), respect: Number(raw.completionReward?.respect || 10), titleGranted: tragedy.title,},
    difficultyTier: actNumber,
    difficultyLabel: `Act ${actNumber}`,
    triggerEvent: num === 1 ? "game_start" : "manual",
    openingScene,
    choice: {prompt: tragedy.choice.prompt, context: tragedy.voltaGoalpost, options,},
    closingScene,
    tutorialSteps,
    fight: {
      chapterNumber: num,
      rivalId: tragedy.fight.rivalId,
      enemyName: tragedy.fight.enemyName,
      enemyRole: tragedy.fight.enemyRole,
      enemyFaction: tragedy.fight.enemyFaction,
      arenaLabel: tragedy.fight.arenaLabel,
      thrillerHook: tragedy.fight.thrillerHook,
      challengeBadge: tragedy.fight.challengeBadge,
      taunt: tragedy.fight.taunt,
      victoryLine: tragedy.fight.victoryLine,
      basePower: tragedy.fight.basePower,
      scaledAttack: Math.round(tragedy.fight.basePower * 0.52),
      scaledDefense: Math.round(tragedy.fight.basePower * 0.48),
      effectivePower: tragedy.fight.basePower,
      atkDeltaPct: 0,
      defDeltaPct: 0,
      stanceId: "pressure",
      stanceName: "Direct Strike",
      stanceTip: tragedy.fight.thrillerHook,
      counterMove: "Guard",
    },
    carChase: getChapterCarChaseSpec(num, tragedy.location),
    evaluateObjectives: (player: any, _derived: any): StoryObjectiveEval[] => buildChapterFiveObjectives(raw.id, num, player, () => undefined),
  };
}
const RAW_CHAPTER_META: ReadonlyArray<[string, number, string, number, number]> = [
  ["ch1_mines_quarters_dust", 1, "#e8a838", 60, 10],
  ["ch2_auntie_esi_cauldron", 2, "#d4882a", 85, 14],
  ["ch3_sirens_over_tailings", 3, "#3898e8", 95, 16],
  ["ch4_buried_deeper_than_pit", 4, "#f39c12", 110, 20],
  ["ch5_boys_from_the_block", 5, "#2ecc71", 130, 24],
  ["ch6_leaked_tape_bidiem", 6, "#e67e22", 145, 26],
  ["ch7_iron_under_work_shirt", 7, "#e67e22", 160, 30],
  ["ch8_trial_by_rain_wawasi", 8, "#e8a838", 250, 45],
  ["ch9_fires_of_suame_magazine", 9, "#e67e22", 220, 28],
  ["ch10_smugglers_moon_pra_river", 10, "#2ecc71", 250, 30],
  ["ch11_ambush_on_the_bullion_express", 11, "#e74c3c", 280, 35],
  ["ch12_vault_breakers_commercial_street", 12, "#d4882a", 310, 38],
  ["ch13_knives_in_the_dark_sister_ama", 13, "#e74c3c", 340, 40],
  ["ch14_green_gold_ashanti_mist", 14, "#2ecc71", 380, 42],
  ["ch15_blue_glass_alchemists", 15, "#3898e8", 430, 46],
  ["ch16_red_wedding_of_kejetia", 16, "#e74c3c", 480, 50],
  ["ch17_ashes_of_the_perimeter_wall", 17, "#f39c12", 550, 60],
  ["ch18_earth_eaters_of_shaft_4", 18, "#e8a838", 600, 65],
  ["ch19_vipers_at_the_grand_turf_club", 19, "#e74c3c", 650, 70],
  ["ch20_the_citadel_on_the_ridge", 20, "#2ecc71", 700, 75],
  ["ch21_blood_and_kings_counsel", 21, "#e8a838", 750, 80],
  ["ch22_the_whisperers_web", 22, "#3898e8", 800, 85],
  ["ch23_silk_and_poison_velvet_lounges", 23, "#e8a838", 850, 90],
  ["ch24_night_of_the_long_machetes", 24, "#e74c3c", 950, 100],
  ["ch25_lions_gauntlet_anwiankwanta", 25, "#f39c12", 1100, 120],
  ["ch26_faceless_ghost_of_bukom", 26, "#e67e22", 1200, 130],
  ["ch27_banners_of_the_blood_season", 27, "#e8a838", 1300, 150],
  ["ch28_heads_on_the_market_gates", 28, "#e74c3c", 1450, 170],
  ["ch29_sankofa_lords_of_mines_quarters", 29, "#2ecc71", 1600, 190],
  ["ch30_the_small_council_of_accra", 30, "#3898e8", 1750, 210],
  ["ch31_the_collapse_of_house_adjei", 31, "#e74c3c", 1900, 230],
  ["ch32_fire_and_gold_at_shaft_4", 32, "#f39c12", 2300, 280],
  ["ch33_iron_throne_of_obuasi_ride_or_die", 33, "#e8a838", 3500, 500],
  ["ch34_the_golden_stool_of_obuasi", 34, "#E2B665", 5000, 500],
];
const RAW_ALL_33_CHAPTERS = RAW_CHAPTER_META.map(([id, number, themeColor, xp, respect]) => ({
  id,
  number,
  themeColor,
  completionReward: { dirtyCash: 0, cleanCash: 0, xp, respect },
}));
const SYSTEM_UNLOCK_CHAPTER: Record<string, number> = {
  empire: 1,
  hustle_plots: 1,
  heat: 1,
  police: 1,
  settings: 1,
  encyclopedia: 1,
  more: 1,
  statement: 1,
  ledger: 1,
  daily: 1,
  crew_ops: 1,
  testtools: 1,
  bigman: 1,
  girlfriend: 1,
  confidante: 1,
  market: 1,
  locker: 1,
  medical: 1,
  clinic: 1,
  farm: 2,
  crew: 2,
  fronts: 3,
  heists: 3,
  mining: 4,
  workshop: 4,
  church: 5,
  pastors: 5,
  streaming: 5,
  vault: 5,
  raidlog: 5,
  musicstudio: 6,
  stats: 6,
  achievements: 6,
  inventory: 8,
  commodities: 11,
  contraband: 11,
  blackmail: 12,
  betting: 13,
  shop: 13,
  vip: 13,
  cyberfraud: 13,
  fraudsters: 13,
  rivals: 14,
  rivalevents: 14,
  war: 14,
  season: 14,
  leaderboard: 14,
  xstudio: 15,
  pass: 15,
  methlab: 17,
  rankbadges: 17,
  badges: 17,
  skills: 21,
  mastery: 21,
  mansion: 22,
  mercs: 26,
  luxury: 26,
  robbery: 28,
  assassins: 28,
  areadon: 29,
  prestige: 34,
};
export const CHAPTER_UNLOCK_LABELS: Record<number, string[]> = {
  1: ["Turf 01 · Central High Street", "Home Base, Bank, Market, Police HQ & Hospital"],
  2: ["Turf 02 · Rail Crossroads West", "Plot #2, Crew Operative #2, Abena & Herbal Farm"],
  3: ["Turf 03 · Makola Market Square", "Plot #3, Laundering Fronts & Surge Intercept Heist"],
  4: ["Turf 04 · Apex Pit & Rail Rim", "Plot #4, Apex Gold Mine, Forge & Zongo Fuel Drop"],
  5: ["Turf 05 · Central Civic Basin", "Plot #5, Mega Church, Streaming & Akosua's Lounge"],
  6: ["Turf 06 · Osu Oxford Strip", "Plot #6, Crew #3, Efua's Boutique & Drip Vault"],
  7: ["Turf 07 · Chorkor Strait & Peak", "Plot #7, Trotro Union, Dry-Port Cold Store & Act I Clear"],
  8: ["Turf 08 · Kejetia & Wetlands", "Yaa's Villa, Kejetia Lorry Station & Air Freight Safe"],
  9: ["Turf 09 · Sukura & Stadium", "Lie Low Shield, Community Stadium & Zongo Counter-Strike"],
  10: ["Turf 10 · Jamestown Creek", "Pra River Barge, Kpakpa Crew & Bullion Manifest"],
  11: ["Turf 11 · Tutuka Rail & Trade Hub", "Plot #11, Crew #4, Trade Hub & Tarkwa Gold Escort"],
  12: ["Turf 12 · Tema Harbour & Labone", "Legal Immunity, Labone Bank & Tema Pier Strongroom"],
  13: ["Turf 13 · Eastern Hub & Casino", "Plot #13, Casino, Boutique, Cyber Scam & Buyer Citadel"],
  14: ["Turf 14 · East Port Escarpment", "Tema Container Cartel War Strike & Act II Reckoning"],
  15: ["Turf 15 · Sakumono Silos & Studio", "Plot #15, X-Studio & Fertilizer Depot"],
  16: ["Turf 16 · East Ridge Racing Circuit", "Street Racing Circuit Convoy & Auto Showroom Safe"],
  17: ["Turf 17 · SecTech & Chem Synthesis", "Plot #17, Original Meth Lab & Cocoa Syndicate Safe"],
  18: ["Turf 18 · Kaneshie Industrial", "Kaneshie Chapel Wash & Phone Wholesaler Safe"],
  19: ["Turf 19 · West Marsh Synthesis", "West Marsh Meth Lab & Juapong Factory Stash"],
  20: ["Turf 20 · Labadi West Coast", "Labadi X-Studio, Vault Lock & Coastal War Strike"],
  21: ["Turf 21 · West Ashanti Cyber Pass", "Dr. Kwesi's Arrival, Boss Skills & Act III Reckoning"],
  22: ["Turf 22 · Pokuase Green Valley", "Greenhouse Crops, Cocoa Estate & Northern Drills"],
  23: ["Turf 23 · Kokomlemle Tanker Terrace", "Upper Meth Lab & Obuasi Ridge Toll Vault Raid"],
  24: ["Turf 24 · Kotoka West & Rail", "Saddle Gold Mine & Bullion Cargo Aircraft Hold"],
  25: ["Turf 25 · Kotoka East & Smelter", "Airport Runway, Ashanti Vipers & Catering Cashier"],
  26: ["Turf 26 · Royal Golf & Heliport", "Plot #26, VIP Heliport, Mercs & Presidential Safe"],
  27: ["Turf 27 · Aburi Executive Ridge", "Kobby Mensah's Ultimatum & High-Street Armored Strike"],
  28: ["Turf 28 · Nsawam Prison & Armory", "Plot #28, Assassins Guild, Gunrunners & Act IV Vigil"],
  29: ["Turf 29 · Volta Dam & North Toll", "Crown I · Northern Ridge Toll & Fuel Tanker Convoy"],
  30: ["Turf 30 · North Aviation Pass", "Crown II · Glidepath Courier Lift & Black Ledger"],
  31: ["Turf 31 · Achimota Sanctuary", "Crown III · Forest Sanctuary & Streaming Hub"],
  32: ["Turf 32 · Sanso Canopy Summit", "Crown IV · Highland Mine & Syndicate Treasury Breach"],
  33: ["Turf 33 · Iron Throne Overlook", "Plot #33, Crew #5, Big Man Immunity & Pouch Intercept"],
  34: ["The Golden Stool of Obuasi", "Central High Street Freeze Broken · Sovereign Prestige"],
};
export function getSystemUnlockChapter(systemKey: string): number {if (!systemKey) return 1; return SYSTEM_UNLOCK_CHAPTER[systemKey.toLowerCase()] ?? 1;}
export function getSystemUnlockChapterDef(systemKey: string): StoryChapterDefinition {const num = getSystemUnlockChapter(systemKey); return (STORY_CHAPTERS.find((c) => c.number === num) || STORY_CHAPTERS[0]);}
export function isSystemUnlocked(
  _systemKey: string,
  _progress?: StoryCampaignProgress | null
): boolean {return true;}
export interface TurfPlotStoryGate {
  allowed: boolean;
  requiredTurfNum: number;
  requiredChapterTitle: string;
  shortLabel: string;
  reason: string;
}
export function getTurfPlotStoryGate(
  plotIdx: number,
  progress?: StoryCampaignProgress | null
): TurfPlotStoryGate {
  if (!Number.isFinite(plotIdx) || plotIdx <= 0) {return {allowed: true, requiredTurfNum: 0, requiredChapterTitle: "", shortLabel: "", reason: "",};}
  const requiredTurfNum = Math.floor(plotIdx);
  const prevChapter = STORY_CHAPTERS[requiredTurfNum - 1] || null;
  const completedIds = Array.isArray(progress?.completedChapterIds) ? progress.completedChapterIds : [];
  const isCompleted = prevChapter ? completedIds.includes(prevChapter.id) : completedIds.length >= requiredTurfNum;
  if (isCompleted) {return {allowed: true, requiredTurfNum, requiredChapterTitle: prevChapter?.title || `Turf #${requiredTurfNum}`, shortLabel: "", reason: "",};}
  const chTitle = prevChapter?.title || `Turf #${requiredTurfNum}`;
  return {
    allowed: false,
    requiredTurfNum,
    requiredChapterTitle: chTitle,
    shortLabel: `Finish Turf #${requiredTurfNum}`,
    reason: `Finish Turf #${requiredTurfNum} (${chTitle}) story objectives first before unlocking Plot #${requiredTurfNum + 1}.`,
  };
}
export const STORY_CHAPTERS: StoryChapterDefinition[] = RAW_ALL_33_CHAPTERS.map(adaptRawChapterToDefinition);
function capturePlayerBaselineSnapshot(player: any, chapterNumber = 1): ChapterBaselineSnapshot {
  if (!player) {
    return {
      lifetime: 0,
      clean: 0,
      dirty: 0,
      businesses: 0,
      crew: 0,
      plots: 0,
      gear: 0,
      power: 0,
      level: 1,
      hitsWon: 0,
      heistsRun: 0,
      totalTaps: 0,
      idleCollections: 0,
      repairActions: 0,
      washBatches: 0,
      missionTurfTaps: 0,
      actionTick: 0,
      dirtyHustleEarned: 0,
      cleanLaunderedEarned: 0,
      dirtyStoryEarned: 0,
      cleanStoryEarned: 0,
      vaultActions: 0,
      statementViewedCount: 0,
      crewTrained: 0,
      crewHealed: 0,
      lawyerUsed: 0,
      lieLowUsed: 0,
      contractsClaimed: 0,
      fortificationsPlaced: 0,
      farmHarvested: 0,
      methlabClaimed: 0,
      miningClaimed: 0,
      workshopClaimed: 0,
      mercsRented: 0,
      betsPlaced: 0,
      skillsUpgraded: 0,
      rivalHits: 0,
      storyHeistsCompleted: 0,
      completedHeistIds: [],
      fightsWon: 0,
      smuggleRuns: 0,
      smuggledUnits: 0,
      smuggledByItem: {},
      convertedAgentsByOp: {},
      opAgentWinsBy: {},
      carChaseBestSec: 0,
      carChaseRuns: 0,
      rivalRaidsBy: {},
      farmHarvestedBy: {},
      miningClaimedBy: {},
      methlabClaimedBy: {},
      raidsSurvived: 0,
      luxuryOwnedCount: 0,
      capturedAtMs: Date.now(),
    };
  }
  const businesses = (Array.isArray(player.hustles) ? player.hustles.length : 0) + (Array.isArray(player.fronts) ? player.fronts.length : 0) + (Array.isArray(player.ENTERPRISES) ? player.ENTERPRISES.length : 0);
  const crew = Array.isArray(player.crew) ? player.crew.length : 0;
  const plots = Array.isArray(player.land) ? player.land.length : 0;
  const gear = Array.isArray(player.gear) ? player.gear.length : 0;
  const tapCounts = player.tap_counts_3d || {};
  const heistsCount = Number(player.bests?.heists_won || 0) + Number(player.stats?.heists_completed || 0) + Number(player.heists_run || 0) + Number(Array.isArray(player.heists) ? player.heists.length : 0);
  const luxuryOwnedCount = Object.values(player.luxury || {}).reduce<number>((acc, qty) => acc + (Number(qty || 0) > 0 ? 1 : 0), 0);
  return {
    lifetime: Number(getLifetimeWealth(player)),
    clean: Number(player.clean || 0),
    dirty: Number(player.dirty || 0),
    businesses,
    crew,
    plots,
    gear,
    power: Number(player.power || 0),
    level: Number(player.level || 1),
    hitsWon: Number(player.bests?.hits_won || 0),
    heistsRun: heistsCount,
    totalTaps: Math.max(Number(player.total_taps || 0), Number(player.hustle_taps_count || 0)),
    idleCollections: Number(player.idle_collections || 0),
    repairActions: Number(player.repair_actions || 0),
    washBatches: Math.max(Number(player.wash_batches || 0), Number(player.laundering_batches_completed || 0)),
    missionTurfTaps: Number(tapCounts[`mission_turf_ch_${chapterNumber}`] || 0),
    actionTick: Number(player.story_action_tick || 0),
    dirtyHustleEarned: Number(player.dirty_hustle_earned || 0),
    cleanLaunderedEarned: Number(player.clean_laundered_earned || 0),
    dirtyStoryEarned: player.dirty_story_earned !== undefined && player.dirty_story_earned !== null ? Number(player.dirty_story_earned) : Number(player.dirty_hustle_earned || 0),
    cleanStoryEarned: player.clean_story_earned !== undefined && player.clean_story_earned !== null ? Number(player.clean_story_earned) : Number(player.clean_laundered_earned || 0),
    vaultActions: Number(player.vault_actions_count || 0),
    statementViewedCount: Number(player.statement_viewed_count || 0),
    crewTrained: Number(player.crew_trained_count || 0),
    crewHealed: Number(player.crew_healed_count || 0),
    lawyerUsed: Number(player.lawyer_retained_count || 0),
    lieLowUsed: Number(player.lie_low_count || 0),
    contractsClaimed: Number(player.contracts_claimed_count || 0),
    fortificationsPlaced: Number(player.fortifications_count || 0),
    farmHarvested: Number(player.farm_harvest_count || 0),
    methlabClaimed: Number(player.methlab_claim_count || 0),
    miningClaimed: Number(player.mining_claim_count || 0),
    workshopClaimed: Number(player.workshop_claim_count || 0),
    mercsRented: Number(player.mercs_rented_count || 0),
    betsPlaced: Number(player.bets_placed_count || 0),
    skillsUpgraded: Number(player.skills_upgraded_count || 0),
    rivalHits: Number(player.rival_hits_count || 0),
    storyHeistsCompleted: Number(player.heists_completed_count || 0),
    completedHeistIds: Array.isArray(player.completed_heist_ids) ? [...player.completed_heist_ids] : [],
    fightsWon: getFightsWonTotal(player),
    smuggleRuns: Number(player.smuggle_runs_count || 0),
    smuggledUnits: Number(player.smuggled_units_total || 0),
    smuggledByItem: { ...(player.smuggled_by_item || {}) },
    convertedAgentsByOp: getConvertedAgentsByOp(player),
    opAgentWinsBy: { ...(player.op_agent_wins_by || {}) },
    carChaseBestSec: Number(player.car_chase_best_sec || 0),
    carChaseRuns: Number(player.car_chase_runs || 0),
    rivalRaidsBy: { ...(player.rival_raids_by || {}) },
    farmHarvestedBy: { ...(player.farm_harvested_by || {}) },
    miningClaimedBy: { ...(player.mining_claimed_by || {}) },
    methlabClaimedBy: { ...(player.methlab_claimed_by || {}) },
    raidsSurvived: getRaidsSurvivedTotal(player),
    luxuryOwnedCount,
    capturedAtMs: Date.now(),
  };
}
interface ChapterMissionTurfSpec {
  chapterNumber: number;
  hoodId: string;
  turfName: string;
  assetName: string;
  shortLabel: string;
  objectiveLabel: string;
  variant: "trotro" | "police" | "armored" | "pickup" | "supercar" | "limo" | "semi_truck";
  color: string;
  targetKind: string;
  center: [number, number];
  loopPoints: [number, number][];
}
const ZONE_LOOP_PRESET_BY_ID: Record<
  string,
  { center: [number, number]; loopPoints: [number, number][] }
> = {
  zone_21: {center: [-2, 29], loopPoints: [[-56, 24], [-31.2, 28], [5.76, 31.2], [52, 29.6], [1.92, 67.2], [-28, 52], [-48, 34]],},
  zone_20: {center: [-88, 29], loopPoints: [[-119.04, -2], [-98.4, 10], [-67.2, 23.2], [-90, 52], [-106.56, 72.8], [-120.96, 48]],},
  zone_19: {center: [-146, 29], loopPoints: [[-151.2, -14], [-159.36, 6], [-159.36, 32], [-165.6, 54], [-142, 64], [-122, 34]],},
  zone_14: {center: [-69, -47], loopPoints: [[-106.56, -31.2], [-93.6, -20.8], [-60.48, -10.4], [-58, -42], [-79.2, -66], [-96, -54]],},
  zone_15: {center: [7, -47], loopPoints: [[5.76, 5.6], [45.6, -10.4], [38, -48], [23.04, -79.2], [-18, -58], [-24, -14]],},
  zone_22: {center: [100, 29], loopPoints: [[60, 29.6], [85.44, 27.2], [109.44, 22.4], [142, 16], [120, 62], [84, 64]],},
  zone_26: {center: [-24, 107], loopPoints: [[1.92, 67.2], [32.64, 67.2], [21.6, 114], [-15.36, 132.8], [-44, 116], [-32, 82]],},
  zone_27: {center: [75, 107], loopPoints: [[45.6, 95.2], [72.96, 90], [90.24, 63.2], [116, 96], [99.84, 123.2], [62, 124]],},
  zone_25: {center: [-109, 107], loopPoints: [[-141.6, 75.2], [-120.96, 74], [-106.56, 72.8], [-94, 116], [-128.64, 110], [-144.96, 139.2]],},
  zone_30: {center: [-96, 169], loopPoints: [[-144.96, 139.2], [-116, 152], [-79.2, 166], [-112, 178], [-136.8, 168.8], [-154.56, 168]],},
  zone_31: {center: [0, 169], loopPoints: [[-15.36, 132.8], [16.8, 139.2], [45.6, 131.2], [16.8, 167.2], [-18.24, 160.8], [-34, 152]],},
  zone_32: {center: [96, 169], loopPoints: [[45.6, 146], [99.84, 123.2], [138.24, 143.2], [120.96, 155.2], [71.04, 164.8], [56, 168]],},
  zone_23: {center: [192, 29], loopPoints: [[154.56, 12], [180, -2], [199.2, -20.8], [214, 24], [188.16, 62], [171.84, 38]],},
  zone_33: {center: [192, 169], loopPoints: [[138.24, 143.2], [156.48, 139.2], [173.76, 144.8], [196.8, 123.2], [214, 164], [168, 176]],},
  zone_28: {center: [185, 107], loopPoints: [[138.24, 143.2], [156.48, 139.2], [196.8, 123.2], [200.64, 91.2], [188.16, 62], [154, 88]],},
  zone_16: {center: [99, -47], loopPoints: [[45.6, -10.4], [74.88, -12], [128.64, -22], [141.12, -12], [146.4, -78], [96, -64]],},
  zone_17: {center: [195, -47], loopPoints: [[160.8, -27.2], [199.2, -20.8], [200.64, -39.2], [189.6, -32], [164, -64], [146.4, -78]],},
  zone_13: {center: [-138, -47], loopPoints: [[-180, -16], [-151.2, -14], [-136.8, -40], [-116.16, -72], [-156, -66], [-173.76, -44]],},
  zone_18: {center: [-208, 29], loopPoints: [[-180, -16], [-181.44, 10], [-179.52, 38], [-165.6, 54], [-189.6, 74], [-210.24, 20]],},
  zone_24: {center: [-195, 107], loopPoints: [[-189.6, 74], [-200.64, 102], [-202.56, 134], [-151.2, 110], [-141.6, 75.2], [-168, 86]],},
  zone_12: {center: [-206, -47], loopPoints: [[-195.84, -62], [-207.36, -35.2], [-180, -16], [-173.76, -44], [-159.36, -70], [-188.16, -52.8]],},
  zone_7: {center: [-141, -107], loopPoints: [[-160.8, -134], [-123.84, -112], [-112.32, -132.8], [-116.16, -72], [-152, -88], [-170.88, -124]],},
  zone_8: {center: [-81, -107], loopPoints: [[-123.84, -112], [-88.8, -100], [-64.8, -124], [-50.4, -152], [-79.2, -66], [-116.16, -72]],},
  zone_9: {center: [-18, -107], loopPoints: [[-64.8, -124], [-21.6, -91.2], [23.04, -79.2], [10, -126], [-48, -136], [-61.44, -79.2]],},
  zone_10: {center: [73, -107], loopPoints: [[23.04, -79.2], [68.16, -68.8], [109.44, -75.2], [128.64, -118], [86, -124], [48, -116]],},
  zone_11: {center: [185, -107], loopPoints: [[146.4, -78], [154.56, -87.2], [165.12, -81.6], [198, -96], [194, -126], [142, -128]],},
  zone_6: {center: [-206, -107], loopPoints: [[-170.88, -146.4], [-181.44, -120.8], [-196.8, -115.2], [-195.84, -62], [-160.8, -134], [-180, -86]],},
  zone_1: {center: [-192, -169], loopPoints: [[-138.24, -168.8], [-168.96, -160.8], [-170.88, -146.4], [-204, -148], [-204, -178], [-160.8, -134]],},
  zone_2: {center: [-96, -169], loopPoints: [[-50.4, -167.2], [-93.6, -171.2], [-138.24, -168.8], [-112.32, -132.8], [-64.8, -124], [-50.4, -152]],},
  zone_3: {center: [0, -169], loopPoints: [[-50.4, -167.2], [-27.84, -167.2], [21.6, -171.2], [38, -142], [-22, -142], [-50.4, -152]],},
  zone_4: {center: [96, -169], loopPoints: [[56, -162], [88.8, -171.2], [128.64, -147.2], [116, -142], [72, -146]],},
  zone_5: {center: [192, -169], loopPoints: [[128.64, -147.2], [165.12, -148], [204, -152], [200, -178], [154.56, -142]],},
  zone_29: {center: [-192, 169], loopPoints: [[-202.56, 134], [-189.6, 156.8], [-170.4, 156.8], [-175.2, 165.6], [-144.96, 139.2], [-189.6, 134]],},
};
const MISSION_TURF_ZONES: Array<{minChapter: number; hoodId: string; turfName: string; center: [number, number]; loopPoints: [number, number][];}> = NEW_TURF_PLOT_ORDER.map((zoneId, idx) => {
  const num = idx + 1;
  const turf = EMPIRE_TURF_BY_ID[zoneId];
  const preset = ZONE_LOOP_PRESET_BY_ID[zoneId] || ZONE_LOOP_PRESET_BY_ID.zone_21;
  return {minChapter: num, hoodId: zoneId, turfName: turf?.name || `Turf ${String(num).padStart(2, "0")}`, center: preset.center, loopPoints: preset.loopPoints,};
});
export function getChapterMissionTurfSpec(chapterNumber = 1): ChapterMissionTurfSpec {
  const num = Math.max(1, Math.min(34, Number(chapterNumber || 1)));
  const zone = num === 34 ? MISSION_TURF_ZONES[0] : (MISSION_TURF_ZONES[num - 1] || MISSION_TURF_ZONES[0]);
  const sagaTurfTitle = STORY_TRAGEDY_CHAPTERS[num]?.title || zone.turfName;
  const ASSET_BY_CHAPTER: Record< number, {assetName: string; shortLabel: string; variant: ChapterMissionTurfSpec["variant"]; color: string; targetKind: string;} > = {
    1: {assetName: "High Street Susu Trotro", shortLabel: "Tap Susu Trotro", variant: "trotro", color: "#eab308", targetKind: "susu_trotro",},
    2: {assetName: "West Dispatch Cruiser", shortLabel: "Tap Dispatch Cruiser", variant: "police", color: "#f8fafc", targetKind: "patrol_car",},
    3: {assetName: "Makola Bottling Van", shortLabel: "Tap Makola Van", variant: "trotro", color: "#eab308", targetKind: "susu_trotro",},
    4: {assetName: "Quarry Rim Fuel Rig", shortLabel: "Tap Fuel Convoy", variant: "armored", color: "#f59e0b", targetKind: "rival_vehicle",},
    5: {assetName: "Civic Basin Choir Bus", shortLabel: "Tap Choir Trotro", variant: "trotro", color: "#fbbf24", targetKind: "susu_van",},
    6: {assetName: "Osu Silk Boutique Coupe", shortLabel: "Tap Boutique Coupe", variant: "supercar", color: "#ec4899", targetKind: "rival_vehicle",},
    7: {assetName: "Chorkor Dry-Port Convoy", shortLabel: "Tap Dry-Port Convoy", variant: "pickup", color: "#16a34a", targetKind: "crew_vehicle",},
    8: {assetName: "Junction Kings Express Van", shortLabel: "Tap Express Van", variant: "trotro", color: "#f59e0b", targetKind: "trotro_unit",},
    9: {assetName: "Stadium Spotter Trotro", shortLabel: "Tap Stadium Trotro", variant: "trotro", color: "#f59e0b", targetKind: "trotro_unit",},
    10: {assetName: "Kpakpa Creek Pickup", shortLabel: "Tap Creek Pickup", variant: "pickup", color: "#dc2626", targetKind: "rival_vehicle",},
    11: {assetName: "Tarkwa Escort Cruiser", shortLabel: "Tap Escort Cruiser", variant: "police", color: "#ef4444", targetKind: "police_chase",},
    12: {assetName: "Magistrate Labone Sedan", shortLabel: "Tap Labone Sedan", variant: "limo", color: "#1e293b", targetKind: "rival_vehicle",},
    13: {assetName: "Spintex Speedster Coupe", shortLabel: "Tap Speedster Coupe", variant: "supercar", color: "#dc2626", targetKind: "rival_vehicle",},
    14: {assetName: "Container Cartel Hauler", shortLabel: "Tap Cartel Hauler", variant: "armored", color: "#f59e0b", targetKind: "rival_vehicle",},
    16: {assetName: "East Ridge Track Pacer", shortLabel: "Tap Racing Pacer", variant: "supercar", color: "#ef4444", targetKind: "rival_vehicle",},
    25: {assetName: "Ashanti Viper Catering Van", shortLabel: "Tap Catering Convoy", variant: "pickup", color: "#ef4444", targetKind: "rival_vehicle",},
    27: {assetName: "Cantonments Armored Van", shortLabel: "Tap Armored Van", variant: "armored", color: "#365314", targetKind: "military_truck",},
    33: {assetName: "Iron Throne Motorcade", shortLabel: "Tap Sovereign Convoy", variant: "limo", color: "#111827", targetKind: "rival_vehicle",},
    34: {assetName: "Dr. Kwesi's Armored Motorcade", shortLabel: "Tap Kwesi's Motorcade", variant: "armored", color: "#eab308", targetKind: "rival_vehicle",},
  };
  const fallbackPool: Array<{assetName: string; shortLabel: string; variant: ChapterMissionTurfSpec["variant"]; color: string; targetKind: string;}> = [
    {assetName: "Susu Trotro Convoy", shortLabel: "Tap Susu Trotro", variant: "trotro", color: "#eab308", targetKind: "susu_trotro",},
    {assetName: "Rival Convoy Cruiser", shortLabel: "Tap Rival Vehicle", variant: "supercar", color: "#dc2626", targetKind: "rival_vehicle",},
    {assetName: "Syndicate Crew Pickup", shortLabel: "Tap Crew Vehicle", variant: "pickup", color: "#16a34a", targetKind: "crew_vehicle",},
    {assetName: "Obuasi Patrol Cruiser", shortLabel: "Tap Patrol Car", variant: "police", color: "#f8fafc", targetKind: "patrol_car",},
  ];
  const asset = ASSET_BY_CHAPTER[num] || fallbackPool[num % fallbackPool.length];
  return {
    chapterNumber: num,
    hoodId: zone.hoodId,
    turfName: sagaTurfTitle,
    assetName: asset.assetName,
    shortLabel: asset.shortLabel,
    objectiveLabel: `Tap a moving ${asset.assetName} on the road in ${sagaTurfTitle}.`,
    variant: asset.variant,
    color: asset.color,
    targetKind: asset.targetKind,
    center: zone.center,
    loopPoints: zone.loopPoints,
  };
}
export function evaluateChapterState(
  chapter: StoryChapterDefinition,
  player: any,
  derived?: any,
  storyProgress?: StoryCampaignProgress | null
): {objectives: StoryObjectiveEval[]; completedCount: number; allDone: boolean;} {
  if (!chapter || !player) {return { objectives: [], completedCount: 0, allDone: false };}
  const baseObjectives = chapter.evaluateObjectives(player, derived || {});
  if (!storyProgress) {
    const completedCount = baseObjectives.filter((o) => o.done).length;
    const allDone = baseObjectives.length > 0 && completedCount >= baseObjectives.length;
    return { objectives: baseObjectives, completedCount, allDone };
  }
  const num = chapter.number || 1;
  const chBaseline = storyProgress.chapterBaselines?.[chapter.id];
  const stepBaselines = storyProgress.stepBaselines || {};
  const getStepBase = (objId: string): ChapterBaselineSnapshot | undefined => stepBaselines[`${chapter.id}__${objId}`] || chBaseline;
  const orderedFive: StoryObjectiveEval[] = buildChapterFiveObjectives(chapter.id, num, player, getStepBase);
  const validStepIdSet = new Set(orderedFive.map((o) => o.id));
  const completedStepIds = (storyProgress.completedStepsByChapter?.[chapter.id] || []).filter((id) => validStepIdSet.has(id));
  const isChapterAlreadyDone = Boolean(storyProgress?.completedChapterIds?.includes(chapter.id));
  const inObjectiveCooldown = STORY_OBJECTIVE_COOLDOWN_MS > 0 && !isChapterAlreadyDone && completedStepIds.length < orderedFive.length && Date.now() < Number(storyProgress?.objectiveCooldownUntilMs || 0);
  if (inObjectiveCooldown) {const activeIdx = completedStepIds.length; if (orderedFive[activeIdx]) {orderedFive[activeIdx] = {...orderedFive[activeIdx], done: false, progressPct: 0,};}}
  const tracked = enforceSequentialObjectives(orderedFive, completedStepIds);
  return {objectives: tracked.objectives, completedCount: tracked.completedCount, allDone: tracked.allDone,};
}
export function getStreetIdentityTitle(progress?: StoryCampaignProgress | null): string {
  if (!progress || !progress.reputationScores) return "High Street Outcast";
  const scores = progress.reputationScores;
  const entries = Object.entries(scores) as Array< ["ghost" | "hustler" | "enforcer" | "protector", number] >;
  entries.sort((a, b) => b[1] - a[1]);
  const top = entries[0];
  if (!top || top[1] <= 0) return "High Street Outcast";
  switch (top[0]) {
    case "enforcer":
      return "Iron Kingpin of Obuasi";
    case "hustler":
      return "Master of the Clean Ledger";
    case "protector":
      return "Heir to Uncle Boadi's Word";
    case "ghost":
      return "Ghost of the Rail Corridor";
    default:
      return "Kingpin of the Golden Stool";
  }
}
function createInitialStoryProgress(userId = "boss_local"): StoryCampaignProgress {
  const now = Date.now();
  return {
    userId,
    currentChapterIndex: 0,
    completedChapterIds: [],
    seenIntroChapterIds: [],
    seenClearedChapterIds: [],
    seenEvents: [],
    choicesByChapter: {},
    claimedChoiceRewardChapters: [],
    wonFightChapterIds: [],
    chapterBaselines: {},
    completedStepsByChapter: {},
    stepBaselines: {},
    reputationScores: {ghost: 0, hustler: 0, enforcer: 0, protector: 0,},
    kojoBondScore: 10,
    kojoSafetyScore: 10,
    kojoAmbitionScore: 10,
    objectiveCooldownUntilMs: 0,
    chapterCooldownUntilMs: 0,
    chapterCooldownForId: "",
    startedAtMs: now,
    updatedAtMs: now,
  };
}
function ensureActiveStepBaseline(
  prog: StoryCampaignProgress,
  ch: StoryChapterDefinition,
  player: any,
  derived?: any
): StoryCampaignProgress {
  if (!ch || !player) return prog;
  const chapterBaselines = { ...(prog.chapterBaselines || {}) };
  let mutated = false;
  if (!chapterBaselines[ch.id]) {chapterBaselines[ch.id] = capturePlayerBaselineSnapshot(player, ch.number); mutated = true;}
  const rawCompletedSteps = prog.completedStepsByChapter?.[ch.id] || [];
  const stepBaselines = { ...(prog.stepBaselines || {}) };
  const tempProg: StoryCampaignProgress = {...prog, chapterBaselines, stepBaselines,};
  const evalState = evaluateChapterState(ch, player, derived || {}, tempProg);
  const validObjIds = new Set(evalState.objectives.map((o) => o.id));
  const completedSteps = rawCompletedSteps.filter((id) => validObjIds.has(id));
  let nextCompletedByChapter = prog.completedStepsByChapter;
  if (completedSteps.length !== rawCompletedSteps.length) {nextCompletedByChapter = {...(prog.completedStepsByChapter || {}), [ch.id]: completedSteps,}; mutated = true;}
  const activeStepIdx = completedSteps.length;
  const activeObj = evalState.objectives[activeStepIdx];
  if (activeObj) {
    const stepKey = `${ch.id}__${activeObj.id}`;
    const inObjCooldown = Date.now() < Number(prog.objectiveCooldownUntilMs || 0);
    if (!stepBaselines[stepKey] || inObjCooldown) {stepBaselines[stepKey] = capturePlayerBaselineSnapshot(player, ch.number); mutated = true;}
  }
  if (!mutated) return prog;
  return {...prog, chapterBaselines, completedStepsByChapter: nextCompletedByChapter, stepBaselines, updatedAtMs: Date.now(),};
}
function loadStoryProgressFromStorage(userId = "boss_local"): StoryCampaignProgress {
  try {
    const raw = localStorage.getItem(`${STORY_STORAGE_PREFIX}${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const maxIdx = Math.max(0, STORY_CHAPTERS.length - 1);
        return {
          ...createInitialStoryProgress(userId),
          ...parsed,
          userId,
          objectiveCooldownUntilMs: 0,
          chapterCooldownUntilMs: 0,
          currentChapterIndex: Math.max(0, Math.min(maxIdx, Number(parsed.currentChapterIndex || 0))),
        };
      }
    }
  } catch {}
  return createInitialStoryProgress(userId);
}
function saveStoryProgressToStorage(progress: StoryCampaignProgress): void {try {const uid = progress.userId || "boss_local"; localStorage.setItem(`${STORY_STORAGE_PREFIX}${uid}`, JSON.stringify(progress));} catch {}}
export function clearStoryProgressStorage(userId = "boss_local"): void {try {localStorage.removeItem(`${STORY_STORAGE_PREFIX}${userId}`); localStorage.removeItem(`${STORY_STORAGE_PREFIX}boss_local`);} catch {}}
export interface StorySlice {
  chapters: StoryChapterDefinition[];
  storyProgress: StoryCampaignProgress;
  storyModalOpen: boolean;
  storyViewingChapterIdx: number | null;
  activeDialogueIndex: number;
  openStoryModal: (
    chapterIdx?: number,
    startDialogueIdx?: number,
    mode?: "intro" | "mission" | "cleared" | "manual"
  ) => void;
  closeStoryModal: () => void;
  setActiveDialogueIndex: (idx: number) => void;
  advanceDialogue: () => void;
  prevDialogue: () => void;
  triggerStoryEvent: (event: StoryTriggerEvent) => void;
  selectStoryChoice: (chapterId: string, choiceId: string) => void;
  completeCurrentStoryChapter: () => void;
  restartStoryFromBeginning: () => void;
  resetStoryCampaign: (opts?: { openModal?: boolean }) => void;
  jumpToStoryChapter: (chapterIdx: number, opts?: { openModal?: boolean }) => void;
  unlockAllStoryChapters: () => void;
  hydrateStoryForPlayer: (userId?: string) => void;
  onGameStoryAction: (action: string) => void;
  recordStory3DTap?: (targetKind: string) => void;
}
export const createStorySlice: StateCreator<any, [], [], StorySlice> = (set, get) => ({
  chapters: STORY_CHAPTERS,
  storyProgress: loadStoryProgressFromStorage("boss_local"),
  storyModalOpen: false,
  storyViewingChapterIdx: null,
  activeDialogueIndex: 0,
  recordStory3DTap: (targetKind: string) => {
    const st = get();
    if (!st.player) return;
    const rawProg: StoryCampaignProgress = st.storyProgress || createInitialStoryProgress();
    const activeIdx = rawProg.currentChapterIndex || 0;
    const activeCh = STORY_CHAPTERS[activeIdx] || STORY_CHAPTERS[0];
    if (!activeCh) return;
    const prog = ensureActiveStepBaseline(rawProg, activeCh, st.player, st.derived);
    const completedIds = prog.completedStepsByChapter?.[activeCh.id] || [];
    const activeStepIdx = completedIds.length;
    const evalBefore = evaluateChapterState(activeCh, st.player, st.derived, prog);
    const activeObj = evalBefore.objectives[activeStepIdx];
    const isTapVehicleActive = Boolean(activeObj && (activeObj.objectiveType === "tap_vehicle" || String(activeObj.id || "").endsWith("_seq_road_tap")));
    if (!activeObj || !isTapVehicleActive) {
      if (targetKind === "mission_turf_target") {
        const currentLabel = activeObj ? activeObj.shortLabel || activeObj.label : "current objective";
        toast.info(`Objective not active yet! Complete Step ${activeStepIdx + 1}: "${currentLabel}" first.`, { id: "story-inactive-tap-guard" });
      }
      return;
    }
    if (Date.now() < Number(prog.objectiveCooldownUntilMs || 0)) {
      toast.info("Street heat is still settling from your last move—let the block cool down before pushing the next directive.", { id: "story-hidden-obj-cooldown" });
      return;
    }
    const turfSpec = getChapterMissionTurfSpec(activeCh.number);
    const activeGlow = activeObj.glowTag || turfSpec.targetKind;
    const isTrotroGroup = ["susu_trotro", "trotro_unit", "susu_van"].includes(activeGlow) && ["susu_trotro", "trotro_unit", "susu_van"].includes(targetKind);
    const isPoliceGroup = ["patrol_car", "police_chase"].includes(activeGlow) && ["patrol_car", "police_chase"].includes(targetKind);
    const isTacticalGroup = ["military_truck", "armored_truck", "crew_vehicle", "rival_vehicle"].includes(activeGlow) && ["military_truck", "armored_truck", "crew_vehicle", "rival_vehicle"].includes(targetKind);
    const isMatchingTurfTap = targetKind === "mission_turf_target" || targetKind === activeGlow || targetKind === turfSpec.targetKind || isTrotroGroup || isPoliceGroup || isTacticalGroup;
    if (!isMatchingTurfTap) {
      if (
        ["susu_trotro", "patrol_car", "police_chase", "military_truck", "crew_vehicle", "rival_vehicle", "trotro_unit", "susu_van"].includes(targetKind)
      ) {toast.info(`Look for the glowing ${activeObj.shortLabel || turfSpec.assetName} on the road!`, {id: "story-wrong-vehicle-tap",});}
      return;
    }
    const nextPlayer = { ...st.player };
    const counts = { ...(nextPlayer.tap_counts_3d || {}) };
    const missionTapKey = `mission_turf_ch_${activeCh.number}`;
    counts[missionTapKey] = Number(counts[missionTapKey] || 0) + 1;
    counts[targetKind] = Number(counts[targetKind] || 0) + 1;
    counts[activeGlow] = Number(counts[activeGlow] || 0) + 1;
    if (["susu_trotro", "patrol_car", "police_chase", "military_truck", "crew_vehicle", "rival_vehicle", "trotro_unit", "susu_van", "vehicle", "mission_turf_target"].includes(targetKind)) {
      counts.vehicle = Number(counts.vehicle || 0) + 1;
      nextPlayer.taps_susu_trotro = Number(nextPlayer.taps_susu_trotro || 0) + 1;
    }
    if (["hustle_plot", "laundering_front", "compound_vault", "building"].includes(targetKind)) {counts.building = Number(counts.building || 0) + 1;}
    nextPlayer.tap_counts_3d = counts;
    nextPlayer.story_action_tick = Number(nextPlayer.story_action_tick || 0) + 1;
    if (targetKind === "patrol_car" || targetKind === "police_chase") {
      nextPlayer.taps_patrol_car = Number(nextPlayer.taps_patrol_car || 0) + 1;
      nextPlayer.taps_police_chase = Number(nextPlayer.taps_police_chase || 0) + 1;
    }
    if (targetKind === "military_truck") {nextPlayer.taps_military_truck = Number(nextPlayer.taps_military_truck || 0) + 1;}
    if (targetKind === "crew_vehicle") {nextPlayer.taps_crew_vehicle = Number(nextPlayer.taps_crew_vehicle || 0) + 1;}
    const nextCompletedIds = [...completedIds, activeObj.id];
    const nextStepBaselines = { ...(prog.stepBaselines || {}) };
    const nextObj = evalBefore.objectives[activeStepIdx + 1];
    if (nextObj) {
      nextStepBaselines[`${activeCh.id}__${nextObj.id}`] = capturePlayerBaselineSnapshot(nextPlayer, activeCh.number);
      if (
        (nextObj.currency === "clean" || nextObj.glowTag === "laundering_front") && nextPlayer.cooldowns && typeof nextPlayer.cooldowns === "object"
      ) {nextPlayer.cooldowns = { ...nextPlayer.cooldowns, launder_until: 0, front: {} };}
    }
    const nowMs = Date.now();
    const totalSteps = Math.max(1, evalBefore.objectives.length);
    const allStepsDone = nextCompletedIds.length >= totalSteps;
    const endOfAct = isActFinalChapter(activeCh);
    const nextChapterCooldownMs = allStepsDone ? nowMs + (endOfAct ? STORY_ACT_COOLDOWN_MS : STORY_CHAPTER_COOLDOWN_MS) : Number(prog.chapterCooldownUntilMs || 0);
    const nextProg: StoryCampaignProgress = {
      ...prog,
      completedStepsByChapter: {...(prog.completedStepsByChapter || {}), [activeCh.id]: nextCompletedIds,},
      stepBaselines: nextStepBaselines,
      objectiveCooldownUntilMs: nowMs + STORY_OBJECTIVE_COOLDOWN_MS,
      chapterCooldownUntilMs: nextChapterCooldownMs,
      chapterCooldownForId: allStepsDone ? activeCh.id : prog.chapterCooldownForId,
      updatedAtMs: nowMs,
    };
    saveStoryProgressToStorage(nextProg);
    set({ player: nextPlayer, storyProgress: nextProg });
    if (nextObj) {
      toast.success(
        `Step ${activeStepIdx + 1}/${totalSteps} Complete (${activeObj.shortLabel || turfSpec.assetName})! Next: ${nextObj.shortLabel || nextObj.label}`,
        { id: `story-step-complete-${activeCh.id}-${activeStepIdx}` }
      );
    } else {toast.success(`All ${totalSteps} Objectives Complete for Ch.${activeCh.number}! Ready to advance chapter.`, { id: `story-all-complete-${activeCh.id}` });}
    get().onGameStoryAction?.("tap_3d");
  },
  hydrateStoryForPlayer: (userId?: string) => {
    const st = get();
    const uid = userId || st.player?.user_id || "boss_local";
    let loaded = loadStoryProgressFromStorage(uid);
    const activeCh = STORY_CHAPTERS[loaded.currentChapterIndex || 0];
    if (activeCh && st.player) {loaded = ensureActiveStepBaseline(loaded, activeCh, st.player, st.derived); saveStoryProgressToStorage(loaded);}
    set({ storyProgress: loaded });
    if (st.player) {get().onGameStoryAction?.("hydrate_story");}
  },
  openStoryModal: (
    chapterIdx?: number,
    startDialogueIdx = 0,
    mode: "intro" | "mission" | "cleared" | "manual" = "manual"
  ) => {
    const st = get();
    let prog: StoryCampaignProgress = st.storyProgress || createInitialStoryProgress();
    const targetIdx = typeof chapterIdx === "number" ? Math.max(0, Math.min(STORY_CHAPTERS.length - 1, chapterIdx)) : prog.currentChapterIndex;
    const ch = STORY_CHAPTERS[targetIdx] || STORY_CHAPTERS[0];
    const seenIntro = new Set(prog.seenIntroChapterIds || []);
    if (ch && !seenIntro.has(ch.id)) {seenIntro.add(ch.id);}
    if (ch && st.player) {prog = ensureActiveStepBaseline(prog, ch, st.player, st.derived);}
    const updatedProg: StoryCampaignProgress = {...prog, seenIntroChapterIds: Array.from(seenIntro), updatedAtMs: Date.now(),};
    saveStoryProgressToStorage(updatedProg);
    set({storyProgress: updatedProg, storyModalOpen: true, storyViewingChapterIdx: targetIdx, activeDialogueIndex: Math.max(0, startDialogueIdx),});
    if (st.player) {get().onGameStoryAction?.("story_sync");}
  },
  closeStoryModal: () => {set({ storyModalOpen: false });},
  setActiveDialogueIndex: (idx: number) => {set({ activeDialogueIndex: Math.max(0, idx) });},
  advanceDialogue: () => {
    const st = get();
    const viewingIdx = typeof st.storyViewingChapterIdx === "number" ? st.storyViewingChapterIdx : st.storyProgress?.currentChapterIndex || 0;
    const ch = STORY_CHAPTERS[viewingIdx] || STORY_CHAPTERS[0];
    if (!ch) return;
    const maxStep = ch.openingScene.length + 1;
    const nextStep = Math.min(maxStep, (st.activeDialogueIndex || 0) + 1);
    set({ activeDialogueIndex: nextStep });
  },
  prevDialogue: () => {
    const st = get();
    const prevStep = Math.max(0, (st.activeDialogueIndex || 0) - 1);
    set({ activeDialogueIndex: prevStep });
  },
  triggerStoryEvent: (event: StoryTriggerEvent) => {
    const st = get();
    let prog: StoryCampaignProgress = st.storyProgress || createInitialStoryProgress();
    const activeIdx = prog.currentChapterIndex || 0;
    const ch = STORY_CHAPTERS[activeIdx] || STORY_CHAPTERS[0];
    if (!ch) return;
    if (event === "chapter_cleared") {
      if ((prog.seenClearedChapterIds || []).includes(ch.id)) return;
      if (Date.now() < Number(prog.chapterCooldownUntilMs || 0)) return;
      const nextProg: StoryCampaignProgress = {...prog, seenClearedChapterIds: [...(prog.seenClearedChapterIds || []), ch.id], updatedAtMs: Date.now(),};
      saveStoryProgressToStorage(nextProg);
      set({storyProgress: nextProg, storyModalOpen: true, storyViewingChapterIdx: activeIdx, activeDialogueIndex: ch.openingScene.length + 1,});
      return;
    }
    if (!(prog.seenIntroChapterIds || []).includes(ch.id)) {
      if (st.player) {prog = ensureActiveStepBaseline(prog, ch, st.player, st.derived);}
      const nextProg: StoryCampaignProgress = {
        ...prog,
        seenIntroChapterIds: [...(prog.seenIntroChapterIds || []), ch.id],
        seenEvents: (prog.seenEvents || []).includes(event) ? prog.seenEvents : [...(prog.seenEvents || []), event],
        updatedAtMs: Date.now(),
      };
      saveStoryProgressToStorage(nextProg);
      set({storyProgress: nextProg, storyModalOpen: true, storyViewingChapterIdx: activeIdx, activeDialogueIndex: 0,});
    }
  },
  selectStoryChoice: (chapterId: string, choiceId: string) => {
    const st = get();
    const prog: StoryCampaignProgress = st.storyProgress || createInitialStoryProgress();
    if (prog.choicesByChapter?.[chapterId]) {return;}
    const ch = STORY_CHAPTERS.find((c) => c.id === chapterId);
    if (!ch) return;
    const opt = ch.choice.options.find((o) => o.id === choiceId);
    if (!opt) return;
    const alreadyClaimed = (prog.claimedChoiceRewardChapters || []).includes(chapterId);
    const nextRep = { ...(prog.reputationScores || { ghost: 0, hustler: 0, enforcer: 0, protector: 0 }) };
    if (!alreadyClaimed) {nextRep[opt.reputationTone] = (nextRep[opt.reputationTone] || 0) + 1;}
    let nextBond = Number(prog.kojoBondScore ?? 10);
    let nextSafety = Number(prog.kojoSafetyScore ?? 10);
    let nextAmbition = Number(prog.kojoAmbitionScore ?? 10);
    if (!alreadyClaimed) {
      if (opt.kojoImpact === "protect") {nextBond += 2; nextSafety += 2;} else if (opt.kojoImpact === "empower") {nextBond += 1; nextAmbition += 2;} else if (opt.kojoImpact === "endanger") {nextAmbition += 2; nextSafety = Math.max(1, nextSafety - 1);}
    }
    const nextProg: StoryCampaignProgress = {
      ...prog,
      choicesByChapter: {...(prog.choicesByChapter || {}), [chapterId]: choiceId,},
      claimedChoiceRewardChapters: alreadyClaimed ? prog.claimedChoiceRewardChapters : [...(prog.claimedChoiceRewardChapters || []), chapterId],
      reputationScores: nextRep,
      kojoBondScore: nextBond,
      kojoSafetyScore: nextSafety,
      kojoAmbitionScore: nextAmbition,
      updatedAtMs: Date.now(),
    };
    saveStoryProgressToStorage(nextProg);
    if (!alreadyClaimed && st.player) {
      const nowSec = typeof st.now === "function" ? st.now() : Date.now() / 1000;
      const nextPlayer = JSON.parse(JSON.stringify(st.player));
      const xpDelta = Math.max(0, Math.trunc(Number(opt.rewardXp || 0)));
      const spDelta = Math.max(0, Math.trunc(Number(opt.rewardSp || 0)));
      const dirtyReward = Math.max(0, Math.trunc(Number((opt as any).rewardDirty || (opt as any).dirty || 0)));
      const cleanReward = Math.max(0, Math.trunc(Number((opt as any).rewardClean || (opt as any).clean || 0)));
      const heatDelta = Number(opt.heatDelta || 0);
      const respectDelta = Number(opt.rivalryDelta || 0);
      if (dirtyReward > 0) {
        addCash(nextPlayer, "dirty", BigInt(dirtyReward));
        recordCash(nextPlayer, nowSec, dirtyReward, "dirty", "Story Campaign", `Ch.${ch.number} Choice: ${opt.label}`);
        nextPlayer.lifetime = (BigInt(nextPlayer.lifetime || "0") + BigInt(dirtyReward)).toString();
      }
      if (cleanReward > 0) {addCash(nextPlayer, "clean", BigInt(cleanReward)); recordCash(nextPlayer, nowSec, cleanReward, "clean", "Story Campaign", `Ch.${ch.number} Choice: ${opt.label}`);}
      if (xpDelta > 0) {nextPlayer.xp = Number(nextPlayer.xp || 0) + xpDelta;}
      if (spDelta > 0) {nextPlayer.skill_points = Number(nextPlayer.skill_points || 0) + spDelta;}
      nextPlayer.level = Math.max(1, Number(nextPlayer.level || 1));
      while (nextPlayer.xp >= xpNeeded(nextPlayer.level)) {
        nextPlayer.xp -= xpNeeded(nextPlayer.level);
        nextPlayer.level += 1;
        nextPlayer.skill_points = Number(nextPlayer.skill_points || 0) + 1;
      }
      if (opt.specialAchievementId) {
        if (!nextPlayer.story_special_achievements || typeof nextPlayer.story_special_achievements !== "object") {nextPlayer.story_special_achievements = {};}
        nextPlayer.story_special_achievements[opt.specialAchievementId] = nowSec;
      }
      if (heatDelta !== 0) {nextPlayer.heat = Math.max(0, Math.min(100, Number(nextPlayer.heat || 0) + heatDelta));}
      if (respectDelta !== 0) {
        if (!nextPlayer.prestige || typeof nextPlayer.prestige !== "object") {nextPlayer.prestige = { count: 0, respect: 0, mult: 1 };}
        nextPlayer.prestige.respect = Math.max(0, Number(nextPlayer.prestige.respect || 0) + Math.round(respectDelta * 0.25));
      }
      if (nextPlayer.worldSim?.districts && typeof nextPlayer.worldSim.districts === "object") {
        Object.values(nextPlayer.worldSim.districts).forEach((dist: any) => {
          if (!dist || typeof dist !== "object") return;
          if (dist.controllerId === "player") {
            const loyBoost = Math.round(respectDelta * 0.35);
            if (loyBoost !== 0) {dist.loyalty = Math.max(0, Math.min(100, Number(dist.loyalty || 50) + loyBoost));}
            if (heatDelta !== 0) {dist.heat = Math.max(0, Math.min(100, Number(dist.heat || 20) + Math.round(heatDelta * 0.4)));}
          }
        });
      }
      const logMsg = `STORY CH.${ch.number} DECREE: "${opt.label}"`;
      if (Array.isArray(nextPlayer.log)) {nextPlayer.log = [{ t: nowSec, msg: logMsg }, ...nextPlayer.log].slice(0, 80);}
      nextPlayer.power = calcPower(nextPlayer, nowSec);
      const nextDerived = calcDerived(nextPlayer, nowSec);
      const nextNews = [`DECREE CH.${ch.number}: ${opt.label}`, ...(Array.isArray(st.news) ? st.news : []),].slice(0, 25);
      playClick("confirm");
      set({player: nextPlayer, derived: nextDerived, storyProgress: nextProg, news: nextNews,});
      st.save?.();
    } else {playClick("tap"); set({ storyProgress: nextProg });}
  },
  completeCurrentStoryChapter: () => {
    const st = get();
    const prog: StoryCampaignProgress = st.storyProgress || createInitialStoryProgress();
    const activeIdx = prog.currentChapterIndex || 0;
    const ch = STORY_CHAPTERS[activeIdx] || STORY_CHAPTERS[0];
    if (!ch || !st.player) return;
    const evalState = evaluateChapterState(ch, st.player, st.derived, prog);
    if (!evalState.allDone) {toast.info(`Complete all ${evalState.objectives.length} sequential chapter objectives one at a time first!`); return;}
    const nowMs = Date.now();
    const actEnd = isActFinalChapter(ch);
    let chapterCooldownUntilMs = Number(prog.chapterCooldownUntilMs || 0);
    if (prog.chapterCooldownForId !== ch.id) {
      chapterCooldownUntilMs = nowMs + (actEnd ? STORY_ACT_COOLDOWN_MS : STORY_CHAPTER_COOLDOWN_MS);
      const seededProg: StoryCampaignProgress = {...prog, chapterCooldownUntilMs, chapterCooldownForId: ch.id, updatedAtMs: nowMs,};
      saveStoryProgressToStorage(seededProg);
      set({ storyProgress: seededProg });
    }
    if (nowMs < chapterCooldownUntilMs) {
      toast.info(
        actEnd
          ? "House Block C is consolidating power across the entire district—let the streets settle before launching the next act."
          : "Your crew is still fortifying this territory—let the block settle before expanding into the next turf.",
        { id: "story-hidden-chapter-cooldown" }
      );
      return;
    }
    const alreadyCompleted = (prog.completedChapterIds || []).includes(ch.id);
    const completedIds = alreadyCompleted ? prog.completedChapterIds : [...(prog.completedChapterIds || []), ch.id];
    const isFinalChapter = activeIdx >= STORY_CHAPTERS.length - 1;
    const nextIdx = isFinalChapter ? activeIdx : activeIdx + 1;
    const nextCh = STORY_CHAPTERS[nextIdx];
    const nextSeenIntro = new Set(prog.seenIntroChapterIds || []);
    if (!isFinalChapter && nextCh) {nextSeenIntro.add(nextCh.id);}
    const nowSec = typeof st.now === "function" ? st.now() : Date.now() / 1000;
    const nextPlayer = JSON.parse(JSON.stringify(st.player));
    const reward = ch.completionReward;
    if (!alreadyCompleted && reward) {
      const xpBonus = Math.max(0, Math.trunc(Number(reward.xp || 0)));
      const respectBonus = Math.max(0, Math.trunc(Number(reward.respect || 0)));
      const dirtyBonus = Math.max(0, Math.trunc(Number((reward as any).dirty || (reward as any).rewardDirty || 0)));
      const cleanBonus = Math.max(0, Math.trunc(Number((reward as any).clean || (reward as any).rewardClean || 0)));
      if (dirtyBonus > 0) {
        addCash(nextPlayer, "dirty", BigInt(dirtyBonus));
        recordCash(nextPlayer, nowSec, dirtyBonus, "dirty", "Story Campaign", `Chapter ${ch.number} Cleared: ${ch.title}`);
        nextPlayer.lifetime = (BigInt(nextPlayer.lifetime || "0") + BigInt(dirtyBonus)).toString();
      }
      if (cleanBonus > 0) {addCash(nextPlayer, "clean", BigInt(cleanBonus)); recordCash(nextPlayer, nowSec, cleanBonus, "clean", "Story Campaign", `Chapter ${ch.number} Cleared: ${ch.title}`);}
      if (xpBonus > 0) {nextPlayer.xp = Number(nextPlayer.xp || 0) + xpBonus;}
      nextPlayer.level = Math.max(1, Number(nextPlayer.level || 1));
      while (nextPlayer.xp >= xpNeeded(nextPlayer.level)) {
        nextPlayer.xp -= xpNeeded(nextPlayer.level);
        nextPlayer.level += 1;
        nextPlayer.skill_points = Number(nextPlayer.skill_points || 0) + 1;
      }
      if (respectBonus > 0) {
        if (!nextPlayer.prestige || typeof nextPlayer.prestige !== "object") {nextPlayer.prestige = { count: 0, respect: 0, mult: 1 };}
        nextPlayer.prestige.respect = Number(nextPlayer.prestige.respect || 0) + Math.max(1, Math.round(respectBonus * 0.3));
      }
      if (nextPlayer.worldSim?.districts && typeof nextPlayer.worldSim.districts === "object") {
        Object.values(nextPlayer.worldSim.districts).forEach((dist: any) => {if (dist && dist.controllerId === "player") {dist.loyalty = Math.max(0, Math.min(100, Number(dist.loyalty || 50) + 4));}});
      }
      if (ch.number >= 1 && ch.number <= NEW_TURF_PLOT_ORDER.length) {
        const clearedZoneId = NEW_TURF_PLOT_ORDER[ch.number - 1];
        if (clearedZoneId) {
          if (!nextPlayer.pacified_turfs || typeof nextPlayer.pacified_turfs !== "object") {nextPlayer.pacified_turfs = {};}
          nextPlayer.pacified_turfs[clearedZoneId] = nowSec;
          if (!nextPlayer.gang_reputation || typeof nextPlayer.gang_reputation !== "object") {nextPlayer.gang_reputation = {};}
          const prevZoneRep = Number(nextPlayer.gang_reputation[clearedZoneId] || 0);
          nextPlayer.gang_reputation[clearedZoneId] = Math.max(prevZoneRep, 65);
          const turfMeta = EMPIRE_TURF_BY_ID[clearedZoneId];
          const parentId = turfMeta?.parentDistrictId;
          if (parentId && nextPlayer.worldSim?.districts?.[parentId]) {const wd = nextPlayer.worldSim.districts[parentId]; wd.loyalty = Math.min(100, Number(wd.loyalty || 50) + 8);}
          if (!Array.isArray(nextPlayer.turf_feed)) nextPlayer.turf_feed = [];
          nextPlayer.turf_feed.unshift({
            id: `story_turf_${ch.number}_${Math.floor(nowSec * 1000)}`,
            t: nowSec,
            districtId: clearedZoneId,
            districtName: ch.title,
            faction: nextPlayer.name || "Your Syndicate",
            kind: "captured",
            msg: `${nextPlayer.name || "Your Syndicate"} pacified Turf ${ch.number} (${ch.title}) — Gang Rep now ${nextPlayer.gang_reputation[clearedZoneId]}%!`,
          });
          nextPlayer.turf_feed = nextPlayer.turf_feed.slice(0, 25);
        }
      }
    }
    if (nextPlayer.cooldowns && typeof nextPlayer.cooldowns === "object") {nextPlayer.cooldowns.launder_until = 0; nextPlayer.cooldowns.front = {};}
    const nextBaselines = { ...(prog.chapterBaselines || {}) };
    const nextCompletedStepsByChapter = { ...(prog.completedStepsByChapter || {}) };
    if (!isFinalChapter && nextCh) {nextBaselines[nextCh.id] = capturePlayerBaselineSnapshot(nextPlayer, nextCh.number); nextCompletedStepsByChapter[nextCh.id] = [];}
    let nextProg: StoryCampaignProgress = {
      ...prog,
      currentChapterIndex: nextIdx,
      completedChapterIds: completedIds,
      seenIntroChapterIds: Array.from(nextSeenIntro),
      chapterBaselines: nextBaselines,
      completedStepsByChapter: nextCompletedStepsByChapter,
      objectiveCooldownUntilMs: 0,
      chapterCooldownUntilMs: 0,
      chapterCooldownForId: "",
      updatedAtMs: Date.now(),
    };
    if (!isFinalChapter && nextCh) {nextProg = ensureActiveStepBaseline(nextProg, nextCh, nextPlayer, st.derived);}
    saveStoryProgressToStorage(nextProg);
    const unlocks = !isFinalChapter && nextCh ? CHAPTER_UNLOCK_LABELS[nextCh.number] || [] : [];
    const unlockNote = unlocks.length > 0 ? ` · Unlocked: ${unlocks.join(", ")}` : "";
    const clearMsg = `CHAPTER ${ch.number} CLEARED: ${ch.title}${unlockNote}`;
    if (Array.isArray(nextPlayer.log)) {nextPlayer.log = [{ t: nowSec, msg: clearMsg }, ...nextPlayer.log].slice(0, 80);}
    nextPlayer.power = calcPower(nextPlayer, nowSec);
    const nextDerived = calcDerived(nextPlayer, nowSec);
    const nextNews = [clearMsg, ...(Array.isArray(st.news) ? st.news : []),].slice(0, 25);
    playClick("confirm");
    if (isFinalChapter) {
      set({player: nextPlayer, derived: nextDerived, news: nextNews, storyProgress: nextProg, storyModalOpen: false,});
      st.save?.();
      toast.success("All 33 Obuasi Turfs + The Golden Stool Finale Complete! Welcome to the Big Man Epoch!");
      return;
    }
    set({player: nextPlayer, derived: nextDerived, news: nextNews, storyProgress: nextProg, storyViewingChapterIdx: nextIdx, activeDialogueIndex: 0,});
    get().onGameStoryAction?.("chapter_advance");
    st.save?.();
    if (unlocks.length > 0) {toast.success(`Chapter ${nextCh.number} Unlocked: ${unlocks.join(", ")}`);} else {toast.success(`Advancing to Chapter ${nextCh.number}: ${nextCh.title}`);}
  },
  restartStoryFromBeginning: () => {get().resetStoryCampaign({ openModal: true });},
  resetStoryCampaign: (opts?: { openModal?: boolean }) => {
    const st = get();
    const uid = st.player?.user_id || st.storyProgress?.userId || "boss_local";
    clearStoryProgressStorage(uid);
    let fresh = createInitialStoryProgress(uid);
    if (st.player) {fresh = ensureActiveStepBaseline(fresh, STORY_CHAPTERS[0], st.player, st.derived);}
    if (opts?.openModal) {fresh.seenIntroChapterIds = [STORY_CHAPTERS[0].id];}
    saveStoryProgressToStorage(fresh);
    set({storyProgress: fresh, storyModalOpen: Boolean(opts?.openModal), storyViewingChapterIdx: 0, activeDialogueIndex: 0,});
    if (st.player) {get().onGameStoryAction?.("story_sync");}
  },
  jumpToStoryChapter: (chapterIdx: number, opts?: { openModal?: boolean }) => {
    const st = get();
    const prog: StoryCampaignProgress = st.storyProgress || createInitialStoryProgress();
    const clampedIdx = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, chapterIdx));
    const completedIds = STORY_CHAPTERS.slice(0, clampedIdx).map((c) => c.id);
    const seenIntroIds = STORY_CHAPTERS.slice(0, clampedIdx + 1).map((c) => c.id);
    const targetCh = STORY_CHAPTERS[clampedIdx];
    const nextBaselines = { ...(prog.chapterBaselines || {}) };
    const nextCompletedSteps = { ...(prog.completedStepsByChapter || {}) };
    if (targetCh && st.player) {nextBaselines[targetCh.id] = capturePlayerBaselineSnapshot(st.player, targetCh.number); nextCompletedSteps[targetCh.id] = [];}
    let nextProg: StoryCampaignProgress = {
      ...prog,
      currentChapterIndex: clampedIdx,
      completedChapterIds: completedIds,
      seenIntroChapterIds: seenIntroIds,
      chapterBaselines: nextBaselines,
      completedStepsByChapter: nextCompletedSteps,
      updatedAtMs: Date.now(),
    };
    if (targetCh && st.player) {nextProg = ensureActiveStepBaseline(nextProg, targetCh, st.player, st.derived);}
    saveStoryProgressToStorage(nextProg);
    set({storyProgress: nextProg, storyViewingChapterIdx: clampedIdx, activeDialogueIndex: 0, ...(opts?.openModal ? { storyModalOpen: true } : {}),});
    if (st.player) {get().onGameStoryAction?.("story_sync");}
  },
  unlockAllStoryChapters: () => {
    const st = get();
    const prog: StoryCampaignProgress = st.storyProgress || createInitialStoryProgress();
    const allIds = STORY_CHAPTERS.map((c) => c.id);
    const nextProg: StoryCampaignProgress = {
      ...prog,
      currentChapterIndex: STORY_CHAPTERS.length - 1,
      completedChapterIds: allIds,
      seenIntroChapterIds: allIds,
      seenClearedChapterIds: allIds,
      wonFightChapterIds: allIds,
      updatedAtMs: Date.now(),
    };
    saveStoryProgressToStorage(nextProg);
    set({storyProgress: nextProg, storyViewingChapterIdx: STORY_CHAPTERS.length - 1,});
  },
  onGameStoryAction: (action: string) => {
    const st = get();
    if (!st.player) return;
    let prog: StoryCampaignProgress = st.storyProgress || createInitialStoryProgress();
    const activeIdx = prog.currentChapterIndex || 0;
    const activeCh = STORY_CHAPTERS[activeIdx];
    if (!activeCh) return;
    prog = ensureActiveStepBaseline(prog, activeCh, st.player, st.derived);
    const actionToTriggerMap: Record<string, StoryTriggerEvent> = {
      claim_first_business: "first_hustle",
      buy_hustle: "first_hustle",
      plot_build: "first_hustle",
      buy_front: "first_launder",
      launder: "first_launder",
      collect_batch: "first_launder",
      upgrade: "first_vault_upgrade",
      hire: "first_crew_recruit",
      craft: "first_craft",
      craft_collect: "first_craft",
      heist_start: "first_heist",
      heist_resolve: "first_heist",
      land_buy: "first_plot",
      plot_buy: "first_plot",
      plot_unlock: "first_plot",
      turf_war_action: "first_rival_clash",
      turf_tribute: "first_plot",
      mine_start: "first_mine_rig",
      mine_upgrade: "first_mine_rig",
      upgrade_boss_stat: "first_skill",
      upgrade_boss_perk: "first_skill",
      rival_op: "first_rival_clash",
      pvp_raid_loot: "first_rival_clash",
      ranked_clash: "first_rival_clash",
    };
    const mappedEvent = actionToTriggerMap[action];
    let seenEvents = prog.seenEvents || [];
    let progressMutated = false;
    if (mappedEvent && !seenEvents.includes(mappedEvent)) {seenEvents = [...seenEvents, mappedEvent]; progressMutated = true;}
    const nowMs = Date.now();
    const inObjectiveCooldown = STORY_OBJECTIVE_COOLDOWN_MS > 0 && nowMs < Number(prog.objectiveCooldownUntilMs || 0);
    if (inObjectiveCooldown) {
      if (progressMutated) {
        const nextProg: StoryCampaignProgress = {...prog, seenEvents, updatedAtMs: nowMs,};
        saveStoryProgressToStorage(nextProg);
        set({ storyProgress: nextProg });
      }
      return;
    }
    let workingProg: StoryCampaignProgress = { ...prog, seenEvents };
    let workingPlayer = st.player;
    let playerCooldownCleared = false;
    let stepsCompletedThisCall = 0;
    let lastNextObj: StoryObjectiveEval | undefined;
    let lastCompletedStepIdx = 0;
    let totalStepsForChapter = 3;
    for (let guard = 0; guard < 8; guard++) {
      const evalState = evaluateChapterState(activeCh, workingPlayer, st.derived, workingProg);
      totalStepsForChapter = Math.max(1, evalState.objectives.length);
      const validObjIds = new Set(evalState.objectives.map((o) => o.id));
      const completedIds = (workingProg.completedStepsByChapter?.[activeCh.id] || []).filter((id) => validObjIds.has(id));
      const activeStepIdx = completedIds.length;
      const activeObj = evalState.objectives[activeStepIdx];
      if (!activeObj || !activeObj.done || completedIds.includes(activeObj.id)) {break;}
      const nextCompletedIds = [...completedIds, activeObj.id];
      const nextStepBaselines = { ...(workingProg.stepBaselines || {}) };
      const nextObj = evalState.objectives[activeStepIdx + 1];
      if (nextObj) {
        nextStepBaselines[`${activeCh.id}__${nextObj.id}`] = capturePlayerBaselineSnapshot(workingPlayer, activeCh.number);
        if (
          (nextObj.currency === "clean" || nextObj.glowTag === "laundering_front") && workingPlayer?.cooldowns && typeof workingPlayer.cooldowns === "object" &&
          (Number(workingPlayer.cooldowns.launder_until || 0) > 0 || Object.keys(workingPlayer.cooldowns.front || {}).length > 0)
        ) {workingPlayer = {...workingPlayer, cooldowns: { ...workingPlayer.cooldowns, launder_until: 0, front: {} },}; playerCooldownCleared = true;}
      }
      const allStepsDone = nextCompletedIds.length >= totalStepsForChapter;
      const endOfAct = isActFinalChapter(activeCh);
      const nextChapterCooldownMs = allStepsDone ? nowMs + (endOfAct ? STORY_ACT_COOLDOWN_MS : STORY_CHAPTER_COOLDOWN_MS) : Number(workingProg.chapterCooldownUntilMs || 0);
      workingProg = {
        ...workingProg,
        completedStepsByChapter: {...(workingProg.completedStepsByChapter || {}), [activeCh.id]: nextCompletedIds,},
        stepBaselines: nextStepBaselines,
        objectiveCooldownUntilMs: nowMs + STORY_OBJECTIVE_COOLDOWN_MS,
        chapterCooldownUntilMs: nextChapterCooldownMs,
        chapterCooldownForId: allStepsDone ? activeCh.id : workingProg.chapterCooldownForId,
        updatedAtMs: nowMs,
      };
      stepsCompletedThisCall += 1;
      lastCompletedStepIdx = activeStepIdx;
      lastNextObj = nextObj;
      if (allStepsDone) break;
    }
    if (stepsCompletedThisCall > 0) {
      saveStoryProgressToStorage(workingProg);
      const finalCompletedIds = workingProg.completedStepsByChapter?.[activeCh.id] || [];
      const allStepsDone = finalCompletedIds.length >= totalStepsForChapter;
      const isAlreadyCompleted = (prog.completedChapterIds || []).includes(activeCh.id);
      const isAlreadySeenCleared = (prog.seenClearedChapterIds || []).includes(activeCh.id);
      if (allStepsDone && !isAlreadyCompleted && !isAlreadySeenCleared) {
        const nextNews = [`STORY MISSION READY: Ch.${activeCh.number} "${activeCh.title}" objectives complete!`, ...(Array.isArray(st.news) ? st.news : []),].slice(0, 25);
        set({storyProgress: workingProg, news: nextNews, ...(playerCooldownCleared ? { player: workingPlayer } : {}),});
        toast.success(`All ${totalStepsForChapter} Objectives Complete for Ch.${activeCh.number}! Open Story to advance chapter.`, { id: `story-ch-ready-${activeCh.id}` });
      } else {
        set({storyProgress: workingProg, ...(playerCooldownCleared ? { player: workingPlayer } : {}),});
        if (lastNextObj) {
          toast.success(
            `Step ${lastCompletedStepIdx + 1}/${totalStepsForChapter} Complete! Next Objective: ${lastNextObj.shortLabel || lastNextObj.label}`,
            { id: `story-step-complete-${activeCh.id}-${lastCompletedStepIdx}` }
          );
        }
      }
      return;
    }
    if (progressMutated) {
      const nextProg: StoryCampaignProgress = {...prog, seenEvents, updatedAtMs: Date.now(),};
      saveStoryProgressToStorage(nextProg);
      set({ storyProgress: nextProg });
    }
  },
});
