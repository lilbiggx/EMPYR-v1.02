import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { VehicleKind } from "./ObuasiTrafficSystem";

const _tmpColor = new THREE.Color();

function ensureBoxUVs(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  const pos = g.getAttribute("position");
  const norm = g.getAttribute("normal");
  const existing = g.getAttribute("uv");
  if (existing && existing.count === pos.count) return g;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(norm.getX(i));
    const ay = Math.abs(norm.getY(i));
    const az = Math.abs(norm.getZ(i));
    if (ay >= ax && ay >= az) {
      uvs[i * 2] = x * 0.75;
      uvs[i * 2 + 1] = z * 0.75;
    } else if (ax >= az) {
      uvs[i * 2] = z * 0.75;
      uvs[i * 2 + 1] = y * 0.75;
    } else {
      uvs[i * 2] = x * 0.75;
      uvs[i * 2 + 1] = y * 0.75;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return g;
}

function paintGeo(raw: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  ensureBoxUVs(g);
  const count = g.getAttribute("position").count;
  const cols = new Float32Array(count * 3);
  _tmpColor.set(hex);
  for (let i = 0; i < count; i++) {
    cols[i * 3] = _tmpColor.r;
    cols[i * 3 + 1] = _tmpColor.g;
    cols[i * 3 + 2] = _tmpColor.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return g;
}

function stripToPosNormUV(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  ensureBoxUVs(g);
  if (g.getAttribute("color")) g.deleteAttribute("color");
  return g;
}

function safeMerge(parts: THREE.BufferGeometry[], keepColor: boolean): THREE.BufferGeometry {
  const clean = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    ensureBoxUVs(g);
    if (!keepColor && g.getAttribute("color")) g.deleteAttribute("color");
    return g;
  });
  const merged = mergeGeometries(clean, false);
  parts.forEach((p) => p.dispose());
  clean.forEach((c) => {if (!parts.includes(c)) c.dispose();});
  if (!merged) return new THREE.BoxGeometry(0.1, 0.1, 0.1);
  merged.computeVertexNormals();
  return merged;
}

function addBox(
  list: THREE.BufferGeometry[],
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  hex?: string,
  rx = 0,
  ry = 0,
  rz = 0
) {
  const b = new THREE.BoxGeometry(w, h, d);
  if (rx) b.rotateX(rx);
  if (ry) b.rotateY(ry);
  if (rz) b.rotateZ(rz);
  b.translate(x, y, z);
  const out = hex ? paintGeo(b, hex) : stripToPosNormUV(b);
  b.dispose();
  list.push(out);
}

function addCyl(
  list: THREE.BufferGeometry[],
  rt: number,
  rb: number,
  len: number,
  segs: number,
  x: number,
  y: number,
  z: number,
  hex?: string,
  rx = 0,
  ry = 0,
  rz = 0
) {
  const c = new THREE.CylinderGeometry(rt, rb, len, segs);
  if (rx) c.rotateX(rx);
  if (ry) c.rotateY(ry);
  if (rz) c.rotateZ(rz);
  c.translate(x, y, z);
  const out = hex ? paintGeo(c, hex) : stripToPosNormUV(c);
  c.dispose();
  list.push(out);
}

function addSideProfile(
  list: THREE.BufferGeometry[],
  ptsZY: Array<[number, number]>,
  width: number,
  hex?: string,
  bevelScale = 1.0
) {
  const shape = new THREE.Shape();
  shape.moveTo(ptsZY[0][0], ptsZY[0][1]);
  for (let i = 1; i < ptsZY.length; i++) {shape.lineTo(ptsZY[i][0], ptsZY[i][1]);}
  shape.closePath();
  const bevel = Math.min(0.022, width * 0.085) * bevelScale;
  const coreDepth = Math.max(0.02, width - bevel * 2);
  const ext = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth,
    bevelEnabled: bevel > 0.002,
    bevelThickness: bevel,
    bevelSize: bevel * 0.88,
    bevelSegments: 2,
    curveSegments: 3,
  });
  ext.rotateY(-Math.PI / 2);
  ext.translate(coreDepth * 0.5, 0, 0);
  if (ext.getAttribute("uv")) ext.deleteAttribute("uv");
  const out = hex ? paintGeo(ext, hex) : stripToPosNormUV(ext);
  ext.dispose();
  list.push(out);
}

function addWheelPair(
  detailList: THREE.BufferGeometry[],
  halfTrack: number,
  zPos: number,
  radius: number,
  tireWidth: number,
  dualRear = false
) {
  for (const side of [-1, 1]) {
    const wx = side * halfTrack;
    // Recessed wheel-well shadow liner behind tire
    addCyl(detailList, radius * 1.16, radius * 1.16, tireWidth * 0.82, 12, wx - side * 0.015, radius + 0.012, zPos, "#090d14", 0, 0, Math.PI / 2);
    // Main tire rubber + slightly crowned tread
    addCyl(detailList, radius, radius, tireWidth, 14, wx, radius, zPos, "#161a20", 0, 0, Math.PI / 2);
    // Inner dual tire for heavy trucks
    if (dualRear) {
      addCyl(detailList, radius, radius, tireWidth * 0.85, 12, wx - side * (tireWidth * 0.92), radius, zPos, "#14181e", 0, 0, Math.PI / 2);
    }
    // Alloy rim barrel + metallic dish + center lug hub
    addCyl(detailList, radius * 0.62, radius * 0.62, tireWidth + 0.014, 12, wx, radius, zPos, "#d1d5db", 0, 0, Math.PI / 2);
    addCyl(detailList, radius * 0.44, radius * 0.44, tireWidth + 0.020, 8, wx, radius, zPos, "#64748b", 0, 0, Math.PI / 2);
    addCyl(detailList, radius * 0.22, radius * 0.22, tireWidth + 0.026, 8, wx, radius, zPos, "#e2e8f0", 0, 0, Math.PI / 2);
    // Crossed alloy wheel spokes on outer face
    const outerX = wx + side * (tireWidth * 0.5 + 0.010);
    addBox(detailList, 0.008, radius * 1.05, radius * 0.16, outerX, radius, zPos, "#e2e8f0");
    addBox(detailList, 0.008, radius * 0.16, radius * 1.05, outerX, radius, zPos, "#e2e8f0");
  }
  addCyl(detailList, radius * 0.15, radius * 0.15, halfTrack * 1.86, 8, 0, radius, zPos, "#0f172a", 0, 0, Math.PI / 2);
}

export interface VehicleArchetypeGeo {
  body: THREE.BufferGeometry;
  detail: THREE.BufferGeometry;
  headlights: THREE.BufferGeometry;
  taillights: THREE.BufferGeometry;
  roofY: number;
  roofZ: number;
  halfLen: number;
  width: number;
}

let _vehicleArchetypeCache: Record<VehicleKind, VehicleArchetypeGeo> | null = null;

