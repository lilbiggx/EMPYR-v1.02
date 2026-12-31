import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useGame } from "../../store/game";
import { useGraphicsStore } from "../../store/graphics";
import { METHLAB, METHLAB_PRODUCTS } from "../../data/gameData";
import { PolyforkModel, POLYFORK_MODELS } from "../three/polyforkAssets";
import { PolytankStructure } from "../three/cityAssets";
import VoxelPerson from "../three/VoxelPerson";
import { EnvironmentalParticles3D } from "../three/EnvironmentalParticles3D";
import { createFarmTextureBundle } from "../farm3d/farmTextures";
import {EmpireSyncedAtmosphere, useEmpireAtmosphereState, type FacilityCameraState,} from "../farm3d/EmpireDaylightRig";
import {ObuasiClutterCluster, ObuasiMudPuddle, ObuasiRoofWeights, ObuasiSodiumPole, ObuasiTarpLeanTo, clampBadgeCoords,} from "./ObuasiGhettoProps";
import type { FacilitySelection } from "./FacilityContextualDrawer";
export const LAB_CENTER: [number, number, number] = [0.2, 0.8, 0.2];
export const LAB_VAULT_POS: [number, number, number] = [5.5, 0.5, -1.2];
export const LAB_STATION_SLOTS: { idx: number; x: number; y: number; z: number }[] = [
  { idx: 0, x: -3.1, y: 0.2, z: 2.8 },
  { idx: 1, x: 0.7, y: 0.2, z: 2.8 },
  { idx: 2, x: -3.1, y: 0.2, z: -1.6 },
  { idx: 3, x: 0.7, y: 0.2, z: -1.6 },
];
const CHEMIST_LOOKS = [
  {skin: "#6b3e26", top: "#facc15", bottom: "#eab308", shoes: "#18181b", hairStyle: "fade", hat: { model: "beanie", color: "#0284c7" }, shoeStyle: "boots", build: "regular", height: "regular",},
  {skin: "#542d1a", top: "#e2e8f0", bottom: "#334155", shoes: "#18181b", hairStyle: "braids", hat: { model: "cap", color: "#0369a1" }, shoeStyle: "boots", build: "regular", height: "regular", female: true,},
];
const _dummy = new THREE.Object3D();
const _proj = new THREE.Vector3();
const _color = new THREE.Color();
interface SynthesisLabSceneProps {
  scopedSiteKey: string | null;
  indoorRoom?: boolean;
  maxSlots?: number;
  selection: FacilitySelection;
  onSelectSlot: (idx: number) => void;
  onSelectHub: () => void;
  camRef: React.MutableRefObject<FacilityCameraState>;
  isDragGestureRef: React.MutableRefObject<boolean>;
  labelAnchorsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  now: number;
}
function LabCameraRig({camRef, labelAnchorsRef,}: {camRef: React.MutableRefObject<FacilityCameraState>; labelAnchorsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;}) {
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
      _proj.set(LAB_VAULT_POS[0], LAB_VAULT_POS[1] + 2.95, LAB_VAULT_POS[2]);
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
    for (let i = 0; i < LAB_STATION_SLOTS.length; i++) {
      const el = anchors[`slot_${i}`];
      if (!el) continue;
      const s = LAB_STATION_SLOTS[i];
      const ay = Number(el.dataset.ay || "1.6");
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
function PatrollingChemists() {
  const c0Ref = useRef<THREE.Group>(null);
  const c1Ref = useRef<THREE.Group>(null);
  const pose0Ref = useRef({ pose: "walk", t0: 0 });
  const pose1Ref = useRef({ pose: "walk", t0: 0 });
  const stateRef = useRef([{ x: 2.9, z: 0.8, tx: -1.6, tz: 2.8, wait: 0.4, toHub: false, idx: 0 }, { x: 2.7, z: -1.6, tx: 1.9, tz: -1.6, wait: 1.5, toHub: true, idx: 2 },]);
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const refs = [c0Ref.current, c1Ref.current];
    const poses = [pose0Ref.current, pose1Ref.current];
    for (let i = 0; i < 2; i++) {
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
        st.wait = st.toHub ? 1.5 : 2.4;
        poses[i].pose = "idle";
        poses[i].t0 = clock.elapsedTime;
        st.toHub = !st.toHub;
        if (st.toHub) {st.tx = LAB_VAULT_POS[0] - 2.2; st.tz = LAB_VAULT_POS[2] + (i === 0 ? 0.6 : -0.5);} else {
          const slot = LAB_STATION_SLOTS[st.idx % LAB_STATION_SLOTS.length];
          st.idx = (st.idx + 1) % LAB_STATION_SLOTS.length;
          st.tx = slot.x + 1.45;
          st.tz = slot.z;
        }
      } else {
        poses[i].pose = "walk";
        const step = Math.min(dist, 1.32 * dt);
        st.x += (dx / dist) * step;
        st.z += (dz / dist) * step;
        grp.position.set(st.x, 0.2, st.z);
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - grp.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        grp.rotation.y += diff * Math.min(1, dt * 8.5);
      }
    }
  });
  return (
    <group>
      <group ref={c0Ref} position={[2.9, 0.2, 0.8]}><group rotation={[0, -Math.PI / 2, 0]}><VoxelPerson look={CHEMIST_LOOKS[0]} pose="walk" poseRef={pose0Ref} scale={0.65} phase={0.4} /></group></group>
      <group ref={c1Ref} position={[2.7, 0.2, -1.6]}><group rotation={[0, -Math.PI / 2, 0]}><VoxelPerson look={CHEMIST_LOOKS[1]} pose="walk" poseRef={pose1Ref} scale={0.63} phase={2.2} /></group></group>
    </group>
  );
}
export default function SynthesisLabScene3D({scopedSiteKey, indoorRoom = false, maxSlots = METHLAB.max_benches, selection, onSelectSlot, onSelectHub, camRef, isDragGestureRef, labelAnchorsRef, now,}: SynthesisLabSceneProps) {
  const player = useGame((s) => s.player);
  const labState = scopedSiteKey ? player?.facility_sites?.methlab?.[scopedSiteKey] || { benches: [], stash: {}, up: {} } : player?.methlab || { benches: [], stash: {}, up: {} };
  const benches = labState.benches || [];
  const activeSlotDefs = useMemo(() => LAB_STATION_SLOTS.slice(0, Math.max(1, Math.min(4, maxSlots))), [maxSlots]);
  const ventLvl = Number(labState?.up?.ventilation || 0);
  const textures = useMemo(() => createFarmTextureBundle(), []);
  const geos = useMemo(() => {
    const plinth = new THREE.BoxGeometry(16.6, 1.2, 13.6);
    const plinthEdges = new THREE.EdgesGeometry(plinth, 25);
    const cleanFloor = new THREE.BoxGeometry(10.6, 0.24, 9.8);
    const cleanFloorEdges = new THREE.EdgesGeometry(cleanFloor, 25);
    const benchPad = new THREE.BoxGeometry(3.0, 0.24, 2.5);
    const benchEdges = new THREE.EdgesGeometry(benchPad, 25);
    const vaultBox = new THREE.BoxGeometry(3.4, 2.35, 3.6);
    const vaultEdges = new THREE.EdgesGeometry(vaultBox, 25);
    const roofBox = new THREE.BoxGeometry(3.85, 0.16, 4.0);
    const roofEdges = new THREE.EdgesGeometry(roofBox, 25);
    const vesselGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.9, 10);
    const bubbleGeo = new THREE.OctahedronGeometry(0.14, 0);
    const beaconGeo = new THREE.OctahedronGeometry(0.32, 0);
    return {
      plinth,
      plinthEdges,
      cleanFloor,
      cleanFloorEdges,
      benchPad,
      benchEdges,
      vaultBox,
      vaultEdges,
      roofBox,
      roofEdges,
      vesselGeo,
      bubbleGeo,
      beaconGeo,
      dispose: () => {
        plinth.dispose();
        plinthEdges.dispose();
        cleanFloor.dispose();
        cleanFloorEdges.dispose();
        benchPad.dispose();
        benchEdges.dispose();
        vaultBox.dispose();
        vaultEdges.dispose();
        roofBox.dispose();
        roofEdges.dispose();
        vesselGeo.dispose();
        bubbleGeo.dispose();
        beaconGeo.dispose();
      },
    };
  }, []);
  const atmo = useEmpireAtmosphereState();
  const mats = useMemo(() => {
    const yard = new THREE.MeshLambertMaterial({ map: textures.lateriteEarth, color: "#b56f4d" });
    const concrete = new THREE.MeshLambertMaterial({ map: textures.dirtyConcrete, color: "#9c968b" });
    const steel = new THREE.MeshLambertMaterial({ color: "#788088" });
    const steelDark = new THREE.MeshLambertMaterial({ color: "#3d424a" });
    const hazardYellow = new THREE.MeshLambertMaterial({ color: "#b88c24" });
    const brickWall = new THREE.MeshLambertMaterial({ map: textures.cinderblockWall, color: "#9c968d" });
    const roof = new THREE.MeshLambertMaterial({ map: textures.corrugatedRoof, color: "#c2bbb0" });
    const crate = new THREE.MeshLambertMaterial({ map: textures.timberPlank, color: "#ad8154" });
    const chemMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
    const bubbleMat = new THREE.MeshBasicMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.85 });
    const beaconMat = new THREE.MeshBasicMaterial({ color: "#34d399" });
    const edgeDark = new THREE.LineBasicMaterial({ color: "#181a20", transparent: true, opacity: 0.68 });
    const edgeSky = new THREE.LineBasicMaterial({ color: "#38bdf8" });
    const edgeEmerald = new THREE.LineBasicMaterial({ color: "#10b981" });
    const edgeGold = new THREE.LineBasicMaterial({ color: "#fbbf24" });
    return {
      yard,
      concrete,
      steel,
      steelDark,
      hazardYellow,
      brickWall,
      roof,
      crate,
      chemMat,
      bubbleMat,
      beaconMat,
      edgeDark,
      edgeSky,
      edgeEmerald,
      edgeGold,
      dispose: () => {
        yard.dispose();
        concrete.dispose();
        steel.dispose();
        steelDark.dispose();
        hazardYellow.dispose();
        brickWall.dispose();
        roof.dispose();
        crate.dispose();
        chemMat.dispose();
        bubbleMat.dispose();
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
  const vesselRef = useRef<THREE.InstancedMesh>(null);
  const bubbleRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.InstancedMesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const nowSec = Date.now() / 1000;
    const st = useGame.getState();
    const liveLab = scopedSiteKey ? st.player?.facility_sites?.methlab?.[scopedSiteKey] || { benches: [] } : st.player?.methlab || { benches: [] };
    const liveBenches = liveLab.benches || [];
    const vessels = vesselRef.current;
    const bubbles = bubbleRef.current;
    const beacons = beaconRef.current;
    for (let i = 0; i < LAB_STATION_SLOTS.length; i++) {
      const slot = LAB_STATION_SLOTS[i];
      const b = i < liveBenches.length ? liveBenches[i] : null;
      const active = Boolean(b?.productId);
      const ready = Boolean(active && b?.end && nowSec >= b.end);
      const prod = active ? METHLAB_PRODUCTS.find((p) => p.id === b.productId) : null;
      if (vessels) {
        for (let k = 0; k < 2; k++) {
          const vIdx = i * 2 + k;
          if (i >= liveBenches.length) {
            _dummy.position.set(0, -50, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            vessels.setMatrixAt(vIdx, _dummy.matrix);
          } else {
            const ox = k === 0 ? -0.62 : 0.62;
            const pulse = active && !ready ? 1.0 + Math.sin(t * 4.0 + i + k) * 0.05 : 1.0;
            _dummy.position.set(slot.x + ox, slot.y + 1.15, slot.z - 0.15);
            _dummy.rotation.set(0, t * (active ? 0.5 : 0), 0);
            _dummy.scale.set(pulse, active ? 1.05 : 0.85, pulse);
            _dummy.updateMatrix();
            vessels.setMatrixAt(vIdx, _dummy.matrix);
            _color.set(active ? prod?.color || "#38bdf8" : "#cbd5e1");
            vessels.setColorAt(vIdx, _color);
          }
        }
      }
      if (bubbles) {
        for (let m = 0; m < 3; m++) {
          const mIdx = i * 3 + m;
          if (!active || ready) {
            _dummy.position.set(0, -50, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            bubbles.setMatrixAt(mIdx, _dummy.matrix);
          } else {
            const phase = (t * 0.85 + i * 0.4 + m * 0.33) % 1;
            _dummy.position.set(slot.x + Math.sin(t * 2 + m * 2.1) * 0.45, slot.y + 1.55 + phase * 1.1, slot.z + Math.cos(t * 2 + m * 2.1) * 0.25);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.setScalar((1 - phase) * 1.15);
            _dummy.updateMatrix();
            bubbles.setMatrixAt(mIdx, _dummy.matrix);
          }
        }
      }
      if (beacons) {
        if (ready) {
          _dummy.position.set(slot.x, slot.y + 2.35 + Math.sin(t * 3.8 + i) * 0.14, slot.z);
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
    if (vessels) {vessels.instanceMatrix.needsUpdate = true; if (vessels.instanceColor) vessels.instanceColor.needsUpdate = true;}
    if (bubbles) bubbles.instanceMatrix.needsUpdate = true;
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
  return (
    <>
      <EmpireSyncedAtmosphere />
      {!useGraphicsStore.getState().lowGraphics && atmo.lampPower > 0.12 && (
        <pointLight position={[LAB_VAULT_POS[0] - 2.1, 2.3, LAB_VAULT_POS[2]]} color="#7dd3fc" intensity={6.5 * atmo.lampPower} distance={12} decay={1.8} />
      )}
      <LabCameraRig camRef={camRef} labelAnchorsRef={labelAnchorsRef} />
      <group>
        <mesh position={[0.2, -0.6, 0.2]} geometry={geos.plinth} material={indoorRoom ? mats.steelDark : mats.yard} />
        <lineSegments position={[0.2, -0.6, 0.2]} geometry={geos.plinthEdges} material={mats.edgeDark} />
        <mesh position={[-1.2, 0.12, 0.6]} geometry={geos.cleanFloor} material={mats.concrete} />
        <lineSegments position={[-1.2, 0.12, 0.6]} geometry={geos.cleanFloorEdges} material={mats.edgeDark} />
        <mesh position={[-1.2, 1.35, -4.4]} material={mats.brickWall}><boxGeometry args={[10.8, 2.5, 0.35]} /></mesh>
        {indoorRoom && (
          <group name="hq-indoor-lab-shell">
            <mesh position={[-6.7, 1.65, 0.6]} material={mats.brickWall}><boxGeometry args={[0.35, 3.1, 10.6]} /></mesh>
            <mesh position={[0.5, 1.65, -4.6]} material={mats.brickWall}><boxGeometry args={[14.8, 3.1, 0.35]} /></mesh>
            <mesh position={[0.5, 3.15, -4.35]} material={mats.steelDark}><boxGeometry args={[14.4, 0.22, 0.28]} /></mesh>
            <mesh position={[-6.45, 3.15, 0.6]} material={mats.steelDark}><boxGeometry args={[0.28, 0.22, 10.2]} /></mesh>
            <mesh position={[-1.2, 2.7, -4.22]}><boxGeometry args={[8.6, 0.09, 0.08]} /><meshBasicMaterial color="#38bdf8" /></mesh>
          </group>
        )}
        <mesh position={[-1.2, 0.32, 5.5]} material={mats.hazardYellow}><boxGeometry args={[10.6, 0.1, 0.22]} /></mesh>
        {activeSlotDefs.map((slot) => {
          const isUnlocked = slot.idx < benches.length;
          const isNextUnlock = slot.idx === benches.length && benches.length < maxSlots;
          const b = isUnlocked ? benches[slot.idx] : null;
          const active = Boolean(b?.productId);
          const ready = Boolean(active && b?.end && now >= b.end);
          const isSelected = selection?.kind === "slot" && selection.idx === slot.idx;
          return (
            <group
              key={`lab_slot_${slot.idx}`}
              position={[slot.x, slot.y, slot.z]}
              onClick={(e) => handleSlotTap(slot.idx, e)}
              onPointerOver={() => {document.body.style.cursor = "pointer";}}
              onPointerOut={() => {document.body.style.cursor = "auto";}}
            >
              <mesh position={[0, 0.65, 0]} visible={false}><boxGeometry args={[3.1, 1.3, 2.6]} /><meshBasicMaterial transparent opacity={0} /></mesh>
              {!isUnlocked && !isNextUnlock && (
                <group>
                  <mesh position={[-0.45, 0.4, 0.15]} material={mats.crate}><boxGeometry args={[0.9, 0.8, 0.9]} /></mesh>
                  <mesh position={[0.55, 0.32, -0.25]} material={mats.crate}><boxGeometry args={[0.75, 0.64, 0.75]} /></mesh>
                </group>
              )}
              {isNextUnlock && (
                <group>
                  <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}> <planeGeometry args={[2.95, 2.45]} /> <meshBasicMaterial color="#10b981" transparent opacity={0.38} depthWrite={false} /> </mesh>
                  <lineSegments position={[0, 0.16, 0]} geometry={geos.benchEdges} material={mats.edgeEmerald} />
                  {[[-1.4, -1.15], [1.4, -1.15], [-1.4, 1.15], [1.4, 1.15],].map(([cx, cz], ci) => (<mesh key={ci} position={[cx, 0.26, cz]} material={mats.beaconMat}> <boxGeometry args={[0.12, 0.45, 0.12]} /> </mesh>))}
                </group>
              )}
              {isUnlocked && (
                <group>
                  <mesh position={[0, 0.12, 0]} geometry={geos.benchPad} material={mats.steelDark} />
                  <lineSegments position={[0, 0.12, 0]} geometry={geos.benchEdges} material={isSelected ? mats.edgeGold : ready ? mats.edgeEmerald : !active ? mats.edgeSky : mats.edgeDark} />
                  <mesh position={[0, 0.62, 0]} material={mats.steel}><boxGeometry args={[2.4, 0.14, 1.45]} /></mesh>
                  {[[-1.05, 0.35, -0.58], [1.05, 0.35, -0.58], [-1.05, 0.35, 0.58], [1.05, 0.35, 0.58],].map(([lx, ly, lz], li) => (<mesh key={li} position={[lx, ly, lz]} material={mats.steelDark}> <boxGeometry args={[0.12, 0.54, 0.12]} /> </mesh>))}
                  <mesh position={[0, 1.72, -0.15]} material={mats.steel}><boxGeometry args={[1.95, 0.14, 0.85]} /></mesh>
                  <mesh position={[0, 1.18, -0.62]} material={mats.steelDark}><boxGeometry args={[0.14, 1.1, 0.14]} /></mesh>
                </group>
              )}
            </group>
          );
        })}
        <instancedMesh ref={vesselRef} args={[geos.vesselGeo, mats.chemMat, 8]} frustumCulled={false} />
        <instancedMesh ref={bubbleRef} args={[geos.bubbleGeo, mats.bubbleMat, 12]} frustumCulled={false} />
        <instancedMesh ref={beaconRef} args={[geos.beaconGeo, mats.beaconMat, 4]} frustumCulled={false} />
        <group position={LAB_VAULT_POS} onClick={handleHubTap} onPointerOver={() => {document.body.style.cursor = "pointer";}} onPointerOut={() => {document.body.style.cursor = "auto";}} >
          <mesh position={[0, 0.72, 0]} geometry={geos.vaultBox} material={mats.brickWall} />
          <lineSegments position={[0, 0.72, 0]} geometry={geos.vaultEdges} material={selection?.kind === "hub" ? mats.edgeGold : mats.edgeDark} />
          <mesh position={[0, 1.98, 0]} geometry={geos.roofBox} material={mats.roof} />
          <lineSegments position={[0, 1.98, 0]} geometry={geos.roofEdges} material={selection?.kind === "hub" ? mats.edgeGold : mats.edgeDark} />
          <ObuasiRoofWeights y={2.08} offsets={[[-1.1, -1.2], [1.05, -1.1], [-1.0, 1.25], [1.1, 1.15],]} />
          <mesh position={[-1.72, 0.9, 0]}><boxGeometry args={[0.08, 0.95, 1.8]} /><meshBasicMaterial color={atmo.isNight ? "#38bdf8" : "#2e485c"} /></mesh>
          {Array.from({ length: Math.max(1, ventLvl + 1) }).map((_, vi) => (<mesh key={vi} position={[-0.8 + vi * 0.75, 2.32, 0]} material={mats.steelDark}> <cylinderGeometry args={[0.26, 0.3, 0.56, 8]} /> </mesh>))}
        </group>
        {!indoorRoom && (
          <>
            <ObuasiSodiumPole position={[3.3, 0.0, 5.1]} rotationY={-2.2} lampPower={atmo.lampPower} />
            <ObuasiSodiumPole position={[-6.3, 0.0, 4.2]} rotationY={0.5} lampPower={atmo.lampPower} />
            <ObuasiTarpLeanTo position={[-5.6, 0.0, 2.7]} rotationY={0.1} width={2.3} depth={1.8} height={1.65} tarpColor="#a85524" />
            <ObuasiClutterCluster position={[-6.0, 0.0, -1.3]} rotationY={0.35} variant="drums" />
            <ObuasiClutterCluster position={[3.0, 0.0, 5.8]} rotationY={-0.6} variant="jerrycans" />
            <ObuasiClutterCluster position={[6.1, 0.0, -4.1]} rotationY={0.9} variant="tires_crates" />
            <ObuasiMudPuddle position={[2.2, 0.22, 0.6]} radius={1.1} isRaining={atmo.isRaining} />
            <ObuasiMudPuddle position={[-1.2, 0.22, 4.4]} radius={0.9} isRaining={atmo.isRaining} />
            <group position={[5.6, 0.0, 3.6]} rotation={[0, -0.5, 0]}><PolyforkModel id={POLYFORK_MODELS.deliveryVan} fitLength={3.4} /></group>
            <group position={[-6.4, 0.0, -3.2]} scale={1.9}><PolytankStructure x={0} y={0} z={0} color="#0ea5e9" /></group>
            <group position={[-6.4, 0.0, 0.6]} scale={1.65}><PolytankStructure x={0} y={0} z={0} color="#0284c7" /></group>
            {[[-5.2, 0.0, -5.6], [0.5, 0.0, -5.8], [6.4, 0.0, -5.4],].map(([px, py, pz], i) => (<group key={`lpalm_${i}`} position={[px, py, pz]} rotation={[0, i * 1.5, 0]}> <PolyforkModel id={POLYFORK_MODELS.palm} fitHeight={3.8} /> </group>))}
          </>
        )}
        <PatrollingChemists />
      </group>
      <EnvironmentalParticles3D preset="lab" weather={indoorRoom ? "clear" : atmo.weather} isNight={indoorRoom ? true : atmo.isNight} nightFactor={indoorRoom ? 0.55 : atmo.nightFactor} center={[0, 1.5, 0]} bounds={indoorRoom ? [13, 4.5, 11] : [18, 8, 16]} />
    </>
  );
}
