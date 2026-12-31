export type SkillBranchId = "economy_tree" | "launder_tree" | "tactical_tree";

export type SpecialistSlotType =
  | "empty"
  | "vault_keeper"
  | "lab_chemist"
  | "herb_botanist"
  | "shaft_foreman"
  | "master_smelter"
  | "front_manager"
  | "wash_broker"
  | "street_medic"
  | "dojo_sensei"
  | "signal_hacker"
  | "wheelman";

export interface SpecialistNodeSpec {
  id: SpecialistSlotType;
  label: string;
  roleTitle: string;
  branch: SkillBranchId | "any";
  hireCost: number;
  baseYieldBonus: number;
  synergies: Array<{
    neighbor: SpecialistSlotType;
    yieldPct?: number;
    heatReductionPct?: number;
    label: string;
  }>;
}

export const SPECIALIST_CATALOG: Record<SpecialistSlotType, SpecialistNodeSpec> = {
  empty: {
    id: "empty",
    label: "Open Node",
    roleTitle: "Unassigned",
    branch: "any",
    hireCost: 0,
    baseYieldBonus: 0,
    synergies: [],
  },
  vault_keeper: {
    id: "vault_keeper",
    label: "Vault Keeper",
    roleTitle: "Treasury Guard",
    branch: "economy_tree",
    hireCost: 5400,
    baseYieldBonus: 0.05,
    synergies: [
      {
        neighbor: "lab_chemist",
        yieldPct: 15,
        heatReductionPct: 10,
        label: "Vault Keeper + Lab Chemist: +15% Yield, -10% Heat",
      },
      {
        neighbor: "shaft_foreman",
        yieldPct: 15,
        label: "Vault Keeper + Shaft Foreman: +15% Yield",
      },
      {
        neighbor: "wash_broker",
        heatReductionPct: 10,
        label: "Vault Keeper + Wash Broker: -10% Heat",
      },
    ],
  },
  lab_chemist: {
    id: "lab_chemist",
    label: "Lab Chemist",
    roleTitle: "Batch Specialist",
    branch: "economy_tree",
    hireCost: 8100,
    baseYieldBonus: 0.1,
    synergies: [
      {
        neighbor: "vault_keeper",
        yieldPct: 15,
        heatReductionPct: 10,
        label: "Lab Chemist + Vault Keeper: +15% Yield, -10% Heat",
      },
      {
        neighbor: "herb_botanist",
        yieldPct: 15,
        label: "Lab Chemist + Herb Botanist: +15% Yield",
      },
    ],
  },
  herb_botanist: {
    id: "herb_botanist",
    label: "Herb Botanist",
    roleTitle: "Grow Specialist",
    branch: "economy_tree",
    hireCost: 3600,
    baseYieldBonus: 0.06,
    synergies: [
      {
        neighbor: "lab_chemist",
        yieldPct: 15,
        label: "Herb Botanist + Lab Chemist: +15% Yield",
      },
      {
        neighbor: "wheelman",
        heatReductionPct: 10,
        label: "Herb Botanist + Wheelman: -10% Heat",
      },
    ],
  },
  shaft_foreman: {
    id: "shaft_foreman",
    label: "Shaft Foreman",
    roleTitle: "Obuasi Mining Lead",
    branch: "economy_tree",
    hireCost: 9900,
    baseYieldBonus: 0.12,
    synergies: [
      {
        neighbor: "master_smelter",
        yieldPct: 15,
        label: "Shaft Foreman + Master Smelter: +15% Yield",
      },
      {
        neighbor: "vault_keeper",
        yieldPct: 15,
        label: "Shaft Foreman + Vault Keeper: +15% Yield",
      },
    ],
  },
  master_smelter: {
    id: "master_smelter",
    label: "Master Smelter",
    roleTitle: "Bullion Refiner",
    branch: "launder_tree",
    hireCost: 10800,
    baseYieldBonus: 0.1,
    synergies: [
      {
        neighbor: "shaft_foreman",
        yieldPct: 15,
        label: "Master Smelter + Shaft Foreman: +15% Yield",
      },
      {
        neighbor: "front_manager",
        yieldPct: 15,
        label: "Master Smelter + Front Manager: +15% Yield",
      },
    ],
  },
  front_manager: {
    id: "front_manager",
    label: "Front Manager",
    roleTitle: "Shell Director",
    branch: "launder_tree",
    hireCost: 4500,
    baseYieldBonus: 0.08,
    synergies: [
      {
        neighbor: "wash_broker",
        yieldPct: 15,
        heatReductionPct: 10,
        label: "Front Manager + Wash Broker: +15% Clean, -10% Heat",
      },
      {
        neighbor: "master_smelter",
        yieldPct: 15,
        label: "Front Manager + Master Smelter: +15% Yield",
      },
    ],
  },
  wash_broker: {
    id: "wash_broker",
    label: "Wash Broker",
    roleTitle: "Susu Launderer",
    branch: "launder_tree",
    hireCost: 6750,
    baseYieldBonus: 0.07,
    synergies: [
      {
        neighbor: "front_manager",
        yieldPct: 15,
        heatReductionPct: 10,
        label: "Wash Broker + Front Manager: +15% Clean, -10% Heat",
      },
      {
        neighbor: "signal_hacker",
        heatReductionPct: 10,
        label: "Wash Broker + Signal Hacker: -10% Heat",
      },
    ],
  },
  street_medic: {
    id: "street_medic",
    label: "Street Medic",
    roleTitle: "Trauma Surgeon",
    branch: "tactical_tree",
    hireCost: 6300,
    baseYieldBonus: 0.04,
    synergies: [
      {
        neighbor: "dojo_sensei",
        yieldPct: 15,
        heatReductionPct: 10,
        label: "Street Medic + Dojo Sensei: +15% Crew Power, -10% Heat",
      },
      {
        neighbor: "wheelman",
        heatReductionPct: 10,
        label: "Street Medic + Wheelman: -10% Heat",
      },
    ],
  },
  dojo_sensei: {
    id: "dojo_sensei",
    label: "Dojo Sensei",
    roleTitle: "Combat Trainer",
    branch: "tactical_tree",
    hireCost: 7200,
    baseYieldBonus: 0.08,
    synergies: [
      {
        neighbor: "street_medic",
        yieldPct: 15,
        heatReductionPct: 10,
        label: "Dojo Sensei + Street Medic: +15% Crew Power, -10% Heat",
      },
      {
        neighbor: "signal_hacker",
        yieldPct: 15,
        label: "Dojo Sensei + Signal Hacker: +15% Intel",
      },
    ],
  },
  signal_hacker: {
    id: "signal_hacker",
    label: "Signal Hacker",
    roleTitle: "Comms Wiretapper",
    branch: "tactical_tree",
    hireCost: 6075,
    baseYieldBonus: 0.05,
    synergies: [
      {
        neighbor: "dojo_sensei",
        yieldPct: 15,
        label: "Signal Hacker + Dojo Sensei: +15% Intel",
      },
      {
        neighbor: "wheelman",
        yieldPct: 15,
        heatReductionPct: 10,
        label: "Signal Hacker + Wheelman: +15% Escape, -10% Heat",
      },
    ],
  },
  wheelman: {
    id: "wheelman",
    label: "Wheelman",
    roleTitle: "Getaway Driver",
    branch: "tactical_tree",
    hireCost: 4950,
    baseYieldBonus: 0.06,
    synergies: [
      {
        neighbor: "signal_hacker",
        yieldPct: 15,
        heatReductionPct: 10,
        label: "Wheelman + Signal Hacker: +15% Escape, -10% Heat",
      },
      {
        neighbor: "street_medic",
        heatReductionPct: 10,
        label: "Wheelman + Street Medic: -10% Heat",
      },
    ],
  },
};

