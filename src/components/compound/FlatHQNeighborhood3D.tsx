import React, { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import VoxelPerson from "../three/VoxelPerson";
import { deterministicLook, voxelLook } from "../three/characterMesh";
import { CanopyTree } from "../three/cityAssets";
import { CompoundAAANatureProps } from "../three/UniversalAAASceneKit";
import { useMapPerfProfile } from "../three/pixel";
import {
  EmpireACUnit3D,
  EmpireNeonSign3D,
  EmpireRoofPolytank3D,
  EmpireVehicle3D,
  Part,
  RoundedPart,
  StaticMatrixFreezer,
  stdMat,
} from "./EmpireBuilding3DKit";
import {
  BOLLARD_LATHE_GEO,
  CURVED_AWNING_GEO,
  HYDRANT_LATHE_GEO,
  PALM_FROND_ARCH_GEO,
  PLANTER_RING_LATHE_GEO,
  SAGGING_WIRE_GEO,
  SATELLITE_DISH_LATHE_GEO,
  SMOOTH_CANOPY_GEO,
  STREET_PALM_TRUNK_GEO,
  STREETLAMP_ARM_GEO,
  STREETLAMP_HOOD_GEO,
  TRAFFIC_ARM_GEO,
} from "./CurvedGeometryKit";
const _nbDsMatCache = new Map<string, THREE.MeshStandardMaterial>();
function nbDoubleMat(color: string, roughness = 0.76, metalness = 0.04): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}`;
  let m = _nbDsMatCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
    _nbDsMatCache.set(key, m);
  }
  return m;
}
function makeRoadAsphaltTex(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#23272c";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 8500; i++) {
    const x = (i * 137 + ((i >> 3) * 29)) % size;
    const y = (i * 251 + ((i >> 4) * 53)) % size;
    ctx.fillStyle = i % 5 === 0 ? "rgba(210,218,228,0.065)" : i % 3 === 0 ? "rgba(120,126,134,0.07)" : "rgba(8,10,12,0.22)";
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = "rgba(18,20,24,0.28)";
  ctx.fillRect(64, 44, 110, 88);
  ctx.fillRect(320, 340, 128, 96);
  ctx.strokeStyle = "rgba(10,11,13,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, 110);
  ctx.lineTo(95, 132);
  ctx.lineTo(148, 118);
  ctx.moveTo(290, 390);
  ctx.lineTo(355, 412);
  ctx.lineTo(425, 398);
  ctx.stroke();
  const drawTrack = (cy: number) => {
    const g = ctx.createLinearGradient(0, cy - 36, 0, cy + 36);
    g.addColorStop(0, "rgba(12,14,17,0)");
    g.addColorStop(0.5, "rgba(12,14,17,0.32)");
    g.addColorStop(1, "rgba(12,14,17,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, cy - 36, size, 72);
  };
  drawTrack(108);
  drawTrack(178);
  drawTrack(334);
  drawTrack(404);
  const topGutter = ctx.createLinearGradient(0, 0, 0, 28);
  topGutter.addColorStop(0, "rgba(10,10,10,0.62)");
  topGutter.addColorStop(1, "rgba(10,10,10,0)");
  ctx.fillStyle = topGutter;
  ctx.fillRect(0, 0, size, 28);
  const botGutter = ctx.createLinearGradient(0, size - 28, 0, size);
  botGutter.addColorStop(0, "rgba(10,10,10,0)");
  botGutter.addColorStop(1, "rgba(10,10,10,0.62)");
  ctx.fillStyle = botGutter;
  ctx.fillRect(0, size - 28, size, 28);
  ctx.fillStyle = "rgba(226,232,240,0.52)";
  ctx.fillRect(0, 22, size, 7);
  ctx.fillRect(0, size - 29, size, 7);
  ctx.fillStyle = "#dfa322";
  ctx.fillRect(28, 250, 148, 12);
  ctx.fillRect(284, 250, 148, 12);
  ctx.fillStyle = "rgba(35,39,44,0.22)";
  for (let s = 0; s < 140; s++) {ctx.fillRect((s * 97) % size, 249 + (s % 13), 3, 2);}
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
function makeRoadRoughnessTex(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#d8d8d8";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#a8a8a8";
  ctx.fillRect(0, 44, size, 48);
  ctx.fillRect(0, 164, size, 48);
  for (let i = 0; i < 2200; i++) {ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.12)" : "rgba(70,70,70,0.16)"; ctx.fillRect((i * 71) % size, (i * 119) % size, 3, 3);}
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
function makeIntersectionAsphaltTex(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#23272c";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 7500; i++) {
    const x = (i * 131 + ((i >> 3) * 37)) % size;
    const y = (i * 239 + ((i >> 4) * 41)) % size;
    ctx.fillStyle = i % 5 === 0 ? "rgba(210,218,228,0.06)" : i % 3 === 0 ? "rgba(118,124,132,0.07)" : "rgba(8,10,12,0.22)";
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = "rgba(11,13,16,0.26)";
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.arc(0, 0, 145, 0, Math.PI * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(size, 0, 145, Math.PI * 0.5, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(size, size, 145, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, size, 145, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(223,163,34,0.28)";
  ctx.lineWidth = 6;
  ctx.strokeRect(58, 58, size - 116, size - 116);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(58, 58);
  ctx.lineTo(size - 58, size - 58);
  ctx.moveTo(size - 58, 58);
  ctx.lineTo(58, size - 58);
  ctx.stroke();
  ctx.fillStyle = "#181c20";
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3f464e";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = "#2d333a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, 16, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
function makeSidewalkTex(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#5a5750";
  ctx.fillRect(0, 0, size, size);
  const tile = 64;
  for (let gx = 0; gx < size; gx += tile) {
    for (let gy = 0; gy < size; gy += tile) {
      const h = ((gx * 37 + gy * 91) % 23) - 11;
      ctx.fillStyle = `rgba(${115 + h * 2},${110 + h * 2},${102 + h * 2},0.16)`;
      ctx.fillRect(gx + 2, gy + 2, tile - 4, tile - 4);
    }
  }
  for (let i = 0; i < 6000; i++) {ctx.fillStyle = i % 4 === 0 ? "rgba(205,196,176,0.075)" : "rgba(16,14,12,0.18)"; ctx.fillRect((i * 97) % size, (i * 181) % size, 3, 2);}
  ctx.fillStyle = "rgba(18,16,14,0.22)";
  ctx.beginPath();
  ctx.ellipse(150, 190, 56, 36, 0.3, 0, Math.PI * 2);
  ctx.ellipse(380, 360, 52, 34, -0.25, 0, Math.PI * 2);
  ctx.fill();
  for (let g = 0; g < size; g += tile) {
    ctx.strokeStyle = "rgba(18,16,14,0.52)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, size);
    ctx.moveTo(0, g);
    ctx.lineTo(size, g);
    ctx.stroke();
    ctx.strokeStyle = "rgba(218,210,196,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(g + 2, 0);
    ctx.lineTo(g + 2, size);
    ctx.moveTo(0, g + 2);
    ctx.lineTo(size, g + 2);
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
function makeTerrainDirtTex(isNight: boolean): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = isNight ? "#161a19" : "#3a3830";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2800; i++) {ctx.fillStyle = i % 3 === 0 ? "rgba(134,112,82,0.1)" : "rgba(10,12,11,0.18)"; ctx.fillRect((i * 83) % size, (i * 149) % size, 4, 3);}
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
function makeWallPlasterTex(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#e4e1db";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(45,40,35,0.12)";
  ctx.lineWidth = 2;
  for (let y = 0; y < size; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < size; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 5200; i++) {ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.08)" : "rgba(40,36,30,0.09)"; ctx.fillRect((i * 107) % size, (i * 173) % size, 4, 3);}
  for (let s = 0; s < 26; s++) {
    const sx = (s * 67 + 19) % size;
    const sw = 6 + (s % 12);
    const sh = 90 + (s * 31) % 220;
    const g = ctx.createLinearGradient(0, 0, 0, sh);
    g.addColorStop(0, "rgba(35,30,25,0.22)");
    g.addColorStop(1, "rgba(35,30,25,0)");
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, sw, sh);
  }
  const bot = ctx.createLinearGradient(0, size - 95, 0, size);
  bot.addColorStop(0, "rgba(32,28,24,0)");
  bot.addColorStop(1, "rgba(32,28,24,0.34)");
  ctx.fillStyle = bot;
  ctx.fillRect(0, size - 95, size, 95);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
function makeZincRoofTex(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#d2d2d2";
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 12) {
    const g = ctx.createLinearGradient(x, 0, x + 12, 0);
    g.addColorStop(0, "rgba(30,30,30,0.38)");
    g.addColorStop(0.45, "rgba(255,255,255,0.25)");
    g.addColorStop(1, "rgba(25,25,25,0.35)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 12, size);
  }
  ctx.fillStyle = "rgba(20,20,20,0.35)";
  ctx.fillRect(0, 84, size, 3);
  ctx.fillRect(0, 172, size, 3);
  for (let i = 0; i < 650; i++) {ctx.fillStyle = "rgba(110,60,30,0.14)"; ctx.fillRect((i * 73) % size, (i * 127) % size, 5, 3);}
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
function makeRadialGlowTex(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,235,175,0.95)");
  g.addColorStop(0.32, "rgba(245,168,48,0.52)");
  g.addColorStop(0.7, "rgba(234,118,22,0.15)");
  g.addColorStop(1, "rgba(234,118,22,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
function makeContactShadowTex(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(0,0,0,0.68)");
  g.addColorStop(0.55, "rgba(0,0,0,0.34)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}
function makeHeadlightConeTex(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, "rgba(254,249,195,0.62)");
  g.addColorStop(0.45, "rgba(253,230,138,0.24)");
  g.addColorStop(1, "rgba(253,230,138,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.32);
  ctx.lineTo(w, h * 0.04);
  ctx.lineTo(w, h * 0.96);
  ctx.lineTo(0, h * 0.68);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
interface NeighborhoodTexBundle {
  roadCenterH: THREE.CanvasTexture;
  roadStubH: THREE.CanvasTexture;
  roadCenterV: THREE.CanvasTexture;
  roadStubV: THREE.CanvasTexture;
  roadRoughH: THREE.CanvasTexture;
  roadRoughV: THREE.CanvasTexture;
  intersectionTex: THREE.CanvasTexture;
  sidewalkTex: THREE.CanvasTexture;
  wallTex: THREE.CanvasTexture;
  roofTex: THREE.CanvasTexture;
  glowTex: THREE.CanvasTexture;
  shadowTex: THREE.CanvasTexture;
  headlightTex: THREE.CanvasTexture;
}
let _cachedNeighborhoodTex: NeighborhoodTexBundle | null = null;
function getNeighborhoodTextures(): NeighborhoodTexBundle {
  if (_cachedNeighborhoodTex) return _cachedNeighborhoodTex;
  const roadCenterH = makeRoadAsphaltTex();
  roadCenterH.repeat.set(6.5, 1);
  const roadStubH = makeRoadAsphaltTex();
  roadStubH.repeat.set(2.4, 1);
  const roadCenterV = makeRoadAsphaltTex();
  roadCenterV.repeat.set(5.4, 1);
  const roadStubV = makeRoadAsphaltTex();
  roadStubV.repeat.set(2.3, 1);
  const roadRoughH = makeRoadRoughnessTex();
  roadRoughH.repeat.set(6.5, 1);
  const roadRoughV = makeRoadRoughnessTex();
  roadRoughV.repeat.set(5.4, 1);
  const intersectionTex = makeIntersectionAsphaltTex();
  const sidewalkTex = makeSidewalkTex();
  sidewalkTex.repeat.set(9, 9);
  const wallTex = makeWallPlasterTex();
  const roofTex = makeZincRoofTex();
  const glowTex = makeRadialGlowTex();
  const shadowTex = makeContactShadowTex();
  const headlightTex = makeHeadlightConeTex();
  _cachedNeighborhoodTex = {
    roadCenterH,
    roadStubH,
    roadCenterV,
    roadStubV,
    roadRoughH,
    roadRoughV,
    intersectionTex,
    sidewalkTex,
    wallTex,
    roofTex,
    glowTex,
    shadowTex,
    headlightTex,
  };
  return _cachedNeighborhoodTex;
}
const _cachedTerrainTex: Partial<Record<"day" | "night", THREE.CanvasTexture>> = {};
function getCachedTerrainDirtTex(isNight: boolean): THREE.CanvasTexture {
  const key = isNight ? "night" : "day";
  if (!_cachedTerrainTex[key]) _cachedTerrainTex[key] = makeTerrainDirtTex(isNight);
  return _cachedTerrainTex[key]!;
}
type SignalColor = "green" | "yellow" | "red";
interface TrafficSignalState {
  cycleT: number;
  hSignal: SignalColor;
  vSignal: SignalColor;
}
interface SharedSignalMaterials {
  hRed: THREE.MeshStandardMaterial;
  hYel: THREE.MeshStandardMaterial;
  hGrn: THREE.MeshStandardMaterial;
  vRed: THREE.MeshStandardMaterial;
  vYel: THREE.MeshStandardMaterial;
  vGrn: THREE.MeshStandardMaterial;
}
let _sharedSignalMats: SharedSignalMaterials | null = null;
function getSharedSignalMats(): SharedSignalMaterials {
  if (_sharedSignalMats) return _sharedSignalMats;
  const mk = (hex: string) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.1,
      roughness: 0.3,
      toneMapped: false,
    });
  _sharedSignalMats = {
    hRed: mk("#ef4444"),
    hYel: mk("#facc15"),
    hGrn: mk("#22c55e"),
    vRed: mk("#ef4444"),
    vYel: mk("#facc15"),
    vGrn: mk("#22c55e"),
  };
  return _sharedSignalMats;
}
const SHARED_LAMP_CIRCLE_GEO = new THREE.CircleGeometry(0.11, 10);
const SHARED_LAMP_BACK_GEO = new THREE.CircleGeometry(0.09, 8);
const SHARED_UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const _instDummy = new THREE.Object3D();
const CYCLE_LEN = 18.0;
function computeSignalState(cycleT: number): { h: SignalColor; v: SignalColor } {
  const t = ((cycleT % CYCLE_LEN) + CYCLE_LEN) % CYCLE_LEN;
  if (t < 6.5) return { h: "green", v: "red" };
  if (t < 8.0) return { h: "yellow", v: "red" };
  if (t < 9.0) return { h: "red", v: "red" };
  if (t < 15.5) return { h: "red", v: "green" };
  if (t < 17.0) return { h: "red", v: "yellow" };
  return { h: "red", v: "red" };
}
interface NeighborBuildingDef {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  wallColor: string;
  roofColor: string;
  rotY?: number;
  sign?: string;
  signAccent?: string;
  awningColor?: string;
  hasPolytank?: boolean;
  hasAC?: boolean;
  hasBalcony?: boolean;
  hasDish?: boolean;
  isContainer?: boolean;
}
const NEIGHBOR_BUILDINGS: NeighborBuildingDef[] = [
  {id: "nb_n1", x: -17.5, z: -27.2, w: 7.4, d: 6.2, h: 6.8, wallColor: "#a28a70", roofColor: "#6d4832", sign: "OBUASI SPARES", signAccent: "#f59e0b", awningColor: "#b91c1c", hasPolytank: true, hasBalcony: true,},
  {id: "nb_n2", x: -8.5, z: -27.5, w: 8.2, d: 6.8, h: 8.4, wallColor: "#8b928a", roofColor: "#50565a", sign: "BLOCK 4 FLATS", signAccent: "#38bdf8", hasPolytank: true, hasAC: true, hasBalcony: true, hasDish: true,},
  {id: "nb_n3", x: 1.5, z: -27.2, w: 8.8, d: 6.4, h: 7.2, wallColor: "#b39070", roofColor: "#7a4e35", sign: "KUMASI CHOP BAR", signAccent: "#facc15", awningColor: "#15803d", hasAC: true, hasBalcony: true,},
  {id: "nb_n4", x: 11.4, z: -27.4, w: 7.6, d: 6.6, h: 8.8, wallColor: "#7e8b90", roofColor: "#485258", sign: "MOMO & AIRTIME", signAccent: "#eab308", awningColor: "#eab308", hasPolytank: true, hasDish: true,},
  {id: "nb_n5", x: 20.0, z: -26.8, w: 6.2, d: 5.8, h: 5.4, wallColor: "#9c7c68", roofColor: "#634c3d", awningColor: "#1d4ed8", hasAC: true,},
  {id: "nb_nw_corner", x: -29.8, z: -26.5, w: 7.2, d: 6.4, h: 6.4, wallColor: "#8f8274", roofColor: "#5a4638", hasPolytank: true, hasDish: true,},
  {id: "nb_ne_corner", x: 29.8, z: -26.5, w: 7.0, d: 6.2, h: 6.0, wallColor: "#918b7e", roofColor: "#634e3e", hasAC: true,},
  {
    id: "nb_w1",
    x: -29.8,
    z: -13.2,
    w: 6.8,
    d: 7.4,
    h: 6.2,
    wallColor: "#a48c72",
    roofColor: "#6c4b35",
    rotY: Math.PI / 2,
    sign: "BARBER SALON",
    signAccent: "#ef4444",
    awningColor: "#1d4ed8",
    hasAC: true,
    hasBalcony: true,
  },
  {id: "nb_w2", x: -29.2, z: -4.2, w: 5.4, d: 3.0, h: 2.9, wallColor: "#1d4ed8", roofColor: "#1e3a8a", rotY: Math.PI / 2, isContainer: true, awningColor: "#facc15",},
  {
    id: "nb_w3",
    x: -30.0,
    z: 3.4,
    w: 7.2,
    d: 7.6,
    h: 6.8,
    wallColor: "#848e88",
    roofColor: "#5c4839",
    rotY: Math.PI / 2,
    sign: "COLD STORE",
    signAccent: "#38bdf8",
    awningColor: "#0284c7",
    hasPolytank: true,
    hasDish: true,
  },
  {id: "nb_w4", x: -29.6, z: 12.6, w: 6.4, d: 6.4, h: 4.8, wallColor: "#9d7d62", roofColor: "#674631", rotY: Math.PI / 2, awningColor: "#dc2626", hasAC: true,},
  {id: "nb_e1", x: 29.8, z: -12.5, w: 6.4, d: 7.2, h: 5.0, wallColor: "#9b8d7a", roofColor: "#644c3c", rotY: -Math.PI / 2, sign: "PROVISIONS", signAccent: "#22c55e", awningColor: "#16a34a", hasDish: true,},
  {id: "nb_e2", x: 29.0, z: -3.5, w: 5.2, d: 2.8, h: 2.8, wallColor: "#b45309", roofColor: "#78350f", rotY: -Math.PI / 2, isContainer: true, awningColor: "#dc2626",},
  {id: "nb_e3", x: 29.0, z: 3.8, w: 5.2, d: 2.8, h: 2.8, wallColor: "#0f766e", roofColor: "#115e59", rotY: -Math.PI / 2, isContainer: true, awningColor: "#eab308",},
  {id: "nb_e4", x: 29.8, z: 12.2, w: 6.2, d: 6.8, h: 4.2, wallColor: "#878c87", roofColor: "#575a56", rotY: -Math.PI / 2, sign: "VULCANIZER", signAccent: "#f97316", hasAC: true,},
  {id: "nb_sw_corner", x: -29.5, z: 26.2, w: 6.6, d: 5.6, h: 4.2, wallColor: "#9a846c", roofColor: "#684a36", hasDish: true,},
  {id: "nb_s1", x: -15.5, z: 26.2, w: 5.6, d: 3.0, h: 2.9, wallColor: "#b91c1c", roofColor: "#7f1d1d", rotY: Math.PI, isContainer: true, awningColor: "#facc15",},
  {id: "nb_s2", x: -6.2, z: 26.5, w: 7.4, d: 5.2, h: 4.0, wallColor: "#a28f76", roofColor: "#6d503a", rotY: Math.PI, sign: "WAAKYE JOINT", signAccent: "#f59e0b", awningColor: "#ea580c",},
  {id: "nb_s3", x: 4.2, z: 26.2, w: 5.6, d: 3.0, h: 2.9, wallColor: "#ca8a04", roofColor: "#854d0e", rotY: Math.PI, isContainer: true, awningColor: "#15803d",},
  {id: "nb_s4", x: 14.2, z: 26.5, w: 7.2, d: 5.4, h: 4.2, wallColor: "#868c89", roofColor: "#545b57", rotY: Math.PI, sign: "PHONES & SIM", signAccent: "#38bdf8", awningColor: "#2563eb", hasAC: true,},
  {id: "nb_se_corner", x: 29.4, z: 26.2, w: 6.4, d: 5.4, h: 4.0, wallColor: "#958572", roofColor: "#5f4836",},
];
const SatelliteDish3D = memo(function SatelliteDish3D({position,}: {position: [number, number, number];}) {
  const poleMat = useMemo(() => stdMat("#334155", 0.36, 0.72), []);
  const dishMat = useMemo(() => stdMat("#e2e8f0", 0.34, 0.45), []);
  return (
    <group position={position}>
      <mesh position={[0, 0.34, 0]} material={poleMat} castShadow><cylinderGeometry args={[0.032, 0.042, 0.68, 10]} /></mesh>
      <group position={[0.06, 0.68, 0.08]} rotation={[0.92, 0.35, 0]}>
        <mesh geometry={SATELLITE_DISH_LATHE_GEO} material={dishMat} castShadow receiveShadow />
        <mesh position={[0, 0.34, 0]} material={poleMat}><cylinderGeometry args={[0.015, 0.018, 0.42, 8]} /></mesh>
        <mesh position={[0, 0.54, 0]} material={poleMat}><sphereGeometry args={[0.045, 10, 8]} /></mesh>
      </group>
    </group>
  );
});
const NeighborBuilding3D = memo(function NeighborBuilding3D({b, isLit, wallTex, roofTex,}: {b: NeighborBuildingDef; isLit: boolean; wallTex: THREE.CanvasTexture; roofTex: THREE.CanvasTexture;}) {
  const rotY = b.rotY || 0;
  const winGlow = isLit ? "#fde68a" : "#384650";
  const winEi = isLit ? 1.15 : 0;
  const awningMat = useMemo(() => (b.awningColor ? stdMat(b.awningColor, 0.68, 0.06) : null), [b.awningColor]);
  const poleMat = useMemo(() => stdMat("#334155", 0.38, 0.7), []);
  if (b.isContainer) {
    return (
      <group position={[b.x, 0, b.z]} rotation={[0, rotY, 0]}>
        <RoundedPart p={[0, 0.14, 0]} s={[b.w + 0.36, 0.28, b.d + 0.36]} radius="sm" c="#4c4a45" rough={0.92} />
        <RoundedPart p={[0, 0.28 + b.h * 0.5, 0]} s={[b.w, b.h, b.d]} radius="sm" c={b.wallColor} metal={0.48} rough={0.52} />
        {[-2.0, -1.2, -0.4, 0.4, 1.2, 2.0].map((rx) => (<RoundedPart key={rx} p={[rx, 0.28 + b.h * 0.5, b.d * 0.5 + 0.03]} s={[0.14, b.h - 0.18, 0.06]} radius="lg" c={b.roofColor} metal={0.5} rough={0.58} castShadow={false} />))}
        <RoundedPart p={[0, 1.58, b.d * 0.5 + 0.04]} s={[2.55, 1.22, 0.06]} radius="sm" c="#181c20" metal={0.6} rough={0.5} castShadow={false} />
        <Part p={[0, 1.58, b.d * 0.5 + 0.06]} s={[2.32, 1.04, 0.04]} c={isLit ? "#fef08a" : "#222930"} emissive={isLit ? "#f59e0b" : undefined} ei={isLit ? 1.0 : 0} castShadow={false} />
        <RoundedPart p={[0, 0.96, b.d * 0.5 + 0.28]} s={[2.7, 0.14, 0.52]} radius="md" c="#6d4c2c" rough={0.78} />
        {b.awningColor && awningMat && (
          <>
            <mesh position={[0, 2.18, b.d * 0.5 - 0.02]} scale={[b.w * 0.82, 0.94, 1.05]} geometry={CURVED_AWNING_GEO} material={awningMat} castShadow receiveShadow />
            <mesh position={[-b.w * 0.36, 1.1, b.d * 0.5 + 1.02]} material={poleMat} castShadow><cylinderGeometry args={[0.032, 0.035, 2.0, 8]} /></mesh>
            <mesh position={[b.w * 0.36, 1.1, b.d * 0.5 + 1.02]} material={poleMat} castShadow><cylinderGeometry args={[0.032, 0.035, 2.0, 8]} /></mesh>
          </>
        )}
        <mesh position={[0, 0.28 + b.h + 0.07, 0]} castShadow receiveShadow>
          <boxGeometry args={[b.w + 0.16, 0.14, b.d + 0.16]} />
          <meshStandardMaterial color={b.roofColor} map={roofTex} metalness={0.52} roughness={0.58} />
        </mesh>
      </group>
    );
  }
  const stories = Math.max(1, Math.round(b.h / 3.1));
  const winCols = Math.max(2, Math.min(4, Math.floor(b.w / 2.2)));
  return (
    <group position={[b.x, 0, b.z]} rotation={[0, rotY, 0]}>
      <RoundedPart p={[0, 0.16, 0]} s={[b.w + 0.4, 0.32, b.d + 0.4]} radius="sm" c="#4e4b45" rough={0.92} />
      <RoundedPart p={[-b.w * 0.22, 0.08, b.d * 0.5 + 0.42]} s={[1.6, 0.16, 0.5]} radius="sm" c="#605c54" rough={0.9} />
      <Part p={[-b.w * 0.22, 0.036, b.d * 0.5 + 1.35]} s={[1.85, 0.03, 1.55]} c="#6a655d" rough={0.92} castShadow={false} />
      <mesh position={[0, 0.32 + b.h * 0.5, 0]} castShadow receiveShadow> <boxGeometry args={[b.w, b.h, b.d]} /> <meshStandardMaterial color={b.wallColor} map={wallTex} roughness={0.86} metalness={0.02} /> </mesh>
      <RoundedPart p={[0, 0.56, 0]} s={[b.w + 0.1, 0.52, b.d + 0.1]} radius="sm" c="#49433b" rough={0.94} castShadow={false} />
      {stories >= 2 && (<RoundedPart p={[0, 3.02, 0]} s={[b.w + 0.2, 0.2, b.d + 0.2]} radius="md" c="#5c574f" rough={0.84} />)}
      {stories >= 3 && (<RoundedPart p={[0, 5.82, 0]} s={[b.w + 0.2, 0.2, b.d + 0.2]} radius="md" c="#5c574f" rough={0.84} />)}
      <RoundedPart p={[0, 0.32 + b.h + 0.06, 0]} s={[b.w + 0.28, 0.18, b.d + 0.28]} radius="md" c="#44403a" rough={0.86} />
      <mesh position={[0, 0.32 + b.h + 0.22, 0]} rotation={[0.06, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[b.w + 0.56, 0.2, b.d + 0.56]} />
        <meshStandardMaterial color={b.roofColor} map={roofTex} metalness={0.48} roughness={0.62} />
      </mesh>
      <RoundedPart p={[-b.w * 0.22, 1.38, b.d * 0.5 + 0.04]} s={[1.38, 2.12, 0.09]} radius="sm" c="#27201a" rough={0.82} castShadow={false} />
      <RoundedPart p={[-b.w * 0.22, 1.36, b.d * 0.5 + 0.07]} s={[1.16, 1.96, 0.05]} radius="sm" c="#4a3322" rough={0.78} castShadow={false} />
      <mesh position={[-b.w * 0.22 + 0.42, 1.32, b.d * 0.5 + 0.11]}><sphereGeometry args={[0.055, 8, 8]} /><meshStandardMaterial color="#eab308" metalness={0.82} roughness={0.28} /></mesh>
      <group position={[b.w * 0.18, 1.5, b.d * 0.5 + 0.04]}>
        <RoundedPart p={[0, 0, 0]} s={[Math.min(2.75, b.w * 0.4), 1.44, 0.1]} radius="sm" c="#252c32" metal={0.35} rough={0.65} castShadow={false} />
        <Part p={[0, 0, 0.04]} s={[Math.min(2.5, b.w * 0.36), 1.24, 0.04]} c={winGlow} emissive={isLit ? "#f59e0b" : undefined} ei={winEi} castShadow={false} />
        <Part p={[0, 0, 0.07]} s={[0.06, 1.24, 0.04]} c="#1e242a" castShadow={false} />
        <RoundedPart p={[0, -0.75, 0.12]} s={[Math.min(2.9, b.w * 0.42), 0.12, 0.26]} radius="md" c="#68635a" rough={0.85} />
      </group>
      {b.awningColor && awningMat && (
        <group>
          <mesh position={[0, 2.34, b.d * 0.5 - 0.02]} scale={[b.w * 0.88, 1.0, 1.08]} geometry={CURVED_AWNING_GEO} material={awningMat} castShadow receiveShadow />
          <mesh position={[-b.w * 0.4, 1.18, b.d * 0.5 + 1.08]} material={poleMat} castShadow><cylinderGeometry args={[0.036, 0.04, 2.15, 8]} /></mesh>
          <mesh position={[b.w * 0.4, 1.18, b.d * 0.5 + 1.08]} material={poleMat} castShadow><cylinderGeometry args={[0.036, 0.04, 2.15, 8]} /></mesh>
        </group>
      )}
      {b.hasBalcony && stories >= 2 && (
        <group position={[0, 3.12, b.d * 0.5 + 0.46]}>
          <RoundedPart p={[0, 0, 0]} s={[b.w * 0.62, 0.15, 0.88]} radius="md" c="#5e5a52" rough={0.88} />
          <RoundedPart p={[0, 0.78, 0.4]} s={[b.w * 0.62, 0.07, 0.07]} radius="lg" c="#1e293b" metal={0.75} rough={0.4} />
          {[-b.w * 0.3, 0, b.w * 0.3].map((bx) => (
            <mesh key={bx} position={[bx, 0.42, 0.4]} material={poleMat}><cylinderGeometry args={[0.028, 0.03, 0.76, 8]} /></mesh>
          ))}
          <RoundedPart p={[0, 0.42, 0.4]} s={[b.w * 0.6, 0.045, 0.045]} radius="lg" c="#334155" metal={0.7} />
        </group>
      )}
      {stories >= 2 &&
        Array.from({ length: stories - 1 }).map((_, st) => {
          const wy = 4.15 + st * 2.75;
          if (wy > b.h - 0.55) return null;
          return (
            <React.Fragment key={st}>
              {Array.from({ length: winCols }).map((__, ci) => {
                const wx = -b.w * 0.32 + (ci / Math.max(1, winCols - 1)) * (b.w * 0.64);
                const litThis = isLit && (ci + st) % 2 === 0;
                return (
                  <group key={ci} position={[wx, wy, b.d * 0.5 + 0.04]}>
                    <RoundedPart p={[0, 0, 0]} s={[1.12, 1.24, 0.09]} radius="sm" c="#272e34" rough={0.68} castShadow={false} />
                    <Part p={[0, 0, 0.04]} s={[0.92, 1.02, 0.03]} c={litThis ? "#fde68a" : "#32404a"} emissive={litThis ? "#f59e0b" : undefined} ei={litThis ? 1.05 : 0} castShadow={false} />
                    <Part p={[0, 0, 0.06]} s={[0.04, 1.02, 0.03]} c="#1e252a" castShadow={false} />
                    <Part p={[0, 0, 0.06]} s={[0.92, 0.04, 0.03]} c="#1e252a" castShadow={false} />
                    <RoundedPart p={[0, -0.66, 0.1]} s={[1.24, 0.1, 0.22]} radius="md" c="#68635a" rough={0.86} />
                  </group>
                );
              })}
            </React.Fragment>
          );
        })}
      {stories >= 2 && (
        <>
          <RoundedPart p={[b.w * 0.5 + 0.04, 4.15, 0]} s={[0.07, 1.1, 1.1]} radius="sm" c={isLit ? "#fde68a" : "#32404a"} emissive={isLit ? "#f59e0b" : undefined} ei={isLit ? 0.65 : 0} castShadow={false} />
          <RoundedPart p={[-b.w * 0.5 - 0.04, 4.15, 0]} s={[0.07, 1.1, 1.1]} radius="sm" c="#32404a" castShadow={false} />
        </>
      )}
      {b.sign && (<EmpireNeonSign3D position={[0, Math.min(b.h + 0.2, 3.22), b.d * 0.5 + 0.24]} width={Math.min(4.8, b.w * 0.72)} height={0.62} label={b.sign} textHex="#fff7ed" borderHex={b.signAccent || "#ea8c22"} />)}
      {b.hasPolytank && (<EmpireRoofPolytank3D position={[-b.w * 0.26, 0.32 + b.h + 0.28, -b.d * 0.18]} scale={0.95} />)}
      {b.hasAC && (<EmpireACUnit3D position={[b.w * 0.28, 0.32 + b.h + 0.28, 0.2]} scale={0.95} />)}
      {b.hasDish && (<SatelliteDish3D position={[b.w * 0.12, 0.32 + b.h + 0.28, -b.d * 0.22]} />)}
    </group>
  );
});
const TrafficLightPole3D = memo(function TrafficLightPole3D({p, rotY, axis,}: {p: [number, number, number]; rotY: number; axis: "H" | "V";}) {
  const mats = getSharedSignalMats();
  const redMat = axis === "H" ? mats.hRed : mats.vRed;
  const yelMat = axis === "H" ? mats.hYel : mats.vYel;
  const grnMat = axis === "H" ? mats.hGrn : mats.vGrn;
  const poleMat = useMemo(() => stdMat("#333940", 0.38, 0.74), []);
  const bandMat = useMemo(() => stdMat("#eab308", 0.55, 0.08), []);
  const baseMat = useMemo(() => stdMat("#4b5157", 0.82, 0.08), []);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.2, 0]} material={baseMat} castShadow><cylinderGeometry args={[0.19, 0.24, 0.4, 14]} /></mesh>
      <mesh position={[0, 2.02, 0]} material={poleMat} castShadow><cylinderGeometry args={[0.068, 0.09, 3.65, 12]} /></mesh>
      <mesh position={[0, 0.72, 0]} material={bandMat}><cylinderGeometry args={[0.092, 0.094, 0.22, 12]} /></mesh>
      <mesh position={[0, 1.12, 0]} material={bandMat}><cylinderGeometry args={[0.088, 0.09, 0.22, 12]} /></mesh>
      <mesh geometry={TRAFFIC_ARM_GEO} material={poleMat} castShadow />
      <RoundedPart p={[0, 4.02, 1.56]} s={[0.38, 0.98, 0.28]} radius="md" c="#14181d" metal={0.52} rough={0.44} />
      <RoundedPart p={[0, 4.34, 1.66]} s={[0.28, 0.06, 0.16]} radius="lg" c="#0f1317" castShadow={false} />
      <RoundedPart p={[0, 4.04, 1.66]} s={[0.28, 0.06, 0.16]} radius="lg" c="#0f1317" castShadow={false} />
      <RoundedPart p={[0, 3.74, 1.66]} s={[0.28, 0.06, 0.16]} radius="lg" c="#0f1317" castShadow={false} />
      <mesh position={[0, 4.28, 1.71]} geometry={SHARED_LAMP_CIRCLE_GEO} material={redMat} />
      <mesh position={[0, 4.0, 1.71]} geometry={SHARED_LAMP_CIRCLE_GEO} material={yelMat} />
      <mesh position={[0, 3.72, 1.71]} geometry={SHARED_LAMP_CIRCLE_GEO} material={grnMat} />
      <mesh position={[0, 4.28, 1.41]} rotation={[0, Math.PI, 0]} geometry={SHARED_LAMP_BACK_GEO}><meshStandardMaterial color="#991b1b" emissive="#ef4444" emissiveIntensity={0.35} /></mesh>
    </group>
  );
});
const StreetLampPole3D = memo(function StreetLampPole3D({p, rotY = 0, isLit, glowTex,}: {p: [number, number, number]; rotY?: number; isLit: boolean; glowTex: THREE.CanvasTexture;}) {
  const poleMat = useMemo(() => stdMat("#2b3136", 0.4, 0.72), []);
  const baseMat = useMemo(() => stdMat("#474d52", 0.78, 0.12), []);
  const bulbMat = useMemo(() => stdMat(isLit ? "#fef08a" : "#cbd5e1", 0.18, 0.05, isLit ? "#f59e0b" : undefined, isLit ? 2.4 : 0), [isLit]);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.22, 0]} material={baseMat} castShadow><cylinderGeometry args={[0.14, 0.22, 0.44, 14]} /></mesh>
      <mesh position={[0, 2.12, 0]} material={poleMat} castShadow><cylinderGeometry args={[0.058, 0.085, 3.75, 12]} /></mesh>
      <mesh geometry={STREETLAMP_ARM_GEO} material={poleMat} castShadow />
      <mesh position={[0, 4.66, 1.12]} geometry={STREETLAMP_HOOD_GEO} material={poleMat} />
      <mesh position={[0, 4.54, 1.12]} material={bulbMat}><sphereGeometry args={[0.15, 14, 10]} /></mesh>
      {isLit && (
        <mesh position={[0, 0.045, 1.35]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.8, 6.8]} />
          <meshBasicMaterial map={glowTex} color="#ffb84d" transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
});
const BusStopShelter3D = memo(function BusStopShelter3D({p, rotY = 0, isLit,}: {p: [number, number, number]; rotY?: number; isLit: boolean;}) {
  const poleMat = useMemo(() => stdMat("#272c32", 0.4, 0.74), []);
  const roofMat = useMemo(() => stdMat("#ca8a04", 0.5, 0.44), []);
  const signMat = useMemo(() => stdMat("#1d4ed8", 0.42, 0.2), []);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <RoundedPart p={[0, 0.06, 0]} s={[3.6, 0.12, 1.45]} radius="sm" c="#5c5952" rough={0.9} />
      {[-1.55, 1.55].map((px) =>
        [-0.48, 0.48].map((pz) => (
          <mesh key={`${px}_${pz}`} position={[px, 1.2, pz]} material={poleMat} castShadow><cylinderGeometry args={[0.045, 0.052, 2.28, 10]} /></mesh>
        ))
      )}
      <RoundedPart p={[0, 1.28, -0.52]} s={[3.0, 1.68, 0.08]} radius="sm" c="#2d3640" rough={0.68} />
      <RoundedPart p={[0, 1.38, -0.46]} s={[1.45, 0.92, 0.05]} radius="sm" c={isLit ? "#fef08a" : "#e2e8f0"} emissive={isLit ? "#f59e0b" : undefined} ei={isLit ? 0.65 : 0} castShadow={false} />
      <mesh position={[0, 2.02, -0.68]} scale={[3.78, 0.96, 1.5]} geometry={CURVED_AWNING_GEO} material={roofMat} castShadow receiveShadow />
      <RoundedPart p={[0, 0.5, -0.14]} s={[2.5, 0.12, 0.46]} radius="lg" c="#7c4f2b" rough={0.76} />
      <mesh position={[-1.0, 0.26, -0.14]} material={poleMat}><cylinderGeometry args={[0.04, 0.05, 0.44, 10]} /></mesh>
      <mesh position={[1.0, 0.26, -0.14]} material={poleMat}><cylinderGeometry args={[0.04, 0.05, 0.44, 10]} /></mesh>
      <mesh position={[2.1, 1.35, 0.3]} material={poleMat} castShadow><cylinderGeometry args={[0.04, 0.046, 2.7, 10]} /></mesh>
      <mesh position={[2.1, 2.48, 0.3]} rotation={[Math.PI / 2, 0, 0]} material={signMat}><cylinderGeometry args={[0.3, 0.3, 0.07, 18]} /></mesh>
    </group>
  );
});
const StreetFoodStall3D = memo(function StreetFoodStall3D({p, rotY = 0, canopyColor = "#dc2626", isLit, glowTex,}: {p: [number, number, number]; rotY?: number; canopyColor?: string; isLit: boolean; glowTex: THREE.CanvasTexture;}) {
  const canopyMat = useMemo(() => stdMat(canopyColor, 0.7, 0.05), [canopyColor]);
  const postMat = useMemo(() => stdMat("#4e3620", 0.88, 0.04), []);
  const bulbMat = useMemo(() => stdMat("#fef08a", 0.2, 0.05, "#f59e0b", isLit ? 2.4 : 0.25), [isLit]);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <RoundedPart p={[0, 0.48, 0]} s={[2.2, 0.92, 0.95]} radius="sm" c="#704c2c" rough={0.86} />
      <RoundedPart p={[0, 0.96, 0.06]} s={[2.32, 0.1, 1.12]} radius="md" c="#8a6038" rough={0.78} />
      {[-1.02, 1.02].map((px) => [-0.4, 0.4].map((pz) => (
        <mesh key={`${px}_${pz}`} position={[px, 1.35, pz]} material={postMat} castShadow><cylinderGeometry args={[0.042, 0.048, 2.7, 10]} /></mesh>
      )))}
      <mesh position={[0, 2.44, -0.78]} scale={[2.6, 0.9, 1.56]} geometry={CURVED_AWNING_GEO} material={canopyMat} castShadow receiveShadow />
      <RoundedPart p={[0.72, 1.06, 0.1]} s={[0.56, 0.18, 0.42]} radius="sm" c="#1f2428" metal={0.65} rough={0.58} />
      <RoundedPart p={[0.72, 1.17, 0.1]} s={[0.46, 0.06, 0.32]} radius="md" c="#f97316" emissive="#ea580c" ei={isLit ? 2.4 : 0.9} castShadow={false} />
      <mesh position={[-0.48, 1.18, 0.02]} castShadow><cylinderGeometry args={[0.24, 0.21, 0.34, 18]} /><meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.26} /></mesh>
      <mesh position={[0.08, 1.12, 0.18]}><cylinderGeometry args={[0.045, 0.05, 0.24, 10]} /><meshStandardMaterial color="#dc2626" roughness={0.35} /></mesh>
      <mesh position={[0.24, 1.11, 0.18]}><cylinderGeometry args={[0.045, 0.05, 0.22, 10]} /><meshStandardMaterial color="#facc15" roughness={0.35} /></mesh>
      <mesh position={[0, 2.26, 0.32]} material={bulbMat}><sphereGeometry args={[0.11, 12, 10]} /></mesh>
      <mesh position={[-0.55, 0.24, 0.95]} castShadow><cylinderGeometry args={[0.2, 0.16, 0.46, 14]} /><meshStandardMaterial color="#2563eb" roughness={0.5} /></mesh>
      <mesh position={[0.55, 0.24, 0.95]} castShadow><cylinderGeometry args={[0.2, 0.16, 0.46, 14]} /><meshStandardMaterial color="#ea580c" roughness={0.5} /></mesh>
      {isLit && (
        <mesh position={[0, 0.045, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.4, 4.4]} />
          <meshBasicMaterial map={glowTex} color="#fb923c" transparent opacity={0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
});
const TropicalPalm3D = memo(function TropicalPalm3D({position, scale = 1, rotY = 0,}: {position: [number, number, number]; scale?: number; rotY?: number;}) {
  const stoneMat = useMemo(() => stdMat("#58534b", 0.9, 0.04), []);
  const trunkMat = useMemo(() => stdMat("#7a5d40", 0.9, 0.02), []);
  const frondA = useMemo(() => nbDoubleMat("#2d6a32", 0.76), []);
  const frondB = useMemo(() => nbDoubleMat("#3f8540", 0.74), []);
  const nutMat = useMemo(() => stdMat("#4d351e", 0.8, 0.04), []);
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      <mesh geometry={PLANTER_RING_LATHE_GEO} material={stoneMat} castShadow receiveShadow />
      <mesh position={[0, 0.24, 0]} geometry={STREET_PALM_TRUNK_GEO} material={trunkMat} castShadow receiveShadow />
      <group position={[0.28, 5.05, 0.34]}>
        <mesh position={[0.13, -0.09, 0.08]} material={nutMat}><sphereGeometry args={[0.125, 10, 8]} /></mesh>
        <mesh position={[-0.11, -0.1, 0.1]} material={nutMat}><sphereGeometry args={[0.115, 10, 8]} /></mesh>
        <mesh position={[0.02, -0.08, -0.13]} material={nutMat}><sphereGeometry args={[0.115, 10, 8]} /></mesh>
        {[0, 0.785, 1.57, 2.355, 3.14, 3.925, 4.71, 5.495].map((ang, i) => (
          <group key={i} rotation={[0, ang, 0]}>
            <mesh geometry={PALM_FROND_ARCH_GEO} material={i % 2 === 0 ? frondA : frondB} rotation={[i % 2 === 0 ? -0.16 : 0.12, 0, 0]} scale={[1.12, 1.08, i % 3 === 0 ? 1.24 : 1.04]} castShadow />
          </group>
        ))}
      </group>
    </group>
  );
});
const UtilityPolesAndWires3D = memo(function UtilityPolesAndWires3D() {
  const southXs = [-25.2, -13.0, -0.5, 12.0, 25.2];
  const northXs = [-25.2, -12.5, 0.5, 13.0, 25.2];
  const wireMat = useMemo(() => stdMat("#181c20", 0.55, 0.25), []);
  const renderRun = (xs: number[], zPos: number, keyPrefix: string) => (
    <group key={keyPrefix}>
      {xs.map((px, i) => (
        <group key={`${keyPrefix}_pole_${i}`} position={[px, 0, zPos]}>
          <mesh position={[0, 3.35, 0]} castShadow><cylinderGeometry args={[0.1, 0.145, 6.7, 12]} /><meshStandardMaterial color="#4c3928" roughness={0.92} /></mesh>
          <RoundedPart p={[0, 6.25, 0]} s={[0.12, 0.12, 1.35]} radius="md" c="#334155" metal={0.65} rough={0.48} />
          <mesh position={[0, 6.38, -0.52]}><cylinderGeometry args={[0.045, 0.055, 0.14, 10]} /><meshStandardMaterial color="#e2e8f0" roughness={0.32} /></mesh>
          <mesh position={[0, 6.38, 0.52]}><cylinderGeometry args={[0.045, 0.055, 0.14, 10]} /><meshStandardMaterial color="#e2e8f0" roughness={0.32} /></mesh>
          {i % 2 === 1 && (<RoundedPart p={[0, 4.85, 0.22]} s={[0.38, 0.62, 0.3]} radius="sm" c="#475569" metal={0.55} rough={0.55} />)}
        </group>
      ))}
      {xs.slice(0, -1).map((x1, i) => {
        const x2 = xs[i + 1];
        const midX = (x1 + x2) * 0.5;
        const len = Math.abs(x2 - x1);
        return (
          <React.Fragment key={`${keyPrefix}_wire_${i}`}>
            <mesh position={[midX, 6.32, zPos - 0.52]} scale={[len, 1.45, 1]} geometry={SAGGING_WIRE_GEO} material={wireMat} />
            <mesh position={[midX, 6.32, zPos + 0.52]} scale={[len, 1.45, 1]} geometry={SAGGING_WIRE_GEO} material={wireMat} />
          </React.Fragment>
        );
      })}
    </group>
  );
  return (<group> {renderRun(southXs, 23.15, "util_s")} {renderRun(northXs, -23.15, "util_n")} </group>);
});
const StreetDumpster3D = memo(function StreetDumpster3D({p, rotY = 0, color = "#1e4d3b",}: {p: [number, number, number]; rotY?: number; color?: string;}) {
  const bagMat = useMemo(() => stdMat("#18181b", 0.38, 0.08), []);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <RoundedPart p={[0, 0.58, 0]} s={[1.65, 1.02, 1.02]} radius="sm" c={color} metal={0.48} rough={0.62} />
      <RoundedPart p={[0, 1.12, -0.08]} s={[1.72, 0.1, 1.08]} r={[-0.14, 0, 0]} radius="lg" c="#1f2428" metal={0.5} rough={0.56} />
      <RoundedPart p={[-0.86, 0.62, 0]} s={[0.09, 0.24, 0.34]} radius="md" c="#334155" metal={0.7} />
      <RoundedPart p={[0.86, 0.62, 0]} s={[0.09, 0.24, 0.34]} radius="md" c="#334155" metal={0.7} />
      <mesh position={[-0.95, 0.22, 0.32]} scale={[0.26, 0.22, 0.24]} geometry={SMOOTH_CANOPY_GEO} material={bagMat} castShadow />
    </group>
  );
});
const FireHydrant3D = memo(function FireHydrant3D({ p }: { p: [number, number, number] }) {
  const redMat = useMemo(() => stdMat("#dc2626", 0.38, 0.45), []);
  const metalMat = useMemo(() => stdMat("#cbd5e1", 0.3, 0.78), []);
  return (
    <group position={p}>
      <mesh geometry={HYDRANT_LATHE_GEO} material={redMat} castShadow />
      <mesh position={[0, 0.46, 0]} rotation={[0, 0, Math.PI / 2]} material={metalMat}><cylinderGeometry args={[0.055, 0.055, 0.4, 12]} /></mesh>
    </group>
  );
});
const SafetyBollard3D = memo(function SafetyBollard3D({ p }: { p: [number, number, number] }) {
  const bodyMat = useMemo(() => stdMat("#1e242a", 0.4, 0.62), []);
  const stripeMat = useMemo(() => stdMat("#facc15", 0.42, 0.08), []);
  return (
    <group position={p}>
      <mesh geometry={BOLLARD_LATHE_GEO} material={bodyMat} castShadow />
      <mesh position={[0, 0.62, 0]} material={stripeMat}><cylinderGeometry args={[0.092, 0.092, 0.16, 14]} /></mesh>
    </group>
  );
});
const StormDrainGrate3D = memo(function StormDrainGrate3D({p, rotY = 0,}: {p: [number, number, number]; rotY?: number;}) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Part p={[0, 0.02, 0]} s={[0.92, 0.02, 0.44]} c="#181c20" metal={0.75} rough={0.55} castShadow={false} />
      {[-0.3, -0.15, 0, 0.15, 0.3].map((gx) => (<Part key={gx} p={[gx, 0.032, 0]} s={[0.05, 0.015, 0.36]} c="#475569" metal={0.7} rough={0.48} castShadow={false} />))}
    </group>
  );
});
interface PedPathDef {
  id: string;
  seed: string;
  gender: "male" | "female";
  waypoints: [number, number][];
  speed: number;
  startT: number;
  isCrosswalkLoop?: boolean;
}
const STREET_PEDESTRIANS: PedPathDef[] = [
  {id: "ped_inner_1", seed: "accra_ped_kwame", gender: "male", waypoints: [[-16.95, 14.05], [16.95, 14.05], [16.95, -14.05], [-16.95, -14.05],], speed: 1.7, startT: 0.08,},
  {id: "ped_inner_2", seed: "accra_ped_ama", gender: "female", waypoints: [[-16.95, 14.05], [16.95, 14.05], [16.95, -14.05], [-16.95, -14.05],], speed: 1.52, startT: 0.34,},
  {id: "ped_inner_3", seed: "accra_ped_kojo", gender: "male", waypoints: [[-16.95, -14.05], [16.95, -14.05], [16.95, 14.05], [-16.95, 14.05],], speed: 1.84, startT: 0.62,},
  {id: "ped_inner_4", seed: "accra_ped_efua", gender: "female", waypoints: [[-16.95, -14.05], [16.95, -14.05], [16.95, 14.05], [-16.95, 14.05],], speed: 1.46, startT: 0.85,},
  {id: "ped_s_1", seed: "accra_ped_yaw", gender: "male", waypoints: [[-24.85, 21.75], [24.85, 21.75],], speed: 1.62, startT: 0.15,},
  {id: "ped_s_2", seed: "accra_ped_abena", gender: "female", waypoints: [[24.85, 21.75], [-24.85, 21.75],], speed: 1.44, startT: 0.42,},
  {id: "ped_s_3", seed: "accra_ped_kofi", gender: "male", waypoints: [[-16.2, 21.75], [16.2, 21.75],], speed: 1.78, startT: 0.72,},
  {id: "ped_n_1", seed: "accra_ped_adwoa", gender: "female", waypoints: [[-24.85, -21.75], [24.85, -21.75],], speed: 1.56, startT: 0.22,},
  {id: "ped_n_2", seed: "accra_ped_kwesi", gender: "male", waypoints: [[24.85, -21.75], [-24.85, -21.75],], speed: 1.7, startT: 0.66,},
  {id: "ped_w_1", seed: "accra_ped_mensah", gender: "male", waypoints: [[-24.85, -20.0], [-24.85, 20.0],], speed: 1.58, startT: 0.28,},
  {id: "ped_w_2", seed: "accra_ped_akosua", gender: "female", waypoints: [[-24.85, 20.0], [-24.85, -20.0],], speed: 1.48, startT: 0.78,},
  {id: "ped_e_1", seed: "accra_ped_nana", gender: "male", waypoints: [[24.85, -20.0], [24.85, 20.0],], speed: 1.66, startT: 0.18,},
  {id: "ped_e_2", seed: "accra_ped_esther", gender: "female", waypoints: [[24.85, 20.0], [24.85, -20.0],], speed: 1.45, startT: 0.56,},
  {id: "ped_cross_sw", seed: "accra_ped_fiifi", gender: "male", waypoints: [[-17.15, 14.05], [-17.15, 21.75],], speed: 1.62, startT: 0.05, isCrosswalkLoop: true,},
  {id: "ped_cross_se", seed: "accra_ped_serwaa", gender: "female", waypoints: [[17.15, 21.75], [17.15, 14.05],], speed: 1.55, startT: 0.45, isCrosswalkLoop: true,},
  {id: "ped_cross_w", seed: "accra_ped_tetteh", gender: "male", waypoints: [[-16.95, 14.05], [-24.85, 14.05],], speed: 1.58, startT: 0.25, isCrosswalkLoop: true,},
];
function isOnRoadSurface(x: number, z: number): boolean {
  const onH = Math.abs(Math.abs(z) - 17.9) < 2.85;
  const onV = Math.abs(Math.abs(x) - 21.0) < 2.85;
  return onH || onV;
}
function dampAngle(current: number, target: number, lambda: number, dt: number): number {let diff = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return current + diff * (1 - Math.exp(-lambda * dt));}
const _pedCur = { x: 0, z: 0, angle: 0, dx: 0, dz: 0 };
const _pedLook = { x: 0, z: 0, angle: 0, dx: 0, dz: 0 };
function samplePedLoop(
  loop: { segs: { x1: number; z1: number; x2: number; z2: number; len: number; cum: number }[]; total: number },
  dist: number,
  out: { x: number; z: number; angle: number; dx: number; dz: number },
) {
  const d = ((dist % loop.total) + loop.total) % loop.total;
  let seg = loop.segs[loop.segs.length - 1];
  for (let i = 0; i < loop.segs.length; i++) {
    if (d <= loop.segs[i].cum + loop.segs[i].len) {
      seg = loop.segs[i];
      break;
    }
  }
  const localT = (d - seg.cum) / seg.len;
  const dx = seg.x2 - seg.x1;
  const dz = seg.z2 - seg.z1;
  out.x = seg.x1 + dx * localT;
  out.z = seg.z1 + dz * localT;
  out.dx = dx;
  out.dz = dz;
  out.angle = Math.atan2(dx, dz);
}
const StreetPedestrian3D = memo(function StreetPedestrian3D({def, idx, signalRef,}: {def: PedPathDef; idx: number; signalRef: React.MutableRefObject<TrafficSignalState>;}) {
  const perf = useMapPerfProfile();
  const groupRef = useRef<THREE.Group | null>(null);
  const poseRef = useRef({ pose: "walk", t0: 0 });
  const accumRef = useRef(0);
  const look = useMemo(() => {const raw = deterministicLook(def.seed, def.gender); return voxelLook(raw);}, [def.seed, def.gender]);
  const loop = useMemo(() => {
    const pts = def.waypoints;
    const segs: { x1: number; z1: number; x2: number; z2: number; len: number; cum: number }[] = [];
    let total = 0;
    const count = pts.length;
    for (let i = 0; i < count; i++) {
      const a = pts[i % pts.length];
      const b = pts[(i + 1) % pts.length];
      const len = Math.max(0.1, Math.hypot(b[0] - a[0], b[1] - a[1]));
      segs.push({ x1: a[0], z1: a[1], x2: b[0], z2: b[1], len, cum: total });
      total += len;
    }
    return { segs, total };
  }, [def.waypoints]);
  const distRef = useRef(def.startT * loop.total);
  const yawRef = useRef(0);
  const yRef = useRef(0.03);
  useFrame((_, rawDelta) => {
    const g = groupRef.current;
    if (!g) return;
    let dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    if (perf.isMobile || perf.isLowSpec) {
      accumRef.current += dt;
      if (accumRef.current < 0.032) return;
      dt = Math.min(0.05, accumRef.current);
      accumRef.current = 0;
    }
    samplePedLoop(loop, distRef.current, _pedCur);
    let stepSpeed = def.speed;
    let waitingAtCurb = false;
    if (def.isCrosswalkLoop) {
      const currentlyOnRoad = isOnRoadSurface(_pedCur.x, _pedCur.z);
      samplePedLoop(loop, distRef.current + 0.55, _pedLook);
      const aboutToStepOnRoad = !currentlyOnRoad && isOnRoadSurface(_pedLook.x, _pedLook.z);
      if (aboutToStepOnRoad) {
        const crossingHRoad = Math.abs(_pedCur.dz) > Math.abs(_pedCur.dx);
        const safeToCross = crossingHRoad ? signalRef.current.hSignal === "red" && signalRef.current.vSignal === "green" : signalRef.current.vSignal === "red" && signalRef.current.hSignal === "green";
        if (!safeToCross) {waitingAtCurb = true; stepSpeed = 0;}
      } else if (currentlyOnRoad) {stepSpeed = def.speed * 1.28;}
    }
    if (!waitingAtCurb) {distRef.current = (distRef.current + stepSpeed * dt) % loop.total;}
    samplePedLoop(loop, distRef.current, _pedCur);
    const targetY = isOnRoadSurface(_pedCur.x, _pedCur.z) ? 0.016 : 0.032;
    yRef.current = THREE.MathUtils.damp(yRef.current, targetY, 14, dt);
    yawRef.current = dampAngle(yawRef.current, _pedCur.angle, 11, dt);
    g.position.set(_pedCur.x, yRef.current, _pedCur.z);
    g.rotation.y = yawRef.current;
    poseRef.current.pose = waitingAtCurb ? "idle" : "walk";
  });
  return (<group ref={groupRef} position={[def.waypoints[0][0], 0.032, def.waypoints[0][1]]}><group rotation={[0, -Math.PI / 2, 0]}><VoxelPerson look={look} pose="walk" poseRef={poseRef} facing={1} scale={0.82} phase={idx * 0.73} /></group></group>);
});
const StreetIdleCitizen3D = memo(function StreetIdleCitizen3D({seed, gender, p, rotY, pose = "idle", phase = 0,}: {seed: string; gender: "male" | "female"; p: [number, number, number]; rotY: number; pose?: "idle" | "chill" | "work"; phase?: number;}) {
  const look = useMemo(() => voxelLook(deterministicLook(seed, gender)), [seed, gender]);
  return (<group position={p} rotation={[0, rotY, 0]}><group rotation={[0, -Math.PI / 2, 0]}><VoxelPerson look={look} pose={pose} facing={1} scale={0.82} phase={phase} /></group></group>);
});
interface RingTrafficDef {
  id: string;
  variant: string;
  color: string;
  axis: "H" | "V";
  fixed: number;
  dir: 1 | -1;
  min: number;
  max: number;
  speed: number;
  startPos: number;
  length: number;
  isEmergency?: boolean;
}
const VEHICLE_LEN: Record<string, number> = {taxi: 4.35, trotro: 4.95, police: 4.55, supercar: 4.45, sedan: 4.35, motorbike: 2.08, tuk_tuk: 2.55,};
const RING_TRAFFIC: RingTrafficDef[] = [
  { id: "tr_s1", variant: "trotro", color: "#f8fafc", axis: "H", fixed: 19.3, dir: 1, min: -35, max: 35, speed: 5.4, startPos: -10, length: VEHICLE_LEN.trotro },
  { id: "tr_s3", variant: "motorbike", color: "#dc2626", axis: "H", fixed: 19.3, dir: 1, min: -35, max: 35, speed: 6.6, startPos: 9, length: VEHICLE_LEN.motorbike },
  { id: "tr_s2", variant: "taxi", color: "#eab308", axis: "H", fixed: 16.5, dir: -1, min: -35, max: 35, speed: 6.2, startPos: 10, length: VEHICLE_LEN.taxi },
  { id: "tr_s4", variant: "sedan", color: "#1e3a8a", axis: "H", fixed: 16.5, dir: -1, min: -35, max: 35, speed: 5.8, startPos: -28, length: VEHICLE_LEN.sedan },
  { id: "tr_n1", variant: "sedan", color: "#475569", axis: "H", fixed: -16.5, dir: 1, min: -35, max: 35, speed: 5.8, startPos: -6, length: VEHICLE_LEN.sedan },
  { id: "tr_n2", variant: "tuk_tuk", color: "#15803d", axis: "H", fixed: -19.3, dir: -1, min: -35, max: 35, speed: 4.8, startPos: 12, length: VEHICLE_LEN.tuk_tuk },
  { id: "tr_w1", variant: "taxi", color: "#eab308", axis: "V", fixed: -22.4, dir: 1, min: -32, max: 32, speed: 5.6, startPos: -7, length: VEHICLE_LEN.taxi },
  { id: "tr_w2", variant: "motorbike", color: "#ea580c", axis: "V", fixed: -19.6, dir: -1, min: -32, max: 32, speed: 6.4, startPos: 7, length: VEHICLE_LEN.motorbike },
  { id: "tr_e1", variant: "trotro", color: "#f8fafc", axis: "V", fixed: 22.4, dir: -1, min: -32, max: 32, speed: 5.2, startPos: 6, length: VEHICLE_LEN.trotro },
  { id: "tr_e2", variant: "motorbike", color: "#2563eb", axis: "V", fixed: 19.6, dir: 1, min: -32, max: 32, speed: 6.4, startPos: -8, length: VEHICLE_LEN.motorbike },
];
const H_STOP_POS = [-25.95, 16.05];
const H_STOP_NEG = [25.95, -16.05];
const V_STOP_POS = [-22.85, 12.95];
const V_STOP_NEG = [22.85, -12.95];
interface VehicleSimState {
  coord: number;
  speed: number;
}
export type NeighborhoodEntranceMode = "hq" | "syndicate" | "dating" | "police";

interface DrivewayCutDef {
  side: "S" | "E";
  center: number;
  halfWidth: number;
  isPedestrian?: boolean;
}

function getEntranceCuts(mode: NeighborhoodEntranceMode): DrivewayCutDef[] {
  if (mode === "syndicate") {
    return [{ side: "S", center: 6.8, halfWidth: 2.85 }];
  }
  if (mode === "dating") {
    return [
      { side: "S", center: 0, halfWidth: 1.75, isPedestrian: true },
      { side: "S", center: 12.8, halfWidth: 2.55 },
    ];
  }
  if (mode === "police") {
    return [{ side: "S", center: 0, halfWidth: 3.8 }];
  }
  return [
    { side: "S", center: 0, halfWidth: 3.1 },
    { side: "E", center: 6.8, halfWidth: 2.4 },
  ];
}

const SHARED_PAINT_MAT = new THREE.MeshStandardMaterial({ color: "#e8eef5", roughness: 0.82 });
const SHARED_CURB_YEL_MAT = new THREE.MeshStandardMaterial({ color: "#d99b1e", roughness: 0.85 });
const SHARED_CURB_BLK_MAT = new THREE.MeshStandardMaterial({ color: "#22262b", roughness: 0.85 });
const SHARED_CURB_CONCRETE_MAT = new THREE.MeshStandardMaterial({ color: "#68645c", roughness: 0.88 });

const InstancedRoadMarkingsAndCurbs3D = memo(function InstancedRoadMarkingsAndCurbs3D({
  entranceMode,
}: {
  entranceMode: NeighborhoodEntranceMode;
}) {
  const paintRef = useRef<THREE.InstancedMesh | null>(null);
  const curbYelRef = useRef<THREE.InstancedMesh | null>(null);
  const curbBlkRef = useRef<THREE.InstancedMesh | null>(null);
  const cornerRef = useRef<THREE.InstancedMesh | null>(null);

  const layout = useMemo(() => {
    const cuts = getEntranceCuts(entranceMode);
    const isCut = (side: "S" | "E", pos: number, halfLen: number) =>
      cuts.some((c) => c.side === side && Math.abs(pos - c.center) < c.halfWidth + halfLen * 0.45);

    const paintBoxes: [number, number, number, number, number, number][] = [];
    const intersections: [number, number][] = [
      [-21.0, 17.9],
      [21.0, 17.9],
      [-21.0, -17.9],
      [21.0, -17.9],
    ];
    const stripes = [-1.9, -1.14, -0.38, 0.38, 1.14, 1.9];
    for (const [ix, iz] of intersections) {
      for (const s of stripes) {
        paintBoxes.push([ix - 3.85, 0.021, iz + s, 1.25, 0.012, 0.42]);
        paintBoxes.push([ix + 3.85, 0.021, iz + s, 1.25, 0.012, 0.42]);
        paintBoxes.push([ix + s, 0.021, iz - 3.85, 0.42, 0.012, 1.25]);
        paintBoxes.push([ix + s, 0.021, iz + 3.85, 0.42, 0.012, 1.25]);
      }
      paintBoxes.push([ix - 4.88, 0.022, iz + 1.38, 0.32, 0.012, 2.35]);
      paintBoxes.push([ix + 4.88, 0.022, iz - 1.38, 0.32, 0.012, 2.35]);
      paintBoxes.push([ix - 1.38, 0.022, iz - 4.88, 2.35, 0.012, 0.32]);
      paintBoxes.push([ix + 1.38, 0.022, iz + 4.88, 2.35, 0.012, 0.32]);
    }

    const yelCurbs: [number, number, number, number, number, number][] = [];
    const blkCurbs: [number, number, number, number, number, number][] = [];
    const hXs = [-15.6, -11.7, -7.8, -3.9, 0, 3.9, 7.8, 11.7, 15.6];
    hXs.forEach((cx, ci) => {
      const dst = ci % 2 === 0 ? yelCurbs : blkCurbs;
      if (!isCut("S", cx, 1.93)) dst.push([cx, 0.045, 15.05, 3.86, 0.09, 0.18]);
      dst.push([cx, 0.045, -15.05, 3.86, 0.09, 0.18]);
      dst.push([cx, 0.04, 20.76, 3.86, 0.08, 0.18]);
      dst.push([cx, 0.04, -20.76, 3.86, 0.08, 0.18]);
    });
    const vZs = [-12.6, -8.4, -4.2, 0, 4.2, 8.4, 12.6];
    vZs.forEach((cz, ci) => {
      const dst = ci % 2 === 0 ? yelCurbs : blkCurbs;
      dst.push([-18.15, 0.045, cz, 0.18, 0.09, 4.16]);
      if (!isCut("E", cz, 2.08)) dst.push([18.15, 0.045, cz, 0.18, 0.09, 4.16]);
      dst.push([-23.86, 0.04, cz, 0.18, 0.08, 4.16]);
      dst.push([23.86, 0.04, cz, 0.18, 0.08, 4.16]);
    });

    const corners: [number, number, number, number][] = [
      [-17.85, 0.048, 14.75, Math.PI * 0.25],
      [17.85, 0.048, 14.75, -Math.PI * 0.25],
      [-17.85, 0.048, -14.75, -Math.PI * 0.25],
      [17.85, 0.048, -14.75, Math.PI * 0.25],
      [-24.16, 0.044, 21.06, Math.PI * 0.25],
      [24.16, 0.044, 21.06, -Math.PI * 0.25],
      [-24.16, 0.044, -21.06, -Math.PI * 0.25],
      [24.16, 0.044, -21.06, Math.PI * 0.25],
    ];

    return { paintBoxes, yelCurbs, blkCurbs, corners, cuts };
  }, [entranceMode]);

  useEffect(() => {
    const fill = (mesh: THREE.InstancedMesh | null, list: [number, number, number, number, number, number][]) => {
      if (!mesh) return;
      for (let i = 0; i < list.length; i++) {
        const [x, y, z, sx, sy, sz] = list[i];
        _instDummy.position.set(x, y, z);
        _instDummy.rotation.set(0, 0, 0);
        _instDummy.scale.set(sx, sy, sz);
        _instDummy.updateMatrix();
        mesh.setMatrixAt(i, _instDummy.matrix);
      }
      mesh.count = list.length;
      mesh.instanceMatrix.needsUpdate = true;
    };
    fill(paintRef.current, layout.paintBoxes);
    fill(curbYelRef.current, layout.yelCurbs);
    fill(curbBlkRef.current, layout.blkCurbs);
    if (cornerRef.current) {
      layout.corners.forEach(([x, y, z, ry], i) => {
        _instDummy.position.set(x, y, z);
        _instDummy.rotation.set(0, ry, 0);
        _instDummy.scale.set(1.15, 0.092, 0.36);
        _instDummy.updateMatrix();
        cornerRef.current!.setMatrixAt(i, _instDummy.matrix);
      });
      cornerRef.current.count = layout.corners.length;
      cornerRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [layout]);

  return (
    <group>
      <instancedMesh ref={paintRef} args={[SHARED_UNIT_BOX_GEO, SHARED_PAINT_MAT, layout.paintBoxes.length]} frustumCulled={false} />
      <instancedMesh ref={curbYelRef} args={[SHARED_UNIT_BOX_GEO, SHARED_CURB_YEL_MAT, Math.max(1, layout.yelCurbs.length)]} frustumCulled={false} />
      <instancedMesh ref={curbBlkRef} args={[SHARED_UNIT_BOX_GEO, SHARED_CURB_BLK_MAT, Math.max(1, layout.blkCurbs.length)]} frustumCulled={false} />
      <instancedMesh ref={cornerRef} args={[SHARED_UNIT_BOX_GEO, SHARED_CURB_CONCRETE_MAT, layout.corners.length]} frustumCulled={false} />
      {layout.cuts.map((cut, idx) =>
        cut.side === "S" ? (
          <group key={`apron_s_${idx}`}>
            <Part
              p={[cut.center, 0.028, 14.35]}
              s={[cut.halfWidth * 2, 0.036, 2.25]}
              c={cut.isPedestrian ? "#7c6d63" : "#2b3036"}
              rough={0.9}
              castShadow={false}
            />
            <Part
              p={[cut.center, 0.022, 15.22]}
              s={[cut.halfWidth * 2 + 1.2, 0.026, 0.82]}
              c={cut.isPedestrian ? "#6f645c" : "#343940"}
              rough={0.88}
              castShadow={false}
            />
            {!cut.isPedestrian && (
              <>
                <Part p={[cut.center - cut.halfWidth - 0.14, 0.048, 14.8]} s={[0.22, 0.08, 0.72]} c="#d99b1e" rough={0.84} castShadow={false} />
                <Part p={[cut.center + cut.halfWidth + 0.14, 0.048, 14.8]} s={[0.22, 0.08, 0.72]} c="#d99b1e" rough={0.84} castShadow={false} />
              </>
            )}
          </group>
        ) : (
          <group key={`apron_e_${idx}`}>
            <Part p={[17.35, 0.028, cut.center]} s={[2.35, 0.036, cut.halfWidth * 2]} c="#2b3036" rough={0.9} castShadow={false} />
            <Part p={[18.28, 0.022, cut.center]} s={[0.85, 0.026, cut.halfWidth * 2 + 1.1]} c="#343940" rough={0.88} castShadow={false} />
            <Part p={[17.9, 0.048, cut.center - cut.halfWidth - 0.14]} s={[0.72, 0.08, 0.22]} c="#d99b1e" rough={0.84} castShadow={false} />
            <Part p={[17.9, 0.048, cut.center + cut.halfWidth + 0.14]} s={[0.72, 0.08, 0.22]} c="#d99b1e" rough={0.84} castShadow={false} />
          </group>
        ),
      )}
    </group>
  );
});

const RingTrafficSystem3D = memo(function RingTrafficSystem3D({vehicles, isNight, signalRef, shadowTex, headlightTex,}: {vehicles: RingTrafficDef[]; isNight: boolean; signalRef: React.MutableRefObject<TrafficSignalState>; shadowTex: THREE.CanvasTexture; headlightTex: THREE.CanvasTexture;}) {
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const simRef = useRef<VehicleSimState[]>([]);
  const prevSigRef = useRef<{ h: SignalColor | ""; v: SignalColor | "" }>({ h: "", v: "" });
  if (simRef.current.length !== vehicles.length) {simRef.current = vehicles.map((v, idx) => simRef.current[idx] ? simRef.current[idx] : { coord: v.startPos, speed: v.speed * 0.6 });}
  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    signalRef.current.cycleT = (signalRef.current.cycleT + dt) % CYCLE_LEN;
    const sig = computeSignalState(signalRef.current.cycleT);
    signalRef.current.hSignal = sig.h;
    signalRef.current.vSignal = sig.v;
    if (prevSigRef.current.h !== sig.h || prevSigRef.current.v !== sig.v) {
      prevSigRef.current.h = sig.h;
      prevSigRef.current.v = sig.v;
      const mats = getSharedSignalMats();
      mats.hRed.emissiveIntensity = sig.h === "red" ? 2.8 : 0.08;
      mats.hYel.emissiveIntensity = sig.h === "yellow" ? 2.8 : 0.08;
      mats.hGrn.emissiveIntensity = sig.h === "green" ? 2.8 : 0.08;
      mats.vRed.emissiveIntensity = sig.v === "red" ? 2.8 : 0.08;
      mats.vYel.emissiveIntensity = sig.v === "yellow" ? 2.8 : 0.08;
      mats.vGrn.emissiveIntensity = sig.v === "green" ? 2.8 : 0.08;
    }
    const sims = simRef.current;
    const n = vehicles.length;
    for (let i = 0; i < n; i++) {
      const def = vehicles[i];
      const st = sims[i];
      const span = def.max - def.min;
      const halfLen = def.length * 0.5;
      let targetSpeed = def.speed;
      let minBumperGap = 999;
      let aheadSpeed = def.speed;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const other = vehicles[j];
        if (other.axis !== def.axis || other.dir !== def.dir) continue;
        if (Math.abs(other.fixed - def.fixed) > 0.4) continue;
        const otherSt = sims[j];
        let rawDeltaPos = (otherSt.coord - st.coord) * def.dir;
        if (rawDeltaPos <= 0) rawDeltaPos += span;
        const bumperGap = rawDeltaPos - halfLen - other.length * 0.5;
        if (bumperGap < minBumperGap) {minBumperGap = bumperGap; aheadSpeed = otherSt.speed;}
      }
      if (minBumperGap < 1.9) {targetSpeed = 0;} else if (minBumperGap < 7.8) {const factor = (minBumperGap - 1.9) / 5.9; targetSpeed = Math.min(targetSpeed, Math.max(aheadSpeed * 0.95, def.speed * factor));}
      const axisSig = def.axis === "H" ? sig.h : sig.v;
      if (axisSig !== "green") {
        const stopLines = def.axis === "H" ? def.dir === 1 ? H_STOP_POS : H_STOP_NEG : def.dir === 1 ? V_STOP_POS : V_STOP_NEG;
        const frontBumper = st.coord + def.dir * halfLen;
        for (let k = 0; k < stopLines.length; k++) {
          const stopLine = stopLines[k];
          const distToStop = (stopLine - frontBumper) * def.dir;
          if (distToStop >= -0.2 && distToStop < 9.2) {
            if (distToStop < 0.75) {targetSpeed = 0;} else {const brakeRatio = Math.max(0, (distToStop - 0.55) / 8.65); targetSpeed = Math.min(targetSpeed, def.speed * brakeRatio * brakeRatio * 1.15);}
          }
        }
      }
      const accelLambda = targetSpeed < st.speed ? 6.8 : 2.9;
      st.speed = THREE.MathUtils.damp(st.speed, targetSpeed, accelLambda, dt);
      if (st.speed < 0.04 && targetSpeed === 0) st.speed = 0;
      let next = st.coord + def.dir * st.speed * dt;
      if (next > def.max) next -= span;
      if (next < def.min) next += span;
      st.coord = next;
      const g = groupRefs.current[i];
      if (g) {if (def.axis === "H") {g.position.set(next, 0.025, def.fixed);} else {g.position.set(def.fixed, 0.025, next);}}
    }
  });
  return (
    <group>
      {vehicles.map((def, i) => {
        const rotY = def.axis === "H" ? def.dir === 1 ? 0 : Math.PI : def.dir === 1 ? -Math.PI / 2 : Math.PI / 2;
        const initPos: [number, number, number] = def.axis === "H" ? [def.startPos, 0.025, def.fixed] : [def.fixed, 0.025, def.startPos];
        const shadowW = def.length * 1.12;
        const shadowD = def.variant === "motorbike" ? 1.15 : 2.15;
        return (
          <group key={def.id} ref={(el) => {groupRefs.current[i] = el;}} position={initPos} >
            <EmpireVehicle3D variant={def.variant} color={def.color} rotY={rotY} isNight={isNight} isEmergency={def.isEmergency} />
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, rotY]}> <planeGeometry args={[shadowW, shadowD]} /> <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} /> </mesh>
            {isNight && (
              <group rotation={[0, rotY, 0]}>
                <mesh position={[def.length * 0.5 + 2.45, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]} >
                  <planeGeometry args={[4.9, def.variant === "motorbike" ? 1.5 : 2.5]} />
                  <meshBasicMaterial map={headlightTex} color="#fef3c7" transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
});

const CONTRABAND_DROPS: [number, number, number, string][] = [
  [-15.65, 12.55, 0.25, "#dc2626"],
  [-6.2, 12.6, -0.18, "#16a34a"],
  [5.8, 12.55, 0.32, "#eab308"],
  [15.65, 12.5, -0.24, "#1d4ed8"],
  [-15.65, -12.55, 0.15, "#dc2626"],
  [-4.2, -12.6, -0.22, "#eab308"],
  [7.4, -12.55, 0.28, "#16a34a"],
  [15.65, -12.55, -0.35, "#1d4ed8"],
  [-15.65, -4.4, 0.4, "#dc2626"],
  [-15.65, 5.2, -0.3, "#eab308"],
  [15.65, -5.6, 0.2, "#16a34a"],
  [15.65, 4.8, -0.4, "#dc2626"],
  [-26.2, -14.2, 0.3, "#1d4ed8"],
  [-26.2, 12.2, 0.18, "#16a34a"],
  [26.2, -13.6, -0.28, "#eab308"],
  [26.2, 1.4, 0.35, "#dc2626"],
  [-14.5, 23.4, 0.22, "#dc2626"],
  [4.8, 23.4, -0.25, "#16a34a"],
  [-14.0, -23.3, -0.18, "#1d4ed8"],
  [3.4, -23.3, 0.3, "#dc2626"],
];

export const FlatHQNeighborhood3D = memo(function FlatHQNeighborhood3D({
  isNight,
  highHeat = false,
  entranceMode = "hq",
}: {
  isNight: boolean;
  highHeat?: boolean;
  entranceMode?: NeighborhoodEntranceMode;
}) {
  const perf = useMapPerfProfile();
  const liteMode = perf.isMobile || perf.isLowSpec || perf.isSoft;
  const signalRef = useRef<TrafficSignalState>({cycleT: 0, hSignal: "green", vSignal: "red",});
  const textures = useMemo(() => getNeighborhoodTextures(), []);
  const terrainTex = useMemo(() => getCachedTerrainDirtTex(isNight), [isNight]);
  const trafficList = useMemo(() => {
    const base = perf.isSoft
      ? RING_TRAFFIC.slice(0, 3)
      : liteMode
        ? RING_TRAFFIC.filter((_, idx) => idx % 2 === 0)
        : RING_TRAFFIC;
    if (!highHeat) return base;
    return [
      ...base,
      {id: "tr_police_patrol", variant: "police", color: "#f8fafc", axis: "H" as const, fixed: 16.5, dir: -1 as const, min: -35, max: 35, speed: 7.2, startPos: -8, length: VEHICLE_LEN.police, isEmergency: true,},
    ];
  }, [highHeat, liteMode, perf.isSoft]);
  const activePeds = useMemo(() => {
    if (perf.isSoft) return [];
    if (liteMode) return STREET_PEDESTRIANS.filter((_, idx) => idx % 3 === 0);
    return STREET_PEDESTRIANS;
  }, [liteMode, perf.isSoft]);
  const activeDrops = useMemo(() => {
    const cuts = getEntranceCuts(entranceMode);
    const filtered = CONTRABAND_DROPS.filter(([cx, cz]) => {
      if (cz > 11.5 && cz < 14.5) {
        return !cuts.some((c) => c.side === "S" && Math.abs(cx - c.center) < c.halfWidth + 1.1);
      }
      if (cx > 14.5 && cx < 17.5) {
        return !cuts.some((c) => c.side === "E" && Math.abs(cz - c.center) < c.halfWidth + 1.1);
      }
      return true;
    });
    return liteMode ? filtered.filter((_, idx) => idx % 3 === 0) : filtered;
  }, [entranceMode, liteMode]);
  const southCenterLampX = entranceMode === "syndicate" ? 0 : -4.6;
  const roadRoughnessVal = isNight ? 0.72 : 0.86;
  const roadMetalVal = isNight ? 0.08 : 0.03;
  return (
    <group>
      <StaticMatrixFreezer freezeKey={`nb_static_${isNight ? 1 : 0}_${entranceMode}_${liteMode ? 1 : 0}`}>
        <group>
          <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow> <planeGeometry args={[175, 175]} /> <meshStandardMaterial map={terrainTex} roughness={0.96} metalness={0.0} /> </mesh>
          <mesh position={[0, -0.04, 0]} receiveShadow><boxGeometry args={[36.4, 0.14, 30.2]} /><meshStandardMaterial map={textures.sidewalkTex} roughness={0.88} /></mesh>
          <mesh position={[0, -0.05, -27.0]} receiveShadow><boxGeometry args={[74.0, 0.14, 12.6]} /><meshStandardMaterial map={textures.sidewalkTex} roughness={0.9} /></mesh>
          <mesh position={[0, -0.05, 26.5]} receiveShadow><boxGeometry args={[74.0, 0.14, 11.6]} /><meshStandardMaterial map={textures.sidewalkTex} roughness={0.9} /></mesh>
          <mesh position={[-30.0, -0.05, 0]} receiveShadow><boxGeometry args={[12.4, 0.14, 41.4]} /><meshStandardMaterial map={textures.sidewalkTex} roughness={0.9} /></mesh>
          <mesh position={[30.0, -0.05, 0]} receiveShadow><boxGeometry args={[12.4, 0.14, 41.4]} /><meshStandardMaterial map={textures.sidewalkTex} roughness={0.9} /></mesh>
          {[17.9, -17.9].map((rz) => (
            <React.Fragment key={`road_h_${rz}`}>
              <mesh position={[0, 0.012, rz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[36.4, 5.6]} />
                <meshStandardMaterial map={textures.roadCenterH} roughnessMap={textures.roadRoughH} roughness={roadRoughnessVal} metalness={roadMetalVal} />
              </mesh>
              <mesh position={[-30.4, 0.012, rz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[13.2, 5.6]} />
                <meshStandardMaterial map={textures.roadStubH} roughness={roadRoughnessVal} metalness={roadMetalVal} />
              </mesh>
              <mesh position={[30.4, 0.012, rz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[13.2, 5.6]} />
                <meshStandardMaterial map={textures.roadStubH} roughness={roadRoughnessVal} metalness={roadMetalVal} />
              </mesh>
            </React.Fragment>
          ))}
          {[-21.0, 21.0].map((rx) => (
            <React.Fragment key={`road_v_${rx}`}>
              <mesh position={[rx, 0.012, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
                <planeGeometry args={[30.2, 5.6]} />
                <meshStandardMaterial map={textures.roadCenterV} roughnessMap={textures.roadRoughV} roughness={roadRoughnessVal} metalness={roadMetalVal} />
              </mesh>
              <mesh position={[rx, 0.012, -27.1]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
                <planeGeometry args={[12.8, 5.6]} />
                <meshStandardMaterial map={textures.roadStubV} roughness={roadRoughnessVal} metalness={roadMetalVal} />
              </mesh>
              <mesh position={[rx, 0.012, 27.1]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
                <planeGeometry args={[12.8, 5.6]} />
                <meshStandardMaterial map={textures.roadStubV} roughness={roadRoughnessVal} metalness={roadMetalVal} />
              </mesh>
            </React.Fragment>
          ))}
          {[[-21.0, 17.9], [21.0, 17.9], [-21.0, -17.9], [21.0, -17.9],].map(([ix, iz], idx) => (
            <mesh key={`ix_${idx}`} position={[ix, 0.013, iz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[5.62, 5.62]} />
              <meshStandardMaterial map={textures.intersectionTex} roughness={roadRoughnessVal} metalness={roadMetalVal} />
            </mesh>
          ))}
          <InstancedRoadMarkingsAndCurbs3D entranceMode={entranceMode} />
          <StormDrainGrate3D p={[-9.5, 0, 15.32]} />
          <StormDrainGrate3D p={[9.5, 0, 15.32]} />
          <StormDrainGrate3D p={[-9.5, 0, -15.32]} />
          <StormDrainGrate3D p={[9.5, 0, -15.32]} />
          <StormDrainGrate3D p={[-18.42, 0, -6.5]} rotY={Math.PI / 2} />
          <StormDrainGrate3D p={[18.42, 0, 6.5]} rotY={Math.PI / 2} />
          <TrafficLightPole3D p={[-17.9, 0, 14.82]} rotY={0} axis="H" />
          <TrafficLightPole3D p={[-24.1, 0, 21.02]} rotY={Math.PI / 2} axis="V" />
          <TrafficLightPole3D p={[17.9, 0, 14.82]} rotY={-Math.PI / 2} axis="V" />
          <TrafficLightPole3D p={[24.1, 0, 21.02]} rotY={Math.PI} axis="H" />
          <TrafficLightPole3D p={[-17.9, 0, -14.82]} rotY={Math.PI / 2} axis="V" />
          <TrafficLightPole3D p={[-24.1, 0, -21.02]} rotY={0} axis="H" />
          <TrafficLightPole3D p={[17.9, 0, -14.82]} rotY={Math.PI} axis="H" />
          <TrafficLightPole3D p={[24.1, 0, -21.02]} rotY={-Math.PI / 2} axis="V" />
          {NEIGHBOR_BUILDINGS.map((b) => (<NeighborBuilding3D key={b.id} b={b} isLit={isNight} wallTex={textures.wallTex} roofTex={textures.roofTex} />))}
          <StreetLampPole3D p={[-10.2, 0, 14.8]} rotY={0} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[southCenterLampX, 0, 14.8]} rotY={0} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[10.2, 0, 14.8]} rotY={0} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[-10.2, 0, -14.8]} rotY={Math.PI} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[10.2, 0, -14.8]} rotY={Math.PI} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[-17.88, 0, -5.5]} rotY={-Math.PI / 2} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[-17.88, 0, 5.5]} rotY={-Math.PI / 2} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[17.88, 0, -5.5]} rotY={Math.PI / 2} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[17.88, 0, 11.2]} rotY={Math.PI / 2} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[-13.5, 0, 21.05]} rotY={Math.PI} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[13.5, 0, 21.05]} rotY={Math.PI} isLit={isNight} glowTex={textures.glowTex} />
          <StreetLampPole3D p={[0, 0, -21.05]} rotY={0} isLit={isNight} glowTex={textures.glowTex} />
          <UtilityPolesAndWires3D />
          <BusStopShelter3D p={[-11.0, 0, 23.3]} rotY={Math.PI} isLit={isNight} />
          <BusStopShelter3D p={[10.5, 0, -23.3]} rotY={0} isLit={isNight} />
          <StreetFoodStall3D p={[0.2, 0, 23.4]} rotY={Math.PI} canopyColor="#dc2626" isLit={isNight} glowTex={textures.glowTex} />
          <StreetFoodStall3D p={[-26.2, 0, 8.2]} rotY={Math.PI / 2} canopyColor="#eab308" isLit={isNight} glowTex={textures.glowTex} />
          <StreetFoodStall3D p={[26.2, 0, -7.8]} rotY={-Math.PI / 2} canopyColor="#16a34a" isLit={isNight} glowTex={textures.glowTex} />
          {[[-19.5, 23.3, "#dc2626"], [8.8, 23.3, "#eab308"], [-26.2, -8.5, "#16a34a"], [26.2, 7.6, "#2563eb"],].map(([ux, uz, col], ui) => (
            <group key={ui} position={[ux as number, 0, uz as number]}>
              <Part p={[0, 1.15, 0]} s={[0.08, 2.3, 0.08]} c="#334155" metal={0.65} />
              <mesh position={[0, 2.34, 0]} castShadow><coneGeometry args={[1.28, 0.46, 6]} /><meshStandardMaterial color={col as string} roughness={0.76} /></mesh>
              <Part p={[0, 0.42, 0]} s={[1.1, 0.84, 0.72]} c="#7c5530" rough={0.86} />
            </group>
          ))}
          {[
            { variant: "sedan", color: "#991b1b", p: [-19.8, 0.03, -23.1] as [number, number, number], rotY: 0 },
            { variant: "motorbike", color: "#2563eb", p: [14.5, 0.03, 23.1] as [number, number, number], rotY: -0.4 },
            { variant: "motorbike", color: "#f59e0b", p: [16.1, 0.03, 23.2] as [number, number, number], rotY: -0.2 },
            { variant: "tuk_tuk", color: "#15803d", p: [-26.2, 0.03, -0.4] as [number, number, number], rotY: Math.PI / 2 },
          ].map((pv, pi) => (
            <group key={`parked_${pi}`} position={pv.p}>
              <EmpireVehicle3D variant={pv.variant} color={pv.color} rotY={pv.rotY} isNight={false} withRider={false} />
              <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, pv.rotY]}>
                <planeGeometry args={[pv.variant === "motorbike" ? 2.2 : 4.2, pv.variant === "motorbike" ? 1.1 : 2.1]} />
                <meshBasicMaterial map={textures.shadowTex} transparent opacity={0.55} depthWrite={false} />
              </mesh>
            </group>
          ))}
          <CanopyTree position={[-26.2, 0, -18.5]} scale={1.05} />
          <CanopyTree position={[26.2, 0, -18.5]} scale={0.96} />
          <CanopyTree position={[-26.2, 0, 18.6]} scale={1.0} />
          <CanopyTree position={[26.2, 0, 18.6]} scale={0.94} />
          <TropicalPalm3D position={[-22.2, 0, 25.4]} scale={1.02} rotY={0.4} />
          <TropicalPalm3D position={[21.8, 0, 25.4]} scale={0.96} rotY={2.1} />
          <TropicalPalm3D position={[-23.8, 0, -25.8]} scale={1.06} rotY={1.1} />
          <TropicalPalm3D position={[24.4, 0, -25.6]} scale={0.98} rotY={3.8} />
          <StreetDumpster3D p={[-15.7, 0, -9.4]} rotY={Math.PI / 2} color="#1e4d3b" />
          <StreetDumpster3D p={[15.7, 0, 9.6]} rotY={-Math.PI / 2} color="#3b4554" />
          <StreetDumpster3D p={[-26.2, 0, 15.2]} rotY={0} color="#7c2d12" />
          <StreetDumpster3D p={[26.2, 0, -16.4]} rotY={Math.PI} color="#1e4d3b" />
          <FireHydrant3D p={[-17.85, 0, 11.4]} />
          <FireHydrant3D p={[17.85, 0, -11.4]} />
          <FireHydrant3D p={[-5.4, 0, 21.1]} />
          {[[-17.88, 13.1], [-16.05, 14.82], [17.88, 13.1], [16.05, 14.82], [-17.88, -13.1], [-16.05, -14.82], [17.88, -13.1], [16.05, -14.82],].map(([bx, bz], bi) => (<SafetyBollard3D key={`bollard_${bi}`} p={[bx, 0, bz]} />))}
          {[[26.4, 11.2], [26.4, 12.1], [26.4, 13.0],].map(([tx, tz], ti) => (
            <group key={`vulc_tire_${ti}`} position={[tx, 0, tz]}>
              {[0.12, 0.34, 0.56].map((ty, k) => (<mesh key={k} position={[0, ty, 0]} castShadow> <cylinderGeometry args={[0.32, 0.32, 0.2, 12]} /> <meshStandardMaterial color="#18181b" roughness={0.86} /> </mesh>))}
            </group>
          ))}
          {activeDrops.map(([cx, cz, ry, stripe], idx) => (
            <group key={`contraband_drop_${idx}`} position={[cx, 0, cz]} rotation={[0, ry, 0]} >
              <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}> <circleGeometry args={[0.88, 10]} /> <meshBasicMaterial map={textures.shadowTex} transparent opacity={0.48} depthWrite={false} /> </mesh>
              <Part p={[0, 0.06, 0]} s={[1.02, 0.12, 0.82]} c="#4c3520" rough={0.94} />
              <Part p={[-0.08, 0.42, 0]} s={[0.8, 0.58, 0.66]} c="#684b2c" rough={0.9} />
              <Part p={[-0.08, 0.42, 0.34]} s={[0.6, 0.14, 0.02]} c={stripe} rough={0.72} castShadow={false} />
              <Part p={[-0.08, 0.42, -0.34]} s={[0.6, 0.14, 0.02]} c={stripe} rough={0.72} castShadow={false} />
              {idx % 2 === 0 ? (
                <>
                  <Part p={[-0.12, 0.8, 0]} s={[0.42, 0.2, 0.3]} c="#e2e8f0" rough={0.86} />
                  <Part p={[-0.12, 0.8, 0]} s={[0.44, 0.05, 0.32]} c="#92400e" rough={0.75} castShadow={false} />
                </>
              ) : (
                <Part p={[-0.08, 0.62, 0]} s={[0.86, 0.34, 0.72]} c="#1e3a8a" rough={0.74} />
              )}
              <mesh position={[0.58, 0.36, 0.16]} castShadow>
                <cylinderGeometry args={[0.22, 0.22, 0.72, 10]} />
                <meshStandardMaterial color={idx % 3 === 0 ? "#7c2d12" : "#334155"} metalness={0.44} roughness={0.66} />
              </mesh>
            </group>
          ))}
        </group>
      </StaticMatrixFreezer>
      {!perf.isSoft && (
        <>
          <StreetIdleCitizen3D seed="bus_commuter_1" gender="female" p={[-11.8, 0.035, 22.85]} rotY={Math.PI} pose="idle" phase={0.4} />
          <StreetIdleCitizen3D seed="kebab_vendor_s" gender="male" p={[0.3, 0.035, 24.3]} rotY={Math.PI} pose="work" phase={0.9} />
          {!liteMode && (
            <>
              <StreetIdleCitizen3D seed="bus_commuter_2" gender="male" p={[-9.9, 0.035, 22.85]} rotY={Math.PI * 0.92} pose="chill" phase={1.7} />
              <StreetIdleCitizen3D seed="bus_commuter_3" gender="male" p={[10.8, 0.035, -22.85]} rotY={0.15} pose="idle" phase={2.5} />
              <StreetIdleCitizen3D seed="waakye_vendor_w" gender="female" p={[-27.1, 0.035, 8.2]} rotY={Math.PI / 2} pose="work" phase={2.1} />
            </>
          )}
        </>
      )}
      {activePeds.map((ped, idx) => (<StreetPedestrian3D key={ped.id} def={ped} idx={idx} signalRef={signalRef} />))}
      <RingTrafficSystem3D vehicles={trafficList} isNight={isNight} signalRef={signalRef} shadowTex={textures.shadowTex} headlightTex={textures.headlightTex} />
      <CompoundAAANatureProps
        position={[-0.6, 0.04, 28.2]}
        scale={0.82}
        rotationY={Math.PI}
        compact
      />
    </group>
  );
});
