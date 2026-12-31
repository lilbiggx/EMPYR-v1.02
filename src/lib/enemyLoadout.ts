import { CREW_STAT_MAX, GEAR, GEAR_MAP, type GearItem } from "../data/gameData";

export const CORPSE_LOOT_CHANCE = 0.2;
export const ENEMY_LOADOUT_SLOTS = [
  "hat",
  "top",
  "bottom",
  "shoes",
  "melee",
  "primary",
  "secondary",
] as const;

export const ENEMY_UI_SLOT_ORDER = [
  "primary",
  "secondary",
  "melee",
  "hat",
  "top",
  "bottom",
  "shoes",
] as const;

export type EnemyLoadoutSlot = (typeof ENEMY_LOADOUT_SLOTS)[number];
export type EnemyLoadout = Partial<Record<EnemyLoadoutSlot, GearItem>>;
export type EnemyArchetype = "enforcer" | "driver" | "hacker" | "infiltrator";
export type EnemyRarity = "common" | "rare" | "legendary";
export type EnemyCategory =
  | "rival_don"
  | "rival_general"
  | "area_don"
  | "racket"
  | "elite_bounty"
  | "assassin_contract"
  | "daily_contract"
  | "heist_security"
  | "heist_ambush"
  | "roguelike_guard"
  | "raid"
  | "turf_defense"
  | "story_boss"
  | "offline_rival"
  | "pve";

export interface EnemyStats {
  muscle: number;
  brains: number;
  wheels: number;
  stealth: number;
}

export interface EnemyCombatTrait {
  id: string;
  name: string;
  kind: "strength" | "flaw";
  atkMult: number;
  defMult: number;
  statKey?: keyof EnemyStats;
  statDelta?: number;
  summary: string;
}

export interface EnemyLook {
  skin: string;
  hair: string;
  hairColor: string;
  facial: string;
  glasses: string;
  outfit: { top: string; bottom: string; shoes: string };
  accessory: string;
}

export interface EnemyProfile {
  id: string;
  name: string;
  title: string;
  category: EnemyCategory;
  level: number;
  rarity: EnemyRarity;
  archetype: EnemyArchetype;
  morale: number;
  baseStats: EnemyStats;
  statMods: EnemyStats;
  stats: EnemyStats;
  loadout: EnemyLoadout;
  tier: number;
  power: number;
  attack: number;
  defense: number;
  maxHp: number;
  gearPower: number;
  gearDefense: number;
  hasArmor: boolean;
  combatTraits: EnemyCombatTrait[];
  atkMult: number;
  defMult: number;
  look: EnemyLook;
  gender: "male" | "female";
}

export interface BuildEnemyProfileOptions {
  id: string;
  name?: string;
  title?: string;
  category?: EnemyCategory;
  power: number;
  tier?: number;
  level?: number;
  role?: string;
  archetype?: EnemyArchetype;
  homeRoom?: string;
  traits?: string[];
  signatureWeaponId?: string | null;
  existingLoadout?: Record<string, any> | null;
  isBoss?: boolean;
  isElite?: boolean;
  morale?: number;
  gender?: "male" | "female";
  look?: Partial<EnemyLook> | null;
}

const WEAPON_SLOTS: ReadonlySet<string> = new Set(["melee", "primary", "secondary"]);
const ARMOR_SLOTS: ReadonlySet<string> = new Set(["hat", "top", "bottom", "shoes"]);

const GEAR_BY_SLOT: Record<EnemyLoadoutSlot, GearItem[]> = {
  hat: [],
  top: [],
  bottom: [],
  shoes: [],
  melee: [],
  primary: [],
  secondary: [],
};

for (const item of GEAR) {
  const slot = item.slot as EnemyLoadoutSlot;
  if (slot in GEAR_BY_SLOT) {
    GEAR_BY_SLOT[slot].push(item);
  }
}

const ENEMY_STRENGTH_TRAITS: EnemyCombatTrait[] = [
  { id: "iron_jaw", name: "Iron Jaw", kind: "strength", atkMult: 1.0, defMult: 1.12, statKey: "muscle", statDelta: 2, summary: "+12% DEF · +2 MUS" },
  { id: "heavy_hitter", name: "Heavy Hitter", kind: "strength", atkMult: 1.12, defMult: 1.0, statKey: "muscle", statDelta: 2, summary: "+12% ATK · +2 MUS" },
  { id: "deadeye", name: "Deadeye", kind: "strength", atkMult: 1.10, defMult: 1.0, statKey: "brains", statDelta: 2, summary: "+10% ATK · +2 BRN" },
  { id: "ghost_step", name: "Ghost Step", kind: "strength", atkMult: 1.05, defMult: 1.08, statKey: "stealth", statDelta: 2, summary: "+8% DEF · +2 STL" },
  { id: "quick_draw", name: "Quick Draw", kind: "strength", atkMult: 1.09, defMult: 1.04, statKey: "wheels", statDelta: 2, summary: "+9% ATK · +2 WHL" },
  { id: "tactician", name: "Tactician", kind: "strength", atkMult: 1.06, defMult: 1.08, statKey: "brains", statDelta: 2, summary: "+6% ATK · +8% DEF" },
];