function buildSedanOrTaxiOrPolice(mode: "sedan" | "taxi" | "police"): VehicleArchetypeGeo {
  const body: THREE.BufferGeometry[] = [];
  const detail: THREE.BufferGeometry[] = [];
  const hl: THREE.BufferGeometry[] = [];
  const tl: THREE.BufferGeometry[] = [];
  const W = mode === "police" ? 0.61 : 0.58;
  const L = mode === "police" ? 1.46 : 1.38;
  const hL = L * 0.5;
  const r = mode === "police" ? 0.112 : 0.106;
  const track = W * 0.46;

  // Multi-spoke alloy wheels + undercarriage
  addWheelPair(detail, track, hL * 0.58, r, 0.095);
  addWheelPair(detail, track, -hL * 0.58, r, 0.095);
  addBox(detail, W * 0.86, 0.052, L * 0.90, 0, r + 0.004, 0, "#0f141c");
  // Rocker sill skirts & stainless exhaust pipe
  addBox(detail, W * 1.01, 0.036, L * 0.56, 0, r + 0.024, 0, "#1e242d");
  addCyl(detail, 0.018, 0.018, 0.09, 8, -W * 0.28, r + 0.025, -hL - 0.015, "#94a3b8", Math.PI / 2, 0, 0);

  // Real-world sculpted Toyota Corolla / Camry sedan lower body (curved nose, sloped hood, trunk lip)
  const lowerPts: Array<[number, number]> = [
    [-hL + 0.04, r + 0.018],
    [hL - 0.04, r + 0.018],
    [hL + 0.006, r + 0.068],
    [hL - 0.012, r + 0.145],
    [hL - 0.085, r + 0.184],
    [hL * 0.40, r + 0.204],
    [-hL * 0.64, r + 0.206],
    [-hL + 0.035, r + 0.192],
    [-hL - 0.005, r + 0.155],
    [-hL - 0.008, r + 0.065],
  ];
  addSideProfile(body, lowerPts, W);

  // Sculpted wheel-arch fender flares
  for (const wz of [hL * 0.58, -hL * 0.58]) {
    addBox(body, W + 0.022, 0.032, r * 2.15, 0, r + 0.115, wz);
  }

  // Smooth aerodynamic greenhouse cabin (sloped A-pillar, gently arched roof, raked C-pillar)
  const cabPts: Array<[number, number]> = [
    [-hL * 0.66, r + 0.195],
    [hL * 0.42, r + 0.195],
    [hL * 0.16, r + 0.352],
    [0.02, r + 0.362],
    [-hL * 0.36, r + 0.356],
    [-hL * 0.50, r + 0.320],
  ];
  if (mode === "police") {
    addSideProfile(detail, cabPts, W * 0.85, "#f8fafc");
    // White police doors + Ghana Police patrol stripes
    addBox(detail, W + 0.014, 0.156, L * 0.43, 0, r + 0.112, -0.02, "#f8fafc");
    addBox(detail, W + 0.018, 0.028, L * 0.43, 0, r + 0.118, -0.02, "#1d4ed8");
    // Heavy-duty tubular police push-bumper (bullbar)
    addBox(detail, W * 0.66, 0.028, 0.04, 0, r + 0.145, hL + 0.042, "#1e293b");
    addBox(detail, W * 0.66, 0.028, 0.04, 0, r + 0.075, hL + 0.042, "#1e293b");
    addBox(detail, 0.038, 0.145, 0.062, -W * 0.22, r + 0.112, hL + 0.034, "#0f172a");
    addBox(detail, 0.038, 0.145, 0.062, W * 0.22, r + 0.112, hL + 0.034, "#0f172a");
    // Roof lightbar mounting bridge & twin radio whip antennas
    addBox(detail, W * 0.64, 0.028, 0.11, 0, r + 0.372, -0.03, "#1e293b");
    addCyl(detail, 0.006, 0.008, 0.24, 6, -W * 0.24, r + 0.30, -hL * 0.80, "#334155");
    addCyl(detail, 0.006, 0.008, 0.20, 6, W * 0.24, r + 0.28, -hL * 0.80, "#334155");
  } else {
    addSideProfile(body, cabPts, W * 0.85);
  }

  // Dark tinted wrap-around glass + crisp A/B/C pillars
  const glassPts: Array<[number, number]> = [
    [-hL * 0.61, r + 0.212],
    [hL * 0.38, r + 0.212],
    [hL * 0.165, r + 0.336],
    [-hL * 0.36, r + 0.338],
  ];
  addSideProfile(detail, glassPts, W * 0.885, "#0d1b2e", 0.55);
  // B-pillar and subtle C-pillar window dividers + chrome door handles
  const pillarCol = mode === "police" ? "#f8fafc" : "#18202c";
  addBox(detail, W * 0.895, 0.128, 0.044, 0, r + 0.274, -0.05, pillarCol);
  addBox(detail, W * 0.90, 0.016, 0.07, 0, r + 0.172, 0.09, "#cbd5e1");
  addBox(detail, W * 0.90, 0.016, 0.07, 0, r + 0.172, -0.22, "#cbd5e1");

  // Contoured front & rear bumpers, lower air dam, chrome horizontal grille, license plates
  addBox(detail, W * 1.03, 0.068, 0.065, 0, r + 0.050, hL + 0.012, "#1c232e");
  addBox(detail, W * 1.03, 0.068, 0.065, 0, r + 0.050, -hL - 0.012, "#1c232e");
  addBox(detail, W * 0.46, 0.066, 0.032, 0, r + 0.122, hL + 0.008, "#0f172a");
  addBox(detail, W * 0.44, 0.012, 0.038, 0, r + 0.136, hL + 0.012, "#cbd5e1");
  addBox(detail, W * 0.44, 0.012, 0.038, 0, r + 0.110, hL + 0.012, "#cbd5e1");
  // Ghana license plates (yellow commercial for taxi, white private)
  const plateCol = mode === "taxi" ? "#facc15" : "#f8fafc";
  addBox(detail, 0.15, 0.036, 0.018, 0, r + 0.058, hL + 0.044, plateCol);
  addBox(detail, 0.15, 0.036, 0.018, 0, r + 0.095, -hL - 0.018, plateCol);

  // Wing side mirrors on slim stalks
  for (const side of [-1, 1]) {
    addBox(detail, 0.062, 0.044, 0.052, side * (W * 0.505), r + 0.225, hL * 0.25, "#1e293b");
    addBox(detail, 0.024, 0.022, 0.028, side * (W * 0.46), r + 0.214, hL * 0.25, "#0f172a");
  }

  // Ghana Taxi iconic yellow nose + yellow rear fenders + roof TAXI lightbox
  if (mode === "taxi") {
    addBox(detail, W + 0.024, 0.152, 0.35, 0, r + 0.104, hL * 0.62, "#facc15");
    addBox(detail, W + 0.024, 0.152, 0.34, 0, r + 0.104, -hL * 0.62, "#facc15");
    addBox(detail, W + 0.016, 0.024, L * 0.54, 0, r + 0.115, 0, "#facc15");
    addBox(detail, 0.24, 0.068, 0.105, 0, r + 0.398, -0.02, "#fef08a");
    addBox(detail, 0.265, 0.022, 0.118, 0, r + 0.362, -0.02, "#18181b");
  }

  // Wrap-around headlights + foglamps + tail-lamp clusters
  addBox(hl, 0.135, 0.052, 0.034, -W * 0.33, r + 0.128, hL + 0.012);
  addBox(hl, 0.135, 0.052, 0.034, W * 0.33, r + 0.128, hL + 0.012);
  addBox(hl, 0.065, 0.026, 0.025, -W * 0.34, r + 0.056, hL + 0.038);
  addBox(hl, 0.065, 0.026, 0.025, W * 0.34, r + 0.056, hL + 0.038);
  addBox(tl, 0.145, 0.052, 0.034, -W * 0.33, r + 0.142, -hL - 0.012);
  addBox(tl, 0.145, 0.052, 0.034, W * 0.33, r + 0.142, -hL - 0.012);

  return {
    body: safeMerge(body, false),
    detail: safeMerge(detail, true),
    headlights: safeMerge(hl, false),
    taillights: safeMerge(tl, false),
    roofY: r + 0.40,
    roofZ: -0.03,
    halfLen: hL,
    width: W,
  };
}

