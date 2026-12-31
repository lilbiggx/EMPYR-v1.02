import React, { memo, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { POLYFORK_MODELS, PolyforkModel } from "./polyforkAssets";
import { canvasToSafeDataTexture } from "./pixel";
import { useGraphicsStore } from "../../store/graphics";
const BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const CYL_GEO = new THREE.CylinderGeometry(1, 1, 1, 16);
const CYL_LOW_GEO = new THREE.CylinderGeometry(1, 1, 1, 10);
const CONE_GEO = new THREE.ConeGeometry(1, 1, 14);
const SPHERE_GEO = new THREE.SphereGeometry(1, 18, 14);
const TORUS_GEO = new THREE.TorusGeometry(1, 0.14, 10, 24);
const RING_GEO = new THREE.RingGeometry(0.62, 1.0, 24);
const _texCache = new Map();
function getCachedTexture(key, width, height, drawFn) {
  if (_texCache.has(key)) return _texCache.get(key);
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) drawFn(ctx, width, height);
  const tex = canvasToSafeDataTexture(canvas, { isLinear: false, anisotropy: 4 });
  _texCache.set(key, tex);
  return tex;
}
function getOamSignTexture() {
  return getCachedTexture("oam_main_sign", 512, 160, (ctx, w, h) => {
    ctx.fillStyle = "#14161a";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#eab308";
    ctx.fillRect(0, 0, w, 18);
    ctx.fillRect(0, h - 18, w, 18);
    ctx.fillStyle = "#111317";
    for (let x = -20; x < w + 20; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 14, 0);
      ctx.lineTo(x + 4, 18);
      ctx.lineTo(x - 10, 18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, h - 18);
      ctx.lineTo(x + 14, h - 18);
      ctx.lineTo(x + 4, h);
      ctx.lineTo(x - 10, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(56, 36);
    ctx.lineTo(88, 80);
    ctx.lineTo(56, 124);
    ctx.lineTo(24, 80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#14161a";
    ctx.font = "900 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OAM", 56, 82);
    ctx.fillStyle = "#fef08a";
    ctx.font = "900 42px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("OBUASI APEX", 104, 66);
    ctx.fillStyle = "#dc2626";
    ctx.font = "800 22px sans-serif";
    ctx.fillText("MINING CORP  •  SECTOR 04", 106, 108);
  });
}
function getJc3SphereTexture() {
  return getCachedTexture("oam_jc3_sphere", 256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 24, w, 24);
    ctx.fillRect(0, h * 0.43, w, 18);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, h * 0.43 - 4, w, 4);
    ctx.fillRect(0, h * 0.43 + 18, w, 4);
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 16px monospace";
    ctx.textAlign = "center";
    ctx.fillText("OAM FUEL", w * 0.25, h * 0.31);
    ctx.fillText("VOLATILE", w * 0.75, h * 0.31);
  });
}
function getHazardStripeTexture() {
  return getCachedTexture("oam_hazard_stripes", 128, 64, (ctx, w, h) => {
    ctx.fillStyle = "#eab308";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#18181b";
    for (let x = -64; x < w + 64; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 16, 0);
      ctx.lineTo(x - 8, h);
      ctx.lineTo(x - 24, h);
      ctx.closePath();
      ctx.fill();
    }
  });
}
function getGateSignTexture() {
  return getCachedTexture("oam_gate_sign", 512, 96, (ctx, w, h) => {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = "#fde047";
    ctx.font = "900 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OBUASI APEX GOLDWORKS", w / 2, 36);
    ctx.fillStyle = "#f87171";
    ctx.font = "800 18px monospace";
    ctx.fillText("AUTHORIZED MINING HAULERS ONLY • BLAST ZONE", w / 2, 70);
  });
}
function MBlock({ p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], c = "#64748b", m = 0.2, ro = 0.78, em = null, emI = 0 }) {
  return (
    <mesh position={p} scale={s} rotation={r} geometry={BOX_GEO} castShadow receiveShadow>
      <meshStandardMaterial color={c} metalness={m} roughness={ro} emissive={em || "#000000"} emissiveIntensity={em ? emI : 0} />
    </mesh>
  );
}
const HAUL_LOOP_POINTS = [
  [-8.6, 0.22, -2.5],   // Pit floor near Bucket-Wheel Excavator loading zone
  [-4.0, 0.22, -1.2],   // Pit floor east run
  [-1.2, 0.75, 2.2],    // Ramp ascent tier 1
  [-1.0, 1.45, 6.2],    // Ramp ascent tier 2 (south-central rim)
  [2.6, 1.55, 8.6],     // Crusher approach apron
  [5.4, 1.55, 5.2],     // Primary Jaw Crusher dump station
  [8.4, 0.26, 4.8],     // Refinery logistics yard east
  [12.8, 0.26, 8.2],    // Gantry loading road
  [6.8, 0.26, 11.4],    // South weighbridge avenue
  [-3.8, 0.26, 11.2],   // South gate boulevard
  [-11.8, 0.26, 9.2],   // West rim approach
  [-12.4, 1.55, 2.4],   // West bench haul ramp top
  [-11.4, 0.85, -3.0],  // West bench descent
];
const HAUL_SEGMENTS = (() => {
  const segs = [];
  let total = 0;
  const n = HAUL_LOOP_POINTS.length;
  for (let i = 0; i < n; i++) {
    const a = HAUL_LOOP_POINTS[i];
    const b = HAUL_LOOP_POINTS[(i + 1) % n];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    segs.push({ a, b, len, startDist: total, yaw: Math.atan2(dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)) });
    total += len;
  }
  return { segs, total };
})();
function sampleHaulLoop(dist, outPos, outRot) {
  let d = ((dist % HAUL_SEGMENTS.total) + HAUL_SEGMENTS.total) % HAUL_SEGMENTS.total;
  const segs = HAUL_SEGMENTS.segs;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (d <= s.len || i === segs.length - 1) {
      const t = s.len > 0.0001 ? Math.min(1, d / s.len) : 0;
      outPos.set(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t, s.a[2] + (s.b[2] - s.a[2]) * t);
      outRot.set(s.pitch * 0.55, s.yaw, 0);
      return;
    }
    d -= s.len;
  }
}
function QuarryHaulTruck({ isNight }) {
  const fallbackTruck = (
    <>
      <MBlock p={[0, 0.38, 0]} s={[1.15, 0.24, 2.05]} c="#1e293b" m={0.55} ro={0.5} />
      <MBlock p={[0, 0.72, 0.84]} s={[1.12, 0.44, 0.48]} c="#eab308" m={0.35} ro={0.45} />
      <MBlock p={[-0.24, 1.06, 0.64]} s={[0.56, 0.42, 0.54]} c="#facc15" m={0.35} ro={0.45} />
      <MBlock p={[0, 0.90, -0.34]} s={[1.38, 0.64, 1.48]} c="#ca8a04" m={0.4} ro={0.55} />
    </>
  );
  return (
    <group>
      <PolyforkModel id={POLYFORK_MODELS.dumpTruck} fitLength={2.45} nightGlow={isNight ? 0.14 : 0} fallback={fallbackTruck} />
      <MBlock p={[-0.42, 0.62, 1.18]} s={[0.16, 0.10, 0.05]} c="#fef9c3" em="#fef08a" emI={isNight ? 3.2 : 0.6} />
      <MBlock p={[0.42, 0.62, 1.18]} s={[0.16, 0.10, 0.05]} c="#fef9c3" em="#fef08a" emI={isNight ? 3.2 : 0.6} />
      <MBlock p={[-0.42, 0.48, -1.16]} s={[0.16, 0.10, 0.05]} c="#ef4444" em="#ef4444" emI={isNight ? 2.4 : 0.4} />
      <MBlock p={[0.42, 0.48, -1.16]} s={[0.16, 0.10, 0.05]} c="#ef4444" em="#ef4444" emI={isNight ? 2.4 : 0.4} />
    </group>
  );
}
const _tmpPos = new THREE.Vector3();
const _tmpRot = new THREE.Euler();
export const ObuasiApexMine = memo(function ObuasiApexMine({x = 107.0, z = -104.2, isNight = false,}) {
  const oamSignTex = useMemo(() => getOamSignTexture(), []);
  const sphereTex = useMemo(() => getJc3SphereTexture(), []);
  const hazardTex = useMemo(() => getHazardStripeTexture(), []);
  const gateSignTex = useMemo(() => getGateSignTexture(), []);
  const baggerTurretRef = useRef();
  const baggerWheelRef = useRef();
  const baggerDustRef = useRef();
  const drillBitRef = useRef();
  const shovelTurretRef = useRef();
  const shovelArmRef = useRef();
  const gantryBridgeRef = useRef();
  const radarDishRef = useRef();
  const furnaceGlowRef = useRef();
  const truckRefs = useRef([]);
  const oreChunkRefs = useRef([]);
  const smokePuffRefs = useRef([]);
  const beaconRefs = useRef([]);
  const quarryBenches = useMemo(() => {
    const benches = [];
    const pitCx = -6.0;
    const pitCz = -4.0;
    const tiers = [
      { y: 0.36, h: 0.56, rx: 4.9, rz: 4.3, c: "#44403c", hasGold: true },  // Deep bedrock & exposed gold veins
      { y: 0.96, h: 0.68, rx: 6.4, rz: 5.6, c: "#57534e", hasGold: true },  // Lower quartz-basalt bench
      { y: 1.62, h: 0.72, rx: 7.9, rz: 6.9, c: "#7c2d12", hasGold: false }, // Mid red-ochre laterite bench
      { y: 2.30, h: 0.74, rx: 9.4, rz: 8.2, c: "#9a3412", hasGold: false }, // Upper Ashanti terracotta bench
      { y: 3.00, h: 0.76, rx: 10.6, rz: 9.4, c: "#78350f", hasGold: false }, // Outer rocky escarpment rim
    ];
    const segCount = 22;
    tiers.forEach((tier, ti) => {
      for (let i = 0; i < segCount; i++) {
        const ang = (i / segCount) * Math.PI * 2;
        const normAng = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        if (normAng > 0.35 && normAng < 1.42) continue;
        if (ti >= 3 && normAng >= 5.75) continue;
        const jitterR = 1.0 + Math.sin(i * 2.7 + ti * 1.9) * 0.045;
        const bx = pitCx + Math.cos(ang) * tier.rx * jitterR;
        const bz = pitCz + Math.sin(ang) * tier.rz * jitterR;
        if (bx < -15.4 || bx > 4.2 || bz < -14.2 || bz > 9.4) continue;
        const arcW = (Math.PI * 2 * Math.max(tier.rx, tier.rz)) / segCount + 0.55;
        const radialD = 1.75 + (ti === 4 ? 0.55 : 0);
        benches.push({key: `bench_${ti}_${i}`, p: [bx, tier.y, bz], s: [radialD, tier.h, arcW], r: [0, -ang, 0], c: i % 3 === 0 && ti >= 2 ? "#854d0e" : tier.c, goldVein: tier.hasGold && i % 2 === 0,});
      }
    });
    return benches;
  }, []);
  const oreStockpiles = useMemo(
    () => [
      { p: [2.2, 0.52, -10.8], s: [2.8, 1.05, 2.5], c: "#78350f", gold: true },
      { p: [5.4, 0.42, -11.4], s: [2.2, 0.85, 2.0], c: "#57534e", gold: true },
      { p: [-13.4, 0.58, 10.6], s: [2.4, 1.15, 2.2], c: "#9a3412", gold: false },
      { p: [-0.8, 0.38, -12.6], s: [2.5, 0.78, 2.1], c: "#44403c", gold: true },
    ],
    []
  );
  const floodlightTowers = useMemo(
    () => [
      { p: [-14.2, 0, -12.6], rotY: -0.7 },
      { p: [-14.6, 0, 5.4], rotY: -2.2 },
      { p: [2.8, 0, -13.2], rotY: 0.5 },
      { p: [3.2, 0, 9.6], rotY: 2.5 },
      { p: [14.8, 0, -12.4], rotY: 0.9 },
      { p: [14.8, 0, 12.2], rotY: 2.2 },
    ],
    []
  );
  const conveyorSlots = useMemo(() => Array.from({ length: 14 }, (_, i) => i), []);
  const smokeSlots = useMemo(() => {
    const stacks = [{ x: 11.4, z: -8.6, baseY: 9.8 }, { x: 13.0, z: -8.6, baseY: 9.8 }, { x: 14.6, z: -8.6, baseY: 9.2 },];
    const out = [];
    stacks.forEach((st, si) => {for (let k = 0; k < 4; k++) {out.push({ ...st, phase: (k / 4 + si * 0.27) % 1 });}});
    return out;
  }, []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (baggerWheelRef.current) {baggerWheelRef.current.rotation.z = -t * 1.65;}
    if (baggerTurretRef.current) {baggerTurretRef.current.rotation.y = -2.35 + Math.sin(t * 0.26) * 0.42;}
    if (baggerDustRef.current) {
      const pulse = 0.78 + Math.sin(t * 5.2) * 0.25;
      baggerDustRef.current.scale.set(pulse, pulse * 1.15, pulse);
      baggerDustRef.current.rotation.y = t * 1.4;
    }
    if (drillBitRef.current) {drillBitRef.current.rotation.y = t * 7.5;}
    if (shovelTurretRef.current) {shovelTurretRef.current.rotation.y = 0.7 + Math.sin(t * 0.55) * 0.65;}
    if (shovelArmRef.current) {shovelArmRef.current.rotation.x = -0.35 + Math.sin(t * 1.1) * 0.24;}
    if (gantryBridgeRef.current) {gantryBridgeRef.current.position.z = 5.4 + Math.sin(t * 0.32) * 3.8;}
    if (radarDishRef.current) {radarDishRef.current.rotation.y = t * 1.45;}
    if (furnaceGlowRef.current) {furnaceGlowRef.current.emissiveIntensity = (isNight ? 2.6 : 1.1) + Math.sin(t * 3.4) * 0.45;}
    for (let i = 0; i < 4; i++) {
      const grp = truckRefs.current[i];
      if (!grp) continue;
      const dist = t * 2.55 + (i * HAUL_SEGMENTS.total) / 4;
      sampleHaulLoop(dist, _tmpPos, _tmpRot);
      grp.position.copy(_tmpPos);
      grp.rotation.copy(_tmpRot);
    }
    for (let i = 0; i < conveyorSlots.length; i++) {
      const m = oreChunkRefs.current[i];
      if (!m) continue;
      if (i < 7) {const u = (t * 0.28 + i / 7) % 1; m.position.set(3.6 + (7.4 - 3.6) * u, 2.35 + (4.65 - 2.35) * u, 3.0 + (-2.2 - 3.0) * u);} else {const u = (t * 0.32 + (i - 7) / 7) % 1; m.position.set(7.4 + (11.6 - 7.4) * u, 4.65 + (6.25 - 4.65) * u, -2.2 + (-5.8 - -2.2) * u);}
      m.rotation.y = t * 0.9 + i;
    }
    for (let i = 0; i < smokeSlots.length; i++) {
      const puff = smokePuffRefs.current[i];
      if (!puff) continue;
      const sl = smokeSlots[i];
      const u = (t * 0.16 + sl.phase) % 1;
      puff.position.set(sl.x + u * 2.2 + Math.sin(t * 0.9 + i) * 0.25, sl.baseY + u * 4.4, sl.z - u * 1.1);
      const sc = 0.42 + u * 1.15;
      puff.scale.set(sc, sc * 0.72, sc);
      if (puff.material) {puff.material.opacity = Math.sin(u * Math.PI) * (isNight ? 0.34 : 0.42);}
    }
    for (let i = 0; i < beaconRefs.current.length; i++) {
      const mat = beaconRefs.current[i];
      if (!mat) continue;
      const on = Math.sin(t * 4.2 + i * 1.35) > 0.15;
      mat.emissiveIntensity = on ? (isNight ? 4.2 : 1.8) : 0.15;
    }
  });
  return (
    <group name="ObuasiApexMineComplex" position={[x, 0, z]}>
      <group scale={[1, 1, 0.90]}>
      <mesh position={[0, 0.04, 0]} scale={[33.2, 0.08, 30.6]} geometry={BOX_GEO} receiveShadow><meshStandardMaterial color="#6b3e26" roughness={0.95} /></mesh>
      <mesh position={[9.2, 0.08, 0.4]} scale={[13.6, 0.08, 28.4]} geometry={BOX_GEO} receiveShadow><meshStandardMaterial color="#475569" roughness={0.88} /></mesh>
      <mesh position={[-6.0, 0.09, -4.0]} scale={[9.8, 0.06, 8.6]} geometry={BOX_GEO} receiveShadow><meshStandardMaterial color="#292524" roughness={0.96} /></mesh>
      <mesh position={[-3.4, 0.13, -5.6]} scale={[3.4, 0.04, 2.5]} geometry={BOX_GEO}>
        <meshStandardMaterial color="#0d9488" metalness={0.35} roughness={0.18} emissive="#0f766e" emissiveIntensity={isNight ? 0.35 : 0.08} />
      </mesh>
      <mesh position={[0.4, 0.09, 11.4]} scale={[24.0, 0.06, 4.2]} geometry={BOX_GEO} receiveShadow><meshStandardMaterial color="#57534e" roughness={0.92} /></mesh>
      {quarryBenches.map((b) => (
        <group key={b.key} position={b.p} rotation={b.r}>
          <mesh scale={b.s} geometry={BOX_GEO} castShadow receiveShadow><meshStandardMaterial color={b.c} roughness={0.94} /></mesh>
          {b.goldVein && (
            <mesh position={[-b.s[0] * 0.48, 0.02, 0]} scale={[0.14, b.s[1] * 0.45, b.s[2] * 0.62]} geometry={BOX_GEO}>
              <meshStandardMaterial color="#fbbf24" metalness={0.88} roughness={0.22} emissive="#d97706" emissiveIntensity={isNight ? 0.85 : 0.25} />
            </mesh>
          )}
        </group>
      ))}
      <MBlock p={[-1.1, 0.54, 1.8]} s={[2.6, 0.56, 4.6]} r={[0.16, 0, 0]} c="#78716c" ro={0.92} />
      <MBlock p={[-1.0, 1.18, 5.8]} s={[2.7, 0.58, 4.6]} r={[0.14, 0, 0]} c="#78716c" ro={0.92} />
      <MBlock p={[2.8, 1.44, 6.4]} s={[6.2, 0.22, 5.2]} c="#57534e" ro={0.9} />
      <MBlock p={[-12.1, 0.92, -0.4]} s={[2.5, 0.55, 6.8]} r={[-0.18, 0, 0]} c="#78716c" ro={0.92} />
      <group position={[-4.5, 0, -13.6]}>
        <MBlock p={[-5.2, 0.9, 0.2]} s={[7.4, 1.8, 2.2]} c="#7c3a1d" ro={0.95} />
        <MBlock p={[1.6, 1.05, 0.1]} s={[8.2, 2.1, 2.4]} c="#57534e" ro={0.93} />
        <MBlock p={[8.8, 0.9, 0.2]} s={[6.8, 1.8, 2.1]} c="#8c4223" ro={0.95} />
        <MBlock p={[-4.8, 2.35, -0.35]} s={[6.4, 1.6, 1.8]} c="#9e4422" ro={0.94} />
        <MBlock p={[1.8, 2.7, -0.45]} s={[7.2, 1.9, 1.9]} c="#6b5c52" ro={0.93} />
        <MBlock p={[8.4, 2.3, -0.35]} s={[5.8, 1.5, 1.7]} c="#9c4221" ro={0.94} />
        <mesh position={[-5.0, 4.4, -0.75]} scale={[6.6, 4.6, 2.4]} geometry={CONE_GEO} castShadow receiveShadow><meshStandardMaterial color="#8c4223" roughness={0.94} flatShading /></mesh>
        <mesh position={[1.5, 5.2, -0.9]} scale={[7.6, 5.8, 2.6]} geometry={CONE_GEO} castShadow receiveShadow><meshStandardMaterial color="#57534e" roughness={0.93} flatShading /></mesh>
        <mesh position={[8.3, 4.3, -0.7]} scale={[6.2, 4.4, 2.3]} geometry={CONE_GEO} castShadow receiveShadow><meshStandardMaterial color="#7c3f1d" roughness={0.94} flatShading /></mesh>
        <mesh position={[-4.6, 1.55, 1.32]} scale={[2.6, 0.36, 0.18]} geometry={BOX_GEO}>
          <meshStandardMaterial color="#fbbf24" metalness={0.88} roughness={0.22} emissive="#b45309" emissiveIntensity={isNight ? 0.65 : 0.18} />
        </mesh>
        <mesh position={[1.6, 1.85, 1.34]} scale={[3.8, 0.48, 0.22]} geometry={BOX_GEO}>
          <meshStandardMaterial color="#f59e0b" metalness={0.88} roughness={0.22} emissive="#d97706" emissiveIntensity={isNight ? 0.72 : 0.2} />
        </mesh>
        <mesh position={[8.1, 1.45, 1.28]} scale={[2.4, 0.34, 0.18]} geometry={BOX_GEO}>
          <meshStandardMaterial color="#fbbf24" metalness={0.86} roughness={0.24} emissive="#b45309" emissiveIntensity={isNight ? 0.6 : 0.16} />
        </mesh>
        {[
          [-7.6, 4.1, -0.7, 2.2, 1.5, "#1e6036"],
          [-4.8, 5.5, -0.85, 2.6, 1.8, "#26733f"],
          [-1.5, 4.8, -0.75, 2.4, 1.7, "#1a542f"],
          [1.6, 6.4, -0.95, 2.9, 2.0, "#2b7d44"],
          [4.9, 5.1, -0.8, 2.5, 1.7, "#1e6036"],
          [8.2, 5.3, -0.75, 2.4, 1.6, "#26733f"],
          [10.8, 3.9, -0.65, 2.0, 1.4, "#1a542f"],
        ].map(([cx, cy, cz, cr, ch, col], ci) => (
          <mesh key={`obuasi_ridge_canopy_${ci}`} position={[cx, cy, cz]} scale={[cr, ch, cr * 0.72]} geometry={CONE_GEO} castShadow> <meshStandardMaterial color={col} roughness={0.88} flatShading /> </mesh>
        ))}
        <MBlock p={[1.6, 0.22, 1.65]} s={[17.6, 0.36, 0.42]} c="#a16207" ro={0.95} />
      </group>
      {oreStockpiles.map((sp, i) => (
        <group key={`stock_${i}`} position={sp.p}>
          <mesh scale={sp.s} geometry={CONE_GEO} castShadow receiveShadow><meshStandardMaterial color={sp.c} roughness={0.95} /></mesh>
          {sp.gold && (
            <mesh position={[0.25, sp.s[1] * 0.12, 0.35]} scale={[0.55, 0.45, 0.55]} geometry={CONE_GEO}>
              <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.28} emissive="#b45309" emissiveIntensity={isNight ? 0.5 : 0.12} />
            </mesh>
          )}
        </group>
      ))}
      <group position={[-6.8, 0.14, -4.4]}>
        {[-1.2, 0, 1.2].map((cx, ci) => (
          <group key={ci} position={[cx, 0.34, 0]}><MBlock p={[0, 0, 0]} s={[0.68, 0.58, 3.1]} c="#18181b" m={0.5} ro={0.7} /><MBlock p={[0, 0.16, 0]} s={[0.74, 0.24, 2.7]} c="#eab308" m={0.4} ro={0.5} /></group>
        ))}
        <MBlock p={[0, 0.86, 0]} s={[3.2, 0.48, 3.2]} c="#334155" m={0.6} ro={0.48} />
        <mesh position={[0, 1.24, 0]} scale={[1.35, 0.34, 1.35]} geometry={CYL_GEO}><meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} /></mesh>
        <group ref={baggerTurretRef} position={[0, 1.48, 0]}>
          <MBlock p={[0, 0.52, -0.4]} s={[2.6, 1.05, 3.6]} c="#eab308" m={0.35} ro={0.48} />
          <MBlock p={[0, 1.15, -0.9]} s={[2.2, 0.42, 2.2]} c="#dc2626" m={0.35} ro={0.5} />
          <mesh position={[1.32, 0.46, -0.4]} scale={[0.04, 0.42, 3.2]} geometry={BOX_GEO}><meshStandardMaterial map={hazardTex} roughness={0.5} /></mesh>
          <mesh position={[-1.32, 0.46, -0.4]} scale={[0.04, 0.42, 3.2]} geometry={BOX_GEO}><meshStandardMaterial map={hazardTex} roughness={0.5} /></mesh>
          <MBlock p={[-0.78, 2.65, 0.1]} s={[0.24, 3.8, 0.24]} r={[0, 0, -0.14]} c="#facc15" m={0.5} ro={0.4} />
          <MBlock p={[0.78, 2.65, 0.1]} s={[0.24, 3.8, 0.24]} r={[0, 0, 0.14]} c="#facc15" m={0.5} ro={0.4} />
          <MBlock p={[0, 4.48, 0.1]} s={[1.1, 0.32, 0.52]} c="#dc2626" m={0.45} ro={0.45} />
          <mesh position={[0, 4.82, 0.1]} scale={[0.22, 0.22, 0.22]} geometry={SPHERE_GEO}>
            <meshStandardMaterial ref={(el) => { beaconRefs.current[0] = el; }} color="#ef4444" emissive="#ef4444" emissiveIntensity={2.5} />
          </mesh>
          <MBlock p={[0, 1.35, -3.6]} s={[1.35, 0.65, 3.8]} r={[0.16, 0, 0]} c="#475569" m={0.6} ro={0.45} />
          <MBlock p={[0, 1.48, -5.65]} s={[2.4, 1.35, 1.35]} c="#cbd5e1" m={0.2} ro={0.8} />
          <MBlock p={[0, 2.24, -5.65]} s={[2.45, 0.22, 1.4]} c="#eab308" m={0.35} ro={0.5} />
          <MBlock p={[-0.45, 3.1, -2.8]} s={[0.07, 0.07, 6.2]} r={[-0.48, 0, 0]} c="#94a3b8" m={0.8} ro={0.3} />
          <MBlock p={[0.45, 3.1, -2.8]} s={[0.07, 0.07, 6.2]} r={[-0.48, 0, 0]} c="#94a3b8" m={0.8} ro={0.3} />
          <MBlock p={[0, 1.45, 3.6]} s={[1.25, 0.72, 6.2]} r={[-0.18, 0, 0]} c="#eab308" m={0.5} ro={0.45} />
          <MBlock p={[-0.58, 1.85, 3.6]} s={[0.16, 0.16, 6.3]} r={[-0.18, 0, 0]} c="#1e293b" m={0.7} ro={0.35} />
          <MBlock p={[0.58, 1.85, 3.6]} s={[0.16, 0.16, 6.3]} r={[-0.18, 0, 0]} c="#1e293b" m={0.7} ro={0.35} />
          <MBlock p={[-0.45, 3.25, 3.3]} s={[0.07, 0.07, 6.8]} r={[0.36, 0, 0]} c="#94a3b8" m={0.8} ro={0.3} />
          <MBlock p={[0.45, 3.25, 3.3]} s={[0.07, 0.07, 6.8]} r={[0.36, 0, 0]} c="#94a3b8" m={0.8} ro={0.3} />
          <MBlock p={[1.15, 1.82, 2.2]} s={[0.92, 0.84, 1.25]} c="#1e293b" m={0.5} ro={0.4} />
          <MBlock p={[1.15, 1.88, 2.84]} s={[0.78, 0.46, 0.06]} c={isNight ? "#fef08a" : "#38bdf8"} em={isNight ? "#f59e0b" : "#0284c7"} emI={isNight ? 1.8 : 0.25} />
          <group position={[0, 2.02, 6.85]} rotation={[0, Math.PI / 2, 0]}>
            <group ref={baggerWheelRef}>
              <mesh geometry={TORUS_GEO} scale={[1.45, 1.45, 1.45]}><meshStandardMaterial color="#facc15" metalness={0.6} roughness={0.38} /></mesh>
              <mesh geometry={CYL_GEO} rotation={[Math.PI / 2, 0, 0]} scale={[0.42, 0.65, 0.42]}> <meshStandardMaterial color="#dc2626" metalness={0.55} roughness={0.4} /> </mesh>
              {[0, 1, 2, 3, 4, 5].map((si) => (<MBlock key={si} p={[0, 0, 0]} s={[0.14, 2.85, 0.16]} r={[0, 0, (si * Math.PI) / 6]} c="#334155" m={0.65} ro={0.4} />))}
              {Array.from({ length: 12 }, (_, bi) => {
                const a = (bi / 12) * Math.PI * 2;
                return (
                  <group key={bi} position={[Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0]} rotation={[0, 0, a]}>
                    <MBlock p={[0, 0, 0]} s={[0.42, 0.36, 0.56]} c={bi % 2 === 0 ? "#18181b" : "#dc2626"} m={0.6} ro={0.45} />
                    <MBlock p={[0.16, 0.14, 0]} s={[0.18, 0.14, 0.44]} c="#fbbf24" m={0.8} ro={0.25} />
                  </group>
                );
              })}
            </group>
            <mesh ref={baggerDustRef} position={[1.3, -0.5, 0]} geometry={SPHERE_GEO}><meshStandardMaterial color="#d97706" transparent opacity={0.32} roughness={1} depthWrite={false} /></mesh>
          </group>
        </group>
      </group>
      <group position={[-11.8, 2.72, -10.4]} rotation={[0, 0.55, 0]}>
        <MBlock p={[0, 0.32, 0]} s={[1.45, 0.48, 2.4]} c="#1e293b" m={0.55} ro={0.5} />
        <MBlock p={[0, 0.85, -0.35]} s={[1.28, 0.72, 1.5]} c="#eab308" m={0.38} ro={0.48} />
        <MBlock p={[0, 0.92, 0.65]} s={[0.92, 0.82, 0.72]} c="#dc2626" m={0.4} ro={0.45} />
        <MBlock p={[-0.36, 2.95, 0.92]} s={[0.14, 4.8, 0.14]} c="#facc15" m={0.55} ro={0.4} />
        <MBlock p={[0.36, 2.95, 0.92]} s={[0.14, 4.8, 0.14]} c="#facc15" m={0.55} ro={0.4} />
        <MBlock p={[0, 5.32, 0.92]} s={[0.92, 0.22, 0.32]} c="#dc2626" m={0.5} ro={0.45} />
        <group ref={drillBitRef} position={[0, 2.35, 0.92]}>
          <mesh scale={[0.11, 4.5, 0.11]} geometry={CYL_LOW_GEO}><meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.22} /></mesh>
          <MBlock p={[0, -1.6, 0]} s={[0.36, 0.22, 0.12]} c="#f59e0b" m={0.7} ro={0.3} />
          <MBlock p={[0, -1.0, 0]} s={[0.12, 0.22, 0.36]} c="#f59e0b" m={0.7} ro={0.3} />
        </group>
        <mesh position={[0, 5.56, 0.92]} scale={[0.16, 0.16, 0.16]} geometry={SPHERE_GEO}>
          <meshStandardMaterial ref={(el) => { beaconRefs.current[1] = el; }} color="#f59e0b" emissive="#f59e0b" emissiveIntensity={2.2} />
        </mesh>
      </group>
      <group position={[-0.4, 0.22, -7.8]}>
        <MBlock p={[-0.55, 0.24, 0]} s={[0.36, 0.42, 1.95]} c="#18181b" m={0.5} ro={0.7} />
        <MBlock p={[0.55, 0.24, 0]} s={[0.36, 0.42, 1.95]} c="#18181b" m={0.5} ro={0.7} />
        <group ref={shovelTurretRef} position={[0, 0.65, 0]}>
          <MBlock p={[0, 0.36, -0.25]} s={[1.35, 0.72, 1.65]} c="#eab308" m={0.38} ro={0.48} />
          <MBlock p={[0, 0.36, -1.12]} s={[1.38, 0.62, 0.32]} c="#dc2626" m={0.4} ro={0.5} />
          <MBlock p={[0.42, 0.56, 0.42]} s={[0.52, 0.62, 0.62]} c="#0f172a" m={0.5} ro={0.35} />
          <group ref={shovelArmRef} position={[-0.18, 0.55, 0.55]}>
            <MBlock p={[0, 0.85, 0.95]} s={[0.30, 0.34, 2.3]} r={[-0.65, 0, 0]} c="#facc15" m={0.5} ro={0.4} />
            <MBlock p={[0, 1.05, 2.35]} s={[0.24, 1.65, 0.26]} r={[0.35, 0, 0]} c="#eab308" m={0.5} ro={0.4} />
            <MBlock p={[0, 0.22, 2.75]} s={[0.78, 0.62, 0.72]} c="#1e293b" m={0.7} ro={0.4} />
          </group>
        </group>
      </group>
      <group position={[3.6, 1.54, 3.2]}>
        <MBlock p={[0, 0.85, 0]} s={[3.2, 1.7, 3.0]} c="#334155" m={0.55} ro={0.55} />
        <MBlock p={[0, 1.95, 0]} s={[2.6, 0.55, 2.4]} c="#eab308" m={0.45} ro={0.48} />
        <MBlock p={[0, 1.98, 0]} s={[1.9, 0.62, 1.7]} c="#1c1917" ro={0.95} />
        <MBlock p={[0, 2.55, -0.75]} s={[2.4, 0.85, 1.1]} c="#dc2626" m={0.4} ro={0.5} />
      </group>
      <group position={[7.4, 0.12, -2.2]}>
        <MBlock p={[0, 2.6, 0]} s={[2.2, 5.2, 2.2]} c="#334155" m={0.55} ro={0.5} />
        <MBlock p={[0, 5.35, 0]} s={[2.5, 0.42, 2.5]} c="#dc2626" m={0.4} ro={0.48} />
        <MBlock p={[0, 2.6, 1.14]} s={[1.8, 0.42, 0.08]} c="#facc15" m={0.4} ro={0.45} />
      </group>
      <group position={[5.5, 3.35, 0.4]} rotation={[0.31, -0.63, 0]}>
        <MBlock p={[0, 0, 0]} s={[1.05, 0.42, 6.9]} c="#475569" m={0.6} ro={0.48} />
        <MBlock p={[0, 0.28, 0]} s={[0.88, 0.14, 6.8]} c="#18181b" ro={0.85} />
        <MBlock p={[-0.52, 0.45, 0]} s={[0.08, 0.55, 6.8]} c="#eab308" m={0.5} ro={0.45} />
        <MBlock p={[0.52, 0.45, 0]} s={[0.08, 0.55, 6.8]} c="#eab308" m={0.5} ro={0.45} />
      </group>
      <MBlock p={[5.5, 1.65, 0.4]} s={[0.26, 3.3, 0.26]} c="#64748b" m={0.65} ro={0.45} />
      <group position={[9.5, 5.30, -4.0]} rotation={[-0.28, 0.86, 0]}>
        <MBlock p={[0, 0, 0]} s={[1.05, 0.42, 5.9]} c="#475569" m={0.6} ro={0.48} />
        <MBlock p={[0, 0.28, 0]} s={[0.88, 0.14, 5.8]} c="#18181b" ro={0.85} />
        <MBlock p={[-0.52, 0.45, 0]} s={[0.08, 0.55, 5.8]} c="#dc2626" m={0.5} ro={0.45} />
        <MBlock p={[0.52, 0.45, 0]} s={[0.08, 0.55, 5.8]} c="#dc2626" m={0.5} ro={0.45} />
      </group>
      <MBlock p={[9.5, 2.55, -4.0]} s={[0.26, 5.1, 0.26]} c="#64748b" m={0.65} ro={0.45} />
      {conveyorSlots.map((idx) => (
        <mesh key={`ore_chunk_${idx}`} ref={(el) => { oreChunkRefs.current[idx] = el; }} scale={[0.38, 0.26, 0.38]} geometry={SPHERE_GEO} >
          <meshStandardMaterial
            color={idx % 2 === 0 ? "#f59e0b" : "#92400e"}
            metalness={idx % 2 === 0 ? 0.85 : 0.35}
            roughness={idx % 2 === 0 ? 0.25 : 0.8}
            emissive={idx % 2 === 0 ? "#d97706" : "#000000"}
            emissiveIntensity={isNight ? 0.65 : 0.15}
          />
        </mesh>
      ))}
      <group position={[11.4, 0.12, -8.2]}>
        <MBlock p={[0, 2.85, 0]} s={[8.4, 5.7, 7.6]} c="#1e293b" m={0.55} ro={0.52} />
        <MBlock p={[0, 5.95, -1.6]} s={[8.6, 0.62, 2.4]} c="#334155" m={0.5} ro={0.48} />
        <MBlock p={[0, 5.95, 1.6]} s={[8.6, 0.62, 2.4]} c="#334155" m={0.5} ro={0.48} />
        <MBlock p={[0, 5.35, 3.85]} s={[8.5, 0.45, 0.12]} c="#dc2626" m={0.4} ro={0.45} />
        <MBlock p={[-4.25, 5.35, 0]} s={[0.12, 0.45, 7.7]} c="#dc2626" m={0.4} ro={0.45} />
        <mesh position={[-4.24, 1.65, 0.8]} scale={[0.10, 1.25, 4.4]} geometry={BOX_GEO}><meshStandardMaterial ref={furnaceGlowRef} color="#fbbf24" emissive="#f97316" emissiveIntensity={isNight ? 2.6 : 1.1} /></mesh>
        <MBlock p={[0, 1.65, 3.84]} s={[4.6, 1.15, 0.08]} c="#fbbf24" em="#f97316" emI={isNight ? 2.4 : 0.9} />
        <group position={[0, 4.15, 3.94]}>
          <mesh scale={[7.2, 2.15, 0.14]} geometry={BOX_GEO}><meshStandardMaterial map={oamSignTex} emissiveMap={oamSignTex} emissive="#ffffff" emissiveIntensity={isNight ? 0.95 : 0.22} roughness={0.35} /></mesh>
        </group>
        <group position={[-4.34, 4.15, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh scale={[6.8, 2.05, 0.14]} geometry={BOX_GEO}><meshStandardMaterial map={oamSignTex} emissiveMap={oamSignTex} emissive="#ffffff" emissiveIntensity={isNight ? 0.95 : 0.22} roughness={0.35} /></mesh>
        </group>
        {[[0, 4.8, -0.4], [1.6, 4.8, -0.4], [3.2, 4.5, -0.4],].map(([sx, sy, sz], si) => (
          <group key={`stack_${si}`} position={[sx, sy, sz]}>
            <mesh scale={[0.56, 9.6 - si * 0.6, 0.56]} geometry={CYL_GEO} castShadow> <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.5} /> </mesh>
            <mesh position={[0, 3.1 - si * 0.25, 0]} scale={[0.59, 0.85, 0.59]} geometry={CYL_GEO}> <meshStandardMaterial color="#dc2626" roughness={0.45} /> </mesh>
            <mesh position={[0, 2.25 - si * 0.25, 0]} scale={[0.59, 0.85, 0.59]} geometry={CYL_GEO}> <meshStandardMaterial color="#f8fafc" roughness={0.45} /> </mesh>
            <mesh position={[0, 1.4 - si * 0.25, 0]} scale={[0.59, 0.85, 0.59]} geometry={CYL_GEO}> <meshStandardMaterial color="#dc2626" roughness={0.45} /> </mesh>
            <mesh position={[0, 4.95 - si * 0.3, 0]} scale={[0.18, 0.18, 0.18]} geometry={SPHERE_GEO}>
              <meshStandardMaterial ref={(el) => { beaconRefs.current[2 + si] = el; }} color="#ef4444" emissive="#ef4444" emissiveIntensity={2.8} />
            </mesh>
          </group>
        ))}
        {[-2.2, 0.6].map((ox, oi) => (
          <group key={`silo_${oi}`} position={[ox, 2.8, -5.2]}>
            <mesh scale={[1.25, 5.4, 1.25]} geometry={CYL_GEO} castShadow><meshStandardMaterial color="#cbd5e1" metalness={0.45} roughness={0.45} /></mesh>
            <mesh position={[0, 2.85, 0]} scale={[1.32, 0.65, 1.32]} geometry={CONE_GEO}><meshStandardMaterial color="#dc2626" metalness={0.4} roughness={0.45} /></mesh>
            <mesh position={[0, 1.1, 0]} scale={[1.28, 0.45, 1.28]} geometry={CYL_GEO}><meshStandardMaterial color="#eab308" roughness={0.45} /></mesh>
          </group>
        ))}
      </group>
      {smokeSlots.map((_, idx) => (
        <mesh key={`smoke_${idx}`} ref={(el) => { smokePuffRefs.current[idx] = el; }} geometry={SPHERE_GEO} >
          <meshStandardMaterial color={isNight ? "#64748b" : "#cbd5e1"} transparent opacity={0.34} roughness={1} depthWrite={false} />
        </mesh>
      ))}
      {[[13.4, 0.12, -1.6], [13.4, 0.12, 1.4], [10.2, 0.12, -1.6], [10.2, 0.12, 1.4],].map(([fx, fy, fz], fi) => (
        <group key={`jc3_sphere_${fi}`} position={[fx, fy, fz]}>
          {[0, 1, 2, 3].map((li) => {const a = (li / 4) * Math.PI * 2 + Math.PI / 4; return (<MBlock key={li} p={[Math.cos(a) * 0.85, 0.85, Math.sin(a) * 0.85]} s={[0.16, 1.7, 0.16]} c="#334155" m={0.65} ro={0.45} />);})}
          <mesh position={[0, 1.78, 0]} scale={[1.18, 1.18, 1.18]} geometry={SPHERE_GEO} castShadow><meshStandardMaterial map={sphereTex} metalness={0.35} roughness={0.35} /></mesh>
          <mesh position={[0, 1.78, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.28, 1.28, 1.28]} geometry={RING_GEO}>
            <meshStandardMaterial color="#475569" side={THREE.DoubleSide} metalness={0.6} roughness={0.45} />
          </mesh>
          <mesh position={[0, 3.05, 0]} scale={[0.26, 0.28, 0.26]} geometry={CYL_LOW_GEO}><meshStandardMaterial color="#dc2626" metalness={0.5} roughness={0.4} /></mesh>
        </group>
      ))}
      <MBlock p={[11.8, 2.95, -1.6]} s={[3.6, 0.18, 0.18]} c="#facc15" m={0.55} ro={0.4} />
      <MBlock p={[11.8, 2.95, 1.4]} s={[3.6, 0.18, 0.18]} c="#facc15" m={0.55} ro={0.4} />
      <MBlock p={[11.8, 2.95, -2.8]} s={[0.20, 0.20, 5.4]} c="#dc2626" m={0.55} ro={0.4} />
      <MBlock p={[9.4, 0.14, 6.2]} s={[0.22, 0.12, 10.6]} c="#18181b" m={0.8} ro={0.35} />
      <MBlock p={[15.0, 0.14, 6.2]} s={[0.22, 0.12, 10.6]} c="#18181b" m={0.8} ro={0.35} />
      {[[11.0, 0.56, 3.8, "#b91c1c"], [13.4, 0.56, 3.8, "#ca8a04"], [11.0, 0.56, 7.6, "#1d4ed8"], [11.0, 1.44, 7.6, "#eab308"], [13.4, 0.56, 7.6, "#15803d"],].map(([cx, cy, cz, col], ci) => (<MBlock key={`cont_${ci}`} p={[cx, cy, cz]} s={[1.65, 0.86, 2.6]} c={col} m={0.4} ro={0.55} />))}
      <group ref={gantryBridgeRef} position={[12.2, 0.16, 5.4]}>
        <MBlock p={[-2.8, 2.25, -0.6]} s={[0.32, 4.5, 0.32]} c="#eab308" m={0.5} ro={0.42} />
        <MBlock p={[-2.8, 2.25, 0.6]} s={[0.32, 4.5, 0.32]} c="#eab308" m={0.5} ro={0.42} />
        <MBlock p={[2.8, 2.25, -0.6]} s={[0.32, 4.5, 0.32]} c="#eab308" m={0.5} ro={0.42} />
        <MBlock p={[2.8, 2.25, 0.6]} s={[0.32, 4.5, 0.32]} c="#eab308" m={0.5} ro={0.42} />
        <MBlock p={[-2.8, 0.22, 0]} s={[0.56, 0.44, 2.2]} c="#18181b" m={0.6} ro={0.5} />
        <MBlock p={[2.8, 0.22, 0]} s={[0.56, 0.44, 2.2]} c="#18181b" m={0.6} ro={0.5} />
        <MBlock p={[0, 4.58, 0]} s={[6.6, 0.58, 1.55]} c="#facc15" m={0.45} ro={0.42} />
        <MBlock p={[0, 4.92, 0]} s={[6.65, 0.14, 1.58]} c="#dc2626" m={0.4} ro={0.45} />
        <MBlock p={[0.3, 4.12, 0]} s={[1.1, 0.42, 1.1]} c="#1e293b" m={0.6} ro={0.4} />
        <MBlock p={[0.05, 3.25, 0]} s={[0.06, 1.55, 0.06]} c="#cbd5e1" m={0.8} ro={0.3} />
        <MBlock p={[0.55, 3.25, 0]} s={[0.06, 1.55, 0.06]} c="#cbd5e1" m={0.8} ro={0.3} />
        <MBlock p={[0.3, 2.45, 0]} s={[1.4, 0.22, 2.1]} c="#eab308" m={0.5} ro={0.45} />
      </group>
      <group position={[5.6, 0.12, -12.6]}>
        <MBlock p={[0, 3.2, 0]} s={[0.85, 6.4, 0.85]} c="#475569" m={0.65} ro={0.45} />
        <MBlock p={[0, 6.55, 0]} s={[1.75, 0.35, 1.75]} c="#dc2626" m={0.45} ro={0.45} />
        <group ref={radarDishRef} position={[0, 7.35, 0]}>
          <mesh rotation={[0.45, 0, 0]} scale={[1.25, 0.32, 1.25]} geometry={CONE_GEO}><meshStandardMaterial color="#f8fafc" metalness={0.45} roughness={0.35} /></mesh>
          <MBlock p={[0, 0.35, 0.42]} s={[0.14, 0.65, 0.14]} c="#dc2626" m={0.6} ro={0.4} />
        </group>
        <mesh position={[0, 8.2, 0]} scale={[0.18, 0.18, 0.18]} geometry={SPHERE_GEO}>
          <meshStandardMaterial ref={(el) => { beaconRefs.current[5] = el; }} color="#ef4444" emissive="#ef4444" emissiveIntensity={3.0} />
        </mesh>
      </group>
      <group position={[-4.2, 0.10, 13.8]}>
        <MBlock p={[-3.8, 2.15, 0]} s={[0.55, 4.3, 0.55]} c="#1e293b" m={0.6} ro={0.45} />
        <MBlock p={[3.8, 2.15, 0]} s={[0.55, 4.3, 0.55]} c="#1e293b" m={0.6} ro={0.45} />
        <mesh position={[0, 3.85, 0]} scale={[8.4, 1.35, 0.28]} geometry={BOX_GEO}>
          <meshStandardMaterial map={gateSignTex} emissiveMap={gateSignTex} emissive="#ffffff" emissiveIntensity={isNight ? 0.95 : 0.22} roughness={0.35} />
        </mesh>
        <MBlock p={[-5.1, 0.85, 0]} s={[1.65, 1.7, 1.45]} c="#e2e8f0" m={0.2} ro={0.6} />
        <MBlock p={[-5.1, 1.78, 0]} s={[1.9, 0.22, 1.7]} c="#dc2626" m={0.35} ro={0.5} />
        <MBlock p={[-5.1, 1.05, 0.74]} s={[1.1, 0.55, 0.05]} c={isNight ? "#fef08a" : "#38bdf8"} em={isNight ? "#f59e0b" : null} emI={1.2} />
        <MBlock p={[-2.1, 0.65, 0.2]} s={[2.6, 0.12, 0.12]} c="#dc2626" m={0.4} ro={0.45} />
        <MBlock p={[2.1, 0.65, 0.2]} s={[2.6, 0.12, 0.12]} c="#f8fafc" m={0.4} ro={0.45} />
      </group>
      {[0, 1, 2, 3].map((ti) => (<group key={`haul_truck_${ti}`} ref={(el) => { truckRefs.current[ti] = el; }} position={HAUL_LOOP_POINTS[ti * 3]} > <QuarryHaulTruck isNight={isNight} /> </group>))}
      {floodlightTowers.map((fl, fi) => (
        <group key={`fl_${fi}`} position={fl.p} rotation={[0, fl.rotY, 0]}>
          <MBlock p={[0, 0.28, 0]} s={[0.85, 0.56, 0.85]} c="#334155" m={0.5} ro={0.5} />
          <MBlock p={[0, 3.4, 0]} s={[0.20, 6.2, 0.20]} c="#94a3b8" m={0.7} ro={0.35} />
          <MBlock p={[0, 6.55, 0.16]} s={[1.35, 0.42, 0.22]} c="#1e293b" m={0.6} ro={0.4} />
          <MBlock p={[0, 6.55, 0.29]} s={[1.18, 0.28, 0.06]} c="#f8fafc" em="#fef9c3" emI={isNight ? 4.2 : 0.35} />
        </group>
      ))}
      {isNight && !useGraphicsStore.getState().lowGraphics && (
        <>
          <pointLight position={[-6.0, 5.2, -4.0]} color="#fde68a" intensity={18} distance={26} decay={2} />
          <pointLight position={[10.5, 4.8, -6.5]} color="#fb923c" intensity={16} distance={24} decay={2} />
        </>
      )}
      </group>
    </group>
  );
});
export default ObuasiApexMine;
