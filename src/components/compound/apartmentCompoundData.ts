import { APARTMENT_MAP, APARTMENTS, type ApartmentDef } from "../../data/gameData";
import { buildWallColliders, type GridNavSpec } from "./gridNav";
import { WALL_T, type CollisionAABB, type FlatFloorKind, type FlatWallDef } from "./flatHQNav";
import type {
  CompoundDecorProp,
  CompoundRugDef,
  CompoundStationDef,
  CompoundWallDecor,
  OperationCompoundSpec,
  OperationRoomDef,
} from "./operationCompoundData";

const _cache = new Map<string, OperationCompoundSpec>();

interface TierTheme {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  floorMain: FlatFloorKind;
  floorDorm: FlatFloorKind;
  floorMaint: FlatFloorKind;
  wallColor: string;
  trimColor: string;
  bunkCount: number;
}

const TIER_THEMES: Record<1 | 2 | 3 | 4, TierTheme> = {
  1: {
    bounds: { minX: -9.5, maxX: 9.5, minZ: -6.5, maxZ: 6.5 },
    floorMain: "concrete_stained",
    floorDorm: "wood_planks",
    floorMaint: "concrete_raw",
    wallColor: "#787d84",
    trimColor: "#38bdf8",
    bunkCount: 1,
  },
  2: {
    bounds: { minX: -11.0, maxX: 11.0, minZ: -7.5, maxZ: 7.5 },
    floorMain: "wood_planks",
    floorDorm: "linoleum_worn",
    floorMaint: "tile_grimy",
    wallColor: "#7d8886",
    trimColor: "#2dd4bf",
    bunkCount: 2,
  },
  3: {
    bounds: { minX: -12.5, maxX: 12.5, minZ: -8.5, maxZ: 8.5 },
    floorMain: "terrazzo_gold",
    floorDorm: "wood_planks",
    floorMaint: "concrete_stained",
    wallColor: "#74738f",
    trimColor: "#818cf8",
    bunkCount: 3,
  },
  4: {
    bounds: { minX: -13.5, maxX: 13.5, minZ: -9.0, maxZ: 9.0 },
    floorMain: "marble_cream",
    floorDorm: "marble_obsidian",
    floorMaint: "jade_mosaic",
    wallColor: "#827c70",
    trimColor: "#f59e0b",
    bunkCount: 4,
  },
};

