import type { NpcPersona } from "../../lib/npcPersonas";
import { voxelLook } from "../three/VoxelPerson";
import {WALL_T, type CollisionAABB, type FlatFloorKind, type FlatRoomRect, type FlatWallDef,} from "./flatHQNav";
import { buildWallColliders, findGridPath, resolveCircleAABBCollision } from "./gridNav";
type NpcLook = NpcPersona["look"];
export type PoliceOfficeId =
  | "charge_desk" | "commissioner_office" | "cid_detectives" | "interrogation" | "precinct_hall" | "armory_evidence";
export type PoliceCellId =
  | "cell_1" | "cell_2" | "cell_3" | "cell_4" | "cell_5" | "cell_6" | "cell_7" | "cell_8" | "cell_9";
export type PoliceSpaceId =
  | PoliceOfficeId | PoliceCellId | "corridor_west" | "corridor_center" | "corridor_east";
export const PLAYER_HOLDING_CELL_ID: PoliceCellId = "cell_3";
export const POLICE_BOUNDS = {minX: -13.5, maxX: 13.5, minZ: -10.0, maxZ: 10.5,};
export interface PoliceRoomDef {
  id: PoliceSpaceId;
  shortLabel: string;
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  floor: FlatFloorKind;
  wallColor: string;
  accentColor: string;
  graffitiTag?: string;
  kind: "office" | "corridor" | "cell";
  cellNumber?: number;
}
export const POLICE_OFFICES: PoliceRoomDef[] = [
  {id: "charge_desk", shortLabel: "CHARGE DESK", x1: -13.5, x2: -4.5, z1: -10.0, z2: -4.0, floor: "linoleum_worn", wallColor: "#5a636d", accentColor: "#38bdf8", graffitiTag: "BOOKING", kind: "office",},
  {id: "commissioner_office", shortLabel: "IGP COMMAND", x1: -4.5, x2: 4.5, z1: -10.0, z2: -4.0, floor: "wood_planks", wallColor: "#635c52", accentColor: "#f59e0b", graffitiTag: "IGP HQ", kind: "office",},
  {id: "cid_detectives", shortLabel: "CID INTEL", x1: 4.5, x2: 13.5, z1: -10.0, z2: -4.0, floor: "concrete_stained", wallColor: "#535d66", accentColor: "#60a5fa", graffitiTag: "CID FILES", kind: "office",},
  {id: "interrogation", shortLabel: "INTERROGATION", x1: -13.5, x2: -4.5, z1: -4.0, z2: 2.0, floor: "concrete_raw", wallColor: "#4f5256", accentColor: "#f87171", graffitiTag: "ROOM B", kind: "office",},
  {id: "precinct_hall", shortLabel: "PRECINCT HALL", x1: -4.5, x2: 4.5, z1: -4.0, z2: 2.0, floor: "linoleum_worn", wallColor: "#5c6168", accentColor: "#38bdf8", graffitiTag: "DUTY ROSTER", kind: "office",},
  {id: "armory_evidence", shortLabel: "EVIDENCE VAULT", x1: 4.5, x2: 13.5, z1: -4.0, z2: 2.0, floor: "concrete_stained", wallColor: "#525754", accentColor: "#eab308", graffitiTag: "SEIZED", kind: "office",},
];
export const POLICE_CORRIDORS: PoliceRoomDef[] = [
  {id: "corridor_west", shortLabel: "CELL BLOCK W", x1: -13.5, x2: -4.5, z1: 2.0, z2: 4.5, floor: "concrete_raw", wallColor: "#484d52", accentColor: "#94a3b8", kind: "corridor",},
  {id: "corridor_center", shortLabel: "CELL WALKWAY", x1: -4.5, x2: 4.5, z1: 2.0, z2: 4.5, floor: "concrete_raw", wallColor: "#484d52", accentColor: "#94a3b8", kind: "corridor",},
  {id: "corridor_east", shortLabel: "CELL BLOCK E", x1: 4.5, x2: 13.5, z1: 2.0, z2: 4.5, floor: "concrete_raw", wallColor: "#484d52", accentColor: "#94a3b8", kind: "corridor",},
];
export const POLICE_CELL_IDS: PoliceCellId[] = ["cell_1", "cell_2", "cell_3", "cell_4", "cell_5", "cell_6", "cell_7", "cell_8", "cell_9",];
export const POLICE_CELLS: PoliceRoomDef[] = POLICE_CELL_IDS.map((cellId, idx) => {
  const x1 = -13.5 + idx * 3.0;
  const x2 = x1 + 3.0;
  return {
    id: cellId,
    shortLabel: `CELL ${idx + 1}`,
    x1,
    x2,
    z1: 4.5,
    z2: 10.5,
    floor: idx % 2 === 0 ? "concrete_stained" : "concrete_raw",
    wallColor: "#46494c",
    accentColor: cellId === PLAYER_HOLDING_CELL_ID ? "#ef4444" : "#64748b",
    graffitiTag: `C-${idx + 1}`,
    kind: "cell",
    cellNumber: idx + 1,
  };
});
export const POLICE_ALL_ROOMS: PoliceRoomDef[] = [...POLICE_OFFICES, ...POLICE_CORRIDORS, ...POLICE_CELLS,];
export const POLICE_ROOM_BY_ID: Record<string, PoliceRoomDef> = Object.fromEntries(POLICE_ALL_ROOMS.map((r) => [r.id, r]));
export const POLICE_PILASTERS: [number, number][] = [
  [-13.5, -10.0],
  [-4.5, -10.0],
  [4.5, -10.0],
  [13.5, -10.0],
  [-13.5, -4.0],
  [13.5, -4.0],
  [-13.5, 2.0],
  [13.5, 2.0],
  [-13.5, 4.5],
  [13.5, 4.5],
  [-13.5, 10.5],
  [-4.5, 10.5],
  [4.5, 10.5],
  [13.5, 10.5],
];
export const POLICE_WALLS: FlatWallDef[] = [
  { id: "pol_ext_n1", axis: "H", fixed: -10.0, a: -13.5, b: -4.5, side: "N", color: "#4e555e", hasWindow: true, hasBarbedWire: true },
  { id: "pol_ext_n2", axis: "H", fixed: -10.0, a: -4.5, b: 4.5, side: "N", color: "#58544c", hasWindow: true, hasBarbedWire: true },
  { id: "pol_ext_n3", axis: "H", fixed: -10.0, a: 4.5, b: 13.5, side: "N", color: "#4b535b", hasWindow: true, hasBarbedWire: true },
  { id: "pol_ext_w1", axis: "V", fixed: -13.5, a: -10.0, b: -4.0, side: "W", color: "#4e555e", hasWindow: true, hasBarbedWire: true },
  { id: "pol_ext_w2", axis: "V", fixed: -13.5, a: -4.0, b: 2.0, side: "W", color: "#4a4d52", hasBarbedWire: true, hasZincPatch: true },
  { id: "pol_ext_w3", axis: "V", fixed: -13.5, a: 2.0, b: 10.5, side: "W", color: "#43474b", hasBarbedWire: true },
  { id: "pol_ext_e1", axis: "V", fixed: 13.5, a: -10.0, b: -4.0, side: "E", color: "#4b535b", hasWindow: true, hasBarbedWire: true },
  { id: "pol_ext_e2", axis: "V", fixed: 13.5, a: -4.0, b: 2.0, side: "E", color: "#4b504e", hasBarbedWire: true, hasZincPatch: true },
  { id: "pol_ext_e3", axis: "V", fixed: 13.5, a: 2.0, b: 10.5, side: "E", color: "#43474b", hasBarbedWire: true },
  { id: "pol_ext_s1", axis: "H", fixed: 10.5, a: -13.5, b: -4.5, side: "S", color: "#43474b", hasBarbedWire: true },
  { id: "pol_ext_s2", axis: "H", fixed: 10.5, a: -4.5, b: 4.5, side: "S", color: "#43474b", hasBarbedWire: true },
  { id: "pol_ext_s3", axis: "H", fixed: 10.5, a: 4.5, b: 13.5, side: "S", color: "#43474b", hasBarbedWire: true },
  {id: "pol_v_charge_igp", axis: "V", fixed: -4.5, a: -10.0, b: -4.0, side: "INT", color: "#575f68", doors: [{ id: "d_pol_charge_igp", pos: -6.1, width: 1.45, style: "hinged_wood" }],},
  {id: "pol_v_igp_cid", axis: "V", fixed: 4.5, a: -10.0, b: -4.0, side: "INT", color: "#575f68", doors: [{ id: "d_pol_igp_cid", pos: -6.1, width: 1.45, style: "hinged_wood" }],},
  {id: "pol_h_charge_interr", axis: "H", fixed: -4.0, a: -13.5, b: -4.5, side: "INT", color: "#53585e", hasGlassPartition: true, doors: [{ id: "d_pol_charge_interr", pos: -9.0, width: 1.5, style: "hinged_wood" }],},
  {id: "pol_h_igp_hall", axis: "H", fixed: -4.0, a: -4.5, b: 4.5, side: "INT", color: "#5b554c", hasGlassPartition: true, doors: [{ id: "d_pol_igp_hall", pos: 0.0, width: 1.55, style: "hinged_wood" }],},
  {id: "pol_h_cid_armory", axis: "H", fixed: -4.0, a: 4.5, b: 13.5, side: "INT", color: "#52585c", doors: [{ id: "d_pol_cid_armory", pos: 9.0, width: 1.5, style: "metal_grille" }],},
  {id: "pol_v_interr_hall", axis: "V", fixed: -4.5, a: -4.0, b: 2.0, side: "INT", color: "#4f5459", hasGlassPartition: true, doors: [{ id: "d_pol_interr_hall", pos: 0.4, width: 1.5, style: "hinged_wood" }],},
  {id: "pol_v_hall_armory", axis: "V", fixed: 4.5, a: -4.0, b: 2.0, side: "INT", color: "#515754", doors: [{ id: "d_pol_hall_armory", pos: 0.4, width: 1.5, style: "vault_heavy" }],},
  {id: "pol_h_interr_corr", axis: "H", fixed: 2.0, a: -13.5, b: -4.5, side: "INT", color: "#4c5156", doors: [{ id: "d_pol_interr_corr", pos: -9.0, width: 1.55, style: "metal_grille" }],},
  {id: "pol_h_hall_corr", axis: "H", fixed: 2.0, a: -4.5, b: 4.5, side: "INT", color: "#4c5156", doors: [{ id: "d_pol_hall_corr", pos: 0.0, width: 1.85, style: "metal_grille" }],},
  {id: "pol_h_armory_corr", axis: "H", fixed: 2.0, a: 4.5, b: 13.5, side: "INT", color: "#4c5156", doors: [{ id: "d_pol_armory_corr", pos: 9.0, width: 1.5, style: "metal_grille" }],},
  ...POLICE_CELLS.map((cell) => ({
    id: `pol_cell_front_${cell.id}`,
    axis: "H" as const,
    fixed: 4.5,
    a: cell.x1,
    b: cell.x2,
    side: "INT" as const,
    color: "#3d4247",
    doors: [{id: `d_cell_${cell.id}`, pos: (cell.x1 + cell.x2) * 0.5, width: 1.28, style: "metal_grille" as const,},],
  })),
  ...Array.from({ length: 8 }).map((_, idx) => ({id: `pol_cell_sep_${idx + 1}`, axis: "V" as const, fixed: -10.5 + idx * 3.0, a: 4.5, b: 10.5, side: "INT" as const, color: "#3f4348",})),
];
export const POLICE_OFFICE_WALK_SPOTS: Record<
  PoliceOfficeId | "corridor_west" | "corridor_center" | "corridor_east",
  { x: number; z: number }[]
