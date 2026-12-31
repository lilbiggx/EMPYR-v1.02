import React, { memo, useMemo } from "react";
import * as THREE from "three";
import {EmpireACUnit3D, EmpireRoofPolytank3D, EmpireVehicle3D, Part, RoundedPart, stdMat,} from "./EmpireBuilding3DKit";
import {
  COURTYARD_PALM_TRUNK_GEO,
  CURVED_AWNING_GEO,
  FOUNTAIN_BASIN_LATHE_GEO,
  FOUNTAIN_TIER_LATHE_GEO,
  FOUNTAIN_WATER_ARC_GEO,
  GARDEN_LAMP_CAP_GEO,
  PALM_FROND_ARCH_GEO,
  PLANTER_RING_LATHE_GEO,
  SHADE_TREE_TRUNK_GEO,
  SMOOTH_CANOPY_GEO,
  UMBRELLA_DOME_GEO,
} from "./CurvedGeometryKit";
const DOUBLE_SIDE_MAT_CACHE = new Map<string, THREE.MeshStandardMaterial>();
function doubleStdMat(color: string, roughness = 0.8, metalness = 0.04): THREE.MeshStandardMaterial {
  const key = `ds|${color}|${roughness}|${metalness}`;
  let m = DOUBLE_SIDE_MAT_CACHE.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
    DOUBLE_SIDE_MAT_CACHE.set(key, m);
  }
  return m;
}
function makeCourtyardTileTex(variant: "syndicate" | "dating"): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  if (variant === "dating") {
    ctx.fillStyle = "#6e5a50";
    ctx.fillRect(0, 0, size, size);
    const step = 32;
    for (let y = 0; y < size; y += step) {
      const offset = ((y / step) % 2) * 16;
      for (let x = -step; x < size + step; x += step) {
        const shade = (((x * 7 + y * 13) & 15) - 7) * 2;
        ctx.fillStyle = `rgb(${128 + shade}, ${106 + Math.round(shade * 0.8)}, ${94 + Math.round(shade * 0.7)})`;
        ctx.fillRect(x + offset + 1, y + 1, step - 2, step - 2);
      }
    }
    for (let i = 0; i < 1600; i++) {ctx.fillStyle = i % 2 === 0 ? "rgba(255,235,215,0.06)" : "rgba(25,18,14,0.14)"; ctx.fillRect((i * 71) % size, (i * 113) % size, 2, 2);}
  } else {
    ctx.fillStyle = "#313337";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2400; i++) {ctx.fillStyle = i % 3 === 0 ? "rgba(190,185,175,0.06)" : "rgba(10,11,13,0.25)"; ctx.fillRect((i * 83) % size, (i * 149) % size, 2, 2);}
    ctx.strokeStyle = "rgba(15,16,18,0.45)";
    ctx.lineWidth = 2;
    for (let g = 0; g < size; g += 64) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, size);
      ctx.moveTo(0, g);
      ctx.lineTo(size, g);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
