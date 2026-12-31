export type ForgeMetalKey = "iron" | "bauxite" | "gold" | "rough_diamond";

export type WeaponUpgradeId =
  | "forge_steel_barrel"
  | "forge_alloy_frame"
  | "forge_tactical_bore"
  | "forge_gold_trigger"
  | "forge_diamond_core"
  | "forge_ashanti_masterwork";

export type StatKey = "muscle" | "brains" | "wheels" | "stealth";

export interface WeaponForgeMod {
  id: WeaponUpgradeId;
  name: string;
  shortName: string;
  bonusPower: number;
  statBonuses: Partial<Record<StatKey, number>>;
  appliedAt: number;
}

export interface WeaponUpgradeRecipe {
  id: WeaponUpgradeId;
  tier: 1 | 2 | 3;
  name: string;
  shortName: string;
  tagline: string;
  effectLabel: string;
  ingredients: Partial<Record<ForgeMetalKey, number>>;
  ingredientLabel: string;
  baseDirtyCost: number;
  forgeTimeSec: number;
  lvlGain: number;
  bonusPower: number;
  statBonuses: Partial<Record<StatKey, number>>;
  color: string;
}

export interface HqForgeSlot {
  slot: number;
  upgradeId: WeaponUpgradeId | null;
  started: number;
  end: number;
  qty: number;
}

export const FORGE_METAL_KEYS = ["iron", "bauxite", "gold", "rough_diamond"] as const;

export const FORGE_METAL_LABELS: Record<ForgeMetalKey, string> = {
  iron: "Iron Ore",
  bauxite: "Bauxite",
  gold: "Gold",
  rough_diamond: "Diamond",
};

const METAL_SOURCE_IDS: Record<ForgeMetalKey, readonly string[]> = {
  iron: ["iron"],
  bauxite: ["bauxite"],
  gold: ["gold_dust", "pit_gold"],
  rough_diamond: ["rough_diamond"],
};

export const WEAPON_UPGRADE_RECIPES: Record<WeaponUpgradeId, WeaponUpgradeRecipe> = {
  forge_steel_barrel: {
    id: "forge_steel_barrel",
    tier: 1,
    name: "Reinforced Steel Barrel Kit",
    shortName: "Steel Barrel",
    tagline: "Hand-rifled coastal iron sleeve forged in the Strap Room for heavier stopping power.",
    effectLabel: "+1 Weapon Lv · +8 Power · +2 Muscle",
    ingredients: { iron: 3 },
    ingredientLabel: "3x Iron Ore",
    baseDirtyCost: 2500,
    forgeTimeSec: 180,
    lvlGain: 1,
    bonusPower: 8,
    statBonuses: { muscle: 2 },
    color: "#94a3b8",
  },
  forge_alloy_frame: {
    id: "forge_alloy_frame",
    tier: 1,
    name: "Bauxite Alloy Recoil Frame",
    shortName: "Alloy Frame",
    tagline: "Lightweight Eastern Bauxite chassis paired with iron springs for rapid street handling.",
    effectLabel: "+1 Weapon Lv · +12 Power · +3 Wheels · +2 Stealth",
    ingredients: { iron: 2, bauxite: 2 },
    ingredientLabel: "2x Iron · 2x Bauxite",
    baseDirtyCost: 4500,
    forgeTimeSec: 240,
    lvlGain: 1,
    bonusPower: 12,
    statBonuses: { wheels: 3, stealth: 2 },
    color: "#38bdf8",
  },
  forge_tactical_bore: {
    id: "forge_tactical_bore",
    tier: 2,
    name: "Gold-Inlaid Tactical Bore",
    shortName: "Tactical Bore",
    tagline: "Precision bauxite shroud balanced with Ankobra gold sights for quiet surgical strikes.",
    effectLabel: "+2 Weapon Lv · +18 Power · +4 Brains · +2 Stealth",
    ingredients: { bauxite: 2, gold: 1 },
    ingredientLabel: "2x Bauxite · 1x Gold",
    baseDirtyCost: 9000,
    forgeTimeSec: 360,
    lvlGain: 2,
    bonusPower: 18,
    statBonuses: { brains: 4, stealth: 2 },
    color: "#f59e0b",
  },
  forge_gold_trigger: {
    id: "forge_gold_trigger",
    tier: 2,
    name: "Ashanti Gold Trigger Assembly",
    shortName: "Gold Trigger",
    tagline: "Hair-trigger custom lockwork milled from reinforced iron and Obuasi gold.",
    effectLabel: "+2 Weapon Lv · +24 Power · +5 Muscle",
    ingredients: { iron: 2, gold: 2 },
    ingredientLabel: "2x Iron · 2x Gold",
    baseDirtyCost: 12000,
    forgeTimeSec: 420,
    lvlGain: 2,
    bonusPower: 24,
    statBonuses: { muscle: 5 },
    color: "#eab308",
  },
  forge_diamond_core: {
    id: "forge_diamond_core",
    tier: 2,
    name: "Birim Diamond Piercer Core",
    shortName: "Diamond Core",
    tagline: "Industrial Birim diamond-tipped breech seated in a bauxite receiver to shred heavy armor.",
    effectLabel: "+2 Weapon Lv · +32 Power · +4 Muscle · +4 Stealth",
    ingredients: { bauxite: 2, rough_diamond: 1 },
    ingredientLabel: "2x Bauxite · 1x Diamond",
    baseDirtyCost: 22000,
    forgeTimeSec: 480,
    lvlGain: 2,
    bonusPower: 32,
    statBonuses: { muscle: 4, stealth: 4 },
    color: "#a855f7",
  },
  forge_ashanti_masterwork: {
    id: "forge_ashanti_masterwork",
    tier: 3,
    name: "Ashanti 4-Metal Masterwork Kit",
    shortName: "Masterwork Kit",
    tagline: "All four mined ores forged into a sovereign Obuasi syndicate weapon overhaul.",
    effectLabel: "+3 Weapon Lv · +48 Power · +5 MUS · +4 All Stats",
    ingredients: { iron: 2, bauxite: 2, gold: 2, rough_diamond: 1 },
    ingredientLabel: "2x Iron · 2x Bauxite · 2x Gold · 1x Diamond",
    baseDirtyCost: 40000,
    forgeTimeSec: 720,
    lvlGain: 3,
    bonusPower: 48,
    statBonuses: { muscle: 5, brains: 4, wheels: 4, stealth: 4 },
    color: "#ec4899",
  },
};

