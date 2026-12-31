import { calcCrewMaxHp, crewStat, loadoutPower, traitAtkMult, type CrewMember, type Player } from "../engine/gameEngine";
import { getDojoDrillDef, type DojoDrillId } from "../engine/tacticalCombatEngine";
import type { TacticalArenaModalPayload } from "../store/slices/combatSlice";

export const DOJO_MIN_FREE_CREW = 2;

export interface TacticalCrewCheckOptions {
  allowHeistId?: string | null;
}

function labelFromAssign(assign: string): string {
  if (assign === "defense") return "Defending";
  if (assign.startsWith("heist")) return "Heist";
  if (assign.startsWith("listed")) return "Market";
  if (assign.startsWith("build:")) return "Building";
  if (assign.startsWith("trafficking:")) return "Smuggling";
  if (assign.startsWith("project:")) return "Project";
  if (assign.startsWith("hustle:")) return "Hustle";
  if (assign.startsWith("front:")) return "Front";
  if (assign.startsWith("facility:")) return "Facility";
  return "Busy";
}

export function getCrewBusyReason(
  crew: CrewMember | null | undefined,
  player: Player | null | undefined,
  nowSec = Date.now() / 1000,
  options?: TacticalCrewCheckOptions
): string | null {
  if (!crew?.id || !player) return "Unavailable";
  if ((crew as any).status === "kia") return "KIA";
  if ((crew as any).status === "prison_nsawam") return "Prison";
  if (crew.status === "kidnapped") return "Kidnapped";
  if (crew.merc && typeof crew.merc_until === "number" && nowSec >= crew.merc_until) return "Expired";
  if (crew.injury || (typeof crew.injured_until === "number" && crew.injured_until > nowSec)) {
    return (crew as any).combat_recovery?.status === "LOCKUP" ? "Lockup" : "Clinic";
  }
  const allowHeistId = options?.allowHeistId ? String(options.allowHeistId) : null;
  if (crew.assign) {
    const assignStr = String(crew.assign);
    const isAllowedAmbushHeist =
      Boolean(allowHeistId) &&
      (assignStr === `heist:${allowHeistId}` || assignStr === "heist");
    if (!isAllowedAmbushHeist) {
      return labelFromAssign(assignStr);
    }
  }
  if (Object.values(player.front_assign || {}).includes(crew.id)) return "Front";
  if (Object.values(player.hustle_assign || {}).includes(crew.id)) return "Hustle";
  if (Object.values(player.hustle_managers || {}).some((ids) => Array.isArray(ids) && ids.includes(crew.id))) return "Hustle";
  if (Object.values(player.plot_hustle_managers || {}).some((ids) => Array.isArray(ids) && ids.includes(crew.id))) return "Hustle";
  if (Object.values(player.facility_assign || {}).some((ids) => Array.isArray(ids) && ids.includes(crew.id))) return "Facility";
  for (const h of player.heists || []) {
    if (allowHeistId && String((h as any)?.id || "") === allowHeistId) continue;
    if (Array.isArray((h as any)?.crew) && (h as any).crew.includes(crew.id)) return "Heist";
    if ((h as any)?.sel && typeof (h as any).sel === "object" && Object.values((h as any).sel).includes(crew.id)) return "Heist";
  }
  return null;
}

export function isCrewFreeForTacticalPvE(
  crew: CrewMember | null | undefined,
  player: Player | null | undefined,
  nowSec = Date.now() / 1000,
  options?: TacticalCrewCheckOptions
): boolean {
  return getCrewBusyReason(crew, player, nowSec, options) === null;
}

export function getFreeTacticalPvECrew(
  player: Player | null | undefined,
  nowSec = Date.now() / 1000,
  options?: TacticalCrewCheckOptions
): CrewMember[] {
  if (!player || !Array.isArray(player.crew)) return [];
  return player.crew.filter((c) => isCrewFreeForTacticalPvE(c, player, nowSec, options));
}

export function isCrewFreeForDojo(
  crew: CrewMember | null | undefined,
  player: Player | null | undefined,
  nowSec = Date.now() / 1000
): boolean {
  return isCrewFreeForTacticalPvE(crew, player, nowSec);
}

export function getFreeDojoCrew(player: Player | null | undefined, nowSec = Date.now() / 1000): CrewMember[] {
  return getFreeTacticalPvECrew(player, nowSec);
}

export function canStartDojoSpar(player: Player | null | undefined, nowSec = Date.now() / 1000): boolean {
  return getFreeDojoCrew(player, nowSec).length >= DOJO_MIN_FREE_CREW;
}

