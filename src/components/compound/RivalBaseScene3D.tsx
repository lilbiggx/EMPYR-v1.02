import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import VoxelPerson from "../three/VoxelPerson";
import { CompoundAnimals3D } from "../three/ProceduralAnimals3D";
import { EnvironmentalParticles3D } from "../three/EnvironmentalParticles3D";
import type { RoomId } from "../../types/compoundHQ";
import {EmpireNeonSign3D, StaticMatrixFreezer, getEmpireAtmosphere, type SimsWallMode,} from "./EmpireBuilding3DKit";
import {DEFAULT_ISO_PITCH, DEFAULT_ISO_YAW, FlatHQStudioRig, type HQCameraState,} from "./CompoundHQScene3D";
import {CompactCompoundShell3D, FlatHQWallsAndDoors3D, FlatRoomBlock3D,} from "./FlatHQFloorplan3D";
import { FlatHQNeighborhood3D } from "./FlatHQNeighborhood3D";
import { InnerBlockCityContext3D } from "./InnerBlockCityContext3D";
import { ROOM_OPS_CONFIG } from "./compoundOpsHub";
import type { LiveSimTrack } from "./CompoundLabelsOverlay";
import {
  RIVAL_CORE_BOUNDS,
  RIVAL_CORE_PILASTERS,
  RIVAL_CORE_ROOMS,
  RIVAL_CORE_WALK_SPOTS,
  RIVAL_CORE_WALLS,
  findRivalCorePath,
  getRivalCoreAreaLabel,
  resolveRivalCoreCollision,
  type RivalCoreRoomId,
  type RivalGeneralProfile,
} from "./rivalBaseData";
export interface RivalBaseLabelRefs {
  rooms: Record<string, HTMLButtonElement | null>;
  generals: Record<string, HTMLButtonElement | null>;
}
export interface LiveGeneralTrack extends LiveSimTrack {
  x: number;
  y: number;
  z: number;
  roomId: RoomId | null;
  areaLabel: string;
  isWalking: boolean;
  pose: string;
}
const _projVec = new THREE.Vector3();
const _worldVec = new THREE.Vector3();
const RivalBaseLabelProjector = memo(function RivalBaseLabelProjector({labelRefs, livePosMapRef, generals,}: {labelRefs: React.MutableRefObject<RivalBaseLabelRefs>; livePosMapRef: React.MutableRefObject<Map<string, LiveGeneralTrack>>; generals: RivalGeneralProfile[];}) {
  const { camera, size } = useThree();
  const prevPosRef = useRef<Record<string, { x: number; y: number; s: number; vis: boolean }>>({});
  useEffect(() => {prevPosRef.current = {};}, [generals]);
  useFrame(() => {
    const w = size.width;
    const h = size.height;
    if (w <= 0 || h <= 0) return;
    const refs = labelRefs.current;
    const prevMap = prevPosRef.current;
    const projectEl = (
      key: string,
      el: HTMLButtonElement | null | undefined,
      wx: number,
      wy: number,
      wz: number,
      zBoost = 0
    ) => {
      if (!el) return;
      _worldVec.set(wx, wy, wz);
      const dist = camera.position.distanceTo(_worldVec);
      _projVec.copy(_worldVec).project(camera);
      const inFront = _projVec.z >= -1 && _projVec.z <= 1;
      const px = (_projVec.x * 0.5 + 0.5) * w;
      const py = (-_projVec.y * 0.5 + 0.5) * h;
      const inView = inFront && px > -36 && px < w + 36 && py > 28 && py < h - 24;
      const prev = prevMap[key];
      if (!inView) {
        if (!prev || prev.vis) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          prevMap[key] = { x: -9999, y: -9999, s: 1, vis: false };
        }
        return;
      }
      const depthScale = Math.max(0.84, Math.min(1.08, 1.16 - dist * 0.0085));
      const zOrder = Math.max(2, Math.min(95, Math.round((1 - _projVec.z) * 90))) + zBoost;
      const zStr = String(zOrder);
      if (el.style.zIndex !== zStr) el.style.zIndex = zStr;
      if (
        !prev || !prev.vis || Math.abs(px - prev.x) > 0.5 || Math.abs(py - prev.y) > 0.5 || Math.abs(depthScale - prev.s) > 0.015
      ) {
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%) scale(${depthScale.toFixed(3)})`;
        if (!prev || !prev.vis) {el.style.opacity = "1"; el.style.pointerEvents = "auto";}
        prevMap[key] = { x: px, y: py, s: depthScale, vis: true };
      }
    };
    const posMap = livePosMapRef.current;
    for (let i = 0; i < generals.length; i++) {
      const gen = generals[i];
      const lp = posMap.get(gen.id);
      if (!lp) continue;
      projectEl(`rg_${gen.id}`, refs.generals[gen.id], lp.x, lp.y + 1.85, lp.z, 10);
    }
  });
  return null;
});
function stationPoseForRoom(roomId: RivalCoreRoomId): "idle" | "work" | "guard" | "chill" {
  if (roomId === "armored_gatehouse" || roomId === "tactical_armory") return "guard";
  if (roomId === "crew_lounge") return "chill";
  if (roomId === "front_ops" || roomId === "syndicate_vault") return "work";
  return "idle";
}
function shortestAngleLerp(current: number, target: number, lambda: number, dt: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}
const LiveRivalGeneral3D = memo(function LiveRivalGeneral3D({general, idx, selected, wasDragRef, onSelectGeneral, livePosMapRef, accentColor,}: {
  general: RivalGeneralProfile;
  idx: number;
  selected: boolean;
  wasDragRef: React.MutableRefObject<boolean>;
  onSelectGeneral: (id: string) => void;
  livePosMapRef: React.MutableRefObject<Map<string, LiveGeneralTrack>>;
  accentColor: string;
}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const bodyRotRef = useRef<THREE.Group | null>(null);
  const safeStart = useMemo(() => {
    const spots = RIVAL_CORE_WALK_SPOTS[general.homeRoom] || RIVAL_CORE_WALK_SPOTS.crew_lounge;
    const pick = spots[idx % spots.length];
    return resolveRivalCoreCollision(pick.x, pick.z);
  }, [general.homeRoom, idx]);
  const posRef = useRef({x: safeStart.x, z: safeStart.z, rotY: idx % 2 === 0 ? 0 : Math.PI, speed: 0, bank: 0, pitch: 0, bobY: 0, walkClock: idx * 1.37,});
  const poseRef = useRef<{ pose: string; t0: number }>({pose: stationPoseForRoom(general.homeRoom), t0: 0,});
  const navRef = useRef({
    path: [] as { x: number; z: number }[],
    goalX: safeStart.x,
    goalZ: safeStart.z,
    goalRotY: idx % 2 === 0 ? 0 : Math.PI,
    goalRoomId: general.homeRoom as RivalCoreRoomId,
    goalPose: stationPoseForRoom(general.homeRoom),
    waitSec: 1.6 + (idx % 4) * 1.05,
    idleElapsed: 0,
    stepIdx: idx,
  });
  useEffect(() => {
    posRef.current = {x: safeStart.x, z: safeStart.z, rotY: idx % 2 === 0 ? 0 : Math.PI, speed: 0, bank: 0, pitch: 0, bobY: 0, walkClock: idx * 1.37,};
    const initPose = stationPoseForRoom(general.homeRoom);
    poseRef.current = { pose: initPose, t0: 0 };
    navRef.current = {
      path: [],
      goalX: safeStart.x,
      goalZ: safeStart.z,
      goalRotY: idx % 2 === 0 ? 0 : Math.PI,
      goalRoomId: general.homeRoom,
      goalPose: initPose,
      waitSec: 1.2 + (idx % 4) * 0.9,
      idleElapsed: 0,
      stepIdx: idx,
    };
    livePosMapRef.current.set(general.id, {x: safeStart.x, y: 0.05, z: safeStart.z, roomId: general.homeRoom, areaLabel: getRivalCoreAreaLabel(safeStart.x, safeStart.z), isWalking: false, pose: initPose,});
    return () => {livePosMapRef.current.delete(general.id);};
  }, [general.id, general.homeRoom, idx, safeStart.x, safeStart.z, livePosMapRef]);
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    const t = clock.getElapsedTime();
    const g = groupRef.current;
    if (!g) return;
    const cur = posRef.current;
    const nav = navRef.current;
    const maxWalkSpeed = general.isBoss ? 2.35 : 2.65 + (idx % 3) * 0.15;
    const distToGoal = Math.hypot(nav.goalX - cur.x, nav.goalZ - cur.z);
    if (distToGoal < 0.35 && nav.path.length === 0) {
      nav.waitSec -= dt;
      nav.idleElapsed += dt;
      if (nav.waitSec <= 0) {
        nav.stepIdx += 1;
        nav.idleElapsed = 0;
        const nextRoomId = general.patrolRooms[(nav.stepIdx + idx) % general.patrolRooms.length] || general.homeRoom;
        const spots = RIVAL_CORE_WALK_SPOTS[nextRoomId] || RIVAL_CORE_WALK_SPOTS.crew_lounge;
        const spot = spots[(nav.stepIdx + idx) % spots.length];
        nav.goalX = spot.x;
        nav.goalZ = spot.z;
        nav.goalRoomId = nextRoomId;
        nav.goalPose = stationPoseForRoom(nextRoomId);
        const roomRect = RIVAL_CORE_ROOMS.find((r) => r.id === nextRoomId);
        if (roomRect) {
          const rcx = (roomRect.x1 + roomRect.x2) * 0.5;
          const rcz = (roomRect.z1 + roomRect.z2) * 0.5;
          nav.goalRotY = Math.atan2(rcx - spot.x, rcz - spot.z);
        }
        nav.waitSec = 3.8 + ((idx * 1.3 + nav.stepIdx * 0.9) % 4.0);
        nav.path = findRivalCorePath(cur.x, cur.z, nav.goalX, nav.goalZ);
      }
    }
    let targetSpeed = 0;
    let targetBank = 0;
    let targetPitch = 0;
    if (nav.path.length > 0) {
      const isFinalWp = nav.path.length === 1;
      const wp = nav.path[0];
      const dx = wp.x - cur.x;
      const dz = wp.z - cur.z;
      const dist = Math.hypot(dx, dz);
      const reachRadius = isFinalWp ? 0.14 : 0.36;
      if (dist <= reachRadius) {nav.path.shift();} else {
        const moveAngle = Math.atan2(dx, dz);
        const turnDelta = Math.atan2(Math.sin(moveAngle - cur.rotY), Math.cos(moveAngle - cur.rotY));
        const turnFactor = THREE.MathUtils.clamp(1 - Math.abs(turnDelta) * 0.35, 0.4, 1);
        const approachFactor = isFinalWp ? THREE.MathUtils.clamp(dist / 0.95, 0.3, 1) : 1;
        targetSpeed = maxWalkSpeed * turnFactor * approachFactor;
        cur.speed = THREE.MathUtils.damp(cur.speed, targetSpeed, 7.5, dt);
        const step = Math.min(dist, cur.speed * dt);
        cur.x += (dx / dist) * step;
        cur.z += (dz / dist) * step;
        cur.rotY = shortestAngleLerp(cur.rotY, moveAngle, 10, dt);
        const speedRatio = cur.speed / maxWalkSpeed;
        targetBank = THREE.MathUtils.clamp(-turnDelta * 0.16 * speedRatio, -0.11, 0.11);
        targetPitch = 0.04 * speedRatio;
      }
    } else {
      cur.speed = THREE.MathUtils.damp(cur.speed, 0, 9.5, dt);
      const idleSway = nav.goalPose === "guard" ? Math.sin(t * 0.85 + idx * 1.9) * 0.24 : nav.goalPose === "idle" || nav.goalPose === "chill" ? Math.sin(t * 0.6 + idx * 2.3) * 0.12 : Math.sin(t * 1.1 + idx * 1.7) * 0.05;
      cur.rotY = shortestAngleLerp(cur.rotY, nav.goalRotY + idleSway, 5.5, dt);
    }
    for (const [otherId, otherPos] of livePosMapRef.current.entries()) {
      if (otherId === general.id) continue;
      const sdx = cur.x - otherPos.x;
      const sdz = cur.z - otherPos.z;
      const sd2 = sdx * sdx + sdz * sdz;
      if (sd2 > 0.000001 && sd2 < 0.3844) {
        const sd = Math.sqrt(sd2);
        const push = (0.62 - sd) * Math.min(1, dt * 3.8);
        cur.x += (sdx / sd) * push;
        cur.z += (sdz / sd) * push;
      }
    }
    const resolved = resolveRivalCoreCollision(cur.x, cur.z);
    cur.x = resolved.x;
    cur.z = resolved.z;
    const isWalking = cur.speed > 0.24;
    const speedRatio = THREE.MathUtils.clamp(cur.speed / maxWalkSpeed, 0, 1);
    let activePose: string = nav.goalPose;
    if (isWalking) {activePose = "walk"; cur.walkClock += dt * (7.2 + speedRatio * 2.6);} else if (nav.idleElapsed > 2.4 && nav.goalPose === "work" && Math.floor(t * 0.22 + idx) % 3 === 0) {activePose = "idle";}
    poseRef.current.pose = activePose;
    const targetBob = isWalking ? Math.abs(Math.sin(cur.walkClock)) * 0.032 * speedRatio : Math.sin(t * 2.1 + idx * 1.4) * 0.008;
    cur.bobY = THREE.MathUtils.damp(cur.bobY, targetBob, 14, dt);
    cur.bank = THREE.MathUtils.damp(cur.bank, targetBank, 8.5, dt);
    cur.pitch = THREE.MathUtils.damp(cur.pitch, targetPitch, 8.5, dt);
    g.position.set(cur.x, 0.05 + cur.bobY, cur.z);
    if (bodyRotRef.current) {
      bodyRotRef.current.rotation.y = cur.rotY;
      bodyRotRef.current.rotation.z = cur.bank;
      bodyRotRef.current.rotation.x = cur.pitch;
    }
    let currentRoom: RoomId | null = null;
    for (let i = 0; i < RIVAL_CORE_ROOMS.length; i++) {const r = RIVAL_CORE_ROOMS[i]; if (cur.x >= r.x1 && cur.x <= r.x2 && cur.z >= r.z1 && cur.z <= r.z2) {currentRoom = r.id; break;}}
    const existing = livePosMapRef.current.get(general.id);
    if (existing) {
      existing.x = cur.x;
      existing.y = 0.05;
      existing.z = cur.z;
      existing.roomId = currentRoom;
      existing.areaLabel = getRivalCoreAreaLabel(cur.x, cur.z);
      existing.isWalking = isWalking;
      existing.pose = activePose;
    } else {
      livePosMapRef.current.set(general.id, {x: cur.x, y: 0.05, z: cur.z, roomId: currentRoom, areaLabel: getRivalCoreAreaLabel(cur.x, cur.z), isWalking, pose: activePose,});
    }
  });
  return (
    <group
      ref={groupRef}
      position={[safeStart.x, 0.05, safeStart.z]}
      onClick={(e) => {
        e.stopPropagation();
        if (wasDragRef.current) return;
        onSelectGeneral(general.id);
      }}
    >
      <group ref={bodyRotRef}>
        <group rotation={[0, -Math.PI / 2, 0]}> <VoxelPerson look={general.vLook} pose="idle" poseRef={poseRef} facing={1} scale={general.isBoss ? 0.94 : 0.88} phase={(idx + 1) * 0.61} /> </group>
      </group>
      {(selected || general.isBoss) && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.58, 24]} />
          <meshBasicMaterial color={selected ? "#facc15" : accentColor} transparent opacity={selected ? 0.95 : 0.65} />
        </mesh>
      )}
    </group>
  );
});
export interface RivalBaseScene3DProps {
  rivalName: string;
  accentColor: string;
  grudge: number;
  generals: RivalGeneralProfile[];
  mapHour: number;
  mapWeather: string;
  camRef: React.MutableRefObject<HQCameraState>;
  clampCameraRef: React.MutableRefObject< (x: number, y: number, zoom: number, yaw?: number, pitch?: number) => HQCameraState >;
  followRef: React.MutableRefObject<boolean>;
  selectedGeneralIdRef: React.MutableRefObject<string | null>;
  wasDragRef: React.MutableRefObject<boolean>;
  labelRefs: React.MutableRefObject<RivalBaseLabelRefs>;
  livePosMapRef: React.MutableRefObject<Map<string, LiveGeneralTrack>>;
  wallMode: SimsWallMode;
  selectedGeneralId: string | null;
  selectedRoomId: RoomId | null;
  onSelectGeneral: (id: string) => void;
  onSelectRoom: (id: RoomId) => void;
}
export default function RivalBaseScene3D({
  rivalName,
  accentColor,
  grudge,
  generals,
  mapHour,
  mapWeather,
  camRef,
  clampCameraRef,
  followRef,
  selectedGeneralIdRef,
  wasDragRef,
  labelRefs,
  livePosMapRef,
  wallMode,
  selectedGeneralId,
  selectedRoomId,
  onSelectGeneral,
  onSelectRoom,
}: RivalBaseScene3DProps) {
  const { camera, size } = useThree();
  const smoothRef = useRef({cx: camRef.current.x, cz: camRef.current.y, dist: 28, yaw: camRef.current.yaw ?? DEFAULT_ISO_YAW, pitch: camRef.current.pitch ?? DEFAULT_ISO_PITCH, initialized: false,});
  const computeFacingKey = (yaw: number) => {
    const sx = Math.sin(yaw);
    const cz = Math.cos(yaw);
    return `${cz < -0.15 ? 1 : 0}${cz > 0.15 ? 1 : 0}${sx < -0.15 ? 1 : 0}${sx > 0.15 ? 1 : 0}`;
  };
  const [facingKey, setFacingKey] = useState<string>(() => computeFacingKey(camRef.current.yaw ?? DEFAULT_ISO_YAW));
  const facingKeyRef = useRef(facingKey);
  const atmo = useMemo(() => getEmpireAtmosphere(mapHour, mapWeather), [mapHour, mapWeather]);
  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    if (followRef.current && selectedGeneralIdRef.current) {
      const livePos = livePosMapRef.current.get(selectedGeneralIdRef.current);
      if (livePos) {
        const nextX = camRef.current.x + (livePos.x - camRef.current.x) * Math.min(1, dt * 6);
        const nextZ = camRef.current.y + (livePos.z - camRef.current.y) * Math.min(1, dt * 6);
        camRef.current = clampCameraRef.current(nextX, nextZ, Math.max(1.75, camRef.current.zoom), camRef.current.yaw, camRef.current.pitch);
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
    const spanW = 24.0 * Math.abs(Math.cos(targetYaw)) + 15.5 * Math.abs(Math.sin(targetYaw)) + 2.4;
    const spanD = 24.0 * Math.abs(Math.sin(targetYaw)) + 15.5 * Math.abs(Math.cos(targetYaw)) + 2.2;
    const projectedH = spanD * Math.sin(targetPitch) + 4.4;
    const fitDist = Math.max((projectedH * 0.5) / vHalfTan, (spanW * 0.5) / hHalfTan);
    const targetCx = cam.x;
    const targetCz = cam.y;
    const targetDist = Math.max(9.5, Math.min(140, fitDist / Math.max(0.55, cam.zoom)));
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
  });
  const hideN = facingKey[0] === "1";
  const hideS = facingKey[1] === "1";
  const hideW = facingKey[2] === "1";
  const hideE = facingKey[3] === "1";
  return (
    <>
      <FlatHQStudioRig isNight={atmo.isNight} isGolden={atmo.isGolden} isDawn={atmo.isDawn} isRaining={atmo.isRaining} isStorm={atmo.isStorm} useRoomBulbs />
      <FlatHQNeighborhood3D isNight={atmo.isNight} highHeat={grudge >= 55} entranceMode="syndicate" />
      <StaticMatrixFreezer freezeKey={`rv_ctx_${accentColor}_${atmo.isNight}`}>
        <InnerBlockCityContext3D variant="syndicate" accentColor={accentColor} bounds={RIVAL_CORE_BOUNDS} isNight={atmo.isNight} />
      </StaticMatrixFreezer>
      <group>
        <StaticMatrixFreezer freezeKey={`${atmo.isNight}_${atmo.isLit}`}>
          <CompactCompoundShell3D
            minX={RIVAL_CORE_BOUNDS.minX}
            maxX={RIVAL_CORE_BOUNDS.maxX}
            minZ={RIVAL_CORE_BOUNDS.minZ}
            maxZ={RIVAL_CORE_BOUNDS.maxZ}
            pilasters={RIVAL_CORE_PILASTERS}
            isNight={atmo.isNight}
            isLit={atmo.isLit}
            variant="syndicate"
          />
        </StaticMatrixFreezer>
        <EmpireNeonSign3D position={[0, 2.62, RIVAL_CORE_BOUNDS.minZ - 0.1]} width={7.8} height={0.9} label={rivalName} textHex="#fff7ed" borderHex={accentColor} />
        <FlatHQWallsAndDoors3D wallMode={wallMode} hideN={hideN} hideS={hideS} hideW={hideW} hideE={hideE} livePosMapRef={livePosMapRef} walls={RIVAL_CORE_WALLS} />
        {RIVAL_CORE_ROOMS.map((room) => (
          <FlatRoomBlock3D
            key={room.id}
            room={room}
            selected={selectedRoomId === room.id}
            roleTag={ROOM_OPS_CONFIG[room.id]?.roleTag}
            isNight={atmo.isNight}
            isLit={atmo.isLit}
            useBulbLight
            onClick={() => {if (wasDragRef.current) return; onSelectRoom(room.id);}}
          />
        ))}
        {generals.map((gen, idx) => (
          <LiveRivalGeneral3D
            key={gen.id}
            general={gen}
            idx={idx}
            selected={selectedGeneralId === gen.id}
            wasDragRef={wasDragRef}
            onSelectGeneral={onSelectGeneral}
            livePosMapRef={livePosMapRef}
            accentColor={accentColor}
          />
        ))}
      </group>
      <CompoundAnimals3D preset="rival" bounds={RIVAL_CORE_BOUNDS} />
      {!atmo.isRaining && <EnvironmentalParticles3D preset="compound" weather={mapWeather} isNight={atmo.isNight} nightFactor={atmo.isNight ? 0.9 : 0.15} bounds={[26, 9, 20]} center={[0, 2.0, 0]} />}
      <RivalBaseLabelProjector labelRefs={labelRefs} livePosMapRef={livePosMapRef} generals={generals} />
    </>
  );
}
