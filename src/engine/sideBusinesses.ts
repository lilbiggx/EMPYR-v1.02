export type SideBizKey =
  | "church"
  | "streaming"
  | "xstudio"
  | "cyberfraud"
  | "burner_den"
  | "assassins_school";

export interface WorkshopBenchState {
  weaponId: string | null;
  productId?: string | null;
  start: number;
  end: number;
  yield: number;
}

export interface WorkshopSiteState {
  benches: WorkshopBenchState[];
  stash: Record<string, number>;
  up: Record<string, number>;
  heat?: number;
  heat_reset_at?: number;
}

export interface SideBizStorageSpec {
  key: SideBizKey;
  storageKey: (metaId: string) => string;
  slotField: string;
  readyPred: (slot: any) => boolean;
  convertedFields: string[];
  operationLabel: string;
}

export const SIDE_BIZ_SPECS: Record<SideBizKey, SideBizStorageSpec> = {
  church: {
    key: "church",
    storageKey: (id) => `uw_church_ministry_meta_v1_${id}`,
    slotField: "sanctuaries",
    readyPred: (s) => Boolean(s?.serviceId),
    convertedFields: ["convertedPastors"],
    operationLabel: "Church Ministry",
  },
  streaming: {
    key: "streaming",
    storageKey: (id) => `uw_streaming_biz_meta_v1_${id}`,
    slotField: "studios",
    readyPred: (s) => Boolean(s?.formatId),
    convertedFields: ["convertedStreamers"],
    operationLabel: "Streaming Net",
  },
  xstudio: {
    key: "xstudio",
    storageKey: (id) => `uw_xstudio_biz_meta_v1_${id}`,
    slotField: "stages",
    readyPred: (s) => Boolean(s?.filmId || s?.shootId || s?.formatId),
    convertedFields: ["convertedDirectors", "convertedStars"],
    operationLabel: "X-Studio",
  },
  cyberfraud: {
    key: "cyberfraud",
    storageKey: (id) => `uw_cyber_biz_meta_v1_${id}`,
    slotField: "hubs",
    readyPred: (s) => Boolean(s?.opId),
    convertedFields: ["convertedOperators", "convertedFraudsters"],
    operationLabel: "Cyber Syndicate",
  },
  burner_den: {
    key: "burner_den",
    storageKey: (id) => `uw_cyber_biz_meta_v1_${id}__burner_den`,
    slotField: "hubs",
    readyPred: (s) => Boolean(s?.opId),
    convertedFields: ["convertedOperators", "convertedFraudsters"],
    operationLabel: "Burner Den",
  },
  assassins_school: {
    key: "assassins_school",
    storageKey: (id) => `uw_assassins_school_meta_v1_${id}`,
    slotField: "cells",
    readyPred: (s) => Boolean(s?.contractId),
    convertedFields: ["convertedAssassins"],
    operationLabel: "Assassins School",
  },
};

export function getPlayerMetaIds(p: any): string[] {
  const ids: string[] = [];
  if (p?.user_id) ids.push(`${p.user_id}_${p.created || 0}`);
  if (p?.id) ids.push(String(p.id));
  if (p?.user_id) ids.push(String(p.user_id));
  return Array.from(new Set(ids.filter(Boolean)));
}

export function buildDefaultSideBiz(key: SideBizKey, nowSec: number): Record<string, any> {
  if (key === "church") {
    return { sanctuaries: [], up: { choir: 0, broadcast: 0, crusade_marketing: 0 }, pastors: {}, convertedPastors: [], sanctuaryPastors: {}, lastTitheClaimAt: nowSec, totalTithes: 0, totalServices: 0 };
  }
  if (key === "streaming") {
    return { studios: [], up: { camera_rig: 0, clip_bots: 0, brand_deals: 0 }, streamers: {}, convertedStreamers: [], studioStreamers: {}, lastSubClaimAt: nowSec, totalSubsEarned: 0, totalStreams: 0 };
  }
  if (key === "xstudio") {
    return { stages: [], up: { cinema_rig: 0, ppv_network: 0 }, directors: {}, convertedDirectors: [], stageDirectors: {}, lastRoyaltyClaimAt: nowSec, totalRoyaltiesEarned: 0, blockbusterHits: 0 };
  }
  if (key === "assassins_school") {
    return { cells: [], up: { recon_net: 0, armory_cache: 0 }, assassins: {}, convertedAssassins: [], cellAssassins: {}, confirmedKills: 0, totalDirtyBountiesEarned: 0 };
  }
  return { hubs: [], upgrades: {}, up: { vpn_uplink: 0, darkweb_desk: 0 }, fraudsters: {}, convertedFraudsters: [], hubOperators: {}, lastCryptoClaimAt: nowSec, totalCryptoEarned: 0, zeroDayBadges: 0 };
}

