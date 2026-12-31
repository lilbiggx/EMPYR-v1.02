import * as THREE from "three";
import { canvasToSafeDataTexture, getMapPerfProfile } from "./pixel";

export type ProceduralSurfaceKind =
  | "skin"
  | "cotton"
  | "denim"
  | "kente"
  | "hawaiian"
  | "hoodie"
  | "leather"
  | "tactical"
  | "hair_coils"
  | "hair_braids"
  | "gunmetal"
  | "wood_walnut"
  | "polymer_grip"
  | "blade_steel"
  | "sneaker_mesh"
  | "fur"
  | "feathers"
  | "stucco_wall"
  | "corrugated_metal"
  | "foliage_leaf"
  | "car_paint";

export interface SurfaceTextureSet {
  map: THREE.Texture | null;
  bumpMap: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  roughnessMap: THREE.Texture | null;
}

const _surfaceCache = new Map<ProceduralSurfaceKind, SurfaceTextureSet>();
let _particleSpriteTex: THREE.Texture | null = null;
let _leafParticleTex: THREE.Texture | null = null;
let _rainRippleNormalTex: THREE.DataTexture | null = null;
let _puddleMaskTex: THREE.DataTexture | null = null;

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  return [c, ctx];
}

function packDataTex(
  data: Uint8Array<ArrayBuffer>,
  size: number,
  isLinear: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.DataTexture {
  const perf = getMapPerfProfile();
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = isLinear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = perf.isLowSpec ? 1 : 8;
  tex.needsUpdate = true;
  return tex;
}

function buildPixelSurface(
  size: number,
  repeat: [number, number],
  evalPixel: (u: number, v: number, x: number, y: number, rng: () => number) => [number, number, number, number, number]
): SurfaceTextureSet {
  const albedo = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const heightField = new Float32Array(size * size);
  const rng = createRng(size * 7919 + repeat[0] * 131 + repeat[1] * 37);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const [r, g, b, h, rg] = evalPixel(u, v, x, y, rng);
      const idx = (y * size + x) * 4;
      albedo[idx] = clampByte(r);
      albedo[idx + 1] = clampByte(g);
      albedo[idx + 2] = clampByte(b);
      albedo[idx + 3] = 255;

      const hb = clampByte(h);
      heightField[y * size + x] = hb / 255;
      bump[idx] = hb;
      bump[idx + 1] = hb;
      bump[idx + 2] = hb;
      bump[idx + 3] = 255;

      const rb = clampByte(rg);
      rough[idx] = rb;
      rough[idx + 1] = rb;
      rough[idx + 2] = rb;
      rough[idx + 3] = 255;
    }
  }

  // Compute tileable Sobel 3x3 tangent-space normal map (OpenGL +Y green-up)
  const nStrength = 2.6;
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
      const gx = ((tl + 2 * l + bl) - (tr + 2 * r + br)) * nStrength;
      const gy = ((tl + 2 * t + tr) - (bl + 2 * b + br)) * nStrength;
      const invLen = 1 / Math.hypot(gx, gy, 1.0);
      const idx = (y * size + x) * 4;
      normal[idx] = clampByte((gx * invLen * 0.5 + 0.5) * 255);
      normal[idx + 1] = clampByte((gy * invLen * 0.5 + 0.5) * 255);
      normal[idx + 2] = clampByte((invLen * 0.5 + 0.5) * 255);
      normal[idx + 3] = 255;
    }
  }

  return {
    map: packDataTex(albedo, size, false, repeat[0], repeat[1]),
    bumpMap: packDataTex(bump, size, true, repeat[0], repeat[1]),
    normalMap: packDataTex(normal, size, true, repeat[0], repeat[1]),
    roughnessMap: packDataTex(rough, size, true, repeat[0], repeat[1]),
  };
}

