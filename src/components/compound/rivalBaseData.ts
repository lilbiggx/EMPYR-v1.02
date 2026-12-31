import { RIVALS } from "../../data/gameData";
import {
  applySuccessionToRivalGenerals,
  computeRivalTierMemberPower,
  getRivalBossUnlockProgress,
  getRivalMaxPowerCap,
  getRivalMinPowerFloor,
  getRivalTierBand,
  getRivalTierBucket,
  getRivalTierBucketLabel,
  getRivalTierFromPower,
  getRivalTierIndex,
  getRivalTierMemberId,
  getRivalTierRosterCounts,
  parseRivalTierBucketFromGeneralId,
  pickRivalRaidUnit,
  recordRivalTierDefeat,
  RIVAL_BOSS_UNLOCK_REQS,
  RIVAL_GENERAL_MAX_MAX,
  RIVAL_GENERAL_MAX_MIN,
  RIVAL_GENERAL_MIN_POWER,
  RIVAL_GENERAL_RANKS_COUNT,
  RIVAL_TIER_BANDS,
  selectRaidTierBucket,
  type RivalBossUnlockProgress,
  type RivalRaidTierBucket,
  type RivalTierBand,
  type RivalTierBucket,
} from "../../lib/archrivalSuccession";
import { getRivalLeaderPersona, type NpcPersona } from "../../lib/npcPersonas";
import { buildEnemyProfile, type EnemyLoadout, type EnemyStats } from "../../lib/enemyLoadout";
import type { RoomId } from "../../types/compoundHQ";
import { SYNDICATE_ZONE_ASSIGNMENTS } from "../three/TurfMap3DOverlay";
import { voxelLook } from "../three/VoxelPerson";
import {WALL_T, type CollisionAABB, type FlatRoomRect, type FlatWallDef,} from "./flatHQNav";
import { buildWallColliders, findGridPath, resolveCircleAABBCollision } from "./gridNav";
type NpcLook = NpcPersona["look"];
export type RivalCoreRoomId =
  | "front_ops" | "syndicate_vault" | "tactical_armory" | "armored_gatehouse" | "crew_lounge";
