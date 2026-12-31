export interface HeistPrepTable {
  slot: number;
  crewId: string | null;
  crewName: string | null;
  start: number;
  end: number;
  yield: number;
  tier?: number;
  successPct?: number;
}

export const HEIST_PREP_TIER_SUCCESS: Record<number, number> = {
  1: 55,
  2: 70,
  3: 85,
  4: 95,
};

export function getInfiltratorTier(infiltrator: any): number {
  const rawRecruitTier = Number(infiltrator?.recruit_tier);
  if (Number.isFinite(rawRecruitTier) && rawRecruitTier >= 1) {
    return Math.max(1, Math.min(4, Math.floor(rawRecruitTier)));
  }
  const rawTier = Number(infiltrator?.tier);
  if (Number.isFinite(rawTier) && rawTier >= 1) {
    return Math.max(1, Math.min(4, Math.floor(rawTier)));
  }
  const lvl = Number.isFinite(Number(infiltrator?.lvl)) ? Math.max(1, Math.floor(Number(infiltrator.lvl))) : 1;
  const stealth = Number.isFinite(Number(infiltrator?.stats?.stealth)) ? Math.max(0, Number(infiltrator.stats.stealth)) : 0;
  if (lvl >= 18 || stealth >= 28) return 4;
  if (lvl >= 12 || stealth >= 20) return 3;
  if (lvl >= 6 || stealth >= 12) return 2;
  return 1;
}

export function getHeistPrepSuccessChance(_p: any, infiltrator: any): number {
  const tier = getInfiltratorTier(infiltrator);
  const base = HEIST_PREP_TIER_SUCCESS[tier] ?? HEIST_PREP_TIER_SUCCESS[1];
  return Math.max(25, Math.min(98, Math.round(base)));
}

export interface HeistPrepState {
  plans: number;
  totalCrafted: number;
  tables: HeistPrepTable[];
  up: Record<string, number>;
}

export interface HeistPrepUpgradeDef {
  id: "recon_speed" | "vault_storage" | "inside_contacts";
  name: string;
  desc: string;
  cost: number;
  max: number;
}

export const HEIST_PREP_CONFIG = {
  maxTables: 3,
  tableCosts: [0, 8000, 22000] as readonly number[],
  basePlanCostDirty: 1200,
  baseDurationSec: 600,
  baseMaxPlans: 9,
  upgrades: {
    recon_speed: {
      id: "recon_speed",
      name: "Recon Network",
      desc: "-12% planning duration per level",
      cost: 4500,
      max: 3,
    },
    vault_storage: {
      id: "vault_storage",
      name: "War Room Dossiers",
      desc: "+3 max stored Heist Plans per level",
      cost: 4000,
      max: 3,
    },
    inside_contacts: {
      id: "inside_contacts",
      name: "Inside Contacts",
      desc: "-15% planning intel fee per level",
      cost: 5000,
      max: 3,
    },
  } as Record<string, HeistPrepUpgradeDef>,
};

export function getRequiredHeistPlans(tier: number): number {
  const t = Math.max(1, Math.floor(Number(tier) || 1));
  if (t <= 2) return 1;
  if (t <= 5) return 2;
  return 3;
}

export function createDefaultHeistPrep(): HeistPrepState {
  return {
    plans: 0,
    totalCrafted: 0,
    tables: [{ slot: 0, crewId: null, crewName: null, start: 0, end: 0, yield: 0 }],
    up: { recon_speed: 0, vault_storage: 0, inside_contacts: 0 },
  };
}

