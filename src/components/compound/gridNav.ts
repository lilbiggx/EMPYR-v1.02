import type { CollisionAABB, FlatWallDef } from "./flatHQNav";
export interface GridNavSpec {
  minX: number;
  minZ: number;
  cell: number;
  cols: number;
  rows: number;
  walkable: Uint8Array;
}
const DIRS_8: ReadonlyArray<[number, number, number]> = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414],];
let scratchCap = 0;
let gScoreBuf = new Float32Array(0);
let fScoreBuf = new Float32Array(0);
let cameFromBuf = new Int32Array(0);
let closedBuf = new Uint8Array(0);
let inOpenBuf = new Uint8Array(0);
function ensureScratch(total: number) {
  if (total > scratchCap) {
    scratchCap = total;
    gScoreBuf = new Float32Array(total);
    fScoreBuf = new Float32Array(total);
    cameFromBuf = new Int32Array(total);
    closedBuf = new Uint8Array(total);
    inOpenBuf = new Uint8Array(total);
  }
  gScoreBuf.fill(1e9, 0, total);
  fScoreBuf.fill(1e9, 0, total);
  cameFromBuf.fill(-1, 0, total);
  closedBuf.fill(0, 0, total);
  inOpenBuf.fill(0, 0, total);
}
export function buildWallColliders(walls: FlatWallDef[], wallThickness: number): CollisionAABB[] {
  const out: CollisionAABB[] = [];
  const halfT = wallThickness * 0.52;
  for (const w of walls) {
    const sortedDoors = [...(w.doors || [])].sort((d1, d2) => d1.pos - d2.pos);
    let cursor = w.a;
    const intervals: [number, number][] = [];
    for (const d of sortedDoors) {
      const dStart = Math.max(w.a, d.pos - d.width * 0.5);
      const dEnd = Math.min(w.b, d.pos + d.width * 0.5);
      if (dStart > cursor + 0.05) intervals.push([cursor, dStart]);
      cursor = Math.max(cursor, dEnd);
    }
    if (w.b > cursor + 0.05) intervals.push([cursor, w.b]);
    for (const [s, e] of intervals) {
      if (w.axis === "H") out.push({ x1: s, x2: e, z1: w.fixed - halfT, z2: w.fixed + halfT, kind: "wall" }); else out.push({ x1: w.fixed - halfT, x2: w.fixed + halfT, z1: s, z2: e, kind: "wall" });
    }
  }
  return out;
}
export function hasClearGridLine(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  pointHits: (x: number, z: number, pad: number) => boolean,
  pad = 0.24
): boolean {
  const dist = Math.hypot(x2 - x1, z2 - z1);
  const steps = Math.max(2, Math.ceil(dist / 0.2));
  for (let i = 1; i <= steps; i++) {const t = i / steps; if (pointHits(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, pad)) return false;}
  return true;
}
export function findGridPath(
  grid: GridNavSpec,
  sx: number,
  sz: number,
  gx: number,
  gz: number,
  opts: {pointHits: (x: number, z: number, pad: number) => boolean; linePad?: number; maxNodes?: number; nearestRadius?: number;}
): { x: number; z: number }[] {
  const linePad = opts.linePad ?? 0.24;
  if (hasClearGridLine(sx, sz, gx, gz, opts.pointHits, linePad)) return [{ x: gx, z: gz }];
  const { minX, minZ, cell, cols, rows, walkable } = grid;
  const toCell = (x: number, z: number) => ({c: Math.max(0, Math.min(cols - 1, Math.floor((x - minX) / cell))), r: Math.max(0, Math.min(rows - 1, Math.floor((z - minZ) / cell))),});
  const toWorld = (c: number, r: number) => ({ x: minX + (c + 0.5) * cell, z: minZ + (r + 0.5) * cell });
  const maxRad = opts.nearestRadius ?? 8;
  const nearest = (c0: number, r0: number) => {
    if (walkable[r0 * cols + c0] === 1) return { c: c0, r: r0 };
    for (let rad = 1; rad <= maxRad; rad++) {
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
          const nc = c0 + dc;
          const nr = r0 + dr;
          if (nc >= 0 && nc < cols && nr >= 0 && nr < rows && walkable[nr * cols + nc] === 1) {return { c: nc, r: nr };}
        }
      }
    }
    return { c: c0, r: r0 };
  };
  const sRaw = toCell(sx, sz);
  const gRaw = toCell(gx, gz);
  const start = nearest(sRaw.c, sRaw.r);
  const goal = nearest(gRaw.c, gRaw.r);
  const startIdx = start.r * cols + start.c;
  const goalIdx = goal.r * cols + goal.c;
  if (startIdx === goalIdx) return [toWorld(goal.c, goal.r)];
  const total = cols * rows;
  ensureScratch(total);
  const open: number[] = [startIdx];
  gScoreBuf[startIdx] = 0;
  fScoreBuf[startIdx] = Math.hypot(goal.c - start.c, goal.r - start.r);
  inOpenBuf[startIdx] = 1;
  let found = false;
  let bestIdx = startIdx;
  let bestH = fScoreBuf[startIdx];
  let guard = 0;
  const maxNodes = opts.maxNodes ?? 1500;
  while (open.length > 0 && guard < maxNodes) {
    guard++;
    let bestPos = 0;
    let cur = open[0];
    let curF = fScoreBuf[cur];
    for (let i = 1; i < open.length; i++) {
      const idx = open[i];
      if (fScoreBuf[idx] < curF) {
        curF = fScoreBuf[idx];
        cur = idx;
        bestPos = i;
      }
    }
    open.splice(bestPos, 1);
    inOpenBuf[cur] = 0;
    closedBuf[cur] = 1;
    if (cur === goalIdx) {found = true; break;}
    const cc = cur % cols;
    const cr = (cur - cc) / cols;
    for (let d = 0; d < DIRS_8.length; d++) {
      const [dc, dr, cost] = DIRS_8[d];
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nIdx = nr * cols + nc;
      if (closedBuf[nIdx] || walkable[nIdx] === 0) continue;
      if (dc !== 0 && dr !== 0 && (walkable[cr * cols + nc] === 0 || walkable[nr * cols + cc] === 0)) continue;
      const tentativeG = gScoreBuf[cur] + cost;
      if (tentativeG < gScoreBuf[nIdx]) {
        cameFromBuf[nIdx] = cur;
        gScoreBuf[nIdx] = tentativeG;
        const h = Math.hypot(goal.c - nc, goal.r - nr);
        fScoreBuf[nIdx] = tentativeG + h;
        if (h < bestH) {bestH = h; bestIdx = nIdx;}
        if (!inOpenBuf[nIdx]) {open.push(nIdx); inOpenBuf[nIdx] = 1;}
      }
    }
  }
  const endIdx = found ? goalIdx : bestIdx;
  const rawPts: { x: number; z: number }[] = [];
  let trace = endIdx;
  while (trace !== -1 && trace !== startIdx) {
    const tc = trace % cols;
    const tr = (trace - tc) / cols;
    rawPts.push(toWorld(tc, tr));
    trace = cameFromBuf[trace];
  }
  rawPts.reverse();
  if (found && !opts.pointHits(gx, gz, 0.22)) rawPts.push({ x: gx, z: gz });
  if (rawPts.length <= 2) return rawPts;
  const smoothed: { x: number; z: number }[] = [];
  let anchorX = sx;
  let anchorZ = sz;
  let i = 0;
  while (i < rawPts.length) {
    let farthest = i;
    for (let j = rawPts.length - 1; j > i; j--) {if (hasClearGridLine(anchorX, anchorZ, rawPts[j].x, rawPts[j].z, opts.pointHits, linePad)) {farthest = j; break;}}
    const chosen = rawPts[farthest];
    smoothed.push(chosen);
    anchorX = chosen.x;
    anchorZ = chosen.z;
    i = farthest + 1;
  }
  return smoothed;
}
export function resolveCircleAABBCollision(
  x: number,
  z: number,
  colliders: CollisionAABB[],
  radius: number,
  clampBounds: (px: number, pz: number, r: number) => { x: number; z: number }
): { x: number; z: number } {
  let px = x;
  let pz = z;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const closestX = Math.max(c.x1, Math.min(px, c.x2));
      const closestZ = Math.max(c.z1, Math.min(pz, c.z2));
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          const dl = Math.abs(px - c.x1);
          const dr = Math.abs(c.x2 - px);
          const dt = Math.abs(pz - c.z1);
          const db = Math.abs(c.z2 - pz);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) px = c.x1 - radius; else if (m === dr) px = c.x2 + radius; else if (m === dt) pz = c.z1 - radius; else pz = c.z2 + radius;
        }
      }
    }
    const clamped = clampBounds(px, pz, radius);
    px = clamped.x;
    pz = clamped.z;
  }
  return { x: px, z: pz };
}
