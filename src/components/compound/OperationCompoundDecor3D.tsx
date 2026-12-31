import React, { memo } from "react";
import { Part, RoundedPart } from "./EmpireBuilding3DKit";
import { SMOOTH_CANOPY_GEO } from "./CurvedGeometryKit";
import type {
  CompoundDecorProp,
  CompoundRugDef,
  CompoundWallDecor,
  DecorPropKind,
  OperationRoomDef,
  WallDecorKind,
} from "./operationCompoundData";

/** Bespoke multi-part Three.js decorative props tailored to every operation type.
 *  All props sit flush on y=0 with clear silhouette, metalness & roughness contrast. */
export const DecorPropMesh3D = memo(function DecorPropMesh3D({
  kind,
  isNight,
  color,
  accent,
}: {
  kind: DecorPropKind;
  isNight: boolean;
  color?: string;
  accent: string;
}) {
  const glow = isNight ? 1.55 : 0.9;
  const c = color || accent;

  switch (kind) {
    /* ─── Vault / Bullion ───────────────────────────────── */
    case "gold_pallet":
      return (
        <group>
          <Part p={[0, 0.06, 0]} s={[0.88, 0.12, 0.68]} c="#78350f" rough={0.88} />
          {[-0.24, 0, 0.24].map((x) => (
            <Part key={x} p={[x, 0.2, -0.14]} s={[0.2, 0.16, 0.3]} c="#eab308" metal={0.92} rough={0.22} />
          ))}
          {[-0.24, 0, 0.24].map((x) => (
            <Part key={`b${x}`} p={[x, 0.2, 0.16]} s={[0.2, 0.16, 0.3]} c="#f59e0b" metal={0.9} rough={0.24} />
          ))}
          <Part p={[-0.12, 0.36, 0]} s={[0.2, 0.16, 0.3]} c="#facc15" metal={0.94} rough={0.18} />
          <Part p={[0.12, 0.36, 0]} s={[0.2, 0.16, 0.3]} c="#facc15" metal={0.94} rough={0.18} />
        </group>
      );
    case "deposit_bank":
      return (
        <group>
          <Part p={[0, 0.88, 0]} s={[0.92, 1.76, 0.44]} c="#334155" metal={0.82} rough={0.34} />
          {[-0.28, 0.02, 0.3].map((x) =>
            [0.36, 0.72, 1.08, 1.44].map((y) => (
              <Part key={`${x}_${y}`} p={[x, y, 0.23]} s={[0.24, 0.28, 0.04]} c="#64748b" metal={0.88} rough={0.26} />
            ))
          )}
          <Part p={[0, 1.78, 0.05]} s={[0.88, 0.06, 0.38]} c="#0f172a" metal={0.75} rough={0.4} />
        </group>
      );
    case "security_cam_pole":
      return (
        <group>
          <Part p={[0, 0.06, 0]} s={[0.28, 0.12, 0.28]} c="#18181b" metal={0.7} rough={0.4} />
          <Part p={[0, 1.0, 0]} s={[0.06, 1.88, 0.06]} c="#3f3f46" metal={0.85} rough={0.28} />
          <Part p={[0, 1.92, 0.14]} s={[0.18, 0.14, 0.34]} r={[0.25, 0, 0]} c="#e2e8f0" rough={0.42} />
          <Part p={[0, 1.9, 0.31]} s={[0.07, 0.07, 0.04]} c="#ef4444" emissive="#ef4444" ei={glow * 1.2} />
        </group>
      );
    case "laser_stanchion":
      return (
        <group>
          <Part p={[0, 0.05, 0]} s={[0.26, 0.1, 0.26]} c="#18181b" metal={0.8} rough={0.32} />
          <Part p={[0, 0.56, 0]} s={[0.08, 0.96, 0.08]} c="#52525b" metal={0.85} rough={0.26} />
          <Part p={[0, 0.92, 0]} s={[0.12, 0.08, 0.12]} c="#ef4444" emissive="#ef4444" ei={glow} />
          <Part p={[0, 0.42, 0]} s={[0.12, 0.06, 0.12]} c="#ef4444" emissive="#ef4444" ei={glow} />
          <Part p={[0.38, 0.9, 0]} s={[0.72, 0.02, 0.02]} c="#ef4444" emissive="#ef4444" ei={glow * 1.1} castShadow={false} />
        </group>
      );
    case "money_cart":
      return (
        <group>
          <Part p={[0, 0.14, 0]} s={[0.82, 0.08, 0.54]} c="#475569" metal={0.8} rough={0.34} />
          <Part p={[-0.34, 0.07, -0.22]} s={[0.12, 0.14, 0.1]} c="#09090b" rough={0.85} />
          <Part p={[0.34, 0.07, -0.22]} s={[0.12, 0.14, 0.1]} c="#09090b" rough={0.85} />
          <Part p={[-0.34, 0.07, 0.22]} s={[0.12, 0.14, 0.1]} c="#09090b" rough={0.85} />
          <Part p={[0.34, 0.07, 0.22]} s={[0.12, 0.14, 0.1]} c="#09090b" rough={0.85} />
          <Part p={[0, 0.5, -0.24]} s={[0.82, 0.72, 0.05]} c="#64748b" metal={0.8} rough={0.32} />
          <Part p={[-0.18, 0.32, 0]} s={[0.34, 0.28, 0.36]} c="#16a34a" rough={0.84} />
          <Part p={[0.2, 0.28, 0.04]} s={[0.3, 0.2, 0.32]} c="#15803d" rough={0.84} />
          <Part p={[-0.18, 0.48, 0]} s={[0.32, 0.06, 0.12]} c="#fef3c7" rough={0.8} />
        </group>
      );

    /* ─── Clinic / Medical ──────────────────────────────── */
    case "iv_stand":
      return (
        <group>
          <mesh position={[0, 0.04, 0]} castShadow><cylinderGeometry args={[0.045, 0.22, 0.07, 14]} /><meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.28} /></mesh>
          <mesh position={[0, 0.88, 0]} castShadow><cylinderGeometry args={[0.022, 0.026, 1.68, 10]} /><meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} /></mesh>
          <mesh position={[0, 1.72, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.016, 0.016, 0.34, 8]} /><meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} /></mesh>
          <RoundedPart p={[-0.12, 1.54, 0]} s={[0.13, 0.24, 0.09]} radius="lg" c="#38bdf8" emissive="#38bdf8" ei={glow * 0.65} rough={0.2} />
          <RoundedPart p={[0.12, 1.56, 0]} s={[0.11, 0.2, 0.085]} radius="lg" c="#10b981" emissive="#10b981" ei={glow * 0.5} rough={0.2} />
        </group>
      );
    case "ecg_monitor":
      return (
        <group>
          <RoundedPart p={[0, 0.36, 0]} s={[0.46, 0.72, 0.4]} radius="md" c="#e2e8f0" rough={0.42} />
          <RoundedPart p={[0, 0.94, 0]} s={[0.5, 0.38, 0.24]} radius="md" c="#0f172a" metal={0.5} rough={0.32} />
          <RoundedPart p={[0, 0.94, 0.12]} s={[0.4, 0.26, 0.03]} radius="sm" c="#10b981" emissive="#10b981" ei={glow * 0.9} />
          <RoundedPart p={[0, 0.72, 0.2]} s={[0.44, 0.05, 0.12]} radius="lg" c="#64748b" metal={0.7} rough={0.3} />
        </group>
      );
    case "privacy_screen":
      return (
        <group>
          <RoundedPart p={[-0.36, 0.85, 0]} s={[0.52, 1.62, 0.06]} r={[0, 0.25, 0]} radius="md" c="#99f6e4" rough={0.84} />
          <RoundedPart p={[0.14, 0.85, 0.06]} s={[0.52, 1.62, 0.06]} r={[0, -0.25, 0]} radius="md" c="#ccfbf1" rough={0.84} />
          <RoundedPart p={[-0.36, 0.85, 0]} s={[0.56, 1.68, 0.03]} r={[0, 0.25, 0]} radius="md" c="#94a3b8" metal={0.8} rough={0.3} />
          <RoundedPart p={[0.14, 0.85, 0.06]} s={[0.56, 1.68, 0.03]} r={[0, -0.25, 0]} radius="md" c="#94a3b8" metal={0.8} rough={0.3} />
        </group>
      );
    case "med_fridge":
      return (
        <group>
          <RoundedPart p={[0, 0.82, 0]} s={[0.78, 1.64, 0.62]} radius="sm" c="#f1f5f9" rough={0.34} metal={0.25} />
          <RoundedPart p={[0, 0.92, 0.31]} s={[0.62, 1.18, 0.05]} radius="sm" c="#bae6fd" emissive="#38bdf8" ei={glow * 0.35} rough={0.18} />
          <mesh position={[0.26, 0.92, 0.35]}><cylinderGeometry args={[0.02, 0.02, 0.36, 8]} /><meshStandardMaterial color="#475569" metalness={0.8} roughness={0.25} /></mesh>
          <RoundedPart p={[0, 1.54, 0.32]} s={[0.28, 0.1, 0.05]} radius="md" c="#ef4444" emissive="#ef4444" ei={glow * 0.6} />
        </group>
      );
    case "wheelchair":
      return (
        <group>
          <RoundedPart p={[0, 0.38, 0]} s={[0.48, 0.09, 0.46]} radius="lg" c="#1e293b" rough={0.78} />
          <RoundedPart p={[0, 0.66, -0.2]} s={[0.48, 0.5, 0.07]} r={[-0.1, 0, 0]} radius="lg" c="#0f766e" rough={0.8} />
          <mesh position={[-0.28, 0.28, -0.02]} rotation={[0, Math.PI / 2, 0]} castShadow>
            <torusGeometry args={[0.24, 0.04, 8, 18]} />
            <meshStandardMaterial color="#18181b" roughness={0.62} metalness={0.42} />
          </mesh>
          <mesh position={[0.28, 0.28, -0.02]} rotation={[0, Math.PI / 2, 0]} castShadow>
            <torusGeometry args={[0.24, 0.04, 8, 18]} />
            <meshStandardMaterial color="#18181b" roughness={0.62} metalness={0.42} />
          </mesh>
        </group>
      );
    case "bio_bin":
      return (
        <group>
          <RoundedPart p={[0, 0.34, 0]} s={[0.42, 0.68, 0.36]} radius="md" c="#facc15" rough={0.42} />
          <RoundedPart p={[0, 0.7, 0]} s={[0.46, 0.09, 0.4]} radius="lg" c="#18181b" rough={0.56} />
          <RoundedPart p={[0, 0.4, 0.19]} s={[0.18, 0.18, 0.03]} radius="md" c="#dc2626" rough={0.46} />
        </group>
      );
    case "waiting_bench":
      return (
        <group>
          <RoundedPart p={[0, 0.36, 0]} s={[1.18, 0.09, 0.44]} radius="lg" c="#0f766e" rough={0.72} />
          <RoundedPart p={[0, 0.58, -0.18]} s={[1.18, 0.34, 0.075]} r={[-0.1, 0, 0]} radius="lg" c="#115e59" rough={0.74} />
          <mesh position={[-0.48, 0.18, 0]}><cylinderGeometry args={[0.04, 0.055, 0.36, 10]} /><meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} /></mesh>
          <mesh position={[0.48, 0.18, 0]}><cylinderGeometry args={[0.04, 0.055, 0.36, 10]} /><meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} /></mesh>
        </group>
      );

    /* ─── Music Studio ──────────────────────────────────── */
    case "speaker_tower":
      return (
        <group>
          <Part p={[0, 0.68, 0]} s={[0.52, 1.36, 0.48]} c="#09090b" rough={0.58} />
          <mesh position={[0, 0.42, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.04, 14]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.65} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.92, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.04, 14]} />
            <meshStandardMaterial color="#eab308" metalness={0.65} roughness={0.32} />
          </mesh>
          <Part p={[0, 1.24, 0.25]} s={[0.26, 0.08, 0.03]} c={accent} emissive={accent} ei={glow * 0.7} />
        </group>
      );
    case "acoustic_rack":
      return (
        <group>
          <Part p={[0, 0.56, 0]} s={[0.64, 1.12, 0.46]} c="#18181b" metal={0.65} rough={0.38} />
          {[0.3, 0.55, 0.8, 1.0].map((y, i) => (
            <Part key={i} p={[0, y, 0.24]} s={[0.54, 0.06, 0.03]} c={i % 2 === 0 ? "#22d3ee" : "#f59e0b"} emissive={i % 2 === 0 ? "#22d3ee" : "#f59e0b"} ei={glow * 0.8} />
          ))}
        </group>
      );
    case "guitar_stand":
      return (
        <group>
          <Part p={[0, 0.04, 0]} s={[0.36, 0.06, 0.3]} c="#18181b" metal={0.7} rough={0.38} />
          <Part p={[0, 0.42, 0.04]} s={[0.34, 0.44, 0.1]} c={c || "#b91c1c"} rough={0.32} metal={0.25} />
          <Part p={[0, 0.86, 0.04]} s={[0.08, 0.56, 0.05]} c="#78350f" rough={0.58} />
          <Part p={[0, 1.18, 0.04]} s={[0.14, 0.16, 0.06]} c="#18181b" rough={0.45} />
        </group>
      );
    case "vinyl_crate":
      return (
        <group>
          <Part p={[0, 0.22, 0]} s={[0.58, 0.44, 0.48]} c="#92400e" rough={0.82} />
          <Part p={[-0.14, 0.44, 0]} s={[0.04, 0.34, 0.38]} c="#dc2626" rough={0.62} />
          <Part p={[0, 0.46, 0]} s={[0.04, 0.34, 0.38]} c="#eab308" rough={0.62} />
          <Part p={[0.14, 0.42, 0]} s={[0.04, 0.34, 0.38]} c="#2563eb" rough={0.62} />
        </group>
      );
    case "drum_kit":
      return (
        <group>
          <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.42, 16]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.38} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.36, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.31, 0.31, 0.04, 16]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.82} />
          </mesh>
          <mesh position={[-0.46, 0.56, -0.05]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.24, 12]} />
            <meshStandardMaterial color="#dc2626" roughness={0.4} />
          </mesh>
          <mesh position={[0.48, 0.96, -0.08]}>
            <cylinderGeometry args={[0.26, 0.26, 0.03, 14]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.22} />
          </mesh>
          <Part p={[0.48, 0.48, -0.08]} s={[0.04, 0.96, 0.04]} c="#cbd5e1" metal={0.88} rough={0.22} />
        </group>
      );
    case "synth_stand":
      return (
        <group>
          <Part p={[-0.36, 0.36, 0]} s={[0.06, 0.72, 0.34]} c="#18181b" metal={0.75} rough={0.35} />
          <Part p={[0.36, 0.36, 0]} s={[0.06, 0.72, 0.34]} c="#18181b" metal={0.75} rough={0.35} />
          <Part p={[0, 0.74, 0]} s={[1.04, 0.1, 0.36]} c="#0f172a" rough={0.42} />
          <Part p={[0, 0.8, 0.08]} s={[0.92, 0.04, 0.16]} c="#f8fafc" rough={0.4} />
          <Part p={[0, 0.82, -0.08]} s={[0.56, 0.03, 0.06]} c={accent} emissive={accent} ei={glow * 0.75} />
        </group>
      );

    /* ─── Streaming / Velvet Studio ─────────────────────── */
    case "ring_light":
      return (
        <group>
          <Part p={[0, 0.04, 0]} s={[0.48, 0.06, 0.48]} c="#18181b" metal={0.7} rough={0.38} />
          <Part p={[0, 0.8, 0]} s={[0.05, 1.52, 0.05]} c="#3f3f46" metal={0.85} rough={0.26} />
          <mesh position={[0, 1.66, 0]}>
            <torusGeometry args={[0.26, 0.04, 10, 20]} />
            <meshStandardMaterial color="#f8fafc" emissive="#ffffff" emissiveIntensity={glow * 1.1} />
          </mesh>
        </group>
      );
    case "green_screen":
      return (
        <group>
          <Part p={[-0.9, 0.96, 0]} s={[0.08, 1.92, 0.08]} c="#18181b" metal={0.7} rough={0.38} />
          <Part p={[0.9, 0.96, 0]} s={[0.08, 1.92, 0.08]} c="#18181b" metal={0.7} rough={0.38} />
          <Part p={[0, 1.0, 0]} s={[1.76, 1.72, 0.06]} c="#16a34a" rough={0.92} />
          <Part p={[0, 0.08, 0.35]} s={[1.76, 0.06, 0.7]} c="#15803d" rough={0.94} />
        </group>
      );
    case "vanity_mirror":
      return (
        <group>
          <Part p={[0, 0.42, 0]} s={[1.05, 0.84, 0.44]} c="#f8fafc" rough={0.44} />
          <Part p={[0, 1.24, -0.14]} s={[0.96, 0.82, 0.08]} c="#334155" metal={0.5} rough={0.3} />
          <Part p={[0, 1.24, -0.09]} s={[0.8, 0.66, 0.03]} c="#bae6fd" metal={0.92} rough={0.08} />
          <Part p={[-0.42, 1.56, -0.08]} s={[0.08, 0.08, 0.06]} c="#fef08a" emissive="#fef08a" ei={glow * 1.1} />
          <Part p={[0.42, 1.56, -0.08]} s={[0.08, 0.08, 0.06]} c="#fef08a" emissive="#fef08a" ei={glow * 1.1} />
          <Part p={[0, 1.58, -0.08]} s={[0.08, 0.08, 0.06]} c="#fef08a" emissive="#fef08a" ei={glow * 1.1} />
        </group>
      );
    case "softbox":
      return (
        <group>
          <Part p={[0, 0.72, 0]} s={[0.06, 1.44, 0.06]} c="#27272a" metal={0.8} rough={0.32} />
          <Part p={[0, 1.5, 0.06]} s={[0.56, 0.48, 0.22]} r={[0.2, 0, 0]} c="#09090b" rough={0.62} />
          <Part p={[0, 1.48, 0.18]} s={[0.48, 0.4, 0.04]} r={[0.2, 0, 0]} c="#fffbeb" emissive="#fef3c7" ei={glow * 1.15} />
        </group>
      );
    case "velvet_stanchion":
      return (
        <group>
          <Part p={[-0.36, 0.05, 0]} s={[0.22, 0.1, 0.22]} c="#eab308" metal={0.9} rough={0.22} />
          <Part p={[0.36, 0.05, 0]} s={[0.22, 0.1, 0.22]} c="#eab308" metal={0.9} rough={0.22} />
          <Part p={[-0.36, 0.48, 0]} s={[0.06, 0.86, 0.06]} c="#facc15" metal={0.92} rough={0.2} />
          <Part p={[0.36, 0.48, 0]} s={[0.06, 0.86, 0.06]} c="#facc15" metal={0.92} rough={0.2} />
          <Part p={[0, 0.72, 0]} s={[0.7, 0.06, 0.06]} c="#9d174d" rough={0.86} />
        </group>
      );
    case "led_arch":
      return (
        <group>
          <Part p={[-0.86, 0.96, 0]} s={[0.14, 1.92, 0.14]} c="#18181b" metal={0.75} rough={0.3} />
          <Part p={[0.86, 0.96, 0]} s={[0.14, 1.92, 0.14]} c="#18181b" metal={0.75} rough={0.3} />
          <Part p={[0, 1.92, 0]} s={[1.86, 0.14, 0.14]} c="#18181b" metal={0.75} rough={0.3} />
          <Part p={[-0.78, 0.94, 0.07]} s={[0.05, 1.82, 0.05]} c={c} emissive={c} ei={glow * 1.2} />
          <Part p={[0.78, 0.94, 0.07]} s={[0.05, 1.82, 0.05]} c={c} emissive={c} ei={glow * 1.2} />
          <Part p={[0, 1.84, 0.07]} s={[1.62, 0.05, 0.05]} c={c} emissive={c} ei={glow * 1.2} />
        </group>
      );

    /* ─── Chapel / Church ───────────────────────────────── */
    case "church_pew":
      return (
        <group>
          <Part p={[0, 0.24, 0]} s={[1.95, 0.1, 0.48]} c="#7c2d12" rough={0.62} />
          <Part p={[0, 0.54, -0.2]} s={[1.95, 0.52, 0.08]} c="#5c240e" rough={0.64} />
          <Part p={[0, 0.3, 0.02]} s={[1.82, 0.04, 0.38]} c="#991b1b" rough={0.86} />
          <Part p={[-0.88, 0.28, 0]} s={[0.1, 0.56, 0.48]} c="#451a03" rough={0.68} />
          <Part p={[0.88, 0.28, 0]} s={[0.1, 0.56, 0.48]} c="#451a03" rough={0.68} />
        </group>
      );
    case "candelabra":
      return (
        <group>
          <Part p={[0, 0.06, 0]} s={[0.32, 0.12, 0.32]} c="#ca8a04" metal={0.9} rough={0.22} />
          <Part p={[0, 0.68, 0]} s={[0.06, 1.2, 0.06]} c="#eab308" metal={0.92} rough={0.2} />
          <Part p={[0, 1.22, 0]} s={[0.48, 0.05, 0.05]} c="#facc15" metal={0.92} rough={0.2} />
          {[-0.2, 0, 0.2].map((x) => (
            <React.Fragment key={x}>
              <Part p={[x, 1.32, 0]} s={[0.06, 0.16, 0.06]} c="#fef3c7" rough={0.78} />
              <Part p={[x, 1.44, 0]} s={[0.05, 0.09, 0.05]} c="#fb923c" emissive="#fbbf24" ei={glow * 1.4} />
            </React.Fragment>
          ))}
        </group>
      );
    case "organ_stand":
      return (
        <group>
          <Part p={[0, 0.52, 0]} s={[1.28, 1.04, 0.58]} c="#5c2d16" rough={0.55} />
          <Part p={[0, 0.84, 0.26]} s={[1.1, 0.06, 0.24]} c="#fef3c7" rough={0.42} />
          {[-0.4, -0.2, 0, 0.2, 0.4].map((x, i) => (
            <Part key={i} p={[x, 1.25 + (i % 2) * 0.12, -0.18]} s={[0.1, 0.55 + (i % 2) * 0.22, 0.1]} c="#eab308" metal={0.92} rough={0.2} />
          ))}
        </group>
      );

    /* ─── Cyber / Intel ─────────────────────────────────── */
    case "cable_rack":
      return (
        <group>
          <Part p={[0, 0.86, 0]} s={[0.68, 1.72, 0.5]} c="#0f172a" metal={0.78} rough={0.34} />
          {[0.38, 0.72, 1.06, 1.4].map((y, i) => (
            <Part key={i} p={[0, y, 0.26]} s={[0.52, 0.06, 0.03]} c={i % 2 === 0 ? "#22d3ee" : "#a855f7"} emissive={i % 2 === 0 ? "#22d3ee" : "#a855f7"} ei={glow} />
          ))}
          <Part p={[-0.18, 0.08, 0.34]} s={[0.08, 0.16, 0.26]} c="#0891b2" rough={0.65} />
        </group>
      );
    case "ac_unit":
      return (
        <group>
          <Part p={[0, 0.44, 0]} s={[0.88, 0.78, 0.46]} c="#cbd5e1" metal={0.4} rough={0.46} />
          <mesh position={[-0.14, 0.44, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.04, 14]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} />
          </mesh>
          <Part p={[0.28, 0.54, 0.24]} s={[0.14, 0.12, 0.03]} c="#38bdf8" emissive="#38bdf8" ei={glow * 0.6} />
        </group>
      );
    case "antenna_mast":
      return (
        <group>
          <Part p={[0, 0.14, 0]} s={[0.42, 0.28, 0.42]} c="#334155" metal={0.7} rough={0.38} />
          <Part p={[0, 1.08, 0]} s={[0.05, 1.72, 0.05]} c="#94a3b8" metal={0.9} rough={0.22} />
          <Part p={[0, 1.66, 0]} s={[0.46, 0.04, 0.04]} c="#cbd5e1" metal={0.9} rough={0.22} />
          <Part p={[0, 1.98, 0]} s={[0.1, 0.1, 0.1]} c="#ef4444" emissive="#ef4444" ei={glow * 1.3} />
        </group>
      );
    case "burner_bin":
      return (
        <group>
          <Part p={[0, 0.26, 0]} s={[0.56, 0.52, 0.44]} c="#334155" metal={0.65} rough={0.4} />
          <Part p={[-0.14, 0.55, 0.04]} s={[0.1, 0.14, 0.18]} c="#09090b" rough={0.3} />
          <Part p={[0.06, 0.55, -0.06]} s={[0.1, 0.14, 0.18]} c="#0f172a" rough={0.3} />
          <Part p={[0.16, 0.55, 0.1]} s={[0.12, 0.08, 0.18]} c="#22d3ee" emissive="#22d3ee" ei={glow * 0.6} />
        </group>
      );

    /* ─── Tactical / Armory / Dojo / Barracks ───────────── */
    case "sandbag_wall":
      return (
        <group>
          <Part p={[-0.32, 0.12, 0]} s={[0.56, 0.24, 0.34]} c="#a18a68" rough={0.92} />
          <Part p={[0.32, 0.12, 0]} s={[0.56, 0.24, 0.34]} c="#917958" rough={0.92} />
          <Part p={[0, 0.34, 0]} s={[0.62, 0.22, 0.32]} c="#a8906e" rough={0.92} />
          <Part p={[-0.24, 0.54, 0]} s={[0.48, 0.2, 0.3]} c="#8a7454" rough={0.92} />
          <Part p={[0.26, 0.54, 0]} s={[0.46, 0.2, 0.3]} c="#a18a68" rough={0.92} />
        </group>
      );
    case "ammo_crates":
      return (
        <group>
          <Part p={[-0.22, 0.22, 0]} s={[0.6, 0.44, 0.42]} c="#3f6212" rough={0.78} />
          <Part p={[0.26, 0.18, 0.08]} s={[0.48, 0.36, 0.38]} c="#365314" rough={0.8} />
          <Part p={[-0.1, 0.58, -0.02]} s={[0.52, 0.28, 0.36]} c="#4d7c0f" rough={0.76} />
          <Part p={[-0.1, 0.62, 0.17]} s={[0.28, 0.06, 0.02]} c="#facc15" rough={0.5} />
        </group>
      );
    case "punching_bag":
      return (
        <group>
          <Part p={[0, 0.06, 0]} s={[0.48, 0.12, 0.48]} c="#18181b" rough={0.72} />
          <Part p={[0, 1.0, -0.22]} s={[0.06, 1.9, 0.06]} c="#3f3f46" metal={0.8} rough={0.32} />
          <Part p={[0, 1.92, -0.02]} s={[0.06, 0.06, 0.48]} c="#3f3f46" metal={0.8} rough={0.32} />
          <mesh position={[0, 1.08, 0.16]} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 1.05, 14]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.62} />
          </mesh>
        </group>
      );
    case "weight_rack":
      return (
        <group>
          <Part p={[-0.5, 0.44, 0]} s={[0.08, 0.88, 0.44]} c="#18181b" metal={0.78} rough={0.36} />
          <Part p={[0.5, 0.44, 0]} s={[0.08, 0.88, 0.44]} c="#18181b" metal={0.78} rough={0.36} />
          <Part p={[0, 0.72, 0]} s={[1.38, 0.05, 0.05]} c="#cbd5e1" metal={0.92} rough={0.18} />
          <mesh position={[-0.6, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 0.08, 12]} />
            <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0.6, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 0.08, 12]} />
            <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.4} />
          </mesh>
          <Part p={[0, 0.24, 0]} s={[0.92, 0.1, 0.26]} c="#3f3f46" metal={0.7} rough={0.4} />
        </group>
      );
    case "bunk_bed":
      return (
        <group>
          <Part p={[0, 0.34, 0]} s={[0.92, 0.12, 1.48]} c="#475569" metal={0.72} rough={0.4} />
          <Part p={[0, 0.44, 0]} s={[0.84, 0.14, 1.38]} c="#64748b" rough={0.86} />
          <Part p={[0, 1.18, 0]} s={[0.92, 0.12, 1.48]} c="#475569" metal={0.72} rough={0.4} />
          <Part p={[0, 1.28, 0]} s={[0.84, 0.14, 1.38]} c="#334155" rough={0.86} />
          <Part p={[0, 0.54, -0.5]} s={[0.62, 0.12, 0.28]} c="#e2e8f0" rough={0.9} />
          <Part p={[0, 1.38, -0.5]} s={[0.62, 0.12, 0.28]} c="#e2e8f0" rough={0.9} />
          {[[-0.42, -0.7], [0.42, -0.7], [-0.42, 0.7], [0.42, 0.7]].map(([px, pz], i) => (
            <Part key={i} p={[px, 0.76, pz]} s={[0.06, 1.52, 0.06]} c="#1e293b" metal={0.8} rough={0.34} />
          ))}
        </group>
      );
    case "gear_mannequin":
      return (
        <group>
          <Part p={[0, 0.05, 0]} s={[0.42, 0.1, 0.42]} c="#18181b" metal={0.75} rough={0.34} />
          <Part p={[0, 0.48, 0]} s={[0.06, 0.78, 0.06]} c="#52525b" metal={0.85} rough={0.28} />
          <Part p={[0, 1.05, 0]} s={[0.44, 0.56, 0.26]} c="#1f2937" rough={0.72} />
          <Part p={[0, 1.08, 0.14]} s={[0.32, 0.34, 0.06]} c="#3f6212" rough={0.8} />
          <Part p={[0, 1.48, 0]} s={[0.24, 0.24, 0.24]} c="#1e293b" metal={0.5} rough={0.42} />
        </group>
      );
    case "target_stand":
      return (
        <group>
          <Part p={[0, 0.05, 0]} s={[0.56, 0.1, 0.36]} c="#57534e" rough={0.85} />
          <Part p={[-0.22, 0.68, 0]} s={[0.06, 1.24, 0.06]} c="#78350f" rough={0.82} />
          <Part p={[0.22, 0.68, 0]} s={[0.06, 1.24, 0.06]} c="#78350f" rough={0.82} />
          <Part p={[0, 1.1, 0.02]} s={[0.58, 0.72, 0.04]} c="#fef3c7" rough={0.86} />
          <mesh position={[0, 1.12, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.02, 14]} />
            <meshStandardMaterial color="#dc2626" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.12, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.02, 14]} />
            <meshStandardMaterial color="#facc15" roughness={0.6} />
          </mesh>
        </group>
      );
    case "flag_banner":
      return (
        <group>
          <Part p={[0, 0.06, 0]} s={[0.32, 0.12, 0.32]} c="#ca8a04" metal={0.88} rough={0.24} />
          <Part p={[0, 1.05, 0]} s={[0.06, 1.96, 0.06]} c="#facc15" metal={0.9} rough={0.22} />
          <Part p={[0.28, 1.56, 0]} s={[0.54, 0.88, 0.04]} c={c} rough={0.82} />
          <Part p={[0.28, 1.56, 0.03]} s={[0.18, 0.18, 0.02]} c="#facc15" metal={0.85} rough={0.25} />
        </group>
      );

    /* ─── Casino / Lounge / Showroom ────────────────────── */
    case "slot_machine":
      return (
        <group>
          <Part p={[0, 0.84, 0]} s={[0.64, 1.68, 0.56]} c="#18181b" metal={0.55} rough={0.34} />
          <Part p={[0, 1.08, 0.29]} s={[0.5, 0.44, 0.04]} c="#facc15" emissive={accent} ei={glow * 0.85} />
          <Part p={[0, 1.52, 0.29]} s={[0.52, 0.22, 0.04]} c="#ef4444" emissive="#ef4444" ei={glow} />
          <Part p={[0, 0.68, 0.34]} s={[0.58, 0.14, 0.18]} c="#3f3f46" metal={0.75} rough={0.28} />
          <Part p={[0.38, 1.08, 0.06]} s={[0.06, 0.44, 0.06]} c="#cbd5e1" metal={0.9} rough={0.2} />
          <Part p={[0.38, 1.32, 0.06]} s={[0.12, 0.12, 0.12]} c="#dc2626" rough={0.28} />
        </group>
      );
    case "roulette_wheel":
      return (
        <group>
          <Part p={[0, 0.34, 0]} s={[0.92, 0.68, 0.92]} c="#5c2d16" rough={0.52} />
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.42, 0.44, 0.12, 18]} />
            <meshStandardMaterial color="#15803d" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.28, 0.32, 0.08, 16]} />
            <meshStandardMaterial color="#dc2626" roughness={0.4} metalness={0.35} />
          </mesh>
          <Part p={[0, 0.88, 0]} s={[0.08, 0.14, 0.08]} c="#facc15" metal={0.92} rough={0.2} />
        </group>
      );
    case "bar_counter":
      return (
        <group>
          <Part p={[0, 0.5, 0]} s={[1.38, 1.0, 0.58]} c="#451a03" rough={0.6} />
          <Part p={[0, 1.02, 0]} s={[1.46, 0.08, 0.66]} c="#1c1917" metal={0.3} rough={0.25} />
          <Part p={[-0.36, 1.18, -0.1]} s={[0.12, 0.28, 0.12]} c="#16a34a" rough={0.2} />
          <Part p={[-0.16, 1.16, -0.06]} s={[0.12, 0.24, 0.12]} c="#eab308" rough={0.2} />
          <Part p={[0.3, 1.14, 0.08]} s={[0.18, 0.16, 0.18]} c="#bae6fd" rough={0.15} />
        </group>
      );
    case "bar_stool":
      return (
        <group>
          <Part p={[0, 0.04, 0]} s={[0.34, 0.06, 0.34]} c="#3f3f46" metal={0.85} rough={0.28} />
          <Part p={[0, 0.36, 0]} s={[0.06, 0.62, 0.06]} c="#94a3b8" metal={0.9} rough={0.22} />
          <mesh position={[0, 0.68, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.1, 12]} />
            <meshStandardMaterial color="#991b1b" roughness={0.78} />
          </mesh>
        </group>
      );
    case "cocktail_table":
      return (
        <group>
          <Part p={[0, 0.04, 0]} s={[0.42, 0.06, 0.42]} c="#18181b" metal={0.75} rough={0.34} />
          <Part p={[0, 0.38, 0]} s={[0.08, 0.64, 0.08]} c="#eab308" metal={0.85} rough={0.24} />
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.06, 16]} />
            <meshStandardMaterial color="#1c1917" metalness={0.3} roughness={0.22} />
          </mesh>
        </group>
      );
    case "display_pedestal":
      return (
        <group>
          <Part p={[0, 0.48, 0]} s={[0.62, 0.96, 0.62]} c="#e2e8f0" rough={0.42} />
          <Part p={[0, 0.98, 0]} s={[0.68, 0.06, 0.68]} c="#18181b" metal={0.65} rough={0.28} />
          <Part p={[0, 1.16, 0]} s={[0.3, 0.28, 0.3]} c={c} metal={0.9} rough={0.18} emissive={isNight ? c : "#000000"} ei={isNight ? 0.5 : 0} />
        </group>
      );
    case "brass_scale":
      return (
        <group>
          <Part p={[0, 0.38, 0]} s={[0.72, 0.76, 0.56]} c="#5c3a21" rough={0.58} />
          <Part p={[0, 0.96, 0]} s={[0.08, 0.44, 0.08]} c="#eab308" metal={0.92} rough={0.2} />
          <Part p={[0, 1.14, 0]} s={[0.58, 0.05, 0.05]} c="#facc15" metal={0.92} rough={0.2} />
          <Part p={[-0.24, 0.92, 0]} s={[0.2, 0.06, 0.2]} c="#ca8a04" metal={0.9} rough={0.24} />
          <Part p={[0.24, 0.92, 0]} s={[0.2, 0.06, 0.2]} c="#ca8a04" metal={0.9} rough={0.24} />
        </group>
      );
    case "bookshelf":
      return (
        <group>
          <Part p={[0, 0.92, 0]} s={[1.1, 1.84, 0.38]} c="#5c3a21" rough={0.68} />
          <Part p={[-0.28, 1.44, 0.14]} s={[0.34, 0.26, 0.18]} c="#991b1b" rough={0.78} />
          <Part p={[0.2, 1.44, 0.14]} s={[0.36, 0.26, 0.18]} c="#1d4ed8" rough={0.78} />
          <Part p={[-0.18, 0.98, 0.14]} s={[0.42, 0.26, 0.18]} c="#15803d" rough={0.78} />
          <Part p={[0.28, 0.98, 0.14]} s={[0.26, 0.26, 0.18]} c="#ca8a04" rough={0.78} />
          <Part p={[0, 0.52, 0.14]} s={[0.78, 0.26, 0.18]} c="#4c1d95" rough={0.78} />
        </group>
      );
    case "globe_stand":
      return (
        <group>
          <Part p={[0, 0.06, 0]} s={[0.38, 0.12, 0.38]} c="#5c3a21" rough={0.62} />
          <Part p={[0, 0.48, 0]} s={[0.08, 0.78, 0.08]} c="#ca8a04" metal={0.88} rough={0.24} />
          <mesh position={[0, 0.96, 0]} castShadow>
            <sphereGeometry args={[0.28, 14, 14]} />
            <meshStandardMaterial color="#0284c7" roughness={0.35} metalness={0.18} />
          </mesh>
        </group>
      );
    case "trophy_case":
      return (
        <group>
          <Part p={[0, 0.42, 0]} s={[0.92, 0.84, 0.44]} c="#1c1917" rough={0.5} />
          <Part p={[0, 1.24, 0]} s={[0.88, 0.8, 0.4]} c="#bae6fd" emissive="#fef3c7" ei={glow * 0.25} rough={0.1} metal={0.25} />
          <Part p={[-0.22, 1.06, 0]} s={[0.16, 0.32, 0.16]} c="#facc15" metal={0.94} rough={0.18} />
          <Part p={[0.2, 1.12, 0]} s={[0.2, 0.42, 0.18]} c="#eab308" metal={0.92} rough={0.2} />
          <Part p={[0, 1.66, 0]} s={[0.94, 0.08, 0.46]} c="#18181b" metal={0.6} rough={0.34} />
        </group>
      );
    case "file_cabinet":
      return (
        <group>
          <Part p={[0, 0.72, 0]} s={[0.62, 1.44, 0.56]} c="#64748b" metal={0.68} rough={0.38} />
          {[0.26, 0.62, 0.98, 1.28].map((y, i) => (
            <Part key={i} p={[0, y, 0.29]} s={[0.52, 0.26, 0.03]} c="#94a3b8" metal={0.75} rough={0.3} />
          ))}
          {[0.26, 0.62, 0.98, 1.28].map((y, i) => (
            <Part key={`h${i}`} p={[0, y + 0.04, 0.32]} s={[0.18, 0.04, 0.03]} c="#1e293b" metal={0.85} rough={0.26} />
          ))}
        </group>
      );
    case "leather_sofa":
      return (
        <group>
          <Part p={[0, 0.24, 0]} s={[1.48, 0.34, 0.68]} c={c || "#5c2d16"} rough={0.72} />
          <Part p={[0, 0.54, -0.26]} s={[1.48, 0.48, 0.18]} c={c || "#78350f"} rough={0.7} />
          <Part p={[-0.66, 0.4, 0]} s={[0.16, 0.36, 0.68]} c={c || "#78350f"} rough={0.72} />
          <Part p={[0.66, 0.4, 0]} s={[0.16, 0.36, 0.68]} c={c || "#78350f"} rough={0.72} />
        </group>
      );
    case "floor_lamp":
      return (
        <group>
          <Part p={[0, 0.05, 0]} s={[0.32, 0.1, 0.32]} c="#18181b" metal={0.75} rough={0.32} />
          <Part p={[0, 0.88, 0]} s={[0.05, 1.62, 0.05]} c="#ca8a04" metal={0.9} rough={0.22} />
          <mesh position={[0, 1.72, 0]}>
            <cylinderGeometry args={[0.18, 0.28, 0.34, 12]} />
            <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={glow * 0.9} roughness={0.6} />
          </mesh>
        </group>
      );
    case "car_display_mini":
      return (
        <group>
          <Part p={[0, 0.08, 0]} s={[1.28, 0.16, 0.82]} c="#18181b" metal={0.68} rough={0.3} />
          <Part p={[0, 0.36, 0]} s={[1.18, 0.28, 0.66]} c={c || "#eab308"} metal={0.85} rough={0.2} />
          <Part p={[-0.08, 0.58, 0]} s={[0.68, 0.22, 0.58]} c="#0f172a" metal={0.88} rough={0.14} />
          <Part p={[0.58, 0.36, -0.2]} s={[0.04, 0.1, 0.14]} c="#fef3c7" emissive="#fef3c7" ei={glow} />
          <Part p={[0.58, 0.36, 0.2]} s={[0.04, 0.1, 0.14]} c="#fef3c7" emissive="#fef3c7" ei={glow} />
        </group>
      );

    /* ─── Market / Hustles / Fronts ─────────────────────── */
    case "market_stall":
      return (
        <group>
          <Part p={[0, 0.42, 0]} s={[1.38, 0.84, 0.64]} c="#78350f" rough={0.82} />
          <Part p={[-0.64, 1.04, -0.28]} s={[0.08, 1.48, 0.08]} c="#5c3a21" rough={0.85} />
          <Part p={[0.64, 1.04, -0.28]} s={[0.08, 1.48, 0.08]} c="#5c3a21" rough={0.85} />
          <Part p={[0, 1.72, 0.06]} s={[1.52, 0.12, 0.92]} r={[0.16, 0, 0]} c={c || "#ea580c"} rough={0.86} />
          <Part p={[-0.36, 0.94, 0]} s={[0.32, 0.18, 0.28]} c="#16a34a" rough={0.88} />
          <Part p={[0.06, 0.94, 0]} s={[0.3, 0.18, 0.28]} c="#eab308" rough={0.88} />
          <Part p={[0.42, 0.94, 0]} s={[0.26, 0.18, 0.28]} c="#dc2626" rough={0.88} />
        </group>
      );
    case "spice_sacks":
      return (
        <group>
          <Part p={[-0.22, 0.24, 0]} s={[0.38, 0.48, 0.34]} c="#b49a6c" rough={0.94} />
          <Part p={[0.2, 0.22, 0.06]} s={[0.36, 0.44, 0.32]} c="#a3875b" rough={0.94} />
          <Part p={[0, 0.48, 0.02]} s={[0.28, 0.12, 0.24]} c="#dc2626" rough={0.92} />
          <Part p={[-0.22, 0.5, 0]} s={[0.26, 0.08, 0.24]} c="#eab308" rough={0.92} />
        </group>
      );
    case "oil_drum":
      return (
        <group>
          <mesh position={[-0.18, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 0.84, 14]} />
            <meshStandardMaterial color="#1d4ed8" metalness={0.62} roughness={0.4} />
          </mesh>
          <mesh position={[0.24, 0.42, 0.14]} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 0.84, 14]} />
            <meshStandardMaterial color="#b91c1c" metalness={0.62} roughness={0.4} />
          </mesh>
        </group>
      );
    case "clothes_rack":
      return (
        <group>
          <Part p={[-0.56, 0.72, 0]} s={[0.06, 1.44, 0.34]} c="#94a3b8" metal={0.88} rough={0.24} />
          <Part p={[0.56, 0.72, 0]} s={[0.06, 1.44, 0.34]} c="#94a3b8" metal={0.88} rough={0.24} />
          <Part p={[0, 1.38, 0]} s={[1.18, 0.05, 0.05]} c="#cbd5e1" metal={0.9} rough={0.2} />
          <Part p={[-0.32, 0.96, 0]} s={[0.18, 0.68, 0.36]} c="#ef4444" rough={0.86} />
          <Part p={[-0.08, 0.98, 0]} s={[0.18, 0.64, 0.36]} c="#facc15" rough={0.86} />
          <Part p={[0.16, 0.94, 0]} s={[0.18, 0.72, 0.36]} c="#2563eb" rough={0.86} />
          <Part p={[0.38, 0.98, 0]} s={[0.16, 0.62, 0.36]} c="#16a34a" rough={0.86} />
        </group>
      );
    case "jollof_pot":
      return (
        <group>
          <Part p={[0, 0.24, 0]} s={[0.68, 0.48, 0.68]} c="#3f3f46" metal={0.68} rough={0.44} />
          <mesh position={[0, 0.62, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.3, 0.36, 14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.26} />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.06, 14]} />
            <meshStandardMaterial color="#ea580c" roughness={0.85} />
          </mesh>
          <Part p={[0, 0.44, 0.36]} s={[0.18, 0.08, 0.06]} c="#fb923c" emissive="#ea580c" ei={glow * 0.9} />
        </group>
      );
    case "barber_chair":
      return (
        <group>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.28, 0.3, 0.12, 14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
          </mesh>
          <Part p={[0, 0.38, 0]} s={[0.08, 0.56, 0.08]} c="#94a3b8" metal={0.9} rough={0.22} />
          <Part p={[0, 0.68, 0]} s={[0.52, 0.12, 0.48]} c="#991b1b" rough={0.68} />
          <Part p={[0, 0.98, -0.2]} s={[0.5, 0.52, 0.1]} c="#991b1b" rough={0.68} />
          <Part p={[0, 1.32, -0.2]} s={[0.24, 0.16, 0.08]} c="#18181b" rough={0.65} />
        </group>
      );
    case "carwash_hose":
      return (
        <group>
          <Part p={[0, 0.56, 0]} s={[0.42, 1.12, 0.38]} c="#0284c7" metal={0.55} rough={0.38} />
          <mesh position={[0, 0.72, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.18, 0.05, 8, 16]} />
            <meshStandardMaterial color="#18181b" roughness={0.78} />
          </mesh>
          <Part p={[0, 1.16, 0]} s={[0.46, 0.08, 0.42]} c="#facc15" rough={0.48} />
        </group>
      );
    case "bakery_case":
      return (
        <group>
          <Part p={[0, 0.42, 0]} s={[1.18, 0.84, 0.62]} c="#78350f" rough={0.62} />
          <Part p={[0, 1.04, 0]} s={[1.14, 0.44, 0.56]} c="#e0f2fe" emissive="#fef3c7" ei={glow * 0.22} rough={0.12} metal={0.2} />
          <Part p={[-0.32, 0.94, 0]} s={[0.24, 0.12, 0.2]} c="#d97706" rough={0.86} />
          <Part p={[0, 0.94, 0]} s={[0.26, 0.14, 0.2]} c="#b45309" rough={0.86} />
          <Part p={[0.32, 0.94, 0]} s={[0.24, 0.12, 0.2]} c="#f59e0b" rough={0.86} />
        </group>
      );
    case "washer_stack":
      return (
        <group>
          <Part p={[0, 0.84, 0]} s={[0.72, 1.68, 0.68]} c="#f1f5f9" metal={0.38} rough={0.36} />
          <mesh position={[0, 0.48, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.05, 16]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={glow * 0.4} metalness={0.55} roughness={0.2} />
          </mesh>
          <mesh position={[0, 1.24, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.05, 16]} />
            <meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={glow * 0.4} metalness={0.55} roughness={0.2} />
          </mesh>
        </group>
      );
    case "potted_palm":
      return (
        <group>
          <Part p={[0, 0.24, 0]} s={[0.42, 0.48, 0.42]} c="#b45309" rough={0.82} />
          <Part p={[0, 0.72, 0]} s={[0.08, 0.62, 0.08]} c="#78350f" rough={0.88} />
          <mesh position={[-0.22, 1.02, 0]} rotation={[0, 0, 0.55]} castShadow>
            <coneGeometry args={[0.16, 0.56, 6]} />
            <meshStandardMaterial color="#16a34a" roughness={0.84} />
          </mesh>
          <mesh position={[0.22, 1.02, 0]} rotation={[0, 0, -0.55]} castShadow>
            <coneGeometry args={[0.16, 0.56, 6]} />
            <meshStandardMaterial color="#15803d" roughness={0.84} />
          </mesh>
          <mesh position={[0, 1.08, 0.18]} rotation={[0.55, 0, 0]} castShadow>
            <coneGeometry args={[0.16, 0.52, 6]} />
            <meshStandardMaterial color="#22c55e" roughness={0.84} />
          </mesh>
        </group>
      );
    case "coffee_station":
      return (
        <group>
          <Part p={[0, 0.42, 0]} s={[0.88, 0.84, 0.48]} c="#5c3a21" rough={0.62} />
          <Part p={[-0.2, 1.0, 0]} s={[0.3, 0.34, 0.28]} c="#18181b" metal={0.7} rough={0.32} />
          <Part p={[-0.2, 1.08, 0.15]} s={[0.08, 0.08, 0.03]} c="#ef4444" emissive="#ef4444" ei={glow * 0.7} />
          <Part p={[0.24, 0.94, 0.04]} s={[0.14, 0.18, 0.14]} c="#f8fafc" rough={0.5} />
        </group>
      );
    case "office_plant":
    default:
      return (
        <group>
          <mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.21, 0.16, 0.4, 14]} /><meshStandardMaterial color="#57534e" roughness={0.82} /></mesh>
          <mesh position={[0, 0.64, 0]} scale={[0.31, 0.3, 0.31]} geometry={SMOOTH_CANOPY_GEO} castShadow>
            <meshStandardMaterial color="#15803d" roughness={0.8} />
          </mesh>
        </group>
      );
  }
});