export function ensureHeistPrep(p: any): HeistPrepState {
  if (!p || typeof p !== "object") return createDefaultHeistPrep();
  if (!p.heist_prep || typeof p.heist_prep !== "object") {
    p.heist_prep = createDefaultHeistPrep();
    return p.heist_prep;
  }
  const raw = p.heist_prep;
  raw.plans = Number.isFinite(Number(raw.plans)) ? Math.max(0, Math.floor(Number(raw.plans))) : 0;
  raw.totalCrafted = Number.isFinite(Number(raw.totalCrafted)) ? Math.max(0, Math.floor(Number(raw.totalCrafted))) : 0;
  if (!raw.up || typeof raw.up !== "object") raw.up = {};
  raw.up.recon_speed = Math.max(0, Math.min(3, Math.floor(Number(raw.up.recon_speed || 0))));
  raw.up.vault_storage = Math.max(0, Math.min(3, Math.floor(Number(raw.up.vault_storage || 0))));
  raw.up.inside_contacts = Math.max(0, Math.min(3, Math.floor(Number(raw.up.inside_contacts || 0))));
  if (!Array.isArray(raw.tables) || raw.tables.length === 0) {
    raw.tables = [createDefaultHeistPrep().tables[0]];
  } else {
    if (raw.tables.length > HEIST_PREP_CONFIG.maxTables) {
      raw.tables.length = HEIST_PREP_CONFIG.maxTables;
    }
    for (let idx = 0; idx < raw.tables.length; idx++) {
      const t = raw.tables[idx];
      if (!t || typeof t !== "object") {
        raw.tables[idx] = { slot: idx, crewId: null, crewName: null, start: 0, end: 0, yield: 0 };
      } else {
        t.slot = idx;
        t.crewId = typeof t.crewId === "string" && t.crewId ? t.crewId : null;
        t.crewName = typeof t.crewName === "string" && t.crewName ? t.crewName : null;
        t.start = Number.isFinite(Number(t.start)) ? Math.max(0, Number(t.start)) : 0;
        t.end = Number.isFinite(Number(t.end)) ? Math.max(0, Number(t.end)) : 0;
        t.yield = Number.isFinite(Number(t.yield)) ? Math.max(0, Math.floor(Number(t.yield))) : 0;
        if (t.tier !== undefined) {
          const parsedTier = Number(t.tier);
          t.tier = Number.isFinite(parsedTier) && parsedTier >= 1 ? Math.max(1, Math.min(4, Math.floor(parsedTier))) : undefined;
        }
        if (t.successPct !== undefined) {
          const parsedPct = Number(t.successPct);
          t.successPct = Number.isFinite(parsedPct) && parsedPct >= 1 ? Math.max(1, Math.min(100, Math.round(parsedPct))) : undefined;
        }
      }
    }
  }
  return raw;
}

export function getHeistPrepMaxPlans(p: any): number {
  const hp = ensureHeistPrep(p);
  return HEIST_PREP_CONFIG.baseMaxPlans + (hp.up.vault_storage || 0) * 3;
}

export function getHeistPrepFee(p: any): number {
  const hp = ensureHeistPrep(p);
  const disc = Math.min(0.45, (hp.up.inside_contacts || 0) * 0.15);
  return Math.max(250, Math.round(HEIST_PREP_CONFIG.basePlanCostDirty * (1 - disc)));
}

export function getHeistPrepUpgradeCost(upId: string, level: number): number {
  const def = HEIST_PREP_CONFIG.upgrades[upId];
  if (!def) return 0;
  return Math.round(def.cost * Math.pow(3, Math.max(0, Math.floor(level))));
}

export function getHeistPrepNextTableCost(tableCount: number): number | null {
  if (tableCount >= HEIST_PREP_CONFIG.maxTables) return null;
  return HEIST_PREP_CONFIG.tableCosts[tableCount] ?? 22000;
}

export function getHeistPrepDuration(p: any, infiltrator: any): number {
  const hp = ensureHeistPrep(p);
  const stealth = Math.max(0, Number(infiltrator?.stats?.stealth ?? 10));
  const stealthBonus = Math.min(0.35, stealth * 0.008);
  const reconBonus = Math.min(0.36, (hp.up.recon_speed || 0) * 0.12);
  return Math.max(30, Math.floor(HEIST_PREP_CONFIG.baseDurationSec * Math.max(0.35, 1 - stealthBonus - reconBonus)));
}

