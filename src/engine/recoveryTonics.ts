export type MedicinalHerbId = "herb_ginger" | "herb_moringa" | "herb_hibiscus" | "herb_prekese";

export type TonicId =
  | "jollof_herb_tonic"
  | "ginger_fire_brew"
  | "moringa_iron_broth"
  | "sobolo_trauma_elixir"
  | "crimson_sobolo_cool"
  | "prekese_kingpin_elixir";

export interface TonicTimedBuff {
  id: string;
  name: string;
  category: string;
  statLabel: string;
  durationSec: number;
  buff: Record<string, number>;
}

export interface RecoveryTonicRecipe {
  id: TonicId;
  tier: 1 | 2 | 3;
  name: string;
  shortName: string;
  tagline: string;
  effectLabel: string;
  herbQty: number;
  allowedStrains: MedicinalHerbId[];
  ingredients?: Partial<Record<MedicinalHerbId, number>>;
  ingredientLabel: string;
  baseJollofCost: number;
  brewTimeSec: number;
  moraleGain: number;
  clinicSlashPct: number;
  instantDischargeThresholdSec: number;
  hpRestorePct: number;
  minHpRestore: number;
  heatDrop?: number;
  timedBuff?: TonicTimedBuff;
}

export interface TonicBrewSlot {
  slot: number;
  tonicId: TonicId | null;
  started: number;
  end: number;
  qty: number;
}

export const MEDICINAL_HERB_IDS = ["herb_ginger", "herb_moringa", "herb_hibiscus", "herb_prekese"] as const;
export const PREMIUM_MEDICINAL_HERB_IDS = ["herb_hibiscus", "herb_prekese"] as const;
export const MEDICINAL_HERB_SET = new Set<string>(MEDICINAL_HERB_IDS);

export const HERB_SHORT_LABELS: Record<MedicinalHerbId, string> = {
  herb_ginger: "Ginger",
  herb_moringa: "Moringa",
  herb_hibiscus: "Sobolo Petal",
  herb_prekese: "Prekese",
};

export function isMedicinalHerbId(id: string | null | undefined): boolean {
  return Boolean(id && MEDICINAL_HERB_SET.has(String(id)));
}

