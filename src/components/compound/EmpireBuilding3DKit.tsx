import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { storefrontNeonSignMat, useMapPerfProfile } from "../three/pixel";
import { reuploadAllProceduralTextures } from "../three/proceduralTextures";
import { useGraphicsStore } from "../../store/graphics";
import { computeMapWorldAtmosphere } from "../game/minigames/miniGameMapWorld";
import { POLYFORK_MODELS, PolyforkModel } from "../three/polyforkAssets";
import { UniversalAAARig } from "../three/UniversalAAASceneKit";
import {
  CURVED_TIRE_GEO,
  CURVED_TUK_TIRE_GEO,
  POLYTANK_LATHE_GEO,
  ROUNDED_BOX_LG,
  ROUNDED_BOX_MD,
  ROUNDED_BOX_SM,
  ROUNDED_PILLOW_GEO,
  SEDAN_BODY_CURVED_GEO,
  SEDAN_CABIN_CURVED_GEO,
  SUPER_BODY_CURVED_GEO,
  SUPER_CABIN_CURVED_GEO,
  TUK_BODY_CURVED_GEO,
  TUK_CABIN_CURVED_GEO,
  VAN_BODY_CURVED_GEO,
  VAN_CABIN_CURVED_GEO,
} from "./CurvedGeometryKit";
export type SimsWallMode = "see_through" | "cutaway" | "full";
const _stdMatCache = new Map<string, THREE.MeshStandardMaterial>();
export function stdMat(
  color: string,
  roughness = 0.78,
  metalness = 0.06,
  emissive?: string,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}|${emissive || ""}|${emissiveIntensity}`;
  let m = _stdMatCache.get(key);
  if (!m) {m = new THREE.MeshStandardMaterial({color, roughness, metalness, ...(emissive ? { emissive: new THREE.Color(emissive), emissiveIntensity } : {}),}); _stdMatCache.set(key, m);}
  return m;
}
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const ROUNDED_GEO_MAP = {
  sm: ROUNDED_BOX_SM,
  md: ROUNDED_BOX_MD,
  lg: ROUNDED_BOX_LG,
  pillow: ROUNDED_PILLOW_GEO,
} as const;
export function Part({p = [0, 0, 0], s = [1, 1, 1], r, c = "#e6decb", rough = 0.76, metal = 0.06, emissive, ei = 0, castShadow = true, receiveShadow = true,}: {p?: [number, number, number]; s?: [number, number, number]; r?: [number, number, number]; c?: string; rough?: number; metal?: number; emissive?: string; ei?: number; castShadow?: boolean; receiveShadow?: boolean;}) {
  const material = useMemo(() => stdMat(c, rough, metal, emissive, ei), [c, rough, metal, emissive, ei]);
  return (<mesh geometry={UNIT_BOX} material={material} position={p} scale={s} rotation={r} castShadow={castShadow} receiveShadow={receiveShadow} />);
}
export function RoundedPart({p = [0, 0, 0], s = [1, 1, 1], r, c = "#e6decb", radius = "md", rough = 0.72, metal = 0.08, emissive, ei = 0, castShadow = true, receiveShadow = true,}: {p?: [number, number, number]; s?: [number, number, number]; r?: [number, number, number]; c?: string; radius?: "sm" | "md" | "lg" | "pillow"; rough?: number; metal?: number; emissive?: string; ei?: number; castShadow?: boolean; receiveShadow?: boolean;}) {
  const material = useMemo(() => stdMat(c, rough, metal, emissive, ei), [c, rough, metal, emissive, ei]);
  const geo = ROUNDED_GEO_MAP[radius];
  return (<mesh geometry={geo} material={material} position={p} scale={s} rotation={r} castShadow={castShadow} receiveShadow={receiveShadow} />);
}
export const StaticMatrixFreezer = memo(function StaticMatrixFreezer({children, freezeKey,}: {children: React.ReactNode; freezeKey?: string | number | boolean;}) {
  const groupRef = useRef<THREE.Group>(null);
  useEffect(() => {
    const g = groupRef.current;
    if (!g) return;
    g.traverse((obj) => {obj.matrixAutoUpdate = true;});
    g.updateMatrixWorld(true);
    g.traverse((obj) => {
      if (obj !== g && ((obj as THREE.Mesh).isMesh || (obj as THREE.Group).isGroup)) {
        obj.matrixAutoUpdate = false;
      }
    });
  }, [freezeKey]);
  return <group ref={groupRef}>{children}</group>;
});
export function EmpireDioramaCanvas({children, camera, className = "h-full w-full",}: {
  children: React.ReactNode;
  camera: { fov: number; near: number; far: number; position: [number, number, number] };
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(() => (typeof document === "undefined" ? true : !document.hidden));
  const cleanupRef = useRef<(() => void) | null>(null);
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const perf = useMapPerfProfile();
  const softMode = lowGraphics || perf.isSoft;
  const mobilePerf = perf.isMobile || perf.isLowSpec;
  const lockedDpr = useMemo(() => {
    const native = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const cap = lowGraphics || perf.isSoft ? 1 : perf.isMobile ? Math.min(1.25, perf.maxDpr) : Math.min(1.65, perf.maxDpr);
    return Number(Math.min(native, cap).toFixed(2));
  }, [lowGraphics, perf.isSoft, perf.isMobile, perf.maxDpr]);
  const enableShadows = !softMode && !perf.isLowSpec && perf.shadows !== false;
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {threshold: 0,});
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  useEffect(() => {return () => {cleanupRef.current?.(); cleanupRef.current = null;};}, []);
  const active = inView && tabVisible && !contextLost;
  const agxToneMapping = (THREE as unknown as { AgXToneMapping?: THREE.ToneMapping }).AgXToneMapping ?? THREE.ACESFilmicToneMapping;
  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <Canvas
        key={`${softMode ? "low" : "high"}_${enableShadows ? "sh" : "nosh"}`}
        dpr={lockedDpr}
        shadows={enableShadows ? "soft" : false}
        frameloop={active ? "always" : "never"}
        gl={{
          antialias: !softMode && !mobilePerf,
          precision: softMode || mobilePerf ? "mediump" : "highp",
          powerPreference: perf.isLowSpec ? "default" : "high-performance",
          preserveDrawingBuffer: false,
          alpha: false,
          stencil: false,
          depth: true,
          toneMapping: agxToneMapping,
          toneMappingExposure: 1.08,
        }}
        camera={camera}
        onCreated={(st) => {
          const ctx = st.gl?.getContext?.();
          if (ctx && typeof ctx.isContextLost === "function" && ctx.isContextLost()) {setContextLost(true); return;}
          st.gl.outputColorSpace = THREE.SRGBColorSpace;
          st.gl.setPixelRatio(lockedDpr);
          const dom = st.gl.domElement;
          if (dom) {
            cleanupRef.current?.();
            dom.style.touchAction = "none";
            const onLost = (e: Event) => {e.preventDefault(); setContextLost(true);};
            const onRestored = () => {setContextLost(false); reuploadAllProceduralTextures();};
            dom.addEventListener("webglcontextlost", onLost, false);
            dom.addEventListener("webglcontextrestored", onRestored, false);
            cleanupRef.current = () => {dom.removeEventListener("webglcontextlost", onLost, false); dom.removeEventListener("webglcontextrestored", onRestored, false);};
          }
        }}
      >
        <UniversalAAARig enablePostFX={!softMode && !perf.isLowSpec} />
        {children}
      </Canvas>
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0D1016]/90 p-3">
          <div className="rounded-lg border-2 border-[#EA8C22] bg-[#1A1E26] px-3 py-2 text-center font-display text-xs uppercase text-[#F4EFE1]">Restoring 3D View...</div>
        </div>
      )}
    </div>
  );
}
export function getEmpireAtmosphere(hour: number, weather: string) {
  const w = String(weather || "clear").toLowerCase();
  const base = computeMapWorldAtmosphere(hour, w);
  const isRaining = w === "rain" || w === "thunderstorm";
  const isStorm = w === "thunderstorm";
  const h = ((hour % 24) + 24) % 24;
  const isEvening = base.isNight || base.isGolden || h >= 16.4 || h < 5.5;
  const isLit = isEvening || base.isDawn || isStorm || base.nightFactor > 0.25;
  const dayT = Math.max(0, Math.min(1, (h - 6) / 12));
  const arc = dayT * Math.PI;
  const sunPos: [number, number, number] = base.isNight ? [-14, 22, 18] : [Math.cos(arc) * -18, 12 + Math.sin(arc) * 14, 20];
  return {...base, isEvening, isRaining, isStorm, isLit, sunPos,};
}
const RIM_GEO = new THREE.CylinderGeometry(0.18, 0.18, 0.22, 12);
RIM_GEO.rotateX(Math.PI / 2);
const BIKE_TIRE_GEO = new THREE.TorusGeometry(0.22, 0.08, 10, 18);
const BIKE_RIM_GEO = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12);
BIKE_RIM_GEO.rotateX(Math.PI / 2);
const TUK_RIM_GEO = new THREE.CylinderGeometry(0.12, 0.12, 0.15, 10);
TUK_RIM_GEO.rotateX(Math.PI / 2);
const VEHICLE_POLY_SPEC: Record<string, { id: string; len: number }> = {
  taxi: { id: POLYFORK_MODELS.taxi, len: 4.35 },
  trotro: { id: POLYFORK_MODELS.trotro, len: 4.95 },
  police: { id: POLYFORK_MODELS.police, len: 4.55 },
  supercar: { id: POLYFORK_MODELS.supercar, len: 4.45 },
  sedan: { id: POLYFORK_MODELS.sedan, len: 4.35 },
  motorbike: { id: POLYFORK_MODELS.moped, len: 2.08 },
  tuk_tuk: { id: POLYFORK_MODELS.tukTuk, len: 2.55 },
};
function StylizedVehicleMesh({variant, color, isNight, isEmergency, withRider = true,}: {variant: string; color: string; isNight: boolean; isEmergency?: boolean; withRider?: boolean;}) {
  const isVan = variant === "trotro";
  const isBike = variant === "motorbike";
  const isTuk = variant === "tuk_tuk";
  const isTaxi = variant === "taxi";
  const isPolice = variant === "police" || isEmergency;
  const isSuper = variant === "supercar";
  const bodyCol = isPolice ? "#f8fafc" : isTaxi ? "#eab308" : isVan ? "#f8fafc" : color;
  const tireMat = useMemo(() => stdMat("#18181b", 0.88, 0.05), []);
  const rimMat = useMemo(() => stdMat("#cbd5e1", 0.32, 0.7), []);
  const glassMat = useMemo(() => stdMat("#1e293b", 0.14, 0.55), []);
  const bikeColorMat = useMemo(() => stdMat(color, 0.3, 0.34), [color]);
  const headlightMat = useMemo(() => stdMat("#fef08a", 0.2, 0.1, "#fef08a", isNight ? 2.2 : 0.6), [isNight]);
  const helmetMat = useMemo(() => stdMat("#facc15", 0.28, 0.15), []);
  const bodyMat = useMemo(() => stdMat(bodyCol, 0.3, 0.28), [bodyCol]);
  const cabinMat = useMemo(() => stdMat(isPolice ? "#1e3a8a" : bodyCol, 0.32, 0.24), [isPolice, bodyCol]);
  if (isBike) {
    return (
      <group>
        <mesh position={[-0.66, 0.30, 0]} geometry={BIKE_TIRE_GEO} material={tireMat} />
        <mesh position={[0.70, 0.30, 0]} geometry={BIKE_TIRE_GEO} material={tireMat} />
        <mesh position={[-0.66, 0.30, 0]} geometry={BIKE_RIM_GEO} material={rimMat} />
        <mesh position={[0.70, 0.30, 0]} geometry={BIKE_RIM_GEO} material={rimMat} />
        <RoundedPart p={[0, 0.64, 0]} s={[1.28, 0.18, 0.24]} radius="lg" c={color} rough={0.32} metal={0.34} castShadow={false} />
        <mesh position={[0.26, 0.84, 0]} rotation={[0, 0, Math.PI / 2 - 0.14]} material={bikeColorMat}>
          <capsuleGeometry args={[0.16, 0.34, 6, 12]} />
        </mesh>
        <RoundedPart p={[-0.26, 0.78, 0]} s={[0.64, 0.16, 0.32]} radius="lg" c="#18181b" rough={0.68} castShadow={false} />
        <RoundedPart p={[-0.70, 1.04, 0]} s={[0.44, 0.36, 0.42]} radius="md" c="#ea8c22" rough={0.48} castShadow={false} />
        <mesh position={[0.44, 1.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={rimMat}>
          <cylinderGeometry args={[0.04, 0.04, 0.78, 10]} />
        </mesh>
        <mesh position={[0.78, 0.90, 0]} material={headlightMat}>
          <sphereGeometry args={[0.09, 10, 10]} />
        </mesh>
        <RoundedPart p={[-0.92, 0.78, 0]} s={[0.06, 0.10, 0.14]} radius="lg" c="#ef4444" emissive="#ef4444" ei={isNight ? 1.8 : 0.5} castShadow={false} />
        {withRider && (
          <group>
            <mesh position={[-0.12, 1.12, 0]} rotation={[0, 0, -0.22]} material={glassMat}>
              <capsuleGeometry args={[0.15, 0.3, 6, 10]} />
            </mesh>
            <mesh position={[0.02, 1.48, 0]} material={helmetMat}>
              <sphereGeometry args={[0.155, 12, 10]} />
            </mesh>
          </group>
        )}
      </group>
    );
  }
  const bodyLen = isVan ? 4.95 : isTuk ? 2.55 : isSuper ? 4.45 : isPolice ? 4.55 : 4.35;
  const bodyH = isVan ? 0.84 : isTuk ? 0.58 : isSuper ? 0.44 : 0.56;
  const bodyW = isVan ? 1.98 : isTuk ? 1.32 : isSuper ? 1.92 : 1.82;
  const cabinH = isVan ? 0.84 : isTuk ? 0.82 : isSuper ? 0.46 : 0.58;
  const cabinX = isVan ? -0.06 : isTuk ? 0.16 : isSuper ? -0.18 : -0.14;
  const wheelR = isTuk ? 0.23 : 0.33;
  const chassisY = wheelR - 0.04;
  const wheelX = bodyLen * 0.31;
  const wheelZ = bodyW * 0.47;
  const bodyGeo = isVan ? VAN_BODY_CURVED_GEO : isTuk ? TUK_BODY_CURVED_GEO : isSuper ? SUPER_BODY_CURVED_GEO : SEDAN_BODY_CURVED_GEO;
  const cabinGeo = isVan ? VAN_CABIN_CURVED_GEO : isTuk ? TUK_CABIN_CURVED_GEO : isSuper ? SUPER_CABIN_CURVED_GEO : SEDAN_CABIN_CURVED_GEO;
  return (
    <group>
      {[-wheelX, wheelX].map((wx, wi) =>
        [-wheelZ, wheelZ].map((wz, zi) => (
          <group key={`${wi}_${zi}`} position={[wx, wheelR, wz]}>
            <mesh geometry={isTuk ? CURVED_TUK_TIRE_GEO : CURVED_TIRE_GEO} material={tireMat} />
            <mesh geometry={isTuk ? TUK_RIM_GEO : RIM_GEO} material={rimMat} />
          </group>
        ))
      )}
      <mesh position={[0, chassisY, 0]} geometry={bodyGeo} material={bodyMat} castShadow receiveShadow />
      {isTaxi && (
        <>
          <RoundedPart p={[bodyLen * 0.31, chassisY + bodyH * 0.48, 0]} s={[bodyLen * 0.30, bodyH * 0.94, bodyW + 0.03]} radius="md" c="#dc2626" rough={0.34} castShadow={false} />
          <RoundedPart p={[-bodyLen * 0.31, chassisY + bodyH * 0.48, 0]} s={[bodyLen * 0.30, bodyH * 0.94, bodyW + 0.03]} radius="md" c="#dc2626" rough={0.34} castShadow={false} />
        </>
      )}
      {isVan && (<RoundedPart p={[0, chassisY + bodyH * 0.46, 0]} s={[bodyLen + 0.03, 0.17, bodyW + 0.04]} radius="md" c="#ea8c22" rough={0.42} castShadow={false} />)}
      {isPolice && (<RoundedPart p={[0, chassisY + bodyH * 0.48, 0]} s={[bodyLen * 0.46, bodyH * 0.96, bodyW + 0.03]} radius="md" c="#1e3a8a" rough={0.36} castShadow={false} />)}
      {isTuk && (<RoundedPart p={[-0.48, chassisY + bodyH + 0.34, 0]} s={[1.24, 0.66, bodyW - 0.06]} radius="lg" c="#b45309" rough={0.78} castShadow={false} />)}
      <mesh position={[cabinX, chassisY + bodyH - 0.06, 0]} geometry={cabinGeo} material={cabinMat} castShadow={false} />
      <mesh position={[cabinX, chassisY + bodyH - 0.03, 0]} scale={[0.92, 0.72, 1.03]} geometry={cabinGeo} material={glassMat} castShadow={false} />
      {isPolice && (
        <group position={[cabinX, chassisY + bodyH + cabinH - 0.02, 0]}>
          <RoundedPart p={[0, 0.04, -0.32]} s={[0.24, 0.14, 0.42]} radius="lg" c="#ef4444" emissive="#ef4444" ei={2.4} castShadow={false} />
          <RoundedPart p={[0, 0.04, 0.32]} s={[0.24, 0.14, 0.42]} radius="lg" c="#3b82f6" emissive="#3b82f6" ei={2.4} castShadow={false} />
        </group>
      )}
      {[-bodyW * 0.32, bodyW * 0.32].map((lz, i) => (
        <React.Fragment key={i}>
          <RoundedPart p={[bodyLen * 0.49, chassisY + bodyH * 0.52, lz]} s={[0.09, 0.16, 0.28]} radius="lg" c="#fef9c3" emissive="#fef08a" ei={isNight ? 2.4 : 0.4} castShadow={false} />
          <RoundedPart p={[-bodyLen * 0.49, chassisY + bodyH * 0.52, lz]} s={[0.09, 0.16, 0.30]} radius="lg" c="#ef4444" emissive="#ef4444" ei={isNight ? 1.8 : 0.6} castShadow={false} />
        </React.Fragment>
      ))}
    </group>
  );
}
export const EmpireVehicle3D = memo(function EmpireVehicle3D({variant, kind, color, bodyColor, position = [0, 0, 0], rotationY = 0, rotY = 0, isNight = false, isEmergency = false, withRider = true,}: {variant?: string; kind?: string; color?: string; bodyColor?: string; position?: [number, number, number]; rotationY?: number; rotY?: number; isNight?: boolean; isEmergency?: boolean; withRider?: boolean;}) {
  const actualVariant = kind || variant || "sedan";
  const actualColor = bodyColor || color || "#ea8c22";
  const spec = VEHICLE_POLY_SPEC[actualVariant] || VEHICLE_POLY_SPEC.sedan;
  const preserveLivery = actualVariant === "taxi" || actualVariant === "police";
  const finalRotY = rotationY || rotY;
  const fallback = useMemo(
    () => (<StylizedVehicleMesh variant={actualVariant} color={actualColor} isNight={isNight} isEmergency={isEmergency} withRider={withRider} />),
    [actualVariant, actualColor, isNight, isEmergency, withRider]
  );
  return (
    <group position={position} rotation={[0, finalRotY, 0]}>
      <PolyforkModel id={spec.id} fitLength={spec.len} rotation={[0, Math.PI / 2, 0]} tint={preserveLivery ? undefined : actualColor} nightGlow={isNight ? 0.16 : 0} fallback={fallback} />
    </group>
  );
});
const AC_FAN_GEO = new THREE.CylinderGeometry(0.24, 0.24, 0.05, 16);
const AC_SHROUD_GEO = new THREE.TorusGeometry(0.25, 0.03, 8, 18);
const SIGN_POST_GEO = new THREE.CylinderGeometry(0.075, 0.085, 0.58, 10);
export const EmpireRoofPolytank3D = memo(function EmpireRoofPolytank3D({position = [0, 0, 0], scale = 1,}: {position?: [number, number, number]; scale?: number;}) {
  const tankMat = useMemo(() => stdMat("#0284c7", 0.36, 0.14), []);
  return (
    <group position={position} scale={scale}>
      <RoundedPart p={[0, 0.22, 0]} s={[1.18, 0.44, 1.18]} radius="md" c="#475569" rough={0.72} metal={0.25} castShadow={false} />
      <mesh position={[0, 0.42, 0]} geometry={POLYTANK_LATHE_GEO} material={tankMat} castShadow receiveShadow />
    </group>
  );
});
export const EmpireNeonSign3D = memo(function EmpireNeonSign3D({position = [0, 0, 0], width = 4.6, height = 0.92, label, textHex = "#f5a623", borderHex = "#6bc4a6", bgHex = "#090d14",}: {position?: [number, number, number]; width?: number; height?: number; label: string; textHex?: string; borderHex?: string; bgHex?: string;}) {
  const signMat = useMemo(() => {
    const m = storefrontNeonSignMat(label.toUpperCase().slice(0, 30), {textHex, borderHex, bgHex, emissiveIntensity: 2.8,});
    m.toneMapped = false;
    return m;
  }, [label, textHex, borderHex, bgHex]);
  const postMat = useMemo(() => stdMat("#1e293b", 0.48, 0.42), []);
  return (
    <group position={position}>
      <mesh position={[-width * 0.34, 0.28, 0]} geometry={SIGN_POST_GEO} material={postMat} />
      <mesh position={[width * 0.34, 0.28, 0]} geometry={SIGN_POST_GEO} material={postMat} />
      <RoundedPart p={[0, 0.56 + height * 0.5, 0]} s={[width + 0.2, height + 0.16, 0.28]} radius="sm" c="#0f172a" rough={0.44} metal={0.28} castShadow={false} />
      <mesh position={[0, 0.56 + height * 0.5, 0.15]} material={signMat}> <planeGeometry args={[width, height]} /> </mesh>
    </group>
  );
});
export const EmpireACUnit3D = memo(function EmpireACUnit3D({position = [0, 0, 0], scale = 1,}: {position?: [number, number, number]; scale?: number;}) {
  const fanMat = useMemo(() => stdMat("#334155", 0.58, 0.3), []);
  const shroudMat = useMemo(() => stdMat("#64748b", 0.42, 0.48), []);
  return (
    <group position={position} scale={scale}>
      <RoundedPart p={[0, 0.38, 0]} s={[0.92, 0.72, 0.62]} radius="sm" c="#cbd5e1" rough={0.5} metal={0.22} castShadow={false} />
      <mesh position={[0, 0.38, 0.315]} rotation={[Math.PI / 2, 0, 0]} geometry={AC_FAN_GEO} material={fanMat} />
      <mesh position={[0, 0.38, 0.32]} geometry={AC_SHROUD_GEO} material={shroudMat} />
      <RoundedPart p={[0, 0.76, 0]} s={[0.96, 0.07, 0.66]} radius="md" c="#64748b" castShadow={false} />
    </group>
  );
});
