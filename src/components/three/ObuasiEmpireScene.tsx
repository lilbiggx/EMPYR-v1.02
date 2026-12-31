import React, { Suspense, lazy, memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  Block,
  LIVE_WINDOW_LIGHT_UNIFORMS,
  LIVE_ZOOM_LOD,
  applyDepthDesaturationShader,
  contactShadowTexture,
  createGlowHaloShaderMaterial,
  createSoftRayShaderMaterial,
  earthSubstrateMaps,
  oceanSurfaceMaps,
  plazaStoneMaps,
  sandSurfaceMaps,
  softBeamTexture,
  softPoolTexture,
  surfaceMat,
  toonRamp,
  turfSurfaceMaps,
  useMapPerfProfile,
  windowFacadeMat,
  canvasToSafeDataTexture,
} from "./pixel";
const ROAD_CURB_NORMAL_SCALE = new THREE.Vector2(0.45, 0.45);
const ROAD_ASPHALT_NORMAL_SCALE = new THREE.Vector2(0.55, 0.55);
const SEC_CURB_NORMAL_SCALE = new THREE.Vector2(0.4, 0.4);
const SEC_ASPHALT_NORMAL_SCALE = new THREE.Vector2(0.5, 0.5);
const SUBROAD_ASPHALT_NORMAL_SCALE = new THREE.Vector2(0.45, 0.45);
const BALLAST_NORMAL_SCALE = new THREE.Vector2(0.65, 0.65);
const URBAN_TRAIL_NORMAL_SCALE = new THREE.Vector2(0.42, 0.42);
const ROCK_NORMAL_SCALE = new THREE.Vector2(0.65, 0.65);
const OCEAN_NORMAL_SCALE = new THREE.Vector2(0.62, 0.62);
const STREAM_NORMAL_SCALE = new THREE.Vector2(0.48, 0.48);
const TERRAIN_NORMAL_SCALE = new THREE.Vector2(0.78, 0.78);
const MountainPeaksAndMine = lazy(() => import("./ObuasiPeaksAndMine"));
const ObuasiScenicWaterfallShowcase = lazy(() =>
  import("./ObuasiScenicWaterfallShowcase").then((m) => ({ default: m.ObuasiScenicWaterfallShowcase }))
);
import { useAAAQualityStore } from "../../engine/aaa/qualitySettings";
import { PolyforkModel, POLYFORK_MODELS } from "./polyforkAssets";
import { WorldAirTrail } from "./AirTrailRibbon";
const ComicCityProps3D = lazy(() => import("./ComicCityProps3D").then((m) => ({ default: m.ComicCityProps3D })));
const EmpireAnimals3D = lazy(() => import("./ProceduralAnimals3D").then((m) => ({ default: m.EmpireAnimals3D })));
import {
  AnimatedJointCrane,
  AnimatedJointRadar,
  BankOfGhana,
  BoutiqueHotelTower,
  CentralPostOffice,
  CommunityFootballPitch,
  CommunityHealthLibrary,
  CulturalCenterPlaza,
  DetailedStorefrontFacade,
  ExecutiveHelipadTower,
  ExecutiveVillaCompound,
  FireStationHall,
  FuelStation,
  GeneralHospital,
  IndustrialWarehouse,
  MakolaMarket,
  MethodistChurch,
  PolicePrecinctHQ,
  PolytankStructure,
  RooftopSolarPanels,
  SatelliteDish,
  ShopsBlock,
  StadiumGrandstands,
  TransitTerminalHub,
} from "./cityAssets";
const ObuasiLandmarkExtra = lazy(() => import("./ObuasiLandmarksExtra"));
const ObuasiGhettoQuarterExtra = lazy(() =>
  import("./ObuasiLandmarksExtra").then((m) => ({ default: m.ObuasiGhettoQuarterExtra }))
);
const NationalTheatreLandmark = lazy(() =>
  import("./ObuasiLandmarksExtra").then((m) => ({ default: m.ObuasiNationalTheatreExtra }))
);
import type { ChainSiteDef } from "./PrisonAndChainAssets";
const ChainEconomyComplexes = lazy(() =>
  import("./PrisonAndChainAssets").then((m) => ({ default: m.ChainEconomyComplexes }))
);
const NsawamPrisonComplex = lazy(() =>
  import("./PrisonAndChainAssets").then((m) => ({ default: m.NsawamPrisonComplex }))
);
import {
  APARTMENT_MAP_SITES,
  BIG_MAN_MAP_SITES,
  BUILDING_ACCESS_TRAILS,
  BUILDING_DRIVEWAY_APRONS,
  CONFIDANTE_MAP_SITES,
  DIRT_ROADS,
  DRIVABLE_ROAD_NETWORK,
  EMPIRE_33_TURFS,
  EMPIRE_BUILDINGS_LIST,
  EXTRA_FACILITY_SITES,
  GALAMSEY_SITE_PLACEMENTS,
  type ApartmentMapSite,
  type BigManMapSite,
  type ConfidanteMapSite,
  type GalamseySiteSpec,
  GREEN_PITCHES,
  HUNTER_TRAILS,
  MAP_HALF_D,
  MAP_HALF_W,
  MOUNTAIN_PEAKS,
  NEW_CORE_FACILITY_SITES,
  NEW_FACILITY_COORDS,
  NEW_LAND_COORDS,
  PRIMARY_HIGHWAYS,
  QUARRY_SITE,
  RAILWAY_PATH,
  RAW_MEGA_TERRAINS,
  RIVAL_STRONGHOLD_SITES,
  SEA_LEVEL,
  SECONDARY_ROADS,
  STREAM_PATHS,
  SUBROADS,
  TERRAIN_SKIRT_D,
  TERRAIN_SKIRT_W,
  URBAN_CLUSTERS,
  WETLAND_PONDS,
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
  getRailSurfaceHeight,
  getRailwayCrossings,
  getRoadSurfaceHeight,
  getStreamBridgeDist,
  getStreamCrossings,
  getStreamDist,
  getStreamWaterSurfaceY,
  getSubRoadDist,
  getUrbanClusterAt,
  getWalkableSurfaceHeight,
  isInDenseSlumPocket,
  isOnPavedBridgeWalkway,
  isPointInGreenPitch,
  samplePolyline,
  type EmpireBuildingSpec,
  type ExtraFacilitySite,
} from "./ObuasiMapData";
import {
  SpatialCircleGrid,
  getProceduralUrbanBuildings,
  isBlockedByMajorSite,
  isBlockedByProceduralBuilding,
  isPointInRailCrossingZone,
  type BuildingPlacement,
} from "./ObuasiSpatialRegistry";
import {
  RAIL_TRAIN_SCHEDULES,
  getCachedObuasiRoadGraph,
  buildTrafficLightPlacements,
  canPedestrianStartCrossing,
  createVehicleFleet,
  evalRailLoopState,
  getActiveTrainCheckPoints,
  getApproachStopLineDist,
  getApproachZebraDist,
  getJunctionAxisPhase,
  getObuasiSpeedHumpSpots,
  getSharedRailArcTable,
  sampleRailAtDist,
  stepTrafficSimulation,
  type SignalLightPhase,
  type VehicleAgent,
  type VehicleKind,
} from "./ObuasiTrafficSystem";
import {
  FOOTBALL_AWAY_JERSEY,
  FOOTBALL_AWAY_SHORTS,
  FOOTBALL_HOME_JERSEY,
  FOOTBALL_HOME_SHORTS,
  FOOTBALL_KEEPER_JERSEY,
  HANDHELD_PROP_COLORS,
  createLivingPoseOut,
  createPitchMatchStates,
  evaluateLivingCitizenPose,
  updateFootballMatches,
  type ActivityPropKind,
  type LivingCitizen,
} from "./cityLifeActivities";
import {getMaritimeGeos, getOrganicAndPropGeos, getTrainCarGeos, getVehicleArchetypeGeos,} from "./ProceduralModels";
import { getSurfaceTextureSet } from "./proceduralTextures";
import { computeWorldAtmosphereModifiers } from "../../engine/worldAtmosphereMods";
const ObuasiWorldEvents3D = lazy(() => import("./ObuasiWorldEvents3D").then((m) => ({ default: m.ObuasiWorldEvents3D })));
import { LIVE_GRAPHICS_STATE } from "./liveGraphicsState";
const ObuasiPlanarReflections = lazy(() => import("./ObuasiPlanarReflections").then((m) => ({ default: m.ObuasiPlanarReflections })));
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function buildTerrainRibbon(
  points: Array<[number, number]>,
  width: number,
  yOffset: number,
  stepSpacing = 2.6,
  lateralShift = 0,
  heightFn: (x: number, z: number) => number = getObuasiTerrainHeight
): THREE.BufferGeometry {
  const safeVal = (v: number, fallback = 0) => (Number.isFinite(v) ? v : fallback);
  const samples = samplePolyline(points, stepSpacing).filter((s) => Number.isFinite(s.x) && Number.isFinite(s.z));
  const count = samples.length;
  if (count < 2) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(0), 2));
    return empty;
  }
  const positions = new Float32Array(count * 2 * 3);
  const uvs = new Float32Array(count * 2 * 2);
  const indices: number[] = [];
  const halfW = safeVal(width, 1) * 0.5;
  const safeYOff = safeVal(yOffset, 0);
  const safeShift = safeVal(lateralShift, 0);
  let distAcc = 0;
  for (let i = 0; i < count; i++) {
    const cur = samples[i];
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(count - 1, i + 1)];
    if (i > 0) {distAcc += Math.hypot(cur.x - prev.x, cur.z - prev.z);}
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = tz / len;
    const nz = -tx / len;
    const cx = cur.x + nx * safeShift;
    const cz = cur.z + nz * safeShift;
    const lx = cx - nx * halfW;
    const lz = cz - nz * halfW;
    const rx = cx + nx * halfW;
    const rz = cz + nz * halfW;
    const ly = safeVal(heightFn(lx, lz)) + safeYOff;
    const ry = safeVal(heightFn(rx, rz)) + safeYOff;
    const cy = safeVal(heightFn(cx, cz)) + safeYOff;
    const edgeL = Math.max(ly, cy - 0.08);
    const edgeR = Math.max(ry, cy - 0.08);
    const vIdx = i * 2;
    positions[vIdx * 3] = lx;
    positions[vIdx * 3 + 1] = edgeL;
    positions[vIdx * 3 + 2] = lz;
    positions[(vIdx + 1) * 3] = rx;
    positions[(vIdx + 1) * 3 + 1] = edgeR;
    positions[(vIdx + 1) * 3 + 2] = rz;
    uvs[vIdx * 2] = 0;
    uvs[vIdx * 2 + 1] = distAcc * 0.15;
    uvs[(vIdx + 1) * 2] = 1;
    uvs[(vIdx + 1) * 2 + 1] = distAcc * 0.15;
    if (i < count - 1) {
      const a = vIdx;
      const b = vIdx + 1;
      const c = vIdx + 2;
      const d = vIdx + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
function interpRoadSample(
  samples: Array<{ x: number; z: number; tx: number; tz: number; s: number; curvature: number }>,
  targetS: number
): { x: number; z: number; tx: number; tz: number; s: number; curvature: number } {
  const n = samples.length;
  if (n === 0) return { x: 0, z: 0, tx: 0, tz: 1, s: 0, curvature: 0 };
  if (targetS <= samples[0].s) return samples[0];
  if (targetS >= samples[n - 1].s) return samples[n - 1];
  let lo = 0;
  let hi = n - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].s <= targetS) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const span = b.s - a.s;
  const f = span > 1e-6 ? Math.max(0, Math.min(1, (targetS - a.s) / span)) : 0;
  const txR = a.tx + (b.tx - a.tx) * f;
  const tzR = a.tz + (b.tz - a.tz) * f;
  const tL = Math.hypot(txR, tzR) || 1;
  return {
    x: a.x + (b.x - a.x) * f,
    z: a.z + (b.z - a.z) * f,
    tx: txR / tL,
    tz: tzR / tL,
    s: targetS,
    curvature: a.curvature + (b.curvature - a.curvature) * f,
  };
}
function sliceRoadSamples(
  samples: Array<{ x: number; z: number; tx: number; tz: number; s: number; curvature: number }>,
  sStart: number,
  sEnd: number
): Array<{ x: number; z: number; tx: number; tz: number; s: number; curvature: number }> {
  if (samples.length < 2 || sEnd <= sStart + 0.05) return [];
  const out = [interpRoadSample(samples, sStart)];
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    if (p.s > sStart + 0.05 && p.s < sEnd - 0.05) out.push(p);
  }
  out.push(interpRoadSample(samples, sEnd));
  return out;
}
function buildRibbonFromEdgeSamples(
  samples: Array<{ x: number; z: number; tx: number; tz: number; s: number; curvature: number }>,
  width: number,
  yOffset: number,
  lateralShift = 0,
  heightFn: (x: number, z: number) => number = getRoadSurfaceHeight
): THREE.BufferGeometry {
  const safeVal = (v: number, fallback = 0) => (Number.isFinite(v) ? v : fallback);
  const count = samples.length;
  if (count < 2) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(0), 2));
    return empty;
  }
  const positions = new Float32Array(count * 2 * 3);
  const uvs = new Float32Array(count * 2 * 2);
  const indices: number[] = [];
  const halfW = safeVal(width, 1) * 0.5;
  const safeYOff = safeVal(yOffset, 0);
  const safeShift = safeVal(lateralShift, 0);
  let distAcc = 0;
  for (let i = 0; i < count; i++) {
    const cur = samples[i];
    const prev = samples[Math.max(0, i - 1)];
    if (i > 0) distAcc += Math.hypot(cur.x - prev.x, cur.z - prev.z);
    const nx = cur.tz;
    const nz = -cur.tx;
    const cx = cur.x + nx * safeShift;
    const cz = cur.z + nz * safeShift;
    const lx = cx - nx * halfW;
    const lz = cz - nz * halfW;
    const rx = cx + nx * halfW;
    const rz = cz + nz * halfW;
    const ly = safeVal(heightFn(lx, lz)) + safeYOff;
    const ry = safeVal(heightFn(rx, rz)) + safeYOff;
    const cy = safeVal(heightFn(cx, cz)) + safeYOff;
    const edgeL = Math.max(ly, cy - 0.05);
    const edgeR = Math.max(ry, cy - 0.05);
    const vIdx = i * 2;
    positions[vIdx * 3] = lx;
    positions[vIdx * 3 + 1] = edgeL;
    positions[vIdx * 3 + 2] = lz;
    positions[(vIdx + 1) * 3] = rx;
    positions[(vIdx + 1) * 3 + 1] = edgeR;
    positions[(vIdx + 1) * 3 + 2] = rz;
    uvs[vIdx * 2] = 0;
    uvs[vIdx * 2 + 1] = distAcc * 0.15;
    uvs[(vIdx + 1) * 2] = 1;
    uvs[(vIdx + 1) * 2 + 1] = distAcc * 0.15;
    if (i < count - 1) {
      const a = vIdx;
      const b = vIdx + 1;
      const c = vIdx + 2;
      const d = vIdx + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
function buildTerrainJunctionApron(
  cx: number,
  cz: number,
  radius: number,
  yOffset: number,
  segments = 18
): THREE.BufferGeometry {
  const safeVal = (v: number, fallback = 0) => (Number.isFinite(v) ? v : fallback);
  const scx = safeVal(cx);
  const scz = safeVal(cz);
  const srad = Math.max(0.1, safeVal(radius, 1));
  const syOff = safeVal(yOffset);
  const positions = new Float32Array((segments + 1) * 3);
  const uvs = new Float32Array((segments + 1) * 2);
  const indices: number[] = [];
  const cy = safeVal(getRoadSurfaceHeight(scx, scz)) + syOff;
  positions[0] = scx;
  positions[1] = cy;
  positions[2] = scz;
  uvs[0] = 0.5;
  uvs[1] = 0.5;
  for (let i = 0; i < segments; i++) {
    const ang = (i / segments) * Math.PI * 2;
    const vx = scx + Math.cos(ang) * srad;
    const vz = scz + Math.sin(ang) * srad;
    const vy = Math.max(safeVal(getRoadSurfaceHeight(vx, vz)) + syOff, cy - 0.12);
    const vIdx = i + 1;
    positions[vIdx * 3] = vx;
    positions[vIdx * 3 + 1] = vy;
    positions[vIdx * 3 + 2] = vz;
    uvs[vIdx * 2] = 0.5 + Math.cos(ang) * 0.5;
    uvs[vIdx * 2 + 1] = 0.5 + Math.sin(ang) * 0.5;
  }
  for (let i = 0; i < segments; i++) {
    const curr = i + 1;
    const next = i === segments - 1 ? 1 : i + 2;
    indices.push(0, next, curr);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
function mergeGeometriesSimple(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIdx = 0;
  let hasUv = true;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
    if (!g.attributes.uv) hasUv = false;
  }
  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = hasUv ? new Float32Array(totalVerts * 2) : null;
  const idx = new Uint32Array(totalIdx);
  let vOff = 0;
  let iOff = 0;
  for (const g of geos) {
    const pAttr = g.attributes.position;
    const nAttr = g.attributes.normal;
    const uAttr = g.attributes.uv;
    pos.set(pAttr.array as Float32Array, vOff * 3);
    if (nAttr) norm.set(nAttr.array as Float32Array, vOff * 3);
    if (uv && uAttr) uv.set(uAttr.array as Float32Array, vOff * 2);
    if (g.index) {
      const srcIdx = g.index.array;
      for (let k = 0; k < srcIdx.length; k++) {idx[iOff + k] = srcIdx[k] + vOff;}
      iOff += srcIdx.length;
    } else {for (let k = 0; k < pAttr.count; k++) {idx[iOff + k] = vOff + k;} iOff += pAttr.count;}
    vOff += pAttr.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
  if (uv) merged.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  merged.setIndex(new THREE.BufferAttribute(idx, 1));
  return merged;
}
interface PBRTexSet {
  map: THREE.Texture | null;
  normalMap: THREE.DataTexture | null;
  roughnessMap?: THREE.DataTexture | null;
}
function buildRoughnessDataTex(values: Float32Array, size: number): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const v = Math.max(0, Math.min(255, Math.round(values[i] * 255)));
    const idx = i * 4;
    data[idx + 0] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
function buildNormalDataTex(heights: Float32Array, size: number, strength = 2.6): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      // 3x3 Sobel kernel for crisp, anti-aliased tangent-space normal maps
      const tl = heights[ym * size + xm];
      const t = heights[ym * size + x];
      const tr = heights[ym * size + xp];
      const l = heights[y * size + xm];
      const r = heights[y * size + xp];
      const bl = heights[yp * size + xm];
      const b = heights[yp * size + x];
      const br = heights[yp * size + xp];
      const dx = (tl + 2.0 * l + bl) - (tr + 2.0 * r + br);
      const dy = (tl + 2.0 * t + tr) - (bl + 2.0 * b + br);
      const nx = dx * strength * 0.28;
      const ny = dy * strength * 0.28;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      const idx = (y * size + x) * 4;
      data[idx + 0] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
function finalizeAlbedoTex(c: HTMLCanvasElement, anisotropy = 8): THREE.Texture {
  return canvasToSafeDataTexture(c, {
    isLinear: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
    anisotropy,
  });
}
let _realisticTerrainPBR: PBRTexSet | null = null;
function getRealisticTerrainPBR(): PBRTexSet {
  if (_realisticTerrainPBR) return _realisticTerrainPBR;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const rng = mulberry32(417923);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const coarse = Math.sin(x * 0.049 + y * 0.037) * 0.28 + Math.cos(x * 0.098 - y * 0.086) * 0.22 + (rng() - 0.5) * 0.45;
      heights[y * size + x] = coarse;
      rough[y * size + x] = Math.max(0.76, Math.min(0.98, 0.91 - coarse * 0.12));
    }
  }
  if (ctx) {
    ctx.fillStyle = "#e6ebdf";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 280; i++) {
      const px = rng() * size;
      const py = rng() * size;
      const rad = 10 + rng() * 28;
      const roll = rng();
      ctx.fillStyle = roll < 0.36 ? "rgba(255, 255, 245, 0.22)" : roll < 0.72 ? "rgba(116, 134, 102, 0.24)" : "rgba(154, 118, 92, 0.18)";
      ctx.beginPath();
      ctx.ellipse(px, py, rad, rad * (0.55 + rng() * 0.45), rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 1900; i++) {
      const gx = rng() * size;
      const gy = rng() * size;
      const len = 4 + rng() * 9;
      const tilt = (rng() - 0.5) * 7;
      ctx.strokeStyle = rng() > 0.45 ? "rgba(62, 86, 52, 0.30)" : "rgba(220, 232, 198, 0.32)";
      ctx.lineWidth = 0.8 + rng() * 0.9;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + tilt, gy - len);
      ctx.stroke();
      const ix = Math.floor(((gx % size) + size) % size);
      const iy = Math.floor(((gy % size) + size) % size);
      heights[iy * size + ix] += 0.32;
    }
    for (let i = 0; i < 1100; i++) {
      const px = rng() * size;
      const py = rng() * size;
      const r = 1 + rng() * 2.4;
      ctx.fillStyle = rng() > 0.48 ? "rgba(96, 72, 54, 0.24)" : "rgba(244, 240, 224, 0.24)";
      ctx.fillRect(px, py, r, r);
      const ix = Math.floor(((px % size) + size) % size);
      const iy = Math.floor(((py % size) + size) % size);
      heights[iy * size + ix] += 0.22;
      rough[iy * size + ix] = 0.72;
    }
  }
  _realisticTerrainPBR = {map: finalizeAlbedoTex(c, 8), normalMap: buildNormalDataTex(heights, size, 2.2), roughnessMap: buildRoughnessDataTex(rough, size),};
  return _realisticTerrainPBR;
}
let _realisticAsphaltPBR: PBRTexSet | null = null;
function getRealisticAsphaltPBR(): PBRTexSet {
  if (_realisticAsphaltPBR) return _realisticAsphaltPBR;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  const puddleDepression = new Float32Array(size * size);
  const rng = mulberry32(90210);
  if (ctx) {
    ctx.fillStyle = "#343941";
    ctx.fillRect(0, 0, size, size);
    const laneGradL = ctx.createLinearGradient(size * 0.12, 0, size * 0.44, 0);
    laneGradL.addColorStop(0, "rgba(14, 16, 20, 0)");
    laneGradL.addColorStop(0.5, "rgba(14, 16, 20, 0.48)");
    laneGradL.addColorStop(1, "rgba(14, 16, 20, 0)");
    ctx.fillStyle = laneGradL;
    ctx.fillRect(size * 0.12, 0, size * 0.32, size);
    const laneGradR = ctx.createLinearGradient(size * 0.56, 0, size * 0.88, 0);
    laneGradR.addColorStop(0, "rgba(14, 16, 20, 0)");
    laneGradR.addColorStop(0.5, "rgba(14, 16, 20, 0.48)");
    laneGradR.addColorStop(1, "rgba(14, 16, 20, 0)");
    ctx.fillStyle = laneGradR;
    ctx.fillRect(size * 0.56, 0, size * 0.32, size);
    const edgeL = ctx.createLinearGradient(0, 0, size * 0.12, 0);
    edgeL.addColorStop(0, "rgba(86, 68, 52, 0.50)");
    edgeL.addColorStop(1, "rgba(86, 68, 52, 0)");
    ctx.fillStyle = edgeL;
    ctx.fillRect(0, 0, size * 0.12, size);
    const edgeR = ctx.createLinearGradient(size * 0.88, 0, size, 0);
    edgeR.addColorStop(0, "rgba(86, 68, 52, 0)");
    edgeR.addColorStop(1, "rgba(86, 68, 52, 0.50)");
    ctx.fillStyle = edgeR;
    ctx.fillRect(size * 0.88, 0, size * 0.12, size);
    // Subtle tar patches and low puddle depressions that gleam when wet
    for (let i = 0; i < 18; i++) {
      const px = rng() * size;
      const py = rng() * size;
      const rx = 10 + rng() * 24;
      const ry = 8 + rng() * 18;
      ctx.fillStyle = "rgba(10, 12, 16, 0.34)";
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      const x0 = Math.max(0, Math.floor(px - rx));
      const x1 = Math.min(size - 1, Math.ceil(px + rx));
      const y0 = Math.max(0, Math.floor(py - ry));
      const y1 = Math.min(size - 1, Math.ceil(py + ry));
      for (let yy = y0; yy <= y1; yy++) {
        for (let xx = x0; xx <= x1; xx++) {
          const d = Math.hypot((xx - px) / rx, (yy - py) / ry);
          if (d < 1.0) {
            const w = (1 - d) * (1 - d);
            puddleDepression[yy * size + xx] = Math.max(puddleDepression[yy * size + xx], w);
            heights[yy * size + xx] -= w * 0.24;
          }
        }
      }
    }
    for (let i = 0; i < 18000; i++) {
      const px = Math.floor(rng() * size);
      const py = Math.floor(rng() * size);
      const sz = rng() < 0.78 ? 1.3 : 2.2;
      const roll = rng();
      if (roll < 0.44) {ctx.fillStyle = "rgba(16, 18, 22, 0.65)"; heights[py * size + px] -= 0.38;} else if (roll < 0.82) {ctx.fillStyle = "rgba(88, 92, 100, 0.36)"; heights[py * size + px] += 0.36;} else {ctx.fillStyle = "rgba(136, 140, 148, 0.24)"; heights[py * size + px] += 0.50;}
      ctx.fillRect(px, py, sz, sz);
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 32; i++) {
      let cx = rng() * size;
      let cy = rng() * size;
      ctx.strokeStyle = "rgba(10, 12, 15, 0.76)";
      ctx.lineWidth = 1.0 + rng() * 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        const nx = cx + (rng() - 0.5) * 26;
        const ny = cy + (rng() - 0.5) * 32;
        ctx.lineTo(nx, ny);
        for (let st = 0; st <= 6; st++) {
          const ix = ((Math.floor(cx + (nx - cx) * (st / 6)) % size) + size) % size;
          const iy = ((Math.floor(cy + (ny - cy) * (st / 6)) % size) + size) % size;
          heights[iy * size + ix] -= 0.65;
        }
        cx = nx;
        cy = ny;
      }
      ctx.stroke();
    }
  }
  const rough = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Polished tire ruts + micro-puddle depressions catch crisp sky/lamp speculars
      const rutL = Math.exp(-Math.pow((u - 0.28) / 0.11, 2));
      const rutR = Math.exp(-Math.pow((u - 0.72) / 0.11, 2));
      const shoulder = u < 0.12 || u > 0.88 ? 0.08 : 0;
      const h = heights[y * size + x];
      const pd = puddleDepression[y * size + x];
      rough[y * size + x] = Math.max(0.32, Math.min(0.98, 0.86 - (rutL + rutR) * 0.20 - pd * 0.34 + shoulder + h * 0.09));
    }
  }
  _realisticAsphaltPBR = {map: finalizeAlbedoTex(c, 8), normalMap: buildNormalDataTex(heights, size, 2.5), roughnessMap: buildRoughnessDataTex(rough, size),};
  return _realisticAsphaltPBR;
}
let _realisticConcretePBR: PBRTexSet | null = null;
function getRealisticConcreteCurbPBR(): PBRTexSet {
  if (_realisticConcretePBR) return _realisticConcretePBR;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const rng = mulberry32(31415);
  if (ctx) {
    ctx.fillStyle = "#7c828b";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4800; i++) {
      const px = Math.floor(rng() * size);
      const py = Math.floor(rng() * size);
      ctx.fillStyle = rng() > 0.5 ? "rgba(170, 174, 180, 0.24)" : "rgba(40, 44, 50, 0.38)";
      ctx.fillRect(px, py, 1.5, 1.5);
      heights[py * size + px] = (rng() - 0.5) * 0.48;
    }
    for (let i = 0; i < 14; i++) {ctx.fillStyle = "rgba(38, 32, 26, 0.24)"; ctx.fillRect(rng() * size, rng() * size, 12 + rng() * 26, 4 + rng() * 12);}
    ctx.strokeStyle = "rgba(24, 27, 32, 0.56)";
    ctx.lineWidth = 1.6;
    for (let y = 64; y < size; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      for (let x = 0; x < size; x++) heights[y * size + x] -= 0.52;
    }
    ctx.strokeStyle = "rgba(210, 215, 224, 0.22)";
    ctx.lineWidth = 1.0;
    for (let x = 128; x < size; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
      for (let y = 0; y < size; y++) heights[y * size + x] -= 0.32;
    }
  }
  for (let y = 0; y < size; y++) {
    const seam = y % 64 === 0 ? 0.12 : 0;
    for (let x = 0; x < size; x++) {
      rough[y * size + x] = Math.max(0.62, Math.min(0.98, 0.84 + seam - heights[y * size + x] * 0.16));
    }
  }
  _realisticConcretePBR = {map: finalizeAlbedoTex(c, 8), normalMap: buildNormalDataTex(heights, size, 2.0), roughnessMap: buildRoughnessDataTex(rough, size),};
  return _realisticConcretePBR;
}
let _realisticRockPBR: PBRTexSet | null = null;
function getRealisticRockPBR(): PBRTexSet {
  if (_realisticRockPBR) return _realisticRockPBR;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const rng = mulberry32(78945);
  if (ctx) {
    ctx.fillStyle = "#b8a89a";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 110; i++) {ctx.fillStyle = rng() > 0.5 ? "rgba(130, 88, 64, 0.30)" : "rgba(218, 206, 192, 0.26)"; ctx.fillRect(rng() * size, rng() * size, 12 + rng() * 34, 6 + rng() * 14);}
    for (let i = 0; i < 5200; i++) {
      const px = Math.floor(rng() * size);
      const py = Math.floor(rng() * size);
      ctx.fillStyle = rng() > 0.5 ? "rgba(48, 36, 28, 0.32)" : "rgba(240, 232, 222, 0.24)";
      ctx.fillRect(px, py, 1.6, 1.6);
      heights[py * size + px] = Math.sin(px * 0.08 + py * 0.04) * 0.38 + (rng() - 0.5) * 0.58;
    }
    ctx.strokeStyle = "rgba(42, 30, 22, 0.42)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 24; i++) {
      let cx = rng() * size;
      let cy = rng() * size;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 4; s++) {
        cx += 10 + rng() * 18;
        cy += (rng() - 0.5) * 14;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
  }
  for (let i = 0; i < size * size; i++) {
    rough[i] = Math.max(0.68, Math.min(0.98, 0.88 - heights[i] * 0.14));
  }
  _realisticRockPBR = {map: finalizeAlbedoTex(c, 8), normalMap: buildNormalDataTex(heights, size, 2.7), roughnessMap: buildRoughnessDataTex(rough, size),};
  return _realisticRockPBR;
}
let _realisticWallPBR: PBRTexSet | null = null;
function getRealisticBuildingWallPBR(): PBRTexSet {
  if (_realisticWallPBR) return _realisticWallPBR;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  const rng = mulberry32(55119);
  if (ctx) {
    ctx.fillStyle = "#f2efe9";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 95; i++) {ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.24)" : "rgba(182,174,162,0.24)"; ctx.fillRect(rng() * size, rng() * size, 16 + rng() * 44, 10 + rng() * 26);}
    // Subtle vertical tropical rainwater weathering streaks beneath eaves
    for (let i = 0; i < 36; i++) {
      const sx = rng() * size;
      const sh = 24 + rng() * 72;
      const g = ctx.createLinearGradient(sx, 0, sx, sh);
      g.addColorStop(0, "rgba(78, 72, 66, 0.22)");
      g.addColorStop(1, "rgba(78, 72, 66, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(sx, 0, 2 + rng() * 4, sh);
    }
    for (let i = 0; i < 4600; i++) {
      const px = Math.floor(rng() * size);
      const py = Math.floor(rng() * size);
      ctx.fillStyle = rng() > 0.5 ? "rgba(120,115,108,0.18)" : "rgba(255,255,255,0.20)";
      ctx.fillRect(px, py, 1.4, 1.4);
      heights[py * size + px] = (rng() - 0.5) * 0.40;
    }
    ctx.strokeStyle = "rgba(72, 70, 66, 0.26)";
    ctx.lineWidth = 1.0;
    for (let y = 32; y < size; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      for (let x = 0; x < size; x++) heights[y * size + x] -= 0.34;
    }
  }
  const wallRough = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const seam = y % 32 === 0 ? 0.12 : 0;
    for (let x = 0; x < size; x++) {
      const h = heights[y * size + x];
      wallRough[y * size + x] = Math.max(0.68, Math.min(0.98, 0.84 + seam - h * 0.16));
    }
  }
  _realisticWallPBR = {map: finalizeAlbedoTex(c, 8), normalMap: buildNormalDataTex(heights, size, 1.65), roughnessMap: buildRoughnessDataTex(wallRough, size),};
  return _realisticWallPBR;
}
let _realisticRoofPBR: PBRTexSet | null = null;
function getRealisticRoofPBR(): PBRTexSet {
  if (_realisticRoofPBR) return _realisticRoofPBR;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  const roofRough = new Float32Array(size * size);
  const rng = mulberry32(66221);
  if (ctx) {
    ctx.fillStyle = "#ece9e2";
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 8) {
      ctx.fillStyle = (x / 8) % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(58,64,72,0.26)";
      ctx.fillRect(x, 0, 4, size);
      const ridge = (x / 8) % 2 === 0;
      for (let y = 0; y < size; y++) {
        heights[y * size + x] += Math.sin((x / 8) * Math.PI) * 0.62;
        for (let dx = 0; dx < 8 && x + dx < size; dx++) {
          // Corrugated aluzinc ridges catch crisp specular highlights; valleys stay rougher
          roofRough[y * size + x + dx] = ridge && dx < 4 ? 0.36 : 0.72;
        }
      }
    }
    // Horizontal sheet overlap seams
    ctx.strokeStyle = "rgba(38, 42, 48, 0.30)";
    ctx.lineWidth = 1.2;
    for (let y = 64; y < size; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      for (let x = 0; x < size; x++) heights[y * size + x] -= 0.42;
    }
    for (let i = 0; i < 1900; i++) {
      const rx = Math.floor(rng() * size);
      const ry = Math.floor(rng() * size);
      const isRust = rng() > 0.48;
      ctx.fillStyle = isRust ? "rgba(118, 82, 58, 0.20)" : "rgba(255, 255, 255, 0.16)";
      ctx.fillRect(rx, ry, 2, 2);
      if (isRust) roofRough[ry * size + rx] = 0.92;
    }
  }
  _realisticRoofPBR = {map: finalizeAlbedoTex(c, 8), normalMap: buildNormalDataTex(heights, size, 2.2), roughnessMap: buildRoughnessDataTex(roofRough, size),};
  return _realisticRoofPBR;
}
const ValleyTerrainMesh = memo(function ValleyTerrainMesh({ isNight }: { isNight: boolean }) {
  const terrainPBR = useMemo(() => getRealisticTerrainPBR(), []);
  const terrainGeo = useMemo(() => {
    const segX = 200;
    const segZ = 168;
    const geo = new THREE.PlaneGeometry(TERRAIN_SKIRT_W, TERRAIN_SKIRT_D, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const uvAttr = geo.attributes.uv;
    const colors = new Float32Array(pos.count * 3);
    const cols = segX + 1;
    const rows = segZ + 1;
    const stepX = TERRAIN_SKIRT_W / segX;
    const stepZ = TERRAIN_SKIRT_D / segZ;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getObuasiTerrainHeight(x, z));
      if (uvAttr) {uvAttr.setXY(i, x * 0.22, z * 0.22);}
    }
    const cForestDeep = new THREE.Color("#1f6e33");
    const cForestLush = new THREE.Color("#2f963d");
    const cValleyGrass = new THREE.Color("#48b84a");
    const cDryStrawGrass = new THREE.Color("#c2a844");
    const cUrbanPad = new THREE.Color("#b47448");
    const cUrbanCore = new THREE.Color("#9e623d");
    const cManicuredLawn = new THREE.Color("#3ec95c");
    const cManicuredLawnCore = new THREE.Color("#32b04d");
    const cTrampledEarth = new THREE.Color("#8c4d2c");
    const cWornPathDust = new THREE.Color("#c98852");
    const cLaterite = new THREE.Color("#d95929");
    const cPeakRock = new THREE.Color("#786557");
    const cWetland = new THREE.Color("#2e7d52");
    const cRiverbed = new THREE.Color("#1e5b6e");
    const cBeachDry = new THREE.Color("#f5d68c");
    const cBeachWet = new THREE.Color("#cc9449");
    const cLagoonFloor = new THREE.Color("#2bb5b8");
    const cOceanFloor = new THREE.Color("#145878");
    const tmp = new THREE.Color();
    const soilTmp = new THREE.Color();
    for (let rz = 0; rz < rows; rz++) {
      const rUp = Math.max(0, rz - 1);
      const rDn = Math.min(rows - 1, rz + 1);
      for (let cx = 0; cx < cols; cx++) {
        const i = rz * cols + cx;
        const cL = Math.max(0, cx - 1);
        const cR = Math.min(cols - 1, cx + 1);
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const yL = pos.getY(rz * cols + cL);
        const yR = pos.getY(rz * cols + cR);
        const yU = pos.getY(rUp * cols + cx);
        const yD = pos.getY(rDn * cols + cx);
        const dhdx = (yR - yL) / Math.max(0.5, (cR - cL) * stepX);
        const dhdz = (yD - yU) / Math.max(0.5, (rDn - rUp) * stepZ);
        const slope = Math.hypot(dhdx, dhdz);
        const convexity = y - (yL + yR + yU + yD) * 0.25;
        const wx = x + Math.sin(z * 0.045) * 7.5 + Math.cos(x * 0.031) * 4.5;
        const wz = z + Math.cos(x * 0.041) * 7.5 + Math.sin(z * 0.035) * 4.5;
        const nPatch = 0.5 + 0.5 * (Math.sin(wx * 0.052 + wz * 0.038) * 0.52 + Math.cos(wx * 0.11 - wz * 0.095) * 0.32 + Math.sin(wx * 0.24 + wz * 0.21) * 0.16);
        const n = 0.5 + 0.5 * (Math.sin(x * 0.065 + z * 0.042) * 0.45 + Math.cos(x * 0.14 - z * 0.11) * 0.35 + Math.sin(x * 0.29 + z * 0.23) * 0.20);
        const urban = getUrbanClusterAt(x, z);
        const streamD = getStreamDist(x, z);
        const qDist = Math.hypot(x - QUARRY_SITE.x, z - QUARRY_SITE.z);
        const coastD = getCoastSignedDist(x, z);
        if (coastD >= 0) {const depthT = Math.min(1, coastD / 26); tmp.copy(cLagoonFloor).lerp(cOceanFloor, depthT);} else if (coastD > -14 && !urban && streamD >= 0.8) {
          if (coastD > -3.4) {const wt = Math.max(0, (coastD + 3.4) / 3.4); tmp.copy(cBeachDry).lerp(cBeachWet, wt * 0.85);} else {tmp.copy(cBeachDry);}
          if (coastD < -8.8) {
            const grassMix = -(coastD + 8.8) / 5.2;
            tmp.lerp(cValleyGrass, Math.max(0, Math.min(1, grassMix)));
            const duneWear = Math.max(0, nPatch - 0.48) * 0.9;
            tmp.lerp(cWornPathDust, Math.min(0.45, duneWear));
          }
          tmp.offsetHSL(0, (n - 0.5) * 0.04, (n - 0.5) * 0.05);
        } else if (streamD < 0.8) {tmp.copy(cRiverbed).lerp(cWetland, Math.max(0, (streamD + 1.5) / 2.3));} else if (qDist < QUARRY_SITE.radius * 1.18) {
          const qt = Math.max(0, 1 - qDist / (QUARRY_SITE.radius * 1.18));
          tmp.copy(cLaterite).lerp(cPeakRock, 0.30 + qt * 0.40);
          tmp.offsetHSL(0, 0, (n - 0.5) * 0.07);
        } else {
          const turf = getEmpireTurfAt(x, z);
          const isTier4Turf = turf?.tier === 4;
          if (isTier4Turf) {
            tmp.copy(urban?.density === "core" ? cManicuredLawnCore : cManicuredLawn);
            const lawnWave = Math.sin(x * 0.14 + z * 0.14) * 0.018;
            tmp.offsetHSL(0, 0.04, lawnWave);
            if (coastD > -13) {const beachMix = Math.max(0, Math.min(1, (coastD + 13) / 7.5)); tmp.lerp(cBeachDry, beachMix * 0.72);}
          } else {
            if (urban) {
              tmp.copy(urban.density === "core" ? cUrbanCore : cUrbanPad);
              const lawnWave = Math.sin(x * 0.11 + z * 0.09) * 0.03;
              tmp.offsetHSL((n - 0.5) * 0.015, (n - 0.5) * 0.04, (n - 0.5) * 0.06 + lawnWave);
              if (coastD > -13) {const beachMix = Math.max(0, Math.min(1, (coastD + 13) / 7.5)); tmp.lerp(cBeachDry, beachMix * 0.85);}
            } else {
              tmp.copy(cValleyGrass).lerp(cForestLush, Math.min(1, y / 4.2));
              if (y > 4.2) {tmp.lerp(cForestDeep, Math.min(1, (y - 4.2) / 5.5));}
              if (streamD < 5.6) {tmp.lerp(cWetland, Math.max(0, 1 - streamD / 5.6) * 0.54);}
              tmp.offsetHSL(0, (n - 0.5) * 0.06, (n - 0.5) * 0.07);
            }
            const inSlum = isInDenseSlumPocket(x, z);
            const roadD = getNearestRoadDist(x, z).dist;
            const dirtD = getDirtRoadDist(x, z);
            const trailD = Math.min(getHunterTrailDist(x, z), getAccessTrailDist(x, z));
            const roadVergeWear = roadD < 2.8 ? Math.max(0, 1 - roadD / 2.8) * (0.55 + 0.44 * nPatch) : 0;
            const dirtVergeWear = dirtD < 2.4 ? Math.max(0, 1 - dirtD / 2.4) * (0.58 + 0.42 * nPatch) : 0;
            const footTrailWear = trailD < 2.0 ? Math.max(0, 1 - trailD / 2.0) * (0.68 + 0.32 * nPatch) : 0;
            let slumWalkWear = 0;
            if (inSlum) {slumWalkWear = 0.74 + 0.26 * nPatch;}
            let urbanWalkWear = 0;
            if (urban && !inSlum) {
              const tierBias = turf?.tier === 3 ? 0.34 : 0.52;
              const patchStr = Math.max(0, (nPatch - 0.28) / 0.72);
              urbanWalkWear = tierBias * (0.52 + 0.75 * patchStr);
            }
            const walkWear = Math.min(1, Math.max(slumWalkWear, urbanWalkWear, roadVergeWear, dirtVergeWear, footTrailWear));
            const slopeWear = slope > 0.18 ? Math.min(1, ((slope - 0.18) / 0.42) * (0.68 + 0.36 * nPatch)) : 0;
            const ridgeWear = y > 1.4 ? Math.min(0.9, Math.max(0, convexity * 2.2 + (y > 6.5 ? (y - 6.5) * 0.068 : 0)) * (0.45 + 0.55 * nPatch)) : 0;
            const bankWear = streamD < 2.55 ? Math.max(0, 1 - (streamD - 0.8) / 1.75) * (0.52 + 0.38 * nPatch) : 0;
            const naturalPatch = Math.max(0, (nPatch - 0.52) / 0.48);
            const dryClearingWear = naturalPatch * naturalPatch * (urban ? 0.46 : 0.78);
            const terrainWear = Math.min(1, Math.max(slopeWear, ridgeWear, bankWear, dryClearingWear));
            const totalErosion = Math.min(1, Math.max(walkWear, terrainWear));
            if (totalErosion > 0.06) {const dryMix = Math.min(1, totalErosion * 1.42); tmp.lerp(cDryStrawGrass, dryMix * 0.66);}
            if (walkWear > 0.20) {
              const footBare = Math.min(1, (walkWear - 0.20) / 0.56);
              soilTmp.copy(cWornPathDust).lerp(cTrampledEarth, 0.38 + n * 0.48);
              tmp.lerp(soilTmp, footBare * 0.92);
            }
            if (terrainWear > 0.24) {
              const natBare = Math.min(1, (terrainWear - 0.24) / 0.56);
              const rockMix = Math.max(0, Math.min(1, (slope - 0.32) / 0.46 + Math.max(0, (y - 9.5) / 7.0) * 0.55));
              soilTmp.copy(cLaterite).lerp(cPeakRock, rockMix);
              tmp.lerp(soilTmp, natBare * 0.88);
            }
          }
        }
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
    }
    if (uvAttr) uvAttr.needsUpdate = true;
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);
  useEffect(() => {return () => terrainGeo.dispose();}, [terrainGeo]);
  return (
    <mesh geometry={terrainGeo} receiveShadow>
      <meshToonMaterial vertexColors gradientMap={toonRamp()} map={terrainPBR.map} color={isNight ? "#9eb0c8" : "#ffffff"} />
    </mesh>
  );
});
const RoadsRailAndWater = memo(function RoadsRailAndWater({ isNight }: { isNight: boolean }) {
  const waterMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const primaryDeckMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const secondaryDeckMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const subroadDeckMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const primaryCurbMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const roadTextures = useMemo(() => {
    const asphaltPBR = getRealisticAsphaltPBR();
    const concretePBR = getRealisticConcreteCurbPBR();
    const rockPBR = getRealisticRockPBR();
    const oMaps = oceanSurfaceMaps();
    const oBase = oMaps.map;
    const oNorm = oMaps.normalMap;
    const tBase = turfSurfaceMaps().map;
    const ballastTex = rockPBR.map ? rockPBR.map.clone() : null;
    if (ballastTex) {ballastTex.repeat.set(1, 1.8); ballastTex.needsUpdate = true;}
    const streamTex = oBase ? oBase.clone() : null;
    if (streamTex) {streamTex.repeat.set(0.65, 1.15); streamTex.needsUpdate = true;}
    const streamNormal = oNorm ? oNorm.clone() : null;
    if (streamNormal) {streamNormal.repeat.set(1.1, 1.8); streamNormal.needsUpdate = true;}
    const pondTex = oBase ? oBase.clone() : null;
    if (pondTex) {pondTex.repeat.set(3, 2); pondTex.needsUpdate = true;}
    const pondNormal = oNorm ? oNorm.clone() : null;
    if (pondNormal) {pondNormal.repeat.set(4, 3); pondNormal.needsUpdate = true;}
    const pitchTex = tBase ? tBase.clone() : null;
    if (pitchTex) {pitchTex.repeat.set(2, 2); pitchTex.needsUpdate = true;}
    return {asphaltMap: asphaltPBR.map, asphaltNormal: asphaltPBR.normalMap, asphaltRoughness: asphaltPBR.roughnessMap, curbMap: concretePBR.map, curbNormal: concretePBR.normalMap, curbRoughness: concretePBR.roughnessMap, ballastTex, ballastNormal: rockPBR.normalMap, streamTex, streamNormal, pondTex, pondNormal, pitchTex,};
  }, []);
  useEffect(() => {
    return () => {
      roadTextures.ballastTex?.dispose();
      roadTextures.streamTex?.dispose();
      roadTextures.streamNormal?.dispose();
      roadTextures.pondTex?.dispose();
      roadTextures.pondNormal?.dispose();
      roadTextures.pitchTex?.dispose();
    };
  }, [roadTextures]);
  const roadGraph = useMemo(() => getCachedObuasiRoadGraph(), []);
  const junctionClearZones = useMemo(() => {
    const zones: Array<{ x: number; z: number; clearR: number }> = [];
    for (const node of roadGraph.nodes) {
      if (node.edges.length < 3) continue;
      let maxW = 3.2;
      for (const ref of node.edges) {const edge = roadGraph.edges[ref.edgeIdx]; if (edge && edge.width > maxW) maxW = edge.width;}
      const clearR = node.isRoundabout ? node.roundaboutOuterR + 1.4 : maxW * 0.65 + 2.4;
      zones.push({ x: node.x, z: node.z, clearR });
    }
    return zones;
  }, [roadGraph]);
  const geos = useMemo(() => {
    const primaryCurbList: THREE.BufferGeometry[] = [];
    const primaryDeckList: THREE.BufferGeometry[] = [];
    const secondaryBorderList: THREE.BufferGeometry[] = [];
    const secondaryDeckList: THREE.BufferGeometry[] = [];
    const subroadBorderList: THREE.BufferGeometry[] = [];
    const subroadDeckList: THREE.BufferGeometry[] = [];
    for (const edge of roadGraph.edges) {
      if (edge.tier === "primary") {
        primaryCurbList.push(buildRibbonFromEdgeSamples(edge.samples, edge.width + 1.45, 0.145));
        primaryDeckList.push(buildRibbonFromEdgeSamples(edge.samples, edge.width, 0.215));
      } else if (edge.tier === "secondary") {
        secondaryBorderList.push(buildRibbonFromEdgeSamples(edge.samples, edge.width + 0.85, 0.135));
        secondaryDeckList.push(buildRibbonFromEdgeSamples(edge.samples, edge.width, 0.188));
      } else if (edge.tier === "subroad") {
        subroadBorderList.push(buildRibbonFromEdgeSamples(edge.samples, edge.width + 0.56, 0.115));
        subroadDeckList.push(buildRibbonFromEdgeSamples(edge.samples, edge.width, 0.162));
      }
    }
    for (const node of roadGraph.nodes) {
      if (node.edges.length < 2) continue;
      let hasPrimary = false;
      let hasSecondary = false;
      let maxW = 3.0;
      for (const ref of node.edges) {
        const edge = roadGraph.edges[ref.edgeIdx];
        if (!edge) continue;
        if (edge.width > maxW) maxW = edge.width;
        if (edge.tier === "primary") hasPrimary = true; else if (edge.tier === "secondary") hasSecondary = true;
      }
      const isMultiWay = node.edges.length >= 3;
      const deckR = node.isRoundabout ? node.roundaboutOuterR : maxW * (isMultiWay ? 0.56 : 0.51) + (isMultiWay ? 0.42 : 0.14);
      const apronSegs = node.isRoundabout ? 32 : hasPrimary ? 22 : hasSecondary ? 18 : 16;
      if (hasPrimary) {primaryCurbList.push(buildTerrainJunctionApron(node.x, node.z, deckR + 0.72, 0.143, apronSegs)); primaryDeckList.push(buildTerrainJunctionApron(node.x, node.z, deckR, 0.217, apronSegs));} else if (hasSecondary) {secondaryBorderList.push(buildTerrainJunctionApron(node.x, node.z, deckR + 0.44, 0.133, apronSegs)); secondaryDeckList.push(buildTerrainJunctionApron(node.x, node.z, deckR, 0.190, apronSegs));} else {subroadBorderList.push(buildTerrainJunctionApron(node.x, node.z, deckR + 0.30, 0.113, apronSegs)); subroadDeckList.push(buildTerrainJunctionApron(node.x, node.z, deckR, 0.164, apronSegs));}
    }
    const primaryCurb = mergeGeometriesSimple(primaryCurbList);
    const primaryDeck = mergeGeometriesSimple(primaryDeckList);
    const edgeLineGeos: THREE.BufferGeometry[] = [];
    const solidCenterGeos: THREE.BufferGeometry[] = [];
    for (const edge of roadGraph.edges) {
      if (edge.tier !== "primary" && edge.tier !== "secondary") continue;
      const nodeA = roadGraph.nodes[edge.nodeA];
      const nodeB = roadGraph.nodes[edge.nodeB];
      const trimA = nodeA && nodeA.edges.length >= 3
        ? nodeA.isRoundabout
          ? Math.min(edge.length * 0.42, nodeA.roundaboutOuterR + 0.35)
          : Math.min(edge.length * 0.34, nodeA.maxCrossHalfWidth + 0.35)
        : 0;
      const trimB = nodeB && nodeB.edges.length >= 3
        ? nodeB.isRoundabout
          ? Math.min(edge.length * 0.42, nodeB.roundaboutOuterR + 0.35)
          : Math.min(edge.length * 0.34, nodeB.maxCrossHalfWidth + 0.35)
        : 0;
      if (edge.length <= trimA + trimB + 2.2) continue;
      const isPrimary = edge.tier === "primary";
      const edgeYOff = isPrimary ? 0.232 : 0.204;
      const edgeLineW = isPrimary ? 0.16 : 0.11;
      const trimmedSamples = sliceRoadSamples(edge.samples, trimA, edge.length - trimB);
      if (trimmedSamples.length >= 2) {
        edgeLineGeos.push(
          buildRibbonFromEdgeSamples(trimmedSamples, edgeLineW, edgeYOff, -edge.width * 0.44),
          buildRibbonFromEdgeSamples(trimmedSamples, edgeLineW, edgeYOff, edge.width * 0.44)
        );
      }
      const stopClearA = nodeA && nodeA.edges.length >= 3 ? (nodeA.isControlled ? getApproachStopLineDist(nodeA, edge) + 0.65 : trimA + 0.6) : 0;
      const stopClearB = nodeB && nodeB.edges.length >= 3 ? (nodeB.isControlled ? getApproachStopLineDist(nodeB, edge) + 0.65 : trimB + 0.6) : 0;
      if (edge.length <= stopClearA + stopClearB + 2.0) continue;
      const solidStartA = stopClearA;
      const solidEndA = nodeA && nodeA.edges.length >= 3 ? Math.min(edge.length - stopClearB, stopClearA + 7.2) : 0;
      const solidEndB = edge.length - stopClearB;
      const solidStartB = nodeB && nodeB.edges.length >= 3 ? Math.max(stopClearA, solidEndB - 7.2) : edge.length;
      const centerYOff = isPrimary ? 0.239 : 0.211;
      const centerW = isPrimary ? 0.18 : 0.13;
      const addSolidRun = (s0: number, s1: number) => {
        if (s1 - s0 < 2.4) return;
        const sliced = sliceRoadSamples(edge.samples, s0, s1);
        if (sliced.length >= 2) solidCenterGeos.push(buildRibbonFromEdgeSamples(sliced, centerW, centerYOff, 0));
      };
      let runStart: number | null = null;
      let lastValidS = 0;
      for (const s of edge.samples) {
        if (s.s < stopClearA || s.s > edge.length - stopClearB) {
          if (runStart !== null) { addSolidRun(runStart, lastValidS); runStart = null; }
          continue;
        }
        const railD = getRailDist(s.x, s.z);
        if (railD < 2.4) {
          if (runStart !== null) { addSolidRun(runStart, lastValidS); runStart = null; }
          continue;
        }
        const nearJuncA = solidEndA > solidStartA && s.s >= solidStartA && s.s <= solidEndA;
        const nearJuncB = solidEndB > solidStartB && s.s >= solidStartB && s.s <= solidEndB;
        const isBarrier = nearJuncA || nearJuncB || s.curvature > 0.11 || railD < 6.8;
        if (isBarrier) {
          if (runStart === null) runStart = s.s;
          lastValidS = s.s;
        } else if (runStart !== null) {
          addSolidRun(runStart, lastValidS);
          runStart = null;
        }
      }
      if (runStart !== null) addSolidRun(runStart, lastValidS);
    }
    const primaryEdgeLines = edgeLineGeos.length > 0 ? mergeGeometriesSimple(edgeLineGeos) : new THREE.BufferGeometry();
    const solidCenterLines = solidCenterGeos.length > 0 ? mergeGeometriesSimple(solidCenterGeos) : new THREE.BufferGeometry();
    const secondaryBorder = mergeGeometriesSimple(secondaryBorderList);
    const secondaryDeck = mergeGeometriesSimple(secondaryDeckList);
    const subroadBorder = mergeGeometriesSimple(subroadBorderList);
    const subroadDeck = mergeGeometriesSimple(subroadDeckList);
    const railBallast = buildTerrainRibbon(RAILWAY_PATH.points, RAILWAY_PATH.width, 0.155, 1.5, 0, getRailSurfaceHeight);
    const railLeft = buildTerrainRibbon(RAILWAY_PATH.points, 0.24, 0.30, 1.5, -0.82, getRailSurfaceHeight);
    const railRight = buildTerrainRibbon(RAILWAY_PATH.points, 0.24, 0.30, 1.5, 0.82, getRailSurfaceHeight);
    const railSteel = mergeGeometriesSimple([railLeft, railRight]);
    const streams = mergeGeometriesSimple(
      STREAM_PATHS.map((s, sIdx) => buildTerrainRibbon(s.points, s.width, sIdx * 0.006, 1.8, 0, getStreamWaterSurfaceY))
    );
    const crossingParts: THREE.BufferGeometry[] = [];
    const bridgeParts: THREE.BufferGeometry[] = [];
    const railCrossSamples = samplePolyline(RAILWAY_PATH.points, 1.4);
    const exactCrossings = getRailwayCrossings();
    for (const cross of exactCrossings) {
      const cy = getRoadSurfaceHeight(cross.x, cross.z) + 0.195;
      const sinAng = Math.max(0.62, Math.abs(Math.sin(cross.roadYaw - cross.yaw)));
      const deckSpanAlongRail = (cross.roadWidth + 0.85) / sinAng;
      if (cross.isDirt) {
        crossingParts.push(
          makeUrbanColoredBoxGeo(0, 0.025, 0, 3.6, 0.08, deckSpanAlongRail, "#6b4f35", cross.x, cy, cross.z, cross.yaw),
          makeUrbanColoredBoxGeo(0, 0.045, 0, 1.48, 0.055, deckSpanAlongRail * 0.96, "#856243", cross.x, cy, cross.z, cross.yaw)
        );
      } else {
        crossingParts.push(
          makeUrbanColoredBoxGeo(0, 0.025, 0, 3.9, 0.09, deckSpanAlongRail, "#334155", cross.x, cy, cross.z, cross.yaw),
          makeUrbanColoredBoxGeo(0, 0.045, 0, 1.48, 0.06, deckSpanAlongRail * 0.96, "#475569", cross.x, cy, cross.z, cross.yaw),
          makeUrbanColoredBoxGeo(-2.12, 0.04, 0, 0.28, 0.10, deckSpanAlongRail * 0.94, "#facc15", cross.x, cy, cross.z, cross.yaw),
          makeUrbanColoredBoxGeo(2.12, 0.04, 0, 0.28, 0.10, deckSpanAlongRail * 0.94, "#facc15", cross.x, cy, cross.z, cross.yaw)
        );
      }
    }
    // Exact engineered bridges rendered with normal depth testing (no polygonOffset bleed over road asphalt)
    const allBridges = getStreamCrossings();
    for (const br of allBridges) {
      if (br.kind === "access" || br.kind === "trail") continue;
      const bedY = Math.min(getObuasiTerrainHeight(br.x, br.z), br.waterY - 0.35);
      const surfaceY =
        br.deckY +
        (br.kind === "primary"
          ? 0.215
          : br.kind === "secondary"
            ? 0.188
            : br.kind === "subroad"
              ? 0.162
              : br.kind === "rail"
                ? 0.155
                : 0.145);
      const halfSpan = br.spanLength * 0.5;
      const halfDeckW = br.deckWidth * 0.5;
      const pierH = Math.max(0.95, surfaceY - (bedY - 0.55));
      const pierCenterY = -pierH * 0.5 - 0.24;
      const abutmentZ = halfSpan * 0.72;
      if (br.kind === "rail") {
        // Steel plate-girder railway bridge with vertical web stiffeners & chamfered pier capitals
        bridgeParts.push(
          makeUrbanColoredBoxGeo(0, -0.22, 0, br.deckWidth, 0.28, br.spanLength, "#475569", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(-halfDeckW + 0.16, 0.34, 0, 0.24, 0.84, br.spanLength + 0.3, "#334155", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(halfDeckW - 0.16, 0.34, 0, 0.24, 0.84, br.spanLength + 0.3, "#334155", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(-halfDeckW + 0.16, 0.78, 0, 0.30, 0.09, br.spanLength + 0.4, "#64748b", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(halfDeckW - 0.16, 0.78, 0, 0.30, 0.09, br.spanLength + 0.4, "#64748b", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(0, -0.34, -abutmentZ, br.deckWidth * 1.02, 0.22, 1.06, "#94a3b8", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(0, -0.34, abutmentZ, br.deckWidth * 1.02, 0.22, 1.06, "#94a3b8", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(0, pierCenterY, -abutmentZ, br.deckWidth * 0.94, pierH, 0.88, "#64748b", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(0, pierCenterY, abutmentZ, br.deckWidth * 0.94, pierH, 0.88, "#64748b", br.x, surfaceY, br.z, br.yaw)
        );
        // Steel plate-girder web stiffener ribs
        const ribCount = Math.max(3, Math.floor(br.spanLength / 2.2));
        for (let r = 0; r <= ribCount; r++) {
          const rz = -halfSpan + (r / ribCount) * br.spanLength;
          bridgeParts.push(
            makeUrbanColoredBoxGeo(-halfDeckW + 0.04, 0.34, rz, 0.10, 0.78, 0.14, "#475569", br.x, surfaceY, br.z, br.yaw),
            makeUrbanColoredBoxGeo(halfDeckW - 0.04, 0.34, rz, 0.10, 0.78, 0.14, "#475569", br.x, surfaceY, br.z, br.yaw)
          );
        }
      } else if (br.kind === "dirt") {
        // Rural culvert bridge with deck strictly underneath dirt track ribbon
        bridgeParts.push(
          makeUrbanColoredBoxGeo(0, -0.21, 0, br.deckWidth, 0.26, br.spanLength, "#64748b", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(-halfDeckW + 0.12, 0.18, 0, 0.18, 0.36, br.spanLength, "#94a3b8", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(halfDeckW - 0.12, 0.18, 0, 0.18, 0.36, br.spanLength, "#94a3b8", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(-halfDeckW * 0.78, pierCenterY, -abutmentZ, 0.44, pierH, 0.62, "#475569", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(halfDeckW * 0.78, pierCenterY, -abutmentZ, 0.44, pierH, 0.62, "#475569", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(-halfDeckW * 0.78, pierCenterY, abutmentZ, 0.44, pierH, 0.62, "#475569", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(halfDeckW * 0.78, pierCenterY, abutmentZ, 0.44, pierH, 0.62, "#475569", br.x, surfaceY, br.z, br.yaw)
        );
      } else {
        // Paved road bridge: structural girder sits cleanly BELOW asphalt deck so road & lane markings flow unobstructed across
        const walkCenter = br.corridorWidth * 0.5 + br.walkwayWidth * 0.5 + 0.06;
        const parapetX = halfDeckW - 0.10;
        bridgeParts.push(
          // Structural bridge girder slab strictly beneath asphalt (top at surfaceY - 0.065)
          makeUrbanColoredBoxGeo(0, -0.235, 0, br.deckWidth, 0.34, br.spanLength, "#475569", br.x, surfaceY, br.z, br.yaw),
          // Underside longitudinal steel I-beam fascia ribs
          makeUrbanColoredBoxGeo(-halfDeckW + 0.18, -0.46, 0, 0.24, 0.22, br.spanLength * 0.92, "#334155", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(halfDeckW - 0.18, -0.46, 0, 0.24, 0.22, br.spanLength * 0.92, "#334155", br.x, surfaceY, br.z, br.yaw),
          // Raised stone/concrete pedestrian walkways flanking the asphalt road
          makeUrbanColoredBoxGeo(-walkCenter, 0.04, 0, br.walkwayWidth, 0.16, br.spanLength + 0.25, "#94a3b8", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(walkCenter, 0.04, 0, br.walkwayWidth, 0.16, br.spanLength + 0.25, "#94a3b8", br.x, surfaceY, br.z, br.yaw),
          // Sleek low parapet walls & beveled top guardrails
          makeUrbanColoredBoxGeo(-parapetX, 0.28, 0, 0.18, 0.42, br.spanLength + 0.15, "#64748b", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(parapetX, 0.28, 0, 0.18, 0.42, br.spanLength + 0.15, "#64748b", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(-parapetX, 0.52, 0, 0.22, 0.09, br.spanLength + 0.22, "#cbd5e1", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(parapetX, 0.52, 0, 0.22, 0.09, br.spanLength + 0.22, "#cbd5e1", br.x, surfaceY, br.z, br.yaw),
          // Architectural pier capitals / collar moldings under girder
          makeUrbanColoredBoxGeo(-halfDeckW * 0.78, -0.42, -abutmentZ, 0.68, 0.20, 0.94, "#94a3b8", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(halfDeckW * 0.78, -0.42, -abutmentZ, 0.68, 0.20, 0.94, "#94a3b8", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(-halfDeckW * 0.78, -0.42, abutmentZ, 0.68, 0.20, 0.94, "#94a3b8", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(halfDeckW * 0.78, -0.42, abutmentZ, 0.68, 0.20, 0.94, "#94a3b8", br.x, surfaceY, br.z, br.yaw),
          // High-visibility end bollards
          makeUrbanColoredBoxGeo(-parapetX, 0.44, -halfSpan, 0.24, 0.62, 0.24, "#eab308", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(parapetX, 0.44, -halfSpan, 0.24, 0.62, 0.24, "#eab308", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(-parapetX, 0.44, halfSpan, 0.24, 0.62, 0.24, "#eab308", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(parapetX, 0.44, halfSpan, 0.24, 0.62, 0.24, "#eab308", br.x, surfaceY, br.z, br.yaw),
          // Concrete abutment & bank piers seated cleanly into riverbed
          makeUrbanColoredBoxGeo(-halfDeckW * 0.78, pierCenterY, -abutmentZ, 0.52, pierH, 0.78, "#475569", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(halfDeckW * 0.78, pierCenterY, -abutmentZ, 0.52, pierH, 0.78, "#475569", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(-halfDeckW * 0.78, pierCenterY, abutmentZ, 0.52, pierH, 0.78, "#475569", br.x, surfaceY, br.z, br.yaw),
          makeUrbanColoredBoxGeo(halfDeckW * 0.78, pierCenterY, abutmentZ, 0.52, pierH, 0.78, "#475569", br.x, surfaceY, br.z, br.yaw)
        );
        // Sculpted curved spandrel arch segments under deck & balustrade stanchion posts
        const postCount = Math.max(2, Math.floor(br.spanLength / 2.6));
        for (let p = 1; p < postCount; p++) {
          const pz = -halfSpan + (p / postCount) * br.spanLength;
          const tArch = Math.abs((p / postCount) - 0.5) * 2.0; // 0 at midspan, 1 at abutments
          const spandrelDrop = 0.24 + tArch * tArch * 0.42;
          bridgeParts.push(
            makeUrbanColoredBoxGeo(-parapetX, 0.34, pz, 0.22, 0.50, 0.14, "#cbd5e1", br.x, surfaceY, br.z, br.yaw),
            makeUrbanColoredBoxGeo(parapetX, 0.34, pz, 0.22, 0.50, 0.14, "#cbd5e1", br.x, surfaceY, br.z, br.yaw),
            makeUrbanColoredBoxGeo(-halfDeckW + 0.18, -0.34 - spandrelDrop * 0.5, pz, 0.20, spandrelDrop, 0.22, "#475569", br.x, surfaceY, br.z, br.yaw),
            makeUrbanColoredBoxGeo(halfDeckW - 0.18, -0.34 - spandrelDrop * 0.5, pz, 0.20, spandrelDrop, 0.22, "#475569", br.x, surfaceY, br.z, br.yaw)
          );
        }
        // Tapered bridge light standards mounted cleanly on outer parapet midspan (primary & secondary)
        if (br.kind === "primary" || br.kind === "secondary") {
          bridgeParts.push(
            makeUrbanColoredCylGeo(-parapetX, 1.48, 0, 0.05, 0.08, 1.95, 8, "#334155", br.x, surfaceY, br.z, br.yaw),
            makeUrbanColoredCylGeo(parapetX, 1.48, 0, 0.05, 0.08, 1.95, 8, "#334155", br.x, surfaceY, br.z, br.yaw),
            makeUrbanColoredBoxGeo(-parapetX + 0.24, 2.42, 0, 0.48, 0.08, 0.12, "#475569", br.x, surfaceY, br.z, br.yaw),
            makeUrbanColoredBoxGeo(parapetX - 0.24, 2.42, 0, 0.48, 0.08, 0.12, "#475569", br.x, surfaceY, br.z, br.yaw)
          );
        }
      }
    }
    const waystationTargets: Array<[number, number]> = [
      [18.0, -107.5],
      [88.0, 158.0],
      [192.0, 20.0],
    ];
    if (railCrossSamples.length >= 2) {
      for (const [wx, wz] of waystationTargets) {
        let best = railCrossSamples[0];
        let bestD2 = Infinity;
        for (const s of railCrossSamples) {const d2 = (s.x - wx) * (s.x - wx) + (s.z - wz) * (s.z - wz); if (d2 < bestD2) {bestD2 = d2; best = s;}}
        const sy = getRailSurfaceHeight(best.x, best.z) + 0.16;
        crossingParts.push(
          makeUrbanColoredBoxGeo(3.55, 0.34, 0, 2.3, 0.68, 15.0, "#64748b", best.x, sy, best.z, best.yaw),
          makeUrbanColoredBoxGeo(3.55, 0.70, 0, 2.4, 0.08, 15.2, "#cbd5e1", best.x, sy, best.z, best.yaw),
          makeUrbanColoredBoxGeo(2.45, 0.75, 0, 0.18, 0.04, 14.8, "#facc15", best.x, sy, best.z, best.yaw),
          makeUrbanColoredBoxGeo(3.75, 1.90, -5.0, 0.22, 2.35, 0.22, "#334155", best.x, sy, best.z, best.yaw),
          makeUrbanColoredBoxGeo(3.75, 1.90, 0, 0.22, 2.35, 0.22, "#334155", best.x, sy, best.z, best.yaw),
          makeUrbanColoredBoxGeo(3.75, 1.90, 5.0, 0.22, 2.35, 0.22, "#334155", best.x, sy, best.z, best.yaw),
          makeUrbanColoredBoxGeo(3.55, 3.12, 0, 2.75, 0.22, 13.8, "#0f172a", best.x, sy, best.z, best.yaw),
          makeUrbanColoredBoxGeo(2.26, 3.12, 0, 0.14, 0.16, 13.8, "#0284c7", best.x, sy, best.z, best.yaw),
          makeUrbanColoredBoxGeo(3.40, 1.05, -2.5, 0.48, 0.36, 2.1, "#92400e", best.x, sy, best.z, best.yaw),
          makeUrbanColoredBoxGeo(3.40, 1.05, 2.5, 0.48, 0.36, 2.1, "#92400e", best.x, sy, best.z, best.yaw)
        );
      }
    }
    const placedBoxNodes: Array<[number, number]> = [];
    for (const node of roadGraph.nodes) {
      if (node.edges.length < 3) continue;
      let primaryCount = 0;
      let primaryAxisCos = 0;
      let primaryAxisSin = 0;
      for (const ref of node.edges) {
        if (ref.tier === "primary") {
          primaryCount++;
          const ax = node.edgeAxis.get(ref.edgeIdx);
          if (ax === 0 || primaryCount === 1) {
            const ang = ref.exitAngle;
            const sign = (primaryAxisCos * Math.sin(ang) + primaryAxisSin * Math.cos(ang)) < 0 ? -1 : 1;
            primaryAxisCos += Math.sin(ang) * sign;
            primaryAxisSin += Math.cos(ang) * sign;
          }
        }
      }
      const primaryYaw = Math.atan2(primaryAxisCos, primaryAxisSin);
      if (node.isRoundabout) {
        const outerR = node.roundaboutOuterR;
        const innerR = node.roundaboutInnerR;
        const baseY = getRoadSurfaceHeight(node.x, node.z);
        const markY = baseY + 0.230;
        const armGaps = node.edges.map((ref) => {
          const armEdge = roadGraph.edges[ref.edgeIdx];
          const armW = armEdge ? armEdge.width : 4.2;
          return { angle: ref.exitAngle, halfGap: Math.atan2(armW * 0.54 + 0.42, outerR) };
        });
        const outerSegs = 32;
        const outerArcLen = (2 * Math.PI * (outerR - 0.16)) / outerSegs;
        for (let i = 0; i < outerSegs; i++) {
          const phi = (i / outerSegs) * Math.PI * 2;
          let inMouth = false;
          for (let g = 0; g < armGaps.length; g++) {
            const d = ((phi - armGaps[g].angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            if (Math.abs(d) < armGaps[g].halfGap) { inMouth = true; break; }
          }
          if (inMouth) continue;
          const sx = node.x + Math.sin(phi) * (outerR - 0.16);
          const sz = node.z + Math.cos(phi) * (outerR - 0.16);
          const sy = getRoadSurfaceHeight(sx, sz) + 0.230;
          const tanYaw = Math.atan2(Math.cos(phi), -Math.sin(phi));
          crossingParts.push(makeUrbanColoredBoxGeo(0, 0.009, 0, 0.15, 0.018, outerArcLen * 0.96, "#e2e8f0", sx, sy, sz, tanYaw));
        }
        const midR = (innerR + outerR) * 0.51;
        const dashCount = 16;
        const dashLen = Math.min(1.05, ((2 * Math.PI * midR) / dashCount) * 0.52);
        for (let i = 0; i < dashCount; i++) {
          const phi = ((i + 0.5) / dashCount) * Math.PI * 2;
          const dx = node.x + Math.sin(phi) * midR;
          const dz = node.z + Math.cos(phi) * midR;
          const tanYaw = Math.atan2(Math.cos(phi), -Math.sin(phi));
          crossingParts.push(makeUrbanColoredBoxGeo(0, 0.008, 0, 0.12, 0.016, dashLen, "#f1f5f9", dx, markY, dz, tanYaw));
        }
        const arrowR = (innerR + outerR) * 0.53;
        for (let i = 0; i < 4; i++) {
          const phi = (i * Math.PI * 0.5) + Math.PI * 0.25;
          const ax = node.x + Math.sin(phi) * arrowR;
          const az = node.z + Math.cos(phi) * arrowR;
          const tanYaw = Math.atan2(Math.cos(phi), -Math.sin(phi));
          const ac = Math.cos(tanYaw);
          const as = Math.sin(tanYaw);
          const tip1x = ax - 0.16 * ac + 0.32 * as;
          const tip1z = az + 0.16 * as + 0.32 * ac;
          const tip2x = ax + 0.16 * ac + 0.32 * as;
          const tip2z = az - 0.16 * as + 0.32 * ac;
          crossingParts.push(
            makeUrbanColoredBoxGeo(0, 0.009, -0.18, 0.14, 0.018, 0.96, "#f8fafc", ax, markY, az, tanYaw),
            makeUrbanColoredBoxGeo(0, 0.009, 0, 0.13, 0.018, 0.42, "#f8fafc", tip1x, markY, tip1z, tanYaw + 0.62),
            makeUrbanColoredBoxGeo(0, 0.009, 0, 0.13, 0.018, 0.42, "#f8fafc", tip2x, markY, tip2z, tanYaw - 0.62)
          );
        }
        const curbSegs = 16;
        const curbR = innerR + 0.05;
        const curbArcLen = (2 * Math.PI * curbR) / curbSegs;
        for (let i = 0; i < curbSegs; i++) {
          const phi = (i / curbSegs) * Math.PI * 2;
          const cx = node.x + Math.sin(phi) * curbR;
          const cz = node.z + Math.cos(phi) * curbR;
          const tanYaw = Math.atan2(Math.cos(phi), -Math.sin(phi));
          const curbCol = i % 2 === 0 ? "#facc15" : "#1e293b";
          crossingParts.push(makeUrbanColoredBoxGeo(0, 0.14, 0, 0.28, 0.56, curbArcLen * 1.04, curbCol, cx, baseY, cz, tanYaw));
        }
        crossingParts.push(
          makeUrbanColoredCylGeo(0, 0.16, 0, innerR - 0.02, innerR + 0.08, 0.54, 24, "#94a3b8", node.x, baseY, node.z, 0),
          makeUrbanColoredCylGeo(0, 0.45, 0, Math.max(0.8, innerR - 0.26), Math.max(0.9, innerR - 0.16), 0.14, 24, "#2f7a3e", node.x, baseY, node.z, 0)
        );
        const styleIdx = node.id % 4;
        if (styleIdx === 0) {
          const basinR = Math.max(1.0, innerR * 0.62);
          crossingParts.push(
            makeUrbanColoredCylGeo(0, 0.62, 0, basinR, basinR + 0.12, 0.28, 18, "#cbd5e1", node.x, baseY, node.z, 0),
            makeUrbanColoredCylGeo(0, 0.72, 0, basinR - 0.14, basinR - 0.14, 0.12, 18, "#38bdf8", node.x, baseY, node.z, 0),
            makeUrbanColoredCylGeo(0, 0.96, 0, 0.56, 0.72, 0.48, 8, "#475569", node.x, baseY, node.z, 0),
            makeUrbanColoredCylGeo(0, 1.85, 0, 0.24, 0.46, 1.65, 4, "#eab308", node.x, baseY, node.z, Math.PI * 0.25),
            makeUrbanColoredConeGeo(0, 2.95, 0, 0.28, 0.62, 4, "#fef08a", node.x, baseY, node.z, Math.PI * 0.25)
          );
        } else if (styleIdx === 1) {
          const ringR = Math.max(0.85, innerR * 0.58);
          crossingParts.push(
            makeUrbanColoredCylGeo(0, 0.56, 0, ringR, ringR + 0.08, 0.18, 14, "#b45309", node.x, baseY, node.z, 0),
            makeUrbanColoredCylGeo(0, 1.18, 0, 0.24, 0.34, 1.35, 8, "#5c3d2e", node.x, baseY, node.z, 0),
            makeUrbanColoredCylGeo(0, 1.98, 0, 1.05, 1.28, 0.68, 10, "#166534", node.x, baseY, node.z, 0),
            makeUrbanColoredCylGeo(0, 2.48, 0, 0.78, 1.02, 0.58, 10, "#22c55e", node.x, baseY, node.z, 0),
            makeUrbanColoredConeGeo(0, 3.05, 0, 0.72, 0.85, 9, "#4ade80", node.x, baseY, node.z, 0)
          );
          for (let f = 0; f < 6; f++) {
            const ang = (f / 6) * Math.PI * 2;
            const fx = node.x + Math.sin(ang) * (ringR - 0.18);
            const fz = node.z + Math.cos(ang) * (ringR - 0.18);
            crossingParts.push(makeUrbanColoredBoxGeo(0, 0.69, 0, 0.24, 0.14, 0.24, f % 2 === 0 ? "#f59e0b" : "#e11d48", fx, baseY, fz, ang));
          }
        } else if (styleIdx === 2) {
          crossingParts.push(
            makeUrbanColoredCylGeo(0, 0.64, 0, 0.88, 1.04, 0.36, 8, "#cbd5e1", node.x, baseY, node.z, 0),
            makeUrbanColoredBoxGeo(0, 1.12, 0, 0.92, 0.62, 0.92, "#ce1126", node.x, baseY, node.z, 0),
            makeUrbanColoredBoxGeo(0, 1.72, 0, 0.82, 0.58, 0.82, "#fcd116", node.x, baseY, node.z, 0),
            makeUrbanColoredBoxGeo(0, 2.30, 0, 0.76, 0.58, 0.76, "#006b3f", node.x, baseY, node.z, 0),
            makeUrbanColoredBoxGeo(0, 2.86, 0, 0.94, 0.56, 0.94, "#f8fafc", node.x, baseY, node.z, 0),
            makeUrbanColoredBoxGeo(0, 2.86, 0.48, 0.38, 0.38, 0.06, "#1e293b", node.x, baseY, node.z, 0),
            makeUrbanColoredBoxGeo(0, 2.86, -0.48, 0.38, 0.38, 0.06, "#1e293b", node.x, baseY, node.z, 0),
            makeUrbanColoredBoxGeo(0.48, 2.86, 0, 0.06, 0.38, 0.38, "#1e293b", node.x, baseY, node.z, 0),
            makeUrbanColoredBoxGeo(-0.48, 2.86, 0, 0.06, 0.38, 0.38, "#1e293b", node.x, baseY, node.z, 0),
            makeUrbanColoredConeGeo(0, 3.42, 0, 0.62, 0.64, 4, "#eab308", node.x, baseY, node.z, Math.PI * 0.25)
          );
        } else {
          const hedgeR = Math.max(0.9, innerR * 0.66);
          crossingParts.push(
            makeUrbanColoredCylGeo(0, 0.58, 0, hedgeR, hedgeR + 0.08, 0.24, 18, "#166534", node.x, baseY, node.z, 0),
            makeUrbanColoredCylGeo(0, 0.78, 0, hedgeR * 0.72, hedgeR * 0.80, 0.22, 16, "#f59e0b", node.x, baseY, node.z, 0),
            makeUrbanColoredCylGeo(0, 0.98, 0, hedgeR * 0.46, hedgeR * 0.54, 0.22, 12, "#e11d48", node.x, baseY, node.z, 0),
            makeUrbanColoredCylGeo(0, 1.38, 0, 0.36, 0.46, 0.76, 8, "#cbd5e1", node.x, baseY, node.z, 0),
            makeUrbanColoredCylGeo(0, 2.02, 0, 0.40, 0.40, 0.52, 12, "#facc15", node.x, baseY, node.z, 0),
            makeUrbanColoredConeGeo(0, 2.48, 0, 0.36, 0.42, 12, "#fef08a", node.x, baseY, node.z, 0)
          );
        }
      } else {
        const isMajorCross = node.isControlled && primaryCount >= 2 && node.edges.length >= 4;
        const farFromOtherBox = placedBoxNodes.every(([bx, bz]) => (node.x - bx) * (node.x - bx) + (node.z - bz) * (node.z - bz) >= 22 * 22);
        if (isMajorCross && farFromOtherBox && getRailDist(node.x, node.z) >= 4.0) {
          placedBoxNodes.push([node.x, node.z]);
          const boxHalf = Math.min(2.6, Math.max(1.9, node.maxCrossHalfWidth * 0.70));
          const boxSpan = boxHalf * 2;
          const boxY = getRoadSurfaceHeight(node.x, node.z) + 0.226;
          const boxYaw = primaryYaw;
          const diagSpan = boxSpan * Math.SQRT2 - 0.14;
          crossingParts.push(
            makeUrbanColoredBoxGeo(-boxHalf, 0.008, 0, 0.14, 0.016, boxSpan, "#eab308", node.x, boxY, node.z, boxYaw),
            makeUrbanColoredBoxGeo(boxHalf, 0.008, 0, 0.14, 0.016, boxSpan, "#eab308", node.x, boxY, node.z, boxYaw),
            makeUrbanColoredBoxGeo(0, 0.008, -boxHalf, boxSpan, 0.016, 0.14, "#eab308", node.x, boxY, node.z, boxYaw),
            makeUrbanColoredBoxGeo(0, 0.008, boxHalf, boxSpan, 0.016, 0.14, "#eab308", node.x, boxY, node.z, boxYaw),
            makeUrbanColoredBoxGeo(0, 0.007, 0, 0.11, 0.014, diagSpan, "#eab308", node.x, boxY, node.z, boxYaw + Math.PI * 0.25),
            makeUrbanColoredBoxGeo(0, 0.007, 0, 0.11, 0.014, diagSpan, "#eab308", node.x, boxY, node.z, boxYaw - Math.PI * 0.25)
          );
        }
      }
      for (const ref of node.edges) {
        const edge = roadGraph.edges[ref.edgeIdx];
        if (!edge) continue;
        if (!node.isControlled) {
          const isMinorYield =
            edge.tier === "subroad" ||
            (edge.tier === "secondary" && primaryCount > 0);
          if (!isMinorYield) continue;
          const gwDist = Math.min(edge.length * 0.36, Math.max(node.maxCrossHalfWidth + 0.65, edge.width * 0.42 + 0.85));
          if (edge.length < gwDist + 2.6) continue;
          const gwS = ref.dir === 1 ? gwDist : edge.length - gwDist;
          const gwSample = interpRoadSample(edge.samples, gwS);
          if (getRailDist(gwSample.x, gwSample.z) < 2.6 || getStreamBridgeDist(gwSample.x, gwSample.z, true) < 1.5) continue;
          const towardNodeDir = ref.dir === 1 ? -1 : 1;
          const gwYaw = Math.atan2(gwSample.tx * towardNodeDir, gwSample.tz * towardNodeDir);
          const gwY = getRoadSurfaceHeight(gwSample.x, gwSample.z) + edge.deckHeight + 0.021;
          const laneSpan = edge.width * 0.40;
          const dashCount = 3;
          const dashW = (laneSpan / dashCount) * 0.62;
          for (let d = 0; d < dashCount; d++) {
            const lx = -edge.width * 0.06 - (d + 0.5) * (laneSpan / dashCount);
            crossingParts.push(
              makeUrbanColoredBoxGeo(lx, 0.009, 0, dashW, 0.018, 0.18, "#e2e8f0", gwSample.x, gwY, gwSample.z, gwYaw),
              makeUrbanColoredBoxGeo(lx, 0.009, -0.34, dashW, 0.018, 0.18, "#e2e8f0", gwSample.x, gwY, gwSample.z, gwYaw)
            );
          }
          continue;
        }
        if (edge.tier !== "primary" && edge.tier !== "secondary") continue;
        const zebraDist = getApproachZebraDist(node, edge);
        const stopDist = getApproachStopLineDist(node, edge);
        if (edge.length < stopDist * 2 + 1.8) continue;
        const zebraS = ref.dir === 1 ? zebraDist : edge.length - zebraDist;
        const zebraSample = interpRoadSample(edge.samples, zebraS);
        const towardNodeDir = ref.dir === 1 ? -1 : 1;
        const approachYaw = Math.atan2(zebraSample.tx * towardNodeDir, zebraSample.tz * towardNodeDir);
        const markingYOff = edge.tier === "primary" ? 0.229 : 0.201;
        if (getRailDist(zebraSample.x, zebraSample.z) >= 2.8 && getStreamBridgeDist(zebraSample.x, zebraSample.z, true) >= 1.8) {
          const zY = getRoadSurfaceHeight(zebraSample.x, zebraSample.z) + markingYOff;
          const stripeCount = edge.tier === "primary" ? 7 : 5;
          const spanW = edge.width * 0.80;
          const stepX = spanW / Math.max(1, stripeCount - 1);
          for (let st = 0; st < stripeCount; st++) {
            const lx = -spanW * 0.5 + st * stepX;
            crossingParts.push(makeUrbanColoredBoxGeo(lx, 0.008, 0, 0.34, 0.016, 1.26, "#f1f5f9", zebraSample.x, zY, zebraSample.z, approachYaw));
          }
        }
        const stopS = ref.dir === 1 ? stopDist : edge.length - stopDist;
        const stopSample = interpRoadSample(edge.samples, stopS);
        if (getRailDist(stopSample.x, stopSample.z) >= 2.8 && getStreamBridgeDist(stopSample.x, stopSample.z, true) >= 1.6) {
          const sYaw = Math.atan2(stopSample.tx * towardNodeDir, stopSample.tz * towardNodeDir);
          const barY = getRoadSurfaceHeight(stopSample.x, stopSample.z) + markingYOff;
          if (node.isRoundabout) {
            const laneSpan = Math.max(1.25, edge.width * 0.42);
            const yDashCount = 3;
            const yDashW = (laneSpan / yDashCount) * 0.62;
            for (let d = 0; d < yDashCount; d++) {
              const lx = -edge.width * 0.04 - (d + 0.5) * (laneSpan / yDashCount);
              crossingParts.push(
                makeUrbanColoredBoxGeo(lx, 0.009, 0, yDashW, 0.018, 0.20, "#f8fafc", stopSample.x, barY, stopSample.z, sYaw),
                makeUrbanColoredBoxGeo(lx, 0.009, -0.36, yDashW, 0.018, 0.20, "#f8fafc", stopSample.x, barY, stopSample.z, sYaw)
              );
            }
          } else {
            const stopBarW = Math.max(1.25, edge.width * 0.42);
            crossingParts.push(makeUrbanColoredBoxGeo(-edge.width * 0.23, 0.009, 0, stopBarW, 0.018, 0.34, "#f8fafc", stopSample.x, barY, stopSample.z, sYaw));
          }
        }
        const arrowDist = stopDist + 3.4;
        if (edge.length > arrowDist * 2 + 1.5) {
          const arrowS = ref.dir === 1 ? arrowDist : edge.length - arrowDist;
          const aSample = interpRoadSample(edge.samples, arrowS);
          if (getRailDist(aSample.x, aSample.z) >= 3.5 && getStreamBridgeDist(aSample.x, aSample.z, true) >= 1.6) {
            const aYaw = Math.atan2(aSample.tx * towardNodeDir, aSample.tz * towardNodeDir);
            const aY = getRoadSurfaceHeight(aSample.x, aSample.z) + markingYOff;
            const laneOff = -edge.laneOffset;
            const ac = Math.cos(aYaw);
            const as = Math.sin(aYaw);
            const laneCx = aSample.x + laneOff * ac;
            const laneCz = aSample.z - laneOff * as;
            const w1x = laneCx - 0.14 * ac + 0.34 * as;
            const w1z = laneCz + 0.14 * as + 0.34 * ac;
            const w2x = laneCx + 0.14 * ac + 0.34 * as;
            const w2z = laneCz - 0.14 * as + 0.34 * ac;
            crossingParts.push(
              makeUrbanColoredBoxGeo(0, 0.008, -0.22, 0.18, 0.016, 1.28, "#e2e8f0", laneCx, aY, laneCz, aYaw),
              makeUrbanColoredBoxGeo(0, 0.008, 0, 0.15, 0.016, 0.48, "#e2e8f0", w1x, aY, w1z, aYaw + 0.62),
              makeUrbanColoredBoxGeo(0, 0.008, 0, 0.15, 0.016, 0.48, "#e2e8f0", w2x, aY, w2z, aYaw - 0.62)
            );
          }
        }
      }
    }
    const speedHumps = getObuasiSpeedHumpSpots(roadGraph);
    for (const h of speedHumps) {
      if (getStreamBridgeDist(h.x, h.z, true) < 2.5) continue;
      const by = getRoadSurfaceHeight(h.x, h.z) + 0.205;
      const segs = 6;
      const bumpW = h.width * 0.86;
      const segW = bumpW / segs;
      for (let b = 0; b < segs; b++) {
        const bx = -bumpW * 0.5 + (b + 0.5) * segW;
        crossingParts.push(makeUrbanColoredBoxGeo(bx, 0.03, 0, segW * 0.96, 0.07, 0.42, b % 2 === 0 ? "#facc15" : "#1e293b", h.x, by, h.z, h.yaw));
      }
      crossingParts.push(
        makeUrbanColoredBoxGeo(-h.width * 0.24, 0.014, -2.1, 0.46, 0.024, 0.24, "#e2e8f0", h.x, by, h.z, h.yaw),
        makeUrbanColoredBoxGeo(h.width * 0.24, 0.014, 2.1, 0.46, 0.024, 0.24, "#e2e8f0", h.x, by, h.z, h.yaw)
      );
    }
    const levelCrossings = crossingParts.length > 0 ? mergeGeometries(crossingParts, false) : null;
    crossingParts.forEach((g) => g.dispose());
    const bridges = bridgeParts.length > 0 ? mergeGeometries(bridgeParts, false) : null;
    bridgeParts.forEach((g) => g.dispose());
    return {primaryCurb, primaryDeck, primaryEdgeLines, solidCenterLines, secondaryDeck, secondaryBorder, subroadBorder, subroadDeck, railBallast, railSteel, streams, levelCrossings, bridges,};
  }, [roadGraph]);
  const crossingMat = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: "#ffffff",
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
  }, []);
  const bridgeMat = useMemo(() => {
    return new THREE.MeshToonMaterial({
      color: "#ffffff",
      vertexColors: true,
      gradientMap: toonRamp(),
    });
  }, []);
  const dashSamples = useMemo(() => {
    const out: Array<{ x: number; y: number; z: number; yaw: number }> = [];
    for (const edge of roadGraph.edges) {
      if (edge.tier !== "primary") continue;
      const nodeA = roadGraph.nodes[edge.nodeA];
      const nodeB = roadGraph.nodes[edge.nodeB];
      const clearA = nodeA && nodeA.edges.length >= 3 ? Math.max(nodeA.maxCrossHalfWidth + 8.0, nodeA.isControlled ? getApproachStopLineDist(nodeA, edge) + 7.6 : 8.5) : 1.5;
      const clearB = nodeB && nodeB.edges.length >= 3 ? Math.max(nodeB.maxCrossHalfWidth + 8.0, nodeB.isControlled ? getApproachStopLineDist(nodeB, edge) + 7.6 : 8.5) : 1.5;
      if (edge.length <= clearA + clearB + 1.5) continue;
      for (let sVal = clearA; sVal <= edge.length - clearB; sVal += 4.4) {
        const s = interpRoadSample(edge.samples, sVal);
        if (s.curvature > 0.11 || getRailDist(s.x, s.z) < 6.8) continue;
        let inJunction = false;
        for (const j of junctionClearZones) {
          const dx = s.x - j.x;
          const dz = s.z - j.z;
          if (dx * dx + dz * dz < j.clearR * j.clearR) { inJunction = true; break; }
        }
        if (inJunction) continue;
        out.push({ x: s.x, y: getRoadSurfaceHeight(s.x, s.z) + 0.239, z: s.z, yaw: Math.atan2(s.tx, s.tz) });
      }
    }
    return out;
  }, [roadGraph, junctionClearZones]);
  const secDashSamples = useMemo(() => {
    const out: Array<{ x: number; y: number; z: number; yaw: number }> = [];
    for (const edge of roadGraph.edges) {
      if (edge.tier !== "secondary") continue;
      const nodeA = roadGraph.nodes[edge.nodeA];
      const nodeB = roadGraph.nodes[edge.nodeB];
      const clearA = nodeA && nodeA.edges.length >= 3 ? Math.max(nodeA.maxCrossHalfWidth + 7.6, nodeA.isControlled ? getApproachStopLineDist(nodeA, edge) + 7.2 : 8.0) : 1.5;
      const clearB = nodeB && nodeB.edges.length >= 3 ? Math.max(nodeB.maxCrossHalfWidth + 7.6, nodeB.isControlled ? getApproachStopLineDist(nodeB, edge) + 7.2 : 8.0) : 1.5;
      if (edge.length <= clearA + clearB + 1.5) continue;
      for (let sVal = clearA; sVal <= edge.length - clearB; sVal += 4.8) {
        const s = interpRoadSample(edge.samples, sVal);
        if (s.curvature > 0.11 || getRailDist(s.x, s.z) < 6.8) continue;
        let inJunction = false;
        for (const j of junctionClearZones) {
          const dx = s.x - j.x;
          const dz = s.z - j.z;
          if (dx * dx + dz * dz < j.clearR * j.clearR) { inJunction = true; break; }
        }
        if (inJunction) continue;
        out.push({ x: s.x, y: getRoadSurfaceHeight(s.x, s.z) + 0.211, z: s.z, yaw: Math.atan2(s.tx, s.tz) });
      }
    }
    return out;
  }, [roadGraph, junctionClearZones]);
  const sleeperSamples = useMemo(() => {
    const crossings = getRailwayCrossings();
    return samplePolyline(RAILWAY_PATH.points, 1.55)
      .filter((s) => {
        if (getNearestRoadDist(s.x, s.z).dist < 1.35 || getDirtRoadDist(s.x, s.z) < 1.35) return false;
        for (const c of crossings) {
          const sinAng = Math.max(0.62, Math.abs(Math.sin(c.roadYaw - c.yaw)));
          const clearR = (c.roadWidth * 0.5 + 0.75) / sinAng;
          const dx = s.x - c.x;
          const dz = s.z - c.z;
          if (dx * dx + dz * dz < clearR * clearR) return false;
        }
        return true;
      })
      .map((s) => ({ x: s.x, y: getRailSurfaceHeight(s.x, s.z) + 0.23, z: s.z, yaw: s.yaw }));
  }, []);
  const dashRef = useRef<THREE.InstancedMesh>(null);
  const secDashRef = useRef<THREE.InstancedMesh>(null);
  const sleeperRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (dashRef.current) {
      dashSamples.forEach((d, i) => {
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, d.yaw, 0);
        dummy.scale.set(0.24, 0.016, 1.95);
        dummy.updateMatrix();
        dashRef.current!.setMatrixAt(i, dummy.matrix);
      });
      dashRef.current.instanceMatrix.needsUpdate = true;
    }
    if (secDashRef.current) {
      secDashSamples.forEach((d, i) => {
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, d.yaw, 0);
        dummy.scale.set(0.15, 0.014, 1.55);
        dummy.updateMatrix();
        secDashRef.current!.setMatrixAt(i, dummy.matrix);
      });
      secDashRef.current.instanceMatrix.needsUpdate = true;
    }
    if (sleeperRef.current) {
      sleeperSamples.forEach((s, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.yaw, 0);
        dummy.scale.set(2.45, 0.13, 0.34);
        dummy.updateMatrix();
        sleeperRef.current!.setMatrixAt(i, dummy.matrix);
      });
      sleeperRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [dashSamples, secDashSamples, sleeperSamples]);
  useEffect(() => {
    return () => {
      geos.primaryCurb.dispose();
      geos.primaryDeck.dispose();
      geos.primaryEdgeLines.dispose();
      geos.solidCenterLines.dispose();
      geos.secondaryDeck.dispose();
      geos.secondaryBorder.dispose();
      geos.subroadBorder.dispose();
      geos.subroadDeck.dispose();
      geos.railBallast.dispose();
      geos.railSteel.dispose();
      geos.streams.dispose();
      geos.levelCrossings?.dispose();
      geos.bridges?.dispose();
    };
  }, [geos]);
  useEffect(() => {return () => {crossingMat.dispose(); bridgeMat.dispose();};}, [crossingMat, bridgeMat]);
  const lastRoadWetRef = useRef(-1);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const wet = LIVE_GRAPHICS_STATE.wetness;
    if (roadTextures.streamTex) {roadTextures.streamTex.offset.y = (t * 0.045) % 1; roadTextures.streamTex.offset.x = (t * 0.012) % 1;}
    if (roadTextures.streamNormal) {roadTextures.streamNormal.offset.y = (t * 0.062) % 1; roadTextures.streamNormal.offset.x = (-t * 0.018) % 1;}
    if (roadTextures.pondNormal) {roadTextures.pondNormal.offset.x = (t * 0.015) % 1; roadTextures.pondNormal.offset.y = (t * 0.011) % 1;}
    if (waterMatRef.current) {const pulse = 0.5 + 0.5 * Math.sin(t * 1.6); waterMatRef.current.emissiveIntensity = isNight ? 0.18 + pulse * 0.08 : 0.07 + pulse * 0.04;}
    // Rain-reactive wet asphalt & concrete PBR sheen (only write when wetness changes)
    if (Math.abs(wet - lastRoadWetRef.current) > 0.002) {
      lastRoadWetRef.current = wet;
      if (primaryDeckMatRef.current) {
        primaryDeckMatRef.current.roughness = 0.94 - wet * 0.64;
        primaryDeckMatRef.current.metalness = 0.06 + wet * 0.16;
        primaryDeckMatRef.current.envMapIntensity = 0.85 + wet * 1.35;
      }
      if (secondaryDeckMatRef.current) {
        secondaryDeckMatRef.current.roughness = 0.95 - wet * 0.62;
        secondaryDeckMatRef.current.metalness = 0.05 + wet * 0.14;
        secondaryDeckMatRef.current.envMapIntensity = 0.82 + wet * 1.25;
      }
      if (subroadDeckMatRef.current) {
        subroadDeckMatRef.current.roughness = 0.96 - wet * 0.56;
        subroadDeckMatRef.current.metalness = 0.04 + wet * 0.11;
        subroadDeckMatRef.current.envMapIntensity = 0.78 + wet * 1.1;
      }
      if (primaryCurbMatRef.current) {
        primaryCurbMatRef.current.roughness = 0.90 - wet * 0.42;
        primaryCurbMatRef.current.envMapIntensity = 0.85 + wet * 0.85;
      }
    }
  });
  return (
    <group name="empire-roads-rail-water">
      <mesh geometry={geos.primaryCurb} receiveShadow>
        <meshStandardMaterial
          ref={primaryCurbMatRef}
          color="#727882"
          map={roadTextures.curbMap}
          normalMap={roadTextures.curbNormal}
          normalScale={ROAD_CURB_NORMAL_SCALE}
          roughnessMap={roadTextures.curbRoughness}
          roughness={0.9}
          metalness={0.03}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      <mesh geometry={geos.primaryDeck} receiveShadow>
        <meshStandardMaterial
          ref={primaryDeckMatRef}
          color="#7c8490"
          map={roadTextures.asphaltMap}
          normalMap={roadTextures.asphaltNormal}
          normalScale={ROAD_ASPHALT_NORMAL_SCALE}
          roughnessMap={roadTextures.asphaltRoughness}
          roughness={0.94}
          metalness={0.06}
          envMapIntensity={0.85}
          polygonOffset
          polygonOffsetFactor={-3}
          polygonOffsetUnits={-3}
        />
      </mesh>
      <mesh geometry={geos.primaryEdgeLines}><meshStandardMaterial color="#eab308" roughness={0.68} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} /></mesh>
      <mesh geometry={geos.solidCenterLines}><meshStandardMaterial color="#f8fafc" roughness={0.68} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} /></mesh>
      {dashSamples.length > 0 && (
        <instancedMesh ref={dashRef} args={[undefined, undefined, dashSamples.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.64} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
        </instancedMesh>
      )}
      <mesh geometry={geos.secondaryBorder} receiveShadow>
        <meshStandardMaterial
          color="#646b74"
          map={roadTextures.curbMap}
          normalMap={roadTextures.curbNormal}
          normalScale={SEC_CURB_NORMAL_SCALE}
          roughnessMap={roadTextures.curbRoughness}
          roughness={0.92}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh geometry={geos.secondaryDeck} receiveShadow>
        <meshStandardMaterial
          ref={secondaryDeckMatRef}
          color="#88909c"
          map={roadTextures.asphaltMap}
          normalMap={roadTextures.asphaltNormal}
          normalScale={SEC_ASPHALT_NORMAL_SCALE}
          roughnessMap={roadTextures.asphaltRoughness}
          roughness={0.95}
          metalness={0.05}
          envMapIntensity={0.82}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      {secDashSamples.length > 0 && (
        <instancedMesh ref={secDashRef} args={[undefined, undefined, secDashSamples.length]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#e2e8f0" roughness={0.7} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} /></instancedMesh>
      )}
      <mesh geometry={geos.subroadBorder} receiveShadow><meshStandardMaterial color="#5c626b" map={roadTextures.curbMap} roughnessMap={roadTextures.curbRoughness} roughness={0.94} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} /></mesh>
      <mesh geometry={geos.subroadDeck} receiveShadow>
        <meshStandardMaterial
          ref={subroadDeckMatRef}
          color="#828994"
          map={roadTextures.asphaltMap}
          normalMap={roadTextures.asphaltNormal}
          normalScale={SUBROAD_ASPHALT_NORMAL_SCALE}
          roughnessMap={roadTextures.asphaltRoughness}
          roughness={0.96}
          metalness={0.04}
          envMapIntensity={0.78}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      <mesh geometry={geos.railBallast} receiveShadow>
        <meshStandardMaterial
          color="#8d7969"
          map={roadTextures.ballastTex}
          normalMap={roadTextures.ballastNormal}
          normalScale={BALLAST_NORMAL_SCALE}
          roughness={0.95}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <instancedMesh ref={sleeperRef} args={[undefined, undefined, sleeperSamples.length]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#3b2f26" roughness={0.92} /></instancedMesh>
      <mesh geometry={geos.railSteel}><meshStandardMaterial color="#cbd5e1" roughness={0.32} metalness={0.84} envMapIntensity={1.25} /></mesh>
      {geos.levelCrossings && <mesh geometry={geos.levelCrossings} material={crossingMat} receiveShadow />}
      {geos.bridges && <mesh geometry={geos.bridges} material={bridgeMat} castShadow receiveShadow />}
      <mesh geometry={geos.streams}>
        <meshStandardMaterial ref={waterMatRef} color={isNight ? "#1a688c" : "#22b8eb"} map={roadTextures.streamTex} normalMap={roadTextures.streamNormal} normalScale={STREAM_NORMAL_SCALE} emissive={isNight ? "#0d4360" : "#147aa6"} emissiveIntensity={0.14} roughness={0.16} metalness={0.12} envMapIntensity={1.25} />
      </mesh>
      {WETLAND_PONDS.map((p) => {
        const py = Math.min(getObuasiTerrainHeight(p.x, p.z) + 0.16, 0.55);
        return (
          <mesh key={p.id} position={[p.x, py, p.z]} rotation={[-Math.PI / 2, 0, p.rot]} scale={[p.rx, p.rz, 1]} >
            <circleGeometry args={[1, 24]} />
            <meshStandardMaterial color={isNight ? "#1a6285" : "#24b0e0"} map={roadTextures.pondTex} normalMap={roadTextures.pondNormal} normalScale={STREAM_NORMAL_SCALE} emissive={isNight ? "#0c3c57" : "#126d96"} emissiveIntensity={0.14} roughness={0.16} metalness={0.12} envMapIntensity={1.2} />
          </mesh>
        );
      })}
      {GREEN_PITCHES.map((gp) => {
        const gy = getObuasiTerrainHeight(gp.x, gp.z) + 0.18;
        return (
          <group key={gp.id} position={[gp.x, gy, gp.z]} rotation={[0, gp.rot, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[gp.rx, gp.rz, 1]} receiveShadow> <circleGeometry args={[1, 24]} /> <meshStandardMaterial color="#37a354" map={roadTextures.pitchTex} roughness={0.86} /> </mesh>
            <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[gp.rx * 1.25, gp.rz * 1.15]} />
              <meshStandardMaterial color="#279246" map={roadTextures.pitchTex} roughness={0.86} />
            </mesh>
            <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}> <ringGeometry args={[0.85, 1.0, 20]} /> <meshBasicMaterial color="#f8fafc" /> </mesh>
            <Block p={[0, 0.05, 0]} s={[0.14, 0.02, gp.rz * 1.15]} c="#f8fafc" />
            <Block p={[-gp.rx * 0.62, 0.45, 0]} s={[0.14, 0.9, 1.8]} c="#f8fafc" />
            <Block p={[gp.rx * 0.62, 0.45, 0]} s={[0.14, 0.9, 1.8]} c="#f8fafc" />
          </group>
        );
      })}
    </group>
  );
});
// MountainPeaksAndMine is lazy-loaded from ./ObuasiPeaksAndMine.tsx
// Procedural urban building types & palettes live in ObuasiSpatialRegistry.ts so all map layers share identical footprints.
const _ubPos = new THREE.Vector3();
const _ubQuat = new THREE.Quaternion();
const _ubEuler = new THREE.Euler();
const _ubScale = new THREE.Vector3();
const _ubMat4 = new THREE.Matrix4();
const _ubCol = new THREE.Color();
function makeUrbanColoredBoxGeo(
  lx: number,
  ly: number,
  lz: number,
  sx: number,
  sy: number,
  sz: number,
  hexColor: string,
  px: number,
  py: number,
  pz: number,
  rotY: number
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed();
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const wx = px + lx * c + lz * s;
  const wz = pz - lx * s + lz * c;
  _ubPos.set(wx, py + ly, wz);
  _ubEuler.set(0, rotY, 0);
  _ubQuat.setFromEuler(_ubEuler);
  _ubScale.set(1, 1, 1);
  _ubMat4.compose(_ubPos, _ubQuat, _ubScale);
  g.applyMatrix4(_ubMat4);
  const count = g.getAttribute("position").count;
  const cols = new Float32Array(count * 3);
  _ubCol.set(hexColor);
  for (let i = 0; i < count; i++) {
    cols[i * 3] = _ubCol.r;
    cols[i * 3 + 1] = _ubCol.g;
    cols[i * 3 + 2] = _ubCol.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return g;
}
function finalizeUrbanPartGeo(
  raw: THREE.BufferGeometry,
  lx: number,
  ly: number,
  lz: number,
  hexColor: string,
  px: number,
  py: number,
  pz: number,
  rotY: number
): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw;
  if (g !== raw) raw.dispose();
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const wx = px + lx * c + lz * s;
  const wz = pz - lx * s + lz * c;
  _ubPos.set(wx, py + ly, wz);
  _ubEuler.set(0, rotY, 0);
  _ubQuat.setFromEuler(_ubEuler);
  _ubScale.set(1, 1, 1);
  _ubMat4.compose(_ubPos, _ubQuat, _ubScale);
  g.applyMatrix4(_ubMat4);
  const count = g.getAttribute("position").count;
  const cols = new Float32Array(count * 3);
  _ubCol.set(hexColor);
  for (let i = 0; i < count; i++) {
    cols[i * 3] = _ubCol.r;
    cols[i * 3 + 1] = _ubCol.g;
    cols[i * 3 + 2] = _ubCol.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return g;
}
function makeUrbanColoredCylGeo(
  lx: number,
  ly: number,
  lz: number,
  rTop: number,
  rBot: number,
  h: number,
  segs: number,
  hexColor: string,
  px: number,
  py: number,
  pz: number,
  rotY: number
): THREE.BufferGeometry {const raw = new THREE.CylinderGeometry(rTop, rBot, h, segs); return finalizeUrbanPartGeo(raw, lx, ly, lz, hexColor, px, py, pz, rotY);}
function makeUrbanColoredConeGeo(
  lx: number,
  ly: number,
  lz: number,
  radius: number,
  h: number,
  segs: number,
  hexColor: string,
  px: number,
  py: number,
  pz: number,
  rotY: number
): THREE.BufferGeometry {const raw = new THREE.ConeGeometry(radius, h, segs); return finalizeUrbanPartGeo(raw, lx, ly, lz, hexColor, px, py, pz, rotY);}
function makeUrbanPitchedRoofGeo(
  lx: number,
  ly: number,
  lz: number,
  sx: number,
  sy: number,
  sz: number,
  hexColor: string,
  px: number,
  py: number,
  pz: number,
  rotY: number
): THREE.BufferGeometry {
  const raw = new THREE.ConeGeometry(0.7071, 1.0, 4);
  raw.rotateY(Math.PI / 4);
  raw.scale(sx, sy, sz);
  return finalizeUrbanPartGeo(raw, lx, ly, lz, hexColor, px, py, pz, rotY);
}
function makeUrbanWindowBoxGeo(
  lx: number,
  ly: number,
  lz: number,
  sx: number,
  sy: number,
  sz: number,
  uShift: number,
  vShift: number,
  uScale: number,
  px: number,
  py: number,
  pz: number,
  rotY: number
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed();
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const wx = px + lx * c + lz * s;
  const wz = pz - lx * s + lz * c;
  _ubPos.set(wx, py + ly, wz);
  _ubEuler.set(0, rotY, 0);
  _ubQuat.setFromEuler(_ubEuler);
  _ubScale.set(1, 1, 1);
  _ubMat4.compose(_ubPos, _ubQuat, _ubScale);
  g.applyMatrix4(_ubMat4);
  const uvAttr = g.getAttribute("uv") as THREE.BufferAttribute | undefined;
  if (uvAttr) {
    const uvs = uvAttr.array as Float32Array;
    for (let i = 0; i < uvs.length; i += 2) {uvs[i] = uvs[i] * uScale + uShift; uvs[i + 1] = uvs[i + 1] + vShift;}
    uvAttr.needsUpdate = true;
  }
  const count = g.getAttribute("position").count;
  const cols = new Float32Array(count * 3);
  cols.fill(1.0);
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return g;
}
function getGalamseySitePlacements(): GalamseySiteSpec[] {
  return GALAMSEY_SITE_PLACEMENTS;
}
const DenseUrbanBuildings = memo(function DenseUrbanBuildings({ isNight }: { isNight: boolean }) {
  const perf = useMapPerfProfile();
  const placements = useMemo<BuildingPlacement[]>(() => getProceduralUrbanBuildings(), []);
  const { wallGeo, roofGeo, windowGeo, urbanTrailGeo, cozySpills } = useMemo(() => {
    const wallParts: THREE.BufferGeometry[] = [];
    const roofParts: THREE.BufferGeometry[] = [];
    const winParts: THREE.BufferGeometry[] = [];
    const trailParts: THREE.BufferGeometry[] = [];
    const spills: Array<{ x: number; y: number; z: number; yaw: number; scale: number }> = [];
    const prioritizedConnectRoads = [
      ...SUBROADS.map((road) => ({ road, penalty: 0 })),
      ...DIRT_ROADS.map((road) => ({ road, penalty: 2 })),
      ...SECONDARY_ROADS.map((road) => ({ road, penalty: 7 })),
      ...PRIMARY_HIGHWAYS.map((road) => ({ road, penalty: 58 })),
    ];
    for (let i = 0; i < placements.length; i++) {
      const b = placements[i];
      const baseY = b.y + 0.04;
      if (b.archetype === "slum") {
        roofParts.push(
          makeUrbanColoredBoxGeo(0, -0.74, 0, b.w * 1.06, 1.56, b.d * 1.06, "#3a2a1e", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, -0.02, 0.03, b.w * 1.12, 0.1, b.d * 1.12, "#473425", b.x, baseY, b.z, b.yaw)
        );
        wallParts.push(makeUrbanColoredBoxGeo(0, b.h * 0.5, 0, b.w, b.h, b.d, b.wallColor, b.x, baseY, b.z, b.yaw));
        if (b.hasWing) {
          const leanH = Math.max(0.82, b.h * 0.62);
          const wx = b.wingSide * (b.w * 0.42);
          wallParts.push(makeUrbanColoredBoxGeo(wx, leanH * 0.5, -0.1, b.w * 0.48, leanH, b.d * 0.72, b.trimColor, b.x, baseY, b.z, b.yaw));
          roofParts.push(makeUrbanColoredBoxGeo(wx, leanH + 0.05, -0.1, b.w * 0.58, 0.09, b.d * 0.82, "#38414c", b.x, baseY, b.z, b.yaw));
        }
        roofParts.push(
          makeUrbanColoredBoxGeo(-b.w * 0.14, b.h + 0.06, 0, b.w * 0.86, 0.09, b.d + 0.28, b.roofColor, b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(b.w * 0.18, b.h + 0.11, 0.06, b.w * 0.74, 0.08, b.d + 0.22, "#44403c", b.x, baseY, b.z, b.yaw + 0.04),
          makeUrbanColoredBoxGeo(-b.w * 0.22, b.h + 0.17, -b.d * 0.15, 0.26, 0.1, 0.26, "#161c24", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(b.w * 0.2, b.h + 0.18, b.d * 0.12, 0.22, 0.09, 0.22, "#33302d", b.x, baseY, b.z, b.yaw)
        );
        roofParts.push(
          makeUrbanColoredBoxGeo(0, 0.36, b.d * 0.5 + 0.02, Math.min(0.62, b.w * 0.32), 0.7, 0.05, "#211710", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(b.w * 0.55, 0.24, b.d * 0.25, 0.28, 0.44, 0.28, "#612410", b.x, baseY, b.z, b.yaw)
        );
        if (b.hasAwning) {roofParts.push(makeUrbanColoredBoxGeo(0, 0.86, b.d * 0.5 + 0.22, b.w * 0.82, 0.07, 0.48, b.accentColor, b.x, baseY, b.z, b.yaw));}
        winParts.push(makeUrbanWindowBoxGeo(0, Math.min(0.74, b.h * 0.55), 0, b.w * 0.52, 0.32, b.d + 0.03, i % 17, i % 11, 1.0, b.x, baseY, b.z, b.yaw));
      } else if (b.archetype === "beverly_villa") {
        roofParts.push(
          makeUrbanColoredBoxGeo(0, -0.78, 0, b.w * 1.48, 1.62, b.d * 1.56, "#e2e8f0", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, -0.01, 0.04, b.w * 1.52, 0.12, b.d * 1.6, "#22a853", b.x, baseY, b.z, b.yaw)
        );
        const estateW = b.w * 1.5;
        const estateD = b.d * 1.58;
        const eWallH = 0.48;
        wallParts.push(
          makeUrbanColoredBoxGeo(-estateW * 0.5, eWallH * 0.5, 0.04, 0.12, eWallH, estateD, "#ffffff", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(estateW * 0.5, eWallH * 0.5, 0.04, 0.12, eWallH, estateD, "#ffffff", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, eWallH * 0.5, -estateD * 0.5 + 0.04, estateW, eWallH, 0.12, "#ffffff", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(-estateW * 0.31, eWallH * 0.5, estateD * 0.5 + 0.04, estateW * 0.38, eWallH, 0.12, "#ffffff", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(estateW * 0.31, eWallH * 0.5, estateD * 0.5 + 0.04, estateW * 0.38, eWallH, 0.12, "#ffffff", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(-estateW * 0.12, eWallH * 0.72, estateD * 0.5 + 0.04, 0.22, eWallH * 1.45, 0.22, "#f8fafc", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(estateW * 0.12, eWallH * 0.72, estateD * 0.5 + 0.04, 0.22, eWallH * 1.45, 0.22, "#f8fafc", b.x, baseY, b.z, b.yaw)
        );
        wallParts.push(
          makeUrbanColoredBoxGeo(0, b.h * 0.5, 0.14, b.w, b.h, b.d * 0.84, b.wallColor, b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, b.h * 0.52, 0.14, b.w + 0.18, 0.12, b.d * 0.84 + 0.18, "#ffffff", b.x, baseY, b.z, b.yaw)
        );
        const garW = b.w * 0.44;
        const garH = Math.max(1.18, b.h * 0.54);
        const garX = b.wingSide * (b.w * 0.46);
        const garZ = 0.26;
        wallParts.push(makeUrbanColoredBoxGeo(garX, garH * 0.5, garZ, garW, garH, b.d * 0.62, b.wallColor, b.x, baseY, b.z, b.yaw));
        roofParts.push(
          makeUrbanColoredBoxGeo(garX, garH + 0.06, garZ, garW + 0.16, 0.12, b.d * 0.62 + 0.16, b.roofColor, b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(garX, 0.46, garZ + b.d * 0.31 + 0.02, garW * 0.76, 0.78, 0.06, "#1e293b", b.x, baseY, b.z, b.yaw)
        );
        wallParts.push(
          makeUrbanColoredBoxGeo(-0.46, 0.66, b.d * 0.42 + 0.22, 0.14, 1.32, 0.14, "#ffffff", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0.46, 0.66, b.d * 0.42 + 0.22, 0.14, 1.32, 0.14, "#ffffff", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, 1.34, b.d * 0.42 + 0.18, 1.24, 0.14, 0.48, "#ffffff", b.x, baseY, b.z, b.yaw)
        );
        roofParts.push(makeUrbanColoredBoxGeo(0, 0.48, b.d * 0.42 + 0.02, 0.74, 0.9, 0.06, "#141b26", b.x, baseY, b.z, b.yaw));
        if (b.roofStyle === "pitched") {
          roofParts.push(
            makeUrbanColoredBoxGeo(0, b.h + 0.06, 0.14, b.w + 0.36, 0.12, b.d * 0.84 + 0.36, b.roofColor, b.x, baseY, b.z, b.yaw),
            makeUrbanPitchedRoofGeo(0, b.h + 0.44, 0.14, b.w + 0.34, 0.68, b.d * 0.84 + 0.34, b.roofColor, b.x, baseY, b.z, b.yaw),
            // Architectural ridge cap molding along roof crest
            makeUrbanColoredBoxGeo(0, b.h + 0.78, 0.14, b.w * 0.76, 0.08, 0.14, "#e2e8f0", b.x, baseY, b.z, b.yaw)
          );
        } else {
          roofParts.push(
            makeUrbanColoredBoxGeo(0, b.h + 0.09, 0.14, b.w + 0.42, 0.16, b.d * 0.84 + 0.42, "#ffffff", b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(0, b.h + 0.18, 0.14, b.w * 0.84, 0.08, b.d * 0.68, "#475569", b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(-b.w * 0.28, b.h + 0.30, -0.04, 0.38, 0.24, 0.26, "#e2e8f0", b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(-b.w * 0.28, b.h + 0.30, 0.10, 0.24, 0.16, 0.04, "#1e293b", b.x, baseY, b.z, b.yaw)
          );
        }
        if (b.hasPool) {
          const poolZ = -b.d * 0.54;
          roofParts.push(
            makeUrbanColoredBoxGeo(0, 0.07, poolZ, b.w * 0.92, 0.08, b.d * 0.46, "#f8fafc", b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(0, 0.115, poolZ, b.w * 0.74, 0.05, b.d * 0.32, "#22d3ee", b.x, baseY, b.z, b.yaw)
          );
        }
        for (let f = 0; f < 2; f++) {
          const wy = 0.74 + f * 1.02;
          winParts.push(
            makeUrbanWindowBoxGeo(0, wy, 0.14, b.w * 0.82, 0.5, b.d * 0.84 + 0.04, (i * 5 + f) % 29, (i * 7 + f) % 23, 1.5, b.x, baseY, b.z, b.yaw),
            makeUrbanWindowBoxGeo(0, wy, 0.14, b.w + 0.04, 0.5, b.d * 0.66, (i * 5 + 9) % 29, (i * 7 + f) % 23, 1.2, b.x, baseY, b.z, b.yaw)
          );
        }
      } else if (b.archetype === "skyscraper") {
        roofParts.push(
          makeUrbanColoredBoxGeo(0, -0.78, 0, b.w * 1.16, 1.62, b.d * 1.16, "#cbd5e1", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, -0.02, 0.06, b.w * 1.32, 0.15, b.d * 1.36, "#f1f5f9", b.x, baseY, b.z, b.yaw)
        );
        wallParts.push(
          makeUrbanColoredBoxGeo(0, b.h * 0.5, 0, b.w, b.h, b.d, b.wallColor, b.x, baseY, b.z, b.yaw),
          // Sculpted vertical corner pilasters for richer tower silhouette
          makeUrbanColoredBoxGeo(-b.w * 0.48, b.h * 0.5, b.d * 0.48, 0.22, b.h + 0.16, 0.22, "#e2e8f0", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(b.w * 0.48, b.h * 0.5, b.d * 0.48, 0.22, b.h + 0.16, 0.22, "#e2e8f0", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(-b.w * 0.48, b.h * 0.5, -b.d * 0.48, 0.22, b.h + 0.16, 0.22, "#e2e8f0", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(b.w * 0.48, b.h * 0.5, -b.d * 0.48, 0.22, b.h + 0.16, 0.22, "#e2e8f0", b.x, baseY, b.z, b.yaw)
        );
        if (b.hasWing) {
          const wingH = b.h * 0.64;
          const wx = b.wingSide * (b.w * 0.35);
          wallParts.push(makeUrbanColoredBoxGeo(wx, wingH * 0.5, -b.d * 0.18, b.w * 0.46, wingH, b.d * 0.58, "#f8fafc", b.x, baseY, b.z, b.yaw));
          roofParts.push(makeUrbanColoredBoxGeo(wx, wingH + 0.07, -b.d * 0.18, b.w * 0.5, 0.12, b.d * 0.62, "#e2e8f0", b.x, baseY, b.z, b.yaw));
        }
        roofParts.push(
          makeUrbanColoredBoxGeo(0, 0.56, b.d * 0.5 + 0.04, b.w * 0.46, 1.06, 0.08, "#0284c7", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, 1.16, b.d * 0.5 + 0.28, b.w * 0.62, 0.12, 0.54, "#f8fafc", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, 1.24, b.d * 0.5 + 0.52, b.w * 0.64, 0.06, 0.08, "#0284c7", b.x, baseY, b.z, b.yaw)
        );
        // Stepped crown parapet cornice & mechanical penthouse louvers
        roofParts.push(
          makeUrbanColoredBoxGeo(0, b.h + 0.08, 0, b.w + 0.22, 0.16, b.d + 0.22, "#e2e8f0", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, b.h + 0.22, 0, b.w + 0.08, 0.12, b.d + 0.08, "#cbd5e1", b.x, baseY, b.z, b.yaw)
        );
        wallParts.push(makeUrbanColoredBoxGeo(0, b.h + 0.58, 0, b.w * 0.58, 0.82, b.d * 0.58, b.wallColor, b.x, baseY, b.z, b.yaw));
        roofParts.push(
          makeUrbanColoredBoxGeo(0, b.h + 0.62, 0, b.w * 0.60, 0.22, b.d * 0.60, "#334155", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, b.h + 1.04, 0, b.w * 0.66, 0.12, b.d * 0.66, "#cbd5e1", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(-b.w * 0.20, b.h + 1.22, -b.d * 0.16, 0.42, 0.26, 0.34, "#94a3b8", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(b.w * 0.20, b.h + 1.22, b.d * 0.14, 0.38, 0.24, 0.30, "#cbd5e1", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredCylGeo(0, b.h + 1.98, 0, 0.05, 0.10, 1.88, 8, "#f8fafc", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, b.h + 2.94, 0, 0.24, 0.24, 0.24, "#f59e0b", b.x, baseY, b.z, b.yaw)
        );
        for (let f = 0; f < b.floors; f++) {
          const wy = 1.04 + f * 1.06;
          if (wy > b.h - 0.34) break;
          winParts.push(
            makeUrbanWindowBoxGeo(0, wy, 0, b.w * 0.86, 0.58, b.d + 0.04, (i * 5 + f * 3) % 29, (i * 7 + f * 11) % 23, 1.8, b.x, baseY, b.z, b.yaw),
            makeUrbanWindowBoxGeo(0, wy, 0, b.w + 0.04, 0.58, b.d * 0.86, (i * 5 + f * 3 + 11) % 29, (i * 7 + f * 11 + 5) % 23, 1.8, b.x, baseY, b.z, b.yaw)
          );
          roofParts.push(
            makeUrbanColoredBoxGeo(0, wy - 0.34, 0, b.w + 0.12, 0.08, b.d + 0.12, "#cbd5e1", b.x, baseY, b.z, b.yaw),
            // Upper sun-shade brise-soleil brow over skyscraper window ribbons
            makeUrbanColoredBoxGeo(0, wy + 0.32, 0, b.w + 0.10, 0.05, b.d + 0.10, "#94a3b8", b.x, baseY, b.z, b.yaw)
          );
        }
      } else {
        roofParts.push(
          makeUrbanColoredBoxGeo(0, -0.72, 0, b.w * 1.07, 1.52, b.d * 1.07, "#383532", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, -0.02, 0.08, b.w * 1.28, 0.14, b.d * 1.36, "#32363c", b.x, baseY, b.z, b.yaw),
          // Base architectural plinth water-table trim
          makeUrbanColoredBoxGeo(0, 0.12, 0, b.w + 0.10, 0.18, b.d + 0.10, b.trimColor, b.x, baseY, b.z, b.yaw)
        );
        if (b.floors <= 2) {
          const yardW = b.w * 1.26;
          const yardD = b.d * 1.32;
          const wallH = 0.44;
          wallParts.push(
            makeUrbanColoredBoxGeo(-yardW * 0.5, wallH * 0.5, 0.06, 0.11, wallH, yardD, b.trimColor, b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(yardW * 0.5, wallH * 0.5, 0.06, 0.11, wallH, yardD, b.trimColor, b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(0, wallH * 0.5, -yardD * 0.5 + 0.06, yardW, wallH, 0.11, b.trimColor, b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(-yardW * 0.30, wallH * 0.5, yardD * 0.5 + 0.06, yardW * 0.40, wallH, 0.11, b.trimColor, b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(yardW * 0.30, wallH * 0.5, yardD * 0.5 + 0.06, yardW * 0.40, wallH, 0.11, b.trimColor, b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(-yardW * 0.11, wallH * 0.65, yardD * 0.5 + 0.06, 0.18, wallH * 1.3, 0.18, b.wallColor, b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(yardW * 0.11, wallH * 0.65, yardD * 0.5 + 0.06, 0.18, wallH * 1.3, 0.18, b.wallColor, b.x, baseY, b.z, b.yaw)
          );
        }
        wallParts.push(makeUrbanColoredBoxGeo(0, b.h * 0.5, 0, b.w, b.h, b.d, b.wallColor, b.x, baseY, b.z, b.yaw));
        if (b.hasWing) {
          const wingH = Math.max(1.25, b.h * 0.68);
          const wingW = b.w * 0.52;
          const wingD = b.d * 0.64;
          const wx = b.wingSide * (b.w * 0.34);
          const wz = -b.d * 0.24;
          wallParts.push(makeUrbanColoredBoxGeo(wx, wingH * 0.5, wz, wingW, wingH, wingD, b.trimColor, b.x, baseY, b.z, b.yaw));
          roofParts.push(makeUrbanColoredBoxGeo(wx, wingH + 0.08, wz, wingW + 0.16, 0.14, wingD + 0.16, b.roofColor, b.x, baseY, b.z, b.yaw));
        }
        if (b.roofStyle === "pitched") {
          roofParts.push(
            makeUrbanColoredBoxGeo(0, b.h + 0.06, 0, b.w + 0.36, 0.11, b.d + 0.36, b.roofColor, b.x, baseY, b.z, b.yaw),
            makeUrbanPitchedRoofGeo(0, b.h + 0.44, 0, b.w + 0.32, 0.68, b.d + 0.32, b.roofColor, b.x, baseY, b.z, b.yaw),
            // Ridge cap beam along pitched roof peak
            makeUrbanColoredBoxGeo(0, b.h + 0.78, 0, b.w * 0.78, 0.08, 0.14, b.trimColor, b.x, baseY, b.z, b.yaw)
          );
          if (b.hasChimney) {
            wallParts.push(makeUrbanColoredBoxGeo(b.w * 0.22, b.h + 0.56, -b.d * 0.18, 0.26, 0.42, 0.26, "#7c4d3e", b.x, baseY, b.z, b.yaw));
            roofParts.push(makeUrbanColoredBoxGeo(b.w * 0.22, b.h + 0.79, -b.d * 0.18, 0.32, 0.06, 0.32, "#475569", b.x, baseY, b.z, b.yaw));
          }
        } else if (b.roofStyle === "stepped") {
          roofParts.push(makeUrbanColoredBoxGeo(0, b.h + 0.08, 0, b.w + 0.22, 0.14, b.d + 0.22, b.trimColor, b.x, baseY, b.z, b.yaw));
          wallParts.push(makeUrbanColoredBoxGeo(0, b.h + 0.36, 0, b.w * 0.54, 0.46, b.d * 0.54, b.wallColor, b.x, baseY, b.z, b.yaw));
          roofParts.push(makeUrbanColoredBoxGeo(0, b.h + 0.63, 0, b.w * 0.60, 0.12, b.d * 0.60, b.roofColor, b.x, baseY, b.z, b.yaw));
        } else {
          // Flat roof with recessed parapet coping rim
          roofParts.push(
            makeUrbanColoredBoxGeo(0, b.h + 0.08, 0, b.w + 0.22, 0.15, b.d + 0.22, b.trimColor, b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(0, b.h + 0.16, 0, b.w * 0.86, 0.06, b.d * 0.86, b.roofColor, b.x, baseY, b.z, b.yaw)
          );
        }
        roofParts.push(
          makeUrbanColoredBoxGeo(0, 0.42, b.d * 0.5 + 0.025, Math.min(0.84, b.w * 0.30), 0.78, 0.06, "#141b26", b.x, baseY, b.z, b.yaw),
          makeUrbanColoredBoxGeo(0, 0.84, b.d * 0.5 + 0.04, Math.min(0.96, b.w * 0.36), 0.08, 0.09, b.trimColor, b.x, baseY, b.z, b.yaw)
        );
        if (b.hasAwning) {
          roofParts.push(
            makeUrbanColoredBoxGeo(0, 0.98, b.d * 0.5 + 0.24, b.w * 0.76, 0.12, 0.46, b.accentColor, b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(0, 0.99, b.d * 0.5 + 0.24, b.w * 0.22, 0.13, 0.47, "#f8fafc", b.x, baseY, b.z, b.yaw)
          );
        }
        if (b.hasPolytank) {
          roofParts.push(
            makeUrbanColoredBoxGeo(-b.w * 0.24, b.h + 0.16, -b.d * 0.22, 0.52, 0.08, 0.52, "#334155", b.x, baseY, b.z, b.yaw),
            makeUrbanColoredCylGeo(-b.w * 0.24, b.h + 0.44, -b.d * 0.22, 0.24, 0.24, 0.52, 10, "#0284c7", b.x, baseY, b.z, b.yaw),
            makeUrbanColoredCylGeo(-b.w * 0.24, b.h + 0.72, -b.d * 0.22, 0.12, 0.12, 0.08, 8, "#0f172a", b.x, baseY, b.z, b.yaw)
          );
        }
        if (b.hasSolar) {roofParts.push(makeUrbanColoredBoxGeo(b.w * 0.22, b.h + 0.22, 0.10, 0.78, 0.09, 0.54, "#0f172a", b.x, baseY, b.z, b.yaw));}
        // Real-world downtown Ghana rooftop & facade micro-details (AC condensers, DSTV dishes, balcony rails)
        if (i % 2 === 0 && b.floors >= 2) {
          roofParts.push(
            makeUrbanColoredBoxGeo(b.w * 0.5 + 0.10, 1.24, b.d * 0.18, 0.18, 0.24, 0.32, "#e2e8f0", b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(b.w * 0.5 + 0.19, 1.24, b.d * 0.18, 0.03, 0.16, 0.16, "#1e293b", b.x, baseY, b.z, b.yaw)
          );
        }
        if (i % 5 === 0 && b.roofStyle !== "pitched") {
          roofParts.push(
            makeUrbanColoredCylGeo(b.w * 0.28, b.h + 0.32, -b.d * 0.24, 0.03, 0.04, 0.34, 6, "#94a3b8", b.x, baseY, b.z, b.yaw),
            makeUrbanColoredCylGeo(b.w * 0.28, b.h + 0.48, -b.d * 0.20, 0.24, 0.08, 0.08, 8, "#f8fafc", b.x, baseY, b.z, b.yaw)
          );
        }
        for (let f = 0; f < b.floors; f++) {
          const wy = 0.84 + f * 1.02;
          if (wy > b.h - 0.30) break;
          const uShiftA = (i * 5 + f * 3) % 29;
          const vShiftA = (i * 7 + f * 11) % 23;
          const uShiftB = (i * 5 + f * 3 + 13) % 29;
          const vShiftB = (i * 7 + f * 11 + 7) % 23;
          const uScaleW = b.w >= 3.4 ? 1.5 : 1.0;
          const uScaleD = b.d >= 3.4 ? 1.5 : 1.0;
          winParts.push(
            makeUrbanWindowBoxGeo(0, wy, 0, b.w * 0.78, 0.46, b.d + 0.04, uShiftA, vShiftA, uScaleW, b.x, baseY, b.z, b.yaw),
            makeUrbanWindowBoxGeo(0, wy, 0, b.w + 0.04, 0.46, b.d * 0.78, uShiftB, vShiftB, uScaleD, b.x, baseY, b.z, b.yaw)
          );
          roofParts.push(
            makeUrbanColoredBoxGeo(0, wy - 0.26, 0, b.w * 0.82, 0.06, b.d + 0.08, b.trimColor, b.x, baseY, b.z, b.yaw),
            makeUrbanColoredBoxGeo(0, wy - 0.26, 0, b.w + 0.08, 0.06, b.d * 0.82, b.trimColor, b.x, baseY, b.z, b.yaw),
            // Protruding tropical window rain-hood lintel brow
            makeUrbanColoredBoxGeo(0, wy + 0.26, 0, b.w * 0.82, 0.05, b.d + 0.11, b.trimColor, b.x, baseY, b.z, b.yaw)
          );
          if (f >= 1 && b.w >= 2.8 && i % 3 === 0) {
            roofParts.push(
              makeUrbanColoredBoxGeo(0, wy - 0.28, b.d * 0.5 + 0.16, b.w * 0.46, 0.06, 0.28, b.trimColor, b.x, baseY, b.z, b.yaw),
              makeUrbanColoredBoxGeo(0, wy - 0.06, b.d * 0.5 + 0.28, b.w * 0.46, 0.04, 0.04, "#1e293b", b.x, baseY, b.z, b.yaw)
            );
          }
        }
      }
      if (b.hasCozyGlow) {
        const s = Math.sin(b.yaw);
        const c = Math.cos(b.yaw);
        const frontOffset = b.d * 0.5 + 1.15;
        const gx = b.x + frontOffset * s;
        const gz = b.z + frontOffset * c;
        spills.push({x: gx, y: getObuasiTerrainHeight(gx, gz) + 0.09, z: gz, yaw: b.yaw, scale: Math.max(3.6, b.w * 1.45),});
      }
      if (b.archetype === "slum") continue;
      let bestScore = Infinity;
      let bestDist = Infinity;
      let bestRx = b.x;
      let bestRz = b.z;
      let bestHalfW = 1.6;
      for (let rIdx = 0; rIdx < prioritizedConnectRoads.length; rIdx++) {
        const { road, penalty } = prioritizedConnectRoads[rIdx];
        const res = closestPointOnPolyline(b.x, b.z, road.points);
        const edgeD = res.dist - road.width * 0.5;
        let pathPenalty = penalty;
        for (let step = 1; step <= 3; step++) {
          const t = step / 4;
          const mx = b.x + (res.x - b.x) * t;
          const mz = b.z + (res.z - b.z) * t;
          if (getRailDist(mx, mz) < 1.5) pathPenalty += 75;
          if (getStreamDist(mx, mz) < 0.8) pathPenalty += 24;
        }
        const score = edgeD + pathPenalty;
        if (score < bestScore) {
          bestScore = score;
          bestDist = edgeD;
          bestRx = res.x;
          bestRz = res.z;
          bestHalfW = road.width * 0.5;
        }
      }
      const padEdge = Math.max(b.w, b.d) * 0.5;
      if (bestDist - padEdge > 1.8 && bestDist < 32) {
        const dx = bestRx - b.x;
        const dz = bestRz - b.z;
        const fullL = Math.hypot(dx, dz) || 1;
        const ux = dx / fullL;
        const uz = dz / fullL;
        const sx = b.x + ux * (padEdge * 0.92);
        const sz = b.z + uz * (padEdge * 0.92);
        const ex = bestRx - ux * (bestHalfW * 0.45);
        const ez = bestRz - uz * (bestHalfW * 0.45);
        if (Math.hypot(ex - sx, ez - sz) > 1.6) {
          let blockedPath = false;
          for (let step = 1; step <= 3 && !blockedPath; step++) {
            const t = step / 4;
            const mx = sx + (ex - sx) * t;
            const mz = sz + (ez - sz) * t;
            if (getStreamDist(mx, mz) < 0.7 || getStreamBridgeDist(mx, mz, true) < 1.2 || getRailDist(mx, mz) < 1.3) {blockedPath = true; break;}
            for (let j = 0; j < placements.length; j++) {
              if (j === i) continue;
              const ob = placements[j];
              if (Math.abs(mx - ob.x) < ob.w * 0.54 && Math.abs(mz - ob.z) < ob.d * 0.54) {blockedPath = true; break;}
            }
          }
          if (!blockedPath) {
            const px = -uz;
            const pz = ux;
            const wiggle = (i % 2 === 0 ? 1 : -1) * Math.min(0.85, fullL * 0.06);
            const midX = (sx + ex) * 0.5 + px * wiggle;
            const midZ = (sz + ez) * 0.5 + pz * wiggle;
            trailParts.push(buildTerrainRibbon([[sx, sz], [midX, midZ], [ex, ez],], 0.82, 0.115, 2.0, 0, getWalkableSurfaceHeight));
          }
        }
      }
    }
    const mWall = mergeGeometries(wallParts, false);
    const mRoof = mergeGeometries(roofParts, false);
    const mWin = winParts.length > 0 ? mergeGeometries(winParts, false) : null;
    const mTrails = trailParts.length > 0 ? mergeGeometriesSimple(trailParts) : null;
    wallParts.forEach((g) => g.dispose());
    roofParts.forEach((g) => g.dispose());
    winParts.forEach((g) => g.dispose());
    trailParts.forEach((g) => g.dispose());
    return {wallGeo: mWall, roofGeo: mRoof, windowGeo: mWin, urbanTrailGeo: mTrails, cozySpills: spills,};
  }, [placements]);
  const { wallMat, roofMat, winMat, spillMat, asphaltPBR } = useMemo(() => {
    const wPBR = getRealisticBuildingWallPBR();
    const rPBR = getRealisticRoofPBR();
    const aPBR = getRealisticAsphaltPBR();
    const ramp = toonRamp();
    const wMat = new THREE.MeshToonMaterial({color: "#ffffff", map: wPBR.map, vertexColors: true, gradientMap: ramp});
    const rMat = new THREE.MeshToonMaterial({color: "#ffffff", map: rPBR.map, vertexColors: true, gradientMap: ramp});
    const vWinMat = windowFacadeMat("obuasi_urban_win_1r", {cols: 4, rows: 1, warmBias: 0.78, coolBias: 0.16, litRatio: 0.46, glassHex: "#15273c", mullionHex: "#18202c", seed: 509,});
    const sMat = new THREE.MeshBasicMaterial({map: softPoolTexture(), color: "#ffb454", transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending,});
    return { wallMat: wMat, roofMat: rMat, winMat: vWinMat, spillMat: sMat, asphaltPBR: aPBR };
  }, []);
  const spillRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    if (!spillRef.current || cozySpills.length === 0) return;
    const dummy = new THREE.Object3D();
    cozySpills.forEach((sp, idx) => {
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.rotation.set(-Math.PI / 2, 0, sp.yaw);
      dummy.scale.set(sp.scale, sp.scale * 0.85, 1);
      dummy.updateMatrix();
      spillRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    spillRef.current.instanceMatrix.needsUpdate = true;
    spillRef.current.computeBoundingSphere();
  }, [cozySpills, isNight]);
  useEffect(() => {
    return () => {
      wallGeo.dispose();
      roofGeo.dispose();
      windowGeo?.dispose();
      urbanTrailGeo?.dispose();
    };
  }, [wallGeo, roofGeo, windowGeo, urbanTrailGeo]);
  const lastBldgWetRef = useRef(-1);
  useFrame(() => {
    const wet = LIVE_GRAPHICS_STATE.wetness;
    if (Math.abs(wet - lastBldgWetRef.current) <= 0.002) return;
    lastBldgWetRef.current = wet;
    wallMat.color.setScalar(1.0 - wet * 0.14);
    roofMat.color.setScalar(1.0 - wet * 0.18);
  });
  useEffect(() => {
    return () => {
      wallMat.dispose();
      roofMat.dispose();
      spillMat.dispose();
    };
  }, [wallMat, roofMat, spillMat]);
  return (
    <group name="empire-dense-urban-buildings">
      {urbanTrailGeo && (
        <mesh geometry={urbanTrailGeo} receiveShadow>
          <meshStandardMaterial
            color="#b4bcc6"
            map={asphaltPBR.map}
            normalMap={asphaltPBR.normalMap}
            normalScale={URBAN_TRAIL_NORMAL_SCALE}
            roughnessMap={asphaltPBR.roughnessMap}
            roughness={0.94}
            metalness={0.03}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      )}
      <mesh geometry={wallGeo} material={wallMat} castShadow={!perf.isLowSpec && !perf.isMobile && perf.shadows !== false} receiveShadow={!perf.isLowSpec && perf.shadows !== false} />
      <mesh geometry={roofGeo} material={roofMat} castShadow={!perf.isLowSpec && !perf.isMobile && perf.shadows !== false} receiveShadow={!perf.isLowSpec && perf.shadows !== false} />
      {windowGeo && <mesh geometry={windowGeo} material={winMat} />}
      {isNight && cozySpills.length > 0 && (<instancedMesh ref={spillRef} args={[undefined, undefined, cozySpills.length]} material={spillMat} raycast={() => null} > <planeGeometry args={[1, 1]} /> </instancedMesh>)}
    </group>
  );
});
interface TreePlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
  tint: string;
}
interface PalmPlacement {
  x: number;
  y: number;
  z: number;
  h: number;
  rotY: number;
  lean: number;
  tint: string;
}
interface ForagePlacement {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  rotY: number;
  tint: string;
}
interface ShrubPlacement {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
  tint: string;
}
interface BoulderPlacement {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
  tint: string;
}
interface LogPlacement {
  x: number;
  y: number;
  z: number;
  len: number;
  rad: number;
  rotY: number;
}
const TREE_TINTS = ["#1e5226", "#26632d", "#2f7236", "#387d3d", "#23592c", "#418842", "#2c6734", "#366f32",];
const PALM_TINTS = ["#347a2f", "#408a35", "#2d6b29", "#4f943c"];
const BANANA_TINTS = ["#559c39", "#65ab3e", "#468930", "#72b444"];
const FORAGE_TINTS = ["#3c8233", "#4c943c", "#5ba344", "#336e2c", "#6cb04b", "#458636", "#789d42",];
const SHRUB_TINTS = ["#285e2b", "#357335", "#42843e", "#1e4d23", "#4f8f46", "#b84438", "#d4882a",];
const BOULDER_TINTS = ["#786658", "#8f6246", "#645a52", "#5c534a"];
function createCrossedForageGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI) / 3;
    const p = new THREE.PlaneGeometry(0.85, 0.72, 1, 2);
    const pos = p.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const py = pos.getY(v) + 0.36;
      const px = pos.getX(v);
      const hFrac = py / 0.72;
      pos.setX(v, px * (1 - hFrac * 0.48));
      pos.setY(v, py);
      pos.setZ(v, hFrac * hFrac * 0.14);
    }
    p.rotateY(angle);
    parts.push(p);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  merged.computeVertexNormals();
  return merged;
}
const LushForestCanopy = memo(function LushForestCanopy() {
  const perf = useMapPerfProfile();
  const { trees, palms, bananas, forage, shrubs, boulders, logs } = useMemo(() => {
    const rng = mulberry32(991177);
    const treeList: TreePlacement[] = [];
    const palmList: PalmPlacement[] = [];
    const bananaList: ForagePlacement[] = [];
    const forageList: ForagePlacement[] = [];
    const shrubList: ShrubPlacement[] = [];
    const boulderList: BoulderPlacement[] = [];
    const logList: LogPlacement[] = [];
    const reserved: Array<[number, number, number]> = [];
    for (const [px, pz] of NEW_LAND_COORDS) reserved.push([px, pz, 4.6]);
    for (const [fx, fz] of NEW_FACILITY_COORDS) reserved.push([fx, fz, 4.6]);
    for (const cf of Object.values(NEW_CORE_FACILITY_SITES)) reserved.push([cf.x, cf.z, 6.2]);
    for (const ef of EXTRA_FACILITY_SITES) reserved.push([ef.x, ef.z, 6.0]);
    for (const b of EMPIRE_BUILDINGS_LIST) {const clearR = Math.max(b.hw, b.hd) * (b.source === "mega" ? 1.05 : 1.52) + (b.source === "mega" ? 4.2 : 1.6); reserved.push([b.x, b.z, clearR]);}
    for (const rs of Object.values(RIVAL_STRONGHOLD_SITES)) {reserved.push([rs.x, rs.z, 5.8]);}
    for (const gs of getGalamseySitePlacements()) {reserved.push([gs.bankX, gs.bankZ, 8.8]); reserved.push([gs.streamX + gs.nx * 1.5, gs.streamZ + gs.nz * 1.5, 5.8]);}
    reserved.push([QUARRY_SITE.x, QUARRY_SITE.z, QUARRY_SITE.radius + 3.8]);
    reserved.push([-81.5, -8, 10.0]);
    reserved.push([21.5, 20.5, 6.4]);
    reserved.push([-2.4, -43.2, 11.5]);
    for (const pk of MOUNTAIN_PEAKS.slice(0, 2)) reserved.push([pk.x, pk.z, 9.5]);
    const isReservedOrMega = (x: number, z: number, pad = 0) => {
      if (isBlockedByProceduralBuilding(x, z, Math.max(0.45, pad + 0.55))) return true;
      if (getStreamBridgeDist(x, z, true) < 2.2 + Math.max(0, pad)) return true;
      if (getDrivewayApronDist(x, z) < 1.25 + Math.max(0, pad)) return true;
      for (let m = 0; m < RAW_MEGA_TERRAINS.length; m++) {const mp = RAW_MEGA_TERRAINS[m]; if (Math.abs(x - mp.x) < mp.rx * 0.92 + pad && Math.abs(z - mp.z) < mp.rz * 0.92 + pad) {return true;}}
      for (let r = 0; r < reserved.length; r++) {
        const dx = x - reserved[r][0];
        const dz = z - reserved[r][1];
        const rad = reserved[r][2] + pad;
        if (dx * dx + dz * dz < rad * rad) return true;
      }
      return false;
    };
    const step = 4.25;
    for (let gx = -MAP_HALF_W - 44; gx <= MAP_HALF_W + 44; gx += step) {
      for (let gz = -MAP_HALF_D - 38; gz <= MAP_HALF_D + 38; gz += step) {
        const x = gx + (rng() - 0.5) * step * 0.78;
        const z = gz + (rng() - 0.5) * step * 0.78;
        const urban = getUrbanClusterAt(x, z);
        if (urban && rng() > 0.34) continue;
        if (isInDenseSlumPocket(x, z)) continue;
        if (getCoastSignedDist(x, z) > -8.6) continue;
        if (isPointInGreenPitch(x, z)) continue;
        if (getNearestRoadDist(x, z).dist < (urban ? 2.15 : 2.05)) continue;
        if (getSubRoadDist(x, z) < 1.65) continue;
        if (getDirtRoadDist(x, z) < 1.65) continue;
        if (getHunterTrailDist(x, z) < 1.15) continue;
        if (getAccessTrailDist(x, z) < 1.15) continue;
        if (getRailDist(x, z) < 2.75) continue;
        if (getStreamDist(x, z) < 1.45) continue;
        if (Math.abs(x - 124) < 26 && z > 168) continue;
        if (isReservedOrMega(x, z, 0.35)) continue;
        const outOfBounds = Math.abs(x) > MAP_HALF_W || Math.abs(z) > MAP_HALF_D;
        if (outOfBounds && rng() > 0.78) continue;
        if (!outOfBounds && !urban && rng() > 0.93) continue;
        const y = getObuasiTerrainHeight(x, z);
        if (y > 14.8 || y < 0.08) continue;
        const emergentRoll = rng();
        const scale = urban ? 0.42 + rng() * 0.30 : emergentRoll < 0.14 ? 1.38 + rng() * 0.46 : 0.68 + rng() * 0.76;
        treeList.push({x, y, z, scale, tint: TREE_TINTS[Math.floor(rng() * TREE_TINTS.length)],});
      }
    }
    for (let i = 0; i < 620 && palmList.length < 480; i++) {
      const x = (rng() - 0.5) * (MAP_HALF_W * 2.15);
      const z = (rng() - 0.5) * (MAP_HALF_D * 2.15);
      const coastD = getCoastSignedDist(x, z);
      if (coastD > -4.8) continue;
      if (Math.abs(x - 124) < 26 && z > 168) continue;
      if (isPointInGreenPitch(x, z)) continue;
      const urban = getUrbanClusterAt(x, z);
      if (urban && rng() > 0.32) continue;
      if (isInDenseSlumPocket(x, z)) continue;
      if (getNearestRoadDist(x, z).dist < 1.65) continue;
      if (getSubRoadDist(x, z) < 1.35) continue;
      if (getDirtRoadDist(x, z) < 1.35) continue;
      if (getHunterTrailDist(x, z) < 0.95) continue;
      if (getAccessTrailDist(x, z) < 0.95) continue;
      if (getRailDist(x, z) < 2.45) continue;
      if (getStreamDist(x, z) < 1.05) continue;
      if (isReservedOrMega(x, z, 0.25)) continue;
      const y = getObuasiTerrainHeight(x, z);
      if (y > 10.5 || y < 0.05) continue;
      palmList.push({x, y, z, h: 2.3 + rng() * 2.2, rotY: rng() * Math.PI * 2, lean: (rng() - 0.5) * 0.22, tint: PALM_TINTS[Math.floor(rng() * PALM_TINTS.length)],});
    }
    for (let i = 0; i < 580 && bananaList.length < 420; i++) {
      const x = (rng() - 0.5) * (MAP_HALF_W * 2.08);
      const z = (rng() - 0.5) * (MAP_HALF_D * 2.08);
      if (getCoastSignedDist(x, z) > -6.5) continue;
      if (Math.abs(x - 124) < 26 && z > 168) continue;
      if (isPointInGreenPitch(x, z)) continue;
      const urban = getUrbanClusterAt(x, z);
      if (urban && urban.density === "core") continue;
      if (isInDenseSlumPocket(x, z)) continue;
      if (getNearestRoadDist(x, z).dist < 1.35) continue;
      if (getSubRoadDist(x, z) < 1.15) continue;
      if (getDirtRoadDist(x, z) < 1.15) continue;
      if (getHunterTrailDist(x, z) < 0.85) continue;
      if (getAccessTrailDist(x, z) < 0.85) continue;
      if (getRailDist(x, z) < 2.2) continue;
      if (getStreamDist(x, z) < 0.85) continue;
      if (isReservedOrMega(x, z, 0.15)) continue;
      const y = getObuasiTerrainHeight(x, z);
      if (y > 9.5 || y < 0.08) continue;
      bananaList.push({x, y, z, sx: 0.72 + rng() * 0.55, sy: 0.72 + rng() * 0.55, rotY: rng() * Math.PI * 2, tint: BANANA_TINTS[Math.floor(rng() * BANANA_TINTS.length)],});
    }
    const forageTarget = perf.isLowSpec ? 1400 : 2800;
    for (let i = 0; i < forageTarget * 2 && forageList.length < forageTarget; i++) {
      const x = (rng() - 0.5) * (MAP_HALF_W * 2.16);
      const z = (rng() - 0.5) * (MAP_HALF_D * 2.16);
      const coastD = getCoastSignedDist(x, z);
      if (coastD > -5.5) continue;
      if (Math.abs(x - 124) < 26 && z > 168) continue;
      if (isPointInGreenPitch(x, z)) continue;
      if (isInDenseSlumPocket(x, z) && rng() > 0.12) continue;
      if (getNearestRoadDist(x, z).dist < 0.95) continue;
      if (getSubRoadDist(x, z) < 0.85) continue;
      if (getDirtRoadDist(x, z) < 0.75) continue;
      if (getHunterTrailDist(x, z) < 0.55) continue;
      if (getAccessTrailDist(x, z) < 0.6) continue;
      if (getRailDist(x, z) < 2.0) continue;
      if (getStreamDist(x, z) < 0.65) continue;
      if (isReservedOrMega(x, z, -0.25)) continue;
      const y = getObuasiTerrainHeight(x, z);
      if (y > 14.5 || y < 0.05) continue;
      const slopeCheck = Math.hypot(getObuasiTerrainHeight(x + 1.0, z) - getObuasiTerrainHeight(x - 1.0, z), getObuasiTerrainHeight(x, z + 1.0) - getObuasiTerrainHeight(x, z - 1.0));
      if (slopeCheck > 0.92) continue;
      forageList.push({x, y, z, sx: 0.78 + rng() * 1.15, sy: 0.65 + rng() * 0.95, rotY: rng() * Math.PI * 2, tint: FORAGE_TINTS[Math.floor(rng() * FORAGE_TINTS.length)],});
    }
    const shrubTarget = perf.isLowSpec ? 650 : 1200;
    for (let i = 0; i < shrubTarget * 2 && shrubList.length < shrubTarget; i++) {
      const x = (rng() - 0.5) * (MAP_HALF_W * 2.18);
      const z = (rng() - 0.5) * (MAP_HALF_D * 2.18);
      if (getCoastSignedDist(x, z) > -5.0) continue;
      if (Math.abs(x - 124) < 26 && z > 168) continue;
      if (isPointInGreenPitch(x, z)) continue;
      const urban = getUrbanClusterAt(x, z);
      if (urban && rng() > 0.25) continue;
      if (isInDenseSlumPocket(x, z)) continue;
      if (getNearestRoadDist(x, z).dist < 1.15) continue;
      if (getSubRoadDist(x, z) < 1.0) continue;
      if (getDirtRoadDist(x, z) < 0.9) continue;
      if (getHunterTrailDist(x, z) < 0.7) continue;
      if (getAccessTrailDist(x, z) < 0.75) continue;
      if (getRailDist(x, z) < 2.2) continue;
      if (getStreamDist(x, z) < 0.65) continue;
      if (isReservedOrMega(x, z, 0.1)) continue;
      const y = getObuasiTerrainHeight(x, z);
      if (y > 14.5 || y < 0.05) continue;
      const slopeCheck = Math.hypot(getObuasiTerrainHeight(x + 1.0, z) - getObuasiTerrainHeight(x - 1.0, z), getObuasiTerrainHeight(x, z + 1.0) - getObuasiTerrainHeight(x, z - 1.0));
      if (slopeCheck > 1.05) continue;
      const baseS = 0.55 + rng() * 0.85;
      const isFloral = rng() < 0.14;
      shrubList.push({
        x,
        y: y + baseS * 0.22,
        z,
        sx: baseS * (1.1 + rng() * 0.5),
        sy: baseS * (0.62 + rng() * 0.35),
        sz: baseS * (1.1 + rng() * 0.5),
        rotY: rng() * Math.PI * 2,
        tint: isFloral ? SHRUB_TINTS[5 + Math.floor(rng() * 2)] : SHRUB_TINTS[Math.floor(rng() * 5)],
      });
    }
    for (let i = 0; i < 620 && boulderList.length < 480; i++) {
      const x = (rng() - 0.5) * (MAP_HALF_W * 2.18);
      const z = (rng() - 0.5) * (MAP_HALF_D * 2.18);
      const coastD = getCoastSignedDist(x, z);
      if (coastD > 1.2) continue;
      if (Math.abs(x - 124) < 26 && z > 168) continue;
      const urban = getUrbanClusterAt(x, z);
      if (urban && rng() > 0.10) continue;
      if (isInDenseSlumPocket(x, z)) continue;
      if (isPointInGreenPitch(x, z)) continue;
      const rd = getNearestRoadDist(x, z).dist;
      if (rd < 1.25 || (urban && rd < 1.85)) continue;
      if (getSubRoadDist(x, z) < 1.25) continue;
      if (getDirtRoadDist(x, z) < 1.35) continue;
      if (getHunterTrailDist(x, z) < 0.9) continue;
      if (getAccessTrailDist(x, z) < 0.95) continue;
      if (getRailDist(x, z) < 2.4) continue;
      if (getStreamDist(x, z) < 0.65) continue;
      if (isReservedOrMega(x, z, 0.25)) continue;
      const y = getObuasiTerrainHeight(x, z);
      const baseS = 0.48 + rng() * 0.85;
      boulderList.push({
        x,
        y: y + baseS * 0.22,
        z,
        sx: baseS * (0.9 + rng() * 0.65),
        sy: baseS * (0.62 + rng() * 0.48),
        sz: baseS * (0.9 + rng() * 0.65),
        rotY: rng() * Math.PI * 2,
        tint: BOULDER_TINTS[Math.floor(rng() * BOULDER_TINTS.length)],
      });
    }
    for (let i = 0; i < 240 && logList.length < 180; i++) {
      const x = (rng() - 0.5) * (MAP_HALF_W * 2.10);
      const z = (rng() - 0.5) * (MAP_HALF_D * 2.10);
      if (getCoastSignedDist(x, z) > -9.0) continue;
      if (getUrbanClusterAt(x, z)) continue;
      if (isInDenseSlumPocket(x, z)) continue;
      if (isPointInGreenPitch(x, z)) continue;
      if (getNearestRoadDist(x, z).dist < 2.2) continue;
      if (getSubRoadDist(x, z) < 1.8) continue;
      if (getDirtRoadDist(x, z) < 1.8) continue;
      if (getHunterTrailDist(x, z) < 1.2) continue;
      if (getRailDist(x, z) < 3.0) continue;
      if (getStreamDist(x, z) < 1.05) continue;
      if (isReservedOrMega(x, z, 1.0)) continue;
      const y = getObuasiTerrainHeight(x, z);
      if (y > 12.5 || y < 0.15) continue;
      logList.push({x, y: y + 0.14, z, len: 1.8 + rng() * 2.4, rad: 0.18 + rng() * 0.14, rotY: rng() * Math.PI * 2,});
    }
    return {trees: treeList, palms: palmList, bananas: bananaList, forage: forageList, shrubs: shrubList, boulders: boulderList, logs: logList,};
  }, [perf.isLowSpec]);
  const orgGeos = useMemo(() => getOrganicAndPropGeos(), []);
  const { forageGeo, rockPBR } = useMemo(() => {
    return {forageGeo: createCrossedForageGeo(), rockPBR: getRealisticRockPBR(),};
  }, []);
  useEffect(() => {
    return () => {
      forageGeo.dispose();
    };
  }, [forageGeo]);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownLowRef = useRef<THREE.InstancedMesh>(null);
  const crownHighRef = useRef<THREE.InstancedMesh>(null);
  const palmTrunkRef = useRef<THREE.InstancedMesh>(null);
  const palmCrownRef = useRef<THREE.InstancedMesh>(null);
  const bananaRef = useRef<THREE.InstancedMesh>(null);
  const forageRef = useRef<THREE.InstancedMesh>(null);
  const shrubRef = useRef<THREE.InstancedMesh>(null);
  const boulderRef = useRef<THREE.InstancedMesh>(null);
  const logRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    if (trunkRef.current && crownLowRef.current && crownHighRef.current && trees.length > 0) {
      trees.forEach((t, i) => {
        const s = t.scale;
        dummy.position.set(t.x, t.y + 0.88 * s, t.z);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.scale.set(0.32 * s, 2.75 * s, 0.32 * s);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, dummy.matrix);
        dummy.position.set(t.x, t.y + 2.45 * s, t.z);
        dummy.scale.set(1.65 * s, 1.45 * s, 1.65 * s);
        dummy.updateMatrix();
        crownLowRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(t.tint);
        crownLowRef.current!.setColorAt(i, col);
        dummy.position.set(t.x + 0.24 * s, t.y + 3.35 * s, t.z - 0.18 * s);
        dummy.scale.set(1.18 * s, 1.12 * s, 1.18 * s);
        dummy.updateMatrix();
        crownHighRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(t.tint).offsetHSL(0.012, 0.04, 0.06);
        crownHighRef.current!.setColorAt(i, col);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      trunkRef.current.computeBoundingSphere();
      crownLowRef.current.instanceMatrix.needsUpdate = true;
      if (crownLowRef.current.instanceColor) crownLowRef.current.instanceColor.needsUpdate = true;
      crownLowRef.current.computeBoundingSphere();
      crownHighRef.current.instanceMatrix.needsUpdate = true;
      if (crownHighRef.current.instanceColor) crownHighRef.current.instanceColor.needsUpdate = true;
      crownHighRef.current.computeBoundingSphere();
    }
    if (palmTrunkRef.current && palmCrownRef.current && palms.length > 0) {
      palms.forEach((p, i) => {
        dummy.position.set(p.x, p.y + p.h * 0.42, p.z);
        dummy.rotation.set(p.lean, p.rotY, p.lean * 0.6);
        dummy.scale.set(0.20, p.h * 1.18, 0.20);
        dummy.updateMatrix();
        palmTrunkRef.current!.setMatrixAt(i, dummy.matrix);
        const topX = p.x + Math.sin(p.lean * 0.6) * p.h * 0.32;
        const topZ = p.z + Math.sin(p.lean) * p.h * 0.32;
        dummy.position.set(topX, p.y + p.h, topZ);
        dummy.rotation.set(0, p.rotY, 0);
        const cs = 0.85 + (p.h - 2.3) * 0.18;
        dummy.scale.set(cs, cs, cs);
        dummy.updateMatrix();
        palmCrownRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(p.tint);
        palmCrownRef.current!.setColorAt(i, col);
      });
      palmTrunkRef.current.instanceMatrix.needsUpdate = true;
      palmTrunkRef.current.computeBoundingSphere();
      palmCrownRef.current.instanceMatrix.needsUpdate = true;
      if (palmCrownRef.current.instanceColor) palmCrownRef.current.instanceColor.needsUpdate = true;
      palmCrownRef.current.computeBoundingSphere();
    }
    if (bananaRef.current && bananas.length > 0) {
      bananas.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.sx, b.sy, b.sx);
        dummy.updateMatrix();
        bananaRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(b.tint);
        bananaRef.current!.setColorAt(i, col);
      });
      bananaRef.current.instanceMatrix.needsUpdate = true;
      if (bananaRef.current.instanceColor) bananaRef.current.instanceColor.needsUpdate = true;
      bananaRef.current.computeBoundingSphere();
    }
    if (forageRef.current && forage.length > 0) {
      forage.forEach((f, i) => {
        dummy.position.set(f.x, f.y + 0.02, f.z);
        dummy.rotation.set(0, f.rotY, 0);
        dummy.scale.set(f.sx, f.sy, f.sx);
        dummy.updateMatrix();
        forageRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(f.tint);
        forageRef.current!.setColorAt(i, col);
      });
      forageRef.current.instanceMatrix.needsUpdate = true;
      if (forageRef.current.instanceColor) forageRef.current.instanceColor.needsUpdate = true;
      forageRef.current.computeBoundingSphere();
    }
    if (shrubRef.current && shrubs.length > 0) {
      shrubs.forEach((s, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.set(s.sx, s.sy, s.sz);
        dummy.updateMatrix();
        shrubRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(s.tint);
        shrubRef.current!.setColorAt(i, col);
      });
      shrubRef.current.instanceMatrix.needsUpdate = true;
      if (shrubRef.current.instanceColor) shrubRef.current.instanceColor.needsUpdate = true;
      shrubRef.current.computeBoundingSphere();
    }
    if (boulderRef.current && boulders.length > 0) {
      boulders.forEach((b, i) => {
        dummy.position.set(b.x, b.y - b.sy * 0.14, b.z);
        dummy.rotation.set(0.12 * (i % 3), b.rotY, 0);
        dummy.scale.set(b.sx, b.sy, b.sz);
        dummy.updateMatrix();
        boulderRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(b.tint);
        boulderRef.current!.setColorAt(i, col);
      });
      boulderRef.current.instanceMatrix.needsUpdate = true;
      if (boulderRef.current.instanceColor) boulderRef.current.instanceColor.needsUpdate = true;
      boulderRef.current.computeBoundingSphere();
    }
    if (logRef.current && logs.length > 0) {
      logs.forEach((l, i) => {
        dummy.position.set(l.x, l.y, l.z);
        dummy.rotation.set(Math.PI / 2, l.rotY, 0);
        dummy.scale.set(l.rad, l.len, l.rad);
        dummy.updateMatrix();
        logRef.current!.setMatrixAt(i, dummy.matrix);
      });
      logRef.current.instanceMatrix.needsUpdate = true;
      logRef.current.computeBoundingSphere();
    }
    [trunkRef, crownLowRef, crownHighRef, palmTrunkRef, palmCrownRef, bananaRef, forageRef, shrubRef, boulderRef, logRef].forEach((r) => {if (r.current) {r.current.updateMatrix(); r.current.matrixAutoUpdate = false;}});
  }, [trees, palms, bananas, forage, shrubs, boulders, logs]);
  const forestCastShadow = !perf.isLowSpec && !perf.isMobile && perf.shadows !== false;
  const barkPbr = useMemo(() => getSurfaceTextureSet("wood_walnut"), []);
  const leafPbr = useMemo(() => getSurfaceTextureSet("foliage_leaf"), []);
  return (
    <group name="empire-tropical-forest">
      {trees.length > 0 && (
        <>
          <instancedMesh ref={trunkRef} args={[orgGeos.buttressTrunk, undefined, trees.length]}><meshToonMaterial color="#734e35" gradientMap={toonRamp()} /></instancedMesh>
          <instancedMesh ref={crownLowRef} args={[orgGeos.tropicalCanopy, undefined, trees.length]} castShadow={forestCastShadow}><meshToonMaterial color="#ffffff" gradientMap={toonRamp()} /></instancedMesh>
          <instancedMesh ref={crownHighRef} args={[orgGeos.tropicalCanopy, undefined, trees.length]}><meshToonMaterial color="#ffffff" gradientMap={toonRamp()} /></instancedMesh>
        </>
      )}
      {palms.length > 0 && (
        <>
          <instancedMesh ref={palmTrunkRef} args={[orgGeos.ringedPalmTrunk, undefined, palms.length]}><meshToonMaterial color="#87664b" gradientMap={toonRamp()} /></instancedMesh>
          <instancedMesh ref={palmCrownRef} args={[orgGeos.palmCrown, undefined, palms.length]}><meshToonMaterial color="#ffffff" gradientMap={toonRamp()} /></instancedMesh>
        </>
      )}
      {bananas.length > 0 && (<instancedMesh ref={bananaRef} args={[orgGeos.bananaClump, undefined, bananas.length]}> <meshToonMaterial color="#ffffff" gradientMap={toonRamp()} /> </instancedMesh>)}
      {forage.length > 0 && (
        <instancedMesh ref={forageRef} args={[undefined, undefined, forage.length]} geometry={forageGeo} raycast={() => null}> <meshToonMaterial color="#ffffff" gradientMap={toonRamp()} side={THREE.DoubleSide} /> </instancedMesh>
      )}
      {shrubs.length > 0 && (<instancedMesh ref={shrubRef} args={[undefined, undefined, shrubs.length]}> <dodecahedronGeometry args={[0.65, 1]} /> <meshToonMaterial color="#ffffff" gradientMap={toonRamp()} /> </instancedMesh>)}
      {boulders.length > 0 && (
        <instancedMesh ref={boulderRef} args={[undefined, undefined, boulders.length]}>
          <dodecahedronGeometry args={[0.65, 1]} />
          <meshToonMaterial color="#ffffff" gradientMap={toonRamp()} />
        </instancedMesh>
      )}
      {logs.length > 0 && (<instancedMesh ref={logRef} args={[undefined, undefined, logs.length]}> <cylinderGeometry args={[1, 1.15, 1, 10]} /> <meshStandardMaterial color="#4b3a2c" map={barkPbr.map} bumpMap={barkPbr.bumpMap} bumpScale={0.05} roughnessMap={barkPbr.roughnessMap} roughness={0.94} /> </instancedMesh>)}
    </group>
  );
});
const SHOP_COLORS = ["#eab308", "#ce1126", "#006b3f", "#1d4ed8", "#ea580c", "#b91c1c", "#0f766e", "#d97706"];
const UMBRELLA_COLORS = ["#facc15", "#eab308", "#ce1126", "#006b3f", "#f97316", "#2563eb", "#dc2626"];
const PARKED_CAR_COLORS = ["#f8fafc", "#e2e8f0", "#dc2626", "#1d4ed8", "#15803d", "#eab308", "#475569", "#ea580c", "#7f1d1d"];
const PERSON_SHIRT_COLORS = ["#eab308", "#ce1126", "#006b3f", "#1d4ed8", "#ea580c", "#f8fafc", "#d97706", "#db2777", "#0d9488", "#3730a3", "#16a34a", "#b91c1c", "#7c3aed", "#0284c7", "#f59e0b"];
const PERSON_SKIN_COLORS = ["#7a492a", "#693c22", "#58301b", "#4a2715", "#8c5734", "#3d1f11"];
const PERSON_HAIR_COLORS = ["#18181b", "#141417", "#231914", "#1c1917", "#27272a"];
const PERSON_PANTS_COLORS = ["#27272a", "#1e3a8a", "#3f3f46", "#57534e", "#374151", "#44403c", "#1c1917"];
const PED_UMBRELLA_COLORS = [
  "#dc2626", "#eab308", "#1d4ed8", "#059669", "#1e293b", "#7c3aed",
  "#ea580c", "#0f766e", "#be123c", "#0284c7", "#facc15", "#334155", "#f8fafc",
];

// Fast zero-allocation YXZ column-major TRS writer directly into InstancedMesh Float32Array
function writeFastMatYXZ(
  arr: Float32Array,
  idx: number,
  px: number, py: number, pz: number,
  rx: number, ry: number, rz: number,
  sx: number, sy: number, sz: number
): void {
  const o = idx * 16;
  const c1 = Math.cos(ry), s1 = Math.sin(ry);
  const c2 = Math.cos(rx), s2 = Math.sin(rx);
  if (rz === 0) {
    arr[o]      = c1 * sx;
    arr[o + 1]  = 0;
    arr[o + 2]  = -s1 * sx;
    arr[o + 3]  = 0;
    arr[o + 4]  = s1 * s2 * sy;
    arr[o + 5]  = c2 * sy;
    arr[o + 6]  = c1 * s2 * sy;
    arr[o + 7]  = 0;
    arr[o + 8]  = c2 * s1 * sz;
    arr[o + 9]  = -s2 * sz;
    arr[o + 10] = c2 * c1 * sz;
    arr[o + 11] = 0;
    arr[o + 12] = px;
    arr[o + 13] = py;
    arr[o + 14] = pz;
    arr[o + 15] = 1;
    return;
  }
  const c3 = Math.cos(rz), s3 = Math.sin(rz);
  const ce = c1 * c3, cf = c1 * s3, de = s1 * c3, df = s1 * s3;
  arr[o]      = (ce + df * s2) * sx;
  arr[o + 1]  = (c2 * s3) * sx;
  arr[o + 2]  = (cf * s2 - de) * sx;
  arr[o + 3]  = 0;
  arr[o + 4]  = (de * s2 - cf) * sy;
  arr[o + 5]  = (c2 * c3) * sy;
  arr[o + 6]  = (df + ce * s2) * sy;
  arr[o + 7]  = 0;
  arr[o + 8]  = (c2 * s1) * sz;
  arr[o + 9]  = (-s2) * sz;
  arr[o + 10] = (c2 * c1) * sz;
  arr[o + 11] = 0;
  arr[o + 12] = px;
  arr[o + 13] = py;
  arr[o + 14] = pz;
  arr[o + 15] = 1;
}

const BusyStreetPropsLayer = memo(function BusyStreetPropsLayer({
  isNight,
  weather = "clear",
  hour = 14,
}: {
  isNight: boolean;
  weather?: string;
  hour?: number;
}) {
  const perf = useMapPerfProfile();
  const isCompact = perf.isMobile || perf.isLowSpec;
  const maxCars = isCompact ? 420 : 680;
  // Living Ghanaian city population: 10,200 active residents socializing, working, playing, dining & commuting
  const maxUrbanPeds = isCompact ? 3800 : 8800;
  const maxTotalPeds = isCompact ? 4500 : 10200;
  const roadGraph = useMemo(() => getCachedObuasiRoadGraph(), []);
  const { propGeo, parkedCars, pedestrians, stallGlows, headPanCount, umbrellaCount, activityPropCount } = useMemo(() => {
    const rng = mulberry32(773355);
    const parts: THREE.BufferGeometry[] = [];
    const cars: Array<{ x: number; y: number; z: number; yaw: number; color: string; kind: "sedan" | "van" | "pickup" }> = [];
    const peds: LivingCitizen[] = [];
    const glows: Array<{ x: number; y: number; z: number; scale: number }> = [];
    let headPanCounter = 0;
    let umbrellaCounter = 0;
    let activityPropCounter = 0;
    let groupCounter = 1;
    const reserved: Array<[number, number, number]> = [];
    for (const [px, pz] of NEW_LAND_COORDS) reserved.push([px, pz, 5.2]);
    for (const [fx, fz] of NEW_FACILITY_COORDS) reserved.push([fx, fz, 5.0]);
    for (const cf of Object.values(NEW_CORE_FACILITY_SITES)) reserved.push([cf.x, cf.z, 6.8]);
    for (const ef of EXTRA_FACILITY_SITES) reserved.push([ef.x, ef.z, 6.4]);
    for (const b of EMPIRE_BUILDINGS_LIST) {const clearR = Math.max(b.hw, b.hd) + (b.source === "mega" ? 4.5 : 2.8); reserved.push([b.x, b.z, clearR]);}
    for (const rs of Object.values(RIVAL_STRONGHOLD_SITES)) reserved.push([rs.x, rs.z, 6.2]);
    for (const node of roadGraph.nodes) {if (node.isRoundabout) reserved.push([node.x, node.z, node.roundaboutOuterR + 1.3]);}
    const localPropGrid = new SpatialCircleGrid(8);
    const multiWayNodes = roadGraph.nodes.filter((n) => n.edges.length >= 3);
    const isNearJunction = (x: number, z: number, pad = 7.6) => {
      const r2 = pad * pad;
      for (let j = 0; j < multiWayNodes.length; j++) {
        const dx = multiWayNodes[j].x - x;
        const dz = multiWayNodes[j].z - z;
        if (dx * dx + dz * dz < r2) return true;
      }
      return false;
    };
    const isClearSpot = (x: number, z: number, roadClear = 1.05, propR = 0.85, allowBridge = false) => {
      if (Math.abs(x) > MAP_HALF_W - 6 || Math.abs(z) > MAP_HALF_D - 6) return false;
      if (getCoastSignedDist(x, z) > -5.5) return false;
      if (isPointInGreenPitch(x, z)) return false;
      if (getNearestRoadDist(x, z).dist < roadClear) return false;
      if (getSubRoadDist(x, z) < Math.min(roadClear, 0.72)) return false;
      if (getDirtRoadDist(x, z) < Math.min(roadClear, 0.85)) return false;
      if (getRailDist(x, z) < 2.8) return false;
      if (isPointInRailCrossingZone(x, z, 4.4 + propR)) return false;
      if (!allowBridge) {
        if (getStreamDist(x, z) < 1.7 + propR * 0.4) return false;
        if (getStreamBridgeDist(x, z, true) < 2.5 + propR) return false;
      }
      if (getDrivewayApronDist(x, z) < 1.1 + propR) return false;
      if (isBlockedByMajorSite(x, z, propR + 0.4)) return false;
      if (isBlockedByProceduralBuilding(x, z, propR + 0.25)) return false;
      for (let r = 0; r < reserved.length; r++) {
        const dx = x - reserved[r][0];
        const dz = z - reserved[r][1];
        const rad = reserved[r][2];
        if (dx * dx + dz * dz < rad * rad) return false;
      }
      return true;
    };
    const isClearPedPoint = (x: number, z: number, roadClear: number, allowBridgeWalkway = false, allowBeach = false) => {
      if (Math.abs(x) > MAP_HALF_W - 6 || Math.abs(z) > MAP_HALF_D - 6) return false;
      if (!allowBeach && getCoastSignedDist(x, z) > -5.2) return false;
      if (allowBeach) {
        const cd = getCoastSignedDist(x, z);
        if (cd > -3.4 || cd < -11.5) return false;
      }
      if (isPointInGreenPitch(x, z)) return false;
      const onBridgeWalk = allowBridgeWalkway && isOnPavedBridgeWalkway(x, z);
      if (!onBridgeWalk) {
        if (getNearestRoadDist(x, z).dist < roadClear) return false;
        if (getSubRoadDist(x, z) < Math.min(roadClear, 0.45)) return false;
        if (getDirtRoadDist(x, z) < Math.min(roadClear, 0.48)) return false;
        if (getStreamDist(x, z) < 1.35) return false;
        if (getStreamBridgeDist(x, z, true) < 1.35) return false;
      }
      if (getRailDist(x, z) < 2.3) return false;
      if (isBlockedByMajorSite(x, z, 0.5)) return false;
      if (isBlockedByProceduralBuilding(x, z, 0.35)) return false;
      if (localPropGrid.hasOverlap(x, z, 0.35, 0.15)) return false;
      return true;
    };
    const isClearWalkSegment = (ax: number, az: number, bx: number, bz: number, roadClear: number, allowBridge = true) => {
      for (let k = 0; k <= 4; k++) {
        const f = k * 0.25;
        if (!isClearPedPoint(ax + (bx - ax) * f, az + (bz - az) * f, roadClear, allowBridge)) return false;
      }
      return true;
    };
    const pickPropColor = (kind: ActivityPropKind): string => {
      if (kind === "phone") return HANDHELD_PROP_COLORS.phone;
      if (kind === "tool") return HANDHELD_PROP_COLORS.tool;
      if (kind === "bag") return HANDHELD_PROP_COLORS.bag[Math.floor(rng() * HANDHELD_PROP_COLORS.bag.length)];
      if (kind === "crate") return HANDHELD_PROP_COLORS.crate[Math.floor(rng() * HANDHELD_PROP_COLORS.crate.length)];
      if (kind === "bowl") return HANDHELD_PROP_COLORS.bowl[Math.floor(rng() * HANDHELD_PROP_COLORS.bowl.length)];
      return "#ffffff";
    };
    const pickPedAppearance = (
      allowHeadPan: boolean,
      allowJogger: boolean,
      headPanProb = 0.24,
      propKind: ActivityPropKind = "none",
      allowUmbrella = true
    ) => {
      const female = rng() < 0.49;
      const isJogger = allowJogger && !female && rng() < 0.10;
      const hasHeadPan = allowHeadPan && !isJogger && female && rng() < headPanProb;
      const hasUmbrella = allowUmbrella && !isJogger && rng() < 0.82;
      const hasProp = propKind !== "none";
      return {
        color: PERSON_SHIRT_COLORS[Math.floor(rng() * PERSON_SHIRT_COLORS.length)],
        skinColor: PERSON_SKIN_COLORS[Math.floor(rng() * PERSON_SKIN_COLORS.length)],
        hairColor: PERSON_HAIR_COLORS[Math.floor(rng() * PERSON_HAIR_COLORS.length)],
        pantsColor: PERSON_PANTS_COLORS[Math.floor(rng() * PERSON_PANTS_COLORS.length)],
        umbrellaColor: PED_UMBRELLA_COLORS[Math.floor(rng() * PED_UMBRELLA_COLORS.length)],
        female,
        hasHeadPan,
        headPanIdx: hasHeadPan ? headPanCounter++ : -1,
        hasUmbrella,
        umbrellaIdx: hasUmbrella ? umbrellaCounter++ : -1,
        isJogger,
        heightScale: 0.88 + rng() * 0.21,
        propKind,
        propIdx: hasProp ? activityPropCounter++ : -1,
        propColor: hasProp ? pickPropColor(propKind) : "#ffffff",
      };
    };
    const sampleSegHeights = (ax: number, az: number, bx: number, bz: number, isCrosswalk = false) => {
      const yOff = isCrosswalk ? 0.22 : 0.09;
      const ay = getWalkableSurfaceHeight(ax, az) + yOff;
      const by = getWalkableSurfaceHeight(bx, bz) + yOff;
      const my = getWalkableSurfaceHeight((ax + bx) * 0.5, (az + bz) * 0.5) + yOff;
      const len = Math.max(0.4, Math.hypot(bx - ax, bz - az));
      const slopePitch = isCrosswalk ? 0 : Math.max(-0.22, Math.min(0.22, -Math.atan2(by - ay, len) * 0.4));
      return { ay, my, by, slopePitch };
    };
    // Helper: push a social conversation circle of 3–6 friends facing inward
    const spawnSocialCircle = (
      cx: number,
      cz: number,
      count: number,
      budgetCap: number,
      radiusBase = 0.36
    ) => {
      if (peds.length + count > budgetCap) return;
      const gid = groupCounter++;
      const hC = getWalkableSurfaceHeight(cx, cz) + 0.09;
      const baseAng = rng() * Math.PI * 2;
      for (let m = 0; m < count; m++) {
        const ang = baseAng + (m / count) * Math.PI * 2 + (rng() - 0.5) * 0.26;
        const rad = radiusBase + rng() * 0.24;
        const sx = cx + Math.cos(ang) * rad;
        const sz = cz + Math.sin(ang) * rad;
        const app = pickPedAppearance(m === 0, false, 0.16, rng() < 0.22 ? "bag" : "none");
        peds.push({
          mode: "social_circle",
          ax: sx, az: sz, bx: cx, bz: cz,
          ay: hC, my: hC, by: hC, slopePitch: 0,
          segLen: rad,
          yaw: Math.atan2(cx - sx, cz - sz),
          phase: rng(),
          cycleRate: 0.12,
          ...app,
          crossNodeId: -1,
          crossAxis: 0,
          groupId: gid,
          groupSlot: m,
          groupSize: count,
          subRole: m % 2,
        });
      }
    };
    // Helper: build physical Ghanaian chop-bar / Ludo table + stools and seat 3–4 residents around it
    const spawnChopBarTableSet = (
      px: number,
      pz: number,
      yaw: number,
      isBoardGame: boolean,
      budgetCap: number
    ) => {
      const baseY = getObuasiTerrainHeight(px, pz) + 0.08;
      const tableCol = isBoardGame ? "#78350f" : "#92400e";
      const clothCol = isBoardGame ? "#166534" : UMBRELLA_COLORS[Math.floor(rng() * UMBRELLA_COLORS.length)];
      // Wooden table + tablecloth/Ludo board + 4 legs + optional shade umbrella
      parts.push(
        makeUrbanColoredBoxGeo(0, 0.26, 0, 0.86, 0.07, 0.86, tableCol, px, baseY, pz, yaw),
        makeUrbanColoredBoxGeo(0, 0.305, 0, 0.72, 0.02, 0.72, clothCol, px, baseY, pz, yaw),
        makeUrbanColoredBoxGeo(-0.34, 0.12, -0.34, 0.07, 0.26, 0.07, "#451a03", px, baseY, pz, yaw),
        makeUrbanColoredBoxGeo(0.34, 0.12, -0.34, 0.07, 0.26, 0.07, "#451a03", px, baseY, pz, yaw),
        makeUrbanColoredBoxGeo(-0.34, 0.12, 0.34, 0.07, 0.26, 0.07, "#451a03", px, baseY, pz, yaw),
        makeUrbanColoredBoxGeo(0.34, 0.12, 0.34, 0.07, 0.26, 0.07, "#451a03", px, baseY, pz, yaw)
      );
      if (!isBoardGame && rng() < 0.65) {
        const uCol = UMBRELLA_COLORS[Math.floor(rng() * UMBRELLA_COLORS.length)];
        parts.push(
          makeUrbanColoredCylGeo(0, 0.78, 0, 0.032, 0.036, 1.48, 5, "#292524", px, baseY, pz, yaw),
          makeUrbanColoredConeGeo(0, 1.56, 0, 0.98, 0.34, 7, uCol, px, baseY, pz, yaw + 0.25)
        );
      }
      const seats = isCompact ? 3 : 4;
      const gid = groupCounter++;
      const hSeat = getWalkableSurfaceHeight(px, pz) + 0.09;
      for (let s = 0; s < seats; s++) {
        const sAng = yaw + (s / seats) * Math.PI * 2 + Math.PI * 0.25;
        const dist = 0.60;
        const sx = px + Math.sin(sAng) * dist;
        const sz = pz + Math.cos(sAng) * dist;
        // Wooden stool under each seated resident
        parts.push(
          makeUrbanColoredBoxGeo(Math.sin(sAng - yaw) * dist, 0.15, Math.cos(sAng - yaw) * dist, 0.24, 0.05, 0.24, "#a16207", px, baseY, pz, yaw),
          makeUrbanColoredCylGeo(Math.sin(sAng - yaw) * dist, 0.07, Math.cos(sAng - yaw) * dist, 0.06, 0.07, 0.15, 5, "#451a03", px, baseY, pz, yaw)
        );
        if (peds.length < budgetCap) {
          const app = pickPedAppearance(false, false, 0, isBoardGame ? "none" : "bowl");
          peds.push({
            mode: "sit_dine",
            ax: sx, az: sz, bx: px, bz: pz,
            ay: hSeat, my: hSeat, by: hSeat, slopePitch: 0,
            segLen: dist,
            yaw: Math.atan2(px - sx, pz - sz),
            phase: rng(),
            cycleRate: 0.1,
            ...app,
            crossNodeId: -1,
            crossAxis: 0,
            groupId: gid,
            groupSlot: s,
            groupSize: seats,
            subRole: isBoardGame ? 1 : 0,
          });
        }
      }
      localPropGrid.add(px, pz, 1.05);
      if (!isBoardGame) glows.push({ x: px, y: baseY + 0.04, z: pz, scale: 2.6 });
    };
    // Helper: build a wooden park/street bench and seat 2–3 citizens on it
    const spawnParkBenchSet = (px: number, pz: number, faceYaw: number, budgetCap: number) => {
      const baseY = getObuasiTerrainHeight(px, pz) + 0.08;
      parts.push(
        makeUrbanColoredBoxGeo(0, 0.16, 0, 1.38, 0.06, 0.36, "#92400e", px, baseY, pz, faceYaw),
        makeUrbanColoredBoxGeo(0, 0.34, -0.15, 1.38, 0.24, 0.05, "#78350f", px, baseY, pz, faceYaw),
        makeUrbanColoredBoxGeo(-0.56, 0.08, 0, 0.08, 0.16, 0.34, "#1e293b", px, baseY, pz, faceYaw),
        makeUrbanColoredBoxGeo(0.56, 0.08, 0, 0.08, 0.16, 0.34, "#1e293b", px, baseY, pz, faceYaw)
      );
      localPropGrid.add(px, pz, 0.92);
      const sitters = isCompact ? 2 : 2 + (rng() < 0.55 ? 1 : 0);
      const tanX = Math.cos(faceYaw);
      const tanZ = -Math.sin(faceYaw);
      const fwdX = Math.sin(faceYaw);
      const fwdZ = Math.cos(faceYaw);
      const hBench = getWalkableSurfaceHeight(px, pz) + 0.09;
      const gid = groupCounter++;
      for (let b = 0; b < sitters; b++) {
        if (peds.length >= budgetCap) break;
        const lat = (b - (sitters - 1) * 0.5) * 0.42;
        const sx = px + tanX * lat + fwdX * 0.05;
        const sz = pz + tanZ * lat + fwdZ * 0.05;
        const app = pickPedAppearance(false, false, 0, rng() < 0.42 ? "phone" : "none");
        peds.push({
          mode: "sit_dine",
          ax: sx, az: sz, bx: sx + fwdX * 0.2, bz: sz + fwdZ * 0.2,
          ay: hBench, my: hBench, by: hBench, slopePitch: 0,
          segLen: 0.2,
          yaw: faceYaw + (rng() - 0.5) * 0.18,
          phase: rng(),
          cycleRate: 0.1,
          ...app,
          crossNodeId: -1,
          crossAxis: 0,
          groupId: gid,
          groupSlot: b,
          groupSize: sitters,
          subRole: 2,
        });
      }
    };

    // =========================================================================
    // STAGE 1: Street Furniture, Shops, Trotro Stops, Chop Bars, Benches & Parked Cars
    // =========================================================================
    const stage1Budget = Math.floor(maxUrbanPeds * 0.27);
    const cityStreets = [...PRIMARY_HIGHWAYS, ...SECONDARY_ROADS, ...SUBROADS];
    for (const r of cityStreets) {
      const isPrimary = PRIMARY_HIGHWAYS.includes(r);
      const isSub = SUBROADS.includes(r);
      const samples = samplePolyline(r.points, 5.0);
      for (let si = 0; si < samples.length; si += 2) {
        const s = samples[si];
        const urban = getUrbanClusterAt(s.x, s.z);
        if (!urban && rng() > 0.24) continue;
        if (isNearJunction(s.x, s.z, isPrimary ? 9.5 : 7.0)) continue;
        const side = rng() < 0.5 ? 1 : -1;
        const nx = Math.cos(s.yaw);
        const nz = -Math.sin(s.yaw);
        const offset = r.width * 0.5 + (isPrimary ? 1.82 : isSub ? 1.08 : 1.38);
        const px = s.x + nx * offset * side;
        const pz = s.z + nz * offset * side;
        const roll = rng();
        const propR = urban && !isSub && roll < 0.26 ? 1.35 : urban && roll < 0.58 ? 0.98 : 0.65;
        if (roll >= 0.58 && roll < 0.85 && cars.length < maxCars) {
          const tryParkSide = (parkSide: number) => {
            if (cars.length >= maxCars) return false;
            const cx = s.x + nx * (r.width * 0.5 + (isSub ? 0.52 : 0.68)) * parkSide;
            const cz = s.z + nz * (r.width * 0.5 + (isSub ? 0.52 : 0.68)) * parkSide;
            if (
              !localPropGrid.hasOverlap(cx, cz, 1.42, 0.42) &&
              getStreamBridgeDist(cx, cz, true) >= 3.2 &&
              getDrivewayApronDist(cx, cz) >= 1.8 &&
              isClearSpot(cx, cz, 0.34, 0.9, false)
            ) {
              const kRoll = rng();
              const kind: "sedan" | "van" | "pickup" = kRoll < 0.26 ? "van" : kRoll < 0.48 ? "pickup" : "sedan";
              cars.push({
                x: cx,
                y: getRoadSurfaceHeight(cx, cz) + 0.14,
                z: cz,
                yaw: s.yaw + (rng() < 0.5 ? 0 : Math.PI),
                color: PARKED_CAR_COLORS[Math.floor(rng() * PARKED_CAR_COLORS.length)],
                kind,
              });
              localPropGrid.add(cx, cz, 1.50);
              return true;
            }
            return false;
          };
          tryParkSide(side);
          if (urban && rng() < 0.45) tryParkSide(-side);
          continue;
        }
        const propClear = !localPropGrid.hasOverlap(px, pz, propR, 0.55) && isClearSpot(px, pz, 0.92, propR);
        if (propClear) {
          const baseY = getObuasiTerrainHeight(px, pz) + 0.08;
          const faceRoadYaw = s.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
          if (urban && !isSub && roll < 0.09) {
            // Trotro / Bus Shelter
            parts.push(
              makeUrbanColoredBoxGeo(0, -0.24, 0, 2.75, 0.72, 1.38, "#785a43", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(-1.12, 0.94, -0.46, 0.10, 1.76, 0.10, "#2b1d14", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(1.12, 0.94, -0.46, 0.10, 1.76, 0.10, "#2b1d14", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0, 1.05, -0.48, 2.15, 1.05, 0.06, "#fef3c7", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0, 1.82, 0.06, 2.85, 0.12, 1.48, "#eab308", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0, 1.91, 0.76, 2.86, 0.07, 0.08, "#ce1126", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0, 1.73, 0.76, 2.86, 0.07, 0.08, "#006b3f", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0, 0.44, -0.18, 1.95, 0.14, 0.44, "#92400e", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(-1.46, 1.15, 0.25, 0.10, 2.25, 0.10, "#2b1d14", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(-1.46, 2.08, 0.25, 0.58, 0.44, 0.08, "#facc15", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredCylGeo(1.52, 0.36, 0.15, 0.18, 0.16, 0.62, 8, "#006b3f", px, baseY, pz, faceRoadYaw)
            );
            localPropGrid.add(px, pz, 1.55);
            glows.push({ x: px, y: baseY + 0.04, z: pz, scale: 3.5 });
            // Busy trotro mate waving at traffic + commuter queue!
            const queueCount = isCompact ? 3 : 5;
            const fwdX = Math.sin(faceRoadYaw), fwdZ = Math.cos(faceRoadYaw);
            const tanX = Math.cos(faceRoadYaw), tanZ = -Math.sin(faceRoadYaw);
            const wxBase = px + fwdX * 0.92;
            const wzBase = pz + fwdZ * 0.92;
            if (peds.length < stage1Budget - queueCount && isClearPedPoint(wxBase, wzBase, 0.52)) {
              const hBase = getWalkableSurfaceHeight(wxBase, wzBase) + 0.09;
              const gid = groupCounter++;
              for (let q = 0; q < queueCount; q++) {
                const lat = (q - (queueCount - 1) * 0.5) * 0.42 + (rng() - 0.5) * 0.12;
                const dep = (rng() - 0.5) * 0.22;
                const qx = wxBase + tanX * lat + fwdX * dep;
                const qz = wzBase + tanZ * lat + fwdZ * dep;
                const qx2 = qx + tanX * (0.28 + rng() * 0.22) * (q % 2 === 0 ? 1 : -1);
                const qz2 = qz + tanZ * (0.28 + rng() * 0.22) * (q % 2 === 0 ? 1 : -1);
                const isMate = q === 0;
                const app = pickPedAppearance(false, false, 0, !isMate && rng() < 0.35 ? "bag" : "none");
                peds.push({
                  mode: "trotro_hail",
                  ax: qx, az: qz, bx: qx2, bz: qz2,
                  ay: hBase, my: hBase, by: hBase, slopePitch: 0,
                  segLen: Math.hypot(qx2 - qx, qz2 - qz),
                  yaw: faceRoadYaw + (rng() - 0.5) * 0.35,
                  phase: rng(),
                  cycleRate: 0.09 + rng() * 0.05,
                  ...app,
                  crossNodeId: -1,
                  crossAxis: 0,
                  groupId: gid,
                  groupSlot: q,
                  groupSize: queueCount,
                  subRole: isMate ? 0 : 1,
                });
              }
            }
          } else if (urban && roll < 0.22) {
            // Street Container Shop + Vendor & Haggling Shoppers
            const col = SHOP_COLORS[Math.floor(rng() * SHOP_COLORS.length)];
            const awningCol = UMBRELLA_COLORS[Math.floor(rng() * UMBRELLA_COLORS.length)];
            parts.push(
              makeUrbanColoredBoxGeo(0, -0.28, 0, 2.35, 0.64, 1.48, "#57534e", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0, 0.74, 0, 2.18, 1.44, 1.34, col, px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0, 1.54, 0, 2.34, 0.14, 1.52, "#d4d4d8", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0, 1.18, 0.78, 2.08, 0.10, 0.54, awningCol, px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0, 0.46, 0.78, 1.86, 0.42, 0.36, "#92400e", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(-0.48, 0.74, 0.78, 0.38, 0.18, 0.26, "#dc2626", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0.02, 0.74, 0.78, 0.38, 0.18, 0.26, "#16a34a", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0.50, 0.74, 0.78, 0.34, 0.18, 0.26, "#eab308", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredCylGeo(1.28, 0.36, 0.15, 0.22, 0.22, 0.68, 8, "#0284c7", px, baseY, pz, faceRoadYaw)
            );
            localPropGrid.add(px, pz, 1.42);
            glows.push({ x: px, y: baseY + 0.04, z: pz, scale: 3.3 });
            if (peds.length < stage1Budget - 5 && rng() < 0.80) {
              const cx = px + Math.sin(faceRoadYaw) * 1.18;
              const cz = pz + Math.cos(faceRoadYaw) * 1.18;
              if (isClearPedPoint(cx, cz, 0.50)) {
                const hShop = getWalkableSurfaceHeight(cx, cz) + 0.09;
                const shoppers = isCompact ? 3 : 4 + (rng() < 0.45 ? 1 : 0);
                const gid = groupCounter++;
                for (let sp = 0; sp < shoppers; sp++) {
                  const isVendor = sp === 0;
                  const ang = (sp / shoppers) * Math.PI * 2 + rng() * 0.4;
                  const rad = isVendor ? 0.14 : 0.34 + rng() * 0.28;
                  const sx = isVendor ? px + Math.sin(faceRoadYaw) * 0.92 : cx + Math.cos(ang) * rad;
                  const sz = isVendor ? pz + Math.cos(faceRoadYaw) * 0.92 : cz + Math.sin(ang) * rad;
                  const app = pickPedAppearance(!isVendor, false, 0.22, !isVendor && rng() < 0.65 ? "bag" : "none");
                  peds.push({
                    mode: "market_trade",
                    ax: sx, az: sz, bx: cx, bz: cz,
                    ay: hShop, my: hShop, by: hShop, slopePitch: 0,
                    segLen: 0.26,
                    yaw: isVendor ? faceRoadYaw : Math.atan2(px - sx, pz - sz),
                    phase: rng(),
                    cycleRate: 0.12,
                    ...app,
                    crossNodeId: -1,
                    crossAxis: 0,
                    groupId: gid,
                    groupSlot: sp,
                    groupSize: shoppers,
                    subRole: isVendor ? 0 : 1,
                  });
                }
              }
            }
          } else if (urban && roll < 0.36) {
            // MoMo Kiosk or Umbrella Market Stall
            const isMoMoKiosk = rng() < 0.52;
            if (isMoMoKiosk) {
              parts.push(
                makeUrbanColoredBoxGeo(0, -0.2, 0, 1.42, 0.52, 0.98, "#7c5b42", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 0.24, 0, 1.24, 0.44, 0.78, "#facc15", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 0.24, 0.41, 1.16, 0.26, 0.06, "#1d4ed8", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 0.48, 0, 1.32, 0.08, 0.86, "#fef08a", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredCylGeo(0, 0.96, 0, 0.045, 0.045, 1.62, 6, "#1c1917", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredConeGeo(0, 1.76, 0, 1.18, 0.44, 8, "#facc15", px, baseY, pz, faceRoadYaw + 0.35),
                makeUrbanColoredConeGeo(0, 1.94, 0, 0.36, 0.15, 8, "#1d4ed8", px, baseY, pz, faceRoadYaw + 0.35),
                makeUrbanColoredBoxGeo(-0.28, 0.58, 0.08, 0.30, 0.14, 0.22, "#18181b", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0.28, 0.57, -0.05, 0.24, 0.12, 0.18, "#f8fafc", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0.76, 0.20, -0.22, 0.34, 0.36, 0.34, "#92400e", px, baseY, pz, faceRoadYaw)
              );
            } else {
              const uCol = UMBRELLA_COLORS[Math.floor(rng() * UMBRELLA_COLORS.length)];
              parts.push(
                makeUrbanColoredBoxGeo(0, -0.2, 0, 1.38, 0.52, 0.96, "#785a43", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 0.36, 0, 1.32, 0.12, 0.90, "#a16207", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredCylGeo(0, 0.86, 0, 0.045, 0.045, 1.54, 6, "#2b1d14", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredConeGeo(0, 1.68, 0, 1.10, 0.42, 8, uCol, px, baseY, pz, faceRoadYaw + 0.35),
                makeUrbanColoredConeGeo(0, 1.84, 0, 0.34, 0.14, 8, "#facc15", px, baseY, pz, faceRoadYaw + 0.35),
                makeUrbanColoredCylGeo(-0.34, 0.52, 0.12, 0.22, 0.16, 0.24, 7, "#ea580c", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredCylGeo(0.28, 0.50, -0.08, 0.20, 0.15, 0.22, 7, "#006b3f", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0.76, 0.24, 0.15, 0.36, 0.36, 0.28, "#ce1126", px, baseY, pz, faceRoadYaw)
              );
            }
            localPropGrid.add(px, pz, 1.05);
            glows.push({ x: px, y: baseY + 0.04, z: pz, scale: 2.9 });
            if (peds.length < stage1Budget - 4 && rng() < 0.78) {
              const kx = px + Math.sin(faceRoadYaw) * 0.96;
              const kz = pz + Math.cos(faceRoadYaw) * 0.96;
              if (isClearPedPoint(kx, kz, 0.48)) {
                const hKiosk = getWalkableSurfaceHeight(kx, kz) + 0.09;
                const custCount = isCompact ? 2 : 3;
                const gid = groupCounter++;
                for (let ck = 0; ck < custCount; ck++) {
                  const spread = (ck - (custCount - 1) * 0.5) * 0.36;
                  const sx = kx + Math.cos(faceRoadYaw) * spread;
                  const sz = kz - Math.sin(faceRoadYaw) * spread;
                  const isPhoneCust = isMoMoKiosk && ck > 0;
                  const app = pickPedAppearance(false, false, 0, isPhoneCust ? "phone" : "bag");
                  peds.push({
                    mode: isPhoneCust ? "phone_browse" : "market_trade",
                    ax: sx, az: sz, bx: px, bz: pz,
                    ay: hKiosk, my: hKiosk, by: hKiosk, slopePitch: 0,
                    segLen: 0.2,
                    yaw: faceRoadYaw + Math.PI + (rng() - 0.5) * 0.4,
                    phase: rng(),
                    cycleRate: 0.11,
                    ...app,
                    crossNodeId: -1,
                    crossAxis: 0,
                    groupId: gid,
                    groupSlot: ck,
                    groupSize: custCount,
                    subRole: ck === 0 ? 0 : 1,
                  });
                }
              }
            }
          } else if (urban && roll < 0.45) {
            // NEW: Street-side Chop-Bar Dining Table OR Park Bench with Seated Residents!
            if (rng() < 0.56) {
              spawnChopBarTableSet(px, pz, faceRoadYaw, rng() < 0.36, stage1Budget);
            } else {
              spawnParkBenchSet(px, pz, faceRoadYaw, stage1Budget);
            }
          } else if (urban && roll < 0.58) {
            // Vulcanizer / Roadside Mechanic Bay + Active Working Artisans!
            parts.push(
              makeUrbanColoredBoxGeo(0, -0.2, 0, 1.72, 0.48, 1.12, "#57534e", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredCylGeo(-0.46, 0.22, 0.10, 0.28, 0.28, 0.24, 10, "#18181b", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredCylGeo(-0.46, 0.46, 0.10, 0.28, 0.28, 0.24, 10, "#18181b", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredCylGeo(-0.46, 0.70, 0.10, 0.26, 0.26, 0.22, 10, "#27272a", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0.32, 0.36, -0.08, 0.62, 0.56, 0.46, "#eab308", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0, 1.24, -0.35, 1.65, 0.08, 1.05, "#475569", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(-0.74, 0.64, -0.35, 0.08, 1.22, 0.08, "#334155", px, baseY, pz, faceRoadYaw),
              makeUrbanColoredBoxGeo(0.74, 0.64, -0.35, 0.08, 1.22, 0.08, "#334155", px, baseY, pz, faceRoadYaw)
            );
            localPropGrid.add(px, pz, 1.1);
            if (peds.length < stage1Budget - 2) {
              const mx = px + Math.sin(faceRoadYaw) * 0.92;
              const mz = pz + Math.cos(faceRoadYaw) * 0.92;
              if (isClearPedPoint(mx, mz, 0.46)) {
                const hM = getWalkableSurfaceHeight(mx, mz) + 0.09;
                const app = pickPedAppearance(false, false, 0, "tool");
                peds.push({
                  mode: "work_craft",
                  ax: mx, az: mz, bx: px, bz: pz,
                  ay: hM, my: hM, by: hM, slopePitch: 0,
                  segLen: 0.3,
                  yaw: faceRoadYaw + Math.PI,
                  phase: rng(),
                  cycleRate: 0.12,
                  ...app,
                  crossNodeId: -1,
                  crossAxis: 0,
                  groupId: groupCounter++,
                  groupSlot: 0,
                  groupSize: 1,
                  subRole: 1, // crouched hammering/wrenching mechanic
                });
              }
            }
          } else if (roll < 0.92) {
            if (isPrimary && rng() < 0.48) {
              const bCol = SHOP_COLORS[Math.floor(rng() * SHOP_COLORS.length)];
              parts.push(
                makeUrbanColoredCylGeo(0, 1.45, 0, 0.12, 0.15, 2.95, 8, "#334155", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 2.65, 0, 2.65, 1.25, 0.16, bCol, px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 2.65, 0.09, 2.35, 0.92, 0.04, "#fef08a", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 3.34, 0.18, 1.95, 0.08, 0.28, "#1e293b", px, baseY, pz, faceRoadYaw)
              );
              localPropGrid.add(px, pz, 0.85);
            } else {
              parts.push(
                makeUrbanColoredCylGeo(0, 2.15, 0, 0.11, 0.15, 4.35, 8, "#64748b", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 3.85, 0, 1.38, 0.11, 0.11, "#475569", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 3.45, 0, 1.12, 0.09, 0.09, "#475569", px, baseY, pz, faceRoadYaw)
              );
              if (rng() < 0.35) {
                parts.push(makeUrbanColoredCylGeo(0, 2.75, 0.26, 0.22, 0.22, 0.62, 10, "#475569", px, baseY, pz, faceRoadYaw));
              }
              localPropGrid.add(px, pz, 0.55);
            }
          } else {
            const fRoll = rng();
            if (fRoll < 0.38) {
              parts.push(
                makeUrbanColoredCylGeo(0, 0.34, 0, 0.11, 0.13, 0.62, 8, "#dc2626", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredCylGeo(0, 0.68, 0, 0.13, 0.11, 0.10, 8, "#b91c1c", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 0.45, 0, 0.30, 0.09, 0.10, "#f8fafc", px, baseY, pz, faceRoadYaw)
              );
            } else if (fRoll < 0.72) {
              parts.push(
                makeUrbanColoredCylGeo(-0.32, 0.34, 0, 0.08, 0.09, 0.68, 8, "#facc15", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredCylGeo(0.32, 0.34, 0, 0.08, 0.09, 0.68, 8, "#facc15", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredCylGeo(-0.32, 0.56, 0, 0.085, 0.085, 0.14, 8, "#1e293b", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredCylGeo(0.32, 0.56, 0, 0.085, 0.085, 0.14, 8, "#1e293b", px, baseY, pz, faceRoadYaw)
              );
            } else {
              parts.push(
                makeUrbanColoredCylGeo(0, 0.98, 0, 0.055, 0.065, 1.96, 6, "#475569", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 1.82, 0.05, 0.72, 0.46, 0.06, isPrimary ? "#15803d" : "#2563eb", px, baseY, pz, faceRoadYaw),
                makeUrbanColoredBoxGeo(0, 1.82, 0.09, 0.56, 0.10, 0.03, "#f8fafc", px, baseY, pz, faceRoadYaw)
              );
            }
            localPropGrid.add(px, pz, 0.55);
          }
        }
      }
    }

    // =========================================================================
    // STAGE 1b: LIVE FOOTBALL MATCHES + CHEERING TOUCHLINE CROWDS ON ALL 3 PITCHES!
    // =========================================================================
    const formationOffsets: Array<[number, number, boolean]> = [
      [-0.86, 0.0, true],   // Home Goalkeeper
      [-0.56, -0.52, false], [-0.56, -0.18, false], [-0.56, 0.18, false], [-0.56, 0.52, false],
      [-0.24, -0.42, false], [-0.24, 0.0, false], [-0.24, 0.42, false],
      [0.12, -0.28, false], [0.18, 0.24, false],
      [0.86, 0.0, true],    // Away Goalkeeper
      [0.56, -0.52, false], [0.56, -0.18, false], [0.56, 0.18, false], [0.56, 0.52, false],
      [0.24, -0.42, false], [0.24, 0.0, false], [0.24, 0.42, false],
      [-0.12, -0.28, false], [-0.18, 0.24, false],
    ];
    GREEN_PITCHES.forEach((gp, pitchIdx) => {
      const cosR = Math.cos(gp.rot);
      const sinR = Math.sin(gp.rot);
      const pitchY = getObuasiTerrainHeight(gp.x, gp.z) + 0.12;
      // 20 active players per pitch (10v10) in Ghana Gold vs Royal Blue jerseys
      formationOffsets.forEach(([lxN, lzN, isKeeper], idx) => {
        if (peds.length >= maxUrbanPeds) return;
        const isAway = idx >= 10;
        const lx = lxN * gp.rx;
        const lz = lzN * gp.rz;
        const wx = gp.x + lx * cosR - lz * sinR;
        const wz = gp.z + lx * sinR + lz * cosR;
        const app = pickPedAppearance(false, false, 0, "none", false);
        peds.push({
          mode: "football",
          ax: wx, az: wz, bx: gp.x, bz: gp.z,
          ay: pitchY, my: pitchY, by: pitchY, slopePitch: 0,
          segLen: 1.0,
          yaw: Math.atan2(gp.x - wx, gp.z - wz),
          phase: rng(),
          cycleRate: 0.25,
          ...app,
          female: false,
          color: isKeeper ? FOOTBALL_KEEPER_JERSEY : isAway ? FOOTBALL_AWAY_JERSEY : FOOTBALL_HOME_JERSEY,
          pantsColor: isAway ? FOOTBALL_AWAY_SHORTS : FOOTBALL_HOME_SHORTS,
          crossNodeId: -1,
          crossAxis: 0,
          groupId: pitchIdx,
          groupSlot: idx,
          groupSize: 20,
          subRole: isKeeper ? 0 : isAway ? 2 : 1,
        });
      });
      // Touchline cheering spectators lining both long sidelines!
      const specPerSide = isCompact ? 12 : 26;
      for (const sideSign of [-1, 1]) {
        for (let sp = 0; sp < specPerSide; sp++) {
          if (peds.length >= maxUrbanPeds) break;
          const u = ((sp + 0.5) / specPerSide) * 1.66 - 0.83;
          const lx = u * gp.rx;
          const lz = sideSign * (gp.rz + 0.72 + (sp % 2) * 0.44);
          const wx = gp.x + lx * cosR - lz * sinR;
          const wz = gp.z + lx * sinR + lz * cosR;
          const wy = getObuasiTerrainHeight(wx, wz) + 0.10;
          const app = pickPedAppearance(false, false, 0, rng() < 0.2 ? "phone" : "none");
          peds.push({
            mode: "spectator",
            ax: wx, az: wz, bx: gp.x, bz: gp.z,
            ay: wy, my: wy, by: wy, slopePitch: 0,
            segLen: 0.2,
            yaw: Math.atan2(gp.x - wx, gp.z - wz),
            phase: rng(),
            cycleRate: 0.12,
            ...app,
            crossNodeId: -1,
            crossAxis: 0,
            groupId: pitchIdx,
            groupSlot: sp,
            groupSize: specPerSide * 2,
            subRole: 0, // football pitch fan reacting to live goalPulse!
          });
        }
      }
    });

    // =========================================================================
    // STAGE 1c: MAJOR LANDMARK LIFE HUBS (Makola, Kejetia, Concert, Campuses, Harbour & Beaches)
    // =========================================================================
    const landmarkBudget = Math.min(maxUrbanPeds, peds.length + (isCompact ? 420 : 1050));
    for (const mega of RAW_MEGA_TERRAINS) {
      if (peds.length >= landmarkBudget) break;
      const isMarket = mega.id === "makolaGrandMarket";
      const isStation = mega.id === "kejetiaLorryStation" || mega.id === "trainStation";
      const isConcert = mega.id === "concert";
      const isCampus = mega.id === "achimota" || mega.id === "koforiduaSecTech";
      const isHarbour = mega.id === "harbour";
      if (!isMarket && !isStation && !isConcert && !isCampus && !isHarbour) continue;

      const ringCount = isCompact ? 14 : isMarket || isConcert ? 34 : 24;
      for (let a = 0; a < ringCount; a++) {
        if (peds.length >= landmarkBudget) break;
        const ang = (a / ringCount) * Math.PI * 2 + rng() * 0.25;
        const radX = mega.rx + 2.2 + rng() * 6.5;
        const radZ = mega.rz + 2.2 + rng() * 6.5;
        const cx = mega.x + Math.cos(ang) * radX;
        const cz = mega.z + Math.sin(ang) * radZ;
        if (!isClearPedPoint(cx, cz, 0.72, false, isHarbour)) continue;

        if (isConcert) {
          // Afrobeats / Highlife Dance Circle + Clapping Crowd!
          const dancers = isCompact ? 4 : 6;
          const gid = groupCounter++;
          const hD = getWalkableSurfaceHeight(cx, cz) + 0.09;
          for (let d = 0; d < dancers; d++) {
            if (peds.length >= landmarkBudget) break;
            const dAng = (d / dancers) * Math.PI * 2 + rng() * 0.3;
            const dRad = 0.45 + rng() * 0.42;
            const dx = cx + Math.cos(dAng) * dRad;
            const dz = cz + Math.sin(dAng) * dRad;
            const isDancer = d < Math.ceil(dancers * 0.7);
            const app = pickPedAppearance(false, false, 0, "none");
            peds.push({
              mode: isDancer ? "dance_music" : "spectator",
              ax: dx, az: dz, bx: cx, bz: cz,
              ay: hD, my: hD, by: hD, slopePitch: 0,
              segLen: 0.3,
              yaw: Math.atan2(cx - dx, cz - dz),
              phase: rng(),
              cycleRate: 0.16,
              ...app,
              crossNodeId: -1,
              crossAxis: 0,
              groupId: gid,
              groupSlot: d,
              groupSize: dancers,
              subRole: 1,
            });
          }
        } else if (isMarket) {
          if (a % 3 === 0) {
            // Market crate loader walking wares across market edge
            const bx = cx + Math.sin(ang + 1.2) * 3.2;
            const bz = cz + Math.cos(ang + 1.2) * 3.2;
            if (isClearWalkSegment(cx, cz, bx, bz, 0.60, false)) {
              const hs2 = sampleSegHeights(cx, cz, bx, bz, false);
              const app = pickPedAppearance(false, false, 0, "crate");
              peds.push({
                mode: "work_craft",
                ax: cx, az: cz, bx, bz,
                ay: hs2.ay, my: hs2.my, by: hs2.by, slopePitch: hs2.slopePitch,
                segLen: Math.hypot(bx - cx, bz - cz),
                yaw: Math.atan2(bx - cx, bz - cz),
                phase: rng(),
                cycleRate: 0.11 + rng() * 0.04,
                ...app,
                crossNodeId: -1,
                crossAxis: 0,
                groupId: groupCounter++,
                groupSlot: 0,
                groupSize: 1,
                subRole: 2, // crate loader
              });
            }
          } else {
            spawnSocialCircle(cx, cz, isCompact ? 3 : 5, landmarkBudget, 0.42);
          }
        } else if (isStation) {
          // Lorry station trotro callers + queuing travelers
          const n = isCompact ? 3 : 4;
          const gid = groupCounter++;
          const hS = getWalkableSurfaceHeight(cx, cz) + 0.09;
          for (let m = 0; m < n; m++) {
            if (peds.length >= landmarkBudget) break;
            const ox = cx + (m - (n - 1) * 0.5) * 0.42;
            const oz = cz + (rng() - 0.5) * 0.28;
            const app = pickPedAppearance(false, false, 0, m > 0 ? "bag" : "none");
            peds.push({
              mode: "trotro_hail",
              ax: ox, az: oz, bx: ox + 0.35, bz: oz + 0.2,
              ay: hS, my: hS, by: hS, slopePitch: 0,
              segLen: 0.4,
              yaw: ang,
              phase: rng(),
              cycleRate: 0.11,
              ...app,
              crossNodeId: -1,
              crossAxis: 0,
              groupId: gid,
              groupSlot: m,
              groupSize: n,
              subRole: m === 0 ? 0 : 1,
            });
          }
        } else if (isCampus) {
          if (a % 3 === 0) {
            // Keep-Fit Club on campus grounds!
            const members = isCompact ? 4 : 7;
            const gid = groupCounter++;
            const hK = getWalkableSurfaceHeight(cx, cz) + 0.09;
            for (let m = 0; m < members; m++) {
              if (peds.length >= landmarkBudget) break;
              const colIdx = m % 3;
              const rowIdx = Math.floor(m / 3);
              const ex = cx + (colIdx - 1) * 0.56;
              const ez = cz + (rowIdx - 0.5) * 0.56;
              const app = pickPedAppearance(false, false, 0, "none");
              peds.push({
                mode: "exercise",
                ax: ex, az: ez, bx: ex, bz: ez,
                ay: hK, my: hK, by: hK, slopePitch: 0,
                segLen: 0.2,
                yaw: ang,
                phase: rng(),
                cycleRate: 0.15,
                ...app,
                crossNodeId: -1,
                crossAxis: 0,
                groupId: gid,
                groupSlot: m,
                groupSize: members,
                subRole: 0,
              });
            }
          } else {
            spawnSocialCircle(cx, cz, isCompact ? 3 : 5, landmarkBudget, 0.44);
          }
        } else if (isHarbour) {
          // Harbour fishermen & dock crate loaders
          const hH = getWalkableSurfaceHeight(cx, cz) + 0.09;
          const isFisherman = a % 2 === 0;
          const app = pickPedAppearance(false, false, 0, isFisherman ? "none" : "crate");
          peds.push({
            mode: isFisherman ? "beach_relax" : "work_craft",
            ax: cx, az: cz, bx: cx + Math.cos(ang) * 2.4, bz: cz + Math.sin(ang) * 2.4,
            ay: hH, my: hH, by: hH, slopePitch: 0,
            segLen: 2.4,
            yaw: ang,
            phase: rng(),
            cycleRate: 0.12,
            ...app,
            crossNodeId: -1,
            crossAxis: 0,
            groupId: groupCounter++,
            groupSlot: 0,
            groupSize: 1,
            subRole: isFisherman ? 1 : 2,
          });
        }
      }
    }

    // Coastal Beach Loungers, Strollers & Fishermen along the Gulf of Guinea shoreline!
    const beachTarget = isCompact ? 70 : 180;
    let beachAdded = 0;
    for (let attempt = 0; attempt < 900 && beachAdded < beachTarget && peds.length < maxUrbanPeds; attempt++) {
      const bx = (rng() - 0.5) * (MAP_HALF_W * 1.85);
      const bz = MAP_HALF_D * 0.52 + rng() * (MAP_HALF_D * 0.44);
      const cd = getCoastSignedDist(bx, bz);
      if (cd > -4.0 || cd < -10.0) continue;
      if (!isClearPedPoint(bx, bz, 0.85, false, true)) continue;
      const hB = getObuasiTerrainHeight(bx, bz) + 0.09;
      const groupN = isCompact ? 2 : 3;
      const gid = groupCounter++;
      const faceSeaYaw = 0; // looking south toward the ocean
      for (let g = 0; g < groupN && beachAdded < beachTarget && peds.length < maxUrbanPeds; g++) {
        const sx = bx + (g - 1) * 0.52 + (rng() - 0.5) * 0.15;
        const sz = bz + (rng() - 0.5) * 0.35;
        const app = pickPedAppearance(false, false, 0, "none");
        peds.push({
          mode: "beach_relax",
          ax: sx, az: sz, bx: sx, bz: sz,
          ay: hB, my: hB, by: hB, slopePitch: 0,
          segLen: 0.2,
          yaw: faceSeaYaw + (rng() - 0.5) * 0.5,
          phase: rng(),
          cycleRate: 0.1,
          ...app,
          crossNodeId: -1,
          crossAxis: 0,
          groupId: gid,
          groupSlot: g,
          groupSize: groupN,
          subRole: g === 0 && rng() < 0.3 ? 1 : 0, // beach loungers & net fishermen
        });
        beachAdded++;
      }
    }

    // =========================================================================
    // STAGE 1d: NEIGHBORHOOD SOCIAL CIRCLES, CHOP BARS, LUDO, KEEP-FIT & DANCE IN EVERY DISTRICT!
    // =========================================================================
    const districtLifeCap = Math.min(maxUrbanPeds, peds.length + (isCompact ? 1150 : 2700));
    for (const uc of URBAN_CLUSTERS) {
      if (peds.length >= districtLifeCap) break;
      const [minX, maxX, minZ, maxZ] = uc.bounds;
      const attempts =
        uc.density === "core" ? (isCompact ? 120 : 280) : uc.density === "medium" ? (isCompact ? 65 : 150) : (isCompact ? 35 : 85);
      for (let a = 0; a < attempts; a++) {
        if (peds.length >= districtLifeCap) break;
        const cx = minX + rng() * (maxX - minX);
        const cz = minZ + rng() * (maxZ - minZ);
        if (!isClearPedPoint(cx, cz, 0.92, false)) continue;
        const actRoll = rng();
        if (actRoll < 0.42) {
          // Neighborhood Socializing & Turn-Taking Gossip Circle (3–6 people!)
          const size = isCompact ? 3 + (rng() < 0.4 ? 1 : 0) : 3 + Math.floor(rng() * 4);
          spawnSocialCircle(cx, cz, size, districtLifeCap, 0.38);
          localPropGrid.add(cx, cz, 0.85);
        } else if (actRoll < 0.62) {
          // Courtyard Chop-Bar Table or Oware/Ludo Game Table + Seated Players!
          if (!localPropGrid.hasOverlap(cx, cz, 1.15, 0.45) && isClearSpot(cx, cz, 1.15, 1.05)) {
            spawnChopBarTableSet(cx, cz, rng() * Math.PI * 2, rng() < 0.48, districtLifeCap);
          } else {
            spawnSocialCircle(cx, cz, 3, districtLifeCap, 0.36);
          }
        } else if (actRoll < 0.74) {
          // Keep-Fit Club Exercise Circle (synchronized jumping jacks, squats & stretches!)
          const members = isCompact ? 4 : 6 + Math.floor(rng() * 3);
          const gid = groupCounter++;
          const hEx = getWalkableSurfaceHeight(cx, cz) + 0.09;
          const baseYaw = rng() * Math.PI * 2;
          for (let m = 0; m < members && peds.length < districtLifeCap; m++) {
            const colIdx = m % 3;
            const rowIdx = Math.floor(m / 3);
            const ex = cx + (colIdx - 1) * 0.54;
            const ez = cz + (rowIdx - 0.5) * 0.54;
            if (!isClearPedPoint(ex, ez, 0.55, false)) continue;
            const app = pickPedAppearance(false, false, 0, "none");
            peds.push({
              mode: "exercise",
              ax: ex, az: ez, bx: ex, bz: ez,
              ay: hEx, my: hEx, by: hEx, slopePitch: 0,
              segLen: 0.2,
              yaw: baseYaw,
              phase: rng(),
              cycleRate: 0.14,
              ...app,
              crossNodeId: -1,
              crossAxis: 0,
              groupId: gid,
              groupSlot: m,
              groupSize: members,
              subRole: 0,
            });
          }
          localPropGrid.add(cx, cz, 1.15);
        } else if (actRoll < 0.86) {
          // Highlife / Afrobeats Street Jam & Nightlife Dance Circle!
          const dancers = isCompact ? 4 : 5 + Math.floor(rng() * 3);
          const gid = groupCounter++;
          const hDn = getWalkableSurfaceHeight(cx, cz) + 0.09;
          for (let d = 0; d < dancers && peds.length < districtLifeCap; d++) {
            const dAng = (d / dancers) * Math.PI * 2 + rng() * 0.25;
            const rad = 0.44 + rng() * 0.34;
            const dx = cx + Math.cos(dAng) * rad;
            const dz = cz + Math.sin(dAng) * rad;
            const app = pickPedAppearance(false, false, 0, "none");
            peds.push({
              mode: d < Math.ceil(dancers * 0.65) ? "dance_music" : "spectator",
              ax: dx, az: dz, bx: cx, bz: cz,
              ay: hDn, my: hDn, by: hDn, slopePitch: 0,
              segLen: 0.25,
              yaw: Math.atan2(cx - dx, cz - dz),
              phase: rng(),
              cycleRate: 0.16,
              ...app,
              crossNodeId: -1,
              crossAxis: 0,
              groupId: gid,
              groupSlot: d,
              groupSize: dancers,
              subRole: 1,
            });
          }
          localPropGrid.add(cx, cz, 1.05);
        } else if (actRoll < 0.94) {
          // Phone Callers & Texters pausing in plazas/courtyards
          const hP = getWalkableSurfaceHeight(cx, cz) + 0.09;
          const pYaw = rng() * Math.PI * 2;
          const app = pickPedAppearance(false, false, 0, "phone");
          peds.push({
            mode: "phone_browse",
            ax: cx, az: cz, bx: cx + Math.sin(pYaw) * 0.9, bz: cz + Math.cos(pYaw) * 0.9,
            ay: hP, my: hP, by: hP, slopePitch: 0,
            segLen: 0.9,
            yaw: pYaw,
            phase: rng(),
            cycleRate: 0.10,
            ...app,
            crossNodeId: -1,
            crossAxis: 0,
            groupId: groupCounter++,
            groupSlot: 0,
            groupSize: 1,
            subRole: rng() < 0.52 ? 0 : 1, // 0=calling, 1=texting
          });
        } else {
          // Street Sweeper / Courtyard Worker with broom or crate!
          const wYaw = rng() * Math.PI * 2;
          const bx = cx + Math.sin(wYaw) * 2.2;
          const bz = cz + Math.cos(wYaw) * 2.2;
          if (isClearWalkSegment(cx, cz, bx, bz, 0.55, false)) {
            const isSweeper = rng() < 0.55;
            const hsW = sampleSegHeights(cx, cz, bx, bz, false);
            const app = pickPedAppearance(false, false, 0, isSweeper ? "tool" : "crate");
            peds.push({
              mode: "work_craft",
              ax: cx, az: cz, bx, bz,
              ay: hsW.ay, my: hsW.my, by: hsW.by, slopePitch: hsW.slopePitch,
              segLen: 2.2,
              yaw: wYaw,
              phase: rng(),
              cycleRate: 0.10 + rng() * 0.04,
              ...app,
              crossNodeId: -1,
              crossAxis: 0,
              groupId: groupCounter++,
              groupSlot: 0,
              groupSize: 1,
              subRole: isSweeper ? 0 : 2,
            });
          }
        }
      }
    }

    // =========================================================================
    // STAGE 2: Bustling Crosswalk Pedestrian Streams with Validated Curb Endpoints
    // =========================================================================
    const maxCrosswalkPeds = Math.min(maxUrbanPeds, peds.length + Math.floor(maxUrbanPeds * 0.12));
    for (const node of roadGraph.nodes) {
      if (!node.isControlled || node.isRoundabout || node.edges.length < 3 || peds.length >= maxCrosswalkPeds) continue;
      for (const ref of node.edges) {
        if (peds.length >= maxCrosswalkPeds) break;
        const edge = roadGraph.edges[ref.edgeIdx];
        if (!edge || (edge.tier !== "primary" && edge.tier !== "secondary")) continue;
        const zebraDist = getApproachZebraDist(node, edge);
        if (edge.length < zebraDist + 4.5) continue;
        const targetS = ref.dir === 1 ? zebraDist : edge.length - zebraDist;
        let sample = edge.samples[0];
        for (let si = 0; si < edge.samples.length; si++) {
          if (edge.samples[si].s >= targetS) { sample = edge.samples[si]; break; }
        }
        if (getRailDist(sample.x, sample.z) < 3.4 || getStreamBridgeDist(sample.x, sample.z, true) < 2.5) continue;
        const nx = -sample.tz;
        const nz = sample.tx;
        const halfCross = edge.width * 0.5 + 0.88;
        const axis = node.edgeAxis.get(ref.edgeIdx) ?? 0;
        const baseAx = sample.x - nx * halfCross;
        const baseAz = sample.z - nz * halfCross;
        const baseBx = sample.x + nx * halfCross;
        const baseBz = sample.z + nz * halfCross;
        if (!isClearPedPoint(baseAx, baseAz, 0.34, false) || !isClearPedPoint(baseBx, baseBz, 0.34, false)) continue;
        const heightsFwd = sampleSegHeights(baseAx, baseAz, baseBx, baseBz, true);
        const crossers = isCompact ? (edge.tier === "primary" ? 4 : 3) : (edge.tier === "primary" ? 8 : 5);
        for (let c = 0; c < crossers; c++) {
          if (peds.length >= maxCrosswalkPeds) break;
          const dirSign = c % 2 === 0 ? 1 : -1;
          const alongJitter = ((c / Math.max(1, crossers - 1)) - 0.5) * 1.15 + (rng() - 0.5) * 0.16;
          const ax = sample.x + sample.tx * alongJitter - nx * halfCross * dirSign;
          const az = sample.z + sample.tz * alongJitter - nz * halfCross * dirSign;
          const bx = sample.x + sample.tx * alongJitter + nx * halfCross * dirSign;
          const bz = sample.z + sample.tz * alongJitter + nz * halfCross * dirSign;
          const app = pickPedAppearance(true, false, 0.20, rng() < 0.28 ? "bag" : "none");
          peds.push({
            mode: "crosswalk",
            ax, az, bx, bz,
            ay: dirSign > 0 ? heightsFwd.ay : heightsFwd.by,
            my: heightsFwd.my,
            by: dirSign > 0 ? heightsFwd.by : heightsFwd.ay,
            slopePitch: 0,
            segLen: Math.hypot(bx - ax, bz - az),
            yaw: Math.atan2(bx - ax, bz - az),
            phase: rng(),
            cycleRate: 0.15 + rng() * 0.06,
            ...app,
            crossNodeId: node.id,
            crossAxis: axis,
            groupId: 0,
            groupSlot: 0,
            groupSize: 1,
            subRole: 0,
          });
        }
      }
    }

    // =========================================================================
    // STAGE 3: Living Sidewalks — Commuters, Strolling Friends, Phone Callers & Sweepers
    // =========================================================================
    for (const r of cityStreets) {
      if (peds.length >= maxUrbanPeds) break;
      const isPrimary = PRIMARY_HIGHWAYS.includes(r);
      const isSub = SUBROADS.includes(r);
      const samples = samplePolyline(r.points, isPrimary ? 5.2 : isSub ? 6.2 : 5.4);
      for (let si = 0; si < samples.length - 1; si++) {
        if (peds.length >= maxUrbanPeds) break;
        const s = samples[si];
        const sNext = samples[si + 1];
        const urban = getUrbanClusterAt(s.x, s.z);
        if (!urban && rng() > 0.58) continue;
        const walkOffBase = r.width * 0.5 + (isPrimary ? 0.94 : isSub ? 0.68 : 0.80);
        const nx = Math.cos(s.yaw);
        const nz = -Math.sin(s.yaw);
        const nx2 = Math.cos(sNext.yaw);
        const nz2 = -Math.sin(sNext.yaw);
        for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
          if (peds.length >= maxUrbanPeds) break;
          const pedSide = sideIdx === 0 ? 1 : -1;
          const ax = s.x + nx * walkOffBase * pedSide;
          const az = s.z + nz * walkOffBase * pedSide;
          const bx = sNext.x + nx2 * walkOffBase * pedSide;
          const bz = sNext.z + nz2 * walkOffBase * pedSide;
          const segLen = Math.hypot(bx - ax, bz - az);
          if (segLen < 1.3 || segLen > 10.5) continue;
          if (!isClearWalkSegment(ax, az, bx, bz, 0.36, true)) continue;
          const heights = sampleSegHeights(ax, az, bx, bz, false);
          const baseYaw = Math.atan2(bx - ax, bz - az);

          // Sprinkle sidewalk social mini-circles & phone callers directly along lively avenues!
          if (urban && rng() < 0.24 && peds.length < maxUrbanPeds - 3) {
            const mx = (ax + bx) * 0.5 + nx * 0.22 * pedSide;
            const mz = (az + bz) * 0.5 + nz * 0.22 * pedSide;
            if (isClearPedPoint(mx, mz, 0.42, false)) {
              spawnSocialCircle(mx, mz, rng() < 0.5 ? 2 : 3, maxUrbanPeds, 0.24);
            }
          }

          const crowdBase = urban
            ? (isPrimary ? (isCompact ? 3 : 6) : isSub ? (isCompact ? 2 : 4) : (isCompact ? 3 : 5))
            : (isCompact ? 1 : 2);
          const crowdCount = Math.max(1, crowdBase + Math.floor(rng() * (urban ? 3 : 2)));
          for (let k = 0; k < crowdCount; k++) {
            if (peds.length >= maxUrbanPeds) break;
            const lat = (rng() - 0.5) * (isPrimary ? 0.48 : isSub ? 0.28 : 0.38);
            const reverse = k % 2 === 1;
            const lax = ax + nx * lat;
            const laz = az + nz * lat;
            const lbx = bx + nx2 * lat;
            const lbz = bz + nz2 * lat;
            const sidewalkRoll = rng();
            if (sidewalkRoll < 0.08) {
              // Sidewalk phone caller / texter
              const app = pickPedAppearance(false, false, 0, "phone");
              peds.push({
                mode: "phone_browse",
                ax: lax, az: laz, bx: lax + (lbx - lax) * 0.25, bz: laz + (lbz - laz) * 0.25,
                ay: heights.ay, my: heights.ay, by: heights.ay, slopePitch: 0,
                segLen: segLen * 0.25,
                yaw: baseYaw + (rng() - 0.5) * 0.9,
                phase: rng(),
                cycleRate: 0.10,
                ...app,
                crossNodeId: -1,
                crossAxis: 0,
                groupId: groupCounter++,
                groupSlot: 0,
                groupSize: 1,
                subRole: rng() < 0.5 ? 0 : 1,
              });
            } else if (sidewalkRoll < 0.12) {
              // Sidewalk sweeper or crate delivery carrier
              const isSweeper = rng() < 0.5;
              const app = pickPedAppearance(false, false, 0, isSweeper ? "tool" : "crate");
              peds.push({
                mode: "work_craft",
                ax: reverse ? lbx : lax,
                az: reverse ? lbz : laz,
                bx: reverse ? lax : lbx,
                bz: reverse ? laz : lbz,
                ay: reverse ? heights.by : heights.ay,
                my: heights.my,
                by: reverse ? heights.ay : heights.by,
                slopePitch: reverse ? -heights.slopePitch : heights.slopePitch,
                segLen,
                yaw: reverse ? baseYaw + Math.PI : baseYaw,
                phase: rng(),
                cycleRate: 0.85 / (segLen * 2.6),
                ...app,
                crossNodeId: -1,
                crossAxis: 0,
                groupId: groupCounter++,
                groupSlot: 0,
                groupSize: 1,
                subRole: isSweeper ? 0 : 2,
              });
            } else {
              // Commuter or strolling friend (with shopping bag or phone pause!)
              const propRoll = rng();
              const walkProp: ActivityPropKind = propRoll < 0.22 ? "bag" : propRoll < 0.36 ? "phone" : "none";
              const app = pickPedAppearance(true, true, 0.24, walkProp);
              const walkSpeed = app.isJogger ? 2.15 + rng() * 0.50 : 1.00 + rng() * 0.65;
              peds.push({
                mode: "walk",
                ax: reverse ? lbx : lax,
                az: reverse ? lbz : laz,
                bx: reverse ? lax : lbx,
                bz: reverse ? laz : lbz,
                ay: reverse ? heights.by : heights.ay,
                my: heights.my,
                by: reverse ? heights.ay : heights.by,
                slopePitch: reverse ? -heights.slopePitch : heights.slopePitch,
                segLen,
                yaw: reverse ? baseYaw + Math.PI : baseYaw,
                phase: rng(),
                cycleRate: walkSpeed / (segLen * 2.55),
                ...app,
                crossNodeId: -1,
                crossAxis: 0,
                groupId: 0,
                groupSlot: 0,
                groupSize: 1,
                subRole: 0,
              });
            }
          }
        }
      }
    }

    // Stage 3b: Fill any remaining urban budget with bustling market/plaza life (social circles + strollers)
    if (peds.length < maxUrbanPeds) {
      for (const uc of URBAN_CLUSTERS) {
        if (peds.length >= maxUrbanPeds) break;
        const [minX, maxX, minZ, maxZ] = uc.bounds;
        const attempts = uc.density === "core" ? (isCompact ? 90 : 220) : (isCompact ? 45 : 110);
        for (let a = 0; a < attempts; a++) {
          if (peds.length >= maxUrbanPeds) break;
          const ax = minX + rng() * (maxX - minX);
          const az = minZ + rng() * (maxZ - minZ);
          if (!isClearPedPoint(ax, az, 0.65, false)) continue;
          if (rng() < 0.45) {
            spawnSocialCircle(ax, az, isCompact ? 3 : 4, maxUrbanPeds, 0.36);
            continue;
          }
          const ang = rng() * Math.PI * 2;
          const segLen = 2.2 + rng() * 4.2;
          const bx = ax + Math.sin(ang) * segLen;
          const bz = az + Math.cos(ang) * segLen;
          if (!isClearWalkSegment(ax, az, bx, bz, 0.65, false)) continue;
          const heights = sampleSegHeights(ax, az, bx, bz, false);
          const yaw = Math.atan2(bx - ax, bz - az);
          const groupN = uc.density === "core" ? (isCompact ? 2 : 3) : (isCompact ? 1 : 2);
          const sharedPhase = rng(); // Strolling friends walk together in sync!
          for (let g = 0; g < groupN; g++) {
            if (peds.length >= maxUrbanPeds) break;
            const lat = (g - (groupN - 1) * 0.5) * 0.36;
            const lx = Math.cos(yaw) * lat;
            const lz = -Math.sin(yaw) * lat;
            const app = pickPedAppearance(true, false, 0.28, rng() < 0.25 ? "bag" : "none");
            const walkSpeed = 0.95 + rng() * 0.45;
            peds.push({
              mode: "walk",
              ax: ax + lx, az: az + lz, bx: bx + lx, bz: bz + lz,
              ay: heights.ay, my: heights.my, by: heights.by, slopePitch: heights.slopePitch,
              segLen,
              yaw,
              phase: (sharedPhase + g * 0.015) % 1,
              cycleRate: walkSpeed / (segLen * 2.55),
              ...app,
              crossNodeId: -1,
              crossAxis: 0,
              groupId: 0,
              groupSlot: g,
              groupSize: groupN,
              subRole: 0,
            });
          }
        }
      }
    }

    // =========================================================================
    // STAGE 4: Village & Dirt Road Community Life (Social Circles, Loaders & Walkers)
    // =========================================================================
    for (const dr of DIRT_ROADS) {
      if (peds.length >= maxTotalPeds) break;
      const samples = samplePolyline(dr.points, 5.8);
      for (let si = 0; si < samples.length - 1; si++) {
        if (peds.length >= maxTotalPeds) break;
        const s = samples[si];
        const sNext = samples[si + 1];
        const walkOff = dr.width * 0.5 + 0.72;
        const nx = Math.cos(s.yaw), nz = -Math.sin(s.yaw);
        const nx2 = Math.cos(sNext.yaw), nz2 = -Math.sin(sNext.yaw);
        for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
          if (peds.length >= maxTotalPeds) break;
          const side = sideIdx === 0 ? 1 : -1;
          const ax = s.x + nx * walkOff * side;
          const az = s.z + nz * walkOff * side;
          const bx = sNext.x + nx2 * walkOff * side;
          const bz = sNext.z + nz2 * walkOff * side;
          const segLen = Math.hypot(bx - ax, bz - az);
          if (segLen < 1.4 || segLen > 9.8) continue;
          if (!isClearWalkSegment(ax, az, bx, bz, 0.48, false)) continue;
          // Village roadside socializing circles
          if (rng() < 0.28 && peds.length < maxTotalPeds - 3) {
            const mx = (ax + bx) * 0.5 + nx * 0.35 * side;
            const mz = (az + bz) * 0.5 + nz * 0.35 * side;
            if (isClearPedPoint(mx, mz, 0.52, false)) {
              spawnSocialCircle(mx, mz, 3, maxTotalPeds, 0.32);
            }
          }
          const heights = sampleSegHeights(ax, az, bx, bz, false);
          const baseYaw = Math.atan2(bx - ax, bz - az);
          const count = isCompact ? 2 : 3 + Math.floor(rng() * 3);
          for (let k = 0; k < count; k++) {
            if (peds.length >= maxTotalPeds) break;
            const lat = (rng() - 0.5) * 0.30;
            const reverse = k % 2 === 1;
            const isCrateWorker = rng() < 0.14;
            const app = pickPedAppearance(true, false, 0.40, isCrateWorker ? "crate" : rng() < 0.22 ? "bag" : "none");
            const walkSpeed = 0.92 + rng() * 0.50;
            peds.push({
              mode: isCrateWorker ? "work_craft" : "walk",
              ax: (reverse ? bx : ax) + nx * lat,
              az: (reverse ? bz : az) + nz * lat,
              bx: (reverse ? ax : bx) + nx2 * lat,
              bz: (reverse ? az : bz) + nz2 * lat,
              ay: reverse ? heights.by : heights.ay,
              my: heights.my,
              by: reverse ? heights.ay : heights.by,
              slopePitch: reverse ? -heights.slopePitch : heights.slopePitch,
              segLen,
              yaw: reverse ? baseYaw + Math.PI : baseYaw,
              phase: rng(),
              cycleRate: walkSpeed / (segLen * 2.60),
              ...app,
              crossNodeId: -1,
              crossAxis: 0,
              groupId: 0,
              groupSlot: 0,
              groupSize: 1,
              subRole: isCrateWorker ? 2 : 0,
            });
          }
        }
      }
    }

    const mergedProps = parts.length > 0 ? mergeGeometries(parts, false) : null;
    parts.forEach((g) => g.dispose());
    return {
      propGeo: mergedProps,
      parkedCars: cars,
      pedestrians: peds,
      stallGlows: glows,
      headPanCount: headPanCounter,
      umbrellaCount: umbrellaCounter,
      activityPropCount: activityPropCounter,
    };
  }, [roadGraph, maxCars, maxUrbanPeds, maxTotalPeds, isCompact]);

  // Procedurally sculpted 8-rib rain umbrella canopy dome + slender shaft + football + handheld prop geo
  const { umbrellaCanopyGeo, umbrellaPoleGeo, footballGeo, activityPropGeo } = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.002, 0.145),
      new THREE.Vector2(0.014, 0.132),
      new THREE.Vector2(0.075, 0.120),
      new THREE.Vector2(0.160, 0.092),
      new THREE.Vector2(0.235, 0.046),
      new THREE.Vector2(0.285, 0.0),
    ];
    const canopy = new THREE.LatheGeometry(profile, 8);
    canopy.computeVertexNormals();
    const pole = new THREE.CylinderGeometry(0.012, 0.015, 0.42, 5);
    const ball = new THREE.IcosahedronGeometry(0.145, 1);
    const handheld = new THREE.BoxGeometry(1, 1, 1);
    return { umbrellaCanopyGeo: canopy, umbrellaPoleGeo: pole, footballGeo: ball, activityPropGeo: handheld };
  }, []);
  useEffect(() => {
    return () => {
      umbrellaCanopyGeo.dispose();
      umbrellaPoleGeo.dispose();
      footballGeo.dispose();
      activityPropGeo.dispose();
    };
  }, [umbrellaCanopyGeo, umbrellaPoleGeo, footballGeo, activityPropGeo]);

  const propMat = useMemo(() => {
    const wPBR = getRealisticBuildingWallPBR();
    return new THREE.MeshStandardMaterial({ color: "#ffffff", map: wPBR.map, vertexColors: true, roughness: 0.84, metalness: 0.06 });
  }, []);
  const spillMat = useMemo(() => {return new THREE.MeshBasicMaterial({map: softPoolTexture(), color: "#ffbe6b", transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending,});}, []);
  const parkedShadowMat = useMemo(() => {return new THREE.MeshBasicMaterial({map: contactShadowTexture(), color: "#05070c", transparent: true, opacity: 0.56, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,});}, []);
  useEffect(() => {parkedShadowMat.opacity = isNight ? 0.34 : 0.56;}, [parkedShadowMat, isNight]);
  const lightGeos = useMemo(() => getSharedLightPlaneGeos(), []);
  const parkedSedans = useMemo(() => parkedCars.filter((c) => c.kind === "sedan"), [parkedCars]);
  const parkedVans = useMemo(() => parkedCars.filter((c) => c.kind === "van"), [parkedCars]);
  const parkedPickups = useMemo(() => parkedCars.filter((c) => c.kind === "pickup"), [parkedCars]);
  const parkedSedanBodyRef = useRef<THREE.InstancedMesh>(null);
  const parkedSedanDetailRef = useRef<THREE.InstancedMesh>(null);
  const parkedVanBodyRef = useRef<THREE.InstancedMesh>(null);
  const parkedVanDetailRef = useRef<THREE.InstancedMesh>(null);
  const parkedPickupBodyRef = useRef<THREE.InstancedMesh>(null);
  const parkedPickupDetailRef = useRef<THREE.InstancedMesh>(null);
  const parkedShadowRef = useRef<THREE.InstancedMesh>(null);
  const vehArchetypes = useMemo(() => getVehicleArchetypeGeos(), []);
  const orgGeos = useMemo(() => getOrganicAndPropGeos(), []);
  const pedBodyRef = useRef<THREE.InstancedMesh>(null);
  const pedHeadRef = useRef<THREE.InstancedMesh>(null);
  const pedHairRef = useRef<THREE.InstancedMesh>(null);
  const pedLegLRef = useRef<THREE.InstancedMesh>(null);
  const pedLegRRef = useRef<THREE.InstancedMesh>(null);
  const pedArmLRef = useRef<THREE.InstancedMesh>(null);
  const pedArmRRef = useRef<THREE.InstancedMesh>(null);
  const pedLoadRef = useRef<THREE.InstancedMesh>(null);
  const pedUmbrellaCanopyRef = useRef<THREE.InstancedMesh>(null);
  const pedUmbrellaPoleRef = useRef<THREE.InstancedMesh>(null);
  const pedActivityPropRef = useRef<THREE.InstancedMesh>(null);
  const footballsRef = useRef<THREE.InstancedMesh>(null);
  const glowRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const crossStateRef = useRef<Float32Array | null>(null);
  const pedPhaseRef = useRef<Float32Array | null>(null);
  const pedLastTimeRef = useRef<Float32Array | null>(null);
  const weatherRef = useRef(weather);
  const hourRef = useRef(hour);
  useEffect(() => { weatherRef.current = weather; }, [weather]);
  useEffect(() => { hourRef.current = hour; }, [hour]);
  const rainBlendRef = useRef(weather === "rain" || weather === "thunderstorm" ? 1 : weather === "drizzle" ? 0.62 : 0);
  const dustBlendRef = useRef(weather === "dust_storm" ? 1 : 0);
  const heatBlendRef = useRef(weather === "humid_heat" ? 1 : 0);
  const rainbowBlendRef = useRef(weather === "rainbow_clearing" ? 1 : 0);
  const initializedPedsRef = useRef(false);
  const sliceRef = useRef(0);
  const camFwdTmp = useMemo(() => new THREE.Vector3(), []);
  const pitchMatchStates = useMemo(() => createPitchMatchStates(), []);
  const poseOut = useMemo(() => createLivingPoseOut(), []);

  useEffect(() => {
    initializedPedsRef.current = false;
    const col = new THREE.Color();
    const fillParked = (
      list: typeof parkedCars,
      bodyRef: React.RefObject<THREE.InstancedMesh | null>,
      detailRef: React.RefObject<THREE.InstancedMesh | null>
    ) => {
      if (!bodyRef.current || !detailRef.current || list.length === 0) return;
      list.forEach((c, i) => {
        dummy.position.set(c.x, c.y - 0.03, c.z);
        dummy.rotation.set(0, c.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bodyRef.current!.setMatrixAt(i, dummy.matrix);
        detailRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(c.color);
        bodyRef.current!.setColorAt(i, col);
      });
      bodyRef.current.instanceMatrix.needsUpdate = true;
      detailRef.current.instanceMatrix.needsUpdate = true;
      if (bodyRef.current.instanceColor) bodyRef.current.instanceColor.needsUpdate = true;
    };
    fillParked(parkedSedans, parkedSedanBodyRef, parkedSedanDetailRef);
    fillParked(parkedVans, parkedVanBodyRef, parkedVanDetailRef);
    fillParked(parkedPickups, parkedPickupBodyRef, parkedPickupDetailRef);
    if (parkedShadowRef.current && parkedCars.length > 0) {
      parkedCars.forEach((c, i) => {
        const arch = c.kind === "van" ? vehArchetypes.bus : c.kind === "pickup" ? vehArchetypes.pickup : vehArchetypes.sedan;
        dummy.position.set(c.x, c.y + 0.014, c.z);
        dummy.rotation.set(0, c.yaw, 0);
        dummy.scale.set(arch.width * 1.48, 1, arch.halfLen * 2.38);
        dummy.updateMatrix();
        parkedShadowRef.current!.setMatrixAt(i, dummy.matrix);
      });
      parkedShadowRef.current.instanceMatrix.needsUpdate = true;
      parkedShadowRef.current.computeBoundingSphere();
    }
    if (pedBodyRef.current && pedHeadRef.current) {
      pedestrians.forEach((p, i) => {
        col.set(p.color);
        pedBodyRef.current!.setColorAt(i, col);
        col.set(p.skinColor);
        pedHeadRef.current!.setColorAt(i, col);
        if (pedArmLRef.current && pedArmRRef.current) {pedArmLRef.current.setColorAt(i, col); pedArmRRef.current.setColorAt(i, col);}
        if (pedHairRef.current) {col.set(p.hairColor); pedHairRef.current.setColorAt(i, col);}
        if (pedLegLRef.current && pedLegRRef.current) {
          col.set(p.pantsColor);
          pedLegLRef.current.setColorAt(i, col);
          pedLegRRef.current.setColorAt(i, col);
        }
        if (p.umbrellaIdx >= 0 && pedUmbrellaCanopyRef.current) {
          col.set(p.umbrellaColor);
          pedUmbrellaCanopyRef.current.setColorAt(p.umbrellaIdx, col);
        }
        if (p.propIdx >= 0 && pedActivityPropRef.current) {
          col.set(p.propColor);
          pedActivityPropRef.current.setColorAt(p.propIdx, col);
        }
      });
      if (pedBodyRef.current.instanceColor) pedBodyRef.current.instanceColor.needsUpdate = true;
      if (pedHeadRef.current.instanceColor) pedHeadRef.current.instanceColor.needsUpdate = true;
      if (pedHairRef.current?.instanceColor) pedHairRef.current.instanceColor.needsUpdate = true;
      if (pedLegLRef.current?.instanceColor) pedLegLRef.current.instanceColor.needsUpdate = true;
      if (pedLegRRef.current?.instanceColor) pedLegRRef.current.instanceColor.needsUpdate = true;
      if (pedArmLRef.current?.instanceColor) pedArmLRef.current.instanceColor.needsUpdate = true;
      if (pedArmRRef.current?.instanceColor) pedArmRRef.current.instanceColor.needsUpdate = true;
      if (pedUmbrellaCanopyRef.current?.instanceColor) pedUmbrellaCanopyRef.current.instanceColor.needsUpdate = true;
      if (pedActivityPropRef.current?.instanceColor) pedActivityPropRef.current.instanceColor.needsUpdate = true;
    }
    [parkedSedanBodyRef, parkedSedanDetailRef, parkedVanBodyRef, parkedVanDetailRef, parkedPickupBodyRef, parkedPickupDetailRef, parkedShadowRef].forEach((r) => {
      if (r.current) {r.current.updateMatrix(); r.current.matrixAutoUpdate = false;}
    });
  }, [parkedCars, parkedSedans, parkedVans, parkedPickups, pedestrians, vehArchetypes, dummy]);

  useEffect(() => {
    if (!glowRef.current || stallGlows.length === 0) return;
    stallGlows.forEach((g, i) => {
      dummy.position.set(g.x, g.y, g.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(g.scale, g.scale, 1);
      dummy.updateMatrix();
      glowRef.current!.setMatrixAt(i, dummy.matrix);
    });
    glowRef.current.instanceMatrix.needsUpdate = true;
    glowRef.current.computeBoundingSphere();
  }, [stallGlows, dummy, isNight]);

  const pedAccumRef = useRef(1.0);
  useFrame(({ clock, camera }, delta) => {
    const bodyMesh = pedBodyRef.current;
    const headMesh = pedHeadRef.current;
    const pedCount = pedestrians.length;
    if (!bodyMesh || !headMesh || pedCount === 0) return;
    const minInterval = LIVE_ZOOM_LOD.tier === "far" ? 0.065 : 0.032;
    pedAccumRef.current += Math.min(0.1, delta || 0.033);
    if (pedAccumRef.current < minInterval) return;
    const stepDt = pedAccumRef.current;
    pedAccumRef.current = 0;
    const t = clock.elapsedTime;

    // Smoothly damp all 12 Ghana weather reaction channels
    const curWeather = weatherRef.current;
    const isStorm = curWeather === "thunderstorm";
    const isHeavyRain = curWeather === "rain" || isStorm;
    const isDrizzle = curWeather === "drizzle";
    const targetRain = isHeavyRain ? 1 : isDrizzle ? 0.62 : 0;
    const prevRainBlend = rainBlendRef.current;
    const rainBlend = THREE.MathUtils.damp(prevRainBlend, targetRain, targetRain > prevRainBlend ? 2.8 : 2.2, stepDt);
    rainBlendRef.current = Math.abs(rainBlend - targetRain) < 0.002 ? targetRain : rainBlend;
    const rainActive = rainBlendRef.current > 0.004;
    const rainTransitioning = Math.abs(rainBlendRef.current - prevRainBlend) > 0.001;

    const targetDust = curWeather === "dust_storm" ? 1 : 0;
    dustBlendRef.current = THREE.MathUtils.damp(dustBlendRef.current, targetDust, 2.2, stepDt);
    const targetHeat = curWeather === "humid_heat" ? 1 : 0;
    heatBlendRef.current = THREE.MathUtils.damp(heatBlendRef.current, targetHeat, 2.0, stepDt);
    const targetRainbow = curWeather === "rainbow_clearing" ? 1 : 0;
    rainbowBlendRef.current = THREE.MathUtils.damp(rainbowBlendRef.current, targetRainbow, 2.0, stepDt);

    const umbCanopyMesh = pedUmbrellaCanopyRef.current;
    const umbPoleMesh = pedUmbrellaPoleRef.current;
    if (umbCanopyMesh) umbCanopyMesh.visible = rainActive;
    if (umbPoleMesh) umbPoleMesh.visible = rainActive;

    // Update live 3D football matches on all 3 Obuasi pitches!
    updateFootballMatches(pitchMatchStates, t, rainBlendRef.current, getObuasiTerrainHeight);
    const ballMesh = footballsRef.current;
    if (ballMesh) {
      const ballArr = ballMesh.instanceMatrix.array as Float32Array;
      for (let bi = 0; bi < pitchMatchStates.length; bi++) {
        const st = pitchMatchStates[bi];
        writeFastMatYXZ(ballArr, bi, st.ballX, st.ballY, st.ballZ, t * 4.5 + bi, t * 3.2, 0, 1, 1, 1);
      }
      ballMesh.instanceMatrix.needsUpdate = true;
    }

    if (!crossStateRef.current || crossStateRef.current.length !== pedCount * 2) {
      const cArr = new Float32Array(pedCount * 2);
      const pArr = new Float32Array(pedCount);
      const ltArr = new Float32Array(pedCount);
      for (let i = 0; i < pedCount; i++) {
        const p = pedestrians[i];
        cArr[i * 2] = p.mode === "crosswalk" ? (p.phase < 0.45 ? 0 : p.phase > 0.55 ? 1 : p.phase) : 0;
        cArr[i * 2 + 1] = p.phase < 0.5 ? 1 : -1;
        pArr[i] = p.phase;
        ltArr[i] = t;
      }
      crossStateRef.current = cArr;
      pedPhaseRef.current = pArr;
      pedLastTimeRef.current = ltArr;
    }
    const crossState = crossStateRef.current;
    const pedPhases = pedPhaseRef.current!;
    const pedLastTimes = pedLastTimeRef.current!;

    // Compute approximate ground focal point under camera view for distance-tiered crowd LOD
    camera.getWorldDirection(camFwdTmp);
    const hitT = camFwdTmp.y < -0.08 ? Math.min(180, Math.max(0, -camera.position.y / camFwdTmp.y)) : 45;
    const focusX = camera.position.x + camFwdTmp.x * hitT;
    const focusZ = camera.position.z + camFwdTmp.z * hitT;
    const nearR2 = 88 * 88;
    const midR2 = 175 * 175;
    const slice = (sliceRef.current = (sliceRef.current + 1) & 3);
    const forceAll = !initializedPedsRef.current || rainTransitioning;
    initializedPedsRef.current = true;

    const bodyArr = bodyMesh.instanceMatrix.array as Float32Array;
    const headArr = headMesh.instanceMatrix.array as Float32Array;
    const hairMesh = pedHairRef.current;
    const hairArr = hairMesh ? (hairMesh.instanceMatrix.array as Float32Array) : null;
    const legLMesh = pedLegLRef.current;
    const legRMesh = pedLegRRef.current;
    const legLArr = legLMesh ? (legLMesh.instanceMatrix.array as Float32Array) : null;
    const legRArr = legRMesh ? (legRMesh.instanceMatrix.array as Float32Array) : null;
    const armLMesh = pedArmLRef.current;
    const armRMesh = pedArmRRef.current;
    const armLArr = armLMesh ? (armLMesh.instanceMatrix.array as Float32Array) : null;
    const armRArr = armRMesh ? (armRMesh.instanceMatrix.array as Float32Array) : null;
    const loadMesh = pedLoadRef.current;
    const loadArr = loadMesh ? (loadMesh.instanceMatrix.array as Float32Array) : null;
    const actPropMesh = pedActivityPropRef.current;
    const actPropArr = actPropMesh ? (actPropMesh.instanceMatrix.array as Float32Array) : null;
    const umbCanopyArr = umbCanopyMesh && rainActive ? (umbCanopyMesh.instanceMatrix.array as Float32Array) : null;
    const umbPoleArr = umbPoleMesh && rainActive ? (umbPoleMesh.instanceMatrix.array as Float32Array) : null;

    const stormBoost = isStorm ? 1.15 : 1.0;
    const rb = rainBlendRef.current;
    const db = dustBlendRef.current;
    const hb = heatBlendRef.current;
    const rbb = rainbowBlendRef.current;
    const curHour = hourRef.current;
    const weatherCtx = {
      t,
      pedDt: stepDt,
      rainFactor: rb,
      isStorm,
      dustFactor: db,
      heatFactor: hb,
      rainbowFactor: rbb,
      hour: curHour,
    };

    for (let i = 0; i < pedCount; i++) {
      const p = pedestrians[i];
      if (!forceAll) {
        const dx = (p.ax + p.bx) * 0.5 - focusX;
        const dz = (p.az + p.bz) * 0.5 - focusZ;
        const d2 = dx * dx + dz * dz;
        if (d2 >= midR2) {
          if ((i & 3) !== slice) continue;
        } else if (d2 >= nearR2) {
          if ((i & 1) !== (slice & 1)) continue;
        }
      }

      const pedDt = Math.min(0.35, Math.max(0.001, t - pedLastTimes[i]));
      pedLastTimes[i] = t;
      weatherCtx.pedDt = pedDt;

      // Per-pedestrian staggered rain reaction + Saharan dust storm brisk pace / heatwave chill pace
      const pedRain = rb <= 0 ? 0 : rb >= 1 ? 1 : Math.max(0, Math.min(1, (rb - p.phase * 0.28) / 0.72));
      const weatherSpeedMult =
        (1 + pedRain * (p.hasUmbrella ? 0.85 : 1.40) * stormBoost + db * 0.26) * (1 - hb * 0.14);

      let segT = 0;
      let speedRatio = 0;
      let faceYaw = p.yaw;
      let distWalked = 0;
      let idleLook = 0;

      if (p.mode === "crosswalk") {
        const node = roadGraph.nodes[p.crossNodeId];
        const canStartCross = node ? canPedestrianStartCrossing(node, p.crossAxis, t, 3.8) : false;
        let posFrac = crossState[i * 2];
        let dir = crossState[i * 2 + 1];
        const inStreet = posFrac > 0.06 && posFrac < 0.94;
        if (canStartCross || inStreet) {
          const crossSpeed = ((inStreet && !canStartCross ? 2.65 : 1.65) * weatherSpeedMult) / Math.max(2.0, p.segLen);
          posFrac += dir * crossSpeed * pedDt;
          if (posFrac >= 1) { posFrac = 1; dir = -1; }
          else if (posFrac <= 0) { posFrac = 0; dir = 1; }
          speedRatio = (inStreet && !canStartCross ? 1.25 : 0.95) * (1 + pedRain * 0.48);
          crossState[i * 2] = posFrac;
          crossState[i * 2 + 1] = dir;
        } else {
          speedRatio = 0;
          idleLook = Math.sin(t * (2.1 + pedRain * 1.4) + p.phase * 14) * (0.42 * (1 - pedRain * 0.5));
        }
        segT = posFrac;
        faceYaw = dir > 0 ? p.yaw : p.yaw + Math.PI;
        distWalked = posFrac * p.segLen;
      } else if (p.mode === "walk" || (p.mode === "work_craft" && p.subRole === 2)) {
        // Continuous accumulated phase avoids any teleport when weather speed changes
        let u = pedPhases[i] + p.cycleRate * weatherSpeedMult * pedDt;
        if (u >= 1) u -= Math.floor(u);
        pedPhases[i] = u;
        const walkSpan = 0.40 + pedRain * 0.06;
        const peakSpeed = (p.isJogger ? 1.38 : 1.0) * (1 + pedRain * (p.hasUmbrella ? 0.38 : 0.65));
        if (u < walkSpan) {
          const w = u / walkSpan;
          const smooth = w * w * (3 - 2 * w);
          segT = smooth;
          speedRatio = Math.min(peakSpeed, 6 * w * (1 - w) * peakSpeed * 1.15);
          faceYaw = p.yaw;
          distWalked = smooth * p.segLen;
        } else if (u < 0.50) {
          segT = 1;
          speedRatio = 0;
          const turnSpan = 0.50 - walkSpan;
          const turnT = THREE.MathUtils.smoothstep((u - walkSpan) / Math.max(0.01, turnSpan), 0, 1);
          faceYaw = p.yaw + turnT * Math.PI;
          distWalked = p.segLen;
          idleLook = Math.sin((u - walkSpan) * 38) * 0.28 * (1 - turnT) * (1 - pedRain * 0.7);
        } else if (u < 0.50 + walkSpan) {
          const w = (u - 0.50) / walkSpan;
          const smooth = w * w * (3 - 2 * w);
          segT = 1 - smooth;
          speedRatio = Math.min(peakSpeed, 6 * w * (1 - w) * peakSpeed * 1.15);
          faceYaw = p.yaw + Math.PI;
          distWalked = p.segLen + smooth * p.segLen;
        } else {
          segT = 0;
          speedRatio = 0;
          const turnSpan = 0.50 - walkSpan;
          const turnT = THREE.MathUtils.smoothstep((u - (0.50 + walkSpan)) / Math.max(0.01, turnSpan), 0, 1);
          faceYaw = p.yaw + Math.PI + turnT * Math.PI;
          distWalked = p.segLen * 2;
          idleLook = Math.sin((u - (0.50 + walkSpan)) * 38) * 0.28 * (1 - turnT) * (1 - pedRain * 0.7);
        }
      }

      // Evaluate full living citizen activity pose (zero allocation!)
      evaluateLivingCitizenPose(
        p,
        weatherCtx,
        segT,
        speedRatio,
        faceYaw,
        distWalked,
        idleLook,
        pitchMatchStates,
        poseOut
      );

      const hs = p.heightScale;
      const sinY = Math.sin(poseOut.faceYaw);
      const cosY = Math.cos(poseOut.faceYaw);
      const rightX = -cosY;
      const rightZ = sinY;
      const px = poseOut.wx + rightX * poseOut.sway;
      const pz = poseOut.wz + rightZ * poseOut.sway;
      const wy = poseOut.wy + poseOut.hipDrop;
      const bob = poseOut.bob;
      const torsoW = (p.female ? 0.15 : 0.175) * hs;

      writeFastMatYXZ(
        bodyArr, i,
        px, wy + 0.295 * hs + bob, pz,
        poseOut.bodyPitch, poseOut.faceYaw + poseOut.torsoTwist, poseOut.bodyRoll,
        torsoW, 0.23 * hs, 0.11 * hs
      );

      writeFastMatYXZ(
        headArr, i,
        px, wy + 0.472 * hs + bob, pz,
        poseOut.headPitch, poseOut.headYaw, 0,
        0.115 * hs, 0.125 * hs, 0.115 * hs
      );

      if (hairArr) {
        writeFastMatYXZ(
          hairArr, i,
          px - Math.sin(poseOut.headYaw) * 0.006, wy + 0.535 * hs + bob, pz - Math.cos(poseOut.headYaw) * 0.006,
          poseOut.headPitch, poseOut.headYaw, 0,
          (p.female ? 0.135 : 0.12) * hs, (p.female ? 0.068 : 0.05) * hs, (p.female ? 0.14 : 0.125) * hs
        );
      }

      if (legLArr && legRArr) {
        const legOff = 0.042 * hs;
        const hipY = wy + 0.215 * hs + bob * 0.45;
        const halfLeg = 0.102 * hs;
        const sinL = Math.sin(poseOut.legPitchL), cosL = Math.cos(poseOut.legPitchL);
        const sinR = Math.sin(poseOut.legPitchR), cosR = Math.cos(poseOut.legPitchR);
        writeFastMatYXZ(
          legLArr, i,
          px - rightX * legOff - sinY * sinL * halfLeg, hipY - cosL * halfLeg, pz - rightZ * legOff - cosY * sinL * halfLeg,
          poseOut.legPitchL, poseOut.faceYaw, poseOut.legRollL,
          0.066 * hs, 0.205 * hs, 0.066 * hs
        );
        writeFastMatYXZ(
          legRArr, i,
          px + rightX * legOff - sinY * sinR * halfLeg, hipY - cosR * halfLeg, pz + rightZ * legOff - cosY * sinR * halfLeg,
          poseOut.legPitchR, poseOut.faceYaw, poseOut.legRollR,
          0.066 * hs, 0.205 * hs, 0.066 * hs
        );
      }

      if (armLArr && armRArr) {
        const armOff = torsoW * 0.5 + 0.030 * hs;
        const shY = wy + 0.382 * hs + bob;
        const halfArm = 0.092 * hs;
        const sinAL = Math.sin(poseOut.armPitchL), cosAL = Math.cos(poseOut.armPitchL);
        const sinAR = Math.sin(poseOut.armPitchR), cosAR = Math.cos(poseOut.armPitchR);
        writeFastMatYXZ(
          armLArr, i,
          px - rightX * armOff - sinY * sinAL * halfArm, shY - cosAL * halfArm, pz - rightZ * armOff - cosY * sinAL * halfArm,
          poseOut.armPitchL, poseOut.faceYaw + poseOut.torsoTwist, poseOut.armRollL,
          0.050 * hs, 0.186 * hs, 0.050 * hs
        );
        writeFastMatYXZ(
          armRArr, i,
          px + rightX * armOff - sinY * sinAR * halfArm, shY - cosAR * halfArm, pz + rightZ * armOff - cosY * sinAR * halfArm,
          poseOut.armPitchR, poseOut.faceYaw + poseOut.torsoTwist, poseOut.armRollR,
          0.050 * hs, 0.186 * hs, 0.050 * hs
        );
      }

      if (loadArr && p.headPanIdx >= 0) {
        writeFastMatYXZ(loadArr, p.headPanIdx, px, wy + 0.595 * hs + bob, pz, 0, poseOut.headYaw, 0, 0.22 * hs, 0.075 * hs, 0.22 * hs);
      }

      if (actPropArr && p.propIdx >= 0) {
        if (poseOut.propActive) {
          const prX = px + sinY * poseOut.propFwd + rightX * poseOut.propRight;
          const prY = wy + poseOut.propUp + bob;
          const prZ = pz + cosY * poseOut.propFwd + rightZ * poseOut.propRight;
          writeFastMatYXZ(
            actPropArr, p.propIdx,
            prX, prY, prZ,
            poseOut.propPitch, poseOut.faceYaw + poseOut.propYawOff, 0,
            poseOut.propSx, poseOut.propSy, poseOut.propSz
          );
        } else {
          writeFastMatYXZ(actPropArr, p.propIdx, px, -999, pz, 0, 0, 0, 0.0001, 0.0001, 0.0001);
        }
      }

      if (umbCanopyArr && umbPoleArr && p.umbrellaIdx >= 0) {
        if (pedRain > 0.01) {
          const openScale = pedRain < 1 ? Math.min(1.04, pedRain * (1.28 - 0.24 * pedRain)) : 1.0;
          const gust = Math.sin(t * 2.8 + p.phase * 19) * (isStorm ? 0.09 : 0.045);
          const umbPitch = 0.17 + pedRain * 0.09 + gust;
          const umbRoll = -poseOut.sway * 2.4 + Math.cos(t * 2.3 + p.phase * 13) * 0.04;
          const umbHeadClear = p.hasHeadPan ? 0.71 : 0.61;
          const offFwd = 0.065 * hs;
          const offRight = 0.048 * hs;
          const ux = px + sinY * offFwd + rightX * offRight;
          const uz = pz + cosY * offFwd + rightZ * offRight;
          const uyCanopy = wy + umbHeadClear * hs + bob;
          const poleDrop = 0.155 * hs;
          const sinUP = Math.sin(umbPitch), cosUP = Math.cos(umbPitch);
          const uxPole = ux - sinY * sinUP * poleDrop;
          const uyPole = uyCanopy - cosUP * poleDrop;
          const uzPole = uz - cosY * sinUP * poleDrop;
          writeFastMatYXZ(
            umbCanopyArr, p.umbrellaIdx,
            ux, uyCanopy, uz,
            umbPitch, poseOut.faceYaw, umbRoll,
            openScale * hs, (0.35 + 0.65 * openScale) * hs, openScale * hs
          );
          writeFastMatYXZ(
            umbPoleArr, p.umbrellaIdx,
            uxPole, uyPole, uzPole,
            umbPitch, poseOut.faceYaw, umbRoll,
            hs, openScale * hs, hs
          );
        } else {
          writeFastMatYXZ(umbCanopyArr, p.umbrellaIdx, px, -999, pz, 0, 0, 0, 0.0001, 0.0001, 0.0001);
          writeFastMatYXZ(umbPoleArr, p.umbrellaIdx, px, -999, pz, 0, 0, 0, 0.0001, 0.0001, 0.0001);
        }
      }
    }

    bodyMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
    if (hairMesh) hairMesh.instanceMatrix.needsUpdate = true;
    if (legLMesh) legLMesh.instanceMatrix.needsUpdate = true;
    if (legRMesh) legRMesh.instanceMatrix.needsUpdate = true;
    if (armLMesh) armLMesh.instanceMatrix.needsUpdate = true;
    if (armRMesh) armRMesh.instanceMatrix.needsUpdate = true;
    if (loadMesh) loadMesh.instanceMatrix.needsUpdate = true;
    if (actPropMesh) actPropMesh.instanceMatrix.needsUpdate = true;
    if (umbCanopyMesh && rainActive) umbCanopyMesh.instanceMatrix.needsUpdate = true;
    if (umbPoleMesh && rainActive) umbPoleMesh.instanceMatrix.needsUpdate = true;
  });

  useEffect(() => {return () => {propGeo?.dispose();};}, [propGeo]);
  useEffect(() => {return () => {propMat.dispose(); spillMat.dispose(); parkedShadowMat.dispose();};}, [propMat, spillMat, parkedShadowMat]);

  return (
    <group name="empire-busy-street-props">
      {propGeo && (<mesh geometry={propGeo} material={propMat} castShadow={!perf.isLowSpec && !perf.isMobile && perf.shadows !== false} receiveShadow={!perf.isLowSpec && perf.shadows !== false} />)}
      {parkedCars.length > 0 && (
        <instancedMesh ref={parkedShadowRef} args={[lightGeos.poolPlane, undefined, parkedCars.length]} material={parkedShadowMat} raycast={() => null} />
      )}
      {parkedSedans.length > 0 && (
        <>
          <instancedMesh ref={parkedSedanBodyRef} args={[vehArchetypes.sedan.body, undefined, parkedSedans.length]} castShadow={!perf.isLowSpec && !perf.isMobile && perf.shadows !== false}>
            <meshStandardMaterial color="#ffffff" roughness={0.34} metalness={0.28} />
          </instancedMesh>
          <instancedMesh ref={parkedSedanDetailRef} args={[vehArchetypes.sedan.detail, undefined, parkedSedans.length]}><meshStandardMaterial vertexColors roughness={0.55} metalness={0.18} /></instancedMesh>
        </>
      )}
      {parkedVans.length > 0 && (
        <>
          <instancedMesh ref={parkedVanBodyRef} args={[vehArchetypes.bus.body, undefined, parkedVans.length]} castShadow={!perf.isLowSpec && !perf.isMobile && perf.shadows !== false}>
            <meshStandardMaterial color="#ffffff" roughness={0.38} metalness={0.22} />
          </instancedMesh>
          <instancedMesh ref={parkedVanDetailRef} args={[vehArchetypes.bus.detail, undefined, parkedVans.length]}><meshStandardMaterial vertexColors roughness={0.58} metalness={0.15} /></instancedMesh>
        </>
      )}
      {parkedPickups.length > 0 && (
        <>
          <instancedMesh ref={parkedPickupBodyRef} args={[vehArchetypes.pickup.body, undefined, parkedPickups.length]} castShadow={!perf.isLowSpec && !perf.isMobile && perf.shadows !== false}>
            <meshStandardMaterial color="#ffffff" roughness={0.40} metalness={0.24} />
          </instancedMesh>
          <instancedMesh ref={parkedPickupDetailRef} args={[vehArchetypes.pickup.detail, undefined, parkedPickups.length]}><meshStandardMaterial vertexColors roughness={0.58} metalness={0.16} /></instancedMesh>
        </>
      )}
      {pedestrians.length > 0 && (
        <>
          <instancedMesh ref={pedBodyRef} args={[orgGeos.pedTorso, undefined, pedestrians.length]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.85} metalness={0.04} /></instancedMesh>
          <instancedMesh ref={pedHeadRef} args={[orgGeos.pedHead, undefined, pedestrians.length]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.72} metalness={0.02} /></instancedMesh>
          <instancedMesh ref={pedHairRef} args={[orgGeos.pedHair, undefined, pedestrians.length]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.92} metalness={0.02} /></instancedMesh>
          <instancedMesh ref={pedLegLRef} args={[orgGeos.pedLimb, undefined, pedestrians.length]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.86} metalness={0.04} /></instancedMesh>
          <instancedMesh ref={pedLegRRef} args={[orgGeos.pedLimb, undefined, pedestrians.length]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.86} metalness={0.04} /></instancedMesh>
          <instancedMesh ref={pedArmLRef} args={[orgGeos.pedLimb, undefined, pedestrians.length]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.74} metalness={0.02} /></instancedMesh>
          <instancedMesh ref={pedArmRRef} args={[orgGeos.pedLimb, undefined, pedestrians.length]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.74} metalness={0.02} /></instancedMesh>
          {headPanCount > 0 && (
            <instancedMesh ref={pedLoadRef} args={[orgGeos.pedHeadPan, undefined, headPanCount]} frustumCulled={false}>
              <meshStandardMaterial color="#facc15" roughness={0.42} metalness={0.32} />
            </instancedMesh>
          )}
          {activityPropCount > 0 && (
            <instancedMesh ref={pedActivityPropRef} args={[activityPropGeo, undefined, activityPropCount]} frustumCulled={false} raycast={() => null}>
              <meshStandardMaterial color="#ffffff" roughness={0.55} metalness={0.14} />
            </instancedMesh>
          )}
          {pitchMatchStates.length > 0 && (
            <instancedMesh ref={footballsRef} args={[footballGeo, undefined, pitchMatchStates.length]} frustumCulled={false} raycast={() => null}>
              <meshStandardMaterial color="#f8fafc" roughness={0.42} metalness={0.06} />
            </instancedMesh>
          )}
          {umbrellaCount > 0 && (
            <>
              <instancedMesh ref={pedUmbrellaCanopyRef} args={[umbrellaCanopyGeo, undefined, umbrellaCount]} visible={false} frustumCulled={false} raycast={() => null}>
                <meshStandardMaterial color="#ffffff" roughness={0.32} metalness={0.08} side={THREE.DoubleSide} />
              </instancedMesh>
              <instancedMesh ref={pedUmbrellaPoleRef} args={[umbrellaPoleGeo, undefined, umbrellaCount]} visible={false} frustumCulled={false} raycast={() => null}>
                <meshStandardMaterial color="#1f2937" roughness={0.38} metalness={0.65} />
              </instancedMesh>
            </>
          )}
        </>
      )}
      {isNight && stallGlows.length > 0 && (<instancedMesh ref={glowRef} args={[undefined, undefined, stallGlows.length]} material={spillMat} raycast={() => null}><planeGeometry args={[1, 1]} /></instancedMesh>)}
    </group>
  );
});
function BuildingPlinth({ hw, hd, color = "#3f4652" }: { hw: number; hd: number; color?: string }) {return <Block p={[0, -0.58, 0]} s={[hw * 1.88, 1.24, hd * 1.88]} c={color} />;}
const CoreFacilityLandmarks = memo(function CoreFacilityLandmarks({ isNight }: { isNight: boolean }) {
  const S = NEW_CORE_FACILITY_SITES;
  const g = (x: number, z: number) => getObuasiTerrainHeight(x, z);
  return (
    <group name="empire-core-facilities">
      <group position={[S.mansion.x, g(S.mansion.x, S.mansion.z), S.mansion.z]} rotation={[0, S.mansion.rotY, 0]}>
        <BuildingPlinth hw={4.9} hd={4.4} color="#334155" />
        <group scale={1.65}><ExecutiveVillaCompound x={0} z={0} variant={0} hasPool={true} isNight={isNight} /><RooftopSolarPanels x={-1.1} y={2.4} z={-0.6} count={2} /></group>
      </group>
      <group position={[S.market.x, g(S.market.x, S.market.z), S.market.z]} rotation={[0, S.market.rotY, 0]}>
        <BuildingPlinth hw={5.4} hd={4.8} color="#57534e" />
        <group scale={1.55}><MakolaMarket x={0} z={0} isNight={isNight} /></group>
      </group>
      <group position={[S.bank.x, g(S.bank.x, S.bank.z), S.bank.z]} rotation={[0, S.bank.rotY, 0]}>
        <BuildingPlinth hw={4.6} hd={4.0} color="#334155" />
        <group scale={1.68}><BankOfGhana x={0} z={0} isNight={isNight} /></group>
      </group>
      <group position={[S.police.x, g(S.police.x, S.police.z), S.police.z]} rotation={[0, S.police.rotY, 0]}>
        <BuildingPlinth hw={4.6} hd={4.0} color="#1e293b" />
        <group scale={1.68}><PolicePrecinctHQ x={0} z={0} isNight={isNight} /><AnimatedJointRadar x={1.4} y={2.8} z={-0.8} /></group>
      </group>
      <group position={[S.clinic.x, g(S.clinic.x, S.clinic.z), S.clinic.z]} rotation={[0, S.clinic.rotY, 0]}>
        <BuildingPlinth hw={4.8} hd={4.2} color="#475569" />
        <group scale={1.68}><GeneralHospital x={0} z={0} isNight={isNight} /></group>
      </group>
      <group position={[S.farm.x, g(S.farm.x, S.farm.z), S.farm.z]} rotation={[0, S.farm.rotY, 0]}>
        <BuildingPlinth hw={5.2} hd={4.5} color="#14532d" />
        <group scale={1.62}>
          <IndustrialWarehouse x={1.5} z={-0.6} w={2.6} d={2.0} h={1.5} wall="#d6d3d1" roof="#15803d" isNight={isNight} />
          {[-1.8, -0.4].map((gx, gi) => (
            <group key={gi} position={[gx, 0.05, 0]}>
              <Block p={[0, 0.72, 0]} s={[1.15, 1.35, 3.4]} c="#ecfdf5" />
              <Block p={[0, 1.48, 0]} s={[0.92, 0.34, 3.3]} c="#4ade80" />
              <Block p={[0, 0.36, 0]} s={[0.88, 0.48, 2.9]} c="#16a34a" />
            </group>
          ))}
          <PolytankStructure x={-2.8} y={0.05} z={1.6} color="#0284c7" />
        </group>
      </group>
      <group position={[S.workshop.x, g(S.workshop.x, S.workshop.z), S.workshop.z]} rotation={[0, S.workshop.rotY, 0]}>
        <BuildingPlinth hw={4.8} hd={4.1} color="#27272a" />
        <group scale={1.64}><IndustrialWarehouse x={-0.6} z={0} w={3.6} d={2.5} h={1.9} wall="#475569" roof="#b45309" isNight={isNight} /><AnimatedJointCrane x={2.0} y={0.05} z={-0.5} scale={0.75} /></group>
      </group>
      <group position={[S.methlab.x, g(S.methlab.x, S.methlab.z), S.methlab.z]} rotation={[0, S.methlab.rotY, 0]}>
        <BuildingPlinth hw={4.6} hd={4.0} color="#1e293b" />
        <group scale={1.64}>
          <IndustrialWarehouse x={-0.4} z={0} w={3.4} d={2.4} h={1.8} wall="#334155" roof="#0284c7" isNight={isNight} />
          <PolytankStructure x={2.0} y={0.05} z={-0.7} color="#38bdf8" />
          <PolytankStructure x={2.0} y={0.05} z={0.7} color="#0ea5e9" />
        </group>
      </group>
      <group position={[S.betting.x, g(S.betting.x, S.betting.z), S.betting.z]} rotation={[0, S.betting.rotY, 0]}>
        <BuildingPlinth hw={4.5} hd={3.9} color="#18181b" />
        <group scale={1.65}><CulturalCenterPlaza x={0} z={0} isNight={isNight} /><DetailedStorefrontFacade x={0} y={0.05} z={1.85} color="#eab308" /></group>
      </group>
      <group position={[S.church.x, g(S.church.x, S.church.z), S.church.z]} rotation={[0, S.church.rotY, 0]}>
        <BuildingPlinth hw={4.4} hd={4.2} color="#57534e" />
        <group scale={1.66}><MethodistChurch x={0} z={0} isNight={isNight} /></group>
      </group>
      <group position={[S.shop.x, g(S.shop.x, S.shop.z), S.shop.z]} rotation={[0, S.shop.rotY, 0]}>
        <BuildingPlinth hw={4.5} hd={3.9} color="#475569" />
        <group scale={1.65}><ShopsBlock x={0} z={0} isNight={isNight} /></group>
      </group>
      <group position={[S.musicstudio.x, g(S.musicstudio.x, S.musicstudio.z), S.musicstudio.z]} rotation={[0, S.musicstudio.rotY, 0]}>
        <BuildingPlinth hw={4.6} hd={4.2} color="#312e81" />
        <group scale={1.65}><Suspense fallback={null}><NationalTheatreLandmark x={0} z={0} isNight={isNight} /></Suspense></group>
      </group>
      <group position={[S.commodities.x, g(S.commodities.x, S.commodities.z), S.commodities.z]} rotation={[0, S.commodities.rotY, 0]}>
        <BuildingPlinth hw={4.8} hd={4.1} color="#334155" />
        <group scale={1.64}><IndustrialWarehouse x={0} z={0} w={3.8} d={2.6} h={1.85} wall="#64748b" roof="#059669" isNight={isNight} /><SatelliteDish x={-1.4} y={2.0} z={0.4} /></group>
      </group>
      <group position={[S.cyberfraud.x, g(S.cyberfraud.x, S.cyberfraud.z), S.cyberfraud.z]} rotation={[0, S.cyberfraud.rotY, 0]}>
        <BuildingPlinth hw={4.4} hd={3.8} color="#1e293b" />
        <group scale={1.66}><CommunityHealthLibrary x={0} z={0} isNight={isNight} /><SatelliteDish x={1.0} y={2.2} z={-0.6} /></group>
      </group>
      <group position={[S.xstudio.x, g(S.xstudio.x, S.xstudio.z), S.xstudio.z]} rotation={[0, S.xstudio.rotY, 0]}>
        <BuildingPlinth hw={4.6} hd={3.9} color="#18181b" />
        <group scale={1.64}><IndustrialWarehouse x={0} z={0} w={3.4} d={2.4} h={1.8} wall="#4c1d95" roof="#db2777" isNight={isNight} /></group>
      </group>
      <group position={[S.robbery.x, g(S.robbery.x, S.robbery.z), S.robbery.z]} rotation={[0, S.robbery.rotY, 0]}>
        <BuildingPlinth hw={4.5} hd={3.9} color="#18181b" />
        <group scale={1.66}><FireStationHall x={0} z={0} isNight={isNight} /></group>
      </group>
      <group position={[S.streaming.x, g(S.streaming.x, S.streaming.z), S.streaming.z]} rotation={[0, S.streaming.rotY, 0]}>
        <BuildingPlinth hw={4.4} hd={3.8} color="#1e293b" />
        <group scale={1.66}><CommunityHealthLibrary x={0} z={0} isNight={isNight} /><AnimatedJointRadar x={-1.1} y={2.4} z={0.5} /></group>
      </group>
      <group position={[S.bigman.x, g(S.bigman.x, S.bigman.z), S.bigman.z]} rotation={[0, S.bigman.rotY, 0]}>
        <BuildingPlinth hw={4.9} hd={4.4} color="#334155" />
        <group scale={1.65}><ExecutiveVillaCompound x={0} z={0} variant={2} hasPool={true} isNight={isNight} /></group>
      </group>
      <group position={[S.luxury.x, g(S.luxury.x, S.luxury.z), S.luxury.z]} rotation={[0, S.luxury.rotY, 0]}>
        <BuildingPlinth hw={4.5} hd={4.1} color="#1e293b" />
        <group scale={1.65}><ExecutiveHelipadTower x={0} z={0} h={8.8} w={2.8} d={2.4} isNight={isNight} /></group>
      </group>
      {EXTRA_FACILITY_SITES.map((ef: ExtraFacilitySite) => {
        const yGround = g(ef.x, ef.z);
        return (
          <group key={ef.siteKey} position={[ef.x, yGround, ef.z]} rotation={[0, ef.rotY, 0]} >
            {ef.visualKind === "mining" && (
              <>
                {/* Terraced red-ochre laterite gold mine & galamsey excavation pad */}
                <BuildingPlinth hw={5.4} hd={4.6} color="#7c3d22" />
                <group scale={1.38}>
                  {/* Stepped laterite quarry benches & muddy gold-washing sluice pit */}
                  <Block p={[0, 0.24, -1.05]} s={[7.1, 0.48, 2.8]} c="#9a4a24" />
                  <Block p={[-1.55, 0.56, -1.65]} s={[3.8, 0.58, 1.55]} c="#b45324" />
                  <Block p={[0.35, 0.08, 1.45]} s={[3.2, 0.14, 1.8]} c="#a16207" />
                  {/* Corrugated zinc smelter & ore shed */}
                  <IndustrialWarehouse x={-2.1} z={-1.55} w={2.2} d={1.6} h={1.35} wall="#7c563c" roof="#9a3412" isNight={isNight} />
                  <Block p={[-1.4, 2.05, -1.85]} s={[0.26, 1.15, 0.26]} c="#44403c" />
                  {/* Changfan sluice wash-plant trough with green gold-catching carpet */}
                  <group position={[-1.45, 0.35, 1.05]} rotation={[0.22, 0.28, 0]}>
                    <Block p={[0, 0.25, 0]} s={[0.68, 0.12, 1.95]} c="#78350f" />
                    <Block p={[0, 0.32, 0]} s={[0.52, 0.06, 1.82]} c="#15803d" />
                    <Block p={[0, 0.52, -0.78]} s={[0.74, 0.40, 0.52]} c="#475569" />
                  </group>
                  {/* Heaped red-brown laterite spoil & gold-veined ore mounds */}
                  <Block p={[2.15, 0.52, -1.65]} s={[1.85, 0.96, 1.65]} c="#8b4513" />
                  <Block p={[2.15, 1.02, -1.65]} s={[1.15, 0.46, 1.05]} c="#a16207" />
                  <Block p={[1.95, 1.24, -1.55]} s={[0.42, 0.26, 0.42]} c="#facc15" />
                  <Block p={[2.65, 0.36, 1.15]} s={[1.15, 0.62, 0.95]} c="#78350f" />
                  <Block p={[2.65, 0.72, 1.15]} s={[0.45, 0.24, 0.42]} c="#facc15" />
                  {/* Blue Polytank water barrel for sluice washing */}
                  <PolytankStructure x={-3.1} y={0.05} z={0.85} color="#1d4ed8" />
                  {/* Real tracked excavator digging the gold face + mining haul dump truck */}
                  <group position={[0.55, 0.48, -0.45]}>
                    <PolyforkModel id={POLYFORK_MODELS.excavator} fitLength={3.1} rotationY={0.72} />
                  </group>
                  <group position={[2.25, 0.06, 1.55]}>
                    <PolyforkModel id={POLYFORK_MODELS.dumpTruck} fitLength={2.6} rotationY={-0.65} />
                  </group>
                </group>
              </>
            )}
            {ef.visualKind === "methlab" && (
              <>
                <BuildingPlinth hw={4.5} hd={3.9} color="#1e293b" />
                <group scale={1.56}>
                  <IndustrialWarehouse x={-0.35} z={0} w={3.3} d={2.3} h={1.75} wall="#334155" roof="#0284c7" isNight={isNight} />
                  <PolytankStructure x={1.9} y={0.05} z={-0.65} color="#38bdf8" />
                  <PolytankStructure x={1.9} y={0.05} z={0.65} color="#0ea5e9" />
                </group>
              </>
            )}
            {ef.visualKind === "church" && (<> <BuildingPlinth hw={4.3} hd={4.0} color="#57534e" /> <group scale={1.58}> <MethodistChurch x={0} z={0} isNight={isNight} /> </group> </>)}
            {ef.visualKind === "musicstudio" && (<> <BuildingPlinth hw={4.5} hd={4.0} color="#312e81" /> <group scale={1.56}><Suspense fallback={null}><NationalTheatreLandmark x={0} z={0} isNight={isNight} /></Suspense></group> </>)}
            {ef.visualKind === "xstudio" && (
              <>
                <BuildingPlinth hw={4.5} hd={3.9} color="#18181b" />
                <group scale={1.58}><IndustrialWarehouse x={0} z={0} w={3.4} d={2.4} h={1.8} wall="#4c1d95" roof="#db2777" isNight={isNight} /><DetailedStorefrontFacade x={0} y={0.05} z={1.32} color="#f43f5e" /></group>
              </>
            )}
            {ef.visualKind === "cyberfraud" && (
              <>
                <BuildingPlinth hw={4.3} hd={3.8} color="#1e293b" />
                <group scale={1.58}><CommunityHealthLibrary x={0} z={0} isNight={isNight} /><SatelliteDish x={0.95} y={2.15} z={-0.55} /></group>
              </>
            )}
            {ef.visualKind === "streaming" && (
              <>
                <BuildingPlinth hw={4.3} hd={3.8} color="#1e293b" />
                <group scale={1.58}><CommunityHealthLibrary x={0} z={0} isNight={isNight} /><AnimatedJointRadar x={-1.05} y={2.35} z={0.48} /></group>
              </>
            )}
            {ef.visualKind === "farm" && (
              <>
                <BuildingPlinth hw={5.0} hd={4.3} color="#14532d" />
                <group scale={1.56}>
                  <IndustrialWarehouse x={1.5} z={-0.6} w={2.6} d={2.0} h={1.5} wall="#d6d3d1" roof="#15803d" isNight={isNight} />
                  {[-1.8, -0.4].map((gx, gi) => (
                    <group key={gi} position={[gx, 0.05, 0]}>
                      <Block p={[0, 0.72, 0]} s={[1.15, 1.35, 3.4]} c="#ecfdf5" />
                      <Block p={[0, 1.48, 0]} s={[0.92, 0.34, 3.3]} c="#4ade80" />
                      <Block p={[0, 0.36, 0]} s={[0.88, 0.48, 2.9]} c="#16a34a" />
                    </group>
                  ))}
                  <PolytankStructure x={-2.8} y={0.05} z={1.6} color="#0284c7" />
                </group>
              </>
            )}
          </group>
        );
      })}
      {CONFIDANTE_MAP_SITES.map((cs: ConfidanteMapSite) => {
        const yGround = g(cs.x, cs.z);
        const glowEmissive = isNight ? cs.accentHex : "#9d174d";
        const glowIntensity = isNight ? 1.55 : 0.45;
        return (
          <group key={cs.siteKey} position={[cs.x, yGround, cs.z]} rotation={[0, cs.rotY, 0]} name={`confidante-venue-${cs.girlfriendId}`} >
            {cs.visualKind === "lounge" && (
              <>
                <BuildingPlinth hw={4.4} hd={3.9} color="#2d1924" />
                <group scale={1.56}>
                  <CulturalCenterPlaza x={0} z={0} isNight={isNight} />
                  <DetailedStorefrontFacade x={0} y={0.05} z={1.72} color={cs.accentHex} />
                  <Block p={[0, 2.55, 0]} s={[1.85, 0.16, 1.45]} c="#f59e0b" />
                  <Block p={[-0.78, 2.15, -0.58]} s={[0.14, 0.72, 0.14]} c="#fde68a" />
                  <Block p={[0.78, 2.15, -0.58]} s={[0.14, 0.72, 0.14]} c="#fde68a" />
                  <Block p={[-0.78, 2.15, 0.58]} s={[0.14, 0.72, 0.14]} c="#fde68a" />
                  <Block p={[0.78, 2.15, 0.58]} s={[0.14, 0.72, 0.14]} c="#fde68a" />
                  <mesh position={[0, 2.86, 0.62]}>
                    <boxGeometry args={[1.3, 0.34, 0.14]} />
                    <meshStandardMaterial color={cs.accentHex} emissive={glowEmissive} emissiveIntensity={glowIntensity} roughness={0.25} metalness={0.35} />
                  </mesh>
                </group>
              </>
            )}
            {cs.visualKind === "cafe" && (
              <>
                <BuildingPlinth hw={4.3} hd={3.8} color="#1e1b2e" />
                <group scale={1.54}>
                  <ShopsBlock x={0} z={0} isNight={isNight} />
                  <DetailedStorefrontFacade x={0} y={0.05} z={1.68} color={cs.accentHex} />
                  <Block p={[0, 1.42, 1.92]} s={[2.3, 0.14, 0.75]} c="#ec4899" />
                  <Block p={[1.1, 2.65, -0.5]} s={[0.14, 1.25, 0.14]} c="#38bdf8" />
                  <mesh position={[0, 2.38, 1.15]}>
                    <boxGeometry args={[1.45, 0.32, 0.16]} />
                    <meshStandardMaterial color={cs.accentHex} emissive={glowEmissive} emissiveIntensity={glowIntensity} roughness={0.25} metalness={0.35} />
                  </mesh>
                </group>
              </>
            )}
            {cs.visualKind === "boutique" && (
              <>
                <BuildingPlinth hw={4.5} hd={3.9} color="#2e1026" />
                <group scale={1.58}>
                  <ShopsBlock x={0} z={-0.1} isNight={isNight} />
                  <DetailedStorefrontFacade x={0} y={0.05} z={1.68} color="#ec4899" />
                  <Block p={[0, 2.28, 0.1]} s={[2.65, 0.22, 1.85]} c="#831843" />
                  <Block p={[0, 2.45, 0.1]} s={[2.78, 0.12, 1.98]} c="#facc15" />
                  <mesh position={[0, 2.74, 0.92]}>
                    <boxGeometry args={[1.6, 0.36, 0.16]} />
                    <meshStandardMaterial color="#f472b6" emissive={glowEmissive} emissiveIntensity={glowIntensity} roughness={0.2} metalness={0.4} />
                  </mesh>
                </group>
              </>
            )}
            {cs.visualKind === "villa" && (
              <>
                <BuildingPlinth hw={4.8} hd={4.2} color="#231429" />
                <group scale={1.56}>
                  <ExecutiveVillaCompound x={0} z={0} variant={1} hasPool={true} isNight={isNight} />
                  <Block p={[0, 1.18, 2.1]} s={[1.7, 0.16, 0.62]} c="#f59e0b" />
                  <mesh position={[0, 2.68, 0.4]}>
                    <boxGeometry args={[1.4, 0.34, 0.16]} />
                    <meshStandardMaterial color={cs.accentHex} emissive={glowEmissive} emissiveIntensity={glowIntensity} roughness={0.22} metalness={0.4} />
                  </mesh>
                </group>
              </>
            )}
          </group>
        );
      })}
      {BIG_MAN_MAP_SITES.map((bm: BigManMapSite) => {
        const yGround = g(bm.x, bm.z);
        const glowEmissive = isNight ? bm.accentHex : "#065f46";
        const glowIntensity = isNight ? 1.45 : 0.45;
        return (
          <group key={bm.siteKey} position={[bm.x, yGround, bm.z]} rotation={[0, bm.rotY, 0]} name={`bigman-estate-${bm.perkId}`} >
            {bm.visualKind === "forex" && (
              <>
                <BuildingPlinth hw={4.6} hd={4.0} color="#0f241d" />
                <group scale={1.58}>
                  <BankOfGhana x={0} z={0} isNight={isNight} />
                  <Block p={[0, 2.75, 0]} s={[2.1, 0.18, 1.5]} c="#065f46" />
                  <Block p={[0, 2.92, 0]} s={[2.25, 0.1, 1.65]} c="#f59e0b" />
                  <mesh position={[0, 3.22, 0.72]}>
                    <boxGeometry args={[1.45, 0.36, 0.16]} />
                    <meshStandardMaterial color="#10b981" emissive={glowEmissive} emissiveIntensity={glowIntensity} roughness={0.22} metalness={0.45} />
                  </mesh>
                </group>
              </>
            )}
            {bm.visualKind === "vault" && (
              <>
                <BuildingPlinth hw={4.6} hd={4.0} color="#1c1917" />
                <group scale={1.58}>
                  <FireStationHall x={0} z={0} isNight={isNight} />
                  <DetailedStorefrontFacade x={0} y={0.05} z={1.72} color="#f59e0b" />
                  <Block p={[0, 1.52, 1.98]} s={[2.4, 0.16, 0.78]} c="#064e3b" />
                  <Block p={[0, 2.52, 0]} s={[1.8, 0.18, 1.2]} c="#f59e0b" />
                  <mesh position={[0, 2.84, 0.56]}>
                    <boxGeometry args={[1.4, 0.34, 0.16]} />
                    <meshStandardMaterial color="#f59e0b" emissive={glowEmissive} emissiveIntensity={glowIntensity} roughness={0.2} metalness={0.5} />
                  </mesh>
                </group>
              </>
            )}
            {bm.visualKind === "compound" && (
              <>
                <BuildingPlinth hw={4.9} hd={4.3} color="#14241e" />
                <group scale={1.58}>
                  <ExecutiveVillaCompound x={0} z={0} variant={2} hasPool={false} isNight={isNight} />
                  <Block p={[-0.95, 0.72, 2.15]} s={[0.26, 1.44, 0.26]} c="#27272a" />
                  <Block p={[0.95, 0.72, 2.15]} s={[0.26, 1.44, 0.26]} c="#27272a" />
                  <Block p={[0, 1.48, 2.15]} s={[2.2, 0.22, 0.34]} c="#f59e0b" />
                  <mesh position={[0, 2.74, 0.45]}>
                    <boxGeometry args={[1.45, 0.36, 0.16]} />
                    <meshStandardMaterial color="#34d399" emissive={glowEmissive} emissiveIntensity={glowIntensity} roughness={0.22} metalness={0.45} />
                  </mesh>
                </group>
              </>
            )}
            {bm.visualKind === "union" && (
              <>
                <BuildingPlinth hw={4.7} hd={4.1} color="#0d231b" />
                <group scale={1.58}>
                  <TransitTerminalHub x={0} z={0} isNight={isNight} />
                  <DetailedStorefrontFacade x={0} y={0.05} z={1.72} color="#eab308" />
                  <Block p={[0, 2.48, 0]} s={[2.3, 0.18, 1.4]} c="#047857" />
                  <Block p={[0, 2.64, 0]} s={[2.42, 0.1, 1.52]} c="#facc15" />
                  <mesh position={[0, 2.94, 0.64]}>
                    <boxGeometry args={[1.5, 0.36, 0.16]} />
                    <meshStandardMaterial color="#eab308" emissive={glowEmissive} emissiveIntensity={glowIntensity} roughness={0.22} metalness={0.45} />
                  </mesh>
                </group>
              </>
            )}
          </group>
        );
      })}
      {APARTMENT_MAP_SITES.map((apt: ApartmentMapSite) => {
        const yGround = g(apt.x, apt.z);
        const accent = apt.accentHex || "#38bdf8";
        const glowIntensity = isNight ? 1.55 : 0.42;
        const winColor = isNight ? "#fef08a" : "#1e293b";
        const winEmissive = isNight ? "#fbbf24" : "#0f172a";
        const winIntensity = isNight ? 1.1 : 0.1;
        const winBand = (y: number, w: number, d: number, key: string) => (
          <mesh key={key} position={[0, y, 0]}>
            <boxGeometry args={[w, 0.34, d]} />
            <meshStandardMaterial color={winColor} emissive={winEmissive} emissiveIntensity={winIntensity} roughness={0.28} metalness={0.55} />
          </mesh>
        );
        return (
          <group key={apt.siteKey} position={[apt.x, yGround, apt.z]} rotation={[0, apt.rotY, 0]} name={`apartment-${apt.apartmentId}`}>
            <BuildingPlinth hw={4.6} hd={4.2} color="#18181b" />
            {apt.visualKind === "walkup" && (
              <group>
                <Block p={[0, 1.55, 0]} s={[5.2, 3.1, 3.6]} c="#334155" />
                <Block p={[0, 3.16, 0]} s={[5.48, 0.18, 3.86]} c="#1e293b" />
                <Block p={[0, 0.18, 1.85]} s={[1.8, 0.36, 0.45]} c="#475569" />
                <Block p={[0, 1.65, 1.86]} s={[4.6, 0.12, 0.42]} c="#64748b" />
                {winBand(1.15, 5.26, 3.66, "w1")}
                {winBand(2.25, 5.26, 3.66, "w2")}
                <Block p={[1.65, 3.55, -0.7]} s={[0.9, 0.65, 0.9]} c="#475569" />
                <mesh position={[0, 3.52, 1.65]}>
                  <boxGeometry args={[2.1, 0.42, 0.18]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={glowIntensity} roughness={0.25} metalness={0.45} />
                </mesh>
              </group>
            )}
            {apt.visualKind === "courtyard" && (
              <group>
                <Block p={[-1.95, 2.0, 0]} s={[2.1, 4.0, 4.8]} c="#1f2937" />
                <Block p={[1.95, 2.0, 0]} s={[2.1, 4.0, 4.8]} c="#1f2937" />
                <Block p={[0, 1.85, -1.55]} s={[2.4, 3.7, 1.7]} c="#273449" />
                <Block p={[0, 0.08, 0.6]} s={[1.9, 0.16, 2.6]} c="#0f766e" />
                <Block p={[-1.95, 4.08, 0]} s={[2.32, 0.16, 5.02]} c={accent} />
                <Block p={[1.95, 4.08, 0]} s={[2.32, 0.16, 5.02]} c={accent} />
                {winBand(1.3, 6.08, 4.0, "c1")}
                {winBand(2.4, 6.08, 4.0, "c2")}
                {winBand(3.4, 6.08, 4.0, "c3")}
                <mesh position={[0, 4.0, -1.55]}>
                  <boxGeometry args={[2.3, 0.44, 0.2]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={glowIntensity} roughness={0.24} metalness={0.5} />
                </mesh>
              </group>
            )}
            {apt.visualKind === "terrace" && (
              <group>
                <Block p={[0, 1.5, 0]} s={[6.2, 3.0, 4.4]} c="#1e293b" />
                <Block p={[0, 3.65, -0.35]} s={[4.9, 1.4, 3.6]} c="#334155" />
                <Block p={[0, 4.8, -0.6]} s={[3.5, 1.0, 2.8]} c="#475569" />
                <Block p={[0, 3.04, 1.75]} s={[6.1, 0.16, 1.1]} c={accent} />
                <Block p={[0, 4.4, 1.05]} s={[4.8, 0.14, 0.9]} c={accent} />
                {winBand(1.1, 6.26, 4.46, "t1")}
                {winBand(2.2, 6.26, 4.46, "t2")}
                {winBand(3.6, 4.96, 3.66, "t3")}
                <mesh position={[0, 5.6, 0.72]}>
                  <boxGeometry args={[2.2, 0.46, 0.2]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={glowIntensity} roughness={0.22} metalness={0.5} />
                </mesh>
              </group>
            )}
            {apt.visualKind === "lofts" && (
              <group>
                <Block p={[0, 2.9, 0]} s={[5.6, 5.8, 4.2]} c="#1e1b4b" />
                <Block p={[-2.9, 2.2, 0]} s={[0.45, 4.4, 4.4]} c="#312e81" />
                <Block p={[2.9, 2.2, 0]} s={[0.45, 4.4, 4.4]} c="#312e81" />
                <Block p={[0, 5.88, 0]} s={[6.0, 0.22, 4.5]} c={accent} />
                {[1.2, 2.4, 3.6, 4.8].map((wy, idx) => winBand(wy, 5.66, 4.26, `l${idx}`))}
                <Block p={[0, 0.9, 2.18]} s={[2.3, 1.8, 0.35]} c="#334155" />
                <Block p={[0, 6.32, 0]} s={[3.2, 0.65, 2.4]} c="#312e81" />
                <mesh position={[0, 6.72, 1.24]}>
                  <boxGeometry args={[2.5, 0.5, 0.22]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={glowIntensity} roughness={0.2} metalness={0.55} />
                </mesh>
              </group>
            )}
            {apt.visualKind === "tower" && (
              <group>
                <Block p={[0, 0.9, 0]} s={[6.4, 1.8, 5.0]} c="#27272a" />
                <Block p={[0, 4.5, 0]} s={[4.8, 6.8, 4.2]} c="#1f1635" />
                <Block p={[0, 8.15, 0]} s={[3.4, 0.9, 3.0]} c="#3b2667" />
                <Block p={[0, 1.85, 0]} s={[6.55, 0.16, 5.15]} c={accent} />
                <Block p={[0, 7.92, 0]} s={[5.02, 0.18, 4.42]} c={accent} />
                {[2.6, 3.7, 4.8, 5.9, 7.0].map((wy, idx) => winBand(wy, 4.86, 4.26, `tw${idx}`))}
                <mesh position={[0, 8.95, 0]}>
                  <boxGeometry args={[2.8, 0.58, 0.26]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={glowIntensity} roughness={0.18} metalness={0.6} />
                </mesh>
              </group>
            )}
            {apt.visualKind === "penthouse" && (
              <group>
                <Block p={[0, 1.0, 0]} s={[6.8, 2.0, 5.4]} c="#18181b" />
                <Block p={[0, 5.0, 0]} s={[5.1, 7.6, 4.4]} c="#1c1917" />
                <Block p={[0, 9.3, 0]} s={[3.9, 1.4, 3.3]} c="#292524" />
                <Block p={[0, 10.12, 0]} s={[4.2, 0.24, 3.6]} c={accent} />
                <Block p={[0, 8.85, 0]} s={[5.35, 0.2, 4.65]} c={accent} />
                <Block p={[0, 2.05, 0]} s={[6.98, 0.18, 5.58]} c={accent} />
                <Block p={[0, 10.55, -0.2]} s={[2.1, 0.65, 1.6]} c="#44403c" />
                {[2.7, 3.85, 5.0, 6.15, 7.3, 8.3].map((wy, idx) => winBand(wy, 5.18, 4.48, `ph${idx}`))}
                <mesh position={[0, 11.2, 0]}>
                  <cylinderGeometry args={[0.14, 0.24, 1.4, 8]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={glowIntensity} roughness={0.2} metalness={0.75} />
                </mesh>
                <mesh position={[0, 10.55, 1.68]}>
                  <boxGeometry args={[3.0, 0.62, 0.24]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={glowIntensity} roughness={0.18} metalness={0.62} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
});
function renderBuildingVisual(
  b: EmpireBuildingSpec,
  isNight: boolean,
  terrainMats: Record<string, THREE.Material>
) {
  switch (b.kind) {
    case "post_office":
      return <CentralPostOffice x={0} z={0} isNight={isNight} />;
    case "fuel":
      return <FuelStation x={0} z={0} isNight={isNight} />;
    case "transit":
      return <TransitTerminalHub x={0} z={0} isNight={isNight} />;
    case "library":
      return <CommunityHealthLibrary x={0} z={0} isNight={isNight} />;
    case "shops":
      return <ShopsBlock x={0} z={0} isNight={isNight} />;
    case "hospital":
      return <GeneralHospital x={0} z={0} isNight={isNight} />;
    case "hotel":
      return <BoutiqueHotelTower x={0} z={0} isNight={isNight} />;
    case "bank":
      return <BankOfGhana x={0} z={0} isNight={isNight} />;
    case "cultural":
      return <CulturalCenterPlaza x={0} z={0} isNight={isNight} />;
    case "makola":
      return <MakolaMarket x={0} z={0} isNight={isNight} />;
    case "exec_tower":
      return <ExecutiveHelipadTower x={0} z={0} h={9.2} w={2.9} d={2.5} isNight={isNight} />;
    case "stadium":
      return (<group scale={1.45}> <CommunityFootballPitch x={0} z={0} /> <StadiumGrandstands x={0} z={0} isNight={isNight} /> </group>);
    case "chop_bar":
    case "fort":
    case "university":
    case "theatre":
    case "black_star":
    case "mosque":
    case "cathedral":
    case "mega_airport":
    case "mega_harbour":
    case "mega_makola":
    case "mega_lorry":
    case "mega_train":
    case "mega_racing":
    case "mega_golf":
    case "mega_concert":
    case "mega_sectech":
    case "mega_achimota":
      return (
        <Suspense fallback={null}>
          <ObuasiLandmarkExtra kind={b.kind} id={b.id} isNight={isNight} terrainMats={terrainMats} />
        </Suspense>
      );
    default:
      return null;
  }
}
const EmpireLandmarksLayer = memo(function EmpireLandmarksLayer({isNight, terrainMats,}: {isNight: boolean; terrainMats: Record<string, THREE.Material>;}) {
  const { fixedBuildings, prisonBuilding, chainSites } = useMemo(() => {
    const fixed: EmpireBuildingSpec[] = [];
    let prison: EmpireBuildingSpec | null = null;
    const chains: ChainSiteDef[] = [];
    for (const b of EMPIRE_BUILDINGS_LIST) {
      if (b.source === "chain") {
        const kind: ChainSiteDef["kind"] = b.kind === "chain_factory" ? "factory" : b.kind === "chain_container" ? "container" : b.kind === "chain_farm" ? "farm" : "shop";
        chains.push({id: b.id, name: b.name, kind, x: b.x, z: b.z, hw: b.hw * 1.42, hd: b.hd * 1.42, rotY: b.rotY,});
      } else if (b.kind === "mega_prison") {prison = b;} else if (b.kind !== "mega_mine") {fixed.push(b);}
    }
    return { fixedBuildings: fixed, prisonBuilding: prison, chainSites: chains };
  }, []);
  return (
    <group name="empire-old-assets-landmarks">
      {fixedBuildings.map((b) => {
        const elev = getObuasiTerrainHeight(b.x, b.z);
        const isMega = b.source === "mega";
        const landmarkScale = isMega ? 1.0 : b.kind === "makola" || b.kind === "university" || b.kind === "stadium" ? 1.38 : 1.58;
        return (
          <group key={b.key} position={[b.x, elev, b.z]} rotation={[0, b.rotY, 0]}>
            {!isMega && <BuildingPlinth hw={b.hw * 1.48} hd={b.hd * 1.48} />}
            <group scale={landmarkScale}>{renderBuildingVisual(b, isNight, terrainMats)}</group>
          </group>
        );
      })}
      <Suspense fallback={null}>
        {prisonBuilding && (<NsawamPrisonComplex x={prisonBuilding.x} z={prisonBuilding.z} isNight={isNight} />)}
        <ChainEconomyComplexes layout={{ chainSites }} isNight={isNight} />
      </Suspense>
    </group>
  );
});
const RivalStrongholdsLayer = memo(function RivalStrongholdsLayer({ isNight }: { isNight: boolean }) {
  const sites = useMemo(() => Object.values(RIVAL_STRONGHOLD_SITES), []);
  return (
    <group name="empire-rival-strongholds">
      {sites.map((r) => {
        if (r.style === "ghetto") {
          return (
            <Suspense key={r.zoneId} fallback={null}>
              <ObuasiGhettoQuarterExtra ghetto={{id: `rival_${r.zoneId}`, x: r.x, z: r.z, rotY: r.rotY, banner: r.name.toUpperCase(), subtitle: "SYNDICATE TURF", accent: "#ef4444",}} isNight={isNight} />
            </Suspense>
          );
        }
        const elev = getObuasiTerrainHeight(r.x, r.z);
        return (
          <group key={r.zoneId} position={[r.x, elev, r.z]} rotation={[0, r.rotY, 0]}>
            <BuildingPlinth hw={4.4} hd={3.8} color="#27272a" />
            <group scale={1.58}>
              {r.style === "villa" && (<ExecutiveVillaCompound x={0} z={0} variant={1} hasPool={false} isNight={isNight} />)}
              {r.style === "warehouse" && (<IndustrialWarehouse x={0} z={0} w={4.4} d={3.2} h={2.1} wall="#475569" roof="#991b1b" isNight={isNight} />)}
              {r.style === "fire" && <FireStationHall x={0} z={0} isNight={isNight} />}
            </group>
          </group>
        );
      })}
    </group>
  );
});
const _railSampleScratch = { x: 0, z: 0, fx: 0, fz: 1 };
const AnimatedRailwayTrain = memo(function AnimatedRailwayTrain({ isNight }: { isNight: boolean }) {
  const railTable = useMemo(() => getSharedRailArcTable(), []);
  const trainOneRefs = useRef<Array<THREE.Group | null>>([]);
  const trainTwoRefs = useRef<Array<THREE.Group | null>>([]);
  const trainThreeRefs = useRef<Array<THREE.Group | null>>([]);
  const beaconRefs = useRef<Array<THREE.Mesh | null>>([]);
  const trainGeos = useMemo(() => getTrainCarGeos(), []);
  const freightConsist = useMemo(
    () => [trainGeos.locoFreight, trainGeos.timber, trainGeos.containerRed, trainGeos.containerBlue, trainGeos.hopper, trainGeos.tanker, trainGeos.containerGreen, trainGeos.containerBlue],
    [trainGeos]
  );
  const commuterConsist = useMemo(
    () => [trainGeos.locoCommuter, trainGeos.coach, trainGeos.coach, trainGeos.coach, trainGeos.coach, trainGeos.coach],
    [trainGeos]
  );
  const oreConsist = useMemo(
    () => [trainGeos.locoFreight, trainGeos.hopper, trainGeos.hopper, trainGeos.tanker, trainGeos.timber, trainGeos.containerRed],
    [trainGeos]
  );
  const trainBeamMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: softBeamTexture(),
        color: "#fff7d6",
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );
  useEffect(() => () => trainBeamMat.dispose(), [trainBeamMat]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const placeConsist = (
      refs: Array<THREE.Group | null>,
      carCount: number,
      centerDist: number,
      carSpacingWorld: number
    ) => {
      const halfSpan = ((carCount - 1) * 0.5) * carSpacingWorld;
      for (let i = 0; i < carCount; i++) {
        const grp = refs[i];
        if (!grp) continue;
        const carDist = centerDist + halfSpan - i * carSpacingWorld;
        sampleRailAtDist(carDist, railTable, _railSampleScratch);
        const cx = _railSampleScratch.x;
        const cz = _railSampleScratch.z;
        const fx = _railSampleScratch.fx;
        const fz = _railSampleScratch.fz;
        const yF = getRailSurfaceHeight(cx + fx * 1.8, cz + fz * 1.8);
        const yR = getRailSurfaceHeight(cx - fx * 1.8, cz - fz * 1.8);
        const railGroundY = (yF + yR) * 0.5 + 0.34;
        const pitch = -Math.atan2(yF - yR, 3.6);
        const yaw = Math.atan2(fx, fz);
        grp.position.set(cx, railGroundY, cz);
        grp.rotation.order = "YXZ";
        grp.rotation.set(pitch, yaw, 0);
      }
    };
    const [s0, s1, s2] = RAIL_TRAIN_SCHEDULES;
    const st0 = evalRailLoopState(t, s0.phaseOffset, railTable, s0.stopsPerLoop);
    const st1 = evalRailLoopState(t, s1.phaseOffset, railTable, s1.stopsPerLoop);
    const st2 = evalRailLoopState(t, s2.phaseOffset, railTable, s2.stopsPerLoop);
    placeConsist(trainOneRefs.current, freightConsist.length, st0.dist, s0.carSpacing);
    placeConsist(trainTwoRefs.current, commuterConsist.length, st1.dist, s1.carSpacing);
    placeConsist(trainThreeRefs.current, oreConsist.length, st2.dist, s2.carSpacing);
    const pulse = 0.5 + 0.5 * Math.sin(t * 10.5);
    for (let b = 0; b < 3; b++) {
      const bm = beaconRefs.current[b];
      if (bm) {
        const m = bm.material as THREE.MeshStandardMaterial;
        m.emissiveIntensity = 0.5 + pulse * (isNight ? 3.2 : 1.6);
      }
    }
  });
  const freightMetalPbr = useMemo(() => getSurfaceTextureSet("corrugated_metal"), []);
  const commuterPaintPbr = useMemo(() => getSurfaceTextureSet("car_paint"), []);
  const renderTrain = (
    consist: THREE.BufferGeometry[],
    refs: React.MutableRefObject<Array<THREE.Group | null>>,
    keyPrefix: string,
    beaconIdx: number,
    isCommuter: boolean
  ) =>
    consist.map((carGeo, idx) => (
      <group key={`${keyPrefix}-${idx}`} ref={(el) => {refs.current[idx] = el;}}>
        <mesh geometry={carGeo} castShadow receiveShadow>
          <meshStandardMaterial
            vertexColors
            bumpMap={isCommuter ? commuterPaintPbr.bumpMap : freightMetalPbr.bumpMap}
            bumpScale={isCommuter ? 0.014 : 0.024}
            roughnessMap={isCommuter ? commuterPaintPbr.roughnessMap : freightMetalPbr.roughnessMap}
            roughness={isCommuter ? 0.36 : 0.46}
            metalness={0.34}
          />
        </mesh>
        {idx === 0 && (
          <>
            <Block p={[0, 0.76, 2.04]} s={[1.02, 0.24, 0.08]} c="#fef08a" e={isNight ? "#fef08a" : "#fde047"} ei={isNight ? 3.2 : 0.85} />
            <mesh ref={(el) => {beaconRefs.current[beaconIdx] = el;}} position={[0, 1.82, 0.75]}>
              <cylinderGeometry args={[0.10, 0.12, 0.14, 10]} />
              <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={1.6} roughness={0.2} />
            </mesh>
            {isNight && (
              <mesh position={[0, 0.25, 6.2]} rotation={[-Math.PI / 2, 0, 0]} material={trainBeamMat} raycast={() => null}>
                <planeGeometry args={[3.4, 8.6]} />
              </mesh>
            )}
          </>
        )}
        {isCommuter && idx > 0 && isNight && (
          <Block p={[0, 1.14, 0]} s={[1.60, 0.30, 3.10]} c="#fef3c7" e="#fde68a" ei={1.35} />
        )}
        {idx === consist.length - 1 && (
          <Block p={[0, 0.72, -2.02]} s={[0.88, 0.18, 0.08]} c="#ef4444" e="#ef4444" ei={isNight ? 2.4 : 0.8} />
        )}
      </group>
    ));
  return (
    <group name="empire-railway-train">
      {renderTrain(freightConsist, trainOneRefs, "t1", 0, false)}
      {renderTrain(commuterConsist, trainTwoRefs, "t2", 1, true)}
      {renderTrain(oreConsist, trainThreeRefs, "t3", 2, false)}
    </group>
  );
});
const RailwayCrossingSignals = memo(function RailwayCrossingSignals({ isNight }: { isNight: boolean }) {
  const signalPosts = useMemo(() => {
    const crossings = getRailwayCrossings();
    const posts: Array<{
      key: string;
      crossX: number;
      crossZ: number;
      postX: number;
      postY: number;
      postZ: number;
      signalYaw: number;
      armLen: number;
      hasGate: boolean;
    }> = [];
    for (let idx = 0; idx < crossings.length; idx++) {
      const cross = crossings[idx];
      const sinAng = Math.max(0.62, Math.abs(Math.sin(cross.roadYaw - cross.yaw)));
      const trackClear = Math.min(5.2, 2.1 / sinAng + 1.55);
      const curbOff = cross.roadWidth * 0.5 + 0.85;
      const armLen = Math.min(5.0, Math.max(2.6, cross.roadWidth * 0.62 + 0.75));
      for (const side of [1, -1] as const) {
        const dirYaw = side === 1 ? cross.roadYaw : cross.roadYaw + Math.PI;
        const dirFwdX = Math.sin(dirYaw);
        const dirFwdZ = Math.cos(dirYaw);
        // Right-hand curb of oncoming traffic moving along dirFwd: (+Z) x (+Y) = (-1, 0, 0) rotated by dirYaw
        const dirRightX = -Math.cos(dirYaw);
        const dirRightZ = Math.sin(dirYaw);
        const postX = cross.x - dirFwdX * trackClear + dirRightX * curbOff;
        const postZ = cross.z - dirFwdZ * trackClear + dirRightZ * curbOff;
        if (getRailDist(postX, postZ) < 0.8 || getStreamBridgeDist(postX, postZ, true) < 2.0) continue;
        const postY = getRoadSurfaceHeight(postX, postZ);
        // Face oncoming traffic (local +Z points toward -dirFwd, local -X extends across the incoming lane)
        const signalYaw = dirYaw + Math.PI;
        posts.push({
          key: `rcs-${idx}-${side > 0 ? "a" : "b"}`,
          crossX: cross.x,
          crossZ: cross.z,
          postX,
          postY,
          postZ,
          signalYaw,
          armLen,
          hasGate: !cross.isDirt,
        });
      }
    }
    return posts;
  }, []);
  const lightLeftRefs = useRef<Array<THREE.Mesh | null>>([]);
  const lightRightRefs = useRef<Array<THREE.Mesh | null>>([]);
  const armRefs = useRef<Array<THREE.Group | null>>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const trainPoints = getActiveTrainCheckPoints(t);
    const flashA = Math.floor(t * 4.5) % 2 === 0;
    for (let idx = 0; idx < signalPosts.length; idx++) {
      const post = signalPosts[idx];
      let trainClose = false;
      for (let ti = 0; ti < trainPoints.length; ti++) {
        const dx = trainPoints[ti].x - post.crossX;
        const dz = trainPoints[ti].z - post.crossZ;
        if (dx * dx + dz * dz < 30.0 * 30.0) { trainClose = true; break; }
      }
      const lL = lightLeftRefs.current[idx];
      const lR = lightRightRefs.current[idx];
      if (lL && lR) {
        const mL = lL.material as THREE.MeshStandardMaterial;
        const mR = lR.material as THREE.MeshStandardMaterial;
        const onL = trainClose && flashA;
        const onR = trainClose && !flashA;
        mL.color.set(onL ? "#ef4444" : "#1e293b");
        mL.emissive.set(onL ? "#ef4444" : "#000000");
        mL.emissiveIntensity = onL ? (isNight ? 3.5 : 2.2) : 0;
        mR.color.set(onR ? "#ef4444" : "#1e293b");
        mR.emissive.set(onR ? "#ef4444" : "#000000");
        mR.emissiveIntensity = onR ? (isNight ? 3.5 : 2.2) : 0;
      }
      const arm = armRefs.current[idx];
      if (arm) {
        // Boom arm extends along -X; negative rotation.z lifts -X UP into +Y, 0 lowers across the lane
        const targetRot = trainClose ? 0 : -1.38;
        arm.rotation.z += (targetRot - arm.rotation.z) * 0.14;
      }
    }
  });
  return (
    <group name="railway-crossing-signals">
      {signalPosts.map((post, idx) => {
        const segLen = post.armLen / 3;
        return (
          <group key={post.key} position={[post.postX, post.postY, post.postZ]} rotation={[0, post.signalYaw, 0]}>
            <mesh position={[0, 0.78, 0]}><cylinderGeometry args={[0.055, 0.068, 1.56, 10]} /><meshStandardMaterial color="#334155" roughness={0.45} metalness={0.5} /></mesh>
            <mesh position={[0, 0.1, 0]}><boxGeometry args={[0.26, 0.2, 0.26]} /><meshStandardMaterial color="#64748b" roughness={0.85} /></mesh>
            <group position={[0, 1.56, 0]}>
              <mesh rotation={[0, 0, Math.PI * 0.25]}><boxGeometry args={[0.64, 0.1, 0.05]} /><meshStandardMaterial color="#f8fafc" roughness={0.35} /></mesh>
              <mesh rotation={[0, 0, -Math.PI * 0.25]}><boxGeometry args={[0.64, 0.1, 0.05]} /><meshStandardMaterial color="#f8fafc" roughness={0.35} /></mesh>
            </group>
            <mesh position={[0, 1.24, 0.07]}><boxGeometry args={[0.52, 0.2, 0.11]} /><meshStandardMaterial color="#0f172a" roughness={0.55} /></mesh>
            <mesh ref={(el) => { lightLeftRefs.current[idx] = el; }} position={[-0.14, 1.24, 0.14]}>
              <sphereGeometry args={[0.065, 10, 10]} />
              <meshStandardMaterial color="#1e293b" emissive="#000000" roughness={0.2} />
            </mesh>
            <mesh ref={(el) => { lightRightRefs.current[idx] = el; }} position={[0.14, 1.24, 0.14]}>
              <sphereGeometry args={[0.065, 10, 10]} />
              <meshStandardMaterial color="#1e293b" emissive="#000000" roughness={0.2} />
            </mesh>
            {post.hasGate && (
              <group ref={(el) => { armRefs.current[idx] = el; }} position={[0, 0.44, 0]} rotation={[0, 0, -1.38]}>
                <mesh position={[-segLen * 0.5, 0, 0]}><boxGeometry args={[segLen, 0.07, 0.06]} /><meshStandardMaterial color="#dc2626" roughness={0.35} /></mesh>
                <mesh position={[-segLen * 1.5, 0, 0]}><boxGeometry args={[segLen, 0.07, 0.06]} /><meshStandardMaterial color="#f8fafc" roughness={0.35} /></mesh>
                <mesh position={[-segLen * 2.5, 0, 0]}><boxGeometry args={[segLen, 0.07, 0.06]} /><meshStandardMaterial color="#dc2626" roughness={0.35} /></mesh>
                <mesh position={[0.24, 0, 0]}><boxGeometry args={[0.3, 0.15, 0.11]} /><meshStandardMaterial color="#334155" roughness={0.5} /></mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
});
interface SharedLightPlaneGeos {
  beamPlane: THREE.BufferGeometry;
  poolPlane: THREE.BufferGeometry;
}
let _sharedLightPlaneGeos: SharedLightPlaneGeos | null = null;
function getSharedLightPlaneGeos(): SharedLightPlaneGeos {
  if (_sharedLightPlaneGeos) return _sharedLightPlaneGeos;
  const beamPlane = new THREE.PlaneGeometry(1, 1);
  beamPlane.rotateX(-Math.PI / 2);
  beamPlane.translate(0, 0, 0.5);
  const poolPlane = new THREE.PlaneGeometry(1, 1);
  poolPlane.rotateX(-Math.PI / 2);
  _sharedLightPlaneGeos = { beamPlane, poolPlane };
  return _sharedLightPlaneGeos;
}
const VEHICLE_KINDS: VehicleKind[] = ["sedan", "taxi", "police", "bus", "truck", "pickup", "tricycle"];
const BRAKE_COLOR_ON = new THREE.Color("#ff2020");
const BRAKE_COLOR_TURN = new THREE.Color("#ff9f1c");
const BRAKE_COLOR_CRUISE = new THREE.Color("#7f1d1d");
const AnimatedRoadTrafficAndLamps = memo(function AnimatedRoadTrafficAndLamps({isNight, heat = 0, wantedStars = 0, speedMult = 1.0,}: {isNight: boolean; heat?: number; wantedStars?: number; speedMult?: number;}) {
  const perf = useMapPerfProfile();
  const fleetSize = perf.isMobile || perf.isLowSpec ? 210 : 360;
  const lightGeos = useMemo(() => getSharedLightPlaneGeos(), []);
  const vehArchetypes = useMemo(() => getVehicleArchetypeGeos(), []);
  const { graph, initialAgents, trafficLights, kindBuckets } = useMemo(() => {
    const g = getCachedObuasiRoadGraph();
    const rng = mulberry32(448811);
    const fleet = createVehicleFleet(g, fleetSize, rng);
    const signals = buildTrafficLightPlacements(g);
    const buckets: Record<VehicleKind, number[]> = {sedan: [], taxi: [], police: [], bus: [], truck: [], pickup: [], tricycle: [],};
    fleet.forEach((v, idx) => {buckets[v.kind].push(idx);});
    return { graph: g, initialAgents: fleet, trafficLights: signals, kindBuckets: buckets };
  }, [fleetSize]);
  const agentsRef = useRef<VehicleAgent[]>(initialAgents);
  const simRngRef = useRef<() => number>(mulberry32(991177));
  const simTimeRef = useRef(0);
  const heatRef = useRef(heat);
  const wantedStarsRef = useRef(wantedStars);
  const speedMultRef = useRef(speedMult);
  useEffect(() => {heatRef.current = heat; wantedStarsRef.current = wantedStars; speedMultRef.current = speedMult;}, [heat, wantedStars, speedMult]);
  useEffect(() => {agentsRef.current = initialAgents;}, [initialAgents]);
  const bodyRefs = useRef<Partial<Record<VehicleKind, THREE.InstancedMesh | null>>>({});
  const detailRefs = useRef<Partial<Record<VehicleKind, THREE.InstancedMesh | null>>>({});
  const headRefs = useRef<Partial<Record<VehicleKind, THREE.InstancedMesh | null>>>({});
  const tailRefs = useRef<Partial<Record<VehicleKind, THREE.InstancedMesh | null>>>({});
  const carShadowRef = useRef<THREE.InstancedMesh>(null);
  const carBeamRef = useRef<THREE.InstancedMesh>(null);
  const carHeadPoolRef = useRef<THREE.InstancedMesh>(null);
  const carTailPoolRef = useRef<THREE.InstancedMesh>(null);
  const policeRedRef = useRef<THREE.InstancedMesh>(null);
  const policeBlueRef = useRef<THREE.InstancedMesh>(null);
  const policeRedPoolRef = useRef<THREE.InstancedMesh>(null);
  const policeBluePoolRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const strobeLocalTmp = useMemo(() => new THREE.Vector3(), []);
  const eulerTmp = useMemo(() => new THREE.Euler(0, 0, 0, "YXZ"), []);
  const quatTmp = useMemo(() => new THREE.Quaternion(), []);
  const { contactShadowMat, beamMat, headPoolMat, tailPoolMat, redStrobePoolMat, blueStrobePoolMat } = useMemo(() => {
    const csMat = new THREE.MeshBasicMaterial({map: contactShadowTexture(), color: "#05070c", transparent: true, opacity: 0.58, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,});
    const bMat = new THREE.MeshBasicMaterial({map: softBeamTexture(), color: "#fff4d2", transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending,});
    const hpMat = new THREE.MeshBasicMaterial({map: softPoolTexture(), color: "#ffe8a3", transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending,});
    const tpMat = new THREE.MeshBasicMaterial({map: softPoolTexture(), color: "#ff2d2d", transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending,});
    const rsMat = new THREE.MeshBasicMaterial({map: softPoolTexture(), color: "#ef4444", transparent: true, opacity: 0.46, depthWrite: false, blending: THREE.AdditiveBlending,});
    const bsMat = new THREE.MeshBasicMaterial({map: softPoolTexture(), color: "#3b82f6", transparent: true, opacity: 0.46, depthWrite: false, blending: THREE.AdditiveBlending,});
    return {contactShadowMat: csMat, beamMat: bMat, headPoolMat: hpMat, tailPoolMat: tpMat, redStrobePoolMat: rsMat, blueStrobePoolMat: bsMat,};
  }, []);
  useEffect(() => {contactShadowMat.opacity = isNight ? 0.34 : 0.58;}, [contactShadowMat, isNight]);
  useEffect(() => {
    return () => {
      contactShadowMat.dispose();
      beamMat.dispose();
      headPoolMat.dispose();
      tailPoolMat.dispose();
      redStrobePoolMat.dispose();
      blueStrobePoolMat.dispose();
    };
  }, [contactShadowMat, beamMat, headPoolMat, tailPoolMat, redStrobePoolMat, blueStrobePoolMat]);
  useEffect(() => {
    const c = new THREE.Color();
    for (const kind of VEHICLE_KINDS) {
      const indices = kindBuckets[kind];
      const bMesh = bodyRefs.current[kind];
      const tMesh = tailRefs.current[kind];
      if (!bMesh || indices.length === 0) continue;
      for (let bi = 0; bi < indices.length; bi++) {
        const v = initialAgents[indices[bi]];
        c.set(v.color);
        bMesh.setColorAt(bi, c);
        if (tMesh) {tMesh.setColorAt(bi, BRAKE_COLOR_CRUISE);}
      }
      if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
      if (tMesh?.instanceColor) tMesh.instanceColor.needsUpdate = true;
    }
  }, [initialAgents, kindBuckets]);
  const prevBrakingRef = useRef<Uint8Array | null>(null);
  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = clock.elapsedTime;
    simTimeRef.current = t;
    const agents = agentsRef.current;
    const liveHeat = Math.max(heatRef.current, wantedStarsRef.current * 20);
    if (!prevBrakingRef.current || prevBrakingRef.current.length !== agents.length) {prevBrakingRef.current = new Uint8Array(agents.length);}
    const prevBraking = prevBrakingRef.current;
    stepTrafficSimulation(graph, agents, dt, t, simRngRef.current, liveHeat, speedMultRef.current);
    const policeIndices = kindBuckets.police;
    let policeSlot = 0;
    for (let k = 0; k < VEHICLE_KINDS.length; k++) {
      const kind = VEHICLE_KINDS[k];
      const indices = kindBuckets[kind];
      const count = indices.length;
      if (count === 0) continue;
      const bMesh = bodyRefs.current[kind];
      const dMesh = detailRefs.current[kind];
      const hMesh = headRefs.current[kind];
      const tMesh = tailRefs.current[kind];
      if (!bMesh || !dMesh) continue;
      const arch = vehArchetypes[kind];
      let brakeColorDirty = false;
      for (let bi = 0; bi < count; bi++) {
        const i = indices[bi];
        const v = agents[i];
        const edge = graph.edges[v.edgeIdx];
        const sinY = Math.sin(v.visYaw);
        const cosY = Math.cos(v.visYaw);
        const hw = v.wheelbase * 0.5;
        const yC = getRoadSurfaceHeight(v.visX, v.visZ);
        const yF = getRoadSurfaceHeight(v.visX + sinY * hw, v.visZ + cosY * hw);
        const yR = getRoadSurfaceHeight(v.visX - sinY * hw, v.visZ - cosY * hw);
        const surfaceY = Math.max(yC, (yF + yR) * 0.5) + edge.deckHeight + 0.03;
        const pitch = v.pitch + v.suspPitch;
        const roll = v.roll + v.suspRoll;
        const yaw = v.visYaw;
        eulerTmp.set(pitch, yaw, roll, "YXZ");
        quatTmp.setFromEuler(eulerTmp);
        dummy.position.set(v.visX, surfaceY, v.visZ);
        dummy.quaternion.copy(quatTmp);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bMesh.setMatrixAt(bi, dummy.matrix);
        dMesh.setMatrixAt(bi, dummy.matrix);
        if (hMesh) hMesh.setMatrixAt(bi, dummy.matrix);
        if (tMesh) {
          tMesh.setMatrixAt(bi, dummy.matrix);
          const blinkerPulse = ((t * 3.4 + i * 0.25) % 1) < 0.5;
          const brakeState = (v.state === "dwelling" || v.turnSignal !== 0) && blinkerPulse ? 2 : v.isBraking ? 1 : 0;
          if (prevBraking[i] !== brakeState) {
            prevBraking[i] = brakeState;
            tMesh.setColorAt(bi, brakeState === 2 ? BRAKE_COLOR_TURN : brakeState === 1 ? BRAKE_COLOR_ON : BRAKE_COLOR_CRUISE);
            brakeColorDirty = true;
          }
        }
        if (kind === "police" && policeRedRef.current && policeBlueRef.current) {
          const emergencyOn = v.isEmergency || wantedStarsRef.current >= 1;
          const flashRed = Math.sin(t * (emergencyOn ? 18.0 : 4.5) + i * 1.7) > 0;
          const showRed = emergencyOn ? flashRed : isNight ? flashRed : true;
          const showBlue = emergencyOn ? !flashRed : isNight ? !flashRed : true;
          strobeLocalTmp.set(-0.14, arch.roofY, arch.roofZ).applyQuaternion(quatTmp);
          dummy.position.set(v.visX + strobeLocalTmp.x, surfaceY + strobeLocalTmp.y, v.visZ + strobeLocalTmp.z);
          dummy.quaternion.copy(quatTmp);
          dummy.scale.set(showRed ? 0.20 : 0.10, showRed ? 0.09 : 0.05, 0.12);
          dummy.updateMatrix();
          policeRedRef.current.setMatrixAt(policeSlot, dummy.matrix);
          strobeLocalTmp.set(0.14, arch.roofY, arch.roofZ).applyQuaternion(quatTmp);
          dummy.position.set(v.visX + strobeLocalTmp.x, surfaceY + strobeLocalTmp.y, v.visZ + strobeLocalTmp.z);
          dummy.quaternion.copy(quatTmp);
          dummy.scale.set(showBlue ? 0.20 : 0.10, showBlue ? 0.09 : 0.05, 0.12);
          dummy.updateMatrix();
          policeBlueRef.current.setMatrixAt(policeSlot, dummy.matrix);
          if (policeRedPoolRef.current && policeBluePoolRef.current) {
            if (emergencyOn) {
              dummy.position.set(v.visX, surfaceY + 0.05, v.visZ);
              dummy.rotation.set(0, yaw, 0);
              dummy.scale.set(flashRed ? 3.2 : 0.001, 1, flashRed ? 3.2 : 0.001);
              dummy.updateMatrix();
              policeRedPoolRef.current.setMatrixAt(policeSlot, dummy.matrix);
              dummy.scale.set(!flashRed ? 3.2 : 0.001, 1, !flashRed ? 3.2 : 0.001);
              dummy.updateMatrix();
              policeBluePoolRef.current.setMatrixAt(policeSlot, dummy.matrix);
            } else {
              dummy.position.set(v.visX, -999, v.visZ);
              dummy.scale.set(0.001, 0.001, 0.001);
              dummy.updateMatrix();
              policeRedPoolRef.current.setMatrixAt(policeSlot, dummy.matrix);
              policeBluePoolRef.current.setMatrixAt(policeSlot, dummy.matrix);
            }
          }
          policeSlot++;
        }
        if (carShadowRef.current) {
          dummy.position.set(v.visX, surfaceY + 0.014, v.visZ);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(arch.width * 1.48, 1, arch.halfLen * 2.38);
          dummy.updateMatrix();
          carShadowRef.current.setMatrixAt(i, dummy.matrix);
        }
        if (isNight && carBeamRef.current && carHeadPoolRef.current && carTailPoolRef.current) {
          const halfL = arch.halfLen;
          const frontX = v.visX + sinY * halfL;
          const frontZ = v.visZ + cosY * halfL;
          dummy.position.set(frontX, surfaceY + 0.06, frontZ);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(arch.width * 1.65, 1, 2.35);
          dummy.updateMatrix();
          carBeamRef.current.setMatrixAt(i, dummy.matrix);
          dummy.position.set(v.visX + sinY * (halfL + 1.05), surfaceY + 0.05, v.visZ + cosY * (halfL + 1.05));
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(arch.width * 2.0, 1, 2.1);
          dummy.updateMatrix();
          carHeadPoolRef.current.setMatrixAt(i, dummy.matrix);
          const brakeScale = v.isBraking ? 1.55 : 0.92;
          dummy.position.set(v.visX - sinY * (halfL + 0.25), surfaceY + 0.05, v.visZ - cosY * (halfL + 0.25));
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(arch.width * 1.45 * brakeScale, 1, 1.05 * brakeScale);
          dummy.updateMatrix();
          carTailPoolRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      bMesh.instanceMatrix.needsUpdate = true;
      dMesh.instanceMatrix.needsUpdate = true;
      if (hMesh) hMesh.instanceMatrix.needsUpdate = true;
      if (tMesh) {tMesh.instanceMatrix.needsUpdate = true; if (brakeColorDirty && tMesh.instanceColor) tMesh.instanceColor.needsUpdate = true;}
    }
    if (carShadowRef.current) carShadowRef.current.instanceMatrix.needsUpdate = true;
    if (policeIndices.length > 0) {
      if (policeRedRef.current) policeRedRef.current.instanceMatrix.needsUpdate = true;
      if (policeBlueRef.current) policeBlueRef.current.instanceMatrix.needsUpdate = true;
      if (policeRedPoolRef.current) policeRedPoolRef.current.instanceMatrix.needsUpdate = true;
      if (policeBluePoolRef.current) policeBluePoolRef.current.instanceMatrix.needsUpdate = true;
    }
    if (isNight) {
      if (carBeamRef.current) carBeamRef.current.instanceMatrix.needsUpdate = true;
      if (carHeadPoolRef.current) carHeadPoolRef.current.instanceMatrix.needsUpdate = true;
      if (carTailPoolRef.current) carTailPoolRef.current.instanceMatrix.needsUpdate = true;
    }
    if (
      trafficLights.length > 0 && tlRedRef.current && tlAmberRef.current && tlGreenRef.current
    ) {
      let dirty = false;
      const prevPhases = tlPrevPhasesRef.current;
      for (let i = 0; i < trafficLights.length; i++) {
        const tl = trafficLights[i];
        const node = graph.nodes[tl.nodeId];
        const phase = getJunctionAxisPhase(node, tl.axis, simTimeRef.current);
        if (prevPhases[i] === phase) continue;
        prevPhases[i] = phase;
        dirty = true;
        const fx = Math.sin(tl.headYaw);
        const fz = Math.cos(tl.headYaw);
        const lensX = tl.headX + fx * 0.095;
        const lensZ = tl.headZ + fz * 0.095;
        dummy.position.set(lensX, tl.headY + 0.15, lensZ);
        dummy.rotation.set(0, tl.headYaw, 0);
        if (phase === "red") {dummy.scale.set(0.14, 0.14, 0.07);} else {dummy.scale.set(0.07, 0.07, 0.03);}
        dummy.updateMatrix();
        tlRedRef.current.setMatrixAt(i, dummy.matrix);
        dummy.position.set(lensX, tl.headY, lensZ);
        dummy.rotation.set(0, tl.headYaw, 0);
        if (phase === "amber") {dummy.scale.set(0.14, 0.14, 0.07);} else {dummy.scale.set(0.07, 0.07, 0.03);}
        dummy.updateMatrix();
        tlAmberRef.current.setMatrixAt(i, dummy.matrix);
        dummy.position.set(lensX, tl.headY - 0.15, lensZ);
        dummy.rotation.set(0, tl.headYaw, 0);
        if (phase === "green") {dummy.scale.set(0.14, 0.14, 0.07);} else {dummy.scale.set(0.07, 0.07, 0.03);}
        dummy.updateMatrix();
        tlGreenRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (dirty) {
        tlRedRef.current.instanceMatrix.needsUpdate = true;
        tlAmberRef.current.instanceMatrix.needsUpdate = true;
        tlGreenRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });
  const lamps = useMemo(() => {
    const out: Array<{x: number; y: number; z: number; armX: number; armZ: number; bulbX: number; bulbZ: number; poolX: number; poolY: number; poolZ: number; poolSize: number; yaw: number; tint: string;}> = [];
    const tryAddStreetLamp = (
      sx: number,
      sz: number,
      sYaw: number,
      roadWidth: number,
      curbMargin: number,
      side: 1 | -1
    ) => {
      const nx = Math.cos(sYaw);
      const nz = -Math.sin(sYaw);
      const lx = sx + nx * (roadWidth * 0.5 + curbMargin) * side;
      const lz = sz + nz * (roadWidth * 0.5 + curbMargin) * side;
      if (Math.abs(lx) > MAP_HALF_W - 6 || Math.abs(lz) > MAP_HALF_D - 6) return;
      if (getNearestRoadDist(lx, lz).dist < 0.28) return;
      if (getSubRoadDist(lx, lz) < 0.25) return;
      if (getDirtRoadDist(lx, lz) < 0.55) return;
      if (getRailDist(lx, lz) < 1.85) return;
      if (isPointInRailCrossingZone(lx, lz, 3.8)) return;
      if (getStreamDist(lx, lz) < 1.25) return;
      if (getStreamBridgeDist(lx, lz, true) < 2.4) return;
      if (getDrivewayApronDist(lx, lz) < 1.15) return;
      if (isBlockedByProceduralBuilding(lx, lz, 0.68)) return;
      if (getCoastSignedDist(lx, lz) > -7.5) return;
      for (let n = 0; n < graph.nodes.length; n++) {
        const nd = graph.nodes[n];
        if (nd.edges.length >= 3) {
          const minNodeClear = nd.isRoundabout ? nd.roundaboutOuterR + 1.2 : nd.maxCrossHalfWidth + 1.5;
          const dx = lx - nd.x;
          const dz = lz - nd.z;
          if (dx * dx + dz * dz < minNodeClear * minNodeClear) return;
        }
      }
      for (let i = 0; i < out.length; i++) {
        const dx = lx - out[i].x;
        const dz = lz - out[i].z;
        if (dx * dx + dz * dz < 42) return;
      }
      const armReach = Math.min(0.86, roadWidth * 0.24 + 0.32);
      const armX = lx - nx * side * (armReach * 0.5);
      const armZ = lz - nz * side * (armReach * 0.5);
      const bulbX = lx - nx * side * armReach;
      const bulbZ = lz - nz * side * armReach;
      const poolReach = armReach + Math.min(1.1, roadWidth * 0.18);
      const poolX = lx - nx * side * poolReach;
      const poolZ = lz - nz * side * poolReach;
      const poolSize = Math.min(7.8, Math.max(4.6, roadWidth * 1.32));
      const baseY = getRoadSurfaceHeight(lx, lz);
      const roadPoolY = Math.max(baseY, getRoadSurfaceHeight(poolX, poolZ), getRoadSurfaceHeight(bulbX, bulbZ)) + 0.28;
      const armYaw = Math.atan2(-nx * side, -nz * side);
      const hash = Math.abs(Math.sin(lx * 17.31 + lz * 43.17) * 43758.5453) % 1;
      const tint = hash < 0.36 ? "#ffaa3b" : hash < 0.74 ? "#ffc256" : "#ffd980";
      out.push({x: lx, y: baseY, z: lz, armX, armZ, bulbX, bulbZ, poolX, poolY: roadPoolY, poolZ, poolSize, yaw: armYaw, tint,});
    };
    for (const r of PRIMARY_HIGHWAYS) {const samples = samplePolyline(r.points, 12.0); samples.forEach((s, idx) => {const side: 1 | -1 = idx % 2 === 0 ? 1 : -1; tryAddStreetLamp(s.x, s.z, s.yaw, r.width, 0.92, side);});}
    for (const r of SECONDARY_ROADS) {
      const samples = samplePolyline(r.points, 13.0);
      samples.forEach((s, idx) => {
        if (!getUrbanClusterAt(s.x, s.z)) return;
        const side: 1 | -1 = idx % 2 === 0 ? 1 : -1;
        tryAddStreetLamp(s.x, s.z, s.yaw, r.width, 0.78, side);
      });
    }
    for (const r of SUBROADS) {
      const samples = samplePolyline(r.points, 14.5);
      samples.forEach((s, idx) => {
        if (!getUrbanClusterAt(s.x, s.z)) return;
        const side: 1 | -1 = idx % 2 === 0 ? 1 : -1;
        tryAddStreetLamp(s.x, s.z, s.yaw, r.width, 0.68, side);
      });
    }
    return out;
  }, [graph.nodes]);
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);
  const haloRef = useRef<THREE.InstancedMesh>(null);
  const coneRef = useRef<THREE.InstancedMesh>(null);
  const poolRef = useRef<THREE.InstancedMesh>(null);
  const innerPoolRef = useRef<THREE.InstancedMesh>(null);
  const streetPointRefs = useRef<Array<THREE.PointLight | null>>([]);
  const streetPointTargetsRef = useRef<Array<{ x: number; y: number; z: number }>>([]);
  const lampPickTimerRef = useRef(0);
  const camDirTmp = useMemo(() => new THREE.Vector3(), []);
  const tlPoleRef = useRef<THREE.InstancedMesh>(null);
  const tlArmRef = useRef<THREE.InstancedMesh>(null);
  const tlBoxRef = useRef<THREE.InstancedMesh>(null);
  const tlRedRef = useRef<THREE.InstancedMesh>(null);
  const tlAmberRef = useRef<THREE.InstancedMesh>(null);
  const tlGreenRef = useRef<THREE.InstancedMesh>(null);
  const tlPrevPhasesRef = useRef<Array<SignalLightPhase | "">>([]);
  const { bulbMat, haloMat, coneMat, poolMat, innerPoolMat, coneGeo } = useMemo(() => {
    const bMat = new THREE.MeshStandardMaterial({color: "#fff3c4", emissive: new THREE.Color("#ffae38"), emissiveIntensity: 0.12, roughness: 0.22, toneMapped: false,});
    const hMat = createGlowHaloShaderMaterial("#ffb84d", 0.0);
    const cMat = createSoftRayShaderMaterial("#ffba52", 0.0);
    const pMat = new THREE.MeshBasicMaterial({
      map: softPoolTexture(),
      color: "#ffb44d",
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const ipMat = new THREE.MeshBasicMaterial({
      map: softPoolTexture(),
      color: "#ffe49e",
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    });
    const cGeo = new THREE.CylinderGeometry(0.14, 1.85, 3.55, 10, 1, true);
    return { bulbMat: bMat, haloMat: hMat, coneMat: cMat, poolMat: pMat, innerPoolMat: ipMat, coneGeo: cGeo };
  }, []);
  useEffect(() => {
    return () => {
      bulbMat.dispose();
      haloMat.dispose();
      coneMat.dispose();
      poolMat.dispose();
      innerPoolMat.dispose();
      coneGeo.dispose();
    };
  }, [bulbMat, haloMat, coneMat, poolMat, innerPoolMat, coneGeo]);
  const activeStreetPointCount = perf.isLowSpec ? 0 : perf.isMobile ? 2 : 4;
  useFrame((state, delta) => {
    const dt = Math.min(0.1, delta || 0.033);
    const nf = LIVE_WINDOW_LIGHT_UNIFORMS.uNightFactor.value;
    const blackout = LIVE_WINDOW_LIGHT_UNIFORMS.uBlackoutScale.value;
    const rawGlow = Math.max(isNight ? 1.0 : 0.0, Math.max(0, Math.min(1, (nf - 0.06) / 0.56)));
    const glow = rawGlow * blackout;
    const visibleGlow = glow > 0.015;
    bulbMat.emissiveIntensity = THREE.MathUtils.damp(bulbMat.emissiveIntensity, 0.08 + glow * 2.85, 5.0, dt);
    haloMat.uniforms.uOpacity.value = THREE.MathUtils.damp(haloMat.uniforms.uOpacity.value, glow * 0.36, 5.0, dt);
    coneMat.uniforms.uOpacity.value = THREE.MathUtils.damp(coneMat.uniforms.uOpacity.value, glow * 0.13, 5.0, dt);
    poolMat.opacity = THREE.MathUtils.damp(poolMat.opacity, glow * 0.34, 5.0, dt);
    innerPoolMat.opacity = THREE.MathUtils.damp(innerPoolMat.opacity, glow * 0.26, 5.0, dt);
    if (haloRef.current) haloRef.current.visible = visibleGlow;
    if (coneRef.current) coneRef.current.visible = visibleGlow;
    if (poolRef.current) poolRef.current.visible = visibleGlow;
    if (innerPoolRef.current) innerPoolRef.current.visible = visibleGlow;
    if (activeStreetPointCount > 0 && lamps.length > 0) {
      lampPickTimerRef.current -= dt;
      if (lampPickTimerRef.current <= 0) {
        lampPickTimerRef.current = 0.16;
        state.camera.getWorldDirection(camDirTmp);
        let focusX = state.camera.position.x;
        let focusZ = state.camera.position.z;
        if (camDirTmp.y < -0.04) {
          const t = -state.camera.position.y / camDirTmp.y;
          focusX = state.camera.position.x + camDirTmp.x * t;
          focusZ = state.camera.position.z + camDirTmp.z * t;
        }
        const chosen = streetPointTargetsRef.current;
        chosen.length = 0;
        for (let slot = 0; slot < activeStreetPointCount; slot++) {
          let bestIdx = -1;
          let bestD2 = Infinity;
          for (let i = 0; i < lamps.length; i++) {
            const l = lamps[i];
            const dx = l.bulbX - focusX;
            const dz = l.bulbZ - focusZ;
            const d2 = dx * dx + dz * dz;
            if (d2 >= bestD2) continue;
            let tooClose = false;
            for (let c = 0; c < chosen.length; c++) {
              const cdx = l.bulbX - chosen[c].x;
              const cdz = l.bulbZ - chosen[c].z;
              if (cdx * cdx + cdz * cdz < 225) {tooClose = true; break;}
            }
            if (!tooClose) {bestD2 = d2; bestIdx = i;}
          }
          if (bestIdx >= 0) {const bl = lamps[bestIdx]; chosen.push({ x: bl.bulbX, y: bl.y + 3.55, z: bl.bulbZ });}
        }
      }
      const targets = streetPointTargetsRef.current;
      const targetIntensity = visibleGlow ? glow * 3.8 : 0;
      for (let slot = 0; slot < activeStreetPointCount; slot++) {
        const pt = streetPointRefs.current[slot];
        if (!pt) continue;
        const tgt = targets[slot];
        if (tgt) {pt.position.set(THREE.MathUtils.damp(pt.position.x, tgt.x, 6.0, dt), THREE.MathUtils.damp(pt.position.y, tgt.y, 6.0, dt), THREE.MathUtils.damp(pt.position.z, tgt.z, 6.0, dt));}
        pt.intensity = THREE.MathUtils.damp(pt.intensity, tgt ? targetIntensity : 0, 5.0, dt);
      }
    }
  });
  useEffect(() => {
    if (!poleRef.current || !bulbRef.current) return;
    const colTmp = new THREE.Color();
    lamps.forEach((l, i) => {
      dummy.position.set(l.x, l.y + 1.85, l.z);
      dummy.rotation.set(0, l.yaw, 0);
      dummy.scale.set(0.15, 3.8, 0.15);
      dummy.updateMatrix();
      poleRef.current!.setMatrixAt(i, dummy.matrix);
      if (armRef.current) {
        dummy.position.set(l.armX, l.y + 3.72, l.armZ);
        dummy.rotation.set(0, l.yaw, 0);
        dummy.scale.set(0.11, 0.11, 0.92);
        dummy.updateMatrix();
        armRef.current.setMatrixAt(i, dummy.matrix);
      }
      dummy.position.set(l.bulbX, l.y + 3.64, l.bulbZ);
      dummy.rotation.set(0, l.yaw, 0);
      dummy.scale.set(0.36, 0.18, 0.50);
      dummy.updateMatrix();
      bulbRef.current!.setMatrixAt(i, dummy.matrix);
      colTmp.set(l.tint);
      if (haloRef.current) {
        dummy.position.set(l.bulbX, l.y + 3.55, l.bulbZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.85, 1.85, 1.85);
        dummy.updateMatrix();
        haloRef.current.setMatrixAt(i, dummy.matrix);
        haloRef.current.setColorAt(i, colTmp);
      }
      if (coneRef.current) {
        dummy.position.set(l.bulbX, l.y + 1.82, l.bulbZ);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        coneRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (poolRef.current) {
        dummy.position.set(l.poolX, l.poolY, l.poolZ);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(l.poolSize, l.poolSize, 1);
        dummy.updateMatrix();
        poolRef.current.setMatrixAt(i, dummy.matrix);
        poolRef.current.setColorAt(i, colTmp);
      }
      if (innerPoolRef.current) {
        const innerSz = l.poolSize * 0.48;
        dummy.position.set(l.bulbX, l.poolY + 0.02, l.bulbZ);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(innerSz, innerSz, 1);
        dummy.updateMatrix();
        innerPoolRef.current.setMatrixAt(i, dummy.matrix);
      }
    });
    poleRef.current.instanceMatrix.needsUpdate = true;
    if (armRef.current) armRef.current.instanceMatrix.needsUpdate = true;
    bulbRef.current.instanceMatrix.needsUpdate = true;
    if (haloRef.current) {
      haloRef.current.instanceMatrix.needsUpdate = true;
      if (haloRef.current.instanceColor) haloRef.current.instanceColor.needsUpdate = true;
      haloRef.current.computeBoundingSphere();
    }
    if (coneRef.current) {coneRef.current.instanceMatrix.needsUpdate = true; coneRef.current.computeBoundingSphere();}
    if (poolRef.current) {
      poolRef.current.instanceMatrix.needsUpdate = true;
      if (poolRef.current.instanceColor) poolRef.current.instanceColor.needsUpdate = true;
      poolRef.current.computeBoundingSphere();
    }
    if (innerPoolRef.current) {innerPoolRef.current.instanceMatrix.needsUpdate = true; innerPoolRef.current.computeBoundingSphere();}
  }, [lamps, dummy]);
  useEffect(() => {
    if (trafficLights.length === 0 || !tlPoleRef.current || !tlArmRef.current || !tlBoxRef.current) {return;}
    tlPrevPhasesRef.current = new Array(trafficLights.length).fill("");
    trafficLights.forEach((tl, i) => {
      dummy.position.set(tl.poleX, tl.poleY + 1.85, tl.poleZ);
      dummy.rotation.set(0, tl.yaw, 0);
      dummy.scale.set(0.11, 3.7, 0.11);
      dummy.updateMatrix();
      tlPoleRef.current!.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tl.armX, tl.armY, tl.armZ);
      dummy.rotation.set(0, tl.yaw, 0);
      dummy.scale.set(tl.armLen, 0.085, 0.085);
      dummy.updateMatrix();
      tlArmRef.current!.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tl.headX, tl.headY, tl.headZ);
      dummy.rotation.set(0, tl.headYaw, 0);
      dummy.scale.set(0.22, 0.52, 0.16);
      dummy.updateMatrix();
      tlBoxRef.current!.setMatrixAt(i, dummy.matrix);
    });
    tlPoleRef.current.instanceMatrix.needsUpdate = true;
    tlArmRef.current.instanceMatrix.needsUpdate = true;
    tlBoxRef.current.instanceMatrix.needsUpdate = true;
  }, [trafficLights, dummy]);
  const trafficPaintPbr = useMemo(() => getSurfaceTextureSet("car_paint"), []);
  const trafficTrimPbr = useMemo(() => getSurfaceTextureSet("gunmetal"), []);
  const vehicleCastShadow = !perf.isLowSpec && !perf.isMobile && perf.shadows !== false;
  const useClearcoatTraffic = !perf.isLowSpec && !perf.isMobile;
  return (
    <group name="empire-traffic-and-lamps">
      <instancedMesh ref={carShadowRef} args={[lightGeos.poolPlane, undefined, initialAgents.length]} material={contactShadowMat} frustumCulled={false} raycast={() => null} />
      {VEHICLE_KINDS.map((kind) => {
        const count = kindBuckets[kind].length;
        if (count === 0) return null;
        const arch = vehArchetypes[kind];
        return (
          <React.Fragment key={`veh-kind-${kind}`}>
            <instancedMesh ref={(el) => {bodyRefs.current[kind] = el;}} args={[arch.body, undefined, count]} frustumCulled={false} castShadow={vehicleCastShadow} >
              <meshToonMaterial color="#ffffff" gradientMap={toonRamp()} />
            </instancedMesh>
            <instancedMesh ref={(el) => {detailRefs.current[kind] = el;}} args={[arch.detail, undefined, count]} frustumCulled={false} >
              <meshToonMaterial vertexColors gradientMap={toonRamp()} />
            </instancedMesh>
            <instancedMesh ref={(el) => {headRefs.current[kind] = el;}} args={[arch.headlights, undefined, count]} frustumCulled={false} >
              <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={isNight ? 3.0 : 0.75} roughness={0.2} toneMapped={false} />
            </instancedMesh>
            <instancedMesh ref={(el) => {tailRefs.current[kind] = el;}} args={[arch.taillights, undefined, count]} frustumCulled={false} >
              <meshStandardMaterial color="#ffffff" emissive="#ef4444" emissiveIntensity={isNight ? 2.2 : 1.05} roughness={0.25} toneMapped={false} />
            </instancedMesh>
          </React.Fragment>
        );
      })}
      {kindBuckets.police.length > 0 && (
        <>
          <instancedMesh ref={policeRedRef} args={[undefined, undefined, kindBuckets.police.length]} frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={3.6} roughness={0.15} toneMapped={false} />
          </instancedMesh>
          <instancedMesh ref={policeBlueRef} args={[undefined, undefined, kindBuckets.police.length]} frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={3.6} roughness={0.15} toneMapped={false} />
          </instancedMesh>
          <instancedMesh ref={policeRedPoolRef} args={[lightGeos.poolPlane, undefined, kindBuckets.police.length]} material={redStrobePoolMat} frustumCulled={false} raycast={() => null} />
          <instancedMesh ref={policeBluePoolRef} args={[lightGeos.poolPlane, undefined, kindBuckets.police.length]} material={blueStrobePoolMat} frustumCulled={false} raycast={() => null} />
        </>
      )}
      {isNight && (
        <>
          <instancedMesh ref={carBeamRef} args={[lightGeos.beamPlane, undefined, initialAgents.length]} material={beamMat} frustumCulled={false} raycast={() => null} />
          <instancedMesh ref={carHeadPoolRef} args={[lightGeos.poolPlane, undefined, initialAgents.length]} material={headPoolMat} frustumCulled={false} raycast={() => null} />
          <instancedMesh ref={carTailPoolRef} args={[lightGeos.poolPlane, undefined, initialAgents.length]} material={tailPoolMat} frustumCulled={false} raycast={() => null} />
        </>
      )}
      <instancedMesh ref={poleRef} args={[undefined, undefined, lamps.length]}><cylinderGeometry args={[0.42, 0.62, 1, 8]} /><meshStandardMaterial color="#334155" roughness={0.62} metalness={0.48} /></instancedMesh>
      <instancedMesh ref={armRef} args={[undefined, undefined, lamps.length]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#475569" roughness={0.58} metalness={0.52} /></instancedMesh>
      <instancedMesh ref={bulbRef} args={[undefined, undefined, lamps.length]} material={bulbMat}><boxGeometry args={[1, 1, 1]} /></instancedMesh>
      {trafficLights.length > 0 && (
        <>
          <instancedMesh ref={tlPoleRef} args={[undefined, undefined, trafficLights.length]}><cylinderGeometry args={[0.48, 0.62, 1, 8]} /><meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.55} /></instancedMesh>
          <instancedMesh ref={tlArmRef} args={[undefined, undefined, trafficLights.length]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#334155" roughness={0.55} metalness={0.55} /></instancedMesh>
          <instancedMesh ref={tlBoxRef} args={[undefined, undefined, trafficLights.length]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#0f172a" roughness={0.72} metalness={0.35} /></instancedMesh>
          <instancedMesh ref={tlRedRef} args={[undefined, undefined, trafficLights.length]} frustumCulled={false}>
            <sphereGeometry args={[0.55, 10, 8]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={isNight ? 3.2 : 1.9} roughness={0.2} toneMapped={false} />
          </instancedMesh>
          <instancedMesh ref={tlAmberRef} args={[undefined, undefined, trafficLights.length]} frustumCulled={false}>
            <sphereGeometry args={[0.55, 10, 8]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={isNight ? 3.2 : 1.9} roughness={0.2} toneMapped={false} />
          </instancedMesh>
          <instancedMesh ref={tlGreenRef} args={[undefined, undefined, trafficLights.length]} frustumCulled={false}>
            <sphereGeometry args={[0.55, 10, 8]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={isNight ? 3.2 : 1.9} roughness={0.2} toneMapped={false} />
          </instancedMesh>
        </>
      )}
      <instancedMesh ref={haloRef} args={[undefined, undefined, lamps.length]} material={haloMat} visible={false} frustumCulled={false} renderOrder={6} raycast={() => null} >
        <sphereGeometry args={[0.5, 10, 8]} />
      </instancedMesh>
      <instancedMesh ref={coneRef} args={[coneGeo, coneMat, lamps.length]} visible={false} frustumCulled={false} renderOrder={5} raycast={() => null} />
      <instancedMesh ref={poolRef} args={[undefined, undefined, lamps.length]} material={poolMat} visible={false} frustumCulled={false} renderOrder={4} raycast={() => null} >
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
      <instancedMesh ref={innerPoolRef} args={[undefined, undefined, lamps.length]} material={innerPoolMat} visible={false} frustumCulled={false} renderOrder={5} raycast={() => null} >
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
      {Array.from({ length: activeStreetPointCount }).map((_, idx) => (
        <pointLight key={`street_pt_${idx}`} ref={(el) => {streetPointRefs.current[idx] = el;}} position={[0, 4, 0]} color="#ffae42" intensity={0} distance={22} decay={1.6} />
      ))}
    </group>
  );
});
interface PlaneDef {
  mode: "outside_cycle" | "outside_arrival" | "outside_departure" | "orbit";
  runwayZ?: number;
  taxiZ?: number;
  threshEastX?: number;
  threshWestX?: number;
  cycleSec?: number;
  cyclePhase?: number;
  cruiseAlt?: number;
  cx?: number;
  cz?: number;
  rx?: number;
  rz?: number;
  baseY?: number;
  ampY?: number;
  speed?: number;
  phase?: number;
  dir?: 1 | -1;
  isJet: boolean;
  scale?: number;
  bodyColor: string;
  accentColor: string;
}
interface HeliDef {
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  baseY: number;
  speed: number;
  phase: number;
  figureEight: boolean;
  bodyColor: string;
  stripeColor: string;
  isPolice?: boolean;
  minHeatTier?: 1 | 2 | 3;
  hoverCycles?: number;
}
const KOTOKA_MAIN_RWY_Z = -145.31;
const KOTOKA_SEC_RWY_Z = -136.67;
const KOTOKA_TAXIWAY_Z = -131.68;
const OFFMAP_BOUND_X = 480;
const AIR_UP_AXIS = new THREE.Vector3(0, 1, 0);
const HELI_BEAM_TAN_HALF = Math.tan(0.145);
const AnimatedAirTrafficLayer = memo(function AnimatedAirTrafficLayer({
  isNight,
  heat = 0,
  wantedStars = 0,
}: {
  isNight: boolean;
  heat?: number;
  wantedStars?: number;
}) {
  const heatRef = useRef(heat);
  const wantedStarsRef = useRef(wantedStars);
  const isNightRef = useRef(isNight);
  useEffect(() => {
    heatRef.current = heat;
    wantedStarsRef.current = wantedStars;
    isNightRef.current = isNight;
  }, [heat, wantedStars, isNight]);

  // Conflict-free Kotoka airport schedule + skyline-clearing holding corridors
  const planes = useMemo<PlaneDef[]>(
    () => [
      // Main Runway (03/21): 2 international jets sharing one 56s cycle phased exactly 0.5 apart
      {
        mode: "outside_cycle",
        runwayZ: KOTOKA_MAIN_RWY_Z,
        taxiZ: KOTOKA_TAXIWAY_Z,
        threshEastX: 58.0,
        threshWestX: -22.0,
        cycleSec: 56.0,
        cyclePhase: 0.0,
        cruiseAlt: 82.0,
        isJet: true,
        scale: 1.56,
        bodyColor: "#f8fafc",
        accentColor: "#dc2626",
      },
      {
        mode: "outside_cycle",
        runwayZ: KOTOKA_MAIN_RWY_Z,
        taxiZ: KOTOKA_TAXIWAY_Z,
        threshEastX: 58.0,
        threshWestX: -22.0,
        cycleSec: 56.0,
        cyclePhase: 0.5,
        cruiseAlt: 88.0,
        isJet: true,
        scale: 1.50,
        bodyColor: "#f1f5f9",
        accentColor: "#0284c7",
      },
      // Secondary Runway (03R/21L): mutually exclusive arrival (phase 0.0) & departure (phase 0.5) on 44s cycle
      {
        mode: "outside_arrival",
        runwayZ: KOTOKA_SEC_RWY_Z,
        taxiZ: KOTOKA_TAXIWAY_Z,
        threshEastX: 46.0,
        threshWestX: -12.0,
        cycleSec: 44.0,
        cyclePhase: 0.0,
        cruiseAlt: 72.0,
        isJet: true,
        scale: 1.36,
        bodyColor: "#fefce8",
        accentColor: "#eab308",
      },
      {
        mode: "outside_departure",
        runwayZ: KOTOKA_SEC_RWY_Z,
        taxiZ: KOTOKA_TAXIWAY_Z,
        threshEastX: 46.0,
        threshWestX: -12.0,
        cycleSec: 44.0,
        cyclePhase: 0.5,
        cruiseAlt: 76.0,
        isJet: true,
        scale: 1.32,
        bodyColor: "#f8fafc",
        accentColor: "#16a34a",
      },
      // High-altitude wide holding/overflight airliners
      {mode: "orbit", cx: 14, cz: 38, rx: 265, rz: 185, baseY: 60, ampY: 2.8, speed: 0.048, phase: 1.9, dir: 1, isJet: true, scale: 1.44, bodyColor: "#f8fafc", accentColor: "#0d9488"},
      {mode: "orbit", cx: -24, cz: -28, rx: 225, rz: 160, baseY: 68, ampY: 3.2, speed: 0.044, phase: 4.5, dir: -1, isJet: true, scale: 1.38, bodyColor: "#e2e8f0", accentColor: "#7c3aed"},
      {mode: "orbit", cx: 48, cz: 92, rx: 240, rz: 138, baseY: 74, ampY: 2.6, speed: 0.041, phase: 3.1, dir: 1, isJet: true, scale: 1.34, bodyColor: "#f8fafc", accentColor: "#ea580c"},
      // Mid-altitude regional turboprops (elevated cleanly above skyline & masts)
      {mode: "orbit", cx: -92, cz: 18, rx: 118, rz: 122, baseY: 38, ampY: 2.5, speed: 0.084, phase: 0.8, dir: 1, isJet: false, scale: 0.98, bodyColor: "#facc15", accentColor: "#1e293b"},
      {mode: "orbit", cx: 118, cz: 34, rx: 124, rz: 128, baseY: 42, ampY: 2.8, speed: 0.078, phase: 3.3, dir: -1, isJet: false, scale: 0.96, bodyColor: "#f8fafc", accentColor: "#16a34a"},
      {mode: "orbit", cx: 6, cz: 148, rx: 192, rz: 66, baseY: 46, ampY: 2.2, speed: 0.082, phase: 5.1, dir: 1, isJet: false, scale: 0.95, bodyColor: "#38bdf8", accentColor: "#0f172a"},
    ],
    []
  );

  // Strict heat rule:
  // - Police pursuit helicopters (with glowing red/blue trailing lights, lightbar strobes & searchlight beams)
  //   ONLY launch and render when heat >= 10 or wantedStars >= 1.
  // - Calm civilian utility choppers fly quietly with FAA nav lights only (NO trailing lights, NO searchlight, NO police strobes).
  const helicopters = useMemo<HeliDef[]>(
    () => [
      // Tier 1+ Heat Police Pursuit Unit (launches at heat >= 10 / 1★)
      {cx: -14, cz: 12, rx: 64, rz: 50, baseY: 20.5, speed: 0.145, phase: 0.4, figureEight: true, bodyColor: "#0f172a", stripeColor: "#38bdf8", isPolice: true, minHeatTier: 1, hoverCycles: 2},
      // Tier 2+ Heat Police Flanking Unit (launches at heat >= 25 / 2★)
      {cx: 32, cz: 64, rx: 72, rz: 54, baseY: 22.0, speed: 0.138, phase: 2.7, figureEight: false, bodyColor: "#1e3a8a", stripeColor: "#f8fafc", isPolice: true, minHeatTier: 2, hoverCycles: 1},
      // Tier 3+ Heat Tactical Command Chopper (launches at heat >= 45 / 3★)
      {cx: 8, cz: -34, rx: 56, rz: 44, baseY: 24.5, speed: 0.155, phase: 4.9, figureEight: true, bodyColor: "#111827", stripeColor: "#ef4444", isPolice: true, minHeatTier: 3, hoverCycles: 2},
      // Quiet civilian utility helicopters (NO trailing lights, NO police strobes, NO searchlight)
      {cx: 122, cz: 158, rx: 78, rz: 46, baseY: 25.0, speed: 0.115, phase: 1.6, figureEight: false, bodyColor: "#f8fafc", stripeColor: "#dc2626", hoverCycles: 1},
      {cx: -108, cz: 72, rx: 70, rz: 58, baseY: 26.5, speed: 0.110, phase: 4.1, figureEight: true, bodyColor: "#0f766e", stripeColor: "#fde047", hoverCycles: 1},
    ],
    []
  );

  const airShared = useMemo(() => {
    const searchlightGeo = new THREE.CylinderGeometry(0.09, 1.0, 1.0, 18, 1, true);
    const searchlightMat = createSoftRayShaderMaterial("#fffbeb", 0.34);
    const groundPoolGeo = new THREE.PlaneGeometry(1, 1);
    groundPoolGeo.rotateX(-Math.PI / 2);
    const poolTex = softPoolTexture();
    const groundPoolMat = new THREE.MeshBasicMaterial({
      color: "#fef08a",
      map: poolTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const landingConeGeo = new THREE.ConeGeometry(1.4, 12.5, 12, 1, true);
    landingConeGeo.rotateX(-Math.PI / 2);
    landingConeGeo.translate(0, 0, 6.25);
    const landingConeMat = new THREE.MeshBasicMaterial({
      color: "#fef9c3",
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const rotorBlurGeo = new THREE.CircleGeometry(2.35, 20);
    rotorBlurGeo.rotateX(-Math.PI / 2);
    const rotorBlurMat = new THREE.MeshBasicMaterial({
      color: "#475569",
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const tailRotorBlurGeo = new THREE.CircleGeometry(0.46, 14);
    tailRotorBlurGeo.rotateY(Math.PI / 2);
    const tailRotorBlurMat = new THREE.MeshBasicMaterial({
      color: "#94a3b8",
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const propBlurGeo = new THREE.CircleGeometry(0.84, 14);
    const propBlurMat = new THREE.MeshBasicMaterial({
      color: "#94a3b8",
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const haloGeo = new THREE.PlaneGeometry(1, 1);
    const haloRedMat = new THREE.MeshBasicMaterial({
      color: "#ff2e4c",
      map: poolTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const haloBlueMat = new THREE.MeshBasicMaterial({
      color: "#38bdf8",
      map: poolTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const haloGreenMat = new THREE.MeshBasicMaterial({
      color: "#22e56b",
      map: poolTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const haloWhiteMat = new THREE.MeshBasicMaterial({
      color: "#f8fafc",
      map: poolTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const navRedMat = new THREE.MeshBasicMaterial({ color: "#ff2e3d" });
    const navGreenMat = new THREE.MeshBasicMaterial({ color: "#22e56b" });
    const strobeWhiteMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    const beaconRedMat = new THREE.MeshBasicMaterial({ color: "#ef4444" });
    const policeRedMat = new THREE.MeshBasicMaterial({ color: "#ff2e4c" });
    const policeBlueMat = new THREE.MeshBasicMaterial({ color: "#38bdf8" });
    const bladeMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.42, metalness: 0.58 });
    const skidMat = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.48, metalness: 0.62 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: "#0ea5e9", roughness: 0.14, metalness: 0.75 });
    const engineMat = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.36, metalness: 0.65 });
    const wingMat = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.36, metalness: 0.32 });
    const exhaustGlowMat = new THREE.MeshBasicMaterial({ color: "#fb923c" });
    return {
      searchlightGeo,
      searchlightMat,
      groundPoolGeo,
      groundPoolMat,
      landingConeGeo,
      landingConeMat,
      rotorBlurGeo,
      rotorBlurMat,
      tailRotorBlurGeo,
      tailRotorBlurMat,
      propBlurGeo,
      propBlurMat,
      haloGeo,
      haloRedMat,
      haloBlueMat,
      haloGreenMat,
      haloWhiteMat,
      navRedMat,
      navGreenMat,
      strobeWhiteMat,
      beaconRedMat,
      policeRedMat,
      policeBlueMat,
      bladeMat,
      skidMat,
      canopyMat,
      engineMat,
      wingMat,
      exhaustGlowMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      airShared.searchlightGeo.dispose();
      airShared.searchlightMat.dispose();
      airShared.groundPoolGeo.dispose();
      airShared.groundPoolMat.dispose();
      airShared.landingConeGeo.dispose();
      airShared.landingConeMat.dispose();
      airShared.rotorBlurGeo.dispose();
      airShared.rotorBlurMat.dispose();
      airShared.tailRotorBlurGeo.dispose();
      airShared.tailRotorBlurMat.dispose();
      airShared.propBlurGeo.dispose();
      airShared.propBlurMat.dispose();
      airShared.haloGeo.dispose();
      airShared.haloRedMat.dispose();
      airShared.haloBlueMat.dispose();
      airShared.haloGreenMat.dispose();
      airShared.haloWhiteMat.dispose();
      airShared.navRedMat.dispose();
      airShared.navGreenMat.dispose();
      airShared.strobeWhiteMat.dispose();
      airShared.beaconRedMat.dispose();
      airShared.policeRedMat.dispose();
      airShared.policeBlueMat.dispose();
      airShared.bladeMat.dispose();
      airShared.skidMat.dispose();
      airShared.canopyMat.dispose();
      airShared.engineMat.dispose();
      airShared.wingMat.dispose();
      airShared.exhaustGlowMat.dispose();
    };
  }, [airShared]);

  const planeRefs = useRef<Array<THREE.Group | null>>([]);
  const planeGearRefs = useRef<Array<THREE.Group | null>>([]);
  const planeLandingRefs = useRef<Array<THREE.Group | null>>([]);
  const planeStrobeRefs = useRef<Array<THREE.Group | null>>([]);
  const planeBeaconRefs = useRef<Array<THREE.Group | null>>([]);
  const planeNavHaloRefs = useRef<Array<THREE.Group | null>>([]);
  const planePropRefs = useRef<Array<THREE.Group | null>>([]);
  const heliRefs = useRef<Array<THREE.Group | null>>([]);
  const heliMainRotorRefs = useRef<Array<THREE.Group | null>>([]);
  const heliTailRotorRefs = useRef<Array<THREE.Group | null>>([]);
  const heliGimbalRefs = useRef<Array<THREE.Group | null>>([]);
  const heliBeamRefs = useRef<Array<THREE.Mesh | null>>([]);
  const heliPoolRefs = useRef<Array<THREE.Mesh | null>>([]);
  const heliRedStrobeRefs = useRef<Array<THREE.Group | null>>([]);
  const heliBlueStrobeRefs = useRef<Array<THREE.Group | null>>([]);
  const heliTailStrobeRefs = useRef<Array<THREE.Group | null>>([]);
  const heliNavHaloRefs = useRef<Array<THREE.Group | null>>([]);

  // Reusable math scratch vectors (zero GC in useFrame)
  const scratchRight = useMemo(() => new THREE.Vector3(), []);
  const scratchUp = useMemo(() => new THREE.Vector3(), []);
  const scratchEmitter = useMemo(() => new THREE.Vector3(), []);
  const scratchSource = useMemo(() => new THREE.Vector3(), []);
  const scratchGround = useMemo(() => new THREE.Vector3(), []);
  const scratchDir = useMemo(() => new THREE.Vector3(), []);
  const scratchMid = useMemo(() => new THREE.Vector3(), []);
  const scratchQuat = useMemo(() => new THREE.Quaternion(), []);
  const scratchInvQuat = useMemo(() => new THREE.Quaternion(), []);

  const planeTrails = useMemo(() => {
    return planes.map((p) => {
      const s = p.scale ?? (p.isJet ? 1.45 : 0.96);
      const makeWingTrail = () =>
        new WorldAirTrail({
          maxPoints: p.isJet ? 30 : 20,
          baseWidth: (p.isJet ? 0.22 : 0.12) * s,
          expandFactor: p.isJet ? 2.15 : 1.5,
          minStepDist: p.isJet ? 0.95 : 0.7,
          maxAge: p.isJet ? 2.9 : 1.65,
          teleportDist: 28,
          color: p.isJet ? "#f8fafc" : "#e2e8f0",
          opacity: p.isJet ? 0.38 : 0.24,
        });
      return [makeWingTrail(), makeWingTrail()] as const;
    });
  }, [planes]);

  // ONLY police helicopters own trailing light ribbons (port crimson-red + starboard electric-blue)
  const policeHeliTrails = useMemo(() => {
    return helicopters.map((h) => {
      if (!h.isPolice) return null;
      const redTrail = new WorldAirTrail({
        maxPoints: 26,
        baseWidth: 0.18,
        expandFactor: 1.95,
        minStepDist: 0.42,
        maxAge: 1.55,
        teleportDist: 22,
        color: "#ff2e4c",
        opacity: 0.76,
        additive: true,
        renderOrder: 8,
      });
      const blueTrail = new WorldAirTrail({
        maxPoints: 26,
        baseWidth: 0.18,
        expandFactor: 1.95,
        minStepDist: 0.42,
        maxAge: 1.55,
        teleportDist: 22,
        color: "#38bdf8",
        opacity: 0.76,
        additive: true,
        renderOrder: 8,
      });
      return [redTrail, blueTrail] as const;
    });
  }, [helicopters]);

  useEffect(() => {
    const jetColor = isNight ? "#cbd5e1" : "#f8fafc";
    const propColor = isNight ? "#94a3b8" : "#e2e8f0";
    const jetOpacity = isNight ? 0.22 : 0.38;
    const propOpacity = isNight ? 0.16 : 0.24;
    for (let i = 0; i < planes.length; i++) {
      const isJet = planes[i].isJet;
      planeTrails[i][0].setColorAndOpacity(isJet ? jetColor : propColor, isJet ? jetOpacity : propOpacity);
      planeTrails[i][1].setColorAndOpacity(isJet ? jetColor : propColor, isJet ? jetOpacity : propOpacity);
    }
    const heliLightOp = isNight ? 0.78 : 0.48;
    for (let i = 0; i < policeHeliTrails.length; i++) {
      const pair = policeHeliTrails[i];
      if (!pair) continue;
      pair[0].setColorAndOpacity("#ff2e4c", heliLightOp);
      pair[1].setColorAndOpacity("#38bdf8", heliLightOp);
    }
  }, [isNight, planes, planeTrails, policeHeliTrails]);

  useEffect(() => {
    return () => {
      for (let i = 0; i < planeTrails.length; i++) {
        planeTrails[i][0].dispose();
        planeTrails[i][1].dispose();
      }
      for (let i = 0; i < policeHeliTrails.length; i++) {
        const pair = policeHeliTrails[i];
        if (pair) {
          pair[0].dispose();
          pair[1].dispose();
        }
      }
    };
  }, [planeTrails, policeHeliTrails]);

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    const dt = 0.04;
    const gAir = 18.0;
    const runwayY = getObuasiTerrainHeight(18, -136);
    const liveHeat = heatRef.current;
    const liveStars = wantedStarsRef.current;
    const night = isNightRef.current;
    // Matches gameEngine.ts wanted star thresholds (1★: 10, 2★: 25, 3★: 45)
    const heatTier = (liveHeat >= 45 || liveStars >= 3) ? 3 : (liveHeat >= 25 || liveStars >= 2) ? 2 : (liveHeat >= 10 || liveStars >= 1) ? 1 : 0;

    const evalRunwayCycle = (
      p: PlaneDef,
      timeSec: number
    ): { x: number; y: number; z: number; yaw: number; pitch: number; bank: number; gearDown: boolean; landingLights: boolean; visible: boolean } => {
      const cycle = p.cycleSec || 56.0;
      const u = (((timeSec / cycle + (p.cyclePhase || 0)) % 1) + 1) % 1;
      const rwyZ = p.runwayZ ?? KOTOKA_MAIN_RWY_Z;
      const taxiZ = p.taxiZ ?? KOTOKA_TAXIWAY_Z;
      const xE = p.threshEastX ?? 58.0;
      const xW = p.threshWestX ?? -22.0;
      const planeScale = p.scale ?? 1.45;
      const planeRollY = runwayY + 0.06 + 0.68 * planeScale;
      const cruiseY = runwayY + (p.cruiseAlt ?? 80.0);
      const tdX = xE - 6.0;
      const rZ = (taxiZ - rwyZ) * 0.5;
      const cz = (rwyZ + taxiZ) * 0.5;
      const rX = Math.min(rZ * 0.88, 6.0);
      if (p.mode === "outside_cycle") {
        // Approach from East (0.00 - 0.24)
        if (u < 0.24) {
          const f = u / 0.24;
          const x = THREE.MathUtils.lerp(OFFMAP_BOUND_X, tdX, f);
          const descent = Math.pow(1 - f, 1.32);
          const y = planeRollY + (cruiseY - planeRollY) * descent;
          const flare = THREE.MathUtils.smoothstep(f, 0.82, 1.0);
          const pitch = THREE.MathUtils.lerp(0.065, -0.095, flare);
          return { x, y, z: rwyZ, yaw: -Math.PI / 2, pitch, bank: 0, gearDown: f > 0.42, landingLights: f > 0.28, visible: true };
        }
        // Rollout & brake (0.24 - 0.35)
        if (u < 0.35) {
          const f = (u - 0.24) / 0.11;
          const easeOut = 1 - Math.pow(1 - f, 1.75);
          const x = THREE.MathUtils.lerp(tdX, xW, easeOut);
          const pitch = -0.095 * Math.max(0, 1 - f * 3.8);
          return { x, y: planeRollY, z: rwyZ, yaw: -Math.PI / 2, pitch, bank: 0, gearDown: true, landingLights: true, visible: true };
        }
        // West U-turn to taxiway (0.35 - 0.40)
        if (u < 0.40) {
          const f = (u - 0.35) / 0.05;
          const theta = f * Math.PI;
          const x = xW - Math.sin(theta) * rX;
          const z = cz - Math.cos(theta) * rZ;
          const dx = -Math.cos(theta) * rX;
          const dz = Math.sin(theta) * rZ;
          return { x, y: planeRollY, z, yaw: Math.atan2(dx, dz), pitch: 0, bank: 0, gearDown: true, landingLights: true, visible: true };
        }
        // Taxi East (0.40 - 0.52)
        if (u < 0.52) {
          const f = (u - 0.40) / 0.12;
          const s = f * f * (3 - 2 * f);
          const x = THREE.MathUtils.lerp(xW, xE, s);
          return { x, y: planeRollY, z: taxiZ, yaw: Math.PI / 2, pitch: 0, bank: 0, gearDown: true, landingLights: true, visible: true };
        }
        // East U-turn back to runway threshold (0.52 - 0.57)
        if (u < 0.57) {
          const f = (u - 0.52) / 0.05;
          const theta = f * Math.PI;
          const x = xE + Math.sin(theta) * rX;
          const z = cz + Math.cos(theta) * rZ;
          const dx = Math.cos(theta) * rX;
          const dz = -Math.sin(theta) * rZ;
          return { x, y: planeRollY, z, yaw: Math.atan2(dx, dz), pitch: 0, bank: 0, gearDown: true, landingLights: true, visible: true };
        }
        // Brief hold-short lineup (0.57 - 0.60)
        if (u < 0.60) {
          return { x: xE, y: planeRollY, z: rwyZ, yaw: -Math.PI / 2, pitch: 0, bank: 0, gearDown: true, landingLights: true, visible: true };
        }
        // Takeoff roll & rotation (0.60 - 0.70)
        if (u < 0.70) {
          const f = (u - 0.60) / 0.10;
          const accel = f * f;
          const x = THREE.MathUtils.lerp(xE, xW + 4.0, accel);
          const rotFrac = THREE.MathUtils.smoothstep(f, 0.70, 1.0);
          const y = planeRollY + rotFrac * rotFrac * 3.8;
          const pitch = -0.22 * rotFrac;
          return { x, y, z: rwyZ, yaw: -Math.PI / 2, pitch, bank: 0, gearDown: true, landingLights: true, visible: true };
        }
        // Climb-out West off-map (0.70 - 1.00)
        const f = (u - 0.70) / 0.30;
        const x = THREE.MathUtils.lerp(xW + 4.0, -OFFMAP_BOUND_X, f);
        const climb = Math.pow(f, 1.18);
        const y = planeRollY + 3.8 + (cruiseY + 6.0 - (planeRollY + 3.8)) * climb;
        const pitch = THREE.MathUtils.lerp(-0.22, -0.10, f);
        return { x, y, z: rwyZ, yaw: -Math.PI / 2, pitch, bank: 0, gearDown: f < 0.12, landingLights: f < 0.35, visible: true };
      }
      if (p.mode === "outside_arrival") {
        if (u < 0.28) {
          const f = u / 0.28;
          const x = THREE.MathUtils.lerp(OFFMAP_BOUND_X, tdX, f);
          const y = planeRollY + (cruiseY - planeRollY) * Math.pow(1 - f, 1.3);
          const flare = THREE.MathUtils.smoothstep(f, 0.85, 1.0);
          const pitch = THREE.MathUtils.lerp(0.06, -0.09, flare);
          return { x, y, z: rwyZ, yaw: -Math.PI / 2, pitch, bank: 0, gearDown: f > 0.42, landingLights: f > 0.28, visible: true };
        }
        if (u < 0.38) {
          const f = (u - 0.28) / 0.10;
          const easeOut = 1 - Math.pow(1 - f, 1.8);
          const x = THREE.MathUtils.lerp(tdX, xW, easeOut);
          const pitch = -0.09 * Math.max(0, 1 - f * 4.0);
          return { x, y: planeRollY, z: rwyZ, yaw: -Math.PI / 2, pitch, bank: 0, gearDown: true, landingLights: true, visible: true };
        }
        if (u < 0.43) {
          const f = (u - 0.38) / 0.05;
          const s = f * f * (3 - 2 * f);
          const x = xW - f * 6.0;
          const z = THREE.MathUtils.lerp(rwyZ, taxiZ, s);
          const dx = -6.0;
          const dz = (taxiZ - rwyZ) * 6 * f * (1 - f);
          return { x, y: planeRollY, z, yaw: Math.atan2(dx, dz), pitch: 0, bank: 0, gearDown: true, landingLights: true, visible: true };
        }
        if (u < 0.48) {
          const f = (u - 0.43) / 0.05;
          const x = THREE.MathUtils.lerp(xW - 6.0, xW - 14.0, f * f * (3 - 2 * f));
          return { x, y: planeRollY, z: taxiZ, yaw: -Math.PI / 2, pitch: 0, bank: 0, gearDown: true, landingLights: true, visible: true };
        }
        return { x: OFFMAP_BOUND_X, y: cruiseY, z: rwyZ, yaw: -Math.PI / 2, pitch: 0.06, bank: 0, gearDown: false, landingLights: false, visible: false };
      }
      // outside_departure (clears completely inside [0.00, 0.48])
      if (u < 0.08) {
        const f = u / 0.08;
        const s = f * f * (3 - 2 * f);
        const x = xE + (1 - f) * 6.0;
        const z = THREE.MathUtils.lerp(taxiZ, rwyZ, s);
        const dx = -6.0;
        const dz = (rwyZ - taxiZ) * 6 * f * (1 - f);
        return { x, y: planeRollY, z, yaw: Math.atan2(dx, dz), pitch: 0, bank: 0, gearDown: true, landingLights: true, visible: true };
      }
      if (u < 0.13) {
        return { x: xE, y: planeRollY, z: rwyZ, yaw: -Math.PI / 2, pitch: 0, bank: 0, gearDown: true, landingLights: true, visible: true };
      }
      if (u < 0.25) {
        const f = (u - 0.13) / 0.12;
        const accel = f * f;
        const x = THREE.MathUtils.lerp(xE, xW, accel);
        const rotFrac = THREE.MathUtils.smoothstep(f, 0.72, 1.0);
        const y = planeRollY + rotFrac * rotFrac * 3.6;
        const pitch = -0.23 * rotFrac;
        return { x, y, z: rwyZ, yaw: -Math.PI / 2, pitch, bank: 0, gearDown: true, landingLights: true, visible: true };
      }
      if (u < 0.48) {
        const f = (u - 0.25) / 0.23;
        const x = THREE.MathUtils.lerp(xW, -OFFMAP_BOUND_X, f);
        const y = planeRollY + 3.6 + (cruiseY - (planeRollY + 3.6)) * Math.pow(f, 1.15);
        const pitch = THREE.MathUtils.lerp(-0.23, -0.10, f);
        return { x, y, z: rwyZ, yaw: -Math.PI / 2, pitch, bank: 0, gearDown: f < 0.14, landingLights: f < 0.35, visible: true };
      }
      return { x: -OFFMAP_BOUND_X, y: cruiseY, z: rwyZ, yaw: -Math.PI / 2, pitch: 0, bank: 0, gearDown: false, landingLights: false, visible: false };
    };

    const evalOrbitPos = (p: PlaneDef, ang: number): [number, number, number] => {
      const x = (p.cx ?? 0) + Math.cos(ang) * (p.rx ?? 140);
      const z = (p.cz ?? 0) + Math.sin(ang) * (p.rz ?? 110);
      const y = (p.baseY ?? 48) + Math.sin(ang * 2.0 + (p.phase ?? 0)) * (p.ampY ?? 2.8);
      const minClear = p.isJet ? 22.0 : 16.0;
      const floorY = getObuasiTerrainHeight(x, z) + minClear;
      return [x, Math.max(y, floorY), z];
    };

    const strobePhase = (t * 1.25) % 1;
    const strobeBlink = strobePhase < 0.07 || (strobePhase > 0.13 && strobePhase < 0.20);
    const beaconBlink = ((t * 0.92) % 1) < 0.16;
    const policeRedOn = Math.floor(t * 8.0) % 2 === 0;

    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      const grp = planeRefs.current[i];
      if (!grp) continue;
      let planeAirborne = true;
      let planeVisible = true;
      let showLandingLights = false;
      if (p.mode !== "orbit") {
        const st = evalRunwayCycle(p, t);
        grp.visible = st.visible;
        planeVisible = st.visible;
        planeAirborne = st.visible && st.y - runwayY > 2.6;
        showLandingLights = st.visible && st.landingLights;
        if (st.visible) {
          grp.position.set(st.x, st.y, st.z);
          grp.rotation.order = "YXZ";
          grp.rotation.set(st.pitch, st.yaw, st.bank);
        }
        const gear = planeGearRefs.current[i];
        if (gear) gear.visible = st.gearDown;
      } else {
        grp.visible = true;
        const speed = p.speed ?? 0.08;
        const dir = p.dir ?? 1;
        const phase = p.phase ?? 0;
        const angPrev = phase + (t - dt) * speed * dir;
        const ang = phase + t * speed * dir;
        const angNext = phase + (t + dt) * speed * dir;
        const [xp, yp, zp] = evalOrbitPos(p, angPrev);
        const [x, y, z] = evalOrbitPos(p, ang);
        const [xn, yn, zn] = evalOrbitPos(p, angNext);
        const dx = xn - xp;
        const dy = yn - yp;
        const dz = zn - zp;
        const horizDist = Math.hypot(dx, dz) || 1;
        const horizSpeed = horizDist / (2 * dt);
        const yawPrev = Math.atan2(x - xp, z - zp);
        const yaw = Math.atan2(xn - x, zn - z);
        let dYaw = yaw - yawPrev;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        const omega = dYaw / dt;
        const pitch = -Math.atan2(dy, horizDist);
        const bank = THREE.MathUtils.clamp(-Math.atan2(horizSpeed * omega, gAir), -0.52, 0.52);
        grp.position.set(x, y, z);
        grp.rotation.order = "YXZ";
        grp.rotation.set(pitch, yaw, bank);
        const gear = planeGearRefs.current[i];
        if (gear) gear.visible = !p.isJet;
      }
      const landingGrp = planeLandingRefs.current[i];
      if (landingGrp) landingGrp.visible = showLandingLights;

      const [trailL, trailR] = planeTrails[i];
      if (!planeVisible) {
        trailL.reset();
        trailR.reset();
      } else {
        const s = p.scale ?? (p.isJet ? 1.45 : 0.96);
        scratchRight.set(1, 0, 0).applyQuaternion(grp.quaternion);
        scratchUp.set(0, 1, 0).applyQuaternion(grp.quaternion);
        scratchEmitter.set(2.78 * s, 0.22 * s, -0.44 * s).applyQuaternion(grp.quaternion).add(grp.position);
        trailL.update(planeAirborne, scratchEmitter.x, scratchEmitter.y, scratchEmitter.z, scratchRight.x, scratchRight.y, scratchRight.z, scratchUp.x, scratchUp.y, scratchUp.z, t);
        scratchEmitter.set(-2.78 * s, 0.22 * s, -0.44 * s).applyQuaternion(grp.quaternion).add(grp.position);
        trailR.update(planeAirborne, scratchEmitter.x, scratchEmitter.y, scratchEmitter.z, scratchRight.x, scratchRight.y, scratchRight.z, scratchUp.x, scratchUp.y, scratchUp.z, t);
      }

      scratchInvQuat.copy(grp.quaternion).invert().multiply(camera.quaternion);
      const strobeGrp = planeStrobeRefs.current[i];
      if (strobeGrp) {
        strobeGrp.visible = strobeBlink && planeVisible;
        if (strobeGrp.visible) strobeGrp.children.forEach((c) => { if (c.userData?.halo) c.quaternion.copy(scratchInvQuat); });
      }
      const beaconGrp = planeBeaconRefs.current[i];
      if (beaconGrp) {
        beaconGrp.visible = beaconBlink && planeVisible;
      }
      const navHaloGrp = planeNavHaloRefs.current[i];
      if (navHaloGrp) {
        navHaloGrp.visible = planeVisible;
        for (let k = 0; k < navHaloGrp.children.length; k++) {
          navHaloGrp.children[k].quaternion.copy(scratchInvQuat);
        }
      }
      const prop = planePropRefs.current[i];
      if (prop) { prop.rotation.z = t * 40; }
    }

    for (let i = 0; i < helicopters.length; i++) {
      const h = helicopters[i];
      const grp = heliRefs.current[i];
      const beamMesh = heliBeamRefs.current[i];
      const poolMesh = heliPoolRefs.current[i];
      const trailPair = policeHeliTrails[i];
      if (!grp) continue;

      // STRICT HEAT GATING: police pursuit choppers + trailing lights + searchlights ONLY exist when heat >= minHeatTier
      const activeByHeat = h.isPolice ? heatTier >= (h.minHeatTier ?? 1) : true;
      if (!activeByHeat) {
        grp.visible = false;
        if (beamMesh) beamMesh.visible = false;
        if (poolMesh) poolMesh.visible = false;
        if (trailPair) {
          trailPair[0].reset();
          trailPair[1].reset();
        }
        continue;
      }
      grp.visible = true;

      const isUrgent = Boolean(h.isPolice && heatTier >= 2);
      const speedMult = isUrgent ? 1.18 : 1.0;
      const radiusScale = isUrgent ? 0.84 : 1.0;
      const warpAngle = (timeVal: number) => {
        const raw = h.phase + timeVal * h.speed * speedMult;
        if (!h.hoverCycles) return raw;
        const hc = h.hoverCycles;
        return raw - (0.34 / hc) * Math.sin(raw * hc);
      };
      const up = warpAngle(t - dt);
      const u = warpAngle(t);
      const un = warpAngle(t + dt);
      const evalHeliPos = (ang: number): [number, number, number] => {
        const rx = h.rx * radiusScale;
        const rz = h.rz * radiusScale;
        const x = h.cx + Math.cos(ang) * rx;
        const z = h.figureEight ? h.cz + Math.sin(ang * 2) * rz * 0.68 : h.cz + Math.sin(ang) * rz;
        const y = h.baseY + Math.sin(ang * 1.5 + h.phase) * 1.45 + Math.sin(t * 2.1 + i) * 0.16;
        const floorY = getObuasiTerrainHeight(x, z) + 12.5;
        return [x, Math.max(y, floorY), z];
      };
      const [xp, yp, zp] = evalHeliPos(up);
      const [x, y, z] = evalHeliPos(u);
      const [xn, yn, zn] = evalHeliPos(un);
      const horizDist = Math.hypot(xn - xp, zn - zp) || 0.001;
      const horizSpeed = horizDist / (2 * dt);
      const yawPrev = Math.atan2(x - xp, z - zp);
      const yaw = Math.atan2(xn - x, zn - z);
      let dYaw = yaw - yawPrev;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const omega = dYaw / dt;
      const pitch = THREE.MathUtils.clamp(horizSpeed * 0.015, 0.02, 0.22) - Math.atan2(yn - yp, Math.max(0.5, horizDist)) * 0.30;
      const bank = THREE.MathUtils.clamp(-Math.atan2(horizSpeed * omega, 16.0), -0.34, 0.34);
      grp.position.set(x, y, z);
      grp.rotation.order = "YXZ";
      grp.rotation.set(pitch, yaw, bank);
      grp.updateMatrixWorld(false);
      scratchInvQuat.copy(grp.quaternion).invert().multiply(camera.quaternion);

      const mainR = heliMainRotorRefs.current[i];
      if (mainR) mainR.rotation.y = t * 32 + i;
      const tailR = heliTailRotorRefs.current[i];
      if (tailR) tailR.rotation.x = t * 42 + i;

      // Tail white double-flash anti-collision strobe + halo
      const tailPhase = (t * 1.3 + i * 0.37) % 1;
      const tailOn = tailPhase < 0.08 || (tailPhase > 0.14 && tailPhase < 0.21);
      const tailGrp = heliTailStrobeRefs.current[i];
      if (tailGrp) {
        tailGrp.visible = tailOn;
        if (tailOn && tailGrp.children[1]) tailGrp.children[1].quaternion.copy(scratchInvQuat);
      }

      // Billboard nav light halos
      const navHaloGrp = heliNavHaloRefs.current[i];
      if (navHaloGrp) {
        navHaloGrp.visible = night || Boolean(h.isPolice);
        for (let k = 0; k < navHaloGrp.children.length; k++) {
          navHaloGrp.children[k].quaternion.copy(scratchInvQuat);
        }
      }

      if (h.isPolice) {
        // Police alternating roof & belly strobes + additive halos (ONLY active with heat)
        const redGrp = heliRedStrobeRefs.current[i];
        const blueGrp = heliBlueStrobeRefs.current[i];
        if (redGrp) {
          redGrp.visible = policeRedOn;
          if (policeRedOn && redGrp.children[1]) redGrp.children[1].quaternion.copy(scratchInvQuat);
        }
        if (blueGrp) {
          blueGrp.visible = !policeRedOn;
          if (!policeRedOn && blueGrp.children[1]) blueGrp.children[1].quaternion.copy(scratchInvQuat);
        }

        // World-space gimbal-locked volumetric searchlight cone + terrain-hugging ground pool
        const gimbal = heliGimbalRefs.current[i];
        scratchSource.set(0, -0.24 * 1.15, 1.05 * 1.15).applyQuaternion(grp.quaternion).add(grp.position);
        const fwdX = Math.sin(yaw);
        const fwdZ = Math.cos(yaw);
        const rightX = -fwdZ;
        const rightZ = fwdX;
        const leadDist = 9.0 + Math.sin(t * 0.72 + i * 1.4) * 3.8;
        const lateralSweep = Math.sin(t * 1.18 + i * 2.1) * 7.5;
        const gx = x + fwdX * leadDist + rightX * lateralSweep;
        const gz = z + fwdZ * leadDist + rightZ * lateralSweep;
        const gy = getObuasiTerrainHeight(gx, gz) + 0.28;
        scratchGround.set(gx, gy, gz);
        if (gimbal) gimbal.lookAt(scratchGround);

        scratchDir.subVectors(scratchSource, scratchGround);
        const beamLen = Math.max(2.0, scratchDir.length());
        const vertH = Math.max(1.0, scratchSource.y - gy);
        const cosTheta = THREE.MathUtils.clamp(vertH / beamLen, 0.35, 1.0);
        const secTheta = 1.0 / cosTheta;
        const spotRadius = Math.max(2.4, beamLen * HELI_BEAM_TAN_HALF);
        scratchDir.divideScalar(beamLen);
        scratchMid.addVectors(scratchSource, scratchGround).multiplyScalar(0.5);
        scratchQuat.setFromUnitVectors(AIR_UP_AXIS, scratchDir);

        if (beamMesh) {
          beamMesh.visible = true;
          beamMesh.position.copy(scratchMid);
          beamMesh.quaternion.copy(scratchQuat);
          beamMesh.scale.set(spotRadius, beamLen, spotRadius);
        }
        if (poolMesh) {
          poolMesh.visible = true;
          poolMesh.position.set(gx, gy, gz);
          poolMesh.rotation.y = Math.atan2(gx - scratchSource.x, gz - scratchSource.z);
          const minorDiam = spotRadius * 2.2;
          const majorDiam = minorDiam * Math.min(2.4, secTheta);
          poolMesh.scale.set(minorDiam, 1, majorDiam);
        }

        // Additive glowing red/blue trailing light ribbons emitted straight from tail stabilizer tips
        if (trailPair) {
          const baseOp = night ? 0.78 : 0.48;
          trailPair[0].setColorAndOpacity("#ff2e4c", baseOp * (policeRedOn ? 1.0 : 0.45));
          trailPair[1].setColorAndOpacity("#38bdf8", baseOp * (policeRedOn ? 0.45 : 1.0));
          scratchRight.set(1, 0, 0).applyQuaternion(grp.quaternion);
          scratchUp.set(0, 1, 0).applyQuaternion(grp.quaternion);
          // Port (+X in +Z-forward frame) = red trail, Starboard (-X) = blue trail
          scratchEmitter.set(0.62 * 1.15, 0.44 * 1.15, -1.78 * 1.15).applyQuaternion(grp.quaternion).add(grp.position);
          trailPair[0].update(horizSpeed > 0.8, scratchEmitter.x, scratchEmitter.y, scratchEmitter.z, scratchRight.x, scratchRight.y, scratchRight.z, scratchUp.x, scratchUp.y, scratchUp.z, t);
          scratchEmitter.set(-0.62 * 1.15, 0.44 * 1.15, -1.78 * 1.15).applyQuaternion(grp.quaternion).add(grp.position);
          trailPair[1].update(horizSpeed > 0.8, scratchEmitter.x, scratchEmitter.y, scratchEmitter.z, scratchRight.x, scratchRight.y, scratchRight.z, scratchUp.x, scratchUp.y, scratchUp.z, t);
        }
      } else {
        if (beamMesh) beamMesh.visible = false;
        if (poolMesh) poolMesh.visible = false;
      }
    }
  });

  return (
    <group name="empire-air-traffic">
      {planes.map((p, idx) => {
        const s = p.scale ?? (p.isJet ? 1.45 : 0.96);
        return (
          <group key={`plane-${idx}`} scale={[s, s, s]} ref={(el) => { planeRefs.current[idx] = el; }}>
            {/* Tapered fuselage, rounded nosecone & tailcone (+Z forward) */}
            <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.42, 0.44, 4.6, 12]} />
              <meshStandardMaterial color={p.bodyColor} roughness={0.32} metalness={0.28} />
            </mesh>
            <mesh position={[0, -0.02, 2.74]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.12, 0.42, 0.92, 10]} />
              <meshStandardMaterial color={p.bodyColor} roughness={0.30} metalness={0.28} />
            </mesh>
            <mesh position={[0, 0.08, -2.72]} rotation={[-Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.14, 0.44, 0.96, 10]} />
              <meshStandardMaterial color={p.bodyColor} roughness={0.34} metalness={0.28} />
            </mesh>
            {/* Cockpit windshield & livery cheatline */}
            <Block p={[0, 0.24, 2.26]} s={[0.64, 0.24, 0.48]} r={[0.25, 0, 0]} c="#0f172a" />
            <Block p={[0, 0.06, 0.0]} s={[0.90, 0.14, 4.1]} c={p.accentColor} />
            {/* Cabin passenger window band */}
            <Block p={[0, 0.20, 0.05]} s={[0.89, 0.08, 3.35]} c={isNight ? "#fef08a" : "#1e293b"} e={isNight ? "#fde047" : undefined} ei={isNight ? 1.4 : 0} />
            {/* Swept main wings with subtle dihedral */}
            <Block p={[-1.48, 0.02, 0.0]} s={[2.86, 0.11, 1.04]} r={[0, 0.24, -0.05]} c="#e2e8f0" />
            <Block p={[1.48, 0.02, 0.0]} s={[2.86, 0.11, 1.04]} r={[0, -0.24, 0.05]} c="#e2e8f0" />
            {/* Upturned winglets */}
            <Block p={[-2.80, 0.26, -0.34]} s={[0.09, 0.56, 0.36]} r={[0, 0.24, -0.18]} c={p.accentColor} />
            <Block p={[2.80, 0.26, -0.34]} s={[0.09, 0.56, 0.36]} r={[0, -0.24, 0.18]} c={p.accentColor} />
            {/* Horizontal & vertical tail stabilizers */}
            <Block p={[-0.68, 0.16, -2.38]} s={[1.32, 0.09, 0.54]} r={[0, 0.26, 0]} c="#cbd5e1" />
            <Block p={[0.68, 0.16, -2.38]} s={[1.32, 0.09, 0.54]} r={[0, -0.26, 0]} c="#cbd5e1" />
            <Block p={[0, 0.88, -2.32]} s={[0.14, 1.44, 0.96]} r={[-0.24, 0, 0]} c={p.accentColor} />
            <Block p={[0, 1.08, -2.42]} s={[0.16, 0.28, 0.68]} r={[-0.24, 0, 0]} c="#facc15" />

            {p.isJet ? (
              <>
                {/* Under-wing turbofan engine nacelles + exhaust glow */}
                <mesh position={[-1.18, -0.28, 0.32]} rotation={[Math.PI / 2, 0, 0]} material={airShared.engineMat}>
                  <cylinderGeometry args={[0.23, 0.21, 1.18, 12]} />
                </mesh>
                <mesh position={[1.18, -0.28, 0.32]} rotation={[Math.PI / 2, 0, 0]} material={airShared.engineMat}>
                  <cylinderGeometry args={[0.23, 0.21, 1.18, 12]} />
                </mesh>
                <mesh position={[-1.18, -0.28, -0.28]} material={airShared.exhaustGlowMat}>
                  <boxGeometry args={[0.22, 0.22, 0.08]} />
                </mesh>
                <mesh position={[1.18, -0.28, -0.28]} material={airShared.exhaustGlowMat}>
                  <boxGeometry args={[0.22, 0.22, 0.08]} />
                </mesh>
                {/* Retractable tricycle landing gear */}
                <group ref={(el) => { planeGearRefs.current[idx] = el; }}>
                  <Block p={[0, -0.44, 1.78]} s={[0.10, 0.38, 0.10]} c="#64748b" />
                  <Block p={[0, -0.60, 1.78]} s={[0.20, 0.18, 0.20]} c="#0f172a" />
                  <Block p={[-0.70, -0.44, -0.15]} s={[0.12, 0.40, 0.12]} c="#64748b" />
                  <Block p={[0.70, -0.44, -0.15]} s={[0.12, 0.40, 0.12]} c="#64748b" />
                  <Block p={[-0.70, -0.60, -0.15]} s={[0.26, 0.20, 0.30]} c="#0f172a" />
                  <Block p={[0.70, -0.60, -0.15]} s={[0.26, 0.20, 0.30]} c="#0f172a" />
                </group>
                {/* Dual approach/taxi landing lights + volumetric cones */}
                <group ref={(el) => { planeLandingRefs.current[idx] = el; }} visible={false}>
                  <mesh position={[0, -0.34, 2.02]}>
                    <boxGeometry args={[0.20, 0.14, 0.14]} />
                    <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={isNight ? 3.5 : 1.6} />
                  </mesh>
                  {isNight && (
                    <mesh position={[0, -0.36, 2.12]} rotation={[0.14, 0, 0]} geometry={airShared.landingConeGeo} material={airShared.landingConeMat} raycast={() => null} />
                  )}
                </group>
              </>
            ) : (
              <>
                {/* Spinning nose propeller + blur disc */}
                <group position={[0, -0.02, 3.24]} ref={(el) => { planePropRefs.current[idx] = el; }}>
                  <mesh material={airShared.bladeMat}><boxGeometry args={[1.65, 0.12, 0.06]} /></mesh>
                  <mesh material={airShared.bladeMat}><boxGeometry args={[0.12, 1.65, 0.06]} /></mesh>
                  <mesh geometry={airShared.propBlurGeo} material={airShared.propBlurMat} raycast={() => null} />
                </group>
                {/* Fixed bush-plane gear */}
                <group ref={(el) => { planeGearRefs.current[idx] = el; }}>
                  <Block p={[0, -0.44, 1.65]} s={[0.09, 0.34, 0.09]} c="#64748b" />
                  <Block p={[-0.62, -0.42, -0.12]} s={[0.09, 0.36, 0.09]} c="#64748b" />
                  <Block p={[0.62, -0.42, -0.12]} s={[0.09, 0.36, 0.09]} c="#64748b" />
                </group>
              </>
            )}

            {/* CORRECTED FAA Navigation Lights (+Z forward => +X is PORT/RED, -X is STARBOARD/GREEN) */}
            <mesh position={[2.80, 0.06, -0.32]} material={airShared.navRedMat}><boxGeometry args={[0.16, 0.16, 0.16]} /></mesh>
            <mesh position={[-2.80, 0.06, -0.32]} material={airShared.navGreenMat}><boxGeometry args={[0.16, 0.16, 0.16]} /></mesh>
            <group ref={(el) => { planeNavHaloRefs.current[idx] = el; }}>
              <mesh position={[2.80, 0.06, -0.32]} geometry={airShared.haloGeo} material={airShared.haloRedMat} scale={[1.15, 1.15, 1]} raycast={() => null} />
              <mesh position={[-2.80, 0.06, -0.32]} geometry={airShared.haloGeo} material={airShared.haloGreenMat} scale={[1.15, 1.15, 1]} raycast={() => null} />
            </group>

            {/* Double-flash white wingtip + tail strobes */}
            <group ref={(el) => { planeStrobeRefs.current[idx] = el; }}>
              <mesh position={[0, 1.60, -2.56]} material={airShared.strobeWhiteMat}><boxGeometry args={[0.18, 0.18, 0.18]} /></mesh>
              <mesh position={[0, 1.60, -2.56]} geometry={airShared.haloGeo} material={airShared.haloWhiteMat} scale={[1.55, 1.55, 1]} userData={{ halo: true }} raycast={() => null} />
            </group>

            {/* Dorsal + belly red anti-collision beacons */}
            <group ref={(el) => { planeBeaconRefs.current[idx] = el; }}>
              <mesh position={[0, 0.48, 0.25]} material={airShared.beaconRedMat}><sphereGeometry args={[0.11, 6, 6]} /></mesh>
              <mesh position={[0, -0.46, 0.25]} material={airShared.beaconRedMat}><sphereGeometry args={[0.11, 6, 6]} /></mesh>
            </group>
          </group>
        );
      })}

      {helicopters.map((h, idx) => (
        <React.Fragment key={`heli-unit-${idx}`}>
          <group scale={[1.15, 1.15, 1.15]} ref={(el) => { heliRefs.current[idx] = el; }} visible={!h.isPolice}>
            {/* Streamlined fuselage pod + tapered tailboom (+Z forward) */}
            <mesh position={[0, 0.28, 0.22]} scale={[0.62, 0.48, 1.15]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color={h.bodyColor} roughness={0.34} metalness={0.36} />
            </mesh>
            <mesh position={[0, 0.34, 0.92]} scale={[0.50, 0.34, 0.56]} material={airShared.canopyMat}>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
            <Block p={[0, 0.30, -0.05]} s={[1.16, 0.18, 1.32]} c={h.stripeColor} />
            {/* Twin turbine exhaust cowlings */}
            <Block p={[-0.24, 0.68, -0.08]} s={[0.26, 0.22, 0.88]} c="#334155" />
            <Block p={[0.24, 0.68, -0.08]} s={[0.26, 0.22, 0.88]} c="#334155" />
            {/* Tapered tailboom, swept horizontal stabilizers & vertical fin */}
            <mesh position={[0, 0.40, -1.55]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.11, 0.22, 2.0, 8]} />
              <meshStandardMaterial color={h.bodyColor} roughness={0.36} metalness={0.34} />
            </mesh>
            <Block p={[0, 0.42, -1.78]} s={[1.24, 0.06, 0.30]} c="#334155" />
            <Block p={[0.62, 0.44, -1.78]} s={[0.07, 0.28, 0.32]} c={h.stripeColor} />
            <Block p={[-0.62, 0.44, -1.78]} s={[0.07, 0.28, 0.32]} c={h.stripeColor} />
            <Block p={[0, 0.72, -2.48]} s={[0.12, 0.78, 0.44]} r={[-0.22, 0, 0]} c={h.stripeColor} />
            {/* Landing skids & cross-tubes */}
            <mesh position={[-0.58, -0.28, 0.15]} material={airShared.skidMat}><boxGeometry args={[0.10, 0.09, 2.18]} /></mesh>
            <mesh position={[0.58, -0.28, 0.15]} material={airShared.skidMat}><boxGeometry args={[0.10, 0.09, 2.18]} /></mesh>
            <mesh position={[-0.45, -0.08, 0.62]} rotation={[0, 0, -0.26]} material={airShared.skidMat}><boxGeometry args={[0.08, 0.38, 0.08]} /></mesh>
            <mesh position={[0.45, -0.08, 0.62]} rotation={[0, 0, 0.26]} material={airShared.skidMat}><boxGeometry args={[0.08, 0.38, 0.08]} /></mesh>
            <mesh position={[-0.45, -0.08, -0.34]} rotation={[0, 0, -0.26]} material={airShared.skidMat}><boxGeometry args={[0.08, 0.38, 0.08]} /></mesh>
            <mesh position={[0.45, -0.08, -0.34]} rotation={[0, 0, 0.26]} material={airShared.skidMat}><boxGeometry args={[0.08, 0.38, 0.08]} /></mesh>
            {/* 4-blade main rotor + hub + blur disc */}
            <group position={[0, 0.96, 0.12]} ref={(el) => { heliMainRotorRefs.current[idx] = el; }}>
              <mesh position={[0, -0.10, 0]} material={airShared.bladeMat}><boxGeometry args={[0.18, 0.24, 0.18]} /></mesh>
              <mesh material={airShared.bladeMat}><boxGeometry args={[4.65, 0.05, 0.18]} /></mesh>
              <mesh material={airShared.bladeMat}><boxGeometry args={[0.18, 0.05, 4.65]} /></mesh>
              <mesh position={[0, 0.01, 0]} geometry={airShared.rotorBlurGeo} material={airShared.rotorBlurMat} raycast={() => null} />
            </group>
            {/* Crossed 4-blade spinning tail rotor + blur disc */}
            <group position={[0.16, 0.78, -2.50]} ref={(el) => { heliTailRotorRefs.current[idx] = el; }}>
              <mesh material={airShared.bladeMat}><boxGeometry args={[0.05, 0.86, 0.08]} /></mesh>
              <mesh material={airShared.bladeMat}><boxGeometry args={[0.05, 0.08, 0.86]} /></mesh>
              <mesh geometry={airShared.tailRotorBlurGeo} material={airShared.tailRotorBlurMat} raycast={() => null} />
            </group>
            {/* CORRECTED FAA Nav Lights (+Z forward => +X is PORT/RED, -X is STARBOARD/GREEN) */}
            <mesh position={[0.64, 0.20, 0.22]} material={airShared.navRedMat}><sphereGeometry args={[0.09, 6, 6]} /></mesh>
            <mesh position={[-0.64, 0.20, 0.22]} material={airShared.navGreenMat}><sphereGeometry args={[0.09, 6, 6]} /></mesh>
            <group ref={(el) => { heliNavHaloRefs.current[idx] = el; }}>
              <mesh position={[0.64, 0.20, 0.22]} geometry={airShared.haloGeo} material={airShared.haloRedMat} scale={[0.85, 0.85, 1]} raycast={() => null} />
              <mesh position={[-0.64, 0.20, 0.22]} geometry={airShared.haloGeo} material={airShared.haloGreenMat} scale={[0.85, 0.85, 1]} raycast={() => null} />
            </group>
            {/* White double-flash tail fin anti-collision strobe + halo */}
            <group ref={(el) => { heliTailStrobeRefs.current[idx] = el; }}>
              <mesh position={[0, 1.14, -2.62]} material={airShared.strobeWhiteMat}><boxGeometry args={[0.14, 0.14, 0.14]} /></mesh>
              <mesh position={[0, 1.14, -2.62]} geometry={airShared.haloGeo} material={airShared.haloWhiteMat} scale={[1.3, 1.3, 1]} raycast={() => null} />
            </group>
            {/* Belly aviation red beacon */}
            <mesh position={[0, -0.22, 0.26]} material={airShared.beaconRedMat}><sphereGeometry args={[0.09, 6, 6]} /></mesh>

            {h.isPolice && (
              <>
                {/* Heat-gated roof & tail stabilizer red/blue emitters + halos */}
                <mesh position={[0.62, 0.44, -1.78]} material={airShared.policeRedMat}><boxGeometry args={[0.10, 0.10, 0.10]} /></mesh>
                <mesh position={[-0.62, 0.44, -1.78]} material={airShared.policeBlueMat}><boxGeometry args={[0.10, 0.10, 0.10]} /></mesh>
                <group ref={(el) => { heliRedStrobeRefs.current[idx] = el; }} visible={false}>
                  <mesh position={[0.34, 0.72, -0.58]} material={airShared.policeRedMat}><boxGeometry args={[0.24, 0.13, 0.22]} /></mesh>
                  <mesh position={[0.34, 0.72, -0.58]} geometry={airShared.haloGeo} material={airShared.haloRedMat} scale={[2.1, 2.1, 1]} raycast={() => null} />
                </group>
                <group ref={(el) => { heliBlueStrobeRefs.current[idx] = el; }} visible={false}>
                  <mesh position={[-0.34, 0.72, -0.58]} material={airShared.policeBlueMat}><boxGeometry args={[0.24, 0.13, 0.22]} /></mesh>
                  <mesh position={[-0.34, 0.72, -0.58]} geometry={airShared.haloGeo} material={airShared.haloBlueMat} scale={[2.1, 2.1, 1]} raycast={() => null} />
                </group>
                {/* Under-nose tracking searchlight gimbal */}
                <group position={[0, -0.24, 1.05]} ref={(el) => { heliGimbalRefs.current[idx] = el; }}>
                  <Block p={[0, 0, 0]} s={[0.24, 0.20, 0.24]} c="#0f172a" />
                  <Block p={[0, 0, 0.12]} s={[0.16, 0.16, 0.05]} c="#fef08a" e="#fef08a" ei={3.0} />
                </group>
              </>
            )}
          </group>
          {/* World-space volumetric searchlight beam & terrain-hugging ground pool (police/heat only) */}
          {h.isPolice && (
            <>
              <mesh ref={(el) => { heliBeamRefs.current[idx] = el; }} geometry={airShared.searchlightGeo} material={airShared.searchlightMat} visible={false} frustumCulled={false} raycast={() => null} />
              <mesh ref={(el) => { heliPoolRefs.current[idx] = el; }} geometry={airShared.groundPoolGeo} material={airShared.groundPoolMat} visible={false} frustumCulled={false} raycast={() => null} />
            </>
          )}
        </React.Fragment>
      ))}

      <group name="empire-air-trails">
        {planeTrails.map(([leftTrail, rightTrail], idx) => (
          <React.Fragment key={`plane-trail-${idx}`}>
            <primitive object={leftTrail.mesh} />
            <primitive object={rightTrail.mesh} />
          </React.Fragment>
        ))}
        {policeHeliTrails.map((pair, idx) =>
          pair ? (
            <React.Fragment key={`heli-heat-trail-${idx}`}>
              <primitive object={pair[0].mesh} />
              <primitive object={pair[1].mesh} />
            </React.Fragment>
          ) : null
        )}
      </group>
    </group>
  );
});
export interface ObuasiEmpireSceneProps {
  isNight: boolean;
  heat?: number;
  wantedStars?: number;
  weather?: string;
  hour?: number;
  angryRivalCount?: number;
}
export const ObuasiEmpireScene = memo(function ObuasiEmpireScene({isNight, heat = 0, wantedStars = 0, weather = "clear", hour = 14, angryRivalCount = 0,}: ObuasiEmpireSceneProps) {
  const trafficSpeedMult = useMemo(
    () => computeWorldAtmosphereModifiers({ hour, weather, heat, wantedStars, angryRivalCount }).trafficSpeedMult,
    [hour, weather, heat, wantedStars, angryRivalCount]
  );
  const terrainMats = useMemo(() => {
    const oMaps = oceanSurfaceMaps();
    const sMaps = sandSurfaceMaps();
    const tMaps = turfSurfaceMaps();
    const pMaps = plazaStoneMaps();
    const eMaps = earthSubstrateMaps();
    return {
      abyss: surfaceMat("empire_ocean_abyss", {color: "#143832", map: oMaps.map, normalMap: oMaps.normalMap, normalScale: 0.7, repeat: [32, 32], roughness: 0.42,}),
      pelagic: surfaceMat("empire_ocean_pelagic", {color: "#2b6e5e", map: oMaps.map, normalMap: oMaps.normalMap, normalScale: 0.85, repeat: [24, 24], roughness: 0.36,}),
      shelf: surfaceMat("empire_ocean_shelf", {color: "#439983", map: oMaps.map, normalMap: oMaps.normalMap, normalScale: 0.9, repeat: [14, 10], roughness: 0.34,}),
      lagoon: surfaceMat("empire_ocean_lagoon", {color: "#52a895", map: oMaps.map, normalMap: oMaps.normalMap, normalScale: 0.95, repeat: [12, 8], roughness: 0.32,}),
      wetSand: surfaceMat("empire_sand_wet", {color: "#d49844", map: sMaps.map, normalMap: sMaps.normalMap, normalScale: 0.95, repeat: [20, 16], roughness: 0.88,}),
      drySand: surfaceMat("empire_sand_dry", {color: "#ead092", map: sMaps.map, normalMap: sMaps.normalMap, normalScale: 0.85, repeat: [20, 16], roughness: 0.94,}),
      turf: surfaceMat("empire_turf", {color: "#569c5b", map: tMaps.map, normalMap: tMaps.normalMap, normalScale: 0.9, repeat: [4, 3], roughness: 0.92,}),
      seawall: surfaceMat("empire_seawall", {color: "#7a6859", map: pMaps.map, normalMap: pMaps.normalMap, normalScale: 0.95, repeat: [12, 8], roughness: 0.9,}),
      earth: surfaceMat("empire_earth", {color: "#8b4d2b", map: eMaps.map, normalMap: eMaps.normalMap, normalScale: 1.05, repeat: [16, 12], roughness: 0.95,}),
      plaza: surfaceMat("empire_plaza", {color: "#e8d8bd", map: pMaps.map, normalMap: pMaps.normalMap, normalScale: 0.85, repeat: [3, 3], roughness: 0.86,}),
      walkPath: surfaceMat("empire_walkpath", {color: "#dcc8a6", map: pMaps.map, normalMap: pMaps.normalMap, normalScale: 0.75, repeat: [2, 2], roughness: 0.88,}),
    };
  }, []);
  const staticLayersRef = useRef<THREE.Group>(null);
  useEffect(() => {
    const g = staticLayersRef.current;
    if (!g) return;
    const raf = requestAnimationFrame(() => {
      g.traverse((obj) => {obj.matrixAutoUpdate = true;});
      g.updateMatrixWorld(true);
      g.traverse((obj) => {if (obj !== g && ((obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh)) {obj.matrixAutoUpdate = false;}});
    });
    return () => cancelAnimationFrame(raf);
  }, [isNight]);
  return (
    <group name="obuasi-layout-empire-scene">
      <group ref={staticLayersRef} name="obuasi-static-frozen-layers">
        <ValleyTerrainMesh isNight={isNight} />
        <RoadsRailAndWater isNight={isNight} />
        <DirtRoadsAndTrailsLayer isNight={isNight} />
        <TelecomMastsLayer isNight={isNight} />
        <GalamseyRiverbedLayer isNight={isNight} />
        <DenseUrbanBuildings isNight={isNight} />
        <LushForestCanopy />
        <BusyStreetPropsLayer isNight={isNight} weather={weather} hour={hour} />
        <Suspense fallback={null}><ComicCityProps3D isNight={isNight} /></Suspense>
        <RivalStrongholdsLayer isNight={isNight} />
      </group>
      <SurroundingOceanAndBeaches isNight={isNight} />
      <Suspense fallback={null}>
        <ObuasiPlanarReflections isNight={isNight} />
        <ObuasiScenicWaterfallShowcase isNight={isNight} />
        <MountainPeaksAndMine isNight={isNight} />
      </Suspense>
      <CoreFacilityLandmarks isNight={isNight} />
      <EmpireLandmarksLayer isNight={isNight} terrainMats={terrainMats} />
      <AnimatedRailwayTrain isNight={isNight} />
      <RailwayCrossingSignals isNight={isNight} />
      <AnimatedRoadTrafficAndLamps isNight={isNight} heat={heat} wantedStars={wantedStars} speedMult={trafficSpeedMult} />
      <Suspense fallback={null}>
        <ObuasiWorldEvents3D
          isNight={isNight}
          heat={heat}
          wantedStars={wantedStars}
          angryRivalCount={angryRivalCount}
          weather={weather}
          hour={hour}
        />
      </Suspense>
      <AnimatedAirTrafficLayer isNight={isNight} heat={heat} wantedStars={wantedStars} />
      <Suspense fallback={null}><EmpireAnimals3D /></Suspense>
    </group>
  );
});
interface BeachPalm {
  x: number;
  y: number;
  z: number;
  tiltX: number;
  tiltZ: number;
  rotY: number;
  scale: number;
}
interface CoastalBoat {
  x: number;
  z: number;
  yaw: number;
  scale: number;
  color: string;
  phase: number;
}
const BOAT_COLORS = ["#dc2626", "#2563eb", "#facc15", "#16a34a", "#f97316", "#f8fafc", "#0ea5e9"];
const BEACH_PARASOLS = ["#ef4444", "#facc15", "#0ea5e9", "#10b981", "#f97316", "#ec4899"];
interface MovingVessel {
  mode: "coast" | "harbour" | "harbour_approach" | "river";
  laneIdx: number;
  worldSpeed: number;
  phase: number;
  dir: 1 | -1;
  scale: number;
  color: string;
  curveIdx: number;
  isFreighter: boolean;
}
interface ChannelBuoy {
  x: number;
  z: number;
  color: string;
  phase: number;
}
const FREIGHTER_COLORS = ["#b91c1c", "#0f766e", "#1d4ed8", "#334155", "#c2410c", "#1e3a8a"];
function evalOceanWave(x: number, z: number, t: number): { h: number; dhdx: number; dhdz: number } {
  const p1 = x * 0.055 + z * 0.032 + t * 1.45;
  const p2 = x * -0.038 + z * 0.064 + t * 1.15;
  const h = Math.sin(p1) * 0.095 + Math.cos(p2) * 0.068;
  const dhdx = Math.cos(p1) * 0.055 * 0.095 - Math.sin(p2) * -0.038 * 0.068;
  const dhdz = Math.cos(p1) * 0.032 * 0.095 - Math.sin(p2) * 0.064 * 0.068;
  return { h, dhdx, dhdz };
}
const SurroundingOceanAndBeaches = memo(function SurroundingOceanAndBeaches({ isNight }: { isNight: boolean }) {
  const perf = useMapPerfProfile();
  const oceanMeshRef = useRef<THREE.Mesh>(null);
  const surfMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const { oceanTex, oceanNormalTex } = useMemo(() => {
    const oMaps = oceanSurfaceMaps();
    const t = oMaps.map ? oMaps.map.clone() : null;
    if (t) {t.repeat.set(95, 95); t.needsUpdate = true;}
    const n = oMaps.normalMap ? oMaps.normalMap.clone() : null;
    if (n) {n.repeat.set(112, 112); n.needsUpdate = true;}
    return { oceanTex: t, oceanNormalTex: n };
  }, []);
  useEffect(() => {return () => {oceanTex?.dispose(); oceanNormalTex?.dispose();};}, [oceanTex, oceanNormalTex]);
  const { surfGeo, beachPropsGeo, palms, boats, pierLights, seaLanes, seaLaneLens, approachCurves, approachLens, channelBuoys, movingVessels } = useMemo(() => {
    const rng = mulberry32(20260719);
    const shorePts: Array<{ x: number; z: number; nx: number; nz: number }> = [];
    const N = 220;
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2;
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);
      let lo = 180;
      let hi = 290;
      for (let it = 0; it < 10; it++) {const mid = (lo + hi) * 0.5; if (getCoastSignedDist(dx * mid, dz * mid) < 0) lo = mid; else hi = mid;}
      const r = (lo + hi) * 0.5;
      const sx = dx * r;
      const sz = dz * r;
      const eps = 0.8;
      const gx = getCoastSignedDist(sx + eps, sz) - getCoastSignedDist(sx - eps, sz);
      const gz = getCoastSignedDist(sx, sz + eps) - getCoastSignedDist(sx, sz - eps);
      const glen = Math.hypot(gx, gz) || 1;
      shorePts.push({ x: sx, z: sz, nx: gx / glen, nz: gz / glen });
    }
    const posArr = new Float32Array((N + 1) * 2 * 3);
    const uvArr = new Float32Array((N + 1) * 2 * 2);
    const idxArr: number[] = [];
    for (let i = 0; i <= N; i++) {
      const pt = shorePts[i % N];
      const inX = pt.x - pt.nx * 1.4;
      const inZ = pt.z - pt.nz * 1.4;
      const outX = pt.x + pt.nx * 3.0;
      const outZ = pt.z + pt.nz * 3.0;
      const v = i * 2;
      posArr[v * 3] = inX;
      posArr[v * 3 + 1] = SEA_LEVEL + 0.05;
      posArr[v * 3 + 2] = inZ;
      posArr[(v + 1) * 3] = outX;
      posArr[(v + 1) * 3 + 1] = SEA_LEVEL + 0.03;
      posArr[(v + 1) * 3 + 2] = outZ;
      uvArr[v * 2] = 0;
      uvArr[v * 2 + 1] = i * 0.35;
      uvArr[(v + 1) * 2] = 1;
      uvArr[(v + 1) * 2 + 1] = i * 0.35;
      if (i < N) {idxArr.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);}
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
    sGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
    sGeo.setIndex(idxArr);
    sGeo.computeVertexNormals();
    const parts: THREE.BufferGeometry[] = [];
    const palmList: BeachPalm[] = [];
    const boatList: CoastalBoat[] = [];
    const lightList: Array<{ x: number; y: number; z: number }> = [];
    for (let i = 0; i < N; i++) {
      const pt = shorePts[i];
      const yawOut = Math.atan2(pt.nx, pt.nz);
      const inHarbourZone = Math.abs(pt.x - 124) < 28 && pt.z > 168;
      if (!inHarbourZone && rng() < 0.78) {
        const backDist = 4.2 + rng() * 5.8;
        const px = pt.x - pt.nx * backDist + (rng() - 0.5) * 2.5;
        const pz = pt.z - pt.nz * backDist + (rng() - 0.5) * 2.5;
        const py = getObuasiTerrainHeight(px, pz);
        if (py > SEA_LEVEL + 0.22 && getStreamDist(px, pz) > 1.8 && !(Math.abs(px - 124) < 26 && pz > 168)) {
          palmList.push({x: px, y: py, z: pz, tiltX: (rng() - 0.5) * 0.24, tiltZ: (rng() - 0.5) * 0.24, rotY: rng() * Math.PI * 2, scale: 0.85 + rng() * 0.55});
        }
      }
      if (!inHarbourZone && rng() < 0.46) {
        const backDist = 2.4 + rng() * 4.6;
        const bx = pt.x - pt.nx * backDist + (rng() - 0.5) * 2.2;
        const bz = pt.z - pt.nz * backDist + (rng() - 0.5) * 2.2;
        const by = getObuasiTerrainHeight(bx, bz);
        if (by > SEA_LEVEL + 0.14 && getStreamDist(bx, bz) > 2.2 && !(Math.abs(bx - 124) < 26 && bz > 168)) {
          const uCol = BEACH_PARASOLS[Math.floor(rng() * BEACH_PARASOLS.length)];
          parts.push(
            makeUrbanColoredCylGeo(0, 0.78, 0, 0.04, 0.04, 1.56, 6, "#e2e8f0", bx, by, bz, yawOut),
            makeUrbanColoredConeGeo(0, 1.62, 0, 1.08, 0.42, 8, uCol, bx, by, bz, yawOut + 0.4),
            makeUrbanColoredConeGeo(0, 1.80, 0, 0.34, 0.14, 8, "#f8fafc", bx, by, bz, yawOut + 0.4),
            makeUrbanColoredBoxGeo(0.65, 0.18, 0.35, 0.62, 0.14, 1.45, "#f5f5f4", bx, by, bz, yawOut),
            makeUrbanColoredBoxGeo(-0.65, 0.18, 0.35, 0.62, 0.14, 1.45, "#fef3c7", bx, by, bz, yawOut)
          );
        }
      }
      if (!inHarbourZone && i % 22 === 8) {
        const pierX = pt.x + pt.nx * 3.8;
        const pierZ = pt.z + pt.nz * 3.8;
        const pierY = SEA_LEVEL + 0.58;
        parts.push(
          makeUrbanColoredBoxGeo(0, 0, 0, 2.2, 0.18, 11.0, "#8c5d37", pierX, pierY, pierZ, yawOut),
          makeUrbanColoredBoxGeo(-0.9, -0.55, -3.5, 0.22, 1.2, 0.22, "#4a3220", pierX, pierY, pierZ, yawOut),
          makeUrbanColoredBoxGeo(0.9, -0.55, -3.5, 0.22, 1.2, 0.22, "#4a3220", pierX, pierY, pierZ, yawOut),
          makeUrbanColoredBoxGeo(-0.9, -0.55, 0.5, 0.22, 1.2, 0.22, "#4a3220", pierX, pierY, pierZ, yawOut),
          makeUrbanColoredBoxGeo(0.9, -0.55, 0.5, 0.22, 1.2, 0.22, "#4a3220", pierX, pierY, pierZ, yawOut),
          makeUrbanColoredBoxGeo(-0.9, -0.55, 4.5, 0.22, 1.2, 0.22, "#4a3220", pierX, pierY, pierZ, yawOut),
          makeUrbanColoredBoxGeo(0.9, -0.55, 4.5, 0.22, 1.2, 0.22, "#4a3220", pierX, pierY, pierZ, yawOut),
          makeUrbanColoredBoxGeo(0, 0.72, 4.9, 0.16, 1.35, 0.16, "#334155", pierX, pierY, pierZ, yawOut)
        );
        const lx = pierX + Math.sin(yawOut) * 4.9;
        const lz = pierZ + Math.cos(yawOut) * 4.9;
        lightList.push({ x: lx, y: pierY + 1.45, z: lz });
      }
      if (rng() < 0.22) {
        const seaDist = 7.5 + rng() * 24.0;
        const boatX = pt.x + pt.nx * seaDist;
        const boatZ = pt.z + pt.nz * seaDist;
        const yawBoat = yawOut + (rng() < 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5) + (rng() - 0.5) * 0.4;
        const scaleBoat = 0.9 + rng() * 0.65;
        const colorBoat = BOAT_COLORS[Math.floor(rng() * BOAT_COLORS.length)];
        const phaseBoat = rng() * Math.PI * 2;
        if (!inHarbourZone && !(Math.abs(boatX - 124) < 28 && boatZ > 168 && boatZ < 224)) {boatList.push({x: boatX, z: boatZ, yaw: yawBoat, scale: scaleBoat, color: colorBoat, phase: phaseBoat});}
      }
      if (i === 18 || i === 128) {
        const lhX = pt.x - pt.nx * 5.0;
        const lhZ = pt.z - pt.nz * 5.0;
        const lhY = getObuasiTerrainHeight(lhX, lhZ);
        parts.push(
          makeUrbanColoredCylGeo(0, 0.45, 0, 1.65, 1.85, 0.95, 10, "#64748b", lhX, lhY, lhZ, yawOut),
          makeUrbanColoredCylGeo(0, 2.20, 0, 1.08, 1.32, 2.70, 10, "#f8fafc", lhX, lhY, lhZ, yawOut),
          makeUrbanColoredCylGeo(0, 4.45, 0, 0.90, 1.08, 1.90, 10, "#dc2626", lhX, lhY, lhZ, yawOut),
          makeUrbanColoredCylGeo(0, 6.00, 0, 0.78, 0.90, 1.25, 10, "#f8fafc", lhX, lhY, lhZ, yawOut),
          makeUrbanColoredCylGeo(0, 6.72, 0, 1.15, 1.15, 0.18, 10, "#1e293b", lhX, lhY, lhZ, yawOut),
          makeUrbanColoredConeGeo(0, 7.82, 0, 0.98, 0.85, 10, "#dc2626", lhX, lhY, lhZ, yawOut),
          makeUrbanColoredBoxGeo(2.45, 0.95, -0.35, 2.25, 1.85, 1.85, "#f8fafc", lhX, lhY, lhZ, yawOut),
          makeUrbanPitchedRoofGeo(2.45, 2.25, -0.35, 2.48, 0.85, 2.08, "#b45309", lhX, lhY, lhZ, yawOut),
          makeUrbanColoredBoxGeo(2.45, 0.65, 0.60, 0.56, 0.92, 0.08, "#1e293b", lhX, lhY, lhZ, yawOut)
        );
        lightList.push({ x: lhX, y: lhY + 7.12, z: lhZ });
      }
    }
    const buildOffshoreLane = (offshoreClearance: number) => {
      const ctrlCount = 48;
      const rawRadii: number[] = [];
      for (let k = 0; k < ctrlCount; k++) {
        const baseIdx = Math.round((k / ctrlCount) * N) % N;
        let maxR = 0;
        for (let w = -5; w <= 5; w++) {
          const sp = shorePts[(baseIdx + w + N) % N];
          const r = Math.hypot(sp.x, sp.z);
          if (r > maxR) maxR = r;
        }
        rawRadii.push(maxR + offshoreClearance);
      }
      const lanePts: THREE.Vector3[] = [];
      for (let k = 0; k < ctrlCount; k++) {
        const rSmooth =
          rawRadii[(k - 2 + ctrlCount) % ctrlCount] * 0.12 + rawRadii[(k - 1 + ctrlCount) % ctrlCount] * 0.22 + rawRadii[k] * 0.32 + rawRadii[(k + 1) % ctrlCount] * 0.22 + rawRadii[(k + 2) % ctrlCount] * 0.12;
        const ang = (k / ctrlCount) * Math.PI * 2;
        lanePts.push(new THREE.Vector3(Math.cos(ang) * rSmooth, SEA_LEVEL + 0.2, Math.sin(ang) * rSmooth));
      }
      return new THREE.CatmullRomCurve3(lanePts, true, "centripetal", 0.5);
    };
    const seaLanes = [
      buildOffshoreLane(19),
      buildOffshoreLane(31),
      buildOffshoreLane(47),
    ];
    const approachCurves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(121, SEA_LEVEL + 0.2, 224),
        new THREE.Vector3(120, SEA_LEVEL + 0.2, 248),
        new THREE.Vector3(126, SEA_LEVEL + 0.2, 276),
        new THREE.Vector3(148, SEA_LEVEL + 0.2, 294),
        new THREE.Vector3(172, SEA_LEVEL + 0.2, 276),
        new THREE.Vector3(156, SEA_LEVEL + 0.2, 250),
        new THREE.Vector3(132, SEA_LEVEL + 0.2, 232),
      ], true, "centripetal", 0.5),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(127, SEA_LEVEL + 0.2, 225),
        new THREE.Vector3(128, SEA_LEVEL + 0.2, 252),
        new THREE.Vector3(118, SEA_LEVEL + 0.2, 282),
        new THREE.Vector3(92, SEA_LEVEL + 0.2, 296),
        new THREE.Vector3(74, SEA_LEVEL + 0.2, 274),
        new THREE.Vector3(94, SEA_LEVEL + 0.2, 248),
        new THREE.Vector3(116, SEA_LEVEL + 0.2, 231),
      ], true, "centripetal", 0.5),
    ];
    const channelBuoys: ChannelBuoy[] = [];
    for (let k = 0; k < 6; k++) {
      const bz = 218 + k * 11.5;
      const halfSpread = 9.5 + k * 1.15;
      channelBuoys.push(
        { x: 124 - halfSpread, z: bz, color: "#ef4444", phase: k * 0.9 },
        { x: 124 + halfSpread, z: bz, color: "#22c55e", phase: k * 0.9 + Math.PI * 0.5 }
      );
    }
    const fleet: MovingVessel[] = [];
    for (let i = 0; i < 24; i++) {
      const isYacht = i % 4 === 0;
      const isPatrol = i % 7 === 3;
      fleet.push({
        mode: "coast",
        laneIdx: i % 2,
        worldSpeed: isPatrol ? 8.6 + rng() * 1.8 : isYacht ? 5.2 + rng() * 1.4 : 6.6 + rng() * 2.1,
        phase: (i / 24 + rng() * 0.02) % 1,
        dir: i % 2 === 0 ? 1 : -1,
        scale: isYacht ? 1.48 : isPatrol ? 1.24 : 1.05,
        color: isPatrol ? "#1e3a8a" : BOAT_COLORS[i % BOAT_COLORS.length],
        curveIdx: 0,
        isFreighter: false,
      });
    }
    for (let i = 0; i < 5; i++) {
      fleet.push({
        mode: "harbour",
        laneIdx: 2,
        worldSpeed: 3.1 + rng() * 0.85,
        phase: (i * 0.2 + 0.07) % 1,
        dir: i % 2 === 0 ? 1 : -1,
        scale: 2.55 + (i % 2) * 0.22,
        color: FREIGHTER_COLORS[i % FREIGHTER_COLORS.length],
        curveIdx: i,
        isFreighter: true,
      });
    }
    for (let i = 0; i < 3; i++) {
      fleet.push({
        mode: "harbour",
        laneIdx: 2,
        worldSpeed: 3.6 + rng() * 0.8,
        phase: i * ((Math.PI * 2) / 3),
        dir: i % 2 === 0 ? 1 : -1,
        scale: 1.32,
        color: BOAT_COLORS[(i + 1) % BOAT_COLORS.length],
        curveIdx: i,
        isFreighter: false,
      });
    }
    for (let i = 0; i < 2; i++) {
      fleet.push({
        mode: "harbour_approach",
        laneIdx: i,
        worldSpeed: i === 0 ? 3.5 : 4.4,
        phase: i * 0.47,
        dir: 1,
        scale: i === 0 ? 2.15 : 1.52,
        color: i === 0 ? "#0f766e" : "#f8fafc",
        curveIdx: i,
        isFreighter: i === 0,
      });
    }
    for (let i = 0; i < 6; i++) {
      fleet.push({
        mode: "river",
        laneIdx: 0,
        worldSpeed: 1.35 + rng() * 0.55,
        phase: (i * 0.193) % 1,
        dir: i % 2 === 0 ? 1 : -1,
        scale: 0.68 + (i % 3) * 0.06,
        color: BOAT_COLORS[(i + 2) % BOAT_COLORS.length],
        curveIdx: i,
        isFreighter: false,
      });
    }
    const mergedBeach = parts.length > 0 ? mergeGeometries(parts, false) : null;
    parts.forEach((g) => g.dispose());
    return {
      surfGeo: sGeo,
      beachPropsGeo: mergedBeach,
      palms: palmList,
      boats: boatList,
      pierLights: lightList,
      seaLanes,
      seaLaneLens: seaLanes.map((l) => l.getLength()),
      approachCurves,
      approachLens: approachCurves.map((c) => c.getLength()),
      channelBuoys,
      movingVessels: fleet,
    };
  }, []);
  const riverRoutes = useMemo(() => {
    // Keep inland watercraft strictly in spacious wetland ponds (never inside narrow bridged city streams)
    return WETLAND_PONDS.map((p) => {
      const rx = p.rx * 0.44;
      const rz = p.rz * 0.44;
      const h = ((rx - rz) * (rx - rz)) / ((rx + rz) * (rx + rz) + 1e-6);
      const perim = Math.PI * (rx + rz) * (1 + (3 * h) / (10 + Math.sqrt(Math.max(0.01, 4 - 3 * h))));
      return { kind: "pond" as const, x: p.x, z: p.z, rx, rz, rot: p.rot, perim };
    });
  }, []);
  const beachMat = useMemo(() => {
    return new THREE.MeshToonMaterial({
      color: "#ffffff",
      vertexColors: true,
      gradientMap: toonRamp(),
    });
  }, []);
  const orgGeos = useMemo(() => getOrganicAndPropGeos(), []);
  const marGeos = useMemo(() => getMaritimeGeos(), []);
  const palmTrunkRef = useRef<THREE.InstancedMesh>(null);
  const palmCrownARef = useRef<THREE.InstancedMesh>(null);
  const boatHullRef = useRef<THREE.InstancedMesh>(null);
  const boatCabinRef = useRef<THREE.InstancedMesh>(null);
  const vesselHullRef = useRef<THREE.InstancedMesh>(null);
  const vesselDeckRef = useRef<THREE.InstancedMesh>(null);
  const freighterHullRef = useRef<THREE.InstancedMesh>(null);
  const freighterDeckRef = useRef<THREE.InstancedMesh>(null);
  const vesselWakeRef = useRef<THREE.InstancedMesh>(null);
  const vesselNavLightRef = useRef<THREE.InstancedMesh>(null);
  const buoyBodyRef = useRef<THREE.InstancedMesh>(null);
  const buoyLightRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const vPosTmp = useMemo(() => new THREE.Vector3(), []);
  const vTanTmp = useMemo(() => new THREE.Vector3(), []);
  const freighterCount = useMemo(() => movingVessels.filter((v) => v.isFreighter).length, [movingVessels]);
  const smallVesselCount = useMemo(() => movingVessels.filter((v) => !v.isFreighter).length, [movingVessels]);
  useEffect(() => {
    const col = new THREE.Color();
    if (palmTrunkRef.current && palmCrownARef.current) {
      palms.forEach((p, i) => {
        const s = p.scale;
        dummy.position.set(p.x, p.y + 1.8 * s, p.z);
        dummy.rotation.set(p.tiltX, p.rotY, p.tiltZ);
        dummy.scale.set(0.24 * s, 3.8 * s, 0.24 * s);
        dummy.updateMatrix();
        palmTrunkRef.current!.setMatrixAt(i, dummy.matrix);
        const topX = p.x + Math.sin(p.tiltZ) * 1.4 * s;
        const topZ = p.z + Math.sin(p.tiltX) * 1.4 * s;
        dummy.position.set(topX, p.y + 3.68 * s, topZ);
        dummy.rotation.set(0.06, p.rotY, 0);
        dummy.scale.set(1.18 * s, 1.18 * s, 1.18 * s);
        dummy.updateMatrix();
        palmCrownARef.current!.setMatrixAt(i, dummy.matrix);
      });
      palmTrunkRef.current.instanceMatrix.needsUpdate = true;
      palmCrownARef.current.instanceMatrix.needsUpdate = true;
    }
    if (boatHullRef.current) {boats.forEach((b, i) => {col.set(b.color); boatHullRef.current!.setColorAt(i, col);}); if (boatHullRef.current.instanceColor) boatHullRef.current.instanceColor.needsUpdate = true;}
    let sIdx = 0;
    let fIdx = 0;
    movingVessels.forEach((v) => {
      col.set(v.color);
      if (v.isFreighter) {if (freighterHullRef.current) freighterHullRef.current.setColorAt(fIdx, col); fIdx++;} else {if (vesselHullRef.current) vesselHullRef.current.setColorAt(sIdx, col); sIdx++;}
    });
    if (vesselHullRef.current?.instanceColor) vesselHullRef.current.instanceColor.needsUpdate = true;
    if (freighterHullRef.current?.instanceColor) freighterHullRef.current.instanceColor.needsUpdate = true;
    if (buoyBodyRef.current && buoyLightRef.current) {
      channelBuoys.forEach((b, i) => {
        col.set(b.color);
        buoyBodyRef.current!.setColorAt(i, col);
        buoyLightRef.current!.setColorAt(i, col);
      });
      if (buoyBodyRef.current.instanceColor) buoyBodyRef.current.instanceColor.needsUpdate = true;
      if (buoyLightRef.current.instanceColor) buoyLightRef.current.instanceColor.needsUpdate = true;
    }
    if (beaconRef.current) {
      pierLights.forEach((l, i) => {
        dummy.position.set(l.x, l.y, l.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.62, 0.56, 0.62);
        dummy.updateMatrix();
        beaconRef.current!.setMatrixAt(i, dummy.matrix);
      });
      beaconRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [palms, boats, movingVessels, channelBuoys, pierLights, dummy]);
  const vesselMotionRef = useRef<Array<{ yaw: number; bank: number; init: boolean }>>([]);
  const mooredBobAccumRef = useRef(1.0);
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    if (oceanTex) {oceanTex.offset.x = (t * 0.012) % 1; oceanTex.offset.y = (t * 0.008) % 1;}
    if (oceanNormalTex) {oceanNormalTex.offset.x = (-t * 0.015) % 1; oceanNormalTex.offset.y = (t * 0.011) % 1;}
    if (oceanMeshRef.current) {oceanMeshRef.current.position.y = SEA_LEVEL + Math.sin(t * 0.9) * 0.045;}
    if (surfMatRef.current) {const wave = 0.5 + 0.5 * Math.sin(t * 1.45); surfMatRef.current.opacity = isNight ? 0.36 + wave * 0.16 : 0.54 + wave * 0.22;}
    mooredBobAccumRef.current += dt;
    const bobInterval = LIVE_ZOOM_LOD.tier === "far" ? 0.08 : 0.04;
    const updateMoored = mooredBobAccumRef.current >= bobInterval;
    if (updateMoored) mooredBobAccumRef.current = 0;
    if (updateMoored && boatHullRef.current && boatCabinRef.current && boats.length > 0) {
      dummy.rotation.order = "YXZ";
      for (let i = 0; i < boats.length; i++) {
        const b = boats[i];
        const wv = evalOceanWave(b.x, b.z, t);
        const fx = Math.sin(b.yaw);
        const fz = Math.cos(b.yaw);
        const rx = Math.cos(b.yaw);
        const rz = -Math.sin(b.yaw);
        const wavePitch = -(wv.dhdx * fx + wv.dhdz * fz) * 1.65;
        const waveRoll = (wv.dhdx * rx + wv.dhdz * rz) * 2.0 + Math.sin(t * 1.35 + b.phase) * 0.032;
        const s = b.scale;
        dummy.position.set(b.x, SEA_LEVEL + 0.06 + wv.h, b.z);
        dummy.rotation.set(wavePitch, b.yaw, waveRoll);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        boatHullRef.current.setMatrixAt(i, dummy.matrix);
        boatCabinRef.current.setMatrixAt(i, dummy.matrix);
      }
      boatHullRef.current.instanceMatrix.needsUpdate = true;
      boatCabinRef.current.instanceMatrix.needsUpdate = true;
    }
    if (updateMoored && buoyBodyRef.current && buoyLightRef.current && channelBuoys.length > 0) {
      dummy.rotation.order = "YXZ";
      for (let i = 0; i < channelBuoys.length; i++) {
        const b = channelBuoys[i];
        const wv = evalOceanWave(b.x, b.z, t);
        const tiltX = -wv.dhdz * 2.4 + Math.sin(t * 1.6 + b.phase) * 0.06;
        const tiltZ = wv.dhdx * 2.4 + Math.cos(t * 1.4 + b.phase) * 0.06;
        const by = SEA_LEVEL + 0.05 + wv.h * 1.15;
        dummy.position.set(b.x, by, b.z);
        dummy.rotation.set(tiltX, 0, tiltZ);
        dummy.scale.set(1.15, 1.15, 1.15);
        dummy.updateMatrix();
        buoyBodyRef.current.setMatrixAt(i, dummy.matrix);
        const pulse = ((t * 0.85 + b.phase * 0.25) % 1) < 0.42;
        const ls = isNight ? (pulse ? 0.34 : 0.14) : 0.12;
        dummy.position.set(b.x + Math.sin(tiltZ) * 1.55, by + 1.58, b.z - Math.sin(tiltX) * 1.55);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(ls, ls, ls);
        dummy.updateMatrix();
        buoyLightRef.current.setMatrixAt(i, dummy.matrix);
      }
      buoyBodyRef.current.instanceMatrix.needsUpdate = true;
      buoyLightRef.current.instanceMatrix.needsUpdate = true;
    }
    if (vesselWakeRef.current && movingVessels.length > 0) {
      if (vesselMotionRef.current.length !== movingVessels.length) {vesselMotionRef.current = movingVessels.map(() => ({ yaw: 0, bank: 0, init: false }));}
      dummy.rotation.order = "YXZ";
      let smallSlot = 0;
      let freightSlot = 0;
      for (let i = 0; i < movingVessels.length; i++) {
        const v = movingVessels[i];
        const mot = vesselMotionRef.current[i];
        let vx = 0;
        let vy = SEA_LEVEL + 0.12;
        let vz = 0;
        let targetYaw = 0;
        let planingPitch = 0;
        let waveRoll = 0;
        let speedFrac = 1;
        if (v.mode === "coast" || (v.mode === "harbour" && v.isFreighter)) {
          const lane = seaLanes[v.laneIdx % seaLanes.length];
          const laneLen = seaLaneLens[v.laneIdx % seaLaneLens.length] || 1800;
          let u = (v.phase + (t * v.worldSpeed * v.dir) / laneLen) % 1;
          if (u < 0) u += 1;
          lane.getPointAt(u, vPosTmp);
          lane.getTangentAt(u, vTanTmp);
          vx = vPosTmp.x;
          vz = vPosTmp.z;
          targetYaw = Math.atan2(vTanTmp.x * v.dir, vTanTmp.z * v.dir);
          const wv = evalOceanWave(vx, vz, t);
          const damp = v.isFreighter ? 0.34 : 0.95;
          vy = SEA_LEVEL + (v.isFreighter ? 0.16 : 0.10) + wv.h * damp;
          const fx = Math.sin(targetYaw);
          const fz = Math.cos(targetYaw);
          const rx = Math.cos(targetYaw);
          const rz = -Math.sin(targetYaw);
          const bowLift = v.isFreighter ? 0 : -Math.min(0.036, v.worldSpeed * 0.0042);
          planingPitch = -(wv.dhdx * fx + wv.dhdz * fz) * damp + bowLift;
          waveRoll = (wv.dhdx * rx + wv.dhdz * rz) * damp * 1.25;
          speedFrac = v.isFreighter ? 0.85 : Math.min(1.18, v.worldSpeed / 7.2);
        } else if (v.mode === "harbour_approach") {
          const curve = approachCurves[v.curveIdx % approachCurves.length];
          const curveLen = approachLens[v.curveIdx % approachLens.length] || 220;
          const u = (v.phase + (t * v.worldSpeed) / curveLen) % 1;
          curve.getPointAt(u, vPosTmp);
          curve.getTangentAt(u, vTanTmp);
          vx = vPosTmp.x;
          vz = vPosTmp.z;
          targetYaw = Math.atan2(vTanTmp.x, vTanTmp.z);
          const wv = evalOceanWave(vx, vz, t);
          const damp = v.isFreighter ? 0.36 : 0.62;
          vy = SEA_LEVEL + (v.isFreighter ? 0.15 : 0.11) + wv.h * damp;
          const fx = Math.sin(targetYaw);
          const fz = Math.cos(targetYaw);
          const rx = Math.cos(targetYaw);
          const rz = -Math.sin(targetYaw);
          planingPitch = -(wv.dhdx * fx + wv.dhdz * fz) * damp;
          waveRoll = (wv.dhdx * rx + wv.dhdz * rz) * damp * 1.1;
          speedFrac = v.isFreighter ? 0.72 : 0.8;
        } else if (v.mode === "harbour") {
          const rxBay = 11.5 + (v.curveIdx % 3) * 2.4;
          const rzBay = 21.0 + (v.curveIdx % 3) * 2.5;
          const approxPerim = Math.PI * (rxBay + rzBay);
          const u = v.phase + (t * v.worldSpeed * Math.PI * 2 * v.dir) / approxPerim;
          const cx = 124 + ((v.curveIdx % 3) - 1) * 5.5;
          const cz = 236;
          vx = cx + Math.cos(u) * rxBay;
          vz = cz + Math.sin(u) * rzBay;
          const dxdU = -Math.sin(u) * rxBay * v.dir;
          const dzdU = Math.cos(u) * rzBay * v.dir;
          targetYaw = Math.atan2(dxdU, dzdU);
          const wv = evalOceanWave(vx, vz, t);
          vy = SEA_LEVEL + 0.12 + wv.h * 0.65;
          const fx = Math.sin(targetYaw);
          const fz = Math.cos(targetYaw);
          const rx = Math.cos(targetYaw);
          const rz = -Math.sin(targetYaw);
          planingPitch = -(wv.dhdx * fx + wv.dhdz * fz) * 0.72 - 0.012;
          waveRoll = (wv.dhdx * rx + wv.dhdz * rz) * 0.9;
          speedFrac = 0.68;
        } else {
          const route = riverRoutes[v.curveIdx % riverRoutes.length];
          const ang = v.phase * Math.PI * 2 + (t * v.worldSpeed * Math.PI * 2 * v.dir) / Math.max(12, route.perim);
          const cosR = Math.cos(route.rot);
          const sinR = Math.sin(route.rot);
          const lx = Math.cos(ang) * route.rx;
          const lz = Math.sin(ang) * route.rz;
          const dlx = -Math.sin(ang) * route.rx * v.dir;
          const dlz = Math.cos(ang) * route.rz * v.dir;
          vx = route.x + lx * cosR - lz * sinR;
          vz = route.z + lx * sinR + lz * cosR;
          const dxW = dlx * cosR - dlz * sinR;
          const dzW = dlx * sinR + dlz * cosR;
          vy = Math.min(getObuasiTerrainHeight(route.x, route.z) + 0.15, 0.52) + Math.sin(t * 1.9 + i) * 0.018;
          targetYaw = Math.atan2(dxW, dzW);
          speedFrac = 0.45;
        }
        if (!mot.init) {
          mot.yaw = targetYaw;
          mot.bank = 0;
          mot.init = true;
        }
        let dYaw = targetYaw - mot.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        const turnRate = dt > 0.001 ? dYaw / dt : 0;
        const steerAlpha = 1 - Math.exp(-dt * (v.isFreighter ? 2.2 : 5.5));
        mot.yaw += dYaw * steerAlpha;
        const desiredBank = v.isFreighter ? 0 : Math.max(-0.14, Math.min(0.14, -turnRate * 0.055 * speedFrac));
        mot.bank += (desiredBank - mot.bank) * (1 - Math.exp(-dt * 4.5));
        const yaw = mot.yaw;
        const s = v.scale;
        dummy.position.set(vx, vy, vz);
        dummy.rotation.set(planingPitch, yaw, waveRoll + mot.bank);
        if (v.isFreighter) {
          const fs = s * 0.42;
          dummy.scale.set(fs, fs, fs);
          dummy.updateMatrix();
          if (freighterHullRef.current) freighterHullRef.current.setMatrixAt(freightSlot, dummy.matrix);
          if (freighterDeckRef.current) freighterDeckRef.current.setMatrixAt(freightSlot, dummy.matrix);
          freightSlot++;
        } else {
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          if (vesselHullRef.current) vesselHullRef.current.setMatrixAt(smallSlot, dummy.matrix);
          if (vesselDeckRef.current) vesselDeckRef.current.setMatrixAt(smallSlot, dummy.matrix);
          smallSlot++;
        }
        const wakeBack = (v.isFreighter ? 2.15 : 1.35) * s;
        const wakePulse = 0.92 + 0.12 * Math.sin(t * 3.4 + i);
        dummy.position.set(vx - Math.sin(yaw) * wakeBack, vy - 0.05, vz - Math.cos(yaw) * wakeBack);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set((v.isFreighter ? 1.55 : 1.05) * s * speedFrac * wakePulse, 1, (v.isFreighter ? 3.8 : 2.9) * s * speedFrac);
        dummy.updateMatrix();
        vesselWakeRef.current.setMatrixAt(i, dummy.matrix);
        if (vesselNavLightRef.current) {
          if (isNight) {
            const mastH = v.isFreighter ? 1.85 * s : 1.05 * s;
            const navSz = v.isFreighter ? 0.34 : 0.20;
            dummy.position.set(vx, vy + mastH, vz);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(navSz, navSz, navSz);
          } else {
            dummy.position.set(0, -50, 0);
            dummy.scale.set(0.001, 0.001, 0.001);
          }
          dummy.updateMatrix();
          vesselNavLightRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      if (vesselHullRef.current) vesselHullRef.current.instanceMatrix.needsUpdate = true;
      if (vesselDeckRef.current) vesselDeckRef.current.instanceMatrix.needsUpdate = true;
      if (freighterHullRef.current) freighterHullRef.current.instanceMatrix.needsUpdate = true;
      if (freighterDeckRef.current) freighterDeckRef.current.instanceMatrix.needsUpdate = true;
      vesselWakeRef.current.instanceMatrix.needsUpdate = true;
      if (vesselNavLightRef.current) vesselNavLightRef.current.instanceMatrix.needsUpdate = true;
    }
  });
  useEffect(() => {return () => {surfGeo.dispose(); beachPropsGeo?.dispose();};}, [surfGeo, beachPropsGeo]);
  useEffect(() => {return () => {beachMat.dispose();};}, [beachMat]);
  const coastalPbr = useMemo(
    () => ({
      wood: getSurfaceTextureSet("wood_walnut"),
      leaf: getSurfaceTextureSet("foliage_leaf"),
      paint: getSurfaceTextureSet("car_paint"),
      metal: getSurfaceTextureSet("corrugated_metal"),
    }),
    []
  );
  const coastalCastShadow = !perf.isLowSpec && !perf.isMobile && perf.shadows !== false;
  return (
    <group name="empire-surrounding-ocean-and-beaches">
      <mesh ref={oceanMeshRef} position={[0, SEA_LEVEL, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow >
        <planeGeometry args={[1800, 1800, 1, 1]} />
        <meshStandardMaterial
          color={isNight ? "#0b3450" : "#1c7eb8"}
          map={oceanTex}
          normalMap={oceanNormalTex}
          normalScale={OCEAN_NORMAL_SCALE}
          emissive={isNight ? "#051929" : "#084468"}
          emissiveIntensity={isNight ? 0.20 : 0.12}
          roughness={0.12}
          metalness={0.20}
          envMapIntensity={1.55}
          transparent
          opacity={0.86}
        />
      </mesh>
      <mesh geometry={surfGeo} raycast={() => null}> <meshBasicMaterial ref={surfMatRef} color={isNight ? "#bae6fd" : "#f0f9ff"} transparent opacity={0.62} depthWrite={false} side={THREE.DoubleSide} /> </mesh>
      {beachPropsGeo && (<mesh geometry={beachPropsGeo} material={beachMat} castShadow={coastalCastShadow} receiveShadow={!perf.isLowSpec && perf.shadows !== false} />)}
      {palms.length > 0 && (
        <>
          <instancedMesh ref={palmTrunkRef} args={[orgGeos.ringedPalmTrunk, undefined, palms.length]}><meshStandardMaterial color="#7a583b" map={coastalPbr.wood.map} bumpMap={coastalPbr.wood.bumpMap} bumpScale={0.04} roughness={0.92} /></instancedMesh>
          <instancedMesh ref={palmCrownARef} args={[orgGeos.palmCrown, undefined, palms.length]} castShadow={coastalCastShadow}><meshStandardMaterial color="#3b8c43" map={coastalPbr.leaf.map} bumpMap={coastalPbr.leaf.bumpMap} bumpScale={0.035} roughness={0.78} /></instancedMesh>
        </>
      )}
      {boats.length > 0 && (
        <>
          <instancedMesh ref={boatHullRef} args={[marGeos.canoeHull, undefined, boats.length]} castShadow={coastalCastShadow}><meshStandardMaterial map={coastalPbr.wood.map} bumpMap={coastalPbr.wood.bumpMap} bumpScale={0.03} roughnessMap={coastalPbr.wood.roughnessMap} roughness={0.58} metalness={0.10} /></instancedMesh>
          <instancedMesh ref={boatCabinRef} args={[marGeos.canoeTrim, undefined, boats.length]}><meshStandardMaterial vertexColors bumpMap={coastalPbr.wood.bumpMap} bumpScale={0.025} roughness={0.62} /></instancedMesh>
        </>
      )}
      {channelBuoys.length > 0 && (
        <>
          <instancedMesh ref={buoyBodyRef} args={[marGeos.buoy, undefined, channelBuoys.length]} frustumCulled={false}>
            <meshStandardMaterial roughness={0.45} metalness={0.28} />
          </instancedMesh>
          <instancedMesh ref={buoyLightRef} args={[undefined, undefined, channelBuoys.length]} frustumCulled={false} raycast={() => null}>
            <sphereGeometry args={[0.5, 8, 6]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={isNight ? 2.8 : 0.4} roughness={0.2} />
          </instancedMesh>
        </>
      )}
      {movingVessels.length > 0 && (
        <>
          {smallVesselCount > 0 && (
            <>
              <instancedMesh ref={vesselHullRef} args={[marGeos.boatHull, undefined, smallVesselCount]} frustumCulled={false} castShadow={coastalCastShadow}>
                <meshStandardMaterial map={coastalPbr.paint.map} bumpMap={coastalPbr.paint.bumpMap} bumpScale={0.015} roughnessMap={coastalPbr.paint.roughnessMap} roughness={0.42} metalness={0.22} />
              </instancedMesh>
              <instancedMesh ref={vesselDeckRef} args={[marGeos.boatDeck, undefined, smallVesselCount]} frustumCulled={false}><meshStandardMaterial vertexColors bumpMap={coastalPbr.wood.bumpMap} bumpScale={0.02} roughness={0.48} /></instancedMesh>
            </>
          )}
          {freighterCount > 0 && (
            <>
              <instancedMesh ref={freighterHullRef} args={[marGeos.freighterHull, undefined, freighterCount]} frustumCulled={false} castShadow={coastalCastShadow}>
                <meshStandardMaterial map={coastalPbr.metal.map} bumpMap={coastalPbr.metal.bumpMap} bumpScale={0.028} roughnessMap={coastalPbr.metal.roughnessMap} roughness={0.50} metalness={0.28} />
              </instancedMesh>
              <instancedMesh ref={freighterDeckRef} args={[marGeos.freighterDeck, undefined, freighterCount]} frustumCulled={false}>
                <meshStandardMaterial vertexColors bumpMap={coastalPbr.metal.bumpMap} bumpScale={0.024} roughnessMap={coastalPbr.metal.roughnessMap} roughness={0.50} metalness={0.22} />
              </instancedMesh>
            </>
          )}
          <instancedMesh ref={vesselWakeRef} args={[marGeos.vWake, undefined, movingVessels.length]} frustumCulled={false} raycast={() => null}>
            <meshBasicMaterial color={isNight ? "#bae6fd" : "#f0f9ff"} transparent opacity={isNight ? 0.34 : 0.48} depthWrite={false} side={THREE.DoubleSide} />
          </instancedMesh>
          <instancedMesh ref={vesselNavLightRef} args={[undefined, undefined, movingVessels.length]} frustumCulled={false} raycast={() => null}>
            <sphereGeometry args={[0.5, 6, 6]} />
            <meshStandardMaterial color="#fef9c3" emissive="#fbbf24" emissiveIntensity={isNight ? 3.0 : 0} roughness={0.2} />
          </instancedMesh>
        </>
      )}
      {pierLights.length > 0 && (
        <instancedMesh ref={beaconRef} args={[undefined, undefined, pierLights.length]}>
          <cylinderGeometry args={[0.5, 0.5, 1, 8]} />
          <meshStandardMaterial color={isNight ? "#fef08a" : "#cbd5e1"} emissive={isNight ? "#f59e0b" : "#000000"} emissiveIntensity={isNight ? 2.4 : 0} />
        </instancedMesh>
      )}
    </group>
  );
});
const HUNTER_SHIRT_COLORS = ["#57534e", "#3f6212", "#92400e", "#78350f", "#1e3a8a", "#b45309"];
const _dtDummy = new THREE.Object3D();
const _dtPos = new THREE.Vector3();
const _dtTan = new THREE.Vector3();
let _cachedRoadPotholeGeo: THREE.BufferGeometry | null = null;
function getRoadPotholeGeo(): THREE.BufferGeometry {
  if (_cachedRoadPotholeGeo) return _cachedRoadPotholeGeo;
  const makeIrregularLayer = (
    radii: number[],
    yTop: number,
    yBot: number,
    hex: string
  ): THREE.BufferGeometry => {
    const n = radii.length;
    const shape = new THREE.Shape();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = Math.cos(a) * radii[i];
      const y = Math.sin(a) * radii[i];
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    const depth = Math.max(0.008, yTop - yBot);
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, yBot, 0);
    return finalizeUrbanPartGeo(geo, 0, 0, 0, hex, 0, 0, 0, 0);
  };
  const parts: THREE.BufferGeometry[] = [
    makeIrregularLayer([0.56, 0.64, 0.52, 0.67, 0.55, 0.63, 0.58, 0.51], 0.016, 0.0, "#3b414b"),
    makeIrregularLayer([0.42, 0.48, 0.39, 0.50, 0.41, 0.46, 0.43, 0.38], 0.022, 0.006, "#16191f"),
    makeIrregularLayer([0.27, 0.33, 0.25, 0.35, 0.28, 0.31, 0.29], 0.027, 0.012, "#4a3e35"),
  ];
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) {_cachedRoadPotholeGeo = finalizeUrbanPartGeo(new THREE.CylinderGeometry(0.45, 0.5, 0.025, 7), 0, 0, 0, "#1f242c", 0, 0, 0, 0); return _cachedRoadPotholeGeo;}
  merged.computeVertexNormals();
  _cachedRoadPotholeGeo = merged;
  return _cachedRoadPotholeGeo;
}
const POTHOLE_TINTS = ["#ffffff", "#d9dde4", "#8a9cb3", "#c4b6a6", "#9ca4b0"];
const DirtRoadsAndTrailsLayer = memo(function DirtRoadsAndTrailsLayer({ isNight }: { isNight: boolean }) {
  const perf = useMapPerfProfile();
  const { asphaltPBR, curbPBR } = useMemo(() => {return {asphaltPBR: getRealisticAsphaltPBR(), curbPBR: getRealisticConcreteCurbPBR(),};}, []);
  const geos = useMemo(() => {
    const pavedRuralShoulder = mergeGeometriesSimple(DIRT_ROADS.map((r) => buildTerrainRibbon(r.points, r.width + 0.65, 0.105, 2.0, 0, getRoadSurfaceHeight)));
    const pavedRuralBed = mergeGeometriesSimple(DIRT_ROADS.map((r) => buildTerrainRibbon(r.points, r.width, 0.148, 2.0, 0, getRoadSurfaceHeight)));
    const pavedAccessList = BUILDING_ACCESS_TRAILS.filter((t) => t.kind === "paved_access");
    const dirtAccessList = BUILDING_ACCESS_TRAILS.filter((t) => t.kind === "dirt_access");
    const footAccessList = BUILDING_ACCESS_TRAILS.filter((t) => t.kind === "footpath");
    const accessShoulder = BUILDING_ACCESS_TRAILS.length > 0 ? mergeGeometriesSimple(BUILDING_ACCESS_TRAILS.map((t) => buildTerrainRibbon(t.points, t.width + 0.42, 0.088, 1.9, 0, getWalkableSurfaceHeight))) : null;
    const accessPaved = pavedAccessList.length > 0 ? mergeGeometriesSimple(pavedAccessList.map((t) => buildTerrainRibbon(t.points, t.width, 0.122, 1.9, 0, getWalkableSurfaceHeight))) : null;
    const accessDirt = dirtAccessList.length > 0 ? mergeGeometriesSimple(dirtAccessList.map((t) => buildTerrainRibbon(t.points, t.width, 0.116, 1.9, 0, getWalkableSurfaceHeight))) : null;
    const accessFoot = footAccessList.length > 0 ? mergeGeometriesSimple(footAccessList.map((t) => buildTerrainRibbon(t.points, t.width, 0.108, 1.8, 0, getWalkableSurfaceHeight))) : null;
    const buildApronRibbon = (a: (typeof BUILDING_DRIVEWAY_APRONS)[number], yOff: number): THREE.BufferGeometry => {
      const fx = Math.sin(a.yaw);
      const fz = Math.cos(a.yaw);
      const rx = Math.cos(a.yaw);
      const rz = -Math.sin(a.yaw);
      const halfL = a.length * 0.5;
      const wRoad = a.width * 0.62;
      const wDrive = a.width * 0.36;
      const p0x = a.x - fx * halfL - rx * wRoad; const p0z = a.z - fz * halfL - rz * wRoad;
      const p1x = a.x - fx * halfL + rx * wRoad; const p1z = a.z - fz * halfL + rz * wRoad;
      const p2x = a.x + fx * halfL - rx * wDrive; const p2z = a.z + fz * halfL - rz * wDrive;
      const p3x = a.x + fx * halfL + rx * wDrive; const p3z = a.z + fz * halfL + rz * wDrive;
      const y0 = getRoadSurfaceHeight(p0x, p0z) + yOff;
      const y1 = getRoadSurfaceHeight(p1x, p1z) + yOff;
      const y2 = getRoadSurfaceHeight(p2x, p2z) + yOff;
      const y3 = getRoadSurfaceHeight(p3x, p3z) + yOff;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute([
        p0x, y0, p0z,  p1x, y1, p1z,  p2x, y2, p2z,
        p1x, y1, p1z,  p3x, y3, p3z,  p2x, y2, p2z,
      ], 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute([
        0, 0,  1, 0,  0.18, 1,
        1, 0,  0.82, 1,  0.18, 1,
      ], 2));
      geo.computeVertexNormals();
      return geo;
    };
    const pavedApronParts = BUILDING_DRIVEWAY_APRONS.filter((a) => a.isPaved).map((a) => buildApronRibbon(a, 0.136));
    const dirtApronParts = BUILDING_DRIVEWAY_APRONS.filter((a) => !a.isPaved).map((a) => buildApronRibbon(a, 0.124));
    const pavedAprons = pavedApronParts.length > 0 ? mergeGeometriesSimple(pavedApronParts) : null;
    const dirtAprons = dirtApronParts.length > 0 ? mergeGeometriesSimple(dirtApronParts) : null;
    const hunterShoulder = mergeGeometriesSimple(HUNTER_TRAILS.map((t) => buildTerrainRibbon(t.points, t.width + 0.42, 0.082, 1.8, 0, getWalkableSurfaceHeight)));
    const hunterPaths = mergeGeometriesSimple(HUNTER_TRAILS.map((t) => buildTerrainRibbon(t.points, t.width, 0.106, 1.7, 0, getWalkableSurfaceHeight)));
    const potholeRng = mulberry32(904217);
    const potholes: Array<{x: number; y: number; z: number; yaw: number; sx: number; sz: number; nx: number; ny: number; nz: number; tint: string;}> = [];
    const maxPotholes = perf.isLowSpec ? 180 : perf.isMobile ? 280 : 420;
    const addRoadPotholes = (
      roadList: Array<{ points: Array<[number, number]>; width: number }>,
      deckY: number,
      spacing: number,
      chance: number
    ) => {
      for (const r of roadList) {
        if (potholes.length >= maxPotholes) break;
        const samples = samplePolyline(r.points, spacing);
        for (let idx = 1; idx < samples.length - 1; idx++) {
          if (potholes.length >= maxPotholes) break;
          if (potholeRng() > chance) continue;
          const s = samples[idx];
          const latMax = Math.max(0.18, r.width * 0.28);
          const lat = (potholeRng() * 2 - 1) * latMax;
          const wx = s.x + Math.cos(s.yaw) * lat;
          const wz = s.z - Math.sin(s.yaw) * lat;
          if (getStreamDist(wx, wz) < 2.2 || getStreamBridgeDist(wx, wz, true) < 2.6) continue;
          if (getRailDist(wx, wz) < 2.4) continue;
          if (getCoastSignedDist(wx, wz) > -3.5) continue;
          const nearMain = getNearestRoadDist(wx, wz);
          if (nearMain.isPrimary && nearMain.dist < 4.8) continue;
          const eps = 0.45;
          const hC = getRoadSurfaceHeight(wx, wz);
          const hL = getRoadSurfaceHeight(wx - eps, wz);
          const hR = getRoadSurfaceHeight(wx + eps, wz);
          const hD = getRoadSurfaceHeight(wx, wz - eps);
          const hU = getRoadSurfaceHeight(wx, wz + eps);
          const nx = hL - hR;
          const ny = 2 * eps;
          const nz = hD - hU;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const baseDia = Math.min(1.08, Math.max(0.46, r.width * 0.30));
          const sx = baseDia * (0.68 + potholeRng() * 0.56);
          const sz = baseDia * (0.56 + potholeRng() * 0.50);
          potholes.push({x: wx, y: hC + deckY + 0.012, z: wz, yaw: potholeRng() * Math.PI * 2, sx, sz, nx: nx / nLen, ny: ny / nLen, nz: nz / nLen, tint: POTHOLE_TINTS[Math.floor(potholeRng() * POTHOLE_TINTS.length)],});
        }
      }
    };
    addRoadPotholes(SUBROADS, 0.162, 4.4, 0.30);
    addRoadPotholes(DIRT_ROADS, 0.148, 4.0, 0.36);
    addRoadPotholes(pavedAccessList, 0.122, 4.2, 0.24);
    addRoadPotholes(dirtAccessList, 0.116, 3.8, 0.32);
    addRoadPotholes(footAccessList, 0.108, 4.4, 0.25);
    addRoadPotholes(HUNTER_TRAILS, 0.106, 4.8, 0.26);
    const propParts: THREE.BufferGeometry[] = [];
    const placedCamps: Array<[number, number]> = [];
    const campfireGlows: Array<{ x: number; y: number; z: number; scale: number }> = [];
    // Exact timber/stone footbridges for wilderness trails & access footpaths from getStreamCrossings()
    for (const br of getStreamCrossings()) {
      if (br.kind !== "access" && br.kind !== "trail") continue;
      const bedY = Math.min(getObuasiTerrainHeight(br.x, br.z), br.waterY - 0.30);
      const py = br.deckY + 0.04;
      const halfSpan = br.spanLength * 0.5;
      const pierH = Math.max(0.75, py - (bedY - 0.45));
      const pierCenterY = -pierH * 0.5 - 0.08;
      const pierZ = halfSpan * 0.68;
      const isTrail = br.kind === "trail";
      const deckCol = isTrail ? "#7c5a38" : "#64748b";
      const railCol = isTrail ? "#5c3f24" : "#94a3b8";
      const pierCol = isTrail ? "#4a331e" : "#475569";
      propParts.push(
        makeUrbanColoredBoxGeo(0, -0.06, 0, br.deckWidth, 0.18, br.spanLength, deckCol, br.x, py, br.z, br.yaw),
        makeUrbanColoredBoxGeo(-br.deckWidth * 0.46, 0.34, 0, 0.12, 0.46, br.spanLength, railCol, br.x, py, br.z, br.yaw),
        makeUrbanColoredBoxGeo(br.deckWidth * 0.46, 0.34, 0, 0.12, 0.46, br.spanLength, railCol, br.x, py, br.z, br.yaw),
        makeUrbanColoredBoxGeo(-br.deckWidth * 0.44, pierCenterY, -pierZ, 0.22, pierH, 0.22, pierCol, br.x, py, br.z, br.yaw),
        makeUrbanColoredBoxGeo(br.deckWidth * 0.44, pierCenterY, -pierZ, 0.22, pierH, 0.22, pierCol, br.x, py, br.z, br.yaw),
        makeUrbanColoredBoxGeo(-br.deckWidth * 0.44, pierCenterY, pierZ, 0.22, pierH, 0.22, pierCol, br.x, py, br.z, br.yaw),
        makeUrbanColoredBoxGeo(br.deckWidth * 0.44, pierCenterY, pierZ, 0.22, pierH, 0.22, pierCol, br.x, py, br.z, br.yaw)
      );
    }
    for (const r of DIRT_ROADS) {
      const samples = samplePolyline(r.points, 3.2);
      samples.forEach((s, idx) => {
        if (idx > 0 && idx < samples.length - 1 && idx % 11 === 4 && getStreamDist(s.x, s.z) > 2.4 && getStreamBridgeDist(s.x, s.z, true) > 3.0) {
          const side = idx % 2 === 0 ? 1 : -1;
          const sx = s.x + Math.cos(s.yaw) * (r.width * 0.5 + 0.78) * side;
          const sz = s.z - Math.sin(s.yaw) * (r.width * 0.5 + 0.78) * side;
          if (!isBlockedByProceduralBuilding(sx, sz, 0.65) && getDrivewayApronDist(sx, sz) > 1.2) {
            const sy = getObuasiTerrainHeight(sx, sz);
            propParts.push(makeUrbanColoredBoxGeo(0, 0.52, 0, 0.14, 1.6, 0.14, "#475569", sx, sy, sz, s.yaw), makeUrbanColoredBoxGeo(0.25, 1.12, 0, 0.75, 0.24, 0.08, "#f8fafc", sx, sy, sz, s.yaw));
          }
        }
      });
    }
    HUNTER_TRAILS.forEach((ht, hIdx) => {
      const samples = samplePolyline(ht.points, 2.8);
      samples.forEach((s, idx) => {
        if (idx === 1 || idx === samples.length - 2) {
          const side = hIdx % 2 === 0 ? 1 : -1;
          const cx = s.x + Math.cos(s.yaw) * 0.95 * side;
          const cz = s.z - Math.sin(s.yaw) * 0.95 * side;
          if (getStreamBridgeDist(cx, cz, true) > 2.2 && !isBlockedByProceduralBuilding(cx, cz, 0.6)) {
            const cy = getObuasiTerrainHeight(cx, cz);
            propParts.push(
              makeUrbanColoredBoxGeo(0, 0.08, 0, 0.48, 0.56, 0.48, "#64748b", cx, cy, cz, s.yaw),
              makeUrbanColoredBoxGeo(0, 0.46, 0, 0.32, 0.24, 0.32, "#78716c", cx, cy, cz, s.yaw + 0.4),
              makeUrbanColoredBoxGeo(0, 0.66, 0, 0.18, 0.18, 0.18, "#94a3b8", cx, cy, cz, s.yaw)
            );
          }
        }
        if (
          idx > 3 && idx < samples.length - 4 && idx % 7 === 3 && getNearestRoadDist(s.x, s.z).dist > 13 && getDirtRoadDist(s.x, s.z) > 7 && getStreamDist(s.x, s.z) > 3.2 && getStreamBridgeDist(s.x, s.z, true) > 4.0
        ) {
          let farEnough = true;
          for (const [cx, cz] of placedCamps) {if ((s.x - cx) * (s.x - cx) + (s.z - cz) * (s.z - cz) < 1225) {farEnough = false; break;}}
          const campX = s.x + Math.cos(s.yaw) * 2.1;
          const campZ = s.z - Math.sin(s.yaw) * 2.1;
          if (farEnough && !isBlockedByProceduralBuilding(campX, campZ, 2.0) && !isBlockedByMajorSite(campX, campZ, 2.2)) {
            placedCamps.push([s.x, s.z]);
            const campY = getObuasiTerrainHeight(campX, campZ);
            propParts.push(
              makeUrbanColoredBoxGeo(-0.55, 0.35, -0.5, 0.14, 1.5, 0.14, "#5c3b20", campX, campY, campZ, s.yaw),
              makeUrbanColoredBoxGeo(0.55, 0.35, -0.5, 0.14, 1.5, 0.14, "#5c3b20", campX, campY, campZ, s.yaw),
              makeUrbanColoredBoxGeo(0, 1.02, -0.15, 1.45, 0.16, 1.25, "#9c7a44", campX, campY, campZ, s.yaw),
              makeUrbanColoredBoxGeo(0.9, 0.04, 0.3, 0.55, 0.44, 0.42, "#472d18", campX, campY, campZ, s.yaw),
              makeUrbanColoredBoxGeo(0, 0.04, 0.85, 0.68, 0.32, 0.68, "#475569", campX, campY, campZ, s.yaw),
              makeUrbanColoredBoxGeo(0, 0.22, 0.85, 0.34, 0.16, 0.34, "#ea580c", campX, campY, campZ, s.yaw)
            );
            const fx = campX + Math.sin(s.yaw) * 0.85;
            const fz = campZ + Math.cos(s.yaw) * 0.85;
            campfireGlows.push({ x: fx, y: getObuasiTerrainHeight(fx, fz) + 0.08, z: fz, scale: 3.4 });
          }
        }
      });
    });
    const trailProps = propParts.length > 0 ? mergeGeometries(propParts, false) : null;
    propParts.forEach((g) => g.dispose());
    return {pavedRuralShoulder, pavedRuralBed, accessShoulder, accessPaved, accessDirt, accessFoot, pavedAprons, dirtAprons, hunterShoulder, hunterPaths, trailProps, campfireGlows, potholes,};
  }, [perf.isLowSpec, perf.isMobile]);
  const propMat = useMemo(() => {return new THREE.MeshToonMaterial({color: "#ffffff", vertexColors: true, gradientMap: toonRamp()});}, []);
  const emberMat = useMemo(() => {return new THREE.MeshBasicMaterial({map: softPoolTexture(), color: "#fb923c", transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending,});}, []);
  const hunterCurves = useMemo(() => {
    return HUNTER_TRAILS.map((ht) => {const pts = ht.points.map(([x, z]) => new THREE.Vector3(x, getObuasiTerrainHeight(x, z) + 0.3, z)); return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.35);});
  }, []);
  const trailHikers = useMemo(() => {
    const rng = mulberry32(271828);
    const out: Array<{ curveIdx: number; phase: number; speed: number; color: string }> = [];
    for (let i = 0; i < 84; i++) {out.push({curveIdx: i % hunterCurves.length, phase: rng() * Math.PI * 2, speed: 0.025 + rng() * 0.025, color: HUNTER_SHIRT_COLORS[Math.floor(rng() * HUNTER_SHIRT_COLORS.length)],});}
    return out;
  }, [hunterCurves.length]);
  const potholeRef = useRef<THREE.InstancedMesh>(null);
  const hikerBodyRef = useRef<THREE.InstancedMesh>(null);
  const hikerPackRef = useRef<THREE.InstancedMesh>(null);
  const hikerHeadRef = useRef<THREE.InstancedMesh>(null);
  const fireGlowRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    if (!potholeRef.current || geos.potholes.length === 0) return;
    const up = new THREE.Vector3(0, 1, 0);
    const norm = new THREE.Vector3();
    const slopeQuat = new THREE.Quaternion();
    const yawQuat = new THREE.Quaternion();
    const mat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const col = new THREE.Color();
    geos.potholes.forEach((p, i) => {
      norm.set(p.nx, p.ny, p.nz).normalize();
      slopeQuat.setFromUnitVectors(up, norm);
      yawQuat.setFromAxisAngle(up, p.yaw);
      slopeQuat.multiply(yawQuat);
      pos.set(p.x, p.y, p.z);
      scl.set(p.sx, 1, p.sz);
      mat.compose(pos, slopeQuat, scl);
      potholeRef.current!.setMatrixAt(i, mat);
      col.set(p.tint);
      potholeRef.current!.setColorAt(i, col);
    });
    potholeRef.current.instanceMatrix.needsUpdate = true;
    if (potholeRef.current.instanceColor) potholeRef.current.instanceColor.needsUpdate = true;
    potholeRef.current.computeBoundingSphere();
  }, [geos.potholes]);
  useEffect(() => {
    const col = new THREE.Color();
    if (hikerBodyRef.current) {trailHikers.forEach((h, i) => {col.set(h.color); hikerBodyRef.current!.setColorAt(i, col);}); if (hikerBodyRef.current.instanceColor) hikerBodyRef.current.instanceColor.needsUpdate = true;}
  }, [trailHikers]);
  useEffect(() => {
    if (!fireGlowRef.current || geos.campfireGlows.length === 0) return;
    geos.campfireGlows.forEach((g, i) => {
      _dtDummy.position.set(g.x, g.y, g.z);
      _dtDummy.rotation.set(-Math.PI / 2, 0, 0);
      _dtDummy.scale.set(g.scale, g.scale, 1);
      _dtDummy.updateMatrix();
      fireGlowRef.current!.setMatrixAt(i, _dtDummy.matrix);
    });
    fireGlowRef.current.instanceMatrix.needsUpdate = true;
    fireGlowRef.current.computeBoundingSphere();
  }, [geos.campfireGlows, isNight]);
  const hikerAccumRef = useRef(0);
  useFrame(({ clock }, dt) => {
    if (perf.isMobile || perf.isLowSpec || perf.isSoft) {
      hikerAccumRef.current += dt;
      if (hikerAccumRef.current < 1 / 30) return;
      hikerAccumRef.current = 0;
    }
    const elapsed = clock.elapsedTime;
    if (hikerBodyRef.current && hikerPackRef.current && hikerHeadRef.current) {
      _dtDummy.rotation.order = "YXZ";
      for (let i = 0; i < trailHikers.length; i++) {
        const h = trailHikers[i];
        const curve = hunterCurves[h.curveIdx];
        const arg = h.phase + elapsed * h.speed;
        const pingPong = 0.5 - 0.5 * Math.cos(arg);
        const velNorm = Math.sin(arg);
        const turnBlend = THREE.MathUtils.smoothstep(velNorm, -0.20, 0.20);
        curve.getPointAt(pingPong, _dtPos);
        curve.getTangentAt(pingPong, _dtTan);
        const wx = _dtPos.x;
        const wz = _dtPos.z;
        const speedRatio = Math.min(1, Math.abs(velNorm) * 1.45);
        const bob = Math.abs(Math.sin(elapsed * 5.2 + i)) * 0.04 * speedRatio;
        const wy = getWalkableSurfaceHeight(wx, wz) + 0.09 + bob;
        const forwardYaw = Math.atan2(_dtTan.x, _dtTan.z);
        const yaw = forwardYaw + (1 - turnBlend) * Math.PI;
        const yAhead = getWalkableSurfaceHeight(wx + Math.sin(yaw) * 0.4, wz + Math.cos(yaw) * 0.4) + 0.09;
        const slopePitch = -Math.atan2(yAhead - (wy - bob), 0.4) * 0.35;
        _dtDummy.position.set(wx, wy + 0.21, wz);
        _dtDummy.rotation.set(slopePitch, yaw, 0);
        _dtDummy.scale.set(0.175, 0.36, 0.135);
        _dtDummy.updateMatrix();
        hikerBodyRef.current.setMatrixAt(i, _dtDummy.matrix);
        _dtDummy.position.set(wx - Math.sin(yaw) * 0.09, wy + 0.24, wz - Math.cos(yaw) * 0.09);
        _dtDummy.scale.set(0.15, 0.24, 0.105);
        _dtDummy.updateMatrix();
        hikerPackRef.current.setMatrixAt(i, _dtDummy.matrix);
        _dtDummy.position.set(wx, wy + 0.46, wz);
        _dtDummy.scale.set(0.135, 0.135, 0.135);
        _dtDummy.updateMatrix();
        hikerHeadRef.current.setMatrixAt(i, _dtDummy.matrix);
      }
      hikerBodyRef.current.instanceMatrix.needsUpdate = true;
      hikerPackRef.current.instanceMatrix.needsUpdate = true;
      hikerHeadRef.current.instanceMatrix.needsUpdate = true;
    }
  });
  useEffect(() => {
    return () => {
      geos.pavedRuralShoulder.dispose();
      geos.pavedRuralBed.dispose();
      geos.accessShoulder?.dispose();
      geos.accessPaved?.dispose();
      geos.accessDirt?.dispose();
      geos.accessFoot?.dispose();
      geos.pavedAprons?.dispose();
      geos.dirtAprons?.dispose();
      geos.hunterShoulder.dispose();
      geos.hunterPaths.dispose();
      geos.trailProps?.dispose();
    };
  }, [geos]);
  useEffect(() => {return () => {propMat.dispose(); emberMat.dispose();};}, [propMat, emberMat]);
  const hikerPbr = useMemo(
    () => ({
      cotton: getSurfaceTextureSet("cotton"),
      leather: getSurfaceTextureSet("leather"),
      skin: getSurfaceTextureSet("skin"),
      orgGeos: getOrganicAndPropGeos(),
    }),
    []
  );
  return (
    <group name="empire-dirt-roads-and-trails">
      <mesh geometry={geos.pavedRuralShoulder} receiveShadow>
        <meshStandardMaterial color="#7d848f" map={curbPBR.map} normalMap={curbPBR.normalMap} normalScale={new THREE.Vector2(0.4, 0.4)} roughness={0.9} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      <mesh geometry={geos.pavedRuralBed} receiveShadow>
        <meshStandardMaterial
          color="#adb5bf"
          map={asphaltPBR.map}
          normalMap={asphaltPBR.normalMap}
          normalScale={new THREE.Vector2(0.48, 0.48)}
          roughness={0.87}
          metalness={0.03}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      {geos.accessShoulder && (
        <mesh geometry={geos.accessShoulder} receiveShadow>
          <meshStandardMaterial
            color="#7a828c"
            map={curbPBR.map}
            normalMap={curbPBR.normalMap}
            normalScale={new THREE.Vector2(0.35, 0.35)}
            roughness={0.91}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      )}
      {geos.accessPaved && (
        <mesh geometry={geos.accessPaved} receiveShadow>
          <meshStandardMaterial
            color="#b2bac4"
            map={asphaltPBR.map}
            normalMap={asphaltPBR.normalMap}
            normalScale={new THREE.Vector2(0.42, 0.42)}
            roughness={0.88}
            metalness={0.03}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      )}
      {geos.accessDirt && (
        <mesh geometry={geos.accessDirt} receiveShadow>
          <meshStandardMaterial
            color="#a4acb6"
            map={asphaltPBR.map}
            normalMap={asphaltPBR.normalMap}
            normalScale={new THREE.Vector2(0.44, 0.44)}
            roughness={0.89}
            metalness={0.03}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      )}
      {geos.accessFoot && (
        <mesh geometry={geos.accessFoot} receiveShadow>
          <meshStandardMaterial
            color="#9ba3ae"
            map={asphaltPBR.map}
            normalMap={asphaltPBR.normalMap}
            normalScale={new THREE.Vector2(0.4, 0.4)}
            roughness={0.9}
            metalness={0.02}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      )}
      {geos.pavedAprons && (
        <mesh geometry={geos.pavedAprons} receiveShadow>
          <meshStandardMaterial
            color="#98a2ae"
            map={curbPBR.map}
            normalMap={curbPBR.normalMap}
            normalScale={new THREE.Vector2(0.36, 0.36)}
            roughness={0.86}
            metalness={0.04}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      )}
      {geos.dirtAprons && (
        <mesh geometry={geos.dirtAprons} receiveShadow>
          <meshStandardMaterial
            color="#9e9588"
            map={asphaltPBR.map}
            normalMap={asphaltPBR.normalMap}
            normalScale={new THREE.Vector2(0.38, 0.38)}
            roughness={0.91}
            metalness={0.02}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      )}
      <mesh geometry={geos.hunterShoulder} receiveShadow>
        <meshStandardMaterial color="#767e88" map={curbPBR.map} normalMap={curbPBR.normalMap} normalScale={new THREE.Vector2(0.35, 0.35)} roughness={0.92} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      <mesh geometry={geos.hunterPaths} receiveShadow>
        <meshStandardMaterial
          color="#9ca4af"
          map={asphaltPBR.map}
          normalMap={asphaltPBR.normalMap}
          normalScale={new THREE.Vector2(0.46, 0.46)}
          roughness={0.9}
          metalness={0.03}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      {geos.potholes.length > 0 && (
        <instancedMesh ref={potholeRef} args={[getRoadPotholeGeo(), undefined, geos.potholes.length]} receiveShadow frustumCulled={false} raycast={() => null} >
          <meshStandardMaterial color="#ffffff" vertexColors roughness={0.95} metalness={0.02} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
        </instancedMesh>
      )}
      {geos.trailProps && (<mesh geometry={geos.trailProps} material={propMat} castShadow={!perf.isLowSpec && !perf.isMobile && perf.shadows !== false} receiveShadow={!perf.isLowSpec && perf.shadows !== false} />)}
      {trailHikers.length > 0 && (
        <>
          <instancedMesh ref={hikerBodyRef} args={[hikerPbr.orgGeos.pedTorso, undefined, trailHikers.length]} frustumCulled={false}><meshStandardMaterial map={hikerPbr.cotton.map} bumpMap={hikerPbr.cotton.bumpMap} bumpScale={0.02} roughness={0.84} /></instancedMesh>
          <instancedMesh ref={hikerPackRef} args={[hikerPbr.orgGeos.hikerPack, undefined, trailHikers.length]} frustumCulled={false}>
            <meshStandardMaterial color="#785233" map={hikerPbr.leather.map} bumpMap={hikerPbr.leather.bumpMap} bumpScale={0.028} roughness={0.82} />
          </instancedMesh>
          <instancedMesh ref={hikerHeadRef} args={[hikerPbr.orgGeos.pedHead, undefined, trailHikers.length]} frustumCulled={false}>
            <meshStandardMaterial color="#6b4b3a" map={hikerPbr.skin.map} bumpMap={hikerPbr.skin.bumpMap} bumpScale={0.012} roughness={0.72} />
          </instancedMesh>
        </>
      )}
      {isNight && geos.campfireGlows.length > 0 && (
        <instancedMesh ref={fireGlowRef} args={[undefined, undefined, geos.campfireGlows.length]} material={emberMat} raycast={() => null} > <planeGeometry args={[1, 1]} /> </instancedMesh>
      )}
    </group>
  );
});
const _mastTmpVecA = new THREE.Vector3();
const _mastTmpVecB = new THREE.Vector3();
const _mastTmpMid = new THREE.Vector3();
const _mastTmpDir = new THREE.Vector3();
const _mastTmpUp = new THREE.Vector3(0, 1, 0);
const _mastTmpQuat = new THREE.Quaternion();
const _mastTmpMat = new THREE.Matrix4();
const _mastTmpScale = new THREE.Vector3(1, 1, 1);
function makeColoredStrutGeo(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  radius: number,
  hexColor: string,
  segs = 5
): THREE.BufferGeometry {
  _mastTmpVecA.set(ax, ay, az);
  _mastTmpVecB.set(bx, by, bz);
  _mastTmpDir.subVectors(_mastTmpVecB, _mastTmpVecA);
  const rawLen = _mastTmpDir.length();
  const len = Math.max(0.05, Number.isFinite(rawLen) ? rawLen : 0.05);
  _mastTmpMid.addVectors(_mastTmpVecA, _mastTmpVecB).multiplyScalar(0.5);
  if (rawLen > 1e-5 && Number.isFinite(rawLen)) {
    _mastTmpDir.multiplyScalar(1 / rawLen);
    _mastTmpQuat.setFromUnitVectors(_mastTmpUp, _mastTmpDir);
  } else {
    _mastTmpQuat.identity();
  }
  _mastTmpMat.compose(_mastTmpMid, _mastTmpQuat, _mastTmpScale);
  const raw = new THREE.CylinderGeometry(radius, radius, len, segs);
  const g = raw.index ? raw.toNonIndexed() : raw;
  if (g !== raw) raw.dispose();
  g.applyMatrix4(_mastTmpMat);
  const count = g.getAttribute("position").count;
  const cols = new Float32Array(count * 3);
  _ubCol.set(hexColor);
  for (let i = 0; i < count; i++) {
    cols[i * 3] = _ubCol.r;
    cols[i * 3 + 1] = _ubCol.g;
    cols[i * 3 + 2] = _ubCol.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return g;
}
const TelecomMastsLayer = memo(function TelecomMastsLayer({ isNight }: { isNight: boolean }) {
  const perf = useMapPerfProfile();
  const { beaconMat, haloMat } = useMemo(() => {
    const bMat = new THREE.MeshStandardMaterial({color: "#ef4444", emissive: "#ff1e1e", emissiveIntensity: 1.8, roughness: 0.2,});
    const hMat = new THREE.MeshBasicMaterial({color: "#ff3b30", transparent: true, opacity: 0.28, depthWrite: false,});
    return { beaconMat: bMat, haloMat: hMat };
  }, []);
  useEffect(() => {return () => {beaconMat.dispose(); haloMat.dispose();};}, [beaconMat, haloMat]);
  const { towerGeo, hardwareGeo, beacons } = useMemo(() => {
    const reserved: Array<[number, number, number]> = [];
    for (const cf of Object.values(NEW_CORE_FACILITY_SITES)) reserved.push([cf.x, cf.z, 9.0]);
    for (const ef of EXTRA_FACILITY_SITES) reserved.push([ef.x, ef.z, 8.5]);
    for (const b of EMPIRE_BUILDINGS_LIST) reserved.push([b.x, b.z, Math.max(b.hw, b.hd) + 6.0]);
    for (const rs of Object.values(RIVAL_STRONGHOLD_SITES)) reserved.push([rs.x, rs.z, 8.5]);
    for (const [lx, lz] of NEW_LAND_COORDS) reserved.push([lx, lz, 7.5]);
    const isClearForMast = (x: number, z: number) => {
      if (Math.abs(x) > MAP_HALF_W - 14 || Math.abs(z) > MAP_HALF_D - 14) return false;
      if (getCoastSignedDist(x, z) > -10) return false;
      if (getNearestRoadDist(x, z).dist < 4.5) return false;
      if (getSubRoadDist(x, z) < 3.5) return false;
      if (getDirtRoadDist(x, z) < 3.5) return false;
      if (getRailDist(x, z) < 5.0) return false;
      if (getStreamDist(x, z) < 4.5) return false;
      if (getStreamBridgeDist(x, z, true) < 5.0) return false;
      if (getDrivewayApronDist(x, z) < 3.2) return false;
      if (isPointInGreenPitch(x, z)) return false;
      if (isBlockedByMajorSite(x, z, 4.2)) return false;
      if (isBlockedByProceduralBuilding(x, z, 4.0)) return false;
      for (let i = 0; i < reserved.length; i++) {const [rx, rz, rr] = reserved[i]; if ((x - rx) * (x - rx) + (z - rz) * (z - rz) < rr * rr) return false;}
      return true;
    };
    const findMastSpot = (prefX: number, prefZ: number): [number, number] | null => {
      if (isClearForMast(prefX, prefZ)) return [prefX, prefZ];
      for (let r = 2.5; r <= 48; r += 2.5) {
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          const cx = prefX + Math.cos(ang) * r;
          const cz = prefZ + Math.sin(ang) * r;
          if (isClearForMast(cx, cz)) return [cx, cz];
        }
      }
      return null;
    };
    const rawSites: Array<{ x: number; z: number; height: number; yaw: number }> = [
      { x: 46, z: -20, height: 17.5, yaw: 0.35 },
      { x: MOUNTAIN_PEAKS[0].x + 11, z: MOUNTAIN_PEAKS[0].z - 7, height: 19.5, yaw: 1.1 },
      { x: MOUNTAIN_PEAKS[1].x + 5, z: MOUNTAIN_PEAKS[1].z + 4, height: 18.5, yaw: -0.6 },
      { x: 142, z: 54, height: 16.5, yaw: 2.2 },
      { x: -112, z: -16, height: 16.0, yaw: 0.85 },
      { x: -158, z: -126, height: 18.0, yaw: -1.4 },
      { x: 74, z: -116, height: 17.0, yaw: 1.75 },
      { x: 166, z: 124, height: 17.5, yaw: 2.8 },
    ];
    const structParts: THREE.BufferGeometry[] = [];
    const hwParts: THREE.BufferGeometry[] = [];
    const beaconList: Array<{ x: number; y: number; z: number; phase: number }> = [];
    for (let idx = 0; idx < rawSites.length; idx++) {
      const spec = rawSites[idx];
      const spot = findMastSpot(spec.x, spec.z);
      if (!spot) continue;
      const [mx, mz] = spot;
      reserved.push([mx, mz, 10]);
      const my = getObuasiTerrainHeight(mx, mz);
      const h = spec.height;
      const yaw = spec.yaw;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => [mx + lx * cosY + lz * sinY, my + ly, mz - lx * sinY + lz * cosY,];
      structParts.push(makeUrbanColoredBoxGeo(0, 0.16, 0, 5.2, 0.34, 5.2, "#94a3b8", mx, my, mz, yaw), makeUrbanColoredBoxGeo(0, 0.36, 0, 2.7, 0.24, 2.7, "#64748b", mx, my, mz, yaw));
      for (const [fx, fz] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) {structParts.push(makeUrbanColoredBoxGeo(fx, 0.82, fz, 0.12, 1.15, 0.12, "#475569", mx, my, mz, yaw));}
      structParts.push(
        makeUrbanColoredBoxGeo(0, 1.15, -2.4, 4.8, 0.08, 0.08, "#64748b", mx, my, mz, yaw),
        makeUrbanColoredBoxGeo(0, 1.15, 2.4, 4.8, 0.08, 0.08, "#64748b", mx, my, mz, yaw),
        makeUrbanColoredBoxGeo(-2.4, 1.15, 0, 0.08, 0.08, 4.8, "#64748b", mx, my, mz, yaw),
        makeUrbanColoredBoxGeo(2.4, 1.15, 0, 0.08, 0.08, 4.8, "#64748b", mx, my, mz, yaw)
      );
      structParts.push(
        makeUrbanColoredBoxGeo(1.65, 1.05, -0.75, 1.45, 1.48, 1.95, "#e2e8f0", mx, my, mz, yaw),
        makeUrbanColoredBoxGeo(1.65, 1.84, -0.75, 1.60, 0.12, 2.10, "#475569", mx, my, mz, yaw),
        makeUrbanColoredBoxGeo(0.92, 0.96, -0.75, 0.08, 1.08, 0.65, "#334155", mx, my, mz, yaw),
        makeUrbanColoredBoxGeo(1.65, 1.12, 0.28, 0.56, 0.52, 0.26, "#cbd5e1", mx, my, mz, yaw),
        makeUrbanColoredBoxGeo(-1.55, 0.78, 1.35, 1.18, 0.92, 0.78, "#eab308", mx, my, mz, yaw),
        makeUrbanColoredBoxGeo(-1.55, 1.28, 1.35, 0.24, 0.14, 0.62, "#1e293b", mx, my, mz, yaw)
      );
      const tiers = 5;
      const baseHalf = 1.12;
      const topHalf = 0.26;
      const baseY = 0.44;
      for (let t = 0; t < tiers; t++) {
        const f0 = t / tiers;
        const f1 = (t + 1) / tiers;
        const y0 = baseY + f0 * h;
        const y1 = baseY + f1 * h;
        const r0 = THREE.MathUtils.lerp(baseHalf, topHalf, f0);
        const r1 = THREE.MathUtils.lerp(baseHalf, topHalf, f1);
        const bandColor = t % 2 === 0 ? "#dc2626" : "#f8fafc";
        const legRad = THREE.MathUtils.lerp(0.095, 0.055, f0);
        const braceRad = THREE.MathUtils.lerp(0.048, 0.032, f0);
        const c0: Array<[number, number, number]> = [toWorld(-r0, y0, -r0), toWorld(r0, y0, -r0), toWorld(r0, y0, r0), toWorld(-r0, y0, r0),];
        const c1: Array<[number, number, number]> = [toWorld(-r1, y1, -r1), toWorld(r1, y1, -r1), toWorld(r1, y1, r1), toWorld(-r1, y1, r1),];
        for (let k = 0; k < 4; k++) {
          const kn = (k + 1) % 4;
          structParts.push(makeColoredStrutGeo(c0[k][0], c0[k][1], c0[k][2], c1[k][0], c1[k][1], c1[k][2], legRad, bandColor, 5));
          structParts.push(makeColoredStrutGeo(c1[k][0], c1[k][1], c1[k][2], c1[kn][0], c1[kn][1], c1[kn][2], braceRad, bandColor, 4));
          structParts.push(
            makeColoredStrutGeo(c0[k][0], c0[k][1], c0[k][2], c1[kn][0], c1[kn][1], c1[kn][2], braceRad * 0.85, bandColor, 4),
            makeColoredStrutGeo(c0[kn][0], c0[kn][1], c0[kn][2], c1[k][0], c1[k][1], c1[k][2], braceRad * 0.85, bandColor, 4)
          );
        }
      }
      const crownY = baseY + h;
      hwParts.push(makeUrbanColoredCylGeo(0, crownY - 0.12, 0, 0.82, 0.82, 0.14, 8, "#475569", mx, my, mz, yaw), makeUrbanColoredCylGeo(0, crownY + 1.15, 0, 0.025, 0.06, 2.35, 6, "#cbd5e1", mx, my, mz, yaw));
      for (const panelH of [crownY + 0.35, crownY - 1.95]) {
        const panelR = panelH > crownY ? 0.68 : 0.78;
        for (let s = 0; s < 3; s++) {
          const sa = (s / 3) * Math.PI * 2 + 0.25;
          const pxL = Math.cos(sa) * panelR;
          const pzL = Math.sin(sa) * panelR;
          hwParts.push(makeUrbanColoredBoxGeo(pxL, panelH, pzL, 0.28, 1.35, 0.16, "#f8fafc", mx, my, mz, yaw + sa));
        }
      }
      for (let d = 0; d < 2; d++) {
        const dishY = crownY - 3.6 - d * 2.2;
        const dishAng = yaw + d * 2.15 + 0.5;
        const dishDist = 0.72 + d * 0.12;
        const dx = mx + Math.sin(dishAng) * dishDist;
        const dz = mz + Math.cos(dishAng) * dishDist;
        const rawDish = new THREE.CylinderGeometry(0.68, 0.56, 0.22, 10);
        rawDish.rotateX(Math.PI / 2);
        hwParts.push(finalizeUrbanPartGeo(rawDish, 0, dishY, 0, "#f1f5f9", dx, my, dz, dishAng));
        const rawRim = new THREE.CylinderGeometry(0.71, 0.71, 0.08, 10);
        rawRim.rotateX(Math.PI / 2);
        hwParts.push(finalizeUrbanPartGeo(rawRim, 0, dishY, 0.12, "#94a3b8", dx, my, dz, dishAng));
      }
      beaconList.push({x: mx, y: my + crownY + 2.32, z: mz, phase: idx * 0.85,});
    }
    const mergedTower = structParts.length > 0 ? mergeGeometries(structParts, false) : null;
    for (const p of structParts) p.dispose();
    const mergedHw = hwParts.length > 0 ? mergeGeometries(hwParts, false) : null;
    for (const p of hwParts) p.dispose();
    return { towerGeo: mergedTower, hardwareGeo: mergedHw, beacons: beaconList };
  }, []);
  useEffect(() => {return () => {towerGeo?.dispose(); hardwareGeo?.dispose();};}, [towerGeo, hardwareGeo]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const blink = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.4), 3);
    beaconMat.emissiveIntensity = isNight ? 1.2 + blink * 2.6 : 0.45 + blink * 1.1;
    haloMat.opacity = isNight ? 0.18 + blink * 0.55 : 0.08 + blink * 0.22;
  });
  if (!towerGeo) return null;
  return (
    <group name="obuasi-telecom-masts">
      <mesh geometry={towerGeo} castShadow={!perf.isLowSpec && !perf.isMobile && perf.shadows !== false} receiveShadow={!perf.isLowSpec && perf.shadows !== false} >
        <meshStandardMaterial vertexColors roughness={0.62} metalness={0.28} />
      </mesh>
      {hardwareGeo && (<mesh geometry={hardwareGeo} castShadow={!perf.isLowSpec && !perf.isMobile && perf.shadows !== false} > <meshStandardMaterial vertexColors roughness={0.38} metalness={0.55} /> </mesh>)}
      {beacons.map((b, i) => (
        <group key={`telecom_beacon_${i}`} position={[b.x, b.y, b.z]}>
          <mesh material={beaconMat}><sphereGeometry args={[0.22, 8, 8]} /></mesh>
          <mesh material={haloMat} raycast={() => null}> <sphereGeometry args={[0.56, 8, 8]} /> </mesh>
        </group>
      ))}
    </group>
  );
});
interface GalamseyMinerAnim {
  x: number;
  y: number;
  z: number;
  yaw: number;
  role: "panner" | "shoveler" | "carrier";
  phase: number;
  shirtColor: string;
  pantsColor: string;
  hatColor: string;
}
const _galDummy = new THREE.Object3D();
const _galCol = new THREE.Color();
const GalamseyRiverbedLayer = memo(function GalamseyRiverbedLayer({ isNight }: { isNight: boolean }) {
  const perf = useMapPerfProfile();
  const torsoRef = useRef<THREE.InstancedMesh>(null);
  const legsRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const hatRef = useRef<THREE.InstancedMesh>(null);
  const toolRef = useRef<THREE.InstancedMesh>(null);
  const { mudGeo, campGeo, miners } = useMemo(() => {
    const mudParts: THREE.BufferGeometry[] = [];
    const campParts: THREE.BufferGeometry[] = [];
    const minerList: GalamseyMinerAnim[] = [];
    const shirtPalette = ["#f97316", "#eab308", "#dc2626", "#2563eb", "#16a34a", "#f8fafc", "#a855f7", "#06b6d4"];
    const pantsPalette = ["#1e293b", "#3f3f46", "#3b2f26", "#1e3a5f", "#4b5563"];
    const tarpPalette = ["#1d4ed8", "#0284c7", "#ea580c", "#ca8a04"];
    const placements = getGalamseySitePlacements();
    for (let sIdx = 0; sIdx < placements.length; sIdx++) {
      const site = placements[sIdx];
      const { streamX, streamZ, bankX, bankZ, ux, uz, nx, nz, yawToWater } = site;
      const bankY = getObuasiTerrainHeight(bankX, bankZ);
      const waterY = getObuasiTerrainHeight(streamX, streamZ);
      const shoreX = streamX + nx * 1.65;
      const shoreZ = streamZ + nz * 1.65;
      const shoreY = getObuasiTerrainHeight(shoreX, shoreZ);
      if (!Number.isFinite(bankY) || !Number.isFinite(waterY) || !Number.isFinite(shoreY)) continue;
      mudParts.push(
        makeUrbanColoredCylGeo(0, 0.05, 0, 0.92, 1.12, 0.08, 9, "#a16207", shoreX, shoreY, shoreZ, yawToWater),
        makeUrbanColoredCylGeo(0, 0.04, 0, 0.72, 0.90, 0.07, 8, "#b45309", shoreX + ux * 1.35, shoreY, shoreZ + uz * 1.35, yawToWater),
        makeUrbanColoredCylGeo(0, 0.04, 0, 0.68, 0.85, 0.07, 8, "#92400e", shoreX - ux * 1.25, shoreY, shoreZ - uz * 1.25, yawToWater),
        makeUrbanColoredCylGeo(0, 0.05, 0, 2.25, 2.55, 0.12, 10, "#7c2d12", bankX, bankY, bankZ, yawToWater),
        makeUrbanColoredCylGeo(-0.55, 0.08, 0.75, 1.10, 1.25, 0.11, 10, "#854d0e", bankX, bankY, bankZ, yawToWater),
        makeUrbanColoredCylGeo(-0.55, 0.11, 0.75, 0.86, 0.95, 0.08, 10, "#ca8a04", bankX, bankY, bankZ, yawToWater),
        makeUrbanColoredConeGeo(1.85, 0.44, -0.95, 1.05, 0.88, 7, "#9a3412", bankX, bankY, bankZ, yawToWater + 0.4),
        makeUrbanColoredConeGeo(0.95, 0.34, -1.75, 0.86, 0.68, 7, "#b45309", bankX, bankY, bankZ, yawToWater + 1.1),
        makeUrbanColoredConeGeo(-1.85, 0.30, -1.35, 0.78, 0.60, 7, "#78350f", bankX, bankY, bankZ, yawToWater + 1.9)
      );
      const exYaw = yawToWater - 0.38;
      campParts.push(
        makeUrbanColoredBoxGeo(1.25, 0.18, 0.25, 0.30, 0.34, 1.48, "#1e293b", bankX, bankY, bankZ, exYaw),
        makeUrbanColoredBoxGeo(2.05, 0.18, 0.25, 0.30, 0.34, 1.48, "#1e293b", bankX, bankY, bankZ, exYaw),
        makeUrbanColoredBoxGeo(1.65, 0.22, 0.25, 0.62, 0.24, 1.12, "#334155", bankX, bankY, bankZ, exYaw),
        makeUrbanColoredBoxGeo(1.65, 0.56, 0.15, 1.04, 0.48, 1.32, "#f59e0b", bankX, bankY, bankZ, exYaw),
        makeUrbanColoredBoxGeo(1.65, 0.54, -0.58, 1.02, 0.46, 0.34, "#1e293b", bankX, bankY, bankZ, exYaw),
        makeUrbanColoredBoxGeo(1.36, 1.02, 0.35, 0.46, 0.62, 0.66, "#d97706", bankX, bankY, bankZ, exYaw),
        makeUrbanColoredBoxGeo(1.36, 1.04, 0.42, 0.40, 0.42, 0.54, "#38bdf8", bankX, bankY, bankZ, exYaw)
      );
      const boomRaw = new THREE.BoxGeometry(0.24, 0.28, 1.65);
      boomRaw.rotateX(-0.48);
      campParts.push(finalizeUrbanPartGeo(boomRaw, 1.78, 1.05, 1.15, "#f59e0b", bankX, bankY, bankZ, exYaw));
      const stickRaw = new THREE.BoxGeometry(0.20, 0.22, 1.25);
      stickRaw.rotateX(0.62);
      campParts.push(finalizeUrbanPartGeo(stickRaw, 1.78, 0.92, 2.02, "#d97706", bankX, bankY, bankZ, exYaw));
      campParts.push(makeUrbanColoredBoxGeo(1.78, 0.38, 2.38, 0.48, 0.36, 0.44, "#334155", bankX, bankY, bankZ, exYaw));
      for (let cIdx = 0; cIdx < 2; cIdx++) {
        const sx = -0.35 - cIdx * 0.98;
        const sz = 0.05 - cIdx * 0.18;
        const sluiceRaw = new THREE.BoxGeometry(0.68, 0.12, 2.05);
        sluiceRaw.rotateX(0.24);
        campParts.push(finalizeUrbanPartGeo(sluiceRaw, sx, 0.58, sz + 0.55, "#78350f", bankX, bankY, bankZ, yawToWater));
        const matRaw = new THREE.BoxGeometry(0.54, 0.05, 1.90);
        matRaw.rotateX(0.24);
        campParts.push(finalizeUrbanPartGeo(matRaw, sx, 0.65, sz + 0.55, "#15803d", bankX, bankY, bankZ, yawToWater));
        campParts.push(
          makeUrbanColoredBoxGeo(sx, 0.92, sz - 0.38, 0.76, 0.42, 0.56, "#475569", bankX, bankY, bankZ, yawToWater),
          makeUrbanColoredBoxGeo(sx, 0.88, sz - 0.88, 0.48, 0.44, 0.44, "#dc2626", bankX, bankY, bankZ, yawToWater),
          makeUrbanColoredCylGeo(sx + 0.28, 0.88, sz - 0.88, 0.22, 0.22, 0.10, 8, "#1e293b", bankX, bankY, bankZ, yawToWater),
          makeUrbanColoredBoxGeo(sx - 0.28, 0.46, sz - 0.32, 0.10, 0.92, 0.10, "#5c3a1e", bankX, bankY, bankZ, yawToWater),
          makeUrbanColoredBoxGeo(sx + 0.28, 0.46, sz - 0.32, 0.10, 0.92, 0.10, "#5c3a1e", bankX, bankY, bankZ, yawToWater),
          makeUrbanColoredBoxGeo(sx - 0.28, 0.26, sz + 1.32, 0.09, 0.52, 0.09, "#5c3a1e", bankX, bankY, bankZ, yawToWater),
          makeUrbanColoredBoxGeo(sx + 0.28, 0.26, sz + 1.32, 0.09, 0.52, 0.09, "#5c3a1e", bankX, bankY, bankZ, yawToWater)
        );
      }
      const tarpCol = tarpPalette[sIdx % tarpPalette.length];
      campParts.push(
        makeUrbanColoredBoxGeo(-1.55, 0.26, 1.35, 0.56, 0.38, 0.42, "#ea580c", bankX, bankY, bankZ, yawToWater + 0.2),
        makeUrbanColoredBoxGeo(-1.55, 0.10, 1.35, 0.72, 0.10, 0.56, "#5c3a1e", bankX, bankY, bankZ, yawToWater + 0.2),
        makeUrbanColoredBoxGeo(-1.45, 0.13, 2.15, 0.09, 0.09, 1.45, "#1e293b", bankX, bankY, bankZ, yawToWater + 0.1),
        makeUrbanColoredBoxGeo(-0.95, 0.38, 0.45, 0.08, 0.08, 1.55, "#1e293b", bankX, bankY, bankZ, yawToWater - 0.45),
        makeUrbanColoredBoxGeo(-0.45, 0.14, 2.38, 0.52, 0.20, 0.30, "#d6d3d1", bankX, bankY, bankZ, yawToWater + 0.08),
        makeUrbanColoredBoxGeo(0.12, 0.14, 2.42, 0.52, 0.20, 0.30, "#e7e5e4", bankX, bankY, bankZ, yawToWater - 0.10),
        makeUrbanColoredBoxGeo(0.68, 0.14, 2.36, 0.52, 0.20, 0.30, "#d6d3d1", bankX, bankY, bankZ, yawToWater + 0.14),
        makeUrbanColoredBoxGeo(0.25, 0.14, -1.75, 0.48, 0.22, 0.32, "#f1f5f9", bankX, bankY, bankZ, yawToWater + 0.15),
        makeUrbanColoredBoxGeo(0.75, 0.14, -1.72, 0.48, 0.22, 0.32, "#e2e8f0", bankX, bankY, bankZ, yawToWater - 0.12),
        makeUrbanColoredBoxGeo(0.50, 0.34, -1.74, 0.46, 0.20, 0.30, "#f8fafc", bankX, bankY, bankZ, yawToWater + 0.05),
        makeUrbanColoredCylGeo(0.55, 0.38, -0.95, 0.28, 0.28, 0.76, 8, "#1d4ed8", bankX, bankY, bankZ, yawToWater),
        makeUrbanColoredBoxGeo(0.98, 0.20, -0.88, 0.22, 0.38, 0.18, "#facc15", bankX, bankY, bankZ, yawToWater + 0.35),
        makeUrbanColoredBoxGeo(-2.15, 0.82, -1.85, 0.08, 1.64, 0.08, "#5c3a1e", bankX, bankY, bankZ, yawToWater),
        makeUrbanColoredBoxGeo(-0.65, 0.82, -1.85, 0.08, 1.64, 0.08, "#5c3a1e", bankX, bankY, bankZ, yawToWater),
        makeUrbanColoredBoxGeo(-2.15, 0.74, -0.65, 0.08, 1.48, 0.08, "#5c3a1e", bankX, bankY, bankZ, yawToWater),
        makeUrbanColoredBoxGeo(-0.65, 0.74, -0.65, 0.08, 1.48, 0.08, "#5c3a1e", bankX, bankY, bankZ, yawToWater),
        makeUrbanColoredBoxGeo(-1.40, 1.58, -1.25, 1.75, 0.07, 1.45, tarpCol, bankX, bankY, bankZ, yawToWater)
      );
      const cosY = Math.cos(yawToWater);
      const sinY = Math.sin(yawToWater);
      const placeMiner = (
        lx: number,
        lz: number,
        role: "panner" | "shoveler" | "carrier",
        faceOffset: number,
        mIdx: number
      ) => {
        const wx = bankX + lx * cosY + lz * sinY;
        const wz = bankZ - lx * sinY + lz * cosY;
        const wy = getObuasiTerrainHeight(wx, wz);
        if (!Number.isFinite(wy)) return;
        minerList.push({
          x: wx,
          y: wy,
          z: wz,
          yaw: yawToWater + faceOffset,
          role,
          phase: sIdx * 1.6 + mIdx * 1.15,
          shirtColor: shirtPalette[(sIdx * 3 + mIdx) % shirtPalette.length],
          pantsColor: pantsPalette[(sIdx + mIdx) % pantsPalette.length],
          hatColor: mIdx % 3 === 0 ? "#facc15" : mIdx % 3 === 1 ? "#f97316" : "#38bdf8",
        });
      };
      placeMiner(-0.35, 2.65, "panner", 0.18, 0);
      placeMiner(0.85, 2.55, "panner", -0.24, 1);
      placeMiner(0.45, -0.35, "shoveler", -1.35, 2);
      placeMiner(-1.85, -0.30, "shoveler", 1.25, 3);
      placeMiner(-0.75, 1.15, "panner", 0.45, 4);
      placeMiner(0.65, -1.25, "carrier", -0.65, 5);
    }
    const mergedMud = mudParts.length > 0 ? mergeGeometries(mudParts, false) : null;
    for (const p of mudParts) p.dispose();
    const mergedCamp = campParts.length > 0 ? mergeGeometries(campParts, false) : null;
    for (const p of campParts) p.dispose();
    return { mudGeo: mergedMud, campGeo: mergedCamp, miners: minerList };
  }, []);
  useEffect(() => {return () => {mudGeo?.dispose(); campGeo?.dispose();};}, [mudGeo, campGeo]);
  useEffect(() => {
    if (!torsoRef.current || !legsRef.current || !hatRef.current || !toolRef.current) return;
    for (let i = 0; i < miners.length; i++) {
      const m = miners[i];
      _galCol.set(m.shirtColor);
      torsoRef.current.setColorAt(i, _galCol);
      _galCol.set(m.pantsColor);
      legsRef.current.setColorAt(i, _galCol);
      _galCol.set(m.hatColor);
      hatRef.current.setColorAt(i, _galCol);
      _galCol.set(m.role === "panner" ? "#eab308" : m.role === "carrier" ? "#f1f5f9" : "#94a3b8");
      toolRef.current.setColorAt(i, _galCol);
    }
    if (torsoRef.current.instanceColor) torsoRef.current.instanceColor.needsUpdate = true;
    if (legsRef.current.instanceColor) legsRef.current.instanceColor.needsUpdate = true;
    if (hatRef.current.instanceColor) hatRef.current.instanceColor.needsUpdate = true;
    if (toolRef.current.instanceColor) toolRef.current.instanceColor.needsUpdate = true;
  }, [miners]);
  const minerAccumRef = useRef(1.0);
  useFrame(({ clock }, delta) => {
    if (!torsoRef.current || !legsRef.current || !headRef.current || !hatRef.current || !toolRef.current) return;
    const minInterval = LIVE_ZOOM_LOD.tier === "far" ? 0.10 : 0.05;
    minerAccumRef.current += Math.min(0.1, delta || 0.033);
    if (minerAccumRef.current < minInterval) return;
    minerAccumRef.current = 0;
    const t = clock.elapsedTime;
    const S = 0.68;
    for (let i = 0; i < miners.length; i++) {
      const m = miners[i];
      const cyc = t * (m.role === "panner" ? 3.2 : 2.4) + m.phase;
      const isPanner = m.role === "panner";
      const crouchDrop = isPanner ? 0.16 * S : 0.0;
      const bendPitch = isPanner ? 0.42 + Math.sin(cyc) * 0.08 : 0.18 + Math.max(0, Math.sin(cyc)) * 0.45;
      const torsoYaw = m.yaw + (isPanner ? Math.sin(cyc * 0.5) * 0.16 : Math.cos(cyc) * 0.22);
      _galDummy.position.set(m.x, m.y + 0.22 * S - crouchDrop * 0.45, m.z);
      _galDummy.rotation.set(0, m.yaw, 0);
      _galDummy.scale.set(0.28 * S, (isPanner ? 0.34 : 0.44) * S, 0.22 * S);
      _galDummy.updateMatrix();
      legsRef.current.setMatrixAt(i, _galDummy.matrix);
      const fwdX = Math.sin(torsoYaw);
      const fwdZ = Math.cos(torsoYaw);
      _galDummy.position.set(m.x + fwdX * bendPitch * 0.16 * S, m.y + 0.58 * S - crouchDrop, m.z + fwdZ * bendPitch * 0.16 * S);
      _galDummy.rotation.set(bendPitch, torsoYaw, 0);
      _galDummy.scale.set(0.34 * S, 0.42 * S, 0.22 * S);
      _galDummy.updateMatrix();
      torsoRef.current.setMatrixAt(i, _galDummy.matrix);
      const hx = m.x + fwdX * bendPitch * 0.28 * S;
      const hy = m.y + 0.90 * S - crouchDrop * 1.05;
      const hz = m.z + fwdZ * bendPitch * 0.28 * S;
      _galDummy.position.set(hx, hy, hz);
      _galDummy.rotation.set(bendPitch * 0.45, torsoYaw, 0);
      _galDummy.scale.set(0.22 * S, 0.22 * S, 0.22 * S);
      _galDummy.updateMatrix();
      headRef.current.setMatrixAt(i, _galDummy.matrix);
      _galDummy.position.set(hx, hy + 0.11 * S, hz);
      _galDummy.rotation.set(bendPitch * 0.45, torsoYaw, 0);
      _galDummy.scale.set(0.26 * S, 0.10 * S, 0.26 * S);
      _galDummy.updateMatrix();
      hatRef.current.setMatrixAt(i, _galDummy.matrix);
      if (isPanner) {
        const swirlX = Math.cos(cyc * 1.4) * 0.09 * S;
        const swirlZ = Math.sin(cyc * 1.4) * 0.09 * S;
        _galDummy.position.set(m.x + fwdX * 0.42 * S + swirlX, m.y + 0.32 * S + Math.sin(cyc * 2.0) * 0.025, m.z + fwdZ * 0.42 * S + swirlZ);
        _galDummy.rotation.set(Math.sin(cyc * 1.4) * 0.18, torsoYaw, Math.cos(cyc * 1.4) * 0.18);
        _galDummy.scale.set(0.44 * S, 0.08 * S, 0.44 * S);
      } else {
        const heave = Math.sin(cyc);
        _galDummy.position.set(m.x + fwdX * (0.40 + heave * 0.16) * S, m.y + (0.44 + Math.max(0, -heave) * 0.24) * S, m.z + fwdZ * (0.40 + heave * 0.16) * S);
        _galDummy.rotation.set(0.75 + heave * 0.55, torsoYaw, 0);
        _galDummy.scale.set(0.10 * S, 0.88 * S, 0.22 * S);
      }
      _galDummy.updateMatrix();
      toolRef.current.setMatrixAt(i, _galDummy.matrix);
    }
    legsRef.current.instanceMatrix.needsUpdate = true;
    torsoRef.current.instanceMatrix.needsUpdate = true;
    headRef.current.instanceMatrix.needsUpdate = true;
    hatRef.current.instanceMatrix.needsUpdate = true;
    toolRef.current.instanceMatrix.needsUpdate = true;
  });
  if (!mudGeo && !campGeo) return null;
  return (
    <group name="obuasi-galamsey-riverbeds">
      {mudGeo && (
        <mesh geometry={mudGeo} receiveShadow={!perf.isLowSpec && perf.shadows !== false}>
          <meshStandardMaterial vertexColors roughness={0.82} metalness={0.06} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
        </mesh>
      )}
      {campGeo && (
        <mesh geometry={campGeo} castShadow={!perf.isLowSpec && !perf.isMobile && perf.shadows !== false} receiveShadow={!perf.isLowSpec && perf.shadows !== false} >
          <meshStandardMaterial vertexColors roughness={0.78} metalness={0.14} emissive={isNight ? "#1a1208" : "#000000"} emissiveIntensity={isNight ? 0.14 : 0} />
        </mesh>
      )}
      {miners.length > 0 && (
        <>
          <instancedMesh ref={legsRef} args={[undefined, undefined, miners.length]} frustumCulled={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial roughness={0.88} flatShading /></instancedMesh>
          <instancedMesh ref={torsoRef} args={[undefined, undefined, miners.length]} frustumCulled={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial roughness={0.82} flatShading /></instancedMesh>
          <instancedMesh ref={headRef} args={[undefined, undefined, miners.length]} frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#5c3a28" roughness={0.82} flatShading />
          </instancedMesh>
          <instancedMesh ref={hatRef} args={[undefined, undefined, miners.length]} frustumCulled={false}><cylinderGeometry args={[0.52, 0.58, 1, 8]} /><meshStandardMaterial roughness={0.65} flatShading /></instancedMesh>
          <instancedMesh ref={toolRef} args={[undefined, undefined, miners.length]} frustumCulled={false}>
            <cylinderGeometry args={[0.5, 0.36, 1, 8]} />
            <meshStandardMaterial roughness={0.45} metalness={0.45} flatShading />
          </instancedMesh>
        </>
      )}
    </group>
  );
});
export default ObuasiEmpireScene;