const _yardMatCache: Partial<Record<"syndicate" | "dating", THREE.MeshStandardMaterial>> = {};
function getYardMat(variant: "syndicate" | "dating"): THREE.MeshStandardMaterial {
  if (!_yardMatCache[variant]) {
    const tex = makeCourtyardTileTex(variant);
    tex.repeat.set(variant === "dating" ? 7 : 8, variant === "dating" ? 6 : 7);
    tex.needsUpdate = true;
    _yardMatCache[variant] = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: variant === "dating" ? 0.86 : 0.92,
      metalness: 0.03,
    });
  }
  return _yardMatCache[variant]!;
}
const CourtyardPalm3D = memo(function CourtyardPalm3D({p, scale = 1,}: {p: [number, number, number]; scale?: number;}) {
  const stoneMat = useMemo(() => stdMat("#635a52", 0.88, 0.04), []);
  const soilMat = useMemo(() => stdMat("#3d2e1e", 0.95, 0.0), []);
  const trunkMat = useMemo(() => stdMat("#7c583c", 0.9, 0.02), []);
  const frondA = useMemo(() => doubleStdMat("#15803d", 0.78), []);
  const frondB = useMemo(() => doubleStdMat("#16a34a", 0.76), []);
  const nutMat = useMemo(() => stdMat("#5b3a22", 0.74, 0.04), []);
  return (
    <group position={p} scale={scale}>
      <mesh geometry={PLANTER_RING_LATHE_GEO} material={stoneMat} castShadow receiveShadow />
      <mesh position={[0, 0.28, 0]} material={soilMat} receiveShadow><cylinderGeometry args={[0.42, 0.44, 0.08, 16]} /></mesh>
      <mesh position={[0, 0.24, 0]} geometry={COURTYARD_PALM_TRUNK_GEO} material={trunkMat} castShadow receiveShadow />
      <group position={[-0.22, 3.84, 0.16]}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const a = (i * Math.PI * 2) / 7 + 0.18;
          const tilt = i % 2 === 0 ? -0.14 : 0.1;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh geometry={PALM_FROND_ARCH_GEO} material={i % 2 === 0 ? frondA : frondB} rotation={[tilt, 0, 0]} scale={[1, 1, i % 3 === 0 ? 1.06 : 0.92]} castShadow />
            </group>
          );
        })}
        <mesh position={[0.14, -0.06, 0.06]} material={nutMat}><sphereGeometry args={[0.1, 10, 8]} /></mesh>
        <mesh position={[-0.12, -0.08, 0.11]} material={nutMat}><sphereGeometry args={[0.095, 10, 8]} /></mesh>
        <mesh position={[0.02, -0.07, -0.13]} material={nutMat}><sphereGeometry args={[0.09, 10, 8]} /></mesh>
      </group>
    </group>
  );
});
const ShadeTree3D = memo(function ShadeTree3D({p, scale = 1, blossomHex,}: {p: [number, number, number]; scale?: number; blossomHex?: string;}) {
  const stoneMat = useMemo(() => stdMat("#635a52", 0.88, 0.04), []);
  const soilMat = useMemo(() => stdMat("#3d2e1e", 0.95, 0.0), []);
  const trunkMat = useMemo(() => stdMat("#5c3d26", 0.92, 0.02), []);
  const leafDark = useMemo(() => stdMat("#166534", 0.82, 0.02), []);
  const leafMid = useMemo(() => stdMat("#15803d", 0.8, 0.02), []);
  const leafLight = useMemo(() => stdMat("#22a050", 0.78, 0.02), []);
  const blossomMat = useMemo(() => (blossomHex ? stdMat(blossomHex, 0.56, 0.04, blossomHex, 0.25) : null), [blossomHex]);
  return (
    <group position={p} scale={scale}>
      <mesh geometry={PLANTER_RING_LATHE_GEO} material={stoneMat} castShadow receiveShadow />
      <mesh position={[0, 0.28, 0]} material={soilMat} receiveShadow><cylinderGeometry args={[0.42, 0.44, 0.08, 16]} /></mesh>
      <mesh position={[0, 0.26, 0]} geometry={SHADE_TREE_TRUNK_GEO} material={trunkMat} castShadow receiveShadow />
      <group position={[0.12, 2.38, -0.06]}>
        <mesh position={[0, 0, 0]} scale={[1.05, 0.88, 1.02]} geometry={SMOOTH_CANOPY_GEO} material={leafDark} castShadow receiveShadow />
        <mesh position={[0.52, 0.26, 0.34]} scale={[0.72, 0.64, 0.72]} geometry={SMOOTH_CANOPY_GEO} material={leafMid} castShadow />
        <mesh position={[-0.5, 0.14, -0.26]} scale={[0.7, 0.62, 0.68]} geometry={SMOOTH_CANOPY_GEO} material={leafLight} castShadow />
        <mesh position={[-0.18, 0.48, 0.28]} scale={[0.64, 0.58, 0.62]} geometry={SMOOTH_CANOPY_GEO} material={leafMid} castShadow />
        {blossomMat && (
          <>
            <mesh position={[0.62, 0.48, 0.52]} material={blossomMat}><sphereGeometry args={[0.15, 10, 8]} /></mesh>
            <mesh position={[-0.52, 0.34, 0.44]} material={blossomMat}><sphereGeometry args={[0.135, 10, 8]} /></mesh>
            <mesh position={[0.12, 0.74, -0.18]} material={blossomMat}><sphereGeometry args={[0.12, 10, 8]} /></mesh>
          </>
        )}
      </group>
    </group>
  );
});
const BlockNeighborShop3D = memo(function BlockNeighborShop3D({p, w, d, h, wallHex, trimHex, awningHex, rotY = 0, isNight, withPolytank = false,}: {p: [number, number, number]; w: number; d: number; h: number; wallHex: string; trimHex: string; awningHex: string; rotY?: number; isNight: boolean; withPolytank?: boolean;}) {
  const winEmissive = isNight ? "#fbbf24" : "#fef3c7";
  const winEi = isNight ? 1.35 : 0.25;
  const winCount = Math.max(2, Math.floor(w / 2.2));
  const awningMat = useMemo(() => stdMat(awningHex, 0.66, 0.06), [awningHex]);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <RoundedPart p={[0, 0.1, 0]} s={[w + 0.35, 0.2, d + 0.35]} radius="sm" c="#474540" rough={0.9} />
      <RoundedPart p={[0, h * 0.5 + 0.18, 0]} s={[w, h, d]} radius="sm" c={wallHex} rough={0.86} />
      <RoundedPart p={[0, h * 0.52 + 0.18, 0]} s={[w + 0.14, 0.15, d + 0.14]} radius="md" c={trimHex} rough={0.78} castShadow={false} />
      <RoundedPart p={[0, h + 0.24, 0]} s={[w + 0.24, 0.28, d + 0.24]} radius="md" c={trimHex} rough={0.76} />
      <Part p={[0, h + 0.18, 0]} s={[w - 0.18, 0.1, d - 0.18]} c="#3f3d3a" metal={0.3} rough={0.72} castShadow={false} />
      <mesh position={[0, 2.02, d * 0.5 - 0.04]} scale={[w * 0.88, 0.96, 0.92]} geometry={CURVED_AWNING_GEO} material={awningMat} castShadow receiveShadow />
      <RoundedPart p={[0, 1.05, d * 0.5 + 0.03]} s={[1.35, 1.95, 0.1]} radius="sm" c="#272c33" metal={0.45} rough={0.52} castShadow={false} />
      {Array.from({ length: winCount }).map((_, wi) => {
        const frac = winCount === 1 ? 0.5 : wi / (winCount - 1);
        const wx = -w * 0.34 + w * 0.68 * frac;
        return (
          <React.Fragment key={wi}>
            <RoundedPart p={[wx, h - 0.85, d * 0.5 + 0.03]} s={[0.88, 0.95, 0.08]} radius="sm" c="#1e293b" rough={0.4} castShadow={false} />
            <RoundedPart p={[wx, h - 0.85, d * 0.5 + 0.06]} s={[0.72, 0.78, 0.04]} radius="sm" c="#fef3c7" emissive={winEmissive} ei={winEi} castShadow={false} />
          </React.Fragment>
        );
      })}
      <EmpireACUnit3D position={[-w * 0.28, h + 0.25, -d * 0.15]} scale={0.78} />
      {withPolytank && <EmpireRoofPolytank3D position={[w * 0.26, h + 0.25, -d * 0.18]} />}
    </group>
  );
});
const BistroSet3D = memo(function BistroSet3D({p, umbrellaHex, rotY = 0,}: {p: [number, number, number]; umbrellaHex: string; rotY?: number;}) {
  const umbMat = useMemo(() => doubleStdMat(umbrellaHex, 0.72), [umbrellaHex]);
  const legMat = useMemo(() => stdMat("#27272a", 0.45, 0.55), []);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[0.07, 0.24, 0.76, 16]} /><meshStandardMaterial color="#1f2937" metalness={0.65} roughness={0.38} /></mesh>
      <mesh position={[0, 0.8, 0]} castShadow receiveShadow><cylinderGeometry args={[0.64, 0.60, 0.075, 20]} /><meshStandardMaterial color="#e7e5e4" roughness={0.5} /></mesh>
      <mesh position={[0, 0.92, 0]}><cylinderGeometry args={[0.055, 0.06, 0.16, 12]} /><meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.1} /></mesh>
      <mesh position={[0, 1.45, 0]} castShadow><cylinderGeometry args={[0.036, 0.04, 2.25, 10]} /><meshStandardMaterial color="#334155" metalness={0.55} roughness={0.42} /></mesh>
      <mesh position={[0, 2.28, 0]} geometry={UMBRELLA_DOME_GEO} material={umbMat} castShadow receiveShadow />
      <mesh position={[0, 2.79, 0]} material={legMat}><sphereGeometry args={[0.06, 10, 8]} /></mesh>
      {[-0.86, 0.86].map((cx, idx) => (
        <group key={idx} position={[cx, 0, 0]} rotation={[0, idx === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <RoundedPart p={[0, 0.44, 0]} s={[0.44, 0.08, 0.44]} radius="lg" c="#7c2d12" rough={0.72} />
          <RoundedPart p={[0, 0.74, -0.18]} s={[0.44, 0.52, 0.08]} r={[-0.14, 0, 0]} radius="lg" c="#7c2d12" rough={0.72} />
          <mesh position={[0, 0.22, 0]} material={legMat} castShadow><cylinderGeometry args={[0.045, 0.14, 0.42, 10]} /></mesh>
        </group>
      ))}
    </group>
  );
});
const CourtyardFountain3D = memo(function CourtyardFountain3D({p, accentHex, isNight,}: {p: [number, number, number]; accentHex: string; isNight: boolean;}) {
  const stoneDark = useMemo(() => stdMat("#78716c", 0.78, 0.06), []);
  const stoneLight = useMemo(() => stdMat("#d6d3d1", 0.68, 0.06), []);
  const waterMat = useMemo(() => stdMat("#38bdf8", 0.15, 0.2, isNight ? accentHex : "#0284c7", isNight ? 0.55 : 0.22), [accentHex, isNight]);
  const sprayMat = useMemo(() => stdMat("#bae6fd", 0.12, 0.1, "#38bdf8", isNight ? 0.95 : 0.55), [isNight]);
  return (
    <group position={p}>
      <mesh geometry={FOUNTAIN_BASIN_LATHE_GEO} material={stoneDark} castShadow receiveShadow />
      <mesh position={[0, 0.42, 0]} material={waterMat} receiveShadow>
        <cylinderGeometry args={[1.23, 1.23, 0.06, 24]} />
      </mesh>
      <mesh geometry={FOUNTAIN_TIER_LATHE_GEO} material={stoneLight} castShadow receiveShadow />
      <mesh position={[0, 1.38, 0]} material={sprayMat}><sphereGeometry args={[0.14, 14, 12]} /></mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} rotation={[0, (i * Math.PI) / 2 + 0.4, 0]} geometry={FOUNTAIN_WATER_ARC_GEO} material={sprayMat} />
      ))}
    </group>
  );
});
const GardenLamp3D = memo(function GardenLamp3D({p, isNight, glowHex = "#fbbf24",}: {p: [number, number, number]; isNight: boolean; glowHex?: string;}) {
  const postMat = useMemo(() => stdMat("#1e293b", 0.42, 0.68), []);
  const capMat = useMemo(() => stdMat("#0f172a", 0.36, 0.7), []);
  const bulbMat = useMemo(() => stdMat("#fef3c7", 0.2, 0.05, glowHex, isNight ? 2.4 : 0.7), [glowHex, isNight]);
  return (
    <group position={p}>
      <mesh position={[0, 0.42, 0]} material={postMat} castShadow><cylinderGeometry args={[0.055, 0.09, 0.84, 12]} /></mesh>
      <mesh position={[0, 0.93, 0]} material={bulbMat}><sphereGeometry args={[0.125, 14, 12]} /></mesh>
      <mesh position={[0, 1.02, 0]} geometry={GARDEN_LAMP_CAP_GEO} material={capMat} />
    </group>
  );
});
export const InnerBlockCityContext3D = memo(function InnerBlockCityContext3D({variant, accentColor, bounds, isNight,}: {
  variant: "syndicate" | "dating";
  accentColor: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  isNight: boolean;
}) {
  const yardMat = getYardMat(variant);
  const lawnMat = useMemo(() => stdMat(isNight ? "#1a3322" : "#2d5a36", 0.94, 0.0), [isNight]);
  if (variant === "syndicate") {
    return (
      <group>
        <mesh position={[0, 0.025, 0.5]} rotation={[-Math.PI / 2, 0, 0]} material={yardMat} receiveShadow> <planeGeometry args={[30.8, 25.0]} /> </mesh>
        <Part p={[6.8, 0.034, 11.4]} s={[5.2, 0.02, 10.8]} c="#24272c" rough={0.92} castShadow={false} />
        <Part p={[6.8, 0.036, 15.6]} s={[6.2, 0.022, 2.2]} c="#2c3037" rough={0.9} castShadow={false} />
        <Part p={[4.3, 0.038, 11.4]} s={[0.12, 0.02, 10.4]} c="#eab308" rough={0.8} castShadow={false} />
        <Part p={[9.3, 0.038, 11.4]} s={[0.12, 0.02, 10.4]} c="#eab308" rough={0.8} castShadow={false} />
        <Part p={[0, 0.85, -12.2]} s={[30.6, 1.7, 0.34]} c="#57534e" rough={0.92} />
        <Part p={[-15.3, 0.78, 0.4]} s={[0.34, 1.56, 25.2]} c="#57534e" rough={0.92} />
        <Part p={[15.3, 0.78, 0.4]} s={[0.34, 1.56, 25.2]} c="#57534e" rough={0.92} />
        <Part p={[-5.6, 0.46, 12.9]} s={[19.4, 0.92, 0.32]} c="#57534e" rough={0.92} />
        <Part p={[12.4, 0.46, 12.9]} s={[5.8, 0.92, 0.32]} c="#57534e" rough={0.92} />
        {[4.1, 9.5].map((gx) => (
          <group key={gx} position={[gx, 0, 12.9]}>
            <Part p={[0, 1.05, 0]} s={[0.62, 2.1, 0.62]} c="#3f3b37" rough={0.85} />
            <Part p={[0, 1.95, 0]} s={[0.72, 0.16, 0.72]} c={accentColor} emissive={accentColor} ei={isNight ? 1.0 : 0.35} castShadow={false} />
          </group>
        ))}
        <BlockNeighborShop3D p={[-8.8, 0, -9.6]} w={8.4} d={4.2} h={3.6} wallHex="#7b6f60" trimHex="#4c453d" awningHex={accentColor} isNight={isNight} withPolytank />
        <BlockNeighborShop3D p={[7.6, 0, -9.6]} w={9.2} d={4.2} h={3.9} wallHex="#687273" trimHex="#424849" awningHex="#b45309" isNight={isNight} />
        <group position={[2.2, 0, 11.1]}>
          <Part p={[0, 1.15, 0]} s={[2.1, 2.3, 1.8]} c="#5c5750" rough={0.88} />
          <Part p={[0, 2.38, 0]} s={[2.45, 0.14, 2.15]} c="#36322e" rough={0.8} />
          <Part p={[0, 1.4, 0.92]} s={[1.2, 0.72, 0.06]} c="#fef3c7" emissive="#f59e0b" ei={isNight ? 1.2 : 0.3} castShadow={false} />
        </group>
        <group position={[7.6, 0.04, 3.2]}> <EmpireVehicle3D variant="suv" color="#18181b" rotY={Math.PI * 0.5} isNight={isNight} withRider={false} /> </group>
        <group position={[12.2, 0.04, 8.6]}><EmpireVehicle3D variant="sedan" color={accentColor} rotY={Math.PI} isNight={isNight} withRider={false} /></group>
        <group position={[-12.8, 0.04, 8.8]}> <EmpireVehicle3D variant="van" color="#334155" rotY={Math.PI * 0.5} isNight={isNight} withRider={false} /> </group>
        <group position={[-13.4, 0, -9.4]}>
          {[[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].map(([lx, lz], i) => (<Part key={i} p={[lx, 1.75, lz]} s={[0.12, 3.5, 0.12]} c="#3f3a35" metal={0.65} rough={0.6} />))}
          <Part p={[0, 3.55, 0]} s={[1.55, 0.14, 1.55]} c="#4b3522" rough={0.88} />
          <mesh position={[0, 4.42, 0]} castShadow><cylinderGeometry args={[0.68, 0.7, 1.62, 14]} /><meshStandardMaterial color="#0f2922" roughness={0.45} metalness={0.18} /></mesh>
          <mesh position={[0, 4.42, 0]}><cylinderGeometry args={[0.72, 0.72, 0.12, 14]} /><meshStandardMaterial color="#10b981" roughness={0.48} /></mesh>
        </group>
        <group position={[13.6, 0, -8.8]}>
          <Part p={[0, 2.8, 0]} s={[0.14, 5.6, 0.14]} c="#525b63" metal={0.78} rough={0.42} />
          <Part p={[0, 4.5, 0]} s={[1.05, 0.06, 0.06]} c="#94a3b8" metal={0.8} rough={0.35} />
          <mesh position={[0, 5.7, 0]}><sphereGeometry args={[0.14, 10, 10]} /><meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={2.0} /></mesh>
        </group>
        <Part p={[-7.8, 0.45, 9.6]} s={[2.1, 0.9, 1.25]} c="#6d4c2c" rough={0.88} />
        <Part p={[-5.4, 0.38, 10.1]} s={[1.35, 0.76, 1.1]} c="#495154" metal={0.35} rough={0.7} />
        <Part p={[-13.0, 0.42, -1.2]} s={[1.8, 0.84, 1.2]} c="#5c4b3a" rough={0.9} />
        <CourtyardPalm3D p={[-14.0, 0, 11.4]} scale={1.05} />
        <CourtyardPalm3D p={[13.8, 0, 11.4]} scale={0.98} />
        <ShadeTree3D p={[-13.4, 0, 4.6]} scale={0.92} />
        <ShadeTree3D p={[13.4, 0, -1.6]} scale={0.95} />
        <GardenLamp3D p={[3.4, 0, 9.5]} isNight={isNight} glowHex="#fbbf24" />
        <GardenLamp3D p={[10.1, 0, 9.5]} isNight={isNight} glowHex="#fbbf24" />
        <GardenLamp3D p={[-8.8, 0, 8.0]} isNight={isNight} glowHex="#fbbf24" />
      </group>
    );
  }
  const isSingle = bounds.maxX - bounds.minX <= 11.2;
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={lawnMat} receiveShadow> <planeGeometry args={[31.8, 25.8]} /> </mesh>
      <mesh position={[0, 0.032, 3.2]} rotation={[-Math.PI / 2, 0, 0]} material={yardMat} receiveShadow> <planeGeometry args={[isSingle ? 16.5 : 21.5, 16.2]} /> </mesh>
      <Part p={[0, 0.038, 13.4]} s={[3.2, 0.022, 6.4]} c="#8a7468" rough={0.85} castShadow={false} />
      <Part p={[12.8, 0.035, 7.3]} s={[4.6, 0.02, 18.6]} c="#2c3036" rough={0.9} castShadow={false} />
      <Part p={[12.8, 0.037, 15.6]} s={[5.6, 0.022, 2.2]} c="#32373e" rough={0.9} castShadow={false} />
      <Part p={[10.6, 0.038, 7.0]} s={[0.12, 0.02, 17.6]} c="#e2e8f0" rough={0.7} castShadow={false} />
      <Part p={[-7.8, 0.36, 12.6]} s={[12.2, 0.72, 0.38]} c="#7c6862" rough={0.86} />
      <Part p={[6.0, 0.36, 12.6]} s={[8.4, 0.72, 0.38]} c="#7c6862" rough={0.86} />
      <Part p={[-7.8, 0.68, 12.15]} s={[11.6, 0.66, 0.62]} c="#166534" rough={0.92} />
      <Part p={[6.0, 0.68, 12.15]} s={[7.8, 0.66, 0.62]} c="#166534" rough={0.92} />
      {[-1.7, 1.7].map((gx) => (
        <group key={gx} position={[gx, 0, 12.6]}>
          <Part p={[0, 0.65, 0]} s={[0.52, 1.3, 0.52]} c="#8c756e" rough={0.82} />
          <Part p={[0, 1.42, 0]} s={[0.24, 0.24, 0.24]} c="#fdf2f8" emissive={accentColor} ei={isNight ? 2.2 : 0.75} castShadow={false} />
        </group>
      ))}
      <BlockNeighborShop3D p={[-10.4, 0, -9.8]} w={8.4} d={4.8} h={4.4} wallHex="#b08b7b" trimHex="#6e544b" awningHex={accentColor} isNight={isNight} withPolytank />
      <BlockNeighborShop3D p={[0, 0, -9.8]} w={9.2} d={4.8} h={4.9} wallHex="#9e877c" trimHex="#5c4c45" awningHex="#db2777" isNight={isNight} />
      <BlockNeighborShop3D p={[10.4, 0, -9.8]} w={8.4} d={4.8} h={4.2} wallHex="#879691" trimHex="#4c5754" awningHex="#d97706" isNight={isNight} withPolytank />
      {isSingle ? (
        <>
          <BlockNeighborShop3D p={[-11.8, 0, -0.2]} w={5.6} d={6.8} h={3.6} wallHex="#a48578" trimHex="#5e4941" awningHex={accentColor} rotY={Math.PI / 2} isNight={isNight} />
          <BlockNeighborShop3D p={[11.8, 0, -1.6]} w={5.2} d={5.6} h={3.4} wallHex="#8d8290" trimHex="#4f4752" awningHex="#f59e0b" rotY={-Math.PI / 2} isNight={isNight} />
        </>
      ) : (
        <BlockNeighborShop3D p={[-13.0, 0, 0.0]} w={4.4} d={6.4} h={3.4} wallHex="#a48578" trimHex="#5e4941" awningHex={accentColor} rotY={Math.PI / 2} isNight={isNight} />
      )}
      <CourtyardFountain3D p={[0, 0.03, 7.8]} accentHex={accentColor} isNight={isNight} />
      <BistroSet3D p={[-4.6, 0.03, 7.0]} umbrellaHex={accentColor} rotY={0.35} />
      <BistroSet3D p={[4.8, 0.03, 7.0]} umbrellaHex="#f59e0b" rotY={-0.4} />
      <BistroSet3D p={[-5.2, 0.03, 10.0]} umbrellaHex="#ec4899" rotY={0.2} />
      <BistroSet3D p={[5.2, 0.03, 10.0]} umbrellaHex={accentColor} rotY={-0.25} />
      <group position={[12.8, 0.04, 6.4]}><EmpireVehicle3D variant="sedan" color={accentColor} rotY={Math.PI} isNight={isNight} withRider={false} /></group>
      <CourtyardPalm3D p={[-13.4, 0, 10.4]} scale={1.06} />
      <CourtyardPalm3D p={[-13.4, 0, 5.4]} scale={0.96} />
      <CourtyardPalm3D p={[14.4, 0, 11.4]} scale={1.02} />
      <ShadeTree3D p={[-9.2, 0, 7.2]} scale={0.94} blossomHex={accentColor} />
      <ShadeTree3D p={[9.0, 0, 5.4]} scale={0.9} blossomHex="#f472b6" />
      <ShadeTree3D p={[-8.4, 0, -5.0]} scale={0.85} blossomHex={accentColor} />
      <ShadeTree3D p={[8.4, 0, -5.0]} scale={0.85} blossomHex="#fbbf24" />
      <GardenLamp3D p={[-2.6, 0.03, 4.6]} isNight={isNight} glowHex={accentColor} />
      <GardenLamp3D p={[2.6, 0.03, 4.6]} isNight={isNight} glowHex={accentColor} />
      <GardenLamp3D p={[-2.6, 0.03, 10.6]} isNight={isNight} glowHex="#fbbf24" />
      <GardenLamp3D p={[2.6, 0.03, 10.6]} isNight={isNight} glowHex="#fbbf24" />
    </group>
  );
});
