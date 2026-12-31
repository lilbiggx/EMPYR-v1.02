import React, { memo, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Part, RoundedPart, stdMat, type SimsWallMode } from "./EmpireBuilding3DKit";
import { SMOOTH_CANOPY_GEO } from "./CurvedGeometryKit";
import { useMapPerfProfile } from "../three/pixel";
import {
  FLAT_FACILITY_BAYS,
  FLAT_ROOMS,
  FLAT_ROOM_BY_ID,
  FLAT_STATION_ANCHORS,
  FLAT_WALLS,
  WALL_H,
  WALL_T,
  type DoorStyle,
  type FlatDoorDef,
  type FlatFacilityBayRect,
  type FlatFloorKind,
  type FlatRoomRect,
  type FlatWallDef,
} from "./flatHQNav";
export {FLAT_FACILITY_BAYS, FLAT_ROOMS, FLAT_ROOM_BY_ID, FLAT_STATION_ANCHORS, FLAT_WALLS, WALL_H, WALL_T,};
export type { FlatFacilityBayRect, FlatFloorKind, FlatRoomRect, FlatWallDef };
const SHARED_DRUM_GEO = new THREE.CylinderGeometry(0.31, 0.31, 0.96, 10);
const SHARED_DRUM_RIM_GEO = new THREE.CylinderGeometry(0.325, 0.325, 0.04, 10);
const SHARED_DRUM_COAL_GEO = new THREE.CylinderGeometry(0.26, 0.24, 0.08, 8);
const SHARED_FLAME_GEO = new THREE.ConeGeometry(0.2, 0.44, 6);
const SHARED_PUFF_GEO = new THREE.DodecahedronGeometry(0.16, 0);
const SHARED_TRASH_A_GEO = new THREE.DodecahedronGeometry(0.26, 0);
const SHARED_TRASH_B_GEO = new THREE.DodecahedronGeometry(0.2, 0);
const SHARED_TRASH_C_GEO = new THREE.DodecahedronGeometry(0.18, 0);
const SHARED_TIRE_GEO = new THREE.TorusGeometry(0.28, 0.11, 6, 12);
const SHARED_GRIME_BIG_GEO = new THREE.CircleGeometry(0.72, 10);
const SHARED_GRIME_SM_GEO = new THREE.CircleGeometry(0.38, 8);
const SHARED_BULB_GEO = new THREE.SphereGeometry(0.11, 8, 8);
const SHARED_STRING_BULB_GEO = new THREE.SphereGeometry(0.075, 6, 6);
const SHARED_UNIT_PLANE_GEO = new THREE.PlaneGeometry(1, 1);
function makeCanvasFloorTex(kind: FlatFloorKind): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  if (kind === "concrete_raw") {
    ctx.fillStyle = "#48453e";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3400; i++) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      ctx.fillStyle = i % 5 === 0 ? "rgba(185,170,145,0.07)" : i % 3 === 0 ? "rgba(12,11,9,0.28)" : "rgba(42,30,18,0.22)";
      ctx.fillRect(x, y, 2 + (i % 4), 2 + (i % 2));
    }
    ctx.strokeStyle = "rgba(14,12,10,0.55)";
    ctx.lineWidth = 2.2;
    for (let g = 0; g < size; g += 64) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(size, g);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(10,9,8,0.68)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(22, 14);
    ctx.lineTo(54, 48);
    ctx.lineTo(46, 94);
    ctx.lineTo(82, 134);
    ctx.moveTo(164, 128);
    ctx.lineTo(198, 168);
    ctx.lineTo(240, 198);
    ctx.moveTo(118, 22);
    ctx.lineTo(142, 62);
    ctx.stroke();
    ctx.fillStyle = "rgba(18,15,12,0.34)";
    ctx.beginPath();
    ctx.ellipse(92, 168, 42, 28, 0.35, 0, Math.PI * 2);
    ctx.ellipse(196, 62, 34, 24, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(86,44,18,0.22)";
    ctx.beginPath();
    ctx.arc(46, 212, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "concrete_stained") {
    ctx.fillStyle = "#3a3934";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3600; i++) {ctx.fillStyle = i % 4 === 0 ? "rgba(165,158,142,0.06)" : i % 2 === 0 ? "rgba(8,8,7,0.28)" : "rgba(56,34,18,0.18)"; ctx.fillRect((i * 61) % size, (i * 109) % size, 3, 2);}
    ctx.fillStyle = "rgba(10,10,9,0.48)";
    ctx.beginPath();
    ctx.ellipse(78, 96, 46, 30, 0.4, 0, Math.PI * 2);
    ctx.ellipse(186, 176, 52, 34, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(92,42,16,0.26)";
    ctx.beginPath();
    ctx.ellipse(184, 58, 26, 18, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(12,11,10,0.6)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(size, 128);
    ctx.moveTo(128, 0);
    ctx.lineTo(128, size);
    ctx.moveTo(30, 180);
    ctx.lineTo(78, 216);
    ctx.lineTo(118, 232);
    ctx.stroke();
  } else if (kind === "linoleum_worn") {
    const step = 32;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const idx = (x / step + y / step) & 1;
        const wear = ((x * 3 + y * 7) % 15) - 7;
        ctx.fillStyle = idx === 0 ? `rgb(${112 + wear}, ${82 + wear}, ${56 + wear})` : `rgb(${80 + wear}, ${60 + wear}, ${44 + wear})`;
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = "rgba(16,11,8,0.65)";
        ctx.strokeRect(x + 0.5, y + 0.5, step - 1, step - 1);
      }
    }
    ctx.fillStyle = "rgba(32,27,22,0.75)";
    ctx.fillRect(34, 98, 26, 24);
    ctx.fillRect(162, 194, 24, 26);
    for (let i = 0; i < 2400; i++) {ctx.fillStyle = i % 3 === 0 ? "rgba(14,10,6,0.28)" : "rgba(210,175,130,0.07)"; ctx.fillRect((i * 83) % size, (i * 127) % size, 3, 2);}
    ctx.fillStyle = "rgba(16,11,8,0.38)";
    ctx.beginPath();
    ctx.ellipse(140, 118, 40, 28, 0.3, 0, Math.PI * 2);
    ctx.ellipse(54, 48, 28, 20, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "wood_planks") {
    ctx.fillStyle = "#3f2614";
    ctx.fillRect(0, 0, size, size);
    const plankH = 24;
    for (let row = 0; row < size / plankH; row++) {
      const y = row * plankH;
      const offset = (row % 2) * 58;
      for (let col = -1; col < 3; col++) {
        const x = col * 128 + offset;
        const shade = ((row * 9 + col * 15) & 7) * 5 - 18;
        ctx.fillStyle = `rgb(${92 + shade}, ${58 + Math.round(shade * 0.7)}, ${32 + Math.round(shade * 0.45)})`;
        ctx.fillRect(x, y, 126, plankH - 1.5);
      }
      ctx.fillStyle = "rgba(10,6,3,0.76)";
      ctx.fillRect(0, y, size, 2.4);
    }
    for (let i = 0; i < 2200; i++) {ctx.fillStyle = i % 4 === 0 ? "rgba(195,135,75,0.07)" : "rgba(14,8,4,0.26)"; ctx.fillRect((i * 97) % size, (i * 53) % size, 9, 1.5);}
    ctx.fillStyle = "rgba(14,9,5,0.34)";
    ctx.beginPath();
    ctx.ellipse(112, 148, 44, 30, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "tile_grimy") {
    const step = 24;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const even = ((x / step + y / step) & 1) === 0;
        const grime = ((x * 5 + y * 11) % 13) - 6;
        ctx.fillStyle = even ? `rgb(${72 + grime}, ${94 + grime}, ${92 + grime})` : `rgb(${56 + grime}, ${76 + grime}, ${74 + grime})`;
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = "rgba(12,20,18,0.74)";
        ctx.strokeRect(x + 0.5, y + 0.5, step - 1, step - 1);
      }
    }
    ctx.fillStyle = "rgba(16,28,24,0.44)";
    ctx.beginPath();
    ctx.arc(64, 68, 36, 0, Math.PI * 2);
    ctx.arc(196, 184, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(96,46,18,0.26)";
    ctx.beginPath();
    ctx.arc(154, 88, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "marble_cream") {
    ctx.fillStyle = "#ece6da";
    ctx.fillRect(0, 0, size, size);
    const step = 64;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const tint = ((x * 3 + y * 7) % 11) - 5;
        ctx.fillStyle = `rgb(${238 + tint}, ${231 + tint}, ${217 + tint})`;
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = "rgba(180,145,76,0.55)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
      }
    }
    ctx.strokeStyle = "rgba(168,142,104,0.34)";
    ctx.lineWidth = 2.2;
    for (let v = 0; v < 8; v++) {
      ctx.beginPath();
      const sx = (v * 41) % size;
      ctx.moveTo(sx, 0);
      ctx.bezierCurveTo(sx + 28, 86, sx - 24, 168, (sx + 48) % size, size);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(218,176,72,0.28)";
    ctx.lineWidth = 1.2;
    for (let v = 0; v < 5; v++) {
      ctx.beginPath();
      const sy = (v * 57) % size;
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(96, sy + 24, 168, sy - 18, size, (sy + 32) % size);
      ctx.stroke();
    }
  } else if (kind === "marble_obsidian") {
    ctx.fillStyle = "#11161d";
    ctx.fillRect(0, 0, size, size);
    const step = 64;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const even = ((x / step + y / step) & 1) === 0;
        ctx.fillStyle = even ? "#131922" : "#18202b";
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = "rgba(234,179,8,0.42)";
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
      }
    }
    ctx.strokeStyle = "rgba(250,204,21,0.48)";
    ctx.lineWidth = 1.8;
    for (let v = 0; v < 6; v++) {
      ctx.beginPath();
      const sx = (v * 53) % size;
      ctx.moveTo(sx, 0);
      ctx.bezierCurveTo(sx + 38, 72, sx - 28, 178, sx + 54, size);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(45,212,191,0.26)";
    ctx.lineWidth = 1.2;
    for (let v = 0; v < 4; v++) {
      ctx.beginPath();
      const sy = (v * 68) % size;
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(84, sy - 20, 172, sy + 26, size, sy - 8);
      ctx.stroke();
    }
  } else if (kind === "terrazzo_gold") {
    ctx.fillStyle = "#e6dcc8";
    ctx.fillRect(0, 0, size, size);
    const step = 64;
    ctx.strokeStyle = "rgba(202,158,64,0.62)";
    ctx.lineWidth = 2;
    for (let g = 0; g <= size; g += step) {
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(size, g); ctx.stroke();
    }
    const flecks = ["#0f766e", "#d97706", "#be123c", "#1e293b", "#eab308", "#94a3b8"];
    for (let i = 0; i < 420; i++) {
      const fx = (i * 79 + (i % 7) * 13) % size;
      const fy = (i * 113 + (i % 5) * 19) % size;
      ctx.fillStyle = flecks[i % flecks.length];
      ctx.beginPath();
      ctx.ellipse(fx, fy, 2 + (i % 4), 1.5 + (i % 3), (i % 6) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "jade_mosaic") {
    ctx.fillStyle = "#064e3b";
    ctx.fillRect(0, 0, size, size);
    const step = 32;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const checker = ((x / step + y / step) & 1) === 0;
        ctx.fillStyle = checker ? "#065f46" : "#047857";
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = "rgba(250,204,21,0.52)";
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
        ctx.fillStyle = checker ? "rgba(250,204,21,0.38)" : "rgba(45,212,191,0.28)";
        ctx.beginPath();
        ctx.moveTo(x + step * 0.5, y + 6);
        ctx.lineTo(x + step - 6, y + step * 0.5);
        ctx.lineTo(x + step * 0.5, y + step - 6);
        ctx.lineTo(x + 6, y + step * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = "#292d31";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2600; i++) {ctx.fillStyle = i % 3 === 0 ? "rgba(180,175,165,0.05)" : "rgba(4,6,8,0.32)"; ctx.fillRect((i * 89) % size, (i * 151) % size, 3, 3);}
    ctx.fillStyle = "rgba(4,6,8,0.68)";
    ctx.beginPath();
    ctx.ellipse(128, 128, 64, 40, 0.25, 0, Math.PI * 2);
    ctx.ellipse(48, 206, 38, 24, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(98,42,16,0.24)";
    ctx.beginPath();
    ctx.arc(204, 52, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(8,10,12,0.64)";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, size);
    ctx.moveTo(0, 128);
    ctx.lineTo(size, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
const _floorTexCache = new Map<FlatFloorKind, THREE.CanvasTexture>();
function getFloorTex(kind: FlatFloorKind): THREE.CanvasTexture {
  let t = _floorTexCache.get(kind);
  if (!t) {t = makeCanvasFloorTex(kind); _floorTexCache.set(kind, t);}
  return t;
}
let _ghettoWallTex: THREE.CanvasTexture | null = null;
function getGhettoWallTex(): THREE.CanvasTexture {
  if (_ghettoWallTex) return _ghettoWallTex;
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#b8afa0";
  ctx.fillRect(0, 0, size, size);
  const dampGrad = ctx.createLinearGradient(0, size * 0.42, 0, size);
  dampGrad.addColorStop(0, "rgba(38,30,22,0)");
  dampGrad.addColorStop(0.55, "rgba(34,26,18,0.34)");
  dampGrad.addColorStop(1, "rgba(16,13,10,0.74)");
  ctx.fillStyle = dampGrad;
  ctx.fillRect(0, size * 0.42, size, size * 0.58);
  const topGrad = ctx.createLinearGradient(0, 0, 0, size * 0.24);
  topGrad.addColorStop(0, "rgba(22,18,14,0.48)");
  topGrad.addColorStop(1, "rgba(22,18,14,0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, size, size * 0.24);
  ctx.strokeStyle = "rgba(34,30,25,0.34)";
  ctx.lineWidth = 2;
  for (let row = 0; row < 10; row++) {
    const y = row * 26;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    const off = (row % 2) * 32;
    for (let x = off; x < size; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 26);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 2800; i++) {ctx.fillStyle = i % 3 === 0 ? "rgba(20,16,12,0.22)" : i % 5 === 0 ? "rgba(102,52,24,0.16)" : "rgba(225,215,196,0.06)"; ctx.fillRect((i * 53) % size, (i * 97) % size, 3, 2);}
  ctx.fillStyle = "rgba(96,52,28,0.38)";
  ctx.fillRect(24, 118, 44, 34);
  ctx.fillRect(164, 158, 52, 38);
  ctx.fillStyle = "rgba(32,36,28,0.32)";
  ctx.beginPath();
  ctx.ellipse(122, 206, 36, 22, 0.1, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, len, col] of [[36, 130, "rgba(28,22,16,0.38)"], [94, 110, "rgba(96,44,18,0.32)"], [146, 145, "rgba(24,20,16,0.36)"], [208, 125, "rgba(88,38,16,0.34)"],] as [number, number, string][]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dx, 0);
    ctx.lineTo(dx + 4, len);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(14,12,10,0.45)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(72, 42);
  ctx.lineTo(86, 88);
  ctx.lineTo(78, 132);
  ctx.moveTo(188, 72);
  ctx.lineTo(204, 114);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _ghettoWallTex = tex;
  return tex;
}
const _ghettoWallMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getGhettoWallMat(color: string): THREE.MeshStandardMaterial {
  let m = _ghettoWallMatCache.get(color);
  if (!m) {m = new THREE.MeshStandardMaterial({color, map: getGhettoWallTex(), roughness: 0.9, metalness: 0.03,}); _ghettoWallMatCache.set(color, m);}
  return m;
}
const _floorMatCache = new Map<string, THREE.MeshStandardMaterial>();
export function useFlatFloorMaterial(kind: FlatFloorKind, w: number, d: number) {
  const rx = Math.max(1, Math.round((w / 3.0) * 2) / 2);
  const rz = Math.max(1, Math.round((d / 3.0) * 2) / 2);
  return useMemo(() => {
    const key = `${kind}|${rx}|${rz}`;
    const cached = _floorMatCache.get(key);
    if (cached) return cached;
    const base = getFloorTex(kind);
    const tex = base.clone();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, rz);
    tex.needsUpdate = true;
    const rough =
      kind === "marble_obsidian" ? 0.14 :
      kind === "marble_cream" ? 0.18 :
      kind === "jade_mosaic" ? 0.22 :
      kind === "terrazzo_gold" ? 0.26 :
      kind === "tile_grimy" ? 0.56 :
      kind === "wood_planks" ? 0.72 :
      kind === "linoleum_worn" ? 0.68 : 0.88;
    const metal =
      kind === "marble_obsidian" ? 0.2 :
      kind === "jade_mosaic" ? 0.16 :
      kind === "terrazzo_gold" ? 0.14 :
      kind === "marble_cream" ? 0.1 :
      kind === "garage" ? 0.08 : 0.02;
    const mat = new THREE.MeshStandardMaterial({map: tex, roughness: rough, metalness: metal,});
    _floorMatCache.set(key, mat);
    return mat;
  }, [kind, rx, rz]);
}
let _kenteRugTex: THREE.CanvasTexture | null = null;
function getKenteRugTex(): THREE.CanvasTexture {
  if (_kenteRugTex) return _kenteRugTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#6c1d13";
  ctx.fillRect(0, 0, 256, 192);
  const palette = ["#d97706", "#14532d", "#18181b", "#b91c1c", "#eab308", "#111827"];
  for (let y = 0; y < 192; y += 24) {
    ctx.fillStyle = palette[(y / 24) % palette.length];
    ctx.fillRect(0, y, 256, 14);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = ((x / 32 + y / 24) & 1) === 0 ? "#facc15" : "#0f172a";
      ctx.fillRect(x + 6, y + 3, 18, 8);
      ctx.fillStyle = "#991b1b";
      ctx.fillRect(x + 11, y + 5, 8, 4);
    }
  }
  ctx.strokeStyle = "#1c130d";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 182);
  ctx.fillStyle = "rgba(18,12,8,0.28)";
  ctx.fillRect(0, 0, 256, 192);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  _kenteRugTex = tex;
  return tex;
}
let _softGlowPoolTex: THREE.CanvasTexture | null = null;
function getSoftGlowPoolTex(): THREE.CanvasTexture {
  if (_softGlowPoolTex) return _softGlowPoolTex;
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,0.92)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.34)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _softGlowPoolTex = tex;
  return tex;
}
let _roomAoFrameTex: THREE.CanvasTexture | null = null;
function getRoomAoFrameTex(): THREE.CanvasTexture {
  if (_roomAoFrameTex) return _roomAoFrameTex;
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  const edge = 20;
  const topG = ctx.createLinearGradient(0, 0, 0, edge);
  topG.addColorStop(0, "rgba(6,5,4,0.68)");
  topG.addColorStop(1, "rgba(6,5,4,0)");
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, size, edge);
  const botG = ctx.createLinearGradient(0, size, 0, size - edge);
  botG.addColorStop(0, "rgba(6,5,4,0.68)");
  botG.addColorStop(1, "rgba(6,5,4,0)");
  ctx.fillStyle = botG;
  ctx.fillRect(0, size - edge, size, edge);
  const leftG = ctx.createLinearGradient(0, 0, edge, 0);
  leftG.addColorStop(0, "rgba(6,5,4,0.68)");
  leftG.addColorStop(1, "rgba(6,5,4,0)");
  ctx.fillStyle = leftG;
  ctx.fillRect(0, 0, edge, size);
  const rightG = ctx.createLinearGradient(size, 0, size - edge, 0);
  rightG.addColorStop(0, "rgba(6,5,4,0.68)");
  rightG.addColorStop(1, "rgba(6,5,4,0)");
  ctx.fillStyle = rightG;
  ctx.fillRect(size - edge, 0, edge, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _roomAoFrameTex = tex;
  return tex;
}
let _corrugatedZincTex: THREE.CanvasTexture | null = null;
function getCorrugatedZincTex(): THREE.CanvasTexture {
  if (_corrugatedZincTex) return _corrugatedZincTex;
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#5c554c";
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 8) {
    ctx.fillStyle = "rgba(220,210,195,0.16)";
    ctx.fillRect(x, 0, 3, size);
    ctx.fillStyle = "rgba(18,14,10,0.42)";
    ctx.fillRect(x + 4, 0, 3, size);
  }
  ctx.fillStyle = "rgba(124,52,20,0.44)";
  ctx.fillRect(14, 18, 42, 34);
  ctx.fillRect(72, 64, 46, 42);
  ctx.fillStyle = "rgba(96,38,14,0.34)";
  ctx.fillRect(34, 88, 36, 26);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  _corrugatedZincTex = tex;
  return tex;
}
const RoomLightPool3D = memo(function RoomLightPool3D({p, radius = 3.2, color = "#f59e0b", opacity = 0.22,}: {p: [number, number, number]; radius?: number; color?: string; opacity?: number;}) {
  const tex = useMemo(() => getSoftGlowPoolTex(), []);
  return (
    <mesh position={[p[0], 0.022, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[radius * 2, radius * 2, 1]} geometry={SHARED_UNIT_PLANE_GEO} renderOrder={2}>
      <meshBasicMaterial map={tex} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  );
});
const RoomReadyBeacon3D = memo(function RoomReadyBeacon3D({position, accent = "emerald",}: {position: [number, number, number]; accent?: "emerald" | "amber" | "red" | "cyan";}) {
  const crystalRef = useRef<THREE.Mesh | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const accumRef = useRef(0);
  const col = accent === "red" ? "#ef4444" : accent === "cyan" ? "#22d3ee" : accent === "amber" ? "#f59e0b" : "#22c55e";
  useFrame(({ clock }, delta) => {
    accumRef.current += delta;
    if (accumRef.current < 0.032) return;
    accumRef.current = 0;
    const t = clock.getElapsedTime();
    if (crystalRef.current) {crystalRef.current.position.y = Math.sin(t * 3.1) * 0.16; crystalRef.current.rotation.y = t * 1.4;}
    if (ringRef.current) {const s = 0.88 + Math.sin(t * 3.1) * 0.14; ringRef.current.scale.set(s, s, 1);}
  });
  return (
    <group position={position}>
      <mesh ref={crystalRef} renderOrder={9}><octahedronGeometry args={[0.28, 0]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.6} roughness={0.2} metalness={0.5} /></mesh>
      <mesh ref={ringRef} position={[0, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={8}>
        <ringGeometry args={[0.26, 0.4, 16]} />
        <meshBasicMaterial color={col} transparent opacity={0.72} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
});
const _graffitiTexCache = new Map<string, THREE.CanvasTexture>();
function makeGraffitiTex(tag: string, accent: string): THREE.CanvasTexture {
  const key = `${tag}|${accent}`;
  const cached = _graffitiTexCache.get(key);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 96);
  ctx.save();
  ctx.translate(128, 52);
  ctx.rotate(-0.07);
  ctx.font = "900 40px Impact, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 7;
  ctx.strokeStyle = "rgba(15,14,12,0.85)";
  ctx.strokeText(tag, 0, 0);
  ctx.fillStyle = accent;
  ctx.fillText(tag, 0, 0);
  ctx.fillStyle = accent;
  for (let i = -75; i <= 75; i += 38) {ctx.fillRect(i, 16, 3, 12 + (Math.abs(i) % 14));}
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _graffitiTexCache.set(key, tex);
  return tex;
}
const GraffitiTag3D = memo(function GraffitiTag3D({p, rotY = 0, tag, accent,}: {p: [number, number, number]; rotY?: number; tag: string; accent: string;}) {
  const tex = useMemo(() => makeGraffitiTex(tag, accent), [tag, accent]);
  return (<mesh position={p} rotation={[0, rotY, 0]} scale={[1.95, 0.72, 1]} geometry={SHARED_UNIT_PLANE_GEO}> <meshBasicMaterial map={tex} transparent opacity={0.86} depthWrite={false} /> </mesh>);
});
const HingedDoorLeaf3D = memo(function HingedDoorLeaf3D({
  x,
  z,
  axis,
  leafW,
  livePosMapRef,
  children,
}: {
  x: number;
  z: number;
  axis: "H" | "V";
  leafW: number;
  livePosMapRef: React.MutableRefObject<Map<string, { x: number; z: number }>>;
  children: React.ReactNode;
}) {
  const leafRef = useRef<THREE.Group | null>(null);
  const openAngleRef = useRef(0);
  const targetAngleRef = useRef(0);
  const scanAccumRef = useRef(0);
  useFrame((_, rawDelta) => {
    const g = leafRef.current;
    if (!g) return;
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    scanAccumRef.current += dt;
    if (scanAccumRef.current >= 0.065) {
      scanAccumRef.current = 0;
      let nextTarget = 0;
      const map = livePosMapRef.current;
      for (const pos of map.values()) {
        const dx = pos.x - x;
        const dz = pos.z - z;
        if (dx * dx + dz * dz < 3.4225) {
          const side = axis === "H" ? dz : dx;
          nextTarget = side >= 0 ? -1.48 : 1.48;
          break;
        }
      }
      targetAngleRef.current = nextTarget;
    }
    const diff = targetAngleRef.current - openAngleRef.current;
    if (Math.abs(diff) < 0.0025) {
      if (openAngleRef.current !== targetAngleRef.current) {
        openAngleRef.current = targetAngleRef.current;
        g.rotation.y = openAngleRef.current;
      }
      return;
    }
    openAngleRef.current = THREE.MathUtils.damp(openAngleRef.current, targetAngleRef.current, 9.5, dt);
    g.rotation.y = openAngleRef.current;
  });
  return (
    <group ref={leafRef} position={[-leafW * 0.5, 0, 0]}>
      {children}
    </group>
  );
});
const InteractiveDoor3D = memo(function InteractiveDoor3D({x, z, axis, width, style, livePosMapRef,}: {
  x: number;
  z: number;
  axis: "H" | "V";
  width: number;
  style: DoorStyle;
  livePosMapRef: React.MutableRefObject<Map<string, { x: number; z: number }>>;
}) {
  const rotY = axis === "H" ? 0 : Math.PI / 2;
  const frameColor = style === "metal_grille" || style === "vault_heavy" ? "#2e3438" : "#4f3722";
  const leafW = width - 0.14;
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Part p={[-width * 0.5, 1.08, 0]} s={[0.1, 2.16, WALL_T + 0.04]} c={frameColor} rough={0.7} />
      <Part p={[width * 0.5, 1.08, 0]} s={[0.1, 2.16, WALL_T + 0.04]} c={frameColor} rough={0.7} />
      <Part p={[0, 2.16, 0]} s={[width + 0.14, 0.1, WALL_T + 0.04]} c={frameColor} rough={0.7} />
      <Part p={[0, 0.02, 0]} s={[width - 0.04, 0.025, WALL_T + 0.08]} c="#44484b" metal={0.6} rough={0.5} castShadow={false} />
      {style !== "open_arch" && (
        <HingedDoorLeaf3D x={x} z={z} axis={axis} leafW={leafW} livePosMapRef={livePosMapRef}>
          {style === "hinged_wood" && (
            <>
              <Part p={[leafW * 0.5, 1.05, 0]} s={[leafW, 2.08, 0.07]} c="#6e4a2b" rough={0.82} />
              <Part p={[leafW * 0.5, 1.48, 0.04]} s={[leafW * 0.72, 0.58, 0.02]} c="#5a3b20" rough={0.85} castShadow={false} />
              <Part p={[leafW * 0.5, 0.58, 0.04]} s={[leafW * 0.72, 0.58, 0.02]} c="#5a3b20" rough={0.85} castShadow={false} />
              <Part p={[leafW * 0.86, 1.02, 0.05]} s={[0.09, 0.05, 0.06]} c="#d4a74a" metal={0.8} rough={0.3} castShadow={false} />
              <Part p={[leafW * 0.86, 1.02, -0.05]} s={[0.09, 0.05, 0.06]} c="#d4a74a" metal={0.8} rough={0.3} castShadow={false} />
            </>
          )}
          {style === "metal_grille" && (
            <>
              <Part p={[leafW * 0.5, 2.02, 0]} s={[leafW, 0.08, 0.06]} c="#2f363a" metal={0.75} rough={0.45} />
              <Part p={[leafW * 0.5, 0.12, 0]} s={[leafW, 0.08, 0.06]} c="#2f363a" metal={0.75} rough={0.45} />
              <Part p={[leafW * 0.5, 1.05, 0]} s={[leafW, 0.07, 0.06]} c="#2f363a" metal={0.75} rough={0.45} />
              {[0.12, 0.31, 0.5, 0.69, 0.88].map((t, bi) => (<Part key={bi} p={[leafW * t, 1.06, 0]} s={[0.045, 1.92, 0.045]} c="#454d52" metal={0.8} rough={0.4} />))}
              <Part p={[leafW * 0.88, 1.02, 0.04]} s={[0.12, 0.16, 0.06]} c="#b45309" metal={0.65} rough={0.4} />
            </>
          )}
          {style === "vault_heavy" && (
            <>
              <Part p={[leafW * 0.5, 1.05, 0]} s={[leafW, 2.08, 0.12]} c="#3d454c" metal={0.8} rough={0.42} />
              <Part p={[leafW * 0.5, 1.05, 0.07]} s={[leafW * 0.82, 1.82, 0.03]} c="#525b63" metal={0.75} rough={0.46} />
              <mesh position={[leafW * 0.68, 1.06, 0.11]} rotation={[Math.PI / 2, 0, 0]}> <torusGeometry args={[0.2, 0.035, 8, 18]} /> <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.25} /> </mesh>
            </>
          )}
        </HingedDoorLeaf3D>
      )}
    </group>
  );
});
const WallChunkMesh = memo(function WallChunkMesh({center, length, height, yBottom = 0, color, cutawayMode, hasWindow = false, hasZincPatch = false, hasBarbedWire = false, hasGlassPartition = false,}: {
  center: number;
  length: number;
  height: number;
  yBottom?: number;
  color: string;
  cutawayMode: "solid" | "low" | "glass";
  hasWindow?: boolean;
  hasZincPatch?: boolean;
  hasBarbedWire?: boolean;
  hasGlassPartition?: boolean;
}) {
  const mat = useMemo(() => getGhettoWallMat(color), [color]);
  if (length < 0.08) return null;
  if (cutawayMode === "low") {
    if (yBottom > 0.5) return null;
    const lowH = Math.min(height, 0.42);
    return (
      <group position={[center, 0, 0]}>
        <mesh position={[0, yBottom + lowH * 0.5, 0]} material={mat} castShadow receiveShadow> <boxGeometry args={[length, lowH, WALL_T]} /> </mesh>
        <Part p={[0, yBottom + lowH + 0.025, 0]} s={[length + 0.02, 0.05, WALL_T + 0.03]} c="#232629" rough={0.65} castShadow={false} />
      </group>
    );
  }
  if (cutawayMode === "glass") {
    if (yBottom > 0.5) return null;
    return (
      <group position={[center, 0, 0]}>
        <mesh position={[0, 0.22, 0]} material={mat} castShadow receiveShadow><boxGeometry args={[length, 0.44, WALL_T]} /></mesh>
        <Part p={[0, 0.46, 0]} s={[length + 0.02, 0.05, WALL_T + 0.03]} c="#232629" rough={0.65} castShadow={false} />
        <mesh position={[0, WALL_H * 0.52, 0]} renderOrder={4}>
          <boxGeometry args={[Math.max(0.15, length - 0.06), WALL_H - 0.56, 0.07]} />
          <meshStandardMaterial color="#b4c4bc" transparent opacity={0.13} roughness={0.25} depthWrite={false} />
        </mesh>
        <Part p={[0, WALL_H - 0.03, 0]} s={[length, 0.06, 0.1]} c="#394046" rough={0.6} castShadow={false} />
      </group>
    );
  }
  if (hasGlassPartition && yBottom === 0 && length >= 1.8) {
    return (
      <group position={[center, 0, 0]}>
        <mesh position={[0, 0.48, 0]} material={mat} castShadow receiveShadow> <boxGeometry args={[length, 0.96, WALL_T * 0.88]} /> </mesh>
        <Part p={[0, WALL_H - 0.18, 0]} s={[length, 0.36, WALL_T * 0.88]} c={color} rough={0.9} />
        <Part p={[0, WALL_H + 0.02, 0]} s={[length + 0.02, 0.05, WALL_T]} c="#232629" rough={0.6} castShadow={false} />
        <Part p={[0, 0.99, 0]} s={[length, 0.07, WALL_T * 0.95]} c="#2e3438" rough={0.55} />
        <Part p={[0, WALL_H - 0.37, 0]} s={[length, 0.07, WALL_T * 0.95]} c="#2e3438" rough={0.55} />
        {Array.from({ length: 5 }).map((_, idx) => (<Part key={idx} p={[0, 1.14 + idx * 0.21, 0]} s={[length - 0.14, 0.045, 0.04]} c="#a8a293" rough={0.82} castShadow={false} />))}
        <mesh position={[0, 1.56, 0]}> <boxGeometry args={[Math.max(0.2, length - 0.1), 1.18, 0.03]} /> <meshStandardMaterial color="#8fa69d" transparent opacity={0.22} roughness={0.4} depthWrite={false} /> </mesh>
      </group>
    );
  }
  return (
    <group position={[center, 0, 0]}>
      <mesh position={[0, yBottom + height * 0.5, 0]} material={mat} castShadow receiveShadow> <boxGeometry args={[length, height, WALL_T]} /> </mesh>
      {yBottom + height >= WALL_H - 0.05 && (<Part p={[0, WALL_H + 0.025, 0]} s={[length + 0.02, 0.05, WALL_T + 0.03]} c="#232629" rough={0.65} castShadow={false} />)}
      {yBottom === 0 && length >= 2.2 && (<Part p={[0, 2.15, WALL_T * 0.5 + 0.02]} s={[length - 0.2, 0.045, 0.045]} c="#2d3134" metal={0.6} rough={0.5} castShadow={false} />)}
      {hasZincPatch && yBottom === 0 && length >= 2.4 && (
        <group position={[0.2, 1.25, WALL_T * 0.5 + 0.025]}>
          <Part p={[0, 0, 0]} s={[Math.min(2.1, length * 0.45), 1.65, 0.035]} c="#6a5443" metal={0.55} rough={0.68} castShadow={false} />
          {[-0.6, -0.2, 0.2, 0.6].map((rx) => (<Part key={rx} p={[rx, 0, 0.02]} s={[0.06, 1.64, 0.02]} c="#4c3c30" metal={0.5} rough={0.7} castShadow={false} />))}
        </group>
      )}
      {hasWindow && yBottom === 0 && length >= 2.6 && (
        <group position={[0, 1.48, WALL_T * 0.5 + 0.025]}>
          <Part p={[0, 0, 0]} s={[Math.min(2.0, length * 0.42), 1.08, 0.05]} c="#2d3538" rough={0.6} castShadow={false} />
          <Part p={[0, 0.56, 0.02]} s={[Math.min(2.12, length * 0.45), 0.07, 0.08]} c="#4b3a29" rough={0.8} castShadow={false} />
          <Part p={[0, -0.56, 0.02]} s={[Math.min(2.12, length * 0.45), 0.07, 0.08]} c="#5e574c" rough={0.85} castShadow={false} />
          {[-0.65, -0.32, 0, 0.32, 0.65].map((bx) => (<Part key={bx} p={[bx, 0, 0.04]} s={[0.035, 1.06, 0.035]} c="#1f2326" metal={0.8} rough={0.4} castShadow={false} />))}
        </group>
      )}
      {hasBarbedWire && yBottom === 0 && length >= 1.6 && (
        <group position={[0, WALL_H + 0.12, 0]}>
          <Part p={[0, 0.06, 0]} s={[length - 0.1, 0.025, 0.025]} c="#525a60" metal={0.8} rough={0.4} castShadow={false} />
          <Part p={[0, 0.16, 0]} s={[length - 0.1, 0.025, 0.025]} c="#525a60" metal={0.8} rough={0.4} castShadow={false} />
          {Array.from({ length: Math.max(2, Math.floor(length / 1.5)) }).map((_, pi) => {
            const px = -length * 0.44 + (pi / Math.max(1, Math.floor(length / 1.5) - 1)) * (length * 0.88);
            return <Part key={pi} p={[px, 0.08, 0]} s={[0.04, 0.24, 0.04]} c="#353b40" metal={0.75} rough={0.45} castShadow={false} />;
          })}
        </group>
      )}
    </group>
  );
});
export const FlatHQWallsAndDoors3D = memo(function FlatHQWallsAndDoors3D({wallMode, hideN, hideS, hideW, hideE, livePosMapRef, walls = FLAT_WALLS,}: {
  wallMode: SimsWallMode;
  hideN: boolean;
  hideS: boolean;
  hideW: boolean;
  hideE: boolean;
  livePosMapRef: React.MutableRefObject<Map<string, { x: number; z: number }>>;
  walls?: FlatWallDef[];
}) {
  const modeForWall = (w: FlatWallDef): "solid" | "low" | "glass" => {
    if (w.side === "INT") {return wallMode === "cutaway" ? "low" : "solid";}
    const facing = (w.side === "N" && hideN) || (w.side === "S" && hideS) || (w.side === "W" && hideW) || (w.side === "E" && hideE);
    if (!facing || wallMode === "full") return "solid";
    return wallMode === "cutaway" ? "low" : "glass";
  };
  return (
    <group>
      {walls.map((w) => {
        const cm = modeForWall(w);
        const doors: FlatDoorDef[] = [...(w.doors || [])].sort((a, b) => a.pos - b.pos);
        const totalLen = w.b - w.a;
        const midCoord = (w.a + w.b) * 0.5;
        const groupPos: [number, number, number] = w.axis === "H" ? [midCoord, 0, w.fixed] : [w.fixed, 0, midCoord];
        const rotY = w.axis === "H" ? 0 : -Math.PI / 2;
        const chunks: { c: number; l: number }[] = [];
        let cursor = w.a;
        for (const d of doors) {
          const ds = Math.max(w.a, d.pos - d.width * 0.5);
          const de = Math.min(w.b, d.pos + d.width * 0.5);
          if (ds > cursor + 0.05) {chunks.push({ c: (cursor + ds) * 0.5 - midCoord, l: ds - cursor });}
          cursor = Math.max(cursor, de);
        }
        if (w.b > cursor + 0.05) {chunks.push({ c: (cursor + w.b) * 0.5 - midCoord, l: w.b - cursor });}
        const facingExterior = (w.side === "N" && hideN) || (w.side === "S" && hideS) || (w.side === "W" && hideW) || (w.side === "E" && hideE);
        return (
          <React.Fragment key={w.id}>
            <group position={groupPos} rotation={[0, rotY, 0]}>
              {chunks.map((ch, ci) => (
                <WallChunkMesh
                  key={`${w.id}_chk_${ci}`}
                  center={ch.c}
                  length={ch.l + (doors.length === 0 ? WALL_T * 0.5 : 0)}
                  height={WALL_H}
                  color={w.color}
                  cutawayMode={cm}
                  hasWindow={Boolean(w.hasWindow && !facingExterior && ci === 0)}
                  hasZincPatch={Boolean(w.hasZincPatch && !facingExterior && ci === 0)}
                  hasBarbedWire={Boolean(w.hasBarbedWire && cm === "solid")}
                  hasGlassPartition={Boolean(w.hasGlassPartition)}
                />
              ))}
              {cm === "solid" && doors.map((d) => (<WallChunkMesh key={`hdr_${d.id}`} center={d.pos - midCoord} length={d.width + 0.08} height={WALL_H - 2.18} yBottom={2.18} color={w.color} cutawayMode="solid" />))}
              {cm === "solid" && totalLen >= 5.5 && w.side === "N" && !hideN && (
                <group position={[0, 2.02, WALL_T * 0.5 + 0.08]}>
                  <Part p={[0, 0, 0]} s={[0.18, 0.24, 0.14]} c="#272a2d" metal={0.7} rough={0.45} castShadow={false} />
                  <Part p={[0, -0.02, 0.06]} s={[0.12, 0.14, 0.1]} c="#fef08a" emissive="#f59e0b" ei={1.1} castShadow={false} />
                </group>
              )}
            </group>
            {cm !== "low" &&
              doors.map((d) => (<InteractiveDoor3D key={d.id} x={w.axis === "H" ? d.pos : w.fixed} z={w.axis === "H" ? w.fixed : d.pos} axis={w.axis} width={d.width} style={d.style} livePosMapRef={livePosMapRef} />))}
          </React.Fragment>
        );
      })}
    </group>
  );
});
const Jerrycan3D = memo(function Jerrycan3D({p, rotY = 0, color = "#eab308", scale = 1,}: {p: [number, number, number]; rotY?: number; color?: string; scale?: number;}) {
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={scale}>
      <Part p={[0, 0.24, 0]} s={[0.3, 0.44, 0.2]} c={color} rough={0.55} />
      <Part p={[-0.07, 0.49, 0]} s={[0.07, 0.08, 0.07]} c="#1e2226" rough={0.5} />
      <Part p={[0.06, 0.48, 0]} s={[0.14, 0.05, 0.05]} c={color} rough={0.55} />
    </group>
  );
});
const BurningDrumFlame3D = memo(function BurningDrumFlame3D({ phaseOffset }: { phaseOffset: number }) {
  const flameRef = useRef<THREE.Mesh | null>(null);
  const smokeRef = useRef<THREE.Mesh | null>(null);
  const accumRef = useRef(0);
  useFrame(({ clock }, delta) => {
    accumRef.current += delta;
    if (accumRef.current < 0.032) return;
    accumRef.current = 0;
    const t = clock.getElapsedTime() + phaseOffset;
    if (flameRef.current) {
      const sy = 0.85 + Math.sin(t * 11.5) * 0.22 + Math.cos(t * 7.3) * 0.12;
      const sx = 0.92 + Math.cos(t * 9.2) * 0.1;
      flameRef.current.scale.set(sx, sy, sx);
      flameRef.current.rotation.y = t * 1.6;
    }
    if (smokeRef.current) {
      const cycle = (t * 0.45) % 1;
      smokeRef.current.position.y = 1.35 + cycle * 1.15;
      smokeRef.current.position.x = Math.sin(t * 1.8) * 0.16;
      const sc = 0.55 + cycle * 0.95;
      smokeRef.current.scale.set(sc, sc, sc);
    }
  });
  return (
    <>
      <mesh position={[0, 0.95, 0]} geometry={SHARED_DRUM_COAL_GEO} material={stdMat("#ff6b00", 0.5, 0.05, "#ff5500", 1.8)} />
      <mesh ref={flameRef} position={[0.02, 1.16, -0.02]} geometry={SHARED_FLAME_GEO}><meshStandardMaterial color="#facc15" emissive="#f97316" emissiveIntensity={2.1} transparent opacity={0.88} /></mesh>
      <mesh ref={smokeRef} position={[0, 1.45, 0]} geometry={SHARED_PUFF_GEO}><meshStandardMaterial color="#44403c" transparent opacity={0.28} depthWrite={false} /></mesh>
      <RoomLightPool3D p={[0, 0, 0]} radius={2.2} color="#f97316" opacity={0.34} />
    </>
  );
});
const OilDrum3D = memo(function OilDrum3D({p, color = "#3b4c58", rusted = true, burning = false,}: {p: [number, number, number]; color?: string; rusted?: boolean; burning?: boolean;}) {
  const bodyMat = useMemo(() => stdMat(rusted ? "#6a4734" : color, 0.72, 0.45), [rusted, color]);
  const rimMat = useMemo(() => stdMat("#3b2d24", 0.75, 0.5), []);
  return (
    <group position={p}>
      <mesh position={[0, 0.48, 0]} geometry={SHARED_DRUM_GEO} material={bodyMat} castShadow receiveShadow />
      <mesh position={[0, 0.25, 0]} geometry={SHARED_DRUM_RIM_GEO} material={rimMat} />
      <mesh position={[0, 0.72, 0]} geometry={SHARED_DRUM_RIM_GEO} material={rimMat} />
      {burning && <BurningDrumFlame3D phaseOffset={p[0] * 0.7} />}
    </group>
  );
});
const TrashBagCluster3D = memo(function TrashBagCluster3D({p,}: {p: [number, number, number];}) {
  const matA = useMemo(() => stdMat("#1d2024", 0.52, 0.1), []);
  const matB = useMemo(() => stdMat("#262a2e", 0.55, 0.06), []);
  const matC = useMemo(() => stdMat("#181a1d", 0.5, 0.06), []);
  return (
    <group position={p}>
      <mesh position={[0, 0.22, 0]} geometry={SHARED_TRASH_A_GEO} material={matA} castShadow />
      <mesh position={[0.3, 0.17, 0.14]} geometry={SHARED_TRASH_B_GEO} material={matB} castShadow />
      <mesh position={[-0.22, 0.15, 0.2]} geometry={SHARED_TRASH_C_GEO} material={matC} castShadow />
    </group>
  );
});
const TireStack3D = memo(function TireStack3D({p, count = 3,}: {p: [number, number, number]; count?: number;}) {
  const tireMat = useMemo(() => stdMat("#1d1e20", 0.92, 0.04), []);
  return (
    <group position={p}>
      {Array.from({ length: count }).map((_, i) => (
        <mesh key={i} position={[(i % 2) * 0.04, 0.12 + i * 0.21, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={SHARED_TIRE_GEO} material={tireMat} castShadow />
      ))}
    </group>
  );
});
const MilkCrate3D = memo(function MilkCrate3D({p, color = "#b91c1c", withBottles = false,}: {p: [number, number, number]; color?: string; withBottles?: boolean;}) {
  return (
    <group position={p}>
      <Part p={[0, 0.18, 0]} s={[0.44, 0.36, 0.38]} c={color} rough={0.78} />
      <Part p={[0, 0.37, 0]} s={[0.38, 0.02, 0.32]} c="#1c1917" rough={0.9} castShadow={false} />
      {withBottles && [-0.1, 0, 0.1].map((bx) => (<mesh key={bx} position={[bx, 0.44, 0]}> <cylinderGeometry args={[0.03, 0.035, 0.16, 6]} /> <meshStandardMaterial color="#15803d" roughness={0.25} /> </mesh>))}
    </group>
  );
});
const GhanaMustGoBag3D = memo(function GhanaMustGoBag3D({p, rotY = 0,}: {p: [number, number, number]; rotY?: number;}) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Part p={[0, 0.22, 0]} s={[0.58, 0.44, 0.28]} c="#1d4ed8" rough={0.82} />
      <Part p={[0, 0.22, 0.145]} s={[0.54, 0.08, 0.01]} c="#ef4444" rough={0.8} castShadow={false} />
      <Part p={[0, 0.32, 0.145]} s={[0.54, 0.06, 0.01]} c="#f8fafc" rough={0.8} castShadow={false} />
      <Part p={[0, 0.46, 0]} s={[0.34, 0.08, 0.06]} c="#111827" rough={0.7} />
    </group>
  );
});
const StandingFan3D = memo(function StandingFan3D({p, rotY = 0,}: {p: [number, number, number]; rotY?: number;}) {
  const headRef = useRef<THREE.Group | null>(null);
  const bladesRef = useRef<THREE.Group | null>(null);
  const accumRef = useRef(0);
  useFrame(({ clock }, delta) => {
    accumRef.current += delta;
    if (accumRef.current < 0.032) return;
    accumRef.current = 0;
    const t = clock.getElapsedTime() + p[0] * 0.5;
    if (headRef.current) {headRef.current.rotation.y = Math.sin(t * 0.9) * 0.45;}
    if (bladesRef.current) {bladesRef.current.rotation.z = t * 14;}
  });
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.2, 0.22, 0.08, 8]} /><meshStandardMaterial color="#3b4248" roughness={0.7} /></mesh>
      <Part p={[0, 0.56, 0]} s={[0.05, 1.0, 0.05]} c="#64748b" metal={0.6} rough={0.4} />
      <group ref={headRef} position={[0, 1.12, 0.04]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow> <cylinderGeometry args={[0.24, 0.24, 0.12, 10]} /> <meshStandardMaterial color="#2a3136" metalness={0.5} roughness={0.5} /> </mesh>
        <group ref={bladesRef} position={[0, 0, 0.075]}>
          <Part p={[0, 0, 0]} s={[0.34, 0.06, 0.015]} c="#0ea5e9" rough={0.4} castShadow={false} />
          <Part p={[0, 0, 0]} s={[0.06, 0.34, 0.015]} c="#0284c7" rough={0.4} castShadow={false} />
        </group>
      </group>
    </group>
  );
});
const JollofSteam3D = memo(function JollofSteam3D({ p }: { p: [number, number, number] }) {
  const puff1 = useRef<THREE.Mesh | null>(null);
  const puff2 = useRef<THREE.Mesh | null>(null);
  const accumRef = useRef(0);
  useFrame(({ clock }, delta) => {
    accumRef.current += delta;
    if (accumRef.current < 0.036) return;
    accumRef.current = 0;
    const t = clock.getElapsedTime();
    if (puff1.current) {
      const c1 = (t * 0.52) % 1;
      puff1.current.position.set(Math.sin(t * 2) * 0.06, c1 * 0.72, Math.cos(t * 1.6) * 0.05);
      const s1 = 0.5 + c1 * 0.85;
      puff1.current.scale.set(s1, s1, s1);
    }
    if (puff2.current) {
      const c2 = ((t * 0.52) + 0.5) % 1;
      puff2.current.position.set(-Math.sin(t * 1.9) * 0.06, c2 * 0.72, Math.sin(t * 1.4) * 0.05);
      const s2 = 0.5 + c2 * 0.85;
      puff2.current.scale.set(s2, s2, s2);
    }
  });
  return (
    <group position={p}>
      <mesh ref={puff1} geometry={SHARED_PUFF_GEO}><meshStandardMaterial color="#fff7ed" transparent opacity={0.28} depthWrite={false} /></mesh>
      <mesh ref={puff2} geometry={SHARED_PUFF_GEO}><meshStandardMaterial color="#fed7aa" transparent opacity={0.24} depthWrite={false} /></mesh>
    </group>
  );
});
const PlasticChair3D = memo(function PlasticChair3D({p, rotY = 0, color = "#c2410c",}: {p: [number, number, number]; rotY?: number; color?: string;}) {
  const legMat = useMemo(() => stdMat(color, 0.56, 0.05), [color]);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <RoundedPart p={[0, 0.42, 0]} s={[0.45, 0.065, 0.43]} radius="lg" c={color} rough={0.54} />
      <RoundedPart p={[0, 0.69, -0.19]} s={[0.43, 0.48, 0.065]} r={[-0.12, 0, 0]} radius="lg" c={color} rough={0.54} />
      {[[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.21, lz]} material={legMat} castShadow><cylinderGeometry args={[0.02, 0.024, 0.42, 8]} /></mesh>
      ))}
    </group>
  );
});
const CardboardStack3D = memo(function CardboardStack3D({p, rotY = 0,}: {p: [number, number, number]; rotY?: number;}) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Part p={[0, 0.22, 0]} s={[0.56, 0.44, 0.48]} c="#9b7548" rough={0.92} />
      <Part p={[0.06, 0.6, -0.04]} s={[0.42, 0.34, 0.38]} r={[0, 0.22, 0]} c="#b08856" rough={0.92} />
      <Part p={[0, 0.445, 0]} s={[0.56, 0.02, 0.08]} c="#7c5b34" rough={0.8} castShadow={false} />
    </group>
  );
});
const RustedLocker3D = memo(function RustedLocker3D({p, rotY = 0, color = "#4b555a",}: {p: [number, number, number]; rotY?: number; color?: string;}) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Part p={[0, 0.78, 0]} s={[0.62, 1.56, 0.54]} c={color} metal={0.45} rough={0.65} />
      <Part p={[0, 1.32, 0.28]} s={[0.42, 0.05, 0.02]} c="#1f2428" rough={0.7} castShadow={false} />
      <Part p={[0, 1.2, 0.28]} s={[0.42, 0.05, 0.02]} c="#1f2428" rough={0.7} castShadow={false} />
      <Part p={[0.2, 0.85, 0.29]} s={[0.06, 0.14, 0.04]} c="#b45309" metal={0.7} rough={0.4} castShadow={false} />
    </group>
  );
});
const GhettoShelf3D = memo(function GhettoShelf3D({p, rotY = 0,}: {p: [number, number, number]; rotY?: number;}) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {[[-0.68, -0.26], [0.68, -0.26], [-0.68, 0.26], [0.68, 0.26]].map(([x, z], i) => (<Part key={i} p={[x, 0.9, z]} s={[0.06, 1.8, 0.06]} c="#3d4347" metal={0.65} rough={0.55} />))}
      {[0.22, 0.72, 1.22, 1.72].map((y, idx) => (
        <React.Fragment key={idx}>
          <Part p={[0, y, 0]} s={[1.42, 0.05, 0.56]} c="#564a3e" metal={0.35} rough={0.75} />
          {idx < 3 && (
            <>
              <Part p={[-0.36, y + 0.21, 0]} s={[0.46, 0.36, 0.42]} c={idx % 2 === 0 ? "#9c7443" : "#44543d"} rough={0.9} />
              <Part p={[0.26, y + 0.18, 0.02]} s={[0.5, 0.3, 0.4]} c={idx === 1 ? "#7f1d1d" : "#b08652"} rough={0.88} />
            </>
          )}
        </React.Fragment>
      ))}
    </group>
  );
});
const GhettoDesk3D = memo(function GhettoDesk3D({p, rotY = 0, screenHex = "#22c55e",}: {p: [number, number, number]; rotY?: number; screenHex?: string;}) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Part p={[0, 0.7, 0]} s={[1.42, 0.07, 0.74]} c="#7d5c3b" rough={0.82} />
      <Part p={[-0.56, 0.35, 0]} s={[0.24, 0.68, 0.66]} c="#524133" rough={0.86} />
      <Part p={[0.56, 0.35, 0]} s={[0.24, 0.68, 0.66]} c="#524133" rough={0.86} />
      <Part p={[-0.14, 0.94, -0.12]} s={[0.44, 0.38, 0.36]} c="#8a8475" rough={0.72} />
      <Part p={[-0.14, 0.95, 0.07]} s={[0.35, 0.26, 0.02]} c={screenHex} emissive={screenHex} ei={0.7} castShadow={false} />
      <Part p={[-0.12, 0.75, 0.18]} s={[0.36, 0.03, 0.13]} c="#3b3e42" rough={0.7} castShadow={false} />
      <Part p={[0.38, 0.76, 0.05]} s={[0.22, 0.05, 0.12]} c="#16a34a" rough={0.8} castShadow={false} />
      <Part p={[0.46, 0.79, -0.18]} s={[0.07, 0.11, 0.07]} c="#dc2626" rough={0.45} castShadow={false} />
      <PlasticChair3D p={[-0.08, 0, 0.56]} rotY={Math.PI} color="#334155" />
    </group>
  );
});
const ContrabandCrate3D = memo(function ContrabandCrate3D({p, rotY = 0, variant = "weapons",}: {p: [number, number, number]; rotY?: number; variant?: "weapons" | "cash" | "tarp" | "chem";}) {
  const stripeCol = variant === "weapons" ? "#dc2626" : variant === "cash" ? "#16a34a" : variant === "chem" ? "#eab308" : "#1e40af";
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Part p={[0, 0.05, 0]} s={[0.88, 0.1, 0.72]} c="#4e3722" rough={0.94} />
      <Part p={[0, 0.36, 0]} s={[0.78, 0.54, 0.64]} c="#684c2e" rough={0.9} />
      <Part p={[-0.24, 0.36, 0]} s={[0.05, 0.56, 0.66]} c="#1e2226" metal={0.7} rough={0.5} />
      <Part p={[0.24, 0.36, 0]} s={[0.05, 0.56, 0.66]} c="#1e2226" metal={0.7} rough={0.5} />
      <Part p={[0, 0.36, 0.325]} s={[0.56, 0.12, 0.015]} c={stripeCol} rough={0.75} castShadow={false} />
      <Part p={[0, 0.36, -0.325]} s={[0.56, 0.12, 0.015]} c={stripeCol} rough={0.75} castShadow={false} />
      {variant === "weapons" && (
        <>
          <Part p={[-0.08, 0.72, -0.04]} s={[0.58, 0.16, 0.32]} r={[0, 0.12, 0]} c="#364b2e" rough={0.86} />
          <Part p={[0.14, 0.84, 0.08]} s={[0.42, 0.08, 0.12]} r={[0, -0.18, 0]} c="#18181b" metal={0.8} rough={0.35} />
        </>
      )}
      {variant === "cash" && (
        <>
          <Part p={[-0.14, 0.7, 0.02]} s={[0.26, 0.14, 0.18]} c="#22c55e" rough={0.82} />
          <Part p={[0.15, 0.72, -0.04]} s={[0.26, 0.16, 0.18]} r={[0, 0.25, 0]} c="#15803d" rough={0.82} />
          <Part p={[0.02, 0.84, 0]} s={[0.24, 0.12, 0.16]} c="#e2e8f0" rough={0.85} />
        </>
      )}
      {variant === "tarp" && (<Part p={[0, 0.52, 0]} s={[0.84, 0.38, 0.7]} r={[0.02, 0.04, -0.02]} c="#1d4ed8" rough={0.72} />)}
      {variant === "chem" && (
        <>
          <mesh position={[-0.16, 0.82, 0]} castShadow><cylinderGeometry args={[0.14, 0.14, 0.38, 10]} /><meshStandardMaterial color="#b45309" metalness={0.35} roughness={0.65} /></mesh>
          <mesh position={[0.18, 0.79, 0.06]} castShadow><cylinderGeometry args={[0.13, 0.13, 0.32, 10]} /><meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.55} /></mesh>
        </>
      )}
    </group>
  );
});
const BlackMarketStash3D = memo(function BlackMarketStash3D({p, rotY = 0,}: {p: [number, number, number]; rotY?: number;}) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Part p={[-0.18, 0.16, 0.04]} s={[0.58, 0.3, 0.32]} r={[0, 0.18, 0]} c="#18181b" rough={0.85} />
      <Part p={[-0.18, 0.32, 0.04]} s={[0.42, 0.04, 0.06]} r={[0, 0.18, 0]} c="#dc2626" rough={0.75} castShadow={false} />
      <Part p={[0.24, 0.1, -0.08]} s={[0.3, 0.18, 0.22]} r={[0, -0.25, 0]} c="#d6d3cb" rough={0.88} />
      <Part p={[0.22, 0.25, -0.06]} s={[0.26, 0.14, 0.18]} r={[0, 0.15, 0]} c="#e7e5e4" rough={0.88} />
      <Part p={[0.22, 0.25, -0.06]} s={[0.27, 0.04, 0.19]} r={[0, 0.15, 0]} c="#92400e" rough={0.75} castShadow={false} />
      <Part p={[0.14, 0.08, 0.22]} s={[0.22, 0.12, 0.16]} r={[0, 0.32, 0]} c="#16a34a" rough={0.82} />
      <Part p={[-0.3, 0.11, -0.22]} s={[0.32, 0.22, 0.18]} r={[0, -0.1, 0]} c="#3f5a36" metal={0.35} rough={0.75} />
    </group>
  );
});
const FloorGrimeDecal3D = memo(function FloorGrimeDecal3D({p, scale = 1, rotY = 0, tint = "#141210", withLitter = true,}: {p: [number, number, number]; scale?: number; rotY?: number; tint?: string; withLitter?: boolean;}) {
  return (
    <group position={[p[0], 0.018, p[2]]} rotation={[0, rotY, 0]} scale={[scale, 1, scale]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={SHARED_GRIME_BIG_GEO}> <meshStandardMaterial color={tint} roughness={0.62} transparent opacity={0.55} depthWrite={false} /> </mesh>
      <mesh position={[0.36, 0.002, 0.22]} rotation={[-Math.PI / 2, 0, 0]} geometry={SHARED_GRIME_SM_GEO}>
        <meshStandardMaterial color={tint} roughness={0.55} transparent opacity={0.44} depthWrite={false} />
      </mesh>
      {withLitter && (
        <>
          <Part p={[-0.32, 0.012, 0.24]} s={[0.18, 0.012, 0.13]} r={[0, 0.5, 0]} c="#b8ab92" rough={0.95} castShadow={false} />
          <Part p={[0.28, 0.012, -0.26]} s={[0.14, 0.012, 0.16]} r={[0, -0.4, 0]} c="#8a6d48" rough={0.95} castShadow={false} />
          <Part p={[0.08, 0.025, 0.34]} s={[0.07, 0.04, 0.09]} r={[0, 0.8, 0]} c="#b91c1c" rough={0.55} castShadow={false} />
          <Part p={[-0.22, 0.025, -0.28]} s={[0.06, 0.04, 0.08]} r={[0, -0.6, 0]} c="#15803d" rough={0.55} castShadow={false} />
        </>
      )}
    </group>
  );
});
const AnimatedServerRackLeds3D = memo(function AnimatedServerRackLeds3D({rackIndex,}: {rackIndex: number;}) {
  const bar1Ref = useRef<THREE.MeshStandardMaterial | null>(null);
  const bar2Ref = useRef<THREE.MeshStandardMaterial | null>(null);
  const bar3Ref = useRef<THREE.MeshStandardMaterial | null>(null);
  const accumRef = useRef(0);
  useFrame(({ clock }, delta) => {
    accumRef.current += delta;
    if (accumRef.current < 0.08) return;
    accumRef.current = 0;
    const t = clock.getElapsedTime();
    const ph = rackIndex * 1.37;
    if (bar1Ref.current) {bar1Ref.current.emissiveIntensity = 0.55 + Math.max(0, Math.sin(t * 4.8 + ph)) * 1.1;}
    if (bar2Ref.current) {const pulse = Math.sin(t * 7.2 + ph * 1.9) > 0.25 ? 1.55 : 0.25; bar2Ref.current.emissiveIntensity = pulse;}
    if (bar3Ref.current) {bar3Ref.current.emissiveIntensity = 0.45 + Math.max(0, Math.cos(t * 3.6 + ph * 0.8)) * 0.95;}
  });
  const isEven = rackIndex % 2 === 0;
  return (
    <>
      <mesh position={[0, 1.52, 0.37]}><boxGeometry args={[0.68, 0.12, 0.02]} /><meshStandardMaterial ref={bar1Ref} color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.9} /></mesh>
      <mesh position={[0, 1.24, 0.37]}>
        <boxGeometry args={[0.68, 0.08, 0.02]} />
        <meshStandardMaterial ref={bar2Ref} color={isEven ? "#4ade80" : "#ef4444"} emissive={isEven ? "#22c55e" : "#ef4444"} emissiveIntensity={1.0} />
      </mesh>
      <mesh position={[0, 0.92, 0.37]}><boxGeometry args={[0.68, 0.12, 0.02]} /><meshStandardMaterial ref={bar3Ref} color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.7} /></mesh>
    </>
  );
});
const AnimatedPunchingBag3D = memo(function AnimatedPunchingBag3D() {
  const pivotRef = useRef<THREE.Group | null>(null);
  const accumRef = useRef(0);
  useFrame(({ clock }, delta) => {
    accumRef.current += delta;
    if (accumRef.current < 0.032) return;
    accumRef.current = 0;
    const g = pivotRef.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    const cycle = t % 2.4;
    const impact = cycle < 0.75 ? Math.sin((cycle / 0.75) * Math.PI) * Math.exp(-cycle * 2.1) * 0.22 : 0;
    g.rotation.z = Math.sin(t * 2.1) * 0.085 + impact;
    g.rotation.x = Math.cos(t * 1.55) * 0.055;
  });
  return (
    <group ref={pivotRef} position={[0.25, 2.22, 0]}>
      <Part p={[0, -0.2, 0]} s={[0.04, 0.38, 0.04]} c="#94a3b8" metal={0.85} rough={0.35} />
      <mesh position={[0, -0.9, 0]} castShadow><cylinderGeometry args={[0.24, 0.26, 1.15, 10]} /><meshStandardMaterial color="#991b1b" roughness={0.72} /></mesh>
      <Part p={[0, -0.96, 0]} s={[0.53, 0.12, 0.53]} c="#94a3b8" rough={0.5} castShadow={false} />
      <Part p={[0, -0.58, 0]} s={[0.51, 0.08, 0.51]} c="#cbd5e1" rough={0.55} castShadow={false} />
    </group>
  );
});
const AnimatedDieselGenset3D = memo(function AnimatedDieselGenset3D({p,}: {p: [number, number, number];}) {
  const bodyRef = useRef<THREE.Group | null>(null);
  const ledMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const p0 = useRef<THREE.Mesh | null>(null);
  const p1 = useRef<THREE.Mesh | null>(null);
  const p2 = useRef<THREE.Mesh | null>(null);
  const accumRef = useRef(0);
  useFrame(({ clock }, delta) => {
    accumRef.current += delta;
    if (accumRef.current < 0.032) return;
    accumRef.current = 0;
    const t = clock.getElapsedTime();
    if (bodyRef.current) {bodyRef.current.position.y = Math.sin(t * 36) * 0.011; bodyRef.current.rotation.z = Math.sin(t * 29) * 0.008;}
    if (ledMatRef.current) {ledMatRef.current.emissiveIntensity = 0.75 + Math.sin(t * 6.5) * 0.55;}
    for (let i = 0; i < 3; i++) {
      const m = i === 0 ? p0.current : i === 1 ? p1.current : p2.current;
      if (!m) continue;
      const u = (t * 0.65 + i * 0.333) % 1;
      m.position.set(0.52 + Math.sin(t * 2.2 + i * 2.1) * 0.08 + u * 0.14, 1.92 + u * 0.95, -0.22 + Math.cos(t * 1.9 + i) * 0.06);
      const sc = 0.32 + u * 0.72;
      m.scale.set(sc, sc * 0.85, sc);
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(u * Math.PI) * 0.36;
    }
  });
  return (
    <group position={p}>
      <Part p={[0, 0.02, 0.1]} s={[2.4, 0.02, 1.6]} c="#1a1c1e" rough={0.4} castShadow={false} />
      <Part p={[0, 0.12, 0]} s={[2.05, 0.24, 1.2]} c="#1e2428" metal={0.6} rough={0.55} />
      <group ref={bodyRef}>
        <Part p={[0, 0.76, 0]} s={[1.82, 1.04, 1.02]} c="#ca8a04" metal={0.35} rough={0.58} />
        <Part p={[-0.92, 0.76, 0]} s={[0.08, 0.85, 0.82]} c="#1f2428" metal={0.65} rough={0.5} />
        <Part p={[0.52, 1.52, -0.22]} s={[0.14, 0.68, 0.14]} c="#52585e" metal={0.8} rough={0.45} />
        <Part p={[0.18, 0.88, 0.52]} s={[0.52, 0.36, 0.04]} c="#0f172a" rough={0.4} castShadow={false} />
        <mesh position={[0.08, 0.9, 0.55]}><boxGeometry args={[0.12, 0.12, 0.02]} /><meshStandardMaterial ref={ledMatRef} color="#4ade80" emissive="#22c55e" emissiveIntensity={1.1} /></mesh>
      </group>
      {[p0, p1, p2].map((ref, idx) => (
        <mesh key={idx} ref={ref} position={[0.52, 2.0, -0.22]} geometry={SHARED_PUFF_GEO}><meshBasicMaterial color="#9ca3af" transparent opacity={0.28} depthWrite={false} /></mesh>
      ))}
    </group>
  );
});
const FlatRoomFurniture3D = memo(function FlatRoomFurniture3D({ room }: { room: FlatRoomRect }) {
  const cx = (room.x1 + room.x2) * 0.5;
  const cz = (room.z1 + room.z2) * 0.5;
  switch (room.id) {
    case "armored_gatehouse":
      return (
        <group position={[cx, 0, cz]}>
          <Part p={[-0.2, 0.5, -0.45]} s={[2.5, 1.0, 0.85]} c="#684a2f" rough={0.85} />
          <Part p={[-0.2, 1.02, -0.45]} s={[2.6, 0.07, 0.95]} c="#3f3a35" rough={0.75} />
          <Part p={[-0.65, 1.24, -0.55]} s={[0.42, 0.34, 0.3]} c="#3b3f44" rough={0.65} />
          <Part p={[-0.65, 1.24, -0.39]} s={[0.34, 0.25, 0.02]} c="#4ade80" emissive="#22c55e" ei={0.75} castShadow={false} />
          <Part p={[-0.12, 1.22, -0.55]} s={[0.38, 0.3, 0.28]} c="#3b3f44" rough={0.65} />
          <Part p={[-0.12, 1.22, -0.4]} s={[0.3, 0.22, 0.02]} c="#38bdf8" emissive="#0ea5e9" ei={0.65} castShadow={false} />
          <Part p={[0.55, 1.1, -0.35]} s={[0.34, 0.1, 0.22]} c="#1f2937" rough={0.6} />
          <Part p={[0.85, 1.16, -0.5]} s={[0.07, 0.2, 0.07]} c="#15803d" rough={0.3} />
          <PlasticChair3D p={[-0.35, 0, -1.18]} rotY={0} color="#b45309" />
          <RustedLocker3D p={[-1.8, 0, -2.2]} color="#495154" />
          <MilkCrate3D p={[-1.05, 0, -2.25]} color="#b91c1c" withBottles />
          <CardboardStack3D p={[-1.75, 0, 2.05]} rotY={0.2} />
          <Jerrycan3D p={[-2.05, 0, 0.95]} color="#eab308" />
          <Jerrycan3D p={[-1.65, 0, 1.15]} color="#dc2626" rotY={0.5} />
          <StandingFan3D p={[1.95, 0, -2.2]} rotY={-0.7} />
          <Part p={[-2.15, 0.65, -0.35]} s={[0.06, 1.1, 0.06]} r={[0, 0, 0.22]} c="#a16207" rough={0.7} />
          <GraffitiTag3D p={[-2.36, 1.48, -0.3]} rotY={Math.PI / 2} tag="KEEP OUT" accent="#f97316" />
        </group>
      );
    case "crew_lounge":
      return (
        <group position={[cx, 0, cz]}>
          <group position={[-1.45, 0, -0.15]}>
            <Part p={[0, 0.62, 0]} s={[3.4, 1.24, 0.12]} c="#685b4c" rough={0.88} />
            <Part p={[0, 0.62, 0]} s={[0.12, 1.24, 2.5]} c="#685b4c" rough={0.88} />
            <GhettoDesk3D p={[-0.85, 0, -0.52]} rotY={Math.PI} screenHex="#4ade80" />
            <GhettoDesk3D p={[0.85, 0, -0.52]} rotY={Math.PI} screenHex="#fbbf24" />
            <GhettoDesk3D p={[-0.85, 0, 0.52]} rotY={0} screenHex="#38bdf8" />
            <GhettoDesk3D p={[0.85, 0, 0.52]} rotY={0} screenHex="#f97316" />
            <MilkCrate3D p={[-1.55, 0, 1.15]} color="#1d4ed8" withBottles />
          </group>
          <group position={[3.15, 0, -2.12]}>
            <Part p={[-0.75, 0.18, 0]} s={[0.38, 0.36, 0.42]} c="#6b6e70" rough={0.95} />
            <Part p={[0.75, 0.18, 0]} s={[0.38, 0.36, 0.42]} c="#6b6e70" rough={0.95} />
            <Part p={[0, 0.4, 0]} s={[1.95, 0.08, 0.48]} c="#7c5636" rough={0.85} />
            <Part p={[0, 0.94, -0.05]} s={[1.38, 0.82, 0.1]} c="#181b1e" rough={0.45} />
            <Part p={[0, 0.94, 0.01]} s={[1.24, 0.68, 0.02]} c="#38bdf8" emissive="#1d4ed8" ei={0.75} castShadow={false} />
            <Part p={[-0.86, 0.72, 0.02]} s={[0.3, 0.56, 0.32]} c="#18181b" rough={0.6} />
            <Part p={[0.86, 0.72, 0.02]} s={[0.3, 0.56, 0.32]} c="#18181b" rough={0.6} />
          </group>
          <group position={[2.9, 0, 0.9]}>
            <mesh position={[0, 0.026, -0.35]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow> <planeGeometry args={[2.6, 2.35]} /> <meshStandardMaterial map={getKenteRugTex()} roughness={0.94} /> </mesh>
            <RoomLightPool3D p={[0, 0, -0.25]} radius={2.9} color="#f59e0b" opacity={0.22} />
            <Part p={[0, 0.28, 0.35]} s={[1.95, 0.42, 0.76]} c="#5c3621" rough={0.82} />
            <Part p={[0, 0.62, 0.65]} s={[1.95, 0.48, 0.2]} c="#4a2a19" rough={0.85} />
            <Part p={[-0.92, 0.44, 0.35]} s={[0.18, 0.38, 0.76]} c="#4a2a19" rough={0.85} />
            <Part p={[0.92, 0.44, 0.35]} s={[0.18, 0.38, 0.76]} c="#4a2a19" rough={0.85} />
            <Part p={[-0.35, 0.5, 0.32]} s={[0.32, 0.02, 0.14]} c="#94a3b8" rough={0.5} castShadow={false} />
            <Part p={[0, 0.2, -0.45]} s={[1.05, 0.18, 0.58]} c="#8a623c" rough={0.88} />
            <Part p={[-0.22, 0.32, -0.45]} s={[0.24, 0.06, 0.14]} c="#22c55e" rough={0.8} castShadow={false} />
            <Part p={[0.24, 0.38, -0.48]} s={[0.07, 0.18, 0.07]} c="#15803d" rough={0.35} castShadow={false} />
            <Part p={[0.35, 0.37, -0.38]} s={[0.07, 0.16, 0.07]} c="#b45309" rough={0.35} castShadow={false} />
          </group>
          <StandingFan3D p={[-4.35, 0, -2.35]} rotY={0.7} />
          <TrashBagCluster3D p={[-4.25, 0, 2.35]} />
          <GhanaMustGoBag3D p={[0.35, 0, -2.45]} rotY={0.35} />
          <ContrabandCrate3D p={[4.25, 0, 2.2]} rotY={-0.25} variant="cash" />
          <BlackMarketStash3D p={[-4.15, 0, 0.2]} rotY={0.4} />
          <Jerrycan3D p={[4.5, 0, -2.45]} color="#eab308" />
          <FloorGrimeDecal3D p={[-1.2, 0, 1.9]} scale={1.15} rotY={0.5} />
          <FloorGrimeDecal3D p={[1.6, 0, -0.9]} scale={0.95} rotY={-0.7} tint="#1f1710" />
          <GraffitiTag3D p={[-4.85, 1.5, -1.6]} rotY={Math.PI / 2} tag="ACCRA 030" accent="#facc15" />
          <GraffitiTag3D p={[0.2, 1.48, -2.85]} tag="BLACK MKT" accent="#ef4444" />
        </group>
      );
    case "front_ops":
      return (
        <group position={[cx, 0, cz]}>
          <mesh position={[-0.25, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow> <planeGeometry args={[4.4, 2.85]} /> <meshStandardMaterial map={getKenteRugTex()} roughness={0.93} /> </mesh>
          <RoomLightPool3D p={[-0.25, 0, 0]} radius={3.6} color="#fbbf24" opacity={0.28} />
          <Part p={[-0.25, 0.72, 0]} s={[3.4, 0.1, 1.48]} c="#6b4426" rough={0.75} />
          <Part p={[-1.45, 0.35, 0]} s={[0.18, 0.7, 1.0]} c="#272c30" metal={0.6} rough={0.5} />
          <Part p={[0.95, 0.35, 0]} s={[0.18, 0.7, 1.0]} c="#272c30" metal={0.6} rough={0.5} />
          <Part p={[-0.25, 0.79, 0]} s={[1.6, 0.02, 0.92]} c="#d6c8a8" rough={0.9} castShadow={false} />
          <Part p={[-0.35, 0.81, -0.08]} s={[0.6, 0.02, 0.06]} c="#ef4444" rough={0.7} castShadow={false} />
          <Part p={[-1.4, 0.83, 0.2]} s={[0.34, 0.12, 0.2]} c="#22c55e" rough={0.8} castShadow={false} />
          <Part p={[-1.4, 0.83, -0.15]} s={[0.34, 0.12, 0.2]} c="#16a34a" rough={0.8} castShadow={false} />
          <Part p={[0.85, 0.88, -0.25]} s={[0.09, 0.24, 0.09]} c="#92400e" rough={0.3} />
          <Part p={[0.65, 0.82, 0.25]} s={[0.42, 0.04, 0.3]} c="#1f2937" rough={0.45} castShadow={false} />
          {[-1.3, -0.45, 0.45].map((x, idx) => (
            <React.Fragment key={x}>
              <PlasticChair3D p={[x, 0, -0.92]} rotY={0} color={idx === 1 ? "#1f2937" : "#7c2d12"} />
              <PlasticChair3D p={[x, 0, 0.92]} rotY={Math.PI} color={idx === 0 ? "#1f2937" : "#9a3412"} />
            </React.Fragment>
          ))}
          <Part p={[-1.2, 1.5, -2.8]} s={[2.7, 1.18, 0.07]} c="#8c6239" rough={0.9} castShadow={false} />
          <Part p={[-1.8, 1.65, -2.75]} s={[0.42, 0.34, 0.02]} c="#f5f0e1" rough={0.85} castShadow={false} />
          <Part p={[-1.1, 1.42, -2.75]} s={[0.52, 0.38, 0.02]} c="#fde68a" rough={0.85} castShadow={false} />
          <Part p={[-0.45, 1.62, -2.75]} s={[0.42, 0.32, 0.02]} c="#f5f0e1" rough={0.85} castShadow={false} />
          <Part p={[-1.15, 1.54, -2.73]} s={[1.45, 0.03, 0.01]} r={[0, 0, -0.14]} c="#dc2626" castShadow={false} />
          <Part p={[2.85, 0.52, -2.05]} s={[1.1, 1.04, 0.82]} c="#272e34" metal={0.75} rough={0.45} />
          <Part p={[2.85, 1.16, -2.05]} s={[0.24, 0.24, 0.24]} c="#facc15" metal={0.9} rough={0.2} />
          <MilkCrate3D p={[3.65, 0, -1.95]} color="#b45309" withBottles />
          <StandingFan3D p={[-3.65, 0, -2.35]} rotY={0.6} />
          <CardboardStack3D p={[-3.6, 0, 2.25]} />
          <GraffitiTag3D p={[1.65, 1.52, -2.8]} tag="KINGPIN" accent="#facc15" />
        </group>
      );
    case "syndicate_vault":
      return (
        <group position={[cx, 0, cz]}>
          <RustedLocker3D p={[-2.95, 0, -2.35]} color="#3a4247" />
          <RustedLocker3D p={[-2.25, 0, -2.35]} color="#3a4247" />
          <GhanaMustGoBag3D p={[-1.4, 0, -2.25]} rotY={0.25} />
          <GhanaMustGoBag3D p={[-0.75, 0, -2.3]} rotY={-0.3} />
          <group position={[-1.65, 0, -0.6]}>
            <Part p={[0, 0.08, 0]} s={[1.55, 0.16, 1.15]} c="#6d4c2c" rough={0.9} />
            {[0, 1, 2].map((layer) =>
              [-0.42, 0, 0.42].map((gx) => (<Part key={`${layer}_${gx}`} p={[gx, 0.24 + layer * 0.16, layer % 2 === 0 ? -0.16 : 0.16]} s={[0.32, 0.14, 0.62]} c="#f5c542" metal={0.92} rough={0.2} />))
            )}
          </group>
          <group position={[0.45, 0, -0.6]}>
            <Part p={[0, 0.08, 0]} s={[1.45, 0.16, 1.1]} c="#6d4c2c" rough={0.9} />
            {[0, 1, 2].map((layer) => [-0.36, 0.36].map((cx2) => (<Part key={`${layer}_${cx2}`} p={[cx2, 0.26 + layer * 0.2, 0]} s={[0.56, 0.18, 0.74]} c={layer % 2 === 0 ? "#22c55e" : "#15803d"} rough={0.85} />)))}
          </group>
          <Part p={[-2.05, 0.42, 1.55]} s={[1.9, 0.84, 0.88]} c="#49453e" rough={0.82} />
          <Part p={[-2.45, 0.94, 1.48]} s={[0.45, 0.2, 0.34]} c="#1f2937" rough={0.5} />
          <Part p={[-1.65, 0.94, 1.55]} s={[0.44, 0.2, 0.28]} c="#22c55e" rough={0.8} />
          <Part p={[-1.18, 0.92, 1.55]} s={[0.36, 0.16, 0.26]} c="#16a34a" rough={0.8} />
          <OilDrum3D p={[2.85, 0, -2.25]} />
          <ContrabandCrate3D p={[2.85, 0, 2.15]} rotY={0.22} variant="cash" />
          <BlackMarketStash3D p={[2.1, 0, -2.2]} rotY={-0.3} />
          <FloorGrimeDecal3D p={[0.1, 0, 1.4]} scale={1.05} rotY={0.4} />
          <GraffitiTag3D p={[0.5, 1.5, -2.8]} tag="₵₵₵ STASH" accent="#eab308" />
        </group>
      );
    case "wiretap_lab":
      return (
        <group position={[cx, 0, cz]}>
          {[-2.85, -1.7, -0.55, 0.6].map((sx, idx) => (
            <group key={sx} position={[sx, 0, -2.28]}><Part p={[0, 0.98, 0]} s={[0.84, 1.96, 0.72]} c="#1d2228" metal={0.55} rough={0.52} /><AnimatedServerRackLeds3D rackIndex={idx} /></group>
          ))}
          <group position={[3.3, 0, -0.6]}>
            <Part p={[0, 0.45, 0]} s={[0.85, 0.9, 2.3]} c="#52463a" rough={0.85} />
            {[-0.75, 0, 0.75].map((mz, idx) => (
              <React.Fragment key={mz}>
                <Part p={[0.1, 1.18, mz]} s={[0.36, 0.44, 0.56]} c="#272c32" rough={0.55} />
                <Part p={[-0.09, 1.18, mz]} s={[0.02, 0.34, 0.44]} c={idx === 1 ? "#4ade80" : "#22d3ee"} emissive={idx === 1 ? "#22c55e" : "#06b6d4"} ei={0.85} castShadow={false} />
              </React.Fragment>
            ))}
          </group>
          <GhettoDesk3D p={[-1.75, 0, 0.45]} rotY={0} screenHex="#22d3ee" />
          <MilkCrate3D p={[-0.65, 0, 0.55]} color="#1e40af" />
          <CardboardStack3D p={[2.1, 0, -2.3]} />
          <StandingFan3D p={[3.35, 0, 2.25]} rotY={-2.3} />
          <TrashBagCluster3D p={[-3.45, 0, 2.25]} />
          <GraffitiTag3D p={[2.2, 1.52, -2.8]} tag="NO WIRE" accent="#22d3ee" />
        </group>
      );
    case "tactical_armory":
      return (
        <group position={[cx, 0, cz]}>
          <GhettoShelf3D p={[-1.3, 0, -2.25]} />
          <GhettoShelf3D p={[0.35, 0, -2.25]} />
          <group position={[-1.95, 0, 0.6]}>
            <Part p={[0, 0.92, 0]} s={[0.5, 1.84, 2.25]} c="#2c3338" metal={0.7} rough={0.5} />
            {[-0.75, -0.38, 0, 0.38, 0.75].map((rz) => (<Part key={rz} p={[0.16, 0.98, rz]} s={[0.08, 1.15, 0.08]} c="#121417" metal={0.85} rough={0.35} />))}
          </group>
          <group position={[-0.4, 0, -2.18]}>
            <Part p={[0, 0.56, 0]} s={[1.1, 1.12, 0.68]} c="#7c3f2c" rough={0.92} />
            <Part p={[0, 0.48, 0.36]} s={[0.62, 0.42, 0.06]} c="#fb923c" emissive="#f97316" ei={1.1} />
            <Part p={[0, 1.32, 0]} s={[0.45, 0.48, 0.45]} c="#272c32" metal={0.75} rough={0.45} />
          </group>
          <group position={[-0.35, 0, -0.85]}><Part p={[0, 0.22, 0]} s={[0.42, 0.44, 0.42]} c="#5a4532" rough={0.9} /><Part p={[0, 0.5, 0]} s={[0.64, 0.16, 0.3]} c="#27272a" metal={0.85} rough={0.35} /></group>
          <Part p={[0.7, 0.44, 0.35]} s={[1.55, 0.88, 0.82]} c="#5a4532" rough={0.85} />
          <Part p={[0.45, 0.94, 0.35]} s={[0.68, 0.12, 0.2]} c="#18181b" metal={0.85} rough={0.3} />
          <Part p={[1.1, 0.96, 0.38]} s={[0.42, 0.16, 0.28]} c="#3f5a36" rough={0.85} />
          <Part p={[1.65, 0.24, -1.25]} s={[0.7, 0.48, 0.54]} c="#3f5a36" rough={0.88} />
          <Part p={[1.65, 0.66, -1.25]} s={[0.56, 0.38, 0.44]} c="#4f6d43" rough={0.88} />
          <TireStack3D p={[1.85, 0, 2.15]} count={2} />
          <ContrabandCrate3D p={[-1.85, 0, 2.18]} rotY={0.18} variant="weapons" />
          <BlackMarketStash3D p={[1.65, 0, -2.15]} rotY={-0.2} />
          <FloorGrimeDecal3D p={[0.15, 0, 1.55]} scale={1.05} rotY={0.3} tint="#201110" />
          <GraffitiTag3D p={[-2.35, 1.5, -1.5]} rotY={Math.PI / 2} tag="CONTRABAND" accent="#ef4444" />
        </group>
      );
    case "boxing_gym":
      return (
        <group position={[cx, 0, cz]}>
          <Part p={[0, 0.025, 0.2]} s={[3.3, 0.04, 2.8]} c="#374151" rough={0.92} castShadow={false} />
          <RustedLocker3D p={[-1.85, 0, -2.3]} color="#475569" />
          <RustedLocker3D p={[-1.18, 0, -2.3]} color="#3f4c59" />
          <group position={[-1.15, 0, -0.25]}>
            <Part p={[-0.55, 1.15, 0]} s={[0.1, 2.3, 0.1]} c="#272c32" metal={0.7} rough={0.5} />
            <Part p={[0, 2.25, 0]} s={[1.25, 0.1, 0.1]} c="#272c32" metal={0.7} rough={0.5} />
            <AnimatedPunchingBag3D />
          </group>
          <group position={[1.3, 0, 0.2]}>
            <Part p={[0, 0.38, 0]} s={[0.45, 0.12, 1.3]} c="#27272a" rough={0.75} />
            <Part p={[0, 0.18, -0.45]} s={[0.1, 0.36, 0.1]} c="#52525b" metal={0.65} rough={0.5} />
            <Part p={[0, 0.18, 0.45]} s={[0.1, 0.36, 0.1]} c="#52525b" metal={0.65} rough={0.5} />
            <Part p={[-0.4, 0.68, -0.4]} s={[0.08, 1.1, 0.08]} c="#3f464d" metal={0.7} rough={0.45} />
            <Part p={[0.4, 0.68, -0.4]} s={[0.08, 1.1, 0.08]} c="#3f464d" metal={0.7} rough={0.45} />
            <Part p={[0, 1.1, -0.4]} s={[1.45, 0.05, 0.05]} c="#94a3b8" metal={0.85} rough={0.3} />
            <mesh position={[-0.6, 1.1, -0.4]} rotation={[0, 0, Math.PI / 2]} castShadow> <cylinderGeometry args={[0.2, 0.2, 0.22, 10]} /> <meshStandardMaterial color="#71717a" roughness={0.92} /> </mesh>
            <mesh position={[0.6, 1.1, -0.4]} rotation={[0, 0, Math.PI / 2]} castShadow> <cylinderGeometry args={[0.2, 0.2, 0.22, 10]} /> <meshStandardMaterial color="#71717a" roughness={0.92} /> </mesh>
          </group>
          <TireStack3D p={[1.85, 0, -2.2]} count={2} />
          <Jerrycan3D p={[-2.05, 0, 2.25]} color="#eab308" />
          <StandingFan3D p={[1.95, 0, 2.25]} rotY={-2.5} />
        </group>
      );
    case "bunk_quarters":
      return (
        <group position={[cx, 0, cz]}>
          {[-1.7, 1.7].map((bx, idx) => (
            <group key={bx} position={[bx, 0, -1.2]}>
              <Part p={[0, 0.2, 0]} s={[1.55, 0.24, 2.22]} c="#4b3a29" rough={0.88} />
              <Part p={[0, 0.62, -1.08]} s={[1.58, 0.88, 0.08]} c="#33393e" metal={0.6} rough={0.55} />
              <Part p={[0, 0.4, 0.02]} s={[1.44, 0.22, 2.1]} c="#d8d1c2" rough={0.94} />
              <Part p={[0, 0.46, 0.34]} s={[1.48, 0.16, 1.46]} c={idx === 0 ? "#9a3412" : "#1e4e5f"} rough={0.92} />
              <Part p={[-0.32, 0.56, -0.72]} s={[0.56, 0.14, 0.36]} c="#e7e1d3" rough={0.94} />
              <Part p={[0.32, 0.56, -0.72]} s={[0.56, 0.14, 0.36]} c="#d6ccb8" rough={0.94} />
            </group>
          ))}
          <MilkCrate3D p={[-2.82, 0, -1.8]} color="#15803d" />
          <Part p={[-2.82, 0.5, -1.8]} s={[0.24, 0.22, 0.24]} c="#fde68a" emissive="#f59e0b" ei={0.9} />
          <GhanaMustGoBag3D p={[-2.75, 0, -0.65]} rotY={0.4} />
          <BlackMarketStash3D p={[-2.65, 0, 2.15]} rotY={0.3} />
          <ContrabandCrate3D p={[2.65, 0, -2.15]} rotY={-0.25} variant="tarp" />
          <StandingFan3D p={[2.8, 0, 2.2]} rotY={-2.5} />
          <Part p={[0, 0.02, 1.25]} s={[3.1, 0.025, 1.45]} c="#4e311d" rough={0.96} castShadow={false} />
          <FloorGrimeDecal3D p={[0.4, 0, 1.45]} scale={1.0} rotY={1.1} />
          <GraffitiTag3D p={[0.1, 1.52, -2.85]} tag="NO SNITCH" accent="#f97316" />
        </group>
      );
    case "bathroom_bay":
      return (
        <group position={[cx, 0, cz]}>
          <group position={[-1.1, 0, -1.8]}>
            <Part p={[0, 0.06, 0]} s={[1.45, 0.12, 1.45]} c="#9ca3af" rough={0.72} />
            <Part p={[0.72, 1.02, 0]} s={[0.06, 1.92, 1.42]} c="#7c8782" rough={0.82} />
            <Part p={[0, 1.92, 0.7]} s={[1.45, 0.04, 0.04]} c="#94a3b8" metal={0.8} rough={0.35} />
            <Part p={[-0.36, 1.06, 0.7]} s={[0.68, 1.66, 0.04]} c="#cbd5e1" rough={0.85} />
            <mesh position={[-0.35, 0.26, -0.3]} castShadow><cylinderGeometry args={[0.2, 0.15, 0.36, 10]} /><meshStandardMaterial color="#0284c7" roughness={0.55} /></mesh>
          </group>
          <group position={[1.15, 0, -1.8]}>
            <Part p={[-0.72, 0.95, 0.08]} s={[0.08, 1.9, 1.45]} c="#6e7774" rough={0.85} />
            <Part p={[0, 0.35, -0.32]} s={[0.44, 0.68, 0.26]} c="#d6d3cb" rough={0.42} />
            <Part p={[0, 0.24, 0.04]} s={[0.42, 0.4, 0.52]} c="#d6d3cb" rough={0.42} />
          </group>
          <group position={[-1.35, 0, 0.42]}>
            <Part p={[0, 0.46, 0]} s={[0.75, 0.92, 0.78]} c="#8a928f" rough={0.7} />
            <Part p={[0, 0.94, 0]} s={[0.52, 0.06, 0.46]} c="#e2e8f0" rough={0.3} />
            <Jerrycan3D p={[0.08, 0, 0.56]} color="#eab308" />
          </group>
          <Jerrycan3D p={[1.75, 0, 2.3]} color="#eab308" />
          <Jerrycan3D p={[1.38, 0, 2.38]} color="#2563eb" rotY={0.4} />
        </group>
      );
    case "jollof_kitchen":
      return (
        <group position={[cx, 0, cz]}>
          <group position={[-2.9, 0, -2.18]}>
            <Part p={[0, 0.98, 0]} s={[1.05, 1.96, 0.78]} c="#1e3a5f" rough={0.55} metal={0.35} />
            <Part p={[0, 1.2, 0.4]} s={[0.8, 1.05, 0.03]} c="#fbbf24" emissive="#d97706" ei={0.75} castShadow={false} />
          </group>
          <Part p={[1.6, 0.44, -2.15]} s={[3.55, 0.88, 0.82]} c="#7d6f5e" rough={0.85} />
          <Part p={[1.6, 0.91, -2.15]} s={[3.62, 0.06, 0.88]} c="#3f4347" rough={0.6} />
          <mesh position={[0.15, 0.34, -1.9]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.64, 10]} /><meshStandardMaterial color="#dc2626" metalness={0.4} roughness={0.5} /></mesh>
          <mesh position={[1.1, 1.14, -2.15]} castShadow><cylinderGeometry args={[0.32, 0.28, 0.38, 14]} /><meshStandardMaterial color="#52585e" metalness={0.65} roughness={0.45} /></mesh>
          <mesh position={[1.1, 1.34, -2.15]}><cylinderGeometry args={[0.28, 0.28, 0.04, 14]} /><meshStandardMaterial color="#ea580c" emissive="#ea580c" emissiveIntensity={0.85} roughness={0.7} /></mesh>
          <JollofSteam3D p={[1.1, 1.44, -2.15]} />
          <RoomLightPool3D p={[1.1, 0, -1.5]} radius={2.7} color="#f97316" opacity={0.26} />
          <Part p={[2.85, 0.35, -1.6]} s={[0.52, 0.68, 0.34]} r={[0.15, 0.2, 0]} c="#e7e1d0" rough={0.95} />
          <Part p={[3.25, 0.98, -0.55]} s={[0.88, 1.96, 0.92]} c="#a8a69d" metal={0.35} rough={0.55} />
          <Part p={[2.8, 1.35, -0.55]} s={[0.02, 0.22, 0.28]} c="#ef4444" castShadow={false} />
          <Part p={[2.8, 1.05, -0.35]} s={[0.02, 0.18, 0.22]} c="#facc15" castShadow={false} />
          <Part p={[1.2, 0.72, 0.8]} s={[2.1, 0.07, 1.15]} c="#8a623c" rough={0.8} />
          <Part p={[0.3, 0.36, 0.8]} s={[0.1, 0.72, 0.95]} c="#272c30" metal={0.6} rough={0.5} />
          <Part p={[2.1, 0.36, 0.8]} s={[0.1, 0.72, 0.95]} c="#272c30" metal={0.6} rough={0.5} />
          <Part p={[0.85, 0.78, 0.7]} s={[0.28, 0.05, 0.28]} c="#ea580c" rough={0.6} castShadow={false} />
          <Part p={[1.55, 0.78, 0.92]} s={[0.28, 0.05, 0.28]} c="#ea580c" rough={0.6} castShadow={false} />
          <PlasticChair3D p={[0.7, 0, 0.05]} rotY={0} color="#dc2626" />
          <PlasticChair3D p={[1.7, 0, 0.05]} rotY={0} color="#1d4ed8" />
          <PlasticChair3D p={[0.7, 0, 1.55]} rotY={Math.PI} color="#15803d" />
          <PlasticChair3D p={[1.7, 0, 1.55]} rotY={Math.PI} color="#ca8a04" />
          <MilkCrate3D p={[-3.45, 0, 2.25]} color="#15803d" withBottles />
          <TrashBagCluster3D p={[3.35, 0, 2.25]} />
          <GraffitiTag3D p={[3.85, 1.5, 1.1]} rotY={-Math.PI / 2} tag="CHOP BAR" accent="#f59e0b" />
        </group>
      );
    case "generator_sobolo":
      return (
        <group position={[cx, 0, cz]}>
          <AnimatedDieselGenset3D p={[-1.35, 0, -0.7]} />
          <Jerrycan3D p={[-2.45, 0, -2.2]} color="#dc2626" />
          <Jerrycan3D p={[-2.05, 0, -2.25]} color="#dc2626" rotY={0.3} />
          <Jerrycan3D p={[-1.65, 0, -2.2]} color="#eab308" rotY={-0.4} />
          <group position={[1.62, 0, 0.35]}>
            <Part p={[0, 0.48, 0]} s={[1.75, 0.96, 0.74]} c="#6d4324" rough={0.82} />
            <Part p={[0, 0.98, 0]} s={[1.82, 0.06, 0.8]} c="#9c8974" rough={0.7} />
            <mesh position={[-0.4, 1.24, 0]} castShadow><cylinderGeometry args={[0.2, 0.18, 0.46, 12]} /><meshStandardMaterial color="#9f1239" emissive="#881337" emissiveIntensity={0.45} roughness={0.35} /></mesh>
            <mesh position={[0.34, 1.24, 0]} castShadow><cylinderGeometry args={[0.2, 0.18, 0.46, 12]} /><meshStandardMaterial color="#d97706" emissive="#b45309" emissiveIntensity={0.38} roughness={0.35} /></mesh>
          </group>
          <Part p={[-1.2, 1.48, -2.8]} s={[1.15, 0.92, 0.14]} c="#3f464d" metal={0.6} rough={0.5} />
          <OilDrum3D p={[2.4, 0, -2.25]} />
          <TireStack3D p={[-2.35, 0, 2.3]} count={2} />
        </group>
      );
    case "getaway_garage":
      return (
        <group position={[cx, 0, cz]}>
          <Part p={[0.55, 0.02, 0.12]} s={[4.4, 0.02, 2.5]} c="#a16207" rough={0.9} castShadow={false} />
          <Part p={[0.55, 0.03, 0.12]} s={[4.12, 0.02, 2.22]} c="#4c5052" rough={0.88} castShadow={false} />
          <group position={[0.6, 0.04, 0.12]} rotation={[0, -0.05, 0]}>
            <Part p={[0, 0.42, 0]} s={[3.25, 0.52, 1.56]} c="#b91c1c" metal={0.48} rough={0.34} />
            <Part p={[0.92, 0.69, 0]} s={[1.15, 0.03, 1.38]} c="#272a2e" rough={0.75} castShadow={false} />
            <Part p={[-0.18, 0.88, 0]} s={[1.65, 0.46, 1.36]} c="#181e24" metal={0.65} rough={0.25} />
            <Part p={[-0.18, 1.12, 0]} s={[1.42, 0.06, 1.28]} c="#991b1b" metal={0.48} rough={0.36} />
            <Part p={[-1.46, 0.86, 0]} s={[0.24, 0.06, 1.48]} c="#111827" rough={0.4} />
            <Part p={[1.63, 0.46, -0.52]} s={[0.04, 0.14, 0.3]} c="#fef08a" emissive="#fef08a" ei={1.15} castShadow={false} />
            <Part p={[1.63, 0.46, 0.52]} s={[0.04, 0.14, 0.3]} c="#fef08a" emissive="#fef08a" ei={1.15} castShadow={false} />
            <Part p={[-1.63, 0.48, -0.5]} s={[0.04, 0.14, 0.32]} c="#ef4444" emissive="#ef4444" ei={0.95} castShadow={false} />
            <Part p={[-1.63, 0.48, 0.5]} s={[0.04, 0.14, 0.32]} c="#ef4444" emissive="#ef4444" ei={0.95} castShadow={false} />
            {[[-1.02, -0.78], [1.02, -0.78], [-1.02, 0.78], [1.02, 0.78]].map(([wx, wz], wi) => (
              <group key={wi} position={[wx, 0.28, wz]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} castShadow> <cylinderGeometry args={[0.28, 0.28, 0.22, 14]} /> <meshStandardMaterial color="#18181b" roughness={0.9} /> </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]}> <cylinderGeometry args={[0.16, 0.16, 0.24, 10]} /> <meshStandardMaterial color="#d4d4d8" metalness={0.85} roughness={0.25} /> </mesh>
              </group>
            ))}
          </group>
          <Part p={[-2.9, 0.54, -2.1]} s={[1.1, 1.08, 0.6]} c="#991b1b" metal={0.45} rough={0.48} />
          <TireStack3D p={[-1.95, 0, -2.05]} count={3} />
          <OilDrum3D p={[2.6, 0, -2.1]} />
          <OilDrum3D p={[3.32, 0, -2.05]} rusted={false} color="#2f4858" />
          <ContrabandCrate3D p={[2.85, 0, 2.15]} rotY={-0.2} variant="weapons" />
          <BlackMarketStash3D p={[-2.95, 0, 2.1]} rotY={0.5} />
          <Jerrycan3D p={[3.55, 0, 2.25]} color="#dc2626" />
          <FloorGrimeDecal3D p={[0.6, 0, 1.65]} scale={1.25} rotY={0.2} tint="#0b0c0e" />
          <FloorGrimeDecal3D p={[-1.4, 0, -0.6]} scale={1.05} rotY={-0.5} tint="#0e0f10" />
          <GraffitiTag3D p={[3.85, 1.5, 0.2]} rotY={-Math.PI / 2} tag="CHOP SHOP" accent="#22c55e" />
        </group>
      );
    default:
      return null;
  }
});
export const FlatFacilityBayProps3D = memo(function FlatFacilityBayProps3D({bay, facilityId, isBuilding, level,}: {bay: FlatFacilityBayRect; facilityId: string | null; isBuilding: boolean; level: number;}) {
  const cx = (bay.x1 + bay.x2) * 0.5;
  const cz = (bay.z1 + bay.z2) * 0.5;
  if (isBuilding) {
    return (
      <group position={[cx, 0, cz]}>
        <Part p={[0, 0.03, 1.1]} s={[2.5, 0.04, 1.75]} c="#ca8a04" rough={0.9} castShadow={false} />
        <Part p={[-0.75, 0.72, 1.35]} s={[0.09, 1.44, 0.09]} c="#f59e0b" metal={0.5} rough={0.45} />
        <Part p={[0.75, 0.72, 1.35]} s={[0.09, 1.44, 0.09]} c="#f59e0b" metal={0.5} rough={0.45} />
        <Part p={[0, 1.38, 1.35]} s={[1.6, 0.09, 0.09]} c="#f59e0b" metal={0.5} rough={0.45} />
        <CardboardStack3D p={[-0.4, 0, 1.15]} />
        <OilDrum3D p={[0.6, 0, 1.25]} />
      </group>
    );
  }
  if (!facilityId) {
    const variants: Array<"weapons" | "cash" | "tarp" | "chem"> = ["weapons", "tarp", "chem", "cash"];
    const variant = variants[bay.slotIdx % variants.length];
    return (
      <group position={[cx, 0, cz]}>
        <ContrabandCrate3D p={[-0.25, 0, 1.25]} rotY={bay.slotIdx % 2 === 0 ? 0.14 : -0.18} variant={variant} />
        <BlackMarketStash3D p={[-1.18, 0, 1.4]} rotY={0.35} />
        <OilDrum3D p={[0.92, 0, 1.4]} />
        <TrashBagCluster3D p={[1.15, 0, 0.85]} />
        <Jerrycan3D p={[-1.22, 0, 0.72]} color={bay.slotIdx % 2 === 0 ? "#eab308" : "#dc2626"} />
        <FloorGrimeDecal3D p={[0.1, 0, -0.35]} scale={1.15} rotY={bay.slotIdx * 0.9} />
      </group>
    );
  }
  const s = facilityId.toLowerCase();
  if (/vault/.test(s)) {
    return (
      <group position={[cx, 0, cz]}>
        <Part p={[0, 0.1, 1.2]} s={[1.8, 0.2, 1.1]} c="#475569" metal={0.6} rough={0.45} />
        {Array.from({ length: Math.min(6, Math.max(2, level * 2)) }).map((_, i) => (
          <Part key={i} p={[-0.45 + (i % 3) * 0.45, 0.32 + Math.floor(i / 3) * 0.2, 1.2]} s={[0.36, 0.16, 0.64]} c="#f5c542" metal={0.92} rough={0.2} />
        ))}
        <GhanaMustGoBag3D p={[-1.15, 0, 1.4]} />
      </group>
    );
  }
  if (/armour|weapon/.test(s)) {
    return (
      <group position={[cx, 0, cz]}>
        <Part p={[0, 0.45, 1.2]} s={[1.8, 0.9, 0.85]} c="#5c4938" rough={0.82} />
        <Part p={[-0.4, 0.96, 1.2]} s={[0.68, 0.12, 0.22]} c="#18181b" metal={0.85} rough={0.3} />
        <Part p={[0.5, 0.96, 1.2]} s={[0.52, 0.16, 0.3]} c="#3f5a36" rough={0.85} />
        <OilDrum3D p={[-1.15, 0, 1.4]} />
      </group>
    );
  }
  if (/radio|tower|comms/.test(s)) {
    return (
      <group position={[cx, 0, cz]}>
        <GhettoDesk3D p={[-0.25, 0, 1.15]} rotY={Math.PI} screenHex="#22d3ee" />
        <Part p={[1.05, 0.92, 1.35]} s={[0.68, 1.84, 0.62]} c="#1e293b" metal={0.55} rough={0.45} />
        <Part p={[1.05, 1.42, 1.03]} s={[0.48, 0.14, 0.02]} c="#22d3ee" emissive="#22d3ee" ei={0.95} castShadow={false} />
      </group>
    );
  }
  return (
    <group position={[cx, 0, cz]}>
      <GhettoDesk3D p={[-0.25, 0, 1.15]} rotY={Math.PI} screenHex="#4ade80" />
      <OilDrum3D p={[1.05, 0, 1.4]} rusted={false} color="#155e75" />
      <Jerrycan3D p={[-1.15, 0, 1.5]} color="#eab308" />
    </group>
  );
});
export const FlatRoomBlock3D = memo(function FlatRoomBlock3D({room, roleTag, readyText, readyAccent, selected, isNight = false, isLit = false, useBulbLight = false, onClick,}: {room: FlatRoomRect; roleTag?: string; readyText?: string; readyAccent?: "emerald" | "amber" | "red" | "cyan"; selected: boolean; isNight?: boolean; isLit?: boolean; useBulbLight?: boolean; onClick: () => void;}) {
  const perf = useMapPerfProfile();
  const w = room.x2 - room.x1;
  const d = room.z2 - room.z1;
  const cx = (room.x1 + room.x2) * 0.5;
  const cz = (room.z1 + room.z2) * 0.5;
  const floorMat = useFlatFloorMaterial(room.floor, w, d);
  const aoTex = useMemo(() => getRoomAoFrameTex(), []);
  const hasReady = Boolean(readyText);
  const readyHex = readyAccent === "red" ? "#ef4444" : readyAccent === "cyan" ? "#22d3ee" : readyAccent === "amber" ? "#f59e0b" : "#22c55e";
  const poolColor = room.id === "wiretap_lab" ? "#22d3ee" : room.id === "tactical_armory" ? "#ef4444" : room.id === "bathroom_bay" ? "#38bdf8" : room.id === "getaway_garage" ? "#4ade80" : "#f59e0b";
  const roomLit = Boolean(isLit || isNight);
  const allowDynamicBulbLight = useBulbLight && roomLit && !perf.isMobile && !perf.isLowSpec && !perf.isSoft;
  const bulbY = WALL_H - 0.37;
  const span = Math.max(w, d);
  const bulbLightIntensity = (isNight ? 11.5 : 9.5) + Math.min(6, Math.max(0, (span - 6) * 1.15));
  const bulbLightDistance = span * 1.25 + 3.2;
  const bulbMat = useMemo(() => stdMat(roomLit ? "#fef3c7" : "#64748b", roomLit ? 0.18 : 0.42, 0.05, roomLit ? "#fbbf24" : undefined, roomLit ? (isNight ? 2.8 : 2.2) : 0), [roomLit, isNight]);
  return (
    <group onClick={(e) => {e.stopPropagation(); onClick();}} >
      <mesh position={[cx, 0.01, cz]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]} geometry={SHARED_UNIT_PLANE_GEO} material={floorMat} receiveShadow />
      <mesh position={[cx, 0.015, cz]} rotation={[-Math.PI / 2, 0, 0]} scale={[w - 0.06, d - 0.06, 1]} geometry={SHARED_UNIT_PLANE_GEO} renderOrder={1}>
        <meshBasicMaterial map={aoTex} transparent opacity={0.78} depthWrite={false} />
      </mesh>
      <RoomLightPool3D p={[cx, 0, cz]} radius={Math.min(w, d) * 0.56} color={poolColor} opacity={roomLit ? (isNight ? 0.42 : 0.30) : 0.14} />
      {(selected || hasReady) && (
        <group position={[cx, 0.045, cz]}>
          <Part p={[0, 0, -d * 0.5 + 0.14]} s={[w - 0.1, 0.03, 0.12]} c={selected ? "#facc15" : readyHex} emissive={selected ? "#facc15" : readyHex} ei={selected ? 0.95 : 0.72} castShadow={false} />
          <Part p={[0, 0, d * 0.5 - 0.14]} s={[w - 0.1, 0.03, 0.12]} c={selected ? "#facc15" : readyHex} emissive={selected ? "#facc15" : readyHex} ei={selected ? 0.95 : 0.72} castShadow={false} />
          <Part p={[-w * 0.5 + 0.14, 0, 0]} s={[0.12, 0.03, d - 0.1]} c={selected ? "#facc15" : readyHex} emissive={selected ? "#facc15" : readyHex} ei={selected ? 0.95 : 0.72} castShadow={false} />
          <Part p={[w * 0.5 - 0.14, 0, 0]} s={[0.12, 0.03, d - 0.1]} c={selected ? "#facc15" : readyHex} emissive={selected ? "#facc15" : readyHex} ei={selected ? 0.95 : 0.72} castShadow={false} />
        </group>
      )}
      <FlatRoomFurniture3D room={room} />
      <FloorGrimeDecal3D p={[cx + ((room.x1 % 2) * 0.45), 0, cz + 0.55]} scale={0.95} rotY={(room.x1 + room.z1) * 0.37} withLitter={!perf.isLowSpec} />
      <group>
        <Part p={[cx, WALL_H - 0.04, cz]} s={[0.16, 0.04, 0.16]} c="#27272a" rough={0.6} castShadow={false} />
        <Part p={[cx, WALL_H - 0.16, cz]} s={[0.025, 0.22, 0.025]} c="#18181b" rough={0.8} castShadow={false} />
        <Part p={[cx, WALL_H - 0.28, cz]} s={[0.08, 0.07, 0.08]} c="#52525b" metal={0.7} rough={0.4} castShadow={false} />
        <mesh position={[cx, bulbY, cz]} geometry={SHARED_BULB_GEO} material={bulbMat} />
        {allowDynamicBulbLight && (
          <pointLight
            position={[cx, bulbY, cz]}
            color="#ffd584"
            intensity={bulbLightIntensity}
            distance={bulbLightDistance}
            decay={1.6}
            castShadow={false}
          />
        )}
      </group>
      {hasReady && (<group scale={[0.72, 0.72, 0.72]} position={[cx, 2.15, cz + d * 0.14]}> <RoomReadyBeacon3D position={[0, 0, 0]} accent={readyAccent} /> </group>)}
    </group>
  );
});
export const FlatFacilityBayBlock3D = memo(function FlatFacilityBayBlock3D({bay, title, facilityId, isBuilding, level, selected, onClick,}: {bay: FlatFacilityBayRect; title: string; facilityId: string | null; isBuilding: boolean; level: number; selected: boolean; onClick: () => void;}) {
  const w = bay.x2 - bay.x1;
  const d = bay.z2 - bay.z1;
  const cx = (bay.x1 + bay.x2) * 0.5;
  const cz = (bay.z1 + bay.z2) * 0.5;
  const isBuilt = Boolean(facilityId) && !isBuilding;
  const floorMat = useFlatFloorMaterial(isBuilt ? "concrete_raw" : "concrete_stained", w, d);
  const aoTex = useMemo(() => getRoomAoFrameTex(), []);
  return (
    <group onClick={(e) => {e.stopPropagation(); onClick();}} >
      <mesh position={[cx, 0.01, cz]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]} geometry={SHARED_UNIT_PLANE_GEO} material={floorMat} receiveShadow />
      <mesh position={[cx, 0.015, cz]} rotation={[-Math.PI / 2, 0, 0]} scale={[w - 0.06, d - 0.06, 1]} geometry={SHARED_UNIT_PLANE_GEO} renderOrder={1}>
        <meshBasicMaterial map={aoTex} transparent opacity={0.72} depthWrite={false} />
      </mesh>
      {selected && (
        <group position={[cx, 0.045, cz]}>
          <Part p={[0, 0, -d * 0.5 + 0.14]} s={[w - 0.1, 0.03, 0.14]} c="#facc15" emissive="#facc15" ei={0.85} castShadow={false} />
          <Part p={[0, 0, d * 0.5 - 0.14]} s={[w - 0.1, 0.03, 0.14]} c="#facc15" emissive="#facc15" ei={0.85} castShadow={false} />
          <Part p={[-w * 0.5 + 0.14, 0, 0]} s={[0.14, 0.03, d - 0.1]} c="#facc15" emissive="#facc15" ei={0.85} castShadow={false} />
          <Part p={[w * 0.5 - 0.14, 0, 0]} s={[0.14, 0.03, d - 0.1]} c="#facc15" emissive="#facc15" ei={0.85} castShadow={false} />
        </group>
      )}
      <FlatFacilityBayProps3D bay={bay} facilityId={facilityId} isBuilding={isBuilding} level={level} />
    </group>
  );
});
export const CompoundRooflinesAndSoul3D = memo(function CompoundRooflinesAndSoul3D({isNight, isLit,}: {isNight: boolean; isLit: boolean;}) {
  const zincTex = useMemo(() => getCorrugatedZincTex(), []);
  const beaconRef = useRef<THREE.Mesh | null>(null);
  const dishRef = useRef<THREE.Group | null>(null);
  const accumRef = useRef(0);
  useFrame(({ clock }, delta) => {
    accumRef.current += delta;
    if (accumRef.current < 0.04) return;
    accumRef.current = 0;
    const t = clock.getElapsedTime();
    if (beaconRef.current) {const mat = beaconRef.current.material as THREE.MeshStandardMaterial; mat.emissiveIntensity = 0.6 + Math.pow(Math.max(0, Math.sin(t * 3.8)), 4) * 2.8;}
    if (dishRef.current) {dishRef.current.rotation.y = -0.6 + Math.sin(t * 0.45) * 0.35;}
  });
  const bulbIntensity = isNight ? 2.4 : isLit ? 1.55 : 0.75;
  const stringRuns: Array<{ ax: number; az: number; bx: number; bz: number; bulbs: number }> = [
    { ax: -11.5, az: 0.5, bx: 11.5, bz: 0.5, bulbs: 9 },
    { ax: -11.5, az: -5.5, bx: 11.5, bz: -5.5, bulbs: 8 },
    { ax: -11.5, az: 6.5, bx: 11.5, bz: 6.5, bulbs: 8 },
  ];
  const pilasters: [number, number][] = [
    [-12.0, -11.5],
    [-4.5, -11.5],
    [4.0, -11.5],
    [12.0, -11.5],
    [-14.5, -5.5],
    [-14.5, 0.5],
    [-14.5, 6.5],
    [14.5, -5.5],
    [14.5, 0.5],
    [14.5, 6.5],
    [-12.0, 11.5],
    [0.0, 11.5],
    [12.0, 11.5],
  ];
  return (
    <group>
      {pilasters.map(([px, pz], idx) => (
        <group key={idx} position={[px, 0, pz]}><Part p={[0, 1.32, 0]} s={[0.42, 2.64, 0.42]} c="#5a544a" rough={0.9} /><Part p={[0, 2.68, 0]} s={[0.52, 0.1, 0.52]} c="#322e2a" rough={0.78} castShadow={false} /></group>
      ))}
      <group position={[0, 2.86, -11.65]}>
        <mesh rotation={[-0.22, 0, 0]} castShadow receiveShadow><boxGeometry args={[24.6, 0.08, 1.75]} /><meshStandardMaterial map={zincTex} color="#8c7b6a" roughness={0.72} metalness={0.35} /></mesh>
        {[-10, -6, -2, 2, 6, 10].map((rx) => (<Part key={rx} p={[rx, -0.1, 0.1]} s={[0.12, 0.14, 1.72]} r={[-0.22, 0, 0]} c="#3f2a1a" rough={0.88} />))}
      </group>
      <group position={[-14.85, 2.68, 3.5]}>
        <mesh rotation={[0, 0, 0.28]} castShadow receiveShadow><boxGeometry args={[1.25, 0.07, 5.8]} /><meshStandardMaterial map={zincTex} color="#7d5d46" roughness={0.75} metalness={0.3} /></mesh>
      </group>
      <group position={[14.85, 2.68, 3.5]}>
        <mesh rotation={[0, 0, -0.28]} castShadow receiveShadow><boxGeometry args={[1.25, 0.07, 5.8]} /><meshStandardMaterial map={zincTex} color="#6b726e" roughness={0.75} metalness={0.35} /></mesh>
      </group>
      <group position={[-12.85, 0, -12.15]}>
        {[[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]].map(([lx, lz], i) => (<Part key={i} p={[lx, 1.85, lz]} s={[0.12, 3.7, 0.12]} c="#3f3a35" metal={0.65} rough={0.6} />))}
        <Part p={[0, 1.8, 0.65]} s={[1.4, 0.08, 0.08]} c="#4a3728" rough={0.85} />
        <Part p={[0, 1.8, -0.65]} s={[1.4, 0.08, 0.08]} c="#4a3728" rough={0.85} />
        <Part p={[0, 3.72, 0]} s={[1.65, 0.14, 1.65]} c="#4b3522" rough={0.88} />
        <mesh position={[0, 4.65, 0]} castShadow receiveShadow><cylinderGeometry args={[0.72, 0.74, 1.72, 16]} /><meshStandardMaterial color="#0f2922" roughness={0.42} metalness={0.18} /></mesh>
        {[4.2, 4.65, 5.1].map((ry) => (<mesh key={ry} position={[0, ry, 0]}> <cylinderGeometry args={[0.755, 0.755, 0.07, 16]} /> <meshStandardMaterial color="#10b981" roughness={0.48} metalness={0.2} /> </mesh>))}
        <mesh position={[0, 5.56, 0]} castShadow><cylinderGeometry args={[0.26, 0.3, 0.14, 12]} /><meshStandardMaterial color="#1f2937" roughness={0.5} /></mesh>
        <Part p={[0.56, 1.9, 0.56]} s={[0.08, 3.7, 0.08]} c="#94a3b8" metal={0.45} rough={0.5} />
      </group>
      <group position={[11.2, 0, -12.15]}>
        <Part p={[0, 3.4, 0]} s={[0.14, 6.8, 0.14]} c="#525b63" metal={0.78} rough={0.42} />
        <Part p={[0, 1.9, 0]} s={[0.68, 0.08, 0.68]} c="#374151" metal={0.7} rough={0.5} />
        <Part p={[0, 3.8, 0]} s={[0.52, 0.08, 0.52]} c="#374151" metal={0.7} rough={0.5} />
        <Part p={[0, 5.4, 0]} s={[1.15, 0.06, 0.06]} c="#94a3b8" metal={0.8} rough={0.35} />
        <Part p={[0, 5.9, 0]} s={[0.78, 0.05, 0.05]} c="#94a3b8" metal={0.8} rough={0.35} />
        <group ref={dishRef} position={[0, 4.5, 0.25]}>
          <mesh rotation={[0.45, 0, 0]} castShadow><cylinderGeometry args={[0.56, 0.14, 0.22, 14]} /><meshStandardMaterial color="#cbd5e1" metalness={0.55} roughness={0.35} /></mesh>
          <Part p={[0, 0.18, 0.22]} s={[0.06, 0.26, 0.06]} c="#22d3ee" emissive="#06b6d4" ei={1.1} />
        </group>
        <mesh ref={beaconRef} position={[0, 6.9, 0]}><sphereGeometry args={[0.12, 10, 10]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.6} /></mesh>
      </group>
      <group position={[-14.75, 0, 0.5]}>
        <Part p={[0, 2.35, 0]} s={[0.16, 4.7, 0.16]} c="#33393e" metal={0.75} rough={0.5} />
        <Part p={[0.22, 4.55, 0]} s={[0.56, 0.26, 0.42]} r={[0, 0, -0.35]} c="#1e2428" metal={0.7} rough={0.4} />
        <Part p={[0.42, 4.46, 0]} s={[0.1, 0.2, 0.34]} r={[0, 0, -0.35]} c="#fef3c7" emissive="#fbbf24" ei={isNight ? 2.6 : 1.1} castShadow={false} />
      </group>
      {stringRuns.map((run, ri) => {
        const len = Math.hypot(run.bx - run.ax, run.bz - run.az);
        const mx = (run.ax + run.bx) * 0.5;
        const mz = (run.az + run.bz) * 0.5;
        return (
          <group key={ri}>
            <Part p={[mx, 2.74, mz]} s={[len, 0.025, 0.025]} c="#18181b" rough={0.8} castShadow={false} />
            {Array.from({ length: run.bulbs }).map((_, bi) => {
              const t = (bi + 0.5) / run.bulbs;
              const bx = run.ax + (run.bx - run.ax) * t;
              const bz = run.az + (run.bz - run.az) * t;
              const sag = Math.sin(t * Math.PI) * 0.14;
              const isWarmGold = (bi + ri) % 3 !== 0;
              const bulbCol = isWarmGold ? "#fde68a" : "#fed7aa";
              const emCol = isWarmGold ? "#f59e0b" : "#fb923c";
              return (
                <mesh key={bi} position={[bx, 2.66 - sag, bz]} geometry={SHARED_STRING_BULB_GEO} material={stdMat(bulbCol, 0.2, 0.04, emCol, bulbIntensity)} />
              );
            })}
          </group>
        );
      })}
    </group>
  );
});
export const FlatHQPlinthAndStudio3D = memo(function FlatHQPlinthAndStudio3D({ isNight }: { isNight: boolean }) {
  const slabColor = isNight ? "#222321" : "#302f2b";
  const trimColor = "#4e4940";
  const plinthMat = useMemo(() => stdMat(slabColor, 0.92, 0.04), [slabColor]);
  return (
    <group>
      <mesh position={[0, -0.04, 0]} material={plinthMat} castShadow receiveShadow><boxGeometry args={[32.8, 0.12, 26.6]} /></mesh>
      <Part p={[0, 0.01, 0]} s={[33.0, 0.04, 26.8]} c={trimColor} rough={0.85} castShadow={false} />
      <OilDrum3D p={[-13.4, 0, -9.2]} burning />
      <TireStack3D p={[-13.5, 0, -7.6]} count={3} />
      <ContrabandCrate3D p={[-14.3, 0, -8.3]} rotY={0.22} variant="weapons" />
      <TrashBagCluster3D p={[-13.1, 0, -10.8]} />
      <BlackMarketStash3D p={[-14.4, 0, -10.5]} rotY={0.5} />
      <Jerrycan3D p={[-14.3, 0, -6.5]} color="#eab308" />
      <OilDrum3D p={[13.2, 0, -9.8]} />
      <OilDrum3D p={[13.9, 0, -9.2]} rusted={false} color="#2c444d" />
      <ContrabandCrate3D p={[14.2, 0, -7.2]} rotY={-0.3} variant="tarp" />
      <TrashBagCluster3D p={[13.3, 0, -7.4]} />
      <BlackMarketStash3D p={[13.8, 0, -11.0]} rotY={-0.4} />
      <OilDrum3D p={[-13.4, 0, 8.6]} burning />
      <PlasticChair3D p={[-14.3, 0, 7.6]} rotY={0.8} color="#ea580c" />
      <ContrabandCrate3D p={[-13.4, 0, 10.1]} rotY={0.25} variant="chem" />
      <TrashBagCluster3D p={[-14.3, 0, 10.8]} />
      <TireStack3D p={[-13.4, 0, 11.4]} count={2} />
      <TireStack3D p={[13.4, 0, 8.2]} count={4} />
      <ContrabandCrate3D p={[13.6, 0, 9.9]} rotY={-0.18} variant="cash" />
      <OilDrum3D p={[14.5, 0, 10.8]} />
      <Jerrycan3D p={[14.4, 0, 9.0]} color="#dc2626" />
      <TrashBagCluster3D p={[13.3, 0, 11.3]} />
      <TrashBagCluster3D p={[-8.8, 0, 12.2]} />
      <ContrabandCrate3D p={[-5.4, 0, 12.3]} rotY={0.12} variant="tarp" />
      <BlackMarketStash3D p={[1.8, 0, 12.35]} rotY={-0.3} />
      <OilDrum3D p={[2.8, 0, 12.25]} />
      <MilkCrate3D p={[3.6, 0, 12.25]} color="#1d4ed8" />
      <ContrabandCrate3D p={[8.8, 0, 12.3]} rotY={-0.15} variant="weapons" />
      <ContrabandCrate3D p={[-6.5, 0, -12.3]} rotY={0.2} variant="chem" />
      <ContrabandCrate3D p={[6.2, 0, -12.3]} rotY={-0.22} variant="tarp" />
      <TrashBagCluster3D p={[0.4, 0, -12.35]} />
    </group>
  );
});
export const CompactCompoundShell3D = memo(function CompactCompoundShell3D({
  minX,
  maxX,
  minZ,
  maxZ,
  pilasters,
  isNight,
  isLit,
  variant = "syndicate",
  tier = 1,
  accentColor = "#f59e0b",
}: {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  pilasters: [number, number][];
  isNight: boolean;
  isLit: boolean;
  variant?: "syndicate" | "dating";
  tier?: number;
  accentColor?: string;
}) {
  const zincTex = useMemo(() => getCorrugatedZincTex(), []);
  const t = Math.max(1, Math.min(8, Math.round(tier || 1)));
  const isRising = t >= 3;
  const isLuxury = t >= 5;
  const isExotic = t >= 7;

  const slabColor = isExotic
    ? isNight ? "#121720" : "#1f2937"
    : isLuxury
      ? isNight ? "#1b1d24" : "#2d313a"
      : isRising
        ? variant === "dating" ? (isNight ? "#26232c" : "#3a3542") : (isNight ? "#212529" : "#374151")
        : variant === "dating" ? (isNight ? "#262228" : "#363035") : (isNight ? "#222321" : "#302f2b");

  const trimColor = isExotic
    ? "#eab308"
    : isLuxury
      ? "#b48a3e"
      : isRising
        ? "#64748b"
        : variant === "dating" ? "#5c4a55" : "#4e4940";

  const pilasterColor = isExotic
    ? "#ece6da"
    : isLuxury
      ? "#2b303a"
      : isRising
        ? "#6b7280"
        : variant === "dating" ? "#63555e" : "#5a544a";

  const capColor = isExotic || isLuxury ? "#eab308" : isRising ? "#cbd5e1" : (variant === "dating" ? "#3b2c35" : "#322e2a");
  const plinthMat = useMemo(
    () => stdMat(slabColor, isExotic ? 0.32 : isLuxury ? 0.48 : 0.9, isExotic ? 0.22 : isLuxury ? 0.14 : 0.04),
    [slabColor, isExotic, isLuxury]
  );

  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const padX = isExotic ? 4.4 : isLuxury ? 3.8 : variant === "dating" ? 2.6 : 3.2;
  const padZ = isExotic ? 4.2 : isLuxury ? 3.6 : variant === "dating" ? 2.6 : 3.0;
  const bulbIntensity = isNight ? 2.4 : isLit ? 1.55 : 0.75;
  const bulbCount = Math.max(4, Math.round(spanX / (isLuxury ? 2.2 : 2.6)));
  const rafterCount = Math.max(3, Math.round(spanX / 3.8));
  const ledGlow = isNight ? 2.1 : 1.05;

  return (
    <group>
      {/* Main plinth terrace — progressively wider & sleeker by tier */}
      <mesh position={[cx, -0.04, cz]} material={plinthMat} castShadow receiveShadow>
        <boxGeometry args={[spanX + padX, 0.12, spanZ + padZ]} />
      </mesh>
      <Part
        p={[cx, 0.01, cz]}
        s={[spanX + padX + 0.22, 0.04, spanZ + padZ + 0.22]}
        c={trimColor}
        metal={isLuxury ? 0.85 : isRising ? 0.35 : 0.08}
        rough={isLuxury ? 0.24 : 0.75}
        castShadow={false}
      />

      {/* Stepped outer terrace & glowing LED border for Tier 5+ */}
      {isLuxury && (
        <group>
          <Part
            p={[cx, -0.11, cz]}
            s={[spanX + padX + 0.9, 0.08, spanZ + padZ + 0.9]}
            c={isExotic ? "#e7dfd0" : "#334155"}
            rough={isExotic ? 0.28 : 0.52}
            metal={isExotic ? 0.12 : 0.2}
          />
          <Part p={[cx, 0.035, cz + (spanZ + padZ) * 0.5]} s={[spanX + padX, 0.04, 0.08]} c={accentColor} emissive={accentColor} ei={ledGlow} castShadow={false} />
          <Part p={[cx, 0.035, cz - (spanZ + padZ) * 0.5]} s={[spanX + padX, 0.04, 0.08]} c={accentColor} emissive={accentColor} ei={ledGlow} castShadow={false} />
          <Part p={[cx - (spanX + padX) * 0.5, 0.035, cz]} s={[0.08, 0.04, spanZ + padZ]} c={accentColor} emissive={accentColor} ei={ledGlow} castShadow={false} />
          <Part p={[cx + (spanX + padX) * 0.5, 0.035, cz]} s={[0.08, 0.04, spanZ + padZ]} c={accentColor} emissive={accentColor} ei={ledGlow} castShadow={false} />
        </group>
      )}

      {/* Structural pilasters — escalate into gilded columns with beacon lanterns */}
      {pilasters.map(([px, pz], idx) => (
        <group key={idx} position={[px, 0, pz]}>
          <Part
            p={[0, isExotic ? 1.48 : 1.32, 0]}
            s={[isExotic ? 0.46 : 0.4, isExotic ? 2.96 : 2.64, isExotic ? 0.46 : 0.4]}
            c={pilasterColor}
            rough={isExotic ? 0.24 : isLuxury ? 0.36 : 0.88}
            metal={isLuxury ? 0.28 : 0.04}
          />
          {isRising && (
            <Part p={[0, 0.22, 0]} s={[0.54, 0.36, 0.54]} c={capColor} metal={isLuxury ? 0.88 : 0.35} rough={isLuxury ? 0.22 : 0.55} />
          )}
          <Part
            p={[0, isExotic ? 3.0 : 2.68, 0]}
            s={[isExotic ? 0.62 : 0.5, isExotic ? 0.16 : 0.1, isExotic ? 0.62 : 0.5]}
            c={capColor}
            metal={isLuxury ? 0.92 : 0.3}
            rough={isLuxury ? 0.18 : 0.72}
            castShadow={false}
          />
          {isLuxury && (
            <Part p={[0, 1.32, 0]} s={[0.48, 0.07, 0.48]} c={accentColor} emissive={accentColor} ei={ledGlow * 0.7} castShadow={false} />
          )}
          {isExotic && (
            <group position={[0, 3.24, 0]}>
              <mesh>
                <octahedronGeometry args={[0.17, 0]} />
                <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={ledGlow * 1.05} metalness={0.85} roughness={0.14} />
              </mesh>
              <Part p={[0, -0.14, 0]} s={[0.26, 0.06, 0.26]} c="#eab308" metal={0.95} rough={0.18} />
            </group>
          )}
        </group>
      ))}

      {/* North Canopy / Awning: corrugated zinc (T1-2) → steel fascia (T3-4) → glass & gold marquee (T5-6) → grand golden pergola (T7-8) */}
      <group position={[cx, isExotic ? 3.16 : 2.86, minZ - 0.15]}>
        {isLuxury ? (
          <>
            <mesh rotation={[-0.1, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[spanX + (isExotic ? 1.4 : 0.9), 0.12, isExotic ? 2.1 : 1.75]} />
              <meshStandardMaterial color={isExotic ? "#0f172a" : "#1e293b"} roughness={0.22} metalness={0.82} />
            </mesh>
            <mesh position={[0, 0.09, 0.04]} rotation={[-0.1, 0, 0]}>
              <boxGeometry args={[spanX + (isExotic ? 1.1 : 0.6), 0.05, isExotic ? 1.65 : 1.28]} />
              <meshStandardMaterial color="#7dd3fc" emissive="#0ea5e9" emissiveIntensity={isNight ? 0.65 : 0.2} roughness={0.12} metalness={0.18} transparent opacity={0.62} />
            </mesh>
            <Part p={[0, 0.01, isExotic ? 1.02 : 0.86]} s={[spanX + (isExotic ? 1.42 : 0.92), 0.1, 0.12]} c="#eab308" metal={0.95} rough={0.16} />
            <Part p={[0, -0.05, isExotic ? 1.02 : 0.86]} s={[spanX + (isExotic ? 1.2 : 0.72), 0.04, 0.06]} c={accentColor} emissive={accentColor} ei={ledGlow} castShadow={false} />
            {Array.from({ length: Math.max(4, rafterCount + (isExotic ? 3 : 1)) }).map((_, ri, arr) => {
              const frac = arr.length === 1 ? 0.5 : ri / (arr.length - 1);
              const rx = -spanX * 0.48 + spanX * 0.96 * frac;
              return <Part key={ri} p={[rx, -0.08, 0.08]} s={[0.09, 0.12, isExotic ? 2.05 : 1.7]} r={[-0.1, 0, 0]} c="#eab308" metal={0.92} rough={0.2} />;
            })}
          </>
        ) : isRising ? (
          <>
            <mesh rotation={[-0.18, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[spanX + 0.75, 0.1, 1.62]} />
              <meshStandardMaterial color={variant === "dating" ? "#4a3b52" : "#334155"} roughness={0.44} metalness={0.58} />
            </mesh>
            <Part p={[0, -0.08, 0.78]} s={[spanX + 0.78, 0.08, 0.1]} c={accentColor} metal={0.5} rough={0.35} />
            {Array.from({ length: rafterCount }).map((_, ri) => {
              const frac = rafterCount === 1 ? 0.5 : ri / (rafterCount - 1);
              const rx = -spanX * 0.44 + spanX * 0.88 * frac;
              return <Part key={ri} p={[rx, -0.1, 0.1]} s={[0.1, 0.14, 1.56]} r={[-0.18, 0, 0]} c="#94a3b8" metal={0.7} rough={0.34} />;
            })}
          </>
        ) : (
          <>
            <mesh rotation={[-0.22, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[spanX + 0.6, 0.08, 1.55]} />
              <meshStandardMaterial map={zincTex} color={variant === "dating" ? "#7e6872" : "#8c7b6a"} roughness={0.72} metalness={0.32} />
            </mesh>
            {Array.from({ length: rafterCount }).map((_, ri) => {
              const frac = rafterCount === 1 ? 0.5 : ri / (rafterCount - 1);
              const rx = -spanX * 0.44 + spanX * 0.88 * frac;
              return (<Part key={ri} p={[rx, -0.1, 0.1]} s={[0.12, 0.14, 1.52]} r={[-0.22, 0, 0]} c="#3f2a1a" rough={0.88} />);
            })}
          </>
        )}
      </group>

      {/* Overhead string lights (upgrade to glowing chandelier rail on Tier 5+) */}
      <group>
        <Part
          p={[cx, isExotic ? 3.02 : 2.74, cz]}
          s={[Math.max(4, spanX - 0.8), isLuxury ? 0.045 : 0.024, isLuxury ? 0.045 : 0.024]}
          c={isLuxury ? "#eab308" : "#18181b"}
          metal={isLuxury ? 0.92 : 0.1}
          rough={isLuxury ? 0.2 : 0.8}
          castShadow={false}
        />
        {Array.from({ length: bulbCount }).map((_, bi) => {
          const frac = (bi + 0.5) / bulbCount;
          const bx = minX + 0.5 + (spanX - 1.0) * frac;
          const sag = isLuxury ? 0.04 : Math.sin(frac * Math.PI) * 0.12;
          const isWarm = bi % 2 === 0;
          const bulbCol = isExotic ? "#fef9c3" : isLuxury ? (isWarm ? "#fef08a" : "#e0f2fe") : variant === "dating" ? (isWarm ? "#fbcfe8" : "#fde68a") : (isWarm ? "#fde68a" : "#fed7aa");
          const emCol = isExotic ? "#facc15" : isLuxury ? (isWarm ? "#f59e0b" : accentColor) : variant === "dating" ? (isWarm ? "#f472b6" : "#f59e0b") : (isWarm ? "#f59e0b" : "#fb923c");
          return (
            <group key={bi} position={[bx, (isExotic ? 2.94 : 2.66) - sag, cz]}>
              {isLuxury && (
                <Part p={[0, 0.1, 0]} s={[0.04, 0.14, 0.04]} c="#eab308" metal={0.95} rough={0.18} castShadow={false} />
              )}
              <mesh>
                {isExotic ? <octahedronGeometry args={[0.11, 0]} /> : <sphereGeometry args={[isLuxury ? 0.092 : 0.072, 8, 8]} />}
                <meshStandardMaterial color={bulbCol} emissive={emCol} emissiveIntensity={bulbIntensity} roughness={0.18} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Exterior grounds dressing escalates with Tier! */}
      {isExotic ? (
        <group>
          {/* Twin grand marble infinity fountains flanking the front entrance */}
          {[minX - 1.15, maxX + 1.15].map((fx, fi) => (
            <group key={`fnt_${fi}`} position={[fx, 0, maxZ + 0.55]}>
              <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.92, 1.05, 0.44, 16]} />
                <meshStandardMaterial color="#ece6da" roughness={0.22} metalness={0.1} />
              </mesh>
              <mesh position={[0, 0.42, 0]}>
                <cylinderGeometry args={[0.78, 0.78, 0.1, 16]} />
                <meshStandardMaterial color="#06b6d4" emissive="#0891b2" emissiveIntensity={isNight ? 0.95 : 0.35} roughness={0.12} metalness={0.15} />
              </mesh>
              <mesh position={[0, 0.72, 0]} castShadow>
                <cylinderGeometry args={[0.26, 0.36, 0.56, 12]} />
                <meshStandardMaterial color="#eab308" metalness={0.94} roughness={0.16} />
              </mesh>
              <mesh position={[0, 1.05, 0]}>
                <cylinderGeometry args={[0.42, 0.18, 0.16, 12]} />
                <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={isNight ? 1.1 : 0.35} metalness={0.9} roughness={0.15} />
              </mesh>
            </group>
          ))}
          {/* Twin gilded obelisk beacons guarding the north rear corners */}
          {[minX - 1.1, maxX + 1.1].map((ox, oi) => (
            <group key={`ob_${oi}`} position={[ox, 0, minZ + 0.9]}>
              <Part p={[0, 0.2, 0]} s={[0.78, 0.4, 0.78]} c="#1e293b" metal={0.65} rough={0.3} />
              <Part p={[0, 1.05, 0]} s={[0.46, 1.35, 0.46]} c="#eab308" metal={0.95} rough={0.16} />
              <mesh position={[0, 1.98, 0]}>
                <coneGeometry args={[0.32, 0.58, 4]} />
                <meshStandardMaterial color="#fef08a" emissive={accentColor} emissiveIntensity={ledGlow * 0.9} metalness={0.92} roughness={0.14} />
              </mesh>
            </group>
          ))}
          {/* Resort courtyard palms along both sides */}
          {[
            [minX - 1.25, cz - 0.6],
            [maxX + 1.25, cz - 0.6],
            [minX - 1.25, cz + 1.8],
            [maxX + 1.25, cz + 1.8],
          ].map(([px, pz], pi) => (
            <group key={`epalm_${pi}`} position={[px, 0, pz]}>
              <mesh position={[0, 0.28, 0]} castShadow>
                <cylinderGeometry args={[0.42, 0.34, 0.56, 12]} />
                <meshStandardMaterial color="#ece6da" roughness={0.25} metalness={0.08} />
              </mesh>
              <mesh position={[0, 1.05, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.14, 1.25, 8]} />
                <meshStandardMaterial color="#78350f" roughness={0.85} />
              </mesh>
              <mesh position={[0, 1.72, 0]} scale={[0.56, 0.52, 0.56]} geometry={SMOOTH_CANOPY_GEO} castShadow>
                <meshStandardMaterial color="#15803d" roughness={0.64} />
              </mesh>
              <mesh position={[0.24, 1.88, 0.16]}>
                <sphereGeometry args={[0.1, 8, 8]} />
                <meshStandardMaterial color="#fde047" emissive={accentColor} emissiveIntensity={isNight ? 0.9 : 0.2} />
              </mesh>
            </group>
          ))}
          {/* Grand VIP entry carpet runner */}
          <Part p={[cx, 0.032, maxZ + 0.95]} s={[2.6, 0.03, 1.9]} c="#9f1239" rough={0.82} castShadow={false} />
          <Part p={[cx, 0.038, maxZ + 0.95]} s={[2.8, 0.02, 0.12]} c="#eab308" metal={0.9} rough={0.22} castShadow={false} />
        </group>
      ) : isLuxury ? (
        <group>
          {/* Twin marble & gold planters + brass entry bollards */}
          {[minX - 0.95, maxX + 0.95].map((px, idx) => (
            <group key={`lpl_${idx}`} position={[px, 0, maxZ + 0.55]}>
              <Part p={[0, 0.32, 0]} s={[0.78, 0.64, 0.78]} c="#1e293b" metal={0.4} rough={0.35} />
              <Part p={[0, 0.66, 0]} s={[0.84, 0.08, 0.84]} c="#eab308" metal={0.92} rough={0.2} />
              <mesh position={[0, 1.12, 0]} scale={[0.48, 0.44, 0.48]} geometry={SMOOTH_CANOPY_GEO} castShadow>
                <meshStandardMaterial color="#166534" roughness={0.68} />
              </mesh>
              <mesh position={[0.18, 1.28, 0.12]}>
                <sphereGeometry args={[0.1, 8, 8]} />
                <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={isNight ? 0.9 : 0.25} />
              </mesh>
            </group>
          ))}
          {[minX - 0.95, maxX + 0.95].map((bx, idx) => (
            <group key={`lbl_${idx}`} position={[bx, 0, minZ + 1.1]}>
              <mesh position={[0, 0.52, 0]} castShadow>
                <cylinderGeometry args={[0.12, 0.16, 1.04, 10]} />
                <meshStandardMaterial color="#eab308" metalness={0.94} roughness={0.2} />
              </mesh>
              <mesh position={[0, 1.1, 0]}>
                <sphereGeometry args={[0.13, 10, 10]} />
                <meshStandardMaterial color="#fef08a" emissive={accentColor} emissiveIntensity={ledGlow * 0.8} roughness={0.18} />
              </mesh>
            </group>
          ))}
          <Part p={[cx, 0.03, maxZ + 0.75]} s={[2.1, 0.025, 1.5]} c="#7f1d1d" rough={0.85} castShadow={false} />
        </group>
      ) : isRising ? (
        <group>
          {[minX - 0.85, maxX + 0.85].map((px, idx) => (
            <group key={`rpl_${idx}`} position={[px, 0, maxZ + 0.55]}>
              <Part p={[0, 0.3, 0]} s={[0.66, 0.6, 0.66]} c="#475569" rough={0.55} metal={0.25} />
              <Part p={[0, 0.62, 0]} s={[0.56, 0.08, 0.56]} c="#3f2a1d" rough={0.92} />
              <mesh position={[0, 1.0, 0]} scale={[0.42, 0.39, 0.42]} geometry={SMOOTH_CANOPY_GEO} castShadow>
                <meshStandardMaterial color="#15803d" roughness={0.76} />
              </mesh>
            </group>
          ))}
          {[cx - 1.35, cx + 1.35].map((bx, idx) => (
            <group key={`rbol_${idx}`} position={[bx, 0, maxZ + 0.75]}>
              <mesh position={[0, 0.34, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.11, 0.68, 8]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.7, 0]}>
                <sphereGeometry args={[0.09, 8, 8]} />
                <meshStandardMaterial color="#fde68a" emissive={accentColor} emissiveIntensity={isNight ? 0.95 : 0.25} />
              </mesh>
            </group>
          ))}
        </group>
      ) : variant === "syndicate" ? (
        <>
          <OilDrum3D p={[minX - 1.1, 0, minZ + 1.4]} burning />
          <ContrabandCrate3D p={[maxX + 1.15, 0, minZ + 1.5]} rotY={-0.25} variant="weapons" />
          <TireStack3D p={[minX - 1.1, 0, maxZ - 1.2]} count={3} />
          <OilDrum3D p={[maxX + 1.05, 0, maxZ - 1.5]} rusted={false} color="#2c444d" />
          <Jerrycan3D p={[minX - 1.15, 0, cz]} color="#eab308" />
          <TrashBagCluster3D p={[maxX + 0.9, 0, cz - 0.5]} />
        </>
      ) : (
        <>
          {[[minX - 0.75, maxZ + 0.55], [maxX + 0.75, maxZ + 0.55],].map(([px, pz], idx) => (
            <group key={idx} position={[px, 0, pz]}>
              <Part p={[0, 0.28, 0]} s={[0.62, 0.56, 0.62]} c="#7c4a3a" rough={0.85} />
              <Part p={[0, 0.58, 0]} s={[0.52, 0.08, 0.52]} c="#3f2a1d" rough={0.95} />
              <mesh position={[0, 0.92, 0]} scale={[0.38, 0.35, 0.38]} geometry={SMOOTH_CANOPY_GEO} castShadow><meshStandardMaterial color="#15803d" roughness={0.82} /></mesh>
              <mesh position={[0.16, 1.08, 0.12]}><sphereGeometry args={[0.09, 8, 8]} /><meshStandardMaterial color="#f472b6" emissive="#ec4899" emissiveIntensity={0.45} /></mesh>
            </group>
          ))}
        </>
      )}
    </group>
  );
});
export {Jerrycan3D, OilDrum3D, TrashBagCluster3D, TireStack3D, MilkCrate3D, GhanaMustGoBag3D, PlasticChair3D, CardboardStack3D, ContrabandCrate3D, BlackMarketStash3D, AnimatedDieselGenset3D,};
