export type RacketStage = 1 | 2 | 3;

export interface RivalRacket {
  id: string;
  parentDonId: string;
  parentDonName?: string;
  targetPlotId: string;
  targetPlotName?: string;
  stage: RacketStage;
  spawnedAt: number;
  lastEscalatedAt: number;
  suppressedByEnforcer: boolean;
}

export interface PlotRacketEffect {
  maxStage: 0 | RacketStage;
  yieldMult: number;
  decayMult: number;
  launderingBlocked: boolean;
  forcesSiegeAmbush: boolean;
  affectingRackets: RivalRacket[];
}

export const RIVAL_EVENT_MAX_OFFLINE = 4;
export const RACKET_STAGE_1_DURATION_MS = 45 * 60 * 1000; // 0-45m -> Stage 2
export const RACKET_STAGE_2_DURATION_MS = 90 * 60 * 1000; // +90m -> Stage 3
export const ENFORCER_SUPPRESSION_SLOWDOWN = 0.6; // 60% slower escalation
export const DIPLOMATIC_TRUCE_DURATION_MS = 2 * 3600 * 1000; // 2-hour freeze

export const RACKET_STAGE_META: Record<
  RacketStage,
  {
    label: string;
    colorHex: string;
    yieldPenaltyPct: number;
    decayMult: number;
    donDefBonusPct: number;
    summary: string;
  }
> = {
  1: {
    label: "Stage 1 · Scouted",
    colorHex: "#F5A623",
    yieldPenaltyPct: 10,
    decayMult: 1,
    donDefBonusPct: 5,
    summary: "-10% passive yield on adjacent Front Shops · +5% Area Don Def",
  },
  2: {
    label: "Stage 2 · Entrenched",
    colorHex: "#E74C3C",
    yieldPenaltyPct: 25,
    decayMult: 2,
    donDefBonusPct: 15,
    summary: "-25% yield, 2x shop decay (breaks 85% Pristine) · +15% Area Don Def",
  },
  3: {
    label: "Stage 3 · Siege Node",
    colorHex: "#DC2626",
    yieldPenaltyPct: 25,
    decayMult: 2,
    donDefBonusPct: 15,
    summary: "0% cash laundering on adjacent Fronts · Forces Tactical Arena Ambush on district Heists",
  },
};

/**
 * Computes effective Area Don Defense boosted by linked active Rival Rackets.
 * Stage 1 grants +5% Def, Stage 2 and Stage 3 grant +15% Def each.
 */
export function computeAreaDonDefense(baseDef: number, rackets: RivalRacket[], donId: string): number {
  const safeBase = Math.max(0, Number(baseDef || 0));
  if (!Array.isArray(rackets) || !donId) return Math.round(safeBase);
  const linked = rackets.filter((r) => r && r.parentDonId === donId);
  const bonus = linked.reduce((acc, r) => acc + (r.stage >= 2 ? 0.15 : 0.05), 0);
  return Math.round(safeBase * (1 + bonus));
}

/**
 * Normalizes a 0-indexed PlayerPlot.plotID (0..32) or string plot id ("plot_5") into
 * the canonical 1-indexed RivalRacket targetPlotId format ("plot_1".."plot_33").
 */
export function plotIndexToRacketPlotId(plotId: number | string | null | undefined): string {
  if (typeof plotId === "number" && Number.isFinite(plotId)) {
    const clamped = Math.max(0, Math.min(32, Math.floor(plotId)));
    return `plot_${clamped + 1}`;
  }
  const s = String(plotId ?? "").trim();
  if (!s) return "";
  if (/^\d+$/.test(s)) {
    const num = Math.max(0, Math.min(32, Number(s)));
    return `plot_${num + 1}`;
  }
  return s;
}

/**
 * Returns the plot numbers orthogonally adjacent on the 33-plot Obuasi street grid
 * (plus the target plot itself so rackets affect their anchor and immediate neighbors).
 */
export function getAdjacentPlotIds(plotId: string): string[] {
  const match = String(plotId || "").match(/(\d+)/);
  if (!match) return [String(plotId || "")].filter(Boolean);
  const num = Number(match[1]);
  const prefix = String(plotId).slice(0, match.index ?? 0);
  const out = new Set<string>([plotId]);
  if (num > 1) out.add(`${prefix}${num - 1}`);
  if (num < 33) out.add(`${prefix}${num + 1}`);
  return Array.from(out);
}

/**
 * Evaluates aggregate Rival Racket penalties affecting a specific player Front Shop plot.
 */
