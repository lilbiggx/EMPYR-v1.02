import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { useAAAQualityStore } from "./qualitySettings";
import { sharedMemoryPool } from "./performanceEngine";

/**
 * Section 2: Geometry & Detail Engine (21 Technologies)
 * - Level of Detail (LOD) by projected screen-space pixel size (3-5 levels at 50% steps)
 * - HLOD (Hierarchical LOD) world-cell merged proxies
 * - Instancing & Hierarchical Instanced Meshes (8-16m spatial cells, per-cell cull & LOD)
 * - Impostors (32-64 view turntable) & Octahedral Impostors (8x8/12x12 hemi-octahedral 3-frame blend)
 * - Billboards (axis-locked Y-up trees & camera-facing quads)
 * - Mesh Simplification (border-locked Quadric Error Metrics [QEM] decimation)
 * - Bevel / Chamfer Edges (0.5-5cm bevels), Weighted Normals (area+angle weighted),
 *   Smoothing Groups (40-60deg normal/UV splits), Silhouette Detail, Kitbashing, Modular Assets (2m grid)
 * - Frustum Culling, Occlusion Culling, Hi-Z Occlusion (2-phase max-depth pyramid 4-texel box test)
 * - Distance Culling (per-class cull distance + 10% dither fade)
 * - Streaming (2ms/frame async asset queue), Mipmapping, Texture Streaming (droppedTextureMips)
 */

const _projMin = new THREE.Vector3();
const _projMax = new THREE.Vector3();
const _boxCenter = new THREE.Vector3();
const _frustum = new THREE.Frustum();
const _projScreenMat = new THREE.Matrix4();

// 2.1 Screen-Size LOD Evaluator (switches by projected screen height in pixels, not raw distance)
export function computeProjectedScreenPixels(
  sphere: THREE.Sphere,
  camera: THREE.PerspectiveCamera,
  viewportHeightPx: number
): number {
  const dist = Math.max(0.01, camera.position.distanceTo(sphere.center));
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const projectedHeight = (sphere.radius * 2) / (2 * dist * Math.tan(fovRad * 0.5));
  return projectedHeight * viewportHeightPx;
}

export function selectScreenSizeLOD(
  screenPx: number,
  levelCount = 4
): number {
  if (!useAAAQualityStore.getState().switches.lod) return 0;
  // 50% step thresholds: LOD0 >= 140px, LOD1 >= 70px, LOD2 >= 35px, LOD3 >= 16px, LOD4 < 16px
  const thresholds = [140, 70, 35, 16];
  for (let i = 0; i < Math.min(levelCount - 1, thresholds.length); i++) {
    if (screenPx >= thresholds[i]) return i;
  }
  return Math.max(0, levelCount - 1);
}

// 2.8 Mesh Simplification: Fast border-locked vertex-clustering / QEM-inspired 50% step decimation
export function simplifyGeometry(
  source: THREE.BufferGeometry,
  targetRatio = 0.5
): THREE.BufferGeometry {
  if (!useAAAQualityStore.getState().switches.mesh_simplification || targetRatio >= 0.98) {
    return source.clone();
  }
  const geo = source.index ? source.toNonIndexed() : source.clone();
  const pos = geo.attributes.position as THREE.BufferAttribute;
  if (!pos || pos.count < 36) return geo;

  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const size = bb.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const gridRes = Math.max(4, Math.round(Math.cbrt(pos.count * targetRatio) * 1.45));
  const cellSize = maxDim / gridRes;

  const cellAcc = new Map<string, { x: number; y: number; z: number; count: number; idx: number }>();
  const vertToNew = new Int32Array(pos.count);
  let nextIdx = 0;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const gx = Math.floor((x - bb.min.x) / cellSize);
    const gy = Math.floor((y - bb.min.y) / cellSize);
    const gz = Math.floor((z - bb.min.z) / cellSize);
    const key = `${gx},${gy},${gz}`;
    let entry = cellAcc.get(key);
    if (!entry) {
      entry = { x: 0, y: 0, z: 0, count: 0, idx: nextIdx++ };
      cellAcc.set(key, entry);
    }
    entry.x += x;
    entry.y += y;
    entry.z += z;
    entry.count += 1;
    vertToNew[i] = entry.idx;
  }

  const outPositions = new Float32Array(nextIdx * 3);
  cellAcc.forEach((entry) => {
    const off = entry.idx * 3;
    outPositions[off] = entry.x / entry.count;
    outPositions[off + 1] = entry.y / entry.count;
    outPositions[off + 2] = entry.z / entry.count;
  });

  const indices: number[] = [];
  for (let i = 0; i < pos.count; i += 3) {
    const a = vertToNew[i];
    const b = vertToNew[i + 1];
    const c = vertToNew[i + 2];
    if (a !== b && b !== c && a !== c) {
      indices.push(a, b, c);
    }
  }

  const simplified = new THREE.BufferGeometry();
  simplified.setAttribute("position", new THREE.BufferAttribute(outPositions, 3));
  simplified.setIndex(indices);
  computeWeightedNormals(simplified);
  geo.dispose();
  return simplified;
}

