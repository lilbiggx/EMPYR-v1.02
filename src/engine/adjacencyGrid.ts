export type CompoundHubId = "dirty_hub" | "clean_hub" | "logistics_hub";

export type PlotBuildingType =
  | "empty"
  | "vault"
  | "methlab"
  | "herb_farm"
  | "gold_mine"
  | "gold_forge"
  | "front_shop"
  | "launderer"
  | "clinic"
  | "dojo"
  | "comms_tower"
  | "garage";

export interface CompoundPlotSpec {
  id: PlotBuildingType;
  label: string;
  hub: CompoundHubId | "any";
  cost: number;
  baseYieldBonus: number;
  synergies: Array<{
    neighbor: PlotBuildingType;
    yieldPct?: number;
    heatReductionPct?: number;
    label: string;
  }>;
}

export const COMPOUND_BUILDING_CATALOG: Record<PlotBuildingType, CompoundPlotSpec> = {
  empty: {
    id: "empty",
    label: "Empty Plot",
    hub: "any",
    cost: 0,
    baseYieldBonus: 0,
    synergies: [],
  },
  vault: {
    id: "vault",
    label: "Armored Vault",
    hub: "dirty_hub",
    cost: 12000,
    baseYieldBonus: 0.05,
    synergies: [
      { neighbor: "methlab", yieldPct: 15, heatReductionPct: 10, label: "Vault + Lab: +15% Yield, -10% Heat" },
      { neighbor: "gold_mine", yieldPct: 15, label: "Vault + Mine: +15% Yield" },
      { neighbor: "launderer", heatReductionPct: 10, label: "Vault + Launderer: -10% Heat" },
    ],
  },
  methlab: {
    id: "methlab",
    label: "Synthesis Lab",
    hub: "dirty_hub",
    cost: 18000,
    baseYieldBonus: 0.1,
    synergies: [
      { neighbor: "vault", yieldPct: 15, heatReductionPct: 10, label: "Lab + Vault: +15% Yield, -10% Heat" },
      { neighbor: "herb_farm", yieldPct: 15, label: "Lab + Farm: +15% Yield" },
    ],
  },
  herb_farm: {
    id: "herb_farm",
    label: "Herbal Growhouse",
    hub: "dirty_hub",
    cost: 8000,
    baseYieldBonus: 0.06,
    synergies: [
      { neighbor: "methlab", yieldPct: 15, label: "Farm + Lab: +15% Yield" },
      { neighbor: "garage", heatReductionPct: 10, label: "Farm + Garage: -10% Heat" },
    ],
  },
  gold_mine: {
    id: "gold_mine",
    label: "Obuasi Shaft",
    hub: "dirty_hub",
    cost: 22000,
    baseYieldBonus: 0.12,
    synergies: [
      { neighbor: "gold_forge", yieldPct: 15, label: "Mine + Forge: +15% Yield" },
      { neighbor: "vault", yieldPct: 15, label: "Mine + Vault: +15% Yield" },
    ],
  },
  gold_forge: {
    id: "gold_forge",
    label: "Gold Smelter",
    hub: "clean_hub",
    cost: 24000,
    baseYieldBonus: 0.1,
    synergies: [
      { neighbor: "gold_mine", yieldPct: 15, label: "Forge + Mine: +15% Yield" },
      { neighbor: "front_shop", yieldPct: 15, label: "Forge + Front: +15% Yield" },
    ],
  },
  front_shop: {
    id: "front_shop",
    label: "Commercial Front",
    hub: "clean_hub",
    cost: 10000,
    baseYieldBonus: 0.08,
    synergies: [
      { neighbor: "launderer", yieldPct: 15, heatReductionPct: 10, label: "Front + Launderer: +15% Clean, -10% Heat" },
      { neighbor: "gold_forge", yieldPct: 15, label: "Front + Forge: +15% Yield" },
    ],
  },
  launderer: {
    id: "launderer",
    label: "Susu Wash House",
    hub: "clean_hub",
    cost: 15000,
    baseYieldBonus: 0.07,
    synergies: [
      { neighbor: "front_shop", yieldPct: 15, heatReductionPct: 10, label: "Wash + Front: +15% Clean, -10% Heat" },
      { neighbor: "comms_tower", heatReductionPct: 10, label: "Wash + Comms: -10% Heat" },
    ],
  },
  clinic: {
    id: "clinic",
    label: "Street Clinic",
    hub: "logistics_hub",
    cost: 14000,
    baseYieldBonus: 0.04,
    synergies: [
      { neighbor: "dojo", yieldPct: 15, heatReductionPct: 10, label: "Clinic + Dojo: +15% Crew Power, -10% Heat" },
      { neighbor: "garage", heatReductionPct: 10, label: "Clinic + Garage: -10% Heat" },
    ],
  },
  dojo: {
    id: "dojo",
    label: "Assassin Dojo",
    hub: "logistics_hub",
    cost: 16000,
    baseYieldBonus: 0.08,
    synergies: [
      { neighbor: "clinic", yieldPct: 15, heatReductionPct: 10, label: "Dojo + Clinic: +15% Crew Power, -10% Heat" },
      { neighbor: "comms_tower", yieldPct: 15, label: "Dojo + Comms: +15% Intel" },
    ],
  },
  comms_tower: {
    id: "comms_tower",
    label: "Yam Comms Array",
    hub: "logistics_hub",
    cost: 13500,
    baseYieldBonus: 0.05,
    synergies: [
      { neighbor: "dojo", yieldPct: 15, label: "Comms + Dojo: +15% Intel" },
      { neighbor: "garage", yieldPct: 15, heatReductionPct: 10, label: "Comms + Garage: +15% Escape, -10% Heat" },
    ],
  },
  garage: {
    id: "garage",
    label: "Getaway Garage",
    hub: "logistics_hub",
    cost: 11000,
    baseYieldBonus: 0.06,
    synergies: [
      { neighbor: "comms_tower", yieldPct: 15, heatReductionPct: 10, label: "Garage + Comms: +15% Escape, -10% Heat" },
      { neighbor: "clinic", heatReductionPct: 10, label: "Garage + Clinic: -10% Heat" },
    ],
  },
};