function buildTrotroBus(): VehicleArchetypeGeo {
  const body: THREE.BufferGeometry[] = [];
  const detail: THREE.BufferGeometry[] = [];
  const hl: THREE.BufferGeometry[] = [];
  const tl: THREE.BufferGeometry[] = [];
  const W = 0.68;
  const L = 1.70;
  const hL = L * 0.5;
  const r = 0.125;
  const track = W * 0.46;

  addWheelPair(detail, track, hL * 0.62, r, 0.11);
  addWheelPair(detail, track, -hL * 0.58, r, 0.11);
  addBox(detail, W * 0.88, 0.062, L * 0.92, 0, r + 0.014, 0, "#0f141c");
  // Mudflaps behind rear tires & side sliding-door step
  addBox(detail, 0.12, 0.08, 0.02, -track, r * 0.65, -hL * 0.58 - r - 0.02, "#111827");
  addBox(detail, 0.12, 0.08, 0.02, track, r * 0.65, -hL * 0.58 - r - 0.02, "#111827");
  addBox(detail, 0.05, 0.028, 0.48, W * 0.51, r + 0.032, 0.10, "#334155");

  // Realistic Mercedes Sprinter / Urvan Ghanaian Trotro minibus silhouette
  const vanPts: Array<[number, number]> = [
    [-hL + 0.028, r + 0.028],
    [hL - 0.03, r + 0.028],
    [hL + 0.008, r + 0.12],
    [hL - 0.012, r + 0.24],
    [hL - 0.07, r + 0.32],
    [hL - 0.25, r + 0.555],
    [-hL + 0.06, r + 0.558],
    [-hL - 0.005, r + 0.495],
    [-hL - 0.005, r + 0.075],
  ];
  addSideProfile(body, vanPts, W);

  // High-roof crown + Ghana flag beltline livery (Red / Gold / Green)
  addBox(detail, W * 0.92, 0.056, L * 0.80, 0, r + 0.576, -0.07, "#fffaf0");
  addBox(detail, W + 0.018, 0.026, L * 0.94, 0, r + 0.278, 0, "#ce1126");
  addBox(detail, W + 0.018, 0.026, L * 0.94, 0, r + 0.251, 0, "#fcd116");
  addBox(detail, W + 0.018, 0.026, L * 0.94, 0, r + 0.224, 0, "#006b3f");

  // Tubular roof rack carrying authentic Ghanaian market cargo (burlap sack, yellow jerrycan, suitcase)
  addBox(detail, W * 0.78, 0.024, L * 0.60, 0, r + 0.614, -0.10, "#1e293b");
  addBox(detail, 0.025, 0.048, L * 0.60, -W * 0.38, r + 0.635, -0.10, "#334155");
  addBox(detail, 0.025, 0.048, L * 0.60, W * 0.38, r + 0.635, -0.10, "#334155");
  addBox(detail, W * 0.46, 0.088, 0.34, -0.06, r + 0.665, -0.24, "#b45309"); // burlap sack
  addBox(detail, 0.16, 0.105, 0.14, 0.16, r + 0.672, -0.02, "#eab308"); // yellow Kufuor gallon
  addBox(detail, 0.26, 0.068, 0.22, -0.08, r + 0.655, 0.08, "#1d4ed8"); // travel bag

  // Raked panoramic windshield + wiper bar + individual passenger side windows + rear barn-door windows
  const frontGlass: Array<[number, number]> = [
    [hL - 0.26, r + 0.315],
    [hL - 0.05, r + 0.315],
    [hL - 0.21, r + 0.515],
    [hL - 0.30, r + 0.515],
  ];
  addSideProfile(detail, frontGlass, W * 0.90, "#0d1b2e", 0.5);
  for (let wz = -0.62; wz <= 0.40; wz += 0.32) {
    addBox(detail, W + 0.014, 0.185, 0.25, 0, r + 0.412, wz, "#0d1b2e");
  }
  addBox(detail, W * 0.35, 0.175, 0.03, -W * 0.20, r + 0.412, -hL - 0.006, "#0d1b2e");
  addBox(detail, W * 0.35, 0.175, 0.03, W * 0.20, r + 0.412, -hL - 0.006, "#0d1b2e");

  // Bumpers, slatted Mercedes-style grille, yellow commercial license plate, wing mirrors
  addBox(detail, W * 1.04, 0.084, 0.074, 0, r + 0.062, hL + 0.012, "#1c232e");
  addBox(detail, W * 1.04, 0.084, 0.074, 0, r + 0.062, -hL - 0.012, "#1c232e");
  addBox(detail, W * 0.52, 0.105, 0.032, 0, r + 0.172, hL + 0.008, "#0f172a");
  addBox(detail, W * 0.48, 0.014, 0.038, 0, r + 0.192, hL + 0.012, "#cbd5e1");
  addBox(detail, W * 0.48, 0.014, 0.038, 0, r + 0.158, hL + 0.012, "#cbd5e1");
  addBox(detail, 0.16, 0.04, 0.02, 0, r + 0.068, hL + 0.048, "#facc15");
  addBox(detail, 0.16, 0.04, 0.02, 0, r + 0.095, -hL - 0.048, "#facc15");
  for (const side of [-1, 1]) {
    addBox(detail, 0.068, 0.088, 0.048, side * (W * 0.53), r + 0.345, hL * 0.64, "#1e293b");
  }

  addBox(hl, 0.14, 0.068, 0.032, -W * 0.35, r + 0.17, hL + 0.012);
  addBox(hl, 0.14, 0.068, 0.032, W * 0.35, r + 0.17, hL + 0.012);
  addBox(tl, 0.11, 0.145, 0.032, -W * 0.37, r + 0.21, -hL - 0.012);
  addBox(tl, 0.11, 0.145, 0.032, W * 0.37, r + 0.21, -hL - 0.012);

  return {
    body: safeMerge(body, false),
    detail: safeMerge(detail, true),
    headlights: safeMerge(hl, false),
    taillights: safeMerge(tl, false),
    roofY: r + 0.65,
    roofZ: 0,
    halfLen: hL,
    width: W,
  };
}

function buildCargoTruck(): VehicleArchetypeGeo {
  const body: THREE.BufferGeometry[] = [];
  const detail: THREE.BufferGeometry[] = [];
  const hl: THREE.BufferGeometry[] = [];
  const tl: THREE.BufferGeometry[] = [];
  const W = 0.78;
  const L = 2.24;
  const hL = L * 0.5;
  const r = 0.142;
  const track = W * 0.46;

  // Front steer axle + dual-tire tandem rear axles
  addWheelPair(detail, track, hL * 0.64, r, 0.125, false);
  addWheelPair(detail, track, -hL * 0.34, r, 0.125, true);
  addWheelPair(detail, track, -hL * 0.72, r, 0.125, true);
  // Steel ladder chassis + cylindrical aluminum fuel tanks + mudguards
  addBox(detail, W * 0.80, 0.095, L * 0.94, 0, r + 0.045, 0, "#1c2430");
  addCyl(detail, 0.065, 0.065, 0.38, 10, -W * 0.42, r + 0.03, 0.12, "#94a3b8", Math.PI / 2, 0, 0);
  addCyl(detail, 0.065, 0.065, 0.38, 10, W * 0.42, r + 0.03, 0.12, "#64748b", Math.PI / 2, 0, 0);
  // Vertical chrome exhaust stack behind cab
  addCyl(detail, 0.022, 0.025, 0.58, 8, -W * 0.44, r + 0.42, 0.31, "#cbd5e1");

  // Cab-over-engine modern freighter cab (MAN / Sinotruk / DAF profile)
  const cabPts: Array<[number, number]> = [
    [0.34, r + 0.095],
    [hL - 0.02, r + 0.095],
    [hL + 0.01, r + 0.24],
    [hL, r + 0.37],
    [hL - 0.12, r + 0.655],
    [0.34, r + 0.655],
  ];
  addSideProfile(body, cabPts, W * 0.94);

  // Cab panoramic windshield, side windows, roof wind deflector, sun visor & twin air horns
  addBox(detail, W * 0.84, 0.195, 0.05, 0, r + 0.48, hL - 0.055, "#0d1b2e", -0.22, 0, 0);
  addBox(detail, W * 0.96, 0.195, 0.38, 0, r + 0.48, 0.67, "#0d1b2e");
  addBox(detail, W * 0.96, 0.042, 0.11, 0, r + 0.638, hL - 0.10, "#1e293b");
  addBox(detail, W * 0.84, 0.10, 0.26, 0, r + 0.70, 0.56, "#f8fafc", 0.28, 0, 0);
  addCyl(detail, 0.016, 0.012, 0.14, 8, -0.18, r + 0.68, hL - 0.22, "#e2e8f0", Math.PI / 2, 0, 0);
  addCyl(detail, 0.016, 0.012, 0.14, 8, 0.18, r + 0.68, hL - 0.22, "#e2e8f0", Math.PI / 2, 0, 0);
  // Tall heavy truck mirrors on steel brackets
  for (const side of [-1, 1]) {
    addBox(detail, 0.065, 0.15, 0.048, side * (W * 0.545), r + 0.45, hL - 0.18, "#1e293b");
    addBox(detail, 0.075, 0.018, 0.018, side * (W * 0.49), r + 0.51, hL - 0.18, "#475569");
  }

  // Corrugated steel cargo container with top/bottom rails, corner castings & rear door locking rods
  const boxL = 1.40;
  const boxZ = -0.39;
  addBox(detail, W * 1.02, 0.76, boxL, 0, r + 0.47, boxZ, "#e2e8f0");
  addBox(detail, W * 1.05, 0.048, boxL + 0.03, 0, r + 0.86, boxZ, "#cbd5e1");
  addBox(detail, W * 1.05, 0.048, boxL + 0.03, 0, r + 0.10, boxZ, "#94a3b8");
  for (let rz = -0.98; rz <= 0.18; rz += 0.23) {
    addBox(detail, W * 1.055, 0.68, 0.045, 0, r + 0.47, rz, "#cbd5e1");
  }
  addBox(detail, 0.03, 0.68, 0.035, -0.15, r + 0.47, -hL + 0.015, "#475569");
  addBox(detail, 0.03, 0.68, 0.035, 0.15, r + 0.47, -hL + 0.015, "#475569");
  // Red/white rear underrun safety bar
  addBox(detail, W * 0.96, 0.055, 0.055, 0, r + 0.03, -hL + 0.02, "#dc2626");
  addBox(detail, W * 0.46, 0.058, 0.058, 0, r + 0.03, -hL + 0.02, "#f8fafc");

  // Front heavy steel bumper, slatted radiator grille & plate
  addBox(detail, W * 1.04, 0.115, 0.085, 0, r + 0.095, hL + 0.018, "#1c232e");
  addBox(detail, W * 0.60, 0.16, 0.035, 0, r + 0.245, hL + 0.008, "#0f172a");
  for (let gy = 0; gy < 3; gy++) {
    addBox(detail, W * 0.56, 0.016, 0.042, 0, r + 0.195 + gy * 0.045, hL + 0.012, "#94a3b8");
  }
  addBox(detail, 0.18, 0.042, 0.02, 0, r + 0.095, hL + 0.062, "#facc15");

  addBox(hl, 0.14, 0.075, 0.035, -W * 0.35, r + 0.20, hL + 0.018);
  addBox(hl, 0.14, 0.075, 0.035, W * 0.35, r + 0.20, hL + 0.018);
  addBox(tl, 0.145, 0.07, 0.035, -W * 0.36, r + 0.11, -hL - 0.01);
  addBox(tl, 0.145, 0.07, 0.035, W * 0.36, r + 0.11, -hL - 0.01);

  return {
    body: safeMerge(body, false),
    detail: safeMerge(detail, true),
    headlights: safeMerge(hl, false),
    taillights: safeMerge(tl, false),
    roofY: r + 0.72,
    roofZ: 0.63,
    halfLen: hL,
    width: W,
  };
}