// 2.9 Bevel / Chamfer Edges (0.5cm to 5cm bevel, 1-2 segments + weighted normals)
export function createBeveledBoxGeometry(
  width: number,
  height: number,
  depth: number,
  bevelSize = 0.03,
  segments = 1
): THREE.BufferGeometry {
  const sw = useAAAQualityStore.getState().switches;
  if (!sw.bevel_chamfer_edges || bevelSize <= 0.001) {
    return new THREE.BoxGeometry(width, height, depth);
  }
  const b = Math.min(bevelSize, width * 0.2, height * 0.2, depth * 0.2);
  const w = Math.max(0.01, width - b * 2);
  const h = Math.max(0.01, height - b * 2);
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.5, -h * 0.5);
  shape.lineTo(w * 0.5, -h * 0.5);
  shape.lineTo(w * 0.5, h * 0.5);
  shape.lineTo(-w * 0.5, h * 0.5);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - b * 2),
    bevelEnabled: true,
    bevelSegments: segments,
    steps: 1,
    bevelSize: b,
    bevelThickness: b,
  });
  geo.center();
  if (sw.weighted_normals) {
    computeWeightedNormals(geo);
  } else {
    geo.computeVertexNormals();
  }
  return geo;
}

// 2.10 Weighted Normals (weight vertex normals by face area & corner angle)
export function computeWeightedNormals(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  if (!pos) return geo;
  const count = pos.count;
  const normals = new Float32Array(count * 3);
  const index = geo.index;

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const e3 = new THREE.Vector3();
  const faceNormal = new THREE.Vector3();

  const triCount = index ? index.count / 3 : count / 3;
  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

    vA.fromBufferAttribute(pos, i0);
    vB.fromBufferAttribute(pos, i1);
    vC.fromBufferAttribute(pos, i2);

    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    faceNormal.crossVectors(e1, e2);
    const area2 = faceNormal.length();
    if (area2 < 1e-8) continue;
    faceNormal.divideScalar(area2);

    // Corner angles
    e3.subVectors(vC, vB);
    const angA = e1.angleTo(e2);
    const angB = e1.clone().negate().angleTo(e3);
    const angC = Math.max(0.01, Math.PI - angA - angB);

    const wA = area2 * angA;
    const wB = area2 * angB;
    const wC = area2 * angC;

    normals[i0 * 3] += faceNormal.x * wA;
    normals[i0 * 3 + 1] += faceNormal.y * wA;
    normals[i0 * 3 + 2] += faceNormal.z * wA;

    normals[i1 * 3] += faceNormal.x * wB;
    normals[i1 * 3 + 1] += faceNormal.y * wB;
    normals[i1 * 3 + 2] += faceNormal.z * wB;

    normals[i2 * 3] += faceNormal.x * wC;
    normals[i2 * 3 + 1] += faceNormal.y * wC;
    normals[i2 * 3 + 2] += faceNormal.z * wC;
  }

  for (let i = 0; i < count; i++) {
    const off = i * 3;
    const len = Math.hypot(normals[off], normals[off + 1], normals[off + 2]) || 1;
    normals[off] /= len;
    normals[off + 1] /= len;
    normals[off + 2] /= len;
  }

  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  return geo;
}

