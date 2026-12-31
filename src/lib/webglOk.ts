let _webglOkCache: boolean | null = null;

export function webglOk(): boolean {
  if (_webglOkCache !== null) return _webglOkCache;
  try {
    if (typeof window === "undefined") return false;
    const c = document.createElement("canvas");
    const gl =
      window.WebGLRenderingContext &&
      (c.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
        c.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
        c.getContext("experimental-webgl"));
    if (gl) {
      (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
      _webglOkCache = true;
      return true;
    }
    _webglOkCache = false;
    return false;
  } catch {
    _webglOkCache = false;
    return false;
  }
}
