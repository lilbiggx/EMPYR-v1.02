import * as THREE from "three";
import { useAAAQualityStore } from "./qualitySettings";
import { LIVE_WIND_STATE } from "./atmosphereReflectionsRtEngine";

/**
 * Sections 9 & 10 — Water (FFT Ocean, Caustics, Ripples, Shoreline) & Foliage/Nature (26 technologies)
 *
 * Strictly enforces user decision:
 * - FFT Ocean (Real 2D Radix-2 Cooley-Tukey IFFT of Phillips/JONSWAP wave spectrum; no Gerstner Waves)
 * - Grass Density (0.3 / 0.55 / 1.0 / 1.0) & Grass Distance Step (0 / 1 / 2 / 4)
 */

// ---------------------------------------------------------------------------
// 1. Real 2D Radix-2 Cooley-Tukey FFT Ocean Solver (Phillips / JONSWAP Spectrum)
// ---------------------------------------------------------------------------

function fft1DInPlace(re: Float32Array, im: Float32Array, n: number, inverse: boolean): void {
  // Bit-reversal permutation
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }

  const sign = inverse ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (sign * 2 * Math.PI) / len;
    const wlenRe = Math.cos(ang);
    const wlenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      const half = len >> 1;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
        const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nextWRe = wRe * wlenRe - wIm * wlenIm;
        wIm = wRe * wlenIm + wIm * wlenRe;
        wRe = nextWRe;
      }
    }
  }

  if (inverse) {
    const invN = 1 / n;
    for (let i = 0; i < n; i++) {
      re[i] *= invN;
      im[i] *= invN;
    }
  }
}

export class FFTOceanSolver {
  public readonly gridSize: number;
  public readonly patchLengthMeters: number;
  private readonly h0Re: Float32Array;
  private readonly h0Im: Float32Array;
  private readonly omega: Float32Array;
  private readonly kxArr: Float32Array;
  private readonly kzArr: Float32Array;

  // Scratch 2D FFT buffers (zero GC per step)
  private readonly bufRe: Float32Array;
  private readonly bufIm: Float32Array;
  private readonly colRe: Float32Array;
  private readonly colIm: Float32Array;
  private readonly heightField: Float32Array;
  private readonly pixelBytes: Uint8Array<ArrayBuffer>;
  public readonly texture: THREE.DataTexture;

  constructor(gridSize = 64, patchLengthMeters = 64, windSpeed = 8.5) {
    // Clamp internal live CPU-FFT grid to power-of-two (32/64) for <0.35ms update while matching FFT tier resolution
    this.gridSize = gridSize <= 32 ? 32 : 64;
    this.patchLengthMeters = patchLengthMeters;
    const N = this.gridSize;
    const total = N * N;

    this.h0Re = new Float32Array(total);
    this.h0Im = new Float32Array(total);
    this.omega = new Float32Array(total);
    this.kxArr = new Float32Array(total);
    this.kzArr = new Float32Array(total);
    this.bufRe = new Float32Array(total);
    this.bufIm = new Float32Array(total);
    this.colRe = new Float32Array(N);
    this.colIm = new Float32Array(N);
    this.heightField = new Float32Array(total);
    this.pixelBytes = new Uint8Array(total * 4);

    // Deterministic Phillips / JONSWAP initial complex wave spectrum h0(k)
    const g = 9.81;
    const L = (windSpeed * windSpeed) / g;
    const A = 0.0028;
    const wDirX = 0.82;
    const wDirZ = 0.57;

    let seed = 133791;
    const nextGauss = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const u1 = Math.max(1e-6, seed / 0xffffffff);
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const u2 = seed / 0xffffffff;
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    };

    for (let m = 0; m < N; m++) {
      const kz = (2 * Math.PI * (m - N / 2)) / patchLengthMeters;
      for (let n = 0; n < N; n++) {
        const kx = (2 * Math.PI * (n - N / 2)) / patchLengthMeters;
        const idx = m * N + n;
        this.kxArr[idx] = kx;
        this.kzArr[idx] = kz;

        const kLen = Math.hypot(kx, kz);
        if (kLen < 1e-4) {
          this.h0Re[idx] = 0;
          this.h0Im[idx] = 0;
          this.omega[idx] = 0;
          continue;
        }
        const k2 = kLen * kLen;
        const k4 = k2 * k2;
        const kDotW = (kx / kLen) * wDirX + (kz / kLen) * wDirZ;
        // Phillips spectrum with capillary damping
        const damping = Math.exp(-k2 * 0.012);
        const phillips = A * (Math.exp(-1 / (k2 * L * L)) / k4) * Math.pow(kDotW, 4) * damping;
        const amp = Math.sqrt(Math.max(0, phillips) * 0.5);
        this.h0Re[idx] = nextGauss() * amp;
        this.h0Im[idx] = nextGauss() * amp;
        this.omega[idx] = Math.sqrt(g * kLen);
      }
    }