const ENEMY_FLAW_TRAITS: EnemyCombatTrait[] = [
  { id: "loose_cannon", name: "Loose Cannon", kind: "flaw", atkMult: 1.06, defMult: 0.92, statKey: "stealth", statDelta: -1, summary: "+6% ATK · -8% DEF" },
  { id: "loudmouth", name: "Loudmouth", kind: "flaw", atkMult: 1.0, defMult: 0.96, statKey: "stealth", statDelta: -2, summary: "-2 STL · Telegraphs moves" },
  { id: "slow_reloader", name: "Slow Reloader", kind: "flaw", atkMult: 0.95, defMult: 1.02, statKey: "wheels", statDelta: -1, summary: "-5% ATK · -1 WHL" },
  { id: "greedy_eyes", name: "Greedy Eyes", kind: "flaw", atkMult: 1.02, defMult: 0.95, statKey: "brains", statDelta: -1, summary: "-5% DEF · Higher loot" },
];

const ENEMY_SKINS = ["#4a2a18", "#5a351e", "#6e4228", "#7d4f32", "#3e2214"];
const ENEMY_HAIRS_M = ["fade", "dreads", "cornrows", "bald", "spiky"];
const ENEMY_HAIRS_F = ["braids", "cornrows", "dreads", "ponytail", "afro"];
const ENEMY_FACIALS = ["none", "goatee", "stubble", "beard"];
const ENEMY_GLASSES = ["none", "shades", "gold_rims", "visor"];
const ENEMY_TOPS = ["#991b1b", "#1e293b", "#7c2d12", "#3b0764", "#14532d", "#18181b", "#b45309"];
const ENEMY_BOTTOMS = ["#18181b", "#1f2937", "#27272a", "#172554"];
const ENEMY_ACCESSORIES = ["gold_chain", "bandana", "tactical_comms", "none"];

export function getAnyGearDef(id?: string | null): GearItem | null {
  if (!id) return null;
  return GEAR_MAP[id] || null;
}

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function inferTierFromPower(power: number): number {
  if (power >= 176) return 8;
  if (power >= 146) return 7;
  if (power >= 116) return 6;
  if (power >= 91) return 5;
  if (power >= 69) return 4;
  if (power >= 49) return 3;
  if (power >= 31) return 2;
  return 1;
}

export function inferEnemyArchetype(opts: BuildEnemyProfileOptions): EnemyArchetype {
  if (opts.archetype) return opts.archetype;
  const hint = [opts.role || "", opts.homeRoom || "", opts.title || "", ...(opts.traits || [])]
    .join(" ")
    .toLowerCase();
  if (/stealth|shadow|ghost|infiltrat|assassin|phantom|blade|silent|night|poison|rogue|scout|zongo/.test(hint)) {
    return "infiltrator";
  }
  if (/driver|wheel|smuggl|courier|convoy|fleet|quick|chase|escape|drift|motor|getaway|okada/.test(hint)) {
    return "driver";
  }
  if (/vault|ops|hack|intel|tact|sniper|marksman|broker|account|fixer|jammer|deadeye|cyber|judge/.test(hint)) {
    return "hacker";
  }
  if (/armory|enforce|heavy|warlord|muscle|brawler|brute|shield|armor|breach|sweeper|raid|guard|don|kingpin|boss/.test(hint)) {
    return "enforcer";
  }
  const seed = hashSeed(`arch:${opts.id}`);
  const pool: EnemyArchetype[] = ["enforcer", "driver", "hacker", "infiltrator"];
  return pool[seed % pool.length];
}

function getPreferredWeights(opts: BuildEnemyProfileOptions): Record<keyof EnemyStats, number> {
  const hint = [opts.role || "", opts.homeRoom || "", opts.title || "", ...(opts.traits || [])]
    .join(" ")
    .toLowerCase();
  const arch = inferEnemyArchetype(opts);

  const w: Record<keyof EnemyStats, number> = {
    muscle: 1,
    brains: 1,
    wheels: 1,
    stealth: 1,
  };

  if (arch === "enforcer") w.muscle += 0.22;
  else if (arch === "hacker") w.brains += 0.22;
  else if (arch === "driver") w.wheels += 0.22;
  else if (arch === "infiltrator") w.stealth += 0.22;

  if (opts.isBoss || opts.isElite) {
    w.muscle += 0.14;
    w.brains += 0.14;
  }
  if (/armory|enforce|heavy|warlord|muscle|brawler|brute|shield|armor|breach|sweeper/.test(hint)) {
    w.muscle += 0.28;
  }
  if (/vault|ops|boss|hack|intel|tact|sniper|marksman|broker|account|fixer|jammer|deadeye/.test(hint)) {
    w.brains += 0.28;
  }
  if (/driver|wheel|smuggl|courier|convoy|fleet|quick|chase|escape|drift|motor|getaway/.test(hint)) {
    w.wheels += 0.28;
  }
  if (/stealth|shadow|ghost|infiltrat|assassin|phantom|blade|silent|night|evas|rogue|scout|zongo/.test(hint)) {
    w.stealth += 0.28;
  }
  return w;
}

