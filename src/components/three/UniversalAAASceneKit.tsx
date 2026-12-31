import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Reflector } from "three/addons/objects/Reflector.js";
import { ObuasiPostProcessing } from "./ObuasiPostFX";
import { isSoftwareWebGL, LIVE_GRAPHICS_STATE } from "./liveGraphicsState";
import { useMapPerfProfile } from "./pixel";
import { bindSafeStudioEnvironment } from "../../lib/studioEnvironment";
import { useGraphicsStore } from "../../store/graphics";
import { useGame } from "../../store/game";
import {
  createAlphaMaskedFoliageTextures,
  createCrackedRockDisplacementPBR,
  createCrossedFernCardGeometry,
  createDisplacedCrackedCliffGeometry,
  createFractalTreeGeometry,
  createHangingVineCardGeometry,
  createMistParticleTexture,
  createMossyBoulderGeometry,
  createProceduralBarkPBR,
  createProceduralMossPBR,
  createProceduralWoodGrainPBR,
  createWaterfallFlowMapTexture,
  type AlphaMaskedFoliageTextures,
  type FractalTreeResult,
  type ProceduralPBRTextureSet,
} from "../../engine/aaa/natureShowcaseGenerators";
import { LIVE_AAA_LIGHTING } from "../../engine/aaa/lightingShadowsEngine";
import { LIVE_AAA_PERF } from "../../engine/aaa/performanceEngine";
import { useAAAQualityStore } from "../../engine/aaa/qualitySettings";

// ---------------------------------------------------------------------------
// Module-level Shared Procedural Asset Cache (instant compound switching, zero redundant CPU baking)
// ---------------------------------------------------------------------------

interface SharedAAANatureCache {
  rockPBR: ProceduralPBRTextureSet;
  woodPBR: ProceduralPBRTextureSet;
  barkPBR: ProceduralPBRTextureSet;
  mossPBR: ProceduralPBRTextureSet;
  foliage: AlphaMaskedFoliageTextures;
  flowMap: THREE.DataTexture;
  mistTex: THREE.DataTexture;
  fernGeo: THREE.BufferGeometry;
  vineGeo: THREE.BufferGeometry;
  leafCardGeo: THREE.BufferGeometry;
  rockOutcropGeo: THREE.BufferGeometry;
  boulderGeoA: THREE.BufferGeometry;
  boulderGeoB: THREE.BufferGeometry;
  fractalTrees: FractalTreeResult[];
}

let SHARED_NATURE_CACHE: SharedAAANatureCache | null = null;

export function getSharedAAANatureCache(): SharedAAANatureCache {
  if (SHARED_NATURE_CACHE) return SHARED_NATURE_CACHE;

  const rockPBR = createCrackedRockDisplacementPBR(192, 4109);
  const woodPBR = createProceduralWoodGrainPBR(192, 731);
  const barkPBR = createProceduralBarkPBR(192, 1847);
  const mossPBR = createProceduralMossPBR(192, 2903);
  const foliage = createAlphaMaskedFoliageTextures(192);
  const flowMap = createWaterfallFlowMapTexture(128);
  const mistTex = createMistParticleTexture(96);

  const fernGeo = createCrossedFernCardGeometry(0.54, 0.82);
  const vineGeo = createHangingVineCardGeometry(0.95, 1.85);
  const leafCardGeo = new THREE.PlaneGeometry(0.76, 0.76);
  const rockOutcropGeo = createDisplacedCrackedCliffGeometry(3.4, 2.35, 2.1, 18, 14, 4109, 0.34);
  const boulderGeoA = createMossyBoulderGeometry(0.68, 2, 5509);
  const boulderGeoB = createMossyBoulderGeometry(0.52, 2, 6131);

  const fractalTrees = [
    createFractalTreeGeometry(1337, {
      baseRadius: 0.14,
      trunkLength: 1.05,
      maxDepth: 3,
      radialSegments: 6,
      spreadAngle: 0.56,
      lengthDecay: 0.72,
      radiusDecay: 0.62,
    }),
    createFractalTreeGeometry(2741, {
      baseRadius: 0.125,
      trunkLength: 0.94,
      maxDepth: 3,
      radialSegments: 6,
      spreadAngle: 0.6,
      lengthDecay: 0.71,
      radiusDecay: 0.63,
    }),
    createFractalTreeGeometry(4093, {
      baseRadius: 0.115,
      trunkLength: 0.86,
      maxDepth: 3,
      radialSegments: 6,
      spreadAngle: 0.52,
      lengthDecay: 0.73,
      radiusDecay: 0.62,
    }),
  ];

  SHARED_NATURE_CACHE = {
    rockPBR,
    woodPBR,
    barkPBR,
    mossPBR,
    foliage,
    flowMap,
    mistTex,
    fernGeo,
    vineGeo,
    leafCardGeo,
    rockOutcropGeo,
    boulderGeoA,
    boulderGeoB,
    fractalTrees,
  };
  return SHARED_NATURE_CACHE;
}