export function getSideBizState(p: any, key: SideBizKey, nowSec = Date.now() / 1000): Record<string, any> {
  if (p?.side_businesses?.[key] && typeof p.side_businesses[key] === "object") {
    return p.side_businesses[key];
  }
  return buildDefaultSideBiz(key, nowSec);
}

export function ensureSideBusinesses(p: any, nowSec = Date.now() / 1000): Record<SideBizKey, Record<string, any>> {
  if (!p.side_businesses || typeof p.side_businesses !== "object") {
    p.side_businesses = {};
  }
  (Object.keys(SIDE_BIZ_SPECS) as SideBizKey[]).forEach((key) => {
    const existing = p.side_businesses[key];
    if (!existing || typeof existing !== "object") {
      p.side_businesses[key] = buildDefaultSideBiz(key, nowSec);
    } else {
      const def = buildDefaultSideBiz(key, nowSec);
      const spec = SIDE_BIZ_SPECS[key];
      if (!Array.isArray(existing[spec.slotField])) existing[spec.slotField] = def[spec.slotField];
      if (!existing.up || typeof existing.up !== "object") existing.up = { ...def.up };
      else existing.up = { ...def.up, ...existing.up };
      if ((key === "cyberfraud" || key === "burner_den") && (!existing.upgrades || typeof existing.upgrades !== "object")) {
        existing.upgrades = { ...(existing.up || {}) };
      }
    }
  });
  return p.side_businesses;
}

export function ensureWorkshopSite(p: any, siteKey?: string | null): WorkshopSiteState {
  if (!siteKey) {
    if (!p.workshop || typeof p.workshop !== "object") {
      p.workshop = { benches: [], stash: {}, up: {} };
    }
    if (!Array.isArray(p.workshop.benches)) p.workshop.benches = [];
    if (!p.workshop.stash || typeof p.workshop.stash !== "object") p.workshop.stash = {};
    if (!p.workshop.up || typeof p.workshop.up !== "object") p.workshop.up = {};
    return p.workshop;
  }
  if (!p.facility_sites || typeof p.facility_sites !== "object") p.facility_sites = {};
  if (!p.facility_sites.workshop || typeof p.facility_sites.workshop !== "object") {
    p.facility_sites.workshop = {};
  }
  const existing = p.facility_sites.workshop[siteKey];
  if (!existing || typeof existing !== "object") {
    p.facility_sites.workshop[siteKey] = { benches: [], stash: {}, up: {}, heat: 0, heat_reset_at: 0 };
  } else {
    if (!Array.isArray(existing.benches)) existing.benches = [];
    if (!existing.stash || typeof existing.stash !== "object") existing.stash = {};
    if (!existing.up || typeof existing.up !== "object") existing.up = {};
    existing.heat = Number.isFinite(Number(existing.heat)) ? Math.max(0, Number(existing.heat)) : 0;
    existing.heat_reset_at = Number.isFinite(Number(existing.heat_reset_at)) ? Math.max(0, Number(existing.heat_reset_at)) : 0;
  }
  return p.facility_sites.workshop[siteKey];
}

export function countReadySideBizSlots(p: any, key: SideBizKey, nowSec: number): number {
  const st = getSideBizState(p, key, nowSec);
  const spec = SIDE_BIZ_SPECS[key];
  const arr = Array.isArray(st?.[spec.slotField]) ? st[spec.slotField] : [];
  return arr.filter((item: any) => spec.readyPred(item) && Number(item?.end || 0) <= nowSec).length;
}

export function collectSideBizConvertedEntries(
  p: any,
  nowSec = Date.now() / 1000
): Array<{ id: string; sourceCrewId?: string; name: string; operation: string; dailyRate: number }> {
  const out: Array<{ id: string; sourceCrewId?: string; name: string; operation: string; dailyRate: number }> = [];
  const sideBiz = p?.side_businesses;
  if (!sideBiz || typeof sideBiz !== "object") return out;
  (Object.keys(SIDE_BIZ_SPECS) as SideBizKey[]).forEach((key) => {
    const spec = SIDE_BIZ_SPECS[key];
    const st = sideBiz[key];
    if (!st || typeof st !== "object") return;
    spec.convertedFields.forEach((field) => {
      const arr = st[field];
      if (!Array.isArray(arr)) return;
      for (const item of arr) {
        if (!item) continue;
        const id = typeof item === "string" ? item : String(item.id || item.sourceCrewId || "");
        if (!id) continue;
        const sourceCrewId = typeof item === "object" && typeof item.sourceCrewId === "string" ? item.sourceCrewId : undefined;
        const name = typeof item === "object" && item.name ? String(item.name) : "Specialist Agent";
        const rate = typeof item === "object" ? Number(item.dailyRate ?? item.daily_rate ?? item.salary ?? 0) : 0;
        out.push({ id, sourceCrewId, name, operation: spec.operationLabel, dailyRate: Number.isFinite(rate) && rate > 0 ? Math.round(rate) : 0 });
      }
    });
  });
  void nowSec;
  return out;
}

