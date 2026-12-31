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
import type { LiveSimTrack } from "./CompoundLabelsOverlay";
import {findConfidanteSuitePath, getConfidanteAreaLabel, resolveConfidanteSuiteCollision, type ConfidanteAvatarProfile, type ConfidanteSuiteLayout,} from "./confidanteSuiteData";
export interface ConfidanteLabelRefs {
  rooms: Record<string, HTMLButtonElement | null>;
  confidante: HTMLButtonElement | null;
}
export interface LiveConfidanteTrack extends LiveSimTrack {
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
const ConfidanteLabelProjector = memo(function ConfidanteLabelProjector({layout, confidanteId, labelRefs, livePosMapRef,}: {layout: ConfidanteSuiteLayout; confidanteId: string; labelRefs: React.MutableRefObject<ConfidanteLabelRefs>; livePosMapRef: React.MutableRefObject<Map<string, LiveConfidanteTrack>>;}) {
  const { camera, size } = useThree();
  const prevPosRef = useRef<Record<string, { x: number; y: number; s: number; vis: boolean }>>({});
  useEffect(() => {prevPosRef.current = {};}, [confidanteId, layout.variantKey]);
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
      const depthScale = Math.max(0.86, Math.min(1.1, 1.16 - dist * 0.0085));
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
    const lp = livePosMapRef.current.get(confidanteId);
    if (lp) {projectEl(`cp_${confidanteId}`, refs.confidante, lp.x, lp.y + 1.85, lp.z, 12);}
  });
  return null;
});
function shortestAngleLerp(current: number, target: number, lambda: number, dt: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}
const LiveConfidante3D = memo(function LiveConfidante3D({profile, layout, selected, isHappy, wasDragRef, onSelectConfidante, livePosMapRef,}: {
  profile: ConfidanteAvatarProfile;
  layout: ConfidanteSuiteLayout;
  selected: boolean;
  isHappy: boolean;
  wasDragRef: React.MutableRefObject<boolean>;
  onSelectConfidante: () => void;
  livePosMapRef: React.MutableRefObject<Map<string, LiveConfidanteTrack>>;
}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const bodyRotRef = useRef<THREE.Group | null>(null);
  const allSpots = useMemo(() => {
    const out: { x: number; z: number; roomId: RoomId }[] = [];
    for (const r of layout.rooms) {const spots = layout.walkSpots[r.id] || []; for (const s of spots) {out.push({ x: s.x, z: s.z, roomId: r.id });}}
    return out.length > 0 ? out : [{ x: 0, z: 1.4, roomId: layout.rooms[0].id }];
  }, [layout]);
  const safeStart = useMemo(() => resolveConfidanteSuiteCollision(layout, allSpots[0].x, allSpots[0].z), [layout, allSpots]);
  const posRef = useRef({x: safeStart.x, z: safeStart.z, rotY: 0, speed: 0, bank: 0, pitch: 0, bobY: 0, walkClock: 0,});
  const poseRef = useRef<{ pose: string; t0: number }>({ pose: "chill", t0: 0 });
  const navRef = useRef({
    path: [] as { x: number; z: number }[],
    goalX: safeStart.x,
    goalZ: safeStart.z,
    goalRotY: 0,
    goalPose: "chill" as "chill" | "idle" | "work",
    waitSec: 2.0,
    spotIdx: 0,
  });
  useEffect(() => {
    posRef.current = {x: safeStart.x, z: safeStart.z, rotY: 0, speed: 0, bank: 0, pitch: 0, bobY: 0, walkClock: 0,};
    poseRef.current = { pose: "chill", t0: 0 };
    navRef.current = {path: [], goalX: safeStart.x, goalZ: safeStart.z, goalRotY: 0, goalPose: "chill", waitSec: 1.8, spotIdx: 0,};
    livePosMapRef.current.clear();
    livePosMapRef.current.set(profile.id, {
      x: safeStart.x,
      y: 0.05,
      z: safeStart.z,
      roomId: layout.rooms[0]?.id || null,
      areaLabel: getConfidanteAreaLabel(layout, safeStart.x, safeStart.z),
      isWalking: false,
      pose: "chill",
    });
    return () => {livePosMapRef.current.delete(profile.id);};
  }, [profile.id, layout, safeStart.x, safeStart.z, livePosMapRef]);
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    const t = clock.getElapsedTime();
    const g = groupRef.current;
    if (!g) return;
    const cur = posRef.current;
    const nav = navRef.current;
    const maxWalkSpeed = 2.05;
    const distToGoal = Math.hypot(nav.goalX - cur.x, nav.goalZ - cur.z);
    if (distToGoal < 0.32 && nav.path.length === 0) {
      nav.waitSec -= dt;
      if (nav.waitSec <= 0) {
        nav.spotIdx = (nav.spotIdx + 1) % allSpots.length;
        const spot = allSpots[nav.spotIdx];
        nav.goalX = spot.x;
        nav.goalZ = spot.z;
        nav.goalPose = spot.roomId === "jollof_kitchen" ? "work" : nav.spotIdx % 2 === 0 ? "chill" : "idle";
        const roomRect = layout.rooms.find((r) => r.id === spot.roomId);
        if (roomRect) {
          const rcx = (roomRect.x1 + roomRect.x2) * 0.5;
          const rcz = (roomRect.z1 + roomRect.z2) * 0.5;
          nav.goalRotY = Math.atan2(rcx - spot.x, rcz - spot.z);
        }
        nav.waitSec = 3.4 + ((nav.spotIdx * 1.15) % 3.2);
        nav.path = findConfidanteSuitePath(layout, cur.x, cur.z, nav.goalX, nav.goalZ);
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
      const reachRadius = isFinalWp ? 0.14 : 0.34;
      if (dist <= reachRadius) {nav.path.shift();} else {
        const moveAngle = Math.atan2(dx, dz);
        const turnDelta = Math.atan2(Math.sin(moveAngle - cur.rotY), Math.cos(moveAngle - cur.rotY));
        const turnFactor = THREE.MathUtils.clamp(1 - Math.abs(turnDelta) * 0.35, 0.42, 1);
        const approachFactor = isFinalWp ? THREE.MathUtils.clamp(dist / 0.85, 0.3, 1) : 1;
        targetSpeed = maxWalkSpeed * turnFactor * approachFactor;
        cur.speed = THREE.MathUtils.damp(cur.speed, targetSpeed, 7.2, dt);
        const step = Math.min(dist, cur.speed * dt);
        cur.x += (dx / dist) * step;
        cur.z += (dz / dist) * step;
        cur.rotY = shortestAngleLerp(cur.rotY, moveAngle, 9.5, dt);
        const speedRatio = cur.speed / maxWalkSpeed;
        targetBank = THREE.MathUtils.clamp(-turnDelta * 0.14 * speedRatio, -0.09, 0.09);
        targetPitch = 0.032 * speedRatio;
      }
    } else {
      cur.speed = THREE.MathUtils.damp(cur.speed, 0, 9.0, dt);
      const idleSway = Math.sin(t * 0.72) * 0.14;
      cur.rotY = shortestAngleLerp(cur.rotY, nav.goalRotY + idleSway, 5.0, dt);
    }
    const resolved = resolveConfidanteSuiteCollision(layout, cur.x, cur.z);
    cur.x = resolved.x;
    cur.z = resolved.z;
    const isWalking = cur.speed > 0.2;
    const speedRatio = THREE.MathUtils.clamp(cur.speed / maxWalkSpeed, 0, 1);
    const activePose = isWalking ? "walk" : nav.goalPose;
    if (isWalking) {cur.walkClock += dt * (6.8 + speedRatio * 2.2);}
    poseRef.current.pose = activePose;
    const targetBob = isWalking ? Math.abs(Math.sin(cur.walkClock)) * 0.028 * speedRatio : Math.sin(t * 2.0) * 0.007;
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
    for (let i = 0; i < layout.rooms.length; i++) {const r = layout.rooms[i]; if (cur.x >= r.x1 && cur.x <= r.x2 && cur.z >= r.z1 && cur.z <= r.z2) {currentRoom = r.id; break;}}
    const existing = livePosMapRef.current.get(profile.id);
    if (existing) {
      existing.x = cur.x;
      existing.y = 0.05;
      existing.z = cur.z;
      existing.roomId = currentRoom;
      existing.areaLabel = getConfidanteAreaLabel(layout, cur.x, cur.z);
      existing.isWalking = isWalking;
      existing.pose = activePose;
    } else {
      livePosMapRef.current.set(profile.id, {x: cur.x, y: 0.05, z: cur.z, roomId: currentRoom, areaLabel: getConfidanteAreaLabel(layout, cur.x, cur.z), isWalking, pose: activePose,});
    }
  });
  return (
    <group
      ref={groupRef}
      position={[safeStart.x, 0.05, safeStart.z]}
      onClick={(e) => {
        e.stopPropagation();
        if (wasDragRef.current) return;
        onSelectConfidante();
      }}
    >
      <group ref={bodyRotRef}> <group rotation={[0, -Math.PI / 2, 0]}> <VoxelPerson look={profile.vLook} pose="chill" poseRef={poseRef} facing={1} scale={0.92} phase={0.73} /> </group> </group>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.56, 24]} />
        <meshBasicMaterial color={selected ? "#facc15" : isHappy ? "#f472b6" : profile.accentColor} transparent opacity={selected ? 0.92 : 0.6} />
      </mesh>
    </group>
  );
});
export interface ConfidanteSuiteScene3DProps {
  profile: ConfidanteAvatarProfile;
  layout: ConfidanteSuiteLayout;
  isHappy: boolean;
  mapHour: number;
  mapWeather: string;
  camRef: React.MutableRefObject<HQCameraState>;
  clampCameraRef: React.MutableRefObject< (x: number, y: number, zoom: number, yaw?: number, pitch?: number) => HQCameraState >;
  followRef: React.MutableRefObject<boolean>;
  wasDragRef: React.MutableRefObject<boolean>;
  labelRefs: React.MutableRefObject<ConfidanteLabelRefs>;
  livePosMapRef: React.MutableRefObject<Map<string, LiveConfidanteTrack>>;
  wallMode: SimsWallMode;
  selectedConfidante: boolean;
  selectedRoomId: RoomId | null;
  onSelectConfidante: () => void;
  onSelectRoom: (id: RoomId) => void;
}
export default function ConfidanteSuiteScene3D({
  profile,
  layout,
  isHappy,
  mapHour,
  mapWeather,
  camRef,
  clampCameraRef,
  followRef,
  wasDragRef,
  labelRefs,
  livePosMapRef,
  wallMode,
  selectedConfidante,
  selectedRoomId,
  onSelectConfidante,
  onSelectRoom,
}: ConfidanteSuiteScene3DProps) {
  const { camera, size } = useThree();
  const smoothRef = useRef({cx: camRef.current.x, cz: camRef.current.y, dist: 20, yaw: camRef.current.yaw ?? DEFAULT_ISO_YAW, pitch: camRef.current.pitch ?? DEFAULT_ISO_PITCH, initialized: false,});
  const computeFacingKey = (yaw: number) => {
    const sx = Math.sin(yaw);
    const cz = Math.cos(yaw);
    return `${cz < -0.15 ? 1 : 0}${cz > 0.15 ? 1 : 0}${sx < -0.15 ? 1 : 0}${sx > 0.15 ? 1 : 0}`;
  };
  const [facingKey, setFacingKey] = useState<string>(() => computeFacingKey(camRef.current.yaw ?? DEFAULT_ISO_YAW));
  const facingKeyRef = useRef(facingKey);
  const atmo = useMemo(() => getEmpireAtmosphere(mapHour, mapWeather), [mapHour, mapWeather]);
  const spanX = layout.bounds.maxX - layout.bounds.minX;
  const spanZ = layout.bounds.maxZ - layout.bounds.minZ;
  const signCx = (layout.bounds.minX + layout.bounds.maxX) * 0.5;
  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    if (followRef.current) {
      const livePos = livePosMapRef.current.get(profile.id);
      if (livePos) {
        const nextX = camRef.current.x + (livePos.x - camRef.current.x) * Math.min(1, dt * 6);
        const nextZ = camRef.current.y + (livePos.z - camRef.current.y) * Math.min(1, dt * 6);
        camRef.current = clampCameraRef.current(nextX, nextZ, Math.max(1.5, camRef.current.zoom), camRef.current.yaw, camRef.current.pitch);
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
    const fitW = (spanX + 3.4) * Math.abs(Math.cos(targetYaw)) + (spanZ + 3.4) * Math.abs(Math.sin(targetYaw)) + 2.0;
    const fitD = (spanX + 3.4) * Math.abs(Math.sin(targetYaw)) + (spanZ + 3.4) * Math.abs(Math.cos(targetYaw)) + 2.0;
    const projectedH = fitD * Math.sin(targetPitch) + 4.0;
    const fitDist = Math.max((projectedH * 0.5) / vHalfTan, (fitW * 0.5) / hHalfTan);
    const targetCx = cam.x;
    const targetCz = cam.y;
    const targetDist = Math.max(8.0, Math.min(110, fitDist / Math.max(0.55, cam.zoom)));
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
      <FlatHQNeighborhood3D isNight={atmo.isNight} highHeat={false} entranceMode="dating" />
      <StaticMatrixFreezer freezeKey={`cf_ctx_${layout.variantKey}_${profile.accentColor}_${atmo.isNight}`}>
        <InnerBlockCityContext3D variant="dating" accentColor={profile.accentColor} bounds={layout.bounds} isNight={atmo.isNight} />
      </StaticMatrixFreezer>
      <group>
        <StaticMatrixFreezer freezeKey={`${layout.variantKey}_${atmo.isNight}_${atmo.isLit}`}>
          <CompactCompoundShell3D
            minX={layout.bounds.minX}
            maxX={layout.bounds.maxX}
            minZ={layout.bounds.minZ}
            maxZ={layout.bounds.maxZ}
            pilasters={layout.pilasters}
            isNight={atmo.isNight}
            isLit={atmo.isLit}
            variant="dating"
          />
        </StaticMatrixFreezer>
        <EmpireNeonSign3D
          position={[signCx, 2.62, layout.bounds.minZ - 0.1]}
          width={Math.min(7.6, Math.max(5.0, spanX * 0.62))}
          height={0.84}
          label={profile.venueName}
          textHex="#fdf2f8"
          borderHex={profile.accentColor}
        />
        <FlatHQWallsAndDoors3D wallMode={wallMode} hideN={hideN} hideS={hideS} hideW={hideW} hideE={hideE} livePosMapRef={livePosMapRef} walls={layout.walls} />
        {layout.rooms.map((room) => (
          <FlatRoomBlock3D key={`${layout.variantKey}_${room.id}`} room={room} selected={selectedRoomId === room.id} isNight={atmo.isNight} isLit={atmo.isLit} useBulbLight onClick={() => {if (wasDragRef.current) return; onSelectRoom(room.id);}} />
        ))}
        <LiveConfidante3D profile={profile} layout={layout} selected={selectedConfidante} isHappy={isHappy} wasDragRef={wasDragRef} onSelectConfidante={onSelectConfidante} livePosMapRef={livePosMapRef} />
      </group>
      <CompoundAnimals3D preset="confidante" bounds={layout.bounds} />
      {!atmo.isRaining && <EnvironmentalParticles3D preset="compound" weather={mapWeather} isNight={atmo.isNight} nightFactor={atmo.isNight ? 0.9 : 0.15} bounds={[22, 8.5, 18]} center={[0, 1.8, 0]} />}
      <ConfidanteLabelProjector layout={layout} confidanteId={profile.id} labelRefs={labelRefs} livePosMapRef={livePosMapRef} />
    </>
  );
}