> = {
  charge_desk: [{ x: -10.8, z: -5.4 }, { x: -6.6, z: -5.4 }, { x: -9.0, z: -5.2 },],
  commissioner_office: [{ x: -2.2, z: -5.4 }, { x: 2.2, z: -5.4 }, { x: 0.0, z: -5.2 },],
  cid_detectives: [{ x: 6.8, z: -5.4 }, { x: 11.2, z: -5.4 }, { x: 9.0, z: -5.2 },],
  interrogation: [{ x: -11.2, z: 0.5 }, { x: -6.4, z: 0.5 }, { x: -9.0, z: 0.8 },],
  precinct_hall: [{ x: -2.5, z: -0.6 }, { x: 2.5, z: -0.6 }, { x: 0.0, z: 0.8 }, { x: -1.8, z: 0.9 },],
  armory_evidence: [{ x: 6.6, z: 0.6 }, { x: 11.4, z: 0.6 }, { x: 9.0, z: 0.9 },],
  corridor_west: [{ x: -11.5, z: 3.25 }, { x: -7.5, z: 3.25 },],
  corridor_center: [{ x: -2.5, z: 3.25 }, { x: 0.0, z: 3.25 }, { x: 2.5, z: 3.25 },],
  corridor_east: [{ x: 7.5, z: 3.25 }, { x: 11.5, z: 3.25 },],
};
const POLICE_PROP_COLLIDERS: CollisionAABB[] = [
  { x1: -12.6, x2: -6.2, z1: -8.3, z2: -6.9, kind: "prop" },
  { x1: -13.1, x2: -11.6, z1: -9.6, z2: -8.6, kind: "prop" },
  { x1: -2.2, x2: 2.2, z1: -8.4, z2: -6.8, kind: "prop" },
  { x1: 2.6, x2: 4.1, z1: -9.6, z2: -8.1, kind: "prop" },
  { x1: 5.5, x2: 8.6, z1: -8.6, z2: -7.1, kind: "prop" },
  { x1: 9.8, x2: 12.6, z1: -8.6, z2: -7.1, kind: "prop" },
  { x1: -10.2, x2: -7.8, z1: -2.1, z2: -0.7, kind: "prop" },
  { x1: -1.6, x2: 1.6, z1: -2.5, z2: -1.3, kind: "prop" },
  { x1: 5.2, x2: 7.8, z1: -3.5, z2: -2.1, kind: "prop" },
  { x1: 10.4, x2: 12.9, z1: -3.5, z2: -2.1, kind: "prop" },
  ...POLICE_CELLS.flatMap((cell) => [{ x1: cell.x1 + 0.15, x2: cell.x1 + 1.15, z1: 7.1, z2: 9.8, kind: "prop" as const }, { x1: cell.x2 - 0.85, x2: cell.x2 - 0.15, z1: 9.4, z2: 10.2, kind: "prop" as const },]),
];
const POLICE_ALL_COLLIDERS: CollisionAABB[] = [...buildWallColliders(POLICE_WALLS, WALL_T), ...POLICE_PROP_COLLIDERS,];
function pointHitsPoliceCollider(x: number, z: number, pad: number): boolean {
  if (x < POLICE_BOUNDS.minX + pad || x > POLICE_BOUNDS.maxX - pad || z < POLICE_BOUNDS.minZ + pad || z > POLICE_BOUNDS.maxZ - pad) return true;
  for (let i = 0; i < POLICE_ALL_COLLIDERS.length; i++) {const c = POLICE_ALL_COLLIDERS[i]; if (x >= c.x1 - pad && x <= c.x2 + pad && z >= c.z1 - pad && z <= c.z2 + pad) return true;}
  return false;
}
const PL_MIN_X = POLICE_BOUNDS.minX;
const PL_MIN_Z = POLICE_BOUNDS.minZ;
const PL_CELL = 0.5;
const PL_COLS = 54;
const PL_ROWS = 41;
const PL_WALK_GRID = new Uint8Array(PL_COLS * PL_ROWS);
for (let r = 0; r < PL_ROWS; r++) {
  const cz = PL_MIN_Z + (r + 0.5) * PL_CELL;
  for (let c = 0; c < PL_COLS; c++) {const cx = PL_MIN_X + (c + 0.5) * PL_CELL; PL_WALK_GRID[r * PL_COLS + c] = cz >= 4.3 || pointHitsPoliceCollider(cx, cz, 0.22) ? 0 : 1;}
}
const PL_NAV_GRID = { minX: PL_MIN_X, minZ: PL_MIN_Z, cell: PL_CELL, cols: PL_COLS, rows: PL_ROWS, walkable: PL_WALK_GRID };
export function findPolicePath(sx: number, sz: number, gx: number, gz: number): { x: number; z: number }[] {
  return findGridPath(PL_NAV_GRID, sx, sz, gx, gz, { pointHits: pointHitsPoliceCollider, linePad: 0.24, maxNodes: 1500, nearestRadius: 10 });
}
export function resolvePoliceCollision(x: number, z: number, radius = 0.27): { x: number; z: number } {
  return resolveCircleAABBCollision(x, z, POLICE_ALL_COLLIDERS, radius, (px, pz, r) => ({
    x: Math.max(POLICE_BOUNDS.minX + r, Math.min(POLICE_BOUNDS.maxX - r, px)),
    z: Math.max(POLICE_BOUNDS.minZ + r, Math.min(POLICE_BOUNDS.maxZ - r, pz)),
  }));
}
export function getPoliceAreaLabel(x: number, z: number): string {for (const r of POLICE_ALL_ROOMS) {if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) {return r.shortLabel;}} return "PRECINCT";}
export interface PoliceOfficerProfile {
  id: string;
  rankNumber: number;
  rankTitle: string;
  badgeCode: string;
  name: string;
  division: string;
  specialty: string;
  isChief: boolean;
  powerRating: number;
  gender: "male" | "female";
  homeRoom: PoliceOfficeId | "corridor_center";
  patrolRooms: (PoliceOfficeId | "corridor_west" | "corridor_center" | "corridor_east")[];
  look: NpcLook;
  vLook: Record<string, any>;
}
const OFFICER_SPECS: {
  rankNumber: number;
  rankTitle: string;
  badgeCode: string;
  name: string;
  division: string;
  specialty: string;
  isChief: boolean;
  powerRating: number;
  gender: "male" | "female";
  homeRoom: PoliceOfficeId | "corridor_center";
  patrolRooms: (PoliceOfficeId | "corridor_west" | "corridor_center" | "corridor_east")[];
  skin: string;
  hair: string;
  beard: string;
  glasses: string;
  build: string;
}[] = [
  {
    rankNumber: 1,
    rankTitle: "Recruit Constable",
    badgeCode: "R-01",
    name: "Kofi Mensah",
    division: "Cellblock Sentry",
    specialty: "Night Watch & Gate Logs",
    isChief: false,
    powerRating: 45,
    gender: "male",
    homeRoom: "corridor_center",
    patrolRooms: ["corridor_west", "corridor_center", "corridor_east", "charge_desk"],
    skin: "#472a1c",
    hair: "fade",
    beard: "none",
    glasses: "none",
    build: "slim",
  },
  {
    rankNumber: 2,
    rankTitle: "Constable",
    badgeCode: "C-02",
    name: "Ama Darko",
    division: "Booking Desk",
    specialty: "Intake Searches & Bail Clips",
    isChief: false,
    powerRating: 65,
    gender: "female",
    homeRoom: "charge_desk",
    patrolRooms: ["charge_desk", "corridor_west", "precinct_hall"],
    skin: "#5a3825",
    hair: "braids",
    beard: "none",
    glasses: "none",
    build: "regular",
  },
  {
    rankNumber: 3,
    rankTitle: "Lance Corporal",
    badgeCode: "LC-03",
    name: "Yaw Boateng",
    division: "Cellblock Turnkey",
    specialty: "Cell Sweeps & Lockdown Drills",
    isChief: false,
    powerRating: 90,
    gender: "male",
    homeRoom: "corridor_center",
    patrolRooms: ["corridor_west", "corridor_center", "corridor_east", "interrogation"],
    skin: "#3b2219",
    hair: "bald",
    beard: "stubble",
    glasses: "none",
    build: "muscular",
  },
  {
    rankNumber: 4,
    rankTitle: "Corporal",
    badgeCode: "CP-04",
    name: "Esi Tetteh",
    division: "Evidence Clerk",
    specialty: "Seized Stash & Gun Lockers",
    isChief: false,
    powerRating: 120,
    gender: "female",
    homeRoom: "armory_evidence",
    patrolRooms: ["armory_evidence", "corridor_east", "precinct_hall"],
    skin: "#6e4226",
    hair: "ponytail",
    beard: "none",
    glasses: "round",
    build: "regular",
  },
  {
    rankNumber: 5,
    rankTitle: "Sergeant",
    badgeCode: "SG-05",
    name: "Kwabena Owusu",
    division: "Desk Sergeant",
    specialty: "Street Sweeps & Roadblocks",
    isChief: false,
    powerRating: 155,
    gender: "male",
    homeRoom: "charge_desk",
    patrolRooms: ["charge_desk", "precinct_hall", "corridor_center", "interrogation"],
    skin: "#472a1c",
    hair: "flat_top_fade",
    beard: "goatee",
    glasses: "shades",
    build: "muscular",
  },
  {
    rankNumber: 6,
    rankTitle: "Inspector",
    badgeCode: "IN-06",
    name: "Nana Yeboah",
    division: "CID Interrogation",
    specialty: "Suspect Squeeze & Informants",
    isChief: false,
    powerRating: 195,
    gender: "male",
    homeRoom: "interrogation",
    patrolRooms: ["interrogation", "charge_desk", "cid_detectives", "precinct_hall"],
    skin: "#5a3825",
    hair: "fade",
    beard: "stubble",
    glasses: "blue_frames",
    build: "regular",
  },
  {
    rankNumber: 7,
    rankTitle: "Chief Inspector",
    badgeCode: "CI-07",
    name: "Akosua Frimpong",
    division: "CID Forensics",
    specialty: "Burner Wiretaps & Trace Ops",
    isChief: false,
    powerRating: 245,
    gender: "female",
    homeRoom: "cid_detectives",
    patrolRooms: ["cid_detectives", "precinct_hall", "interrogation"],
    skin: "#8d5531",
    hair: "bob",
    beard: "none",
    glasses: "round",
    build: "slim",
  },
  {
    rankNumber: 8,
    rankTitle: "Asst. Superintendent",
    badgeCode: "ASP-08",
    name: "Baba Alhassan",
    division: "Tactical SWAT",
    specialty: "Armored Raids & Compound Breaches",
    isChief: false,
    powerRating: 300,
    gender: "male",
    homeRoom: "armory_evidence",
    patrolRooms: ["armory_evidence", "precinct_hall", "corridor_east", "interrogation"],
    skin: "#3b2219",
    hair: "cornrows",
    beard: "full",
    glasses: "shades",
    build: "brute",
  },
  {
    rankNumber: 9,
    rankTitle: "Deputy Superintendent",
    badgeCode: "DSP-09",
    name: "Nii Lante",
    division: "Anti-Narcotics",
    specialty: "Lab Busts & Harbor Seizures",
    isChief: false,
    powerRating: 365,
    gender: "male",
    homeRoom: "precinct_hall",
    patrolRooms: ["precinct_hall", "cid_detectives", "armory_evidence", "charge_desk"],
    skin: "#472a1c",
    hair: "fade",
    beard: "goatee",
    glasses: "none",
    build: "muscular",
  },
  {
    rankNumber: 10,
    rankTitle: "Superintendent",
    badgeCode: "SP-10",
    name: "Adwoa Appiah",
    division: "Financial Crimes",
    specialty: "Dirty Cash Laundering Audits",
    isChief: false,
    powerRating: 440,
    gender: "female",
    homeRoom: "cid_detectives",
    patrolRooms: ["cid_detectives", "commissioner_office", "precinct_hall"],
    skin: "#6e4226",
    hair: "long",
    beard: "none",
    glasses: "blue_frames",
    build: "regular",
  },
  {
    rankNumber: 11,
    rankTitle: "Chief Superintendent",
    badgeCode: "CSP-11",
    name: "Kwasi Asante",
    division: "Special Taskforce",
    specialty: "5★ Convoy Lockdown Orders",
    isChief: false,
    powerRating: 525,
    gender: "male",
    homeRoom: "precinct_hall",
    patrolRooms: ["precinct_hall", "commissioner_office", "corridor_center", "armory_evidence"],
    skin: "#5a3825",
    hair: "bald",
    beard: "full",
    glasses: "shades",
    build: "muscular",
  },
  {
    rankNumber: 12,
    rankTitle: "Deputy Commissioner",
    badgeCode: "DCOP-12",
    name: "Brig. Danquah",
    division: "Regional Operations",
    specialty: "Manhunt Warrants & Riot Squads",
    isChief: false,
    powerRating: 620,
    gender: "male",
    homeRoom: "commissioner_office",
    patrolRooms: ["commissioner_office", "precinct_hall", "cid_detectives", "interrogation"],
    skin: "#3b2219",
    hair: "flat_top_fade",
    beard: "goatee",
    glasses: "shades",
    build: "brute",
  },
  {
    rankNumber: 13,
    rankTitle: "Inspector-General (IGP)",
    badgeCode: "IGP-13",
    name: "IGP Victor Baffour",
    division: "Precinct High Command",
    specialty: "Archrival Taskforce Supreme Chief",
    isChief: true,
    powerRating: 750,
    gender: "male",
    homeRoom: "commissioner_office",
    patrolRooms: ["commissioner_office", "precinct_hall", "charge_desk", "cid_detectives"],
    skin: "#472a1c",
    hair: "bald",
    beard: "goatee",
    glasses: "shades",
    build: "muscular",
  },
];
export const POLICE_OFFICERS_13: PoliceOfficerProfile[] = OFFICER_SPECS.map((spec) => {
  const isSenior = spec.rankNumber >= 9;
  const topCol = spec.isChief ? "#172554" : isSenior ? "#1e293b" : spec.rankNumber >= 5 ? "#1f2d42" : "#243447";
  const underCol = spec.isChief ? "#eab308" : isSenior ? "#94a3b8" : "#cbd5e1";
  const look: NpcLook = {
    gender: spec.gender,
    skin: spec.skin,
    hair: spec.hair,
    hair_color: spec.rankNumber >= 11 ? "#4b5563" : "#18181b",
    build: spec.build,
    face: spec.gender === "female" ? "oval" : "square",
    nose: spec.gender === "female" ? "button" : "broad",
    brows: spec.gender === "female" ? "thin" : "thick",
    beard: spec.beard,
    glasses: spec.glasses,
    marks: spec.rankNumber === 8 || spec.rankNumber === 11 ? "scar" : "none",
    hat: spec.isChief || spec.rankNumber >= 5 ? { model: "cap", color: spec.isChief ? "#0f172a" : "#1e293b" } : undefined,
    accessory: spec.isChief ? "gold_watch" : "none",
    outerwear: spec.isChief ? "mobster_overcoat" : isSenior ? "velvet_blazer" : "biker_jacket",
    stance: spec.isChief ? "crossed" : spec.rankNumber >= 7 ? "hips" : "relaxed",
    outfit: {top: topCol, under: underCol, bottom: "#0f172a", shoes: "#09090b", top_style: "jacket", bottom_style: "pants", shoe_style: "boots", pattern: "plain",},
  };
  return {
    id: `pol_rank_${spec.rankNumber}`,
    rankNumber: spec.rankNumber,
    rankTitle: spec.rankTitle,
    badgeCode: spec.badgeCode,
    name: spec.name,
    division: spec.division,
    specialty: spec.specialty,
    isChief: spec.isChief,
    powerRating: spec.powerRating,
    gender: spec.gender,
    homeRoom: spec.homeRoom,
    patrolRooms: spec.patrolRooms,
    look,
    vLook: voxelLook(look),
  };
});
export interface PoliceInmateRecord {
  id: string;
  cellId: PoliceCellId;
  name: string;
  charge: string;
  sentenceSec: number;
  remainingSec: number;
  gender: "male" | "female";
  look: NpcLook;
  vLook: Record<string, any>;
}
const INMATE_NAME_POOL: { name: string; charge: string; gender: "male" | "female" }[] = [
  { name: "Razak Okada", charge: "Contraband Run", gender: "male" },
  { name: "Nii Trotro", charge: "Siphoned Fuel", gender: "male" },
  { name: "Abena Wire", charge: "Mobile Money Scam", gender: "female" },
  { name: "Kojo Grinder", charge: "Illegal Pit Mining", gender: "male" },
  { name: "Samira Silk", charge: "Forged Custom Stamp", gender: "female" },
  { name: "Bawa Wrench", charge: "Boosted Pickup", gender: "male" },
  { name: "Fii Kilo", charge: "Harbor Crate Trespass", gender: "male" },
  { name: "Adjoa Cash", charge: "Front Ledger Fraud", gender: "female" },
  { name: "Tawiah Spark", charge: "Curfew Riot", gender: "male" },
  { name: "Musa Scrap", charge: "Stolen Generator", gender: "male" },
  { name: "Efua Burner", charge: "Black-Market SIMs", gender: "female" },
  { name: "Osei Dust", charge: "Unlicensed Piece", gender: "male" },
];
const SKINS = ["#3b2219", "#472a1c", "#5a3825", "#6e4226", "#8d5531"];
const MALE_HAIRS = ["fade", "dreads", "cornrows", "bald", "afro"];
const FEMALE_HAIRS = ["braids", "ponytail", "bob"];
let _inmateSeq = 100;
export function spawnRandomInmateForCell(cellId: PoliceCellId): PoliceInmateRecord {
  _inmateSeq += 1;
  const pick = INMATE_NAME_POOL[Math.floor(Math.random() * INMATE_NAME_POOL.length)];
  const skin = SKINS[Math.floor(Math.random() * SKINS.length)];
  const hair = pick.gender === "female" ? FEMALE_HAIRS[Math.floor(Math.random() * FEMALE_HAIRS.length)] : MALE_HAIRS[Math.floor(Math.random() * MALE_HAIRS.length)];
  const sentenceSec = 18 + Math.floor(Math.random() * 28);
  const look: NpcLook = {
    gender: pick.gender,
    skin,
    hair,
    hair_color: "#18181b",
    build: pick.gender === "female" ? "slim" : "regular",
    face: "oval",
    nose: pick.gender === "female" ? "button" : "broad",
    brows: "thick",
    beard: pick.gender === "male" && _inmateSeq % 2 === 0 ? "stubble" : "none",
    glasses: "none",
    marks: _inmateSeq % 3 === 0 ? "scar" : "none",
    accessory: "none",
    outerwear: "none",
    stance: "relaxed",
    outfit: {
      top: _inmateSeq % 2 === 0 ? "#c2410c" : "#9a3412", // Faded prison-orange / grime overalls
      under: "#27272a",
      bottom: "#3f3f46",
      shoes: "#18181b",
      top_style: "tee",
      bottom_style: "pants",
      shoe_style: "sneakers",
      pattern: "plain",
    },
  };
  return {id: `inmate_${cellId}_${_inmateSeq}`, cellId, name: pick.name, charge: pick.charge, sentenceSec, remainingSec: sentenceSec, gender: pick.gender, look, vLook: voxelLook(look),};
}
export function createInitialInmateRoster(isPlayerArrested: boolean): Partial<Record<PoliceCellId, PoliceInmateRecord>> {
  const roster: Partial<Record<PoliceCellId, PoliceInmateRecord>> = {};
  for (const cellId of POLICE_CELL_IDS) {if (isPlayerArrested && cellId === PLAYER_HOLDING_CELL_ID) continue; if (Math.random() < 0.6) {roster[cellId] = spawnRandomInmateForCell(cellId);}}
  return roster;
}
export type { FlatRoomRect };