export function migrateLegacyLocalBusinesses(p: any, nowSec = Date.now() / 1000): { migrated: string[] } {
  const migrated: string[] = [];
  if (!p || typeof p !== "object") return { migrated };
  ensureSideBusinesses(p, nowSec);
  if (!p.side_biz_migrated || typeof p.side_biz_migrated !== "object") {
    p.side_biz_migrated = {};
  }
  if (typeof localStorage === "undefined") return { migrated };
  const metaIds = getPlayerMetaIds(p);
  if (metaIds.length === 0) return { migrated };

  (Object.keys(SIDE_BIZ_SPECS) as SideBizKey[]).forEach((key) => {
    const spec = SIDE_BIZ_SPECS[key];
    for (const metaId of metaIds) {
      const lsKey = spec.storageKey(metaId);
      try {
        const raw = localStorage.getItem(lsKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const cur = p.side_businesses[key] || buildDefaultSideBiz(key, nowSec);
          const curSlots = Array.isArray(cur[spec.slotField]) ? cur[spec.slotField] : [];
          const legSlots = Array.isArray(parsed[spec.slotField]) ? parsed[spec.slotField] : [];
          const hasLegacyProgress = legSlots.length > 0 || Object.keys(parsed.up || {}).some((u) => Number(parsed.up[u] || 0) > 0) || Object.keys(parsed.upgrades || {}).some((u) => Number(parsed.upgrades[u] || 0) > 0) || spec.convertedFields.some((f) => Array.isArray(parsed[f]) && parsed[f].length > 0);
          if (hasLegacyProgress && curSlots.length === 0) {
            p.side_businesses[key] = { ...cur, ...parsed, [spec.slotField]: legSlots, up: { ...cur.up, ...(parsed.up || {}) } };
            migrated.push(key);
          }
          p.side_biz_migrated[key] = nowSec;
          localStorage.removeItem(lsKey);
        }
      } catch {}
    }
  });

  for (const metaId of metaIds) {
    const lsKey = `uw_workshop_clone_v1_${metaId}__strap_forge`;
    try {
      const raw = localStorage.getItem(lsKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const target = ensureWorkshopSite(p, "strap_forge");
        const legBenches = Array.isArray(parsed.benches) ? parsed.benches : [];
        if (target.benches.length === 0 && (legBenches.length > 0 || Object.keys(parsed.stash || {}).length > 0)) {
          target.benches = legBenches;
          target.stash = { ...(parsed.stash || {}) };
          target.up = { ...(parsed.up || {}) };
          target.heat = Number.isFinite(Number(parsed.heat)) ? Math.max(0, Number(parsed.heat)) : 0;
          target.heat_reset_at = Number.isFinite(Number(parsed.heat_reset_at)) ? Math.max(0, Number(parsed.heat_reset_at)) : 0;
          migrated.push("strap_forge");
        }
        p.side_biz_migrated.strap_forge = nowSec;
        localStorage.removeItem(lsKey);
      }
    } catch {}
  }

  return { migrated };
}

export function applySideBizSetState(p: any, key: string, nextState: any, nowSec = Date.now() / 1000): Record<string, any> {
  if (!Object.prototype.hasOwnProperty.call(SIDE_BIZ_SPECS, key)) {
    throw new Error(`Unknown side business key: ${key}`);
  }
  const bizKey = key as SideBizKey;
  ensureSideBusinesses(p, nowSec);
  const spec = SIDE_BIZ_SPECS[bizKey];
  const def = buildDefaultSideBiz(bizKey, nowSec);
  const merged = {
    ...def,
    ...(nextState && typeof nextState === "object" ? nextState : {}),
  };
  if (!Array.isArray(merged[spec.slotField])) merged[spec.slotField] = [];
  if (!merged.up || typeof merged.up !== "object") merged.up = { ...def.up };
  p.side_businesses[bizKey] = merged;
  return merged;
}