export const RECOVERY_TONIC_RECIPES: Record<TonicId, RecoveryTonicRecipe> = {
  jollof_herb_tonic: {
    id: "jollof_herb_tonic",
    tier: 1,
    name: "Jollof & Herbal Recovery Tonic",
    shortName: "Herbal Tonic",
    tagline: "Simmered Compound Jollof broth infused with farm-grown medicinal herbs.",
    effectLabel: "+110+ HP (50% missing) · -50% Clinic time · +25 Morale",
    herbQty: 3,
    allowedStrains: [...MEDICINAL_HERB_IDS],
    ingredientLabel: "3x Any Herb",
    baseJollofCost: 350,
    brewTimeSec: 180,
    moraleGain: 25,
    clinicSlashPct: 0.5,
    instantDischargeThresholdSec: 1200,
    hpRestorePct: 0.5,
    minHpRestore: 110,
  },
  ginger_fire_brew: {
    id: "ginger_fire_brew",
    tier: 1,
    name: "Akwapim Ginger Fire Brew",
    shortName: "Ginger Fire",
    tagline: "Fiery Akwapim Ginger steeped with Moringa leaf for crew aggression and street hustle speed.",
    effectLabel: "+100 HP · +15% Combat Power & +20% Hustle (15m)",
    herbQty: 3,
    allowedStrains: ["herb_ginger", "herb_moringa"],
    ingredients: { herb_ginger: 2, herb_moringa: 1 },
    ingredientLabel: "2x Ginger · 1x Moringa",
    baseJollofCost: 550,
    brewTimeSec: 240,
    moraleGain: 20,
    clinicSlashPct: 0.35,
    instantDischargeThresholdSec: 900,
    hpRestorePct: 0.35,
    minHpRestore: 100,
    timedBuff: {
      id: "tonic_ginger_fire",
      name: "Ginger Fire Brew",
      category: "tonic_combat",
      statLabel: "+15% Combat Power · +20% Hustle Income",
      durationSec: 900,
      buff: { combat_power_pct: 0.15, hustle_income_pct: 0.2 },
    },
  },
  moringa_iron_broth: {
    id: "moringa_iron_broth",
    tier: 2,
    name: "Moringa & Prekese Iron Broth",
    shortName: "Iron Broth",
    tagline: "Dense Accra Moringa simmered with Ashanti Prekese pods to fortify base defense and steady nerves.",
    effectLabel: "+180+ HP (65%) · +80 Raid Defence & -20% Heat (20m)",
    herbQty: 3,
    allowedStrains: ["herb_moringa", "herb_prekese"],
    ingredients: { herb_moringa: 2, herb_prekese: 1 },
    ingredientLabel: "2x Moringa · 1x Prekese",
    baseJollofCost: 1100,
    brewTimeSec: 300,
    moraleGain: 30,
    clinicSlashPct: 0.65,
    instantDischargeThresholdSec: 1800,
    hpRestorePct: 0.65,
    minHpRestore: 180,
    timedBuff: {
      id: "tonic_moringa_iron",
      name: "Moringa Iron Broth",
      category: "tonic_defense",
      statLabel: "+80 Raid Defence · -20% Heat Gain",
      durationSec: 1200,
      buff: { raid_defence_flat: 80, heat_reduction_pct: 0.2 },
    },
  },
  sobolo_trauma_elixir: {
    id: "sobolo_trauma_elixir",
    tier: 2,
    name: "Spiced Sobolo Trauma Elixir",
    shortName: "Sobolo Elixir",
    tagline: "Concentrated Zongo Sobolo Petals & Ashanti Prekese Pods brewed in the Compound Kitchen.",
    effectLabel: "Instant Full HP · Clinic discharge · +40 Morale",
    herbQty: 2,
    allowedStrains: [...PREMIUM_MEDICINAL_HERB_IDS],
    ingredientLabel: "2x Premium Herb",
    baseJollofCost: 900,
    brewTimeSec: 420,
    moraleGain: 40,
    clinicSlashPct: 1.0,
    instantDischargeThresholdSec: Number.MAX_SAFE_INTEGER,
    hpRestorePct: 1.0,
    minHpRestore: 350,
  },
  crimson_sobolo_cool: {
    id: "crimson_sobolo_cool",
    tier: 2,
    name: "Crimson Sobolo Heat Cooler",
    shortName: "Sobolo Cooler",
    tagline: "Chilled Zongo Sobolo Petals spiced with Akwapim Ginger to cool police heat and speed up front washes.",
    effectLabel: "-12 Heat now · +25% Wash Speed & -25% Heat (20m)",
    herbQty: 3,
    allowedStrains: ["herb_hibiscus", "herb_ginger"],
    ingredients: { herb_hibiscus: 2, herb_ginger: 1 },
    ingredientLabel: "2x Sobolo · 1x Ginger",
    baseJollofCost: 1250,
    brewTimeSec: 360,
    moraleGain: 25,
    clinicSlashPct: 0.5,
    instantDischargeThresholdSec: 1200,
    hpRestorePct: 0.45,
    minHpRestore: 120,
    heatDrop: 12,
    timedBuff: {
      id: "tonic_crimson_sobolo",
      name: "Crimson Sobolo Cooler",
      category: "tonic_launder",
      statLabel: "+25% Launder Speed · -25% Heat Gain",
      durationSec: 1200,
      buff: { launder_speed_pct: 0.25, heat_reduction_pct: 0.25 },
    },
  },
  prekese_kingpin_elixir: {
    id: "prekese_kingpin_elixir",
    tier: 3,
    name: "Ashanti 4-Herb Kingpin Elixir",
    shortName: "Kingpin Elixir",
    tagline: "All four medicinal farm herbs reduced into a royal Obuasi apothecary blend for peak syndicate raids.",
    effectLabel: "Full HP & Discharge · +25% Power & +20% Heist (25m)",
    herbQty: 5,
    allowedStrains: [...MEDICINAL_HERB_IDS],
    ingredients: { herb_ginger: 1, herb_moringa: 1, herb_hibiscus: 1, herb_prekese: 2 },
    ingredientLabel: "1x Ginger · 1x Moringa · 1x Sobolo · 2x Prekese",
    baseJollofCost: 2400,
    brewTimeSec: 600,
    moraleGain: 50,
    clinicSlashPct: 1.0,
    instantDischargeThresholdSec: Number.MAX_SAFE_INTEGER,
    hpRestorePct: 1.0,
    minHpRestore: 500,
    timedBuff: {
      id: "tonic_kingpin_elixir",
      name: "Kingpin 4-Herb Elixir",
      category: "tonic_master",
      statLabel: "+25% Combat Power · +20% Heist Payout · -15% Heist Time",
      durationSec: 1500,
      buff: { combat_power_pct: 0.25, heist_reward_pct: 0.2, heist_speed_reduction: 0.15 },
    },
  },
};