function buildPickupTruck(): VehicleArchetypeGeo {
  const body: THREE.BufferGeometry[] = [];
  const detail: THREE.BufferGeometry[] = [];
  const hl: THREE.BufferGeometry[] = [];
  const tl: THREE.BufferGeometry[] = [];
  const W = 0.64;
  const L = 1.58;
  const hL = L * 0.5;
  const r = 0.122;
  const track = W * 0.47;

  addWheelPair(detail, track, hL * 0.58, r, 0.115);
  addWheelPair(detail, track, -hL * 0.56, r, 0.115);
  addBox(detail, W * 0.86, 0.065, L * 0.90, 0, r + 0.014, 0, "#0f141c");
  // Side running boards & flared overfenders
  addBox(detail, W * 1.08, 0.024, 0.58, 0, r + 0.032, 0.14, "#1e293b");
  for (const wz of [hL * 0.58, -hL * 0.56]) {
    addBox(detail, W + 0.044, 0.038, r * 2.2, 0, r + 0.125, wz, "#1e293b");
  }

  // Sculpted Toyota Hilux / Nissan Navara front hood + fenders
  const frontPts: Array<[number, number]> = [
    [-0.08, r + 0.04],
    [hL - 0.025, r + 0.04],
    [hL + 0.008, r + 0.13],
    [hL - 0.025, r + 0.225],
    [0.44, r + 0.245],
    [-0.08, r + 0.245],
  ];
  addSideProfile(body, frontPts, W);

  // Open cargo bed walls & tailgate
  const bedL = L * 0.47;
  const bedZ = -hL * 0.52;
  addBox(body, 0.082, 0.205, bedL, -W * 0.445, r + 0.142, bedZ);
  addBox(body, 0.082, 0.205, bedL, W * 0.445, r + 0.142, bedZ);
  addBox(body, W, 0.205, 0.075, 0, r + 0.142, -hL + 0.04);
  // Dark bed liner + realistic Ghana utility cargo (crates + blue water barrel)
  addBox(detail, W * 0.82, 0.05, bedL * 0.92, 0, r + 0.07, bedZ, "#1e293b");
  addBox(detail, 0.22, 0.135, 0.24, -0.11, r + 0.158, bedZ - 0.05, "#b45309");
  addCyl(detail, 0.085, 0.085, 0.18, 10, 0.13, r + 0.18, bedZ + 0.08, "#0284c7");

  // Double-cab greenhouse + tinted glass + B-pillar + wing mirrors
  const cabPts: Array<[number, number]> = [
    [-0.10, r + 0.235],
    [0.46, r + 0.235],
    [0.30, r + 0.435],
    [-0.07, r + 0.435],
  ];
  addSideProfile(body, cabPts, W * 0.90);
  const glassPts: Array<[number, number]> = [
    [-0.07, r + 0.258],
    [0.43, r + 0.258],
    [0.29, r + 0.405],
    [-0.05, r + 0.405],
  ];
  addSideProfile(detail, glassPts, W * 0.93, "#0d1b2e", 0.55);
  addBox(detail, W * 0.94, 0.14, 0.042, 0, r + 0.33, 0.14, "#1e293b");
  for (const side of [-1, 1]) {
    addBox(detail, 0.065, 0.055, 0.05, side * (W * 0.51), r + 0.28, 0.35, "#1e293b");
  }

  // Tubular 4x4 roll-bar with twin auxiliary roof lamps
  addBox(detail, 0.042, 0.22, 0.042, -W * 0.38, r + 0.335, -0.15, "#334155");
  addBox(detail, 0.042, 0.22, 0.042, W * 0.38, r + 0.335, -0.15, "#334155");
  addBox(detail, W * 0.80, 0.042, 0.042, 0, r + 0.432, -0.15, "#334155");
  addCyl(detail, 0.032, 0.032, 0.03, 8, -0.11, r + 0.47, -0.15, "#e2e8f0", Math.PI / 2, 0, 0);
  addCyl(detail, 0.032, 0.032, 0.03, 8, 0.11, r + 0.47, -0.15, "#e2e8f0", Math.PI / 2, 0, 0);

  // Heavy bumpers, silver front skid plate, chrome grille, license plates
  addBox(detail, W * 1.04, 0.078, 0.068, 0, r + 0.062, hL + 0.012, "#1c232e");
  addBox(detail, W * 0.56, 0.032, 0.07, 0, r + 0.025, hL + 0.005, "#94a3b8");
  addBox(detail, W * 1.04, 0.078, 0.068, 0, r + 0.062, -hL - 0.012, "#1c232e");
  addBox(detail, W * 0.50, 0.10, 0.032, 0, r + 0.16, hL + 0.008, "#0f172a");
  addBox(detail, W * 0.46, 0.018, 0.038, 0, r + 0.18, hL + 0.012, "#cbd5e1");
  addBox(detail, 0.15, 0.038, 0.02, 0, r + 0.068, hL + 0.048, "#f8fafc");

  addBox(hl, 0.13, 0.068, 0.032, -W * 0.34, r + 0.165, hL + 0.012);
  addBox(hl, 0.13, 0.068, 0.032, W * 0.34, r + 0.165, hL + 0.012);
  addBox(tl, 0.10, 0.115, 0.032, -W * 0.39, r + 0.165, -hL - 0.012);
  addBox(tl, 0.10, 0.115, 0.032, W * 0.39, r + 0.165, -hL - 0.012);

  return {
    body: safeMerge(body, false),
    detail: safeMerge(detail, true),
    headlights: safeMerge(hl, false),
    taillights: safeMerge(tl, false),
    roofY: r + 0.46,
    roofZ: 0.12,
    halfLen: hL,
    width: W,
  };
}

