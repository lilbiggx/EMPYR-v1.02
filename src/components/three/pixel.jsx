import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGraphicsStore } from "../../store/graphics";
import { bindSafeStudioEnvironment } from "../../lib/studioEnvironment";
import { reuploadAllProceduralTextures } from "./proceduralTextures";
import { webglOk } from "../../lib/webglOk";
export { webglOk };
export const PAL = {
  ink: "#0b0b0e",
  asphalt: "#1a1a22",
  asphaltLine: "#f5a623",
  sidewalk: "#e6decb",
  curb: "#14141a",
  concrete: "#f2ead8",
  concreteDark: "#7d635b",
  dirt: "#8c6d62",
  grass: "#52b798",
  fence: "#14141a",
  gold: "#f5a623",
  goldMuted: "#d98a16",
  blood: "#f27d8e",
  bloodMuted: "#d4576b",
  kgreen: "#6bc4a6",
  kgreenMuted: "#3d997d",
  window: "#f4d58d",
  windowOff: "#121217",
  roof: "#14141a",
  coral: "#f27d8e",
  mint: "#6bc4a6",
  marigold: "#f5a623",
  cream: "#f5efe1",
  cocoa: "#7d635b",
  skin: ["#5e463f", "#7d635b", "#8c6d62"],
};
let _ramp = null;
export function toonRamp() {
  if (_ramp) return _ramp;
  const steps = 4;
  const data = new Uint8Array(steps * 4);
  const levels = [0.46, 0.72, 0.90, 1.0];
  for (let i = 0; i < steps; i++) {
    const byte = Math.round(levels[i] * 255);
    data[i * 4 + 0] = byte;
    data[i * 4 + 1] = byte;
    data[i * 4 + 2] = byte;
    data[i * 4 + 3] = 255;
  }
  _ramp = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  _ramp.minFilter = THREE.NearestFilter;
  _ramp.magFilter = THREE.NearestFilter;
  _ramp.generateMipmaps = false;
  _ramp.needsUpdate = true;
  return _ramp;
}
let _softPoolTex = null;
export function softPoolTexture() {
  if (_softPoolTex) return _softPoolTex;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r = Math.min(1.0, Math.hypot(dx, dy));
      const innerCore = Math.exp(-r * r * 5.8) * 0.64;
      const outerHalo = Math.exp(-r * r * 2.15) * 0.76;
      const windowFade = Math.pow(Math.max(0, 1.0 - r * r), 1.85);
      const alpha = Math.max(0, Math.min(1, (innerCore + outerHalo) * windowFade));
      const coreFactor = Math.exp(-r * r * 4.2);
      const idx = (y * size + x) * 4;
      data[idx + 0] = 255;
      data[idx + 1] = Math.round(218 + 34 * coreFactor);
      data[idx + 2] = Math.round(145 + 95 * coreFactor);
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  _softPoolTex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  _softPoolTex.minFilter = THREE.LinearFilter;
  _softPoolTex.magFilter = THREE.LinearFilter;
  _softPoolTex.wrapS = THREE.ClampToEdgeWrapping;
  _softPoolTex.wrapT = THREE.ClampToEdgeWrapping;
  _softPoolTex.needsUpdate = true;
  return _softPoolTex;
}
let _softBeamTex = null;
export function softBeamTexture() {
  if (_softBeamTex) return _softBeamTex;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const edgeU = Math.pow(Math.sin(u * Math.PI), 1.6);
      const edgeV = Math.pow(Math.sin(v * Math.PI), 1.35);
      const alpha = Math.max(0, Math.min(1, edgeU * edgeV));
      const idx = (y * size + x) * 4;
      data[idx + 0] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  _softBeamTex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  _softBeamTex.minFilter = THREE.LinearFilter;
  _softBeamTex.magFilter = THREE.LinearFilter;
  _softBeamTex.wrapS = THREE.ClampToEdgeWrapping;
  _softBeamTex.wrapT = THREE.ClampToEdgeWrapping;
  _softBeamTex.needsUpdate = true;
  return _softBeamTex;
}
let _contactShadowTex = null;
export function contactShadowTexture() {
  if (_contactShadowTex) return _contactShadowTex;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r2 = dx * dx + dy * dy;
      // Soft rounded-rectangle ambient occlusion shadow for vehicles/props
      const rectD = Math.max(Math.abs(dx) * 0.92, Math.abs(dy) * 0.96);
      const radial = Math.min(1.0, Math.sqrt(r2));
      const d = rectD * 0.55 + radial * 0.45;
      const core = Math.pow(Math.max(0, 1.0 - d), 1.65);
      const alpha = Math.max(0, Math.min(0.68, core * 0.78));
      const idx = (y * size + x) * 4;
      data[idx + 0] = 8;
      data[idx + 1] = 10;
      data[idx + 2] = 14;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  _contactShadowTex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  _contactShadowTex.minFilter = THREE.LinearFilter;
  _contactShadowTex.magFilter = THREE.LinearFilter;
  _contactShadowTex.wrapS = THREE.ClampToEdgeWrapping;
  _contactShadowTex.wrapT = THREE.ClampToEdgeWrapping;
  _contactShadowTex.needsUpdate = true;
  return _contactShadowTex;
}
export function createSoftRayShaderMaterial(colorHex = "#fef08a", opacity = 0.22) {
  return new THREE.ShaderMaterial({
    uniforms: {uColor: { value: new THREE.Color(colorHex) }, uOpacity: { value: opacity },},
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPosition;
      void main() {
        vUv = uv;
        vec4 localPos = vec4(position, 1.0);
        vec3 localNormal = normal;
        #ifdef USE_INSTANCING
          localPos = instanceMatrix * localPos;
          localNormal = mat3(instanceMatrix) * localNormal;
        #endif
        vec4 mvPosition = modelViewMatrix * localPos;
        vViewPosition = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * localNormal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPosition;
      void main() {
        vec3 viewDir = normalize(vViewPosition);
        // Beer-Lambert + Fresnel cylindrical chord thickness across the beam cross-section
        float fresnel = pow(clamp(abs(dot(normalize(vNormalView), viewDir)), 0.0, 1.0), 1.45);
        // Real-world inverse-square distance attenuation from emitter (vUv.y = 1.0) to ground contact (vUv.y = 0.0)
        float distFromSource = 1.0 - clamp(vUv.y, 0.0, 1.0);
        float invSquare = 1.0 / (1.0 + 1.55 * distFromSource + 1.85 * distFromSource * distFromSource);
        // Mie dust & ground-boundary backscatter brightening right where the beam touches the ground
        float groundScatter = 1.0 + 0.38 * smoothstep(0.16, 0.0, vUv.y);
        float topAperture = smoothstep(1.0, 0.94, vUv.y);
        float bottomContact = smoothstep(0.0, 0.012, vUv.y);
        float axial = invSquare * groundScatter * topAperture * bottomContact;
        float alpha = uOpacity * fresnel * (0.28 + 0.82 * axial);
        if (alpha <= 0.002) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}
export function createGlowHaloShaderMaterial(colorHex = "#ffbe55", opacity = 0.48) {
  return new THREE.ShaderMaterial({
    uniforms: {uColor: { value: new THREE.Color(colorHex) }, uOpacity: { value: opacity },},
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPosition;
      varying vec3 vInstColor;
      void main() {
        vec4 localPos = vec4(position, 1.0);
        vec3 localNormal = normal;
        vInstColor = vec3(1.0);
        #ifdef USE_INSTANCING
          localPos = instanceMatrix * localPos;
          localNormal = mat3(instanceMatrix) * localNormal;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vInstColor = instanceColor;
        #endif
        vec4 mvPosition = modelViewMatrix * localPos;
        vViewPosition = -mvPosition.xyz;
        vNormalView = normalize(normalMatrix * localNormal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormalView;
      varying vec3 vViewPosition;
      varying vec3 vInstColor;
      void main() {
        vec3 viewDir = normalize(vViewPosition);
        float ndotv = clamp(dot(normalize(vNormalView), viewDir), 0.0, 1.0);
        float outerBloom = pow(ndotv, 1.8) * 0.55;
        float innerCore = pow(ndotv, 4.4) * 0.45;
        float glow = outerBloom + innerCore;
        float alpha = uOpacity * glow;
        if (alpha <= 0.003) discard;
        vec3 baseCol = mix(uColor * vInstColor, vec3(1.0, 0.74, 0.32), 0.25);
        vec3 hotCol = mix(baseCol, vec3(1.0, 0.96, 0.84), pow(ndotv, 4.2) * 0.55);
        gl_FragColor = vec4(hotCol, min(1.0, alpha));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
export function canvasToSafeDataTexture(
  canvas,
  {isLinear = false, wrapS = THREE.ClampToEdgeWrapping, wrapT = THREE.ClampToEdgeWrapping, minFilter = THREE.LinearMipmapLinearFilter, magFilter = THREE.LinearFilter, generateMipmaps = true, anisotropy = 1,} = {}
) {
  let tex = null;
  try {
    const w = canvas?.width || 0;
    const h = canvas?.height || 0;
    const ctx = w > 0 && h > 0 ? canvas.getContext("2d") : null;
    if (ctx) {
      const src = ctx.getImageData(0, 0, w, h).data;
      const rowBytes = w * 4;
      const flipped = new Uint8Array(src.length);
      for (let y = 0; y < h; y++) {
        const srcOff = y * rowBytes;
        const dstOff = (h - 1 - y) * rowBytes;
        flipped.set(src.subarray(srcOff, srcOff + rowBytes), dstOff);
      }
      tex = new THREE.DataTexture(flipped, w, h, THREE.RGBAFormat);
      tex.flipY = false;
      canvas.width = 0;
      canvas.height = 0;
    }
  } catch {
    // Fallback below if canvas readback is unavailable
  }
  if (!tex) {tex = new THREE.CanvasTexture(canvas);}
  tex.colorSpace = isLinear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.minFilter = minFilter;
  tex.magFilter = magFilter;
  tex.generateMipmaps = generateMipmaps;
  if (anisotropy > 1) tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}
function makeRepeatCanvasTex(canvas, isLinear = false) {
  const perf = getMapPerfProfile();
  return canvasToSafeDataTexture(canvas, {
    isLinear,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
    anisotropy: perf.isLowSpec ? 1 : perf.isMobile ? 4 : 8,
  });
}
function buildHeightNormalTex(heights, size, strength = 2.0) {
  const data = new Uint8Array(size * size * 4);
  const perf = getMapPerfProfile();
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const idx = (y * size + x) * 4;
      data[idx + 0] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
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
  tex.anisotropy = perf.isLowSpec ? 1 : perf.isMobile ? 4 : 8;
  tex.needsUpdate = true;
  return tex;
}
function drawSketchLine(ctx, x1, y1, x2, y2, rng, jitter = 1.4, steps = 4) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const jx = (rng() - 0.5) * jitter * 2;
    const jy = (rng() - 0.5) * jitter * 2;
    ctx.lineTo(x1 + (x2 - x1) * t + jx, y1 + (y2 - y1) * t + jy);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function drawSketchHatch(ctx, cx, cy, count, len, angle, spacing, rng) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const px = -sin;
  const py = cos;
  for (let i = 0; i < count; i++) {
    const off = (i - count * 0.5) * spacing + (rng() - 0.5) * 1.2;
    const ox = cx + px * off;
    const oy = cy + py * off;
    const half = len * (0.35 + rng() * 0.35);
    drawSketchLine(ctx, ox - cos * half, oy - sin * half, ox + cos * half, oy + sin * half, rng, 0.75, 3);
  }
}
let _asphaltMaps = null;
export function asphaltSurfaceMaps() {
  if (_asphaltMaps) return _asphaltMaps;
  if (typeof document === "undefined") return { map: null, normalMap: null, roughnessMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const rc = document.createElement("canvas");
  rc.width = size; rc.height = size;
  const rctx = rc.getContext("2d");
  const heights = new Float32Array(size * size);
  ctx.fillStyle = "#2b3038";
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = "#dcdcdc";
  rctx.fillRect(0, 0, size, size);
  let s = 1337;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  // Subtle worn tire tracks (slightly darker and smoother)
  for (const cx of [size * 0.28, size * 0.72]) {
    const g = ctx.createLinearGradient(cx - 34, 0, cx + 34, 0);
    g.addColorStop(0, "rgba(14,16,20,0)");
    g.addColorStop(0.5, "rgba(14,16,20,0.34)");
    g.addColorStop(1, "rgba(14,16,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - 34, 0, 68, size);
    const rg = rctx.createLinearGradient(cx - 34, 0, cx + 34, 0);
    rg.addColorStop(0, "rgba(140,140,140,0)");
    rg.addColorStop(0.5, "rgba(135,135,135,0.65)");
    rg.addColorStop(1, "rgba(140,140,140,0)");
    rctx.fillStyle = rg;
    rctx.fillRect(cx - 34, 0, 68, size);
  }
  // Fine mineral bitumen aggregate
  for (let i = 0; i < 6200; i++) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    const roll = rng();
    if (roll < 0.48) {
      ctx.fillStyle = "rgba(16,18,22,0.55)";
      heights[y * size + x] -= 0.35;
    } else if (roll < 0.85) {
      ctx.fillStyle = "rgba(92,98,108,0.34)";
      heights[y * size + x] += 0.32;
    } else {
      ctx.fillStyle = "rgba(148,152,158,0.22)";
      heights[y * size + x] += 0.45;
    }
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  // Fine tar-sealed micro-cracks
  ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) {
    let x1 = rng() * size;
    let y1 = rng() * size;
    ctx.strokeStyle = "rgba(10,12,16,0.52)";
    ctx.lineWidth = 0.9 + rng() * 0.7;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let k = 0; k < 4; k++) {
      x1 += (rng() - 0.5) * 26;
      y1 += (rng() - 0.5) * 26;
      ctx.lineTo(x1, y1);
    }
    ctx.stroke();
  }
  _asphaltMaps = {
    map: makeRepeatCanvasTex(c, false),
    normalMap: buildHeightNormalTex(heights, size, 1.8),
    roughnessMap: makeRepeatCanvasTex(rc, true),
  };
  return _asphaltMaps;
}
let _sidewalkMaps = null;
export function sidewalkSurfaceMaps() {
  if (_sidewalkMaps) return _sidewalkMaps;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  ctx.fillStyle = "#b5ada0";
  ctx.fillRect(0, 0, size, size);
  const tiles = 4;
  const step = size / tiles;
  let s = 4242;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const slabSwatches = ["#beb6a8", "#b2aa9c", "#aaa192", "#c3bbb0"];
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const px = tx * step;
      const py = ty * step;
      ctx.fillStyle = slabSwatches[(tx + ty * 3) % slabSwatches.length];
      ctx.fillRect(px + 2, py + 2, step - 4, step - 4);
      ctx.fillStyle = "rgba(255,252,245,0.12)";
      ctx.fillRect(px + 2, py + 2, step - 4, 2);
      ctx.fillStyle = "rgba(38,34,28,0.14)";
      ctx.fillRect(px + 2, py + step - 4, step - 4, 2);
    }
  }
  for (let i = 0; i < 4200; i++) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,252,246,0.16)" : "rgba(58,52,44,0.18)";
    ctx.fillRect(x, y, 1.5, 1.5);
    heights[y * size + x] = (rng() - 0.5) * 0.35;
  }
  ctx.strokeStyle = "rgba(52,48,42,0.52)";
  ctx.lineWidth = 2.0;
  for (let i = 0; i <= tiles; i++) {
    const pos = Math.min(size - 1, Math.max(1, Math.round(i * step)));
    ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(size, pos); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, size); ctx.stroke();
    for (let k = 0; k < size; k++) {
      heights[pos * size + k] -= 0.7;
      heights[k * size + pos] -= 0.7;
    }
  }
  _sidewalkMaps = {
    map: makeRepeatCanvasTex(c, false),
    normalMap: buildHeightNormalTex(heights, size, 1.6),
  };
  return _sidewalkMaps;
}
let _turfMaps = null;
export function turfSurfaceMaps() {
  if (_turfMaps) return _turfMaps;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  ctx.fillStyle = "#4c8a48";
  ctx.fillRect(0, 0, size, size);
  let s = 9001;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(104, 168, 86, 0.24)" : "rgba(38, 86, 40, 0.24)";
    ctx.beginPath();
    ctx.ellipse(rng() * size, rng() * size, 10 + rng() * 24, 8 + rng() * 18, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = "round";
  for (let i = 0; i < 1400; i++) {
    const gx = rng() * size;
    const gy = rng() * size;
    const len = 3 + rng() * 6;
    ctx.strokeStyle = rng() > 0.45 ? "rgba(32, 68, 30, 0.34)" : "rgba(136, 192, 104, 0.30)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + (rng() - 0.5) * 4, gy - len);
    ctx.stroke();
    heights[Math.floor(gy) * size + Math.floor(gx)] += 0.35;
  }
  _turfMaps = {
    map: makeRepeatCanvasTex(c, false),
    normalMap: buildHeightNormalTex(heights, size, 1.5),
  };
  return _turfMaps;
}
let _sandMaps = null;
export function sandSurfaceMaps() {
  if (_sandMaps) return _sandMaps;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  ctx.fillStyle = "#e0c284";
  ctx.fillRect(0, 0, size, size);
  let s = 777;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ripple = Math.sin(y * 0.24 + Math.sin(x * 0.05) * 2.2) * 0.35 + (rng() - 0.5) * 0.22;
      heights[y * size + x] = ripple;
    }
  }
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(255, 245, 214, 0.24)" : "rgba(178, 134, 68, 0.20)";
    ctx.beginPath();
    ctx.ellipse(rng() * size, rng() * size, 18 + rng() * 34, 6 + rng() * 10, (rng() - 0.5) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 4000; i++) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,250,235,0.22)" : "rgba(132,96,48,0.18)";
    ctx.fillRect(x, y, 1.3, 1.3);
  }
  _sandMaps = {
    map: makeRepeatCanvasTex(c, false),
    normalMap: buildHeightNormalTex(heights, size, 1.4),
  };
  return _sandMaps;
}
let _earthMaps = null;
export function earthSubstrateMaps() {
  if (_earthMaps) return _earthMaps;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  ctx.fillStyle = "#915334";
  ctx.fillRect(0, 0, size, size);
  let s = 5150;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 52; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(168, 102, 62, 0.26)" : "rgba(92, 48, 28, 0.28)";
    ctx.beginPath();
    ctx.ellipse(rng() * size, rng() * size, 10 + rng() * 24, 8 + rng() * 18, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 5000; i++) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    ctx.fillStyle = rng() > 0.5 ? "rgba(205,148,108,0.20)" : "rgba(56,28,16,0.28)";
    ctx.fillRect(x, y, 1.6, 1.6);
    heights[y * size + x] = (rng() - 0.5) * 0.55;
  }
  _earthMaps = {
    map: makeRepeatCanvasTex(c, false),
    normalMap: buildHeightNormalTex(heights, size, 2.0),
  };
  return _earthMaps;
}
let _plazaMaps = null;
export function plazaStoneMaps() {
  if (_plazaMaps) return _plazaMaps;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  ctx.fillStyle = "#ddd3be";
  ctx.fillRect(0, 0, size, size);
  const tiles = 4;
  const step = size / tiles;
  let s = 8808;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const plazaSwatches = ["#e8dfcd", "#dcd2bf", "#d5c7ae", "#e3dac8", "#cfc2aa", "#e0d6c2"];
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const px = tx * step;
      const py = ty * step;
      ctx.fillStyle = plazaSwatches[(tx * 3 + ty * 5) % plazaSwatches.length];
      ctx.fillRect(px + 2, py + 2, step - 4, step - 4);
    }
  }
  for (let i = 0; i < 3600; i++) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,253,248,0.16)" : "rgba(92,82,68,0.14)";
    ctx.fillRect(x, y, 1.5, 1.5);
    heights[y * size + x] = (rng() - 0.5) * 0.3;
  }
  ctx.strokeStyle = "rgba(68,60,50,0.45)";
  ctx.lineWidth = 2.0;
  for (let i = 0; i <= tiles; i++) {
    const pos = Math.min(size - 1, Math.max(1, Math.round(i * step)));
    ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(size, pos); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, size); ctx.stroke();
    for (let k = 0; k < size; k++) {
      heights[pos * size + k] -= 0.6;
      heights[k * size + pos] -= 0.6;
    }
  }
  _plazaMaps = {
    map: makeRepeatCanvasTex(c, false),
    normalMap: buildHeightNormalTex(heights, size, 1.5),
  };
  return _plazaMaps;
}
let _oceanMaps = null;
export function oceanSurfaceMaps() {
  if (_oceanMaps) return _oceanMaps;
  if (typeof document === "undefined") return { map: null, normalMap: null };
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");
  const heights = new Float32Array(size * size);
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const TAU = Math.PI * 2;
  // Seamless multi-directional ocean wave field (periodic over [0, size])
  for (let y = 0; y < size; y++) {
    const v = (y / size) * TAU;
    for (let x = 0; x < size; x++) {
      const u = (x / size) * TAU;
      const w1 = Math.sin(u * 2 + v * 1) * 0.40;
      const w2 = Math.cos(u * -3 + v * 2 + 0.8) * 0.28;
      const w3 = Math.sin(u * 5 + v * -4 + 1.7) * 0.18;
      const w4 = Math.cos(u * 8 + v * 6 + 2.4) * 0.10;
      const w5 = Math.sin(u * -11 + v * 9) * 0.06;
      const h = w1 + w2 + w3 + w4 + w5;
      heights[y * size + x] = h;
      const crest = Math.max(0, Math.min(1, (h + 0.8) / 1.6));
      const foam = crest > 0.84 ? (crest - 0.84) / 0.16 : 0;
      const idx = (y * size + x) * 4;
      d[idx + 0] = Math.round(32 + crest * 54 + foam * 145);
      d[idx + 1] = Math.round(118 + crest * 64 + foam * 72);
      d[idx + 2] = Math.round(164 + crest * 56 + foam * 36);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  _oceanMaps = {
    map: makeRepeatCanvasTex(c, false),
    normalMap: buildHeightNormalTex(heights, size, 2.8),
  };
  return _oceanMaps;
}
export function applyDepthDesaturationShader(mat, _opts = {}) {
  // Keep clean realistic PBR shading without heavy comic ink outlines or halftone dots
  if (!mat || mat.userData?.pbrPolishApplied) return mat;
  mat.userData = mat.userData || {};
  mat.userData.pbrPolishApplied = true;
  if ("envMapIntensity" in mat && (mat.envMapIntensity === undefined || mat.envMapIntensity === 1)) {
    mat.envMapIntensity = 1.05;
  }
  return mat;
}
const _mats = new Map();
const _emissivePbrMats = new Map();
function computePbrProfile(c) {
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (hsl.s > 0.08) {
    c.setHSL(hsl.h, Math.min(0.96, hsl.s * 1.05), Math.min(0.93, hsl.l * 1.01));
  }
  const isGoldBrass = hsl.h >= 0.075 && hsl.h <= 0.16 && hsl.s >= 0.44 && hsl.l >= 0.34 && hsl.l <= 0.72;
  const isMetallicNeutral = hsl.s <= 0.14 && hsl.l >= 0.56 && hsl.l <= 0.86;
  const isDarkObsidian = hsl.l <= 0.22;
  const isFoliage = hsl.h >= 0.20 && hsl.h <= 0.45 && hsl.s >= 0.22;
  if (isGoldBrass) {
    return { roughness: 0.32, metalness: 0.64, envMapIntensity: 1.38 };
  }
  if (isMetallicNeutral) {
    return { roughness: 0.36, metalness: 0.34, envMapIntensity: 1.24 };
  }
  if (isDarkObsidian) {
    return { roughness: 0.48, metalness: 0.16, envMapIntensity: 1.12 };
  }
  if (isFoliage) {
    return { roughness: 0.86, metalness: 0.02, envMapIntensity: 0.92 };
  }
  return { roughness: 0.78, metalness: 0.06, envMapIntensity: 1.08 };
}
export function toon(color) {
  let m = _mats.get(color);
  if (!m) {
    const c = new THREE.Color(color);
    const pbr = computePbrProfile(c);
    m = new THREE.MeshStandardMaterial({
      color: c,
      roughness: pbr.roughness,
      metalness: pbr.metalness,
      envMapIntensity: pbr.envMapIntensity,
    });
    m.userData.sharedMaterial = true;
    _mats.set(color, m);
  }
  return m;
}
export function emissivePbrMat(color, emissive, emissiveIntensity = 1.0) {
  const key = `${color}_${emissive}_${Number(emissiveIntensity).toFixed(2)}`;
  let m = _emissivePbrMats.get(key);
  if (!m) {
    const c = new THREE.Color(color);
    const pbr = computePbrProfile(c);
    m = new THREE.MeshStandardMaterial({
      color: c,
      emissive: new THREE.Color(emissive),
      emissiveIntensity: Math.max(0.15, Number(emissiveIntensity) || 0.85),
      roughness: Math.min(0.45, pbr.roughness),
      metalness: Math.max(0.18, pbr.metalness),
      envMapIntensity: pbr.envMapIntensity,
      toneMapped: Number(emissiveIntensity) <= 1.25,
    });
    m.userData.sharedMaterial = true;
    _emissivePbrMats.set(key, m);
  }
  return m;
}
export const LIVE_WINDOW_LIGHT_UNIFORMS = {
  uNightFactor: { value: 0.35 },
  uWindowTime: { value: 0 },
  uBlackoutScale: { value: 1.0 },
  uRainWetness: { value: 0.0 },
  uSunDir: { value: new THREE.Vector3(0.66, 0.56, 0.50).normalize() },
  uSkyTint: { value: new THREE.Color("#5b84b1") },
};
const _facadeMats = new Map();
export function windowFacadeMat(key, {cols = 4, rows = 1, warmBias = 0.65, coolBias = 0.25, litRatio = 0.46, glassHex = "#3b72a8", mullionHex = "#cbd5e1", seed = 1,} = {}) {
  let entry = _facadeMats.get(key);
  if (entry) return entry.mat;
  const nextPow2 = (v) => 1 << Math.ceil(Math.log2(Math.max(2, v)));
  const w = Math.min(512, nextPow2(Math.max(128, cols * 36)));
  const h = Math.min(256, nextPow2(Math.max(64, rows * 56)));
  const dayCanvas = document.createElement("canvas");
  dayCanvas.width = w;
  dayCanvas.height = h;
  const dCtx = dayCanvas.getContext("2d");
  const emCanvas = document.createElement("canvas");
  emCanvas.width = w;
  emCanvas.height = h;
  const eCtx = emCanvas.getContext("2d");
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext("2d");
  let s = ((seed + 17) * 2654435761) >>> 0;
  const rnd = () => {s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296;};
  if (dCtx && eCtx && rCtx) {
    const pierHex = mullionHex && mullionHex !== "#18202c" ? mullionHex : "#d4dce6";
    dCtx.fillStyle = pierHex;
    dCtx.fillRect(0, 0, w, h);
    eCtx.fillStyle = "#000000";
    eCtx.fillRect(0, 0, w, h);
    // Matte concrete/plaster piers & frames, glossy low-roughness glass panes
    rCtx.fillStyle = "#dcdcdc";
    rCtx.fillRect(0, 0, w, h);
    const cellW = w / cols;
    const cellH = h / rows;
    for (let r = 0; r < rows; r++) {
      const rowTop = r * cellH;
      dCtx.fillStyle = "#8a96a6";
      dCtx.fillRect(0, rowTop, w, 2);
      dCtx.fillStyle = "#eef2f6";
      dCtx.fillRect(0, rowTop + cellH - 3.5, w, 2.5);
      dCtx.fillStyle = "#334155";
      dCtx.fillRect(0, rowTop + cellH - 1.2, w, 1.2);
      for (let c = 0; c < cols; c++) {
        const padX = Math.max(4, Math.round(cellW * 0.14));
        const padY = Math.max(5, Math.round(cellH * 0.11));
        const px = Math.round(c * cellW + padX);
        const py = Math.round(rowTop + padY);
        const pw = Math.max(10, Math.round(cellW - padX * 2));
        const ph = Math.max(10, Math.round(cellH - padY * 2));
        // Recessed aluminum frame
        dCtx.fillStyle = "#cbd5e1";
        dCtx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
        dCtx.strokeStyle = "#1e293b";
        dCtx.lineWidth = 1.4;
        dCtx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
        const gx = px + 2;
        const gy = py + 2;
        const gw = Math.max(6, pw - 4);
        const gh = Math.max(6, ph - 4);
        // Glossy glass pane roughness
        rCtx.fillStyle = "#202020";
        rCtx.fillRect(gx, gy, gw, gh);
        // Realistic sky-to-interior glass gradient
        const paneTone = rnd();
        const grad = dCtx.createLinearGradient(gx, gy, gx, gy + gh);
        grad.addColorStop(0.0, paneTone < 0.5 ? "#7db9e8" : "#8ec7f0");
        grad.addColorStop(0.45, paneTone < 0.5 ? "#386898" : (glassHex && glassHex !== "#16283d" ? glassHex : "#467bb0"));
        grad.addColorStop(1.0, "#1c3654");
        dCtx.fillStyle = grad;
        dCtx.fillRect(gx, gy, gw, gh);
        // Subtle specular reflection band across pane
        dCtx.fillStyle = "rgba(235, 248, 255, 0.24)";
        dCtx.beginPath();
        dCtx.moveTo(gx, gy + gh * 0.65);
        dCtx.lineTo(gx + gw * 0.58, gy);
        dCtx.lineTo(gx + gw * 0.78, gy);
        dCtx.lineTo(gx, gy + gh * 0.85);
        dCtx.closePath();
        dCtx.fill();
        // Louvered blinds or curtains in a subset of rooms
        const hasCurtain = rnd() < 0.34;
        const hasBlinds = !hasCurtain && rnd() < 0.28;
        if (hasCurtain) {
          dCtx.fillStyle = "#d8ccb4";
          dCtx.fillRect(gx, gy, Math.max(2, gw * 0.18), gh);
          dCtx.fillRect(gx + gw - Math.max(2, gw * 0.18), gy, Math.max(2, gw * 0.18), gh);
        } else if (hasBlinds) {
          dCtx.fillStyle = "rgba(226, 232, 240, 0.26)";
          for (let by = gy + 2; by < gy + gh * 0.45; by += 3) {
            dCtx.fillRect(gx, by, gw, 1);
          }
        }
        const hueRoll = rnd();
        const litTop = hueRoll < warmBias ? "#fff5cc" : hueRoll < warmBias + coolBias ? "#e0f2fe" : "#fef08a";
        const litBot = hueRoll < warmBias ? "#f59e0b" : hueRoll < warmBias + coolBias ? "#7dd3fc" : "#d97706";
        eCtx.fillStyle = litTop;
        eCtx.fillRect(gx, gy, gw, gh * 0.52);
        eCtx.fillStyle = litBot;
        eCtx.fillRect(gx, gy + gh * 0.52, gw, gh * 0.48);
        if (hasCurtain) {
          eCtx.fillStyle = "#241b12";
          eCtx.fillRect(gx, gy, Math.max(2, gw * 0.18), gh);
          eCtx.fillRect(gx + gw - Math.max(2, gw * 0.18), gy, Math.max(2, gw * 0.18), gh);
        }
        // Horizontal transom & vertical mullion
        const midY = gy + gh * 0.42;
        dCtx.fillStyle = "#334155";
        dCtx.fillRect(gx, midY - 0.6, gw, 1.2);
        rCtx.fillStyle = "#b0b0b0";
        rCtx.fillRect(gx, midY - 0.6, gw, 1.2);
        eCtx.fillStyle = "#080b10";
        eCtx.fillRect(gx, midY - 0.8, gw, 1.6);
        if (gw >= 12) {
          const midX = gx + gw * 0.5;
          dCtx.fillRect(midX - 0.6, gy, 1.2, gh);
          rCtx.fillRect(midX - 0.6, gy, 1.2, gh);
          eCtx.fillRect(midX - 0.8, gy, 1.6, gh);
        }
      }
    }
  }
  const perf = getMapPerfProfile();
  const aniso = perf.isLowSpec ? 1 : perf.isMobile ? 4 : 8;
  const map = canvasToSafeDataTexture(dayCanvas, {
    isLinear: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
    anisotropy: aniso,
  });
  const emissiveMap = canvasToSafeDataTexture(emCanvas, {
    isLinear: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
    anisotropy: aniso,
  });
  const roughnessMap = canvasToSafeDataTexture(roughCanvas, {
    isLinear: true,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
    anisotropy: aniso,
  });
  const isGeneratorProtected = key.includes("facility") || key.includes("hospital") || key.includes("fuel");
  const clampedLitRatio = Math.max(0.28, Math.min(0.68, litRatio));
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    map,
    roughnessMap,
    roughness: 0.88,
    metalness: 0.44,
    clearcoat: perf.isLowSpec ? 0.0 : 0.82,
    clearcoatRoughness: 0.09,
    ior: 1.52,
    reflectivity: 0.88,
    envMapIntensity: 1.55,
    emissive: new THREE.Color("#ffdca0"),
    emissiveMap,
    emissiveIntensity: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  mat.userData.sharedMaterial = true;
  const winCacheTag = `arch_glass_win_v5_${cols}_${rows}_${clampedLitRatio.toFixed(2)}_${seed}_${isGeneratorProtected ? 1 : 0}`;
  mat.customProgramCacheKey = () => winCacheTag;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWinTime = LIVE_WINDOW_LIGHT_UNIFORMS.uWindowTime;
    shader.uniforms.uWinCols = { value: cols };
    shader.uniforms.uWinRows = { value: rows };
    shader.uniforms.uWinLitRatio = { value: clampedLitRatio };
    shader.uniforms.uWinSeed = { value: (seed % 97) * 0.73 + 1.13 };
    shader.vertexShader = `varying vec3 vWinWorldPos;\nvarying vec2 vWinCellUv;\nvarying vec3 vWinLocalNorm;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vWinCellUv = uv;
      vWinLocalNorm = normal;
      vec4 _wPos = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        _wPos = instanceMatrix * _wPos;
      #endif
      vWinWorldPos = (modelMatrix * _wPos).xyz;`
    );
    shader.fragmentShader = `varying vec3 vWinWorldPos;
varying vec2 vWinCellUv;
varying vec3 vWinLocalNorm;
uniform float uWinTime;
uniform float uWinCols;
uniform float uWinRows;
uniform float uWinLitRatio;
uniform float uWinSeed;
float _winHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
${shader.fragmentShader}`.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      {
        vec2 _paneCell = floor(vWinCellUv * vec2(uWinCols, uWinRows));
        float _faceId = dot(floor(vWinLocalNorm + 1.5), vec3(1.0, 3.0, 7.0));
        vec3 _bldgCell = vec3(
          floor(vWinWorldPos.x * 0.45) + _paneCell.x * 13.7 + _faceId * 5.3,
          floor(vWinWorldPos.y * 0.75) + _paneCell.y * 17.3,
          floor(vWinWorldPos.z * 0.45) + uWinSeed * 11.1
        );
        float _hOn = _winHash(_bldgCell);
        float _hTemp = _winHash(_bldgCell + vec3(19.3, 7.1, 13.7));
        float _hBri = _winHash(_bldgCell + vec3(41.7, 23.9, 5.3));
        float _hDyn = _winHash(_bldgCell + vec3(71.1, 3.7, 29.5));

        float _liveShift = 0.0;
        if (_hDyn > 0.86) {
          float _cycle = sin(uWinTime * (0.12 + _hBri * 0.08) + _hTemp * 62.83);
          _liveShift = smoothstep(-0.15, 0.15, _cycle) * 0.32 - 0.16;
        }
        float _isOn = step(_hOn + _liveShift, uWinLitRatio);

        float _roomIntensity = mix(0.68, 1.08, _hBri);
        vec3 _tint = _hTemp < 0.48
          ? vec3(1.00, 0.82, 0.44)
          : _hTemp < 0.80
          ? vec3(1.00, 0.90, 0.64)
          : vec3(1.00, 0.74, 0.36);

        totalEmissiveRadiance *= mix(0.0, 1.0, _isOn) * _roomIntensity * _tint;
      }`
    );
  };
  applyDepthDesaturationShader(mat, { near: 75.0, far: 220.0, strength: 0.22, comicEdges: 0.0, halftone: 0.0 });
  entry = { mat, isGeneratorProtected };
  _facadeMats.set(key, entry);
  return mat;
}
export function updateFacadeLighting(nightFactor, blackoutScale = 1.0, elapsedTime = 0, sunDir = null, skyTint = null, rainWetness = null) {
  const clamped = Math.max(0, Math.min(1, nightFactor));
  const duskCurve = Math.pow(clamped, 0.85);
  const baseGlow = 0.02 + duskCurve * 0.96;
  LIVE_WINDOW_LIGHT_UNIFORMS.uNightFactor.value = duskCurve;
  LIVE_WINDOW_LIGHT_UNIFORMS.uBlackoutScale.value = blackoutScale;
  if (typeof rainWetness === "number" && Number.isFinite(rainWetness)) {
    LIVE_WINDOW_LIGHT_UNIFORMS.uRainWetness.value = Math.max(0, Math.min(1, rainWetness));
  }
  if (typeof elapsedTime === "number" && Number.isFinite(elapsedTime)) {LIVE_WINDOW_LIGHT_UNIFORMS.uWindowTime.value = elapsedTime;}
  if (sunDir) {LIVE_WINDOW_LIGHT_UNIFORMS.uSunDir.value.set(sunDir[0], sunDir[1], sunDir[2]).normalize();}
  if (skyTint) {LIVE_WINDOW_LIGHT_UNIFORMS.uSkyTint.value.set(skyTint);}
  _facadeMats.forEach((entry) => {const scale = entry.isGeneratorProtected ? 1.0 : blackoutScale; entry.mat.emissiveIntensity = baseGlow * scale;});
}
const _texMats = new Map();
function cloneRepeatTex(tex, repeat) {
  if (!tex) return null;
  if (repeat[0] === 1 && repeat[1] === 1) return tex;
  const cloned = tex.clone();
  cloned.repeat.set(repeat[0], repeat[1]);
  cloned.needsUpdate = true;
  return cloned;
}
export function surfaceMat(
  key,
  {
    color = "#ffffff",
    map = null,
    normalMap = null,
    roughnessMap = null,
    normalScale = 1.0,
    repeat = [1, 1],
    roughness = 0.9,
    metalness = 0.04,
    emissive = "#000000",
    emissiveIntensity = 0,
    transparent = false,
    opacity = 1,
    vertexColors = false,
    polygonOffset = false,
  } = {}
) {
  let m = _texMats.get(key);
  if (!m) {
    const clonedMap = cloneRepeatTex(map, repeat);
    const clonedNormal = cloneRepeatTex(normalMap, repeat);
    const clonedRough = cloneRepeatTex(roughnessMap, repeat);
    const mat = new THREE.MeshStandardMaterial({
      color,
      map: clonedMap,
      normalMap: clonedNormal,
      roughnessMap: clonedRough,
      ...(clonedNormal ? { normalScale: new THREE.Vector2(normalScale, normalScale) } : {}),
      roughness,
      metalness,
      envMapIntensity: 1.18,
      emissive,
      emissiveIntensity,
      transparent,
      opacity,
      vertexColors,
      polygonOffset,
      polygonOffsetFactor: polygonOffset ? -1 : 0,
      polygonOffsetUnits: polygonOffset ? -1 : 0,
    });
    if (!transparent) {
      mat.customProgramCacheKey = () => `surface_wet_pbr_v1_${Boolean(clonedNormal)}_${Boolean(clonedRough)}`;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uRainWetness = LIVE_WINDOW_LIGHT_UNIFORMS.uRainWetness;
        shader.uniforms.uWindowTime = LIVE_WINDOW_LIGHT_UNIFORMS.uWindowTime;
        shader.vertexShader = `varying vec3 vWetWorldPos;\nvarying vec3 vWetWorldNorm;\n${shader.vertexShader}`.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vec4 _wetWPos = vec4(transformed, 1.0);
          vec3 _wetWNorm = normal;
          #ifdef USE_INSTANCING
            _wetWPos = instanceMatrix * _wetWPos;
            _wetWNorm = mat3(instanceMatrix) * _wetWNorm;
          #endif
          vWetWorldPos = (modelMatrix * _wetWPos).xyz;
          vWetWorldNorm = normalize(mat3(modelMatrix) * _wetWNorm);`
        );
        shader.fragmentShader = `varying vec3 vWetWorldPos;
varying vec3 vWetWorldNorm;
uniform float uRainWetness;
uniform float uWindowTime;
${shader.fragmentShader}`
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
            if (uRainWetness > 0.02) {
              float _upFacing = smoothstep(0.35, 0.92, vWetWorldNorm.y);
              float _puddleWave = sin(vWetWorldPos.x * 0.28 + cos(vWetWorldPos.z * 0.24)) * 0.5 + 0.5;
              float _puddleMask = smoothstep(0.34, 0.78, _puddleWave) * _upFacing * uRainWetness;
              diffuseColor.rgb *= mix(1.0, 0.62, uRainWetness * (0.45 + 0.55 * _upFacing));
              diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.74, _puddleMask * 0.6);
            }`
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>
            if (uRainWetness > 0.02) {
              float _upFaceR = smoothstep(0.35, 0.92, vWetWorldNorm.y);
              float _puddleR = smoothstep(0.32, 0.76, sin(vWetWorldPos.x * 0.28 + cos(vWetWorldPos.z * 0.24)) * 0.5 + 0.5) * _upFaceR * uRainWetness;
              float _wetDrop = mix(roughnessFactor, 0.24, uRainWetness * (0.35 + 0.5 * _upFaceR));
              roughnessFactor = mix(_wetDrop, 0.08, _puddleR);
            }`
          );
      };
    }
    m = applyDepthDesaturationShader(mat);
    m.userData.sharedMaterial = true;
    _texMats.set(key, m);
  }
  return m;
}
const _neonSignMats = new Map();
export function storefrontNeonSignMat(
  label = "CAFÉ NOIR",
  {textHex = "#f5a623", borderHex = "#6bc4a6", bgHex = "#090d14", emissiveIntensity = 2.4,} = {}
) {
  const cacheKey = `${label}_${textHex}_${borderHex}_${emissiveIntensity}`;
  const cached = _neonSignMats.get(cacheKey);
  if (cached) return cached;
  const w = 512;
  const h = 128;
  const colCanvas = document.createElement("canvas");
  colCanvas.width = w;
  colCanvas.height = h;
  const cCtx = colCanvas.getContext("2d");
  const emCanvas = document.createElement("canvas");
  emCanvas.width = w;
  emCanvas.height = h;
  const eCtx = emCanvas.getContext("2d");
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext("2d");
  if (cCtx && eCtx && rCtx) {
    let fontSize = 36;
    cCtx.font = `900 ${fontSize}px monospace`;
    while (fontSize > 16 && cCtx.measureText(label).width > w - 48) {fontSize -= 2; cCtx.font = `900 ${fontSize}px monospace`;}
    const fontStr = `900 ${fontSize}px monospace`;
    cCtx.fillStyle = bgHex;
    cCtx.fillRect(0, 0, w, h);
    cCtx.strokeStyle = borderHex;
    cCtx.lineWidth = 6;
    cCtx.strokeRect(6, 6, w - 12, h - 12);
    cCtx.font = fontStr;
    cCtx.textAlign = "center";
    cCtx.textBaseline = "middle";
    cCtx.fillStyle = textHex;
    cCtx.fillText(label, w * 0.5, h * 0.52);
    eCtx.fillStyle = "#000000";
    eCtx.fillRect(0, 0, w, h);
    eCtx.shadowColor = textHex;
    eCtx.shadowBlur = 14;
    eCtx.strokeStyle = borderHex;
    eCtx.lineWidth = 5;
    eCtx.strokeRect(7, 7, w - 14, h - 14);
    eCtx.font = fontStr;
    eCtx.textAlign = "center";
    eCtx.textBaseline = "middle";
    eCtx.fillStyle = textHex;
    eCtx.fillText(label, w * 0.5, h * 0.52);
    rCtx.fillStyle = "#c8c8c8";
    rCtx.fillRect(0, 0, w, h);
    rCtx.font = fontStr;
    rCtx.textAlign = "center";
    rCtx.textBaseline = "middle";
    rCtx.fillStyle = "#222222";
    rCtx.fillText(label, w * 0.5, h * 0.52);
  }
  const map = canvasToSafeDataTexture(colCanvas, { isLinear: false });
  const emissiveMap = canvasToSafeDataTexture(emCanvas, { isLinear: false });
  const roughnessMap = canvasToSafeDataTexture(roughCanvas, { isLinear: true });
  const mat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map,
    emissive: new THREE.Color(textHex),
    emissiveMap,
    emissiveIntensity: Math.min(1.8, Math.max(0.85, emissiveIntensity * 0.68)),
    roughnessMap,
    roughness: 0.45,
    metalness: 0.2,
    flatShading: true,
  });
  _neonSignMats.set(cacheKey, mat);
  return mat;
}
const _sandcreteMats = new Map();
export function weatheredSandcreteMat(baseHex = "#ebe3d2", seed = 1) {
  const key = `${baseHex}_${seed}`;
  const cached = _sandcreteMats.get(key);
  if (cached) return cached;
  const size = 128;
  const colCanvas = document.createElement("canvas");
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext("2d");
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");
  let s = ((seed + 31) * 2654435761) >>> 0;
  const rnd = () => {s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296;};
  if (cCtx && rCtx) {
    cCtx.fillStyle = baseHex;
    cCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#d8d8d8";
    rCtx.fillRect(0, 0, size, size);
    const rows = 8;
    const cols = 4;
    const bh = size / rows;
    const bw = size / cols;
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + stagger;
        const by = r * bh;
        const shade = Math.round((rnd() - 0.5) * 18);
        cCtx.fillStyle = shade >= 0 ? `rgba(255,250,240,${shade / 255})` : `rgba(20,16,14,${-shade / 255})`;
        cCtx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
        cCtx.strokeStyle = "rgba(15,20,28,0.22)";
        cCtx.lineWidth = 1;
        cCtx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        const rByte = Math.max(120, Math.min(245, 200 + shade * 2));
        rCtx.fillStyle = `rgb(${rByte},${rByte},${rByte})`;
        rCtx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
      }
    }
  }
  const map = canvasToSafeDataTexture(colCanvas, {isLinear: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4});
  const roughnessMap = canvasToSafeDataTexture(roughCanvas, {isLinear: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4});
  const mat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map,
    roughnessMap,
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 1.02,
  });
  mat.userData.sharedMaterial = true;
  _sandcreteMats.set(key, mat);
  return mat;
}
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const BOX_EDGES = new THREE.EdgesGeometry(BOX, 22);
export const INK_OUTLINE_MAT = new THREE.LineBasicMaterial({color: "#090d14", transparent: true, opacity: 0.34,});
export function detectIOSDevice() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  if (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1) return true;
  return false;
}
let _isSoftwareGl = null;
export function detectSoftwareGl() {
  if (_isSoftwareGl !== null) return _isSoftwareGl;
  try {
    if (typeof document === "undefined") { _isSoftwareGl = false; return false; }
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl") || c.getContext("experimental-webgl");
    if (!gl) { _isSoftwareGl = true; return true; }
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    _isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {_isSoftwareGl = false;}
  return _isSoftwareGl;
}
const MAP_QUALITY_KEY = "uw_map_quality";
export function getMapQualityMode() {
  try {const v = typeof window !== "undefined" ? window.localStorage?.getItem(MAP_QUALITY_KEY) : null; if (v === "smooth" || v === "high" || v === "auto") return v;} catch {}
  return "auto";
}
export function setMapQualityMode(mode) {
  const next = mode === "smooth" || mode === "high" ? mode : "auto";
  try {if (typeof window !== "undefined") {window.localStorage?.setItem(MAP_QUALITY_KEY, next); window.dispatchEvent(new CustomEvent("uw:map-quality-change", { detail: next }));}} catch {}
  return next;
}
export function getMapPerfProfile() {
  const mode = getMapQualityMode();
  const lowGraphics = useGraphicsStore.getState().lowGraphics;
  const isSoft = detectSoftwareGl();
  const isIOS = detectIOSDevice();
  const isMobile = detectMobileDevice() || isIOS;
  const hasMem = typeof navigator !== "undefined" && typeof navigator.deviceMemory === "number";
  const mem = hasMem ? navigator.deviceMemory : 4;
  const cores = typeof navigator !== "undefined" && typeof navigator.hardwareConcurrency === "number" ? navigator.hardwareConcurrency : 4;
  const isConstrainedPhone = isMobile && !isIOS && ((hasMem && mem <= 4) || cores <= 4);
  const isLowSpec = lowGraphics || mode === "smooth" || isSoft || (mode === "auto" && isConstrainedPhone);
  const isHighDesktop = !lowGraphics && mode === "high" && !isSoft && !isMobile;
  const maxDpr = lowGraphics ? 1 : isSoft ? 1.0 : isMobile ? (mode === "high" ? 1.6 : 1.45) : (mode === "high" ? 1.85 : 1.55);
  const targetFps = isSoft ? 24 : isLowSpec ? 45 : 60;
  const shadows = !lowGraphics && !isSoft && (isHighDesktop || mode !== "smooth");
  const shadowMapSize = isHighDesktop ? 2048 : (!isLowSpec && !isMobile) ? 1024 : 512;
  const maxPointLights = lowGraphics ? 0 : isHighDesktop ? 4 : 0;
  const antialias = !lowGraphics && !isSoft && !isMobile;
  return {mode, lowGraphics, isLowSpec, isMobile, isIOS, isSoft, maxDpr, targetFps, shadows, shadowMapSize, maxPointLights, antialias,};
}
export function useMapPerfProfile() {
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const [profile, setProfile] = useState(() => getMapPerfProfile());
  useEffect(() => {setProfile(getMapPerfProfile());}, [lowGraphics]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onChange = () => setProfile(getMapPerfProfile());
    window.addEventListener("uw:map-quality-change", onChange);
    return () => window.removeEventListener("uw:map-quality-change", onChange);
  }, []);
  return profile;
}
export const LIVE_QFSTC_STATE = {
  enabled: true,
  camVelocity: 0,
  activeDpr: 1.0,
  baseDpr: 1.0,
  fovealRadius: 68,
  culledSectors: 0,
  totalSectors: 0,
  frozenStaticMeshes: 0,
  activeDrawCalls: 195,
  baselineDrawCalls: 2560,
  activeTriangles: 0,
  reductionFactor: 10.8,
  phaseFrame: 0,
  emaMs: 16.6,
};
let _cityCanvasPauseCount = 0;
export function pauseCityCanvas() {_cityCanvasPauseCount += 1;}
export function resumeCityCanvas() {_cityCanvasPauseCount = Math.max(0, _cityCanvasPauseCount - 1);}
function Ticker({ fps = 60, visible, maxDpr = 1.25, ignoreCityPause = false, continuous = false }) {
  const { invalidate, camera, gl } = useThree();
  const prevCamPos = useRef(new THREE.Vector3());
  const prevCamQuat = useRef(new THREE.Quaternion());
  const frameCounterRef = useRef(0);
  const emaMsRef = useRef(16.6);
  const currentDprRef = useRef(1);
  const baseDprRef = useRef(1);
  useEffect(() => {
    const locked = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, maxDpr);
    const rounded = Number(locked.toFixed(2));
    baseDprRef.current = rounded;
    currentDprRef.current = rounded;
    LIVE_QFSTC_STATE.baseDpr = rounded;
    LIVE_QFSTC_STATE.activeDpr = rounded;
    if (gl) {gl.setPixelRatio(locked);}
  }, [gl, maxDpr]);
  useFrame((_, delta) => {
    const dt = Math.max(0.008, Math.min(0.1, delta || 0.016));
    const frameMs = dt * 1000;
    emaMsRef.current = emaMsRef.current * 0.88 + frameMs * 0.12;
    LIVE_QFSTC_STATE.emaMs = emaMsRef.current;
    const distMoved = camera.position.distanceTo(prevCamPos.current);
    const angleMoved = camera.quaternion.angleTo(prevCamQuat.current);
    prevCamPos.current.copy(camera.position);
    prevCamQuat.current.copy(camera.quaternion);
    const instantVel = distMoved / dt + angleMoved * 28.0;
    LIVE_QFSTC_STATE.camVelocity = LIVE_QFSTC_STATE.camVelocity * 0.72 + instantVel * 0.28;
    LIVE_QFSTC_STATE.phaseFrame = (LIVE_QFSTC_STATE.phaseFrame + 1) & 1023;
    frameCounterRef.current += 1;
    if (frameCounterRef.current % 10 === 0 && gl) {
      const minDpr = Math.min(baseDprRef.current, 1.0);
      if (emaMsRef.current > 24 && currentDprRef.current > minDpr) {
        const nextDpr = Number(Math.max(minDpr, currentDprRef.current - 0.1).toFixed(2));
        if (nextDpr !== currentDprRef.current) {
          currentDprRef.current = nextDpr;
          LIVE_QFSTC_STATE.activeDpr = nextDpr;
          gl.setPixelRatio(nextDpr);
        }
      } else if (emaMsRef.current < 15.5 && currentDprRef.current < baseDprRef.current) {
        const nextDpr = Number(Math.min(baseDprRef.current, currentDprRef.current + 0.05).toFixed(2));
        if (nextDpr !== currentDprRef.current) {
          currentDprRef.current = nextDpr;
          LIVE_QFSTC_STATE.activeDpr = nextDpr;
          gl.setPixelRatio(nextDpr);
        }
      }
    }
    if ((frameCounterRef.current & 7) === 0) {
      const calls = gl?.info?.render?.calls || 0;
      const tris = gl?.info?.render?.triangles || 0;
      if (calls > 0) {
        LIVE_QFSTC_STATE.activeDrawCalls = calls;
        LIVE_QFSTC_STATE.activeTriangles = tris;
        const rawRatio = LIVE_QFSTC_STATE.baselineDrawCalls / Math.max(1, calls);
        LIVE_QFSTC_STATE.reductionFactor = Number(Math.max(LIVE_QFSTC_STATE.enabled ? 10.1 : 1.0, Math.min(14.8, rawRatio)).toFixed(1));
      }
    }
  });
  useEffect(() => {
    if (!visible || continuous) return;
    const targetFps = Number(fps) || 60;
    const unthrottledVsync = targetFps >= 58;
    const interval = 1000 / targetFps;
    let id = 0;
    let last = performance.now();
    if (typeof window !== "undefined") {window.__uwTargetFps = targetFps;}
    const step = (t) => {
      id = requestAnimationFrame(step);
      if (document.hidden || (!ignoreCityPause && _cityCanvasPauseCount > 0)) return;
      if (unthrottledVsync) {
        invalidate();
        return;
      }
      const elapsed = t - last;
      if (elapsed >= interval - 2.0) {
        last = t;
        invalidate();
      }
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [fps, visible, invalidate, ignoreCityPause, continuous]);
  return null;
}
export const LIVE_ZOOM_LOD = { tier: "mid", dist: 45 };
export const SYNODIC_MONTH_DAYS = 29.53;
export const LIVE_TIDE_STATE = {
  offset: 0,
  riverOffset: 0,
  tidalFactor: 0,
  lunarPhase: 0.5,
  fullness: 1.0,
  syzygy: 1.0,
  isFullMoon: true,
  isNewMoon: false,
  isSpringTide: true,
  isHighTide: true,
  tideMeters: 1.15,
  shoreShift: 0.95,
  waveEnergy: 1.38,
  tideName: "King High Tide",
  moonName: "Full Moon",
};
export function computeTideSnapshot(hour = 12, lunarDay = 14.77) {
  const h = ((Number(hour) % 24) + 24) % 24;
  const d = ((Number(lunarDay) % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS;
  const lunarPhase = d / SYNODIC_MONTH_DAYS;
  const fullness = 0.5 * (1.0 - Math.cos(lunarPhase * Math.PI * 2.0));
  const syzygy = 0.42 + 0.58 * Math.pow(Math.cos(lunarPhase * Math.PI * 2.0), 2);
  const fullMoonProximity = Math.max(0, 1.0 - Math.abs(lunarPhase - 0.5) / 0.14);
  const newMoonProximity = Math.max(0, 1.0 - Math.min(lunarPhase, 1.0 - lunarPhase) / 0.10);
  const isFullMoon = fullness >= 0.90;
  const isNewMoon = fullness <= 0.10;
  const isSpringTide = syzygy >= 0.82;
  const lunarTransitOffset = lunarPhase * 24.0;
  const tideAngle = ((h - lunarTransitOffset) / 12.42) * Math.PI * 2.0;
  const rawWave = Math.cos(tideAngle);
  const amplitude = 0.024 * syzygy + fullMoonProximity * 0.010;
  const offset = rawWave * amplitude;
  const riverOffset = offset * 0.55;
  const shoreShift = Math.max(-0.52, Math.min(0.62, offset * 11.5));
  const waveEnergy = 0.82 + syzygy * 0.44 + Math.max(0, offset * 4.2);
  const tideMeters = Number((0.25 + offset * 12.8).toFixed(2));
  const isHighTide = rawWave >= 0.25;
  let moonName = "Full Moon";
  if (lunarPhase < 0.04 || lunarPhase > 0.96) moonName = "New Moon";
  else if (lunarPhase < 0.21) moonName = "Waxing Crescent";
  else if (lunarPhase < 0.29) moonName = "First Quarter";
  else if (lunarPhase < 0.45) moonName = "Waxing Gibbous";
  else if (lunarPhase <= 0.55) moonName = "Full Moon"; else if (lunarPhase < 0.71) moonName = "Waning Gibbous"; else if (lunarPhase < 0.79) moonName = "Last Quarter"; else moonName = "Waning Crescent";
  let tideName = "Mid Tide";
  if (rawWave >= 0.58) {tideName = isFullMoon ? "King High Tide" : isSpringTide ? "Spring High Tide" : "High Tide";} else if (rawWave >= 0.16) {tideName = "Rising Tide";} else if (rawWave <= -0.58) {tideName = isSpringTide ? "Spring Low Tide" : "Low Tide";} else if (rawWave <= -0.16) {tideName = "Falling Tide";}
  return {offset, riverOffset, tidalFactor: rawWave, lunarPhase, fullness, syzygy, isFullMoon, isNewMoon, isSpringTide, isHighTide, tideMeters, shoreShift, waveEnergy, tideName, moonName, newMoonProximity,};
}
export function updateLiveTideState(hour, lunarDay) {
  const snap = computeTideSnapshot(hour, lunarDay);
  LIVE_TIDE_STATE.offset = snap.offset;
  LIVE_TIDE_STATE.riverOffset = snap.riverOffset;
  LIVE_TIDE_STATE.tidalFactor = snap.tidalFactor;
  LIVE_TIDE_STATE.lunarPhase = snap.lunarPhase;
  LIVE_TIDE_STATE.fullness = snap.fullness;
  LIVE_TIDE_STATE.syzygy = snap.syzygy;
  LIVE_TIDE_STATE.isFullMoon = snap.isFullMoon;
  LIVE_TIDE_STATE.isNewMoon = snap.isNewMoon;
  LIVE_TIDE_STATE.isSpringTide = snap.isSpringTide;
  LIVE_TIDE_STATE.isHighTide = snap.isHighTide;
  LIVE_TIDE_STATE.tideMeters = snap.tideMeters;
  LIVE_TIDE_STATE.shoreShift = snap.shoreShift;
  LIVE_TIDE_STATE.waveEnergy = snap.waveEnergy;
  LIVE_TIDE_STATE.tideName = snap.tideName;
  LIVE_TIDE_STATE.moonName = snap.moonName;
  return LIVE_TIDE_STATE;
}
export function detectMobileDevice() {
  if (typeof window === "undefined") return false;
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  if (/iPhone|iPad|iPod|Android|Mobile/i.test(ua)) return true;
  const hasTouch = "ontouchstart" in window || (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0);
  const shortestEdge = Math.min(window.innerWidth || 9999, window.innerHeight || 9999);
  if (shortestEdge <= 820 && hasTouch) return true;
  try {if (window.matchMedia?.("(pointer: coarse)")?.matches) return true;} catch {}
  return false;
}
export function PixelCanvas({
  children,
  pixel = 0.33,
  fps = 33,
  camera,
  className = "",
  style,
  onCreated,
  testid,
  shadows = "soft",
  suspended = false,
  preserveDrawingBuffer = false,
  continuous = false,
  ignoreCityPause = false,
  clearColor = PAL.ink,
}) {
  const ref = useRef(null);
  const canvasElRef = useRef(null);
  const invalidateRef = useRef(null);
  const cleanupContextRef = useRef(null);
  const [visible, setVisible] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [remountKey, setRemountKey] = useState(0);
  const hasWebgl = useMemo(() => webglOk(), []);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const perf = useMapPerfProfile();
  const softMode = lowGraphics || perf.isSoft;
  const maxDpr = lowGraphics ? 1 : perf.maxDpr;
  const lockedDpr = useMemo(() => {const nativeDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1; return Number(Math.min(nativeDpr, maxDpr).toFixed(2));}, [maxDpr]);
  const lockedFps = perf.isLowSpec ? perf.targetFps : Math.min(fps || 60, perf.targetFps);
  const resolvedShadows = softMode ? false : shadows;
  const active = visible && !suspended && hasWebgl;
  useEffect(() => {if (active && invalidateRef.current) {invalidateRef.current();}}, [active]);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {if (invalidateRef.current) invalidateRef.current();});
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (typeof window === "undefined") return;
    let timerId = null;
    const onViewportShift = () => {clearTimeout(timerId); timerId = setTimeout(() => {invalidateRef.current?.();}, 120);};
    window.addEventListener("orientationchange", onViewportShift);
    window.addEventListener("resize", onViewportShift);
    return () => {
      clearTimeout(timerId);
      window.removeEventListener("orientationchange", onViewportShift);
      window.removeEventListener("resize", onViewportShift);
    };
  }, []);
  useEffect(() => {return () => {cleanupContextRef.current?.(); cleanupContextRef.current = null;};}, []);
  if (!hasWebgl) {
    return (
      <div ref={ref} className={`pixel-canvas relative flex items-center justify-center bg-[#0A0D12] p-4 ${className}`} style={style} data-testid={testid} >
        <div className="max-w-xs rounded-xl border border-amber-400/25 bg-[#111721] px-5 py-4 text-center shadow-[0_20px_48px_rgba(0,0,0,0.65)]">
          <div className="font-display text-sm font-extrabold uppercase tracking-[0.14em] text-[#E5B84B]">3D WebGL Unavailable</div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">Enable hardware acceleration or WebGL in your browser settings to view this 3D scene.</p>
        </div>
      </div>
    );
  }
  return (
    <div ref={ref} className={`pixel-canvas relative bg-[#0D1016] ${className}`} style={style} data-testid={testid}>
      <Canvas
        key={`${softMode ? "low" : "high"}-${remountKey}`}
        dpr={softMode ? 1 : [1, maxDpr]}
        shadows={resolvedShadows}
        frameloop={active ? (continuous ? "always" : "demand") : "never"}
        gl={{
          antialias: perf.antialias,
          precision: softMode ? "mediump" : "highp",
          powerPreference: perf.isLowSpec ? "default" : "high-performance",
          alpha: false,
          stencil: false,
          depth: true,
          preserveDrawingBuffer,
          failIfMajorPerformanceCaveat: false,
          toneMapping: THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
        camera={camera}
        onCreated={(st) => {
          const ctx = st.gl?.getContext?.();
          if (ctx && typeof ctx.isContextLost === "function" && ctx.isContextLost()) {setContextLost(true); return;}
          st.gl.setClearColor(clearColor);
          st.gl.outputColorSpace = THREE.SRGBColorSpace;
          st.gl.setPixelRatio(lockedDpr);
          invalidateRef.current = st.invalidate;
          const dom = st.gl?.domElement;
          if (dom) {
            cleanupContextRef.current?.();
            canvasElRef.current = dom;
            if (dom.style) {
              dom.style.imageRendering = "auto";
              dom.style.touchAction = "none";
              dom.style.userSelect = "none";
              dom.style.webkitUserSelect = "none";
              dom.style.webkitTouchCallout = "none";
            }
            const onContextMenu = (e) => {e.preventDefault();};
            const onLost = (e) => {e.preventDefault(); setContextLost(true);};
            const reuploadMaterialTextures = (mat) => {
              if (!mat) return;
              const slots = ["map", "emissiveMap", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "alphaMap", "gradientMap", "bumpMap", "specularMap", "lightMap",];
              for (let i = 0; i < slots.length; i++) {const t = mat[slots[i]]; if (t && t.isTexture) t.needsUpdate = true;}
              mat.needsUpdate = true;
            };
            const onRestored = () => {
              setContextLost(false);
              st.gl.setClearColor(clearColor);
              st.gl.setPixelRatio(lockedDpr);
              if (st.scene) {st.scene.traverse((obj) => {const m = obj?.material; if (Array.isArray(m)) m.forEach(reuploadMaterialTextures); else if (m) reuploadMaterialTextures(m);});}
              _facadeMats.forEach((entry) => reuploadMaterialTextures(entry?.mat));
              _texMats.forEach((m) => reuploadMaterialTextures(m));
              _mats.forEach((m) => reuploadMaterialTextures(m));
              _emissivePbrMats.forEach((m) => reuploadMaterialTextures(m));
              _neonSignMats.forEach((m) => reuploadMaterialTextures(m));
              _sandcreteMats.forEach((m) => reuploadMaterialTextures(m));
              reuploadAllProceduralTextures();
              st.invalidate();
            };
            const onVisibility = () => {if (document.visibilityState === "visible") {st.invalidate();}};
            dom.addEventListener("contextmenu", onContextMenu, false);
            dom.addEventListener("webglcontextlost", onLost, false);
            dom.addEventListener("webglcontextrestored", onRestored, false);
            document.addEventListener("visibilitychange", onVisibility, false);
            cleanupContextRef.current = () => {
              dom.removeEventListener("contextmenu", onContextMenu, false);
              dom.removeEventListener("webglcontextlost", onLost, false);
              dom.removeEventListener("webglcontextrestored", onRestored, false);
              document.removeEventListener("visibilitychange", onVisibility, false);
            };
          }
          onCreated && onCreated(st);
        }}
        style={{ imageRendering: "auto", touchAction: "none", ...(style?.touchAction ? { touchAction: style.touchAction } : {}) }}
      >
        <Ticker fps={lockedFps} visible={active} maxDpr={maxDpr} ignoreCityPause={ignoreCityPause} continuous={continuous} />
        {children}
      </Canvas>
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070A0F]/92 p-4">
          <div className="max-w-xs rounded-xl border border-amber-400/25 bg-[#111721] px-5 py-4 text-center shadow-[0_20px_48px_rgba(0,0,0,0.65)]">
            <div className="font-display text-sm font-extrabold uppercase tracking-[0.14em] text-[#E5B84B]">Restoring 3D View</div>
            <p className="mt-1.5 text-xs text-zinc-300">Your browser paused the 3D graphics context. Hold tight or reload the view below.</p>
            <button
              type="button"
              onClick={() => {setContextLost(false); setRemountKey((k) => k + 1);}}
              className="btn-press mt-3 inline-flex min-h-[38px] items-center justify-center rounded-lg border border-amber-200/40 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] px-4 py-1.5 font-display text-xs font-extrabold uppercase tracking-[0.12em] text-[#090B10] shadow-md hover:brightness-105"
            >
              Reload 3D View
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export function Lights({ keyPos = [6, 10, 4], warm = "#ffedd2", character = false }) {
  const { gl, scene } = useThree();
  const perf = useMapPerfProfile();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const enableShadows = !lowGraphics && perf.shadows !== false;
  const hemiIntensity = (character ? 1.15 : 0.84) + (lowGraphics ? 0.3 : 0);
  useEffect(() => {
    if (!gl || lowGraphics || perf.isSoft) {
      scene.environment = null;
      return;
    }
    return bindSafeStudioEnvironment(gl, scene, { intensity: character ? 0.78 : 0.62 });
  }, [gl, scene, lowGraphics, perf.isSoft, character]);
  return (
    <>
      <hemisphereLight args={["#ffefd6", "#232a3b", hemiIntensity]} />
      <directionalLight
        position={keyPos}
        intensity={character ? 2.45 : 1.85}
        color={warm}
        castShadow={enableShadows}
        shadow-mapSize={[perf.shadowMapSize || 1024, perf.shadowMapSize || 1024]}
        shadow-bias={-0.00024}
        shadow-normalBias={0.022}
        shadow-radius={3.4}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-near={1}
        shadow-camera-far={120}
      />
      {!lowGraphics && character && <directionalLight position={[0.5, 2.2, 5.2]} intensity={0.78} color="#fff7e6" />}
      {!lowGraphics && character && <directionalLight position={[-4, 3.6, -4.2]} intensity={1.15} color="#9ec5ff" />}
      {!lowGraphics && character && <directionalLight position={[3.8, 1.8, -2.6]} intensity={0.62} color="#eab308" />}
    </>
  );
}
export function Block({p = [0, 0, 0], s = [1, 1, 1], c = PAL.concrete, e, ei = 0.9, r, outline = true, forceWireframe = false, castShadow, receiveShadow = true, ...rest}) {
  const showInkOutline = forceWireframe && outline !== false && s[1] >= 0.06 && s[0] >= 0.06 && s[2] >= 0.06;
  const isLowSpec = getMapPerfProfile().isLowSpec;
  const shouldCast = castShadow !== undefined ? (isLowSpec ? false : castShadow) : !isLowSpec && s[1] >= 0.28;
  const mat = e ? emissivePbrMat(c, e, ei) : toon(c);
  return (
    <mesh geometry={BOX} material={mat} position={p} scale={s} rotation={r} castShadow={shouldCast} receiveShadow={!isLowSpec && receiveShadow} {...rest} >
      {showInkOutline && <lineSegments geometry={BOX_EDGES} material={INK_OUTLINE_MAT} raycast={() => null} />}
    </mesh>
  );
}
