import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useGame } from "../../store/game";
import { useGraphicsStore } from "../../store/graphics";
import { PolyforkModel, POLYFORK_MODELS } from "../three/polyforkAssets";
import { PolytankStructure } from "../three/cityAssets";
import VoxelPerson from "../three/VoxelPerson";
import { EnvironmentalParticles3D } from "../three/EnvironmentalParticles3D";
import { createFarmTextureBundle, type FarmTextureBundle } from "./farmTextures";
import { EmpireSyncedAtmosphere, useEmpireAtmosphereState } from "./EmpireDaylightRig";
import {ObuasiClutterCluster, ObuasiMudPuddle, ObuasiRoofWeights, ObuasiSodiumPole, ObuasiTarpLeanTo, clampBadgeCoords,} from "../facility3d/ObuasiGhettoProps";
import {
  BARN_POS,
  CROP_OFFSETS,
  DEFAULT_CAM_DIST,
  DEFAULT_ISO_PITCH,
  DEFAULT_ISO_YAW,
  DIORAMA_CENTER,
  FARM_PLOT_SLOTS,
  FARMHAND_LOOKS,
  FENCE_POSTS,
  GREENHOUSE_POS,
  PALM_SPOTS,
  PICKUP_POS,
  PICKUP_ROT_Y,
  PLOT_BED_D,
  PLOT_BED_H,
  PLOT_BED_W,
  TERRACES,
  WATCHTOWER_POS,
  WATER_TOWER_POS,
  getTerraceElevationAtZ,
} from "./farmLayout";
export type FarmSelection =
  | { kind: "plot"; idx: number }
  | { kind: "barn" }
  | null;