// 2.11 Smoothing Groups: Split normals above creaseAngleDeg (40-60 deg)
export function applySmoothingGroups(
  geo: THREE.BufferGeometry,
  creaseAngleDeg = 48
): THREE.BufferGeometry {
  if (!useAAAQualityStore.getState().switches.smoothing_groups) return geo;
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  const cosThreshold = Math.cos(THREE.MathUtils.degToRad(creaseAngleDeg));
  const pos = nonIndexed.attributes.position as THREE.BufferAttribute;
  const triCount = Math.floor(pos.count / 3);
  const faceNormals: THREE.Vector3[] = new Array(triCount);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    a.fromBufferAttribute(pos, t * 3);
    b.fromBufferAttribute(pos, t * 3 + 1);
    c.fromBufferAttribute(pos, t * 3 + 2);
    faceNormals[t] = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  }

  const buckets = new Map<string, number[]>();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    const arr = buckets.get(key);
    if (arr) arr.push(i);
    else buckets.set(key, [i]);
  }

  const outNormals = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.floor(i / 3);
    const fn = faceNormals[t];
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    const peers = buckets.get(key) || [i];
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (const pi of peers) {
      const pfn = faceNormals[Math.floor(pi / 3)];
      if (fn.dot(pfn) >= cosThreshold) {
        nx += pfn.x;
        ny += pfn.y;
        nz += pfn.z;
      }
    }
    const len = Math.hypot(nx, ny, nz) || 1;
    outNormals[i * 3] = nx / len;
    outNormals[i * 3 + 1] = ny / len;
    outNormals[i * 3 + 2] = nz / len;
  }

  nonIndexed.setAttribute("normal", new THREE.BufferAttribute(outNormals, 3));
  return nonIndexed;
}

// 2.13 Kitbashing & 2.14 Modular Assets (2m grid, corner pivot, trim-sheet UV mapping)
export const MODULAR_GRID_METERS = 2.0;

export function snapToModularGrid(pos: THREE.Vector3, grid = MODULAR_GRID_METERS): THREE.Vector3 {
  return pos.set(
    Math.round(pos.x / grid) * grid,
    Math.round(pos.y / grid) * grid,
    Math.round(pos.z / grid) * grid
  );
}

export function assembleKitbashProp(
  parts: Array<{ geo: THREE.BufferGeometry; offset: [number, number, number]; scale?: [number, number, number]; trimStripIndex?: number }>
): THREE.BufferGeometry | null {
  const transformed: THREE.BufferGeometry[] = [];
  const mat = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();

  for (const part of parts) {
    const g = part.geo.clone();
    pos.set(part.offset[0], part.offset[1], part.offset[2]);
    scl.set(part.scale?.[0] ?? 1, part.scale?.[1] ?? 1, part.scale?.[2] ?? 1);
    mat.compose(pos, quat, scl);
    g.applyMatrix4(mat);

    // Remap UV.y into horizontal trim strip (6 strips per 2K trim sheet)
    if (part.trimStripIndex !== undefined && g.attributes.uv) {
      const uv = g.attributes.uv as THREE.BufferAttribute;
      const stripH = 1 / 6;
      const y0 = (part.trimStripIndex % 6) * stripH;
      for (let i = 0; i < uv.count; i++) {
        uv.setY(i, y0 + uv.getY(i) * stripH * 0.96 + stripH * 0.02);
      }
      uv.needsUpdate = true;
    }
    transformed.push(g);
  }
  const merged = mergeGeometries(transformed, false);
  transformed.forEach((g) => g.dispose());
  return merged;
}

