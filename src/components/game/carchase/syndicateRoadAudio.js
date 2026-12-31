import { getSoundPrefs } from "../../../lib/sound";
export function createSyndicateChaseAudio() {
  let ctx = null;
  let muted = false;
  let engineOsc = null;
  let engineGain = null;
  let sirenOsc = null;
  let sirenGain = null;
  let screechNode = null;
  let screechFilter = null;
  let screechGain = null;
  let noiseBuffer = null;
  let started = false;
  let disposed = false;
  const getMasterScale = () => {
    if (muted || disposed) return 0;
    const prefs = getSoundPrefs();
    if (!prefs.enabled || !prefs.sfx) return 0;
    return Math.max(0, Math.min(1, prefs.masterVolume * prefs.sfxVolume));
  };
  const ensureContext = () => {
    if (disposed || typeof window === "undefined") return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {ctx = new AC();} catch {return null;}
    }
    if (ctx.state === "suspended") {ctx.resume().catch(() => {});}
    if (!noiseBuffer && ctx) {
      const len = ctx.sampleRate * 1.2;
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {data[i] = Math.random() * 2 - 1;}
    }
    return ctx;
  };
  const startLoops = () => {
    if (started || disposed) return;
    const c = ensureContext();
    if (!c) return;
    started = true;
    try {
      const engFilter = c.createBiquadFilter();
      engFilter.type = "lowpass";
      engFilter.frequency.value = 340;
      engineOsc = c.createOscillator();
      engineOsc.type = "sawtooth";
      engineOsc.frequency.value = 55;
      engineGain = c.createGain();
      engineGain.gain.value = 0.0001;
      engineOsc.connect(engFilter);
      engFilter.connect(engineGain);
      engineGain.connect(c.destination);
      engineOsc.start();
      sirenOsc = c.createOscillator();
      sirenOsc.type = "triangle";
      sirenOsc.frequency.value = 640;
      sirenGain = c.createGain();
      sirenGain.gain.value = 0.0001;
      sirenOsc.connect(sirenGain);
      sirenGain.connect(c.destination);
      sirenOsc.start();
      if (noiseBuffer) {
        screechNode = c.createBufferSource();
        screechNode.buffer = noiseBuffer;
        screechNode.loop = true;
        screechFilter = c.createBiquadFilter();
        screechFilter.type = "bandpass";
        screechFilter.frequency.value = 1850;
        screechFilter.Q.value = 7.5;
        screechGain = c.createGain();
        screechGain.gain.value = 0.0001;
        screechNode.connect(screechFilter);
        screechFilter.connect(screechGain);
        screechGain.connect(c.destination);
        screechNode.start();
      }
    } catch {
      // ignore autoplay issues
    }
  };
  const updateContinuous = ({ active, inVehicle, speedRatio, driftAmount, policeCount, heatStars, elapsed }) => {
    const scale = getMasterScale();
    if (!ctx || !started) {if (active && scale > 0.001) startLoops(); return;}
    const now = ctx.currentTime;
    const on = active && scale > 0.001;
    if (engineOsc && engineGain) {
      const targetGain = on && inVehicle ? (0.028 + speedRatio * 0.032) * scale : 0.0001;
      const targetFreq = 46 + speedRatio * 96;
      engineGain.gain.setTargetAtTime(targetGain, now, 0.06);
      engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.05);
    }
    if (screechGain && screechFilter) {
      const screeching = on && inVehicle && driftAmount > 0.25 && speedRatio > 0.28;
      const sg = screeching ? Math.min(0.055, driftAmount * 0.048) * scale : 0.0001;
      screechGain.gain.setTargetAtTime(sg, now, 0.04);
      screechFilter.frequency.setTargetAtTime(1650 + speedRatio * 650, now, 0.05);
    }
    if (sirenOsc && sirenGain) {
      const hasPolice = on && policeCount > 0;
      const rate = 2.6 + (heatStars - 1) * 0.55;
      const wave = 0.5 + 0.5 * Math.sin(elapsed * rate * Math.PI);
      const freq = 580 + wave * 340;
      const sg = hasPolice ? (0.011 + Math.min(0.016, policeCount * 0.0025)) * scale : 0.0001;
      sirenGain.gain.setTargetAtTime(sg, now, 0.09);
      sirenOsc.frequency.setTargetAtTime(freq, now, 0.04);
    }
  };
  const playTone = (f0, f1, dur, type = "sine", vol = 0.08, delay = 0) => {
    const scale = getMasterScale();
    if (scale <= 0.001) return;
    const c = ensureContext();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol * scale, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  };
  const playNoiseBurst = (dur, filterFreq, vol = 0.12) => {
    const scale = getMasterScale();
    if (scale <= 0.001) return;
    const c = ensureContext();
    if (!c || !noiseBuffer) return;
    const t0 = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const flt = c.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(filterFreq, t0);
    flt.frequency.exponentialRampToValueAtTime(80, t0 + dur);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol * scale, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  };
  return {
    unlock() {ensureContext(); startLoops();},
    setMuted(m) {
      muted = Boolean(m);
      if (muted && ctx && started) {
        const now = ctx.currentTime;
        engineGain?.gain.setTargetAtTime(0.0001, now, 0.03);
        sirenGain?.gain.setTargetAtTime(0.0001, now, 0.03);
        screechGain?.gain.setTargetAtTime(0.0001, now, 0.03);
      }
    },
    updateContinuous,
    playCrash(intensity = 0.6) {
      const k = Math.max(0.25, Math.min(1, intensity));
      playTone(120 + k * 40, 38, 0.18, "triangle", 0.14 * k);
      playNoiseBurst(0.16, 700 + k * 600, 0.12 * k);
    },
    playSmash() {playTone(260, 95, 0.11, "square", 0.06); playNoiseBurst(0.12, 1600, 0.08);},
    playCash(streak = 0) {
      const notes = [587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
      const base = notes[streak % notes.length];
      playTone(base, base * 1.25, 0.11, "sine", 0.085);
      playTone(base * 1.5, base * 1.52, 0.14, "triangle", 0.055, 0.05);
    },
    playHijack(entering = true) {if (entering) {playTone(190, 340, 0.08, "square", 0.08); playTone(320, 520, 0.09, "triangle", 0.07, 0.055);} else {playTone(310, 145, 0.09, "square", 0.07);}},
    playExplosion() {playTone(110, 24, 0.62, "sawtooth", 0.19); playNoiseBurst(0.65, 950, 0.22);},
    playStarUp() {playTone(440, 660, 0.14, "sawtooth", 0.075); playTone(660, 880, 0.18, "sawtooth", 0.075, 0.12);},
    playBusted() {playTone(420, 220, 0.25, "sawtooth", 0.1); playTone(220, 110, 0.4, "sawtooth", 0.11, 0.22);},
    dispose() {
      disposed = true;
      try {
        engineOsc?.stop();
        sirenOsc?.stop();
        screechNode?.stop();
        ctx?.close();
      } catch {
        // ignore
      }
      ctx = null;
      started = false;
    },
  };
}