function pickWeaponForTier(slot: EnemyLoadoutSlot, tier: number, seed: number): GearItem | null {
  const pool = GEAR_BY_SLOT[slot];
  if (!pool.length) return null;
  const maxTier = Math.min(8, Math.max(1, tier));
  const minTier = Math.max(1, maxTier - 2);
  let candidates = pool.filter((g) => {
    const gt = Number(g.tier || 1);
    return gt >= minTier && gt <= maxTier;
  });
  if (!candidates.length) {
    candidates = pool.filter((g) => Number(g.tier || 1) <= maxTier);
  }
  if (!candidates.length) {
    candidates = [...pool].sort((a, b) => Number(a.tier || 1) - Number(b.tier || 1)).slice(0, 2);
  }
  return candidates[seed % candidates.length] || null;
}

function rarityRank(rarity?: string): number {
  if (rarity === "legendary") return 3;
  if (rarity === "rare") return 2;
  return 1;
}

function pickClothingForTier(slot: EnemyLoadoutSlot, tier: number, seed: number): GearItem | null {
  const pool = GEAR_BY_SLOT[slot];
  if (!pool.length) return null;
  const targetRarity = tier >= 6 ? 3 : tier >= 3 ? 2 : 1;
  let candidates = pool.filter((g) => rarityRank(g.rarity) === targetRarity);
  if (!candidates.length) {
    candidates = pool.filter((g) => Math.abs(rarityRank(g.rarity) - targetRarity) <= 1);
  }
  if (!candidates.length) candidates = pool;
  if (tier >= 4) {
    const statItems = candidates.filter((g) => Boolean(g.stat && g.mod));
    if (statItems.length) candidates = statItems;
  }
  return candidates[seed % candidates.length] || null;
}

function resolveGearFromRaw(raw: any): GearItem | null {
  if (!raw) return null;
  if (typeof raw === "string") return getAnyGearDef(raw);
  if (raw.id) return getAnyGearDef(raw.id) || (raw as GearItem);
  return null;
}

export function buildEnemyLoadout(opts: BuildEnemyProfileOptions): EnemyLoadout {
  const safePower = Math.round(clamp(Number(opts.power) || 16, 16, 666));
  const tier = clamp(Math.round(Number(opts.tier) || inferTierFromPower(safePower)), 1, 8);
  const loadout: EnemyLoadout = {};
  const signature = getAnyGearDef(opts.signatureWeaponId);

  ENEMY_LOADOUT_SLOTS.forEach((slot, idx) => {
    const existing = opts.existingLoadout ? resolveGearFromRaw(opts.existingLoadout[slot]) : null;
    if (existing) {
      loadout[slot] = existing;
      return;
    }
    if (signature && signature.slot === slot) {
      loadout[slot] = signature;
      return;
    }
    const seed = hashSeed(`enemy_loadout:${opts.id}:${slot}:${idx}`);
    const picked = WEAPON_SLOTS.has(slot)
      ? pickWeaponForTier(slot, tier, seed)
      : pickClothingForTier(slot, tier, seed);
    if (picked) loadout[slot] = picked;
  });

  return loadout;
}

export const TIER_STAT_CAPS: Record<number, number> = {
  1: 8,
  2: 12,
  3: 16,
  4: 20,
  5: 24,
  6: 29,
  7: 35,
  8: 42,
};

export interface CorpseLootOptions {
  ownedIds?: Set<string> | ReadonlyArray<string>;
  unownedWeight?: number;
  weaponWeight?: number;
  tierWeightStep?: number;
}

export function getEnemyTierCombatRating(power: number): {
  tierNumber: number;
  recommendedPlayerPower: number;
  threatMultiplier: number;
} {
  const safePower = Math.round(clamp(Number(power) || 16, 16, 666));
  const tierNumber = inferTierFromPower(safePower);
  const threatMultiplier = Number((0.92 + (tierNumber - 1) * 0.04).toFixed(2));
  const recommendedPlayerPower = Math.round(safePower * threatMultiplier);
  return { tierNumber, recommendedPlayerPower, threatMultiplier };
}

export function computeEnemyGearPower(loadout?: EnemyLoadout | Record<string, any> | null): number {
  if (!loadout) return 0;
  let total = 0;
  for (const slot of ENEMY_LOADOUT_SLOTS) {
    const raw = (loadout as Record<string, any>)[slot];
    const def = resolveGearFromRaw(raw);
    if (!def) continue;
    total += Math.round(Number(def.power || 0) + Number(def.mod || 0) * 2.5);
  }
  return total;
}

export function computeEnemyGearDefense(loadout?: EnemyLoadout | Record<string, any> | null): number {
  if (!loadout) return 0;
  let total = 0;
  for (const slot of ENEMY_LOADOUT_SLOTS) {
    const raw = (loadout as Record<string, any>)[slot];
    const def = resolveGearFromRaw(raw);
    if (!def) continue;
    if (ARMOR_SLOTS.has(slot)) {
      const baseDef = Number((def as any).defense || def.mod || 2);
      const tierBonus = Number(def.tier || 1) * 2;
      total += Math.round(baseDef * 2.5 + tierBonus);
    } else if (def.stat === "muscle") {
      total += Math.round(Number(def.mod || 0) * 1.2);
    }
  }
  return total;
}