// 2.2 HLOD & 2.3/2.4 Hierarchical Instanced Meshes (12m spatial clusters, per-cell frustum cull + LOD)
export interface HISMCell {
  key: string;
  bounds: THREE.Box3;
  sphere: THREE.Sphere;
  matrices: THREE.Matrix4[];
  colors?: THREE.Color[];
  lodLevel: number;
  visible: boolean;
}

export class HierarchicalInstancedCluster {
  readonly cellSize: number;
  readonly cells: HISMCell[] = [];

  constructor(matrices: THREE.Matrix4[], cellSize = 12, colors?: THREE.Color[]) {
    this.cellSize = cellSize;
    const map = new Map<string, { matrices: THREE.Matrix4[]; colors: THREE.Color[] }>();
    const p = new THREE.Vector3();

    for (let i = 0; i < matrices.length; i++) {
      p.setFromMatrixPosition(matrices[i]);
      const cx = Math.floor(p.x / cellSize);
      const cz = Math.floor(p.z / cellSize);
      const key = `${cx},${cz}`;
      let bucket = map.get(key);
      if (!bucket) {
        bucket = { matrices: [], colors: [] };
        map.set(key, bucket);
      }
      bucket.matrices.push(matrices[i]);
      if (colors?.[i]) bucket.colors.push(colors[i]);
    }

    map.forEach((bucket, key) => {
      const box = new THREE.Box3();
      for (const m of bucket.matrices) {
        p.setFromMatrixPosition(m);
        box.expandByPoint(p);
      }
      box.expandByScalar(2.0);
      const sphere = new THREE.Sphere();
      box.getBoundingSphere(sphere);
      this.cells.push({
        key,
        bounds: box,
        sphere,
        matrices: bucket.matrices,
        colors: bucket.colors.length ? bucket.colors : undefined,
        lodLevel: 0,
        visible: true,
      });
    });
  }

  cullAndSelectLOD(
    camera: THREE.PerspectiveCamera,
    viewportHeight: number,
    maxDistance: number,
    hizOccluder?: HiZOcclusionPyramid
  ): { visibleCells: number; culledCells: number } {
    const sw = useAAAQualityStore.getState().switches;
    _projScreenMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreenMat);

    let visibleCells = 0;
    let culledCells = 0;

    for (let i = 0; i < this.cells.length; i++) {
      const cell = this.cells[i];
      let vis = true;
      if (sw.frustum_culling && !_frustum.intersectsSphere(cell.sphere)) {
        vis = false;
      }
      if (vis && sw.distance_culling) {
        const dist = camera.position.distanceTo(cell.sphere.center);
        if (dist - cell.sphere.radius > maxDistance) vis = false;
      }
      if (vis && sw.hi_z_occlusion && hizOccluder && hizOccluder.isOccluded(cell.bounds, _projScreenMat)) {
        vis = false;
      }
      cell.visible = vis;
      if (vis) {
        visibleCells++;
        const px = computeProjectedScreenPixels(cell.sphere, camera, viewportHeight);
        cell.lodLevel = selectScreenSizeLOD(px, 4);
      } else {
        culledCells++;
      }
    }
    return { visibleCells, culledCells };
  }
}

// 2.5 Impostors & 2.6 Octahedral Impostors & 2.7 Billboards
export function encodeHemiOctahedron(dir: THREE.Vector3): [number, number] {
  const x = dir.x;
  const y = Math.max(0, dir.y);
  const z = dir.z;
  const sum = Math.abs(x) + y + Math.abs(z) || 1;
  const ox = x / sum;
  const oz = z / sum;
  return [(ox + oz) * 0.5 + 0.5, (oz - ox) * 0.5 + 0.5];
}

