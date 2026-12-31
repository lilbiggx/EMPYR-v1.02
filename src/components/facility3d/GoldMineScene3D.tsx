import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useGame } from "../../store/game";
import { useGraphicsStore } from "../../store/graphics";
import { MINERALS, MINING } from "../../data/gameData";
import { PolyforkModel, POLYFORK_MODELS } from "../three/polyforkAssets";
import { PolytankStructure } from "../three/cityAssets";
import VoxelPerson from "../three/VoxelPerson";
import { EnvironmentalParticles3D } from "../three/EnvironmentalParticles3D";
import { createFarmTextureBundle } from "../farm3d/farmTextures";
import {EmpireSyncedAtmosphere, useEmpireAtmosphereState, type FacilityCameraState,} from "../farm3d/EmpireDaylightRig";
import {ObuasiClutterCluster, ObuasiMudPuddle, ObuasiRoofWeights, ObuasiSodiumPole, ObuasiTarpLeanTo, clampBadgeCoords,} from "./ObuasiGhettoProps";
import type { FacilitySelection } from "./FacilityContextualDrawer";
export const MINE_CENTER: [number, number, number] = [0.2, 0.9, 0.2];
export const MINE_SMELTER_POS: [number, number, number] = [5.6, 1.0, -0.4];
export const MINE_RIG_SLOTS: { idx: number; x: number; y: number; z: number }[] = [
  { idx: 0, x: -3.2, y: 0.0, z: 3.4 },
  { idx: 1, x: 0.8, y: 0.0, z: 3.4 },
  { idx: 2, x: -3.2, y: 1.0, z: -1.4 },
  { idx: 3, x: 0.8, y: 1.0, z: -1.4 },
];
const MINER_LOOKS = [
  {skin: "#6b3e26", top: "#d97706", bottom: "#3f3f46", shoes: "#451a03", hairStyle: "fade", hat: { model: "cap", color: "#eab308" }, shoeStyle: "boots", build: "athletic", height: "regular",},
  {skin: "#542d1a", top: "#b45309", bottom: "#27272a", shoes: "#3b2314", hairStyle: "fade", hat: { model: "beanie", color: "#f59e0b" }, shoeStyle: "boots", build: "regular", height: "regular",},
];
const _dummy = new THREE.Object3D();
const _proj = new THREE.Vector3();
const _color = new THREE.Color();
interface GoldMineSceneProps {
  scopedSiteKey: string | null;
  selection: FacilitySelection;
  onSelectSlot: (idx: number) => void;
  onSelectHub: () => void;
  camRef: React.MutableRefObject<FacilityCameraState>;
  isDragGestureRef: React.MutableRefObject<boolean>;
  labelAnchorsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  now: number;
}
function MineCameraRig({camRef, labelAnchorsRef,}: {camRef: React.MutableRefObject<FacilityCameraState>; labelAnchorsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;}) {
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
      _proj.set(MINE_SMELTER_POS[0], MINE_SMELTER_POS[1] + 2.8, MINE_SMELTER_POS[2]);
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
    for (let i = 0; i < MINE_RIG_SLOTS.length; i++) {
      const el = anchors[`slot_${i}`];
      if (!el) continue;
      const s = MINE_RIG_SLOTS[i];
      const ay = Number(el.dataset.ay || "1.5");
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
function PatrollingMiners() {
  const m0Ref = useRef<THREE.Group>(null);
  const m1Ref = useRef<THREE.Group>(null);
  const pose0Ref = useRef({ pose: "walk", t0: 0 });
  const pose1Ref = useRef({ pose: "walk", t0: 0 });
  const stateRef = useRef([{ x: 3.4, z: 0.4, tx: 1.8, tz: 3.4, wait: 0.3, toHub: false, idx: 0 }, { x: 3.2, z: -1.4, tx: -1.8, tz: -1.4, wait: 1.2, toHub: true, idx: 2 },]);
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const refs = [m0Ref.current, m1Ref.current];
    const poses = [pose0Ref.current, pose1Ref.current];
    for (let i = 0; i < 2; i++) {
      const grp = refs[i];
      if (!grp) continue;
      const st = stateRef.current[i];
      if (st.wait > 0) {
        st.wait -= dt;
        poses[i].pose = "idle";
        grp.position.set(st.x, st.z < 1.0 ? 1.0 : 0.0, st.z);
        continue;
      }
      const dx = st.tx - st.x;
      const dz = st.tz - st.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.25) {
        st.wait = st.toHub ? 1.6 : 2.2;
        poses[i].pose = "idle";
        poses[i].t0 = clock.elapsedTime;
        st.toHub = !st.toHub;
        if (st.toHub) {st.tx = MINE_SMELTER_POS[0] - 2.1; st.tz = MINE_SMELTER_POS[2] + (i === 0 ? 0.5 : -0.5);} else {
          const slot = MINE_RIG_SLOTS[st.idx % MINE_RIG_SLOTS.length];
          st.idx = (st.idx + 1) % MINE_RIG_SLOTS.length;
          st.tx = slot.x + 1.4;
          st.tz = slot.z;
        }
      } else {
        poses[i].pose = "walk";
        const step = Math.min(dist, 1.45 * dt);
        st.x += (dx / dist) * step;
        st.z += (dz / dist) * step;
        grp.position.set(st.x, st.z < 1.0 ? 1.0 : 0.0, st.z);
        grp.rotation.y = Math.atan2(dx, dz);
      }
    }
  });
  return (
    <group>
      <group ref={m0Ref} position={[3.4, 1.0, 0.4]}><group rotation={[0, -Math.PI / 2, 0]}><VoxelPerson look={MINER_LOOKS[0]} pose="walk" poseRef={pose0Ref} scale={0.65} phase={0.2} /></group></group>
      <group ref={m1Ref} position={[3.2, 1.0, -1.4]}><group rotation={[0, -Math.PI / 2, 0]}><VoxelPerson look={MINER_LOOKS[1]} pose="walk" poseRef={pose1Ref} scale={0.63} phase={1.7} /></group></group>
    </group>
  );
}
export default function GoldMineScene3D({scopedSiteKey, selection, onSelectSlot, onSelectHub, camRef, isDragGestureRef, labelAnchorsRef, now,}: GoldMineSceneProps) {
  const player = useGame((s) => s.player);
  const mineState = scopedSiteKey ? player?.facility_sites?.mining?.[scopedSiteKey] || { rigs: [], stash: {}, up: {} } : player?.mining || { rigs: [], stash: {}, up: {} };
  const rigs = mineState.rigs || [];
  const textures = useMemo(() => createFarmTextureBundle(), []);
  const geos = useMemo(() => {
    const plinth = new THREE.BoxGeometry(16.6, 1.4, 13.8);
    const plinthEdges = new THREE.EdgesGeometry(plinth, 25);
    const lowerBench = new THREE.BoxGeometry(15.6, 1.0, 6.2);
    const lowerEdges = new THREE.EdgesGeometry(lowerBench, 25);
    const midBench = new THREE.BoxGeometry(15.6, 2.0, 5.4);
    const midEdges = new THREE.EdgesGeometry(midBench, 25);
    const backRidge = new THREE.BoxGeometry(15.6, 3.0, 2.8);
    const backEdges = new THREE.EdgesGeometry(backRidge, 25);
    const padBox = new THREE.BoxGeometry(3.2, 0.24, 2.7);
    const padEdges = new THREE.EdgesGeometry(padBox, 25);
    const shedBox = new THREE.BoxGeometry(3.2, 2.1, 2.9);
    const shedEdges = new THREE.EdgesGeometry(shedBox, 25);
    const roofBox = new THREE.BoxGeometry(3.9, 0.14, 3.4);
    const roofEdges = new THREE.EdgesGeometry(roofBox, 25);
    const nuggetGeo = new THREE.DodecahedronGeometry(0.28, 0);
    const beaconGeo = new THREE.OctahedronGeometry(0.32, 0);
    return {
      plinth,
      plinthEdges,
      lowerBench,
      lowerEdges,
      midBench,
      midEdges,
      backRidge,
      backEdges,
      padBox,
      padEdges,
      shedBox,
      shedEdges,
      roofBox,
      roofEdges,
      nuggetGeo,
      beaconGeo,
      dispose: () => {
        plinth.dispose();
        plinthEdges.dispose();
        lowerBench.dispose();
        lowerEdges.dispose();
        midBench.dispose();
        midEdges.dispose();
        backRidge.dispose();
        backEdges.dispose();
        padBox.dispose();
        padEdges.dispose();
        shedBox.dispose();
        shedEdges.dispose();
        roofBox.dispose();
        roofEdges.dispose();
        nuggetGeo.dispose();
        beaconGeo.dispose();
      },
    };
  }, []);
  const atmo = useEmpireAtmosphereState();
  const mats = useMemo(() => {
    const laterite = new THREE.MeshLambertMaterial({ map: textures.lateriteEarth, color: "#bc7552" });
    const ochre = new THREE.MeshLambertMaterial({ map: textures.lateriteEarth, color: "#9e5f3e" });
    const darkRock = new THREE.MeshLambertMaterial({ color: "#5e5852" });
    const grass = new THREE.MeshLambertMaterial({ map: textures.hillsideGrass, color: "#88a168" });
    const concrete = new THREE.MeshLambertMaterial({ map: textures.dirtyConcrete, color: "#969086" });
    const timber = new THREE.MeshLambertMaterial({ map: textures.cinderblockWall, color: "#9c9489" });
    const roof = new THREE.MeshLambertMaterial({ map: textures.corrugatedRoof, color: "#c4beb5" });
    const sluiceWater = new THREE.MeshLambertMaterial({ color: "#7c5e3a" });
    const goldIngot = new THREE.MeshLambertMaterial({ color: "#e5b822" });
    const oreMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
    const beaconMat = new THREE.MeshBasicMaterial({ color: "#34d399" });
    const edgeDark = new THREE.LineBasicMaterial({ color: "#181a20", transparent: true, opacity: 0.68 });
    const edgeSky = new THREE.LineBasicMaterial({ color: "#38bdf8" });
    const edgeEmerald = new THREE.LineBasicMaterial({ color: "#10b981" });
    const edgeGold = new THREE.LineBasicMaterial({ color: "#fbbf24" });
    return {
      laterite,
      ochre,
      darkRock,
      grass,
      concrete,
      timber,
      roof,
      sluiceWater,
      goldIngot,
      oreMat,
      beaconMat,
      edgeDark,
      edgeSky,
      edgeEmerald,
      edgeGold,
      dispose: () => {
        laterite.dispose();
        ochre.dispose();
        darkRock.dispose();
        grass.dispose();
        concrete.dispose();
        timber.dispose();
        roof.dispose();
        sluiceWater.dispose();
        goldIngot.dispose();
        oreMat.dispose();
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
  const orePileRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.InstancedMesh>(null);
  const digAnimRefs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const nowSec = Date.now() / 1000;
    const st = useGame.getState();
    const liveMine = scopedSiteKey ? st.player?.facility_sites?.mining?.[scopedSiteKey] || { rigs: [] } : st.player?.mining || { rigs: [] };
    const liveRigs = liveMine.rigs || [];
    const oreInst = orePileRef.current;
    const beaconInst = beaconRef.current;
    for (let i = 0; i < MINE_RIG_SLOTS.length; i++) {
      const slot = MINE_RIG_SLOTS[i];
      const rig = i < liveRigs.length ? liveRigs[i] : null;
      const active = Boolean(rig?.mineralId);
      const ready = Boolean(active && rig?.end && nowSec >= rig.end);
      const minMeta = active ? MINERALS.find((m) => m.id === rig.mineralId) : null;
      const digGrp = digAnimRefs.current[i];
      if (digGrp) {
        if (active && !ready) {
          digGrp.rotation.y = Math.sin(t * 1.15 + i * 1.4) * 0.34;
          digGrp.rotation.x = Math.sin(t * 2.3 + i * 1.4) * 0.04;
          digGrp.position.y = 0.24 + Math.abs(Math.sin(t * 4.2 + i)) * 0.03;
        } else {
          digGrp.rotation.y = 0;
          digGrp.rotation.x = 0;
          digGrp.position.y = 0.24;
        }
      }
      if (oreInst) {
        for (let k = 0; k < 4; k++) {
          const instIdx = i * 4 + k;
          if (!active) {
            _dummy.position.set(0, -50, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            oreInst.setMatrixAt(instIdx, _dummy.matrix);
          } else {
            const ox = (k % 2 === 0 ? -0.95 : -0.58) + k * 0.08;
            const oz = k < 2 ? 0.55 : 0.88;
            const grow = ready ? 1.15 : 0.72;
            _dummy.position.set(slot.x + ox, slot.y + 0.36 + (k === 3 ? 0.16 : 0), slot.z + oz);
            _dummy.rotation.set(k * 0.4, t * (ready ? 0.6 : 0.1) + k, 0);
            _dummy.scale.setScalar(grow);
            _dummy.updateMatrix();
            oreInst.setMatrixAt(instIdx, _dummy.matrix);
            _color.set(minMeta?.color || "#facc15");
            oreInst.setColorAt(instIdx, _color);
          }
        }
      }
      if (beaconInst) {
        if (ready) {
          _dummy.position.set(slot.x, slot.y + 2.35 + Math.sin(t * 3.8 + i) * 0.14, slot.z);
          _dummy.rotation.set(0, t * 2.2 + i, 0);
          _dummy.scale.set(0.85, 1.35, 0.85);
          _dummy.updateMatrix();
          beaconInst.setMatrixAt(i, _dummy.matrix);
        } else {
          _dummy.position.set(0, -50, 0);
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          beaconInst.setMatrixAt(i, _dummy.matrix);
        }
      }
    }
    if (oreInst) {oreInst.instanceMatrix.needsUpdate = true; if (oreInst.instanceColor) oreInst.instanceColor.needsUpdate = true;}
    if (beaconInst) beaconInst.instanceMatrix.needsUpdate = true;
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
      {!useGraphicsStore.getState().lowGraphics && (<pointLight position={[MINE_SMELTER_POS[0] - 1.6, 2.5, MINE_SMELTER_POS[2]]} color="#f59e0b" intensity={atmo.isNight ? 11.5 : 3.2} distance={13.5} decay={1.8} />)}
      <MineCameraRig camRef={camRef} labelAnchorsRef={labelAnchorsRef} />
      <group>
        <mesh position={[0.2, -0.7, 0.3]} geometry={geos.plinth} material={mats.ochre} />
        <lineSegments position={[0.2, -0.7, 0.3]} geometry={geos.plinthEdges} material={mats.edgeDark} />
        <mesh position={[0.2, -0.5, 3.6]} geometry={geos.lowerBench} material={mats.laterite} />
        <lineSegments position={[0.2, -0.5, 3.6]} geometry={geos.lowerEdges} material={mats.edgeDark} />
        <mesh position={[0.2, 0.0, -1.6]} geometry={geos.midBench} material={mats.ochre} />
        <lineSegments position={[0.2, 0.0, -1.6]} geometry={geos.midEdges} material={mats.edgeDark} />
        <mesh position={[0.2, 0.5, -5.2]} geometry={geos.backRidge} material={mats.laterite} />
        <lineSegments position={[0.2, 0.5, -5.2]} geometry={geos.backEdges} material={mats.edgeDark} />
        <mesh position={[0.2, 2.02, -5.2]} rotation={[-Math.PI / 2, 0, 0]} material={mats.grass}> <planeGeometry args={[15.2, 2.5]} /> </mesh>
        <mesh position={[-1.2, 0.03, 5.75]} rotation={[-Math.PI / 2, 0, 0]} material={mats.sluiceWater}> <planeGeometry args={[11.2, 1.15]} /> </mesh>
        <mesh position={[-1.2, 0.14, 5.15]} material={mats.timber}><boxGeometry args={[11.2, 0.18, 0.16]} /></mesh>
        {MINE_RIG_SLOTS.map((slot) => {
          const isUnlocked = slot.idx < rigs.length;
          const isNextUnlock = slot.idx === rigs.length && rigs.length < MINING.max_rigs;
          const rig = isUnlocked ? rigs[slot.idx] : null;
          const active = Boolean(rig?.mineralId);
          const ready = Boolean(active && rig?.end && now >= rig.end);
          const isSelected = selection?.kind === "slot" && selection.idx === slot.idx;
          return (
            <group
              key={`mine_slot_${slot.idx}`}
              position={[slot.x, slot.y, slot.z]}
              onClick={(e) => handleSlotTap(slot.idx, e)}
              onPointerOver={() => {document.body.style.cursor = "pointer";}}
              onPointerOut={() => {document.body.style.cursor = "auto";}}
            >
              <mesh position={[0, 0.55, 0]} visible={false}><boxGeometry args={[3.3, 1.2, 2.8]} /><meshBasicMaterial transparent opacity={0} /></mesh>
              {!isUnlocked && !isNextUnlock && (
                <group>
                  <mesh position={[-0.5, 0.32, 0.2]} material={mats.darkRock}><dodecahedronGeometry args={[0.62, 0]} /></mesh>
                  <mesh position={[0.55, 0.25, -0.25]} material={mats.darkRock}><dodecahedronGeometry args={[0.48, 0]} /></mesh>
                  <mesh position={[0.1, 0.18, 0.42]} material={mats.goldIngot}><octahedronGeometry args={[0.2, 0]} /></mesh>
                </group>
              )}
              {isNextUnlock && (
                <group>
                  <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}> <planeGeometry args={[3.15, 2.65]} /> <meshBasicMaterial color="#10b981" transparent opacity={0.38} depthWrite={false} /> </mesh>
                  <lineSegments position={[0, 0.14, 0]} geometry={geos.padEdges} material={mats.edgeEmerald} />
                  {[[-1.5, -1.22], [1.5, -1.22], [-1.5, 1.22], [1.5, 1.22],].map(([cx, cz], ci) => (<mesh key={ci} position={[cx, 0.24, cz]} material={mats.beaconMat}> <boxGeometry args={[0.12, 0.45, 0.12]} /> </mesh>))}
                </group>
              )}
              {isUnlocked && (
                <group>
                  <mesh position={[0, 0.12, 0]} geometry={geos.padBox} material={mats.concrete} />
                  <lineSegments position={[0, 0.12, 0]} geometry={geos.padEdges} material={isSelected ? mats.edgeGold : ready ? mats.edgeEmerald : !active ? mats.edgeSky : mats.edgeDark} />
                  <group ref={(el) => {digAnimRefs.current[slot.idx] = el;}} position={[0.18, 0.24, -0.05]} >
                    <PolyforkModel id={POLYFORK_MODELS.excavator} fitLength={2.75} rotationY={slot.idx % 2 === 0 ? 0.55 : -0.45} />
                  </group>
                </group>
              )}
            </group>
          );
        })}
        <instancedMesh ref={orePileRef} args={[geos.nuggetGeo, mats.oreMat, 16]} frustumCulled={false} />
        <instancedMesh ref={beaconRef} args={[geos.beaconGeo, mats.beaconMat, 4]} frustumCulled={false} />
        <group position={MINE_SMELTER_POS} onClick={handleHubTap} onPointerOver={() => {document.body.style.cursor = "pointer";}} onPointerOut={() => {document.body.style.cursor = "auto";}} >
          <mesh position={[0, 0.1, 0]} material={mats.concrete}><boxGeometry args={[3.6, 0.2, 3.2]} /></mesh>
          <mesh position={[0, 1.15, 0]} geometry={geos.shedBox} material={mats.timber} />
          <lineSegments position={[0, 1.15, 0]} geometry={geos.shedEdges} material={selection?.kind === "hub" ? mats.edgeGold : mats.edgeDark} />
          <mesh position={[0, 2.34, 0]} rotation={[0, 0, -0.14]} geometry={geos.roofBox} material={mats.roof} />
          <lineSegments position={[0, 2.34, 0]} rotation={[0, 0, -0.14]} geometry={geos.roofEdges} material={selection?.kind === "hub" ? mats.edgeGold : mats.edgeDark} />
          <group rotation={[0, 0, -0.14]}><ObuasiRoofWeights y={2.44} offsets={[[-0.95, -0.95], [0.85, -0.82], [-0.75, 0.9], [1.0, 0.85],]} /></group>
          <mesh position={[0.95, 2.95, -0.75]} material={mats.darkRock}><cylinderGeometry args={[0.24, 0.34, 1.45, 7]} /></mesh>
          <mesh position={[-1.62, 1.0, 0]}><boxGeometry args={[0.08, 0.85, 1.25]} /><meshBasicMaterial color={atmo.isNight ? "#fbbf24" : "#d97706"} /></mesh>
          {[-0.4, 0.0, 0.4].map((bz, bi) => (<mesh key={bi} position={[-1.9, 0.3, bz]} material={mats.goldIngot}> <boxGeometry args={[0.32, 0.18, 0.22]} /> </mesh>))}
        </group>
        <ObuasiSodiumPole position={[-6.4, 0.0, 4.4]} rotationY={0.4} lampPower={atmo.lampPower} />
        <ObuasiSodiumPole position={[3.2, 1.0, -3.5]} rotationY={-2.5} lampPower={atmo.lampPower} />
        <ObuasiTarpLeanTo position={[-5.2, 0.0, 5.1]} rotationY={0.12} width={2.5} depth={1.8} height={1.65} tarpColor="#2e5a78" />
        <ObuasiClutterCluster position={[3.3, 0.0, 5.5]} rotationY={-0.4} variant="drums" />
        <ObuasiClutterCluster position={[-6.2, 1.0, 0.5]} rotationY={0.5} variant="jerrycans" />
        <ObuasiClutterCluster position={[6.3, 1.0, -3.1]} rotationY={0.9} variant="tires_crates" />
        <ObuasiMudPuddle position={[2.6, 0.0, 3.6]} radius={1.2} isRaining={atmo.isRaining} />
        <ObuasiMudPuddle position={[-1.2, 1.0, -3.1]} radius={0.95} isRaining={atmo.isRaining} />
        <group position={[5.6, 0.0, 3.8]} rotation={[0, -0.6, 0]}><PolyforkModel id={POLYFORK_MODELS.dumpTruck} fitLength={3.4} /></group>
        <group position={[-6.0, 1.0, -1.6]} scale={1.85}><PolytankStructure x={0} y={0} z={0} color="#0284c7" /></group>
        <group position={[-6.2, 2.0, -5.0]}><PolyforkModel id={POLYFORK_MODELS.lookoutTower} fitHeight={3.9} rotationY={0.6} /></group>
        {[[-3.4, 2.0, -5.5], [1.6, 2.0, -5.6], [6.2, 2.0, -5.2],].map(([px, py, pz], i) => (<group key={`mpalm_${i}`} position={[px, py, pz]} rotation={[0, i * 1.4, 0]}> <PolyforkModel id={POLYFORK_MODELS.palm} fitHeight={3.6} /> </group>))}
        <PatrollingMiners />
      </group>
      <EnvironmentalParticles3D preset="mine" weather={atmo.weather} isNight={atmo.isNight} nightFactor={atmo.nightFactor} center={[0, 1.8, 0]} />
    </>
  );
}
