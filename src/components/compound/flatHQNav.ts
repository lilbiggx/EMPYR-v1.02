import type { RoomId } from "../../types/compoundHQ";
import { buildWallColliders, findGridPath, hasClearGridLine, resolveCircleAABBCollision } from "./gridNav";
export type FlatFloorKind =
  | "concrete_raw"
  | "concrete_stained"
  | "linoleum_worn"
  | "wood_planks"
  | "tile_grimy"
  | "garage"
  | "marble_cream"
  | "marble_obsidian"
  | "terrazzo_gold"
  | "jade_mosaic";
export interface FlatRoomRect {
  id: RoomId;
  shortLabel: string;
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  floor: FlatFloorKind;
  wallColor: string;
  accentColor: string;
  graffitiTag?: string;
}
export const FLAT_ROOMS: FlatRoomRect[] = [
  {id: "syndicate_vault", shortLabel: "STASH VAULT", x1: -12.0, x2: -4.5, z1: -11.5, z2: -5.5, floor: "concrete_stained", wallColor: "#757874", accentColor: "#eab308", graffitiTag: "₵₵₵ STASH",},
  {id: "front_ops", shortLabel: "BOSS DEN", x1: -4.5, x2: 4.0, z1: -11.5, z2: -5.5, floor: "wood_planks", wallColor: "#8a7f70", accentColor: "#f59e0b", graffitiTag: "KINGPIN",},
  {id: "wiretap_lab", shortLabel: "BURNER & HACK DEN", x1: 4.0, x2: 12.0, z1: -11.5, z2: -5.5, floor: "concrete_raw", wallColor: "#6e7778", accentColor: "#22d3ee", graffitiTag: "NO WIRE",},
  {id: "tactical_armory", shortLabel: "STRAP ROOM", x1: -14.5, x2: -9.5, z1: -5.5, z2: 0.5, floor: "concrete_stained", wallColor: "#74736c", accentColor: "#ef4444", graffitiTag: "ARMORY",},
  {id: "boxing_gym", shortLabel: "SCRAP GYM", x1: -9.5, x2: -4.5, z1: -5.5, z2: 0.5, floor: "concrete_raw", wallColor: "#837b6f", accentColor: "#f97316", graffitiTag: "GRIND",},
  {id: "bunk_quarters", shortLabel: "CRASH BUNKS", x1: -4.5, x2: 2.0, z1: -5.5, z2: 0.5, floor: "wood_planks", wallColor: "#8f8272", accentColor: "#d97706",},
  {id: "bathroom_bay", shortLabel: "BATHHOUSE & WC", x1: 2.0, x2: 6.5, z1: -5.5, z2: 0.5, floor: "tile_grimy", wallColor: "#7b8884", accentColor: "#38bdf8",},
  {id: "jollof_kitchen", shortLabel: "JOLLOF SPOT", x1: 6.5, x2: 14.5, z1: -5.5, z2: 0.5, floor: "linoleum_worn", wallColor: "#93806c", accentColor: "#f59e0b", graffitiTag: "CHOP BAR",},
  {id: "armored_gatehouse", shortLabel: "IRON GATE CHECK", x1: -14.5, x2: -9.5, z1: 0.5, z2: 6.5, floor: "concrete_raw", wallColor: "#796a6e", accentColor: "#ea580c", graffitiTag: "KEEP OUT",},
  {id: "crew_lounge", shortLabel: "BLOCK HANGOUT", x1: -9.5, x2: 0.5, z1: 0.5, z2: 6.5, floor: "linoleum_worn", wallColor: "#8c8172", accentColor: "#ea8c22", graffitiTag: "ACCRA 030",},
  {id: "generator_sobolo", shortLabel: "GENSET & SOBOLO", x1: 0.5, x2: 6.5, z1: 0.5, z2: 6.5, floor: "concrete_stained", wallColor: "#7d796f", accentColor: "#eab308",},
  {id: "getaway_garage", shortLabel: "CHOP SHOP BAY", x1: 6.5, x2: 14.5, z1: 0.5, z2: 6.5, floor: "garage", wallColor: "#707475", accentColor: "#22c55e", graffitiTag: "TURBO",},
];
export const FLAT_ROOM_BY_ID: Record<RoomId, FlatRoomRect> = FLAT_ROOMS.reduce((acc, r) => {acc[r.id] = r; return acc;}, {} as Record<RoomId, FlatRoomRect>);
export interface FlatFacilityBayRect {
  slotIdx: number;
  x1: number;
  x2: number;
  z1: number;
  z2: number;
}
export const FLAT_FACILITY_BAYS: FlatFacilityBayRect[] = [0, 1, 2, 3, 4, 5].map((slotIdx) => ({slotIdx, x1: -12.0 + slotIdx * 4.0, x2: -12.0 + (slotIdx + 1) * 4.0, z1: 6.5, z2: 11.5,}));
export type WallSide = "N" | "S" | "W" | "E" | "INT";
export type DoorStyle = "hinged_wood" | "metal_grille" | "vault_heavy" | "open_arch";
export interface FlatDoorDef {
  id: string;
  pos: number;
  width: number;
  style: DoorStyle;
}
export interface FlatWallDef {
  id: string;
  axis: "H" | "V";
  fixed: number;
  a: number;
  b: number;
  side: WallSide;
  color: string;
  hasWindow?: boolean;
  hasZincPatch?: boolean;
  hasBarbedWire?: boolean;
  hasGlassPartition?: boolean;
  doors?: FlatDoorDef[];
}
export const WALL_H = 2.55;
export const WALL_T = 0.24;
export const FLAT_WALLS: FlatWallDef[] = [
  { id: "ext_n_1", axis: "H", fixed: -11.5, a: -12.0, b: -4.5, side: "N", color: "#6d706b", hasBarbedWire: true, hasZincPatch: true },
  { id: "ext_n_2", axis: "H", fixed: -11.5, a: -4.5, b: 4.0, side: "N", color: "#7f7567", hasWindow: true, hasBarbedWire: true },
  { id: "ext_n_3", axis: "H", fixed: -11.5, a: 4.0, b: 12.0, side: "N", color: "#667070", hasWindow: true, hasBarbedWire: true },
  { id: "ext_n_wstep", axis: "H", fixed: -5.5, a: -14.5, b: -12.0, side: "N", color: "#74736c", hasBarbedWire: true },
  { id: "ext_n_estep", axis: "H", fixed: -5.5, a: 12.0, b: 14.5, side: "N", color: "#8c7a66", hasBarbedWire: true },
  { id: "ext_w_north", axis: "V", fixed: -12.0, a: -11.5, b: -5.5, side: "W", color: "#6d706b", hasBarbedWire: true },
  { id: "ext_w_mid1", axis: "V", fixed: -14.5, a: -5.5, b: 0.5, side: "W", color: "#74736c", hasWindow: true, hasBarbedWire: true },
  { id: "ext_w_mid2", axis: "V", fixed: -14.5, a: 0.5, b: 6.5, side: "W", color: "#796a6e", hasBarbedWire: true, hasZincPatch: true },
  { id: "ext_w_south", axis: "V", fixed: -12.0, a: 6.5, b: 11.5, side: "W", color: "#6e716d", hasBarbedWire: true },
  { id: "ext_e_north", axis: "V", fixed: 12.0, a: -11.5, b: -5.5, side: "E", color: "#667070", hasWindow: true, hasBarbedWire: true },
  { id: "ext_e_mid1", axis: "V", fixed: 14.5, a: -5.5, b: 0.5, side: "E", color: "#8c7a66", hasWindow: true, hasBarbedWire: true },
  { id: "ext_e_mid2", axis: "V", fixed: 14.5, a: 0.5, b: 6.5, side: "E", color: "#6d7172", hasZincPatch: true, hasBarbedWire: true },
  { id: "ext_e_south", axis: "V", fixed: 12.0, a: 6.5, b: 11.5, side: "E", color: "#6e716d", hasBarbedWire: true },
  { id: "ext_s_wstep", axis: "H", fixed: 6.5, a: -14.5, b: -12.0, side: "S", color: "#796a6e", hasBarbedWire: true },
  { id: "ext_s_estep", axis: "H", fixed: 6.5, a: 12.0, b: 14.5, side: "S", color: "#6d7172", hasBarbedWire: true },
  { id: "ext_s_b0", axis: "H", fixed: 11.5, a: -12.0, b: -8.0, side: "S", color: "#72736d", hasZincPatch: true },
  { id: "ext_s_b1", axis: "H", fixed: 11.5, a: -8.0, b: -4.0, side: "S", color: "#76756f" },
  { id: "ext_s_b2", axis: "H", fixed: 11.5, a: -4.0, b: 0.0, side: "S", color: "#72736d", hasWindow: true },
  { id: "ext_s_b3", axis: "H", fixed: 11.5, a: 0.0, b: 4.0, side: "S", color: "#76756f" },
  { id: "ext_s_b4", axis: "H", fixed: 11.5, a: 4.0, b: 8.0, side: "S", color: "#72736d", hasWindow: true },
  { id: "ext_s_b5", axis: "H", fixed: 11.5, a: 8.0, b: 12.0, side: "S", color: "#76756f", hasZincPatch: true },
  {id: "int_h_r1_vault", axis: "H", fixed: -5.5, a: -12.0, b: -4.5, side: "INT", color: "#757874", doors: [{ id: "d_vault_gym", pos: -7.0, width: 1.5, style: "metal_grille" }],},
  {id: "int_h_r1_boss", axis: "H", fixed: -5.5, a: -4.5, b: 4.0, side: "INT", color: "#8a7f70", hasGlassPartition: true, doors: [{ id: "d_boss_bunks", pos: -1.1, width: 1.5, style: "hinged_wood" }],},
  {id: "int_h_r1_wiretap", axis: "H", fixed: -5.5, a: 4.0, b: 12.0, side: "INT", color: "#6e7778", hasGlassPartition: true, doors: [{ id: "d_wiretap_kitchen", pos: 9.2, width: 1.5, style: "hinged_wood" }],},
  {id: "int_h_r2_armory", axis: "H", fixed: 0.5, a: -14.5, b: -9.5, side: "INT", color: "#74736c", doors: [{ id: "d_armory_gate", pos: -11.4, width: 1.5, style: "metal_grille" }],},
  {id: "int_h_r2_gym", axis: "H", fixed: 0.5, a: -9.5, b: -4.5, side: "INT", color: "#837b6f", doors: [{ id: "d_gym_lounge", pos: -7.0, width: 1.65, style: "open_arch" }],},
  {id: "int_h_r2_bunks", axis: "H", fixed: 0.5, a: -4.5, b: 2.0, side: "INT", color: "#8f8272", doors: [{ id: "d_bunks_lounge", pos: -3.3, width: 1.5, style: "hinged_wood" }],},
  {id: "int_h_r2_bath", axis: "H", fixed: 0.5, a: 2.0, b: 6.5, side: "INT", color: "#7b8884", doors: [{ id: "d_bath_gen", pos: 4.3, width: 1.45, style: "hinged_wood" }],},
  {id: "int_h_r2_kitchen", axis: "H", fixed: 0.5, a: 6.5, b: 14.5, side: "INT", color: "#93806c", doors: [{ id: "d_kitchen_garage", pos: 9.6, width: 1.6, style: "open_arch" }],},
  {id: "int_h_r3_b0", axis: "H", fixed: 6.5, a: -12.0, b: -8.0, side: "INT", color: "#796a6e", doors: [{ id: "d_gate_b0", pos: -10.6, width: 1.45, style: "metal_grille" }],},
  {id: "int_h_r3_b1", axis: "H", fixed: 6.5, a: -8.0, b: -4.0, side: "INT", color: "#8c8172", doors: [{ id: "d_lounge_b1", pos: -6.0, width: 1.5, style: "open_arch" }],},
  {id: "int_h_r3_b2", axis: "H", fixed: 6.5, a: -4.0, b: 0.0, side: "INT", color: "#8c8172", doors: [{ id: "d_lounge_b2", pos: -2.0, width: 1.5, style: "hinged_wood" }],},
  {id: "int_h_r3_b3", axis: "H", fixed: 6.5, a: 0.0, b: 4.0, side: "INT", color: "#7d796f", doors: [{ id: "d_gen_b3", pos: 2.2, width: 1.5, style: "hinged_wood" }],},
  {id: "int_h_r3_b4", axis: "H", fixed: 6.5, a: 4.0, b: 8.0, side: "INT", color: "#7d796f", doors: [{ id: "d_gen_b4", pos: 5.3, width: 1.45, style: "open_arch" }],},
  {id: "int_h_r3_b5", axis: "H", fixed: 6.5, a: 8.0, b: 12.0, side: "INT", color: "#707475", doors: [{ id: "d_garage_b5", pos: 10.0, width: 1.55, style: "metal_grille" }],},
  {id: "int_v_r1_1", axis: "V", fixed: -4.5, a: -11.5, b: -5.5, side: "INT", color: "#757874", doors: [{ id: "d_vault_boss", pos: -7.1, width: 1.5, style: "vault_heavy" }],},
  {id: "int_v_r1_2", axis: "V", fixed: 4.0, a: -11.5, b: -5.5, side: "INT", color: "#8a7f70", doors: [{ id: "d_boss_wiretap", pos: -6.7, width: 1.5, style: "hinged_wood" }],},
  {id: "int_v_r2_1", axis: "V", fixed: -9.5, a: -5.5, b: 0.5, side: "INT", color: "#74736c", doors: [{ id: "d_armory_gym", pos: -1.1, width: 1.5, style: "metal_grille" }],},
  {id: "int_v_r2_2", axis: "V", fixed: -4.5, a: -5.5, b: 0.5, side: "INT", color: "#837b6f", doors: [{ id: "d_gym_bunks", pos: -0.9, width: 1.5, style: "hinged_wood" }],},
  {id: "int_v_r2_3", axis: "V", fixed: 2.0, a: -5.5, b: 0.5, side: "INT", color: "#8f8272", doors: [{ id: "d_bunks_bath", pos: -0.9, width: 1.45, style: "hinged_wood" }],},
  {id: "int_v_r2_4", axis: "V", fixed: 6.5, a: -5.5, b: 0.5, side: "INT", color: "#7b8884", doors: [{ id: "d_bath_kitchen", pos: -0.9, width: 1.45, style: "hinged_wood" }],},
  {id: "int_v_r3_1", axis: "V", fixed: -9.5, a: 0.5, b: 6.5, side: "INT", color: "#796a6e", doors: [{ id: "d_gate_lounge", pos: 4.8, width: 1.65, style: "open_arch" }],},
  {id: "int_v_r3_2", axis: "V", fixed: 0.5, a: 0.5, b: 6.5, side: "INT", color: "#8c8172", hasGlassPartition: true, doors: [{ id: "d_lounge_gen", pos: 5.4, width: 1.5, style: "hinged_wood" }],},
  {id: "int_v_r3_3", axis: "V", fixed: 6.5, a: 0.5, b: 6.5, side: "INT", color: "#7d796f", doors: [{ id: "d_gen_garage", pos: 5.4, width: 1.55, style: "open_arch" }],},
  ...[-8.0, -4.0, 0.0, 4.0, 8.0].map(
    (vx, idx): FlatWallDef => ({id: `int_v_bay_${idx}`, axis: "V", fixed: vx, a: 6.5, b: 11.5, side: "INT", color: "#73746e", doors: [{ id: `d_bay_${idx}_${idx + 1}`, pos: 8.2, width: 1.5, style: "open_arch" }],})
  ),
];
export interface CollisionAABB {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  kind: "wall" | "prop";
}
export const FLAT_PROP_COLLIDERS: CollisionAABB[] = [
  { x1: -11.55, x2: -9.05, z1: -11.15, z2: -9.85, kind: "prop" }, // Locker & stash crates north
  { x1: -10.85, x2: -8.9, z1: -9.8, z2: -8.4, kind: "prop" }, // Gold pallet 1
  { x1: -8.6, x2: -6.9, z1: -9.8, z2: -8.4, kind: "prop" }, // Cash pallet 2
  { x1: -11.4, x2: -9.15, z1: -7.5, z2: -6.35, kind: "prop" }, // Counting table
  { x1: -2.4, x2: 1.4, z1: -9.35, z2: -7.65, kind: "prop" }, // War table & chairs
  { x1: 1.9, x2: 3.65, z1: -11.15, z2: -9.6, kind: "prop" }, // Boss desk / safe corner
  { x1: 4.65, x2: 9.25, z1: -11.2, z2: -10.05, kind: "prop" }, // Server racks
  { x1: 5.15, x2: 7.45, z1: -8.55, z2: -7.45, kind: "prop" }, // Burner desk 1
  { x1: 10.2, x2: 11.7, z1: -10.5, z2: -7.6, kind: "prop" }, // East monitor rack & crate
  { x1: -14.1, x2: -10.6, z1: -5.2, z2: -4.1, kind: "prop" }, // North storage shelves
  { x1: -14.25, x2: -13.25, z1: -3.2, z2: -0.6, kind: "prop" }, // West gun cage
  { x1: -12.1, x2: -10.4, z1: -2.7, z2: -1.6, kind: "prop" }, // Gunsmith bench
  { x1: -9.2, x2: -7.9, z1: -5.2, z2: -4.2, kind: "prop" }, // Gym lockers (clear of d_vault_gym at x=-7.0)
  { x1: -8.8, x2: -7.5, z1: -3.35, z2: -2.15, kind: "prop" }, // Heavy bag gantry
  { x1: -6.35, x2: -5.0, z1: -3.2, z2: -1.4, kind: "prop" }, // DIY barbell bench
  { x1: -3.85, x2: -2.05, z1: -5.0, z2: -2.4, kind: "prop" }, // Bunk Bed 1
  { x1: -0.45, x2: 1.35, z1: -5.0, z2: -2.4, kind: "prop" }, // Bunk Bed 2
  { x1: -4.3, x2: -3.85, z1: -4.8, z2: -3.4, kind: "prop" }, // Milk-crate nightstand west of Bed 1 (center aisle wide open!)
  { x1: 2.35, x2: 3.95, z1: -5.15, z2: -3.45, kind: "prop" }, // Shower stall
  { x1: 4.65, x2: 6.15, z1: -5.15, z2: -3.45, kind: "prop" }, // WC stall
  { x1: 2.35, x2: 3.45, z1: -2.6, z2: -1.55, kind: "prop" }, // Basin & water jerrycans
  { x1: 6.85, x2: 8.35, z1: -5.2, z2: -4.15, kind: "prop" }, // Drinks cooler & vending
  { x1: 10.15, x2: 14.1, z1: -5.2, z2: -4.1, kind: "prop" }, // Coal stove & kitchen counter
  { x1: 13.15, x2: 14.25, z1: -4.0, z2: -2.1, kind: "prop" }, // Stickered fridge
  { x1: 10.55, x2: 12.9, z1: -2.45, z2: -0.95, kind: "prop" }, // Dining table
  { x1: -13.6, x2: -10.8, z1: 2.4, z2: 3.65, kind: "prop" }, // Guard lookout desk
  { x1: -14.2, x2: -12.6, z1: 0.9, z2: 1.85, kind: "prop" }, // Guard locker & crates
  { x1: -7.75, x2: -4.15, z1: 1.95, z2: 4.75, kind: "prop" }, // Central ops tables & divider
  { x1: -2.35, x2: -0.35, z1: 0.95, z2: 1.85, kind: "prop" }, // Cinderblock TV & speakers (clear of d_bunks_lounge at x=-3.3)
  { x1: -2.65, x2: -0.55, z1: 3.7, z2: 5.1, kind: "prop" }, // Torn L-sofa & crate coffee table (clear of south & east doors)
  { x1: 1.0, x2: 3.3, z1: 1.95, z2: 3.65, kind: "prop" }, // Yellow diesel genset & jerrycans
  { x1: 4.15, x2: 6.1, z1: 3.25, z2: 4.45, kind: "prop" }, // Sobolo bar counter
  { x1: 9.1, x2: 13.1, z1: 2.55, z2: 4.7, kind: "prop" }, // Street getaway coupe
  { x1: 7.0, x2: 8.65, z1: 0.9, z2: 2.1, kind: "prop" }, // Tool chest & spare tires
  { x1: 12.6, x2: 14.1, z1: 0.95, z2: 2.1, kind: "prop" }, // Oil drums & bumper
  ...FLAT_FACILITY_BAYS.map((bay): CollisionAABB => ({x1: bay.x1 + 0.95, x2: bay.x2 - 0.95, z1: bay.z1 + 2.8, z2: bay.z2 - 0.45, kind: "prop",})),
];
export const FLAT_WALL_COLLIDERS: CollisionAABB[] = buildWallColliders(FLAT_WALLS, WALL_T);
export const ALL_COLLIDERS: CollisionAABB[] = [...FLAT_WALL_COLLIDERS, ...FLAT_PROP_COLLIDERS];
export const FLAT_STATION_ANCHORS: Record<string, { x: number; z: number; rotY: number; label: string }> = {
  armored_gatehouse: { x: -12.1, z: 4.45, rotY: Math.PI, label: "Gate Check" },
  crew_lounge: { x: -3.2, z: 3.25, rotY: 1.1, label: "Block Hangout" },
  getaway_garage: { x: 8.15, z: 3.65, rotY: 1.5, label: "Chop Shop" },
  generator_sobolo: { x: 3.65, z: 4.8, rotY: -0.4, label: "Genset & Sobolo" },
  tactical_armory: { x: -12.1, z: -0.7, rotY: -0.8, label: "Strap Room" },
  jollof_kitchen: { x: 8.5, z: -2.8, rotY: 0.2, label: "Jollof Spot" },
  boxing_gym: { x: -7.1, z: -1.45, rotY: -2.5, label: "Scrap Gym" },
  shower_bay: { x: 3.6, z: -2.85, rotY: -2.6, label: "Bathhouse" },
  wc_bay: { x: 5.3, z: -2.85, rotY: 3.1, label: "Bathhouse" },
  bed_1: { x: -2.95, z: -1.75, rotY: Math.PI, label: "Crash Bunks" },
  bed_2: { x: 0.45, z: -1.75, rotY: Math.PI, label: "Crash Bunks" },
  front_ops: { x: -0.4, z: -6.85, rotY: Math.PI, label: "Boss Den" },
  syndicate_vault: { x: -7.0, z: -7.25, rotY: -2.2, label: "Stash Vault" },
  wiretap_lab: { x: 8.7, z: -7.45, rotY: -2.8, label: "Burner Lab" },
};
export const BED_SLEEP_POS: Record<string, { x: number; z: number; rotY: number }> = {bed_1: { x: -2.95, z: -2.88, rotY: 0 }, bed_2: { x: 0.45, z: -2.88, rotY: 0 },};
export const FLAT_ROOM_WALK_SPOTS: Record<RoomId, { x: number; z: number }[]> = {
  syndicate_vault: [{ x: -7.0, z: -7.1 }, { x: -5.6, z: -8.6 }, { x: -8.2, z: -6.6 },],
  front_ops: [{ x: -0.4, z: -6.7 }, { x: -3.4, z: -8.5 }, { x: 2.5, z: -7.6 },],
  wiretap_lab: [{ x: 8.6, z: -7.4 }, { x: 5.6, z: -6.6 }, { x: 9.2, z: -8.9 },],
  tactical_armory: [{ x: -12.0, z: -0.8 }, { x: -10.6, z: -3.3 },],
  boxing_gym: [{ x: -7.0, z: -1.2 }, { x: -5.6, z: -4.2 },],
  bunk_quarters: [{ x: -1.3, z: -1.2 }, { x: -3.2, z: -1.5 }, { x: 0.6, z: -1.5 },],
  bathroom_bay: [{ x: 4.3, z: -2.6 }, { x: 4.3, z: -0.8 },],
  jollof_kitchen: [{ x: 8.5, z: -2.6 }, { x: 8.8, z: -0.8 }, { x: 12.8, z: -1.2 },],
  armored_gatehouse: [{ x: -11.5, z: 4.7 }, { x: -11.0, z: 1.5 },],
  crew_lounge: [{ x: -3.3, z: 3.3 }, { x: -6.2, z: 5.5 }, { x: -8.5, z: 3.2 }, { x: -1.5, z: 3.1 },],
  generator_sobolo: [{ x: 3.7, z: 4.8 }, { x: 4.4, z: 2.0 }, { x: 1.9, z: 5.1 },],
  getaway_garage: [{ x: 8.0, z: 3.6 }, { x: 10.6, z: 1.5 }, { x: 10.0, z: 5.5 },],
};
const GRID_MIN_X = -14.5;
const GRID_MIN_Z = -11.5;
const GRID_CELL = 0.5;
const GRID_COLS = 58;
const GRID_ROWS = 46;
const AGENT_RADIUS = 0.27;
function pointInsideFootprint(x: number, z: number): boolean {
  if (z >= -11.5 && z <= -5.5) return x >= -12.0 && x <= 12.0;
  if (z > -5.5 && z <= 6.5) return x >= -14.5 && x <= 14.5;
  if (z > 6.5 && z <= 11.5) return x >= -12.0 && x <= 12.0;
  return false;
}
function pointHitsCollider(x: number, z: number, pad: number): boolean {
  if (!pointInsideFootprint(x, z)) return true;
  for (let i = 0; i < ALL_COLLIDERS.length; i++) {const c = ALL_COLLIDERS[i]; if (x >= c.x1 - pad && x <= c.x2 + pad && z >= c.z1 - pad && z <= c.z2 + pad) {return true;}}
  return false;
}
const WALKABLE_GRID = new Uint8Array(GRID_COLS * GRID_ROWS);
for (let r = 0; r < GRID_ROWS; r++) {
  const cz = GRID_MIN_Z + (r + 0.5) * GRID_CELL;
  for (let c = 0; c < GRID_COLS; c++) {const cx = GRID_MIN_X + (c + 0.5) * GRID_CELL; WALKABLE_GRID[r * GRID_COLS + c] = pointHitsCollider(cx, cz, 0.22) ? 0 : 1;}
}
const HQ_NAV_GRID = { minX: GRID_MIN_X, minZ: GRID_MIN_Z, cell: GRID_CELL, cols: GRID_COLS, rows: GRID_ROWS, walkable: WALKABLE_GRID };
export function hasClearWalkLine(x1: number, z1: number, x2: number, z2: number): boolean {return hasClearGridLine(x1, z1, x2, z2, pointHitsCollider, 0.25);}
export function findFlatHQPath(sx: number, sz: number, gx: number, gz: number): { x: number; z: number }[] {
  return findGridPath(HQ_NAV_GRID, sx, sz, gx, gz, { pointHits: pointHitsCollider, linePad: 0.25, maxNodes: 1800, nearestRadius: 8 });
}
export function resolveFlatCollision(x: number, z: number, radius = AGENT_RADIUS): { x: number; z: number } {
  return resolveCircleAABBCollision(x, z, ALL_COLLIDERS, radius, (px, pz, r) => {
    const maxX = pz < -5.5 || pz > 6.5 ? 12.0 - r : 14.5 - r;
    return {x: Math.max(-maxX, Math.min(maxX, px)), z: Math.max(-11.5 + r, Math.min(11.5 - r, pz)),};
  });
}
export function getFlatAreaLabel(x: number, z: number): string {
  for (const r of FLAT_ROOMS) {if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) {return r.shortLabel;}}
  for (const b of FLAT_FACILITY_BAYS) {if (x >= b.x1 && x <= b.x2 && z >= b.z1 && z <= b.z2) {return `BAY ${b.slotIdx + 1}`;}}
  return "COMPOUND";
}
export function getAllDoorDefinitions(): {id: string; axis: "H" | "V"; x: number; z: number; width: number; style: DoorStyle;}[] {
  const list: {id: string; axis: "H" | "V"; x: number; z: number; width: number; style: DoorStyle;}[] = [];
  for (const w of FLAT_WALLS) {for (const d of w.doors || []) {list.push({id: d.id, axis: w.axis, x: w.axis === "H" ? d.pos : w.fixed, z: w.axis === "H" ? w.fixed : d.pos, width: d.width, style: d.style,});}}
  return list;
}
