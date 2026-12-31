import {
  DIRT_ROADS,
  EMPIRE_BUILDINGS_LIST,
  EXTRA_FACILITY_SITES,
  NEW_CORE_FACILITY_SITES,
  PRIMARY_HIGHWAYS,
  SECONDARY_ROADS,
  SUBROADS,
  URBAN_CLUSTERS,
  getCoastSignedDist,
  getDirtRoadDist,
  getDrivewayApronDist,
  getNearestRoadDist,
  getObuasiTerrainHeight,
  getRailDist,
  getRoadSurfaceHeight,
  getStreamBridgeDist,
  getStreamDist,
  getRailwayCrossings,
  getUrbanClusterAt,
  RAILWAY_PATH,
  samplePolyline,
  type SplineSpec,
} from "./ObuasiMapData";
import { isBlockedByProceduralBuilding } from "./ObuasiSpatialRegistry";
export type RoadTier = "primary" | "secondary" | "subroad" | "dirt";
export type VehicleKind = "sedan" | "taxi" | "bus" | "truck" | "tricycle" | "pickup" | "police";
export interface EdgeSample {
  x: number;
  z: number;
  tx: number;
  tz: number;
  s: number;
  curvature: number;
}
export interface RoadNode {
  id: number;
  x: number;
  z: number;
  edges: Array<{ edgeIdx: number; dir: 1 | -1; exitAngle: number; tier: RoadTier }>;
  isControlled: boolean;
  cyclePeriod: number;
  phaseOffset: number;
  edgeAxis: Map<number, 0 | 1>;
  maxCrossHalfWidth: number;
  isDestination: boolean;
  destWeight: number;
  isRuralDest: boolean;
  isRoundabout: boolean;
  roundaboutOuterR: number;
  roundaboutInnerR: number;
}
export interface RoadEdge {
  id: number;
  roadId: string;
  tier: RoadTier;
  width: number;
  laneOffset: number;
  deckHeight: number;
  speedLimit: number;
  nodeA: number;
  nodeB: number;
  length: number;
  samples: EdgeSample[];
}
export interface DestinationEntry {
  nodeId: number;
  weight: number;
  isRural: boolean;
}
export interface RoadGraph {
  nodes: RoadNode[];
  edges: RoadEdge[];
  destinations: DestinationEntry[];
  ruralDestinations: DestinationEntry[];
}
export interface VehicleAgent {
  id: number;
  kind: VehicleKind;
  color: string;
  length: number;
  width: number;
  wheelbase: number;
  bodyH: number;
  groundClearance: number;
  maxSpeed: number;
  maxAccel: number;
  comfortDecel: number;
  prefRural: boolean;
  edgeIdx: number;
  dir: 1 | -1;
  distOnEdge: number;
  speed: number;
  accel: number;
  isBraking: boolean;
  isEmergency: boolean;
  route: Array<{ edgeIdx: number; dir: 1 | -1 }>;
  routeStep: number;
  destNode: number;
  state: "driving" | "dwelling" | "uturn";
  dwellTimer: number;
  uturnElapsed: number;
  uturnDuration: number;
  uturnPivotX: number;
  uturnPivotZ: number;
  uturnStartAngle: number;
  uturnRadius: number;
  uturnClockwise: boolean;
  visX: number;
  visZ: number;
  visYaw: number;
  prevYaw: number;
  pitch: number;
  roll: number;
  suspPitch: number;
  suspRoll: number;
  curbPull: number;
  cornerBlendDist: number;
  cornerTotalDist: number;
  cornerFromX: number;
  cornerFromZ: number;
  cornerCtrlX: number;
  cornerCtrlZ: number;
  cornerToX: number;
  cornerToZ: number;
  cornerEnterDist: number;
  cornerFromYaw: number;
  stuckTimer: number;
  turnSignal: -1 | 0 | 1;
  midStopCooldown: number;
  yieldOffset: number;
  rbActive: boolean;
  rbNodeId: number;
  rbAngle: number;
  rbRemaining: number;
  rbTotalSweep: number;
  rbProgress: number;
  rbEntryRadius: number;
  rbRadius: number;
  rbNextEdgeIdx: number;
  rbNextDir: 1 | -1;
  rbNextEnterDist: number;
  reactionTimer: number;
  wasHolding: boolean;
  passOffset: number;
}
interface TaggedSpline {
  spec: SplineSpec;
  tier: RoadTier;
}
interface DenseCurve {
  spec: SplineSpec;
  tier: RoadTier;
  pts: Array<{ x: number; z: number; s: number }>;
  totalLen: number;
}
function tierSpeedLimit(tier: RoadTier): number {switch (tier) {case "primary": return 15.5; case "secondary": return 11.8; case "dirt": return 9.2; case "subroad": return 8.2;}}
function tierDeckOffset(tier: RoadTier): number {switch (tier) {case "primary": return 0.215; case "secondary": return 0.188; case "subroad": return 0.162; case "dirt": return 0.148;}}
function tierTravelCostFactor(tier: RoadTier): number {switch (tier) {case "primary": return 0.72; case "secondary": return 1.0; case "subroad": return 1.38; case "dirt": return 1.25;}}
function buildDenseCurve(spec: SplineSpec, tier: RoadTier): DenseCurve {
  const src = spec.points;
  const pts: Array<{ x: number; z: number; s: number }> = [];
  if (src.length === 0) return { spec, tier, pts, totalLen: 0 };
  let acc = 0;
  pts.push({ x: src[0][0], z: src[0][1], s: 0 });
  for (let i = 0; i < src.length - 1; i++) {
    const ax = src[i][0];
    const az = src[i][1];
    const bx = src[i + 1][0];
    const bz = src[i + 1][1];
    const segLen = Math.hypot(bx - ax, bz - az);
    if (segLen < 1e-4) continue;
    const steps = Math.max(1, Math.ceil(segLen / 1.8));
    for (let st = 1; st <= steps; st++) {
      const f = st / steps;
      const x = ax + (bx - ax) * f;
      const z = az + (bz - az) * f;
      const prev = pts[pts.length - 1];
      acc += Math.hypot(x - prev.x, z - prev.z);
      pts.push({ x, z, s: acc });
    }
  }
  return { spec, tier, pts, totalLen: acc };
}
function closestStationOnCurve(
  px: number,
  pz: number,
  dc: DenseCurve
): { s: number; x: number; z: number; dist: number } {
  let bestDistSq = Infinity;
  let bestS = 0;
  let bestX = dc.pts[0]?.x ?? px;
  let bestZ = dc.pts[0]?.z ?? pz;
  for (let i = 0; i < dc.pts.length - 1; i++) {
    const a = dc.pts[i];
    const b = dc.pts[i + 1];
    const vx = b.x - a.x;
    const vz = b.z - a.z;
    const wx = px - a.x;
    const wz = pz - a.z;
    const c2 = vx * vx + vz * vz;
    const c1 = vx * wx + vz * wz;
    const t = c1 <= 0 ? 0 : c2 <= c1 ? 1 : c1 / (c2 || 1e-9);
    const cx = a.x + vx * t;
    const cz = a.z + vz * t;
    const dx = px - cx;
    const dz = pz - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestS = a.s + (b.s - a.s) * t;
      bestX = cx;
      bestZ = cz;
    }
  }
  return { s: bestS, x: bestX, z: bestZ, dist: Math.sqrt(bestDistSq) };
}
function segIntersect2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number
): { t: number; u: number; x: number; z: number } | null {
  const rX = bx - ax;
  const rZ = bz - az;
  const sX = dx - cx;
  const sZ = dz - cz;
  const denom = rX * sZ - rZ * sX;
  if (Math.abs(denom) < 1e-6) return null;
  const qpx = cx - ax;
  const qpz = cz - az;
  const t = (qpx * sZ - qpz * sX) / denom;
  const u = (qpx * rZ - qpz * rX) / denom;
  if (t >= 0.01 && t <= 0.99 && u >= 0.01 && u <= 0.99) {return { t, u, x: ax + t * rX, z: az + t * rZ };}
  return null;
}
function sampleStationPoint(dc: DenseCurve, s: number): { x: number; z: number } {
  if (s <= 0) return { x: dc.pts[0].x, z: dc.pts[0].z };
  if (s >= dc.totalLen) {const last = dc.pts[dc.pts.length - 1]; return { x: last.x, z: last.z };}
  for (let i = 0; i < dc.pts.length - 1; i++) {
    const a = dc.pts[i];
    const b = dc.pts[i + 1];
    if (b.s >= s) {
      const span = b.s - a.s || 1e-6;
      const frac = Math.max(0, Math.min(1, (s - a.s) / span));
      return {x: a.x + (b.x - a.x) * frac, z: a.z + (b.z - a.z) * frac,};
    }
  }
  const last = dc.pts[dc.pts.length - 1];
  return { x: last.x, z: last.z };
}
export function normalizeAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}
let _cachedObuasiRoadGraph: RoadGraph | null = null;
export function getCachedObuasiRoadGraph(): RoadGraph {
  if (!_cachedObuasiRoadGraph) {
    _cachedObuasiRoadGraph = buildObuasiRoadGraph();
  }
  return _cachedObuasiRoadGraph;
}
export function buildObuasiRoadGraph(): RoadGraph {
  const tagged: TaggedSpline[] = [
    ...PRIMARY_HIGHWAYS.map((spec) => ({ spec, tier: "primary" as const })),
    ...SECONDARY_ROADS.map((spec) => ({ spec, tier: "secondary" as const })),
    ...SUBROADS.map((spec) => ({ spec, tier: "subroad" as const })),
    ...DIRT_ROADS.map((spec) => ({ spec, tier: "dirt" as const })),
  ];
  const denseCurves = tagged.map((t) => buildDenseCurve(t.spec, t.tier));
  const splitStations: number[][] = denseCurves.map((dc) => [0, dc.totalLen]);
  for (let i = 0; i < denseCurves.length; i++) {
    const dcA = denseCurves[i];
    const endPairs: Array<{ sIdx: 0 | 1; pt: { x: number; z: number } }> = [{ sIdx: 0, pt: dcA.pts[0] }, { sIdx: 1, pt: dcA.pts[dcA.pts.length - 1] },];
    for (const ep of endPairs) {
      let bestJ = -1;
      let bestDist = Infinity;
      let bestS = 0;
      for (let j = 0; j < denseCurves.length; j++) {
        if (i === j) continue;
        const dcB = denseCurves[j];
        const snapThreshold = Math.max(5.0, (dcA.spec.width + dcB.spec.width) * 0.62);
        const res = closestStationOnCurve(ep.pt.x, ep.pt.z, dcB);
        if (res.dist < snapThreshold && res.dist < bestDist) {
          bestDist = res.dist;
          bestJ = j;
          bestS = res.s;
        }
      }
      if (bestJ >= 0) {
        if (bestS > 2.2 && bestS < denseCurves[bestJ].totalLen - 2.2) {splitStations[bestJ].push(bestS);}
        for (let k = 0; k < denseCurves.length; k++) {
          if (k === i || k === bestJ) continue;
          const dcK = denseCurves[k];
          const resK = closestStationOnCurve(ep.pt.x, ep.pt.z, dcK);
          if (resK.dist < 4.5 && resK.s > 2.2 && resK.s < dcK.totalLen - 2.2) {splitStations[k].push(resK.s);}
        }
      }
    }
  }
  for (let i = 0; i < denseCurves.length; i++) {
    const dcA = denseCurves[i];
    for (let j = i + 1; j < denseCurves.length; j++) {
      const dcB = denseCurves[j];
      for (let ai = 0; ai < dcA.pts.length - 1; ai++) {
        const a0 = dcA.pts[ai];
        const a1 = dcA.pts[ai + 1];
        const aMinX = Math.min(a0.x, a1.x);
        const aMaxX = Math.max(a0.x, a1.x);
        const aMinZ = Math.min(a0.z, a1.z);
        const aMaxZ = Math.max(a0.z, a1.z);
        for (let bi = 0; bi < dcB.pts.length - 1; bi++) {
          const b0 = dcB.pts[bi];
          const b1 = dcB.pts[bi + 1];
          if (Math.max(b0.x, b1.x) < aMinX || Math.min(b0.x, b1.x) > aMaxX || Math.max(b0.z, b1.z) < aMinZ || Math.min(b0.z, b1.z) > aMaxZ) {continue;}
          const hit = segIntersect2D(a0.x, a0.z, a1.x, a1.z, b0.x, b0.z, b1.x, b1.z);
          if (hit) {
            const sA = a0.s + (a1.s - a0.s) * hit.t;
            const sB = b0.s + (b1.s - b0.s) * hit.u;
            if (sA > 2.0 && sA < dcA.totalLen - 2.0) splitStations[i].push(sA);
            if (sB > 2.0 && sB < dcB.totalLen - 2.0) splitStations[j].push(sB);
          }
        }
      }
    }
  }
  const cleanSplits: number[][] = splitStations.map((rawList, idx) => {
    const total = denseCurves[idx].totalLen;
    const sorted = [...rawList].sort((a, b) => a - b);
    const out: number[] = [0];
    for (const s of sorted) {if (s <= 2.6 || s >= total - 2.6) continue; if (s - out[out.length - 1] >= 4.2) {out.push(s);}}
    if (out.length === 1 && total > 14) {
      const p0 = denseCurves[idx].pts[0];
      const p1 = denseCurves[idx].pts[denseCurves[idx].pts.length - 1];
      if (Math.hypot(p1.x - p0.x, p1.z - p0.z) < 6.0) {out.push(total * 0.5);}
    }
    out.push(total);
    return out;
  });
  const nodes: RoadNode[] = [];
  const MERGE_RADIUS = 4.2;
  const findOrCreateNode = (x: number, z: number): number => {
    let bestIdx = -1;
    let bestDist = MERGE_RADIUS;
    for (let i = 0; i < nodes.length; i++) {const d = Math.hypot(nodes[i].x - x, nodes[i].z - z); if (d < bestDist) {bestDist = d; bestIdx = i;}}
    if (bestIdx >= 0) return bestIdx;
    const id = nodes.length;
    const cyclePeriod = 22.0;
    const coordWave = (((x * 0.045 + z * 0.045) * 3.2) % cyclePeriod + cyclePeriod) % cyclePeriod;
    nodes.push({id, x, z, edges: [], isControlled: false, cyclePeriod, phaseOffset: coordWave, edgeAxis: new Map(), maxCrossHalfWidth: 2.2, isDestination: false, destWeight: 0, isRuralDest: false, isRoundabout: false, roundaboutOuterR: 0, roundaboutInnerR: 0,});
    return id;
  };
  for (let i = 0; i < denseCurves.length; i++) {const dc = denseCurves[i]; for (const s of cleanSplits[i]) {const pt = sampleStationPoint(dc, s); findOrCreateNode(pt.x, pt.z);}}
  const edges: RoadEdge[] = [];
  for (let i = 0; i < denseCurves.length; i++) {
    const dc = denseCurves[i];
    const stations = cleanSplits[i];
    for (let k = 0; k < stations.length - 1; k++) {
      const sStart = stations[k];
      const sEnd = stations[k + 1];
      const segLen = sEnd - sStart;
      if (segLen < 2.5) continue;
      const pStart = sampleStationPoint(dc, sStart);
      const pEnd = sampleStationPoint(dc, sEnd);
      const nodeA = findOrCreateNode(pStart.x, pStart.z);
      const nodeB = findOrCreateNode(pEnd.x, pEnd.z);
      if (nodeA === nodeB && segLen < 8.0) continue;
      const sampleCount = Math.max(4, Math.ceil(segLen / 1.5));
      const blendZone = Math.min(3.4, segLen * 0.22);
      const rawSamples: Array<{ x: number; z: number }> = [];
      for (let m = 0; m <= sampleCount; m++) {
        const f = m / sampleCount;
        const distIn = segLen * f;
        const sVal = sStart + distIn;
        const p = sampleStationPoint(dc, sVal);
        let x = p.x;
        let z = p.z;
        if (distIn < blendZone) {
          const w = 1 - distIn / blendZone;
          const sw = w * w * (3 - 2 * w);
          x = p.x + (nodes[nodeA].x - pStart.x) * sw;
          z = p.z + (nodes[nodeA].z - pStart.z) * sw;
        } else if (segLen - distIn < blendZone) {
          const w = 1 - (segLen - distIn) / blendZone;
          const sw = w * w * (3 - 2 * w);
          x = p.x + (nodes[nodeB].x - pEnd.x) * sw;
          z = p.z + (nodes[nodeB].z - pEnd.z) * sw;
        }
        rawSamples.push({ x, z });
      }
      if (rawSamples.length >= 4) {
        const prevX = new Float64Array(rawSamples.length);
        const prevZ = new Float64Array(rawSamples.length);
        const smoothPasses = dc.tier === "primary" ? 4 : dc.tier === "secondary" ? 3 : 2;
        for (let pass = 0; pass < smoothPasses; pass++) {
          for (let m = 0; m < rawSamples.length; m++) {
            prevX[m] = rawSamples[m].x;
            prevZ[m] = rawSamples[m].z;
          }
          for (let m = 1; m < rawSamples.length - 1; m++) {
            const p = rawSamples[m];
            const railClear = getRailDist(p.x, p.z);
            if (railClear < 4.5) continue;
            p.x = prevX[m] * 0.5 + (prevX[m - 1] + prevX[m + 1]) * 0.25;
            p.z = prevZ[m] * 0.5 + (prevZ[m - 1] + prevZ[m + 1]) * 0.25;
          }
        }
      }
      const samples: EdgeSample[] = [];
      let arcLen = 0;
      for (let m = 0; m < rawSamples.length; m++) {
        const cur = rawSamples[m];
        if (m > 0) {arcLen += Math.hypot(cur.x - rawSamples[m - 1].x, cur.z - rawSamples[m - 1].z);}
        const prev = rawSamples[Math.max(0, m - 1)];
        const next = rawSamples[Math.min(rawSamples.length - 1, m + 1)];
        const dx = next.x - prev.x;
        const dz = next.z - prev.z;
        const dLen = Math.hypot(dx, dz) || 1;
        samples.push({x: cur.x, z: cur.z, tx: dx / dLen, tz: dz / dLen, s: arcLen, curvature: 0,});
      }
      for (let m = 1; m < samples.length - 1; m++) {
        const a = samples[m - 1];
        const b = samples[m + 1];
        const dot = Math.max(-1, Math.min(1, a.tx * b.tx + a.tz * b.tz));
        const dAng = Math.acos(dot);
        const ds = Math.max(0.5, b.s - a.s);
        samples[m].curvature = dAng / ds;
      }
      const edgeIdx = edges.length;
      const laneOffset = Math.max(0.58, Math.min(1.58, dc.spec.width * 0.24));
      edges.push({id: edgeIdx, roadId: dc.spec.id, tier: dc.tier, width: dc.spec.width, laneOffset, deckHeight: tierDeckOffset(dc.tier), speedLimit: tierSpeedLimit(dc.tier), nodeA, nodeB, length: arcLen, samples,});
      const exitAngleA = Math.atan2(samples[0].tx, samples[0].tz);
      const last = samples[samples.length - 1];
      const exitAngleB = Math.atan2(-last.tx, -last.tz);
      nodes[nodeA].edges.push({ edgeIdx, dir: 1, exitAngle: exitAngleA, tier: dc.tier });
      nodes[nodeB].edges.push({ edgeIdx, dir: -1, exitAngle: exitAngleB, tier: dc.tier });
    }
  }
  for (const node of nodes) {
    let maxHalfW = 1.8;
    for (const conn of node.edges) {const hw = edges[conn.edgeIdx].width * 0.5; if (hw > maxHalfW) maxHalfW = hw;}
    node.maxCrossHalfWidth = maxHalfW;
    if (node.edges.length >= 3) {
      let hasPrimary = false;
      let secondaryCount = 0;
      let refEdge = node.edges[0];
      for (const e of node.edges) {
        if (e.tier === "primary") {
          hasPrimary = true;
          if (refEdge.tier !== "primary") refEdge = e;
        } else if (e.tier === "secondary") {
          secondaryCount++;
        }
      }
      const refAngle = refEdge.exitAngle;
      for (const e of node.edges) {
        const diff = Math.abs(normalizeAngle(e.exitAngle - refAngle));
        const onAxis0 = diff < Math.PI * 0.24 || diff > Math.PI * 0.76;
        node.edgeAxis.set(e.edgeIdx, onAxis0 ? 0 : 1);
      }
      let has0 = false;
      let has1 = false;
      node.edgeAxis.forEach((ax) => {if (ax === 0) has0 = true; else has1 = true;});
      node.isControlled = has0 && has1 && (hasPrimary || secondaryCount >= 2);
    }
  }
  const placedRoundabouts: Array<{ x: number; z: number; outerR: number }> = [];
  for (const node of nodes) {
    if (!node.isControlled || node.edges.length < 4) continue;
    let primaryCount = 0;
    let minEdgeLen = Infinity;
    for (const ref of node.edges) {
      if (ref.tier === "primary") primaryCount++;
      const edge = edges[ref.edgeIdx];
      if (edge && edge.length < minEdgeLen) minEdgeLen = edge.length;
    }
    if (primaryCount < 2 || minEdgeLen < 14.0) continue;
    if (getRailDist(node.x, node.z) < 4.0) continue;
    const tooClose = placedRoundabouts.some((rb) => (node.x - rb.x) * (node.x - rb.x) + (node.z - rb.z) * (node.z - rb.z) < 22 * 22);
    if (tooClose) continue;
    const streamD = getStreamDist(node.x, node.z);
    let outerR = node.edges.length >= 5 ? 7.2 : 6.7;
    if (streamD < 6.0) outerR = Math.min(outerR, Math.max(5.8, streamD + 2.4));
    outerR = Math.min(outerR, minEdgeLen * 0.43);
    if (outerR < 5.6) continue;
    const innerR = Number((outerR * 0.41).toFixed(2));
    node.isRoundabout = true;
    node.roundaboutOuterR = Number(outerR.toFixed(2));
    node.roundaboutInnerR = innerR;
    placedRoundabouts.push({ x: node.x, z: node.z, outerR: node.roundaboutOuterR });
  }
  const markNearestDestination = (x: number, z: number, weight: number, isRural: boolean) => {
    let bestNode = -1;
    let bestD = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].edges.length === 0) continue;
      const d = Math.hypot(nodes[i].x - x, nodes[i].z - z);
      if (d < bestD) {bestD = d; bestNode = i;}
    }
    if (bestNode >= 0) {
      nodes[bestNode].isDestination = true;
      nodes[bestNode].destWeight += weight;
      if (isRural) nodes[bestNode].isRuralDest = true;
    }
  };
  for (const b of EMPIRE_BUILDINGS_LIST) {
    const w = b.source === "mega" ? 4.0 : b.kind === "makola" || b.kind === "transit" || b.kind === "hospital" ? 2.6 : b.kind === "chain_farm" || b.kind === "chain_container" ? 1.8 : 1.4;
    const isRural = b.kind === "chain_farm" || b.kind === "mega_mine" || b.kind === "mega_prison" || b.kind === "mega_achimota" || b.kind === "mega_golf";
    markNearestDestination(b.x, b.z, w, isRural);
  }
  for (const cf of Object.values(NEW_CORE_FACILITY_SITES)) {const isRural = cf.id === "farm" || cf.id === "mining" || cf.id === "robbery" || cf.id === "bigman"; markNearestDestination(cf.x, cf.z, 2.2, isRural);}
  for (const ef of EXTRA_FACILITY_SITES) {const isRural = ef.visualKind === "mining" || ef.visualKind === "galamsey" || ef.visualKind === "methlab"; markNearestDestination(ef.x, ef.z, 1.9, isRural);}
  for (const uc of URBAN_CLUSTERS) {
    const cx = (uc.bounds[0] + uc.bounds[1]) * 0.5;
    const cz = (uc.bounds[2] + uc.bounds[3]) * 0.5;
    markNearestDestination(cx, cz, uc.density === "core" ? 2.5 : 1.5, uc.density === "village");
  }
  for (const node of nodes) {
    if (node.edges.length === 1) {
      node.isDestination = true;
      node.destWeight = Math.max(node.destWeight, 1.4);
      if (node.edges[0].tier === "dirt" || node.edges[0].tier === "subroad") {node.isRuralDest = true;}
    }
  }
  const destinations: DestinationEntry[] = [];
  const ruralDestinations: DestinationEntry[] = [];
  for (const node of nodes) {
    if (node.edges.length === 0) continue;
    if (node.isDestination) {
      const entry = { nodeId: node.id, weight: node.destWeight, isRural: node.isRuralDest };
      destinations.push(entry);
      if (node.isRuralDest) ruralDestinations.push(entry);
    }
  }
  return { nodes, edges, destinations, ruralDestinations };
}
export type SignalLightPhase = "green" | "amber" | "red";
export interface TrafficLightPlacement {
  nodeId: number;
  edgeIdx: number;
  axis: 0 | 1;
  poleX: number;
  poleY: number;
  poleZ: number;
  headX: number;
  headY: number;
  headZ: number;
  headYaw: number;
  armX: number;
  armY: number;
  armZ: number;
  armLen: number;
  yaw: number;
  stopLineX: number;
  stopLineY: number;
  stopLineZ: number;
  stopLineYaw: number;
  stopLineWidth: number;
}
export function getApproachZebraDist(node: RoadNode, edge: RoadEdge): number {
  if (node.isRoundabout) {
    return Math.min(edge.length * 0.36, Math.max(node.roundaboutOuterR + 1.05, node.maxCrossHalfWidth + 0.85));
  }
  return Math.min(edge.length * 0.34, Math.max(node.maxCrossHalfWidth + 0.85, edge.width * 0.42 + 1.05));
}
export function getApproachStopLineDist(node: RoadNode, edge: RoadEdge): number {
  const zebraDist = getApproachZebraDist(node, edge);
  return Math.min(edge.length * 0.42, zebraDist + 1.35);
}
export interface SpeedHumpSpot {
  x: number;
  z: number;
  yaw: number;
  width: number;
}
export function getObuasiSpeedHumpSpots(graph: RoadGraph): SpeedHumpSpot[] {
  const clearZones: Array<{ x: number; z: number; clearR: number }> = [];
  for (const node of graph.nodes) {
    if (node.edges.length < 3) continue;
    let maxW = 3.2;
    for (const ref of node.edges) {
      const edge = graph.edges[ref.edgeIdx];
      if (edge && edge.width > maxW) maxW = edge.width;
    }
    clearZones.push({ x: node.x, z: node.z, clearR: maxW * 0.65 + 5.9 });
  }
  const out: SpeedHumpSpot[] = [];
  for (const r of SECONDARY_ROADS) {
    const pts = samplePolyline(r.points, 18.0);
    for (let i = 1; i < pts.length - 1; i++) {
      const s = pts[i];
      if (!getUrbanClusterAt(s.x, s.z) || getRailDist(s.x, s.z) < 4.0) continue;
      let inJunc = false;
      for (let j = 0; j < clearZones.length; j++) {
        const dx = s.x - clearZones[j].x;
        const dz = s.z - clearZones[j].z;
        if (dx * dx + dz * dz < clearZones[j].clearR * clearZones[j].clearR) { inJunc = true; break; }
      }
      if (!inJunc) out.push({ x: s.x, z: s.z, yaw: s.yaw, width: r.width });
    }
  }
  return out;
}
export function getJunctionAxisPhase(node: RoadNode, axis: 0 | 1, simTime: number): SignalLightPhase {
  if (!node.isControlled || node.isRoundabout) return "green";
  const phase = (((simTime + node.phaseOffset) % node.cyclePeriod) + node.cyclePeriod) % node.cyclePeriod;
  let axis0Primary = false;
  let axis1Primary = false;
  for (let i = 0; i < node.edges.length; i++) {
    const e = node.edges[i];
    if (e.tier === "primary") {
      if (node.edgeAxis.get(e.edgeIdx) === 0) axis0Primary = true;
      else axis1Primary = true;
    }
  }
  const split = axis0Primary && !axis1Primary ? 0.58 : !axis0Primary && axis1Primary ? 0.42 : 0.5;
  const splitTime = node.cyclePeriod * split;
  const isAxisTurn = axis === 0 ? phase < splitTime : phase >= splitTime;
  if (!isAxisTurn) return "red";
  const slotDur = axis === 0 ? splitTime : node.cyclePeriod - splitTime;
  const localT = axis === 0 ? phase : phase - splitTime;
  const amberDuration = 2.0;
  const allRedClearance = 1.8;
  const greenDuration = Math.max(3.2, slotDur - amberDuration - allRedClearance);
  if (localT < greenDuration) return "green";
  if (localT < greenDuration + amberDuration) return "amber";
  return "red";
}
export function getJunctionSignalPhase(node: RoadNode, edgeIdx: number, simTime: number): SignalLightPhase {
  if (!node.isControlled || node.isRoundabout) return "green";
  const axis = node.edgeAxis.get(edgeIdx);
  if (axis === undefined) return "green";
  return getJunctionAxisPhase(node, axis, simTime);
}
export function canPedestrianStartCrossing(node: RoadNode, axis: 0 | 1, simTime: number, crossClearLead = 3.8): boolean {
  if (!node.isControlled || node.isRoundabout) return false;
  return (
    getJunctionAxisPhase(node, axis, simTime) === "red" &&
    getJunctionAxisPhase(node, axis, simTime + crossClearLead) === "red"
  );
}
export function buildTrafficLightPlacements(graph: RoadGraph): TrafficLightPlacement[] {
  const placements: TrafficLightPlacement[] = [];
  const sampleScratch = { x: 0, z: 0, tx: 0, tz: 1, curvature: 0 };
  for (const node of graph.nodes) {
    if (!node.isControlled || node.isRoundabout) continue;
    for (const conn of node.edges) {
      const edge = graph.edges[conn.edgeIdx];
      if (edge.length < 7.5) continue;
      const axis = node.edgeAxis.get(conn.edgeIdx) ?? 0;
      const stopDistFromNode = getApproachStopLineDist(node, edge);
      const distFromA = conn.dir === 1 ? stopDistFromNode : edge.length - stopDistFromNode;
      const approachDir: 1 | -1 = conn.dir === 1 ? -1 : 1;
      sampleEdgeAtDist(edge, distFromA, approachDir, sampleScratch);
      const rx = -sampleScratch.tz;
      const rz = sampleScratch.tx;
      const faceYaw = Math.atan2(sampleScratch.tx, sampleScratch.tz);
      const headYaw = normalizeAngle(faceYaw + Math.PI);
      const stopLineX = sampleScratch.x + rx * (edge.width * 0.25);
      const stopLineZ = sampleScratch.z + rz * (edge.width * 0.25);
      const stopLineY = getRoadSurfaceHeight(stopLineX, stopLineZ) + edge.deckHeight + 0.026;
      const stopLineWidth = Math.max(1.25, edge.width * 0.45);
      let chosenPoleX = 0;
      let chosenPoleZ = 0;
      let chosenCurbOffset = edge.width * 0.5 + 1.05;
      let foundPole = false;
      const alongOffsets = [0, 0.9, -0.75, 1.75, 2.5];
      const curbClearances = [0.95, 1.35, 1.75, 2.15];
      for (const along of alongOffsets) {
        if (foundPole) break;
        for (const clear of curbClearances) {
          const curbOff = edge.width * 0.5 + clear;
          const px = sampleScratch.x - sampleScratch.tx * along + rx * curbOff;
          const pz = sampleScratch.z - sampleScratch.tz * along + rz * curbOff;
          if (getNearestRoadDist(px, pz).dist < 0.65) continue;
          if (getDirtRoadDist(px, pz) < 0.65) continue;
          if (getRailDist(px, pz) < 1.8) continue;
          if (getStreamDist(px, pz) < 1.2) continue;
          if (getStreamBridgeDist(px, pz, true) < 2.2) continue;
          if (getDrivewayApronDist(px, pz) < 1.0) continue;
          if (isBlockedByProceduralBuilding(px, pz, 0.72)) continue;
          if (getCoastSignedDist(px, pz) > -7.0) continue;
          let tooClose = false;
          for (let i = 0; i < placements.length; i++) {
            const dx = px - placements[i].poleX;
            const dz = pz - placements[i].poleZ;
            if (dx * dx + dz * dz < 6.25) {tooClose = true; break;}
          }
          if (!tooClose) {
            chosenPoleX = px;
            chosenPoleZ = pz;
            chosenCurbOffset = curbOff;
            foundPole = true;
            break;
          }
        }
      }
      if (!foundPole) continue;
      const poleY = getRoadSurfaceHeight(chosenPoleX, chosenPoleZ);
      const armLen = Math.min(2.15, Math.max(1.15, chosenCurbOffset - edge.width * 0.24));
      const headX = chosenPoleX - rx * armLen;
      const headZ = chosenPoleZ - rz * armLen;
      const headY = poleY + 3.45;
      const armX = chosenPoleX - rx * (armLen * 0.5);
      const armZ = chosenPoleZ - rz * (armLen * 0.5);
      const armY = poleY + 3.68;
      placements.push({
        nodeId: node.id,
        edgeIdx: conn.edgeIdx,
        axis,
        poleX: chosenPoleX,
        poleY,
        poleZ: chosenPoleZ,
        headX,
        headY,
        headZ,
        headYaw,
        armX,
        armY,
        armZ,
        armLen,
        yaw: faceYaw,
        stopLineX,
        stopLineY,
        stopLineZ,
        stopLineYaw: faceYaw,
        stopLineWidth,
      });
    }
  }
  return placements;
}
export function planRoadRoute(
  graph: RoadGraph,
  startNode: number,
  goalNode: number,
  forbiddenFirstEdgeIdx: number,
  preferRural: boolean
): Array<{ edgeIdx: number; dir: 1 | -1 }> {
  if (startNode === goalNode) return [];
  const nCount = graph.nodes.length;
  const dist = new Float64Array(nCount).fill(Infinity);
  const prevNode = new Int32Array(nCount).fill(-1);
  const prevEdge = new Int32Array(nCount).fill(-1);
  const prevDir = new Int8Array(nCount).fill(1);
  const visited = new Uint8Array(nCount);
  dist[startNode] = 0;
  for (let step = 0; step < nCount; step++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < nCount; i++) {if (!visited[i] && dist[i] < best) {best = dist[i]; u = i;}}
    if (u < 0 || u === goalNode) break;
    visited[u] = 1;
    const nodeU = graph.nodes[u];
    for (const conn of nodeU.edges) {
      const edge = graph.edges[conn.edgeIdx];
      const v = conn.dir === 1 ? edge.nodeB : edge.nodeA;
      if (visited[v]) continue;
      let factor = tierTravelCostFactor(edge.tier);
      if (preferRural && (edge.tier === "dirt" || edge.tier === "subroad")) {factor *= 0.65;}
      let penalty = 0;
      if (u === startNode && conn.edgeIdx === forbiddenFirstEdgeIdx && nodeU.edges.length > 1) {penalty = 1800;}
      const alt = dist[u] + edge.length * factor + penalty;
      if (alt < dist[v]) {
        dist[v] = alt;
        prevNode[v] = u;
        prevEdge[v] = conn.edgeIdx;
        prevDir[v] = conn.dir;
      }
    }
  }
  if (prevNode[goalNode] < 0) return [];
  const path: Array<{ edgeIdx: number; dir: 1 | -1 }> = [];
  let cur = goalNode;
  while (cur !== startNode && cur >= 0) {
    const eIdx = prevEdge[cur];
    const dir = prevDir[cur] as 1 | -1;
    if (eIdx < 0) break;
    path.push({ edgeIdx: eIdx, dir });
    cur = prevNode[cur];
  }
  path.reverse();
  return path;
}
export function sampleEdgeAtDist(
  edge: RoadEdge,
  distFromA: number,
  dir: 1 | -1,
  out: { x: number; z: number; tx: number; tz: number; curvature: number }
): void {
  const samples = edge.samples;
  if (samples.length === 0) return;
  const clamped = Math.max(0, Math.min(edge.length, distFromA));
  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi - 1) {const mid = (lo + hi) >> 1; if (samples[mid].s <= clamped) lo = mid; else hi = mid;}
  const a = samples[lo];
  const b = samples[hi];
  const span = b.s - a.s;
  const frac = span > 1e-6 ? Math.max(0, Math.min(1, (clamped - a.s) / span)) : 0;
  const txRaw = a.tx + (b.tx - a.tx) * frac;
  const tzRaw = a.tz + (b.tz - a.tz) * frac;
  const tLen = Math.hypot(txRaw, tzRaw) || 1;
  out.x = a.x + (b.x - a.x) * frac;
  out.z = a.z + (b.z - a.z) * frac;
  out.tx = (txRaw / tLen) * dir;
  out.tz = (tzRaw / tLen) * dir;
  out.curvature = a.curvature + (b.curvature - a.curvature) * frac;
}
export function pickWeightedDestination(
  graph: RoadGraph,
  excludeNode: number,
  preferRural: boolean,
  rng: () => number
): number {
  const pool = preferRural && graph.ruralDestinations.length > 3 && rng() < 0.72 ? graph.ruralDestinations : graph.destinations;
  if (pool.length === 0) return 0;
  let totalW = 0;
  for (let i = 0; i < pool.length; i++) {if (pool[i].nodeId === excludeNode) continue; totalW += pool[i].weight;}
  if (totalW <= 0) return pool[0].nodeId;
  let roll = rng() * totalW;
  for (let i = 0; i < pool.length; i++) {
    if (pool[i].nodeId === excludeNode) continue;
    roll -= pool[i].weight;
    if (roll <= 0) return pool[i].nodeId;
  }
  return pool[pool.length - 1].nodeId;
}
const VEHICLE_PALETTE = ["#f8fafc", "#e2e8f0", "#dc2626", "#1d4ed8", "#15803d", "#eab308", "#ea580c", "#475569", "#7f1d1d", "#0f766e"];
const TAXI_BODY_COLORS = ["#f8fafc", "#e2e8f0", "#dc2626", "#1d4ed8", "#15803d", "#7f1d1d", "#334155", "#0f766e"];
const TROTRO_BODY_COLORS = ["#fffaf0", "#f8fafc", "#fef3c7", "#e0f2fe", "#eab308", "#1d4ed8", "#b91c1c"];
const PRAGYA_COLORS = ["#facc15", "#dc2626", "#15803d", "#2563eb"];
const PICKUP_COLORS = ["#f8fafc", "#d97706", "#1d4ed8", "#dc2626", "#15803d", "#78350f"];
export function createVehicleFleet(
  graph: RoadGraph,
  count: number,
  rng: () => number
): VehicleAgent[] {
  const fleet: VehicleAgent[] = [];
  if (graph.edges.length === 0) return fleet;
  const edgesByTier: Record<RoadTier, number[]> = {primary: [], secondary: [], subroad: [], dirt: [],};
  graph.edges.forEach((e, idx) => {if (e.length >= 10) {edgesByTier[e.tier].push(idx);}});
  const sampleTmp = { x: 0, z: 0, tx: 0, tz: 1, curvature: 0 };
  const targetCount = Math.min(count, 480);
  for (let i = 0; i < targetCount; i++) {
    let tierPool: number[];
    let kind: VehicleKind;
    let prefRural = false;
    const fracFleet = i / targetCount;
    if (fracFleet < 0.36 && edgesByTier.primary.length > 0) {
      tierPool = edgesByTier.primary;
      const m = i % 10;
      kind = m === 0 ? "police" : m === 1 ? "truck" : m === 2 || m === 6 ? "bus" : m === 3 || m === 5 ? "taxi" : m === 7 ? "tricycle" : m === 8 ? "pickup" : "sedan";
    } else if (fracFleet < 0.68 && edgesByTier.secondary.length > 0) {
      tierPool = edgesByTier.secondary;
      const m = i % 10;
      kind = m === 0 ? "police" : m === 1 ? "truck" : m === 2 || m === 6 ? "bus" : m === 3 || m === 5 ? "taxi" : m === 7 ? "tricycle" : m === 8 ? "pickup" : "sedan";
    } else if (fracFleet < 0.90 && edgesByTier.subroad.length > 0) {
      tierPool = edgesByTier.subroad;
      const m = i % 7;
      kind = m < 2 ? "tricycle" : m < 4 ? "taxi" : m === 4 ? "pickup" : "sedan";
    } else if (edgesByTier.dirt.length > 0) {
      tierPool = edgesByTier.dirt;
      kind = i % 5 === 0 ? "truck" : "pickup";
      prefRural = true;
    } else {tierPool = graph.edges.map((_, idx) => idx); kind = "sedan";}
    let edgeIdx = tierPool[Math.floor(rng() * tierPool.length)];
    let edge = graph.edges[edgeIdx];
    let dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    let distOnEdge = edge.length * 0.5;
    let distFromA = edge.length * 0.5;
    let wx = 0;
    let wz = 0;
    let yaw = 0;
    let validSpawn = false;
    for (let attempt = 0; attempt < 36; attempt++) {
      edgeIdx = tierPool[Math.floor(rng() * tierPool.length)];
      edge = graph.edges[edgeIdx];
      dir = (i + attempt) % 2 === 0 ? 1 : -1;
      const margin = Math.min(edge.length * 0.28, 4.8);
      const span = Math.max(0.5, edge.length - margin * 2);
      distFromA = margin + rng() * span;
      distOnEdge = dir === 1 ? distFromA : edge.length - distFromA;
      sampleEdgeAtDist(edge, distFromA, dir, sampleTmp);
      const rx = -sampleTmp.tz;
      const rz = sampleTmp.tx;
      wx = sampleTmp.x + rx * edge.laneOffset;
      wz = sampleTmp.z + rz * edge.laneOffset;
      yaw = Math.atan2(sampleTmp.tx, sampleTmp.tz);
      let tooClose = false;
      for (let f = 0; f < fleet.length; f++) {
        const dx = wx - fleet[f].visX;
        const dz = wz - fleet[f].visZ;
        if (dx * dx + dz * dz < 13.5) {tooClose = true; break;}
      }
      const nA = graph.nodes[edge.nodeA];
      const nB = graph.nodes[edge.nodeB];
      const inRoundabout =
        (nA && nA.isRoundabout && Math.hypot(wx - nA.x, wz - nA.z) < nA.roundaboutOuterR + 1.4) ||
        (nB && nB.isRoundabout && Math.hypot(wx - nB.x, wz - nB.z) < nB.roundaboutOuterR + 1.4);
      if (inRoundabout) continue;
      if (!tooClose) {validSpawn = true; break;}
    }
    if (!validSpawn) continue;
    const endNode = dir === 1 ? edge.nodeB : edge.nodeA;
    const destNode = pickWeightedDestination(graph, endNode, prefRural, rng);
    let route = planRoadRoute(graph, endNode, destNode, edgeIdx, prefRural);
    if (route.length === 0) {const altDest = pickWeightedDestination(graph, endNode, false, rng); route = planRoadRoute(graph, endNode, altDest, edgeIdx, false);}
    const isTruck = kind === "truck";
    const isBus = kind === "bus";
    const isTri = kind === "tricycle";
    const isPickup = kind === "pickup";
    const isPolice = kind === "police";
    const length = isTruck ? 2.18 : isBus ? 1.66 : isPickup ? 1.56 : isTri ? 0.82 : isPolice ? 1.44 : 1.36;
    const width = isTruck ? 0.76 : isBus ? 0.67 : isPickup ? 0.63 : isTri ? 0.44 : isPolice ? 0.60 : 0.57;
    const bodyH = isTruck ? 0.36 : isBus ? 0.40 : isPickup ? 0.27 : isTri ? 0.22 : 0.23;
    const wheelbase = length * 0.62;
    const groundClearance = isTruck ? 0.14 : isBus ? 0.125 : isPickup ? 0.12 : isTri ? 0.09 : isPolice ? 0.11 : 0.105;
    const maxSpeed = isPolice ? 14.6 + rng() * 2.2 : isTruck ? 10.6 + rng() * 1.4 : isBus ? 11.6 + rng() * 1.6 : isTri ? 8.6 + rng() * 1.4 : isPickup ? 12.2 + rng() * 2.0 : 13.0 + rng() * 2.5;
    const color =
      kind === "police"
        ? "#0f172a"
        : kind === "taxi"
          ? TAXI_BODY_COLORS[Math.floor(rng() * TAXI_BODY_COLORS.length)]
          : kind === "bus"
            ? TROTRO_BODY_COLORS[Math.floor(rng() * TROTRO_BODY_COLORS.length)]
            : kind === "tricycle"
              ? PRAGYA_COLORS[Math.floor(rng() * PRAGYA_COLORS.length)]
              : kind === "pickup"
                ? PICKUP_COLORS[Math.floor(rng() * PICKUP_COLORS.length)]
                : VEHICLE_PALETTE[Math.floor(rng() * VEHICLE_PALETTE.length)];
    fleet.push({
      id: fleet.length,
      kind,
      color,
      length,
      width,
      wheelbase,
      bodyH,
      groundClearance,
      maxSpeed,
      maxAccel: isPolice ? 7.2 : isTruck ? 3.4 : isBus ? 4.0 : 5.6,
      comfortDecel: isPolice ? 8.2 : isTruck ? 5.0 : isBus ? 5.4 : 7.0,
      prefRural,
      edgeIdx,
      dir,
      distOnEdge,
      speed: Math.min(edge.speedLimit, maxSpeed) * (0.55 + rng() * 0.35),
      accel: 0,
      isBraking: false,
      isEmergency: false,
      route,
      routeStep: 0,
      destNode,
      state: "driving",
      dwellTimer: 0,
      uturnElapsed: 0,
      uturnDuration: 1.85,
      uturnPivotX: 0,
      uturnPivotZ: 0,
      uturnStartAngle: 0,
      uturnRadius: 1.0,
      uturnClockwise: true,
      visX: wx,
      visZ: wz,
      visYaw: yaw,
      prevYaw: yaw,
      pitch: 0,
      roll: 0,
      suspPitch: 0,
      suspRoll: 0,
      curbPull: 0,
      cornerBlendDist: 1,
      cornerTotalDist: 1,
      cornerFromX: wx,
      cornerFromZ: wz,
      cornerCtrlX: wx,
      cornerCtrlZ: wz,
      cornerToX: wx,
      cornerToZ: wz,
      cornerEnterDist: distOnEdge,
      cornerFromYaw: yaw,
      stuckTimer: 0,
      turnSignal: 0,
      midStopCooldown: 8 + rng() * 18,
      yieldOffset: 0,
      rbActive: false,
      rbNodeId: -1,
      rbAngle: 0,
      rbRemaining: 0,
      rbTotalSweep: 0,
      rbProgress: 0,
      rbEntryRadius: 0,
      rbRadius: 0,
      rbNextEdgeIdx: -1,
      rbNextDir: 1,
      rbNextEnterDist: 0,
      reactionTimer: 0,
      wasHolding: false,
      passOffset: 0,
    });
  }
  return fleet;
}
const _sampleScratch = { x: 0, z: 0, tx: 0, tz: 1, curvature: 0 };
const _nextSampleScratch = { x: 0, z: 0, tx: 0, tz: 1, curvature: 0 };
const _laneBuckets = new Map<number, number[]>();
const _spatialGrid = new Map<number, number[]>();
const _nodeLockOwner = new Map<number, { edgeIdx: number; axis: number; count: number }>();
const _roundaboutBuckets = new Map<number, number[]>();
function spatialHash(cx: number, cz: number): number {return ((cx + 512) << 12) ^ (cz + 512);}