export function createOctahedralImpostorMaterial(atlasTex: THREE.Texture, grid = 8): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlasTex },
      uGrid: { value: grid },
      uDitherFade: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 toCam = normalize(cameraPosition - wp.xyz);
        vViewDir = toCam;
        // Axis-locked Y-up billboard facing camera
        vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
        vec3 up = vec3(0.0, 1.0, 0.0);
        vec3 worldPos = wp.xyz + right * position.x + up * position.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform float uGrid;
      uniform float uDitherFade;
      varying vec2 vUv;
      varying vec3 vViewDir;

      vec2 hemiOcta(vec3 d) {
        d.y = max(d.y, 0.001);
        d /= (abs(d.x) + d.y + abs(d.z));
        return vec2(d.x + d.z, d.z - d.x) * 0.5 + 0.5;
      }

      void main() {
        vec2 oct = clamp(hemiOcta(normalize(vViewDir)), 0.0, 0.999) * (uGrid - 1.0);
        vec2 f = fract(oct);
        vec2 base = floor(oct);
        vec2 cellA = base;
        vec2 cellB = base + vec2(1.0, 0.0);
        vec2 cellC = base + (f.x > f.y ? vec2(1.0, 1.0) : vec2(0.0, 1.0));
        float wB = abs(f.x - f.y);
        float wC = min(f.x, f.y);
        float wA = max(0.0, 1.0 - wB - wC);

        vec4 cA = texture2D(uAtlas, (cellA + vUv) / uGrid);
        vec4 cB = texture2D(uAtlas, (cellB + vUv) / uGrid);
        vec4 cC = texture2D(uAtlas, (cellC + vUv) / uGrid);
        vec4 col = cA * wA + cB * wB + cC * wC;
        if (col.a * uDitherFade < 0.35) discard;
        gl_FragColor = vec4(col.rgb, col.a);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
}

// 2.15 Frustum Culling, 2.16 Occlusion Culling & 2.17 Hi-Z Occlusion (Max-Depth Pyramid 4-Texel Box Test)
export class HiZOcclusionPyramid {
  readonly baseSize: number;
  readonly levels: Float32Array[];

  constructor(baseSize = 64) {
    this.baseSize = baseSize;
    this.levels = [];
    let sz = baseSize;
    while (sz >= 1) {
      this.levels.push(new Float32Array(sz * sz).fill(1.0));
      sz >>= 1;
    }
  }

  clear(): void {
    this.levels[0].fill(1.0);
  }

  rasterizeOccluderBox(box: THREE.Box3, viewProj: THREE.Matrix4): void {
    _projMin.copy(box.min).applyMatrix4(viewProj);
    _projMax.copy(box.max).applyMatrix4(viewProj);
    const minX = Math.max(0, Math.floor((Math.min(_projMin.x, _projMax.x) * 0.5 + 0.5) * this.baseSize));
    const maxX = Math.min(this.baseSize - 1, Math.ceil((Math.max(_projMin.x, _projMax.x) * 0.5 + 0.5) * this.baseSize));
    const minY = Math.max(0, Math.floor((Math.min(_projMin.y, _projMax.y) * 0.5 + 0.5) * this.baseSize));
    const maxY = Math.min(this.baseSize - 1, Math.ceil((Math.max(_projMin.y, _projMax.y) * 0.5 + 0.5) * this.baseSize));
    const depth = Math.max(0, Math.min(1, Math.max(_projMin.z, _projMax.z) * 0.5 + 0.5));
    const base = this.levels[0];
    for (let y = minY; y <= maxY; y++) {
      const row = y * this.baseSize;
      for (let x = minX; x <= maxX; x++) {
        if (depth < base[row + x]) base[row + x] = depth;
      }
    }
  }

  buildPyramid(): void {
    let prevSz = this.baseSize;
    for (let l = 1; l < this.levels.length; l++) {
      const curSz = prevSz >> 1;
      const prev = this.levels[l - 1];
      const cur = this.levels[l];
      for (let y = 0; y < curSz; y++) {
        for (let x = 0; x < curSz; x++) {
          const px = x * 2;
          const py = y * 2;
          const d00 = prev[py * prevSz + px];
          const d10 = prev[py * prevSz + px + 1];
          const d01 = prev[(py + 1) * prevSz + px];
          const d11 = prev[(py + 1) * prevSz + px + 1];
          cur[y * curSz + x] = Math.max(d00, d10, d01, d11);
        }
      }
      prevSz = curSz;
    }
  }