export interface FarmCameraControlState {
  yaw: number;
  targetYaw: number;
  pitch: number;
  targetPitch: number;
  dist: number;
  targetDist: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  desiredTargetX: number;
  desiredTargetY: number;
  desiredTargetZ: number;
}
export interface HerbalFarmSceneProps {
  scopedSiteKey: string | null;
  selection: FarmSelection;
  onSelectPlot: (idx: number) => void;
  onSelectBarn: () => void;
  camRef: React.MutableRefObject<FarmCameraControlState>;
  isDragGestureRef: React.MutableRefObject<boolean>;
  wateredPlotsRef: React.MutableRefObject<Record<number, number>>;
  labelAnchorsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  now: number;
}
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _projVec = new THREE.Vector3();
const _goldTipColor = new THREE.Color("#facc15");
const _emeraldReadyColor = new THREE.Color("#10b981");
const _stemBaseColor = new THREE.Color("#2d6a3e");
interface PlotSnapshot {
  strain?: string;
  start?: number;
  planted?: number;
  end?: number;
  yield?: number;
}
function getFarmStateFromStore(scopedSiteKey: string | null) {
  const st = useGame.getState();
  const p = st.player;
  const farmState = scopedSiteKey ? p?.facility_sites?.farm?.[scopedSiteKey] || { plots: [], stash: {}, up: {} } : p?.farm || { plots: [], stash: {}, up: {} };
  return {farmState, plots: (farmState.plots || []) as PlotSnapshot[], strains: st.config?.strains || [],};
}
function ContactBlob({position, size, texture, opacity = 0.52,}: {position: [number, number, number]; size: [number, number]; texture: THREE.CanvasTexture; opacity?: number;}) {return (<mesh position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}> <planeGeometry args={size} /> <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} /> </mesh>);}
function CameraRig({camRef, labelAnchorsRef,}: {camRef: React.MutableRefObject<FarmCameraControlState>; labelAnchorsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;}) {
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
    const aspectBoost = aspect < 0.9 ? THREE.MathUtils.clamp(0.92 / aspect, 1.0, 1.58) : 1.0;
    const effDist = c.dist * aspectBoost;
    const horiz = Math.cos(c.pitch) * effDist;
    const x = c.targetX + Math.sin(c.yaw) * horiz;
    const y = c.targetY + Math.sin(c.pitch) * effDist;
    const z = c.targetZ + Math.cos(c.yaw) * horiz;
    camera.position.set(x, y, z);
    camera.lookAt(c.targetX, c.targetY, c.targetZ);
    camera.updateMatrixWorld();
    const anchors = labelAnchorsRef.current;
    const halfW = size.width * 0.5;
    const halfH = size.height * 0.5;
    const barnEl = anchors.barn;
    if (barnEl) {
      _projVec.set(BARN_POS[0], BARN_POS[1] + 2.85, BARN_POS[2]);
      const dist = camera.position.distanceTo(_projVec);
      _projVec.project(camera);
      if (_projVec.z > 1) {barnEl.style.opacity = "0";} else {
        const [sx, sy] = clampBadgeCoords(_projVec.x * halfW + halfW, -_projVec.y * halfH + halfH, size.width, size.height, 44, 72, 84);
        const s = Math.max(0.84, Math.min(1.08, 1.16 - dist * 0.011));
        barnEl.style.opacity = "1";
        barnEl.style.zIndex = String(Math.max(2, Math.min(90, Math.round((1 - _projVec.z) * 90))));
        barnEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${s.toFixed(3)})`;
      }
    }
    for (let i = 0; i < FARM_PLOT_SLOTS.length; i++) {
      const el = anchors[`plot_${i}`];
      if (!el) continue;
      const slot = FARM_PLOT_SLOTS[i];
      const ay = Number(el.dataset.ay || "1.05");
      _projVec.set(slot.x, slot.y + ay, slot.z);
      const dist = camera.position.distanceTo(_projVec);
      _projVec.project(camera);
      if (_projVec.z > 1) {el.style.opacity = "0";} else {
        const [sx, sy] = clampBadgeCoords(_projVec.x * halfW + halfW, -_projVec.y * halfH + halfH, size.width, size.height, 40, 72, 84);
        const s = Math.max(0.84, Math.min(1.08, 1.16 - dist * 0.011));
        el.style.opacity = "1";
        el.style.zIndex = String(Math.max(2, Math.min(90, Math.round((1 - _projVec.z) * 90))));
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${s.toFixed(3)})`;
      }
    }
  });
  return null;
}
function HillsideTerrain({textures, nightMode, geoBundle, matBundle,}: {textures: FarmTextureBundle; nightMode: boolean; geoBundle: FarmGeometries; matBundle: FarmMaterials;}) {
  const fencePostRef = useRef<THREE.InstancedMesh>(null);
  const fenceRailRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const posts = fencePostRef.current;
    const rails = fenceRailRef.current;
    if (!posts || !rails) return;
    FENCE_POSTS.forEach(([x, y, z], i) => {
      _dummy.position.set(x, y + 0.38, z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(0.12, 0.76, 0.12);
      _dummy.updateMatrix();
      posts.setMatrixAt(i, _dummy.matrix);
    });
    posts.instanceMatrix.needsUpdate = true;
    let railIdx = 0;
    for (let i = 0; i < FENCE_POSTS.length - 1; i++) {
      const a = FENCE_POSTS[i];
      const b = FENCE_POSTS[i + 1];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const dz = b[2] - a[2];
      const len = Math.hypot(dx, dz);
      if (Math.abs(dy) < 0.05 && len > 0.2 && len < 2.4) {
        const mx = (a[0] + b[0]) * 0.5;
        const my = a[1] + 0.48;
        const mz = (a[2] + b[2]) * 0.5;
        const angle = Math.atan2(dx, dz);
        _dummy.position.set(mx, my, mz);
        _dummy.rotation.set(0, angle, 0);
        _dummy.scale.set(0.06, 0.08, len);
        _dummy.updateMatrix();
        rails.setMatrixAt(railIdx++, _dummy.matrix);
      }
    }
    for (let i = railIdx; i < FENCE_POSTS.length; i++) {
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      rails.setMatrixAt(i, _dummy.matrix);
    }
    rails.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group>
      <mesh position={[0.2, -0.75, 0.3]} geometry={geoBundle.basePlinth} material={matBundle.lateriteDark} />
      <lineSegments position={[0.2, -0.75, 0.3]} geometry={geoBundle.basePlinthEdges} material={matBundle.edgeLine} />
      {TERRACES.map((t, idx) => {
        const slabHeight = 1.05 + idx * 1.05;
        const centerY = t.y - slabHeight * 0.5;
        return (
          <group key={t.id}>
            <mesh position={[t.xCenter, centerY, t.zCenter]} geometry={geoBundle.terraceSlabs[idx]} material={matBundle.laterite} />
            <lineSegments position={[t.xCenter, centerY, t.zCenter]} geometry={geoBundle.terraceSlabEdges[idx]} material={matBundle.edgeLine} />
            <mesh position={[t.xCenter, t.y + 0.015, t.zCenter]} rotation={[-Math.PI / 2, 0, 0]} material={matBundle.grass} > <planeGeometry args={[t.width - 0.25, t.depth - 0.25]} /> </mesh>
            <mesh position={[t.xCenter, t.y - 0.06, t.zCenter + t.depth * 0.5]} material={matBundle.timber} > <boxGeometry args={[t.width + 0.08, 0.16, 0.18]} /> </mesh>
          </group>
        );
      })}
      <mesh position={[6.15, 0.025, 4.85]} rotation={[-Math.PI / 2, 0, 0]} material={matBundle.lateritePath} > <planeGeometry args={[4.0, 4.4]} /> </mesh>
      <mesh position={[3.95, 0.026, 4.85]} rotation={[-Math.PI / 2, 0, 0]} material={matBundle.lateritePath} > <planeGeometry args={[1.15, 4.2]} /> </mesh>
      <mesh position={[3.95, 1.076, 0.2]} rotation={[-Math.PI / 2, 0, 0]} material={matBundle.lateritePath} > <planeGeometry args={[1.15, 4.2]} /> </mesh>
      <mesh position={[3.95, 2.126, -4.4]} rotation={[-Math.PI / 2, 0, 0]} material={matBundle.lateritePath} > <planeGeometry args={[1.15, 4.0]} /> </mesh>
      {[0, 1, 2, 3].map((step) => (
        <React.Fragment key={`stairs_${step}`}>
          <mesh position={[3.95, 0.14 + step * 0.26, 2.5 - step * 0.25]} material={matBundle.timberLight} > <boxGeometry args={[1.08, 0.14, 0.3]} /> </mesh>
          <mesh position={[3.95, 1.19 + step * 0.26, -2.0 - step * 0.25]} material={matBundle.timberLight} > <boxGeometry args={[1.08, 0.14, 0.3]} /> </mesh>
        </React.Fragment>
      ))}
      <instancedMesh ref={fencePostRef} args={[geoBundle.unitBox, matBundle.timber, FENCE_POSTS.length]} />
      <instancedMesh ref={fenceRailRef} args={[geoBundle.unitBox, matBundle.timberLight, FENCE_POSTS.length]} />
      <ContactBlob position={[BARN_POS[0], BARN_POS[1] + 0.03, BARN_POS[2]]} size={[4.4, 3.8]} texture={textures.contactBlob} opacity={nightMode ? 0.65 : 0.48} />
      <ContactBlob position={[PICKUP_POS[0], PICKUP_POS[1] + 0.03, PICKUP_POS[2]]} size={[2.6, 4.2]} texture={textures.contactBlob} opacity={nightMode ? 0.65 : 0.46} />
      <ContactBlob position={[WATER_TOWER_POS[0], WATER_TOWER_POS[1] + 0.03, WATER_TOWER_POS[2]]} size={[2.8, 2.8]} texture={textures.contactBlob} opacity={0.48} />
      <ContactBlob position={[WATCHTOWER_POS[0], WATCHTOWER_POS[1] + 0.03, WATCHTOWER_POS[2]]} size={[2.8, 2.8]} texture={textures.contactBlob} opacity={0.48} />
    </group>
  );
}
function DryingBarnStructure({nightMode, selected, onSelectBarn, isDragGestureRef, geoBundle, matBundle, greenhouseLevel,}: {nightMode: boolean; selected: boolean; onSelectBarn: () => void; isDragGestureRef: React.MutableRefObject<boolean>; geoBundle: FarmGeometries; matBundle: FarmMaterials; greenhouseLevel: number;}) {
  const lanternRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {if (lanternRef.current) {const pulse = nightMode ? 1.0 + Math.sin(clock.elapsedTime * 3.4) * 0.08 : 0.9; lanternRef.current.scale.setScalar(pulse);}});
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGestureRef.current) return;
    onSelectBarn();
  };
  return (
    <group>
      <group position={BARN_POS} onClick={handleClick} onPointerOver={() => {document.body.style.cursor = "pointer";}} onPointerOut={() => {document.body.style.cursor = "auto";}} >
        <mesh position={[0, 0.1, 0]} material={matBundle.concrete}><boxGeometry args={[3.5, 0.2, 3.1]} /></mesh>
        <mesh position={[0, 1.15, 0]} geometry={geoBundle.barnBody} material={matBundle.barnWall} />
        <lineSegments position={[0, 1.15, 0]} geometry={geoBundle.barnBodyEdges} material={selected ? matBundle.edgeGold : matBundle.edgeLine} />
        <mesh position={[0, 2.38, 0]} rotation={[0, 0, -0.14]} geometry={geoBundle.barnRoof} material={matBundle.corrugatedRoof} />
        <lineSegments position={[0, 2.38, 0]} rotation={[0, 0, -0.14]} geometry={geoBundle.barnRoofEdges} material={selected ? matBundle.edgeGold : matBundle.edgeLine} />
        <group rotation={[0, 0, -0.14]}><ObuasiRoofWeights y={2.48} offsets={[[-1.0, -0.95], [0.85, -0.75], [-0.65, 0.92], [1.05, 0.82],]} /></group>
        <mesh position={[-1.52, 1.05, 0]} material={matBundle.darkInterior}><boxGeometry args={[0.16, 1.56, 1.75]} /></mesh>
        {[[-1.54, 1.12, -1.35], [-1.54, 1.12, 1.35], [1.54, 1.12, -1.35], [1.54, 1.12, 1.35],].map(([px, py, pz], i) => (<mesh key={`barn_post_${i}`} position={[px, py, pz]} material={matBundle.timberLight}> <boxGeometry args={[0.16, 2.02, 0.16]} /> </mesh>))}
        <mesh position={[-1.58, 1.72, 0]} material={matBundle.timberLight}><boxGeometry args={[0.12, 0.1, 1.9]} /></mesh>
        {[-0.56, 0, 0.56].map((zOff, i) => (<mesh key={`bundle_${i}`} position={[-1.58, 1.44, zOff]} material={matBundle.driedHerb}> <coneGeometry args={[0.16, 0.46, 5]} /> </mesh>))}
        <mesh position={[-1.58, 0.36, 1.02]} material={matBundle.burlap}><boxGeometry args={[0.42, 0.32, 0.48]} /></mesh>
        <mesh position={[-1.54, 0.64, 1.04]} rotation={[0, 0.25, 0]} material={matBundle.burlap}><boxGeometry args={[0.34, 0.26, 0.38]} /></mesh>
        <mesh position={[0, 1.32, 1.4]} material={matBundle.timberLight}><boxGeometry args={[1.65, 0.68, 0.08]} /></mesh>
        <mesh position={[0, 1.32, 1.43]}><boxGeometry args={[1.45, 0.5, 0.06]} /><meshBasicMaterial color={nightMode ? "#fbbf24" : "#3a2e25"} /></mesh>
        <mesh position={[-1.72, 1.98, 0.82]} material={matBundle.metalDark}><boxGeometry args={[0.26, 0.06, 0.06]} /></mesh>
        <mesh ref={lanternRef} position={[-1.82, 1.84, 0.82]}><octahedronGeometry args={[0.15, 0]} /><meshBasicMaterial color={nightMode ? "#fef08a" : "#9c824e"} /></mesh>
        <mesh position={[-1.72, 1.98, -0.82]} material={matBundle.metalDark}><boxGeometry args={[0.26, 0.06, 0.06]} /></mesh>
        <mesh position={[-1.82, 1.84, -0.82]}><octahedronGeometry args={[0.14, 0]} /><meshBasicMaterial color={nightMode ? "#fef08a" : "#9c824e"} /></mesh>
        {nightMode && !useGraphicsStore.getState().lowGraphics && (<pointLight position={[-2.15, 1.85, 0.2]} color="#ffb74d" intensity={10.5} distance={12.5} decay={1.8} />)}
        {selected && (
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}> <ringGeometry args={[2.15, 2.36, 4]} /> <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} side={THREE.DoubleSide} /> </mesh>
        )}
      </group>
      {greenhouseLevel > 0 && (<group position={GREENHOUSE_POS}> <PolyforkModel id={POLYFORK_MODELS.greenhouse} fitHeight={2.5} rotationY={-Math.PI / 2} nightGlow={nightMode ? 0.55 : 0} /> </group>)}
    </group>
  );
}
function WaterAndSecurityProps({nightMode, geoBundle, matBundle,}: {nightMode: boolean; geoBundle: FarmGeometries; matBundle: FarmMaterials;}) {
  const floodlightBeamRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {if (floodlightBeamRef.current && nightMode) {floodlightBeamRef.current.rotation.y = 0.55 + Math.sin(clock.elapsedTime * 0.45) * 0.42;}});
  return (
    <group>
      <group position={WATER_TOWER_POS}>
        {[[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58],].map(([lx, lz], i) => (<mesh key={`wt_leg_${i}`} position={[lx, 0.9, lz]} material={matBundle.metalDark}> <boxGeometry args={[0.12, 1.8, 0.12]} /> </mesh>))}
        <mesh position={[0, 1.82, 0]} geometry={geoBundle.towerDeck} material={matBundle.timber} />
        <lineSegments position={[0, 1.82, 0]} geometry={geoBundle.towerDeckEdges} material={matBundle.edgeLine} />
        <group position={[0, 1.88, 0]} scale={1.75}><PolytankStructure x={0} y={0} z={0} color="#065f46" /></group>
        <mesh position={[0, 3.25, 0]} material={matBundle.emeraldAccent}><cylinderGeometry args={[0.64, 0.64, 0.14, 10]} /></mesh>
        <mesh position={[0.76, 1.0, 0.42]} material={matBundle.metalDark}><cylinderGeometry args={[0.06, 0.06, 2.0, 6]} /></mesh>
      </group>
      <group position={WATCHTOWER_POS}>
        <PolyforkModel id={POLYFORK_MODELS.lookoutTower} fitHeight={4.1} rotationY={0.7} nightGlow={nightMode ? 0.65 : 0} />
        <group ref={floodlightBeamRef} position={[0, 3.85, 0]} rotation={[0, 0.55, 0]}>
          <mesh position={[0.35, 0, 0]} material={matBundle.metalDark}><boxGeometry args={[0.26, 0.18, 0.28]} /></mesh>
          <mesh position={[0.5, 0, 0]}><boxGeometry args={[0.06, 0.14, 0.22]} /><meshBasicMaterial color={nightMode ? "#fef08a" : "#cbd5e1"} /></mesh>
          {nightMode && (
            <>
              <mesh position={[3.4, -1.65, 0]} rotation={[0, 0, 1.08]} >
                <coneGeometry args={[2.15, 7.2, 12, 1, true]} />
                <meshBasicMaterial color="#fef3c7" transparent opacity={0.14} depthWrite={false} side={THREE.DoubleSide} />
              </mesh>
              {!useGraphicsStore.getState().lowGraphics && (<pointLight position={[2.4, -0.4, 0]} color="#fef08a" intensity={4.2} distance={12} decay={2} />)}
            </>
          )}
        </group>
      </group>
      <group position={PICKUP_POS} rotation={[0, PICKUP_ROT_Y, 0]}>
        <PolyforkModel id={POLYFORK_MODELS.rangerPickup} fitLength={3.15} tint="#1e293b" tintStrength={0.35} nightGlow={nightMode ? 0.8 : 0} />
        {nightMode && (
          <>
            <mesh position={[-0.45, 0.45, 1.56]}><sphereGeometry args={[0.1, 6, 6]} /><meshBasicMaterial color="#fef08a" /></mesh>
            <mesh position={[0.45, 0.45, 1.56]}><sphereGeometry args={[0.1, 6, 6]} /><meshBasicMaterial color="#fef08a" /></mesh>
          </>
        )}
      </group>
    </group>
  );
}
function SwayingPalms({ nightMode }: { nightMode: boolean }) {
  const palmRefs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < PALM_SPOTS.length; i++) {
      const grp = palmRefs.current[i];
      if (!grp) continue;
      const ph = PALM_SPOTS[i].phase;
      grp.rotation.z = Math.sin(t * 1.15 + ph) * 0.045;
      grp.rotation.x = Math.cos(t * 0.85 + ph) * 0.03;
    }
  });
  return (
    <group>
      {PALM_SPOTS.map((spot, i) => (
        <group key={`palm_${i}`} ref={(el) => {palmRefs.current[i] = el;}} position={spot.pos} rotation={[0, spot.rotY, 0]} >
          <PolyforkModel id={POLYFORK_MODELS.palm} fitHeight={3.8 * spot.scale} tint={nightMode ? "#0f2e24" : undefined} tintStrength={nightMode ? 0.35 : 0} />
        </group>
      ))}
    </group>
  );
}
function AutonomousFarmhands({scopedSiteKey, textures,}: {scopedSiteKey: string | null; textures: FarmTextureBundle;}) {
  const agent0Ref = useRef<THREE.Group>(null);
  const agent1Ref = useRef<THREE.Group>(null);
  const pose0Ref = useRef({ pose: "walk", t0: 0 });
  const pose1Ref = useRef({ pose: "walk", t0: 0 });
  const patrolRef = useRef([{x: 4.5, z: 0.4, targetX: 2.35, targetZ: 4.1, waitLeft: 0.4, toBarn: false, plotCursor: 0,}, {x: 4.3, z: -1.4, targetX: -2.55, targetZ: -0.8, waitLeft: 1.6, toBarn: true, plotCursor: 1,},]);
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const { plots } = getFarmStateFromStore(scopedSiteKey);
    const refs = [agent0Ref.current, agent1Ref.current];
    const poses = [pose0Ref.current, pose1Ref.current];
    for (let i = 0; i < 2; i++) {
      const grp = refs[i];
      if (!grp) continue;
      const st = patrolRef.current[i];
      if (st.waitLeft > 0) {
        st.waitLeft -= dt;
        poses[i].pose = "idle";
        const y = getTerraceElevationAtZ(st.z);
        grp.position.set(st.x, y, st.z);
        continue;
      }
      const dx = st.targetX - st.x;
      const dz = st.targetZ - st.z;
      const dist = Math.hypot(dx, dz);
      const speed = i === 0 ? 1.55 : 1.35;
      if (dist < 0.25) {
        st.waitLeft = st.toBarn ? 1.8 : 2.6;
        poses[i].pose = "idle";
        poses[i].t0 = clock.elapsedTime;
        st.toBarn = !st.toBarn;
        if (st.toBarn) {st.targetX = BARN_POS[0] - 2.15; st.targetZ = BARN_POS[2] + (i === 0 ? 0.55 : -0.55);} else {
          const activeCount = Math.max(1, plots.length);
          const candidateIdx = Math.min(FARM_PLOT_SLOTS.length - 1, (st.plotCursor + i * 3) % activeCount);
          st.plotCursor = (st.plotCursor + 1) % activeCount;
          const slot = FARM_PLOT_SLOTS[candidateIdx];
          st.targetX = slot.x + 1.15;
          st.targetZ = slot.z;
        }
      } else {
        poses[i].pose = "walk";
        const step = Math.min(dist, speed * dt);
        st.x += (dx / dist) * step;
        st.z += (dz / dist) * step;
        const y = getTerraceElevationAtZ(st.z);
        grp.position.set(st.x, y, st.z);
        grp.rotation.y = Math.atan2(dx, dz);
      }
    }
  });
  return (
    <group>
      <group ref={agent0Ref} position={[4.5, 1.05, 0.4]}>
        <ContactBlob position={[0, 0.03, 0]} size={[0.85, 0.85]} texture={textures.contactBlob} opacity={0.45} />
        <group rotation={[0, -Math.PI / 2, 0]}><VoxelPerson look={FARMHAND_LOOKS[0]} pose="walk" poseRef={pose0Ref} scale={0.62} phase={0.3} /></group>
      </group>
      <group ref={agent1Ref} position={[4.3, 1.05, -1.4]}>
        <ContactBlob position={[0, 0.03, 0]} size={[0.85, 0.85]} texture={textures.contactBlob} opacity={0.45} />
        <group rotation={[0, -Math.PI / 2, 0]}><VoxelPerson look={FARMHAND_LOOKS[1]} pose="walk" poseRef={pose1Ref} scale={0.6} phase={2.1} /></group>
      </group>
    </group>
  );
}
function TerracedPlotSystem({scopedSiteKey, selection, onSelectPlot, isDragGestureRef, wateredPlotsRef, now, geoBundle, matBundle,}: {
  scopedSiteKey: string | null;
  selection: FarmSelection;
  onSelectPlot: (idx: number) => void;
  isDragGestureRef: React.MutableRefObject<boolean>;
  wateredPlotsRef: React.MutableRefObject<Record<number, number>>;
  now: number;
  geoBundle: FarmGeometries;
  matBundle: FarmMaterials;
}) {
  const player = useGame((s) => s.player);
  const config = useGame((s) => s.config);
  const farmState = scopedSiteKey ? player?.facility_sites?.farm?.[scopedSiteKey] || { plots: [], stash: {}, up: {} } : player?.farm || { plots: [], stash: {}, up: {} };
  const plots = (farmState.plots || []) as PlotSnapshot[];
  const unlockedCount = plots.length;
  const maxPlots = config.farm?.max_plots || 24;
  const cropFoliageRef = useRef<THREE.InstancedMesh>(null);
  const cropBudRef = useRef<THREE.InstancedMesh>(null);
  const lockedRockRef = useRef<THREE.InstancedMesh>(null);
  const lockedScrubRef = useRef<THREE.InstancedMesh>(null);
  const readyBeaconRef = useRef<THREE.InstancedMesh>(null);
  const waterMistRef = useRef<THREE.InstancedMesh>(null);
  const blueprintGlowRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const nowSec = Date.now() / 1000;
    const { plots: livePlots, strains } = getFarmStateFromStore(scopedSiteKey);
    const liveUnlocked = livePlots.length;
    const foliage = cropFoliageRef.current;
    const buds = cropBudRef.current;
    const rocks = lockedRockRef.current;
    const scrubs = lockedScrubRef.current;
    const beacons = readyBeaconRef.current;
    const mist = waterMistRef.current;
    if (blueprintGlowRef.current) {
      const pulse = 0.22 + (Math.sin(t * 3.4) * 0.5 + 0.5) * 0.26;
      const mat = blueprintGlowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = pulse;
    }
    for (let idx = 0; idx < FARM_PLOT_SLOTS.length; idx++) {
      const slot = FARM_PLOT_SLOTS[idx];
      const isUnlocked = idx < liveUnlocked;
      const isNextUnlock = idx === liveUnlocked;
      const pl = isUnlocked ? livePlots[idx] : null;
      const hasCrop = Boolean(pl && pl.strain);
      if (rocks && scrubs) {
        const showLocked = !isUnlocked && !isNextUnlock;
        for (let k = 0; k < 2; k++) {
          const instIdx = idx * 2 + k;
          if (!showLocked) {
            _dummy.position.set(0, -50, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            rocks.setMatrixAt(instIdx, _dummy.matrix);
            scrubs.setMatrixAt(instIdx, _dummy.matrix);
          } else {
            const ox = k === 0 ? -0.45 : 0.42;
            const oz = k === 0 ? -0.22 : 0.28;
            _dummy.position.set(slot.x + ox, slot.y + 0.14, slot.z + oz);
            _dummy.rotation.set(0.2 * k, idx * 0.9 + k, 0.1);
            _dummy.scale.set(0.32 + (idx % 3) * 0.06, 0.22, 0.28);
            _dummy.updateMatrix();
            rocks.setMatrixAt(instIdx, _dummy.matrix);
            _dummy.position.set(slot.x - ox * 0.85, slot.y + 0.22, slot.z + oz * 0.7);
            _dummy.rotation.set(0, idx * 1.3 + k, Math.sin(t * 1.4 + idx) * 0.04);
            _dummy.scale.set(0.34, 0.36, 0.34);
            _dummy.updateMatrix();
            scrubs.setMatrixAt(instIdx, _dummy.matrix);
          }
        }
      }
      let isReady = false;
      let progress = 0;
      let strainHex = "#22c55e";
      if (hasCrop && pl) {
        const startTs = Number(pl.start || pl.planted || nowSec);
        const endTs = Number(pl.end || startTs + 1);
        const totalSec = Math.max(1, endTs - startTs);
        const remainingSec = Math.max(0, endTs - nowSec);
        progress = THREE.MathUtils.clamp(1 - remainingSec / totalSec, 0.08, 1);
        isReady = remainingSec <= 0;
        const stMeta = strains.find((s) => s.id === pl.strain);
        if (stMeta?.color) strainHex = stMeta.color;
      }
      if (foliage && buds) {
        for (let c = 0; c < 6; c++) {
          const instIdx = idx * 6 + c;
          if (!hasCrop) {
            _dummy.position.set(0, -50, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            foliage.setMatrixAt(instIdx, _dummy.matrix);
            buds.setMatrixAt(instIdx, _dummy.matrix);
          } else {
            const [ox, oz] = CROP_OFFSETS[c];
            const hScale = 0.2 + progress * 0.92;
            const wScale = 0.24 + progress * 0.56;
            const swayZ = Math.sin(t * 2.1 + idx * 0.7 + c * 0.9) * (0.04 + progress * 0.05);
            const swayX = Math.cos(t * 1.7 + idx * 0.5 + c) * 0.03;
            const baseY = slot.y + PLOT_BED_H + 0.02;
            _dummy.position.set(slot.x + ox, baseY + hScale * 0.32, slot.z + oz);
            _dummy.rotation.set(swayX, idx * 0.8 + c * 1.1, swayZ);
            _dummy.scale.set(wScale, hScale, wScale);
            _dummy.updateMatrix();
            foliage.setMatrixAt(instIdx, _dummy.matrix);
            _color.set(strainHex).lerp(_stemBaseColor, isReady ? 0.15 : 0.45);
            foliage.setColorAt(instIdx, _color);
            if (progress > 0.52) {
              const budFactor = THREE.MathUtils.clamp((progress - 0.52) / 0.48, 0.15, 1);
              const readyPop = isReady ? 1.16 + Math.sin(t * 4.2 + c) * 0.08 : 0.82;
              _dummy.position.set(slot.x + ox, baseY + hScale * 0.68, slot.z + oz);
              _dummy.rotation.set(swayX, t * (isReady ? 0.8 : 0.15) + c, swayZ);
              _dummy.scale.setScalar(0.16 * budFactor * readyPop);
              _dummy.updateMatrix();
              buds.setMatrixAt(instIdx, _dummy.matrix);
              _color.set(strainHex).lerp(_goldTipColor, isReady ? 0.68 : 0.28);
              buds.setColorAt(instIdx, _color);
            } else {
              _dummy.position.set(0, -50, 0);
              _dummy.scale.set(0, 0, 0);
              _dummy.updateMatrix();
              buds.setMatrixAt(instIdx, _dummy.matrix);
            }
          }
        }
      }
      if (beacons) {
        if (isReady) {
          const bob = Math.sin(t * 3.8 + idx) * 0.14;
          _dummy.position.set(slot.x, slot.y + PLOT_BED_H + 1.38 + bob, slot.z);
          _dummy.rotation.set(0, t * 2.1 + idx, 0);
          _dummy.scale.set(0.24, 0.42, 0.24);
          _dummy.updateMatrix();
          beacons.setMatrixAt(idx, _dummy.matrix);
          beacons.setColorAt(idx, _emeraldReadyColor);
        } else {
          _dummy.position.set(0, -50, 0);
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          beacons.setMatrixAt(idx, _dummy.matrix);
        }
      }
      if (mist) {
        const wateredAt = wateredPlotsRef.current[idx] || 0;
        const age = nowSec - wateredAt;
        const activeMist = age >= 0 && age < 2.2;
        for (let m = 0; m < 3; m++) {
          const mIdx = idx * 3 + m;
          if (!activeMist) {
            _dummy.position.set(0, -50, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            mist.setMatrixAt(mIdx, _dummy.matrix);
          } else {
            const phase = (age * 1.4 + m * 0.33) % 1;
            const ang = m * 2.1 + t * 2.5;
            _dummy.position.set(slot.x + Math.cos(ang) * 0.48, slot.y + PLOT_BED_H + 0.25 + phase * 0.95, slot.z + Math.sin(ang) * 0.38);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.setScalar((1 - phase) * 0.11);
            _dummy.updateMatrix();
            mist.setMatrixAt(mIdx, _dummy.matrix);
          }
        }
      }
    }
    if (foliage) {foliage.instanceMatrix.needsUpdate = true; if (foliage.instanceColor) foliage.instanceColor.needsUpdate = true;}
    if (buds) {buds.instanceMatrix.needsUpdate = true; if (buds.instanceColor) buds.instanceColor.needsUpdate = true;}
    if (rocks) rocks.instanceMatrix.needsUpdate = true;
    if (scrubs) scrubs.instanceMatrix.needsUpdate = true;
    if (beacons) {beacons.instanceMatrix.needsUpdate = true; if (beacons.instanceColor) beacons.instanceColor.needsUpdate = true;}
    if (mist) mist.instanceMatrix.needsUpdate = true;
  });
  const handlePlotClick = (idx: number, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGestureRef.current) return;
    onSelectPlot(idx);
  };
  return (
    <group>
      {FARM_PLOT_SLOTS.map((slot) => {
        const isUnlocked = slot.idx < unlockedCount;
        const isNextUnlock = slot.idx === unlockedCount && unlockedCount < maxPlots;
        const pl = isUnlocked ? plots[slot.idx] : null;
        const strain = pl?.strain ? config.strains.find((s) => s.id === pl.strain) : null;
        const isEmpty = isUnlocked && !strain;
        const isReady = Boolean(strain && pl?.end && now >= pl.end);
        const isSelected = selection?.kind === "plot" && selection.idx === slot.idx;
        return (
          <group
            key={`plot_${slot.idx}`}
            position={[slot.x, slot.y, slot.z]}
            onClick={(e) => handlePlotClick(slot.idx, e)}
            onPointerOver={() => {document.body.style.cursor = "pointer";}}
            onPointerOut={() => {document.body.style.cursor = "auto";}}
          >
            <mesh position={[0, 0.36, 0]} visible={false}> <boxGeometry args={[PLOT_BED_W + 0.16, 0.72, PLOT_BED_D + 0.16]} /> <meshBasicMaterial transparent opacity={0} /> </mesh>
            {!isUnlocked && !isNextUnlock && (<mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} material={matBundle.lateritePath}> <planeGeometry args={[PLOT_BED_W * 0.92, PLOT_BED_D * 0.9]} /> </mesh>)}
            {isNextUnlock && (
              <group>
                <mesh ref={blueprintGlowRef} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} >
                  <planeGeometry args={[PLOT_BED_W, PLOT_BED_D]} />
                  <meshBasicMaterial color="#10b981" transparent opacity={0.42} depthWrite={false} />
                </mesh>
                <lineSegments position={[0, 0.16, 0]} geometry={geoBundle.bedEdges} material={matBundle.edgeEmerald} />
                {[[-PLOT_BED_W * 0.46, -PLOT_BED_D * 0.45], [PLOT_BED_W * 0.46, -PLOT_BED_D * 0.45], [-PLOT_BED_W * 0.46, PLOT_BED_D * 0.45], [PLOT_BED_W * 0.46, PLOT_BED_D * 0.45],].map(([cx, cz], ci) => (<mesh key={`bp_c_${ci}`} position={[cx, 0.22, cz]} material={matBundle.beaconMat}> <boxGeometry args={[0.1, 0.42, 0.1]} /> </mesh>))}
              </group>
            )}
            {isUnlocked && (
              <group>
                <mesh position={[0, PLOT_BED_H * 0.5, 0]} geometry={geoBundle.bedBox} material={matBundle.timber} />
                <lineSegments
                  position={[0, PLOT_BED_H * 0.5, 0]}
                  geometry={geoBundle.bedEdges}
                  material={isSelected ? matBundle.edgeGold : isReady ? matBundle.edgeEmerald : isEmpty ? matBundle.edgeSky : matBundle.edgeLine}
                />
                <mesh position={[0, PLOT_BED_H + 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} material={matBundle.tilledSoil} > <planeGeometry args={[PLOT_BED_W - 0.16, PLOT_BED_D - 0.16]} /> </mesh>
                {isEmpty && (
                  <mesh position={[0, PLOT_BED_H + 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[PLOT_BED_W - 0.18, PLOT_BED_D - 0.18]} />
                    <meshBasicMaterial color="#38bdf8" transparent opacity={isSelected ? 0.24 : 0.09} depthWrite={false} />
                  </mesh>
                )}
              </group>
            )}
          </group>
        );
      })}
      <instancedMesh ref={cropFoliageRef} args={[geoBundle.cropFoliage, matBundle.cropLambert, 24 * 6]} frustumCulled={false} />
      <instancedMesh ref={cropBudRef} args={[geoBundle.cropBud, matBundle.cropBudLambert, 24 * 6]} frustumCulled={false} />
      <instancedMesh ref={lockedRockRef} args={[geoBundle.rockGeo, matBundle.rockMat, 24 * 2]} frustumCulled={false} />
      <instancedMesh ref={lockedScrubRef} args={[geoBundle.scrubGeo, matBundle.scrubMat, 24 * 2]} frustumCulled={false} />
      <instancedMesh ref={readyBeaconRef} args={[geoBundle.crystalBeacon, matBundle.beaconMat, 24]} frustumCulled={false} />
      <instancedMesh ref={waterMistRef} args={[geoBundle.mistDrop, matBundle.mistMat, 24 * 3]} frustumCulled={false} />
    </group>
  );
}
interface FarmGeometries {
  unitBox: THREE.BoxGeometry;
  basePlinth: THREE.BoxGeometry;
  basePlinthEdges: THREE.EdgesGeometry;
  terraceSlabs: THREE.BoxGeometry[];
  terraceSlabEdges: THREE.EdgesGeometry[];
  bedBox: THREE.BoxGeometry;
  bedEdges: THREE.EdgesGeometry;
  barnBody: THREE.BoxGeometry;
  barnBodyEdges: THREE.EdgesGeometry;
  barnRoof: THREE.BoxGeometry;
  barnRoofEdges: THREE.EdgesGeometry;
  towerDeck: THREE.BoxGeometry;
  towerDeckEdges: THREE.EdgesGeometry;
  cropFoliage: THREE.ConeGeometry;
  cropBud: THREE.OctahedronGeometry;
  rockGeo: THREE.DodecahedronGeometry;
  scrubGeo: THREE.IcosahedronGeometry;
  crystalBeacon: THREE.OctahedronGeometry;
  mistDrop: THREE.OctahedronGeometry;
  dispose: () => void;
}
interface FarmMaterials {
  laterite: THREE.MeshLambertMaterial;
  lateriteDark: THREE.MeshLambertMaterial;
  lateritePath: THREE.MeshLambertMaterial;
  grass: THREE.MeshLambertMaterial;
  timber: THREE.MeshLambertMaterial;
  timberLight: THREE.MeshLambertMaterial;
  tilledSoil: THREE.MeshLambertMaterial;
  corrugatedRoof: THREE.MeshLambertMaterial;
  barnWall: THREE.MeshLambertMaterial;
  concrete: THREE.MeshLambertMaterial;
  metalDark: THREE.MeshLambertMaterial;
  darkInterior: THREE.MeshLambertMaterial;
  driedHerb: THREE.MeshLambertMaterial;
  burlap: THREE.MeshLambertMaterial;
  emeraldAccent: THREE.MeshLambertMaterial;
  cropLambert: THREE.MeshLambertMaterial;
  cropBudLambert: THREE.MeshLambertMaterial;
  rockMat: THREE.MeshLambertMaterial;
  scrubMat: THREE.MeshLambertMaterial;
  beaconMat: THREE.MeshBasicMaterial;
  mistMat: THREE.MeshBasicMaterial;
  edgeLine: THREE.LineBasicMaterial;
  edgeSky: THREE.LineBasicMaterial;
  edgeEmerald: THREE.LineBasicMaterial;
  edgeGold: THREE.LineBasicMaterial;
  dispose: () => void;
}
export default function HerbalFarmScene3D({scopedSiteKey, selection, onSelectPlot, onSelectBarn, camRef, isDragGestureRef, wateredPlotsRef, labelAnchorsRef, now,}: HerbalFarmSceneProps) {
  const player = useGame((s) => s.player);
  const farmState = scopedSiteKey ? player?.facility_sites?.farm?.[scopedSiteKey] || { plots: [], stash: {}, up: {} } : player?.farm || { plots: [], stash: {}, up: {} };
  const greenhouseLevel = Number(farmState?.up?.greenhouse || 0);
  const textures = useMemo(() => createFarmTextureBundle(), []);
  const geoBundle = useMemo<FarmGeometries>(() => {
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const basePlinth = new THREE.BoxGeometry(17.8, 1.5, 15.6);
    const basePlinthEdges = new THREE.EdgesGeometry(basePlinth, 25);
    const terraceSlabs = TERRACES.map((t, idx) => new THREE.BoxGeometry(t.width, 1.05 + idx * 1.05, t.depth));
    const terraceSlabEdges = terraceSlabs.map((g) => new THREE.EdgesGeometry(g, 25));
    const bedBox = new THREE.BoxGeometry(PLOT_BED_W, PLOT_BED_H, PLOT_BED_D);
    const bedEdges = new THREE.EdgesGeometry(bedBox, 25);
    const barnBody = new THREE.BoxGeometry(3.1, 1.95, 2.75);
    const barnBodyEdges = new THREE.EdgesGeometry(barnBody, 25);
    const barnRoof = new THREE.BoxGeometry(3.85, 0.14, 3.35);
    const barnRoofEdges = new THREE.EdgesGeometry(barnRoof, 25);
    const towerDeck = new THREE.BoxGeometry(1.55, 0.14, 1.55);
    const towerDeckEdges = new THREE.EdgesGeometry(towerDeck, 25);
    const cropFoliage = new THREE.ConeGeometry(0.36, 0.84, 5);
    const cropBud = new THREE.OctahedronGeometry(0.95, 0);
    const rockGeo = new THREE.DodecahedronGeometry(0.7, 0);
    const scrubGeo = new THREE.IcosahedronGeometry(0.65, 0);
    const crystalBeacon = new THREE.OctahedronGeometry(0.9, 0);
    const mistDrop = new THREE.OctahedronGeometry(0.75, 0);
    return {
      unitBox,
      basePlinth,
      basePlinthEdges,
      terraceSlabs,
      terraceSlabEdges,
      bedBox,
      bedEdges,
      barnBody,
      barnBodyEdges,
      barnRoof,
      barnRoofEdges,
      towerDeck,
      towerDeckEdges,
      cropFoliage,
      cropBud,
      rockGeo,
      scrubGeo,
      crystalBeacon,
      mistDrop,
      dispose: () => {
        unitBox.dispose();
        basePlinth.dispose();
        basePlinthEdges.dispose();
        terraceSlabs.forEach((g) => g.dispose());
        terraceSlabEdges.forEach((g) => g.dispose());
        bedBox.dispose();
        bedEdges.dispose();
        barnBody.dispose();
        barnBodyEdges.dispose();
        barnRoof.dispose();
        barnRoofEdges.dispose();
        towerDeck.dispose();
        towerDeckEdges.dispose();
        cropFoliage.dispose();
        cropBud.dispose();
        rockGeo.dispose();
        scrubGeo.dispose();
        crystalBeacon.dispose();
        mistDrop.dispose();
      },
    };
  }, []);
  const atmo = useEmpireAtmosphereState();
  const matBundle = useMemo<FarmMaterials>(() => {
    const laterite = new THREE.MeshLambertMaterial({ map: textures.lateriteEarth, color: "#c47d58" });
    const lateriteDark = new THREE.MeshLambertMaterial({ map: textures.lateriteEarth, color: "#8c4d2f" });
    const lateritePath = new THREE.MeshLambertMaterial({ map: textures.lateriteEarth, color: "#ab6845" });
    const grass = new THREE.MeshLambertMaterial({ map: textures.hillsideGrass, color: "#8ba66b" });
    const timber = new THREE.MeshLambertMaterial({ map: textures.timberPlank, color: "#b58b60" });
    const timberLight = new THREE.MeshLambertMaterial({ map: textures.timberPlank, color: "#c99f72" });
    const tilledSoil = new THREE.MeshLambertMaterial({ map: textures.tilledSoil, color: "#d1b79e" });
    const corrugatedRoof = new THREE.MeshLambertMaterial({ map: textures.corrugatedRoof, color: "#c9c3ba" });
    const barnWall = new THREE.MeshLambertMaterial({ map: textures.cinderblockWall, color: "#9c9489" });
    const concrete = new THREE.MeshLambertMaterial({ map: textures.dirtyConcrete, color: "#9c968d" });
    const metalDark = new THREE.MeshLambertMaterial({ color: "#32353b" });
    const darkInterior = new THREE.MeshLambertMaterial({ color: "#2d1f16" });
    const driedHerb = new THREE.MeshLambertMaterial({ color: "#658f28" });
    const burlap = new THREE.MeshLambertMaterial({ color: "#a88d62" });
    const emeraldAccent = new THREE.MeshLambertMaterial({ color: "#10b981" });
    const cropLambert = new THREE.MeshLambertMaterial({ color: "#ffffff" });
    const cropBudLambert = new THREE.MeshLambertMaterial({ color: "#ffffff" });
    const rockMat = new THREE.MeshLambertMaterial({ color: "#787168" });
    const scrubMat = new THREE.MeshLambertMaterial({ color: "#4e6d24" });
    const beaconMat = new THREE.MeshBasicMaterial({ color: "#34d399" });
    const mistMat = new THREE.MeshBasicMaterial({color: "#38bdf8", transparent: true, opacity: 0.85,});
    const edgeLine = new THREE.LineBasicMaterial({ color: "#181a20", transparent: true, opacity: 0.65 });
    const edgeSky = new THREE.LineBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.92 });
    const edgeEmerald = new THREE.LineBasicMaterial({ color: "#34d399", transparent: true, opacity: 1 });
    const edgeGold = new THREE.LineBasicMaterial({ color: "#fbbf24", transparent: true, opacity: 1 });
    return {
      laterite,
      lateriteDark,
      lateritePath,
      grass,
      timber,
      timberLight,
      tilledSoil,
      corrugatedRoof,
      barnWall,
      concrete,
      metalDark,
      darkInterior,
      driedHerb,
      burlap,
      emeraldAccent,
      cropLambert,
      cropBudLambert,
      rockMat,
      scrubMat,
      beaconMat,
      mistMat,
      edgeLine,
      edgeSky,
      edgeEmerald,
      edgeGold,
      dispose: () => {
        laterite.dispose();
        lateriteDark.dispose();
        lateritePath.dispose();
        grass.dispose();
        timber.dispose();
        timberLight.dispose();
        tilledSoil.dispose();
        corrugatedRoof.dispose();
        barnWall.dispose();
        concrete.dispose();
        metalDark.dispose();
        darkInterior.dispose();
        driedHerb.dispose();
        burlap.dispose();
        emeraldAccent.dispose();
        cropLambert.dispose();
        cropBudLambert.dispose();
        rockMat.dispose();
        scrubMat.dispose();
        beaconMat.dispose();
        mistMat.dispose();
        edgeLine.dispose();
        edgeSky.dispose();
        edgeEmerald.dispose();
        edgeGold.dispose();
      },
    };
  }, [textures]);
  useEffect(() => {
    return () => {
      geoBundle.dispose();
      matBundle.dispose();
      textures.dispose();
      document.body.style.cursor = "auto";
    };
  }, [geoBundle, matBundle, textures]);
  return (
    <>
      <EmpireSyncedAtmosphere />
      <CameraRig camRef={camRef} labelAnchorsRef={labelAnchorsRef} />
      <group>
        <HillsideTerrain textures={textures} nightMode={atmo.isNight} geoBundle={geoBundle} matBundle={matBundle} />
        <TerracedPlotSystem
          scopedSiteKey={scopedSiteKey}
          selection={selection}
          onSelectPlot={onSelectPlot}
          isDragGestureRef={isDragGestureRef}
          wateredPlotsRef={wateredPlotsRef}
          now={now}
          geoBundle={geoBundle}
          matBundle={matBundle}
        />
        <DryingBarnStructure
          nightMode={atmo.isNight}
          selected={selection?.kind === "barn"}
          onSelectBarn={onSelectBarn}
          isDragGestureRef={isDragGestureRef}
          geoBundle={geoBundle}
          matBundle={matBundle}
          greenhouseLevel={greenhouseLevel}
        />
        <WaterAndSecurityProps nightMode={atmo.isNight} geoBundle={geoBundle} matBundle={matBundle} />
        <ObuasiSodiumPole position={[3.6, 0.05, 5.4]} rotationY={-2.3} lampPower={atmo.lampPower} />
        <ObuasiSodiumPole position={[-6.4, 1.08, 1.8]} rotationY={0.4} lampPower={atmo.lampPower} />
        <ObuasiClutterCluster position={[6.9, 1.08, -2.5]} rotationY={0.4} variant="drums" />
        <ObuasiClutterCluster position={[3.1, 0.05, 6.2]} rotationY={-0.6} variant="jerrycans" />
        <ObuasiClutterCluster position={[-6.8, 0.05, 6.0]} rotationY={0.8} variant="tires_crates" />
        <ObuasiTarpLeanTo position={[5.7, 0.05, 3.1]} rotationY={-0.25} width={2.2} depth={1.8} height={1.65} tarpColor="#2e5678" />
        <ObuasiMudPuddle position={[2.2, 0.05, 4.9]} radius={1.2} isRaining={atmo.isRaining} />
        <ObuasiMudPuddle position={[-2.5, 0.05, 5.9]} radius={0.95} isRaining={atmo.isRaining} />
        <SwayingPalms nightMode={atmo.isNight} />
        <AutonomousFarmhands scopedSiteKey={scopedSiteKey} textures={textures} />
      </group>
      <EnvironmentalParticles3D preset="farm" weather={atmo.weather} isNight={atmo.isNight} nightFactor={atmo.nightFactor} center={[0, 1.8, 0]} />
    </>
  );
}
export function createInitialFarmCamera(): FarmCameraControlState {
  return {
    yaw: DEFAULT_ISO_YAW,
    targetYaw: DEFAULT_ISO_YAW,
    pitch: DEFAULT_ISO_PITCH,
    targetPitch: DEFAULT_ISO_PITCH,
    dist: DEFAULT_CAM_DIST,
    targetDist: DEFAULT_CAM_DIST,
    targetX: DIORAMA_CENTER[0],
    targetY: DIORAMA_CENTER[1],
    targetZ: DIORAMA_CENTER[2],
    desiredTargetX: DIORAMA_CENTER[0],
    desiredTargetY: DIORAMA_CENTER[1],
    desiredTargetZ: DIORAMA_CENTER[2],
  };
}