export function isCrewHardBusyForPrep(c: any, nowSec: number): string | null {
  if (!c) return "Missing";
  if (c.status === "kidnapped") return "Kidnapped";
  if (c.combat_recovery?.status === "LOCKUP") return "Lockup";
  if (c.injury || (Number(c.injured_until || 0) > nowSec)) return "Injured";
  const a = String(c.assign || "");
  if (a.startsWith("heist_prep:")) return "Planning";
  if (a.startsWith("heist")) return "On Heist";
  if (a.startsWith("build:")) return "Building";
  if (a.startsWith("trafficking:")) return "Smuggling";
  if (a.startsWith("project:")) return "Project";
  if (a === "listed") return "Listed";
  return null;
}

export function getHeistPrepStatus(p: any, nowSec: number) {
  const hp = ensureHeistPrep(p);
  const maxPlans = getHeistPrepMaxPlans(p);
  const planCostDirty = getHeistPrepFee(p);
  const nextTableCost = getHeistPrepNextTableCost(hp.tables.length);
  const crewList: any[] = Array.isArray(p?.crew) ? p.crew : [];
  let readyCount = 0;
  let activeCount = 0;

  const tables = hp.tables.map((t) => {
    const active = Boolean(t.crewId && t.end > 0);
    if (!active) {
      return {
        ...t,
        status: "empty" as const,
        progress: 0,
        pct: 0,
        remainingSec: 0,
        tier: undefined,
        successPct: undefined,
      };
    }
    const assigned = crewList.find((c) => c && c.id === t.crewId);
    const tier = Number.isFinite(Number(t.tier)) && Number(t.tier) >= 1
      ? Math.max(1, Math.min(4, Math.floor(Number(t.tier))))
      : getInfiltratorTier(assigned);
    const successPct = Number.isFinite(Number(t.successPct)) && Number(t.successPct) >= 1
      ? Math.max(1, Math.min(100, Math.round(Number(t.successPct))))
      : getHeistPrepSuccessChance(p, assigned || { recruit_tier: tier });
    const total = Math.max(1, t.end - t.start);
    const elapsed = Math.max(0, nowSec - t.start);
    const remainingSec = Math.max(0, Math.ceil(t.end - nowSec));
    const progress = Math.max(0, Math.min(1, elapsed / total));
    const ready = nowSec >= t.end;
    if (ready) readyCount += 1;
    else activeCount += 1;
    return {
      ...t,
      tier,
      successPct,
      status: ready ? ("ready" as const) : ("planning" as const),
      progress: ready ? 1 : progress,
      pct: ready ? 100 : Math.min(99, Math.round(progress * 100)),
      remainingSec,
    };
  });

  const infiltrators = crewList
    .filter((c) => c && String(c.arch || "").toLowerCase() === "infiltrator")
    .map((c) => {
      const busyReason = isCrewHardBusyForPrep(c, nowSec);
      const tier = getInfiltratorTier(c);
      const successPct = getHeistPrepSuccessChance(p, c);
      return {
        id: c.id,
        name: c.name,
        lvl: Number(c.lvl || 1),
        tier,
        successPct,
        stealth: Number(c.stats?.stealth || 10),
        morale: Number(c.morale ?? 85),
        crew: c,
        busyReason,
        isAvailable: !busyReason,
        estDurSec: getHeistPrepDuration(p, c),
      };
    })
    .sort((a, b) => {
      if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
      if (b.successPct !== a.successPct) return b.successPct - a.successPct;
      return b.stealth - a.stealth;
    });

  const upgrades = Object.values(HEIST_PREP_CONFIG.upgrades).map((def) => {
    const level = hp.up[def.id] || 0;
    return {
      ...def,
      level,
      cost: getHeistPrepUpgradeCost(def.id, level),
      maxed: level >= def.max,
    };
  });

  return {
    plans: hp.plans,
    maxPlans,
    totalCrafted: hp.totalCrafted,
    tables,
    tableCount: hp.tables.length,
    maxTables: HEIST_PREP_CONFIG.maxTables,
    nextTableCost,
    planCostDirty,
    readyCount,
    activeCount,
    infiltrators,
    upgrades,
  };
}
