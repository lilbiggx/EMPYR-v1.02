import { AREA_DON_NAMES, TURF_PLOT_ZONE_IDS } from "../data/gameData";
import {
  BIG_MAN_MAP_SITE_BY_ID,
  BIG_MAN_MAP_SITES,
  CONFIDANTE_MAP_SITE_BY_ID,
  CONFIDANTE_MAP_SITES,
  EMPIRE_TURF_BY_ID,
  EXTRA_FACILITY_SITES,
  NEW_CORE_FACILITY_SITES,
  NEW_TURF_PLOT_ORDER,
  getEmpireTurfAt,
} from "../components/three/ObuasiMapData";

export type PlayerPlotLike = {
  plotID?: number;
  turfZoneId?: string;
  isUnlocked?: boolean;
};

export type AreaDonLike = {
  name?: string;
  defeatedCount?: number;
  tier?: number;
} | null | undefined;

export interface BuildingFogLockInfo {
  locked: boolean;
  zoneId: string;
  plotIndex: number;
  plotNumber: number;
  turfName: string;
  buildingName: string;
}

export const HOOD_FOG_UNLOCK_CHAPTER: Record<string, number> = Object.fromEntries(
  NEW_TURF_PLOT_ORDER.map((zoneId, idx) => [zoneId, idx + 1])
);

export function getHoodUnlockChapter(hoodId: string): number {
  return HOOD_FOG_UNLOCK_CHAPTER[hoodId] ?? 1;
}

export function isHoodPlotOpened(
  hoodId: string,
  playerPlots?: Array<PlayerPlotLike> | null
): boolean {
  if (!Array.isArray(playerPlots) || playerPlots.length === 0) return false;
  return playerPlots.some((pl) => {
    if (!pl?.isUnlocked) return false;
    const zid =
      pl.turfZoneId ||
      (typeof pl.plotID === "number" ? TURF_PLOT_ZONE_IDS[pl.plotID] : undefined) ||
      (typeof pl.plotID === "number" ? `zone_${pl.plotID + 1}` : undefined);
    return zid === hoodId;
  });
}

export function getZonePlotIndex(zoneId: string): number {
  const fromOrder = NEW_TURF_PLOT_ORDER.indexOf(zoneId);
  if (fromOrder >= 0) return fromOrder;
  const fromData = (TURF_PLOT_ZONE_IDS as readonly string[]).indexOf(zoneId);
  return fromData >= 0 ? fromData : 0;
}

export function isZoneClearedByPlot(
  zoneId: string | null | undefined,
  playerPlots?: Array<PlayerPlotLike> | null
): boolean {
  if (!zoneId || zoneId === "zone_21") return true;
  return isHoodPlotOpened(zoneId, playerPlots);
}

export function getCoordFogLockInfo(
  x: number,
  z: number,
  playerPlots?: Array<PlayerPlotLike> | null,
  explicitZoneId?: string | null,
  buildingName = "Building"
): BuildingFogLockInfo {
  const turf = (explicitZoneId ? EMPIRE_TURF_BY_ID[explicitZoneId] : null) || getEmpireTurfAt(x, z);
  const zoneId = explicitZoneId || turf?.id || "zone_21";
  const plotIndex = getZonePlotIndex(zoneId);
  const plotNumber = plotIndex + 1;
  const turfName = turf?.name || `Plot #${plotNumber}`;
  const locked = !isZoneClearedByPlot(zoneId, playerPlots);
  return { locked, zoneId, plotIndex, plotNumber, turfName, buildingName };
}