export function getPlotRacketEffects(
  plotId: string,
  rackets: RivalRacket[] | null | undefined,
  adjacentPlotIds?: string[]
): PlotRacketEffect {
  if (!Array.isArray(rackets) || rackets.length === 0 || !plotId) {
    return {
      maxStage: 0,
      yieldMult: 1,
      decayMult: 1,
      launderingBlocked: false,
      forcesSiegeAmbush: false,
      affectingRackets: [],
    };
  }
  const neighborSet = new Set(adjacentPlotIds && adjacentPlotIds.length > 0 ? adjacentPlotIds : getAdjacentPlotIds(plotId));
  neighborSet.add(plotId);

  const affectingRackets = rackets.filter((r) => r && neighborSet.has(r.targetPlotId));
  if (affectingRackets.length === 0) {
    return {
      maxStage: 0,
      yieldMult: 1,
      decayMult: 1,
      launderingBlocked: false,
      forcesSiegeAmbush: false,
      affectingRackets: [],
    };
  }

  let maxStage: RacketStage = 1;
  for (const r of affectingRackets) {
    if (r.stage > maxStage) maxStage = r.stage;
  }

  return {
    maxStage,
    yieldMult: maxStage >= 2 ? 0.75 : 0.9,
    decayMult: maxStage >= 2 ? 2 : 1,
    launderingBlocked: maxStage >= 3,
    forcesSiegeAmbush: maxStage >= 3,
    affectingRackets,
  };
}

/**
 * Checks whether any active Stage 3 Siege Node exists in the empire (or a specific plot set)
 * that would force a Tactical Arena Ambush before a district heist vault.
 */
export function hasActiveSiegeAmbush(rackets: RivalRacket[] | null | undefined, districtPlotIds?: string[]): boolean {
  if (!Array.isArray(rackets) || rackets.length === 0) return false;
  if (!districtPlotIds || districtPlotIds.length === 0) {
    return rackets.some((r) => r && r.stage >= 3);
  }
  const set = new Set(districtPlotIds);
  return rackets.some((r) => r && r.stage >= 3 && set.has(r.targetPlotId));
}

/**
 * Detects plots guarded by an assigned Enforcer crew member, slowing adjacent Racket growth by 60%.
 */
export function getEnforcerSuppressedPlotIds(player: any): Set<string> {
  const out = new Set<string>();
  const crewList = Array.isArray(player?.crew) ? player.crew : [];
  const enforcerIds = new Set(
    crewList
      .filter((c: any) => String(c?.arch || "").toLowerCase() === "enforcer" && c?.status !== "prison_nsawam" && c?.status !== "kia")
      .map((c: any) => String(c.id))
  );
  if (enforcerIds.size === 0) return out;

  const plots = Array.isArray(player?.player_plots) ? player.player_plots : [];
  const frontAssign = player?.front_assign || {};
  const plotManagers = player?.plot_hustle_managers || {};

  for (const pl of plots) {
    if (pl?.plotID === undefined || pl?.plotID === null || pl?.plotID === "") continue;
    const rawKey = String(pl.plotID);
    const pid = plotIndexToRacketPlotId(pl.plotID);
    if (!pid) continue;
    const assignedFrontCrew = pl?.frontID ? frontAssign[pl.frontID] : null;
    const mgrs = Array.isArray(plotManagers[rawKey])
      ? plotManagers[rawKey]
      : Array.isArray(plotManagers[pid])
      ? plotManagers[pid]
      : [];
    const hasEnforcer =
      (assignedFrontCrew && enforcerIds.has(String(assignedFrontCrew))) ||
      mgrs.some((cid: any) => enforcerIds.has(String(cid))) ||
      (pl?.garrisonEnforcerId && enforcerIds.has(String(pl.garrisonEnforcerId)));
    if (hasEnforcer) {
      for (const adj of getAdjacentPlotIds(pid)) out.add(adj);
    }
  }
  return out;
}

export function getEscalationIntervalMs(stage: RacketStage, suppressedByEnforcer: boolean): number {
  const base = stage === 1 ? RACKET_STAGE_1_DURATION_MS : RACKET_STAGE_2_DURATION_MS;
  // 60% slowdown => growth rate is 40% => duration is 2.5x longer
  return suppressedByEnforcer ? Math.round(base / (1 - ENFORCER_SUPPRESSION_SLOWDOWN)) : base;
}

/**
 * Spawns a Stage 1 Rival Racket linked to an uncontrolled Area Don on an unlocked plot.
 * Never deletes owned Front Shops and respects active Diplomatic Truces.
 */