export interface RailArcTable {
  samples: Array<{ x: number; z: number; yaw: number }>;
  cumLen: Float32Array;
  totalLen: number;
  centralStationDist: number;
  stationFracs: number[];
}
export interface RailTrainSchedule {
  id: string;
  phaseOffset: number;
  stopsPerLoop: 2 | 4;
  carCount: number;
  carSpacing: number;
  isCommuter: boolean;
}
export const RAIL_LOOP_PERIOD = 76.0;
export const RAIL_TRAIN_SCHEDULES: RailTrainSchedule[] = [
  { id: "freight", phaseOffset: 0.0, stopsPerLoop: 2, carCount: 8, carSpacing: 4.45, isCommuter: false },
  { id: "commuter", phaseOffset: 0.34, stopsPerLoop: 4, carCount: 6, carSpacing: 4.42, isCommuter: true },
  { id: "ore_express", phaseOffset: 0.67, stopsPerLoop: 2, carCount: 6, carSpacing: 4.45, isCommuter: false },
];

let _sharedRailTable: RailArcTable | null = null;
export function buildRailArcTable(): RailArcTable {
  const raw = samplePolyline(RAILWAY_PATH.points, 1.0);
  const samples = raw.length > 2 && Math.hypot(raw[0].x - raw[raw.length - 1].x, raw[0].z - raw[raw.length - 1].z) < 0.5 ? raw.slice(0, raw.length - 1) : raw;
  const n = samples.length;
  const cumLen = new Float32Array(n + 1);
  let total = 0;
  for (let i = 0; i < n; i++) {
    cumLen[i] = total;
    const a = samples[i];
    const b = samples[(i + 1) % n];
    total += Math.hypot(b.x - a.x, b.z - a.z);
  }
  const totalLen = Math.max(1, total);
  cumLen[n] = totalLen;
  const findNearestDist = (tx: number, tz: number) => {
    let bestIdx = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < n; i++) {
      const dx = samples[i].x - tx;
      const dz = samples[i].z - tz;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
    }
    return cumLen[bestIdx];
  };
  const centralStationDist = findNearestDist(-81.5, -8.0);
  const stationTargets: Array<[number, number]> = [
    [-81.5, -8.0],
    [88.0, 158.0],
    [192.0, 20.0],
    [18.0, -107.5],
  ];
  const relFracs = stationTargets
    .map(([sx, sz]) => {
      const d = findNearestDist(sx, sz);
      return (((d - centralStationDist) % totalLen) + totalLen) % totalLen / totalLen;
    })
    .sort((a, b) => a - b);
  return { samples, cumLen, totalLen, centralStationDist, stationFracs: relFracs };
}

