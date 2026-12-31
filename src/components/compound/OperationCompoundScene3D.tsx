import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import VoxelPerson from "../three/VoxelPerson";
import {
  EmpireNeonSign3D,
  Part,
  RoundedPart,
  StaticMatrixFreezer,
  getEmpireAtmosphere,
  type SimsWallMode,
} from "./EmpireBuilding3DKit";
import { SMOOTH_CANOPY_GEO } from "./CurvedGeometryKit";
import {
  CompactCompoundShell3D,
  FlatHQWallsAndDoors3D,
  PlasticChair3D,
  useFlatFloorMaterial,
} from "./FlatHQFloorplan3D";
import { FlatHQNeighborhood3D } from "./FlatHQNeighborhood3D";
import { InnerBlockCityContext3D } from "./InnerBlockCityContext3D";
import {
  DEFAULT_ISO_PITCH,
  DEFAULT_ISO_YAW,
  FlatHQStudioRig,
  type HQCameraState,
} from "./CompoundHQScene3D";
import { WALL_H } from "./flatHQNav";
import {
  findCompoundPath,
  resolveCompoundCollision,
  type CompoundDecorProp,
  type CompoundRugDef,
  type CompoundStationDef,
  type CompoundWallDecor,
  type OperationCompoundSpec,
  type OperationRoomDef,
  type StationPropKind,
  type VoxelLook,
} from "./operationCompoundData";
import { RoomDressingLayer3D } from "./OperationCompoundDecor3D";
import { CompoundAnimals3D } from "../three/ProceduralAnimals3D";
import { EnvironmentalParticles3D } from "../three/EnvironmentalParticles3D";
import { useMapPerfProfile } from "../three/pixel";

export interface OperationAgentProfile {
  id: string;
  name: string;
  role: string;
  isPlayerCrew: boolean;
  crewId?: string;
  crewRef?: any;
  gender?: "male" | "female";
  portraitLook?: Record<string, any>;
  level?: number;
  morale?: number;
  injured?: boolean;
  homeStationId: string;
  accentColor: string;
  look: VoxelLook;
}

export interface LiveAgentTrack {
  x: number;
  z: number;
  moving: boolean;
  activity: string;
}

export interface OperationLabelRefs {
  agents: Record<string, HTMLButtonElement | null>;
  stations: Record<string, HTMLButtonElement | null>;
}

const _projVec = new THREE.Vector3();

function shortestAngleLerp(current: number, target: number, lambda: number, dt: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}

