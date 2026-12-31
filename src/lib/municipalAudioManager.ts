export type MunicipalCueKind = "siren" | "traffic" | "crowd" | "horn";
export interface MunicipalChannelPrefs {
  trafficEnabled: boolean;
  crowdsEnabled: boolean;
  sirensEnabled: boolean;
  trafficVolume: number;
  crowdsVolume: number;
  sirensVolume: number;
}
export interface MunicipalSceneContext {
  hour: number;
  weather: string;
  heat: number;
  wantedStars: number;
  chaseActive: boolean;
  zoomDist?: number;
  zoomTier?: "close" | "mid" | "far";
  activeZoneName?: string;
  soundscapeLabel?: string;
}
export interface MunicipalAudioSnapshot {
  running: boolean;
  prefs: MunicipalChannelPrefs;
  scene: MunicipalSceneContext;
  lastCue: { kind: MunicipalCueKind; at: number } | null;
}
export interface MunicipalAudioHost {
  getContext: () => AudioContext | null;
  getAmbientBus: () => GainNode | null;
  getReverbSend: () => GainNode | null;
  isAmbientPlaybackAllowed: () => boolean;
  playOneShot: (
    key: "car_passby" | "siren_accra" | "horn_trotro" | "harbour_ship",
    opts?: {bus?: "ambient" | "sfx"; gain?: number; rate?: number; pan?: number; panTo?: number; reverb?: number; lowpassHz?: number;}
  ) => void;
}
const STORAGE_KEY = "ge_municipal_audio_channels_v1";
const DEFAULT_CHANNEL_PREFS: MunicipalChannelPrefs = {trafficEnabled: true, crowdsEnabled: true, sirensEnabled: true, trafficVolume: 0.72, crowdsVolume: 0.78, sirensVolume: 0.68,};
function clamp(v: number, min: number, max: number): number {return Math.max(min, Math.min(max, v));}
function clamp01(v: unknown, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return clamp(n, 0, 1);
}
function randRange(min: number, max: number): number {return min + Math.random() * (max - min);}
function loadChannelPrefs(): MunicipalChannelPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_CHANNEL_PREFS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CHANNEL_PREFS };
    const p = JSON.parse(raw);
    return {
      trafficEnabled: typeof p.trafficEnabled === "boolean" ? p.trafficEnabled : DEFAULT_CHANNEL_PREFS.trafficEnabled,
      crowdsEnabled: typeof p.crowdsEnabled === "boolean" ? p.crowdsEnabled : DEFAULT_CHANNEL_PREFS.crowdsEnabled,
      sirensEnabled: typeof p.sirensEnabled === "boolean" ? p.sirensEnabled : DEFAULT_CHANNEL_PREFS.sirensEnabled,
      trafficVolume: clamp01(p.trafficVolume, DEFAULT_CHANNEL_PREFS.trafficVolume),
      crowdsVolume: clamp01(p.crowdsVolume, DEFAULT_CHANNEL_PREFS.crowdsVolume),
      sirensVolume: clamp01(p.sirensVolume, DEFAULT_CHANNEL_PREFS.sirensVolume),
    };
  } catch {return { ...DEFAULT_CHANNEL_PREFS };}
}
function createMunicipalCrowdBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const dur = 8.0;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  const tau = Math.PI * 2;
  let seed = 918273;
  const nextRand = () => {seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296;};
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let lp = 0;
    let hp = 0;
    let prev = 0;
    const ph = ch * 1.45;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const w = nextRand() * 2 - 1;
      b0 = 0.994 * b0 + w * 0.045;
      b1 = 0.972 * b1 + w * 0.085;
      b2 = 0.905 * b2 + w * 0.14;
      const pink = (b0 + b1 + b2) * 0.58;
      lp = lp * 0.82 + pink * 0.18;
      hp = 0.93 * (hp + lp - prev);
      prev = lp;
      const waveA = 0.58 + 0.42 * Math.sin((tau * 2 * t) / dur + ph);
      const waveB = 0.65 + 0.35 * Math.sin((tau * 5 * t) / dur + 1.9 - ph);
      const waveC = 0.74 + 0.26 * Math.sin((tau * 11 * t) / dur + ph * 0.6);
      const bustle = hp * 1.35 * waveA * waveB * waveC;
      const lowCrowdBody = b0 * 0.32;
      out[i] = clamp(lowCrowdBody + bustle, -0.82, 0.82);
    }
  }
  return buf;
}
function createMunicipalTrafficBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const dur = 6.0;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  const tau = Math.PI * 2;
  let seed = 445193;
  const nextRand = () => {seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296;};
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let lp1 = 0;
    let lp2 = 0;
    const ph = ch * 1.1;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const w = nextRand() * 2 - 1;
      lp1 = lp1 * 0.965 + w * 0.055;
      lp2 = lp2 * 0.905 + lp1 * 0.19;
      const trafficSwell = 0.66 + 0.22 * Math.sin((tau * 1 * t) / dur + ph) + 0.12 * Math.sin((tau * 3 * t) / dur + 1.7 - ph);
      const dieselHum = Math.sin(tau * 58 * t + ph) * 0.026 + Math.sin(tau * 87 * t) * 0.015;
      out[i] = clamp((lp2 * 1.95 + dieselHum) * trafficSwell, -0.8, 0.8);
    }
  }
  return buf;
}
export function synthesizeProceduralSiren(
  c: AudioContext,
  bus: GainNode,
  reverbSend: GainNode | null,
  opts: { gain?: number; pan?: number; lowpassHz?: number } = {}
): void {
  try {
    const now = c.currentTime;
    const dur = randRange(3.2, 4.6);
    const osc = c.createOscillator();
    const osc2 = c.createOscillator();
    osc.type = "triangle";
    osc2.type = "sine";
    const isHiLo = Math.random() < 0.55;
    if (isHiLo) {
      const step = 0.46;
      const hi = randRange(820, 910);
      const lo = randRange(610, 680);
      for (let t = 0; t < dur; t += step) {
        const freq = Math.floor(t / step) % 2 === 0 ? hi : lo;
        osc.frequency.setValueAtTime(freq, now + t);
        osc2.frequency.setValueAtTime(freq * 1.006, now + t);
      }
    } else {
      const lo = randRange(540, 620);
      const hi = randRange(1080, 1220);
      osc.frequency.setValueAtTime(lo, now);
      osc2.frequency.setValueAtTime(lo * 1.008, now);
      const half = dur * 0.5;
      osc.frequency.exponentialRampToValueAtTime(hi, now + half * 0.65);
      osc.frequency.exponentialRampToValueAtTime(lo, now + half);
      osc.frequency.exponentialRampToValueAtTime(hi * 0.96, now + half + half * 0.65);
      osc.frequency.exponentialRampToValueAtTime(lo * 0.95, now + dur);
      osc2.frequency.exponentialRampToValueAtTime(hi * 1.008, now + half * 0.65);
      osc2.frequency.exponentialRampToValueAtTime(lo * 1.008, now + half);
      osc2.frequency.exponentialRampToValueAtTime(hi * 0.968, now + half + half * 0.65);
      osc2.frequency.exponentialRampToValueAtTime(lo * 0.958, now + dur);
    }
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(opts.lowpassHz ?? 1450, now);
    lp.Q.setValueAtTime(0.85, now);
    const env = c.createGain();
    const peak = clamp((opts.gain ?? 0.22) * 0.24, 0.015, 0.14);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.45);
    env.gain.setValueAtTime(peak * 0.92, now + dur - 0.8);
    env.gain.exponentialRampToValueAtTime(0.0002, now + dur);
    osc.connect(lp);
    osc2.connect(lp);
    let head: AudioNode = lp;
    let panner: StereoPannerNode | null = null;
    if (typeof c.createStereoPanner === "function") {
      panner = c.createStereoPanner();
      const startPan = opts.pan ?? randRange(-0.75, 0.75);
      panner.pan.setValueAtTime(clamp(startPan, -0.9, 0.9), now);
      panner.pan.linearRampToValueAtTime(clamp(startPan + randRange(-0.25, 0.25), -0.9, 0.9), now + dur);
      head.connect(panner);
      head = panner;
    }
    head.connect(env);
    env.connect(bus);
    let wet: GainNode | null = null;
    if (reverbSend) {
      wet = c.createGain();
      wet.gain.setValueAtTime(0.68, now);
      env.connect(wet);
      wet.connect(reverbSend);
    }
    osc.start(now);
    osc2.start(now);
    osc.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
    osc.onended = () => {
      try {
        osc.disconnect();
        osc2.disconnect();
        lp.disconnect();
        panner?.disconnect();
        env.disconnect();
        wet?.disconnect();
      } catch {}
    };
  } catch {}
}
export function synthesizeProceduralTrafficPassby(
  c: AudioContext,
  bus: GainNode,
  reverbSend: GainNode | null,
  opts: { gain?: number; pan?: number; panTo?: number; lowpassHz?: number } = {}
): void {
  try {
    const now = c.currentTime;
    const dur = randRange(1.8, 2.8);
    const len = Math.floor(c.sampleRate * dur);
    const noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let lpState = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      lpState = lpState * 0.92 + w * 0.08;
      d[i] = lpState * 2.4;
    }
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.setValueAtTime(0.9, now);
    const maxHz = Math.min(opts.lowpassHz ?? 2200, 2600);
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(maxHz * 0.65, now + dur * 0.45);
    filter.frequency.exponentialRampToValueAtTime(190, now + dur);
    const env = c.createGain();
    const peak = clamp((opts.gain ?? 0.25) * 0.45, 0.02, 0.22);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + dur * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0003, now + dur);
    src.connect(filter);
    let head: AudioNode = filter;
    let panner: StereoPannerNode | null = null;
    if (typeof c.createStereoPanner === "function") {
      panner = c.createStereoPanner();
      const sPan = opts.pan ?? (Math.random() < 0.5 ? -0.82 : 0.82);
      const ePan = opts.panTo ?? -sPan;
      panner.pan.setValueAtTime(clamp(sPan, -0.95, 0.95), now);
      panner.pan.linearRampToValueAtTime(clamp(ePan, -0.95, 0.95), now + dur);
      head.connect(panner);
      head = panner;
    }
    head.connect(env);
    env.connect(bus);
    let wet: GainNode | null = null;
    if (reverbSend) {
      wet = c.createGain();
      wet.gain.setValueAtTime(0.24, now);
      env.connect(wet);
      wet.connect(reverbSend);
    }
    src.start(now);
    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        panner?.disconnect();
        env.disconnect();
        wet?.disconnect();
      } catch {}
    };
  } catch {}
}
export function synthesizeProceduralHorn(
  c: AudioContext,
  bus: GainNode,
  reverbSend: GainNode | null,
  opts: { gain?: number; pan?: number; lowpassHz?: number } = {}
): void {
  try {
    const now = c.currentTime;
    const beeps = Math.random() < 0.6 ? [0, 0.22] : [0];
    const baseHz = randRange(365, 445);
    const pan = opts.pan ?? randRange(-0.72, 0.72);
    const peak = clamp((opts.gain ?? 0.22) * 0.22, 0.015, 0.11);
    for (const offset of beeps) {
      const t0 = now + offset;
      const dur = offset === 0 && beeps.length > 1 ? 0.14 : 0.26;
      const o1 = c.createOscillator();
      const o2 = c.createOscillator();
      o1.type = "sawtooth";
      o2.type = "sawtooth";
      o1.frequency.setValueAtTime(baseHz, t0);
      o2.frequency.setValueAtTime(baseHz * 1.24, t0);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(opts.lowpassHz ?? 1650, t0);
      const env = c.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + 0.015);
      env.gain.setValueAtTime(peak * 0.85, t0 + dur - 0.04);
      env.gain.exponentialRampToValueAtTime(0.0003, t0 + dur);
      o1.connect(lp);
      o2.connect(lp);
      let head: AudioNode = lp;
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(clamp(pan, -0.9, 0.9), t0);
        head.connect(panner);
        head = panner;
      }
      head.connect(env);
      env.connect(bus);
      let wet: GainNode | null = null;
      if (reverbSend) {
        wet = c.createGain();
        wet.gain.setValueAtTime(0.45, t0);
        env.connect(wet);
        wet.connect(reverbSend);
      }
      o1.start(t0);
      o2.start(t0);
      o1.stop(t0 + dur + 0.02);
      o2.stop(t0 + dur + 0.02);
      o1.onended = () => {
        try {
          o1.disconnect();
          o2.disconnect();
          lp.disconnect();
          panner?.disconnect();
          env.disconnect();
          wet?.disconnect();
        } catch {}
      };
    }
  } catch {}
}
class MunicipalAudioManager {
  private host: MunicipalAudioHost | null = null;
  private prefs: MunicipalChannelPrefs = loadChannelPrefs();
  private listeners = new Set<(snap: MunicipalAudioSnapshot) => void>();
  private cachedCtx: AudioContext | null = null;
  private trafficBedGain: GainNode | null = null;
  private crowdBedGain: GainNode | null = null;
  private trafficFilter: BiquadFilterNode | null = null;
  private crowdFilter: BiquadFilterNode | null = null;
  private trafficSource: AudioBufferSourceNode | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private trafficBuf: AudioBuffer | null = null;
  private crowdBuf: AudioBuffer | null = null;
  private running = false;
  private sirenTimer: ReturnType<typeof setTimeout> | null = null;
  private crowdSwellTimer: ReturnType<typeof setTimeout> | null = null;
  private trafficCueTimer: ReturnType<typeof setTimeout> | null = null;
  private scene: MunicipalSceneContext = {
    hour: 12,
    weather: "clear",
    heat: 0,
    wantedStars: 0,
    chaseActive: false,
    zoomDist: 45,
    zoomTier: "mid",
    activeZoneName: "Tutuka Red Dust Station",
    soundscapeLabel: "Municipal Market & Arterial Hum",
  };
  private lastCue: { kind: MunicipalCueKind; at: number } | null = null;
  attachHost(host: MunicipalAudioHost): void {this.host = host;}
  subscribe(fn: (snap: MunicipalAudioSnapshot) => void): () => void {this.listeners.add(fn); return () => {this.listeners.delete(fn);};}
  private emit(): void {const snap = this.getSnapshot(); this.listeners.forEach((fn) => {try {fn(snap);} catch {}});}
  getSnapshot(): MunicipalAudioSnapshot {return {running: this.running, prefs: { ...this.prefs }, scene: { ...this.scene }, lastCue: this.lastCue ? { ...this.lastCue } : null,};}
  setChannelPrefs(partial: Partial<MunicipalChannelPrefs>): MunicipalChannelPrefs {
    this.prefs = {
      trafficEnabled: typeof partial.trafficEnabled === "boolean" ? partial.trafficEnabled : this.prefs.trafficEnabled,
      crowdsEnabled: typeof partial.crowdsEnabled === "boolean" ? partial.crowdsEnabled : this.prefs.crowdsEnabled,
      sirensEnabled: typeof partial.sirensEnabled === "boolean" ? partial.sirensEnabled : this.prefs.sirensEnabled,
      trafficVolume: partial.trafficVolume !== undefined ? clamp01(partial.trafficVolume, this.prefs.trafficVolume) : this.prefs.trafficVolume,
      crowdsVolume: partial.crowdsVolume !== undefined ? clamp01(partial.crowdsVolume, this.prefs.crowdsVolume) : this.prefs.crowdsVolume,
      sirensVolume: partial.sirensVolume !== undefined ? clamp01(partial.sirensVolume, this.prefs.sirensVolume) : this.prefs.sirensVolume,
    };
    if (typeof window !== "undefined") {try {window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.prefs));} catch {}}
    this.applyBedMix(false);
    this.emit();
    return { ...this.prefs };
  }
  syncMunicipalState(partial: Partial<MunicipalSceneContext>): void {
    const prevZone = this.scene.activeZoneName;
    const prevStars = this.scene.wantedStars;
    const prevChase = this.scene.chaseActive;
    this.scene = {
      ...this.scene,
      ...partial,
      hour: partial.hour !== undefined && Number.isFinite(partial.hour) ? ((partial.hour % 24) + 24) % 24 : this.scene.hour,
      heat: partial.heat !== undefined && Number.isFinite(partial.heat) ? clamp(partial.heat, 0, 100) : this.scene.heat,
      wantedStars: partial.wantedStars !== undefined && Number.isFinite(partial.wantedStars) ? clamp(Math.round(partial.wantedStars), 0, 5) : this.scene.wantedStars,
    };
    if (this.running) {this.applyBedMix(false);}
    if (this.running && this.prefs.sirensEnabled && ((this.scene.wantedStars > prevStars && this.scene.wantedStars >= 2) || (this.scene.chaseActive && !prevChase))) {this.triggerCue("siren", false);}
    if (prevZone !== this.scene.activeZoneName || prevStars !== this.scene.wantedStars || prevChase !== this.scene.chaseActive) {this.emit();}
  }
  private ensureGraph(): boolean {
    if (!this.host) return false;
    const c = this.host.getContext();
    const bus = this.host.getAmbientBus();
    if (!c || !bus) return false;
    if (this.cachedCtx === c && this.trafficBedGain && this.crowdBedGain && this.trafficFilter && this.crowdFilter) {return true;}
    this.cachedCtx = c;
    this.trafficSource = null;
    this.crowdSource = null;
    this.trafficBuf = createMunicipalTrafficBuffer(c);
    this.crowdBuf = createMunicipalCrowdBuffer(c);
    this.trafficFilter = c.createBiquadFilter();
    this.trafficFilter.type = "lowpass";
    this.trafficFilter.frequency.setValueAtTime(620, c.currentTime);
    this.trafficFilter.Q.setValueAtTime(0.65, c.currentTime);
    this.trafficBedGain = c.createGain();
    this.trafficBedGain.gain.setValueAtTime(0, c.currentTime);
    this.trafficFilter.connect(this.trafficBedGain);
    this.trafficBedGain.connect(bus);
    this.crowdFilter = c.createBiquadFilter();
    this.crowdFilter.type = "bandpass";
    this.crowdFilter.frequency.setValueAtTime(860, c.currentTime);
    this.crowdFilter.Q.setValueAtTime(0.65, c.currentTime);
    this.crowdBedGain = c.createGain();
    this.crowdBedGain.gain.setValueAtTime(0, c.currentTime);
    this.crowdFilter.connect(this.crowdBedGain);
    this.crowdBedGain.connect(bus);
    return true;
  }
  private applyBedMix(immediate = false): void {
    const c = this.host?.getContext();
    if (!c || !this.trafficBedGain || !this.crowdBedGain || !this.trafficFilter || !this.crowdFilter) {return;}
    const now = c.currentTime;
    const allowed = Boolean(this.host?.isAmbientPlaybackAllowed());
    const h = this.scene.hour;
    const isRain = this.scene.weather === "rain" || this.scene.weather === "thunderstorm";
    const isDay = h >= 6.0 && h <= 19.5;
    const isRush = (h >= 7.0 && h <= 10.0) || (h >= 16.0 && h <= 19.0);
    const crowdTimeFactor = isDay ? (isRush ? 1.0 : 0.82) : h >= 19.5 && h <= 22.5 ? 0.42 : 0.16;
    const trafficTimeFactor = isDay ? (isRush ? 1.0 : 0.78) : 0.42;
    const rainDuck = this.scene.weather === "thunderstorm" ? 0.62 : isRain ? 0.8 : 1.0;
    const zDist = this.scene.zoomDist ?? 45;
    const closeStreetWeight = clamp(1.14 - (zDist - 14) / 135, 0.24, 1.0);
    const crowdZoomWeight = clamp(1.12 - (zDist - 12) / 95, 0.16, 1.0);
    const trafficGain = allowed && this.prefs.trafficEnabled ? 0.15 * this.prefs.trafficVolume * trafficTimeFactor * closeStreetWeight * (isRain ? 1.1 : 1.0) : 0;
    const crowdGain = allowed && this.prefs.crowdsEnabled ? 0.22 * this.prefs.crowdsVolume * crowdTimeFactor * crowdZoomWeight * rainDuck : 0;
    const trafficCutoff = (isRain ? 820 : isRush ? 740 : 540) * (0.52 + 0.48 * closeStreetWeight);
    const crowdCutoff = (isRain ? 580 : isDay ? 920 : 680) * (0.65 + 0.35 * crowdZoomWeight);
    if (immediate) {
      this.trafficBedGain.gain.setValueAtTime(trafficGain, now);
      this.crowdBedGain.gain.setValueAtTime(crowdGain, now);
      this.trafficFilter.frequency.setValueAtTime(trafficCutoff, now);
      this.crowdFilter.frequency.setValueAtTime(crowdCutoff, now);
    } else {
      this.trafficBedGain.gain.setTargetAtTime(trafficGain, now, 0.45);
      this.crowdBedGain.gain.setTargetAtTime(crowdGain, now, 0.45);
      this.trafficFilter.frequency.setTargetAtTime(trafficCutoff, now, 0.5);
      this.crowdFilter.frequency.setTargetAtTime(crowdCutoff, now, 0.5);
    }
  }
  start(): void {
    if (typeof window === "undefined" || !this.host) return;
    if (!this.host.isAmbientPlaybackAllowed()) return;
    if (!this.ensureGraph()) return;
    const c = this.host.getContext();
    if (!c) return;
    this.running = true;
    if (!this.trafficSource && this.trafficBuf && this.trafficFilter) {
      try {
        const s = c.createBufferSource();
        s.buffer = this.trafficBuf;
        s.loop = true;
        s.connect(this.trafficFilter);
        s.start(c.currentTime);
        this.trafficSource = s;
      } catch {}
    }
    if (!this.crowdSource && this.crowdBuf && this.crowdFilter) {
      try {
        const s = c.createBufferSource();
        s.buffer = this.crowdBuf;
        s.loop = true;
        s.connect(this.crowdFilter);
        s.start(c.currentTime);
        this.crowdSource = s;
      } catch {}
    }
    this.applyBedMix(false);
    this.scheduleNextSiren(true);
    this.scheduleNextCrowdSwell();
    this.scheduleNextTrafficCue();
    this.emit();
  }
  stop(): void {
    this.running = false;
    this.clearTimers();
    for (const s of [this.trafficSource, this.crowdSource]) {if (!s) continue; try {s.stop(); s.disconnect();} catch {}}
    this.trafficSource = null;
    this.crowdSource = null;
    const c = this.host?.getContext();
    if (c && this.trafficBedGain && this.crowdBedGain) {this.trafficBedGain.gain.setTargetAtTime(0, c.currentTime, 0.2); this.crowdBedGain.gain.setTargetAtTime(0, c.currentTime, 0.2);}
    this.emit();
  }
  private clearTimers(): void {
    if (this.sirenTimer) {clearTimeout(this.sirenTimer); this.sirenTimer = null;}
    if (this.crowdSwellTimer) {clearTimeout(this.crowdSwellTimer); this.crowdSwellTimer = null;}
    if (this.trafficCueTimer) {clearTimeout(this.trafficCueTimer); this.trafficCueTimer = null;}
  }
  triggerCue(kind: MunicipalCueKind, forceManual = true): void {
    if (!this.host) return;
    const c = this.host.getContext();
    const bus = this.host.getAmbientBus();
    const rev = this.host.getReverbSend();
    if (!c || !bus) return;
    if (c.state === "suspended") {c.resume().catch(() => {});}
    if (!forceManual && !this.host.isAmbientPlaybackAllowed()) return;
    this.lastCue = { kind, at: Date.now() };
    this.emit();
    if (kind === "siren") {
      if (!forceManual && !this.prefs.sirensEnabled) return;
      const aerial = clamp(((this.scene.zoomDist ?? 45) - 14) / 145, 0, 1);
      const baseGain = 0.16 + this.prefs.sirensVolume * 0.22 + (this.scene.wantedStars / 5) * 0.1;
      const gain = clamp(baseGain * (1.0 - aerial * 0.35), 0.08, 0.48);
      const pan = randRange(-0.82, 0.82);
      this.host.playOneShot("siren_accra", {
        bus: "ambient",
        gain,
        rate: randRange(0.95, 1.06),
        pan,
        panTo: clamp(pan + randRange(-0.26, 0.26), -0.92, 0.92),
        reverb: clamp(0.62 + aerial * 0.24, 0.5, 0.9),
        lowpassHz: randRange(1250, 2100) * (1.0 - aerial * 0.42),
      });
      return;
    }
    if (kind === "traffic") {
      if (!forceManual && !this.prefs.trafficEnabled) return;
      const sPan = Math.random() < 0.5 ? -0.84 : 0.84;
      this.host.playOneShot("car_passby", {
        bus: "ambient",
        gain: clamp(0.18 + this.prefs.trafficVolume * 0.22, 0.1, 0.44),
        rate: randRange(0.88, 1.14),
        pan: sPan,
        panTo: -sPan,
        reverb: 0.28,
        lowpassHz: randRange(2100, 4200),
      });
      return;
    }
    if (kind === "horn") {
      if (!forceManual && !this.prefs.trafficEnabled) return;
      this.host.playOneShot("horn_trotro", {
        bus: "ambient",
        gain: clamp(0.16 + this.prefs.trafficVolume * 0.18, 0.1, 0.38),
        rate: randRange(0.92, 1.08),
        pan: randRange(-0.76, 0.76),
        reverb: 0.48,
        lowpassHz: randRange(1700, 2600),
      });
      return;
    }
    if (!forceManual && !this.prefs.crowdsEnabled) return;
    this.playCrowdChatterSwell(c, bus, rev, clamp(0.16 + this.prefs.crowdsVolume * 0.2, 0.08, 0.36));
  }
  private playCrowdChatterSwell(c: AudioContext, bus: GainNode, rev: GainNode | null, gainAmt: number): void {
    try {
      const dur = randRange(1.6, 2.8);
      const sr = c.sampleRate;
      const len = Math.floor(sr * dur);
      const buf = c.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const u = i / len;
        const env = Math.sin(u * Math.PI);
        const w = Math.random() * 2 - 1;
        lp = lp * 0.84 + w * 0.16;
        const cadence = 0.6 + 0.4 * Math.sin(u * Math.PI * randRange(5, 9));
        data[i] = lp * env * cadence * 1.45;
      }
      const now = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(randRange(640, 1180), now);
      bp.Q.setValueAtTime(1.25, now);
      const g = c.createGain();
      g.gain.setValueAtTime(gainAmt, now);
      src.connect(bp);
      let head: AudioNode = bp;
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(randRange(-0.78, 0.78), now);
        head.connect(panner);
        head = panner;
      }
      head.connect(g);
      g.connect(bus);
      let wet: GainNode | null = null;
      if (rev) {
        wet = c.createGain();
        wet.gain.setValueAtTime(0.36, now);
        g.connect(wet);
        wet.connect(rev);
      }
      src.start(now);
      src.onended = () => {
        try {
          src.disconnect();
          bp.disconnect();
          panner?.disconnect();
          g.disconnect();
          wet?.disconnect();
        } catch {}
      };
    } catch {}
  }
  private scheduleNextSiren(initial = false): void {
    if (this.sirenTimer) {clearTimeout(this.sirenTimer); this.sirenTimer = null;}
    if (!this.running || !this.host) return;
    const heatFactor = clamp(this.scene.heat / 100, 0, 1);
    const starFactor = clamp(this.scene.wantedStars / 5, 0, 1);
    const urgency = Math.max(heatFactor, starFactor, this.scene.chaseActive ? 0.65 : 0);
    const isNight = this.scene.hour >= 19.5 || this.scene.hour < 5.5;
    const minMs = initial ? 6500 : Math.max(6000, 22000 - urgency * 13500 - (isNight ? 3500 : 0));
    const maxMs = initial ? 13000 : Math.max(12000, 38000 - urgency * 20000 - (isNight ? 5000 : 0));
    this.sirenTimer = setTimeout(() => {
      if (!this.running || !this.host) return;
      const c = this.host.getContext();
      if (this.prefs.sirensEnabled && c && c.state === "running" && this.host.isAmbientPlaybackAllowed()) {this.triggerCue("siren", false);}
      this.scheduleNextSiren(false);
    }, randRange(minMs, maxMs));
  }
  private scheduleNextCrowdSwell(): void {
    if (this.crowdSwellTimer) {clearTimeout(this.crowdSwellTimer); this.crowdSwellTimer = null;}
    if (!this.running || !this.host) return;
    const isDay = this.scene.hour >= 6.5 && this.scene.hour <= 20.0;
    const delay = isDay ? randRange(4200, 8800) : randRange(10000, 18500);
    this.crowdSwellTimer = setTimeout(() => {
      if (!this.running || !this.host) return;
      const c = this.host.getContext();
      if (this.prefs.crowdsEnabled && c && c.state === "running" && this.host.isAmbientPlaybackAllowed()) {this.triggerCue("crowd", false);}
      this.scheduleNextCrowdSwell();
    }, delay);
  }
  private scheduleNextTrafficCue(): void {
    if (this.trafficCueTimer) {clearTimeout(this.trafficCueTimer); this.trafficCueTimer = null;}
    if (!this.running || !this.host) return;
    const isDay = this.scene.hour >= 6.0 && this.scene.hour <= 21.0;
    const delay = isDay ? randRange(5000, 10500) : randRange(11000, 20000);
    this.trafficCueTimer = setTimeout(() => {
      if (!this.running || !this.host) return;
      const c = this.host.getContext();
      if (this.prefs.trafficEnabled && c && c.state === "running" && this.host.isAmbientPlaybackAllowed()) {this.triggerCue(Math.random() < 0.68 ? "traffic" : "horn", false);}
      this.scheduleNextTrafficCue();
    }, delay);
  }
}
export const municipalAudioManager = new MunicipalAudioManager();
