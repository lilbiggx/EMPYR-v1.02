import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AlertTriangle, Crosshair, Flame, Shield, Skull, Zap } from "lucide-react";
import {
  PixelCanvas,
  Lights,
  Block,
  PAL,
  webglOk,
  asphaltSurfaceMaps,
  sidewalkSurfaceMaps,
  windowFacadeMat,
  storefrontNeonSignMat,
  contactShadowTexture,
  createSoftRayShaderMaterial,
} from "../three/pixel";
import { useGraphicsStore } from "../../store/graphics";
import VoxelPerson, { voxelLook } from "../three/VoxelPerson";
import { EnvironmentalParticles3D } from "../three/EnvironmentalParticles3D";
import { UniversalAAARig } from "../three/UniversalAAASceneKit";
import { Portrait } from "./v9";
import { playCombatImpactSfx, playWeaponAttackSfx, playCriticalHitSfx, playComboChainSfx } from "../../lib/sound";
import { resolveWeaponVfxProfile } from "../../store/slices/combatSlice";
import {
  createAlphaMaskedFoliageTextures,
  createCrackedRockDisplacementPBR,
  createCrossedFernCardGeometry,
  createFractalTreeGeometry,
  createHangingVineCardGeometry,
  createMossyBoulderGeometry,
  createProceduralBarkPBR,
  createProceduralWoodGrainPBR,
  createWaterfallFlowMapTexture,
} from "../../engine/aaa";
const _VFX_BOX = new THREE.BoxGeometry(1, 1, 1);
const _VFX_RING = new THREE.TorusGeometry(0.32, 0.036, 6, 16);
const _VFX_MAT_CACHE = new Map();
const STAGE_BG = "#161c2a";
const STAGE_CAMERA = { position: [0, 1.66, 5.15], fov: 36 };
const STAGE_CANVAS_STYLE = { height: "100%" };
function vfxMat(color, opacity = 1) {
  const key = `${color}_${opacity.toFixed(2)}`;
  let m = _VFX_MAT_CACHE.get(key);
  if (!m) {m = new THREE.MeshBasicMaterial({color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1,}); _VFX_MAT_CACHE.set(key, m);}
  return m;
}
export function classifyWeaponVisual(slot, nameOrId = "", equipped = true) {
  const s = slot || "primary";
  const key = String(nameOrId || "").toLowerCase();
  if (s === "primary") {
    if (key.includes("shot") || key.includes("pump") || key.includes("buck") || key.includes("remington") || key.includes("breach") || key.includes("dbl")) {return "shotgun";}
    if (key.includes("smg") || key.includes("uzi") || key.includes("mac") || key.includes("viper") || key.includes("draco") || key.includes("mp5")) {return "smg";}
    return "rifle";
  }
  if (s === "secondary") {
    if (key.includes("revolver") || key.includes("python") || key.includes("magnum") || key.includes("hawk") || key.includes("pierc") || key.includes("deagle")) {return "revolver";}
    if (key.includes("ghost") || key.includes("silenc") || key.includes("beretta") || key.includes("380") || key.includes("suppres")) {return "silenced";}
    return "pistol";
  }
  if (!equipped) return "fists";
  if (key.includes("knuckle") || key.includes("brass")) return "knuckles";
  if (key.includes("baton") || key.includes("stun") || key.includes("taser") || key.includes("shock") || key.includes("bat") || key.includes("club") || key.includes("chain")) {return "baton";}
  if (key.includes("stiletto") || key.includes("dagger") || key.includes("knife") || key.includes("shiv") || key.includes("switchblade")) {return "knife";}
  return "machete";
}
function slotToAttackPose(slot, isCombo = false) {
  if (slot === "primary") return "shoot_primary";
  if (slot === "secondary") return "shoot_secondary";
  return isCombo ? "melee_combo" : "melee_slash";
}
function CameraRig({ shake, focusXRef, hitStopUntil, suspenseRef, fovKickRef, rollRef }) {
  const { camera } = useThree();
  const base = useRef(null);
  const currentZ = useRef(5.15);
  const currentY = useRef(1.66);
  const currentLookX = useRef(0);
  const currentFov = useRef(36);
  const shakePhase = useRef(0);
  useFrame((state, delta) => {
    if (!base.current) {
      base.current = camera.position.clone();
      currentZ.current = base.current.z;
      currentY.current = base.current.y;
    }
    if (hitStopUntil.current > performance.now()) return;
    const dt = Math.min(0.08, delta || 0.016);
    const susp = suspenseRef?.current || {};
    const cNum = susp.countdownNum;
    const isHalftime = Boolean(susp.halftime);
    const level = Number(susp.level || 0);
    let targetZ = base.current.z;
    let targetY = base.current.y;
    if (cNum === 3) {targetZ = 4.78; targetY = 1.60;} else if (cNum === 2) {targetZ = 4.44; targetY = 1.52;} else if (cNum === 1) {targetZ = 4.10; targetY = 1.44;} else if (isHalftime) {targetZ = 4.35; targetY = 1.50;} else if (level >= 3) {targetZ = 4.56; targetY = 1.56;} else if (level >= 2) {targetZ = 4.82; targetY = 1.62;}
    const camRate = 1 - Math.exp(-dt * (cNum ? 6.2 : 4.2));
    currentZ.current += (targetZ - currentZ.current) * camRate;
    currentY.current += (targetY - currentY.current) * camRate;
    currentLookX.current += ((focusXRef.current || 0) - currentLookX.current) * (1 - Math.exp(-dt * 5.5));
    focusXRef.current *= Math.exp(-dt * 3.8);
    const kick = fovKickRef?.current || 0;
    const targetFov = 36 - kick;
    currentFov.current += (targetFov - currentFov.current) * (1 - Math.exp(-dt * 12));
    if (fovKickRef) {
      fovKickRef.current = kick * Math.exp(-dt * 8.5);
      if (Math.abs(fovKickRef.current) < 0.04) fovKickRef.current = 0;
    }
    if (Math.abs((camera.fov || 36) - currentFov.current) > 0.04) {
      camera.fov = currentFov.current;
      camera.updateProjectionMatrix();
    }
    const t = state.clock.elapsedTime;
    const swayAmp = cNum === 1 ? 0.05 : isHalftime ? 0.042 : level >= 2 || cNum ? 0.024 : 0.012;
    const swayX = Math.sin(t * 2.1) * swayAmp;
    const swayY = Math.cos(t * 1.6) * swayAmp * 0.5;
    shakePhase.current += dt * 52;
    const s = shake.current;
    const ox = s > 0.001 ? Math.sin(shakePhase.current * 1.15) * s : 0;
    const oy = s > 0.001 ? Math.cos(shakePhase.current * 1.75) * s * 0.72 : 0;
    camera.position.set(base.current.x + currentLookX.current * 0.45 + swayX + ox, currentY.current + swayY + oy, currentZ.current);
    camera.lookAt(currentLookX.current * 0.5, 0.96, 0.35);
    const rImp = rollRef?.current || 0;
    if (Math.abs(rImp) > 0.0005) {
      camera.rotation.z += rImp;
      if (rollRef) {
        rollRef.current = rImp * Math.exp(-dt * 11);
        if (Math.abs(rollRef.current) < 0.0005) rollRef.current = 0;
      }
    }
    shake.current = s * Math.exp(-dt * 12.5);
    if (shake.current < 0.001) shake.current = 0;
  });
  return null;
}
function SuspenseAtmosphere3D({ suspenseRef }) {
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const lightRef = useRef(null);
  useFrame((state) => {
    if (lowGraphics || !lightRef.current) return;
    const susp = suspenseRef?.current || {};
    const active = Boolean(susp.halftime || susp.countdownNum || (susp.level || 0) >= 2);
    if (!active) {lightRef.current.intensity = 0; return;}
    const t = state.clock.elapsedTime;
    const pulse = 0.55 + 0.45 * Math.sin(t * (susp.countdownNum === 1 ? 10 : susp.halftime ? 4.8 : 6.2));
    lightRef.current.intensity = (susp.halftime ? 2.8 : susp.countdownNum === 1 ? 3.2 : 1.9) * pulse;
    lightRef.current.color.set(susp.criticalSide === "us" || susp.countdownNum === 1 ? "#ef4444" : susp.halftime ? "#f59e0b" : "#dc2626");
  });
  if (lowGraphics) return null;
  return <pointLight ref={lightRef} position={[0, 2.8, 1.9]} distance={9} decay={2} intensity={0} color="#ef4444" />;
}
const ARENA_BUILDINGS = [
  { x: -5.0, h: 3.4, c: "#2b303a", trim: "#1b2029", cols: 4, rows: 3, seed: 11, sign: { label: "OBUASI GOLD", textHex: "#f5a623", borderHex: "#fbbf24" } },
  { x: -2.55, h: 4.5, c: "#343a46", trim: "#222732", cols: 4, rows: 4, seed: 23, sign: null },
  { x: 0.0, h: 2.9, c: "#383e4a", trim: "#242934", cols: 4, rows: 2, seed: 37, sign: { label: "MAKOLA CLUB", textHex: "#38bdf8", borderHex: "#f43f5e" } },
  { x: 2.5, h: 4.0, c: "#2e333e", trim: "#1e222b", cols: 4, rows: 3, seed: 53, sign: null },
  { x: 5.0, h: 3.2, c: "#353b47", trim: "#232833", cols: 4, rows: 3, seed: 71, sign: { label: "NIGHT MARKET", textHex: "#34d399", borderHex: "#f5a623" } },
];

