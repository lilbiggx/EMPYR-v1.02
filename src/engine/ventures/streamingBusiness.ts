export interface StreamingBusinessState {
  hypeMultiplier: number; // 0.5..4.0
  dramaRisk: number; // 0..100
  cancelWaveUntil: number; // epoch ms
  lastStreamTitle: string;
  lastUpdatedAt: number;
}

export function createInitialStreamingBusiness(): StreamingBusinessState {
  return {
    hypeMultiplier: 1.25,
    dramaRisk: 20,
    cancelWaveUntil: 0,
    lastStreamTitle: "Accra Night Vibes Live",
    lastUpdatedAt: Date.now(),
  };
}

export function isCancelWaveActive(state: StreamingBusinessState, nowMs = Date.now()): boolean {
  return Number(state.cancelWaveUntil || 0) > nowMs;
}

export function getEffectiveVodMultiplier(state: StreamingBusinessState, nowMs = Date.now()): number {
  const base = Math.max(0.5, Math.min(4.0, state.hypeMultiplier));
  return isCancelWaveActive(state, nowMs) ? Number((base * 0.5).toFixed(2)) : Number(base.toFixed(2));
}

export function runStreamingBroadcast(
  state: StreamingBusinessState,
  mode: "chill" | "edgy",
  nowMs = Date.now(),
  rng: () => number = Math.random
): { nextState: StreamingBusinessState; payoutClean: number; triggeredCancelWave: boolean; message: string } {
  const cancelled = isCancelWaveActive(state, nowMs);
  if (mode === "chill") {
    const nextHype = Math.max(0.5, Math.min(4.0, Number((state.hypeMultiplier + 0.2).toFixed(2))));
    const nextDrama = Math.max(0, state.dramaRisk - 12);
    const payoutClean = Math.round(4200 * (cancelled ? nextHype * 0.5 : nextHype));
    return {
      nextState: {
        ...state,
        hypeMultiplier: nextHype,
        dramaRisk: nextDrama,
        lastStreamTitle: "Studio Q&A & Afrobeats Set",
        lastUpdatedAt: nowMs,
      },
      payoutClean,
      triggeredCancelWave: false,
      message: `Safe Stream earned GH₵${payoutClean.toLocaleString()} (${nextHype.toFixed(2)}x Hype, Drama cooled to ${nextDrama}%).`,
    };
  }

  // Edgy format spikes Hype up to 4.0x, raises Drama Risk, risks 4h Cancel Wave
  const nextHype = Math.max(0.5, Math.min(4.0, Number((state.hypeMultiplier + 0.75).toFixed(2))));
  const nextDrama = Math.min(100, state.dramaRisk + 26);
  const cancelChance = nextDrama >= 65 ? (nextDrama - 50) / 100 : 0;
  const triggeredCancelWave = cancelChance > 0 && rng() < cancelChance;
  const cancelWaveUntil = triggeredCancelWave ? nowMs + 4 * 3600 * 1000 : state.cancelWaveUntil;
  const effectiveMult = triggeredCancelWave || cancelled ? nextHype * 0.5 : nextHype;
  const payoutClean = Math.round(5800 * effectiveMult);

  return {
    nextState: {
      ...state,
      hypeMultiplier: triggeredCancelWave ? Math.max(0.65, Number((nextHype * 0.6).toFixed(2))) : nextHype,
      dramaRisk: triggeredCancelWave ? 55 : nextDrama,
      cancelWaveUntil,
      lastStreamTitle: triggeredCancelWave ? "VIRAL CALLOUT BACKFIRE" : "Controversial Late-Night Roast",
      lastUpdatedAt: nowMs,
    },
    payoutClean,
    triggeredCancelWave,
    message: triggeredCancelWave
      ? `CANCEL WAVE! Revenue halved for 4h unless countered with PR Clip Push (earned GH₵${payoutClean.toLocaleString()}).`
      : `Viral Edgy Stream hit ${nextHype.toFixed(2)}x Hype! Earned GH₵${payoutClean.toLocaleString()} (Drama ${nextDrama}%).`,
  };
}

export function runPrClipPush(
  state: StreamingBusinessState,
  availableCleanCash: number,
  nowMs = Date.now()
): { nextState: StreamingBusinessState; costClean: number; ok: boolean; message: string } {
  const costClean = 5000;
  if (availableCleanCash < costClean) {
    return { nextState: state, costClean, ok: false, message: `Need GH₵${costClean.toLocaleString()} clean cash for PR Clip Push.` };
  }
  return {
    nextState: {
      ...state,
      dramaRisk: Math.max(5, state.dramaRisk - 40),
      cancelWaveUntil: 0,
      hypeMultiplier: Math.max(1.1, state.hypeMultiplier),
      lastUpdatedAt: nowMs,
    },
    costClean,
    ok: true,
    message: "PR Clip Push flipped the timeline — Cancel Wave cleared and Drama dropped!",
  };
}