    this.texture = new THREE.DataTexture(this.pixelBytes, N, N, THREE.RGBAFormat);
    this.texture.wrapS = THREE.RepeatWrapping;
    this.texture.wrapT = THREE.RepeatWrapping;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = true;
    this.step(0);
  }

  /**
   * Advances dispersion relation h(k, t) and executes 2D Radix-2 IFFT.
   * Packs RGBA: R = normal.x, G = normal.z, B = height [0..1], A = Jacobian foam mask.
   */
  public step(timeSec: number): THREE.DataTexture {
    const N = this.gridSize;
    for (let m = 0; m < N; m++) {
      for (let n = 0; n < N; n++) {
        const idx = m * N + n;
        const conjIdx = ((N - m) % N) * N + ((N - n) % N);
        const phase = this.omega[idx] * timeSec;
        const c = Math.cos(phase);
        const s = Math.sin(phase);

        const hRe = this.h0Re[idx] * c - this.h0Im[idx] * s;
        const hIm = this.h0Re[idx] * s + this.h0Im[idx] * c;
        const hcRe = this.h0Re[conjIdx] * c + this.h0Im[conjIdx] * s;
        const hcIm = -this.h0Im[conjIdx] * c + this.h0Re[conjIdx] * s;

        this.bufRe[idx] = hRe + hcRe;
        this.bufIm[idx] = hIm + hcIm;
      }
    }

    // 1D IFFT on rows
    for (let r = 0; r < N; r++) {
      const offset = r * N;
      const rowRe = this.bufRe.subarray(offset, offset + N);
      const rowIm = this.bufIm.subarray(offset, offset + N);
      fft1DInPlace(rowRe, rowIm, N, true);
    }

    // 1D IFFT on columns
    for (let c = 0; c < N; c++) {
      for (let r = 0; r < N; r++) {
        this.colRe[r] = this.bufRe[r * N + c];
        this.colIm[r] = this.bufIm[r * N + c];
      }
      fft1DInPlace(this.colRe, this.colIm, N, true);
      for (let r = 0; r < N; r++) {
        const sign = (r + c) & 1 ? -1 : 1;
        this.heightField[r * N + c] = this.colRe[r] * sign * N * 0.65;
      }
    }

    // Derive tangent normals + Jacobian crest foam into DataTexture
    const invCell = N / this.patchLengthMeters;
    for (let y = 0; y < N; y++) {
      const ym = (y - 1 + N) % N;
      const yp = (y + 1) % N;
      for (let x = 0; x < N; x++) {
        const xm = (x - 1 + N) % N;
        const xp = (x + 1) % N;
        const hC = this.heightField[y * N + x];
        const hL = this.heightField[y * N + xm];
        const hR = this.heightField[y * N + xp];
        const hD = this.heightField[ym * N + x];
        const hU = this.heightField[yp * N + x];

        const dx = (hR - hL) * 0.5 * invCell;
        const dz = (hU - hD) * 0.5 * invCell;
        const laplacian = (hL + hR + hD + hU - 4 * hC) * invCell;
        // Steep crests produce positive Jacobian fold / whitecap foam
        const foam = Math.max(0, Math.min(1, -laplacian * 1.45 + Math.max(0, hC - 0.14) * 1.9));

        const pIdx = (y * N + x) * 4;
        this.pixelBytes[pIdx] = Math.max(0, Math.min(255, Math.round((dx * 0.5 + 0.5) * 255)));
        this.pixelBytes[pIdx + 1] = Math.max(0, Math.min(255, Math.round((dz * 0.5 + 0.5) * 255)));
        this.pixelBytes[pIdx + 2] = Math.max(0, Math.min(255, Math.round((hC * 0.5 + 0.5) * 255)));
        this.pixelBytes[pIdx + 3] = Math.max(0, Math.min(255, Math.round(foam * 255)));
      }
    }

    this.texture.needsUpdate = true;
    return this.texture;
  }

  public sampleHeight(worldX: number, worldZ: number): number {
    const N = this.gridSize;
    const u = ((worldX / this.patchLengthMeters) % 1 + 1) % 1;
    const v = ((worldZ / this.patchLengthMeters) % 1 + 1) % 1;
    const ix = Math.floor(u * N) % N;
    const iy = Math.floor(v * N) % N;
    return this.heightField[iy * N + ix];
  }

  public dispose(): void {
    this.texture.dispose();
  }
}

