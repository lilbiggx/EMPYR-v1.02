import {dynamicAudioManager, type AmbientMixSnapshot, type DayPhase,} from "./dynamicAudioManager";
import type { SpatialZoneTelemetry } from "./spatialAudioManager";
import type {
  MunicipalAudioSnapshot,
  MunicipalChannelPrefs,
  MunicipalCueKind,
  MunicipalSceneContext,
} from "./municipalAudioManager";
import {zoomAudioManager, type ZoomAudioSnapshot, type ZoomTier,} from "./zoomAudioManager";
import { triggerHaptic } from "./haptics";
export {
  dynamicAudioManager,
  zoomAudioManager,
  type AmbientMixSnapshot,
  type DayPhase,
  type SpatialZoneTelemetry,
  type MunicipalAudioSnapshot,
  type MunicipalChannelPrefs,
  type MunicipalCueKind,
  type MunicipalSceneContext,
  type ZoomAudioSnapshot,
  type ZoomTier,
};
let _spatialMod: typeof import("./spatialAudioManager") | null = null;
let _municipalMod: typeof import("./municipalAudioManager") | null = null;
let _extraAudioPromise: Promise<void> | null = null;
const DEFAULT_MUNICIPAL_PREFS = { trafficEnabled: true, trafficVolume: 0.5, sirensEnabled: true, sirensVolume: 0.5 };
function ensureExtraAudioLoaded(attach?: () => void) {
  if (_spatialMod && _municipalMod) {
    attach?.();
    return;
  }
  if (!_extraAudioPromise) {
    _extraAudioPromise = Promise.all([
      import("./spatialAudioManager"),
      import("./municipalAudioManager"),
    ]).then(([s, m]) => {
      _spatialMod = s;
      _municipalMod = m;
      attach?.();
    }).catch(() => {});
  } else if (attach) {
    _extraAudioPromise.then(() => attach()).catch(() => {});
  }
}
export type SoundKind = "tap" | "tab" | "toggle" | "confirm" | "cash" | "error";
export type TonalSoundKind =
  | "tap"
  | "tick"
  | "tab"
  | "toggle_on"
  | "toggle_off"
  | "confirm"
  | "cash"
  | "coin"
  | "error"
  | "warning"
  | "heat"
  | "open"
  | "close"
  | "select"
  | "level_up"
  | "reward"
  | "notification"
  | "combo";
export type CombatSoundKind = "hit" | "block" | "dodge" | "ko";
export type WeaponSoundKind =
  | "rifle" | "shotgun" | "smg" | "pistol" | "revolver" | "silenced" | "machete" | "knife" | "baton" | "knuckles" | "fists";
