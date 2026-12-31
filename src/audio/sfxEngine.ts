import { getSoundPrefs } from "../lib/sound";
import { triggerHaptic } from "../lib/haptics";

let sharedCtx: AudioContext | null = null;
let lastSirenAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const prefs = getSoundPrefs();
  if (!prefs.enabled || !prefs.sfx) return null;
  if (!sharedCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function effectiveGain(base: number): number {
  const p = getSoundPrefs();
  return Math.max(0.001, Math.min(0.45, base * p.masterVolume * p.sfxVolume));
}

export function playCoinClink(comboStep = 0): void {
  triggerHaptic(comboStep >= 3 ? "confirm" : "tap");
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + 0.005;
    const step = Math.max(0, Math.min(10, Math.floor(comboStep)));
    const pitchMult = Math.pow(1.06, step);
    const notes = [987.77 * pitchMult, 1318.51 * pitchMult];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? "triangle" : "sine";
      const t = now + idx * 0.048;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(effectiveGain(0.14), t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.21);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {}
      };
    });
  } catch {}
}

export function playDistantHeatSiren(heatLevel = 75): void {
  if (heatLevel < 70) return;
  const nowMs = Date.now();
  if (nowMs - lastSirenAt < 8000) return;
  lastSirenAt = nowMs;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(520, t0);
    osc.frequency.linearRampToValueAtTime(790, t0 + 0.45);
    osc.frequency.linearRampToValueAtTime(510, t0 + 0.95);
    osc.frequency.linearRampToValueAtTime(760, t0 + 1.35);
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1150, t0);
    const vol = effectiveGain(heatLevel >= 85 ? 0.11 : 0.065);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.48);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 1.52);
    osc.onended = () => {
      try {
        osc.disconnect();
        lp.disconnect();
        gain.disconnect();
      } catch {}
    };
  } catch {}
}

export function playYamPhoneRingtone(): void {
  triggerHaptic("confirm");
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    // Classic monophonic Nokia-style Yam Phone intercept cadence
    const melody: Array<[number, number, number]> = [
      [1318.5, 0.0, 0.09],
      [1174.7, 0.1, 0.09],
      [739.99, 0.2, 0.18],
      [830.61, 0.39, 0.18],
      [1108.7, 0.58, 0.09],
      [987.77, 0.68, 0.09],
      [587.33, 0.78, 0.18],
      [659.25, 0.97, 0.2],
    ];
    const t0 = ctx.currentTime + 0.01;
    for (const [freq, delay, dur] of melody) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, t0 + delay);
      gain.gain.setValueAtTime(0.0001, t0 + delay);
      gain.gain.linearRampToValueAtTime(effectiveGain(0.09), t0 + delay + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + delay);
      osc.stop(t0 + delay + dur + 0.02);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {}
      };
    }
  } catch {}
}

export function playArenaBassThud(isCrit = false): void {
  triggerHaptic(isCrit ? "crit_hit" : "clash");
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + 0.004;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isCrit ? 155 : 120, t0);
    osc.frequency.exponentialRampToValueAtTime(34, t0 + (isCrit ? 0.26 : 0.18));
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(effectiveGain(isCrit ? 0.34 : 0.24), t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (isCrit ? 0.28 : 0.2));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.3);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {}
    };
  } catch {}
}

export function playNodeAdvanceSfx(highRisk = false): void {
  triggerHaptic(highRisk ? "warning" : "confirm");
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + 0.005;
    const freqs = highRisk ? [392, 466.16, 311.13] : [440, 554.37, 659.25];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = highRisk ? "sawtooth" : "triangle";
      const t = t0 + i * 0.065;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(effectiveGain(0.1), t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {}
      };
    });
  } catch {}
}

export function playLockdownKlaxon(): void {
  triggerHaptic("error");
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + 0.01;
    [0, 0.26].forEach((delay) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(340, t0 + delay);
      osc.frequency.linearRampToValueAtTime(220, t0 + delay + 0.2);
      gain.gain.setValueAtTime(0.0001, t0 + delay);
      gain.gain.linearRampToValueAtTime(effectiveGain(0.18), t0 + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + delay);
      osc.stop(t0 + delay + 0.24);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {}
      };
    });
  } catch {}
}
