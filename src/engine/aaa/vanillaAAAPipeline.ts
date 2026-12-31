import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { useAAAQualityStore } from "./qualitySettings";
import { Adaptive60FpsGovernor, LIVE_AAA_PERF } from "./performanceEngine";
import { createAAAMasterPostShader } from "./postProcessingCameraEngine";
import {
  createAlphaMaskedFoliageTextures,
  createCrackedRockDisplacementPBR,
  createCrossedFernCardGeometry,
  createFractalTreeGeometry,
  createHangingVineCardGeometry,
  createMistParticleTexture,
  createMossyBoulderGeometry,
  createProceduralBarkPBR,
  createProceduralMossPBR,
  createProceduralWoodGrainPBR,
  createWaterfallFlowMapTexture,
} from "./natureShowcaseGenerators";
import { useGraphicsStore } from "../../store/graphics";

/**
 * Reusable AAA Graphics Pipeline for Vanilla THREE.WebGLRenderer Scenes
 * (Car Chase `syndicateRoadWorld.js` and `LockdownEscape3D.tsx`):
 * - AgX Tone Mapping + sRGB output + PCSS Soft Shadows
 * - Full EffectComposer (RenderPass + UnrealBloomPass + AAAMasterPostShader: GTAO, Contact Shadows,
 *   AgX, CAS Sharpening, Crepuscular Rays, Vignette) with HalfFloat check & shader-link fallback
 * - Procedural 3D AAA Nature & Atmospheric Props (Displaced Cracked Rock Boulders, Recursive Fractal
 *   Trees with Procedural Bark + Alpha-Masked Leaf Cutouts, Crossed Ferns, Procedural Wood Grain,
 *   Volumetric Light Shafts, Animated Mist/Dust Particles, HDR Emissive + Bloom Lanterns)
 */

function supportsHalfFloatRT(gl: THREE.WebGLRenderer): boolean {
  try {
    const ctx = gl.getContext();
    if (!ctx) return false;
    if (gl.capabilities.isWebGL2) {
      return Boolean(
        ctx.getExtension("EXT_color_buffer_float") ||
          ctx.getExtension("EXT_color_buffer_half_float")
      );
    }
    return Boolean(ctx.getExtension("EXT_color_buffer_half_float"));
  } catch {
    return false;
  }
}

export function configureVanillaAAARenderer(
  renderer: THREE.WebGLRenderer,
  opts: { isSoftwareGl?: boolean } = {}
): void {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const agx = (THREE as unknown as { AgXToneMapping?: THREE.ToneMapping }).AgXToneMapping;
  renderer.toneMapping = agx !== undefined ? agx : THREE.ACESFilmicToneMapping;
  if (!opts.isSoftwareGl && !useGraphicsStore.getState().lowGraphics) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
}

export function configureVanillaPCSSLight(
  dirLight: THREE.DirectionalLight,
  opts: { isSoftwareGl?: boolean; mapSize?: number; orthoExtent?: number } = {}
): void {
  const lowGfx = useGraphicsStore.getState().lowGraphics;
  if (opts.isSoftwareGl || lowGfx) {
    dirLight.castShadow = false;
    return;
  }
  const aaa = useAAAQualityStore.getState();
  const sw = aaa.switches;
  const params = aaa.getEffectiveParams();
  dirLight.castShadow = true;
  const sz = opts.mapSize ?? (params.csmAtlasSize >= 2048 ? 1024 : 512);
  dirLight.shadow.mapSize.set(sz, sz);
  dirLight.shadow.radius = sw.pcss
    ? THREE.MathUtils.clamp(2.4 + params.pcssFilterTaps * 0.09, 2.4, 4.6)
    : 1.0;
  dirLight.shadow.bias = -0.00024;
  dirLight.shadow.normalBias = 0.022;
  if (opts.orthoExtent !== undefined) {
    const ext = opts.orthoExtent;
    dirLight.shadow.camera.left = -ext;
    dirLight.shadow.camera.right = ext;
    dirLight.shadow.camera.top = ext;
    dirLight.shadow.camera.bottom = -ext;
    dirLight.shadow.camera.updateProjectionMatrix();
  }
}

