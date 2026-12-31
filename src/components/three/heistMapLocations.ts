import { ALL_66_HEISTS, getDailyHeists, type ExtendedHeist } from "../../data/heistsData";
import { TURF_PLOT_ZONE_IDS } from "../../data/gameData";
import { TOP_HEISTS } from "../../data/lateGame";
import { STORY_CHAPTERS, evaluateChapterState, isSystemUnlocked, getSystemUnlockChapter } from "../../store/slices/storySlice";
import { buildCityLayout, DEFAULT_LAYOUT_SEED } from "./cityLayout";
import {EMPIRE_BUILDINGS, EMPIRE_BUILDINGS_LIST, EMPIRE_TURF_BY_ID, EXTRA_FACILITY_SITES, NEW_CORE_FACILITY_SITES, NEW_TURF_PLOT_ORDER, RIVAL_STRONGHOLD_SITES, getEmpireTurfAt,} from "./ObuasiMapData";
export type HeistBuildingSource = "downtown" | "outer" | "mega" | "chain" | "core" | "rival" | "extra";
export interface ResolveHeistLocationOptions {
  playerPlots?: Array<{ plotID?: number; turfZoneId?: string; isUnlocked?: boolean }> | null;
  requireOpenTurf?: boolean;
}
export interface HeistLocationSpec {
  source: HeistBuildingSource;
  id: string;
  buildingLabel?: string;
  buildingType: string;
  offsetX?: number;
  offsetZ?: number;
  fallbacks?: Array<{ source: HeistBuildingSource; id: string; buildingLabel?: string }>;
}
export interface ResolvedHeistLocation {
  heistId: string;
  buildingId: string;
  zoomZoneId: string | null;
  buildingName: string;
  buildingType: string;
  tier: number;
  x: number;
  z: number;
  beaconHeight: number;
  zoneId: string;
  turfName: string;
  turfShortName: string;
  turfTier: number;
}
export type ActiveHeistStatus =
  | "ready" | "running" | "available" | "cooldown" | "limit_reached" | "locked";
export interface ActiveHeistMapMarker {
  key: string;
  heist: ExtendedHeist;
  location: ResolvedHeistLocation;
  zoneId: string;
  x: number;
  y: number;
  z: number;
  status: ActiveHeistStatus;
  isStoryTarget: boolean;
  rewardScaled: number;
  cooldownSec: number;
  runningEndSec: number;
  unlockChapter: number;
  readyAgain: boolean;
}
const CORE_FACILITY_COORDS: Record<
  string,
  { x: number; z: number; name: string; zoomZoneId: string; height: number }
