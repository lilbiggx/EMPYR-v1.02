import React, { memo, useEffect, useMemo } from "react";
import * as THREE from "three";
import { windowFacadeMat } from "./pixel";
import { getSurfaceTextureSet, type ProceduralSurfaceKind } from "./proceduralTextures";

export const POLYFORK_MODELS = {
  taxi: "yellow-cab-8df4a0",
  taxiAlt: "city-taxi-eefa91",
  police: "police-cruiser-a2d25e",
  policeAlt: "patrol-cruiser-bed309",
  ambulance: "ambulance-van-29919a",
  fireTruck: "fire-engine-7d476b",
  bus: "city-bus-49fd97",
  minibus: "team-minibus-f14295",
  trotro: "kei-van-211ed5",
  limo: "stretch-limousine-284b73",
  supercar: "wedge-coupe-80s-9f8b5e",
  convertible: "convertible-60s-b76f89",
  muscle: "muscle-car-60s-524d46",
  sedan: "boxy-sedan-70s-7d55f7",
  suv: "station-wagon-70s-11d67b",
  pickup: "pickup-truck-70s-8c0080",
  pickupAlt: "pickup-truck-a34bf2",
  jeep: "scout-jeep-c02efe",
  rangerPickup: "ranger-pickup-truck-97057d",
  deliveryVan: "delivery-truck-a9537e",
  garbageTruck: "garbage-truck-a7ffbf",
  semiTruck: "semi-tractor-e9455c",
  moped: "delivery-moped-1aa2ce",
  motorbike: "touring-motorcycle-3b1ad3",
  tukTuk: "three-wheeled-delivery-mini-744094",
  bicycle: "city-bicycle-5b67d1",
  fishingBoat: "small-fishing-boat-4ac0e3",
  caiqueBoat: "caique-fishing-boat-262c24",
  rowboat: "wooden-rowboat-916981",
  dinghy: "rowing-dinghy-022673",
  airliner: "narrow-body-airliner-619183",
  businessJet: "business-jet-684611",
  helicopter: "helicopter-9d1986",
  airAmbulance: "air-ambulance-helicopter-ed9acc",
  locomotive: "mainline-diesel-locomotive-33ef97",
  railCarriage: "passenger-carriage-de9d58",
  excavator: "tracked-excavator-8ebd3c",
  dumpTruck: "articulated-dump-truck-ee50f3",
  siteDumper: "rigid-site-dumper-224eb0",
  bulldozer: "crawler-bulldozer-b851fb",
  mobileCrane: "mobile-crane-671d3f",
  dockCrane: "dock-cargo-crane-ccd97f",
  container: "cargo-container-fd73bc",
  dockWarehouse: "dock-warehouse-bf0967",
  brickWarehouse: "brick-depot-warehouse-3dd642",
  bank: "classical-bank-04954e",
  artDecoTower: "art-deco-setback-tower-b3a788",
  officeTower: "office-tower-1538cc",
  apartmentPrewar: "prewar-apartment-house-1081a6",
  apartmentSlab: "postwar-apartment-slab-cee5f9",
  tenement: "brick-tenement-7d2014",
  rowHouse: "brownstone-row-house-1b84fd",
  cornerShop: "corner-shop-5aec8c",
  shopRow: "one-storey-shop-row-83c958",
  departmentStore: "department-store-ffbd58",
  movieTheater: "movie-theater-40eeef",
  diner: "street-diner-40fc87",
  fireStation: "fire-station-e2b756",
  school: "public-school-19ade5",
  church: "brick-church-322885",
  garage: "auto-repair-garage-b91464",
  fuelCanopy: "pump-island-canopy-c3aa62",
  serviceBay: "service-bay-garage-aaf8e0",
  hospitalWard: "multi-storey-ward-block-2bac82",
  hospitalEntrance: "emergency-entrance-block-9e5caf",
  helipad: "rooftop-helipad-deck-24e53c",
  greenhouse: "greenhouse-53ab6d",
  barn: "red-barn-d41683",
  lighthouse: "mole-lighthouse-c690b4",
  boatShed: "boat-shed-74c94f",
  beachHut: "beach-hut-fc7649",
  lifeguardTower: "lifeguard-tower-183c37",
  beachParasol: "beach-parasol-fd4530",
  lookoutTower: "fire-lookout-tower-75a129",
  rangerStation: "ranger-station-ef6407",
  atcTower: "control-tower-c95a65",
  hangar: "maintenance-hangar-6fab99",
  trainStation: "country-station-building-2d8f5e",
  clubhouse: "clubhouse-8570d2",
  palm: "chilean-palm-45fef5",
  oakTree: "broadleaf-oak-997c22",
  pineTree: "tall-pine-tree-ab4108",
  mapleTree: "maple-tree-65fa12",
  bush: "round-bush-cd2ac0",
  boulder: "large-boulder-a29b99",
  elephant: "elephant-base",
  giraffe: "giraffe-base",
  zebra: "zebra-base",
  antelope: "forest-deer-fe648d",
} as const;

export interface PolyforkTemplate {
  id: string;
  scene: THREE.Group;
  size: THREE.Vector3;
}

const _resolvedTemplates = new Map<string, PolyforkTemplate>();
const _matCache = new Map<string, THREE.MeshStandardMaterial>();
const _LP_BOX = new THREE.BoxGeometry(1, 1, 1);
const _LP_CONE4 = new THREE.ConeGeometry(0.7071, 1, 4);
_LP_CONE4.rotateY(Math.PI / 4);
const _LP_CONE8 = new THREE.ConeGeometry(0.55, 1, 14);
const _LP_CYL10 = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
const _LP_CYL_TAPER = new THREE.CylinderGeometry(0.38, 0.52, 1, 16);
const _LP_ICO = new THREE.IcosahedronGeometry(0.55, 1);

