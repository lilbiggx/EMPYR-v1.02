import type {
  AssignedAwayCrew,
  BaseCommsEntry,
  CloudPuff,
  CompoundHQSnapshot,
  CompoundSim,
  CrewVisualProfile,
  ElevatorState,
  EyewearId,
  FacilitySlotSnapshot,
  FloorLevel,
  HairStyleId,
  NeedKey,
  RainStreak,
  SimSpeed,
  StationId,
  StreetPedestrian,
  StreetVehicle,
  UtilityCandidate,
  WeatherCondition,
} from "../types/compoundHQ";
import { MANSION_FACILITIES } from "../data/gameData";
import { facilityCond, conditionTier } from "./gameEngine";
import { resolveCharacterLook } from "../components/three/characterMesh";
import { portraitCacheKey } from "../components/three/portraitRenderer";
import {ELEVATOR_CENTER_X, ELEVATOR_WAIT_LEFT_X, ELEVATOR_WAIT_RIGHT_X, FACILITY_SLOT_LAYOUTS, FLOOR_BASE_Y, ROAD_TOP_Y, SMART_STATIONS, STATION_LIST, formatFloorCode,} from "./compoundHQLayout";
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {h ^= s.charCodeAt(i); h = Math.imul(h, 16777619);}
  return Math.abs(h);
}
function clamp(v: number, min = 0, max = 100): number {return v < min ? min : v > max ? max : v;}
function formatClock(totalMinutes: number): string {
  const mNorm = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(mNorm / 60)).padStart(2, "0");
  const mm = String(mNorm % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}
