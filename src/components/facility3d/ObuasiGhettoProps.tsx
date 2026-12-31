import { useMemo } from "react";
import * as THREE from "three";
import { useGraphicsStore } from "../../store/graphics";
export function clampBadgeCoords(
  sx: number,
  sy: number,
  width: number,
  height: number,
  padX = 64,
  padTop = 64,
  padBottom = 86
): [number, number] {
  const cx = Math.max(padX, Math.min(Math.max(padX, width - padX), sx));
  const cy = Math.max(padTop, Math.min(Math.max(padTop, height - padBottom), sy));
  return [cx, cy];
}
export function ObuasiSodiumPole({position, rotationY = 0, lampPower = 0, height = 4.2, withPointLight = true,}: {position: [number, number, number]; rotationY?: number; lampPower: number; height?: number; withPointLight?: boolean;}) {
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const lit = lampPower > 0.12;
  return (
    <group position={position} rotation={[0.03, rotationY, -0.025]}>
      <mesh position={[0, height * 0.5, 0]}> <cylinderGeometry args={[0.09, 0.13, height, 6]} /> <meshLambertMaterial color="#3c2b1e" /> </mesh>
      <mesh position={[0, 0.18, 0]}><cylinderGeometry args={[0.2, 0.24, 0.36, 6]} /><meshLambertMaterial color="#58544d" /></mesh>
      <mesh position={[0, height - 0.52, 0]}> <boxGeometry args={[0.92, 0.08, 0.08]} /> <meshLambertMaterial color="#4b3a2c" /> </mesh>
      <mesh position={[0.48, height - 0.18, 0]} rotation={[0, 0, 0.22]}> <boxGeometry args={[1.05, 0.06, 0.06]} /> <meshLambertMaterial color="#5c564f" /> </mesh>
      <mesh position={[0.92, height - 0.12, 0]}> <boxGeometry args={[0.42, 0.1, 0.24]} /> <meshLambertMaterial color="#4a392e" /> </mesh>
      <mesh position={[0.92, height - 0.2, 0]}> <boxGeometry args={[0.28, 0.08, 0.16]} /> <meshBasicMaterial color={lit ? "#ffd078" : "#94928b"} /> </mesh>
      {lit && (
        <mesh position={[0.92, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}> <circleGeometry args={[2.5, 16]} /> <meshBasicMaterial color="#f59e0b" transparent opacity={0.14 * lampPower} depthWrite={false} /> </mesh>
      )}
      {!lowGraphics && withPointLight && lit && (<pointLight position={[0.92, height - 0.45, 0]} color="#ffb74d" intensity={11.5 * lampPower} distance={13.5} decay={1.8} />)}
    </group>
  );
}
export function ObuasiRoofWeights({y, offsets,}: {y: number; offsets: [number, number][];}) {
  return (
    <group>
      {offsets.map(([ox, oz], idx) =>
        idx % 2 === 0 ? (
          <mesh key={`tire_${idx}`} position={[ox, y + 0.08, oz]} rotation={[Math.PI / 2, 0, idx * 0.7]} > <torusGeometry args={[0.22, 0.08, 6, 10]} /> <meshLambertMaterial color="#232426" /> </mesh>
        ) : (
          <mesh key={`blk_${idx}`} position={[ox, y + 0.1, oz]} rotation={[0, idx * 0.5, 0]}> <boxGeometry args={[0.32, 0.18, 0.2]} /> <meshLambertMaterial color="#67635b" /> </mesh>
        )
      )}
    </group>
  );
}
export function ObuasiClutterCluster({position, rotationY = 0, variant = "drums",}: {position: [number, number, number]; rotationY?: number; variant?: "drums" | "tires_crates" | "jerrycans";}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {variant === "drums" && (
        <>
          <mesh position={[0, 0.44, 0]}><cylinderGeometry args={[0.28, 0.28, 0.88, 9]} /><meshLambertMaterial color="#6e361e" /></mesh>
          <mesh position={[0.62, 0.44, 0.14]}><cylinderGeometry args={[0.28, 0.28, 0.88, 9]} /><meshLambertMaterial color="#2b4f6e" /></mesh>
          <mesh position={[0.24, 0.27, 0.62]} rotation={[Math.PI / 2, 0.4, 0.25]}> <cylinderGeometry args={[0.26, 0.26, 0.84, 9]} /> <meshLambertMaterial color="#2f3032" /> </mesh>
          <mesh position={[-0.44, 0.46, 0.08]} rotation={[0.18, 0.25, -0.35]}><boxGeometry args={[0.05, 0.98, 0.86]} /><meshLambertMaterial color="#6e5a4a" /></mesh>
        </>
      )}
      {variant === "tires_crates" && (
        <>
          <mesh position={[0, 0.07, 0]} rotation={[0, 0.15, 0]}><boxGeometry args={[1.1, 0.14, 0.82]} /><meshLambertMaterial color="#5f4229" /></mesh>
          <mesh position={[-0.25, 0.22, -0.05]} rotation={[Math.PI / 2, 0, 0]}> <torusGeometry args={[0.24, 0.09, 6, 10]} /> <meshLambertMaterial color="#222326" /> </mesh>
          <mesh position={[-0.22, 0.39, -0.02]} rotation={[Math.PI / 2, 0.1, 0]}> <torusGeometry args={[0.24, 0.09, 6, 10]} /> <meshLambertMaterial color="#282a2e" /> </mesh>
          <mesh position={[0.38, 0.36, 0.14]} rotation={[0, -0.25, 0]}><boxGeometry args={[0.56, 0.48, 0.46]} /><meshLambertMaterial color="#6a492b" /></mesh>
          <mesh position={[0.88, 0.12, -0.22]} rotation={[0, 0.6, 0.1]}><boxGeometry args={[0.36, 0.22, 0.22]} /><meshLambertMaterial color="#68645c" /></mesh>
        </>
      )}
      {variant === "jerrycans" && (
        <>
          <mesh position={[0, 0.24, 0]} rotation={[0, 0.2, 0]}><boxGeometry args={[0.26, 0.46, 0.34]} /><meshLambertMaterial color="#c9971e" /></mesh>
          <mesh position={[0.34, 0.24, 0.12]} rotation={[0, -0.35, 0]}><boxGeometry args={[0.26, 0.46, 0.34]} /><meshLambertMaterial color="#b58316" /></mesh>
          <mesh position={[0.14, 0.24, -0.32]} rotation={[0, 0.8, 0]}><boxGeometry args={[0.24, 0.44, 0.32]} /><meshLambertMaterial color="#2e5a78" /></mesh>
          <mesh position={[-0.42, 0.12, 0.15]} rotation={[0, 0.3, 0]}><boxGeometry args={[0.38, 0.22, 0.2]} /><meshLambertMaterial color="#5e5a53" /></mesh>
        </>
      )}
    </group>
  );
}
export function ObuasiTarpLeanTo({position, rotationY = 0, width = 2.6, depth = 2.0, height = 1.85, tarpColor = "#2c5b82",}: {position: [number, number, number]; rotationY?: number; width?: number; depth?: number; height?: number; tarpColor?: string;}) {
  const hw = width * 0.46;
  const hd = depth * 0.46;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[[-hw, -hd, height + 0.16], [hw, -hd, height + 0.16], [-hw, hd, height - 0.18], [hw, hd, height - 0.18],].map(([px, pz, ph], idx) => (<mesh key={`pole_${idx}`} position={[px, ph * 0.5, pz]}> <cylinderGeometry args={[0.055, 0.068, ph, 6]} /> <meshLambertMaterial color="#523720" /> </mesh>))}
      <mesh position={[0, height, 0]} rotation={[0.16, 0, 0.02]}> <boxGeometry args={[width + 0.2, 0.06, depth + 0.2]} /> <meshLambertMaterial color={tarpColor} /> </mesh>
    </group>
  );
}
export function ObuasiMudPuddle({position, radius = 1.25, isRaining = false,}: {position: [number, number, number]; radius?: number; isRaining?: boolean;}) {
  const scale = isRaining ? 1.18 : 0.92;
  const mat = useMemo(() => new THREE.MeshLambertMaterial({color: isRaining ? "#4c3b29" : "#5a3d26", transparent: true, opacity: isRaining ? 0.78 : 0.52, depthWrite: false,}), [isRaining]);
  return (<mesh position={[position[0], position[1] + 0.025, position[2]]} rotation={[-Math.PI / 2, 0, 0.35]} scale={[scale, scale * 0.72, 1]} material={mat} > <circleGeometry args={[radius, 14]} /> </mesh>);
}