const StationPropMesh3D = memo(function StationPropMesh3D({
  kind,
  accent,
  isNight,
}: {
  kind: StationPropKind;
  accent: string;
  isNight: boolean;
}) {
  const glow = isNight ? 1.55 : 1.0;
  switch (kind) {
    case "vault_door":
      return (
        <group>
          <Part p={[0, 1.05, 0]} s={[1.85, 2.1, 0.52]} c="#27272a" metal={0.85} rough={0.32} />
          <Part p={[0, 1.05, 0.24]} s={[1.52, 1.82, 0.14]} c="#3f3f46" metal={0.9} rough={0.26} />
          <mesh position={[0, 1.08, 0.36]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.12, 16]} />
            <meshStandardMaterial color="#eab308" metalness={0.92} roughness={0.22} />
          </mesh>
          <Part p={[0, 1.08, 0.44]} s={[0.66, 0.08, 0.06]} c="#facc15" metal={0.9} rough={0.2} />
          <Part p={[0, 1.08, 0.44]} s={[0.08, 0.66, 0.06]} c="#facc15" metal={0.9} rough={0.2} />
          <Part p={[-0.62, 1.72, 0.34]} s={[0.24, 0.1, 0.06]} c="#22c55e" emissive="#22c55e" ei={glow} />
          <Part p={[0.58, 0.24, 0.55]} s={[0.48, 0.48, 0.36]} c="#f59e0b" metal={0.88} rough={0.24} />
          <Part p={[-0.64, 0.18, 0.58]} s={[0.44, 0.36, 0.32]} c="#16a34a" rough={0.82} />
        </group>
      );
    case "counting_desk":
      return (
        <group>
          <RoundedPart p={[0, 0.44, 0]} s={[1.82, 0.11, 1.02]} radius="md" c="#6d4324" rough={0.54} />
          {[[-0.78, -0.4], [0.78, -0.4], [-0.78, 0.4], [0.78, 0.4]].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.22, lz]}><cylinderGeometry args={[0.045, 0.055, 0.44, 10]} /><meshStandardMaterial color="#27272a" metalness={0.7} roughness={0.4} /></mesh>
          ))}
          <RoundedPart p={[-0.46, 0.62, -0.08]} s={[0.42, 0.28, 0.34]} radius="sm" c="#1e293b" metal={0.65} rough={0.35} />
          <RoundedPart p={[-0.46, 0.72, 0.09]} s={[0.26, 0.08, 0.05]} radius="sm" c="#22d3ee" emissive="#22d3ee" ei={glow} />
          <RoundedPart p={[0.18, 0.58, 0.04]} s={[0.44, 0.22, 0.3]} radius="md" c="#15803d" rough={0.82} />
          <RoundedPart p={[0.56, 0.64, -0.14]} s={[0.38, 0.28, 0.26]} radius="md" c="#16a34a" rough={0.82} />
          <RoundedPart p={[-0.02, 0.54, 0.26]} s={[0.3, 0.12, 0.2]} radius="md" c="#eab308" metal={0.8} rough={0.25} />
          <PlasticChair3D p={[-0.4, 0, 0.78]} rotY={Math.PI} color="#dc2626" />
          <PlasticChair3D p={[0.4, 0, 0.78]} rotY={Math.PI} color="#dc2626" />
        </group>
      );
    case "medical_bed":
      return (
        <group>
          <RoundedPart p={[0, 0.36, 0]} s={[1.15, 0.14, 1.95]} radius="md" c="#cbd5e1" metal={0.75} rough={0.32} />
          <RoundedPart p={[0, 0.5, 0]} s={[1.05, 0.19, 1.85]} radius="lg" c="#f8fafc" rough={0.82} />
          <RoundedPart p={[0, 0.63, -0.66]} s={[0.84, 0.16, 0.4]} radius="pillow" c="#e2e8f0" rough={0.88} />
          <RoundedPart p={[0, 0.6, 0.25]} s={[1.07, 0.1, 1.06]} radius="lg" c="#0d9488" rough={0.8} />
          <mesh position={[0.74, 0.95, -0.58]}><cylinderGeometry args={[0.024, 0.028, 1.9, 10]} /><meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.26} /></mesh>
          <RoundedPart p={[0.74, 1.72, -0.58]} s={[0.24, 0.32, 0.13]} radius="lg" c="#38bdf8" emissive="#38bdf8" ei={glow * 0.7} />
          <RoundedPart p={[-0.78, 0.82, -0.52]} s={[0.42, 0.42, 0.34]} radius="md" c="#1e293b" metal={0.6} rough={0.36} />
          <RoundedPart p={[-0.78, 0.88, -0.34]} s={[0.32, 0.22, 0.05]} radius="sm" c="#10b981" emissive="#10b981" ei={glow} />
        </group>
      );
    case "pharmacy_rack":
      return (
        <group>
          <Part p={[0, 0.95, 0]} s={[1.55, 1.9, 0.46]} c="#e2e8f0" rough={0.48} />
          <Part p={[0, 1.48, 0.16]} s={[1.38, 0.06, 0.24]} c="#94a3b8" metal={0.6} rough={0.35} />
          <Part p={[0, 1.0, 0.16]} s={[1.38, 0.06, 0.24]} c="#94a3b8" metal={0.6} rough={0.35} />
          <Part p={[-0.4, 1.62, 0.18]} s={[0.16, 0.24, 0.14]} c="#10b981" emissive="#10b981" ei={0.6} />
          <Part p={[0.0, 1.62, 0.18]} s={[0.16, 0.24, 0.14]} c="#38bdf8" emissive="#38bdf8" ei={0.6} />
          <Part p={[0.42, 1.62, 0.18]} s={[0.16, 0.24, 0.14]} c="#f59e0b" emissive="#f59e0b" ei={0.6} />
          <Part p={[0, 1.96, 0.16]} s={[0.52, 0.14, 0.08]} c="#ef4444" emissive="#ef4444" ei={glow} />
        </group>
      );
    case "mixing_console":
      return (
        <group>
          <RoundedPart p={[0, 0.45, 0]} s={[1.85, 0.78, 0.88]} radius="sm" c="#18181b" rough={0.44} metal={0.35} />
          <RoundedPart p={[0, 0.9, -0.06]} s={[1.76, 0.18, 0.74]} r={[0.22, 0, 0]} radius="md" c="#27272a" metal={0.55} rough={0.35} />
          <RoundedPart p={[-0.55, 1.0, -0.18]} s={[0.46, 0.05, 0.24]} r={[0.22, 0, 0]} radius="md" c="#f59e0b" emissive="#f59e0b" ei={glow} />
          <RoundedPart p={[0.05, 1.0, -0.18]} s={[0.46, 0.05, 0.24]} r={[0.22, 0, 0]} radius="md" c="#22d3ee" emissive="#22d3ee" ei={glow} />
          <RoundedPart p={[0.62, 1.0, -0.18]} s={[0.38, 0.05, 0.24]} r={[0.22, 0, 0]} radius="md" c="#a855f7" emissive="#a855f7" ei={glow} />
          <RoundedPart p={[-0.78, 1.32, -0.34]} s={[0.34, 0.44, 0.32]} radius="sm" c="#09090b" rough={0.48} />
          <RoundedPart p={[0.78, 1.32, -0.34]} s={[0.34, 0.44, 0.32]} radius="sm" c="#09090b" rough={0.48} />
          <mesh position={[-0.78, 1.32, -0.17]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.04, 14]} /><meshStandardMaterial color="#eab308" metalness={0.75} roughness={0.28} /></mesh>
          <mesh position={[0.78, 1.32, -0.17]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.04, 14]} /><meshStandardMaterial color="#eab308" metalness={0.75} roughness={0.28} /></mesh>
          <PlasticChair3D p={[0, 0, 0.76]} rotY={Math.PI} color="#f59e0b" />
        </group>
      );
    case "vocal_booth":
      return (
        <group>
          <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.76, 0.8, 0.12, 20]} /><meshStandardMaterial color="#451a03" roughness={0.82} /></mesh>
          <mesh position={[0, 0.72, 0]}><cylinderGeometry args={[0.025, 0.03, 1.32, 10]} /><meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} /></mesh>
          <mesh position={[0, 1.44, 0.05]}><capsuleGeometry args={[0.06, 0.12, 6, 10]} /><meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.25} /></mesh>
          <RoundedPart p={[0, 1.15, -0.58]} s={[1.15, 1.65, 0.12]} radius="sm" c="#27272a" rough={0.9} />
          <RoundedPart p={[0, 1.88, -0.5]} s={[0.62, 0.14, 0.09]} radius="md" c="#ef4444" emissive="#ef4444" ei={glow} />
        </group>
      );
    case "camera_rig":
      return (
        <group>
          <RoundedPart p={[0, 0.06, 0]} s={[1.6, 0.12, 1.4]} radius="md" c="#18181b" rough={0.62} />
          <mesh position={[0, 0.65, 0.2]}><cylinderGeometry args={[0.04, 0.055, 1.25, 10]} /><meshStandardMaterial color="#3f3f46" metalness={0.82} roughness={0.3} /></mesh>
          <RoundedPart p={[0, 1.32, 0.18]} s={[0.38, 0.28, 0.48]} radius="md" c="#09090b" metal={0.7} rough={0.32} />
          <mesh position={[0, 1.32, -0.14]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.1, 0.26, 14]} /><meshStandardMaterial color="#334155" metalness={0.88} roughness={0.2} /></mesh>
          <mesh position={[-0.62, 1.15, -0.35]}><cylinderGeometry args={[0.032, 0.04, 1.95, 8]} /><meshStandardMaterial color="#52525b" metalness={0.8} roughness={0.32} /></mesh>
          <RoundedPart p={[-0.62, 1.95, -0.25]} s={[0.46, 0.46, 0.12]} radius="lg" c="#f8fafc" emissive={accent} ei={glow} />
          <mesh position={[0.62, 1.15, -0.35]}><cylinderGeometry args={[0.032, 0.04, 1.95, 8]} /><meshStandardMaterial color="#52525b" metalness={0.8} roughness={0.32} /></mesh>
          <RoundedPart p={[0.62, 1.95, -0.25]} s={[0.46, 0.46, 0.12]} radius="lg" c="#f8fafc" emissive={accent} ei={glow} />
        </group>
      );
    case "stream_desk":
      return (
        <group>
          <RoundedPart p={[0, 0.44, 0]} s={[1.7, 0.09, 0.82]} radius="lg" c="#1e293b" rough={0.42} metal={0.3} />
          <RoundedPart p={[-0.75, 0.22, 0]} s={[0.1, 0.44, 0.72]} radius="md" c="#0f172a" metal={0.7} rough={0.35} />
          <RoundedPart p={[0.75, 0.22, 0]} s={[0.1, 0.44, 0.72]} radius="md" c="#0f172a" metal={0.7} rough={0.35} />
          <RoundedPart p={[-0.44, 0.84, -0.18]} s={[0.56, 0.38, 0.06]} r={[0, 0.2, 0]} radius="sm" c="#09090b" metal={0.6} rough={0.3} />
          <Part p={[-0.44, 0.84, -0.14]} s={[0.48, 0.3, 0.02]} r={[0, 0.2, 0]} c={accent} emissive={accent} ei={glow} />
          <RoundedPart p={[0.24, 0.86, -0.2]} s={[0.68, 0.42, 0.06]} radius="sm" c="#09090b" metal={0.6} rough={0.3} />
          <Part p={[0.24, 0.86, -0.16]} s={[0.6, 0.34, 0.02]} c="#22d3ee" emissive="#22d3ee" ei={glow} />
          <RoundedPart p={[0, 0.52, 0.14]} s={[0.56, 0.05, 0.2]} radius="md" c="#334155" rough={0.5} />
          <PlasticChair3D p={[0, 0, 0.72]} rotY={Math.PI} color="#2563eb" />
        </group>
      );
    case "pulpit_altar":
      return (
        <group>
          <RoundedPart p={[0, 0.12, 0]} s={[2.1, 0.24, 1.35]} radius="md" c="#7c2d12" rough={0.75} />
          <RoundedPart p={[0, 0.68, 0.1]} s={[0.92, 0.96, 0.64]} radius="md" c="#5c3a21" rough={0.58} />
          <RoundedPart p={[0, 1.18, 0.1]} s={[1.08, 0.1, 0.76]} r={[0.18, 0, 0]} radius="md" c="#f59e0b" metal={0.72} rough={0.28} />
          <RoundedPart p={[0, 1.65, -0.45]} s={[0.14, 1.15, 0.1]} radius="md" c="#facc15" emissive="#f59e0b" ei={glow * 0.85} metal={0.85} rough={0.2} />
          <RoundedPart p={[0, 1.88, -0.45]} s={[0.68, 0.14, 0.1]} radius="md" c="#facc15" emissive="#f59e0b" ei={glow * 0.85} metal={0.85} rough={0.2} />
        </group>
      );
    case "server_rack":
      return (
        <group>
          <RoundedPart p={[-0.48, 1.0, 0]} s={[0.72, 2.0, 0.66]} radius="sm" c="#0f172a" metal={0.75} rough={0.32} />
          <RoundedPart p={[0.48, 1.0, 0]} s={[0.72, 2.0, 0.66]} radius="sm" c="#0f172a" metal={0.75} rough={0.32} />
          {[0.45, 0.85, 1.25, 1.65].map((y, idx) => (
            <React.Fragment key={idx}>
              <Part p={[-0.48, y, 0.34]} s={[0.56, 0.08, 0.03]} c={idx % 2 === 0 ? "#22d3ee" : "#22c55e"} emissive={idx % 2 === 0 ? "#22d3ee" : "#22c55e"} ei={glow} />
              <Part p={[0.48, y, 0.34]} s={[0.56, 0.08, 0.03]} c={idx % 2 === 0 ? "#a855f7" : "#22d3ee"} emissive={idx % 2 === 0 ? "#a855f7" : "#22d3ee"} ei={glow} />
            </React.Fragment>
          ))}
        </group>
      );
    case "war_table":
      return (
        <group>
          <RoundedPart p={[0, 0.42, 0]} s={[1.88, 0.13, 1.28]} radius="lg" c="#6d4324" rough={0.5} />
          <RoundedPart p={[0, 0.21, 0]} s={[1.42, 0.42, 0.88]} radius="md" c="#18181b" metal={0.55} rough={0.44} />
          <RoundedPart p={[0, 0.5, 0]} s={[1.64, 0.05, 1.04]} radius="md" c="#14532d" emissive={accent} ei={glow * 0.45} />
          <RoundedPart p={[-0.36, 0.6, -0.14]} s={[0.28, 0.2, 0.26]} radius="md" c="#16a34a" rough={0.8} />
          <RoundedPart p={[0.36, 0.62, 0.16]} s={[0.24, 0.24, 0.22]} radius="md" c="#facc15" emissive="#f59e0b" ei={glow * 0.6} />
          <RoundedPart p={[0.02, 0.64, -0.18]} s={[0.38, 0.28, 0.32]} radius="md" c="#15803d" rough={0.82} />
          <PlasticChair3D p={[-0.48, 0, 0.86]} rotY={Math.PI} color="#dc2626" />
          <PlasticChair3D p={[0.48, 0, 0.86]} rotY={Math.PI} color="#dc2626" />
        </group>
      );
    case "weapon_rack":
      return (
        <group>
          <RoundedPart p={[0, 0.96, 0]} s={[1.72, 1.92, 0.44]} radius="sm" c="#292524" rough={0.78} />
          <RoundedPart p={[0, 0.96, 0.18]} s={[1.56, 1.72, 0.08]} radius="sm" c="#44403c" metal={0.5} rough={0.55} />
          {[-0.5, -0.16, 0.18, 0.52].map((rx, i) => (
            <group key={i} position={[rx, 0.96, 0.24]}>
              <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.036, 0.04, 1.05, 8]} /><meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.28} /></mesh>
              <RoundedPart p={[0, -0.35, 0.03]} s={[0.14, 0.34, 0.1]} radius="md" c="#78350f" rough={0.75} />
            </group>
          ))}
          <RoundedPart p={[0, 1.88, 0.22]} s={[1.4, 0.08, 0.09]} radius="md" c="#ef4444" emissive="#ef4444" ei={glow} />
        </group>
      );
    case "casino_table":
      return (
        <group>
          <RoundedPart p={[0, 0.38, 0]} s={[1.88, 0.16, 1.18]} radius="lg" c="#5c2d16" rough={0.46} />
          <RoundedPart p={[0, 0.48, 0]} s={[1.64, 0.07, 0.96]} radius="lg" c="#15803d" rough={0.86} />
          <RoundedPart p={[0, 0.19, 0]} s={[1.18, 0.38, 0.68]} radius="md" c="#1c1917" rough={0.6} />
          <mesh position={[-0.45, 0.56, 0.1]}><cylinderGeometry args={[0.1, 0.1, 0.12, 14]} /><meshStandardMaterial color="#facc15" metalness={0.82} roughness={0.22} /></mesh>
          <mesh position={[0.38, 0.56, -0.12]}><cylinderGeometry args={[0.12, 0.12, 0.14, 14]} /><meshStandardMaterial color="#ef4444" roughness={0.38} /></mesh>
          <RoundedPart p={[0.02, 0.54, 0.18]} s={[0.22, 0.04, 0.16]} radius="sm" c="#f8fafc" rough={0.7} />
          <PlasticChair3D p={[-0.45, 0, 0.82]} rotY={Math.PI} color="#dc2626" />
          <PlasticChair3D p={[0.45, 0, 0.82]} rotY={Math.PI} color="#dc2626" />
        </group>
      );
    case "car_pedestal":
      return (
        <group>
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.15, 1.25, 0.2, 24]} />
            <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.02, 1.14, 24]} />
            <meshBasicMaterial color={accent} transparent opacity={0.85} />
          </mesh>
          <Part p={[0, 0.46, 0]} s={[1.62, 0.36, 0.84]} c="#dc2626" metal={0.82} rough={0.2} />
          <Part p={[-0.08, 0.72, 0]} s={[0.92, 0.26, 0.74]} c="#0f172a" metal={0.85} rough={0.14} />
          <Part p={[0.8, 0.46, -0.26]} s={[0.06, 0.12, 0.18]} c="#fef3c7" emissive="#fef3c7" ei={glow} />
          <Part p={[0.8, 0.46, 0.26]} s={[0.06, 0.12, 0.18]} c="#fef3c7" emissive="#fef3c7" ei={glow} />
        </group>
      );
    case "cash_register":
      return (
        <group>
          <Part p={[0, 0.48, 0]} s={[1.75, 0.96, 0.72]} c="#78350f" rough={0.68} />
          <Part p={[0, 0.98, 0]} s={[1.82, 0.08, 0.8]} c="#b45309" rough={0.5} />
          <Part p={[-0.28, 1.18, -0.06]} s={[0.52, 0.34, 0.44]} c="#27272a" metal={0.6} rough={0.35} />
          <Part p={[-0.28, 1.38, -0.14]} s={[0.38, 0.14, 0.06]} c="#22c55e" emissive="#22c55e" ei={glow} />
          <Part p={[0.44, 1.12, 0.04]} s={[0.42, 0.2, 0.28]} c="#16a34a" rough={0.82} />
        </group>
      );
    case "laundry_press":
      return (
        <group>
          <Part p={[-0.45, 0.56, 0]} s={[0.78, 1.12, 0.78]} c="#e2e8f0" metal={0.45} rough={0.36} />
          <Part p={[0.45, 0.56, 0]} s={[0.78, 1.12, 0.78]} c="#e2e8f0" metal={0.45} rough={0.36} />
          <mesh position={[-0.45, 0.62, 0.41]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.06, 16]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={glow * 0.5} metalness={0.6} roughness={0.2} />
          </mesh>
          <mesh position={[0.45, 0.62, 0.41]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.06, 16]} />
            <meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={glow * 0.5} metalness={0.6} roughness={0.2} />
          </mesh>
          <Part p={[0, 1.18, -0.25]} s={[1.6, 0.14, 0.18]} c="#334155" metal={0.7} rough={0.35} />
        </group>
      );
    case "sparring_ring":
      return (
        <group>
          <Part p={[0, 0.08, 0]} s={[1.88, 0.16, 1.88]} c="#991b1b" rough={0.85} />
          <Part p={[0, 0.17, 0]} s={[1.64, 0.04, 1.64]} c="#dc2626" rough={0.88} />
          {[[-0.86, -0.86], [0.86, -0.86], [-0.86, 0.86], [0.86, 0.86]].map(([cx, cz], i) => (
            <Part key={i} p={[cx, 0.58, cz]} s={[0.1, 1.0, 0.1]} c="#facc15" metal={0.75} rough={0.3} />
          ))}
          <Part p={[0, 0.92, -0.86]} s={[1.76, 0.04, 0.04]} c="#f8fafc" rough={0.6} />
          <Part p={[0, 0.92, 0.86]} s={[1.76, 0.04, 0.04]} c="#f8fafc" rough={0.6} />
        </group>
      );
    case "crate_pallet":
      return (
        <group>
          <Part p={[0, 0.08, 0]} s={[1.55, 0.14, 1.15]} c="#78350f" rough={0.88} />
          <Part p={[-0.36, 0.44, -0.14]} s={[0.64, 0.58, 0.62]} c="#a16207" rough={0.84} />
          <Part p={[0.38, 0.42, 0.06]} s={[0.62, 0.54, 0.58]} c="#3f6212" rough={0.82} />
          <Part p={[0.02, 0.96, -0.06]} s={[0.58, 0.48, 0.54]} c="#92400e" rough={0.84} />
          <Part p={[0.02, 1.22, -0.06]} s={[0.42, 0.06, 0.36]} c={accent} emissive={accent} ei={0.5} />
        </group>
      );
    case "intel_archive":
      return (
        <group>
          <Part p={[0, 0.98, 0]} s={[1.7, 1.96, 0.48]} c="#5c3a21" rough={0.7} />
          <Part p={[-0.48, 1.44, 0.16]} s={[0.32, 0.36, 0.24]} c="#1d4ed8" rough={0.75} />
          <Part p={[0.02, 1.44, 0.16]} s={[0.32, 0.36, 0.24]} c="#b91c1c" rough={0.75} />
          <Part p={[0.48, 1.44, 0.16]} s={[0.32, 0.36, 0.24]} c="#ca8a04" rough={0.75} />
          <Part p={[-0.3, 0.88, 0.16]} s={[0.48, 0.36, 0.24]} c="#0f766e" rough={0.75} />
          <Part p={[0.36, 0.88, 0.16]} s={[0.44, 0.36, 0.24]} c="#7c3aed" rough={0.75} />
        </group>
      );
    case "lounge_couch":
      return (
        <group>
          <Part p={[0, 0.26, -0.18]} s={[1.72, 0.36, 0.72]} c="#7c2d12" rough={0.82} />
          <Part p={[0, 0.58, -0.46]} s={[1.72, 0.56, 0.22]} c="#9a3412" rough={0.8} />
          <Part p={[-0.78, 0.46, -0.18]} s={[0.18, 0.42, 0.72]} c="#9a3412" rough={0.8} />
          <Part p={[0.78, 0.46, -0.18]} s={[0.18, 0.42, 0.72]} c="#9a3412" rough={0.8} />
          <Part p={[0, 0.24, 0.55]} s={[1.05, 0.32, 0.46]} c="#18181b" metal={0.45} rough={0.32} />
          <Part p={[0.18, 0.46, 0.55]} s={[0.2, 0.12, 0.2]} c="#facc15" metal={0.8} rough={0.24} />
        </group>
      );
    case "tool_bench":
      return (
        <group>
          <Part p={[0, 0.48, 0]} s={[1.68, 0.1, 0.78]} c="#52525b" metal={0.75} rough={0.38} />
          <Part p={[-0.72, 0.24, 0]} s={[0.12, 0.48, 0.68]} c="#dc2626" metal={0.5} rough={0.45} />
          <Part p={[0.72, 0.24, 0]} s={[0.12, 0.48, 0.68]} c="#dc2626" metal={0.5} rough={0.45} />
          <Part p={[0, 1.04, -0.34]} s={[1.6, 1.05, 0.08]} c="#27272a" metal={0.65} rough={0.45} />
          <Part p={[-0.35, 0.64, 0.05]} s={[0.42, 0.22, 0.28]} c="#ef4444" metal={0.6} rough={0.35} />
          <Part p={[0.38, 0.6, 0.05]} s={[0.34, 0.14, 0.22]} c="#eab308" metal={0.75} rough={0.3} />
        </group>
      );
    case "exec_desk":
    default:
      return (
        <group>
          <Part p={[0, 0.44, 0]} s={[1.76, 0.88, 0.86]} c="#451a03" rough={0.55} />
          <Part p={[0, 0.9, 0]} s={[1.86, 0.08, 0.94]} c="#78350f" rough={0.42} />
          <Part p={[-0.42, 1.12, -0.14]} s={[0.52, 0.34, 0.08]} c="#0f172a" metal={0.65} rough={0.3} />
          <Part p={[-0.42, 1.12, -0.09]} s={[0.44, 0.26, 0.02]} c={accent} emissive={accent} ei={glow} />
          <Part p={[0.44, 1.02, 0.08]} s={[0.34, 0.16, 0.24]} c="#eab308" metal={0.8} rough={0.24} />
          <PlasticChair3D p={[0, 0, 0.78]} rotY={Math.PI} color="#b45309" />
        </group>
      );
  }
});