export const BRANCH_SPECIALISTS: Record<SkillBranchId, SpecialistSlotType[]> = {
  economy_tree: ["vault_keeper", "lab_chemist", "herb_botanist", "shaft_foreman", "empty"],
  launder_tree: ["front_manager", "wash_broker", "master_smelter", "vault_keeper", "empty"],
  tactical_tree: ["street_medic", "dojo_sensei", "signal_hacker", "wheelman", "empty"],
};

export interface SkillBranchState {
  id: SkillBranchId;
  name: string;
  subtitle: string;
  /** 2x4 skill tree grid stored row-major (indices 0..7) */
  nodes: SpecialistSlotType[];
}

export interface BossSkillTreeState {
  branches: Record<SkillBranchId, SkillBranchState>;
}

export interface SkillSynergyLink {
  fromIdx: number;
  toIdx: number;
  yieldPct: number;
  heatReductionPct: number;
  label: string;
}

export interface BranchEvaluation {
  branchId: SkillBranchId;
  activeSpecialists: number;
  links: SkillSynergyLink[];
  totalYieldBonusPct: number;
  totalHeatReductionPct: number;
}

export interface BossSkillTreeEvaluation {
  byBranch: Record<SkillBranchId, BranchEvaluation>;
  totalYieldBonusPct: number;
  totalHeatReductionPct: number;
  totalLinks: number;
  totalHired: number;
  totalSlots: number;
}