export const WEAPON_UPGRADE_ORDER: WeaponUpgradeId[] = [
  "forge_steel_barrel",
  "forge_alloy_frame",
  "forge_tactical_bore",
  "forge_gold_trigger",
  "forge_diamond_core",
  "forge_ashanti_masterwork",
];

const UPGRADEABLE_SLOTS = new Set(["primary", "secondary", "melee"]);

export function isUpgradeableWeaponSlot(slot: string | null | undefined): boolean {
  return Boolean(slot && UPGRADEABLE_SLOTS.has(String(slot)));
}

function safeFinite(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function safeDirtyBigInt(v: unknown): bigint {
  if (typeof v === "bigint") return v < 0n ? 0n : v;
  const s = String(v ?? "0").trim();
  if (/^\d+$/.test(s)) {
    try { return BigInt(s); } catch { return 0n; }
  }
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0) return 0n;
  try { return BigInt(Math.floor(n)); } catch { return 0n; }
}

export function getHqForgeSlotCount(p: any): number {
  const tier = Math.max(safeFinite(p?.mansion?.level, 0), safeFinite(p?.level, 1));
  return tier >= 4 ? 4 : tier >= 2 ? 3 : 2;
}

export function ensureHqForgeSlots(p: any): HqForgeSlot[] {
  const count = getHqForgeSlotCount(p);
  const existing: any[] = Array.isArray(p?.hq_forge_slots) ? p.hq_forge_slots : [];
  const slots: HqForgeSlot[] = [];
  for (let i = 0; i < count; i++) {
    const raw = existing[i];
    const upgradeId = raw?.upgradeId && WEAPON_UPGRADE_RECIPES[raw.upgradeId as WeaponUpgradeId]
      ? (raw.upgradeId as WeaponUpgradeId)
      : null;
    if (!upgradeId) {
      slots.push({ slot: i, upgradeId: null, started: 0, end: 0, qty: 0 });
      continue;
    }
    const recipe = WEAPON_UPGRADE_RECIPES[upgradeId];
    const started = Math.max(0, safeFinite(raw.started, 0));
    const qty = Math.max(1, Math.min(5, Math.floor(safeFinite(raw.qty, 1))));
    const rawEnd = safeFinite(raw.end, started + recipe.forgeTimeSec * qty);
    const end = Math.max(started, rawEnd);
    slots.push({ slot: i, upgradeId, started, end, qty });
  }
  if (p && typeof p === "object") p.hq_forge_slots = slots;
  return slots;
}

