import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { getObuasiTerrainHeight } from "./ObuasiMapData";
import { getObuasiCheckpointSpots } from "./ObuasiTrafficSystem";
import { getVehicleArchetypeGeos, type VehicleArchetypeGeo } from "./ProceduralModels";
import { computeWorldAtmosphereModifiers } from "../../engine/worldAtmosphereMods";

export interface ObuasiWorldEvents3DProps {
  isNight: boolean;
  heat?: number;
  wantedStars?: number;
  angryRivalCount?: number;
  weather?: string;
  hour?: number;
}

// Canonical 1:1 world scale: 1 meter = 0.34 world units
// Sedan = 1.52u x 0.64u x 0.50u | Pedestrian = 0.56u tall (~1.70m)
// Jersey barrier = 0.86u x 0.28u x 0.16u (~2.5m x 0.82m x 0.47m)
// Traffic cone = 0.24u tall (~0.70m) | Police officer = 0.58u tall (~1.70m)
const RoadblockUnit = memo(function RoadblockUnit({
  spot,
  index,
  isNight,
  geos,
  mats,
  policeGeo,
}: {
  spot: { x: number; z: number; rot: number };
  index: number;
  isNight: boolean;
  geos: any;
  mats: any;
  policeGeo: VehicleArchetypeGeo;
}) {
  const redRef = useRef<THREE.MeshStandardMaterial>(null);
  const blueRef = useRef<THREE.MeshStandardMaterial>(null);
  const carRedRef = useRef<THREE.MeshStandardMaterial>(null);
  const carBlueRef = useRef<THREE.MeshStandardMaterial>(null);
  const groundY = useMemo(() => getObuasiTerrainHeight(spot.x, spot.z) + 0.14, [spot.x, spot.z]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + index * 0.7;
    const redOn = Math.sin(t * 11) > 0;
    const hi = isNight ? 3.0 : 1.4;
    const lo = isNight ? 0.2 : 0.08;
    if (redRef.current) redRef.current.emissiveIntensity = redOn ? hi : lo;
    if (blueRef.current) blueRef.current.emissiveIntensity = redOn ? lo : hi;
    if (carRedRef.current) carRedRef.current.emissiveIntensity = redOn ? hi : lo;
    if (carBlueRef.current) carBlueRef.current.emissiveIntensity = redOn ? lo : hi;
  });

  return (
    <group position={[spot.x, groundY, spot.z]} rotation={[0, spot.rot, 0]} name={`heat-roadblock-${index}`}>
      {/* Staggered 1:1 Jersey concrete barriers forming a realistic road inspection chicane */}
      {[-0.64, 0.64].map((bx, bIdx) => (
        <group
          key={`barrier-${bIdx}`}
          position={[bx, 0, bIdx === 0 ? -0.24 : 0.24]}
          rotation={[0, bIdx === 0 ? 0.12 : -0.12, 0]}
        >
          <mesh geometry={geos.barrierBase} material={mats.concrete} position={[0, 0.07, 0]} receiveShadow />
          <mesh geometry={geos.barrierTop} material={mats.concrete} position={[0, 0.2, 0]} />
          <mesh geometry={geos.barrierStripe} material={mats.hazardYellow} position={[0, 0.24, 0]} />
        </group>
      ))}

      {/* 1:1 Ghana Police road cones (0.24u tall = 0.70m) */}
      {[
        [-1.16, -0.52],
        [-0.36, -0.46],
        [0.36, 0.46],
        [1.16, 0.52],
      ].map(([cx, cz], cIdx) => (
        <group key={`cone-${cIdx}`} position={[cx, 0, cz]}>
          <mesh geometry={geos.coneBase} material={mats.steel} position={[0, 0.015, 0]} />
          <mesh geometry={geos.coneBody} material={mats.coneOrange} position={[0, 0.12, 0]} />
          <mesh geometry={geos.coneCollar} material={mats.coneWhite} position={[0, 0.14, 0]} />
        </group>
      ))}

      {/* Portable Police Checkpoint STOP sign + flashing tripod beacon (0.66u tall = 1.95m) */}
      <group position={[0.04, 0, -0.68]}>
        <mesh geometry={geos.tripodPole} material={mats.steel} position={[0, 0.31, 0]} />
        <mesh geometry={geos.tripodFoot} material={mats.steel} position={[0, 0.02, 0]} />
        <mesh geometry={geos.stopPlate} material={mats.stopRed} position={[0, 0.44, 0.03]} />
        <mesh geometry={geos.stopBar} material={mats.coneWhite} position={[0, 0.44, 0.045]} />
        <mesh geometry={geos.beaconBar} material={mats.steel} position={[0, 0.63, 0]} />
        <mesh geometry={geos.beaconLamp} position={[-0.08, 0.66, 0]}>
          <meshStandardMaterial ref={redRef} color="#ef4444" emissive="#ef4444" emissiveIntensity={1.8} roughness={0.2} />
        </mesh>
        <mesh geometry={geos.beaconLamp} position={[0.08, 0.66, 0]}>
          <meshStandardMaterial ref={blueRef} color="#3b82f6" emissive="#3b82f6" emissiveIntensity={1.8} roughness={0.2} />
        </mesh>
      </group>

      {/* Two 1:1 real-scale Ghana Police officers (0.58u tall = 1.70m, matching street pedestrians) */}
      {[-1.08, 1.08].map((ox, oIdx) => (
        <group
          key={`officer-${oIdx}`}
          position={[ox, 0, oIdx === 0 ? -0.44 : 0.44]}
          rotation={[0, oIdx === 0 ? 0.25 : Math.PI - 0.25, 0]}
        >
          <mesh geometry={geos.legsBox} material={mats.uniform} position={[0, 0.11, 0]} />
          <mesh geometry={geos.torsoBox} material={mats.uniform} position={[0, 0.31, 0]} />
          <mesh geometry={geos.vestBox} material={mats.hiVisVest} position={[0, 0.32, 0]} />
          <mesh geometry={geos.headBox} material={mats.skin} position={[0, 0.47, 0]} />
          <mesh geometry={geos.capBox} material={mats.uniform} position={[0, 0.54, 0.01]} />
          <mesh geometry={geos.rifleBox} material={mats.gunMetal} position={[0.07, 0.31, 0.09]} rotation={[0.28, 0, 0]} />
        </group>
      ))}

      {/* 1:1 Parked Police Patrol Cruiser angled neatly behind the barrier */}
      {policeGeo && (
        <group position={[-1.05, 0, -1.22]} rotation={[0, 0.42, 0]}>
          <mesh geometry={policeGeo.body} material={mats.policeBody} castShadow />
          <mesh geometry={policeGeo.detail} material={mats.policeDetail} />
          <mesh geometry={policeGeo.headlights} material={mats.policeHeadlights} />
          <mesh geometry={policeGeo.taillights} material={mats.policeTaillights} />
          <mesh geometry={geos.carLightLamp} position={[-0.08, policeGeo.roofY + 0.04, policeGeo.roofZ]}>
            <meshStandardMaterial ref={carRedRef} color="#ef4444" emissive="#ef4444" emissiveIntensity={1.8} roughness={0.2} />
          </mesh>
          <mesh geometry={geos.carLightLamp} position={[0.08, policeGeo.roofY + 0.04, policeGeo.roofZ]}>
            <meshStandardMaterial ref={carBlueRef} color="#3b82f6" emissive="#3b82f6" emissiveIntensity={1.8} roughness={0.2} />
          </mesh>
        </group>
      )}
    </group>
  );
});