const EMPTY_BRANCH_NODES: SpecialistSlotType[] = [
  "empty",
  "empty",
  "empty",
  "empty",
  "empty",
  "empty",
  "empty",
  "empty",
];

const LEGACY_PREPOPULATED_DEFAULT_NODES: Record<SkillBranchId, SpecialistSlotType[]> = {
  economy_tree: [
    "vault_keeper",
    "lab_chemist",
    "herb_botanist",
    "empty",
    "shaft_foreman",
    "empty",
    "empty",
    "empty",
  ],
  launder_tree: [
    "front_manager",
    "wash_broker",
    "empty",
    "empty",
    "master_smelter",
    "empty",
    "empty",
    "empty",
  ],
  tactical_tree: [
    "street_medic",
    "dojo_sensei",
    "empty",
    "empty",
    "wheelman",
    "signal_hacker",
    "empty",
    "empty",
  ],
};

export const SKILL_BRANCH_META: Record<
  SkillBranchId,
  {
    id: SkillBranchId;
    name: string;
    shortName: string;
    subtitle: string;
    accent: string;
    defaultNodes: SpecialistSlotType[];
  }
> = {
  economy_tree: {
    id: "economy_tree",
    name: "Dirty GH₵ Tree",
    shortName: "Dirty GH₵",
    subtitle: "Vault Keepers, Lab Chemists, Botanists & Shaft Foremen",
    accent: "#F5A623",
    defaultNodes: [...EMPTY_BRANCH_NODES],
  },
  launder_tree: {
    id: "launder_tree",
    name: "Clean GH₵ Tree",
    shortName: "Clean GH₵",
    subtitle: "Front Managers, Wash Brokers & Master Smelters",
    accent: "#2ECC71",
    defaultNodes: [...EMPTY_BRANCH_NODES],
  },
  tactical_tree: {
    id: "tactical_tree",
    name: "Tactical & Cmd Tree",
    shortName: "Tactical",
    subtitle: "Street Medics, Dojo Senseis, Signal Hackers & Wheelmen",
    accent: "#2DD4BF",
    defaultNodes: [...EMPTY_BRANCH_NODES],
  },
};

export function createDefaultSkillTree(): BossSkillTreeState {
  return {
    branches: {
      economy_tree: {
        id: "economy_tree",
        name: SKILL_BRANCH_META.economy_tree.name,
        subtitle: SKILL_BRANCH_META.economy_tree.subtitle,
        nodes: [...SKILL_BRANCH_META.economy_tree.defaultNodes],
      },
      launder_tree: {
        id: "launder_tree",
        name: SKILL_BRANCH_META.launder_tree.name,
        subtitle: SKILL_BRANCH_META.launder_tree.subtitle,
        nodes: [...SKILL_BRANCH_META.launder_tree.defaultNodes],
      },
      tactical_tree: {
        id: "tactical_tree",
        name: SKILL_BRANCH_META.tactical_tree.name,
        subtitle: SKILL_BRANCH_META.tactical_tree.subtitle,
        nodes: [...SKILL_BRANCH_META.tactical_tree.defaultNodes],
      },
    },
  };
}

/** Detects saves that still carry the exact old 11-node pre-populated default layout without player edits. */
export function isLegacyPrepopulatedSkillTree(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const branches = (raw as { branches?: Record<string, Partial<SkillBranchState>> }).branches;
  if (!branches || typeof branches !== "object") return false;

  const branchIds: SkillBranchId[] = ["economy_tree", "launder_tree", "tactical_tree"];
  return branchIds.every((id) => {
    const nodes = branches[id]?.nodes;
    const expected = LEGACY_PREPOPULATED_DEFAULT_NODES[id];
    if (!Array.isArray(nodes) || nodes.length !== expected.length) return false;
    return expected.every((slot, idx) => nodes[idx] === slot);
  });
}

