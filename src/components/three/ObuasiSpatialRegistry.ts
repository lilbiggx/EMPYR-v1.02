import {
  APARTMENT_MAP_SITES,
  BIG_MAN_MAP_SITES,
  CONFIDANTE_MAP_SITES,
  DIRT_ROADS,
  DRIVABLE_ROAD_NETWORK,
  EMPIRE_33_TURFS,
  EMPIRE_BUILDINGS_LIST,
  EXTRA_FACILITY_SITES,
  GALAMSEY_SITE_PLACEMENTS,
  MAP_HALF_D,
  MAP_HALF_W,
  MOUNTAIN_PEAKS,
  NEW_CORE_FACILITY_SITES,
  NEW_FACILITY_COORDS,
  NEW_LAND_COORDS,
  PRIMARY_HIGHWAYS,
  QUARRY_SITE,
  RAW_MEGA_TERRAINS,
  RIVAL_STRONGHOLD_SITES,
  SECONDARY_ROADS,
  SUBROADS,
  URBAN_CLUSTERS,
  closestPointOnPolyline,
  getAccessTrailDist,
  getCoastSignedDist,
  getDirtRoadDist,
  getDrivewayApronDist,
  getEmpireTurfAt,
  getHunterTrailDist,
  getNearestRoadDist,
  getObuasiTerrainHeight,
  getRailDist,
  getRailwayCrossings,
  getStreamBridgeDist,
  getStreamDist,
  getSubRoadDist,
  getUrbanClusterAt,
  isInDenseSlumPocket,
  isPointInGreenPitch,
  samplePolyline,
} from "./ObuasiMapData";

export type BuildingArchetype = "slum" | "worker" | "commercial" | "skyscraper" | "beverly_villa";

export interface BuildingPlacement {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw: number;
  floors: number;
  tier: 1 | 2 | 3 | 4;
  archetype: BuildingArchetype;
  wallColor: string;
  trimColor: string;
  roofColor: string;
  accentColor: string;
  roofStyle: "pitched" | "stepped" | "flat";
  hasWing: boolean;
  wingSide: 1 | -1;
  hasAwning: boolean;
  hasPolytank: boolean;
  hasSolar: boolean;
  hasChimney: boolean;
  hasCozyGlow: boolean;
  hasPool: boolean;
}

const WALL_PALETTE = [
  "#e4d4b7",
  "#ddb874",
  "#ca7a57",
  "#d6a348",
  "#92baa8",
  "#9cb7c9",
  "#cbb191",
  "#d99c88",
  "#ece2ce",
  "#ae8765",
];
const SLUM_WALL_PALETTE = ["#8c5838", "#7d4f33", "#9b6944", "#73543e", "#826b54", "#917459", "#784930", "#876145"];
const SLUM_ROOF_PALETTE = ["#9a4222", "#82341b", "#5c5952", "#a64f24", "#6e4630", "#7c3b20"];
const SKYSCRAPER_WALL_PALETTE = ["#f5f0e6", "#eae2d3", "#e2ebf2", "#faf6ee", "#d9d2c5", "#e6f2ed", "#fffdf7"];
const VILLA_WALL_PALETTE = ["#fffdf8", "#faf3e3", "#f7efe0", "#fefcf6", "#efe5d2"];
const VILLA_ROOF_PALETTE = ["#b84326", "#9a351c", "#1d578c", "#186b46", "#c2410c"];
const TRIM_PALETTE = ["#ede3cf", "#e2cfa6", "#d8c4a6", "#e6d8be"];
const ROOF_PALETTE = ["#a84122", "#c25329", "#1c588d", "#196e47", "#842426", "#9c6428", "#6f6a61", "#236b61"];
const AWNING_PALETTE = ["#ce1126", "#eab308", "#006b3f", "#1d4ed8", "#ea580c", "#b91c1c"];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CircleEntry {
  x: number;
  z: number;
  r: number;
}

/**
 * Lightweight 2D spatial hash for fast O(1) footprint overlap queries across
 * buildings, street furniture, parked vehicles, foliage, and pedestrians.
 */