export const TONIC_RECIPE_ORDER: TonicId[] = [
  "jollof_herb_tonic",
  "ginger_fire_brew",
  "moringa_iron_broth",
  "sobolo_trauma_elixir",
  "crimson_sobolo_cool",
  "prekese_kingpin_elixir",
];

function safeFinite(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function safeCleanBigInt(v: unknown): bigint {
  if (typeof v === "bigint") return v < 0n ? 0n : v;
  const s = String(v ?? "0").trim();
  if (/^\d+$/.test(s)) {
    try { return BigInt(s); } catch { return 0n; }
  }
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0) return 0n;
  try { return BigInt(Math.floor(n)); } catch { return 0n; }
}

export function getJollofBrewPotCount(p: any): number {
  const tier = Math.max(safeFinite(p?.mansion?.level, 0), safeFinite(p?.level, 1));
  return tier >= 4 ? 4 : tier >= 2 ? 3 : 2;
}

export function ensureJollofBrews(p: any): TonicBrewSlot[] {
  const count = getJollofBrewPotCount(p);
  const existing: any[] = Array.isArray(p?.jollof_brews) ? p.jollof_brews : [];
  const pots: TonicBrewSlot[] = [];
  for (let i = 0; i < count; i++) {
    const raw = existing[i];
    const tonicId = raw?.tonicId && RECOVERY_TONIC_RECIPES[raw.tonicId as TonicId] ? (raw.tonicId as TonicId) : null;
    if (!tonicId) {
      pots.push({ slot: i, tonicId: null, started: 0, end: 0, qty: 0 });
      continue;
    }
    const recipe = RECOVERY_TONIC_RECIPES[tonicId];
    const started = Math.max(0, safeFinite(raw.started, 0));
    const qty = Math.max(1, Math.min(5, Math.floor(safeFinite(raw.qty, 1))));
    const rawEnd = safeFinite(raw.end, started + recipe.brewTimeSec * qty);
    const end = Math.max(started, rawEnd);
    pots.push({ slot: i, tonicId, started, end, qty });
  }
  if (p && typeof p === "object") p.jollof_brews = pots;
  return pots;
}

export function getJollofBrewState(p: any, nowSec = Date.now() / 1000) {
  const safeNow = safeFinite(nowSec, Date.now() / 1000);
  const count = getJollofBrewPotCount(p);
  const existing: any[] = Array.isArray(p?.jollof_brews) ? p.jollof_brews : [];
  let activeCount = 0;
  let readyCount = 0;
  let freeCount = 0;
  const pots = Array.from({ length: count }, (_, i) => {
    const raw = existing[i];
    const tonicId = raw?.tonicId && RECOVERY_TONIC_RECIPES[raw.tonicId as TonicId] ? (raw.tonicId as TonicId) : null;
    if (!tonicId) {
      freeCount += 1;
      return { slot: i, tonicId: null as TonicId | null, recipe: null as RecoveryTonicRecipe | null, started: 0, end: 0, qty: 0, remainingSec: 0, progress: 0, pct: 0, status: "empty" as const };
    }
    const recipe = RECOVERY_TONIC_RECIPES[tonicId];
    const started = Math.max(0, safeFinite(raw.started, 0));
    const qty = Math.max(1, Math.min(5, Math.floor(safeFinite(raw.qty, 1))));
    const end = Math.max(started, safeFinite(raw.end, started + recipe.brewTimeSec * qty));
    const total = Math.max(1, end - started);
    const remainingExact = Math.max(0, end - safeNow);
    const remainingSec = Math.ceil(remainingExact);
    const ready = remainingExact <= 0;
    if (ready) readyCount += 1; else activeCount += 1;
    const progress = ready ? 1 : Math.min(0.999, Math.max(0, (safeNow - started) / total));
    const pct = ready ? 100 : Math.min(99, Math.max(0, Math.floor(progress * 100)));
    return { slot: i, tonicId, recipe, started, end, qty, remainingSec, progress, pct, status: ready ? ("ready" as const) : ("brewing" as const) };
  });
  return { pots, activeCount, readyCount, freeCount };
}