export function getSharedRailArcTable(): RailArcTable {
  if (!_sharedRailTable) _sharedRailTable = buildRailArcTable();
  return _sharedRailTable;
}

export function evalRailLoopState(
  elapsedTime: number,
  phaseOffset: number,
  table: RailArcTable,
  stopsPerLoop: 2 | 4 = 2
): { dist: number; speedNorm: number; isStopped: boolean } {
  const u = (((elapsedTime / RAIL_LOOP_PERIOD + phaseOffset) % 1) + 1) % 1;
  const stops = stopsPerLoop === 4 && table.stationFracs.length === 4 ? table.stationFracs : [0, 0.5];
  const segCount = stops.length;
  const segDur = 1 / segCount;
  const segIdx = Math.min(segCount - 1, Math.floor(u / segDur));
  const h = (u - segIdx * segDur) / segDur;
  const startFrac = stops[segIdx];
  const nextFrac = segIdx + 1 < segCount ? stops[segIdx + 1] : 1.0;
  const spanFrac = Math.max(0.05, nextFrac - startFrac);
  const dwellFrac = stopsPerLoop === 4 ? 0.14 : 0.09;
  const accelFrac = 0.14;
  const decelStart = 1.0 - accelFrac;
  const cruiseSpan = decelStart - (dwellFrac + accelFrac);
  const vMax = 1.0 / (cruiseSpan + accelFrac);
  let prog = 0;
  let speedNorm = 0;
  if (h <= dwellFrac) {
    prog = 0;
    speedNorm = 0;
  } else if (h <= dwellFrac + accelFrac) {
    const a = (h - dwellFrac) / accelFrac;
    prog = 0.5 * vMax * accelFrac * a * a;
    speedNorm = a;
  } else if (h <= decelStart) {
    prog = 0.5 * vMax * accelFrac + vMax * (h - dwellFrac - accelFrac);
    speedNorm = 1;
  } else {
    const b = (h - decelStart) / accelFrac;
    prog = 0.5 * vMax * accelFrac + vMax * cruiseSpan + vMax * accelFrac * (b - 0.5 * b * b);
    speedNorm = Math.max(0, 1 - b);
  }
  const loopFrac = startFrac + prog * spanFrac;
  const rawDist = table.centralStationDist + loopFrac * table.totalLen;
  const dist = ((rawDist % table.totalLen) + table.totalLen) % table.totalLen;
  return { dist, speedNorm, isStopped: speedNorm < 0.04 };
}