export interface CompoundHubState {
  id: CompoundHubId;
  name: string;
  subtitle: string;
  /** 2x4 grid stored row-major (indices 0..7) */
  plots: PlotBuildingType[];
}

export interface AdjacencyLink {
  fromIdx: number;
  toIdx: number;
  yieldPct: number;
  heatReductionPct: number;
  label: string;
}

export interface CompoundEvaluation {
  hubId: CompoundHubId;
  activePlots: number;
  links: AdjacencyLink[];
  totalYieldBonusPct: number;
  totalHeatReductionPct: number;
}

export const COMPOUND_HUB_META: Record<CompoundHubId, { name: string; subtitle: string; defaultPlots: PlotBuildingType[] }> = {
  dirty_hub: {
    id: "dirty_hub",
    name: "Dirty GH₵ Hub",
    subtitle: "Obuasi Shafts, Growhouses & Labs",
    defaultPlots: ["vault", "methlab", "herb_farm", "empty", "gold_mine", "empty", "empty", "empty"],
  } as unknown as { name: string; subtitle: string; defaultPlots: PlotBuildingType[] },
  clean_hub: {
    id: "clean_hub",
    name: "Clean GH₵ Hub",
    subtitle: "Commercial Fronts, Smelters & Laundering",
    defaultPlots: ["front_shop", "launderer", "empty", "empty", "gold_forge", "empty", "empty", "empty"],
  } as unknown as { name: string; subtitle: string; defaultPlots: PlotBuildingType[] },
  logistics_hub: {
    id: "logistics_hub",
    name: "Logistics & Command Hub",
    subtitle: "Clinic, Assassin Dojo, Comms & Garage",
    defaultPlots: ["clinic", "dojo", "empty", "empty", "garage", "comms_tower", "empty", "empty"],
  } as unknown as { name: string; subtitle: string; defaultPlots: PlotBuildingType[] },
};

export function createDefaultCompounds(): Record<CompoundHubId, CompoundHubState> {
  return {
    dirty_hub: {
      id: "dirty_hub",
      name: COMPOUND_HUB_META.dirty_hub.name,
      subtitle: COMPOUND_HUB_META.dirty_hub.subtitle,
      plots: [...COMPOUND_HUB_META.dirty_hub.defaultPlots],
    },
    clean_hub: {
      id: "clean_hub",
      name: COMPOUND_HUB_META.clean_hub.name,
      subtitle: COMPOUND_HUB_META.clean_hub.subtitle,
      plots: [...COMPOUND_HUB_META.clean_hub.defaultPlots],
    },
    logistics_hub: {
      id: "logistics_hub",
      name: COMPOUND_HUB_META.logistics_hub.name,
      subtitle: COMPOUND_HUB_META.logistics_hub.subtitle,
      plots: [...COMPOUND_HUB_META.logistics_hub.defaultPlots],
    },
  };
}

/** Orthogonal neighbors in a 2-row x 4-column grid */
export function getOrthogonalNeighbors(index: number): number[] {
  const row = Math.floor(index / 4);
  const col = index % 4;
  const out: number[] = [];
  if (col > 0) out.push(row * 4 + (col - 1));
  if (col < 3) out.push(row * 4 + (col + 1));
  if (row > 0) out.push((row - 1) * 4 + col);
  if (row < 1) out.push((row + 1) * 4 + col);
  return out;
}