function Street() {
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const puddleMatRef = useRef(null);
  const assets = useMemo(() => {
    const woodPBR = createProceduralWoodGrainPBR(128, 731);
    const rockPBR = createCrackedRockDisplacementPBR(128, 4109);
    const barkPBR = createProceduralBarkPBR(128, 1847);
    const foliage = createAlphaMaskedFoliageTextures(128);
    const flowMap = createWaterfallFlowMapTexture(128);
    const tree = createFractalTreeGeometry(1337, { baseRadius: 0.08, trunkLength: 0.72, maxDepth: 3, radialSegments: 5 });
    const leafGeo = new THREE.PlaneGeometry(0.46, 0.46);
    const fernGeo = createCrossedFernCardGeometry(0.42, 0.62);
    const vineGeo = createHangingVineCardGeometry(0.55, 1.05);
    const boulderGeo = createMossyBoulderGeometry(0.36, 2, 5509);
    const asphaltMaps = asphaltSurfaceMaps();
    const sidewalkMaps = sidewalkSurfaceMaps();
    const contactShadowTex = contactShadowTexture();
    const asphaltMat = new THREE.MeshPhysicalMaterial({
      color: "#222731",
      map: asphaltMaps.map,
      bumpMap: asphaltMaps.bumpMap,
      bumpScale: 0.028,
      roughnessMap: asphaltMaps.roughnessMap,
      roughness: 0.44,
      metalness: 0.08,
      clearcoat: 0.56,
      clearcoatRoughness: 0.18,
      reflectivity: 0.78,
    });
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: "#7e8592",
      map: sidewalkMaps.map,
      bumpMap: sidewalkMaps.bumpMap,
      bumpScale: 0.02,
      roughnessMap: sidewalkMaps.roughnessMap,
      roughness: 0.84,
      metalness: 0.04,
    });
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const lampConeMat = createSoftRayShaderMaterial("#fde68a", 0.19);
    const woodMat = new THREE.MeshStandardMaterial({ map: woodPBR.map, normalMap: woodPBR.normalMap, roughnessMap: woodPBR.roughnessMap, roughness: 0.78 });
    const rockMat = new THREE.MeshStandardMaterial({ map: rockPBR.map, normalMap: rockPBR.normalMap, roughnessMap: rockPBR.roughnessMap, displacementMap: rockPBR.displacementMap, displacementScale: 0.06, vertexColors: true, roughness: 0.88 });
    const barkMat = new THREE.MeshStandardMaterial({ map: barkPBR.map, normalMap: barkPBR.normalMap, roughnessMap: barkPBR.roughnessMap, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ map: foliage.leafClusterMap, color: "#bef264", alphaTest: 0.44, side: THREE.DoubleSide, roughness: 0.72 });
    const fernMat = new THREE.MeshStandardMaterial({ map: foliage.fernFrondMap, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.74 });
    const vineMat = new THREE.MeshStandardMaterial({ map: foliage.hangingVineMap, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.74 });
    const lampMat = new THREE.MeshStandardMaterial({ color: "#fef08a", emissive: "#f59e0b", emissiveIntensity: 3.6, roughness: 0.14, toneMapped: false });
    const puddleMat = new THREE.ShaderMaterial({
      uniforms: { tFlowMap: { value: flowMap }, uTime: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "uniform sampler2D tFlowMap; uniform float uTime; varying vec2 vUv; void main(){ vec2 c=(vUv-0.5)*2.0; float d=length(c); float mask=1.0-smoothstep(0.62,0.98,d); if(mask<0.02) discard; vec2 f=(texture2D(tFlowMap,vUv).rg*2.0-1.0); float rip=0.5+0.5*sin(d*24.0-uTime*4.2+dot(f,vec2(8.0))); vec3 col=mix(vec3(0.05,0.09,0.16),vec3(0.38,0.58,0.82),rip*0.46); gl_FragColor=vec4(col,mask*0.52); }",
      transparent: true,
      depthWrite: false,
    });
    const facadeMats = ARENA_BUILDINGS.map((b, idx) =>
      windowFacadeMat(`arena_facade_${idx}`, {
        cols: b.cols,
        rows: b.rows,
        warmBias: 0.72,
        coolBias: 0.24,
        litRatio: 0.56,
        glassHex: "#2e5d8e",
        mullionHex: "#94a3b8",
        seed: b.seed,
      })
    );
    const signMats = ARENA_BUILDINGS.map((b) =>
      b.sign ? storefrontNeonSignMat(b.sign.label, { textHex: b.sign.textHex, borderHex: b.sign.borderHex, bgHex: "#0b101b", emissiveIntensity: 2.3 }) : null
    );
    const leafMatrices = [];
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const q = new THREE.Quaternion();
    for (const a of tree.leafAnchors.slice(0, 24)) {
      q.setFromUnitVectors(up, a.direction);
      dummy.position.copy(a.position);
      dummy.quaternion.copy(q);
      dummy.rotateY(a.roll);
      dummy.scale.setScalar(a.scale * 0.85);
      dummy.updateMatrix();
      leafMatrices.push(dummy.matrix.clone());
    }
    const buildCanopy = () => {
      const im = new THREE.InstancedMesh(leafGeo, leafMat, leafMatrices.length);
      leafMatrices.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true;
      return im;
    };
    const canopyL = buildCanopy();
    const canopyR = buildCanopy();
    return {
      woodPBR, rockPBR, barkPBR, foliage, flowMap, tree, leafGeo, fernGeo, vineGeo, boulderGeo,
      asphaltMat, sidewalkMat, contactShadowMat, lampConeMat,
      woodMat, rockMat, barkMat, leafMat, fernMat, vineMat, lampMat, puddleMat,
      facadeMats, signMats, canopyL, canopyR,
    };
  }, []);
  useEffect(() => {
    return () => {
      assets.woodPBR.dispose();
      assets.rockPBR.dispose();
      assets.barkPBR.dispose();
      assets.foliage.dispose();
      assets.flowMap.dispose();
      assets.tree.trunkGeometry.dispose();
      assets.leafGeo.dispose();
      assets.fernGeo.dispose();
      assets.vineGeo.dispose();
      assets.boulderGeo.dispose();
      assets.asphaltMat.dispose();
      assets.sidewalkMat.dispose();
      assets.contactShadowMat.dispose();
      assets.lampConeMat.dispose();
      assets.woodMat.dispose();
      assets.rockMat.dispose();
      assets.barkMat.dispose();
      assets.leafMat.dispose();
      assets.fernMat.dispose();
      assets.vineMat.dispose();
      assets.lampMat.dispose();
      assets.puddleMat.dispose();
      assets.canopyL.dispose();
      assets.canopyR.dispose();
    };
  }, [assets]);
  useFrame(({ clock }) => {
    if (puddleMatRef.current) puddleMatRef.current.uniforms.uTime.value = clock.elapsedTime;
  });
  const renderFlankTree = (x, z, rotY, s, canopy) => (
    <group position={[x, 0.06, z]} rotation={[0, rotY, 0]} scale={s}>
      <mesh geometry={assets.tree.trunkGeometry} material={assets.barkMat} castShadow={!lowGraphics} receiveShadow />
      <primitive object={canopy} />
      <mesh geometry={assets.fernGeo} material={assets.fernMat} position={[0.24, 0.02, 0.22]} />
      <mesh geometry={assets.vineGeo} material={assets.vineMat} position={[-0.14, 1.05, 0.16]} scale={0.62} />
    </group>
  );
  return (
    <>
      {/* Wet clearcoat PBR asphalt street */}
      <mesh position={[0, -0.05, 0]} material={assets.asphaltMat} receiveShadow>
        <boxGeometry args={[14, 0.1, 6]} />
      </mesh>
      {Array.from({ length: 7 }).map((_, k) => (<Block key={k} p={[-6 + k * 2, 0.01, 1.4]} s={[0.9, 0.016, 0.08]} c={PAL.asphaltLine} outline={false} />))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0.52]}>
        <planeGeometry args={[3.1, 1.45]} />
        <primitive ref={puddleMatRef} object={assets.puddleMat} attach="material" />
      </mesh>
      {/* Grounded contact shadows beneath both fighters */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.78, 0.012, 0.6]} material={assets.contactShadowMat}>
        <planeGeometry args={[0.92, 0.92]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.78, 0.012, 0.6]} material={assets.contactShadowMat}>
        <planeGeometry args={[0.92, 0.92]} />
      </mesh>
      {/* Textured stone sidewalk + concrete curb bevel */}
      <mesh position={[0, 0.06, -1.6]} material={assets.sidewalkMat} receiveShadow>
        <boxGeometry args={[14, 0.12, 1.2]} />
      </mesh>
      <Block p={[0, 0.075, -0.99]} s={[14, 0.05, 0.06]} c="#94a3b8" outline={false} />
      {[-2.4, -1.2, 0, 1.2, 2.4].map((rx) => (
        <mesh key={rx} position={[rx, 0.36, -1.06]} material={assets.woodMat} castShadow={!lowGraphics} receiveShadow>
          <boxGeometry args={[0.06, 0.52, 0.06]} />
        </mesh>
      ))}
      <mesh position={[0, 0.6, -1.06]} material={assets.woodMat} castShadow={!lowGraphics} receiveShadow>
        <boxGeometry args={[5.0, 0.05, 0.06]} />
      </mesh>
      {/* Architectural multi-story facades with clearcoat windows, cornice trims & neon signs */}
      {ARENA_BUILDINGS.map((b, k) => (
        <group key={k} position={[b.x, 0, -3]}>
          <Block p={[0, b.h / 2, 0]} s={[2.32, b.h, 1.24]} c={b.c} />
          <Block p={[0, b.h + 0.08, 0.02]} s={[2.44, 0.14, 1.32]} c={b.trim} outline={false} />
          <mesh position={[0, b.h * 0.56, 0.635]} material={assets.facadeMats[k]}>
            <planeGeometry args={[1.92, Math.max(1.2, b.h * 0.68)]} />
          </mesh>
          {assets.signMats[k] && (
            <mesh position={[0, 1.08, 0.65]} material={assets.signMats[k]}>
              <planeGeometry args={[1.55, 0.36]} />
            </mesh>
          )}
        </group>
      ))}
      {!lowGraphics && renderFlankTree(-2.75, -1.25, 0.3, 0.92, assets.canopyL)}
      {!lowGraphics && renderFlankTree(2.8, -1.25, 2.1, 0.88, assets.canopyR)}
      <mesh geometry={assets.boulderGeo} material={assets.rockMat} position={[-2.2, 0.14, -1.18]} scale={0.78} castShadow={!lowGraphics} receiveShadow />
      <mesh geometry={assets.boulderGeo} material={assets.rockMat} position={[2.25, 0.14, -1.15]} scale={0.72} rotation={[0.2, 1.4, 0]} castShadow={!lowGraphics} receiveShadow />
      <mesh position={[-3.2, 0.3, 0.6]} material={assets.woodMat} castShadow={!lowGraphics} receiveShadow>
        <boxGeometry args={[0.9, 0.5, 0.5]} />
      </mesh>
      <Block p={[3.4, 0.35, 0.4]} s={[0.6, 0.7, 0.6]} c="#3f4a3a" />
      {/* Dual streetlamps with volumetric light cones & warm fixtures */}
      {[-1.75, 1.75].map((lx) => (
        <group key={lx} position={[lx, 0, -1.85]}>
          <Block p={[0, 1.15, 0]} s={[0.08, 2.3, 0.08]} c="#2d333f" outline={false} />
          <Block p={[0, 2.28, 0.22]} s={[0.1, 0.08, 0.48]} c="#2d333f" outline={false} />
          <mesh position={[0, 2.22, 0.36]} material={assets.lampMat}>
            <boxGeometry args={[0.3, 0.08, 0.22]} />
          </mesh>
          {!lowGraphics && (
            <>
              <mesh position={[0, 1.12, 0.38]} material={assets.lampConeMat}>
                <coneGeometry args={[0.92, 2.15, 16, 1, true]} />
              </mesh>
              <pointLight position={[0, 2.05, 0.42]} color="#ffcf75" intensity={1.9} distance={5.6} decay={2} />
            </>
          )}
        </group>
      ))}
    </>
  );
}
function AnimatedCombatVfx3D({ vfxState, knockbackRef, hitStopUntil }) {
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const muzzleRef = useRef(null);
  const flashLightRef = useRef(null);
  const shellRef = useRef(null);
  const projRefs = useRef([]);
  const sparkRefs = useRef([]);
  const slashGroupRef = useRef(null);
  const shockRingRef = useRef(null);
  const dodgeGroupRef = useRef(null);
  const startAtRef = useRef(0);
  useEffect(() => {if (vfxState) {startAtRef.current = performance.now();}}, [vfxState]);
  useFrame((_, delta) => {
    if (hitStopUntil.current > performance.now()) return;
    const dt = Math.min(0.08, delta || 0.016);
    const decay = Math.exp(-dt * 11.5);
    knockbackRef.current.us *= decay;
    knockbackRef.current.them *= decay;
    if (Math.abs(knockbackRef.current.us) < 0.002) knockbackRef.current.us = 0;
    if (Math.abs(knockbackRef.current.them) < 0.002) knockbackRef.current.them = 0;
    if (!vfxState) return;
    const age = (performance.now() - startAtRef.current) / 1000;
    const dir = vfxState.attackerSide === "us" ? 1 : -1;
    const muzzleX = vfxState.attackerSide === "us" ? -0.26 : 0.26;
    const targetX = vfxState.attackerSide === "us" ? 0.72 : -0.72;
    const isGun = vfxState.slot === "primary" || vfxState.slot === "secondary";
    const kind = vfxState.weaponKind;
    if (muzzleRef.current && isGun) {
      const pulseHz = kind === "smg" ? 28 : kind === "rifle" ? 20 : kind === "pistol" ? 16 : 9;
      const muzzleLife = kind === "shotgun" || kind === "revolver" ? 0.16 : 0.24;
      const active = age < muzzleLife;
      const pulse = active ? Math.max(0.2, Math.abs(Math.sin(age * pulseHz * Math.PI))) * (1 - age / muzzleLife) : 0;
      const baseScale = kind === "shotgun" ? 1.45 : kind === "revolver" ? 1.25 : kind === "silenced" ? 0.48 : 0.92;
      muzzleRef.current.visible = active;
      muzzleRef.current.scale.setScalar(Math.max(0.01, baseScale * (0.55 + pulse * 0.95)));
      muzzleRef.current.rotation.z = age * 14 * dir;
      if (flashLightRef.current) {flashLightRef.current.intensity = active ? (kind === "silenced" ? 1.2 : 4.2) * pulse : 0;}
    } else if (flashLightRef.current) {flashLightRef.current.intensity = 0;}
    if (shellRef.current && isGun && kind !== "revolver") {
      const st = Math.min(1, age / 0.38);
      shellRef.current.visible = age < 0.38;
      shellRef.current.position.set(muzzleX - dir * (0.22 + st * 0.36), 1.16 + Math.sin(st * Math.PI) * 0.32 - st * st * 0.28, 0.74 + st * 0.18);
      shellRef.current.rotation.set(age * 18, age * 12, age * 22);
    }
    if (isGun) {
      const count = kind === "shotgun" ? 5 : kind === "smg" ? 4 : kind === "rifle" ? 3 : kind === "revolver" ? 1 : 2;
      for (let i = 0; i < count; i++) {
        const mesh = projRefs.current[i];
        if (!mesh) continue;
        const stagger = kind === "shotgun" ? 0 : i * (kind === "smg" ? 0.045 : kind === "rifle" ? 0.068 : 0.082);
        const pAge = age - stagger;
        const flight = kind === "revolver" ? 0.14 : kind === "shotgun" ? 0.15 : 0.13;
        const t = pAge / flight;
        if (t < 0 || t > 1.1) {mesh.visible = false; continue;}
        mesh.visible = true;
        const clamped = Math.min(1, t);
        const spreadY = kind === "shotgun" ? (i - 2) * 0.095 * clamped : ((i % 2) - 0.5) * 0.04;
        const spreadZ = kind === "shotgun" ? ((i % 3) - 1) * 0.06 * clamped : 0;
        mesh.position.set(muzzleX + (targetX - muzzleX) * clamped, 1.12 + spreadY, 0.66 + spreadZ);
      }
    }
    if (slashGroupRef.current && !isGun) {
      const slashT = Math.min(1, Math.max(0, (age - 0.04) / 0.24));
      slashGroupRef.current.visible = age >= 0.03 && age <= 0.34;
      const sweepAngle = (-1.15 + slashT * 2.35) * dir;
      slashGroupRef.current.rotation.set(0, 0, sweepAngle);
      const sScale = Math.sin(slashT * Math.PI);
      slashGroupRef.current.scale.set(0.7 + sScale * 0.55, 0.7 + sScale * 0.55, 1);
    }
    if (shockRingRef.current) {
      const ringT = Math.min(1, Math.max(0, (age - 0.07) / 0.28));
      const active = age >= 0.07 && age <= 0.36;
      shockRingRef.current.visible = active;
      const sc = 0.25 + ringT * 1.45;
      shockRingRef.current.scale.set(sc, sc, sc);
    }
    if (dodgeGroupRef.current && vfxState.isDodge) {
      const dT = Math.min(1, age / 0.34);
      dodgeGroupRef.current.visible = age < 0.34;
      dodgeGroupRef.current.position.x = targetX + dir * dT * 0.42;
    }
    const sparkStart = isGun ? 0.09 : 0.11;
    const sparkAge = age - sparkStart;
    const sparkT = Math.min(1, Math.max(0, sparkAge / 0.28));
    for (let i = 0; i < 6; i++) {
      const sm = sparkRefs.current[i];
      if (!sm) continue;
      if (sparkAge < 0 || sparkAge > 0.29 || vfxState.isDodge) {sm.visible = false; continue;}
      sm.visible = true;
      const ang = (i / 6) * Math.PI * 2 + 0.4;
      const radius = 0.08 + sparkT * (vfxState.armorShatter ? 0.52 : 0.36);
      sm.position.set(targetX + Math.cos(ang) * radius * 0.72 + dir * sparkT * 0.16, 1.08 + Math.sin(ang) * radius - sparkT * sparkT * 0.18, 0.76 + (i % 2 === 0 ? 0.06 : -0.04));
      const shrink = Math.max(0.01, 1 - sparkT * 0.92);
      sm.scale.setScalar(shrink);
    }
  });
  if (!vfxState) return null;
  const { slot, weaponKind, attackerSide, armorDeflect, armorShatter, stimActive, isDodge } = vfxState;
  const dir = attackerSide === "us" ? 1 : -1;
  const muzzleX = attackerSide === "us" ? -0.26 : 0.26;
  const targetX = attackerSide === "us" ? 0.72 : -0.72;
  const isGun = slot === "primary" || slot === "secondary";
  const tracerColor = weaponKind === "revolver" ? "#f87171" : weaponKind === "silenced" ? "#bae6fd" : weaponKind === "shotgun" ? "#fb923c" : weaponKind === "pistol" ? "#fef08a" : "#fbbf24";
  const sparkColorA = armorDeflect ? "#22d3ee" : weaponKind === "baton" ? "#38bdf8" : armorShatter || weaponKind === "revolver" ? "#ef4444" : weaponKind === "machete" || weaponKind === "knife" ? "#f43f5e" : "#fde047";
  const sparkColorB = armorDeflect ? "#f8fafc" : weaponKind === "baton" ? "#e0f2fe" : "#fb923c";
  const projCount = weaponKind === "shotgun" ? 5 : weaponKind === "smg" ? 4 : weaponKind === "rifle" ? 3 : weaponKind === "revolver" ? 1 : 2;
  const projLen = weaponKind === "revolver" ? 0.72 : weaponKind === "shotgun" ? 0.18 : weaponKind === "silenced" ? 0.56 : 0.44;
  const projThick = weaponKind === "revolver" ? 0.055 : weaponKind === "shotgun" ? 0.055 : weaponKind === "silenced" ? 0.022 : 0.036;
  return (
    <group>
      {isGun && (
        <>
          <group ref={muzzleRef} position={[muzzleX, 1.12, 0.66]}>
            <mesh geometry={_VFX_BOX} material={vfxMat(weaponKind === "silenced" ? "#7dd3fc" : "#f97316", 0.9)} scale={[0.24, 0.16, 0.16]} />
            <mesh geometry={_VFX_BOX} material={vfxMat(weaponKind === "silenced" ? "#f0f9ff" : "#fef08a", 0.95)} position={[dir * 0.08, 0, 0]} scale={[0.15, 0.11, 0.11]} />
            {weaponKind === "shotgun" && (<mesh geometry={_VFX_BOX} material={vfxMat("#fb923c", 0.65)} position={[dir * 0.18, 0, 0]} scale={[0.28, 0.28, 0.24]} />)}
          </group>
          {!lowGraphics && (<pointLight ref={flashLightRef} position={[muzzleX, 1.18, 0.95]} distance={4.2} decay={2} intensity={0} color={weaponKind === "silenced" ? "#7dd3fc" : "#fbbf24"} />)}
          {weaponKind !== "revolver" && (<mesh ref={shellRef} geometry={_VFX_BOX} material={vfxMat("#eab308", 1)} scale={[0.045, 0.022, 0.022]} visible={false} />)}
          {Array.from({ length: projCount }).map((_, i) => (
            <mesh key={`proj-${i}`} ref={(el) => {projRefs.current[i] = el;}} geometry={_VFX_BOX} material={vfxMat(tracerColor, 0.95)} scale={[projLen, projThick, projThick]} visible={false} />
          ))}
        </>
      )}
      {!isGun && (
        <group ref={slashGroupRef} position={[targetX - dir * 0.18, 1.08, 0.76]} visible={false}>
          {weaponKind === "baton" ? (
            <>
              <mesh geometry={_VFX_BOX} material={vfxMat("#38bdf8", 0.95)} position={[dir * 0.08, 0.22, 0]} rotation={[0, 0, 0.45]} scale={[0.055, 0.34, 0.055]} />
              <mesh geometry={_VFX_BOX} material={vfxMat("#e0f2fe", 1)} position={[dir * 0.20, 0.0, 0.02]} rotation={[0, 0, -0.55]} scale={[0.045, 0.32, 0.045]} />
              <mesh geometry={_VFX_BOX} material={vfxMat("#38bdf8", 0.95)} position={[dir * 0.10, -0.22, 0]} rotation={[0, 0, 0.42]} scale={[0.055, 0.30, 0.055]} />
            </>
          ) : weaponKind === "knife" ? (
            <>
              <mesh geometry={_VFX_BOX} material={vfxMat("#f8fafc", 0.95)} position={[dir * 0.14, 0.06, 0.02]} rotation={[0, 0, 0.68]} scale={[0.04, 0.62, 0.04]} />
              <mesh geometry={_VFX_BOX} material={vfxMat("#f43f5e", 0.9)} position={[dir * 0.16, -0.04, 0.02]} rotation={[0, 0, -0.68]} scale={[0.045, 0.58, 0.04]} />
            </>
          ) : weaponKind === "machete" ? (
            <>
              <mesh geometry={_VFX_BOX} material={vfxMat("#f43f5e", 0.85)} position={[dir * 0.12, 0.26, 0]} rotation={[0, 0, -0.45 * dir]} scale={[0.10, 0.32, 0.05]} />
              <mesh geometry={_VFX_BOX} material={vfxMat("#fef08a", 0.95)} position={[dir * 0.24, 0.0, 0.02]} scale={[0.12, 0.38, 0.05]} />
              <mesh geometry={_VFX_BOX} material={vfxMat("#ef4444", 0.85)} position={[dir * 0.12, -0.26, 0]} rotation={[0, 0, 0.45 * dir]} scale={[0.10, 0.32, 0.05]} />
            </>
          ) : (
            <>
              <mesh geometry={_VFX_BOX} material={vfxMat("#fde047", 0.92)} position={[dir * 0.16, 0.04, 0.03]} scale={[0.24, 0.24, 0.08]} />
              <mesh geometry={_VFX_BOX} material={vfxMat("#ffffff", 0.95)} position={[dir * 0.18, 0.04, 0.05]} scale={[0.14, 0.14, 0.06]} />
            </>
          )}
        </group>
      )}
      {(armorDeflect || armorShatter || weaponKind === "fists" || weaponKind === "knuckles" || weaponKind === "baton" || weaponKind === "shotgun") && !isDodge && (
        <mesh
          ref={shockRingRef}
          geometry={_VFX_RING}
          material={vfxMat(armorDeflect ? "#22d3ee" : weaponKind === "baton" ? "#38bdf8" : "#fde047", 0.82)}
          position={[targetX, 1.08, 0.78]}
          rotation={[0, dir * 0.35, 0]}
          visible={false}
        />
      )}
      {isDodge && (
        <group ref={dodgeGroupRef} position={[targetX, 1.05, 0.72]}>
          <mesh geometry={_VFX_BOX} material={vfxMat("#e0f2fe", 0.75)} position={[0, 0.20, 0]} scale={[0.42, 0.035, 0.035]} />
          <mesh geometry={_VFX_BOX} material={vfxMat("#7dd3fc", 0.75)} position={[0.06, 0.0, 0]} scale={[0.52, 0.04, 0.035]} />
          <mesh geometry={_VFX_BOX} material={vfxMat("#e0f2fe", 0.75)} position={[-0.04, -0.20, 0]} scale={[0.38, 0.035, 0.035]} />
        </group>
      )}
      {Array.from({ length: 6 }).map((_, idx) => (
        <mesh key={`sp-${idx}`} ref={(el) => {sparkRefs.current[idx] = el;}} geometry={_VFX_BOX} material={vfxMat(idx % 2 === 0 ? sparkColorA : sparkColorB, 1)} scale={[0.085, 0.085, 0.085]} visible={false} />
      ))}
      {stimActive && (<Block p={[-0.78, 0.48, 0.86]} s={[0.62, 0.82, 0.1]} c="#10b981" />)}
    </group>
  );
}
function FighterActor({ look, poseRef, facing, baseX, side, knockbackRef, activeWeapon }) {
  const grp = useRef(null);
  useFrame(() => {
    if (!grp.current) return;
    const kb = side === "us" ? knockbackRef.current.us : knockbackRef.current.them;
    grp.current.position.x = baseX + kb;
  });
  return (
    <group ref={grp} position={[baseX, 0, 0.6]}>
      <VoxelPerson
        look={look}
        poseRef={poseRef}
        facing={facing}
        position={[0, 0, 0]}
        activeSlot={activeWeapon?.slot || "primary"}
        activeWeaponKind={activeWeapon?.kind || "rifle"}
        activeWeaponColor={activeWeapon?.color || null}
      />
    </group>
  );
}
const DEF_POSE = { hit: "hit", block: "block", dodge: "dodge" };
export default function FightScene({us, them, beat, playing = true, usHpRaw = null, themHpRaw = null, maxHp = 330, themMaxHp = null, practiceMode = false, battle, height = 230, combatOverrides, roundLabel = null, suspense = null, hideFloats = false,}) {
  const usPose = useRef({ pose: "combat_idle", t0: 0, slot: "primary", weaponKind: "rifle" });
  const themPose = useRef({ pose: "combat_idle", t0: 0, slot: "primary", weaponKind: "rifle" });
  const shake = useRef(0);
  const focusXRef = useRef(0);
  const hitStopUntil = useRef(0);
  const fovKickRef = useRef(0);
  const rollRef = useRef(0);
  const comboStreakRef = useRef({ side: null, count: 0 });
  const knockbackRef = useRef({ us: 0, them: 0 });
  const suspenseRef = useRef(suspense || {});
  suspenseRef.current = suspense || {};
  const clockRef = useRef(null);
  const mountedRef = useRef(true);
  const timersRef = useRef(new Set());
  const [floats, setFloats] = useState([]);
  const [vfxState, setVfxState] = useState(null);
  const [suppressedSide, setSuppressedSide] = useState(null);
  const [comboHud, setComboHud] = useState(null);
  const [critFlash, setCritFlash] = useState(false);
  const [fallbackPose, setFallbackPose] = useState({ us: "idle", them: "idle" });
  const hasWebgl = useMemo(() => webglOk(), []);
  const initialUsWeapon = useMemo(() => {
    const slot = battle?.us?.activeSlot || "primary";
    const gearSlot = us?.gear?.[slot];
    const kind = battle?.us?.weaponKind || classifyWeaponVisual(slot, `${gearSlot?.id || ""} ${gearSlot?.name || ""}`, Boolean(gearSlot));
    return { slot, kind, color: gearSlot?.color || null };
  }, [battle?.us?.activeSlot, battle?.us?.weaponKind, us?.gear]);
  const initialThemWeapon = useMemo(() => {
    const slot = battle?.them?.activeSlot || "primary";
    const gearSlot = them?.gear?.[slot];
    const kind = battle?.them?.weaponKind || classifyWeaponVisual(slot, `${gearSlot?.id || ""} ${gearSlot?.name || ""}`, true);
    return { slot, kind, color: gearSlot?.color || null };
  }, [battle?.them?.activeSlot, battle?.them?.weaponKind, them?.gear]);
  const [usWeapon, setUsWeapon] = useState(initialUsWeapon);
  const [themWeapon, setThemWeapon] = useState(initialThemWeapon);
  useEffect(() => {setUsWeapon(initialUsWeapon); usPose.current = { ...usPose.current, slot: initialUsWeapon.slot, weaponKind: initialUsWeapon.kind };}, [initialUsWeapon.slot, initialUsWeapon.kind, initialUsWeapon.color]);
  useEffect(() => {setThemWeapon(initialThemWeapon); themPose.current = { ...themPose.current, slot: initialThemWeapon.slot, weaponKind: initialThemWeapon.kind };}, [initialThemWeapon.slot, initialThemWeapon.kind, initialThemWeapon.color]);
  const usLook = useMemo(() => voxelLook(us?.look || {}, us?.gear || {}), [us?.look, us?.gear]);
  const themLook = useMemo(() => ({...voxelLook(them?.look || {}, them?.gear || {}), top: them?.look?.outfit?.top ? mute(them.look.outfit.top) : PAL.bloodMuted,}), [them?.look, them?.gear]);
  const usVfxProfile = useMemo(() => {
    if (battle?.us?.vfxProfile) return battle.us.vfxProfile;
    const gKey = Object.values(us?.gear || {}) .map((g) => `${g?.id || ""} ${g?.name || ""}`) .join(" ");
    return resolveWeaponVfxProfile(gKey);
  }, [battle?.us?.vfxProfile, us?.gear]);
  const themVfxProfile = useMemo(() => {return battle?.them?.vfxProfile || "BALLISTIC_SUPPRESS";}, [battle?.them?.vfxProfile]);
  const usHasArmor = Boolean(battle?.us?.hasArmor);
  const themHasArmor = Boolean(battle?.them?.hasArmor);
  const now = () => clockRef.current?.elapsedTime || 0;
  const setPose = (ref, pose, extra = null) => {ref.current = { ...ref.current, ...(extra || {}), pose, t0: now() };};
  const clearAllTimers = () => {timersRef.current.forEach((id) => clearTimeout(id)); timersRef.current.clear();};
  const scheduleTimer = (fn, ms) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      if (!mountedRef.current) return;
      fn();
    }, Math.max(0, Math.round(ms)));
    timersRef.current.add(id);
    return id;
  };
  useEffect(() => {mountedRef.current = true; return () => {mountedRef.current = false; clearAllTimers();};}, []);
  useEffect(() => {
    if (!beat) return;
    if (beat.phase === "approach") {
      clearAllTimers();
      setPose(usPose, "combat_idle");
      setPose(themPose, "combat_idle");
      setFallbackPose({ us: "idle", them: "idle" });
      setVfxState(null);
      setSuppressedSide(null);
      setFloats([]);
      setComboHud(null);
      setCritFlash(false);
      comboStreakRef.current = { side: null, count: 0 };
      knockbackRef.current = { us: 0, them: 0 };
      shake.current = 0;
      fovKickRef.current = 0;
      rollRef.current = 0;
      focusXRef.current = 0;
      return;
    }
    if (beat.phase === "end" || beat.phase === "results") {
      clearAllTimers();
      if (beat.winner === "mutual_ko") {
        setPose(usPose, "down");
        setPose(themPose, "down");
        setFallbackPose({ us: "down", them: "down" });
      } else if (beat.winner === "draw") {
        setPose(usPose, "combat_idle");
        setPose(themPose, "combat_idle");
        setFallbackPose({ us: "idle", them: "idle" });
      } else {
        const won = beat.winner === "us";
        setPose(won ? usPose : themPose, "win");
        setPose(won ? themPose : usPose, "down");
        setFallbackPose(won ? { us: "win", them: "down" } : { us: "down", them: "win" });
      }
      setVfxState(null);
      setSuppressedSide(null);
      return;
    }
    const r = beat.r;
    if (!r) return;
    const attackerSide = r.a;
    const defenderSide = attackerSide === "us" ? "them" : "us";
    const atk = attackerSide === "us" ? usPose : themPose;
    const def = attackerSide === "us" ? themPose : usPose;
    const activeCrewMember = attackerSide === "us" && r.by ? (battle?.us?.crew || []).find((c) => c.name === r.by) : null;
    const activeProfile = r.vfxProfile || (attackerSide === "us" ? activeCrewMember?.vfxProfile || usVfxProfile : themVfxProfile);
    const defenderHasArmor = defenderSide === "us" ? usHasArmor : themHasArmor;
    const attackSlot = r.slot || (activeProfile === "BLUNT_KNOCKBACK" ? "melee" : activeProfile === "TACTICAL_STUN" ? "secondary" : "primary");
    const attackerGear = attackerSide === "us" ? us?.gear?.[attackSlot] : them?.gear?.[attackSlot];
    const attackWeaponKind =
      r.weaponKind ||
      classifyWeaponVisual(attackSlot, `${r.weaponName || ""} ${attackerGear?.id || ""} ${attackerGear?.name || ""}`, r.equipped !== undefined ? Boolean(r.equipped) : attackerSide === "them" || Boolean(attackerGear));
    const attackWeaponColor = r.weaponColor || attackerGear?.color || null;
    if (attackerSide === "us") {setUsWeapon({ slot: attackSlot, kind: attackWeaponKind, color: attackWeaponColor });} else {setThemWeapon({ slot: attackSlot, kind: attackWeaponKind, color: attackWeaponColor });}
    const isCombo = Boolean(r.move === "combo" || r.isFinisher);
    const attackPose = slotToAttackPose(attackSlot, isCombo);
    setPose(atk, attackPose, { slot: attackSlot, weaponKind: attackWeaponKind });
    setFallbackPose((prev) => ({...prev, [attackerSide]: attackSlot === "melee" ? "lunge" : "shoot",}));
    focusXRef.current = attackerSide === "us" ? 0.16 : -0.16;
    if (playing) {playWeaponAttackSfx(attackWeaponKind, {pan: attackerSide === "us" ? -0.26 : 0.26, isCrit: Boolean(r.kd || r.isCrit),});}
    const isMeleeAttack = attackSlot === "melee";
    const impactDelayMs = isMeleeAttack ? 210 : 120;
    const vfxStartDelayMs = isMeleeAttack ? 140 : 40;
    const isArmorDeflect = r.def === "block" || (defenderHasArmor && r.def === "hit" && (r.dmg || 0) < 18);
    const isArmorShatter = (activeProfile === "HEAVY_PIERCE" || attackWeaponKind === "revolver") && r.def === "hit";
    scheduleTimer(() => {
      const vfxId = `${beat.id}_vfx`;
      setVfxState({
        id: vfxId,
        slot: attackSlot,
        weaponKind: attackWeaponKind,
        profile: activeProfile,
        attackerSide,
        armorDeflect: isArmorDeflect,
        armorShatter: isArmorShatter,
        isDodge: r.def === "dodge",
        stimActive: (combatOverrides?.stimActiveUntilMs || 0) > Date.now(),
      });
      scheduleTimer(() => {setVfxState((prev) => (prev?.id === vfxId ? null : prev));}, 420);
    }, vfxStartDelayMs);
    scheduleTimer(() => {
      const ko = attackerSide === "us" ? (beat.them ?? 100) <= 0 : (beat.us ?? 100) <= 0;
      const isCritHit = Boolean(ko || r.kd || r.isCrit || isArmorShatter);
      setPose(def, ko || r.kd ? "down" : DEF_POSE[r.def] || "hit");
      setFallbackPose((prev) => ({...prev, [defenderSide]: ko || r.kd ? "down" : r.def === "block" ? "block" : r.def === "dodge" ? "dodge" : "hit",}));
      if (r.def === "hit") {
        if (comboStreakRef.current.side === attackerSide) {
          comboStreakRef.current.count += 1;
        } else {
          comboStreakRef.current = { side: attackerSide, count: 1 };
        }
        const streak = comboStreakRef.current.count;
        if (streak >= 2) {
          setComboHud({ side: attackerSide, count: streak });
          if (playing) playComboChainSfx(streak);
          scheduleTimer(() => setComboHud((prev) => (prev?.count === streak ? null : prev)), 950);
        }
      } else {
        comboStreakRef.current = { side: null, count: 0 };
      }
      if (playing) {
        const impactKind = ko || r.kd ? "ko" : r.def === "block" ? "block" : r.def === "dodge" ? "dodge" : isArmorShatter || r.isCrit ? "crit" : "hit";
        playCombatImpactSfx(impactKind, {pan: defenderSide === "us" ? -0.26 : 0.26, armorDeflect: isArmorDeflect,});
        if (isCritHit && r.def === "hit") {
          playCriticalHitSfx(defenderSide === "us" ? -0.26 : 0.26);
        }
      }
      if (isCritHit && r.def === "hit") {
        hitStopUntil.current = performance.now() + (ko ? 82 : 62);
        fovKickRef.current = ko ? 4.4 : 3.2;
        rollRef.current = (attackerSide === "us" ? 1 : -1) * (ko ? 0.048 : 0.032);
        knockbackRef.current[defenderSide] = defenderSide === "them" ? 0.4 : -0.4;
        shake.current = ko ? 0.24 : 0.18;
        setCritFlash(true);
        scheduleTimer(() => setCritFlash(false), 160);
      } else if ((isMeleeAttack || attackWeaponKind === "shotgun") && r.def === "hit") {
        hitStopUntil.current = performance.now() + 42;
        fovKickRef.current = 1.6;
        rollRef.current = (attackerSide === "us" ? 1 : -1) * 0.018;
        knockbackRef.current[defenderSide] = defenderSide === "them" ? 0.34 : -0.34;
        shake.current = 0.13;
      } else if (r.def === "hit") {
        knockbackRef.current[defenderSide] = defenderSide === "them" ? 0.15 : -0.15;
        shake.current = 0.085;
      } else if (r.def === "block") {
        knockbackRef.current[defenderSide] = defenderSide === "them" ? 0.10 : -0.10;
        shake.current = 0.06;
      }
      if (activeProfile === "BALLISTIC_SUPPRESS" && r.def !== "dodge") {setSuppressedSide(defenderSide); scheduleTimer(() => setSuppressedSide(null), 700);}
      const focusBoost = attackerSide === "us" && combatOverrides?.focusTargetId && r.def === "hit";
      const displayDmg = focusBoost ? Math.round((r.dmg || 0) * 1.3) : r.dmg || 0;
      const label = r.def === "hit" ? (isCritHit ? `CRIT −${displayDmg}` : `−${displayDmg}`) : r.def === "block" ? "0" : "—";
      const id = `${Date.now()}_${Math.random()}`;
      setFloats((f) => [...f.slice(-3), {id, side: defenderSide, label, crit: isCritHit || focusBoost, blocked: r.def === "block" || isArmorDeflect,},]);
      scheduleTimer(() => setFloats((f) => f.filter((x) => x.id !== id)), 860);
      if (!(ko || r.kd)) {scheduleTimer(() => {setPose(def, "combat_idle"); setFallbackPose((prev) => ({ ...prev, [defenderSide]: "idle" }));}, 400);}
    }, impactDelayMs);
    scheduleTimer(() => {if (atk.current.pose !== "win") {setPose(atk, "combat_idle"); setFallbackPose((prev) => ({ ...prev, [attackerSide]: "idle" }));}}, isCombo ? 880 : isMeleeAttack ? 680 : 580);
  }, [beat?.id]); // eslint-disable-line
  const usHp = Math.max(0, Math.min(100, beat?.us ?? 100));
  const themHp = Math.max(0, Math.min(100, beat?.them ?? 100));
  const usName = battle?.us?.name || "You";
  const themName = battle?.them?.boss || battle?.them?.name || "Rival";
  const isFocusLocked = Boolean(combatOverrides?.focusTargetId);
  const isStimActive = (combatOverrides?.stimActiveUntilMs || 0) > Date.now();
  return (
    <div className="comic-dark relative w-full overflow-hidden border border-zinc-800 bg-[#0B0E14]" style={{ height }} data-testid="fight-scene-3d" >
      {hasWebgl ? (
        <PixelCanvas
          pixel={1.0}
          fps={playing ? 60 : 24}
          continuous={playing}
          preserveDrawingBuffer
          ignoreCityPause
          clearColor={STAGE_BG}
          camera={STAGE_CAMERA}
          style={STAGE_CANVAS_STYLE}
          onCreated={(st) => {clockRef.current = st.clock;}}
        >
          <color attach="background" args={[STAGE_BG]} />
          <UniversalAAARig enablePostFX={playing} indoor />
          <CameraRig shake={shake} focusXRef={focusXRef} hitStopUntil={hitStopUntil} suspenseRef={suspenseRef} fovKickRef={fovKickRef} rollRef={rollRef} />
          <Lights keyPos={[-3, 6, 5]} character />
          <directionalLight position={[-3.6, 2.6, -1.8]} intensity={0.72} color="#f5a623" />
          <directionalLight position={[3.6, 2.4, -1.8]} intensity={0.68} color="#38bdf8" />
          <SuspenseAtmosphere3D suspenseRef={suspenseRef} />
          <fog attach="fog" args={[STAGE_BG, 9.5, 19.5]} />
          <Street />
          <FighterActor look={usLook} poseRef={usPose} facing={1} baseX={-0.78} side="us" knockbackRef={knockbackRef} activeWeapon={usWeapon} />
          <FighterActor look={themLook} poseRef={themPose} facing={-1} baseX={0.78} side="them" knockbackRef={knockbackRef} activeWeapon={themWeapon} />
          <AnimatedCombatVfx3D vfxState={vfxState} knockbackRef={knockbackRef} hitStopUntil={hitStopUntil} />
          <EnvironmentalParticles3D preset="arena" bounds={[14, 6, 14]} center={[0, 1.5, -0.4]} isNight={true} nightFactor={0.85} />
        </PixelCanvas>
      ) : (
        <div className="relative flex h-full w-full items-end justify-between overflow-hidden bg-gradient-to-b from-[#131722] via-[#1C212E] to-[#0D1016] px-6 pb-7 pt-12" data-testid="fight-scene-2d-fallback" >
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 border-t-2 border-zinc-700/70 bg-[#14171F]">
            <div className="absolute inset-x-6 top-6 flex justify-between gap-4"> {Array.from({ length: 5 }).map((_, i) => (<span key={i} className="h-1 flex-1 rounded-full bg-amber-400/50" />))} </div>
          </div>
          <div
            className={`relative z-10 flex flex-col items-center transition-transform duration-200 ${
              fallbackPose.us === "lunge"
                ? "translate-x-8 scale-105"
                : fallbackPose.us === "shoot"
                ? "-translate-x-1.5 scale-102"
                : fallbackPose.us === "hit" ? "-translate-x-3 rotate-[-5deg]" : fallbackPose.us === "down" ? "translate-y-4 rotate-[-18deg] opacity-65" : fallbackPose.us === "win" ? "-translate-y-1 scale-105" : ""
            }`}
          >
            <Portrait look={us?.look || {}} gender={us?.look?.gender || "male"} size={84} className="!rounded-[8px] !border-2 !border-[#F5A623] !bg-[#1A1F2B] shadow-[0_8px_18px_rgba(0,0,0,0.7)]" />
            <span className="mt-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[#F5A623]">{usName}</span>
          </div>
          {vfxState && (
            <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
              {vfxState.slot === "melee" ? (
                <div className={`h-14 w-3 rotate-[28deg] rounded-full ${vfxState.weaponKind === "baton" ? "bg-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.85)]" : "bg-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.85)]"}`} />
              ) : (
                <div
                  className={`h-1.5 w-28 rounded-full ${
                    vfxState.weaponKind === "silenced"
                      ? "bg-sky-200 shadow-[0_0_16px_rgba(125,211,252,0.8)]"
                      : vfxState.weaponKind === "revolver" ? "bg-rose-400 shadow-[0_0_20px_rgba(239,68,68,0.85)]" : "bg-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.85)]"
                  }`}
                />
              )}
            </div>
          )}
          <div
            className={`relative z-10 flex flex-col items-center transition-transform duration-200 ${
              fallbackPose.them === "lunge"
                ? "-translate-x-8 scale-105"
                : fallbackPose.them === "shoot"
                ? "translate-x-1.5 scale-102"
                : fallbackPose.them === "hit" ? "translate-x-3 rotate-[5deg]" : fallbackPose.them === "down" ? "translate-y-4 rotate-[18deg] opacity-65" : fallbackPose.them === "win" ? "-translate-y-1 scale-105" : ""
            }`}
          >
            <Portrait look={them?.look || {}} gender={them?.look?.gender || "male"} size={84} className="!rounded-[8px] !border-2 !border-rose-500 !bg-[#1A1F2B] shadow-[0_8px_18px_rgba(0,0,0,0.7)]" />
            <span className="mt-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-rose-400">{themName}</span>
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex gap-2 bg-gradient-to-b from-[#0c1018]/75 via-[#0c1018]/30 to-transparent p-1.5" data-testid="fight-hp" >
        <Hp name={usName} hp={usHp} rawHp={usHpRaw} maxHp={maxHp} color={usHp <= 25 ? "#ef4444" : PAL.gold} hasArmor={usHasArmor} practiceMode={practiceMode} />
        <Hp name={themName} hp={themHp} rawHp={themHpRaw} maxHp={themMaxHp ?? maxHp} color={PAL.blood} right hasArmor={themHasArmor} practiceMode={practiceMode} />
      </div>
      {isFocusLocked && playing && (
        <div
          className="pointer-events-none absolute right-[18%] top-[38%] flex h-6 w-6 items-center justify-center rounded border border-rose-500 bg-rose-950/90 text-rose-300 shadow-lg"
          data-testid="fight-focus-reticle"
          aria-label="Focus Locked"
        >
          <Crosshair className="h-3.5 w-3.5" />
        </div>
      )}
      {isStimActive && playing && (
        <div
          className="pointer-events-none absolute left-[14%] top-[38%] flex h-6 w-6 items-center justify-center rounded border border-emerald-500 bg-emerald-950/90 text-emerald-300 shadow-lg"
          data-testid="fight-stim-badge"
          aria-label="Stim Active"
        >
          <Zap className="h-3.5 w-3.5" />
        </div>
      )}
      {suppressedSide && playing && (
        <div
          className="pointer-events-none absolute top-[54%] flex h-6 w-6 items-center justify-center rounded border border-orange-500/75 bg-orange-950/90 text-orange-300"
          style={{ left: suppressedSide === "us" ? "16%" : "72%" }}
          aria-label="Suppressed"
        >
          <Flame className="h-3.5 w-3.5" />
        </div>
      )}
      {!hideFloats && floats.map((f) => (
        <span
          key={f.id}
          className={`fight-float pointer-events-none absolute top-[34%] font-mono text-base sm:text-lg font-black tabular-nums ${
            f.blocked ? "text-cyan-300" : f.crit ? "text-gold" : f.label.startsWith("−") ? "text-rose-200" : "text-sky-200"
          } drop-shadow-[0_2px_0_#000]`}
          style={{ left: f.side === "us" ? "20%" : "60%" }}
        >
          {f.label}
        </span>
      ))}
      {(() => {
        const suspLevel = Number(suspense?.level || 0);
        const isHalftime = Boolean(suspense?.halftime);
        const cNum = suspense?.countdownNum;
        const critSide = suspense?.criticalSide;
        const showEdgePulse = critSide === "us" || cNum === 1;
        if (!showEdgePulse) return null;
        const edgeColor = critSide === "us" || cNum === 1 ? "rgba(220, 38, 38, 0.34)" : isHalftime ? "rgba(217, 119, 6, 0.24)" : suspLevel >= 2 ? "rgba(185, 28, 28, 0.22)" : "transparent";
        return (
          <div aria-hidden="true" className="suspense-heartbeat-vignette pointer-events-none absolute inset-0 z-[5]" style={{background: `radial-gradient(ellipse at center, transparent 58%, ${edgeColor} 100%)`,}} />
        );
      })()}
      {critFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[6] transition-opacity duration-150"
          style={{ background: "radial-gradient(ellipse at center, rgba(251,191,36,0.16) 20%, rgba(245,158,11,0.34) 100%)" }}
        />
      )}
      {comboHud && playing && (
        <div
          className="pointer-events-none absolute top-11 z-[7] rounded border border-gold/70 bg-zinc-950/90 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-gold shadow-lg tabular-nums"
          style={{ left: comboHud.side === "us" ? "10px" : undefined, right: comboHud.side === "them" ? "10px" : undefined }}
          data-testid="fight-combo-badge"
        >
          {comboHud.count}x COMBO
        </div>
      )}
      {roundLabel && (
        <div
          className="pointer-events-none absolute left-2 bottom-2 z-[7] rounded-[3px] border border-zinc-700/80 bg-[#0E121B]/88 px-1.5 py-0.5 font-mono text-[10px] font-black tabular-nums text-zinc-200 shadow"
          data-testid="fight-round-badge"
        >
          {roundLabel}
        </div>
      )}
    </div>
  );
}
function Hp({ name, hp, rawHp, maxHp, color, right, hasArmor, practiceMode = false }) {
  const isDead = hp <= 0;
  const isCritical = !isDead && hp <= 25;
  const hpText = typeof rawHp === "number" && Number.isFinite(rawHp) ? `${Math.max(0, Math.round(rawHp))}/${maxHp}` : `${Math.round(hp)}`;
  return (
    <div className={`min-w-0 flex-1 ${right ? "text-right" : ""}`}>
      <div className={`flex items-center gap-1 ${right ? "justify-end" : "justify-start"}`} >
        <span className="truncate text-[10px] font-black uppercase text-zinc-100">{name}</span>
        {hasArmor && (<Shield className="h-2.5 w-2.5 text-cyan-300 shrink-0" title="Armor" />)}
      </div>
      <div className="mt-0.5 h-2 w-full border border-zinc-700 bg-zinc-950/95 overflow-hidden">
        <div className="h-full transition-[width] duration-200" style={{width: `${hp}%`, background: color, marginLeft: right ? "auto" : 0,}} />
      </div>
      <div className={`mt-0.5 flex items-center gap-1 font-mono text-[9.5px] font-bold tabular-nums ${right ? "justify-end" : "justify-start"}`} >
        <span className={isCritical || isDead ? "text-rose-300" : "text-zinc-300"}>{hpText}</span>
        {isDead ? (
          practiceMode ? <Zap className="h-3 w-3 text-amber-400 shrink-0" /> : <Skull className="h-3 w-3 text-rose-400 shrink-0" />
        ) : isCritical ? (
          <AlertTriangle className="h-3 w-3 text-rose-400 shrink-0" />
        ) : null}
      </div>
    </div>
  );
}
function mute(hex) {
  const n = parseInt(String(hex).replace("#", "").slice(0, 6), 16);
  if (Number.isNaN(n)) return PAL.bloodMuted;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, gr = (r + g + b) / 3;
  const k = 0.55;
  const m = (c) => Math.round(c * k + gr * (1 - k));
  return `#${((1 << 24) | (m(r) << 16) | (m(g) << 8) | m(b)) .toString(16) .slice(1)}`;
}
