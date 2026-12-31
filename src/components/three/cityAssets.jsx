import { memo, useMemo, useRef, useEffect, lazy, Suspense } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Block, PAL, toon, softPoolTexture, softBeamTexture, createSoftRayShaderMaterial, windowFacadeMat, useMapPerfProfile } from "./pixel";
import { POLYFORK_MODELS, PolyforkModel } from "./polyforkAssets";
import { getObuasiTerrainHeight } from "./ObuasiMapData";
import { WorldAirTrail } from "./AirTrailRibbon";
import { ROUNDED_BOX_MD, SMOOTH_CANOPY_GEO } from "../compound/CurvedGeometryKit";
const FractalTreeMesh = lazy(() => import("./UniversalAAASceneKit").then((m) => ({ default: m.FractalTreeMesh })));
const CYL_WHEEL = new THREE.CylinderGeometry(0.11, 0.11, 0.085, 16);
CYL_WHEEL.rotateX(Math.PI / 2);
const CYL_WHEEL_RIM = new THREE.CylinderGeometry(0.064, 0.064, 0.092, 12);
CYL_WHEEL_RIM.rotateX(Math.PI / 2);
const CYL_UNIT = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
const CONE_UMBRELLA = new THREE.ConeGeometry(0.76, 0.28, 8);
const CYL_BASKET = new THREE.CylinderGeometry(0.18, 0.12, 0.18, 8);
const CONE_DOME = new THREE.ConeGeometry(0.56, 0.34, 12);
const HEADLIGHT_BEAM_FAN_GEO = new THREE.PlaneGeometry(2.6, 0.92);
HEADLIGHT_BEAM_FAN_GEO.rotateX(-Math.PI / 2);
const HEADLIGHT_POOL_GEO = new THREE.PlaneGeometry(1.6, 1.6);
HEADLIGHT_POOL_GEO.rotateX(-Math.PI / 2);
const TAILLIGHT_POOL_GEO = new THREE.PlaneGeometry(0.9, 0.9);
TAILLIGHT_POOL_GEO.rotateX(-Math.PI / 2);
const MAT_HEADLIGHT_GLOW = new THREE.MeshBasicMaterial({ color: "#fff6d6" });
const MAT_HEADLIGHT_BEAM = new THREE.MeshBasicMaterial({color: "#ffe49e", map: softBeamTexture(), transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_HEADLIGHT_POOL = new THREE.MeshBasicMaterial({color: "#ffd166", map: softPoolTexture(), transparent: true, opacity: 0.68, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_TAILLIGHT_DIM = new THREE.MeshBasicMaterial({ color: "#7f1d1d" });
const MAT_TAILLIGHT_GLOW = new THREE.MeshBasicMaterial({ color: "#ff4d3b" });
const MAT_BRAKE_GLOW = new THREE.MeshBasicMaterial({ color: "#ff6b5b" });
const MAT_TAILLIGHT_POOL = new THREE.MeshBasicMaterial({color: "#ff5c4d", map: softPoolTexture(), transparent: true, opacity: 0.54, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_RED_STROBE_POOL = new THREE.MeshBasicMaterial({color: "#ff5c4d", map: softPoolTexture(), transparent: true, opacity: 0.58, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_BLUE_STROBE_POOL = new THREE.MeshBasicMaterial({color: "#ffb84d", map: softPoolTexture(), transparent: true, opacity: 0.56, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_UNDERGLOW_GREEN = new THREE.MeshBasicMaterial({color: "#ffd166", map: softPoolTexture(), transparent: true, opacity: 0.58, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_UNDERGLOW_PURPLE = new THREE.MeshBasicMaterial({color: "#ffc65c", map: softPoolTexture(), transparent: true, opacity: 0.58, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_CABIN_WARM = new THREE.MeshBasicMaterial({ color: "#ffe49e" });
const MAT_WINDOW_WARM = new THREE.MeshBasicMaterial({ color: "#fff3c4" });
const MAT_STADIUM_WHITE = new THREE.MeshBasicMaterial({ color: "#fff3c4" });
const MAT_NEON_BLUE = new THREE.MeshBasicMaterial({ color: "#ffe49e" });
const MAT_NEON_GREEN = new THREE.MeshBasicMaterial({ color: "#ffd166" });
const MAT_BEACON_RED = new THREE.MeshBasicMaterial({ color: "#ff7a33" });
function VehicleNightLightRig({ variant = "taxi", isNight = false, isBraking = false, isEmergencyProp = false }) {
  const strobeRedRef = useRef();
  const strobeBlueRef = useRef();
  const isEmergency = variant === "police" || variant === "ambulance" || variant === "fire_truck" || isEmergencyProp;
  const isPassengerCabin = variant === "limo" || variant === "school_bus" || variant === "trotro";
  const isTwoWheeler = variant === "motorbike" || variant === "cyclist";
  const frontX = variant === "semi_truck" ? 1.04 : variant === "limo" ? 0.99 : variant === "school_bus" ? 0.86 : isTwoWheeler ? 0.38 : 0.68;
  const rearX = variant === "semi_truck" ? -1.04 : variant === "limo" ? -0.99 : variant === "school_bus" ? -0.82 : isTwoWheeler ? -0.40 : -0.66;
  const tailMat = isBraking ? MAT_BRAKE_GLOW : isNight ? MAT_TAILLIGHT_GLOW : MAT_TAILLIGHT_DIM;
  useFrame(({ clock }) => {
    if (!isEmergency) return;
    const flash = Math.sin(clock.elapsedTime * 18) > 0;
    if (strobeRedRef.current) strobeRedRef.current.visible = flash;
    if (strobeBlueRef.current) strobeBlueRef.current.visible = !flash;
  });
  return (
    <group>
      {isTwoWheeler ? (
        <mesh position={[rearX, 0.24, 0]} material={tailMat}><boxGeometry args={[0.04, 0.07, 0.08]} /></mesh>
      ) : (
        <>
          <mesh position={[rearX, 0.22, -0.21]} material={tailMat}><boxGeometry args={[0.05, 0.08, 0.15]} /></mesh>
          <mesh position={[rearX, 0.22, 0.21]} material={tailMat}><boxGeometry args={[0.05, 0.08, 0.15]} /></mesh>
        </>
      )}
      {(isNight || isBraking) && (
        <mesh
          geometry={TAILLIGHT_POOL_GEO}
          material={MAT_TAILLIGHT_POOL}
          position={[rearX - 0.35, 0.018, 0]}
          scale={isBraking ? (isTwoWheeler ? [0.95, 1.0, 1] : [1.35, 1.5, 1]) : (isTwoWheeler ? [0.75, 0.8, 1] : [1.05, 1.25, 1])}
        />
      )}
      {isNight && (
        <>
          {isTwoWheeler ? (
            <>
              <mesh position={[frontX, 0.30, 0]} material={MAT_HEADLIGHT_GLOW}><boxGeometry args={[0.05, 0.08, 0.08]} /></mesh>
              <mesh geometry={HEADLIGHT_BEAM_FAN_GEO} material={MAT_HEADLIGHT_BEAM} position={[frontX + 0.95, 0.018, 0]} scale={[0.85, 1, 0.65]} />
              <mesh geometry={HEADLIGHT_POOL_GEO} material={MAT_HEADLIGHT_POOL} position={[frontX + 1.15, 0.019, 0]} scale={[1.2, 0.8, 1]} />
            </>
          ) : (
            <>
              <mesh position={[frontX, 0.22, -0.2]} material={MAT_HEADLIGHT_GLOW}><boxGeometry args={[0.05, 0.09, 0.14]} /></mesh>
              <mesh position={[frontX, 0.22, 0.2]} material={MAT_HEADLIGHT_GLOW}><boxGeometry args={[0.05, 0.09, 0.14]} /></mesh>
              <mesh geometry={HEADLIGHT_BEAM_FAN_GEO} material={MAT_HEADLIGHT_BEAM} position={[frontX + 1.15, 0.018, -0.22]} rotation={[0, 0.06, 0]} />
              <mesh geometry={HEADLIGHT_BEAM_FAN_GEO} material={MAT_HEADLIGHT_BEAM} position={[frontX + 1.15, 0.018, 0.22]} rotation={[0, -0.06, 0]} />
              <mesh geometry={HEADLIGHT_POOL_GEO} material={MAT_HEADLIGHT_POOL} position={[frontX + 1.4, 0.019, 0]} scale={[1.85, 1.15, 1]} />
            </>
          )}
          {isPassengerCabin && (<mesh position={[-0.05, 0.46, 0]} material={MAT_CABIN_WARM}> <boxGeometry args={[1.12, 0.17, 0.73]} /> </mesh>)}
          {(variant === "supercar" || variant === "limo") && (
            <mesh geometry={HEADLIGHT_POOL_GEO} material={variant === "supercar" ? MAT_UNDERGLOW_GREEN : MAT_UNDERGLOW_PURPLE} position={[0, 0.016, 0]} scale={[1.55, 0.95, 1]} />
          )}
        </>
      )}
      {isEmergency && (
        <group>
          <group ref={strobeRedRef}>
            <mesh position={[0.1, 0.62, -0.14]} material={MAT_BRAKE_GLOW}><boxGeometry args={[0.22, 0.14, 0.22]} /></mesh>
            <mesh geometry={HEADLIGHT_POOL_GEO} material={MAT_TAILLIGHT_POOL} position={[0, 0.02, -0.45]} scale={[1.6, 1.6, 1]} />
          </group>
          <group ref={strobeBlueRef}>
            <mesh position={[0.1, 0.62, 0.14]} material={MAT_NEON_BLUE}><boxGeometry args={[0.22, 0.14, 0.22]} /></mesh>
            <mesh geometry={HEADLIGHT_POOL_GEO} material={MAT_BLUE_STROBE_POOL} position={[0, 0.02, 0.45]} scale={[1.6, 1.6, 1]} />
          </group>
        </group>
      )}
    </group>
  );
}
function Wheels({ xs, zOffset = 0.29, y = 0.1, scale = 1 }) {
  return (
    <>
      {xs.map((wx) =>
        [-zOffset, zOffset].map((wz) => (
          <group key={`${wx}_${wz}`} position={[wx, y, wz]} scale={[scale, scale, scale]}><mesh geometry={CYL_WHEEL} material={toon("#111827")} /><mesh geometry={CYL_WHEEL_RIM} material={toon("#cbd5e1")} /></group>
        ))
      )}
    </>
  );
}
const POLYFORK_VEHICLE_SPEC = {
  taxi: { id: POLYFORK_MODELS.taxi, len: 1.24 },
  trotro: { id: POLYFORK_MODELS.trotro, len: 1.48 },
  minibus: { id: POLYFORK_MODELS.minibus, len: 1.56 },
  limo: { id: POLYFORK_MODELS.limo, len: 1.95 },
  police: { id: POLYFORK_MODELS.police, len: 1.28 },
  armored: { id: POLYFORK_MODELS.deliveryVan, len: 1.58 },
  ambulance: { id: POLYFORK_MODELS.ambulance, len: 1.48 },
  fire_truck: { id: POLYFORK_MODELS.fireTruck, len: 1.92 },
  supercar: { id: POLYFORK_MODELS.supercar, len: 1.32 },
  convertible: { id: POLYFORK_MODELS.convertible, len: 1.26 },
  semi_truck: { id: POLYFORK_MODELS.semiTruck, len: 2.05 },
  school_bus: { id: POLYFORK_MODELS.bus, len: 2.05 },
  garbage_truck: { id: POLYFORK_MODELS.garbageTruck, len: 1.72 },
  pickup: { id: POLYFORK_MODELS.pickup, len: 1.34 },
  suv: { id: POLYFORK_MODELS.suv, len: 1.32 },
  delivery_van: { id: POLYFORK_MODELS.deliveryVan, len: 1.46 },
  tuk_tuk: { id: POLYFORK_MODELS.tukTuk, len: 0.92 },
  sedan: { id: POLYFORK_MODELS.sedan, len: 1.22 },
  motorbike: { id: POLYFORK_MODELS.moped, len: 0.84 },
  cyclist: { id: POLYFORK_MODELS.bicycle, len: 0.78 },
};
export function LowPolyVehicle({variant = "taxi", color = "#eab308", rotY = 0, position = [0, 0, 0], isNight = false, isBraking = false, isEmergency = false,}) {
  const spec = POLYFORK_VEHICLE_SPEC[variant] || POLYFORK_VEHICLE_SPEC.sedan;
  const preserveLivery = variant === "taxi" || variant === "police" || variant === "ambulance" || variant === "fire_truck" || variant === "school_bus" || variant === "garbage_truck";
  const isPolice = variant === "police";
  const isTaxi = variant === "taxi";
  const bodyColor = isPolice ? "#0f172a" : color || "#eab308";
  const roofColor = isPolice ? "#f8fafc" : isTaxi ? "#facc15" : bodyColor;
  const fallbackMesh = (
    <group>
      <mesh position={[0, 0.21, 0]} scale={[spec.len * 0.96, 0.22, 0.56]} geometry={ROUNDED_BOX_MD} castShadow receiveShadow><meshStandardMaterial color={bodyColor} roughness={0.34} metalness={0.25} /></mesh>
      <mesh position={[spec.len * 0.48, 0.16, 0]} scale={[0.08, 0.1, 0.58]} geometry={ROUNDED_BOX_MD}><meshStandardMaterial color="#1e293b" roughness={0.55} /></mesh>
      <mesh position={[-spec.len * 0.48, 0.16, 0]} scale={[0.08, 0.1, 0.58]} geometry={ROUNDED_BOX_MD}><meshStandardMaterial color="#1e293b" roughness={0.55} /></mesh>
      {isPolice && <mesh position={[0, 0.22, 0]} scale={[spec.len * 0.42, 0.21, 0.575]} geometry={ROUNDED_BOX_MD}><meshStandardMaterial color="#f8fafc" roughness={0.36} /></mesh>}
      <mesh position={[-0.04, 0.39, 0]} scale={[spec.len * 0.54, 0.2, 0.48]} geometry={ROUNDED_BOX_MD}><meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.45} /></mesh>
      <mesh position={[-0.04, 0.49, 0]} scale={[spec.len * 0.48, 0.08, 0.44]} geometry={ROUNDED_BOX_MD}><meshStandardMaterial color={roofColor} roughness={0.32} metalness={0.22} /></mesh>
      <Block p={[spec.len * 0.49, 0.24, -0.18]} s={[0.05, 0.08, 0.12]} c="#fef08a" e="#fef08a" ei={isNight ? 2.2 : 0.8} />
      <Block p={[spec.len * 0.49, 0.24, 0.18]} s={[0.05, 0.08, 0.12]} c="#fef08a" e="#fef08a" ei={isNight ? 2.2 : 0.8} />
      <Block p={[-spec.len * 0.49, 0.24, -0.18]} s={[0.05, 0.08, 0.12]} c="#ef4444" e="#ef4444" ei={isBraking ? 2.4 : 1.0} />
      <Block p={[-spec.len * 0.49, 0.24, 0.18]} s={[0.05, 0.08, 0.12]} c="#ef4444" e="#ef4444" ei={isBraking ? 2.4 : 1.0} />
      {isPolice && (<> <Block p={[0.02, 0.55, -0.11]} s={[0.11, 0.08, 0.16]} c="#ef4444" e="#ef4444" ei={2.6} /> <Block p={[0.02, 0.55, 0.11]} s={[0.11, 0.08, 0.16]} c="#3b82f6" e="#3b82f6" ei={2.6} /> </>)}
      {isTaxi && <Block p={[0.02, 0.55, 0]} s={[0.14, 0.08, 0.22]} c="#fef08a" e="#facc15" ei={1.1} />}
      <Wheels xs={[-spec.len * 0.30, spec.len * 0.30]} zOffset={0.30} y={0.11} />
    </group>
  );
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <VehicleNightLightRig variant={variant} isNight={isNight} isBraking={isBraking} isEmergencyProp={isEmergency} />
      <PolyforkModel id={spec.id} fitLength={spec.len} rotation={[0, Math.PI / 2, 0]} tint={preserveLivery ? undefined : color} nightGlow={isNight ? 0.14 : 0} fallback={fallbackMesh} />
    </group>
  );
}
const UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
export function getUrbanSkylineFloorY(x, z) {
  if (z > 48 || z < -92 || Math.abs(x) > 125) return 2.5;
  const riverDist = Math.abs(z - 16.3);
  if (riverDist < 4.5 && Math.abs(x) < 115) return 5.5;
  const dxCore = Math.max(0, Math.abs(x) - 44) / 22;
  const dzCore = z < -44 ? (-44 - z) / 20 : z > 8 ? (z - 8) / 14 : 0;
  const coreDist = Math.hypot(dxCore, dzCore);
  const coreBlend = Math.max(0, 1 - coreDist);
  const smoothCore = coreBlend * coreBlend * (3 - 2 * coreBlend);
  const dxRing = Math.max(0, Math.abs(x) - 82) / 28;
  const dzRing = z < -68 ? (-68 - z) / 22 : z > 34 ? (z - 34) / 16 : 0;
  const ringDist = Math.hypot(dxRing, dzRing);
  const ringBlend = Math.max(0, 1 - ringDist);
  const smoothRing = ringBlend * ringBlend * (3 - 2 * ringBlend);
  return 4.5 + smoothRing * 9.5 + smoothCore * 21.0;
}
const _airTrailRight = new THREE.Vector3();
const _airTrailUp = new THREE.Vector3();
const _airTrailPos = new THREE.Vector3();
const MAT_ROTOR_DISC = new THREE.MeshBasicMaterial({color: "#cbd5e1", transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide,});
const MAT_TAIL_ROTOR_DISC = new THREE.MeshBasicMaterial({color: "#cbd5e1", transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide,});
const MAT_HELI_BLADE = new THREE.MeshStandardMaterial({color: "#0f172a", roughness: 0.42, metalness: 0.55});
const MAT_HELI_NAV_RED = new THREE.MeshBasicMaterial({color: "#ff2e3d"});
const MAT_HELI_NAV_GREEN = new THREE.MeshBasicMaterial({color: "#22e56b"});
const MAT_HELI_STROBE_WHITE = new THREE.MeshBasicMaterial({color: "#ffffff"});
const MAT_HELI_BEACON_RED = new THREE.MeshBasicMaterial({color: "#ef4444"});
const MAT_HELI_POLICE_RED = new THREE.MeshBasicMaterial({color: "#ff2e4c"});
const MAT_HELI_POLICE_BLUE = new THREE.MeshBasicMaterial({color: "#38bdf8"});
const MAT_HELI_HALO_RED = new THREE.MeshBasicMaterial({color: "#ff2e4c", map: softPoolTexture(), transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide});
const MAT_HELI_HALO_BLUE = new THREE.MeshBasicMaterial({color: "#38bdf8", map: softPoolTexture(), transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide});
const MAT_HELI_HALO_GREEN = new THREE.MeshBasicMaterial({color: "#22e56b", map: softPoolTexture(), transparent: true, opacity: 0.58, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide});
const MAT_HELI_HALO_WHITE = new THREE.MeshBasicMaterial({color: "#f8fafc", map: softPoolTexture(), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide});
const MAT_HELI_SEARCHLIGHT = createSoftRayShaderMaterial("#fffbeb", 0.36);
const HELI_ROTOR_DISC_GEO = new THREE.CircleGeometry(1.75, 20);
const HELI_TAIL_ROTOR_DISC_GEO = new THREE.CircleGeometry(0.32, 14);
const HELI_HALO_GEO = new THREE.PlaneGeometry(1, 1);
const HELI_SEARCHLIGHT_GEO = new THREE.CylinderGeometry(0.08, 1.0, 1.0, 20, 1, true);
const HELI_GROUND_POOL_GEO = new THREE.PlaneGeometry(1, 1);
HELI_GROUND_POOL_GEO.rotateX(-Math.PI / 2);
const _heliSourceVec = new THREE.Vector3();
const _heliGroundVec = new THREE.Vector3();
const _heliBeamDir = new THREE.Vector3();
const _heliBeamMid = new THREE.Vector3();
const _heliBeamQuat = new THREE.Quaternion();
const _heliInvQuat = new THREE.Quaternion();
const _heliUpAxis = new THREE.Vector3(0, 1, 0);
const _heliBeamTanHalfAngle = Math.tan(0.145);
export const WANTED_SPOTLIGHT_BEAMS = Array.from({ length: 8 }, () => ({active: false, x: 0, z: 0, radius: 4.5,}));
export function isCoordInSpotlightBeam(x, z, extraMargin = 0.6) {
  for (let i = 0; i < WANTED_SPOTLIGHT_BEAMS.length; i++) {
    const b = WANTED_SPOTLIGHT_BEAMS[i];
    if (!b.active) continue;
    const dx = x - b.x;
    const dz = z - b.z;
    const r = b.radius + extraMargin;
    if (dx * dx + dz * dz <= r * r) {return true;}
  }
  return false;
}
export function StadiumGrandstands({ x = 18.45, z = -0.35, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      {[-1.95, 1.95].map((dz) => (
        <group key={dz} position={[0, 0, dz]}>
          <Block p={[0, 0.25, 0]} s={[4.6, 0.42, 0.65]} c="#e2e8f0" />
          <Block p={[0, 0.56, dz > 0 ? 0.2 : -0.2]} s={[4.6, 0.38, 0.4]} c="#dc2626" />
          <Block p={[0, 0.92, dz > 0 ? 0.34 : -0.34]} s={[4.6, 0.24, 0.18]} c="#cbd5e1" />
        </group>
      ))}
      <group position={[2.65, 0, 0]}>
        <Block p={[0, 0.38, 0]} s={[0.85, 0.68, 3.6]} c="#f1f5f9" />
        <Block p={[0.2, 0.85, 0]} s={[0.55, 0.34, 3.6]} c="#1d4ed8" />
        <Block p={[-0.08, 1.25, 0]} s={[1.0, 0.08, 3.7]} c="#e2e8f0" />
      </group>
      {[[-2.3, -2.1], [2.95, -2.1], [-2.3, 2.1], [2.95, 2.1],].map(([fx, fz], i) => (
        <group key={i} position={[fx, 0, fz]}>
          <Block p={[0, 1.3, 0]} s={[0.1, 2.6, 0.1]} c="#64748b" />
          <Block p={[0, 2.65, 0]} s={[0.42, 0.22, 0.22]} c={isNight ? "#f8fafc" : "#94a3b8"} />
          {isNight && (<mesh geometry={UNIT_BOX_GEO} material={MAT_STADIUM_WHITE} position={[0, 2.65, 0]} scale={[0.46, 0.26, 0.26]} />)}
        </group>
      ))}
      {isNight && (<mesh geometry={HEADLIGHT_POOL_GEO} material={MAT_HEADLIGHT_POOL} position={[0, 0.05, 0]} scale={[3.4, 2.5, 1]} />)}
    </group>
  );
}
export function IndustrialWarehouse({x = 0, z = 0, w = 3.4, d = 2.4, h = 1.75, wall = "#64748b", roof = "#94a3b8", rotY = 0, isNight = false,}) {
  const skyCols = Math.max(4, Math.round((d - 0.24) / 0.30));
  const clerestoryCols = Math.max(6, Math.round((w * 0.88) / 0.30));
  const skylightMat = useMemo(() => windowFacadeMat(`wh_skylight_${skyCols}`, {cols: skyCols, rows: 1, warmBias: 0.4, coolBias: 0.55, litRatio: 0.78, glassHex: "#1e3a5f", seed: 147 + skyCols,}), [skyCols]);
  const clerestoryMat = useMemo(
    () => windowFacadeMat(`wh_clerestory_${clerestoryCols}`, {cols: clerestoryCols, rows: 1, warmBias: 0.45, coolBias: 0.50, litRatio: 0.82, glassHex: "#1e293b", seed: 163 + clerestoryCols,}),
    [clerestoryCols]
  );
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, h / 2 + 0.04, 0]} s={[w, h, d]} c={wall} />
      <mesh geometry={UNIT_BOX_GEO} material={clerestoryMat} position={[0, h - 0.32, 0]} scale={[w + 0.04, 0.28, d + 0.04]} />
      {[-w * 0.28, 0, w * 0.28].map((rx, i) => (
        <group key={i} position={[rx, h + 0.2, 0]}>
          <Block p={[0, 0, 0]} s={[w * 0.26, 0.3, d - 0.14]} c={roof} />
          <mesh geometry={UNIT_BOX_GEO} material={skylightMat} position={[w * 0.12, 0.02, 0]} scale={[0.04, 0.26, d - 0.24]} />
        </group>
      ))}
      <Block p={[-w * 0.2, 0.48, d / 2 + 0.03]} s={[0.9, 0.85, 0.04]} c="#1e293b" />
      <Block p={[w * 0.2, 0.48, d / 2 + 0.03]} s={[0.9, 0.85, 0.04]} c="#1e293b" />
      <Block p={[0, 0.96, d / 2 + 0.03]} s={[w * 0.85, 0.09, 0.04]} c="#eab308" />
      <Block p={[-w * 0.36, h + 0.72, -d * 0.28]} s={[0.24, 1.3, 0.24]} c="#334155" />
      <Block p={[-w * 0.36, h + 1.36, -d * 0.28]} s={[0.28, 0.12, 0.28]} c="#dc2626" />
      <mesh geometry={UNIT_BOX_GEO} material={MAT_BEACON_RED} position={[-w * 0.36, h + 1.48, -d * 0.28]} scale={[0.16, 0.16, 0.16]} />
      {isNight && (
        <>
          <mesh geometry={UNIT_BOX_GEO} material={MAT_HEADLIGHT_GLOW} position={[0, 1.08, d / 2 + 0.08]} scale={[w * 0.7, 0.08, 0.08]} />
          <mesh geometry={HEADLIGHT_POOL_GEO} material={MAT_HEADLIGHT_POOL} position={[0, 0.05, d / 2 + 0.65]} scale={[w * 0.75, 1.1, 1]} />
        </>
      )}
      <Block p={[w * 0.35, 0.24, d / 2 + 0.28]} s={[0.45, 0.4, 0.36]} c="#b45309" />
      <Block p={[-w * 0.38, 0.24, d / 2 + 0.28]} s={[0.45, 0.4, 0.36]} c="#2563eb" />
    </group>
  );
}
const HERO_SHADOW_GEO = new THREE.PlaneGeometry(1, 1);
HERO_SHADOW_GEO.rotateX(-Math.PI / 2);
const MAT_HERO_SOFT_SHADOW = new THREE.MeshBasicMaterial({map: softPoolTexture("#000000"), transparent: true, opacity: 0.44, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,});
export function ExecutiveVillaCompound({x = 0, z = 0, rotY = 0, isNight = false, variant, hasPool,}) {
  const seed = Math.abs(Math.round(x * 13 + z * 29));
  const styleIdx = variant !== undefined ? variant % 3 : seed % 3;
  const showPool = hasPool !== undefined ? hasPool : seed % 5 !== 4;
  const villaWinMat = useMemo(() => windowFacadeMat("exec_villa_win", {cols: 6, rows: 1, warmBias: 0.88, coolBias: 0.08, litRatio: 0.92, glassHex: "#0f172a", seed: 419,}), []);
  const cubeWinMat = useMemo(() => windowFacadeMat("exec_cube_win", {cols: 5, rows: 1, warmBias: 0.85, coolBias: 0.10, litRatio: 0.90, glassHex: "#1e293b", seed: 431,}), []);
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <mesh geometry={HERO_SHADOW_GEO} material={MAT_HERO_SOFT_SHADOW} position={[0.16, 0.025, 0.16]} scale={[4.4, 1, 3.5]} />
      <Block p={[0, 0.04, 0]} s={[3.7, 0.08, 2.9]} c="#e7e5e4" />
      <Block p={[-0.25, 0.085, 0.18]} s={[2.9, 0.02, 2.25]} c="#15803d" />
      <Block p={[0, 0.22, -1.38]} s={[3.55, 0.28, 0.12]} c="#14532d" />
      <Block p={[-1.76, 0.22, 0]} s={[0.12, 0.28, 2.75]} c="#14532d" />
      <Block p={[1.76, 0.22, 0]} s={[0.12, 0.28, 2.75]} c="#14532d" />
      {styleIdx === 0 && (
        <>
          <Block p={[-0.48, 0.44, -0.38]} s={[2.25, 0.72, 1.48]} c="#d6cfc2" />
          <mesh geometry={UNIT_BOX_GEO} material={villaWinMat} position={[-0.48, 0.46, -0.38]} scale={[2.29, 0.30, 1.52]} />
          <Block p={[0.18, 1.08, -0.26]} s={[1.85, 0.66, 1.58]} c="#c9c0b0" />
          <Block p={[0.18, 1.08, 0.54]} s={[1.78, 0.58, 0.06]} c="#78350f" />
          <Block p={[0.18, 1.44, -0.26]} s={[2.02, 0.09, 1.74]} c="#a89e8e" />
          <mesh geometry={UNIT_BOX_GEO} material={cubeWinMat} position={[0.18, 1.08, -0.26]} scale={[1.89, 0.30, 1.62]} />
        </>
      )}
      {styleIdx === 1 && (
        <>
          <Block p={[-0.35, 0.46, -0.35]} s={[2.45, 0.76, 1.45]} c="#fef3c7" />
          <Block p={[-0.35, 0.90, -0.35]} s={[2.62, 0.14, 1.62]} c="#c2410c" />
          <Block p={[-0.35, 1.01, -0.35]} s={[2.12, 0.12, 1.24]} c="#9a3412" />
          <mesh geometry={UNIT_BOX_GEO} material={villaWinMat} position={[-0.35, 0.48, -0.35]} scale={[2.49, 0.28, 1.49]} />
          <Block p={[0.58, 0.88, -0.28]} s={[1.28, 1.42, 1.32]} c="#fffbeb" />
          <Block p={[0.58, 1.65, -0.28]} s={[1.44, 0.16, 1.48]} c="#c2410c" />
          <Block p={[0.58, 1.78, -0.28]} s={[1.05, 0.14, 1.08]} c="#9a3412" />
          <mesh geometry={UNIT_BOX_GEO} material={cubeWinMat} position={[0.58, 1.16, -0.28]} scale={[1.32, 0.28, 1.36]} />
          {[-0.95, -0.55, -0.15].map((px, pi) => (<Block key={pi} p={[px, 0.38, 0.42]} s={[0.12, 0.60, 0.12]} c="#f5f5f4" />))}
        </>
      )}
      {styleIdx === 2 && (
        <>
          <Block p={[-0.55, 0.42, -0.32]} s={[1.95, 0.68, 1.52]} c="#f8fafc" />
          <Block p={[0.52, 0.52, -0.36]} s={[1.55, 0.88, 1.44]} c="#e2e8f0" />
          <mesh geometry={UNIT_BOX_GEO} material={villaWinMat} position={[-0.55, 0.44, -0.32]} scale={[1.99, 0.28, 1.56]} />
          <mesh geometry={UNIT_BOX_GEO} material={cubeWinMat} position={[0.52, 0.56, -0.36]} scale={[1.59, 0.32, 1.48]} />
          <Block p={[0.02, 1.16, -0.34]} s={[2.35, 0.54, 1.28]} c="#1e293b" />
          <mesh geometry={UNIT_BOX_GEO} material={cubeWinMat} position={[0.02, 1.16, -0.34]} scale={[2.39, 0.28, 1.32]} />
          <Block p={[0.02, 1.47, -0.30]} s={[2.68, 0.08, 1.58]} c="#f8fafc" />
        </>
      )}
      {showPool ? (
        <>
          <Block p={[0.52, 0.11, 0.68]} s={[2.05, 0.10, 1.08]} c="#d6d3d1" />
          <Block p={[0.62, 0.15, 0.72]} s={[1.52, 0.09, 0.78]} c="#f8fafc" />
          <Block p={[0.62, 0.185, 0.72]} s={[1.36, 0.05, 0.62]} c="#0284c7" e={isNight ? "#f8fafc" : undefined} ei={isNight ? 0.45 : 0} />
          <Block p={[-0.18, 0.17, 0.72]} s={[0.42, 0.11, 0.42]} c="#f8fafc" />
          <Block p={[-0.18, 0.21, 0.72]} s={[0.32, 0.05, 0.32]} c="#0284c7" e={isNight ? "#fef3c7" : undefined} ei={isNight ? 0.50 : 0} />
          <Block p={[-0.68, 0.18, 0.60]} s={[0.24, 0.06, 0.44]} c="#f8fafc" />
          <Block p={[-0.68, 0.18, 0.92]} s={[0.24, 0.06, 0.44]} c="#f8fafc" />
          <Block p={[-1.18, 0.36, 0.74]} s={[0.58, 0.52, 0.64]} c="#78350f" />
          <Block p={[-1.18, 0.64, 0.74]} s={[0.68, 0.06, 0.74]} c="#fafaf9" />
        </>
      ) : (
        <>
          <Block p={[0.38, 0.10, 0.68]} s={[1.95, 0.06, 1.05]} c="#a8a29e" />
          <Block p={[0.38, 0.18, 0.68]} s={[0.58, 0.14, 0.58]} c="#f5f5f4" />
          <Block p={[0.38, 0.24, 0.68]} s={[0.44, 0.06, 0.44]} c="#0284c7" e={isNight ? "#fef3c7" : undefined} ei={isNight ? 0.55 : 0} />
          <Block p={[0.38, 0.36, 0.68]} s={[0.16, 0.24, 0.16]} c="#e7e5e4" />
        </>
      )}
      <Block p={[-1.45, 0.34, 1.05]} s={[0.48, 0.52, 0.48]} c="#1e293b" />
      <Block p={[-1.45, 0.62, 1.05]} s={[0.56, 0.06, 0.56]} c="#fbbf24" />
      <Block p={[-1.45, 0.62, -0.95]} s={[0.14, 1.12, 0.14]} c="#78350f" />
      <Block p={[-1.45, 1.22, -0.95]} s={[0.72, 0.22, 0.72]} c="#15803d" />
      <Block p={[1.45, 0.68, -0.95]} s={[0.14, 1.24, 0.14]} c="#78350f" />
      <Block p={[1.45, 1.34, -0.95]} s={[0.76, 0.22, 0.76]} c="#166534" />
    </group>
  );
}
export function ExecutiveHelipadTower({x = 0, z = 0, h = 8.4, w: rawW = 2.8, d: rawD = 2.3, rotY = 0, isNight = false,}) {
  const w = rawW * 1.34;
  const d = rawD * 1.34;
  const floors = Math.max(5, Math.floor((h - 1.1) / 0.56));
  const winCols = Math.max(4, Math.min(6, Math.round(w / 0.52)));
  const execWinMat = useMemo(() => windowFacadeMat(`exec_tower_${winCols}`, {cols: winCols, rows: 1, warmBias: 0.72, coolBias: 0.22, litRatio: 0.54, glassHex: "#0f172a", seed: 521 + winCols,}), [winCols]);
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <mesh geometry={HERO_SHADOW_GEO} material={MAT_HERO_SOFT_SHADOW} position={[0.26, 0.025, 0.26]} scale={[w + 1.45, 1, d + 1.45]} />
      <Block p={[0, 0.44, 0]} s={[w + 0.42, 0.80, d + 0.42]} c="#1e293b" />
      <Block p={[0, 0.86, 0]} s={[w + 0.48, 0.06, d + 0.48]} c="#fbbf24" />
      <Block p={[0, 0.91, 0]} s={[w + 0.32, 0.05, d + 0.32]} c="#16a34a" />
      <Block p={[0, 0.88 + (h - 0.88) / 2, 0]} s={[w, h - 0.88, d]} c="#0f172a" />
      {[-w * 0.5, w * 0.5].map((fx) => [-d * 0.5, d * 0.5].map((fz) => (<Block key={`${fx}_${fz}`} p={[fx, h * 0.52, fz]} s={[0.08, h - 0.6, 0.08]} c="#d97706" />)))}
      {Array.from({ length: floors }).map((_, fl) => {
        const yPos = 1.18 + fl * 0.56;
        const isSkyGarden = fl === Math.floor(floors * 0.55);
        return (
          <group key={fl}>
            <mesh geometry={UNIT_BOX_GEO} material={execWinMat} position={[0, yPos, 0]} scale={[w * 0.80, 0.32, d + 0.032]} />
            <mesh geometry={UNIT_BOX_GEO} material={execWinMat} position={[0, yPos, 0]} scale={[w + 0.032, 0.32, d * 0.80]} />
            {isSkyGarden && (<> <Block p={[0, yPos - 0.18, 0]} s={[w + 0.28, 0.08, d + 0.28]} c="#d97706" /> <Block p={[0, yPos - 0.12, 0]} s={[w + 0.22, 0.05, d + 0.22]} c="#15803d" /> </>)}
          </group>
        );
      })}
      <Block p={[0, h + 0.10, 0]} s={[w + 0.20, 0.16, d + 0.20]} c="#fbbf24" />
      <Block p={[0, h + 0.32, 0]} s={[w * 0.72, 0.32, d * 0.72]} c="#1e293b" />
      <Block p={[0, h + 0.52, 0]} s={[1.65, 0.08, 1.65]} c="#334155" />
      <Block p={[0, h + 0.568, 0]} s={[1.38, 0.02, 1.38]} c="#0f172a" />
      <Block p={[-0.24, h + 0.585, 0]} s={[0.10, 0.015, 0.62]} c="#facc15" />
      <Block p={[0.24, h + 0.585, 0]} s={[0.10, 0.015, 0.62]} c="#facc15" />
      <Block p={[0, h + 0.585, 0]} s={[0.48, 0.015, 0.10]} c="#facc15" />
      {[[-0.72, -0.72], [0.72, -0.72], [-0.72, 0.72], [0.72, 0.72],].map(([hx, hz], hi) => (<mesh key={hi} geometry={UNIT_BOX_GEO} material={hi % 2 === 0 ? MAT_NEON_GREEN : MAT_WINDOW_WARM} position={[hx, h + 0.60, hz]} scale={[0.10, 0.08, 0.10]} />))}
    </group>
  );
}
export function CanopyTree({ x = 0, z = 0, position, scale = 1, tint = "#bef264" }) {
  const pos = Array.isArray(position) ? position : [x, 0, z];
  const variant = Math.abs(Math.round(pos[0] * 7 + pos[2] * 13)) % 3;
  const rotY = ((pos[0] * 0.37 + pos[2] * 0.53) % (Math.PI * 2));
  return (
    <Suspense fallback={null}>
      <FractalTreeMesh
        position={pos}
        scale={scale * 0.86}
        variant={variant}
        rotationY={rotY}
        tint={tint}
      />
    </Suspense>
  );
}
export function AnimatedHelicopter({
  isNight = false,
  heat = 0,
  wantedStars = 0,
  trailingLights,
  spotlightActive = false,
  beamIndex = -1,
  reducedMotion = false,
  onTapChopper,
  radiusX = 28,
  radiusZ = 19,
  altitude = 26.8,
  clearance = 4.2,
  speed = 0.14,
  phase = 0,
  centerX = 0,
  centerZ = 0,
  bodyColor = "#1e293b",
}) {
  const hasHeat = Boolean(
    trailingLights !== undefined ? trailingLights : (spotlightActive || heat >= 10 || wantedStars >= 1)
  );
  const showSpotlight = Boolean(spotlightActive && hasHeat);
  const heliRef = useRef();
  const rotorRef = useRef();
  const tailRotorRef = useRef();
  const strobeRef = useRef();
  const strobeHaloRef = useRef();
  const redBarRef = useRef();
  const blueBarRef = useRef();
  const redHaloRef = useRef();
  const blueHaloRef = useRef();
  const gimbalRef = useRef();
  const beamMeshRef = useRef();
  const groundPoolRef = useRef();
  const groundLightRef = useRef();
  const curAltRef = useRef(altitude);
  const hasHeatRef = useRef(hasHeat);
  useEffect(() => { hasHeatRef.current = hasHeat; }, [hasHeat]);
  const heliTrails = useMemo(() => {
    const portTrail = new WorldAirTrail({
      maxPoints: 24,
      baseWidth: 0.14,
      expandFactor: 1.9,
      minStepDist: 0.38,
      maxAge: 1.45,
      teleportDist: 18,
      color: "#ff2e4c",
      opacity: isNight ? 0.72 : 0.44,
      additive: true,
      renderOrder: 8,
    });
    const stbdTrail = new WorldAirTrail({
      maxPoints: 24,
      baseWidth: 0.14,
      expandFactor: 1.9,
      minStepDist: 0.38,
      maxAge: 1.45,
      teleportDist: 18,
      color: "#38bdf8",
      opacity: isNight ? 0.72 : 0.44,
      additive: true,
      renderOrder: 8,
    });
    return [portTrail, stbdTrail];
  }, []);
  useEffect(() => {
    const op = isNight ? 0.72 : 0.44;
    heliTrails[0].setColorAndOpacity("#ff2e4c", op);
    heliTrails[1].setColorAndOpacity("#38bdf8", op);
  }, [isNight, heliTrails]);
  const heliPoolMat = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: "#fef08a",
      map: softPoolTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }, []);
  useEffect(() => {
    return () => {
      heliPoolMat.dispose();
      heliTrails[0].dispose();
      heliTrails[1].dispose();
    };
  }, [heliPoolMat, heliTrails]);
  useFrame(({ clock, camera }, delta) => {
    const g = heliRef.current;
    if (!g) return;
    const dt = Math.min(0.08, delta || 0.016);
    const elapsed = clock.elapsedTime;
    const t = elapsed * speed + phase;
    const cx = centerX + Math.sin(t) * radiusX;
    const cz = centerZ + Math.cos(t * 0.85) * radiusZ;
    const dx = Math.cos(t) * radiusX * speed;
    const dz = -Math.sin(t * 0.85) * radiusZ * speed * 0.85;
    const ddx = -Math.sin(t) * radiusX * speed * speed;
    const ddz = -Math.cos(t * 0.85) * radiusZ * speed * speed * 0.7225;
    const terrainFloor = getObuasiTerrainHeight(cx, cz) + 12.0;
    const skylineFloor = getUrbanSkylineFloorY(cx, cz) + clearance;
    const desiredAlt = Math.max(altitude, skylineFloor, terrainFloor) + Math.sin(elapsed * 1.4 + phase) * 0.32;
    const prevAlt = curAltRef.current;
    curAltRef.current = THREE.MathUtils.damp(curAltRef.current, desiredAlt, 1.8, dt);
    const climbRate = (curAltRef.current - prevAlt) / Math.max(0.008, dt);
    const spdSq = dx * dx + dz * dz + 1e-6;
    const curvature = (dx * ddz - dz * ddx) / Math.pow(spdSq, 1.5);
    const bankRoll = THREE.MathUtils.clamp(curvature * 7.5, -0.22, 0.22);
    const cruisePitch = THREE.MathUtils.clamp(-0.095 + climbRate * 0.025, -0.16, 0.08);
    const headingYaw = Math.atan2(-dz, dx);
    g.position.set(cx, curAltRef.current, cz);
    g.rotation.order = "YXZ";
    g.rotation.y = headingYaw;
    g.rotation.z = cruisePitch;
    g.rotation.x = -bankRoll;
    g.updateMatrixWorld(false);
    _heliInvQuat.copy(g.quaternion).invert().multiply(camera.quaternion);
    if (rotorRef.current) { rotorRef.current.rotation.y += dt * 30.0; }
    if (tailRotorRef.current) { tailRotorRef.current.rotation.z += dt * 42.0; }
    // Double-flash white FAA anti-collision strobe on tail fin
    const strobeCycle = (elapsed * 1.25 + phase * 0.19) % 1;
    const strobeOn = reducedMotion ? true : (strobeCycle < 0.08 || (strobeCycle > 0.14 && strobeCycle < 0.21));
    if (strobeRef.current) { strobeRef.current.visible = strobeOn; }
    if (strobeHaloRef.current) {
      strobeHaloRef.current.visible = strobeOn;
      strobeHaloRef.current.quaternion.copy(_heliInvQuat);
    }
    // Heat-gated alternating red/blue police strobes + halos
    const heatOn = hasHeatRef.current;
    const policeRedOn = reducedMotion ? true : Math.floor(elapsed * 8.0 + phase) % 2 === 0;
    if (redBarRef.current) redBarRef.current.visible = heatOn && policeRedOn;
    if (blueBarRef.current) blueBarRef.current.visible = heatOn && !policeRedOn;
    if (redHaloRef.current) {
      redHaloRef.current.visible = heatOn && policeRedOn;
      redHaloRef.current.quaternion.copy(_heliInvQuat);
    }
    if (blueHaloRef.current) {
      blueHaloRef.current.visible = heatOn && !policeRedOn;
      blueHaloRef.current.quaternion.copy(_heliInvQuat);
    }
    // STRICT HEAT RULE: trailing lights ONLY emit while heat is active
    if (!heatOn) {
      heliTrails[0].reset();
      heliTrails[1].reset();
    } else {
      const pulseR = policeRedOn ? 1.0 : 0.42;
      const pulseB = policeRedOn ? 0.42 : 1.0;
      const baseOp = isNight ? 0.72 : 0.44;
      heliTrails[0].setColorAndOpacity("#ff2e4c", baseOp * pulseR);
      heliTrails[1].setColorAndOpacity("#38bdf8", baseOp * pulseB);
      _airTrailRight.set(0, 0, 1).applyQuaternion(g.quaternion);
      _airTrailUp.set(0, 1, 0).applyQuaternion(g.quaternion);
      // Emit directly from port (-Z) and starboard (+Z) tail stabilizer light tips
      _airTrailPos.set(-1.72, 0.36, -0.44).applyQuaternion(g.quaternion).add(g.position);
      heliTrails[0].update(true, _airTrailPos.x, _airTrailPos.y, _airTrailPos.z, _airTrailRight.x, _airTrailRight.y, _airTrailRight.z, _airTrailUp.x, _airTrailUp.y, _airTrailUp.z, elapsed);
      _airTrailPos.set(-1.72, 0.36, 0.44).applyQuaternion(g.quaternion).add(g.position);
      heliTrails[1].update(true, _airTrailPos.x, _airTrailPos.y, _airTrailPos.z, _airTrailRight.x, _airTrailRight.y, _airTrailRight.z, _airTrailUp.x, _airTrailUp.y, _airTrailUp.z, elapsed);
    }
    if (showSpotlight) {
      const fwdX = Math.cos(headingYaw);
      const fwdZ = -Math.sin(headingYaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;
      // Compute true world-space gimbal position accounting for pitch and bank
      _heliSourceVec.set(0.76, -0.32, 0).applyQuaternion(g.quaternion).add(g.position);
      const sx = _heliSourceVec.x;
      const sy = _heliSourceVec.y;
      const sz = _heliSourceVec.z;
      const sweepRate = reducedMotion ? 0.42 : 1.35;
      const leadRate = reducedMotion ? 0.28 : 0.75;
      const leadDist = 8.5 + Math.sin(elapsed * leadRate + phase) * 3.2;
      const lateralSweep = Math.sin(elapsed * sweepRate + phase * 1.7) * 7.2;
      const gx = cx + fwdX * leadDist + rightX * lateralSweep;
      const gz = cz + fwdZ * leadDist + rightZ * lateralSweep;
      const groundY = getObuasiTerrainHeight(gx, gz) + 0.28;
      _heliGroundVec.set(gx, groundY, gz);
      _heliBeamDir.subVectors(_heliSourceVec, _heliGroundVec);
      const beamLen = Math.max(1.0, _heliBeamDir.length());
      const vertHeight = Math.max(1.0, sy - groundY);
      const cosTheta = THREE.MathUtils.clamp(vertHeight / beamLen, 0.35, 1.0);
      const secTheta = 1.0 / cosTheta;
      const spotRadius = Math.max(2.2, beamLen * _heliBeamTanHalfAngle);
      if (beamIndex >= 0 && beamIndex < WANTED_SPOTLIGHT_BEAMS.length) {
        const b = WANTED_SPOTLIGHT_BEAMS[beamIndex];
        b.active = true;
        b.x = gx;
        b.z = gz;
        b.radius = spotRadius * 1.45;
      }
      _heliBeamDir.divideScalar(beamLen);
      _heliBeamMid.addVectors(_heliSourceVec, _heliGroundVec).multiplyScalar(0.5);
      _heliBeamQuat.setFromUnitVectors(_heliUpAxis, _heliBeamDir);
      if (beamMeshRef.current) {
        beamMeshRef.current.position.copy(_heliBeamMid);
        beamMeshRef.current.quaternion.copy(_heliBeamQuat);
        beamMeshRef.current.scale.set(spotRadius, beamLen, spotRadius);
      }
      if (groundPoolRef.current) {
        const horizAzimuth = Math.atan2(gx - sx, gz - sz);
        groundPoolRef.current.position.set(gx, groundY, gz);
        groundPoolRef.current.rotation.y = horizAzimuth;
        const minorDiam = spotRadius * 2.15;
        const majorDiam = minorDiam * Math.min(2.35, secTheta);
        groundPoolRef.current.scale.set(minorDiam, 1, majorDiam);
        const normDist = 25.0 / Math.max(12.0, beamLen);
        const illuminance = THREE.MathUtils.clamp(normDist * normDist * cosTheta * (isNight ? 0.92 : 0.62), 0.32, 0.92);
        heliPoolMat.opacity = illuminance;
      }
      if (groundLightRef.current) {
        groundLightRef.current.position.set(gx, groundY + 3.2, gz);
        const normDist = 25.0 / Math.max(12.0, beamLen);
        groundLightRef.current.intensity = THREE.MathUtils.clamp(3.6 * normDist * normDist * cosTheta, 1.1, 4.2);
      }
      if (gimbalRef.current) { gimbalRef.current.lookAt(_heliGroundVec); }
    } else if (beamIndex >= 0 && beamIndex < WANTED_SPOTLIGHT_BEAMS.length) {
      WANTED_SPOTLIGHT_BEAMS[beamIndex].active = false;
    }
  });
  useEffect(() => {
    return () => {
      if (beamIndex >= 0 && beamIndex < WANTED_SPOTLIGHT_BEAMS.length) {
        WANTED_SPOTLIGHT_BEAMS[beamIndex].active = false;
      }
    };
  }, [beamIndex]);
  const perf = useMapPerfProfile();
  const allowPointLight = !perf.isMobile && !perf.isLowSpec && perf.maxPointLights > 0;
  return (
    <group>
      <group ref={heliRef} position={[centerX, altitude, centerZ]} onClick={(e) => {if ((e.delta || 0) > 14) return; if (onTapChopper) {e.stopPropagation(); onTapChopper();}}} >
        <PolyforkModel
          id={POLYFORK_MODELS.helicopter}
          position={[0, -0.42, 0]}
          fitLength={3.45}
          rotation={[0, Math.PI / 2, 0]}
          tint={bodyColor}
          nightGlow={isNight ? 0.16 : 0}
          fallback={<> <Block p={[0, 0, 0]} s={[1.65, 0.56, 0.72]} c={bodyColor} /> <Block p={[-1.25, 0.12, 0]} s={[1.38, 0.18, 0.18]} c="#334155" /> </>}
        />
        {/* Crossed spinning tail rotor + blur disc */}
        <group ref={tailRotorRef} position={[-1.68, 0.32, 0.14]}>
          <mesh material={MAT_HELI_BLADE}><boxGeometry args={[0.05, 0.58, 0.04]} /></mesh>
          <mesh material={MAT_HELI_BLADE}><boxGeometry args={[0.58, 0.05, 0.04]} /></mesh>
          <mesh geometry={HELI_TAIL_ROTOR_DISC_GEO} material={MAT_TAIL_ROTOR_DISC} raycast={() => null} />
        </group>
        {/* Spinning main rotor blades + blur disc seated on mast */}
        <group ref={rotorRef} position={[0.08, 0.72, 0]}>
          <mesh material={MAT_HELI_BLADE}><boxGeometry args={[3.45, 0.04, 0.16]} /></mesh>
          <mesh material={MAT_HELI_BLADE}><boxGeometry args={[0.16, 0.04, 3.45]} /></mesh>
          <mesh geometry={HELI_ROTOR_DISC_GEO} material={MAT_ROTOR_DISC} position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null} />
        </group>
        {/* Tail horizontal stabilizer endplate light tips (matching trail emitters) */}
        <Block p={[-1.72, 0.34, 0]} s={[0.18, 0.05, 0.90]} c="#334155" />
        <mesh geometry={UNIT_BOX_GEO} material={MAT_HELI_POLICE_RED} position={[-1.72, 0.36, -0.44]} scale={[0.09, 0.09, 0.09]} visible={hasHeat} />
        <mesh geometry={UNIT_BOX_GEO} material={MAT_HELI_POLICE_BLUE} position={[-1.72, 0.36, 0.44]} scale={[0.09, 0.09, 0.09]} visible={hasHeat} />
        {/* Under-nose tracking searchlight gimbal */}
        <group ref={gimbalRef} position={[0.76, -0.32, 0]}>
          <Block p={[0, 0, 0]} s={[0.20, 0.18, 0.20]} c="#0f172a" />
          <Block p={[0, 0, 0.11]} s={[0.14, 0.14, 0.04]} c={showSpotlight ? "#fef08a" : "#64748b"} e={showSpotlight ? "#fef08a" : undefined} ei={showSpotlight ? 2.8 : 0} />
        </group>
        {/* White double-flash tail anti-collision strobe + additive halo */}
        <mesh ref={strobeRef} geometry={UNIT_BOX_GEO} material={MAT_HELI_STROBE_WHITE} position={[-1.82, 0.62, 0]} scale={[0.12, 0.12, 0.12]} />
        <mesh ref={strobeHaloRef} geometry={HELI_HALO_GEO} material={MAT_HELI_HALO_WHITE} position={[-1.82, 0.62, 0]} scale={[1.15, 1.15, 1]} raycast={() => null} />
        {/* Roof-mounted heat-gated police red/blue lightbar strobes + halos */}
        <mesh ref={redBarRef} geometry={UNIT_BOX_GEO} material={MAT_HELI_POLICE_RED} position={[-0.36, 0.52, -0.26]} scale={[0.20, 0.11, 0.22]} visible={false} />
        <mesh ref={blueBarRef} geometry={UNIT_BOX_GEO} material={MAT_HELI_POLICE_BLUE} position={[-0.36, 0.52, 0.26]} scale={[0.20, 0.11, 0.22]} visible={false} />
        <mesh ref={redHaloRef} geometry={HELI_HALO_GEO} material={MAT_HELI_HALO_RED} position={[-0.36, 0.52, -0.26]} scale={[1.65, 1.65, 1]} visible={false} raycast={() => null} />
        <mesh ref={blueHaloRef} geometry={HELI_HALO_GEO} material={MAT_HELI_HALO_BLUE} position={[-0.36, 0.52, 0.26]} scale={[1.65, 1.65, 1]} visible={false} raycast={() => null} />
        {/* True-color FAA navigation lights: Port (-Z) Red, Starboard (+Z) Green */}
        <group visible={isNight || showSpotlight || hasHeat}>
          <mesh geometry={UNIT_BOX_GEO} material={MAT_HELI_NAV_RED} position={[0.18, -0.04, -0.46]} scale={[0.11, 0.11, 0.11]} />
          <mesh geometry={UNIT_BOX_GEO} material={MAT_HELI_NAV_GREEN} position={[0.18, -0.04, 0.46]} scale={[0.11, 0.11, 0.11]} />
          <mesh geometry={UNIT_BOX_GEO} material={MAT_HELI_BEACON_RED} position={[0.0, -0.34, 0.0]} scale={[0.10, 0.10, 0.10]} />
          <mesh geometry={HELI_HALO_GEO} material={MAT_HELI_HALO_RED} position={[0.18, -0.04, -0.46]} scale={[0.72, 0.72, 1]} raycast={() => null} />
          <mesh geometry={HELI_HALO_GEO} material={MAT_HELI_HALO_GREEN} position={[0.18, -0.04, 0.46]} scale={[0.72, 0.72, 1]} raycast={() => null} />
        </group>
      </group>
      {showSpotlight && (
        <group>
          <mesh ref={beamMeshRef} geometry={HELI_SEARCHLIGHT_GEO} material={MAT_HELI_SEARCHLIGHT} frustumCulled={false} raycast={() => null} />
          <mesh ref={groundPoolRef} geometry={HELI_GROUND_POOL_GEO} material={heliPoolMat} position={[centerX, 0.085, centerZ]} frustumCulled={false} raycast={() => null} />
          {allowPointLight && (<pointLight ref={groundLightRef} position={[centerX, 3.2, centerZ]} color="#fef08a" intensity={2.4} distance={18} decay={2} />)}
        </group>
      )}
      <primitive object={heliTrails[0].mesh} />
      <primitive object={heliTrails[1].mesh} />
    </group>
  );
}
export function getThamesRiverZ(x) {return 16.3 + Math.sin(x * 0.082) * 0.22 + Math.cos(x * 0.16) * 0.08;}
export function getThamesRiverSlope(x) {return Math.cos(x * 0.082) * 0.082 * 0.22 - Math.sin(x * 0.16) * 0.16 * 0.08;}
export function getVoltaRiverX(z) {return -43.5 + Math.sin(z * 0.068) * 0.26 + Math.cos(z * 0.14) * 0.09;}
export function getVoltaRiverSlope(z) {return Math.cos(z * 0.068) * 0.068 * 0.26 - Math.sin(z * 0.14) * 0.14 * 0.09;}
const CHASE_WAYPOINTS = [[-19.2, 2.8], [22.0, 2.8], [22.0, -12.6], [-19.2, -12.6], [-19.2, 22.8], [4.6, 22.8], [4.6, 9.8], [35.0, 9.8], [35.0, -16.8], [-35.0, -16.8], [-35.0, 2.8], [-19.2, 2.8],];
export const PoliceChaseSimulation = memo(function PoliceChaseSimulation({
  active = true,
  chaseStateRef,
  isNight = false,
  phaseOffset = 0,
  speedMult = 1.0,
  reducedMotion = false,
  waypoints,
  activeGlowTag = null,
  onTapChase,
}) {
  const getawayRef = useRef();
  const cop1Ref = useRef();
  const cop2Ref = useRef();
  const strobeRed1Ref = useRef();
  const strobeBlue1Ref = useRef();
  const strobeRed2Ref = useRef();
  const strobeBlue2Ref = useRef();
  const cop1LightRef = useRef();
  const cop2LightRef = useRef();
  const pts = waypoints || CHASE_WAYPOINTS;
  const loopData = useMemo(() => {
    const segs = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 0.001) continue;
      const angle = Math.atan2(-(z1 - z0), x1 - x0);
      const rx = -(z1 - z0) / len;
      const rz = (x1 - x0) / len;
      segs.push({ x0, z0, x1, z1, len, start: total, angle, rx, rz });
      total += len;
    }
    return { segs, total };
  }, [pts]);
  const sampleChasePos = (dist) => {
    const d = ((dist % loopData.total) + loopData.total) % loopData.total;
    const laneOffset = 1.15;
    for (let i = 0; i < loopData.segs.length; i++) {
      const s = loopData.segs[i];
      if (d <= s.start + s.len || i === loopData.segs.length - 1) {const u = Math.max(0, Math.min(1, (d - s.start) / s.len)); return {x: s.x0 + (s.x1 - s.x0) * u + s.rx * laneOffset, z: s.z0 + (s.z1 - s.z0) * u + s.rz * laneOffset, angle: s.angle,};}
    }
    return { x: 0, z: 2.8, angle: 0 };
  };
  useFrame(({ clock }) => {
    if (!active) return;
    const t = clock.elapsedTime;
    const speed = 7.8 * speedMult;
    const headDist = t * speed + phaseOffset;
    const pGetaway = sampleChasePos(headDist);
    const pCop1 = sampleChasePos(headDist - 2.4);
    const pCop2 = sampleChasePos(headDist - 4.7);
    if (chaseStateRef) {chaseStateRef.current = { x: pGetaway.x, z: pGetaway.z };}
    if (getawayRef.current) {
      const roadY = getObuasiTerrainHeight(pGetaway.x, pGetaway.z);
      const yAhead = getObuasiTerrainHeight(pGetaway.x + Math.cos(pGetaway.angle) * 0.9, pGetaway.z - Math.sin(pGetaway.angle) * 0.9);
      const pitch = Math.atan((yAhead - roadY) / 0.9);
      getawayRef.current.position.set(pGetaway.x, 0.24 + roadY, pGetaway.z);
      getawayRef.current.rotation.set(0, pGetaway.angle + (reducedMotion ? 0 : Math.sin(t * 9.0) * 0.04), pitch, "YXZ");
    }
    if (cop1Ref.current) {
      const roadY = getObuasiTerrainHeight(pCop1.x, pCop1.z);
      const yAhead = getObuasiTerrainHeight(pCop1.x + Math.cos(pCop1.angle) * 0.9, pCop1.z - Math.sin(pCop1.angle) * 0.9);
      const pitch = Math.atan((yAhead - roadY) / 0.9);
      cop1Ref.current.position.set(pCop1.x, 0.24 + roadY, pCop1.z);
      cop1Ref.current.rotation.set(0, pCop1.angle, pitch, "YXZ");
    }
    if (cop2Ref.current) {
      const roadY = getObuasiTerrainHeight(pCop2.x, pCop2.z);
      const yAhead = getObuasiTerrainHeight(pCop2.x + Math.cos(pCop2.angle) * 0.9, pCop2.z - Math.sin(pCop2.angle) * 0.9);
      const pitch = Math.atan((yAhead - roadY) / 0.9);
      cop2Ref.current.position.set(pCop2.x, 0.24 + roadY, pCop2.z);
      cop2Ref.current.rotation.set(0, pCop2.angle, pitch, "YXZ");
    }
    if (reducedMotion) {
      if (strobeRed1Ref.current) strobeRed1Ref.current.visible = true;
      if (strobeBlue1Ref.current) strobeBlue1Ref.current.visible = false;
      if (strobeRed2Ref.current) strobeRed2Ref.current.visible = false;
      if (strobeBlue2Ref.current) strobeBlue2Ref.current.visible = true;
      if (cop1LightRef.current) cop1LightRef.current.color.setHex(0xef4444);
      if (cop2LightRef.current) cop2LightRef.current.color.setHex(0x3b82f6);
    } else {
      const flash = Math.sin(t * 22.0 + phaseOffset) > 0;
      if (strobeRed1Ref.current) strobeRed1Ref.current.visible = flash;
      if (strobeBlue1Ref.current) strobeBlue1Ref.current.visible = !flash;
      if (strobeRed2Ref.current) strobeRed2Ref.current.visible = !flash;
      if (strobeBlue2Ref.current) strobeBlue2Ref.current.visible = flash;
      if (cop1LightRef.current) {cop1LightRef.current.color.setHex(flash ? 0xef4444 : 0x3b82f6);}
      if (cop2LightRef.current) {cop2LightRef.current.color.setHex(!flash ? 0xef4444 : 0x3b82f6);}
    }
  });
  const allowChasePointLight = false;
  if (!active) return null;
  const isChaseGlow = activeGlowTag === "police_chase";
  const handleChaseTap = (e) => {
    if ((e.delta || 0) > 14) return;
    e.stopPropagation();
    onTapChase && onTapChase();
  };
  return (
    <group>
      <group ref={getawayRef} onClick={handleChaseTap}>
        <mesh position={[0, 0.7, 0]}><boxGeometry args={[2.8, 1.8, 2.0]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        <LowPolyVehicle variant="supercar" color="#dc2626" isNight={isNight || true} />
        <mesh geometry={HEADLIGHT_POOL_GEO} material={MAT_TAILLIGHT_POOL} position={[0, 0.02, 0]} scale={[1.3, 1.3, 1]} />
        {isChaseGlow && (
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}> <ringGeometry args={[0.92, 1.24, 24]} /> <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} side={THREE.DoubleSide} /> </mesh>
        )}
      </group>
      <group ref={cop1Ref} onClick={handleChaseTap}>
        <mesh position={[0, 0.7, 0]}><boxGeometry args={[2.8, 1.8, 2.0]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        <LowPolyVehicle variant="police" isNight={isNight || true} isEmergency={true} />
        {allowChasePointLight && (<pointLight ref={cop1LightRef} position={[0, 1.1, 0]} color="#ef4444" intensity={isNight ? 4.2 : 1.6} distance={9} decay={2} />)}
        <mesh ref={strobeRed1Ref} geometry={HEADLIGHT_POOL_GEO} material={MAT_RED_STROBE_POOL} position={[0, 0.02, 0]} scale={[2.2, 2.2, 1]} />
        <mesh ref={strobeBlue1Ref} geometry={HEADLIGHT_POOL_GEO} material={MAT_BLUE_STROBE_POOL} position={[0, 0.02, 0]} scale={[2.2, 2.2, 1]} />
        {isChaseGlow && (
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}> <ringGeometry args={[0.92, 1.24, 24]} /> <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} side={THREE.DoubleSide} /> </mesh>
        )}
      </group>
      <group ref={cop2Ref} onClick={handleChaseTap}>
        <mesh position={[0, 0.7, 0]}><boxGeometry args={[2.8, 1.8, 2.0]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        <LowPolyVehicle variant="police" isNight={isNight || true} isEmergency={true} />
        {allowChasePointLight && (<pointLight ref={cop2LightRef} position={[0, 1.1, 0]} color="#3b82f6" intensity={isNight ? 4.2 : 1.6} distance={9} decay={2} />)}
        <mesh ref={strobeRed2Ref} geometry={HEADLIGHT_POOL_GEO} material={MAT_RED_STROBE_POOL} position={[0, 0.02, 0]} scale={[2.2, 2.2, 1]} />
        <mesh ref={strobeBlue2Ref} geometry={HEADLIGHT_POOL_GEO} material={MAT_BLUE_STROBE_POOL} position={[0, 0.02, 0]} scale={[2.2, 2.2, 1]} />
        {isChaseGlow && (
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}> <ringGeometry args={[0.92, 1.24, 24]} /> <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} side={THREE.DoubleSide} /> </mesh>
        )}
      </group>
    </group>
  );
});
export const PolicePrecinctHQ = memo(function PolicePrecinctHQ({ x = 0, z = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.025, 0.14]} s={[3.75, 0.05, 3.15]} c="#1a1d23" />
      <Block p={[0, 0.08, 0]} s={[3.2, 0.14, 2.5]} c="#262b33" />
      <PolyforkModel id={POLYFORK_MODELS.bank} position={[0, 0.14, -0.04]} fitBox={[3.15, 3.65, 2.3]} tint="#64748b" nightGlow={isNight ? 0.24 : 0} fallback={<Block p={[0, 1.4, 0]} s={[3.0, 2.6, 2.1]} c="#475569" />} />
      <Block p={[-1.08, 0.24, 1.42]} s={[0.82, 0.28, 0.22]} c="#3f4650" />
      <Block p={[1.08, 0.24, 1.42]} s={[0.82, 0.28, 0.22]} c="#3f4650" />
      <Block p={[-0.55, 0.22, 1.42]} s={[0.14, 0.34, 0.14]} c="#ca8a04" />
      <Block p={[0.55, 0.22, 1.42]} s={[0.14, 0.34, 0.14]} c="#ca8a04" />
      <Block p={[0, 3.84, -0.04]} s={[1.55, 0.18, 1.15]} c="#1e293b" />
      <Block p={[-0.40, 3.92, 0.92]} s={[0.28, 0.14, 0.18]} c={isNight ? "#3b82f6" : "#1d4ed8"} e={isNight ? "#60a5fa" : undefined} ei={isNight ? 2.4 : 0} />
      <Block p={[0.40, 3.92, 0.92]} s={[0.28, 0.14, 0.18]} c={isNight ? "#ef4444" : "#b91c1c"} e={isNight ? "#f87171" : undefined} ei={isNight ? 2.4 : 0} />
      {isNight && (
        <mesh position={[0, 0.03, 1.38]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.3, 1.1]} />
          <meshBasicMaterial color="#60a5fa" map={softPoolTexture()} transparent opacity={0.44} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
    </group>
  );
});
export const CulturalCenterPlaza = memo(function CulturalCenterPlaza({ x = 0, z = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.07, 0]} s={[3.4, 0.12, 2.55]} c="#d6d3d1" />
      <PolyforkModel id={POLYFORK_MODELS.movieTheater} position={[0, 0.13, -0.05]} fitBox={[3.25, 3.75, 2.25]} nightGlow={isNight ? 0.22 : 0} fallback={<Block p={[0, 1.4, 0]} s={[3.1, 2.6, 2.1]} c="#b45309" />} />
      <Block p={[0, 1.85, 1.10]} s={[1.55, 0.30, 0.14]} c="#b45309" e={isNight ? "#f59e0b" : undefined} ei={isNight ? 1.5 : 0} />
      <Block p={[-1.35, 0.42, 1.12]} s={[0.16, 0.56, 0.16]} c="#f59e0b" e={isNight ? "#fbbf24" : undefined} ei={isNight ? 1.8 : 0} />
      <Block p={[1.35, 0.42, 1.12]} s={[0.16, 0.56, 0.16]} c="#f59e0b" e={isNight ? "#fbbf24" : undefined} ei={isNight ? 1.8 : 0} />
    </group>
  );
});
export const FireStationHall = memo(function FireStationHall({ x = 0, z = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.06, 0]} s={[3.1, 0.1, 2.45]} c="#475569" />
      <PolyforkModel id={POLYFORK_MODELS.fireStation} position={[0, 0.11, -0.05]} fitBox={[2.88, 3.65, 2.15]} nightGlow={isNight ? 0.22 : 0} fallback={<Block p={[0, 1.25, 0]} s={[2.6, 2.4, 1.95]} c="#b91c1c" />} />
      <Block p={[0, 0.12, 1.06]} s={[2.25, 0.03, 0.2]} c="#eab308" />
      <Block p={[0, 3.84, 0.78]} s={[0.62, 0.16, 0.18]} c="#dc2626" e={isNight ? "#ef4444" : undefined} ei={isNight ? 2.0 : 0} />
    </group>
  );
});
export const TransitTerminalHub = memo(function TransitTerminalHub({ x = 0, z = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.07, 0]} s={[3.1, 0.12, 2.45]} c="#64748b" />
      <PolyforkModel id={POLYFORK_MODELS.trainStation} position={[0, 0.13, 0]} fitBox={[2.95, 3.25, 2.15]} nightGlow={isNight ? 0.22 : 0} fallback={<Block p={[0, 1.15, 0]} s={[2.8, 2.1, 1.9]} c="#0284c7" />} />
      <Block p={[0, 1.38, 1.06]} s={[1.95, 0.10, 0.18]} c="#0284c7" e={isNight ? "#38bdf8" : undefined} ei={isNight ? 1.5 : 0} />
    </group>
  );
});
export const BoutiqueHotelTower = memo(function BoutiqueHotelTower({ x = 0, z = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.12, 0]} s={[3.75, 0.22, 2.95]} c="#d6d3d1" />
      <PolyforkModel id={POLYFORK_MODELS.artDecoTower} position={[0, 0.22, -0.04]} fitBox={[3.52, 6.45, 2.76]} nightGlow={isNight ? 0.22 : 0} fallback={<Block p={[0, 2.6, 0]} s={[3.35, 5.0, 2.55]} c="#f5e6d3" />} />
      <Block p={[0, 1.12, 1.04]} s={[1.25, 0.12, 0.28]} c="#fbbf24" e={isNight ? "#fbbf24" : undefined} ei={isNight ? 1.8 : 0} />
    </group>
  );
});
export const CommunityHealthLibrary = memo(function CommunityHealthLibrary({ x = 0, z = 0, isNight = false }) {
  const winMat = useMemo(() => windowFacadeMat("health_library_1r", { cols: 9, rows: 1, warmBias: 0.68, coolBias: 0.28, litRatio: 0.82, seed: 85 }), []);
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.07, 0]} s={[3.25, 0.10, 2.3]} c="#cbd5e1" />
      <Block p={[0, 1.42, 0]} s={[2.8, 2.55, 1.85]} c="#f8fafc" />
      {[0.85, 1.92].map((wy, idx) => (<mesh key={idx} position={[0, wy, 0]} material={winMat}> <boxGeometry args={[2.84, 0.46, 1.88]} /> </mesh>))}
      <Block p={[0, 2.75, 0]} s={[3.1, 0.18, 2.08]} c="#57534e" />
      <Block p={[0, 2.94, 0]} s={[1.45, 0.22, 1.0]} c="#e2e8f0" e={isNight ? "#fef3c7" : undefined} ei={isNight ? 0.85 : 0} />
      <Block p={[-1.44, 1.85, 0.68]} s={[0.09, 0.52, 0.16]} c="#22c55e" e={isNight ? "#4ade80" : undefined} ei={isNight ? 1.8 : 0} />
      <Block p={[-1.44, 1.85, 0.68]} s={[0.09, 0.16, 0.52]} c="#22c55e" e={isNight ? "#4ade80" : undefined} ei={isNight ? 1.8 : 0} />
    </group>
  );
});
export const PolytankStructure = memo(function PolytankStructure({ x = 0, y = 0, z = 0, rotY = 0, color = "#0284c7" }) {
  const tankMat = useMemo(() => toon(color), [color]);
  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.16, 0]} s={[0.74, 0.08, 0.74]} c="#78716c" />
      <Block p={[-0.26, 0.45, -0.26]} s={[0.07, 0.58, 0.07]} c="#334155" />
      <Block p={[0.26, 0.45, -0.26]} s={[0.07, 0.58, 0.07]} c="#334155" />
      <Block p={[-0.26, 0.45, 0.26]} s={[0.07, 0.58, 0.07]} c="#334155" />
      <Block p={[0.26, 0.45, 0.26]} s={[0.07, 0.58, 0.07]} c="#334155" />
      <mesh geometry={CYL_UNIT} material={tankMat} position={[0, 0.88, 0]} scale={[0.68, 0.72, 0.68]} />
      <Block p={[0, 1.25, 0]} s={[0.26, 0.08, 0.26]} c="#1e293b" />
      <Block p={[0, 0.5, 0.38]} s={[0.06, 0.65, 0.06]} c="#94a3b8" />
    </group>
  );
});
export const RooftopSolarPanels = memo(function RooftopSolarPanels({ x = 0, y = 0, z = 0, rotY = 0, count = 2 }) {
  const panelMat = useMemo(() => toon("#1e3a8a"), []);
  const frameMat = useMemo(() => toon("#475569"), []);
  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]}>
      {Array.from({ length: count }).map((_, i) => (
        <group key={i} position={[(i - (count - 1) * 0.5) * 0.65, 0, 0]} rotation={[-0.32, 0, 0]}>
          <Block p={[0, 0.04, 0]} s={[0.58, 0.03, 0.48]} c={frameMat} />
          <Block p={[0, 0.07, 0]} s={[0.54, 0.02, 0.44]} c={panelMat} />
        </group>
      ))}
    </group>
  );
});
export const SatelliteDish = memo(function SatelliteDish({ x = 0, y = 0, z = 0, rotY = 0 }) {
  const dishMat = useMemo(() => toon("#f8fafc"), []);
  const poleMat = useMemo(() => toon("#334155"), []);
  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.22, 0]} s={[0.05, 0.44, 0.05]} c={poleMat} />
      <group position={[0, 0.42, 0]} rotation={[0.45, 0.2, 0]}><mesh geometry={CYL_UNIT} material={dishMat} scale={[0.32, 0.08, 0.32]} /><Block p={[0, 0.08, 0.16]} s={[0.04, 0.04, 0.12]} c="#18181b" /></group>
    </group>
  );
});
export const AnimatedJointCrane = memo(function AnimatedJointCrane({ x = 0, y = 0, z = 0, scale = 1 }) {
  const towerRef = useRef();
  const jibRef = useRef();
  const hookRef = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (towerRef.current) towerRef.current.rotation.y = Math.sin(t * 0.3) * 0.8;
    if (jibRef.current) jibRef.current.rotation.z = Math.sin(t * 0.6) * 0.15;
    if (hookRef.current) hookRef.current.position.y = -1.2 + Math.sin(t * 1.2) * 0.35;
  });
  return (
    <group position={[x, y, z]} scale={[scale, scale, scale]}>
      <Block p={[0, 0.5, 0]} s={[0.6, 1.0, 0.6]} c="#71717a" />
      <group ref={towerRef} position={[0, 1.0, 0]}>
        <Block p={[0, 1.2, 0]} s={[0.28, 2.4, 0.28]} c="#f59e0b" />
        <group ref={jibRef} position={[0, 2.3, 0]}>
          <Block p={[1.2, 0, 0]} s={[2.6, 0.22, 0.22]} c="#b45309" />
          <Block p={[-0.8, 0.2, 0]} s={[1.6, 0.18, 0.18]} c="#78350f" />
          <group ref={hookRef} position={[2.2, -0.6, 0]}><Block p={[0, 0, 0]} s={[0.08, 0.8, 0.08]} c="#27272a" /><Block p={[0, -0.44, 0]} s={[0.22, 0.08, 0.22]} c="#ef4444" /></group>
        </group>
      </group>
    </group>
  );
});
export const AnimatedJointRadar = memo(function AnimatedJointRadar({ x = 0, y = 0, z = 0 }) {
  const dishRef = useRef();
  useFrame(({ clock }) => {if (dishRef.current) dishRef.current.rotation.y = clock.elapsedTime * 1.5;});
  return (
    <group position={[x, y, z]}>
      <Block p={[0, 0.4, 0]} s={[0.18, 0.8, 0.18]} c="#334155" />
      <group ref={dishRef} position={[0, 0.85, 0]}>
        <mesh geometry={CYL_UNIT} material={toon("#f8fafc")} scale={[0.55, 0.12, 0.55]} rotation={[0.5, 0, 0]} />
        <Block p={[0, 0.12, 0.15]} s={[0.06, 0.06, 0.22]} c="#ef4444" />
      </group>
    </group>
  );
});
export const DenseTropicalVegetationCluster = memo(function DenseTropicalVegetationCluster({ x = 0, y = 0, z = 0 }) {
  return (
    <group position={[x, y, z]}>
      <Block p={[0, 0.15, 0]} s={[1.4, 0.3, 1.4]} c="#78716c" />
      <Block p={[0, 0.32, 0]} s={[1.2, 0.04, 1.2]} c="#14532d" />
      <Block p={[0, 0.9, 0]} s={[0.18, 1.2, 0.18]} c="#5c341d" />
      {[0, 1.57, 3.14, 4.71].map((rot, i) => (<group key={i} position={[0, 1.5, 0]} rotation={[0.4, rot, 0]}> <Block p={[0, 0, 0.5]} s={[0.22, 0.04, 1.1]} c="#16a34a" /> </group>))}
      <Block p={[-0.4, 0.42, -0.4]} s={[0.45, 0.35, 0.45]} c="#15803d" />
      <Block p={[0.4, 0.42, 0.35]} s={[0.4, 0.32, 0.4]} c="#22c55e" />
    </group>
  );
});
export const DetailedStorefrontFacade = memo(function DetailedStorefrontFacade({ x = 0, y = 0, z = 0, rotY = 0, color = "#facc15" }) {
  const shopWinMat = useMemo(() => windowFacadeMat("detailed_storefront_win", {cols: 3, rows: 1, warmBias: 0.85, coolBias: 0.10, litRatio: 0.82, seed: 419,}), []);
  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]}>
      <Block p={[0, 0.75, 0]} s={[2.2, 1.5, 1.4]} c={color} />
      <mesh position={[0, 0.65, 0.72]} material={shopWinMat}><boxGeometry args={[1.4, 0.96, 0.06]} /></mesh>
      <Block p={[0, 1.35, 0.95]} s={[2.0, 0.08, 0.6]} c="#dc2626" rotation={[0.3, 0, 0]} />
      <Block p={[0, 1.37, 0.95]} s={[2.0, 0.09, 0.4]} c="#f8fafc" rotation={[0.3, 0, 0]} />
      <Block p={[0.6, 1.58, -0.3]} s={[0.45, 0.35, 0.35]} c="#e2e8f0" />
      <Block p={[-0.6, 1.65, -0.3]} s={[0.5, 0.5, 0.5]} c="#0284c7" />
    </group>
  );
});
const LANDMARK_POOL_GEO = new THREE.PlaneGeometry(1.9, 1.9);
LANDMARK_POOL_GEO.rotateX(-Math.PI / 2);
const MAT_LANDMARK_NEON_ORANGE = new THREE.MeshBasicMaterial({ color: "#ffb84d" });
const MAT_LANDMARK_FAIRY_GOLD = new THREE.MeshBasicMaterial({ color: "#f8e3a8" });
const MAT_LANDMARK_FAIRY_AMBER = new THREE.MeshBasicMaterial({ color: "#f5be5b" });
const MAT_LANDMARK_FAIRY_PEACH = new THREE.MeshBasicMaterial({ color: "#f5cb7a" });
const MAT_LANDMARK_POOL = new THREE.MeshBasicMaterial({color: "#ffd166", map: softPoolTexture(), transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_LANDMARK_MALL_POOL = new THREE.MeshBasicMaterial({color: "#ffb84d", map: softPoolTexture(), transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending,});
export function BankOfGhana({ x = 0, z = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.1, 0]} s={[3.75, 0.2, 2.95]} c="#cbd5e1" />
      <Block p={[0, 0.21, 0]} s={[3.5, 0.06, 2.7]} c="#e2e8f0" />
      <PolyforkModel
        id={POLYFORK_MODELS.bank}
        position={[0, 0.24, -0.04]}
        fitBox={[3.65, 4.15, 2.7]}
        nightGlow={isNight ? 0.22 : 0}
        fallback={<> <Block p={[0, 1.65, -0.1]} s={[3.5, 2.8, 2.4]} c="#f3f4f6" /> <Block p={[0, 3.25, 0.1]} s={[3.65, 0.42, 2.55]} c="#e5e7eb" /> </>}
      />
      <mesh geometry={CYL_UNIT} material={toon("#d97706")} position={[0, 4.46, -0.05]} scale={[1.18, 0.24, 1.18]} />
      <mesh geometry={CONE_DOME} material={toon("#f59e0b")} position={[0, 4.72, -0.05]} scale={[0.98, 0.88, 0.98]} />
      <Block p={[0, 5.14, -0.05]} s={[0.05, 0.72, 0.05]} c="#9ca3af" />
      <Block p={[0.18, 5.38, -0.05]} s={[0.32, 0.19, 0.03]} c={PAL.blood} />
      {isNight && (<mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_POOL} position={[0, 0.05, 1.48]} scale={[2.2, 1.0, 1]} />)}
    </group>
  );
}
export function MakolaMarket({ x = 0, z = 0, isNight = false }) {
  const stallColors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899"];
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.03, 0]} s={[6.8, 0.06, 6.2]} c="#8c745c" />
      <Block p={[0, 0.036, 0]} s={[5.8, 0.055, 5.2]} c="#a3876b" />
      <Block p={[-3.3, 0.25, 0]} s={[0.2, 0.5, 6.0]} c="#57534e" />
      <Block p={[3.3, 0.25, 0]} s={[0.2, 0.5, 6.0]} c="#57534e" />
      <Block p={[0, 0.25, -3.0]} s={[6.4, 0.5, 0.2]} c="#57534e" />
      <Block p={[-2.0, 0.25, 3.0]} s={[2.4, 0.5, 0.2]} c="#57534e" />
      <Block p={[2.0, 0.25, 3.0]} s={[2.4, 0.5, 0.2]} c="#57534e" />
      <Block p={[0, 0.9, 3.0]} s={[1.8, 0.35, 0.15]} c="#f59e0b" />
      {[-2.6, 2.6].map((px) => [-2.4, 2.4].map((pz) => (<Block key={`mk_post_${px}_${pz}`} p={[px, 0.65, pz]} s={[0.08, 1.3, 0.08]} c="#78350f" />)))}
      {[-1.5, 0, 1.5].map((fz) => (<Block key={`mk_wire_${fz}`} p={[0, 1.24, fz]} s={[5.2, 0.025, 0.025]} c="#451a03" />))}
      {isNight && (
        <>
          <mesh geometry={UNIT_BOX_GEO} material={MAT_LANDMARK_NEON_ORANGE} position={[0, 0.9, 3.0]} scale={[1.84, 0.38, 0.18]} />
          <mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_POOL} position={[0, 0.07, 0]} scale={[3.8, 3.4, 1]} />
          <mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_MALL_POOL} position={[0, 0.075, 0.6]} scale={[3.0, 2.6, 1]} />
          {[-1.5, 0, 1.5].map((fz, fi) =>
            [-2.0, -1.0, 0, 1.0, 2.0].map((fx, bi) => (
              <mesh key={`mk_bulb_${fi}_${bi}`} geometry={UNIT_BOX_GEO} material={(fi + bi) % 2 === 0 ? MAT_LANDMARK_FAIRY_GOLD : MAT_LANDMARK_FAIRY_PEACH} position={[fx, 1.19, fz]} scale={[0.09, 0.09, 0.09]} />
            ))
          )}
        </>
      )}
      {[-1.8, 0, 1.8].map((sx, idx) =>
        [-1.6, 0.2, 1.6].map((sz, jdx) => {
          const canopyColor = stallColors[(idx * 3 + jdx) % stallColors.length];
          return (
            <group key={`${sx}_${sz}`} position={[sx, 0, sz]}>
              <Block p={[0, 0.22, 0]} s={[1.05, 0.32, 0.74]} c="#854d0e" />
              <mesh geometry={CYL_BASKET} material={toon("#d97706")} position={[-0.24, 0.46, 0.04]} />
              <mesh geometry={CYL_BASKET} material={toon("#16a34a")} position={[0.24, 0.45, -0.04]} scale={[0.9, 0.88, 0.9]} />
              <mesh geometry={CYL_UNIT} material={toon("#64748b")} position={[0, 0.52, 0]} scale={[0.055, 0.96, 0.055]} />
              <mesh geometry={CONE_UMBRELLA} material={toon(canopyColor)} position={[0, 1.02, 0]} rotation={[0, (idx + jdx) * 0.4, 0]} scale={[1.05, 1.08, 1.05]} />
              <mesh geometry={CYL_UNIT} material={toon("#f8fafc")} position={[0, 1.19, 0]} scale={[0.09, 0.06, 0.09]} />
              {isNight && (<mesh geometry={UNIT_BOX_GEO} material={MAT_LANDMARK_FAIRY_GOLD} position={[0, 0.80, 0]} scale={[0.20, 0.10, 0.20]} />)}
            </group>
          );
        })
      )}
    </group>
  );
}
export function GeneralHospital({ x = 0, z = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.06, 0]} s={[3.75, 0.12, 2.85]} c="#cbd5e1" />
      <PolyforkModel id={POLYFORK_MODELS.hospitalWard} position={[0, 0.12, -0.02]} fitBox={[3.7, 4.15, 2.65]} nightGlow={isNight ? 0.28 : 0} fallback={<Block p={[0, 1.9, 0]} s={[3.5, 3.6, 2.4]} c="#f9fafb" />} />
      {isNight && (<mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_POOL} position={[0, 0.05, 1.52]} scale={[2.0, 1.05, 1]} />)}
    </group>
  );
}
export function CentralPostOffice({ x = 0, z = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.06, 0]} s={[3.05, 0.12, 2.45]} c="#94a3b8" />
      <PolyforkModel
        id={POLYFORK_MODELS.departmentStore}
        position={[0, 0.12, -0.05]}
        fitBox={[3.15, 3.85, 2.35]}
        tint="#d97706"
        nightGlow={isNight ? 0.24 : 0}
        fallback={<Block p={[0, 1.65, 0]} s={[3.0, 3.1, 2.25]} c="#d97706" />}
      />
      {[-0.78, 0.78].map((px) => (
        <group key={`postbox_${px}`} position={[px, 0.12, 1.12]}>
          <mesh geometry={CYL_UNIT} material={toon("#dc2626")} position={[0, 0.26, 0]} scale={[0.24, 0.52, 0.24]} />
          <mesh geometry={CONE_DOME} material={toon("#b91c1c")} position={[0, 0.56, 0]} scale={[0.26, 0.24, 0.26]} />
        </group>
      ))}
      {isNight && (<mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_POOL} position={[0, 0.05, 1.32]} scale={[1.6, 0.9, 1]} />)}
    </group>
  );
}
export function FuelStation({ x = 0, z = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.03, 0]} s={[3.15, 0.06, 2.75]} c="#334155" />
      <Block p={[0, 0.065, 0.46]} s={[2.25, 0.03, 0.44]} c="#64748b" />
      <PolyforkModel id={POLYFORK_MODELS.fuelCanopy} position={[0, 0.06, 0.46]} fitBox={[2.95, 2.35, 1.38]} nightGlow={isNight ? 0.24 : 0} fallback={<Block p={[0, 2.15, 0.46]} s={[2.9, 0.28, 1.35]} c="#dc2626" />} />
      <PolyforkModel id={POLYFORK_MODELS.diner} position={[0, 0.06, -0.82]} fitBox={[2.55, 1.85, 0.94]} nightGlow={isNight ? 0.24 : 0} fallback={<Block p={[0, 0.98, -0.82]} s={[2.5, 1.8, 0.92]} c="#f3f4f6" />} />
      <Block p={[-0.55, 0.36, 0.46]} s={[0.26, 0.56, 0.20]} c="#ef4444" />
      <Block p={[0.55, 0.36, 0.46]} s={[0.26, 0.56, 0.20]} c="#ef4444" />
      <Block p={[1.34, 1.22, 1.08]} s={[0.32, 2.35, 0.14]} c="#dc2626" />
      <Block p={[1.34, 1.85, 1.08]} s={[0.36, 0.56, 0.17]} c="#facc15" />
      {isNight && (
        <>
          <mesh geometry={UNIT_BOX_GEO} material={MAT_LANDMARK_FAIRY_GOLD} position={[0, 2.12, 0.46]} scale={[2.5, 0.06, 1.02]} />
          <mesh geometry={UNIT_BOX_GEO} material={MAT_LANDMARK_NEON_ORANGE} position={[1.34, 1.85, 1.08]} scale={[0.38, 0.58, 0.19]} />
          <mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_POOL} position={[0, 0.07, 0.35]} scale={[2.1, 1.4, 1]} />
        </>
      )}
    </group>
  );
}
export function CommunityFootballPitch({ x = 0, z = 0 }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.04, 0]} s={[6.2, 0.08, 8.4]} c="#15803d" />
      <Block p={[0, 0.085, 0]} s={[5.6, 0.015, 7.8]} c="#ffffff" />
      <Block p={[0, 0.09, 0]} s={[5.45, 0.02, 7.65]} c="#15803d" />
      <Block p={[0, 0.095, 0]} s={[5.45, 0.015, 0.08]} c="#ffffff" />
      <Block p={[0, 0.095, 0]} s={[1.4, 0.015, 1.4]} c="#ffffff" />
      <Block p={[0, 0.1, 0]} s={[1.25, 0.02, 1.25]} c="#15803d" />
      {[-3.4, 3.4].map((bz) => (
        <group key={bz}>
          <Block p={[0, 0.095, bz]} s={[2.4, 0.015, 1.0]} c="#ffffff" />
          <Block p={[0, 0.1, bz]} s={[2.25, 0.02, 0.88]} c="#15803d" />
          <group position={[0, 0, bz > 0 ? 3.9 : -3.9]}>
            <Block p={[-0.8, 0.35, 0]} s={[0.06, 0.7, 0.06]} c="#ffffff" />
            <Block p={[0.8, 0.35, 0]} s={[0.06, 0.7, 0.06]} c="#ffffff" />
            <Block p={[0, 0.7, 0]} s={[1.66, 0.06, 0.06]} c="#ffffff" />
            <Block p={[0, 0.35, bz > 0 ? 0.2 : -0.2]} s={[1.6, 0.65, 0.35]} c="#d1d5db" />
          </group>
        </group>
      ))}
    </group>
  );
}
export function MethodistChurch({ x = 0, z = 0, isNight = false }) {
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.05, 0]} s={[2.75, 0.1, 3.05]} c="#78716c" />
      <PolyforkModel id={POLYFORK_MODELS.church} position={[0, 0.08, 0]} fitBox={[2.75, 5.65, 3.15]} nightGlow={isNight ? 0.28 : 0} fallback={<Block p={[0, 1.65, 0]} s={[2.5, 3.1, 3.0]} c="#991b1b" />} />
      {isNight && (<mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_POOL} position={[0, 0.05, 1.56]} scale={[1.65, 0.95, 1]} />)}
    </group>
  );
}
export function ShopsBlock({ x = 0, z = 0, isNight = false }) {
  const shopWinMat = useMemo(() => windowFacadeMat("cozy_mall_boutique_win_1r", {cols: 11, rows: 1, warmBias: 0.92, coolBias: 0.04, litRatio: 0.95, glassHex: "#451a03", seed: 809,}), []);
  const sidePavilionWinMat = useMemo(() => windowFacadeMat("cozy_mall_side_win_1r", {cols: 3, rows: 1, warmBias: 0.92, coolBias: 0.04, litRatio: 0.95, glassHex: "#451a03", seed: 815,}), []);
  const skylightMat = useMemo(() => windowFacadeMat("cozy_mall_skylight", {cols: 6, rows: 2, warmBias: 0.96, coolBias: 0.02, litRatio: 0.92, glassHex: "#78350f", seed: 811,}), []);
  return (
    <group position={[x, 0, z]}>
      <Block p={[0, 0.032, 0]} s={[4.4, 0.045, 3.6]} c="#78716c" />
      <Block p={[0, 0.045, 0]} s={[4.15, 0.04, 3.35]} c="#d6c4a8" />
      <Block p={[0, 0.052, 0.55]} s={[3.2, 0.032, 1.85]} c="#c99e7a" />
      <Block p={[0, 1.48, -0.82]} s={[3.95, 2.85, 1.56]} c="#f5ebd6" />
      <Block p={[0, 2.98, -0.82]} s={[4.15, 0.22, 1.76]} c="#78350f" />
      {[-1.88, -0.64, 0.64, 1.88].map((px) => (<Block key={`mp_${px}`} p={[px, 1.48, -0.04]} s={[0.20, 2.85, 0.14]} c="#b45309" />))}
      <Block p={[0, 3.18, -0.82]} s={[2.75, 0.28, 0.98]} c="#451a03" />
      <mesh geometry={UNIT_BOX_GEO} material={skylightMat} position={[0, 3.24, -0.82]} scale={[2.60, 0.22, 0.90]} />
      <Block p={[-1.42, 1.12, 0.45]} s={[1.10, 2.15, 1.40]} c="#f5ebd6" />
      <Block p={[-1.42, 2.26, 0.45]} s={[1.24, 0.18, 1.54]} c="#9a3412" />
      {[0.76, 1.62].map((wy, idx) => (<mesh key={idx} geometry={UNIT_BOX_GEO} material={sidePavilionWinMat} position={[-0.86, wy, 0.45]} scale={[0.04, 0.42, 1.04]} />))}
      <Block p={[1.42, 1.12, 0.45]} s={[1.10, 2.15, 1.40]} c="#ede0c8" />
      <Block p={[1.42, 2.26, 0.45]} s={[1.24, 0.18, 1.54]} c="#b45309" />
      {[0.76, 1.62].map((wy, idx) => (<mesh key={idx} geometry={UNIT_BOX_GEO} material={sidePavilionWinMat} position={[0.86, wy, 0.45]} scale={[0.04, 0.42, 1.04]} />))}
      {[0.88, 2.08].map((wy, idx) => (
        <group key={idx}>
          <mesh geometry={UNIT_BOX_GEO} material={shopWinMat} position={[0, wy, -0.02]} scale={[3.48, 0.44, 0.04]} />
          <mesh geometry={UNIT_BOX_GEO} material={shopWinMat} position={[0, wy, -1.61]} scale={[3.48, 0.44, 0.04]} />
        </group>
      ))}
      {[-1.18, 0, 1.18].map((ax, idx) => (<Block key={`aw_${ax}`} p={[ax, 1.42, 0.14]} s={[1.05, 0.14, 0.38]} c={idx % 2 === 0 ? "#c2410c" : "#d97706"} />))}
      {[-0.78, 0.78].map((px) => (<Block key={`pg_post_${px}`} p={[px, 1.08, 1.22]} s={[0.09, 2.12, 0.09]} c="#78350f" />))}
      <Block p={[0, 2.12, 1.22]} s={[1.78, 0.08, 0.09]} c="#78350f" />
      {[-0.55, 0, 0.55].map((rx) => (<Block key={`pg_rafter_${rx}`} p={[rx, 2.14, 0.62]} s={[0.07, 0.07, 1.28]} c="#92400e" />))}
      {[-0.25, 0.35, 0.92].map((fz) => (<Block key={`pg_wire_${fz}`} p={[0, 2.05, fz]} s={[1.7, 0.02, 0.02]} c="#451a03" />))}
      {[[-0.42, 0.52, "#dc2626"], [0.42, 0.52, "#d97706"], [0, 1.02, "#b45309"],].map(([tx, tz, umbCol], idx) => (
        <group key={`cafe_${idx}`} position={[tx, 0.07, tz]}>
          <Block p={[0, 0.14, 0]} s={[0.34, 0.04, 0.34]} c="#78350f" />
          <Block p={[0, 0.07, 0]} s={[0.06, 0.14, 0.06]} c="#451a03" />
          <Block p={[-0.22, 0.08, 0]} s={[0.10, 0.12, 0.24]} c="#92400e" />
          <Block p={[0.22, 0.08, 0]} s={[0.10, 0.12, 0.24]} c="#92400e" />
          <Block p={[0, 0.34, 0]} s={[0.03, 0.44, 0.03]} c="#78350f" />
          <mesh geometry={CONE_UMBRELLA} material={toon(umbCol)} position={[0, 0.56, 0]} scale={[0.42, 0.55, 0.42]} />
          <Block p={[0.06, 0.20, 0.06]} s={[0.07, 0.08, 0.07]} c="#fef08a" />
        </group>
      ))}
      {[[-1.82, 1.48], [1.82, 1.48], [-0.95, 1.56], [0.95, 1.56],].map(([bx, bz], idx) => (
        <group key={`m_plant_${idx}`} position={[bx, 0.07, bz]}>
          <Block p={[0, 0.10, 0]} s={[0.36, 0.20, 0.32]} c="#9a3412" />
          <Block p={[0, 0.24, 0]} s={[0.30, 0.14, 0.26]} c="#15803d" />
          <Block p={[0, 0.33, 0]} s={[0.18, 0.08, 0.18]} c={idx % 2 === 0 ? "#fb7185" : "#fbbf24"} />
        </group>
      ))}
      {isNight && (
        <group>
          <mesh geometry={UNIT_BOX_GEO} material={MAT_LANDMARK_FAIRY_AMBER} position={[0, 2.68, -0.02]} scale={[2.45, 0.18, 0.06]} />
          <mesh geometry={UNIT_BOX_GEO} material={MAT_LANDMARK_FAIRY_GOLD} position={[-1.42, 1.98, 1.18]} scale={[0.82, 0.11, 0.05]} />
          <mesh geometry={UNIT_BOX_GEO} material={MAT_LANDMARK_FAIRY_PEACH} position={[1.42, 1.98, 1.18]} scale={[0.82, 0.11, 0.05]} />
          {[-0.25, 0.35, 0.92].map((fz, fi) =>
            [-0.72, -0.36, 0, 0.36, 0.72].map((fx, bi) => (
              <mesh
                key={`mall_fb_${fi}_${bi}`}
                geometry={UNIT_BOX_GEO}
                material={(fi + bi) % 3 === 0 ? MAT_LANDMARK_FAIRY_PEACH : (fi + bi) % 2 === 0 ? MAT_LANDMARK_FAIRY_GOLD : MAT_LANDMARK_FAIRY_AMBER}
                position={[fx, 1.99, fz]}
                scale={[0.075, 0.075, 0.075]}
              />
            ))
          )}
          <mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_POOL} position={[0, 0.08, 0.55]} scale={[2.25, 1.75, 1]} />
          <mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_MALL_POOL} position={[0, 0.085, 0.65]} scale={[2.75, 2.05, 1]} />
          <mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_MALL_POOL} position={[-1.35, 0.08, 0.95]} scale={[1.2, 1.1, 1]} />
          <mesh geometry={LANDMARK_POOL_GEO} material={MAT_LANDMARK_MALL_POOL} position={[1.35, 0.08, 0.95]} scale={[1.2, 1.1, 1]} />
        </group>
      )}
    </group>
  );
}
