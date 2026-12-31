import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { CopyShader } from "three/addons/shaders/CopyShader.js";
import { useMapPerfProfile } from "./pixel";
import { useGraphicsStore } from "../../store/graphics";
import { isSoftwareWebGL, LIVE_GRAPHICS_STATE } from "./liveGraphicsState";
import { useGame } from "../../store/game";
import { AAAFrameProfiler, Adaptive60FpsGovernor } from "../../engine/aaa/performanceEngine";
import {
  applyCameraHaltonJitter,
  computePhysicalCameraExposureGain,
  computeWhiteBalanceMultipliers,
  createAAAMasterPostShader,
} from "../../engine/aaa/postProcessingCameraEngine";
import { getColorScriptGradeForHour } from "../../engine/aaa/audioWorldEngine";
import { LIVE_AAA_LIGHTING } from "../../engine/aaa/lightingShadowsEngine";
import { useAAAQualityStore } from "../../engine/aaa/qualitySettings";

export interface ObuasiPostProcessingProps {
  weather: string;
}

interface ActivePipelineBundle {
  composer: EffectComposer;
  rt: THREE.WebGLRenderTarget;
  historyRt: THREE.WebGLRenderTarget;
  copyMat: THREE.ShaderMaterial;
  historyQuad: FullScreenQuad;
  renderPass: RenderPass;
  bloomPass: UnrealBloomPass;
  masterPass: ShaderPass;
  isHdrTarget: boolean;
}

function supportsRenderableHalfFloat(gl: THREE.WebGLRenderer): boolean {
  try {
    const ctx = gl.getContext();
    if (!ctx) return false;
    if (gl.capabilities.isWebGL2) {
      return Boolean(
        ctx.getExtension("EXT_color_buffer_float") || ctx.getExtension("EXT_color_buffer_half_float")
      );
    }
    return Boolean(ctx.getExtension("EXT_color_buffer_half_float"));
  } catch {
    return false;
  }
}

/**
 * Full AAA Post-Processing, Anti-Aliasing & GPU Profiler Pipeline:
 * - HDR Rendering (HalfFloat RGBA16F when color-renderable, safe UnsignedByte fallback on restricted mobile GPUs)
 * - 8-Frame Halton(2,3) Jitter + TAA Temporal Reprojection (YCoCg neighborhood clamp)
 * - FXAA 3.11 + CAS Sharpening
 * - GTAO + Contact Shadows + SSGI + SSR
 * - Selective Soft-Threshold Bloom
 * - Depth of Field (28/42/56/84 samples) + Hexagonal Cat-Eye Bokeh
 * - Motion Blur + Crepuscular Rays + Heat Shimmer
 * - LMS White Balance + Color Grading / Color Scripting + EV100/Auto/Local Exposure
 * - Exact AgX Tone Mapping (replaces ACES)
 * - Dynamic Resolution Scaling + EXT_disjoint_timer_query_webgl2 GPU Profiler + Rule #5 Auto-Budget Scale
 * - React 19 StrictMode safe lifecycle & automatic direct-render fallback if shader/FBO fails
 */
export const ObuasiPostProcessing = memo(function ObuasiPostProcessing({
  weather,
}: ObuasiPostProcessingProps) {
  const { gl } = useThree();
  const perf = useMapPerfProfile();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const disabled = lowGraphics || perf.isSoft || perf.isLowSpec || isSoftwareWebGL(gl);

  if (disabled) return null;
  return <ActivePostFXPipeline weather={weather} isMobile={perf.isMobile} />;
});