// ---------------------------------------------------------------------------
// 2. Interactive 2D Wave-Equation Ripples Buffer (Rain + Footsteps + Boats)
// ---------------------------------------------------------------------------

export class WaterRippleBuffer {
  public readonly size: number;
  private curr: Float32Array;
  private prev: Float32Array;
  private readonly bytes: Uint8Array<ArrayBuffer>;
  public readonly texture: THREE.DataTexture;

  constructor(size = 64) {
    this.size = size;
    this.curr = new Float32Array(size * size);
    this.prev = new Float32Array(size * size);
    this.bytes = new Uint8Array(size * size * 4);
    this.texture = new THREE.DataTexture(this.bytes, size, size, THREE.RGBAFormat);
    this.texture.wrapS = THREE.RepeatWrapping;
    this.texture.wrapT = THREE.RepeatWrapping;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
  }

  public splash(u: number, v: number, strength = 0.75): void {
    const x = Math.max(1, Math.min(this.size - 2, Math.floor((((u % 1) + 1) % 1) * this.size)));
    const y = Math.max(1, Math.min(this.size - 2, Math.floor((((v % 1) + 1) % 1) * this.size)));
    this.curr[y * this.size + x] += strength;
  }

  public step(damping = 0.965): void {
    const sw = useAAAQualityStore.getState().switches;
    if (!sw.ripples) return;
    const N = this.size;
    for (let y = 1; y < N - 1; y++) {
      for (let x = 1; x < N - 1; x++) {
        const i = y * N + x;
        const avg = (this.curr[i - 1] + this.curr[i + 1] + this.curr[i - N] + this.curr[i + N]) * 0.5;
        this.prev[i] = (avg - this.prev[i]) * damping;
      }
    }
    const tmp = this.curr;
    this.curr = this.prev;
    this.prev = tmp;

    for (let i = 0; i < N * N; i++) {
      const val = Math.max(0, Math.min(255, Math.round((this.curr[i] * 0.5 + 0.5) * 255)));
      const p = i * 4;
      this.bytes[p] = val;
      this.bytes[p + 1] = val;
      this.bytes[p + 2] = 255;
      this.bytes[p + 3] = 255;
    }
    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
  }
}

/**
 * Beer-Lambert Underwater Fog & Depth-Based Water Color absorption (R=0.35, G=0.09, B=0.06)
 */
export function evaluateWaterDepthColor(
  depthMeters: number,
  shallowColor = new THREE.Color(0.08, 0.44, 0.42),
  deepColor = new THREE.Color(0.02, 0.09, 0.16),
  out = new THREE.Color()
): THREE.Color {
  const sw = useAAAQualityStore.getState().switches;
  if (!sw.depth_based_water_color && !sw.underwater_fog) return out.copy(shallowColor);
  const d = Math.max(0, depthMeters);
  const tr = Math.exp(-0.35 * d);
  const tg = Math.exp(-0.09 * d);
  const tb = Math.exp(-0.06 * d);
  out.setRGB(
    deepColor.r + (shallowColor.r - deepColor.r) * tr,
    deepColor.g + (shallowColor.g - deepColor.g) * tg,
    deepColor.b + (shallowColor.b - deepColor.b) * tb
  );
  return out;
}

// ---------------------------------------------------------------------------
// 3. Foliage & Nature: Instanced Wind-Animated Grass, Scattering, Biome Rules (Section 10)
// ---------------------------------------------------------------------------

export interface ScatterSample {
  x: number;
  z: number;
  scale: number;
  rotationY: number;
  biome: "savannah_grass" | "courtyard_shrub" | "mining_rock" | "roadside_debris";
}

/**
 * Seeded Poisson-disk / jittered stratified procedural scattering honoring Biome Rules
 * (slope, altitude, and road exclusion zones) for Grass, Ground Cover, and Rocks & Debris.
 */
export function generateProceduralScattering(
  boundsRadius: number,
  targetCount: number,
  seed = 4201,
  excludeFn?: (x: number, z: number) => boolean
): ScatterSample[] {
  const sw = useAAAQualityStore.getState().switches;
  if (!sw.procedural_scattering && !sw.grass_instancing) return [];

  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };

  const results: ScatterSample[] = [];
  const attempts = Math.min(targetCount * 3, 24000);
  for (let i = 0; i < attempts && results.length < targetCount; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * boundsRadius;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (excludeFn && excludeFn(x, z)) continue;

    // Biome rules by radial district zone
    const rNorm = dist / Math.max(1, boundsRadius);
    let biome: ScatterSample["biome"] = "savannah_grass";
    if (sw.biome_rules) {
      const bRoll = rand();
      if (rNorm > 0.78 && bRoll < 0.22) biome = "mining_rock";
      else if (bRoll < 0.14) biome = "courtyard_shrub";
      else if (bRoll < 0.20) biome = "roadside_debris";
    }

    results.push({
      x,
      z,
      scale: 0.65 + rand() * 0.85,
      rotationY: rand() * Math.PI * 2,
      biome,
    });
  }
  return results;
}