export function getHqForgeState(p: any, nowSec = Date.now() / 1000) {
  const safeNow = safeFinite(nowSec, Date.now() / 1000);
  const count = getHqForgeSlotCount(p);
  const existing: any[] = Array.isArray(p?.hq_forge_slots) ? p.hq_forge_slots : [];
  let activeCount = 0;
  let readyCount = 0;
  let freeCount = 0;
  const slots = Array.from({ length: count }, (_, i) => {
    const raw = existing[i];
    const upgradeId = raw?.upgradeId && WEAPON_UPGRADE_RECIPES[raw.upgradeId as WeaponUpgradeId]
      ? (raw.upgradeId as WeaponUpgradeId)
      : null;
    if (!upgradeId) {
      freeCount += 1;
      return {
        slot: i,
        upgradeId: null as WeaponUpgradeId | null,
        recipe: null as WeaponUpgradeRecipe | null,
        started: 0,
        end: 0,
        qty: 0,
        remainingSec: 0,
        progress: 0,
        pct: 0,
        status: "empty" as const,
      };
    }
    const recipe = WEAPON_UPGRADE_RECIPES[upgradeId];
    const started = Math.max(0, safeFinite(raw.started, 0));
    const qty = Math.max(1, Math.min(5, Math.floor(safeFinite(raw.qty, 1))));
    const end = Math.max(started, safeFinite(raw.end, started + recipe.forgeTimeSec * qty));
    const total = Math.max(1, end - started);
    const remainingExact = Math.max(0, end - safeNow);
    const remainingSec = Math.ceil(remainingExact);
    const ready = remainingExact <= 0;
    if (ready) readyCount += 1; else activeCount += 1;
    const progress = ready ? 1 : Math.min(0.999, Math.max(0, (safeNow - started) / total));
    const pct = ready ? 100 : Math.min(99, Math.max(0, Math.floor(progress * 100)));
    return {
      slot: i,
      upgradeId,
      recipe,
      started,
      end,
      qty,
      remainingSec,
      progress,
      pct,
      status: ready ? ("ready" as const) : ("forging" as const),
    };
  });
  return { slots, activeCount, readyCount, freeCount };
}

function getAllMineSites(p: any): Array<{ stash?: Record<string, number> }> {
  const sites: Array<{ stash?: Record<string, number> }> = [];
  if (p?.mining && typeof p.mining === "object") sites.push(p.mining);
  if (p?.facility_sites?.mining && typeof p.facility_sites.mining === "object") {
    for (const s of Object.values(p.facility_sites.mining)) {
      if (s && typeof s === "object") sites.push(s as { stash?: Record<string, number> });
    }
  }
  return sites;
}

export function getAvailableMineMetals(p: any) {
  const rawByMineral: Record<string, number> = {};
  for (const site of getAllMineSites(p)) {
    if (!site.stash || typeof site.stash !== "object") continue;
    for (const [mid, rawQty] of Object.entries(site.stash)) {
      const qty = Math.max(0, Math.floor(safeFinite(rawQty, 0)));
      if (qty > 0) rawByMineral[mid] = (rawByMineral[mid] || 0) + qty;
    }
  }
  const byMetal: Record<ForgeMetalKey, number> = {
    iron: rawByMineral.iron || 0,
    bauxite: rawByMineral.bauxite || 0,
    gold: (rawByMineral.gold_dust || 0) + (rawByMineral.pit_gold || 0),
    rough_diamond: rawByMineral.rough_diamond || 0,
  };
  const total = FORGE_METAL_KEYS.reduce((acc, k) => acc + byMetal[k], 0);
  return { total, byMetal, rawByMineral };
}

