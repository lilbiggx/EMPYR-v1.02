import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Procedural 3D Nature & Material Showcase Generators
 * 100% code-generated (zero external texture/model dependencies, zero 404s):
 * - Displacement mapping heightfield + cracked stratified rock geometry & PBR maps
 * - Recursive fractal branching tree generator (trunk -> limbs -> branches -> twigs)
 * - Alpha-masked botanical cutout cards (broadleaf clusters, arching ferns, hanging vines)
 * - Procedural PBR textures (wood grain planks, furrowed tree bark, velvety moss)
 * - 2D Directional Flow Map texture (waterfall splash radial outflow -> river current)
 * - Soft radial mist & water-spray particle sprite texture
 */

// ---------------------------------------------------------------------------
// Deterministic Hash, Tileable Value Noise, FBM & Worley Cracks
// ---------------------------------------------------------------------------

function hash2D(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function tileableValueNoise(u: number, v: number, period: number, seed: number): number {
  const x = ((u % 1) + 1) % 1 * period;
  const y = ((v % 1) + 1) % 1 * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((ix % period) + period) % period;
  const iy0 = ((iy % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;

  const a = hash2D(ix0, iy0, seed);
  const b = hash2D(ix1, iy0, seed);
  const c = hash2D(ix0, iy1, seed);
  const d = hash2D(ix1, iy1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function tileableFBM(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += tileableValueNoise(u, v, period, seed + o * 97) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Tileable Worley / Voronoi cell edge distance (F2 - F1) for realistic rock fracture cracks.
 * Returns { edge: 0 at crack center -> 1 inside rock slab, cellId: 0..1 }.
 */
function tileableVoronoiCrack(u: number, v: number, cells: number, seed: number): { edge: number; cellId: number } {
  const gx = ((u % 1) + 1) % 1 * cells;
  const gy = ((v % 1) + 1) % 1 * cells;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  let d1 = 1e9;
  let d2 = 1e9;
  let bestId = 0;

  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const cx = ix + ox;
      const cy = iy + oy;
      const wcx = ((cx % cells) + cells) % cells;
      const wcy = ((cy % cells) + cells) % cells;
      const jx = 0.14 + hash2D(wcx, wcy, seed) * 0.72;
      const jy = 0.14 + hash2D(wcx, wcy, seed + 53) * 0.72;
      const px = cx + jx;
      const py = cy + jy;
      const dx = px - gx;
      const dy = py - gy;
      const d = Math.hypot(dx, dy);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        bestId = hash2D(wcx, wcy, seed + 131);
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return { edge: Math.max(0, Math.min(1, d2 - d1)), cellId: bestId };
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-6, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates an OpenGL (+Y up) tangent-space normal map from a seamless float heightfield [0..1].
 */
function buildNormalTextureFromHeight(
  heightField: Float32Array,
  size: number,
  strength: number
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const tl = heightField[ym * size + xm];
      const t = heightField[ym * size + x];
      const tr = heightField[ym * size + xp];
      const l = heightField[y * size + xm];
      const r = heightField[y * size + xp];
      const bl = heightField[yp * size + xm];
      const b = heightField[yp * size + x];
      const br = heightField[yp * size + xp];

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dX;
      const ny = -dY;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * size + x) * 4;
      data[idx] = clampByte((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = clampByte((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = clampByte((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(
  data: Uint8Array<ArrayBuffer>,
  size: number,
  isColorSRGB: boolean,
  repeat = true
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  if (isColorSRGB) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// 1. Procedural PBR Texture Bundles (Wood Grain, Bark, Moss, Cracked Rock)
// ---------------------------------------------------------------------------

export interface ProceduralPBRTextureSet {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  displacementMap: THREE.DataTexture;
  dispose: () => void;
}

/**
 * Evaluates cracked stratified cliff height in [0..1] (shared by CPU vertex displacement
 * and GPU displacement/normal maps so silhouette and shading align seamlessly).
 */
export function sampleCrackedRockHeight(u: number, v: number, seed = 4109): number {
  const warpX = (tileableFBM(u, v, 4, 3, seed + 17) - 0.5) * 0.14;
  const warpY = (tileableFBM(u + 0.37, v + 0.21, 4, 3, seed + 31) - 0.5) * 0.14;
  const wu = u + warpX;
  const wv = v + warpY;

  const majorCrack = tileableVoronoiCrack(wu, wv, 5, seed);
  const minorCrack = tileableVoronoiCrack(wu * 1.1, wv * 1.1, 11, seed + 89);

  // Deep sharp fissure carvings along Voronoi boundaries
  const crack1 = smoothstep(0.018, 0.14, majorCrack.edge);
  const crack2 = smoothstep(0.012, 0.095, minorCrack.edge);
  const fissure = crack1 * (0.68 + 0.32 * crack2);

  // Horizontal geological cliff strata ledges
  const strataPhase = wv * 7.0 + tileableFBM(wu, wv, 3, 2, seed + 149) * 1.8;
  const strata = 0.5 + 0.5 * Math.sin(strataPhase * Math.PI * 2);
  const microGrain = tileableFBM(u, v, 16, 3, seed + 223);

  const slabElevation = 0.38 + majorCrack.cellId * 0.32 + strata * 0.18 + microGrain * 0.12;
  return Math.max(0.02, Math.min(1.0, slabElevation * (0.16 + 0.84 * fissure)));
}

/**
 * Procedural Cracked Rock Cliff PBR Set (Albedo + Displacement + Tangent Normal + Roughness)
 * Features deeply carved dark rock fractures, stratified granite/basalt shelves, and crevice moss.
 */
export function createCrackedRockDisplacementPBR(size = 256, seed = 4109): ProceduralPBRTextureSet {
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const dispData = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const h = sampleCrackedRockHeight(u, v, seed);
      heights[y * size + x] = h;

      const micro = tileableFBM(u, v, 12, 3, seed + 311);
      const mossNoise = tileableFBM(u, v, 6, 3, seed + 409);
      const crackDark = smoothstep(0.14, 0.42, h);
      const ridgeBright = smoothstep(0.68, 0.96, h);

      // Warm dark granite + Ashanti laterite-streaked basalt palette
      let r = (66 + micro * 34 + ridgeBright * 28) * (0.36 + 0.64 * crackDark);
      let g = (62 + micro * 30 + ridgeBright * 25) * (0.36 + 0.64 * crackDark);
      let b = (58 + micro * 24 + ridgeBright * 22) * (0.38 + 0.62 * crackDark);

      // Clinging damp emerald moss along mid-crevices & ledges
      const mossMask = smoothstep(0.54, 0.78, mossNoise) * smoothstep(0.24, 0.62, h) * (1 - ridgeBright * 0.65);
      r = r * (1 - mossMask * 0.68) + 48 * mossMask * 0.68;
      g = g * (1 - mossMask * 0.68) + 102 * mossMask * 0.68;
      b = b * (1 - mossMask * 0.68) + 44 * mossMask * 0.68;

      const idx = (y * size + x) * 4;
      albedoData[idx] = clampByte(r);
      albedoData[idx + 1] = clampByte(g);
      albedoData[idx + 2] = clampByte(b);
      albedoData[idx + 3] = 255;

      // Cracks are rougher/occluded, smooth rock facets slightly damp/reflective near waterfall
      const rough = clampByte((0.62 + (1 - h) * 0.30 + mossMask * 0.14) * 255);
      roughData[idx] = rough;
      roughData[idx + 1] = rough;
      roughData[idx + 2] = rough;
      roughData[idx + 3] = 255;

      const dispByte = clampByte(h * 255);
      dispData[idx] = dispByte;
      dispData[idx + 1] = dispByte;
      dispData[idx + 2] = dispByte;
      dispData[idx + 3] = 255;
    }
  }

  const map = finalizeDataTexture(albedoData, size, true, true);
  const roughnessMap = finalizeDataTexture(roughData, size, false, true);
  const displacementMap = finalizeDataTexture(dispData, size, false, true);
  const normalMap = buildNormalTextureFromHeight(heights, size, 5.2);

  return {
    map,
    normalMap,
    roughnessMap,
    displacementMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      displacementMap.dispose();
    },
  };
}

/**
 * Procedural Weathered Hardwood Plank Grain Texture (Albedo + Normal + Roughness + Displacement)
 * Visible concentric growth rings, knots, board seams, and warm teak/iroko decking tone.
 */
export function createProceduralWoodGrainPBR(size = 256, seed = 731): ProceduralPBRTextureSet {
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const dispData = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);

  const plankCount = 6;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    const plankF = v * plankCount;
    const plankIdx = Math.floor(plankF);
    const localV = plankF - plankIdx;
    // Crisp dark recessed bevel seam between planks
    const seam = smoothstep(0.0, 0.045, localV) * smoothstep(0.0, 0.045, 1 - localV);
    const plankShift = hash2D(plankIdx, 3, seed) * 3.7;
    const plankTone = 0.88 + hash2D(plankIdx, 11, seed) * 0.24;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Elongated wood-grain rings with gentle FBM flow + occasional wood knot swirl
      const flow = tileableFBM(u * 0.5 + plankShift, v * 2.5, 4, 3, seed + plankIdx * 17);
      const knotX = (hash2D(plankIdx, 29, seed) * 0.7 + 0.15);
      const knotY = 0.35 + hash2D(plankIdx, 37, seed) * 0.3;
      const kdx = (u - knotX) * 2.2;
      const kdy = (localV - knotY) * 1.1;
      const knotDist = Math.hypot(kdx, kdy);
      const knotWarp = Math.exp(-knotDist * knotDist * 28.0) * 1.85;

      const ringVal = Math.sin(((localV * 5.2 + flow * 2.3 + knotWarp) * Math.PI * 2));
      const grain = 0.5 + 0.5 * ringVal;
      const fineFiber = tileableFBM(u * 2.0, v * 16.0, 8, 2, seed + 101);

      const h = (0.28 + grain * 0.42 + fineFiber * 0.22) * (0.12 + 0.88 * seam);
      heights[y * size + x] = h;

      // Rich warm Ghanaian iroko / cedar deck planks
      const r = (102 + grain * 48 + fineFiber * 16 - knotWarp * 24) * plankTone * (0.26 + 0.74 * seam);
      const g = (66 + grain * 34 + fineFiber * 11 - knotWarp * 18) * plankTone * (0.26 + 0.74 * seam);
      const b = (40 + grain * 20 + fineFiber * 7 - knotWarp * 12) * plankTone * (0.28 + 0.72 * seam);

      const idx = (y * size + x) * 4;
      albedoData[idx] = clampByte(r);
      albedoData[idx + 1] = clampByte(g);
      albedoData[idx + 2] = clampByte(b);
      albedoData[idx + 3] = 255;

      const rough = clampByte((0.58 + (1 - grain) * 0.22 + (1 - seam) * 0.25) * 255);
      roughData[idx] = rough;
      roughData[idx + 1] = rough;
      roughData[idx + 2] = rough;
      roughData[idx + 3] = 255;

      const dByte = clampByte(h * 255);
      dispData[idx] = dByte;
      dispData[idx + 1] = dByte;
      dispData[idx + 2] = dByte;
      dispData[idx + 3] = 255;
    }
  }

  const map = finalizeDataTexture(albedoData, size, true, true);
  const roughnessMap = finalizeDataTexture(roughData, size, false, true);
  const displacementMap = finalizeDataTexture(dispData, size, false, true);
  const normalMap = buildNormalTextureFromHeight(heights, size, 3.6);

  return {
    map,
    normalMap,
    roughnessMap,
    displacementMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      displacementMap.dispose();
    },
  };
}

/**
 * Procedural Furrowed Tree Bark PBR Texture (Albedo + Normal + Roughness + Displacement)
 * Vertical ridged bark fissures, warm dark umber crevices, and lichen/moss flecks.
 */
export function createProceduralBarkPBR(size = 256, seed = 1847): ProceduralPBRTextureSet {
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const dispData = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = (tileableFBM(u, v, 4, 3, seed + 13) - 0.5) * 0.12;
      // Stretched vertical Voronoi bark plates
      const ridge = tileableVoronoiCrack(u + warp, v * 0.35, 10, seed);
      const furrow = smoothstep(0.02, 0.20, ridge.edge);
      const grain = tileableFBM(u * 2.0, v * 0.6, 10, 3, seed + 71);
      const mossPatch = smoothstep(0.62, 0.84, tileableFBM(u, v, 5, 3, seed + 199));

      const h = (0.22 + furrow * 0.62 + grain * 0.16);
      heights[y * size + x] = h;

      let r = 56 + furrow * 48 + grain * 20;
      let g = 42 + furrow * 34 + grain * 15;
      let b = 30 + furrow * 24 + grain * 11;

      // Damp mossy lichen clinging in lower/moist bark ridges
      r = r * (1 - mossPatch * 0.52) + 52 * mossPatch * 0.52;
      g = g * (1 - mossPatch * 0.52) + 94 * mossPatch * 0.52;
      b = b * (1 - mossPatch * 0.52) + 42 * mossPatch * 0.52;

      const idx = (y * size + x) * 4;
      albedoData[idx] = clampByte(r);
      albedoData[idx + 1] = clampByte(g);
      albedoData[idx + 2] = clampByte(b);
      albedoData[idx + 3] = 255;

      const rough = clampByte((0.78 + (1 - furrow) * 0.18) * 255);
      roughData[idx] = rough;
      roughData[idx + 1] = rough;
      roughData[idx + 2] = rough;
      roughData[idx + 3] = 255;

      const dByte = clampByte(h * 255);
      dispData[idx] = dByte;
      dispData[idx + 1] = dByte;
      dispData[idx + 2] = dByte;
      dispData[idx + 3] = 255;
    }
  }

  const map = finalizeDataTexture(albedoData, size, true, true);
  const roughnessMap = finalizeDataTexture(roughData, size, false, true);
  const displacementMap = finalizeDataTexture(dispData, size, false, true);
  const normalMap = buildNormalTextureFromHeight(heights, size, 4.8);

  return {
    map,
    normalMap,
    roughnessMap,
    displacementMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      displacementMap.dispose();
    },
  };
}

/**
 * Procedural Velvety Botanical Moss PBR Texture (Albedo + Normal + Roughness + Displacement)
 * Organic multi-tone emerald/olive cushions with soft micro-tuft relief.
 */
export function createProceduralMossPBR(size = 256, seed = 2903): ProceduralPBRTextureSet {
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const dispData = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const clump = tileableVoronoiCrack(u, v, 8, seed);
      const cushion = smoothstep(0.0, 0.34, clump.edge);
      const tuft = tileableFBM(u, v, 14, 4, seed + 43);
      const sunTip = smoothstep(0.55, 0.92, cushion * 0.55 + tuft * 0.45);

      const h = Math.max(0, Math.min(1, cushion * 0.55 + tuft * 0.45));
      heights[y * size + x] = h;

      const r = 34 + tuft * 32 + sunTip * 46;
      const g = 74 + cushion * 44 + tuft * 34 + sunTip * 42;
      const b = 26 + tuft * 20 + sunTip * 18;

      const idx = (y * size + x) * 4;
      albedoData[idx] = clampByte(r);
      albedoData[idx + 1] = clampByte(g);
      albedoData[idx + 2] = clampByte(b);
      albedoData[idx + 3] = 255;

      const rough = clampByte((0.86 + (1 - sunTip) * 0.12) * 255);
      roughData[idx] = rough;
      roughData[idx + 1] = rough;
      roughData[idx + 2] = rough;
      roughData[idx + 3] = 255;

      const dByte = clampByte(h * 255);
      dispData[idx] = dByte;
      dispData[idx + 1] = dByte;
      dispData[idx + 2] = dByte;
      dispData[idx + 3] = 255;
    }
  }

  const map = finalizeDataTexture(albedoData, size, true, true);
  const roughnessMap = finalizeDataTexture(roughData, size, false, true);
  const displacementMap = finalizeDataTexture(dispData, size, false, true);
  const normalMap = buildNormalTextureFromHeight(heights, size, 3.8);

  return {
    map,
    normalMap,
    roughnessMap,
    displacementMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      displacementMap.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Alpha-Masked Foliage Cutout Card Textures (Leaves, Ferns, Hanging Vines)
// ---------------------------------------------------------------------------

export interface AlphaMaskedFoliageTextures {
  leafClusterMap: THREE.Texture;
  fernFrondMap: THREE.Texture;
  hangingVineMap: THREE.Texture;
  dispose: () => void;
}

function makeFallbackAlphaCardDataTexture(
  size: number,
  kind: "leaf" | "fern" | "vine"
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const dx = (u - 0.5) * 2;
      const dy = (v - 0.5) * 2;
      let alpha = 0;
      let r = 48;
      let g = 128;
      let b = 46;
      if (kind === "leaf") {
        const dist = Math.hypot(dx * 1.15, dy * 0.95);
        alpha = dist < 0.78 ? 255 : 0;
        g = clampByte(108 + (1 - dist) * 58);
      } else if (kind === "fern") {
        const stem = Math.abs(dx) < 0.04 && v > 0.08 && v < 0.94;
        const leaflet = Math.abs(dx) < (1 - v) * 0.78 && Math.sin(v * Math.PI * 18) > -0.25;
        alpha = stem || leaflet ? 255 : 0;
        g = clampByte(116 + v * 52);
      } else {
        const wave = Math.sin(v * Math.PI * 4) * 0.16;
        const nearStem = Math.abs(dx - wave) < 0.24 && v > 0.04 && v < 0.95;
        alpha = nearStem ? 255 : 0;
        g = clampByte(102 + (1 - v) * 56);
      }
      const idx = (y * size + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = alpha;
    }
  }
  return finalizeDataTexture(data, size, true, false);
}

function drawCanvasLeaf(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  length: number,
  width: number,
  angle: number,
  baseColor: string,
  tipColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const grad = ctx.createLinearGradient(0, 0, length, 0);
  grad.addColorStop(0, baseColor);
  grad.addColorStop(0.65, tipColor);
  grad.addColorStop(1, "#7cc444");

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.28, -width * 0.95, length * 0.72, -width * 0.72, length, 0);
  ctx.bezierCurveTo(length * 0.72, width * 0.72, length * 0.28, width * 0.95, 0, 0);
  ctx.closePath();
  ctx.fill();

  // Crisp central midrib & delicate veins
  ctx.strokeStyle = "rgba(182, 232, 118, 0.58)";
  ctx.lineWidth = Math.max(1.0, width * 0.09);
  ctx.beginPath();
  ctx.moveTo(length * 0.05, 0);
  ctx.lineTo(length * 0.9, 0);
  ctx.stroke();

  ctx.lineWidth = Math.max(0.7, width * 0.055);
  ctx.strokeStyle = "rgba(30, 72, 24, 0.42)";
  for (let i = 1; i <= 4; i++) {
    const t = i / 5.2;
    const vx = length * t;
    const vw = width * Math.sin(t * Math.PI) * 0.55;
    ctx.beginPath();
    ctx.moveTo(vx, 0);
    ctx.lineTo(vx + length * 0.12, -vw);
    ctx.moveTo(vx, 0);
    ctx.lineTo(vx + length * 0.12, vw);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Generates crisp procedural alpha-masked foliage cutout card textures:
 * 1) Leaf cluster twig card (for fractal tree branch tips)
 * 2) Arching botanical fern frond card (for mossy gorge floor & boulders)
 * 3) Cascading hanging cliffside vines card (for cliff overhang edges)
 */
export function createAlphaMaskedFoliageTextures(size = 256): AlphaMaskedFoliageTextures {
  if (typeof document === "undefined") {
    const leafClusterMap = makeFallbackAlphaCardDataTexture(size, "leaf");
    const fernFrondMap = makeFallbackAlphaCardDataTexture(size, "fern");
    const hangingVineMap = makeFallbackAlphaCardDataTexture(size, "vine");
    return {
      leafClusterMap,
      fernFrondMap,
      hangingVineMap,
      dispose: () => {
        leafClusterMap.dispose();
        fernFrondMap.dispose();
        hangingVineMap.dispose();
      },
    };
  }

  const configureCanvasTex = (canvas: HTMLCanvasElement): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };

  // --- 1. Tropical Broadleaf Cluster Cutout Card ---
  const leafCanvas = document.createElement("canvas");
  leafCanvas.width = size;
  leafCanvas.height = size;
  const lctx = leafCanvas.getContext("2d")!;
  lctx.clearRect(0, 0, size, size);

  // Woody central twig + two side forks
  lctx.strokeStyle = "#4d3624";
  lctx.lineWidth = size * 0.022;
  lctx.lineCap = "round";
  lctx.beginPath();
  lctx.moveTo(size * 0.5, size * 0.94);
  lctx.quadraticCurveTo(size * 0.48, size * 0.52, size * 0.51, size * 0.14);
  lctx.moveTo(size * 0.49, size * 0.68);
  lctx.quadraticCurveTo(size * 0.34, size * 0.54, size * 0.2, size * 0.44);
  lctx.moveTo(size * 0.5, size * 0.62);
  lctx.quadraticCurveTo(size * 0.66, size * 0.48, size * 0.8, size * 0.38);
  lctx.stroke();

  const leafSpecs: Array<[number, number, number, number, number, string, string]> = [
    [0.50, 0.78, 0.26, 0.095, -2.35, "#235c26", "#459436"],
    [0.50, 0.76, 0.26, 0.095, -0.78, "#286629", "#4ca03a"],
    [0.36, 0.56, 0.28, 0.105, -2.65, "#1f5422", "#3e8d34"],
    [0.28, 0.49, 0.25, 0.095, -2.15, "#2f742b", "#59ad3f"],
    [0.64, 0.51, 0.28, 0.105, -0.48, "#235d25", "#489a38"],
    [0.72, 0.43, 0.25, 0.095, -0.95, "#31792d", "#5eb442"],
    [0.49, 0.54, 0.30, 0.11, -2.18, "#2b6c2a", "#52a63d"],
    [0.50, 0.50, 0.30, 0.11, -0.96, "#276428", "#4ca03a"],
    [0.49, 0.36, 0.29, 0.105, -2.02, "#347d2f", "#64bc45"],
    [0.51, 0.34, 0.29, 0.105, -1.12, "#30762d", "#5eb442"],
    [0.50, 0.24, 0.25, 0.095, -1.72, "#3c8a33", "#73c94b"],
    [0.51, 0.22, 0.25, 0.095, -1.42, "#388431", "#6dc349"],
    [0.51, 0.17, 0.22, 0.088, -1.57, "#449637", "#7ed452"],
  ];
  for (const [cx, cy, len, wid, ang, c1, c2] of leafSpecs) {
    drawCanvasLeaf(lctx, cx * size, cy * size, len * size, wid * size, ang, c1, c2);
  }

  // --- 2. Arching Botanical Fern Frond Cutout Card ---
  const fernCanvas = document.createElement("canvas");
  fernCanvas.width = size;
  fernCanvas.height = size;
  const fctx = fernCanvas.getContext("2d")!;
  fctx.clearRect(0, 0, size, size);

  // Central rachis stem
  fctx.strokeStyle = "#2b5e22";
  fctx.lineWidth = size * 0.018;
  fctx.lineCap = "round";
  fctx.beginPath();
  fctx.moveTo(size * 0.5, size * 0.96);
  fctx.quadraticCurveTo(size * 0.49, size * 0.5, size * 0.5, size * 0.06);
  fctx.stroke();

  const pairs = 14;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = size * (0.86 - t * 0.76);
    const taper = Math.sin(Math.pow(1 - t, 0.72) * Math.PI * 0.86 + 0.12);
    const pinnaLen = size * (0.08 + taper * 0.34);
    const pinnaW = size * (0.022 + taper * 0.036);
    const sweep = 0.24 + t * 0.48;
    const baseCol = i % 2 === 0 ? "#246624" : "#2d7529";
    const tipCol = i % 2 === 0 ? "#52a838" : "#64bc42";

    drawCanvasLeaf(fctx, size * 0.5, y, pinnaLen, pinnaW, -Math.PI + sweep, baseCol, tipCol);
    drawCanvasLeaf(fctx, size * 0.5, y, pinnaLen, pinnaW, -sweep, baseCol, tipCol);
  }
  drawCanvasLeaf(fctx, size * 0.5, size * 0.12, size * 0.11, size * 0.028, -Math.PI / 2, "#398830", "#76ce4d");

  // --- 3. Hanging Cliffside Vine Cutout Card ---
  const vineCanvas = document.createElement("canvas");
  vineCanvas.width = size;
  vineCanvas.height = size;
  const vctx = vineCanvas.getContext("2d")!;
  vctx.clearRect(0, 0, size, size);

  const strandXs = [0.24, 0.48, 0.74];
  const strandLens = [0.84, 0.96, 0.78];
  const rng = createMulberry32(7711);

  for (let s = 0; s < strandXs.length; s++) {
    const bx = strandXs[s];
    const maxY = strandLens[s];
    vctx.strokeStyle = "#355e24";
    vctx.lineWidth = size * 0.014;
    vctx.beginPath();
    for (let step = 0; step <= 24; step++) {
      const t = step / 24;
      const sx = (bx + Math.sin(t * Math.PI * 3.2 + s * 1.9) * 0.055) * size;
      const sy = t * maxY * size;
      if (step === 0) vctx.moveTo(sx, sy);
      else vctx.lineTo(sx, sy);
    }
    vctx.stroke();

    const leavesOnStrand = 9;
    for (let l = 1; l <= leavesOnStrand; l++) {
      const t = (l / (leavesOnStrand + 0.6)) * maxY;
      const sx = (bx + Math.sin((t / maxY) * Math.PI * 3.2 + s * 1.9) * 0.055) * size;
      const sy = t * size;
      const side = l % 2 === 0 ? 1 : -1;
      const len = size * (0.095 + (1 - t * 0.45) * 0.065 + rng() * 0.02);
      const wid = len * 0.56;
      const ang = Math.PI * 0.5 + side * (0.58 + rng() * 0.35);
      drawCanvasLeaf(vctx, sx, sy, len, wid, ang, "#1e5624", "#4ea33c");
    }
  }

  const leafClusterMap = configureCanvasTex(leafCanvas);
  const fernFrondMap = configureCanvasTex(fernCanvas);
  const hangingVineMap = configureCanvasTex(vineCanvas);

  return {
    leafClusterMap,
    fernFrondMap,
    hangingVineMap,
    dispose: () => {
      leafClusterMap.dispose();
      fernFrondMap.dispose();
      hangingVineMap.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Directional 2D Flow Map & Mist/Spray Particle Sprite Textures
// ---------------------------------------------------------------------------

/**
 * Generates a 2D Flow Map texture for the waterfall plunge pool & river current:
 * - R = flow velocity X mapped [-1..1] -> [0..255]
 * - G = flow velocity Y mapped [-1..1] -> [0..255]
 * - B = foam & turbulence intensity (high at waterfall impact + boulder wakes)
 * - A = flow speed scalar [0..255]
 */
export function createWaterfallFlowMapTexture(size = 256): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  // Waterfall strikes near (0.5, 0.22) and flows toward +V (downstream toward deck/river)
  const impactX = 0.5;
  const impactY = 0.22;
  const boulders: Array<[number, number, number]> = [
    [0.32, 0.52, 0.13],
    [0.72, 0.48, 0.12],
    [0.54, 0.72, 0.10],
  ];

  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);

      const dx = u - impactX;
      const dy = v - impactY;
      const dist = Math.hypot(dx, dy) + 1e-4;

      // Radial splash burst near impact blending smoothly into steady downstream current (+Y)
      const radialWeight = Math.exp(-dist * dist * 16.0);
      const radX = (dx / dist) * radialWeight * 1.4;
      const radY = (dy / dist) * radialWeight * 1.4;

      // Downstream current with organic gentle meander + subtle eddy curl
      const curl = (tileableFBM(u, v, 4, 2, 5501) - 0.5) * 0.42;
      let fx = radX + Math.sin(v * Math.PI * 2.0) * 0.18 + curl;
      let fy = radY + 0.72 + (1 - radialWeight) * 0.25;

      // Deflect flow smoothly around submerged/emergent river boulders + generate wake foam
      let wakeFoam = 0;
      for (const [bx, by, br] of boulders) {
        const bdx = u - bx;
        const bdy = v - by;
        const bd = Math.hypot(bdx, bdy) + 1e-4;
        if (bd < br * 2.2) {
          const push = Math.exp(-Math.pow(bd / br, 2) * 1.4);
          // Tangential deflection around obstacle
          fx += (bdx / bd) * push * 0.85;
          fy += (bdy / bd) * push * 0.42;
          // Downstream wake foam tail
          if (bdy > -br * 0.3 && bdy < br * 2.0) {
            wakeFoam = Math.max(wakeFoam, push * 0.78);
          }
        }
      }

      const speed = Math.min(1.0, Math.hypot(fx, fy) * 0.72);
      const invLen = 1 / Math.max(0.001, Math.hypot(fx, fy));
      const nx = fx * invLen;
      const ny = fy * invLen;

      // Impact foam ring + trailing turbulence streaks + boulder wakes
      const impactRing = Math.exp(-Math.pow((dist - 0.10) / 0.085, 2)) + Math.exp(-dist * dist * 65.0) * 0.85;
      const streakNoise = tileableFBM(u * 1.6, v * 0.9, 6, 3, 6101);
      const foam = Math.max(0, Math.min(1, impactRing * 0.92 + wakeFoam * 0.65 + smoothstep(0.55, 0.9, streakNoise) * 0.28 * (1 - v * 0.45)));

      const idx = (y * size + x) * 4;
      data[idx] = clampByte((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = clampByte(foam * 255);
      data[idx + 3] = clampByte(speed * 255);
    }
  }

  return finalizeDataTexture(data, size, false, false);
}