const WallDecorMesh3D = memo(function WallDecorMesh3D({
  kind,
  isNight,
  color,
  accent,
}: {
  kind: WallDecorKind;
  isNight: boolean;
  color?: string;
  accent: string;
}) {
  const glow = isNight ? 1.55 : 0.95;
  const c = color || accent;

  switch (kind) {
    case "tactical_map":
      return (
        <group>
          <Part p={[0, 0, 0]} s={[2.1, 1.05, 0.06]} c="#1e293b" rough={0.55} castShadow={false} />
          <Part p={[0, 0, 0.04]} s={[1.92, 0.88, 0.02]} c="#14532d" rough={0.78} castShadow={false} />
          <Part p={[-0.45, 0.1, 0.06]} s={[0.5, 0.28, 0.02]} c="#15803d" rough={0.8} castShadow={false} />
          <Part p={[0.35, -0.08, 0.06]} s={[0.62, 0.32, 0.02]} c="#0f766e" rough={0.8} castShadow={false} />
          <Part p={[-0.2, 0.14, 0.07]} s={[0.08, 0.08, 0.02]} c="#ef4444" emissive="#ef4444" ei={glow} castShadow={false} />
          <Part p={[0.42, -0.1, 0.07]} s={[0.08, 0.08, 0.02]} c="#facc15" emissive="#facc15" ei={glow} castShadow={false} />
        </group>
      );
    case "ticker_screen":
    case "matrix_display":
    case "odds_board":
    case "radar_screen":
      return (
        <group>
          <Part p={[0, 0, 0]} s={[2.2, 0.92, 0.08]} c="#09090b" metal={0.65} rough={0.3} castShadow={false} />
          <Part p={[0, 0, 0.05]} s={[2.04, 0.76, 0.02]} c="#0f172a" rough={0.25} castShadow={false} />
          <Part p={[-0.55, 0.18, 0.07]} s={[0.72, 0.09, 0.02]} c={c} emissive={c} ei={glow} castShadow={false} />
          <Part p={[0.4, 0.18, 0.07]} s={[0.78, 0.09, 0.02]} c="#22c55e" emissive="#22c55e" ei={glow} castShadow={false} />
          <Part p={[-0.25, -0.04, 0.07]} s={[1.15, 0.09, 0.02]} c="#facc15" emissive="#facc15" ei={glow * 0.85} castShadow={false} />
          <Part p={[0.2, -0.24, 0.07]} s={[1.38, 0.09, 0.02]} c={c} emissive={c} ei={glow * 0.85} castShadow={false} />
        </group>
      );
    case "gold_records":
      return (
        <group>
          {[-0.65, 0, 0.65].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <Part p={[0, 0, 0]} s={[0.52, 0.56, 0.05]} c="#18181b" rough={0.4} castShadow={false} />
              <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.19, 0.19, 0.02, 14]} />
                <meshStandardMaterial color="#facc15" metalness={0.95} roughness={0.18} />
              </mesh>
            </group>
          ))}
        </group>
      );
    case "acoustic_foam":
      return (
        <group>
          {[-0.8, -0.26, 0.28, 0.82].map((x) =>
            [-0.24, 0.24].map((y) => (
              <Part key={`${x}_${y}`} p={[x, y, 0]} s={[0.44, 0.4, 0.08]} c={(x + y > 0) ? "#27272a" : "#3f3f46"} rough={0.96} castShadow={false} />
            ))
          )}
        </group>
      );
    case "stained_glass":
      return (
        <group>
          <Part p={[0, 0.12, 0]} s={[1.05, 1.32, 0.06]} c="#451a03" rough={0.62} castShadow={false} />
          <Part p={[-0.24, 0.12, 0.04]} s={[0.4, 1.12, 0.02]} c="#2563eb" emissive="#3b82f6" ei={glow * 0.6} castShadow={false} />
          <Part p={[0.24, 0.12, 0.04]} s={[0.4, 1.12, 0.02]} c="#eab308" emissive="#fbbf24" ei={glow * 0.65} castShadow={false} />
          <Part p={[0, 0.36, 0.05]} s={[0.22, 0.28, 0.02]} c="#dc2626" emissive="#ef4444" ei={glow * 0.5} castShadow={false} />
        </group>
      );
    case "cross_emblem":
      return (
        <group>
          <Part p={[0, 0.18, 0]} s={[0.16, 1.18, 0.08]} c="#facc15" emissive="#f59e0b" ei={glow * 1.1} metal={0.9} rough={0.18} castShadow={false} />
          <Part p={[0, 0.38, 0]} s={[0.74, 0.16, 0.08]} c="#facc15" emissive="#f59e0b" ei={glow * 1.1} metal={0.9} rough={0.18} castShadow={false} />
        </group>
      );
    case "red_cross_sign":
      return (
        <group>
          <Part p={[0, 0, 0]} s={[0.82, 0.82, 0.06]} c="#f8fafc" rough={0.42} castShadow={false} />
          <Part p={[0, 0, 0.04]} s={[0.18, 0.56, 0.02]} c="#ef4444" emissive="#ef4444" ei={glow * 0.8} castShadow={false} />
          <Part p={[0, 0, 0.04]} s={[0.56, 0.18, 0.02]} c="#ef4444" emissive="#ef4444" ei={glow * 0.8} castShadow={false} />
        </group>
      );
    case "ecg_chart":
      return (
        <group>
          <Part p={[0, 0, 0]} s={[1.7, 0.82, 0.06]} c="#f1f5f9" rough={0.5} castShadow={false} />
          <Part p={[0, 0, 0.04]} s={[1.52, 0.05, 0.02]} c="#10b981" emissive="#10b981" ei={glow * 0.85} castShadow={false} />
          <Part p={[-0.2, 0.16, 0.04]} s={[0.08, 0.32, 0.02]} c="#10b981" emissive="#10b981" ei={glow * 0.85} castShadow={false} />
          <Part p={[0.32, -0.14, 0.04]} s={[0.08, 0.28, 0.02]} c="#ef4444" castShadow={false} />
        </group>
      );
    case "neon_tube":
    case "neon_on_air":
      return (
        <group>
          <Part p={[0, 0, 0]} s={[1.48, 0.42, 0.06]} c="#09090b" rough={0.42} castShadow={false} />
          <Part p={[0, 0, 0.05]} s={[1.28, 0.16, 0.04]} c={c} emissive={c} ei={glow * 1.45} castShadow={false} />
        </group>
      );
    case "crest_banner":
      return (
        <group>
          <Part p={[0, 0.42, 0]} s={[1.18, 0.08, 0.08]} c="#facc15" metal={0.88} rough={0.22} castShadow={false} />
          <Part p={[0, -0.1, 0]} s={[1.02, 1.02, 0.04]} c={c} rough={0.82} castShadow={false} />
          <Part p={[0, -0.05, 0.03]} s={[0.34, 0.34, 0.02]} c="#facc15" metal={0.88} rough={0.24} castShadow={false} />
        </group>
      );
    case "dossier_wall":
      return (
        <group>
          <Part p={[0, 0, 0]} s={[2.0, 1.0, 0.05]} c="#78350f" rough={0.88} castShadow={false} />
          <Part p={[-0.6, 0.14, 0.04]} s={[0.36, 0.42, 0.02]} c="#fef3c7" rough={0.82} castShadow={false} />
          <Part p={[-0.08, -0.1, 0.04]} s={[0.42, 0.36, 0.02]} c="#e2e8f0" rough={0.82} castShadow={false} />
          <Part p={[0.52, 0.1, 0.04]} s={[0.38, 0.4, 0.02]} c="#fee2e2" rough={0.82} castShadow={false} />
          <Part p={[0, 0.02, 0.05]} s={[1.28, 0.03, 0.02]} c="#ef4444" castShadow={false} />
        </group>
      );
    case "portrait_gallery":
      return (
        <group>
          {[-0.68, 0, 0.68].map((x, i) => (
            <group key={x} position={[x, 0, 0]}>
              <Part p={[0, 0, 0]} s={[0.52, 0.64, 0.05]} c="#ca8a04" metal={0.78} rough={0.28} castShadow={false} />
              <Part p={[0, 0, 0.03]} s={[0.4, 0.52, 0.02]} c={i === 1 ? "#1e3a8a" : "#7c2d12"} rough={0.75} castShadow={false} />
            </group>
          ))}
        </group>
      );
    case "vanity_lights":
      return (
        <group>
          <Part p={[0, 0, 0]} s={[1.65, 0.78, 0.05]} c="#f8fafc" rough={0.38} castShadow={false} />
          <Part p={[0, 0, 0.04]} s={[1.42, 0.56, 0.02]} c="#bae6fd" metal={0.92} rough={0.08} castShadow={false} />
          {[-0.62, -0.2, 0.2, 0.62].map((x) => (
            <Part key={x} p={[x, 0.34, 0.05]} s={[0.08, 0.08, 0.04]} c="#fef08a" emissive="#fef08a" ei={glow * 1.15} castShadow={false} />
          ))}
        </group>
      );
    case "mirror_panel":
      return (
        <group>
          <Part p={[0, 0, 0]} s={[1.8, 0.96, 0.04]} c="#475569" metal={0.75} rough={0.28} castShadow={false} />
          <Part p={[0, 0, 0.03]} s={[1.66, 0.82, 0.02]} c="#e0f2fe" metal={0.95} rough={0.06} castShadow={false} />
        </group>
      );
    case "showroom_logo":
      return (
        <group>
          <Part p={[0, 0, 0]} s={[2.4, 0.78, 0.06]} c="#18181b" metal={0.6} rough={0.32} castShadow={false} />
          <Part p={[0, 0, 0.05]} s={[1.9, 0.14, 0.04]} c="#facc15" emissive="#eab308" ei={glow * 1.15} castShadow={false} />
        </group>
      );
    case "chalkboard":
    case "menu_board":
      return (
        <group>
          <Part p={[0, 0, 0]} s={[1.82, 0.9, 0.05]} c="#78350f" rough={0.7} castShadow={false} />
          <Part p={[0, 0, 0.03]} s={[1.66, 0.76, 0.02]} c={color || "#1c1917"} rough={0.9} castShadow={false} />
          <Part p={[-0.25, 0.16, 0.05]} s={[0.88, 0.05, 0.01]} c="#f8fafc" rough={0.9} castShadow={false} />
          <Part p={[0.1, -0.02, 0.05]} s={[1.1, 0.05, 0.01]} c="#fef08a" rough={0.9} castShadow={false} />
          <Part p={[-0.1, -0.2, 0.05]} s={[0.72, 0.05, 0.01]} c="#86efac" rough={0.9} castShadow={false} />
        </group>
      );
    case "corkboard":
    default:
      return (
        <group>
          <Part p={[0, 0, 0]} s={[1.8, 0.88, 0.06]} c="#a16207" rough={0.85} castShadow={false} />
          <Part p={[-0.36, 0.1, 0.04]} s={[0.38, 0.32, 0.02]} c="#fef3c7" rough={0.8} castShadow={false} />
          <Part p={[0.32, -0.08, 0.04]} s={[0.42, 0.36, 0.02]} c="#e0f2fe" rough={0.8} castShadow={false} />
          <Part p={[0, 0.06, 0.05]} s={[0.72, 0.03, 0.02]} c="#ef4444" castShadow={false} />
        </group>
      );
  }
});