export function sampleRailAtDist(
  dist: number,
  table: RailArcTable,
  out?: { x: number; z: number; fx: number; fz: number }
): { x: number; z: number; fx: number; fz: number } {
  const target = out ?? { x: 0, z: 0, fx: 0, fz: 1 };
  const { samples, cumLen, totalLen } = table;
  const n = samples.length;
  if (n < 2) { target.x = 0; target.z = 0; target.fx = 0; target.fz = 1; return target; }
  const d = ((dist % totalLen) + totalLen) % totalLen;
  let lo = 0;
  let hi = n;
  while (lo + 1 < hi) {const mid = (lo + hi) >> 1; if (cumLen[mid] <= d) lo = mid; else hi = mid;}
  const i0 = lo % n;
  const i1 = (i0 + 1) % n;
  const segLen = Math.max(1e-4, cumLen[lo + 1] - cumLen[lo]);
  const frac = (d - cumLen[lo]) / segLen;
  const s0 = samples[i0];
  const s1 = samples[i1];
  target.x = s0.x + (s1.x - s0.x) * frac;
  target.z = s0.z + (s1.z - s0.z) * frac;
  const sPrev = samples[(i0 - 1 + n) % n];
  const sNext = samples[(i0 + 2) % n];
  const dx = sNext.x - sPrev.x;
  const dz = sNext.z - sPrev.z;
  const hLen = Math.hypot(dx, dz) || 1;
  target.fx = dx / hLen;
  target.fz = dz / hLen;
  return target;
}

