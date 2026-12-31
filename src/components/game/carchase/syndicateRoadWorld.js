import * as THREE from "three";
import { applySafeStudioEnvironment } from "../../../lib/studioEnvironment";
import {
  PAL,
  asphaltSurfaceMaps,
  buildMapRooftopDetails3D,
  computeMapWorldAtmosphere,
  computeNightLightFactor,
  detectSoftwareWebGL,
  disposeOwnedSceneResources,
  pauseCityCanvas,
  releaseWebGLRenderer,
  resumeCityCanvas,
  sidewalkSurfaceMaps,
  turfSurfaceMaps,
  windowFacadeMat,
} from "../minigames/miniGameMapWorld";
import { softBeamTexture, softPoolTexture, toonRamp, updateFacadeLighting } from "../../three/pixel";
import { buildCrewDriver3D } from "./crewDriverModel";
import { computeDriverGameplayMods } from "./syndicateRoadData";
import {
  configureVanillaAAARenderer,
  configureVanillaPCSSLight,
  createVanillaAAADecorBundle,
  createVanillaAAAPostPipeline,
} from "../../../engine/aaa";
import {
  applyVehicleCrush,
  computeSurfaceType,
  createDamageState,
  getVehicleMass,
  resolveCircleStaticCollision,
  resolveDualCircleVehicleCollision,
  resolveSegmentBarricadeCollision,
  stepVehicleBodyDynamics,
  wrapAngle,
} from "./vehiclePhysics";
import {
  CAM_OFF_X,
  CAM_OFF_Y,
  CAM_OFF_Z,
  CHUNK_SIZE,
  CIVILIAN_SPECS,
  HALF_ROAD,
  POLICE_TIER_SPECS,
  ROAD_W,
  computeChaseDirtyReward,
  createFieldTileTexture,
  createNeonSignTexture,
  createRoadTileTexture,
  hash2D,
  isOpenFieldChunk,
} from "./roadWorldConfig";
import {
  resolveWorldStaticCollisionsFast,
  spawnTrafficPose,
  stepCivilianTraffic,
  stepPoliceChaseAI,
} from "./chaseAI";
const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _colC = new THREE.Color();
const _colFlash = new THREE.Color("#dbeafe");
const _staticHitBuf = { impact: 0, nx: 0, nz: 0, contactX: 0, contactZ: 0, localDir: { x: 0, z: 0 }, kind: "building" };
function createSharedAssets() {
  const ramp = toonRamp();
  const roadTex = createRoadTileTexture();
  const fieldTex = createFieldTileTexture();
  const poolTex = softPoolTexture();
  const beamTex = softBeamTexture();
  const sidewalkMaps = sidewalkSurfaceMaps();
  const turfMaps = turfSurfaceMaps();
  const asphaltMaps = asphaltSurfaceMaps();
  if (sidewalkMaps?.map) {sidewalkMaps.map.repeat.set(3, 3);}
  if (turfMaps?.map) {turfMaps.map.repeat.set(2, 2);}
  const quadSize = (CHUNK_SIZE - ROAD_W) * 0.5;
  const geos = {
    chunkPlane: new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE),
    sidewalkSlab: new THREE.BoxGeometry(quadSize - 0.3, 0.18, quadSize - 0.3),
    turfBed: new THREE.BoxGeometry(quadSize - 2.6, 0.22, 2.2),
    shadowPlane: new THREE.PlaneGeometry(1, 1),
    lightPool: new THREE.PlaneGeometry(5.6, 5.6),
    headlightBeam: new THREE.PlaneGeometry(3.4, 7.2),
    wheel: new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12),
    hubcap: new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10),
    wheelSpoke: new THREE.BoxGeometry(0.32, 0.06, 0.32),
    lampPole: new THREE.BoxGeometry(0.2, 4.6, 0.2),
    lampArm: new THREE.BoxGeometry(1.15, 0.14, 0.14),
    lampHead: new THREE.BoxGeometry(0.46, 0.2, 0.34),
    treeTrunkSeg: new THREE.CylinderGeometry(0.14, 0.19, 1.35, 7),
    palmFrond: new THREE.BoxGeometry(0.42, 0.06, 2.25),
    coconut: new THREE.SphereGeometry(0.16, 6, 5),
    treeTrunk: new THREE.CylinderGeometry(0.18, 0.28, 2.6, 7),
    treeCrown: new THREE.DodecahedronGeometry(1.38, 1),
    treeCrownSmall: new THREE.DodecahedronGeometry(0.95, 1),
    crate: new THREE.BoxGeometry(1.05, 1.05, 1.05),
    hydrantBody: new THREE.CylinderGeometry(0.24, 0.28, 0.92, 8),
    hydrantCap: new THREE.SphereGeometry(0.24, 8, 6),
    cashStack: new THREE.BoxGeometry(0.95, 0.42, 0.58),
    cashBand: new THREE.BoxGeometry(0.24, 0.45, 0.61),
    lootCrate: new THREE.BoxGeometry(1.15, 0.85, 0.95),
    particleBox: new THREE.BoxGeometry(0.45, 0.45, 0.45),
    skidMark: new THREE.PlaneGeometry(0.36, 1.18),
    hijackRing: new THREE.RingGeometry(2.35, 2.85, 32),
    bustedRing: new THREE.RingGeometry(2.15, 2.65, 32),
    barricadeBoard: new THREE.BoxGeometry(3.6, 0.65, 0.24),
    barricadeLeg: new THREE.BoxGeometry(0.22, 1.05, 0.72),
    beaconBeam: new THREE.CylinderGeometry(2.2, 2.2, 18, 16, 1, true),
    heliCabin: new THREE.BoxGeometry(1.75, 1.25, 3.1),
    heliNose: new THREE.BoxGeometry(1.5, 0.9, 1.1),
    heliBoom: new THREE.BoxGeometry(0.38, 0.42, 3.3),
    heliFin: new THREE.BoxGeometry(0.16, 1.05, 0.72),
    heliSkid: new THREE.BoxGeometry(0.12, 0.1, 3.4),
    heliStrut: new THREE.BoxGeometry(0.1, 0.62, 0.12),
    heliBlade: new THREE.BoxGeometry(6.2, 0.07, 0.3),
    heliTailBlade: new THREE.BoxGeometry(0.08, 1.2, 0.2),
    heliSpotPool: new THREE.CircleGeometry(5.6, 28),
  };
  geos.chunkPlane.rotateX(-Math.PI / 2);
  geos.shadowPlane.rotateX(-Math.PI / 2);
  geos.lightPool.rotateX(-Math.PI / 2);
  geos.headlightBeam.rotateX(-Math.PI / 2);
  geos.wheel.rotateZ(Math.PI / 2);
  geos.hubcap.rotateZ(Math.PI / 2);
  geos.skidMark.rotateX(-Math.PI / 2);
  geos.hijackRing.rotateX(-Math.PI / 2);
  geos.bustedRing.rotateX(-Math.PI / 2);
  geos.heliSpotPool.rotateX(-Math.PI / 2);
  const neonSigns = [
    { label: "SPEAKEASY", color: "#f59e0b" },
    { label: "CASINO", color: "#ef4444" },
    { label: "CLUB NOIR", color: "#38bdf8" },
    { label: "SYNDICATE", color: "#fbbf24" },
    { label: "PAWN", color: "#10b981" },
  ].map((s) => {const tex = createNeonSignTexture(s.label, s.color); return new THREE.MeshStandardMaterial({map: tex, emissive: new THREE.Color(s.color), emissiveMap: tex, emissiveIntensity: 1.4, roughness: 0.35,});});
  const mats = {
    roadTile: new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.86, metalness: 0.08 }),
    fieldTile: new THREE.MeshStandardMaterial({ map: fieldTex, roughness: 0.94, metalness: 0.02 }),
    contactShadow: new THREE.MeshBasicMaterial({map: poolTex, color: "#000000", transparent: true, opacity: 0.52, depthWrite: false,}),
    lampPool: new THREE.MeshBasicMaterial({map: poolTex, color: "#fbbf24", transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending,}),
    headlightBeam: new THREE.MeshBasicMaterial({map: beamTex, color: "#fef3c7", transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending,}),
    sirenRedPool: new THREE.MeshBasicMaterial({map: poolTex, color: "#ff2438", transparent: true, opacity: 0.48, depthWrite: false, blending: THREE.AdditiveBlending,}),
    sirenBluePool: new THREE.MeshBasicMaterial({map: poolTex, color: "#38bdf8", transparent: true, opacity: 0.48, depthWrite: false, blending: THREE.AdditiveBlending,}),
    heliSpot: new THREE.MeshBasicMaterial({map: poolTex, color: "#e0f2fe", transparent: true, opacity: 0.46, depthWrite: false, blending: THREE.AdditiveBlending,}),
    darkTrim: new THREE.MeshStandardMaterial({ color: "#141821", roughness: 0.72, metalness: 0.35 }),
    chrome: new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.25, metalness: 0.88 }),
    tire: new THREE.MeshStandardMaterial({ color: "#111318", roughness: 0.92, metalness: 0.05 }),
    hubcap: new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.32, metalness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({color: "#1e293b", roughness: 0.16, metalness: 0.72, transparent: true, opacity: 0.56,}),
    headlight: new THREE.MeshStandardMaterial({color: "#fffbeb", emissive: "#fde68a", emissiveIntensity: 2.2,}),
    taillight: new THREE.MeshStandardMaterial({color: "#ef4444", emissive: "#dc2626", emissiveIntensity: 1.9,}),
    policeBlack: new THREE.MeshToonMaterial({ color: "#12161f", gradientMap: ramp }),
    policeWhite: new THREE.MeshToonMaterial({ color: "#e2e8f0", gradientMap: ramp }),
    policeNavy: new THREE.MeshToonMaterial({ color: "#1e3a5f", gradientMap: ramp }),
    swatArmor: new THREE.MeshToonMaterial({ color: "#1f2937", gradientMap: ramp }),
    fedBlack: new THREE.MeshToonMaterial({ color: "#090d16", gradientMap: ramp }),
    tankOlive: new THREE.MeshToonMaterial({ color: "#2b3629", gradientMap: ramp }),
    lampPole: new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.5, metalness: 0.6 }),
    lampBulb: new THREE.MeshStandardMaterial({color: "#fef3c7", emissive: "#f59e0b", emissiveIntensity: 2.6,}),
    crateWood: new THREE.MeshStandardMaterial({ color: "#784924", roughness: 0.85, metalness: 0.05 }),
    hydrantRed: new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.45, metalness: 0.35 }),
    cashGreen: new THREE.MeshStandardMaterial({color: "#16a34a", emissive: "#15803d", emissiveIntensity: 0.6, roughness: 0.4,}),
    cashGold: new THREE.MeshStandardMaterial({color: "#f59e0b", emissive: "#d97706", emissiveIntensity: 0.9, roughness: 0.28, metalness: 0.72,}),
    skidMark: new THREE.MeshBasicMaterial({color: "#050608", transparent: true, opacity: 0.52, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,}),
    hijackRing: new THREE.MeshBasicMaterial({color: "#fbbf24", transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false,}),
    bustedRing: new THREE.MeshBasicMaterial({color: "#ef4444", transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false,}),
    barricadeStripe: new THREE.MeshStandardMaterial({color: "#f59e0b", emissive: "#b45309", emissiveIntensity: 0.55, roughness: 0.5,}),
    beaconEmerald: new THREE.MeshBasicMaterial({color: "#10b981", transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false,}),
    smoke: new THREE.MeshStandardMaterial({ color: "#3f4654", roughness: 0.95, transparent: true, opacity: 0.78 }),
    driftSmoke: new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.95, transparent: true, opacity: 0.56 }),
    fieldDust: new THREE.MeshStandardMaterial({ color: "#a18a5c", roughness: 0.96, transparent: true, opacity: 0.62 }),
    fire: new THREE.MeshBasicMaterial({ color: "#fb923c", transparent: true, opacity: 0.9 }),
    fireCore: new THREE.MeshBasicMaterial({ color: "#fef08a", transparent: true, opacity: 0.95 }),
    debris: new THREE.MeshStandardMaterial({ color: "#92400e", roughness: 0.8 }),
    spark: new THREE.MeshBasicMaterial({ color: "#fde047" }),
    sidewalkSlab: new THREE.MeshStandardMaterial({color: "#dad1c1", map: sidewalkMaps?.map || null, roughness: 0.9, metalness: 0.04,}),
    turfBed: new THREE.MeshStandardMaterial({color: "#e6f2e8", map: turfMaps?.map || null, roughness: 0.92, metalness: 0.02,}),
    asphaltPatch: new THREE.MeshStandardMaterial({color: "#ffffff", map: asphaltMaps?.map || null, roughness: 0.88, metalness: 0.05,}),
    treeTrunk: new THREE.MeshStandardMaterial({ color: "#725038", roughness: 0.92 }),
    coconutMat: new THREE.MeshStandardMaterial({ color: "#4a2e1a", roughness: 0.85 }),
    palmFrond: new THREE.MeshStandardMaterial({ color: "#2f8f5b", roughness: 0.78 }),
    palmFrondLight: new THREE.MeshStandardMaterial({ color: "#46ad72", roughness: 0.78 }),
    treeLeaf: new THREE.MeshStandardMaterial({ color: PAL.grass || "#419e6e", roughness: 0.82 }),
    treeLeafDark: new THREE.MeshStandardMaterial({ color: "#2d7854", roughness: 0.85 }),
    storefrontBase: new THREE.MeshStandardMaterial({ color: "#242b38", roughness: 0.82, metalness: 0.14 }),
    parapetConcrete: new THREE.MeshStandardMaterial({ color: "#647080", roughness: 0.88, metalness: 0.08 }),
    terracottaRoof: new THREE.MeshStandardMaterial({ color: "#b85432", roughness: 0.78, metalness: 0.06 }),
    corrugatedMetal: new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.62, metalness: 0.42 }),
    awnings: [
      new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.72 }),
      new THREE.MeshStandardMaterial({ color: "#10b981", roughness: 0.72 }),
      new THREE.MeshStandardMaterial({ color: "#e11d48", roughness: 0.72 }),
      new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.72 }),
      new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.72 }),
    ],
    bldgPalettes: [
      new THREE.MeshStandardMaterial({ color: "#e6d7bd", roughness: 0.84, metalness: 0.05 }),
      new THREE.MeshStandardMaterial({ color: "#d7b58e", roughness: 0.85, metalness: 0.05 }),
      new THREE.MeshStandardMaterial({ color: "#c98b6c", roughness: 0.84, metalness: 0.06 }),
      new THREE.MeshStandardMaterial({ color: "#9eb3c2", roughness: 0.78, metalness: 0.12 }),
      new THREE.MeshStandardMaterial({ color: "#b6cbbd", roughness: 0.82, metalness: 0.06 }),
      new THREE.MeshStandardMaterial({ color: "#cbbba3", roughness: 0.83, metalness: 0.06 }),
    ],
    empireFacadeWarm: windowFacadeMat("srw_empire_facade_warm", {cols: 6, rows: 2, warmBias: 0.78, litRatio: 0.56, seed: 11,}),
    empireFacadeCool: windowFacadeMat("srw_empire_facade_cool", {cols: 6, rows: 2, warmBias: 0.35, coolBias: 0.55, litRatio: 0.52, seed: 29,}),
    windowLitWarm: new THREE.MeshStandardMaterial({color: "#fde68a", emissive: "#f59e0b", emissiveIntensity: 1.0, roughness: 0.3,}),
    windowLitCool: new THREE.MeshStandardMaterial({color: "#bae6fd", emissive: "#38bdf8", emissiveIntensity: 0.85, roughness: 0.3,}),
    neonSigns,
  };
  const globalBorrowedMats = new Set([mats.empireFacadeWarm, mats.empireFacadeCool]);
  Object.values(mats).forEach((m) => {if (Array.isArray(m)) m.forEach((im) => (im.userData.sharedMaterial = true)); else if (m) m.userData.sharedMaterial = true;});
  return {
    geos,
    mats,
    roadTex,
    fieldTex,
    disposeAll() {
      Object.values(geos).forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => {if (!m || globalBorrowedMats.has(m)) return; if (Array.isArray(m)) m.forEach((im) => { im.map?.dispose?.(); im.dispose(); }); else m.dispose();});
      roadTex.dispose();
      fieldTex.dispose();
    },
  };
}
function buildChaseVehicleMesh(assets, spec, options = {}) {
  const { isPolice = false, policeTier = "patrol" } = options;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const shell = new THREE.Group();
  bodyGroup.add(shell);
  root.add(bodyGroup);
  const w = spec.width || 1.88;
  const l = spec.length || 3.75;
  const h = spec.height || 1.15;
  const style = spec.style || "coupe";
  const nameLower = String(spec.name || "").toLowerCase();
  const isTank = policeTier === "tank";
  const isSwat = policeTier === "swat";
  const isFed = policeTier === "federal";
  const isVan = !isPolice && (nameLower.includes("trotro") || nameLower.includes("minibus"));
  const isPickup = !isPolice && nameLower.includes("pickup");
  const isTaxi = !isPolice && nameLower.includes("taxi");
  const ownedGeos = [];
  const ownedMats = [];
  const tGeo = (g) => { ownedGeos.push(g); return g; };
  const tMat = (m) => { ownedMats.push(m); return m; };
  const shadow = new THREE.Mesh(assets.geos.shadowPlane, assets.mats.contactShadow);
  shadow.position.y = 0.03;
  shadow.scale.set(w * 1.48, l * 1.32, 1);
  root.add(shadow);
  const primaryMat = isPolice
    ? isTank ? assets.mats.tankOlive : isSwat ? assets.mats.swatArmor : isFed ? assets.mats.fedBlack : policeTier === "interceptor" ? assets.mats.policeNavy : assets.mats.policeBlack
    : tMat(new THREE.MeshStandardMaterial({color: spec.bodyColor || "#1f2937", roughness: style === "supercar" ? 0.24 : 0.38, metalness: style === "supercar" ? 0.52 : 0.28,}));
  const roofMat = isPolice
    ? policeTier === "patrol" ? assets.mats.policeWhite : isTank ? assets.mats.darkTrim : assets.mats.policeNavy
    : tMat(new THREE.MeshStandardMaterial({color: spec.roofColor || "#111827", roughness: 0.42, metalness: 0.22,}));
  const accentMat = isPolice ? assets.mats.policeWhite : tMat(new THREE.MeshStandardMaterial({color: spec.accentColor || "#f59e0b", roughness: 0.35, metalness: 0.32,}));
  const brakeLightMat = tMat(new THREE.MeshStandardMaterial({color: "#ef4444", emissive: "#dc2626", emissiveIntensity: 1.5, roughness: 0.25,}));
  const skirt = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w * 0.96, 0.16, l * 0.96)), assets.mats.darkTrim);
  skirt.position.y = 0.28;
  shell.add(skirt);
  const chassisH = isTank ? h * 0.56 : isVan || isSwat ? h * 0.48 : h * 0.44;
  const chassisY = 0.34 + chassisH * 0.5;
  const chassisGeo = tGeo(new THREE.BoxGeometry(w, chassisH, l * 0.94, 2, 2, 3));
  const chassis = new THREE.Mesh(chassisGeo, primaryMat);
  chassis.position.y = chassisY;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  chassis.userData.origPositions = new Float32Array(chassisGeo.attributes.position.array);
  shell.add(chassis);
  const parts = {};
  const trackPart = (key, mesh) => {
    mesh.userData.orig = { px: mesh.position.x, py: mesh.position.y, pz: mesh.position.z };
    parts[key] = mesh;
    return mesh;
  };
  if (!isTank) {
    const fenderGeo = tGeo(new THREE.BoxGeometry(0.16, chassisH * 0.62, 0.96));
    [[-w * 0.5 - 0.02, -l * 0.31], [w * 0.5 + 0.02, -l * 0.31], [-w * 0.5 - 0.02, l * 0.31], [w * 0.5 + 0.02, l * 0.31],].forEach(([fx, fz]) => {
      const f = new THREE.Mesh(fenderGeo, assets.mats.darkTrim);
      f.position.set(fx, 0.44, fz);
      shell.add(f);
    });
  }
  const grille = trackPart("grille", new THREE.Mesh(tGeo(new THREE.BoxGeometry(w * 0.56, chassisH * 0.46, 0.08)), style === "supercar" || isPolice ? assets.mats.darkTrim : assets.mats.chrome));
  grille.position.set(0, chassisY - 0.04, -l * 0.48);
  grille.userData.orig = { px: grille.position.x, py: grille.position.y, pz: grille.position.z };
  shell.add(grille);
  if (isPolice && policeTier === "patrol") {
    const doors = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w + 0.05, chassisH * 0.88, l * 0.42)), assets.mats.policeWhite);
    doors.position.set(0, chassisY, 0.04);
    shell.add(doors);
  } else if (isVan) {
    const band = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w + 0.05, 0.16, l * 0.93)), accentMat);
    band.position.set(0, chassisY + 0.02, 0);
    shell.add(band);
  } else if (isTaxi) {
    const band = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w + 0.05, 0.13, l * 0.72)), assets.mats.darkTrim);
    band.position.set(0, chassisY + 0.06, 0);
    shell.add(band);
  } else if (!isPolice && (style === "coupe" || style === "muscle" || style === "supercar")) {
    const stripeGeo = tGeo(new THREE.BoxGeometry(0.15, 0.03, l * 0.9));
    const s1 = new THREE.Mesh(stripeGeo, accentMat);
    s1.position.set(-0.22, 0.34 + chassisH + 0.015, 0);
    const s2 = new THREE.Mesh(stripeGeo, accentMat);
    s2.position.set(0.22, 0.34 + chassisH + 0.015, 0);
    shell.add(s1, s2);
    if (style === "muscle" || style === "supercar") {
      const scoop = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.54, 0.12, 0.78)), assets.mats.darkTrim);
      scoop.position.set(0, 0.34 + chassisH + 0.06, -l * 0.24);
      shell.add(scoop);
    }
  }
  const cabinBaseY = 0.34 + chassisH;
  const isBoxy = style === "armored" || style === "suv" || isSwat || isFed || isVan;
  const cabinW = w * (isVan || isSwat ? 0.9 : 0.84);
  const cabinH = isTank ? 0.68 : isVan || isSwat ? h * 0.56 : isBoxy ? h * 0.5 : h * 0.44;
  const cabinL = isTank ? l * 0.44 : isPickup ? l * 0.38 : isVan || isSwat ? l * 0.78 : isBoxy ? l * 0.62 : l * 0.48;
  const cabinZ = isTank ? 0.12 : isPickup ? -l * 0.1 : isVan || isSwat ? 0.08 : 0.14;
  if (isTank) {
    const turret = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w * 0.7, 0.74, l * 0.46)), assets.mats.tankOlive);
    turret.position.set(0, cabinBaseY + 0.36, 0.1);
    turret.castShadow = true;
    const hatch = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.16, 8)), assets.mats.darkTrim);
    hatch.position.set(0.22, cabinBaseY + 0.78, 0.18);
    const barrel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.13, 0.18, 3.4, 8)), assets.mats.darkTrim);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, cabinBaseY + 0.42, -l * 0.5);
    barrel.castShadow = true;
    shell.add(turret, hatch, barrel);
  } else if (spec.openTop && !isPolice) {
    const windshield = new THREE.Mesh(tGeo(new THREE.BoxGeometry(cabinW, cabinH * 0.82, 0.1)), assets.mats.glass);
    windshield.position.set(0, cabinBaseY + cabinH * 0.36, cabinZ - cabinL * 0.46);
    windshield.rotation.x = -0.38;
    const wsFrame = new THREE.Mesh(tGeo(new THREE.BoxGeometry(cabinW + 0.08, 0.08, 0.12)), assets.mats.chrome);
    wsFrame.position.set(0, cabinBaseY + cabinH * 0.74, cabinZ - cabinL * 0.38);
    const rollbar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(cabinW * 0.92, 0.1, 0.12)), assets.mats.chrome);
    rollbar.position.set(0, cabinBaseY + cabinH * 0.78, cabinZ + cabinL * 0.42);
    const cockpitFloor = new THREE.Mesh(tGeo(new THREE.BoxGeometry(cabinW * 0.88, 0.08, cabinL * 0.86)), assets.mats.darkTrim);
    cockpitFloor.position.set(0, cabinBaseY + 0.02, cabinZ);
    shell.add(windshield, wsFrame, rollbar, cockpitFloor);
  } else {
    const glassWrap = new THREE.Mesh(tGeo(new THREE.BoxGeometry(cabinW, cabinH * 0.78, cabinL)), assets.mats.glass);
    glassWrap.position.set(0, cabinBaseY + cabinH * 0.4, cabinZ);
    const roofCap = new THREE.Mesh(tGeo(new THREE.BoxGeometry(cabinW * 0.98, 0.14, cabinL * 0.96)), roofMat);
    roofCap.position.set(0, cabinBaseY + cabinH * 0.84, cabinZ);
    roofCap.castShadow = true;
    trackPart("roofCap", roofCap);
    const pillarGeo = tGeo(new THREE.BoxGeometry(0.11, cabinH * 0.82, 0.11));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(pillarGeo, roofMat);
      p.position.set(px * cabinW * 0.45, cabinBaseY + cabinH * 0.4, cabinZ + pz * cabinL * 0.45);
      shell.add(p);
    });
    shell.add(glassWrap, roofCap);
    if (isTaxi) {
      const taxiSign = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.62, 0.22, 0.28)), assets.mats.headlight);
      taxiSign.position.set(0, cabinBaseY + cabinH * 0.98, cabinZ - 0.05);
      trackPart("taxiSign", taxiSign);
      shell.add(taxiSign);
    } else if (isVan) {
      const rack = new THREE.Mesh(tGeo(new THREE.BoxGeometry(cabinW * 0.84, 0.12, cabinL * 0.72)), assets.mats.chrome);
      rack.position.set(0, cabinBaseY + cabinH * 0.96, cabinZ + 0.05);
      shell.add(rack);
    } else if (isPickup) {
      const bedFloor = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w * 0.84, 0.08, l * 0.36)), assets.mats.darkTrim);
      bedFloor.position.set(0, cabinBaseY + 0.02, l * 0.28);
      const roll = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w * 0.8, 0.46, 0.1)), assets.mats.chrome);
      roll.position.set(0, cabinBaseY + 0.24, l * 0.11);
      shell.add(bedFloor, roll);
    }
  }
  if (!isTank) {
    const mirGeo = tGeo(new THREE.BoxGeometry(0.18, 0.12, 0.14));
    const mL = new THREE.Mesh(mirGeo, primaryMat);
    mL.position.set(-w * 0.54, cabinBaseY + 0.14, cabinZ - cabinL * 0.34);
    const mR = new THREE.Mesh(mirGeo, primaryMat);
    mR.position.set(w * 0.54, cabinBaseY + 0.14, cabinZ - cabinL * 0.34);
    trackPart("mL", mL);
    trackPart("mR", mR);
    shell.add(mL, mR);
  }
  const driverSeat = new THREE.Group();
  driverSeat.position.set(-w * 0.14, cabinBaseY - 0.06, cabinZ + 0.04);
  bodyGroup.add(driverSeat);
  const bumperMat = style === "armored" || isSwat || isTank ? assets.mats.chrome : assets.mats.darkTrim;
  const fBump = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w * 1.02, 0.22, 0.22)), bumperMat);
  fBump.position.set(0, 0.38, -l * 0.49 - 0.05);
  const rBump = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w * 0.98, 0.2, 0.2)), assets.mats.darkTrim);
  rBump.position.set(0, 0.38, l * 0.49 + 0.05);
  trackPart("fBump", fBump);
  trackPart("rBump", rBump);
  shell.add(fBump, rBump);
  if (style === "supercar" || style === "muscle" || policeTier === "interceptor") {
    const wing = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w * 0.98, 0.09, 0.32)), isPolice ? assets.mats.policeBlack : accentMat);
    wing.position.set(0, cabinBaseY + 0.28, l * 0.46 - 0.18);
    trackPart("wing", wing);
    const stGeo = tGeo(new THREE.BoxGeometry(0.08, 0.28, 0.14));
    const stL = new THREE.Mesh(stGeo, assets.mats.darkTrim);
    stL.position.set(-w * 0.32, cabinBaseY + 0.14, l * 0.46 - 0.18);
    const stR = new THREE.Mesh(stGeo, assets.mats.darkTrim);
    stR.position.set(w * 0.32, cabinBaseY + 0.14, l * 0.46 - 0.18);
    shell.add(wing, stL, stR);
  }
  if (style === "armored" || isSwat || isFed || isTank || policeTier === "patrol") {
    const bullW = isPolice && policeTier === "patrol" ? w * 0.64 : w * 1.06;
    const bullH = isPolice && policeTier === "patrol" ? 0.36 : 0.46;
    const plow = new THREE.Mesh(tGeo(new THREE.BoxGeometry(bullW, bullH, 0.24)), isPolice ? assets.mats.darkTrim : accentMat);
    plow.position.set(0, 0.5, -l * 0.49 - 0.15);
    trackPart("plow", plow);
    shell.add(plow);
  }
  const lGeo = tGeo(new THREE.BoxGeometry(0.36, 0.17, 0.08));
  const hlL = new THREE.Mesh(lGeo, assets.mats.headlight);
  hlL.position.set(-w * 0.33, chassisY + 0.06, -l * 0.48 - 0.02);
  const hlR = new THREE.Mesh(lGeo, assets.mats.headlight);
  hlR.position.set(w * 0.33, chassisY + 0.06, -l * 0.48 - 0.02);
  const tlL = new THREE.Mesh(lGeo, brakeLightMat);
  tlL.position.set(-w * 0.33, chassisY + 0.06, l * 0.48 + 0.02);
  const tlR = new THREE.Mesh(lGeo, brakeLightMat);
  tlR.position.set(w * 0.33, chassisY + 0.06, l * 0.48 + 0.02);
  trackPart("hlL", hlL);
  trackPart("hlR", hlR);
  trackPart("tlL", tlL);
  trackPart("tlR", tlR);
  shell.add(hlL, hlR, tlL, tlR);
  const headlightBeam = new THREE.Mesh(assets.geos.headlightBeam, assets.mats.headlightBeam);
  headlightBeam.position.set(0, 0.055, -l * 0.5 - 3.2);
  root.add(headlightBeam);
  const frontWheelGroups = [];
  const wheelSpinMeshes = [];
  if (isTank) {
    const treadGeo = tGeo(new THREE.BoxGeometry(0.44, 0.64, l * 0.98));
    const tL = new THREE.Mesh(treadGeo, assets.mats.tire);
    tL.position.set(-w * 0.52, 0.34, 0);
    const tR = new THREE.Mesh(treadGeo, assets.mats.tire);
    tR.position.set(w * 0.52, 0.34, 0);
    shell.add(tL, tR);
  } else {
    [{ x: -w * 0.5 - 0.03, z: -l * 0.31, front: true }, { x: w * 0.5 + 0.03, z: -l * 0.31, front: true }, { x: -w * 0.5 - 0.03, z: l * 0.31, front: false }, { x: w * 0.5 + 0.03, z: l * 0.31, front: false },].forEach((wo) => {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wo.x, 0.36, wo.z);
      const spinGrp = new THREE.Group();
      const tireMesh = new THREE.Mesh(assets.geos.wheel, assets.mats.tire);
      tireMesh.castShadow = true;
      const hubMesh = new THREE.Mesh(assets.geos.hubcap, assets.mats.hubcap);
      const spokeMesh = new THREE.Mesh(assets.geos.wheelSpoke, assets.mats.darkTrim);
      spinGrp.add(tireMesh, hubMesh, spokeMesh);
      steerPivot.add(spinGrp);
      root.add(steerPivot);
      if (wo.front) frontWheelGroups.push(steerPivot);
      wheelSpinMeshes.push(spinGrp);
    });
  }
  let sirenRedMat = null;
  let sirenBlueMat = null;
  let redPool = null;
  let bluePool = null;
  if (isPolice && !isTank) {
    const barY = cabinBaseY + cabinH * 0.96;
    const baseBar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(cabinW * 0.8, 0.13, 0.26)), assets.mats.darkTrim);
    baseBar.position.set(0, barY, cabinZ - 0.06);
    bodyGroup.add(baseBar);
    sirenRedMat = tMat(new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#ff1f1f", emissiveIntensity: 2.5 }));
    sirenBlueMat = tMat(new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: "#0ea5e9", emissiveIntensity: 0.3 }));
    const podGeo = tGeo(new THREE.BoxGeometry(cabinW * 0.34, 0.18, 0.24));
    const redPod = new THREE.Mesh(podGeo, sirenRedMat);
    redPod.position.set(-cabinW * 0.21, barY + 0.06, cabinZ - 0.06);
    const bluePod = new THREE.Mesh(podGeo, sirenBlueMat);
    bluePod.position.set(cabinW * 0.21, barY + 0.06, cabinZ - 0.06);
    bodyGroup.add(redPod, bluePod);
    redPool = new THREE.Mesh(assets.geos.lightPool, assets.mats.sirenRedPool);
    redPool.position.set(-1.1, 0.05, 0);
    bluePool = new THREE.Mesh(assets.geos.lightPool, assets.mats.sirenBluePool);
    bluePool.position.set(1.1, 0.05, 0);
    root.add(redPool, bluePool);
  }
  return {
    root,
    bodyGroup,
    shell,
    chassis,
    dims: { w, l, h, chassisH },
    parts,
    driverSeat,
    frontWheelGroups,
    wheelSpinMeshes,
    brakeLightMat,
    headlightBeam,
    sirenRedMat,
    sirenBlueMat,
    redPool,
    bluePool,
    primaryMat,
    ownsPrimaryMat: !isPolice,
    basePrimaryColor: !isPolice ? primaryMat.color.clone() : null,
    dispose() {ownedGeos.forEach((g) => g.dispose()); ownedMats.forEach((m) => m.dispose());},
  };
}
function buildHelicopterMesh(assets) {
  const root = new THREE.Group();
  const air = new THREE.Group();
  air.position.y = 11.5;
  root.add(air);
  const spotPool = new THREE.Mesh(assets.geos.heliSpotPool, assets.mats.heliSpot);
  spotPool.position.y = 0.08;
  root.add(spotPool);
  const cabin = new THREE.Mesh(assets.geos.heliCabin, assets.mats.policeNavy);
  cabin.castShadow = true;
  const noseGlass = new THREE.Mesh(assets.geos.heliNose, assets.mats.glass);
  noseGlass.position.set(0, -0.05, -1.72);
  const boom = new THREE.Mesh(assets.geos.heliBoom, assets.mats.policeBlack);
  boom.position.set(0, 0.16, 2.35);
  const fin = new THREE.Mesh(assets.geos.heliFin, assets.mats.policeWhite);
  fin.position.set(0, 0.45, 3.85);
  const skidL = new THREE.Mesh(assets.geos.heliSkid, assets.mats.darkTrim);
  skidL.position.set(-0.92, -0.92, -0.15);
  const skidR = new THREE.Mesh(assets.geos.heliSkid, assets.mats.darkTrim);
  skidR.position.set(0.92, -0.92, -0.15);
  air.add(cabin, noseGlass, boom, fin, skidL, skidR);
  [[-0.78, -0.8], [0.78, -0.8], [-0.78, 0.6], [0.78, 0.6]].forEach(([sx, sz]) => {
    const st = new THREE.Mesh(assets.geos.heliStrut, assets.mats.darkTrim);
    st.position.set(sx, -0.62, sz);
    air.add(st);
  });
  const mainRotor = new THREE.Group();
  mainRotor.position.y = 0.85;
  const b1 = new THREE.Mesh(assets.geos.heliBlade, assets.mats.darkTrim);
  const b2 = new THREE.Mesh(assets.geos.heliBlade, assets.mats.darkTrim);
  b2.rotation.y = Math.PI / 2;
  mainRotor.add(b1, b2);
  air.add(mainRotor);
  const tailRotor = new THREE.Mesh(assets.geos.heliTailBlade, assets.mats.policeWhite);
  tailRotor.position.set(0.24, 0.42, 3.85);
  air.add(tailRotor);
  return { root, air, spotPool, mainRotor, tailRotor };
}
export function createSyndicateRoadEngine({container, audio, player, config, getAtmosphere, onHudUpdate, onRunEnd, onSmuggleVictory, onHaptic,}) {
  pauseCityCanvas();
  const isSoftwareGl = detectSoftwareWebGL();
  const assets = createSharedAssets();
  const initAtmoRaw = getAtmosphere ? getAtmosphere() : { mapHour: 13.0, mapWeather: "clear" };
  const initAtmo = computeMapWorldAtmosphere(initAtmoRaw.mapHour, initAtmoRaw.mapWeather);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(initAtmo.fogHex);
  scene.fog = new THREE.FogExp2(initAtmo.fogHex, 0.0052);
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({antialias: !isSoftwareGl, powerPreference: "high-performance",});
  configureVanillaAAARenderer(renderer, { isSoftwareGl });
  renderer.toneMappingExposure = initAtmo.exposure;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);
  const onContextLost = (ev) => ev.preventDefault();
  renderer.domElement.addEventListener("webglcontextlost", onContextLost, false);
  const camera = new THREE.OrthographicCamera(-20, 20, 32, -32, 0.5, 240);
  camera.position.set(CAM_OFF_X, CAM_OFF_Y, CAM_OFF_Z);
  camera.lookAt(0, 0, 0);
  let postPipeline = null;
  const updateCameraSize = () => {
    const w = Math.max(1, container.clientWidth || 400);
    const h = Math.max(1, container.clientHeight || 700);
    const aspect = w / h;
    const halfW = aspect < 1 ? Math.max(16.8, 22.5 * aspect) : 23.0 * aspect;
    const halfH = halfW / aspect;
    camera.left = -halfW;
    camera.right = halfW;
    camera.top = halfH;
    camera.bottom = -halfH;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (postPipeline) postPipeline.setSize(w, h);
  };
  updateCameraSize();
  postPipeline = createVanillaAAAPostPipeline(
    renderer,
    scene,
    camera,
    Math.max(1, container.clientWidth || 400),
    Math.max(1, container.clientHeight || 700),
    { isSoftwareGl, isMobile }
  );
  const studioEnv = applySafeStudioEnvironment(renderer, scene, { disabled: isSoftwareGl });
  const hemiLight = new THREE.HemisphereLight(initAtmo.hemiSkyHex, initAtmo.hemiGroundHex, initAtmo.hemiIntensity);
  scene.add(hemiLight);
  const keyLight = new THREE.DirectionalLight(initAtmo.sunHex, initAtmo.sunIntensity * 1.45);
  keyLight.position.set(34, 52, 26);
  configureVanillaPCSSLight(keyLight, { isSoftwareGl, mapSize: 1024 });
  keyLight.shadow.camera.near = 10;
  keyLight.shadow.camera.far = 140;
  keyLight.shadow.camera.left = -48;
  keyLight.shadow.camera.right = 48;
  keyLight.shadow.camera.top = 48;
  keyLight.shadow.camera.bottom = -48;
  scene.add(keyLight);
  scene.add(keyLight.target);
  const rimLight = new THREE.DirectionalLight("#7aa6e0", 0.36);
  rimLight.position.set(-28, 24, -30);
  scene.add(rimLight);
  const worldGroup = new THREE.Group();
  const dynamicGroup = new THREE.Group();
  const fxGroup = new THREE.Group();
  scene.add(worldGroup, dynamicGroup, fxGroup);
  const aaaDecor = createVanillaAAADecorBundle({
    treeSpots: [
      [-14.5, 0, -14.5, 1.35],
      [14.5, 0, -14.5, 1.3],
      [-14.5, 0, 14.5, 1.4],
      [14.5, 0, 14.5, 1.32],
    ],
    boulderSpots: [
      [-16.2, 0, -11.0, 0.95],
      [16.2, 0, 11.0, 0.9],
      [-11.0, 0, 16.2, 0.85],
      [11.0, 0, -16.2, 0.92],
    ],
    lanternSpots: [
      [-11.2, 0, -11.2],
      [11.2, 0, -11.2],
      [-11.2, 0, 11.2],
      [11.2, 0, 11.2],
    ],
    beamSpots: [
      [-8.5, 6.2, -8.5, 2.8, 12.5],
      [9.5, 6.2, 9.5, 2.6, 12.0],
    ],
    waterPoolSpots: [
      [-12.8, 0.05, 11.2, 2.0],
      [12.8, 0.05, -11.2, 2.0],
    ],
    deckSpots: [
      [-13.4, 0, -13.2, 0.82],
      [13.4, 0, 13.2, 0.82],
    ],
    mistBounds: [0, 0.4, 0, 18, 4.5, 18],
    beamColor: "#fde68a",
    lanternColor: "#fbbf24",
    isSoftwareGl,
  });
  fxGroup.add(aaaDecor.group);
  const RAIN_COUNT = isSoftwareGl ? 140 : 280;
  const rainPos = new Float32Array(RAIN_COUNT * 6);
  for (let i = 0; i < RAIN_COUNT; i++) {
    const rx = (Math.random() - 0.5) * 68;
    const ry = Math.random() * 28;
    const rz = (Math.random() - 0.5) * 68;
    rainPos[i * 6 + 0] = rx;
    rainPos[i * 6 + 1] = ry;
    rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx + 0.45;
    rainPos[i * 6 + 4] = ry - 1.55;
    rainPos[i * 6 + 5] = rz + 0.3;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({color: 0xbae6fd, transparent: true, opacity: 0.62, depthWrite: false,});
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  fxGroup.add(rainLines);
  const DUST_COUNT = isSoftwareGl ? 70 : 140;
  const dustPos = new Float32Array(DUST_COUNT * 3);
  for (let i = 0; i < DUST_COUNT; i++) {
    dustPos[i * 3 + 0] = (Math.random() - 0.5) * 64;
    dustPos[i * 3 + 1] = 0.8 + Math.random() * 14;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 64;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({color: 0xd97706, size: 0.34, transparent: true, opacity: 0.58, depthWrite: false,});
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  dustPoints.visible = false;
  fxGroup.add(dustPoints);
  const MIST_COUNT = isSoftwareGl ? 45 : 90;
  const mistPos = new Float32Array(MIST_COUNT * 3);
  for (let i = 0; i < MIST_COUNT; i++) {
    mistPos[i * 3 + 0] = (Math.random() - 0.5) * 64;
    mistPos[i * 3 + 1] = 0.4 + Math.random() * 5.5;
    mistPos[i * 3 + 2] = (Math.random() - 0.5) * 64;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute("position", new THREE.BufferAttribute(mistPos, 3));
  const mistMat = new THREE.PointsMaterial({color: 0x94a3b8, size: 0.85, transparent: true, opacity: 0.42, depthWrite: false,});
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  mistPoints.frustumCulled = false;
  mistPoints.visible = false;
  fxGroup.add(mistPoints);
  let weatherClock = 0;
  let lightningTimer = 2.6;
  let lightningFlash = 0;
  let currentNightFactor = initAtmo.nightFactor;
  const updateAtmosphere = (dt, focusX, focusZ) => {
    weatherClock += dt;
    const raw = getAtmosphere ? getAtmosphere() : { mapHour: 13.0, mapWeather: "clear" };
    const mapHour = Number.isFinite(Number(raw?.mapHour)) ? Number(raw.mapHour) : 13.0;
    const mapWeather = String(raw?.mapWeather || "clear").toLowerCase();
    const atmo = computeMapWorldAtmosphere(mapHour, mapWeather);
    const nf = computeNightLightFactor(mapHour, mapWeather);
    currentNightFactor = THREE.MathUtils.damp(currentNightFactor, nf, 3.5, dt);
    const isStorm = mapWeather === "thunderstorm";
    const isDrizzle = mapWeather === "drizzle";
    const isRain = mapWeather === "rain" || isStorm || isDrizzle;
    if (isStorm || mapWeather === "rain") {
      lightningTimer -= dt;
      if (lightningTimer <= 0) {lightningFlash = isStorm ? 1.0 : 0.6; lightningTimer = isStorm ? 2.8 + Math.random() * 4.5 : 8.5 + Math.random() * 9.0;}
      lightningFlash = Math.max(0, lightningFlash - dt * 3.4);
    } else {lightningFlash = 0;}
    const blend = Math.min(1, dt * 3.5);
    _colA.set(atmo.fogHex);
    if (lightningFlash > 0.05) _colA.lerp(_colFlash, lightningFlash * 0.5);
    scene.fog.color.lerp(_colA, lightningFlash > 0.05 ? 0.7 : blend);
    scene.background.copy(scene.fog.color);
    const targetFogDensity = mapWeather === "dust_storm" ? 0.0155 : mapWeather === "fog" ? 0.0145 : mapWeather === "thunderstorm" ? 0.0125 : mapWeather === "harmattan" ? 0.0115 : mapWeather === "rain" ? 0.0095 : mapWeather === "drizzle" ? 0.0074 : mapWeather === "overcast" ? 0.0066 : mapWeather === "humid_heat" ? 0.0060 : mapWeather === "coastal_breeze" ? 0.0036 : atmo.isNight ? 0.0072 : 0.0042;
    scene.fog.density = THREE.MathUtils.damp(scene.fog.density, targetFogDensity, 3.0, dt);
    const h = ((mapHour % 24) + 24) % 24;
    const dayT = Math.max(0, Math.min(1, (h - 6.0) / 12.0));
    const isDaySun = h >= 5.5 && h <= 19.0;
    const az = isDaySun ? THREE.MathUtils.lerp(0.82, 1.42, dayT) : 1.12;
    const elev = isDaySun ? 0.56 + Math.sin(dayT * Math.PI) * 0.36 : 0.68;
    const dist = 62;
    const hr = Math.cos(elev) * dist;
    keyLight.position.set(focusX + Math.sin(az) * hr, Math.sin(elev) * dist, focusZ + Math.cos(az) * hr);
    keyLight.target.position.set(focusX, 0, focusZ);
    _colB.set(atmo.sunHex);
    if (lightningFlash > 0.05) _colB.lerp(_colFlash, lightningFlash * 0.65);
    keyLight.color.lerp(_colB, lightningFlash > 0.05 ? 0.7 : blend);
    keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, atmo.sunIntensity * 1.65 + lightningFlash * 1.5, lightningFlash > 0.05 ? 18 : 3.5, dt);
    _colC.set(atmo.hemiSkyHex);
    if (lightningFlash > 0.05) _colC.lerp(_colFlash, lightningFlash * 0.45);
    hemiLight.color.lerp(_colC, blend);
    _colA.set(atmo.hemiGroundHex);
    hemiLight.groundColor.lerp(_colA, blend);
    hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, atmo.hemiIntensity + lightningFlash * 0.45, 3.5, dt);
    renderer.toneMappingExposure = THREE.MathUtils.damp(renderer.toneMappingExposure, atmo.exposure, 3.0, dt);
    assets.mats.lampPool.opacity = currentNightFactor * 0.42;
    assets.mats.lampBulb.emissiveIntensity = 0.25 + currentNightFactor * 2.5;
    assets.mats.headlightBeam.opacity = currentNightFactor * 0.38;
    assets.mats.windowLitWarm.emissiveIntensity = 0.1 + currentNightFactor * 1.15;
    assets.mats.windowLitCool.emissiveIntensity = 0.08 + currentNightFactor * 0.95;
    for (let i = 0; i < assets.mats.neonSigns.length; i++) {assets.mats.neonSigns[i].emissiveIntensity = 0.35 + currentNightFactor * 1.25;}
    updateFacadeLighting(currentNightFactor, 1.0, weatherClock);
    rainLines.visible = isRain;
    if (isRain) {
      rainLines.position.set(focusX, 0, focusZ);
      const arr = rainGeo.attributes.position.array;
      const spd = isStorm ? 46 : isDrizzle ? 24 : 34;
      for (let i = 0; i < RAIN_COUNT; i++) {
        const idx = i * 6;
        arr[idx + 1] -= spd * dt;
        arr[idx + 4] -= spd * dt;
        arr[idx + 0] += (isDrizzle ? 2.6 : 5.5) * dt;
        arr[idx + 3] += (isDrizzle ? 2.6 : 5.5) * dt;
        if (arr[idx + 1] < 0) {
          const rx = (Math.random() - 0.5) * 68;
          const ry = 22 + Math.random() * 8;
          const rz = (Math.random() - 0.5) * 68;
          arr[idx + 0] = rx;
          arr[idx + 1] = ry;
          arr[idx + 2] = rz;
          arr[idx + 3] = rx + (isDrizzle ? 0.22 : 0.45);
          arr[idx + 4] = ry - (isDrizzle ? 0.95 : 1.55);
          arr[idx + 5] = rz + 0.3;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    const isHarmattan = mapWeather === "harmattan" || mapWeather === "dust_storm";
    dustPoints.visible = isHarmattan;
    if (isHarmattan) {
      dustPoints.position.set(focusX, 0, focusZ);
      const arr = dustGeo.attributes.position.array;
      const dustSpeed = mapWeather === "dust_storm" ? 8.6 : 4.2;
      for (let i = 0; i < DUST_COUNT; i++) {
        const idx = i * 3;
        arr[idx + 0] += (dustSpeed + (i % 3) * 0.9) * dt;
        arr[idx + 2] += Math.sin(weatherClock * 0.9 + i) * (mapWeather === "dust_storm" ? 1.8 : 1.1) * dt;
        if (arr[idx + 0] > 32) arr[idx + 0] = -32;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
    const isFog = mapWeather === "fog";
    mistPoints.visible = isFog;
    if (isFog) {
      mistPoints.position.set(focusX, 0, focusZ);
      const arr = mistGeo.attributes.position.array;
      for (let i = 0; i < MIST_COUNT; i++) {
        const idx = i * 3;
        arr[idx + 0] += 1.4 * dt;
        arr[idx + 2] += Math.sin(weatherClock * 0.5 + i) * 0.7 * dt;
        if (arr[idx + 0] > 32) arr[idx + 0] = -32;
      }
      mistGeo.attributes.position.needsUpdate = true;
    }
  };
  const hijackRingMesh = new THREE.Mesh(assets.geos.hijackRing, assets.mats.hijackRing);
  hijackRingMesh.position.y = 0.12;
  hijackRingMesh.visible = false;
  fxGroup.add(hijackRingMesh);
  const bustedRingMesh = new THREE.Mesh(assets.geos.bustedRing, assets.mats.bustedRing);
  bustedRingMesh.position.y = 0.14;
  bustedRingMesh.visible = false;
  fxGroup.add(bustedRingMesh);
  const smuggleBeacon = new THREE.Group();
  const beaconCyl = new THREE.Mesh(assets.geos.beaconBeam, assets.mats.beaconEmerald);
  beaconCyl.position.y = 9;
  const beaconRingMat = new THREE.MeshBasicMaterial({ color: "#22ff55", side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
  const beaconRing = new THREE.Mesh(assets.geos.hijackRing, beaconRingMat);
  beaconRing.scale.setScalar(2.2);
  beaconRing.position.y = 0.12;
  const beaconInnerRingMat = new THREE.MeshBasicMaterial({ color: "#facc15", side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const beaconInnerRing = new THREE.Mesh(assets.geos.hijackRing, beaconInnerRingMat);
  beaconInnerRing.scale.setScalar(1.25);
  beaconInnerRing.position.y = 0.16;
  smuggleBeacon.add(beaconCyl, beaconRing, beaconInnerRing);
  smuggleBeacon.visible = false;
  fxGroup.add(smuggleBeacon);
  const MAX_SKIDS = 90;
  const skidPool = [];
  let skidCursor = 0;
  for (let i = 0; i < MAX_SKIDS; i++) {
    const m = new THREE.Mesh(assets.geos.skidMark, assets.mats.skidMark);
    m.visible = false;
    m.position.y = 0.04;
    fxGroup.add(m);
    skidPool.push({ mesh: m, life: 0 });
  }
  const MAX_PARTICLES = 120;
  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const m = new THREE.Mesh(assets.geos.particleBox, assets.mats.smoke);
    m.visible = false;
    fxGroup.add(m);
    particles.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, rotSpeed: 0, gravity: 0, grow: 0 });
  }
  let particleCursor = 0;
  const spawnParticle = (x, y, z, vx, vy, vz, matRef, scale = 0.5, life = 0.65, gravity = 0, grow = 0.8) => {
    const p = particles[particleCursor];
    particleCursor = (particleCursor + 1) % MAX_PARTICLES;
    p.mesh.material = matRef;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.setScalar(scale);
    p.mesh.visible = true;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = life;
    p.maxLife = life;
    p.rotSpeed = (Math.random() - 0.5) * 6;
    p.gravity = gravity;
    p.grow = grow;
  };
  const spawnSkid = (x, z, yaw) => {
    const s = skidPool[skidCursor];
    skidCursor = (skidCursor + 1) % MAX_SKIDS;
    s.mesh.position.set(x, 0.045, z);
    s.mesh.rotation.y = yaw;
    s.mesh.visible = true;
    s.life = 5.5;
  };
  const chunks = new Map();
  let buildingColliders = [];
  let solidCircles = [];
  let destructibleProps = [];
  let cashPickups = [];
  let parkedCars = [];
  let roadblocks = [];
  const rebuildChunkIndexes = () => {
    buildingColliders = [];
    solidCircles = [];
    destructibleProps = [];
    cashPickups = [];
    parkedCars = [];
    chunks.forEach((ch) => {
      for (let i = 0; i < ch.buildings.length; i++) buildingColliders.push(ch.buildings[i]);
      for (let i = 0; i < ch.solids.length; i++) solidCircles.push(ch.solids[i]);
      for (let i = 0; i < ch.props.length; i++) destructibleProps.push(ch.props[i]);
      for (let i = 0; i < ch.pickups.length; i++) if (!ch.pickups[i].collected) cashPickups.push(ch.pickups[i]);
      for (let i = 0; i < ch.parked.length; i++) if (!ch.parked[i].stolen) parkedCars.push(ch.parked[i]);
    });
  };
  const createChunk = (cx, cz) => {
    const group = new THREE.Group();
    const ox = cx * CHUNK_SIZE;
    const oz = cz * CHUNK_SIZE;
    const isField = isOpenFieldChunk(cx, cz);
    group.position.set(ox, 0, oz);
    const ground = new THREE.Mesh(assets.geos.chunkPlane, isField ? assets.mats.fieldTile : assets.mats.roadTile);
    ground.receiveShadow = true;
    ground.userData.sharedGeometry = true;
    group.add(ground);
    const buildings = [];
    const solids = [];
    const props = [];
    const pickups = [];
    const parked = [];
    const chunkOwnedGeos = [];
    const chunkOwnedMats = [];
    const quadOffsets = [[-1, -1], [1, -1], [-1, 1], [1, 1],];
    const quadSize = (CHUNK_SIZE - ROAD_W) * 0.5;
    const quadCenter = HALF_ROAD + quadSize * 0.5;
    const spawnTreeMesh = (tx, tz, ty, seedA, seedB) => {
      const treeWrap = new THREE.Group();
      treeWrap.position.set(tx, ty, tz);
      treeWrap.rotation.y = seedA * Math.PI * 2;
      if (seedB > 0.32) {
        let curX = 0;
        let curY = 0;
        for (let s = 0; s < 4; s++) {
          const seg = new THREE.Mesh(assets.geos.treeTrunkSeg, assets.mats.treeTrunk);
          seg.position.set(curX, curY + 0.65, 0);
          seg.rotation.z = -0.08 * (s + 1);
          seg.scale.set(1 - s * 0.1, 1, 1 - s * 0.1);
          seg.castShadow = true;
          seg.userData.sharedGeometry = true;
          treeWrap.add(seg);
          curX += 0.11 * (s + 1);
          curY += 1.2;
        }
        for (let c = 0; c < 3; c++) {
          const ang = (c / 3) * Math.PI * 2;
          const coco = new THREE.Mesh(assets.geos.coconut, assets.mats.coconutMat);
          coco.position.set(curX + Math.cos(ang) * 0.22, curY - 0.12, Math.sin(ang) * 0.22);
          coco.userData.sharedGeometry = true;
          treeWrap.add(coco);
        }
        for (let f = 0; f < 6; f++) {
          const ang = (f / 6) * Math.PI * 2 + 0.3;
          const frondHolder = new THREE.Group();
          frondHolder.position.set(curX, curY + 0.08, 0);
          frondHolder.rotation.y = ang;
          const frond = new THREE.Mesh(assets.geos.palmFrond, f % 2 === 0 ? assets.mats.palmFrond : assets.mats.palmFrondLight);
          frond.position.set(0, -0.06, 1.05);
          frond.rotation.x = 0.28 + (f % 2) * 0.1;
          frond.castShadow = true;
          frond.userData.sharedGeometry = true;
          frondHolder.add(frond);
          treeWrap.add(frondHolder);
        }
      } else {
        const trunk = new THREE.Mesh(assets.geos.treeTrunk, assets.mats.treeTrunk);
        trunk.position.y = 1.3;
        trunk.castShadow = true;
        trunk.userData.sharedGeometry = true;
        const c1 = new THREE.Mesh(assets.geos.treeCrown, assets.mats.treeLeafDark);
        c1.position.set(0, 2.9, 0);
        c1.castShadow = true;
        c1.userData.sharedGeometry = true;
        const c2 = new THREE.Mesh(assets.geos.treeCrownSmall, assets.mats.treeLeaf);
        c2.position.set(0.65, 3.35, 0.35);
        c2.castShadow = true;
        c2.userData.sharedGeometry = true;
        const c3 = new THREE.Mesh(assets.geos.treeCrownSmall, assets.mats.palmFrondLight);
        c3.position.set(-0.55, 3.55, -0.4);
        c3.castShadow = true;
        c3.userData.sharedGeometry = true;
        treeWrap.add(trunk, c1, c2, c3);
      }
      group.add(treeWrap);
    };
    quadOffsets.forEach(([qx, qz], qIdx) => {
      const r1 = hash2D(cx, cz, qIdx * 17 + 1);
      const r2 = hash2D(cx, cz, qIdx * 17 + 2);
      const r3 = hash2D(cx, cz, qIdx * 17 + 3);
      const bx = qx * quadCenter;
      const bz = qz * quadCenter;
      if (isField) {
        const tx = bx + (r1 - 0.5) * 9.5;
        const tz = bz + (r2 - 0.5) * 9.5;
        spawnTreeMesh(tx, tz, 0, r1, r2);
        solids.push({ x: ox + tx, z: oz + tz, radius: 0.52, kind: "tree" });
        if (r3 > 0.35) {
          const tx2 = bx + (r2 - 0.5) * 11;
          const tz2 = bz + (r3 - 0.5) * 11;
          if (Math.hypot(tx2 - tx, tz2 - tz) > 4.2) {
            spawnTreeMesh(tx2, tz2, 0, r3, r1);
            solids.push({ x: ox + tx2, z: oz + tz2, radius: 0.52, kind: "tree" });
          }
        }
        const shrubCount = r2 > 0.5 ? 2 : 1;
        for (let sc = 0; sc < shrubCount; sc++) {
          const sx = bx + (hash2D(cx, cz, qIdx * 31 + sc * 7 + 5) - 0.5) * 13.5;
          const sz = bz + (hash2D(cx, cz, qIdx * 31 + sc * 7 + 9) - 0.5) * 13.5;
          if (Math.hypot(sx - tx, sz - tz) < 2.2) continue;
          const isBoulder = sc === 1 && r1 > 0.48;
          const pGrp = new THREE.Group();
          pGrp.position.set(sx, 0, sz);
          if (isBoulder) {
            const rock = new THREE.Mesh(assets.geos.treeCrownSmall, assets.mats.parapetConcrete);
            rock.scale.set(1.05, 0.52, 0.9);
            rock.position.y = 0.24;
            rock.castShadow = true;
            rock.userData.sharedGeometry = true;
            pGrp.add(rock);
            group.add(pGrp);
            solids.push({ x: ox + sx, z: oz + sz, radius: 0.94, kind: "boulder" });
          } else if (r3 > 0.72 && sc === 0) {
            const cr = new THREE.Mesh(assets.geos.crate, assets.mats.crateWood);
            cr.position.y = 0.525;
            cr.rotation.y = r1 * Math.PI;
            cr.castShadow = true;
            pGrp.add(cr);
            group.add(pGrp);
            props.push({type: "crate", mesh: pGrp, x: ox + sx, z: oz + sz, radius: 0.78, smashed: false, cashValue: 45});
          } else {
            const bush = new THREE.Mesh(assets.geos.treeCrownSmall, sc % 2 === 0 ? assets.mats.treeLeafDark : assets.mats.treeLeaf);
            bush.scale.set(0.85, 0.48, 0.85);
            bush.position.y = 0.36;
            bush.castShadow = true;
            bush.userData.sharedGeometry = true;
            pGrp.add(bush);
            group.add(pGrp);
            props.push({type: "bush", mesh: pGrp, x: ox + sx, z: oz + sz, radius: 0.85, smashed: false, cashValue: 20});
          }
        }
        return;
      }
      const slab = new THREE.Mesh(assets.geos.sidewalkSlab, assets.mats.sidewalkSlab);
      slab.position.set(bx, 0.09, bz);
      slab.receiveShadow = true;
      slab.userData.sharedGeometry = true;
      group.add(slab);
      if (r2 > 0.35) {
        const turf = new THREE.Mesh(assets.geos.turfBed, assets.mats.turfBed);
        turf.position.set(bx, 0.11, qz * (HALF_ROAD + 2.0));
        turf.receiveShadow = true;
        turf.userData.sharedGeometry = true;
        group.add(turf);
      }
      const bw = 11.2 + r1 * 3.8;
      const bd = 11.2 + r2 * 3.8;
      const archType = r3 > 0.62 ? 0 : r3 > 0.26 ? 1 : 2;
      const bh = archType === 0 ? 9.8 + Math.floor(r3 * 4) * 2.8 : archType === 1 ? 6.4 + Math.floor(r1 * 2) * 2.4 : 5.8 + Math.floor(r2 * 2) * 1.8;
      const bldgGroup = new THREE.Group();
      bldgGroup.position.set(bx, 0.18, bz);
      const matIdx = Math.floor(r1 * assets.mats.bldgPalettes.length) % assets.mats.bldgPalettes.length;
      const wallMat = archType === 2 ? assets.mats.corrugatedMetal : assets.mats.bldgPalettes[matIdx];
      const fMat = r2 > 0.45 ? assets.mats.empireFacadeWarm : assets.mats.empireFacadeCool;
      const awningMat = assets.mats.awnings[Math.floor((r1 + r2) * 5) % assets.mats.awnings.length];
      const baseH = Math.min(2.6, bh * 0.34);
      const baseGeo = new THREE.BoxGeometry(bw + 0.18, baseH, bd + 0.18);
      chunkOwnedGeos.push(baseGeo);
      const baseMesh = new THREE.Mesh(baseGeo, assets.mats.storefrontBase);
      baseMesh.position.y = baseH * 0.5;
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      bldgGroup.add(baseMesh);
      const upperH = Math.max(2.6, bh - baseH);
      const bGeo = new THREE.BoxGeometry(bw, upperH, bd);
      chunkOwnedGeos.push(bGeo);
      const bMesh = new THREE.Mesh(bGeo, wallMat);
      bMesh.position.y = baseH + upperH * 0.5;
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      bldgGroup.add(bMesh);
      const trimGeo = new THREE.BoxGeometry(bw + 0.42, 0.28, bd + 0.42);
      chunkOwnedGeos.push(trimGeo);
      const midTrim = new THREE.Mesh(trimGeo, assets.mats.parapetConcrete);
      midTrim.position.y = baseH + 0.06;
      bldgGroup.add(midTrim);
      const floors = Math.max(1, Math.floor(upperH / 2.65));
      const stripGeo = new THREE.BoxGeometry(bw + 0.12, 1.25, bd + 0.12);
      chunkOwnedGeos.push(stripGeo);
      for (let f = 0; f < floors; f++) {
        const band = new THREE.Mesh(stripGeo, fMat);
        band.position.y = baseH + 1.35 + f * 2.6;
        if (band.position.y + 0.65 < bh) bldgGroup.add(band);
      }
      if (archType !== 2) {
        const awZGeo = new THREE.BoxGeometry(bw * 0.68, 0.24, 1.35);
        const awXGeo = new THREE.BoxGeometry(1.35, 0.24, bd * 0.68);
        chunkOwnedGeos.push(awZGeo, awXGeo);
        const awZ = new THREE.Mesh(awZGeo, awningMat);
        awZ.position.set(0, baseH - 0.1, qz < 0 ? bd * 0.5 + 0.55 : -bd * 0.5 - 0.55);
        awZ.rotation.x = qz < 0 ? 0.24 : -0.24;
        awZ.castShadow = true;
        const awX = new THREE.Mesh(awXGeo, awningMat);
        awX.position.set(qx < 0 ? bw * 0.5 + 0.55 : -bw * 0.5 - 0.55, baseH - 0.1, 0);
        awX.rotation.z = qx < 0 ? -0.24 : 0.24;
        awX.castShadow = true;
        bldgGroup.add(awZ, awX);
      }
      if (archType === 1) {
        const hipRadius = Math.max(bw, bd) * 0.75;
        const hipH = 2.6 + r2 * 1.1;
        const hipGeo = new THREE.ConeGeometry(hipRadius, hipH, 4);
        chunkOwnedGeos.push(hipGeo);
        const hipRoof = new THREE.Mesh(hipGeo, assets.mats.terracottaRoof);
        hipRoof.rotation.y = Math.PI / 4;
        hipRoof.scale.set(bw / Math.max(bw, bd), 1, bd / Math.max(bw, bd));
        hipRoof.position.y = bh + hipH * 0.5;
        hipRoof.castShadow = true;
        hipRoof.receiveShadow = true;
        bldgGroup.add(hipRoof);
      } else {
        const topTrim = new THREE.Mesh(trimGeo, assets.mats.parapetConcrete);
        topTrim.position.y = bh + 0.12;
        bldgGroup.add(topTrim);
        const roofDeckGeo = new THREE.BoxGeometry(bw - 0.6, 0.2, bd - 0.6);
        chunkOwnedGeos.push(roofDeckGeo);
        const roofDeck = new THREE.Mesh(roofDeckGeo, assets.mats.darkTrim);
        roofDeck.position.y = bh + 0.04;
        bldgGroup.add(roofDeck);
        if (archType === 0) {
          const pentGeo = new THREE.BoxGeometry(bw * 0.42, 1.8, bd * 0.38);
          chunkOwnedGeos.push(pentGeo);
          const pent = new THREE.Mesh(pentGeo, assets.mats.parapetConcrete);
          pent.position.set(-bw * 0.14, bh + 0.9, -bd * 0.14);
          pent.castShadow = true;
          bldgGroup.add(pent);
        }
        const roofDetails = buildMapRooftopDetails3D(bw * 0.72, bh + 0.16, bd * 0.72, Math.abs(cx + cz + qIdx) % 4);
        bldgGroup.add(roofDetails);
      }
      group.add(bldgGroup);
      if (r3 > 0.38) {
        const signMat = assets.mats.neonSigns[Math.floor(r2 * assets.mats.neonSigns.length) % assets.mats.neonSigns.length];
        const signGeo = new THREE.BoxGeometry(4.2, 0.95, 0.22);
        chunkOwnedGeos.push(signGeo);
        const sign = new THREE.Mesh(signGeo, signMat);
        const faceZ = qz < 0 ? bz + bd * 0.5 + 0.22 : bz - bd * 0.5 - 0.22;
        sign.position.set(bx, baseH + 0.9, faceZ);
        group.add(sign);
      }
      const treeX = qx * (HALF_ROAD + 2.25);
      const treeZ = qz * (HALF_ROAD + 4.8 + r1 * 4.5);
      spawnTreeMesh(treeX, treeZ, 0.18, r1, r2);
      solids.push({ x: ox + treeX, z: oz + treeZ, radius: 0.5, kind: "tree" });
      buildings.push({minX: ox + bx - bw * 0.5 - 0.3, maxX: ox + bx + bw * 0.5 + 0.3, minZ: oz + bz - bd * 0.5 - 0.3, maxZ: oz + bz + bd * 0.5 + 0.3,});
      const lx = qx * (HALF_ROAD + 1.3);
      const lz = qz * (HALF_ROAD + 1.3);
      const lampGrp = new THREE.Group();
      lampGrp.position.set(lx, 0, lz);
      const pole = new THREE.Mesh(assets.geos.lampPole, assets.mats.lampPole);
      pole.position.y = 2.3;
      pole.castShadow = true;
      const arm = new THREE.Mesh(assets.geos.lampArm, assets.mats.lampPole);
      arm.position.set(-qx * 0.45, 4.5, 0);
      const bulb = new THREE.Mesh(assets.geos.lampHead, assets.mats.lampBulb);
      bulb.position.set(-qx * 0.9, 4.4, 0);
      const pool = new THREE.Mesh(assets.geos.lightPool, assets.mats.lampPool);
      pool.position.set(-qx * 0.9, 0.05, 0);
      lampGrp.add(pole, arm, bulb, pool);
      group.add(lampGrp);
      props.push({ type: "lamp", mesh: lampGrp, bulbMesh: bulb, poolMesh: pool, x: ox + lx, z: oz + lz, radius: 0.48, smashed: false, falling: false, fallAngle: 0, fallAxisX: 0, fallAxisZ: 1, cashValue: 35 });
      if (r2 > 0.25) {
        const px = qx * (HALF_ROAD + 1.6);
        const pz = qz * (HALF_ROAD + 7.2 + r1 * 8);
        const isHydrant = r3 > 0.55;
        const pGrp = new THREE.Group();
        pGrp.position.set(px, 0.18, pz);
        if (isHydrant) {
          const hb = new THREE.Mesh(assets.geos.hydrantBody, assets.mats.hydrantRed);
          hb.position.y = 0.46;
          hb.castShadow = true;
          const hc = new THREE.Mesh(assets.geos.hydrantCap, assets.mats.hydrantRed);
          hc.position.y = 0.92;
          pGrp.add(hb, hc);
        } else {
          const cr = new THREE.Mesh(assets.geos.crate, assets.mats.crateWood);
          cr.position.y = 0.525;
          cr.castShadow = true;
          pGrp.add(cr);
        }
        group.add(pGrp);
        props.push({type: isHydrant ? "hydrant" : "crate", mesh: pGrp, x: ox + px, z: oz + pz, radius: isHydrant ? 0.5 : 0.72, smashed: false, geyserTimer: 0, cashValue: isHydrant ? 50 : 40,});
      }
    });
    if (cx !== 0 || cz !== 0 || true) {
      const pr = hash2D(cx, cz, 91);
      const alongX = pr > 0.5;
      const spec = CIVILIAN_SPECS[Math.floor(hash2D(cx, cz, 92) * CIVILIAN_SPECS.length) % CIVILIAN_SPECS.length];
      const side = hash2D(cx, cz, 93) > 0.5 ? 1 : -1;
      const offsetAlong = (hash2D(cx, cz, 94) > 0.5 ? 1 : -1) * (HALF_ROAD + 9.5);
      const px = alongX ? offsetAlong : side * (HALF_ROAD - 1.55);
      const pz = alongX ? side * (HALF_ROAD - 1.55) : offsetAlong;
      const yaw = alongX ? (side > 0 ? Math.PI / 2 : -Math.PI / 2) : (side > 0 ? 0 : Math.PI);
      if (Math.hypot(ox + px, oz + pz) > 10) {
        const vehMesh = buildChaseVehicleMesh(assets, spec, { isPolice: false, allowPolyfork: true });
        vehMesh.root.position.set(px, 0, pz);
        vehMesh.root.rotation.y = yaw;
        vehMesh.headlightBeam.visible = false;
        group.add(vehMesh.root);
        parked.push({
          id: `parked_${cx}_${cz}`,
          spec,
          meshObj: vehMesh,
          x: ox + px,
          z: oz + pz,
          ox,
          oz,
          vx: 0,
          vz: 0,
          yaw,
          yawVel: 0,
          mass: getVehicleMass(spec, false),
          hp: spec.armor,
          maxHp: spec.armor,
          damage: createDamageState(),
          wrecked: false,
          stolen: false,
          isParked: true,
        });
      }
    }
    const pickupCount = isField ? 3 : 2;
    for (let k = 0; k < pickupCount; k++) {
      const cr = hash2D(cx, cz, 200 + k * 7);
      const isLoot = k >= 1 && cr > 0.52;
      let px = 0;
      let pz = 0;
      if (isField && k === 2) {
        const q = quadOffsets[Math.floor(cr * 4) % 4];
        px = q[0] * (quadCenter + (hash2D(cx, cz, 255) - 0.5) * 8);
        pz = q[1] * (quadCenter + (hash2D(cx, cz, 261) - 0.5) * 8);
      } else {
        const onXRoad = k === 0;
        const posAlong = (cr - 0.5) * (CHUNK_SIZE - 12);
        const lane = (hash2D(cx, cz, 240 + k) > 0.5 ? 1 : -1) * 3.1;
        px = onXRoad ? posAlong : lane;
        pz = onXRoad ? lane : posAlong;
      }
      if (Math.hypot(ox + px, oz + pz) < 6) continue;
      const pGrp = new THREE.Group();
      pGrp.position.set(px, 0.9, pz);
      if (isLoot) {
        const box = new THREE.Mesh(assets.geos.lootCrate, assets.mats.cashGold);
        box.castShadow = true;
        pGrp.add(box);
      } else {
        const bill = new THREE.Mesh(assets.geos.cashStack, assets.mats.cashGreen);
        const band = new THREE.Mesh(assets.geos.cashBand, assets.mats.cashGold);
        bill.castShadow = true;
        pGrp.add(bill, band);
      }
      group.add(pGrp);
      pickups.push({mesh: pGrp, x: ox + px, z: oz + pz, value: isLoot ? 250 : 75, isLoot, collected: false, phase: cr * Math.PI * 2,});
    }
    worldGroup.add(group);
    return {
      key: `${cx},${cz}`,
      cx,
      cz,
      group,
      buildings,
      solids,
      props,
      pickups,
      parked,
      dispose() {
        worldGroup.remove(group);
        parked.forEach((pk) => pk.meshObj.dispose());
        chunkOwnedGeos.forEach((g) => g.dispose());
        chunkOwnedMats.forEach((m) => m.dispose());
        disposeOwnedSceneResources(group);
      },
    };
  };
  const syncChunksAround = (px, pz) => {
    const cx = Math.round(px / CHUNK_SIZE);
    const cz = Math.round(pz / CHUNK_SIZE);
    const keep = new Set();
    let changed = false;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const key = `${cx + dx},${cz + dz}`;
        keep.add(key);
        if (!chunks.has(key)) {chunks.set(key, createChunk(cx + dx, cz + dz)); changed = true;}
      }
    }
    for (const [key, ch] of chunks.entries()) {
      if (!keep.has(key)) {
        ch.dispose();
        chunks.delete(key);
        changed = true;
      }
    }
    if (changed) rebuildChunkIndexes();
  };
  let running = false;
  let elapsed = 0;
  let runCash = 0;
  let pickedUpCash = 0;
  let cashPickupsCount = 0;
  let chaosScore = 0;
  let policeWrecked = 0;
  let roadblocksSmashed = 0;
  let nearMisses = 0;
  let nearMissCooldown = 0;
  let cashStreak = 0;
  let cashStreakTimer = 0;
  let heatPoints = 0;
  let heatStars = 1;
  let bustedProgress = 0;
  let shakeAmp = 0;
  let hudTimer = 0;
  let skidTimer = 0;
  let smokeTimer = 0;
  let policeSpawnTimer = 1.2;
  let roadblockTimer = 9;
  let hijackCooldownTimer = 0;
  let invulnTimer = 0;
  let onFootBustedGrace = 0;
  let activeDriver = null;
  let activeMods = computeDriverGameplayMods(null, {});
  let activeSmuggling = null;
  let smuggleTarget = null;
  let smuggleCompleted = false;
  let smuggleHapticTimer = 0;
  let smuggleProximity = 0;
  let hitStopTimer = 0;
  let lastSurface = "road";
  const _tmpWorldPos = new THREE.Vector3();
  const pl = {
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    yaw: 0,
    yawVel: 0,
    speed: 0,
    steerSmooth: 0,
    rollSmooth: 0,
    rollVel: 0,
    pitchSmooth: 0,
    pitchVel: 0,
    suspY: 0,
    suspVelY: 0,
    wheelSpin: 0,
    mass: 1650,
    damage: createDamageState(),
    inVehicle: true,
    vehicleSpec: null,
    vehicleMesh: null,
    hp: 100,
    maxHp: 100,
    burning: false,
    burnTimer: 0,
    driftCharge: 0,
    boostTimer: 0,
    driverFootMesh: null,
    driverSeatMesh: null,
  };
  const camTarget = { x: 0, z: 0 };
  const policeUnits = [];
  const civilianCars = [];
  const wrecks = [];
  let heliUnit = null;
  let heliTimer = 0;
  let nearestHijackTarget = null;
  const input = {left: false, right: false, reverse: false, up: false, down: false, joyX: 0, joyZ: 0, joyActive: false,};
  const clearDynamicEntities = () => {
    if (pl.vehicleMesh) {
      dynamicGroup.remove(pl.vehicleMesh.root);
      pl.vehicleMesh.dispose();
      pl.vehicleMesh = null;
    }
    if (pl.driverFootMesh) {
      dynamicGroup.remove(pl.driverFootMesh.root);
      pl.driverFootMesh.dispose();
      pl.driverFootMesh = null;
    }
    if (pl.driverSeatMesh) {pl.driverSeatMesh.dispose(); pl.driverSeatMesh = null;}
    policeUnits.forEach((u) => {dynamicGroup.remove(u.meshObj.root); u.meshObj.dispose();});
    policeUnits.length = 0;
    civilianCars.forEach((c) => {dynamicGroup.remove(c.meshObj.root); c.meshObj.dispose();});
    civilianCars.length = 0;
    wrecks.forEach((w) => {dynamicGroup.remove(w.meshObj.root); w.meshObj.dispose();});
    wrecks.length = 0;
    roadblocks.forEach((rb) => {dynamicGroup.remove(rb.group);});
    roadblocks.length = 0;
    if (heliUnit) {dynamicGroup.remove(heliUnit.root); heliUnit = null;}
    skidPool.forEach((s) => { s.mesh.visible = false; s.life = 0; });
    particles.forEach((p) => { p.mesh.visible = false; p.life = 0; });
    hijackRingMesh.visible = false;
    bustedRingMesh.visible = false;
    smuggleBeacon.visible = false;
  };
  const mountDriverInVehicle = (spec, hpOverride = null) => {
    if (pl.vehicleMesh) {dynamicGroup.remove(pl.vehicleMesh.root); pl.vehicleMesh.dispose();}
    if (pl.driverSeatMesh) {pl.driverSeatMesh.dispose(); pl.driverSeatMesh = null;}
    pl.vehicleSpec = spec;
    const isPol = Boolean(spec.isPolice);
    pl.vehicleMesh = buildChaseVehicleMesh(assets, spec, {isPolice: isPol, policeTier: spec.policeTier || "patrol", allowPolyfork: true,});
    pl.vehicleMesh.root.position.set(pl.x, 0, pl.z);
    pl.vehicleMesh.root.rotation.y = pl.yaw;
    pl.driverSeatMesh = buildCrewDriver3D(activeDriver, player, config, 0.78);
    pl.driverSeatMesh.setSeated(true);
    pl.vehicleMesh.driverSeat.add(pl.driverSeatMesh.root);
    dynamicGroup.add(pl.vehicleMesh.root);
    pl.maxHp = Math.round((spec.armor || 100) * activeMods.armorScale);
    pl.hp = hpOverride !== null ? Math.min(pl.maxHp, hpOverride) : pl.maxHp;
    pl.mass = getVehicleMass(spec, isPol, spec.policeTier || "patrol");
    pl.damage = createDamageState();
    pl.rollVel = 0;
    pl.pitchVel = 0;
    pl.suspY = 0;
    pl.suspVelY = 0;
    pl.burning = pl.hp <= pl.maxHp * 0.28;
    pl.burnTimer = 0;
    pl.inVehicle = true;
    if (pl.driverFootMesh) pl.driverFootMesh.root.visible = false;
  };
  const spawnDetachedPart = (vehicle, _part, key = "", impactVx = 0, impactVz = 0) => {
    _part.getWorldPosition(_tmpWorldPos);
    const mat = key === "taxiSign" ? assets.mats.spark : key === "plow" || key === "wing" ? assets.mats.chrome : assets.mats.darkTrim;
    const vx = (vehicle.vx || 0) * 0.55 + impactVx * 0.35 + (Math.random() - 0.5) * 9;
    const vz = (vehicle.vz || 0) * 0.55 + impactVz * 0.35 + (Math.random() - 0.5) * 9;
    spawnParticle(_tmpWorldPos.x, Math.max(0.45, _tmpWorldPos.y), _tmpWorldPos.z, vx, 3.8 + Math.random() * 4.5, vz, mat, 0.52, 1.35, 14, -0.05);
  };
  const crushVehicle = (entity, localDirX, localDirZ, rawSeverity, impactVx = 0, impactVz = 0) => {
    if (!entity?.meshObj && !entity?.vehicleMesh) return;
    const meshObj = entity.meshObj || entity.vehicleMesh;
    if (!entity.damage) entity.damage = createDamageState();
    applyVehicleCrush(meshObj, entity.damage, localDirX, localDirZ, rawSeverity, (part, key) => spawnDetachedPart(entity, part, key, impactVx, impactVz));
  };
  const spawnExplosion = (x, z) => {
    audio?.playExplosion?.();
    onHaptic?.("wreck");
    shakeAmp = Math.max(shakeAmp, 1.35);
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 4 + Math.random() * 11;
      const matChoice = i % 3 === 0 ? assets.mats.fireCore : i % 3 === 1 ? assets.mats.fire : assets.mats.smoke;
      spawnParticle(x, 0.9, z, Math.cos(ang) * spd, 4 + Math.random() * 7, Math.sin(ang) * spd, matChoice, 0.65 + Math.random() * 0.65, 0.55 + Math.random() * 0.45, 9.5, 1.4);
    }
  };
  const bailOutOfVehicle = (explodeCurrent = false) => {
    if (!pl.inVehicle) return;
    const oldMesh = pl.vehicleMesh;
    const oldX = pl.x;
    const oldZ = pl.z;
    const oldYaw = pl.yaw;
    if (oldMesh) {
      if (pl.driverSeatMesh) {
        oldMesh.driverSeat.remove(pl.driverSeatMesh.root);
        pl.driverSeatMesh.dispose();
        pl.driverSeatMesh = null;
      }
      if (explodeCurrent) {
        oldMesh.headlightBeam.visible = false;
        oldMesh.primaryMat?.color?.set?.("#18181b");
        wrecks.push({ meshObj: oldMesh, x: oldX, z: oldZ, life: 14 });
        spawnExplosion(oldX, oldZ);
      } else {
        oldMesh.headlightBeam.visible = false;
        if (pl.hp > pl.maxHp * 0.2) {
          parkedCars.push({
            id: `abandoned_${Date.now()}_${Math.random()}`,
            spec: pl.vehicleSpec,
            meshObj: oldMesh,
            x: oldX,
            z: oldZ,
            ox: 0,
            oz: 0,
            vx: pl.vx * 0.4,
            vz: pl.vz * 0.4,
            yaw: oldYaw,
            yawVel: pl.yawVel * 0.5,
            mass: pl.mass,
            hp: pl.hp,
            maxHp: pl.maxHp,
            damage: pl.damage,
            wrecked: false,
            stolen: false,
            isParked: true,
            dynamicRoot: true,
          });
        } else {wrecks.push({ meshObj: oldMesh, x: oldX, z: oldZ, life: 12 });}
      }
      pl.vehicleMesh = null;
    }
    const sideX = Math.cos(oldYaw) * -2.2;
    const sideZ = -Math.sin(oldYaw) * -2.2;
    pl.x = oldX + sideX;
    pl.z = oldZ + sideZ;
    pl.vx = 0;
    pl.vz = 0;
    pl.speed = 0;
    pl.inVehicle = false;
    pl.burning = false;
    hijackCooldownTimer = activeMods.hijackCooldown;
    onFootBustedGrace = 1.1;
    if (explodeCurrent) invulnTimer = 1.4;
    if (pl.driverFootMesh) {
      pl.driverFootMesh.root.visible = true;
      pl.driverFootMesh.root.position.set(pl.x, 0, pl.z);
      pl.driverFootMesh.root.rotation.y = pl.yaw;
    }
    audio?.playHijack?.(false);
  };
  const tryHijackNearest = () => {
    if (pl.inVehicle || hijackCooldownTimer > 0) return false;
    const tgt = nearestHijackTarget;
    if (!tgt) return false;
    if (tgt.kind === "parked") {
      tgt.ref.stolen = true;
      if (tgt.ref.dynamicRoot) {dynamicGroup.remove(tgt.ref.meshObj.root);} else {tgt.ref.meshObj.root.visible = false;}
      pl.x = tgt.x;
      pl.z = tgt.z;
      pl.yaw = tgt.yaw;
      mountDriverInVehicle(tgt.ref.spec, Math.max(45, tgt.ref.hp));
      rebuildChunkIndexes();
    } else if (tgt.kind === "civilian") {
      const idx = civilianCars.indexOf(tgt.ref);
      if (idx >= 0) {
        dynamicGroup.remove(tgt.ref.meshObj.root);
        tgt.ref.meshObj.dispose();
        civilianCars.splice(idx, 1);
      }
      pl.x = tgt.x;
      pl.z = tgt.z;
      pl.yaw = tgt.yaw;
      mountDriverInVehicle(tgt.ref.spec);
    } else if (tgt.kind === "police") {
      const idx = policeUnits.indexOf(tgt.ref);
      if (idx >= 0) {
        dynamicGroup.remove(tgt.ref.meshObj.root);
        tgt.ref.meshObj.dispose();
        policeUnits.splice(idx, 1);
      }
      pl.x = tgt.x;
      pl.z = tgt.z;
      pl.yaw = tgt.yaw;
      mountDriverInVehicle({ ...tgt.ref.spec, isPolice: true, policeTier: tgt.ref.tier });
      heatPoints += 12;
    }
    pl.speed = 11;
    pl.vx = -Math.sin(pl.yaw) * 11;
    pl.vz = -Math.cos(pl.yaw) * 11;
    pl.yawVel = 0;
    pl.steerSmooth = 0;
    pl.rollSmooth = 0;
    pl.pitchSmooth = 0;
    hijackCooldownTimer = activeMods.hijackCooldown;
    bustedProgress = Math.max(0, bustedProgress - 0.35);
    audio?.playHijack?.(true);
    onHaptic?.("driftBoost");
    return true;
  };
  const spawnCivilianCar = () => {
    if (civilianCars.length >= 7) return;
    const spec = CIVILIAN_SPECS[Math.floor(Math.random() * CIVILIAN_SPECS.length)];
    const pose = spawnTrafficPose(pl, CHUNK_SIZE, 34, 54);
    const meshObj = buildChaseVehicleMesh(assets, spec, { isPolice: false, allowPolyfork: true });
    meshObj.root.position.set(pose.x, 0, pose.z);
    meshObj.root.rotation.y = pose.yaw;
    dynamicGroup.add(meshObj.root);
    const cruise = 11 + Math.random() * 5.0;
    civilianCars.push({
      spec,
      meshObj,
      x: pose.x,
      z: pose.z,
      vx: -Math.sin(pose.yaw) * cruise,
      vz: -Math.cos(pose.yaw) * cruise,
      yaw: pose.yaw,
      yawVel: 0,
      targetYaw: null,
      turnCooldown: 1.2 + Math.random() * 1.4,
      nearMissed: false,
      mass: getVehicleMass(spec, false),
      speed: cruise,
      cruiseSpeed: cruise,
      hp: spec.armor,
      maxHp: spec.armor,
      damage: createDamageState(),
      stunTimer: 0,
    });
  };
  const spawnPoliceUnit = () => {
    const maxCops = Math.min(9, 2 + heatStars * 1.4);
    if (policeUnits.length >= maxCops) return;
    let tier = "patrol";
    const r = Math.random();
    if (heatStars >= 5 && r < 0.24 && !policeUnits.some((u) => u.tier === "tank")) tier = "tank";
    else if (heatStars >= 4 && r < 0.48) tier = "federal"; else if (heatStars >= 3 && r < 0.58) tier = "swat"; else if (heatStars >= 2 && r < 0.65) tier = "interceptor";
    const spec = POLICE_TIER_SPECS[tier];
    const ang = Math.random() * Math.PI * 2;
    const dist = 32 + Math.random() * 14;
    let sx = pl.x + Math.cos(ang) * dist;
    let sz = pl.z + Math.sin(ang) * dist;
    const nearRoadX = Math.round(sx / CHUNK_SIZE) * CHUNK_SIZE;
    const nearRoadZ = Math.round(sz / CHUNK_SIZE) * CHUNK_SIZE;
    if (Math.abs(sx - nearRoadX) < Math.abs(sz - nearRoadZ)) sx = nearRoadX + (Math.random() - 0.5) * 6; else sz = nearRoadZ + (Math.random() - 0.5) * 6;
    const meshObj = buildChaseVehicleMesh(assets, spec, { isPolice: true, policeTier: tier, allowPolyfork: true });
    meshObj.root.position.set(sx, 0, sz);
    dynamicGroup.add(meshObj.root);
    policeUnits.push({
      tier,
      spec,
      meshObj,
      x: sx,
      z: sz,
      vx: 0,
      vz: 0,
      yaw: Math.atan2(-(pl.x - sx), -(pl.z - sz)),
      yawVel: 0,
      mass: getVehicleMass(spec, true, tier),
      speed: spec.speed * 0.7,
      hp: spec.armor,
      maxHp: spec.armor,
      damage: createDamageState(),
      stunTimer: 0,
      sirenPhase: Math.random() * Math.PI * 2,
      ramCooldown: 0,
    });
  };
  const spawnRoadblock = () => {
    if (heatStars < 3 || roadblocks.length >= 3) return;
    const fx = -Math.sin(pl.yaw);
    const fz = -Math.cos(pl.yaw);
    const tx = pl.x + fx * 38;
    const tz = pl.z + fz * 38;
    const snapX = Math.round(tx / CHUNK_SIZE) * CHUNK_SIZE;
    const snapZ = Math.round(tz / CHUNK_SIZE) * CHUNK_SIZE;
    const onVerticalRoad = Math.abs(tx - snapX) < Math.abs(tz - snapZ);
    const bx = onVerticalRoad ? snapX : tx;
    const bz = onVerticalRoad ? tz : snapZ;
    const yaw = onVerticalRoad ? 0 : Math.PI / 2;
    const group = new THREE.Group();
    group.position.set(bx, 0, bz);
    group.rotation.y = yaw;
    const segs = [];
    for (const ox of [-3.1, 3.1]) {
      const segGroup = new THREE.Group();
      const board = new THREE.Mesh(assets.geos.barricadeBoard, assets.mats.barricadeStripe);
      board.position.set(ox, 0.72, 0);
      board.castShadow = true;
      const legL = new THREE.Mesh(assets.geos.barricadeLeg, assets.mats.darkTrim);
      legL.position.set(ox - 1.3, 0.52, 0);
      const legR = new THREE.Mesh(assets.geos.barricadeLeg, assets.mats.darkTrim);
      legR.position.set(ox + 1.3, 0.52, 0);
      segGroup.add(board, legL, legR);
      group.add(segGroup);
      segs.push({ off: ox, group: segGroup, smashed: false });
    }
    dynamicGroup.add(group);
    roadblocks.push({ group, x: bx, z: bz, yaw, segs, life: 26 });
  };
  const resolveWorldStaticCollisions = (entity, radius) =>
    resolveWorldStaticCollisionsFast(entity, radius, buildingColliders, solidCircles, _staticHitBuf);
  const applyPropImpact = (entity, isPlayer, radius, dt) => {
    for (let i = 0; i < destructibleProps.length; i++) {
      const pr = destructibleProps[i];
      if (pr.smashed) {
        if (pr.type === "lamp" && pr.falling && pr.fallAngle < Math.PI * 0.5) {
          pr.fallAngle = Math.min(Math.PI * 0.5, pr.fallAngle + dt * 4.8);
          pr.mesh.rotation.x = pr.fallAxisX * pr.fallAngle;
          pr.mesh.rotation.z = pr.fallAxisZ * pr.fallAngle;
        } else if (pr.type === "hydrant" && pr.geyserTimer > 0) {
          pr.geyserTimer -= dt;
          if (Math.random() < dt * 18) {
            spawnParticle(pr.x, 0.5, pr.z, (Math.random() - 0.5) * 1.4, 6 + Math.random() * 4.5, (Math.random() - 0.5) * 1.4, assets.mats.heliSpot, 0.34, 0.55, 13, 0.7);
          }
        }
        continue;
      }
      const dx = entity.x - pr.x;
      const dz = entity.z - pr.z;
      const minD = radius + pr.radius;
      if (dx * dx + dz * dz < minD * minD) {
        const speed = Math.hypot(entity.vx || 0, entity.vz || 0);
        const mass = Math.max(800, Number(entity.mass || 1600));
        if (speed < 1.5 && pr.type !== "bush") {
          resolveCircleStaticCollision(entity, pr.x, pr.z, pr.radius, radius, 0.1);
          continue;
        }
        pr.smashed = true;
        const d = Math.hypot(dx, dz) || 1;
        const nx = dx / d;
        const nz = dz / d;
        const massSlow = THREE.MathUtils.clamp(1600 / mass, 0.2, 1.0);
        if (pr.type === "lamp") {
          pr.falling = true;
          pr.fallAxisX = -(entity.vz || nz) / Math.max(1, speed);
          pr.fallAxisZ = (entity.vx || nx) / Math.max(1, speed);
          if (pr.poolMesh) pr.poolMesh.visible = false;
          if (pr.bulbMesh) pr.bulbMesh.visible = false;
          entity.vx *= 1 - 0.14 * massSlow;
          entity.vz *= 1 - 0.14 * massSlow;
          if (isPlayer) {
            const crushSev = THREE.MathUtils.clamp((speed / 28) * 0.24 * massSlow, 0.05, 0.22);
            pl.hp = Math.max(0, pl.hp - Math.round(crushSev * 14 * activeMods.ramDamageMult));
            crushVehicle(pl, -nx * Math.cos(pl.yaw) + nz * Math.sin(pl.yaw), nx * -Math.sin(pl.yaw) + nz * -Math.cos(pl.yaw), crushSev);
          }
          for (let k = 0; k < 7; k++) spawnParticle(pr.x, 1.2, pr.z, (entity.vx || 0) * 0.3 + (Math.random() - 0.5) * 9, 3.5 + Math.random() * 5, (entity.vz || 0) * 0.3 + (Math.random() - 0.5) * 9, assets.mats.spark, 0.28, 0.42, 12, 0.1);
        } else if (pr.type === "hydrant") {
          pr.mesh.visible = false;
          pr.geyserTimer = 4.5;
          entity.vx *= 1 - 0.1 * massSlow;
          entity.vz *= 1 - 0.1 * massSlow;
          for (let k = 0; k < 9; k++) spawnParticle(pr.x, 0.7, pr.z, (Math.random() - 0.5) * 5, 5.5 + Math.random() * 5.5, (Math.random() - 0.5) * 5, assets.mats.heliSpot, 0.42, 0.65, 13, 0.6);
        } else if (pr.type === "bush") {
          pr.mesh.visible = false;
          entity.vx *= 0.97;
          entity.vz *= 0.97;
          for (let k = 0; k < 6; k++) spawnParticle(pr.x, 0.6, pr.z, (entity.vx || 0) * 0.4 + (Math.random() - 0.5) * 6, 2.2 + Math.random() * 3.5, (entity.vz || 0) * 0.4 + (Math.random() - 0.5) * 6, assets.mats.palmFrond, 0.34, 0.55, 9, 0.1);
        } else {
          pr.mesh.visible = false;
          entity.vx *= 1 - 0.08 * massSlow;
          entity.vz *= 1 - 0.08 * massSlow;
          for (let k = 0; k < 6; k++) spawnParticle(pr.x, 0.7, pr.z, (entity.vx || 0) * 0.4 + (Math.random() - 0.5) * 8, 3.5 + Math.random() * 5, (entity.vz || 0) * 0.4 + (Math.random() - 0.5) * 8, assets.mats.debris, 0.36, 0.55, 12, 0.2);
        }
        if (isPlayer) {
          runCash += Math.round(pr.cashValue * activeMods.cashMult);
          chaosScore += pr.type === "bush" ? 15 : 45;
          heatPoints += (pr.type === "bush" ? 0.3 : 1.4) * activeMods.heatRateMult;
          shakeAmp = Math.max(shakeAmp, pr.type === "bush" ? 0.08 : 0.26);
          audio?.playSmash?.();
          onHaptic?.("smash");
        }
      }
    }
  };
  const startRun = ({ driver, vehicleSpec, rackets, smuggling = null, initialHeatStars = 1 }) => {
    clearDynamicEntities();
    chunks.forEach((ch) => ch.dispose());
    chunks.clear();
    activeDriver = driver;
    activeMods = computeDriverGameplayMods(driver, rackets);
    activeSmuggling = smuggling;
    smuggleCompleted = false;
    elapsed = 0;
    runCash = activeMods.startingCash;
    pickedUpCash = 0;
    cashPickupsCount = 0;
    chaosScore = 0;
    policeWrecked = 0;
    roadblocksSmashed = 0;
    nearMisses = 0;
    nearMissCooldown = 0;
    cashStreak = 0;
    cashStreakTimer = 0;
    const startStars = Math.max(1, Math.min(3, Math.round(Number(initialHeatStars || 1))));
    heatPoints = startStars > 1 ? (startStars - 1) * 18 : 0;
    heatStars = startStars;
    bustedProgress = 0;
    shakeAmp = 0;
    policeSpawnTimer = 1.4;
    roadblockTimer = 10;
    hijackCooldownTimer = 0;
    invulnTimer = 0.5;
    heliTimer = 0;
    pl.x = 0;
    pl.z = 0;
    pl.vx = 0;
    pl.vz = -7;
    pl.yaw = 0;
    pl.yawVel = 0;
    pl.speed = 7;
    pl.steerSmooth = 0;
    pl.rollSmooth = 0;
    pl.rollVel = 0;
    pl.pitchSmooth = 0;
    pl.pitchVel = 0;
    pl.suspY = 0;
    pl.suspVelY = 0;
    hitStopTimer = 0;
    lastSurface = "road";
    pl.wheelSpin = 0;
    pl.driftCharge = 0;
    pl.boostTimer = 0;
    pl.driverFootMesh = buildCrewDriver3D(activeDriver, player, config, 1.05);
    pl.driverFootMesh.setSeated(false);
    pl.driverFootMesh.root.visible = false;
    dynamicGroup.add(pl.driverFootMesh.root);
    mountDriverInVehicle(vehicleSpec);
    syncChunksAround(0, 0);
    for (let i = 0; i < 4; i++) spawnCivilianCar();
    if (smuggling?.route?.worldDist) {
      const angle = (Math.random() - 0.5) * 1.4;
      const dist = Math.max(150, Number(smuggling.route.worldDist || 220));
      const tx = Math.round((Math.sin(angle) * dist) / CHUNK_SIZE) * CHUNK_SIZE;
      const tz = Math.round((-Math.cos(angle) * dist) / CHUNK_SIZE) * CHUNK_SIZE;
      smuggleTarget = { x: tx, z: tz, startDist: Math.hypot(tx, tz) };
      smuggleBeacon.position.set(tx, 0, tz);
      smuggleBeacon.visible = true;
      smuggleHapticTimer = 0.45;
      smuggleProximity = 0;
    } else {
      smuggleTarget = null;
      smuggleBeacon.visible = false;
      smuggleHapticTimer = 0;
      smuggleProximity = 0;
    }
    camTarget.x = pl.x;
    camTarget.z = pl.z;
    camera.position.set(CAM_OFF_X, CAM_OFF_Y, CAM_OFF_Z);
    camera.lookAt(0, 0, 0);
    running = true;
    audio?.unlock?.();
  };
  const setupPreviewScene = ({ driver, vehicleSpec, rackets }) => {
    clearDynamicEntities();
    if (chunks.size === 0) syncChunksAround(0, 0);
    activeDriver = driver;
    activeMods = computeDriverGameplayMods(driver, rackets);
    pl.x = 0;
    pl.z = 0;
    pl.yaw = -0.45;
    pl.speed = 0;
    pl.driverFootMesh = buildCrewDriver3D(activeDriver, player, config, 1.05);
    pl.driverFootMesh.setSeated(false);
    pl.driverFootMesh.root.visible = false;
    dynamicGroup.add(pl.driverFootMesh.root);
    if (vehicleSpec) mountDriverInVehicle(vehicleSpec);
    camTarget.x = 0;
    camTarget.z = 0;
    running = false;
  };
  const triggerEndRun = (reason) => {
    if (!running) return;
    running = false;
    audio?.updateContinuous?.({ active: false, inVehicle: false, speedRatio: 0, driftAmount: 0, policeCount: 0, heatStars: 1, elapsed });
    if (reason === "busted") {audio?.playBusted?.(); onHaptic?.("gameover");}
    const finalCash = Math.round(runCash);
    const collectedCash = Math.round(pickedUpCash);
    const dirtyCashReward = computeChaseDirtyReward({
      pickedUpCash: collectedCash,
      policeWrecked,
      roadblocksSmashed,
      nearMisses,
      heatStars,
      elapsed,
      cashMult: activeMods.cashMult,
    });
    const earnedXp = Math.round(45 + elapsed * 3.5 + policeWrecked * 28 + roadblocksSmashed * 12 + nearMisses * 6 + heatStars * 35 + finalCash * 0.04);
    onRunEnd?.({
      reason,
      busted: reason === "busted",
      runCash: finalCash,
      pickedUpCash: collectedCash,
      cashPickupsCount,
      dirtyCashReward,
      chaosScore: Math.round(chaosScore),
      policeWrecked,
      roadblocksSmashed,
      nearMisses,
      heatStars,
      elapsed: Math.max(1, Math.round(elapsed)),
      earnedXp,
      remainingMeters: smuggleTarget ? Math.max(0, Math.round((Math.hypot(smuggleTarget.x - pl.x, smuggleTarget.z - pl.z) / Math.max(1, smuggleTarget.startDist)) * (activeSmuggling?.route?.distanceM || 600))) : 0,
    });
  };
  const step = (dt) => {
    if (!running) {
      updateAtmosphere(dt, 0, 0);
      if (pl.vehicleMesh) {pl.yaw += dt * 0.32; pl.vehicleMesh.root.rotation.y = pl.yaw;}
      camera.position.set(CAM_OFF_X * 0.85, CAM_OFF_Y * 0.85, CAM_OFF_Z * 0.85);
      camera.lookAt(0, 0.8, 0);
      return;
    }
    if (hitStopTimer > 0) {
      hitStopTimer -= dt;
      updateAtmosphere(dt * 0.25, camTarget.x, camTarget.z);
      return;
    }
    elapsed += dt;
    if (hijackCooldownTimer > 0) hijackCooldownTimer -= dt;
    if (invulnTimer > 0) invulnTimer -= dt;
    if (onFootBustedGrace > 0) onFootBustedGrace -= dt;
    if (nearMissCooldown > 0) nearMissCooldown -= dt;
    if (cashStreakTimer > 0) {cashStreakTimer -= dt; if (cashStreakTimer <= 0) cashStreak = 0;}
    heatPoints += dt * 2.15 * activeMods.heatRateMult;
    const targetStar = heatPoints >= 155 ? 5 : heatPoints >= 100 ? 4 : heatPoints >= 58 ? 3 : heatPoints >= 24 ? 2 : 1;
    if (targetStar > heatStars) {
      heatStars = targetStar;
      audio?.playStarUp?.();
      onHaptic?.("nearMiss");
    }
    let steerAxis = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const isReversing = input.reverse || input.down || (input.left && input.right);
    if (input.left && input.right) steerAxis = 0;
    let driftAmount = 0;
    if (pl.inVehicle && pl.vehicleSpec) {
      const surface = computeSurfaceType(pl.x, pl.z, CHUNK_SIZE, HALF_ROAD, isOpenFieldChunk);
      if (surface !== lastSurface && (surface === "sidewalk" || lastSurface === "sidewalk")) {
        pl.suspVelY += Math.min(2.8, Math.abs(pl.speed) * 0.14);
      }
      lastSurface = surface;
      const hpRatioPre = pl.hp / Math.max(1, pl.maxHp);
      const prevBoost = pl.boostTimer;
      const dyn = stepVehicleBodyDynamics(pl, dt, { steerAxis, isReversing }, activeMods, surface, hpRatioPre);
      const { nFx, nFz, nRx, nRz, newVFwd, absFwd, slipRatio, brakingHard } = dyn;
      driftAmount = dyn.driftAmount;
      if (prevBoost <= 0 && pl.boostTimer > 0 && activeMods.turnExitBoost > 1) onHaptic?.("driftBoost");
      if (surface === "field" && absFwd > 8) {
        pl.suspVelY += (Math.random() - 0.5) * Math.min(1.6, absFwd * 0.06);
      }
      const staticHit = resolveWorldStaticCollisions(pl, (pl.vehicleSpec.width || 1.9) * 0.6);
      if (staticHit && staticHit.impact > 0.5) {
        pl.speed = pl.vx * nFx + pl.vz * nFz;
        if (staticHit.impact > 4.5 && invulnTimer <= 0) {
          const heavyArmor = Math.max(0.55, 1600 / Math.max(1200, pl.mass));
          const mult = staticHit.kind === "boulder" ? 1.25 : staticHit.kind === "tree" ? 1.15 : 1.0;
          const dmg = Math.max(2, Math.round((staticHit.impact - 2.5) * 0.92 * mult * heavyArmor * activeMods.ramDamageMult));
          const crushSev = THREE.MathUtils.clamp(((staticHit.impact - 2) / 26) * mult * heavyArmor, 0.08, 0.65);
          pl.hp = Math.max(0, pl.hp - dmg);
          crushVehicle(pl, staticHit.localDir.x, staticHit.localDir.z, crushSev, staticHit.nx * 5, staticHit.nz * 5);
          pl.suspVelY += Math.min(3.5, staticHit.impact * 0.16);
          shakeAmp = Math.max(shakeAmp, Math.min(1.15, staticHit.impact * 0.042));
          if (staticHit.impact > 18) hitStopTimer = 0.036;
          audio?.playCrash?.(Math.min(1, staticHit.impact / 22));
          onHaptic?.(staticHit.impact > 14 ? "hit" : "scrape");
          invulnTimer = 0.18;
          const hitMat = staticHit.kind === "tree" ? assets.mats.debris : assets.mats.spark;
          for (let sp = 0; sp < Math.min(10, Math.round(staticHit.impact * 0.45)); sp++) {
            spawnParticle(staticHit.contactX, 0.72, staticHit.contactZ, staticHit.nx * 3 + (Math.random() - 0.5) * 9, 3 + Math.random() * 4.5, staticHit.nz * 3 + (Math.random() - 0.5) * 9, hitMat, 0.26, 0.38, 10, 0);
          }
        }
      }
      if (pl.vehicleMesh) {
        pl.vehicleMesh.root.position.set(pl.x, 0, pl.z);
        pl.vehicleMesh.root.rotation.y = pl.yaw;
        pl.vehicleMesh.bodyGroup.rotation.z = pl.rollSmooth;
        pl.vehicleMesh.bodyGroup.rotation.x = pl.pitchSmooth;
        pl.vehicleMesh.bodyGroup.position.y = pl.suspY + (absFwd > 4 ? Math.sin(elapsed * (surface === "field" ? 34 : 26)) * (surface === "field" ? 0.032 : 0.015) * Math.min(1, absFwd / 22) : 0);
        pl.wheelSpin -= (newVFwd / 0.36) * dt;
        const fwg = pl.vehicleMesh.frontWheelGroups;
        for (let wIdx = 0; wIdx < fwg.length; wIdx++) fwg[wIdx].rotation.y = pl.steerSmooth * 0.46;
        const wsm = pl.vehicleMesh.wheelSpinMeshes;
        if (wsm) {
          for (let wIdx = 0; wIdx < wsm.length; wIdx++) wsm[wIdx].rotation.x = pl.wheelSpin;
        }
        if (pl.vehicleMesh.brakeLightMat) {pl.vehicleMesh.brakeLightMat.emissiveIntensity = brakingHard || isReversing ? 4.4 : 1.35;}
      }
      skidTimer -= dt;
      if ((slipRatio > 0.26 || brakingHard || (surface === "field" && absFwd > 13)) && absFwd > 6.5 && skidTimer <= 0) {
        skidTimer = 0.048;
        const halfTrack = (pl.vehicleSpec.width || 1.8) * 0.44;
        const rearDist = (pl.vehicleSpec.length || 3.6) * 0.32;
        const rOffX = nRx * halfTrack;
        const rOffZ = nRz * halfTrack;
        const bOffX = -nFx * rearDist;
        const bOffZ = -nFz * rearDist;
        if (surface !== "field") {
          spawnSkid(pl.x + bOffX - rOffX, pl.z + bOffZ - rOffZ, pl.yaw);
          spawnSkid(pl.x + bOffX + rOffX, pl.z + bOffZ + rOffZ, pl.yaw);
        }
        if ((slipRatio > 0.4 || surface === "field") && Math.random() < 0.78) {
          const sideSign = Math.random() > 0.5 ? 1 : -1;
          spawnParticle(
            pl.x + bOffX + rOffX * sideSign,
            0.24,
            pl.z + bOffZ + rOffZ * sideSign,
            (Math.random() - 0.5) * 1.6,
            0.9 + Math.random() * 1.0,
            (Math.random() - 0.5) * 1.6,
            surface === "field" ? assets.mats.fieldDust : assets.mats.driftSmoke,
            surface === "field" ? 0.42 : 0.34,
            0.48,
            -0.25,
            1.65
          );
        }
      }
      const hpRatio = pl.hp / Math.max(1, pl.maxHp);
      smokeTimer -= dt;
      if (hpRatio < 0.58 && smokeTimer <= 0) {
        smokeTimer = hpRatio < 0.28 ? 0.055 : 0.11;
        const hoodX = pl.x - Math.sin(pl.yaw) * 1.1;
        const hoodZ = pl.z - Math.cos(pl.yaw) * 1.1;
        spawnParticle(
          hoodX + (Math.random() - 0.5) * 0.6,
          1.05,
          hoodZ + (Math.random() - 0.5) * 0.6,
          (Math.random() - 0.5) * 1.4,
          2.6 + Math.random() * 1.8,
          (Math.random() - 0.5) * 1.4,
          assets.mats.smoke,
          0.42,
          0.7,
          -0.6,
          1.4
        );
        if (hpRatio < 0.28) {
          pl.burning = true;
          spawnParticle(
            hoodX + (Math.random() - 0.5) * 0.5,
            0.95,
            hoodZ + (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 1.2,
            3.2 + Math.random() * 1.5,
            (Math.random() - 0.5) * 1.2,
            Math.random() > 0.4 ? assets.mats.fire : assets.mats.fireCore,
            0.38,
            0.38,
            0,
            0.5
          );
        }
      }
      if (pl.burning) {pl.burnTimer += dt; if (pl.hp <= 0 || pl.burnTimer > 4.2) {bailOutOfVehicle(true);}} else if (pl.hp <= 0) {bailOutOfVehicle(true);}
    } else {
      let moveX = 0;
      let moveZ = 0;
      if (input.joyActive && (Math.abs(input.joyX) > 0.08 || Math.abs(input.joyZ) > 0.08)) {
        const sR = input.joyX;
        const sU = -input.joyZ;
        moveX = sR * 0.7071 - sU * 0.7071;
        moveZ = -sR * 0.7071 - sU * 0.7071;
      } else {
        const kbX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        const kbY = (input.up ? 1 : 0) - (input.down || input.reverse ? 1 : 0);
        if (kbX !== 0 || kbY !== 0) {moveX = kbX * 0.7071 - kbY * 0.7071; moveZ = -kbX * 0.7071 - kbY * 0.7071;}
      }
      const len = Math.hypot(moveX, moveZ);
      const sprint = activeMods.sprintSpeed;
      if (len > 0.05) {
        moveX /= len;
        moveZ /= len;
        pl.vx = moveX * sprint;
        pl.vz = moveZ * sprint;
        pl.speed = sprint;
        const targetYaw = Math.atan2(-moveX, -moveZ);
        const diff = wrapAngle(targetYaw - pl.yaw);
        pl.yaw = wrapAngle(pl.yaw + diff * Math.min(1, dt * 14));
      } else {
        pl.vx *= 0.8;
        pl.vz *= 0.8;
        pl.speed = Math.hypot(pl.vx, pl.vz);
      }
      pl.x += pl.vx * dt;
      pl.z += pl.vz * dt;
      resolveWorldStaticCollisions(pl, 0.75);
      if (pl.driverFootMesh) {
        pl.driverFootMesh.root.visible = true;
        pl.driverFootMesh.root.position.set(pl.x, 0, pl.z);
        pl.driverFootMesh.root.rotation.y = pl.yaw;
        pl.driverFootMesh.animateRun(elapsed, Math.min(1, pl.speed / sprint), steerAxis);
      }
    }
    syncChunksAround(pl.x, pl.z);
    if (pl.inVehicle) applyPropImpact(pl, true, (pl.vehicleSpec?.width || 1.9) * 0.62, dt);
    else {
      for (let i = 0; i < destructibleProps.length; i++) {
        const pr = destructibleProps[i];
        if (pr.smashed && pr.type === "lamp" && pr.falling && pr.fallAngle < Math.PI * 0.5) {
          pr.fallAngle = Math.min(Math.PI * 0.5, pr.fallAngle + dt * 4.8);
          pr.mesh.rotation.x = pr.fallAxisX * pr.fallAngle;
          pr.mesh.rotation.z = pr.fallAxisZ * pr.fallAngle;
        } else if (pr.smashed && pr.type === "hydrant" && pr.geyserTimer > 0) {
          pr.geyserTimer -= dt;
          if (Math.random() < dt * 18) spawnParticle(pr.x, 0.5, pr.z, (Math.random() - 0.5) * 1.4, 6 + Math.random() * 4.5, (Math.random() - 0.5) * 1.4, assets.mats.heliSpot, 0.34, 0.55, 13, 0.7);
        }
      }
    }
    for (let i = 0; i < parkedCars.length; i++) {
      const pk = parkedCars[i];
      if (pk.stolen) continue;
      const spd2 = (pk.vx || 0) * (pk.vx || 0) + (pk.vz || 0) * (pk.vz || 0);
      if (spd2 > 0.01 || Math.abs(pk.yawVel || 0) > 0.01) {
        pk.x += pk.vx * dt;
        pk.z += pk.vz * dt;
        pk.yaw = wrapAngle(pk.yaw + pk.yawVel * dt);
        pk.vx *= Math.exp(-3.4 * dt);
        pk.vz *= Math.exp(-3.4 * dt);
        pk.yawVel *= Math.exp(-4.2 * dt);
        resolveWorldStaticCollisions(pk, (pk.spec?.width || 1.9) * 0.6);
        pk.meshObj.root.position.set(pk.x - (pk.ox || 0), 0, pk.z - (pk.oz || 0));
        pk.meshObj.root.rotation.y = pk.yaw;
      }
      if (pl.inVehicle && Math.abs(pk.x - pl.x) < 7 && Math.abs(pk.z - pl.z) < 7) {
        const hit = resolveDualCircleVehicleCollision(pl, pk, 0.25);
        if (hit && hit.impact > 1.2) {
          const dmgPl = Math.round(hit.impact * 0.65 * hit.massRatioA * activeMods.ramDamageMult);
          const dmgPk = Math.round(hit.impact * 0.95 * hit.massRatioB);
          if (invulnTimer <= 0 && dmgPl > 2) {
            pl.hp = Math.max(0, pl.hp - dmgPl);
            invulnTimer = 0.16;
          }
          pk.hp = Math.max(0, (pk.hp || 100) - dmgPk);
          const sevA = THREE.MathUtils.clamp((hit.impact / 26) * hit.massRatioA, 0.06, 0.52);
          const sevB = THREE.MathUtils.clamp((hit.impact / 22) * hit.massRatioB, 0.08, 0.65);
          crushVehicle(pl, hit.localA.x, hit.localA.z, sevA, hit.nx * 4, hit.nz * 4);
          crushVehicle(pk, hit.localB.x, hit.localB.z, sevB, -hit.nx * 4, -hit.nz * 4);
          shakeAmp = Math.max(shakeAmp, Math.min(0.95, hit.impact * 0.036));
          if (hit.impact > 16) hitStopTimer = 0.032;
          audio?.playCrash?.(Math.min(1, hit.impact / 20));
          onHaptic?.("hit");
          for (let sp = 0; sp < 5; sp++) spawnParticle(hit.contactX, 0.8, hit.contactZ, (Math.random() - 0.5) * 9, 3.5 + Math.random() * 3, (Math.random() - 0.5) * 9, assets.mats.spark, 0.28, 0.36, 10, 0);
          if (pk.hp <= 0 && !pk.wrecked) {
            pk.wrecked = true;
            pk.stolen = true;
            pk.meshObj.headlightBeam.visible = false;
            pk.meshObj.primaryMat?.color?.set?.("#18181b");
            spawnExplosion(pk.x, pk.z);
          }
        }
      } else if (!pl.inVehicle && Math.abs(pk.x - pl.x) < 4.5 && Math.abs(pk.z - pl.z) < 4.5) {
        resolveCircleStaticCollision(pl, pk.x, pk.z, (pk.spec?.width || 1.9) * 0.6, 0.65, 0.05);
      }
    }
    for (let i = 0; i < cashPickups.length; i++) {
      const pk = cashPickups[i];
      if (pk.collected) continue;
      pk.mesh.rotation.y = elapsed * 2.4 + pk.phase;
      pk.mesh.position.y = 0.85 + Math.sin(elapsed * 3.5 + pk.phase) * 0.2;
      if (Math.hypot(pl.x - pk.x, pl.z - pk.z) < (pl.inVehicle ? 2.65 : 1.9)) {
        pk.collected = true;
        pk.mesh.visible = false;
        cashStreak = Math.min(10, cashStreak + 1);
        cashStreakTimer = 4.5;
        const rawPickup = Math.round(pk.value);
        const streakBonus = 1 + cashStreak * 0.08;
        const gain = Math.round(pk.value * activeMods.cashMult * streakBonus);
        pickedUpCash += rawPickup;
        cashPickupsCount += 1;
        runCash += gain;
        chaosScore += pk.isLoot ? 120 : 40;
        audio?.playCash?.(cashStreak);
        onHaptic?.("coin");
        for (let k = 0; k < 5; k++) {spawnParticle(pk.x, 1.0, pk.z, (Math.random() - 0.5) * 4, 4 + Math.random() * 3, (Math.random() - 0.5) * 4, assets.mats.spark, 0.28, 0.42, 4, 0);}
      }
    }
    if (civilianCars.length < 7 && Math.random() < dt * 1.9) spawnCivilianCar();
    for (let i = civilianCars.length - 1; i >= 0; i--) {
      const c = civilianCars[i];
      stepCivilianTraffic(c, dt, pl, CHUNK_SIZE);
      c.yaw = wrapAngle(c.yaw + c.yawVel * dt);
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      c.speed = Math.hypot(c.vx, c.vz);
      const cHit = resolveWorldStaticCollisions(c, (c.spec?.width || 1.9) * 0.6);
      if (cHit && cHit.impact > 7) {
        c.hp -= Math.round(cHit.impact * 1.15);
        c.stunTimer = 1.2;
        crushVehicle(c, cHit.localDir.x, cHit.localDir.z, THREE.MathUtils.clamp(cHit.impact / 24, 0.1, 0.6));
      }
      applyPropImpact(c, false, (c.spec?.width || 1.9) * 0.58, dt);
      for (let pIdx = 0; pIdx < parkedCars.length; pIdx++) {
        const pk = parkedCars[pIdx];
        if (pk.stolen || Math.abs(pk.x - c.x) > 6.5 || Math.abs(pk.z - c.z) > 6.5) continue;
        const pHit = resolveDualCircleVehicleCollision(c, pk, 0.24);
        if (pHit && pHit.impact > 5) {
          c.stunTimer = 1.0;
          crushVehicle(c, pHit.localA.x, pHit.localA.z, THREE.MathUtils.clamp(pHit.impact / 28, 0.08, 0.45));
          crushVehicle(pk, pHit.localB.x, pHit.localB.z, THREE.MathUtils.clamp(pHit.impact / 28, 0.08, 0.45));
        }
      }
      c.meshObj.root.position.set(c.x, 0, c.z);
      c.meshObj.root.rotation.y = c.yaw;
      const cwsm = c.meshObj.wheelSpinMeshes;
      if (cwsm) {
        const cSpin = (c.speed / 0.36) * dt;
        for (let wIdx = 0; wIdx < cwsm.length; wIdx++) cwsm[wIdx].rotation.x -= cSpin;
      }
      const cdx = c.x - pl.x;
      const cdz = c.z - pl.z;
      const cDist2 = cdx * cdx + cdz * cdz;
      if (cDist2 > 6400) {
        dynamicGroup.remove(c.meshObj.root);
        c.meshObj.dispose();
        civilianCars.splice(i, 1);
        continue;
      }
      if (pl.inVehicle && cDist2 < 49) {
        const hit = resolveDualCircleVehicleCollision(pl, c, 0.26);
        if (hit && hit.impact > 1.0) {
          c.nearMissed = true;
          const dmgPl = Math.round(hit.impact * 0.72 * hit.massRatioA * activeMods.ramDamageMult);
          const dmgCiv = Math.round(hit.impact * 1.1 * hit.massRatioB);
          if (invulnTimer <= 0 && dmgPl > 2) {
            pl.hp = Math.max(0, pl.hp - dmgPl);
            invulnTimer = 0.16;
          }
          c.hp -= dmgCiv;
          c.stunTimer = 1.45;
          crushVehicle(pl, hit.localA.x, hit.localA.z, THREE.MathUtils.clamp((hit.impact / 26) * hit.massRatioA, 0.06, 0.55), hit.nx * 5, hit.nz * 5);
          crushVehicle(c, hit.localB.x, hit.localB.z, THREE.MathUtils.clamp((hit.impact / 20) * hit.massRatioB, 0.1, 0.65), -hit.nx * 5, -hit.nz * 5);
          shakeAmp = Math.max(shakeAmp, Math.min(1.0, hit.impact * 0.04));
          if (hit.impact > 16) hitStopTimer = 0.034;
          audio?.playCrash?.(Math.min(1, hit.impact / 20));
          onHaptic?.("hit");
          for (let sp = 0; sp < 5; sp++) spawnParticle(hit.contactX, 0.85, hit.contactZ, (Math.random() - 0.5) * 9, 3.5 + Math.random() * 3, (Math.random() - 0.5) * 9, assets.mats.spark, 0.3, 0.36, 10, 0);
        } else if (!c.nearMissed && nearMissCooldown <= 0 && cDist2 < 23 && Math.abs(pl.speed) > 15) {
          c.nearMissed = true;
          nearMissCooldown = 0.45;
          nearMisses += 1;
          chaosScore += 55;
          runCash += Math.round(35 * activeMods.cashMult);
          onHaptic?.("steer");
        }
      }
      if (c.hp <= 0) {
        c.meshObj.headlightBeam.visible = false;
        c.meshObj.primaryMat?.color?.set?.("#18181b");
        wrecks.push({ meshObj: c.meshObj, x: c.x, z: c.z, life: 11 });
        civilianCars.splice(i, 1);
        chaosScore += 90;
        spawnExplosion(c.x, c.z);
      }
    }
    policeSpawnTimer -= dt;
    if (policeSpawnTimer <= 0) {spawnPoliceUnit(); policeSpawnTimer = Math.max(1.3, 3.8 - heatStars * 0.5);}
    roadblockTimer -= dt;
    if (heatStars >= 3 && roadblockTimer <= 0) {spawnRoadblock(); roadblockTimer = Math.max(7, 13 - heatStars * 1.4);}
    for (let i = roadblocks.length - 1; i >= 0; i--) {
      const rb = roadblocks[i];
      rb.life -= dt;
      if (rb.life <= 0 || Math.hypot(rb.x - pl.x, rb.z - pl.z) > 85 || rb.segs.every((s) => s.smashed)) {
        dynamicGroup.remove(rb.group);
        roadblocks.splice(i, 1);
        continue;
      }
      const ax = Math.cos(rb.yaw);
      const az = -Math.sin(rb.yaw);
      for (let sIdx = 0; sIdx < rb.segs.length; sIdx++) {
        const seg = rb.segs[sIdx];
        if (seg.smashed) continue;
        const sx = rb.x + ax * seg.off;
        const sz = rb.z + az * seg.off;
        if (pl.inVehicle) {
          const hit = resolveSegmentBarricadeCollision(pl, sx, sz, rb.yaw, 1.85, (pl.vehicleSpec?.width || 1.9) * 0.58);
          if (hit) {
            seg.smashed = true;
            if (seg.group) seg.group.visible = false;
            const massScale = THREE.MathUtils.clamp(2000 / Math.max(1200, pl.mass), 0.25, 1.0);
            pl.vx *= 1 - 0.36 * massScale;
            pl.vz *= 1 - 0.36 * massScale;
            pl.hp = Math.max(0, pl.hp - Math.round(20 * massScale * activeMods.ramDamageMult));
            crushVehicle(pl, hit.localDir.x, hit.localDir.z, 0.32 * massScale);
            chaosScore += 95;
            roadblocksSmashed += 1;
            runCash += Math.round(75 * activeMods.cashMult);
            shakeAmp = Math.max(shakeAmp, 0.72 * massScale + 0.18);
            if (massScale > 0.55) hitStopTimer = 0.028;
            audio?.playCrash?.(0.85);
            onHaptic?.("smash");
            for (let k = 0; k < 8; k++) spawnParticle(hit.contactX, 0.9, hit.contactZ, pl.vx * 0.35 + (Math.random() - 0.5) * 11, 4 + Math.random() * 5, pl.vz * 0.35 + (Math.random() - 0.5) * 11, assets.mats.debris, 0.4, 0.62, 12, 0.3);
          }
        }
        for (let uIdx = 0; uIdx < policeUnits.length && !seg.smashed; uIdx++) {
          const pu = policeUnits[uIdx];
          const pHit = resolveSegmentBarricadeCollision(pu, sx, sz, rb.yaw, 1.85, (pu.spec?.width || 1.9) * 0.58);
          if (pHit) {
            seg.smashed = true;
            if (seg.group) seg.group.visible = false;
            pu.vx *= 0.68;
            pu.vz *= 0.68;
            pu.hp -= 16;
            crushVehicle(pu, pHit.localDir.x, pHit.localDir.z, 0.26);
          }
        }
        for (let cIdx = 0; cIdx < civilianCars.length && !seg.smashed; cIdx++) {
          const cv = civilianCars[cIdx];
          const cHit = resolveSegmentBarricadeCollision(cv, sx, sz, rb.yaw, 1.85, (cv.spec?.width || 1.9) * 0.58);
          if (cHit) {
            seg.smashed = true;
            if (seg.group) seg.group.visible = false;
            cv.vx *= 0.6;
            cv.vz *= 0.6;
            cv.hp -= 20;
            cv.stunTimer = 1.1;
            crushVehicle(cv, cHit.localDir.x, cHit.localDir.z, 0.32);
          }
        }
      }
    }
    if (heatStars >= 5) {
      heliTimer += dt;
      if (!heliUnit && heliTimer >= activeMods.heliDelayBonus) {
        heliUnit = buildHelicopterMesh(assets);
        heliUnit.root.position.set(pl.x + 28, 0, pl.z - 28);
        dynamicGroup.add(heliUnit.root);
      }
    }
    if (heliUnit) {
      heliUnit.mainRotor.rotation.y += dt * 26;
      heliUnit.tailRotor.rotation.x += dt * 32;
      const hx = THREE.MathUtils.damp(heliUnit.root.position.x, pl.x + Math.sin(elapsed * 0.7) * 5, 1.8, dt);
      const hz = THREE.MathUtils.damp(heliUnit.root.position.z, pl.z + Math.cos(elapsed * 0.7) * 5, 1.8, dt);
      heliUnit.root.position.set(hx, 0, hz);
      heliUnit.air.rotation.y = Math.atan2(-(pl.x - hx), -(pl.z - hz));
      heliUnit.spotPool.position.set(pl.x - hx, 0.09, pl.z - hz);
    }
    let closePoliceCount = 0;
    for (let i = policeUnits.length - 1; i >= 0; i--) {
      const u = policeUnits[i];
      if (u.ramCooldown > 0) u.ramCooldown -= dt;
      const dx = pl.x - u.x;
      const dz = pl.z - u.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 84) {
        dynamicGroup.remove(u.meshObj.root);
        u.meshObj.dispose();
        policeUnits.splice(i, 1);
        continue;
      }
      if (dist < (pl.inVehicle ? 8.2 : 4.2)) closePoliceCount++;
      const copSurface = computeSurfaceType(u.x, u.z, CHUNK_SIZE, HALF_ROAD, isOpenFieldChunk);
      stepPoliceChaseAI(u, dt, pl, copSurface, dist, i);
      u.yaw = wrapAngle(u.yaw + (u.yawVel || 0) * dt);
      u.x += u.vx * dt;
      u.z += u.vz * dt;
      u.speed = Math.hypot(u.vx, u.vz);
      const bHit = resolveWorldStaticCollisions(u, (u.spec.width || 1.9) * 0.6);
      if (bHit && bHit.impact > 8) {
        u.hp -= Math.round(bHit.impact * 1.15);
        u.stunTimer = 0.55;
        crushVehicle(u, bHit.localDir.x, bHit.localDir.z, THREE.MathUtils.clamp(bHit.impact / 24, 0.08, 0.55));
      }
      applyPropImpact(u, false, (u.spec.width || 1.9) * 0.58, dt);
      for (let cIdx = 0; cIdx < civilianCars.length; cIdx++) {
        const c = civilianCars[cIdx];
        if (Math.abs(c.x - u.x) > 7 || Math.abs(c.z - u.z) > 7) continue;
        const cHit = resolveDualCircleVehicleCollision(u, c, 0.24);
        if (cHit && cHit.impact > 4) {
          c.stunTimer = 1.1;
          c.hp -= Math.round(cHit.impact * 0.75 * cHit.massRatioB);
          u.hp -= Math.round(cHit.impact * 0.45 * cHit.massRatioA);
          crushVehicle(u, cHit.localA.x, cHit.localA.z, THREE.MathUtils.clamp(cHit.impact / 30, 0.06, 0.4));
          crushVehicle(c, cHit.localB.x, cHit.localB.z, THREE.MathUtils.clamp(cHit.impact / 26, 0.08, 0.5));
        }
      }
      for (let pIdx = 0; pIdx < parkedCars.length; pIdx++) {
        const pk = parkedCars[pIdx];
        if (pk.stolen || Math.abs(pk.x - u.x) > 7 || Math.abs(pk.z - u.z) > 7) continue;
        const pHit = resolveDualCircleVehicleCollision(u, pk, 0.24);
        if (pHit && pHit.impact > 4) {
          u.hp -= Math.round(pHit.impact * 0.35 * pHit.massRatioA);
          crushVehicle(u, pHit.localA.x, pHit.localA.z, THREE.MathUtils.clamp(pHit.impact / 32, 0.05, 0.35));
          crushVehicle(pk, pHit.localB.x, pHit.localB.z, THREE.MathUtils.clamp(pHit.impact / 28, 0.06, 0.45));
        }
      }
      for (let j = i - 1; j >= 0; j--) {
        const other = policeUnits[j];
        if (Math.abs(other.x - u.x) > 7 || Math.abs(other.z - u.z) > 7) continue;
        const oHit = resolveDualCircleVehicleCollision(u, other, 0.22);
        if (oHit && oHit.impact > 5) {
          u.hp -= Math.round(oHit.impact * 0.55 * oHit.massRatioA);
          other.hp -= Math.round(oHit.impact * 0.55 * oHit.massRatioB);
          u.stunTimer = 0.4;
          other.stunTimer = 0.4;
          crushVehicle(u, oHit.localA.x, oHit.localA.z, THREE.MathUtils.clamp(oHit.impact / 30, 0.06, 0.42));
          crushVehicle(other, oHit.localB.x, oHit.localB.z, THREE.MathUtils.clamp(oHit.impact / 30, 0.06, 0.42));
        }
      }
      if (pl.inVehicle && Math.abs(u.x - pl.x) < 7.5 && Math.abs(u.z - pl.z) < 7.5) {
        const pHit = resolveDualCircleVehicleCollision(pl, u, 0.26);
        if (pHit && pHit.impact > 0.8 && u.ramCooldown <= 0) {
          u.ramCooldown = 0.26;
          const copMult = u.tier === "tank" ? 1.85 : u.tier === "swat" ? 1.3 : u.tier === "federal" ? 1.15 : 1.0;
          const dmgPl = Math.round(pHit.impact * 0.78 * pHit.massRatioA * copMult * activeMods.ramDamageMult);
          const dmgCop = Math.max(8, Math.round(pHit.impact * 1.25 * pHit.massRatioB * (pl.mass >= 3500 ? 1.45 : 1)));
          if (invulnTimer <= 0 && dmgPl > 2) {
            pl.hp = Math.max(0, pl.hp - dmgPl);
            invulnTimer = 0.16;
          }
          u.hp -= dmgCop;
          if (pHit.impact > 9 && u.tier !== "tank") u.stunTimer = 0.65;
          crushVehicle(pl, pHit.localA.x, pHit.localA.z, THREE.MathUtils.clamp((pHit.impact / 26) * pHit.massRatioA, 0.08, 0.58), pHit.nx * 5, pHit.nz * 5);
          crushVehicle(u, pHit.localB.x, pHit.localB.z, THREE.MathUtils.clamp((pHit.impact / 20) * pHit.massRatioB, 0.1, 0.68), -pHit.nx * 5, -pHit.nz * 5);
          pl.suspVelY += Math.min(3.0, pHit.impact * 0.15);
          shakeAmp = Math.max(shakeAmp, Math.min(1.1, pHit.impact * 0.044));
          if (pHit.impact > 17) hitStopTimer = 0.036;
          audio?.playCrash?.(Math.min(1, pHit.impact / 20));
          onHaptic?.("hit");
          for (let sp = 0; sp < 6; sp++) spawnParticle(pHit.contactX, 0.9, pHit.contactZ, (Math.random() - 0.5) * 9, 4 + Math.random() * 2.5, (Math.random() - 0.5) * 9, assets.mats.spark, 0.32, 0.36, 9, 0.2);
        }
      } else if (!pl.inVehicle && dist < 1.95 && dist > 0.001 && onFootBustedGrace <= 0) {
        bustedProgress = Math.min(1, bustedProgress + dt * 1.35);
        pl.x += (dx / dist) * 0.35;
        pl.z += (dz / dist) * 0.35;
      }
      if (u.hp <= 0) {
        policeWrecked += 1;
        chaosScore += u.tier === "tank" ? 600 : 180;
        runCash += Math.round((u.tier === "tank" ? 450 : 140) * activeMods.cashMult);
        heatPoints += 6 * activeMods.heatRateMult;
        u.meshObj.primaryMat?.color?.set?.("#18181b");
        if (u.meshObj.redPool) u.meshObj.redPool.visible = false;
        if (u.meshObj.bluePool) u.meshObj.bluePool.visible = false;
        wrecks.push({ meshObj: u.meshObj, x: u.x, z: u.z, life: 11 });
        policeUnits.splice(i, 1);
        spawnExplosion(u.x, u.z);
        continue;
      }
      u.meshObj.root.position.set(u.x, 0, u.z);
      u.meshObj.root.rotation.y = u.yaw;
      const uwsm = u.meshObj.wheelSpinMeshes;
      if (uwsm) {
        const uSpin = (u.speed / 0.36) * dt;
        for (let wIdx = 0; wIdx < uwsm.length; wIdx++) uwsm[wIdx].rotation.x -= uSpin;
      }
      const flash = Math.sin(elapsed * 14 + u.sirenPhase) > 0;
      if (u.meshObj.sirenRedMat) u.meshObj.sirenRedMat.emissiveIntensity = flash ? 3.2 : 0.15;
      if (u.meshObj.sirenBlueMat) u.meshObj.sirenBlueMat.emissiveIntensity = flash ? 0.15 : 3.2;
      if (u.meshObj.redPool) u.meshObj.redPool.visible = flash;
      if (u.meshObj.bluePool) u.meshObj.bluePool.visible = !flash;
    }
    nearestHijackTarget = null;
    if (!pl.inVehicle) {
      let bestDist = activeMods.hijackRadius;
      for (let i = 0; i < parkedCars.length; i++) {
        const pk = parkedCars[i];
        if (pk.stolen) continue;
        const d = Math.hypot(pk.x - pl.x, pk.z - pl.z);
        if (d < bestDist) {bestDist = d; nearestHijackTarget = { kind: "parked", ref: pk, x: pk.x, z: pk.z, yaw: pk.yaw, name: pk.spec.name };}
      }
      for (let i = 0; i < civilianCars.length; i++) {
        const c = civilianCars[i];
        const d = Math.hypot(c.x - pl.x, c.z - pl.z);
        if (d < bestDist) {bestDist = d; nearestHijackTarget = { kind: "civilian", ref: c, x: c.x, z: c.z, yaw: c.yaw, name: c.spec.name };}
      }
      for (let i = 0; i < policeUnits.length; i++) {
        const u = policeUnits[i];
        if (u.tier === "tank") continue;
        const d = Math.hypot(u.x - pl.x, u.z - pl.z);
        if (d < bestDist) {bestDist = d; nearestHijackTarget = { kind: "police", ref: u, x: u.x, z: u.z, yaw: u.yaw, name: u.spec.name };}
      }
    }
    if (nearestHijackTarget) {
      hijackRingMesh.visible = true;
      hijackRingMesh.position.set(nearestHijackTarget.x, 0.14, nearestHijackTarget.z);
      const pulse = 1 + Math.sin(elapsed * 8) * 0.09;
      hijackRingMesh.scale.setScalar(pulse);
    } else {hijackRingMesh.visible = false;}
    const isStoppedOrCornered = pl.inVehicle ? closePoliceCount > 0 && Math.hypot(pl.vx, pl.vz) < 4.4 : closePoliceCount > 0 && onFootBustedGrace <= 0;
    if (isStoppedOrCornered) {const rate = (0.32 + Math.min(0.45, closePoliceCount * 0.14)) / activeMods.bustedDelayMult; bustedProgress = Math.min(1, bustedProgress + dt * rate);} else {bustedProgress = Math.max(0, bustedProgress - dt * 0.55);}
    if (bustedProgress > 0.04) {
      bustedRingMesh.visible = true;
      bustedRingMesh.position.set(pl.x, 0.16, pl.z);
      bustedRingMesh.scale.setScalar(0.8 + bustedProgress * 0.65);
    } else {bustedRingMesh.visible = false;}
    if (bustedProgress >= 1) {triggerEndRun("busted"); return;}
    if (smuggleTarget && !smuggleCompleted) {
      const dRem = Math.hypot(smuggleTarget.x - pl.x, smuggleTarget.z - pl.z);
      beaconRing.rotation.z = elapsed * 2.2;
      beaconInnerRing.rotation.z = -elapsed * 3.4;
      const ringPulse = 1 + Math.sin(elapsed * 5.2) * 0.12;
      beaconRing.scale.setScalar(2.2 * ringPulse);
      if (dRem < 6.5) {
        smuggleCompleted = true;
        running = false;
        audio?.playCash?.(5);
        onSmuggleVictory?.({heatLevel: heatStars, wrecked: policeWrecked, elapsed, pickedUpCash: Math.round(pickedUpCash), cashPickupsCount,});
        return;
      }
    }
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {p.mesh.visible = false; continue;}
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.15, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rotSpeed * dt;
      p.mesh.rotation.y += p.rotSpeed * dt;
      if (p.grow !== 0) {const s = p.mesh.scale.x + p.grow * dt; p.mesh.scale.setScalar(Math.max(0.05, s));}
    }
    for (let i = 0; i < MAX_SKIDS; i++) {const s = skidPool[i]; if (s.life > 0) {s.life -= dt; if (s.life <= 0) s.mesh.visible = false;}}
    for (let i = wrecks.length - 1; i >= 0; i--) {
      wrecks[i].life -= dt;
      if (wrecks[i].life <= 0) {
        dynamicGroup.remove(wrecks[i].meshObj.root);
        wrecks[i].meshObj.dispose();
        wrecks.splice(i, 1);
      }
    }
    const leadX = pl.vx * 0.28;
    const leadZ = pl.vz * 0.28;
    camTarget.x = THREE.MathUtils.damp(camTarget.x, pl.x + leadX, 6.2, dt);
    camTarget.z = THREE.MathUtils.damp(camTarget.z, pl.z + leadZ, 6.2, dt);
    let sx = 0;
    let sz = 0;
    if (shakeAmp > 0.01) {
      sx = (Math.random() - 0.5) * shakeAmp * 2;
      sz = (Math.random() - 0.5) * shakeAmp * 2;
      shakeAmp = Math.max(0, shakeAmp - dt * 2.8);
    }
    camera.position.set(camTarget.x + CAM_OFF_X + sx, CAM_OFF_Y, camTarget.z + CAM_OFF_Z + sz);
    camera.lookAt(camTarget.x + sx * 0.4, 0, camTarget.z + sz * 0.4);
    if (smuggleTarget && !smuggleCompleted && running) {
      const dNow = Math.hypot(smuggleTarget.x - pl.x, smuggleTarget.z - pl.z);
      smuggleProximity = THREE.MathUtils.clamp(1 - dNow / Math.max(40, smuggleTarget.startDist), 0, 1);
      const interval = THREE.MathUtils.lerp(1.45, 0.14, Math.pow(smuggleProximity, 1.35));
      smuggleHapticTimer -= dt;
      if (smuggleHapticTimer <= 0) {
        smuggleHapticTimer = interval;
        onHaptic?.("proximity", smuggleProximity);
      }
    } else {
      smuggleProximity = 0;
    }
    updateAtmosphere(dt, camTarget.x, camTarget.z);
    const speedRatio = Math.min(1, Math.abs(pl.speed) / Math.max(12, (pl.vehicleSpec?.speed || 26) * activeMods.speedScale));
    audio?.updateContinuous?.({active: true, inVehicle: pl.inVehicle, speedRatio, driftAmount, policeCount: policeUnits.length, heatStars, elapsed,});
    hudTimer -= dt;
    if (hudTimer <= 0) {
      hudTimer = 0.085;
      const nextStarThreshold = heatStars === 1 ? 24 : heatStars === 2 ? 58 : heatStars === 3 ? 100 : heatStars === 4 ? 155 : 155;
      const prevStarThreshold = heatStars === 1 ? 0 : heatStars === 2 ? 24 : heatStars === 3 ? 58 : heatStars === 4 ? 100 : 155;
      const heatPct = heatStars >= 5 ? 100 : Math.max(0, Math.min(100, ((heatPoints - prevStarThreshold) / Math.max(1, nextStarThreshold - prevStarThreshold)) * 100));
      let smuggleRemainingM = 0;
      if (smuggleTarget) {
        const dNow = Math.hypot(smuggleTarget.x - pl.x, smuggleTarget.z - pl.z);
        smuggleRemainingM = Math.max(0, Math.round((dNow / Math.max(1, smuggleTarget.startDist)) * (activeSmuggling?.route?.distanceM || 600)));
      }
      const liveDirtyReward = computeChaseDirtyReward({
        pickedUpCash: Math.round(pickedUpCash),
        policeWrecked,
        roadblocksSmashed,
        nearMisses,
        heatStars,
        elapsed,
        cashMult: activeMods.cashMult,
      });
      onHudUpdate?.({
        runCash: Math.round(runCash),
        pickedUpCash: Math.round(pickedUpCash),
        cashPickupsCount,
        dirtyReward: liveDirtyReward,
        multiplier: 1,
        heatStars,
        heatPct: Math.round(heatPct),
        hp: Math.max(0, Math.round(pl.hp)),
        maxHp: Math.max(1, Math.round(pl.maxHp)),
        inVehicle: pl.inVehicle,
        vehicleName: pl.inVehicle ? pl.vehicleSpec?.name || "Vehicle" : "On Foot",
        burning: pl.burning,
        bustedPct: Math.round(bustedProgress * 100),
        canHijack: Boolean(nearestHijackTarget),
        hijackName: nearestHijackTarget?.name || "",
        policeWrecked,
        roadblocksSmashed,
        nearMisses,
        cashStreak,
        speedKmh: Math.round(Math.abs(pl.speed || 0) * 3.9),
        driftCharge: Number((pl.driftCharge || 0).toFixed(2)),
        boostActive: (pl.boostTimer || 0) > 0.05,
        elapsed: Math.floor(elapsed),
        smuggleRemainingM,
        smuggleProximity: Number(smuggleProximity.toFixed(3)),
      });
    }
  };
  let frameId = 0;
  let disposed = false;
  let lastTs = performance.now();
  const afterDraw = (cb) => {
    const gl = renderer.getContext();
    if (gl && typeof gl.fenceSync === "function") {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {if (sync) gl.deleteSync(sync); return;}
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {frameId = window.setTimeout(poll, 5);} else {if (sync) gl.deleteSync(sync); frameId = window.setTimeout(cb, 80);}
      };
      frameId = window.setTimeout(poll, 5);
    } else {frameId = window.setTimeout(cb, 80);}
  };
  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    step(dt);
    const snapX = Math.round(pl.x / 56) * 56;
    const snapZ = Math.round(pl.z / 56) * 56;
    aaaDecor.group.position.set(snapX, 0, snapZ);
    const atmoNow = getAtmosphere ? getAtmosphere() : { mapHour: 13.0, mapWeather: "clear" };
    const nightF = computeNightLightFactor(atmoNow.mapHour);
    const rainF = atmoNow.mapWeather === "rain" || atmoNow.mapWeather === "thunderstorm" ? 1 : atmoNow.mapWeather === "drizzle" ? 0.5 : atmoNow.mapWeather === "rainbow_clearing" ? 0.35 : 0;
    aaaDecor.update(now * 0.001, dt, nightF);
    postPipeline.render(now * 0.001, dt, { nightFactor: nightF, rainFactor: rainF });
    if (isSoftwareGl) afterDraw(tick); else frameId = requestAnimationFrame(tick);
  };
  if (!isSoftwareGl) {
    try {renderer.compile(scene, camera);} catch {
      // ignore
    }
  }
  frameId = requestAnimationFrame(tick);
  const resizeObs = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateCameraSize) : null;
  resizeObs?.observe(container);
  window.addEventListener("resize", updateCameraSize);
  return {
    startRun,
    setupPreviewScene,
    stopRun() {
      running = false;
      audio?.updateContinuous?.({ active: false, inVehicle: false, speedRatio: 0, driftAmount: 0, policeCount: 0, heatStars: 1, elapsed });
    },
    setInput(patch) {Object.assign(input, patch);},
    triggerExitOrHijack() {if (!running) return; if (pl.inVehicle) {if (hijackCooldownTimer <= 0) bailOutOfVehicle(false);} else {tryHijackNearest();}},
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs?.disconnect();
      window.removeEventListener("resize", updateCameraSize);
      clearDynamicEntities();
      chunks.forEach((ch) => ch.dispose());
      chunks.clear();
      beaconRingMat.dispose();
      beaconInnerRingMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      mistGeo.dispose();
      mistMat.dispose();
      aaaDecor.dispose();
      postPipeline.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost, false);
      studioEnv.dispose();
      assets.disposeAll();
      releaseWebGLRenderer(renderer, container);
      resumeCityCanvas();
    },
  };
}
