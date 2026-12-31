export interface CyberFraudState {
  vpnHealth: number; // 0..100
  traceLevel: number; // 0..100
  activeOperatorSlot: number; // 0..2 rotation
  opsCompleted: number;
  lastUpdatedAt: number;
}

export function createInitialCyberFraud(): CyberFraudState {
  return {
    vpnHealth: 92,
    traceLevel: 12,
    activeOperatorSlot: 0,
    opsCompleted: 0,
    lastUpdatedAt: Date.now(),
  };
}

export function runCyberPayloadOp(
  state: CyberFraudState,
  baseDirtyReward = 9500
): {
  nextState: CyberFraudState;
  dirtyCashGain: number;
  globalHeatSpike: number;
  vpnWarning: boolean;
  message: string;
} {
  const lowVpn = state.vpnHealth < 25;
  const nextVpn = Math.max(0, state.vpnHealth - 18);
  const nextTrace = Math.min(100, state.traceLevel + (lowVpn ? 24 : 9));
  const globalHeatSpike = lowVpn ? 14 : nextTrace >= 75 ? 8 : 2;
  const efficiency = lowVpn ? 0.72 : 1 + (state.vpnHealth / 100) * 0.35;
  const dirtyCashGain = Math.round(baseDirtyReward * efficiency);

  return {
    nextState: {
      ...state,
      vpnHealth: nextVpn,
      traceLevel: nextTrace,
      opsCompleted: state.opsCompleted + 1,
      lastUpdatedAt: Date.now(),
    },
    dirtyCashGain,
    globalHeatSpike,
    vpnWarning: nextVpn < 25,
    message: lowVpn
      ? `BURNER VPN EXPOSED (<25%)! Siphoned GH₵${dirtyCashGain.toLocaleString()} dirty, +${globalHeatSpike} Police Heat!`
      : `Payload routed cleanly: +GH₵${dirtyCashGain.toLocaleString()} dirty (VPN ${nextVpn}%, Trace ${nextTrace}%).`,
  };
}

export function refreshBurnerVpn(
  state: CyberFraudState,
  availableDirtyCash: number
): { nextState: CyberFraudState; costDirty: number; ok: boolean; message: string } {
  const costDirty = 4800;
  if (availableDirtyCash < costDirty) {
    return { nextState: state, costDirty, ok: false, message: `Need GH₵${costDirty.toLocaleString()} dirty cash for fresh Burner VPN uplinks.` };
  }
  const nextSlot = (state.activeOperatorSlot + 1) % 3;
  return {
    nextState: {
      ...state,
      vpnHealth: 100,
      traceLevel: Math.max(0, state.traceLevel - 45),
      activeOperatorSlot: nextSlot,
      lastUpdatedAt: Date.now(),
    },
    costDirty,
    ok: true,
    message: `Rotated to Operator Node #${nextSlot + 1} with 100% Burner VPN integrity.`,
  };
}