function buildEnemyCombatTraits(opts: BuildEnemyProfileOptions, archetype: EnemyArchetype, tier: number): EnemyCombatTrait[] {
  const seed = hashSeed(`enemy_traits:${opts.id}`);
  const preferredMap: Record<EnemyArchetype, string> = {
    enforcer: "iron_jaw",
    driver: "quick_draw",
    hacker: "deadeye",
    infiltrator: "ghost_step",
  };
  const primaryTrait =
    ENEMY_STRENGTH_TRAITS.find((t) => t.id === preferredMap[archetype]) ||
    ENEMY_STRENGTH_TRAITS[seed % ENEMY_STRENGTH_TRAITS.length];
  const out: EnemyCombatTrait[] = [primaryTrait];
  if (opts.isBoss || opts.isElite || tier >= 5) {
    const altStrength = ENEMY_STRENGTH_TRAITS[(seed >>> 4) % ENEMY_STRENGTH_TRAITS.length];
    if (altStrength && altStrength.id !== primaryTrait.id) {
      out.push(altStrength);
    }
  } else {
    const flaw = ENEMY_FLAW_TRAITS[(seed >>> 6) % ENEMY_FLAW_TRAITS.length];
    if (flaw) out.push(flaw);
  }
  return out;
}

function buildDeterministicLook(id: string, gender: "male" | "female", override?: Partial<EnemyLook> | null): EnemyLook {
  const s = hashSeed(`enemy_look:${id}`);
  const hairs = gender === "female" ? ENEMY_HAIRS_F : ENEMY_HAIRS_M;
  return {
    skin: override?.skin || ENEMY_SKINS[s % ENEMY_SKINS.length],
    hair: override?.hair || hairs[(s >>> 3) % hairs.length],
    hairColor: override?.hairColor || "#111111",
    facial: override?.facial || (gender === "female" ? "none" : ENEMY_FACIALS[(s >>> 6) % ENEMY_FACIALS.length]),
    glasses: override?.glasses || ENEMY_GLASSES[(s >>> 9) % ENEMY_GLASSES.length],
    outfit: {
      top: override?.outfit?.top || ENEMY_TOPS[(s >>> 12) % ENEMY_TOPS.length],
      bottom: override?.outfit?.bottom || ENEMY_BOTTOMS[(s >>> 15) % ENEMY_BOTTOMS.length],
      shoes: override?.outfit?.shoes || "#111111",
    },
    accessory: override?.accessory || ENEMY_ACCESSORIES[(s >>> 18) % ENEMY_ACCESSORIES.length],
  };
}

export function buildEnemyStats(
  opts: BuildEnemyProfileOptions,
  loadout?: EnemyLoadout
): EnemyStats {
  const safePower = Math.round(clamp(Number(opts.power) || 16, 16, 666));
  const tier = clamp(Math.round(Number(opts.tier) || inferTierFromPower(safePower)), 1, 8);
  const tierCap = Math.min(CREW_STAT_MAX, TIER_STAT_CAPS[tier] ?? CREW_STAT_MAX);
  const maxRef = opts.isElite ? 666 : 220;
  const ratio = clamp((safePower - 16) / (maxRef - 16), 0, 1);
  const baseStat = 4 + Math.pow(ratio, 0.95) * (opts.isElite ? 30 : 25);
  const weights = getPreferredWeights(opts);
  const weightMean = (weights.muscle + weights.brains + weights.wheels + weights.stealth) / 4;
  const seed = hashSeed(`enemy_stats:${opts.id}`);
  const jitter = (shift: number) => (((seed >>> shift) % 3) - 1);

  const gearBonus: EnemyStats = { muscle: 0, brains: 0, wheels: 0, stealth: 0 };
  if (loadout) {
    for (const slot of ENEMY_LOADOUT_SLOTS) {
      const def = loadout[slot];
      if (!def?.stat) continue;
      const key = def.stat as keyof EnemyStats;
      if (key in gearBonus) {
        gearBonus[key] += Number(def.mod || 0) * 0.35;
      }
    }
  }

  return {
    muscle: Math.round(clamp(baseStat * (weights.muscle / weightMean) + jitter(0) + gearBonus.muscle, 1, tierCap)),
    brains: Math.round(clamp(baseStat * (weights.brains / weightMean) + jitter(4) + gearBonus.brains, 1, tierCap)),
    wheels: Math.round(clamp(baseStat * (weights.wheels / weightMean) + jitter(8) + gearBonus.wheels, 1, tierCap)),
    stealth: Math.round(clamp(baseStat * (weights.stealth / weightMean) + jitter(12) + gearBonus.stealth, 1, tierCap)),
  };
}