export interface SoundPrefs {
  enabled: boolean;
  ambient: boolean;
  sfx: boolean;
  tonalSfx: boolean;
  lofi: boolean;
  masterVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  lofiVolume: number;
}
const STORAGE_KEY = "ge_sound_prefs_v1";
const DEFAULT_PREFS: SoundPrefs = {enabled: true, ambient: true, sfx: true, tonalSfx: true, lofi: true, masterVolume: 0.7, ambientVolume: 0.55, sfxVolume: 0.78, lofiVolume: 0.45,};
const AUDIO_BASE = `${(import.meta.env.BASE_URL || "/").replace(/\/?$/, "/")}audio/`;
const AUDIO_FILES = {
  accra_day: `${AUDIO_BASE}accra_day.mp3`,
  accra_night: `${AUDIO_BASE}accra_night.mp3`,
  rain_tropical: `${AUDIO_BASE}rain_tropical.mp3`,
  afrobeats_lofi: `${AUDIO_BASE}afrobeats_lofi.mp3`,
  car_passby: `${AUDIO_BASE}car_passby.mp3`,
  siren_accra: `${AUDIO_BASE}siren_accra.mp3`,
  horn_trotro: `${AUDIO_BASE}horn_trotro.mp3`,
  harbour_ship: `${AUDIO_BASE}harbour_ship.mp3`,
  thunder_crack: `${AUDIO_BASE}thunder_crack.mp3`,
  fire_blaze: `${AUDIO_BASE}fire_blaze.mp3`,
  ufo_visit: `${AUDIO_BASE}ufo_visit.mp3`,
  ui_tap: `${AUDIO_BASE}ui_tap.mp3`,
  ui_tab: `${AUDIO_BASE}ui_tab.mp3`,
  ui_toggle: `${AUDIO_BASE}ui_toggle.mp3`,
  ui_confirm: `${AUDIO_BASE}ui_confirm.mp3`,
  ui_error: `${AUDIO_BASE}ui_error.mp3`,
  cash_register: `${AUDIO_BASE}cash_register.mp3`,
  combat_hit: `${AUDIO_BASE}combat_hit.mp3`,
  combat_block: `${AUDIO_BASE}combat_block.mp3`,
  combat_dodge: `${AUDIO_BASE}combat_dodge.mp3`,
  combat_ko: `${AUDIO_BASE}combat_ko.mp3`,
} as const;
type AudioKey = keyof typeof AUDIO_FILES;
const LOOP_KEYS = new Set<AudioKey>(["accra_day", "accra_night", "rain_tropical", "afrobeats_lofi",]);
function clamp01(v: unknown, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}
function loadPrefs(): SoundPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    return {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : DEFAULT_PREFS.enabled,
      ambient: typeof parsed.ambient === "boolean" ? parsed.ambient : DEFAULT_PREFS.ambient,
      sfx: typeof parsed.sfx === "boolean" ? parsed.sfx : DEFAULT_PREFS.sfx,
      tonalSfx: typeof parsed.tonalSfx === "boolean" ? parsed.tonalSfx : DEFAULT_PREFS.tonalSfx,
      lofi: typeof parsed.lofi === "boolean" ? parsed.lofi : DEFAULT_PREFS.lofi,
      masterVolume: clamp01(parsed.masterVolume, DEFAULT_PREFS.masterVolume),
      ambientVolume: clamp01(parsed.ambientVolume, DEFAULT_PREFS.ambientVolume),
      sfxVolume: clamp01(parsed.sfxVolume, DEFAULT_PREFS.sfxVolume),
      lofiVolume: clamp01(parsed.lofiVolume, DEFAULT_PREFS.lofiVolume),
    };
  } catch {return { ...DEFAULT_PREFS };}
}
let currentPrefs: SoundPrefs = loadPrefs();
const listeners = new Set<(prefs: SoundPrefs) => void>();
export function getSoundPrefs(): SoundPrefs {return { ...currentPrefs };}
export function subscribeSoundPrefs(fn: (prefs: SoundPrefs) => void): () => void {listeners.add(fn); return () => {listeners.delete(fn);};}
function emitPrefs() {const snap = getSoundPrefs(); listeners.forEach((fn) => {try {fn(snap);} catch {}});}
let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let compressor: DynamicsCompressorNode | null = null;
let ambientGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let lofiGain: GainNode | null = null;
let reverbNode: ConvolverNode | null = null;
let reverbSendGain: GainNode | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;
function getNoiseBuffer(c: AudioContext): AudioBuffer {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === c.sampleRate) {return sharedNoiseBuffer;}
  const len = Math.floor(c.sampleRate * 0.7);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {data[i] = Math.random() * 2 - 1;}
  sharedNoiseBuffer = buf;
  return buf;
}
let lofiSource: AudioBufferSourceNode | null = null;
let lofiRunning = false;
let initialized = false;
let preloadingCore = false;
let lastClickAt = 0;
const decodedCache = new Map<AudioKey, AudioBuffer>();
const pendingLoads = new Map<AudioKey, Promise<AudioBuffer | null>>();
function getAudioContextCtor(): (new () => AudioContext) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {AudioContext?: new () => AudioContext; webkitAudioContext?: new () => AudioContext;};
  return w.AudioContext || w.webkitAudioContext || null;
}
function buildCourtyardImpulse(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const len = Math.floor(sr * 1.25);
  const ir = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const decay = Math.exp(-t * 4.2) * 0.45;
      const white = Math.random() * 2 - 1;
      lp = lp * 0.62 + white * 0.38;
      let sample = lp * decay;
      if (i === Math.floor(sr * (0.042 + ch * 0.008))) sample += 0.28;
      if (i === Math.floor(sr * (0.115 + ch * 0.011))) sample += 0.16;
      if (i === Math.floor(sr * (0.21 + ch * 0.014))) sample += 0.09;
      data[i] = sample;
    }
  }
  return ir;
}
function ensureContext(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  if (!ctx) {
    try {
      ctx = new Ctor();
      masterGain = ctx.createGain();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(16, ctx.currentTime);
      compressor.ratio.setValueAtTime(3.8, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);
      ambientGain = ctx.createGain();
      sfxGain = ctx.createGain();
      lofiGain = ctx.createGain();
      reverbNode = ctx.createConvolver();
      reverbNode.buffer = buildCourtyardImpulse(ctx);
      reverbSendGain = ctx.createGain();
      reverbSendGain.gain.setValueAtTime(0.24, ctx.currentTime);
      reverbSendGain.connect(reverbNode);
      reverbNode.connect(masterGain);
      ambientGain.connect(masterGain);
      sfxGain.connect(masterGain);
      lofiGain.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
      dynamicAudioManager.attachHost({
        getContext: () => ctx,
        getAmbientBus: () => ambientGain,
        getReverbSend: () => reverbSendGain,
        isAmbientPlaybackAllowed: () => {const hidden = typeof document !== "undefined" && document.visibilityState === "hidden"; return currentPrefs.enabled && currentPrefs.ambient && !hidden;},
        loadBuffer: (key) => loadAudioBuffer(key),
        playOneShot: (key, opts) => playSample(key, opts),
      });
      dynamicAudioManager.ensureLayerGraph(ctx, ambientGain);
      ensureExtraAudioLoaded(() => {
        if (!ctx || !ambientGain) return;
        const host = {
          getContext: () => ctx,
          getAmbientBus: () => ambientGain,
          getReverbSend: () => reverbSendGain,
          isAmbientPlaybackAllowed: () => {const hidden = typeof document !== "undefined" && document.visibilityState === "hidden"; return currentPrefs.enabled && currentPrefs.ambient && !hidden;},
          playOneShot: (key: any, opts: any) => playSample(key, opts),
        };
        _spatialMod?.spatialAudioManager.attachHost(host);
        _municipalMod?.municipalAudioManager.attachHost(host);
      });
      zoomAudioManager.attachHost({
        getContext: () => ctx,
        getAmbientBus: () => ambientGain,
        getReverbSend: () => reverbSendGain,
        isAmbientPlaybackAllowed: () => {const hidden = typeof document !== "undefined" && document.visibilityState === "hidden"; return currentPrefs.enabled && currentPrefs.ambient && !hidden;},
        playOneShot: (key, opts) => playSample(key, opts),
      });
      applyGainLevels(true);
    } catch {ctx = null; return null;}
  }
  return ctx;
}
function prepareSeamlessLoopBuffer(c: AudioContext, raw: AudioBuffer): AudioBuffer {
  const sr = raw.sampleRate;
  const trimStart = Math.min(Math.floor(sr * 0.036), Math.floor(raw.length * 0.05));
  const trimEnd = Math.min(Math.floor(sr * 0.042), Math.floor(raw.length * 0.05));
  const usable = raw.length - trimStart - trimEnd;
  if (usable < sr * 0.5) return raw;
  const xf = Math.min(Math.floor(sr * 0.032), Math.floor(usable * 0.08));
  const outLen = usable - xf;
  const out = c.createBuffer(raw.numberOfChannels, outLen, sr);
  for (let ch = 0; ch < raw.numberOfChannels; ch++) {
    const src = raw.getChannelData(ch);
    const dst = out.getChannelData(ch);
    for (let i = 0; i < outLen; i++) {dst[i] = src[trimStart + i];}
    for (let i = 0; i < xf; i++) {
      const t = i / xf;
      const a = Math.sin(t * Math.PI * 0.5);
      const b = Math.cos(t * Math.PI * 0.5);
      const tailIdx = trimStart + outLen + i;
      dst[i] = dst[i] * a + src[tailIdx] * b;
    }
  }
  return out;
}
async function loadAudioBuffer(key: AudioKey): Promise<AudioBuffer | null> {
  const cached = decodedCache.get(key);
  if (cached) return cached;
  const existing = pendingLoads.get(key);
  if (existing) return existing;
  const c = ensureContext();
  if (!c) return null;
  const p = (async () => {
    try {
      const res = await fetch(AUDIO_FILES[key], { cache: "force-cache" });
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await c.decodeAudioData(arr);
      const finalBuf = LOOP_KEYS.has(key) ? prepareSeamlessLoopBuffer(c, decoded) : decoded;
      decodedCache.set(key, finalBuf);
      return finalBuf;
    } catch {return null;} finally {pendingLoads.delete(key);}
  })();
  pendingLoads.set(key, p);
  return p;
}
function preloadCoreAudio() {
  if (preloadingCore) return;
  preloadingCore = true;
  const priority: AudioKey[] = [
    "ui_tap",
    "ui_tab",
    "ui_toggle",
    "ui_confirm",
    "ui_error",
    "cash_register",
    "accra_day",
    "accra_night",
    "afrobeats_lofi",
    "car_passby",
    "siren_accra",
    "horn_trotro",
    "rain_tropical",
    "thunder_crack",
  ];
  for (const k of priority) {loadAudioBuffer(k).catch(() => {});}
}
export function syncEnvironmentAudio(hour: number, weather: string): void {dynamicAudioManager.syncEnvironment(hour, weather); zoomAudioManager.syncZoomContext({ hour, weather });}
export function syncZoomAudio(zoomDist: number, zoomTier?: ZoomTier): void {
  const mPrefs = _municipalMod?.municipalAudioManager.getSnapshot().prefs ?? DEFAULT_MUNICIPAL_PREFS;
  zoomAudioManager.syncZoomContext({zoomDist, zoomTier, trafficEnabled: mPrefs.trafficEnabled, trafficVolume: mPrefs.trafficVolume, sirensEnabled: mPrefs.sirensEnabled, sirensVolume: mPrefs.sirensVolume,});
}
export function updateSpatialAudioListener(
  targetX: number,
  targetZ: number,
  camHeight: number,
  rightX: number,
  rightZ: number,
  hour: number,
  weather: string,
  municipalMeta?: {heat?: number; wantedStars?: number; chaseActive?: boolean; zoomDist?: number; zoomTier?: ZoomTier;}
): void {
  ensureExtraAudioLoaded();
  _spatialMod?.spatialAudioManager.updateListener(targetX, targetZ, camHeight, rightX, rightZ, hour, weather);
  const tele = _spatialMod?.spatialAudioManager.getTelemetry() ?? { activeZoneName: "", nearestLandmark: "", soundscapeLabel: "" };
  const zoomDist = municipalMeta?.zoomDist ?? Math.max(8, camHeight * 1.15);
  const zoomTier: ZoomTier = municipalMeta?.zoomTier ?? (zoomDist < 22 ? "close" : zoomDist > 62 ? "far" : "mid");
  _municipalMod?.municipalAudioManager.syncMunicipalState({
    hour,
    weather,
    heat: municipalMeta?.heat,
    wantedStars: municipalMeta?.wantedStars,
    chaseActive: municipalMeta?.chaseActive,
    zoomDist,
    zoomTier,
    activeZoneName: tele.activeZoneName || tele.nearestLandmark,
    soundscapeLabel: tele.soundscapeLabel,
  });
  const mPrefs = _municipalMod?.municipalAudioManager.getSnapshot().prefs ?? DEFAULT_MUNICIPAL_PREFS;
  zoomAudioManager.syncZoomContext({
    zoomDist,
    zoomTier,
    hour,
    weather,
    heat: municipalMeta?.heat,
    wantedStars: municipalMeta?.wantedStars,
    chaseActive: municipalMeta?.chaseActive,
    trafficEnabled: mPrefs.trafficEnabled,
    trafficVolume: mPrefs.trafficVolume,
    sirensEnabled: mPrefs.sirensEnabled,
    sirensVolume: mPrefs.sirensVolume,
  });
}
export function triggerNatureCue(kind: "wildlife" | "birds"): void {
  const c = ensureContext();
  if (!c) return;
  if (c.state === "suspended") {c.resume().catch(() => {});}
  ensureExtraAudioLoaded(() => _spatialMod?.spatialAudioManager.triggerNatureCue(kind));
}
function applyGainLevels(immediate = false) {
  if (!ctx || !masterGain || !ambientGain || !sfxGain || !lofiGain) return;
  const now = ctx.currentTime;
  const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
  const targetMaster = currentPrefs.enabled && !hidden ? currentPrefs.masterVolume : 0;
  const targetAmbient = currentPrefs.enabled && currentPrefs.ambient && !hidden ? currentPrefs.ambientVolume * 0.85 : 0;
  const targetSfx = currentPrefs.enabled && currentPrefs.sfx ? currentPrefs.sfxVolume * 0.92 : 0;
  const targetLofi = currentPrefs.enabled && currentPrefs.lofi && !hidden ? currentPrefs.lofiVolume * 0.78 : 0;
  if (immediate) {
    masterGain.gain.setValueAtTime(targetMaster, now);
    ambientGain.gain.setValueAtTime(targetAmbient, now);
    sfxGain.gain.setValueAtTime(targetSfx, now);
    lofiGain.gain.setValueAtTime(targetLofi, now);
  } else {
    masterGain.gain.setTargetAtTime(targetMaster, now, 0.08);
    ambientGain.gain.setTargetAtTime(targetAmbient, now, 0.18);
    sfxGain.gain.setTargetAtTime(targetSfx, now, 0.03);
    lofiGain.gain.setTargetAtTime(targetLofi, now, 0.22);
  }
}
function createStereoPanner(c: AudioContext, pan: number): StereoPannerNode | null {
  try {
    if (typeof c.createStereoPanner === "function") {
      const p = c.createStereoPanner();
      p.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), c.currentTime);
      return p;
    }
  } catch {}
  return null;
}
function randRange(min: number, max: number): number {return min + Math.random() * (max - min);}
interface OneShotOptions {
  bus?: "ambient" | "sfx";
  gain?: number;
  rate?: number;
  pan?: number;
  panTo?: number;
  reverb?: number;
  lowpassHz?: number;
}
function playSample(key: AudioKey, opts: OneShotOptions = {}): void {
  const c = ensureContext();
  if (!c || !ambientGain || !sfxGain) return;
  if (c.state === "suspended") {c.resume().catch(() => {});}
  const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
  if (hidden && opts.bus === "ambient") return;
  const targetBus = opts.bus === "ambient" ? ambientGain : sfxGain;
  loadAudioBuffer(key).then((buf) => {
    if (!ctx || !targetBus) return;
    if (opts.bus === "ambient" && (!currentPrefs.enabled || !currentPrefs.ambient)) return;
    if (opts.bus !== "ambient" && (!currentPrefs.enabled || !currentPrefs.sfx)) return;
    if (!buf) {
      if (key === "siren_accra" || key === "car_passby" || key === "horn_trotro") {
        ensureExtraAudioLoaded(() => {
          if (!ctx || !targetBus || !_municipalMod) return;
          if (key === "siren_accra") _municipalMod.synthesizeProceduralSiren(ctx, targetBus, reverbSendGain, opts);
          else if (key === "car_passby") _municipalMod.synthesizeProceduralTrafficPassby(ctx, targetBus, reverbSendGain, opts);
          else if (key === "horn_trotro") _municipalMod.synthesizeProceduralHorn(ctx, targetBus, reverbSendGain, opts);
        });
      }
      return;
    }
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const rate = opts.rate ?? 1.0;
      src.playbackRate.setValueAtTime(rate, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(opts.gain ?? 0.85, now);
      let head: AudioNode = src;
      let lp: BiquadFilterNode | null = null;
      if (opts.lowpassHz) {
        lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(opts.lowpassHz, now);
        head.connect(lp);
        head = lp;
      }
      let panner: StereoPannerNode | null = null;
      if (typeof opts.pan === "number") {
        panner = createStereoPanner(ctx, opts.pan);
        if (panner) {
          if (typeof opts.panTo === "number") {const dur = buf.duration / Math.max(0.25, rate); panner.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, opts.panTo)), now + dur);}
          head.connect(panner);
          head = panner;
        }
      }
      head.connect(g);
      g.connect(targetBus);
      let wetGain: GainNode | null = null;
      if (opts.reverb && opts.reverb > 0 && reverbSendGain) {
        wetGain = ctx.createGain();
        wetGain.gain.setValueAtTime(opts.reverb, now);
        g.connect(wetGain);
        wetGain.connect(reverbSendGain);
      }
      src.start(now);
      src.onended = () => {
        try {
          src.disconnect();
          lp?.disconnect();
          panner?.disconnect();
          g.disconnect();
          wetGain?.disconnect();
        } catch {}
      };
    } catch {}
  });
}
export function triggerCricketChirp(): void {
  const c = ensureContext();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  if (!currentPrefs.enabled || !currentPrefs.ambient) return;
  dynamicAudioManager.triggerCricketChirp(true);
}
export function triggerDistantSiren(): void {
  const c = ensureContext();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  if (!currentPrefs.enabled || !currentPrefs.ambient) return;
  playSample("siren_accra", {bus: "ambient", gain: randRange(0.28, 0.42), rate: randRange(0.95, 1.06), pan: randRange(-0.72, 0.72), reverb: 0.55, lowpassHz: randRange(1650, 2600),});
}
export function triggerDistantHorn(): void {
  if (!ctx || ctx.state !== "running") return;
  if (!currentPrefs.enabled || !currentPrefs.ambient) return;
  if (Math.random() < 0.2) {triggerHarbourHorn(); return;}
  playSample("horn_trotro", {bus: "ambient", gain: randRange(0.2, 0.34), rate: randRange(0.92, 1.08), pan: randRange(-0.75, 0.75), reverb: 0.45, lowpassHz: randRange(1800, 2800),});
}
export function triggerHarbourHorn(): void {
  const c = ensureContext();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  if (!currentPrefs.enabled || !currentPrefs.ambient) return;
  playSample("harbour_ship", {bus: "ambient", gain: randRange(0.32, 0.48), rate: randRange(0.94, 1.04), pan: randRange(-0.85, -0.25), reverb: 0.65,});
}
export function triggerThunder(): void {
  const c = ensureContext();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  if (!currentPrefs.enabled || !currentPrefs.ambient) return;
  playSample("thunder_crack", {bus: "ambient", gain: randRange(0.65, 0.9), rate: randRange(0.9, 1.08), pan: randRange(-0.45, 0.45), reverb: 0.6,});
}
export function startRain(): void {
  if (typeof window === "undefined") return;
  if (!currentPrefs.enabled || !currentPrefs.ambient) return;
  const c = ensureContext();
  if (!c) return;
  dynamicAudioManager.startRain();
}
export function stopRain(): void {dynamicAudioManager.stopRain();}
export function startLofiBeat(): void {
  if (typeof window === "undefined") return;
  if (!currentPrefs.enabled || !currentPrefs.lofi) return;
  const c = ensureContext();
  if (!c || !lofiGain) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  if (lofiRunning && lofiSource) {applyGainLevels(); return;}
  lofiRunning = true;
  loadAudioBuffer("afrobeats_lofi").then((buf) => {
    if (!buf || !ctx || !lofiGain || !lofiRunning || lofiSource) return;
    if (!currentPrefs.enabled || !currentPrefs.lofi) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(lofiGain);
      src.start(ctx.currentTime);
      lofiSource = src;
      applyGainLevels();
    } catch {}
  });
}
export function stopLofiBeat(): void {
  lofiRunning = false;
  if (!lofiSource) return;
  const s = lofiSource;
  lofiSource = null;
  try {s.stop(); s.disconnect();} catch {}
}
export function startAmbient(): void {
  if (typeof window === "undefined") return;
  if (!currentPrefs.enabled || !currentPrefs.ambient) return;
  const c = ensureContext();
  if (!c || !ambientGain) return;
  if (c.state === "suspended") {c.resume().catch(() => {});}
  applyGainLevels();
  const mPrefs = _municipalMod?.municipalAudioManager.getSnapshot().prefs ?? DEFAULT_MUNICIPAL_PREFS;
  zoomAudioManager.syncZoomContext({trafficEnabled: mPrefs.trafficEnabled, trafficVolume: mPrefs.trafficVolume, sirensEnabled: mPrefs.sirensEnabled, sirensVolume: mPrefs.sirensVolume,});
  dynamicAudioManager.start();
  ensureExtraAudioLoaded(() => {
    _spatialMod?.spatialAudioManager.start();
    _municipalMod?.municipalAudioManager.start();
  });
  zoomAudioManager.start();
}
export function stopAmbient(): void {
  dynamicAudioManager.stop();
  _spatialMod?.spatialAudioManager.stop();
  _municipalMod?.municipalAudioManager.stop();
  zoomAudioManager.stop();
}
export function setSoundPrefs(partial: Partial<SoundPrefs>): SoundPrefs {
  currentPrefs = {
    enabled: typeof partial.enabled === "boolean" ? partial.enabled : currentPrefs.enabled,
    ambient: typeof partial.ambient === "boolean" ? partial.ambient : currentPrefs.ambient,
    sfx: typeof partial.sfx === "boolean" ? partial.sfx : currentPrefs.sfx,
    tonalSfx: typeof partial.tonalSfx === "boolean" ? partial.tonalSfx : currentPrefs.tonalSfx,
    lofi: typeof partial.lofi === "boolean" ? partial.lofi : currentPrefs.lofi,
    masterVolume: partial.masterVolume !== undefined ? clamp01(partial.masterVolume, currentPrefs.masterVolume) : currentPrefs.masterVolume,
    ambientVolume: partial.ambientVolume !== undefined ? clamp01(partial.ambientVolume, currentPrefs.ambientVolume) : currentPrefs.ambientVolume,
    sfxVolume: partial.sfxVolume !== undefined ? clamp01(partial.sfxVolume, currentPrefs.sfxVolume) : currentPrefs.sfxVolume,
    lofiVolume: partial.lofiVolume !== undefined ? clamp01(partial.lofiVolume, currentPrefs.lofiVolume) : currentPrefs.lofiVolume,
  };
  if (typeof window !== "undefined") {try {window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentPrefs));} catch {}}
  const wantsPlayback = currentPrefs.enabled && (currentPrefs.ambient || currentPrefs.lofi);
  const c = wantsPlayback ? ensureContext() : ctx;
  applyGainLevels();
  if (currentPrefs.enabled && currentPrefs.sfx) {preloadCoreAudio();}
  if (wantsPlayback && c) {
    preloadCoreAudio();
    const resumeDone = c.state === "suspended" ? c.resume() : Promise.resolve();
    resumeDone
      .then(() => {
        applyGainLevels();
        if (currentPrefs.enabled && currentPrefs.ambient) startAmbient(); else stopAmbient();
        if (currentPrefs.enabled && currentPrefs.lofi) startLofiBeat(); else stopLofiBeat();
      })
      .catch(() => {});
  } else {if (!currentPrefs.enabled || !currentPrefs.ambient) stopAmbient(); if (!currentPrefs.enabled || !currentPrefs.lofi) stopLofiBeat();}
  emitPrefs();
  return getSoundPrefs();
}
export interface ToneOptions {
  freq: number;
  freqEnd?: number;
  type?: OscillatorType;
  duration?: number;
  attack?: number;
  gain?: number;
  delay?: number;
  pan?: number;
  reverb?: number;
  lowpassHz?: number;
}
export function playTone(opts: ToneOptions): void {
  if (typeof window === "undefined") return;
  if (!currentPrefs.enabled || !currentPrefs.sfx || !currentPrefs.tonalSfx) return;
  const c = ensureContext();
  if (!c || !sfxGain) return;
  if (c.state === "suspended") { c.resume().catch(() => {}); }
  try {
    const start = c.currentTime + Math.max(0.002, opts.delay ?? 0.003);
    const dur = Math.max(0.025, opts.duration ?? 0.14);
    const atk = Math.min(dur * 0.45, Math.max(0.002, opts.attack ?? 0.007));
    const peak = Math.max(0.001, Math.min(0.42, opts.gain ?? 0.12));
    const osc = c.createOscillator();
    osc.type = opts.type ?? "triangle";
    osc.frequency.setValueAtTime(Math.max(40, opts.freq), start);
    if (typeof opts.freqEnd === "number" && opts.freqEnd > 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.freqEnd), start + dur);
    }
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peak, start + atk);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    let head: AudioNode = osc;
    let lp: BiquadFilterNode | null = null;
    if (opts.lowpassHz && opts.lowpassHz > 80) {
      lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(opts.lowpassHz, start);
      head.connect(lp);
      head = lp;
    }
    let panner: StereoPannerNode | null = null;
    if (typeof opts.pan === "number") {
      panner = createStereoPanner(c, opts.pan);
      if (panner) {
        head.connect(panner);
        head = panner;
      }
    }
    head.connect(env);
    env.connect(sfxGain);
    let wetGain: GainNode | null = null;
    if (opts.reverb && opts.reverb > 0 && reverbSendGain) {
      wetGain = c.createGain();
      wetGain.gain.setValueAtTime(Math.min(0.65, opts.reverb), start);
      env.connect(wetGain);
      wetGain.connect(reverbSendGain);
    }
    osc.start(start);
    osc.stop(start + dur + 0.025);
    osc.onended = () => {
      try {
        osc.disconnect();
        lp?.disconnect();
        panner?.disconnect();
        env.disconnect();
        wetGain?.disconnect();
      } catch {}
    };
  } catch {}
}
const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
export function playTonalSfx(
  kind: TonalSoundKind,
  opts: { step?: number; gainScale?: number; pan?: number } = {}
): void {
  if (typeof window === "undefined") return;
  if (!currentPrefs.enabled || !currentPrefs.sfx || !currentPrefs.tonalSfx) return;
  const gs = Math.max(0.1, Math.min(1.6, opts.gainScale ?? 1));
  const pan = opts.pan;
  const playNotes = (
    notes: Array<{ f: number; fe?: number; d?: number; t?: number; g?: number; w?: OscillatorType; rev?: number; lp?: number }>
  ) => {
    for (const n of notes) {
      playTone({
        freq: n.f,
        freqEnd: n.fe,
        duration: n.d ?? 0.14,
        delay: n.t ?? 0.003,
        gain: (n.g ?? 0.09) * gs,
        type: n.w ?? "triangle",
        reverb: n.rev ?? 0.14,
        lowpassHz: n.lp ?? 3600,
        pan,
      });
    }
  };
  switch (kind) {
    case "tick":
      playNotes([{ f: 659.25, fe: 587.33, d: 0.045, g: 0.055, w: "sine", rev: 0.05, lp: 4200 }]);
      break;
    case "tap":
      playNotes([
        { f: 523.25, fe: 493.88, d: 0.068, g: 0.075, w: "triangle", rev: 0.08, lp: 3200 },
        { f: 1046.5, d: 0.04, g: 0.028, w: "sine", rev: 0.06, lp: 4600 },
      ]);
      break;
    case "tab":
      playNotes([
        { f: 392.0, d: 0.075, g: 0.075, w: "triangle", rev: 0.1, lp: 3000 },
        { f: 523.25, d: 0.11, t: 0.036, g: 0.08, w: "sine", rev: 0.14, lp: 3800 },
      ]);
      break;
    case "toggle_on":
      playNotes([
        { f: 440.0, d: 0.085, g: 0.08, w: "triangle", rev: 0.12 },
        { f: 659.25, d: 0.14, t: 0.048, g: 0.095, w: "sine", rev: 0.18 },
      ]);
      break;
    case "toggle_off":
      playNotes([
        { f: 523.25, d: 0.08, g: 0.075, w: "triangle", rev: 0.08 },
        { f: 349.23, d: 0.125, t: 0.044, g: 0.075, w: "sine", rev: 0.1 },
      ]);
      break;
    case "select":
      playNotes([
        { f: 587.33, d: 0.09, g: 0.085, w: "sine", rev: 0.18, lp: 4400 },
        { f: 880.0, d: 0.15, t: 0.032, g: 0.065, w: "triangle", rev: 0.22, lp: 4200 },
      ]);
      break;
    case "open":
      playNotes([
        { f: 329.63, fe: 523.25, d: 0.16, g: 0.075, w: "sine", rev: 0.2, lp: 2800 },
        { f: 659.25, d: 0.18, t: 0.055, g: 0.05, w: "triangle", rev: 0.22, lp: 3600 },
      ]);
      break;
    case "close":
      playNotes([
        { f: 493.88, fe: 293.66, d: 0.14, g: 0.068, w: "sine", rev: 0.12, lp: 2400 },
      ]);
      break;
    case "confirm":
      playNotes([
        { f: 523.25, d: 0.11, g: 0.095, w: "triangle", rev: 0.16 },
        { f: 659.25, d: 0.14, t: 0.05, g: 0.095, w: "triangle", rev: 0.18 },
        { f: 783.99, d: 0.22, t: 0.10, g: 0.10, w: "sine", rev: 0.24 },
      ]);
      break;
    case "coin":
      playNotes([
        { f: 987.77, d: 0.09, g: 0.085, w: "sine", rev: 0.18, lp: 5200 },
        { f: 1318.51, d: 0.24, t: 0.062, g: 0.09, w: "sine", rev: 0.28, lp: 5400 },
      ]);
      break;
    case "cash":
      playNotes([
        { f: 659.25, d: 0.1, g: 0.085, w: "triangle", rev: 0.16 },
        { f: 880.0, d: 0.12, t: 0.05, g: 0.09, w: "sine", rev: 0.2 },
        { f: 1046.5, d: 0.15, t: 0.1, g: 0.09, w: "sine", rev: 0.24 },
        { f: 1318.51, d: 0.28, t: 0.155, g: 0.095, w: "sine", rev: 0.3, lp: 5600 },
      ]);
      break;
    case "notification":
      playNotes([
        { f: 783.99, d: 0.19, g: 0.085, w: "sine", rev: 0.28, lp: 4800 },
        { f: 1174.66, d: 0.28, t: 0.085, g: 0.065, w: "sine", rev: 0.32, lp: 5200 },
      ]);
      break;
    case "error":
      playNotes([
        { f: 220.0, fe: 196.0, d: 0.13, g: 0.105, w: "sawtooth", rev: 0.1, lp: 920 },
        { f: 185.0, fe: 146.83, d: 0.2, t: 0.09, g: 0.11, w: "triangle", rev: 0.12, lp: 780 },
      ]);
      break;
    case "warning":
      playNotes([
        { f: 440.0, fe: 415.3, d: 0.13, g: 0.095, w: "triangle", rev: 0.18, lp: 1800 },
        { f: 440.0, fe: 392.0, d: 0.16, t: 0.14, g: 0.095, w: "triangle", rev: 0.2, lp: 1650 },
      ]);
      break;
    case "heat":
      playNotes([
        { f: 311.13, fe: 392.0, d: 0.18, g: 0.09, w: "sawtooth", rev: 0.26, lp: 1200 },
        { f: 466.16, fe: 369.99, d: 0.24, t: 0.16, g: 0.085, w: "triangle", rev: 0.28, lp: 1400 },
      ]);
      break;
    case "combo": {
      const idx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, Math.floor(opts.step ?? 0)));
      const base = PENTATONIC_HZ[idx];
      playNotes([
        { f: base, d: 0.11, g: 0.095, w: "triangle", rev: 0.16 },
        { f: base * 1.5, d: 0.16, t: 0.04, g: 0.075, w: "sine", rev: 0.22 },
      ]);
      break;
    }
    case "reward":
      playNotes([
        { f: 392.0, d: 0.18, g: 0.09, w: "triangle", rev: 0.22 },
        { f: 493.88, d: 0.2, t: 0.07, g: 0.09, w: "triangle", rev: 0.24 },
        { f: 587.33, d: 0.24, t: 0.14, g: 0.095, w: "sine", rev: 0.26 },
        { f: 783.99, d: 0.42, t: 0.21, g: 0.11, w: "sine", rev: 0.34 },
      ]);
      break;
    case "level_up":
      playNotes([
        { f: 261.63, d: 0.22, g: 0.095, w: "triangle", rev: 0.24 },
        { f: 329.63, d: 0.24, t: 0.065, g: 0.095, w: "triangle", rev: 0.24 },
        { f: 392.0, d: 0.28, t: 0.13, g: 0.1, w: "triangle", rev: 0.26 },
        { f: 523.25, d: 0.42, t: 0.195, g: 0.11, w: "sine", rev: 0.34 },
        { f: 659.25, d: 0.5, t: 0.26, g: 0.105, w: "sine", rev: 0.38 },
      ]);
      break;
  }
}
export function playClick(kind: SoundKind = "tap"): void {
  if (typeof window === "undefined") return;
  triggerHaptic(kind === "error" ? "error" : kind === "confirm" || kind === "cash" ? "confirm" : "tap");
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  const keyMap: Record<SoundKind, AudioKey> = {tap: "ui_tap", tab: "ui_tab", toggle: "ui_toggle", confirm: "ui_confirm", cash: "cash_register", error: "ui_error",};
  const gainMap: Record<SoundKind, number> = {tap: 0.52, tab: 0.56, toggle: 0.55, confirm: 0.65, cash: 0.68, error: 0.58,};
  const tonalMap: Record<SoundKind, TonalSoundKind> = {tap: "tap", tab: "tab", toggle: "toggle_on", confirm: "confirm", cash: "cash", error: "error",};
  playTonalSfx(tonalMap[kind] || "tap", { gainScale: kind === "tap" ? 0.62 : 0.78 });
  playSample(keyMap[kind] || "ui_tap", {
    bus: "sfx",
    gain: gainMap[kind] ?? 0.55,
    rate: kind === "cash" || kind === "confirm" ? randRange(0.98, 1.03) : randRange(0.95, 1.05),
    reverb: kind === "cash" || kind === "confirm" ? 0.14 : 0.05,
  });
}
export function playHeistLaunchSfx(): void {
  if (typeof window === "undefined") return;
  triggerHaptic("heist_launch");
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  playTonalSfx("open", { gainScale: 1.05 });
  playTone({ freq: 196.0, freqEnd: 293.66, type: "sawtooth", duration: 0.28, delay: 0.06, gain: 0.09, lowpassHz: 950, reverb: 0.22 });
  playSample("ui_confirm", { bus: "sfx", gain: 0.7, rate: 1.02, reverb: 0.18 });
  setTimeout(() => {playSample("car_passby", { bus: "sfx", gain: 0.42, rate: 1.12, pan: -0.35, panTo: 0.45, reverb: 0.25 });}, 110);
}
export function playHeistCompleteSfx(success = true): void {
  if (typeof window === "undefined") return;
  triggerHaptic(success ? "heist_success" : "warning");
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  playTonalSfx(success ? "reward" : "error", { gainScale: 1.05 });
  if (success) {playSample("cash_register", { bus: "sfx", gain: 0.78, rate: 1.0, reverb: 0.2 }); setTimeout(() => {playSample("ui_confirm", { bus: "sfx", gain: 0.65, rate: 1.08, reverb: 0.22 });}, 140);} else {playSample("ui_error", { bus: "sfx", gain: 0.72, rate: 0.94, reverb: 0.22 }); setTimeout(() => {playSample("siren_accra", { bus: "sfx", gain: 0.35, rate: 1.04, reverb: 0.4 });}, 120);}
}
export function playTurfCaptureSfx(won = true): void {
  if (typeof window === "undefined") return;
  triggerHaptic(won ? "turf_capture" : "warning");
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  playTonalSfx(won ? "level_up" : "warning", { gainScale: 1.05 });
  if (won) {playSample("combat_ko", { bus: "sfx", gain: 0.82, rate: 1.02, reverb: 0.35 }); setTimeout(() => {playSample("cash_register", { bus: "sfx", gain: 0.72, rate: 1.04, reverb: 0.2 });}, 160);} else {playSample("combat_block", { bus: "sfx", gain: 0.72, rate: 0.92, reverb: 0.25 }); setTimeout(() => {playSample("ui_error", { bus: "sfx", gain: 0.58, rate: 0.95, reverb: 0.15 });}, 130);}
}
export function playCombatSfx(kind: CombatSoundKind): void {
  if (typeof window === "undefined") return;
  triggerHaptic(kind === "ko" ? "turf_capture" : "confirm");
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  const keyMap: Record<CombatSoundKind, AudioKey> = {hit: "combat_hit", block: "combat_block", dodge: "combat_dodge", ko: "combat_ko",};
  const gainMap: Record<CombatSoundKind, number> = {hit: 0.72, block: 0.65, dodge: 0.58, ko: 0.85,};
  playSample(keyMap[kind] || "combat_hit", {bus: "sfx", gain: gainMap[kind] ?? 0.7, rate: randRange(0.94, 1.06), pan: randRange(-0.18, 0.18), reverb: kind === "ko" ? 0.45 : 0.18,});
}
export function playWeaponAttackSfx(
  kind: WeaponSoundKind,
  opts: { pan?: number; isCrit?: boolean } = {}
): void {
  if (typeof window === "undefined") return;
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  const c = ensureContext();
  if (!c || !sfxGain) return;
  if (c.state === "suspended") {c.resume().catch(() => {});}
  const noiseBuf = getNoiseBuffer(c);
  const baseT = c.currentTime + 0.004;
  const panVal = clamp01((opts.pan ?? 0) * 0.5 + 0.5, 0.5) * 2 - 1;
  const critBoost = opts.isCrit ? 1.15 : 1.0;
  const connectOut = (node: AudioNode, wet = 0.22) => {
    const panner = createStereoPanner(c, panVal);
    if (panner) {
      node.connect(panner);
      panner.connect(sfxGain!);
      if (reverbSendGain && wet > 0) {
        const wg = c.createGain();
        wg.gain.setValueAtTime(wet, baseT);
        panner.connect(wg);
        wg.connect(reverbSendGain);
      }
    } else {
      node.connect(sfxGain!);
      if (reverbSendGain && wet > 0) {
        const wg = c.createGain();
        wg.gain.setValueAtTime(wet, baseT);
        node.connect(wg);
        wg.connect(reverbSendGain);
      }
    }
  };
  const fireBurstShot = (
    t: number,
    optsShot: {crackHz: number; bodyHz: number; bodyEndHz: number; dur: number; vol: number; wet: number; q?: number;}
  ) => {
    const ns = c.createBufferSource();
    ns.buffer = noiseBuf;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(optsShot.crackHz, t);
    bp.frequency.exponentialRampToValueAtTime(Math.max(260, optsShot.crackHz * 0.38), t + optsShot.dur);
    bp.Q.setValueAtTime(optsShot.q ?? 1.1, t);
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(optsShot.vol * critBoost, t + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + optsShot.dur);
    ns.connect(bp);
    bp.connect(ng);
    connectOut(ng, optsShot.wet);
    ns.start(t);
    ns.stop(t + optsShot.dur + 0.02);
    const osc = c.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(optsShot.bodyHz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, optsShot.bodyEndHz), t + Math.min(0.14, optsShot.dur));
    const og = c.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.linearRampToValueAtTime(optsShot.vol * 0.72 * critBoost, t + 0.003);
    og.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.15, optsShot.dur));
    osc.connect(og);
    connectOut(og, optsShot.wet * 0.6);
    osc.start(t);
    osc.stop(t + Math.min(0.17, optsShot.dur + 0.02));
  };
  if (kind === "rifle") {[0, 0.078, 0.156].forEach((off, idx) => {fireBurstShot(baseT + off, {crackHz: 1850 + idx * 90, bodyHz: 165, bodyEndHz: 46, dur: 0.13, vol: 0.42, wet: 0.34, q: 0.9,});}); return;}
  if (kind === "smg") {[0, 0.052, 0.104, 0.156].forEach((off, idx) => {fireBurstShot(baseT + off, {crackHz: 2400 + idx * 120, bodyHz: 210, bodyEndHz: 68, dur: 0.085, vol: 0.34, wet: 0.22, q: 1.3,});}); return;}
  if (kind === "shotgun") {
    fireBurstShot(baseT, {crackHz: 1050, bodyHz: 125, bodyEndHz: 28, dur: 0.32, vol: 0.64, wet: 0.52, q: 0.55,});
    const rackT = baseT + 0.22;
    const rack = c.createOscillator();
    rack.type = "square";
    rack.frequency.setValueAtTime(420, rackT);
    rack.frequency.setValueAtTime(610, rackT + 0.055);
    const rf = c.createBiquadFilter();
    rf.type = "bandpass";
    rf.frequency.setValueAtTime(1600, rackT);
    rf.Q.setValueAtTime(2.6, rackT);
    const rg = c.createGain();
    rg.gain.setValueAtTime(0.0001, rackT);
    rg.gain.linearRampToValueAtTime(0.14, rackT + 0.008);
    rg.gain.exponentialRampToValueAtTime(0.0001, rackT + 0.12);
    rack.connect(rf);
    rf.connect(rg);
    connectOut(rg, 0.1);
    rack.start(rackT);
    rack.stop(rackT + 0.13);
    return;
  }
  if (kind === "pistol") {[0, 0.095].forEach((off) => {fireBurstShot(baseT + off, {crackHz: 2150, bodyHz: 220, bodyEndHz: 58, dur: 0.11, vol: 0.4, wet: 0.26, q: 1.2,});}); return;}
  if (kind === "revolver") {fireBurstShot(baseT, {crackHz: 1480, bodyHz: 180, bodyEndHz: 38, dur: 0.26, vol: 0.58, wet: 0.48, q: 0.8,}); return;}
  if (kind === "silenced") {
    [0, 0.088].forEach((off) => {
      const t = baseT + off;
      const ns = c.createBufferSource();
      ns.buffer = noiseBuf;
      const hp = c.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.setValueAtTime(3200, t);
      hp.frequency.exponentialRampToValueAtTime(950, t + 0.065);
      hp.Q.setValueAtTime(2.4, t);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(0.28 * critBoost, t + 0.003);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.072);
      ns.connect(hp);
      hp.connect(ng);
      connectOut(ng, 0.08);
      ns.start(t);
      ns.stop(t + 0.085);
      const click = c.createOscillator();
      click.type = "sine";
      click.frequency.setValueAtTime(640, t);
      click.frequency.exponentialRampToValueAtTime(160, t + 0.045);
      const cg = c.createGain();
      cg.gain.setValueAtTime(0.0001, t);
      cg.gain.linearRampToValueAtTime(0.2, t + 0.002);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      click.connect(cg);
      connectOut(cg, 0.05);
      click.start(t);
      click.stop(t + 0.06);
    });
    return;
  }
  if (kind === "machete" || kind === "knife") {
    const isKnife = kind === "knife";
    const whoosh = c.createBufferSource();
    whoosh.buffer = noiseBuf;
    const wf = c.createBiquadFilter();
    wf.type = "bandpass";
    wf.frequency.setValueAtTime(isKnife ? 900 : 480, baseT);
    wf.frequency.exponentialRampToValueAtTime(isKnife ? 3400 : 2200, baseT + 0.11);
    wf.frequency.exponentialRampToValueAtTime(650, baseT + 0.22);
    wf.Q.setValueAtTime(2.0, baseT);
    const wg = c.createGain();
    wg.gain.setValueAtTime(0.0001, baseT);
    wg.gain.linearRampToValueAtTime(0.36 * critBoost, baseT + 0.075);
    wg.gain.exponentialRampToValueAtTime(0.0001, baseT + 0.23);
    whoosh.connect(wf);
    wf.connect(wg);
    connectOut(wg, 0.16);
    whoosh.start(baseT);
    whoosh.stop(baseT + 0.25);
    const shing = c.createOscillator();
    shing.type = "sawtooth";
    shing.frequency.setValueAtTime(isKnife ? 2600 : 1750, baseT + 0.055);
    shing.frequency.exponentialRampToValueAtTime(isKnife ? 1480 : 880, baseT + 0.24);
    const sf = c.createBiquadFilter();
    sf.type = "highpass";
    sf.frequency.setValueAtTime(1400, baseT + 0.055);
    const sg = c.createGain();
    sg.gain.setValueAtTime(0.0001, baseT + 0.055);
    sg.gain.linearRampToValueAtTime(0.16 * critBoost, baseT + 0.07);
    sg.gain.exponentialRampToValueAtTime(0.0001, baseT + 0.25);
    shing.connect(sf);
    sf.connect(sg);
    connectOut(sg, 0.28);
    shing.start(baseT + 0.055);
    shing.stop(baseT + 0.27);
    return;
  }
  if (kind === "baton") {
    const zap = c.createOscillator();
    zap.type = "sawtooth";
    zap.frequency.setValueAtTime(140, baseT + 0.04);
    zap.frequency.linearRampToValueAtTime(360, baseT + 0.13);
    zap.frequency.linearRampToValueAtTime(110, baseT + 0.24);
    const zf = c.createBiquadFilter();
    zf.type = "bandpass";
    zf.frequency.setValueAtTime(1900, baseT + 0.04);
    zf.Q.setValueAtTime(3.2, baseT + 0.04);
    const zg = c.createGain();
    zg.gain.setValueAtTime(0.0001, baseT + 0.04);
    zg.gain.linearRampToValueAtTime(0.32 * critBoost, baseT + 0.06);
    zg.gain.setValueAtTime(0.14, baseT + 0.11);
    zg.gain.linearRampToValueAtTime(0.34 * critBoost, baseT + 0.14);
    zg.gain.exponentialRampToValueAtTime(0.0001, baseT + 0.26);
    zap.connect(zf);
    zf.connect(zg);
    connectOut(zg, 0.24);
    zap.start(baseT + 0.04);
    zap.stop(baseT + 0.28);
    const cr = c.createBufferSource();
    cr.buffer = noiseBuf;
    const hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(2800, baseT + 0.05);
    const cg = c.createGain();
    cg.gain.setValueAtTime(0.0001, baseT + 0.05);
    cg.gain.linearRampToValueAtTime(0.24 * critBoost, baseT + 0.075);
    cg.gain.exponentialRampToValueAtTime(0.0001, baseT + 0.22);
    cr.connect(hp);
    hp.connect(cg);
    connectOut(cg, 0.15);
    cr.start(baseT + 0.05);
    cr.stop(baseT + 0.24);
    return;
  }
  const whoosh = c.createBufferSource();
  whoosh.buffer = noiseBuf;
  const wf = c.createBiquadFilter();
  wf.type = "bandpass";
  wf.frequency.setValueAtTime(380, baseT);
  wf.frequency.exponentialRampToValueAtTime(1250, baseT + 0.09);
  wf.Q.setValueAtTime(1.5, baseT);
  const wg = c.createGain();
  wg.gain.setValueAtTime(0.0001, baseT);
  wg.gain.linearRampToValueAtTime(0.34 * critBoost, baseT + 0.05);
  wg.gain.exponentialRampToValueAtTime(0.0001, baseT + 0.18);
  whoosh.connect(wf);
  wf.connect(wg);
  connectOut(wg, 0.12);
  whoosh.start(baseT);
  whoosh.stop(baseT + 0.2);
}
export function playCombatImpactSfx(
  kind: CombatSoundKind | "crit",
  opts: { pan?: number; armorDeflect?: boolean } = {}
): void {
  if (typeof window === "undefined") return;
  triggerHaptic(kind === "ko" ? "turf_capture" : kind === "crit" ? "crit_hit" : kind === "dodge" ? "tap" : "confirm");
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  const c = ensureContext();
  if (!c || !sfxGain) {playCombatSfx(kind === "crit" ? "hit" : kind); return;}
  if (c.state === "suspended") {c.resume().catch(() => {});}
  const t0 = c.currentTime + 0.003;
  const panVal = clamp01((opts.pan ?? 0) * 0.5 + 0.5, 0.5) * 2 - 1;
  const panner = createStereoPanner(c, panVal);
  const dest: AudioNode = panner || sfxGain;
  if (panner) panner.connect(sfxGain);
  if (kind === "dodge") {
    const ns = c.createBufferSource();
    ns.buffer = getNoiseBuffer(c);
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1500, t0);
    bp.frequency.exponentialRampToValueAtTime(420, t0 + 0.16);
    bp.Q.setValueAtTime(2.2, t0);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.28, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.17);
    ns.connect(bp);
    bp.connect(g);
    g.connect(dest);
    ns.start(t0);
    ns.stop(t0 + 0.19);
    return;
  }
  if (kind === "block" || opts.armorDeflect) {
    [1380, 2140].forEach((hz, idx) => {
      const osc = c.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(hz, t0);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.72, t0 + 0.19);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.24 : 0.15, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
    playSample("combat_block", { bus: "sfx", gain: 0.42, rate: randRange(0.96, 1.06), pan: panVal, reverb: 0.2 });
    return;
  }
  const heavy = kind === "ko" ? 1.4 : kind === "crit" ? 1.18 : 0.92;
  const sub = c.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(115 * heavy, t0);
  sub.frequency.exponentialRampToValueAtTime(kind === "ko" ? 24 : 36, t0 + (kind === "ko" ? 0.36 : 0.18));
  const sg = c.createGain();
  sg.gain.setValueAtTime(0.0001, t0);
  sg.gain.linearRampToValueAtTime(Math.min(0.6, 0.38 * heavy), t0 + 0.006);
  sg.gain.exponentialRampToValueAtTime(0.0001, t0 + (kind === "ko" ? 0.38 : 0.2));
  sub.connect(sg);
  sg.connect(dest);
  sub.start(t0);
  sub.stop(t0 + 0.4);
  playSample(kind === "ko" ? "combat_ko" : "combat_hit", {bus: "sfx", gain: kind === "ko" ? 0.72 : kind === "crit" ? 0.62 : 0.5, rate: randRange(0.93, 1.07), pan: panVal, reverb: kind === "ko" ? 0.42 : 0.16,});
}
export type SuspenseSoundKind =
  | "heartbeat" | "countdown_3" | "countdown_2" | "countdown_1" | "halftime" | "clash_impact" | "crit_impact" | "lethal_impact";