/** Renders a room's custom rugs, wall art/signs, and thematic perimeter decor props. */
export const RoomDressingLayer3D = memo(function RoomDressingLayer3D({
  room,
  decorProps,
  wallDecor,
  rugs,
  isNight,
}: {
  room: OperationRoomDef;
  decorProps: CompoundDecorProp[];
  wallDecor: CompoundWallDecor[];
  rugs: CompoundRugDef[];
  isNight: boolean;
}) {
  const cx = (room.x1 + room.x2) * 0.5;
  const cz = (room.z1 + room.z2) * 0.5;

  return (
    <group>
      {/* Floor rugs / runners / hazard stripes / dojo rings */}
      {rugs.map((rg) => (
        <group key={rg.id} position={[rg.x, 0.024, rg.z]}>
          <Part p={[0, 0, 0]} s={[rg.w, 0.014, rg.d]} c={rg.color} rough={0.94} castShadow={false} />
          {rg.borderColor && (
            <>
              <Part p={[0, 0.008, -rg.d * 0.5 + 0.08]} s={[rg.w, 0.01, 0.14]} c={rg.borderColor} rough={0.9} castShadow={false} />
              <Part p={[0, 0.008, rg.d * 0.5 - 0.08]} s={[rg.w, 0.01, 0.14]} c={rg.borderColor} rough={0.9} castShadow={false} />
              {rg.pattern !== "runner" && (
                <>
                  <Part p={[-rg.w * 0.5 + 0.08, 0.008, 0]} s={[0.14, 0.01, rg.d]} c={rg.borderColor} rough={0.9} castShadow={false} />
                  <Part p={[rg.w * 0.5 - 0.08, 0.008, 0]} s={[0.14, 0.01, rg.d]} c={rg.borderColor} rough={0.9} castShadow={false} />
                </>
              )}
            </>
          )}
          {rg.pattern === "hazard" && (
            <>
              {[-0.3, -0.1, 0.1, 0.3].map((f, i) => (
                <Part key={i} p={[rg.w * f, 0.01, 0]} s={[0.16, 0.01, rg.d * 0.85]} c={rg.borderColor || "#18181b"} rough={0.9} castShadow={false} />
              ))}
            </>
          )}
        </group>
      ))}

      {/* Wall-mounted operation signs, boards, stained glass, neon, tickers */}
      {wallDecor.map((wd) => {
        const off = wd.offset ?? 0;
        let px = cx + off;
        let pz = room.z1 + 0.16;
        let ry = 0;
        if (wd.wall === "W") {
          px = room.x1 + 0.16;
          pz = cz + off;
          ry = Math.PI * 0.5;
        } else if (wd.wall === "E") {
          px = room.x2 - 0.16;
          pz = cz + off;
          ry = -Math.PI * 0.5;
        }
        return (
          <group key={wd.id} position={[px, 1.48, pz]} rotation={[0, ry, 0]}>
            <WallDecorMesh3D kind={wd.kind} isNight={isNight} color={wd.color} accent={room.accentColor} />
          </group>
        );
      })}

      {/* Thematic 3D perimeter props */}
      {decorProps.map((dp) => (
        <group
          key={dp.id}
          position={[dp.x, 0, dp.z]}
          rotation={[0, dp.rotY ?? 0, 0]}
          scale={dp.scale ?? 1}
        >
          <DecorPropMesh3D
            kind={dp.kind}
            isNight={isNight}
            color={dp.color}
            accent={room.accentColor}
          />
        </group>
      ))}
    </group>
  );
});
