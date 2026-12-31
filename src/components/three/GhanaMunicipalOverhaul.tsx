import React, { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { canvasToSafeDataTexture } from "./pixel";
import { POLYFORK_MODELS, PolyforkModel } from "./polyforkAssets";
function createSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  textHex = "#ffffff"
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, canvas.width, 14);
  ctx.fillRect(0, canvas.height - 14, canvas.width, 14);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 20, canvas.width - 20, canvas.height - 40);
  ctx.fillStyle = textHex;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 42px system-ui, -apple-system, sans-serif";
  ctx.fillText(title, canvas.width / 2, subtitle ? 58 : 72);
  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = "700 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(subtitle, canvas.width / 2, 102);
  }
  return canvasToSafeDataTexture(canvas, { isLinear: false });
}
const SHARED_BOX = new THREE.BoxGeometry(1, 1, 1);
const SHARED_CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const SHARED_CONE = new THREE.ConeGeometry(0.65, 1, 8);
const SHARED_SPHERE = new THREE.SphereGeometry(0.5, 10, 8);
const _matCache = new Map<string, THREE.MeshStandardMaterial>();
function getStdMat(
  color: string,
  roughness = 0.72,
  metalness = 0.08,
  emissive = "#000000",
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}|${emissive}|${emissiveIntensity}`;
  let m = _matCache.get(key);
  if (!m) {m = new THREE.MeshStandardMaterial({color, roughness, metalness, emissive, emissiveIntensity,}); _matCache.set(key, m);}
  return m;
}
interface PartProps {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  r?: [number, number, number];
  rough?: number;
  metal?: number;
  emissive?: string;
  emissiveIntensity?: number;
  shape?: "box" | "cyl" | "cone" | "sphere";
}
function Part({p, s, c, r, rough = 0.72, metal = 0.08, emissive = "#000000", emissiveIntensity = 0, shape = "box",}: PartProps) {
  const geo = shape === "cyl" ? SHARED_CYL : shape === "cone" ? SHARED_CONE : shape === "sphere" ? SHARED_SPHERE : SHARED_BOX;
  const mat = getStdMat(c, rough, metal, emissive, emissiveIntensity);
  return <mesh position={p} scale={s} rotation={r} geometry={geo} material={mat} castShadow={false} receiveShadow={false} />;
}
const ParkedGhanaTaxi = memo(function ParkedGhanaTaxi({position, rotY = 0, bodyColor = "#e2e8f0", isNight = false,}: {position: [number, number, number]; rotY?: number; bodyColor?: string; isNight?: boolean;}) {
  const taxiFallback = (
    <>
      <Part p={[0, 0.24, 0]} s={[0.46, 0.22, 0.96]} c={bodyColor} rough={0.35} metal={0.22} />
      <Part p={[0, 0.23, 0.36]} s={[0.48, 0.21, 0.28]} c="#facc15" rough={0.38} metal={0.18} />
      <Part p={[0, 0.42, -0.02]} s={[0.40, 0.18, 0.50]} c={bodyColor} rough={0.35} metal={0.2} />
    </>
  );
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <PolyforkModel id={POLYFORK_MODELS.taxi} fitLength={1.06} tint={bodyColor} nightGlow={isNight ? 0.14 : 0} fallback={taxiFallback} />
      {isNight && (<Part p={[0, 0.25, 0.52]} s={[0.34, 0.07, 0.04]} c="#fffbeb" emissive="#fef08a" emissiveIntensity={1.5} />)}
    </group>
  );
});
const ParkedStationBus = memo(function ParkedStationBus({position, rotY = 0, kind = "trotro", primary = "#f8fafc", stripe = "#2563eb", isNight = false,}: {position: [number, number, number]; rotY?: number; kind?: "trotro" | "coach"; primary?: string; stripe?: string; isNight?: boolean;}) {
  const isCoach = kind === "coach";
  const w = isCoach ? 0.68 : 0.56;
  const h = isCoach ? 0.72 : 0.52;
  const l = isCoach ? 1.92 : 1.24;
  const busFallback = (
    <>
      <Part p={[0, 0.16 + h * 0.5, 0]} s={[w, h, l]} c={primary} rough={0.42} metal={0.18} />
      <Part p={[0, 0.16 + h * 0.34, 0]} s={[w + 0.02, h * 0.22, l + 0.01]} c={stripe} rough={0.4} metal={0.15} />
    </>
  );
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <PolyforkModel id={isCoach ? POLYFORK_MODELS.bus : POLYFORK_MODELS.minibus} fitLength={l} tint={primary} nightGlow={isNight ? 0.15 : 0} fallback={busFallback} />
      {isNight && (<Part p={[0, 0.28, l * 0.5 + 0.01]} s={[w * 0.72, 0.09, 0.04]} c="#fffbeb" emissive="#fde047" emissiveIntensity={1.6} />)}
    </group>
  );
});
const MARKET_UMBRELLA_COLORS = ["#dc2626", "#eab308", "#16a34a", "#ea580c", "#2563eb", "#9333ea", "#0d9488", "#e11d48",];
export const MakolaGrandMarketComplex = memo(function MakolaGrandMarketComplex({x = -79.0, z = -4.9, isNight = false,}: {x?: number; z?: number; isNight?: boolean;}) {
  const signTex = useMemo(() => createSignTexture("MAKOLA GRAND MARKET", "CENTRAL WHOLESALE & TEXTILES", "#7f1d1d", "#facc15", "#ffffff"), []);
  useEffect(() => {return () => {signTex?.dispose();};}, [signTex]);
  const stalls = useMemo(() => {
    const out: Array<{ x: number; z: number; color: string; crateColor: string; idx: number }> = [];
    const xs = [-5.6, -4.0, -2.4, -0.8, 0.8, 2.4, 4.0, 5.6];
    const zs = [-3.6, -1.8, 0.4, 2.2, 4.0];
    let idx = 0;
    for (let zi = 0; zi < zs.length; zi++) {
      for (let xi = 0; xi < xs.length; xi++) {
        if (Math.abs(xs[xi]) < 1.1 && zs[zi] > -0.2 && zs[zi] < 4.5) continue;
        if (zs[zi] < -1.2 && Math.abs(xs[xi]) < 5.0) continue;
        out.push({x: xs[xi], z: zs[zi], color: MARKET_UMBRELLA_COLORS[idx % MARKET_UMBRELLA_COLORS.length], crateColor: idx % 3 === 0 ? "#a16207" : idx % 3 === 1 ? "#b45309" : "#15803d", idx,});
        idx++;
      }
    }
    return out;
  }, []);
  const umbrellaTopRef = useRef<THREE.InstancedMesh>(null);
  const umbrellaPoleRef = useRef<THREE.InstancedMesh>(null);
  const stallTableRef = useRef<THREE.InstancedMesh>(null);
  const crateRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const col = new THREE.Color();
    stalls.forEach((st, i) => {
      if (umbrellaTopRef.current) {
        m.compose(pos.set(st.x, 1.38, st.z), q, scl.set(1.22, 0.34, 1.22));
        umbrellaTopRef.current.setMatrixAt(i, m);
        umbrellaTopRef.current.setColorAt(i, col.set(st.color));
      }
      if (umbrellaPoleRef.current) {m.compose(pos.set(st.x, 0.72, st.z), q, scl.set(0.06, 1.32, 0.06)); umbrellaPoleRef.current.setMatrixAt(i, m);}
      if (stallTableRef.current) {m.compose(pos.set(st.x, 0.36, st.z), q, scl.set(1.06, 0.36, 0.76)); stallTableRef.current.setMatrixAt(i, m);}
      if (crateRef.current) {
        m.compose(pos.set(st.x + 0.22, 0.64, st.z - 0.06), q, scl.set(0.42, 0.24, 0.38));
        crateRef.current.setMatrixAt(i, m);
        crateRef.current.setColorAt(i, col.set(st.crateColor));
      }
    });
    if (umbrellaTopRef.current) {umbrellaTopRef.current.instanceMatrix.needsUpdate = true; if (umbrellaTopRef.current.instanceColor) umbrellaTopRef.current.instanceColor.needsUpdate = true;}
    if (umbrellaPoleRef.current) umbrellaPoleRef.current.instanceMatrix.needsUpdate = true;
    if (stallTableRef.current) stallTableRef.current.instanceMatrix.needsUpdate = true;
    if (crateRef.current) {crateRef.current.instanceMatrix.needsUpdate = true; if (crateRef.current.instanceColor) crateRef.current.instanceColor.needsUpdate = true;}
  }, [stalls]);
  const count = stalls.length;
  return (
    <group position={[x, 0, z]} name="makola_grand_market">
      <Part p={[0, 0.04, 0]} s={[14.6, 0.08, 12.2]} c="#78716c" rough={0.92} />
      <Part p={[0, 0.085, 0]} s={[14.0, 0.03, 11.6]} c="#a8a29e" rough={0.88} />
      <Part p={[0, 0.105, 1.4]} s={[2.1, 0.02, 8.8]} c="#d6d3d1" rough={0.85} />
      <Part p={[0, 0.105, 0.3]} s={[13.6, 0.02, 1.5]} c="#d6d3d1" rough={0.85} />
      <Part p={[-7.15, 0.42, -3.1]} s={[0.24, 0.72, 5.6]} c="#d97706" />
      <Part p={[-7.15, 0.42, 3.3]} s={[0.24, 0.72, 4.8]} c="#d97706" />
      <Part p={[7.15, 0.42, -3.1]} s={[0.24, 0.72, 5.6]} c="#d97706" />
      <Part p={[7.15, 0.42, 3.3]} s={[0.24, 0.72, 4.8]} c="#d97706" />
      <Part p={[-4.2, 0.42, -5.9]} s={[5.8, 0.72, 0.24]} c="#d97706" />
      <Part p={[4.2, 0.42, -5.9]} s={[5.8, 0.72, 0.24]} c="#d97706" />
      <Part p={[-1.95, 1.55, 5.75]} s={[0.48, 3.0, 0.52]} c="#991b1b" />
      <Part p={[1.95, 1.55, 5.75]} s={[0.48, 3.0, 0.52]} c="#991b1b" />
      <Part p={[0, 2.95, 5.75]} s={[4.6, 0.62, 0.56]} c="#7f1d1d" />
      <Part p={[0, 3.32, 5.75]} s={[4.9, 0.14, 0.66]} c="#facc15" metal={0.35} rough={0.35} />
      {signTex && (
        <mesh position={[0, 2.95, 6.06]}>
          <planeGeometry args={[4.2, 1.0]} />
          <meshStandardMaterial map={signTex} roughness={0.45} emissive={isNight ? "#fef08a" : "#000000"} emissiveMap={signTex} emissiveIntensity={isNight ? 0.65 : 0} />
        </mesh>
      )}
      <group position={[0, 0, -3.1]}>
        <Part p={[0, 1.35, 0]} s={[9.6, 2.5, 4.2]} c="#fef3c7" rough={0.78} />
        {[-3.4, -1.7, 0, 1.7, 3.4].map((sx, si) => (
          <React.Fragment key={si}>
            <Part p={[sx, 0.68, 2.13]} s={[1.25, 1.05, 0.08]} c={isNight ? "#fde68a" : "#451a03"} emissive={isNight ? "#f59e0b" : "#000000"} emissiveIntensity={isNight ? 0.9 : 0} />
            <Part p={[sx, 1.32, 2.28]} s={[1.45, 0.12, 0.42]} c={si % 2 === 0 ? "#dc2626" : "#15803d"} />
            <Part p={[sx, 2.0, 2.13]} s={[1.0, 0.52, 0.08]} c={isNight ? "#fef08a" : "#1e293b"} emissive={isNight ? "#fbbf24" : "#000000"} emissiveIntensity={isNight ? 0.7 : 0} />
          </React.Fragment>
        ))}
        <Part p={[0, 2.75, 0]} s={[10.1, 0.24, 4.7]} c="#b91c1c" rough={0.62} metal={0.28} />
        <Part p={[0, 3.10, 0]} s={[8.6, 0.46, 2.8]} c="#991b1b" rough={0.58} metal={0.32} />
        <Part p={[0, 3.12, 1.42]} s={[8.2, 0.22, 0.06]} c="#fef08a" emissive={isNight ? "#fbbf24" : "#000000"} emissiveIntensity={isNight ? 1.2 : 0} />
        <Part p={[0, 3.45, 0]} s={[9.0, 0.18, 3.1]} c="#dc2626" rough={0.55} metal={0.35} />
      </group>
      {[-5.55, 5.55].map((wx, wi) => (
        <group key={wi} position={[wx, 0, -2.5]}>
          <Part p={[0, 1.05, 0]} s={[2.2, 1.9, 4.8]} c="#e7e5e4" rough={0.82} />
          <Part p={[0, 2.12, 0]} s={[2.6, 0.18, 5.2]} c={wi === 0 ? "#0369a1" : "#15803d"} rough={0.55} metal={0.3} />
          <Part p={[0, 2.30, 0]} s={[1.8, 0.16, 4.9]} c={wi === 0 ? "#0284c7" : "#16a34a"} rough={0.52} metal={0.32} />
        </group>
      ))}
      {count > 0 && (
        <group>
          <instancedMesh ref={umbrellaTopRef} args={[SHARED_CONE, undefined, count]} frustumCulled={false}><meshStandardMaterial roughness={0.65} metalness={0.05} /></instancedMesh>
          <instancedMesh ref={umbrellaPoleRef} args={[SHARED_CYL, getStdMat("#57534e", 0.7, 0.3), count]} frustumCulled={false} />
          <instancedMesh ref={stallTableRef} args={[SHARED_BOX, getStdMat("#92400e", 0.85, 0.04), count]} frustumCulled={false} />
          <instancedMesh ref={crateRef} args={[SHARED_BOX, undefined, count]} frustumCulled={false}><meshStandardMaterial roughness={0.8} metalness={0.05} /></instancedMesh>
        </group>
      )}
      {isNight &&
        [-4.2, -1.8, 1.8, 4.2].map((lx, li) => (
          <React.Fragment key={li}>
            <Part p={[lx, 2.2, 1.4]} s={[0.24, 0.24, 0.24]} c="#fef08a" emissive="#fbbf24" emissiveIntensity={2.0} shape="sphere" />
            <Part p={[lx, 2.2, 3.9]} s={[0.24, 0.24, 0.24]} c="#fef08a" emissive="#f59e0b" emissiveIntensity={2.0} shape="sphere" />
          </React.Fragment>
        ))}
      <ParkedStationBus position={[-5.2, 0.08, 4.5]} rotY={Math.PI / 2} kind="trotro" primary="#fef08a" stripe="#dc2626" isNight={isNight} />
      <Part p={[5.3, 0.35, 4.6]} s={[1.4, 0.55, 0.8]} c="#0f766e" />
      <Part p={[5.3, 0.82, 4.6]} s={[1.0, 0.42, 0.65]} c="#d97706" />
    </group>
  );
});
export const KejetiaGrandLorryStation = memo(function KejetiaGrandLorryStation({x = 43.5, z = 41.0, isNight = false,}: {x?: number; z?: number; isNight?: boolean;}) {
  const mainSignTex = useMemo(() => createSignTexture("KEJETIA LORRY TERMINAL", "KUMASI · ACCRA · KOFORIDUA · TAKORADI", "#0f172a", "#facc15", "#ffffff"), []);
  const bayBoardTex = useMemo(() => createSignTexture("BAYS 1-8 DEPARTURES", "TROTRO · VIP COACH · STC EXPRESS", "#1e3a8a", "#38bdf8", "#f8fafc"), []);
  useEffect(() => {return () => {mainSignTex?.dispose(); bayBoardTex?.dispose();};}, [mainSignTex, bayBoardTex]);
  return (
    <group position={[x, 0, z]} name="kejetia_lorry_station">
      <Part p={[0, 0.04, 0]} s={[14.2, 0.08, 14.2]} c="#334155" rough={0.9} />
      <Part p={[0, 0.085, 0]} s={[13.6, 0.025, 13.6]} c="#475569" rough={0.86} />
      {[-4.5, -2.7, -0.9, 0.9, 2.7, 4.5].map((bx, bi) => (<Part key={bi} p={[bx, 0.102, 2.6]} s={[0.10, 0.015, 5.2]} c="#facc15" rough={0.6} />))}
      <Part p={[0, 0.102, -0.2]} s={[12.8, 0.015, 0.16]} c="#f8fafc" rough={0.6} />
      <group position={[0, 0, -2.8]}>
        <Part p={[0, 0.22, 0]} s={[12.6, 0.32, 4.6]} c="#cbd5e1" rough={0.82} />
        <Part p={[0, 0.39, 2.22]} s={[12.6, 0.06, 0.18]} c="#eab308" />
        {[-5.4, -2.7, 0, 2.7, 5.4].map((cx, ci) => (
          <React.Fragment key={ci}>
            <Part p={[cx, 1.55, -1.8]} s={[0.24, 2.65, 0.24]} c="#f59e0b" metal={0.45} rough={0.4} shape="cyl" />
            <Part p={[cx, 1.55, 1.8]} s={[0.24, 2.65, 0.24]} c="#f59e0b" metal={0.45} rough={0.4} shape="cyl" />
            <Part p={[cx, 3.05, 0]} s={[0.26, 0.32, 4.8]} c="#e2e8f0" metal={0.5} rough={0.35} />
          </React.Fragment>
        ))}
        <Part p={[0, 3.12, -1.35]} s={[13.2, 0.16, 2.2]} r={[0.16, 0, 0]} c="#1d4ed8" metal={0.38} rough={0.42} />
        <Part p={[0, 3.12, 1.35]} s={[13.2, 0.16, 2.2]} r={[-0.16, 0, 0]} c="#1d4ed8" metal={0.38} rough={0.42} />
        <Part p={[0, 3.42, 0]} s={[13.2, 0.22, 1.8]} c="#38bdf8" metal={0.35} rough={0.38} />
        {isNight && (<Part p={[0, 2.86, 0]} s={[11.4, 0.08, 0.28]} c="#fffbeb" emissive="#fde68a" emissiveIntensity={1.8} />)}
        {[-3.9, 3.9].map((tx, ti) => (
          <group key={ti} position={[tx, 0.38, -0.4]}>
            <Part p={[0, 0.65, 0]} s={[2.1, 1.3, 1.3]} c="#f8fafc" />
            <Part p={[0, 1.35, 0]} s={[2.25, 0.14, 1.45]} c="#1e40af" />
            <Part p={[0, 0.72, 0.67]} s={[1.45, 0.52, 0.05]} c={isNight ? "#fde68a" : "#0f172a"} emissive={isNight ? "#fbbf24" : "#000000"} emissiveIntensity={isNight ? 0.9 : 0} />
          </group>
        ))}
        {[-1.3, 1.3].map((bx, bi) => (<Part key={bi} p={[bx, 0.56, 1.05]} s={[1.4, 0.24, 0.42]} c="#0284c7" />))}
      </group>
      <group position={[0, 0, -5.65]}>
        <Part p={[0, 2.1, 0]} s={[3.4, 4.1, 2.1]} c="#e2e8f0" rough={0.72} />
        <Part p={[0, 3.6, 0]} s={[3.65, 0.85, 2.35]} c="#0f172a" rough={0.45} metal={0.3} />
        <Part p={[0, 3.6, 1.2]} s={[3.1, 0.52, 0.06]} c="#38bdf8" emissive={isNight ? "#38bdf8" : "#000000"} emissiveIntensity={isNight ? 1.1 : 0} />
        <Part p={[0, 4.35, 0]} s={[2.8, 0.55, 1.7]} c="#facc15" rough={0.45} />
        <Part p={[0, 4.35, 0.88]} s={[0.52, 0.52, 0.08]} c="#ffffff" emissive={isNight ? "#fef9c3" : "#000000"} emissiveIntensity={isNight ? 1.2 : 0} shape="cyl" r={[Math.PI / 2, 0, 0]} />
        <Part p={[0, 5.2, 0]} s={[0.09, 1.4, 0.09]} c="#94a3b8" metal={0.6} shape="cyl" />
        <Part p={[0, 5.95, 0]} s={[0.2, 0.2, 0.2]} c="#ef4444" emissive="#ef4444" emissiveIntensity={1.6} shape="sphere" />
      </group>
      <group position={[0, 0, -6.9]}>
        <Part p={[-2.6, 1.6, 0]} s={[0.38, 3.1, 0.38]} c="#1e293b" metal={0.4} />
        <Part p={[2.6, 1.6, 0]} s={[0.38, 3.1, 0.38]} c="#1e293b" metal={0.4} />
        <Part p={[0, 2.95, 0]} s={[5.8, 0.92, 0.34]} c="#0f172a" />
        {mainSignTex && (
          <mesh position={[0, 2.95, -0.19]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[5.4, 0.84]} />
            <meshStandardMaterial map={mainSignTex} roughness={0.4} emissive={isNight ? "#facc15" : "#000000"} emissiveMap={mainSignTex} emissiveIntensity={isNight ? 0.65 : 0} />
          </mesh>
        )}
        {bayBoardTex && (
          <mesh position={[0, 2.95, 0.19]}>
            <planeGeometry args={[5.4, 0.84]} />
            <meshStandardMaterial map={bayBoardTex} roughness={0.4} emissive={isNight ? "#38bdf8" : "#000000"} emissiveMap={bayBoardTex} emissiveIntensity={isNight ? 0.55 : 0} />
          </mesh>
        )}
      </group>
      <ParkedStationBus position={[-5.1, 0.08, 2.2]} rotY={0} kind="coach" primary="#dc2626" stripe="#facc15" isNight={isNight} />
      <ParkedStationBus position={[-3.5, 0.08, 2.2]} rotY={0} kind="coach" primary="#1e3a8a" stripe="#f8fafc" isNight={isNight} />
      <ParkedStationBus position={[-1.8, 0.08, 2.5]} rotY={0} kind="trotro" primary="#f8fafc" stripe="#16a34a" isNight={isNight} />
      <ParkedStationBus position={[0.0, 0.08, 2.5]} rotY={0} kind="trotro" primary="#fef08a" stripe="#dc2626" isNight={isNight} />
      <ParkedStationBus position={[1.8, 0.08, 2.5]} rotY={0} kind="trotro" primary="#f8fafc" stripe="#2563eb" isNight={isNight} />
      <ParkedStationBus position={[3.6, 0.08, 2.2]} rotY={0} kind="coach" primary="#0f766e" stripe="#fde047" isNight={isNight} />
      <ParkedStationBus position={[5.2, 0.08, 2.5]} rotY={0} kind="trotro" primary="#f97316" stripe="#ffffff" isNight={isNight} />
      <Part p={[-4.2, 0.85, 5.85]} s={[3.2, 0.12, 1.1]} c="#0284c7" metal={0.35} />
      <Part p={[-5.6, 0.44, 5.85]} s={[0.12, 0.85, 0.12]} c="#475569" />
      <Part p={[-2.8, 0.44, 5.85]} s={[0.12, 0.85, 0.12]} c="#475569" />
      <ParkedGhanaTaxi position={[1.4, 0.08, 5.75]} rotY={Math.PI / 2} bodyColor="#ffffff" isNight={isNight} />
      <ParkedGhanaTaxi position={[3.2, 0.08, 5.75]} rotY={Math.PI / 2} bodyColor="#1e3a8a" isNight={isNight} />
      <ParkedGhanaTaxi position={[5.0, 0.08, 5.75]} rotY={Math.PI / 2} bodyColor="#dc2626" isNight={isNight} />
    </group>
  );
});
export const KoforiduaSecTechCampus = memo(function KoforiduaSecTechCampus({x = 79.0, z = -66.0, isNight = false,}: {x?: number; z?: number; isNight?: boolean;}) {
  const schoolSignTex = useMemo(() => createSignTexture("KOFORIDUA SECTECH", "MIGHTY SECTECH · TECHNICAL & SCIENCE SHS", "#14532d", "#facc15", "#ffffff"), []);
  useEffect(() => {return () => {schoolSignTex?.dispose();};}, [schoolSignTex]);
  return (
    <group position={[x, 0, z]} name="koforidua_sectech_campus">
      <Part p={[0, 0.04, 0]} s={[15.0, 0.08, 13.0]} c="#15803d" rough={0.94} />
      <Part p={[0, 0.075, -0.5]} s={[14.4, 0.03, 12.2]} c="#22c55e" rough={0.92} />
      <Part p={[-2.4, 0.095, 1.5]} s={[5.4, 0.025, 4.2]} c="#d6d3d1" rough={0.86} />
      <Part p={[0, 0.095, 4.9]} s={[2.2, 0.025, 3.2]} c="#e7e5e4" rough={0.85} />
      <Part p={[-2.4, 0.095, -2.0]} s={[9.8, 0.025, 1.2]} c="#d6d3d1" rough={0.86} />
      <Part p={[-7.35, 0.45, 0]} s={[0.24, 0.8, 12.8]} c="#fef3c7" />
      <Part p={[7.35, 0.45, 0]} s={[0.24, 0.8, 12.8]} c="#fef3c7" />
      <Part p={[0, 0.45, -6.35]} s={[14.8, 0.8, 0.24]} c="#fef3c7" />
      <Part p={[-4.5, 0.45, 6.35]} s={[5.8, 0.8, 0.24]} c="#fef3c7" />
      <Part p={[4.5, 0.45, 6.35]} s={[5.8, 0.8, 0.24]} c="#fef3c7" />
      <group position={[0, 0, 6.25]}>
        <Part p={[-1.65, 1.45, 0]} s={[0.45, 2.8, 0.48]} c="#14532d" />
        <Part p={[1.65, 1.45, 0]} s={[0.45, 2.8, 0.48]} c="#14532d" />
        <Part p={[0, 2.8, 0]} s={[4.2, 0.72, 0.52]} c="#14532d" />
        <Part p={[0, 3.22, 0]} s={[4.45, 0.14, 0.62]} c="#facc15" metal={0.35} rough={0.35} />
        {schoolSignTex && (
          <mesh position={[0, 2.8, 0.28]}>
            <planeGeometry args={[3.9, 0.66]} />
            <meshStandardMaterial map={schoolSignTex} roughness={0.42} emissive={isNight ? "#fde047" : "#000000"} emissiveMap={schoolSignTex} emissiveIntensity={isNight ? 0.6 : 0} />
          </mesh>
        )}
      </group>
      <group position={[-2.2, 0, -4.15]}>
        <Part p={[0, 1.25, 0]} s={[5.2, 2.3, 2.8]} c="#fef9c3" rough={0.78} />
        <Part p={[0, 0.32, 0]} s={[5.26, 0.45, 2.86]} c="#166534" />
        {[-1.8, -0.6, 0.6, 1.8].map((px, pi) => (<Part key={pi} p={[px, 1.15, 1.55]} s={[0.2, 2.1, 0.2]} c="#ffffff" />))}
        <Part p={[0, 2.55, 0]} s={[5.6, 0.22, 3.3]} c="#991b1b" rough={0.58} metal={0.28} />
        <Part p={[0, 2.85, 0]} s={[5.4, 0.36, 2.2]} c="#7f1d1d" rough={0.55} metal={0.3} />
        <Part p={[0, 3.12, 0]} s={[5.2, 0.22, 1.1]} c="#b91c1c" rough={0.52} metal={0.32} />
        {[-1.5, 0, 1.5].map((wx, wi) => (<Part key={wi} p={[wx, 1.4, 1.42]} s={[0.85, 0.72, 0.08]} c={isNight ? "#fef08a" : "#1e293b"} emissive={isNight ? "#fbbf24" : "#000000"} emissiveIntensity={isNight ? 0.85 : 0} />))}
      </group>
      {[{ pos: [-5.45, 0, 0.8] as [number, number, number], rotY: Math.PI / 2, len: 6.2 }, { pos: [-2.4, 0, 4.2] as [number, number, number], rotY: 0, len: 4.8 },].map((blk, bi) => (
        <group key={bi} position={blk.pos} rotation={[0, blk.rotY, 0]}>
          <Part p={[0, 1.15, 0]} s={[blk.len, 2.15, 1.75]} c="#fef3c7" rough={0.8} />
          <Part p={[0, 1.12, 0.92]} s={[blk.len + 0.06, 0.14, 0.36]} c="#d6d3d1" />
          <Part p={[0, 1.38, 1.06]} s={[blk.len + 0.04, 0.28, 0.08]} c="#166534" />
          <Part p={[0, 0.35, 1.06]} s={[blk.len + 0.04, 0.34, 0.08]} c="#166534" />
          {[-0.32, 0, 0.32].map((frac, wi) => (
            <React.Fragment key={wi}>
              <Part p={[blk.len * frac, 0.72, 0.9]} s={[0.85, 0.44, 0.06]} c={isNight ? "#fde68a" : "#1e293b"} emissive={isNight ? "#fbbf24" : "#000000"} emissiveIntensity={isNight ? 0.8 : 0} />
              <Part p={[blk.len * frac, 1.72, 0.9]} s={[0.85, 0.44, 0.06]} c={isNight ? "#fde68a" : "#1e293b"} emissive={isNight ? "#fbbf24" : "#000000"} emissiveIntensity={isNight ? 0.8 : 0} />
            </React.Fragment>
          ))}
          <Part p={[0, 2.34, 0.06]} s={[blk.len + 0.35, 0.18, 2.25]} c="#15803d" metal={0.28} rough={0.55} />
          <Part p={[0, 2.55, 0.06]} s={[blk.len + 0.15, 0.24, 1.35]} c="#166534" metal={0.3} rough={0.52} />
        </group>
      ))}
      <group position={[3.95, 0, -4.25]}>
        <Part p={[0, 0.95, 0]} s={[4.8, 1.75, 2.6]} c="#e2e8f0" rough={0.76} />
        <Part p={[0, 0.32, 0]} s={[4.86, 0.45, 2.66]} c="#ca8a04" />
        <Part p={[-1.1, 1.98, 0]} s={[2.3, 0.32, 2.8]} r={[0, 0, 0.16]} c="#334155" metal={0.4} rough={0.45} />
        <Part p={[1.1, 1.98, 0]} s={[2.3, 0.32, 2.8]} r={[0, 0, 0.16]} c="#334155" metal={0.4} rough={0.45} />
        <Part p={[0, 1.12, 1.32]} s={[3.8, 0.56, 0.06]} c={isNight ? "#bae6fd" : "#0f172a"} emissive={isNight ? "#38bdf8" : "#000000"} emissiveIntensity={isNight ? 0.75 : 0} />
      </group>
      <group position={[-5.7, 0, -4.15]}><Part p={[0, 1.05, 0]} s={[1.8, 1.95, 3.0]} c="#fed7aa" rough={0.82} /><Part p={[0, 2.15, 0]} s={[2.1, 0.22, 3.3]} c="#9a3412" metal={0.25} rough={0.58} /></group>
      <group position={[-2.2, 0.1, 1.35]}>
        <Part p={[0, 0.16, 0]} s={[0.85, 0.24, 0.85]} c="#e7e5e4" />
        <Part p={[0, 1.65, 0]} s={[0.08, 2.9, 0.08]} c="#f8fafc" metal={0.6} shape="cyl" />
        <Part p={[0.36, 2.82, 0]} s={[0.65, 0.15, 0.04]} c="#dc2626" />
        <Part p={[0.36, 2.67, 0]} s={[0.65, 0.15, 0.04]} c="#facc15" />
        <Part p={[0.36, 2.52, 0]} s={[0.65, 0.15, 0.04]} c="#15803d" />
      </group>
      <group position={[3.85, 0.105, 1.95]}>
        <Part p={[0, 0, 0]} s={[5.8, 0.02, 7.6]} c="#b45309" rough={0.94} />
        <Part p={[0, 0.015, 0]} s={[4.6, 0.02, 6.4]} c="#16a34a" rough={0.92} />
        <Part p={[0, 0.03, 0]} s={[4.3, 0.012, 0.07]} c="#ffffff" />
        <Part p={[0, 0.03, -3.0]} s={[4.3, 0.012, 0.07]} c="#ffffff" />
        <Part p={[0, 0.03, 3.0]} s={[4.3, 0.012, 0.07]} c="#ffffff" />
        <Part p={[-2.15, 0.03, 0]} s={[0.07, 0.012, 6.06]} c="#ffffff" />
        <Part p={[2.15, 0.03, 0]} s={[0.07, 0.012, 6.06]} c="#ffffff" />
        <Part p={[0, 0.03, 0]} s={[1.15, 0.014, 1.15]} c="#ffffff" shape="cyl" />
        <Part p={[0, 0.034, 0]} s={[0.98, 0.015, 0.98]} c="#16a34a" shape="cyl" />
        {[-3.05, 3.05].map((gz, gi) => (
          <group key={gi} position={[0, 0, gz]}>
            <Part p={[-0.65, 0.28, 0]} s={[0.07, 0.56, 0.07]} c="#ffffff" />
            <Part p={[0.65, 0.28, 0]} s={[0.07, 0.56, 0.07]} c="#ffffff" />
            <Part p={[0, 0.55, 0]} s={[1.36, 0.07, 0.07]} c="#ffffff" />
          </group>
        ))}
      </group>
    </group>
  );
});