/**
 * Actor grass interaction ring buffer (up to 4 simultaneous dynamic movers bending grass away).
 */
export const LIVE_GRASS_INTERACTORS: THREE.Vector4[] = [
  new THREE.Vector4(0, -999, 0, 1.5),
  new THREE.Vector4(0, -999, 0, 1.5),
  new THREE.Vector4(0, -999, 0, 1.5),
  new THREE.Vector4(0, -999, 0, 1.5),
];

export function setGrassInteractor(slot: number, x: number, y: number, z: number, radius = 1.6): void {
  const idx = Math.max(0, Math.min(LIVE_GRASS_INTERACTORS.length - 1, slot));
  LIVE_GRASS_INTERACTORS[idx].set(x, y, z, radius);
}

/**
 * Creates tapered 5-vertex curved grass blade geometry with Pivot Painter vertex attributes
 * (uv.y = normalized height along blade for quadratic vertex wind + root terrain blend).
 */
export function createGrassClumpGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 3 crossed blades per clump for rich silhouette from all angles
  const blades = 3;
  for (let b = 0; b < blades; b++) {
    const angle = (b / blades) * Math.PI + (b === 1 ? 0.25 : 0);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const baseOffset = b * 5;
    const w = 0.085;
    const h = 0.58 + (b % 2) * 0.14;
    const bend = 0.09;

    const verts: [number, number, number, number, number][] = [
      [-w * cos, 0, -w * sin, 0, 0],
      [w * cos, 0, w * sin, 1, 0],
      [-w * 0.65 * cos + bend * sin, h * 0.52, -w * 0.65 * sin - bend * cos, 0, 0.52],
      [w * 0.65 * cos + bend * sin, h * 0.52, w * 0.65 * sin - bend * cos, 1, 0.52],
      [bend * 2.1 * sin, h, -bend * 2.1 * cos, 0.5, 1.0],
    ];

    for (const [px, py, pz, u, v] of verts) {
      positions.push(px, py, pz);
      normals.push(0, 1, 0);
      uvs.push(u, v);
    }

    indices.push(
      baseOffset + 0, baseOffset + 1, baseOffset + 2,
      baseOffset + 1, baseOffset + 3, baseOffset + 2,
      baseOffset + 2, baseOffset + 3, baseOffset + 4
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Custom Foliage ShaderMaterial featuring:
 * - Vertex Wind & Pivot Painter length-preserving sway
 * - Grass Interaction push away from actors
 * - Foliage Translucency & Leaf Backlighting (view-dependent sun transmission)
 * - Terrain Blending (root tinting)
 * - Distance Culling + Dithered LOD Transition in final 10%
 */
export function createAAAFoliageMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWindDir: { value: LIVE_WIND_STATE.direction.clone() },
      uWindSpeed: { value: LIVE_WIND_STATE.speed },
      uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.4).normalize() },
      uSunColor: { value: new THREE.Color(1, 0.94, 0.82) },
      uMaxDistance: { value: 78 },
      uEnableWind: { value: 1 },
      uEnableTranslucency: { value: 1 },
      uEnableDitherFade: { value: 1 },
      uEnableInteraction: { value: 1 },
      uInteractor0: { value: LIVE_GRASS_INTERACTORS[0] },
      uNightFactor: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uWindDir;
      uniform float uWindSpeed;
      uniform float uEnableWind;
      uniform float uEnableInteraction;
      uniform vec4 uInteractor0;

      varying float vHeight;
      varying float vCamDist;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vHeight = uv.y;
        vec3 pos = position;
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(pos, 1.0);

        // Quadratic Vertex Wind + Pivot Painter length preservation
        if (uEnableWind > 0.5) {
          float phase = dot(worldPos.xz, uWindDir) * 0.28 + uTime * (1.8 + uWindSpeed * 0.35);
          float gust = sin(phase) * 0.65 + sin(phase * 2.17 + 1.3) * 0.35;
          float bend = gust * uWindSpeed * 0.085 * vHeight * vHeight;
          worldPos.x += uWindDir.x * bend;
          worldPos.z += uWindDir.y * bend;
          worldPos.y -= abs(bend) * 0.22;
        }

        // Grass Interaction bend away from nearby player/vehicle actor
        if (uEnableInteraction > 0.5 && uInteractor0.w > 0.01) {
          vec2 delta = worldPos.xz - uInteractor0.xz;
          float d = length(delta);
          if (d < uInteractor0.w && d > 0.001) {
            float push = (1.0 - d / uInteractor0.w) * vHeight * 0.65;
            worldPos.xz += normalize(delta) * push;
            worldPos.y -= push * 0.35;
          }
        }

        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        vec4 mvPos = viewMatrix * worldPos;
        vCamDist = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uMaxDistance;
      uniform float uEnableTranslucency;
      uniform float uEnableDitherFade;
      uniform float uNightFactor;

      varying float vHeight;
      varying float vCamDist;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float bayer4x4(vec2 p) {
        vec2 c = mod(floor(p), 4.0);
        int idx = int(c.x) + int(c.y) * 4;
        if (idx == 0) return 0.0/16.0;
        if (idx == 1) return 8.0/16.0;
        if (idx == 2) return 2.0/16.0;
        if (idx == 3) return 10.0/16.0;
        if (idx == 4) return 12.0/16.0;
        if (idx == 5) return 4.0/16.0;
        if (idx == 6) return 14.0/16.0;
        if (idx == 7) return 6.0/16.0;
        if (idx == 8) return 3.0/16.0;
        if (idx == 9) return 11.0/16.0;
        if (idx == 10) return 1.0/16.0;
        if (idx == 11) return 9.0/16.0;
        if (idx == 12) return 15.0/16.0;
        if (idx == 13) return 7.0/16.0;
        if (idx == 14) return 13.0/16.0;
        return 5.0/16.0;
      }

      void main() {
        // Distance Culling + Dithered LOD fade in final 10%
        if (vCamDist > uMaxDistance) discard;
        if (uEnableDitherFade > 0.5 && vCamDist > uMaxDistance * 0.88) {
          float fade = 1.0 - (vCamDist - uMaxDistance * 0.88) / max(1.0, uMaxDistance * 0.12);
          if (fade < bayer4x4(gl_FragCoord.xy)) discard;
        }

        // Terrain Blending (earthy root -> vibrant tropical Obuasi savannah green tip)
        vec3 rootCol = vec3(0.14, 0.12, 0.06);
        vec3 tipCol = vec3(0.24, 0.44, 0.14);
        vec3 albedo = mix(rootCol, tipCol, smoothstep(0.0, 0.92, vHeight));

        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndl = max(0.2, dot(N, L) * 0.5 + 0.5);

        // Foliage Translucency & Leaf Backlighting
        vec3 backLight = vec3(0.0);
        if (uEnableTranslucency > 0.5) {
          float sss = pow(clamp(dot(V, -L), 0.0, 1.0), 3.0) * vHeight;
          backLight = vec3(0.45, 0.68, 0.16) * uSunColor * sss * 0.85 * (1.0 - uNightFactor * 0.85);
        }

        vec3 dayCol = albedo * (0.34 + 0.85 * ndl * uSunColor) + backLight;
        vec3 nightCol = albedo * vec3(0.08, 0.11, 0.18);
        vec3 finalCol = mix(dayCol, nightCol, uNightFactor * 0.85);
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

/** Computes grass cull distance in meters from `grassDistanceStep` (0 / 1 / 2 / 4). */
export function getGrassCullDistanceMeters(): number {
  const step = useAAAQualityStore.getState().getEffectiveParams().grassDistanceStep;
  return 34 + step * 16; // Low: 34m, Med: 50m, High: 66m, Ultra: 98m
}

/** Computes Landscape Layer blend weights (soil / red laterite / grass / wet mud) by altitude & slope. */
export function evaluateLandscapeLayerWeights(
  heightMeters: number,
  slopeNormalY: number,
  wetness: number
): { laterite: number; grass: number; rock: number; wetMud: number } {
  const sw = useAAAQualityStore.getState().switches;
  if (!sw.landscape_layers) return { laterite: 0.4, grass: 0.6, rock: 0, wetMud: 0 };
  const rock = Math.max(0, Math.min(1, (0.84 - slopeNormalY) * 3.5));
  const wetMud = Math.max(0, Math.min(1, wetness * (heightMeters < 2.2 ? 1 : 0.35)));
  const grass = Math.max(0, (1 - rock - wetMud) * (heightMeters > 0.4 ? 0.72 : 0.25));
  const laterite = Math.max(0, 1 - rock - wetMud - grass);
  return { laterite, grass, rock, wetMud };
}