export const RIVAL_CORE_BOUNDS = {minX: -10.5, maxX: 10.5, minZ: -6.0, maxZ: 6.0,};
export const RIVAL_CORE_ROOMS: FlatRoomRect[] = [
  {id: "tactical_armory", shortLabel: "ARMORY", x1: -10.5, x2: -5.5, z1: -6.0, z2: 0.0, floor: "concrete_stained", wallColor: "#74736c", accentColor: "#ef4444", graffitiTag: "ARMORY",},
  {id: "front_ops", shortLabel: "BOSS ROOM", x1: -5.5, x2: 3.0, z1: -6.0, z2: 0.0, floor: "wood_planks", wallColor: "#8a7f70", accentColor: "#f59e0b", graffitiTag: "BOSS",},
  {id: "syndicate_vault", shortLabel: "STASH VAULT", x1: 3.0, x2: 10.5, z1: -6.0, z2: 0.0, floor: "concrete_stained", wallColor: "#757874", accentColor: "#eab308", graffitiTag: "₵₵₵ STASH",},
  {id: "armored_gatehouse", shortLabel: "GATE CHECK", x1: -10.5, x2: -5.5, z1: 0.0, z2: 6.0, floor: "concrete_raw", wallColor: "#796a6e", accentColor: "#ea580c", graffitiTag: "KEEP OUT",},
  {id: "crew_lounge", shortLabel: "CREW LOUNGE", x1: -5.5, x2: 4.5, z1: 0.0, z2: 6.0, floor: "linoleum_worn", wallColor: "#8c8172", accentColor: "#ea8c22", graffitiTag: "TURF",},
];
export const RIVAL_CORE_ROOM_BY_ID: Record<string, FlatRoomRect> = Object.fromEntries(RIVAL_CORE_ROOMS.map((r) => [r.id, r]));
export const RIVAL_CORE_PILASTERS: [number, number][] = [[-10.5, -6.0], [-5.5, -6.0], [3.0, -6.0], [10.5, -6.0], [-10.5, 0.0], [10.5, 0.0], [-10.5, 6.0], [-5.5, 6.0], [4.5, 6.0], [4.5, 0.0],];
export const RIVAL_CORE_WALLS: FlatWallDef[] = [
  { id: "rv_ext_n1", axis: "H", fixed: -6.0, a: -10.5, b: -5.5, side: "N", color: "#74736c", hasBarbedWire: true, hasZincPatch: true },
  { id: "rv_ext_n2", axis: "H", fixed: -6.0, a: -5.5, b: 3.0, side: "N", color: "#7f7567", hasWindow: true, hasBarbedWire: true },
  { id: "rv_ext_n3", axis: "H", fixed: -6.0, a: 3.0, b: 10.5, side: "N", color: "#6d706b", hasBarbedWire: true, hasZincPatch: true },
  { id: "rv_ext_w1", axis: "V", fixed: -10.5, a: -6.0, b: 0.0, side: "W", color: "#74736c", hasWindow: true, hasBarbedWire: true },
  { id: "rv_ext_w2", axis: "V", fixed: -10.5, a: 0.0, b: 6.0, side: "W", color: "#796a6e", hasBarbedWire: true, hasZincPatch: true },
  { id: "rv_ext_e1", axis: "V", fixed: 10.5, a: -6.0, b: 0.0, side: "E", color: "#6d706b", hasBarbedWire: true },
  { id: "rv_ext_s_step", axis: "H", fixed: 0.0, a: 4.5, b: 10.5, side: "S", color: "#757874", hasBarbedWire: true },
  { id: "rv_ext_e2", axis: "V", fixed: 4.5, a: 0.0, b: 6.0, side: "E", color: "#8c8172", hasWindow: true, hasBarbedWire: true },
  { id: "rv_ext_s1", axis: "H", fixed: 6.0, a: -10.5, b: -5.5, side: "S", color: "#796a6e", hasZincPatch: true },
  { id: "rv_ext_s2", axis: "H", fixed: 6.0, a: -5.5, b: 4.5, side: "S", color: "#8c8172", hasWindow: true },
  {id: "rv_int_v_armory_boss", axis: "V", fixed: -5.5, a: -6.0, b: 0.0, side: "INT", color: "#74736c", doors: [{ id: "d_rv_armory_boss", pos: -1.6, width: 1.5, style: "metal_grille" }],},
  {id: "rv_int_v_boss_vault", axis: "V", fixed: 3.0, a: -6.0, b: 0.0, side: "INT", color: "#757874", doors: [{ id: "d_rv_boss_vault", pos: -2.65, width: 1.5, style: "vault_heavy" }],},
  {id: "rv_int_h_armory_gate", axis: "H", fixed: 0.0, a: -10.5, b: -5.5, side: "INT", color: "#74736c", doors: [{ id: "d_rv_armory_gate", pos: -7.4, width: 1.5, style: "metal_grille" }],},
  {id: "rv_int_h_boss_lounge", axis: "H", fixed: 0.0, a: -5.5, b: 3.0, side: "INT", color: "#8a7f70", hasGlassPartition: true, doors: [{ id: "d_rv_boss_lounge", pos: 0.7, width: 1.55, style: "hinged_wood" }],},
  {id: "rv_int_h_vault_stub", axis: "H", fixed: 0.0, a: 3.0, b: 4.5, side: "INT", color: "#757874",},
  {id: "rv_int_v_gate_lounge", axis: "V", fixed: -5.5, a: 0.0, b: 6.0, side: "INT", color: "#796a6e", doors: [{ id: "d_rv_gate_lounge", pos: 4.3, width: 1.65, style: "open_arch" }],},
];
export const RIVAL_CORE_WALK_SPOTS: Record<RivalCoreRoomId, { x: number; z: number }[]> = {
  tactical_armory: [{ x: -8.0, z: -1.3 }, { x: -6.6, z: -3.8 },],
  front_ops: [{ x: -1.4, z: -1.2 }, { x: -4.4, z: -3.0 }, { x: 1.5, z: -2.1 },],
  syndicate_vault: [{ x: 7.9, z: -1.6 }, { x: 9.3, z: -3.1 }, { x: 6.8, z: -1.1 },],
  armored_gatehouse: [{ x: -7.5, z: 4.2 }, { x: -7.0, z: 1.0 },],
  crew_lounge: [{ x: 0.7, z: 2.8 }, { x: -2.2, z: 5.0 }, { x: -4.5, z: 2.7 }, { x: 2.5, z: 2.6 },],
};
const RIVAL_PROP_COLLIDERS: CollisionAABB[] = [
  { x1: -10.1, x2: -6.6, z1: -5.7, z2: -4.6, kind: "prop" },
  { x1: -10.25, x2: -9.25, z1: -3.7, z2: -1.1, kind: "prop" },
  { x1: -8.1, x2: -6.4, z1: -3.2, z2: -2.1, kind: "prop" },
  { x1: -3.4, x2: 0.4, z1: -3.85, z2: -2.15, kind: "prop" },
  { x1: 0.9, x2: 2.65, z1: -5.65, z2: -4.1, kind: "prop" },
  { x1: 3.45, x2: 5.95, z1: -5.65, z2: -4.35, kind: "prop" },
  { x1: 4.15, x2: 6.1, z1: -4.3, z2: -2.9, kind: "prop" },
  { x1: 6.4, x2: 8.1, z1: -4.3, z2: -2.9, kind: "prop" },
  { x1: 3.6, x2: 5.85, z1: -2.0, z2: -0.85, kind: "prop" },
  { x1: -9.6, x2: -6.8, z1: 1.9, z2: 3.15, kind: "prop" },
  { x1: -10.2, x2: -8.6, z1: 0.4, z2: 1.35, kind: "prop" },
  { x1: -3.75, x2: -0.15, z1: 1.45, z2: 4.25, kind: "prop" },
  { x1: 1.65, x2: 3.65, z1: 0.45, z2: 1.35, kind: "prop" },
  { x1: 1.35, x2: 3.45, z1: 3.2, z2: 4.6, kind: "prop" },
];
const RIVAL_ALL_COLLIDERS: CollisionAABB[] = [...buildWallColliders(RIVAL_CORE_WALLS, WALL_T), ...RIVAL_PROP_COLLIDERS,];
function pointInRivalCore(x: number, z: number): boolean {
  if (z >= -6.0 && z <= 0.0) return x >= -10.5 && x <= 10.5;
  if (z > 0.0 && z <= 6.0) return x >= -10.5 && x <= 4.5;
  return false;
}
function pointHitsRivalCollider(x: number, z: number, pad: number): boolean {
  if (!pointInRivalCore(x, z)) return true;
  for (let i = 0; i < RIVAL_ALL_COLLIDERS.length; i++) {const c = RIVAL_ALL_COLLIDERS[i]; if (x >= c.x1 - pad && x <= c.x2 + pad && z >= c.z1 - pad && z <= c.z2 + pad) return true;}
  return false;
}
const RV_MIN_X = -10.5;
const RV_MIN_Z = -6.0;
const RV_CELL = 0.5;
const RV_COLS = 42;
const RV_ROWS = 24;
const RV_WALK_GRID = new Uint8Array(RV_COLS * RV_ROWS);
for (let r = 0; r < RV_ROWS; r++) {
  const cz = RV_MIN_Z + (r + 0.5) * RV_CELL;
  for (let c = 0; c < RV_COLS; c++) {const cx = RV_MIN_X + (c + 0.5) * RV_CELL; RV_WALK_GRID[r * RV_COLS + c] = pointHitsRivalCollider(cx, cz, 0.22) ? 0 : 1;}
}
const RV_NAV_GRID = { minX: RV_MIN_X, minZ: RV_MIN_Z, cell: RV_CELL, cols: RV_COLS, rows: RV_ROWS, walkable: RV_WALK_GRID };
export function findRivalCorePath(sx: number, sz: number, gx: number, gz: number): { x: number; z: number }[] {
  return findGridPath(RV_NAV_GRID, sx, sz, gx, gz, { pointHits: pointHitsRivalCollider, linePad: 0.24, maxNodes: 1100, nearestRadius: 8 });
}
export function resolveRivalCoreCollision(x: number, z: number, radius = 0.27): { x: number; z: number } {
  return resolveCircleAABBCollision(x, z, RIVAL_ALL_COLLIDERS, radius, (px, pz, r) => ({x: Math.max(-10.5 + r, Math.min(pz > 0.0 ? 4.5 - r : 10.5 - r, px)), z: Math.max(-6.0 + r, Math.min(6.0 - r, pz)),}));
}
export function getRivalCoreAreaLabel(x: number, z: number): string {for (const r of RIVAL_CORE_ROOMS) {if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) {return r.shortLabel;}} return "STRONGHOLD";}
export interface RivalGeneralProfile {
  id: string;
  rivalId: string;
  name: string;
  rank: string;
  rankNumber: number;
  badgeCode: string;
  tierIndex: number;
  role: string;
  specialty: string;
  isBoss: boolean;
  gender: "male" | "female";
  homeRoom: RivalCoreRoomId;
  patrolRooms: RivalCoreRoomId[];
  powerWeight: number;
  powerRating: number;
  look: NpcLook;
  vLook: Record<string, any>;
  generation?: number;
  isSuccessor?: boolean;
  predecessorName?: string;
  baseRankNumber?: number;
  tierSlotIdx?: number;
  tierCount?: number;
  tierMinPower?: number;
  tierMaxPower?: number;
  combatPowerBonus?: number;
  surgeCount?: number;
  rankDelta?: number;
}
const GENERAL_ROLES: {
  key: string;
  rank: string;
  rankNumber: number;
  badgeCode: string;
  role: string;
  specialty: string;
  homeRoom: RivalCoreRoomId;
  patrolRooms: RivalCoreRoomId[];
  powerWeight: number;
  build: string;
  outerwear: string;
  glasses: string;
  accessory: string;
}[] = [
  {
    key: "war_general",
    rank: "War General",
    rankNumber: 7,
    badgeCode: "T7",
    role: "Strike Commander",
    specialty: "Turf Assaults & Heavy Raids",
    homeRoom: "tactical_armory",
    patrolRooms: ["tactical_armory", "front_ops", "armored_gatehouse", "crew_lounge"],
    powerWeight: 0.16,
    build: "muscular",
    outerwear: "biker_jacket",
    glasses: "shades",
    accessory: "cuban_link",
  },
  {
    key: "vault_keeper",
    rank: "Vault Keeper",
    rankNumber: 6,
    badgeCode: "T6",
    role: "Syndicate Treasurer",
    specialty: "Cash Stash & Laundering",
    homeRoom: "syndicate_vault",
    patrolRooms: ["syndicate_vault", "front_ops", "crew_lounge"],
    powerWeight: 0.14,
    build: "regular",
    outerwear: "velvet_blazer",
    glasses: "round",
    accessory: "double_chain",
  },
  {
    key: "intel_officer",
    rank: "Intel Officer",
    rankNumber: 5,
    badgeCode: "T5",
    role: "Signals & Fixer",
    specialty: "Wiretaps & Counter-Ops",
    homeRoom: "front_ops",
    patrolRooms: ["front_ops", "crew_lounge", "syndicate_vault", "tactical_armory"],
    powerWeight: 0.12,
    build: "slim",
    outerwear: "street_hoodie",
    glasses: "blue_frames",
    accessory: "silver_chain",
  },
  {
    key: "gate_captain",
    rank: "Gate Captain",
    rankNumber: 4,
    badgeCode: "T4",
    role: "Fortress Warden",
    specialty: "Base Defense & Lockdowns",
    homeRoom: "armored_gatehouse",
    patrolRooms: ["armored_gatehouse", "tactical_armory", "crew_lounge", "front_ops"],
    powerWeight: 0.1,
    build: "brute",
    outerwear: "mobster_overcoat",
    glasses: "shades",
    accessory: "cuban_link",
  },
  {
    key: "enforcer",
    rank: "Enforcer",
    rankNumber: 3,
    badgeCode: "T3",
    role: "Heavy Muscle",
    specialty: "Collections & Ambush",
    homeRoom: "tactical_armory",
    patrolRooms: ["tactical_armory", "armored_gatehouse", "crew_lounge"],
    powerWeight: 0.08,
    build: "muscular",
    outerwear: "badged_bomber",
    glasses: "none",
    accessory: "razor_pendant",
  },
  {
    key: "street_runner",
    rank: "Street Runner",
    rankNumber: 2,
    badgeCode: "T2",
    role: "Block Runner",
    specialty: "Escort & Fast Intel",
    homeRoom: "crew_lounge",
    patrolRooms: ["crew_lounge", "armored_gatehouse", "front_ops"],
    powerWeight: 0.06,
    build: "slim",
    outerwear: "street_hoodie",
    glasses: "none",
    accessory: "silver_chain",
  },
  {
    key: "recruit",
    rank: "Recruit",
    rankNumber: 1,
    badgeCode: "T1",
    role: "Lookout & Initiate",
    specialty: "Perimeter Watch & Errands",
    homeRoom: "armored_gatehouse",
    patrolRooms: ["armored_gatehouse", "crew_lounge"],
    powerWeight: 0.04,
    build: "regular",
    outerwear: "badged_bomber",
    glasses: "none",
    accessory: "none",
  },
];
const EXTRA_FIRST_NAMES: { name: string; gender: "male" | "female" }[] = [
  { name: "Kojo", gender: "male" }, { name: "Ama", gender: "female" }, { name: "Yaw", gender: "male" },
  { name: "Akosua", gender: "female" }, { name: "Kwesi", gender: "male" }, { name: "Esi", gender: "female" },
  { name: "Kofi", gender: "male" }, { name: "Abena", gender: "female" }, { name: "Mensah", gender: "male" },
  { name: "Afia", gender: "female" }, { name: "Tetteh", gender: "male" }, { name: "Adwoa", gender: "female" },
  { name: "Nii", gender: "male" }, { name: "Naa", gender: "female" }, { name: "Osei", gender: "male" },
  { name: "Efua", gender: "female" }, { name: "Kwadwo", gender: "male" }, { name: "Yaa", gender: "female" },
];
const EXTRA_TAGS = ["Blade", "Pipe", "Sledge", "Switch", "Wire", "Ghost", "Brick", "Rook", "Fang", "Lock", "Bolt", "Dust", "Iron", "Flash", "Crow", "Viper", "Spike", "Kite"];
const RIVAL_GENERAL_NAMES: Record<string, { name: string; gender: "male" | "female" }[]> = {
  kpakpa: [{ name: "Tetteh Breaker", gender: "male" }, { name: "Naa Korkor", gender: "female" }, { name: "Odartey Wire", gender: "male" }, { name: "Laryea Dock", gender: "male" }, { name: "Nii Armah", gender: "male" },],
  coastal: [{ name: "Bosun Ato", gender: "male" }, { name: "Esi Harbour", gender: "female" }, { name: "Kobina Radar", gender: "male" }, { name: "Paapa Reef", gender: "male" }, { name: "Kojo Anchor", gender: "male" },],
  lions: [
    { name: "Musa Iron-Jaw", gender: "male" },
    { name: "Amina Gold", gender: "female" },
    { name: "Ibrahim Cipher", gender: "male" },
    { name: "Suleyman Fang", gender: "male" },
    { name: "Gariba Wall", gender: "male" },
  ],
  nima: [{ name: "Razak Blade", gender: "male" }, { name: "Zainab Ledger", gender: "female" }, { name: "Hamza Burner", gender: "male" }, { name: "Yusuf Night", gender: "male" }, { name: "Bawa Gate", gender: "male" },],
  silk: [
    { name: "Akosua Viper", gender: "female" },
    { name: "Kofi Velvet", gender: "male" },
    { name: "Abena Signal", gender: "female" },
    { name: "Nana Bentsil", gender: "male" },
    { name: "Kwesi Shield", gender: "male" },
  ],
  cantonments: [
    { name: "Major Osei", gender: "male" },
    { name: "Maame Serwaa", gender: "female" },
    { name: "Kwadwo Proxy", gender: "male" },
    { name: "Baffour Crest", gender: "male" },
    { name: "Boateng Bastion", gender: "male" },
  ],
  kings: [
    { name: "Agyemang Crusher", gender: "male" },
    { name: "Afia Bullion", gender: "female" },
    { name: "Ofori Switch", gender: "male" },
    { name: "Kyei Junction", gender: "male" },
    { name: "Owusu Iron", gender: "male" },
  ],
  ashanti: [
    { name: "Bonsu Machete", gender: "male" },
    { name: "Adwoa Carat", gender: "female" },
    { name: "Frimpong Echo", gender: "male" },
    { name: "Adomako Pit", gender: "male" },
    { name: "Antwi Bunker", gender: "male" },
  ],
  circle: [
    { name: "Paa Kwesi Hammer", gender: "male" },
    { name: "Gifty Sim", gender: "female" },
    { name: "Ebo Firewall", gender: "male" },
    { name: "Bediako Flash", gender: "male" },
    { name: "Tawiah Lock", gender: "male" },
  ],
  spintex: [
    { name: "Kobby Nitro", gender: "male" },
    { name: "Efua Ledger", gender: "female" },
    { name: "Fii Telemetry", gender: "male" },
    { name: "Quaye Drift", gender: "male" },
    { name: "Sarpong Steel", gender: "male" },
  ],
  tema: [
    { name: "Alhassan Crane", gender: "male" },
    { name: "Mavis Manifest", gender: "female" },
    { name: "Nortey Customs", gender: "male" },
    { name: "Asare Pier", gender: "male" },
    { name: "Doku Container", gender: "male" },
  ],
};
const SKINS = ["#3b2219", "#472a1c", "#5a3825", "#6e4226", "#8d5531", "#a96e46"];
const MALE_HAIRS = ["fade", "dreads", "flat_top_fade", "cornrows", "bald", "afro"];
const FEMALE_HAIRS = ["long", "braids", "ponytail", "bob"];
const BEARDS = ["goatee", "stubble", "full", "none"];
const FACES = ["square", "heavy_jaw", "oval", "narrow", "long"];
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {h ^= s.charCodeAt(i); h = Math.imul(h, 16777619);}
  return h >>> 0;
}
const RIVAL_COLOR_BY_ID: Record<string, string> = Object.fromEntries(
  (Object.values(SYNDICATE_ZONE_ASSIGNMENTS) as { rivalId: string; color: string }[]).map((v) => [v.rivalId, v.color])
);
export function getRivalAccentColor(rivalId: string): string {return RIVAL_COLOR_BY_ID[rivalId] || "#ef4444";}
const _generalsCache = new Map<string, RivalGeneralProfile[]>();
export function getRivalGenerals(rivalId: string): RivalGeneralProfile[] {
  const cached = _generalsCache.get(rivalId);
  if (cached) return cached;
  const rivalIdx = Math.max(0, RIVALS.findIndex((r) => r.id === rivalId));
  const rival = RIVALS[rivalIdx] || RIVALS[0];
  const tierIndex = rivalIdx + 1;
  const accent = getRivalAccentColor(rival.id);
  const leaderPersona = getRivalLeaderPersona(rival.id);
  const bossLook: NpcLook = leaderPersona?.look
    ? { ...leaderPersona.look, stance: "crossed" }
    : {
        gender: "male",
        skin: "#472a1c",
        hair: "fade",
        hair_color: "#18181b",
        build: "muscular",
        face: "square",
        nose: "broad",
        brows: "thick",
        beard: "goatee",
        glasses: "shades",
        marks: "scar",
        accessory: "cuban_link",
        outerwear: "velvet_blazer",
        stance: "crossed",
        outfit: {top: accent, under: "#18181b", bottom: "#18181b", shoes: "#09090b", top_style: "jacket", bottom_style: "pants", shoe_style: "boots", pattern: "plain",},
      };
  const bossBand = getRivalTierBand(RIVAL_GENERAL_RANKS_COUNT);
  const bossProfile: RivalGeneralProfile = {
    id: getRivalTierMemberId(rival.id, RIVAL_GENERAL_RANKS_COUNT, 0),
    rivalId: rival.id,
    name: rival.boss,
    rank: bossBand.rank,
    rankNumber: bossBand.rankNumber,
    badgeCode: bossBand.badgeCode,
    tierIndex,
    tierSlotIdx: 0,
    tierCount: 1,
    tierMinPower: bossBand.minPower,
    tierMaxPower: bossBand.maxPower,
    role: `${rival.name} Leader`,
    specialty: `${rival.personality} · ${rival.bloc}`,
    isBoss: true,
    gender: leaderPersona?.gender || (bossLook.gender === "female" ? "female" : "male"),
    homeRoom: "front_ops",
    patrolRooms: ["front_ops", "syndicate_vault", "crew_lounge", "tactical_armory"],
    powerWeight: 0.24,
    powerRating: getRivalMaxPowerCap(rival.id),
    look: bossLook,
    vLook: voxelLook(bossLook),
  };
  const namesList = RIVAL_GENERAL_NAMES[rival.id] || RIVAL_GENERAL_NAMES.kpakpa;
  const counts = getRivalTierRosterCounts(rival.id);
  const usedNames = new Set<string>([rival.boss.toLowerCase()]);
  const generals: RivalGeneralProfile[] = [bossProfile];
  const STANCES = ["hips", "crossed", "relaxed", "hips", "crossed"] as const;
  let memberSeq = 0;
  GENERAL_ROLES.forEach((roleDef, roleIdx) => {
    const tierBand = getRivalTierBand(roleDef.rankNumber);
    const tierCount = Math.max(1, counts[roleDef.rankNumber - 1] || 1);
    for (let slotIdx = 0; slotIdx < tierCount; slotIdx += 1) {
      let entry: { name: string; gender: "male" | "female" };
      if (slotIdx === 0 && namesList[roleIdx] && !usedNames.has(namesList[roleIdx].name.toLowerCase())) {
        entry = namesList[roleIdx];
      } else {
        const seedIdx = hashStr(`${rival.id}:t${roleDef.rankNumber}:s${slotIdx}`);
        let candidate = EXTRA_FIRST_NAMES[(seedIdx + memberSeq) % EXTRA_FIRST_NAMES.length];
        let tag = EXTRA_TAGS[(seedIdx >>> 4) % EXTRA_TAGS.length];
        let name = `${candidate.name} ${tag}`;
        let attempt = 1;
        while (usedNames.has(name.toLowerCase())) {
          candidate = EXTRA_FIRST_NAMES[(seedIdx + memberSeq + attempt) % EXTRA_FIRST_NAMES.length];
          tag = EXTRA_TAGS[((seedIdx >>> 4) + attempt * 3) % EXTRA_TAGS.length];
          name = `${candidate.name} ${tag}`;
          attempt += 1;
        }
        entry = { name, gender: candidate.gender };
      }
      usedNames.add(entry.name.toLowerCase());
      const memberId = getRivalTierMemberId(rival.id, roleDef.rankNumber, slotIdx);
      const h = hashStr(`${rival.id}_${memberId}_${entry.name}`);
      const isFem = entry.gender === "female";
      const skin = SKINS[h % SKINS.length];
      const hair = isFem ? FEMALE_HAIRS[(h >>> 4) % FEMALE_HAIRS.length] : MALE_HAIRS[(h >>> 4) % MALE_HAIRS.length];
      const topPalette = [accent, "#18181b", "#27272a", accent, "#1e293b"];
      const underPalette = ["#18181b", accent, "#e2e8f0", "#0f172a", accent];
      const hat = roleIdx === 0 && slotIdx === 0 ? { model: "cap", color: accent } : roleDef.rankNumber === 4 && slotIdx === 0 ? { model: "kufi", color: "#18181b" } : undefined;
      const look: NpcLook = {
        gender: entry.gender,
        skin,
        hair,
        hair_color: "#18181b",
        build: isFem ? (memberSeq % 2 === 0 ? "slim" : "curvy") : roleDef.build,
        face: FACES[(h >>> 8) % FACES.length],
        nose: isFem ? "button" : "broad",
        brows: isFem ? "thin" : "thick",
        beard: isFem ? "none" : BEARDS[(h >>> 12) % BEARDS.length],
        glasses: roleDef.glasses,
        marks: memberSeq % 4 === 0 ? "scar" : "none",
        hat,
        accessory: roleDef.accessory,
        outerwear: roleDef.outerwear,
        stance: STANCES[memberSeq % STANCES.length],
        outfit: {
          top: topPalette[memberSeq % topPalette.length],
          under: underPalette[memberSeq % underPalette.length],
          bottom: memberSeq % 2 === 0 ? "#18181b" : "#1f2937",
          shoes: "#09090b",
          top_style: roleDef.outerwear === "street_hoodie" ? "hoodie" : "jacket",
          bottom_style: "pants",
          shoe_style: memberSeq % 3 === 2 ? "sneakers" : "boots",
          pattern: memberSeq % 4 === 1 ? "kente" : memberSeq % 4 === 3 ? "stripes" : "plain",
        },
      };
      const basePow = computeRivalTierMemberPower(rival.id, roleDef.rankNumber, slotIdx, tierCount);
      generals.push({
        id: memberId,
        rivalId: rival.id,
        name: entry.name,
        rank: roleDef.rank,
        rankNumber: roleDef.rankNumber,
        badgeCode: roleDef.badgeCode,
        tierIndex,
        tierSlotIdx: slotIdx,
        tierCount,
        tierMinPower: tierBand.minPower,
        tierMaxPower: tierBand.maxPower,
        role: tierCount > 1 ? `${roleDef.role} #${slotIdx + 1}` : roleDef.role,
        specialty: roleDef.specialty,
        isBoss: false,
        gender: entry.gender,
        homeRoom: roleDef.homeRoom,
        patrolRooms: roleDef.patrolRooms,
        powerWeight: Number((roleDef.powerWeight / tierCount).toFixed(3)),
        powerRating: basePow,
        look,
        vLook: voxelLook(look),
      });
      memberSeq += 1;
    }
  });
  _generalsCache.set(rivalId, generals);
  return generals;
}
export {
  RIVAL_BOSS_UNLOCK_REQS,
  RIVAL_GENERAL_MIN_POWER,
  RIVAL_GENERAL_MAX_MIN,
  RIVAL_GENERAL_MAX_MAX,
  RIVAL_GENERAL_RANKS_COUNT,
  RIVAL_TIER_BANDS,
  getRivalBossUnlockProgress,
  getRivalTierBand,
  getRivalTierBucket,
  getRivalTierBucketLabel,
  getRivalTierFromPower,
  getRivalTierRosterCounts,
  getRivalTierMemberId,
  computeRivalTierMemberPower,
  getRivalTierIndex,
  getRivalMinPowerFloor,
  getRivalMaxPowerCap,
  parseRivalTierBucketFromGeneralId,
  pickRivalRaidUnit,
  recordRivalTierDefeat,
  selectRaidTierBucket,
  type RivalBossUnlockProgress,
  type RivalRaidTierBucket,
  type RivalTierBand,
  type RivalTierBucket,
};
export interface RivalGeneralPowerStats {
  power: number;
  atk: number;
  def: number;
  minFloor: number;
  maxCap: number;
  sharePct: number;
  tierLabel: string;
  tierNumber: number;
  tierBandMin: number;
  tierBandMax: number;
  muscle: number;
  brains: number;
  wheels: number;
  stealth: number;
  gearPower: number;
}
export interface SyncedRivalGeneralProfile extends RivalGeneralProfile {
  stats: RivalGeneralPowerStats;
  crewStats: EnemyStats;
  loadout: EnemyLoadout;
}
export function getRivalGeneralTierLabel(power: number): string {
  const band = getRivalTierFromPower(power);
  return `TIER ${band.rankNumber} · ${band.rank.toUpperCase()}`;
}
export function getRivalGeneralPowerStats(
  rivalId: string,
  general: RivalGeneralProfile,
  _allGenerals?: RivalGeneralProfile[]
): RivalGeneralPowerStats {
  const minFloor = getRivalMinPowerFloor(rivalId);
  const maxCap = getRivalMaxPowerCap(rivalId);
  const baseRankNum = general.baseRankNumber || general.rankNumber || (general.isBoss ? RIVAL_GENERAL_RANKS_COUNT : 1);
  const counts = getRivalTierRosterCounts(rivalId);
  const slotIdx = Number.isFinite(Number(general.tierSlotIdx)) ? Number(general.tierSlotIdx) : 0;
  const tierCount = Number.isFinite(Number(general.tierCount)) ? Number(general.tierCount) : Math.max(1, counts[baseRankNum - 1] || 1);
  const basePower = computeRivalTierMemberPower(rivalId, baseRankNum, slotIdx, tierCount);
  const genNum = Math.max(1, Number(general.generation || 1));
  const successionBonus = genNum > 1 ? Math.min(28, (genNum - 1) * 7) : 0;
  const combatPowerBonus = Math.max(0, Math.round(Number(general.combatPowerBonus || 0)));
  const power = Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, basePower + successionBonus + combatPowerBonus));
  const band = getRivalTierFromPower(power);
  const isAtkLean = general.homeRoom === "tactical_armory" || general.isBoss;
  const isDefLean = general.homeRoom === "armored_gatehouse" || general.homeRoom === "syndicate_vault";
  const leanSpan = Math.max(2, Math.round(power * 0.045));
  const jitter = ((hashStr(`gen_stat:${general.id}`) % 5) - 2);
  const atkOffset = isAtkLean ? leanSpan + jitter : isDefLean ? -leanSpan + jitter : jitter;
  const defOffset = isDefLean ? leanSpan - jitter : isAtkLean ? -Math.round(leanSpan * 0.65) - jitter : -jitter;
  const atk = Math.max(Math.max(1, RIVAL_GENERAL_MIN_POWER - 4), Math.min(RIVAL_GENERAL_MAX_MAX, power + atkOffset));
  const def = Math.max(Math.max(1, RIVAL_GENERAL_MIN_POWER - 4), Math.min(RIVAL_GENERAL_MAX_MAX, power + defOffset));
  const enemyProfile = buildEnemyProfile({
    id: `${rivalId}:${general.id}`,
    power,
    tier: band.rankNumber,
    role: `${general.role || ""} ${general.specialty || ""}`,
    homeRoom: general.homeRoom,
    isBoss: general.isBoss,
  });
  return {
    power,
    atk,
    def,
    minFloor,
    maxCap: Math.min(RIVAL_GENERAL_MAX_MAX, Math.max(maxCap, power)),
    sharePct: Math.round((Number(general.powerWeight) || 0) * 100),
    tierLabel: getRivalGeneralTierLabel(power),
    tierNumber: band.rankNumber,
    tierBandMin: band.minPower,
    tierBandMax: band.maxPower,
    muscle: enemyProfile.stats.muscle,
    brains: enemyProfile.stats.brains,
    wheels: enemyProfile.stats.wheels,
    stealth: enemyProfile.stats.stealth,
    gearPower: enemyProfile.gearPower,
  };
}
export function getSyncedRivalGenerals(
  player: any,
  rivalId: string
): SyncedRivalGeneralProfile[] {
  const base = getRivalGenerals(rivalId);
  const withSuccession = applySuccessionToRivalGenerals(player, rivalId, base, voxelLook);
  return withSuccession.map((gen) => {
    const stats = getRivalGeneralPowerStats(rivalId, gen, withSuccession);
    const enemyProfile = buildEnemyProfile({
      id: `${rivalId}:${gen.id}`,
      power: stats.power,
      tier: stats.tierNumber,
      role: `${gen.role || ""} ${gen.specialty || ""}`,
      homeRoom: gen.homeRoom,
      isBoss: gen.isBoss,
    });
    return {
      ...gen,
      powerRating: stats.power,
      tierMinPower: stats.tierBandMin,
      tierMaxPower: stats.tierBandMax,
      stats,
      crewStats: enemyProfile.stats,
      loadout: enemyProfile.loadout,
    };
  });
}
export function pickNextRivalTarget(
  generals: SyncedRivalGeneralProfile[],
  progress: RivalBossUnlockProgress
): SyncedRivalGeneralProfile | null {
  if (!Array.isArray(generals) || generals.length === 0) return null;
  if (progress.bossUnlocked) {
    return generals.find((g) => g.isBoss) || generals[0];
  }
  const bucket = progress.nextBucket || "low";
  const nonBoss = generals.filter((g) => !g.isBoss);
  const matching = nonBoss
    .filter((g) => getRivalTierBucket(g.stats?.tierNumber || g.rankNumber, g.isBoss) === bucket)
    .sort((a, b) => (a.stats?.power || 0) - (b.stats?.power || 0));
  if (matching.length > 0) return matching[0];
  const ordered = [...nonBoss].sort((a, b) => (a.stats?.power || 0) - (b.stats?.power || 0));
  return ordered[0] || generals[generals.length - 1];
}
export function resolveRaidGeneral(
  player: any,
  raid: { rival?: string; generalId?: string; tierBucket?: string } | null | undefined,
  generals?: SyncedRivalGeneralProfile[]
): SyncedRivalGeneralProfile | null {
  if (!raid?.rival) return null;
  const list = Array.isArray(generals) && generals.length > 0 ? generals : getSyncedRivalGenerals(player, raid.rival);
  if (list.length === 0) return null;
  if (raid.generalId) {
    const exact = list.find((g) => g.id === raid.generalId);
    if (exact) return exact;
  }
  const targetBucket = raid.tierBucket === "high" || raid.tierBucket === "mid" || raid.tierBucket === "low" ? raid.tierBucket : "low";
  const bucketMatches = list.filter((g) => !g.isBoss && getRivalTierBucket(g.stats?.tierNumber || g.rankNumber, g.isBoss) === targetBucket);
  if (bucketMatches.length > 0) {
    return bucketMatches.sort((a, b) => (a.stats?.power || 0) - (b.stats?.power || 0))[0];
  }
  const nonBoss = list.filter((g) => !g.isBoss).sort((a, b) => (a.stats?.power || 0) - (b.stats?.power || 0));
  return nonBoss[0] || list[list.length - 1];
}
export type { RoomId };