const StationReadyBeacon3D = memo(function StationReadyBeacon3D() {
  const beaconRef = useRef<THREE.Mesh | null>(null);
  const accumRef = useRef(0);
  useFrame(({ clock }, rawDelta) => {
    accumRef.current += rawDelta;
    if (accumRef.current < 0.032) return;
    accumRef.current = 0;
    if (beaconRef.current) {
      const t = clock.getElapsedTime();
      beaconRef.current.position.y = 2.22 + Math.sin(t * 3.4) * 0.14;
      beaconRef.current.rotation.y = t * 1.5;
    }
  });
  return (
    <mesh ref={beaconRef} position={[0, 2.22, 0]}>
      <octahedronGeometry args={[0.18, 0]} />
      <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.6} roughness={0.2} />
    </mesh>
  );
});

const InteractiveStation3D = memo(function InteractiveStation3D({
  station,
  selected,
  readyBadge,
  isNight,
  wasDragRef,
  onSelectStation,
}: {
  station: CompoundStationDef;
  selected: boolean;
  readyBadge: boolean;
  isNight: boolean;
  wasDragRef: React.MutableRefObject<boolean>;
  onSelectStation: (stationId: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const accent = station.accentColor || "#f59e0b";

  return (
    <group
      position={[station.x, 0, station.z]}
      rotation={[0, station.rotY ?? 0, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (wasDragRef.current) return;
        onSelectStation(station.id);
      }}
    >
      <StationPropMesh3D kind={station.propKind} accent={accent} isNight={isNight} />
      <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 1.08, 28]} />
        <meshBasicMaterial
          color={selected ? "#facc15" : hovered ? "#ffffff" : readyBadge ? "#22c55e" : accent}
          transparent
          opacity={selected ? 0.92 : hovered ? 0.72 : readyBadge ? 0.65 : 0.25}
        />
      </mesh>
      {readyBadge && <StationReadyBeacon3D />}
    </group>
  );
});

