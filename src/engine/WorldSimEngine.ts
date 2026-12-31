import type { ActiveRivalPlot, AggregatedOfflineEvent, CityEraId, CityEraState, DistrictId, DistrictNode, EraModifiers, RaidCauseTag, RivalDonAI, SimAgentKind, VisiblePlotType, WorldSimPlotEvent, WorldSimState, YamAwaySummary, YamPhoneMessage } from "../types/worldSim";
export const CITY_ERA_DURATION_SEC = 900;
export const ASSIMILATION_TICKS_REQUIRED = 1800;
export const LOCKDOWN_TRIGGER_HEAT = 85;
export const LOCKDOWN_CLEAR_HEAT = 50;
export const HEAT_BLEED_RATE = 0.10;
export const NATURAL_HEAT_DECAY = 0.55;
export const HEAT_SINK_DECAY = 0.85;
export const UNSTABILIZED_LOYALTY_DRIFT = 0.15;
export const REVOLT_INTERVAL_TICKS = 45;
export const REVOLT_CHANCE = 0.12;
export const POWER_VACUUM_TICKS = 120;
export const OFFLINE_MAX_MACRO_STEPS = 360;
export const DISTRICT_RAID_COOLDOWN_TICKS = 180;
export const MIN_RAID_DIRTY_POOL = 500;
export const RAID_POOL_THEFT_PCT = 0.25;
export const OFFLINE_MAX_RAIDS_HARD_CAP = 3;
export const CITY_ERA_ORDER: CityEraId[] = ["SUSU_BOOM", "ELECTION_CRACKDOWN", "HARBOR_STRIKE", "DETTY_DECEMBER", "HARMATTAN_HAZE",];
export const ERA_MODIFIERS: Record<CityEraId, EraModifiers> = {
  SUSU_BOOM: {
    id: "SUSU_BOOM",
    name: "Susu Boom",
    shortLabel: "SUSU BOOM",
    badgeColor: "#10b981",
    description: "0.65x laundering fees · 0.9x heat gain — optimal window to wash dirty cash.",
    launderFeeMult: 0.65,
    bribeCostMult: 1.0,
    heatGainMult: 0.9,
    stockVolatilityMult: 1.0,
    runnerAmbushMult: 0.9,
    dirtyCashCommercialMult: 1.0,
    covertRaidMult: 1.0,
  },
  ELECTION_CRACKDOWN: {
    id: "ELECTION_CRACKDOWN",
    name: "Election Crackdown",
    shortLabel: "CRACKDOWN",
    badgeColor: "#ef4444",
    description: "1.75x heat gain · 1.35x bribe & laundering friction — rely on Heat Sinks.",
    launderFeeMult: 1.35,
    bribeCostMult: 1.35,
    heatGainMult: 1.75,
    stockVolatilityMult: 1.1,
    runnerAmbushMult: 1.15,
    dirtyCashCommercialMult: 1.0,
    covertRaidMult: 0.85,
  },
  HARBOR_STRIKE: {
    id: "HARBOR_STRIKE",
    name: "Harbor Strike",
    shortLabel: "HARBOR STRIKE",
    badgeColor: "#f59e0b",
    description: "2.2x commodity price swings · 1.3x runner ambush risk across docks & transit.",
    launderFeeMult: 1.0,
    bribeCostMult: 1.0,
    heatGainMult: 1.05,
    stockVolatilityMult: 2.2,
    runnerAmbushMult: 1.3,
    dirtyCashCommercialMult: 1.0,
    covertRaidMult: 1.1,
  },
  DETTY_DECEMBER: {
    id: "DETTY_DECEMBER",
    name: "Detty December",
    shortLabel: "DETTY DEC",
    badgeColor: "#ec4899",
    description: "1.6x dirty cash across nightlife/commercial districts · 1.3x heat gain.",
    launderFeeMult: 0.95,
    bribeCostMult: 1.1,
    heatGainMult: 1.3,
    stockVolatilityMult: 1.25,
    runnerAmbushMult: 1.0,
    dirtyCashCommercialMult: 1.6,
    covertRaidMult: 1.0,
  },
  HARMATTAN_HAZE: {
    id: "HARMATTAN_HAZE",
    name: "Harmattan Haze",
    shortLabel: "HARMATTAN",
    badgeColor: "#d97706",
    description: "0.65x police heat gain · 1.6x covert raid & ambush effectiveness.",
    launderFeeMult: 1.0,
    bribeCostMult: 0.9,
    heatGainMult: 0.65,
    stockVolatilityMult: 1.0,
    runnerAmbushMult: 1.1,
    dirtyCashCommercialMult: 1.0,
    covertRaidMult: 1.6,
  },
};
export function getEraModifiers(eraId?: CityEraId | string | null): EraModifiers {if (eraId && eraId in ERA_MODIFIERS) {return ERA_MODIFIERS[eraId as CityEraId];} return ERA_MODIFIERS.SUSU_BOOM;}
export interface DistrictSeedSpec {
  id: DistrictId;
  name: string;
  shortName: string;
  center: [number, number];
  poly: Array<[number, number]>;
  neighbors: DistrictId[];
  plotIds: number[];
  nativeAllegianceId: string;
  nativeFactionName: string;
  factionColor: string;
  initialController: string;
  initialLoyalty: number;
  initialHeat: number;
  isNightlifeCommercial: boolean;
}
export const ACCRA_DISTRICT_SPECS: DistrictSeedSpec[] = [
  {
    id: "kaneshie",
    name: "Kaneshie Transit Hub",
    shortName: "KANESHIE",
    center: [-94, -56],
    poly: [[-138, -124], [-51, -124], [-51, 11], [-138, 11]],
    neighbors: ["nima", "makola", "jamestown"],
    plotIds: [1],
    nativeAllegianceId: "iron_axle",
    nativeFactionName: "Iron Axle Union",
    factionColor: "#ef4444",
    initialController: "don_kaneshie",
    initialLoyalty: 54,
    initialHeat: 0,
    isNightlifeCommercial: true,
  },
  {
    id: "nima",
    name: "Nima / Zongo Quarter",
    shortName: "NIMA / ZONGO",
    center: [-14, -68],
    poly: [[-51, -124], [24, -124], [24, -16], [-51, -16]],
    neighbors: ["kaneshie", "east_legon", "makola", "osu"],
    plotIds: [2],
    nativeAllegianceId: "zongo_lions",
    nativeFactionName: "Zongo Lions",
    factionColor: "#a855f7",
    initialController: "don_nima",
    initialLoyalty: 58,
    initialHeat: 0,
    isNightlifeCommercial: false,
  },
  {
    id: "east_legon",
    name: "East Legon Executive",
    shortName: "EAST LEGON",
    center: [81, -68],
    poly: [[24, -124], [138, -124], [138, -16], [24, -16]],
    neighbors: ["nima", "osu", "tema"],
    plotIds: [3],
    nativeAllegianceId: "black_star_sovereign",
    nativeFactionName: "Black Star Sovereign",
    factionColor: "#10b981",
    initialController: "neutral",
    initialLoyalty: 62,
    initialHeat: 0,
    isNightlifeCommercial: false,
  },
  {
    id: "makola",
    name: "Obuasi Central Market",
    shortName: "CENTRAL",
    center: [-23, -3],
    poly: [[-51, -16], [4.6, -16], [4.6, 16.5], [-51, 16.5]],
    neighbors: ["kaneshie", "nima", "osu", "jamestown", "labadi"],
    plotIds: [0],
    nativeAllegianceId: "player",
    nativeFactionName: "Obuasi Central Syndicate",
    factionColor: "#eab308",
    initialController: "player",
    initialLoyalty: 72,
    initialHeat: 0,
    isNightlifeCommercial: true,
  },
  {
    id: "osu",
    name: "Osu Oxford Street",
    shortName: "OSU",
    center: [37, -1],
    poly: [[4.6, -16], [69.5, -16], [69.5, 16.5], [4.6, 16.5]],
    neighbors: ["nima", "east_legon", "makola", "tema", "labadi"],
    plotIds: [4],
    nativeAllegianceId: "neon_syndicate",
    nativeFactionName: "Neon Syndicate",
    factionColor: "#ec4899",
    initialController: "don_osu",
    initialLoyalty: 60,
    initialHeat: 0,
    isNightlifeCommercial: true,
  },
  {
    id: "tema",
    name: "Tema Deepwater Port",
    shortName: "TEMA PORT",
    center: [101, 22],
    poly: [[69.5, -16], [138, -16], [138, 62], [52, 62], [52, 16.5], [69.5, 16.5]],
    neighbors: ["east_legon", "osu", "labadi"],
    plotIds: [5],
    nativeAllegianceId: "harbour_wolves",
    nativeFactionName: "Harbour Wolves",
    factionColor: "#3b82f6",
    initialController: "don_tema",
    initialLoyalty: 56,
    initialHeat: 0,
    isNightlifeCommercial: false,
  },
  {
    id: "jamestown",
    name: "Jamestown Harbour",
    shortName: "JAMESTOWN",
    center: [-82, 37],
    poly: [[-138, 11], [-51, 11], [-51, 16.5], [-19, 16.5], [-19, 62], [-138, 62]],
    neighbors: ["kaneshie", "makola", "labadi"],
    plotIds: [6],
    nativeAllegianceId: "viper_dock",
    nativeFactionName: "Viper Dock Crew",
    factionColor: "#f97316",
    initialController: "don_jamestown",
    initialLoyalty: 52,
    initialHeat: 0,
    isNightlifeCommercial: false,
  },
  {
    id: "labadi",
    name: "Labadi Beachfront",
    shortName: "LABADI",
    center: [16.5, 40],
    poly: [[-19, 16.5], [52, 16.5], [52, 62], [-19, 62]],
    neighbors: ["makola", "osu", "tema", "jamestown"],
    plotIds: [7],
    nativeAllegianceId: "atlantic_kings",
    nativeFactionName: "Atlantic Tide Kings",
    factionColor: "#06b6d4",
    initialController: "player",
    initialLoyalty: 66,
    initialHeat: 0,
    isNightlifeCommercial: true,
  },
];
export const DISTRICT_ORDER: DistrictId[] = ACCRA_DISTRICT_SPECS.map((d) => d.id);
export const DISTRICT_SPEC_MAP: Record<DistrictId, DistrictSeedSpec> = ACCRA_DISTRICT_SPECS.reduce((acc, s) => {acc[s.id] = s; return acc;}, {} as Record<DistrictId, DistrictSeedSpec>);
export const DISTRICT_REGION_MAP: Record<DistrictId, string> = {
  kaneshie: "ACCRA",
  nima: "ACCRA",
  east_legon: "ACCRA",
  makola: "OBUASI",
  osu: "ACCRA",
  tema: "TEMA",
  jamestown: "ACCRA",
  labadi: "ACCRA",
};
export const DISTRICT_DISPLAY_NAME: Record<DistrictId, string> = {
  kaneshie: "Kaneshie",
  nima: "Nima",
  east_legon: "East Legon",
  makola: "Obuasi Central",
  osu: "Osu",
  tema: "Tema Port",
  jamestown: "Jamestown",
  labadi: "Labadi",
};
export function getDistrictRegion(districtId: DistrictId): string {
  return DISTRICT_REGION_MAP[districtId] || "ACCRA";
}
export function getDistrictDisplayName(districtId: DistrictId, fallback?: string): string {
  return DISTRICT_DISPLAY_NAME[districtId] || fallback || districtId;
}
export function formatAwayRegionTitle(regions: string[]): string {
  const unique = Array.from(new Set((regions || []).map((r) => String(r || "").trim().toUpperCase()).filter(Boolean)));
  if (unique.length === 1) return `${unique[0]} UNDERWORLD MOVED`;
  return "EMPYR ACTIVITY";
}
export function calcOfflineRaidCap(elapsedSec: number): number {
  if (elapsedSec < 30) return 0;
  return Math.min(OFFLINE_MAX_RAIDS_HARD_CAP, Math.max(1, Math.floor(elapsedSec / 3600)));
}
export function getDistrictUncollectedDirtyPool(district: DistrictNode, player: any): number {
  let total = Math.max(0, Number(district.dirtyBuffer) || 0);
  const plots = Array.isArray(player?.player_plots) ? player.player_plots : [];
  for (const pl of plots) {
    if (!pl || !pl.isUnlocked || !pl.hustleID) continue;
    if (resolvePlotDistrict(pl.plotID) !== district.id) continue;
    total += Math.max(0, Number(pl.bank) || 0);
  }
  return Math.floor(total);
}
export function deductDistrictUncollectedDirtyPool(district: DistrictNode, player: any, amount: number): number {
  let remaining = Math.max(0, Math.floor(amount));
  if (remaining <= 0) return 0;
  let deducted = 0;
  const buf = Math.max(0, Number(district.dirtyBuffer) || 0);
  if (buf > 0) {
    const take = Math.min(buf, remaining);
    district.dirtyBuffer = Math.max(0, buf - take);
    remaining -= take;
    deducted += take;
  }
  if (remaining > 0) {
    const plots = Array.isArray(player?.player_plots) ? player.player_plots : [];
    for (const pl of plots) {
      if (remaining <= 0) break;
      if (!pl || !pl.isUnlocked || !pl.hustleID) continue;
      if (resolvePlotDistrict(pl.plotID) !== district.id) continue;
      const bank = Math.max(0, Number(pl.bank) || 0);
      if (bank <= 0) continue;
      const take = Math.min(bank, remaining);
      pl.bank = Math.max(0, bank - take);
      remaining -= take;
      deducted += take;
    }
  }
  return Math.floor(deducted);
}
export function determineRaidCause(sim: WorldSimState, target: DistrictNode, player: any, now: number): RaidCauseTag {
  if ((Number(target.heat) || 0) >= 60 || target.isLockdown) return "HIGH HEAT";
  const hasLt = getLieutenantCred(player, target.assignedLieutenantId) > 0;
  const isFortified = now < (Number(target.fortifiedUntil) || 0);
  if (!hasLt && !isFortified) return "UNPROTECTED";
  return "RIVAL BORDER";
}
export function aggregateOfflinePlotEvents(events: WorldSimPlotEvent[]): AggregatedOfflineEvent[] {
  const map = new Map<string, AggregatedOfflineEvent>();
  for (const ev of events || []) {
    const key = `${ev.rivalId}::${ev.districtId}::${ev.eventType}`;
    const prev = map.get(key);
    if (prev) {
      prev.count += 1;
      prev.totalDirtyDelta += Number(ev.dirtyDelta) || 0;
      prev.totalLoyaltyDelta += Number(ev.loyaltyDelta) || 0;
      prev.totalHeatDelta += Number(ev.heatDelta) || 0;
      if (!prev.cause && ev.cause) prev.cause = ev.cause;
    } else {
      map.set(key, {
        key,
        rivalId: ev.rivalId,
        rivalName: ev.rivalName,
        districtId: ev.districtId,
        districtName: ev.districtName || getDistrictDisplayName(ev.districtId),
        region: ev.region || getDistrictRegion(ev.districtId),
        eventType: ev.eventType,
        count: 1,
        totalDirtyDelta: Number(ev.dirtyDelta) || 0,
        totalLoyaltyDelta: Number(ev.loyaltyDelta) || 0,
        totalHeatDelta: Number(ev.heatDelta) || 0,
        cause: ev.cause,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.eventType === "RAID" && b.eventType !== "RAID") return -1;
    if (a.eventType !== "RAID" && b.eventType === "RAID") return 1;
    return Math.abs(b.totalDirtyDelta) - Math.abs(a.totalDirtyDelta) || b.count - a.count;
  });
}
export const INITIAL_RIVAL_DONS: Omit<RivalDonAI, "lastEvalTick">[] = [
  {
    id: "don_kaneshie",
    name: "Nii Axle",
    factionName: "Iron Axle Union",
    color: "#ef4444",
    trait: "Greedy",
    homeDistrictId: "kaneshie",
    dirtyReserves: 45000,
    power: 120,
    defeated: false,
    defeatedAtTick: 0,
    frontLevel: 2,
    bribeCount: 0,
  },
  {
    id: "don_nima",
    name: "Alhaji Cobra",
    factionName: "Zongo Lions",
    color: "#a855f7",
    trait: "Paranoid",
    homeDistrictId: "nima",
    dirtyReserves: 52000,
    power: 145,
    defeated: false,
    defeatedAtTick: 0,
    frontLevel: 2,
    bribeCount: 0,
  },
  {
    id: "don_osu",
    name: "Lady Velvet",
    factionName: "Neon Syndicate",
    color: "#ec4899",
    trait: "Schemer",
    homeDistrictId: "osu",
    dirtyReserves: 68000,
    power: 160,
    defeated: false,
    defeatedAtTick: 0,
    frontLevel: 3,
    bribeCount: 0,
  },
  {
    id: "don_tema",
    name: "Captain Kpakpa",
    factionName: "Harbour Wolves",
    color: "#3b82f6",
    trait: "Honorable",
    homeDistrictId: "tema",
    dirtyReserves: 74000,
    power: 175,
    defeated: false,
    defeatedAtTick: 0,
    frontLevel: 3,
    bribeCount: 0,
  },
  {
    id: "don_jamestown",
    name: "Shark Mensah",
    factionName: "Viper Dock Crew",
    color: "#f97316",
    trait: "Greedy",
    homeDistrictId: "jamestown",
    dirtyReserves: 40000,
    power: 110,
    defeated: false,
    defeatedAtTick: 0,
    frontLevel: 1,
    bribeCount: 0,
  },
];
export const FRONT_ID_TO_DISTRICT: Record<string, DistrictId> = {
  chopbar: "makola",
  trotro: "kaneshie",
  carwash: "osu",
  spare: "kaneshie",
  club: "osu",
  studio: "labadi",
  estate: "east_legon",
  shipping: "tema",
  casino: "labadi",
  airline: "east_legon",
  bank: "makola",
};
export const HUSTLE_TO_DISTRICT: Record<string, DistrictId> = {
  okada: "makola",
  phones: "kaneshie",
  jerseys: "makola",
  momo: "osu",
  fuel: "tema",
  container: "tema",
  gold: "jamestown",
  estate: "east_legon",
  port_cartel: "tema",
};
export function pointInDistrictPoly(x: number, z: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-6) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
export function resolveDistrictAtCoord(x: number, z: number): DistrictId {
  for (const spec of ACCRA_DISTRICT_SPECS) {if (pointInDistrictPoly(x, z, spec.poly)) return spec.id;}
  let best: DistrictId = "makola";
  let bestD = Infinity;
  for (const spec of ACCRA_DISTRICT_SPECS) {const d = Math.hypot(x - spec.center[0], z - spec.center[1]); if (d < bestD) {bestD = d; best = spec.id;}}
  return best;
}
export function resolvePlotDistrict(plotId: number, x?: number, z?: number): DistrictId {
  if (typeof x === "number" && typeof z === "number") {return resolveDistrictAtCoord(x, z);}
  for (const spec of ACCRA_DISTRICT_SPECS) {if (spec.plotIds.includes(plotId)) return spec.id;}
  return DISTRICT_ORDER[Math.abs(plotId) % DISTRICT_ORDER.length];
}
function clamp(v: number, lo: number, hi: number): number {return Math.max(lo, Math.min(hi, v));}
function makeUid(prefix: string, tick: number): string {return `${prefix}_${tick}_${Math.floor(Math.random() * 1e6).toString(36)}`;}
export function pushYamMessage(
  sim: WorldSimState,
  msg: Omit<YamPhoneMessage, "id" | "read">
): YamPhoneMessage {
  const entry: YamPhoneMessage = {...msg, id: makeUid("yam", sim.tickCount), read: false,};
  sim.yamMessages = [entry, ...(sim.yamMessages || [])].slice(0, 40);
  return entry;
}
export function createInitialWorldSim(player?: any, now = Date.now() / 1000): WorldSimState {
  const districts = {} as Record<DistrictId, DistrictNode>;
  const repMap = player?.gang_reputation || player?.gang_rep || {};
  for (const spec of ACCRA_DISTRICT_SPECS) {
    const rep = Number(repMap[spec.id]);
    const controller = Number.isFinite(rep) && rep >= 55 ? "player" : spec.initialController;
    districts[spec.id] = {
      id: spec.id,
      name: spec.name,
      shortName: spec.shortName,
      center: [...spec.center] as [number, number],
      neighbors: [...spec.neighbors],
      plotIds: [...spec.plotIds],
      controllerId: controller,
      nativeAllegianceId: spec.nativeAllegianceId,
      nativeFactionName: spec.nativeFactionName,
      factionColor: spec.factionColor,
      loyalty: Number.isFinite(rep) ? clamp(rep, 25, 95) : spec.initialLoyalty,
      heat: 0,
      isLockdown: false,
      assignedLieutenantId: null,
      assimilationTicks: 0,
      heatSinkUntil: 0,
      fortifiedUntil: 0,
      vacuumUntilTick: 0,
      revoltLastTick: 0,
      raidCooldownTicks: 0,
      dirtyBuffer: 0,
      isNightlifeCommercial: spec.isNightlifeCommercial,
    };
  }
  const rivalDons: Record<string, RivalDonAI> = {};
  for (const don of INITIAL_RIVAL_DONS) {rivalDons[don.id] = { ...don, lastEvalTick: 0 };}
  const era: CityEraState = {eraId: "SUSU_BOOM", eraIndex: 0, startedAt: now, endsAt: now + CITY_ERA_DURATION_SEC, durationSec: CITY_ERA_DURATION_SEC,};
  const sim: WorldSimState = {
    version: 1,
    tickCount: 0,
    lastTickAt: now,
    districts,
    rivalDons,
    activePlots: [],
    era,
    yamMessages: [
      {id: "yam_boot_1", t: now, kind: "era", title: "YAM PHONE ONLINE · SUSU BOOM", body: "Accra underworld network active. Susu Boom cuts laundering fees to 0.65x across unblocked districts.", read: false,},
    ],
    yamAwaySummary: null,
    lastStats: {runnerSuccess: 0, runnerAmbush: 0, revolts: 0, plotsFoiled: 0,},
  };
  return sim;
}
export function ensureWorldSimState(
  raw: any,
  player?: any,
  now = Date.now() / 1000
): WorldSimState {
  if (!raw || typeof raw !== "object" || !raw.districts) {return createInitialWorldSim(player, now);}
  const base = createInitialWorldSim(player, now);
  const sim: WorldSimState = {
    version: Number(raw.version) || 1,
    tickCount: Math.max(0, Number(raw.tickCount) || 0),
    lastTickAt: Number(raw.lastTickAt) || now,
    districts: {} as Record<DistrictId, DistrictNode>,
    rivalDons: {},
    activePlots: Array.isArray(raw.activePlots) ? raw.activePlots.slice(0, 12) : [],
    era:
      raw.era && raw.era.eraId && raw.era.eraId in ERA_MODIFIERS
        ? {
            eraId: raw.era.eraId,
            eraIndex: Number(raw.era.eraIndex) || 0,
            startedAt: Number(raw.era.startedAt) || now,
            endsAt: Number(raw.era.endsAt) || now + CITY_ERA_DURATION_SEC,
            durationSec: Number(raw.era.durationSec) || CITY_ERA_DURATION_SEC,
          }
        : base.era,
    yamMessages: Array.isArray(raw.yamMessages) ? raw.yamMessages.slice(0, 40) : base.yamMessages,
    yamAwaySummary: raw.yamAwaySummary || null,
    lastStats: raw.lastStats
      ? {runnerSuccess: Number(raw.lastStats.runnerSuccess) || 0, runnerAmbush: Number(raw.lastStats.runnerAmbush) || 0, revolts: Number(raw.lastStats.revolts) || 0, plotsFoiled: Number(raw.lastStats.plotsFoiled) || 0,}
      : base.lastStats,
  };
  for (const id of DISTRICT_ORDER) {
    const def = base.districts[id];
    const saved = raw.districts[id];
    if (!saved || typeof saved !== "object") {sim.districts[id] = def;} else {
      sim.districts[id] = {
        ...def,
        controllerId: String(saved.controllerId || def.controllerId),
        nativeAllegianceId: String(saved.nativeAllegianceId || def.nativeAllegianceId),
        loyalty: clamp(Number(saved.loyalty ?? def.loyalty), 0, 100),
        heat: clamp(Number(saved.heat ?? def.heat), 0, 100),
        isLockdown: Boolean(saved.isLockdown),
        assignedLieutenantId: saved.assignedLieutenantId || null,
        assimilationTicks: Math.max(0, Number(saved.assimilationTicks) || 0),
        heatSinkUntil: Number(saved.heatSinkUntil) || 0,
        fortifiedUntil: Number(saved.fortifiedUntil) || 0,
        vacuumUntilTick: Number(saved.vacuumUntilTick) || 0,
        revoltLastTick: Number(saved.revoltLastTick) || 0,
        raidCooldownTicks: Math.max(0, Math.floor(Number(saved.raidCooldownTicks) || 0)),
        dirtyBuffer: Math.max(0, Number(saved.dirtyBuffer) || 0),
      };
    }
  }
  for (const don of INITIAL_RIVAL_DONS) {
    const saved = raw.rivalDons?.[don.id];
    sim.rivalDons[don.id] = saved
      ? {
          ...don,
          ...saved,
          dirtyReserves: Math.max(0, Number(saved.dirtyReserves ?? don.dirtyReserves)),
          power: Math.max(10, Number(saved.power ?? don.power)),
          defeated: !!saved.defeated,
          defeatedAtTick: Number(saved.defeatedAtTick) || 0,
          lastEvalTick: Number(saved.lastEvalTick) || 0,
          frontLevel: Math.max(1, Number(saved.frontLevel ?? don.frontLevel)),
          bribeCount: Math.max(0, Number(saved.bribeCount) || 0),
        }
      : { ...don, lastEvalTick: 0 };
  }
  return sim;
}
export const AGENT_CAPACITY = 48;
export const AGENT_STRIDE = 12;
export class AgentMutableStore {
  public readonly data = new Float32Array(AGENT_CAPACITY * AGENT_STRIDE);
  public activeCount = 0;
  private readonly routes: Array<Array<[number, number]> | null> = new Array(AGENT_CAPACITY).fill(null);
  private readonly routeCumT: Array<Float32Array | null> = new Array(AGENT_CAPACITY).fill(null);
  public clear(): void {
    this.data.fill(0);
    this.routes.fill(null);
    this.routeCumT.fill(null);
    this.activeCount = 0;
  }
  public releaseSlot(slot: number): void {
    if (slot >= 0 && slot < AGENT_CAPACITY) {
      this.data[slot * AGENT_STRIDE] = 0;
      this.routes[slot] = null;
      this.routeCumT[slot] = null;
    }
  }
  public spawn(
    kind: SimAgentKind,
    startX: number,
    startZ: number,
    targetX: number,
    targetZ: number,
    speed: number,
    districtIdx: number,
    targetDistrictIdx: number,
    waypoints?: Array<[number, number]>
  ): number {
    for (let i = 0; i < AGENT_CAPACITY; i++) {
      const off = i * AGENT_STRIDE;
      if (this.data[off] === 0) {
        const hasRoute = Array.isArray(waypoints) && waypoints.length >= 2;
        const sx = hasRoute ? waypoints![0][0] : startX;
        const sz = hasRoute ? waypoints![0][1] : startZ;
        const tx = hasRoute ? waypoints![1][0] : targetX;
        const tz = hasRoute ? waypoints![1][1] : targetZ;
        this.data[off] = 1;
        this.data[off + 1] = kind;
        this.data[off + 2] = sx;
        this.data[off + 3] = sz;
        this.data[off + 4] = sx;
        this.data[off + 5] = sz;
        this.data[off + 6] = tx;
        this.data[off + 7] = tz;
        this.data[off + 8] = 0;
        this.data[off + 9] = speed;
        this.data[off + 10] = districtIdx;
        this.data[off + 11] = targetDistrictIdx;
        if (hasRoute) {
          const n = waypoints!.length;
          const cum = new Float32Array(n);
          let total = 0;
          for (let k = 1; k < n; k++) {total += Math.hypot(waypoints![k][0] - waypoints![k - 1][0], waypoints![k][1] - waypoints![k - 1][1]); cum[k] = total;}
          if (total > 1e-4) {for (let k = 1; k < n; k++) cum[k] /= total;} else {for (let k = 1; k < n; k++) cum[k] = k / (n - 1);}
          this.routes[i] = waypoints!;
          this.routeCumT[i] = cum;
        } else {this.routes[i] = null; this.routeCumT[i] = null;}
        this.recount();
        return i;
      }
    }
    return -1;
  }
  public countKind(kind: SimAgentKind, districtIdx?: number): number {
    let c = 0;
    for (let i = 0; i < AGENT_CAPACITY; i++) {const off = i * AGENT_STRIDE; if (this.data[off] === 1 && this.data[off + 1] === kind) {if (districtIdx === undefined || this.data[off + 10] === districtIdx) c++;}}
    return c;
  }
  public recount(): void {
    let c = 0;
    for (let i = 0; i < AGENT_CAPACITY; i++) {if (this.data[i * AGENT_STRIDE] === 1) c++;}
    this.activeCount = c;
  }
  public stepVisualLerp(dt: number): void {
    const safeDt = Math.min(0.1, Math.max(0, dt));
    for (let i = 0; i < AGENT_CAPACITY; i++) {
      const off = i * AGENT_STRIDE;
      if (this.data[off] !== 1) continue;
      let p = this.data[off + 8] + this.data[off + 9] * safeDt;
      if (p >= 1) {p = 1;}
      this.data[off + 8] = p;
      const route = this.routes[i];
      const cum = this.routeCumT[i];
      if (route && cum && route.length >= 2) {
        let seg = route.length - 2;
        for (let k = 0; k < route.length - 1; k++) {if (p <= cum[k + 1] || k === route.length - 2) {seg = k; break;}}
        const t0 = cum[seg];
        const t1 = cum[seg + 1];
        const u = t1 > t0 + 1e-6 ? clamp((p - t0) / (t1 - t0), 0, 1) : 1;
        const sx = route[seg][0];
        const sz = route[seg][1];
        const tx = route[seg + 1][0];
        const tz = route[seg + 1][1];
        this.data[off + 4] = sx;
        this.data[off + 5] = sz;
        this.data[off + 6] = tx;
        this.data[off + 7] = tz;
        this.data[off + 2] = sx + (tx - sx) * u;
        this.data[off + 3] = sz + (tz - sz) * u;
      } else {
        const sx = this.data[off + 4];
        const sz = this.data[off + 5];
        const tx = this.data[off + 6];
        const tz = this.data[off + 7];
        this.data[off + 2] = sx + (tx - sx) * p;
        this.data[off + 3] = sz + (tz - sz) * p;
      }
    }
  }
}
export function calcCrewEscortFactor(player: any): number {
  const crew = Array.isArray(player?.crew) ? player.crew : [];
  const nowSec = Date.now() / 1000;
  let power = 0;
  for (const c of crew) {
    if (!c || c.injury || (c.injured_until && c.injured_until > nowSec) || c.status === "kidnapped") continue;
    const muscle = Number(c.stats?.muscle) || 5;
    const wheels = Number(c.stats?.wheels) || 5;
    const lvl = Number(c.lvl) || 1;
    const hasGear = c.loadout && (c.loadout.primary || c.loadout.secondary || c.loadout.melee) ? 1.25 : 1.0;
    power += (muscle + wheels * 0.5 + lvl * 2) * hasGear;
  }
  return clamp(power / 160, 0, 0.85);
}
export function getLieutenantCred(player: any, crewId: string | null): number {
  if (!crewId || !Array.isArray(player?.crew)) return 0;
  const nowSec = Date.now() / 1000;
  const c = player.crew.find((x: any) => x && x.id === crewId);
  if (!c || c.injury || (c.injured_until && c.injured_until > nowSec) || c.status === "kidnapped") return 0;
  const lvl = Number(c.lvl) || 1;
  const traits = Array.isArray(c.traits) ? c.traits.length : 0;
  const brains = Number(c.stats?.brains) || 5;
  return lvl * 3 + brains + traits * 4;
}
export function districtHasLocalBusiness(player: any, districtId: DistrictId): boolean {
  const plots = Array.isArray(player?.player_plots) ? player.player_plots : [];
  for (const pl of plots) {if (pl?.isUnlocked && pl?.hustleID && resolvePlotDistrict(pl.plotID) === districtId) {return true;}}
  const fronts = player?.fronts || {};
  for (const [fid, lvl] of Object.entries(fronts)) {if (Number(lvl) > 0 && FRONT_ID_TO_DISTRICT[fid] === districtId) {return true;}}
  return false;
}
export function triggerRivalPowerVacuum(
  sim: WorldSimState,
  donId: string,
  now = Date.now() / 1000
): DistrictId[] {
  const don = sim.rivalDons[donId];
  if (don) {don.defeated = true; don.defeatedAtTick = sim.tickCount;}
  const fractured: DistrictId[] = [];
  for (const id of DISTRICT_ORDER) {
    const d = sim.districts[id];
    if (d.controllerId === donId && d.nativeAllegianceId !== donId) {
      d.controllerId = "neutral";
      d.loyalty = 35;
      d.assimilationTicks = 0;
      d.vacuumUntilTick = sim.tickCount + POWER_VACUUM_TICKS;
      fractured.push(id);
    }
  }
  if (fractured.length > 0) {
    pushYamMessage(sim, {
      t: now,
      kind: "vacuum",
      title: `POWER VACUUM: ${don?.name || donId} TOPPLED`,
      body: `Unassimilated blocks (${fractured.map((f) => sim.districts[f].shortName).join(", ")}) fractured into independent crews for ${POWER_VACUUM_TICKS}s.`,
      districtId: fractured[0],
    });
  }
  return fractured;
}
export interface SimTickOutcome {
  dirtyDelta: number;
  raidDirtyLoss: number;
  heatDelta: number;
  eraChanged: boolean;
  newEraId?: CityEraId;
  events: string[];
  plotEvents: WorldSimPlotEvent[];
  affectedDistrictIds: DistrictId[];
}
export function advanceEraIfNeeded(
  sim: WorldSimState,
  now: number,
  emitYam = true
): CityEraId | null {
  if (now < sim.era.endsAt) return null;
  const elapsedPast = Math.max(0, now - sim.era.endsAt);
  const steps = 1 + Math.floor(elapsedPast / CITY_ERA_DURATION_SEC);
  const nextIndex = (sim.era.eraIndex + steps) % CITY_ERA_ORDER.length;
  const nextId = CITY_ERA_ORDER[nextIndex];
  const cycleStart = sim.era.endsAt + (steps - 1) * CITY_ERA_DURATION_SEC;
  sim.era = {eraId: nextId, eraIndex: nextIndex, startedAt: cycleStart, endsAt: cycleStart + CITY_ERA_DURATION_SEC, durationSec: CITY_ERA_DURATION_SEC,};
  if (emitYam) {const mod = ERA_MODIFIERS[nextId]; pushYamMessage(sim, {t: now, kind: "era", title: `CITY ERA: ${mod.name.toUpperCase()}`, body: mod.description,});}
  return nextId;
}
export function stepWorldSimTick(
  sim: WorldSimState,
  player: any,
  now: number,
  options?: {dtSec?: number; agents?: AgentMutableStore; offlineMode?: boolean; rnd?: () => number; offlineRaidBudget?: { remaining: number };}
): SimTickOutcome {
  const dtSec = clamp(options?.dtSec ?? 1, 0.25, 300);
  const offline = !!options?.offlineMode;
  const rnd = options?.rnd ?? Math.random;
  const agents = options?.agents;
  const raidBudget = options?.offlineRaidBudget;
  sim.tickCount += 1;
  sim.lastTickAt = now;
  const outcome: SimTickOutcome = {dirtyDelta: 0, raidDirtyLoss: 0, heatDelta: 0, eraChanged: false, events: [], plotEvents: [], affectedDistrictIds: [],};
  const nextEra = advanceEraIfNeeded(sim, now, !offline);
  if (nextEra) {
    outcome.eraChanged = true;
    outcome.newEraId = nextEra;
    outcome.events.push(`Era shifted to ${ERA_MODIFIERS[nextEra].name}`);
  }
  const eraMod = getEraModifiers(sim.era.eraId);
  const lieLowActive = Boolean(player?.lie_low_until && now < Number(player.lie_low_until));
  const plots = Array.isArray(player?.player_plots) ? player.player_plots : [];
  const activeHustlesByDist: Record<string, number> = {};
  for (const pl of plots) {if (pl?.isUnlocked && pl?.hustleID && !pl?.building) {const dId = resolvePlotDistrict(pl.plotID); activeHustlesByDist[dId] = (activeHustlesByDist[dId] || 0) + 1;}}
  const bleedDelta: Record<string, number> = {};
  for (const id of DISTRICT_ORDER) {
    const d = sim.districts[id];
    d.raidCooldownTicks = Math.max(0, Math.floor(Number(d.raidCooldownTicks) || 0) - 1);
    const sinkActive = now < d.heatSinkUntil;
    const hustleCount = activeHustlesByDist[id] || 0;
    const ambientGain = hustleCount > 0 && !lieLowActive ? Math.min(0.45, hustleCount * 0.09) * eraMod.heatGainMult * (sinkActive ? 0.35 : 1) : 0;
    const decayRate = (sinkActive ? HEAT_SINK_DECAY : NATURAL_HEAT_DECAY) + (lieLowActive ? 0.45 : 0);
    d.heat = clamp(Math.round((d.heat + (ambientGain - decayRate) * dtSec) * 100) / 100, 0, 100);
    if (d.heat >= 60) {
      for (const nbId of d.neighbors) {
        const nb = sim.districts[nbId];
        if (!nb || now < nb.heatSinkUntil) continue;
        bleedDelta[nbId] = (bleedDelta[nbId] || 0) + HEAT_BLEED_RATE * dtSec;
      }
    }
    if (d.vacuumUntilTick > 0 && sim.tickCount >= d.vacuumUntilTick) {d.vacuumUntilTick = 0;}
  }
  for (const id of DISTRICT_ORDER) {
    const d = sim.districts[id];
    if (bleedDelta[id]) {d.heat = clamp(Math.round((d.heat + bleedDelta[id]) * 100) / 100, 0, 100);}
    const wasLockdown = d.isLockdown;
    if (!wasLockdown && d.heat >= LOCKDOWN_TRIGGER_HEAT) {
      d.isLockdown = true;
      outcome.events.push(`Lockdown triggered in ${d.shortName}`);
      if (!offline && (d.controllerId === "player" || (activeHustlesByDist[id] || 0) > 0)) {
        pushYamMessage(sim, {
          t: now,
          kind: "lockdown",
          title: `TURF LOCKDOWN: ${d.shortName}`,
          body: `Police patrols locked down ${d.name} (${Math.round(d.heat)}% heat). Side hustles cut −55% until cooled below 50%. Front businesses stay immune.`,
          districtId: d.id,
        });
      }
    } else if (wasLockdown && d.heat < LOCKDOWN_CLEAR_HEAT) {d.isLockdown = false; outcome.events.push(`Lockdown cleared in ${d.shortName}`);}
  }
  for (let i = 0; i < DISTRICT_ORDER.length; i++) {
    if (!offline && (sim.tickCount + i) % 3 !== 0) continue;
    const id = DISTRICT_ORDER[i];
    const d = sim.districts[id];
    const bucketScale = offline ? Math.min(12, dtSec) : 3;
    if (d.controllerId !== d.nativeAllegianceId && d.controllerId !== "neutral") {
      const ltCred = d.controllerId === "player" ? getLieutenantCred(player, d.assignedLieutenantId) : 0;
      const hasFrontOrHustle = d.controllerId === "player" && districtHasLocalBusiness(player, d.id);
      const isFortified = now < d.fortifiedUntil;
      const stabilized = ltCred > 0 || hasFrontOrHustle || isFortified;
      if (stabilized) {
        d.assimilationTicks += bucketScale;
        const recovery = (0.04 + Math.min(0.12, ltCred * 0.002)) * bucketScale;
        d.loyalty = clamp(Math.round((d.loyalty + recovery) * 100) / 100, 0, 100);
        if (d.assimilationTicks >= ASSIMILATION_TICKS_REQUIRED) {
          d.nativeAllegianceId = d.controllerId;
          d.assimilationTicks = 0;
          if (!offline) {
            pushYamMessage(sim, {
              t: now,
              kind: "intel",
              title: `CULTURAL ASSIMILATION: ${d.shortName}`,
              body: `${d.name} has fully accepted ${d.controllerId === "player" ? "your Syndicate" : d.controllerId} rule.`,
              districtId: d.id,
            });
          }
        }
      } else {d.loyalty = clamp(Math.round((d.loyalty - UNSTABILIZED_LOYALTY_DRIFT * bucketScale) * 100) / 100, 0, 100);}
    } else if (d.controllerId === d.nativeAllegianceId) {d.loyalty = clamp(Math.round((d.loyalty + 0.03 * bucketScale) * 100) / 100, 0, 100);}
    if (
      d.loyalty < 30 && d.controllerId !== "neutral" && sim.tickCount - d.revoltLastTick >= REVOLT_INTERVAL_TICKS
    ) {
      d.revoltLastTick = sim.tickCount;
      if (rnd() < REVOLT_CHANCE) {
        const oldController = d.controllerId;
        d.controllerId = oldController !== d.nativeAllegianceId ? d.nativeAllegianceId : "neutral";
        d.loyalty = 45;
        d.assimilationTicks = 0;
        sim.lastStats.revolts += 1;
        outcome.events.push(`Street Revolt in ${d.shortName} (${oldController} -> ${d.controllerId})`);
        if (!offline) {
          pushYamMessage(sim, {
            t: now,
            kind: "revolt",
            title: `STREET REVOLT IN ${d.shortName}!`,
            body: `Low loyalty sparked an uprising in ${d.name}. Control flipped to ${d.controllerId === "neutral" ? "Independent Street Crews" : d.nativeFactionName}!`,
            districtId: d.id,
          });
        }
      }
    }
  }
  for (const plot of sim.activePlots) {
    if (plot.status !== "active" || now < plot.resolvesAt) continue;
    const target = sim.districts[plot.targetDistrictId];
    if (!target) {plot.status = "resolved"; continue;}
    const distLabel = getDistrictDisplayName(target.id, target.shortName);
    const distRegion = getDistrictRegion(target.id);
    if (plot.type === "RAID") {
      if ((Number(target.raidCooldownTicks) || 0) > 0) {
        plot.status = "resolved";
        continue;
      }
      if (offline && raidBudget && raidBudget.remaining <= 0) {
        plot.status = "resolved";
        continue;
      }
      const uncollectedPool = getDistrictUncollectedDirtyPool(target, player);
      if (uncollectedPool < MIN_RAID_DIRTY_POOL) {
        plot.status = "resolved";
        continue;
      }
      const covertBonus = eraMod.covertRaidMult;
      const theftPct = clamp(RAID_POOL_THEFT_PCT * covertBonus, 0.15, 0.45);
      const desiredLoss = Math.max(1, Math.floor(uncollectedPool * theftPct));
      const loss = deductDistrictUncollectedDirtyPool(target, player, desiredLoss);
      if (loss <= 0) {
        plot.status = "resolved";
        continue;
      }
      const cause = determineRaidCause(sim, target, player, now);
      const loyDrop = Math.round(10 * covertBonus);
      const heatAdd = Math.round(12 * eraMod.heatGainMult * 100) / 100;
      target.raidCooldownTicks = DISTRICT_RAID_COOLDOWN_TICKS;
      if (offline && raidBudget) {raidBudget.remaining = Math.max(0, raidBudget.remaining - 1);}
      outcome.raidDirtyLoss += loss;
      target.loyalty = clamp(target.loyalty - loyDrop, 0, 100);
      target.heat = clamp(Math.round((target.heat + heatAdd) * 100) / 100, 0, 100);
      if (target.heat >= LOCKDOWN_TRIGGER_HEAT) target.isLockdown = true;
      if (target.loyalty < 15 && target.controllerId === "player" && target.vacuumUntilTick <= sim.tickCount) {target.controllerId = plot.donId; target.loyalty = 42;}
      plot.outcomeText = `${plot.donName} raided ${distLabel} · -GH₵${loss.toLocaleString()} dirty`;
      outcome.plotEvents.push({
        rivalId: plot.donId,
        rivalName: plot.donName,
        districtId: target.id,
        districtName: distLabel,
        region: distRegion,
        eventType: "RAID",
        dirtyDelta: -loss,
        loyaltyDelta: -loyDrop,
        heatDelta: heatAdd,
        cause,
        text: plot.outcomeText,
      });
      outcome.affectedDistrictIds.push(target.id);
    } else if (plot.type === "POACH_FRONT") {
      if (target.loyalty >= 60) {
        plot.outcomeText = `Poach attempt in ${distLabel} failed (60%+ Loyalty immunity)`;
      } else {
        target.loyalty = clamp(target.loyalty - 14, 0, 100);
        const skim = Math.min(Math.max(0, Number(player?.dirty) || 0), 1800);
        if (target.controllerId === "player" && skim > 0) outcome.dirtyDelta -= skim;
        plot.outcomeText = `${plot.donName} poached front contacts in ${distLabel} (-14% loyalty)`;
        outcome.plotEvents.push({
          rivalId: plot.donId,
          rivalName: plot.donName,
          districtId: target.id,
          districtName: distLabel,
          region: distRegion,
          eventType: "POACH_FRONT",
          dirtyDelta: target.controllerId === "player" ? -skim : 0,
          loyaltyDelta: -14,
          heatDelta: 0,
          text: plot.outcomeText,
        });
        outcome.affectedDistrictIds.push(target.id);
      }
    } else {
      const heatAdd = Math.round(18 * eraMod.heatGainMult * 100) / 100;
      target.heat = clamp(Math.round((target.heat + heatAdd) * 100) / 100, 0, 100);
      if (target.heat >= LOCKDOWN_TRIGGER_HEAT) target.isLockdown = true;
      const pHeat = target.controllerId === "player" ? Math.round(6 * eraMod.heatGainMult) : 0;
      if (pHeat > 0) {outcome.heatDelta += pHeat;}
      plot.outcomeText = `${plot.donName} leaked intel to CID in ${distLabel}`;
      outcome.plotEvents.push({
        rivalId: plot.donId,
        rivalName: plot.donName,
        districtId: target.id,
        districtName: distLabel,
        region: distRegion,
        eventType: "SNITCH_LEAK",
        dirtyDelta: 0,
        loyaltyDelta: 0,
        heatDelta: pHeat || heatAdd,
        text: plot.outcomeText,
      });
      outcome.affectedDistrictIds.push(target.id);
    }
    plot.status = "resolved";
    outcome.events.push(plot.outcomeText);
    if (!offline) {pushYamMessage(sim, {t: now, kind: "plot", title: `PLOT EXECUTED: ${plot.donName}`, body: plot.outcomeText, districtId: target.id,});}
  }
  if (sim.activePlots.length > 10) {sim.activePlots = sim.activePlots.filter((p) => p.status === "active").concat(sim.activePlots.filter((p) => p.status !== "active").slice(-4));}
  const donIds = Object.keys(sim.rivalDons);
  for (let i = 0; i < donIds.length; i++) {
    if (!offline && (sim.tickCount + i * 3) % 15 !== 0) continue;
    if (offline && i !== sim.tickCount % Math.max(1, donIds.length)) continue;
    const don = sim.rivalDons[donIds[i]];
    if (!don || don.defeated) continue;
    don.lastEvalTick = sim.tickCount;
    const ownedDistricts = DISTRICT_ORDER.map((id) => sim.districts[id]).filter((d) => d.controllerId === don.id);
    if (ownedDistricts.length === 0) continue;
    don.dirtyReserves += ownedDistricts.length * (1200 + don.frontLevel * 450);
    const hotOwned = ownedDistricts.find((d) => d.heat >= 62);
    const weakOwned = ownedDistricts.find((d) => d.loyalty < 46);
    if (hotOwned && don.dirtyReserves >= 12000 && (don.trait === "Paranoid" || hotOwned.heat >= 76)) {
      don.dirtyReserves -= 12000;
      hotOwned.heat = clamp(hotOwned.heat - 22, 0, 100);
      don.bribeCount += 1;
      continue;
    }
    if (weakOwned && don.dirtyReserves >= 8000 && (don.trait === "Honorable" || don.trait === "Paranoid")) {
      don.dirtyReserves -= 8000;
      weakOwned.loyalty = clamp(weakOwned.loyalty + 14, 0, 100);
      weakOwned.fortifiedUntil = now + 90;
      continue;
    }
    if (don.dirtyReserves >= 22000 && don.trait === "Greedy" && don.frontLevel < 8 && rnd() < 0.45) {
      don.dirtyReserves -= 22000;
      don.frontLevel += 1;
      don.power += 18;
      continue;
    }
    const activeCount = sim.activePlots.filter((p) => p.status === "active").length;
    if (activeCount < 2 && don.dirtyReserves >= 10000) {
      const candidateTargets: DistrictNode[] = [];
      for (const owned of ownedDistricts) {
        for (const nbId of owned.neighbors) {
          const nb = sim.districts[nbId];
          if (!nb || nb.controllerId === don.id) continue;
          if (nb.vacuumUntilTick > sim.tickCount) continue;
          if (sim.activePlots.some((p) => p.status === "active" && p.targetDistrictId === nb.id)) continue;
          candidateTargets.push(nb);
        }
      }
      if (candidateTargets.length > 0) {
        candidateTargets.sort((a, b) => {
          const scoreA = (a.controllerId === "player" ? -20 : 0) + a.loyalty;
          const scoreB = (b.controllerId === "player" ? -20 : 0) + b.loyalty;
          return scoreA - scoreB;
        });
        const target = candidateTargets[0];
        let plotType: VisiblePlotType = "RAID";
        if (don.trait === "Greedy") {plotType = target.loyalty < 60 && rnd() < 0.65 ? "POACH_FRONT" : "RAID";} else if (don.trait === "Schemer") {plotType = rnd() < 0.55 ? "SNITCH_LEAK" : "POACH_FRONT";} else if (don.trait === "Paranoid") {plotType = rnd() < 0.6 ? "SNITCH_LEAK" : "RAID";} else {plotType = "RAID";}
        if (plotType === "POACH_FRONT" && target.loyalty >= 60) {plotType = "RAID";}
        if (plotType === "RAID") {
          const raidEligible = (Number(target.raidCooldownTicks) || 0) <= 0
            && (!offline || !raidBudget || raidBudget.remaining > 0)
            && getDistrictUncollectedDirtyPool(target, player) >= MIN_RAID_DIRTY_POOL;
          if (!raidEligible) {
            if (don.trait === "Schemer" || don.trait === "Paranoid") {
              plotType = "SNITCH_LEAK";
            } else {
              continue;
            }
          }
        }
        don.dirtyReserves -= 10000;
        const warningSec = 35 + Math.floor(rnd() * 25);
        const newPlot: ActiveRivalPlot = {
          id: makeUid("plot", sim.tickCount),
          donId: don.id,
          donName: don.name,
          trait: don.trait,
          type: plotType,
          targetDistrictId: target.id,
          targetDistrictName: target.name,
          startedAtTick: sim.tickCount,
          startedAt: now,
          resolvesAt: now + warningSec,
          status: "active",
        };
        sim.activePlots.push(newPlot);
        if (!offline && target.controllerId === "player") {
          pushYamMessage(sim, {
            t: now,
            kind: "plot",
            title: `INTEL ALERT: ${don.name.toUpperCase()} (${don.trait.toUpperCase()})`,
            body: `${don.name} launched a ${plotType.replace("_", " ")} plot on ${target.shortName}! Impact in ${warningSec}s — inspect district to counter.`,
            districtId: target.id,
            plotId: newPlot.id,
            actionable: true,
          });
        }
      }
    }
  }
  if (agents && !offline) {syncStreetAgents(sim, player, agents, eraMod, now, outcome, rnd);}
  return outcome;
}
const SAFE_BRIDGE_SPINES_X = [-108.0, -52.0, -35.0, 35.0, 88.0, 108.0];
const DOWNTOWN_BRIDGE_SPINES_X = [-35.0, -19.2, 4.6, 22.0, 35.0];
export const DISTRICT_ROAD_ANCHORS: Record<DistrictId, Array<[number, number]>> = {
  kaneshie: [[-108, -74], [-88, -58], [-108, -42], [-52, -58], [-88, -12.6], [-70, 2.8]],
  nima: [[-35, -74], [-35, -58], [-35, -42], [22, -74], [22, -58], [22, -42]],
  east_legon: [[35, -74], [88, -74], [108, -58], [35, -42], [88, -42]],
  makola: [[-35, -12.6], [-19.2, 2.8], [-2.2, -12.6], [4.6, 2.8], [-19.2, 9.8]],
  osu: [[22, -12.6], [35, 2.8], [52, -12.6], [35, 9.8], [52, 2.8]],
  tema: [[88, -12.6], [108, 2.8], [88, 22.8], [108, 32.4], [88, 32.4]],
  jamestown: [[-108, 22.8], [-88, 32.4], [-52, 22.8], [-52, 49.6], [-35, 32.4]],
  labadi: [[-19.2, 22.8], [4.6, 32.4], [35, 22.8], [35, 49.6], [4.6, 49.6]],
};
export const DISTRICT_PATROL_ROADS: Record<DistrictId, Array<[number, number, number, number]>> = {
  kaneshie: [[-126, -74, -52, -74], [-108, -58, -52, -58], [-126, -42, -52, -42], [-108, -12.6, -52, -12.6], [-108, -88, -108, -12.6], [-52, -88, -52, 9.8],],
  nima: [[-35, -88, 22, -88], [-35, -74, 22, -74], [-35, -58, 22, -58], [-35, -42, 22, -42], [-35, -88, -35, -42], [22, -88, 22, -42],],
  east_legon: [[35, -88, 126, -88], [35, -74, 126, -74], [35, -58, 126, -58], [35, -42, 126, -42], [35, -88, 35, -42], [88, -88, 88, -42], [108, -88, 108, -42],],
  makola: [[-35, -12.6, 4.6, -12.6], [-35, 2.8, 4.6, 2.8], [-35, 9.8, 4.6, 9.8], [-35, -12.6, -35, 9.8], [-19.2, -12.6, -19.2, 9.8], [4.6, -12.6, 4.6, 9.8],],
  osu: [[4.6, -12.6, 52, -12.6], [4.6, 2.8, 52, 2.8], [4.6, 9.8, 52, 9.8], [35, -12.6, 35, 9.8], [52, -12.6, 52, 9.8],],
  tema: [[70, -12.6, 126, -12.6], [70, 2.8, 126, 2.8], [70, 22.8, 126, 22.8], [70, 32.4, 126, 32.4], [70, 40.4, 126, 40.4], [88, 2.8, 88, 40.4], [108, 2.8, 108, 40.4],],
  jamestown: [[-126, 22.8, -52, 22.8], [-108, 32.4, -52, 32.4], [-108, 40.4, -52, 40.4], [-108, 49.6, -52, 49.6], [-108, 22.8, -108, 49.6], [-52, 22.8, -52, 49.6],],
  labadi: [[-19.2, 22.8, 35, 22.8], [-19.2, 32.4, 35, 32.4], [-19.2, 40.4, 35, 40.4], [-19.2, 49.6, 35, 49.6], [4.6, 22.8, 4.6, 49.6], [35, 22.8, 35, 49.6],],
};
export function buildRoadBridgeRoute(
  originId: DistrictId,
  destId: DistrictId,
  rnd: () => number = Math.random,
  sidewalkOffset = 0
): Array<[number, number]> {
  const oPool = DISTRICT_ROAD_ANCHORS[originId] || DISTRICT_ROAD_ANCHORS.makola;
  const dPool = DISTRICT_ROAD_ANCHORS[destId] || DISTRICT_ROAD_ANCHORS.osu;
  const oPt = oPool[Math.floor(rnd() * oPool.length)];
  let dPt = dPool[Math.floor(rnd() * dPool.length)];
  if (oPt[0] === dPt[0] && oPt[1] === dPt[1] && dPool.length > 1) {dPt = dPool[(dPool.indexOf(dPt) + 1) % dPool.length];}
  const sx = oPt[0];
  const sz = oPt[1];
  const tx = dPt[0];
  const tz = dPt[1];
  const raw: Array<[number, number]> = [[sx, sz]];
  if (Math.abs(sz - tz) < 0.05) {raw.push([tx, tz]);} else {
    const useDowntownSpines = sx >= -36 && sx <= 36 && tx >= -36 && tx <= 36 && sz >= -13 && tz >= -13;
    const spines = useDowntownSpines ? DOWNTOWN_BRIDGE_SPINES_X : SAFE_BRIDGE_SPINES_X;
    let bestSpine = spines[0];
    let bestCost = Infinity;
    for (const sp of spines) {const cost = Math.abs(sx - sp) + Math.abs(tx - sp); if (cost < bestCost) {bestCost = cost; bestSpine = sp;}}
    if (Math.abs(bestSpine - sx) > 0.1) raw.push([bestSpine, sz]);
    if (Math.abs(sz - tz) > 0.1) raw.push([bestSpine, tz]);
    if (Math.abs(bestSpine - tx) > 0.1) raw.push([tx, tz]);
  }
  const off = clamp(sidewalkOffset, -0.58, 0.58);
  const out: Array<[number, number]> = [];
  for (const pt of raw) {
    const px = pt[0] + off;
    const pz = pt[1] + off;
    const last = out[out.length - 1];
    if (!last || Math.hypot(px - last[0], pz - last[1]) > 0.25) {out.push([px, pz]);}
  }
  if (out.length < 2) {out.push([out[0][0] + 2.0, out[0][1]]);}
  return out;
}
function syncStreetAgents(
  sim: WorldSimState,
  player: any,
  agents: AgentMutableStore,
  eraMod: EraModifiers,
  now: number,
  outcome: SimTickOutcome,
  rnd: () => number
): void {
  const data = agents.data;
  const hubs: DistrictId[] = ["makola", "osu", "labadi"];
  const escortMitigation = calcCrewEscortFactor(player);
  for (let i = 0; i < AGENT_CAPACITY; i++) {
    const off = i * AGENT_STRIDE;
    if (data[off] !== 1) continue;
    if (data[off + 8] >= 0.99) {
      const kind = data[off + 1] as SimAgentKind;
      const dIdx = Math.round(data[off + 10]);
      const tIdx = Math.round(data[off + 11]);
      const startDistrict = sim.districts[DISTRICT_ORDER[dIdx]];
      const targetDistrict = sim.districts[DISTRICT_ORDER[tIdx]];
      if (kind === 0 || kind === 1) {
        const hazard = (startDistrict?.isLockdown || targetDistrict?.isLockdown ? 0.16 : 0) + (targetDistrict && targetDistrict.controllerId !== "player" && targetDistrict.controllerId !== "neutral" ? 0.14 : 0);
        const ambushProb = clamp(hazard * eraMod.runnerAmbushMult * (1 - escortMitigation), 0, 0.55);
        if (ambushProb > 0 && rnd() < ambushProb) {
          sim.lastStats.runnerAmbush += 1;
          const lost = Math.min(Math.max(0, Math.floor((Number(player?.dirty) || 0) * 0.015)), 1500);
          if (lost > 0) outcome.dirtyDelta -= lost;
          if (sim.lastStats.runnerAmbush % 3 === 1) {
            pushYamMessage(sim, {
              t: now,
              kind: "runner",
              title: `RUNNER INTERCEPTED (${targetDistrict?.shortName || "ACCRA"})`,
              body: `Courier hit a roadblock${lost ? ` (-GH₵${lost.toLocaleString()} dirty)` : ""}. Assign Crew muscle/loadouts or clear Lockdown.`,
              districtId: targetDistrict?.id,
            });
          }
        } else {
          sim.lastStats.runnerSuccess += 1;
          const skimPenalty = startDistrict && startDistrict.loyalty < 30 ? 0.75 : 1.0;
          const bonus = Math.round((kind === 1 ? 180 : 120) * skimPenalty * (startDistrict && startDistrict.loyalty >= 60 ? 1.15 : 1));
          outcome.dirtyDelta += bonus;
        }
      }
      agents.releaseSlot(i);
    }
  }
  agents.recount();
  const hasOwnedFronts = Object.values(player?.fronts || {}).some((lvl: any) => Number(lvl) > 0);
  const ownedPlots = (player?.player_plots || []).filter((pl: any) => pl?.isUnlocked && pl?.hustleID);
  const desiredRunners = clamp(1 + Math.min(4, ownedPlots.length) + (hasOwnedFronts ? 2 : 0), 1, 7);
  const curRunners = agents.countKind(0) + agents.countKind(1);
  if (curRunners < desiredRunners) {
    const playerDists = DISTRICT_ORDER.filter((id) => sim.districts[id].controllerId === "player" || districtHasLocalBusiness(player, id));
    const originId = playerDists.length ? playerDists[Math.floor(rnd() * playerDists.length)] : "makola";
    const destId = hubs[Math.floor(rnd() * hubs.length)];
    const origin = sim.districts[originId];
    const dest = sim.districts[destId];
    if (origin && dest) {
      const isOkada = rnd() < 0.45;
      const laneOff = isOkada ? 0.0 : (rnd() < 0.5 ? 0.55 : -0.55);
      const route = buildRoadBridgeRoute(originId, destId, rnd, laneOff);
      const first = route[0];
      const last = route[route.length - 1];
      let routeLen = 0;
      for (let k = 1; k < route.length; k++) {routeLen += Math.hypot(route[k][0] - route[k - 1][0], route[k][1] - route[k - 1][1]);}
      const baseUnitsPerSec = isOkada ? 6.5 : 3.2;
      const speed = clamp(baseUnitsPerSec / Math.max(18, routeLen), 0.035, isOkada ? 0.16 : 0.095);
      agents.spawn(isOkada ? 1 : 0, first[0], first[1], last[0], last[1], speed, DISTRICT_ORDER.indexOf(originId), DISTRICT_ORDER.indexOf(destId), route);
    }
  }
  for (let dIdx = 0; dIdx < DISTRICT_ORDER.length; dIdx++) {
    const districtId = DISTRICT_ORDER[dIdx];
    const d = sim.districts[districtId];
    const patrolRoads = DISTRICT_PATROL_ROADS[districtId] || DISTRICT_PATROL_ROADS.makola;
    const wantedCruisers = d.isLockdown || d.heat > 80 ? 2 : d.heat > 60 ? 1 : 0;
    const curCruisers = agents.countKind(3, dIdx);
    if (curCruisers < wantedCruisers) {
      const seg = patrolRoads[Math.floor(rnd() * patrolRoads.length)];
      const rev = rnd() < 0.5;
      const sx = rev ? seg[2] : seg[0];
      const sz = rev ? seg[3] : seg[1];
      const tx = rev ? seg[0] : seg[2];
      const tz = rev ? seg[1] : seg[3];
      agents.spawn(3, sx, sz, tx, tz, 0.12, dIdx, dIdx);
    }
    if (d.controllerId !== "player" && d.controllerId !== "neutral") {
      const curPatrols = agents.countKind(2, dIdx);
      if (curPatrols < 1) {
        const seg = patrolRoads[Math.floor(rnd() * patrolRoads.length)];
        const rev = rnd() < 0.5;
        const sx = rev ? seg[2] : seg[0];
        const sz = rev ? seg[3] : seg[1];
        const tx = rev ? seg[0] : seg[2];
        const tz = rev ? seg[1] : seg[3];
        agents.spawn(2, sx, sz, tx, tz, 0.075, dIdx, dIdx);
      }
    }
  }
}
export function fastForwardOffline(
  sim: WorldSimState,
  player: any,
  now = Date.now() / 1000
): YamAwaySummary | null {
  const lastAt = Number(sim.lastTickAt) || now;
  const elapsedSec = Math.max(0, Math.floor(now - lastAt));
  if (elapsedSec < 30) {sim.lastTickAt = now; return null;}
  const steps = Math.min(OFFLINE_MAX_MACRO_STEPS, Math.max(1, Math.floor(elapsedSec / 10)));
  const dtPerStep = elapsedSec / steps;
  const initialControllers: Record<DistrictId, string> = {} as Record<DistrictId, string>;
  const initialLockdowns: Record<DistrictId, boolean> = {} as Record<DistrictId, boolean>;
  let initialHeatSum = 0;
  let initialPlayerDistCount = 0;
  for (const id of DISTRICT_ORDER) {
    const d = sim.districts[id];
    initialControllers[id] = d.controllerId;
    initialLockdowns[id] = d.isLockdown;
    if (d.controllerId === "player") {
      initialHeatSum += Number(d.heat) || 0;
      initialPlayerDistCount += 1;
    }
  }
  const offlineRaidBudget = { remaining: calcOfflineRaidCap(elapsedSec) };
  const eraShifts: string[] = [];
  const plotsResolved: string[] = [];
  const plotEvents: WorldSimPlotEvent[] = [];
  const heatSpikes: string[] = [];
  const affectedDistrictSet = new Set<DistrictId>();
  let netDirtyDelta = 0;
  let raidDirtyLoss = 0;
  let simHeatDelta = 0;
  for (let s = 1; s <= steps; s++) {
    const stepNow = lastAt + s * dtPerStep;
    const res = stepWorldSimTick(sim, player, stepNow, {dtSec: Math.min(12, dtPerStep), offlineMode: true, offlineRaidBudget,});
    netDirtyDelta += res.dirtyDelta;
    raidDirtyLoss += res.raidDirtyLoss;
    simHeatDelta += res.heatDelta;
    if (res.eraChanged && res.newEraId) {eraShifts.push(ERA_MODIFIERS[res.newEraId].name);}
    for (const dId of res.affectedDistrictIds) {affectedDistrictSet.add(dId);}
    for (const pev of res.plotEvents) {plotEvents.push(pev);}
    for (const ev of res.events) {if (ev.includes("raided") || ev.includes("poached") || ev.includes("leaked")) {plotsResolved.push(ev);} else if (ev.includes("Lockdown triggered")) {heatSpikes.push(ev);}}
  }
  const turfFlips: string[] = [];
  const lockdowns: string[] = [];
  let finalHeatSum = 0;
  let finalPlayerDistCount = 0;
  for (const id of DISTRICT_ORDER) {
    const d = sim.districts[id];
    const distLabel = getDistrictDisplayName(id, d.shortName);
    if (d.controllerId !== initialControllers[id]) {
      turfFlips.push(`${distLabel}: ${initialControllers[id]} -> ${d.controllerId}`);
      affectedDistrictSet.add(id);
    }
    if (d.isLockdown && !initialLockdowns[id]) {
      lockdowns.push(`${distLabel} (${Math.round(d.heat)}% heat)`);
      affectedDistrictSet.add(id);
    }
    if (d.controllerId === "player") {
      finalHeatSum += Number(d.heat) || 0;
      finalPlayerDistCount += 1;
    }
  }
  const affectedDistrictIds = Array.from(affectedDistrictSet);
  const affectedRegions = Array.from(new Set(affectedDistrictIds.map((id) => getDistrictRegion(id))));
  const cleanLaundered = Array.isArray(player?.batches)
    ? player.batches.reduce((acc: number, b: any) => {
        const end = Number(b?.end || 0);
        if (end > lastAt && end <= now) {
          return acc + Math.max(0, Math.floor(Number(b.clean || b.out || 0)));
        }
        return acc;
      }, 0)
    : 0;
  const avgHeatBefore = initialPlayerDistCount > 0 ? initialHeatSum / initialPlayerDistCount : 0;
  const avgHeatAfter = finalPlayerDistCount > 0 ? finalHeatSum / finalPlayerDistCount : avgHeatBefore;
  const heatDelta = Math.round((avgHeatAfter - avgHeatBefore + simHeatDelta) * 10) / 10;
  const aggregated = aggregateOfflinePlotEvents(plotEvents);
  const aggregatedLines = aggregated.map((ev) => {
    const mult = ev.count > 1 ? ` (${ev.count}x)` : "";
    if (ev.eventType === "RAID") {
      return `${ev.rivalName} raided ${ev.districtName}${mult} · -GH₵${Math.abs(Math.round(ev.totalDirtyDelta)).toLocaleString()} dirty`;
    }
    if (ev.eventType === "POACH_FRONT") {
      return `${ev.rivalName} poached contacts in ${ev.districtName}${mult} (${ev.totalLoyaltyDelta}% loyalty)`;
    }
    return `${ev.rivalName} leaked intel in ${ev.districtName}${mult}`;
  });
  const raidCount = plotEvents.filter((e) => e.eventType === "RAID").length;
  sim.lastTickAt = now;
  if (turfFlips.length === 0 && lockdowns.length === 0 && plotsResolved.length === 0 && eraShifts.length === 0 && cleanLaundered === 0 && elapsedSec < 120) {return null;}
  const summary: YamAwaySummary = {
    from: lastAt,
    to: now,
    elapsedSec,
    ticksSimulated: steps,
    turfFlips: turfFlips.slice(0, 6),
    lockdowns: lockdowns.slice(0, 6),
    heatSpikes: heatSpikes.slice(0, 4),
    plotsResolved: aggregatedLines.length > 0 ? aggregatedLines.slice(0, 6) : plotsResolved.slice(0, 6),
    eraShifts: eraShifts.slice(0, 4),
    netDirtyDelta,
    plotEvents,
    affectedDistrictIds,
    affectedRegions,
    raidCount,
    raidDirtyLoss,
    cleanLaundered,
    heatDelta,
  };
  sim.yamAwaySummary = summary;
  pushYamMessage(sim, {
    t: now,
    kind: "intel",
    title: `WHILE YOU WERE AWAY (${Math.max(1, Math.round(elapsedSec / 60))}m)`,
    body: `${turfFlips.length} turf shift(s), ${aggregated.length} rival event(s), ${eraShifts.length} era transition(s).`,
  });
  return summary;
}
export function getDistrictYieldModifier(
  sim: WorldSimState | undefined | null,
  districtId: DistrictId
): { yieldMult: number; lockdownBlocked: boolean; skimMult: number; loyaltyBonus: boolean; heatMult: number } {
  if (!sim || !sim.districts?.[districtId]) {return { yieldMult: 1, lockdownBlocked: false, skimMult: 1, loyaltyBonus: false, heatMult: 1 };}
  const d = sim.districts[districtId];
  const eraMod = getEraModifiers(sim.era?.eraId);
  let yieldMult = d.isNightlifeCommercial ? eraMod.dirtyCashCommercialMult : 1;
  const heatMult = d.isLockdown || d.heat >= LOCKDOWN_TRIGGER_HEAT ? 0.45 : d.heat >= 60 ? 0.75 : 1;
  yieldMult *= heatMult;
  const loyaltyBonus = d.loyalty >= 60;
  if (loyaltyBonus) yieldMult *= 1.15;
  const skimMult = d.loyalty < 30 ? 0.75 : 1.0;
  return {yieldMult: yieldMult * skimMult, lockdownBlocked: d.isLockdown, skimMult, loyaltyBonus, heatMult,};
}
export function getDistrictHustleHeatMult(
  sim: WorldSimState | undefined | null,
  districtId: DistrictId
): { mult: number; heat: number; isLockdown: boolean; isPatrol: boolean; districtId: DistrictId } {
  if (!sim || !sim.districts?.[districtId]) {return { mult: 1, heat: 0, isLockdown: false, isPatrol: false, districtId };}
  const d = sim.districts[districtId];
  const heat = Math.max(0, Math.min(100, Number(d.heat) || 0));
  const isLockdown = Boolean(d.isLockdown) || heat >= LOCKDOWN_TRIGGER_HEAT;
  const isPatrol = !isLockdown && heat >= 60;
  const mult = isLockdown ? 0.45 : isPatrol ? 0.75 : 1;
  return { mult, heat, isLockdown, isPatrol, districtId };
}
export class WorldSimController {
  private timerId: ReturnType<typeof setInterval> | null = null;
  public readonly agents = new AgentMutableStore();
  private onTickCallback: ((outcome: SimTickOutcome) => void) | null = null;
  public start(onTick: (outcome: SimTickOutcome) => void): void {
    this.onTickCallback = onTick;
    if (this.timerId !== null) return;
    this.timerId = setInterval(() => {if (typeof document !== "undefined" && document.visibilityState === "hidden") return; this.onTickCallback?.({dirtyDelta: 0, raidDirtyLoss: 0, heatDelta: 0, eraChanged: false, events: [], plotEvents: [], affectedDistrictIds: [],});}, 1000);
  }
  public stop(): void {if (this.timerId !== null) {clearInterval(this.timerId); this.timerId = null;} this.onTickCallback = null;}
}
export const worldSimController = new WorldSimController();