> = {
  map_facility_mining:      { x: NEW_CORE_FACILITY_SITES.mining.x,      z: NEW_CORE_FACILITY_SITES.mining.z,      name: "Apex Gold Mine",               zoomZoneId: "core_mining",      height: 5.4 },
  map_facility_farm:        { x: NEW_CORE_FACILITY_SITES.farm.x,        z: NEW_CORE_FACILITY_SITES.farm.z,        name: "Rail Crossroads Farm",         zoomZoneId: "core_farm",        height: 4.8 },
  map_facility_methlab:     { x: NEW_CORE_FACILITY_SITES.methlab.x,     z: NEW_CORE_FACILITY_SITES.methlab.z,     name: "SecTech Synthesis Lab",        zoomZoneId: "core_methlab",     height: 5.0 },
  map_facility_workshop:    { x: NEW_CORE_FACILITY_SITES.workshop.x,    z: NEW_CORE_FACILITY_SITES.workshop.z,    name: "Apex Pit Blacksmith Forge",    zoomZoneId: "core_workshop",    height: 5.0 },
  map_facility_clinic:      { x: NEW_CORE_FACILITY_SITES.clinic.x,      z: NEW_CORE_FACILITY_SITES.clinic.z,      name: "General Hospital",             zoomZoneId: "core_medical",     height: 5.6 },
  map_facility_police:      { x: NEW_CORE_FACILITY_SITES.police.x,      z: NEW_CORE_FACILITY_SITES.police.z,      name: "Central Police HQ",            zoomZoneId: "core_heat",        height: 5.6 },
  map_facility_mansion:     { x: NEW_CORE_FACILITY_SITES.mansion.x,     z: NEW_CORE_FACILITY_SITES.mansion.z,     name: "Syndicate Home Base",          zoomZoneId: "core_mansion",     height: 5.8 },
  map_facility_bank:        { x: NEW_CORE_FACILITY_SITES.bank.x,        z: NEW_CORE_FACILITY_SITES.bank.z,        name: "National Bullion Bank",        zoomZoneId: "core_statement",   height: 6.4 },
  map_facility_casino:      { x: NEW_CORE_FACILITY_SITES.betting.x,     z: NEW_CORE_FACILITY_SITES.betting.z,     name: "Eastern Hub Underground Casino", zoomZoneId: "core_betting",   height: 6.0 },
  map_facility_commodities: { x: NEW_CORE_FACILITY_SITES.commodities.x, z: NEW_CORE_FACILITY_SITES.commodities.z, name: "South Rail Bullion Trade Hub", zoomZoneId: "core_commodities", height: 5.6 },
  map_facility_shop:        { x: NEW_CORE_FACILITY_SITES.shop.x,        z: NEW_CORE_FACILITY_SITES.shop.z,        name: "Eastern Town VIP Boutique",    zoomZoneId: "core_shop",        height: 5.2 },
  map_facility_musicstudio: { x: NEW_CORE_FACILITY_SITES.musicstudio.x, z: NEW_CORE_FACILITY_SITES.musicstudio.z, name: "Osu Highlife Studio",          zoomZoneId: "core_musicstudio", height: 5.8 },
  map_facility_robbery:     { x: NEW_CORE_FACILITY_SITES.robbery.x,     z: NEW_CORE_FACILITY_SITES.robbery.z,     name: "Nsawam Gunrunner Armory",      zoomZoneId: "core_robbery",     height: 5.6 },
  map_facility_bigman:      { x: NEW_CORE_FACILITY_SITES.bigman.x,      z: NEW_CORE_FACILITY_SITES.bigman.z,      name: "Iron Throne Big Man Overlook", zoomZoneId: "core_bigman",      height: 5.8 },
  map_facility_luxury:      { x: NEW_CORE_FACILITY_SITES.luxury.x,      z: NEW_CORE_FACILITY_SITES.luxury.z,      name: "Royal Golf VIP Heliport",      zoomZoneId: "core_luxury",      height: 6.6 },
  map_facility_cyberfraud:  { x: NEW_CORE_FACILITY_SITES.cyberfraud.x,  z: NEW_CORE_FACILITY_SITES.cyberfraud.z,  name: "Eastern Hub Cyber Ops",        zoomZoneId: "core_cyberfraud",  height: 5.4 },
};
const OUTER_KIND_FALLBACK_NAMES: Record<string, string> = {
  fuel: "District Fuel Depot",
  hotel: "Executive Trade Hotel",
  bank: "Commercial Bank Branch",
  hospital: "Regional Medical Clinic",
  library: "Civic Innovation Hub",
  cultural: "District Cultural Lounge",
  transit: "Regional Transit Hub",
  police: "District Patrol Post",
  fire: "District Fire Depot",
};
export const HEIST_LOCATION_MAP: Record<string, HeistLocationSpec> = {
  float: {source: "downtown", id: "post_office", buildingLabel: "Central Post & MoMo Kiosk", buildingType: "Tier 1 · Street Transfer Booth", fallbacks: [{ source: "downtown", id: "shops" }],},
  betting: {source: "chain", id: "chain_shop_1", buildingLabel: "Golden Mile Betting Shop", buildingType: "Tier 1 · Street Betting Parlour", fallbacks: [{ source: "downtown", id: "shops" }],},
  fuel_station: {source: "rival", id: "zone_14", buildingLabel: "Quarry Rim Stronghold Depot", buildingType: "Tier 1 · Pit Coalition Fuel Drop", fallbacks: [{ source: "downtown", id: "fuel" }],},
  kiosk_strip: {source: "chain", id: "chain_shop_2", buildingLabel: "Central Retail Kiosk Strip", buildingType: "Tier 1 · Street Kiosk Strip", fallbacks: [{ source: "downtown", id: "shops" }],},
  trotro_union: {source: "downtown", id: "transit_terminal", buildingLabel: "Central Trotro Terminal", buildingType: "Tier 1 · Union Ticket Booth", fallbacks: [{ source: "downtown", id: "post_office" }],},
  chop_bar_vault: {source: "outer", id: "ext_chop_garden", buildingLabel: "Highlife Chop Bar Garden", buildingType: "Tier 1 · Street Dining Spot", fallbacks: [{ source: "downtown", id: "makola" }],},
  timber_depot: {source: "downtown", id: "makola", buildingLabel: "Makola Market & Timber Registry", buildingType: "Tier 1 · Market Registry", fallbacks: [{ source: "chain", id: "chain_factory_3" }],},
  cold_store: {source: "chain", id: "chain_container_4", buildingLabel: "Dry-Port Mineral Berth Cold Store", buildingType: "Tier 1 · Strait Cold Storage Depot", fallbacks: [{ source: "downtown", id: "fuel" }],},
  port: {
    source: "outer",
    id: "ext_jamestown_fort",
    buildingLabel: "Pra River Barge & Container Yard",
    buildingType: "Tier 2 · Commercial Cargo Yard",
    offsetX: -1.6,
    offsetZ: 1.0,
    fallbacks: [{ source: "mega", id: "makolaGrandMarket" }],
  },
  phone_wholesaler: {source: "chain", id: "chain_shop_3", buildingLabel: "West Town Electronics Row", buildingType: "Tier 2 · Electronics Arcade", fallbacks: [{ source: "outer", id: "ext_univ_west" }],},
  pharmacy_depot: {source: "outer", id: "ext_lib_1", buildingLabel: "Foothill Pharma & Innovation Hub", buildingType: "Tier 2 · Commercial Pharmacy", fallbacks: [{ source: "outer", id: "ext_hotel_1" }],},
  bonded_warehouse: {source: "chain", id: "chain_factory_6", buildingLabel: "West Industrial Bonded Warehouse", buildingType: "Tier 2 · Bonded Freight Yard", fallbacks: [{ source: "chain", id: "chain_factory_5" }],},
  supermarket_drop: {source: "chain", id: "chain_shop_6", buildingLabel: "South Gate Mega Supermarket Row", buildingType: "Tier 2 · Commercial Supermarket", fallbacks: [{ source: "outer", id: "ext_makola_1" }],},
  car_dealership: {source: "mega", id: "racing", buildingLabel: "Accra Street Racing & Auto Showroom", buildingType: "Tier 2 · Commercial Showroom", fallbacks: [{ source: "outer", id: "ext_hotel_1" }],},
  boutique_vault: {source: "chain", id: "chain_shop_7", buildingLabel: "Osu Designer Boutique Arcade", buildingType: "Tier 2 · Designer Boutique Mall", fallbacks: [{ source: "outer", id: "ext_cult_1" }],},
  jewelry_wholesaler: {
    source: "mega",
    id: "makolaGrandMarket",
    buildingLabel: "Makola Gold Merchants Wing",
    buildingType: "Tier 2 · Gold Merchants Arcade",
    offsetX: 3.2,
    offsetZ: -2.0,
    fallbacks: [{ source: "outer", id: "ext_makola_1" }],
  },
  express_courier: {
    source: "mega",
    id: "kejetiaLorryStation",
    buildingLabel: "Kejetia Grand Freight Parcel Hall",
    buildingType: "Tier 2 · Express Lorry Freight Depot",
    offsetX: -2.8,
    offsetZ: 1.6,
    fallbacks: [{ source: "outer", id: "ext_hotel_2" }],
  },
  nightclub_cashout: {source: "outer", id: "ext_cult_1", buildingLabel: "Osu Mid-East VIP Lounge", buildingType: "Tier 2 · Nightlife Venue", fallbacks: [{ source: "mega", id: "racing" }],},
  hotel_vault: {source: "outer", id: "ext_hotel_1", buildingLabel: "East Ridge Executive Hotel Vault", buildingType: "Tier 2 · Resort Hospitality", fallbacks: [{ source: "outer", id: "ext_hotel_2" }],},
  private_hospital: {source: "outer", id: "ext_hotel_2", buildingLabel: "Wetlands Private Specialist Wing", buildingType: "Tier 2 · Private Medical Vault", fallbacks: [{ source: "outer", id: "ext_lib_1" }],},
  shipping_office: {
    source: "outer",
    id: "ext_jamestown_fort",
    buildingLabel: "Pra River Barge & Clearing Agency",
    buildingType: "Tier 2 · Coastal Shipping Office",
    offsetX: 1.6,
    offsetZ: -1.0,
    fallbacks: [{ source: "outer", id: "ext_cathedral_ridge" }],
  },
  cement_distributor: {source: "chain", id: "chain_container_1", buildingLabel: "West Harbour Cement & Materials Yard", buildingType: "Tier 2 · Materials Depot", fallbacks: [{ source: "chain", id: "chain_factory_5" }],},
  brewery_safe: {source: "chain", id: "chain_factory_5", buildingLabel: "Makola Beverage Bottling Plant", buildingType: "Tier 2 · Beverage Plant", fallbacks: [{ source: "chain", id: "chain_factory_6" }],},
  tanker: {source: "outer", id: "ext_lorry_park", buildingLabel: "Northern Ridge Lorry Toll Depot", buildingType: "Tier 3 · Highway Tanker Toll", fallbacks: [{ source: "outer", id: "ext_fuel_3" }],},
  gold_refinery_drop: {
    source: "core",
    id: "map_facility_commodities",
    buildingLabel: "South Rail Bullion Trade Hub",
    buildingType: "Tier 3 · Gold Transit Refinery",
    fallbacks: [{ source: "chain", id: "chain_container_3" }],
  },
  bauxite_rail: {source: "chain", id: "chain_factory_7", buildingLabel: "South Rail Heavy Mineral Works", buildingType: "Tier 3 · Mineral Rail Line", fallbacks: [{ source: "core", id: "map_facility_commodities" }],},
  cocoa_board_vault: {
    source: "chain",
    id: "chain_factory_1",
    buildingLabel: "SecTech Valley Cocoa Processing Vault",
    buildingType: "Tier 3 · Export Commodity Plant",
    fallbacks: [{ source: "chain", id: "chain_farm_5" }],
  },
  offshore_vessel: {
    source: "mega",
    id: "harbour",
    buildingLabel: "Tema Harbour Offshore Supply Berth",
    buildingType: "Tier 3 · Offshore Logistics Berth",
    offsetX: -6.0,
    offsetZ: 2.0,
    fallbacks: [{ source: "outer", id: "ext_bank_1" }],
  },
  telecom_server: {
    source: "core",
    id: "map_facility_cyberfraud",
    buildingLabel: "Eastern Hub Cyber Switching Centre",
    buildingType: "Tier 3 · High-Security Switching Hub",
    fallbacks: [{ source: "outer", id: "ext_hosp_1" }],
  },
  diamond_consignment: {
    source: "core",
    id: "map_facility_shop",
    buildingLabel: "Eastern Town Gem & Luxury Dispatch",
    buildingType: "Tier 3 · Industrial Minerals Dispatch",
    fallbacks: [{ source: "chain", id: "chain_shop_5" }],
  },
  armored_transit: {source: "chain", id: "chain_shop_5", buildingLabel: "East Town Commercial Bullion Plaza", buildingType: "Tier 3 · Armored Bullion Hub", fallbacks: [{ source: "outer", id: "ext_transit_1" }],},
  free_zone_warehouse: {source: "chain", id: "chain_container_3", buildingLabel: "Sakumono Export Processing Yard", buildingType: "Tier 3 · Free-Zone Vault", fallbacks: [{ source: "chain", id: "chain_farm_5" }],},
  manganese_dock: {source: "chain", id: "chain_container_5", buildingLabel: "West Marsh Heavy Mineral Depot", buildingType: "Tier 3 · Heavy Mineral Dock", fallbacks: [{ source: "outer", id: "ext_fuel_2" }],},
  oil_storage_depot: {source: "outer", id: "ext_fuel_3", buildingLabel: "BOST Petroleum Storage Office", buildingType: "Tier 3 · Petroleum Tank Farm", fallbacks: [{ source: "outer", id: "ext_fuel_1" }],},
  customs_confiscation: {source: "outer", id: "ext_bank_1", buildingLabel: "Labone Customs & Bank Seizure Lockup", buildingType: "Tier 3 · Customs Seizure Hangar", fallbacks: [{ source: "mega", id: "harbour" }],},
  textile_cartel: {source: "chain", id: "chain_shop_4", buildingLabel: "West Marsh Textile & Cold Depot", buildingType: "Tier 3 · Manufacturing & Cold Depot", fallbacks: [{ source: "outer", id: "ext_fuel_2" }],},
  gold_buyer_safe: {source: "outer", id: "ext_transit_1", buildingLabel: "Eastern Hub Licensed Gold Citadel", buildingType: "Tier 3 · Bullion Exchange", fallbacks: [{ source: "chain", id: "chain_shop_5" }],},
  quarry_explosives: {source: "outer", id: "ext_fuel_2", buildingLabel: "West Marsh Quarry Explosives Depot", buildingType: "Tier 3 · Heavy Extraction Depot", fallbacks: [{ source: "outer", id: "ext_fuel_1" }],},
  fertilizer_monopoly: {source: "chain", id: "chain_farm_5", buildingLabel: "Sakumono Fertilizer & Grain Silos", buildingType: "Tier 3 · Agri-Cartel Depot", fallbacks: [{ source: "chain", id: "chain_container_3" }],},
  airline_caterer: {source: "chain", id: "chain_factory_2", buildingLabel: "Kotoka East Smelter & Air Supply", buildingType: "Tier 3 · Industrial Air Supply", fallbacks: [{ source: "rival", id: "zone_10" }],},
  real_estate_escrow: {source: "core", id: "map_facility_casino", buildingLabel: "Eastern Town Syndicate Escrow Hall", buildingType: "Tier 3 · Real Estate Escrow", fallbacks: [{ source: "chain", id: "chain_shop_5" }],},
  lockup: {source: "mega", id: "concert", buildingLabel: "Central Basin Sovereign Gold Lockup", buildingType: "Tier 4 · Syndicate Bullion Lockup", offsetX: -2.8, offsetZ: 1.8,},
  casino: {source: "core", id: "map_facility_luxury", buildingLabel: "Royal Golf VIP High-Stakes Lounge", buildingType: "Tier 4 · High-Stakes VIP Vault",},
  crypto_exchange: {source: "chain", id: "chain_container_6", buildingLabel: "Kotoka West Off-Grid Crypto Hub", buildingType: "Tier 4 · Off-Grid Server Stronghold", offsetX: 1.8, offsetZ: -1.2,},
  luxury_car_ring: {source: "rival", id: "zone_6", buildingLabel: "Aburi Ridge Supercar Compound", buildingType: "Tier 4 · Exotic Motor Compound",},
  diplomatic_courier: {source: "core", id: "map_facility_bigman", buildingLabel: "Iron Throne Overlook Diplomatic Enclave", buildingType: "Tier 4 · Diplomatic Enclave", offsetX: -1.4, offsetZ: 1.0,},
  private_jet_charter: {source: "mega", id: "airport", buildingLabel: "Kotoka West VIP Charter Strongbox", buildingType: "Tier 4 · Private Aviation Vault", offsetX: -12.0, offsetZ: 2.0,},
  yacht_club_vault: {source: "extra", id: "studio_sw", buildingLabel: "Iron Throne Summit Media Vault", buildingType: "Tier 4 · Private Overlook Vault",},
  diamond_clearing: {source: "extra", id: "mine_canopy", buildingLabel: "Sanso Canopy Precious Minerals Shaft", buildingType: "Tier 4 · Precious Minerals Vault",},
  cartel_mansion: {source: "extra", id: "xstudio_west", buildingLabel: "Aburi Ridge Cartel Penthouse Vault", buildingType: "Tier 4 · Fortified Ridge Villa",},
  dockside_smuggling: {source: "mega", id: "achimota", buildingLabel: "Achimota Sanctuary Smuggler Cache", buildingType: "Tier 4 · Sanctuary Contraband Vault", offsetX: -2.0, offsetZ: 1.5,},
  presidential_hotel: {source: "mega", id: "golf", buildingLabel: "Royal Accra Golf Presidential Safe", buildingType: "Tier 4 · 5-Star Executive Club Safe",},
  arms_dealer_cache: {source: "core", id: "map_facility_robbery", buildingLabel: "Nsawam Border Gunrunner Armory", buildingType: "Tier 4 · Tactical Weapons Vault",},
  gold_air_cargo: {source: "chain", id: "chain_container_6", buildingLabel: "Kotoka West Bullion Air Freight Hub", buildingType: "Tier 4 · Armored Air Cargo Hold", offsetX: -1.8, offsetZ: 1.2,},
  state_lottery_vault: {source: "mega", id: "concert", buildingLabel: "National Arena & Lotteries Strongbox", buildingType: "Tier 4 · Central Civic Strongbox", offsetX: 2.8, offsetZ: -1.8,},
  offshore_fund_cache: {source: "extra", id: "mine_saddle", buildingLabel: "North Saddle Private Bullion Reserve", buildingType: "Tier 4 · Private Mining Vault",},
  central_bank: {source: "outer", id: "ext_black_star", buildingLabel: "Civic Basin Central Reserve Vault", buildingType: "Tier 5 · National Central Reserve", offsetX: -1.3, offsetZ: 0.9,},
  interbank_settlement: {source: "outer", id: "ext_black_star", buildingLabel: "Sovereign Clearing Mainframe Chamber", buildingType: "Tier 6 · Sovereign Clearing Vault", offsetX: 1.3, offsetZ: -0.9,},
  crude_super_tanker: {source: "mega", id: "airport", buildingLabel: "North Aviation Sovereign Cargo Hangar", buildingType: "Tier 6 · Sovereign Fuel & Air Hub", offsetX: -12.0, offsetZ: -6.0,},
  royal_ashanti_heritage: {source: "mega", id: "achimota", buildingLabel: "Achimota Sacred Heritage Strongroom", buildingType: "Tier 7 · National Heritage Chamber", offsetX: 2.0, offsetZ: -1.5,},
  jubilee_house_archive: {source: "core", id: "map_facility_bigman", buildingLabel: "Iron Throne State Archive Strongroom", buildingType: "Tier 7 · Diplomatic Archive Vault", offsetX: 1.4, offsetZ: -1.0,},
  global_diamond_consortium: {source: "mega", id: "golf", buildingLabel: "Royal Golf International Bullion Vault", buildingType: "Tier 7 · International Bullion Hub", offsetX: 2.5, offsetZ: -1.5,},
  sovereign: {source: "mega", id: "prison", buildingLabel: "Nsawam Maximum Sovereign Vault", buildingType: "Tier 8 · Maximum-Tier Gold Vault", offsetX: 3.5, offsetZ: 2.2,},
  billionaire_bunker: {source: "rival", id: "zone_6", buildingLabel: "Aburi Ridge Offshore Mega-Bunker", buildingType: "Tier 8 · Sovereign Ridge Fortress",},
  market_surge_intercept: {source: "mega", id: "makolaGrandMarket", buildingLabel: "Makola Grand Market Circle", buildingType: "Story Target · T03 Tier 2 Market Hub",},
  zongo_warning_score: {source: "outer", id: "ext_stad_1", buildingLabel: "Sukura Community Stadium Lanes", buildingType: "Story Target · T09 Tier 2 Arena Lanes",},
  dockside_manifest: {source: "outer", id: "ext_jamestown_fort", buildingLabel: "Pra River Bullion Manifest Pier", buildingType: "Story Target · T10 Tier 2 River Logistics",},
  harbour_vault_crack: {source: "mega", id: "harbour", buildingLabel: "Tema Deepwater Bonded Strongroom", buildingType: "Story Target · T12 Tier 3 Harbour Vault", offsetX: 5.0, offsetZ: -2.0,},
  forest_crate_extract: {source: "rival", id: "zone_33", buildingLabel: "East Port Escarpment Redoubt", buildingType: "Story Target · T14 Tier 3 Coastal Perimeter",},
  corridor_toll_raid: {source: "outer", id: "ext_fuel_1", buildingLabel: "North Ring Tanker Toll Depot", buildingType: "Story Target · T23 Tier 3 Tanker Depot",},
  susu_armored_intercept: {source: "rival", id: "zone_6", buildingLabel: "Aburi Ridge Armored Bullion Gate", buildingType: "Story Target · T27 Tier 4 Executive Ridge",},
  ministerial_escrow_lift: {source: "mega", id: "airport", buildingLabel: "North Aviation Black-Ledger Hangar", buildingType: "Story Target · T30 Tier 4 Aviation Pass", offsetX: -12.0, offsetZ: -6.0,},
  refinery_gold_sweep: {source: "mega", id: "achimota", buildingLabel: "Achimota Sanctuary Bullion Vault", buildingType: "Story Target · T31 Tier 4 Sanctuary Ridge",},
  cartel_treasury_breach: {source: "extra", id: "mine_canopy", buildingLabel: "Sanso Canopy Summit Treasury", buildingType: "Story Target · T32 Tier 4 Summit Mine",},
  crown_reserve_siphon: {source: "outer", id: "ext_black_star", buildingLabel: "Golden Valley Sovereign Arch Vault", buildingType: "Story Target · Finale Tier 4 Reserve",},
};
function resolveSingleTarget(
  source: HeistBuildingSource,
  id: string,
  layout: any
): { x: number; z: number; name: string; buildingId: string; zoomZoneId: string | null; height: number } | null {
  if (source === "core") {
    const cf = CORE_FACILITY_COORDS[id];
    if (cf) {return {x: cf.x, z: cf.z, name: cf.name, buildingId: id, zoomZoneId: cf.zoomZoneId, height: cf.height,};}
    return null;
  }
  if (source === "extra") {
    const ef = EXTRA_FACILITY_SITES.find((item) => item.siteKey === id);
    if (ef) {return {x: ef.x, z: ef.z, name: ef.sheetTitle || ef.name, buildingId: `extra_${ef.siteKey}`, zoomZoneId: null, height: 5.4,};}
    return null;
  }
  if (source === "rival") {
    const rs = RIVAL_STRONGHOLD_SITES[id];
    if (rs) {return {x: rs.x, z: rs.z, name: rs.name, buildingId: `rival_${rs.zoneId}`, zoomZoneId: null, height: rs.roofY,};}
    return null;
  }
  const empireMatch = EMPIRE_BUILDINGS[`${source}:${id}`];
  if (empireMatch) {
    const buildingId = source === "downtown" ? `dt_${id}` : source === "mega" ? `mega_${id}` : empireMatch.id;
    return {x: empireMatch.x, z: empireMatch.z, name: empireMatch.name, buildingId, zoomZoneId: empireMatch.zoomZoneId, height: empireMatch.roofY,};
  }
  if (!layout) return null;
  if (source === "downtown") {
    const dt = layout.downtown?.[id];
    if (dt && Number.isFinite(dt.x) && Number.isFinite(dt.z)) {return {x: dt.x, z: dt.z, name: dt.name || id, buildingId: `dt_${id}`, zoomZoneId: `dt_${id}`, height: id === "bank_of_ghana" ? 7.2 : 5.4,};}
    return null;
  }
  if (source === "outer") {
    const ol = (layout.outerLandmarks || []).find((item: any) => item.id === id);
    if (ol && Number.isFinite(ol.x) && Number.isFinite(ol.z)) {return {x: ol.x, z: ol.z, name: ol.name || OUTER_KIND_FALLBACK_NAMES[ol.kind] || id, buildingId: ol.id, zoomZoneId: `outer_${ol.id}`, height: 5.8,};}
    return null;
  }
  if (source === "mega") {
    const mg = layout.mega?.[id];
    if (mg && Number.isFinite(mg.x) && Number.isFinite(mg.z)) {
      const megaZoneMap: Record<string, string> = {
        airport: "mega_airport",
        harbour: "mega_harbour",
        trainStation: "mega_train",
        mine: "mega_mine",
        makolaGrandMarket: "mega_makola",
        kejetiaLorryStation: "mega_kejetia",
        university: "mega_university",
        achimota: "mega_achimota",
        racing: "mega_racing",
        golf: "mega_golf",
        concert: "mega_concert",
      };
      return {x: mg.x, z: mg.z, name: mg.name || id, buildingId: `mega_${id}`, zoomZoneId: megaZoneMap[id] || null, height: id === "airport" || id === "harbour" || id === "mine" ? 8.2 : 6.6,};
    }
    return null;
  }
  if (source === "chain") {
    const cs = (layout.chainSites || []).find((item: any) => item.id === id);
    if (cs && Number.isFinite(cs.x) && Number.isFinite(cs.z)) {return {x: cs.x, z: cs.z, name: cs.name || id, buildingId: cs.id, zoomZoneId: `chain_${cs.id}`, height: cs.kind === "factory" ? 6.0 : 5.0,};}
    return null;
  }
  return null;
}
function hashHeistId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {h ^= id.charCodeAt(i); h = Math.imul(h, 16777619);}
  return Math.abs(h);
}
function getRealBuildingInTurfTier(targetTurfTier: number, heistId: string) {
  const candidates: Array<{x: number; z: number; name: string; buildingId: string; zoomZoneId: string | null; height: number;}> = [];
  for (const b of EMPIRE_BUILDINGS_LIST) {
    const turf = getEmpireTurfAt(b.x, b.z);
    if (turf && turf.tier === targetTurfTier) {
      candidates.push({x: b.x, z: b.z, name: b.name, buildingId: b.source === "downtown" ? `dt_${b.id}` : b.source === "mega" ? `mega_${b.id}` : b.id, zoomZoneId: b.zoomZoneId, height: b.roofY,});
    }
  }
  for (const rs of Object.values(RIVAL_STRONGHOLD_SITES)) {
    const turf = getEmpireTurfAt(rs.x, rs.z);
    if (turf && turf.tier === targetTurfTier) {candidates.push({x: rs.x, z: rs.z, name: rs.name, buildingId: `rival_${rs.zoneId}`, zoomZoneId: null, height: rs.roofY,});}
  }
  if (candidates.length === 0) return null;
  return candidates[hashHeistId(heistId) % candidates.length];
}
function attachTurfAndEnsureTierBuilding(
  loc: Omit<ResolvedHeistLocation, "zoneId" | "turfName" | "turfShortName" | "turfTier">,
  heistTier: number
): ResolvedHeistLocation {
  const targetTurfTier = heistTier <= 1 ? 1 : heistTier === 2 ? 2 : heistTier === 3 ? 3 : 4;
  let turf = getEmpireTurfAt(loc.x, loc.z);
  let next = { ...loc };
  if (!turf || turf.tier !== targetTurfTier) {
    const realBldg = getRealBuildingInTurfTier(targetTurfTier, loc.heistId);
    if (realBldg) {
      next = {...next, buildingId: realBldg.buildingId, zoomZoneId: realBldg.zoomZoneId, buildingName: realBldg.name, x: realBldg.x, z: realBldg.z, beaconHeight: realBldg.height,};
      turf = getEmpireTurfAt(next.x, next.z);
    }
  }
  return {...next, zoneId: turf?.id || "zone_21", turfName: turf?.name || "Turf 01 · Central Downtown", turfShortName: turf?.shortName || "T01", turfTier: turf?.tier || targetTurfTier,};
}
export function getOpenTurfZoneIds(
  playerPlots?: Array<{ plotID?: number; turfZoneId?: string; isUnlocked?: boolean }> | null
): string[] {
  const openSet = new Set<string>(["zone_21"]);
  if (Array.isArray(playerPlots)) {
    for (const pl of playerPlots) {
      if (!pl?.isUnlocked) continue;
      const zid =
        pl.turfZoneId ||
        (typeof pl.plotID === "number" ? TURF_PLOT_ZONE_IDS[pl.plotID] : undefined) ||
        (typeof pl.plotID === "number" ? `zone_${pl.plotID + 1}` : undefined);
      if (zid) openSet.add(zid);
    }
  }
  const ordered: string[] = [];
  for (const zid of NEW_TURF_PLOT_ORDER) {
    if (openSet.has(zid)) ordered.push(zid);
  }
  for (const zid of openSet) {
    if (!ordered.includes(zid)) ordered.push(zid);
  }
  return ordered;
}
interface OpenTurfBuildingCandidate {
  x: number;
  z: number;
  name: string;
  buildingId: string;
  zoomZoneId: string | null;
  height: number;
  zoneId: string;
  turfTier: number;
  plotRank: number;
}
function getRealBuildingOnOpenTurf(
  openZoneIds: string[],
  targetTurfTier: number,
  heistId: string
): OpenTurfBuildingCandidate | null {
  const openSet = new Set(openZoneIds);
  const byZone = new Map<string, OpenTurfBuildingCandidate[]>();
  const addCandidate = (
    x: number,
    z: number,
    name: string,
    buildingId: string,
    zoomZoneId: string | null,
    height: number,
    explicitZoneId?: string
  ) => {
    const turf = (explicitZoneId ? EMPIRE_TURF_BY_ID[explicitZoneId] : null) || getEmpireTurfAt(x, z);
    const zoneId = turf?.id || explicitZoneId || "";
    if (!zoneId || !openSet.has(zoneId)) return;
    const plotRank = NEW_TURF_PLOT_ORDER.indexOf(zoneId);
    const list = byZone.get(zoneId) || [];
    list.push({
      x,
      z,
      name,
      buildingId,
      zoomZoneId,
      height,
      zoneId,
      turfTier: turf?.tier || 1,
      plotRank: plotRank >= 0 ? plotRank : 0,
    });
    byZone.set(zoneId, list);
  };
  for (const b of EMPIRE_BUILDINGS_LIST) {
    addCandidate(
      b.x,
      b.z,
      b.name,
      b.source === "downtown" ? `dt_${b.id}` : b.source === "mega" ? `mega_${b.id}` : b.id,
      b.zoomZoneId,
      b.roofY
    );
  }
  for (const rs of Object.values(RIVAL_STRONGHOLD_SITES)) {
    addCandidate(rs.x, rs.z, rs.name, `rival_${rs.zoneId}`, null, rs.roofY, rs.zoneId);
  }
  for (const [key, cf] of Object.entries(CORE_FACILITY_COORDS)) {
    addCandidate(cf.x, cf.z, cf.name, key, cf.zoomZoneId, cf.height);
  }
  for (const ef of EXTRA_FACILITY_SITES) {
    addCandidate(ef.x, ef.z, ef.sheetTitle || ef.name, `extra_${ef.siteKey}`, null, 5.4, ef.turfId);
  }
  const zonesWithBuildings = Array.from(byZone.entries());
  if (zonesWithBuildings.length === 0) return null;
  zonesWithBuildings.sort((a, b) => {
    const candA = a[1][0];
    const candB = b[1][0];
    const tierDiffA = Math.abs(candA.turfTier - targetTurfTier);
    const tierDiffB = Math.abs(candB.turfTier - targetTurfTier);
    if (tierDiffA !== tierDiffB) return tierDiffA - tierDiffB;
    return candB.plotRank - candA.plotRank;
  });
  const bestPool = zonesWithBuildings[0][1];
  return bestPool[hashHeistId(heistId) % bestPool.length];
}
function ensureOpenTurfLocation(
  resolved: ResolvedHeistLocation,
  targetTurfTier: number,
  options?: ResolveHeistLocationOptions
): ResolvedHeistLocation {
  if (!options?.requireOpenTurf) return resolved;
  const openZoneIds = getOpenTurfZoneIds(options.playerPlots);
  if (openZoneIds.includes(resolved.zoneId)) return resolved;
  const cand = getRealBuildingOnOpenTurf(openZoneIds, targetTurfTier, resolved.heistId);
  if (cand) {
    const turf = EMPIRE_TURF_BY_ID[cand.zoneId] || getEmpireTurfAt(cand.x, cand.z);
    return {
      ...resolved,
      buildingId: cand.buildingId,
      zoomZoneId: cand.zoomZoneId,
      buildingName: cand.name,
      x: cand.x,
      z: cand.z,
      beaconHeight: cand.height,
      zoneId: turf?.id || cand.zoneId,
      turfName: turf?.name || resolved.turfName,
      turfShortName: turf?.shortName || resolved.turfShortName,
      turfTier: turf?.tier || cand.turfTier,
    };
  }
  const starter = EMPIRE_TURF_BY_ID["zone_21"];
  return {
    ...resolved,
    x: starter?.plotCoord[0] ?? 12,
    z: starter?.plotCoord[1] ?? 46,
    zoneId: "zone_21",
    turfName: starter?.name || "Turf 01 · Central High Street",
    turfShortName: starter?.shortName || "T01",
    turfTier: starter?.tier || 1,
  };
}
export function resolveHeistBuildingLocation(
  heist: ExtendedHeist,
  layout: any,
  options?: ResolveHeistLocationOptions
): ResolvedHeistLocation {
  const tier = Number(heist.tier || 1);
  const targetTurfTier = tier <= 1 ? 1 : tier === 2 ? 2 : tier === 3 ? 3 : 4;
  const spec = HEIST_LOCATION_MAP[heist.id];
  if (spec) {
    const primary = resolveSingleTarget(spec.source, spec.id, layout);
    if (primary) {
      const empireSpec = EMPIRE_BUILDINGS[`${spec.source}:${spec.id}`];
      const offScale = spec.source === "mega" && spec.id === "airport" ? 0.65 : spec.source === "mega" ? 0.85 : 1;
      const rawOx = (spec.offsetX || 0) * offScale;
      const rawOz = (spec.offsetZ || 0) * offScale;
      const maxOx = empireSpec ? empireSpec.hw * 0.85 : Math.abs(rawOx);
      const maxOz = empireSpec ? empireSpec.hd * 0.85 : Math.abs(rawOz);
      let clampedOx = Math.max(-maxOx, Math.min(maxOx, rawOx));
      let clampedOz = Math.max(-maxOz, Math.min(maxOz, rawOz));
      const baseTurf = getEmpireTurfAt(primary.x, primary.z);
      const shiftedTurf = getEmpireTurfAt(primary.x + clampedOx, primary.z + clampedOz);
      if (baseTurf && shiftedTurf?.id !== baseTurf.id) {clampedOx = 0; clampedOz = 0;}
      const resolved = attachTurfAndEnsureTierBuilding(
        {
          heistId: heist.id,
          buildingId: primary.buildingId,
          zoomZoneId: primary.zoomZoneId,
          buildingName: spec.buildingLabel || primary.name,
          buildingType: spec.buildingType,
          tier,
          x: primary.x + clampedOx,
          z: primary.z + clampedOz,
          beaconHeight: primary.height,
        },
        tier
      );
      return ensureOpenTurfLocation(resolved, targetTurfTier, options);
    }
    if (spec.fallbacks) {
      for (const fb of spec.fallbacks) {
        const hit = resolveSingleTarget(fb.source, fb.id, layout);
        if (hit) {
          const resolved = attachTurfAndEnsureTierBuilding(
            {
              heistId: heist.id,
              buildingId: hit.buildingId,
              zoomZoneId: hit.zoomZoneId,
              buildingName: fb.buildingLabel || spec.buildingLabel || hit.name,
              buildingType: spec.buildingType,
              tier,
              x: hit.x,
              z: hit.z,
              beaconHeight: hit.height,
            },
            tier
          );
          return ensureOpenTurfLocation(resolved, targetTurfTier, options);
        }
      }
    }
  }
  const fb = getRealBuildingInTurfTier(targetTurfTier, heist.id);
  const resolved = attachTurfAndEnsureTierBuilding(
    {
      heistId: heist.id,
      buildingId: fb?.buildingId || `heist_fallback_${heist.id}`,
      zoomZoneId: fb?.zoomZoneId || null,
      buildingName: spec?.buildingLabel || fb?.name || "Central District",
      buildingType: spec?.buildingType || `Tier ${tier} · Target Site`,
      tier,
      x: fb?.x ?? 12,
      z: fb?.z ?? 46,
      beaconHeight: fb?.height ?? 5.4,
    },
    tier
  );
  return ensureOpenTurfLocation(resolved, targetTurfTier, options);
}
const _cachedLayouts = new Map<number, any>();
export function getCachedCityLayout(seed?: number) {
  const safeSeed = Number.isFinite(seed) && Number(seed) > 0 ? Number(seed) : DEFAULT_LAYOUT_SEED;
  if (!_cachedLayouts.has(safeSeed)) {_cachedLayouts.set(safeSeed, buildCityLayout(safeSeed));}
  return _cachedLayouts.get(safeSeed);
}
export function getActiveStoryObjectiveHeist(
  p: any,
  d: any,
  storyProgress: any
): ExtendedHeist | null {
  if (!p || !isSystemUnlocked("heists", storyProgress)) return null;
  const chIdx = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, Number(storyProgress?.currentChapterIndex || 0)));
  const ch = STORY_CHAPTERS[chIdx];
  if (!ch) return null;
  const evalRes = evaluateChapterState(ch, p, d, storyProgress);
  const activeObj = evalRes.objectives.find((o: any) => o.isRevealed && !o.done && !o.isLockedSequential);
  if (!activeObj?.heistId) return null;
  return ALL_66_HEISTS.find((h) => h.id === activeObj.heistId) || null;
}
export function getObjectiveRequiredHeistIds(
  p: any,
  d: any,
  storyProgress: any,
  dailyTargets: ExtendedHeist[],
  layout: any
): Set<string> {
  const required = new Set<string>();
  const activeStoryHeist = getActiveStoryObjectiveHeist(p, d, storyProgress);
  if (activeStoryHeist) required.add(activeStoryHeist.id);
  for (const c of p?.crew || []) {
    if (c?.active_request?.kind === "heist" && c.active_request.heist_id) {
      required.add(String(c.active_request.heist_id));
    }
  }
  const contracts: any[] = Array.isArray(p?.daily?.contracts) ? p.daily.contracts : [];
  const openSet = new Set(getOpenTurfZoneIds(p?.player_plots));
  const needsAnyHeist = contracts.some((ct) => ct && !ct.claimed && ct.type === "heist" && Number(ct.progress || 0) < Number(ct.target || 1));
  if (needsAnyHeist && dailyTargets.length > 0) {
    const hasOpenDaily = dailyTargets.some((t) => openSet.has(resolveHeistBuildingLocation(t, layout).zoneId));
    if (!hasOpenDaily) {
      const preferred = dailyTargets.find((t) => Number(t.tier || 1) === 1) || dailyTargets[0];
      if (preferred) required.add(preferred.id);
    }
  }
  const needsEliteQuiet = contracts.some((ct) => ct && !ct.claimed && ct.type === "elite_quiet" && Number(ct.progress || 0) < Number(ct.target || 1));
  if (needsEliteQuiet && dailyTargets.length > 0) {
    const eliteTargets = dailyTargets.filter((t) => TOP_HEISTS.includes(t.id) || Number(t.tier || 0) >= 5);
    const hasOpenElite = eliteTargets.some((t) => openSet.has(resolveHeistBuildingLocation(t, layout).zoneId));
    if (!hasOpenElite && eliteTargets.length > 0) {
      required.add(eliteTargets[0].id);
    }
  }
  return required;
}
export function getActivePeriodHeistMarkers(
  p: any,
  d: any,
  now: number,
  layout: any,
  storyProgress: any,
  config?: any
): ActiveHeistMapMarker[] {
  if (!p || !layout) return [];
  const safeNow = Number(now || Math.floor(Date.now() / 1000));
  const todayKey = new Date(safeNow * 1000).toISOString().slice(0, 10);
  const dailyTargets = getDailyHeists(todayKey);
  const heistsUnlocked = isSystemUnlocked("heists", storyProgress);
  const unlockChapter = getSystemUnlockChapter("heists");
  const heistCount = d?.heist_count ?? (p.heist_day?.day === todayKey ? p.heist_day.count : 0);
  const heistLimit = d?.heist_limit ?? (config?.daily_heist_base_limit || 3);
  const limitReached = Boolean(d?.heist_limit_reached ?? heistCount >= heistLimit);
  const readyIds: string[] = d?.badges?.heist?.ready_ids || [];
  const activeStoryHeist = getActiveStoryObjectiveHeist(p, d, storyProgress);
  const objectiveRequiredIds = getObjectiveRequiredHeistIds(p, d, storyProgress, dailyTargets, layout);
  const targetList: ExtendedHeist[] = [];
  const seenIds = new Set<string>();
  if (activeStoryHeist) {targetList.push(activeStoryHeist); seenIds.add(activeStoryHeist.id);}
  for (const h of p.heists || []) {if (!seenIds.has(h.tpl)) {const match = ALL_66_HEISTS.find((item) => item.id === h.tpl); if (match) {targetList.push(match); seenIds.add(match.id);}}}
  for (const t of dailyTargets) {if (!seenIds.has(t.id)) {targetList.push(t); seenIds.add(t.id);}}
  const openZoneSet = new Set(getOpenTurfZoneIds(p?.player_plots));
  const runningByTpl = new Map<string, any>();
  for (const h of p.heists || []) {
    if (h?.tpl) runningByTpl.set(h.tpl, h);
  }
  const placedCoords: Array<{ x: number; z: number }> = [];
  const markers: ActiveHeistMapMarker[] = [];
  for (const heist of targetList) {
    const runningEntry = runningByTpl.get(heist.id) || null;
    const isStoryTarget = Boolean(activeStoryHeist && heist.id === activeStoryHeist.id);
    const loc = resolveHeistBuildingLocation(heist, layout, {
      playerPlots: p?.player_plots,
      requireOpenTurf: objectiveRequiredIds.has(heist.id),
    });
    if (!runningEntry && !openZoneSet.has(loc.zoneId)) continue;
    let mx = loc.x;
    let mz = loc.z;
    let overlapCount = 0;
    for (const prev of placedCoords) {if (Math.hypot(prev.x - mx, prev.z - mz) < 2.2) {overlapCount++;}}
    if (overlapCount > 0) {
      const angle = overlapCount * 2.1;
      const candX = mx + Math.cos(angle) * 0.95;
      const candZ = mz + Math.sin(angle) * 0.95;
      if (getEmpireTurfAt(candX, candZ)?.id === loc.zoneId) {mx = candX; mz = candZ;}
    }
    placedCoords.push({ x: mx, z: mz });
    const pinY = loc.beaconHeight + overlapCount * 1.15;
    const until = d?.cooldowns?.heist_until_by?.[heist.id] || 0;
    const cooldownSec = runningEntry ? 0 : Math.max(0, until - safeNow);
    let status: ActiveHeistStatus = "available";
    if (runningEntry) {status = runningEntry.end <= safeNow ? "ready" : "running";} else if (!heistsUnlocked) {status = "locked";} else if (!isStoryTarget && cooldownSec > 0) {status = "cooldown";} else if (!isStoryTarget && limitReached) {status = "limit_reached";}
    const rewardScaled = Math.floor(heist.reward * (1 + 0.08 * Number(p.level || 1)));
    markers.push({
      key: `heist_pin_${heist.id}`,
      heist,
      location: { ...loc, x: mx, z: mz, beaconHeight: pinY },
      zoneId: loc.zoneId,
      x: mx,
      y: pinY,
      z: mz,
      status,
      isStoryTarget,
      rewardScaled,
      cooldownSec,
      runningEndSec: runningEntry ? Number(runningEntry.end || 0) : 0,
      unlockChapter,
      readyAgain: readyIds.includes(heist.id),
    });
  }
  return markers;
}
export function getHeistTierMeta(tier = 1) {
  switch (tier) {
    case 8:
      return { short: "T8", label: "T8 · Sovereign", accentHex: "#DB2777", badgeCls: "bg-[#FCE7F3] dark:bg-pink-950/80 text-[#9D174D] dark:text-pink-300" };
    case 7:
      return { short: "T7", label: "T7 · National", accentHex: "#DC2626", badgeCls: "bg-[#FDECEA] dark:bg-red-950/80 text-[#B91C1C] dark:text-red-300" };
    case 6:
      return { short: "T6", label: "T6 · Global", accentHex: "#EA580C", badgeCls: "bg-[#FFEDD5] dark:bg-orange-950/80 text-[#9A3412] dark:text-orange-300" };
    case 5:
      return { short: "T5", label: "T5 · Legendary", accentHex: "#EA8C22", badgeCls: "bg-[#FFF4E0] dark:bg-amber-950/80 text-[#9A4B06] dark:text-amber-300" };
    case 4:
      return { short: "T4", label: "T4 · Syndicate", accentHex: "#9333EA", badgeCls: "bg-[#F3E8FF] dark:bg-purple-950/80 text-[#6B21A8] dark:text-purple-300" };
    case 3:
      return { short: "T3", label: "T3 · Industrial", accentHex: "#0284C7", badgeCls: "bg-[#E6F2FA] dark:bg-sky-950/80 text-[#075985] dark:text-sky-300" };
    case 2:
      return { short: "T2", label: "T2 · Commercial", accentHex: "#10B981", badgeCls: "bg-[#E6F4EC] dark:bg-emerald-950/80 text-[#0F6B3D] dark:text-emerald-300" };
    default:
      return { short: "T1", label: "T1 · Street", accentHex: "#D97706", badgeCls: "bg-[#16181D] text-[#F4EFE1]" };
  }
}
