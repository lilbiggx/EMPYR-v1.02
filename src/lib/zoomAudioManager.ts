export type ZoomTier = "close" | "mid" | "far";
export interface ZoomAudioContextState {
  zoomDist: number;
  zoomTier: ZoomTier;
  hour: number;
  weather: string;
  heat: number;
  wantedStars: number;
  chaseActive: boolean;
  trafficEnabled: boolean;
  trafficVolume: number;
  sirensEnabled: boolean;
  sirensVolume: number;
}
export interface ZoomAudioSnapshot {
  running: boolean;
  zoomDist: number;
  zoomTier: ZoomTier;
  aerialFactor: number;
  trafficHumGain: number;
  trafficHumCutoffHz: number;
  sirenLowpassHz: number;
  lastSirenAt: number | null;
}
export interface ZoomAudioHost {
  getContext: () => AudioContext | null;
  getAmbientBus: () => GainNode | null;
  getReverbSend: () => GainNode | null;
  isAmbientPlaybackAllowed: () => boolean;
  playOneShot: (
    key: "siren_accra" | "car_passby",
    opts?: {bus?: "ambient" | "sfx"; gain?: number; rate?: number; pan?: number; panTo?: number; reverb?: number; lowpassHz?: number;}
  ) => void;
}
function clamp(v: number, min: number, max: number): number {return Math.max(min, Math.min(max, v));}
function randRange(min: number, max: number): number {return min + Math.random() * (max - min);}
function lerp(a: number, b: number, t: number): number {return a + (b - a) * clamp(t, 0, 1);}
function createZoomTrafficHumBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const dur = 7.0;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  const tau = Math.PI * 2;
  let seed = 731907;
  const nextRand = () => {seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296;};
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let brown = 0;
    let pink0 = 0;
    let pink1 = 0;
    let lp = 0;
    const phase = ch * 1.35;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const w = nextRand() * 2 - 1;
      brown = brown * 0.992 + w * 0.032;
      pink0 = pink0 * 0.978 + w * 0.048;
      pink1 = pink1 * 0.92 + w * 0.065;
      lp = lp * 0.88 + (brown * 1.45 + pink0 * 0.72 + pink1 * 0.34) * 0.12;
      const swell = 0.74 + 0.16 * Math.sin((tau * 1 * t) / dur + phase) + 0.1 * Math.sin((tau * 3 * t) / dur + 2.1 - phase);
      const urbanDrone = Math.sin(tau * 52 * t + phase) * 0.02 + Math.sin(tau * 78 * t + phase * 0.5) * 0.014;
      out[i] = clamp((lp * 2.15 + urbanDrone) * swell, -0.78, 0.78);
    }
  }
  return buf;
}
class ZoomAudioManager {
  private host: ZoomAudioHost | null = null;
  private cachedCtx: AudioContext | null = null;
  private humBuffer: AudioBuffer | null = null;
  private humSource: AudioBufferSourceNode | null = null;
  private humHighpass: BiquadFilterNode | null = null;
  private humLowpass: BiquadFilterNode | null = null;
  private humGain: GainNode | null = null;
  private humReverbGain: GainNode | null = null;
  private running = false;
  private sirenTimer: ReturnType<typeof setTimeout> | null = null;
  private lastSirenAt: number | null = null;
  private lastAppliedGain = 0;
  private lastAppliedCutoffHz = 420;
  private lastSirenLowpassHz = 1100;
  private state: ZoomAudioContextState = {
    zoomDist: 45,
    zoomTier: "mid",
    hour: 12,
    weather: "clear",
    heat: 0,
    wantedStars: 0,
    chaseActive: false,
    trafficEnabled: true,
    trafficVolume: 0.72,
    sirensEnabled: true,
    sirensVolume: 0.68,
  };
  attachHost(host: ZoomAudioHost): void {this.host = host;}
  private computeAerialFactor(dist = this.state.zoomDist): number {return clamp((dist - 12) / 155, 0, 1);}
  getSnapshot(): ZoomAudioSnapshot {
    return {
      running: this.running,
      zoomDist: this.state.zoomDist,
      zoomTier: this.state.zoomTier,
      aerialFactor: this.computeAerialFactor(),
      trafficHumGain: this.lastAppliedGain,
      trafficHumCutoffHz: this.lastAppliedCutoffHz,
      sirenLowpassHz: this.lastSirenLowpassHz,
      lastSirenAt: this.lastSirenAt,
    };
  }
  syncZoomContext(partial: Partial<ZoomAudioContextState>): void {
    const prevTier = this.state.zoomTier;
    const prevDist = this.state.zoomDist;
    const nextDist = partial.zoomDist !== undefined && Number.isFinite(partial.zoomDist) ? clamp(partial.zoomDist, 4, 320) : this.state.zoomDist;
    const nextTier: ZoomTier = partial.zoomTier ?? (nextDist < 22 ? "close" : nextDist > 62 ? "far" : "mid");
    this.state = {
      ...this.state,
      ...partial,
      zoomDist: nextDist,
      zoomTier: nextTier,
      hour: partial.hour !== undefined && Number.isFinite(partial.hour) ? ((partial.hour % 24) + 24) % 24 : this.state.hour,
      heat: partial.heat !== undefined && Number.isFinite(partial.heat) ? clamp(partial.heat, 0, 100) : this.state.heat,
      wantedStars: partial.wantedStars !== undefined && Number.isFinite(partial.wantedStars) ? clamp(Math.round(partial.wantedStars), 0, 5) : this.state.wantedStars,
    };
    if (this.running) {this.applyMix(false);}
    if (
      this.running && this.state.sirensEnabled && prevTier === "close" && (nextTier === "mid" || nextTier === "far") && Math.abs(nextDist - prevDist) > 4
    ) {const sinceLast = this.lastSirenAt ? Date.now() - this.lastSirenAt : Infinity; if (sinceLast > 16000 && Math.random() < 0.45) {this.triggerFaintDistantSiren();}}
  }
  private ensureGraph(): boolean {
    if (!this.host) return false;
    const c = this.host.getContext();
    const bus = this.host.getAmbientBus();
    if (!c || !bus) return false;
    if (this.cachedCtx === c && this.humHighpass && this.humLowpass && this.humGain) {return true;}
    this.cachedCtx = c;
    this.humSource = null;
    this.humBuffer = createZoomTrafficHumBuffer(c);
    this.humHighpass = c.createBiquadFilter();
    this.humHighpass.type = "highpass";
    this.humHighpass.frequency.setValueAtTime(44, c.currentTime);
    this.humHighpass.Q.setValueAtTime(0.6, c.currentTime);
    this.humLowpass = c.createBiquadFilter();
    this.humLowpass.type = "lowpass";
    this.humLowpass.frequency.setValueAtTime(420, c.currentTime);
    this.humLowpass.Q.setValueAtTime(0.7, c.currentTime);
    this.humGain = c.createGain();
    this.humGain.gain.setValueAtTime(0, c.currentTime);
    this.humHighpass.connect(this.humLowpass);
    this.humLowpass.connect(this.humGain);
    this.humGain.connect(bus);
    const rev = this.host.getReverbSend();
    if (rev) {
      this.humReverbGain = c.createGain();
      this.humReverbGain.gain.setValueAtTime(0.22, c.currentTime);
      this.humGain.connect(this.humReverbGain);
      this.humReverbGain.connect(rev);
    } else {this.humReverbGain = null;}
    return true;
  }
  private applyMix(immediate = false): void {
    const c = this.host?.getContext();
    if (!c || !this.humGain || !this.humLowpass) return;
    const now = c.currentTime;
    const allowed = Boolean(this.host?.isAmbientPlaybackAllowed());
    const aerial = this.computeAerialFactor();
    const h = this.state.hour;
    const isDay = h >= 6.0 && h <= 20.0;
    const isRush = (h >= 7.0 && h <= 10.0) || (h >= 16.0 && h <= 19.0);
    const isRain = this.state.weather === "rain" || this.state.weather === "thunderstorm" || this.state.weather === "drizzle";
    const timeTrafficFactor = isDay ? (isRush ? 1.0 : 0.82) : 0.44;
    const weatherFactor = isRain ? 0.86 : 1.0;
    const midDome = Math.sin(clamp(aerial * 1.15, 0, 1) * Math.PI);
    const baseHumGain = lerp(0.065, 0.052, aerial) + midDome * 0.055;
    const targetGain = allowed && this.state.trafficEnabled ? baseHumGain * this.state.trafficVolume * timeTrafficFactor * weatherFactor : 0;
    const targetCutoff = lerp(780, 225, Math.pow(aerial, 0.78)) * (isRush ? 1.08 : 1.0) * (isRain ? 0.88 : 1.0);
    const targetReverbWet = lerp(0.12, 0.44, aerial);
    this.lastSirenLowpassHz = Math.round(lerp(1680, 680, Math.pow(aerial, 0.85)));
    this.lastAppliedGain = targetGain;
    this.lastAppliedCutoffHz = targetCutoff;
    if (immediate) {
      this.humGain.gain.setValueAtTime(targetGain, now);
      this.humLowpass.frequency.setValueAtTime(targetCutoff, now);
      this.humReverbGain?.gain.setValueAtTime(targetReverbWet, now);
    } else {
      this.humGain.gain.setTargetAtTime(targetGain, now, 0.35);
      this.humLowpass.frequency.setTargetAtTime(targetCutoff, now, 0.4);
      this.humReverbGain?.gain.setTargetAtTime(targetReverbWet, now, 0.45);
    }
  }
  start(): void {
    if (typeof window === "undefined" || !this.host) return;
    if (!this.host.isAmbientPlaybackAllowed()) return;
    if (!this.ensureGraph()) return;
    const c = this.host.getContext();
    if (!c) return;
    this.running = true;
    if (!this.humSource && this.humBuffer && this.humHighpass) {
      try {
        const src = c.createBufferSource();
        src.buffer = this.humBuffer;
        src.loop = true;
        src.connect(this.humHighpass);
        src.start(c.currentTime);
        this.humSource = src;
      } catch {}
    }
    this.applyMix(false);
    this.scheduleNextDistantSiren(true);
  }
  stop(): void {
    this.running = false;
    if (this.sirenTimer) {clearTimeout(this.sirenTimer); this.sirenTimer = null;}
    if (this.humSource) {try {this.humSource.stop(); this.humSource.disconnect();} catch {} this.humSource = null;}
    const c = this.host?.getContext();
    if (c && this.humGain) {this.humGain.gain.setTargetAtTime(0, c.currentTime, 0.22);}
  }
  private triggerFaintDistantSiren(): void {
    if (!this.host || !this.running) return;
    if (!this.state.sirensEnabled || !this.host.isAmbientPlaybackAllowed()) return;
    const c = this.host.getContext();
    if (!c || c.state !== "running") return;
    const aerial = this.computeAerialFactor();
    const starBoost = (this.state.wantedStars / 5) * 0.06;
    const chaseBoost = this.state.chaseActive ? 0.04 : 0;
    const isNight = this.state.hour >= 19.5 || this.state.hour < 5.5;
    const nightMult = isNight ? 1.15 : 0.9;
    const baseGain = lerp(0.11, 0.065, aerial) + starBoost + chaseBoost;
    const gain = clamp(baseGain * (0.45 + this.state.sirensVolume * 0.75) * nightMult, 0.04, 0.26);
    const lowpassHz = lerp(1650, 680, Math.pow(aerial, 0.85)) * randRange(0.92, 1.08);
    const reverb = clamp(lerp(0.56, 0.88, aerial), 0.45, 0.92);
    const pan = randRange(-0.84, 0.84);
    this.lastSirenLowpassHz = Math.round(lowpassHz);
    this.lastSirenAt = Date.now();
    this.host.playOneShot("siren_accra", {bus: "ambient", gain, rate: randRange(0.92, 1.04), pan, panTo: clamp(pan + randRange(-0.28, 0.28), -0.92, 0.92), reverb, lowpassHz,});
  }
  private scheduleNextDistantSiren(initial = false): void {
    if (this.sirenTimer) {clearTimeout(this.sirenTimer); this.sirenTimer = null;}
    if (!this.running || !this.host) return;
    const aerial = this.computeAerialFactor();
    const urgency = clamp(Math.max(this.state.heat / 100, this.state.wantedStars / 5, this.state.chaseActive ? 0.65 : 0), 0, 1);
    const isNight = this.state.hour >= 19.5 || this.state.hour < 5.5;
    const zoomIntervalScale = lerp(1.35, 0.78, aerial);
    const minMs = initial ? 4800 : Math.max(7000, (17500 - urgency * 9500 - (isNight ? 2800 : 0)) * zoomIntervalScale);
    const maxMs = initial ? 10500 : Math.max(13000, (31000 - urgency * 14000 - (isNight ? 4200 : 0)) * zoomIntervalScale);
    this.sirenTimer = setTimeout(() => {
      if (!this.running || !this.host) return;
      this.triggerFaintDistantSiren();
      this.scheduleNextDistantSiren(false);
    }, randRange(minMs, maxMs));
  }
}
export const zoomAudioManager = new ZoomAudioManager();