function buildPragyaTricycle(): VehicleArchetypeGeo {
  const body: THREE.BufferGeometry[] = [];
  const detail: THREE.BufferGeometry[] = [];
  const hl: THREE.BufferGeometry[] = [];
  const tl: THREE.BufferGeometry[] = [];
  const W = 0.45;
  const L = 0.84;
  const hL = L * 0.5;
  const r = 0.092;

  // Front single steering wheel + telescopic fork + mudguard
  addCyl(detail, r, r, 0.075, 14, 0, r, hL * 0.72, "#161a20", 0, 0, Math.PI / 2);
  addCyl(detail, r * 0.56, r * 0.56, 0.084, 10, 0, r, hL * 0.72, "#d1d5db", 0, 0, Math.PI / 2);
  addCyl(detail, 0.014, 0.016, 0.22, 6, 0, r * 1.9, hL * 0.62, "#94a3b8", -0.22, 0, 0);
  addBox(detail, 0.11, 0.038, 0.18, 0, r * 2 + 0.02, hL * 0.72, "#1e293b");
  addWheelPair(detail, W * 0.44, -hL * 0.58, r, 0.08);

  // Curved Bajaj RE / TVS King Pragya body tub + front leg-shield cowl
  const cowlPts: Array<[number, number]> = [
    [-hL + 0.04, r + 0.04],
    [hL * 0.60, r + 0.04],
    [hL * 0.64, r + 0.22],
    [hL * 0.44, r + 0.27],
    [hL * 0.14, r + 0.14],
    [-hL + 0.04, r + 0.17],
  ];
  addSideProfile(body, cowlPts, W * 0.90, undefined, 0.75);

  // Handlebars, driver seat & rear passenger vinyl bench
  addBox(detail, 0.24, 0.02, 0.025, 0, r + 0.27, hL * 0.26, "#18181b");
  addBox(detail, W * 0.78, 0.085, 0.20, 0, r + 0.185, -0.20, "#1e293b");
  addBox(detail, W * 0.76, 0.16, 0.04, 0, r + 0.26, -0.31, "#1e293b");
  // Framed windshield + steel canopy poles + arched vinyl roof
  addBox(detail, W * 0.78, 0.175, 0.028, 0, r + 0.34, hL * 0.37, "#0d1b2e", -0.20, 0, 0);
  addBox(detail, 0.026, 0.27, 0.026, -W * 0.42, r + 0.31, -0.32, "#334155");
  addBox(detail, 0.026, 0.27, 0.026, W * 0.42, r + 0.31, -0.32, "#334155");
  addBox(detail, 0.026, 0.27, 0.026, -W * 0.40, r + 0.31, 0.14, "#334155");
  addBox(detail, 0.026, 0.27, 0.026, W * 0.40, r + 0.31, 0.14, "#334155");
  // Arched Pragya canvas roof + rear spare wheel mounted on back
  const roofPts: Array<[number, number]> = [
    [-0.36, r + 0.43],
    [0.19, r + 0.43],
    [0.15, r + 0.485],
    [-0.08, r + 0.50],
    [-0.33, r + 0.48],
  ];
  addSideProfile(detail, roofPts, W * 0.94, "#0284c7", 0.6);
  addCyl(detail, r * 0.85, r * 0.85, 0.065, 10, 0, r + 0.14, -hL + 0.01, "#161a20", Math.PI / 2, 0, 0);
  addCyl(detail, r * 0.42, r * 0.42, 0.072, 8, 0, r + 0.14, -hL + 0.01, "#cbd5e1", Math.PI / 2, 0, 0);

  // Iconic single round Pragya headlamp + twin tail lamps
  addCyl(hl, 0.055, 0.055, 0.032, 10, 0, r + 0.19, hL * 0.64, undefined, Math.PI / 2, 0, 0);
  addBox(tl, 0.075, 0.055, 0.028, -W * 0.34, r + 0.145, -hL + 0.04);
  addBox(tl, 0.075, 0.055, 0.028, W * 0.34, r + 0.145, -hL + 0.04);

  return {
    body: safeMerge(body, false),
    detail: safeMerge(detail, true),
    headlights: safeMerge(hl, false),
    taillights: safeMerge(tl, false),
    roofY: r + 0.51,
    roofZ: -0.09,
    halfLen: hL,
    width: W,
  };
}

export function getVehicleArchetypeGeos(): Record<VehicleKind, VehicleArchetypeGeo> {
  if (_vehicleArchetypeCache) return _vehicleArchetypeCache;
  _vehicleArchetypeCache = {
    sedan: buildSedanOrTaxiOrPolice("sedan"),
    taxi: buildSedanOrTaxiOrPolice("taxi"),
    police: buildSedanOrTaxiOrPolice("police"),
    bus: buildTrotroBus(),
    truck: buildCargoTruck(),
    pickup: buildPickupTruck(),
    tricycle: buildPragyaTricycle(),
  };
  return _vehicleArchetypeCache;
}

export interface TrainCarGeoSet {
  locoFreight: THREE.BufferGeometry;
  locoCommuter: THREE.BufferGeometry;
  coach: THREE.BufferGeometry;
  containerRed: THREE.BufferGeometry;
  containerBlue: THREE.BufferGeometry;
  containerGreen: THREE.BufferGeometry;
  timber: THREE.BufferGeometry;
  hopper: THREE.BufferGeometry;
  tanker: THREE.BufferGeometry;
}

let _trainGeoCache: TrainCarGeoSet | null = null;

function addRailBogiesAndFrame(parts: THREE.BufferGeometry[], len = 3.95) {
  const hL = len * 0.5;
  addBox(parts, 1.50, 0.18, len, 0, 0.34, 0, "#1e293b");
  // Couplers & buffer beams
  addBox(parts, 0.36, 0.14, 0.28, 0, 0.32, hL + 0.12, "#0f172a");
  addBox(parts, 0.36, 0.14, 0.28, 0, 0.32, -hL - 0.12, "#0f172a");
  for (const bz of [-1.22, 1.22]) {
    addBox(parts, 1.48, 0.19, 1.02, 0, 0.24, bz, "#334155");
    // Coil suspension spring housings on bogie sides
    addCyl(parts, 0.08, 0.08, 0.16, 8, -0.74, 0.24, bz, "#64748b");
    addCyl(parts, 0.08, 0.08, 0.16, 8, 0.74, 0.24, bz, "#64748b");
    for (const wz of [-0.34, 0.34]) {
      for (const side of [-1, 1]) {
        addCyl(parts, 0.205, 0.205, 0.10, 14, side * 0.66, 0.205, bz + wz, "#111827", 0, 0, Math.PI / 2);
        addCyl(parts, 0.115, 0.115, 0.12, 10, side * 0.66, 0.205, bz + wz, "#94a3b8", 0, 0, Math.PI / 2);
      }
      addCyl(parts, 0.052, 0.052, 1.32, 8, 0, 0.205, bz + wz, "#475569", 0, 0, Math.PI / 2);
    }
  }
}

function buildTrainLocomotive(primaryHex: string, stripeHex: string, isCommuter: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  addRailBogiesAndFrame(parts, 4.08);
  const bodyPts: Array<[number, number]> = isCommuter
    ? [[-1.98, 0.42], [1.98, 0.42], [2.04, 0.72], [1.72, 1.56], [-1.95, 1.56]]
    : [[-1.98, 0.42], [1.98, 0.42], [2.02, 0.88], [1.68, 1.08], [1.22, 1.08], [1.06, 1.62], [-1.88, 1.62], [-1.98, 1.46]];
  addSideProfile(parts, bodyPts, 1.56, primaryHex);
  addBox(parts, 1.60, 0.16, 3.84, 0, 0.72, -0.02, stripeHex);
  // Angled pilot / cowcatcher
  addBox(parts, 1.46, 0.24, 0.24, 0, 0.22, 2.05, "#334155", 0.28, 0, 0);
  // Safety yellow handrails along diesel walkway
  for (const side of [-1, 1]) {
    addBox(parts, 0.03, 0.03, 3.4, side * 0.80, 0.86, 0.0, "#facc15");
  }
  if (isCommuter) {
    addBox(parts, 1.34, 0.42, 0.12, 0, 1.24, 1.78, "#0d1b2e", -0.36, 0, 0);
    for (let wz = -1.35; wz <= 1.05; wz += 0.62) {addBox(parts, 1.60, 0.36, 0.46, 0, 1.18, wz, "#16263a");}
    addBox(parts, 1.12, 0.16, 2.6, 0, 1.64, -0.25, "#475569");
    addBox(parts, 0.72, 0.06, 0.12, 0, 1.94, 0.35, "#cbd5e1");
    addBox(parts, 0.06, 0.34, 0.06, -0.22, 1.78, 0.35, "#94a3b8", 0.35, 0, 0);
    addBox(parts, 0.06, 0.34, 0.06, 0.22, 1.78, 0.35, "#94a3b8", 0.35, 0, 0);
  } else {
    addBox(parts, 1.36, 0.34, 0.08, 0, 1.36, 1.14, "#0d1b2e", -0.18, 0, 0);
    addBox(parts, 1.60, 0.32, 0.78, 0, 1.36, 0.58, "#0d1b2e");
    // Louvered radiator intake grilles & rooftop cooling fans
    addBox(parts, 1.60, 0.42, 1.65, 0, 1.16, -0.88, "#1e293b");
    addCyl(parts, 0.34, 0.34, 0.09, 12, 0, 1.69, -1.18, "#475569");
    addCyl(parts, 0.34, 0.34, 0.09, 12, 0, 1.69, -0.36, "#475569");
    addCyl(parts, 0.11, 0.13, 0.34, 12, 0, 1.78, 0.15, "#0f172a");
    addBox(parts, 1.24, 0.10, 2.85, 0, 1.64, -0.35, "#334155");
  }
  addCyl(parts, 0.12, 0.12, 0.08, 12, -0.44, 0.76, 2.02, "#fef08a", Math.PI / 2, 0, 0);
  addCyl(parts, 0.12, 0.12, 0.08, 12, 0.44, 0.76, 2.02, "#fef08a", Math.PI / 2, 0, 0);
  addCyl(parts, 0.09, 0.09, 0.08, 10, 0, 1.48, isCommuter ? 1.72 : 1.14, "#fef9c3", Math.PI / 2, 0, 0);
  return safeMerge(parts, true);
}