export function buildEnemyProfile(opts: BuildEnemyProfileOptions): EnemyProfile {
  const safePower = Math.round(clamp(Number(opts.power) || 16, 16, 666));
  const tier = clamp(Math.round(Number(opts.tier) || inferTierFromPower(safePower)), 1, 8);
  const tierCap = Math.min(CREW_STAT_MAX, TIER_STAT_CAPS[tier] ?? CREW_STAT_MAX);
  const archetype = inferEnemyArchetype(opts);
  const loadout = buildEnemyLoadout({ ...opts, power: safePower, tier, archetype });
  const stats = buildEnemyStats({ ...opts, power: safePower, tier, archetype }, loadout);
  const combatTraits = buildEnemyCombatTraits(opts, archetype, tier);

  const rawMod: EnemyStats = { muscle: 0, brains: 0, wheels: 0, stealth: 0 };
  for (const slot of ENEMY_LOADOUT_SLOTS) {
    const def = loadout[slot];
    if (!def) continue;
    if (def.stat && def.stat in rawMod) {
      rawMod[def.stat as keyof EnemyStats] += Math.max(1, Math.round(Number(def.mod || 0) * 0.5));
    }
    if (def.tier && WEAPON_SLOTS.has(slot)) {
      rawMod.muscle += Math.max(0, Math.floor(Number(def.tier) * 0.35));
    }
  }
  for (const tr of combatTraits) {
    if (tr.statKey && tr.statDelta) {
      rawMod[tr.statKey] += tr.statDelta;
    }
  }

  const baseStats: EnemyStats = {
    muscle: Math.round(clamp(stats.muscle - Math.max(0, rawMod.muscle), 1, tierCap)),
    brains: Math.round(clamp(stats.brains - Math.max(0, rawMod.brains), 1, tierCap)),
    wheels: Math.round(clamp(stats.wheels - Math.max(0, rawMod.wheels), 1, tierCap)),
    stealth: Math.round(clamp(stats.stealth - Math.max(0, rawMod.stealth), 1, tierCap)),
  };
  const statMods: EnemyStats = {
    muscle: stats.muscle - baseStats.muscle + (rawMod.muscle < 0 ? rawMod.muscle : 0),
    brains: stats.brains - baseStats.brains + (rawMod.brains < 0 ? rawMod.brains : 0),
    wheels: stats.wheels - baseStats.wheels + (rawMod.wheels < 0 ? rawMod.wheels : 0),
    stealth: stats.stealth - baseStats.stealth + (rawMod.stealth < 0 ? rawMod.stealth : 0),
  };

  const seed = hashSeed(`enemy_meta:${opts.id}`);
  const level = clamp(
    Math.round(Number(opts.level) || (tier * 2 + (opts.isBoss ? 3 : opts.isElite ? 5 : 0) + (seed % 2))),
    1,
    25
  );
  const rarity: EnemyRarity =
    opts.isElite || opts.isBoss || tier >= 6 ? "legendary" : tier >= 3 ? "rare" : "common";
  const morale = clamp(
    Math.round(Number(opts.morale) || (opts.isBoss || opts.isElite ? 88 + (seed % 10) : 66 + tier * 3 + (seed % 11))),
    45,
    99
  );
  const gearPower = computeEnemyGearPower(loadout);
  const gearDefense = computeEnemyGearDefense(loadout);
  const atkMult = Number(
    combatTraits.reduce((acc, t) => acc * t.atkMult, 1).toFixed(3)
  );
  const defMult = Number(
    combatTraits.reduce((acc, t) => acc * t.defMult, 1).toFixed(3)
  );
  const moraleDefMult = morale >= 80 ? 1.15 : morale < 45 ? 0.8 : 1.0;
  const statSum = stats.muscle + stats.brains + stats.wheels + stats.stealth;
  const attack = Math.max(
    safePower,
    Math.round((statSum + level * 2 + gearPower * 0.48) * atkMult)
  );
  const defense = Math.max(
    12,
    Math.round((stats.muscle * 2 + level * 2 + gearDefense * 0.65) * moraleDefMult * defMult)
  );
  const maxHp = Math.round(
    clamp(140 + stats.muscle * 6 + level * 8 + gearDefense * 1.4 + (opts.isBoss || opts.isElite ? 60 : 0), 180, 620)
  );
  const hasArmor = Boolean(
    loadout.top && /vest|armor|kevlar|ballistic|plate|tactical|jacket|coat/i.test(`${loadout.top.id} ${loadout.top.name}`)
  ) || tier >= 4;
  const gender: "male" | "female" = opts.gender || ((seed >>> 2) % 5 === 0 ? "female" : "male");
  const look = buildDeterministicLook(opts.id, gender, opts.look);

  return {
    id: opts.id,
    name: opts.name || "Syndicate Operative",
    title: opts.title || opts.role || archetype.toUpperCase(),
    category: opts.category || "pve",
    level,
    rarity,
    archetype,
    morale,
    baseStats,
    statMods,
    stats,
    loadout,
    tier,
    power: safePower,
    attack,
    defense,
    maxHp,
    gearPower,
    gearDefense,
    hasArmor,
    combatTraits,
    atkMult,
    defMult,
    look,
    gender,
  };
}