/**
 * Generates a soft wispy Gaussian mist & spray puff sprite texture (alpha in RGB+A).
 */
export function createMistParticleTexture(size = 128): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    const dy = (v - 0.5) * 2;
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const dx = (u - 0.5) * 2;
      const r = Math.hypot(dx, dy);
      const falloff = Math.max(0, 1 - r);
      const gauss = falloff * falloff * (3 - 2 * falloff);
      const wisp = 0.68 + 0.32 * tileableFBM(u, v, 4, 3, 9103);
      const alpha = Math.max(0, Math.min(1, gauss * wisp));

      const idx = (y * size + x) * 4;
      data[idx] = 242;
      data[idx + 1] = 250;
      data[idx + 2] = 255;
      data[idx + 3] = clampByte(alpha * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// 4. Displacement-Mapped Cracked Rock Cliff & Mossy Boulder Geometry
// ---------------------------------------------------------------------------

/**
 * Builds a high-subdivision cliff escarpment sculpted with true vertex displacement
 * along normals from the cracked rock heightfield (turning flat cliff faces into jagged,
 * fractured, stratified rock with vertex-colored moss on upper ledges + uv2 for AO).
 */
export function createDisplacedCrackedCliffGeometry(
  width = 7.4,
  height = 5.4,
  depth = 3.8,
  segW = 28,
  segH = 22,
  seed = 4109,
  displaceAmount = 0.58
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, segW, segH, Math.max(8, Math.round(segW * 0.45)));
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const count = pos.count;
  const colors = new Float32Array(count * 3);

  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const halfD = depth * 0.5;
  const dir = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nyNorm = (y + halfH) / Math.max(0.001, height); // 0 bottom -> 1 top
    // Natural rocky cliff taper (wider rocky skirt at base, dramatic stepped overhang near upper face)
    const baseSkirt = 1.0 + (1.0 - nyNorm) * 0.24;
    const overhang = Math.sin(nyNorm * Math.PI) * 0.16;
    x *= baseSkirt;
    z = z * baseSkirt + (z > 0 ? overhang * depth * 0.22 : 0);

    // Carve natural central waterfall chute notch along the top front lip
    const chuteCenter = Math.exp(-Math.pow(x / (width * 0.16), 2));
    if (nyNorm > 0.72 && z > -depth * 0.1) {
      y -= chuteCenter * 0.52 * smoothstep(0.72, 1.0, nyNorm);
    }

    // Triplanar-style UVs for continuous rock crack displacement
    const uCoord = (x + z * 0.65) * 0.16 + 0.5;
    const vCoord = y * 0.22 + 0.5;
    uv.setXY(i, uCoord * 2.0, vCoord * 2.0);

    const rockH = sampleCrackedRockHeight(uCoord, vCoord, seed);
    const signedDisp = (rockH - 0.45) * displaceAmount;

    dir.set(x / Math.max(0.2, halfW), (y / Math.max(0.2, halfH)) * 0.35, z / Math.max(0.2, halfD));
    if (dir.lengthSq() > 1e-6) dir.normalize();

    x += dir.x * signedDisp;
    y += dir.y * signedDisp * 0.45;
    z += dir.z * signedDisp;

    // Keep cliff base firmly grounded
    if (nyNorm < 0.08) {
      y = -halfH;
    }

    pos.setXYZ(i, x, y, z);

    // Vertex colors: dark crevice AO inside cracks, lush mossy green on upper sunlit ledges
    const creviceAO = 0.52 + 0.48 * smoothstep(0.12, 0.58, rockH);
    const mossCap = smoothstep(0.66, 0.96, nyNorm) * (1 - chuteCenter * 0.85);
    const r = (0.86 * (1 - mossCap * 0.58) + 0.36 * mossCap * 0.58) * creviceAO;
    const g = (0.84 * (1 - mossCap * 0.35) + 0.72 * mossCap * 0.35) * creviceAO;
    const b = (0.80 * (1 - mossCap * 0.62) + 0.28 * mossCap * 0.62) * creviceAO;
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("uv2", new THREE.BufferAttribute(new Float32Array(uv.array), 2));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds a displaced craggy mossy boulder geometry using spherical crack displacement.
 */
export function createMossyBoulderGeometry(radius = 0.9, detail = 3, seed = 5509): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  const v = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    const uCoord = Math.atan2(dir.z, dir.x) / (Math.PI * 2) + 0.5;
    const vCoord = Math.acos(Math.max(-1, Math.min(1, dir.y))) / Math.PI;
    uv.setXY(i, uCoord * 2, vCoord * 2);

    const crackH = sampleCrackedRockHeight(uCoord, vCoord, seed);
    const scale = 0.78 + crackH * 0.42;
    v.multiplyScalar(scale);
    // Slightly flatten bottom so boulders sit naturally in riverbed/ground
    if (v.y < -radius * 0.35) v.y *= 0.68;
    pos.setXYZ(i, v.x, v.y, v.z);

    const mossTop = smoothstep(0.28, 0.76, dir.y);
    const ao = 0.58 + 0.42 * smoothstep(0.15, 0.6, crackH);
    colors[i * 3] = (0.84 * (1 - mossTop * 0.62) + 0.30 * mossTop * 0.62) * ao;
    colors[i * 3 + 1] = (0.82 * (1 - mossTop * 0.28) + 0.72 * mossTop * 0.28) * ao;
    colors[i * 3 + 2] = (0.78 * (1 - mossTop * 0.64) + 0.26 * mossTop * 0.64) * ao;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("uv2", new THREE.BufferAttribute(new Float32Array(uv.array), 2));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// ---------------------------------------------------------------------------
// 5. Recursive Fractal Branching Tree Generator
// ---------------------------------------------------------------------------

export interface FractalLeafAnchor {
  position: THREE.Vector3;
  direction: THREE.Vector3;
  scale: number;
  roll: number;
}

export interface FractalTreeResult {
  trunkGeometry: THREE.BufferGeometry;
  leafAnchors: FractalLeafAnchor[];
}

export interface FractalTreeOptions {
  baseRadius?: number;
  trunkLength?: number;
  maxDepth?: number;
  radialSegments?: number;
  spreadAngle?: number;
  lengthDecay?: number;
  radiusDecay?: number;
}

/**
 * Generates a true recursive 3D fractal branching tree:
 * Flared root trunk -> forked primary boughs -> secondary branches -> fine twigs,
 * merged into one clean BufferGeometry with bark UVs, plus exact branch-tip transforms
 * for attaching alpha-masked leaf cluster cards.
 */
export function createFractalTreeGeometry(
  seed = 1337,
  options: FractalTreeOptions = {}
): FractalTreeResult {
  const rng = createMulberry32(seed);
  const baseRadius = options.baseRadius ?? 0.22;
  const trunkLength = options.trunkLength ?? 1.65;
  const maxDepth = options.maxDepth ?? 3;
  const radialSegments = options.radialSegments ?? 7;
  const spreadAngle = options.spreadAngle ?? 0.56;
  const lengthDecay = options.lengthDecay ?? 0.73;
  const radiusDecay = options.radiusDecay ?? 0.64;

  const branchGeos: THREE.BufferGeometry[] = [];
  const leafAnchors: FractalLeafAnchor[] = [];

  const upAxis = new THREE.Vector3(0, 1, 0);
  const tmpQuat = new THREE.Quaternion();
  const tmpMat = new THREE.Matrix4();
  const tmpMid = new THREE.Vector3();
  const tmpScale = new THREE.Vector3(1, 1, 1);

  const pushSegment = (
    start: THREE.Vector3,
    end: THREE.Vector3,
    rBottom: number,
    rTop: number,
    segs: number,
    vScale: number
  ) => {
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    if (len < 0.02) return;
    dir.divideScalar(len);

    const cylRaw = new THREE.CylinderGeometry(rTop, rBottom, len, segs, 1, false);
    const cyl = cylRaw.index ? cylRaw.toNonIndexed() : cylRaw;
    if (cyl !== cylRaw) cylRaw.dispose();

    // Scale bark UV along branch length so bark fissures stay crisp at every scale
    const uvAttr = cyl.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setY(i, uvAttr.getY(i) * vScale);
    }

    tmpMid.addVectors(start, end).multiplyScalar(0.5);
    tmpQuat.setFromUnitVectors(upAxis, dir);
    tmpMat.compose(tmpMid, tmpQuat, tmpScale);
    cyl.applyMatrix4(tmpMat);
    branchGeos.push(cyl);
  };

  // Add 3 grounded flared roots around base of trunk
  for (let r = 0; r < 3; r++) {
    const ang = (r / 3) * Math.PI * 2 + rng() * 0.45;
    const rootStart = new THREE.Vector3(Math.cos(ang) * baseRadius * 0.45, 0.34, Math.sin(ang) * baseRadius * 0.45);
    const rootEnd = new THREE.Vector3(Math.cos(ang) * baseRadius * 2.4, -0.06, Math.sin(ang) * baseRadius * 2.4);
    pushSegment(rootStart, rootEnd, baseRadius * 0.56, baseRadius * 0.22, 5, 0.7);
  }

  const growBranch = (
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    length: number,
    radius: number,
    depth: number
  ) => {
    // Slightly bend each branch into 2 organic sub-segments
    const bendAxis = new THREE.Vector3(rng() - 0.5, 0.15, rng() - 0.5).normalize();
    const midDir = direction.clone().applyAxisAngle(bendAxis, (rng() - 0.5) * 0.18).normalize();
    const midPos = origin.clone().addScaledVector(midDir, length * 0.52);

    const endDir = midDir.clone().applyAxisAngle(bendAxis, (rng() - 0.5) * 0.22);
    // Gentle phototropism (branches curve slightly skyward)
    endDir.y += 0.12;
    endDir.normalize();
    const endPos = midPos.clone().addScaledVector(endDir, length * 0.52);

    const rMid = radius * (0.5 + 0.5 * radiusDecay);
    const rEnd = Math.max(0.018, radius * radiusDecay);
    const segs = Math.max(4, radialSegments - depth);

    pushSegment(origin, midPos, radius, rMid, segs, Math.max(0.6, length * 0.7));
    pushSegment(midPos, endPos, rMid, rEnd, segs, Math.max(0.6, length * 0.7));

    if (depth >= maxDepth) {
      leafAnchors.push({
        position: endPos.clone(),
        direction: endDir.clone(),
        scale: 0.78 + rng() * 0.45,
        roll: rng() * Math.PI * 2,
      });
      return;
    }

    // Also place a mid-canopy leaf cluster on secondary branches for rich silhouette
    if (depth === maxDepth - 1) {
      leafAnchors.push({
        position: midPos.clone().addScaledVector(endDir, 0.15),
        direction: endDir.clone(),
        scale: 0.72 + rng() * 0.36,
        roll: rng() * Math.PI * 2,
      });
    }

    // Build orthonormal basis around branch end direction
    const refUp = Math.abs(endDir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const tangent = new THREE.Vector3().crossVectors(endDir, refUp).normalize();
    const bitangent = new THREE.Vector3().crossVectors(endDir, tangent).normalize();

    const childCount = depth === 0 ? 3 : depth === 1 ? 3 : 2;
    const baseAzimuth = rng() * Math.PI * 2;

    for (let c = 0; c < childCount; c++) {
      const azimuth = baseAzimuth + (c / childCount) * Math.PI * 2 + (rng() - 0.5) * 0.48;
      const tilt = spreadAngle * (0.72 + rng() * 0.45) * (depth === 0 ? 0.85 : 1.0);
      const radial = tangent
        .clone()
        .multiplyScalar(Math.cos(azimuth))
        .addScaledVector(bitangent, Math.sin(azimuth));

      const childDir = endDir
        .clone()
        .multiplyScalar(Math.cos(tilt))
        .addScaledVector(radial, Math.sin(tilt))
        .normalize();

      const childLen = length * lengthDecay * (0.86 + rng() * 0.28);
      const childRad = rEnd * (0.86 + rng() * 0.14);
      growBranch(endPos, childDir, childLen, childRad, depth + 1);
    }
  };

  growBranch(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((rng() - 0.5) * 0.12, 1, (rng() - 0.5) * 0.12).normalize(),
    trunkLength,
    baseRadius,
    0
  );

  const merged = mergeGeometries(branchGeos, false);
  for (const g of branchGeos) g.dispose();
  if (!merged) {
    return {
      trunkGeometry: new THREE.CylinderGeometry(baseRadius * 0.4, baseRadius, trunkLength, 6),
      leafAnchors,
    };
  }
  merged.setAttribute("uv2", new THREE.BufferAttribute(new Float32Array(merged.attributes.uv.array), 2));
  merged.computeVertexNormals();
  merged.computeBoundingSphere();

  return { trunkGeometry: merged, leafAnchors };
}

/**
 * Builds an arching 3-frond crossed botanical fern card geometry (curved flat alpha cards)
 * so alpha-masked ferns have lush 3D volume from every camera orbit angle.
 */
export function createCrossedFernCardGeometry(frondWidth = 0.62, frondLength = 0.92): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const frondAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3, Math.PI / 3, Math.PI, (Math.PI * 5) / 3];

  for (let i = 0; i < frondAngles.length; i++) {
    const raw = new THREE.PlaneGeometry(frondWidth, frondLength, 2, 5);
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (g !== raw) raw.dispose();

    const pos = g.attributes.position;
    const isInner = i >= 3;
    const archScale = isInner ? 0.78 : 1.0;

    for (let v = 0; v < pos.count; v++) {
      const lx = pos.getX(v);
      const ly = pos.getY(v); // -len/2 .. +len/2
      const t = (ly + frondLength * 0.5) / frondLength; // 0 base -> 1 tip
      // Natural botanical frond arch curving outward and gently drooping at tip
      const outZ = t * frondLength * (isInner ? 0.58 : 0.82);
      const liftY = Math.sin(t * Math.PI * 0.76) * frondLength * (isInner ? 0.62 : 0.44) + 0.04;
      pos.setXYZ(v, lx * archScale, liftY, outZ);
    }

    g.rotateY(frondAngles[i]);
    g.computeVertexNormals();
    parts.push(g);
  }

  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) return new THREE.PlaneGeometry(frondWidth, frondLength);
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Builds a subtly undulating hanging vine curtain card (anchored at top Y=0, draping down to -height).
 */
export function createHangingVineCardGeometry(width = 1.2, height = 2.4): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 3, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i) - height * 0.5; // shift pivot to top edge y = 0
    const t = Math.abs(y) / Math.max(0.01, height);
    const zCurve = Math.sin(t * Math.PI * 1.5 + x * 1.4) * 0.14 * t;
    pos.setXYZ(i, x, y, zCurve);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}