export const ObuasiWorldEvents3D = memo(function ObuasiWorldEvents3D({
  isNight,
  heat = 0,
  wantedStars = 0,
  angryRivalCount = 0,
  weather = "clear",
  hour = 14,
}: ObuasiWorldEvents3DProps) {
  const mods = useMemo(
    () => computeWorldAtmosphereModifiers({ hour, weather, heat, wantedStars, angryRivalCount }),
    [hour, weather, heat, wantedStars, angryRivalCount]
  );

  const spots = useMemo(() => getObuasiCheckpointSpots().slice(0, mods.roadblockCount), [mods.roadblockCount]);
  const policeGeo = useMemo(() => getVehicleArchetypeGeos().police, []);

  const roadblockAssets = useMemo(() => {
    const geos = {
      barrierBase: new THREE.BoxGeometry(0.86, 0.14, 0.16),
      barrierTop: new THREE.BoxGeometry(0.84, 0.14, 0.1),
      barrierStripe: new THREE.BoxGeometry(0.85, 0.04, 0.11),
      coneBase: new THREE.BoxGeometry(0.13, 0.03, 0.13),
      coneBody: new THREE.ConeGeometry(0.055, 0.21, 8),
      coneCollar: new THREE.CylinderGeometry(0.036, 0.046, 0.045, 8),
      tripodPole: new THREE.CylinderGeometry(0.018, 0.024, 0.62, 6),
      tripodFoot: new THREE.CylinderGeometry(0.09, 0.12, 0.04, 6),
      stopPlate: new THREE.BoxGeometry(0.22, 0.22, 0.025),
      stopBar: new THREE.BoxGeometry(0.16, 0.04, 0.015),
      beaconBar: new THREE.BoxGeometry(0.24, 0.035, 0.05),
      beaconLamp: new THREE.BoxGeometry(0.08, 0.05, 0.05),
      carLightLamp: new THREE.BoxGeometry(0.12, 0.045, 0.07),
      legsBox: new THREE.BoxGeometry(0.13, 0.22, 0.09),
      torsoBox: new THREE.BoxGeometry(0.16, 0.2, 0.1),
      vestBox: new THREE.BoxGeometry(0.17, 0.14, 0.115),
      headBox: new THREE.BoxGeometry(0.1, 0.1, 0.1),
      capBox: new THREE.BoxGeometry(0.11, 0.038, 0.125),
      rifleBox: new THREE.BoxGeometry(0.03, 0.05, 0.26),
    };
    const mats = {
      concrete: new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.92, metalness: 0.05 }),
      hazardYellow: new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.45, metalness: 0.1 }),
      coneOrange: new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.55, metalness: 0.05 }),
      coneWhite: new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4, metalness: 0.05 }),
      stopRed: new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.45, metalness: 0.1 }),
      steel: new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.5, metalness: 0.6 }),
      uniform: new THREE.MeshStandardMaterial({ color: "#1e3a8a", roughness: 0.8 }),
      hiVisVest: new THREE.MeshStandardMaterial({ color: "#bef264", roughness: 0.45, metalness: 0.1 }),
      skin: new THREE.MeshStandardMaterial({ color: "#5c3a28", roughness: 0.82 }),
      gunMetal: new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.4, metalness: 0.7 }),
      policeBody: new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.28, metalness: 0.35 }),
      policeDetail: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.32 }),
      policeHeadlights: new THREE.MeshStandardMaterial({ color: "#fef3c7", emissive: "#fde68a", emissiveIntensity: 1.1, roughness: 0.2 }),
      policeTaillights: new THREE.MeshStandardMaterial({ color: "#dc2626", emissive: "#ef4444", emissiveIntensity: 0.9, roughness: 0.25 }),
    };
    return { geos, mats };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(roadblockAssets.geos).forEach((g) => g.dispose());
      Object.values(roadblockAssets.mats).forEach((m) => m.dispose());
    };
  }, [roadblockAssets]);

  return (
    <group name="obuasi-world-events-3d">
      {spots.map((spot, idx) => (
        <RoadblockUnit
          key={`roadblock_${idx}`}
          spot={spot}
          index={idx}
          isNight={isNight}
          geos={roadblockAssets.geos}
          mats={roadblockAssets.mats}
          policeGeo={policeGeo}
        />
      ))}
    </group>
  );
});

export default ObuasiWorldEvents3D;