function buildTrainCoach(primaryHex: string, stripeHex: string): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  addRailBogiesAndFrame(parts, 3.92);
  addBox(parts, 1.54, 1.06, 3.84, 0, 0.96, 0, primaryHex);
  addBox(parts, 1.58, 0.15, 3.86, 0, 0.68, 0, stripeHex);
  addBox(parts, 1.44, 0.16, 3.78, 0, 1.56, 0, "#334155");
  addBox(parts, 0.92, 0.14, 0.72, 0, 1.70, -0.85, "#94a3b8");
  addBox(parts, 0.92, 0.14, 0.72, 0, 1.70, 0.85, "#94a3b8");
  for (let wz = -1.35; wz <= 1.35; wz += 0.54) {addBox(parts, 1.58, 0.36, 0.38, 0, 1.14, wz, "#16263a");}
  return safeMerge(parts, true);
}

function buildTrainContainer(containerHex: string, ribHex: string): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  addRailBogiesAndFrame(parts, 3.92);
  addBox(parts, 1.52, 1.12, 3.55, 0, 1.00, 0, containerHex);
  for (let rz = -1.55; rz <= 1.55; rz += 0.31) {addBox(parts, 1.57, 1.06, 0.065, 0, 1.00, rz, ribHex);}
  addBox(parts, 1.54, 0.06, 3.58, 0, 1.58, 0, ribHex);
  return safeMerge(parts, true);
}

function buildTrainTimberWagon(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  addRailBogiesAndFrame(parts, 3.92);
  addBox(parts, 1.52, 0.08, 3.74, 0, 0.46, 0, "#78350f");
  for (const sz of [-1.45, -0.48, 0.48, 1.45]) {
    addBox(parts, 0.07, 0.86, 0.07, -0.72, 0.88, sz, "#475569");
    addBox(parts, 0.07, 0.86, 0.07, 0.72, 0.88, sz, "#475569");
  }
  const logCoords: Array<[number, number, string]> = [[-0.42, 0.66, "#92400e"], [0.0, 0.66, "#78350f"], [0.42, 0.66, "#92400e"], [-0.22, 0.98, "#a16207"], [0.22, 0.98, "#854d0e"], [0.0, 1.26, "#92400e"]];
  for (const [lx, ly, col] of logCoords) {addCyl(parts, 0.19, 0.19, 3.45, 12, lx, ly, 0, col, Math.PI / 2, 0, 0);}
  return safeMerge(parts, true);
}

function buildTrainOreHopper(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  addRailBogiesAndFrame(parts, 3.92);
  addBox(parts, 1.54, 0.72, 3.48, 0, 0.80, 0, "#475569");
  addBox(parts, 1.60, 0.10, 3.56, 0, 1.18, 0, "#64748b");
  addBox(parts, 1.28, 0.28, 2.95, 0, 1.24, 0, "#b45309");
  addBox(parts, 0.92, 0.22, 2.25, 0, 1.40, 0, "#d97706");
  return safeMerge(parts, true);
}

function buildTrainTanker(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  addRailBogiesAndFrame(parts, 3.92);
  addCyl(parts, 0.62, 0.62, 3.25, 18, 0, 1.04, 0, "#eab308", Math.PI / 2, 0, 0);
  addCyl(parts, 0.64, 0.64, 0.14, 18, 0, 1.04, -0.95, "#1e293b", Math.PI / 2, 0, 0);
  addCyl(parts, 0.64, 0.64, 0.14, 18, 0, 1.04, 0.95, "#1e293b", Math.PI / 2, 0, 0);
  addCyl(parts, 0.22, 0.22, 0.22, 12, 0, 1.70, 0, "#334155");
  addBox(parts, 0.62, 0.06, 2.4, 0, 1.66, 0, "#475569");
  return safeMerge(parts, true);
}

export function getTrainCarGeos(): TrainCarGeoSet {
  if (_trainGeoCache) return _trainGeoCache;
  _trainGeoCache = {
    locoFreight: buildTrainLocomotive("#d97706", "#1e293b", false),
    locoCommuter: buildTrainLocomotive("#0284c7", "#facc15", true),
    coach: buildTrainCoach("#f8fafc", "#0284c7"),
    containerRed: buildTrainContainer("#b91c1c", "#991b1b"),
    containerBlue: buildTrainContainer("#1d4ed8", "#1e40af"),
    containerGreen: buildTrainContainer("#15803d", "#166534"),
    timber: buildTrainTimberWagon(),
    hopper: buildTrainOreHopper(),
    tanker: buildTrainTanker(),
  };
  return _trainGeoCache;
}

export interface MaritimeGeoSet {
  canoeHull: THREE.BufferGeometry;
  canoeTrim: THREE.BufferGeometry;
  boatHull: THREE.BufferGeometry;
  boatDeck: THREE.BufferGeometry;
  freighterHull: THREE.BufferGeometry;
  freighterDeck: THREE.BufferGeometry;
  vWake: THREE.BufferGeometry;
  buoy: THREE.BufferGeometry;
}

let _maritimeCache: MaritimeGeoSet | null = null;

function buildTaperedHull(
  len: number,
  beam: number,
  height: number,
  pointedStern: boolean,
  bowSheer: number
): THREE.BufferGeometry {
  const stations = pointedStern
    ? [
        { z: -len * 0.52, w: 0.02, yb: height * 0.44, yt: height * 1.24 },
        { z: -len * 0.36, w: beam * 0.34, yb: 0.02, yt: height * 0.98 },
        { z: -len * 0.14, w: beam * 0.48, yb: -height * 0.10, yt: height * 0.90 },
        { z: len * 0.14, w: beam * 0.48, yb: -height * 0.10, yt: height * 0.91 },
        { z: len * 0.36, w: beam * 0.36, yb: 0.02, yt: height * 1.00 },
        { z: len * 0.52, w: 0.02, yb: height * 0.48, yt: height * (1.0 + bowSheer) },
      ]
    : [
        { z: -len * 0.50, w: beam * 0.42, yb: 0.0, yt: height * 0.88 },
        { z: -len * 0.22, w: beam * 0.50, yb: -height * 0.10, yt: height * 0.90 },
        { z: len * 0.18, w: beam * 0.48, yb: -height * 0.08, yt: height * 0.95 },
        { z: len * 0.36, w: beam * 0.32, yb: 0.04, yt: height * 1.04 },
        { z: len * 0.48, w: beam * 0.14, yb: height * 0.22, yt: height * 1.12 },
        { z: len * 0.55, w: 0.01, yb: height * 0.46, yt: height * (1.0 + bowSheer) },
      ];
  const pos: number[] = [];
  const pushTri = (a: number[], b: number[], c: number[]) => {pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);};
  const pushQuad = (a: number[], b: number[], c: number[], d: number[]) => {pushTri(a, b, c); pushTri(a, c, d);};
  for (let i = 0; i < stations.length - 1; i++) {
    const s0 = stations[i];
    const s1 = stations[i + 1];
    const k0 = [0, s0.yb, s0.z];
    const k1 = [0, s1.yb, s1.z];
    const l0 = [-s0.w, s0.yt, s0.z];
    const l1 = [-s1.w, s1.yt, s1.z];
    const r0 = [s0.w, s0.yt, s0.z];
    const r1 = [s1.w, s1.yt, s1.z];
    pushQuad(k0, k1, l1, l0);
    pushQuad(k0, r0, r1, k1);
    pushQuad(l0, l1, r1, r0);
  }
  if (!pointedStern) {const s = stations[0]; pushTri([0, s.yb, s.z], [-s.w, s.yt, s.z], [s.w, s.yt, s.z]);}
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return ensureBoxUVs(geo);
}

