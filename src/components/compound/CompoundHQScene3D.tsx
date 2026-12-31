import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { bindSafeStudioEnvironment } from "../../lib/studioEnvironment";
import VoxelPerson from "../three/VoxelPerson";
import type { CompoundHQEngine } from "../../engine/compoundHQEngine";
import type {CompoundHQSnapshot, CompoundSim, FacilitySlotSnapshot, RoomId,} from "../../types/compoundHQ";
import {CUTAWAY_ROOMS, FACILITY_SLOT_LAYOUTS, SMART_STATIONS,} from "../../engine/compoundHQLayout";
import { useMapPerfProfile } from "../three/pixel";
import { useGraphicsStore } from "../../store/graphics";
import {EmpireNeonSign3D, type SimsWallMode, getEmpireAtmosphere,} from "./EmpireBuilding3DKit";
import {CompoundLabelProjector, type CompoundLabelRefs, type LiveSimTrack,} from "./CompoundLabelsOverlay";
import {CompoundRooflinesAndSoul3D, FLAT_FACILITY_BAYS, FLAT_ROOMS, FLAT_STATION_ANCHORS, FlatFacilityBayBlock3D, FlatHQPlinthAndStudio3D, FlatHQWallsAndDoors3D, FlatRoomBlock3D,} from "./FlatHQFloorplan3D";
import { ROOM_OPS_CONFIG, type RoomReadySummary } from "./compoundOpsHub";
import {BED_SLEEP_POS, FLAT_ROOM_WALK_SPOTS, findFlatHQPath, getFlatAreaLabel, resolveFlatCollision,} from "./flatHQNav";
import { FlatHQNeighborhood3D } from "./FlatHQNeighborhood3D";
import { CompoundAnimals3D } from "../three/ProceduralAnimals3D";
import { EnvironmentalParticles3D } from "../three/EnvironmentalParticles3D";
import { useGame } from "../../store/game";
import { MansionMemorialWall3D } from "./MansionMemorialWall3D";
export const DEFAULT_ISO_YAW = Math.PI / 4;
export const DEFAULT_ISO_PITCH = 0.55;
export interface HQCameraState {
  x: number;
  y: number;
  zoom: number;
  yaw: number;
  pitch: number;
}
interface FlatCrewGoal {
  x: number;
  z: number;
  rotY: number;
  sleeping: boolean;
  bedId: string | null;
  punching: boolean;
  stationPose: "idle" | "work" | "guard" | "chill" | "combo";
  areaLabel: string;
  isEngineBusy: boolean;
}
function stationPoseForId(id: string | null | undefined): "idle" | "work" | "guard" | "chill" | "combo" {
  if (!id) return "idle";
  if (id === "boxing_gym") return "combo";
  if (id === "armored_gatehouse" || id === "tactical_armory") return "guard";
  if (id === "crew_lounge") return "chill";
  if (id === "wiretap_lab" || id === "front_ops" || id === "syndicate_vault" || id === "jollof_kitchen" || id === "generator_sobolo" || id === "getaway_garage") {return "work";}
  return "idle";
}
export function resolveFlatCrewTarget(sim: CompoundSim, idxHint = 0): FlatCrewGoal {
  const isSleeping = sim.state === "using" && (sim.activeStationId === "bed_1" || sim.activeStationId === "bed_2");
  const isPunching = sim.state === "using" && sim.activeStationId === "boxing_gym";
  const stId = sim.activeStationId || sim.targetStationId;
  if (stId && FLAT_STATION_ANCHORS[stId]) {
    const a = FLAT_STATION_ANCHORS[stId];
    return {
      x: a.x,
      z: a.z,
      rotY: a.rotY,
      sleeping: isSleeping,
      bedId: isSleeping ? stId : null,
      punching: isPunching,
      stationPose: stationPoseForId(stId),
      areaLabel: a.label,
      isEngineBusy: sim.state === "using" || Boolean(sim.targetStationId),
    };
  }
  if (sim.assignedFacilitySlotIdx !== null && sim.assignedFacilitySlotIdx !== undefined) {
    const bay = FLAT_FACILITY_BAYS[sim.assignedFacilitySlotIdx] || FLAT_FACILITY_BAYS[idxHint % FLAT_FACILITY_BAYS.length];
    return {
      x: (bay.x1 + bay.x2) * 0.5 + ((idxHint % 3) - 1) * 0.35,
      z: bay.z1 + 1.55,
      rotY: 0,
      sleeping: false,
      bedId: null,
      punching: false,
      stationPose: "work",
      areaLabel: `Bay ${bay.slotIdx + 1}`,
      isEngineBusy: true,
    };
  }
  if (sim.floor === 5 || sim.floor === 6) {
    const slot = FACILITY_SLOT_LAYOUTS.find((fl) => fl.floor === sim.floor && sim.x >= fl.x - 16 && sim.x <= fl.x + fl.w + 16) || FACILITY_SLOT_LAYOUTS[idxHint % FACILITY_SLOT_LAYOUTS.length];
    const bay = FLAT_FACILITY_BAYS[slot.slotIdx] || FLAT_FACILITY_BAYS[0];
    return {x: (bay.x1 + bay.x2) * 0.5, z: bay.z1 + 1.55, rotY: 0, sleeping: false, bedId: null, punching: false, stationPose: "work", areaLabel: `Bay ${bay.slotIdx + 1}`, isEngineBusy: false,};
  }
  const room =
    CUTAWAY_ROOMS.find((r) => r.floor === sim.floor && sim.x >= r.x - 24 && sim.x <= r.x + r.w + 24) ||
    (sim.targetStationId && SMART_STATIONS[sim.targetStationId] ? CUTAWAY_ROOMS.find((r) => r.id === SMART_STATIONS[sim.targetStationId!]?.roomId) : null) ||
    CUTAWAY_ROOMS.find((r) => r.id === "crew_lounge")!;
  const spots = FLAT_ROOM_WALK_SPOTS[room.id] || FLAT_ROOM_WALK_SPOTS.crew_lounge;
  const pick = spots[idxHint % spots.length];
  return {
    x: pick.x,
    z: pick.z,
    rotY: sim.facing >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
    sleeping: false,
    bedId: null,
    punching: false,
    stationPose: stationPoseForId(room.id),
    areaLabel: getFlatAreaLabel(pick.x, pick.z),
    isEngineBusy: false,
  };
}
const PATROL_ROOM_IDS: RoomId[] = [
  "crew_lounge",
  "jollof_kitchen",
  "armored_gatehouse",
  "getaway_garage",
  "boxing_gym",
  "generator_sobolo",
  "front_ops",
  "syndicate_vault",
  "wiretap_lab",
  "tactical_armory",
  "bunk_quarters",
];
function shortestAngleLerp(current: number, target: number, lambda: number, dt: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}
const _atmoDummy = new THREE.Object3D();
const ATMO_COUNT = 72;
const CompoundAtmosphereParticles3D = memo(function CompoundAtmosphereParticles3D({isRaining, isStorm, isNight, isGolden,}: {isRaining: boolean; isStorm: boolean; isNight: boolean; isGolden: boolean;}) {
  const perf = useMapPerfProfile();
  const activeCount = perf.isSoft ? 24 : perf.isMobile || perf.isLowSpec ? 40 : ATMO_COUNT;
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const accumRef = useRef(0);
  const seeds = useMemo(() => {
    const arr: { x: number; y: number; z: number; spd: number; phase: number; sc: number }[] = [];
    for (let i = 0; i < ATMO_COUNT; i++) {
      const a = Math.sin(i * 12.9898) * 43758.5453;
      const b = Math.sin(i * 78.233) * 24634.6345;
      const c = Math.sin(i * 39.425) * 19532.1234;
      const r1 = a - Math.floor(a);
      const r2 = b - Math.floor(b);
      const r3 = c - Math.floor(c);
      arr.push({x: (r1 - 0.5) * 38, y: 0.6 + r2 * 11.5, z: (r3 - 0.5) * 32, spd: 0.75 + (i % 7) * 0.14, phase: i * 0.73, sc: 0.75 + (i % 5) * 0.15,});
    }
    return arr;
  }, []);
  useEffect(() => {
    if (meshRef.current) meshRef.current.count = activeCount;
  }, [activeCount]);
  useFrame(({ clock }, rawDelta) => {
    const m = meshRef.current;
    if (!m) return;
    if (perf.isMobile || perf.isLowSpec || perf.isSoft) {
      accumRef.current += rawDelta;
      if (accumRef.current < 0.032) return;
      accumRef.current = 0;
    }
    const t = clock.getElapsedTime();
    if (isRaining) {
      const fallSpeed = isStorm ? 18 : 13.5;
      for (let i = 0; i < activeCount; i++) {
        const s = seeds[i];
        const y = 12 - ((s.y + t * fallSpeed * s.spd) % 12);
        const x = s.x - (12 - y) * 0.14;
        _atmoDummy.position.set(x, y, s.z);
        _atmoDummy.rotation.set(0, 0, -0.16);
        _atmoDummy.scale.set(0.032, 0.85 * s.sc, 0.032);
        _atmoDummy.updateMatrix();
        m.setMatrixAt(i, _atmoDummy.matrix);
      }
    } else {
      for (let i = 0; i < activeCount; i++) {
        const s = seeds[i];
        const driftX = s.x + Math.sin(t * 0.42 * s.spd + s.phase) * 1.1;
        const driftY = 0.8 + ((s.y + t * 0.35 * s.spd) % 7.5);
        const driftZ = s.z + Math.cos(t * 0.36 * s.spd + s.phase) * 0.9;
        _atmoDummy.position.set(driftX, driftY, driftZ);
        _atmoDummy.rotation.set(0, t * 0.5 + s.phase, 0);
        const sz = (isNight ? 0.095 : 0.075) * s.sc;
        _atmoDummy.scale.set(sz, sz, sz);
        _atmoDummy.updateMatrix();
        m.setMatrixAt(i, _atmoDummy.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  });
  const color = isRaining ? "#bae6fd" : isNight ? "#fbbf24" : isGolden ? "#fde68a" : "#f5d0a9";
  const opacity = isRaining ? (isStorm ? 0.52 : 0.38) : isNight ? 0.55 : isGolden ? 0.42 : 0.28;
  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, ATMO_COUNT]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </instancedMesh>
  );
});
export const FlatHQStudioRig = memo(function FlatHQStudioRig({isNight, isGolden, isDawn, isRaining, isStorm, useRoomBulbs = false,}: {isNight: boolean; isGolden: boolean; isDawn: boolean; isRaining: boolean; isStorm: boolean; useRoomBulbs?: boolean;}) {
  const { scene, gl } = useThree();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const perf = useMapPerfProfile();
  useEffect(() => {if (!gl || lowGraphics || perf.isLowSpec) {scene.environment = null; return;} return bindSafeStudioEnvironment(gl, scene, { resetIntensityOnDispose: 1 });}, [scene, gl, lowGraphics, perf.isLowSpec]);
  useEffect(() => {
    if ("environmentIntensity" in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = isNight ? 0.34 : isRaining ? 0.4 : isGolden || isDawn ? 0.44 : 0.52;
    }
  }, [scene, isNight, isGolden, isDawn, isRaining]);
  const bgHex = isNight ? "#090e17" : isStorm ? "#131b26" : isRaining ? "#18222e" : isGolden || isDawn ? "#2c1e18" : "#1a222c";
  useEffect(() => {
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, isRaining ? 72 : 90, isRaining ? 165 : 198);
    return () => {scene.fog = null;};
  }, [scene, bgHex, isRaining]);
  const keyColor = isNight ? "#b4cef0" : isStorm ? "#c0cfe0" : isGolden ? "#ffb35c" : isDawn ? "#ffd39c" : "#ffebb8";
  const keyIntensity = isNight ? 1.24 : isStorm ? 1.22 : isGolden ? 1.88 : 1.78;
  const hemiSky = isNight ? "#587aa6" : isGolden ? "#f0ad6e" : isRaining ? "#8297ad" : "#d8ccb0";
  const hemiGround = isNight ? "#121319" : "#241c14";
  const mobileLightLite = lowGraphics || perf.isMobile || perf.isLowSpec || perf.isSoft;
  return (
    <>
      <hemisphereLight args={[hemiSky, hemiGround, (isNight ? 0.62 : isRaining ? 0.64 : 0.74) + (mobileLightLite ? 0.28 : 0)]} />
      <directionalLight
        position={isNight ? [-20, 38, 24] : isGolden ? [36, 28, 22] : [30, 42, 24]}
        intensity={keyIntensity + (mobileLightLite && isNight ? 0.22 : 0)}
        color={keyColor}
        castShadow={!mobileLightLite && perf.shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-44}
        shadow-camera-right={44}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-near={4}
        shadow-camera-far={130}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      {!lowGraphics && !perf.isSoft && (<directionalLight position={[-24, 20, -20]} intensity={isNight ? 0.72 : 0.55} color={isNight ? "#60a5fa" : "#89aec2"} />)}
      {!useRoomBulbs && !mobileLightLite && (
        <>
          <pointLight position={[-1.5, 4.4, -1.5]} intensity={isNight ? 28 : 13} distance={30} decay={1.55} color="#f59e0b" />
          <pointLight position={[8.5, 3.8, -5.5]} intensity={isNight ? 18 : 8} distance={22} decay={1.65} color="#fbbf24" />
          {isNight && (<pointLight position={[0, 6.2, 16.0]} intensity={22} distance={34} decay={1.65} color="#f59e0b" />)}
        </>
      )}
      {isRaining && <CompoundAtmosphereParticles3D isRaining={isRaining} isStorm={isStorm} isNight={isNight} isGolden={isGolden || isDawn} />}
    </>
  );
});
const LiveFlatCrewActor3D = memo(function LiveFlatCrewActor3D({sim, simIdx, engineRef, selected, wasDragRef, onSelectCrew, livePosMapRef,}: {
  sim: CompoundSim;
  simIdx: number;
  engineRef: React.MutableRefObject<CompoundHQEngine>;
  selected: boolean;
  wasDragRef: React.MutableRefObject<boolean>;
  onSelectCrew: (id: string) => void;
  livePosMapRef: React.MutableRefObject<Map<string, LiveSimTrack>>;
}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const bodyRotRef = useRef<THREE.Group | null>(null);
  const initialGoal = useMemo(() => resolveFlatCrewTarget(sim, simIdx), [sim.id, simIdx]);
  const safeStart = useMemo(() => resolveFlatCollision(initialGoal.x, initialGoal.z), [initialGoal.x, initialGoal.z]);
  const posRef = useRef({ x: safeStart.x, z: safeStart.z, rotY: initialGoal.rotY, bank: 0, speed: 0 });
  const poseRef = useRef({ pose: "idle", t0: 0 });
  const navRef = useRef<{
    path: { x: number; z: number }[];
    goalX: number;
    goalZ: number;
    roamX: number;
    roamZ: number;
    roamRoomId: RoomId;
    roamWait: number;
    roamIdx: number;
    comboTimer: number;
    repathCooldown: number;
  }>({
    path: [],
    goalX: safeStart.x,
    goalZ: safeStart.z,
    roamX: safeStart.x,
    roamZ: safeStart.z,
    roamRoomId: "crew_lounge",
    roamWait: 2.0 + (simIdx % 4) * 1.4,
    roamIdx: (simIdx * 3) % PATROL_ROOM_IDS.length,
    comboTimer: 0,
    repathCooldown: 0,
  });
  useEffect(() => {livePosMapRef.current.set(sim.id, { x: safeStart.x, y: 0.05, z: safeStart.z }); return () => {livePosMapRef.current.delete(sim.id);};}, [sim.id, safeStart.x, safeStart.z, livePosMapRef]);
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    const g = groupRef.current;
    if (!g) return;
    const live = engineRef.current.sims.find((s) => s.id === sim.id);
    if (!live) {g.visible = false; return;}
    g.visible = true;
    const engineGoal = resolveFlatCrewTarget(live, simIdx);
    const nav = navRef.current;
    const cur = posRef.current;
    let destX = engineGoal.x;
    let destZ = engineGoal.z;
    let destRotY = engineGoal.rotY;
    let activeStationPose = engineGoal.stationPose;
    if (!engineGoal.isEngineBusy) {
      const distToRoam = Math.hypot(nav.roamX - cur.x, nav.roamZ - cur.z);
      if (distToRoam < 0.35 && nav.path.length === 0) {
        nav.roamWait -= dt;
        if (nav.roamWait <= 0) {
          nav.roamIdx = (nav.roamIdx + 1 + ((simIdx + Math.floor(Date.now() / 4000)) % 3)) % PATROL_ROOM_IDS.length;
          const nextRoomId = PATROL_ROOM_IDS[nav.roamIdx];
          const spots = FLAT_ROOM_WALK_SPOTS[nextRoomId] || FLAT_ROOM_WALK_SPOTS.crew_lounge;
          const spot = spots[(simIdx + nav.roamIdx) % spots.length];
          nav.roamX = spot.x;
          nav.roamZ = spot.z;
          nav.roamRoomId = nextRoomId;
          nav.roamWait = 4.2 + ((simIdx * 1.7 + nav.roamIdx * 1.1) % 5.0);
        }
      }
      destX = nav.roamX;
      destZ = nav.roamZ;
      activeStationPose = stationPoseForId(nav.roamRoomId);
    }
    if (Math.hypot(destX - nav.goalX, destZ - nav.goalZ) > 0.45) {
      nav.goalX = destX;
      nav.goalZ = destZ;
      nav.path = findFlatHQPath(cur.x, cur.z, destX, destZ);
    }
    const maxWalkSpeed = 2.85 + (simIdx % 4) * 0.18;
    let isWalking = false;
    let targetBank = 0;
    if (nav.path.length > 0) {
      const wp = nav.path[0];
      const dx = wp.x - cur.x;
      const dz = wp.z - cur.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.16) {nav.path.shift();} else {
        const targetSpeed = nav.path.length === 1 && dist < 0.75 ? Math.max(0.85, maxWalkSpeed * (dist / 0.75)) : maxWalkSpeed;
        cur.speed = THREE.MathUtils.damp(cur.speed, targetSpeed, 8.5, dt);
        const step = Math.min(dist, cur.speed * dt);
        cur.x += (dx / dist) * step;
        cur.z += (dz / dist) * step;
        const moveAngle = Math.atan2(dx, dz);
        const turnDelta = Math.atan2(Math.sin(moveAngle - cur.rotY), Math.cos(moveAngle - cur.rotY));
        targetBank = THREE.MathUtils.clamp(-turnDelta * 0.2, -0.13, 0.13);
        cur.rotY = shortestAngleLerp(cur.rotY, moveAngle, 10, dt);
        isWalking = true;
      }
    } else {
      cur.speed = THREE.MathUtils.damp(cur.speed, 0, 10, dt);
      const dx = nav.goalX - cur.x;
      const dz = nav.goalZ - cur.z;
      const dist = Math.hypot(dx, dz);
      nav.repathCooldown = Math.max(0, nav.repathCooldown - dt);
      if (dist > 0.28 && nav.repathCooldown <= 0) {nav.path = findFlatHQPath(cur.x, cur.z, nav.goalX, nav.goalZ); nav.repathCooldown = 0.45;} else {cur.rotY = shortestAngleLerp(cur.rotY, destRotY, 7.5, dt);}
    }
    if (!engineGoal.sleeping) {
      for (const [otherId, otherPos] of livePosMapRef.current.entries()) {
        if (otherId === sim.id) continue;
        const sdx = cur.x - otherPos.x;
        const sdz = cur.z - otherPos.z;
        const sd2 = sdx * sdx + sdz * sdz;
        if (sd2 > 0.000001 && sd2 < 0.3844) {
          const sd = Math.sqrt(sd2);
          const push = (0.62 - sd) * Math.min(1, dt * 4.5);
          cur.x += (sdx / sd) * push;
          cur.z += (sdz / sd) * push;
        }
      }
      const resolved = resolveFlatCollision(cur.x, cur.z);
      cur.x = resolved.x;
      cur.z = resolved.z;
    }
    const atBed = engineGoal.sleeping && engineGoal.bedId && BED_SLEEP_POS[engineGoal.bedId] && nav.path.length === 0 && Math.hypot(nav.goalX - cur.x, nav.goalZ - cur.z) < 0.55;
    let renderX = cur.x;
    let renderY = 0.05;
    let renderZ = cur.z;
    if (atBed && engineGoal.bedId) {
      const bedPos = BED_SLEEP_POS[engineGoal.bedId];
      renderX = bedPos.x;
      renderY = 0.72;
      renderZ = -3.02;
      g.position.set(renderX, renderY, renderZ);
      cur.rotY = bedPos.rotY;
      targetBank = 0;
      poseRef.current.pose = "sleep";
    } else {
      g.position.set(cur.x, 0.05, cur.z);
      if (isWalking) {poseRef.current.pose = "walk";} else if (engineGoal.punching || activeStationPose === "combo") {
        poseRef.current.pose = "combo";
        nav.comboTimer += dt;
        if (nav.comboTimer > 1.15) {nav.comboTimer = 0; poseRef.current.t0 = clock.getElapsedTime();}
      } else {poseRef.current.pose = activeStationPose;}
    }
    cur.bank = THREE.MathUtils.damp(cur.bank, targetBank, 9, dt);
    if (bodyRotRef.current) {bodyRotRef.current.rotation.y = cur.rotY; bodyRotRef.current.rotation.z = cur.bank;}
    const existingTrack = livePosMapRef.current.get(sim.id);
    if (existingTrack) {
      existingTrack.x = renderX;
      existingTrack.y = atBed ? 0.2 : renderY;
      existingTrack.z = renderZ;
    } else {
      livePosMapRef.current.set(sim.id, { x: renderX, y: atBed ? 0.2 : renderY, z: renderZ });
    }
  });
  return (
    <group
      ref={groupRef}
      position={[safeStart.x, 0.05, safeStart.z]}
      onClick={(e) => {
        e.stopPropagation();
        if (wasDragRef.current) return;
        onSelectCrew(sim.id);
      }}
    >
      <group ref={bodyRotRef}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          <VoxelPerson look={sim.vLook || {}} pose="idle" poseRef={poseRef} facing={1} scale={0.88} phase={(sim.name.charCodeAt(0) || 1) * 0.37} />
        </group>
      </group>
      {selected && (<mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}> <ringGeometry args={[0.42, 0.58, 24]} /> <meshBasicMaterial color="#facc15" /> </mesh>)}
    </group>
  );
});
export interface CompoundHQScene3DProps {
  engineRef: React.MutableRefObject<CompoundHQEngine>;
  snapshot: CompoundHQSnapshot;
  camRef: React.MutableRefObject<HQCameraState>;
  clampCameraRef: React.MutableRefObject< (x: number, y: number, zoom: number, yaw?: number, pitch?: number) => HQCameraState >;
  followRef: React.MutableRefObject<boolean>;
  selectedIdRef: React.MutableRefObject<string | null>;
  wasDragRef: React.MutableRefObject<boolean>;
  labelRefs?: React.MutableRefObject<CompoundLabelRefs>;
  livePosMapRef?: React.MutableRefObject<Map<string, LiveSimTrack>>;
  wallMode: SimsWallMode;
  selectedSimId: string | null;
  selectedSlotIdx: number | null;
  selectedRoomId: RoomId | null;
  roomReadyByRoom?: Record<RoomId, RoomReadySummary>;
  onSnapshot: (snap: CompoundHQSnapshot) => void;
  onSelectCrew: (id: string) => void;
  onSelectSlot: (slotIdx: number) => void;
  onSelectRoom: (roomId: RoomId) => void;
}
export default function CompoundHQScene3D({
  engineRef,
  snapshot,
  camRef,
  clampCameraRef,
  followRef,
  selectedIdRef,
  wasDragRef,
  labelRefs,
  livePosMapRef: externalLivePosMapRef,
  wallMode,
  selectedSimId,
  selectedSlotIdx,
  selectedRoomId,
  roomReadyByRoom,
  onSnapshot,
  onSelectCrew,
  onSelectSlot,
  onSelectRoom,
}: CompoundHQScene3DProps) {
  const { camera, size } = useThree();
  const hudTimerRef = useRef(0);
  const lastSnapSigRef = useRef("");
  const internalLivePosMapRef = useRef<Map<string, LiveSimTrack>>(new Map());
  const livePosMapRef = externalLivePosMapRef || internalLivePosMapRef;
  const smoothRef = useRef({cx: camRef.current.x, cz: camRef.current.y, dist: 34, yaw: camRef.current.yaw ?? DEFAULT_ISO_YAW, pitch: camRef.current.pitch ?? DEFAULT_ISO_PITCH, initialized: false,});
  const computeFacingKey = (yaw: number) => {
    const sx = Math.sin(yaw);
    const cz = Math.cos(yaw);
    return `${cz < -0.15 ? 1 : 0}${cz > 0.15 ? 1 : 0}${sx < -0.15 ? 1 : 0}${sx > 0.15 ? 1 : 0}`;
  };
  const [facingKey, setFacingKey] = useState<string>(() => computeFacingKey(camRef.current.yaw ?? DEFAULT_ISO_YAW));
  const facingKeyRef = useRef(facingKey);
  const atmo = useMemo(() => getEmpireAtmosphere(snapshot.simHour, snapshot.weather), [snapshot.simHour, snapshot.weather]);
  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    const engine = engineRef.current;
    engine.step(dt);
    if (followRef.current && selectedIdRef.current) {
      const livePos = livePosMapRef.current.get(selectedIdRef.current);
      if (livePos) {
        const nextX = camRef.current.x + (livePos.x - camRef.current.x) * Math.min(1, dt * 6);
        const nextZ = camRef.current.y + (livePos.z - camRef.current.y) * Math.min(1, dt * 6);
        camRef.current = clampCameraRef.current(nextX, nextZ, Math.max(1.85, camRef.current.zoom), camRef.current.yaw, camRef.current.pitch);
      }
    }
    const persp = camera as THREE.PerspectiveCamera;
    const fovRad = ((persp.fov || 24) * Math.PI) / 180;
    const aspect = Math.max(0.45, size.width / Math.max(1, size.height));
    const vHalfTan = Math.tan(fovRad * 0.5);
    const hHalfTan = vHalfTan * aspect;
    const cam = camRef.current;
    const targetYaw = cam.yaw ?? DEFAULT_ISO_YAW;
    const targetPitch = cam.pitch ?? DEFAULT_ISO_PITCH;
    const spanW = 32.5 * Math.abs(Math.cos(targetYaw)) + 26.5 * Math.abs(Math.sin(targetYaw)) + 2.8;
    const spanD = 32.5 * Math.abs(Math.sin(targetYaw)) + 26.5 * Math.abs(Math.cos(targetYaw)) + 2.6;
    const projectedH = spanD * Math.sin(targetPitch) + 5.0;
    const fitDist = Math.max((projectedH * 0.5) / vHalfTan, (spanW * 0.5) / hHalfTan);
    const targetCx = cam.x;
    const targetCz = cam.y;
    const targetDist = Math.max(11, Math.min(185, fitDist / Math.max(0.5, cam.zoom)));
    const sm = smoothRef.current;
    if (!sm.initialized) {
      sm.cx = targetCx;
      sm.cz = targetCz;
      sm.dist = targetDist;
      sm.yaw = targetYaw;
      sm.pitch = targetPitch;
      sm.initialized = true;
    } else {
      sm.cx = THREE.MathUtils.damp(sm.cx, targetCx, 10, dt);
      sm.cz = THREE.MathUtils.damp(sm.cz, targetCz, 10, dt);
      sm.dist = THREE.MathUtils.damp(sm.dist, targetDist, 9, dt);
      sm.yaw = THREE.MathUtils.damp(sm.yaw, targetYaw, 8.5, dt);
      sm.pitch = THREE.MathUtils.damp(sm.pitch, targetPitch, 8.5, dt);
    }
    const horiz = sm.dist * Math.cos(sm.pitch);
    const camX = sm.cx + Math.sin(sm.yaw) * horiz;
    const camY = 0.7 + Math.sin(sm.pitch) * sm.dist;
    const camZ = sm.cz + Math.cos(sm.yaw) * horiz;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(sm.cx, 0.7, sm.cz);
    const nextKey = computeFacingKey(sm.yaw);
    if (nextKey !== facingKeyRef.current) {facingKeyRef.current = nextKey; setFacingKey(nextKey);}
    hudTimerRef.current += dt;
    if (hudTimerRef.current >= 1.0) {
      hudTimerRef.current = 0;
      const nextSnap = engine.getSnapshot();
      const sig = `${nextSnap.simHour}|${nextSnap.weather}|${nextSnap.commsLog.length}|${Math.round(nextSnap.effectiveHeat)}|${nextSnap.sims.map((s) => `${s.id}:${s.actionLabel}:${s.assignedFacilitySlotIdx ?? ""}`).join(",")}|${nextSnap.facilitySlots.map((f) => `${f.slotIdx}:${f.facilityId || ""}:${f.level}:${f.building ? 1 : 0}`).join(",")}`;
      if (sig !== lastSnapSigRef.current) {lastSnapSigRef.current = sig; onSnapshot(nextSnap);}
    }
  });
  const hideN = facingKey[0] === "1";
  const hideS = facingKey[1] === "1";
  const hideW = facingKey[2] === "1";
  const hideE = facingKey[3] === "1";
  return (
    <>
      <FlatHQStudioRig isNight={atmo.isNight} isGolden={atmo.isGolden} isDawn={atmo.isDawn} isRaining={atmo.isRaining} isStorm={atmo.isStorm} useRoomBulbs />
      <FlatHQNeighborhood3D isNight={atmo.isNight} highHeat={(snapshot.effectiveHeat || 0) >= 55} />
      <FlatHQPlinthAndStudio3D isNight={atmo.isNight} />
      <group>
        <CompoundRooflinesAndSoul3D isNight={atmo.isNight} isLit={atmo.isLit} />
        <EmpireNeonSign3D position={[0, 3.78, -11.58]} width={8.6} height={0.95} label="SYNDICATE COMPOUND HQ" textHex="#fff7ed" borderHex="#ea8c22" />
        <FlatHQWallsAndDoors3D wallMode={wallMode} hideN={hideN} hideS={hideS} hideW={hideW} hideE={hideE} livePosMapRef={livePosMapRef} />
        {FLAT_ROOMS.map((room) => {
          const ready = roomReadyByRoom?.[room.id];
          return (
            <FlatRoomBlock3D
              key={room.id}
              room={room}
              selected={selectedRoomId === room.id}
              roleTag={ROOM_OPS_CONFIG[room.id]?.roleTag}
              readyText={ready?.badgeText || undefined}
              readyAccent={ready?.accent}
              isNight={atmo.isNight}
              isLit={atmo.isLit}
              useBulbLight
              onClick={() => {if (wasDragRef.current) return; onSelectRoom(room.id);}}
            />
          );
        })}
        {FLAT_FACILITY_BAYS.map((bay) => {
          const slot: FacilitySlotSnapshot | undefined = snapshot.facilitySlots.find((s) => s.slotIdx === bay.slotIdx);
          const isBuilt = Boolean(slot?.facilityId) && !slot?.building;
          const isBuilding = Boolean(slot?.building);
          const title = isBuilding ? `BUILDING BAY ${bay.slotIdx + 1}` : isBuilt ? `${(slot?.facName || "FACILITY").toUpperCase()} LV${slot?.level || 1}` : `BAY ${bay.slotIdx + 1} +`;
          return (
            <FlatFacilityBayBlock3D
              key={`flat_slot_${bay.slotIdx}`}
              bay={bay}
              title={title}
              facilityId={slot?.facilityId || null}
              isBuilding={isBuilding}
              level={slot?.level || 0}
              selected={selectedSlotIdx === bay.slotIdx}
              onClick={() => {if (wasDragRef.current) return; onSelectSlot(bay.slotIdx);}}
            />
          );
        })}
        {snapshot.sims.map((sim, idx) => (
          <LiveFlatCrewActor3D key={sim.id} sim={sim} simIdx={idx} engineRef={engineRef} selected={selectedSimId === sim.id} wasDragRef={wasDragRef} onSelectCrew={onSelectCrew} livePosMapRef={livePosMapRef} />
        ))}
        <MansionMemorialWall3D
          fallen={Array.isArray((useGame.getState().player as any)?.fallenCrewWall) ? (useGame.getState().player as any).fallenCrewWall : []}
          vengeanceActive={Number((useGame.getState().player as any)?.vengeanceUntil || 0) > Date.now() / 1000}
          position={[0, 0, -6.4]}
        />
      </group>
      <CompoundAnimals3D preset="hq" />
      {!atmo.isRaining && <EnvironmentalParticles3D preset="compound" weather={snapshot.weather} isNight={atmo.isNight} nightFactor={atmo.isNight ? 0.9 : 0.15} bounds={[34, 10, 28]} center={[0, 2.2, 0]} />}
      {labelRefs && (<CompoundLabelProjector labelRefs={labelRefs} livePosMapRef={livePosMapRef} sims={snapshot.sims} />)}
    </>
  );
}
