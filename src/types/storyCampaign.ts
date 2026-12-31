export type StoryCharacterId =
  | "protagonist" | "kojo" | "mensah" | "esi" | "abena" | "kweku" | "ama" | "tetteh" | "akua" | "baba" | "adjei" | "minister" | "nana" | "goldtooth";
export type StoryCircleBeatNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type StoryCircleBeatCode =
  | "YOU" | "NEED" | "GO" | "SEARCH" | "FIND" | "TAKE" | "RETURN" | "CHANGE";
export type StoryGreedPillar =
  | "self_made" | "corporate" | "political" | "chieftaincy" | "coalition";
export type KojoChoiceImpact = "protect" | "empower" | "endanger";
export type KojoFateStatus =
  | "Brother-in-Arms · Safe & Loyal"
  | "Right-Hand General · Rising Hard"
  | "In the Crosshairs · High Heat on Kojo"
  | "Sovereign Co-Founder of Obuasi"
  | "Shadow General of the Ridge"
  | "Wounded Survivor of Shaft 4"
  | "Martyr of the Mines Quarters"
  | "Holding the Rear · Free on the Ridge"
  | "Loyal Brother · Watching Boateng Unravel"
  | "Pinned in the Crosshairs · High Heat"
  | "Standing by Your Side · Unbroken";
export type StorySystemIconKey =
  | "empire"
  | "front"
  | "vault"
  | "heat"
  | "crew"
  | "market"
  | "locker"
  | "buffs"
  | "workshop"
  | "contraband"
  | "heist"
  | "clinic"
  | "daily"
  | "farm"
  | "methlab"
  | "mining"
  | "rivals"
  | "skills"
  | "blackmail"
  | "confidante"
  | "war"
  | "betting"
  | "areadon"
  | "luxury"
  | "bigman"
  | "prestige"
  | "wealth"
  | "power"
  | "level"
  | "trophy";
export type StoryTriggerEvent =
  | "game_start"
  | "first_hustle"
  | "first_launder"
  | "first_vault_upgrade"
  | "first_crew_recruit"
  | "first_craft"
  | "first_heist"
  | "first_plot"
  | "first_mine_rig"
  | "first_skill"
  | "first_rival_clash"
  | "chapter_cleared"
  | "manual";
