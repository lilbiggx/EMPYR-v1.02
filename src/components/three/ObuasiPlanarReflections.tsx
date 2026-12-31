import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Reflector } from "three/addons/objects/Reflector.js";
import { SEA_LEVEL } from "./ObuasiMapData";
import { LIVE_QFSTC_STATE, useMapPerfProfile } from "./pixel";
import { useGraphicsStore } from "../../store/graphics";
import { isSoftwareWebGL, LIVE_GRAPHICS_STATE } from "./ObuasiAtmosphereRainFX";
import { FFTOceanSolver, WaterRippleBuffer, useAAAQualityStore } from "../../engine/aaa";

const WATER_REFLECTOR_SHADER = {
  name: "ObuasiAAAFFTOceanReflectorShader",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    tFFTOcean: { value: null },
    tRipples: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uRain: { value: 0 },
    uNightFactor: { value: 0 },
    uOpacity: { value: 0.62 },
    uUseFFT: { value: 1 },
    uUsePlanarRefl: { value: 1 },
    uUseCaustics: { value: 1 },
    uUseFoam: { value: 1 },
    uUseShoreline: { value: 1 },
    uUseDepthColor: { value: 1 },
    uUseRefraction: { value: 1 },
    uUseRipples: { value: 1 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform sampler2D tFFTOcean;
    uniform sampler2D tRipples;
    uniform float uTime;
    uniform float uRain;
    uniform float uNightFactor;
    uniform float uOpacity;
    uniform float uUseFFT;
    uniform float uUsePlanarRefl;
    uniform float uUseCaustics;
    uniform float uUseFoam;
    uniform float uUseShoreline;
    uniform float uUseDepthColor;
    uniform float uUseRefraction;
    uniform float uUseRipples;

    varying vec4 vUv;
    varying vec3 vWorldPos;

    void main() {
      vec2 p = vWorldPos.xz;
      // Dual-phase coastal current flow-map advection so ripples & foam visibly drift along the Gulf of Guinea current
      float fCycle = uTime * 0.24;
      float fP0 = fract(fCycle);
      float fP1 = fract(fCycle + 0.5);
      float fBlend = abs(2.0 * fP0 - 1.0);
      vec2 currentDir = normalize(vec2(0.82, 0.42 + sin(p.x * 0.015) * 0.25));
      vec2 flowUv0 = p * 0.014 - currentDir * fP0 * 0.42;
      vec2 flowUv1 = p * 0.014 - currentDir * fP1 * 0.42;

      // 2-cascade FFT Ocean sampling advected by flow current (large swell + fine capillary detail)
      vec4 fftLarge = mix(texture2D(tFFTOcean, flowUv0), texture2D(tFFTOcean, flowUv1), fBlend);
      vec4 fftFine  = texture2D(tFFTOcean, p * 0.042 - currentDir * uTime * 0.018);
      vec2 fftSlope = ((fftLarge.rg * 2.0 - 1.0) * 0.72 + (fftFine.rg * 2.0 - 1.0) * 0.28) * uUseFFT;
      float fftHeight = mix(0.5, fftLarge.b * 0.7 + fftFine.b * 0.3, uUseFFT);
      float fftJacobianFoam = max(fftLarge.a, fftFine.a * 0.75) * uUseFFT;

      // Interactive 2D wave-equation ripples (raindrops & wakes)
      float rip = (texture2D(tRipples, p * 0.055 - currentDir * fP0 * 0.18).r * 2.0 - 1.0) * uUseRipples * (0.25 + uRain * 0.75);

      vec3 N = normalize(vec3(-fftSlope.x * 1.45 - rip * 0.35, 1.0, -fftSlope.y * 1.45 + rip * 0.35));

      // Refracted & wave-distorted planar reflection lookup
      vec2 distort = (N.xz * 0.028 + vec2(rip * 0.01)) * (0.5 + 0.5 * uUseRefraction);
      vec4 projUv = vUv;
      projUv.xy += distort * projUv.w;
      vec3 planarRefl = uUsePlanarRefl > 0.5
        ? texture2DProj(tDiffuse, projUv).rgb
        : mix(vec3(0.46, 0.64, 0.86), vec3(0.05, 0.08, 0.16), uNightFactor);

      // Beer-Lambert Depth-Based Water Color (radial distance from Obuasi shoreline)
      float radialDist = length(p);
      float approxDepth = clamp((radialDist - 125.0) * 0.14, 0.25, 18.0);
      vec3 shallowCol = mix(vec3(0.08, 0.56, 0.58), vec3(0.03, 0.18, 0.26), uNightFactor);
      vec3 deepCol    = mix(vec3(0.02, 0.14, 0.28), vec3(0.01, 0.04, 0.10), uNightFactor);
      vec3 absorption = exp(-vec3(0.35, 0.09, 0.06) * approxDepth);
      vec3 waterBody = uUseDepthColor > 0.5
        ? mix(deepCol, shallowCol, clamp(absorption.g, 0.0, 1.0))
        : mix(deepCol, shallowCol, 0.45);

      // Dual-layer animated underwater caustics in shallow water
      if (uUseCaustics > 0.5) {
        float c1 = sin(p.x * 0.55 + uTime * 2.1 + fftSlope.x * 4.0) * cos(p.y * 0.51 - uTime * 1.7);
        float c2 = sin((p.x * 0.37 - p.y * 0.43) + uTime * 2.6);
        float caust = pow(clamp(abs(c1 + c2) * 0.52, 0.0, 1.0), 4.0);
        float shallowMask = exp(-approxDepth * 0.28) * (1.0 - uNightFactor * 0.82);
        waterBody += vec3(0.32, 0.68, 0.72) * caust * shallowMask * 0.55;
      }

      // Schlick Fresnel (F0 = 0.02 for water)
      vec3 V = normalize(cameraPosition - vWorldPos);
      float ndotv = clamp(dot(N, V), 0.0, 1.0);
      float fresnel = 0.02 + 0.98 * pow(1.0 - ndotv, 5.0);

      // Sun specular glint across FFT facets
      vec3 sunDir = normalize(vec3(0.45, 0.58, 0.62));
      vec3 H = normalize(sunDir + V);
      float spec = pow(max(0.0, dot(N, H)), 96.0) * (1.0 - uNightFactor * 0.85);

      vec3 finalCol = mix(waterBody, planarRefl, clamp(0.18 + fresnel * 0.78, 0.14, 0.88));
      finalCol += vec3(1.15, 1.06, 0.92) * spec * 1.35;

      // Jacobian Whitecap Foam + Shoreline Wave Wash (strictly ascending smoothstep edges)
      if (uUseFoam > 0.5) {
        float shoreWave = uUseShoreline > 0.5
          ? (1.0 - smoothstep(0.1, 2.6, approxDepth)) * (0.55 + 0.45 * sin(approxDepth * 6.5 - uTime * 3.1))
          : 0.0;
        float foamMask = clamp(fftJacobianFoam * 0.95 + shoreWave * 0.72 + smoothstep(0.68, 0.85, fftHeight) * 0.35, 0.0, 1.0);
        vec3 foamCol = mix(vec3(0.92, 0.96, 0.98), vec3(0.32, 0.40, 0.52), uNightFactor);
        finalCol = mix(finalCol, foamCol, foamMask * 0.75);
      }

      float distFade = 1.0 - smoothstep(280.0, 420.0, radialDist);
      float alpha = clamp((0.52 + fresnel * uOpacity) * distFade, 0.0, 0.92);
      if (alpha < 0.01) discard;
      gl_FragColor = vec4(finalCol, alpha);
    }
  `,
};

export interface ObuasiPlanarReflectionsProps {
  isNight: boolean;
}

export const ObuasiPlanarReflections = memo(function ObuasiPlanarReflections({
  isNight,
}: ObuasiPlanarReflectionsProps) {
  const { gl } = useThree();
  const perf = useMapPerfProfile();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const disabled = lowGraphics || perf.isSoft || perf.isLowSpec || isSoftwareWebGL(gl);

  if (disabled) return null;
  return <ActivePlanarReflectors isNight={isNight} isMobile={perf.isMobile} />;
});

const ActivePlanarReflectors = memo(function ActivePlanarReflectors({
  isNight,
  isMobile,
}: {
  isNight: boolean;
  isMobile: boolean;
}) {
  const oceanRef = useRef<Reflector | null>(null);
  const fftSolver = useMemo(() => new FFTOceanSolver(isMobile ? 32 : 64, 64, 9.0), [isMobile]);
  const rippleBuffer = useMemo(() => new WaterRippleBuffer(64), []);
  const fftFrameAccRef = useRef(0);

  const oceanReflector = useMemo(() => {
    const oceanRes = isMobile ? 192 : 384;
    const oceanGeo = new THREE.PlaneGeometry(860, 860);
    const oRef = new Reflector(oceanGeo, {
      color: 0x1a5f85,
      textureWidth: oceanRes,
      textureHeight: oceanRes,
      clipBias: 0.006,
      multisample: 0,
      shader: WATER_REFLECTOR_SHADER,
    });
    oRef.rotation.x = -Math.PI / 2;
    oRef.position.set(0, SEA_LEVEL + 0.02, 0);
    oRef.renderOrder = 2;
    oRef.raycast = () => null;
    const oMat = oRef.material as THREE.ShaderMaterial;
    oMat.transparent = true;
    oMat.depthWrite = false;
    oMat.polygonOffset = true;
    oMat.polygonOffsetFactor = 1;
    oMat.polygonOffsetUnits = 1;
    oMat.uniforms.tFFTOcean.value = fftSolver.texture;
    oMat.uniforms.tRipples.value = rippleBuffer.texture;

    const origOnBeforeRender = oRef.onBeforeRender.bind(oRef);
    let reflFrame = 0;
    let hasRenderedOnce = false;
    let cachedAtmoObj: THREE.Object3D | null = null;
    let cachedMistObj: THREE.Object3D | null = null;
    let cachedSceneRef: THREE.Scene | null = null;

    oRef.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
      const sw = useAAAQualityStore.getState().switches;
      if (!sw.planar_reflections || !sw.water_reflections) return;

      reflFrame++;
      const moving = LIVE_QFSTC_STATE.camVelocity > 0.25;
      const stride = isMobile ? (moving ? 4 : 12) : moving ? 3 : 10;
      if (hasRenderedOnce && reflFrame % stride !== 0) return;
      hasRenderedOnce = true;

      if (cachedSceneRef !== scene) {
        cachedSceneRef = scene;
        cachedAtmoObj = scene.getObjectByName("obuasi-atmosphere-volumetric-rain-fx") ?? null;
        cachedMistObj = scene.getObjectByName("obuasi-mist-canopy") ?? null;
      }

      const prevShadowAuto = renderer.shadowMap.autoUpdate;
      const prevAtmoVis = cachedAtmoObj ? cachedAtmoObj.visible : false;
      const prevMistVis = cachedMistObj ? cachedMistObj.visible : false;

      renderer.shadowMap.autoUpdate = false;
      if (cachedAtmoObj) cachedAtmoObj.visible = false;
      if (cachedMistObj) cachedMistObj.visible = false;

      try {
        origOnBeforeRender(renderer, scene, camera, geometry, material, group);
      } finally {
        renderer.shadowMap.autoUpdate = prevShadowAuto;
        if (cachedAtmoObj) cachedAtmoObj.visible = prevAtmoVis;
        if (cachedMistObj) cachedMistObj.visible = prevMistVis;
      }
    };

    return oRef;
  }, [isMobile, fftSolver, rippleBuffer]);

  const mountedRef = useRef(false);
  const { gl } = useThree();

  useEffect(() => {
    mountedRef.current = true;
    oceanRef.current = oceanReflector;
    // Ensure Reflector's internal HalfFloat renderTarget falls back cleanly if the GPU lacks renderable half-float
    try {
      const ctx = gl.getContext();
      const canHalfFloat =
        Boolean(ctx) &&
        (gl.capabilities.isWebGL2
          ? Boolean(ctx.getExtension("EXT_color_buffer_float") || ctx.getExtension("EXT_color_buffer_half_float"))
          : Boolean(ctx.getExtension("EXT_color_buffer_half_float")));
      if (!canHalfFloat) {
        const reflRt = oceanReflector.getRenderTarget();
        if (reflRt && reflRt.texture.type === THREE.HalfFloatType) {
          reflRt.texture.type = THREE.UnsignedByteType;
        }
      }
    } catch {}
    return () => {
      mountedRef.current = false;
      window.setTimeout(() => {
        if (mountedRef.current) return;
        oceanReflector.geometry.dispose();
        oceanReflector.dispose();
        fftSolver.dispose();
        rippleBuffer.dispose();
      }, 0);
    };
  }, [gl, oceanReflector, fftSolver, rippleBuffer]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta || 0.016);
    const t = clock.elapsedTime;
    const sw = useAAAQualityStore.getState().switches;

    // Step 2D Radix-2 FFT Ocean spectrum at ~30Hz (silky motion, <0.2ms avg CPU)
    fftFrameAccRef.current += dt;
    if (fftFrameAccRef.current >= 0.033) {
      fftFrameAccRef.current = 0;
      if (sw.fft_ocean) fftSolver.step(t);
      if (sw.ripples) {
        if (LIVE_GRAPHICS_STATE.rainIntensity > 0.1) {
          rippleBuffer.splash(Math.random(), Math.random(), 0.75);
        }
        rippleBuffer.step(0.955);
      }
    }

    const oRef = oceanRef.current;
    if (oRef) {
      oRef.position.y = SEA_LEVEL + 0.02 + Math.sin(t * 0.9) * 0.03;
      const mat = oRef.material as THREE.ShaderMaterial;
      const u = mat.uniforms;
      u.uTime.value = t;
      u.uRain.value = LIVE_GRAPHICS_STATE.rainIntensity;
      u.uNightFactor.value = LIVE_GRAPHICS_STATE.nightFactor;
      u.uOpacity.value = isNight ? 0.68 : 0.58;
      u.uUseFFT.value = sw.fft_ocean ? 1 : 0;
      u.uUsePlanarRefl.value = sw.planar_reflections && sw.water_reflections ? 1 : 0;
      u.uUseCaustics.value = sw.water_caustics ? 1 : 0;
      u.uUseFoam.value = sw.water_foam ? 1 : 0;
      u.uUseShoreline.value = sw.shoreline_waves ? 1 : 0;
      u.uUseDepthColor.value = sw.depth_based_water_color ? 1 : 0;
      u.uUseRefraction.value = sw.water_refraction ? 1 : 0;
      u.uUseRipples.value = sw.ripples ? 1 : 0;
    }
  });

  return (
    <group name="obuasi-planar-reflections">
      <primitive object={oceanReflector} />
    </group>
  );
});

export default ObuasiPlanarReflections;