// ---------------------------------------------------------------------------
// Domain Builders: Apply Crew Stats & Loadout to ALL Rivals, Contracts & PvE Enemies
// ---------------------------------------------------------------------------

export function buildAreaDonProfile(don: any): EnemyProfile {
  const defeats = Number(don?.defeatedCount || 0);
  const rawDef = Number(don?.defense || 120);
  const power = Math.round(clamp(Math.max(85, rawDef * 0.92 + defeats * 18), 85, 520));
  const tier = clamp(Math.floor(defeats / 2) + 3, 2, 8);
  return buildEnemyProfile({
    id: `area_don:${don?.id || don?.name || "active"}`,
    name: don?.name || "Area Don",
    title: `${don?.archetypeName || "District Warlord"} · ${don?.tacticName || "Stronghold"}`,
    category: "area_don",
    power,
    tier,
    role: `${don?.archetypeName || ""} ${don?.tacticName || ""}`,
    traits: [don?.archetypeId || "", don?.tacticId || ""].filter(Boolean),
    isBoss: true,
    isElite: tier >= 6,
  });
}

export function buildRacketEnemyProfile(racket: any, parentDon?: any): EnemyProfile {
  const stage = clamp(Number(racket?.stage || 1), 1, 3);
  const basePow = 36 + stage * 28 + Number(parentDon?.defeatedCount || 0) * 10;
  const roleByStage =
    stage >= 3 ? "Racket Fortification Commander" : stage === 2 ? "Supply Line Enforcer" : "Street Lookouts";
  return buildEnemyProfile({
    id: `racket:${racket?.id || racket?.targetPlotId || "cell"}`,
    name: `${racket?.targetPlotName || "Border"} ${stage >= 3 ? "Warlord" : "Captain"}`,
    title: roleByStage,
    category: "racket",
    power: basePow,
    tier: clamp(stage + 1, 1, 7),
    role: roleByStage,
    traits: [racket?.suppressedByEnforcer ? "Suppressed" : "Encroaching"],
    isBoss: stage >= 3,
  });
}

const CONTRACT_TARGET_NAMES: Record<string, { name: string; role: string; power: number; tier: number; arch: EnemyArchetype }> = {
  contract_enforcer: { name: "Nii 'Iron-Knuckle' Tetteh", role: "Cartel Block Lieutenant", power: 72, tier: 3, arch: "enforcer" },
  contract_convoy: { name: "Capt. Yaw 'Gold-Line' Mensah", role: "Armored Convoy Commander", power: 118, tier: 5, arch: "driver" },
  contract_judge: { name: "Justice K. 'Gavel' Boateng", role: "High-Court Syndicate Fixer", power: 158, tier: 6, arch: "hacker" },
  contract_kingpin: { name: "Alhaji 'Crown' Sulemana", role: "Cartel Penthouse Warlord", power: 215, tier: 8, arch: "infiltrator" },
};

export function buildAssassinContractEnemyProfile(contract: any, playerLevel = 1): EnemyProfile {
  const cid = String(contract?.id || "contract_enforcer");
  const preset = CONTRACT_TARGET_NAMES[cid];
  const tier = clamp(Number(contract?.tier || preset?.tier || 1), 1, 8);
  const power = Math.round(
    clamp((preset?.power || 52 + tier * 36) + Math.max(0, playerLevel - 1) * 4, 30, 420)
  );
  return buildEnemyProfile({
    id: `assassin_contract:${cid}`,
    name: preset?.name || `${contract?.name || "Contract"} Target`,
    title: preset?.role || `${contract?.specialty || "Syndicate"} Target`,
    category: "assassin_contract",
    power,
    tier: clamp(tier * 2, 1, 8),
    role: `${contract?.specialty || ""} ${preset?.role || ""}`,
    archetype: preset?.arch,
    traits: [contract?.specialty || "Wetwork"],
    isBoss: tier >= 4,
    isElite: tier >= 3,
  });
}

export function buildDailyContractEnemyProfile(contract: any, playerLevel = 1): EnemyProfile {
  const idx = Number(contract?.idx ?? 0);
  const type = String(contract?.type || "heist");
  const label = String(contract?.label || "Syndicate Contract");
  const seed = hashSeed(`daily_contract:${idx}:${type}:${label}`);
  const titles = [
    "Harbour Gate Captain",
    "Makola Debt Collector",
    "Osu Nightclub Bouncer",
    "Convoy Escort Sergeant",
    "Vault Security Broker",
  ];
  const names = [
    "Kojo 'Ledger' Osei",
    "Abena 'Razor' Mensah",
    "Kwesi 'Bolt' Appiah",
    "Selorm 'Hex' Agyei",
    "Baffour 'Hammer' Kyei",
  ];
  const power = Math.round(clamp(32 + playerLevel * 9 + (idx * 14), 24, 240));
  return buildEnemyProfile({
    id: `daily_contract:${idx}:${type}`,
    name: names[seed % names.length],
    title: titles[(seed >>> 3) % titles.length],
    category: "daily_contract",
    power,
    role: `${type} ${label}`,
    traits: [type.toUpperCase()],
  });
}

