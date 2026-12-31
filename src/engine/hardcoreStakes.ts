export type DifficultyMode = "standard" | "hardcore";
export type CrewStatus = "active" | "clinic" | "prison_nsawam" | "kia";

export interface HardcoreCrewMeta {
  status: CrewStatus;
  prisonReleaseAt: number | null;
  bailCostClean: number;
  informantRiskPct: number;
  fallenNote?: string;
}

export interface FallenCrewEntry {
  id: string;
  name: string;
  arch: string;
  lvl: number;
  cause: string;
  fallenAt: number;
  fallenNote: string;
  gearRecovered: boolean;
}

export const HARDCORE_HEIST_PAYOUT_BONUS = 0.25; // +25% Heist Payouts
export const HARDCORE_LEGACY_POINTS_BONUS = 0.35; // +35% Legacy Points
export const NSAWAM_PRISON_DURATION_SEC = 24 * 3600; // 24-hour sentence
export const INFORMANT_ROLL_CHANCE = 0.3; // 30% informant roll on abandon/wait out
export const INFORMANT_HEAT_FLOOR_STEP = 15; // +15 permanent heat floor until Blackmail clears
export const INFORMANT_HEAT_FLOOR_MAX = 60;
export const VENGEANCE_DURATION_SEC = 24 * 3600; // 24-hour Vengeance buff
export const VENGEANCE_ATK_BONUS = 0.15; // +15% Attack for surviving crew

export function isHardcoreMode(player: any): boolean {
  return player?.difficulty === "hardcore";
}

export function computeHardcoreHeistMult(player: any): number {
  return isHardcoreMode(player) ? 1 + HARDCORE_HEIST_PAYOUT_BONUS : 1;
}

export function computeHardcoreLegacyMult(player: any): number {
  return isHardcoreMode(player) ? 1 + HARDCORE_LEGACY_POINTS_BONUS : 1;
}

export function computeVengeanceAttackMult(player: any, nowSec: number): number {
  const until = Number(player?.vengeanceUntil || 0);
  return until > nowSec ? 1 + VENGEANCE_ATK_BONUS : 1;
}

export function getInformantHeatFloor(player: any): number {
  return Math.max(0, Math.min(INFORMANT_HEAT_FLOOR_MAX, Math.round(Number(player?.informantHeatFloor || 0))));
}

/**
 * Big Man Bail cost in Clean Bank Cash scaled by helper level/tier.
 */
export function computeNsawamBailCost(crewMember: any): number {
  const lvl = Math.max(1, Math.floor(Number(crewMember?.lvl || 1)));
  const rarityMult =
    crewMember?.rarity === "legendary"
      ? 2.2
      : crewMember?.rarity === "epic"
      ? 1.65
      : crewMember?.rarity === "rare"
      ? 1.3
      : 1.0;
  return Math.round((8_000 + lvl * 2_400) * rarityMult);
}

export function getImprisonedCrew(player: any): any[] {
  const crew = Array.isArray(player?.crew) ? player.crew : [];
  return crew.filter((c: any) => c?.status === "prison_nsawam");
}

/**
 * Arrests the lead eligible helper into Nsawam Maximum Security Prison for 24h (Hardcore Mode).
 * Pauses payroll and unassigns the helper from active front/hustle slots.
 */
export function arrestCrewToNsawam(
  player: any,
  nowSec: number,
  reason: string,
  preferredCrewId?: string
): { arrestedCrew: any | null; bailCostClean: number } {
  if (!isHardcoreMode(player)) return { arrestedCrew: null, bailCostClean: 0 };
  const crew = Array.isArray(player?.crew) ? player.crew : [];
  const eligible = crew.filter(
    (c: any) => c && c.status !== "prison_nsawam" && c.status !== "kia" && !c.injury
  );
  if (eligible.length === 0) return { arrestedCrew: null, bailCostClean: 0 };

  const chosen =
    (preferredCrewId && eligible.find((c: any) => c.id === preferredCrewId)) ||
    eligible.find((c: any) => String(c.arch || "").toLowerCase() === "driver") ||
    eligible[0];

  const bailCostClean = computeNsawamBailCost(chosen);
  chosen.status = "prison_nsawam";
  chosen.prisonReleaseAt = nowSec + NSAWAM_PRISON_DURATION_SEC;
  chosen.bailCostClean = bailCostClean;
  chosen.informantRiskPct = INFORMANT_ROLL_CHANCE;
  chosen.payrollPaused = true;
  chosen.prisonReason = reason;
  chosen.assign = null;

  return { arrestedCrew: chosen, bailCostClean };
}

/**
 * Exit 1: Big Man Bail — pays Clean Bank Cash for instant release from Nsawam Prison.
 */
export function bailCrewFromNsawam(
  player: any,
  crewId: string
): { ok: boolean; error?: string; costClean: number; crewName?: string } {
  const crew = Array.isArray(player?.crew) ? player.crew : [];
  const target = crew.find((c: any) => c.id === crewId && c.status === "prison_nsawam");
  if (!target) return { ok: false, error: "Helper is not in Nsawam Prison", costClean: 0 };

  const costClean = Math.max(1_000, Number(target.bailCostClean || computeNsawamBailCost(target)));
  const cleanBal = BigInt(player?.clean || 0);
  if (cleanBal < BigInt(costClean)) {
    return { ok: false, error: `Need GH₵${costClean.toLocaleString()} Clean Bank Cash for Big Man Bail`, costClean };
  }

  player.clean = (cleanBal - BigInt(costClean)).toString();
  target.status = "active";
  target.prisonReleaseAt = null;
  target.bailCostClean = 0;
  target.payrollPaused = false;
  delete target.prisonReason;
  return { ok: true, costClean, crewName: target.name };
}

