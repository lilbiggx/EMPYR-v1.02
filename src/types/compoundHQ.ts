export type FloorLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type NeedKey =
  | "hunger" | "thirst" | "energy" | "hygiene" | "bladder" | "morale" | "bond" | "stress";
export type WeatherCondition = "clear" | "harmattan" | "rain" | "thunderstorm" | "fog";
export type SimSpeed = 0 | 1 | 3;
export type StationId =
  | "armored_gatehouse"
  | "crew_lounge"
  | "jollof_kitchen"
  | "tactical_armory"
  | "front_ops"
  | "wiretap_lab"
  | "boxing_gym"
  | "shower_bay"
  | "wc_bay"
  | "bed_1"
  | "bed_2"
  | "generator_sobolo"
  | "syndicate_vault"
  | "getaway_garage";
export type RoomId =
  | "armored_gatehouse" | "crew_lounge" | "jollof_kitchen" | "tactical_armory" | "front_ops" | "wiretap_lab" | "boxing_gym" | "bathroom_bay" | "bunk_quarters" | "generator_sobolo" | "syndicate_vault" | "getaway_garage";
export type StationCategory =
  | "security" | "food" | "drink" | "sleep" | "hygiene" | "bladder" | "leisure" | "ops";
export interface CutawayRoom {
  id: RoomId;
  title: string;
  floor: FloorLevel;
  x: number;
  w: number;
  wallTint: string;
  trimTint: string;
}
export interface SmartStation {
  id: StationId;
  roomId: RoomId;
  label: string;
  shortLabel: string;
  floor: FloorLevel;
  x: number;
  standOffsetY: number;
  facing: -1 | 1;
  category: StationCategory;
  sleepPose?: boolean;
  privateStation?: boolean;
  securityWeight: number;
  primaryNeed: NeedKey;
  fillRates: Partial<Record<NeedKey, number>>;
  targetLevel: number;
  minUseSec: number;
  moodlet?: {id: string; label: string; polarity: "pos" | "neg"; durationSec: number;};
}
export interface Moodlet {
  id: string;
  label: string;
  polarity: "pos" | "neg";
  expiresAtSimSec: number;
}
export interface UtilityCandidate {
  stationId: StationId;
  label: string;
  score: number;
  reason: string;
}
export type SimState =
  | "idle" | "walking_room" | "walking_to_elev" | "waiting_elev" | "in_elev" | "using" | "chatting" | "meeting";
export interface SpeechBubble {
  text: string;
  tone: "normal" | "tactical" | "tense";
  expiresAtRealMs: number;
}
export type HairStyleId = "fade" | "dreads" | "braids" | "beanie" | "ponytail";
export type EyewearId = "none" | "coral_square" | "cat_eye" | "shades";
export interface CrewVisualProfile {
  skin: string;
  hairColor: string;
  hairStyle: HairStyleId;
  eyewear: EyewearId;
  chain: "gold" | "silver" | "none";
  hoops: boolean;
  top: string;
  bottom: string;
  shoes: string;
  female: boolean;
}
export interface CompoundSim {
  id: string;
  name: string;
  arch: string;
  lvl: number;
  role: "free" | "defense" | "facility";
  assignedFacilityId?: string | null;
  assignedFacilitySlotIdx?: number | null;
  traits: string[];
  visual: CrewVisualProfile;
  rawCrew: any;
  vLook: Record<string, any>;
  lookKey: string;
  needs: Record<NeedKey, number>;
  moodlets: Moodlet[];
  floor: FloorLevel;
  x: number;
  y: number;
  facing: -1 | 1;
  walkCycle: number;
  state: SimState;
  targetStationId: StationId | null;
  activeStationId: StationId | null;
  workingFacilitySlotIdx: number | null;
  stationTimerSec: number;
  replanCooldownSec: number;
  destFloor: FloorLevel | null;
  elevSide: "left" | "right";
  chatPartnerId: string | null;
  chatTimerSec: number;
  chatCooldownSec: number;
  meetingActive: boolean;
  meetingX: number;
  topUtilities: UtilityCandidate[];
  actionLabel: string;
  speech: SpeechBubble | null;
  staggeredBreakActive: boolean;
}
export interface AssignedAwayCrew {
  id: string;
  name: string;
  arch: string;
  lvl: number;
  visual: CrewVisualProfile;
  rawCrew: any;
  vLook: Record<string, any>;
  lookKey: string;
  statusLabel: string;
  reason: string;
  localOverride: boolean;
  missionLocked: boolean;
  injuredOrKidnapped: boolean;
}
export type ElevatorPhase =
  | "idle" | "summoned" | "boarding" | "moving_passenger" | "unloading";
export interface ElevatorState {
  currentY: number;
  currentFloor: FloorLevel;
  targetFloor: FloorLevel;
  phase: ElevatorPhase;
  phaseTimer: number;
  doorOpen: number;
  queue: string[];
  activeRiderId: string | null;
  callLights: Record<FloorLevel, boolean>;
}
export type VehicleKind = "trotro" | "sedan" | "taxi" | "police" | "aboboyaa" | "okada";
export interface StreetVehicle {
  id: number;
  kind: VehicleKind;
  lane: 1 | -1;
  x: number;
  y: number;
  speed: number;
  color: string;
  accentColor: string;
  width: number;
  height: number;
}
export type PedestrianRole = "hawker" | "commuter" | "trader" | "police" | "student";
export interface StreetPedestrian {
  id: number;
  role: PedestrianRole;
  x: number;
  depthOffset: number;
  dir: 1 | -1;
  speed: number;
  scale: number;
  phase: number;
  topColor: string;
  bottomColor: string;
  skinColor: string;
  hairColor: string;
  panColor: string;
  wareColor: string;
  umbrellaColor: string;
  pauseTimer: number;
  hasHat: boolean;
}
export interface CloudPuff {
  x: number;
  y: number;
  scale: number;
  speed: number;
}
export interface RainStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
}
export interface BaseCommsEntry {
  id: string;
  simTimeLabel: string;
  speaker: string;
  role: "free" | "defense" | "facility" | "system";
  tone: "normal" | "tactical" | "tense";
  text: string;
}
export interface FacilitySlotSnapshot {
  slotIdx: number;
  floor: 5 | 6;
  x: number;
  w: number;
  facilityId: string | null;
  facName: string | null;
  level: number;
  maxLevel: number;
  condition: number;
  condState: string;
  stationedIds: string[];
  building: {fid: string; start: number; end: number; crewName: string | null;} | null;
}
export interface CompoundHQSnapshot {
  simTimeMinutes: number;
  simHour: number;
  weather: WeatherCondition;
  baseHeat: number;
  heatBonus: number;
  effectiveHeat: number;
  speed: SimSpeed;
  sims: CompoundSim[];
  awayCrew: AssignedAwayCrew[];
  occupiedStations: Partial<Record<StationId, string>>;
  elevator: ElevatorState;
  commsLog: BaseCommsEntry[];
  defenseOnWatchCount: number;
  defenseTotalCount: number;
  meetingRemainingSec: number;
  facilitySlots: FacilitySlotSnapshot[];
}