// ---------------------------------------------------------------------------
// Custom Shaders (WebGL2 / Android Chrome GLSL ES Safe)
// ---------------------------------------------------------------------------

const COMPOUND_POOL_FLOW_REFLECTOR_SHADER = {
  name: "CompoundFlowReflectorShader",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    tFlowMap: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uNightFactor: { value: 0 },
    uUsePlanarRefl: { value: 1 },
    uUseFlowMap: { value: 1 },
    uUseFoam: { value: 1 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vProjUv;
    varying vec2 vPoolUv;
    varying vec3 vWorldPos;
    void main() {
      vPoolUv = uv;
      vProjUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform sampler2D tFlowMap;
    uniform float uTime;
    uniform float uNightFactor;
    uniform float uUsePlanarRefl;
    uniform float uUseFlowMap;
    uniform float uUseFoam;

    varying vec4 vProjUv;
    varying vec2 vPoolUv;
    varying vec3 vWorldPos;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float vNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbmRipple(vec2 p) {
      float v = 0.0;
      float a = 0.55;
      for (int i = 0; i < 3; i++) {
        v += vNoise(p) * a;
        p = p * 2.03 + vec2(13.7, 29.1);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 centered = (vPoolUv - vec2(0.5)) * 2.0;
      float edgeDist = length(centered);
      float poolMask = 1.0 - smoothstep(0.84, 0.99, edgeDist);
      if (poolMask < 0.01) discard;

      vec4 flowSample = texture2D(tFlowMap, vPoolUv);
      vec2 radialOut = length(centered) > 0.001 ? normalize(centered) : vec2(0.0, 1.0);
      vec2 flowVec = mix(radialOut * 0.48, (flowSample.rg * 2.0 - 1.0), 0.55) * uUseFlowMap;
      float flowTurb = flowSample.b;

      float cycle = uTime * 0.46;
      float p0 = fract(cycle);
      float p1 = fract(cycle + 0.5);
      float blend = abs(2.0 * p0 - 1.0);

      vec2 uv0 = vPoolUv * 6.0 - flowVec * p0 * 1.25;
      vec2 uv1 = vPoolUv * 6.0 - flowVec * p1 * 1.25;
      float h = mix(fbmRipple(uv0), fbmRipple(uv1), blend);
      float hx = mix(fbmRipple(uv0 + vec2(0.14, 0.0)), fbmRipple(uv1 + vec2(0.14, 0.0)), blend) - h;
      float hy = mix(fbmRipple(uv0 + vec2(0.0, 0.14)), fbmRipple(uv1 + vec2(0.0, 0.14)), blend) - h;

      float ring = sin(edgeDist * 28.0 - uTime * 5.2) * exp(-edgeDist * 2.4) * uUseFlowMap;
      vec3 N = normalize(vec3(-hx * 2.1 - ring * 0.14, 1.0, -hy * 2.1 - ring * 0.14));

      vec4 projUv = vProjUv;
      projUv.xy += N.xz * (0.026 + flowTurb * 0.018) * (0.35 + 0.65 * uUseFlowMap) * projUv.w;

      vec3 skyFallback = mix(vec3(0.32, 0.58, 0.68), vec3(0.06, 0.11, 0.20), uNightFactor);
      vec3 reflCol = uUsePlanarRefl > 0.5 ? texture2DProj(tDiffuse, projUv).rgb : skyFallback;

      vec3 shallow = mix(vec3(0.08, 0.46, 0.46), vec3(0.03, 0.15, 0.20), uNightFactor);
      vec3 deep = mix(vec3(0.02, 0.20, 0.26), vec3(0.01, 0.06, 0.11), uNightFactor);
      vec3 baseWater = mix(deep, shallow, smoothstep(0.25, 0.90, edgeDist));

      vec3 V = normalize(cameraPosition - vWorldPos);
      float ndotv = clamp(dot(N, V), 0.0, 1.0);
      float fresnel = 0.10 + 0.90 * pow(1.0 - ndotv, 3.4);
      float reflWeight = uUsePlanarRefl > 0.5 ? clamp(0.46 + fresnel * 0.48, 0.44, 0.92) : 0.25;

      vec3 col = mix(baseWater, reflCol, reflWeight);

      vec3 L = normalize(vec3(0.55, 0.78, 0.42));
      vec3 H = normalize(L + V);
      float spec = pow(max(0.0, dot(N, H)), 64.0) * (1.0 - uNightFactor * 0.55);
      col += vec3(1.12, 1.04, 0.88) * spec * 1.1;

      if (uUseFoam > 0.5) {
        float foamA = smoothstep(0.44, 0.78, fbmRipple(uv0 * 1.6));
        float foamB = smoothstep(0.44, 0.78, fbmRipple(uv1 * 1.6));
        float advFoam = mix(foamA, foamB, blend);
        float centerJet = exp(-edgeDist * edgeDist * 18.0);
        float rimFoam = smoothstep(0.72, 0.92, edgeDist) * (0.4 + 0.6 * advFoam);
        float foamMask = clamp(centerJet * 0.9 + rimFoam * 0.5 + max(0.0, ring) * 0.3, 0.0, 1.0);
        vec3 foamCol = mix(vec3(0.95, 0.98, 1.0), vec3(0.42, 0.52, 0.64), uNightFactor);
        col = mix(col, foamCol, foamMask * 0.82);
      }

      gl_FragColor = vec4(col, poolMask * 0.96);
    }
  `,
};

const VOLUMETRIC_BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const VOLUMETRIC_BEAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;

  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    float facing = abs(dot(normalize(vNormalW), V));
    float softEdge = pow(clamp(facing, 0.0, 1.0), 1.65);
    float vertFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
    float shimmer = 0.82 + 0.18 * sin(vUv.x * 12.566 + uTime * 0.65) * cos(vUv.y * 6.283 - uTime * 0.38);
    float alpha = softEdge * vertFade * shimmer * uIntensity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uColor * (0.95 + 0.25 * shimmer), alpha);
  }
`;

// ---------------------------------------------------------------------------
// 1. UniversalAAARig — Drop-in AAA Renderer, PMREM, PCSS, & PostFX Controller
// ---------------------------------------------------------------------------

export interface UniversalAAARigProps {
  /** Override weather string ("clear", "rain", "thunderstorm", etc.). Defaults to global game weather. */
  weather?: string;
  /** Enable full GTAO + Contact Shadows + Selective Bloom + AgX + CAS post-processing. Disable for frameloop="demand" canvases. */
  enablePostFX?: boolean;
  /** Studio PMREM environment reflection intensity (default 0.68). */
  envIntensity?: number;
  /** Override time-of-day hour (0..24). Defaults to global mapHour. */
  hourOverride?: number;
  /** Set true for indoor/nocturnal studio scenes so bloom/exposure stay calibrated cleanly. */
  indoor?: boolean;
}

export const UniversalAAARig = memo(function UniversalAAARig({
  weather,
  enablePostFX = true,
  envIntensity = 0.68,
  hourOverride,
  indoor = false,
}: UniversalAAARigProps) {
  const { gl, scene } = useThree();
  const perf = useMapPerfProfile();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const storeWeather = useGame((s) => s.mapWeather);
  const storeHour = useGame((s) => s.mapHour);

  const resolvedWeather = weather ?? storeWeather ?? "clear";
  const isSoft = perf.isSoft || lowGraphics || isSoftwareWebGL(gl);

  // Configure AgX tone mapping, sRGB output, and PCFSoftShadowMap + Studio PMREM
  useEffect(() => {
    gl.outputColorSpace = THREE.SRGBColorSpace;
    const agx = (THREE as unknown as { AgXToneMapping?: THREE.ToneMapping }).AgXToneMapping;
    gl.toneMapping = agx !== undefined ? agx : THREE.ACESFilmicToneMapping;
    if (gl.shadowMap) {
      gl.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    return bindSafeStudioEnvironment(gl, scene, {
      disabled: isSoft,
      intensity: envIntensity,
    });
  }, [gl, scene, isSoft, envIntensity]);

  // Continuously sync LIVE_GRAPHICS_STATE + LIVE_AAA_LIGHTING and apply live PCSS soft shadow settings
  // to every shadow-casting DirectionalLight in the current scene.
  const lightSyncTimerRef = useRef(0);
  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta || 0.016);
    const h = hourOverride !== undefined ? hourOverride : Number(storeHour ?? 14);
    const night = indoor
      ? 0.65
      : h < 5.5 || h >= 20.0
      ? 1.0
      : h < 7.2
      ? 1.0 - (h - 5.5) / 1.7
      : h >= 18.2
      ? (h - 18.2) / 1.8
      : 0.0;
    const dusk = indoor
      ? 0.2
      : (h >= 16.5 && h <= 19.5) || (h >= 5.2 && h <= 7.8)
      ? 0.72
      : 0.0;
    const isRain = resolvedWeather === "rain" || resolvedWeather === "thunderstorm";
    const isDrizzle = resolvedWeather === "drizzle";
    const isRainbow = resolvedWeather === "rainbow_clearing";

    LIVE_GRAPHICS_STATE.nightFactor = night;
    LIVE_GRAPHICS_STATE.duskFactor = dusk;
    LIVE_GRAPHICS_STATE.wetness = isRain ? 0.85 : isRainbow ? 0.60 : isDrizzle ? 0.55 : resolvedWeather === "fog" ? 0.24 : 0.08;
    LIVE_GRAPHICS_STATE.stormFlash =
      resolvedWeather === "thunderstorm"
        ? Math.max(0, Math.sin(state.clock.elapsedTime * 7.3) * 0.5 - 0.38) * 1.4
        : 0;

    // Update sun direction for Crepuscular Rays in post-FX
    const sunAngle = ((h - 6) / 12) * Math.PI;
    LIVE_AAA_LIGHTING.sunDirection
      .set(Math.cos(sunAngle) * 0.65, Math.max(0.28, Math.sin(sunAngle) * 0.85), 0.48)
      .normalize();

    // Throttle scene light traversal to ~3 Hz for zero CPU overhead
    lightSyncTimerRef.current += dt;
    if (lightSyncTimerRef.current >= 0.32) {
      lightSyncTimerRef.current = 0;
      const aaa = useAAAQualityStore.getState();
      const sw = aaa.switches;
      const params = aaa.getEffectiveParams();
      const pcssRadius = sw.pcss
        ? THREE.MathUtils.clamp(2.2 + params.pcssFilterTaps * 0.09, 2.2, 4.6)
        : 1.0;

      scene.traverse((obj) => {
        if ((obj as THREE.DirectionalLight).isDirectionalLight) {
          const dl = obj as THREE.DirectionalLight;
          if (dl.castShadow && dl.shadow) {
            dl.shadow.radius = pcssRadius;
            dl.shadow.bias = -0.00024;
            dl.shadow.normalBias = 0.022;
          }
        }
      });
    }
  });

  if (!enablePostFX || isSoft) return null;
  return <ObuasiPostProcessing weather={resolvedWeather} />;
});

// ---------------------------------------------------------------------------
// 2. FractalTreeMesh — Reusable Recursive Fractal Tree + Alpha-Masked Leaf Cards
// ---------------------------------------------------------------------------

export interface FractalTreeMeshProps {
  position?: [number, number, number];
  scale?: number;
  variant?: number;
  rotationY?: number;
  tint?: string;
  castShadow?: boolean;
}

export const FractalTreeMesh = memo(function FractalTreeMesh({
  position = [0, 0, 0],
  scale = 1,
  variant = 0,
  rotationY = 0,
  tint = "#d9f99d",
  castShadow = true,
}: FractalTreeMeshProps) {
  const perf = useMapPerfProfile();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const swFractal = useAAAQualityStore((s) => s.switches.foliage);
  const leafInstRef = useRef<THREE.InstancedMesh | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);

  const cache = useMemo(() => getSharedAAANatureCache(), []);
  const treeData = cache.fractalTrees[Math.abs(variant) % cache.fractalTrees.length];

  const barkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: cache.barkPBR.map,
        normalMap: cache.barkPBR.normalMap,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: cache.barkPBR.roughnessMap,
        roughness: 0.92,
        metalness: 0.02,
      }),
    [cache]
  );

  const leafMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: cache.foliage.leafClusterMap,
        color: new THREE.Color(tint),
        alphaTest: 0.44,
        side: THREE.DoubleSide,
        roughness: 0.72,
        metalness: 0.0,
      }),
    [cache, tint]
  );

  useEffect(() => {
    return () => {
      barkMat.dispose();
      leafMat.dispose();
    };
  }, [barkMat, leafMat]);

  const cardCount = treeData.leafAnchors.length * 2;

  useEffect(() => {
    const inst = leafInstRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion();
    let idx = 0;
    for (let i = 0; i < treeData.leafAnchors.length; i++) {
      const a = treeData.leafAnchors[i];
      quat.setFromUnitVectors(up, a.direction);
      for (let c = 0; c < 2; c++) {
        dummy.position.copy(a.position);
        dummy.quaternion.copy(quat);
        dummy.rotateY(a.roll + (c * Math.PI) / 2);
        dummy.rotateX(0.32 * (c === 0 ? 1 : -1));
        const s = a.scale * 0.92;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
  }, [treeData]);

  useFrame(({ clock }) => {
    if (!groupRef.current || lowGraphics || perf.isSoft) return;
    const t = clock.elapsedTime;
    const phase = position[0] * 0.37 + position[2] * 0.29 + variant;
    groupRef.current.rotation.z = Math.sin(t * 1.15 + phase) * 0.018;
    groupRef.current.rotation.x = Math.cos(t * 0.92 + phase) * 0.012;
  });

  if (lowGraphics || !swFractal) {
    return (
      <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
        <mesh position={[0, 0.55, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.07, 0.12, 1.1, 7]} />
          <meshStandardMaterial color="#5a422d" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.25, 0]} castShadow={castShadow} receiveShadow>
          <dodecahedronGeometry args={[0.58, 1]} />
          <meshStandardMaterial color="#166534" roughness={0.82} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={groupRef} position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh
        geometry={treeData.trunkGeometry}
        material={barkMat}
        castShadow={castShadow}
        receiveShadow
      />
      <instancedMesh
        ref={leafInstRef}
        args={[cache.leafCardGeo, leafMat, cardCount]}
        castShadow={castShadow && !perf.isMobile}
        receiveShadow
      />
    </group>
  );
});

