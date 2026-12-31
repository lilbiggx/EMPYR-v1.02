import { memo, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { toon } from "./pixel";
import { getCityHillElevation } from "./TerrainCartographyAndRiverFlow";
const _vecA = new THREE.Vector3();
function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
const UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const UNIT_CYL_GEO = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
const UNIT_RING_GEO = new THREE.RingGeometry(0.72, 0.96, 20);
UNIT_RING_GEO.rotateX(-Math.PI * 0.5);
const WARDEN_DIAMOND_GEO = new THREE.OctahedronGeometry(0.24, 0);
const MAT_WARDEN_BOOTS = toon("#09090b");
const MAT_WARDEN_TROUSERS = toon("#5c5334");
const MAT_WARDEN_TUNIC = toon("#786c43");
const MAT_WARDEN_SASH = toon("#991b1b");
const MAT_WARDEN_GOLD = toon("#facc15");
const MAT_WARDEN_SKIN = toon("#4a2e19");
const MAT_WARDEN_SHADES = toon("#0ea5e9");
const MAT_WARDEN_CAP = toon("#1e293b");
const MAT_WARDEN_CLIPBOARD = toon("#e2e8f0");
const MAT_WARDEN_RING = new THREE.MeshBasicMaterial({color: "#f59e0b", transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide,});
const MAT_WARDEN_RING_ACTIVE = new THREE.MeshBasicMaterial({color: "#fde047", transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide,});
const MAT_WARDEN_QUEST_GEM = new THREE.MeshBasicMaterial({ color: "#facc15" });
const MAT_HIT_PROXY = new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false,});
export interface GuardSuspicionSnapshot {
  siteId: string;
  siteName: string;
  siteKind: "factory" | "shop";
  guardLabel: string;
  level: number;
  state: "suspicious" | "alerted";
}
export const PrisonWardenNPC3D = memo(function PrisonWardenNPC3D({
  prisonX = -126.0,
  prisonZ = -104.0,
  controlsRef,
  dialogueOpen = false,
  isInsidePrisonZone = false,
  hasReadyQuests = false,
  onPrisonZoneChange,
  onInteractWarden,
}: {
  prisonX?: number;
  prisonZ?: number;
  controlsRef: React.RefObject<any>;
  dialogueOpen?: boolean;
  isInsidePrisonZone?: boolean;
  hasReadyQuests?: boolean;
  onPrisonZoneChange?: (inside: boolean) => void;
  onInteractWarden?: () => void;
}) {
  const { camera } = useThree();
  const [hovered, setHovered] = useState(false);
  const wardenX = prisonX + 2.6;
  const wardenZ = prisonZ + 11.2;
  const groundY = useMemo(() => getCityHillElevation(wardenX, wardenZ) + 0.16, [wardenX, wardenZ]);
  const headRef = useRef<THREE.Group | null>(null);
  const rightArmRef = useRef<THREE.Group | null>(null);
  const gemRef = useRef<THREE.Mesh | null>(null);
  const torsoRef = useRef<THREE.Group | null>(null);
  const lastZoneCheckRef = useRef(0);
  const lastInsideRef = useRef<boolean | null>(null);
  const zoneCbRef = useRef(onPrisonZoneChange);
  zoneCbRef.current = onPrisonZoneChange;
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const nowMs = Date.now();
    if (nowMs - lastZoneCheckRef.current > 140) {
      lastZoneCheckRef.current = nowMs;
      const controls = controlsRef.current;
      let inside = false;
      if (controls && controls.target) {
        const tx = controls.target.x;
        const tz = controls.target.z;
        const dist = camera.position.distanceTo(controls.target);
        inside = Math.abs(tx - prisonX) <= 18.5 && Math.abs(tz - prisonZ) <= 16.5 && dist <= 76;
      }
      if (inside !== lastInsideRef.current) {lastInsideRef.current = inside; zoneCbRef.current?.(inside);}
    }
    if (torsoRef.current) {torsoRef.current.position.y = Math.sin(t * 2.2) * 0.015;}
    if (headRef.current) {
      if (dialogueOpen || isInsidePrisonZone) {
        const controls = controlsRef.current;
        if (controls && controls.target) {
          _vecA.set(controls.target.x - wardenX, 0, controls.target.z - wardenZ);
          if (_vecA.lengthSq() > 0.04) {const lookYaw = Math.atan2(_vecA.x, _vecA.z) + 0.35; headRef.current.rotation.y = THREE.MathUtils.clamp(normalizeAngle(lookYaw), -0.65, 0.65);}
        }
      } else {headRef.current.rotation.y = Math.sin(t * 0.9) * 0.25;}
    }
    if (rightArmRef.current) {
      if (dialogueOpen) {rightArmRef.current.rotation.x = -0.65 + Math.sin(t * 5.2) * 0.28; rightArmRef.current.rotation.z = -0.15 + Math.cos(t * 3.8) * 0.12;} else if (isInsidePrisonZone) {rightArmRef.current.rotation.x = -0.55 + Math.sin(t * 3.1) * 0.18; rightArmRef.current.rotation.z = -0.08;} else {rightArmRef.current.rotation.x = Math.sin(t * 1.4) * 0.08 - 0.1; rightArmRef.current.rotation.z = 0;}
    }
    if (gemRef.current) {
      gemRef.current.rotation.y = t * 2.1;
      gemRef.current.position.y = 2.05 + Math.sin(t * 3.4) * 0.09;
      const pulseScale = hasReadyQuests || isInsidePrisonZone || hovered ? 1.22 : 0.96;
      gemRef.current.scale.setScalar(pulseScale);
    }
  });
  return (
    <group
      name="prison_warden_mensah_npc"
      position={[wardenX, groundY, wardenZ]}
      rotation={[0, -0.35, 0]}
      onClick={(e) => {
        if ((e.delta || 0) > 14) return;
        e.stopPropagation();
        onInteractWarden?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {setHovered(false); document.body.style.cursor = "";}}
    >
      <mesh geometry={UNIT_RING_GEO} material={hovered || isInsidePrisonZone || dialogueOpen ? MAT_WARDEN_RING_ACTIVE : MAT_WARDEN_RING} position={[0, 0.04, 0]} scale={[1.05, 1, 1.05]} />
      <mesh geometry={UNIT_CYL_GEO} material={MAT_WARDEN_BOOTS} position={[0, 0.02, 0]} scale={[0.92, 0.04, 0.92]} />
      <group scale={0.82}>
        <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_BOOTS} position={[-0.10, 0.09, 0.02]} scale={[0.13, 0.16, 0.18]} />
        <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_BOOTS} position={[0.10, 0.09, 0.02]} scale={[0.13, 0.16, 0.18]} />
        <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_TROUSERS} position={[-0.10, 0.34, 0]} scale={[0.13, 0.38, 0.14]} />
        <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_TROUSERS} position={[0.10, 0.34, 0]} scale={[0.13, 0.38, 0.14]} />
        <group ref={torsoRef}>
          <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_TUNIC} position={[0, 0.72, 0]} scale={[0.38, 0.44, 0.22]} castShadow />
          <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_SASH} position={[0, 0.56, 0]} scale={[0.40, 0.08, 0.24]} />
          <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_GOLD} position={[-0.16, 0.94, 0]} scale={[0.10, 0.04, 0.16]} />
          <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_GOLD} position={[0.16, 0.94, 0]} scale={[0.10, 0.04, 0.16]} />
          <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_GOLD} position={[0.09, 0.79, 0.12]} scale={[0.07, 0.07, 0.03]} />
          <group position={[-0.25, 0.78, 0.06]} rotation={[-0.55, 0, 0.1]}>
            <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_TUNIC} position={[0, -0.14, 0]} scale={[0.10, 0.32, 0.10]} />
            <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_CLIPBOARD} position={[0.03, -0.28, 0.12]} scale={[0.18, 0.04, 0.24]} />
          </group>
          <group ref={rightArmRef} position={[0.25, 0.80, 0.04]}>
            <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_TUNIC} position={[0, -0.14, 0]} scale={[0.10, 0.32, 0.10]} />
            <mesh geometry={UNIT_CYL_GEO} material={MAT_WARDEN_GOLD} position={[0, -0.29, 0.18]} rotation={[Math.PI * 0.48, 0, 0]} scale={[0.045, 0.42, 0.045]} />
          </group>
          <group ref={headRef} position={[0, 1.07, 0]}>
            <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_SKIN} scale={[0.23, 0.23, 0.23]} castShadow />
            <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_SHADES} position={[-0.06, 0.02, 0.12]} scale={[0.08, 0.05, 0.03]} />
            <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_SHADES} position={[0.06, 0.02, 0.12]} scale={[0.08, 0.05, 0.03]} />
            <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_CAP} position={[0, 0.13, 0]} scale={[0.27, 0.10, 0.27]} />
            <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_GOLD} position={[0, 0.09, 0.14]} scale={[0.26, 0.035, 0.10]} />
            <mesh geometry={UNIT_BOX_GEO} material={MAT_WARDEN_GOLD} position={[0, 0.14, 0.14]} scale={[0.06, 0.06, 0.04]} />
          </group>
        </group>
      </group>
      <mesh ref={gemRef} geometry={WARDEN_DIAMOND_GEO} material={MAT_WARDEN_QUEST_GEM} position={[0, 2.05, 0]} />
      <mesh geometry={UNIT_CYL_GEO} material={MAT_HIT_PROXY} position={[0, 1.25, 0]} scale={[2.6, 2.7, 2.6]} />
    </group>
  );
});
