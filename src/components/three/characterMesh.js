import * as THREE from "three";
import { getSurfaceTextureSet } from "./proceduralTextures";
import {
  buildBeardGeo,
  buildCapDomeGeo,
  buildEarGeo,
  buildForearmGeo,
  buildHairCropGeo,
  buildHandGeo,
  buildHeadGeo,
  buildNeckGeo,
  buildPelvisGeo,
  buildShoeGeo,
  buildShinGeo,
  buildThighGeo,
  buildTorsoGeo,
  buildUpperArmGeo,
} from "./lowPolyBody";

export const darken = (hex, k = 0.7) => {
  const n = parseInt(String(hex || "#777777").replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * k)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * k)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * k)));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

export const blendHex = (a, b, t = 0.5) => {
  const na = parseInt(String(a || "#777777").replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const nb = parseInt(String(b || "#777777").replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const r = Math.round(((na >> 16) & 255) * (1 - t) + ((nb >> 16) & 255) * t);
  const g = Math.round(((na >> 8) & 255) * (1 - t) + ((nb >> 8) & 255) * t);
  const bl = Math.round((na & 255) * (1 - t) + (nb & 255) * t);
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
};

const cyl = (rt, rb, h, seg) => new THREE.CylinderGeometry(rt, rb, h, seg, 1);

export const G = {
  torsoMale: buildTorsoGeo(false),
  torsoFemale: buildTorsoGeo(true),
  pelvisMale: buildPelvisGeo(false),
  pelvisFemale: buildPelvisGeo(true),
  neckMale: buildNeckGeo(false),
  neckFemale: buildNeckGeo(true),
  sleeveShortMale: buildUpperArmGeo(false, "sleeve"),
  upperArmBareMale: buildUpperArmGeo(false, "lowerBare"),
  upperArmLongMale: buildUpperArmGeo(false, "full"),
  forearmMale: buildForearmGeo(false),
  handLMale: buildHandGeo(-1, false),
  handRMale: buildHandGeo(1, false),
  thighFullMale: buildThighGeo(false, "full"),
  thighShortsTopMale: buildThighGeo(false, "shortsTop"),
  thighShortsKneeMale: buildThighGeo(false, "shortsKnee"),
  shinMale: buildShinGeo(false),
  shoeUpperMale: buildShoeGeo(false, "upper"),
  shoeSoleMale: buildShoeGeo(false, "sole"),
  sleeveShortFemale: buildUpperArmGeo(true, "sleeve"),
  upperArmBareFemale: buildUpperArmGeo(true, "lowerBare"),
  upperArmLongFemale: buildUpperArmGeo(true, "full"),
  forearmFemale: buildForearmGeo(true),
  handLFemale: buildHandGeo(-1, true),
  handRFemale: buildHandGeo(1, true),
  thighFullFemale: buildThighGeo(true, "full"),
  thighShortsTopFemale: buildThighGeo(true, "shortsTop"),
  thighShortsKneeFemale: buildThighGeo(true, "shortsKnee"),
  shinFemale: buildShinGeo(true),
  shoeUpperFemale: buildShoeGeo(true, "upper"),
  shoeSoleFemale: buildShoeGeo(true, "sole"),
  earL: buildEarGeo(-1),
  earR: buildEarGeo(1),
  hairCrop: buildHairCropGeo(false),
  hairFade: buildHairCropGeo(true),
  highTopFade: cyl(0.088, 0.084, 0.128, 16),
  spaceBun: new THREE.SphereGeometry(0.056, 14, 10),
  bandanaWrap: cyl(0.098, 0.102, 0.056, 16),
  fedoraBrim: cyl(0.174, 0.180, 0.013, 20),
  fedoraCrown: cyl(0.088, 0.106, 0.098, 18),
  fedoraBand: cyl(0.103, 0.106, 0.022, 18),
  capDome: buildCapDomeGeo(),
  capVisor: new THREE.BoxGeometry(0.148, 0.012, 0.096, 4, 1, 3),
  beanieCuff: cyl(0.095, 0.096, 0.036, 16),
  kufiBody: cyl(0.092, 0.097, 0.088, 16),
  kufiTrim: cyl(0.099, 0.099, 0.018, 16),
  afro: new THREE.IcosahedronGeometry(0.125, 2),
  afroLobe: new THREE.IcosahedronGeometry(0.068, 1),
  spike: new THREE.ConeGeometry(0.024, 0.072, 8),
  lock: new THREE.CapsuleGeometry(0.0125, 0.145, 4, 8),
  longHair: cyl(0.096, 0.112, 0.185, 14),
  rowRidge: new THREE.CapsuleGeometry(0.0115, 0.155, 4, 8),
  bun: new THREE.SphereGeometry(0.052, 12, 10),
  ponytail: cyl(0.028, 0.012, 0.16, 10),
  cuff: cyl(0.016, 0.016, 0.014, 10),
  ring: new THREE.TorusGeometry(0.022, 0.0042, 8, 16),
  hoop: new THREE.TorusGeometry(0.023, 0.0038, 8, 16),
  noseRing: new THREE.TorusGeometry(0.0085, 0.0022, 8, 14),
  lensRound: cyl(0.020, 0.020, 0.006, 16),
  moustache: new THREE.CapsuleGeometry(0.007, 0.044, 4, 8),
  goatee: new THREE.CapsuleGeometry(0.018, 0.024, 4, 10),
  chain: new THREE.TorusGeometry(0.076, 0.0085, 8, 20),
  chainInner: new THREE.TorusGeometry(0.064, 0.0062, 8, 18),
  pad: new THREE.SphereGeometry(0.062, 12, 10),
  fingerProx: new THREE.CapsuleGeometry(0.0046, 0.015, 4, 8),
  fingerDist: new THREE.CapsuleGeometry(0.0040, 0.012, 4, 8),
  thumbProx: new THREE.CapsuleGeometry(0.0056, 0.014, 4, 8),
  thumbDist: new THREE.CapsuleGeometry(0.0048, 0.011, 4, 8),
  knuckle: new THREE.SphereGeometry(0.0050, 8, 6),
  eyeBall: new THREE.SphereGeometry(0.012, 12, 10),
  irisDisc: cyl(0.0062, 0.0062, 0.0024, 12),
  lipRoll: new THREE.CapsuleGeometry(0.0042, 0.028, 4, 8),
  collarRing: new THREE.TorusGeometry(0.074, 0.011, 8, 18),
  watchCase: cyl(0.015, 0.015, 0.008, 14),
  box: new THREE.BoxGeometry(1, 1, 1),
};

G.lensRound.rotateX(Math.PI / 2);
G.irisDisc.rotateX(Math.PI / 2);
G.rowRidge.rotateX(Math.PI / 2);
G.moustache.rotateZ(Math.PI / 2);
G.lipRoll.rotateZ(Math.PI / 2);
G.collarRing.rotateX(Math.PI / 2);
G.watchCase.rotateZ(Math.PI / 2);
G.lock.translate(0, -0.082, 0);
G.ponytail.translate(0, -0.074, 0);
G.fingerProx.translate(0, -0.011, 0);
G.fingerDist.translate(0, -0.009, 0);
G.thumbProx.translate(0, -0.010, 0);
G.thumbDist.translate(0, -0.008, 0);

const _headCache = new Map();
export function getHeadGeo(face = "oval", nose = "broad", female = false) {
  const key = `${face}_${nose}_${female ? "f" : "m"}`;
  let geo = _headCache.get(key);
  if (!geo) {
    const f = FACE_SPEC[face] || FACE_SPEC.oval;
    const noseDims = {
      button: { noseW: 0.88, noseL: 0.78 },
      broad: { noseW: 1.15, noseL: 0.96 },
      hook: { noseW: 0.92, noseL: 1.20 },
      big: { noseW: 1.24, noseL: 1.16 },
      pointy: { noseW: 0.82, noseL: 1.22 },
    }[nose] || { noseW: 1.0, noseL: 1.0 };
    geo = buildHeadGeo({
      sx: f.sx,
      sy: f.sy,
      sz: f.sz,
      jawW: f.jawW,
      noseW: noseDims.noseW,
      noseL: noseDims.noseL,
      female,
    });
    _headCache.set(key, geo);
  }
  return geo;
}

const _beardCache = new Map();
export function getBeardGeo(kind = "full", jawW = 1.0) {
  const key = `${kind}_${jawW.toFixed(2)}`;
  let geo = _beardCache.get(key);
  if (!geo) {
    geo = buildBeardGeo(kind, jawW);
    _beardCache.set(key, geo);
  }
  return geo;
}

const SURFACE_PROPS = {
  cotton: { roughness: 0.88, metalness: 0.02, bumpScale: 0.010 },
  hoodie: { roughness: 0.93, metalness: 0.01, bumpScale: 0.014 },
  denim: { roughness: 0.90, metalness: 0.03, bumpScale: 0.016 },
  kente: { roughness: 0.76, metalness: 0.07, bumpScale: 0.017 },
  hawaiian: { roughness: 0.80, metalness: 0.02, bumpScale: 0.011 },
  leather: { roughness: 0.40, metalness: 0.08, bumpScale: 0.013 },
  tactical: { roughness: 0.74, metalness: 0.12, bumpScale: 0.015 },
  sneaker_mesh: { roughness: 0.78, metalness: 0.04, bumpScale: 0.013 },
  skin: { roughness: 0.56, metalness: 0.02, bumpScale: 0.005 },
  hair_coils: { roughness: 0.66, metalness: 0.06, bumpScale: 0.026 },
  hair_braids: { roughness: 0.58, metalness: 0.08, bumpScale: 0.028 },
  gunmetal: { roughness: 0.30, metalness: 0.88, bumpScale: 0.008 },
  blade_steel: { roughness: 0.16, metalness: 0.96, bumpScale: 0.006 },
  wood_walnut: { roughness: 0.52, metalness: 0.04, bumpScale: 0.013 },
  polymer_grip: { roughness: 0.82, metalness: 0.08, bumpScale: 0.020 },
  flat: { roughness: 0.65, metalness: 0.04, bumpScale: 0 },
};

const _matCache = new Map();

export function mat(color, vc = false, surface = "cotton", overrides = null) {
  const rOver = overrides?.roughness ?? "";
  const mOver = overrides?.metalness ?? "";
  const eOver = overrides?.emissive ?? "";
  const key = `${color}_${vc ? 1 : 0}_${surface}_${rOver}_${mOver}_${eOver}`;
  let m = _matCache.get(key);
  if (!m) {
    const sp = SURFACE_PROPS[surface] || SURFACE_PROPS.cotton;
    const tex = surface === "flat" ? null : getSurfaceTextureSet(surface);
    m = new THREE.MeshStandardMaterial({
      color,
      vertexColors: vc,
      roughness: overrides?.roughness ?? sp.roughness,
      metalness: overrides?.metalness ?? sp.metalness,
      map: tex?.map || null,
      bumpMap: tex?.bumpMap || null,
      bumpScale: tex?.bumpMap ? sp.bumpScale : 0,
      roughnessMap: tex?.roughnessMap || null,
      side: THREE.DoubleSide,
      ...(overrides?.emissive
        ? {
            emissive: new THREE.Color(overrides.emissive),
            emissiveIntensity: overrides.emissiveIntensity ?? 1.0,
          }
        : {}),
    });
    _matCache.set(key, m);
  }
  return m;
}

export function skinMat(color, vc = true) {
  return mat(color, vc, "skin");
}

export function clothMat(color, style = "cotton", vc = true) {
  const s = String(style || "cotton").toLowerCase();
  let surface = "cotton";
  if (s.includes("hoodie") || s.includes("fleece")) surface = "hoodie";
  else if (s.includes("denim") || s.includes("jean") || s.includes("cargo") || s.includes("pants")) surface = "denim";
  else if (s.includes("kente") || s.includes("stripe")) surface = "kente";
  else if (s.includes("hawaiian") || s.includes("floral")) surface = "hawaiian";
  else if (s.includes("leather") || s.includes("biker") || s.includes("boot")) surface = "leather";
  else if (s.includes("armor") || s.includes("tactical") || s.includes("bomber") || s.includes("backpack")) surface = "tactical";
  else if (s.includes("sneaker") || s.includes("slipon") || s.includes("shoe")) surface = "sneaker_mesh";
  return mat(color, vc, surface);
}

export function hairMat(color, braided = false, vc = false) {
  return mat(color, vc, braided ? "hair_braids" : "hair_coils");
}

export function leatherMat(color, vc = false) {
  return mat(color, vc, "leather");
}

export function metalMat(color, roughness = 0.28, metalness = 0.88) {
  return mat(color, false, "gunmetal", { roughness, metalness });
}

export function woodMat(color) {
  return mat(color, false, "wood_walnut");
}

export function gripMat(color) {
  return mat(color, false, "polymer_grip");
}

export function bladeMat(color) {
  return mat(color, false, "blade_steel");
}

const _glassMats = new Map();
export function glassMat(color, opacity = 0.52) {
  const key = `${color}_${opacity}`;
  let m = _glassMats.get(key);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    _glassMats.set(key, m);
  }
  return m;
}

const _emissiveMats = new Map();
export function emissivePropMat(colorHex, emissiveHex = colorHex, intensity = 2.2) {
  const key = `${colorHex}_${emissiveHex}_${intensity}`;
  let m = _emissiveMats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: new THREE.Color(emissiveHex),
      emissiveIntensity: intensity,
      roughness: 0.28,
      metalness: 0.22,
      side: THREE.DoubleSide,
    });
    _emissiveMats.set(key, m);
  }
  return m;
}