function buildVWakeGeo(): THREE.BufferGeometry {
  const pos = new Float32Array([
    0.0, 0, 0.35,   -0.22, 0, 0.05,  -0.72, 0, -1.0,
    0.0, 0, 0.35,   -0.72, 0, -1.0,  -0.36, 0, -1.0,
    0.0, 0, 0.35,    0.36, 0, -1.0,   0.72, 0, -1.0,
    0.0, 0, 0.35,    0.72, 0, -1.0,   0.22, 0, 0.05,
    0.0, 0, 0.20,   -0.22, 0, -0.92,  0.22, 0, -0.92,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return ensureBoxUVs(geo);
}

export function getMaritimeGeos(): MaritimeGeoSet {
  if (_maritimeCache) return _maritimeCache;
  // Authentic Ghanaian Fante/Ga painted fishing canoe
  const canoeHull = buildTaperedHull(3.65, 1.06, 0.56, true, 0.38);
  const canoeTrimParts: THREE.BufferGeometry[] = [];
  addBox(canoeTrimParts, 0.78, 0.08, 0.22, 0, 0.48, -0.68, "#92400e");
  addBox(canoeTrimParts, 0.92, 0.08, 0.22, 0, 0.48, 0.0, "#92400e");
  addBox(canoeTrimParts, 0.74, 0.08, 0.22, 0, 0.48, 0.68, "#92400e");
  // Coiled fishing net bundle & stern outboard motor
  addCyl(canoeTrimParts, 0.22, 0.26, 0.22, 10, 0, 0.58, -0.34, "#475569");
  addBox(canoeTrimParts, 0.16, 0.26, 0.16, 0, 0.54, -1.45, "#1e293b");
  addCyl(canoeTrimParts, 0.035, 0.045, 1.42, 10, 0, 1.05, 0.80, "#78350f");
  addBox(canoeTrimParts, 0.03, 0.14, 0.48, 0, 1.60, 0.56, "#ce1126");
  addBox(canoeTrimParts, 0.03, 0.14, 0.48, 0, 1.46, 0.56, "#fcd116");
  addBox(canoeTrimParts, 0.03, 0.14, 0.48, 0, 1.32, 0.56, "#006b3f");
  const canoeTrim = safeMerge(canoeTrimParts, true);

  // Coastal patrol / harbour launch boat
  const boatHull = buildTaperedHull(3.55, 1.26, 0.55, false, 0.28);
  const boatDeckParts: THREE.BufferGeometry[] = [];
  addBox(boatDeckParts, 1.06, 0.08, 2.58, 0, 0.48, -0.18, "#e2e8f0");
  addBox(boatDeckParts, 0.90, 0.40, 1.24, 0, 0.70, -0.16, "#f8fafc");
  addBox(boatDeckParts, 0.93, 0.24, 0.80, 0, 0.72, 0.16, "#0d1b2e");
  addBox(boatDeckParts, 0.98, 0.08, 1.34, 0, 0.92, -0.20, "#cbd5e1");
  addBox(boatDeckParts, 0.08, 0.44, 0.08, -0.39, 1.06, -0.58, "#94a3b8");
  addBox(boatDeckParts, 0.08, 0.44, 0.08, 0.39, 1.06, -0.58, "#94a3b8");
  addBox(boatDeckParts, 0.86, 0.07, 0.12, 0, 1.26, -0.58, "#e2e8f0");
  addCyl(boatDeckParts, 0.03, 0.04, 0.56, 8, 0, 1.48, -0.58, "#cbd5e1");
  addBox(boatDeckParts, 0.28, 0.06, 0.08, 0, 1.34, -0.58, "#f8fafc"); // radar scanner
  addBox(boatDeckParts, 0.10, 0.10, 0.12, -0.53, 0.76, 0.18, "#dc2626");
  addBox(boatDeckParts, 0.10, 0.10, 0.12, 0.53, 0.76, 0.18, "#16a34a");
  addBox(boatDeckParts, 0.26, 0.38, 0.24, 0, 0.48, -1.78, "#1e293b");
  const boatDeck = safeMerge(boatDeckParts, true);

  // Tema Deepwater container freighter ship
  const freighterHull = buildTaperedHull(12.4, 4.7, 1.96, false, 0.30);
  const fDeckParts: THREE.BufferGeometry[] = [];
  addBox(fDeckParts, 4.28, 0.20, 10.2, 0, 1.80, -0.35, "#475569");
  // Tiered bridge accommodation block + side bridge wings + orange lifeboats
  addBox(fDeckParts, 3.35, 1.72, 2.35, 0, 2.66, -3.75, "#f8fafc");
  addBox(fDeckParts, 4.25, 0.68, 1.24, 0, 3.74, -3.65, "#f1f5f9");
  addBox(fDeckParts, 4.30, 0.28, 0.94, 0, 3.76, -3.45, "#0d1b2e");
  addBox(fDeckParts, 0.32, 0.32, 0.95, -1.86, 2.48, -3.70, "#ea580c"); // port lifeboat
  addBox(fDeckParts, 0.32, 0.32, 0.95, 1.86, 2.48, -3.70, "#ea580c"); // stbd lifeboat
  addCyl(fDeckParts, 0.42, 0.52, 1.52, 14, 0, 4.14, -4.45, "#dc2626");
  addCyl(fDeckParts, 0.44, 0.44, 0.30, 14, 0, 4.80, -4.45, "#0f172a");
  addCyl(fDeckParts, 0.09, 0.12, 1.85, 10, 0, 4.86, -3.45, "#cbd5e1");
  addBox(fDeckParts, 1.5, 0.08, 0.10, 0, 5.38, -3.45, "#94a3b8");
  addBox(fDeckParts, 0.24, 0.22, 0.24, -2.08, 3.78, -3.45, "#ef4444");
  addBox(fDeckParts, 0.24, 0.22, 0.24, 2.08, 3.78, -3.45, "#22c55e");
  // Deck cargo crane pillar + boom
  addCyl(fDeckParts, 0.24, 0.28, 1.55, 8, 0, 2.62, 1.92, "#eab308");
  addBox(fDeckParts, 0.18, 0.20, 2.35, 0, 3.45, 2.85, "#facc15", -0.32, 0, 0);
  const cCols = ["#dc2626", "#2563eb", "#16a34a", "#eab308", "#0284c7", "#ea580c"];
  let ci = 0;
  for (const cz of [-1.25, 0.85, 2.95]) {
    for (const cx of [-1.08, 0, 1.08]) {
      const col1 = cCols[ci++ % cCols.length];
      const col2 = cCols[(ci + 2) % cCols.length];
      addBox(fDeckParts, 0.94, 0.88, 1.82, cx, 2.32, cz, col1);
      if ((ci + Math.round(cz)) % 2 === 0) {addBox(fDeckParts, 0.94, 0.88, 1.82, cx, 3.22, cz, col2);}
    }
  }
  const freighterDeck = safeMerge(fDeckParts, true);
  const vWake = buildVWakeGeo();
  const buoyParts: THREE.BufferGeometry[] = [];
  addCyl(buoyParts, 0.42, 0.52, 0.46, 10, 0, 0.18, 0);
  addCyl(buoyParts, 0.16, 0.24, 0.85, 8, 0, 0.82, 0);
  addBox(buoyParts, 0.48, 0.08, 0.48, 0, 0.44, 0);
  const buoy = safeMerge(buoyParts, false);
  _maritimeCache = { canoeHull, canoeTrim, boatHull, boatDeck, freighterHull, freighterDeck, vWake, buoy };
  return _maritimeCache;
}

export interface OrganicAndPropGeos {
  palmCrown: THREE.BufferGeometry;
  bananaClump: THREE.BufferGeometry;
  tropicalCanopy: THREE.BufferGeometry;
  buttressTrunk: THREE.BufferGeometry;
  ringedPalmTrunk: THREE.BufferGeometry;
  pedTorso: THREE.BufferGeometry;
  pedHead: THREE.BufferGeometry;
  pedHair: THREE.BufferGeometry;
  pedLimb: THREE.BufferGeometry;
  pedHeadPan: THREE.BufferGeometry;
  hikerPack: THREE.BufferGeometry;
}

let _organicCache: OrganicAndPropGeos | null = null;

/**
 * Builds a single gracefully arched, V-creased pinnate coconut/oil palm frond
 * with tapered leaflets instead of blocky rectangles.
 */
function buildSinglePalmFrond(
  length: number,
  maxHalfWidth: number,
  archHeight: number,
  droopEnd: number,
  yaw: number,
  liftBias: number
): THREE.BufferGeometry {
  const segs = 6;
  const pos: number[] = [];
  const pushTri = (a: number[], b: number[], c: number[]) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const evalSpine = (t: number) => {
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.78) * archHeight - t * t * droopEnd + liftBias * t;
    // Natural pinnate width profile: narrow petiole -> broad mid-frond -> slender pointed tip
    const w = t < 0.14 ? maxHalfWidth * (0.22 + (t / 0.14) * 0.78) : maxHalfWidth * Math.pow(Math.max(0, 1 - (t - 0.14) / 0.86), 0.78);
    // V-fold droop of left & right leaflets
    const vDrop = w * 0.46 + t * 0.12;
    return { z, y, w, vDrop };
  };
  const pts = Array.from({ length: segs + 1 }, (_, i) => evalSpine(i / segs));
  for (let i = 0; i < segs; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const c0 = [0, p0.y + 0.025, p0.z];
    const c1 = [0, p1.y + 0.025, p1.z];
    const l0 = [-p0.w, p0.y - p0.vDrop, p0.z];
    const l1 = [-p1.w, p1.y - p1.vDrop, p1.z];
    const r0 = [p0.w, p0.y - p0.vDrop, p0.z];
    const r1 = [p1.w, p1.y - p1.vDrop, p1.z];
    // Top surfaces (left & right leaflet blades)
    pushTri(c0, l0, l1);
    pushTri(c0, l1, c1);
    pushTri(c0, r1, r0);
    pushTri(c0, c1, r1);
    // Underside surfaces so fronds read lush from low angles too
    pushTri(c0, l1, l0);
    pushTri(c0, c1, l1);
    pushTri(c0, r0, r1);
    pushTri(c0, r1, c1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.rotateY(yaw);
  geo.computeVertexNormals();
  return ensureBoxUVs(geo);
}

export function buildArchedPalmCrownGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Lower drooping mature whorl (6 long fronds)
  for (let i = 0; i < 6; i++) {
    const yaw = (i / 6) * Math.PI * 2;
    parts.push(buildSinglePalmFrond(1.92, 0.34, 0.44, 0.88, yaw, -0.05));
  }
  // Upper ascending sun-catching whorl (5 fuller fronds)
  for (let i = 0; i < 5; i++) {
    const yaw = ((i + 0.5) / 5) * Math.PI * 2 + 0.22;
    parts.push(buildSinglePalmFrond(1.58, 0.30, 0.62, 0.48, yaw, 0.24));
  }
  // Crownshaft heart + hanging cluster of 4 coconuts
  const crownBase = new THREE.CylinderGeometry(0.16, 0.22, 0.34, 8);
  crownBase.translate(0, -0.14, 0);
  parts.push(stripToPosNormUV(crownBase));
  crownBase.dispose();
  for (let c = 0; c < 4; c++) {
    const ang = (c / 4) * Math.PI * 2 + 0.4;
    const nut = new THREE.DodecahedronGeometry(0.11, 0);
    nut.translate(Math.cos(ang) * 0.16, -0.18, Math.sin(ang) * 0.16);
    parts.push(stripToPosNormUV(nut));
    nut.dispose();
  }
  return safeMerge(parts, false);
}

export function buildArchedBananaClumpGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Broad curved Ghanaian plantain/banana blades in two tiers
  for (let i = 0; i < 7; i++) {
    const yaw = (i / 7) * Math.PI * 2 + 0.18;
    const isOuter = i % 2 === 0;
    const frond = buildSinglePalmFrond(
      isOuter ? 1.18 : 0.92,
      isOuter ? 0.26 : 0.22,
      isOuter ? 0.62 : 0.78,
      isOuter ? 0.44 : 0.22,
      yaw,
      isOuter ? 0.22 : 0.46
    );
    frond.translate(0, 0.52, 0);
    parts.push(frond);
  }
  // Tapered layered pseudostem + side sucker shoot
  const stem = new THREE.CylinderGeometry(0.085, 0.155, 0.78, 8);
  stem.translate(0, 0.39, 0);
  parts.push(stripToPosNormUV(stem));
  stem.dispose();
  const shoot = new THREE.CylinderGeometry(0.055, 0.095, 0.46, 7);
  shoot.rotateZ(0.18);
  shoot.translate(0.12, 0.23, 0.06);
  parts.push(stripToPosNormUV(shoot));
  shoot.dispose();
  return safeMerge(parts, false);
}

/**
 * Multi-lobed organic West African mahogany / rainforest canopy cluster.
 * Replaces plain single dodecahedron blobs with lush irregular foliage tiers.
 */
function buildTropicalCanopyGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const lobes: Array<[number, number, number, number, number, number]> = [
    [0.0, 0.10, 0.0, 1.02, 0.76, 1.02],
    [0.52, -0.08, 0.34, 0.68, 0.56, 0.68],
    [-0.50, -0.06, 0.28, 0.66, 0.54, 0.66],
    [0.18, -0.10, -0.54, 0.70, 0.56, 0.68],
    [-0.24, 0.34, -0.16, 0.64, 0.50, 0.64],
  ];
  for (const [x, y, z, sx, sy, sz] of lobes) {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      // Organic foliage clump surface ripple
      const n = 1.0 + 0.11 * Math.sin(vx * 5.2 + vy * 3.8) * Math.cos(vz * 4.7);
      pos.setXYZ(i, vx * sx * n + x, vy * sy * n + y, vz * sz * n + z);
    }
    g.computeVertexNormals();
    parts.push(stripToPosNormUV(g));
    g.dispose();
  }
  return safeMerge(parts, false);
}