const ActivePostFXPipeline = memo(function ActivePostFXPipeline({
  weather,
  isMobile,
}: {
  weather: string;
  isMobile: boolean;
}) {
  const { gl, scene, camera, size } = useThree();

  const dprCap = isMobile ? 1.25 : 1.6;
  const bloomScale = isMobile ? 0.32 : 0.45;
  const lastAppliedDprRef = useRef<number>(Math.max(1.0, Math.min(gl.getPixelRatio(), dprCap)));
  const pipelineRef = useRef<ActivePipelineBundle | null>(null);
  const pipelineFailedRef = useRef(false);
  const shaderVerifiedRef = useRef(false);
  const frameIndexRef = useRef(0);
  const hasValidHistoryRef = useRef(false);
  const prevCamPosRef = useRef(new THREE.Vector3());
  const prevCamQuatRef = useRef(new THREE.Quaternion());
  const hasPrevCamRef = useRef(false);
  const sunNdcTmp = useMemo(() => new THREE.Vector3(), []);
  const wbTmp = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const profiler = useMemo(() => new AAAFrameProfiler(), []);
  const governor = useMemo(() => new Adaptive60FpsGovernor(), []);
  const autoExpSmoothRef = useRef(1.0);
  const sizeRef = useRef({ width: size.width, height: size.height });
  sizeRef.current.width = size.width;
  sizeRef.current.height = size.height;

  // Build and dispose the EffectComposer bundle cleanly inside useEffect so React 19 StrictMode
  // never reuses a disposed render target, shader material, or shared FullScreenQuad geometry.
  useEffect(() => {
    profiler.attachRenderer(gl);
    pipelineFailedRef.current = false;
    shaderVerifiedRef.current = false;
    hasValidHistoryRef.current = false;

    const dpr = Math.max(1.0, Math.min(gl.getPixelRatio(), dprCap));
    lastAppliedDprRef.current = dpr;
    const baseW = Math.max(1, Math.floor(sizeRef.current.width));
    const baseH = Math.max(1, Math.floor(sizeRef.current.height));
    const effW = Math.max(1, Math.floor(baseW * dpr));
    const effH = Math.max(1, Math.floor(baseH * dpr));

    const wantHDR = useAAAQualityStore.getState().switches.hdr_rendering;
    const canHalfFloat = supportsRenderableHalfFloat(gl);
    const isHdrTarget = Boolean(wantHDR && canHalfFloat);
    const rtType = isHdrTarget ? THREE.HalfFloatType : THREE.UnsignedByteType;

    // Pass logical dimensions to WebGLRenderTarget before composer.setPixelRatio/setSize
    // so EffectComposer never momentarily allocates dpr^2 targets.
    const rt = new THREE.WebGLRenderTarget(baseW, baseH, {
      type: rtType,
      samples: 0,
      depthBuffer: true,
      stencilBuffer: false,
    });

    const historyRt = new THREE.WebGLRenderTarget(effW, effH, {
      type: rtType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });

    const copyMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms),
      vertexShader: CopyShader.vertexShader,
      fragmentShader: CopyShader.fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    const historyQuad = new FullScreenQuad(copyMat);

    const composer = new EffectComposer(gl, rt);
    composer.setPixelRatio(dpr);
    composer.setSize(baseW, baseH);

    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(1, Math.floor(baseW * bloomScale)),
        Math.max(1, Math.floor(baseH * bloomScale))
      ),
      0.16,
      0.32,
      0.92
    );
    if (!isHdrTarget) {
      // Ensure UnrealBloomPass internal targets also stay color-renderable when HalfFloat FBO is unsupported
      bloomPass.renderTargetBright.texture.type = THREE.UnsignedByteType;
      for (const hRt of bloomPass.renderTargetsHorizontal) hRt.texture.type = THREE.UnsignedByteType;
      for (const vRt of bloomPass.renderTargetsVertical) vRt.texture.type = THREE.UnsignedByteType;
    }

    const masterShader = createAAAMasterPostShader();
    const masterPass = new ShaderPass(masterShader);
    // Keep needsSwap=false on the final screen pass so composer.readBuffer retains the rendered HDR scene
    // for TAA history reprojection instead of swapping to the unrendered buffer.
    masterPass.needsSwap = false;
    masterPass.uniforms.uResolution.value.set(effW, effH);
    masterPass.uniforms.tHistory.value = historyRt.texture;
    masterPass.uniforms.uMobileBudget.value = isMobile ? 1 : 0;

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(masterPass);

    const bundle: ActivePipelineBundle = {
      composer,
      rt,
      historyRt,
      copyMat,
      historyQuad,
      renderPass,
      bloomPass,
      masterPass,
      isHdrTarget,
    };
    pipelineRef.current = bundle;

    return () => {
      pipelineRef.current = null;
      hasValidHistoryRef.current = false;
      if ((camera as THREE.PerspectiveCamera).clearViewOffset) {
        (camera as THREE.PerspectiveCamera).clearViewOffset();
      }
      // Dispose only per-instance materials and render targets (never dispose Pass.js shared _geometry)
      copyMat.dispose();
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
      historyRt.dispose();
      profiler.dispose();
    };
  }, [gl, scene, camera, dprCap, bloomScale, isMobile, profiler]);

  // Resize composer targets when viewport dimensions change
  useEffect(() => {
    const pipeline = pipelineRef.current;
    if (!pipeline) return;
    const dpr = Math.max(1.0, Math.min(gl.getPixelRatio(), dprCap));
    lastAppliedDprRef.current = dpr;
    const baseW = Math.max(1, Math.floor(size.width));
    const baseH = Math.max(1, Math.floor(size.height));
    const w = Math.max(1, Math.floor(baseW * dpr));
    const h = Math.max(1, Math.floor(baseH * dpr));
    pipeline.composer.setPixelRatio(dpr);
    pipeline.composer.setSize(baseW, baseH);
    pipeline.historyRt.setSize(w, h);
    hasValidHistoryRef.current = false;
    pipeline.masterPass.uniforms.uResolution.value.set(w, h);
    pipeline.bloomPass.resolution.set(
      Math.max(1, Math.floor(baseW * bloomScale)),
      Math.max(1, Math.floor(baseH * bloomScale))
    );
  }, [gl, size.width, size.height, dprCap, bloomScale]);

  useFrame((state, rawDelta) => {
    const pipeline = pipelineRef.current;
    if (!pipeline || pipelineFailedRef.current) {
      gl.setRenderTarget(null);
      gl.render(scene, camera);
      return;
    }

    const dt = Math.min(0.05, rawDelta || 0.016);
    const aaa = useAAAQualityStore.getState();
    const sw = aaa.switches;
    const params = aaa.getEffectiveParams();
    frameIndexRef.current++;

    // Locked 60 FPS Smart Auto-Scaling driven by this scene's real frame delta
    const gov = governor.update(rawDelta, 16.67);
    const liveDpr = Math.max(0.68, Math.min(gl.getPixelRatio() * gov.renderScale, dprCap));
    const baseW = Math.max(1, Math.floor(size.width));
    const baseH = Math.max(1, Math.floor(size.height));
    if (Math.abs(liveDpr - lastAppliedDprRef.current) > 0.05) {
      lastAppliedDprRef.current = liveDpr;
      const w = Math.max(1, Math.floor(baseW * liveDpr));
      const h = Math.max(1, Math.floor(baseH * liveDpr));
      const bloomTierMult = gov.autoScaleTier === 2 ? 0.72 : gov.autoScaleTier === 1 ? 0.85 : 1.0;
      pipeline.composer.setPixelRatio(liveDpr);
      pipeline.composer.setSize(baseW, baseH);
      pipeline.historyRt.setSize(w, h);
      hasValidHistoryRef.current = false;
      pipeline.masterPass.uniforms.uResolution.value.set(w, h);
      pipeline.bloomPass.resolution.set(
        Math.max(1, Math.floor(baseW * bloomScale * bloomTierMult)),
        Math.max(1, Math.floor(baseH * bloomScale * bloomTierMult))
      );
    }

    // Estimate screen-space camera motion vector for TAA & Motion Blur
    let velX = 0;
    let velY = 0;
    if (hasPrevCamRef.current) {
      const dx = camera.position.x - prevCamPosRef.current.x;
      const dy = camera.position.y - prevCamPosRef.current.y;
      const dz = camera.position.z - prevCamPosRef.current.z;
      const dq = 1 - Math.abs(camera.quaternion.dot(prevCamQuatRef.current));
      velX = THREE.MathUtils.clamp((dx + dz * 0.5) * 0.002 + dq * 0.4, -0.04, 0.04);
      velY = THREE.MathUtils.clamp(dy * 0.002 + dq * 0.25, -0.04, 0.04);
    }
    prevCamPosRef.current.copy(camera.position);
    prevCamQuatRef.current.copy(camera.quaternion);
    hasPrevCamRef.current = true;

    // Sub-pixel 8-frame Halton(2,3) Jitter ONLY when TAA + temporal history are active and camera is steady
    const pCam = camera as THREE.PerspectiveCamera;
    const rw = Math.max(1, Math.floor(baseW * liveDpr));
    const rh = Math.max(1, Math.floor(baseH * liveDpr));
    const cameraSteady = Math.hypot(velX, velY) < 0.0015;
    const applyJitter =
      sw.taa && sw.temporal_reprojection && hasValidHistoryRef.current && cameraSteady && rw >= 32 && rh >= 32;
    const [jx, jy] = applyJitter ? applyCameraHaltonJitter(pCam, frameIndexRef.current, rw, rh) : [0, 0];

    const night = LIVE_GRAPHICS_STATE.nightFactor;
    const dusk = LIVE_GRAPHICS_STATE.duskFactor;
    const wet = LIVE_GRAPHICS_STATE.wetness;
    const flash = LIVE_GRAPHICS_STATE.stormFlash;
    const isRain = weather === "rain" || weather === "thunderstorm";
    const isDrizzle = weather === "drizzle";
    const rainPostFactor = isRain ? 1.0 : isDrizzle ? 0.48 : wet;

    // Selective HDR Bloom (crisp night neon/streetlamps & golden-hour highlights without daylight washout)
    const bloomAllowed = Boolean(sw.bloom);
    const targetThreshold = isRain ? 0.78 : isDrizzle ? 0.82 : night > 0.5 ? 0.72 : dusk > 0.25 ? 0.80 : 0.90;
    const targetStrength = !bloomAllowed
      ? 0
      : (night > 0.5 ? 0.42 : dusk > 0.25 ? 0.30 : 0.16) + wet * 0.07 + flash * 0.18;
    pipeline.bloomPass.threshold = THREE.MathUtils.damp(pipeline.bloomPass.threshold, targetThreshold, 4.0, dt);
    pipeline.bloomPass.strength = THREE.MathUtils.damp(pipeline.bloomPass.strength, targetStrength, 4.0, dt);
    pipeline.bloomPass.radius = THREE.MathUtils.damp(pipeline.bloomPass.radius, night > 0.5 || isRain || isDrizzle ? 0.46 : 0.34, 4.0, dt);
    pipeline.bloomPass.enabled = bloomAllowed && pipeline.bloomPass.strength > 0.012;

    // Project Sun position into screen UV for Crepuscular Rays
    sunNdcTmp.copy(LIVE_AAA_LIGHTING.sunDirection).multiplyScalar(220).add(camera.position).project(camera);

    // EV100 + Auto-Exposure eye adaptation + Color Scripting
    const physExp = computePhysicalCameraExposureGain();
    const targetAutoExp = sw.auto_exposure ? (night > 0.5 ? 1.18 : dusk > 0.25 ? 1.07 : 1.0) : 1.0;
    autoExpSmoothRef.current = THREE.MathUtils.damp(autoExpSmoothRef.current, targetAutoExp, 1.8, dt);

    const hourNow = Number(useGame.getState().mapHour ?? 14);
    const grade = getColorScriptGradeForHour(hourNow);
    computeWhiteBalanceMultipliers(aaa.whiteBalanceKelvin, aaa.whiteBalanceTint, wbTmp);

    const u = pipeline.masterPass.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uJitter.value.set(jx, jy);
    u.uCameraVelocity.value.set(velX, velY);
    u.uSunScreenPos.value.set(
      THREE.MathUtils.clamp(sunNdcTmp.x * 0.5 + 0.5, 0.05, 0.95),
      THREE.MathUtils.clamp(sunNdcTmp.y * 0.5 + 0.5, 0.05, 0.95)
    );
    u.uNightFactor.value = night;
    u.uRainFactor.value = rainPostFactor;

    // Push all live AAA switches & quality tier parameters into shader uniforms
    u.uUseAgX.value = sw.agx ? 1 : 0;
    u.uUseToneMapping.value = sw.tone_mapping ? 1 : 0;
    u.uExposure.value = (1.06 + flash * 0.32) * physExp;
    u.uAutoExposureGain.value = autoExpSmoothRef.current;
    u.uLocalExposure.value = sw.local_exposure ? 1 : 0;

    u.uUseWhiteBalance.value = sw.white_balance ? 1 : 0;
    u.uWhiteBalanceRGB.value.copy(wbTmp);
    u.uUseColorGrading.value = sw.color_grading ? 1 : 0;
    u.uLift.value.set(grade.lift[0], grade.lift[1], grade.lift[2]);
    u.uGamma.value.set(grade.gamma[0], grade.gamma[1], grade.gamma[2]);
    u.uGain.value.set(grade.gain[0], grade.gain[1], grade.gain[2]);

    u.uUseGTAO.value = sw.gtao && sw.ambient_occlusion ? 1 : 0;
    u.uAOStep.value = params.aoQualityStep;
    u.uUseSSGI.value = sw.ssgi && sw.realtime_gi ? 1 : 0;
    u.uSSGIRays.value = params.ssgiExtraRays;
    u.uUseSSR.value = sw.ssr || sw.hi_z_ssr || sw.stochastic_ssr ? 1 : 0;
    u.uSSRSteps.value = params.ssrSteps;
    u.uUseContactShadows.value = sw.contact_shadows || sw.screen_space_shadows ? 1 : 0;

    u.uUseDoF.value = sw.dof ? 1 : 0;
    u.uDoFSamples.value = params.dofSamples;
    u.uUseBokeh.value = sw.bokeh ? 1 : 0;
    u.uApertureFStop.value = aaa.cameraApertureFStop;
    u.uUseMotionBlur.value = sw.motion_blur || sw.per_object_motion_blur ? 1 : 0;
    u.uUseCrepuscular.value = sw.crepuscular_rays || sw.god_rays ? 1 : 0;
    u.uUseHeatShimmer.value = sw.heat_shimmer ? 1 : 0;
    u.uUseVignette.value = sw.vignette ? 1 : 0;
    u.uUseCAS.value = sw.sharpening ? 1 : 0;

    u.uUseTAA.value = sw.taa && sw.temporal_reprojection ? 1 : 0;
    u.uHasHistory.value = hasValidHistoryRef.current ? 1 : 0;
    u.uUseFXAA.value = sw.fxaa ? 1 : 0;
    u.uMobileBudget.value = isMobile ? 1 : 0;

    const dm = aaa.debugOverlayMode;
    u.uDebugMode.value =
      dm === "greyscale_value" ? 1 : dm === "silhouette_black" ? 2 : dm === "gtao_only" ? 3 : dm === "normals" ? 4 : 0;

    try {
      profiler.beginPass("postprocessing", "postProcessing");
      pipeline.composer.render();
      profiler.endPass();

      // Verify on first composed frame that the master shader linked cleanly & FBO is complete;
      // if a mobile GPU driver failed to link masterPass, immediately switch to direct rendering
      // so the 3D scene can never stall on a flat clearColor screen.
      if (!shaderVerifiedRef.current) {
        shaderVerifiedRef.current = true;
        const ctx = gl.getContext();
        const progInfo = gl.properties.get(pipeline.masterPass.material) as
          | { currentProgram?: { program?: WebGLProgram; diagnostics?: { runnable?: boolean } } }
          | undefined;
        const diag = progInfo?.currentProgram?.diagnostics;
        const prog = progInfo?.currentProgram?.program;
        const linked =
          (diag ? diag.runnable !== false : true) &&
          (!prog || !ctx || Boolean(ctx.getProgramParameter(prog, ctx.LINK_STATUS)));
        if (!linked) {
          console.warn("[ObuasiPostFX] Master post shader failed to link on this GPU; falling back to direct render.");
          pipelineFailedRef.current = true;
          gl.setRenderTarget(null);
          gl.render(scene, camera);
          return;
        }
      }

      // Copy current HDR scene buffer into historyRt for next frame's TAA reprojection
      if (sw.taa && sw.temporal_reprojection && pipeline.composer.readBuffer) {
        const prevTarget = gl.getRenderTarget();
        pipeline.copyMat.uniforms.tDiffuse.value = pipeline.composer.readBuffer.texture;
        gl.setRenderTarget(pipeline.historyRt);
        pipeline.historyQuad.render(gl);
        gl.setRenderTarget(prevTarget);
        hasValidHistoryRef.current = true;
      } else {
        hasValidHistoryRef.current = false;
      }
    } catch (err) {
      console.warn("[ObuasiPostFX] Composer error; falling back to direct scene render:", err);
      pipelineFailedRef.current = true;
      gl.setRenderTarget(null);
      gl.render(scene, camera);
    } finally {
      // Always clear sub-pixel jitter before raycasting / UI projection
      if (applyJitter && pCam.clearViewOffset) {
        pCam.clearViewOffset();
      }
    }

    profiler.pollGpuQueries(gl, dt);
  }, 1);

  return null;
});

export default ObuasiPostProcessing;