export const BUILD_SPEC = {
  skinny:   { w: 0.86, torsoZ: 0.88, belly: 0.84, arm: 0.84, leg: 0.85 },
  slim:     { w: 0.93, torsoZ: 0.94, belly: 0.91, arm: 0.91, leg: 0.92 },
  regular:  { w: 1.00, torsoZ: 1.00, belly: 1.00, arm: 1.00, leg: 1.00 },
  muscular: { w: 1.15, torsoZ: 1.10, belly: 0.98, arm: 1.22, leg: 1.13 },
  brute:    { w: 1.26, torsoZ: 1.20, belly: 1.12, arm: 1.34, leg: 1.24 },
  heavy:    { w: 1.18, torsoZ: 1.26, belly: 1.28, arm: 1.20, leg: 1.20 },
  belly:    { w: 1.08, torsoZ: 1.24, belly: 1.38, arm: 1.06, leg: 1.08 },
  chubby:   { w: 1.13, torsoZ: 1.20, belly: 1.32, arm: 1.12, leg: 1.14 },
  curvy:    { w: 0.96, torsoZ: 1.04, belly: 0.94, hips: 1.18, arm: 0.94, leg: 1.08 },
};

export const HEIGHT_SCALE = { tiny: 0.88, short: 0.94, average: 1.00, tall: 1.07, towering: 1.14 };