function buildApartmentSpec(apt: ApartmentDef): OperationCompoundSpec {
  const theme = TIER_THEMES[apt.tier];
  const { minX, maxX, minZ, maxZ } = theme.bounds;
  const accent = apt.accentHex || theme.trimColor;
  const splitX = apt.tier >= 3 ? -2.0 : -0.5;
  const splitZ = apt.tier >= 2 ? 0.5 : 0.0;
  const midRightX = apt.tier >= 3 ? 5.2 : maxX;
  const extDoorStyle = apt.tier >= 4 ? "vault_heavy" : apt.tier >= 2 ? "metal_grille" : "hinged_wood";

  const rooms: OperationRoomDef[] = [
    {
      id: "crew_dorm",
      shortLabel: apt.tier >= 4 ? "SUITES & BUNKS" : "CREW BUNKS",
      x1: minX,
      x2: splitX,
      z1: minZ,
      z2: splitZ,
      floor: theme.floorDorm,
      wallColor: theme.wallColor,
      accentColor: accent,
      lightColor: "#fef3c7",
      lightIntensity: 1.0,
    },
    {
      id: "common_lounge",
      shortLabel: apt.tier >= 4 ? "SKY LOUNGE" : "LOUNGE",
      x1: minX,
      x2: apt.tier >= 3 ? midRightX : maxX,
      z1: splitZ,
      z2: maxZ,
      floor: theme.floorMain,
      wallColor: theme.wallColor,
      accentColor: accent,
      lightColor: accent,
      lightIntensity: 0.9,
    },
    {
      id: "maint_bay",
      shortLabel: "CARETAKER BAY",
      x1: splitX,
      x2: maxX,
      z1: minZ,
      z2: splitZ,
      floor: theme.floorMaint,
      wallColor: theme.wallColor,
      accentColor: "#10b981",
      lightColor: "#d1fae5",
      lightIntensity: 0.95,
    },
  ];

  if (apt.tier >= 3) {
    rooms.push({
      id: "exec_office",
      shortLabel: apt.tier === 4 ? "PENTHOUSE DESK" : "SITE OFFICE",
      x1: midRightX,
      x2: maxX,
      z1: splitZ,
      z2: maxZ,
      floor: theme.floorDorm,
      wallColor: theme.wallColor,
      accentColor: accent,
      lightColor: "#fde68a",
      lightIntensity: 1.0,
    });
  }

  const walls: FlatWallDef[] = [
    { id: "ext_n", axis: "H", fixed: minZ, a: minX, b: maxX, side: "N", color: theme.wallColor, hasWindow: true },
    {
      id: "ext_s",
      axis: "H",
      fixed: maxZ,
      a: minX,
      b: maxX,
      side: "S",
      color: theme.wallColor,
      hasWindow: true,
      doors: [{ id: "main_entry", pos: minX + 4.5, width: 2.3, style: extDoorStyle }],
    },
    { id: "ext_w", axis: "V", fixed: minX, a: minZ, b: maxZ, side: "W", color: theme.wallColor, hasWindow: true },
    { id: "ext_e", axis: "V", fixed: maxX, a: minZ, b: maxZ, side: "E", color: theme.wallColor, hasWindow: true },
    {
      id: "int_h",
      axis: "H",
      fixed: splitZ,
      a: minX,
      b: maxX,
      side: "INT",
      color: theme.wallColor,
      hasGlassPartition: apt.tier >= 3,
      doors: [
        { id: "door_dorm", pos: (minX + splitX) * 0.5, width: 2.0, style: "open_arch" },
        { id: "door_maint", pos: (splitX + maxX) * 0.5, width: 2.0, style: "open_arch" },
      ],
    },
    {
      id: "int_v_top",
      axis: "V",
      fixed: splitX,
      a: minZ,
      b: splitZ,
      side: "INT",
      color: theme.wallColor,
      hasGlassPartition: apt.tier >= 4,
      doors: [{ id: "door_hall", pos: (minZ + splitZ) * 0.5, width: 1.9, style: "open_arch" }],
    },
  ];

  if (apt.tier >= 3) {
    walls.push({
      id: "int_v_bot",
      axis: "V",
      fixed: midRightX,
      a: splitZ,
      b: maxZ,
      side: "INT",
      color: theme.wallColor,
      hasGlassPartition: true,
      doors: [{ id: "door_office", pos: (splitZ + maxZ) * 0.5, width: 1.8, style: "open_arch" }],
    });
  }

  const stations: CompoundStationDef[] = [
    {
      id: "apt_manage",
      roomId: apt.tier >= 3 ? "exec_office" : "common_lounge",
      label: `${apt.name}`,
      subtitle: `T${apt.tier} · +${apt.crewBonus}`,
      propKind: apt.tier >= 3 ? "exec_desk" : "lounge_couch",
      x: apt.tier >= 3 ? (midRightX + maxX) * 0.5 : (minX + maxX) * 0.55,
      z: (splitZ + maxZ) * 0.55,
      standX: apt.tier >= 3 ? (midRightX + maxX) * 0.5 - 1.2 : (minX + maxX) * 0.55 - 1.2,
      standZ: (splitZ + maxZ) * 0.55 + 1.0,
      pose: "chill",
      colliderHalfW: 1.0,
      colliderHalfD: 0.7,
      accentColor: accent,
      quickActions: [{ id: "open_apt", label: "Manage", kind: "open_ledger", accent: "gold" }],
    },
    {
      id: "apt_caretaker",
      roomId: "maint_bay",
      label: "Repair",
      subtitle: `+2%/m`,
      propKind: "tool_bench",
      x: (splitX + maxX) * 0.5,
      z: (minZ + splitZ) * 0.52,
      standX: (splitX + maxX) * 0.5,
      standZ: (minZ + splitZ) * 0.52 + 1.5,
      pose: "work",
      colliderHalfW: 1.0,
      colliderHalfD: 0.65,
      accentColor: "#10b981",
      quickActions: [{ id: "assign_repair", label: "Crew", kind: "open_ledger", accent: "emerald" }],
    },
    {
      id: "apt_lounge",
      roomId: "common_lounge",
      label: "Lounge",
      subtitle: `+${apt.crewBonus}`,
      propKind: "lounge_couch",
      x: minX + 3.8,
      z: (splitZ + maxZ) * 0.5,
      standX: minX + 3.8,
      standZ: (splitZ + maxZ) * 0.5 + 1.4,
      pose: "chill",
      colliderHalfW: 1.1,
      colliderHalfD: 0.65,
      accentColor: accent,
      quickActions: [{ id: "open_apt_lounge", label: "Cap", kind: "open_ledger", accent: "cyan" }],
    },
  ];

  const decorProps: CompoundDecorProp[] = [];
  for (let i = 0; i < theme.bunkCount; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    decorProps.push({
      id: `bunk_${i}`,
      roomId: "crew_dorm",
      kind: "bunk_bed",
      x: minX + 2.3 + col * 3.1,
      z: minZ + 2.1 + row * 2.9,
      rotY: 0,
    });
  }
  decorProps.push(
    { id: "coffee_1", roomId: "common_lounge", kind: "coffee_station", x: minX + 1.8, z: maxZ - 1.5, rotY: Math.PI * 0.5 },
    { id: "palm_1", roomId: "common_lounge", kind: "potted_palm", x: minX + 1.3, z: splitZ + 1.3 },
    { id: "lamp_1", roomId: "common_lounge", kind: "floor_lamp", x: minX + 5.8, z: splitZ + 1.3 },
    { id: "ac_1", roomId: "maint_bay", kind: "ac_unit", x: maxX - 1.4, z: minZ + 1.4 }
  );
  if (apt.tier >= 2) {
    decorProps.push(
      { id: "sofa_2", roomId: "common_lounge", kind: "leather_sofa", x: minX + 7.2, z: maxZ - 1.8, rotY: Math.PI },
      { id: "palm_2", roomId: "maint_bay", kind: "potted_palm", x: maxX - 1.3, z: splitZ - 1.3 }
    );
  }
  if (apt.tier >= 3) {
    decorProps.push(
      { id: "book_1", roomId: "exec_office", kind: "bookshelf", x: maxX - 1.2, z: splitZ + 1.8, rotY: -Math.PI * 0.5 },
      { id: "lamp_2", roomId: "exec_office", kind: "floor_lamp", x: maxX - 1.4, z: maxZ - 1.4 }
    );
  }
  if (apt.tier === 4) {
    decorProps.push(
      { id: "globe_1", roomId: "exec_office", kind: "globe_stand", x: midRightX + 1.5, z: splitZ + 1.6 },
      { id: "trophy_1", roomId: "exec_office", kind: "trophy_case", x: midRightX + 1.8, z: maxZ - 1.5 }
    );
  }

  const wallDecor: CompoundWallDecor[] = [
    { id: "wd_1", roomId: "crew_dorm", kind: apt.tier >= 4 ? "portrait_gallery" : "corkboard", wall: "N", offset: -2.0 },
    { id: "wd_2", roomId: "maint_bay", kind: "chalkboard", wall: "N", offset: 1.5 },
    { id: "wd_3", roomId: "common_lounge", kind: apt.tier >= 3 ? "neon_tube" : "mirror_panel", wall: "W", offset: 0, color: accent },
  ];

  const rugs: CompoundRugDef[] = [
    {
      id: "rug_lounge",
      roomId: "common_lounge",
      x: minX + 4.4,
      z: (splitZ + maxZ) * 0.5,
      w: apt.tier >= 3 ? 6.2 : 5.0,
      d: 3.4,
      color: apt.tier === 4 ? "#451a03" : "#1e293b",
      borderColor: accent,
      pattern: "solid",
    },
  ];

  const pilasters: [number, number][] = [
    [minX, minZ],
    [splitX, minZ],
    [maxX, minZ],
    [minX, maxZ],
    [maxX, maxZ],
  ];

  const wallColliders = buildWallColliders(walls, WALL_T);
  const stationColliders: CollisionAABB[] = stations.map((s) => ({
    x1: s.x - (s.colliderHalfW || 0.9),
    x2: s.x + (s.colliderHalfW || 0.9),
    z1: s.z - (s.colliderHalfD || 0.65),
    z2: s.z + (s.colliderHalfD || 0.65),
    kind: "prop" as const,
  }));
  const colliders: CollisionAABB[] = [...wallColliders, ...stationColliders];

  const cell = 0.5;
  const cols = Math.ceil((maxX - minX) / cell);
  const rows = Math.ceil((maxZ - minZ) / cell);
  const walkable = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = minX + (c + 0.5) * cell;
      const wz = minZ + (r + 0.5) * cell;
      const hit = colliders.some((b) => wx >= b.x1 - 0.18 && wx <= b.x2 + 0.18 && wz >= b.z1 - 0.18 && wz <= b.z2 + 0.18);
      walkable[r * cols + c] = hit ? 0 : 1;
    }
  }
  const grid: GridNavSpec = { minX, minZ, cell, cols, rows, walkable };

  return {
    id: `apartment_compound_${apt.id}`,
    opKey: "apartments",
    tier: apt.tier,
    lotMode: "compound",
    title: apt.name,
    subtitle: `${apt.turfLabel} · Tier ${apt.tier} (+${apt.crewBonus} Crew Cap)`,
    neonSign: apt.name.toUpperCase().slice(0, 18),
    accentColor: accent,
    shellVariant: apt.tier === 4 ? "dating" : "syndicate",
    presetName: `apt_tier_${apt.tier}_${apt.visualKind}`,
    bounds: theme.bounds,
    pilasters,
    rooms,
    walls,
    stations,
    decorProps,
    wallDecor,
    rugs,
    staff: [],
    colliders,
    grid,
    defaultLedgerLabel: "Manage",
  };
}

export function getApartmentCompoundSpec(apartmentId?: string | null): OperationCompoundSpec {
  const id = apartmentId && APARTMENT_MAP[apartmentId] ? apartmentId : APARTMENTS[0].id;
  const cached = _cache.get(id);
  if (cached) return cached;
  const spec = buildApartmentSpec(APARTMENT_MAP[id]);
  _cache.set(id, spec);
  return spec;
}