export function buildHeistSecurityEnemyProfile(
  heistTpl: any,
  playerLevel = 1,
  ambushChoice?: any
): EnemyProfile {
  const tier = clamp(Number(heistTpl?.tier || 1), 1, 8);
  const basePow = 42 + (tier - 1) * 32 + Math.max(0, playerLevel - 1) * 6;
  const mult = Number(ambushChoice?.ambush_power_mult || 1.0);
  const power = Math.round(clamp(basePow * mult, 28, 420));
  const roles = Array.isArray(heistTpl?.roles) ? heistTpl.roles.join(" ") : "";
  const isAmbush = Boolean(ambushChoice);
  const defaultCaptainNames = [
    "Sgt. Kwabena Mensah",
    "Chief Guard Nii Armah",
    "Cmdr. Esi Darko",
    "Warden Kofi Boadu",
    "Inspector Yaw Boateng",
    "Capt. Ama Koranteng",
    "Director Kwame Ofori",
    "Col. Ibrahim Gariba",
  ];
  const name = isAmbush
    ? ambushChoice?.ambush_enemy || "Tactical Response Captain"
    : defaultCaptainNames[(tier - 1 + hashSeed(String(heistTpl?.id || "heist"))) % defaultCaptainNames.length];
  return buildEnemyProfile({
    id: `heist:${heistTpl?.id || "op"}:${isAmbush ? ambushChoice?.id || "ambush" : "sec"}`,
    name,
    title: isAmbush ? `T${tier} Ambush Commander` : `T${tier} ${heistTpl?.name || "Venue"} Security`,
    category: isAmbush ? "heist_ambush" : "heist_security",
    power,
    tier,
    role: `${roles} ${isAmbush ? "breach heavy tactical" : "guard vault security"}`,
    traits: [`T${tier} Security`, ...(Array.isArray(heistTpl?.roles) ? heistTpl.roles.slice(0, 2) : [])],
    isBoss: tier >= 6,
    isElite: tier >= 7,
  });
}

export function buildRoguelikeNodeEnemyProfile(run: any, node: any): EnemyProfile {
  const depth = clamp(Number(node?.index ?? 0) + 1, 1, 6);
  const heat = Number(run?.runHeat || 0);
  const power = Math.round(clamp(38 + depth * 22 + Math.round(heat * 0.45), 32, 340));
  const isPrison = run?.mode === "prison_break";
  return buildEnemyProfile({
    id: `roguelike:${run?.seedLabel || "run"}:node_${node?.id || depth}`,
    name: isPrison ? `Nsawam Cellblock Warden #${depth}` : `${node?.title || `Node ${depth}`} Captain`,
    title: isPrison ? "Maximum Security Response" : `Depth ${depth} Security Lead`,
    category: "roguelike_guard",
    power,
    tier: clamp(depth + 1, 1, 8),
    role: `${node?.title || ""} ${node?.recommendedArch || ""}`,
    archetype: (["enforcer", "driver", "hacker", "infiltrator"].includes(node?.recommendedArch)
      ? node.recommendedArch
      : undefined) as EnemyArchetype | undefined,
    isBoss: depth >= 5,
  });
}

export function buildRaidEnemyProfile(raid: any, rival?: any, general?: any): EnemyProfile {
  const power = Math.round(clamp(Number(general?.stats?.power || raid?.attack || 65), 16, 440));
  return buildEnemyProfile({
    id: `raid:${raid?.rival || rival?.id || "raider"}:${general?.id || raid?.generalId || "cmd"}`,
    name: general?.name || raid?.generalRank || rival?.boss || "Raid Commander",
    title: `${general?.rank || raid?.generalRank || "Breach Lead"} · ${rival?.name || "Rival Syndicate"}`,
    category: "raid",
    power,
    role: `${general?.role || "enforcer breach"} ${general?.specialty || ""}`,
    existingLoadout: general?.loadout || null,
    gender: general?.gender,
    look: general?.look,
    isBoss: Boolean(general?.isBoss),
  });
}

export function buildOfflineTargetEnemyProfile(target: any): EnemyProfile {
  const power = Math.round(clamp(Number(target?.defence || target?.power || 60), 20, 480));
  return buildEnemyProfile({
    id: `offline_target:${target?.uid || target?.name || "rival"}`,
    name: target?.name || "Rival Boss",
    title: `LV ${target?.level || 1} · ${target?.district || "Obuasi"}`,
    category: "offline_rival",
    power,
    level: Number(target?.level || 1),
    role: target?.district || "Syndicate Boss",
    isBoss: true,
  });
}

export function extractWornEnemyGear(
  loadout?: Record<string, any> | null
): GearItem[] {
  if (!loadout || typeof loadout !== "object") return [];
  const items: GearItem[] = [];
  for (const slot of ENEMY_LOADOUT_SLOTS) {
    const raw = loadout[slot];
    if (!raw) continue;
    const def = typeof raw === "string" ? getAnyGearDef(raw) : getAnyGearDef(raw.id);
    if (def) items.push(def);
  }
  return items;
}