export const FACE_SPEC = {
  oval:      { sx: 0.98, sy: 1.01, sz: 0.98, jawW: 0.94 },
  long:      { sx: 0.92, sy: 1.09, sz: 0.97, jawW: 0.88 },
  round:     { sx: 1.07, sy: 0.95, sz: 1.02, jawW: 1.06 },
  square:    { sx: 1.03, sy: 0.99, sz: 0.99, jawW: 1.14 },
  heavy_jaw: { sx: 1.04, sy: 1.00, sz: 1.00, jawW: 1.24 },
  narrow:    { sx: 0.89, sy: 1.05, sz: 0.95, jawW: 0.82 },
};

export function voxelLook(look = {}, gear = {}) {
  const o = {
    top: "#1f2023",
    bottom: "#4a5568",
    shoes: "#6b4f3a",
    top_style: "tee",
    bottom_style: "shorts",
    shoe_style: "sneakers",
    pattern: "skull",
    under: "#18181b",
    ...(look.outfit || {}),
  };
  if (gear.top) Object.assign(o, { top: gear.top.color, top_style: gear.top.style || "tee", pattern: gear.top.pattern || o.pattern });
  if (gear.bottom) Object.assign(o, { bottom: gear.bottom.color, bottom_style: gear.bottom.style || "pants" });
  if (gear.shoes) Object.assign(o, { shoes: gear.shoes.color, shoe_style: gear.shoes.style || o.shoe_style });
  const hairStyle = look.hair || (look.gender === "female" ? "ponytail" : "spiky");
  const topStyle = String(o.top_style || look.outerwear || "tee");
  const bottomStyle = String(o.bottom_style || "shorts");
  const shoeStyle = String(o.shoe_style || "sneakers");
  const pattern = String(o.pattern || "plain");
  return {
    skin: look.skin || "#c18a5e",
    top: o.top,
    under: o.under || "#18181b",
    bottom: o.bottom,
    shoes: o.shoes,
    hair: look.hair_color || "#5a3a1a",
    hairStyle,
    female: look.gender === "female",
    bald: hairStyle === "bald",
    beard: look.beard || "none",
    build: look.build || "regular",
    height: look.height || "average",
    face: look.face || "oval",
    nose: look.nose || "broad",
    brows: look.brows || (look.gender === "female" ? "thin" : "thick"),
    ears: look.ears || "normal",
    marks: look.marks || "none",
    glasses: look.glasses || "none",
    outerwearStyle: look.outerwear || topStyle,
    topStyle,
    bottomStyle,
    shoeStyle,
    pattern,
    skullTee: pattern === "skull" || topStyle === "open_hawaiian" || topStyle === "hoodie" || topStyle === "skull_tee",
    hawaiian: pattern === "floral" || topStyle === "open_hawaiian" || topStyle === "closed_hawaiian",
    openFront: topStyle === "open_hawaiian" || topStyle === "open_shirt" || topStyle === "hoodie" || topStyle === "jacket",
    backpack: Boolean(look.backpack || o.backpack || look.accessory === "backpack"),
    accessoryStyle: look.accessory || (gear.drip ? "cuban_link" : "none"),
    roleProp: look.roleProp || look.role || "none",
    shorts: bottomStyle.includes("shorts"),
    casualShorts: bottomStyle === "casual_shorts",
    cargoShorts: bottomStyle === "cargo_shorts" || (bottomStyle.includes("shorts") && bottomStyle !== "casual_shorts"),
    hood: topStyle === "hoodie" || look.outerwear === "street_hoodie",
    jacket:
      topStyle === "jacket" ||
      topStyle === "open_shirt" ||
      topStyle === "open_hawaiian" ||
      topStyle === "hoodie" ||
      ["biker_jacket", "mobster_overcoat", "track_jacket", "badged_bomber", "velvet_blazer"].includes(String(look.outerwear || "")),
    stripes: pattern === "stripes" || pattern === "kente",
    stripeColor: pattern === "kente" ? "#d4af37" : "#d4d4d8",
    shades: !!look.glasses && look.glasses !== "none",
    hat: gear.hat ? { model: gear.hat.model, color: gear.hat.color } : look.hat ? (typeof look.hat === "object" ? look.hat : { model: "cap", color: "#374151" }) : null,
    melee: gear.melee ? { model: gear.melee.model, color: gear.melee.color } : null,
    primary: gear.primary ? { model: gear.primary.model, color: gear.primary.color } : null,
    secondary: gear.secondary ? { model: gear.secondary.model, color: gear.secondary.color } : null,
    chain: !!gear.drip || ["silver_chain", "cuban_link", "double_chain", "razor_pendant"].includes(String(look.accessory || "")),
    expression: look.expression || "neutral",
    backdropTone: look.backdropTone || "",
    heatAlert: Boolean(look.heatAlert),
    rivalryWar: Boolean(look.rivalryWar),
  };
}

