import type * as THREE from "three";

export const LIVE_GRAPHICS_STATE = {
  wetness: 0,
  rainIntensity: 0,
  stormFlash: 0,
  fogDensity: 0.14,
  nightFactor: 0,
  duskFactor: 0,
  weather: "clear" as string,
  hour: 14,
};

const _swGlCache = new WeakMap<THREE.WebGLRenderer, boolean>();

export function isSoftwareWebGL(gl: THREE.WebGLRenderer | null | undefined): boolean {
  if (!gl) return true;
  const cached = _swGlCache.get(gl);
  if (cached !== undefined) return cached;
  let isSw = false;
  try {
    const ctx = gl.getContext();
    if (ctx) {
      const dbg = ctx.getExtension("WEBGL_debug_renderer_info");
      const raw = dbg
        ? String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "")
        : String(ctx.getParameter(ctx.RENDERER) || "");
      isSw = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(raw);
    }
  } catch {
    isSw = false;
  }
  _swGlCache.set(gl, isSw);
  return isSw;
}