export interface VanillaAAAPostHandle {
  active: boolean;
  setSize: (width: number, height: number, dpr?: number) => void;
  render: (
    elapsedTime: number,
    dt: number,
    opts?: { nightFactor?: number; rainFactor?: number; bloomStrength?: number }
  ) => void;
  dispose: () => void;
}

export function createVanillaAAAPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number,
  opts: { isSoftwareGl?: boolean; isMobile?: boolean } = {}
): VanillaAAAPostHandle {
  const disabled = Boolean(opts.isSoftwareGl || useGraphicsStore.getState().lowGraphics);
  if (disabled) {
    return {
      active: false,
      setSize: () => {},
      render: () => {
        renderer.render(scene, camera);
      },
      dispose: () => {},
    };
  }

  const baseW = Math.max(1, Math.floor(width));
  const baseH = Math.max(1, Math.floor(height));
  const dprCap = opts.isMobile ? 1.25 : 1.5;
  const dpr = Math.max(1.0, Math.min(renderer.getPixelRatio(), dprCap));
  const effW = Math.max(1, Math.floor(baseW * dpr));
  const effH = Math.max(1, Math.floor(baseH * dpr));
  const bloomScale = opts.isMobile ? 0.32 : 0.45;

  const canHalfFloat = supportsHalfFloatRT(renderer);
  const rtType = canHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;

  const rt = new THREE.WebGLRenderTarget(baseW, baseH, {
    type: rtType,
    samples: 0,
    depthBuffer: true,
    stencilBuffer: false,
  });

  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(dpr);
  composer.setSize(baseW, baseH);

  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(
      Math.max(1, Math.floor(baseW * bloomScale)),
      Math.max(1, Math.floor(baseH * bloomScale))
    ),
    0.26,
    0.36,
    0.84
  );
  if (!canHalfFloat) {
    bloomPass.renderTargetBright.texture.type = THREE.UnsignedByteType;
    for (const hRt of bloomPass.renderTargetsHorizontal) hRt.texture.type = THREE.UnsignedByteType;
    for (const vRt of bloomPass.renderTargetsVertical) vRt.texture.type = THREE.UnsignedByteType;
  }

  const masterPass = new ShaderPass(createAAAMasterPostShader());
  masterPass.needsSwap = false;
  masterPass.uniforms.uResolution.value.set(effW, effH);
  masterPass.uniforms.uMobileBudget.value = opts.isMobile ? 1 : 0;

  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(masterPass);

  let failed = false;
  let verified = false;
  let curW = baseW;
  let curH = baseH;
  let lastAppliedDpr = dpr;
  const governor = new Adaptive60FpsGovernor();

  return {
    active: true,
    setSize: (w: number, h: number, nextDpr?: number) => {
      if (failed) return;
      curW = Math.max(1, Math.floor(w));
      curH = Math.max(1, Math.floor(h));
      const rdpr = Math.max(0.68, Math.min(nextDpr ?? renderer.getPixelRatio(), dprCap));
      lastAppliedDpr = rdpr;
      composer.setPixelRatio(rdpr);
      composer.setSize(curW, curH);
      masterPass.uniforms.uResolution.value.set(Math.floor(curW * rdpr), Math.floor(curH * rdpr));
      bloomPass.resolution.set(
        Math.max(1, Math.floor(curW * bloomScale)),
        Math.max(1, Math.floor(curH * bloomScale))
      );
    },
    render: (elapsedTime: number, dt: number, renderOpts = {}) => {
      if (failed || useGraphicsStore.getState().lowGraphics) {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
      }

      const gov = governor.update(dt, 16.67);
      const liveDpr = Math.max(0.68, Math.min(renderer.getPixelRatio() * gov.renderScale, dprCap));
      if (Math.abs(liveDpr - lastAppliedDpr) > 0.05) {
        lastAppliedDpr = liveDpr;
        const w = Math.max(1, Math.floor(curW * liveDpr));
        const h = Math.max(1, Math.floor(curH * liveDpr));
        const bloomTierMult = gov.autoScaleTier === 2 ? 0.72 : gov.autoScaleTier === 1 ? 0.85 : 1.0;
        composer.setPixelRatio(liveDpr);
        composer.setSize(curW, curH);
        masterPass.uniforms.uResolution.value.set(w, h);
        bloomPass.resolution.set(
          Math.max(1, Math.floor(curW * bloomScale * bloomTierMult)),
          Math.max(1, Math.floor(curH * bloomScale * bloomTierMult))
        );
      }

      const aaa = useAAAQualityStore.getState();
      const sw = aaa.switches;
      const params = aaa.getEffectiveParams();
      const night = renderOpts.nightFactor ?? 0.55;
      const rain = renderOpts.rainFactor ?? 0.0;

      bloomPass.enabled = Boolean(sw.bloom);
      bloomPass.strength = renderOpts.bloomStrength ?? (night > 0.5 ? 0.34 : 0.22);
      bloomPass.threshold = night > 0.5 ? 0.78 : 0.88;

      const u = masterPass.uniforms;
      u.uTime.value = elapsedTime;
      u.uNightFactor.value = night;
      u.uRainFactor.value = rain;
      u.uUseAgX.value = sw.agx ? 1 : 0;
      u.uUseToneMapping.value = sw.tone_mapping ? 1 : 0;
      u.uExposure.value = 1.06;
      u.uAutoExposureGain.value = 1.0;
      u.uLocalExposure.value = sw.local_exposure ? 1 : 0;
      u.uUseWhiteBalance.value = 0;
      u.uUseColorGrading.value = sw.color_grading ? 1 : 0;
      u.uUseGTAO.value = sw.gtao && sw.ambient_occlusion ? 1 : 0;
      u.uAOStep.value = params.aoQualityStep;
      u.uUseSSGI.value = 0;
      u.uUseSSR.value = 0;
      u.uUseContactShadows.value = sw.contact_shadows ? 1 : 0;
      u.uUseDoF.value = 0;
      u.uUseBokeh.value = 0;
      u.uUseMotionBlur.value = 0;
      u.uUseCrepuscular.value = sw.crepuscular_rays || sw.god_rays ? 1 : 0;
      u.uUseHeatShimmer.value = 0;
      u.uUseVignette.value = sw.vignette ? 1 : 0;
      u.uUseCAS.value = sw.sharpening ? 1 : 0;
      u.uUseTAA.value = 0;
      u.uHasHistory.value = 0;
      u.uUseFXAA.value = sw.fxaa ? 1 : 0;

      try {
        composer.render();
        if (!verified) {
          verified = true;
          const ctx = renderer.getContext();
          const progInfo = renderer.properties.get(masterPass.material) as
            | { currentProgram?: { program?: WebGLProgram; diagnostics?: { runnable?: boolean } } }
            | undefined;
          const diag = progInfo?.currentProgram?.diagnostics;
          const prog = progInfo?.currentProgram?.program;
          const linked =
            (diag ? diag.runnable !== false : true) &&
            (!prog || !ctx || Boolean(ctx.getProgramParameter(prog, ctx.LINK_STATUS)));
          if (!linked) {
            failed = true;
            renderer.setRenderTarget(null);
            renderer.render(scene, camera);
          }
        }
      } catch {
        failed = true;
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
      }
    },
    dispose: () => {
      try {
        masterPass.material.dispose();
        bloomPass.renderTargetBright.dispose();
        for (const hRt of bloomPass.renderTargetsHorizontal) hRt.dispose();
        for (const vRt of bloomPass.renderTargetsVertical) vRt.dispose();
        for (const m of bloomPass.separableBlurMaterials) m.dispose();
        bloomPass.compositeMaterial.dispose();
        bloomPass.blendMaterial.dispose();
        bloomPass.basic.dispose();
        composer.renderTarget1.dispose();
        composer.renderTarget2.dispose();
        composer.copyPass.material.dispose();
      } catch {
        // ignore partial disposal
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Vanilla 3D AAA Nature, Volumetric Shafts, Mist Particles & HDR Lanterns
// ---------------------------------------------------------------------------

const VANILLA_BEAM_VERT = /* glsl */ `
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

const VANILLA_BEAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    float facing = abs(dot(normalize(vNormalW), V));
    float softEdge = pow(clamp(facing, 0.0, 1.0), 1.6);
    float vFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
    float shimmer = 0.85 + 0.15 * sin(vUv.x * 12.566 + uTime * 0.7);
    float alpha = softEdge * vFade * shimmer * uIntensity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const VANILLA_POOL_FLOW_REFLECTOR_SHADER = {
  name: "VanillaFlowReflectorShader",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    tFlowMap: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uNightFactor: { value: 0.5 },
    uUsePlanarRefl: { value: 1 },
    uUseFlowMap: { value: 1 },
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
    void main() {
      vec2 centered = (vPoolUv - vec2(0.5)) * 2.0;
      float edgeDist = length(centered);
      float poolMask = 1.0 - smoothstep(0.84, 0.99, edgeDist);
      if (poolMask < 0.01) discard;
      vec4 flowSample = texture2D(tFlowMap, vPoolUv);
      vec2 radialOut = length(centered) > 0.001 ? normalize(centered) : vec2(0.0, 1.0);
      vec2 flowVec = mix(radialOut * 0.45, (flowSample.rg * 2.0 - 1.0), 0.55) * uUseFlowMap;
      float p0 = fract(uTime * 0.44);
      float p1 = fract(uTime * 0.44 + 0.5);
      float blend = abs(2.0 * p0 - 1.0);
      vec2 uv0 = vPoolUv * 6.0 - flowVec * p0 * 1.2;
      vec2 uv1 = vPoolUv * 6.0 - flowVec * p1 * 1.2;
      float h = mix(vNoise(uv0), vNoise(uv1), blend);
      float hx = mix(vNoise(uv0 + vec2(0.16, 0.0)), vNoise(uv1 + vec2(0.16, 0.0)), blend) - h;
      float hy = mix(vNoise(uv0 + vec2(0.0, 0.16)), vNoise(uv1 + vec2(0.0, 0.16)), blend) - h;
      float ring = sin(edgeDist * 26.0 - uTime * 5.0) * exp(-edgeDist * 2.2) * uUseFlowMap;
      vec3 N = normalize(vec3(-hx * 1.9 - ring * 0.12, 1.0, -hy * 1.9 - ring * 0.12));
      vec4 projUv = vProjUv;
      projUv.xy += N.xz * (0.024 + flowSample.b * 0.018) * (0.35 + 0.65 * uUseFlowMap) * projUv.w;
      vec3 skyFallback = mix(vec3(0.28, 0.52, 0.64), vec3(0.05, 0.09, 0.18), uNightFactor);
      vec3 reflCol = uUsePlanarRefl > 0.5 ? texture2DProj(tDiffuse, projUv).rgb : skyFallback;
      vec3 baseWater = mix(vec3(0.02, 0.14, 0.22), vec3(0.06, 0.34, 0.38), smoothstep(0.2, 0.92, edgeDist));
      vec3 V = normalize(cameraPosition - vWorldPos);
      float fresnel = 0.12 + 0.88 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.2);
      vec3 col = mix(baseWater, reflCol, uUsePlanarRefl > 0.5 ? clamp(0.45 + fresnel * 0.45, 0.4, 0.9) : 0.25);
      if (uUseFlowMap > 0.5) {
        float rimFoam = smoothstep(0.72, 0.92, edgeDist) * (0.4 + 0.6 * h);
        col = mix(col, mix(vec3(0.92, 0.96, 1.0), vec3(0.38, 0.48, 0.6), uNightFactor), clamp(rimFoam * 0.5 + max(0.0, ring) * 0.28, 0.0, 0.72));
      }
      gl_FragColor = vec4(col, poolMask * 0.94);
    }
  `,
};

export interface VanillaAAADecorBundle {
  group: THREE.Group;
  update: (elapsed: number, dt: number, nightFactor?: number) => void;
  dispose: () => void;
}

export interface VanillaAAADecorOptions {
  /** Positions for fractal trees ([x, y, z, scale]) */
  treeSpots: [number, number, number, number][];
  /** Positions for displaced cracked rock boulders ([x, y, z, scale]) */
  boulderSpots: [number, number, number, number][];
  /** Positions for HDR emissive glowing lanterns ([x, y, z]) */
  lanternSpots: [number, number, number][];
  /** Positions for volumetric light shafts ([x, y, z, radiusBottom, height]) */
  beamSpots?: [number, number, number, number, number][];
  /** Positions for planar-reflected + flow-mapped water pools ([x, y, z, radius]) */
  waterPoolSpots?: [number, number, number, number][];
  /** Positions for procedural wood-grain decks with shadow-casting railings ([x, y, z, scale]) */
  deckSpots?: [number, number, number, number][];
  /** Mist / atmospheric dust particle bounds ([centerX, centerY, centerZ, radiusX, height, radiusZ]) */
  mistBounds?: [number, number, number, number, number, number];
  beamColor?: string;
  lanternColor?: string;
  isSoftwareGl?: boolean;
}

export function createVanillaAAADecorBundle(opts: VanillaAAADecorOptions): VanillaAAADecorBundle {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const isSoft = Boolean(opts.isSoftwareGl || useGraphicsStore.getState().lowGraphics);

  const barkPBR = createProceduralBarkPBR(128, 1847);
  const rockPBR = createCrackedRockDisplacementPBR(128, 4109);
  const mossPBR = createProceduralMossPBR(128, 2903);
  const woodPBR = createProceduralWoodGrainPBR(128, 731);
  const foliage = createAlphaMaskedFoliageTextures(128);
  const flowMapTex = createWaterfallFlowMapTexture(128);
  const mistTex = createMistParticleTexture(64);
  disposables.push(barkPBR, rockPBR, mossPBR, woodPBR, foliage, flowMapTex, mistTex);

  const barkMat = new THREE.MeshStandardMaterial({
    map: barkPBR.map,
    normalMap: barkPBR.normalMap,
    roughnessMap: barkPBR.roughnessMap,
    roughness: 0.92,
    metalness: 0.02,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    map: foliage.leafClusterMap,
    color: "#bef264",
    alphaTest: 0.44,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  const fernMat = new THREE.MeshStandardMaterial({
    map: foliage.fernFrondMap,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.74,
  });
  const vineMat = new THREE.MeshStandardMaterial({
    map: foliage.hangingVineMap,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.74,
  });
  const boulderMat = new THREE.MeshStandardMaterial({
    map: rockPBR.map,
    normalMap: rockPBR.normalMap,
    roughnessMap: rockPBR.roughnessMap,
    displacementMap: rockPBR.displacementMap,
    displacementScale: 0.1,
    vertexColors: true,
    roughness: 0.88,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPBR.map,
    normalMap: woodPBR.normalMap,
    roughnessMap: woodPBR.roughnessMap,
    roughness: 0.78,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: opts.lanternColor ?? "#fbbf24",
    emissive: new THREE.Color(opts.lanternColor ?? "#fbbf24"),
    emissiveIntensity: 3.4,
    roughness: 0.18,
    toneMapped: false,
  });
  const postMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    roughness: 0.48,
    metalness: 0.65,
  });
  disposables.push(barkMat, leafMat, fernMat, vineMat, boulderMat, woodMat, lanternGlowMat, postMat);

  // 1. Fractal Trees + Alpha-Masked Leaf Canopies + Ferns + Hanging Vines
  const fractalTree = createFractalTreeGeometry(1987, {
    baseRadius: 0.15,
    trunkLength: 1.25,
    maxDepth: 3,
    radialSegments: 6,
  });
  const leafCardGeo = new THREE.PlaneGeometry(0.84, 0.84);
  const fernGeo = createCrossedFernCardGeometry(0.65, 0.95);
  const vineGeo = createHangingVineCardGeometry(0.85, 1.55);
  disposables.push(fractalTree.trunkGeometry, leafCardGeo, fernGeo, vineGeo);

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion();

  for (let i = 0; i < opts.treeSpots.length; i++) {
    const [tx, ty, tz, ts] = opts.treeSpots[i];
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    tg.rotation.y = i * 1.37;
    tg.scale.setScalar(ts);

    const trunk = new THREE.Mesh(fractalTree.trunkGeometry, barkMat);
    trunk.castShadow = !isSoft;
    trunk.receiveShadow = true;
    tg.add(trunk);

    const cards = new THREE.InstancedMesh(
      leafCardGeo,
      leafMat,
      fractalTree.leafAnchors.length * 2
    );
    let idx = 0;
    for (const a of fractalTree.leafAnchors) {
      quat.setFromUnitVectors(up, a.direction);
      for (let c = 0; c < 2; c++) {
        dummy.position.copy(a.position);
        dummy.quaternion.copy(quat);
        dummy.rotateY(a.roll + (c * Math.PI) / 2);
        dummy.rotateX(0.3 * (c === 0 ? 1 : -1));
        dummy.scale.setScalar(a.scale * 0.92);
        dummy.updateMatrix();
        cards.setMatrixAt(idx++, dummy.matrix);
      }
    }
    cards.instanceMatrix.needsUpdate = true;
    tg.add(cards);

    // Alpha-masked ground fern at base of each tree + hanging vine canopy drape
    const fern = new THREE.Mesh(fernGeo, fernMat);
    fern.position.set(0.35, 0.04, 0.25);
    fern.scale.setScalar(0.85);
    tg.add(fern);
    const vine = new THREE.Mesh(vineGeo, vineMat);
    vine.position.set(-0.22, 1.55, 0.28);
    vine.scale.setScalar(0.68);
    tg.add(vine);

    group.add(tg);
  }

  // 2. Displaced Cracked Rock Boulders + Procedural Wood Crates/Barriers
  const boulderGeo = createMossyBoulderGeometry(0.85, 2, 5509);
  const woodRailGeo = new THREE.BoxGeometry(1.6, 0.14, 0.16);
  disposables.push(boulderGeo, woodRailGeo);

  for (let i = 0; i < opts.boulderSpots.length; i++) {
    const [bx, by, bz, bs] = opts.boulderSpots[i];
    const b = new THREE.Mesh(boulderGeo, boulderMat);
    b.position.set(bx, by + bs * 0.35, bz);
    b.rotation.set(i * 0.3, i * 1.1, 0);
    b.scale.setScalar(bs);
    b.castShadow = !isSoft;
    b.receiveShadow = true;
    group.add(b);

    if (i % 3 === 0) {
      const plank = new THREE.Mesh(woodRailGeo, woodMat);
      plank.position.set(bx + 0.9, by + 0.28, bz + 0.3);
      plank.rotation.y = i * 0.5;
      plank.castShadow = !isSoft;
      plank.receiveShadow = true;
      group.add(plank);
    }
  }

  // 3. HDR Emissive + Bloom Lantern Posts
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.09, 2.8, 7);
  const globeGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.34, 8);
  disposables.push(poleGeo, globeGeo);
  for (const [lx, ly, lz] of opts.lanternSpots) {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const pole = new THREE.Mesh(poleGeo, postMat);
    pole.position.y = 1.4;
    pole.castShadow = !isSoft;
    lg.add(pole);
    const globe = new THREE.Mesh(globeGeo, lanternGlowMat);
    globe.position.y = 2.95;
    lg.add(globe);
    group.add(lg);
  }

  // 4. Volumetric Light Shafts
  let beamMat: THREE.ShaderMaterial | null = null;
  const beamGroup = new THREE.Group();
  if (!isSoft && opts.beamSpots && opts.beamSpots.length > 0) {
    beamMat = new THREE.ShaderMaterial({
      vertexShader: VANILLA_BEAM_VERT,
      fragmentShader: VANILLA_BEAM_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.14 },
        uColor: { value: new THREE.Color(opts.beamColor ?? "#fde68a") },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    disposables.push(beamMat);
    for (const [bx, by, bz, rBot, h] of opts.beamSpots) {
      const geo = new THREE.CylinderGeometry(rBot * 0.25, rBot, h, 10, 1, true);
      disposables.push(geo);
      const mesh = new THREE.Mesh(geo, beamMat);
      mesh.position.set(bx, by, bz);
      mesh.rotation.set(0.18, 0.2, -0.22);
      beamGroup.add(mesh);
    }
    group.add(beamGroup);
  }

  // 5. Animated Atmospheric Mist / Haze Particles
  let mistPoints: THREE.Points | null = null;
  let mistGeo: THREE.BufferGeometry | null = null;
  const mistCount = 64;
  if (!isSoft && opts.mistBounds) {
    const [cx, cy, cz, rx, h, rz] = opts.mistBounds;
    mistGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) {
      const a = i * 2.39996;
      const rr = Math.sqrt((i + 0.5) / mistCount);
      pos[i * 3] = cx + Math.cos(a) * rx * rr;
      pos[i * 3 + 1] = cy + ((i * 0.31) % 1) * h;
      pos[i * 3 + 2] = cz + Math.sin(a) * rz * rr;
    }
    mistGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mistMat = new THREE.PointsMaterial({
      map: mistTex,
      color: "#cbd5e1",
      size: 1.45,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      sizeAttenuation: true,
    });
    disposables.push(mistGeo, mistMat);
    mistPoints = new THREE.Points(mistGeo, mistMat);
    mistPoints.frustumCulled = false;
    group.add(mistPoints);
  }

  // 6. Planar-Reflected + Flow-Mapped Water Pools (Reflector with smart auto-scaling cadence)
  const reflectors: Reflector[] = [];
  if (opts.waterPoolSpots && opts.waterPoolSpots.length > 0) {
    const canReflect = !isSoft && typeof window !== "undefined";
    for (const [px, py, pz, radius] of opts.waterPoolSpots) {
      const poolGeo = new THREE.CircleGeometry(radius, 28);
      disposables.push(poolGeo);
      if (canReflect) {
        try {
          const refl = new Reflector(poolGeo, {
            clipBias: 0.003,
            textureWidth: 256,
            textureHeight: 256,
            color: 0x386670,
            shader: VANILLA_POOL_FLOW_REFLECTOR_SHADER,
          });
          refl.rotation.x = -Math.PI / 2;
          refl.position.set(px, py, pz);
          const rm = refl.material as THREE.ShaderMaterial;
          rm.transparent = true;
          rm.uniforms.tFlowMap.value = flowMapTex;
          const baseOnBeforeRender = refl.onBeforeRender;
          let reflCounter = 0;
          refl.onBeforeRender = function (renderer, scene, camera, geometry, material, grp) {
            const skip = LIVE_AAA_PERF.reflectorFrameSkip || 1;
            if (reflCounter > 0 && skip > 1 && reflCounter % skip !== 0) {
              reflCounter = (reflCounter + 1) & 0xffff;
              return;
            }
            reflCounter = (reflCounter + 1) & 0xffff;
            baseOnBeforeRender.call(this, renderer, scene, camera, geometry, material, grp);
          };
          reflectors.push(refl);
          disposables.push(refl);
          group.add(refl);
          continue;
        } catch {
          // fall through to reflective mesh fallback
        }
      }
      const fbMat = new THREE.MeshStandardMaterial({
        color: "#0e7490",
        roughness: 0.14,
        metalness: 0.62,
      });
      disposables.push(fbMat);
      const fbPool = new THREE.Mesh(poolGeo, fbMat);
      fbPool.rotation.x = -Math.PI / 2;
      fbPool.position.set(px, py, pz);
      fbPool.receiveShadow = true;
      group.add(fbPool);
    }
  }

  // 7. Procedural Wood-Grain Overlook Decks with Shadow-Casting PCSS Railings
  if (opts.deckSpots && opts.deckSpots.length > 0) {
    const deckGeo = new THREE.BoxGeometry(3.2, 0.16, 1.35);
    const postGeo = new THREE.BoxGeometry(0.1, 0.96, 0.1);
    const railTopGeo = new THREE.BoxGeometry(3.05, 0.08, 0.1);
    const railMidGeo = new THREE.BoxGeometry(2.98, 0.06, 0.08);
    disposables.push(deckGeo, postGeo, railTopGeo, railMidGeo);
    for (const [dx, dy, dz, ds] of opts.deckSpots) {
      const dg = new THREE.Group();
      dg.position.set(dx, dy, dz);
      dg.scale.setScalar(ds);
      const deck = new THREE.Mesh(deckGeo, woodMat);
      deck.position.y = 0.08;
      deck.castShadow = !isSoft;
      deck.receiveShadow = true;
      dg.add(deck);
      for (const rpx of [-1.4, -0.46, 0.46, 1.4]) {
        const post = new THREE.Mesh(postGeo, woodMat);
        post.position.set(rpx, 0.56, -0.52);
        post.castShadow = !isSoft;
        post.receiveShadow = true;
        dg.add(post);
      }
      const topBar = new THREE.Mesh(railTopGeo, woodMat);
      topBar.position.set(0, 1.0, -0.52);
      topBar.castShadow = !isSoft;
      topBar.receiveShadow = true;
      dg.add(topBar);
      const midBar = new THREE.Mesh(railMidGeo, woodMat);
      midBar.position.set(0, 0.56, -0.52);
      midBar.castShadow = !isSoft;
      midBar.receiveShadow = true;
      dg.add(midBar);
      group.add(dg);
    }
  }

  return {
    group,
    update: (elapsed: number, dt: number, nightFactor = 0.5) => {
      const sw = useAAAQualityStore.getState().switches;
      if (beamMat) {
        beamGroup.visible = Boolean(sw.volumetric_lighting || sw.god_rays);
        beamMat.uniforms.uTime.value = elapsed;
        beamMat.uniforms.uIntensity.value = nightFactor > 0.5 ? 0.13 : 0.17;
      }
      lanternGlowMat.emissiveIntensity = sw.bloom ? 3.4 : 1.0;
      boulderMat.displacementScale = sw.displacement_mapping ? 0.1 : 0.0;
      for (const refl of reflectors) {
        const u = (refl.material as THREE.ShaderMaterial).uniforms;
        u.uTime.value = elapsed;
        u.uNightFactor.value = nightFactor;
        u.uUsePlanarRefl.value = sw.planar_reflections ? 1 : 0;
        u.uUseFlowMap.value = sw.flow_maps ? 1 : 0;
      }
      if (mistPoints && mistGeo && opts.mistBounds) {
        mistPoints.visible = Boolean(sw.gpu_particles);
        if (mistPoints.visible) {
          const [, cy, , , h] = opts.mistBounds;
          const attr = mistGeo.getAttribute("position") as THREE.BufferAttribute;
          for (let i = 0; i < mistCount; i++) {
            let y = attr.getY(i) + dt * (0.22 + (i % 5) * 0.05);
            if (y > cy + h) y = cy;
            attr.setY(i, y);
          }
          attr.needsUpdate = true;
        }
      }
    },
    dispose: () => {
      for (const d of disposables) {
        try {
          d.dispose();
        } catch {
          // ignore
        }
      }
    },
  };
}
