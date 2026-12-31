import * as THREE from "three";
import { PAL } from "../minigames/miniGameMapWorld";

export const CHUNK_SIZE = 56;
export const ROAD_W = 16;
export const HALF_ROAD = ROAD_W * 0.5;
export const SIDEWALK_PAD = 2.6;
export const CAM_OFF_X = 28;
export const CAM_OFF_Y = 34;
export const CAM_OFF_Z = 28;

export function hash2D(ix, iz, salt = 0) {
  let h = (ix * 374761393 + iz * 668265263 + salt * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function isOpenFieldChunk(cx, cz) {
  if (cx === 0 && cz === 0) return false;
  if (Math.abs(cx) <= 1 && Math.abs(cz) <= 1) {
    return hash2D(cx, cz, 777) > 0.35;
  }
  const gx = Math.floor((cx + 1) / 2);
  const gz = Math.floor((cz + 1) / 2);
  const patch = hash2D(gx, gz, 513);
  const local = hash2D(cx, cz, 777);
  return patch * 0.65 + local * 0.35 > 0.48;
}

export function createRoadTileTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = PAL.asphalt || "#1a1a22";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 197) % 512;
    const y = (i * 353) % 512;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.14)";
    ctx.fillRect(x, y, 2, 2);
  }
  const rFrac = ROAD_W / CHUNK_SIZE;
  const roadPx = Math.round(512 * rFrac);
  const start = Math.round((512 - roadPx) * 0.5);
  const end = start + roadPx;
  const drawQuad = (x, y, w, h) => {
    ctx.fillStyle = PAL.sidewalk || "#e6decb";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PAL.curb || "#14141a";
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = "#dfd4bc";
    ctx.fillRect(x + 14, y + 14, Math.max(2, w - 28), Math.max(2, h - 28));
  };
  drawQuad(0, 0, start, start);
  drawQuad(end, 0, 512 - end, start);
  drawQuad(0, end, start, 512 - end);
  drawQuad(end, end, 512 - end, 512 - end);
  ctx.fillStyle = "#eab308";
  ctx.fillRect(start + 5, 0, 3, start - 14);
  ctx.fillRect(end - 8, 0, 3, start - 14);
  ctx.fillRect(start + 5, end + 14, 3, 512 - end - 14);
  ctx.fillRect(end - 8, end + 14, 3, 512 - end - 14);
  ctx.fillRect(0, start + 5, start - 14, 3);
  ctx.fillRect(0, end - 8, start - 14, 3);
  ctx.fillRect(end + 14, start + 5, 512 - end - 14, 3);
  ctx.fillRect(end + 14, end - 8, 512 - end - 14, 3);

  ctx.fillStyle = "#e2e8f0";
  for (let p = 8; p < start - 34; p += 26) {
    ctx.fillRect(254, p, 4, 14);
    ctx.fillRect(254, 512 - p - 14, 4, 14);
    ctx.fillRect(p, 254, 14, 4);
    ctx.fillRect(512 - p - 14, 254, 14, 4);
  }
  ctx.fillRect(254, start - 32, 4, 16);
  ctx.fillRect(254, end + 16, 4, 16);
  ctx.fillRect(start - 32, 254, 16, 4);
  ctx.fillRect(end + 16, 254, 16, 4);

  ctx.fillStyle = "rgba(245, 247, 250, 0.85)";
  const halfLaneW = 256 - start - 12;
  ctx.fillRect(start + 8, start - 20, halfLaneW, 5);
  ctx.fillRect(258, end + 15, halfLaneW, 5);
  ctx.fillRect(start - 20, 258, 5, halfLaneW);
  ctx.fillRect(end + 15, start + 8, 5, halfLaneW);

  ctx.fillStyle = "rgba(245, 239, 225, 0.78)";
  for (let s = start + 14; s < end - 14; s += 16) {
    ctx.fillRect(s, start - 12, 8, 12);
    ctx.fillRect(s, end, 8, 12);
    ctx.fillRect(start - 12, s, 12, 8);
    ctx.fillRect(end, s, 12, 8);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createFieldTileTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#3f6d3f";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 197 + (i % 7) * 31) % 512;
    const y = (i * 353 + (i % 5) * 43) % 512;
    ctx.fillStyle = i % 3 === 0 ? "rgba(115, 160, 74, 0.28)" : i % 3 === 1 ? "rgba(38, 72, 36, 0.26)" : "rgba(148, 128, 78, 0.14)";
    ctx.fillRect(x, y, 4 + (i % 5), 4 + (i % 4));
  }
  const rFrac = ROAD_W / CHUNK_SIZE;
  const roadPx = Math.round(512 * rFrac);
  const start = Math.round((512 - roadPx) * 0.5);
  const end = start + roadPx;
  ctx.fillStyle = "rgba(122, 102, 68, 0.52)";
  ctx.fillRect(start - 14, 0, roadPx + 28, 512);
  ctx.fillRect(0, start - 14, 512, roadPx + 28);
  ctx.fillStyle = "#2b2d34";
  ctx.fillRect(start, 0, roadPx, 512);
  ctx.fillRect(0, start, 512, roadPx);
  for (let i = 0; i < 900; i++) {
    const rx = start + ((i * 89) % roadPx);
    const ry = (i * 211) % 512;
    ctx.fillStyle = i % 2 === 0 ? "rgba(180,165,130,0.08)" : "rgba(0,0,0,0.12)";
    ctx.fillRect(rx, ry, 2, 2);
    ctx.fillRect(ry, rx, 2, 2);
  }
  ctx.fillStyle = "#eab308";
  ctx.fillRect(start + 4, 0, 3, start - 6);
  ctx.fillRect(end - 7, 0, 3, start - 6);
  ctx.fillRect(start + 4, end + 6, 3, 512 - end - 6);
  ctx.fillRect(end - 7, end + 6, 3, 512 - end - 6);
  ctx.fillRect(0, start + 4, start - 6, 3);
  ctx.fillRect(0, end - 7, start - 6, 3);
  ctx.fillRect(end + 6, start + 4, 512 - end - 6, 3);
  ctx.fillRect(end + 6, end - 7, 512 - end - 6, 3);

  ctx.fillStyle = "#e2e8f0";
  for (let p = 8; p < start - 16; p += 28) {
    ctx.fillRect(254, p, 4, 14);
    ctx.fillRect(254, 512 - p - 14, 4, 14);
    ctx.fillRect(p, 254, 14, 4);
    ctx.fillRect(512 - p - 14, 254, 14, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createNeonSignTexture(label, accentHex) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0b0e16";
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = accentHex;
  ctx.font = "900 28px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const CIVILIAN_SPECS = [
  { name: "Accra Yellow Taxi", style: "sedan", speed: 24.5, handling: 3.1, armor: 90, width: 1.82, length: 3.65, height: 1.16, bodyColor: "#eab308", accentColor: "#18181b", roofColor: "#ca8a04", openTop: false },
  { name: "Accra Trotro", style: "suv", speed: 22.5, handling: 2.7, armor: 130, width: 1.96, length: 4.0, height: 1.56, bodyColor: "#f8fafc", accentColor: "#2563eb", roofColor: "#e2e8f0", openTop: false },
  { name: "City Minibus", style: "suv", speed: 23.5, handling: 2.65, armor: 145, width: 2.04, length: 4.25, height: 1.62, bodyColor: "#cbd5e1", accentColor: "#f59e0b", roofColor: "#94a3b8", openTop: false },
  { name: "Empyr Pickup", style: "suv", speed: 26.5, handling: 2.95, armor: 125, width: 1.94, length: 4.05, height: 1.38, bodyColor: "#1e3a8a", accentColor: "#cbd5e1", roofColor: "#172554", openTop: false },
  { name: "Noir Coupe", style: "coupe", speed: 28.5, handling: 3.3, armor: 88, width: 1.82, length: 3.6, height: 1.06, bodyColor: "#334155", accentColor: "#38bdf8", roofColor: "#1e293b", openTop: true },
  { name: "Syndicate Roadster", style: "muscle", speed: 30.5, handling: 3.4, armor: 95, width: 1.88, length: 3.8, height: 1.04, bodyColor: "#991b1b", accentColor: "#fbbf24", roofColor: "#450a0a", openTop: true },
];

export const POLICE_TIER_SPECS = {
  patrol: { name: "Patrol Cruiser", style: "sedan", speed: 25.5, handling: 3.1, armor: 95, width: 1.86, length: 3.85, height: 1.18 },
  interceptor: { name: "Detective Interceptor", style: "muscle", speed: 30.2, handling: 3.45, armor: 110, width: 1.9, length: 3.9, height: 1.08 },
  swat: { name: "Armored SWAT Van", style: "armored", speed: 27.5, handling: 2.45, armor: 185, width: 2.18, length: 4.45, height: 1.62 },
  federal: { name: "Federal Enforcer", style: "suv", speed: 32.2, handling: 3.3, armor: 170, width: 2.04, length: 4.2, height: 1.38 },
  tank: { name: "Syndicate-Buster Tank", style: "armored", speed: 24.5, handling: 2.1, armor: 420, width: 2.55, length: 4.9, height: 1.65 },
};

export function computeChaseDirtyReward({
  pickedUpCash = 0,
  policeWrecked = 0,
  roadblocksSmashed = 0,
  nearMisses = 0,
  heatStars = 1,
  elapsed = 0,
  cashMult = 1,
}) {
  const safePicked = Math.max(0, Number(pickedUpCash) || 0);
  const safeWrecks = Math.max(0, Math.floor(Number(policeWrecked) || 0));
  const safeBlocks = Math.max(0, Math.floor(Number(roadblocksSmashed) || 0));
  const safeNear = Math.max(0, Math.floor(Number(nearMisses) || 0));
  const safeStars = Math.max(1, Math.min(5, Math.floor(Number(heatStars) || 1)));
  const safeElapsed = Math.max(0, Number(elapsed) || 0);
  const safeMult = Math.max(0.5, Math.min(3, Number(cashMult) || 1));

  const wreckBonus = safeWrecks * 140;
  const blockBonus = safeBlocks * 65;
  const nearMissBonus = Math.min(40, safeNear) * 25;
  const survivalBonus = Math.min(600, Math.floor(safeElapsed * 4));
  const heatFactor = 1 + (safeStars - 1) * 0.12;
  const actionBonus = Math.round((wreckBonus + blockBonus + nearMissBonus + survivalBonus) * heatFactor * safeMult);

  return Math.max(0, Math.round(safePicked + actionBonus));
}