const OperationRoomFloor3D = memo(function OperationRoomFloor3D({
  room,
  decorProps,
  wallDecor,
  rugs,
  selected,
  isNight,
  isLit,
  wasDragRef,
  onFloorClick,
}: {
  room: OperationRoomDef;
  decorProps: CompoundDecorProp[];
  wallDecor: CompoundWallDecor[];
  rugs: CompoundRugDef[];
  selected: boolean;
  isNight: boolean;
  isLit: boolean;
  wasDragRef: React.MutableRefObject<boolean>;
  onFloorClick: (roomId: string, x: number, z: number) => void;
}) {
  const perf = useMapPerfProfile();
  const allowRoomPointLight = !perf.isMobile && !perf.isLowSpec && !perf.isSoft;
  const w = room.x2 - room.x1;
  const d = room.z2 - room.z1;
  const cx = (room.x1 + room.x2) * 0.5;
  const cz = (room.z1 + room.z2) * 0.5;
  const floorMat = useFlatFloorMaterial(room.floor, w, d);
  const bulbY = WALL_H - 0.36;
  const roomLit = Boolean(isLit || isNight);
  const bulbColor = room.lightColor || "#ffd584";
  const intensityScale = room.lightIntensity ?? 1.0;

  return (
    <group>
      <mesh
        position={[cx, 0.01, cz]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={floorMat}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          if (wasDragRef.current) return;
          onFloorClick(room.id, e.point.x, e.point.z);
        }}
      >
        <planeGeometry args={[w, d]} />
      </mesh>

      <RoomDressingLayer3D
        room={room}
        decorProps={decorProps}
        wallDecor={wallDecor}
        rugs={rugs}
        isNight={isNight}
      />

      {selected && (
        <group position={[cx, 0.04, cz]}>
          <Part p={[0, 0, -d * 0.5 + 0.12]} s={[w - 0.1, 0.025, 0.1]} c="#facc15" emissive="#facc15" ei={0.8} castShadow={false} />
          <Part p={[0, 0, d * 0.5 - 0.12]} s={[w - 0.1, 0.025, 0.1]} c="#facc15" emissive="#facc15" ei={0.8} castShadow={false} />
          <Part p={[-w * 0.5 + 0.12, 0, 0]} s={[0.1, 0.025, d - 0.1]} c="#facc15" emissive="#facc15" ei={0.8} castShadow={false} />
          <Part p={[w * 0.5 - 0.12, 0, 0]} s={[0.1, 0.025, d - 0.1]} c="#facc15" emissive="#facc15" ei={0.8} castShadow={false} />
        </group>
      )}
      <group>
        <Part p={[cx, WALL_H - 0.04, cz]} s={[0.15, 0.04, 0.15]} c="#27272a" rough={0.6} castShadow={false} />
        <Part p={[cx, WALL_H - 0.16, cz]} s={[0.024, 0.22, 0.024]} c="#18181b" rough={0.8} castShadow={false} />
        <mesh position={[cx, bulbY, cz]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial
            color={roomLit ? bulbColor : "#64748b"}
            emissive={roomLit ? bulbColor : "#000000"}
            emissiveIntensity={roomLit ? (isNight ? 2.8 : 1.9) : 0}
            roughness={0.2}
          />
        </mesh>
        {roomLit && allowRoomPointLight && (
          <pointLight
            position={[cx, bulbY, cz]}
            color={bulbColor}
            intensity={(isNight ? 10.0 : 7.5) * intensityScale}
            distance={Math.max(w, d) * 1.25 + 3.5}
            decay={1.6}
            castShadow={false}
          />
        )}
        {roomLit && !allowRoomPointLight && (
          <mesh position={[cx, 0.024, cz]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[Math.min(w, d) * 0.44, 16]} />
            <meshBasicMaterial color={bulbColor} transparent opacity={isNight ? 0.14 : 0.07} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        )}
      </group>
    </group>
  );
});

