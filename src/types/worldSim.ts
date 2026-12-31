export type DistrictId =
  | "kaneshie" | "nima" | "east_legon" | "makola" | "osu" | "tema" | "jamestown" | "labadi";
export type CityEraId =
  | "SUSU_BOOM" | "ELECTION_CRACKDOWN" | "HARBOR_STRIKE" | "DETTY_DECEMBER" | "HARMATTAN_HAZE";
export type RivalTrait = "Greedy" | "Paranoid" | "Honorable" | "Schemer";
export type VisiblePlotType = "RAID" | "POACH_FRONT" | "SNITCH_LEAK";
export type RaidCauseTag = "UNPROTECTED" | "HIGH HEAT" | "RIVAL BORDER";
export type OfflinePlotEventType = VisiblePlotType;
export type SimAgentKind = 0 | 1 | 2 | 3;
export interface DistrictNode {
  id: DistrictId;
  name: string;
  shortName: string;
  center: [number, number];
  neighbors: DistrictId[];
  plotIds: number[];
  controllerId: string;
  nativeAllegianceId: string;
  nativeFactionName: string;
  factionColor: string;
  loyalty: number;
  heat: number;
  isLockdown: boolean;
  assignedLieutenantId: string | null;
  assimilationTicks: number;
  heatSinkUntil: number;
  fortifiedUntil: number;
  vacuumUntilTick: number;
  revoltLastTick: number;
  raidCooldownTicks: number;
  dirtyBuffer: number;
  isNightlifeCommercial: boolean;
}
export interface RivalDonAI {
  id: string;
  name: string;
  factionName: string;
  color: string;
  trait: RivalTrait;
  homeDistrictId: DistrictId;
  dirtyReserves: number;
  power: number;
  defeated: boolean;
  defeatedAtTick: number;
  lastEvalTick: number;
  frontLevel: number;
  bribeCount: number;
}
export interface ActiveRivalPlot {
  id: string;
  donId: string;
  donName: string;
  trait: RivalTrait;
  type: VisiblePlotType;
  targetDistrictId: DistrictId;
  targetDistrictName: string;
  startedAtTick: number;
  startedAt: number;
  resolvesAt: number;
  status: "active" | "defended" | "bribed" | "preempted" | "resolved";
  outcomeText?: string;
}
export interface CityEraState {
  eraId: CityEraId;
  eraIndex: number;
  startedAt: number;
  endsAt: number;
  durationSec: number;
}
export interface EraModifiers {
  id: CityEraId;
  name: string;
  shortLabel: string;
  badgeColor: string;
  description: string;
  launderFeeMult: number;
  bribeCostMult: number;
  heatGainMult: number;
  stockVolatilityMult: number;
  runnerAmbushMult: number;
  dirtyCashCommercialMult: number;
  covertRaidMult: number;
}
export interface YamPhoneMessage {
  id: string;
  t: number;
  kind: "plot" | "revolt" | "lockdown" | "era" | "runner" | "vacuum" | "intel";
  title: string;
  body: string;
  districtId?: DistrictId;
  plotId?: string;
  read: boolean;
  actionable?: boolean;
}
export interface WorldSimPlotEvent {
  rivalId: string;
  rivalName: string;
  districtId: DistrictId;
  districtName: string;
  region: string;
  eventType: OfflinePlotEventType;
  dirtyDelta: number;
  loyaltyDelta: number;
  heatDelta: number;
  cause?: RaidCauseTag;
  text: string;
}
export interface AggregatedOfflineEvent {
  key: string;
  rivalId: string;
  rivalName: string;
  districtId: DistrictId;
  districtName: string;
  region: string;
  eventType: OfflinePlotEventType;
  count: number;
  totalDirtyDelta: number;
  totalLoyaltyDelta: number;
  totalHeatDelta: number;
  cause?: RaidCauseTag;
}
export interface YamAwaySummary {
  from: number;
  to: number;
  elapsedSec: number;
  ticksSimulated: number;
  turfFlips: string[];
  lockdowns: string[];
  heatSpikes: string[];
  plotsResolved: string[];
  eraShifts: string[];
  netDirtyDelta: number;
  plotEvents?: WorldSimPlotEvent[];
  affectedDistrictIds?: DistrictId[];
  affectedRegions?: string[];
  raidCount?: number;
  raidDirtyLoss?: number;
  cleanLaundered?: number;
  heatDelta?: number;
}
export interface WorldSimState {
  version: number;
  tickCount: number;
  lastTickAt: number;
  districts: Record<DistrictId, DistrictNode>;
  rivalDons: Record<string, RivalDonAI>;
  activePlots: ActiveRivalPlot[];
  era: CityEraState;
  yamMessages: YamPhoneMessage[];
  yamAwaySummary: YamAwaySummary | null;
  lastStats: {runnerSuccess: number; runnerAmbush: number; revolts: number; plotsFoiled: number;};
}