export const AREA_DON_ZONE_ORDER: ReadonlyArray<{ name: string; zoneId: string }> = [
  { name: "Commander Kpakpa", zoneId: "zone_30" },
  { name: "Chief Timber", zoneId: "zone_2" },
  { name: "Sule Swagger", zoneId: "zone_22" },
  { name: "Oga Bulldozer", zoneId: "zone_13" },
  { name: "Apostle Ghost", zoneId: "zone_15" },
  { name: "Madam Gold-Coast", zoneId: "zone_19" },
  { name: "General Rasta", zoneId: "zone_32" },
  { name: "Capo Sanso", zoneId: "zone_11" },
  { name: "Kweku Razor", zoneId: "zone_21" },
  { name: "Bofo Black-Star", zoneId: "zone_33" },
];

export function resolveAreaDonZoneId(areaDon?: AreaDonLike): string {
  if (!areaDon) return AREA_DON_ZONE_ORDER[0].zoneId;
  const lower = String(areaDon.name || "").toLowerCase();
  const byName = AREA_DON_ZONE_ORDER.find((entry) => entry.name.toLowerCase() === lower);
  if (byName) return byName.zoneId;
  const nameIdx = AREA_DON_NAMES.indexOf(String(areaDon.name || ""));
  if (nameIdx >= 0) return AREA_DON_ZONE_ORDER[nameIdx % AREA_DON_ZONE_ORDER.length].zoneId;
  const fallbackIdx = Math.abs(Number(areaDon.defeatedCount || areaDon.tier || 0)) % AREA_DON_ZONE_ORDER.length;
  return AREA_DON_ZONE_ORDER[fallbackIdx].zoneId;
}

export function getAreaDonFogLockInfo(
  areaDon?: AreaDonLike,
  playerPlots?: Array<PlayerPlotLike> | null
): BuildingFogLockInfo {
  const zoneId = resolveAreaDonZoneId(areaDon);
  const turf = EMPIRE_TURF_BY_ID[zoneId];
  const plotIndex = getZonePlotIndex(zoneId);
  const plotNumber = plotIndex + 1;
  const turfName = turf?.name || `Plot #${plotNumber}`;
  const buildingName = areaDon?.name ? `Area Don (${areaDon.name})` : "Area Don Stronghold";
  return {
    locked: !isZoneClearedByPlot(zoneId, playerPlots),
    zoneId,
    plotIndex,
    plotNumber,
    turfName,
    buildingName,
  };
}

export const RIVAL_SYNDICATE_ZONE_BY_ID: Record<string, string> = {
  kpakpa: "zone_30",
  coastal: "zone_31",
  lions: "zone_14",
  nima: "zone_21",
  silk: "zone_22",
  cantonments: "zone_6",
  kings: "zone_27",
  ashanti: "zone_10",
  circle: "zone_19",
  spintex: "zone_23",
  tema: "zone_33",
};

export function getRivalFogLockInfo(
  rivalId: string | null | undefined,
  playerPlots?: Array<PlayerPlotLike> | null,
  rivalName?: string
): BuildingFogLockInfo | null {
  if (!rivalId) return null;
  const zoneId = RIVAL_SYNDICATE_ZONE_BY_ID[String(rivalId).toLowerCase()];
  if (!zoneId) return null;
  const turf = EMPIRE_TURF_BY_ID[zoneId];
  const plotIndex = getZonePlotIndex(zoneId);
  const plotNumber = plotIndex + 1;
  return {
    locked: !isZoneClearedByPlot(zoneId, playerPlots),
    zoneId,
    plotIndex,
    plotNumber,
    turfName: turf?.name || `Plot #${plotNumber}`,
    buildingName: rivalName || "Rival Stronghold",
  };
}

export function getBigManFogLockInfo(
  perkId: string | null | undefined,
  playerPlots?: Array<PlayerPlotLike> | null
): BuildingFogLockInfo | null {
  if (!perkId) return null;
  const site = BIG_MAN_MAP_SITE_BY_ID[perkId];
  if (!site) return null;
  return getCoordFogLockInfo(site.x, site.z, playerPlots, site.turfId, site.perkName || site.venueName);
}