export function getWeaponUpgradeCost(p: any, upgradeId: WeaponUpgradeId): number {
  const recipe = WEAPON_UPGRADE_RECIPES[upgradeId];
  if (!recipe) return 0;
  const discounted = recipe.tier === 1
    ? safeFinite(p?.mansion?.level ?? p?.level, 0) >= 2
    : safeFinite(p?.facilities?.armoury, 0) >= 1;
  return discounted ? Math.round(recipe.baseDirtyCost * 0.75) : recipe.baseDirtyCost;
}

export function hasMetalsForWeaponUpgrade(
  metals: ReturnType<typeof getAvailableMineMetals>,
  recipe: WeaponUpgradeRecipe,
  qty = 1
): { ok: boolean; missing: Array<{ metal: ForgeMetalKey; need: number; have: number }> } {
  const safeQty = Math.max(1, Math.floor(safeFinite(qty, 1)));
  const missing: Array<{ metal: ForgeMetalKey; need: number; have: number }> = [];
  for (const [metal, req] of Object.entries(recipe.ingredients) as Array<[ForgeMetalKey, number]>) {
    const need = Math.max(0, Math.floor(req || 0)) * safeQty;
    const have = Math.max(0, Math.floor(metals.byMetal[metal] || 0));
    if (have < need) missing.push({ metal, need, have });
  }
  return { ok: missing.length === 0, missing };
}

export function consumeMineMetalsForRecipe(p: any, recipe: WeaponUpgradeRecipe, qty = 1): Record<string, number> {
  const safeQty = Math.max(1, Math.floor(safeFinite(qty, 1)));
  const metals = getAvailableMineMetals(p);
  const check = hasMetalsForWeaponUpgrade(metals, recipe, safeQty);
  if (!check.ok) {
    const desc = check.missing
      .map((m) => `${m.need}x ${FORGE_METAL_LABELS[m.metal]} (have ${m.have})`)
      .join(", ");
    throw new Error(`Needs ${desc} from Obuasi Gold Mine`);
  }
  const sites = getAllMineSites(p);
  const used: Record<string, number> = {};
  for (const [metal, req] of Object.entries(recipe.ingredients) as Array<[ForgeMetalKey, number]>) {
    let remaining = Math.max(0, Math.floor(req || 0)) * safeQty;
    if (remaining <= 0) continue;
    for (const sourceId of METAL_SOURCE_IDS[metal]) {
      if (remaining <= 0) break;
      for (const site of sites) {
        if (remaining <= 0) break;
        const avail = Math.max(0, Math.floor(safeFinite(site.stash?.[sourceId], 0)));
        if (avail <= 0) continue;
        const take = Math.min(avail, remaining);
        if (!site.stash) site.stash = {};
        site.stash[sourceId] = avail - take;
        if (site.stash[sourceId] <= 0) delete site.stash[sourceId];
        used[sourceId] = (used[sourceId] || 0) + take;
        remaining -= take;
      }
    }
    if (remaining > 0) {
      throw new Error(`Insufficient ${FORGE_METAL_LABELS[metal]} in Mining stash`);
    }
  }
  return used;
}

export function getWeaponUpgradeStatus(p: any) {
  const metals = getAvailableMineMetals(p);
  const dirtyCash = safeDirtyBigInt(p?.dirty);
  return WEAPON_UPGRADE_ORDER.map((id) => {
    const recipe = WEAPON_UPGRADE_RECIPES[id];
    const dirtyCost = getWeaponUpgradeCost(p, id);
    const stock = Math.max(0, Math.floor(safeFinite(p?.inv?.[id], 0)));
    const check = hasMetalsForWeaponUpgrade(metals, recipe, 1);
    const hasMetals = check.ok;
    const hasCash = dirtyCash >= BigInt(Math.max(0, Math.floor(dirtyCost)));
    const ingredientChecks = (Object.entries(recipe.ingredients) as Array<[ForgeMetalKey, number]>).map(([metal, need]) => ({
      metal,
      label: FORGE_METAL_LABELS[metal],
      need,
      have: Math.max(0, Math.floor(metals.byMetal[metal] || 0)),
      ok: Math.max(0, Math.floor(metals.byMetal[metal] || 0)) >= need,
    }));
    return {
      ...recipe,
      dirtyCost,
      stock,
      hasMetals,
      hasCash,
      canCraft: hasMetals && hasCash,
      ingredientChecks,
    };
  });
}
