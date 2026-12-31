import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useGraphicsStore } from "../store/graphics";
export interface StudioEnvironmentOptions {
  disabled?: boolean;
  intensity?: number;
  resetIntensityOnDispose?: number;
  sigma?: number;
}
export interface StudioEnvironmentHandle {
  active: boolean;
  dispose: () => void;
}
const NOOP_HANDLE: StudioEnvironmentHandle = {active: false, dispose: () => {},};
export function hasPMREMSupport(renderer: THREE.WebGLRenderer | null | undefined): boolean {
  if (!renderer) return false;
  const ctx = typeof renderer.getContext === "function" ? renderer.getContext() : null;
  if (!ctx) return false;
  if (typeof ctx.isContextLost === "function" && ctx.isContextLost()) {return false;}
  if (ctx.drawingBufferWidth === 0 || ctx.drawingBufferHeight === 0) {return false;}
  const hasFloatRT = Boolean(renderer.extensions?.has("EXT_color_buffer_float") || renderer.extensions?.has("EXT_color_buffer_half_float"));
  if (!hasFloatRT) {return false;}
  if (!renderer.capabilities?.isWebGL2) {
    const hasLinearHalfFloat = Boolean(renderer.extensions?.has("OES_texture_half_float_linear") || renderer.extensions?.has("OES_texture_float_linear"));
    if (!hasLinearHalfFloat) return false;
  }
  return true;
}
export function applySafeStudioEnvironment(
  renderer: THREE.WebGLRenderer | null | undefined,
  scene: THREE.Scene | null | undefined,
  options: StudioEnvironmentOptions = {}
): StudioEnvironmentHandle {
  if (!renderer || !scene) return NOOP_HANDLE;
  const {disabled = false, intensity, resetIntensityOnDispose, sigma = 0.04,} = options;
  if (disabled || useGraphicsStore.getState().lowGraphics) {scene.environment = null; return NOOP_HANDLE;}
  if (!hasPMREMSupport(renderer)) {scene.environment = null; return NOOP_HANDLE;}
  const ctx = renderer.getContext();
  const prevOnShaderError = renderer.debug?.onShaderError;
  let shaderFailed = false;
  let pmrem: THREE.PMREMGenerator | null = null;
  let roomEnv: RoomEnvironment | null = null;
  let envTarget: THREE.WebGLRenderTarget | null = null;
  try {
    if (renderer.debug) {renderer.debug.onShaderError = () => {shaderFailed = true;};}
    if (typeof ctx.isContextLost === "function" && ctx.isContextLost()) {scene.environment = null; return NOOP_HANDLE;}
    pmrem = new THREE.PMREMGenerator(renderer);
    roomEnv = new RoomEnvironment();
    envTarget = pmrem.fromScene(roomEnv, sigma);
    const lostAfter = typeof ctx.isContextLost === "function" && ctx.isContextLost();
    if (shaderFailed || lostAfter || !envTarget?.texture) {
      try {envTarget?.dispose();} catch {}
      scene.environment = null;
      return NOOP_HANDLE;
    }
    scene.environment = envTarget.texture;
    if (intensity !== undefined && "environmentIntensity" in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = intensity;
    }
    const activeTarget = envTarget;
    return {
      active: true,
      dispose: () => {
        if (scene.environment === activeTarget.texture) {scene.environment = null;}
        if (resetIntensityOnDispose !== undefined && "environmentIntensity" in scene) {
          (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity =
            resetIntensityOnDispose;
        }
        try {activeTarget.dispose();} catch {}
      },
    };
  } catch {
    try {envTarget?.dispose();} catch {}
    scene.environment = null;
    return NOOP_HANDLE;
  } finally {
    if (renderer.debug) {renderer.debug.onShaderError = prevOnShaderError;}
    try {roomEnv?.dispose();} catch {}
    try {pmrem?.dispose();} catch {}
  }
}
export function bindSafeStudioEnvironment(
  renderer: THREE.WebGLRenderer | null | undefined,
  scene: THREE.Scene | null | undefined,
  options: StudioEnvironmentOptions = {}
): () => void {
  if (!renderer || !scene) return () => {};
  let cancelled = false;
  let rafId = 0;
  let handle: StudioEnvironmentHandle = NOOP_HANDLE;
  const dom = renderer.domElement;
  const scheduleApply = () => {
    if (cancelled) return;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      if (cancelled) return;
      handle.dispose();
      handle = applySafeStudioEnvironment(renderer, scene, options);
    });
  };
  const onContextLost = () => {
    if (rafId) {cancelAnimationFrame(rafId); rafId = 0;}
    handle.dispose();
    handle = NOOP_HANDLE;
  };
  const onContextRestored = () => {scheduleApply();};
  if (dom) {dom.addEventListener("webglcontextlost", onContextLost, false); dom.addEventListener("webglcontextrestored", onContextRestored, false);}
  scheduleApply();
  return () => {
    cancelled = true;
    if (rafId) {cancelAnimationFrame(rafId); rafId = 0;}
    if (dom) {dom.removeEventListener("webglcontextlost", onContextLost, false); dom.removeEventListener("webglcontextrestored", onContextRestored, false);}
    handle.dispose();
    handle = NOOP_HANDLE;
  };
}