const SKINS = ["#e8be9e", "#d49e7a", "#b67b52", "#8d5531", "#5a3825", "#3b2219"];
const HAIR_COLS = ["#5c3a21", "#3b2314", "#18181b", "#784421", "#b22222", "#d4af37"];
const MALE_HAIRS = ["spiky", "messy", "fade", "textured_crop", "afro", "dreads", "cornrows", "flat_top_fade"];
const FEMALE_HAIRS = ["ponytail", "braids", "long", "space_buns", "cornrows", "afro", "dreads"];
const FACES = ["oval", "long", "round", "square", "heavy_jaw", "narrow"];
const NOSES = ["button", "broad", "hook", "big", "pointy"];
const GLASSES = ["blue_frames", "none", "square", "round", "shades", "none"];
const MARKS = ["none", "none", "none", "scar", "mole", "freckles"];
const MODULAR_OUTFIT_TEMPLATES = [
  { top: "#2b7cb3", under: "#18181b", bottom: "#526069", shoes: "#6e4e37", top_style: "open_hawaiian", bottom_style: "cargo_shorts", shoe_style: "sneakers", pattern: "floral" },
  { top: "#c53b34", under: "#18181b", bottom: "#434c54", shoes: "#b7793c", top_style: "closed_hawaiian", bottom_style: "cargo_pants", shoe_style: "boots", pattern: "floral" },
  { top: "#1f2024", under: "#18181b", bottom: "#526069", shoes: "#5a3e2b", top_style: "skull_tee", bottom_style: "cargo_shorts", shoe_style: "sneakers", pattern: "skull" },
  { top: "#3d444d", under: "#18181b", bottom: "#374151", shoes: "#27272a", top_style: "hoodie", bottom_style: "casual_shorts", shoe_style: "slipons", pattern: "skull" },
  { top: "#1e6f8c", under: "#18181b", bottom: "#475569", shoes: "#6e4e37", top_style: "open_hawaiian", bottom_style: "cargo_pants", shoe_style: "sneakers", pattern: "floral" },
];