/** Open vacant Obuasi turf lot (or active open construction site) with zero walls or fake shop props */
const EmptyOrConstructionLot3D = memo(function EmptyOrConstructionLot3D({
  bounds,
  isConstruction,
  accentColor,
  isNight,
  wasDragRef,
  onFloorClick,
}: {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  isConstruction: boolean;
  accentColor: string;
  isNight: boolean;
  wasDragRef: React.MutableRefObject<boolean>;
  onFloorClick: (roomId: string, x: number, z: number) => void;
}) {
  const w = bounds.maxX - bounds.minX;
  const d = bounds.maxZ - bounds.minZ;
  const cx = (bounds.minX + bounds.maxX) * 0.5;
  const cz = (bounds.minZ + bounds.maxZ) * 0.5;
  const corners: [number, number][] = [
    [bounds.minX + 0.35, bounds.minZ + 0.35],
    [bounds.maxX - 0.35, bounds.minZ + 0.35],
    [bounds.minX + 0.35, bounds.maxZ - 0.35],
    [bounds.maxX - 0.35, bounds.maxZ - 0.35],
  ];
  const grassTufts: [number, number, number][] = [
    [bounds.minX + 1.15, bounds.minZ + 0.9, 0.34],
    [bounds.maxX - 1.25, bounds.minZ + 1.1, 0.28],
    [bounds.minX + 1.4, bounds.maxZ - 1.05, 0.31],
    [bounds.maxX - 1.1, bounds.maxZ - 0.95, 0.26],
    [bounds.minX + 3.4, bounds.minZ + 0.72, 0.22],
    [bounds.maxX - 3.1, bounds.maxZ - 0.78, 0.24],
  ];

  return (
    <group>
      {/* Bare weathered laterite dirt & dusty gravel ground */}
      <mesh
        position={[cx, 0.015, cz]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          if (wasDragRef.current) return;
          onFloorClick(isConstruction ? "construction_yard" : "vacant_yard", e.point.x, e.point.z);
        }}
      >
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color={isConstruction ? "#7d6d59" : "#8a735b"} roughness={0.95} metalness={0.02} />
      </mesh>

      {/* Low stone curb perimeter marking the plot boundary */}
      <Part p={[cx, 0.06, bounds.minZ + 0.08]} s={[w, 0.12, 0.16]} c="#57534e" rough={0.92} />
      <Part p={[cx, 0.06, bounds.maxZ - 0.08]} s={[w, 0.12, 0.16]} c="#57534e" rough={0.92} />
      <Part p={[bounds.minX + 0.08, 0.06, cz]} s={[0.16, 0.12, d]} c="#57534e" rough={0.92} />
      <Part p={[bounds.maxX - 0.08, 0.06, cz]} s={[0.16, 0.12, d]} c="#57534e" rough={0.92} />

      {/* Four corner wooden/steel boundary survey stakes */}
      {corners.map(([sx, sz], idx) => (
        <group key={idx} position={[sx, 0, sz]}>
          <Part p={[0, 0.38, 0]} s={[0.12, 0.76, 0.12]} c="#78350f" rough={0.86} />
          <Part
            p={[0, 0.72, 0]}
            s={[0.14, 0.14, 0.14]}
            c={accentColor}
            emissive={isNight ? accentColor : "#000000"}
            ei={isNight ? 0.9 : 0}
            rough={0.5}
          />
        </group>
      ))}

      {/* Subtle dry weeds / grass tufts & pebbles near outer corners */}
      {!isConstruction &&
        grassTufts.map(([gx, gz, r], i) => (
          <group key={i} position={[gx, 0, gz]}>
            <mesh position={[0, r * 0.45, 0]} scale={[r, r * 0.85, r]} geometry={SMOOTH_CANOPY_GEO} castShadow>
              <meshStandardMaterial color={i % 2 === 0 ? "#4d7c0f" : "#65a30d"} roughness={0.9} />
            </mesh>
            <mesh position={[0.28, 0.06, 0.16]} scale={[0.13, 0.08, 0.11]} geometry={SMOOTH_CANOPY_GEO}>
              <meshStandardMaterial color="#6b645c" roughness={0.92} />
            </mesh>
          </group>
        ))}

      {/* Construction-only open foundation slab, timber stacks & safety cones */}
      {isConstruction && (
        <group>
          <Part p={[cx, 0.05, cz]} s={[w - 2.6, 0.08, d - 2.2]} c="#94a3b8" rough={0.88} />
          {/* Timber beams & cinder block stack */}
          <Part p={[bounds.minX + 2.2, 0.18, bounds.minZ + 1.5]} s={[2.1, 0.22, 0.55]} c="#b45309" rough={0.85} />
          <Part p={[bounds.minX + 2.2, 0.38, bounds.minZ + 1.5]} s={[1.8, 0.18, 0.45]} c="#d97706" rough={0.85} />
          <Part p={[bounds.maxX - 2.1, 0.24, bounds.minZ + 1.6]} s={[1.1, 0.48, 0.85]} c="#78716c" rough={0.92} />
          {/* Four corner safety cones */}
          {[
            [bounds.minX + 1.4, bounds.maxZ - 1.3],
            [bounds.maxX - 1.4, bounds.maxZ - 1.3],
            [bounds.minX + 1.4, bounds.minZ + 1.3],
            [bounds.maxX - 1.4, bounds.minZ + 1.3],
          ].map(([kx, kz], i) => (
            <group key={i} position={[kx, 0, kz]}>
              <Part p={[0, 0.04, 0]} s={[0.38, 0.08, 0.38]} c="#18181b" rough={0.7} />
              <mesh position={[0, 0.3, 0]} castShadow>
                <coneGeometry args={[0.16, 0.48, 8]} />
                <meshStandardMaterial color="#f97316" roughness={0.55} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
});

const LiveOperationAgent3D = memo(function LiveOperationAgent3D({
  agent,
  agentIdx,
  spec,
  selected,
  wasDragRef,
  onSelectAgent,
  livePosMapRef,
}: {
  agent: OperationAgentProfile;
  agentIdx: number;
  spec: OperationCompoundSpec;
  selected: boolean;
  wasDragRef: React.MutableRefObject<boolean>;
  onSelectAgent: (id: string) => void;
  livePosMapRef: React.MutableRefObject<Map<string, LiveAgentTrack>>;
}) {
  const rootRef = useRef<THREE.Group | null>(null);
  const bodyRotRef = useRef<THREE.Group | null>(null);
  const poseRef = useRef<string>("idle");
  const homeStation = useMemo(() => {
    if (!spec.stations.length) {
      return {
        id: "lot_center",
        standX: 0,
        standZ: 0.8,
        standRotY: 0,
        pose: "idle" as const,
        label: "On Site",
      };
    }
    return spec.stations.find((s) => s.id === agent.homeStationId) || spec.stations[agentIdx % spec.stations.length];
  }, [spec.stations, agent.homeStationId, agentIdx]);

  const navRef = useRef({
    x: homeStation.standX + ((agentIdx % 3) - 1) * 0.35,
    z: homeStation.standZ + (agentIdx >= 3 ? 0.35 : 0),
    rotY: homeStation.standRotY ?? 0,
    path: [] as { x: number; z: number }[],
    pauseUntil: 2.5 + agentIdx * 1.4,
    activePose: homeStation.pose as string,
    activity: homeStation.label,
  });

  useEffect(() => {
    const startX = homeStation.standX + ((agentIdx % 3) - 1) * 0.35;
    const startZ = homeStation.standZ + (agentIdx >= 3 ? 0.35 : 0);
    navRef.current.x = startX;
    navRef.current.z = startZ;
    navRef.current.path = [];
    navRef.current.activity = homeStation.label;
    livePosMapRef.current.set(agent.id, { x: startX, z: startZ, moving: false, activity: homeStation.label });
  }, [agent.id, homeStation, agentIdx, livePosMapRef]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    const t = clock.getElapsedTime();
    const nav = navRef.current;

    let moving = false;
    if (nav.path.length > 0) {
      const wp = nav.path[0];
      const dx = wp.x - nav.x;
      const dz = wp.z - nav.z;
      const dist = Math.hypot(dx, dz);
      const speed = agent.isPlayerCrew ? 2.45 : 1.75;
      if (dist < 0.14) {
        nav.x = wp.x;
        nav.z = wp.z;
        nav.path.shift();
        if (nav.path.length === 0) {
          nav.pauseUntil = t + 5.5 + (agentIdx % 4) * 1.8;
        }
      } else {
        const step = Math.min(dist, speed * dt);
        const resolved = resolveCompoundCollision(spec, nav.x + (dx / dist) * step, nav.z + (dz / dist) * step, 0.26);
        nav.x = resolved.x;
        nav.z = resolved.z;
        nav.rotY = shortestAngleLerp(nav.rotY, Math.atan2(dx, dz), 11, dt);
        moving = true;
      }
    } else if (t > nav.pauseUntil && spec.stations.length > 0) {
      const nextStation = spec.stations[Math.floor(Math.random() * spec.stations.length)];
      const jx = (Math.random() - 0.5) * 0.7;
      const jz = (Math.random() - 0.5) * 0.5;
      nav.path = findCompoundPath(spec, nav.x, nav.z, nextStation.standX + jx, nextStation.standZ + jz);
      nav.activePose = nextStation.pose;
      nav.activity = nextStation.label;
      nav.pauseUntil = t + 8 + Math.random() * 6;
    }

    poseRef.current = moving ? "walk" : nav.activePose;
    if (rootRef.current) {
      rootRef.current.position.set(nav.x, moving ? Math.abs(Math.sin(t * 9.5 + agentIdx)) * 0.05 : 0, nav.z);
    }
    if (bodyRotRef.current) {
      bodyRotRef.current.rotation.y = nav.rotY;
    }
    const existing = livePosMapRef.current.get(agent.id);
    if (existing) {
      existing.x = nav.x;
      existing.z = nav.z;
      existing.moving = moving;
      existing.activity = nav.activity;
    } else {
      livePosMapRef.current.set(agent.id, {
        x: nav.x,
        z: nav.z,
        moving,
        activity: nav.activity,
      });
    }
  });

  return (
    <group
      ref={rootRef}
      position={[navRef.current.x, 0, navRef.current.z]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (wasDragRef.current) return;
        onSelectAgent(agent.id);
      }}
    >
      <group ref={bodyRotRef}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          <VoxelPerson
            look={agent.look}
            pose="idle"
            poseRef={poseRef}
            facing={1}
            scale={0.92}
            phase={agentIdx * 0.61}
          />
        </group>
      </group>
      <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.38, 0.52, 24]} />
        <meshBasicMaterial
          color={selected ? "#facc15" : agent.accentColor}
          transparent
          opacity={selected ? 0.95 : 0.62}
        />
      </mesh>
    </group>
  );
});

const OperationLabelProjector = memo(function OperationLabelProjector({
  spec,
  agents,
  labelRefs,
  livePosMapRef,
  showStationPins,
}: {
  spec: OperationCompoundSpec;
  agents: OperationAgentProfile[];
  labelRefs: React.MutableRefObject<OperationLabelRefs>;
  livePosMapRef: React.MutableRefObject<Map<string, LiveAgentTrack>>;
  showStationPins: boolean;
}) {
  const { camera, size } = useThree();
  const prevStateRef = useRef<Map<string, { x: number; y: number; vis: number }>>(new Map());

  useFrame(() => {
    const w = size.width;
    const h = size.height;
    const prevMap = prevStateRef.current;
    const project = (key: string, el: HTMLElement | null, x: number, y: number, z: number, visible: boolean) => {
      if (!el) return;
      let prev = prevMap.get(key);
      if (!visible) {
        if (!prev || prev.vis !== 0) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          if (prev) prev.vis = 0;
          else prevMap.set(key, { x: -9999, y: -9999, vis: 0 });
        }
        return;
      }
      _projVec.set(x, y, z).project(camera);
      if (_projVec.z > 1) {
        if (!prev || prev.vis !== 0) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          if (prev) prev.vis = 0;
          else prevMap.set(key, { x: -9999, y: -9999, vis: 0 });
        }
        return;
      }
      const sx = (_projVec.x * 0.5 + 0.5) * w;
      const sy = (-_projVec.y * 0.5 + 0.5) * h;
      if (!prev) {
        prev = { x: sx, y: sy, vis: 1 };
        prevMap.set(key, prev);
        el.style.opacity = "1";
        el.style.pointerEvents = "auto";
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        return;
      }
      if (prev.vis !== 1) {
        el.style.opacity = "1";
        el.style.pointerEvents = "auto";
        prev.vis = 1;
      }
      if (Math.abs(sx - prev.x) > 0.4 || Math.abs(sy - prev.y) > 0.4) {
        prev.x = sx;
        prev.y = sy;
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    };

    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      const track = livePosMapRef.current.get(a.id);
      if (track) project(`a_${a.id}`, labelRefs.current.agents[a.id], track.x, 1.98, track.z, true);
    }
    for (let i = 0; i < spec.stations.length; i++) {
      const st = spec.stations[i];
      project(`s_${st.id}`, labelRefs.current.stations[st.id], st.x, 1.92, st.z, showStationPins);
    }
  });

  return null;
});