function buildUnitGablePrism(): THREE.BufferGeometry {
  const positions = new Float32Array([
    -0.5, -0.5,  0.5,   0.5, -0.5,  0.5,   0.5,  0.5,  0.0,
    -0.5, -0.5,  0.5,   0.5,  0.5,  0.0,  -0.5,  0.5,  0.0,
     0.5, -0.5, -0.5,  -0.5, -0.5, -0.5,  -0.5,  0.5,  0.0,
     0.5, -0.5, -0.5,  -0.5,  0.5,  0.0,   0.5,  0.5,  0.0,
     0.5, -0.5,  0.5,   0.5, -0.5, -0.5,   0.5,  0.5,  0.0,
    -0.5, -0.5, -0.5,  -0.5, -0.5,  0.5,  -0.5,  0.5,  0.0,
    -0.5, -0.5, -0.5,   0.5, -0.5, -0.5,   0.5, -0.5,  0.5,
    -0.5, -0.5, -0.5,   0.5, -0.5,  0.5,  -0.5, -0.5,  0.5,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 0.5, 1,
    0, 0, 1, 0, 0.5, 1,
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

const _LP_PRISM = buildUnitGablePrism();

function resolveSurfaceForMat(colorHex: string, roughness: number, metalness: number, explicit?: ProceduralSurfaceKind): ProceduralSurfaceKind | null {
  if (explicit) return explicit;
  if (roughness <= 0.25 && metalness >= 0.5) return null;
  if (metalness >= 0.45) return "gunmetal";
  const hex = colorHex.toLowerCase();
  if (hex === "#16a34a" || hex === "#15803d" || hex === "#22c55e" || hex === "#166534") return "foliage_leaf";
  if (hex === "#78553a" || hex === "#65462e" || hex === "#654321" || hex === "#78350f" || hex === "#451a03") return "wood_walnut";
  if (hex === "#334155" || hex === "#475569" || hex === "#9a3412" || hex === "#b45309") return "corrugated_metal";
  if (roughness <= 0.45) return "car_paint";
  return "stucco_wall";
}

function getSharedMat(
  colorHex: string,
  roughness = 0.72,
  metalness = 0.12,
  emissive?: string,
  emissiveIntensity = 0,
  surface?: ProceduralSurfaceKind
): THREE.MeshStandardMaterial {
  const resolvedSurf = resolveSurfaceForMat(colorHex, roughness, metalness, surface);
  const key = `${colorHex}_${roughness.toFixed(2)}_${metalness.toFixed(2)}_${emissive || ""}_${emissiveIntensity.toFixed(2)}_${resolvedSurf || "plain"}`;
  const cached = _matCache.get(key);
  if (cached) return cached;
  const tex = resolvedSurf ? getSurfaceTextureSet(resolvedSurf) : null;
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness,
    metalness,
    ...(tex
      ? {
          map: tex.map,
          bumpMap: tex.bumpMap,
          bumpScale: resolvedSurf === "car_paint" ? 0.008 : 0.018,
          roughnessMap: tex.roughnessMap,
        }
      : {}),
    ...(emissive ? { emissive, emissiveIntensity } : {}),
  });
  _matCache.set(key, mat);
  return mat;
}

function addPart(
  group: THREE.Group,
  geo: THREE.BufferGeometry,
  colorHex: string,
  pos: [number, number, number],
  scale: [number, number, number],
  rot?: [number, number, number],
  opts?: { roughness?: number; metalness?: number; emissive?: string; ei?: number; surface?: ProceduralSurfaceKind }
) {
  const mat = getSharedMat(colorHex, opts?.roughness ?? 0.72, opts?.metalness ?? 0.12, opts?.emissive, opts?.ei ?? 0, opts?.surface);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

function getLandmarkWindowMat(variant = 0, cols = 1, stained = false) {
  if (stained) {return windowFacadeMat(`polyfork_stained_${variant % 2}`, {cols: 1, rows: 1, warmBias: 0.88, coolBias: 0.06, litRatio: 0.68, glassHex: "#9a4a12", seed: 331 + (variant % 2) * 17,});}
  const v = Math.abs(variant) % 3;
  return windowFacadeMat(`polyfork_win_${cols}c_${v}`, {cols, rows: 1, warmBias: 0.72, coolBias: 0.18, litRatio: cols >= 2 ? 0.64 : 0.56, seed: 311 + v * 23 + cols * 7,});
}

function addArchitecturalWindowPane(
  group: THREE.Group,
  pos: [number, number, number],
  scale: [number, number, number],
  variant = 0,
  cols = 1,
  stained = false
) {
  const mat = getLandmarkWindowMat(variant, cols, stained);
  const m = new THREE.Mesh(_LP_BOX, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = false;
  m.receiveShadow = true;
  m.userData.isArchitecturalWindow = true;
  group.add(m);
  return m;
}

function addWindowRow(
  group: THREE.Group,
  y: number,
  z: number,
  xs: number[],
  winW: number,
  winH: number,
  glassColor = "#1e3a5f",
  frameColor = "#334155",
  axis: "z" | "x" = "z"
) {
  const isStained = glassColor === "#d97706" || glassColor === "#f59e0b";
  xs.forEach((coord, idx) => {
    const seedVar = Math.abs(Math.round(y * 10) + idx * 5 + Math.round(z * 3));
    if (axis === "z") {
      addPart(group, _LP_BOX, frameColor, [coord, y, z], [winW + 0.08, winH + 0.08, 0.06], undefined, { roughness: 0.65 });
      addArchitecturalWindowPane(group, [coord, y, z + (z >= 0 ? 0.025 : -0.025)], [winW, winH, 0.05], seedVar, 1, isStained);
      addPart(group, _LP_BOX, "#b8afa0", [coord, y - winH * 0.5 - 0.03, z + (z >= 0 ? 0.045 : -0.045)], [winW + 0.12, 0.05, 0.09]);
    } else {
      addPart(group, _LP_BOX, frameColor, [z, y, coord], [0.06, winH + 0.08, winW + 0.08], undefined, { roughness: 0.65 });
      addArchitecturalWindowPane(group, [z + (z >= 0 ? 0.025 : -0.025), y, coord], [0.05, winH, winW], seedVar, 1, isStained);
      addPart(group, _LP_BOX, "#b8afa0", [z + (z >= 0 ? 0.045 : -0.045), y - winH * 0.5 - 0.03, coord], [0.09, 0.05, winW + 0.12]);
    }
  });
}

function addVehicleWheels(
  group: THREE.Group,
  halfTrack: number,
  zCoords: number[],
  radius: number,
  width: number
) {
  for (const wz of zCoords) {
    for (const side of [-1, 1]) {
      const wx = side * halfTrack;
      addPart(group, _LP_CYL10, "#14181f", [wx, radius, wz], [radius * 2, width, radius * 2], [0, 0, Math.PI / 2], { roughness: 0.92, metalness: 0.04, surface: "polymer_grip" });
      addPart(group, _LP_CYL10, "#cbd5e1", [wx, radius, wz], [radius * 1.15, width + 0.03, radius * 1.15], [0, 0, Math.PI / 2], { roughness: 0.32, metalness: 0.72, surface: "gunmetal" });
    }
  }
}

function normalizePolyforkRoot(id: string, rawScene: THREE.Group): PolyforkTemplate {
  rawScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rawScene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  if (size.x < 1e-4) size.x = 1;
  if (size.y < 1e-4) size.y = 1;
  if (size.z < 1e-4) size.z = 1;
  const container = new THREE.Group();
  container.name = `proc_${id}`;
  rawScene.position.set(-center.x, -box.min.y, -center.z);
  container.add(rawScene);
  container.updateMatrixWorld(true);
  return { id, scene: container, size };
}

function buildLowPolyProceduralTemplate(id: string): PolyforkTemplate {
  const g = new THREE.Group();
  const lid = (id || "").toLowerCase();
  if (lid.includes("hospital") || lid.includes("ward-block") || lid.includes("emergency-entrance")) {
    addPart(g, _LP_BOX, "#64748b", [0, 0.10, 0], [3.65, 0.20, 2.55]);
    addPart(g, _LP_BOX, "#cfd8e3", [0, 1.85, -0.10], [2.20, 3.30, 1.95]);
    addPart(g, _LP_BOX, "#bcc8d6", [-1.35, 1.30, -0.05], [0.90, 2.20, 1.72]);
    addPart(g, _LP_BOX, "#bcc8d6", [1.35, 1.30, -0.05], [0.90, 2.20, 1.72]);
    addPart(g, _LP_BOX, "#0284c7", [0, 3.55, -0.10], [2.32, 0.16, 2.08]);
    addPart(g, _LP_BOX, "#0369a1", [-1.35, 2.45, -0.05], [0.98, 0.14, 1.82]);
    addPart(g, _LP_BOX, "#0369a1", [1.35, 2.45, -0.05], [0.98, 0.14, 1.82]);
    addPart(g, _LP_BOX, "#0ea5e9", [-0.88, 1.85, 0.89], [0.12, 3.25, 0.08]);
    addPart(g, _LP_BOX, "#0ea5e9", [0.88, 1.85, 0.89], [0.12, 3.25, 0.08]);
    addPart(g, _LP_BOX, "#0284c7", [0, 1.05, 1.12], [1.62, 0.14, 0.64]);
    addPart(g, _LP_BOX, "#cbd5e1", [0, 1.13, 1.41], [1.64, 0.06, 0.08]);
    addPart(g, _LP_CYL10, "#94a3b8", [-0.68, 0.58, 1.34], [0.10, 0.96, 0.10]);
    addPart(g, _LP_CYL10, "#94a3b8", [0.68, 0.58, 1.34], [0.10, 0.96, 0.10]);
    addArchitecturalWindowPane(g, [0, 0.58, 0.90], [0.92, 0.78, 0.06], 1, 2);
    addWindowRow(g, 1.65, 0.89, [-0.52, 0, 0.52], 0.36, 0.42, "#1e3a5f");
    addWindowRow(g, 2.38, 0.89, [-0.52, 0, 0.52], 0.36, 0.42, "#1e3a5f");
    addWindowRow(g, 1.05, 0.82, [-1.35, 1.35], 0.48, 0.40, "#1e3a5f");
    addWindowRow(g, 1.82, 0.82, [-1.35, 1.35], 0.48, 0.40, "#1e3a5f");
    addWindowRow(g, 1.65, -1.08, [-0.55, 0, 0.55], 0.38, 0.42, "#1e3a5f");
    addWindowRow(g, 2.40, -1.08, [-0.55, 0, 0.55], 0.38, 0.42, "#1e3a5f");
    addWindowRow(g, 1.45, 1.81, [-0.45, 0.35], 0.46, 0.44, "#1e3a5f", "#334155", "x");
    addWindowRow(g, 1.45, -1.81, [-0.45, 0.35], 0.46, 0.44, "#1e3a5f", "#334155", "x");
    addPart(g, _LP_BOX, "#e2e8f0", [0, 3.06, 0.90], [0.76, 0.68, 0.06]);
    addPart(g, _LP_BOX, "#dc2626", [0, 3.06, 0.94], [0.18, 0.54, 0.06], undefined, { emissive: "#dc2626", ei: 0.45 });
    addPart(g, _LP_BOX, "#dc2626", [0, 3.06, 0.94], [0.54, 0.18, 0.06], undefined, { emissive: "#dc2626", ei: 0.45 });
    addPart(g, _LP_CYL10, "#334155", [0, 3.66, -0.10], [1.45, 0.10, 1.45]);
    addPart(g, _LP_CYL10, "#eab308", [0, 3.72, -0.10], [1.18, 0.02, 1.18]);
    addPart(g, _LP_CYL10, "#1e293b", [0, 3.735, -0.10], [1.02, 0.02, 1.02]);
    addPart(g, _LP_BOX, "#e2e8f0", [-0.18, 3.75, -0.10], [0.08, 0.02, 0.50]);
    addPart(g, _LP_BOX, "#e2e8f0", [0.18, 3.75, -0.10], [0.08, 0.02, 0.50]);
    addPart(g, _LP_BOX, "#e2e8f0", [0, 3.75, -0.10], [0.36, 0.02, 0.08]);
    addPart(g, _LP_BOX, "#94a3b8", [-1.35, 2.66, -0.15], [0.46, 0.28, 0.42]);
    addPart(g, _LP_BOX, "#94a3b8", [1.35, 2.66, -0.15], [0.46, 0.28, 0.42]);
  } else if (lid.includes("bank")) {
    addPart(g, _LP_BOX, "#78716c", [0, 0.14, 0.12], [3.60, 0.28, 2.55]);
    addPart(g, _LP_BOX, "#a8a29e", [0, 0.30, 0.22], [3.20, 0.12, 2.35]);
    addPart(g, _LP_BOX, "#d6cfc2", [0, 1.75, -0.14], [3.30, 2.80, 2.00]);
    addPart(g, _LP_BOX, "#a89f8f", [0, 1.65, -0.14], [3.44, 0.16, 2.12]);
    addPart(g, _LP_BOX, "#785a32", [0, 3.06, 0.05], [3.48, 0.16, 2.36]);
    addPart(g, _LP_BOX, "#bfb5a4", [0, 3.24, 0.05], [3.58, 0.22, 2.50]);
    addPart(g, _LP_PRISM, "#475569", [0, 3.76, 0.05], [3.54, 0.84, 2.46]);
    for (const cx of [-1.35, -0.82, -0.28, 0.28, 0.82, 1.35]) {
      addPart(g, _LP_CYL10, "#dfd8cc", [cx, 1.72, 1.06], [0.22, 2.68, 0.22]);
      addPart(g, _LP_BOX, "#b8afa0", [cx, 0.42, 1.06], [0.30, 0.16, 0.30]);
      addPart(g, _LP_BOX, "#b8afa0", [cx, 3.02, 1.06], [0.30, 0.16, 0.30]);
    }
    addPart(g, _LP_BOX, "#451a03", [0, 1.05, 0.88], [0.82, 1.32, 0.08]);
    addPart(g, _LP_BOX, "#d97706", [0, 1.74, 0.90], [0.94, 0.12, 0.08]);
    addWindowRow(g, 2.32, 0.88, [-1.05, -0.35, 0.35, 1.05], 0.38, 0.72, "#1e3a5f", "#475569");
    addWindowRow(g, 1.15, -1.16, [-1.0, -0.35, 0.35, 1.0], 0.38, 0.65, "#1e3a5f", "#475569");
    addWindowRow(g, 2.32, -1.16, [-1.0, -0.35, 0.35, 1.0], 0.38, 0.65, "#1e3a5f", "#475569");
    addWindowRow(g, 1.15, 1.66, [-0.62, 0.12, 0.62], 0.36, 0.62, "#1e3a5f", "#475569", "x");
    addWindowRow(g, 2.32, 1.66, [-0.62, 0.12, 0.62], 0.36, 0.62, "#1e3a5f", "#475569", "x");
    addWindowRow(g, 1.15, -1.66, [-0.62, 0.12, 0.62], 0.36, 0.62, "#1e3a5f", "#475569", "x");
    addWindowRow(g, 2.32, -1.66, [-0.62, 0.12, 0.62], 0.36, 0.62, "#1e3a5f", "#475569", "x");
  } else if (lid.includes("church")) {
    addPart(g, _LP_BOX, "#57534e", [0, 0.10, 0], [2.70, 0.20, 3.10]);
    addPart(g, _LP_BOX, "#991b1b", [0, 1.35, -0.22], [2.42, 2.30, 2.45]);
    for (const sx of [-1.20, 1.20]) {for (const sz of [-1.42, 0.98]) {addPart(g, _LP_BOX, "#d6cfc2", [sx, 1.35, sz], [0.18, 2.32, 0.18]);}}
    addPart(g, _LP_PRISM, "#334155", [0, 3.04, -0.22], [2.66, 1.10, 2.58], [0, Math.PI / 2, 0]);
    addPart(g, _LP_BOX, "#b91c1c", [0, 2.35, 1.02], [1.08, 4.30, 1.02]);
    addPart(g, _LP_BOX, "#d6cfc2", [0, 3.72, 1.02], [1.18, 0.14, 1.12]);
    addPart(g, _LP_BOX, "#1e293b", [0, 4.10, 1.54], [0.46, 0.52, 0.06]);
    addPart(g, _LP_BOX, "#1e293b", [0, 4.10, 0.50], [0.46, 0.52, 0.06]);
    addPart(g, _LP_CONE4, "#1e293b", [0, 5.15, 1.02], [1.16, 1.35, 1.16]);
    addPart(g, _LP_BOX, "#78350f", [0, 0.78, 1.55], [0.62, 1.12, 0.08]);
    addPart(g, _LP_CYL10, "#f59e0b", [0, 2.15, 1.54], [0.44, 0.08, 0.44], [Math.PI / 2, 0, 0]).userData.isWindow = true;
    addWindowRow(g, 1.48, 1.22, [-0.95, -0.22, 0.48], 0.34, 0.88, "#d97706", "#d6cfc2", "x");
    addWindowRow(g, 1.48, -1.22, [-0.95, -0.22, 0.48], 0.34, 0.88, "#d97706", "#d6cfc2", "x");
  } else if (lid.includes("fire-station")) {
    addPart(g, _LP_BOX, "#475569", [0, 0.08, 0], [2.85, 0.16, 2.15]);
    addPart(g, _LP_BOX, "#991b1b", [0, 1.25, -0.05], [2.72, 2.25, 1.92]);
    addPart(g, _LP_BOX, "#d6cfc2", [0, 1.42, -0.05], [2.80, 0.12, 2.00]);
    addPart(g, _LP_BOX, "#d6cfc2", [0, 2.42, -0.05], [2.84, 0.18, 2.04]);
    addPart(g, _LP_BOX, "#334155", [0, 2.55, -0.05], [2.56, 0.14, 1.76]);
    addPart(g, _LP_BOX, "#7f1d1d", [0.98, 2.95, -0.46], [0.76, 1.25, 0.76]);
    addPart(g, _LP_CONE4, "#1e293b", [0.98, 3.82, -0.46], [0.88, 0.56, 0.88]);
    for (const gx of [-0.66, 0.66]) {
      addPart(g, _LP_BOX, "#1e293b", [gx, 0.72, 0.93], [0.96, 1.12, 0.08]);
      addPart(g, _LP_BOX, "#cbd5e1", [gx, 0.74, 0.96], [0.84, 0.98, 0.05]);
      addArchitecturalWindowPane(g, [gx, 0.96, 1.00], [0.72, 0.22, 0.04], 2, 2);
    }
    addWindowRow(g, 1.92, 0.92, [-0.88, 0, 0.88], 0.46, 0.42, "#1e3a5f", "#d6cfc2");
  } else if (lid.includes("school")) {
    addPart(g, _LP_BOX, "#78716c", [0, 0.08, 0], [3.15, 0.16, 2.35]);
    addPart(g, _LP_BOX, "#e5cf9b", [0, 1.22, -0.18], [2.95, 2.12, 1.65]);
    addPart(g, _LP_BOX, "#d8be84", [-1.15, 1.05, 0.42], [0.72, 1.78, 0.82]);
    addPart(g, _LP_BOX, "#d8be84", [1.15, 1.05, 0.42], [0.72, 1.78, 0.82]);
    addPart(g, _LP_PRISM, "#b45309", [0, 2.74, -0.18], [3.12, 0.92, 1.88]);
    addPart(g, _LP_PRISM, "#9a3412", [-1.15, 2.22, 0.42], [0.84, 0.56, 0.96]);
    addPart(g, _LP_PRISM, "#9a3412", [1.15, 2.22, 0.42], [0.84, 0.56, 0.96]);
    addPart(g, _LP_BOX, "#d6cfc2", [0, 1.50, 0.72], [1.05, 0.14, 0.44]);
    addPart(g, _LP_CYL10, "#d6cfc2", [-0.42, 0.82, 0.88], [0.10, 1.24, 0.10]);
    addPart(g, _LP_CYL10, "#d6cfc2", [0.42, 0.82, 0.88], [0.10, 1.24, 0.10]);
    addPart(g, _LP_CYL10, "#e2e8f0", [0, 2.55, 0.72], [0.42, 0.10, 0.42], [Math.PI / 2, 0, 0]);
    addWindowRow(g, 0.88, 0.66, [-0.72, 0.72], 0.44, 0.46, "#1e3a5f", "#78350f");
    addWindowRow(g, 1.78, 0.66, [-0.88, 0, 0.88], 0.46, 0.46, "#1e3a5f", "#78350f");
  } else if (lid.includes("art-deco") || lid.includes("office-tower")) {
    addPart(g, _LP_BOX, "#475569", [0, 0.14, 0], [3.48, 0.28, 2.70]);
    addPart(g, _LP_BOX, "#d6c3a5", [0, 1.10, 0], [3.32, 1.65, 2.52]);
    addArchitecturalWindowPane(g, [0, 0.72, 1.29], [1.28, 0.96, 0.08], 0, 2);
    addPart(g, _LP_BOX, "#cdb798", [0, 3.15, -0.06], [2.72, 2.65, 2.12]);
    for (const px of [-1.25, -0.62, 0, 0.62, 1.25]) {addPart(g, _LP_BOX, "#b09978", [px, 3.15, 1.02], [0.14, 2.65, 0.10]); addPart(g, _LP_BOX, "#b09978", [px, 3.15, -1.14], [0.14, 2.65, 0.10]);}
    addPart(g, _LP_BOX, "#c4ad8d", [0, 5.05, -0.06], [2.05, 1.25, 1.62]);
    addPart(g, _LP_BOX, "#d97706", [0, 5.72, -0.06], [2.16, 0.14, 1.72]);
    addPart(g, _LP_BOX, "#334155", [0, 6.08, -0.06], [1.25, 0.60, 1.05]);
    addPart(g, _LP_CYL10, "#94a3b8", [0, 6.62, -0.06], [0.08, 0.55, 0.08]);
    addWindowRow(g, 1.48, 1.27, [-1.15, -0.40, 0.40, 1.15], 0.50, 0.42, "#1e3a5f");
    for (const wy of [2.35, 3.10, 3.85]) {
      addWindowRow(g, wy, 1.01, [-0.92, -0.30, 0.30, 0.92], 0.42, 0.46, "#1e3a5f");
      addWindowRow(g, wy, -1.13, [-0.92, -0.30, 0.30, 0.92], 0.42, 0.46, "#1e3a5f");
      addWindowRow(g, wy, 1.37, [-0.55, 0.0, 0.55], 0.38, 0.44, "#1e3a5f", "#334155", "x");
      addWindowRow(g, wy, -1.37, [-0.55, 0.0, 0.55], 0.38, 0.44, "#1e3a5f", "#334155", "x");
    }
    addWindowRow(g, 5.05, 0.76, [-0.55, 0, 0.55], 0.38, 0.52, "#1e3a5f");
  } else if (lid.includes("movie-theater") || lid.includes("department-store")) {
    const isTheater = lid.includes("movie-theater");
    const wallCol = isTheater ? "#9a3412" : "#b45309";
    const trimCol = isTheater ? "#e5cf9b" : "#d6cfc2";
    addPart(g, _LP_BOX, "#57534e", [0, 0.10, 0], [3.20, 0.20, 2.25]);
    addPart(g, _LP_BOX, wallCol, [0, 1.55, -0.04], [3.05, 2.75, 2.02]);
    addPart(g, _LP_BOX, trimCol, [0, 1.45, -0.04], [3.16, 0.12, 2.12]);
    addPart(g, _LP_BOX, trimCol, [0, 2.98, -0.04], [3.22, 0.22, 2.18]);
    for (const sx of [-1.48, 1.48]) {addPart(g, _LP_BOX, trimCol, [sx, 1.55, 0.98], [0.20, 2.75, 0.14]);}
    addPart(g, _LP_BOX, "#1e293b", [0, 1.38, 1.18], [1.76, 0.34, 0.46]);
    addPart(g, _LP_BOX, "#f59e0b", [0, 1.38, 1.42], [1.62, 0.22, 0.05], undefined, { emissive: "#d97706", ei: 0.4 });
    addArchitecturalWindowPane(g, [0, 0.70, 1.00], [1.10, 0.98, 0.08], 1, 2);
    addWindowRow(g, 2.18, 0.99, [-0.98, -0.32, 0.32, 0.98], 0.42, 0.58, "#1e3a5f", trimCol);
    addWindowRow(g, 2.18, -1.07, [-0.98, -0.32, 0.32, 0.98], 0.42, 0.58, "#1e3a5f", trimCol);
    addPart(g, _LP_BOX, "#78350f", [0, 3.35, -0.08], [2.15, 0.52, 1.42]);
    addPart(g, _LP_PRISM, "#475569", [0, 3.84, -0.08], [2.28, 0.46, 1.54]);
  } else if (lid.includes("train-station") || lid.includes("country-station")) {
    addPart(g, _LP_BOX, "#475569", [0, 0.10, 0], [3.05, 0.20, 2.25]);
    addPart(g, _LP_BOX, "#c8d4e0", [0, 1.12, -0.14], [2.76, 1.86, 1.56]);
    addPart(g, _LP_BOX, "#64748b", [0, 0.42, -0.14], [2.82, 0.46, 1.62]);
    addPart(g, _LP_BOX, "#0369a1", [0, 2.08, -0.14], [2.88, 0.14, 1.68]);
    addPart(g, _LP_PRISM, "#0369a1", [0, 2.60, -0.14], [2.98, 0.92, 1.84]);
    addPart(g, _LP_BOX, "#0284c7", [0, 1.32, 0.92], [2.72, 0.14, 0.68]);
    addPart(g, _LP_BOX, "#eab308", [0, 1.33, 1.26], [2.72, 0.08, 0.05]);
    for (const cx of [-1.18, -0.40, 0.40, 1.18]) {addPart(g, _LP_CYL10, "#334155", [cx, 0.72, 1.16], [0.09, 1.12, 0.09]);}
    addArchitecturalWindowPane(g, [0, 0.74, 0.67], [0.88, 0.96, 0.06], 2, 2);
    addWindowRow(g, 0.96, 0.66, [-0.96, 0.96], 0.52, 0.56, "#1e3a5f", "#0369a1");
    addWindowRow(g, 0.96, -0.94, [-0.92, 0, 0.92], 0.52, 0.56, "#1e3a5f", "#0369a1");
    addWindowRow(g, 0.96, 1.39, [-0.42, 0.18], 0.46, 0.52, "#1e3a5f", "#0369a1", "x");
    addWindowRow(g, 0.96, -1.39, [-0.42, 0.18], 0.46, 0.52, "#1e3a5f", "#0369a1", "x");
    addPart(g, _LP_CYL10, "#eab308", [0, 2.52, 0.72], [0.46, 0.08, 0.46], [Math.PI / 2, 0, 0]);
    addPart(g, _LP_CYL10, "#1e293b", [0, 2.52, 0.75], [0.34, 0.04, 0.34], [Math.PI / 2, 0, 0]);
  } else if (lid.includes("fuel") || lid.includes("pump-island")) {
    addPart(g, _LP_BOX, "#dc2626", [0, 2.08, 0], [2.92, 0.28, 1.36]);
    addPart(g, _LP_BOX, "#eab308", [0, 2.08, 0], [2.96, 0.08, 1.40]);
    addPart(g, _LP_BOX, "#cbd5e1", [0, 1.93, 0], [2.72, 0.06, 1.18]);
    for (const px of [-1.08, 1.08]) {for (const pz of [-0.42, 0.42]) {addPart(g, _LP_CYL10, "#cbd5e1", [px, 1.02, pz], [0.16, 1.90, 0.16]); addPart(g, _LP_CYL10, "#dc2626", [px, 0.22, pz], [0.22, 0.36, 0.22]);}}
  } else if (lid.includes("diner") || lid.includes("shop") || lid.includes("garage")) {
    addPart(g, _LP_BOX, "#d6cfc2", [0, 0.86, 0], [2.48, 1.62, 1.05]);
    addPart(g, _LP_BOX, "#b91c1c", [0, 1.72, 0], [2.60, 0.18, 1.16]);
    addArchitecturalWindowPane(g, [-0.56, 0.72, 0.55], [0.88, 0.76, 0.06], 0, 2);
    addArchitecturalWindowPane(g, [0.56, 0.72, 0.55], [0.88, 0.76, 0.06], 1, 2);
    addPart(g, _LP_BOX, "#1e293b", [0, 0.62, 0.54], [0.42, 0.96, 0.07]);
    addPart(g, _LP_BOX, "#dc2626", [0, 1.24, 0.68], [2.36, 0.08, 0.36], [0.32, 0, 0]);
    addPart(g, _LP_BOX, "#e2e8f0", [-0.58, 1.25, 0.68], [0.36, 0.09, 0.37], [0.32, 0, 0]);
    addPart(g, _LP_BOX, "#e2e8f0", [0.58, 1.25, 0.68], [0.36, 0.09, 0.37], [0.32, 0, 0]);
    addPart(g, _LP_BOX, "#94a3b8", [-0.72, 1.94, -0.12], [0.44, 0.28, 0.38]);
  } else if (lid.includes("warehouse") || lid.includes("hangar") || lid.includes("barn")) {
    const wallCol = lid.includes("barn") ? "#991b1b" : "#64748b";
    addPart(g, _LP_BOX, "#475569", [0, 0.10, 0], [3.20, 0.20, 2.40]);
    addPart(g, _LP_BOX, wallCol, [0, 1.15, 0], [3.05, 1.95, 2.22]);
    addPart(g, _LP_PRISM, "#334155", [0, 2.52, 0], [3.20, 0.80, 2.42]);
    addPart(g, _LP_BOX, "#1e293b", [-0.68, 0.78, 1.12], [1.05, 1.22, 0.08]);
    addPart(g, _LP_BOX, "#1e293b", [0.68, 0.78, 1.12], [1.05, 1.22, 0.08]);
    addWindowRow(g, 1.65, 1.12, [-0.85, 0, 0.85], 0.45, 0.32, "#1e3a5f", "#334155");
  } else if (lid.includes("lighthouse")) {
    addPart(g, _LP_CYL_TAPER, "#f8fafc", [0, 1.0, 0], [1.45, 2.0, 1.45]);
    addPart(g, _LP_CYL_TAPER, "#dc2626", [0, 2.6, 0], [1.22, 1.4, 1.22]);
    addPart(g, _LP_CYL_TAPER, "#f8fafc", [0, 3.8, 0], [1.04, 1.2, 1.04]);
    addPart(g, _LP_CYL10, "#1e293b", [0, 4.46, 0], [1.34, 0.14, 1.34]);
    addPart(g, _LP_CYL10, "#fef08a", [0, 4.82, 0], [0.84, 0.62, 0.84], undefined, { emissive: "#f59e0b", ei: 1.4 });
    addPart(g, _LP_CONE8, "#dc2626", [0, 5.42, 0], [1.12, 0.68, 1.12]);
  } else if (lid.includes("palm")) {
    for (let i = 0; i < 5; i++) {
      const y = 0.28 + i * 0.54;
      const lean = i * 0.06;
      const r = 1 - i * 0.1;
      addPart(g, _LP_CYL10, i % 2 === 0 ? "#78553a" : "#65462e", [lean, y, 0], [0.26 * r, 0.58, 0.26 * r], [0, 0, -0.08 * i]);
    }
    addPart(g, _LP_ICO, "#451a03", [0.22, 2.75, 0], [0.36, 0.28, 0.36]);
    for (let f = 0; f < 10; f++) {
      const ang = (f / 10) * Math.PI * 2;
      const fx = 0.24 + Math.cos(ang) * 0.56;
      const fz = Math.sin(ang) * 0.56;
      addPart(g, _LP_BOX, f % 2 === 0 ? "#16a34a" : "#15803d", [fx, 2.90, fz], [0.95, 0.08, 0.28], [0.14 * Math.sin(ang), -ang, -0.22 * Math.cos(ang)]);
      const tx = 0.24 + Math.cos(ang) * 1.12;
      const tz = Math.sin(ang) * 1.12;
      addPart(g, _LP_BOX, "#22c55e", [tx, 2.66, tz], [0.68, 0.06, 0.18], [0.42 * Math.sin(ang), -ang, -0.58 * Math.cos(ang)]);
    }
  } else if (lid.includes("tree") || lid.includes("oak") || lid.includes("pine") || lid.includes("maple")) {
    addPart(g, _LP_CYL_TAPER, "#654321", [0, 0.9, 0], [0.34, 1.8, 0.34]);
    addPart(g, _LP_ICO, "#15803d", [0, 2.25, 0], [1.95, 1.75, 1.95]);
    addPart(g, _LP_ICO, "#16a34a", [0.55, 1.95, 0.35], [1.25, 1.15, 1.25]);
    addPart(g, _LP_ICO, "#166534", [-0.5, 1.85, -0.3], [1.2, 1.1, 1.2]);
  } else if (lid.includes("bush")) {
    addPart(g, _LP_ICO, "#16a34a", [0, 0.45, 0], [1.1, 0.85, 1.1]);
    addPart(g, _LP_ICO, "#15803d", [0.35, 0.35, 0.2], [0.75, 0.65, 0.75]);
  } else if (lid.includes("boulder")) {
    addPart(g, _LP_ICO, "#78716c", [0, 0.5, 0], [1.3, 0.95, 1.15]);
  } else if (lid.includes("moped") || lid.includes("motorcycle") || lid.includes("bicycle")) {
    const bikeCol = lid.includes("moped") ? "#dc2626" : "#2563eb";
    addPart(g, _LP_CYL10, "#18181b", [0, 0.32, 0.65], [0.62, 0.16, 0.62], [0, 0, Math.PI / 2], { surface: "polymer_grip" });
    addPart(g, _LP_CYL10, "#18181b", [0, 0.32, -0.65], [0.62, 0.16, 0.62], [0, 0, Math.PI / 2], { surface: "polymer_grip" });
    addPart(g, _LP_BOX, "#334155", [0, 0.48, 0], [0.22, 0.26, 1.15], undefined, { roughness: 0.42, metalness: 0.45 });
    addPart(g, _LP_BOX, bikeCol, [0, 0.68, 0.18], [0.32, 0.24, 0.48], undefined, { roughness: 0.34, metalness: 0.32, surface: "car_paint" });
    addPart(g, _LP_BOX, "#18181b", [0, 0.66, -0.28], [0.28, 0.14, 0.52], undefined, { surface: "leather" });
    addPart(g, _LP_BOX, "#475569", [0, 0.72, 0.58], [0.12, 0.58, 0.12], [-0.25, 0, 0], { roughness: 0.38, metalness: 0.55 });
    addPart(g, _LP_BOX, "#1e293b", [0, 0.98, 0.48], [0.68, 0.08, 0.08]);
    addPart(g, _LP_BOX, "#fef08a", [0, 0.84, 0.68], [0.18, 0.16, 0.1], undefined, { emissive: "#fef08a", ei: 0.6 });
    addPart(g, _LP_BOX, "#ea8c22", [0, 0.82, -0.62], [0.44, 0.36, 0.42], undefined, { roughness: 0.38, metalness: 0.2, surface: "car_paint" });
  } else if (lid.includes("container")) {
    addPart(g, _LP_BOX, "#b91c1c", [0, 1.15, 0], [2.2, 2.3, 4.6], undefined, { surface: "corrugated_metal" });
    for (let z = -1.9; z <= 1.9; z += 0.48) {addPart(g, _LP_BOX, "#991b1b", [0, 1.15, z], [2.26, 2.24, 0.12], undefined, { surface: "corrugated_metal" });}
    addPart(g, _LP_BOX, "#475569", [-0.45, 1.15, 2.31], [0.08, 2.1, 0.06], undefined, { metalness: 0.55 });
    addPart(g, _LP_BOX, "#475569", [0.45, 1.15, 2.31], [0.08, 2.1, 0.06], undefined, { metalness: 0.55 });
  } else if (
    lid.includes("cab") || lid.includes("taxi") || lid.includes("cruiser") || lid.includes("sedan") || lid.includes("coupe") || lid.includes("convertible") || lid.includes("muscle") || lid.includes("wagon") ||
    lid.includes("pickup") ||
    lid.includes("jeep") ||
    lid.includes("limo") ||
    lid.includes("three-wheeled")
  ) {
    const isTaxi = lid.includes("cab") || lid.includes("taxi");
    const isPolice = lid.includes("cruiser");
    const isPickup = lid.includes("pickup");
    const isCoupe = lid.includes("coupe");
    const bodyCol = isTaxi ? "#f8fafc" : isPolice ? "#0f172a" : isCoupe ? "#ea8c22" : "#0284c7";
    addVehicleWheels(g, 0.86, [-1.18, 1.18], 0.34, 0.28);
    addPart(g, _LP_BOX, "#111827", [0, 0.32, 0], [1.66, 0.16, 3.72]);
    addPart(g, _LP_BOX, bodyCol, [0, 0.56, 0], [1.78, 0.46, 3.84], undefined, { roughness: 0.32, metalness: 0.32, surface: "car_paint" });
    addPart(g, _LP_BOX, "#1e293b", [0, 0.40, 1.95], [1.84, 0.20, 0.16], undefined, { roughness: 0.52, metalness: 0.35 });
    addPart(g, _LP_BOX, "#1e293b", [0, 0.40, -1.95], [1.84, 0.20, 0.16], undefined, { roughness: 0.52, metalness: 0.35 });
    addPart(g, _LP_BOX, "#0f172a", [0, 0.58, 1.93], [0.88, 0.22, 0.08]);
    if (isTaxi) {
      addPart(g, _LP_BOX, "#facc15", [0, 0.56, 1.32], [1.80, 0.46, 1.12], undefined, { roughness: 0.32, metalness: 0.32, surface: "car_paint" });
      addPart(g, _LP_BOX, "#facc15", [0, 0.56, -1.32], [1.80, 0.46, 1.12], undefined, { roughness: 0.32, metalness: 0.32, surface: "car_paint" });
      addPart(g, _LP_BOX, "#fef08a", [0, 1.38, -0.08], [0.58, 0.18, 0.28], undefined, { emissive: "#facc15", ei: 0.7 });
    }
    if (isPolice) {
      addPart(g, _LP_BOX, "#f8fafc", [0, 0.56, -0.04], [1.81, 0.46, 1.56], undefined, { roughness: 0.30, metalness: 0.28, surface: "car_paint" });
      addPart(g, _LP_BOX, "#1e293b", [0, 0.54, 2.04], [1.12, 0.32, 0.12], undefined, { roughness: 0.42, metalness: 0.52 });
      addPart(g, _LP_BOX, "#ef4444", [-0.30, 1.36, -0.06], [0.46, 0.15, 0.24], undefined, { emissive: "#ef4444", ei: 1.6 });
      addPart(g, _LP_BOX, "#3b82f6", [0.30, 1.36, -0.06], [0.46, 0.15, 0.24], undefined, { emissive: "#3b82f6", ei: 1.6 });
    }
    const cabZ = isPickup ? 0.28 : -0.14;
    const cabL = isPickup ? 1.48 : 1.96;
    addPart(g, _LP_BOX, isPolice ? "#f8fafc" : bodyCol, [0, 1.04, cabZ], [1.50, 0.46, cabL], undefined, { roughness: 0.32, metalness: 0.32, surface: "car_paint" });
    addPart(g, _LP_BOX, "#0f1e33", [0, 1.00, cabZ], [1.54, 0.34, cabL - 0.18], undefined, { roughness: 0.14, metalness: 0.7 });
    addPart(g, _LP_BOX, "#0f1e33", [0, 0.98, cabZ + cabL * 0.5 + 0.08], [1.40, 0.42, 0.14], [-0.42, 0, 0], { roughness: 0.14, metalness: 0.7 });
    addPart(g, _LP_BOX, "#0f1e33", [0, 0.98, cabZ - cabL * 0.5 - 0.06], [1.40, 0.38, 0.14], [0.36, 0, 0], { roughness: 0.14, metalness: 0.7 });
    addPart(g, _LP_BOX, "#fef08a", [-0.58, 0.60, 1.94], [0.34, 0.16, 0.08], undefined, { emissive: "#fef08a", ei: 1.2 });
    addPart(g, _LP_BOX, "#fef08a", [0.58, 0.60, 1.94], [0.34, 0.16, 0.08], undefined, { emissive: "#fef08a", ei: 1.2 });
    addPart(g, _LP_BOX, "#ef4444", [-0.58, 0.60, -1.94], [0.36, 0.16, 0.08], undefined, { emissive: "#ef4444", ei: 0.9 });
    addPart(g, _LP_BOX, "#ef4444", [0.58, 0.60, -1.94], [0.36, 0.16, 0.08], undefined, { emissive: "#ef4444", ei: 0.9 });
  } else if (lid.includes("excavator")) {
    // Heavy steel crawler tracks (left & right) with drive sprockets
    for (const sx of [-0.88, 0.88]) {
      addPart(g, _LP_BOX, "#1e293b", [sx, 0.34, -0.35], [0.52, 0.52, 2.75], undefined, { roughness: 0.78, metalness: 0.42 });
      addPart(g, _LP_BOX, "#0f172a", [sx, 0.10, -0.35], [0.56, 0.14, 2.86], undefined, { roughness: 0.9 });
      addPart(g, _LP_CYL10, "#334155", [sx, 0.34, 1.02], [0.27, 0.54, 0.27], [0, 0, Math.PI / 2], { metalness: 0.55 });
      addPart(g, _LP_CYL10, "#334155", [sx, 0.34, -1.72], [0.27, 0.54, 0.27], [0, 0, Math.PI / 2], { metalness: 0.55 });
    }
    // Undercarriage H-frame & slewing turntable ring
    addPart(g, _LP_BOX, "#334155", [0, 0.36, -0.35], [1.32, 0.28, 1.65], undefined, { roughness: 0.62, metalness: 0.5 });
    addPart(g, _LP_CYL10, "#475569", [0, 0.64, -0.40], [0.72, 0.28, 0.72], undefined, { roughness: 0.48, metalness: 0.58 });
    // Rotating CAT-yellow upper house, engine hood & heavy rear counterweight
    addPart(g, _LP_BOX, "#eab308", [0, 1.08, -0.58], [1.98, 0.76, 2.15], undefined, { roughness: 0.36, metalness: 0.28, surface: "car_paint" });
    addPart(g, _LP_BOX, "#1e293b", [0, 1.06, -1.72], [2.04, 0.78, 0.56], undefined, { roughness: 0.58, metalness: 0.42 });
    addPart(g, _LP_BOX, "#d97706", [0, 1.50, -1.05], [1.62, 0.22, 1.18], undefined, { roughness: 0.42, metalness: 0.3 });
    addPart(g, _LP_CYL10, "#334155", [0.62, 1.92, -1.36], [0.09, 0.78, 0.09], undefined, { metalness: 0.65 });
    // Operator glass cab on left side + amber safety beacon + work lamp
    addPart(g, _LP_BOX, "#f59e0b", [-0.52, 1.78, -0.02], [0.92, 1.08, 1.24], undefined, { roughness: 0.36, metalness: 0.25, surface: "car_paint" });
    addPart(g, _LP_BOX, "#0f1e33", [-0.52, 1.84, 0.06], [0.96, 0.66, 1.04], undefined, { roughness: 0.14, metalness: 0.72 });
    addPart(g, _LP_BOX, "#0f1e33", [-0.52, 1.82, 0.62], [0.80, 0.72, 0.10], [-0.14, 0, 0], { roughness: 0.14, metalness: 0.72 });
    addPart(g, _LP_BOX, "#1e293b", [-0.52, 2.35, -0.02], [0.96, 0.09, 1.28], undefined, { roughness: 0.52 });
    addPart(g, _LP_CYL10, "#facc15", [-0.52, 2.50, -0.25], [0.12, 0.20, 0.12], undefined, { emissive: "#f59e0b", ei: 1.4 });
    addPart(g, _LP_BOX, "#fef08a", [-0.52, 2.26, 0.62], [0.34, 0.12, 0.08], undefined, { emissive: "#fef08a", ei: 1.2 });
    // Heavy articulated hydraulic boom (angled up-forward on right side)
    addPart(g, _LP_BOX, "#eab308", [0.44, 1.98, 1.15], [0.36, 0.42, 2.45], [-0.62, 0, 0], { roughness: 0.36, metalness: 0.32, surface: "car_paint" });
    // Twin hydraulic boom lift cylinders
    addPart(g, _LP_CYL10, "#334155", [0.22, 1.46, 0.72], [0.09, 1.05, 0.09], [0.68, 0, 0], { metalness: 0.65 });
    addPart(g, _LP_CYL10, "#cbd5e1", [0.22, 1.80, 1.10], [0.06, 0.72, 0.06], [0.68, 0, 0], { metalness: 0.85, roughness: 0.2 });
    addPart(g, _LP_CYL10, "#334155", [0.66, 1.46, 0.72], [0.09, 1.05, 0.09], [0.68, 0, 0], { metalness: 0.65 });
    addPart(g, _LP_CYL10, "#cbd5e1", [0.66, 1.80, 1.10], [0.06, 0.72, 0.06], [0.68, 0, 0], { metalness: 0.85, roughness: 0.2 });
    // Dipper stick arm (angled downward from boom apex) + stick piston
    addPart(g, _LP_BOX, "#d97706", [0.44, 1.84, 2.42], [0.28, 0.32, 1.95], [0.92, 0, 0], { roughness: 0.38, metalness: 0.35, surface: "car_paint" });
    addPart(g, _LP_CYL10, "#cbd5e1", [0.44, 2.74, 1.62], [0.07, 1.15, 0.07], [1.28, 0, 0], { metalness: 0.85, roughness: 0.2 });
    // Heavy steel toothed digging bucket
    addPart(g, _LP_BOX, "#1e293b", [0.44, 0.78, 2.95], [0.76, 0.58, 0.68], [0.32, 0, 0], { roughness: 0.65, metalness: 0.55 });
    addPart(g, _LP_BOX, "#334155", [0.44, 0.56, 2.66], [0.80, 0.14, 0.56], [0.18, 0, 0], { roughness: 0.58, metalness: 0.6 });
    for (const tx of [0.14, 0.34, 0.54, 0.74]) {
      addPart(g, _LP_BOX, "#94a3b8", [tx, 0.48, 2.38], [0.08, 0.08, 0.28], [0.18, 0, 0], { metalness: 0.75, roughness: 0.35 });
    }
  } else if (lid.includes("dump") || lid.includes("dumper")) {
    // Heavy 6-wheel mining haul / articulated dump truck
    addVehicleWheels(g, 1.06, [-1.58, -0.58, 1.48], 0.46, 0.38);
    addPart(g, _LP_BOX, "#1e293b", [0, 0.48, 0], [1.85, 0.26, 4.45], undefined, { roughness: 0.68, metalness: 0.45 });
    // Front heavy haul cab & engine nose
    addPart(g, _LP_BOX, "#eab308", [0, 1.06, 1.56], [1.96, 0.82, 1.42], undefined, { roughness: 0.36, metalness: 0.28, surface: "car_paint" });
    addPart(g, _LP_BOX, "#f59e0b", [0, 1.72, 1.38], [1.72, 0.74, 1.05], undefined, { roughness: 0.36, metalness: 0.28, surface: "car_paint" });
    addPart(g, _LP_BOX, "#0f1e33", [0, 1.78, 1.92], [1.54, 0.46, 0.12], [-0.14, 0, 0], { roughness: 0.14, metalness: 0.72 });
    addPart(g, _LP_BOX, "#0f1e33", [0, 1.78, 1.38], [1.76, 0.42, 0.82], undefined, { roughness: 0.14, metalness: 0.72 });
    addPart(g, _LP_BOX, "#18181b", [0, 0.96, 2.28], [1.26, 0.46, 0.08]);
    addPart(g, _LP_CYL10, "#f97316", [0, 2.18, 1.38], [0.14, 0.18, 0.14], undefined, { emissive: "#f97316", ei: 1.4 });
    addPart(g, _LP_BOX, "#fef08a", [-0.72, 0.94, 2.29], [0.32, 0.16, 0.08], undefined, { emissive: "#fef08a", ei: 1.2 });
    addPart(g, _LP_BOX, "#fef08a", [0.72, 0.94, 2.29], [0.32, 0.16, 0.08], undefined, { emissive: "#fef08a", ei: 1.2 });
    // Massive steel mining tipper dump bed + cab guard overhang + ore mound
    addPart(g, _LP_BOX, "#d97706", [0, 1.24, -0.78], [2.26, 1.12, 2.95], undefined, { roughness: 0.44, metalness: 0.35, surface: "car_paint" });
    addPart(g, _LP_BOX, "#b45309", [0, 2.18, 0.96], [2.26, 0.12, 1.05], [-0.12, 0, 0], { roughness: 0.45, metalness: 0.4 });
    for (const rz of [-1.85, -1.15, -0.45, 0.25]) {
      addPart(g, _LP_BOX, "#92400e", [0, 1.24, rz], [2.34, 1.04, 0.14], undefined, { roughness: 0.55, metalness: 0.35 });
    }
    // Heaped red-brown laterite gold ore & gleaming gold veins in the tipper bed
    addPart(g, _LP_BOX, "#78350f", [0, 1.92, -0.82], [1.96, 0.44, 2.55], undefined, { roughness: 0.92 });
    addPart(g, _LP_CONE8, "#92400e", [-0.35, 2.18, -0.55], [0.78, 0.42, 0.85], undefined, { roughness: 0.92 });
    addPart(g, _LP_CONE8, "#7c2d12", [0.38, 2.16, -1.15], [0.72, 0.38, 0.78], undefined, { roughness: 0.92 });
    addPart(g, _LP_BOX, "#facc15", [0.10, 2.22, -0.70], [0.34, 0.22, 0.34], [0.3, 0.5, 0.2], { roughness: 0.28, metalness: 0.65 });
  } else if (lid.includes("bulldozer")) {
    for (const sx of [-0.90, 0.90]) {
      addPart(g, _LP_BOX, "#1e293b", [sx, 0.36, -0.15], [0.54, 0.58, 2.65], undefined, { roughness: 0.8, metalness: 0.42 });
    }
    addPart(g, _LP_BOX, "#eab308", [0, 1.05, 0.10], [1.46, 0.86, 2.15], undefined, { roughness: 0.36, metalness: 0.28, surface: "car_paint" });
    addPart(g, _LP_BOX, "#1e293b", [0, 1.88, -0.62], [1.42, 0.92, 1.18], undefined, { roughness: 0.55, metalness: 0.45 });
    addPart(g, _LP_BOX, "#f59e0b", [0, 2.38, -0.62], [1.54, 0.12, 1.32], undefined, { roughness: 0.38 });
    addPart(g, _LP_CYL10, "#334155", [0.42, 1.88, 0.55], [0.09, 0.85, 0.09], undefined, { metalness: 0.65 });
    // Heavy front curved steel push blade & hydraulic arms
    addPart(g, _LP_BOX, "#334155", [-0.95, 0.48, 1.05], [0.16, 0.18, 1.45], undefined, { metalness: 0.6 });
    addPart(g, _LP_BOX, "#334155", [0.95, 0.48, 1.05], [0.16, 0.18, 1.45], undefined, { metalness: 0.6 });
    addPart(g, _LP_BOX, "#d97706", [0, 0.66, 1.85], [2.75, 0.96, 0.24], [0.18, 0, 0], { roughness: 0.45, metalness: 0.45 });
  } else if (
    lid.includes("bus") || lid.includes("van") || lid.includes("truck") || lid.includes("ambulance") || lid.includes("fire-engine")
  ) {
    const isFire = lid.includes("fire");
    const isAmb = lid.includes("ambulance");
    const col = isFire ? "#dc2626" : "#fffaf0";
    addVehicleWheels(g, 0.94, [-1.42, 1.38], 0.38, 0.32);
    addPart(g, _LP_BOX, "#1e293b", [0, 0.38, 0], [1.88, 0.22, 4.35]);
    addPart(g, _LP_BOX, col, [0, 1.05, 0], [1.96, 1.26, 4.32], undefined, { roughness: 0.36, metalness: 0.28, surface: "car_paint" });
    if (isAmb || isFire) {
      addPart(g, _LP_BOX, isAmb ? "#dc2626" : "#facc15", [0, 0.72, 0], [2.00, 0.20, 4.34], undefined, { roughness: 0.36, metalness: 0.28, surface: "car_paint" });
    } else {
      addPart(g, _LP_BOX, "#ce1126", [0, 0.80, 0], [2.00, 0.08, 4.34], undefined, { roughness: 0.36, metalness: 0.24 });
      addPart(g, _LP_BOX, "#fcd116", [0, 0.72, 0], [2.00, 0.08, 4.34], undefined, { roughness: 0.36, metalness: 0.24 });
      addPart(g, _LP_BOX, "#006b3f", [0, 0.64, 0], [2.00, 0.08, 4.34], undefined, { roughness: 0.36, metalness: 0.24 });
    }
    addPart(g, _LP_BOX, "#0f1e33", [0, 1.24, 2.12], [1.72, 0.48, 0.14], [-0.20, 0, 0], { roughness: 0.14, metalness: 0.7 });
    addPart(g, _LP_BOX, "#0f1e33", [0, 1.22, 0.08], [1.99, 0.42, 3.65], undefined, { roughness: 0.14, metalness: 0.7 });
    if (isAmb || isFire) {
      addPart(g, _LP_BOX, "#ef4444", [-0.36, 1.78, 1.45], [0.46, 0.16, 0.24], undefined, { emissive: "#ef4444", ei: 1.5 });
      addPart(g, _LP_BOX, "#3b82f6", [0.36, 1.78, 1.45], [0.46, 0.16, 0.24], undefined, { emissive: "#3b82f6", ei: 1.5 });
    }
    addPart(g, _LP_BOX, "#fef08a", [-0.66, 0.62, 2.18], [0.36, 0.18, 0.08], undefined, { emissive: "#fef08a", ei: 1.2 });
    addPart(g, _LP_BOX, "#fef08a", [0.66, 0.62, 2.18], [0.36, 0.18, 0.08], undefined, { emissive: "#fef08a", ei: 1.2 });
  } else if (lid.includes("boat") || lid.includes("dinghy")) {
    addPart(g, _LP_BOX, "#9a3412", [0, 0.34, 0], [1.55, 0.52, 3.6], undefined, { surface: "wood_walnut" });
    addPart(g, _LP_CONE4, "#9a3412", [0, 0.38, 2.15], [1.45, 0.92, 0.52], [Math.PI / 2, 0, 0], { surface: "wood_walnut" });
    addPart(g, _LP_BOX, "#f8fafc", [0, 0.80, -0.35], [1.12, 0.52, 1.38], undefined, { roughness: 0.42, surface: "car_paint" });
    addPart(g, _LP_BOX, "#0f1e33", [0, 0.86, 0.35], [0.96, 0.28, 0.08], undefined, { roughness: 0.14, metalness: 0.7 });
  } else if (lid.includes("helicopter")) {
    addPart(g, _LP_BOX, "#334155", [-0.55, 0.08, 0.1], [0.1, 0.1, 2.2], undefined, { metalness: 0.55 });
    addPart(g, _LP_BOX, "#334155", [0.55, 0.08, 0.1], [0.1, 0.1, 2.2], undefined, { metalness: 0.55 });
    addPart(g, _LP_BOX, "#475569", [-0.45, 0.28, 0.45], [0.08, 0.36, 0.08], [0, 0, -0.25], { metalness: 0.55 });
    addPart(g, _LP_BOX, "#475569", [0.45, 0.28, 0.45], [0.08, 0.36, 0.08], [0, 0, 0.25], { metalness: 0.55 });
    addPart(g, _LP_BOX, "#475569", [-0.45, 0.28, -0.35], [0.08, 0.36, 0.08], [0, 0, -0.25], { metalness: 0.55 });
    addPart(g, _LP_BOX, "#475569", [0.45, 0.28, -0.35], [0.08, 0.36, 0.08], [0, 0, 0.25], { metalness: 0.55 });
    addPart(g, _LP_BOX, "#1e293b", [0, 0.78, 0.2], [1.28, 0.88, 2.15], undefined, { roughness: 0.34, metalness: 0.38, surface: "car_paint" });
    addPart(g, _LP_BOX, "#f59e0b", [0, 0.74, 0.2], [1.32, 0.16, 2.17], undefined, { roughness: 0.34, metalness: 0.25, surface: "car_paint" });
    addPart(g, _LP_BOX, "#38bdf8", [0, 0.84, 1.05], [1.12, 0.56, 0.72], [0.22, 0, 0], { roughness: 0.14, metalness: 0.7 });
    addPart(g, _LP_BOX, "#1e293b", [0, 0.86, -1.55], [0.36, 0.34, 1.85], undefined, { roughness: 0.36, metalness: 0.38, surface: "car_paint" });
    addPart(g, _LP_BOX, "#f59e0b", [0, 1.18, -2.35], [0.12, 0.72, 0.44], [-0.25, 0, 0]);
    addPart(g, _LP_CYL10, "#64748b", [0, 1.32, 0.15], [0.22, 0.28, 0.22], undefined, { metalness: 0.65 });
    addPart(g, _LP_BOX, "#0f172a", [0, 1.44, 0.15], [3.8, 0.05, 0.22], undefined, { metalness: 0.55 });
    addPart(g, _LP_BOX, "#0f172a", [0, 1.44, 0.15], [0.22, 0.05, 3.8], undefined, { metalness: 0.55 });
  } else if (lid.includes("airliner") || lid.includes("jet")) {
    addPart(g, _LP_CYL10, "#f8fafc", [0, 0.65, 0], [1.05, 5.1, 1.05], [Math.PI / 2, 0, 0], { roughness: 0.28, metalness: 0.35, surface: "car_paint" });
    addPart(g, _LP_CONE8, "#f8fafc", [0, 0.65, 2.92], [1.02, 0.88, 1.02], [Math.PI / 2, 0, 0], { roughness: 0.28, metalness: 0.35, surface: "car_paint" });
    addPart(g, _LP_BOX, "#cbd5e1", [0, 0.60, 0.18], [4.9, 0.12, 1.10], undefined, { roughness: 0.32, metalness: 0.42 });
    addPart(g, _LP_BOX, "#0284c7", [0, 1.36, -2.2], [0.14, 1.02, 0.85], undefined, { roughness: 0.32, metalness: 0.30, surface: "car_paint" });
    addPart(g, _LP_BOX, "#cbd5e1", [0, 0.78, -2.3], [1.85, 0.08, 0.48], undefined, { roughness: 0.32, metalness: 0.42 });
    addPart(g, _LP_CYL10, "#475569", [-1.2, 0.42, 0.42], [0.34, 0.72, 0.34], [Math.PI / 2, 0, 0], { metalness: 0.55 });
    addPart(g, _LP_CYL10, "#475569", [1.2, 0.42, 0.42], [0.34, 0.72, 0.34], [Math.PI / 2, 0, 0], { metalness: 0.55 });
  } else if (lid.includes("tower")) {
    addPart(g, _LP_CYL_TAPER, "#f8fafc", [0, 2.2, 0], [1.35, 4.4, 1.35]);
    addPart(g, _LP_CYL10, "#38bdf8", [0, 4.65, 0], [1.65, 0.62, 1.65], undefined, { roughness: 0.16, metalness: 0.7 });
    addPart(g, _LP_CONE8, "#1e293b", [0, 5.25, 0], [1.82, 0.68, 1.82]);
  } else {
    addPart(g, _LP_BOX, "#cbbca5", [0, 1.40, 0], [2.85, 2.75, 2.15]);
    addPart(g, _LP_BOX, "#a8987f", [0, 1.38, 0], [2.94, 0.12, 2.24]);
    addPart(g, _LP_PRISM, "#9a3412", [0, 3.20, 0], [3.06, 0.86, 2.38]);
    addPart(g, _LP_BOX, "#1e293b", [0, 0.56, 1.09], [0.68, 0.92, 0.06]);
    addWindowRow(g, 1.98, 1.09, [-0.82, 0, 0.82], 0.44, 0.48, "#1e3a5f");
    addWindowRow(g, 1.98, -1.09, [-0.82, 0, 0.82], 0.44, 0.48, "#1e3a5f");
    addWindowRow(g, 1.98, 1.44, [-0.48, 0.48], 0.44, 0.48, "#1e3a5f", "#334155", "x");
    addWindowRow(g, 1.98, -1.44, [-0.48, 0.48], 0.44, 0.48, "#1e3a5f", "#334155", "x");
  }
  return normalizePolyforkRoot(id, g);
}

export function loadPolyforkTemplate(id: string): Promise<PolyforkTemplate | null> {
  if (!id) return Promise.resolve(null);
  if (!_resolvedTemplates.has(id)) {_resolvedTemplates.set(id, buildLowPolyProceduralTemplate(id));}
  return Promise.resolve(_resolvedTemplates.get(id) || null);
}

export function usePolyforkTemplate(id: string): PolyforkTemplate | null {
  return useMemo(() => {
    if (!id) return null;
    if (!_resolvedTemplates.has(id)) {_resolvedTemplates.set(id, buildLowPolyProceduralTemplate(id));}
    return _resolvedTemplates.get(id) || null;
  }, [id]);
}

export interface PolyforkModelProps {
  id: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  fitHeight?: number;
  fitLength?: number;
  fitWidth?: number;
  fitBox?: [number, number, number];
  rotationY?: number;
  tint?: string;
  tintColor?: string;
  tintStrength?: number;
  nightGlow?: number;
  fallback?: React.ReactNode;
}

export const PolyforkModel = memo(function PolyforkModel({
  id,
  position,
  rotation,
  rotationY,
  scale,
  fitHeight,
  fitLength,
  fitWidth,
  fitBox,
  tint,
  tintColor: tintColorProp,
  tintStrength = 0.18,
  nightGlow = 0,
  fallback = null,
}: PolyforkModelProps) {
  const resolvedRotation: [number, number, number] | undefined = rotation || (rotationY !== undefined ? [0, rotationY, 0] : undefined);
  const tpl = usePolyforkTemplate(id);
  const resolvedTint = tint || tintColorProp;
  const { instance, ownedMaterials } = useMemo(() => {
    if (!tpl) return { instance: null, ownedMaterials: [] as THREE.Material[] };
    const clone = tpl.scene.clone(true);
    const owned: THREE.Material[] = [];
    const needsMatClone = Boolean(resolvedTint) || nightGlow > 0.001;
    if (needsMatClone) {
      const tintColor = resolvedTint ? new THREE.Color(resolvedTint) : null;
      const clonedMats = new Map<string, THREE.Material>();
      clone.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        if (mesh.userData?.isArchitecturalWindow) return;
        const isWin = Boolean(mesh.userData?.isWindow);
        const mapOne = (m: THREE.Material) => {
          const std = m as THREE.MeshStandardMaterial;
          const isGlass = isWin || (std.roughness !== undefined && std.roughness <= 0.25 && (std.metalness || 0) >= 0.5);
          const cacheKey = `${m.uuid}_${isGlass ? "g" : "s"}`;
          if (clonedMats.has(cacheKey)) return clonedMats.get(cacheKey)!;
          const next = m.clone() as THREE.MeshStandardMaterial;
          if (tintColor && next.color && !isGlass) {next.color.lerp(tintColor, tintStrength);}
          if (nightGlow > 0.001 && isGlass) {
            next.color.set("#d9a254");
            next.emissive.set("#d97706");
            next.emissiveIntensity = Math.max(next.emissiveIntensity || 0, Math.min(0.45, nightGlow * 1.4));
          }
          clonedMats.set(cacheKey, next);
          owned.push(next);
          return next;
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(mapOne) : mapOne(mesh.material);
      });
    }
    return { instance: clone, ownedMaterials: owned };
  }, [tpl, resolvedTint, tintStrength, nightGlow]);

  useEffect(() => {
    return () => {
      for (let i = 0; i < ownedMaterials.length; i++) {
        ownedMaterials[i].dispose();
      }
    };
  }, [ownedMaterials]);

  const computedScale = useMemo<[number, number, number]>(() => {
    if (!tpl) return [1, 1, 1];
    const sz = tpl.size;
    let sx = 1;
    let sy = 1;
    let szScale = 1;
    if (fitBox) {
      sx = fitBox[0] / sz.x;
      sy = fitBox[1] / sz.y;
      szScale = fitBox[2] / sz.z;
    } else if (fitHeight) {
      const u = fitHeight / sz.y;
      sx = sy = szScale = u;
    } else if (fitLength) {
      const u = fitLength / Math.max(sz.z, sz.x);
      sx = sy = szScale = u;
    } else if (fitWidth) {
      const u = fitWidth / sz.x;
      sx = sy = szScale = u;
    }
    if (Array.isArray(scale)) {
      sx *= scale[0];
      sy *= scale[1];
      szScale *= scale[2];
    } else if (typeof scale === "number") {
      sx *= scale;
      sy *= scale;
      szScale *= scale;
    }
    return [sx, sy, szScale];
  }, [tpl, fitBox, fitHeight, fitLength, fitWidth, scale]);

  if (!instance) return fallback ? <group position={position}>{fallback}</group> : null;
  return (<group position={position} rotation={resolvedRotation} scale={computedScale}> <primitive object={instance} /> </group>);
});