export function playSuspenseSfx(kind: SuspenseSoundKind): void {
  if (typeof window === "undefined") return;
  const hapticMap: Record<SuspenseSoundKind, Parameters<typeof triggerHaptic>[0]> = {
    heartbeat: "heartbeat",
    countdown_3: "countdown_3",
    countdown_2: "countdown_2",
    countdown_1: "countdown_1",
    halftime: "halftime",
    clash_impact: "clash",
    crit_impact: "crit_hit",
    lethal_impact: "lethal_hit",
  };
  triggerHaptic(hapticMap[kind] || "tap");
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  const c = ensureContext();
  if (!c || !sfxGain) return;
  if (c.state === "suspended") {c.resume().catch(() => {});}
  const t0 = c.currentTime + 0.005;
  const triggerThump = (start: number, freqStart: number, freqEnd: number, durSec: number, vol: number) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), start + durSec);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, start + durSec);
    osc.connect(g);
    g.connect(sfxGain!);
    osc.start(start);
    osc.stop(start + durSec + 0.02);
  };
  if (kind === "heartbeat") {
    triggerThump(t0, 68, 36, 0.16, 0.42);
    triggerThump(t0 + 0.16, 56, 32, 0.19, 0.3);
    return;
  }
  if (kind === "countdown_3" || kind === "countdown_2" || kind === "countdown_1") {
    const step = kind === "countdown_3" ? 0 : kind === "countdown_2" ? 1 : 2;
    triggerThump(t0, 62 + step * 10, 34, 0.18, 0.28 + step * 0.08);
    const tick = c.createOscillator();
    const tickGain = c.createGain();
    const tickFilter = c.createBiquadFilter();
    tick.type = "triangle";
    const baseHz = 520 + step * 190;
    tick.frequency.setValueAtTime(baseHz, t0);
    tick.frequency.exponentialRampToValueAtTime(baseHz * 1.18, t0 + 0.09);
    tickFilter.type = "bandpass";
    tickFilter.frequency.setValueAtTime(baseHz * 1.4, t0);
    tickFilter.Q.setValueAtTime(3.2, t0);
    tickGain.gain.setValueAtTime(0.0001, t0);
    tickGain.gain.linearRampToValueAtTime(0.18 + step * 0.06, t0 + 0.008);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
    tick.connect(tickFilter);
    tickFilter.connect(tickGain);
    tickGain.connect(sfxGain);
    tick.start(t0);
    tick.stop(t0 + 0.16);
    if (step === 2) {
      const riser = c.createOscillator();
      const rg = c.createGain();
      const rf = c.createBiquadFilter();
      riser.type = "sawtooth";
      riser.frequency.setValueAtTime(110, t0 + 0.04);
      riser.frequency.exponentialRampToValueAtTime(340, t0 + 0.52);
      rf.type = "lowpass";
      rf.frequency.setValueAtTime(420, t0 + 0.04);
      rf.frequency.exponentialRampToValueAtTime(1600, t0 + 0.52);
      rg.gain.setValueAtTime(0.0001, t0 + 0.04);
      rg.gain.linearRampToValueAtTime(0.14, t0 + 0.44);
      rg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.56);
      riser.connect(rf);
      rf.connect(rg);
      rg.connect(sfxGain);
      riser.start(t0 + 0.04);
      riser.stop(t0 + 0.58);
    }
    return;
  }
  if (kind === "halftime") {
    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    const filter = c.createBiquadFilter();
    const g = c.createGain();
    osc1.type = "sawtooth";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(78, t0);
    osc1.frequency.exponentialRampToValueAtTime(44, t0 + 0.85);
    osc2.frequency.setValueAtTime(117, t0);
    osc2.frequency.exponentialRampToValueAtTime(66, t0 + 0.85);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(620, t0);
    filter.frequency.exponentialRampToValueAtTime(150, t0 + 0.85);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.32, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.92);
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(sfxGain);
    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(t0 + 0.96);
    osc2.stop(t0 + 0.96);
    triggerThump(t0 + 0.28, 66, 34, 0.16, 0.36);
    triggerThump(t0 + 0.46, 56, 30, 0.18, 0.26);
    return;
  }
  if (kind === "clash_impact" || kind === "crit_impact" || kind === "lethal_impact") {
    const heavy = kind === "lethal_impact" ? 1.35 : kind === "crit_impact" ? 1.15 : 0.95;
    triggerThump(t0, 96 * heavy, 30, 0.28, Math.min(0.55, 0.34 * heavy));
    const ring = c.createOscillator();
    const rg = c.createGain();
    ring.type = "triangle";
    ring.frequency.setValueAtTime(kind === "clash_impact" ? 1240 : 880, t0);
    ring.frequency.exponentialRampToValueAtTime(kind === "clash_impact" ? 540 : 280, t0 + 0.24);
    rg.gain.setValueAtTime(0.0001, t0);
    rg.gain.linearRampToValueAtTime(0.16, t0 + 0.01);
    rg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
    ring.connect(rg);
    rg.connect(sfxGain);
    ring.start(t0);
    ring.stop(t0 + 0.28);
  }
}