const EMPTY_DECOR_ARR: CompoundDecorProp[] = [];
const EMPTY_WALL_ARR: CompoundWallDecor[] = [];
const EMPTY_RUG_ARR: CompoundRugDef[] = [];

export interface OperationCompoundScene3DProps {
  spec: OperationCompoundSpec;
  agents: OperationAgentProfile[];
  readyStationIds: Set<string>;
  mapHour: number;
  mapWeather: string;
  camRef: React.MutableRefObject<HQCameraState>;
  wasDragRef: React.MutableRefObject<boolean>;
  labelRefs: React.MutableRefObject<OperationLabelRefs>;
  livePosMapRef: React.MutableRefObject<Map<string, LiveAgentTrack>>;
  wallMode: SimsWallMode;
  showLabels: boolean;
  selectedAgentId: string | null;
  selectedStationId: string | null;
  selectedRoomId: string | null;
  onSelectAgent: (id: string) => void;
  onSelectStation: (id: string) => void;
  onFloorClick: (roomId: string, x: number, z: number) => void;
}

export default function OperationCompoundScene3D({
  spec,
  agents,
  readyStationIds,
  mapHour,
  mapWeather,
  camRef,
  wasDragRef,
  labelRefs,
  livePosMapRef,
  wallMode,
  showLabels,
  selectedAgentId,
  selectedStationId,
  selectedRoomId,
  onSelectAgent,
  onSelectStation,
  onFloorClick,
}: OperationCompoundScene3DProps) {
  const { camera, size } = useThree();
  const smoothRef = useRef({
    cx: camRef.current.x,
    cz: camRef.current.y,
    dist: 24,
    yaw: camRef.current.yaw ?? DEFAULT_ISO_YAW,
    pitch: camRef.current.pitch ?? DEFAULT_ISO_PITCH,
    initialized: false,
  });

  const computeFacingKey = (yaw: number) => {
    const sx = Math.sin(yaw);
    const cz = Math.cos(yaw);
    return `${cz < -0.15 ? 1 : 0}${cz > 0.15 ? 1 : 0}${sx < -0.15 ? 1 : 0}${sx > 0.15 ? 1 : 0}`;
  };
  const [facingKey, setFacingKey] = useState<string>(() => computeFacingKey(camRef.current.yaw ?? DEFAULT_ISO_YAW));
  const facingKeyRef = useRef(facingKey);
  const atmo = useMemo(() => getEmpireAtmosphere(mapHour, mapWeather), [mapHour, mapWeather]);
  const spanX = spec.bounds.maxX - spec.bounds.minX;
  const spanZ = spec.bounds.maxZ - spec.bounds.minZ;
  const signCx = (spec.bounds.minX + spec.bounds.maxX) * 0.5;
  const roomPropsById = useMemo(() => {
    const decor: Record<string, CompoundDecorProp[]> = {};
    const wall: Record<string, CompoundWallDecor[]> = {};
    const rugs: Record<string, CompoundRugDef[]> = {};
    for (const d of spec.decorProps || []) {
      (decor[d.roomId] ||= []).push(d);
    }
    for (const w of spec.wallDecor || []) {
      (wall[w.roomId] ||= []).push(w);
    }
    for (const r of spec.rugs || []) {
      (rugs[r.roomId] ||= []).push(r);
    }
    return { decor, wall, rugs };
  }, [spec]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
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
    const targetDist = Math.max(8.5, Math.min(115, fitDist / Math.max(0.55, cam.zoom)));

    const sm = smoothRef.current;
    if (!sm.initialized) {
      sm.cx = cam.x;
      sm.cz = cam.y;
      sm.dist = targetDist;
      sm.yaw = targetYaw;
      sm.pitch = targetPitch;
      sm.initialized = true;
    } else {
      sm.cx = THREE.MathUtils.damp(sm.cx, cam.x, 10, dt);
      sm.cz = THREE.MathUtils.damp(sm.cz, cam.y, 10, dt);
      sm.dist = THREE.MathUtils.damp(sm.dist, targetDist, 9, dt);
      sm.yaw = THREE.MathUtils.damp(sm.yaw, targetYaw, 8.5, dt);
      sm.pitch = THREE.MathUtils.damp(sm.pitch, targetPitch, 8.5, dt);
    }

    const horiz = sm.dist * Math.cos(sm.pitch);
    camera.position.set(
      sm.cx + Math.sin(sm.yaw) * horiz,
      0.7 + Math.sin(sm.pitch) * sm.dist,
      sm.cz + Math.cos(sm.yaw) * horiz
    );
    camera.lookAt(sm.cx, 0.7, sm.cz);

    const nextKey = computeFacingKey(sm.yaw);
    if (nextKey !== facingKeyRef.current) {
      facingKeyRef.current = nextKey;
      setFacingKey(nextKey);
    }
  });

  const hideN = facingKey[0] === "1";
  const hideS = facingKey[1] === "1";
  const hideW = facingKey[2] === "1";
  const hideE = facingKey[3] === "1";

  const isOpenLot = spec.lotMode === "empty_lot" || spec.lotMode === "construction_lot";

  return (
    <>
      <FlatHQStudioRig
        isNight={atmo.isNight}
        isGolden={atmo.isGolden}
        isDawn={atmo.isDawn}
        isRaining={atmo.isRaining}
        isStorm={atmo.isStorm}
        useRoomBulbs={!isOpenLot}
      />
      <FlatHQNeighborhood3D isNight={atmo.isNight} highHeat={false} entranceMode={spec.shellVariant} />
      <StaticMatrixFreezer freezeKey={`op_ctx_${spec.id}_${spec.accentColor}_${atmo.isNight}`}>
        <InnerBlockCityContext3D
          variant={spec.shellVariant}
          accentColor={spec.accentColor}
          bounds={spec.bounds}
          isNight={atmo.isNight}
        />
      </StaticMatrixFreezer>
      <group>
        {isOpenLot ? (
          <EmptyOrConstructionLot3D
            bounds={spec.bounds}
            isConstruction={spec.lotMode === "construction_lot"}
            accentColor={spec.accentColor}
            isNight={atmo.isNight}
            wasDragRef={wasDragRef}
            onFloorClick={onFloorClick}
          />
        ) : (
          <>
            <StaticMatrixFreezer freezeKey={`op_shell_${spec.id}_${spec.tier || 1}_${spec.accentColor}_${atmo.isNight}_${atmo.isLit}`}>
              <CompactCompoundShell3D
                minX={spec.bounds.minX}
                maxX={spec.bounds.maxX}
                minZ={spec.bounds.minZ}
                maxZ={spec.bounds.maxZ}
                pilasters={spec.pilasters}
                isNight={atmo.isNight}
                isLit={atmo.isLit}
                variant={spec.shellVariant}
                tier={spec.tier}
                accentColor={spec.accentColor}
              />
            </StaticMatrixFreezer>
            {spec.neonSign && (
              <EmpireNeonSign3D
                position={[signCx, (spec.tier || 1) >= 7 ? 3.06 : 2.66, spec.bounds.minZ - 0.12]}
                width={Math.min(8.2, Math.max(5.2, spanX * 0.58))}
                height={(spec.tier || 1) >= 7 ? 0.98 : (spec.tier || 1) >= 5 ? 0.9 : 0.84}
                label={spec.neonSign}
                textHex="#fefce8"
                borderHex={(spec.tier || 1) >= 7 ? "#facc15" : spec.accentColor}
              />
            )}
            <FlatHQWallsAndDoors3D
              wallMode={wallMode}
              hideN={hideN}
              hideS={hideS}
              hideW={hideW}
              hideE={hideE}
              livePosMapRef={livePosMapRef as any}
              walls={spec.walls}
            />
            {spec.rooms.map((room) => (
              <OperationRoomFloor3D
                key={`${spec.id}_${room.id}`}
                room={room}
                decorProps={roomPropsById.decor[room.id] || EMPTY_DECOR_ARR}
                wallDecor={roomPropsById.wall[room.id] || EMPTY_WALL_ARR}
                rugs={roomPropsById.rugs[room.id] || EMPTY_RUG_ARR}
                selected={selectedRoomId === room.id}
                isNight={atmo.isNight}
                isLit={atmo.isLit}
                wasDragRef={wasDragRef}
                onFloorClick={onFloorClick}
              />
            ))}
          </>
        )}
        {spec.stations.map((st) => (
          <InteractiveStation3D
            key={`${spec.id}_${st.id}`}
            station={st}
            selected={selectedStationId === st.id}
            readyBadge={readyStationIds.has(st.id)}
            isNight={atmo.isNight}
            wasDragRef={wasDragRef}
            onSelectStation={onSelectStation}
          />
        ))}
        {agents.map((agent, idx) => (
          <LiveOperationAgent3D
            key={agent.id}
            agent={agent}
            agentIdx={idx}
            spec={spec}
            selected={selectedAgentId === agent.id}
            wasDragRef={wasDragRef}
            onSelectAgent={onSelectAgent}
            livePosMapRef={livePosMapRef}
          />
        ))}
      </group>
      {!isOpenLot && (
        <CompoundAnimals3D preset={spec.shellVariant === "dating" ? "confidante" : "rival"} bounds={spec.bounds} />
      )}
      {!atmo.isRaining && (
        <EnvironmentalParticles3D
          preset="compound"
          weather={mapWeather}
          isNight={atmo.isNight}
          nightFactor={atmo.isNight ? 0.9 : 0.15}
          bounds={[24, 8.5, 18]}
          center={[0, 1.8, 0]}
        />
      )}
      <OperationLabelProjector
        spec={spec}
        agents={agents}
        labelRefs={labelRefs}
        livePosMapRef={livePosMapRef}
        showStationPins={showLabels}
      />
    </>
  );
}