export function evaluateCompoundAdjacency(hub: CompoundHubState): CompoundEvaluation {
  const plots = Array.isArray(hub?.plots) ? hub.plots.slice(0, 8) : [];
  while (plots.length < 8) plots.push("empty");

  const links: AdjacencyLink[] = [];
  const seenPairs = new Set<string>();
  let totalYieldBonusPct = 0;
  let totalHeatReductionPct = 0;
  let activePlots = 0;

  for (let i = 0; i < 8; i++) {
    const bType = plots[i];
    if (!bType || bType === "empty") continue;
    activePlots += 1;
    const spec = COMPOUND_BUILDING_CATALOG[bType];
    if (!spec) continue;
    totalYieldBonusPct += Math.round(spec.baseYieldBonus * 100);

    for (const nbIdx of getOrthogonalNeighbors(i)) {
      const nbType = plots[nbIdx];
      if (!nbType || nbType === "empty") continue;
      const pairKey = i < nbIdx ? `${i}-${nbIdx}` : `${nbIdx}-${i}`;
      if (seenPairs.has(pairKey)) continue;
      const syn = spec.synergies.find((s) => s.neighbor === nbType);
      if (syn) {
        seenPairs.add(pairKey);
        const yPct = syn.yieldPct ?? 0;
        const hPct = syn.heatReductionPct ?? 0;
        totalYieldBonusPct += yPct;
        totalHeatReductionPct += hPct;
        links.push({
          fromIdx: i,
          toIdx: nbIdx,
          yieldPct: yPct,
          heatReductionPct: hPct,
          label: syn.label,
        });
      }
    }
  }

  return {
    hubId: hub.id,
    activePlots,
    links,
    totalYieldBonusPct,
    totalHeatReductionPct: Math.min(50, totalHeatReductionPct),
  };
}

export function evaluateAllCompounds(compounds: Record<CompoundHubId, CompoundHubState>) {
  const dirty = evaluateCompoundAdjacency(compounds.dirty_hub);
  const clean = evaluateCompoundAdjacency(compounds.clean_hub);
  const logistics = evaluateCompoundAdjacency(compounds.logistics_hub);
  return {
    byHub: { dirty_hub: dirty, clean_hub: clean, logistics_hub: logistics },
    totalYieldBonusPct: dirty.totalYieldBonusPct + clean.totalYieldBonusPct + logistics.totalYieldBonusPct,
    totalHeatReductionPct: Math.min(60, dirty.totalHeatReductionPct + clean.totalHeatReductionPct + logistics.totalHeatReductionPct),
    totalLinks: dirty.links.length + clean.links.length + logistics.links.length,
  };
}

export interface CrewViceSpec {
  id: string;
  name: string;
  penaltyLabel: string;
  heatPenaltyPct: number;
  payrollPenaltyPct: number;
  clearCostClean: number;
  cureMethod: string;
}

export const CREW_VICE_CATALOG: Record<string, CrewViceSpec> = {
  loudmouth: {
    id: "loudmouth",
    name: "Loudmouth",
    penaltyLabel: "+10% Police Heat",
    heatPenaltyPct: 10,
    payrollPenaltyPct: 0,
    clearCostClean: 8500,
    cureMethod: "Mansion Dojo Discipline",
  },
  gambler: {
    id: "gambler",
    name: "Gambler",
    penaltyLabel: "+15% Payroll Drain",
    heatPenaltyPct: 0,
    payrollPenaltyPct: 15,
    clearCostClean: 12000,
    cureMethod: "Confidante Debt Buyout",
  },
  flashy: {
    id: "flashy",
    name: "Flashy Spender",
    penaltyLabel: "+8% Heat & +8% Payroll",
    heatPenaltyPct: 8,
    payrollPenaltyPct: 8,
    clearCostClean: 10000,
    cureMethod: "Mentor Humility Coaching",
  },
  hotheaded: {
    id: "hotheaded",
    name: "Hotheaded",
    penaltyLabel: "+12% Heat on Raids",
    heatPenaltyPct: 12,
    payrollPenaltyPct: 0,
    clearCostClean: 9500,
    cureMethod: "Mansion Gym Sparring",
  },
};

export function resolveCrewVice(crewMember: { id?: string; flaw?: string; viceCleared?: boolean; viceId?: string | null }): CrewViceSpec | null {
  if (!crewMember || crewMember.viceCleared) return null;
  if (crewMember.viceId && CREW_VICE_CATALOG[crewMember.viceId]) {
    return CREW_VICE_CATALOG[crewMember.viceId];
  }
  const raw = String(crewMember.flaw || "").toLowerCase();
  if (raw.includes("loud") || raw.includes("talk") || raw.includes("snitch")) return CREW_VICE_CATALOG.loudmouth;
  if (raw.includes("gambl") || raw.includes("greed") || raw.includes("debt")) return CREW_VICE_CATALOG.gambler;
  if (raw.includes("flash") || raw.includes("ego") || raw.includes("vain")) return CREW_VICE_CATALOG.flashy;
  if (raw.includes("hot") || raw.includes("reckless") || raw.includes("impuls")) return CREW_VICE_CATALOG.hotheaded;
  // Deterministic fallback based on id hash so some crew members carry clearable vices
  const idStr = String(crewMember.id || "");
  if (!idStr) return null;
  let h = 0;
  for (let i = 0; i < idStr.length; i++) h = (h * 31 + idStr.charCodeAt(i)) >>> 0;
  const keys = Object.keys(CREW_VICE_CATALOG);
  return h % 2 === 0 ? CREW_VICE_CATALOG[keys[h % keys.length]] : null;
}