export function playCriticalHitSfx(pan = 0): void {
  if (typeof window === "undefined") return;
  triggerHaptic("crit_hit");
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  const c = ensureContext();
  if (!c || !sfxGain) return;
  if (c.state === "suspended") { c.resume().catch(() => {}); }
  const t0 = c.currentTime + 0.003;
  const panner = createStereoPanner(c, clamp01(pan * 0.5 + 0.5, 0.5) * 2 - 1);
  const dest: AudioNode = panner || sfxGain;
  if (panner) panner.connect(sfxGain);

  const sub = c.createOscillator();
  const sg = c.createGain();
  sub.type = "sine";
  sub.frequency.setValueAtTime(145, t0);
  sub.frequency.exponentialRampToValueAtTime(28, t0 + 0.28);
  sg.gain.setValueAtTime(0.0001, t0);
  sg.gain.linearRampToValueAtTime(0.55, t0 + 0.006);
  sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
  sub.connect(sg);
  sg.connect(dest);
  sub.start(t0);
  sub.stop(t0 + 0.32);

  [1120, 1680, 2240].forEach((hz, idx) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(hz, t0 + idx * 0.015);
    osc.frequency.exponentialRampToValueAtTime(hz * 0.65, t0 + 0.22 + idx * 0.02);
    g.gain.setValueAtTime(0.0001, t0 + idx * 0.015);
    g.gain.linearRampToValueAtTime(0.16 / (idx + 1), t0 + 0.02 + idx * 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24 + idx * 0.02);
    osc.connect(g);
    g.connect(dest);
    osc.start(t0 + idx * 0.015);
    osc.stop(t0 + 0.26 + idx * 0.02);
  });
}