export function getConfidanteFogLockInfo(
  girlfriendId: string | null | undefined,
  playerPlots?: Array<PlayerPlotLike> | null
): BuildingFogLockInfo | null {
  if (!girlfriendId) return null;
  const site = CONFIDANTE_MAP_SITE_BY_ID[girlfriendId];
  if (!site) return null;
  return getCoordFogLockInfo(site.x, site.z, playerPlots, site.turfId, site.venueName || site.ladyName);
}

const BUILDING_KEY_TO_CORE_SITE: Record<string, keyof typeof NEW_CORE_FACILITY_SITES> = {
  mansion: "mansion",
  market: "market",
  statement: "bank",
  ledger: "bank",
  bank: "bank",
  heat: "police",
  police: "police",
  medical: "clinic",
  clinic: "clinic",
  mining: "mining",
  mine: "mining",
  farm: "farm",
  workshop: "workshop",
  forge: "workshop",
  methlab: "methlab",
  lab: "methlab",
  betting: "betting",
  casino: "betting",
  church: "church",
  pastors: "church",
  shop: "shop",
  vip: "shop",
  boutique: "shop",
  musicstudio: "musicstudio",
  studio: "musicstudio",
  commodities: "commodities",
  contraband: "commodities",
  trade: "commodities",
  cyberfraud: "cyberfraud",
  fraudsters: "cyberfraud",
  cyber: "cyberfraud",
  xstudio: "xstudio",
  directors: "xstudio",
  robbery: "robbery",
  assassins: "robbery",
  assassins_school: "robbery",
  streaming: "streaming",
  stream: "streaming",
  luxury: "luxury",
};

export function getBuildingFogLockInfo(
  buildingKey: string | null | undefined,
  playerPlots?: Array<PlayerPlotLike> | null,
  areaDon?: AreaDonLike
): BuildingFogLockInfo | null {
  if (!buildingKey) return null;
  const normalized = String(buildingKey).toLowerCase().trim();
  const resolveBestSite = (candidates: BuildingFogLockInfo[]): BuildingFogLockInfo | null => {
    if (candidates.length === 0) return null;
    const unlocked = candidates.find((c) => !c.locked);
    if (unlocked) return unlocked;
    return [...candidates].sort((a, b) => a.plotNumber - b.plotNumber)[0];
  };

  if (normalized === "areadon" || normalized === "area_don") {
    return getAreaDonFogLockInfo(areaDon, playerPlots);
  }
  if (normalized === "bigman" || normalized === "big_man") {
    const candidates = BIG_MAN_MAP_SITES.map((s) =>
      getCoordFogLockInfo(s.x, s.z, playerPlots, s.turfId, s.perkName || "Big Man Contacts")
    );
    const coreBigMan = NEW_CORE_FACILITY_SITES.bigman;
    if (coreBigMan) {
      candidates.push(getCoordFogLockInfo(coreBigMan.x, coreBigMan.z, playerPlots, null, coreBigMan.name));
    }
    return resolveBestSite(candidates);
  }
  if (normalized === "girlfriend" || normalized === "confidante") {
    return resolveBestSite(
      CONFIDANTE_MAP_SITES.map((s) =>
        getCoordFogLockInfo(s.x, s.z, playerPlots, s.turfId, s.venueName || "Confidante Lounge")
      )
    );
  }

  const siteKey = BUILDING_KEY_TO_CORE_SITE[normalized];
  if (!siteKey) return null;
  const candidates: BuildingFogLockInfo[] = [];
  const coreSite = NEW_CORE_FACILITY_SITES[siteKey];
  if (coreSite) {
    candidates.push(getCoordFogLockInfo(coreSite.x, coreSite.z, playerPlots, null, coreSite.name));
  }
  for (const extra of EXTRA_FACILITY_SITES) {
    if (extra.panelId === siteKey || extra.panelId === normalized || extra.visualKind === siteKey) {
      candidates.push(getCoordFogLockInfo(extra.x, extra.z, playerPlots, extra.turfId, extra.name));
    }
  }
  return resolveBestSite(candidates);
}
