import { memo, useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Block, toon, toonRamp, softPoolTexture, createSoftRayShaderMaterial, windowFacadeMat } from "./pixel";
import { getCityHillElevation } from "./TerrainCartographyAndRiverFlow";
const BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const PLANE_GEO = new THREE.PlaneGeometry(1, 1);
PLANE_GEO.rotateX(-Math.PI / 2);
const POOL_GEO = new THREE.PlaneGeometry(1.6, 1.6);
POOL_GEO.rotateX(-Math.PI / 2);
const CYL_UNIT = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const SHELL_ARC_GEO = new THREE.CylinderGeometry(4.8, 4.8, 5.8, 22, 1, true, -Math.PI * 0.5, Math.PI);
const SHELL_RIB_GEO = new THREE.TorusGeometry(4.88, 0.16, 6, 22, Math.PI);
const SPHERE_OBSERVATORY = new THREE.SphereGeometry(0.65, 14, 14);
const _texCache = new Map();
function createGolfCourseMaterial() {
  const key = "royal_accra_golf_turf_v1";
  if (_texCache.has(key)) return _texCache.get(key);
  let map = null;
  if (typeof document !== "undefined") {
    const w = 1024;
    const h = 768;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#1f5f2b";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const rx = Math.abs((Math.sin(i * 19.73) * 43758.5453) % 1) * w;
      const ry = Math.abs((Math.sin(i * 91.17) * 24634.6345) % 1) * h;
      ctx.fillStyle = i % 2 === 0 ? "rgba(74, 222, 128, 0.06)" : "rgba(15, 50, 20, 0.14)";
      ctx.fillRect(rx, ry, 5, 5);
    }
    const fairways = [[140, 120, 420, 110, 680, 165], [760, 140, 890, 290, 840, 460], [620, 320, 410, 270, 200, 360], [150, 490, 380, 560, 610, 495], [690, 520, 880, 580, 820, 665], [130, 635, 360, 650, 520, 655],];
    fairways.forEach(([x0, y0, x1, y1, x2, y2]) => {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#2f8540";
      ctx.lineWidth = 104;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, x2, y2);
      ctx.stroke();
      ctx.strokeStyle = "#48a84c";
      ctx.lineWidth = 74;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, x2, y2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(163, 230, 53, 0.22)";
      ctx.lineWidth = 68;
      ctx.setLineDash([18, 18]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, x2, y2);
      ctx.stroke();
      ctx.restore();
    });
    ctx.save();
    ctx.strokeStyle = "#d6d3d1";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(520, 725);
    ctx.bezierCurveTo(210, 690, 95, 450, 150, 155);
    ctx.bezierCurveTo(240, 75, 760, 85, 895, 220);
    ctx.bezierCurveTo(935, 410, 885, 630, 640, 695);
    ctx.lineTo(520, 725);
    ctx.stroke();
    ctx.restore();
    const greens = [[140, 120, 34], [420, 120, 32], [680, 165, 36], [855, 445, 34], [620, 320, 33], [205, 355, 35], [380, 550, 32], [610, 495, 36], [825, 650, 32],];
    greens.forEach(([gx, gy, gr], idx) => {
      ctx.fillStyle = "#f3dba2";
      ctx.beginPath();
      ctx.ellipse(gx + (idx % 2 === 0 ? 44 : -44), gy + 24, 24, 14, idx * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#d9b977";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#65c456";
      ctx.beginPath();
      ctx.arc(gx, gy, gr + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#84cc16";
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    });
    map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
  }
  const mat = new THREE.MeshToonMaterial({map, gradientMap: toonRamp(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,});
  _texCache.set(key, mat);
  return mat;
}
const GOLF_FLAG_OFFSETS = [[-15.2, -13.2], [-3.8, -13.2], [7.0, -11.4], [14.2, -0.5], [4.5, -5.2], [-12.6, -3.6], [-5.5, 4.4], [4.0, 2.2], [13.0, 8.8],];
export const RoyalAccraGolfCourse = memo(function RoyalAccraGolfCourse({ x = 15.2, z = -22.6, scale = 0.56, inTown = true, isNight = false, terrainMats }) {
  const courseMat = useMemo(() => createGolfCourseMaterial(), []);
  const nightPoolMat = useMemo(() => new THREE.MeshBasicMaterial({color: "#fef08a", map: softPoolTexture(), transparent: true, opacity: 0.48, depthWrite: false, blending: THREE.AdditiveBlending,}), []);
  useEffect(() => () => {nightPoolMat.dispose();}, [nightPoolMat]);
  const cartARef = useRef();
  const cartBRef = useRef();
  const flagRefs = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (cartARef.current) {
      const a = t * 0.24;
      const cx = Math.cos(a) * 14.5;
      const cz = Math.sin(a) * 9.5;
      const nx = Math.cos(a + 0.05) * 14.5;
      const nz = Math.sin(a + 0.05) * 9.5;
      cartARef.current.position.set(cx, 0.07, cz - 1.5);
      cartARef.current.rotation.y = Math.atan2(nx - cx, nz - cz);
    }
    if (cartBRef.current) {
      const b = -t * 0.21 + 2.4;
      const cx = Math.cos(b) * 11.2;
      const cz = Math.sin(b) * 7.2;
      const nx = Math.cos(b - 0.05) * 11.2;
      const nz = Math.sin(b - 0.05) * 7.2;
      cartBRef.current.position.set(cx, 0.07, cz - 1.5);
      cartBRef.current.rotation.y = Math.atan2(nx - cx, nz - cz);
    }
    for (let i = 0; i < flagRefs.current.length; i++) {const f = flagRefs.current[i]; if (f) f.rotation.y = Math.sin(t * 3.8 + i * 0.9) * 0.26;}
  });
  return (
    <group position={[x, 0, z]} scale={[scale, scale, scale]}>
      {!inTown && (
        <>
          <mesh geometry={BOX_GEO} material={terrainMats.wetSand} position={[0, -0.07, 0]} scale={[47.0, 0.06, 37.5]} />
          <mesh geometry={BOX_GEO} material={terrainMats.drySand} position={[0, -0.045, 0]} scale={[45.2, 0.06, 36.2]} />
        </>
      )}
      <mesh geometry={BOX_GEO} material={terrainMats.plaza || terrainMats.seawall} position={[0, 0.015, 0]} scale={[43.2, 0.05, 34.4]} />
      <mesh geometry={BOX_GEO} material={terrainMats.turf} position={[0, 0.032, 0]} scale={[42.2, 0.04, 33.4]} />
      <mesh geometry={PLANE_GEO} material={courseMat} position={[0, 0.046, 0]} scale={[41.6, 1, 33.0]} />
      <group position={[-1.8, 0.052, -0.8]}>
        <Block p={[0, 0, 0]} s={[6.4, 0.02, 3.8]} c="#0284c7" />
        <Block p={[0, 0.012, 0]} s={[5.4, 0.02, 2.8]} c="#0ea5e9" />
        <Block p={[0, 0.14, 0]} s={[1.1, 0.10, 4.4]} c="#92400e" />
        <Block p={[-0.48, 0.26, 0]} s={[0.08, 0.16, 4.4]} c="#d97706" />
        <Block p={[0.48, 0.26, 0]} s={[0.08, 0.16, 4.4]} c="#d97706" />
      </group>
      {GOLF_FLAG_OFFSETS.map(([fx, fz], idx) => (
        <group key={`golf_flag_${idx}`} position={[fx, 0.05, fz]}>
          <mesh geometry={CYL_UNIT} material={toon("#f8fafc")} position={[0, 0.48, 0]} scale={[0.05, 0.96, 0.05]} />
          <Block p={[0, 0.03, 0]} s={[0.20, 0.04, 0.20]} c="#f8fafc" />
          <group ref={(el) => (flagRefs.current[idx] = el)} position={[0, 0.86, 0]}> <Block p={[0.20, 0, 0]} s={[0.38, 0.20, 0.03]} c={idx % 2 === 0 ? "#dc2626" : "#facc15"} /> </group>
        </group>
      ))}
      <group position={[0, 0.05, 13.6]}>
        <Block p={[0, 0.005, 2.4]} s={[6.2, 0.04, 5.2]} c="#334155" />
        <Block p={[0, 0.12, 0]} s={[8.4, 0.24, 4.4]} c="#78350f" />
        <Block p={[0, 0.72, -0.2]} s={[7.4, 1.0, 3.4]} c="#f5f5f4" />
        <Block p={[0, 0.72, 1.54]} s={[6.2, 0.65, 0.08]} c={isNight ? "#fef08a" : "#38bdf8"} />
        <Block p={[0, 1.32, -0.1]} s={[8.2, 0.22, 4.2]} c="#b45309" />
        <Block p={[0, 1.56, -0.2]} s={[5.4, 0.26, 2.6]} c="#9a3412" />
        <Block p={[0, 1.18, 1.98]} s={[3.2, 0.24, 0.12]} c="#0f172a" />
        <Block p={[0, 1.18, 2.04]} s={[2.9, 0.14, 0.04]} c="#facc15" />
        {[-3.2, -1.6, 0, 1.6, 3.2].map((px, pi) => (<Block key={`ch_col_${pi}`} p={[px, 0.68, 1.85]} s={[0.14, 1.05, 0.14]} c="#fafaf9" />))}
        <group position={[-11.5, 0, -0.4]}>
          <Block p={[0, 0.04, 0]} s={[7.2, 0.06, 2.2]} c="#475569" />
          <Block p={[0, 0.62, 0]} s={[7.4, 0.08, 2.4]} c="#0284c7" />
          {[-3.2, -1.0, 1.2, 3.2].map((dx, di) => (<Block key={`dr_post_${di}`} p={[dx, 0.34, 0.9]} s={[0.10, 0.60, 0.10]} c="#cbd5e1" />))}
        </group>
      </group>
      {[[-18.5, -13.5], [-19.2, -2.5], [-18.5, 9.5], [-9.2, -14.8], [1.5, -15.0], [12.5, -14.5], [19.0, -7.2], [19.2, 4.2], [16.5, 13.0],].map(([px, pz], idx) => (
        <group key={`golf_palm_${idx}`} position={[px, 0.05, pz]}>
          <mesh geometry={CYL_UNIT} material={toon("#78553a")} position={[0, 0.85, 0]} scale={[0.18, 1.7, 0.18]} />
          <Block p={[0, 1.72, 0]} s={[1.45, 0.10, 0.34]} c="#15803d" r={[0, 0.4, 0]} />
          <Block p={[0, 1.74, 0]} s={[0.34, 0.10, 1.45]} c="#16a34a" r={[0, 0.4, 0]} />
          <Block p={[0, 1.78, 0]} s={[1.25, 0.09, 0.30]} c="#22c55e" r={[0, 1.2, 0]} />
        </group>
      ))}
      {[cartARef, cartBRef].map((refObj, ci) => (
        <group key={`golf_cart_${ci}`} ref={refObj} position={[0, 0.07, 0]}>
          <Block p={[0, 0.14, 0]} s={[0.52, 0.18, 0.88]} c="#f8fafc" />
          <Block p={[0, 0.34, 0]} s={[0.48, 0.05, 0.72]} c={ci === 0 ? "#16a34a" : "#0284c7"} />
          <Block p={[0, 0.24, -0.30]} s={[0.06, 0.22, 0.06]} c="#334155" />
          <Block p={[0, 0.24, 0.28]} s={[0.06, 0.22, 0.06]} c="#334155" />
          <Block p={[0, 0.16, -0.45]} s={[0.36, 0.18, 0.14]} c="#dc2626" />
        </group>
      ))}
      {isNight && (<mesh geometry={POOL_GEO} material={nightPoolMat} position={[0, 0.09, 13.6]} scale={[7.2, 4.5, 1]} />)}
    </group>
  );
});
function createRaceCircuitMaterial() {
  const key = "accra_gp_circuit_v1";
  if (_texCache.has(key)) return _texCache.get(key);
  let map = null;
  if (typeof document !== "undefined") {
    const w = 1024;
    const h = 768;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#265c2e";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.roundRect(65, 65, w - 130, h - 130, 160);
    ctx.fill();
    ctx.fillStyle = "#296932";
    ctx.beginPath();
    ctx.roundRect(120, 120, w - 240, h - 240, 115);
    ctx.fill();
    const traceLoop = () => {
      const cx = w * 0.5;
      const cz = h * 0.5;
      const rx = w * 0.365;
      const rz = h * 0.325;
      ctx.beginPath();
      for (let s = 0; s <= 128; s++) {
        const a = (s / 128) * Math.PI * 2;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        const sx = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.78) * rx;
        const sz = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.78) * rz;
        const px = cx + sx;
        const py = cz + sz;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    ctx.save();
    traceLoop();
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 96;
    ctx.stroke();
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 96;
    ctx.setLineDash([22, 22]);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    traceLoop();
    ctx.strokeStyle = "#1f242c";
    ctx.lineWidth = 76;
    ctx.stroke();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 64;
    ctx.stroke();
    ctx.strokeStyle = "#1f242c";
    ctx.lineWidth = 58;
    ctx.stroke();
    ctx.strokeStyle = "rgba(10, 12, 16, 0.45)";
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.restore();
    const sfX = w * 0.5;
    const sfY = h * 0.5 + h * 0.325;
    for (let row = 0; row < 8; row++) {for (let col = 0; col < 3; col++) {ctx.fillStyle = (row + col) % 2 === 0 ? "#ffffff" : "#0f172a"; ctx.fillRect(sfX - 18 + col * 12, sfY - 28 + row * 7, 12, 7);}}
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 3;
    for (let g = 0; g < 6; g++) {
      const gx = sfX - 48 - g * 28;
      const gy = sfY + (g % 2 === 0 ? -14 : 14);
      ctx.beginPath();
      ctx.moveTo(gx + 14, gy - 8);
      ctx.lineTo(gx, gy - 8);
      ctx.lineTo(gx, gy + 8);
      ctx.lineTo(gx + 14, gy + 8);
      ctx.stroke();
    }
    ctx.fillStyle = "#334155";
    ctx.fillRect(w * 0.28, h * 0.67, w * 0.44, 34);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.28, h * 0.67, w * 0.44, 34);
    map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
  }
  const mat = new THREE.MeshToonMaterial({map, gradientMap: toonRamp(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,});
  _texCache.set(key, mat);
  return mat;
}
const RACE_CAR_SPECS = [
  { id: "car_red", color: "#dc2626", trim: "#f8fafc", speed: 1.05, phase: 0.0, laneOffset: -0.55 },
  { id: "car_gold", color: "#eab308", trim: "#0f172a", speed: 1.12, phase: 1.25, laneOffset: 0.55 },
  { id: "car_cyan", color: "#0284c7", trim: "#38bdf8", speed: 0.98, phase: 2.5, laneOffset: -0.30 },
  { id: "car_emerald", color: "#16a34a", trim: "#facc15", speed: 1.08, phase: 3.8, laneOffset: 0.35 },
  { id: "car_purple", color: "#9333ea", trim: "#f43f5e", speed: 1.02, phase: 5.0, laneOffset: 0.0 },
];
function evalRaceLoopPoint(a, laneOffset = 0) {
  const cosA = Math.cos(a);
  const sinA = Math.sin(a);
  const rx = 15.2 + laneOffset;
  const rz = 10.7 + laneOffset;
  const x = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.78) * rx;
  const z = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.78) * rz;
  return [x, z];
}
export const AccraRacingArena = memo(function AccraRacingArena({ x = -15.2, z = -22.6, scale = 0.56, inTown = true, isNight = false, terrainMats }) {
  const trackMat = useMemo(() => createRaceCircuitMaterial(), []);
  const carRefs = useRef([]);
  const nightPoolMat = useMemo(() => new THREE.MeshBasicMaterial({color: "#f8fafc", map: softPoolTexture(), transparent: true, opacity: 0.44, depthWrite: false, blending: THREE.AdditiveBlending,}), []);
  useEffect(() => () => {nightPoolMat.dispose();}, [nightPoolMat]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < RACE_CAR_SPECS.length; i++) {
      const m = carRefs.current[i];
      if (!m) continue;
      const spec = RACE_CAR_SPECS[i];
      const ang = t * spec.speed + spec.phase;
      const [cx, cz] = evalRaceLoopPoint(ang, spec.laneOffset);
      const [nx, nz] = evalRaceLoopPoint(ang + 0.04, spec.laneOffset);
      m.position.set(cx, 0.08, cz);
      m.rotation.y = Math.atan2(nx - cx, nz - cz);
    }
  });
  return (
    <group position={[x, 0, z]} scale={[scale, scale, scale]}>
      {!inTown && (
        <>
          <mesh geometry={BOX_GEO} material={terrainMats.wetSand} position={[0, -0.07, 0]} scale={[46.0, 0.06, 37.5]} />
          <mesh geometry={BOX_GEO} material={terrainMats.drySand} position={[0, -0.045, 0]} scale={[44.2, 0.06, 36.2]} />
        </>
      )}
      <mesh geometry={BOX_GEO} material={terrainMats.plaza || terrainMats.seawall} position={[0, 0.015, 0]} scale={[42.4, 0.05, 34.4]} />
      <mesh geometry={BOX_GEO} material={terrainMats.turf} position={[0, 0.032, 0]} scale={[41.6, 0.04, 33.4]} />
      <mesh geometry={PLANE_GEO} material={trackMat} position={[0, 0.048, 0]} scale={[41.4, 1, 33.0]} />
      <Block p={[0, 0.036, 16.0]} s={[6.8, 0.04, 4.6]} c="#334155" />
      <group position={[0, 0.05, 10.7]}>
        <Block p={[0, 1.35, -1.9]} s={[0.38, 2.7, 0.38]} c="#cbd5e1" />
        <Block p={[0, 1.35, 1.9]} s={[0.38, 2.7, 0.38]} c="#cbd5e1" />
        <Block p={[0, 2.55, 0]} s={[0.72, 0.56, 4.4]} c="#0f172a" />
        <Block p={[-0.38, 2.55, 0]} s={[0.04, 0.40, 3.6]} c="#eab308" />
        <Block p={[0.38, 2.55, 0]} s={[0.04, 0.40, 3.6]} c="#dc2626" />
        {[-0.9, -0.45, 0, 0.45, 0.9].map((lz, li) => (<Block key={`gp_pod_${li}`} p={[0.39, 2.24, lz]} s={[0.08, 0.14, 0.20]} c={isNight ? "#ef4444" : "#991b1b"} />))}
      </group>
      <group position={[0, 0.05, 14.5]}>
        <Block p={[0, 0.35, 0]} s={[16.5, 0.70, 2.4]} c="#475569" />
        <Block p={[0, 0.76, 0.3]} s={[16.2, 0.38, 1.7]} c="#64748b" />
        <Block p={[0, 1.18, 0.6]} s={[16.0, 0.38, 1.1]} c="#94a3b8" />
        <Block p={[0, 0.72, -0.32]} s={[15.4, 0.14, 0.36]} c="#f97316" />
        <Block p={[0, 1.02, 0.12]} s={[15.4, 0.14, 0.36]} c="#38bdf8" />
        <Block p={[0, 1.40, 0.46]} s={[15.2, 0.14, 0.36]} c="#facc15" />
        <Block p={[0, 2.18, 0.1]} s={[17.2, 0.14, 3.2]} c="#f1f5f9" r={[0.12, 0, 0]} />
        <Block p={[0, 2.26, -1.35]} s={[17.2, 0.10, 0.24]} c="#dc2626" />
      </group>
      <group position={[0, 0.05, -14.2]}>
        <Block p={[0, 0.32, 0]} s={[14.0, 0.64, 2.0]} c="#475569" />
        <Block p={[0, 0.74, -0.35]} s={[13.6, 0.42, 1.2]} c="#64748b" />
        <Block p={[0, 0.68, 0.22]} s={[13.0, 0.14, 0.32]} c="#eab308" />
        <Block p={[0, 1.00, -0.22]} s={[13.0, 0.14, 0.32]} c="#ef4444" />
      </group>
      <group position={[0, 0.05, 5.2]}>
        <Block p={[0, 0.48, 0]} s={[14.4, 0.96, 2.6]} c="#e2e8f0" />
        <Block p={[0, 1.02, 0]} s={[14.8, 0.14, 2.8]} c="#0f172a" />
        {[-5.6, -2.8, 0, 2.8, 5.6].map((gx, gi) => (<Block key={`pit_bay_${gi}`} p={[gx, 0.36, 1.32]} s={[1.8, 0.66, 0.08]} c={gi % 2 === 0 ? "#dc2626" : "#0284c7"} />))}
        <Block p={[-5.8, 1.85, -0.3]} s={[2.4, 1.65, 2.0]} c="#1e293b" />
        <Block p={[-5.8, 2.15, 0.72]} s={[2.1, 0.65, 0.08]} c={isNight ? "#fef08a" : "#38bdf8"} />
        <Block p={[-5.8, 2.75, -0.3]} s={[2.7, 0.14, 2.3]} c="#eab308" />
        <Block p={[4.5, 1.25, 0.5]} s={[2.6, 0.38, 1.2]} c="#facc15" />
      </group>
      {[[-16.8, -8.5, 0.6], [-17.4, 0, 0], [-16.8, 8.5, -0.6], [16.8, -8.5, -0.6], [17.4, 0, 0], [16.8, 8.5, 0.6],].map(([bx, bz, rot], bi) => (<group key={`barrier_${bi}`} position={[bx, 0.20, bz]} rotation={[0, rot, 0]}> <Block p={[0, 0, 0]} s={[0.45, 0.34, 4.4]} c={bi % 2 === 0 ? "#dc2626" : "#f8fafc"} /> </group>))}
      {[[-18.8, -13.2], [-6.5, -14.8], [6.5, -14.8], [18.8, -13.2], [-18.8, 13.2], [-8.5, 14.8], [8.5, 14.8], [18.8, 13.2],].map(([lx, lz], li) => (
        <group key={`track_flood_${li}`} position={[lx, 0.05, lz]}>
          <mesh geometry={CYL_UNIT} material={toon("#94a3b8")} position={[0, 2.4, 0]} scale={[0.20, 4.8, 0.20]} />
          <Block p={[0, 4.85, 0]} s={[1.4, 0.42, 0.34]} c="#0f172a" />
          <Block p={[0, 4.85, lz > 0 ? -0.18 : 0.18]} s={[1.25, 0.30, 0.06]} c={isNight ? "#fef9c3" : "#cbd5e1"} />
          {isNight && (<mesh geometry={POOL_GEO} material={nightPoolMat} position={[0, 0.08, lz > 0 ? -2.8 : 2.8]} scale={[5.8, 5.8, 1]} />)}
        </group>
      ))}
      {RACE_CAR_SPECS.map((spec, idx) => (
        <group key={spec.id} ref={(el) => (carRefs.current[idx] = el)} position={[0, 0.08, 0]}>
          <Block p={[0, 0.13, 0]} s={[0.56, 0.16, 1.24]} c={spec.color} />
          <Block p={[0, 0.24, -0.06]} s={[0.34, 0.14, 0.56]} c="#0f172a" />
          <Block p={[0, 0.09, 0.62]} s={[0.62, 0.05, 0.16]} c={spec.trim} />
          <Block p={[0, 0.28, -0.58]} s={[0.64, 0.06, 0.18]} c={spec.trim} />
          <Block p={[0, 0.20, -0.56]} s={[0.42, 0.16, 0.06]} c="#1e293b" />
          {isNight && (
            <>
              <Block p={[-0.18, 0.14, 0.63]} s={[0.10, 0.06, 0.04]} c="#fef08a" />
              <Block p={[0.18, 0.14, 0.63]} s={[0.10, 0.06, 0.04]} c="#fef08a" />
              <Block p={[0, 0.15, -0.63]} s={[0.32, 0.06, 0.04]} c="#ef4444" />
            </>
          )}
        </group>
      ))}
    </group>
  );
});
function createStageLedMaterial() {
  const key = "accra_concert_led_v1";
  if (_texCache.has(key)) return _texCache.get(key);
  let map = null;
  if (typeof document !== "undefined") {
    const w = 512;
    const h = 256;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#1c1917");
    bg.addColorStop(0.5, "#451a03");
    bg.addColorStop(1, "#0f172a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const barColors = ["#facc15", "#f59e0b", "#fef3c7", "#dc2626", "#16a34a"];
    for (let i = 0; i < 32; i++) {
      const bx = 18 + i * 15;
      const bh = 36 + Math.abs(Math.sin(i * 0.52)) * 135;
      ctx.fillStyle = barColors[i % barColors.length];
      ctx.fillRect(bx, h - 22 - bh, 10, bh);
    }
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(96, 26, 320, 62);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.strokeRect(96, 26, 320, 62);
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("OBUASI LIVE", w * 0.5, 66);
    map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
  }
  const mat = new THREE.MeshBasicMaterial({ map, color: "#ffffff" });
  _texCache.set(key, mat);
  return mat;
}
const CONCERT_BEAMS = [
  { pos: [-4.5, 0.9, -4.6], color: "#f8fafc", speed: 1.1, phase: 0.0 },
  { pos: [4.5, 0.9, -4.6], color: "#fbbf24", speed: -1.25, phase: 1.1 },
  { pos: [-2.2, 4.8, -5.2], color: "#facc15", speed: 0.85, phase: 2.2 },
  { pos: [2.2, 4.8, -5.2], color: "#fef3c7", speed: -0.95, phase: 3.4 },
];
export const AccraConcertCenter = memo(function AccraConcertCenter({ x = -130.0, z = -3.2, rotY = 0, isNight = false, terrainMats }) {
  const stageLedMat = useMemo(() => createStageLedMaterial(), []);
  const shellMat = useMemo(() => toon("#f8fafc", { side: THREE.DoubleSide }), []);
  const ribMat = useMemo(() => toon("#d97706"), []);
  const beamRefs = useRef([]);
  const { cyanBeamMat, roseBeamMat, goldBeamMat, purpleBeamMat, stagePoolMat } = useMemo(() => {
    return {
      cyanBeamMat: createSoftRayShaderMaterial("#f8fafc", 0.24),
      roseBeamMat: createSoftRayShaderMaterial("#fbbf24", 0.24),
      goldBeamMat: createSoftRayShaderMaterial("#facc15", 0.24),
      purpleBeamMat: createSoftRayShaderMaterial("#fef3c7", 0.24),
      stagePoolMat: new THREE.MeshBasicMaterial({color: "#fde68a", map: softPoolTexture(), transparent: true, opacity: 0.48, depthWrite: false, blending: THREE.AdditiveBlending,}),
    };
  }, []);
  useEffect(() => () => {
    cyanBeamMat.dispose();
    roseBeamMat.dispose();
    goldBeamMat.dispose();
    purpleBeamMat.dispose();
    stagePoolMat.dispose();
  }, [cyanBeamMat, roseBeamMat, goldBeamMat, purpleBeamMat, stagePoolMat]);
  const beamMats = [cyanBeamMat, roseBeamMat, goldBeamMat, purpleBeamMat];
  useFrame(({ clock }) => {
    if (!isNight) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < beamRefs.current.length; i++) {
      const b = beamRefs.current[i];
      if (!b) continue;
      const cfg = CONCERT_BEAMS[i];
      b.rotation.z = Math.sin(t * cfg.speed + cfg.phase) * 0.48;
      b.rotation.x = 0.28 + Math.cos(t * cfg.speed * 0.8 + cfg.phase) * 0.28;
    }
  });
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <mesh geometry={BOX_GEO} material={terrainMats.wetSand} position={[0, -0.07, 0]} scale={[26.5, 0.06, 24.5]} />
      <mesh geometry={BOX_GEO} material={terrainMats.drySand} position={[0, -0.045, 0]} scale={[25.0, 0.06, 23.0]} />
      <mesh geometry={BOX_GEO} material={terrainMats.seawall} position={[0, -0.02, 0]} scale={[23.6, 0.06, 21.8]} />
      <mesh geometry={BOX_GEO} material={terrainMats.plaza} position={[0, 0.015, 0]} scale={[22.4, 0.06, 20.6]} />
      <group position={[20.5, 0, 0]}>
        <Block p={[0, 0.02, 0]} s={[20.0, 0.14, 5.2]} c="#64748b" />
        <Block p={[0, 0.10, 0]} s={[20.0, 0.04, 3.8]} c="#2b2e33" />
        <Block p={[0, 0.13, 0]} s={[19.8, 0.01, 0.14]} c="#eab308" />
        {[-7.5, -2.5, 2.5, 7.5].map((cx, ci) => (
          <group key={`cc_lamp_${ci}`} position={[cx, 0.12, 0]}>
            <Block p={[0, 0.35, -2.2]} s={[0.14, 0.65, 0.14]} c="#1e293b" />
            <Block p={[0, 0.72, -2.2]} s={[0.20, 0.14, 0.20]} c={isNight ? "#fef08a" : "#94a3b8"} />
            <Block p={[0, 0.35, 2.2]} s={[0.14, 0.65, 0.14]} c="#1e293b" />
            <Block p={[0, 0.72, 2.2]} s={[0.20, 0.14, 0.20]} c={isNight ? "#fef08a" : "#94a3b8"} />
          </group>
        ))}
      </group>
      <group position={[-4.5, 0.05, 0]}>
        <Block p={[0, 0.35, 0]} s={[6.2, 0.70, 9.6]} c="#1e293b" />
        <Block p={[0.4, 0.72, 0]} s={[5.4, 0.06, 8.8]} c="#0f172a" />
        <Block p={[3.14, 0.70, 0]} s={[0.08, 0.10, 9.2]} c={isNight ? "#fef3c7" : "#94a3b8"} />
        <mesh geometry={BOX_GEO} material={stageLedMat} position={[-1.9, 2.35, 0]} rotation={[0, Math.PI / 2, 0]} scale={[6.8, 2.9, 0.22]} />
        <Block p={[-1.4, 2.2, -4.3]} s={[1.1, 3.2, 1.1]} c="#09090b" />
        <Block p={[-1.4, 2.2, 4.3]} s={[1.1, 3.2, 1.1]} c="#09090b" />
        <Block p={[-0.82, 2.2, -4.3]} s={[0.06, 2.8, 0.85]} c={isNight ? "#fbbf24" : "#334155"} />
        <Block p={[-0.82, 2.2, 4.3]} s={[0.06, 2.8, 0.85]} c={isNight ? "#f8fafc" : "#334155"} />
        <group position={[0.1, 0.72, 0]}>
          <group rotation={[0, Math.PI / 2, 0]}> <mesh geometry={SHELL_ARC_GEO} material={shellMat} rotation={[-Math.PI / 2, 0, 0]} /> </group>
          <mesh geometry={SHELL_RIB_GEO} material={ribMat} position={[-2.75, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
          <mesh geometry={SHELL_RIB_GEO} material={ribMat} position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
          <mesh geometry={SHELL_RIB_GEO} material={ribMat} position={[2.75, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
        </group>
      </group>
      <group position={[3.2, 0.05, 0]}>
        <Block p={[-2.2, 0.08, 0]} s={[4.6, 0.14, 9.6]} c="#334155" />
        {[0, 1, 2].map((tier) => (
          <group key={`amp_tier_${tier}`}>
            <Block p={[0.8 + tier * 1.45, 0.34 + tier * 0.38, 0]} s={[1.35, 0.68 + tier * 0.76, 11.4 + tier * 1.8]} c={tier % 2 === 0 ? "#475569" : "#3f3f46"} />
            <Block p={[0.8 + tier * 1.45, 0.72 + tier * 0.76, 0]} s={[0.92, 0.14, 10.6 + tier * 1.6]} c={tier === 0 ? "#dc2626" : tier === 1 ? "#eab308" : "#0284c7"} />
            <Block p={[-2.0 + tier * 0.6, 0.34 + tier * 0.36, -6.2 - tier * 1.1]} s={[6.8 + tier * 1.2, 0.68 + tier * 0.72, 1.05]} c="#475569" />
            <Block p={[-2.0 + tier * 0.6, 0.34 + tier * 0.36, 6.2 + tier * 1.1]} s={[6.8 + tier * 1.2, 0.68 + tier * 0.72, 1.05]} c="#475569" />
          </group>
        ))}
        <group position={[6.2, 0, 0]}>
          <Block p={[0, 0.85, 0]} s={[2.2, 1.7, 7.2]} c="#1e293b" />
          <Block p={[0, 1.80, 0]} s={[2.6, 0.24, 7.8]} c="#f8fafc" />
          <Block p={[1.14, 1.25, 0]} s={[0.08, 0.34, 5.4]} c={isNight ? "#facc15" : "#d97706"} />
          <Block p={[1.14, 0.55, 0]} s={[0.08, 0.78, 3.6]} c={isNight ? "#fef3c7" : "#94a3b8"} />
        </group>
      </group>
      {isNight && (
        <>
          <mesh geometry={POOL_GEO} material={stagePoolMat} position={[-1.0, 0.15, 0]} scale={[7.8, 7.8, 1]} />
          {CONCERT_BEAMS.map((cfg, bi) => (<group key={`concert_beam_${bi}`} position={cfg.pos}> <Block p={[0, 0, 0]} s={[0.36, 0.28, 0.36]} c={cfg.color} /> </group>))}
        </>
      )}
    </group>
  );
});
function createAchimotaForestFloorMaterial() {
  const key = "achimota_forest_floor_v1";
  let tex = _texCache.get(key);
  if (!tex) {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    const bgGrad = ctx.createRadialGradient(384, 160, 40, 384, 160, 430);
    bgGrad.addColorStop(0, "#15803d");
    bgGrad.addColorStop(0.55, "#166534");
    bgGrad.addColorStop(1, "#14532d");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 768, 320);
    for (let i = 0; i < 1600; i++) {
      const rx = ((i * 197 + 31) % 768);
      const ry = ((i * 113 + 73) % 320);
      const rad = 4 + (i % 9);
      ctx.fillStyle = i % 4 === 0 ? "rgba(74, 222, 128, 0.10)" : i % 4 === 1 ? "rgba(20, 83, 45, 0.22)" : i % 4 === 2 ? "rgba(101, 163, 13, 0.11)" : "rgba(133, 77, 14, 0.08)";
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const drawLateritePath = (drawFn) => {
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 22;
      drawFn();
      ctx.stroke();
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 15;
      drawFn();
      ctx.stroke();
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 6;
      ctx.setLineDash([7, 10]);
      drawFn();
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawLateritePath(() => {
      ctx.beginPath();
      ctx.moveTo(0, 160);
      ctx.bezierCurveTo(110, 160, 180, 92, 265, 84);
      ctx.bezierCurveTo(350, 76, 430, 76, 512, 86);
      ctx.bezierCurveTo(595, 96, 655, 160, 768, 160);
    });
    drawLateritePath(() => {
      ctx.beginPath();
      ctx.moveTo(140, 142);
      ctx.bezierCurveTo(210, 215, 300, 236, 384, 236);
      ctx.bezierCurveTo(475, 236, 565, 218, 635, 140);
    });
    drawLateritePath(() => {
      ctx.beginPath();
      ctx.moveTo(384, 0);
      ctx.lineTo(384, 78);
      ctx.moveTo(384, 236);
      ctx.lineTo(384, 320);
      ctx.moveTo(270, 222);
      ctx.lineTo(312, 186);
    });
    ctx.fillStyle = "#d6c39c";
    ctx.beginPath();
    ctx.ellipse(384, 154, 128, 72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a8a29e";
    ctx.beginPath();
    ctx.ellipse(384, 154, 120, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    _texCache.set(key, tex);
  }
  return new THREE.MeshToonMaterial({ map: tex, gradientMap: toonRamp() });
}
function createAchimotaSignTex() {
  const key = "achimota_forest_gate_sign_v1";
  let tex = _texCache.get(key);
  if (!tex) {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 96;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#14532d";
    ctx.fillRect(0, 0, 384, 96);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, 374, 86);
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ACHIMOTA FOREST RESERVE", 192, 46);
    ctx.fillStyle = "#86efac";
    ctx.font = "bold 14px monospace";
    ctx.fillText("CENTRAL ECO-PARK • LAGOON & PONTOON", 192, 74);
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    _texCache.set(key, tex);
  }
  return tex;
}
function createZooSignTex() {
  const key = "accra_zoo_sanctuary_sign_v1";
  let tex = _texCache.get(key);
  if (!tex) {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 96;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#451a03";
    ctx.fillRect(0, 0, 384, 96);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, 374, 86);
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 26px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ACCRA ZOO & SANCTUARY", 192, 46);
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 14px monospace";
    ctx.fillText("SAVANNA LIONS • GIRAFFES • ECO-TRAIL", 192, 74);
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    _texCache.set(key, tex);
  }
  return tex;
}
const ACHIMOTA_TREES_DATA = (() => {
  const trunks = [];
  const crowns = [];
  const palmLeaves = [];
  const canopyShades = ["#15803d", "#166534", "#22c55e", "#14532d", "#4ade80", "#3f6212", "#15803d"];
  const woodShades = ["#78350f", "#573216", "#6b3d1e", "#451a03"];
  const pushTree = (lx, lz, kind, hScale, seed) => {
    const trunkH = (kind === "palm" ? 1.85 : 1.15) * hScale;
    const trunkR = (kind === "palm" ? 0.11 : 0.16) * (0.88 + (seed % 3) * 0.1);
    trunks.push({x: lx, y: trunkH * 0.5 + 0.05, z: lz, sx: trunkR * 2, sy: trunkH, sz: trunkR * 2, color: woodShades[seed % woodShades.length],});
    if (kind === "palm") {
      for (let f = 0; f < 5; f++) {
        const ang = (f * Math.PI * 2) / 5 + (seed % 7) * 0.25;
        palmLeaves.push({
          x: lx + Math.cos(ang) * 0.34 * hScale,
          y: trunkH + 0.08,
          z: lz + Math.sin(ang) * 0.34 * hScale,
          sx: 0.72 * hScale,
          sy: 0.14 * hScale,
          sz: 0.26 * hScale,
          rotY: -ang,
          color: f % 2 === 0 ? "#22c55e" : "#16a34a",
        });
      }
      crowns.push({x: lx, y: trunkH + 0.14, z: lz, sx: 0.42 * hScale, sy: 0.28 * hScale, sz: 0.42 * hScale, color: "#4ade80",});
    } else {
      const baseR = (1.15 + (seed % 4) * 0.18) * hScale;
      crowns.push({x: lx, y: trunkH + baseR * 0.32, z: lz, sx: baseR, sy: baseR * 0.62, sz: baseR * 0.96, color: canopyShades[seed % canopyShades.length],});
      crowns.push({
        x: lx + ((seed % 2 === 0 ? 1 : -1) * 0.22 * hScale),
        y: trunkH + baseR * 0.68,
        z: lz + ((seed % 3 === 0 ? -0.18 : 0.16) * hScale),
        sx: baseR * 0.74,
        sy: baseR * 0.52,
        sz: baseR * 0.72,
        color: canopyShades[(seed + 2) % canopyShades.length],
      });
    }
  };
  let idx = 0;
  for (let gx = -17.4; gx <= 17.4; gx += 1.0) {
    for (let gz = -5.55; gz <= 5.55; gz += 0.92) {
      idx++;
      const jitterX = Math.sin(gx * 3.1 + gz * 7.3) * 0.34;
      const jitterZ = Math.cos(gx * 5.7 + gz * 2.9) * 0.28;
      const lx = gx + jitterX;
      const lz = gz + jitterZ;
      if (Math.abs(lx) > 17.8 || Math.abs(lz) > 5.7) continue;
      if (Math.abs(lx) < 1.35 && Math.abs(lz) > 3.1) continue;
      if (Math.abs(lz) < 1.25 && Math.abs(lx) > 5.8) continue;
      if ((lx * lx) / (6.4 * 6.4) + (lz * lz) / (3.65 * 3.65) < 1.0) continue;
      if (lx >= -9.8 && lx <= -4.4 && lz >= 2.2 && lz <= 5.4) continue;
      if (lx >= -3.8 && lx <= 3.6 && lz >= 1.2 && lz <= 5.2) continue;
      if (lx >= 7.4 && lx <= 17.2 && lz >= -4.8 && lz <= 4.8) continue;
      const nearLagoonShore = (lx * lx) / (8.4 * 8.4) + (lz * lz) / (4.9 * 4.9) < 1.0;
      if (nearLagoonShore) {if (idx % 2 === 0) {pushTree(lx, lz, "palm", 0.84 + (idx % 4) * 0.14, idx);}} else {
        if (idx % 13 === 0) continue;
        const isPalm = idx % 6 === 0;
        const scale = isPalm ? 0.88 + (idx % 3) * 0.15 : 0.78 + (idx % 5) * 0.16;
        pushTree(lx, lz, isPalm ? "palm" : "canopy", scale, idx);
      }
    }
  }
  return { trunks, crowns, palmLeaves };
})();
const ACHIMOTA_FIREFLIES = Array.from({ length: 20 }, (_, i) => ({bx: ((i * 5.3) % 28) - 14, by: 0.55 + (i % 5) * 0.34, bz: ((i * 3.7) % 9.6) - 4.8, speed: 0.7 + (i % 4) * 0.25, phase: i * 1.15,}));
export const AchimotaForestPark = memo(function AchimotaForestPark({x = 1.4, z = -66.0, scaleX = 0.85, scaleZ = 0.82, isNight = false, terrainMats,}) {
  const floorMat = useMemo(() => createAchimotaForestFloorMaterial(), []);
  const signMat = useMemo(() => new THREE.MeshBasicMaterial({ map: createAchimotaSignTex() }), []);
  const zooSignMat = useMemo(() => new THREE.MeshBasicMaterial({ map: createZooSignTex() }), []);
  const waterDeepMat = useMemo(() => new THREE.MeshToonMaterial({color: "#0e7490", gradientMap: toonRamp(),}), []);
  const waterSurfaceMat = useMemo(() => new THREE.MeshToonMaterial({color: "#14b8a6", gradientMap: toonRamp(), transparent: true, opacity: 0.84,}), []);
  const treeWoodMat = useMemo(() => new THREE.MeshToonMaterial({ color: "#ffffff" }), []);
  const treeLeafMat = useMemo(() => new THREE.MeshToonMaterial({ color: "#ffffff" }), []);
  const lanternGlowMat = useMemo(() => new THREE.MeshBasicMaterial({color: isNight ? "#fef08a" : "#fde68a", toneMapped: !isNight,}), [isNight]);
  const fireflyMat = useMemo(() => new THREE.MeshBasicMaterial({color: "#bef264", toneMapped: false,}), []);
  const poolTex = useMemo(() => softPoolTexture("#fef08a"), []);
  const lanternPoolMat = useMemo(() => new THREE.MeshBasicMaterial({map: poolTex, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending,}), [poolTex]);
  const trunkInstRef = useRef();
  const crownInstRef = useRef();
  const palmLeafInstRef = useRef();
  const boatRef = useRef();
  const pontoonRef = useRef();
  const waterShimmerRef = useRef();
  const fireflyInstRef = useRef();
  useEffect(() => {
    return () => {
      floorMat.dispose();
      signMat.dispose();
      zooSignMat.dispose();
      waterDeepMat.dispose();
      waterSurfaceMat.dispose();
      treeWoodMat.dispose();
      treeLeafMat.dispose();
      lanternGlowMat.dispose();
      fireflyMat.dispose();
      lanternPoolMat.dispose();
    };
  }, [floorMat, signMat, zooSignMat, waterDeepMat, waterSurfaceMat, treeWoodMat, treeLeafMat, lanternGlowMat, fireflyMat, lanternPoolMat,]);
  useEffect(() => {
    const m = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const col = new THREE.Color();
    const euler = new THREE.Euler();
    if (trunkInstRef.current) {
      ACHIMOTA_TREES_DATA.trunks.forEach((tr, i) => {
        pos.set(tr.x, tr.y, tr.z);
        quat.identity();
        scl.set(tr.sx, tr.sy, tr.sz);
        m.compose(pos, quat, scl);
        trunkInstRef.current.setMatrixAt(i, m);
        col.set(tr.color);
        trunkInstRef.current.setColorAt(i, col);
      });
      trunkInstRef.current.instanceMatrix.needsUpdate = true;
      if (trunkInstRef.current.instanceColor) trunkInstRef.current.instanceColor.needsUpdate = true;
    }
    if (crownInstRef.current) {
      ACHIMOTA_TREES_DATA.crowns.forEach((cr, i) => {
        pos.set(cr.x, cr.y, cr.z);
        quat.identity();
        scl.set(cr.sx, cr.sy, cr.sz);
        m.compose(pos, quat, scl);
        crownInstRef.current.setMatrixAt(i, m);
        col.set(cr.color);
        crownInstRef.current.setColorAt(i, col);
      });
      crownInstRef.current.instanceMatrix.needsUpdate = true;
      if (crownInstRef.current.instanceColor) crownInstRef.current.instanceColor.needsUpdate = true;
    }
    if (palmLeafInstRef.current) {
      ACHIMOTA_TREES_DATA.palmLeaves.forEach((lf, i) => {
        pos.set(lf.x, lf.y, lf.z);
        euler.set(0, lf.rotY, -0.22);
        quat.setFromEuler(euler);
        scl.set(lf.sx, lf.sy, lf.sz);
        m.compose(pos, quat, scl);
        palmLeafInstRef.current.setMatrixAt(i, m);
        col.set(lf.color);
        palmLeafInstRef.current.setColorAt(i, col);
      });
      palmLeafInstRef.current.instanceMatrix.needsUpdate = true;
      if (palmLeafInstRef.current.instanceColor) palmLeafInstRef.current.instanceColor.needsUpdate = true;
    }
  }, []);
  const _ffMat = useMemo(() => new THREE.Matrix4(), []);
  const giraffeGroupRefs = useRef([]);
  const giraffeNeckRefs = useRef([]);
  const zebraGroupRef = useRef();
  const zebraFrontLegRef = useRef();
  const zebraBackLegRef = useRef();
  const lionMaleHeadRef = useRef();
  const lionessGroupRef = useRef();
  const lionessFrontLegRef = useRef();
  const lionessBackLegRef = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (pontoonRef.current) {pontoonRef.current.position.y = Math.sin(t * 1.4) * 0.012; pontoonRef.current.rotation.z = Math.sin(t * 1.1) * 0.014;}
    if (boatRef.current) {
      boatRef.current.position.y = 0.14 + Math.sin(t * 1.85 + 0.6) * 0.024;
      boatRef.current.rotation.x = Math.sin(t * 1.65) * 0.048;
      boatRef.current.rotation.z = Math.cos(t * 1.35) * 0.032;
      boatRef.current.rotation.y = 0.24 + Math.sin(t * 0.72) * 0.05;
    }
    if (waterShimmerRef.current) {const s = 1.0 + Math.sin(t * 1.25) * 0.012; waterShimmerRef.current.scale.set(11.4 * s, 0.035, 5.7 * s);}
    for (let gi = 0; gi < 2; gi++) {
      const gRoot = giraffeGroupRefs.current[gi];
      const gNeck = giraffeNeckRefs.current[gi];
      const baseX = gi === 0 ? -1.7 : -0.4;
      const baseZ = gi === 0 ? -0.35 : 0.55;
      const baseRY = gi === 0 ? 0.32 : -0.55;
      const phase = gi * 2.4;
      if (gRoot) {
        const walkShift = Math.sin(t * 0.45 + phase) * 0.32;
        gRoot.position.x = baseX + Math.cos(baseRY) * walkShift;
        gRoot.position.z = baseZ - Math.sin(baseRY) * walkShift;
        gRoot.rotation.y = baseRY + Math.sin(t * 0.35 + phase) * 0.24;
      }
      if (gNeck) {
        const cycle = (t * 0.55 + phase) % 5.0;
        const drinkDip = cycle < 1.8 ? Math.sin((cycle / 1.8) * Math.PI) * -0.55 : 0;
        gNeck.rotation.z = drinkDip + Math.sin(t * 1.2 + phase) * 0.08;
        gNeck.rotation.y = Math.sin(t * 0.9 + phase) * 0.28;
      }
    }
    if (zebraGroupRef.current) {
      const zArg = t * 0.65;
      const zPace = 1.0 + 0.82 * Math.cos(zArg * 1.4);
      const za = t * 0.55 + (0.82 / (0.65 * 1.4)) * Math.sin(zArg * 1.4);
      const zx = 2.0 + Math.cos(za) * 0.85;
      const zz = -0.35 + Math.sin(za) * 0.55;
      const zdx = -Math.sin(za) * 0.85;
      const zdz = Math.cos(za) * 0.55;
      const stride = Math.sin(t * 8.5) * Math.min(1.0, zPace * 0.65);
      zebraGroupRef.current.position.set(zx, 0.04 + Math.abs(stride) * 0.015, zz);
      zebraGroupRef.current.rotation.y = Math.atan2(-zdz, zdx);
      if (zebraFrontLegRef.current) zebraFrontLegRef.current.rotation.z = stride * 0.35;
      if (zebraBackLegRef.current) zebraBackLegRef.current.rotation.z = -stride * 0.35;
    }
    if (lionMaleHeadRef.current) {lionMaleHeadRef.current.rotation.y = Math.sin(t * 0.85) * 0.38; lionMaleHeadRef.current.rotation.z = Math.sin(t * 1.7) * 0.06;}
    if (lionessGroupRef.current) {
      const lArg = t * 0.72;
      const lPace = 1.0 + 0.85 * Math.sin(lArg * 1.3);
      const la = t * 0.62 - (0.85 / (0.72 * 1.3)) * Math.cos(lArg * 1.3);
      const lx = -1.05 + Math.cos(la) * 1.15;
      const lz = 0.35 + Math.sin(la * 2) * 0.52;
      const ldx = -Math.sin(la) * 1.15;
      const ldz = Math.cos(la * 2) * 1.04;
      const lStride = Math.sin(t * 7.8) * Math.min(1.0, lPace * 0.65);
      lionessGroupRef.current.position.set(lx, 0.04 + Math.abs(lStride) * 0.012, lz);
      lionessGroupRef.current.rotation.y = Math.atan2(-ldz, ldx);
      if (lionessFrontLegRef.current) lionessFrontLegRef.current.rotation.z = lStride * 0.32;
      if (lionessBackLegRef.current) lionessBackLegRef.current.rotation.z = -lStride * 0.32;
    }
    if (isNight && fireflyInstRef.current) {
      for (let i = 0; i < ACHIMOTA_FIREFLIES.length; i++) {
        const f = ACHIMOTA_FIREFLIES[i];
        const fx = f.bx + Math.sin(t * f.speed + f.phase) * 1.4;
        const fy = f.by + Math.sin(t * (f.speed * 1.6) + f.phase * 2) * 0.26;
        const fz = f.bz + Math.cos(t * f.speed + f.phase * 0.7) * 1.0;
        const pulse = 0.045 + Math.max(0, Math.sin(t * 3.8 + f.phase)) * 0.045;
        _ffMat.makeScale(pulse, pulse, pulse);
        _ffMat.setPosition(fx, fy, fz);
        fireflyInstRef.current.setMatrixAt(i, _ffMat);
      }
      fireflyInstRef.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <group position={[x, 0, z]} scale={[scaleX, 1, scaleZ]} name="AchimotaForestPark">
      <mesh geometry={BOX_GEO} material={terrainMats.turf} position={[0, 0.022, 0]} scale={[37.2, 0.045, 12.8]} />
      <mesh geometry={PLANE_GEO} material={floorMat} position={[0, 0.05, 0]} scale={[37.0, 1, 12.6]} />
      <Block p={[-10.4, 0.16, -6.28]} s={[15.8, 0.24, 0.22]} c="#78350f" />
      <Block p={[10.4, 0.16, -6.28]} s={[15.8, 0.24, 0.22]} c="#78350f" />
      <Block p={[-10.4, 0.16, 6.28]} s={[15.8, 0.24, 0.22]} c="#78350f" />
      <Block p={[10.4, 0.16, 6.28]} s={[15.8, 0.24, 0.22]} c="#78350f" />
      <Block p={[-18.48, 0.16, -3.75]} s={[0.22, 0.24, 4.9]} c="#78350f" />
      <Block p={[-18.48, 0.16, 3.75]} s={[0.22, 0.24, 4.9]} c="#78350f" />
      <Block p={[18.48, 0.16, -3.75]} s={[0.22, 0.24, 4.9]} c="#78350f" />
      <Block p={[18.48, 0.16, 3.75]} s={[0.22, 0.24, 4.9]} c="#78350f" />
      {[{ gx: 0, gz: 6.25, rotY: 0 }, { gx: 0, gz: -6.25, rotY: Math.PI },].map((g, gi) => (
        <group key={`achimota_gate_${gi}`} position={[g.gx, 0.05, g.gz]} rotation={[0, g.rotY, 0]}>
          <Block p={[-1.45, 0.65, 0]} s={[0.32, 1.3, 0.32]} c="#78350f" />
          <Block p={[1.45, 0.65, 0]} s={[0.32, 1.3, 0.32]} c="#78350f" />
          <Block p={[-1.45, 0.22, 0]} s={[0.42, 0.44, 0.42]} c="#57534e" />
          <Block p={[1.45, 0.22, 0]} s={[0.42, 0.44, 0.42]} c="#57534e" />
          <Block p={[0, 1.35, 0]} s={[3.5, 0.24, 0.36]} c="#451a03" />
          <mesh geometry={BOX_GEO} material={signMat} position={[0, 1.36, 0.20]} scale={[2.75, 0.62, 0.04]} />
          <Block p={[-1.45, 1.42, 0]} s={[0.16, 0.16, 0.16]} c={isNight ? "#fef08a" : "#d97706"} />
          <Block p={[1.45, 1.42, 0]} s={[0.16, 0.16, 0.16]} c={isNight ? "#fef08a" : "#d97706"} />
        </group>
      ))}
      {[-18.45, 18.45].map((gx, gi) => (
        <group key={`achimota_ew_gate_${gi}`} position={[gx, 0.05, 0]}>
          <Block p={[0, 0.55, -1.2]} s={[0.28, 1.1, 0.28]} c="#78350f" />
          <Block p={[0, 0.55, 1.2]} s={[0.28, 1.1, 0.28]} c="#78350f" />
          <Block p={[0, 1.14, 0]} s={[0.32, 0.18, 2.8]} c="#451a03" />
        </group>
      ))}
      <group position={[0, 0.04, -0.15]}>
        <mesh geometry={CYL_UNIT} material={waterDeepMat} position={[0, 0.03, 0]} scale={[9.2, 0.035, 4.4]} />
        <mesh ref={waterShimmerRef} geometry={CYL_UNIT} material={waterSurfaceMat} position={[0, 0.055, 0]} scale={[11.4, 0.035, 5.7]} />
        {[[-3.8, -1.2, 0.42], [-3.3, -1.5, 0.34], [3.6, 1.1, 0.46], [4.1, 0.7, 0.32], [-2.2, -1.9, 0.38],].map(([lx, lz, ls], i) => (<Block key={`lily_${i}`} p={[lx, 0.076, lz]} s={[ls, 0.015, ls]} c={i % 2 === 0 ? "#22c55e" : "#4ade80"} />))}
        {[[-5.5, -0.6, 0.65, 0.35, 0.52], [-4.9, -1.8, 0.55, 0.28, 0.45], [5.4, -0.8, 0.68, 0.38, 0.55], [4.8, 1.8, 0.52, 0.26, 0.44], [0.8, -2.7, 0.62, 0.30, 0.46],].map(([rx, rz, rw, rh, rd], i) => (<Block key={`lrock_${i}`} p={[rx, 0.11, rz]} s={[rw, rh, rd]} c={i % 2 === 0 ? "#64748b" : "#57534e"} />))}
      </group>
      <group ref={pontoonRef} position={[-2.2, 0.0, 1.55]}>
        <Block p={[-2.1, 0.16, 0.45]} s={[1.8, 0.08, 1.15]} c="#78350f" rotY={-0.25} />
        <Block p={[0, 0.19, 0]} s={[3.6, 0.08, 1.24]} c="#92400e" />
        <Block p={[0, 0.235, -0.34]} s={[3.52, 0.02, 0.26]} c="#b45309" />
        <Block p={[0, 0.235, 0]} s={[3.52, 0.02, 0.26]} c="#a16207" />
        <Block p={[0, 0.235, 0.34]} s={[3.52, 0.02, 0.26]} c="#b45309" />
        <Block p={[1.75, 0.19, -0.25]} s={[1.35, 0.085, 2.2]} c="#92400e" />
        <Block p={[1.75, 0.238, -0.25]} s={[1.26, 0.02, 2.08]} c="#b45309" />
        {[-1.35, -0.35, 0.65, 1.65].map((bx, i) => (
          <group key={`pdrum_${i}`} position={[bx, 0.09, 0]}>
            <Block p={[0, 0, -0.54]} s={[0.42, 0.18, 0.26]} c={i % 2 === 0 ? "#1d4ed8" : "#ea580c"} />
            <Block p={[0, 0, 0.54]} s={[0.42, 0.18, 0.26]} c={i % 2 === 0 ? "#ea580c" : "#1d4ed8"} />
          </group>
        ))}
        {[[-1.5, -0.54], [-1.5, 0.54], [2.32, -1.24], [2.32, 0.74],].map(([px, pz], i) => (<group key={`ppole_${i}`} position={[px, 0, pz]}> <Block p={[0, 0.44, 0]} s={[0.12, 0.56, 0.12]} c="#451a03" /> <Block p={[0, 0.72, 0]} s={[0.15, 0.07, 0.15]} c="#facc15" /> </group>))}
        <Block p={[1.45, 0.32, 0.52]} s={[0.68, 0.10, 0.26]} c="#78350f" />
        <Block p={[2.22, 0.48, -0.25]} s={[0.08, 0.24, 0.24]} c="#dc2626" />
        <mesh geometry={BOX_GEO} material={lanternGlowMat} position={[2.32, 0.82, -1.24]} scale={[0.14, 0.14, 0.14]} />
        <mesh geometry={BOX_GEO} material={lanternGlowMat} position={[2.32, 0.82, 0.74]} scale={[0.14, 0.14, 0.14]} />
        {isNight && (
          <>
            <mesh geometry={POOL_GEO} material={lanternPoolMat} position={[2.32, 0.10, -1.24]} scale={[1.45, 1.45, 1]} />
            <mesh geometry={POOL_GEO} material={lanternPoolMat} position={[2.32, 0.10, 0.74]} scale={[1.45, 1.45, 1]} />
          </>
        )}
      </group>
      <group ref={boatRef} position={[1.45, 0.14, 0.35]} rotation={[0, 0.24, 0]}>
        <Block p={[0, 0.02, 0]} s={[1.85, 0.12, 0.64]} c="#451a03" />
        <Block p={[0, 0.10, 0]} s={[2.15, 0.14, 0.78]} c="#92400e" />
        <Block p={[1.12, 0.14, 0]} s={[0.42, 0.16, 0.44]} c="#b45309" />
        <Block p={[-1.10, 0.14, 0]} s={[0.36, 0.15, 0.48]} c="#78350f" />
        <Block p={[0.35, 0.16, 0.39]} s={[1.25, 0.045, 0.03]} c="#dc2626" />
        <Block p={[0.35, 0.16, -0.39]} s={[1.25, 0.045, 0.03]} c="#dc2626" />
        <Block p={[-0.45, 0.16, 0.39]} s={[0.85, 0.045, 0.03]} c="#eab308" />
        <Block p={[-0.45, 0.16, -0.39]} s={[0.85, 0.045, 0.03]} c="#eab308" />
        <Block p={[0, 0.14, 0]} s={[1.65, 0.04, 0.56]} c="#713f12" />
        <Block p={[-0.42, 0.20, 0]} s={[0.24, 0.05, 0.64]} c="#d97706" />
        <Block p={[0.36, 0.20, 0]} s={[0.24, 0.05, 0.64]} c="#d97706" />
        <Block p={[-0.1, 0.24, 0.18]} s={[1.38, 0.04, 0.05]} c="#e7d8c3" rotY={0.14} />
        <Block p={[-0.1, 0.24, -0.18]} s={[1.38, 0.04, 0.05]} c="#e7d8c3" rotY={-0.14} />
        <Block p={[-0.78, 0.24, 0.24]} s={[0.32, 0.02, 0.12]} c="#b45309" rotY={0.14} />
        <Block p={[-0.78, 0.24, -0.24]} s={[0.32, 0.02, 0.12]} c="#b45309" rotY={-0.14} />
        <Block p={[-0.74, 0.24, 0]} s={[0.32, 0.16, 0.34]} c="#ca8a04" />
        <Block p={[1.14, 0.26, 0]} s={[0.06, 0.14, 0.06]} c="#1e293b" />
        <mesh geometry={BOX_GEO} material={lanternGlowMat} position={[1.14, 0.34, 0]} scale={[0.10, 0.10, 0.10]} />
        <Block p={[0, -0.04, 0]} s={[2.45, 0.01, 1.02]} c="#bae6fd" />
      </group>
      <Block p={[0.35, 0.26, 0.68]} s={[1.05, 0.03, 0.03]} c="#e7d8c3" rotY={-0.42} />
      <group position={[-7.2, 0.05, 4.0]}>
        <Block p={[0, 0.08, 0]} s={[2.4, 0.14, 1.9]} c="#78350f" />
        {[[-0.95, -0.75], [0.95, -0.75], [-0.95, 0.75], [0.95, 0.75],].map(([cx, cz], i) => (<Block key={`rg_col_${i}`} p={[cx, 0.56, cz]} s={[0.12, 0.92, 0.12]} c="#451a03" />))}
        <Block p={[0, 1.08, 0]} s={[2.75, 0.16, 2.25]} c="#15803d" />
        <Block p={[0, 1.24, 0]} s={[1.95, 0.16, 1.45]} c="#16a34a" />
        <Block p={[0, 0.34, 0]} s={[1.05, 0.36, 0.58]} c="#b45309" />
        <mesh geometry={BOX_GEO} material={lanternGlowMat} position={[0, 0.96, 0]} scale={[0.16, 0.12, 0.16]} />
        {isNight && (<mesh geometry={POOL_GEO} material={lanternPoolMat} position={[0, 0.18, 0]} scale={[1.9, 1.9, 1]} />)}
      </group>
      {[[-5.2, 4.4, 0], [4.2, 4.3, 0], [-5.0, -4.2, 0], [4.8, -4.2, 0],].map(([bx, bz, ry], i) => (
        <group key={`park_bench_${i}`} position={[bx, 0.06, bz]} rotation={[0, ry, 0]}>
          <Block p={[0, 0.18, 0]} s={[0.92, 0.06, 0.32]} c="#92400e" />
          <Block p={[-0.35, 0.09, 0]} s={[0.08, 0.18, 0.28]} c="#334155" />
          <Block p={[0.35, 0.09, 0]} s={[0.08, 0.18, 0.28]} c="#334155" />
        </group>
      ))}
      <group position={[12.2, 0.05, 0]} name="AccraZooSanctuary">
        <Block p={[0, 0.025, 0]} s={[9.4, 0.05, 9.2]} c="#d6b888" />
        <Block p={[0, 0.052, 0]} s={[9.0, 0.02, 1.35]} c="#e5d3b3" />
        <group position={[-4.5, 0.04, 0]}>
          <Block p={[0, 0.56, -0.95]} s={[0.24, 1.12, 0.24]} c="#78350f" />
          <Block p={[0, 0.56, 0.95]} s={[0.24, 1.12, 0.24]} c="#78350f" />
          <Block p={[0, 1.18, 0]} s={[0.34, 0.22, 2.55]} c="#451a03" />
          <mesh geometry={BOX_GEO} material={zooSignMat} position={[-0.2, 1.2, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[2.15, 0.52, 0.04]} />
          <mesh geometry={BOX_GEO} material={zooSignMat} position={[0.2, 1.2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[2.15, 0.52, 0.04]} />
        </group>
        <group position={[-2.9, 0.04, 3.3]}>
          <Block p={[0, 0.06, 0]} s={[1.8, 0.12, 1.4]} c="#78350f" />
          <Block p={[-0.72, 0.48, -0.52]} s={[0.1, 0.78, 0.1]} c="#451a03" />
          <Block p={[0.72, 0.48, -0.52]} s={[0.1, 0.78, 0.1]} c="#451a03" />
          <Block p={[-0.72, 0.48, 0.52]} s={[0.1, 0.78, 0.1]} c="#451a03" />
          <Block p={[0.72, 0.48, 0.52]} s={[0.1, 0.78, 0.1]} c="#451a03" />
          <Block p={[0, 0.92, 0]} s={[2.05, 0.14, 1.65]} c="#b45309" />
          <Block p={[0, 1.04, 0]} s={[1.45, 0.12, 1.15]} c="#d97706" />
          <Block p={[0, 0.34, 0.52]} s={[1.2, 0.36, 0.28]} c="#92400e" />
        </group>
        <group position={[0.4, 0.05, -2.55]}>
          <Block p={[0, 0.02, 0]} s={[7.8, 0.03, 3.6]} c="#c2a36b" />
          <Block p={[0, 0.28, -1.75]} s={[7.8, 0.08, 0.08]} c="#78350f" />
          <Block p={[0, 0.28, 1.75]} s={[7.8, 0.08, 0.08]} c="#78350f" />
          <Block p={[-3.85, 0.28, 0]} s={[0.08, 0.08, 3.5]} c="#78350f" />
          <Block p={[3.85, 0.28, 0]} s={[0.08, 0.08, 3.5]} c="#78350f" />
          <Block p={[1.6, 0.04, 0.4]} s={[1.6, 0.03, 1.1]} c="#0ea5e9" />
          {[[-1.7, -0.35, 0.32], [-0.4, 0.55, -0.55],].map(([gx, gz, ry], gi) => (
            <group key={`giraffe_${gi}`} ref={(el) => {giraffeGroupRefs.current[gi] = el;}} position={[gx, 0.04, gz]} rotation={[0, ry, 0]} >
              <Block p={[0, 0.42, 0]} s={[0.42, 0.24, 0.22]} c="#f59e0b" />
              <Block p={[-0.14, 0.18, -0.07]} s={[0.06, 0.36, 0.06]} c="#d97706" />
              <Block p={[0.14, 0.18, -0.07]} s={[0.06, 0.36, 0.06]} c="#d97706" />
              <Block p={[-0.14, 0.18, 0.07]} s={[0.06, 0.36, 0.06]} c="#d97706" />
              <Block p={[0.14, 0.18, 0.07]} s={[0.06, 0.36, 0.06]} c="#d97706" />
              <Block p={[0.05, 0.5, 0]} s={[0.14, 0.12, 0.23]} c="#78350f" />
              <group ref={(el) => {giraffeNeckRefs.current[gi] = el;}} position={[0.18, 0.52, 0]} >
                <Block p={[0.02, 0.26, 0]} s={[0.1, 0.54, 0.1]} c="#fbbf24" />
                <Block p={[0.08, 0.54, 0]} s={[0.2, 0.12, 0.12]} c="#f59e0b" />
              </group>
            </group>
          ))}
          <group ref={zebraGroupRef} position={[2.4, 0.04, -0.4]} rotation={[0, -0.7, 0]}>
            <Block p={[0, 0.3, 0]} s={[0.44, 0.22, 0.2]} c="#f8fafc" />
            <Block p={[-0.08, 0.31, 0]} s={[0.06, 0.23, 0.21]} c="#1e293b" />
            <Block p={[0.08, 0.31, 0]} s={[0.06, 0.23, 0.21]} c="#1e293b" />
            <group ref={zebraBackLegRef} position={[-0.14, 0.22, 0]}><Block p={[0, -0.1, 0]} s={[0.08, 0.24, 0.16]} c="#e2e8f0" /></group>
            <group ref={zebraFrontLegRef} position={[0.14, 0.22, 0]}><Block p={[0, -0.1, 0]} s={[0.08, 0.24, 0.16]} c="#e2e8f0" /></group>
            <Block p={[0.24, 0.46, 0]} s={[0.16, 0.16, 0.12]} c="#f8fafc" />
          </group>
        </group>
        <group position={[1.25, 0.05, 2.55]}>
          <Block p={[0, 0.02, 0]} s={[6.1, 0.03, 3.6]} c="#bfa068" />
          <Block p={[0, 0.2, -1.75]} s={[6.1, 0.32, 0.16]} c="#64748b" />
          <Block p={[0, 0.2, 1.75]} s={[6.1, 0.32, 0.16]} c="#64748b" />
          <Block p={[-3.0, 0.2, 0]} s={[0.16, 0.32, 3.5]} c="#64748b" />
          <Block p={[3.0, 0.2, 0]} s={[0.16, 0.32, 3.5]} c="#64748b" />
          <Block p={[0.8, 0.22, -0.3]} s={[1.7, 0.38, 1.25]} c="#57534e" />
          <Block p={[1.1, 0.44, -0.35]} s={[0.95, 0.26, 0.85]} c="#78716c" />
          <group position={[1.05, 0.56, -0.35]} rotation={[0, -0.8, 0]}>
            <Block p={[0, 0.16, 0]} s={[0.42, 0.2, 0.2]} c="#d97706" />
            <group ref={lionMaleHeadRef} position={[0.2, 0.24, 0]}><Block p={[0, 0, 0]} s={[0.2, 0.22, 0.24]} c="#78350f" /><Block p={[0.08, 0, 0]} s={[0.14, 0.14, 0.15]} c="#f59e0b" /></group>
          </group>
          <group ref={lionessGroupRef} position={[-1.1, 0.04, 0.45]} rotation={[0, 0.65, 0]}>
            <Block p={[0, 0.18, 0]} s={[0.4, 0.16, 0.18]} c="#eab308" />
            <group ref={lionessBackLegRef} position={[-0.14, 0.14, 0]}><Block p={[0, -0.07, 0]} s={[0.07, 0.14, 0.14]} c="#ca8a04" /></group>
            <group ref={lionessFrontLegRef} position={[0.14, 0.14, 0]}><Block p={[0, -0.07, 0]} s={[0.07, 0.14, 0.14]} c="#ca8a04" /></group>
            <Block p={[0.22, 0.24, 0]} s={[0.14, 0.14, 0.14]} c="#f59e0b" />
          </group>
        </group>
      </group>
      <instancedMesh ref={trunkInstRef} args={[CYL_UNIT, treeWoodMat, ACHIMOTA_TREES_DATA.trunks.length]} frustumCulled={false} />
      <instancedMesh ref={crownInstRef} args={[BOX_GEO, treeLeafMat, ACHIMOTA_TREES_DATA.crowns.length]} frustumCulled={false} />
      <instancedMesh ref={palmLeafInstRef} args={[BOX_GEO, treeLeafMat, ACHIMOTA_TREES_DATA.palmLeaves.length]} frustumCulled={false} />
      {isNight && (<instancedMesh ref={fireflyInstRef} args={[BOX_GEO, fireflyMat, ACHIMOTA_FIREFLIES.length]} frustumCulled={false} />)}
    </group>
  );
});
const DOME_SPHERE_GEO = new THREE.SphereGeometry(1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
const CONE_SPIRE_GEO = new THREE.ConeGeometry(0.5, 1, 8);
export const GrandMosqueLandmark = memo(function GrandMosqueLandmark({x = 0, z = 0, rotY = 0, variant = "kanda", isNight = false,}) {
  const goldMat = useMemo(() => toon("#eab308"), []);
  const creamMat = useMemo(() => toon("#fafaf9"), []);
  const tealMat = useMemo(() => toon("#0d9488"), []);
  const mudMat = useMemo(() => toon("#f5f5f4"), []);
  if (variant === "larabanga") {
    return (
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        <Block p={[0, 0.04, 0]} s={[4.4, 0.08, 3.8]} c="#d6d3d1" />
        <Block p={[0, 0.72, -0.15]} s={[3.2, 1.36, 2.5]} c="#fafaf9" />
        <Block p={[-1.25, 1.15, 0.85]} s={[0.92, 2.2, 0.92]} c="#f5f5f4" />
        <Block p={[-1.25, 2.42, 0.85]} s={[0.62, 0.55, 0.62]} c="#fafaf9" />
        <mesh geometry={CONE_SPIRE_GEO} material={goldMat} position={[-1.25, 2.86, 0.85]} scale={[0.55, 0.45, 0.55]} />
        <Block p={[1.25, 1.05, -0.85]} s={[0.88, 2.0, 0.88]} c="#f5f5f4" />
        <mesh geometry={CONE_SPIRE_GEO} material={goldMat} position={[1.25, 2.25, -0.85]} scale={[0.52, 0.42, 0.52]} />
        {[-1.3, -0.45, 0.45, 1.3].map((bx, i) => (
          <group key={i}>
            <Block p={[bx, 0.82, 1.15]} s={[0.24, 1.56, 0.24]} c="#e7e5e4" />
            <Block p={[bx, 0.82, -1.42]} s={[0.24, 1.56, 0.24]} c="#e7e5e4" />
            <Block p={[bx, 1.15, -0.15]} s={[0.09, 0.09, 3.0]} c="#451a03" />
          </group>
        ))}
        <Block p={[0, 0.42, 1.18]} s={[0.68, 0.76, 0.12]} c={isNight ? "#fde047" : "#451a03"} />
      </group>
    );
  }
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.05, 0]} s={[4.8, 0.10, 4.2]} c="#e7e5e4" />
      <Block p={[0, 0.11, 0]} s={[4.5, 0.04, 3.9]} c="#0d9488" />
      <Block p={[0, 0.14, -0.25]} s={[3.4, 0.06, 2.6]} c="#fafaf9" />
      <Block p={[0, 0.88, -0.25]} s={[2.9, 1.44, 2.3]} c="#f8fafc" />
      <Block p={[0, 1.56, -0.25]} s={[3.05, 0.12, 2.45]} c="#eab308" />
      <mesh
        geometry={BOX_GEO}
        material={windowFacadeMat("grand_mosque_clerestory", { cols: 5, rows: 1, warmBias: 0.85, coolBias: 0.10, litRatio: 0.72, seed: 521 })}
        position={[0, 0.85, 0.92]}
        scale={[2.3, 0.52, 0.06]}
      />
      <mesh
        geometry={BOX_GEO}
        material={windowFacadeMat("grand_mosque_clerestory", { cols: 5, rows: 1, warmBias: 0.85, coolBias: 0.10, litRatio: 0.72, seed: 521 })}
        position={[0, 0.85, -1.42]}
        scale={[2.3, 0.52, 0.06]}
      />
      <mesh geometry={CYL_UNIT} material={creamMat} position={[0, 1.76, -0.25]} scale={[1.65, 0.36, 1.65]} />
      <mesh geometry={DOME_SPHERE_GEO} material={goldMat} position={[0, 1.90, -0.25]} scale={[0.88, 0.78, 0.88]} />
      <mesh geometry={CYL_UNIT} material={goldMat} position={[0, 2.82, -0.25]} scale={[0.06, 0.36, 0.06]} />
      {[[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.45], [0.95, 0.45],].map(([dx, dz], idx) => (<mesh key={idx} geometry={DOME_SPHERE_GEO} material={tealMat} position={[dx, 1.60, dz]} scale={[0.38, 0.34, 0.38]} />))}
      <Block p={[0, 0.38, 1.42]} s={[2.8, 0.52, 0.14]} c="#f1f5f9" />
      <Block p={[-1.35, 0.38, 1.05]} s={[0.14, 0.52, 0.85]} c="#f1f5f9" />
      <Block p={[1.35, 0.38, 1.05]} s={[0.14, 0.52, 0.85]} c="#f1f5f9" />
      <Block p={[0, 0.22, 1.08]} s={[0.56, 0.16, 0.56]} c="#38bdf8" />
      {[[-1.85, -1.55], [1.85, -1.55], [-1.85, 1.45], [1.85, 1.45],].map(([mx, mz], mi) => (
        <group key={`minaret_${mi}`} position={[mx, 0.10, mz]}>
          <Block p={[0, 0.24, 0]} s={[0.34, 0.48, 0.34]} c="#e2e8f0" />
          <mesh geometry={CYL_UNIT} material={mudMat} position={[0, 1.55, 0]} scale={[0.22, 2.6, 0.22]} />
          <mesh geometry={CYL_UNIT} material={goldMat} position={[0, 2.15, 0]} scale={[0.32, 0.08, 0.32]} />
          <mesh geometry={CYL_UNIT} material={goldMat} position={[0, 2.65, 0]} scale={[0.30, 0.08, 0.30]} />
          <mesh geometry={CONE_SPIRE_GEO} material={tealMat} position={[0, 3.12, 0]} scale={[0.48, 0.58, 0.48]} />
          <Block p={[0, 3.48, 0]} s={[0.06, 0.22, 0.06]} c="#facc15" />
        </group>
      ))}
    </group>
  );
});
export const AccraRidgeCathedral = memo(function AccraRidgeCathedral({ x = 0, z = 0, rotY = 0, isNight = false }) {
  const spireMat = useMemo(() => toon("#0f766e"), []);
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.05, 0]} s={[4.4, 0.10, 4.0]} c="#d6d3d1" />
      <Block p={[0, 0.08, 0]} s={[3.9, 0.05, 3.5]} c="#15803d" />
      <Block p={[0, 0.82, -0.1]} s={[1.85, 1.48, 3.0]} c="#fef3c7" />
      <Block p={[0, 0.72, -0.3]} s={[3.1, 1.24, 1.25]} c="#fde68a" />
      <Block p={[0, 1.66, -0.1]} s={[2.05, 0.26, 3.16]} c="#9a3412" />
      <Block p={[0, 1.88, -0.1]} s={[1.32, 0.22, 2.95]} c="#7c2d12" />
      <Block p={[0, 1.44, -0.3]} s={[3.26, 0.22, 1.40]} c="#9a3412" />
      <mesh
        geometry={BOX_GEO}
        material={windowFacadeMat("cathedral_rose_win", { cols: 1, rows: 1, warmBias: 0.9, coolBias: 0.05, litRatio: 0.8, glassHex: "#b45309", seed: 533 })}
        position={[0, 1.05, 1.42]}
        scale={[0.68, 0.68, 0.06]}
      />
      <mesh
        geometry={BOX_GEO}
        material={windowFacadeMat("cathedral_lancet_win", { cols: 5, rows: 1, warmBias: 0.88, coolBias: 0.08, litRatio: 0.72, glassHex: "#9a4a12", seed: 537 })}
        position={[0, 0.82, 0]}
        scale={[1.92, 0.42, 2.1]}
      />
      {[-0.82, 0.82].map((tx, ti) => (
        <group key={ti} position={[tx, 0, 1.18]}>
          <Block p={[0, 1.18, 0]} s={[0.68, 2.24, 0.68]} c="#f5f5f4" />
          <Block p={[0, 2.34, 0]} s={[0.76, 0.12, 0.76]} c="#9a3412" />
          <mesh geometry={CONE_SPIRE_GEO} material={spireMat} position={[0, 2.82, 0]} scale={[1.35, 0.88, 1.35]} />
          <Block p={[0, 3.36, 0]} s={[0.06, 0.32, 0.06]} c="#facc15" />
          <Block p={[0, 3.44, 0]} s={[0.22, 0.06, 0.06]} c="#facc15" />
        </group>
      ))}
    </group>
  );
});
export const LegonUniversityCampus = memo(function LegonUniversityCampus({ x = 0, z = 0, rotY = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.03, 0]} s={[32.0, 0.06, 22.0]} c="#15803d" />
      <Block p={[0, 0.05, 0]} s={[32.4, 0.03, 22.4]} c="#78716c" />
      <Block p={[0, 0.06, 0.5]} s={[5.2, 0.04, 15.0]} c="#e7e5e4" />
      <Block p={[-9.2, 0.06, 0.5]} s={[2.2, 0.03, 14.0]} c="#d6d3d1" />
      <Block p={[9.2, 0.06, 0.5]} s={[2.2, 0.03, 14.0]} c="#d6d3d1" />
      <Block p={[0, 0.06, -3.6]} s={[23.0, 0.03, 1.8]} c="#d6d3d1" />
      <Block p={[0, 0.06, 5.0]} s={[23.0, 0.03, 1.6]} c="#d6d3d1" />
      <Block p={[0, 0.09, 0.6]} s={[3.2, 0.06, 6.2]} c="#cbd5e1" />
      <Block p={[0, 0.12, 0.6]} s={[2.8, 0.04, 5.8]} c="#0284c7" />
      <Block p={[0, 0.32, 0.6]} s={[0.36, 0.42, 0.36]} c="#f8fafc" />
      <Block p={[0, 0.55, 0.6]} s={[0.16, 0.22, 0.16]} c="#38bdf8" />
      {[-2.2, 2.2].map((px) =>
        [-1.6, 0.6, 2.8].map((pz) => (
          <group key={`univ_tree_${px}_${pz}`} position={[px, 0, pz]}>
            <Block p={[0, 0.08, 0]} s={[0.7, 0.06, 0.7]} c="#92400e" />
            <Block p={[0, 0.6, 0]} s={[0.14, 1.1, 0.14]} c="#78350f" />
            <Block p={[0, 1.25, 0]} s={[0.9, 0.5, 0.9]} c="#16a34a" />
            <Block p={[0, 1.52, 0]} s={[0.6, 0.4, 0.6]} c="#22c55e" />
          </group>
        ))
      )}
      <group position={[0, 0, -6.8]}>
        <Block p={[0, 0.10, 2.3]} s={[9.2, 0.14, 1.6]} c="#e7e5e4" />
        <Block p={[0, 0.18, 2.0]} s={[8.4, 0.14, 1.2]} c="#f5f5f4" />
        <Block p={[0, 1.15, 0]} s={[8.6, 1.9, 3.8]} c="#ffffff" />
        <Block p={[0, 2.25, 0]} s={[9.0, 0.42, 4.2]} c="#b91c1c" />
        {[-3.6, -2.2, -0.8, 0.8, 2.2, 3.6].map((cx) => (<Block key={`gh_col_${cx}`} p={[cx, 1.05, 2.0]} s={[0.24, 1.85, 0.24]} c="#f1f5f9" />))}
        <Block p={[0, 2.05, 2.0]} s={[8.0, 0.28, 0.42]} c="#f8fafc" />
        <Block p={[0, 2.32, 2.0]} s={[3.2, 0.32, 0.22]} c="#f8fafc" />
        <Block p={[0, 2.32, 2.12]} s={[0.6, 0.22, 0.04]} c="#eab308" />
        <Block p={[0, 2.85, -0.2]} s={[1.45, 5.2, 1.45]} c="#ffffff" />
        <Block p={[0, 4.65, 0.54]} s={[0.62, 0.62, 0.06]} c={isNight ? "#fef08a" : "#eab308"} />
        <Block p={[0, 4.65, -0.94]} s={[0.62, 0.62, 0.06]} c={isNight ? "#fef08a" : "#eab308"} />
        <Block p={[-0.74, 4.65, -0.2]} s={[0.06, 0.62, 0.62]} c={isNight ? "#fef08a" : "#eab308"} />
        <Block p={[0.74, 4.65, -0.2]} s={[0.06, 0.62, 0.62]} c={isNight ? "#fef08a" : "#eab308"} />
        <Block p={[0, 5.62, -0.2]} s={[1.65, 0.28, 1.65]} c="#b91c1c" />
        <Block p={[0, 5.92, -0.2]} s={[1.15, 0.36, 1.15]} c="#991b1b" />
        <Block p={[0, 6.32, -0.2]} s={[0.18, 0.55, 0.18]} c="#facc15" />
      </group>
      <group position={[-9.2, 0, -6.2]}>
        <Block p={[0, 0.95, 0]} s={[7.4, 1.75, 4.4]} c="#fafaf9" />
        <Block p={[0, 1.95, 0]} s={[7.8, 0.35, 4.8]} c="#b91c1c" />
        <Block p={[0, 0.85, 2.3]} s={[7.0, 1.5, 0.38]} c="#e2e8f0" />
        {[-2.8, -1.4, 0, 1.4, 2.8].map((lx) => (<Block key={`lib_col_${lx}`} p={[lx, 0.85, 2.5]} s={[0.18, 1.5, 0.18]} c="#cbd5e1" />))}
        <Block p={[0, 2.15, 0]} s={[2.2, 1.1, 2.2]} c="#f8fafc" />
        <Block p={[0, 2.75, 0]} s={[2.4, 0.20, 2.4]} c="#b91c1c" />
      </group>
      <group position={[9.2, 0, -6.2]}>
        <Block p={[0, 0.95, 0]} s={[7.4, 1.75, 4.4]} c="#fafaf9" />
        <Block p={[0, 1.95, 0]} s={[7.8, 0.35, 4.8]} c="#b91c1c" />
        <Block p={[0, 0.75, 2.22]} s={[1.8, 1.35, 0.12]} c="#1e293b" />
        <Block p={[0, 1.55, 2.23]} s={[2.1, 0.28, 0.14]} c="#e2e8f0" />
        <Block p={[-2.2, 1.05, 2.22]} s={[1.8, 0.65, 0.08]} c="#38bdf8" />
        <Block p={[2.2, 1.05, 2.22]} s={[1.8, 0.65, 0.08]} c="#38bdf8" />
        <Block p={[0, 1.85, 2.24]} s={[0.55, 0.20, 0.06]} c="#eab308" />
      </group>
      <group position={[-9.4, 0, 1.2]}>
        <Block p={[0, 0.95, -1.4]} s={[6.8, 1.75, 1.8]} c="#f5f5f4" />
        <Block p={[0, 1.92, -1.4]} s={[7.1, 0.26, 2.1]} c="#b91c1c" />
        <Block p={[-2.6, 0.90, 0.6]} s={[1.8, 1.65, 2.4]} c="#f5f5f4" />
        <Block p={[-2.6, 1.82, 0.6]} s={[2.1, 0.26, 2.7]} c="#b91c1c" />
        <Block p={[2.6, 0.90, 0.6]} s={[1.8, 1.65, 2.4]} c="#f5f5f4" />
        <Block p={[2.6, 1.82, 0.6]} s={[2.1, 0.26, 2.7]} c="#b91c1c" />
        <Block p={[0, 0.08, 0.4]} s={[3.2, 0.04, 2.0]} c="#22c55e" />
        <Block p={[0, 0.45, 0.4]} s={[0.3, 0.8, 0.3]} c="#78350f" />
        <Block p={[0, 0.95, 0.4]} s={[1.1, 0.45, 1.1]} c="#15803d" />
      </group>
      <group position={[9.4, 0, 1.2]}>
        <Block p={[0, 1.05, 0]} s={[7.2, 1.95, 4.2]} c="#e2e8f0" />
        <Block p={[0, 2.12, 0]} s={[7.5, 0.22, 4.5]} c="#334155" />
        <Block p={[0, 1.15, 2.12]} s={[6.4, 0.72, 0.08]} c="#38bdf8" />
        <Block p={[0, 1.15, -2.12]} s={[6.4, 0.72, 0.08]} c="#38bdf8" />
        <group position={[1.8, 2.45, 0]}><mesh geometry={SPHERE_OBSERVATORY} material={toon("#f8fafc")} /><Block p={[0, -0.32, 0]} s={[1.4, 0.35, 1.4]} c="#64748b" /></group>
        <Block p={[-2.4, 2.9, 0]} s={[0.08, 1.6, 0.08]} c="#94a3b8" />
        <Block p={[-2.4, 3.75, 0]} s={[0.04, 0.2, 0.04]} c="#ef4444" />
      </group>
      <group position={[8.8, 0, 7.2]}>
        <Block p={[0, 0.08, 0]} s={[8.6, 0.04, 5.0]} c="#16a34a" />
        <Block p={[0, 0.09, 0]} s={[7.8, 0.02, 4.4]} c="#22c55e" />
        <Block p={[0, 0.10, 0]} s={[0.06, 0.01, 4.2]} c="#ffffff" />
        <Block p={[0, 0.10, 0]} s={[0.8, 0.01, 0.8]} c="#ffffff" />
        <Block p={[-3.6, 0.10, 0]} s={[0.6, 0.01, 1.8]} c="#ffffff" />
        <Block p={[3.6, 0.10, 0]} s={[0.6, 0.01, 1.8]} c="#ffffff" />
        <Block p={[0, 0.52, 2.8]} s={[7.6, 0.95, 1.2]} c="#cbd5e1" />
        <Block p={[0, 1.15, 2.7]} s={[7.8, 0.14, 1.6]} c="#dc2626" />
        {[[-4.1, -2.3], [4.1, -2.3], [-4.1, 2.3], [4.1, 2.3],].map(([fx, fz], fi) => (
          <group key={`univ_flood_${fi}`} position={[fx, 0, fz]}>
            <Block p={[0, 1.6, 0]} s={[0.10, 3.2, 0.10]} c="#64748b" />
            <Block p={[0, 3.25, 0]} s={[0.45, 0.24, 0.22]} c="#f8fafc" />
            {isNight && <Block p={[0, 3.25, 0]} s={[0.42, 0.20, 0.18]} c="#fef08a" />}
          </group>
        ))}
      </group>
      <group position={[0, 0, 9.5]}>
        <Block p={[0, 0.06, 0]} s={[5.8, 0.04, 2.4]} c="#cbd5e1" />
        <Block p={[-2.2, 1.15, 0]} s={[0.65, 2.2, 0.65]} c="#f8fafc" />
        <Block p={[2.2, 1.15, 0]} s={[0.65, 2.2, 0.65]} c="#f8fafc" />
        <Block p={[-2.2, 2.32, 0]} s={[0.82, 0.18, 0.82]} c="#eab308" />
        <Block p={[2.2, 2.32, 0]} s={[0.82, 0.18, 0.82]} c="#eab308" />
        <Block p={[0, 2.15, 0]} s={[4.0, 0.38, 0.45]} c="#f1f5f9" />
        <Block p={[0, 2.15, 0.24]} s={[3.6, 0.14, 0.04]} c="#eab308" />
        <Block p={[-0.8, 1.90, 0.24]} s={[0.8, 0.08, 0.04]} c="#dc2626" />
        <Block p={[0, 1.90, 0.24]} s={[0.8, 0.08, 0.04]} c="#facc15" />
        <Block p={[0.8, 1.90, 0.24]} s={[0.8, 0.08, 0.04]} c="#16a34a" />
        <Block p={[3.4, 0.65, 0]} s={[1.4, 1.2, 1.4]} c="#f8fafc" />
        <Block p={[3.4, 1.30, 0]} s={[1.6, 0.15, 1.6]} c="#1e293b" />
        <Block p={[3.4, 0.75, 0.72]} s={[0.6, 0.45, 0.04]} c="#38bdf8" />
      </group>
    </group>
  );
});
export const BlackStarGateMonument = memo(function BlackStarGateMonument({ x = 0, z = 0, rotY = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.04, 0]} s={[4.6, 0.08, 4.0]} c="#cbd5e1" />
      <Block p={[0, 0.09, 0]} s={[3.2, 0.04, 3.2]} c="#e2e8f0" />
      <Block p={[-0.28, 0.115, 0]} s={[0.26, 0.02, 3.0]} c="#dc2626" />
      <Block p={[0, 0.115, 0]} s={[0.26, 0.02, 3.0]} c="#facc15" />
      <Block p={[0.28, 0.115, 0]} s={[0.26, 0.02, 3.0]} c="#16a34a" />
      <Block p={[-0.78, 1.05, 0]} s={[0.72, 1.95, 0.92]} c="#f8fafc" />
      <Block p={[0.78, 1.05, 0]} s={[0.72, 1.95, 0.92]} c="#f8fafc" />
      <Block p={[0, 2.18, 0]} s={[2.45, 0.56, 1.06]} c="#f1f5f9" />
      <Block p={[0, 2.52, 0]} s={[1.85, 0.24, 0.88]} c="#e2e8f0" />
      <Block p={[0, 2.18, 0.55]} s={[2.1, 0.14, 0.04]} c="#eab308" />
      <Block p={[0, 2.18, -0.55]} s={[2.1, 0.14, 0.04]} c="#eab308" />
      <Block p={[0, 2.95, 0]} s={[0.68, 0.68, 0.16]} c="#eab308" r={[0, 0, Math.PI / 4]} />
      <Block p={[0, 2.95, 0]} s={[0.58, 0.58, 0.20]} c="#09090b" />
      <Block p={[0, 2.95, 0]} s={[0.58, 0.58, 0.20]} c="#09090b" r={[0, 0, Math.PI / 4]} />
      <Block p={[-1.78, 0.45, -0.4]} s={[0.76, 0.72, 2.2]} c="#f8fafc" />
      <Block p={[-1.78, 0.88, -0.4]} s={[0.88, 0.10, 2.35]} c="#dc2626" />
      <Block p={[1.78, 0.45, -0.4]} s={[0.76, 0.72, 2.2]} c="#f8fafc" />
      <Block p={[1.78, 0.88, -0.4]} s={[0.88, 0.10, 2.35]} c="#16a34a" />
      {isNight && <Block p={[0, 1.82, 0]} s={[0.82, 0.08, 0.82]} c="#fef08a" />}
    </group>
  );
});
export const NationalTheatreLandmark = memo(function NationalTheatreLandmark({ x = 0, z = 0, rotY = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.05, 0]} s={[4.6, 0.10, 4.0]} c="#94a3b8" />
      <Block p={[0, 0.12, 0.9]} s={[2.8, 0.06, 1.4]} c="#0284c7" />
      <Block p={[0, 0.92, -0.2]} s={[2.8, 1.65, 2.2]} c="#d6cfc2" />
      <Block p={[0, 1.82, -0.1]} s={[3.2, 0.18, 2.5]} c="#b8afa0" r={[-0.18, 0, 0]} />
      <Block p={[-1.35, 0.72, 0.2]} s={[1.25, 1.25, 1.8]} c="#c9c1b2" />
      <Block p={[-1.4, 1.42, 0.25]} s={[1.45, 0.16, 2.0]} c="#b0a798" r={[0.14, 0, 0.18]} />
      <Block p={[1.35, 0.72, 0.2]} s={[1.25, 1.25, 1.8]} c="#c9c1b2" />
      <Block p={[1.4, 1.42, 0.25]} s={[1.45, 0.16, 2.0]} c="#b0a798" r={[0.14, 0, -0.18]} />
      <mesh
        geometry={BOX_GEO}
        material={windowFacadeMat("national_theatre_atrium", { cols: 6, rows: 2, warmBias: 0.82, coolBias: 0.14, litRatio: 0.74, seed: 547 })}
        position={[0, 0.65, 0.92]}
        scale={[2.4, 0.95, 0.08]}
      />
      <Block p={[0, 1.28, 0.93]} s={[2.6, 0.14, 0.08]} c="#d97706" />
      <Block p={[0, 1.42, 0.93]} s={[2.6, 0.08, 0.08]} c="#b91c1c" />
    </group>
  );
});
export const JamestownFortLandmark = memo(function JamestownFortLandmark({ x = 0, z = 0, rotY = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.05, 0]} s={[4.4, 0.10, 3.8]} c="#d6d3d1" />
      <Block p={[0, 0.62, -0.2]} s={[3.2, 1.12, 2.4]} c="#fafaf9" />
      <Block p={[-1.55, 0.76, -1.35]} s={[0.76, 1.40, 0.76]} c="#f5f5f4" />
      <Block p={[1.55, 0.76, -1.35]} s={[0.76, 1.40, 0.76]} c="#f5f5f4" />
      <Block p={[-1.55, 0.76, 0.95]} s={[0.76, 1.40, 0.76]} c="#f5f5f4" />
      <Block p={[1.55, 0.76, 0.95]} s={[0.76, 1.40, 0.76]} c="#f5f5f4" />
      <Block p={[0, 1.35, -0.35]} s={[1.55, 0.95, 1.25]} c="#fef3c7" />
      <Block p={[0, 1.88, -0.35]} s={[1.68, 0.16, 1.38]} c="#9a3412" />
      <Block p={[0.95, 1.75, 0.45]} s={[0.56, 1.85, 0.56]} c="#dc2626" />
      <Block p={[0.95, 2.75, 0.45]} s={[0.42, 0.28, 0.42]} c={isNight ? "#fef08a" : "#f8fafc"} />
      <Block p={[-0.95, 0.16, 1.45]} s={[0.68, 0.22, 0.36]} c="#475569" r={[0, 0.12, 0]} />
      <Block p={[0.45, 0.16, 1.48]} s={[0.68, 0.22, 0.36]} c="#334155" r={[0, -0.12, 0]} />
    </group>
  );
});
export const ChopBarAndLorryLandmark = memo(function ChopBarAndLorryLandmark({x = 0, z = 0, rotY = 0, variant = "chop_bar", isNight = false,}) {
  const thatchMat = useMemo(() => toon("#b45309"), []);
  if (variant === "lorry_park") {
    return (
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        <Block p={[0, 0.04, 0]} s={[4.6, 0.08, 3.8]} c="#475569" />
        {[-1.1, 0, 1.1].map((bz, bi) => (
          <group key={bi} position={[0, 0, bz]}>
            <Block p={[0, 0.68, 0]} s={[3.6, 0.10, 0.68]} c={bi % 2 === 0 ? "#eab308" : "#0284c7"} />
            <Block p={[-1.4, 0.36, 0]} s={[0.10, 0.64, 0.10]} c="#cbd5e1" />
            <Block p={[1.4, 0.36, 0]} s={[0.10, 0.64, 0.10]} c="#cbd5e1" />
            <Block p={[-0.75, 0.24, 0.42]} s={[0.92, 0.36, 0.44]} c="#f8fafc" />
            <Block p={[0.75, 0.24, 0.42]} s={[0.92, 0.36, 0.44]} c="#dc2626" />
          </group>
        ))}
        <Block p={[1.85, 0.72, -1.25]} s={[0.72, 1.35, 0.72]} c="#15803d" />
        <Block p={[1.85, 1.44, -1.25]} s={[0.84, 0.12, 0.84]} c="#facc15" />
      </group>
    );
  }
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.04, 0]} s={[4.4, 0.08, 3.8]} c="#78350f" />
      <Block p={[0, 0.07, 0]} s={[4.0, 0.04, 3.4]} c="#15803d" />
      {[[-1.15, -0.75], [1.15, -0.75], [0, 0.85],].map(([px, pz], pi) => (
        <group key={pi} position={[px, 0.08, pz]}>
          <Block p={[0, 0.36, 0]} s={[0.14, 0.72, 0.14]} c="#451a03" />
          <mesh geometry={CONE_SPIRE_GEO} material={thatchMat} position={[0, 0.88, 0]} scale={[2.6, 0.58, 2.6]} />
          <Block p={[0, 0.18, 0]} s={[0.65, 0.14, 0.65]} c="#dc2626" />
          {isNight && <Block p={[0, 0.62, 0]} s={[0.42, 0.06, 0.42]} c="#fef08a" />}
        </group>
      ))}
      <Block p={[0, 0.32, -1.35]} s={[1.8, 0.48, 0.68]} c="#9a3412" />
      <Block p={[0, 0.62, -1.35]} s={[1.95, 0.08, 0.82]} c="#facc15" />
    </group>
  );
});
function createGhettoBannerTex(bannerText, subtitleText, accentHex) {
  const key = `ghetto_banner_${bannerText}_${accentHex}`;
  let tex = _texCache.get(key);
  if (!tex && typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = accentHex || "#eab308";
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(14, 14, 160, 10);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(174, 14, 164, 10);
    ctx.fillStyle = "#16a34a";
    ctx.fillRect(338, 14, 160, 10);
    ctx.fillStyle = "#fef08a";
    ctx.font = "900 34px monospace";
    ctx.textAlign = "center";
    ctx.fillText(bannerText, 256, 68);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 17px monospace";
    ctx.fillText(subtitleText, 256, 102);
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    _texCache.set(key, tex);
  }
  return tex;
}
export const AccraGhettoQuarterLandmark = memo(function AccraGhettoQuarterLandmark({ghetto, isNight = false,}) {
  const bannerMat = useMemo(() => new THREE.MeshBasicMaterial({map: createGhettoBannerTex(ghetto.banner, ghetto.subtitle, ghetto.accent),}), [ghetto.banner, ghetto.subtitle, ghetto.accent]);
  const poolTex = useMemo(() => softPoolTexture("#fb923c"), []);
  const firePoolMat = useMemo(() => new THREE.MeshBasicMaterial({map: poolTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending,}), [poolTex]);
  useEffect(() => () => {bannerMat.dispose(); firePoolMat.dispose();}, [bannerMat, firePoolMat]);
  const hillY = getCityHillElevation(ghetto.x, ghetto.z);
  return (
    <group position={[ghetto.x, hillY, ghetto.z]} rotation={[0, ghetto.rotY || 0, 0]} name={ghetto.id}>
      <Block p={[0, 0.025, 0]} s={[5.4, 0.05, 4.2]} c="#573216" />
      <Block p={[0, 0.052, 0]} s={[5.0, 0.02, 3.8]} c="#78350f" />
      <Block p={[0, 0.058, 0.15]} s={[4.9, 0.025, 0.28]} c="#1e293b" />
      {[
        { lx: -1.75, lz: -1.15, w: 1.35, d: 1.15, h: 0.78, wall: "#92400e", roof: "#7c2d12", loft: true, tarp: "#1d4ed8" },
        { lx: -0.35, lz: -1.20, w: 1.25, d: 1.10, h: 0.68, wall: "#78716c", roof: "#57534e", loft: false, tarp: "#eab308" },
        { lx: 1.05, lz: -1.12, w: 1.38, d: 1.18, h: 0.84, wall: "#a8a29e", roof: "#9a3412", loft: true, tarp: "#dc2626" },
        { lx: 2.15, lz: -0.95, w: 0.92, d: 1.05, h: 0.64, wall: "#b45309", roof: "#64748b", loft: false, tarp: "#0284c7" },
      ].map((sh, i) => (
        <group key={`n_shack_${i}`} position={[sh.lx, 0.06, sh.lz]}>
          <Block p={[0, sh.h * 0.5, 0]} s={[sh.w, sh.h, sh.d]} c={sh.wall} />
          <Block p={[0, sh.h + 0.04, 0]} s={[sh.w + 0.14, 0.06, sh.d + 0.14]} r={[0.06, 0, 0]} c={sh.roof} />
          <Block p={[-sh.w * 0.22, sh.h + 0.08, 0.1]} s={[0.38, 0.04, 0.34]} c="#94a3b8" />
          <Block p={[sh.w * 0.24, sh.h + 0.09, -0.15]} s={[0.22, 0.06, 0.22]} c="#0f172a" />
          {sh.loft && (
            <group position={[0, sh.h + 0.06, -0.08]}>
              <Block p={[0, 0.28, 0]} s={[sh.w * 0.72, 0.52, sh.d * 0.72]} c="#57534e" />
              <Block p={[0, 0.56, 0]} s={[sh.w * 0.80, 0.05, sh.d * 0.80]} r={[-0.05, 0, 0]} c="#713f12" />
              <Block p={[0.25, 0.85, 0]} s={[0.03, 0.55, 0.03]} c="#cbd5e1" />
              <Block p={[0.25, 1.08, 0]} s={[0.28, 0.03, 0.03]} c="#cbd5e1" />
            </group>
          )}
          <Block p={[0, sh.h * 0.72, sh.d * 0.58]} s={[sh.w * 0.88, 0.04, 0.28]} r={[0.18, 0, 0]} c={sh.tarp} />
          <Block p={[0, 0.32, sh.d * 0.51]} s={[0.26, 0.48, 0.04]} c={isNight ? "#fef08a" : "#1e293b"} />
        </group>
      ))}
      {[{ lx: -1.85, lz: 1.05, w: 1.22, d: 1.02, h: 0.66, wall: "#64748b", roof: "#713f12", accent: "#eab308" }, { lx: 1.75, lz: 1.08, w: 1.32, d: 1.05, h: 0.72, wall: "#78350f", roof: "#9a3412", accent: "#16a34a" },].map((sh, i) => (
        <group key={`s_shack_${i}`} position={[sh.lx, 0.06, sh.lz]}>
          <Block p={[0, sh.h * 0.5, 0]} s={[sh.w, sh.h, sh.d]} c={sh.wall} />
          <Block p={[0, sh.h + 0.04, 0]} s={[sh.w + 0.14, 0.06, sh.d + 0.14]} c={sh.roof} />
          <Block p={[0, 0.22, -sh.d * 0.52]} s={[sh.w * 0.82, 0.28, 0.08]} c={sh.accent} />
        </group>
      ))}
      <group position={[-0.85, 0.06, 1.15]}>
        <Block p={[-0.22, 0.45, -0.22]} s={[0.07, 0.90, 0.07]} c="#451a03" />
        <Block p={[0.22, 0.45, -0.22]} s={[0.07, 0.90, 0.07]} c="#451a03" />
        <Block p={[-0.22, 0.45, 0.22]} s={[0.07, 0.90, 0.07]} c="#451a03" />
        <Block p={[0.22, 0.45, 0.22]} s={[0.07, 0.90, 0.07]} c="#451a03" />
        <Block p={[0, 0.92, 0]} s={[0.62, 0.06, 0.62]} c="#78350f" />
        <mesh geometry={CYL_UNIT} material={toon("#0f172a")} position={[0, 1.24, 0]} scale={[0.48, 0.58, 0.48]} />
      </group>
      <group position={[0.65, 0.06, 0.95]}>
        <mesh geometry={CYL_UNIT} material={toon("#334155")} position={[0, 0.20, 0]} scale={[0.26, 0.38, 0.26]} />
        <Block p={[0, 0.41, 0]} s={[0.22, 0.08, 0.22]} c={isNight ? "#fb923c" : "#ef4444"} />
        <Block p={[0.48, 0.26, 0.1]} s={[0.32, 0.52, 0.28]} c="#09090b" />
        <Block p={[0.48, 0.64, 0.1]} s={[0.26, 0.28, 0.24]} c="#18181b" />
        {isNight && (<mesh geometry={POOL_GEO} material={firePoolMat} position={[0, 0.03, 0]} scale={[1.8, 1.8, 1]} />)}
      </group>
      <Block p={[-0.35, 0.95, -0.05]} s={[2.4, 0.02, 0.02]} c="#cbd5e1" />
      <Block p={[-0.95, 0.82, -0.05]} s={[0.24, 0.22, 0.03]} c="#ef4444" />
      <Block p={[-0.45, 0.83, -0.05]} s={[0.22, 0.20, 0.03]} c="#facc15" />
      <Block p={[0.05, 0.81, -0.05]} s={[0.25, 0.24, 0.03]} c="#38bdf8" />
      <Block p={[0.52, 0.83, -0.05]} s={[0.22, 0.20, 0.03]} c="#22c55e" />
      <group position={[0, 0.06, 1.72]}>
        <Block p={[-1.15, 0.72, 0]} s={[0.14, 1.44, 0.14]} c="#451a03" />
        <Block p={[1.15, 0.72, 0]} s={[0.14, 1.44, 0.14]} c="#451a03" />
        <Block p={[0, 1.46, 0]} s={[2.55, 0.10, 0.18]} c={ghetto.accent || "#dc2626"} />
        <mesh geometry={BOX_GEO} material={bannerMat} position={[0, 1.22, 0.06]} scale={[2.25, 0.52, 0.06]} />
        <mesh geometry={BOX_GEO} material={bannerMat} position={[0, 1.22, -0.06]} scale={[2.25, 0.52, 0.06]} />
      </group>
    </group>
  );
});
