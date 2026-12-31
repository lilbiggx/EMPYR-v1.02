import { memo, useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Block, toon, toonRamp, softPoolTexture, windowFacadeMat, canvasToSafeDataTexture } from "./pixel";
import { POLYFORK_MODELS, PolyforkModel } from "./polyforkAssets";
const BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const PLANE_GEO = new THREE.PlaneGeometry(1, 1);
PLANE_GEO.rotateX(-Math.PI / 2);
const POOL_GEO = new THREE.PlaneGeometry(1.6, 1.6);
POOL_GEO.rotateX(-Math.PI / 2);
const SLEEPER_GEO = new THREE.BoxGeometry(0.24, 0.05, 1.05);
const NS_SLEEPER_GEO = new THREE.BoxGeometry(1.05, 0.05, 0.24);
const ATC_PODIUM_GEO = new THREE.CylinderGeometry(2.3, 2.6, 1.35, 8);
const ATC_SHAFT_GEO = new THREE.CylinderGeometry(0.95, 1.35, 8.2, 8);
const ATC_COLLAR_GEO = new THREE.CylinderGeometry(1.55, 1.05, 0.9, 8);
const ATC_CAB_GLASS_GEO = new THREE.CylinderGeometry(1.92, 1.48, 1.38, 8);
const ATC_CAB_ROOF_GEO = new THREE.CylinderGeometry(2.15, 2.02, 0.28, 8);
const ATC_RADOME_GEO = new THREE.SphereGeometry(0.62, 12, 10);
const ATC_RADAR_BAR_GEO = new THREE.BoxGeometry(2.2, 0.22, 0.34);
const STATION_ARCH_GEO = new THREE.TorusGeometry(3.55, 0.13, 8, 24, Math.PI);
const STATION_GLASS_VAULT_GEO = new THREE.CylinderGeometry(3.48, 3.48, 1, 24, 1, true, 0, Math.PI);
STATION_GLASS_VAULT_GEO.rotateZ(Math.PI / 2);
const CYL_UNIT = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const SPHERE_TANK = new THREE.SphereGeometry(0.8, 12, 10);
const MAT_GLOW_WHITE = new THREE.MeshBasicMaterial({ color: "#f8fafc" });
const MAT_GLOW_AMBER = new THREE.MeshBasicMaterial({ color: "#fbbf24" });
const MAT_GLOW_GREEN = new THREE.MeshBasicMaterial({ color: "#22c55e" });
const MAT_GLOW_RED = new THREE.MeshBasicMaterial({ color: "#ef4444" });
const MAT_GLOW_BLUE = new THREE.MeshBasicMaterial({ color: "#38bdf8" });
const MAT_GLOW_CAB = new THREE.MeshToonMaterial({color: "#fef3c7", gradientMap: toonRamp(), emissive: "#fde68a", emissiveIntensity: 0.75, transparent: true, opacity: 0.86,});
const MAT_DAY_CAB = new THREE.MeshToonMaterial({color: "#0369a1", gradientMap: toonRamp(), emissive: "#0284c7", emissiveIntensity: 0.25, transparent: true, opacity: 0.88,});
const MAT_STATION_GLASS = new THREE.MeshToonMaterial({color: "#bae6fd", gradientMap: toonRamp(), transparent: true, opacity: 0.52, side: THREE.DoubleSide,});
const MAT_STATION_GLASS_NIGHT = new THREE.MeshToonMaterial({color: "#f8fafc", gradientMap: toonRamp(), emissive: "#fef08a", emissiveIntensity: 0.45, transparent: true, opacity: 0.62, side: THREE.DoubleSide,});
const MAT_SOFT_LIGHT_POOL = new THREE.MeshBasicMaterial({color: "#fde68a", map: softPoolTexture(), transparent: true, opacity: 0.44, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_CYAN_LIGHT_POOL = new THREE.MeshBasicMaterial({color: "#f8fafc", map: softPoolTexture(), transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending,});
const _cachedTex = new Map();
function createRunwayMaterial(designatorLeft = "03", designatorRight = "21", isSecondary = false) {
  const key = `rwy_${designatorLeft}_${designatorRight}_${isSecondary}`;
  if (_cachedTex.has(key)) return _cachedTex.get(key);
  let map = null;
  if (typeof document !== "undefined") {
    const w = 1024;
    const h = 256;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#1f242c";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const ry = (Math.sin(i * 78.233) * 19341.123) % 1;
      const px = Math.abs(rx) * w;
      const py = Math.abs(ry) * h;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.16)";
      ctx.fillRect(px, py, 2, 2);
    }
    const gradL = ctx.createLinearGradient(110, 0, 290, 0);
    gradL.addColorStop(0, "rgba(10,12,16,0)");
    gradL.addColorStop(0.35, "rgba(10,12,16,0.48)");
    gradL.addColorStop(1, "rgba(10,12,16,0)");
    ctx.fillStyle = gradL;
    ctx.fillRect(110, 76, 180, 104);
    const gradR = ctx.createLinearGradient(w - 290, 0, w - 110, 0);
    gradR.addColorStop(0, "rgba(10,12,16,0)");
    gradR.addColorStop(0.65, "rgba(10,12,16,0.48)");
    gradR.addColorStop(1, "rgba(10,12,16,0)");
    ctx.fillStyle = gradR;
    ctx.fillRect(w - 290, 76, 180, 104);
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 6;
    for (let bx = 8; bx < 48; bx += 22) {
      ctx.beginPath();
      ctx.moveTo(bx, 18);
      ctx.lineTo(bx + 24, h / 2);
      ctx.lineTo(bx, h - 18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w - bx, 18);
      ctx.lineTo(w - bx - 24, h / 2);
      ctx.lineTo(w - bx, h - 18);
      ctx.stroke();
    }
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(54, 14, w - 108, 7);
    ctx.fillRect(54, h - 21, w - 108, 7);
    ctx.fillRect(56, 14, 8, h - 28);
    ctx.fillRect(w - 64, 14, 8, h - 28);
    const keyCount = isSecondary ? 6 : 8;
    const padTop = 28;
    const availH = h - padTop * 2;
    const slotH = availH / keyCount;
    for (let k = 0; k < keyCount; k++) {
      const ky = padTop + k * slotH + slotH * 0.2;
      const kh = slotH * 0.56;
      if (Math.abs(ky + kh * 0.5 - h * 0.5) < 10) continue;
      ctx.fillRect(72, ky, 34, kh);
      ctx.fillRect(w - 106, ky, 34, kh);
    }
    ctx.save();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "900 44px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(142, h / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(designatorLeft, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "900 44px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(w - 142, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(designatorRight, 0, 0);
    ctx.restore();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(216, 46, 48, 22);
    ctx.fillRect(216, h - 68, 48, 22);
    ctx.fillRect(w - 264, 46, 48, 22);
    ctx.fillRect(w - 264, h - 68, 48, 22);
    for (const tx of [184, 286, 336]) {
      for (const side of [-1, 1]) {
        const yBase = h / 2 + side * 42;
        ctx.fillRect(tx, yBase - 8, 24, 5);
        ctx.fillRect(tx, yBase + 3, 24, 5);
        ctx.fillRect(w - tx - 24, yBase - 8, 24, 5);
        ctx.fillRect(w - tx - 24, yBase + 3, 24, 5);
      }
    }
    ctx.fillStyle = "#f8fafc";
    for (let cx = 185; cx < w - 195; cx += 44) {ctx.fillRect(cx, h / 2 - 4, 24, 8);}
    map = canvasToSafeDataTexture(canvas, { isLinear: false, anisotropy: 8 });
  }
  const mat = new THREE.MeshToonMaterial({map, gradientMap: toonRamp(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,});
  _cachedTex.set(key, mat);
  return mat;
}
function createApronTextureMaterial() {
  const key = "airport_apron_concrete";
  if (_cachedTex.has(key)) return _cachedTex.get(key);
  let map = null;
  if (typeof document !== "undefined") {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#475569";
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
    ctx.lineWidth = 2;
    for (let g = 0; g <= size; g += 32) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(size, g);
      ctx.stroke();
    }
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    for (const gx of [76, 166, 256, 346, 436]) {
      ctx.beginPath();
      ctx.moveTo(gx, 220);
      ctx.lineTo(gx, 460);
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(gx - 28, 195, 56, 8);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(gx - 18, 250, 36, 5);
    }
    map = canvasToSafeDataTexture(c, { isLinear: false, anisotropy: 4 });
  }
  const mat = new THREE.MeshToonMaterial({map, gradientMap: toonRamp(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,});
  _cachedTex.set(key, mat);
  return mat;
}
export const RealisticATCTower = memo(function RealisticATCTower({ x = 0, z = 0, isNight = false }) {
  const primaryRadarRef = useRef();
  const secondaryRadarRef = useRef();
  const beaconARef = useRef();
  const beaconBRef = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (primaryRadarRef.current) primaryRadarRef.current.rotation.y = t * 1.65;
    if (secondaryRadarRef.current) secondaryRadarRef.current.rotation.y = -t * 2.25;
    const flashA = Math.sin(t * 4.5) > 0;
    const flashB = Math.sin(t * 4.5 + Math.PI) > 0;
    if (beaconARef.current) beaconARef.current.visible = flashA;
    if (beaconBRef.current) beaconBRef.current.visible = flashB;
  });
  const atcFallback = (
    <>
      <mesh geometry={ATC_PODIUM_GEO} material={toon("#cbd5e1")} position={[0, 0.68, 0]} />
      <Block p={[0, 0.55, 2.2]} s={[2.4, 0.9, 1.4]} c="#94a3b8" />
      <Block p={[0, 1.05, 2.4]} s={[2.6, 0.14, 1.6]} c="#0284c7" />
      <mesh geometry={ATC_SHAFT_GEO} material={toon("#e2e8f0")} position={[0, 5.45, 0]} />
      <mesh geometry={ATC_COLLAR_GEO} material={toon("#334155")} position={[0, 9.95, 0]} />
      <mesh geometry={ATC_CAB_GLASS_GEO} material={isNight ? MAT_GLOW_CAB : MAT_DAY_CAB} position={[0, 11.18, 0]} />
      <mesh geometry={ATC_CAB_ROOF_GEO} material={toon("#f1f5f9")} position={[0, 11.98, 0]} />
    </>
  );
  return (
    <group position={[x, 0, z]}>
      <PolyforkModel id={POLYFORK_MODELS.atcTower} fitHeight={12.4} nightGlow={isNight ? 0.18 : 0} fallback={atcFallback} />
      <group position={[0.75, 12.6, 0.35]}>
        <Block p={[0, -0.15, 0]} s={[0.32, 0.45, 0.32]} c="#64748b" />
        <group ref={primaryRadarRef} position={[0, 0.28, 0]}><mesh geometry={ATC_RADAR_BAR_GEO} material={toon("#f8fafc")} /><Block p={[0, 0, 0.16]} s={[2.0, 0.14, 0.08]} c="#dc2626" /></group>
      </group>
      <Block p={[0, 13.0, 0]} s={[0.14, 1.5, 0.14]} c="#cbd5e1" />
      <group ref={secondaryRadarRef} position={[0, 13.55, 0]}>
        <Block p={[0, 0, 0]} s={[1.45, 0.12, 0.16]} c="#e2e8f0" />
        <Block p={[0.68, 0, 0]} s={[0.12, 0.18, 0.22]} c="#f97316" />
        <Block p={[-0.68, 0, 0]} s={[0.12, 0.18, 0.22]} c="#f97316" />
      </group>
      <mesh ref={beaconARef} geometry={BOX_GEO} material={MAT_GLOW_RED} position={[0, 13.86, 0]} scale={[0.24, 0.24, 0.24]} />
      <mesh ref={beaconBRef} geometry={BOX_GEO} material={MAT_GLOW_RED} position={[-0.75, 13.42, -0.45]} scale={[0.18, 0.18, 0.18]} />
      {isNight && (
        <>
          <mesh geometry={POOL_GEO} material={MAT_CYAN_LIGHT_POOL} position={[0, 0.12, 0]} scale={[5.5, 5.5, 1]} />
          <mesh geometry={POOL_GEO} material={MAT_SOFT_LIGHT_POOL} position={[0, 0.12, 3.0]} scale={[3.4, 2.8, 1]} />
        </>
      )}
    </group>
  );
});
function ParkedAirliner({ x, z, rotY = 0, scale = 1, livery = "#16a34a", stripe = "#eab308", isNight = false }) {
  const airlinerFallback = (
    <>
      <mesh geometry={CYL_UNIT} material={toon("#f8fafc")} position={[0, 0.62, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.62, 4.6, 0.62]} />
      <Block p={[0, 0.66, 0]} s={[3.6, 0.10, 0.65]} c={livery} />
      <Block p={[0.15, 0.50, -1.75]} s={[1.15, 0.08, 3.1]} r={[0, 0.24, 0]} c="#e2e8f0" />
      <Block p={[0.15, 0.50, 1.75]} s={[1.15, 0.08, 3.1]} r={[0, -0.24, 0]} c="#e2e8f0" />
      <Block p={[-1.95, 1.25, 0]} s={[0.88, 1.15, 0.10]} r={[0, 0, -0.28]} c={livery} />
      <Block p={[-2.02, 1.48, 0]} s={[0.52, 0.22, 0.12]} r={[0, 0, -0.28]} c={stripe} />
    </>
  );
  return (
    <group position={[x, 0.08, z]} rotation={[0, rotY, 0]} scale={scale}>
      <PolyforkModel id={POLYFORK_MODELS.airliner} fitLength={5.4} rotation={[0, Math.PI / 2, 0]} tint={livery} nightGlow={isNight ? 0.14 : 0} fallback={airlinerFallback} />
      {isNight && (
        <>
          <mesh geometry={BOX_GEO} material={MAT_GLOW_RED} position={[-0.2, 0.54, -2.55]} scale={[0.12, 0.12, 0.12]} />
          <mesh geometry={BOX_GEO} material={MAT_GLOW_GREEN} position={[-0.2, 0.54, 2.55]} scale={[0.12, 0.12, 0.12]} />
        </>
      )}
    </group>
  );
}
const MAT_RWY_SYNC = new THREE.MeshBasicMaterial({color: "#ffffff", toneMapped: false,});
const SynchronizedRunwayLighting = memo(function SynchronizedRunwayLighting({ active = false }) {
  const meshRef = useRef();
  const data = useMemo(() => {
    const items = [];
    const push = (x, y, z, sx, sy, sz, color, kind, phase = 0, seqIdx = 0) => {items.push({ x, y, z, sx, sy, sz, color, kind, phase, seqIdx });};
    for (let x = -42.0; x <= 50.0; x += 3.5) {
      const col = x < -25.0 || x > 36.0 ? "#facc15" : "#f8fafc";
      push(x, 0.10, -118.4, 0.16, 0.11, 0.16, col, 0, 0, 0);
      push(x, 0.10, -112.0, 0.16, 0.11, 0.16, col, 0, 0, 0);
    }
    let clIdx = 0;
    for (let x = -40.5; x <= 48.5; x += 3.0) {
      const col = x < -22.5 ? (clIdx % 2 === 0 ? "#ef4444" : "#f8fafc") : "#f8fafc";
      push(x, 0.085, -115.2, 0.28, 0.05, 0.10, col, 1, clIdx * 0.42, clIdx);
      clIdx++;
    }
    for (let ti = 0; ti < 4; ti++) {
      const xW = -38.0 + ti * 3.0;
      const xE = 46.0 - ti * 3.0;
      push(xW, 0.085, -116.55, 0.55, 0.05, 0.16, "#f8fafc", 3, ti * 0.35, ti);
      push(xW, 0.085, -113.85, 0.55, 0.05, 0.16, "#f8fafc", 3, ti * 0.35, ti);
      push(xE, 0.085, -116.55, 0.55, 0.05, 0.16, "#f8fafc", 3, ti * 0.35, ti);
      push(xE, 0.085, -113.85, 0.55, 0.05, 0.16, "#f8fafc", 3, ti * 0.35, ti);
    }
    for (let tz = -117.8; tz <= -112.6; tz += 0.85) {push(-43.0, 0.10, tz, 0.18, 0.11, 0.32, "#22c55e", 3, 0, 0); push(51.0, 0.10, tz, 0.18, 0.11, 0.32, "#ef4444", 3, 0, 0);}
    for (let pi = 0; pi < 4; pi++) {
      const pCol = pi < 2 ? "#ef4444" : "#f8fafc";
      push(-38.0, 0.12, -110.8 - pi * 0.42, 0.24, 0.13, 0.24, pCol, 3, pi * 0.2, pi);
      push(46.0, 0.12, -110.8 - pi * 0.42, 0.24, 0.13, 0.24, pCol, 3, pi * 0.2, pi);
    }
    for (let bi = 0; bi < 6; bi++) {
      const seqFromOuter = 5 - bi;
      const xW = -45.2 - seqFromOuter * 1.65;
      const xE = 53.2 + seqFromOuter * 1.65;
      push(xW, 0.13, -115.2, 0.30, 0.13, 0.72, "#ffffff", 2, 0, bi);
      push(xE, 0.13, -115.2, 0.30, 0.13, 0.72, "#ffffff", 2, 0, bi);
      if (bi === 3) {
        push(xW, 0.11, -116.8, 0.20, 0.10, 1.4, "#fef08a", 0, 0, 0);
        push(xW, 0.11, -113.6, 0.20, 0.10, 1.4, "#fef08a", 0, 0, 0);
        push(xE, 0.11, -116.8, 0.20, 0.10, 1.4, "#fef08a", 0, 0, 0);
        push(xE, 0.11, -113.6, 0.20, 0.10, 1.4, "#fef08a", 0, 0, 0);
      }
    }
    for (let x = -30.5; x <= 38.5; x += 4.0) {
      const col = x < -17.0 || x > 26.0 ? "#facc15" : "#f8fafc";
      push(x, 0.10, -108.4, 0.14, 0.10, 0.14, col, 0, 0.4, 0);
      push(x, 0.10, -104.0, 0.14, 0.10, 0.14, col, 0, 0.4, 0);
    }
    let sClIdx = 0;
    for (let x = -29.0; x <= 37.0; x += 3.5) {push(x, 0.085, -106.2, 0.24, 0.05, 0.09, "#f8fafc", 1, sClIdx * 0.42, sClIdx); sClIdx++;}
    for (let tz = -108.0; tz <= -104.4; tz += 0.9) {push(-31.0, 0.10, tz, 0.16, 0.10, 0.30, "#22c55e", 3, 0, 0); push(39.0, 0.10, tz, 0.16, 0.10, 0.30, "#ef4444", 3, 0, 0);}
    for (let bi = 0; bi < 4; bi++) {
      const seqFromOuter = 3 - bi;
      push(-32.6 - seqFromOuter * 1.4, 0.12, -106.2, 0.24, 0.11, 0.55, "#ffffff", 2, 0, bi + 2);
      push(40.6 + seqFromOuter * 1.4, 0.12, -106.2, 0.24, 0.11, 0.55, "#ffffff", 2, 0, bi + 2);
    }
    for (let x = -32.0; x <= 40.0; x += 3.6) {
      push(x, 0.095, -99.9, 0.12, 0.09, 0.12, "#38bdf8", 4, x * 0.15, 0);
      push(x, 0.095, -102.1, 0.12, 0.09, 0.12, "#38bdf8", 4, x * 0.15, 0);
      push(x, 0.075, -101.0, 0.18, 0.05, 0.08, "#22c55e", 4, x * 0.15, 0);
    }
    for (const tx of [-33.0, -14.0, 4.0, 22.0, 41.0]) {for (let z = -114.0; z <= -102.5; z += 2.8) {push(tx, 0.075, z, 0.08, 0.05, 0.18, "#22c55e", 4, z * 0.2, 0);}}
    const count = items.length;
    const matrices = new Float32Array(count * 16);
    const baseR = new Float32Array(count);
    const baseG = new Float32Array(count);
    const baseB = new Float32Array(count);
    const initColors = new Float32Array(count * 3);
    const kinds = new Uint8Array(count);
    const phases = new Float32Array(count);
    const seqIndices = new Uint8Array(count);
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const it = items[i];
      m.makeScale(it.sx, it.sy, it.sz);
      m.setPosition(it.x, it.y, it.z);
      m.toArray(matrices, i * 16);
      col.set(it.color);
      baseR[i] = col.r;
      baseG[i] = col.g;
      baseB[i] = col.b;
      initColors[i * 3] = col.r;
      initColors[i * 3 + 1] = col.g;
      initColors[i * 3 + 2] = col.b;
      kinds[i] = it.kind;
      phases[i] = it.phase;
      seqIndices[i] = it.seqIdx;
    }
    return { count, matrices, baseR, baseG, baseB, initColors, kinds, phases, seqIndices };
  }, []);
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || data.count === 0) return;
    mesh.instanceMatrix.array.set(data.matrices);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor = new THREE.InstancedBufferAttribute(data.initColors, 3);
    mesh.instanceColor.needsUpdate = true;
  }, [data]);
  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh || !mesh.instanceColor || data.count === 0) return;
    const colArr = mesh.instanceColor.array;
    const { count, baseR, baseG, baseB, kinds, phases, seqIndices } = data;
    if (!active) {
      for (let i = 0; i < count; i++) {
        const off = i * 3;
        colArr[off] = 0.22;
        colArr[off + 1] = 0.25;
        colArr[off + 2] = 0.30;
      }
      mesh.instanceColor.needsUpdate = true;
      return;
    }
    const t = clock.elapsedTime;
    const rabbitStep = Math.floor(t * 9.5) % 6;
    const edgePulse = 0.92 + 0.32 * Math.sin(t * 2.8);
    for (let i = 0; i < count; i++) {
      const kind = kinds[i];
      let mult = 1.0;
      if (kind === 2) {const d = (rabbitStep - seqIndices[i] + 6) % 6; mult = d === 0 ? 1.55 : d === 1 ? 0.65 : 0.16;} else if (kind === 1) {const w = 0.5 + 0.5 * Math.sin(t * 5.8 + phases[i]); mult = 0.62 + 0.72 * w * w;} else if (kind === 3) {mult = 0.95 + 0.38 * Math.sin(t * 3.6 + phases[i]);} else if (kind === 4) {mult = 0.68 + 0.30 * Math.sin(t * 2.2 + phases[i]);} else {mult = edgePulse;}
      const off = i * 3;
      colArr[off] = Math.min(1.6, baseR[i] * mult);
      colArr[off + 1] = Math.min(1.6, baseG[i] * mult);
      colArr[off + 2] = Math.min(1.6, baseB[i] * mult);
    }
    mesh.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={meshRef} args={[BOX_GEO, MAT_RWY_SYNC, data.count]} frustumCulled={false} />
      {active && (
        <>
          <mesh geometry={POOL_GEO} material={MAT_SOFT_LIGHT_POOL} position={[-44.0, 0.08, -115.2]} scale={[5.2, 4.2, 1]} />
          <mesh geometry={POOL_GEO} material={MAT_SOFT_LIGHT_POOL} position={[52.0, 0.08, -115.2]} scale={[5.2, 4.2, 1]} />
          <mesh geometry={POOL_GEO} material={MAT_CYAN_LIGHT_POOL} position={[4.0, 0.08, -101.0]} scale={[26.0, 3.0, 1]} />
        </>
      )}
    </group>
  );
});
export const KotokaAirportComplex = memo(function KotokaAirportComplex({ x = 22.0, z = -106.0, scale = 0.80, isNight = false, terrainMats }) {
  const mainRwyMat = useMemo(() => createRunwayMaterial("03", "21", false), []);
  const secRwyMat = useMemo(() => createRunwayMaterial("03R", "21L", true), []);
  const apronMat = useMemo(() => createApronTextureMaterial(), []);
  const terminalGlassMat = useMemo(() => windowFacadeMat("kotoka_t3_glass", {cols: 16, rows: 2, warmBias: 0.55, coolBias: 0.40, litRatio: 0.90, glassHex: "#0ea5e9", seed: 314,}), []);
  return (
    <group position={[x, 0, z]} scale={scale}>
      <group position={[-4.0, 0, 105.5]}>
      <mesh geometry={BOX_GEO} material={terrainMats.seawall} position={[4.0, -0.015, -104.2]} scale={[114.0, 0.04, 34.4]} />
      <mesh geometry={BOX_GEO} material={terrainMats.turf} position={[4.0, 0.008, -104.2]} scale={[112.0, 0.05, 33.2]} />
      <Block p={[4.0, 0.036, -115.2]} s={[96.0, 0.04, 7.2]} c="#334155" />
      <mesh geometry={PLANE_GEO} material={mainRwyMat} position={[4.0, 0.060, -115.2]} scale={[94.0, 1, 6.4]} />
      <Block p={[4.0, 0.036, -106.2]} s={[72.0, 0.04, 5.2]} c="#334155" />
      <mesh geometry={PLANE_GEO} material={secRwyMat} position={[4.0, 0.060, -106.2]} scale={[70.0, 1, 4.4]} />
      <Block p={[4.0, 0.036, -101.0]} s={[74.0, 0.036, 2.2]} c="#1e293b" />
      <Block p={[4.0, 0.058, -101.0]} s={[73.0, 0.008, 0.14]} c="#eab308" />
      {[-33.0, -14.0, 4.0, 22.0, 41.0].map((tx, idx) => (
        <group key={`taxi_cross_${idx}`}>
          <Block p={[tx, 0.037, -110.7]} s={[2.1, 0.036, 15.2]} c="#1e293b" />
          <Block p={[tx, 0.058, -110.7]} s={[0.14, 0.008, 14.5]} c="#eab308" />
          <Block p={[tx, 0.059, -103.5]} s={[1.8, 0.008, 0.16]} c="#eab308" />
          <Block p={[tx, 0.059, -111.5]} s={[1.8, 0.008, 0.16]} c="#eab308" />
        </group>
      ))}
      <Block p={[4.0, 0.038, -97.6]} s={[58.0, 0.042, 6.8]} c="#475569" />
      <mesh geometry={PLANE_GEO} material={apronMat} position={[4.0, 0.062, -97.6]} scale={[56.0, 1, 6.2]} />
      <SynchronizedRunwayLighting active={isNight} />
      <group position={[5.0, 0, -92.6]}>
        <Block p={[0, 0.04, 1.8]} s={[36.0, 0.05, 5.2]} c="#64748b" />
        <Block p={[0, 1.05, 0]} s={[31.0, 2.0, 4.2]} c="#e2e8f0" />
        <mesh geometry={BOX_GEO} material={terminalGlassMat} position={[0, 1.15, -2.12]} scale={[29.5, 1.45, 0.08]} />
        <mesh geometry={BOX_GEO} material={terminalGlassMat} position={[0, 1.15, 2.12]} scale={[29.5, 1.45, 0.08]} />
        <Block p={[0, 2.18, 0]} s={[33.0, 0.24, 5.4]} c="#cbd5e1" />
        <Block p={[0, 2.48, 0]} s={[25.0, 0.36, 4.0]} c="#f8fafc" />
        <Block p={[0, 2.74, 0]} s={[17.5, 0.26, 2.6]} c="#0284c7" />
        <Block p={[0, 1.38, 2.95]} s={[16.0, 0.16, 1.8]} c="#f8fafc" />
        <Block p={[-5.2, 1.52, 3.8]} s={[5.2, 0.10, 0.12]} c="#dc2626" />
        <Block p={[0, 1.52, 3.8]} s={[5.2, 0.10, 0.12]} c="#eab308" />
        <Block p={[5.2, 1.52, 3.8]} s={[5.2, 0.10, 0.12]} c="#16a34a" />
        {[-7.0, -3.5, 0, 3.5, 7.0].map((px) => (<Block key={`t3_col_${px}`} p={[px, 0.72, 3.6]} s={[0.22, 1.35, 0.22]} c="#94a3b8" />))}
        {[-11.5, -5.8, 0, 5.8, 11.5].map((jx, ji) => (
          <group key={`jetway_${ji}`} position={[jx, 0, -2.9]}>
            <Block p={[0, 0.92, 0]} s={[0.68, 0.62, 2.2]} c="#cbd5e1" />
            <Block p={[0, 0.45, -0.85]} s={[0.16, 0.85, 0.16]} c="#475569" />
            <Block p={[0.35, 0.92, -1.25]} s={[0.65, 0.58, 1.2]} r={[0, -0.45, 0]} c="#e2e8f0" />
          </group>
        ))}
        {isNight && (
          <>
            <mesh geometry={POOL_GEO} material={MAT_SOFT_LIGHT_POOL} position={[0, 0.08, -4.6]} scale={[18.0, 4.5, 1]} />
            <mesh geometry={POOL_GEO} material={MAT_SOFT_LIGHT_POOL} position={[0, 0.08, 3.2]} scale={[14.0, 3.0, 1]} />
          </>
        )}
      </group>
      <RealisticATCTower x={-18.5} z={-98.2} isNight={isNight} />
      {[-34.0, -26.5].map((hx, hi) => (
        <group key={`hangar_${hi}`} position={[hx, 0, -92.5]}>
          <Block p={[0, 1.25, 0]} s={[6.2, 2.4, 4.8]} c="#475569" />
          <Block p={[0, 2.55, 0]} s={[6.4, 0.24, 5.0]} c="#cbd5e1" />
          <Block p={[0, 1.0, -2.42]} s={[4.6, 1.9, 0.10]} c="#1e293b" />
          <Block p={[0, 2.15, -2.44]} s={[4.8, 0.22, 0.12]} c={hi === 0 ? "#eab308" : "#0284c7"} />
        </group>
      ))}
      <group position={[34.0, 0, -93.0]}>
        <Block p={[0, 0.04, 0]} s={[8.4, 0.08, 5.6]} c="#334155" />
        {[-2.4, 0, 2.4].map((tx, ti) => (
          <group key={`jet_tank_${ti}`} position={[tx, 0.85, -0.8]}><mesh geometry={SPHERE_TANK} material={toon("#f8fafc")} /><Block p={[0, -0.55, 0]} s={[1.1, 0.4, 1.1]} c="#64748b" /></group>
        ))}
        <Block p={[0, 0.72, 1.5]} s={[6.8, 1.35, 2.1]} c="#dc2626" />
        <Block p={[0, 1.44, 1.5]} s={[7.0, 0.16, 2.3]} c="#f8fafc" />
      </group>
      <group position={[18.0, 0, -89.4]}>
        <Block p={[0, 0.16, 0]} s={[12.5, 0.26, 1.4]} c="#94a3b8" />
        <Block p={[0, 1.25, 0]} s={[10.5, 0.14, 1.3]} c="#0284c7" />
        {[-4.2, 0, 4.2].map((px) => (<Block key={`air_rail_p_${px}`} p={[px, 0.72, 0]} s={[0.14, 1.0, 0.14]} c="#e2e8f0" />))}
      </group>
      <ParkedAirliner x={-6.5} z={-97.8} rotY={Math.PI / 2} scale={1.12} livery="#16a34a" stripe="#eab308" isNight={isNight} />
      <ParkedAirliner x={-0.6} z={-97.8} rotY={Math.PI / 2} scale={1.08} livery="#dc2626" stripe="#f8fafc" isNight={isNight} />
      <ParkedAirliner x={5.4} z={-97.8} rotY={Math.PI / 2} scale={1.15} livery="#0284c7" stripe="#38bdf8" isNight={isNight} />
      <ParkedAirliner x={11.4} z={-97.8} rotY={Math.PI / 2} scale={1.05} livery="#eab308" stripe="#1e293b" isNight={isNight} />
      <ParkedAirliner x={17.2} z={-97.8} rotY={Math.PI / 2} scale={0.95} livery="#7c3aed" stripe="#f8fafc" isNight={isNight} />
      <ParkedAirliner x={-30.2} z={-97.6} rotY={0.45} scale={0.92} livery="#ea580c" stripe="#f8fafc" isNight={isNight} />
      </group>
    </group>
  );
});
function smoothStep01(t) {const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c);}
function ShipToShoreCrane({x, z, rotY = 0, color = "#dc2626", containerColor = "#0284c7", phase = 0, cycleSec = 18.0, isNight = false,}) {
  const gantryRef = useRef();
  const trolleyRef = useRef();
  const cableRef = useRef();
  const spreaderRef = useRef();
  const cargoRef = useRef();
  const beaconARef = useRef();
  const beaconBRef = useRef();
  const nightPoolRef = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const u = ((t + phase) % cycleSec) / cycleSec;
    const cycleIdx = Math.floor((t + phase) / cycleSec);
    const bayDir = cycleIdx % 2 === 0 ? 1 : -1;
    let gantryX = 0;
    let trolleyZ = 6.15;
    let spreaderY = 3.55;
    let hasCargo = false;
    if (u < 0.14) {
      const p = smoothStep01(u / 0.14);
      gantryX = bayDir * (-0.95 + p * 1.9);
      trolleyZ = 6.15;
      spreaderY = 3.55;
      hasCargo = false;
    } else if (u < 0.28) {
      const p = smoothStep01((u - 0.14) / 0.14);
      gantryX = bayDir * 0.95;
      trolleyZ = 6.15;
      spreaderY = 3.55 - p * 1.60;
      hasCargo = p > 0.85;
    } else if (u < 0.42) {
      const p = smoothStep01((u - 0.28) / 0.14);
      gantryX = bayDir * 0.95;
      trolleyZ = 6.15;
      spreaderY = 1.95 + p * 1.60;
      hasCargo = true;
    } else if (u < 0.60) {
      const p = smoothStep01((u - 0.42) / 0.18);
      gantryX = bayDir * 0.95;
      trolleyZ = 6.15 - p * 6.45;
      spreaderY = 3.55;
      hasCargo = true;
    } else if (u < 0.74) {
      const p = smoothStep01((u - 0.60) / 0.14);
      gantryX = bayDir * 0.95;
      trolleyZ = -0.30;
      spreaderY = 3.55 - p * 2.55;
      hasCargo = p < 0.88;
    } else if (u < 0.86) {
      const p = smoothStep01((u - 0.74) / 0.12);
      gantryX = bayDir * 0.95;
      trolleyZ = -0.30 + p * 6.45;
      spreaderY = 1.00 + p * 2.55;
      hasCargo = false;
    } else {
      gantryX = bayDir * 0.95;
      trolleyZ = 6.15;
      spreaderY = 3.55;
      hasCargo = false;
    }
    if (gantryRef.current) gantryRef.current.position.x = gantryX;
    if (trolleyRef.current) trolleyRef.current.position.z = trolleyZ;
    const cableLen = Math.max(0.25, 4.68 - spreaderY);
    if (cableRef.current) {cableRef.current.position.y = spreaderY + cableLen * 0.5; cableRef.current.scale.y = cableLen;}
    if (spreaderRef.current) {spreaderRef.current.position.y = spreaderY;}
    if (cargoRef.current) {cargoRef.current.position.y = spreaderY - 0.36; cargoRef.current.visible = hasCargo;}
    if (nightPoolRef.current) {nightPoolRef.current.position.set(gantryX, 0.15, trolleyZ);}
    const blink = Math.sin(t * 5.2 + phase) > 0;
    if (beaconARef.current) beaconARef.current.visible = blink;
    if (beaconBRef.current) beaconBRef.current.visible = !blink;
  });
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <group ref={gantryRef}>
        <Block p={[-1.1, 0.25, -1.1]} s={[0.52, 0.42, 0.45]} c="#1e293b" />
        <Block p={[1.1, 0.25, -1.1]} s={[0.52, 0.42, 0.45]} c="#1e293b" />
        <Block p={[-1.1, 0.25, 1.1]} s={[0.52, 0.42, 0.45]} c="#1e293b" />
        <Block p={[1.1, 0.25, 1.1]} s={[0.52, 0.42, 0.45]} c="#1e293b" />
        {[[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1],].map(([lx, lz], i) => (<Block key={`leg_${i}`} p={[lx, 2.7, lz]} s={[0.26, 4.8, 0.26]} c={color} />))}
        <Block p={[0, 3.85, -1.1]} s={[2.45, 0.28, 0.28]} c="#f8fafc" />
        <Block p={[0, 3.85, 1.1]} s={[2.45, 0.28, 0.28]} c="#f8fafc" />
        <Block p={[-1.1, 5.65, 0]} s={[0.22, 1.35, 2.3]} c={color} />
        <Block p={[1.1, 5.65, 0]} s={[0.22, 1.35, 2.3]} c={color} />
        <Block p={[0, 4.95, 1.95]} s={[2.4, 0.36, 9.6]} c={color} />
        <Block p={[0, 5.22, 1.95]} s={[2.1, 0.18, 9.2]} c="#f8fafc" />
        <Block p={[-0.95, 5.65, 3.2]} s={[0.08, 0.08, 4.8]} r={[0.28, 0, 0]} c="#cbd5e1" />
        <Block p={[0.95, 5.65, 3.2]} s={[0.08, 0.08, 4.8]} r={[0.28, 0, 0]} c="#cbd5e1" />
        <Block p={[0, 5.35, -2.0]} s={[1.8, 0.85, 1.4]} c="#f8fafc" />
        <group ref={trolleyRef} position={[0, 0, 6.15]}>
          <Block p={[0, 4.80, 0]} s={[1.4, 0.18, 1.2]} c="#334155" />
          <Block p={[0, 4.42, 0]} s={[0.85, 0.55, 0.95]} c="#eab308" />
          <Block p={[0, 4.42, 0.49]} s={[0.72, 0.34, 0.04]} c={isNight ? "#fef08a" : "#38bdf8"} />
          <mesh ref={cableRef} geometry={BOX_GEO} material={toon("#94a3b8")} position={[0, 4.1, 0]} scale={[0.10, 1.2, 0.10]} />
          <mesh ref={spreaderRef} geometry={BOX_GEO} material={toon("#eab308")} position={[0, 3.55, 0]} scale={[1.95, 0.14, 0.86]} />
          <mesh ref={cargoRef} geometry={BOX_GEO} material={toon(containerColor)} position={[0, 3.19, 0]} scale={[1.9, 0.62, 0.82]} />
        </group>
        {isNight && (
          <>
            <mesh ref={beaconARef} geometry={BOX_GEO} material={MAT_GLOW_RED} position={[-1.1, 6.45, 0]} scale={[0.2, 0.2, 0.2]} />
            <mesh ref={beaconBRef} geometry={BOX_GEO} material={MAT_GLOW_AMBER} position={[1.1, 6.45, 0]} scale={[0.2, 0.2, 0.2]} />
            <mesh geometry={BOX_GEO} material={MAT_GLOW_WHITE} position={[0, 4.95, 6.65]} scale={[0.22, 0.22, 0.22]} />
            <mesh ref={nightPoolRef} geometry={POOL_GEO} material={MAT_SOFT_LIGHT_POOL} position={[0, 0.15, 6.15]} scale={[2.8, 2.8, 1]} />
          </>
        )}
      </group>
    </group>
  );
}
function DockedContainerFreighter({ x, z, rotY = 0, hullColor = "#0f172a", isNight = false }) {
  return (
    <group position={[x, -0.05, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.38, 0]} s={[10.4, 0.78, 2.45]} c={hullColor} />
      <Block p={[5.45, 0.42, 0]} s={[1.45, 0.72, 1.55]} c="#b91c1c" />
      <Block p={[0, 0.80, 0]} s={[10.2, 0.08, 2.38]} c="#7f1d1d" />
      <Block p={[-3.7, 1.65, 0]} s={[1.55, 1.65, 2.15]} c="#f8fafc" />
      <Block p={[-3.7, 2.25, 0]} s={[1.85, 0.34, 2.45]} c="#e2e8f0" />
      <Block p={[-3.2, 2.25, 0]} s={[0.85, 0.24, 2.48]} c={isNight ? "#fef08a" : "#0284c7"} />
      <Block p={[-4.2, 2.75, 0]} s={[0.62, 0.85, 0.62]} c="#dc2626" />
      <Block p={[-4.2, 3.18, 0]} s={[0.64, 0.14, 0.64]} c="#0f172a" />
      {[-1.8, -0.1, 1.6, 3.3].map((cx, idx) => (
        <group key={`ship_stack_${idx}`} position={[cx, 1.06, 0]}>
          <Block p={[0, 0, -0.58]} s={[1.45, 0.48, 0.72]} c={idx % 2 === 0 ? "#dc2626" : "#0284c7"} />
          <Block p={[0, 0, 0.58]} s={[1.45, 0.48, 0.72]} c={idx % 2 === 0 ? "#16a34a" : "#eab308"} />
          <Block p={[0, 0.48, -0.58]} s={[1.45, 0.48, 0.72]} c={idx % 2 === 0 ? "#ea580c" : "#2563eb"} />
          <Block p={[0, 0.48, 0.58]} s={[1.45, 0.48, 0.72]} c={idx % 2 === 0 ? "#0ea5e9" : "#b91c1c"} />
        </group>
      ))}
      {isNight && (
        <>
          <mesh geometry={BOX_GEO} material={MAT_GLOW_RED} position={[-3.7, 2.65, -1.15]} scale={[0.16, 0.16, 0.16]} />
          <mesh geometry={BOX_GEO} material={MAT_GLOW_GREEN} position={[-3.7, 2.65, 1.15]} scale={[0.16, 0.16, 0.16]} />
          <mesh geometry={BOX_GEO} material={MAT_GLOW_WHITE} position={[5.6, 1.02, 0]} scale={[0.16, 0.16, 0.16]} />
        </>
      )}
    </group>
  );
}
export const DeepwaterHarbourComplex = memo(function DeepwaterHarbourComplex({ x = 87.0, z = 46.5, isNight = false, terrainMats }) {
  const containerPalette = ["#dc2626", "#2563eb", "#16a34a", "#ea580c", "#eab308", "#0284c7", "#7c3aed"];
  const dx = x - 87.0;
  const dz = z - 42.5;
  return (
    <group position={[dx, 0, dz]}>
      <mesh geometry={BOX_GEO} material={terrainMats.seawall} position={[87.0, 0.04, 42.5]} scale={[39.0, 0.14, 13.0]} />
      <mesh geometry={BOX_GEO} material={terrainMats.plaza} position={[87.0, 0.115, 42.5]} scale={[37.8, 0.03, 12.0]} />
      <mesh geometry={BOX_GEO} material={terrainMats.seawall} position={[72.2, 0.05, 53.5]} scale={[7.2, 0.18, 12.2]} />
      <Block p={[72.2, 0.16, 53.5]} s={[6.8, 0.06, 11.8]} c="#475569" />
      <mesh geometry={BOX_GEO} material={terrainMats.seawall} position={[101.8, 0.05, 53.5]} scale={[7.2, 0.18, 12.2]} />
      <Block p={[101.8, 0.16, 53.5]} s={[6.8, 0.06, 11.8]} c="#475569" />
      <Block p={[76.5, 0.12, 60.2]} s={[14.5, 0.34, 1.8]} c="#57534e" />
      <Block p={[98.0, 0.12, 60.2]} s={[13.0, 0.34, 1.8]} c="#57534e" />
      <Block p={[83.4, 0.65, 60.2]} s={[0.6, 1.1, 0.6]} c="#f8fafc" />
      <Block p={[83.4, 1.30, 60.2]} s={[0.5, 0.25, 0.5]} c={isNight ? "#ef4444" : "#dc2626"} />
      <Block p={[91.8, 0.65, 60.2]} s={[0.6, 1.1, 0.6]} c="#f8fafc" />
      <Block p={[91.8, 1.30, 60.2]} s={[0.5, 0.25, 0.5]} c={isNight ? "#22c55e" : "#16a34a"} />
      <Block p={[72.1, 0.19, 53.5]} s={[0.14, 0.05, 11.4]} c="#94a3b8" />
      <Block p={[74.3, 0.19, 53.5]} s={[0.14, 0.05, 11.4]} c="#94a3b8" />
      <Block p={[99.7, 0.19, 53.5]} s={[0.14, 0.05, 11.4]} c="#94a3b8" />
      <Block p={[101.9, 0.19, 53.5]} s={[0.14, 0.05, 11.4]} c="#94a3b8" />
      <ShipToShoreCrane x={73.2} z={51.0} rotY={Math.PI / 2} color="#dc2626" containerColor="#0284c7" phase={0.0} cycleSec={18.0} isNight={isNight} />
      <ShipToShoreCrane x={73.2} z={56.2} rotY={Math.PI / 2} color="#ea580c" containerColor="#16a34a" phase={9.0} cycleSec={18.0} isNight={isNight} />
      <ShipToShoreCrane x={100.8} z={51.0} rotY={-Math.PI / 2} color="#eab308" containerColor="#dc2626" phase={4.5} cycleSec={18.0} isNight={isNight} />
      <ShipToShoreCrane x={100.8} z={56.2} rotY={-Math.PI / 2} color="#dc2626" containerColor="#2563eb" phase={13.5} cycleSec={18.0} isNight={isNight} />
      <DockedContainerFreighter x={79.5} z={53.6} rotY={Math.PI / 2} hullColor="#0f172a" isNight={isNight} />
      <DockedContainerFreighter x={94.5} z={53.6} rotY={-Math.PI / 2} hullColor="#1e3a8a" isNight={isNight} />
      <group position={[87.0, 0.0, 52.0]}>
        <Block p={[0, 0.12, 0]} s={[2.1, 0.26, 0.85]} c="#dc2626" />
        <Block p={[-0.2, 0.36, 0]} s={[0.85, 0.36, 0.66]} c="#f8fafc" />
        <Block p={[-0.45, 0.62, 0]} s={[0.2, 0.24, 0.2]} c="#eab308" />
      </group>
      {[72.0, 77.5, 83.0, 88.5, 94.0, 99.5].map((cx, ci) =>
        [43.8, 45.2, 46.6].map((cz, ri) => (
          <group key={`cont_${ci}_${ri}`} position={[cx, 0.13, cz]}>
            <Block p={[0, 0.28, 0]} s={[4.2, 0.54, 0.92]} c={containerPalette[(ci + ri) % containerPalette.length]} />
            {(ci + ri) % 2 === 0 && (<Block p={[0, 0.82, 0]} s={[4.2, 0.54, 0.92]} c={containerPalette[(ci * 2 + ri + 3) % containerPalette.length]} />)}
            {(ci + ri) % 3 === 0 && (<Block p={[-0.8, 1.36, 0]} s={[2.4, 0.54, 0.92]} c={containerPalette[(ci + ri * 2 + 5) % containerPalette.length]} />)}
          </group>
        ))
      )}
      <group position={[87.0, 0.12, 40.8]}>
        <Block p={[0, 1.25, 0]} s={[5.4, 2.5, 2.4]} c="#cbd5e1" />
        <Block p={[0, 2.95, 0]} s={[3.2, 1.2, 1.8]} c={isNight ? "#fef08a" : "#0284c7"} />
        <Block p={[0, 3.65, 0]} s={[3.5, 0.16, 2.1]} c="#0f172a" />
        <Block p={[-11.5, 0.95, 0]} s={[8.4, 1.9, 2.8]} c="#475569" />
        <Block p={[-11.5, 1.98, 0]} s={[8.7, 0.18, 3.0]} c="#94a3b8" />
        {[9.5, 11.8, 14.1].map((sx, si) => (<mesh key={`port_silo_${si}`} geometry={CYL_UNIT} material={toon("#e2e8f0")} position={[sx, 1.65, 0]} scale={[1.6, 3.3, 1.6]} />))}
      </group>
      {isNight && (
        <>
          <mesh geometry={POOL_GEO} material={MAT_SOFT_LIGHT_POOL} position={[87.0, 0.16, 44.5]} scale={[16.0, 6.0, 1]} />
          <mesh geometry={POOL_GEO} material={MAT_CYAN_LIGHT_POOL} position={[87.0, 0.16, 53.5]} scale={[14.0, 7.5, 1]} />
        </>
      )}
    </group>
  );
});
export const CentralTrainStationComplex = memo(function CentralTrainStationComplex({ x = 61.0, z = -35.0, scale = 0.42, isNight = false, terrainMats }) {
  const stationFacadeMat = useMemo(() => windowFacadeMat("central_station_facade", {cols: 14, rows: 2, warmBias: 0.72, coolBias: 0.22, litRatio: 0.92, glassHex: "#1e3a5f", seed: 404,}), []);
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh geometry={BOX_GEO} material={terrainMats.plaza} position={[0, 0.025, 0]} scale={[33.0, 0.03, 10.4]} />
      <Block p={[0, 0.042, 0]} s={[34.5, 0.02, 5.2]} c="#3f3a36" />
      {[-1.55, 0, 1.55].map((tz, ti) => (
        <group key={`stn_trk_${ti}`}> <Block p={[0, 0.068, tz - 0.30]} s={[34.5, 0.04, 0.07]} c="#cbd5e1" /> <Block p={[0, 0.068, tz + 0.30]} s={[34.5, 0.04, 0.07]} c="#cbd5e1" /> </group>
      ))}
      {[-2.55, -0.78, 0.78, 2.55].map((pz, pi) => (
        <group key={`plat_${pi}`} position={[0, 0, pz]}>
          <Block p={[0, 0.14, 0]} s={[26.0, 0.22, 0.72]} c="#64748b" />
          <Block p={[0, 0.258, pz > 0 ? -0.30 : 0.30]} s={[26.0, 0.018, 0.09]} c="#fcd116" />
          <Block p={[0, 0.258, pz < 0 ? -0.30 : 0.30]} s={[26.0, 0.018, 0.09]} c="#fcd116" />
          {[-8.0, -3.0, 3.0, 8.0].map((bx, bi) => (
            <group key={`bench_${bi}`} position={[bx, 0, 0]}><Block p={[0, 0.34, 0]} s={[1.1, 0.16, 0.26]} c="#92400e" /><Block p={[0, 0.44, 0]} s={[1.12, 0.06, 0.08]} c="#fcd116" /></group>
          ))}
        </group>
      ))}
      <Block p={[0, 2.12, -3.55]} s={[21.6, 0.22, 0.32]} c="#b45309" />
      <Block p={[0, 2.12, 3.55]} s={[21.6, 0.22, 0.32]} c="#b45309" />
      <Block p={[0, 2.26, -3.55]} s={[21.8, 0.08, 0.36]} c="#fcd116" />
      <Block p={[0, 2.26, 3.55]} s={[21.8, 0.08, 0.36]} c="#fcd116" />
      {[-10.2, -6.8, -3.4, 0, 3.4, 6.8, 10.2].map((ax, ai) => (
        <group key={`col_${ai}`}>
          <Block p={[ax, 1.08, -3.55]} s={[0.32, 2.10, 0.32]} c="#334155" />
          <Block p={[ax, 1.08, 3.55]} s={[0.32, 2.10, 0.32]} c="#334155" />
          <Block p={[ax, 0.22, -3.55]} s={[0.42, 0.36, 0.42]} c="#9a3412" />
          <Block p={[ax, 0.22, 3.55]} s={[0.42, 0.36, 0.42]} c="#9a3412" />
          <Block p={[ax, 2.02, -3.55]} s={[0.40, 0.14, 0.40]} c="#fcd116" />
          <Block p={[ax, 2.02, 3.55]} s={[0.40, 0.14, 0.40]} c="#fcd116" />
        </group>
      ))}
      <mesh geometry={STATION_GLASS_VAULT_GEO} material={isNight ? MAT_STATION_GLASS_NIGHT : MAT_STATION_GLASS} position={[0, 2.18, 0]} scale={[21.2, 1.0, 1.0]} />
      <Block p={[0, 5.72, 0]} s={[21.6, 0.14, 0.38]} c="#0f172a" />
      <Block p={[0, 5.83, 0]} s={[21.4, 0.08, 0.18]} c="#fcd116" />
      {[-10.2, -6.8, -3.4, 0, 3.4, 6.8, 10.2].map((ax, ai) => (
        <group key={`arch_${ai}`} position={[ax, 2.18, 0]}>
          <mesh geometry={STATION_ARCH_GEO} material={toon(ai === 0 || ai === 6 ? "#b45309" : "#1e293b")} rotation={[0, Math.PI / 2, 0]} />
          <Block p={[0, 1.45, 0]} s={[0.10, 0.10, 6.4]} c="#475569" />
          <Block p={[0, 2.48, 0]} s={[0.12, 1.95, 0.12]} c="#fcd116" />
        </group>
      ))}
      {[-10.6, 10.6].map((px, pi) => (
        <group key={`portal_gable_${pi}`} position={[px, 3.85, 0]}>
          <Block p={[0, 0.15, 0]} s={[0.16, 0.24, 5.8]} c="#ce1126" />
          <Block p={[0, -0.09, 0]} s={[0.16, 0.24, 6.2]} c="#fcd116" />
          <Block p={[0, -0.33, 0]} s={[0.16, 0.24, 6.5]} c="#006b3f" />
          <Block p={[pi === 0 ? -0.10 : 0.10, -0.09, 0]} s={[0.06, 0.34, 0.34]} r={[Math.PI / 4, 0, 0]} c="#09090b" />
        </group>
      ))}
      <group position={[0, 0, 4.15]}>
        <Block p={[0, 1.38, 0]} s={[19.8, 2.68, 2.15]} c="#f3e5ab" />
        <mesh geometry={BOX_GEO} material={stationFacadeMat} position={[0, 1.55, 1.10]} scale={[18.0, 1.48, 0.06]} />
        <Block p={[0, 2.58, 1.09]} s={[19.9, 0.10, 0.08]} c="#ce1126" />
        <Block p={[0, 2.48, 1.09]} s={[19.9, 0.10, 0.08]} c="#fcd116" />
        <Block p={[0, 2.38, 1.09]} s={[19.9, 0.10, 0.08]} c="#006b3f" />
        <Block p={[0, 2.82, 0]} s={[20.4, 0.26, 2.45]} c="#7c2d12" />
        <Block p={[0, 1.62, 1.25]} s={[5.4, 3.15, 0.95]} c="#fafaf9" />
        <Block p={[-2.1, 1.55, 1.72]} s={[0.38, 2.9, 0.22]} c="#d97706" />
        <Block p={[2.1, 1.55, 1.72]} s={[0.38, 2.9, 0.22]} c="#d97706" />
        <mesh geometry={STATION_ARCH_GEO} material={toon("#b45309")} position={[0, 1.45, 1.74]} scale={[0.42, 0.42, 0.8]} />
        <Block p={[0, 0.88, 1.72]} s={[3.1, 1.72, 0.14]} c={isNight ? "#fde047" : "#0f172a"} />
        <Block p={[0, 3.30, 1.25]} s={[5.8, 0.36, 1.15]} c="#9a3412" />
        <Block p={[0, 3.65, 1.65]} s={[2.4, 0.38, 0.12]} c="#fcd116" />
        <Block p={[0, 3.80, 1.67]} s={[2.3, 0.12, 0.13]} c="#ce1126" />
        <Block p={[0, 3.50, 1.67]} s={[2.3, 0.12, 0.13]} c="#006b3f" />
        <Block p={[0, 3.65, 1.72]} s={[0.18, 0.18, 0.06]} r={[0, 0, Math.PI / 4]} c="#09090b" />
        <group position={[0, 0, 0.65]}>
          <Block p={[0, 4.95, 0]} s={[2.15, 3.9, 2.15]} c="#f8fafc" />
          <Block p={[-1.02, 4.95, 1.02]} s={[0.18, 3.85, 0.18]} c="#b45309" />
          <Block p={[1.02, 4.95, 1.02]} s={[0.18, 3.85, 0.18]} c="#b45309" />
          <Block p={[-1.02, 4.95, -1.02]} s={[0.18, 3.85, 0.18]} c="#b45309" />
          <Block p={[1.02, 4.95, -1.02]} s={[0.18, 3.85, 0.18]} c="#b45309" />
          <Block p={[0, 7.02, 0]} s={[2.4, 0.36, 2.4]} c="#7c2d12" />
          <Block p={[0, 5.80, 1.10]} s={[1.28, 1.28, 0.06]} c="#d97706" />
          <Block p={[0, 5.80, 1.12]} s={[1.12, 1.12, 0.08]} c={isNight ? "#fef08a" : "#ffffff"} />
          <Block p={[0, 5.80, -1.12]} s={[1.12, 1.12, 0.08]} c={isNight ? "#fef08a" : "#ffffff"} />
          <Block p={[1.12, 5.80, 0]} s={[0.08, 1.12, 1.12]} c={isNight ? "#fef08a" : "#ffffff"} />
          <Block p={[-1.12, 5.80, 0]} s={[0.08, 1.12, 1.12]} c={isNight ? "#fef08a" : "#ffffff"} />
          <Block p={[0, 5.88, 1.18]} s={[0.09, 0.44, 0.04]} c="#0f172a" />
          <Block p={[0.18, 5.80, 1.18]} s={[0.36, 0.08, 0.04]} c="#0f172a" />
          <Block p={[0, 7.72, 0]} s={[1.50, 1.12, 1.50]} c="#9a3412" />
          <Block p={[0, 8.52, 0]} s={[0.14, 0.85, 0.14]} c="#fcd116" />
          {isNight && (<mesh geometry={BOX_GEO} material={MAT_GLOW_RED} position={[0, 8.98, 0]} scale={[0.18, 0.18, 0.18]} />)}
        </group>
      </group>
      {[-15.2, 15.2].map((gx, gi) => (
        <group key={`stn_gantry_${gi}`} position={[gx, 0, 0]}>
          <Block p={[0, 1.35, -2.9]} s={[0.18, 2.7, 0.18]} c="#334155" />
          <Block p={[0, 1.35, 2.9]} s={[0.18, 2.7, 0.18]} c="#334155" />
          <Block p={[0, 2.65, 0]} s={[0.22, 0.22, 6.0]} c="#475569" />
          {[-1.55, 0, 1.55].map((sz, si) => (<mesh key={`sig_${si}`} geometry={BOX_GEO} material={si === 1 ? MAT_GLOW_GREEN : MAT_GLOW_AMBER} position={[0, 2.42, sz]} scale={[0.24, 0.24, 0.24]} />))}
        </group>
      ))}
      {isNight && (
        <>
          <mesh geometry={POOL_GEO} material={MAT_SOFT_LIGHT_POOL} position={[0, 0.12, 0]} scale={[14.0, 4.5, 1]} />
          <mesh geometry={POOL_GEO} material={MAT_SOFT_LIGHT_POOL} position={[0, 0.12, 5.2]} scale={[11.0, 2.8, 1]} />
        </>
      )}
    </group>
  );
});