export function spawnRivalRacket(opts: {
  rackets: RivalRacket[];
  parentDonId: string;
  parentDonName?: string;
  targetPlotId: string;
  targetPlotName?: string;
  nowMs: number;
  truceFreezeUntil?: number | null;
  suppressedByEnforcer?: boolean;
}): { spawned: boolean; rackets: RivalRacket[]; racket?: RivalRacket; reason?: string } {
  const list = Array.isArray(opts.rackets) ? opts.rackets.slice() : [];
  if (opts.truceFreezeUntil && opts.nowMs < opts.truceFreezeUntil) {
    return { spawned: false, rackets: list, reason: "Diplomatic Truce active" };
  }
  if (list.some((r) => r.targetPlotId === opts.targetPlotId)) {
    return { spawned: false, rackets: list, reason: "Plot already has an active racket" };
  }
  const racket: RivalRacket = {
    id: `racket_${opts.parentDonId}_${opts.targetPlotId}_${Math.floor(opts.nowMs / 1000)}`,
    parentDonId: opts.parentDonId,
    parentDonName: opts.parentDonName,
    targetPlotId: opts.targetPlotId,
    targetPlotName: opts.targetPlotName,
    stage: 1,
    spawnedAt: opts.nowMs,
    lastEscalatedAt: opts.nowMs,
    suppressedByEnforcer: Boolean(opts.suppressedByEnforcer),
  };
  list.push(racket);
  return { spawned: true, rackets: list, racket };
}

/**
 * Advances Rival Rackets over elapsed time.
 * Offline guardrail: caps total offline escalations to RIVAL_EVENT_MAX_OFFLINE (4)
 * and limits each individual racket to at most +1 stage while offline.
 */
export function stepRivalRackets(
  rackets: RivalRacket[],
  nowMs: number,
  opts?: {
    isOffline?: boolean;
    truceFreezeUntil?: number | null;
    enforcerPlotIds?: Set<string>;
  }
): { rackets: RivalRacket[]; escalatedCount: number } {
  if (!Array.isArray(rackets) || rackets.length === 0) {
    return { rackets: [], escalatedCount: 0 };
  }

  const truceActive = Boolean(opts?.truceFreezeUntil && nowMs < opts.truceFreezeUntil);
  let totalEscalations = 0;

  const next = rackets.map((r) => {
    const suppressed = opts?.enforcerPlotIds ? opts.enforcerPlotIds.has(r.targetPlotId) : Boolean(r.suppressedByEnforcer);
    if (truceActive || r.stage >= 3) {
      return { ...r, suppressedByEnforcer: suppressed };
    }

    let currentStage: RacketStage = r.stage;
    let lastEsc = Number(r.lastEscalatedAt || r.spawnedAt || nowMs);
    let stagesGained = 0;

    while (currentStage < 3) {
      if (opts?.isOffline) {
        if (stagesGained >= 1 || totalEscalations >= RIVAL_EVENT_MAX_OFFLINE) break;
      }
      const neededMs = getEscalationIntervalMs(currentStage, suppressed);
      if (nowMs - lastEsc >= neededMs) {
        currentStage = (currentStage + 1) as RacketStage;
        lastEsc = opts?.isOffline ? nowMs : lastEsc + neededMs;
        stagesGained += 1;
        totalEscalations += 1;
      } else {
        break;
      }
    }

    return {
      ...r,
      stage: currentStage,
      lastEscalatedAt: lastEsc,
      suppressedByEnforcer: suppressed,
    };
  });

  return { rackets: next, escalatedCount: totalEscalations };
}

/**
 * Clears a Rival Racket via skirmish ("Cut the Supply Line"), stripping the parent Area Don's bonus.
 */
export function clearRivalRacket(
  rackets: RivalRacket[],
  racketId: string
): { cleared: RivalRacket | null; rackets: RivalRacket[]; dirtyBounty: number; respectGain: number } {
  const list = Array.isArray(rackets) ? rackets : [];
  const target = list.find((r) => r.id === racketId) || null;
  if (!target) {
    return { cleared: null, rackets: list.slice(), dirtyBounty: 0, respectGain: 0 };
  }
  const dirtyBounty = target.stage === 3 ? 18_000 : target.stage === 2 ? 10_000 : 5_000;
  const respectGain = target.stage === 3 ? 25 : target.stage === 2 ? 14 : 8;
  return {
    cleared: target,
    rackets: list.filter((r) => r.id !== racketId),
    dirtyBounty,
    respectGain,
  };
}

/**
 * Computes Diplomatic Truce cost & 6-hour freeze window to halt Rival Racket expansion.
 */
export function computeDiplomaticTruceOffer(playerLevel: number, nowMs: number): {
  cleanCost: number;
  truceFreezeUntil: number;
  durationHours: number;
} {
  const lvl = Math.max(1, Math.floor(Number(playerLevel || 1)));
  return {
    cleanCost: 12_000 + lvl * 2_500,
    truceFreezeUntil: nowMs + DIPLOMATIC_TRUCE_DURATION_MS,
    durationHours: 6,
  };
}
