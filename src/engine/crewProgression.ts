export type CrewArchKey = "enforcer" | "driver" | "hacker" | "infiltrator";

export interface CrewPerkNode {
  id: string;
  arch: CrewArchKey;
  tier: 1 | 2 | 3;
  reqLvl: number;
  name: string;
  summary: string;
  statBonuses: Partial<Record<"muscle" | "wheels" | "brains" | "stealth", number>>;
  atkPct: number;
  defPct: number;
  heistOddsPct: number;
  heatMult: number;
  hpBonus: number;
}

export interface CrewPerkTotals {
  unlockedPerks: CrewPerkNode[];
  statBonuses: Record<"muscle" | "wheels" | "brains" | "stealth", number>;
  atkMult: number;
  defMult: number;
  heistOddsPct: number;
  heatMult: number;
  hpBonus: number;
  availablePicks: number;
  nextUnlockLvl: number | null;
}

const TIER_LEVELS: Record<1 | 2 | 3, number> = {
  1: 2,
  2: 5,
  3: 9,
};

export const CREW_PERK_TREE: Record<CrewArchKey, CrewPerkNode[]> = {
  enforcer: [
    { id: "enf_t1_brawler", arch: "enforcer", tier: 1, reqLvl: 2, name: "Heavy Knuckles", summary: "+3 Muscle, +8% combat ATK", statBonuses: { muscle: 3 }, atkPct: 0.08, defPct: 0, heistOddsPct: 0, heatMult: 1, hpBonus: 0 },
    { id: "enf_t1_bulwark", arch: "enforcer", tier: 1, reqLvl: 2, name: "Compound Guard", summary: "+2 Muscle, +10% DEF, +15 Max HP", statBonuses: { muscle: 2 }, atkPct: 0, defPct: 0.10, heistOddsPct: 0, heatMult: 1, hpBonus: 15 },
    { id: "enf_t2_breacher", arch: "enforcer", tier: 2, reqLvl: 5, name: "Vault Breacher", summary: "+4 Muscle, +4% Heist Odds, +8% ATK", statBonuses: { muscle: 4 }, atkPct: 0.08, defPct: 0, heistOddsPct: 4, heatMult: 1, hpBonus: 0 },
    { id: "enf_t2_enforcer", arch: "enforcer", tier: 2, reqLvl: 5, name: "Street Suppressor", summary: "+3 Muscle, +12% DEF, -8% Heist Heat", statBonuses: { muscle: 3 }, atkPct: 0, defPct: 0.12, heistOddsPct: 0, heatMult: 0.92, hpBonus: 20 },
    { id: "enf_t3_warlord", arch: "enforcer", tier: 3, reqLvl: 9, name: "Obuasi Warlord", summary: "+6 Muscle, +15% ATK, +30 Max HP", statBonuses: { muscle: 6 }, atkPct: 0.15, defPct: 0.06, heistOddsPct: 3, heatMult: 1, hpBonus: 30 },
    { id: "enf_t3_juggernaut", arch: "enforcer", tier: 3, reqLvl: 9, name: "Iron Juggernaut", summary: "+5 Muscle, +18% DEF, +45 Max HP", statBonuses: { muscle: 5 }, atkPct: 0.05, defPct: 0.18, heistOddsPct: 0, heatMult: 0.95, hpBonus: 45 },
  ],
  driver: [
    { id: "drv_t1_apex", arch: "driver", tier: 1, reqLvl: 2, name: "Apex Line", summary: "+3 Wheels, +3% Heist Odds", statBonuses: { wheels: 3 }, atkPct: 0.04, defPct: 0, heistOddsPct: 3, heatMult: 1, hpBonus: 0 },
    { id: "drv_t1_evasion", arch: "driver", tier: 1, reqLvl: 2, name: "Alley Drift", summary: "+2 Wheels, -10% Heist Heat, +8% DEF", statBonuses: { wheels: 2 }, atkPct: 0, defPct: 0.08, heistOddsPct: 0, heatMult: 0.90, hpBonus: 10 },
    { id: "drv_t2_convoy", arch: "driver", tier: 2, reqLvl: 5, name: "Armored Escort", summary: "+4 Wheels, +10% ATK, +15 Max HP", statBonuses: { wheels: 4 }, atkPct: 0.10, defPct: 0.05, heistOddsPct: 2, heatMult: 1, hpBonus: 15 },
    { id: "drv_t2_ghostplates", arch: "driver", tier: 2, reqLvl: 5, name: "Cold Plates", summary: "+3 Wheels, -12% Heist Heat, +4% Odds", statBonuses: { wheels: 3 }, atkPct: 0, defPct: 0.06, heistOddsPct: 4, heatMult: 0.88, hpBonus: 0 },
    { id: "drv_t3_wheelman", arch: "driver", tier: 3, reqLvl: 9, name: "Kingpin Wheelman", summary: "+6 Wheels, +6% Heist Odds, -10% Heat", statBonuses: { wheels: 6 }, atkPct: 0.08, defPct: 0.08, heistOddsPct: 6, heatMult: 0.90, hpBonus: 20 },
    { id: "drv_t3_interceptor", arch: "driver", tier: 3, reqLvl: 9, name: "Highway Interceptor", summary: "+5 Wheels, +14% ATK, +12% DEF", statBonuses: { wheels: 5 }, atkPct: 0.14, defPct: 0.12, heistOddsPct: 2, heatMult: 0.95, hpBonus: 25 },
  ],
  hacker: [
    { id: "hck_t1_spoof", arch: "hacker", tier: 1, reqLvl: 2, name: "Signal Spoofer", summary: "+3 Brains, -8% Heist Heat", statBonuses: { brains: 3 }, atkPct: 0.03, defPct: 0, heistOddsPct: 2, heatMult: 0.92, hpBonus: 0 },
    { id: "hck_t1_overclock", arch: "hacker", tier: 1, reqLvl: 2, name: "Killchain Script", summary: "+2 Brains, +8% ATK, +2% Heist Odds", statBonuses: { brains: 2 }, atkPct: 0.08, defPct: 0, heistOddsPct: 2, heatMult: 1, hpBonus: 0 },
    { id: "hck_t2_firewall", arch: "hacker", tier: 2, reqLvl: 5, name: "CCTV Blackout", summary: "+4 Brains, -14% Heist Heat, +3% Odds", statBonuses: { brains: 4 }, atkPct: 0, defPct: 0.08, heistOddsPct: 3, heatMult: 0.86, hpBonus: 10 },
    { id: "hck_t2_tactical", arch: "hacker", tier: 2, reqLvl: 5, name: "Tactical Uplink", summary: "+3 Brains, +10% ATK, +10% DEF", statBonuses: { brains: 3 }, atkPct: 0.10, defPct: 0.10, heistOddsPct: 2, heatMult: 1, hpBonus: 15 },
    { id: "hck_t3_zeroday", arch: "hacker", tier: 3, reqLvl: 9, name: "Zero-Day Sovereign", summary: "+6 Brains, +6% Heist Odds, +10% ATK", statBonuses: { brains: 6 }, atkPct: 0.10, defPct: 0.06, heistOddsPct: 6, heatMult: 0.90, hpBonus: 20 },
    { id: "hck_t3_ghostnet", arch: "hacker", tier: 3, reqLvl: 9, name: "Blackout Phantom", summary: "+5 Brains, -18% Heist Heat, +14% DEF", statBonuses: { brains: 5 }, atkPct: 0.05, defPct: 0.14, heistOddsPct: 4, heatMult: 0.82, hpBonus: 20 },
  ],
  infiltrator: [
    { id: "inf_t1_shadow", arch: "infiltrator", tier: 1, reqLvl: 2, name: "Shadow Step", summary: "+3 Stealth, -10% Heist Heat", statBonuses: { stealth: 3 }, atkPct: 0.04, defPct: 0, heistOddsPct: 2, heatMult: 0.90, hpBonus: 0 },
    { id: "inf_t1_ambush", arch: "infiltrator", tier: 1, reqLvl: 2, name: "Silent Blade", summary: "+2 Stealth, +10% ATK", statBonuses: { stealth: 2 }, atkPct: 0.10, defPct: 0, heistOddsPct: 2, heatMult: 1, hpBonus: 0 },
    { id: "inf_t2_lockpick", arch: "infiltrator", tier: 2, reqLvl: 5, name: "Master Tumbler", summary: "+4 Stealth, +5% Heist Odds", statBonuses: { stealth: 4 }, atkPct: 0.05, defPct: 0.05, heistOddsPct: 5, heatMult: 0.94, hpBonus: 10 },
    { id: "inf_t2_counter", arch: "infiltrator", tier: 2, reqLvl: 5, name: "Cordon Counter", summary: "+3 Stealth, +12% DEF, +8% ATK", statBonuses: { stealth: 3 }, atkPct: 0.08, defPct: 0.12, heistOddsPct: 0, heatMult: 0.92, hpBonus: 15 },
    { id: "inf_t3_wraith", arch: "infiltrator", tier: 3, reqLvl: 9, name: "Night Wraith", summary: "+6 Stealth, -16% Heist Heat, +5% Odds", statBonuses: { stealth: 6 }, atkPct: 0.08, defPct: 0.10, heistOddsPct: 5, heatMult: 0.84, hpBonus: 20 },
    { id: "inf_t3_assassin", arch: "infiltrator", tier: 3, reqLvl: 9, name: "Bukom Executioner", summary: "+5 Stealth, +18% ATK, +3% Heist Odds", statBonuses: { stealth: 5 }, atkPct: 0.18, defPct: 0.06, heistOddsPct: 3, heatMult: 0.95, hpBonus: 25 },
  ],
};

