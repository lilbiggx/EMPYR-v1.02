export type CombatStatusId = "bleed" | "stun";

export type DojoDrillId = "standard_spar" | "guard_drill" | "counter_drill" | "endurance_drill";

export interface DojoDrillDef {
  id: DojoDrillId;
  label: string;
  desc: string;
  enemyPowerScale: number;
  playerGuardBonus: number;
  counterReflectMult: number;
  xpAwarded: 0;
  lethal: false;
}

export type ActiveStatusMap = Partial<Record<CombatStatusId, number>>;

const BASE_GUARD_MITIGATION = 0.45;

export const DOJO_DRILLS: Record<DojoDrillId, DojoDrillDef> = {
  standard_spar: {
    id: "standard_spar",
    label: "Full Spar",
    desc: "Balanced Bukom sparring session (0 XP, Full HP restored)",
    enemyPowerScale: 1.0,
    playerGuardBonus: 0,
    counterReflectMult: 0,
    xpAwarded: 0,
    lethal: false,
  },
  guard_drill: {
    id: "guard_drill",
    label: "Shell Guard",
    desc: "+18% guard mitigation for defense timing practice (0 XP)",
    enemyPowerScale: 1.05,
    playerGuardBonus: 0.18,
    counterReflectMult: 0.1,
    xpAwarded: 0,
    lethal: false,
  },
  counter_drill: {
    id: "counter_drill",
    label: "Counter Kata",
    desc: "Reflects 25% chip damage on blocked swings (0 XP)",
    enemyPowerScale: 1.0,
    playerGuardBonus: 0.08,
    counterReflectMult: 0.25,
    xpAwarded: 0,
    lethal: false,
  },
  endurance_drill: {
    id: "endurance_drill",
    label: "Heavy Conditioning",
    desc: "Spar against +22% tougher target intensity (0 XP)",
    enemyPowerScale: 1.22,
    playerGuardBonus: 0.05,
    counterReflectMult: 0,
    xpAwarded: 0,
    lethal: false,
  },
};

export function getDojoDrillDef(drillId: unknown): DojoDrillDef {
  const key = String(drillId || "standard_spar") as DojoDrillId;
  return DOJO_DRILLS[key] || DOJO_DRILLS.standard_spar;
}

export function stepRoundStatusMap(
  statuses: ActiveStatusMap,
  maxHp: number
): { next: ActiveStatusMap; bleedDamage: number; isStunned: boolean } {
  const next: ActiveStatusMap = {};
  const bleedTurns = Number(statuses.bleed || 0);
  const stunTurns = Number(statuses.stun || 0);
  const bleedDamage = bleedTurns > 0 ? Math.max(2, Math.round(Math.max(1, maxHp) * 0.04)) : 0;
  const isStunned = stunTurns > 0;
  (["bleed", "stun"] as CombatStatusId[]).forEach((id) => {
    const cur = Math.max(0, Math.floor(Number(statuses[id] || 0)));
    if (cur > 1) next[id] = cur - 1;
  });
  return { next, bleedDamage, isStunned };
}

export function resolvePlayerExchange(params: {
  baseDamage: number;
  playerStatuses: ActiveStatusMap;
  enemyStatuses: ActiveStatusMap;
}): {
  damage: number;
  nextPlayerStatuses: ActiveStatusMap;
  nextEnemyStatuses: ActiveStatusMap;
} {
  const damage = Math.max(1, Math.round(Math.max(0, Number(params.baseDamage) || 0)));
  return {
    damage,
    nextPlayerStatuses: { ...params.playerStatuses },
    nextEnemyStatuses: { ...params.enemyStatuses },
  };
}

export function resolveEnemyExchange(params: {
  baseDamage: number;
  isBlocking: boolean;
  isDojo: boolean;
  drillId?: DojoDrillId;
  playerStatuses: ActiveStatusMap;
  enemyStatuses: ActiveStatusMap;
}): {
  damageToPlayer: number;
  reflectedDamage: number;
  blocked: boolean;
} {
  if ((params.enemyStatuses.stun || 0) > 0) {
    return { damageToPlayer: 0, reflectedDamage: 0, blocked: true };
  }
  const drill = params.isDojo ? getDojoDrillDef(params.drillId) : null;
  const raw = Math.max(1, Math.round(Math.max(0, Number(params.baseDamage) || 0)));
  if (!params.isBlocking) {
    return { damageToPlayer: raw, reflectedDamage: 0, blocked: false };
  }
  const mitigation = Math.min(0.85, BASE_GUARD_MITIGATION + (drill?.playerGuardBonus || 0));
  const damageToPlayer = Math.max(1, Math.round(raw * (1 - mitigation)));
  const reflectRate = drill ? drill.counterReflectMult : 0;
  const reflectedDamage = reflectRate > 0 ? Math.max(1, Math.round(raw * reflectRate)) : 0;
  return { damageToPlayer, reflectedDamage, blocked: true };
}