export function ensureSkillTreeState(raw: unknown): BossSkillTreeState {
  const defaults = createDefaultSkillTree();
  if (!raw || typeof raw !== "object") return defaults;
  const branches = (raw as { branches?: Record<string, Partial<SkillBranchState>> }).branches;
  if (!branches || typeof branches !== "object") return defaults;

  const hydrate = (id: SkillBranchId): SkillBranchState => {
    const src = branches[id];
    const meta = SKILL_BRANCH_META[id];
    const rawNodes = Array.isArray(src?.nodes) ? src.nodes.slice(0, 8) : [...meta.defaultNodes];
    const nodes: SpecialistSlotType[] = [];
    for (let i = 0; i < 8; i++) {
      const val = rawNodes[i] as SpecialistSlotType | undefined;
      nodes.push(val && SPECIALIST_CATALOG[val] ? val : "empty");
    }
    return {
      id,
      name: meta.name,
      subtitle: meta.subtitle,
      nodes,
    };
  };

  return {
    branches: {
      economy_tree: hydrate("economy_tree"),
      launder_tree: hydrate("launder_tree"),
      tactical_tree: hydrate("tactical_tree"),
    },
  };
}

/** Orthogonal neighbors in a 2-row x 4-column skill tree grid */
export function getSkillGridNeighbors(index: number): number[] {
  const row = Math.floor(index / 4);
  const col = index % 4;
  const out: number[] = [];
  if (col > 0) out.push(row * 4 + (col - 1));
  if (col < 3) out.push(row * 4 + (col + 1));
  if (row > 0) out.push((row - 1) * 4 + col);
  if (row < 1) out.push((row + 1) * 4 + col);
  return out;
}

/** Preview which orthogonal synergy links a specialist would trigger if hired into slotIdx */
export function previewHireSynergies(
  branch: SkillBranchState,
  slotIdx: number,
  candidate: SpecialistSlotType
): Array<{ neighborIdx: number; neighborLabel: string; label: string; yieldPct: number; heatReductionPct: number }> {
  if (candidate === "empty") return [];
  const spec = SPECIALIST_CATALOG[candidate];
  if (!spec) return [];
  const out: Array<{
    neighborIdx: number;
    neighborLabel: string;
    label: string;
    yieldPct: number;
    heatReductionPct: number;
  }> = [];

  for (const nbIdx of getSkillGridNeighbors(slotIdx)) {
    const nbType = branch.nodes[nbIdx];
    if (!nbType || nbType === "empty") continue;
    const syn = spec.synergies.find((s) => s.neighbor === nbType);
    if (syn) {
      out.push({
        neighborIdx: nbIdx,
        neighborLabel: SPECIALIST_CATALOG[nbType].label,
        label: syn.label,
        yieldPct: syn.yieldPct ?? 0,
        heatReductionPct: syn.heatReductionPct ?? 0,
      });
    }
  }
  return out;
}

export function evaluateSkillBranch(branch: SkillBranchState): BranchEvaluation {
  const nodes = Array.isArray(branch?.nodes) ? branch.nodes.slice(0, 8) : [];
  while (nodes.length < 8) nodes.push("empty");

  const links: SkillSynergyLink[] = [];
  const seenPairs = new Set<string>();
  let totalYieldBonusPct = 0;
  let totalHeatReductionPct = 0;
  let activeSpecialists = 0;

  for (let i = 0; i < 8; i++) {
    const sType = nodes[i];
    if (!sType || sType === "empty") continue;
    activeSpecialists += 1;
    const spec = SPECIALIST_CATALOG[sType];
    if (!spec) continue;
    totalYieldBonusPct += Math.round(spec.baseYieldBonus * 100);

    for (const nbIdx of getSkillGridNeighbors(i)) {
      const nbType = nodes[nbIdx];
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
    branchId: branch.id,
    activeSpecialists,
    links,
    totalYieldBonusPct,
    totalHeatReductionPct: Math.min(50, totalHeatReductionPct),
  };
}

export function evaluateBossSkillTree(rawTree: unknown): BossSkillTreeEvaluation {
  const tree = ensureSkillTreeState(rawTree);
  const economy = evaluateSkillBranch(tree.branches.economy_tree);
  const launder = evaluateSkillBranch(tree.branches.launder_tree);
  const tactical = evaluateSkillBranch(tree.branches.tactical_tree);

  return {
    byBranch: {
      economy_tree: economy,
      launder_tree: launder,
      tactical_tree: tactical,
    },
    totalYieldBonusPct:
      economy.totalYieldBonusPct + launder.totalYieldBonusPct + tactical.totalYieldBonusPct,
    totalHeatReductionPct: Math.min(
      60,
      economy.totalHeatReductionPct + launder.totalHeatReductionPct + tactical.totalHeatReductionPct
    ),
    totalLinks: economy.links.length + launder.links.length + tactical.links.length,
    totalHired:
      economy.activeSpecialists + launder.activeSpecialists + tactical.activeSpecialists,
    totalSlots: 24,
  };
}
