import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useGame } from "../../store/game";
import { useGraphicsStore } from "../../store/graphics";
import { WORKSHOP_CRAFTING, WORKSHOP_PRODUCTS } from "../../data/gameData";
import { WEAPON_UPGRADE_RECIPES, type WeaponUpgradeId } from "../../engine/weaponUpgrades";
import { PolyforkModel, POLYFORK_MODELS } from "../three/polyforkAssets";
import { PolytankStructure } from "../three/cityAssets";
import VoxelPerson from "../three/VoxelPerson";
import { EnvironmentalParticles3D } from "../three/EnvironmentalParticles3D";
import { createFarmTextureBundle } from "../farm3d/farmTextures";
import {EmpireSyncedAtmosphere, useEmpireAtmosphereState, type FacilityCameraState,} from "../farm3d/EmpireDaylightRig";
import {ObuasiClutterCluster, ObuasiMudPuddle, ObuasiRoofWeights, ObuasiSodiumPole, ObuasiTarpLeanTo, clampBadgeCoords,} from "./ObuasiGhettoProps";
import type { FacilitySelection } from "./FacilityContextualDrawer";
export const FORGE_CENTER: [number, number, number] = [0.2, 0.85, 0.2];
export const FORGE_ARMORY_POS: [number, number, number] = [5.7, 0.4, -0.8];
export const INDOOR_FORGE_CENTER: [number, number, number] = [0.2, 0.7, 0.1];
export const INDOOR_FORGE_ARMORY_POS: [number, number, number] = [3.35, 0.2, -1.15];
export const FORGE_BENCH_SLOTS: { idx: number; x: number; y: number; z: number }[] = [
  { idx: 0, x: -4.1, y: 0.2, z: 3.1 },
  { idx: 1, x: -1.1, y: 0.2, z: 3.1 },
  { idx: 2, x: 1.9, y: 0.2, z: 3.1 },
  { idx: 3, x: -4.1, y: 0.2, z: -1.1 },
  { idx: 4, x: -1.1, y: 0.2, z: -1.1 },
  { idx: 5, x: 1.9, y: 0.2, z: -1.1 },
];
export const SINGLE_FORGE_BENCH_SLOTS: { idx: number; x: number; y: number; z: number }[] = [{ idx: 0, x: -0.9, y: 0.2, z: 0.9 },];
const SMITH_LOOKS = [
  {skin: "#5e331c", top: "#7c2d12", bottom: "#27272a", shoes: "#291a10", hairStyle: "fade", hat: { model: "beanie", color: "#18181b" }, shoeStyle: "boots", build: "athletic", height: "regular",},
  {skin: "#6b3e26", top: "#991b1b", bottom: "#3f3f46", shoes: "#291a10", hairStyle: "fade", hat: null, shoeStyle: "boots", build: "regular", height: "regular",},
];
const _dummy = new THREE.Object3D();
const _proj = new THREE.Vector3();
const _color = new THREE.Color();
interface BlacksmithForgeSceneProps {
  selection: FacilitySelection;
  onSelectSlot: (idx: number) => void;
  onSelectHub: () => void;
  camRef: React.MutableRefObject<FacilityCameraState>;
  isDragGestureRef: React.MutableRefObject<boolean>;
  labelAnchorsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  now: number;
  benchesOverride?: any[] | null;
  maxBenches?: number;
  benchSlots?: { idx: number; x: number; y: number; z: number }[];
  indoorRoom?: boolean;
}
function ForgeCameraRig({camRef, labelAnchorsRef, benchSlots, armoryPos, hubLabelYOffset,}: {
  camRef: React.MutableRefObject<FacilityCameraState>;
  labelAnchorsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  benchSlots: { idx: number; x: number; y: number; z: number }[];
  armoryPos: [number, number, number];
  hubLabelYOffset: number;
}) {
  const { camera, size } = useThree();
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const c = camRef.current;
    c.yaw = THREE.MathUtils.damp(c.yaw, c.targetYaw, 9, dt);
    c.pitch = THREE.MathUtils.damp(c.pitch, c.targetPitch, 9, dt);
    c.dist = THREE.MathUtils.damp(c.dist, c.targetDist, 9, dt);
    c.targetX = THREE.MathUtils.damp(c.targetX, c.desiredTargetX, 7, dt);
    c.targetY = THREE.MathUtils.damp(c.targetY, c.desiredTargetY, 7, dt);
    c.targetZ = THREE.MathUtils.damp(c.targetZ, c.desiredTargetZ, 7, dt);
    const aspect = Math.max(0.45, size.width / Math.max(1, size.height));
    const aspectBoost = aspect < 0.9 ? THREE.MathUtils.clamp(0.92 / aspect, 1.0, 1.56) : 1.0;
    const effDist = c.dist * aspectBoost;
    const horiz = Math.cos(c.pitch) * effDist;
    camera.position.set(c.targetX + Math.sin(c.yaw) * horiz, c.targetY + Math.sin(c.pitch) * effDist, c.targetZ + Math.cos(c.yaw) * horiz);
    camera.lookAt(c.targetX, c.targetY, c.targetZ);
    camera.updateMatrixWorld();
    const anchors = labelAnchorsRef.current;
    const hw = size.width * 0.5;
    const hh = size.height * 0.5;
    const hubEl = anchors.hub;
    if (hubEl) {
      _proj.set(armoryPos[0], armoryPos[1] + hubLabelYOffset - 0.15, armoryPos[2]);
      const dist = camera.position.distanceTo(_proj);
      _proj.project(camera);
      if (_proj.z > 1) {hubEl.style.opacity = "0";} else {
        const [sx, sy] = clampBadgeCoords(_proj.x * hw + hw, -_proj.y * hh + hh, size.width, size.height, 44, 72, 84);
        const s = Math.max(0.84, Math.min(1.08, 1.16 - dist * 0.011));
        hubEl.style.opacity = "1";
        hubEl.style.zIndex = String(Math.max(2, Math.min(90, Math.round((1 - _proj.z) * 90))));
        hubEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${s.toFixed(3)})`;
      }
    }
    for (let i = 0; i < benchSlots.length; i++) {
      const el = anchors[`slot_${i}`];
      if (!el) continue;
      const s = benchSlots[i];
      const ay = Number(el.dataset.ay || "1.45");
      _proj.set(s.x, s.y + ay, s.z);
      const dist = camera.position.distanceTo(_proj);
      _proj.project(camera);
      if (_proj.z > 1) {el.style.opacity = "0";} else {
        const [sx, sy] = clampBadgeCoords(_proj.x * hw + hw, -_proj.y * hh + hh, size.width, size.height, 40, 72, 84);
        const sc = Math.max(0.84, Math.min(1.08, 1.16 - dist * 0.011));
        el.style.opacity = "1";
        el.style.zIndex = String(Math.max(2, Math.min(90, Math.round((1 - _proj.z) * 90))));
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${sc.toFixed(3)})`;
      }
    }
  });
  return null;
}
function PatrollingSmiths({benchSlots, armoryPos, indoorRoom,}: {
  benchSlots: { idx: number; x: number; y: number; z: number }[];
  armoryPos: [number, number, number];
  indoorRoom?: boolean;
}) {
  const s0Ref = useRef<THREE.Group>(null);
  const s1Ref = useRef<THREE.Group>(null);
  const pose0Ref = useRef({ pose: "walk", t0: 0 });
  const pose1Ref = useRef({ pose: "walk", t0: 0 });
  const stateRef = useRef(
    indoorRoom
      ? [{ x: 1.5, z: 0.4, tx: -0.9, tz: 2.15, wait: 0.5, toHub: false, idx: 0 }, { x: 1.5, z: 0.4, tx: 1.5, tz: 0.4, wait: 99, toHub: true, idx: 0 },]
      : [{ x: 3.1, z: 0.9, tx: -1.1, tz: 1.4, wait: 0.4, toHub: false, idx: 0 }, { x: 2.9, z: -2.2, tx: -3.2, tz: -2.4, wait: 1.4, toHub: true, idx: Math.min(3, Math.max(0, benchSlots.length - 1)) },]
  );
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const refs = [s0Ref.current, s1Ref.current];
    const poses = [pose0Ref.current, pose1Ref.current];
    const count = indoorRoom ? 1 : 2;
    for (let i = 0; i < count; i++) {
      const grp = refs[i];
      if (!grp) continue;
      const st = stateRef.current[i];
      if (st.wait > 0) {
        st.wait -= dt;
        poses[i].pose = "idle";
        grp.position.set(st.x, 0.2, st.z);
        continue;
      }
      const dx = st.tx - st.x;
      const dz = st.tz - st.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.25) {
        st.wait = st.toHub ? 1.8 : 2.5;
        poses[i].pose = "idle";
        poses[i].t0 = clock.elapsedTime;
        st.toHub = !st.toHub;
        if (st.toHub) {st.tx = armoryPos[0] - (indoorRoom ? 1.55 : 2.1); st.tz = armoryPos[2] + (i === 0 ? 0.6 : -0.5);} else {
          const slot = benchSlots[st.idx % benchSlots.length] || benchSlots[0];
          st.idx = (st.idx + 1) % Math.max(1, benchSlots.length);
          st.tx = slot.x;
          st.tz = slot.z + 1.35;
        }
      } else {
        poses[i].pose = "walk";
        const step = Math.min(dist, 1.35 * dt);
        st.x += (dx / dist) * step;
        st.z += (dz / dist) * step;
        grp.position.set(st.x, 0.2, st.z);
        grp.rotation.y = Math.atan2(dx, dz);
      }
    }
  });
  return (
    <group>
      <group ref={s0Ref} position={indoorRoom ? [1.5, 0.2, 0.4] : [3.1, 0.2, 0.9]}><group rotation={[0, -Math.PI / 2, 0]}><VoxelPerson look={SMITH_LOOKS[0]} pose="walk" poseRef={pose0Ref} scale={0.65} phase={0.5} /></group></group>
      {!indoorRoom && (<group ref={s1Ref} position={[2.9, 0.2, -2.2]}><group rotation={[0, -Math.PI / 2, 0]}><VoxelPerson look={SMITH_LOOKS[1]} pose="walk" poseRef={pose1Ref} scale={0.63} phase={1.9} /></group></group>)}
    </group>
  );
}
export default function BlacksmithForgeScene3D({
  selection,
  onSelectSlot,
  onSelectHub,
  camRef,
  isDragGestureRef,
  labelAnchorsRef,
  now,
  benchesOverride = null,
  maxBenches = WORKSHOP_CRAFTING.max_benches,
  benchSlots = FORGE_BENCH_SLOTS,
  indoorRoom = false,
}: BlacksmithForgeSceneProps) {
  const armoryPos = indoorRoom ? INDOOR_FORGE_ARMORY_POS : FORGE_ARMORY_POS;
  const player = useGame((s) => s.player);
  const benches = Array.isArray(benchesOverride) ? benchesOverride : Array.isArray(player?.workshop?.benches) ? player.workshop.benches : [];
  const benchesOverrideRef = useRef<any[] | null>(benchesOverride);
  benchesOverrideRef.current = benchesOverride;
  const textures = useMemo(() => createFarmTextureBundle(), []);
  const geos = useMemo(() => {
    const plinth = new THREE.BoxGeometry(17.0, 1.2, 13.6);
    const plinthEdges = new THREE.EdgesGeometry(plinth, 25);
    const courtyard = new THREE.BoxGeometry(11.4, 0.24, 9.6);
    const courtyardEdges = new THREE.EdgesGeometry(courtyard, 25);
    const benchPad = new THREE.BoxGeometry(2.45, 0.24, 2.15);
    const benchEdges = new THREE.EdgesGeometry(benchPad, 25);
    const armoryBox = new THREE.BoxGeometry(3.2, 2.2, 3.2);
    const armoryEdges = new THREE.EdgesGeometry(armoryBox, 25);
    const roofBox = new THREE.BoxGeometry(3.85, 0.14, 3.7);
    const roofEdges = new THREE.EdgesGeometry(roofBox, 25);
    const ingotGeo = new THREE.BoxGeometry(0.68, 0.18, 0.34);
    const sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
    const beaconGeo = new THREE.OctahedronGeometry(0.32, 0);
    return {
      plinth,
      plinthEdges,
      courtyard,
      courtyardEdges,
      benchPad,
      benchEdges,
      armoryBox,
      armoryEdges,
      roofBox,
      roofEdges,
      ingotGeo,
      sparkGeo,
      beaconGeo,
      dispose: () => {
        plinth.dispose();
        plinthEdges.dispose();
        courtyard.dispose();
        courtyardEdges.dispose();
        benchPad.dispose();
        benchEdges.dispose();
        armoryBox.dispose();
        armoryEdges.dispose();
        roofBox.dispose();
        roofEdges.dispose();
        ingotGeo.dispose();
        sparkGeo.dispose();
        beaconGeo.dispose();
      },
    };
  }, []);
  const atmo = useEmpireAtmosphereState();
  const mats = useMemo(() => {
    const laterite = new THREE.MeshLambertMaterial({ map: textures.lateriteEarth, color: "#b8714e" });
    const stone = new THREE.MeshLambertMaterial({ map: textures.dirtyConcrete, color: "#8f8980" });
    const brick = new THREE.MeshLambertMaterial({ map: textures.sootBrick, color: "#b58572" });
    const wallBlock = new THREE.MeshLambertMaterial({ map: textures.cinderblockWall, color: "#969087" });
    const iron = new THREE.MeshLambertMaterial({ color: "#3d424a" });
    const timber = new THREE.MeshLambertMaterial({ map: textures.timberPlank, color: "#ad8154" });
    const roof = new THREE.MeshLambertMaterial({ map: textures.corrugatedRoof, color: "#c2bbb0" });
    const crate = new THREE.MeshLambertMaterial({ map: textures.timberPlank, color: "#8f653b" });
    const workMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
    const sparkMat = new THREE.MeshBasicMaterial({ color: "#fb923c" });
    const beaconMat = new THREE.MeshBasicMaterial({ color: "#34d399" });
    const edgeDark = new THREE.LineBasicMaterial({ color: "#181a20", transparent: true, opacity: 0.68 });
    const edgeSky = new THREE.LineBasicMaterial({ color: "#38bdf8" });
    const edgeEmerald = new THREE.LineBasicMaterial({ color: "#10b981" });
    const edgeGold = new THREE.LineBasicMaterial({ color: "#fbbf24" });
    return {
      laterite,
      stone,
      brick,
      wallBlock,
      iron,
      timber,
      roof,
      crate,
      workMat,
      sparkMat,
      beaconMat,
      edgeDark,
      edgeSky,
      edgeEmerald,
      edgeGold,
      dispose: () => {
        laterite.dispose();
        stone.dispose();
        brick.dispose();
        wallBlock.dispose();
        iron.dispose();
        timber.dispose();
        roof.dispose();
        crate.dispose();
        workMat.dispose();
        sparkMat.dispose();
        beaconMat.dispose();
        edgeDark.dispose();
        edgeSky.dispose();
        edgeEmerald.dispose();
        edgeGold.dispose();
      },
    };
  }, [textures]);
  useEffect(() => {
    return () => {
      geos.dispose();
      mats.dispose();
      textures.dispose();
      document.body.style.cursor = "auto";
    };
  }, [geos, mats, textures]);
  const ingotRef = useRef<THREE.InstancedMesh>(null);
  const sparkRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.InstancedMesh>(null);
  const hammerRefs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const nowSec = Date.now() / 1000;
    const liveBenches = Array.isArray(benchesOverrideRef.current) ? benchesOverrideRef.current : Array.isArray(useGame.getState().player?.workshop?.benches) ? useGame.getState().player.workshop.benches : [];
    const ingots = ingotRef.current;
    const sparks = sparkRef.current;
    const beacons = beaconRef.current;
    for (let i = 0; i < FORGE_BENCH_SLOTS.length; i++) {
      const slot = benchSlots[i];
      if (!slot) {
        if (ingots) {
          _dummy.position.set(0, -50, 0);
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          ingots.setMatrixAt(i, _dummy.matrix);
        }
        if (sparks) {
          for (let m = 0; m < 3; m++) {
            _dummy.position.set(0, -50, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            sparks.setMatrixAt(i * 3 + m, _dummy.matrix);
          }
        }
        if (beacons) {
          _dummy.position.set(0, -50, 0);
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          beacons.setMatrixAt(i, _dummy.matrix);
        }
        continue;
      }
      const b = i < liveBenches.length ? liveBenches[i] : null;
      const pid = b?.productId || b?.weaponId;
      const active = Boolean(pid);
      const ready = Boolean(active && b?.end && nowSec >= b.end);
      const prod = active ? WORKSHOP_PRODUCTS.find((p) => p.id === pid) : null;
      const upgradeRec = active ? WEAPON_UPGRADE_RECIPES[pid as WeaponUpgradeId] : null;
      const readyColor = prod?.color || upgradeRec?.color || "#fbbf24";
      const hGrp = hammerRefs.current[i];
      if (hGrp) {hGrp.rotation.z = active && !ready ? -0.35 + Math.abs(Math.sin(t * 5.2 + i)) * 0.85 : -0.15;}
      if (ingots) {
        if (!active) {
          _dummy.position.set(0, -50, 0);
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          ingots.setMatrixAt(i, _dummy.matrix);
        } else {
          _dummy.position.set(slot.x, slot.y + 0.94, slot.z);
          _dummy.rotation.set(0, 0.2, 0);
          _dummy.scale.set(ready ? 1.2 : 1.0, ready ? 1.3 : 1.0, ready ? 1.2 : 1.0);
          _dummy.updateMatrix();
          ingots.setMatrixAt(i, _dummy.matrix);
          _color.set(ready ? readyColor : "#f97316");
          ingots.setColorAt(i, _color);
        }
      }
      if (sparks) {
        for (let m = 0; m < 3; m++) {
          const mIdx = i * 3 + m;
          if (!active || ready) {
            _dummy.position.set(0, -50, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            sparks.setMatrixAt(mIdx, _dummy.matrix);
          } else {
            const ph = (t * 1.45 + i * 0.35 + m * 0.33) % 1;
            const ang = m * 2.1 + i;
            _dummy.position.set(slot.x + Math.cos(ang) * ph * 0.72, slot.y + 1.0 + ph * 0.95 - ph * ph * 0.4, slot.z + Math.sin(ang) * ph * 0.55);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.setScalar((1 - ph) * 1.15);
            _dummy.updateMatrix();
            sparks.setMatrixAt(mIdx, _dummy.matrix);
          }
        }
      }
      if (beacons) {
        if (ready) {
          _dummy.position.set(slot.x, slot.y + 2.15 + Math.sin(t * 3.8 + i) * 0.14, slot.z);
          _dummy.rotation.set(0, t * 2.2 + i, 0);
          _dummy.scale.set(0.85, 1.35, 0.85);
          _dummy.updateMatrix();
          beacons.setMatrixAt(i, _dummy.matrix);
        } else {
          _dummy.position.set(0, -50, 0);
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          beacons.setMatrixAt(i, _dummy.matrix);
        }
      }
    }
    if (ingots) {ingots.instanceMatrix.needsUpdate = true; if (ingots.instanceColor) ingots.instanceColor.needsUpdate = true;}
    if (sparks) sparks.instanceMatrix.needsUpdate = true;
    if (beacons) beacons.instanceMatrix.needsUpdate = true;
  });
  const handleSlotTap = (idx: number, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGestureRef.current) return;
    onSelectSlot(idx);
  };
  const handleHubTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGestureRef.current) return;
    onSelectHub();
  };
  const lowGraphics = useGraphicsStore.getState().lowGraphics;
  return (
    <>
      {indoorRoom ? (
        <>
          <color attach="background" args={["#0c0f16"]} />
          <hemisphereLight args={["#f5d9b0", "#1f242e", lowGraphics ? 1.28 : 0.92]} />
          <directionalLight position={[4, 10, 6]} intensity={0.95} color="#fff1dc" castShadow={!lowGraphics} />
          {!lowGraphics && (
            <>
              <pointLight position={[0.2, 4.1, 0.6]} color="#fde68a" intensity={16} distance={15} decay={1.6} />
              <pointLight position={[-0.9, 1.85, -2.1]} color="#fb923c" intensity={18} distance={12} decay={1.7} />
            </>
          )}
        </>
      ) : (
        <>
          <EmpireSyncedAtmosphere />
          {!lowGraphics && (<pointLight position={[-1.1, 2.1, -3.5]} color="#fb923c" intensity={atmo.isNight ? 14.5 : 5.2} distance={16} decay={1.8} />)}
        </>
      )}
      <ForgeCameraRig camRef={camRef} labelAnchorsRef={labelAnchorsRef} benchSlots={benchSlots} armoryPos={armoryPos} hubLabelYOffset={indoorRoom ? 2.55 : 3.15} />
      <group>
        {indoorRoom ? (
          <>
            <mesh position={[0.2, -0.35, 0.2]} material={mats.iron}><boxGeometry args={[10.8, 0.7, 9.2]} /></mesh>
            <mesh position={[0.2, 0.1, 0.2]} material={mats.stone}><boxGeometry args={[10.2, 0.2, 8.6]} /></mesh>
            <mesh position={[-0.9, 0.21, 0.9]} rotation={[-Math.PI / 2, 0, 0]}> <planeGeometry args={[3.4, 2.8]} /> <meshBasicMaterial color="#181b22" transparent opacity={0.48} /> </mesh>
            <mesh position={[0.2, 2.35, -4.1]} material={mats.wallBlock}><boxGeometry args={[10.6, 4.5, 0.42]} /></mesh>
            <mesh position={[-4.9, 2.35, 0.2]} material={mats.wallBlock}><boxGeometry args={[0.42, 4.5, 8.8]} /></mesh>
            <mesh position={[0.2, 0.36, 4.5]} material={mats.wallBlock}><boxGeometry args={[10.6, 0.48, 0.34]} /></mesh>
            <mesh position={[5.3, 0.36, 0.2]} material={mats.wallBlock}><boxGeometry args={[0.34, 0.48, 8.8]} /></mesh>
            {[-2.2, 0.4, 2.9].map((rz, i) => (<mesh key={`beam_${i}`} position={[0.2, 4.35, rz]} material={mats.iron}> <boxGeometry args={[10.2, 0.18, 0.2]} /> </mesh>))}
            <group position={[0.2, 4.25, 0.4]}>
              <mesh position={[0, -0.35, 0]} material={mats.iron}><cylinderGeometry args={[0.03, 0.03, 0.7, 6]} /></mesh>
              <mesh position={[0, -0.72, 0]} material={mats.iron}><coneGeometry args={[0.42, 0.24, 10]} /></mesh>
              <mesh position={[0, -0.84, 0]}><sphereGeometry args={[0.14, 10, 10]} /><meshBasicMaterial color="#fef08a" /></mesh>
            </group>
            <group position={[2.6, 2.85, -3.86]}>
              <mesh><boxGeometry args={[2.1, 1.05, 0.08]} /><meshBasicMaterial color={atmo.isNight ? "#172554" : "#bae6fd"} /></mesh>
              {[-0.7, -0.35, 0, 0.35, 0.7].map((bx, bi) => (<mesh key={bi} position={[bx, 0, 0.06]} material={mats.iron}> <boxGeometry args={[0.06, 1.1, 0.06]} /> </mesh>))}
              <mesh position={[0, 0.56, 0.05]} material={mats.iron}><boxGeometry args={[2.24, 0.1, 0.14]} /></mesh>
              <mesh position={[0, -0.56, 0.05]} material={mats.iron}><boxGeometry args={[2.24, 0.1, 0.14]} /></mesh>
            </group>
            <group position={[-0.9, 0.2, -3.1]}>
              <mesh position={[0, 0.95, 0]} material={mats.brick}><boxGeometry args={[2.9, 1.9, 1.45]} /></mesh>
              <mesh position={[0, 2.35, 0.08]} material={mats.iron}><coneGeometry args={[1.65, 1.05, 4]} /></mesh>
              <mesh position={[0, 3.5, 0]} material={mats.iron}><cylinderGeometry args={[0.38, 0.44, 1.8, 8]} /></mesh>
              <mesh position={[0, 0.85, 0.74]}><boxGeometry args={[1.55, 0.92, 0.1]} /><meshBasicMaterial color="#fb923c" /></mesh>
              <mesh position={[0, 0.7, 0.78]}><boxGeometry args={[1.1, 0.58, 0.1]} /><meshBasicMaterial color="#fde047" /></mesh>
            </group>
            <group position={[-4.25, 0.2, 0.45]}>
              <mesh position={[0, 1.35, 0]} material={mats.iron}><boxGeometry args={[0.72, 2.7, 3.8]} /></mesh>
              {[-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5].map((rz, ri) => (<mesh key={ri} position={[0.38, 1.35, rz]} material={mats.iron}> <boxGeometry args={[0.06, 2.55, 0.06]} /> </mesh>))}
              {[0.75, 1.35, 1.95].map((ry, wi) => (<mesh key={wi} position={[0.18, ry, 0]}> <boxGeometry args={[0.14, 0.14, 2.8]} /> <meshLambertMaterial color="#18181b" /> </mesh>))}
            </group>
            <group position={[-3.3, 0.2, -2.75]}>
              <mesh position={[0, 0.52, 0]}><cylinderGeometry args={[0.42, 0.44, 1.04, 12]} /><meshLambertMaterial color="#0369a1" /></mesh>
              <mesh position={[0, 0.98, 0]}><cylinderGeometry args={[0.36, 0.36, 0.08, 12]} /><meshBasicMaterial color="#38bdf8" /></mesh>
            </group>
            <group position={[-3.6, 0.2, 3.25]}>
              <mesh position={[0, 0.34, 0]}><boxGeometry args={[1.25, 0.68, 0.85]} /><meshLambertMaterial color="#3f5a36" /></mesh>
              <mesh position={[0.08, 0.92, -0.04]} rotation={[0, 0.14, 0]}><boxGeometry args={[0.98, 0.48, 0.68]} /><meshLambertMaterial color="#4f6d43" /></mesh>
            </group>
            <mesh position={[1.45, 0.48, -3.25]}><boxGeometry args={[0.38, 0.56, 0.26]} /><meshLambertMaterial color="#dc2626" /></mesh>
            <mesh position={[4.15, 0.46, 2.65]} material={mats.crate}><boxGeometry args={[0.95, 0.52, 0.95]} /></mesh>
          </>
        ) : (
          <>
            <mesh position={[0.2, -0.6, 0.2]} geometry={geos.plinth} material={mats.laterite} />
            <lineSegments position={[0.2, -0.6, 0.2]} geometry={geos.plinthEdges} material={mats.edgeDark} />
            <mesh position={[-1.1, 0.12, 0.8]} geometry={geos.courtyard} material={mats.stone} />
            <lineSegments position={[-1.1, 0.12, 0.8]} geometry={geos.courtyardEdges} material={mats.edgeDark} />
            <group position={[-1.1, 0.2, -4.6]}>
              <mesh position={[0, 1.35, 0]} material={mats.brick}><boxGeometry args={[4.4, 2.7, 1.8]} /></mesh>
              <mesh position={[0, 3.6, 0]} material={mats.brick}><cylinderGeometry args={[0.55, 0.82, 2.2, 8]} /></mesh>
              <mesh position={[0, 0.9, 0.92]}><boxGeometry args={[1.9, 1.15, 0.12]} /><meshBasicMaterial color="#fb923c" /></mesh>
              <mesh position={[0, 0.72, 0.96]}><boxGeometry args={[1.35, 0.72, 0.12]} /><meshBasicMaterial color="#fde047" /></mesh>
            </group>
          </>
        )}
        {benchSlots.map((slot) => {
          const isUnlocked = slot.idx < benches.length;
          const isNextUnlock = slot.idx === benches.length && benches.length < maxBenches;
          const b = isUnlocked ? benches[slot.idx] : null;
          const pid = b?.productId || b?.weaponId;
          const active = Boolean(pid);
          const ready = Boolean(active && b?.end && now >= b.end);
          const isSelected = selection?.kind === "slot" && selection.idx === slot.idx;
          return (
            <group
              key={`forge_slot_${slot.idx}`}
              position={[slot.x, slot.y, slot.z]}
              onClick={(e) => handleSlotTap(slot.idx, e)}
              onPointerOver={() => {document.body.style.cursor = "pointer";}}
              onPointerOut={() => {document.body.style.cursor = "auto";}}
            >
              <mesh position={[0, 0.6, 0]} visible={false}><boxGeometry args={[2.55, 1.25, 2.25]} /><meshBasicMaterial transparent opacity={0} /></mesh>
              {!isUnlocked && !isNextUnlock && (
                <group>
                  <mesh position={[-0.35, 0.22, 0.15]} rotation={[0.1, 0.4, 0]} material={mats.iron}><boxGeometry args={[0.85, 0.36, 0.55]} /></mesh>
                  <mesh position={[0.4, 0.18, -0.22]} rotation={[0, -0.5, 0.1]} material={mats.crate}><boxGeometry args={[0.68, 0.34, 0.65]} /></mesh>
                </group>
              )}
              {isNextUnlock && (
                <group>
                  <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}> <planeGeometry args={[2.4, 2.1]} /> <meshBasicMaterial color="#10b981" transparent opacity={0.38} depthWrite={false} /> </mesh>
                  <lineSegments position={[0, 0.16, 0]} geometry={geos.benchEdges} material={mats.edgeEmerald} />
                  {[[-1.12, -0.96], [1.12, -0.96], [-1.12, 0.96], [1.12, 0.96],].map(([cx, cz], ci) => (<mesh key={ci} position={[cx, 0.26, cz]} material={mats.beaconMat}> <boxGeometry args={[0.11, 0.42, 0.11]} /> </mesh>))}
                </group>
              )}
              {isUnlocked && (
                <group>
                  <mesh position={[0, 0.12, 0]} geometry={geos.benchPad} material={mats.timber} />
                  <lineSegments position={[0, 0.12, 0]} geometry={geos.benchEdges} material={isSelected ? mats.edgeGold : ready ? mats.edgeEmerald : !active ? mats.edgeSky : mats.edgeDark} />
                  <mesh position={[0, 0.45, 0]} material={mats.timber}><cylinderGeometry args={[0.45, 0.52, 0.52, 8]} /></mesh>
                  <mesh position={[0, 0.78, 0]} material={mats.iron}><boxGeometry args={[1.15, 0.24, 0.55]} /></mesh>
                  <group ref={(el) => {hammerRefs.current[slot.idx] = el;}} position={[0.72, 1.05, 0]} >
                    <mesh position={[-0.35, 0, 0]} material={mats.timber}><boxGeometry args={[0.72, 0.08, 0.08]} /></mesh>
                    <mesh position={[-0.72, -0.04, 0]} material={mats.iron}><boxGeometry args={[0.24, 0.34, 0.22]} /></mesh>
                  </group>
                </group>
              )}
            </group>
          );
        })}
        <instancedMesh ref={ingotRef} args={[geos.ingotGeo, mats.workMat, 6]} frustumCulled={false} />
        <instancedMesh ref={sparkRef} args={[geos.sparkGeo, mats.sparkMat, 18]} frustumCulled={false} />
        <instancedMesh ref={beaconRef} args={[geos.beaconGeo, mats.beaconMat, 6]} frustumCulled={false} />
        {indoorRoom ? (
          <group position={armoryPos} onClick={handleHubTap} onPointerOver={() => {document.body.style.cursor = "pointer";}} onPointerOut={() => {document.body.style.cursor = "auto";}} >
            <mesh position={[0, 0.52, 0]} material={mats.timber}><boxGeometry args={[2.1, 1.04, 2.6]} /></mesh>
            <mesh position={[0.55, 1.42, -0.6]} material={mats.iron}><boxGeometry args={[0.92, 1.55, 1.25]} /></mesh>
            <mesh position={[-0.35, 1.16, 0.45]}><boxGeometry args={[0.78, 0.26, 0.56]} /><meshLambertMaterial color="#3f5a36" /></mesh>
            <mesh position={[-0.35, 1.06, -0.45]}> <boxGeometry args={[0.62, 0.06, 0.82]} /> <meshBasicMaterial color={selection?.kind === "hub" ? "#fbbf24" : "#38bdf8"} /> </mesh>
          </group>
        ) : (
          <group position={armoryPos} onClick={handleHubTap} onPointerOver={() => {document.body.style.cursor = "pointer";}} onPointerOut={() => {document.body.style.cursor = "auto";}} >
            <mesh position={[0, 0.85, 0]} geometry={geos.armoryBox} material={mats.wallBlock} />
            <lineSegments position={[0, 0.85, 0]} geometry={geos.armoryEdges} material={selection?.kind === "hub" ? mats.edgeGold : mats.edgeDark} />
            <mesh position={[0, 2.04, 0]} rotation={[0, 0, -0.14]} geometry={geos.roofBox} material={mats.roof} />
            <lineSegments position={[0, 2.04, 0]} rotation={[0, 0, -0.14]} geometry={geos.roofEdges} material={selection?.kind === "hub" ? mats.edgeGold : mats.edgeDark} />
            <group rotation={[0, 0, -0.14]}><ObuasiRoofWeights y={2.14} offsets={[[-0.95, -1.05], [0.9, -0.95], [-0.85, 1.0], [1.0, 0.9],]} /></group>
            <mesh position={[-1.62, 1.05, 0]}><boxGeometry args={[0.08, 0.78, 1.45]} /><meshBasicMaterial color={atmo.isNight ? "#fbbf24" : "#3a2d24"} /></mesh>
            <mesh position={[-1.85, 0.25, 0.72]} material={mats.crate}><boxGeometry args={[0.58, 0.42, 0.72]} /></mesh>
            <mesh position={[-1.85, 0.25, -0.72]} material={mats.crate}><boxGeometry args={[0.58, 0.42, 0.72]} /></mesh>
          </group>
        )}
        {!indoorRoom && (
          <>
            <ObuasiSodiumPole position={[3.3, 0.0, 5.2]} rotationY={-2.3} lampPower={atmo.lampPower} />
            <ObuasiSodiumPole position={[-6.6, 0.0, 4.1]} rotationY={0.45} lampPower={atmo.lampPower} />
            <ObuasiTarpLeanTo position={[-6.4, 0.0, 1.1]} rotationY={0.08} width={2.1} depth={2.2} height={1.65} tarpColor="#475569" />
            <ObuasiClutterCluster position={[-6.6, 0.0, -1.3]} rotationY={0.3} variant="drums" />
            <ObuasiClutterCluster position={[3.1, 0.0, -4.3]} rotationY={-0.4} variant="tires_crates" />
            <ObuasiClutterCluster position={[3.0, 0.0, 5.9]} rotationY={0.5} variant="jerrycans" />
            <ObuasiMudPuddle position={[-2.5, 0.22, 1.0]} radius={1.05} isRaining={atmo.isRaining} />
            <ObuasiMudPuddle position={[0.6, 0.22, 4.9]} radius={0.95} isRaining={atmo.isRaining} />
            <group position={[5.8, 0.0, 3.6]} rotation={[0, -0.52, 0]}><PolyforkModel id={POLYFORK_MODELS.pickup} fitLength={3.25} /></group>
            <group position={[-6.4, 0.0, -3.5]} scale={1.8}><PolytankStructure x={0} y={0} z={0} color="#0284c7" /></group>
            {[[-5.4, 0.0, -5.6], [3.4, 0.0, -5.5], [6.8, 0.0, -5.2],].map(([px, py, pz], i) => (<group key={`fpalm_${i}`} position={[px, py, pz]} rotation={[0, i * 1.4, 0]}> <PolyforkModel id={POLYFORK_MODELS.palm} fitHeight={3.7} /> </group>))}
          </>
        )}
        <PatrollingSmiths benchSlots={benchSlots} armoryPos={armoryPos} indoorRoom={indoorRoom} />
      </group>
      <EnvironmentalParticles3D preset="forge" weather={indoorRoom ? "clear" : atmo.weather} isNight={indoorRoom ? true : atmo.isNight} nightFactor={indoorRoom ? 0.65 : atmo.nightFactor} center={[0, 1.5, 0]} bounds={indoorRoom ? [10, 4.5, 9] : [18, 8, 16]} />
    </>
  );
}
