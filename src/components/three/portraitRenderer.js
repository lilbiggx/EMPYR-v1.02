import { renderIllustrativePortrait } from "./illustrativePortrait";
const MAX_CACHE = 320;
const _cache = new Map();
export function portraitCacheKey(vLook = {}) {
  return JSON.stringify([
    vLook.female ? 1 : 0,
    vLook.skin || "",
    vLook.top || "",
    vLook.bottom || "",
    vLook.hair || "",
    vLook.hairStyle || "",
    vLook.beard || "",
    vLook.build || "",
    vLook.height || "",
    vLook.face || "",
    vLook.nose || "",
    vLook.brows || "",
    vLook.ears || "",
    vLook.marks || "",
    vLook.glasses || "",
    vLook.shades ? 1 : 0,
    vLook.shorts ? 1 : 0,
    vLook.hood ? 1 : 0,
    vLook.jacket ? 1 : 0,
    vLook.stripes ? 1 : 0,
    vLook.stripeColor || "",
    vLook.armor || "",
    vLook.chain ? 1 : 0,
    vLook.hat ? `${vLook.hat.model || "fedora"}:${vLook.hat.color || ""}` : "",
    vLook.primary ? `${vLook.primary.model || ""}:${vLook.primary.color || ""}` : "",
    vLook.secondary ? `${vLook.secondary.model || ""}:${vLook.secondary.color || ""}` : "",
    vLook.melee ? `${vLook.melee.model || ""}:${vLook.melee.color || ""}` : "",
    vLook.expression || "neutral",
    vLook.backdropTone || "",
    vLook.heatAlert ? 1 : 0,
    vLook.rivalryWar ? 1 : 0,
  ]);
}
export function renderPortrait3D(vLook) {
  if (!vLook) return null;
  const key = portraitCacheKey(vLook);
  if (_cache.has(key)) {
    const val = _cache.get(key);
    _cache.delete(key);
    _cache.set(key, val);
    return val;
  }
  const dataUrl = renderIllustrativePortrait(vLook, key);
  if (dataUrl && dataUrl.startsWith("data:image/png")) {
    if (_cache.size >= MAX_CACHE) {_cache.delete(_cache.keys().next().value);}
    _cache.set(key, dataUrl);
    return dataUrl;
  }
  return null;
}
