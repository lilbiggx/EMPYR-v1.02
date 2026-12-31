export type CrewArchetype = "enforcer" | "driver" | "hacker" | "infiltrator";
export interface SynergyBonusSet {
  attackPct: number;
  defensePct: number;
  heistPayoutPct: number;
  heistSpeedPct: number;
  heistOddsPct: number;
  heatReducePct: number;
  heistHeatReducePct: number;
  healSpeedPct: number;
}
export interface CrewSynergyDef {
  id: string;
  name: string;
  roles: CrewArchetype[];
  summary: string;
  tier: "pair" | "full";
  bonuses: Partial<SynergyBonusSet>;
}
export interface CrewSynergyEvaluation {
  roleCounts: Record<CrewArchetype, number>;
  fitCrewCount: number;
  active: CrewSynergyDef[];
  locked: Array<CrewSynergyDef & { missingRoles: CrewArchetype[] }>;
  nextUnlock: (CrewSynergyDef & { missingRoles: CrewArchetype[] }) | null;
  totals: SynergyBonusSet;
}
export const ARCHETYPE_LABELS: Record<CrewArchetype, string> = {enforcer: "Enforcer", driver: "Driver", hacker: "Hacker", infiltrator: "Infiltrator",};
const BONUS_CAPS: SynergyBonusSet = {attackPct: 0.35, defensePct: 0.35, heistPayoutPct: 0.3, heistSpeedPct: 0.2, heistOddsPct: 0.1, heatReducePct: 0.3, heistHeatReducePct: 0.25, healSpeedPct: 0.35,};
const BONUS_KEYS = Object.keys(BONUS_CAPS) as Array<keyof SynergyBonusSet>;
export const CREW_SYNERGY_DEFS: CrewSynergyDef[] = [
  {id: "blitz_extraction", name: "Blitz Extraction", roles: ["enforcer", "driver"], summary: "+10% Combat Attack · -12% Heist Escape Heat", tier: "pair", bonuses: { attackPct: 0.1, heistHeatReducePct: 0.12 },},
  {id: "ghost_wire", name: "Ghost Wire", roles: ["hacker", "infiltrator"], summary: "+12% Heist Payout · -15% Heat Gain", tier: "pair", bonuses: { heistPayoutPct: 0.12, heatReducePct: 0.15 },},
  {id: "iron_firewall", name: "Iron Firewall", roles: ["enforcer", "hacker"], summary: "+12% Compound Defense · +6% Heist Odds", tier: "pair", bonuses: { defensePct: 0.12, heistOddsPct: 0.06 },},
  {id: "shadow_getaway", name: "Shadow Getaway", roles: ["driver", "infiltrator"], summary: "+10% Heist Speed · +8% Attack & Defense", tier: "pair", bonuses: { heistSpeedPct: 0.1, attackPct: 0.08, defensePct: 0.08 },},
  {
    id: "full_syndicate",
    name: "Full Syndicate Stack",
    roles: ["enforcer", "driver", "hacker", "infiltrator"],
    summary: "+15% Attack & Defense · +15% Heist Payout · -15% Heat · +25% Clinic Recovery",
    tier: "full",
    bonuses: { attackPct: 0.15, defensePct: 0.15, heistPayoutPct: 0.15, heatReducePct: 0.15, healSpeedPct: 0.25 },
  },
];
function isFitForSynergy(c: any, nowSec: number): boolean {
  return Boolean(
    c && c.status !== "kidnapped" && !c.injury && !(c.injured_until && Number(c.injured_until) > nowSec) && !(c.merc && c.merc_until && nowSec >= Number(c.merc_until)) && c.assign !== "listed" && (c.morale ?? 85) >= 30
  );
}
export function evaluateCrewSynergies(
  crew: any[] | undefined | null,
  nowSec = Date.now() / 1000
): CrewSynergyEvaluation {
  const roleCounts: Record<CrewArchetype, number> = { enforcer: 0, driver: 0, hacker: 0, infiltrator: 0 };
  let fitCrewCount = 0;
  if (Array.isArray(crew)) {
    for (const c of crew) {
      if (!isFitForSynergy(c, nowSec)) continue;
      const arch = String(c.arch || "").toLowerCase() as CrewArchetype;
      if (arch in roleCounts) {roleCounts[arch] += 1; fitCrewCount += 1;}
    }
  }
  const active: CrewSynergyDef[] = [];
  const locked: Array<CrewSynergyDef & { missingRoles: CrewArchetype[] }> = [];
  const totals: SynergyBonusSet = {attackPct: 0, defensePct: 0, heistPayoutPct: 0, heistSpeedPct: 0, heistOddsPct: 0, heatReducePct: 0, heistHeatReducePct: 0, healSpeedPct: 0,};
  for (const def of CREW_SYNERGY_DEFS) {
    const missingRoles = def.roles.filter((r) => roleCounts[r] <= 0);
    if (missingRoles.length === 0) {active.push(def); for (const k of BONUS_KEYS) totals[k] += def.bonuses[k] || 0;} else {locked.push({ ...def, missingRoles });}
  }
  for (const k of BONUS_KEYS) {const v = totals[k]; totals[k] = Number.isFinite(v) && v > 0 ? Math.min(BONUS_CAPS[k], Math.round(v * 1000) / 1000) : 0;}
  locked.sort((a, b) => a.missingRoles.length - b.missingRoles.length || a.roles.length - b.roles.length);
  return { roleCounts, fitCrewCount, active, locked, nextUnlock: locked[0] || null, totals };
}