export function computeDojoCrewPower(crew: CrewMember, player: Player): number {
  const safeStat = (stat: "muscle" | "wheels" | "stealth" | "brains") => {
    try {
      return crewStat(crew, stat, player);
    } catch {
      return Number(crew?.stats?.[stat] || 5);
    }
  };
  const rawSum = safeStat("muscle") + safeStat("wheels") + safeStat("stealth") + safeStat("brains");
  const lvl = Number(crew?.lvl || 1);
  try {
    const gearPow = Number(loadoutPower(player, crew.loadout, crew)) || 0;
    const foundryBonus = 1 + (player?.workshop?.up?.foundry || (player?.workshop?.up as any)?.weapon_quality || 0) * 0.05;
    const commanderBonus = Number(player?.boss_perks?.commander || 0) * 4;
    const computed = Math.round((Math.round((rawSum + lvl * 2 + gearPow) * traitAtkMult(crew)) + commanderBonus) * foundryBonus);
    return Math.max(15, Number.isFinite(computed) ? computed : Math.round(rawSum + lvl * 4));
  } catch {
    return Math.max(15, Math.round(rawSum + lvl * 4));
  }
}

export function buildDojoArenaPayload(
  player: Player | null | undefined,
  playerCrewId: string,
  cpuCrewId: string,
  nowSec = Date.now() / 1000,
  drillId: DojoDrillId = "standard_spar"
): Omit<TacticalArenaModalPayload, "open"> | null {
  if (!player || !playerCrewId || !cpuCrewId || playerCrewId === cpuCrewId) return null;
  const freeCrew = getFreeDojoCrew(player, nowSec);
  if (freeCrew.length < DOJO_MIN_FREE_CREW) return null;
  const playerCrew = freeCrew.find((c) => c.id === playerCrewId);
  const cpuCrew = freeCrew.find((c) => c.id === cpuCrewId);
  if (!playerCrew || !cpuCrew) return null;
  const drill = getDojoDrillDef(drillId);
  const cpuPower = Math.max(15, Math.round(computeDojoCrewPower(cpuCrew, player) * drill.enemyPowerScale));
  return {
    kind: "dojo_spar",
    actionType: "dojo_spar",
    title: "Scrap Gym Dojo",
    enemyName: cpuCrew.name || "Sparring Partner",
    enemyBoss: cpuCrew.name || "Sparring Partner",
    enemyPower: cpuPower,
    enemyLook: cpuCrew.look || {},
    enemyGender: (cpuCrew.look?.gender || (cpuCrew as any).gender || "male") as "male" | "female",
    preselectedCrewId: playerCrew.id,
    opponentCrewId: cpuCrew.id,
    actionPayload: {
      playerCrewId: playerCrew.id,
      opponentCrewId: cpuCrew.id,
      drillId: drill.id,
    },
  };
}

export interface DojoOutcomeSummary {
  won: boolean;
  isDraw: boolean;
  isPlayerLoser: boolean;
  playerDied: false;
  cpuKilled: false;
  resultTitle: string;
  resultBadgeText: string;
  playerHpEnd: number;
  cpuHpEnd: number;
  playerHpReset: number;
  cpuHpReset: number;
  roundsPlayed: number;
}

export function resolveDojoOutcome(input: {
  playerHp: number;
  playerMaxHp: number;
  cpuHp: number;
  cpuMaxHp: number;
  roundsPlayed: number;
}): DojoOutcomeSummary {
  const pMax = Math.max(1, Math.round(Number(input.playerMaxHp) || 330));
  const cMax = Math.max(1, Math.round(Number(input.cpuMaxHp) || 330));
  const pHp = Math.max(0, Math.min(pMax, Math.round(Number(input.playerHp) || 0)));
  const cHp = Math.max(0, Math.min(cMax, Math.round(Number(input.cpuHp) || 0)));
  const roundsPlayed = Math.max(1, Math.round(Number(input.roundsPlayed) || 1));

  let won = false;
  let isDraw = false;
  let isPlayerLoser = false;
  let resultTitle = "Draw";
  let resultBadgeText = "DRAW";

  if (pHp <= 0 && cHp <= 0) {
    isDraw = true;
    resultTitle = "Double KO";
    resultBadgeText = "DRAW";
  } else if (pHp <= 0) {
    isPlayerLoser = true;
    resultTitle = "Defeat";
    resultBadgeText = "DEFEAT";
  } else if (cHp <= 0) {
    won = true;
    resultTitle = "KO";
    resultBadgeText = "KO";
  } else if (pHp > cHp) {
    won = true;
    resultTitle = "Victory";
    resultBadgeText = "VICTORY";
  } else if (cHp > pHp) {
    isPlayerLoser = true;
    resultTitle = "Defeat";
    resultBadgeText = "DEFEAT";
  } else {
    isDraw = true;
    resultTitle = "Draw";
    resultBadgeText = "DRAW";
  }

  return {
    won,
    isDraw,
    isPlayerLoser,
    playerDied: false,
    cpuKilled: false,
    resultTitle,
    resultBadgeText,
    playerHpEnd: pHp,
    cpuHpEnd: cHp,
    playerHpReset: pMax,
    cpuHpReset: cMax,
    roundsPlayed,
  };
}

export function getDojoMaxHp(crew: CrewMember | null | undefined): number {
  return calcCrewMaxHp(crew);
}