export function playComboChainSfx(comboCount = 2): void {
  if (typeof window === "undefined") return;
  triggerHaptic("confirm");
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  const c = ensureContext();
  if (!c || !sfxGain) return;
  if (c.state === "suspended") { c.resume().catch(() => {}); }
  const t0 = c.currentTime + 0.004;
  const semitone = Math.min(12, Math.max(0, Math.floor(comboCount) - 1));
  const rootHz = 440 * Math.pow(2, semitone / 12);
  [1, 1.25].forEach((ratio, idx) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(rootHz * ratio, t0 + idx * 0.045);
    g.gain.setValueAtTime(0.0001, t0 + idx * 0.045);
    g.gain.linearRampToValueAtTime(0.18, t0 + idx * 0.045 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + idx * 0.045 + 0.16);
    osc.connect(g);
    g.connect(sfxGain!);
    osc.start(t0 + idx * 0.045);
    osc.stop(t0 + idx * 0.045 + 0.18);
  });
}

export function playPrestigeFanfareSfx(): void {
  if (typeof window === "undefined") return;
  triggerHaptic("turf_capture");
  if (!currentPrefs.enabled || !currentPrefs.sfx) return;
  const c = ensureContext();
  if (!c || !sfxGain) return;
  if (c.state === "suspended") { c.resume().catch(() => {}); }
  const t0 = c.currentTime + 0.005;
  const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
  chord.forEach((hz, idx) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = idx < 2 ? "sawtooth" : "triangle";
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(1800, t0);
    const start = t0 + idx * 0.085;
    osc.frequency.setValueAtTime(hz, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(0.2, start + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.72);
    osc.connect(f);
    f.connect(g);
    g.connect(sfxGain!);
    osc.start(start);
    osc.stop(start + 0.75);
  });
}