// ---------------------------------------------------------------------------
// 3. CompoundAAANatureProps — Complete 11-Tech Outdoor Courtyard Sanctuary
// ---------------------------------------------------------------------------

export interface CompoundAAANaturePropsConfig {
  /** World-space anchor for the courtyard showcase garden (default clear perimeter pocket). */
  position?: [number, number, number];
  /** Uniform scale of the installation (default 1.0). */
  scale?: number;
  /** Y rotation in radians. */
  rotationY?: number;
  /** Optional accent color for glowing HDR brass/neon lanterns (default warm gold "#fbbf24"). */
  accentColor?: string;
  /** Show compact variant (e.g. smaller footprint for tight indoor/facility decks). */
  compact?: boolean;
  /** Show volumetric sunbeams (disable inside closed ceilings). */
  enableVolumetrics?: boolean;
}

export const CompoundAAANatureProps = memo(function CompoundAAANatureProps({
  position = [17.8, 0.02, 13.4],
  scale = 1.0,
  rotationY = -0.45,
  accentColor = "#fbbf24",
  compact = false,
  enableVolumetrics = true,
}: CompoundAAANaturePropsConfig) {
  const { gl } = useThree();
  const perf = useMapPerfProfile();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const isSoft = perf.isSoft || lowGraphics || isSoftwareWebGL(gl);

  const swDisplacement = useAAAQualityStore((s) => s.switches.displacement_mapping);
  const swPlanar = useAAAQualityStore((s) => s.switches.planar_reflections);
  const swFlow = useAAAQualityStore((s) => s.switches.flow_maps);
  const swParticles = useAAAQualityStore((s) => s.switches.gpu_particles);
  const swVolumetric = useAAAQualityStore(
    (s) => s.switches.volumetric_lighting || s.switches.god_rays
  );
  const swBloom = useAAAQualityStore((s) => s.switches.bloom);
  const swFoliage = useAAAQualityStore((s) => s.switches.foliage);

  const cache = useMemo(() => getSharedAAANatureCache(), []);

  // Materials (created per mount & cleanly disposed on unmount for React 19 StrictMode safety)
  const mats = useMemo(() => {
    const rockMat = new THREE.MeshStandardMaterial({
      map: cache.rockPBR.map,
      normalMap: cache.rockPBR.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: cache.rockPBR.roughnessMap,
      displacementMap: cache.rockPBR.displacementMap,
      displacementScale: 0.14,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
    });

    const mossBoulderMat = new THREE.MeshStandardMaterial({
      map: cache.mossPBR.map,
      normalMap: cache.mossPBR.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: cache.mossPBR.roughnessMap,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
    });

    const woodMat = new THREE.MeshStandardMaterial({
      map: cache.woodPBR.map,
      normalMap: cache.woodPBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: cache.woodPBR.roughnessMap,
      roughness: 0.78,
      metalness: 0.04,
    });

    const fernMat = new THREE.MeshStandardMaterial({
      map: cache.foliage.fernFrondMap,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.72,
      metalness: 0.0,
    });

    const vineMat = new THREE.MeshStandardMaterial({
      map: cache.foliage.hangingVineMap,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.74,
      metalness: 0.0,
    });

    const stoneRimMat = new THREE.MeshStandardMaterial({
      map: cache.rockPBR.map,
      normalMap: cache.rockPBR.normalMap,
      color: "#cbd5e1",
      roughness: 0.84,
      metalness: 0.06,
    });

    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: new THREE.Color(accentColor),
      emissiveIntensity: 3.4,
      roughness: 0.15,
      metalness: 0.05,
      toneMapped: false,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: "#b48a4e",
      roughness: 0.34,
      metalness: 0.82,
    });

    const shaftMat = new THREE.ShaderMaterial({
      vertexShader: VOLUMETRIC_BEAM_VERT,
      fragmentShader: VOLUMETRIC_BEAM_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.16 },
        uColor: { value: new THREE.Color("#fde68a") },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const mistMat = new THREE.PointsMaterial({
      map: cache.mistTex,
      color: "#e0f2fe",
      size: compact ? 0.62 : 0.85,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.NormalBlending,
      sizeAttenuation: true,
    });

    return {
      rockMat,
      mossBoulderMat,
      woodMat,
      fernMat,
      vineMat,
      stoneRimMat,
      lanternGlassMat,
      brassMat,
      shaftMat,
      mistMat,
    };
  }, [cache, accentColor, compact]);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // Toggle displacement scale live when user flips displacement switch
  useEffect(() => {
    mats.rockMat.displacementScale = swDisplacement ? 0.14 : 0.0;
    mats.rockMat.needsUpdate = true;
  }, [mats.rockMat, swDisplacement]);

  // Toggle HDR emissive intensity live when user flips bloom switch
  useEffect(() => {
    mats.lanternGlassMat.emissiveIntensity = swBloom ? 3.4 : 0.9;
    mats.lanternGlassMat.toneMapped = !swBloom;
    mats.lanternGlassMat.needsUpdate = true;
  }, [mats.lanternGlassMat, swBloom]);

  // Planar Reflection + Flow Map Courtyard Pool (Reflector)
  const poolHostRef = useRef<THREE.Group | null>(null);
  const reflectorRef = useRef<Reflector | null>(null);
  const fallbackWaterMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    const host = poolHostRef.current;
    if (!host) return;
    const poolRadius = compact ? 1.55 : 2.15;
    const poolGeo = new THREE.CircleGeometry(poolRadius, 32);

    if (isSoft) {
      const fbMat = new THREE.MeshStandardMaterial({
        color: "#0e7490",
        roughness: 0.14,
        metalness: 0.55,
      });
      const fbMesh = new THREE.Mesh(poolGeo, fbMat);
      fbMesh.rotation.x = -Math.PI / 2;
      fbMesh.receiveShadow = true;
      host.add(fbMesh);
      fallbackWaterMatRef.current = fbMat;
      return () => {
        host.remove(fbMesh);
        poolGeo.dispose();
        fbMat.dispose();
        fallbackWaterMatRef.current = null;
      };
    }

    const texRes = perf.isMobile ? 256 : 512;
    const refl = new Reflector(poolGeo, {
      clipBias: 0.003,
      textureWidth: texRes,
      textureHeight: texRes,
      color: 0x3b6e78,
      shader: COMPOUND_POOL_FLOW_REFLECTOR_SHADER,
    });
    refl.rotation.x = -Math.PI / 2;
    refl.receiveShadow = true;
    const reflMat = refl.material as THREE.ShaderMaterial;
    reflMat.transparent = true;
    reflMat.uniforms.tFlowMap.value = cache.flowMap;

    // Smart 60 FPS reflector cadence pacing: reuse cached reflection texture on skipped frames
    const baseOnBeforeRender = refl.onBeforeRender;
    let reflFrameCounter = 0;
    refl.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
      const skip = LIVE_AAA_PERF.reflectorFrameSkip || 1;
      if (reflFrameCounter > 0 && skip > 1 && reflFrameCounter % skip !== 0) {
        reflFrameCounter = (reflFrameCounter + 1) & 0xffff;
        return;
      }
      reflFrameCounter = (reflFrameCounter + 1) & 0xffff;
      baseOnBeforeRender.call(this, renderer, scene, camera, geometry, material, group);
    };

    host.add(refl);
    reflectorRef.current = refl;

    return () => {
      host.remove(refl);
      try {
        refl.dispose();
      } catch {
        // ignore if already disposed
      }
      poolGeo.dispose();
      reflectorRef.current = null;
    };
  }, [cache, compact, isSoft, perf.isMobile]);

  // Animated Mist & Spray Particle System
  const mistCount = compact ? 26 : 44;
  const mistGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(mistCount * 3);
    const seed = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) {
      const a = (i / mistCount) * Math.PI * 2 * 3.17;
      const r = 0.25 + ((i * 0.37) % 1) * (compact ? 1.3 : 1.85);
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.18 + ((i * 0.29) % 1) * 1.45;
      pos[i * 3 + 2] = Math.sin(a) * r;
      seed[i * 3] = a;
      seed[i * 3 + 1] = r;
      seed[i * 3 + 2] = (i * 0.173) % 1;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 3));
    return g;
  }, [mistCount, compact]);

  useEffect(() => {
    return () => {
      mistGeo.dispose();
    };
  }, [mistGeo]);

  // Update flow map, planar reflector uniforms, mist particles, and volumetric shafts
  useFrame(({ clock }, rawDelta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(0.05, rawDelta || 0.016);
    const night = LIVE_GRAPHICS_STATE.nightFactor;

    const refl = reflectorRef.current;
    if (refl) {
      const u = (refl.material as THREE.ShaderMaterial).uniforms;
      u.uTime.value = t;
      u.uNightFactor.value = night;
      u.uUsePlanarRefl.value = swPlanar ? 1 : 0;
      u.uUseFlowMap.value = swFlow ? 1 : 0;
      u.uUseFoam.value = swFlow ? 1 : 0;
    }

    if (swVolumetric && enableVolumetrics && !isSoft) {
      mats.shaftMat.uniforms.uTime.value = t;
      mats.shaftMat.uniforms.uIntensity.value = night > 0.5 ? 0.11 : 0.17;
      mats.shaftMat.uniforms.uColor.value.set(night > 0.5 ? "#93c5fd" : "#fde68a");
    }

    if (swParticles && !isSoft) {
      const posAttr = mistGeo.getAttribute("position") as THREE.BufferAttribute;
      const seedAttr = mistGeo.getAttribute("aSeed") as THREE.BufferAttribute;
      for (let i = 0; i < mistCount; i++) {
        const a = seedAttr.getX(i);
        const r = seedAttr.getY(i);
        const phase = seedAttr.getZ(i);
        let y = posAttr.getY(i) + dt * (0.28 + phase * 0.24);
        if (y > 1.85) y = 0.14;
        const drift = t * 0.45 + a;
        const spread = r * (0.65 + y * 0.32);
        posAttr.setXYZ(i, Math.cos(drift) * spread, y, Math.sin(drift) * spread);
      }
      posAttr.needsUpdate = true;
    }
  });

  const poolRadius = compact ? 1.55 : 2.15;
  const fernPositions: [number, number, number, number][] = compact
    ? [
        [-1.8, 0.05, 1.3, 0.75],
        [1.75, 0.05, 1.25, 0.8],
        [-1.55, 0.05, -1.5, 0.7],
        [1.65, 0.05, -1.35, 0.72],
      ]
    : [
        [-2.35, 0.05, 1.65, 0.92],
        [2.3, 0.05, 1.55, 0.88],
        [-2.15, 0.05, -1.9, 0.84],
        [2.25, 0.05, -1.75, 0.9],
        [-0.85, 0.05, 2.45, 0.76],
        [1.1, 0.05, 2.4, 0.78],
      ];

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* 1. Planar-Reflected + Flow-Mapped Courtyard Pool & Carved Stone Basin Rim */}
      <group position={[0, 0.18, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} receiveShadow>
          <torusGeometry args={[poolRadius + 0.14, 0.19, 10, 32]} />
          <primitive object={mats.stoneRimMat} attach="material" />
        </mesh>
        <group ref={poolHostRef} position={[0, 0.05, 0]} />
      </group>

      {/* 2. Displacement-Mapped Cracked Rock Outcrop & Mossy Boulders */}
      <mesh
        geometry={cache.rockOutcropGeo}
        material={mats.rockMat}
        position={[0, compact ? 0.92 : 1.15, -(poolRadius + 0.85)]}
        scale={compact ? [0.76, 0.74, 0.72] : [1.0, 1.0, 1.0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={cache.boulderGeoA}
        material={mats.mossBoulderMat}
        position={[-(poolRadius + 0.45), 0.34, -0.65]}
        rotation={[0.2, 0.8, 0.1]}
        scale={compact ? 0.78 : 1.05}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={cache.boulderGeoB}
        material={mats.mossBoulderMat}
        position={[poolRadius + 0.4, 0.28, -0.8]}
        rotation={[0.1, 2.1, -0.15]}
        scale={compact ? 0.82 : 1.08}
        castShadow
        receiveShadow
      />

      {/* 3. Procedural Wood-Grain Viewing Deck & Shadow-Casting Railing (PCSS Soft Shadows) */}
      <group position={[0, 0, poolRadius + 0.92]}>
        {/* Wooden plank deck */}
        <mesh
          material={mats.woodMat}
          position={[0, 0.12, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[compact ? 2.8 : 3.8, 0.14, compact ? 1.15 : 1.45]} />
        </mesh>
        {/* Railing posts & top/mid bars that cast crisp PCSS soft shadows onto the wood deck */}
        {(compact ? [-1.2, 0, 1.2] : [-1.7, -0.58, 0.58, 1.7]).map((px, i) => (
          <mesh
            key={i}
            material={mats.woodMat}
            position={[px, 0.62, -0.48]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.09, 0.94, 0.09]} />
          </mesh>
        ))}
        <mesh
          material={mats.woodMat}
          position={[0, 1.04, -0.48]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[compact ? 2.65 : 3.65, 0.08, 0.1]} />
        </mesh>
        <mesh
          material={mats.woodMat}
          position={[0, 0.62, -0.48]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[compact ? 2.6 : 3.58, 0.06, 0.07]} />
        </mesh>
      </group>

      {/* 4. Recursive Fractal Branching Trees with Procedural Bark & Alpha-Masked Leaf Canopies */}
      <FractalTreeMesh
        position={[-(poolRadius + 1.05), 0.02, -(poolRadius * 0.45)]}
        scale={compact ? 1.05 : 1.32}
        variant={0}
        rotationY={0.4}
      />
      <FractalTreeMesh
        position={[poolRadius + 1.0, 0.02, -(poolRadius * 0.35)]}
        scale={compact ? 0.96 : 1.18}
        variant={1}
        rotationY={2.1}
        tint="#bef264"
      />

      {/* 5. Alpha-Masked Ground Ferns & Hanging Vines Draping Over Cracked Rock */}
      {swFoliage && !lowGraphics && (
        <group>
          {fernPositions.map(([fx, fy, fz, fs], idx) => (
            <mesh
              key={idx}
              geometry={cache.fernGeo}
              material={mats.fernMat}
              position={[fx, fy, fz]}
              rotation={[0, idx * 1.17, 0]}
              scale={fs}
              castShadow={!perf.isMobile}
              receiveShadow
            />
          ))}
          {[-0.85, 0.05, 0.9].map((vx, i) => (
            <mesh
              key={i}
              geometry={cache.vineGeo}
              material={mats.vineMat}
              position={[vx, compact ? 1.12 : 1.48, -(poolRadius + 0.04)]}
              rotation={[0.08, (i - 1) * 0.18, 0]}
              scale={compact ? 0.72 : 0.95}
            />
          ))}
        </group>
      )}

      {/* 6. HDR Emissive + Selective Bloom Courtyard Brass Lanterns */}
      {[
        [-(compact ? 1.25 : 1.72), 1.22, poolRadius + 0.44],
        [compact ? 1.25 : 1.72, 1.22, poolRadius + 0.44],
      ].map(([lx, ly, lz], idx) => (
        <group key={idx} position={[lx, ly, lz]}>
          <mesh material={mats.brassMat} position={[0, -0.1, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.12, 0.08, 8]} />
          </mesh>
          <mesh material={mats.lanternGlassMat} position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.095, 0.085, 0.28, 8]} />
          </mesh>
          <mesh material={mats.brassMat} position={[0, 0.25, 0]} castShadow>
            <coneGeometry args={[0.16, 0.14, 8]} />
          </mesh>
          {idx === 0 && !perf.isMobile && (
            <pointLight
              color={accentColor}
              intensity={swBloom ? 3.2 : 1.4}
              distance={8.5}
              decay={2}
              position={[0, 0.15, 0]}
            />
          )}
        </group>
      ))}

      {/* 7. Animated Alpha-Masked Mist & Water Spray Particle System */}
      {swParticles && !isSoft && (
        <points
          geometry={mistGeo}
          material={mats.mistMat}
          position={[0, 0.22, -0.15]}
          frustumCulled={false}
        />
      )}

      {/* 8. Volumetric Sunbeam / God-Ray Light Shafts Catching Courtyard Haze */}
      {swVolumetric && enableVolumetrics && !isSoft && (
        <group position={[0.25, compact ? 2.4 : 3.1, -0.4]} rotation={[0.22, 0.35, -0.32]}>
          <mesh material={mats.shaftMat} position={[-0.65, 0, 0]}>
            <cylinderGeometry args={[0.38, 1.45, compact ? 5.0 : 6.6, 12, 1, true]} />
          </mesh>
          <mesh material={mats.shaftMat} position={[0.75, -0.25, 0.35]}>
            <cylinderGeometry args={[0.32, 1.2, compact ? 4.5 : 5.8, 12, 1, true]} />
          </mesh>
        </group>
      )}
    </group>
  );
});