export interface StoryCharacter {
  id: StoryCharacterId;
  name: string;
  role: string;
  location: string;
  accentHex: string;
  faction?: StoryGreedPillar;
  bio?: string;
  streetTerm?: string;
}
export interface StoryDialogueLine {
  speaker: StoryCharacterId;
  text: string;
  emotion?: string;
  sceneCaption?: string;
  speakerLabelOverride?: string;
  triggersFightPopup?: boolean;
  isPostFightContinuation?: boolean;
  panelId?: string;
  panelIndex?: number;
  cameraShot?: string;
  visualTag?: string;
  subtext?: string;
  accentColor?: string;
  ambientSfx?: string;
  location?: string;
}
export interface StoryChoice {
  id: string;
  label: string;
  tag?: string;
  description?: string;
  rewardText?: string;
  reply: string;
  speakerAfter: StoryCharacterId;
  reputationTone: "ghost" | "hustler" | "enforcer" | "protector";
  kojoImpact?: KojoChoiceImpact;
  kojoFateNote?: string;
  heatDelta?: number;
  rivalryDelta?: number;
  rivalTargetName?: string;
  rewardClean?: number;
  rewardDirty?: number;
  rewardSp?: number;
  rewardXp?: number;
  specialAchievementId?: string;
  specialAchievementTitle?: string;
}
export interface StoryTutorialStep {
  title: string;
  detail: string;
  targetTab?: string;
  targetMoreTab?: string;
  actionLabel?: string;
  iconKey?: StorySystemIconKey;
}
export interface StoryObjectiveEval {
  id: string;
  label: string;
  shortLabel?: string;
  hint: string;
  currentText: string;
  targetText: string;
  progressPct: number;
  done: boolean;
  targetTab?: string;
  targetMoreTab?: string;
  actionLabel?: string;
  iconKey?: StorySystemIconKey;
  strategic?: boolean;
  stepNumber?: number;
  isRevealed?: boolean;
  isLockedSequential?: boolean;
  glowTag?: string;
  objectiveType?: string;
  currency?: "dirty" | "clean";
  heistId?: string;
  targetSec?: number;
  chapterNumber?: number;
}
export interface StoryChapterCompletionReward {
  dirtyCash: number;
  cleanCash: number;
  xp: number;
  respect: number;
  titleGranted?: string;
}
export interface StoryChapterFightSpec {
  chapterNumber: number;
  rivalId: string;
  enemyName: string;
  enemyRole: string;
  enemyFaction: string;
  arenaLabel: string;
  thrillerHook: string;
  challengeBadge: string;
  taunt: string;
  victoryLine: string;
  basePower: number;
  scaledAttack: number;
  scaledDefense: number;
  effectivePower: number;
  atkDeltaPct: number;
  defDeltaPct: number;
  stanceId: string;
  stanceName: string;
  stanceTip: string;
  counterMove: string;
}
export interface ChapterBaselineSnapshot {
  lifetime: number;
  clean: number;
  dirty: number;
  businesses: number;
  crew: number;
  plots: number;
  gear: number;
  power: number;
  level: number;
  hitsWon: number;
  heistsRun: number;
  totalTaps?: number;
  idleCollections?: number;
  repairActions?: number;
  washBatches?: number;
  missionTurfTaps?: number;
  actionTick?: number;
  dirtyHustleEarned?: number;
  cleanLaunderedEarned?: number;
  dirtyStoryEarned?: number;
  cleanStoryEarned?: number;
  vaultActions?: number;
  statementViewedCount?: number;
  crewTrained?: number;
  crewHealed?: number;
  lawyerUsed?: number;
  lieLowUsed?: number;
  contractsClaimed?: number;
  fortificationsPlaced?: number;
  farmHarvested?: number;
  methlabClaimed?: number;
  miningClaimed?: number;
  workshopClaimed?: number;
  mercsRented?: number;
  betsPlaced?: number;
  skillsUpgraded?: number;
  rivalHits?: number;
  storyHeistsCompleted?: number;
  completedHeistIds?: string[];
  fightsWon?: number;
  smuggleRuns?: number;
  smuggledUnits?: number;
  smuggledByItem?: Record<string, number>;
  convertedAgentsByOp?: Record<string, number>;
  opAgentWinsBy?: Record<string, number>;
  carChaseBestSec?: number;
  carChaseRuns?: number;
  rivalRaidsBy?: Record<string, number>;
  farmHarvestedBy?: Record<string, number>;
  miningClaimedBy?: Record<string, number>;
  methlabClaimedBy?: Record<string, number>;
  raidsSurvived?: number;
  luxuryOwnedCount?: number;
  capturedAtMs: number;
}
export interface YamPhoneClue {
  id: string;
  sender: string;
  senderTag: string;
  timestamp: string;
  message: string;
  gpsTag?: string;
  anomalyNote?: string;
  kind: "burner_clue" | "sister_check" | "nii_alert" | "boateng_order";
}
export interface TabloidShred {
  masthead: string;
  dateLabel: string;
  headline: string;
  subhead: string;
  ironyTag?: string;
}
export interface StoryJournalEntry {
  dateLabel: string;
  tone: "hopeful" | "uneasy" | "fractured" | "haunted" | "resolute";
  text: string;
}
export interface StoryObjectiveFlavor {
  label?: string;
  shortLabel?: string;
  hint?: string;
}
export interface StoryChapterDefinition {
  id: string;
  number: number;
  actNumber: 1 | 2 | 3 | 4 | 5;
  actTitle: string;
  actAtmosphere?: string;
  circleStep: StoryCircleBeatNumber;
  greedPillar: StoryGreedPillar;
  title: string;
  subtitle: string;
  arcNote?: string;
  voltaGoalpost?: string;
  lungTollLevel?: 0 | 1 | 2 | 3;
  yamPhoneClue?: YamPhoneClue;
  tabloidShred?: TabloidShred;
  journalEntry?: StoryJournalEntry;
  objectiveFlavor?: Record<string, StoryObjectiveFlavor>;
  strategyTip?: string;
  kojoStakes?: string;
  streetGlossary?: Array<{ term: string; meaning: string }>;
  location: string;
  systemFocus: string;
  primaryIconKey?: StorySystemIconKey;
  themeColor?: string;
  completionReward?: StoryChapterCompletionReward;
  difficultyTier?: number;
  difficultyLabel?: string;
  triggerEvent: StoryTriggerEvent;
  openingScene: StoryDialogueLine[];
  choice: {prompt: string; context?: string; options: StoryChoice[];};
  closingScene: StoryDialogueLine[];
  tutorialSteps: StoryTutorialStep[];
  fight?: StoryChapterFightSpec;
  carChase?: { targetSec: number; label: string; rewardBonus?: number };
  evaluateObjectives: (player: any, derived: any) => StoryObjectiveEval[];
}
export interface StoryCampaignProgress {
  userId: string;
  currentChapterIndex: number;
  completedChapterIds: string[];
  seenIntroChapterIds: string[];
  seenClearedChapterIds: string[];
  seenEvents: StoryTriggerEvent[];
  choicesByChapter: Record<string, string>;
  claimedChoiceRewardChapters?: string[];
  wonFightChapterIds?: string[];
  chapterBaselines?: Record<string, ChapterBaselineSnapshot>;
  completedStepsByChapter?: Record<string, string[]>;
  stepBaselines?: Record<string, ChapterBaselineSnapshot>;
  reputationScores: Record<"ghost" | "hustler" | "enforcer" | "protector", number>;
  kojoBondScore?: number;
  kojoSafetyScore?: number;
  kojoAmbitionScore?: number;
  objectiveCooldownUntilMs?: number;
  chapterCooldownUntilMs?: number;
  chapterCooldownForId?: string;
  startedAtMs: number;
  updatedAtMs: number;
}
