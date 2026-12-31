import * as THREE from "three";
export interface WorldAirTrailOptions {
  maxPoints?: number;
  baseWidth?: number;
  expandFactor?: number;
  minStepDist?: number;
  maxAge?: number;
  teleportDist?: number;
  color?: string;
  opacity?: number;
  additive?: boolean;
  renderOrder?: number;
}
const TRAIL_VERTEX_SHADER = /* glsl */ `
  attribute vec2 aTrailUv;
  attribute float aTrailAlpha;
  varying vec2 vTrailUv;
  varying float vTrailAlpha;

  void main() {
    vTrailUv = aTrailUv;
    vTrailAlpha = aTrailAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const TRAIL_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vTrailUv;
  varying float vTrailAlpha;

  void main() {
    float across = max(0.0, 1.0 - abs(vTrailUv.y));
    float feather = across * across;
    float headSoft = smoothstep(0.0, 0.08, vTrailUv.x);
    float tailFade = pow(max(0.0, 1.0 - vTrailUv.x), 1.35);
    float alpha = uOpacity * feather * headSoft * tailFade * vTrailAlpha;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;
export class WorldAirTrail {
  public readonly mesh: THREE.Mesh;
  public readonly geometry: THREE.BufferGeometry;
  public readonly material: THREE.ShaderMaterial;
  private readonly maxPoints: number;
  private readonly baseWidth: number;
  private readonly expandFactor: number;
  private readonly minStepDistSq: number;
  private readonly maxAge: number;
  private readonly teleportDistSq: number;
  private readonly px: Float32Array;
  private readonly py: Float32Array;
  private readonly pz: Float32Array;
  private readonly rx: Float32Array;
  private readonly ry: Float32Array;
  private readonly rz: Float32Array;
  private readonly ux: Float32Array;
  private readonly uy: Float32Array;
  private readonly uz: Float32Array;
  private readonly times: Float32Array;
  private readonly positions: Float32Array;
  private readonly trailUvs: Float32Array;
  private readonly trailAlphas: Float32Array;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly uvAttr: THREE.BufferAttribute;
  private readonly alphaAttr: THREE.BufferAttribute;
  private count = 0;
  constructor(opts: WorldAirTrailOptions = {}) {
    this.maxPoints = Math.max(6, opts.maxPoints ?? 28);
    this.baseWidth = opts.baseWidth ?? 0.24;
    this.expandFactor = opts.expandFactor ?? 1.85;
    const minStepDist = opts.minStepDist ?? 0.8;
    this.minStepDistSq = minStepDist * minStepDist;
    this.maxAge = Math.max(0.25, opts.maxAge ?? 2.6);
    const teleportDist = opts.teleportDist ?? 26;
    this.teleportDistSq = teleportDist * teleportDist;
    const n = this.maxPoints;
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.pz = new Float32Array(n);
    this.rx = new Float32Array(n);
    this.ry = new Float32Array(n);
    this.rz = new Float32Array(n);
    this.ux = new Float32Array(n);
    this.uy = new Float32Array(n);
    this.uz = new Float32Array(n);
    this.times = new Float32Array(n);
    const vertCount = n * 4;
    this.positions = new Float32Array(vertCount * 3);
    this.trailUvs = new Float32Array(vertCount * 2);
    this.trailAlphas = new Float32Array(vertCount);
    const segCount = n - 1;
    const indices = new Uint16Array(segCount * 12);
    let ptr = 0;
    for (let i = 0; i < segCount; i++) {
      const a0 = i * 4;
      const a1 = a0 + 1;
      const b0 = a0 + 2;
      const b1 = a0 + 3;
      const na0 = (i + 1) * 4;
      const na1 = na0 + 1;
      const nb0 = na0 + 2;
      const nb1 = na0 + 3;
      indices[ptr++] = a0;
      indices[ptr++] = a1;
      indices[ptr++] = na0;
      indices[ptr++] = a1;
      indices[ptr++] = na1;
      indices[ptr++] = na0;
      indices[ptr++] = b0;
      indices[ptr++] = b1;
      indices[ptr++] = nb0;
      indices[ptr++] = b1;
      indices[ptr++] = nb1;
      indices[ptr++] = nb0;
    }
    this.geometry = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.positions, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.uvAttr = new THREE.BufferAttribute(this.trailUvs, 2);
    this.uvAttr.setUsage(THREE.DynamicDrawUsage);
    this.alphaAttr = new THREE.BufferAttribute(this.trailAlphas, 1);
    this.alphaAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute("position", this.posAttr);
    this.geometry.setAttribute("aTrailUv", this.uvAttr);
    this.geometry.setAttribute("aTrailAlpha", this.alphaAttr);
    this.geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    this.geometry.setDrawRange(0, 0);
    this.material = new THREE.ShaderMaterial({
      vertexShader: TRAIL_VERTEX_SHADER,
      fragmentShader: TRAIL_FRAGMENT_SHADER,
      uniforms: {uColor: { value: new THREE.Color(opts.color ?? "#f8fafc") }, uOpacity: { value: opts.opacity ?? 0.42 },},
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = opts.renderOrder ?? 6;
  }
  public setColorAndOpacity(color: string, opacity: number): void {this.material.uniforms.uColor.value.set(color); this.material.uniforms.uOpacity.value = opacity;}
  public reset(): void {
    this.count = 0;
    this.geometry.setDrawRange(0, 0);
    this.mesh.visible = false;
  }
  private shiftAndInsertHead(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    ux: number,
    uy: number,
    uz: number,
    nowSec: number
  ): void {
    const maxCopy = Math.min(this.count, this.maxPoints - 1);
    for (let i = maxCopy; i >= 1; i--) {
      this.px[i] = this.px[i - 1];
      this.py[i] = this.py[i - 1];
      this.pz[i] = this.pz[i - 1];
      this.rx[i] = this.rx[i - 1];
      this.ry[i] = this.ry[i - 1];
      this.rz[i] = this.rz[i - 1];
      this.ux[i] = this.ux[i - 1];
      this.uy[i] = this.uy[i - 1];
      this.uz[i] = this.uz[i - 1];
      this.times[i] = this.times[i - 1];
    }
    this.px[0] = x;
    this.py[0] = y;
    this.pz[0] = z;
    this.rx[0] = rx;
    this.ry[0] = ry;
    this.rz[0] = rz;
    this.ux[0] = ux;
    this.uy[0] = uy;
    this.uz[0] = uz;
    this.times[0] = nowSec;
    if (this.count < this.maxPoints) {this.count++;}
  }
  public update(
    emitting: boolean,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    ux: number,
    uy: number,
    uz: number,
    nowSec: number
  ): void {
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(z) ||
      !Number.isFinite(rx) ||
      !Number.isFinite(ry) ||
      !Number.isFinite(rz) ||
      !Number.isFinite(ux) ||
      !Number.isFinite(uy) ||
      !Number.isFinite(uz) ||
      !Number.isFinite(nowSec)
    ) {
      return;
    }
    if (emitting) {
      if (this.count === 0) {this.shiftAndInsertHead(x, y, z, rx, ry, rz, ux, uy, uz, nowSec);} else {
        const dx0 = x - this.px[0];
        const dy0 = y - this.py[0];
        const dz0 = z - this.pz[0];
        const d0Sq = dx0 * dx0 + dy0 * dy0 + dz0 * dz0;
        if (d0Sq > this.teleportDistSq || nowSec < this.times[0] - 0.5) {this.count = 0; this.shiftAndInsertHead(x, y, z, rx, ry, rz, ux, uy, uz, nowSec);} else if (this.count === 1) {if (d0Sq > 0.01) {this.shiftAndInsertHead(x, y, z, rx, ry, rz, ux, uy, uz, nowSec);}} else {
          const dx1 = x - this.px[1];
          const dy1 = y - this.py[1];
          const dz1 = z - this.pz[1];
          const d1Sq = dx1 * dx1 + dy1 * dy1 + dz1 * dz1;
          if (d1Sq >= this.minStepDistSq || nowSec - this.times[1] >= 0.16) {this.shiftAndInsertHead(x, y, z, rx, ry, rz, ux, uy, uz, nowSec);} else {
            this.px[0] = x;
            this.py[0] = y;
            this.pz[0] = z;
            this.rx[0] = rx;
            this.ry[0] = ry;
            this.rz[0] = rz;
            this.ux[0] = ux;
            this.uy[0] = uy;
            this.uz[0] = uz;
            this.times[0] = nowSec;
          }
        }
      }
    }
    while (this.count > 0 && nowSec - this.times[this.count - 1] > this.maxAge) {this.count--;}
    if (this.count < 2) {
      this.geometry.setDrawRange(0, 0);
      this.mesh.visible = false;
      return;
    }
    const activeCount = this.count;
    const invSpan = 1 / Math.max(1, activeCount - 1);
    for (let i = 0; i < activeCount; i++) {
      const frac = i * invSpan;
      const age = Math.max(0, nowSec - this.times[i]);
      const ageAlpha = Math.max(0, 1 - age / this.maxAge);
      const halfW = this.baseWidth * (1 + (this.expandFactor - 1) * frac);
      const cx = this.px[i];
      const cy = this.py[i];
      const cz = this.pz[i];
      const rvx = this.rx[i] * halfW;
      const rvy = this.ry[i] * halfW;
      const rvz = this.rz[i] * halfW;
      const uvx = this.ux[i] * halfW * 0.72;
      const uvy = this.uy[i] * halfW * 0.72;
      const uvz = this.uz[i] * halfW * 0.72;
      const vBase = i * 4;
      const pBase = vBase * 3;
      const tBase = vBase * 2;
      this.positions[pBase] = cx - rvx;
      this.positions[pBase + 1] = cy - rvy;
      this.positions[pBase + 2] = cz - rvz;
      this.positions[pBase + 3] = cx + rvx;
      this.positions[pBase + 4] = cy + rvy;
      this.positions[pBase + 5] = cz + rvz;
      this.positions[pBase + 6] = cx - uvx;
      this.positions[pBase + 7] = cy - uvy;
      this.positions[pBase + 8] = cz - uvz;
      this.positions[pBase + 9] = cx + uvx;
      this.positions[pBase + 10] = cy + uvy;
      this.positions[pBase + 11] = cz + uvz;
      this.trailUvs[tBase] = frac;
      this.trailUvs[tBase + 1] = -1;
      this.trailUvs[tBase + 2] = frac;
      this.trailUvs[tBase + 3] = 1;
      this.trailUvs[tBase + 4] = frac;
      this.trailUvs[tBase + 5] = -1;
      this.trailUvs[tBase + 6] = frac;
      this.trailUvs[tBase + 7] = 1;
      this.trailAlphas[vBase] = ageAlpha;
      this.trailAlphas[vBase + 1] = ageAlpha;
      this.trailAlphas[vBase + 2] = ageAlpha;
      this.trailAlphas[vBase + 3] = ageAlpha;
    }
    this.posAttr.needsUpdate = true;
    this.uvAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    this.geometry.setDrawRange(0, (activeCount - 1) * 12);
    this.mesh.visible = true;
  }
  public dispose(): void {this.geometry.dispose(); this.material.dispose();}
}
