export type DayPhase = "dawn" | "day" | "dusk" | "night";
export interface AmbientMixSnapshot {
  hour: number;
  weather: string;
  phase: DayPhase;
  dayWeight: number;
  nightWeight: number;
  cricketWeight: number;
  breezeWeight: number;
  rainWeight: number;
  rushHourFactor: number;
}
export interface DynamicAudioHost {
  getContext: () => AudioContext | null;
  getAmbientBus: () => GainNode | null;
  getReverbSend: () => GainNode | null;
  isAmbientPlaybackAllowed: () => boolean;
  loadBuffer: (key: "accra_day" | "accra_night" | "rain_tropical") => Promise<AudioBuffer | null>;
  playOneShot: (
    key: "car_passby" | "siren_accra" | "horn_trotro" | "harbour_ship",
    opts: {bus: "ambient"; gain: number; rate?: number; pan?: number; panTo?: number; reverb?: number; lowpassHz?: number;}
  ) => void;
}
function clamp01(v: number): number {return Math.max(0, Math.min(1, v));}
function smoothstep(edge0: number, edge1: number, x: number): number {const t = clamp01((x - edge0) / (edge1 - edge0)); return t * t * (3 - 2 * t);}
function randRange(min: number, max: number): number {return min + Math.random() * (max - min);}
export function computeTimeOfDayMix(hour: number, weather: string, rainForced = false): AmbientMixSnapshot {
  const h = ((Number.isFinite(hour) ? hour : 12) % 24 + 24) % 24;
  let phase: DayPhase = "day";
  if (h >= 5.0 && h < 8.0) phase = "dawn"; else if (h >= 8.0 && h < 17.5) phase = "day"; else if (h >= 17.5 && h < 20.5) phase = "dusk"; else phase = "night";
  let nightWeight = 0;
  if (h >= 20.25 || h < 4.75) {nightWeight = 1;} else if (h >= 4.75 && h < 8.0) {nightWeight = 1 - smoothstep(4.75, 8.0, h);} else if (h >= 17.25 && h < 20.25) {nightWeight = smoothstep(17.25, 20.25, h);}
  const dayWeight = 1 - nightWeight;
  const morningRush = h >= 7.0 && h <= 10.5 ? Math.sin(clamp01((h - 7.0) / 3.5) * Math.PI) : 0;
  const eveningRush = h >= 15.5 && h <= 18.75 ? Math.sin(clamp01((h - 15.5) / 3.25) * Math.PI) : 0;
  const rushHourFactor = Math.max(morningRush, eveningRush);
  let cricketWeight = 0;
  if (h >= 19.25 || h < 5.25) {cricketWeight = 1;} else if (h >= 5.25 && h < 7.25) {cricketWeight = 1 - smoothstep(5.25, 7.25, h);} else if (h >= 17.0 && h < 19.25) {cricketWeight = smoothstep(17.0, 19.25, h);}
  const isStorm = weather === "thunderstorm";
  const isDrizzle = weather === "drizzle";
  const isRaining = rainForced || weather === "rain" || isStorm || isDrizzle;
  const isDustStorm = weather === "dust_storm";
  const isCoastalBreeze = weather === "coastal_breeze";
  const isWindy = weather === "harmattan" || isDustStorm || isCoastalBreeze || weather === "fog";
  const cricketRainDuck = isStorm ? 0.18 : (weather === "rain" || rainForced) ? 0.45 : isDrizzle ? 0.68 : isDustStorm ? 0.42 : 1.0;
  cricketWeight *= cricketRainDuck;
  const rainWeight = isStorm ? 0.98 : (weather === "rain" || (rainForced && !isDrizzle)) ? 0.68 : isDrizzle ? 0.34 : 0;
  const windBoost = isDustStorm ? 0.68 : isCoastalBreeze ? 0.52 : isWindy ? 0.42 : 0;
  const breezeWeight = clamp01(0.24 + nightWeight * 0.14 + windBoost + (isStorm ? 0.25 : 0));
  return {hour: h, weather: weather || "clear", phase, dayWeight, nightWeight, cricketWeight, breezeWeight, rainWeight, rushHourFactor,};
}
function createCricketChorusBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const durationSec = 12;
  const xfSamples = Math.floor(sr * 0.25);
  const rawLen = sr * durationSec + xfSamples;
  const outLen = sr * durationSec;
  const ch0 = new Float32Array(rawLen);
  const ch1 = new Float32Array(rawLen);
  let seed = 740219;
  const nextRand = () => {seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296;};
  const voices = [
    { baseFreq: 4320, pulseHz: 34, pulses: 4, periodMin: 0.42, periodMax: 0.78, pan: -0.62, amp: 0.11 },
    { baseFreq: 4680, pulseHz: 38, pulses: 3, periodMin: 0.36, periodMax: 0.68, pan: 0.58, amp: 0.095 },
    { baseFreq: 3920, pulseHz: 29, pulses: 5, periodMin: 0.65, periodMax: 1.15, pan: -0.18, amp: 0.085 },
    { baseFreq: 5280, pulseHz: 46, pulses: 6, periodMin: 0.95, periodMax: 1.65, pan: 0.28, amp: 0.06 },
  ];
  for (const v of voices) {
    const lGain = Math.sqrt(0.5 * (1 - v.pan));
    const rGain = Math.sqrt(0.5 * (1 + v.pan));
    let cursorSec = nextRand() * 0.4;
    while (cursorSec < durationSec + 0.1) {
      const pulsePeriod = 1 / v.pulseHz;
      const chirpFreq = v.baseFreq * (0.985 + nextRand() * 0.03);
      const chirpAmp = v.amp * (0.72 + nextRand() * 0.42);
      const pulseCount = v.pulses + (nextRand() > 0.68 ? 1 : 0);
      for (let p = 0; p < pulseCount; p++) {
        const pStartSec = cursorSec + p * pulsePeriod;
        const pDurSec = pulsePeriod * 0.58;
        const startIdx = Math.floor(pStartSec * sr);
        const lenIdx = Math.floor(pDurSec * sr);
        for (let i = 0; i < lenIdx; i++) {
          const idx = startIdx + i;
          if (idx >= rawLen) break;
          const u = i / lenIdx;
          const env = Math.sin(u * Math.PI);
          const t = idx / sr;
          const osc = Math.sin(2 * Math.PI * chirpFreq * t) * 0.88 + Math.sin(2 * Math.PI * chirpFreq * 2 * t) * 0.12;
          const s = osc * env * chirpAmp;
          ch0[idx] += s * lGain;
          ch1[idx] += s * rGain;
        }
      }
      cursorSec += pulseCount * pulsePeriod + randRangeFrom(nextRand, v.periodMin, v.periodMax);
    }
  }
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < rawLen; i++) {
    lpL = lpL * 0.94 + (nextRand() * 2 - 1) * 0.06;
    lpR = lpR * 0.94 + (nextRand() * 2 - 1) * 0.06;
    ch0[i] += lpL * 0.015;
    ch1[i] += lpR * 0.015;
  }
  const buf = c.createBuffer(2, outLen, sr);
  const dstL = buf.getChannelData(0);
  const dstR = buf.getChannelData(1);
  for (let i = 0; i < outLen; i++) {dstL[i] = ch0[i]; dstR[i] = ch1[i];}
  for (let i = 0; i < xfSamples; i++) {
    const t = i / xfSamples;
    const a = Math.sin(t * Math.PI * 0.5);
    const b = Math.cos(t * Math.PI * 0.5);
    dstL[i] = dstL[i] * a + ch0[outLen + i] * b;
    dstR[i] = dstR[i] * a + ch1[outLen + i] * b;
  }
  return buf;
}
function randRangeFrom(rng: () => number, min: number, max: number): number {return min + rng() * (max - min);}
function createCoastalBreezeBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const durationSec = 10;
  const xfSamples = Math.floor(sr * 0.35);
  const rawLen = sr * durationSec + xfSamples;
  const outLen = sr * durationSec;
  const ch0 = new Float32Array(rawLen);
  const ch1 = new Float32Array(rawLen);
  let seed = 419083;
  const nextRand = () => {seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296;};
  let bL0 = 0, bL1 = 0, bL2 = 0;
  let bR0 = 0, bR1 = 0, bR2 = 0;
  for (let i = 0; i < rawLen; i++) {
    const t = i / sr;
    const swellL = 0.62 + 0.28 * Math.sin(2 * Math.PI * (t / 5.0)) + 0.1 * Math.sin(2 * Math.PI * (t / 2.5) + 0.8);
    const swellR = 0.62 + 0.28 * Math.sin(2 * Math.PI * (t / 5.0) + 0.55) + 0.1 * Math.sin(2 * Math.PI * (t / 2.5) + 1.4);
    const wL = nextRand() * 2 - 1;
    const wR = nextRand() * 2 - 1;
    bL0 = 0.96 * bL0 + 0.04 * wL;
    bL1 = 0.92 * bL1 + 0.08 * bL0;
    bL2 = 0.85 * bL2 + 0.15 * bL1;
    bR0 = 0.96 * bR0 + 0.04 * wR;
    bR1 = 0.92 * bR1 + 0.08 * bR0;
    bR2 = 0.85 * bR2 + 0.15 * bR1;
    ch0[i] = bL2 * swellL * 0.42;
    ch1[i] = bR2 * swellR * 0.42;
  }
  const buf = c.createBuffer(2, outLen, sr);
  const dstL = buf.getChannelData(0);
  const dstR = buf.getChannelData(1);
  for (let i = 0; i < outLen; i++) {dstL[i] = ch0[i]; dstR[i] = ch1[i];}
  for (let i = 0; i < xfSamples; i++) {
    const t = i / xfSamples;
    const a = Math.sin(t * Math.PI * 0.5);
    const b = Math.cos(t * Math.PI * 0.5);
    dstL[i] = dstL[i] * a + ch0[outLen + i] * b;
    dstR[i] = dstR[i] * a + ch1[outLen + i] * b;
  }
  return buf;
}
function createDayBustleBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const durationSec = 10;
  const xfSamples = Math.floor(sr * 0.3);
  const rawLen = sr * durationSec + xfSamples;
  const outLen = sr * durationSec;
  const ch0 = new Float32Array(rawLen);
  const ch1 = new Float32Array(rawLen);
  let seed = 882137;
  const nextRand = () => {seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296;};
  let lpL = 0, hpL = 0, prevL = 0;
  let lpR = 0, hpR = 0, prevR = 0;
  for (let i = 0; i < rawLen; i++) {
    const t = i / sr;
    const nL = nextRand() * 2 - 1;
    const nR = nextRand() * 2 - 1;
    lpL = lpL * 0.8 + nL * 0.2;
    hpL = 0.94 * (hpL + lpL - prevL);
    prevL = lpL;
    lpR = lpR * 0.8 + nR * 0.2;
    hpR = 0.94 * (hpR + lpR - prevR);
    prevR = lpR;
    const modL = 0.58 + 0.24 * Math.sin(2 * Math.PI * (t / 2.5) + 0.3) + 0.18 * Math.sin(2 * Math.PI * (t / 1.25) + 1.1);
    const modR = 0.58 + 0.24 * Math.sin(2 * Math.PI * (t / 2.5) + 1.9) + 0.18 * Math.sin(2 * Math.PI * (t / 1.25) + 2.4);
    ch0[i] = hpL * modL * 0.28;
    ch1[i] = hpR * modR * 0.28;
  }
  const buf = c.createBuffer(2, outLen, sr);
  const dstL = buf.getChannelData(0);
  const dstR = buf.getChannelData(1);
  for (let i = 0; i < outLen; i++) {dstL[i] = ch0[i]; dstR[i] = ch1[i];}
  for (let i = 0; i < xfSamples; i++) {
    const t = i / xfSamples;
    const a = Math.sin(t * Math.PI * 0.5);
    const b = Math.cos(t * Math.PI * 0.5);
    dstL[i] = dstL[i] * a + ch0[outLen + i] * b;
    dstR[i] = dstR[i] * a + ch1[outLen + i] * b;
  }
  return buf;
}
export class DynamicAudioManager {
  private host: DynamicAudioHost | null = null;
  private dayCityGain: GainNode | null = null;
  private dayBustleGain: GainNode | null = null;
  private nightCityGain: GainNode | null = null;
  private cricketsGain: GainNode | null = null;
  private coastalBreezeGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private dayCitySource: AudioBufferSourceNode | null = null;
  private dayBustleSource: AudioBufferSourceNode | null = null;
  private nightCitySource: AudioBufferSourceNode | null = null;
  private cricketsSource: AudioBufferSourceNode | null = null;
  private coastalBreezeSource: AudioBufferSourceNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private cachedCtx: AudioContext | null = null;
  private cricketBuffer: AudioBuffer | null = null;
  private breezeBuffer: AudioBuffer | null = null;
  private bustleBuffer: AudioBuffer | null = null;
  private running = false;
  private rainForced = false;
  private hour = 12;
  private weather = "clear";
  private passbyTimer: ReturnType<typeof setTimeout> | null = null;
  private sirenTimer: ReturnType<typeof setTimeout> | null = null;
  private hornTimer: ReturnType<typeof setTimeout> | null = null;
  private cricketBurstTimer: ReturnType<typeof setTimeout> | null = null;
  attachHost(host: DynamicAudioHost): void {this.host = host;}
  ensureLayerGraph(c: AudioContext, ambientBus: GainNode): void {
    if (this.cachedCtx === c && this.dayCityGain) return;
    this.cachedCtx = c;
    this.cricketBuffer = null;
    this.breezeBuffer = null;
    this.bustleBuffer = null;
    this.dayCityGain = c.createGain();
    this.dayBustleGain = c.createGain();
    this.nightCityGain = c.createGain();
    this.cricketsGain = c.createGain();
    this.coastalBreezeGain = c.createGain();
    this.rainGain = c.createGain();
    this.dayCityGain.connect(ambientBus);
    this.dayBustleGain.connect(ambientBus);
    this.nightCityGain.connect(ambientBus);
    this.cricketsGain.connect(ambientBus);
    this.coastalBreezeGain.connect(ambientBus);
    this.rainGain.connect(ambientBus);
    this.updateMix(true);
  }
  getMixSnapshot(): AmbientMixSnapshot {return computeTimeOfDayMix(this.hour, this.weather, this.rainForced);}
  syncEnvironment(hour: number, weather: string): void {
    this.hour = Number.isFinite(hour) ? hour : this.hour;
    this.weather = weather || "clear";
    this.rainForced = this.weather === "rain" || this.weather === "thunderstorm" || this.weather === "drizzle";
    const c = this.host?.getContext();
    if (c && c.state === "running") {if (this.rainForced && !this.rainSource && this.host?.isAmbientPlaybackAllowed()) {this.startRain();} this.updateMix(false);}
  }
  updateMix(immediate = false): void {
    const c = this.host?.getContext();
    if (!c || !this.dayCityGain || !this.dayBustleGain || !this.nightCityGain || !this.cricketsGain || !this.coastalBreezeGain || !this.rainGain) {return;}
    const mix = this.getMixSnapshot();
    const isStorm = mix.weather === "thunderstorm";
    const isRaining = mix.rainWeight > 0;
    const rainDuck = isStorm ? 0.54 : isRaining ? 0.76 : 1.0;
    const targetDayCity = (0.03 + mix.dayWeight * (0.88 + mix.rushHourFactor * 0.14)) * rainDuck;
    const targetDayBustle = mix.dayWeight * (0.28 + mix.rushHourFactor * 0.16) * rainDuck;
    const targetNightCity = (0.04 + mix.nightWeight * 0.84) * rainDuck;
    const targetCrickets = mix.cricketWeight * 0.56;
    const targetBreeze = mix.breezeWeight * 0.24;
    const targetRain = mix.rainWeight;
    const now = c.currentTime;
    if (immediate) {
      this.dayCityGain.gain.setValueAtTime(targetDayCity, now);
      this.dayBustleGain.gain.setValueAtTime(targetDayBustle, now);
      this.nightCityGain.gain.setValueAtTime(targetNightCity, now);
      this.cricketsGain.gain.setValueAtTime(targetCrickets, now);
      this.coastalBreezeGain.gain.setValueAtTime(targetBreeze, now);
      this.rainGain.gain.setValueAtTime(targetRain, now);
    } else {
      this.dayCityGain.gain.setTargetAtTime(targetDayCity, now, 0.55);
      this.dayBustleGain.gain.setTargetAtTime(targetDayBustle, now, 0.55);
      this.nightCityGain.gain.setTargetAtTime(targetNightCity, now, 0.55);
      this.cricketsGain.gain.setTargetAtTime(targetCrickets, now, 0.65);
      this.coastalBreezeGain.gain.setTargetAtTime(targetBreeze, now, 0.75);
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.38);
    }
  }
  start(): void {
    if (typeof window === "undefined" || !this.host) return;
    if (!this.host.isAmbientPlaybackAllowed()) return;
    const c = this.host.getContext();
    const bus = this.host.getAmbientBus();
    if (!c || !bus) return;
    this.ensureLayerGraph(c, bus);
    if (this.running) {this.updateMix(false); return;}
    this.running = true;
    this.updateMix(true);
    this.host.loadBuffer("accra_day").then((buf) => {
      const ctxNow = this.host?.getContext();
      if (!buf || !ctxNow || !this.dayCityGain || !this.running || this.dayCitySource) return;
      if (!this.host?.isAmbientPlaybackAllowed()) return;
      try {
        const src = ctxNow.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(this.dayCityGain);
        src.start(ctxNow.currentTime);
        this.dayCitySource = src;
      } catch {}
    });
    try {
      if (!this.bustleBuffer) {this.bustleBuffer = createDayBustleBuffer(c);}
      if (!this.dayBustleSource && this.dayBustleGain) {
        const src = c.createBufferSource();
        src.buffer = this.bustleBuffer;
        src.loop = true;
        src.connect(this.dayBustleGain);
        src.start(c.currentTime);
        this.dayBustleSource = src;
      }
    } catch {}
    this.host.loadBuffer("accra_night").then((buf) => {
      const ctxNow = this.host?.getContext();
      if (!buf || !ctxNow || !this.nightCityGain || !this.running || this.nightCitySource) return;
      if (!this.host?.isAmbientPlaybackAllowed()) return;
      try {
        const src = ctxNow.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(this.nightCityGain);
        src.start(ctxNow.currentTime);
        this.nightCitySource = src;
      } catch {}
    });
    try {
      if (!this.cricketBuffer) {this.cricketBuffer = createCricketChorusBuffer(c);}
      if (!this.cricketsSource && this.cricketsGain) {
        const src = c.createBufferSource();
        src.buffer = this.cricketBuffer;
        src.loop = true;
        src.connect(this.cricketsGain);
        src.start(c.currentTime);
        this.cricketsSource = src;
      }
    } catch {}
    try {
      if (!this.breezeBuffer) {this.breezeBuffer = createCoastalBreezeBuffer(c);}
      if (!this.coastalBreezeSource && this.coastalBreezeGain) {
        const src = c.createBufferSource();
        src.buffer = this.breezeBuffer;
        src.loop = true;
        src.connect(this.coastalBreezeGain);
        src.start(c.currentTime);
        this.coastalBreezeSource = src;
      }
    } catch {}
    if (this.rainForced || this.weather === "rain" || this.weather === "thunderstorm" || this.weather === "drizzle") {this.startRain();}
    this.scheduleNextPassby();
    this.scheduleNextHorn();
    this.scheduleNextSiren(true);
    this.scheduleNextCricketBurst();
  }
  stop(): void {
    this.clearTimers();
    this.running = false;
    const sources = [this.dayCitySource, this.dayBustleSource, this.nightCitySource, this.cricketsSource, this.coastalBreezeSource, this.rainSource,];
    for (const s of sources) {if (!s) continue; try {s.stop(); s.disconnect();} catch {}}
    this.dayCitySource = null;
    this.dayBustleSource = null;
    this.nightCitySource = null;
    this.cricketsSource = null;
    this.coastalBreezeSource = null;
    this.rainSource = null;
  }
  startRain(): void {
    this.rainForced = true;
    if (typeof window === "undefined" || !this.host) return;
    if (!this.host.isAmbientPlaybackAllowed()) return;
    const c = this.host.getContext();
    const bus = this.host.getAmbientBus();
    if (!c || !bus) return;
    this.ensureLayerGraph(c, bus);
    if (c.state === "suspended") c.resume().catch(() => {});
    this.updateMix(false);
    if (this.rainSource) return;
    this.host.loadBuffer("rain_tropical").then((buf) => {
      const ctxNow = this.host?.getContext();
      if (!buf || !ctxNow || !this.rainGain || this.rainSource || !this.rainForced) return;
      if (!this.host?.isAmbientPlaybackAllowed()) return;
      try {
        const src = ctxNow.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(this.rainGain);
        src.start(ctxNow.currentTime);
        this.rainSource = src;
        this.updateMix(false);
      } catch {}
    });
  }
  stopRain(): void {
    this.rainForced = false;
    this.updateMix(false);
    if (!this.rainSource) return;
    const s = this.rainSource;
    this.rainSource = null;
    setTimeout(() => {try {s.stop(); s.disconnect();} catch {}}, 650);
  }
  triggerCricketChirp(forceEvenInDay = false): void {
    if (!this.host) return;
    const c = this.host.getContext();
    const bus = this.host.getAmbientBus();
    if (!c || !bus) return;
    if (c.state === "suspended") c.resume().catch(() => {});
    if (!this.host.isAmbientPlaybackAllowed()) return;
    const mix = this.getMixSnapshot();
    if (!forceEvenInDay && mix.cricketWeight < 0.15) return;
    try {
      const now = c.currentTime;
      const baseFreq = randRange(4150, 4850);
      const pulseCount = Math.random() < 0.5 ? 3 : 4;
      const pulseStep = randRange(0.026, 0.032);
      const pan = randRange(-0.85, 0.85);
      const peakGain = forceEvenInDay ? 0.16 : 0.075 + mix.cricketWeight * 0.085;
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq, now);
      const env = c.createGain();
      env.gain.setValueAtTime(0.0001, now);
      for (let p = 0; p < pulseCount; p++) {
        const t0 = now + p * pulseStep;
        env.gain.linearRampToValueAtTime(peakGain, t0 + 0.004);
        env.gain.exponentialRampToValueAtTime(0.0005, t0 + pulseStep * 0.72);
      }
      let tail: AudioNode = env;
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(pan, now);
        env.connect(panner);
        tail = panner;
      }
      osc.connect(env);
      tail.connect(bus);
      const reverbSend = this.host.getReverbSend();
      let wet: GainNode | null = null;
      if (reverbSend) {
        wet = c.createGain();
        wet.gain.setValueAtTime(0.28, now);
        tail.connect(wet);
        wet.connect(reverbSend);
      }
      const endAt = now + pulseCount * pulseStep + 0.04;
      osc.start(now);
      osc.stop(endAt);
      osc.onended = () => {
        try {
          osc.disconnect();
          env.disconnect();
          panner?.disconnect();
          wet?.disconnect();
        } catch {}
      };
    } catch {}
  }
  private clearTimers(): void {
    if (this.passbyTimer) {clearTimeout(this.passbyTimer); this.passbyTimer = null;}
    if (this.sirenTimer) {clearTimeout(this.sirenTimer); this.sirenTimer = null;}
    if (this.hornTimer) {clearTimeout(this.hornTimer); this.hornTimer = null;}
    if (this.cricketBurstTimer) {clearTimeout(this.cricketBurstTimer); this.cricketBurstTimer = null;}
  }
  private scheduleNextPassby(): void {
    if (!this.running || !this.host) return;
    const mix = this.getMixSnapshot();
    const minMs = 3200 + mix.nightWeight * 9500 - mix.rushHourFactor * 900;
    const maxMs = 7400 + mix.nightWeight * 16500 - mix.rushHourFactor * 1600;
    this.passbyTimer = setTimeout(() => {
      if (!this.running || !this.host) return;
      const cur = this.getMixSnapshot();
      const c = this.host.getContext();
      if (c && c.state === "running" && this.host.isAmbientPlaybackAllowed()) {
        const startPan = Math.random() < 0.5 ? -0.84 : 0.84;
        this.host.playOneShot("car_passby", {
          bus: "ambient",
          gain: randRange(0.2, 0.36) * (0.45 + cur.dayWeight * 0.55),
          rate: randRange(0.88, 1.14),
          pan: startPan,
          panTo: -startPan,
          reverb: 0.25,
          lowpassHz: randRange(2200, 4600),
        });
      }
      this.scheduleNextPassby();
    }, Math.max(2200, randRange(minMs, maxMs)));
  }
  private scheduleNextHorn(): void {
    if (!this.running || !this.host) return;
    const mix = this.getMixSnapshot();
    const minMs = 7500 + mix.nightWeight * 18000 - mix.rushHourFactor * 1800;
    const maxMs = 15500 + mix.nightWeight * 24000 - mix.rushHourFactor * 2500;
    this.hornTimer = setTimeout(() => {
      if (!this.running || !this.host) return;
      const cur = this.getMixSnapshot();
      const c = this.host.getContext();
      if (c && c.state === "running" && this.host.isAmbientPlaybackAllowed()) {
        const shipProb = 0.16 + cur.nightWeight * 0.62;
        if (Math.random() < shipProb) {this.host.playOneShot("harbour_ship", {bus: "ambient", gain: randRange(0.28, 0.44), rate: randRange(0.93, 1.04), pan: randRange(-0.85, -0.25), reverb: 0.68, lowpassHz: 1550,});} else if (cur.dayWeight > 0.18) {
          this.host.playOneShot("horn_trotro", {
            bus: "ambient",
            gain: randRange(0.18, 0.32) * (0.4 + cur.dayWeight * 0.6),
            rate: randRange(0.92, 1.08),
            pan: randRange(-0.78, 0.78),
            reverb: 0.45,
            lowpassHz: randRange(1750, 2750),
          });
        }
      }
      this.scheduleNextHorn();
    }, Math.max(4500, randRange(minMs, maxMs)));
  }
  private scheduleNextSiren(initial = false): void {
    if (!this.running || !this.host) return;
    const mix = this.getMixSnapshot();
    const minMs = initial ? 4000 : 10000 + mix.dayWeight * 22000;
    const maxMs = initial ? 9000 : 21000 + mix.dayWeight * 28000;
    this.sirenTimer = setTimeout(() => {
      if (!this.running || !this.host) return;
      const cur = this.getMixSnapshot();
      const c = this.host.getContext();
      const allowSiren = cur.nightWeight >= 0.25 || Math.random() < 0.28;
      if (allowSiren && c && c.state === "running" && this.host.isAmbientPlaybackAllowed()) {
        this.host.playOneShot("siren_accra", {
          bus: "ambient",
          gain: randRange(0.22, 0.38) * (0.52 + cur.nightWeight * 0.55),
          rate: randRange(0.94, 1.06),
          pan: randRange(-0.8, 0.8),
          reverb: 0.62 + cur.nightWeight * 0.14,
          lowpassHz: randRange(1150, 1950),
        });
      }
      this.scheduleNextSiren(false);
    }, randRange(minMs, maxMs));
  }
  private scheduleNextCricketBurst(): void {
    if (!this.running || !this.host) return;
    const mix = this.getMixSnapshot();
    const minMs = mix.cricketWeight > 0.2 ? 3200 : 9000;
    const maxMs = mix.cricketWeight > 0.2 ? 7800 : 15000;
    this.cricketBurstTimer = setTimeout(() => {
      if (!this.running || !this.host) return;
      const c = this.host.getContext();
      if (c && c.state === "running" && this.host.isAmbientPlaybackAllowed()) {this.triggerCricketChirp(false);}
      this.scheduleNextCricketBurst();
    }, randRange(minMs, maxMs));
  }
}
export const dynamicAudioManager = new DynamicAudioManager();