export function deterministicLook(seed = "crew", gender = "male") {
  let h = 2166136261;
  const s = String(seed || "crew");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const pick = (arr, shift = 0) => arr[((h >>> shift) >>> 0) % arr.length];
  const fem = gender === "female";
  const outfitTemplate = pick(MODULAR_OUTFIT_TEMPLATES, 23);
  const useCap = ((h >>> 25) & 3) === 2;
  return {
    gender: fem ? "female" : "male",
    skin: pick(SKINS, 1),
    hair: pick(fem ? FEMALE_HAIRS : MALE_HAIRS, 3),
    hair_color: pick(HAIR_COLS, 5),
    build: fem ? pick(["slim", "curvy", "regular"], 7) : pick(["regular", "slim", "muscular"], 7),
    height: pick(["short", "average", "average", "tall"], 9),
    face: pick(FACES, 11),
    nose: pick(NOSES, 13),
    brows: fem ? "thin" : pick(["thick", "bushy", "thin"], 15),
    ears: "normal",
    marks: pick(MARKS, 17),
    glasses: useCap ? "none" : pick(GLASSES, 19),
    beard: fem ? "none" : pick(["none", "none", "none", "stubble", "goatee"], 21),
    hat: useCap ? { model: "cap", color: "#4b5563" } : null,
    backpack: ((h >>> 27) & 3) === 1,
    outfit: { ...outfitTemplate },
  };
}

