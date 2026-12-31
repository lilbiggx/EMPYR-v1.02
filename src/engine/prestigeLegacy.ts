export interface LegacyPerkDef {
  id: string;
  name: string;
  category: "economy" | "combat" | "stealth" | "empire";
  maxRank: number;
  baseCost: number;
  costStep: number;
  summary: string;
  perRankLabel: (rank: number) => string;
}

export const PRESTIGE_LEGACY_PERKS: LegacyPerkDef[] = [
  {
    id: "gold_bloodline",
    name: "Obuasi Gold Bloodline",
    category: "economy",
    maxRank: 10,
    baseCost: 1,
    costStep: 1,
    summary: "Permanent global income multiplier across all fronts, hustles, and operations.",
    perRankLabel: (r) => `+${r * 12}% Global Income`,
  },
  {
    id: "iron_recruits",
    name: "Iron Syndicate Doctrine",
    category: "combat",
    maxRank: 10,
    baseCost: 1,
    costStep: 1,
    summary: "Permanent combat power boost for Boss and active crew in all clashes and raids.",
    perRankLabel: (r) => `+${r * 8}% Combat Power`,
  },
  {
    id: "ghost_network",
    name: "Ghost Police Network",
    category: "stealth",
    maxRank: 8,
    baseCost: 1,
    costStep: 2,
    summary: "Accelerates passive heat cooling and cushions police heat build-up.",
    perRankLabel: (r) => `+${r * 10}% Heat Cooling`,
  },
  {
    id: "vault_baron",
    name: "Swiss Bullion Vaults",
    category: "empire",
    maxRank: 8,
    baseCost: 1,
    costStep: 2,
    summary: "Expands protected dirty cash vault capacity against offline PvP raids.",
    perRankLabel: (r) => `+${r * 15}% Vault Capacity`,
  },
  {
    id: "starter_warchest",
    name: "Dynasty Inheritance",
    category: "economy",
    maxRank: 6,
    baseCost: 2,
    costStep: 2,
    summary: "Start every new Prestige cycle with clean seed capital wired straight from offshore.",
    perRankLabel: (r) => `GH₵${(r * 25000).toLocaleString()} Clean on Reset`,
  },
  {
    id: "fast_tracks",
    name: "Fast-Track Logistics",
    category: "empire",
    maxRank: 6,
    baseCost: 2,
    costStep: 2,
    summary: "Boosts heist, smuggling, and turf war payout efficiency permanently.",
    perRankLabel: (r) => `+${r * 10}% Op & Heist Payouts`,
  },
  {
    id: "convoy_scanner",
    name: "Harbour & Convoy Radar",
    category: "stealth",
    maxRank: 5,
    baseCost: 2,
    costStep: 3,
    summary: "Amplifies cash and contraband loot from live 3D armored convoys, boats, and drops.",
    perRankLabel: (r) => `+${r * 20}% World Encounter Loot`,
  },
  {
    id: "warlord_banner",
    name: "Warlord Blood Banner",
    category: "combat",
    maxRank: 5,
    baseCost: 2,
    costStep: 3,
    summary: "Amplifies Rival Don counter-raid bounties and syndicate war strike rewards.",
    perRankLabel: (r) => `+${r * 15}% War & Counter-Raid Loot`,
  },
];

export const LEGACY_PERK_MAP: Record<string, LegacyPerkDef> = Object.fromEntries(
  PRESTIGE_LEGACY_PERKS.map((perk) => [perk.id, perk])
);

export interface PrestigeLegacyBonuses {
  incomePct: number;
  powerPct: number;
  heatCoolPct: number;
  vaultCapPct: number;
  starterCleanCash: number;
  opPayoutPct: number;
  encounterLootPct: number;
  warLootPct: number;
  totalRanks: number;
  respectIncomePct: number;
}

export function getLegacyPerkRank(p: any, perkId: string): number {
  const raw = Number(p?.prestige?.perks?.[perkId] || 0);
  const def = LEGACY_PERK_MAP[perkId];
  if (!def || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(def.maxRank, Math.floor(raw)));
}

export function getLegacyPerkCost(perkId: string, currentRank: number): number {
  const def = LEGACY_PERK_MAP[perkId];
  if (!def) return 999999;
  const r = Math.max(0, Math.floor(Number(currentRank) || 0));
  return def.baseCost + r * def.costStep;
}

export function getPrestigeLegacyBonuses(p: any): PrestigeLegacyBonuses {
  const rGold = getLegacyPerkRank(p, "gold_bloodline");
  const rIron = getLegacyPerkRank(p, "iron_recruits");
  const rGhost = getLegacyPerkRank(p, "ghost_network");
  const rVault = getLegacyPerkRank(p, "vault_baron");
  const rStart = getLegacyPerkRank(p, "starter_warchest");
  const rFast = getLegacyPerkRank(p, "fast_tracks");
  const rConvoy = getLegacyPerkRank(p, "convoy_scanner");
  const rWar = getLegacyPerkRank(p, "warlord_banner");
  const prestigeCount = Math.max(0, Math.floor(Number(p?.prestige?.count || 0)));
  const respectIncomePct = Math.min(2.5, prestigeCount * 0.08);
  return {
    incomePct: rGold * 0.12 + respectIncomePct,
    powerPct: rIron * 0.08,
    heatCoolPct: rGhost * 0.1,
    vaultCapPct: rVault * 0.15,
    starterCleanCash: rStart * 25000,
    opPayoutPct: rFast * 0.1,
    encounterLootPct: rConvoy * 0.2,
    warLootPct: rWar * 0.15,
    totalRanks: rGold + rIron + rGhost + rVault + rStart + rFast + rConvoy + rWar,
    respectIncomePct,
  };
}

export function computeRespectGain(p: any): number {
  const lifetime = Math.max(0, Number(p?.lifetime || 0));
  if (lifetime < 500_000) return 0;
  return Math.max(1, Math.floor(Math.sqrt(lifetime / 250_000)));
}

export function getPrestigeTierTitle(count: number): { title: string; tier: number } {
  const c = Math.max(0, Math.floor(Number(count) || 0));
  if (c >= 10) return { title: "Immortal Ashanti Sovereign", tier: 6 };
  if (c >= 7) return { title: "West African Shadow Emperor", tier: 5 };
  if (c >= 5) return { title: "Obuasi Bullion Patriarch", tier: 4 };
  if (c >= 3) return { title: "Gold Coast Godfather", tier: 3 };
  if (c >= 1) return { title: "Village Elder Kingpin", tier: 2 };
  return { title: "Rising Street Boss", tier: 1 };
}