function getAllFarmSites(p: any): Array<{ stash?: Record<string, number> }> {
  const sites: Array<{ stash?: Record<string, number> }> = [];
  if (p?.farm && typeof p.farm === "object") sites.push(p.farm);
  if (p?.facility_sites?.farm && typeof p.facility_sites.farm === "object") {
    for (const s of Object.values(p.facility_sites.farm)) {
      if (s && typeof s === "object") sites.push(s as { stash?: Record<string, number> });
    }
  }
  return sites;
}

export function getAvailableFarmHerbs(p: any) {
  const byStrain: Record<string, number> = {};
  for (const site of getAllFarmSites(p)) {
    if (!site.stash || typeof site.stash !== "object") continue;
    for (const [strain, rawQty] of Object.entries(site.stash)) {
      if (!MEDICINAL_HERB_SET.has(strain)) continue;
      const qty = Math.max(0, Math.floor(safeFinite(rawQty, 0)));
      if (qty > 0) byStrain[strain] = (byStrain[strain] || 0) + qty;
    }
  }
  const total = MEDICINAL_HERB_IDS.reduce((acc, s) => acc + (byStrain[s] || 0), 0);
  const premiumTotal = PREMIUM_MEDICINAL_HERB_IDS.reduce((acc, s) => acc + (byStrain[s] || 0), 0);
  return { total, standardTotal: Math.max(0, total - premiumTotal), premiumTotal, byStrain };
}

export function getTonicJollofCost(p: any, tonicId: TonicId): number {
  const recipe = RECOVERY_TONIC_RECIPES[tonicId];
  if (!recipe) return 0;
  const discounted = recipe.tier === 1
    ? safeFinite(p?.mansion?.level ?? p?.level, 0) >= 2
    : safeFinite(p?.facilities?.infirmary, 0) >= 1;
  return discounted ? Math.round(recipe.baseJollofCost * 0.5) : recipe.baseJollofCost;
}

export function hasHerbsForTonicRecipe(
  herbs: ReturnType<typeof getAvailableFarmHerbs>,
  recipe: RecoveryTonicRecipe,
  qty = 1
): { ok: boolean; missing: Array<{ herbId: MedicinalHerbId; need: number; have: number }> } {
  const safeQty = Math.max(1, Math.floor(safeFinite(qty, 1)));
  if (recipe.ingredients) {
    const missing: Array<{ herbId: MedicinalHerbId; need: number; have: number }> = [];
    for (const [herbId, req] of Object.entries(recipe.ingredients) as Array<[MedicinalHerbId, number]>) {
      const need = Math.max(0, Math.floor(req || 0)) * safeQty;
      const have = Math.max(0, Math.floor(herbs.byStrain?.[herbId] || 0));
      if (have < need) missing.push({ herbId, need, have });
    }
    return { ok: missing.length === 0, missing };
  }
  const poolAvail = recipe.id === "sobolo_trauma_elixir" ? herbs.premiumTotal : herbs.total;
  const need = recipe.herbQty * safeQty;
  return { ok: poolAvail >= need, missing: [] };
}

