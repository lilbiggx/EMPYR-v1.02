import { METHLAB_PRODUCTS, type MethProduct } from "../data/gameData";

export type FarmWeedKey = "wee" | "kush" | "miraa" | "shrooms" | "lotus" | "poppy" | "coca";

export const FARM_WEED_KEYS: readonly FarmWeedKey[] = [
  "wee",
  "kush",
  "miraa",
  "shrooms",
  "lotus",
  "poppy",
  "coca",
] as const;

export const FARM_WEED_LABELS: Record<FarmWeedKey, string> = {
  wee: "Kumasi Wee",
  kush: "Osu Kush",
  miraa: "Zongo Miraa",
  shrooms: "Forest Shrooms",
  lotus: "Blue Lotus",
  poppy: "Red Poppy",
  coca: "Hills Coca",
};

export const FARM_WEED_SHORT_LABELS: Record<FarmWeedKey, string> = {
  wee: "Wee",
  kush: "Kush",
  miraa: "Miraa",
  shrooms: "Shrooms",
  lotus: "Lotus",
  poppy: "Poppy",
  coca: "Coca",
};

export const FARM_WEED_COLOR_CLASSES: Record<FarmWeedKey, string> = {
  wee: "text-emerald-300",
  kush: "text-lime-300",
  miraa: "text-teal-300",
  shrooms: "text-amber-300",
  lotus: "text-sky-300",
  poppy: "text-rose-300",
  coca: "text-fuchsia-300",
};

export interface FarmWeedSupply {
  total: number;
  byCrop: Record<FarmWeedKey, number>;
}

export interface MethIngredientCheck {
  metal: string;
  label: string;
  need: number;
  have: number;
  ok: boolean;
}

function getAllFarmStashes(p: any): Record<string, number>[] {
  const stashes: Record<string, number>[] = [];
  if (p?.farm?.stash && typeof p.farm.stash === "object") {
    stashes.push(p.farm.stash);
  }
  const siteMap = p?.facility_sites?.farm;
  if (siteMap && typeof siteMap === "object") {
    for (const site of Object.values(siteMap)) {
      if (site && typeof site === "object" && (site as any).stash && typeof (site as any).stash === "object") {
        stashes.push((site as any).stash);
      }
    }
  }
  return stashes;
}

export function getAvailableFarmWeed(p: any): FarmWeedSupply {
  const byCrop: Record<FarmWeedKey, number> = {
    wee: 0,
    kush: 0,
    miraa: 0,
    shrooms: 0,
    lotus: 0,
    poppy: 0,
    coca: 0,
  };
  let total = 0;
  for (const stash of getAllFarmStashes(p)) {
    for (const key of FARM_WEED_KEYS) {
      const qty = Math.max(0, Math.floor(Number(stash[key] || 0)));
      byCrop[key] += qty;
      total += qty;
    }
  }
  return { total, byCrop };
}

export function getMethIngredientChecks(
  supply: FarmWeedSupply,
  prod: Pick<MethProduct, "ingredients">
): MethIngredientCheck[] {
  const entries = Object.entries(prod.ingredients || {});
  return entries.map(([key, rawNeed]) => {
    const need = Math.max(1, Math.floor(Number(rawNeed || 0)));
    const cropKey = key as FarmWeedKey;
    const have = Math.max(0, Math.floor(Number(supply.byCrop[cropKey] || 0)));
    return {
      metal: key,
      label: FARM_WEED_SHORT_LABELS[cropKey] || key,
      need,
      have,
      ok: have >= need,
    };
  });
}

export function hasFarmWeedForMeth(
  supply: FarmWeedSupply,
  prod: Pick<MethProduct, "ingredients">,
  qty = 1
): { ok: boolean; missing: { key: FarmWeedKey; label: string; need: number; have: number }[] } {
  const mult = Math.max(1, Math.floor(Number(qty || 1)));
  const missing: { key: FarmWeedKey; label: string; need: number; have: number }[] = [];
  for (const [key, rawNeed] of Object.entries(prod.ingredients || {})) {
    const cropKey = key as FarmWeedKey;
    const need = Math.max(1, Math.floor(Number(rawNeed || 0))) * mult;
    const have = Math.max(0, Math.floor(Number(supply.byCrop[cropKey] || 0)));
    if (have < need) {
      missing.push({
        key: cropKey,
        label: FARM_WEED_LABELS[cropKey] || key,
        need,
        have,
      });
    }
  }
  return { ok: missing.length === 0, missing };
}

export function maxMethBatchesFromWeed(
  supply: FarmWeedSupply,
  prod: Pick<MethProduct, "ingredients">
): number {
  const entries = Object.entries(prod.ingredients || {});
  if (entries.length === 0) return Infinity;
  let maxBatches = Infinity;
  for (const [key, rawNeed] of entries) {
    const need = Math.max(1, Math.floor(Number(rawNeed || 0)));
    const have = Math.max(0, Math.floor(Number(supply.byCrop[key as FarmWeedKey] || 0)));
    maxBatches = Math.min(maxBatches, Math.floor(have / need));
  }
  return Number.isFinite(maxBatches) ? Math.max(0, maxBatches) : 0;
}

export function consumeFarmWeedForMeth(
  p: any,
  prod: Pick<MethProduct, "ingredients" | "name">,
  qty = 1
): Record<string, number> {
  const mult = Math.max(1, Math.floor(Number(qty || 1)));
  const supply = getAvailableFarmWeed(p);
  const check = hasFarmWeedForMeth(supply, prod, mult);
  if (!check.ok) {
    const first = check.missing[0];
    throw new Error(
      `Needs ${first.need}x ${first.label} (have ${first.have}) from Herbal Farmstead to cook ${prod.name}`
    );
  }
  const stashes = getAllFarmStashes(p);
  const consumed: Record<string, number> = {};
  for (const [key, rawNeed] of Object.entries(prod.ingredients || {})) {
    let remaining = Math.max(1, Math.floor(Number(rawNeed || 0))) * mult;
    consumed[key] = remaining;
    for (const stash of stashes) {
      if (remaining <= 0) break;
      const avail = Math.max(0, Math.floor(Number(stash[key] || 0)));
      if (avail <= 0) continue;
      const take = Math.min(avail, remaining);
      stash[key] = avail - take;
      remaining -= take;
    }
  }
  return consumed;
}

export function getMethSynthesisProducts(p: any, purityLvl: number, forexMult: number) {
  const supply = getAvailableFarmWeed(p);
  const rawDirty = String(p?.dirty ?? "0").trim().split(".")[0];
  const dirtyCash = /^-?\d+$/.test(rawDirty) ? BigInt(rawDirty) : 0n;
  return METHLAB_PRODUCTS.map((prod) => {
    const ingredientChecks = getMethIngredientChecks(supply, prod);
    const hasCrops = ingredientChecks.every((c) => c.ok);
    const hasCash = dirtyCash >= BigInt(Math.max(0, Math.floor(prod.costDirty)));
    return {
      id: prod.id,
      tier: prod.tier,
      name: prod.name,
      shortName: prod.shortName,
      badgeText: `T${prod.tier}`,
      costDirty: prod.costDirty,
      durationSec: prod.cookTime,
      yieldMin: prod.yieldMin,
      yieldMax: prod.yieldMax,
      unitRate: Math.floor(prod.sellPriceClean * (1 + purityLvl * 0.15) * forexMult),
      heat: prod.heat,
      color: prod.color,
      ingredients: prod.ingredients,
      ingredientChecks,
      canCraft: hasCrops && hasCash,
    };
  });
}