export function resolveCrewGear(crew, player, config) {
  const out = {};
  const loadout = crew?.loadout || {};
  const gearCatalog = config?.gear || [];
  const pools = [
    ...(Array.isArray(player?.gear) ? player.gear : []),
    ...(Array.isArray(crew?.initial_gear) ? crew.initial_gear : []),
  ];
  Object.entries(loadout).forEach(([slot, uidOrDef]) => {
    if (!uidOrDef) return;
    if (typeof uidOrDef === "object" && uidOrDef.slot === slot) {
      out[slot] = uidOrDef;
      return;
    }
    const gi = pools.find((g) => g.uid === uidOrDef || g.id === uidOrDef);
    const def = gi ? gearCatalog.find((g) => g.id === gi.id) || gi : gearCatalog.find((g) => g.id === uidOrDef);
    if (def && (!def.slot || def.slot === slot)) out[slot] = def;
  });
  return out;
}

export function resolveCharacterLook({ gender = "male", look = null, gear = null, crew = null, player = null, config = null, boss = false } = {}) {
  let rawLook = look;
  let rawGear = gear;
  if ((boss || (!crew && !look && player)) && player) {
    rawLook = {
      ...(player.avatar || {}),
      ...(look || {}),
      outfit: { ...(player.avatar?.outfit || {}), ...(look?.outfit || {}) },
    };
    const bossGear = resolveCrewGear({ loadout: player.loadout }, player, config);
    rawGear = rawGear ? { ...bossGear, ...rawGear } : bossGear;
  } else if (crew) {
    const g = crew.look?.gender || crew.gender || gender || "male";
    const base = deterministicLook(crew.id || crew.name || g, g);
    rawLook = crew.look ? { ...base, ...crew.look, gender: crew.look.gender || g } : base;
    if (!rawGear) rawGear = resolveCrewGear(crew, player, config);
  } else if (!rawLook) {
    const g = gender === "female" ? "female" : "male";
    rawLook = {
      gender: g,
      skin: "#5a3825",
      hair: g === "female" ? "ponytail" : "fade",
      hair_color: "#111111",
      build: g === "female" ? "curvy" : "regular",
      height: "average",
      face: "oval",
      nose: "broad",
      brows: g === "female" ? "thin" : "thick",
      ears: "normal",
      marks: "none",
      glasses: "none",
      beard: "none",
    };
  }
  const resolvedGender = rawLook?.gender === "female" ? "female" : "male";
  return { gender: resolvedGender, vLook: voxelLook(rawLook || {}, rawGear || {}) };
}