export function consumeFarmHerbs(p: any, qtyNeeded: number, allowedStrains: readonly string[]): Record<string, number> {
  const sites = getAllFarmSites(p);
  let remaining = Math.max(0, Math.floor(safeFinite(qtyNeeded, 0)));
  const used: Record<string, number> = {};
  for (const strain of allowedStrains) {
    if (!MEDICINAL_HERB_SET.has(strain) || remaining <= 0) continue;
    for (const site of sites) {
      if (remaining <= 0) break;
      const avail = Math.max(0, Math.floor(safeFinite(site.stash?.[strain], 0)));
      if (avail <= 0) continue;
      const take = Math.min(avail, remaining);
      if (!site.stash) site.stash = {};
      site.stash[strain] = avail - take;
      if (site.stash[strain] <= 0) delete site.stash[strain];
      used[strain] = (used[strain] || 0) + take;
      remaining -= take;
    }
  }
  if (remaining > 0) {
    throw new Error("Insufficient medicinal herbs in Farm stash (weed & contraband cannot be used for tonics)");
  }
  return used;
}

export function consumeFarmHerbsForRecipe(p: any, recipe: RecoveryTonicRecipe, qty = 1): Record<string, number> {
  const safeQty = Math.max(1, Math.floor(safeFinite(qty, 1)));
  if (!recipe.ingredients) {
    return consumeFarmHerbs(p, recipe.herbQty * safeQty, recipe.allowedStrains);
  }
  const herbs = getAvailableFarmHerbs(p);
  const check = hasHerbsForTonicRecipe(herbs, recipe, safeQty);
  if (!check.ok) {
    const desc = check.missing
      .map((m) => `${m.need}x ${HERB_SHORT_LABELS[m.herbId]} (have ${m.have})`)
      .join(", ");
    throw new Error(`Needs ${desc} from your Farm`);
  }
  const used: Record<string, number> = {};
  for (const [herbId, req] of Object.entries(recipe.ingredients) as Array<[MedicinalHerbId, number]>) {
    const need = Math.max(0, Math.floor(req || 0)) * safeQty;
    if (need <= 0) continue;
    const partial = consumeFarmHerbs(p, need, [herbId]);
    for (const [k, v] of Object.entries(partial)) {
      used[k] = (used[k] || 0) + v;
    }
  }
  return used;
}

export function calcTonicHealAmount(tonicId: TonicId, hp: number, maxHp: number): number {
  const recipe = RECOVERY_TONIC_RECIPES[tonicId];
  if (!recipe) return 0;
  const safeMax = Math.max(1, Math.round(safeFinite(maxHp, 330)));
  const safeHp = Math.max(0, Math.min(safeMax, Math.round(safeFinite(hp, safeMax))));
  const missing = Math.max(0, safeMax - safeHp);
  if (missing <= 0) return 0;
  if (recipe.hpRestorePct >= 1) return missing;
  return Math.min(missing, Math.max(recipe.minHpRestore || 110, Math.ceil(missing * (recipe.hpRestorePct || 0.5))));
}

export function getRecoveryTonicStatus(p: any) {
  const herbs = getAvailableFarmHerbs(p);
  const cleanCash = safeCleanBigInt(p?.clean);
  return TONIC_RECIPE_ORDER.map((id) => {
    const recipe = RECOVERY_TONIC_RECIPES[id];
    const jollofCost = getTonicJollofCost(p, id);
    const herbAvail = recipe.id === "sobolo_trauma_elixir" ? herbs.premiumTotal : herbs.total;
    const stock = Math.max(0, Math.floor(safeFinite(p?.inv?.[id], 0)));
    const check = hasHerbsForTonicRecipe(herbs, recipe, 1);
    const hasHerbs = check.ok;
    const hasCash = cleanCash >= BigInt(Math.max(0, Math.floor(jollofCost)));
    const ingredientChecks = recipe.ingredients
      ? (Object.entries(recipe.ingredients) as Array<[MedicinalHerbId, number]>).map(([herbId, need]) => ({
          herbId,
          label: HERB_SHORT_LABELS[herbId],
          need,
          have: Math.max(0, Math.floor(herbs.byStrain?.[herbId] || 0)),
          ok: Math.max(0, Math.floor(herbs.byStrain?.[herbId] || 0)) >= need,
        }))
      : null;
    return {
      ...recipe,
      jollofCost,
      herbAvail,
      stock,
      hasHerbs,
      hasCash,
      canCraft: hasHerbs && hasCash,
      ingredientChecks,
    };
  });
}