/**
 * Flared buttress-root tropical tree trunk with upper primary branch forks.
 */
function buildButtressTrunkGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const main = new THREE.CylinderGeometry(0.30, 0.64, 1.0, 9, 4);
  const pos = main.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    // Flared buttress roots near base (y near -0.5)
    const rootT = Math.max(0, (-y - 0.1) / 0.4);
    const flare = 1.0 + rootT * rootT * (0.28 + 0.22 * Math.sin(ang * 4.0));
    pos.setXYZ(i, x * flare, y, z * flare);
  }
  main.computeVertexNormals();
  parts.push(stripToPosNormUV(main));
  main.dispose();
  // Two primary forked upper limbs supporting the canopy
  const b1 = new THREE.CylinderGeometry(0.14, 0.24, 0.46, 6);
  b1.rotateZ(0.42);
  b1.translate(-0.24, 0.56, 0.08);
  parts.push(stripToPosNormUV(b1));
  b1.dispose();
  const b2 = new THREE.CylinderGeometry(0.13, 0.22, 0.44, 6);
  b2.rotateZ(-0.38);
  b2.rotateY(1.1);
  b2.translate(0.22, 0.54, -0.10);
  parts.push(stripToPosNormUV(b2));
  b2.dispose();
  return safeMerge(parts, false);
}

/**
 * Gently ringed, tapered coconut palm trunk.
 */
function buildRingedPalmTrunkGeo(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.30, 0.58, 1.0, 9, 8);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Subtle leaf-scar ring bands + gentle organic curve
    const t = y + 0.5; // 0 at base, 1 at crown
    const ring = 1.0 + 0.065 * Math.sin(t * Math.PI * 16);
    const curveX = Math.sin(t * Math.PI * 0.85) * 0.16;
    pos.setXYZ(i, x * ring + curveX, y, z * ring);
  }
  g.computeVertexNormals();
  const out = stripToPosNormUV(g);
  g.dispose();
  return out;
}

export function getOrganicAndPropGeos(): OrganicAndPropGeos {
  if (_organicCache) return _organicCache;
  const palmCrown = buildArchedPalmCrownGeo();
  const bananaClump = buildArchedBananaClumpGeo();
  const tropicalCanopy = buildTropicalCanopyGeo();
  const buttressTrunk = buildButtressTrunkGeo();
  const ringedPalmTrunk = buildRingedPalmTrunkGeo();
  const pedTorso = new THREE.CapsuleGeometry(0.46, 0.34, 6, 12);
  const pedHead = new THREE.SphereGeometry(0.52, 14, 12);
  const pedHair = new THREE.SphereGeometry(0.56, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.64);
  const pedLimb = new THREE.CapsuleGeometry(0.36, 0.44, 5, 10);
  const pedHeadPan = new THREE.CylinderGeometry(0.56, 0.36, 1.0, 14);
  const hikerPack = new THREE.CapsuleGeometry(0.42, 0.36, 5, 10);
  _organicCache = {
    palmCrown,
    bananaClump,
    tropicalCanopy,
    buttressTrunk,
    ringedPalmTrunk,
    pedTorso,
    pedHead,
    pedHair,
    pedLimb,
    pedHeadPan,
    hikerPack,
  };
  return _organicCache;
}