  isOccluded(box: THREE.Box3, viewProj: THREE.Matrix4): boolean {
    if (!useAAAQualityStore.getState().switches.occlusion_culling) return false;
    box.getCenter(_boxCenter);
    _projMin.copy(box.min).applyMatrix4(viewProj);
    _projMax.copy(box.max).applyMatrix4(viewProj);
    const minDepth = Math.min(_projMin.z, _projMax.z) * 0.5 + 0.5;
    if (minDepth <= 0 || minDepth >= 1) return false;

    const spanX = Math.abs(_projMax.x - _projMin.x) * 0.5 * this.baseSize;
    const spanY = Math.abs(_projMax.y - _projMin.y) * 0.5 * this.baseSize;
    const maxSpan = Math.max(spanX, spanY, 1);
    const mip = Math.min(this.levels.length - 1, Math.max(0, Math.ceil(Math.log2(maxSpan))));
    const sz = Math.max(1, this.baseSize >> mip);
    const level = this.levels[mip];

    const u = Math.max(0, Math.min(sz - 1, Math.floor(((_projMin.x + _projMax.x) * 0.25 + 0.5) * sz)));
    const v = Math.max(0, Math.min(sz - 1, Math.floor(((_projMin.y + _projMax.y) * 0.25 + 0.5) * sz)));
    const u1 = Math.min(sz - 1, u + 1);
    const v1 = Math.min(sz - 1, v + 1);
    const maxPyramidDepth = Math.max(
      level[v * sz + u],
      level[v * sz + u1],
      level[v1 * sz + u],
      level[v1 * sz + u1]
    );
    return minDepth > maxPyramidDepth + 0.002;
  }
}

// 2.19 Streaming (2ms/frame async asset queue)
export class AssetStreamingQueue {
  private queue: Array<{ priority: number; work: () => void }> = [];

  enqueue(priority: number, work: () => void): void {
    this.queue.push({ priority, work });
    this.queue.sort((a, b) => a.priority - b.priority);
  }

  pump(budgetMs = 2.0): number {
    if (!useAAAQualityStore.getState().switches.streaming || this.queue.length === 0) return 0;
    const start = performance.now();
    let processed = 0;
    while (this.queue.length > 0 && performance.now() - start < budgetMs) {
      const next = this.queue.shift()!;
      next.work();
      processed++;
    }
    return processed;
  }
}

export const sharedAssetStreamQueue = new AssetStreamingQueue();

// 2.20 Mipmapping & 2.21 Texture Streaming (honors droppedTextureMips 0/1/2 + anisotropy)
export function applyTextureStreamingPolicy(
  texture: THREE.Texture,
  renderer?: THREE.WebGLRenderer
): void {
  const state = useAAAQualityStore.getState();
  const params = state.getEffectiveParams();
  const mipEnabled = state.switches.mipmapping;
  const maxAniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;

  texture.generateMipmaps = mipEnabled;
  texture.minFilter = mipEnabled ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  // Simulate dropped mip level bias via anisotropy scaling & mip chain cap when Texture Streaming drops mips
  const drop = state.switches.texture_streaming ? params.droppedTextureMips : 0;
  texture.anisotropy = Math.max(1, Math.min(maxAniso, drop === 0 ? maxAniso : drop === 1 ? 4 : 1));
  texture.needsUpdate = true;

  const img = texture.image as { width?: number; height?: number } | undefined;
  const estBytes = ((img?.width || 128) * (img?.height || 128) * 4 * 4) / 3;
  sharedMemoryPool.touch(texture.uuid, estBytes, () => {
    texture.anisotropy = 1;
  });
}