export class SpatialCircleGrid {
  private readonly cellSize: number;
  private readonly invCell: number;
  private readonly items: CircleEntry[] = [];
  private readonly buckets = new Map<string, number[]>();
  private maxItemRadius = 0;

  constructor(cellSize = 10) {
    this.cellSize = cellSize;
    this.invCell = 1 / cellSize;
  }

  private key(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  public get size(): number {
    return this.items.length;
  }

  public add(x: number, z: number, r: number): number {
    const idx = this.items.length;
    this.items.push({ x, z, r });
    if (r > this.maxItemRadius) this.maxItemRadius = r;
    const cx = Math.floor(x * this.invCell);
    const cz = Math.floor(z * this.invCell);
    const k = this.key(cx, cz);
    const bucket = this.buckets.get(k);
    if (bucket) {
      bucket.push(idx);
    } else {
      this.buckets.set(k, [idx]);
    }
    return idx;
  }

  public hasOverlap(x: number, z: number, r: number, extraGap = 0): boolean {
    if (this.items.length === 0) return false;
    const reach = r + extraGap + this.maxItemRadius;
    const span = Math.max(1, Math.ceil(reach * this.invCell));
    const cx = Math.floor(x * this.invCell);
    const cz = Math.floor(z * this.invCell);
    for (let ox = -span; ox <= span; ox++) {
      for (let oz = -span; oz <= span; oz++) {
        const bucket = this.buckets.get(this.key(cx + ox, cz + oz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const it = this.items[bucket[i]];
          const dx = x - it.x;
          const dz = z - it.z;
          const minSep = r + it.r + extraGap;
          if (dx * dx + dz * dz < minSep * minSep) return true;
        }
      }
    }
    return false;
  }
}

export function isPointInRailCrossingZone(x: number, z: number, radius = 4.2): boolean {
  const crossings = getRailwayCrossings();
  const r2 = radius * radius;
  for (let i = 0; i < crossings.length; i++) {
    const dx = x - crossings[i].x;
    const dz = z - crossings[i].z;
    if (dx * dx + dz * dz < r2) return true;
  }
  return false;
}

let _majorSiteGrid: SpatialCircleGrid | null = null;
export function getMajorSiteGrid(): SpatialCircleGrid {
  if (_majorSiteGrid) return _majorSiteGrid;
  const grid = new SpatialCircleGrid(14);
  for (const [px, pz] of NEW_LAND_COORDS) grid.add(px, pz, 3.35);
  for (const [fx, fz] of NEW_FACILITY_COORDS) grid.add(fx, fz, 3.35);
  for (const cf of Object.values(NEW_CORE_FACILITY_SITES)) grid.add(cf.x, cf.z, 4.45);
  for (const ef of EXTRA_FACILITY_SITES) grid.add(ef.x, ef.z, 4.45);
  for (const cs of CONFIDANTE_MAP_SITES) grid.add(cs.x, cs.z, 3.9);
  for (const bm of BIG_MAN_MAP_SITES) grid.add(bm.x, bm.z, 4.2);
  for (const apt of APARTMENT_MAP_SITES) grid.add(apt.x, apt.z, 4.3);
  for (const b of EMPIRE_BUILDINGS_LIST) {
    const clearR = b.source === "mega" ? Math.max(b.hw, b.hd) + 2.8 : Math.max(b.hw, b.hd) * 1.44 + 0.55;
    grid.add(b.x, b.z, clearR);
  }
  for (const rs of Object.values(RIVAL_STRONGHOLD_SITES)) {
    grid.add(rs.x, rs.z, 4.25);
  }
  for (const gs of GALAMSEY_SITE_PLACEMENTS) {
    grid.add(gs.bankX, gs.bankZ, 7.2);
    grid.add(gs.streamX + gs.nx * 1.5, gs.streamZ + gs.nz * 1.5, 4.8);
  }
  grid.add(QUARRY_SITE.x, QUARRY_SITE.z, QUARRY_SITE.radius + 2.4);
  grid.add(-81.5, -8, 9.2); // Central Train Station pad
  for (const pk of MOUNTAIN_PEAKS.slice(0, 2)) grid.add(pk.x, pk.z, 9.8);
  _majorSiteGrid = grid;
  return grid;
}

export function isBlockedByMajorSite(x: number, z: number, pad = 0.25): boolean {
  if (isPointInGreenPitch(x, z)) return true;
  for (let m = 0; m < RAW_MEGA_TERRAINS.length; m++) {
    const mp = RAW_MEGA_TERRAINS[m];
    if (Math.abs(x - mp.x) < mp.rx * 0.88 + pad && Math.abs(z - mp.z) < mp.rz * 0.88 + pad) {
      return true;
    }
  }
  return getMajorSiteGrid().hasOverlap(x, z, pad, 0);
}

let _cachedUrbanBuildings: BuildingPlacement[] | null = null;
let _cachedBuildingGrid: SpatialCircleGrid | null = null;

function buildProceduralUrbanBuildings(): { list: BuildingPlacement[]; grid: SpatialCircleGrid } {
  const rng = mulberry32(20261209);
  const majorGrid = getMajorSiteGrid();

  const prioritizedOrientRoads = [
    ...SUBROADS.map((road) => ({ road, penalty: 0 })),
    ...DIRT_ROADS.map((road) => ({ road, penalty: 2 })),
    ...SECONDARY_ROADS.map((road) => ({ road, penalty: 7 })),
    ...PRIMARY_HIGHWAYS.map((road) => ({ road, penalty: 42 })),
  ];

  const list: BuildingPlacement[] = [];
  const buildingGrid = new SpatialCircleGrid(10);

  const tryAddBuilding = (
    x: number,
    z: number,
    density: "core" | "medium" | "suburb" | "village",
    forceSlum: boolean,
    requireNearbyRoad: boolean
  ): boolean => {
    const keepRoll = rng();
    const tallRoll = rng();
    const wRoll = rng();
    const dRoll = rng();
    const floorRoll = rng();
    const hJitter = rng();
    const yawJitter = rng();
    const styleRoll = rng();
    const wingRoll = rng();
    const wingSideRoll = rng();
    const awningRoll = rng();
    const tankRoll = rng();
    const solarRoll = rng();
    const chimneyRoll = rng();
    const glowRoll = rng();
    const villaRoll = rng();
    const poolRoll = rng();
    const wallPick = Math.floor(rng() * 1024);
    const trimPick = Math.floor(rng() * TRIM_PALETTE.length);
    const roofPick = Math.floor(rng() * 1024);
    const accentPick = Math.floor(rng() * AWNING_PALETTE.length);

    if (Math.abs(x) > MAP_HALF_W - 6 || Math.abs(z) > MAP_HALF_D - 6) return false;
    if (isPointInGreenPitch(x, z)) return false;

    const turf = getEmpireTurfAt(x, z);
    const roadCheck = getNearestRoadDist(x, z);
    const isCentralStreetFront = (turf?.id === "zone_21" || density === "core") && roadCheck.dist < 12.5 && !forceSlum;
    const tier: 1 | 2 | 3 | 4 = forceSlum
      ? 1
      : isCentralStreetFront && (turf?.tier ?? 2) === 1
        ? tallRoll < 0.55
          ? 3
          : 2
        : turf?.tier ?? 2;
    const keepProb = tier === 1 ? 0.96 : tier === 4 ? 0.94 : density === "core" ? 0.96 : density === "medium" ? 0.94 : 0.9;
    if (keepRoll > keepProb) return false;

    let archetype: BuildingArchetype;
    if (tier === 1) {
      archetype = "slum";
    } else if (tier === 4) {
      const skylineBias = density === "core" ? 0.58 : density === "medium" ? 0.46 : 0.28;
      archetype = villaRoll < skylineBias ? "skyscraper" : "beverly_villa";
    } else if (tier === 3) {
      archetype = "commercial";
    } else {
      archetype = "worker";
    }

    let w = 2.5;
    let d = 2.3;
    let floors = 2;
    let h = 2.6;
    let hasWing = false;
    if (archetype === "slum") {
      w = 1.44 + wRoll * 0.76;
      d = 1.34 + dRoll * 0.7;
      floors = tallRoll < 0.28 ? 2 : 1;
      h = 0.52 + floors * 0.82 + hJitter * 0.24;
      hasWing = wingRoll < 0.34;
    } else if (archetype === "skyscraper") {
      w = 3.15 + wRoll * 1.65;
      d = 2.95 + dRoll * 1.55;
      floors = 6 + Math.floor(floorRoll * 7);
      h = 0.75 + floors * 1.08 + hJitter * 0.35;
      hasWing = w >= 3.3 && wingRoll < 0.48;
    } else if (archetype === "beverly_villa") {
      w = 3.15 + wRoll * 1.15;
      d = 2.45 + dRoll * 0.95;
      floors = 2;
      h = 2.32 + hJitter * 0.42;
      hasWing = true;
    } else if (archetype === "commercial") {
      const isTall = (density === "core" && tallRoll < 0.44) || (density === "medium" && tallRoll < 0.28);
      w = isTall ? 2.95 + wRoll * 1.65 : 2.45 + wRoll * 1.45;
      d = isTall ? 2.75 + dRoll * 1.45 : 2.25 + dRoll * 1.35;
      floors = isTall ? 4 + Math.floor(floorRoll * 3) : 2 + Math.floor(floorRoll * 2);
      h = 0.48 + floors * 1.04 + hJitter * 0.22;
      hasWing = w >= 2.65 && wingRoll < 0.56;
    } else {
      const isMed = (density === "core" || density === "medium") && tallRoll < 0.32;
      w = isMed ? 2.65 + wRoll * 1.35 : 2.25 + wRoll * 1.25;
      d = isMed ? 2.45 + dRoll * 1.25 : 2.05 + dRoll * 1.15;
      floors = isMed ? 3 : 1 + Math.floor(floorRoll * 2);
      h = 0.46 + floors * 0.98 + hJitter * 0.18;
      hasWing = w >= 2.45 && wingRoll < 0.54;
    }

    const halfDiag =
      Math.hypot(w, d) * (archetype === "slum" ? 0.46 : 0.5) +
      (archetype === "beverly_villa" ? 0.78 : archetype === "slum" ? (hasWing ? 0.18 : 0.08) : hasWing ? 0.4 : 0.16);

    if (getCoastSignedDist(x, z) > -(halfDiag + 6.2)) return false;

    // Dedicated sidewalk + street-furniture setback between road curb and building facade
    const roadPad = roadCheck.isPrimary ? 2.35 : 1.65;
    if (roadCheck.dist < halfDiag + roadPad) return false;
    if (getSubRoadDist(x, z) < halfDiag + 1.3) return false;
    if (getDirtRoadDist(x, z) < halfDiag + 1.2) return false;
    if (requireNearbyRoad && roadCheck.dist > 44 && getDirtRoadDist(x, z) > 36) return false;
    if (getHunterTrailDist(x, z) < halfDiag * 0.72 + 0.65) return false;
    if (getAccessTrailDist(x, z) < halfDiag * 0.62 + 0.55) return false;
    if (getDrivewayApronDist(x, z) < halfDiag + 0.85) return false;
    if (getRailDist(x, z) < halfDiag + 2.0) return false;
    if (isPointInRailCrossingZone(x, z, halfDiag + 2.8)) return false;
    if (getStreamDist(x, z) < halfDiag + 1.45) return false;
    if (getStreamBridgeDist(x, z, true) < halfDiag + 2.2) return false;

    const yCenter = getObuasiTerrainHeight(x, z);
    const yA = getObuasiTerrainHeight(x + halfDiag * 0.75, z + halfDiag * 0.75);
    const yB = getObuasiTerrainHeight(x - halfDiag * 0.75, z - halfDiag * 0.75);
    const yC = getObuasiTerrainHeight(x + halfDiag * 0.75, z - halfDiag * 0.75);
    const yD = getObuasiTerrainHeight(x - halfDiag * 0.75, z + halfDiag * 0.75);
    const minCornerY = Math.min(yCenter, yA, yB, yC, yD);
    const maxCornerY = Math.max(yCenter, yA, yB, yC, yD);
    const maxRelief = archetype === "slum" ? 2.4 : archetype === "skyscraper" ? 2.2 : 2.7;
    if (maxCornerY - minCornerY > maxRelief) return false;

    for (let m = 0; m < RAW_MEGA_TERRAINS.length; m++) {
      const mp = RAW_MEGA_TERRAINS[m];
      if (Math.abs(x - mp.x) < mp.rx * 0.88 + halfDiag && Math.abs(z - mp.z) < mp.rz * 0.88 + halfDiag) {
        return false;
      }
    }
    if (majorGrid.hasOverlap(x, z, halfDiag * 0.78, 0.25)) return false;

    const sepGap = archetype === "slum" ? 0.14 : archetype === "beverly_villa" ? 0.52 : 0.28;
    if (buildingGrid.hasOverlap(x, z, halfDiag, sepGap)) return false;

    // Orient ALL buildings (including slum blocks) cleanly to the fronting street grain
    let bestRoadScore = Infinity;
    let streetYaw = 0;
    for (let r = 0; r < prioritizedOrientRoads.length; r++) {
      const { road, penalty } = prioritizedOrientRoads[r];
      const res = closestPointOnPolyline(x, z, road.points);
      const score = res.dist - road.width * 0.5 + penalty;
      if (score < bestRoadScore) {
        bestRoadScore = score;
        streetYaw = Math.atan2(res.x - x, res.z - z);
      }
    }
    const yaw = streetYaw + (yawJitter - 0.5) * (archetype === "slum" ? 0.24 : 0.1);

    const roofStyle: BuildingPlacement["roofStyle"] =
      archetype === "skyscraper"
        ? styleRoll < 0.72
          ? "stepped"
          : "flat"
        : archetype === "beverly_villa"
          ? styleRoll < 0.52
            ? "pitched"
            : "flat"
          : archetype === "slum"
            ? "flat"
            : styleRoll < 0.66
              ? "pitched"
              : styleRoll < 0.86
                ? "stepped"
                : "flat";

    const wallColor =
      archetype === "slum"
        ? SLUM_WALL_PALETTE[wallPick % SLUM_WALL_PALETTE.length]
        : archetype === "skyscraper"
          ? SKYSCRAPER_WALL_PALETTE[wallPick % SKYSCRAPER_WALL_PALETTE.length]
          : archetype === "beverly_villa"
            ? VILLA_WALL_PALETTE[wallPick % VILLA_WALL_PALETTE.length]
            : WALL_PALETTE[wallPick % WALL_PALETTE.length];
    const roofColor =
      archetype === "slum"
        ? SLUM_ROOF_PALETTE[roofPick % SLUM_ROOF_PALETTE.length]
        : archetype === "beverly_villa"
          ? VILLA_ROOF_PALETTE[roofPick % VILLA_ROOF_PALETTE.length]
          : archetype === "skyscraper"
            ? "#1e293b"
            : ROOF_PALETTE[roofPick % ROOF_PALETTE.length];
    const trimColor = archetype === "slum" ? "#5c4534" : archetype === "beverly_villa" ? "#ffffff" : TRIM_PALETTE[trimPick];

    buildingGrid.add(x, z, halfDiag);
    list.push({
      x,
      y: yCenter,
      z,
      w,
      h,
      d,
      yaw,
      floors,
      tier,
      archetype,
      wallColor,
      trimColor,
      roofColor,
      accentColor: AWNING_PALETTE[accentPick],
      roofStyle,
      hasWing,
      wingSide: wingSideRoll < 0.5 ? 1 : -1,
      hasAwning:
        archetype === "slum"
          ? awningRoll < 0.56
          : archetype === "beverly_villa" || archetype === "skyscraper"
            ? false
            : awningRoll < 0.42,
      hasPolytank: (archetype === "worker" || archetype === "commercial") && roofStyle !== "pitched" && tankRoll < 0.38,
      hasSolar:
        archetype === "beverly_villa" || archetype === "skyscraper"
          ? solarRoll < 0.56
          : archetype !== "slum" && roofStyle !== "pitched" && solarRoll < 0.28,
      hasChimney: archetype !== "slum" && roofStyle === "pitched" && chimneyRoll < 0.42,
      hasCozyGlow:
        archetype === "slum"
          ? glowRoll < 0.22
          : archetype === "beverly_villa" || archetype === "skyscraper"
            ? glowRoll < 0.72
            : glowRoll < 0.46,
      hasPool: archetype === "beverly_villa" && poolRoll < 0.82,
    });
    return true;
  };

  for (const cluster of URBAN_CLUSTERS) {
    const [minX, maxX, minZ, maxZ] = cluster.bounds;
    const step = cluster.density === "core" ? 3.45 : cluster.density === "medium" ? 3.95 : cluster.density === "suburb" ? 4.45 : 4.85;
    for (let gx = minX + 1.4; gx <= maxX - 1.4; gx += step) {
      for (let gz = minZ + 1.4; gz <= maxZ - 1.4; gz += step) {
        const turfHere = getEmpireTurfAt(gx, gz);
        if (turfHere?.tier === 1) {
          if (turfHere.id === "zone_21" && getNearestRoadDist(gx, gz).dist < 12.0) {
            tryAddBuilding(gx + (rng() - 0.5) * 0.85, gz + (rng() - 0.5) * 0.85, cluster.density, false, false);
          }
          const subStep = 2.05;
          for (let ox = -step * 0.42; ox <= step * 0.42; ox += subStep) {
            for (let oz = -step * 0.42; oz <= step * 0.42; oz += subStep) {
              const sx = gx + ox + (rng() - 0.5) * 0.38;
              const sz = gz + oz + (rng() - 0.5) * 0.38;
              if (!getUrbanClusterAt(sx, sz)) continue;
              tryAddBuilding(sx, sz, cluster.density, false, false);
            }
          }
        } else {
          const x = gx + (rng() - 0.5) * step * 0.34;
          const z = gz + (rng() - 0.5) * step * 0.34;
          if (!getUrbanClusterAt(x, z)) continue;
          tryAddBuilding(x, z, cluster.density, false, false);
        }
      }
    }
  }

  for (const turf of EMPIRE_33_TURFS) {
    const [bx0, bx1, bz0, bz1] = turf.box;
    if (turf.tier === 1) {
      const slumStep = 2.25;
      for (let gx = bx0 + 3.0; gx <= bx1 - 3.0; gx += slumStep) {
        for (let gz = bz0 + 3.0; gz <= bz1 - 3.0; gz += slumStep) {
          if (!isInDenseSlumPocket(gx, gz) && getNearestRoadDist(gx, gz).dist > 22) continue;
          const x = gx + (rng() - 0.5) * 0.45;
          const z = gz + (rng() - 0.5) * 0.45;
          tryAddBuilding(x, z, turf.id === "zone_21" ? "core" : "medium", false, false);
        }
      }
    } else {
      const turfStep = turf.tier === 3 ? 3.85 : turf.tier === 2 ? 4.1 : 4.65;
      const turfDensity: "core" | "medium" | "suburb" = turf.tier === 3 ? "core" : turf.tier === 2 ? "medium" : "suburb";
      for (let gx = bx0 + 3.2; gx <= bx1 - 3.2; gx += turfStep) {
        for (let gz = bz0 + 3.2; gz <= bz1 - 3.2; gz += turfStep) {
          const x = gx + (rng() - 0.5) * turfStep * 0.34;
          const z = gz + (rng() - 0.5) * turfStep * 0.34;
          tryAddBuilding(x, z, turfDensity, false, true);
        }
      }
    }
  }

  // Street-front infill set cleanly behind the reserved sidewalk corridor
  for (const road of DRIVABLE_ROAD_NETWORK) {
    const roadSamples = samplePolyline(road.points, 3.6);
    const halfW = road.width * 0.5;
    for (let i = 0; i < roadSamples.length; i++) {
      const s = roadSamples[i];
      const nx = Math.cos(s.yaw);
      const nz = -Math.sin(s.yaw);
      for (const side of [-1, 1]) {
        for (const rowOff of [3.5, 6.8, 10.2]) {
          const px = s.x + nx * (halfW + rowOff) * side + (rng() - 0.5) * 0.45;
          const pz = s.z + nz * (halfW + rowOff) * side + (rng() - 0.5) * 0.45;
          tryAddBuilding(px, pz, rowOff < 4.5 ? "core" : "medium", false, false);
        }
      }
    }
  }

  const landmarkCenters: Array<[number, number]> = [
    ...Object.values(NEW_CORE_FACILITY_SITES).map((cf): [number, number] => [cf.x, cf.z]),
    ...EXTRA_FACILITY_SITES.map((ef): [number, number] => [ef.x, ef.z]),
    ...EMPIRE_BUILDINGS_LIST.filter((b) => b.source !== "mega").map((b): [number, number] => [b.x, b.z]),
    ...NEW_LAND_COORDS,
    ...NEW_FACILITY_COORDS,
  ];
  for (const [cx, cz] of landmarkCenters) {
    for (const ringR of [6.4, 9.5, 12.8]) {
      const steps = 14;
      for (let a = 0; a < steps; a++) {
        const ang = (a / steps) * Math.PI * 2 + ringR * 0.2;
        const px = cx + Math.cos(ang) * ringR;
        const pz = cz + Math.sin(ang) * ringR;
        tryAddBuilding(px, pz, "core", false, false);
      }
    }
  }

  return { list, grid: buildingGrid };
}

export function getProceduralUrbanBuildings(): BuildingPlacement[] {
  if (!_cachedUrbanBuildings) {
    const built = buildProceduralUrbanBuildings();
    _cachedUrbanBuildings = built.list;
    _cachedBuildingGrid = built.grid;
  }
  return _cachedUrbanBuildings;
}

export function getProceduralBuildingGrid(): SpatialCircleGrid {
  if (!_cachedBuildingGrid) {
    getProceduralUrbanBuildings();
  }
  return _cachedBuildingGrid!;
}

export function isBlockedByProceduralBuilding(x: number, z: number, pad = 0.2): boolean {
  return getProceduralBuildingGrid().hasOverlap(x, z, pad, 0);
}

export function isSpotClearForStreetProp(
  x: number,
  z: number,
  radius: number,
  opts?: {
    minRoadEdge?: number;
    bridgePad?: number;
    railPad?: number;
    streamPad?: number;
    drivewayPad?: number;
  }
): boolean {
  const minRoadEdge = opts?.minRoadEdge ?? 0.35;
  const bridgePad = opts?.bridgePad ?? 2.3;
  const railPad = opts?.railPad ?? 2.4;
  const streamPad = opts?.streamPad ?? 1.4;
  const drivewayPad = opts?.drivewayPad ?? 1.1;

  if (Math.abs(x) > MAP_HALF_W - 6 || Math.abs(z) > MAP_HALF_D - 6) return false;
  if (getCoastSignedDist(x, z) > -(radius + 4.5)) return false;
  if (getNearestRoadDist(x, z).dist < minRoadEdge) return false;
  if (getSubRoadDist(x, z) < minRoadEdge * 0.8) return false;
  if (getDirtRoadDist(x, z) < minRoadEdge * 0.8) return false;
  if (getStreamDist(x, z) < streamPad + radius) return false;
  if (getStreamBridgeDist(x, z, true) < bridgePad + radius) return false;
  if (getRailDist(x, z) < railPad + radius) return false;
  if (isPointInRailCrossingZone(x, z, 4.2 + radius)) return false;
  if (getDrivewayApronDist(x, z) < drivewayPad + radius) return false;
  if (isBlockedByMajorSite(x, z, radius + 0.35)) return false;
  if (isBlockedByProceduralBuilding(x, z, radius + 0.18)) return false;
  return true;
}