export function pickCorpseLootItem(
  loadout?: Record<string, any> | null,
  rngRoll: number = Math.random(),
  pickRoll: number = Math.random(),
  opts?: CorpseLootOptions
): GearItem | null {
  if (!Number.isFinite(rngRoll) || rngRoll < 0 || rngRoll >= CORPSE_LOOT_CHANCE) {
    return null;
  }
  const worn = extractWornEnemyGear(loadout);
  if (worn.length === 0) return null;
  const ownedSet = opts?.ownedIds
    ? opts.ownedIds instanceof Set
      ? opts.ownedIds
      : new Set(opts.ownedIds)
    : null;
  const unownedWeight = Number.isFinite(opts?.unownedWeight) ? Math.max(1, Number(opts?.unownedWeight)) : 2.2;
  const weaponWeight = Number.isFinite(opts?.weaponWeight) ? Math.max(1, Number(opts?.weaponWeight)) : 1.35;
  const tierWeightStep = Number.isFinite(opts?.tierWeightStep) ? Math.max(0, Number(opts?.tierWeightStep)) : 0.12;
  const weights = worn.map((item) => {
    let w = 1;
    if (ownedSet && !ownedSet.has(item.id)) w *= unownedWeight;
    if (WEAPON_SLOTS.has(item.slot)) w *= weaponWeight;
    const itemTier = clamp(Number(item.tier || 1), 1, 8);
    w *= 1 + (itemTier - 1) * tierWeightStep;
    return w;
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) return worn[0] || null;
  const safePick = clamp(Number.isFinite(pickRoll) ? pickRoll : 0, 0, 0.999999);
  let cursor = safePick * totalWeight;
  for (let i = 0; i < worn.length; i += 1) {
    cursor -= weights[i];
    if (cursor < 0) return worn[i] || null;
  }
  return worn[worn.length - 1] || null;
}

export function buildEnemyLoadoutEntries(
  loadout?: EnemyLoadout | Record<string, any> | null
): Array<{ slot: EnemyLoadoutSlot; item: GearItem }> {
  if (!loadout || typeof loadout !== "object") return [];
  const out: Array<{ slot: EnemyLoadoutSlot; item: GearItem }> = [];
  for (const slot of ENEMY_UI_SLOT_ORDER) {
    const raw = (loadout as Record<string, any>)[slot];
    const def = resolveGearFromRaw(raw);
    if (def) out.push({ slot, item: def });
  }
  return out;
}

export function getEnemyHpKey(opts: {
  actionType?: string;
  rivalId?: string | null;
  bossId?: string | null;
  generalId?: string | null;
  enemyName?: string | null;
}): string {
  const nameSlug = String(opts.enemyName || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const suffix = nameSlug ? `:${nameSlug}` : "";
  if (opts.generalId) return `general:${String(opts.generalId).trim().toLowerCase()}${suffix}`;
  if (opts.bossId) return `boss:${String(opts.bossId).trim().toLowerCase()}${suffix}`;
  if (opts.rivalId) return `rival:${String(opts.rivalId).trim().toLowerCase()}${suffix}`;
  return `enemy:${nameSlug || String(opts.actionType || "unknown").trim().toLowerCase()}`;
}

export function isEnemyDead(
  player: { enemy_hp?: Record<string, number> } | null | undefined,
  key: string
): boolean {
  if (!player || !key || !player.enemy_hp || typeof player.enemy_hp !== "object") return false;
  if (!(key in player.enemy_hp)) return false;
  const raw = Number(player.enemy_hp[key]);
  return Number.isFinite(raw) && raw <= 0;
}

export function getStoredEnemyHp(
  player: { enemy_hp?: Record<string, number> } | null | undefined,
  key: string,
  maxHp = 330
): number {
  const safeMax = Math.max(1, Math.round(Number(maxHp) || 330));
  if (isEnemyDead(player, key)) return 0;
  return safeMax;
}

export function setEnemyDead(
  player: { enemy_hp?: Record<string, number> } | null | undefined,
  key: string
): void {
  if (!player || !key) return;
  if (!player.enemy_hp || typeof player.enemy_hp !== "object") {
    player.enemy_hp = {};
  }
  player.enemy_hp[key] = 0;
}

export function resetSurvivingEnemyHp(
  player: { enemy_hp?: Record<string, number> } | null | undefined,
  key: string
): void {
  if (!player || !key || !player.enemy_hp || typeof player.enemy_hp !== "object") return;
  if (isEnemyDead(player, key)) return;
  delete player.enemy_hp[key];
}

export function setStoredEnemyHp(
  player: { enemy_hp?: Record<string, number> } | null | undefined,
  key: string,
  hp: number,
  _maxHp = 330
): void {
  if (!player || !key) return;
  if (isEnemyDead(player, key)) return;
  const val = Number(hp);
  if (Number.isFinite(val) && val <= 0) {
    setEnemyDead(player, key);
    return;
  }
  resetSurvivingEnemyHp(player, key);
}

export function clearStoredEnemyHp(
  player: { enemy_hp?: Record<string, number> } | null | undefined,
  key: string
): void {
  resetSurvivingEnemyHp(player, key);
}