function unlockAndStartAudio() {
  const c = ensureContext();
  if (!c) return;
  preloadCoreAudio();
  const resumeDone = c.state === "suspended" ? c.resume() : Promise.resolve();
  resumeDone .then(() => {if (currentPrefs.enabled && currentPrefs.ambient) {startAmbient();} if (currentPrefs.enabled && currentPrefs.lofi) {startLofiBeat();}}) .catch(() => {});
}
export function initSoundEngine(): () => void {
  if (typeof window === "undefined") return () => {};
  if (initialized) return () => {};
  initialized = true;
  const onFirstGesture = () => {unlockAndStartAudio();};
  const onPointerDown = (e: PointerEvent) => {
    unlockAndStartAudio();
    const target = e.target as Element | null;
    if (!target || typeof target.closest !== "function") return;
    const soundEl = target.closest("[data-sound]") as HTMLElement | null;
    if (soundEl) {
      const custom = soundEl.getAttribute("data-sound");
      if (custom === "none") return;
      if ((soundEl as HTMLButtonElement).disabled) return;
      const nowMs = Date.now();
      if (nowMs - lastClickAt < 35) return;
      lastClickAt = nowMs;
      playClick((custom as SoundKind) || "tap");
      return;
    }
    const interactive = target.closest('button:not(:disabled), [role="button"]:not([aria-disabled="true"]), [role="tab"], a[href], summary, input[type="checkbox"], input[type="radio"]') as HTMLElement | null;
    if (!interactive) return;
    if ((interactive as HTMLButtonElement).disabled) return;
    const nowMs = Date.now();
    if (nowMs - lastClickAt < 35) return;
    lastClickAt = nowMs;
    playClick("tap");
  };
  const onKeyDown = (e: KeyboardEvent) => {
    unlockAndStartAudio();
    if (e.key === "Enter" || e.key === " ") {
      const target = e.target as Element | null;
      if (target && typeof target.closest === "function") {
        const btn = target.closest('button:not(:disabled), [role="button"], [role="tab"]') as HTMLElement | null;
        if (btn && btn.getAttribute("data-sound") !== "none") {playClick((btn.getAttribute("data-sound") as SoundKind) || "tap");}
      }
    }
  };
  const onVisibilityChange = () => {
    applyGainLevels();
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      const startActiveLoops = () => {
        applyGainLevels();
        if (currentPrefs.enabled && currentPrefs.ambient) startAmbient();
        if (currentPrefs.enabled && currentPrefs.lofi) startLofiBeat();
      };
      if (ctx) {if (ctx.state === "running") {startActiveLoops();} else if (ctx.state === "suspended" && currentPrefs.enabled) {ctx.resume().then(startActiveLoops).catch(() => {});}}
    }
  };
  window.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
  window.addEventListener("keydown", onKeyDown, { capture: true, passive: true });
  window.addEventListener("touchstart", onFirstGesture, { capture: true, passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    window.removeEventListener("pointerdown", onPointerDown, true);
    window.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("touchstart", onFirstGesture, true);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    stopAmbient();
    stopLofiBeat();
    initialized = false;
  };
}