/**
 * Exit 2: Nsawam Prison Convoy Breakout — frees prisoner at 0 cash cost after a 5-node extraction run.
 */
export function releaseCrewViaBreakout(
  player: any,
  crewId: string
): { ok: boolean; crewName?: string } {
  const crew = Array.isArray(player?.crew) ? player.crew : [];
  const target = crew.find((c: any) => c.id === crewId && c.status === "prison_nsawam");
  if (!target) return { ok: false };
  target.status = "active";
  target.prisonReleaseAt = null;
  target.bailCostClean = 0;
  target.payrollPaused = false;
  delete target.prisonReason;
  return { ok: true, crewName: target.name };
}

/**
 * Exit 3: Abandon / Wait Out sentence — free release, but triggers a 30% Informant Roll
 * adding +15 permanent informantHeatFloor until cleared via Blackmail counter-op.
 */
export function abandonPrisonerAndRollInformant(
  player: any,
  crewId: string,
  rng: () => number = Math.random
): { ok: boolean; snitched: boolean; newHeatFloor: number; crewName?: string } {
  const crew = Array.isArray(player?.crew) ? player.crew : [];
  const target = crew.find((c: any) => c.id === crewId && c.status === "prison_nsawam");
  if (!target) {
    return { ok: false, snitched: false, newHeatFloor: getInformantHeatFloor(player) };
  }

  const risk = Number(target.informantRiskPct ?? INFORMANT_ROLL_CHANCE);
  const snitched = rng() < risk;
  target.status = "active";
  target.prisonReleaseAt = null;
  target.bailCostClean = 0;
  target.payrollPaused = false;
  delete target.prisonReason;

  if (snitched) {
    const nextFloor = Math.min(INFORMANT_HEAT_FLOOR_MAX, getInformantHeatFloor(player) + INFORMANT_HEAT_FLOOR_STEP);
    player.informantHeatFloor = nextFloor;
    player.heat = Math.max(Number(player.heat || 0), nextFloor);
    return { ok: true, snitched: true, newHeatFloor: nextFloor, crewName: target.name };
  }
  return { ok: true, snitched: false, newHeatFloor: getInformantHeatFloor(player), crewName: target.name };
}

/**
 * Blackmail counter-op clears permanent Informant Heat Floor back to 0.
 */
export function clearInformantHeatFloor(player: any): { clearedAmount: number } {
  const prev = getInformantHeatFloor(player);
  player.informantHeatFloor = 0;
  return { clearedAmount: prev };
}

/**
 * Hardcore Permanent KIA resolution (Loser-only triage).
 * - Winning or drawing NEVER causes KIA or arrest.
 * - Only lethal encounters (Area Don Stronghold or Act 4-5 Story Bosses) on loss can cause KIA.
 * - Gear returns to Locker ONLY if surviving squad extracts.
 * - Fallen helper is engraved onto the 3D Mansion Memorial Wall & triggers 24h Vengeance (+15% Atk).
 */
export function resolveHardcoreLethalOutcome(
  player: any,
  opts: {
    didWinOrDraw: boolean;
    isLethalEncounter: boolean;
    fallenCrewId?: string;
    squadExtracted: boolean;
    cause: string;
    nowSec: number;
  }
): { kiaTriggered: boolean; fallenEntry: FallenCrewEntry | null; recoveredGearUids: string[]; vengeanceUntil: number | null } {
  if (opts.didWinOrDraw || !isHardcoreMode(player) || !opts.isLethalEncounter) {
    return { kiaTriggered: false, fallenEntry: null, recoveredGearUids: [], vengeanceUntil: player?.vengeanceUntil || null };
  }

  const crew = Array.isArray(player?.crew) ? player.crew : [];
  const victimIdx = opts.fallenCrewId
    ? crew.findIndex((c: any) => c.id === opts.fallenCrewId && c.status !== "prison_nsawam")
    : crew.findIndex((c: any) => c.status !== "prison_nsawam");
  if (victimIdx < 0) {
    return { kiaTriggered: false, fallenEntry: null, recoveredGearUids: [], vengeanceUntil: player?.vengeanceUntil || null };
  }

  const victim = crew[victimIdx];
  const equippedUids = Object.values(victim?.loadout || {}).filter(Boolean).map(String);
  const recoveredGearUids: string[] = [];

  if (!opts.squadExtracted && equippedUids.length > 0 && Array.isArray(player.gear)) {
    const lostSet = new Set(equippedUids);
    player.gear = player.gear.filter((g: any) => !lostSet.has(String(g?.uid || "")));
  } else {
    recoveredGearUids.push(...equippedUids);
  }

  // Permanently remove helper from roster
  player.crew = crew.filter((_: any, i: number) => i !== victimIdx);

  const entry: FallenCrewEntry = {
    id: String(victim.id),
    name: String(victim.name || "Syndicate Soldier"),
    arch: String(victim.arch || "enforcer"),
    lvl: Math.max(1, Number(victim.lvl || 1)),
    cause: opts.cause,
    fallenAt: opts.nowSec,
    fallenNote: `Fell fighting ${opts.cause} · ${opts.squadExtracted ? "Gear recovered to Locker" : "Lost behind enemy lines"}`,
    gearRecovered: Boolean(opts.squadExtracted),
  };

  if (!Array.isArray(player.fallenCrewWall)) player.fallenCrewWall = [];
  player.fallenCrewWall = [entry, ...player.fallenCrewWall].slice(0, 40);
  player.vengeanceUntil = opts.nowSec + VENGEANCE_DURATION_SEC;

  return {
    kiaTriggered: true,
    fallenEntry: entry,
    recoveredGearUids,
    vengeanceUntil: player.vengeanceUntil,
  };
}