function normalizeWeather(w: unknown): WeatherCondition {if (w === "rain" || w === "harmattan" || w === "clear" || w === "thunderstorm" || w === "fog") {return w;} return "clear";}
export function buildCrewVisual(c: any): CrewVisualProfile {
  const h = hashStr(String(c?.id || c?.name || "crew"));
  const look = c?.look && typeof c.look === "object" ? c.look : {};
  const female = Boolean(look.female);
  const skinPalette = ["#5a3322", "#6e3f2a", "#844e34", "#9c6244", "#4b291a"];
  const skin = typeof look.skin === "string" ? look.skin : skinPalette[h % skinPalette.length];
  const hairStyles: HairStyleId[] = female ? ["braids", "dreads", "ponytail", "beanie"] : ["fade", "dreads", "beanie", "braids"];
  let hairStyle: HairStyleId = hairStyles[(h >> 2) % hairStyles.length];
  if (typeof look.hairStyle === "string") {
    if (look.hairStyle.includes("dread")) hairStyle = "dreads";
    else if (look.hairStyle.includes("braid")) hairStyle = "braids"; else if (look.hairStyle.includes("ponytail")) hairStyle = "ponytail"; else if (look.hairStyle.includes("fade")) hairStyle = "fade";
  }
  if (look.hat && typeof look.hat === "object" && look.hat.model === "beanie") {hairStyle = "beanie";}
  const eyewearPool: EyewearId[] = female ? ["cat_eye", "coral_square", "none", "shades"] : ["coral_square", "shades", "none", "coral_square"];
  let eyewear: EyewearId = eyewearPool[(h >> 4) % eyewearPool.length];
  if (look.shades || look.glasses === "shades") eyewear = "shades";
  const archColors: Record<string, { top: string; bottom: string }> = {
    enforcer: { top: "#b8362a", bottom: "#27272a" },
    driver: { top: "#d97712", bottom: "#1e293b" },
    hacker: { top: "#176787", bottom: "#18181b" },
    infiltrator: { top: "#197248", bottom: "#1c1f24" },
  };
  const fallbackCols = archColors[c?.arch || "enforcer"] || archColors.enforcer;
  return {
    skin,
    hairColor: typeof look.hair_color === "string" ? look.hair_color : "#171416",
    hairStyle,
    eyewear,
    chain: look.chain ? (female ? "gold" : h % 2 === 0 ? "gold" : "silver") : h % 3 === 0 ? "gold" : "silver",
    hoops: female || h % 5 === 0,
    top: typeof look.top === "string" ? look.top : fallbackCols.top,
    bottom: typeof look.bottom === "string" ? look.bottom : fallbackCols.bottom,
    shoes: typeof look.shoes === "string" ? look.shoes : "#ebe6dc",
    female,
  };
}
function isAssignedOffCompound(cid: string, player: any): boolean {
  if (Object.values(player?.front_assign || {}).includes(cid)) return true;
  if (Object.values(player?.hustle_assign || {}).includes(cid)) return true;
  if (Object.values(player?.hustle_managers || {}).some((a) => Array.isArray(a) && a.includes(cid))) return true;
  if (Object.values(player?.plot_hustle_managers || {}).some((a) => Array.isArray(a) && a.includes(cid))) return true;
  return false;
}
function formatStoreReason(c: any, player: any): string {
  const assign = typeof c?.assign === "string" ? c.assign : "";
  if (assign.startsWith("heist")) return "On Heist Op";
  if (assign.startsWith("trafficking:")) return "Smuggling Run";
  if (assign.startsWith("project:")) return "Syndicate Project";
  if (assign.startsWith("build:")) return "Constructing Plot";
  if (assign.startsWith("listed")) return "Market Listing";
  if (assign.startsWith("front:")) return `Front: ${assign.slice(6)}`;
  if (assign.startsWith("facility:")) return `Facility: ${assign.slice(9)}`;
  if (assign.startsWith("hustle:")) return "Street Hustle";
  for (const [k, v] of Object.entries(player?.front_assign || {})) if (v === c.id) return `Front: ${k}`;
  for (const [k, v] of Object.entries(player?.hustle_assign || {})) if (v === c.id) return `Hustle: ${k}`;
  for (const [k, arr] of Object.entries(player?.plot_hustle_managers || {})) {if (Array.isArray(arr) && arr.includes(c.id)) return `Plot ${Number(k) + 1} Manager`;}
  for (const [k, arr] of Object.entries(player?.facility_assign || {})) {if (Array.isArray(arr) && arr.includes(c.id)) return `Facility: ${k}`;}
  return "Deployed Off-Compound";
}
const BANTER_NORMAL: Array<[string, string]> = [
  ["Chef left extra plantain beside the Jollof pot on L2.", "Say less — grabbing a plate right after this shift."],
  ["Street trotro mates are honking up a storm on Osu lane.", "Accra never sleeps. Neither does this syndicate."],
  ["Yam Phone Lab just decoded two rival drop coords.", "Sharp brains in that room keep our pockets fat."],
  ["L3 Bunk 1 is mine tonight. Don't hog the fan.", "Only if I don't beat you to the shower first."],
  ["Cold Sobolo on L2 hits different after gym sets.", "Best perk in the whole compound."],
];
const BANTER_TACTICAL: Array<[string, string]> = [
  ["Armored Gatehouse blast door sealed. Street clear.", "Copy. Checking Tactical Armory plates on L2 next."],
  ["Police cruiser rolled past slow — keep heat low.", "Eyes on Gatehouse cam. Standing by for staggered relief."],
  ["Holding perimeter post until relief finishes chow.", "Appreciated. Never leave the compound unguarded."],
  ["Vault steel wheel locked tight on L4.", "Perimeter green across all four levels."],
];
const BANTER_TENSE: Array<[string, string]> = [
  ["Police Heat is way too high! Cruisers keep circling!", "Chill out — yelling in the hall won't drop heat."],
  ["This heat spike has everybody locked inside!", "Hit the L3 boxing bag before you lose your cool."],
  ["Too many eyes on the gatehouse tonight!", "Watch your post and let Wiretap Lab scrub the trail."],
];
const MEETING_X_SLOTS = [284, 326, 368, 410, 452, 474];
export class CompoundHQEngine {
  public sims: CompoundSim[] = [];
  public awayCrew: AssignedAwayCrew[] = [];
  public facilitySlots: FacilitySlotSnapshot[] = [];
  public occupiedStations: Partial<Record<StationId, string>> = {};
  public commsLog: BaseCommsEntry[] = [];
  public simTimeMinutes = 14 * 60 + 20;
  public simElapsedSec = 0;
  public weather: WeatherCondition = "clear";
  public baseHeat = 0;
  public heatBonus = 0;
  public speed: SimSpeed = 1;
  public meetingRemainingSec = 0;
  public localAssignedIds = new Set<string>();
  public elevator: ElevatorState = {
    currentY: FLOOR_BASE_Y[1],
    currentFloor: 1,
    targetFloor: 1,
    phase: "idle",
    phaseTimer: 0,
    doorOpen: 0,
    queue: [],
    activeRiderId: null,
    callLights: { 1: false, 2: false, 3: false, 4: false, 5: false, 6: false },
  };
  public vehicles: StreetVehicle[] = [
    { id: 1, kind: "trotro", lane: 1, x: -1180, y: ROAD_TOP_Y + 32, speed: 94, color: "#f8fafc", accentColor: "#2563eb", width: 172, height: 76 },
    { id: 2, kind: "taxi", lane: 1, x: -780, y: ROAD_TOP_Y + 34, speed: 126, color: "#e2e8f0", accentColor: "#facc15", width: 144, height: 48 },
    { id: 3, kind: "aboboyaa", lane: 1, x: -340, y: ROAD_TOP_Y + 34, speed: 84, color: "#0284c7", accentColor: "#f59e0b", width: 98, height: 46 },
    { id: 4, kind: "trotro", lane: 1, x: 90, y: ROAD_TOP_Y + 32, speed: 92, color: "#fef3c7", accentColor: "#16a34a", width: 172, height: 76 },
    { id: 5, kind: "taxi", lane: 1, x: 560, y: ROAD_TOP_Y + 34, speed: 124, color: "#f1f5f9", accentColor: "#facc15", width: 144, height: 48 },
    { id: 6, kind: "okada", lane: 1, x: 1020, y: ROAD_TOP_Y + 36, speed: 146, color: "#dc2626", accentColor: "#161215", width: 72, height: 44 },
    { id: 7, kind: "sedan", lane: 1, x: 1480, y: ROAD_TOP_Y + 34, speed: 132, color: "#b45309", accentColor: "#fde047", width: 144, height: 46 },
    { id: 8, kind: "aboboyaa", lane: 1, x: 1960, y: ROAD_TOP_Y + 34, speed: 86, color: "#ea580c", accentColor: "#fef08a", width: 98, height: 46 },
    { id: 9, kind: "police", lane: -1, x: 2220, y: ROAD_TOP_Y + 84, speed: -116, color: "#1c2434", accentColor: "#f8fafc", width: 146, height: 50 },
    { id: 10, kind: "trotro", lane: -1, x: 1740, y: ROAD_TOP_Y + 84, speed: -88, color: "#fef3c7", accentColor: "#c63327", width: 172, height: 76 },
    { id: 11, kind: "taxi", lane: -1, x: 1240, y: ROAD_TOP_Y + 86, speed: -128, color: "#e2e8f0", accentColor: "#facc15", width: 144, height: 48 },
    { id: 12, kind: "okada", lane: -1, x: 820, y: ROAD_TOP_Y + 86, speed: -148, color: "#2563eb", accentColor: "#161215", width: 72, height: 44 },
    { id: 13, kind: "sedan", lane: -1, x: 360, y: ROAD_TOP_Y + 86, speed: -136, color: "#176787", accentColor: "#cbd5e1", width: 142, height: 46 },
    { id: 14, kind: "trotro", lane: -1, x: -240, y: ROAD_TOP_Y + 84, speed: -92, color: "#f8fafc", accentColor: "#eab308", width: 172, height: 76 },
    { id: 15, kind: "taxi", lane: -1, x: -820, y: ROAD_TOP_Y + 86, speed: -124, color: "#f1f5f9", accentColor: "#facc15", width: 144, height: 48 },
  ];
  public pedestrians: StreetPedestrian[] = [
    { id: 1, role: "hawker", x: -1180, depthOffset: 0.68, dir: 1, speed: 34, scale: 0.98, phase: 0.4, topColor: "#d97706", bottomColor: "#1e293b", skinColor: "#4a2c1a", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fbbf24", umbrellaColor: "#ef4444", pauseTimer: 0, hasHat: false },
    { id: 2, role: "commuter", x: -940, depthOffset: 0.34, dir: -1, speed: 44, scale: 1.02, phase: 1.7, topColor: "#22d3ee", bottomColor: "#0f172a", skinColor: "#5c3822", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#38bdf8", umbrellaColor: "#2563eb", pauseTimer: 0, hasHat: false },
    { id: 3, role: "trader", x: -720, depthOffset: 0.56, dir: 1, speed: 38, scale: 1.01, phase: 2.8, topColor: "#eab308", bottomColor: "#27272a", skinColor: "#5c3822", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#ef4444", umbrellaColor: "#7c3aed", pauseTimer: 0, hasHat: false },
    { id: 4, role: "commuter", x: -510, depthOffset: 0.62, dir: 1, speed: 43, scale: 1.0, phase: 4.9, topColor: "#10b981", bottomColor: "#334155", skinColor: "#4a2c1a", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fbbf24", umbrellaColor: "#dc2626", pauseTimer: 0, hasHat: true },
    { id: 5, role: "hawker", x: -240, depthOffset: 0.78, dir: -1, speed: 33, scale: 0.97, phase: 0.8, topColor: "#f43f5e", bottomColor: "#1e293b", skinColor: "#6e442b", hairColor: "#171416", panColor: "#e2e8f0", wareColor: "#22c55e", umbrellaColor: "#f59e0b", pauseTimer: 0, hasHat: false },
    { id: 6, role: "commuter", x: -40, depthOffset: 0.25, dir: 1, speed: 42, scale: 1.03, phase: 5.2, topColor: "#8b5cf6", bottomColor: "#1e293b", skinColor: "#4a2c1a", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fbbf24", umbrellaColor: "#0d9488", pauseTimer: 0, hasHat: false },
    { id: 7, role: "commuter", x: 140, depthOffset: 0.42, dir: -1, speed: 44, scale: 1.02, phase: 1.7, topColor: "#38bdf8", bottomColor: "#0f172a", skinColor: "#5c3822", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#38bdf8", umbrellaColor: "#2563eb", pauseTimer: 0, hasHat: false },
    { id: 8, role: "student", x: 310, depthOffset: 0.64, dir: 1, speed: 46, scale: 0.94, phase: 4.0, topColor: "#fef08a", bottomColor: "#1e3a8a", skinColor: "#5c3822", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#38bdf8", umbrellaColor: "#ec4899", pauseTimer: 0, hasHat: false },
    { id: 9, role: "trader", x: 430, depthOffset: 0.84, dir: -1, speed: 39, scale: 0.98, phase: 5.8, topColor: "#fb7185", bottomColor: "#1e293b", skinColor: "#6e442b", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fde047", umbrellaColor: "#16a34a", pauseTimer: 0, hasHat: false },
    { id: 10, role: "police", x: 540, depthOffset: 0.30, dir: 1, speed: 36, scale: 1.04, phase: 2.3, topColor: "#1e3a8a", bottomColor: "#0f172a", skinColor: "#6e442b", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fbbf24", umbrellaColor: "#1e3a8a", pauseTimer: 0, hasHat: true },
    { id: 11, role: "hawker", x: 670, depthOffset: 0.74, dir: 1, speed: 33, scale: 0.99, phase: 1.2, topColor: "#059669", bottomColor: "#1e3a5f", skinColor: "#6e442b", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#38bdf8", umbrellaColor: "#facc15", pauseTimer: 0, hasHat: false },
    { id: 12, role: "hawker", x: 840, depthOffset: 0.80, dir: -1, speed: 32, scale: 0.96, phase: 0.9, topColor: "#dc2626", bottomColor: "#3f2e21", skinColor: "#3e2314", hairColor: "#171416", panColor: "#e2e8f0", wareColor: "#22c55e", umbrellaColor: "#f59e0b", pauseTimer: 0, hasHat: false },
    { id: 13, role: "student", x: 980, depthOffset: 0.28, dir: -1, speed: 45, scale: 0.95, phase: 0.5, topColor: "#60a5fa", bottomColor: "#0f172a", skinColor: "#3e2314", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fde047", umbrellaColor: "#f97316", pauseTimer: 0, hasHat: false },
    { id: 14, role: "trader", x: 1140, depthOffset: 0.56, dir: -1, speed: 38, scale: 1.0, phase: 3.1, topColor: "#f97316", bottomColor: "#18181b", skinColor: "#7b4e33", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#f97316", umbrellaColor: "#16a34a", pauseTimer: 0, hasHat: false },
    { id: 15, role: "hawker", x: 1350, depthOffset: 0.68, dir: -1, speed: 35, scale: 0.97, phase: 3.7, topColor: "#db2777", bottomColor: "#4c1d95", skinColor: "#7b4e33", hairColor: "#171416", panColor: "#e2e8f0", wareColor: "#f97316", umbrellaColor: "#0284c7", pauseTimer: 0, hasHat: false },
    { id: 16, role: "police", x: 1540, depthOffset: 0.34, dir: -1, speed: 35, scale: 1.04, phase: 2.1, topColor: "#1d4ed8", bottomColor: "#0f172a", skinColor: "#5c3822", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fbbf24", umbrellaColor: "#1d4ed8", pauseTimer: 0, hasHat: true },
    { id: 17, role: "commuter", x: 1780, depthOffset: 0.50, dir: 1, speed: 44, scale: 1.01, phase: 1.4, topColor: "#14b8a6", bottomColor: "#1e293b", skinColor: "#4a2c1a", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fde047", umbrellaColor: "#ef4444", pauseTimer: 0, hasHat: false },
    { id: 18, role: "hawker", x: 2040, depthOffset: 0.76, dir: -1, speed: 34, scale: 0.98, phase: 4.3, topColor: "#f59e0b", bottomColor: "#27272a", skinColor: "#6e442b", hairColor: "#171416", panColor: "#e2e8f0", wareColor: "#22c55e", umbrellaColor: "#7c3aed", pauseTimer: 0, hasHat: false },
    { id: 19, role: "student", x: 2280, depthOffset: 0.38, dir: 1, speed: 45, scale: 0.95, phase: 2.6, topColor: "#facc15", bottomColor: "#1e3a8a", skinColor: "#5c3822", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#38bdf8", umbrellaColor: "#ec4899", pauseTimer: 0, hasHat: false },
    { id: 20, role: "commuter", x: -1060, depthOffset: 1.35, dir: 1, speed: 41, scale: 1.02, phase: 1.1, topColor: "#6366f1", bottomColor: "#18181b", skinColor: "#5c3822", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fde047", umbrellaColor: "#0284c7", pauseTimer: 0, hasHat: true },
    { id: 21, role: "hawker", x: -640, depthOffset: 1.62, dir: -1, speed: 32, scale: 0.99, phase: 2.9, topColor: "#ec4899", bottomColor: "#3f2e21", skinColor: "#6e442b", hairColor: "#171416", panColor: "#e2e8f0", wareColor: "#fbbf24", umbrellaColor: "#16a34a", pauseTimer: 0, hasHat: false },
    { id: 22, role: "trader", x: -180, depthOffset: 1.48, dir: 1, speed: 38, scale: 1.0, phase: 0.7, topColor: "#22c55e", bottomColor: "#0f172a", skinColor: "#4a2c1a", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#ef4444", umbrellaColor: "#f97316", pauseTimer: 0, hasHat: false },
    { id: 23, role: "commuter", x: 210, depthOffset: 1.28, dir: -1, speed: 45, scale: 1.03, phase: 3.4, topColor: "#f97316", bottomColor: "#1e293b", skinColor: "#7b4e33", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#38bdf8", umbrellaColor: "#dc2626", pauseTimer: 0, hasHat: false },
    { id: 24, role: "student", x: 580, depthOffset: 1.54, dir: 1, speed: 46, scale: 0.96, phase: 4.8, topColor: "#38bdf8", bottomColor: "#1e3a8a", skinColor: "#5c3822", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fde047", umbrellaColor: "#8b5cf6", pauseTimer: 0, hasHat: false },
    { id: 25, role: "hawker", x: 920, depthOffset: 1.72, dir: -1, speed: 34, scale: 0.98, phase: 1.9, topColor: "#eab308", bottomColor: "#18181b", skinColor: "#3e2314", hairColor: "#171416", panColor: "#e2e8f0", wareColor: "#22c55e", umbrellaColor: "#2563eb", pauseTimer: 0, hasHat: false },
    { id: 26, role: "police", x: 1290, depthOffset: 1.32, dir: 1, speed: 35, scale: 1.04, phase: 0.3, topColor: "#1e3a8a", bottomColor: "#0f172a", skinColor: "#6e442b", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fbbf24", umbrellaColor: "#1e3a8a", pauseTimer: 0, hasHat: true },
    { id: 27, role: "trader", x: 1690, depthOffset: 1.60, dir: -1, speed: 39, scale: 1.0, phase: 5.1, topColor: "#dc2626", bottomColor: "#27272a", skinColor: "#5c3822", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#f97316", umbrellaColor: "#facc15", pauseTimer: 0, hasHat: false },
    { id: 28, role: "commuter", x: 2120, depthOffset: 1.40, dir: -1, speed: 43, scale: 1.02, phase: 2.2, topColor: "#10b981", bottomColor: "#1e293b", skinColor: "#4a2c1a", hairColor: "#171416", panColor: "#cbd5e1", wareColor: "#fbbf24", umbrellaColor: "#ec4899", pauseTimer: 0, hasHat: false },
  ];
  public clouds: CloudPuff[] = [
    { x: -1280, y: -385, scale: 1.02, speed: 10 },
    { x: -910, y: -420, scale: 0.88, speed: 13 },
    { x: -540, y: -370, scale: 1.15, speed: 9 },
    { x: -180, y: -405, scale: 1.05, speed: 12 },
    { x: 160, y: -430, scale: 0.85, speed: 9 },
    { x: 520, y: -365, scale: 1.25, speed: 14 },
    { x: 890, y: -410, scale: 0.95, speed: 10 },
    { x: 1240, y: -375, scale: 1.1, speed: 13 },
    { x: 1620, y: -420, scale: 0.92, speed: 11 },
    { x: 1980, y: -380, scale: 1.18, speed: 8 },
    { x: 2340, y: -400, scale: 0.86, speed: 12 },
  ];
  public rainPool: RainStreak[] = Array.from({ length: 240 }, (_, i) => ({x: ((i * 109) % 3900) - 1400, y: ((i * 79) % 1500) - 520, len: 14 + (i % 4) * 4, speed: 480 + (i % 5) * 45,}));
  private seq = 1;
  private lastHeatNoteAtSec = -999;
  public get effectiveHeat(): number {return clamp(this.baseHeat + this.heatBonus, 0, 100);}
  public setLocalAssigned(cid: string, away: boolean): void {if (away) this.localAssignedIds.add(cid); else this.localAssignedIds.delete(cid);}
  private buildRandomizedNeeds(rawCrew: any): Record<NeedKey, number> {
    const baseMorale = Number(rawCrew?.morale ?? 76);
    const needs: Record<NeedKey, number> = {
      hunger: 28 + Math.random() * 66,
      thirst: 28 + Math.random() * 66,
      energy: 30 + Math.random() * 64,
      hygiene: 32 + Math.random() * 64,
      bladder: 28 + Math.random() * 66,
      morale: clamp(baseMorale - 18 + Math.random() * 34, 24, 98),
      bond: 30 + Math.random() * 64,
      stress: clamp(12 + this.effectiveHeat * 0.25 + Math.random() * 58, 5, 92),
    };
    const pool: NeedKey[] = ["hunger", "thirst", "energy", "hygiene", "bladder", "stress"];
    const urge = pool[Math.floor(Math.random() * pool.length)];
    if (urge === "stress") {needs.stress = clamp(68 + Math.random() * 24, 65, 94);} else {needs[urge] = 14 + Math.random() * 22;}
    return needs;
  }
  public randomizeAllNeeds(): void {
    const simHour = this.simTimeMinutes / 60;
    for (const key of Object.keys(this.occupiedStations) as StationId[]) {delete this.occupiedStations[key];}
    this.elevator.queue = [];
    this.elevator.activeRiderId = null;
    this.elevator.phase = "idle";
    this.elevator.doorOpen = 0;
    for (const sim of this.sims) {
      sim.needs = this.buildRandomizedNeeds(sim.rawCrew);
      sim.targetStationId = null;
      sim.activeStationId = null;
      sim.workingFacilitySlotIdx = null;
      sim.state = "idle";
      sim.replanCooldownSec = 0;
      if (sim.role !== "facility") {
        const fl = ([1, 2, 3, 4] as FloorLevel[])[Math.floor(Math.random() * 4)];
        sim.floor = fl;
        sim.y = FLOOR_BASE_Y[fl];
        sim.x = 120 + Math.floor(Math.random() * 840);
        if (Math.abs(sim.x - ELEVATOR_CENTER_X) < 55) {sim.x = sim.x < ELEVATOR_CENTER_X ? 430 : 650;}
      }
      sim.elevSide = sim.x < ELEVATOR_CENTER_X ? "left" : "right";
      this.assignBestStation(sim, simHour);
    }
    this.refreshCallLights();
  }
  public syncFromStore(player: any, mapHour: number, mapWeather: string, config: any = null): void {
    const nowSec = Math.floor(Date.now() / 1000);
    const crewList = Array.isArray(player?.crew) ? player.crew : [];
    this.baseHeat = clamp(Number(player?.heat) || 0, 0, 100);
    this.weather = normalizeWeather(mapWeather);
    if (Number.isFinite(mapHour)) {this.simTimeMinutes = ((((mapHour % 24) + 24) % 24) * 60);}
    const installedList = Array.isArray(player?.installed_facilities) ? player.installed_facilities : [];
    const activeBuilds = Array.isArray(player?.facility_builds) ? player.facility_builds : [];
    const facilitiesLvlMap = player?.facilities || {};
    const facAssignMap = player?.facility_assign || {};
    const crewById = new Map<string, any>(crewList.map((c: any) => [c?.id, c]));
    const fidToSlotIdx = new Map<string, number>();
    const builderToSlot = new Map<string, { fid: string; slotIdx: number }>();
    for (const b of activeBuilds) {if (b?.fid && Number.isFinite(b?.slotIdx)) {fidToSlotIdx.set(b.fid, b.slotIdx); if (b.crew_id) builderToSlot.set(b.crew_id, { fid: b.fid, slotIdx: b.slotIdx });}}
    this.facilitySlots = FACILITY_SLOT_LAYOUTS.map((layout) => {
      const inst = installedList.find((f: any) => f.slotIdx === layout.slotIdx);
      const build = activeBuilds.find((b: any) => b.slotIdx === layout.slotIdx);
      const fid = inst?.facilityId || build?.fid || null;
      const facDef = fid ? (MANSION_FACILITIES as any)[fid] : null;
      if (fid) fidToSlotIdx.set(fid, layout.slotIdx);
      const cond = inst && fid ? facilityCond(player, fid) : 100;
      const builderCrew = build?.crew_id ? crewById.get(build.crew_id) : null;
      return {
        slotIdx: layout.slotIdx,
        floor: layout.floor,
        x: layout.x,
        w: layout.w,
        facilityId: fid,
        facName: facDef?.name || null,
        level: inst && fid ? Number(facilitiesLvlMap[fid] || 1) : 0,
        maxLevel: Number(facDef?.max || 2),
        condition: Math.round(cond),
        condState: inst && fid ? conditionTier(cond) : "pristine",
        stationedIds: fid && Array.isArray(facAssignMap[fid]) ? [...facAssignMap[fid]] : [],
        building: build ? {fid: build.fid, start: Number(build.start || 0), end: Number(build.end || 0), crewName: builderCrew?.name || null,} : null,
      };
    });
    const existing = new Map(this.sims.map((s) => [s.id, s]));
    const nextSims: CompoundSim[] = [];
    const nextAway: AssignedAwayCrew[] = [];
    const homeIds = new Set<string>();
    let spawnIdx = 0;
    for (const c of crewList) {
      if (!c || !c.id) continue;
      const visual = buildCrewVisual(c);
      const { vLook } = resolveCharacterLook({ crew: c, player, config });
      const lookKey = portraitCacheKey(vLook);
      const injured = Boolean(c.injury || (typeof c.injured_until === "number" && c.injured_until > nowSec));
      const kidnapped = c.status === "kidnapped";
      const missionLocked = Boolean(c.assign && (c.assign.startsWith("heist") || c.assign.startsWith("listed") || c.assign.startsWith("trafficking:") || c.assign.startsWith("project:")));
      if (kidnapped || injured) {
        nextAway.push({
          id: c.id,
          name: c.name || "Operative",
          arch: c.arch || "enforcer",
          lvl: c.lvl || 1,
          visual,
          rawCrew: c,
          vLook,
          lookKey,
          statusLabel: kidnapped ? "Kidnapped" : "Injured",
          reason: kidnapped ? "Held Off-Compound" : "Clinic Recovery",
          localOverride: false,
          missionLocked: true,
          injuredOrKidnapped: true,
        });
        continue;
      }
      let homeFacId: string | null = null;
      let homeSlotIdx: number | null = null;
      const buildMatch = builderToSlot.get(c.id);
      if (buildMatch) {homeFacId = buildMatch.fid; homeSlotIdx = buildMatch.slotIdx;} else if (typeof c.assign === "string" && c.assign.startsWith("facility:")) {const fid = c.assign.slice(9); if (fidToSlotIdx.has(fid)) {homeFacId = fid; homeSlotIdx = fidToSlotIdx.get(fid)!;}} else {
        for (const [fid, arr] of Object.entries(facAssignMap)) {
          if (Array.isArray(arr) && arr.includes(c.id) && fidToSlotIdx.has(fid)) {
            homeFacId = fid;
            homeSlotIdx = fidToSlotIdx.get(fid)!;
            break;
          }
        }
      }
      const offCompoundAssign = !homeFacId && ((Boolean(c.assign) && c.assign !== "defense") || isAssignedOffCompound(c.id, player));
      const localAway = !homeFacId && this.localAssignedIds.has(c.id);
      if (offCompoundAssign || localAway) {
        nextAway.push({
          id: c.id,
          name: c.name || "Operative",
          arch: c.arch || "enforcer",
          lvl: c.lvl || 1,
          visual,
          rawCrew: c,
          vLook,
          lookKey,
          statusLabel: "Assigned (Away)",
          reason: offCompoundAssign ? formatStoreReason(c, player) : "Sim Assigned (Away)",
          localOverride: !offCompoundAssign && localAway,
          missionLocked,
          injuredOrKidnapped: false,
        });
        continue;
      }
      const role: "free" | "defense" | "facility" = homeFacId ? "facility" : c.assign === "defense" ? "defense" : "free";
      homeIds.add(c.id);
      const prev = existing.get(c.id);
      const traits = Array.isArray(c.traits) ? c.traits.slice(0, 3) : [];
      if (prev) {
        prev.name = c.name || prev.name;
        prev.arch = c.arch || prev.arch;
        prev.lvl = c.lvl || prev.lvl;
        prev.traits = traits;
        prev.visual = visual;
        prev.rawCrew = c;
        prev.vLook = vLook;
        prev.lookKey = lookKey;
        prev.assignedFacilityId = homeFacId;
        prev.assignedFacilitySlotIdx = homeSlotIdx;
        if (prev.role !== role) {
          prev.role = role;
          prev.replanCooldownSec = 0.05;
          this.pushComms(
            prev.name,
            role,
            role === "defense" || role === "facility" ? "tactical" : "normal",
            role === "defense"
              ? "Tactical vest equipped. Taking Gatehouse & Armory guard rotation."
              : role === "facility" ? `Reporting to ${formatFloorCode(FACILITY_SLOT_LAYOUTS[homeSlotIdx ?? 0]?.floor ?? 5)} facility plot.` : "Off-duty gear on. Switching to normal compound routine."
          );
        }
        nextSims.push(prev);
      } else {
        const h = hashStr(c.id);
        const startFloor: FloorLevel = homeSlotIdx !== null ? FACILITY_SLOT_LAYOUTS[homeSlotIdx].floor : (([1, 2, 3, 4] as FloorLevel[])[Math.floor(Math.random() * 4)]);
        const startX = homeSlotIdx !== null ? FACILITY_SLOT_LAYOUTS[homeSlotIdx].workX : 180 + Math.floor(Math.random() * 720);
        spawnIdx++;
        nextSims.push({
          id: c.id,
          name: c.name || "Operative",
          arch: c.arch || "enforcer",
          lvl: c.lvl || 1,
          role,
          assignedFacilityId: homeFacId,
          assignedFacilitySlotIdx: homeSlotIdx,
          traits,
          visual,
          rawCrew: c,
          vLook,
          lookKey,
          needs: this.buildRandomizedNeeds(c),
          moodlets: this.effectiveHeat >= 50 ? [{ id: "heat_spike", label: "-Police Heat Spike", polarity: "neg", expiresAtSimSec: this.simElapsedSec + 120 }] : [],
          floor: startFloor,
          x: startX,
          y: FLOOR_BASE_Y[startFloor],
          facing: Math.random() < 0.5 ? 1 : -1,
          walkCycle: (h % 100) * 0.05,
          state: "idle",
          targetStationId: null,
          activeStationId: null,
          workingFacilitySlotIdx: null,
          stationTimerSec: 0,
          replanCooldownSec: 0.08 + Math.random() * 0.45,
          destFloor: null,
          elevSide: startX < ELEVATOR_CENTER_X ? "left" : "right",
          chatPartnerId: null,
          chatTimerSec: 0,
          chatCooldownSec: 4 + (spawnIdx % 3) * 3,
          meetingActive: false,
          meetingX: 350,
          topUtilities: [],
          actionLabel: role === "defense" ? "Patrolling Post" : role === "facility" ? "Facility Shift" : "Checking Compound",
          speech: null,
          staggeredBreakActive: false,
        });
      }
    }
    for (const [sid, oid] of Object.entries(this.occupiedStations) as Array<[StationId, string]>) {if (!homeIds.has(oid)) delete this.occupiedStations[sid];}
    this.elevator.queue = this.elevator.queue.filter((id) => homeIds.has(id));
    if (this.elevator.activeRiderId && !homeIds.has(this.elevator.activeRiderId)) {
      this.elevator.activeRiderId = null;
      this.elevator.phase = "idle";
      this.elevator.doorOpen = 0;
    }
    this.sims = nextSims;
    this.awayCrew = nextAway;
    if (this.commsLog.length === 0 && this.sims.length > 0) {
      this.pushComms("Compound HQ", "system", "tactical", `${this.sims.length} operative${this.sims.length === 1 ? "" : "s"} active inside compound (${this.awayCrew.length} away).`);
    }
  }
  public setSpeed(speed: SimSpeed): void {this.speed = speed;}
  public spikeHeat(): void {
    this.heatBonus = clamp(this.heatBonus + 28, 0, 100);
    const total = this.effectiveHeat;
    this.pushComms("Alert", "system", "tense", `Police Heat spiked to ${Math.round(total)}%! Patrol cruisers accelerating lightbars.`);
    for (const sim of this.sims) {
      sim.needs.stress = clamp(sim.needs.stress + 16);
      this.grantMoodlet(sim, {id: "heat_spike", label: "-Police Heat Spike", polarity: "neg", durationSec: 120,});
      if (sim.role === "defense" && !sim.activeStationId) {sim.replanCooldownSec = 0.05;}
    }
  }
  public calmHeatBonus(): void {this.heatBonus = 0;}
  public callCrewMeeting(): void {
    if (this.sims.length === 0) return;
    this.meetingRemainingSec = 14;
    this.pushComms("Boss", "system", "tactical", "All home operatives called to L1 Crew Lounge for briefing.");
    this.sims.forEach((sim, idx) => {
      if (sim.activeStationId && SMART_STATIONS[sim.activeStationId].category === "bladder") return;
      if (sim.state === "in_elev" && this.elevator.activeRiderId === sim.id) {
        sim.destFloor = 1;
        sim.meetingActive = true;
        sim.meetingX = MEETING_X_SLOTS[idx % MEETING_X_SLOTS.length];
        sim.actionLabel = "Riding to L1 Briefing";
        return;
      }
      this.releaseStation(sim);
      this.removeFromElevQueue(sim.id);
      sim.chatPartnerId = null;
      sim.chatTimerSec = 0;
      sim.meetingActive = true;
      sim.meetingX = MEETING_X_SLOTS[idx % MEETING_X_SLOTS.length];
      sim.targetStationId = null;
      if (sim.floor === 1) {sim.state = "walking_room"; sim.actionLabel = "Walking to Briefing";} else {this.requestElevator(sim, 1);}
    });
  }
  public commandSimToStation(
    simId: string,
    stationId: StationId
  ): { ok: boolean; message: string } {
    const sim = this.sims.find((s) => s.id === simId);
    const targetSt = SMART_STATIONS[stationId];
    if (!sim || !targetSt) {return { ok: false, message: "Operative not inside compound right now." };}
    let chosenId: StationId = stationId;
    const occ = this.occupiedStations[chosenId];
    if (occ && occ !== sim.id && targetSt.privateStation) {
      if (chosenId === "bed_1" && (!this.occupiedStations.bed_2 || this.occupiedStations.bed_2 === sim.id)) {chosenId = "bed_2";} else if (chosenId === "bed_2" && (!this.occupiedStations.bed_1 || this.occupiedStations.bed_1 === sim.id)) {chosenId = "bed_1";} else {return { ok: false, message: `${targetSt.shortLabel} is currently occupied.` };}
    }
    const st = SMART_STATIONS[chosenId];
    sim.meetingActive = false;
    sim.chatPartnerId = null;
    sim.chatTimerSec = 0;
    if (sim.state === "in_elev" && this.elevator.activeRiderId === sim.id) {
      sim.targetStationId = chosenId;
      sim.destFloor = st.floor;
      sim.actionLabel = `Riding to ${st.shortLabel}`;
      sim.speech = {text: `Heading to ${st.shortLabel}!`, tone: "tactical", expiresAtRealMs: Date.now() + 2800,};
      this.pushComms(sim.name, sim.role, "tactical", `Dispatched to ${st.label}.`);
      return { ok: true, message: `${sim.name} heading to ${st.shortLabel}` };
    }
    this.releaseStation(sim);
    this.removeFromElevQueue(sim.id);
    sim.targetStationId = chosenId;
    sim.stationTimerSec = 0;
    sim.replanCooldownSec = 0;
    sim.speech = {text: `On my way to ${st.shortLabel}.`, tone: "tactical", expiresAtRealMs: Date.now() + 2800,};
    if (sim.floor === st.floor) {sim.state = "walking_room"; sim.actionLabel = `To ${st.shortLabel}`;} else {this.requestElevator(sim, st.floor);}
    this.pushComms(sim.name, sim.role, "tactical", `Dispatched to ${st.label}.`);
    return { ok: true, message: `${sim.name} heading to ${st.shortLabel}` };
  }
  public step(realDt: number): void {
    const dt = Math.min(0.06, Math.max(0.001, realDt));
    const nowMs = Date.now();
    for (const s of this.sims) {if (s.speech && nowMs > s.speech.expiresAtRealMs) s.speech = null;}
    if (this.speed === 0) return;
    const simDt = dt * this.speed;
    this.simElapsedSec += simDt;
    const simHour = this.simTimeMinutes / 60;
    if (this.heatBonus > 0) {this.heatBonus = Math.max(0, this.heatBonus - simDt * 0.45);}
    const isStormy = this.weather === "rain" || this.weather === "thunderstorm";
    const isHazy = this.weather === "harmattan" || this.weather === "fog";
    const cloudSpeedMult = isStormy ? 1.55 : 1.0;
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.x += c.speed * cloudSpeedMult * simDt;
      if (c.x > 2580) c.x = -1460;
    }
    const trafficMult = isStormy ? 0.62 : isHazy ? 0.84 : 1.0;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      v.x += v.speed * trafficMult * simDt;
      if (v.lane === 1 && v.x > 2550) v.x = -1450; else if (v.lane === -1 && v.x < -1450) v.x = 2550;
    }
    const pedSpeedMult = isStormy ? 1.24 : isHazy ? 0.86 : 1.0;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (p.pauseTimer > 0) {p.pauseTimer = Math.max(0, p.pauseTimer - simDt); continue;}
      const prevX = p.x;
      p.x += p.dir * p.speed * pedSpeedMult * simDt;
      p.phase += (p.speed * pedSpeedMult * simDt) * 0.19;
      if (!isStormy && p.role !== "police") {
        if ((prevX < -960 && p.x >= -960) || (prevX < -105 && p.x >= -105) || (prevX > 1168 && p.x <= 1168) || (prevX > 1950 && p.x <= 1950)) {if ((p.id + Math.floor(this.simElapsedSec)) % 4 === 0) {p.pauseTimer = 1.6;}}
      }
      if (p.dir > 0 && p.x > 2480) p.x = -1380; else if (p.dir < 0 && p.x < -1380) p.x = 2480;
    }
    if (isStormy) {
      for (let i = 0; i < this.rainPool.length; i++) {
        const r = this.rainPool[i];
        r.x -= r.speed * 0.22 * dt;
        r.y += r.speed * dt;
        if (r.y > 960 || r.x < -1450) {r.y = -520; r.x = ((i * 113 + Math.floor(this.simElapsedSec * 37)) % 3900) - 1400;}
      }
    }
    if (this.meetingRemainingSec > 0) {
      this.meetingRemainingSec = Math.max(0, this.meetingRemainingSec - simDt);
      if (this.meetingRemainingSec === 0) {
        for (const s of this.sims) {
          if (s.meetingActive) {
            s.meetingActive = false;
            if (s.state === "meeting") {
              s.state = "idle";
              s.replanCooldownSec = 0.3;
              s.actionLabel = "Briefing Complete";
            }
          }
        }
      }
    }
    if (this.effectiveHeat >= 50 && this.simElapsedSec - this.lastHeatNoteAtSec > 85) {
      this.lastHeatNoteAtSec = this.simElapsedSec;
      for (const s of this.sims) {this.grantMoodlet(s, {id: "heat_spike", label: "-Police Heat Spike", polarity: "neg", durationSec: 115,});}
    }
    this.stepElevator(simDt);
    for (const sim of this.sims) {
      sim.moodlets = sim.moodlets.filter((m) => m.expiresAtSimSec > this.simElapsedSec);
      this.applyPassiveDrift(sim, simDt, simHour);
      if (sim.chatCooldownSec > 0) sim.chatCooldownSec = Math.max(0, sim.chatCooldownSec - simDt);
      if (sim.replanCooldownSec > 0) sim.replanCooldownSec = Math.max(0, sim.replanCooldownSec - simDt);
      if (sim.state === "chatting") {
        sim.chatTimerSec -= simDt;
        sim.needs.bond = clamp(sim.needs.bond + simDt * 7.0);
        sim.needs.morale = clamp(sim.needs.morale + simDt * 2.5);
        sim.needs.stress = clamp(sim.needs.stress - simDt * (this.effectiveHeat >= 55 ? 0.4 : 2.6));
        if (sim.chatTimerSec <= 0) {
          sim.state = "idle";
          sim.chatPartnerId = null;
          sim.chatCooldownSec = 16;
          sim.replanCooldownSec = 0.25;
          sim.actionLabel = "Wrapping Chat";
          this.grantMoodlet(sim, { id: "crew_banter", label: "+Crew Banter", polarity: "pos", durationSec: 95 });
        }
        continue;
      }
      if (sim.state === "waiting_elev" || sim.state === "in_elev") {continue;}
      if (sim.state === "walking_to_elev") {
        const waitX = sim.elevSide === "left" ? ELEVATOR_WAIT_LEFT_X : ELEVATOR_WAIT_RIGHT_X;
        const reached = this.moveHorizontally(sim, waitX, simDt);
        if (reached) {
          sim.state = "waiting_elev";
          sim.facing = sim.elevSide === "left" ? 1 : -1;
          if (!this.elevator.queue.includes(sim.id)) {this.elevator.queue.push(sim.id);}
          this.refreshCallLights();
          sim.actionLabel = `Waiting ${formatFloorCode(sim.floor)} Lift → ${formatFloorCode(sim.destFloor || 1)}`;
        }
        continue;
      }
      if (sim.state === "meeting") {
        sim.needs.bond = clamp(sim.needs.bond + simDt * 4.5);
        sim.needs.morale = clamp(sim.needs.morale + simDt * 3.0);
        sim.facing = sim.x < 375 ? 1 : -1;
        sim.actionLabel = "In Briefing (L1)";
        continue;
      }
      if (sim.state === "walking_room") {
        if (sim.meetingActive) {
          const reached = this.moveHorizontally(sim, sim.meetingX, simDt);
          if (reached) {sim.state = "meeting"; sim.actionLabel = "In Briefing (L1)";}
          continue;
        }
        if (sim.workingFacilitySlotIdx !== null && !sim.targetStationId) {
          const layout = FACILITY_SLOT_LAYOUTS[sim.workingFacilitySlotIdx];
          if (!layout) {
            sim.workingFacilitySlotIdx = null;
            sim.state = "idle";
            continue;
          }
          const reached = this.moveHorizontally(sim, layout.workX, simDt);
          if (reached) {
            sim.state = "using";
            sim.stationTimerSec = 0;
            sim.facing = 1;
            sim.y = FLOOR_BASE_Y[layout.floor];
            const slotSnap = this.facilitySlots[layout.slotIdx];
            sim.actionLabel = slotSnap?.building ? "Building Facility" : `Tending ${slotSnap?.facName || "Facility"}`;
          }
          continue;
        }
        if (
          sim.targetStationId && this.occupiedStations[sim.targetStationId] && this.occupiedStations[sim.targetStationId] !== sim.id
        ) {
          sim.targetStationId = null;
          sim.state = "idle";
          sim.replanCooldownSec = 0.2;
          sim.actionLabel = "Station Taken";
          continue;
        }
        if (sim.targetStationId) {
          const st = SMART_STATIONS[sim.targetStationId];
          const reached = this.moveHorizontally(sim, st.x, simDt);
          if (reached) {
            if (this.occupiedStations[st.id] && this.occupiedStations[st.id] !== sim.id) {
              sim.targetStationId = null;
              sim.state = "idle";
              sim.replanCooldownSec = 0.2;
              continue;
            }
            this.occupiedStations[st.id] = sim.id;
            sim.activeStationId = st.id;
            sim.targetStationId = null;
            sim.state = "using";
            sim.stationTimerSec = 0;
            sim.facing = st.facing;
            sim.y = FLOOR_BASE_Y[st.floor] + st.standOffsetY;
            sim.actionLabel = st.shortLabel;
          }
        }
        continue;
      }
      if (sim.state === "using" && sim.workingFacilitySlotIdx !== null && !sim.activeStationId) {
        sim.stationTimerSec += simDt;
        sim.needs.morale = clamp(sim.needs.morale + simDt * 1.4);
        const criticalBreak = sim.needs.bladder < 18 || sim.needs.hunger < 20 || sim.needs.thirst < 20 || sim.needs.energy < 20;
        if (criticalBreak || sim.stationTimerSec >= 18) {
          sim.workingFacilitySlotIdx = null;
          sim.state = "idle";
          sim.replanCooldownSec = 0.35;
        }
        continue;
      }
      if (sim.state === "using" && sim.activeStationId) {
        const st = SMART_STATIONS[sim.activeStationId];
        sim.stationTimerSec += simDt;
        for (const [k, rate] of Object.entries(st.fillRates) as Array<[NeedKey, number]>) {sim.needs[k] = clamp(sim.needs[k] + rate * simDt);}
        const bladderEmergency = sim.needs.bladder < 12 && st.category !== "bladder";
        const hungerEmergency = sim.needs.hunger < 10 && st.category !== "food" && st.category !== "bladder";
        const val = sim.needs[st.primaryNeed];
        const reachedTarget = st.primaryNeed === "stress" ? val <= 100 - st.targetLevel : val >= st.targetLevel;
        if (bladderEmergency || hungerEmergency) {
          this.releaseStation(sim);
          sim.state = "idle";
          sim.replanCooldownSec = 0.05;
          sim.actionLabel = bladderEmergency ? "Emergency WC!" : "Starving!";
          continue;
        }
        if (sim.stationTimerSec >= st.minUseSec && (reachedTarget || sim.stationTimerSec >= 24)) {
          if (st.moodlet) {this.grantMoodlet(sim, {id: st.moodlet.id, label: st.moodlet.label, polarity: st.moodlet.polarity, durationSec: st.moodlet.durationSec,});}
          this.releaseStation(sim);
          sim.state = "idle";
          sim.replanCooldownSec = 0.45;
          sim.actionLabel = "Scanning Needs";
        }
        continue;
      }
      if (sim.replanCooldownSec <= 0) {this.assignBestStation(sim, simHour);}
    }
    this.tryPairBanter(nowMs);
  }
  private stepElevator(simDt: number): void {
    const el = this.elevator;
    const motorSpeed = 240;
    if (el.phase === "idle") {
      el.doorOpen = Math.max(0, el.doorOpen - simDt * 3.5);
      while (el.queue.length > 0) {
        const nextId = el.queue[0];
        const rider = this.sims.find((s) => s.id === nextId && s.state === "waiting_elev");
        if (!rider) {el.queue.shift(); continue;}
        el.activeRiderId = rider.id;
        el.targetFloor = rider.floor;
        el.phase = "summoned";
        el.phaseTimer = 0;
        break;
      }
      this.refreshCallLights();
      return;
    }
    const rider = el.activeRiderId ? this.sims.find((s) => s.id === el.activeRiderId) : null;
    if (!rider) {
      el.activeRiderId = null;
      el.phase = "idle";
      this.refreshCallLights();
      return;
    }
    if (el.phase === "summoned") {
      el.doorOpen = Math.max(0, el.doorOpen - simDt * 4.0);
      if (el.doorOpen > 0.05) return;
      const targetY = FLOOR_BASE_Y[el.targetFloor];
      const dy = targetY - el.currentY;
      const stepY = motorSpeed * simDt;
      if (Math.abs(dy) <= stepY + 1) {
        el.currentY = targetY;
        el.currentFloor = el.targetFloor;
        el.phase = "boarding";
        el.phaseTimer = 0.55;
        this.removeFromElevQueue(rider.id);
        this.refreshCallLights();
      } else {el.currentY += Math.sign(dy) * stepY;}
      return;
    }
    if (el.phase === "boarding") {
      el.doorOpen = Math.min(1, el.doorOpen + simDt * 3.6);
      rider.x += (ELEVATOR_CENTER_X - rider.x) * Math.min(1, simDt * 9);
      rider.y = el.currentY;
      rider.actionLabel = "Boarding Lift";
      el.phaseTimer -= simDt;
      if (el.phaseTimer <= 0 && el.doorOpen >= 0.92) {
        rider.x = ELEVATOR_CENTER_X;
        rider.state = "in_elev";
        el.targetFloor = rider.destFloor || 1;
        el.phase = "moving_passenger";
        el.phaseTimer = 0;
      }
      return;
    }
    if (el.phase === "moving_passenger") {
      el.doorOpen = Math.max(0, el.doorOpen - simDt * 3.8);
      rider.x = ELEVATOR_CENTER_X;
      rider.y = el.currentY;
        rider.actionLabel = `Lift → ${formatFloorCode(el.targetFloor)}`;
        if (el.doorOpen > 0.05) return;
        const destY = FLOOR_BASE_Y[el.targetFloor];
        const dy = destY - el.currentY;
        const stepY = motorSpeed * simDt;
        if (Math.abs(dy) <= stepY + 1) {
          el.currentY = destY;
          el.currentFloor = el.targetFloor;
          rider.floor = el.targetFloor;
          rider.y = destY;
          el.phase = "unloading";
          el.phaseTimer = 0.52;
        } else {el.currentY += Math.sign(dy) * stepY; rider.y = el.currentY;}
        return;
      }
      if (el.phase === "unloading") {
        el.doorOpen = Math.min(1, el.doorOpen + simDt * 3.8);
        const exitSideX =
          rider.meetingActive
            ? ELEVATOR_WAIT_LEFT_X
            : rider.workingFacilitySlotIdx !== null && FACILITY_SLOT_LAYOUTS[rider.workingFacilitySlotIdx]
            ? FACILITY_SLOT_LAYOUTS[rider.workingFacilitySlotIdx].workX < ELEVATOR_CENTER_X ? ELEVATOR_WAIT_LEFT_X : ELEVATOR_WAIT_RIGHT_X
            : rider.targetStationId && SMART_STATIONS[rider.targetStationId].x < ELEVATOR_CENTER_X ? ELEVATOR_WAIT_LEFT_X : ELEVATOR_WAIT_RIGHT_X;
        rider.x += (exitSideX - rider.x) * Math.min(1, simDt * 9);
        rider.y = FLOOR_BASE_Y[el.currentFloor];
        el.phaseTimer -= simDt;
        if (el.phaseTimer <= 0) {
          rider.x = exitSideX;
          rider.floor = el.currentFloor;
          rider.y = FLOOR_BASE_Y[el.currentFloor];
          rider.state = "walking_room";
          rider.actionLabel = rider.meetingActive
            ? "Walking to Briefing"
            : rider.workingFacilitySlotIdx !== null ? "To Facility Bay" : rider.targetStationId ? `To ${SMART_STATIONS[rider.targetStationId].shortLabel}` : "Exploring";
          el.activeRiderId = null;
          el.phase = "idle";
        }
      }
    }
  private refreshCallLights(): void {
    const lights: Record<FloorLevel, boolean> = { 1: false, 2: false, 3: false, 4: false, 5: false, 6: false };
    for (const id of this.elevator.queue) {const s = this.sims.find((x) => x.id === id && x.state === "waiting_elev"); if (s) lights[s.floor] = true;}
    if (this.elevator.phase === "summoned" && this.elevator.activeRiderId) {lights[this.elevator.targetFloor] = true;}
    this.elevator.callLights = lights;
  }
  private removeFromElevQueue(id: string): void {this.elevator.queue = this.elevator.queue.filter((x) => x !== id);}
  private requestElevator(sim: CompoundSim, destFloor: FloorLevel): void {
    sim.destFloor = destFloor;
    sim.elevSide = sim.x < ELEVATOR_CENTER_X ? "left" : "right";
    sim.state = "walking_to_elev";
    sim.actionLabel = `Going to ${formatFloorCode(sim.floor)} Lift`;
  }
  private moveHorizontally(sim: CompoundSim, targetX: number, simDt: number): boolean {
    const dx = targetX - sim.x;
    const speed = 138;
    const step = speed * simDt;
    if (Math.abs(dx) > 1) {sim.facing = dx > 0 ? 1 : -1; sim.walkCycle += simDt * 11;}
    if (Math.abs(dx) <= step + 1) {
      sim.x = targetX;
      sim.y = FLOOR_BASE_Y[sim.floor];
      return true;
    }
    sim.x += Math.sign(dx) * step;
    sim.y = FLOOR_BASE_Y[sim.floor];
    return false;
  }
  private applyPassiveDrift(sim: CompoundSim, simDt: number, simHour: number): void {
    const activeCat = sim.activeStationId ? SMART_STATIONS[sim.activeStationId]?.category : null;
    const isNight = simHour >= 21 || simHour < 6;
    if (activeCat !== "food") sim.needs.hunger = clamp(sim.needs.hunger - simDt * 0.44);
    if (activeCat !== "drink") {const harmattan = this.weather === "harmattan" ? 1.45 : 1.0; sim.needs.thirst = clamp(sim.needs.thirst - simDt * 0.56 * harmattan);}
    if (activeCat !== "sleep") sim.needs.energy = clamp(sim.needs.energy - simDt * (isNight ? 0.54 : 0.31));
    if (activeCat !== "hygiene") sim.needs.hygiene = clamp(sim.needs.hygiene - simDt * 0.34);
    if (activeCat !== "bladder") sim.needs.bladder = clamp(sim.needs.bladder - simDt * 0.46);
    if (activeCat !== "leisure" && sim.state !== "chatting") {sim.needs.bond = clamp(sim.needs.bond - simDt * 0.28);}
    const lowCount = (sim.needs.hunger < 25 ? 1 : 0) + (sim.needs.thirst < 25 ? 1 : 0) + (sim.needs.energy < 25 ? 1 : 0) + (sim.needs.bladder < 22 ? 1 : 0);
    if (activeCat !== "leisure" && activeCat !== "sleep" && activeCat !== "hygiene") {
      const heatRate = this.effectiveHeat > 30 ? (this.effectiveHeat - 30) * 0.013 : 0;
      sim.needs.stress = clamp(sim.needs.stress + simDt * (0.14 + heatRate + lowCount * 0.34));
    }
    if (sim.needs.stress > 70) {sim.needs.morale = clamp(sim.needs.morale - simDt * 0.36);}
  }
  private assignBestStation(sim: CompoundSim, simHour: number): void {
    const needsBreak = sim.needs.hunger < 25 || sim.needs.thirst < 25 || sim.needs.bladder < 25 || sim.needs.energy < 25;
    if (sim.role === "facility" && sim.assignedFacilitySlotIdx != null && !needsBreak) {
      const layout = FACILITY_SLOT_LAYOUTS[sim.assignedFacilitySlotIdx];
      if (layout) {
        const slotSnap = this.facilitySlots[layout.slotIdx];
        sim.targetStationId = null;
        sim.workingFacilitySlotIdx = layout.slotIdx;
        sim.topUtilities = [
          {
            stationId: "armored_gatehouse",
            label: slotSnap?.facName ? `Facility: ${slotSnap.facName}` : `Facility Slot ${layout.slotIdx + 1}`,
            score: 120,
            reason: slotSnap?.building ? "Construction Duty" : "Maintenance & Repair Shift",
          },
        ];
        if (sim.floor === layout.floor) {sim.state = "walking_room"; sim.actionLabel = slotSnap?.building ? "To Construction" : "To Facility Bay";} else {this.requestElevator(sim, layout.floor);}
        return;
      }
    }
    const defenders = this.sims.filter((s) => s.role === "defense");
    const defBreakCount = defenders.filter((s) => s.id !== sim.id && s.staggeredBreakActive).length;
    const criticalEmergency = sim.needs.bladder < 14 || sim.needs.hunger < 14 || sim.needs.thirst < 14 || sim.needs.energy < 14;
    const allowDefenseBreak = sim.role !== "defense" || criticalEmergency || (needsBreak && (defenders.length <= 1 || defBreakCount === 0));
    sim.staggeredBreakActive = sim.role === "defense" && needsBreak && allowDefenseBreak;
    const isNight = simHour >= 21 || simHour < 6;
    const isMeal = (simHour >= 7 && simHour <= 9.5) || (simHour >= 12 && simHour <= 14) || (simHour >= 18.5 && simHour <= 21);
    const candidates: UtilityCandidate[] = [];
    for (const st of STATION_LIST) {
      const occ = this.occupiedStations[st.id];
      if (occ && occ !== sim.id) {candidates.push({ stationId: st.id, label: st.shortLabel, score: 0, reason: "Occupied" }); continue;}
      let score = 0;
      let reason = "";
      if (st.category === "food") {score = Math.pow((100 - sim.needs.hunger) / 100, 1.45) * 115 + (isMeal ? 15 : 0); reason = `Hunger ${Math.round(sim.needs.hunger)}%`;} else if (st.category === "drink") {score = Math.pow((100 - sim.needs.thirst) / 100, 1.4) * 110 + (this.weather === "harmattan" ? 18 : 6); reason = `Thirst ${Math.round(sim.needs.thirst)}%`;} else if (st.category === "sleep") {score = Math.max(0, Math.pow((100 - sim.needs.energy) / 100, 1.45) * 118 + (isNight ? 28 : -8)); reason = isNight ? "Night Rest" : `Energy ${Math.round(sim.needs.energy)}%`;} else if (st.category === "hygiene") {score = Math.pow((100 - sim.needs.hygiene) / 100, 1.4) * 106; reason = `Hygiene ${Math.round(sim.needs.hygiene)}%`;} else if (st.category === "bladder") {score = Math.pow((100 - sim.needs.bladder) / 100, 1.75) * 136; reason = `Bladder ${Math.round(sim.needs.bladder)}%`;} else if (st.category === "leisure") {
        score = 18 + sim.needs.stress * 0.45 + (100 - sim.needs.morale) * 0.42;
        if (st.id === "boxing_gym" && sim.needs.stress > 50) score += 16;
        reason = st.id === "boxing_gym" ? "De-Stress" : "Lounge Rest";
      } else {score = 15 + st.securityWeight * 0.35 + this.effectiveHeat * 0.34; reason = "Compound Ops";}
      if (sim.arch === "hacker" && st.id === "wiretap_lab") score += 26;
      if (sim.arch === "driver" && st.id === "getaway_garage") score += 24;
      if (sim.arch === "enforcer" && (st.id === "armored_gatehouse" || st.id === "boxing_gym")) score += 20;
      if (sim.arch === "infiltrator" && (st.id === "front_ops" || st.id === "syndicate_vault")) score += 18;
      if (sim.role === "defense") {
        if (st.id === "armored_gatehouse" || st.id === "tactical_armory") {score += 68 + this.effectiveHeat * 0.45; reason = "Defense Guard Post";} else if (st.category === "security" || st.category === "ops") {score += 42; reason = "Defense Support";} else if (!allowDefenseBreak) {score *= 0.14; reason = "Holding Guard (Staggered)";} else if (st.category === "food" || st.category === "drink" || st.category === "bladder" || st.category === "sleep") {score += 36; reason = "Staggered Critical Break";} else {score *= 0.35;}
      }
      if (st.floor === sim.floor) score += 7;
      const jitter = Math.random() * 14.5;
      candidates.push({stationId: st.id, label: st.shortLabel, score: Math.round((score + jitter) * 10) / 10, reason,});
    }
    candidates.sort((a, b) => b.score - a.score);
    sim.topUtilities = candidates.slice(0, 3);
    const best = candidates[0];
    if (!best || best.score <= 0) {
      sim.replanCooldownSec = 1.4;
      sim.actionLabel = "All Stations Busy";
      return;
    }
    const targetSt = SMART_STATIONS[best.stationId];
    sim.targetStationId = targetSt.id;
    if (sim.floor === targetSt.floor) {sim.state = "walking_room"; sim.actionLabel = `To ${targetSt.shortLabel}`;} else {this.requestElevator(sim, targetSt.floor);}
  }
  private tryPairBanter(nowMs: number): void {
    for (let i = 0; i < this.sims.length; i++) {
      const a = this.sims[i];
      if (!this.canBanter(a)) continue;
      for (let j = i + 1; j < this.sims.length; j++) {
        const b = this.sims[j];
        if (!this.canBanter(b)) continue;
        if (a.floor !== b.floor) continue;
        if (Math.abs(a.x - ELEVATOR_CENTER_X) < 55 || Math.abs(b.x - ELEVATOR_CENTER_X) < 55) continue;
        if (Math.abs(a.x - b.x) > 72) continue;
        this.releaseStation(a);
        this.releaseStation(b);
        a.state = "chatting";
        b.state = "chatting";
        a.chatPartnerId = b.id;
        b.chatPartnerId = a.id;
        a.chatTimerSec = 5.8;
        b.chatTimerSec = 5.8;
        a.facing = b.x >= a.x ? 1 : -1;
        b.facing = a.x >= b.x ? 1 : -1;
        const isTense = a.needs.stress > 66 || b.needs.stress > 66 || this.effectiveHeat >= 58;
        const isTactical = !isTense && (a.role === "defense" || b.role === "defense");
        const pool = isTense ? BANTER_TENSE : isTactical ? BANTER_TACTICAL : BANTER_NORMAL;
        const pair = pool[(this.seq + i + j) % pool.length];
        const tone: "normal" | "tactical" | "tense" = isTense ? "tense" : isTactical ? "tactical" : "normal";
        a.speech = { text: pair[0], tone, expiresAtRealMs: nowMs + 3400 };
        b.speech = { text: pair[1], tone, expiresAtRealMs: nowMs + 5600 };
        a.actionLabel = isTense ? `Arguing w/ ${b.name.split(" ")[0]}` : `Chatting w/ ${b.name.split(" ")[0]}`;
        b.actionLabel = isTense ? `Arguing w/ ${a.name.split(" ")[0]}` : `Chatting w/ ${a.name.split(" ")[0]}`;
        this.pushComms(a.name, a.role, tone, pair[0]);
        this.pushComms(b.name, b.role, tone, pair[1]);
        this.seq += 1;
        break;
      }
    }
  }
  private canBanter(sim: CompoundSim): boolean {
    if (sim.meetingActive) return false;
    if (sim.chatCooldownSec > 0) return false;
    if (sim.state === "waiting_elev" || sim.state === "in_elev" || sim.state === "chatting") return false;
    if (sim.activeStationId) {
      const st = SMART_STATIONS[sim.activeStationId];
      if (st.sleepPose || st.privateStation) return false;
      return false;
    }
    return sim.state === "idle" || sim.state === "walking_room";
  }
  private releaseStation(sim: CompoundSim): void {
    if (sim.activeStationId) {
      if (this.occupiedStations[sim.activeStationId] === sim.id) {delete this.occupiedStations[sim.activeStationId];}
      sim.y = FLOOR_BASE_Y[sim.floor];
      sim.activeStationId = null;
    }
    sim.workingFacilitySlotIdx = null;
    sim.targetStationId = null;
  }
  private grantMoodlet(sim: CompoundSim, m: { id: string; label: string; polarity: "pos" | "neg"; durationSec: number }): void {
    const prev = sim.moodlets.find((x) => x.id === m.id);
    if (prev) {prev.expiresAtSimSec = this.simElapsedSec + m.durationSec; return;}
    sim.moodlets.push({id: m.id, label: m.label, polarity: m.polarity, expiresAtSimSec: this.simElapsedSec + m.durationSec,});
    if (sim.moodlets.length > 5) sim.moodlets.shift();
  }
  private pushComms(speaker: string, role: "free" | "defense" | "facility" | "system", tone: "normal" | "tactical" | "tense", text: string): void {
    this.commsLog = [{id: `c_${Date.now()}_${this.seq++}`, simTimeLabel: formatClock(this.simTimeMinutes), speaker, role, tone, text,}, ...this.commsLog,].slice(0, 26);
  }
  public getSnapshot(): CompoundHQSnapshot {
    const defenseSims = this.sims.filter((s) => s.role === "defense");
    const defenseOnWatchCount = defenseSims.filter((s) => {
      if (!s.activeStationId) return false;
      const cat = SMART_STATIONS[s.activeStationId].category;
      return cat === "security" || cat === "ops";
    }).length;
    return {
      simTimeMinutes: this.simTimeMinutes,
      simHour: this.simTimeMinutes / 60,
      weather: this.weather,
      baseHeat: this.baseHeat,
      heatBonus: this.heatBonus,
      effectiveHeat: this.effectiveHeat,
      speed: this.speed,
      sims: this.sims.map((s) => ({...s, needs: { ...s.needs }, moodlets: s.moodlets.map((m) => ({ ...m })), topUtilities: [...s.topUtilities], speech: s.speech ? { ...s.speech } : null,})),
      awayCrew: [...this.awayCrew],
      occupiedStations: { ...this.occupiedStations },
      elevator: {...this.elevator, queue: [...this.elevator.queue], callLights: { ...this.elevator.callLights },},
      commsLog: [...this.commsLog],
      defenseOnWatchCount,
      defenseTotalCount: defenseSims.length,
      meetingRemainingSec: this.meetingRemainingSec,
      facilitySlots: this.facilitySlots.map((slot) => ({...slot, stationedIds: [...slot.stationedIds], building: slot.building ? { ...slot.building } : null,})),
    };
  }
}