interface RailCrossingStop {
  x: number;
  z: number;
  roadWidth: number;
  trackClear: number;
}
let _cachedRailCrossings: RailCrossingStop[] | null = null;
function getRailCrossingPoints(): RailCrossingStop[] {
  if (!_cachedRailCrossings) {
    _cachedRailCrossings = getRailwayCrossings().map((c) => {
      const sinAng = Math.max(0.62, Math.abs(Math.sin(c.roadYaw - c.yaw)));
      const trackClear = Math.min(5.2, 2.1 / sinAng + 1.55);
      return { x: c.x, z: c.z, roadWidth: c.roadWidth, trackClear };
    });
  }
  return _cachedRailCrossings;
}
const _trainSpanScratch: Array<{ x: number; z: number }> = [];
const _railSampleTmp = { x: 0, z: 0, fx: 0, fz: 1 };
export function getActiveTrainCheckPoints(simTime: number): Array<{ x: number; z: number }> {
  const table = getSharedRailArcTable();
  _trainSpanScratch.length = 0;
  for (let tIdx = 0; tIdx < RAIL_TRAIN_SCHEDULES.length; tIdx++) {
    const sched = RAIL_TRAIN_SCHEDULES[tIdx];
    const st = evalRailLoopState(simTime, sched.phaseOffset, table, sched.stopsPerLoop);
    const halfSpan = ((sched.carCount - 1) * 0.5) * sched.carSpacing;
    const offsets = [halfSpan + 10.0, halfSpan, 0, -halfSpan];
    for (let o = 0; o < offsets.length; o++) {
      sampleRailAtDist(st.dist + offsets[o], table, _railSampleTmp);
      _trainSpanScratch.push({ x: _railSampleTmp.x, z: _railSampleTmp.z });
    }
  }
  return _trainSpanScratch;
}
let _cachedSpeedHumpGraph: RoadGraph | null = null;
let _cachedSpeedHumps: SpeedHumpSpot[] = [];
function getCachedSpeedHumps(graph: RoadGraph): SpeedHumpSpot[] {
  if (_cachedSpeedHumpGraph !== graph) {
    _cachedSpeedHumpGraph = graph;
    _cachedSpeedHumps = getObuasiSpeedHumpSpots(graph);
  }
  return _cachedSpeedHumps;
}
export function stepTrafficSimulation(
  graph: RoadGraph,
  agents: VehicleAgent[],
  dtRaw: number,
  simTime: number,
  rng: () => number,
  heatLevel = 0,
  speedMult = 1.0
): void {
  const safeSpeedMult = Math.max(0.45, Math.min(1.5, Number.isFinite(speedMult) ? speedMult : 1.0));
  const dt = Math.min(dtRaw, 0.05);
  if (dt <= 0 || graph.edges.length === 0) return;
  _laneBuckets.forEach((arr) => { arr.length = 0; });
  _spatialGrid.forEach((arr) => { arr.length = 0; });
  _roundaboutBuckets.forEach((arr) => { arr.length = 0; });
  _nodeLockOwner.clear();
  const GRID_CELL = 10;
  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    if (a.rbActive && a.rbNodeId >= 0) {
      let rbArr = _roundaboutBuckets.get(a.rbNodeId);
      if (!rbArr) { rbArr = []; _roundaboutBuckets.set(a.rbNodeId, rbArr); }
      rbArr.push(i);
    } else {
      const key = a.edgeIdx * 2 + (a.dir === 1 ? 0 : 1);
      let bucket = _laneBuckets.get(key);
      if (!bucket) { bucket = []; _laneBuckets.set(key, bucket); }
      bucket.push(i);
    }
    const cx = Math.floor(a.visX / GRID_CELL);
    const cz = Math.floor(a.visZ / GRID_CELL);
    const sk = spatialHash(cx, cz);
    let cell = _spatialGrid.get(sk);
    if (!cell) { cell = []; _spatialGrid.set(sk, cell); }
    cell.push(i);
    if (a.state === "driving" && !a.rbActive) {
      const e = graph.edges[a.edgeIdx];
      const startNodeIdx = a.dir === 1 ? e.nodeA : e.nodeB;
      const endNodeIdx = a.dir === 1 ? e.nodeB : e.nodeA;
      const startNode = graph.nodes[startNodeIdx];
      const endNode = graph.nodes[endNodeIdx];
      if (startNode.edges.length >= 3 && !startNode.isRoundabout) {
        const boxR = startNode.maxCrossHalfWidth + a.length * 0.42 + 0.35;
        const dx = a.visX - startNode.x;
        const dz = a.visZ - startNode.z;
        if (dx * dx + dz * dz < boxR * boxR) {
          const ax = startNode.isControlled ? (startNode.edgeAxis.get(a.edgeIdx) ?? -2) : -2;
          const cur = _nodeLockOwner.get(startNodeIdx);
          if (!cur) _nodeLockOwner.set(startNodeIdx, { edgeIdx: a.edgeIdx, axis: ax, count: 1 });
          else if (cur.edgeIdx === a.edgeIdx || (ax >= 0 && cur.axis === ax)) cur.count++;
          else { cur.edgeIdx = -1; cur.axis = -1; }
        }
      }
      if (endNode.edges.length >= 3 && !endNode.isRoundabout) {
        const boxR = endNode.maxCrossHalfWidth + a.length * 0.35 + 0.2;
        const dx = a.visX - endNode.x;
        const dz = a.visZ - endNode.z;
        if (dx * dx + dz * dz < boxR * boxR) {
          const ax = endNode.isControlled ? (endNode.edgeAxis.get(a.edgeIdx) ?? -2) : -2;
          const cur = _nodeLockOwner.get(endNodeIdx);
          if (!cur) _nodeLockOwner.set(endNodeIdx, { edgeIdx: a.edgeIdx, axis: ax, count: 1 });
          else if (cur.edgeIdx === a.edgeIdx || (ax >= 0 && cur.axis === ax)) cur.count++;
          else { cur.edgeIdx = -1; cur.axis = -1; }
        }
      }
    }
  }
  _laneBuckets.forEach((bucket) => {
    if (bucket.length > 1) {
      bucket.sort((ia, ib) => (agents[ib].distOnEdge - agents[ia].distOnEdge) || (ib - ia));
    }
  });
  const trainCheckPoints = getActiveTrainCheckPoints(simTime);
  const crossings = getRailCrossingPoints();
  const activeCrossings: RailCrossingStop[] = [];
  for (let ci = 0; ci < crossings.length; ci++) {
    const cross = crossings[ci];
    for (let ti = 0; ti < trainCheckPoints.length; ti++) {
      const tr = trainCheckPoints[ti];
      const dx = tr.x - cross.x;
      const dz = tr.z - cross.z;
      if (dx * dx + dz * dz < 32.0 * 32.0) {
        activeCrossings.push(cross);
        break;
      }
    }
  }
  const emergencyAgents: number[] = [];
  for (let i = 0; i < agents.length; i++) {
    const isEm = agents[i].kind === "police" && heatLevel >= 10;
    agents[i].isEmergency = isEm;
    if (isEm) emergencyAgents.push(i);
  }
  for (let bIdx = 0; bIdx < agents.length; bIdx++) {
    const v = agents[bIdx];
    const edge = graph.edges[v.edgeIdx];
    v.turnSignal = 0;
    if (v.state === "dwelling") {
      v.stuckTimer = 0;
      v.wasHolding = true;
      v.reactionTimer = 0;
      v.speed = Math.max(0, v.speed - 9.0 * dt);
      v.accel = 0;
      v.isBraking = true;
      v.turnSignal = 1;
      v.dwellTimer -= v.isEmergency ? dt * 3.5 : dt;
      const shoulderPull = Math.min(0.82, edge.width * 0.24);
      v.curbPull += (shoulderPull - v.curbPull) * Math.min(1, dt * 4.2);
      v.passOffset += (0 - v.passOffset) * Math.min(1, dt * 5.0);
      const distFromA = v.dir === 1 ? v.distOnEdge : edge.length - v.distOnEdge;
      sampleEdgeAtDist(edge, distFromA, v.dir, _sampleScratch);
      const rx = -_sampleScratch.tz;
      const rz = _sampleScratch.tx;
      const targetX = _sampleScratch.x + rx * (edge.laneOffset + v.curbPull);
      const targetZ = _sampleScratch.z + rz * (edge.laneOffset + v.curbPull);
      v.visX += (targetX - v.visX) * Math.min(1, dt * 7);
      v.visZ += (targetZ - v.visZ) * Math.min(1, dt * 7);
      if (v.dwellTimer <= 0) {
        const distToEndNow = edge.length - v.distOnEdge;
        if (distToEndNow > 6.5) {
          // Real-life blind-spot check: don't pull out of shoulder stop while a car is passing alongside us
          let blindSpotClear = true;
          const bKeyMerge = v.edgeIdx * 2 + (v.dir === 1 ? 0 : 1);
          const bMerge = _laneBuckets.get(bKeyMerge);
          if (bMerge) {
            for (let k = 0; k < bMerge.length; k++) {
              const o = agents[bMerge[k]];
              if (o.id === v.id) continue;
              const dAlong = o.distOnEdge - v.distOnEdge;
              const minSep = 0.5 * (v.length + o.length) + 1.8;
              if (dAlong > -minSep - 1.5 && dAlong < minSep && (o.passOffset < -0.08 || o.speed > 1.2)) {
                blindSpotClear = false;
                break;
              }
            }
          }
          if (blindSpotClear) {
            v.state = "driving";
            v.midStopCooldown = 18 + rng() * 24;
          } else {
            v.dwellTimer = 0.35;
          }
        } else {
          const currentEndNode = v.dir === 1 ? edge.nodeB : edge.nodeA;
          const nodeObj = graph.nodes[currentEndNode];
          if (nodeObj.edges.length === 1) {
            const dEndA = v.dir === 1 ? edge.length : 0;
            sampleEdgeAtDist(edge, dEndA, v.dir, _sampleScratch);
            const urx = -_sampleScratch.tz;
            const urz = _sampleScratch.tx;
            v.state = "uturn";
            v.uturnElapsed = 0;
            v.uturnRadius = Math.max(0.75, edge.laneOffset);
            v.uturnPivotX = _sampleScratch.x - _sampleScratch.tx * (v.uturnRadius * 0.45);
            v.uturnPivotZ = _sampleScratch.z - _sampleScratch.tz * (v.uturnRadius * 0.45);
            v.uturnStartAngle = Math.atan2(urx, urz);
            v.uturnClockwise = false;
            v.speed = 3.2;
          } else {
            if (v.routeStep >= v.route.length) {
              v.destNode = pickWeightedDestination(graph, currentEndNode, v.prefRural, rng);
              v.route = planRoadRoute(graph, currentEndNode, v.destNode, v.edgeIdx, v.prefRural);
              v.routeStep = 0;
            }
            if (v.routeStep < v.route.length) {
              const nextSeg = v.route[v.routeStep++];
              const nextEdgeDwell = graph.edges[nextSeg.edgeIdx];
              const enterDistDwell = Math.min(nextEdgeDwell.length * 0.4, 1.4);
              const nDistFromAD = nextSeg.dir === 1 ? enterDistDwell : nextEdgeDwell.length - enterDistDwell;
              sampleEdgeAtDist(nextEdgeDwell, nDistFromAD, nextSeg.dir, _nextSampleScratch);
              const drx = -_nextSampleScratch.tz;
              const drz = _nextSampleScratch.tx;
              const destX = _nextSampleScratch.x + drx * nextEdgeDwell.laneOffset;
              const destZ = _nextSampleScratch.z + drz * nextEdgeDwell.laneOffset;
              v.cornerFromX = v.visX;
              v.cornerFromZ = v.visZ;
              v.cornerCtrlX = nodeObj.x;
              v.cornerCtrlZ = nodeObj.z;
              v.cornerToX = destX;
              v.cornerToZ = destZ;
              v.cornerEnterDist = enterDistDwell;
              v.cornerFromYaw = v.visYaw;
              v.cornerBlendDist = 0;
              v.cornerTotalDist = Math.max(1.8, Math.hypot(destX - v.visX, destZ - v.visZ) * 1.15);
              v.edgeIdx = nextSeg.edgeIdx;
              v.dir = nextSeg.dir;
              v.distOnEdge = 0.05;
              v.state = "driving";
            } else {
              const dEndA = v.dir === 1 ? edge.length : 0;
              sampleEdgeAtDist(edge, dEndA, v.dir, _sampleScratch);
              const urx = -_sampleScratch.tz;
              const urz = _sampleScratch.tx;
              v.state = "uturn";
              v.uturnElapsed = 0;
              v.uturnRadius = Math.max(0.58, edge.laneOffset);
              v.uturnPivotX = _sampleScratch.x - _sampleScratch.tx * (v.uturnRadius * 0.45);
              v.uturnPivotZ = _sampleScratch.z - _sampleScratch.tz * (v.uturnRadius * 0.45);
              v.uturnStartAngle = Math.atan2(urx, urz);
              v.uturnClockwise = false;
              v.speed = 3.2;
            }
          }
        }
      }
    } else if (v.state === "uturn") {
      v.stuckTimer = 0;
      v.wasHolding = false;
      v.uturnElapsed += dt;
      v.curbPull += (0 - v.curbPull) * Math.min(1, dt * 6);
      v.passOffset += (0 - v.passOffset) * Math.min(1, dt * 6);
      v.turnSignal = -1;
      const frac = Math.min(1, v.uturnElapsed / v.uturnDuration);
      const smoothFrac = frac * frac * (3 - 2 * frac);
      const sweep = Math.PI * smoothFrac;
      const radialAngle = v.uturnStartAngle + sweep;
      v.visX = v.uturnPivotX + Math.sin(radialAngle) * v.uturnRadius;
      v.visZ = v.uturnPivotZ + Math.cos(radialAngle) * v.uturnRadius;
      const tangentAngle = normalizeAngle(radialAngle + Math.PI * 0.5);
      v.visYaw = tangentAngle;
      v.speed = 3.6 * Math.sin(frac * Math.PI * 0.85 + 0.15);
      v.accel = 0;
      v.isBraking = false;
      if (frac >= 1) {
        const exitDir: 1 | -1 = v.dir === 1 ? -1 : 1;
        const exitStartNode = exitDir === 1 ? edge.nodeA : edge.nodeB;
        v.dir = exitDir;
        v.distOnEdge = Math.min(edge.length * 0.5, 0.8 + v.uturnRadius * 0.45);
        v.destNode = pickWeightedDestination(graph, exitStartNode, v.prefRural, rng);
        v.route = planRoadRoute(graph, exitStartNode, v.destNode, v.edgeIdx, v.prefRural);
        v.routeStep = 0;
        if (v.route.length > 0 && v.route[0].edgeIdx === v.edgeIdx && v.route[0].dir === v.dir) { v.routeStep = 1; }
        v.state = "driving";
        v.cornerFromX = v.visX;
        v.cornerFromZ = v.visZ;
        v.cornerCtrlX = v.visX;
        v.cornerCtrlZ = v.visZ;
        v.cornerToX = v.visX;
        v.cornerToZ = v.visZ;
        v.cornerEnterDist = v.distOnEdge;
        v.cornerFromYaw = v.visYaw;
        v.cornerBlendDist = 1;
        v.cornerTotalDist = 1;
      }
    } else if (v.rbActive) {
      const rbNode = graph.nodes[v.rbNodeId];
      if (!rbNode || !rbNode.isRoundabout) {
        v.rbActive = false;
      } else {
        const fx = Math.sin(v.visYaw);
        const fz = Math.cos(v.visYaw);
        let rbLeadGap = Infinity;
        let rbLeadSpeed = 12;
        const rbList = _roundaboutBuckets.get(v.rbNodeId);
        if (rbList) {
          for (let ri = 0; ri < rbList.length; ri++) {
            const otherIdx = rbList[ri];
            if (otherIdx === bIdx) continue;
            const other = agents[otherIdx];
            // In CCW ring (decreasing rbAngle), a car ahead has smaller rbAngle
            let angAhead = v.rbAngle - other.rbAngle;
            while (angAhead < 0) angAhead += Math.PI * 2;
            while (angAhead >= Math.PI * 2) angAhead -= Math.PI * 2;
            if (angAhead > 0.005 && angAhead < Math.PI * 0.85) {
              const arcDist = angAhead * Math.max(2.0, v.rbRadius);
              const gap = arcDist - 0.5 * (v.length + other.length);
              if (gap < rbLeadGap) {
                rbLeadGap = gap;
                rbLeadSpeed = other.speed;
              }
            }
          }
        }
        const cgx = Math.floor(v.visX / GRID_CELL);
        const cgz = Math.floor(v.visZ / GRID_CELL);
        for (let ox = -1; ox <= 1; ox++) {
          for (let oz = -1; oz <= 1; oz++) {
            const cell = _spatialGrid.get(spatialHash(cgx + ox, cgz + oz));
            if (!cell) continue;
            for (let cIdx = 0; cIdx < cell.length; cIdx++) {
              const otherIdx = cell[cIdx];
              if (otherIdx === bIdx) continue;
              const other = agents[otherIdx];
              // Circulating traffic has priority over waiting approach cars outside the ring;
              // only brake for other circulating cars or vehicles ahead on our exit arm!
              const isOtherOnExitArm = other.edgeIdx === v.rbNextEdgeIdx && other.dir === v.rbNextDir;
              if (!other.rbActive && !(v.rbRemaining < 0.65 && isOtherOnExitArm)) continue;
              const dx = other.visX - v.visX;
              const dz = other.visZ - v.visZ;
              const fwd = dx * fx + dz * fz;
              if (fwd <= 0.05 || fwd > 9.0) continue;
              const lat = Math.abs(dx * (-fz) + dz * fx);
              if (lat < 0.5 * (v.width + other.width) + 0.30) {
                const otherFx = Math.sin(other.visYaw);
                const otherFz = Math.cos(other.visYaw);
                const hDot = Math.max(0, fx * otherFx + fz * otherFz);
                const gap = fwd - 0.5 * (v.length + other.length);
                if (gap < rbLeadGap) {
                  rbLeadGap = gap;
                  rbLeadSpeed = other.speed * hDot;
                }
              }
            }
          }
        }
        // Check exit arm tail space when nearing roundabout exit
        if (v.rbRemaining < 0.55 && v.rbNextEdgeIdx >= 0) {
          const nextKey = v.rbNextEdgeIdx * 2 + (v.rbNextDir === 1 ? 0 : 1);
          const nextBucket = _laneBuckets.get(nextKey);
          if (nextBucket && nextBucket.length > 0) {
            const tail = agents[nextBucket[nextBucket.length - 1]];
            const distFromExit = tail.distOnEdge - v.rbNextEnterDist;
            if (distFromExit > -1.0 && distFromExit < 6.0) {
              const exitArc = v.rbRemaining * Math.max(2.0, v.rbRadius);
              const exitGap = exitArc + Math.max(0, distFromExit) - 0.5 * (v.length + tail.length);
              if (exitGap < rbLeadGap) {
                rbLeadGap = exitGap;
                rbLeadSpeed = tail.speed;
              }
            }
          }
        }
        const cruiseSpeed = Math.min(v.maxSpeed * 0.58, 7.2) * safeSpeedMult;
        const vRatioRb = v.speed / Math.max(1.2, cruiseSpeed);
        const freeAccRb = v.maxAccel * (1 - vRatioRb * vRatioRb * vRatioRb * vRatioRb);
        let intDecelRb = 0;
        if (rbLeadGap < 14) {
          const sGap = Math.max(0.10, rbLeadGap);
          const dv = v.speed - rbLeadSpeed;
          const sStar = 1.35 + Math.max(0, v.speed * 0.85 + (v.speed * dv) / (2 * Math.sqrt(v.maxAccel * v.comfortDecel)));
          intDecelRb = v.maxAccel * ((sStar / sGap) * (sStar / sGap));
        }
        const rbAccel = Math.max(-12.0, Math.min(v.maxAccel, freeAccRb - intDecelRb));
        v.accel = rbAccel;
        v.speed = Math.max(0, Math.min(cruiseSpeed + 0.6, v.speed + rbAccel * dt));
        if (rbLeadGap <= 0.25 && rbLeadSpeed <= v.speed + 0.1) {
          v.speed = Math.min(v.speed, Math.max(0, rbLeadSpeed * 0.75));
          if (rbLeadGap <= 0.18 && rbLeadSpeed < 0.25) v.speed = 0;
        }
        v.isBraking = rbAccel < -0.6 || (v.speed < 0.45 && rbLeadGap < 3.0);
        v.stuckTimer = 0;
        // Signal right before exiting roundabout, signal left when taking > 180 deg sweep
        if (v.rbRemaining < 0.85) v.turnSignal = 1;
        else if (v.rbTotalSweep > Math.PI * 1.15) v.turnSignal = -1;
        let arcStep = v.speed * dt;
        if (rbLeadGap < 2.0 && rbLeadSpeed < v.speed) {
          arcStep = Math.min(arcStep, Math.max(0, rbLeadGap - 0.20));
        }
        // Smooth radial blend from entry radius into circulating radius and out toward exit
        const entryBlendArc = Math.min(0.65, Math.max(0.18, v.rbTotalSweep * 0.42));
        const exitBlendArc = Math.min(0.50, Math.max(0.15, v.rbTotalSweep * 0.30));
        const evalRbRadius = (prog: number, rem: number) => {
          let r = v.rbRadius;
          if (prog < entryBlendArc) {
            const u = Math.max(0, Math.min(1, prog / entryBlendArc));
            const sm = u * u * (3 - 2 * u);
            r = v.rbEntryRadius + (v.rbRadius - v.rbEntryRadius) * sm;
          }
          if (rem < exitBlendArc && v.rbTotalSweep > 0.35) {
            const u = Math.max(0, Math.min(1, (exitBlendArc - rem) / exitBlendArc));
            const sm = u * u * (3 - 2 * u);
            const exitTargetR = Math.max(v.rbRadius, rbNode.roundaboutOuterR - 0.32);
            r = r + (exitTargetR - r) * sm;
          }
          return r;
        };
        const prevR = evalRbRadius(v.rbProgress, v.rbRemaining);
        const dTheta = Math.min(v.rbRemaining, arcStep / Math.max(2.0, prevR));
        v.rbAngle -= dTheta;
        v.rbRemaining -= dTheta;
        v.rbProgress += dTheta;
        const curR = evalRbRadius(v.rbProgress, v.rbRemaining);
        const newX = rbNode.x + Math.cos(v.rbAngle) * curR;
        const newZ = rbNode.z + Math.sin(v.rbAngle) * curR;
        const moveDx = newX - v.visX;
        const moveDz = newZ - v.visZ;
        const moveLen = Math.hypot(moveDx, moveDz);
        v.visX = newX;
        v.visZ = newZ;
        const targetYaw = moveLen > 0.008
          ? Math.atan2(moveDx, moveDz)
          : Math.atan2(Math.sin(v.rbAngle), -Math.cos(v.rbAngle));
        const dYaw = normalizeAngle(targetYaw - v.visYaw);
        v.visYaw = normalizeAngle(v.visYaw + dYaw * Math.min(1, dt * 14));
        if (v.rbRemaining <= 0.002) {
          const nextEdge = graph.edges[v.rbNextEdgeIdx];
          let exitBlocked = false;
          let safeEnterDist = v.rbNextEnterDist;
          if (nextEdge) {
            const nextKey = v.rbNextEdgeIdx * 2 + (v.rbNextDir === 1 ? 0 : 1);
            const nextBucket = _laneBuckets.get(nextKey);
            if (nextBucket && nextBucket.length > 0) {
              const tail = agents[nextBucket[nextBucket.length - 1]];
              const minSpace = 0.5 * (v.length + tail.length) + 0.45;
              if (tail.distOnEdge < safeEnterDist + minSpace) {
                const tightEnter = Math.max(rbNode.roundaboutOuterR - 0.25, tail.distOnEdge - minSpace);
                if (tightEnter < rbNode.roundaboutOuterR - 0.25 || tail.distOnEdge < rbNode.roundaboutOuterR + 0.35) {
                  exitBlocked = true;
                } else {
                  safeEnterDist = tightEnter;
                }
              }
            }
          }
          if (exitBlocked) {
            v.rbRemaining = 0.02;
            v.speed = 0;
            v.isBraking = true;
          } else {
            if (nextEdge) {
              const nDistFromA = v.rbNextDir === 1 ? safeEnterDist : nextEdge.length - safeEnterDist;
              sampleEdgeAtDist(nextEdge, nDistFromA, v.rbNextDir, _nextSampleScratch);
              const nrx = -_nextSampleScratch.tz;
              const nrz = _nextSampleScratch.tx;
              const exitX = _nextSampleScratch.x + nrx * nextEdge.laneOffset;
              const exitZ = _nextSampleScratch.z + nrz * nextEdge.laneOffset;
              v.cornerFromX = v.visX;
              v.cornerFromZ = v.visZ;
              v.cornerCtrlX = (v.visX + exitX) * 0.5;
              v.cornerCtrlZ = (v.visZ + exitZ) * 0.5;
              v.cornerToX = exitX;
              v.cornerToZ = exitZ;
              v.cornerEnterDist = safeEnterDist;
              v.cornerFromYaw = v.visYaw;
              v.cornerBlendDist = 0;
              v.cornerTotalDist = Math.max(1.2, Math.hypot(exitX - v.visX, exitZ - v.visZ) * 1.12);
              v.edgeIdx = v.rbNextEdgeIdx;
              v.dir = v.rbNextDir;
              v.distOnEdge = Math.max(0.05, safeEnterDist - v.cornerTotalDist * 0.5);
            }
            v.rbActive = false;
            v.rbNodeId = -1;
          }
        }
      }
    } else {
      let desiredYield = 0;
      let emergencySlowFactor = 1.0;
      if (!v.isEmergency && emergencyAgents.length > 0) {
        for (let ei = 0; ei < emergencyAgents.length; ei++) {
          const em = agents[emergencyAgents[ei]];
          const edx = v.visX - em.visX;
          const edz = v.visZ - em.visZ;
          const d2 = edx * edx + edz * edz;
          if (d2 < 240) {
            desiredYield = Math.min(0.55, edge.width * 0.16);
            emergencySlowFactor = 0.45;
            break;
          }
        }
      }
      v.yieldOffset += (desiredYield - v.yieldOffset) * Math.min(1, dt * 4.5);
      v.curbPull += (v.yieldOffset - v.curbPull) * Math.min(1, dt * 4.5);
      const distFromA = v.dir === 1 ? v.distOnEdge : edge.length - v.distOnEdge;
      sampleEdgeAtDist(edge, distFromA, v.dir, _sampleScratch);
      const targetNodeIdx = v.dir === 1 ? edge.nodeB : edge.nodeA;
      const targetNode = graph.nodes[targetNodeIdx];
      const distToEnd = Math.max(0, edge.length - v.distOnEdge);
      const speedBoost = v.isEmergency ? 1.32 + Math.min(0.35, (heatLevel / 100) * 0.35) : 1.0;
      const curveCap = _sampleScratch.curvature > 0.04 ? Math.max(4.4, 10.4 / (1 + _sampleScratch.curvature * 9.2)) : v.maxSpeed * speedBoost;
      let vDesired = Math.min(edge.speedLimit * speedBoost, v.maxSpeed * speedBoost, curveCap) * safeSpeedMult * emergencySlowFactor;
      // Trotro & taxi shoulder stops (away from junctions, roundabouts, and railway crossings)
      if ((v.kind === "bus" || v.kind === "taxi") && !v.isEmergency && (edge.tier === "primary" || edge.tier === "secondary") && edge.length > 26) {
        v.midStopCooldown -= dt;
        if (v.midStopCooldown <= 0 && v.distOnEdge > 10 && distToEnd > 14 && v.speed < 9.5) {
          let clearForStop = true;
          for (let ci = 0; ci < crossings.length; ci++) {
            const dx = v.visX - crossings[ci].x;
            const dz = v.visZ - crossings[ci].z;
            if (dx * dx + dz * dz < 144) { clearForStop = false; break; }
          }
          if (clearForStop) {
            const bKeyStop = v.edgeIdx * 2 + (v.dir === 1 ? 0 : 1);
            const bStop = _laneBuckets.get(bKeyStop);
            if (bStop) {
              for (let k = 0; k < bStop.length; k++) {
                const o = agents[bStop[k]];
                if (o.id !== v.id && o.state === "dwelling" && Math.abs(o.distOnEdge - v.distOnEdge) < 12) {
                  clearForStop = false;
                  break;
                }
              }
            }
          }
          if (clearForStop) {
            v.state = "dwelling";
            v.dwellTimer = v.kind === "bus" ? 2.8 + rng() * 1.8 : 1.9 + rng() * 1.4;
            v.midStopCooldown = 22 + rng() * 24;
          } else {
            v.midStopCooldown = 4.0;
          }
        }
      }
      const hasNextEdge = v.routeStep < v.route.length;
      let nextTurnCross = 0;
      if (distToEnd < 15.0) {
        if (targetNode.edges.length === 1 || v.routeStep >= v.route.length) {
          vDesired = Math.min(vDesired, 3.6 + distToEnd * 0.5);
        } else if (targetNode.isRoundabout) {
          // Slow gracefully for roundabout entry
          vDesired = Math.min(vDesired, 5.2 + Math.max(0, distToEnd - targetNode.roundaboutOuterR) * 0.65);
        } else if (hasNextEdge) {
          const nextSeg = v.route[v.routeStep];
          const nextEdge = graph.edges[nextSeg.edgeIdx];
          const nextDistFromA = nextSeg.dir === 1 ? 0 : nextEdge.length;
          sampleEdgeAtDist(nextEdge, nextDistFromA, nextSeg.dir, _nextSampleScratch);
          const turnDot = Math.max(-1, Math.min(1, _sampleScratch.tx * _nextSampleScratch.tx + _sampleScratch.tz * _nextSampleScratch.tz));
          nextTurnCross = _sampleScratch.tx * _nextSampleScratch.tz - _sampleScratch.tz * _nextSampleScratch.tx;
          if (turnDot < 0.78) {
            v.turnSignal = nextTurnCross > 0 ? 1 : -1;
            const turnCap = 4.0 + Math.max(0, turnDot) * 4.2;
            vDesired = Math.min(vDesired, turnCap + distToEnd * 0.42);
          }
        }
      }
      if (!v.isEmergency && edge.tier === "secondary") {
        const humps = getCachedSpeedHumps(graph);
        const hfx = _sampleScratch.tx;
        const hfz = _sampleScratch.tz;
        for (let hi = 0; hi < humps.length; hi++) {
          const h = humps[hi];
          const dx = h.x - v.visX;
          const dz = h.z - v.visZ;
          const d2 = dx * dx + dz * dz;
          if (d2 < 36.0) {
            const ahead = dx * hfx + dz * hfz;
            if (ahead > -0.6 && ahead < 4.5) {
              vDesired = Math.min(vDesired, 5.2);
              break;
            }
          }
        }
      }
      // 1. Same-lane car-following + smooth overtaking of shoulder-stopped trotros/taxis
      let physicalLeadGap = Infinity;
      let physicalLeadSpeed = vDesired;
      let sameLaneLeadGap = Infinity;
      let sameLaneLeadSpeed = vDesired;
      let desiredPassOffset = 0;
      let overtakingIdx = -1;
      const bucketKey = v.edgeIdx * 2 + (v.dir === 1 ? 0 : 1);
      const bucket = _laneBuckets.get(bucketKey);
      if (bucket) {
        for (let k = 0; k < bucket.length; k++) {
          const otherIdx = bucket[k];
          if (otherIdx === bIdx) break;
          const other = agents[otherIdx];
          if (other.state === "uturn") continue;
          const rawGap = other.distOnEdge - v.distOnEdge - 0.5 * (other.length + v.length);
          // Check if we can safely overtake a pulled-over dwelling trotro/taxi on a wide road
          if (
            other.state === "dwelling" &&
            other.dwellTimer > 0.85 &&
            other.curbPull > 0.42 &&
            edge.width >= 5.8 &&
            rawGap > -(other.length + v.length + 0.6) &&
            rawGap < 10.5 &&
            distToEnd > 14.0 &&
            v.distOnEdge > 4.0
          ) {
            let oncomingClear = true;
            const oppDir: 1 | -1 = v.dir === 1 ? -1 : 1;
            const oppKey = v.edgeIdx * 2 + (oppDir === 1 ? 0 : 1);
            const oppBucket = _laneBuckets.get(oppKey);
            if (oppBucket) {
              const myDistFromA = v.dir === 1 ? v.distOnEdge : edge.length - v.distOnEdge;
              for (let oi = 0; oi < oppBucket.length; oi++) {
                const opp = agents[oppBucket[oi]];
                const oppDistFromA = opp.dir === 1 ? opp.distOnEdge : edge.length - opp.distOnEdge;
                const relAlong = (oppDistFromA - myDistFromA) * v.dir;
                if (relAlong > -3.0 && relAlong < 20.0) {
                  oncomingClear = false;
                  break;
                }
              }
            }
            if (oncomingClear) {
              desiredPassOffset = -Math.min(0.92, edge.laneOffset * 0.76);
              overtakingIdx = otherIdx;
              if (rawGap > -0.5) v.turnSignal = -1;
              vDesired = Math.min(vDesired, 8.2 * safeSpeedMult);
              // Only ignore longitudinal block once laterally clear of the stopped vehicle
              if (v.passOffset < -0.52 || rawGap > 2.4) {
                continue;
              }
            }
          }
          if (rawGap < sameLaneLeadGap) { sameLaneLeadGap = rawGap; sameLaneLeadSpeed = other.speed; }
          if (rawGap < physicalLeadGap) { physicalLeadGap = rawGap; physicalLeadSpeed = other.speed; }
        }
      }
      v.passOffset += (desiredPassOffset - v.passOffset) * Math.min(1, dt * 4.5);
      // 2. Look ahead into destination edge so vehicles smoothly match queue behind turning cars
      if (hasNextEdge && distToEnd < 11.0 && !targetNode.isRoundabout) {
        const nextSeg = v.route[v.routeStep];
        const nextKey = nextSeg.edgeIdx * 2 + (nextSeg.dir === 1 ? 0 : 1);
        const nextBucket = _laneBuckets.get(nextKey);
        if (nextBucket && nextBucket.length > 0) {
          const tail = agents[nextBucket[nextBucket.length - 1]];
          const acrossGap = distToEnd + tail.distOnEdge - 0.5 * (v.length + tail.length);
          if (acrossGap > 0 && acrossGap < physicalLeadGap) {
            physicalLeadGap = acrossGap;
            physicalLeadSpeed = tail.speed;
          }
        }
      }
      // 3. 2D spatial conflict check (junction crossing, merging, corner blending)
      const fx = Math.sin(v.visYaw);
      const fz = Math.cos(v.visYaw);
      const rxv = -fz;
      const rzv = fx;
      const inCornerBlend = v.cornerBlendDist < v.cornerTotalDist;
      const gcx = Math.floor(v.visX / GRID_CELL);
      const gcz = Math.floor(v.visZ / GRID_CELL);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const cell = _spatialGrid.get(spatialHash(gcx + ox, gcz + oz));
          if (!cell) continue;
          for (let cIdx = 0; cIdx < cell.length; cIdx++) {
            const otherIdx = cell[cIdx];
            if (otherIdx === bIdx || otherIdx === overtakingIdx) continue;
            const other = agents[otherIdx];
            const otherFx = Math.sin(other.visYaw);
            const otherFz = Math.cos(other.visYaw);
            const headingDot = fx * otherFx + fz * otherFz;
            // Ignore opposing-lane cars on the same road (unless actively passing across centerline)
            if (headingDot < -0.52 && other.edgeIdx === v.edgeIdx && other.dir !== v.dir && Math.abs(v.passOffset) < 0.25) continue;
            // Ignore stopped cars waiting on another arm when we are already clearing our turn arc
            if (inCornerBlend && other.edgeIdx !== v.edgeIdx && other.speed < 0.25 && headingDot < 0.25) continue;
            const dx = other.visX - v.visX;
            const dz = other.visZ - v.visZ;
            const fwd = dx * fx + dz * fz;
            if (fwd <= 0.05 || fwd > 12.5) continue;
            const lat = Math.abs(dx * rxv + dz * rzv);
            const reqLat = 0.5 * (v.width + other.width) + (headingDot < -0.45 ? 0.14 : 0.28);
            if (lat < reqLat) {
              const gap2D = fwd - 0.5 * (v.length + other.length);
              const projSpeed = Math.max(0, other.speed * Math.max(0, headingDot));
              if (gap2D < physicalLeadGap) { physicalLeadGap = gap2D; physicalLeadSpeed = projSpeed; }
            }
          }
        }
      }
      let leadGap = physicalLeadGap;
      let leadSpeed = physicalLeadSpeed;
      // 4. Intersection rules: signals, directional roundabout yield, box-locking, left-turn & minor-road yield
      const stopLineDist = targetNode.edges.length >= 3 ? getApproachStopLineDist(targetNode, edge) : 1.1;
      const entryNodeStopMargin = targetNode.edges.length >= 3 ? stopLineDist + v.length * 0.5 + 0.32 : 1.5;
      const beforeStopLine = distToEnd >= entryNodeStopMargin - 0.45;
      let mustHoldAtLine = false;
      let holdReasonStrict = false; // true = traffic light / railway / roundabout yield (NEVER bypassed)
      let holdReasonSoft = false;   // true = uncontrolled yield / box lock (eligible for cautious tie-break)
      if (targetNode.edges.length >= 3 && beforeStopLine) {
        const lock = _nodeLockOwner.get(targetNodeIdx);
        const myAxis = targetNode.isControlled ? (targetNode.edgeAxis.get(v.edgeIdx) ?? -2) : -2;
        if (targetNode.isRoundabout) {
          if (!v.isEmergency && distToEnd < entryNodeStopMargin + 4.0) {
            const rbList = _roundaboutBuckets.get(targetNode.id);
            if (rbList && rbList.length > 0) {
              const entryAngle = Math.atan2(v.visZ - targetNode.z, v.visX - targetNode.x);
              for (let ri = 0; ri < rbList.length; ri++) {
                const other = agents[rbList[ri]];
                // In CCW ring (decreasing rbAngle), cars approaching from your LEFT have angle > entryAngle
                let upstream = other.rbAngle - entryAngle;
                while (upstream < 0) upstream += Math.PI * 2;
                while (upstream >= Math.PI * 2) upstream -= Math.PI * 2;
                const inConflictArc = upstream < 1.55 || upstream > Math.PI * 2 - 0.32;
                if (inConflictArc) {
                  // Don't yield if the circulating car is exiting well before our entry arm
                  const exitsBeforeUs = upstream < 1.55 && upstream > 0.28 && other.rbRemaining < upstream - 0.22;
                  if (!exitsBeforeUs) {
                    mustHoldAtLine = true;
                    holdReasonStrict = true;
                    break;
                  }
                }
              }
            }
          }
        } else if (targetNode.isControlled && !v.isEmergency) {
          const sigPhase = getJunctionSignalPhase(targetNode, v.edgeIdx, simTime);
          if (sigPhase === "red") {
            mustHoldAtLine = true;
            holdReasonStrict = true;
          } else if (sigPhase === "amber") {
            // Stop on amber if comfortably able to brake before the line
            const brakeDist = (v.speed * v.speed) / (2 * Math.max(4.0, v.comfortDecel));
            const distToStopBar = distToEnd - entryNodeStopMargin;
            if (distToStopBar > Math.max(0.8, brakeDist * 0.72) || v.speed < 3.8) {
              mustHoldAtLine = true;
              holdReasonStrict = true;
            }
          }
        } else if (targetNode.isControlled && v.isEmergency) {
          const sigPhase = getJunctionSignalPhase(targetNode, v.edgeIdx, simTime);
          if (sigPhase === "red") {
            vDesired = Math.min(vDesired, 6.2);
          }
        }
        // Never enter an intersection box while cross-traffic is still clearing it
        if (!mustHoldAtLine && !targetNode.isRoundabout && lock && lock.edgeIdx !== v.edgeIdx && !(myAxis >= 0 && lock.axis === myAxis)) {
          mustHoldAtLine = true;
          holdReasonSoft = true;
        }
        // Uncontrolled minor-to-major road yield
        if (!mustHoldAtLine && !targetNode.isControlled && !v.isEmergency && (edge.tier === "subroad" || edge.tier === "dirt")) {
          for (let ni = 0; ni < targetNode.edges.length; ni++) {
            const conn = targetNode.edges[ni];
            if (conn.edgeIdx === v.edgeIdx) continue;
            if (conn.tier !== "primary" && conn.tier !== "secondary") continue;
            const oppApproachDir: 1 | -1 = conn.dir === 1 ? -1 : 1;
            const majKey = conn.edgeIdx * 2 + (oppApproachDir === 1 ? 0 : 1);
            const majBucket = _laneBuckets.get(majKey);
            if (majBucket && majBucket.length > 0) {
              const majEdge = graph.edges[conn.edgeIdx];
              const leadMaj = agents[majBucket[0]];
              if (majEdge.length - leadMaj.distOnEdge < 18.0 && leadMaj.speed > 1.2) {
                mustHoldAtLine = true;
                holdReasonSoft = true;
                break;
              }
            }
          }
        }
        // Left-turn yield to oncoming straight/right traffic on same corridor
        if (!mustHoldAtLine && !targetNode.isRoundabout && nextTurnCross < -0.25 && distToEnd < entryNodeStopMargin + 3.8 && !v.isEmergency) {
          for (let ni = 0; ni < targetNode.edges.length; ni++) {
            const conn = targetNode.edges[ni];
            if (conn.edgeIdx === v.edgeIdx) continue;
            const connAxis = targetNode.edgeAxis.get(conn.edgeIdx);
            if (targetNode.isControlled && connAxis !== myAxis) continue;
            if (!targetNode.isControlled && Math.abs(normalizeAngle(conn.exitAngle - Math.atan2(_sampleScratch.tx, _sampleScratch.tz))) > 0.65) continue;
            const oppApproachDir: 1 | -1 = conn.dir === 1 ? -1 : 1;
            const oppKey = conn.edgeIdx * 2 + (oppApproachDir === 1 ? 0 : 1);
            const oppBucket = _laneBuckets.get(oppKey);
            if (oppBucket && oppBucket.length > 0) {
              const oppEdge = graph.edges[conn.edgeIdx];
              const oppLead = agents[oppBucket[0]];
              if (oppEdge.length - oppLead.distOnEdge < 14.5 && oppLead.speed > 1.2 && oppLead.turnSignal !== -1) {
                mustHoldAtLine = true;
                holdReasonSoft = true;
                break;
              }
            }
          }
        }
        // Don't block the box: verify exit arm has room before crossing stop bar
        if (!mustHoldAtLine && !targetNode.isRoundabout && hasNextEdge && !v.isEmergency && distToEnd < entryNodeStopMargin + 4.0) {
          const nextSeg = v.route[v.routeStep];
          const nextKey = nextSeg.edgeIdx * 2 + (nextSeg.dir === 1 ? 0 : 1);
          const nextBucket = _laneBuckets.get(nextKey);
          if (nextBucket && nextBucket.length > 0) {
            const tailAgent = agents[nextBucket[nextBucket.length - 1]];
            const entryClearNeeded = targetNode.maxCrossHalfWidth + tailAgent.length * 0.5 + v.length + 1.4;
            if (tailAgent.distOnEdge < entryClearNeeded && tailAgent.speed < 1.6) {
              mustHoldAtLine = true;
              holdReasonSoft = true;
            }
          }
        }
        // Only break genuine soft yield standoffs (never red lights, trains, or roundabout yields)
        const tieBreakSoft = holdReasonSoft && !holdReasonStrict && v.stuckTimer > 4.2 + (v.id % 5) * 0.55;
        if (mustHoldAtLine && !tieBreakSoft) {
          const stopGap = distToEnd - entryNodeStopMargin;
          if (stopGap < leadGap) {
            leadGap = Math.max(0.04, stopGap);
            leadSpeed = 0;
          }
        } else if (tieBreakSoft) {
          mustHoldAtLine = false;
        }
      }
      if (targetNode.edges.length === 1) {
        const destGap = distToEnd - 0.45;
        if (destGap < leadGap) { leadGap = Math.max(0.04, destGap); leadSpeed = 0; }
      }
      // 5. Active railway level crossings (strict stop, never bypassed)
      let railBlocking = false;
      for (let ac = 0; ac < activeCrossings.length; ac++) {
        const cross = activeCrossings[ac];
        const dVcX = cross.x - v.visX;
        const dVcZ = cross.z - v.visZ;
        const d2 = dVcX * dVcX + dVcZ * dVcZ;
        if (d2 < 529.0) {
          const fwdDist = dVcX * fx + dVcZ * fz;
          const latDist = Math.abs(dVcX * (-fz) + dVcZ * fx);
          if (fwdDist > 0.25 && latDist < cross.roadWidth * 0.72 + 1.2) {
            const stopGap = fwdDist - (v.length * 0.5 + cross.trackClear + 0.95);
            if (stopGap > -0.5 && stopGap < leadGap) {
              leadGap = Math.max(0.04, stopGap);
              leadSpeed = 0;
              railBlocking = true;
            }
          }
        }
      }
      // 6. Realistic driver green-light / queue start-up reaction wave
      const holdingNow = mustHoldAtLine || railBlocking || (sameLaneLeadGap < 2.6 && sameLaneLeadSpeed < 0.8);
      if (v.speed < 0.18 && holdingNow) {
        v.wasHolding = true;
      } else if (v.wasHolding && !holdingNow && leadGap > 1.8 && !v.isEmergency) {
        v.wasHolding = false;
        v.reactionTimer = 0.16 + ((v.id * 37) % 10) * 0.038;
      }
      if (v.reactionTimer > 0) {
        if (holdingNow || leadGap < 1.2) {
          v.reactionTimer = 0;
        } else {
          v.reactionTimer = Math.max(0, v.reactionTimer - dt);
        }
      }
      // 7. IDM longitudinal physics + hard anti-clipping safety clamp
      const vRatio = v.speed / Math.max(1.5, vDesired);
      const freeAccel = v.maxAccel * (1 - vRatio * vRatio * vRatio * vRatio);
      let interactionDecel = 0;
      if (leadGap < 28) {
        const safeGap = Math.max(0.10, leadGap);
        const minStandstill = 1.48;
        const timeHeadway = 1.05;
        const dv = v.speed - leadSpeed;
        const desiredSpacing = minStandstill + Math.max(0, v.speed * timeHeadway + (v.speed * dv) / (2 * Math.sqrt(v.maxAccel * v.comfortDecel)));
        interactionDecel = v.maxAccel * ((desiredSpacing / safeGap) * (desiredSpacing / safeGap));
      }
      const rawAccel = Math.max(-12.5, Math.min(v.maxAccel, freeAccel - interactionDecel));
      v.accel = rawAccel;
      if (v.reactionTimer > 0 && v.speed < 0.25) {
        v.speed = 0;
        v.accel = 0;
      } else {
        v.speed = Math.max(0, Math.min(vDesired + 0.8, v.speed + rawAccel * dt));
      }
      if (leadGap <= 0.22 && leadSpeed <= 0.25) { v.speed = 0; }
      if (physicalLeadGap <= 0.30 && physicalLeadSpeed <= v.speed) {
        v.speed = Math.min(v.speed, Math.max(0, physicalLeadSpeed * 0.8));
        if (physicalLeadGap <= 0.22 && physicalLeadSpeed < 0.25) v.speed = 0;
      }
      // Only accumulate stuckTimer for genuine non-legitimate standoffs (never red lights/trains/queues)
      const isLegitWaiting = holdReasonStrict || railBlocking || (sameLaneLeadGap < 3.2 && sameLaneLeadSpeed < 1.2);
      if (v.speed < 0.25 && !isLegitWaiting) {
        v.stuckTimer += dt;
      } else {
        v.stuckTimer = Math.max(0, v.stuckTimer - dt * 3.0);
      }
      // Cautious intersection-box standoff breaker (never runs red lights or trains, never clips same-lane lead)
      if (v.stuckTimer > 5.0 && !holdReasonStrict && !railBlocking && sameLaneLeadGap > 1.4 && v.speed < 1.8) {
        v.speed = Math.min(2.4, v.speed + 2.2 * dt);
      }
      v.isBraking = v.accel < -0.65 || (v.speed < 0.45 && (holdingNow || physicalLeadGap < 3.6));
      let stepDist = v.speed * dt;
      // Hard bumper-to-bumper cap: never clip into a physical vehicle ahead
      if (physicalLeadGap < 2.2 && physicalLeadSpeed < v.speed && !(v.stuckTimer > 5.0 && sameLaneLeadGap > 1.4)) {
        stepDist = Math.min(stepDist, Math.max(0, physicalLeadGap - 0.22));
      }
      // Hard stop-bar cap: never roll past stop bar when holding on red or active rail crossing
      if ((mustHoldAtLine && holdReasonStrict && beforeStopLine) || railBlocking) {
        const stopLimit = Math.max(0, leadGap - 0.04);
        if (stepDist > stopLimit) {
          stepDist = stopLimit;
          v.speed = Math.min(v.speed, stepDist / Math.max(1e-4, dt));
        }
      }
      if (v.cornerBlendDist < v.cornerTotalDist) {
        v.cornerBlendDist = Math.min(v.cornerTotalDist, v.cornerBlendDist + stepDist);
        const t = v.cornerBlendDist / Math.max(0.1, v.cornerTotalDist);
        const inv = 1 - t;
        v.visX = inv * inv * v.cornerFromX + 2 * inv * t * v.cornerCtrlX + t * t * v.cornerToX;
        v.visZ = inv * inv * v.cornerFromZ + 2 * inv * t * v.cornerCtrlZ + t * t * v.cornerToZ;
        v.distOnEdge = Math.min(edge.length - 0.1, Math.max(v.distOnEdge, v.cornerEnterDist * t));
        const endDistFromA = v.dir === 1 ? v.cornerEnterDist : edge.length - v.cornerEnterDist;
        sampleEdgeAtDist(edge, endDistFromA, v.dir, _sampleScratch);
        const endYaw = Math.atan2(_sampleScratch.tx, _sampleScratch.tz);
        const dYaw = normalizeAngle(endYaw - v.cornerFromYaw);
        const s = t * t * (3 - 2 * t);
        v.visYaw = normalizeAngle(v.cornerFromYaw + dYaw * s);
        if (v.cornerBlendDist >= v.cornerTotalDist) {
          v.distOnEdge = Math.min(edge.length - 0.1, v.cornerEnterDist);
        }
      } else {
        v.distOnEdge += stepDist;
        const updatedDistFromA = v.dir === 1 ? v.distOnEdge : edge.length - v.distOnEdge;
        sampleEdgeAtDist(edge, updatedDistFromA, v.dir, _sampleScratch);
        const rx = -_sampleScratch.tz;
        const rz = _sampleScratch.tx;
        const laneW = edge.laneOffset + v.curbPull + v.passOffset;
        const targetX = _sampleScratch.x + rx * laneW;
        const targetZ = _sampleScratch.z + rz * laneW;
        const targetYaw = Math.atan2(_sampleScratch.tx, _sampleScratch.tz);
        const trackAlpha = Math.min(1, dt * 14);
        let dmx = (targetX - v.visX) * trackAlpha;
        let dmz = (targetZ - v.visZ) * trackAlpha;
        const dmLen = Math.hypot(dmx, dmz);
        const maxVisStep = Math.max(0.18, (v.speed + 2.2) * dt);
        if (dmLen > maxVisStep) {
          const s = maxVisStep / dmLen;
          dmx *= s;
          dmz *= s;
        }
        v.visX += dmx;
        v.visZ += dmz;
        const dYaw = normalizeAngle(targetYaw - v.visYaw);
        v.visYaw = normalizeAngle(v.visYaw + dYaw * Math.min(1, dt * 14));
      }
      const junctionTriggerMargin = targetNode.isRoundabout
        ? Math.min(edge.length * 0.42, targetNode.roundaboutOuterR + 0.45)
        : targetNode.edges.length >= 3 ? Math.min(edge.length * 0.4, Math.max(1.4, targetNode.maxCrossHalfWidth * 0.85))
        : targetNode.edges.length === 1 ? Math.min(edge.length * 0.35, 2.35) : 1.35;
      const atDeadEndStop = targetNode.edges.length === 1 && v.speed < 0.35 && (edge.length - v.distOnEdge) <= 3.6;
      if (v.distOnEdge >= edge.length - junctionTriggerMargin || atDeadEndStop) {
        if (targetNode.edges.length === 1) {
          v.state = "dwelling";
          v.dwellTimer = 1.0 + rng() * 1.2;
          v.speed = 0;
          v.stuckTimer = 0;
        } else {
          if (targetNode.id === v.destNode || v.routeStep >= v.route.length) {
            v.destNode = pickWeightedDestination(graph, targetNode.id, v.prefRural, rng);
            v.route = planRoadRoute(graph, targetNode.id, v.destNode, v.edgeIdx, v.prefRural);
            v.routeStep = 0;
          }
          if (v.routeStep < v.route.length) {
            const nextSeg = v.route[v.routeStep++];
            const nextEdge = graph.edges[nextSeg.edgeIdx];
            if (targetNode.isRoundabout) {
              const enterDist = Math.min(nextEdge.length * 0.44, Math.max(1.8, targetNode.roundaboutOuterR + 0.6));
              const nDistFromA = nextSeg.dir === 1 ? enterDist : nextEdge.length - enterDist;
              sampleEdgeAtDist(nextEdge, nDistFromA, nextSeg.dir, _nextSampleScratch);
              const nrx = -_nextSampleScratch.tz;
              const nrz = _nextSampleScratch.tx;
              const nextTargetX = _nextSampleScratch.x + nrx * nextEdge.laneOffset;
              const nextTargetZ = _nextSampleScratch.z + nrz * nextEdge.laneOffset;
              const aEntry = Math.atan2(v.visZ - targetNode.z, v.visX - targetNode.x);
              const aExit = Math.atan2(nextTargetZ - targetNode.z, nextTargetX - targetNode.x);
              let sweep = aEntry - aExit;
              while (sweep <= 0) sweep += Math.PI * 2;
              while (sweep > Math.PI * 2) sweep -= Math.PI * 2;
              if (sweep < 0.22) sweep = 0.22;
              v.rbActive = true;
              v.rbNodeId = targetNode.id;
              v.rbAngle = aEntry;
              v.rbRemaining = sweep;
              v.rbTotalSweep = sweep;
              v.rbProgress = 0;
              v.rbEntryRadius = Math.max(targetNode.roundaboutInnerR + 0.6, Math.hypot(v.visX - targetNode.x, v.visZ - targetNode.z));
              v.rbRadius = targetNode.roundaboutInnerR + (targetNode.roundaboutOuterR - targetNode.roundaboutInnerR) * 0.54;
              v.rbNextEdgeIdx = nextSeg.edgeIdx;
              v.rbNextDir = nextSeg.dir;
              v.rbNextEnterDist = enterDist;
              v.passOffset = 0;
              v.stuckTimer = 0;
            } else {
              let enterDist = Math.min(nextEdge.length * 0.42, targetNode.edges.length >= 3 ? Math.max(1.2, targetNode.maxCrossHalfWidth * 0.85) : 1.0);
              const nextKey = nextSeg.edgeIdx * 2 + (nextSeg.dir === 1 ? 0 : 1);
              const nextBucket = _laneBuckets.get(nextKey);
              if (nextBucket && nextBucket.length > 0) {
                const tail = agents[nextBucket[nextBucket.length - 1]];
                const maxSafeEnter = tail.distOnEdge - 0.5 * (v.length + tail.length) - 0.55;
                if (maxSafeEnter < enterDist) enterDist = Math.max(0.2, maxSafeEnter);
              }
              const nDistFromA = nextSeg.dir === 1 ? enterDist : nextEdge.length - enterDist;
              sampleEdgeAtDist(nextEdge, nDistFromA, nextSeg.dir, _nextSampleScratch);
              const nrx = -_nextSampleScratch.tz;
              const nrz = _nextSampleScratch.tx;
              const nextTargetX = _nextSampleScratch.x + nrx * nextEdge.laneOffset;
              const nextTargetZ = _nextSampleScratch.z + nrz * nextEdge.laneOffset;
              const midX = (v.visX + nextTargetX) * 0.5;
              const midZ = (v.visZ + nextTargetZ) * 0.5;
              const isTightRightTurn = nextTurnCross > 0.25;
              const nodeWeight = isTightRightTurn ? 0.28 : 0.62;
              v.cornerFromX = v.visX;
              v.cornerFromZ = v.visZ;
              v.cornerCtrlX = midX * (1 - nodeWeight) + targetNode.x * nodeWeight;
              v.cornerCtrlZ = midZ * (1 - nodeWeight) + targetNode.z * nodeWeight;
              v.cornerToX = nextTargetX;
              v.cornerToZ = nextTargetZ;
              v.cornerEnterDist = enterDist;
              v.cornerFromYaw = v.visYaw;
              v.cornerBlendDist = 0;
              const chord = Math.hypot(nextTargetX - v.visX, nextTargetZ - v.visZ);
              const ctrlLen = Math.hypot(v.cornerCtrlX - v.visX, v.cornerCtrlZ - v.visZ) + Math.hypot(nextTargetX - v.cornerCtrlX, nextTargetZ - v.cornerCtrlZ);
              v.cornerTotalDist = Math.max(1.2, (chord + ctrlLen) * 0.5);
              v.edgeIdx = nextSeg.edgeIdx;
              v.dir = nextSeg.dir;
              v.distOnEdge = 0.05;
              v.passOffset = 0;
              v.stuckTimer = 0;
            }
          } else { v.state = "dwelling"; v.dwellTimer = 1.5; v.stuckTimer = 0; }
        }
      }
    }
    const sinY = Math.sin(v.visYaw);
    const cosY = Math.cos(v.visYaw);
    const rx = -cosY;
    const rz = sinY;
    const hw = v.wheelbase * 0.5;
    const ht = v.width * 0.45;
    const yFront = getRoadSurfaceHeight(v.visX + sinY * hw, v.visZ + cosY * hw);
    const yRear = getRoadSurfaceHeight(v.visX - sinY * hw, v.visZ - cosY * hw);
    const yRight = getRoadSurfaceHeight(v.visX + rx * ht, v.visZ + rz * ht);
    const yLeft = getRoadSurfaceHeight(v.visX - rx * ht, v.visZ - rz * ht);
    const targetPitch = -Math.atan2(yFront - yRear, Math.max(0.4, v.wheelbase));
    const targetRoll = Math.atan2(yRight - yLeft, Math.max(0.3, ht * 2));
    const yawRate = normalizeAngle(v.visYaw - v.prevYaw) / dt;
    v.prevYaw = v.visYaw;
    const targetSuspPitch = Math.max(-0.075, Math.min(0.075, -v.accel * 0.008));
    const targetSuspRoll = Math.max(-0.09, Math.min(0.09, yawRate * v.speed * 0.0045));
    const suspAlpha = Math.min(1, dt * 10);
    v.pitch += (targetPitch - v.pitch) * suspAlpha;
    v.roll += (targetRoll - v.roll) * suspAlpha;
    v.suspPitch += (targetSuspPitch - v.suspPitch) * suspAlpha;
    v.suspRoll += (targetSuspRoll - v.suspRoll) * suspAlpha;
  }
}
export function getObuasiChaseLoops(): Array<Array<[number, number]>> {
  const findRoad = (list: typeof PRIMARY_HIGHWAYS, id: string, fallbackIdx: number) =>
    (list.find((r) => r.id === id) ?? list[fallbackIdx] ?? list[0]).points;
  const trunkW = findRoad(PRIMARY_HIGHWAYS, "trunk_ns_west", 0);
  const trunkE = findRoad(PRIMARY_HIGHWAYS, "trunk_central_east", 1);
  const midNorth = findRoad(SECONDARY_ROADS, "feeder_mid_north_loop", 2);
  const swLoop = findRoad(SECONDARY_ROADS, "feeder_sw_town_loop", 3);
  const southW = findRoad(SECONDARY_ROADS, "feeder_south_central_west", 5);
  const southE = findRoad(SECONDARY_ROADS, "feeder_south_central_east", 7);
  const sanitize = (pts: Array<[number, number] | undefined>): Array<[number, number]> =>
    pts.filter((p): p is [number, number] => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  const loop0 = sanitize([
    trunkW[4], trunkW[5], trunkW[6],
    trunkE[1],
    ...midNorth.slice(0, Math.max(0, midNorth.length - 1)).reverse(),
  ]);
  const loop1 = sanitize([
    trunkE[5], trunkE[6], trunkE[7],
    ...southE.slice(1),
    southW[1], southW[0],
  ]);
  const loop2 = sanitize([
    trunkW[6], trunkW[7], trunkW[8], trunkW[9],
    ...swLoop.slice(1),
    trunkE[0],
  ]);
  return [loop0, loop1, loop2].filter((loop) => loop.length >= 3);
}
export function getObuasiCheckpointSpots(): Array<{ x: number; z: number; rot: number }> {
  const findRoad = (list: typeof PRIMARY_HIGHWAYS, id: string, fallbackIdx: number) =>
    (list.find((r) => r.id === id) ?? list[fallbackIdx] ?? list[0]).points;
  const trunkW = findRoad(PRIMARY_HIGHWAYS, "trunk_ns_west", 0);
  const trunkE = findRoad(PRIMARY_HIGHWAYS, "trunk_central_east", 1);
  const southW = findRoad(SECONDARY_ROADS, "feeder_south_central_west", 5);
  const midNorth = findRoad(SECONDARY_ROADS, "feeder_mid_north_loop", 2);
  const makeSpot = (pA: [number, number] | undefined, pB: [number, number] | undefined, t = 0.5) => {
    if (!pA || !pB) return null;
    const rot = Math.atan2(pB[0] - pA[0], pB[1] - pA[1]);
    if (!Number.isFinite(rot)) return null;
    const offsets = [0, 0.14, -0.14, 0.26, -0.26];
    for (const dt of offsets) {
      const tt = Math.max(0.18, Math.min(0.82, t + dt));
      const x = pA[0] + (pB[0] - pA[0]) * tt;
      const z = pA[1] + (pB[1] - pA[1]) * tt;
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      if (getStreamBridgeDist(x, z, true) < 6.0) continue;
      if (getStreamDist(x, z) < 3.5) continue;
      if (getRailDist(x, z) < 7.0) continue;
      return { x, z, rot };
    }
    const x = pA[0] + (pB[0] - pA[0]) * t;
    const z = pA[1] + (pB[1] - pA[1]) * t;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    return { x, z, rot };
  };
  return [
    makeSpot(trunkE[1], trunkE[2], 0.52), // Central-West Artery approach
    makeSpot(trunkE[4], trunkE[5], 0.55), // Central Market Highway approach
    makeSpot(trunkW[6], trunkW[7], 0.5),  // West Spine Hub checkpoint
    makeSpot(trunkE[6], trunkE[7], 0.48), // East Trunk Boulevard
    makeSpot(southW[0], southW[1], 0.52), // South-Central Collector
    makeSpot(midNorth[2], midNorth[3], 0.55), // Mid-North Ridge Loop (clear of railway)
  ].filter((s): s is { x: number; z: number; rot: number } => s !== null);
}