function hash2(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileValueNoise(u: number, v: number, freq: number): number {
  const fx = u * freq;
  const fy = v * freq;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const ix0 = ((x0 % freq) + freq) % freq;
  const iy0 = ((y0 % freq) + freq) % freq;
  const ix1 = (ix0 + 1) % freq;
  const iy1 = (iy0 + 1) % freq;
  const a = hash2(ix0, iy0);
  const b = hash2(ix1, iy0);
  const c = hash2(ix0, iy1);
  const d = hash2(ix1, iy1);
  return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
}

function fbmTile(u: number, v: number, baseFreq: number): number {
  return (
    tileValueNoise(u, v, baseFreq) * 0.56 +
    tileValueNoise(u, v, baseFreq * 2) * 0.28 +
    tileValueNoise(u, v, baseFreq * 4) * 0.16
  );
}

function buildSurfaceTextureSet(kind: ProceduralSurfaceKind): SurfaceTextureSet {
  const perf = getMapPerfProfile();
  const sz = perf.isLowSpec ? 64 : perf.isMobile ? 128 : 256;
  const tau = Math.PI * 2;

  switch (kind) {
    case "skin":
      return buildPixelSurface(sz, [3, 3], (u, v) => {
        const pore = tileValueNoise(u, v, 32);
        const micro = tileValueNoise(u, v, 16);
        const fine = tileValueNoise(u, v, 64);
        const shade = 240 + (micro - 0.5) * 14 + (pore - 0.5) * 8 - (1 - fine) * 4;
        const warmR = shade + 3;
        const warmG = shade - 1;
        const warmB = shade - 4;
        const h = 128 + (pore - 0.5) * 46 + (fine - 0.5) * 32;
        const r = 148 + (1 - pore) * 36 + (micro - 0.5) * 20;
        return [warmR, warmG, warmB, h, r];
      });

    case "cotton":
      return buildPixelSurface(sz, [4, 4], (u, v) => {
        const warp = Math.sin(u * tau * 28);
        const weft = Math.sin(v * tau * 28);
        const weave = ((Math.floor(u * 28) + Math.floor(v * 28)) & 1) ? warp * 0.55 + weft * 0.25 : weft * 0.55 + warp * 0.25;
        const slub = fbmTile(u, v, 8);
        const lum = 234 + weave * 14 + (slub - 0.5) * 18;
        const h = 128 + weave * 68 + (slub - 0.5) * 34;
        const r = 216 - weave * 16 + (slub - 0.5) * 24;
        return [lum, lum, lum, h, r];
      });

    case "denim":
      return buildPixelSurface(sz, [4, 4], (u, v) => {
        const diag = Math.sin((u * 26 + v * 26) * tau);
        const cross = Math.sin((u * 52 - v * 13) * tau) * 0.35;
        const slub = fbmTile(u, v, 6);
        const lum = 226 + diag * 20 + cross * 10 + (slub - 0.5) * 24;
        const h = 128 + diag * 78 + cross * 28;
        const r = 224 - diag * 18 + (slub - 0.5) * 22;
        return [lum - 2, lum, lum + 4, h, r];
      });

    case "kente":
      return buildPixelSurface(sz, [3, 3], (u, v) => {
        const band = Math.floor(v * 8) % 4;
        const col = Math.floor(u * 12) % 3;
        const weave = Math.sin(u * tau * 36) * 0.5 + Math.sin(v * tau * 36) * 0.5;
        let lum = 236 + weave * 14;
        if (band === 0 || band === 2) {
          lum = col === 0 ? 250 : col === 1 ? 210 : 232;
        } else {
          const zig = ((Math.floor(u * 24) + Math.floor(v * 24)) & 1) === 0;
          lum = zig ? 248 : 206;
        }
        const h = 128 + weave * 80 + ((band & 1) ? 18 : -10);
        const r = 192 - weave * 20;
        return [lum + 4, lum, lum - 6, h, r];
      });

    case "hawaiian":
      return buildPixelSurface(sz, [3, 3], (u, v) => {
        const silk = Math.sin(u * tau * 32) * 0.35 + Math.sin(v * tau * 32) * 0.35;
        const leaf = Math.sin(u * tau * 3 + Math.cos(v * tau * 3) * 1.4);
        const petal = tileValueNoise(u, v, 10);
        const lum = 235 + silk * 10 + (leaf > 0.55 ? 14 : -6) + (petal - 0.5) * 14;
        const h = 128 + silk * 44 + (leaf > 0.55 ? 20 : 0);
        const r = 198 - silk * 14;
        return [lum, lum, lum, h, r];
      });

    case "hoodie":
      return buildPixelSurface(sz, [4, 4], (u, v) => {
        const rib = Math.sin(u * tau * 24) * 0.55 + Math.cos(v * tau * 12) * 0.25;
        const fleece = fbmTile(u, v, 16);
        const lum = 228 + rib * 12 + (fleece - 0.5) * 28;
        const h = 128 + rib * 56 + (fleece - 0.5) * 60;
        const r = 234 + (fleece - 0.5) * 20;
        return [lum, lum, lum, h, r];
      });

    case "leather":
      return buildPixelSurface(sz, [3, 3], (u, v) => {
        const pebble = tileValueNoise(u, v, 24);
        const grain = tileValueNoise(u, v, 48);
        const crease = Math.abs(Math.sin((u * 3 + fbmTile(u, v, 4) * 0.7) * tau));
        const val = pebble * 0.65 + grain * 0.35;
        const lum = 226 + (val - 0.5) * 28 - (crease < 0.08 ? 22 : 0);
        const h = 128 + (val - 0.5) * 96 - (crease < 0.08 ? 48 : 0);
        const r = 112 + (1 - val) * 58 + (crease < 0.08 ? 44 : 0);
        return [lum + 2, lum, lum - 2, h, r];
      });

    case "tactical":
      return buildPixelSurface(sz, [5, 5], (u, v) => {
        const gx = Math.abs(((u * 12) % 1) - 0.5);
        const gy = Math.abs(((v * 12) % 1) - 0.5);
        const ripstop = gx < 0.08 || gy < 0.08 ? 1 : 0;
        const weave = Math.sin(u * tau * 36) * Math.sin(v * tau * 36);
        const lum = 228 + ripstop * 18 + weave * 10;
        const h = 120 + ripstop * 78 + weave * 28;
        const r = 188 - ripstop * 28 + weave * 14;
        return [lum, lum, lum, h, r];
      });

    case "hair_coils":
      return buildPixelSurface(sz, [4, 4], (u, v) => {
        const swirlA = Math.sin((u * 14 + Math.sin(v * tau * 14) * 0.35) * tau);
        const swirlB = Math.cos((v * 14 + Math.cos(u * tau * 14) * 0.35) * tau);
        const coil = (swirlA * swirlB + 1) * 0.5;
        const n = fbmTile(u, v, 16);
        const lum = 198 + coil * 48 + (n - 0.5) * 30;
        const h = 64 + coil * 150 + (n - 0.5) * 40;
        const r = 156 + (1 - coil) * 74;
        return [lum, lum, lum, h, r];
      });

    case "hair_braids":
      return buildPixelSurface(sz, [3, 6], (u, v) => {
        const col = Math.floor(u * 6);
        const localU = (u * 6) % 1;
        const dir = localU < 0.5 ? 1 : -1;
        const chev = Math.sin((v * 10 + dir * localU * 2.2) * tau);
        const strand = Math.sin((localU * 8) * tau) * 0.35;
        const seam = Math.min(localU, 1 - localU) < 0.08 ? -42 : 0;
        const lum = 212 + chev * 28 + strand * 14 + seam + ((col & 1) ? 4 : -4);
        const h = 128 + chev * 84 + strand * 24 + seam * 1.4;
        const r = 148 - chev * 28 + (seam < 0 ? 55 : 0);
        return [lum, lum, lum, h, r];
      });

    case "gunmetal":
      return buildPixelSurface(sz, [2, 2], (u, v) => {
        const brush = tileValueNoise(u * 0.25, v, 32) * 0.7 + tileValueNoise(u, v, 48) * 0.3;
        const oil = fbmTile(u, v, 6);
        const scratch = tileValueNoise(u * 0.15, v * 2.5, 40) > 0.88 ? 22 : 0;
        const lum = 222 + (brush - 0.5) * 28 + (oil - 0.5) * 18 + scratch;
        const h = 128 + (brush - 0.5) * 52 + scratch * 1.2;
        const r = 82 + (1 - brush) * 46 + (oil - 0.5) * 26;
        return [lum - 2, lum, lum + 5, h, r];
      });

    case "blade_steel":
      return buildPixelSurface(sz, [2, 3], (u, v) => {
        const grind = tileValueNoise(u * 3.0, v * 0.2, 40);
        const sheen = Math.sin(u * tau * 2) * 10;
        const lum = 236 + (grind - 0.5) * 22 + sheen;
        const h = 128 + (grind - 0.5) * 38;
        const r = 46 + (1 - grind) * 34;
        return [lum - 2, lum, lum + 6, h, r];
      });

    case "wood_walnut":
      return buildPixelSurface(sz, [2, 2], (u, v) => {
        const warp = fbmTile(u, v, 4) * 0.45;
        const ring = Math.sin((u * 9 + warp * 4.5) * tau);
        const grain = tileValueNoise(u, v * 0.25, 32);
        const lum = 216 + ring * 26 + (grain - 0.5) * 20;
        const h = 128 + ring * 52 + (grain - 0.5) * 34;
        const r = 138 - ring * 22 + (1 - grain) * 28;
        return [lum + 10, lum - 2, lum - 16, h, r];
      });

    case "polymer_grip":
      return buildPixelSurface(sz, [6, 6], (u, v) => {
        const d1 = Math.abs(((u * 14 + v * 14) % 1) - 0.5);
        const d2 = Math.abs((((u * 14 - v * 14) % 1) + 1) % 1 - 0.5);
        const diamond = Math.min(d1, d2) * 2;
        const knurl = diamond > 0.28 ? 1 : 0;
        const lum = 205 + knurl * 36;
        const h = 58 + knurl * 164;
        const r = 218 - knurl * 24;
        return [lum, lum, lum, h, r];
      });

    case "sneaker_mesh":
      return buildPixelSurface(sz, [5, 5], (u, v) => {
        const hx = Math.sin(u * tau * 22);
        const hy = Math.sin((v * 22 + (Math.floor(u * 22) & 1) * 0.5) * tau);
        const cell = (hx * hy + 1) * 0.5;
        const lum = 214 + cell * 38;
        const h = 76 + cell * 142;
        const r = 210 - cell * 32;
        return [lum, lum, lum, h, r];
      });

    case "fur":
      return buildPixelSurface(sz, [3, 3], (u, v) => {
        const streak = tileValueNoise(u * 2.5, v * 0.35, 36);
        const clumping = fbmTile(u, v, 8);
        const lum = 216 + (streak - 0.5) * 44 + (clumping - 0.5) * 26;
        const h = 128 + (streak - 0.5) * 124 + (clumping - 0.5) * 36;
        const r = 220 + (1 - streak) * 28;
        return [lum + 3, lum + 1, lum - 2, h, r];
      });

    case "feathers":
      return buildPixelSurface(sz, [3, 3], (u, v) => {
        const row = Math.floor(v * 8);
        const su = ((u * 8 + (row & 1) * 0.5) % 1) - 0.5;
        const sv = (v * 8) % 1;
        const arc = Math.hypot(su * 1.4, sv);
        const barb = Math.sin((su * 18 + sv * 6) * tau) * 0.3;
        const edge = arc < 0.72 ? 1 : 0.45;
        const lum = 208 + edge * 36 + barb * 14;
        const h = 72 + edge * 130 + barb * 28;
        const r = 188 - edge * 24;
        return [lum, lum, lum, h, r];
      });

    case "stucco_wall":
      return buildPixelSurface(sz, [3, 3], (u, v) => {
        const n1 = fbmTile(u, v, 8);
        const n2 = tileValueNoise(u, v, 32);
        const streak = tileValueNoise(u * 2, v * 0.4, 16);
        const lum = 224 + (n1 - 0.5) * 34 + (n2 - 0.5) * 18 - (1 - streak) * 10;
        const h = 128 + (n1 - 0.5) * 86 + (n2 - 0.5) * 64;
        const r = 232 + (n2 - 0.5) * 20;
        return [lum + 2, lum, lum - 4, h, r];
      });

    case "corrugated_metal":
      return buildPixelSurface(sz, [4, 2], (u, v) => {
        const flute = Math.sin(u * tau * 10);
        const patina = fbmTile(u, v, 8);
        const rust = patina > 0.68 ? (patina - 0.68) * 160 : 0;
        const lum = 222 + flute * 24 - rust * 0.4;
        const h = 128 + flute * 114;
        const r = 108 + rust * 1.4 + (patina - 0.5) * 34;
        return [lum + rust * 0.35, lum - rust * 0.15, lum - rust * 0.45, h, r];
      });

    case "foliage_leaf":
      return buildPixelSurface(sz, [2, 2], (u, v) => {
        const vein = Math.exp(-Math.abs(u - 0.5) * 28) * 0.5;
        const ribs = Math.sin((Math.abs(u - 0.5) * 10 + v * 12) * tau) * 0.25;
        const dapple = fbmTile(u, v, 8);
        const lum = 216 + (dapple - 0.5) * 48 + vein * 24 + ribs * 12;
        const h = 128 + vein * 90 + ribs * 52 + (dapple - 0.5) * 32;
        const r = 172 - vein * 30 + (dapple - 0.5) * 30;
        return [lum - 6, lum + 8, lum - 8, h, r];
      });

    case "car_paint":
      return buildPixelSurface(sz, [2, 2], (u, v) => {
        const flake = tileValueNoise(u, v, 64);
        const sheen = Math.sin(v * tau) * 8;
        const lum = 242 + (flake - 0.5) * 16 + sheen;
        const h = 128 + (flake - 0.5) * 16;
        const r = 64 + (1 - flake) * 28;
        return [lum, lum, lum, h, r];
      });
  }
}

export function getSurfaceTextureSet(kind: ProceduralSurfaceKind): SurfaceTextureSet {
  let set = _surfaceCache.get(kind);
  if (!set) {
    set = buildSurfaceTextureSet(kind);
    _surfaceCache.set(kind, set);
  }
  return set;
}

export function getSoftParticleTexture(): THREE.Texture {
  if (_particleSpriteTex) return _particleSpriteTex;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r = Math.min(1, Math.hypot(dx, dy));
      const core = Math.exp(-r * r * 5.2);
      const halo = Math.pow(Math.max(0, 1 - r), 2.0) * 0.72;
      const alpha = Math.min(1, core * 0.85 + halo * 0.55) * Math.max(0, 1 - r);
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = clampByte(alpha * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  _particleSpriteTex = tex;
  return tex;
}

export function getLeafParticleTexture(): THREE.Texture {
  if (_leafParticleTex) return _leafParticleTex;
  const pair = makeCanvas(64);
  if (pair) {
    const [canvas, ctx] = pair;
    ctx.clearRect(0, 0, 64, 64);
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(-0.45);
    const grad = ctx.createLinearGradient(-22, 0, 22, 0);
    grad.addColorStop(0, "rgba(185, 220, 140, 0.92)");
    grad.addColorStop(0.5, "rgba(255, 255, 255, 0.98)");
    grad.addColorStop(1, "rgba(165, 200, 115, 0.90)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.quadraticCurveTo(0, -18, 24, 0);
    ctx.quadraticCurveTo(0, 18, -24, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(120, 145, 90, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(20, 0);
    ctx.stroke();
    ctx.restore();
    _leafParticleTex = canvasToSafeDataTexture(canvas, {
      isLinear: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: false,
    });
    return _leafParticleTex;
  }
  _leafParticleTex = getSoftParticleTexture();
  return _leafParticleTex;
}

export function getRainRippleNormalTexture(): THREE.DataTexture {
  if (_rainRippleNormalTex) return _rainRippleNormalTex;
  const perf = getMapPerfProfile();
  const size = perf.isLowSpec ? 64 : 128;
  const heights = new Float32Array(size * size);
  const rng = createRng(90421);
  const rings: Array<{ cx: number; cy: number; r: number; freq: number; amp: number }> = [];
  for (let i = 0; i < 14; i++) {
    rings.push({
      cx: rng(),
      cy: rng(),
      r: 0.08 + rng() * 0.14,
      freq: 26 + rng() * 20,
      amp: 0.45 + rng() * 0.55,
    });
  }
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let h = 0;
      for (let i = 0; i < rings.length; i++) {
        const rg = rings[i];
        let dx = u - rg.cx;
        let dy = v - rg.cy;
        if (dx > 0.5) dx -= 1;
        if (dx < -0.5) dx += 1;
        if (dy > 0.5) dy -= 1;
        if (dy < -0.5) dy += 1;
        const d = Math.hypot(dx, dy);
        if (d < rg.r) {
          const env = (1 - d / rg.r);
          h += Math.sin(d * rg.freq * Math.PI * 2) * env * env * rg.amp;
        }
      }
      heights[y * size + x] = h;
    }
  }
  const data = new Uint8Array(size * size * 4);
  const strength = 2.6;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const gx = (heights[y * size + xm] - heights[y * size + xp]) * strength;
      const gy = (heights[ym * size + x] - heights[yp * size + x]) * strength;
      const invLen = 1 / Math.hypot(gx, gy, 1);
      const idx = (y * size + x) * 4;
      data[idx] = clampByte((gx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = clampByte((gy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = clampByte((invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  _rainRippleNormalTex = packDataTex(data, size, true, 4, 4);
  return _rainRippleNormalTex;
}

export function getPuddleMaskTexture(): THREE.DataTexture {
  if (_puddleMaskTex) return _puddleMaskTex;
  const perf = getMapPerfProfile();
  const size = perf.isLowSpec ? 64 : 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = fbmTile(u, v, 5) * 0.65 + tileValueNoise(u, v, 12) * 0.35;
      const puddle = n > 0.52 ? Math.min(1, (n - 0.52) / 0.22) : 0;
      const smooth = puddle * puddle * (3 - 2 * puddle);
      const b = clampByte(smooth * 255);
      const idx = (y * size + x) * 4;
      data[idx] = b;
      data[idx + 1] = b;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  _puddleMaskTex = packDataTex(data, size, true, 1, 1);
  return _puddleMaskTex;
}

let _cloudNoiseTex: THREE.DataTexture | null = null;

/**
 * Pre-baked seamless 256×256 multi-octave fBm noise texture for volumetric fog
 * and mist canopies: R = coarse fBm, G = fine warped detail, B = soft puff ridge.
 * Replaces 8-octave per-pixel shader loops with 2 hardware bilinear fetches.
 */
export function getCloudNoiseTexture(): THREE.DataTexture {
  if (_cloudNoiseTex) return _cloudNoiseTex;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const coarse = fbmTile(u, v, 4);
      const fine = fbmTile((u + 0.37) % 1, (v + 0.61) % 1, 9);
      const puff = coarse * 0.58 + fine * 0.42;
      const idx = (y * size + x) * 4;
      data[idx] = clampByte(coarse * 255);
      data[idx + 1] = clampByte(fine * 255);
      data[idx + 2] = clampByte(puff * 255);
      data[idx + 3] = 255;
    }
  }
  _cloudNoiseTex = packDataTex(data, size, true, 1, 1);
  _cloudNoiseTex.anisotropy = 1;
  return _cloudNoiseTex;
}

export function reuploadAllProceduralTextures(): void {
  _surfaceCache.forEach((set) => {
    if (set.map) set.map.needsUpdate = true;
    if (set.bumpMap) set.bumpMap.needsUpdate = true;
    if (set.roughnessMap) set.roughnessMap.needsUpdate = true;
  });
  if (_particleSpriteTex) _particleSpriteTex.needsUpdate = true;
  if (_leafParticleTex) _leafParticleTex.needsUpdate = true;
  if (_rainRippleNormalTex) _rainRippleNormalTex.needsUpdate = true;
  if (_puddleMaskTex) _puddleMaskTex.needsUpdate = true;
  if (_cloudNoiseTex) _cloudNoiseTex.needsUpdate = true;
}
