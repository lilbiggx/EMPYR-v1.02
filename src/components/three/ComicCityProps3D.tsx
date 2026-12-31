import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  APARTMENT_MAP_SITES,
  BIG_MAN_MAP_SITES,
  CONFIDANTE_MAP_SITES,
  EMPIRE_BUILDINGS_LIST,
  EXTRA_FACILITY_SITES,
  MAP_HALF_D,
  MAP_HALF_W,
  NEW_CORE_FACILITY_SITES,
  NEW_FACILITY_COORDS,
  NEW_LAND_COORDS,
  PRIMARY_HIGHWAYS,
  RIVAL_STRONGHOLD_SITES,
  SECONDARY_ROADS,
  SUBROADS,
  getCoastSignedDist,
  getDirtRoadDist,
  getDrivewayApronDist,
  getNearestRoadDist,
  getObuasiTerrainHeight,
  getRailDist,
  getRoadSurfaceHeight,
  getStreamBridgeDist,
  getStreamDist,
  getSubRoadDist,
  getUrbanClusterAt,
  isPointInGreenPitch,
} from "./ObuasiMapData";
import { getCachedObuasiRoadGraph } from "./ObuasiTrafficSystem";
import {
  SpatialCircleGrid,
  isBlockedByMajorSite,
  isBlockedByProceduralBuilding,
  isPointInRailCrossingZone,
} from "./ObuasiSpatialRegistry";
import {applyDepthDesaturationShader, canvasToSafeDataTexture, toonRamp, useMapPerfProfile,} from "./pixel";
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
interface SamplePt {
  x: number;
  z: number;
  yaw: number;
}
function sampleRoadPolyline(pts: Array<[number, number]>, step: number): SamplePt[] {
  const out: SamplePt[] = [];
  if (pts.length < 2) return out;
  let carry = step * 0.5;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.001) continue;
    const yaw = Math.atan2(dx, dz);
    let d = carry;
    while (d <= segLen) {
      const t = d / segLen;
      out.push({ x: ax + dx * t, z: az + dz * t, yaw });
      d += step;
    }
    carry = d - segLen;
  }
  return out;
}
function buildStripedAwningTex(): THREE.DataTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext("2d");
  if (ctx) {
    const stripes = 8;
    const sw = c.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#fff9eb" : "#f2d694";
      ctx.fillRect(i * sw, 0, sw, c.height);
      ctx.strokeStyle = "#2b1d14";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i * sw, 0);
      ctx.lineTo(i * sw, c.height);
      ctx.stroke();
    }
    ctx.fillStyle = "#ce1126";
    ctx.fillRect(0, c.height - 12, c.width, 4);
    ctx.fillStyle = "#fcd116";
    ctx.fillRect(0, c.height - 8, c.width, 4);
    ctx.fillStyle = "#006b3f";
    ctx.fillRect(0, c.height - 4, c.width, 4);
    ctx.strokeStyle = "#241811";
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, c.width - 3, c.height - 3);
  }
  return canvasToSafeDataTexture(c);
}
function buildComicSignboardTex(): THREE.DataTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#fffaf0";
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = "#ce1126";
    ctx.fillRect(8, 8, 80, 12);
    ctx.fillStyle = "#fcd116";
    ctx.fillRect(88, 8, 80, 12);
    ctx.fillStyle = "#006b3f";
    ctx.fillRect(168, 8, 80, 12);
    ctx.fillStyle = "#14110f";
    ctx.fillRect(123, 10, 10, 8);
    ctx.strokeStyle = "#1c140e";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.strokeStyle = "rgba(255,250,240,0.72)";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 24, 232, 60);
    ctx.fillStyle = "#fffdf7";
    ctx.fillRect(22, 32, 56, 12);
    ctx.fillRect(22, 50, 42, 10);
    ctx.fillRect(22, 66, 60, 10);
    ctx.fillRect(94, 32, 18, 44);
    ctx.fillRect(120, 32, 48, 14);
    ctx.fillRect(120, 52, 38, 22);
    ctx.fillRect(180, 32, 54, 14);
    ctx.fillRect(180, 52, 54, 10);
    ctx.fillRect(180, 68, 34, 8);
  }
  return canvasToSafeDataTexture(c);
}
interface TransformItem {
  x: number;
  y: number;
  z: number;
  yaw: number;
  sx: number;
  sy: number;
  sz: number;
  color: string;
}
interface SkybridgeItem {
  x: number;
  y: number;
  z: number;
  yaw: number;
  span: number;
}
interface RooftopFeatureSite {
  x: number;
  y: number;
  z: number;
  yaw: number;
  kind: "tennis" | "parking";
}
const AWNING_COLORS = ["#ce1126", "#eab308", "#006b3f", "#1d4ed8", "#ea580c", "#b91c1c"];
const SIGN_COLORS = ["#facc15", "#dc2626", "#15803d", "#1d4ed8", "#ea580c", "#eab308"];
const KIOSK_ROOF_COLORS = ["#eab308", "#b91c1c", "#15803d", "#1d4ed8"];
const CRATE_COLORS = ["#c88844", "#a86c34", "#d9a05b", "#15803d", "#c2410c"];
const CAR_COLORS = ["#f8fafc", "#dc2626", "#f59e0b", "#1d4ed8", "#334155", "#15803d"];
function setInstancedTransforms(
  mesh: THREE.InstancedMesh | null,
  items: TransformItem[],
  applyColor = true
) {
  if (!mesh || items.length === 0) return;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(0, it.yaw, 0);
    dummy.scale.set(it.sx, it.sy, it.sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (applyColor) {col.set(it.color); mesh.setColorAt(i, col);}
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (applyColor && mesh.instanceColor) {mesh.instanceColor.needsUpdate = true;}
  mesh.computeBoundingSphere();
}
export const ComicCityProps3D = memo(function ComicCityProps3D({ isNight }: { isNight: boolean }) {
  const perf = useMapPerfProfile();
  const {kioskBodies, kioskRoofs, awnings, signPanels, signPoles, planterBoxes, planterBushes, crates, roofHvac, skybridges, featureSites,} = useMemo(() => {
    const rng = mulberry32(20261213);
    const maxScale = perf.isMobile ? 0.65 : 1.0;
    const reserved: Array<[number, number, number]> = [];
    for (const [px, pz] of NEW_LAND_COORDS) reserved.push([px, pz, 4.4]);
    for (const [fx, fz] of NEW_FACILITY_COORDS) reserved.push([fx, fz, 4.4]);
    for (const cf of Object.values(NEW_CORE_FACILITY_SITES)) reserved.push([cf.x, cf.z, 5.8]);
    for (const ef of EXTRA_FACILITY_SITES) reserved.push([ef.x, ef.z, 5.6]);
    for (const b of EMPIRE_BUILDINGS_LIST) {reserved.push([b.x, b.z, Math.max(b.hw, b.hd) + (b.source === "mega" ? 3.8 : 2.1)]);}
    for (const rs of Object.values(RIVAL_STRONGHOLD_SITES)) reserved.push([rs.x, rs.z, 5.4]);
    for (const cs of CONFIDANTE_MAP_SITES) reserved.push([cs.x, cs.z, 5.4]);
    for (const bm of BIG_MAN_MAP_SITES) reserved.push([bm.x, bm.z, 5.6]);
    for (const apt of APARTMENT_MAP_SITES) reserved.push([apt.x, apt.z, 5.8]);
    const isClearSidewalk = (x: number, z: number, roadPad = 0.85, propR = 0.95) => {
      if (Math.abs(x) > MAP_HALF_W - 8 || Math.abs(z) > MAP_HALF_D - 8) return false;
      if (getCoastSignedDist(x, z) > -5.8) return false;
      if (isPointInGreenPitch(x, z)) return false;
      if (getNearestRoadDist(x, z).dist < roadPad) return false;
      if (getSubRoadDist(x, z) < Math.min(roadPad, 0.72)) return false;
      if (getDirtRoadDist(x, z) < 0.85) return false;
      if (getRailDist(x, z) < 2.6 + propR) return false;
      if (isPointInRailCrossingZone(x, z, 4.8 + propR)) return false;
      if (getStreamDist(x, z) < 1.7 + propR) return false;
      if (getStreamBridgeDist(x, z, true) < 2.6 + propR) return false;
      if (getDrivewayApronDist(x, z) < 1.25 + propR) return false;
      if (isBlockedByMajorSite(x, z, propR + 0.45)) return false;
      if (isBlockedByProceduralBuilding(x, z, propR + 0.25)) return false;
      for (let i = 0; i < reserved.length; i++) {
        const dx = x - reserved[i][0];
        const dz = z - reserved[i][1];
        const rr = reserved[i][2];
        if (dx * dx + dz * dz < rr * rr) return false;
      }
      return true;
    };
    const _kioskBodies: TransformItem[] = [];
    const _kioskRoofs: TransformItem[] = [];
    const _awnings: TransformItem[] = [];
    const _signPanels: TransformItem[] = [];
    const _signPoles: TransformItem[] = [];
    const _planterBoxes: TransformItem[] = [];
    const _planterBushes: TransformItem[] = [];
    const _crates: TransformItem[] = [];
    const _roofHvac: TransformItem[] = [];
    const _skybridges: SkybridgeItem[] = [];
    const _featureSites: RooftopFeatureSite[] = [];
    const placedPropGrid = new SpatialCircleGrid(8);
    const maxKiosks = Math.round(130 * maxScale);
    const maxAwnings = Math.round(240 * maxScale);
    const maxSigns = Math.round(220 * maxScale);
    const maxPlanters = Math.round(280 * maxScale);
    const maxCrates = Math.round(260 * maxScale);
    const roadGraphForClear = getCachedObuasiRoadGraph();
    const multiWayNodes = roadGraphForClear.nodes.filter((n) => n.edges.length >= 3);
    const isNearJunction = (x: number, z: number, r = 8.2) => {
      const r2 = r * r;
      for (let j = 0; j < multiWayNodes.length; j++) {
        const dx = multiWayNodes[j].x - x;
        const dz = multiWayNodes[j].z - z;
        if (dx * dx + dz * dz < r2) return true;
      }
      return false;
    };
    for (const r of PRIMARY_HIGHWAYS) {
      const samples = sampleRoadPolyline(r.points, 24);
      for (let i = 1; i < samples.length - 1; i++) {
        const s = samples[i];
        const urban = getUrbanClusterAt(s.x, s.z);
        if (!urban || urban.density !== "core") continue;
        if (getCoastSignedDist(s.x, s.z) > -8) continue;
        if (getRailDist(s.x, s.z) < 7.0 || getStreamDist(s.x, s.z) < 5.5 || getStreamBridgeDist(s.x, s.z, true) < 6.5) continue;
        if (isNearJunction(s.x, s.z, 15)) continue;
        const nx = Math.cos(s.yaw);
        const nz = -Math.sin(s.yaw);
        const pillarOff = r.width * 0.5 + 1.4;
        const pLx = s.x + nx * pillarOff;
        const pLz = s.z + nz * pillarOff;
        const pRx = s.x - nx * pillarOff;
        const pRz = s.z - nz * pillarOff;
        if (!isClearSidewalk(pLx, pLz, 0.55, 0.85) || !isClearSidewalk(pRx, pRz, 0.55, 0.85)) continue;
        const baseY = getRoadSurfaceHeight(s.x, s.z) + 0.145;
        if (_skybridges.length < (perf.isMobile ? 4 : 6) && i % 3 === 1 && rng() < 0.55) {
          const tooClose = _skybridges.some((b) => Math.hypot(b.x - s.x, b.z - s.z) < 34);
          if (!tooClose) {
            _skybridges.push({ x: s.x, y: baseY - 0.12, z: s.z, yaw: s.yaw, span: r.width + 2.8 });
            placedPropGrid.add(pLx, pLz, 1.4);
            placedPropGrid.add(pRx, pRz, 1.4);
          }
        }
      }
    }
    const urbanRoads = [...PRIMARY_HIGHWAYS, ...SECONDARY_ROADS, ...SUBROADS];
    for (const r of urbanRoads) {
      const isPrimary = PRIMARY_HIGHWAYS.includes(r);
      const isSub = SUBROADS.includes(r);
      // Unified 5.0u station lattice: odd indices belong to ComicCityProps3D, even indices to BusyStreetPropsLayer
      const samples = sampleRoadPolyline(r.points, 5.0);
      for (let i = 1; i < samples.length - 1; i += 2) {
        const s = samples[i];
        const urban = getUrbanClusterAt(s.x, s.z);
        if (!urban) continue;
        if (isNearJunction(s.x, s.z, isPrimary ? 9.5 : 7.0)) continue;
        const nx = Math.cos(s.yaw);
        const nz = -Math.sin(s.yaw);
        const side = ((i >> 1) % 2 === 0 ? 1 : -1);
        const faceRoadYaw = s.yaw + (side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
        // Place furniture on the outer sidewalk verge behind the clear pedestrian walkway strip
        const curbOff = r.width * 0.5 + (isPrimary ? 1.65 : isSub ? 1.05 : 1.32);
        const px = s.x + nx * curbOff * side;
        const pz = s.z + nz * curbOff * side;
        const roll = rng();
        const propR = roll < 0.18 ? 1.05 : roll < 0.44 ? 1.05 : 0.65;
        if (placedPropGrid.hasOverlap(px, pz, propR, 0.55)) continue;
        if (!isClearSidewalk(px, pz, 0.78, propR)) continue;
        const baseY = getObuasiTerrainHeight(px, pz) + 0.08;
        if (roll < 0.18 && _kioskBodies.length < maxKiosks) {
          const roofCol = KIOSK_ROOF_COLORS[Math.floor(rng() * KIOSK_ROOF_COLORS.length)];
          _kioskBodies.push({x: px, y: baseY + 0.62, z: pz, yaw: faceRoadYaw, sx: 1.55, sy: 1.28, sz: 1.25, color: rng() < 0.48 ? "#eab308" : rng() < 0.78 ? "#e8d6b8" : "#1d4ed8",});
          _kioskRoofs.push({x: px, y: baseY + 1.32, z: pz, yaw: faceRoadYaw, sx: 1.88, sy: 0.18, sz: 1.56, color: roofCol,});
          if (_signPanels.length < maxSigns) {
            _signPanels.push({x: px - nx * side * 0.66, y: baseY + 1.15, z: pz - nz * side * 0.66, yaw: faceRoadYaw, sx: 1.25, sy: 0.36, sz: 0.1, color: SIGN_COLORS[Math.floor(rng() * SIGN_COLORS.length)],});
          }
          placedPropGrid.add(px, pz, 1.15);
        } else if (roll < 0.44 && _awnings.length < maxAwnings) {
          const awCol = AWNING_COLORS[Math.floor(rng() * AWNING_COLORS.length)];
          _awnings.push({x: px + nx * side * 0.28, y: baseY + 1.38, z: pz + nz * side * 0.28, yaw: faceRoadYaw, sx: 2.1, sy: 0.24, sz: 0.88, color: awCol,});
          if (_crates.length < maxCrates) {
            _crates.push({
              x: px - Math.sin(s.yaw) * 0.68,
              y: baseY + 0.24,
              z: pz - Math.cos(s.yaw) * 0.68,
              yaw: faceRoadYaw + 0.2,
              sx: 0.52,
              sy: 0.48,
              sz: 0.48,
              color: CRATE_COLORS[Math.floor(rng() * CRATE_COLORS.length)],
            });
          }
          placedPropGrid.add(px, pz, 1.1);
        } else if (roll < 0.68 && _signPanels.length < maxSigns) {
          const signCol = SIGN_COLORS[Math.floor(rng() * SIGN_COLORS.length)];
          const isVertical = rng() < 0.45;
          _signPoles.push({x: px, y: baseY + 1.15, z: pz, yaw: faceRoadYaw, sx: 0.12, sy: 2.3, sz: 0.12, color: "#1f2937",});
          _signPanels.push({x: px, y: baseY + (isVertical ? 1.85 : 2.15), z: pz, yaw: faceRoadYaw, sx: isVertical ? 0.68 : 1.75, sy: isVertical ? 1.45 : 0.72, sz: 0.16, color: signCol,});
          placedPropGrid.add(px, pz, 0.8);
        } else if (roll < 0.86 && _planterBoxes.length < maxPlanters) {
          _planterBoxes.push({x: px, y: baseY + 0.22, z: pz, yaw: faceRoadYaw, sx: 0.78, sy: 0.44, sz: 0.78, color: rng() < 0.5 ? "#c86d4b" : "#94a3b8",});
          _planterBushes.push({x: px, y: baseY + 0.68, z: pz, yaw: rng() * Math.PI, sx: 0.62, sy: 0.64, sz: 0.62, color: rng() < 0.5 ? "#48b868" : "#62cf78",});
          placedPropGrid.add(px, pz, 0.72);
        } else if (_crates.length < maxCrates) {
          const cCol = CRATE_COLORS[Math.floor(rng() * CRATE_COLORS.length)];
          _crates.push({x: px, y: baseY + 0.26, z: pz, yaw: faceRoadYaw + rng() * 0.4, sx: 0.66, sy: 0.52, sz: 0.56, color: cCol,});
          _crates.push({x: px + 0.14, y: baseY + 0.68, z: pz - 0.08, yaw: faceRoadYaw - 0.3, sx: 0.46, sy: 0.36, sz: 0.44, color: CRATE_COLORS[(Math.floor(rng() * 10) + 1) % CRATE_COLORS.length],});
          placedPropGrid.add(px, pz, 0.7);
        }
      }
    }
    for (let i = 0; i < EMPIRE_BUILDINGS_LIST.length; i++) {
      const b = EMPIRE_BUILDINGS_LIST[i];
      if (!b || b.roofY < 2.4) continue;
      const baseRoofY = getObuasiTerrainHeight(b.x, b.z) + b.roofY;
      const rOffX = Math.min(1.5, b.hw * 0.42);
      const rOffZ = Math.min(1.3, b.hd * 0.42);
      const cY = Math.cos(b.rotY);
      const sY = Math.sin(b.rotY);
      const toWorld = (lx: number, lz: number): [number, number] => [b.x + lx * cY + lz * sY, b.z - lx * sY + lz * cY];
      const [h1x, h1z] = toWorld(-rOffX, -rOffZ * 0.5);
      const [h2x, h2z] = toWorld(-rOffX + 0.96, -rOffZ * 0.5);
      _roofHvac.push({x: h1x, y: baseRoofY + 0.36, z: h1z, yaw: b.rotY, sx: 0.80, sy: 0.72, sz: 0.80, color: i % 3 === 0 ? "#1c1917" : "#1d4ed8",});
      _roofHvac.push({x: h2x, y: baseRoofY + 0.31, z: h2z, yaw: b.rotY, sx: 0.66, sy: 0.62, sz: 0.66, color: i % 2 === 0 ? "#1e40af" : "#18181b",});
      if (_planterBoxes.length < maxPlanters + 60) {
        const [plx, plz] = toWorld(rOffX, rOffZ * 0.6);
        _planterBoxes.push({x: plx, y: baseRoofY + 0.2, z: plz, yaw: b.rotY, sx: 0.72, sy: 0.38, sz: 0.72, color: "#c96a42",});
        _planterBushes.push({x: plx, y: baseRoofY + 0.62, z: plz, yaw: b.rotY + i * 0.7, sx: 0.56, sy: 0.58, sz: 0.56, color: "#3aa856",});
      }
      if (i % 2 === 0 && _signPanels.length < maxSigns + 60) {
        const [sgx, sgz] = toWorld(0, rOffZ);
        _signPanels.push({x: sgx, y: baseRoofY + 0.88, z: sgz, yaw: b.rotY, sx: Math.min(3.4, Math.max(1.8, b.hw * 1.15)), sy: 0.92, sz: 0.18, color: i % 6 === 0 ? "#dc2626" : i % 4 === 0 ? "#15803d" : "#facc15",});
      }
    }
    const candidateCenters: Array<[number, number, "tennis" | "parking"]> = [[-18, -32, "tennis"], [26, -24, "parking"], [-34, 18, "parking"], [38, 22, "tennis"],];
    for (const [cx, cz, kind] of candidateCenters) {
      let placed = false;
      for (let rad = 0; rad <= 24 && !placed; rad += 3) {
        for (let a = 0; a < 8 && !placed; a++) {
          const ang = (a / 8) * Math.PI * 2;
          const tx = cx + Math.cos(ang) * rad;
          const tz = cz + Math.sin(ang) * rad;
          if (
            isClearSidewalk(tx, tz, 4.6, 4.2) &&
            getNearestRoadDist(tx, tz).dist > 5.0 &&
            getStreamBridgeDist(tx, tz, true) > 5.2 &&
            getDrivewayApronDist(tx, tz) > 3.5
          ) {
            _featureSites.push({x: tx, y: getObuasiTerrainHeight(tx, tz), z: tz, yaw: 0, kind,});
            placed = true;
          }
        }
      }
    }
    return {
      kioskBodies: _kioskBodies,
      kioskRoofs: _kioskRoofs,
      awnings: _awnings,
      signPanels: _signPanels,
      signPoles: _signPoles,
      planterBoxes: _planterBoxes,
      planterBushes: _planterBushes,
      crates: _crates,
      roofHvac: _roofHvac,
      skybridges: _skybridges,
      featureSites: _featureSites,
    };
  }, [perf.isMobile]);
  const kioskBodyRef = useRef<THREE.InstancedMesh>(null);
  const kioskRoofRef = useRef<THREE.InstancedMesh>(null);
  const awningRef = useRef<THREE.InstancedMesh>(null);
  const signPanelRef = useRef<THREE.InstancedMesh>(null);
  const signPoleRef = useRef<THREE.InstancedMesh>(null);
  const planterBoxRef = useRef<THREE.InstancedMesh>(null);
  const planterBushRef = useRef<THREE.InstancedMesh>(null);
  const crateRef = useRef<THREE.InstancedMesh>(null);
  const roofHvacRef = useRef<THREE.InstancedMesh>(null);
  const { geos, mats } = useMemo(() => {
    const awningTex = buildStripedAwningTex();
    const signTex = buildComicSignboardTex();
    const ramp = toonRamp();
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const bushGeo = new THREE.DodecahedronGeometry(0.56, 0);
    const tankCylGeo = new THREE.CylinderGeometry(0.46, 0.48, 1, 10);
    const crosswalkMat = new THREE.MeshBasicMaterial({color: "#f8fafc", polygonOffset: true, polygonOffsetFactor: -2,});
    const toonInkMat = applyDepthDesaturationShader(new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: ramp }), { comicEdges: 1.05, halftone: 0.4 });
    const awningMat = applyDepthDesaturationShader(new THREE.MeshToonMaterial({ color: "#ffffff", map: awningTex, gradientMap: ramp }), { comicEdges: 1.0, halftone: 0.3 });
    const signMat = applyDepthDesaturationShader(
      new THREE.MeshStandardMaterial({color: "#ffffff", map: signTex, emissive: new THREE.Color("#fff5d6"), emissiveMap: signTex, emissiveIntensity: 0.30, roughness: 0.35, metalness: 0.1,}),
      { comicEdges: 1.1, halftone: 0.0 }
    );
    const bridgeTealMat = applyDepthDesaturationShader(new THREE.MeshToonMaterial({ color: "#d99b1e", gradientMap: ramp }), { comicEdges: 1.15, halftone: 0.3 });
    const bridgeDarkMat = applyDepthDesaturationShader(new THREE.MeshToonMaterial({ color: "#2b1d15", gradientMap: ramp }), { comicEdges: 1.0, halftone: 0.3 });
    const bridgeDeckMat = applyDepthDesaturationShader(new THREE.MeshToonMaterial({ color: "#dfd2bc", gradientMap: ramp }), { comicEdges: 0.9, halftone: 0.25 });
    const ghanaRedMat = applyDepthDesaturationShader(new THREE.MeshToonMaterial({ color: "#ce1126", gradientMap: ramp }), { comicEdges: 0.9, halftone: 0.15 });
    const ghanaGoldMat = applyDepthDesaturationShader(new THREE.MeshToonMaterial({ color: "#fcd116", gradientMap: ramp }), { comicEdges: 0.9, halftone: 0.15 });
    const ghanaGreenMat = applyDepthDesaturationShader(new THREE.MeshToonMaterial({ color: "#006b3f", gradientMap: ramp }), { comicEdges: 0.9, halftone: 0.15 });
    const ghanaBlackMat = applyDepthDesaturationShader(new THREE.MeshToonMaterial({ color: "#14110f", gradientMap: ramp }), { comicEdges: 0.9, halftone: 0.1 });
    return {geos: { unitBox, bushGeo, tankCylGeo }, mats: {awningTex, signTex, crosswalkMat, toonInkMat, awningMat, signMat, bridgeTealMat, bridgeDarkMat, bridgeDeckMat, ghanaRedMat, ghanaGoldMat, ghanaGreenMat, ghanaBlackMat,},};
  }, []);
  useEffect(() => {mats.signMat.emissiveIntensity = isNight ? 0.95 : 0.24;}, [isNight, mats.signMat]);
  useEffect(() => {
    setInstancedTransforms(kioskBodyRef.current, kioskBodies, true);
    setInstancedTransforms(kioskRoofRef.current, kioskRoofs, true);
    setInstancedTransforms(awningRef.current, awnings, true);
    setInstancedTransforms(signPanelRef.current, signPanels, true);
    setInstancedTransforms(signPoleRef.current, signPoles, true);
    setInstancedTransforms(planterBoxRef.current, planterBoxes, true);
    setInstancedTransforms(planterBushRef.current, planterBushes, true);
    setInstancedTransforms(crateRef.current, crates, true);
    setInstancedTransforms(roofHvacRef.current, roofHvac, true);
  }, [kioskBodies, kioskRoofs, awnings, signPanels, signPoles, planterBoxes, planterBushes, crates, roofHvac,]);
  useEffect(() => {
    return () => {
      geos.unitBox.dispose();
      geos.bushGeo.dispose();
      geos.tankCylGeo.dispose();
      mats.awningTex.dispose();
      mats.signTex.dispose();
      mats.crosswalkMat.dispose();
      mats.toonInkMat.dispose();
      mats.awningMat.dispose();
      mats.signMat.dispose();
      mats.bridgeTealMat.dispose();
      mats.bridgeDarkMat.dispose();
      mats.bridgeDeckMat.dispose();
      mats.ghanaRedMat.dispose();
      mats.ghanaGoldMat.dispose();
      mats.ghanaGreenMat.dispose();
      mats.ghanaBlackMat.dispose();
    };
  }, [geos, mats]);
  return (
    <group name="comic-city-props-3d">
      {kioskBodies.length > 0 && (<instancedMesh ref={kioskBodyRef} args={[geos.unitBox, mats.toonInkMat, kioskBodies.length]} castShadow receiveShadow />)}
      {kioskRoofs.length > 0 && (<instancedMesh ref={kioskRoofRef} args={[geos.unitBox, mats.toonInkMat, kioskRoofs.length]} castShadow receiveShadow />)}
      {awnings.length > 0 && (<instancedMesh ref={awningRef} args={[geos.unitBox, mats.awningMat, awnings.length]} castShadow receiveShadow />)}
      {signPoles.length > 0 && (<instancedMesh ref={signPoleRef} args={[geos.unitBox, mats.toonInkMat, signPoles.length]} />)}
      {signPanels.length > 0 && (<instancedMesh ref={signPanelRef} args={[geos.unitBox, mats.signMat, signPanels.length]} castShadow />)}
      {planterBoxes.length > 0 && (<instancedMesh ref={planterBoxRef} args={[geos.unitBox, mats.toonInkMat, planterBoxes.length]} castShadow receiveShadow />)}
      {planterBushes.length > 0 && (<instancedMesh ref={planterBushRef} args={[geos.bushGeo, mats.toonInkMat, planterBushes.length]} castShadow receiveShadow />)}
      {crates.length > 0 && (<instancedMesh ref={crateRef} args={[geos.unitBox, mats.toonInkMat, crates.length]} castShadow receiveShadow />)}
      {roofHvac.length > 0 && (<instancedMesh ref={roofHvacRef} args={[geos.tankCylGeo, mats.toonInkMat, roofHvac.length]} castShadow receiveShadow />)}
      {skybridges.map((br, idx) => (
        <group key={`skybr_${idx}`} position={[br.x, br.y, br.z]} rotation={[0, br.yaw, 0]}>
          <mesh position={[0, 3.6, 0]} geometry={geos.unitBox} material={mats.bridgeDeckMat} scale={[br.span, 0.28, 1.9]} castShadow receiveShadow />
          <mesh position={[0, 4.18, 0.92]} geometry={geos.unitBox} material={mats.bridgeTealMat} scale={[br.span, 0.92, 0.14]} castShadow />
          <mesh position={[0, 4.18, -0.92]} geometry={geos.unitBox} material={mats.bridgeTealMat} scale={[br.span, 0.92, 0.14]} castShadow />
          {[-1, 1].map((face) => (
            <group key={`flag_${face}`} position={[0, 4.18, face * 1.01]}>
              <mesh position={[0, 0.24, 0]} geometry={geos.unitBox} material={mats.ghanaRedMat} scale={[br.span * 0.62, 0.22, 0.05]} />
              <mesh position={[0, 0.0, 0]} geometry={geos.unitBox} material={mats.ghanaGoldMat} scale={[br.span * 0.62, 0.22, 0.05]} />
              <mesh position={[0, -0.24, 0]} geometry={geos.unitBox} material={mats.ghanaGreenMat} scale={[br.span * 0.62, 0.22, 0.05]} />
              <mesh position={[0, 0.0, face * 0.025]} rotation={[0, 0, Math.PI / 4]} geometry={geos.unitBox} material={mats.ghanaBlackMat} scale={[0.24, 0.24, 0.04]} />
            </group>
          ))}
          <mesh position={[0, 4.72, 0.92]} geometry={geos.unitBox} material={mats.bridgeDarkMat} scale={[br.span + 0.1, 0.1, 0.18]} />
          <mesh position={[0, 4.72, -0.92]} geometry={geos.unitBox} material={mats.bridgeDarkMat} scale={[br.span + 0.1, 0.1, 0.18]} />
          {[-1, 1].map((side) => (
            <group key={side} position={[side * (br.span * 0.5 - 0.3), 0, 0]}>
              <mesh position={[0, 1.85, 0]} geometry={geos.unitBox} material={mats.bridgeDarkMat} scale={[0.55, 3.7, 1.75]} castShadow />
              <mesh position={[side * 0.85, 1.7, 1.15]} rotation={[0.62, 0, 0]} geometry={geos.unitBox} material={mats.bridgeTealMat} scale={[0.95, 0.24, 4.1]} castShadow />
            </group>
          ))}
        </group>
      ))}
      {featureSites.map((site, idx) =>
        site.kind === "tennis" ? (
          <group key={`feat_tennis_${idx}`} position={[site.x, site.y, site.z]} rotation={[0, site.yaw, 0]}>
            <mesh position={[0, 1.7, 0]} geometry={geos.unitBox} material={mats.bridgeDeckMat} scale={[7.4, 3.4, 5.8]} castShadow receiveShadow />
            <mesh position={[0, 3.46, 0]} geometry={geos.unitBox} scale={[7.1, 0.12, 5.5]}><meshToonMaterial color="#c95a5e" gradientMap={toonRamp()} /></mesh>
            {[-1.65, 1.65].map((cx, ci) => (
              <group key={ci} position={[cx, 3.54, 0]}>
                <mesh geometry={geos.unitBox} scale={[2.6, 0.04, 4.2]}><meshToonMaterial color="#589b82" gradientMap={toonRamp()} /></mesh>
                <mesh position={[0, 0.04, 0]} geometry={geos.unitBox} material={mats.crosswalkMat} scale={[2.4, 0.02, 0.08]} />
                <mesh position={[0, 0.22, 0]} geometry={geos.unitBox} material={mats.bridgeDarkMat} scale={[2.6, 0.34, 0.04]} />
              </group>
            ))}
            <mesh position={[0, 3.9, -2.72]} geometry={geos.unitBox} material={mats.bridgeTealMat} scale={[7.2, 0.85, 0.08]} />
            <mesh position={[0, 3.9, 2.72]} geometry={geos.unitBox} material={mats.bridgeTealMat} scale={[7.2, 0.85, 0.08]} />
          </group>
        ) : (
          <group key={`feat_park_${idx}`} position={[site.x, site.y, site.z]} rotation={[0, site.yaw, 0]}>
            <mesh position={[0, 1.85, 0]} geometry={geos.unitBox} material={mats.bridgeDeckMat} scale={[7.6, 3.7, 5.4]} castShadow receiveShadow />
            {[0.8, 1.75, 2.7].map((ly, li) => (<mesh key={li} position={[0, ly, 0]} geometry={geos.unitBox} material={mats.bridgeDarkMat} scale={[7.72, 0.18, 5.52]} />))}
            <mesh position={[0, 3.74, 0]} geometry={geos.unitBox} material={mats.bridgeDarkMat} scale={[7.2, 0.08, 5.0]} />
            {[-2.4, -1.2, 0, 1.2, 2.4].map((sx, si) => (<mesh key={si} position={[sx, 3.8, -1.35]} geometry={geos.unitBox} material={mats.crosswalkMat} scale={[0.08, 0.02, 1.7]} />))}
            <mesh position={[-2.6, 4.35, 1.5]} geometry={geos.unitBox} material={mats.bridgeTealMat} scale={[1.8, 1.2, 1.6]} castShadow />
            {[-1.7, 0.65, 1.85].map((cx, ci) => (
              <group key={ci} position={[cx, 4.02, -1.35]}>
                <mesh geometry={geos.unitBox} scale={[0.78, 0.42, 1.42]} castShadow> <meshToonMaterial color={CAR_COLORS[(idx * 3 + ci) % CAR_COLORS.length]} gradientMap={toonRamp()} /> </mesh>
                <mesh position={[0, 0.28, -0.05]} geometry={geos.unitBox} scale={[0.66, 0.28, 0.82]}><meshToonMaterial color="#e2e8f0" gradientMap={toonRamp()} /></mesh>
              </group>
            ))}
          </group>
        )
      )}
    </group>
  );
});
export default ComicCityProps3D;
