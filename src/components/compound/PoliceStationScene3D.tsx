import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import VoxelPerson from "../three/VoxelPerson";
import { CompoundAnimals3D } from "../three/ProceduralAnimals3D";
import { EnvironmentalParticles3D } from "../three/EnvironmentalParticles3D";
import {EmpireNeonSign3D, EmpireVehicle3D, Part, StaticMatrixFreezer, getEmpireAtmosphere, type SimsWallMode,} from "./EmpireBuilding3DKit";
import {DEFAULT_ISO_PITCH, DEFAULT_ISO_YAW, FlatHQStudioRig, type HQCameraState,} from "./CompoundHQScene3D";
import {CompactCompoundShell3D, FlatHQWallsAndDoors3D, FlatRoomBlock3D,} from "./FlatHQFloorplan3D";
import { FlatHQNeighborhood3D } from "./FlatHQNeighborhood3D";
import type { FlatRoomRect } from "./flatHQNav";
import {
  PLAYER_HOLDING_CELL_ID,
  POLICE_ALL_ROOMS,
  POLICE_BOUNDS,
  POLICE_CELLS,
  POLICE_OFFICERS_13,
  POLICE_OFFICE_WALK_SPOTS,
  POLICE_PILASTERS,
  POLICE_WALLS,
  findPolicePath,
  getPoliceAreaLabel,
  resolvePoliceCollision,
  type PoliceCellId,
  type PoliceInmateRecord,
  type PoliceOfficerProfile,
  type PoliceSpaceId,
} from "./policeStationData";
export interface PoliceLabelRefs {
  rooms: Record<string, HTMLButtonElement | null>;
  officers: Record<string, HTMLButtonElement | null>;
  inmates: Record<string, HTMLButtonElement | null>;
  player: HTMLButtonElement | null;
}
export interface LivePoliceTrack {
  x: number;
  y: number;
  z: number;
  spaceId: PoliceSpaceId | null;
  areaLabel: string;
  isWalking: boolean;
  pose: string;
}
const _projVec = new THREE.Vector3();
const _worldVec = new THREE.Vector3();
const PoliceLabelProjector = memo(function PoliceLabelProjector({labelRefs, livePosMapRef, officers, inmates, isPlayerArrested,}: {labelRefs: React.MutableRefObject<PoliceLabelRefs>; livePosMapRef: React.MutableRefObject<Map<string, LivePoliceTrack>>; officers: PoliceOfficerProfile[]; inmates: PoliceInmateRecord[]; isPlayerArrested: boolean;}) {
  const { camera, size } = useThree();
  const prevPosRef = useRef<Record<string, { x: number; y: number; s: number; vis: boolean }>>({});
  useEffect(() => {prevPosRef.current = {};}, [officers, inmates, isPlayerArrested]);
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
      const depthScale = Math.max(0.8, Math.min(1.06, 1.15 - dist * 0.008));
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
    for (let i = 0; i < officers.length; i++) {
      const off = officers[i];
      const lp = posMap.get(off.id);
      if (!lp) continue;
      projectEl(`po_${off.id}`, refs.officers[off.id], lp.x, lp.y + 1.88, lp.z, 10);
    }
    for (let i = 0; i < inmates.length; i++) {
      const inm = inmates[i];
      const lp = posMap.get(inm.id);
      if (!lp) continue;
      projectEl(`pi_${inm.id}`, refs.inmates[inm.id], lp.x, lp.y + 1.82, lp.z, 8);
    }
    if (isPlayerArrested) {const plp = posMap.get("__player_prisoner__"); if (plp) {projectEl("pp_player", refs.player, plp.x, plp.y + 1.92, plp.z, 14);}}
  });
  return null;
});
const GrittyPoliceFurniture3D = memo(function GrittyPoliceFurniture3D({isNight, isPlayerArrested, wantedStars,}: {isNight: boolean; isPlayerArrested: boolean; wantedStars: number;}) {
  return (
    <group>
      <Part p={[-9.4, 0.55, -7.6]} s={[6.2, 1.1, 1.25]} c="#3d352e" rough={0.88} />
      <Part p={[-9.4, 1.12, -7.6]} s={[6.35, 0.08, 1.38]} c="#525860" rough={0.65} />
      <Part p={[-11.2, 1.38, -7.5]} s={[0.45, 0.36, 0.08]} c="#1e293b" emissive="#38bdf8" ei={0.35} />
      <Part p={[-7.8, 1.38, -7.5]} s={[0.45, 0.36, 0.08]} c="#1e293b" emissive="#38bdf8" ei={0.35} />
      <Part p={[-12.3, 0.9, -9.1]} s={[1.3, 1.8, 0.9]} c="#363d45" metal={0.55} rough={0.65} />
      <Part p={[0, 0.08, -7.4]} s={[5.4, 0.03, 3.2]} c="#451a1a" rough={0.95} castShadow={false} />
      <Part p={[0, 0.45, -7.6]} s={[4.1, 0.84, 1.4]} c="#3c2415" rough={0.78} />
      <Part p={[0, 0.89, -7.6]} s={[4.2, 0.06, 1.5]} c="#52311d" rough={0.65} />
      <Part p={[0, 1.12, -7.5]} s={[0.58, 0.38, 0.08]} c="#111827" emissive="#f59e0b" ei={0.28} />
      <Part p={[3.35, 0.95, -8.85]} s={[1.35, 1.9, 1.35]} c="#272c33" metal={0.7} rough={0.48} />
      <Part p={[0, 1.68, -9.85]} s={[1.5, 0.85, 0.08]} c="#1e3a8a" />
      <Part p={[0, 1.68, -9.8]} s={[0.48, 0.48, 0.06]} c="#eab308" metal={0.75} rough={0.3} />
      <Part p={[7.05, 0.44, -7.85]} s={[2.9, 0.82, 1.3]} c="#3f464e" rough={0.75} />
      <Part p={[11.2, 0.44, -7.85]} s={[2.6, 0.82, 1.3]} c="#3f464e" rough={0.75} />
      <Part p={[9.0, 1.52, -9.85]} s={[3.6, 1.25, 0.08]} c="#574a3a" rough={0.9} />
      <Part p={[8.2, 1.6, -9.78]} s={[0.7, 0.5, 0.03]} c="#d4cfc4" />
      <Part p={[9.6, 1.45, -9.78]} s={[0.8, 0.45, 0.03]} c="#b91c1c" />
      <Part p={[-9.0, 0.44, -1.4]} s={[2.2, 0.82, 1.25]} c="#474c52" metal={0.72} rough={0.5} />
      <Part p={[-9.0, 0.3, -2.35]} s={[0.65, 0.54, 0.65]} c="#272b30" metal={0.65} rough={0.5} />
      <Part p={[-9.0, 0.3, -0.45]} s={[0.65, 0.54, 0.65]} c="#272b30" metal={0.65} rough={0.5} />
      <Part p={[-9.0, 2.25, -1.4]} s={[0.45, 0.18, 0.45]} c="#fef08a" emissive="#fbbf24" ei={isNight ? 1.5 : 0.9} />
      <Part p={[0, 0.52, -1.9]} s={[3.0, 1.04, 1.05]} c="#333942" rough={0.8} />
      <Part p={[-3.4, 0.3, -3.2]} s={[0.9, 0.55, 0.9]} c="#2d333a" metal={0.5} rough={0.65} />
      <Part p={[3.4, 0.3, -3.2]} s={[0.9, 0.55, 0.9]} c="#2d333a" metal={0.5} rough={0.65} />
      <mesh position={[-1.4, 0.07, 0.3]} rotation={[-Math.PI / 2, 0, 0.3]}> <circleGeometry args={[1.1, 14]} /> <meshBasicMaterial color="#181715" transparent opacity={0.34} depthWrite={false} /> </mesh>
      <mesh position={[1.8, 0.07, -0.4]} rotation={[-Math.PI / 2, 0, -0.2]}> <circleGeometry args={[0.9, 12]} /> <meshBasicMaterial color="#1e1b18" transparent opacity={0.3} depthWrite={false} /> </mesh>
      <Part p={[6.5, 1.05, -2.8]} s={[2.4, 2.1, 1.2]} c="#2f353c" metal={0.75} rough={0.48} />
      <Part p={[11.65, 1.05, -2.8]} s={[2.3, 2.1, 1.2]} c="#2f353c" metal={0.75} rough={0.48} />
      <Part p={[9.0, 0.34, -2.9]} s={[1.4, 0.65, 1.0]} c="#5c4228" rough={0.85} />
      {POLICE_CELLS.map((cell) => {
        const isPlayerCell = cell.id === PLAYER_HOLDING_CELL_ID;
        return (
          <group key={cell.id}>
            <Part p={[cell.x1 + 0.65, 0.28, 8.45]} s={[0.92, 0.1, 2.55]} c="#3b4248" metal={0.7} rough={0.58} />
            <Part p={[cell.x1 + 0.65, 0.38, 8.45]} s={[0.84, 0.12, 2.38]} c={isPlayerCell && isPlayerArrested ? "#6e5c44" : "#52493e"} rough={0.95} />
            <Part p={[cell.x1 + 0.25, 0.44, 7.55]} s={[0.52, 0.1, 0.36]} c="#8a8173" rough={0.92} />
            <Part p={[cell.x2 - 0.5, 0.28, 9.8]} s={[0.52, 0.54, 0.56]} c="#687078" metal={0.75} rough={0.38} />
            <mesh position={[(cell.x1 + cell.x2) * 0.5 + 0.25, 0.068, 6.7]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.72, 12]} />
              <meshBasicMaterial color="#141311" transparent opacity={0.38} depthWrite={false} />
            </mesh>
            {isPlayerCell && isPlayerArrested && (<Part p={[(cell.x1 + cell.x2) * 0.5, 0.072, 6.6]} s={[2.5, 0.02, 5.2]} c="#7f1d1d" emissive="#ef4444" ei={0.35} castShadow={false} />)}
          </group>
        );
      })}
      <EmpireVehicle3D position={[-16.2, 0.06, -4.5]} rotationY={Math.PI * 0.5} bodyColor="#0f172a" kind="van" isNight={isNight} />
      <EmpireVehicle3D position={[16.2, 0.06, -3.5]} rotationY={-Math.PI * 0.5} bodyColor="#1e293b" kind="sedan" isNight={isNight} />
      <Part p={[-16.2, 2.02, -4.5]} s={[0.25, 0.14, 0.95]} c="#1d4ed8" emissive={wantedStars >= 2 || isNight ? "#3b82f6" : "#1d4ed8"} ei={wantedStars >= 2 ? 1.8 : 0.7} />
      {[-8.5, -5.0, 5.5].map((bz, idx) => (
        <group key={idx} position={[-15.2, 0, bz]}><Part p={[0, 0.38, 0]} s={[0.45, 0.76, 1.8]} c="#474d54" rough={0.92} /><Part p={[-0.24, 0.56, 0]} s={[0.04, 0.16, 1.4]} c="#ca8a04" /></group>
      ))}
    </group>
  );
});
function shortestAngleLerp(current: number, target: number, lambda: number, dt: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}
function poseForPoliceRoom(spaceId: PoliceSpaceId): "idle" | "work" | "guard" {
  if (spaceId === "corridor_west" || spaceId === "corridor_center" || spaceId === "corridor_east" || spaceId === "armory_evidence") {return "guard";}
  if (spaceId === "charge_desk" || spaceId === "commissioner_office" || spaceId === "cid_detectives") {return "work";}
  return "idle";
}
const LivePoliceOfficer3D = memo(function LivePoliceOfficer3D({officer, idx, selected, wasDragRef, onSelectOfficer, livePosMapRef,}: {officer: PoliceOfficerProfile; idx: number; selected: boolean; wasDragRef: React.MutableRefObject<boolean>; onSelectOfficer: (id: string) => void; livePosMapRef: React.MutableRefObject<Map<string, LivePoliceTrack>>;}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const bodyRotRef = useRef<THREE.Group | null>(null);
  const safeStart = useMemo(() => {
    const spots = POLICE_OFFICE_WALK_SPOTS[officer.homeRoom] || POLICE_OFFICE_WALK_SPOTS.precinct_hall;
    const pick = spots[idx % spots.length];
    return resolvePoliceCollision(pick.x, pick.z);
  }, [officer.homeRoom, idx]);
  const posRef = useRef({x: safeStart.x, z: safeStart.z, rotY: idx % 2 === 0 ? 0 : Math.PI, speed: 0, bank: 0, pitch: 0, bobY: 0, walkClock: idx * 1.13,});
  const poseRef = useRef<{ pose: string; t0: number }>({pose: poseForPoliceRoom(officer.homeRoom), t0: 0,});
  const navRef = useRef({
    path: [] as { x: number; z: number }[],
    goalX: safeStart.x,
    goalZ: safeStart.z,
    goalRotY: idx % 2 === 0 ? 0 : Math.PI,
    goalRoomId: officer.homeRoom as PoliceSpaceId,
    goalPose: poseForPoliceRoom(officer.homeRoom),
    waitSec: 1.4 + (idx % 5) * 0.9,
    stepIdx: idx,
  });
  useEffect(() => {
    livePosMapRef.current.set(officer.id, {
      x: safeStart.x,
      y: 0.05,
      z: safeStart.z,
      spaceId: officer.homeRoom,
      areaLabel: getPoliceAreaLabel(safeStart.x, safeStart.z),
      isWalking: false,
      pose: poseForPoliceRoom(officer.homeRoom),
    });
    return () => {livePosMapRef.current.delete(officer.id);};
  }, [officer.id, officer.homeRoom, safeStart.x, safeStart.z, livePosMapRef]);
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    const t = clock.getElapsedTime();
    const g = groupRef.current;
    if (!g) return;
    const cur = posRef.current;
    const nav = navRef.current;
    const maxWalkSpeed = officer.isChief ? 2.25 : 2.55 + (idx % 3) * 0.12;
    const distToGoal = Math.hypot(nav.goalX - cur.x, nav.goalZ - cur.z);
    if (distToGoal < 0.35 && nav.path.length === 0) {
      nav.waitSec -= dt;
      if (nav.waitSec <= 0) {
        nav.stepIdx += 1;
        const nextRoomId = officer.patrolRooms[(nav.stepIdx + idx) % officer.patrolRooms.length] || officer.homeRoom;
        const spots = POLICE_OFFICE_WALK_SPOTS[nextRoomId] || POLICE_OFFICE_WALK_SPOTS.precinct_hall;
        const spot = spots[(nav.stepIdx + idx) % spots.length];
        nav.goalX = spot.x;
        nav.goalZ = spot.z;
        nav.goalRoomId = nextRoomId;
        nav.goalPose = poseForPoliceRoom(nextRoomId);
        nav.goalRotY = Math.atan2(-spot.x * 0.1, 4.5 - spot.z);
        nav.waitSec = 3.5 + ((idx * 1.1 + nav.stepIdx * 0.8) % 3.8);
        nav.path = findPolicePath(cur.x, cur.z, nav.goalX, nav.goalZ);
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
      const reachRadius = isFinalWp ? 0.15 : 0.36;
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
      const sway = Math.sin(t * 0.8 + idx * 1.9) * 0.16;
      cur.rotY = shortestAngleLerp(cur.rotY, nav.goalRotY + sway, 5.5, dt);
    }
    for (const [otherId, otherPos] of livePosMapRef.current.entries()) {
      if (otherId === officer.id) continue;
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
    const resolved = resolvePoliceCollision(cur.x, cur.z);
    cur.x = resolved.x;
    cur.z = Math.min(4.15, resolved.z);
    const isWalking = cur.speed > 0.24;
    const speedRatio = THREE.MathUtils.clamp(cur.speed / maxWalkSpeed, 0, 1);
    const activePose = isWalking ? "walk" : nav.goalPose;
    poseRef.current.pose = activePose;
    const targetBob = isWalking ? Math.abs(Math.sin(cur.walkClock)) * 0.032 * speedRatio : Math.sin(t * 2.1 + idx * 1.4) * 0.008;
    if (isWalking) cur.walkClock += dt * (7.2 + speedRatio * 2.5);
    cur.bobY = THREE.MathUtils.damp(cur.bobY, targetBob, 14, dt);
    cur.bank = THREE.MathUtils.damp(cur.bank, targetBank, 8.5, dt);
    cur.pitch = THREE.MathUtils.damp(cur.pitch, targetPitch, 8.5, dt);
    g.position.set(cur.x, 0.05 + cur.bobY, cur.z);
    if (bodyRotRef.current) {
      bodyRotRef.current.rotation.y = cur.rotY;
      bodyRotRef.current.rotation.z = cur.bank;
      bodyRotRef.current.rotation.x = cur.pitch;
    }
    let currentSpace: PoliceSpaceId | null = null;
    for (let i = 0; i < POLICE_ALL_ROOMS.length; i++) {const r = POLICE_ALL_ROOMS[i]; if (cur.x >= r.x1 && cur.x <= r.x2 && cur.z >= r.z1 && cur.z <= r.z2) {currentSpace = r.id; break;}}
    const existing = livePosMapRef.current.get(officer.id);
    if (existing) {
      existing.x = cur.x;
      existing.y = 0.05;
      existing.z = cur.z;
      existing.spaceId = currentSpace;
      existing.areaLabel = getPoliceAreaLabel(cur.x, cur.z);
      existing.isWalking = isWalking;
      existing.pose = activePose;
    } else {
      livePosMapRef.current.set(officer.id, {x: cur.x, y: 0.05, z: cur.z, spaceId: currentSpace, areaLabel: getPoliceAreaLabel(cur.x, cur.z), isWalking, pose: activePose,});
    }
  });
  return (
    <group
      ref={groupRef}
      position={[safeStart.x, 0.05, safeStart.z]}
      onClick={(e) => {
        e.stopPropagation();
        if (wasDragRef.current) return;
        onSelectOfficer(officer.id);
      }}
    >
      <group ref={bodyRotRef}>
        <group rotation={[0, -Math.PI / 2, 0]}> <VoxelPerson look={officer.vLook} pose="idle" poseRef={poseRef} facing={1} scale={officer.isChief ? 0.94 : 0.87} phase={(idx + 1) * 0.53} /> </group>
      </group>
      {(selected || officer.isChief) && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.4, 0.56, 24]} />
          <meshBasicMaterial color={selected ? "#facc15" : "#38bdf8"} transparent opacity={selected ? 0.95 : 0.7} />
        </mesh>
      )}
    </group>
  );
});
const LiveCellDetainee3D = memo(function LiveCellDetainee3D({entityId, cellId, vLook, isPlayer = false, selected, wasDragRef, onSelect, livePosMapRef,}: {
  entityId: string;
  cellId: PoliceCellId;
  vLook: Record<string, any>;
  isPlayer?: boolean;
  selected: boolean;
  wasDragRef: React.MutableRefObject<boolean>;
  onSelect: () => void;
  livePosMapRef: React.MutableRefObject<Map<string, LivePoliceTrack>>;
}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const bodyRotRef = useRef<THREE.Group | null>(null);
  const poseRef = useRef<{ pose: string; t0: number }>({ pose: "idle", t0: 0 });
  const cell = POLICE_CELLS.find((c) => c.id === cellId) || POLICE_CELLS[0];
  const centerX = (cell.x1 + cell.x2) * 0.5 + 0.35;
  const centerZ = 6.35;
  const stateRef = useRef({x: centerX, z: centerZ, rotY: Math.PI, phaseOffset: (cell.cellNumber || 1) * 1.4,});
  useEffect(() => {
    livePosMapRef.current.set(entityId, {x: centerX, y: 0.05, z: centerZ, spaceId: cellId, areaLabel: cell.shortLabel, isWalking: false, pose: "idle",});
    return () => {livePosMapRef.current.delete(entityId);};
  }, [entityId, cellId, cell.shortLabel, centerX, centerZ, livePosMapRef]);
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    const g = groupRef.current;
    if (!g) return;
    const t = clock.getElapsedTime() + stateRef.current.phaseOffset;
    const paceWave = Math.sin(t * 0.65);
    const isPacing = Math.abs(Math.cos(t * 0.65)) > 0.35;
    const px = centerX + Math.sin(t * 0.45) * 0.25;
    const pz = centerZ + paceWave * 0.85;
    const targetRot = Math.cos(t * 0.65) >= 0 ? 0 : Math.PI;
    stateRef.current.x = px;
    stateRef.current.z = pz;
    stateRef.current.rotY = shortestAngleLerp(stateRef.current.rotY, targetRot, 6.5, dt);
    poseRef.current.pose = isPacing ? "walk" : "idle";
    g.position.set(px, 0.05, pz);
    if (bodyRotRef.current) {bodyRotRef.current.rotation.y = stateRef.current.rotY;}
    const existing = livePosMapRef.current.get(entityId);
    if (existing) {
      existing.x = px;
      existing.y = 0.05;
      existing.z = pz;
      existing.spaceId = cellId;
      existing.areaLabel = cell.shortLabel;
      existing.isWalking = isPacing;
      existing.pose = poseRef.current.pose;
    } else {
      livePosMapRef.current.set(entityId, {x: px, y: 0.05, z: pz, spaceId: cellId, areaLabel: cell.shortLabel, isWalking: isPacing, pose: poseRef.current.pose,});
    }
  });
  return (
    <group
      ref={groupRef}
      position={[centerX, 0.05, centerZ]}
      onClick={(e) => {
        e.stopPropagation();
        if (wasDragRef.current) return;
        onSelect();
      }}
    >
      <group ref={bodyRotRef}>
        <group rotation={[0, -Math.PI / 2, 0]}> <VoxelPerson look={vLook} pose="idle" poseRef={poseRef} facing={1} scale={isPlayer ? 0.94 : 0.85} phase={(cell.cellNumber || 1) * 0.7} /> </group>
      </group>
      {(selected || isPlayer) && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.54, 24]} />
          <meshBasicMaterial color={isPlayer ? "#ef4444" : "#facc15"} transparent opacity={isPlayer ? 0.95 : 0.8} />
        </mesh>
      )}
    </group>
  );
});
export interface PoliceStationScene3DProps {
  wantedStars: number;
  inmates: PoliceInmateRecord[];
  isPlayerArrested: boolean;
  playerLook: Record<string, any>;
  mapHour: number;
  mapWeather: string;
  camRef: React.MutableRefObject<HQCameraState>;
  clampCameraRef: React.MutableRefObject< (x: number, y: number, zoom: number, yaw?: number, pitch?: number) => HQCameraState >;
  followRef: React.MutableRefObject<boolean>;
  followEntityIdRef: React.MutableRefObject<string | null>;
  wasDragRef: React.MutableRefObject<boolean>;
  labelRefs: React.MutableRefObject<PoliceLabelRefs>;
  livePosMapRef: React.MutableRefObject<Map<string, LivePoliceTrack>>;
  wallMode: SimsWallMode;
  selectedOfficerId: string | null;
  selectedRoomId: PoliceSpaceId | null;
  onSelectOfficer: (id: string) => void;
  onSelectRoom: (id: PoliceSpaceId) => void;
  onSelectPlayerCell: () => void;
}
export default function PoliceStationScene3D({
  wantedStars,
  inmates,
  isPlayerArrested,
  playerLook,
  mapHour,
  mapWeather,
  camRef,
  clampCameraRef,
  followRef,
  followEntityIdRef,
  wasDragRef,
  labelRefs,
  livePosMapRef,
  wallMode,
  selectedOfficerId,
  selectedRoomId,
  onSelectOfficer,
  onSelectRoom,
  onSelectPlayerCell,
}: PoliceStationScene3DProps) {
  const { camera, size } = useThree();
  const smoothRef = useRef({cx: camRef.current.x, cz: camRef.current.y, dist: 34, yaw: camRef.current.yaw ?? DEFAULT_ISO_YAW, pitch: camRef.current.pitch ?? DEFAULT_ISO_PITCH, initialized: false,});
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
    if (followRef.current && followEntityIdRef.current) {
      const livePos = livePosMapRef.current.get(followEntityIdRef.current);
      if (livePos) {
        const nextX = camRef.current.x + (livePos.x - camRef.current.x) * Math.min(1, dt * 6);
        const nextZ = camRef.current.y + (livePos.z - camRef.current.y) * Math.min(1, dt * 6);
        camRef.current = clampCameraRef.current(nextX, nextZ, Math.max(1.65, camRef.current.zoom), camRef.current.yaw, camRef.current.pitch);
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
    const spanW = 29.0 * Math.abs(Math.cos(targetYaw)) + 23.0 * Math.abs(Math.sin(targetYaw)) + 2.4;
    const spanD = 29.0 * Math.abs(Math.sin(targetYaw)) + 23.0 * Math.abs(Math.cos(targetYaw)) + 2.2;
    const projectedH = spanD * Math.sin(targetPitch) + 4.4;
    const fitDist = Math.max((projectedH * 0.5) / vHalfTan, (spanW * 0.5) / hHalfTan);
    const targetCx = cam.x;
    const targetCz = cam.y;
    const targetDist = Math.max(10.5, Math.min(155, fitDist / Math.max(0.55, cam.zoom)));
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
      <FlatHQStudioRig isNight={atmo.isNight} isGolden={atmo.isGolden} isDawn={atmo.isDawn} isRaining={atmo.isRaining} isStorm={atmo.isStorm} />
      <FlatHQNeighborhood3D isNight={atmo.isNight} highHeat={wantedStars >= 3} entranceMode="police" />
      <group>
        <StaticMatrixFreezer freezeKey={`pol_shell_${atmo.isNight}_${atmo.isLit}`}>
          <CompactCompoundShell3D
            minX={POLICE_BOUNDS.minX}
            maxX={POLICE_BOUNDS.maxX}
            minZ={POLICE_BOUNDS.minZ}
            maxZ={POLICE_BOUNDS.maxZ}
            pilasters={POLICE_PILASTERS}
            isNight={atmo.isNight}
            isLit={atmo.isLit}
            variant="syndicate"
          />
        </StaticMatrixFreezer>
        <EmpireNeonSign3D position={[0, 2.66, POLICE_BOUNDS.minZ - 0.1]} width={9.4} height={0.92} label="GHANA POLICE PRECINCT" textHex="#eff6ff" borderHex="#2563eb" />
        <FlatHQWallsAndDoors3D wallMode={wallMode} hideN={hideN} hideS={hideS} hideW={hideW} hideE={hideE} livePosMapRef={livePosMapRef} walls={POLICE_WALLS} />
        {POLICE_ALL_ROOMS.map((room) => (
          <FlatRoomBlock3D
            key={room.id}
            room={room as unknown as FlatRoomRect}
            selected={selectedRoomId === room.id}
            roleTag={room.kind === "cell" ? `CELL ${room.cellNumber}` : room.kind === "office" ? "OFFICE" : undefined}
            isNight={atmo.isNight}
            isLit={atmo.isLit}
            onClick={() => {if (wasDragRef.current) return; if (room.kind !== "corridor") onSelectRoom(room.id);}}
          />
        ))}
        <GrittyPoliceFurniture3D isNight={atmo.isNight} isPlayerArrested={isPlayerArrested} wantedStars={wantedStars} />
        {POLICE_OFFICERS_13.map((off, idx) => (
          <LivePoliceOfficer3D key={off.id} officer={off} idx={idx} selected={selectedOfficerId === off.id} wasDragRef={wasDragRef} onSelectOfficer={onSelectOfficer} livePosMapRef={livePosMapRef} />
        ))}
        {inmates.map((inm) => (
          <LiveCellDetainee3D
            key={inm.id}
            entityId={inm.id}
            cellId={inm.cellId}
            vLook={inm.vLook}
            selected={selectedRoomId === inm.cellId}
            wasDragRef={wasDragRef}
            onSelect={() => onSelectRoom(inm.cellId)}
            livePosMapRef={livePosMapRef}
          />
        ))}
        {isPlayerArrested && (
          <LiveCellDetainee3D
            entityId="__player_prisoner__"
            cellId={PLAYER_HOLDING_CELL_ID}
            vLook={playerLook}
            isPlayer
            selected={selectedRoomId === PLAYER_HOLDING_CELL_ID}
            wasDragRef={wasDragRef}
            onSelect={onSelectPlayerCell}
            livePosMapRef={livePosMapRef}
          />
        )}
      </group>
      <CompoundAnimals3D preset="police" bounds={POLICE_BOUNDS} />
      {!atmo.isRaining && <EnvironmentalParticles3D preset="compound" weather={mapWeather} isNight={atmo.isNight} nightFactor={atmo.isNight ? 0.9 : 0.15} bounds={[30, 9.5, 24]} center={[0, 2.0, 0]} />}
      <PoliceLabelProjector labelRefs={labelRefs} livePosMapRef={livePosMapRef} officers={POLICE_OFFICERS_13} inmates={inmates} isPlayerArrested={isPlayerArrested} />
    </>
  );
}