export function normalizeCrewArch(arch: unknown): CrewArchKey {
  const s = String(arch || "enforcer").toLowerCase();
  if (s === "driver" || s === "hacker" || s === "infiltrator" || s === "enforcer") return s;
  return "enforcer";
}

export function getCrewSkillTree(arch: unknown): CrewPerkNode[] {
  return CREW_PERK_TREE[normalizeCrewArch(arch)];
}

export function getCrewPerkTotals(c: any): CrewPerkTotals {
  const arch = normalizeCrewArch(c?.arch);
  const tree = CREW_PERK_TREE[arch];
  const lvl = Math.max(1, Math.floor(Number(c?.lvl || 1)));
  const selectedIds = Array.isArray(c?.perks) ? c.perks.map((x: unknown) => String(x)) : [];

  const unlockedByTier = new Map<number, CrewPerkNode>();
  for (const pid of selectedIds) {
    const node = tree.find((n) => n.id === pid);
    if (node && lvl >= node.reqLvl && !unlockedByTier.has(node.tier)) {
      unlockedByTier.set(node.tier, node);
    }
  }

  const unlockedPerks = Array.from(unlockedByTier.values());
  const statBonuses = { muscle: 0, wheels: 0, brains: 0, stealth: 0 };
  let atkPct = 0;
  let defPct = 0;
  let heistOddsPct = 0;
  let heatMult = 1;
  let hpBonus = 0;

  for (const perk of unlockedPerks) {
    statBonuses.muscle += Number(perk.statBonuses.muscle || 0);
    statBonuses.wheels += Number(perk.statBonuses.wheels || 0);
    statBonuses.brains += Number(perk.statBonuses.brains || 0);
    statBonuses.stealth += Number(perk.statBonuses.stealth || 0);
    atkPct += perk.atkPct;
    defPct += perk.defPct;
    heistOddsPct += perk.heistOddsPct;
    heatMult *= perk.heatMult;
    hpBonus += perk.hpBonus;
  }

  const eligibleTiers = ([1, 2, 3] as const).filter((t) => lvl >= TIER_LEVELS[t]);
  const availablePicks = eligibleTiers.filter((t) => !unlockedByTier.has(t)).length;
  const nextLockedTier = ([1, 2, 3] as const).find((t) => lvl < TIER_LEVELS[t]);

  return {
    unlockedPerks,
    statBonuses,
    atkMult: Math.max(1, Math.min(2, 1 + atkPct)),
    defMult: Math.max(1, Math.min(2, 1 + defPct)),
    heistOddsPct: Math.max(0, Math.min(25, heistOddsPct)),
    heatMult: Math.max(0.65, Math.min(1, heatMult)),
    hpBonus: Math.max(0, hpBonus),
    availablePicks,
    nextUnlockLvl: nextLockedTier ? TIER_LEVELS[nextLockedTier] : null,
  };
}

export function selectCrewPerkNode(c: any, perkId: string): { perk: CrewPerkNode; totals: CrewPerkTotals } {
  const arch = normalizeCrewArch(c?.arch);
  const tree = CREW_PERK_TREE[arch];
  const node = tree.find((n) => n.id === perkId);
  if (!node) throw new Error("Specialization perk does not match this crew archetype");
  const lvl = Math.max(1, Math.floor(Number(c?.lvl || 1)));
  if (lvl < node.reqLvl) throw new Error(`Requires Crew Level ${node.reqLvl} to unlock ${node.name}`);

  const currentIds: string[] = Array.isArray(c?.perks) ? c.perks.map((x: unknown) => String(x)) : [];
  const filtered = currentIds.filter((pid) => {
    const existing = tree.find((n) => n.id === pid);
    return existing && existing.tier !== node.tier;
  });
  filtered.push(node.id);
  c.perks = filtered;
  return { perk: node, totals: getCrewPerkTotals(c) };
}
