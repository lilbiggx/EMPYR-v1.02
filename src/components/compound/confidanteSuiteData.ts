import { getGirlfriendPersona, type NpcPersona } from "../../lib/npcPersonas";
import { CONFIDANTE_MAP_SITE_BY_ID } from "../three/ObuasiMapData";
import { voxelLook } from "../three/VoxelPerson";
import {WALL_T, type CollisionAABB, type FlatRoomRect, type FlatWallDef,} from "./flatHQNav";
import { buildWallColliders, findGridPath, resolveCircleAABBCollision } from "./gridNav";
type NpcLook = NpcPersona["look"];
export interface ConfidanteAvatarProfile {
  id: string;
  name: string;
  title: string;
  venueName: string;
  districtLabel: string;
  accentColor: string;
  gender: "female" | "male";
  look: NpcLook;
  vLook: Record<string, any>;
}
export interface ConfidanteSuiteLayout {
  variantKey: "single_lounge" | "single_studio" | "double_suite" | "double_cafe_suite";
  roomCount: 1 | 2;
  layoutLabel: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  rooms: FlatRoomRect[];
  walls: FlatWallDef[];
  pilasters: [number, number][];
  walkSpots: Record<string, { x: number; z: number }[]>;
  colliders: CollisionAABB[];
  grid: {minX: number; minZ: number; cell: number; cols: number; rows: number; walkable: Uint8Array;};
}
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {h ^= s.charCodeAt(i); h = Math.imul(h, 16777619);}
  return h >>> 0;
}
const buildCollidersForWalls = (walls: FlatWallDef[]) => buildWallColliders(walls, WALL_T);
function buildWalkGrid(
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  colliders: CollisionAABB[]
) {
  const cell = 0.5;
  const cols = Math.max(4, Math.ceil((bounds.maxX - bounds.minX) / cell));
  const rows = Math.max(4, Math.ceil((bounds.maxZ - bounds.minZ) / cell));
  const walkable = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const cz = bounds.minZ + (r + 0.5) * cell;
    for (let c = 0; c < cols; c++) {
      const cx = bounds.minX + (c + 0.5) * cell;
      let hit = cx < bounds.minX + 0.22 || cx > bounds.maxX - 0.22 || cz < bounds.minZ + 0.22 || cz > bounds.maxZ - 0.22;
      if (!hit) {for (let i = 0; i < colliders.length; i++) {const b = colliders[i]; if (cx >= b.x1 - 0.22 && cx <= b.x2 + 0.22 && cz >= b.z1 - 0.22 && cz <= b.z2 + 0.22) {hit = true; break;}}}
      walkable[r * cols + c] = hit ? 0 : 1;
    }
  }
  return { minX: bounds.minX, minZ: bounds.minZ, cell, cols, rows, walkable };
}
function createSuiteLayout(
  variantKey: ConfidanteSuiteLayout["variantKey"],
  accentColor: string
): ConfidanteSuiteLayout {
  if (variantKey === "single_lounge") {
    const bounds = { minX: -5.0, maxX: 5.0, minZ: -3.0, maxZ: 3.0 };
    const rooms: FlatRoomRect[] = [{id: "crew_lounge", shortLabel: "PRIVATE LOUNGE", x1: -5.0, x2: 5.0, z1: -3.0, z2: 3.0, floor: "linoleum_worn", wallColor: "#8f7a82", accentColor,},];
    const walls: FlatWallDef[] = [
      { id: "cf_sl_n", axis: "H", fixed: -3.0, a: -5.0, b: 5.0, side: "N", color: "#8c747e", hasWindow: true },
      { id: "cf_sl_s", axis: "H", fixed: 3.0, a: -5.0, b: 5.0, side: "S", color: "#856e78", hasWindow: true },
      { id: "cf_sl_w", axis: "V", fixed: -5.0, a: -3.0, b: 3.0, side: "W", color: "#826b75", hasWindow: true },
      { id: "cf_sl_e", axis: "V", fixed: 5.0, a: -3.0, b: 3.0, side: "E", color: "#826b75", hasWindow: true },
    ];
    const props: CollisionAABB[] = [{ x1: -3.25, x2: 0.35, z1: -1.55, z2: 1.25, kind: "prop" }, { x1: 2.15, x2: 4.15, z1: -2.55, z2: -1.65, kind: "prop" }, { x1: 1.85, x2: 3.95, z1: 0.2, z2: 1.6, kind: "prop" },];
    const colliders = [...buildCollidersForWalls(walls), ...props];
    return {
      variantKey,
      roomCount: 1,
      layoutLabel: "Single Room · Private Lounge",
      bounds,
      rooms,
      walls,
      pilasters: [[-5.0, -3.0], [5.0, -3.0], [-5.0, 3.0], [5.0, 3.0],],
      walkSpots: {crew_lounge: [{ x: 1.2, z: -0.2 }, { x: -1.7, z: 2.0 }, { x: -4.0, z: -0.3 }, { x: 3.0, z: -0.4 }, { x: 1.0, z: 2.1 },],},
      colliders,
      grid: buildWalkGrid(bounds, colliders),
    };
  }
  if (variantKey === "single_studio") {
    const bounds = { minX: -4.25, maxX: 4.25, minZ: -3.0, maxZ: 3.0 };
    const rooms: FlatRoomRect[] = [{id: "front_ops", shortLabel: "VIP STUDIO", x1: -4.25, x2: 4.25, z1: -3.0, z2: 3.0, floor: "wood_planks", wallColor: "#8f7a7c", accentColor,},];
    const walls: FlatWallDef[] = [
      { id: "cf_ss_n", axis: "H", fixed: -3.0, a: -4.25, b: 4.25, side: "N", color: "#8c7578", hasWindow: true },
      { id: "cf_ss_s", axis: "H", fixed: 3.0, a: -4.25, b: 4.25, side: "S", color: "#857072", hasWindow: true },
      { id: "cf_ss_w", axis: "V", fixed: -4.25, a: -3.0, b: 3.0, side: "W", color: "#806c70", hasWindow: true },
      { id: "cf_ss_e", axis: "V", fixed: 4.25, a: -3.0, b: 3.0, side: "E", color: "#806c70", hasWindow: true },
    ];
    const props: CollisionAABB[] = [{ x1: -2.15, x2: 1.65, z1: -0.85, z2: 0.85, kind: "prop" }, { x1: 2.15, x2: 3.9, z1: -2.65, z2: -1.1, kind: "prop" },];
    const colliders = [...buildCollidersForWalls(walls), ...props];
    return {
      variantKey,
      roomCount: 1,
      layoutLabel: "Single Room · VIP Studio",
      bounds,
      rooms,
      walls,
      pilasters: [[-4.25, -3.0], [4.25, -3.0], [-4.25, 3.0], [4.25, 3.0],],
      walkSpots: {front_ops: [{ x: -0.15, z: 1.85 }, { x: -3.15, z: 0.0 }, { x: 2.75, z: 0.9 }, { x: -0.3, z: -1.9 }, { x: 2.6, z: 2.0 },],},
      colliders,
      grid: buildWalkGrid(bounds, colliders),
    };
  }
  if (variantKey === "double_cafe_suite") {
    const bounds = { minX: -8.0, maxX: 8.5, minZ: -3.0, maxZ: 3.0 };
    const rooms: FlatRoomRect[] = [
      {id: "front_ops", shortLabel: "VIP SALON", x1: -8.0, x2: 0.5, z1: -3.0, z2: 3.0, floor: "wood_planks", wallColor: "#8f7a7c", accentColor,},
      {id: "jollof_kitchen", shortLabel: "CAFÉ & BAR", x1: 0.5, x2: 8.5, z1: -3.0, z2: 3.0, floor: "linoleum_worn", wallColor: "#937c72", accentColor,},
    ];
    const walls: FlatWallDef[] = [
      { id: "cf_dc_n1", axis: "H", fixed: -3.0, a: -8.0, b: 0.5, side: "N", color: "#8c7578", hasWindow: true },
      { id: "cf_dc_n2", axis: "H", fixed: -3.0, a: 0.5, b: 8.5, side: "N", color: "#917a70", hasWindow: true },
      { id: "cf_dc_s1", axis: "H", fixed: 3.0, a: -8.0, b: 0.5, side: "S", color: "#857072", hasWindow: true },
      { id: "cf_dc_s2", axis: "H", fixed: 3.0, a: 0.5, b: 8.5, side: "S", color: "#8a756b", hasWindow: true },
      { id: "cf_dc_w", axis: "V", fixed: -8.0, a: -3.0, b: 3.0, side: "W", color: "#806c70", hasWindow: true },
      { id: "cf_dc_e", axis: "V", fixed: 8.5, a: -3.0, b: 3.0, side: "E", color: "#877268", hasWindow: true },
      {id: "cf_dc_int", axis: "V", fixed: 0.5, a: -3.0, b: 3.0, side: "INT", color: "#8f7a7c", hasGlassPartition: true, doors: [{ id: "d_cf_salon_cafe", pos: 1.5, width: 1.55, style: "hinged_wood" }],},
    ];
    const props: CollisionAABB[] = [
      { x1: -5.9, x2: -2.1, z1: -0.85, z2: 0.85, kind: "prop" },
      { x1: -1.6, x2: 0.15, z1: -2.65, z2: -1.1, kind: "prop" },
      { x1: 0.85, x2: 2.35, z1: -2.7, z2: -1.65, kind: "prop" },
      { x1: 4.15, x2: 8.1, z1: -2.7, z2: -1.6, kind: "prop" },
      { x1: 7.15, x2: 8.25, z1: -1.5, z2: 0.4, kind: "prop" },
      { x1: 4.55, x2: 6.9, z1: 0.05, z2: 1.55, kind: "prop" },
    ];
    const colliders = [...buildCollidersForWalls(walls), ...props];
    return {
      variantKey,
      roomCount: 2,
      layoutLabel: "Double Room · Salon & Café",
      bounds,
      rooms,
      walls,
      pilasters: [[-8.0, -3.0], [0.5, -3.0], [8.5, -3.0], [-8.0, 3.0], [0.5, 3.0], [8.5, 3.0],],
      walkSpots: {front_ops: [{ x: -3.9, z: 1.8 }, { x: -6.9, z: 0.0 }, { x: -1.0, z: 0.9 },], jollof_kitchen: [{ x: 2.5, z: -0.1 }, { x: 2.8, z: 1.7 }, { x: 6.8, z: 2.0 },],},
      colliders,
      grid: buildWalkGrid(bounds, colliders),
    };
  }
  const bounds = { minX: -7.5, maxX: 7.5, minZ: -3.0, maxZ: 3.0 };
  const rooms: FlatRoomRect[] = [
    {id: "front_ops", shortLabel: "PARLOR LOUNGE", x1: -7.5, x2: 1.0, z1: -3.0, z2: 3.0, floor: "wood_planks", wallColor: "#8f7a7c", accentColor,},
    {id: "bunk_quarters", shortLabel: "PRIVATE SUITE", x1: 1.0, x2: 7.5, z1: -3.0, z2: 3.0, floor: "wood_planks", wallColor: "#927c84", accentColor,},
  ];
  const walls: FlatWallDef[] = [
    { id: "cf_ds_n1", axis: "H", fixed: -3.0, a: -7.5, b: 1.0, side: "N", color: "#8c7578", hasWindow: true },
    { id: "cf_ds_n2", axis: "H", fixed: -3.0, a: 1.0, b: 7.5, side: "N", color: "#907880", hasWindow: true },
    { id: "cf_ds_s1", axis: "H", fixed: 3.0, a: -7.5, b: 1.0, side: "S", color: "#857072", hasWindow: true },
    { id: "cf_ds_s2", axis: "H", fixed: 3.0, a: 1.0, b: 7.5, side: "S", color: "#88737b", hasWindow: true },
    { id: "cf_ds_w", axis: "V", fixed: -7.5, a: -3.0, b: 3.0, side: "W", color: "#806c70", hasWindow: true },
    { id: "cf_ds_e", axis: "V", fixed: 7.5, a: -3.0, b: 3.0, side: "E", color: "#856f77", hasWindow: true },
    {id: "cf_ds_int", axis: "V", fixed: 1.0, a: -3.0, b: 3.0, side: "INT", color: "#8f7a7c", doors: [{ id: "d_cf_parlor_suite", pos: 1.5, width: 1.55, style: "hinged_wood" }],},
  ];
  const props: CollisionAABB[] = [
    { x1: -5.4, x2: -1.6, z1: -0.85, z2: 0.85, kind: "prop" },
    { x1: -1.1, x2: 0.65, z1: -2.65, z2: -1.1, kind: "prop" },
    { x1: 1.65, x2: 3.45, z1: -2.5, z2: 0.1, kind: "prop" },
    { x1: 5.05, x2: 6.85, z1: -2.5, z2: 0.1, kind: "prop" },
    { x1: 1.2, x2: 1.65, z1: -2.3, z2: -0.9, kind: "prop" },
  ];
  const colliders = [...buildCollidersForWalls(walls), ...props];
  return {
    variantKey,
    roomCount: 2,
    layoutLabel: "Double Room · Parlor & Suite",
    bounds,
    rooms,
    walls,
    pilasters: [[-7.5, -3.0], [1.0, -3.0], [7.5, -3.0], [-7.5, 3.0], [1.0, 3.0], [7.5, 3.0],],
    walkSpots: {front_ops: [{ x: -3.4, z: 1.8 }, { x: -6.4, z: 0.0 }, { x: -0.5, z: 0.9 },], bunk_quarters: [{ x: 4.2, z: 1.4 }, { x: 2.3, z: 1.5 }, { x: 6.1, z: 1.5 },],},
    colliders,
    grid: buildWalkGrid(bounds, colliders),
  };
}
const _suiteLayoutCache = new Map<string, ConfidanteSuiteLayout>();
export function getConfidanteSuiteLayout(girlfriendId: string): ConfidanteSuiteLayout {
  const key = girlfriendId || "akosua";
  const cached = _suiteLayoutCache.get(key);
  if (cached) return cached;
  const site = CONFIDANTE_MAP_SITE_BY_ID[key];
  const accentColor = site?.accentHex || "#f472b6";
  const h = hashStr(`dating_pad_v2_${key}`);
  const variants: ConfidanteSuiteLayout["variantKey"][] = ["single_lounge", "double_suite", "single_studio", "double_cafe_suite",];
  const picked = variants[h % variants.length];
  const layout = createSuiteLayout(picked, accentColor);
  _suiteLayoutCache.set(key, layout);
  return layout;
}
const _avatarCache = new Map<string, ConfidanteAvatarProfile>();
export function getConfidanteAvatarProfile(
  girlfriendId: string,
  fallbackName?: string,
  fallbackTitle?: string
): ConfidanteAvatarProfile {
  const key = girlfriendId || "akosua";
  const cached = _avatarCache.get(key);
  if (cached) return cached;
  const persona = getGirlfriendPersona(key);
  const site = CONFIDANTE_MAP_SITE_BY_ID[key];
  const look: NpcLook = persona?.look
    ? { ...persona.look, stance: "hips" }
    : {
        gender: "female",
        skin: "#8d5531",
        hair: "ponytail",
        hair_color: "#18181b",
        build: "curvy",
        face: "oval",
        nose: "button",
        brows: "thin",
        beard: "none",
        glasses: "none",
        marks: "none",
        accessory: "silver_chain",
        outerwear: "velvet_blazer",
        stance: "hips",
        outfit: {top: "#be185d", under: "#fdf2f8", bottom: "#1f2937", shoes: "#18181b", top_style: "jacket", bottom_style: "pants", shoe_style: "boots", pattern: "plain",},
      };
  const profile: ConfidanteAvatarProfile = {
    id: key,
    name: persona?.name || site?.ladyName || fallbackName || "Confidante",
    title: persona?.title || site?.ladyTitle || fallbackTitle || "VIP Confidante",
    venueName: site?.venueName || persona?.office || "Private Lounge",
    districtLabel: site?.districtLabel || "Accra VIP District",
    accentColor: site?.accentHex || "#f472b6",
    gender: persona?.gender || "female",
    look,
    vLook: voxelLook(look),
  };
  _avatarCache.set(key, profile);
  return profile;
}
function pointHitsSuite(layout: ConfidanteSuiteLayout, x: number, z: number, pad: number): boolean {
  const { bounds, colliders } = layout;
  if (x < bounds.minX + pad || x > bounds.maxX - pad || z < bounds.minZ + pad || z > bounds.maxZ - pad) {return true;}
  for (let i = 0; i < colliders.length; i++) {const c = colliders[i]; if (x >= c.x1 - pad && x <= c.x2 + pad && z >= c.z1 - pad && z <= c.z2 + pad) {return true;}}
  return false;
}
export function findConfidanteSuitePath(layout: ConfidanteSuiteLayout, sx: number, sz: number, gx: number, gz: number): { x: number; z: number }[] {
  return findGridPath(layout.grid, sx, sz, gx, gz, {pointHits: (x, z, pad) => pointHitsSuite(layout, x, z, pad), linePad: 0.23, maxNodes: 700, nearestRadius: 6,});
}
export function resolveConfidanteSuiteCollision(layout: ConfidanteSuiteLayout, x: number, z: number, radius = 0.27): { x: number; z: number } {
  const { bounds, colliders } = layout;
  return resolveCircleAABBCollision(x, z, colliders, radius, (px, pz, r) => ({x: Math.max(bounds.minX + r, Math.min(bounds.maxX - r, px)), z: Math.max(bounds.minZ + r, Math.min(bounds.maxZ - r, pz)),}));
}
export function getConfidanteAreaLabel(layout: ConfidanteSuiteLayout, x: number, z: number): string {
  for (const r of layout.rooms) {if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) {return r.shortLabel;}}
  return layout.rooms[0]?.shortLabel || "SUITE";
}
