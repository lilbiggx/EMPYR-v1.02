export interface ChurchMinistryState {
  faithScore: number; // 0..100
  scrutinyMeter: number; // 0..100
  tithesFrozen: boolean;
  totalOutreachCount: number;
  lastUpdatedAt: number;
}

export function createInitialChurchMinistry(): ChurchMinistryState {
  return {
    faithScore: 45,
    scrutinyMeter: 18,
    tithesFrozen: false,
    totalOutreachCount: 0,
    lastUpdatedAt: Date.now(),
  };
}

export function getChurchTitheMultiplier(state: ChurchMinistryState): number {
  if (state.tithesFrozen || state.scrutinyMeter >= 80) return 0;
  return Number((0.8 + (state.faithScore / 100) * 1.1).toFixed(2));
}

export function collectChurchTithe(
  state: ChurchMinistryState,
  baseAmount = 6500
): { nextState: ChurchMinistryState; cleanCashGain: number; frozen: boolean; message: string } {
  if (state.tithesFrozen || state.scrutinyMeter >= 80) {
    return {
      nextState: { ...state, tithesFrozen: true, lastUpdatedAt: Date.now() },
      cleanCashGain: 0,
      frozen: true,
      message: "GRA Audit Freeze! Run Charity Outreach to clear Scrutiny below 80.",
    };
  }
  const mult = getChurchTitheMultiplier(state);
  const cleanCashGain = Math.round(baseAmount * mult);
  const nextScrutiny = Math.min(100, state.scrutinyMeter + 16);
  const nextFaith = Math.min(100, state.faithScore + 4);
  const frozen = nextScrutiny >= 80;
  return {
    nextState: {
      ...state,
      faithScore: nextFaith,
      scrutinyMeter: nextScrutiny,
      tithesFrozen: frozen,
      lastUpdatedAt: Date.now(),
    },
    cleanCashGain,
    frozen,
    message: frozen
      ? `Collected GH₵${cleanCashGain.toLocaleString()} clean tithes, but Scrutiny hit ${nextScrutiny}% — Tithes frozen until Charity Outreach!`
      : `Collected GH₵${cleanCashGain.toLocaleString()} clean tithes (${mult}x Faith Bonus).`,
  };
}

export function runCharityOutreach(
  state: ChurchMinistryState,
  availableCleanCash: number
): { nextState: ChurchMinistryState; costClean: number; ok: boolean; message: string } {
  const costClean = Math.max(3500, Math.round(3500 + state.scrutinyMeter * 55));
  if (availableCleanCash < costClean) {
    return {
      nextState: state,
      costClean,
      ok: false,
      message: `Need GH₵${costClean.toLocaleString()} clean cash for Community Charity Outreach.`,
    };
  }
  const nextScrutiny = Math.max(0, state.scrutinyMeter - 55);
  const nextFaith = Math.min(100, state.faithScore + 18);
  return {
    nextState: {
      ...state,
      faithScore: nextFaith,
      scrutinyMeter: nextScrutiny,
      tithesFrozen: nextScrutiny >= 80,
      totalOutreachCount: state.totalOutreachCount + 1,
      lastUpdatedAt: Date.now(),
    },
    costClean,
    ok: true,
    message: `Charity Outreach cleared Scrutiny to ${nextScrutiny}% and boosted Faith to ${nextFaith}%.`,
  };
}
