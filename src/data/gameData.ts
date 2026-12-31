import { ALL_66_HEISTS, ExtendedHeist } from "./heistsData";
import { DELIVERABLE_CONSUMABLES, DeliverableConsumable } from "./consumablesData";
export { ALL_66_HEISTS, type ExtendedHeist, DELIVERABLE_CONSUMABLES, type DeliverableConsumable };
export const TIER_PALETTE = {1: "#71717a", 2: "#15803d", 3: "#0284c7", 4: "#7c3aed", 5: "#eab308", 6: "#ea580c", 7: "#dc2626", 8: "#ec4899",};
export interface District {
  id: string;
  name: string;
  vibe: string;
}
export const DAILY_HUSTLE_CAP = 60000;
export const CONDITION_THRESHOLDS = { pristine: 85, operational: 50, worn: 25 } as const;
export const CONDITION_MULTIPLIERS = { pristine: 1.15, operational: 1.0, worn: 0.5, critical: 0 } as const;
export const WEAR_RATES = { facility: 0.5, hustle: 0.2, front: 0.2, apartment: 0.2 } as const;
export const STATION_REPAIR_RATE = 2.0;
export const QUICK_SERVICE_AMOUNT = 35;
export const COOLDOWNS = { launder: 150, front: 5 * 60, heist: 15 * 60, robbery: 12 * 60, gf_date: 30 * 60, gf_court: 10 * 60, smuggling: 25 * 60 } as const;
export const BOSS_PERK_MAX_RANK = 3;
export const VAULT_BASE_CAP = 5000;
export const VAULT_CAP_PER_LEVEL = 5000;
export const VAULT_COST_GROWTH = 1.38;
export const LAND_COUNT = 33;
export const LAND_FEES = [
  0,          // Plot 1 (zone_21 - Central Downtown - Free starter claim)
  3000,       // Plot 2
  6000,       // Plot 3
  10000,      // Plot 4
  15000,      // Plot 5
  20000,      // Plot 6
  25000,      // Plot 7
  32000,      // Plot 8
  42000,      // Plot 9
  55000,      // Plot 10
  70000,      // Plot 11
  90000,      // Plot 12
  115000,     // Plot 13
  145000,     // Plot 14
  180000,     // Plot 15
  220000,     // Plot 16
  270000,     // Plot 17
  330000,     // Plot 18
  400000,     // Plot 19
  480000,     // Plot 20
  580000,     // Plot 21
  700000,     // Plot 22
  850000,     // Plot 23
  1050000,    // Plot 24
  1300000,    // Plot 25
  1600000,    // Plot 26
  2000000,    // Plot 27
  2500000,    // Plot 28
  3100000,    // Plot 29
  3800000,    // Plot 30
  4600000,    // Plot 31
  5600000,    // Plot 32
  7000000,    // Plot 33
] as const;
export const FIRST_FREE_HUSTLE = "okada";
export interface Hustle {
  id: string;
  name: string;
  district: string;
  cost: number;
  income: number;
  real_desc?: string;
  daily_cap?: number;
  unlock: number;
  gate?: string;
  tier?: number;
  build_crew?: number;
  build_time?: number;
}
export interface Front {
  id: string;
  name: string;
  cost: number;
  cap: number;
  dur: number;
  unlock: number;
  gate?: string;
  currency?: "dirty" | "clean";
  tier?: number;
  build_crew?: number;
  build_time?: number;
}
export const TURF_PLOT_ZONE_IDS = [
  "zone_21", // Plot 1: Central High Street (Starter)
  "zone_20", // Plot 2: Rail Crossroads West (Farm & Rail)
  "zone_19", // Plot 3: Makola Market Square
  "zone_14", // Plot 4: Apex Pit & Rail Rim (Gold Mine & Forge)
  "zone_15", // Plot 5: Central Civic Basin (Church & Streaming)
  "zone_22", // Plot 6: Osu Oxford Strip (Studio)
  "zone_26", // Plot 7: Chorkor Strait & Peak
  "zone_27", // Plot 8: Kejetia & Wetlands
  "zone_25", // Plot 9: Sukura & Stadium
  "zone_30", // Plot 10: Jamestown Creek
  "zone_31", // Plot 11: Tutuka Rail & Trade Hub
  "zone_32", // Plot 12: Tema Harbour & Labone
  "zone_23", // Plot 13: Eastern Hub & Casino
  "zone_33", // Plot 14: East Port Escarpment
  "zone_28", // Plot 15: Sakumono Silos & Studio
  "zone_16", // Plot 16: East Ridge Racing Circuit
  "zone_17", // Plot 17: SecTech & Chem Synthesis
  "zone_13", // Plot 18: Kaneshie Industrial
  "zone_18", // Plot 19: West Marsh Synthesis
  "zone_24", // Plot 20: Labadi West Coast
  "zone_12", // Plot 21: West Ashanti Cyber Pass
  "zone_7",  // Plot 22: Pokuase Green Valley
  "zone_8",  // Plot 23: Kokomlemle Tanker Terrace
  "zone_9",  // Plot 24: Kotoka West & Rail
  "zone_10", // Plot 25: Kotoka East & Smelter
  "zone_11", // Plot 26: Royal Golf & Heliport
  "zone_6",  // Plot 27: Aburi Executive Ridge
  "zone_1",  // Plot 28: Nsawam Prison & Armory
  "zone_2",  // Plot 29: Volta Dam & North Toll
  "zone_3",  // Plot 30: North Aviation Pass
  "zone_4",  // Plot 31: Achimota Sanctuary
  "zone_5",  // Plot 32: Sanso Canopy Summit
  "zone_29", // Plot 33: Iron Throne Overlook
] as const;
export const GHANA_STREET_NAMES = [
  "Central High Street (Starter)",
  "Rail Crossroads West",
  "Makola Market Square",
  "Apex Pit & Rail Rim",
  "Central Civic Basin",
  "Osu Oxford Strip",
  "Chorkor Strait & Peak",
  "Kejetia & Wetlands",
  "Sukura & Stadium",
  "Jamestown Creek",
  "Tutuka Rail & Trade Hub",
  "Tema Harbour & Labone",
  "Eastern Hub & Casino",
  "East Port Escarpment",
  "Sakumono Silos & Studio",
  "East Ridge Racing Circuit",
  "SecTech & Chem Synthesis",
  "Kaneshie Industrial",
  "West Marsh Synthesis",
  "Labadi West Coast",
  "West Ashanti Cyber Pass",
  "Pokuase Green Valley",
  "Kokomlemle Tanker Terrace",
  "Kotoka West & Rail",
  "Kotoka East & Smelter",
  "Royal Golf & Heliport",
  "Aburi Executive Ridge",
  "Nsawam Prison & Armory",
  "Volta Dam & North Toll",
  "North Aviation Pass",
  "Achimota Sanctuary",
  "Sanso Canopy Summit",
  "Iron Throne Overlook",
] as const;
export interface PlayerPlot {
  plotID: number;
  turfZoneId?: string;
  streetName: string;
  customName?: string;
  isUnlocked: boolean;
  plotUnlockFee: number;
  hustleID?: string | null;
  frontID?: string | null;
  lastTickTimestamp?: number;
  lvl?: number;
  ts?: number;
  bank?: number;
  condition?: number;
  paused?: boolean;
  building?: {hid?: string; fid?: string; kind?: "hustle" | "front"; start: number; end: number; crew_ids: string[];} | null;
}
export const INITIAL_PLAYER_PLOTS: PlayerPlot[] = LAND_FEES.map((fee, i) => ({
  plotID: i,
  turfZoneId: TURF_PLOT_ZONE_IDS[i] || `zone_${i + 1}`,
  streetName: GHANA_STREET_NAMES[i] || `Turf Plot ${i + 1}`,
  isUnlocked: false,
  plotUnlockFee: fee,
  hustleID: null,
  frontID: null,
  building: null,
}));
export const RIVAL_LAUNDER_BASE_COMMISSION = 0.35;
export function rollRivalLaunderCap(): number {return Math.floor(20 + Math.random() * 101) * 100;}
export function pickDailyLaunderRivals(rivalIds: string[] = ["kpakpa", "coastal", "lions", "nima", "silk", "cantonments", "kings", "ashanti", "circle", "spintex", "tema"], count = 3): string[] {
  const shuffled = [...rivalIds].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, rivalIds.length));
}
export function calcRivalCommission(base = RIVAL_LAUNDER_BASE_COMMISSION, relationship = 50, grudge = 0): number {
  const grudgeMod = (grudge / 100) * 0.20;
  const relMod = -((relationship - 50) / 50) * 0.15;
  const netRate = base + grudgeMod + relMod;
  return Math.max(0.15, Math.min(0.75, Math.round(netRate * 100) / 100));
}
export interface Rival {
  id: string;
  name: string;
  district: string;
  boss: string;
  ally_id: string;
  bloc: string;
  personality: "Vindictive" | "Aggressive" | "Ruthless" | "Calculated" | "Honorable";
}
export interface Heist {
  id: string;
  name: string;
  dur: number;
  roles: string[];
  diff: number;
  reward: number;
  unlock: number;
  heat: number;
  gate?: string;
}
export interface GearItem {
  id: string;
  name: string;
  slot: "hat" | "top" | "bottom" | "shoes" | "melee" | "primary" | "secondary";
  model: string;
  rarity: "common" | "rare" | "legendary";
  price: number;
  stat?: string;
  mod?: number;
  power?: number;
  defense?: number;
  unlock?: number;
  color: string;
  style?: string;
  pattern?: string;
  graphic?: string;
  subcategory?: string;
  tier2?: string;
  effects?: Record<string, number>;
  tier?: number;
  brand?: string;
}
export interface Tier2Category {
  id: string;
  name: string;
  trait_name: string;
  desc: string;
  effect: string;
  bonus: number;
  stat_bonus?: { stat: string; mod: number };
  color: string;
}
export interface BoutiqueSubcategory {
  id: string;
  name: string;
  icon: string;
  desc: string;
}
export interface GunShopSubcategory {
  id: string;
  name: string;
  icon: string;
  desc: string;
}
export interface BoutiqueCatalogItem {
  id: string;
  name: string;
  brand: string;
  tier: number;
  effects: Record<string, number>;
  subcategory: "tailoring" | "streetwear" | "jewelry" | "footwear" | "headwear" | "tactical" | "regalia" | "accessories";
  slot: "top" | "bottom" | "shoes" | "hat" | "melee" | "secondary";
  model: string;
  rarity: "common" | "rare" | "legendary";
  price: number;
  desc: string;
  color: string;
  style?: string;
  pattern?: string;
  graphic?: string;
  stat?: string;
  mod?: number;
  power?: number;
  defense?: number;
  unlock?: number;
  tier2_chance?: number;
  fixed_tier2?: string;
}
export interface BlackMarketItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  kind: string;
  value: number;
  max?: number;
  heat?: number;
}
export interface CosmeticItem {
  id: string;
  name: string;
  slot: "drip" | "car" | "decor";
  rarity: "common" | "rare" | "legendary";
  clean: number;
}
export interface FarmStrain {
  id: string;
  name: string;
  desc: string;
  unlock: number;
  seed: number;
  grow: number;
  yield: [number, number];
  price: number;
  heat: number;
  color: string;
  category?: "contraband" | "herb";
  herbTier?: "standard" | "premium";
  seedCurrency?: "clean" | "dirty";
}
export const DISTRICTS: District[] = [
  { id: "dockside", name: "Dockside", vibe: "Harbour smoke and fishing canoes" },
  { id: "market", name: "Market Circle", vibe: "Loudest trading floor in the city" },
  { id: "zongo", name: "Zongo Lanes", vibe: "Tight lanes, tighter loyalty" },
  { id: "osu", name: "Osu Strip", vibe: "Neon, nightlife, quick money" },
  { id: "hills", name: "Hills Estate", vibe: "Gated villas and big men" },
  { id: "kejetia", name: "Kejetia Junction", vibe: "Biggest junction up north" },
];
export const ASSASSIN_CONTACT = {
  id: "salifu_ghost",
  name: 'Salifu "The Ghost"',
  title: "Underworld Assassin Contact",
  location: "Bukom Beach Docks & Ga Mashie",
  bio: "Accra's premier ghost contractor. Accepts private assassination contracts to eliminate rival syndicate muscle, sever cartel supply lines, and take down archrival bosses.",
  contracts: [
    {
      id: "sabotage",
      name: "Supply Line Sabotage & Corner Sweep",
      desc: "Hitman team raids rival supply depots and corner runners. Locks down rival corner for 30m, cuts grudge by 30, cancels pending raids, and seizes dirty cash.",
      cost_dirty: 8000,
      cost_clean: 0,
      grudge_drop: 30,
      lockdown_mins: 30,
      power_cut_pct: 0.15,
      duration_mins: 30,
      recovers_loot: true,
      neutralizes_boss: false,
    },
    {
      id: "kneecap",
      name: "Capo & Enforcer Kneecapping Strike",
      desc: "Sniper neutralizes the rival syndicate's chief enforcer. Cripples their combat muscle by 35% for 60m, shatters solidarity pacts, and drops grudge by 50.",
      cost_dirty: 28000,
      cost_clean: 12000,
      grudge_drop: 50,
      lockdown_mins: 45,
      power_cut_pct: 0.35,
      duration_mins: 60,
      recovers_loot: false,
      neutralizes_boss: false,
    },
    {
      id: "boss_hit",
      name: "Archrival Supreme Boss Elimination",
      desc: "Full decapitation strike on the rival syndicate boss's armored convoy. Slashes rival power by 60%, zeroes their grudge (Syndicate Disarray for 2h), cancels compound raids, and seizes a rare boss stash drop!",
      cost_dirty: 80000,
      cost_clean: 50000,
      grudge_drop: 50,
      lockdown_mins: 120,
      power_cut_pct: 0.60,
      duration_mins: 120,
      recovers_loot: true,
      neutralizes_boss: true,
    },
  ],
  retainer_fee: 5000,
  tiers: [{ id: "sabotage", name: "Sabotage", cost: 8000 }, { id: "kneecap", name: "Kneecap", cost: 28000 }, { id: "boss_hit", name: "Boss Hit", cost: 80000 },],
};
export const HUSTLES: Hustle[] = [
  { id: "shoes_shine", name: "Circle Shoe Polish", district: "market", cost: 1500, income: 14, real_desc: "Quick leather repair and spit shine at Kwame Nkrumah Circle", daily_cap: 20000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "bofrot_stand", name: "Dawn Bofrot Stand", district: "zongo", cost: 2500, income: 18, real_desc: "Early-morning puff-puff & Hausa koko corner stand for commuters", daily_cap: 26000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "plastic_bottles", name: "Sachet & Bottle Bale Yard", district: "zongo", cost: 3200, income: 21, real_desc: "Collecting and baling PET bottles and pure-water plastics", daily_cap: 30000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "traffic_hawker", name: "Toll-Gate Hawker Squad", district: "market", cost: 3800, income: 24, real_desc: "Synchronized traffic-jam snack, tissue, and charger runners", daily_cap: 35000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "water", name: "Pure Water Sachet Kiosk", district: "zongo", cost: 4500, income: 27, real_desc: "Cool sachet water distribution across lorry stations", daily_cap: 39000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "okada", name: "Okada Parcel Runs", district: "dockside", cost: 0, income: 10, real_desc: "Pure water sachet & small parcel delivery on Okada bikes", daily_cap: 30000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "tailor_patch", name: "Night Tailor & Alteration", district: "zongo", cost: 5500, income: 31, real_desc: "Sewing club uniform patches, fake tags, and hidden pockets", daily_cap: 45000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "kejetia_kayo", name: "Head-Porter & Trolley Crew", district: "kejetia", cost: 6500, income: 35, real_desc: "Coordinated market push-truck and bulk sack hauling guild", daily_cap: 50000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "fanice_cart", name: "Bicycle Ice Cream Cart", district: "osu", cost: 7500, income: 39, real_desc: "Chilled FanIce & yogurt bicycle distribution along busy junctions", daily_cap: 56000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "cyber_scan", name: "Cyber IP Scan & Sniff", district: "market", cost: 9500, income: 46, real_desc: "Network packet sniffing and IP vulnerability scanning at internet cafés", daily_cap: 66000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "scratch_cards", name: "Bulk Airtime & SIM Plug", district: "market", cost: 12000, income: 56, real_desc: "Pre-registered SIM cards and wholesale airtime pin bundles", daily_cap: 81000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "phones", name: "Phone Unlock Stall", district: "market", cost: 18000, income: 78, real_desc: "Circle Tip-Toe Lane IMEI bypass and screen repairs", daily_cap: 112000, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "coconuts", name: "Beach Coconut Stand", district: "osu", cost: 50000, income: 228, real_desc: "Fresh iced coconut vendor cart along Labadi beach", daily_cap: 328000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "barber_trim", name: "Neon Fade Barber Kiosk", district: "osu", cost: 60000, income: 262, real_desc: "All-night razor fades, sneaker cleaning, and street intel hub", daily_cap: 377000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "lottery", name: "Lotto Nii Broker", district: "market", cost: 75000, income: 312, real_desc: "Sure banker lotto prediction and ticket writing kiosk", daily_cap: 449000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "waakye_pot", name: "Midnight Waakye Joint", district: "zongo", cost: 88000, income: 352, real_desc: "Steaming leaf-wrapped waakye served to taxi drivers and night crews", daily_cap: 507000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "bet_slip_den", name: "Side-Betting Premier Kiosk", district: "market", cost: 98000, income: 384, real_desc: "Unregulated football accumulator books and fast payout desk", daily_cap: 553000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "scrap_wire", name: "Copper Wire Stripping", district: "dockside", cost: 110000, income: 420, real_desc: "Melting and stripping industrial copper cables", daily_cap: 605000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "kenkey_smokehouse", name: "Ga Kenkey & Tilapia Grill", district: "dockside", cost: 125000, income: 462, real_desc: "Smoked red snapper, hot pepper, and late-night dockside hustle", daily_cap: 665000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "obroni_wawu", name: "Kantamanto Thrift Bale Plug", district: "market", cost: 140000, income: 504, real_desc: "Cherry-picking vintage designer bales before dawn auctions", daily_cap: 726000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "jerseys", name: "Fake Jersey Plug", district: "osu", cost: 160000, income: 560, real_desc: "Guangzhou replica Black Stars & club jerseys in Osu", daily_cap: 806000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "bike_wash", name: "Okada Wash & Oil Pit", district: "zongo", cost: 185000, income: 626, real_desc: "High-pressure foam wash and black-market engine oil swaps", daily_cap: 901000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "battery_charge", name: "Solar Powerbank Arcade", district: "kejetia", cost: 220000, income: 714, real_desc: "Blackout charging lockers, bootleg movies, and game consoles", daily_cap: 1028000, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "charcoal", name: "Northern Charcoal Haul", district: "zongo", cost: 280000, income: 860, real_desc: "Sack distribution of hardwood charcoal from Tamale", daily_cap: 1238000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "sobolo_brewery", name: "Spiced Sobolo & Bitters", district: "zongo", cost: 330000, income: 976, real_desc: "Bulk hibiscus brews spiked with backyard akpeteshie", daily_cap: 1405000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "herbal", name: "Zongo Herbal Mixtures", district: "zongo", cost: 380000, income: 1088, real_desc: "Potent bitters and spiritual concoctions brewed locally", daily_cap: 1567000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "kente_replica", name: "Bonwire Replica Looms", district: "kejetia", cost: 450000, income: 1240, real_desc: "Bootleg festival cloth runs exported to tourist boutiques", daily_cap: 1786000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "cassava", name: "Grinding Mill Station", district: "kejetia", cost: 520000, income: 1386, real_desc: "Commercial corn and cassava dough processing mill", daily_cap: 1996000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "ewaste_smelt", name: "Agbogbloshie Circuit Burn", district: "dockside", cost: 590000, income: 1528, real_desc: "Extracting trace gold & aluminum from imported e-waste", daily_cap: 2200000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "ice_block_plant", name: "Harbour Ice Block Plant", district: "dockside", cost: 650000, income: 1646, real_desc: "Monopolizing crushed ice blocks for fishing canoes & clubs", daily_cap: 2370000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "tyres", name: "Used Tubeless Tyres", district: "dockside", cost: 720000, income: 1780, real_desc: "Second-hand imported European tires and vulcanizing", daily_cap: 2563000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "suya_cattle", name: "Midnight Suya Smokehouse", district: "zongo", cost: 810000, income: 1950, real_desc: "Skewer syndicate supplying Osu clubs and VIP lounges", daily_cap: 2808000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "trotro_dispatch", name: "Station Loading Syndicate", district: "kejetia", cost: 910000, income: 2132, real_desc: "Enforcing unofficial platform fees on regional trotro lanes", daily_cap: 3070000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "yam_barn", name: "Konkomba Yam Wholesale", district: "market", cost: 1000000, income: 2292, real_desc: "Cornering truckloads of Puna yams from the northern highways", daily_cap: 3300000, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "fuel", name: "Fuel Siphon Ring", district: "zongo", cost: 1100000, income: 2468, real_desc: "Pipeline taps and 50L yellow jerrycan fuel resale", daily_cap: 3554000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "abossey_parts", name: "Abossey Okai Chop Shop", district: "market", cost: 1280000, income: 2772, real_desc: "Stripping stolen 4x4 bumpers, headlights, and ECUs overnight", daily_cap: 3992000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "pirate_radio", name: "Pirate Street FM & Promo", district: "osu", cost: 1450000, income: 3052, real_desc: "Unlicensed high-wattage transmitter pushing paid payola & ads", daily_cap: 4395000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "scooter", name: "Night Delivery Fleet", district: "osu", cost: 1600000, income: 3292, real_desc: "Midnight food and discreet package dispatch service", daily_cap: 4740000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "akpeteshie_still", name: "Volta Copper Still Yard", district: "dockside", cost: 1850000, income: 3682, real_desc: "High-proof palm spirit drums sold off-tax across town", daily_cap: 5302000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "sand", name: "Lagoon Sand Winning", district: "dockside", cost: 2200000, income: 4208, real_desc: "Illegal beach sand dredging for booming real estate sites", daily_cap: 6060000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "quarry_blasting", name: "Shai Hills Granite Quarry", district: "hills", cost: 2500000, income: 4642, real_desc: "Unpermitted gravel tipper trucks feeding rapid sprawl", daily_cap: 6684000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "chorkor_trawler", name: "Chorkor Ghost Trawler", district: "dockside", cost: 2850000, income: 5136, real_desc: "Nighttime offshore canoe drops & untaxed frozen mackerel", daily_cap: 7396000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "container", name: "Container Skim", district: "dockside", cost: 3200000, income: 5614, real_desc: "Customs manifest skimming at Tema Port Quay 2", daily_cap: 8084000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "sprinter_park", name: "Kumasi-Accra Express Coach Run", district: "kejetia", cost: 3750000, income: 6344, real_desc: "High-speed express coaches carrying contraband luggage bays", daily_cap: 9135000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "generator_diesel", name: "Blackout Diesel Depot", district: "zongo", cost: 4300000, income: 7050, real_desc: "Hoarding subsidised diesel drums for dumsor power outages", daily_cap: 10152000, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "bitumen", name: "Road Asphalt Tap", district: "zongo", cost: 4800000, income: 7672, real_desc: "Siphoning contractor bitumen barrels for private resale", daily_cap: 11048000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "cement_block", name: "Spintex Cement Monopoly", district: "market", cost: 5800000, income: 8876, real_desc: "Diverting factory clinker sacks to private estate developers", daily_cap: 12781000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "timber", name: "Ashanti Timber Logging", district: "kejetia", cost: 7000000, income: 10258, real_desc: "Unlicensed mahogany and rosewood felling and export", daily_cap: 14772000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "bush_casino", name: "Basement Poker & Kalooki", district: "osu", cost: 8200000, income: 11588, real_desc: "Velvet-curtained high-limit card dens behind Osu chop bars", daily_cap: 16687000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "cocoa", name: "Cocoa Bag Diverting", district: "kejetia", cost: 9500000, income: 12978, real_desc: "Seizing syndicated cocoa sacks before quality control check", daily_cap: 18688000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "solar_battery_ring", name: "Inverter & Lithium Smuggle", district: "market", cost: 11200000, income: 14732, real_desc: "Duty-free battery banks flipped directly to luxury compounds", daily_cap: 21214000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "gold", name: "Gold Dust Runs", district: "kejetia", cost: 13000000, income: 16524, real_desc: "Obuasi artisan gold dust smuggling via bush taxis", daily_cap: 23795000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "galamsey_pump", name: "Dredge Pump Leasing", district: "kejetia", cost: 14800000, income: 18258, real_desc: "Leasing muddy river changfan machines to wildcat miners", daily_cap: 26292000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "shea_convoy", name: "Savannah Shea & Cashew Cut", district: "zongo", cost: 16500000, income: 19852, real_desc: "Border convoy brokerage bypassing regional agricultural levies", daily_cap: 28587000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "club_bottle_svc", name: "Osu VIP Bottle Syndicate", district: "osu", cost: 18000000, income: 21228, real_desc: "Grey-market champagne distribution to Accra nightclubs", daily_cap: 30568000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "vin_cloning", name: "Port Salvage VIN Lab", district: "dockside", cost: 19200000, income: 22310, real_desc: "Restamping wrecked luxury imports with clean DVLA paperwork", daily_cap: 32126000, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "scrap_metal", name: "Heavy Metal Yard", district: "dockside", cost: 20000000, income: 23022, real_desc: "Dismantling abandoned industrial machinery and ships", daily_cap: 33152000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "cold_store_hub", name: "Tema Reefer Cold Store", district: "dockside", cost: 24000000, income: 26492, real_desc: "Sub-zero port warehouses concealing high-value cargo pallets", daily_cap: 38148000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "lux_car_yard", name: "Airport West Exotic Auto", district: "hills", cost: 28000000, income: 29832, real_desc: "Cash-only armored SUV & matte V8 off-roader dealership", daily_cap: 42958000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "estate", name: "Estate Land Guards", district: "hills", cost: 32000000, income: 33062, real_desc: "Perimeter protection squads for disputed Cantonments plots", daily_cap: 47609000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "pharma_diversion", name: "Wholesale Pharma Diversion", district: "market", cost: 37000000, income: 36972, real_desc: "Quietly routing rare medical shipments to private clinics", daily_cap: 53240000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "bonded_warehouse", name: "Bonded Transit Annex", district: "dockside", cost: 42000000, income: 40762, real_desc: "Diplomatic-seal storage vaults outside standard customs audits", daily_cap: 58697000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "cyber", name: "Circle Cyber Hub", district: "market", cost: 48000000, income: 45178, real_desc: "High-speed phishing, wire fraud and data spoofing farm", daily_cap: 65056000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "steel_rebar", name: "Tema Rebar & Billet Mill", district: "dockside", cost: 55000000, income: 50170, real_desc: "Rolling stolen rail and port steel into commercial rebar", daily_cap: 72245000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "rooftop_lounge", name: "Labone Sky-Deck Lounge", district: "osu", cost: 62000000, income: 55018, real_desc: "Invite-only rooftop lounge where political deals close in cash", daily_cap: 79226000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "private_security", name: "VIP Bouncer Agency", district: "osu", cost: 70000000, income: 60408, real_desc: "Elite armed protection for politicians and visiting celebs", daily_cap: 86988000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "cash_in_transit", name: "Shadow Bullion Vans", district: "hills", cost: 88000000, income: 72046, real_desc: "Off-books armored escort trucks hauling unbanked mine payouts", daily_cap: 103746000, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "forex", name: "Black Market Forex Bureau", district: "market", cost: 110000000, income: 85552, real_desc: "Unlicensed parallel dollar exchange market at Obuasi Central", daily_cap: 123195000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "cargo_charter", name: "Kotoka Ghost Cargo Jet", district: "hills", cost: 132000000, income: 98448, real_desc: "Nighttime tarmac freight charters bypassing export paperwork", daily_cap: 141765000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "import_broker", name: "Unofficial Custom Broker", district: "dockside", cost: 160000000, income: 114166, real_desc: "Bypassing port tariffs for massive wholesale syndicates", daily_cap: 164399000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "gold_assay_smelt", name: "Sanso Private Gold Assay", district: "kejetia", cost: 185000000, income: 127668, real_desc: "Induction furnaces melting raw nuggets into unmarked 24k bars", daily_cap: 183842000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "telecom_tower_cut", name: "Grey-Route SIM Box Farm", district: "market", cost: 210000000, income: 140758, real_desc: "Hijacking international VoIP minutes through hidden server racks", daily_cap: 202692000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "offshore", name: "Offshore Bunkering Rig", district: "dockside", cost: 240000000, income: 156000, real_desc: "Mid-ocean oil tanker transfers outside territorial waters", daily_cap: 224640000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "penthouse_deeds", name: "Aburi Hill Deed Mill", district: "hills", cost: 275000000, income: 173240, real_desc: "Fast-tracking prime escarpment land titles for cash buyers", daily_cap: 249466000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "mercenary_armory", name: "Obuasi Private Arsenal", district: "zongo", cost: 315000000, income: 192336, real_desc: "Sourcing heavy tactical vests and armored plates off-manifest", daily_cap: 276964000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "diamond", name: "Akwatia Diamond Syndicate", district: "kejetia", cost: 360000000, income: 213164, real_desc: "Exclusive pit control over alluvial diamond mining zones", daily_cap: 306956000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "hydro_grid_tap", name: "Industrial Power Sub-Grid", district: "dockside", cost: 410000000, income: 235616, real_desc: "Reselling unmetered high-voltage megawatts to illegal smelters", daily_cap: 339287000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "diplomatic_pouch", name: "VIP Lounge Courier Pact", district: "hills", cost: 465000000, income: 259598, real_desc: "X-ray exempt executive briefcases clearing international arrivals", daily_cap: 373821000, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "tech_monopoly", name: "Silicon Valley Hub", district: "hills", cost: 520000000, income: 282934, real_desc: "Encrypted server infrastructure controlling regional comms", daily_cap: 407425000, unlock: 1, tier: 8, build_crew: 3, build_time: 1500 },
  { id: "volta_barge_fleet", name: "Volta Lake Shadow Fleet", district: "zongo", cost: 630000000, income: 327986, real_desc: "Dark-hulled cargo barges crossing northern reservoir checkpoints", daily_cap: 472300000, unlock: 1, tier: 8, build_crew: 3, build_time: 1500 },
  { id: "toll_gate", name: "Sovereign Highway Tolls", district: "hills", cost: 750000000, income: 375112, real_desc: "Private toll collection on major arterial highways", daily_cap: 540161000, unlock: 1, tier: 8, build_crew: 3, build_time: 1500 },
  { id: "lithium_concession", name: "Saltpond Lithium Concession", district: "dockside", cost: 920000000, income: 439014, real_desc: "Secret mineral export berths shipping raw battery ore offshore", daily_cap: 632180000, unlock: 1, tier: 8, build_crew: 3, build_time: 1500 },
  { id: "syndicate_bank", name: "Underground Clearing House", district: "hills", cost: 1100000000, income: 503774, real_desc: "Private bullion vault and high-velocity money laundering", daily_cap: 725435000, unlock: 1, tier: 8, build_crew: 3, build_time: 1500 },
  { id: "offshore_tanker", name: "Gulf Tanker Flag Registry", district: "dockside", cost: 1350000000, income: 589820, real_desc: "Ghost-flagged crude carriers moving untracked oil cargos", daily_cap: 849341000, unlock: 1, tier: 8, build_crew: 3, build_time: 1500 },
  { id: "cartel_terminal", name: "Trans-West African Terminal", district: "dockside", cost: 1600000000, income: 672256, real_desc: "Complete logistics monopoly across regional trade corridors", daily_cap: 968049000, unlock: 1, tier: 8, build_crew: 3, build_time: 1500 },
  { id: "gold_reserve_vault", name: "Obuasi Apex Bullion Vault", district: "kejetia", cost: 1850000000, income: 751770, real_desc: "Subterranean reinforced bunker clearing national gold reserves", daily_cap: 1082549000, unlock: 1, tier: 8, build_crew: 3, build_time: 1500 },
  { id: "satellite_uplink", name: "Accra Subsea Fiber Tap", district: "osu", cost: 2050000000, income: 813604, real_desc: "Private coastal submarine-cable junction selling dark bandwidth", daily_cap: 1171590000, unlock: 1, tier: 8, build_crew: 3, build_time: 1500 },
  { id: "sovereign_airstrip", name: "Kotoka VIP Apron Hangar", district: "hills", cost: 2250000000, income: 874064, real_desc: "Private customs-free jet hangar moving regional diplomatic bags", daily_cap: 1258652000, unlock: 1, tier: 8, build_crew: 3, build_time: 1500 },
  { id: "port_cartel", name: "Freeport Cartel", district: "dockside", cost: 2400000000, income: 918598, real_desc: "Your own berths at Tema Freeport: whole containers clear customs untouched", daily_cap: 1322781000, unlock: 1, gate: "hustle:port_cartel", tier: 8, build_crew: 3, build_time: 1500 },
];
export const HUSTLE_MAP = Object.fromEntries(HUSTLES.map((h) => [h.id, h]));
export const FRONTS: Front[] = [
  { id: "chopbar", name: "Auntie Esi's Chop Bar", cost: 0, cap: 35000, dur: 150, unlock: 1, tier: 1, currency: "dirty", build_crew: 1, build_time: 120 },
  { id: "momo", name: "MoMo Kiosk", cost: 4500, cap: 48000, dur: 180, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "spare", name: "Spare Parts Shop", cost: 7500, cap: 65000, dur: 210, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "carwash", name: "Shine Shine Car Wash", cost: 12000, cap: 88000, dur: 240, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "trotro", name: "Trotro Fleet", cost: 22000, cap: 118000, dur: 270, unlock: 1, tier: 1, build_crew: 1, build_time: 120 },
  { id: "club", name: "Osu Night Club", cost: 28000, cap: 160000, dur: 300, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "royal_casino", name: "Gold Coast Royal Casino", cost: 31000, cap: 215000, dur: 330, unlock: 1, tier: 2, gate: "front:royal_casino", build_crew: 1, build_time: 240 },
  { id: "front_8", name: "Boutique Clothing Outlet", cost: 32500, cap: 290000, dur: 360, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "front_9", name: "Café & Bakery Corner", cost: 42000, cap: 390000, dur: 390, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "front_10", name: "Barber & Salon Parlor", cost: 54000, cap: 525000, dur: 420, unlock: 1, tier: 2, build_crew: 1, build_time: 240 },
  { id: "front_11", name: "Supermarket Mini-Mart", cost: 70000, cap: 700000, dur: 450, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "front_12", name: "Pharmacy & Dispensary", cost: 91000, cap: 940000, dur: 480, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "front_13", name: "Hardware & Tools Depot", cost: 118000, cap: 1260000, dur: 510, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "front_14", name: "Electronics & Phone Store", cost: 154000, cap: 1700000, dur: 540, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "front_15", name: "Bookstore & Stationery", cost: 200000, cap: 2300000, dur: 570, unlock: 1, tier: 3, build_crew: 1, build_time: 360 },
  { id: "front_16", name: "Juice & Smoothie Bar", cost: 260000, cap: 3100000, dur: 600, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "front_17", name: "Tailor & Fashion Studio", cost: 340000, cap: 4150000, dur: 630, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "front_18", name: "Opticians & Eyewear Shop", cost: 440000, cap: 5600000, dur: 660, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "front_19", name: "Shoe & Sneaker Boutique", cost: 570000, cap: 7500000, dur: 690, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "front_20", name: "Perfume & Cosmetics Store", cost: 740000, cap: 10100000, dur: 720, unlock: 1, tier: 4, build_crew: 2, build_time: 540 },
  { id: "front_21", name: "Watch & Clock Repair Shop", cost: 960000, cap: 13600000, dur: 750, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "front_22", name: "Florist & Plant Nursery", cost: 1250000, cap: 18400000, dur: 780, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "front_23", name: "Art Gallery & Framing", cost: 1620000, cap: 24800000, dur: 810, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "front_24", name: "Interior Decor Showroom", cost: 2100000, cap: 33500000, dur: 840, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "front_25", name: "Toy & Game Shop", cost: 2750000, cap: 45200000, dur: 840, unlock: 1, tier: 5, build_crew: 2, build_time: 780 },
  { id: "front_26", name: "Pet Grooming & Supplies", cost: 3580000, cap: 61000000, dur: 870, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "front_27", name: "Musical Instrument Store", cost: 4650000, cap: 82500000, dur: 870, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "front_28", name: "Bicycle & Scooter Shop", cost: 6050000, cap: 111000000, dur: 900, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "front_29", name: "Photo Studio & Printing", cost: 7860000, cap: 150000000, dur: 900, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "front_30", name: "Dry Cleaning & Laundry", cost: 10200000, cap: 202000000, dur: 900, unlock: 1, tier: 6, build_crew: 3, build_time: 1020 },
  { id: "front_31", name: "Catering & Bakery Hub", cost: 13250000, cap: 272000000, dur: 900, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "front_32", name: "Gym & Fitness Studio", cost: 17200000, cap: 368000000, dur: 900, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
  { id: "front_33", name: "Dental Clinic & Hygiene", cost: 22400000, cap: 495000000, dur: 900, unlock: 1, tier: 7, build_crew: 3, build_time: 1260 },
];
export const FRONT_MAP = Object.fromEntries(FRONTS.map((f) => [f.id, f]));
export const HEAT_TIERS = [
  { tier: 1, name: "Police Patrol" },
  { tier: 2, name: "CID Detective Squad" },
  { tier: 3, name: "SWAT Tactical Command" },
  { tier: 4, name: "Military Police" },
  { tier: 5, name: "National Security Bureau" },
];
export const ROLES: Record<string, string> = { Hacker: "brains", Driver: "wheels", Enforcer: "muscle", Infiltrator: "stealth" };
export const ARCHETYPES: Record<string, string> = { hacker: "brains", driver: "wheels", enforcer: "muscle", infiltrator: "stealth" };
export const ROLE_ARCH: Record<string, string> = { Hacker: "hacker", Driver: "driver", Enforcer: "enforcer", Infiltrator: "infiltrator" };
export interface CrewTrait {
  id: string;
  name: string;
  type: "good" | "bad";
  statBonus?: Record<string, number>;
  desc: string;
  perk: string;
  levelReq: number;
}
export const CREW_TRAITS: CrewTrait[] = [
  { id: "iron_jaw", name: "Iron Jaw", type: "good", statBonus: { muscle: 2 }, desc: "Can take a heavy punch without flinching.", perk: "+2 Muscle, +25% melee defense & knockback resist", levelReq: 1 },
  { id: "ghost_step", name: "Ghost Step", type: "good", statBonus: { stealth: 2 }, desc: "Silent footwork in shadows and alleys.", perk: "+2 Stealth, −20% heat generated on operations", levelReq: 2 },
  { id: "quick_draw", name: "Quick Draw", type: "good", statBonus: { wheels: 2 }, desc: "Lightning fast firearm reflex.", perk: "+2 Wheels, +25% reload & shooting speed", levelReq: 3 },
  { id: "tactician", name: "Tactician", type: "good", statBonus: { brains: 2 }, desc: "Cold, calculating operational thinker.", perk: "+2 Brains, +15% squad defense bonus", levelReq: 4 },
  { id: "heavy_hitter", name: "Heavy Hitter", type: "good", statBonus: { muscle: 3 }, desc: "Brutal striking force.", perk: "+3 Muscle, +35% critical melee damage", levelReq: 2 },
  { id: "gold_hound", name: "Gold Hound", type: "good", desc: "Instinctive eye for hidden cash reserves.", perk: "+15% cash loot recovered on heists & hits", levelReq: 3 },
  { id: "street_medic", name: "Street Medic", type: "good", statBonus: { brains: 1 }, desc: "Treats wounds quickly with field dressings.", perk: "50% faster natural injury recovery", levelReq: 4 },
  { id: "deadeye", name: "Deadeye Marksman", type: "good", statBonus: { brains: 2 }, desc: "Pinpoint ballistic precision.", perk: "+2 Brains, +20% ranged firearm critical chance", levelReq: 5 },
  { id: "loose_cannon", name: "Loose Cannon", type: "bad", statBonus: { muscle: 2 }, desc: "Uncontrolled temper and itchy trigger finger.", perk: "+2 Muscle, but generates +25% police heat", levelReq: 1 },
  { id: "lead_foot_clumsy", name: "Lead Foot", type: "bad", statBonus: { stealth: -2 }, desc: "Heavy stomper; kicks empty bottles and gravel.", perk: "−2 Stealth, enemies notice ambush faster", levelReq: 2 },
  { id: "glass_jaw", name: "Glass Jaw", type: "bad", desc: "Cannot absorb direct hits to the chin.", perk: "Takes 20% more damage from heavy blows", levelReq: 1 },
  { id: "slow_reloader", name: "Slow Reloader", type: "bad", statBonus: { wheels: -1 }, desc: "Fumbles fresh magazines under gunfire.", perk: "−1 Wheels, reload actions take 25% longer", levelReq: 3 },
  { id: "greedy_eyes", name: "Greedy Eyes", type: "bad", desc: "Always skimming pesewas from the communal bag.", perk: "Demands +20% higher daily wage payout", levelReq: 2 },
  { id: "loudmouth", name: "Loudmouth", type: "bad", desc: "Brags at local chop bars after every big job.", perk: "+15% chance to trigger rival retaliation", levelReq: 4 },
];
export const STRENGTHS = [
  { id: "sharp_eyes", name: "Sharp Eyes", stat: "stealth", mod: 2 },
  { id: "lead_foot", name: "Lead Foot", stat: "wheels", mod: 2 },
  { id: "iron_chin", name: "Iron Chin", stat: "muscle", mod: 2 },
  { id: "code_wizard", name: "Code Wizard", stat: "brains", mod: 2 },
];
export const FLAWS = [
  { id: "big_mouth", name: "Big Mouth", desc: "extra heat on heists" },
  { id: "lazy_bones", name: "Lazy Bones", desc: "learns 25% slower" },
  { id: "hothead", name: "Hothead", stat: "stealth", mod: -2, desc: "-2 stealth" },
  { id: "shaky_hands", name: "Shaky Hands", stat: "brains", mod: -2, desc: "-2 brains" },
];
export const FIRST_NAMES = ["Kofi", "Kwame", "Yaw", "Kojo", "Kwesi", "Fiifi", "Nii", "Selasi", "Alhassan", "Baba", "Kwaku", "Ebo"];
export const FEMALE_NAMES = ["Ama", "Akosua", "Abena", "Efua", "Adjoa", "Esi", "Naa", "Fati", "Ekua", "Dzifa", "Afua", "Yaa"];
export const NICKNAMES = ["Small Boy", "Sharp Sharp", "Taller", "Shaka", "One Man", "Dada", "Bra", "Smallie", "Kpakpa", "Fire Fire", "Slow Wine", "Gyata", "Obiaa", "Papa No"];
export interface CrewBackground {
  id: string;
  origin: string;
  arch: string;
  trait: string;
  specialty_biz: string;
  temperament: string;
  bio: string;
  trait_reason: string;
}
export const CREW_BACKGROUNDS: CrewBackground[] = [
  {
    id: "auditor",
    origin: "Ex-Adansi Reserve Senior Auditor",
    arch: "hacker",
    trait: "bookkeeper",
    specialty_biz: "momo",
    temperament: "Cold & Methodical",
    bio: "Fled a banking scandal at Sanso Ridge with encrypted ledger files. Keeps accounts clean down to the last pesewa.",
    trait_reason: "6 years auditing commercial bank transfers enables seamless double-entry laundering with zero paper trail.",
  },
  {
    id: "chop_queen",
    origin: "Tutuka Market Chop Queen",
    arch: "infiltrator",
    trait: "chop_master",
    specialty_biz: "chopbar",
    temperament: "Charismatic & Fierce",
    bio: "Ran Auntie Esi's rival kitchen in Obuasi Central Market before joining the syndicate. Can prep waakye for 300 customers before dawn.",
    trait_reason: "High customer turnover and market bulk-buying experience speed up food business laundering cycles by 40%.",
  },
  {
    id: "circle_hacker",
    origin: "Circle Tip-Toe Lane Hacker",
    arch: "hacker",
    trait: "tech_whiz",
    specialty_biz: "phones",
    temperament: "Caffeine-Fueled Genius",
    bio: "Bypasses iCloud locks and clones MoMo SIMs in under 3 minutes behind the Circle overhead bridge.",
    trait_reason: "Custom algorithmic scripts automate phone unlocking and maximize telecom cash skims by +40%.",
  },
  {
    id: "station_master",
    origin: "GPRTU Station Master",
    arch: "driver",
    trait: "fleet_captain",
    specialty_biz: "trotro",
    temperament: "Authoritative Boss",
    bio: "Controlled 45 sprinter trotros on the Kaneshie-Accra route. Drivers obey his whistle without hesitation.",
    trait_reason: "Mastery of transport routes and fuel dispatch cuts fleet downtime and boosts transit speed by 50%.",
  },
  {
    id: "tema_stevedore",
    origin: "Tema Container Port Stevedore",
    arch: "enforcer",
    trait: "customs_insider",
    specialty_biz: "container",
    temperament: "Quiet Heavyweight",
    bio: "Spent a decade working night shifts at Tema Port Quay 2. Knows which shipping containers hold high-value contraband.",
    trait_reason: "Deep understanding of customs manifest falsification boosts container skimming yield by +45%.",
  },
  {
    id: "suame_mechanic",
    origin: "Kumasi Suame Magazine Mechanic",
    arch: "driver",
    trait: "grease_monkey",
    specialty_biz: "spare",
    temperament: "Gritty Perfectionist",
    bio: "Can diagnose a blown gasket by sound alone. Rebuilt engines for cross-border gold runners for 8 years.",
    trait_reason: "Direct connections to scrap yards and salvage yards expand spare parts washing capacity by +50%.",
  },
  {
    id: "vip_bouncer",
    origin: "Osu VIP Lounge Bouncer",
    arch: "enforcer",
    trait: "high_society",
    specialty_biz: "club",
    temperament: "Suave & Intimidating",
    bio: "Guarded private booths where politicians and diplomats party. Knows who spends big and who owes money.",
    trait_reason: "Attracts high-roller patrons to upscale night venues and increases wash capacity by +60%.",
  },
  {
    id: "cid_fixer",
    origin: "Accra CID Forensic Fixer",
    arch: "infiltrator",
    trait: "cleaner",
    specialty_biz: "carwash",
    temperament: "Paranoid & Discreet",
    bio: "Former police records clerk who burned evidence files for cash. Knows exactly what detectives look for during audits.",
    trait_reason: "Routinely purges transaction records and wipes suspicious cash flows, slashing business heat by 75%.",
  },
  {
    id: "zongo_lender",
    origin: "Zongo Underground Moneylender",
    arch: "enforcer",
    trait: "loan_shark",
    specialty_biz: "gold",
    temperament: "Relentless & Hardened",
    bio: "Enforced informal interest rates across Nima and Fadama. Has a photographic memory for who took credit.",
    trait_reason: "Aggressive street collection tactics squeeze +35% higher cash returns out of local operations.",
  },
  {
    id: "okada_runner",
    origin: "Midnight Okada Courier",
    arch: "driver",
    trait: "night_owl",
    specialty_biz: "okada",
    temperament: "Nocturnal Daredevil",
    bio: "Never works in daylight. Navigates unmapped back alleys from Jamestown to Spintex with headlights dimmed.",
    trait_reason: "Nocturnal routing slips past daytime police checkpoints, keeping business processing fast overnight (+35%).",
  },
  {
    id: "market_broker",
    origin: "Kantanto Wholesale Broker",
    arch: "infiltrator",
    trait: "hustle_plug",
    specialty_biz: "jerseys",
    temperament: "Fast-Talking Dealmaker",
    bio: "Brokered wholesale jersey bales into Obuasi Central Market. Has the entire market guild on speed dial.",
    trait_reason: "Secures bulk buyer contracts and wholesale pricing, boosting hustle margins across the district (+35%).",
  },
  {
    id: "court_clerk",
    origin: "High Court Registrar Clerk",
    arch: "hacker",
    trait: "smooth_talker",
    specialty_biz: "estate",
    temperament: "Charming Bureaucrat",
    bio: "Spent years preparing judicial warrants and bail dockets. Speaks four local dialects and charms tax inspectors.",
    trait_reason: "Negotiates municipal exemptions and sweet-talks revenue collectors, reducing fees by 6% with +10% tips.",
  },
  {
    id: "bukom_boxer",
    origin: "Bukom Beach Boxing Champion",
    arch: "enforcer",
    trait: "iron_guard",
    specialty_biz: "estate",
    temperament: "Fearless Warrior",
    bio: "Undefeated in 22 bare-knuckle bouts on the Accra beachside. Rival street gangs clear the sidewalk when he steps in.",
    trait_reason: "Provides legendary street intimidation, granting +35 compound raid defense and repelling shakedowns.",
  },
  {
    id: "pipeline_tech",
    origin: "Harbour Refinery Pipeline Tech",
    arch: "infiltrator",
    trait: "fuel_siphoner",
    specialty_biz: "fuel",
    temperament: "Calculated Risk-Taker",
    bio: "Trained at the Harbour Fuel Refinery before going rogue. Installed secret tapping valves along underground lines.",
    trait_reason: "Zero-waste industrial logistics boost all syndicate hustles and heist hauls, plus +50% on fuel rings.",
  },
];
export interface CrewFrontTrait {
  id: string;
  name: string;
  desc: string;
  effect: string;
  bonus: number;
  fee_discount?: number;
  clean_bonus?: number;
}
export const CREW_FRONT_TRAITS: CrewFrontTrait[] = [
  { id: "bookkeeper", name: "Ledger Cook", desc: "Syndicate: −1.5% Wash Fee & +10% Wash Cap (scales to 2× at Hero) · Assigned Front: +40% cap, −4% fee, +15% clean", effect: "cap", bonus: 0.40, fee_discount: 0.04, clean_bonus: 0.15 },
  { id: "chop_master", name: "Kitchen Maestro", desc: "Syndicate: −8% Wash Time & +6% All Hustles (scales to 2× at Hero) · Assigned Food: −40% wash time, +25% payout", effect: "speed", bonus: 0.40 },
  { id: "night_owl", name: "Midnight Expeditor", desc: "Syndicate: −8% Heist & Wash Time (scales to 2× at Hero) · Assigned Front: +35% cap, −30% wash time", effect: "speed", bonus: 0.30 },
  { id: "cleaner", name: "Forensic Cleaner", desc: "Syndicate: −8% Police & Turf Heat (scales to 2× at Hero) · Assigned Front: −75% wash heat", effect: "heat", bonus: 0.75 },
  { id: "smooth_talker", name: "Street Diplomat", desc: "Syndicate: −1.5% Wash Fee & +4% Heist Odds (scales to 2× at Hero) · Assigned Front: −6% fee, +10% tips", effect: "fee", bonus: 0.06 },
  { id: "hustle_plug", name: "District Plug", desc: "Syndicate: +8% All Hustle Income (scales to 2× at Hero) · Assigned Hustle: +35% plot, +15% district", effect: "income", bonus: 0.35 },
  { id: "iron_guard", name: "Compound Sentry", desc: "Syndicate: +35 Compound Defense (scales to 2× at Hero) & repels rival shakedowns", effect: "defense", bonus: 35 },
  { id: "tech_whiz", name: "Circle Cyber Prodigy", desc: "Syndicate: +5% Heist Odds & +8% Crew XP (scales to 2× at Hero) · Assigned Tech: +40% Phone & MoMo", effect: "tech", bonus: 0.40 },
  { id: "fleet_captain", name: "Trotro Fleet Master", desc: "Syndicate: −10% Heist Time & +6% All Hustles (scales to 2× at Hero) · Assigned Transit: +50% output", effect: "fleet", bonus: 0.50 },
  { id: "high_society", name: "VIP Nightlife Icon", desc: "Syndicate: +10% Heist Cash & +8% Wash Cap (scales to 2× at Hero) · Assigned Club: +60% wash cap", effect: "vip", bonus: 0.60 },
  { id: "customs_insider", name: "Dockside Smuggler", desc: "Syndicate: +10% Heist Cash & −6% Heat (scales to 2× at Hero) · Assigned Port: +45% income, −50% heat", effect: "smuggle", bonus: 0.45 },
  { id: "grease_monkey", name: "Suame Auto Mechanic", desc: "Syndicate: +15% Vault Cap & +20% Crew Heal (scales to 2× at Hero) · Assigned Auto: +50% cap, −40% wash time", effect: "mechanic", bonus: 0.50 },
  { id: "loan_shark", name: "Microfinance Collector", desc: "Syndicate: +10% All Hustles & +10% Vault Cap (scales to 2× at Hero) · Assigned Hustle: +48% yield", effect: "lender", bonus: 0.35 },
  { id: "fuel_siphoner", name: "Pipeline Tap Engineer", desc: "Syndicate: +8% All Hustles & +8% Heist Cash (scales to 2× at Hero) · Assigned Fuel Ring: +50% income", effect: "fuel", bonus: 0.50 },
];
export const DAILY_HEIST_BASE_LIMIT = 6;
export const HEISTS: Heist[] = ALL_66_HEISTS as unknown as Heist[];
export const HEIST_MAP: Record<string, ExtendedHeist> = Object.fromEntries(ALL_66_HEISTS.map((h) => [h.id, h]));
export const HEIST_APPROACHES: Record<string, { name: string; desc: string; chance: number; heat: number; reward: number; dur: number }> = {
  balanced: { name: "Balanced", desc: "Standard risk & payout", chance: 0, heat: 1.0, reward: 1.0, dur: 1.0 },
  quiet: { name: "Quiet", desc: "+5% chance, -45% heat, -5% payout", chance: 0.05, heat: 0.55, reward: 0.95, dur: 1.0 },
  loud: { name: "Loud", desc: "+12% chance, +45% heat, +10% payout", chance: 0.12, heat: 1.45, reward: 1.10, dur: 0.9 },
  smart: { name: "Smart", desc: "+6% chance, -15% heat, +28% payout, +15% time", chance: 0.06, heat: 0.85, reward: 1.28, dur: 1.15 },
};
export const HEIST_PREP: Record<string, { name: string; desc: string; cost: number }> = {
  intel: { name: "Buy inside intel", desc: "+12% chance", cost: 0.10 },
  getaway: { name: "Rent getaway car", desc: "30% faster", cost: 0.08 },
};
export interface HeistEventChoice {
  id: string;
  label: string;
  desc: string;
  cost_clean?: number;
  cost_dirty?: number;
  req_role?: string;
  success_msg: string;
  chance_mod: number;
  heat_mod: number;
  payout_mod: number;
  launches_ambush?: boolean;
  ambush_enemy?: string;
  ambush_power_mult?: number;
  ambush_bonus_payout_mult?: number;
}
export interface HeistEvent {
  id: string;
  title: string;
  desc: string;
  radio_chatter: string;
  severity: "low" | "medium" | "critical";
  choices: HeistEventChoice[];
  fail_penalty: {chance_drop: number; heat_spike: number; morale_loss: number; desc: string;};
}
export const HEIST_EVENTS: HeistEvent[] = [
  {
    id: "police_checkpoint",
    title: "Police SWAT Roadblock Ahead",
    desc: "A heavy Ghana Police checkpoint with spike strips and tactical cruisers was abruptly positioned along the main escape route.",
    radio_chatter: "Boss! Police checkpoint 300 meters out at Tema Roundabout! They're checking boots with flashlights!",
    severity: "critical",
    fail_penalty: {chance_drop: 30, heat_spike: 25, morale_loss: 25, desc: "Van forced into a high-speed chase through roadblocks. Critical heat spike and severe chance loss!",},
    choices: [
      {
        id: "back_alley",
        label: "Kejetia Back-Alley Drift",
        desc: "Divert through maze-like narrow unpaved market alleys. Requires skilled Driver.",
        req_role: "Driver",
        chance_mod: 20,
        heat_mod: -5,
        payout_mod: 1.0,
        success_msg: "Driver slipped the van through narrow alleyways cleanly! Checkpoint bypassed.",
      },
      {
        id: "bribe_officer",
        label: "Quick Bribe Envelope",
        desc: "Pass GH₵400 clean cash to the sergeant at the barrier.",
        cost_clean: 400,
        chance_mod: 15,
        heat_mod: -15,
        payout_mod: 1.0,
        success_msg: "Sergeant took the envelope and waved the convoy through without inspection.",
      },
      {
        id: "ram_barrier",
        label: "Ram Roadblock with Muscle",
        desc: "Smash through the wooden barriers with raw horsepower. High noise and heat.",
        chance_mod: 8,
        heat_mod: 20,
        payout_mod: 1.0,
        success_msg: "Plowed straight through the wooden barriers! Escape underway but sirens are blaring.",
      },
      {
        id: "ambush_checkpoint",
        label: "Break the Roadblock in Person",
        desc: "Enter Tactical Arena to clear the SWAT Sergeant's squad. High upside, Clinic risk if overwhelmed.",
        chance_mod: 24,
        heat_mod: 6,
        payout_mod: 1.25,
        launches_ambush: true,
        ambush_enemy: "SWAT Checkpoint Sergeant",
        ambush_power_mult: 1.02,
        ambush_bonus_payout_mult: 1.25,
        success_msg: "Broke through the SWAT checkpoint in close-quarters combat and seized dropped tactical gear!",
      },
    ],
  },
  {
    id: "silent_alarm",
    title: "Auxiliary Laser Sensor Tripped",
    desc: "A hidden infrared perimeter wire was triggered near the vault entryway, initiating a silent CID alert countdown.",
    radio_chatter: "Warning! Red light on the junction box. CID central dispatch received an automated ping!",
    severity: "critical",
    fail_penalty: {chance_drop: 35, heat_spike: 30, morale_loss: 20, desc: "CID Task Force scrambled to the site. Security locks engaged!",},
    choices: [
      {
        id: "loop_cameras",
        label: "Hacker Relay Loop",
        desc: "Overheat the relay hub and feed looped false security footage. Requires Hacker.",
        req_role: "Hacker",
        chance_mod: 25,
        heat_mod: -10,
        payout_mod: 1.0,
        success_msg: "Hacker patched into the telemetry box and cancelled the dispatch alarm!",
      },
      {
        id: "cut_power",
        label: "Sever District Power Line",
        desc: "Blackout the local power grid to kill alarm communications.",
        chance_mod: 12,
        heat_mod: 10,
        payout_mod: 1.0,
        success_msg: "Power cut plunging the compound into darkness. Alarm disabled.",
      },
      {
        id: "speed_grab",
        label: "Rush Extraction Now",
        desc: "Grab whatever cash is exposed and sprint for the doors before response arrives.",
        chance_mod: -10,
        heat_mod: 15,
        payout_mod: 0.8,
        success_msg: "Grabbed partial loot and retreated rapidly before police cruisers arrived.",
      },
      {
        id: "ambush_cid_unit",
        label: "Ambush CID Advance Team",
        desc: "Fight the fast-response CID unit in Tactical Arena to secure full extraction and bonus loot.",
        chance_mod: 26,
        heat_mod: 8,
        payout_mod: 1.28,
        launches_ambush: true,
        ambush_enemy: "CID Tactical Captain",
        ambush_power_mult: 1.05,
        ambush_bonus_payout_mult: 1.28,
        success_msg: "Neutralized the CID advance squad and wiped their dispatch comms clean!",
      },
    ],
  },
  {
    id: "corrupt_guard",
    title: "Night Sentry Standoff",
    desc: "A private security supervisor unexpectedly appeared in the hallway with a radio and shotgun.",
    radio_chatter: "Boss, night supervisor just walked around the corner! He's about to hit the panic button!",
    severity: "medium",
    fail_penalty: {chance_drop: 25, heat_spike: 20, morale_loss: 15, desc: "Guard tripped panic button! Sirens wailing across the district.",},
    choices: [
      {
        id: "silent_takedown",
        label: "Silent Enforcer Takedown",
        desc: "Drop the sentry quietly and secure him in the utility closet. Requires Enforcer.",
        req_role: "Enforcer",
        chance_mod: 20,
        heat_mod: 0,
        payout_mod: 1.0,
        success_msg: "Enforcer neutralized the sentry without a single gunshot. Clear to proceed.",
      },
      {
        id: "settle_cash",
        label: "Buy His Silence",
        desc: "Hand over GH₵500 dirty cash from the street purse.",
        cost_dirty: 500,
        chance_mod: 15,
        heat_mod: -5,
        payout_mod: 1.0,
        success_msg: "Guard quietly pocketed the stack and turned the other way.",
      },
      {
        id: "intimidate",
        label: "Syndicate Death Threat",
        desc: "Threaten his family with syndicate retribution if he touches that alarm.",
        chance_mod: 10,
        heat_mod: 5,
        payout_mod: 1.0,
        success_msg: "Guard threw his radio down and raised his hands in terror.",
      },
      {
        id: "ambush_sentry_squad",
        label: "Confront Security Detail",
        desc: "Duel the armed security captain in Tactical Arena for an extra vault keycard.",
        chance_mod: 22,
        heat_mod: 4,
        payout_mod: 1.22,
        launches_ambush: true,
        ambush_enemy: "Armed Vault Supervisor",
        ambush_power_mult: 0.96,
        ambush_bonus_payout_mult: 1.22,
        success_msg: "Dropped the security detail and looted the master keycard for extra payout!",
      },
    ],
  },
  {
    id: "getaway_traffic",
    title: "Oxford Street Gridlock",
    desc: "A broken-down commercial trotro and street market crowd completely blocked the primary getaway intersection.",
    radio_chatter: "We're boxed in on Oxford Street! Taxis honking everywhere, siren sirens echoing from behind!",
    severity: "medium",
    fail_penalty: {chance_drop: 20, heat_spike: 18, morale_loss: 15, desc: "Stuck in traffic while squad cars converge. Massive delay and stress!",},
    choices: [
      {
        id: "okada_flank",
        label: "Okada Bike Flank",
        desc: "Call Okada courier squad to split the loot and ferry crew across sidewalks (GH₵300 dirty).",
        cost_dirty: 300,
        chance_mod: 20,
        heat_mod: -10,
        payout_mod: 1.1,
        success_msg: "Okada riders swept in, split the bags, and zipped through alleys effortlessly!",
      },
      {
        id: "curb_jump",
        label: "Curb-Jump Drift",
        desc: "Driver mounts the concrete sidewalk and roars through the gas station plaza. Requires Driver.",
        req_role: "Driver",
        chance_mod: 18,
        heat_mod: 8,
        payout_mod: 1.0,
        success_msg: "Driver jumped the curb with screeching tires and broke onto the highway!",
      },
      {
        id: "smoke_screen",
        label: "Smoke Grenade Diversion",
        desc: "Infiltrator pops military smoke to obscure the intersection. Requires Infiltrator.",
        req_role: "Infiltrator",
        chance_mod: 15,
        heat_mod: -5,
        payout_mod: 1.0,
        success_msg: "Dense white smoke engulfed the street, letting the van slip away unseen.",
      },
    ],
  },
  {
    id: "vault_fail",
    title: "Thermal Drill Bit Overheating",
    desc: "The reinforced tungsten door plating is tougher than blueprints indicated. Drill motor is smoking.",
    radio_chatter: "Drill motor is at 400 degrees! The magnetic locks are resisting the thermal charge!",
    severity: "medium",
    fail_penalty: {chance_drop: 30, heat_spike: 15, morale_loss: 20, desc: "Drill died! Forced to leave half the cash boxes behind in the vault.",},
    choices: [
      {
        id: "hack_override",
        label: "Firmware Voltage Spike",
        desc: "Hacker remotely injects an over-voltage command into the locking servo. Requires Hacker.",
        req_role: "Hacker",
        chance_mod: 25,
        heat_mod: -5,
        payout_mod: 1.15,
        success_msg: "Hacker popped the electronic deadbolts! Vault door swung wide open.",
      },
      {
        id: "crowbar_muscle",
        label: "Hydraulic Pry Leverage",
        desc: "Enforcers use hydraulic rescue jaws and steel pry bars. Requires Enforcer.",
        req_role: "Enforcer",
        chance_mod: 18,
        heat_mod: 8,
        payout_mod: 1.05,
        success_msg: "Enforcers wrenched the hinges apart with brute force and popped the door!",
      },
      {
        id: "coolant_boost",
        label: "Liquid Coolant Injector",
        desc: "Spend GH₵250 clean cash for specialized industrial cutting coolant.",
        cost_clean: 250,
        chance_mod: 15,
        heat_mod: 0,
        payout_mod: 1.1,
        success_msg: "Drill bit cooled rapidly and sliced cleanly through the inner locks.",
      },
    ],
  },
  {
    id: "civilian_witness",
    title: "Curious Market Bystander",
    desc: "A late-night street vendor stepped behind the back alley dumpster and spotted duffel bags being loaded into the van.",
    radio_chatter: "Boss, someone just popped out of the bakery back door with a phone in hand!",
    severity: "low",
    fail_penalty: {chance_drop: 15, heat_spike: 15, morale_loss: 10, desc: "Witness posted video online! Heat elevated and police alerted.",},
    choices: [
      {
        id: "smooth_talk",
        label: "Street Diplomat Settlement",
        desc: "Infiltrator smiles, passes GH₵150 clean cash, and convinces him to forget what he saw. Requires Infiltrator.",
        req_role: "Infiltrator",
        cost_clean: 150,
        chance_mod: 18,
        heat_mod: -10,
        payout_mod: 1.0,
        success_msg: "Infiltrator calmed the witness down with cash and a friendly pat on the shoulder.",
      },
      {
        id: "confiscate_phone",
        label: "Confiscate Phone",
        desc: "Snatch the phone, smash the SIM card, and lock him in the storeroom.",
        chance_mod: 12,
        heat_mod: 5,
        payout_mod: 1.0,
        success_msg: "Phone smashed and witness safely secured. No calls will be made tonight.",
      },
      {
        id: "ignore_run",
        label: "Speed Up & Ignore",
        desc: "Slam the doors and floor the gas pedal before he can dial.",
        chance_mod: 5,
        heat_mod: 12,
        payout_mod: 1.0,
        success_msg: "Spun tires and sped off into the night.",
      },
    ],
  },
  {
    id: "rival_ambush",
    title: "Rival Syndicate Extraction Ambush",
    desc: "Hostile hitmen blocked the extraction alley trying to hijack your heist haul mid-escape.",
    radio_chatter: "Boss! Armed bikes boxed the exit lane! A rival hit squad is trying to jack the loot bags!",
    severity: "critical",
    fail_penalty: {chance_drop: 32, heat_spike: 22, morale_loss: 25, desc: "Ambushers clipped the convoy during escape! Heavy loot pressure and street heat spike.",},
    choices: [
      {
        id: "ambush_rival_crew",
        label: "Fight Through the Ambush",
        desc: "Step into the Tactical Arena to crush the rival ambush leader and seize their war chest.",
        chance_mod: 28,
        heat_mod: 6,
        payout_mod: 1.32,
        launches_ambush: true,
        ambush_enemy: "Rival Ambush Captain",
        ambush_power_mult: 1.08,
        ambush_bonus_payout_mult: 1.32,
        success_msg: "Wiped out the ambush crew and stripped their war chest for a massive payout boost!",
      },
      {
        id: "smoke_detour",
        label: "Infiltrator Decoy Route",
        desc: "Pop flashbangs and double back through storm drains. Requires Infiltrator.",
        req_role: "Infiltrator",
        chance_mod: 18,
        heat_mod: -5,
        payout_mod: 1.0,
        success_msg: "Infiltrator lured the ambushers down a dead end while your squad escaped clean.",
      },
      {
        id: "pay_safe_passage",
        label: "Toss Decoy Cash Bag",
        desc: "Drop GH₵600 dirty cash out the rear door to buy a clean getaway.",
        cost_dirty: 600,
        chance_mod: 14,
        heat_mod: 4,
        payout_mod: 0.95,
        success_msg: "Rivals scrambled for the decoy cash while the getaway vehicle vanished.",
      },
    ],
  },
];
export const HEIST_EVENT_MAP = Object.fromEntries(HEIST_EVENTS.map((e) => [e.id, e]));
export const RIVALS: Rival[] = [
  { id: "kpakpa", name: "Kpakpa Crew", district: "dockside", boss: "Nii Kpakpa", ally_id: "coastal", bloc: "Harbour Brotherhood", personality: "Vindictive" },
  { id: "coastal", name: "Coastal Smugglers", district: "dockside", boss: "Captain Mensah", ally_id: "kpakpa", bloc: "Harbour Brotherhood", personality: "Aggressive" },
  { id: "lions", name: "Zongo Lions", district: "zongo", boss: "Alhaji Simba", ally_id: "nima", bloc: "Northern Front", personality: "Ruthless" },
  { id: "nima", name: "Nima Black Stars", district: "zongo", boss: "Commander Moro", ally_id: "lions", bloc: "Northern Front", personality: "Vindictive" },
  { id: "silk", name: "Osu Silk Syndicate", district: "osu", boss: "Madam Silk", ally_id: "cantonments", bloc: "High Society Pact", personality: "Calculated" },
  { id: "cantonments", name: "Cantonments Cartel", district: "hills", boss: "Nana Kwame", ally_id: "silk", bloc: "High Society Pact", personality: "Calculated" },
  { id: "kings", name: "Junction Kings", district: "kejetia", boss: "Opanin Kwabena", ally_id: "ashanti", bloc: "Gold Highway Bloc", personality: "Aggressive" },
  { id: "ashanti", name: "Ashanti Vipers", district: "kejetia", boss: "Yaw Barima", ally_id: "kings", bloc: "Gold Highway Bloc", personality: "Ruthless" },
  { id: "circle", name: "Circle Phone Mafia", district: "market", boss: "Slick Jerry", ally_id: "spintex", bloc: "Metro Tech Alliance", personality: "Calculated" },
  { id: "spintex", name: "Spintex Speedsters", district: "osu", boss: "Fire Fiifi", ally_id: "circle", bloc: "Metro Tech Alliance", personality: "Aggressive" },
  { id: "tema", name: "Tema Container Cartel", district: "dockside", boss: "Iron Salifu", ally_id: "lions", bloc: "Northern Front", personality: "Ruthless" },
];
export const RIVAL_MAP = Object.fromEntries(RIVALS.map((r) => [r.id, r]));
export const UPGRADES: Record<string, { name: string; group: "mansion" | "garage"; cost: number; ap_cost?: number; max: number; desc: string }> = {
  vault: { name: "Vault", group: "mansion", cost: 5000, max: 99, desc: "+5,000 Protected Cash per early rank, scaling exponentially from L4+ (1.38x cost scaling)" },
  walls: { name: "Compound Walls", group: "mansion", cost: 300, ap_cost: 3, max: 99, desc: "+15 raid defence per level (Costs 3 Attribute Points)" },
  safehouse: { name: "Village Safehouse", group: "mansion", cost: 0, ap_cost: 5, max: 1, desc: "Offline earnings cap 12h to 24h (Costs 5 Attribute Points)" },
  studio: { name: "Hiplife Studio", group: "mansion", cost: 10000, ap_cost: 1, max: 20, desc: "+5% hustle income per level" },
  okada: { name: "Okada Squad", group: "garage", cost: 6000, ap_cost: 1, max: 15, desc: "Heists finish 5% faster per level" },
  trotro: { name: "Trotro Van", group: "garage", cost: 12000, ap_cost: 1, max: 15, desc: "+10% laundering batch size per level" },
  quarters: { name: "Crew Quarters", group: "mansion", cost: 250000, ap_cost: 1, max: 5, desc: "+1 crew slot per level (base 9, up to 14 max)" },
  cruiser: { name: "Armored V8 Cruiser", group: "garage", cost: 150000, ap_cost: 1, max: 15, desc: "+10 raid defence per level" },
};
export interface BettingTier {
  multiplier: number;
  probability: number;
  label: "High" | "Very high" | "Extreme" | "Exceptional";
}
export const BETTING_TIERS: BettingTier[] = [
  { multiplier: 1.2, probability: 0.80, label: "High" },
  { multiplier: 1.5, probability: 0.64, label: "High" },
  { multiplier: 2.0, probability: 0.48, label: "Very high" },
  { multiplier: 3.0, probability: 0.32, label: "Very high" },
  { multiplier: 5.0, probability: 0.19, label: "Extreme" },
  { multiplier: 10.0, probability: 0.095, label: "Extreme" },
  { multiplier: 20.0, probability: 0.047, label: "Exceptional" },
  { multiplier: 50.0, probability: 0.019, label: "Exceptional" },
  { multiplier: 100.0, probability: 0.0095, label: "Exceptional" },
];
export const BETTING_CONFIG = {
  take_rate: 0.10, // 10% operator take from gross payout
  min_stake: 1,
  max_stake_base: 50000,
};
export interface MansionFacility {
  id: string;
  name: string;
  desc: string;
  max: number;
  base_cost_dirty: number;
  base_cost_clean: number;
  perks: string[];
  recommended_arch: "enforcer" | "hacker" | "infiltrator" | "driver";
  alt_archs?: Array<"enforcer" | "hacker" | "infiltrator" | "driver">;
  station_role: string;
  synergy_desc: string;
  penalty_desc: string;
}
export const MANSION_FACILITIES: Record<string, MansionFacility> = {
  infirmary: {
    id: "infirmary",
    name: "Medical Clinic & Sickbay",
    desc: "Field clinic treating crew trauma. Recovers crew morale (+10/hr) and makes crew rehab cheaper.",
    max: 2,
    base_cost_dirty: 35000,
    base_cost_clean: 35000,
    perks: ["+10 crew morale recovery/hr", "Crew rehab cost -25%"],
    recommended_arch: "infiltrator",
    station_role: "Field Medic & Trauma Triage",
    synergy_desc: "Infiltrators keep the clinic sterile: +1.8%/min extra auto-repair.",
    penalty_desc: "Worn (25–49%): perks halved. Critical (<25%): perks shut down until serviced.",
  },
  barracks: {
    id: "barracks",
    name: "Crew Bunkhouse & Lounge",
    desc: "Comfortable air-conditioned bunks that keep crew morale from collapsing. (Crew capacity comes from the Crew Quarters upgrade: 9 → 14.)",
    max: 2,
    base_cost_dirty: 70000,
    base_cost_clean: 70000,
    perks: ["Crew morale never drops below 25%"],
    recommended_arch: "driver",
    station_role: "Quartermaster & Quarters Sanitation",
    synergy_desc: "Drivers run supplies for the quarters: +1.8%/min extra auto-repair.",
    penalty_desc: "Worn (25–49%): perks halved. Critical (<25%): perks shut down until serviced.",
  },
  walls: {
    id: "walls",
    name: "Perimeter High Walls & Razor Wire",
    desc: "Reinforced concrete perimeter with concertina wire and automatic searchlights.",
    max: 2,
    base_cost_dirty: 105000,
    base_cost_clean: 105000,
    perks: ["+30 raid defence per level", "Stationed crew add defence from their Muscle (Enforcers ×2.5)"],
    recommended_arch: "enforcer",
    station_role: "Perimeter Sentry & Barricade Mason",
    synergy_desc: "Enforcers patrol the parapets: +1.8%/min extra auto-repair and bigger defence bonus.",
    penalty_desc: "Worn (25–49%): perks halved. Critical (<25%): perks shut down until serviced.",
  },
  armoury: {
    id: "armoury",
    name: "Armoury & Munitions Workshop",
    desc: "Weapon maintenance and bullet pressing. Bolsters compound security against rival invasions.",
    max: 2,
    base_cost_dirty: 140000,
    base_cost_clean: 140000,
    perks: ["+25 raid defence per level", "Stationed crew add defence from their Muscle (Enforcers ×2.0)"],
    recommended_arch: "enforcer",
    station_role: "Munitions Master & Weaponsmith",
    synergy_desc: "Enforcers grease firearms: +1.8%/min extra auto-repair and bigger defence bonus.",
    penalty_desc: "Worn (25–49%): perks halved. Critical (<25%): perks shut down until serviced.",
  },
  radio_tower: {
    id: "radio_tower",
    name: "Intelligence & Radio Hub",
    desc: "Taps police dispatch and rival syndicate radio traffic. Detects alliance raids before they launch.",
    max: 2,
    base_cost_dirty: 175000,
    base_cost_clean: 175000,
    perks: ["+10s earlier raid warning per level (max +60s)"],
    recommended_arch: "hacker",
    station_role: "Signal Intelligence & Scanner Tech",
    synergy_desc: "Hackers tune the antennas: +1.8%/min extra auto-repair.",
    penalty_desc: "Worn (25–49%): perks halved. Critical (<25%): perks shut down until serviced.",
  },
  generator: {
    id: "generator",
    name: "Solar & Diesel Power Grid",
    desc: "Uninterruptible power system. Keeps laundering machines and heist gear running fast.",
    max: 2,
    base_cost_dirty: 210000,
    base_cost_clean: 210000,
    perks: ["Laundering cycles 20% faster", "Heists finish 5% faster per level"],
    recommended_arch: "driver",
    alt_archs: ["hacker"],
    station_role: "Diesel Logistics & Spark Plug Mechanic",
    synergy_desc: "Drivers manage fuel and Hackers regulate voltage: +1.8%/min extra auto-repair.",
    penalty_desc: "Worn (25–49%): perks halved. Critical (<25%): perks shut down until serviced.",
  },
  vault: {
    id: "vault",
    name: "Reinforced Underground Vault",
    desc: "Heavy blast-door subterranean vault. Adds +25,000 protected dirty cash capacity per level.",
    max: 2,
    base_cost_dirty: 90000,
    base_cost_clean: 90000,
    perks: ["+25,000 protected vault cash per level"],
    recommended_arch: "hacker",
    station_role: "Hydraulic Blast-Door & Sensor Tech",
    synergy_desc: "Hackers calibrate the biometric locks: +1.8%/min extra auto-repair.",
    penalty_desc: "Worn (25–49%): perks halved. Critical (<25%): perks shut down until serviced.",
  },
};
export interface BossPerk {
  id: string;
  name: string;
  desc: string;
  max: number;
}
export const BOSS_PERKS: Record<string, BossPerk> = {
  negotiator: { id: "negotiator", name: "Master Negotiator", desc: "-2% laundering fee per rank", max: 3 },
  street_king: { id: "street_king", name: "Accra Street King", desc: "+12% all hustle income per rank", max: 3 },
  iron_jaw: { id: "iron_jaw", name: "Iron Will", desc: "+20 compound defense per rank", max: 3 },
  ghost: { id: "ghost", name: "Ghost Operator", desc: "-15% heat generated from operations", max: 3 },
  commander: { id: "commander", name: "Field Commander", desc: "+1 to all crew base stats and +10 base morale", max: 3 },
};
export const BLACK_MARKET: BlackMarketItem[] = [
  { id: "burner", name: "Burner Phone", desc: "Drop 35 heat immediately", price: 650, kind: "heat", value: 35 },
  { id: "receipt", name: "Fake Receipt Book", desc: "Drop 25 heat immediately", price: 1200, kind: "heat", value: 25 },
  { id: "envelope", name: "Brown Envelope", desc: "Quiet bribe: drop 50 heat immediately", price: 8500, kind: "heat", value: 50 },
  { id: "donation", name: "Church Harvest Donation", desc: "Look holy: drop 80 heat immediately", price: 18000, kind: "heat", value: 80 },
  { id: "vest", name: "Ballistic Aramid Vest", desc: "+15 passive raid defence each (max 10)", price: 8500, kind: "defence", value: 15, max: 10 },
  { id: "cctv", name: "CCTV Kit", desc: "+25 passive raid defence each (max 5)", price: 8500, kind: "defence", value: 25, max: 5 },
  { id: "spikes", name: "Spike Strips", desc: "+6 fortify during an incoming raid (max 7)", price: 3500, kind: "fortify", value: 6 },
  { id: "dog", name: "Guard Dog 'Bullet'", desc: "+10 fortify during an incoming raid (max 10)", price: 4500, kind: "fortify", value: 10 },
  { id: "radio", name: "Walkie-Talkie Set", desc: "+15% payout on your next heist", price: 1800, kind: "heist_boost", value: 0.15 },
  { id: "goggles", name: "Night Goggles", desc: "+25% payout on your next heist", price: 6500, kind: "heist_boost", value: 0.25 },
  { id: "scanner", name: "Police Scanner", desc: "+35% payout on your next heist", price: 5500, kind: "heist_boost", value: 0.35 },
  { id: "blueprints", name: "Stolen Blueprints", desc: "+45% payout on your next heist", price: 12000, kind: "heist_boost", value: 0.45 },
  { id: "lockpick", name: "Lock Pick Kit", desc: "+55% payout on your next heist", price: 1500, kind: "heist_boost", value: 0.55 },
  { id: "plates", name: "Fake Number Plates", desc: "Next heist generates 80% less heat", price: 2500, kind: "heist_heat", value: 0.2 },
  { id: "okada_key", name: "Spare Okada Keys", desc: "Next heist finishes 50% faster", price: 2000, kind: "heist_speed", value: 0.5 },
  { id: "energy", name: "Malt & Energy Crate", desc: "+200 XP & +10 morale to every free crew member", price: 650, kind: "crew_xp", value: 200 },
  { id: "feast", name: "Jollof & Waakye Feast", desc: "+500 XP & +20 morale to every free crew member", price: 2200, kind: "crew_xp", value: 500 },
];
export const BM_MAP = Object.fromEntries(BLACK_MARKET.map((b) => [b.id, b]));
export const COSMETICS: CosmeticItem[] = [
  { id: "drip_fugu", name: "Smock Fugu Jacket", slot: "drip", rarity: "common", clean: 550 },
  { id: "drip_kente", name: "Kente Stole Fit", slot: "drip", rarity: "rare", clean: 3200 },
  { id: "drip_gold", name: "Gold Chain Drip", slot: "drip", rarity: "legendary", clean: 0 },
  { id: "car_corolla", name: "Street Saloon 'Bullet'", slot: "car", rarity: "common", clean: 95000 },
  { id: "car_benz", name: "Night Sovereign Sedan", slot: "car", rarity: "rare", clean: 420000 },
  { id: "car_v8", name: "Gold-Trim V8", slot: "car", rarity: "legendary", clean: 0 },
  { id: "decor_drum", name: "Fontomfrom Drums", slot: "decor", rarity: "common", clean: 1800 },
  { id: "decor_stool", name: "Golden Stool Replica", slot: "decor", rarity: "legendary", clean: 0 },
  { id: "decor_art", name: "Adinkra Wall Art", slot: "decor", rarity: "rare", clean: 2800 },
];
export const COSMETIC_MAP = Object.fromEntries(COSMETICS.map((c) => [c.id, c]));
export const GEAR: GearItem[] = [
  { id: "w_cutlass", name: "Farm Cutlass", slot: "melee", model: "blade", rarity: "common", price: 150, stat: "muscle", mod: 1, power: 4, unlock: 1, color: "#9ca3af", tier: 1 },
  { id: "w_bat", name: "Cricket Bat", slot: "melee", model: "bat", rarity: "common", price: 380, stat: "muscle", mod: 1, power: 5, unlock: 1, color: "#a16207", tier: 1 },
  { id: "w_9mm", name: "Street 9mm", slot: "secondary", model: "pistol", rarity: "common", price: 5500, stat: "stealth", mod: 1, power: 5, unlock: 1, color: "#27272a", tier: 1 },
  { id: "w_chain", name: "Okada Chain", slot: "melee", model: "bat", rarity: "common", price: 280, stat: "muscle", mod: 1, power: 6, unlock: 1, color: "#71717a", tier: 2 },
  { id: "w_flare", name: "Flare Pistol", slot: "secondary", model: "pistol", rarity: "common", price: 2200, stat: "wheels", mod: 1, power: 6, unlock: 1, color: "#ea580c", tier: 2 },
  { id: "w_machete", name: "Gold-Hilt Machete", slot: "melee", model: "blade", rarity: "rare", price: 1800, stat: "muscle", mod: 2, power: 10, unlock: 1, color: "#d4af37", tier: 2 },
  { id: "w_shotgun", name: "Pump Shotgun", slot: "primary", model: "shotgun", rarity: "common", price: 12000, stat: "muscle", mod: 1, power: 9, unlock: 1, color: "#3f3f46", tier: 3 },
  { id: "w_revolver", name: "Old Revolver", slot: "secondary", model: "pistol", rarity: "rare", price: 8500, stat: "stealth", mod: 2, power: 9, unlock: 1, color: "#52525b", tier: 3 },
  { id: "w_cleaver", name: "Chop Bar Cleaver", slot: "melee", model: "blade", rarity: "rare", price: 3500, stat: "muscle", mod: 2, power: 12, unlock: 1, color: "#d4d4d8", tier: 3 },
  { id: "w_smg", name: "Compact SMG", slot: "primary", model: "rifle", rarity: "rare", price: 28000, stat: "wheels", mod: 2, power: 14, unlock: 1, color: "#18181b", tier: 4 },
  { id: "w_380", name: "Compact .380", slot: "secondary", model: "pistol", rarity: "rare", price: 14000, stat: "stealth", mod: 2, power: 11, unlock: 1, color: "#3f3f46", tier: 4 },
  { id: "w_dbl", name: "Double Barrel", slot: "primary", model: "shotgun", rarity: "rare", price: 16000, stat: "muscle", mod: 2, power: 13, unlock: 1, color: "#27272a", tier: 4 },
  { id: "w_rifle", name: "Hunter Rifle", slot: "primary", model: "rifle", rarity: "rare", price: 42000, stat: "brains", mod: 2, power: 17, unlock: 1, color: "#713f12", tier: 5 },
  { id: "w_knuckles", name: "Kente Knuckles", slot: "melee", model: "knuckles", rarity: "legendary", price: 18000, stat: "muscle", mod: 3, power: 18, unlock: 1, color: "#ffd700", tier: 5 },
  { id: "w_taser", name: "Silent Stun-Baton", slot: "secondary", model: "pistol", rarity: "legendary", price: 22000, stat: "stealth", mod: 3, power: 15, unlock: 1, color: "#0ea5e9", tier: 6 },
  { id: "w_spear", name: "Ceremonial Spear", slot: "melee", model: "blade", rarity: "legendary", price: 45000, stat: "muscle", mod: 3, power: 22, unlock: 1, color: "#b45309", tier: 6 },
  { id: "w_hawk", name: "Gold Desert Hawk", slot: "secondary", model: "pistol", rarity: "legendary", price: 180000, stat: "muscle", mod: 3, power: 20, unlock: 1, color: "#ffd700", tier: 7 },
  { id: "w_gold_ar", name: "Gold-Plated Rifle", slot: "primary", model: "rifle", rarity: "legendary", price: 380000, stat: "muscle", mod: 3, power: 28, unlock: 1, color: "#ffd700", tier: 7 },
  { id: "w_long", name: "Long Rifle", slot: "primary", model: "rifle", rarity: "legendary", price: 450000, stat: "brains", mod: 3, power: 32, unlock: 1, color: "#3f2a14", tier: 8 },
  { id: "w_lmg", name: "Heavy LMG", slot: "primary", model: "rifle", rarity: "legendary", price: 850000, stat: "muscle", mod: 4, power: 40, unlock: 1, color: "#111111", tier: 8 },
  { id: "c_snapback", name: "Black Stars Snapback", slot: "hat", model: "cap", rarity: "common", price: 150, defense: 4, color: "#111111" },
  { id: "c_kufi", name: "Kente Kufi", slot: "hat", model: "kufi", rarity: "rare", price: 850, defense: 11, color: "#d4af37" },
  { id: "c_beanie", name: "Red Beanie", slot: "hat", model: "beanie", rarity: "common", price: 120, defense: 5, color: "#d90429" },
  { id: "c_hoodie", name: "Night Hoodie", slot: "top", model: "top", style: "hoodie", pattern: "plain", rarity: "common", price: 420, defense: 7, color: "#1f1f1f" },
  { id: "c_skull_tee", name: "Skull & Bones Tee", slot: "top", model: "top", style: "tee", pattern: "plain", graphic: "skull", rarity: "common", price: 220, defense: 6, color: "#111111" },
  { id: "c_flower_shirt", name: "Holiday Flower Shirt", slot: "top", model: "top", style: "open_shirt", pattern: "flowers", graphic: "skull", rarity: "rare", price: 650, defense: 12, color: "#1f6f8b" },
  { id: "c_kente_shirt", name: "Kente Print Shirt", slot: "top", model: "top", style: "open_shirt", pattern: "kente", rarity: "rare", price: 1200, defense: 14, color: "#e0a800" },
  { id: "c_smock", name: "Northern Smock", slot: "top", model: "top", style: "tee", pattern: "stripes", rarity: "rare", price: 1400, defense: 16, color: "#1e3a8a" },
  { id: "c_leather", name: "Red Leather Jacket", slot: "top", model: "top", style: "jacket", pattern: "plain", rarity: "legendary", price: 4500, defense: 30, color: "#9f1239" },
  { id: "c_tracksuit", name: "Black Stars Tracksuit", slot: "top", model: "top", style: "tee", pattern: "stripes", rarity: "rare", price: 1100, stat: "wheels", mod: 1, defense: 18, color: "#b91c1c" },
  { id: "c_undervest", name: "Ballistic Under-vest", slot: "top", model: "top", style: "tee", pattern: "plain", rarity: "rare", price: 7500, stat: "muscle", mod: 1, defense: 28, color: "#3f3f46" },
  { id: "c_ghost", name: "Ghost Hoodie", slot: "top", model: "top", style: "hoodie", pattern: "camo", rarity: "legendary", price: 6500, stat: "stealth", mod: 2, defense: 34, color: "#0f172a" },
  { id: "c_suit", name: "Big Man Suit", slot: "top", model: "top", style: "jacket", pattern: "plain", rarity: "legendary", price: 8500, stat: "brains", mod: 2, defense: 38, color: "#111827" },
  { id: "c_joggers", name: "Grey Joggers", slot: "bottom", model: "bottom", style: "pants", rarity: "common", price: 320, defense: 7, color: "#57534e" },
  { id: "c_tactical", name: "Tactical Pants", slot: "bottom", model: "bottom", style: "pants", rarity: "rare", price: 1800, stat: "stealth", mod: 1, defense: 18, color: "#27272a" },
  { id: "c_runners", name: "Getaway Runners", slot: "shoes", model: "shoes", rarity: "rare", price: 1600, stat: "wheels", mod: 1, defense: 15, color: "#16a34a" },
  { id: "c_loafers", name: "Gold Loafers", slot: "shoes", model: "shoes", rarity: "legendary", price: 3800, stat: "brains", mod: 1, defense: 22, color: "#d4af37" },
  { id: "c_bucket", name: "Bucket Hat", slot: "hat", model: "cap", rarity: "common", price: 160, defense: 5, color: "#4d5d2a" },
  { id: "c_durag", name: "Silk Durag", slot: "hat", model: "beanie", rarity: "rare", price: 250, stat: "stealth", mod: 1, defense: 9, color: "#6b21a8" },
  { id: "c_jeans", name: "Dark Jeans", slot: "bottom", model: "bottom", style: "pants", rarity: "common", price: 350, defense: 5, color: "#1e293b" },
  { id: "c_cargo", name: "Olive Cargo Shorts", slot: "bottom", model: "bottom", style: "cargo_shorts", rarity: "common", price: 300, defense: 6, color: "#3a4a3f" },
  { id: "c_camo_shorts", name: "Camo Shorts", slot: "bottom", model: "bottom", style: "shorts", pattern: "camo", rarity: "rare", price: 450, defense: 10, color: "#4d5d2a" },
  { id: "c_kente_pants", name: "Kente Trousers", slot: "bottom", model: "bottom", style: "pants", pattern: "kente", rarity: "legendary", price: 3200, defense: 24, color: "#00a86b" },
  { id: "c_slides", name: "Chale Wote Slides", slot: "shoes", model: "shoes", rarity: "common", price: 90, defense: 3, color: "#f3f4f6" },
  { id: "c_sneakers", name: "Gold Sneakers", slot: "shoes", model: "shoes", rarity: "rare", price: 1200, defense: 11, color: "#ffd700" },
  { id: "c_boots", name: "Combat Boots", slot: "shoes", model: "shoes", rarity: "common", price: 650, defense: 8, color: "#3f2a14" },
];
export const TIER2_CATEGORIES: Record<string, Tier2Category> = {
  shadow_silk: {
    id: "shadow_silk",
    name: "Shadow Silk",
    trait_name: "Chameleon Veil",
    desc: "-20% heat generation from all actions",
    effect: "heat_reduce",
    bonus: 0.20,
    stat_bonus: { stat: "stealth", mod: 2 },
    color: "#6366f1",
  },
  diamond_weave: {
    id: "diamond_weave",
    name: "Diamond Weave",
    trait_name: "Ballistic Deflection",
    desc: "+25 Compound & Boss raid defense",
    effect: "raid_defense",
    bonus: 25,
    stat_bonus: { stat: "muscle", mod: 2 },
    color: "#38bdf8",
  },
  viper_leather: {
    id: "viper_leather",
    name: "Viper Leather",
    trait_name: "Venomous Retaliation",
    desc: "+15 weapon attack power in skirmishes",
    effect: "attack_power",
    bonus: 15,
    stat_bonus: { stat: "muscle", mod: 2 },
    color: "#22c55e",
  },
  diplomatic_seal: {
    id: "diplomatic_seal",
    name: "Diplomatic Seal",
    trait_name: "Consular Immunity",
    desc: "Rival grudges decay 30% faster; heat cools 2x faster",
    effect: "grudge_decay",
    bonus: 0.30,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#eab308",
  },
  gold_standard: {
    id: "gold_standard",
    name: "Gold Standard",
    trait_name: "Midas Touch",
    desc: "15% chance to double clean payout upon laundering collection",
    effect: "double_clean",
    bonus: 0.15,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#ffd700",
  },
  bloodstone_obsidian: {
    id: "bloodstone_obsidian",
    name: "Bloodstone Obsidian",
    trait_name: "Intimidation Glare",
    desc: "+30% dirty cash seized when hitting rivals",
    effect: "rival_loot",
    bonus: 0.30,
    stat_bonus: { stat: "muscle", mod: 2 },
    color: "#ef4444",
  },
  phantom_stitch: {
    id: "phantom_stitch",
    name: "Phantom Stitch",
    trait_name: "Silent Footsteps",
    desc: "Heists generate 40% less police heat",
    effect: "heist_heat",
    bonus: 0.40,
    stat_bonus: { stat: "stealth", mod: 2 },
    color: "#a855f7",
  },
  bulletproof_twill: {
    id: "bulletproof_twill",
    name: "Bulletproof Aramid-Twill",
    trait_name: "Iron Body",
    desc: "Reduces dirty cash loss during failed raids by 50%",
    effect: "loss_protect",
    bonus: 0.50,
    stat_bonus: { stat: "muscle", mod: 2 },
    color: "#64748b",
  },
  chameleon_fiber: {
    id: "chameleon_fiber",
    name: "Chameleon Fiber",
    trait_name: "Ghost Cloak",
    desc: "25% chance to completely negate heat gain on crimes",
    effect: "negate_heat",
    bonus: 0.25,
    stat_bonus: { stat: "stealth", mod: 2 },
    color: "#14b8a6",
  },
  solar_infused: {
    id: "solar_infused",
    name: "Solar Infused",
    trait_name: "Overclocked Drive",
    desc: "Grow farm plots mature 30% faster",
    effect: "farm_speed",
    bonus: 0.30,
    stat_bonus: { stat: "wheels", mod: 2 },
    color: "#f59e0b",
  },
  high_roller_velvet: {
    id: "high_roller_velvet",
    name: "High Roller Velvet",
    trait_name: "VIP Lounge Pass",
    desc: "+35% Front laundering capacity limit",
    effect: "front_cap",
    bonus: 0.35,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#ec4899",
  },
  ceremonial_royal_gold: {
    id: "ceremonial_royal_gold",
    name: "Ceremonial Royal Gold",
    trait_name: "Ancestral Authority",
    desc: "+35 Raid Defence & +15% respect multiplier",
    effect: "royal_defense",
    bonus: 35,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#d97706",
  },
  ghost_frequency: {
    id: "ghost_frequency",
    name: "Ghost Frequency",
    trait_name: "Scanner Jammer",
    desc: "Reveals rival ambushes & raid countdowns 45s earlier",
    effect: "raid_warning",
    bonus: 45,
    stat_bonus: { stat: "stealth", mod: 2 },
    color: "#8b5cf6",
  },
  smugglers_lining: {
    id: "smugglers_lining",
    name: "Smuggler's Lining",
    trait_name: "Hidden Pocket",
    desc: "Safeguards an extra GH₵10,000 dirty cash from raids",
    effect: "vault_boost",
    bonus: 10000,
    stat_bonus: { stat: "stealth", mod: 2 },
    color: "#059669",
  },
  titanium_rivet: {
    id: "titanium_rivet",
    name: "Titanium Rivet",
    trait_name: "Unbreakable Frame",
    desc: "Compound walls provide +30 additional fortification",
    effect: "wall_boost",
    bonus: 30,
    stat_bonus: { stat: "muscle", mod: 2 },
    color: "#78716c",
  },
  guerilla_camo: {
    id: "guerilla_camo",
    name: "Guerilla Camo",
    trait_name: "Bush Ambush",
    desc: "Heist execution speed +20% faster",
    effect: "heist_speed",
    bonus: 0.20,
    stat_bonus: { stat: "wheels", mod: 2 },
    color: "#84cc16",
  },
  oud_al_malik: {
    id: "oud_al_malik",
    name: "Oud Al-Malik",
    trait_name: "Executive Charisma",
    desc: "Reduces front laundering transaction fees by 4%",
    effect: "fee_reduce",
    bonus: 0.04,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#b45309",
  },
  adinkra_blessing: {
    id: "adinkra_blessing",
    name: "Adinkra Blessing",
    trait_name: "Gye Nyame Ward",
    desc: "+15 Morale and +10% EXP to all crew in roster",
    effect: "crew_morale_exp",
    bonus: 15,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#f97316",
  },
  cybernetic_thread: {
    id: "cybernetic_thread",
    name: "Cybernetic Thread",
    trait_name: "Mainframe Tap",
    desc: "+12% flat bonus to heist success rate",
    effect: "heist_success",
    bonus: 0.12,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#06b6d4",
  },
  predator_wool: {
    id: "predator_wool",
    name: "Predator Wool",
    trait_name: "Apex Dominance",
    desc: "+18 Raid Defence and +12 Raid Attack",
    effect: "predator_combat",
    bonus: 18,
    stat_bonus: { stat: "muscle", mod: 2 },
    color: "#dc2626",
  },
  subterranean_vaulted: {
    id: "subterranean_vaulted",
    name: "Subterranean Vaulted",
    trait_name: "Deep Bunker",
    desc: "Protects +GH₵25,000 dirty cash from all compound raids",
    effect: "vault_boost",
    bonus: 25000,
    stat_bonus: { stat: "muscle", mod: 2 },
    color: "#475569",
  },
  mob_boss_pinstripe: {
    id: "mob_boss_pinstripe",
    name: "Mob Boss Pinstripe",
    trait_name: "Syndicate Chairman",
    desc: "+15% income to all Accra street hustles",
    effect: "hustle_income",
    bonus: 0.15,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#312e81",
  },
  night_hawk_carbon: {
    id: "night_hawk_carbon",
    name: "Night Hawk Carbon",
    trait_name: "Getaway Boost",
    desc: "Okada and Trotro transport runs cycle 25% faster",
    effect: "transport_speed",
    bonus: 0.25,
    stat_bonus: { stat: "wheels", mod: 2 },
    color: "#18181b",
  },
  bailout_seal: {
    id: "bailout_seal",
    name: "Bailout Seal",
    trait_name: "Fast-Track Release",
    desc: "Police arrest lockup time halved from 2 hours to 1 hour",
    effect: "arrest_half",
    bonus: 0.50,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#0284c7",
  },
  sovereign_kente: {
    id: "sovereign_kente",
    name: "Sovereign Kente",
    trait_name: "Kingpin Majesty",
    desc: "+25% XP gained by Boss across all game actions",
    effect: "boss_xp",
    bonus: 0.25,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#ca8a04",
  },
  iron_bastion: {
    id: "iron_bastion",
    name: "Iron Bastion",
    trait_name: "Impenetrable Citadel",
    desc: "Prevents opportunistic police raids when heat is above 75",
    effect: "prevent_police_raid",
    bonus: 1,
    stat_bonus: { stat: "muscle", mod: 2 },
    color: "#52525b",
  },
  cashflow_magnet: {
    id: "cashflow_magnet",
    name: "Cashflow Magnet",
    trait_name: "Grease the Palms",
    desc: "Laundering batches process 25% faster",
    effect: "launder_speed",
    bonus: 0.25,
    stat_bonus: { stat: "wheels", mod: 2 },
    color: "#10b981",
  },
  silent_step_rubber: {
    id: "silent_step_rubber",
    name: "Silent Step Rubber",
    trait_name: "Shadow Tread",
    desc: "+3 Stealth to all crew members assigned to heists",
    effect: "crew_stealth",
    bonus: 3,
    stat_bonus: { stat: "stealth", mod: 2 },
    color: "#334155",
  },
  executive_crest: {
    id: "executive_crest",
    name: "Executive Crest",
    trait_name: "Boardroom Clout",
    desc: "Reduces bribe costs by 50% and shop restock costs by 50%",
    effect: "bribe_discount",
    bonus: 0.50,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#0d9488",
  },
  street_legend_crest: {
    id: "street_legend_crest",
    name: "Street Legend Crest",
    trait_name: "Zongo Vanguard",
    desc: "+2 to ALL base stats (Muscle, Brains, Wheels, Stealth)",
    effect: "all_stats",
    bonus: 2,
    stat_bonus: { stat: "muscle", mod: 2 },
    color: "#e11d48",
  },
  anansi_trickster: {
    id: "anansi_trickster",
    name: "Anansi Trickster",
    trait_name: "Trickster Gambit",
    desc: "30% chance a failed heist triggers clean escape without heat",
    effect: "escape_heist",
    bonus: 0.30,
    stat_bonus: { stat: "stealth", mod: 2 },
    color: "#c026d3",
  },
  kejetia_broker: {
    id: "kejetia_broker",
    name: "Kejetia Broker",
    trait_name: "Market Arbitrage",
    desc: "Gear sold to boutique pays 40% more clean cedis",
    effect: "sell_bonus",
    bonus: 0.40,
    stat_bonus: { stat: "brains", mod: 2 },
    color: "#16a34a",
  },
  golden_stool_touch: {
    id: "golden_stool_touch",
    name: "Golden Stool Touch",
    trait_name: "Supreme Sovereign",
    desc: "+50 Raid Defence, +20% Hustle Income & crew morale locked at 100",
    effect: "supreme_sovereign",
    bonus: 50,
    stat_bonus: { stat: "muscle", mod: 2 },
    color: "#eab308",
  },
};
export const TIER2_LIST = Object.values(TIER2_CATEGORIES);
export const GUN_SHOP_SUBCATEGORIES: GunShopSubcategory[] = [
  { id: "all", name: "All Arsenals", icon: "Crosshair", desc: "Complete syndicate armory: melee, sidearms & heavy firepower" },
  { id: "melee", name: "Melee", icon: "Sword", desc: "Cutlasses, iron chains, cleavers and machetes" },
  { id: "secondary", name: "Secondary", icon: "Target", desc: "Concealed 9mm pistols, revolvers, tasers and desert hawks" },
  { id: "primary", name: "Primary", icon: "Crosshair", desc: "Pump shotguns, compact SMGs, hunting rifles & heavy LMGs" },
];
export const BOUTIQUE_SUBCATEGORIES: BoutiqueSubcategory[] = [
  { id: "all", name: "All Wares", icon: "Sparkles", desc: "Complete haute couture and syndicate luxury collection" },
  { id: "hat", name: "Hat", icon: "HardHat", desc: "Crown snapbacks, silk wave durags & gold aviators" },
  { id: "top", name: "Top", icon: "Shirt", desc: "Bespoke suits, agbadas, tuxedos, luxury hoodies and graphic tees" },
  { id: "bottom", name: "Bottom", icon: "Layers", desc: "Kente trousers, tactical pants, joggers and cargo shorts" },
  { id: "shoes", name: "Shoes", icon: "Footprints", desc: "Handcrafted loafers, tactical boots & slides" },
];
const SUB_CONFIGS = [
  { sub: "hat", slot: "hat", model: "cap", style: "cap", stat: "brains" },
  { sub: "top", slot: "top", model: "top", style: "jacket", stat: "brains" },
  { sub: "top", slot: "top", model: "top", style: "hoodie", stat: "stealth" },
  { sub: "bottom", slot: "bottom", model: "pants", style: "pants", stat: "stealth" },
  { sub: "shoes", slot: "shoes", model: "shoes", style: "shoes", stat: "wheels" },
  { sub: "top", slot: "top", model: "top", style: "open_shirt", stat: "muscle" },
  { sub: "top", slot: "top", model: "top", style: "tee", stat: "muscle" },
];
const ADJECTIVES = ["Sovereign", "Royal", "Midnight", "Gold-Threaded", "Executive", "Syndicate", "Platinum", "Diamond", "Voodoo", "Accra", "Ashanti", "Elite", "Legendary", "Custom", "Bespoke", "Shadow"];
const NOUNS = ["Agbada", "Kaftan", "Tuxedo", "Blazer", "Hoodie", "Tracksuit", "Cargo", "Choker", "Chrono", "Pendant", "Loafers", "Boots", "Aviators", "Durag", "Kufi", "Vest", "Trench", "Smock", "Briefcase", "Flacon", "Collar", "Signet", "Cufflinks", "Scarf", "Belt", "Holster", "Glove", "Mask"];
const COLORS = ["#d4af37", "#1e3a8a", "#000000", "#831843", "#0f172a", "#18181b", "#b91c1c", "#3f4a3c", "#27272a", "#09090b", "#ffd700", "#fbbf24", "#d97706", "#78350f", "#a16207", "#e2e8f0"];
const RARITIES = ["common", "rare", "legendary"];
export const BOUTIQUE_CATALOG: BoutiqueCatalogItem[] = Array.from({ length: 128 }, (_, i) => {
  const subCfg = SUB_CONFIGS[i % SUB_CONFIGS.length];
  const adj = ADJECTIVES[Math.floor(i / SUB_CONFIGS.length) % ADJECTIVES.length];
  const noun = NOUNS[i % NOUNS.length];
  const color = COLORS[i % COLORS.length];
  const rarity = RARITIES[i % RARITIES.length];
  const tier = (i % 8) + 1;
  const tierBase = [0, 220, 450, 900, 1800, 3200, 5800, 9500, 16000][tier] || 500;
  const rarityMult = rarity === "legendary" ? 1.8 : rarity === "rare" ? 1.3 : 1.0;
  const price = Math.round(tierBase * rarityMult * (0.9 + (i % 5) * 0.08));
  const mod = (i % 4) + 1;
  const tier2_chance = 0.5 + (i % 5) * 0.1;
  const brand = ADJECTIVES[i % ADJECTIVES.length];
  const effects = { [subCfg.stat]: Math.max(1, Math.round(tier * 1.5)) };
  const slotDefScale = subCfg.slot === "top" ? 5 : subCfg.slot === "bottom" ? 4 : 3;
  const rarityDefBonus = rarity === "legendary" ? 12 : rarity === "rare" ? 6 : 2;
  const defense = slotDefScale * tier + rarityDefBonus;
  return {
    id: `b_item_${i + 1}`,
    name: `${adj} ${noun} Mk.${i + 1}`,
    brand,
    tier,
    effects,
    subcategory: subCfg.sub as any,
    slot: subCfg.slot as any,
    model: subCfg.model,
    style: subCfg.style,
    pattern: i % 2 === 0 ? "plain" : "kente",
    rarity: rarity as any,
    price,
    desc: `Exclusive handcrafted ${brand.toLowerCase()} ${noun.toLowerCase()} commission #${i + 1} tailored for Accra underworld elites.`,
    color,
    stat: subCfg.stat,
    mod,
    defense,
    tier2_chance,
  };
});
export const ELITE_BOUNTY_WEAPONS: GearItem[] = [
  {
    id: "w_elite_obsidian_ak",
    name: "Obsidian Crown AK",
    slot: "primary",
    model: "rifle",
    rarity: "legendary",
    price: 0,
    stat: "muscle",
    mod: 4,
    power: 44,
    unlock: 1,
    color: "#f59e0b",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_crimson_viper",
    name: "Crimson Viper SMG",
    slot: "primary",
    model: "rifle",
    rarity: "legendary",
    price: 0,
    stat: "stealth",
    mod: 4,
    power: 42,
    unlock: 1,
    color: "#ef4444",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_emerald_breacher",
    name: "Emerald Jade Breacher",
    slot: "primary",
    model: "shotgun",
    rarity: "legendary",
    price: 0,
    stat: "muscle",
    mod: 4,
    power: 45,
    unlock: 1,
    color: "#10b981",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_phantom_revolver",
    name: "Phantom Ivory .44",
    slot: "secondary",
    model: "pistol",
    rarity: "legendary",
    price: 0,
    stat: "brains",
    mod: 4,
    power: 30,
    unlock: 1,
    color: "#38bdf8",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_gilded_mac",
    name: "Sovereign Gold Sidearm",
    slot: "secondary",
    model: "pistol",
    rarity: "legendary",
    price: 0,
    stat: "wheels",
    mod: 4,
    power: 32,
    unlock: 1,
    color: "#facc15",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_kente_cutlass",
    name: "Royal Kente Cutlass",
    slot: "melee",
    model: "blade",
    rarity: "legendary",
    price: 0,
    stat: "muscle",
    mod: 4,
    power: 34,
    unlock: 1,
    color: "#a855f7",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_ghostfang_dagger",
    name: "Zongo Ghostfang Dagger",
    slot: "melee",
    model: "blade",
    rarity: "legendary",
    price: 0,
    stat: "stealth",
    mod: 4,
    power: 36,
    unlock: 1,
    color: "#06b6d4",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_venom_pistol",
    name: "Venom Cobra .45",
    slot: "secondary",
    model: "pistol",
    rarity: "legendary",
    price: 0,
    stat: "wheels",
    mod: 4,
    power: 32,
    unlock: 1,
    color: "#84cc16",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_gallows_shotgun",
    name: "Gallows Street Sweeper",
    slot: "primary",
    model: "shotgun",
    rarity: "legendary",
    price: 0,
    stat: "muscle",
    mod: 4,
    power: 43,
    unlock: 1,
    color: "#f97316",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_shadowhawk_rifle",
    name: "Shadowhawk Marksman",
    slot: "primary",
    model: "rifle",
    rarity: "legendary",
    price: 0,
    stat: "brains",
    mod: 4,
    power: 44,
    unlock: 1,
    color: "#eab308",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_velvet_smg",
    name: "Black Velvet Micro-SMG",
    slot: "primary",
    model: "rifle",
    rarity: "legendary",
    price: 0,
    stat: "stealth",
    mod: 4,
    power: 45,
    unlock: 1,
    color: "#a855f7",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_nightshade_revolver",
    name: "Nightshade Enigma Magnum",
    slot: "secondary",
    model: "pistol",
    rarity: "legendary",
    price: 0,
    stat: "brains",
    mod: 4,
    power: 35,
    unlock: 1,
    color: "#ec4899",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_scarface_cleaver",
    name: "Jamestown Warlord Cleaver",
    slot: "melee",
    model: "blade",
    rarity: "legendary",
    price: 0,
    stat: "muscle",
    mod: 5,
    power: 38,
    unlock: 1,
    color: "#ef4444",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_deathstrike_carbine",
    name: "Deathstrike Spec-Ops Carbine",
    slot: "primary",
    model: "rifle",
    rarity: "legendary",
    price: 0,
    stat: "muscle",
    mod: 5,
    power: 48,
    unlock: 1,
    color: "#f43f5e",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_python_derringer",
    name: "Golden Python Derringer",
    slot: "secondary",
    model: "pistol",
    rarity: "legendary",
    price: 0,
    stat: "wheels",
    mod: 5,
    power: 38,
    unlock: 1,
    color: "#f59e0b",
    tier: 8,
    brand: "Archrival Trophy",
  },
  {
    id: "w_elite_razor_baton",
    name: "Circle Razor Stun Baton",
    slot: "melee",
    model: "blade",
    rarity: "legendary",
    price: 0,
    stat: "stealth",
    mod: 4,
    power: 36,
    unlock: 1,
    color: "#3b82f6",
    tier: 8,
    brand: "Archrival Trophy",
  },
];
export const ALL_GEAR_ITEMS: GearItem[] = [
  ...GEAR,
  ...ELITE_BOUNTY_WEAPONS,
  ...BOUTIQUE_CATALOG.map((b) => ({
    id: b.id,
    name: b.name,
    slot: b.slot,
    model: b.model,
    rarity: b.rarity,
    price: b.price,
    color: b.color,
    style: b.style,
    pattern: b.pattern,
    graphic: b.graphic,
    stat: b.stat,
    mod: b.mod,
    power: b.power,
    defense: b.defense,
    unlock: b.unlock || 1,
    subcategory: b.subcategory,
    tier: b.tier,
    brand: b.brand,
    effects: b.effects,
    desc: b.desc,
  })),
];
export const WEAPON_SLOTS = ["primary", "secondary", "melee"] as const;
export const CLOTHING_SLOTS = ["hat", "top", "bottom", "shoes"] as const;
export const GEAR_MAP = Object.fromEntries(ALL_GEAR_ITEMS.map((g) => [g.id, g]));
export const STRAINS: FarmStrain[] = [
  { id: "wee", name: "Kumasi Wee", desc: "Classic street green. Quick and cheap.", unlock: 1, seed: 40, grow: 300, yield: [6, 10], price: 25, heat: 1, color: "#4ade80", category: "contraband" },
  { id: "kush", name: "Osu Kush", desc: "Premium buds the Osu Strip pays for.", unlock: 1, seed: 250, grow: 600, yield: [5, 9], price: 180, heat: 2, color: "#a3e635", category: "contraband" },
  { id: "miraa", name: "Zongo Miraa", desc: "Chewing leaves for the night-shift crowd.", unlock: 1, seed: 900, grow: 900, yield: [5, 8], price: 520, heat: 3, color: "#65a30d", category: "contraband" },
  { id: "shrooms", name: "Forest Shrooms", desc: "Magic caps from the Ashanti bush.", unlock: 1, seed: 2500, grow: 1200, yield: [4, 8], price: 1500, heat: 3, color: "#f59e0b", category: "contraband" },
  { id: "lotus", name: "Blue Lotus", desc: "Rare flowers the Hills Estate parties want.", unlock: 1, seed: 6000, grow: 1800, yield: [4, 7], price: 3400, heat: 4, color: "#60a5fa", category: "contraband" },
  { id: "poppy", name: "Red Poppy", desc: "Big money, big attention.", unlock: 1, seed: 15000, grow: 2700, yield: [3, 6], price: 9500, heat: 6, color: "#ef4444", category: "contraband" },
  { id: "coca", name: "Hills Coca Leaf", desc: "Top shelf. The cartel connect only buys the best.", unlock: 1, seed: 40000, grow: 3600, yield: [3, 6], price: 26000, heat: 8, color: "#16a34a", category: "contraband" },
  { id: "herb_ginger", name: "Akwapim Ginger", desc: "Fiery healing root for Jollof recovery tonics. Zero police heat.", unlock: 1, seed: 350, grow: 180, yield: [6, 10], price: 35, heat: 0, color: "#f59e0b", category: "herb", herbTier: "standard", seedCurrency: "clean" },
  { id: "herb_moringa", name: "Accra Moringa", desc: "Restorative green leaves brewed into crew recovery tonics. Zero police heat.", unlock: 1, seed: 650, grow: 300, yield: [6, 10], price: 70, heat: 0, color: "#14b8a6", category: "herb", herbTier: "standard", seedCurrency: "clean" },
  { id: "herb_hibiscus", name: "Zongo Sobolo Petal", desc: "Crimson hibiscus calyces for Spiced Sobolo Trauma Elixirs. Zero police heat.", unlock: 1, seed: 1400, grow: 480, yield: [5, 8], price: 220, heat: 0, color: "#e11d48", category: "herb", herbTier: "premium", seedCurrency: "clean" },
  { id: "herb_prekese", name: "Ashanti Prekese Pod", desc: "Aromatic healing pods for instant trauma elixirs. Zero police heat.", unlock: 1, seed: 2200, grow: 660, yield: [5, 9], price: 580, heat: 0, color: "#a855f7", category: "herb", herbTier: "premium", seedCurrency: "clean" },
];
export const STRAIN_MAP = Object.fromEntries(STRAINS.map((s) => [s.id, s]));
export const FARM = {
  plot_cost: 3500,
  plot_growth: 1.9,
  max_plots: 24,
  upgrades: {
    lights: { name: "Grow Lights", desc: "-10% grow time per level", cost: 30000, max: 3 },
    irrigation: { name: "Drip Irrigation", desc: "+15% harvest per level", cost: 45000, max: 3 },
    greenhouse: { name: "Hidden Greenhouse", desc: "-20% heat when you sell, per level", cost: 55000, max: 3 },
  },
};
export const DEFAULT_AVATAR = {
  gender: "male",
  skin: "#5a3825",
  hair: "fade",
  hair_color: "#111111",
  build: "regular",
  height: "average",
  face: "oval",
  nose: "broad",
  brows: "thick",
  ears: "normal",
  marks: "none",
  glasses: "none",
  beard: "none",
};
export const AVATAR_OPTIONS = {
  gender: ["male", "female"],
  skin: ["#3b2219", "#5a3825", "#7a4b2f", "#9a6440", "#c18a5e"],
  hair: ["bald", "fade", "spiky", "afro", "dreads", "braids", "cornrows", "long", "ponytail"],
  hair_color: ["#111111", "#2b1a10", "#5a3a1a", "#d4af37", "#b22222"],
  build: ["skinny", "slim", "regular", "muscular", "brute", "heavy", "belly", "chubby", "curvy"],
  height: ["tiny", "short", "average", "tall", "towering"],
  face: ["oval", "long", "round", "square", "heavy_jaw", "narrow"],
  nose: ["button", "broad", "hook", "big", "pointy"],
  brows: ["thin", "thick", "bushy", "unibrow"],
  ears: ["small", "normal", "big"],
  marks: ["none", "scar", "mole", "wrinkles", "freckles", "warpaint"],
  glasses: ["none", "square", "round", "shades"],
  beard: ["none", "stubble", "goatee", "moustache", "full"],
};
export const CONTRACT_TYPES = [
  { type: "collect", label: "Collect GH₵{t} dirty cash" },
  { type: "launder", label: "Finish {t} laundering batches" },
  { type: "heist", label: "Complete {t} heist" },
  { type: "tap", label: "Tap the hustle {t} times" },
  { type: "hit", label: "Hit a rival syndicate {t} time" },
  { type: "upgrade", label: "Buy {t} hustle or front upgrades" },
];
export const PRODUCTS = {
  street_pass: { name: "Street Pass (Season)", price: 25, desc: "Unlocks the paid reward track this season" },
  timeskip_pack: { name: "Time Skip x3", price: 5, desc: "Each skip pushes laundering and heists 1 hour ahead" },
  lawyer: { name: "Lawyer Shield", price: 8, desc: "Drops Heat 20 and blocks raids 4h. Max 2 per week" },
  build_slot: { name: "Extra Build Slot", price: 15, desc: "+1 laundering batch at the same time (max 3)" },
  car_v8: { name: "Gold-Trim V8 (cosmetic)", price: 12, desc: "Looks only, no stats" },
  drip_gold: { name: "Gold Chain Drip (cosmetic)", price: 10, desc: "Looks only, no stats" },
  decor_stool: { name: "Golden Stool Replica (cosmetic)", price: 10, desc: "Looks only, no stats" },
  drip_crate: { name: "Drip Crate (cosmetic)", price: 6, desc: "One random cosmetic. Exact odds shown", odds: { common: 0.6, rare: 0.3, legendary: 0.1 } },
};
export const PASS_TIERS = 30;
export const PASS_XP_PER_TIER = 100;
export const SELL_RATE = 0.5;
export const WEAPON_MAX_LVL = 99;
export const CREW_STAT_MAX = 99;
export interface CraftableWeapon {
  id: string;
  name: string;
  desc: string;
  dur: number;
  cost: number;
  power: number;
  stat: string;
  mod: number;
  slot: "primary" | "secondary" | "melee";
  rarity: "common" | "rare" | "legendary";
  color: string;
}
export const CRAFTABLE_WEAPONS: CraftableWeapon[] = [
  { id: "cw_machete", name: "Jagged Machete", desc: "Serrated blade treated for maximum intimidation.", dur: 600, cost: 8000, power: 12, stat: "muscle", mod: 2, slot: "melee", rarity: "common", color: "#6b7280" },
  { id: "cw_sidearm", name: "Modified Sidearm", desc: "Reliable street sidearm with extended magazine.", dur: 900, cost: 15000, power: 18, stat: "stealth", mod: 2, slot: "secondary", rarity: "common", color: "#4b5563" },
  { id: "cw_shotgun", name: "Sawn-off Master", desc: "Highly portable, devastating close-range shotgun.", dur: 1500, cost: 42000, power: 28, stat: "muscle", mod: 3, slot: "primary", rarity: "rare", color: "#2563eb" },
  { id: "cw_rifle", name: "Custom Assault Rifle", desc: "Hand-assembled assault rifle with reinforced barrel.", dur: 2400, cost: 85000, power: 38, stat: "muscle", mod: 4, slot: "primary", rarity: "rare", color: "#16a34a" },
  { id: "cw_sniper", name: "Bush Sniper", desc: "Long-range precision rifle for quiet eliminations.", dur: 3600, cost: 150000, power: 52, stat: "brains", mod: 5, slot: "primary", rarity: "legendary", color: "#ea580c" },
];
export const WORKSHOP = {
  bench_cost: 12000,
  bench_growth: 2.1,
  max_benches: 6,
  upgrades: {tools: { name: "Precision Tools", desc: "-10% crafting time per level", cost: 60000, max: 3 }, foundry: { name: "Industrial Foundry", desc: "+5% weapon power per level", cost: 80000, max: 3 },}
};
export interface RobberyTarget {
  id: string;
  name: string;
  type: string;
  cost: number;
  reward: number;
  heat: number;
  duration: number;
  minCrew: number;
  tier: number;
  minPower: number;
  minDefense: number;
  desc: string;
}
export const ROBBERIES: RobberyTarget[] = [
  { id: "corner_store", name: "Tutuka Convenience Store", type: "Retail", cost: 1500, reward: 12000, heat: 12, duration: 300, minCrew: 0, tier: 1, minPower: 50, minDefense: 0, desc: "A soft target with night-shift cash register. Quick grab." },
  { id: "circle_electronics", name: "Anyinam Electronics Depot", type: "Wholesale", cost: 4500, reward: 28000, heat: 22, duration: 600, minCrew: 0, tier: 2, minPower: 150, minDefense: 30, desc: "A bustling depot loaded with high-value phone stock and cash safes." },
  { id: "jewelry_store", name: "Gausu Luxury Gold Vault", type: "High-End", cost: 10000, reward: 65000, heat: 35, duration: 1200, minCrew: 0, tier: 3, minPower: 350, minDefense: 80, desc: "High-security gold boutique on the Gausu strip. Requires cutting torches and brute force." },
  { id: "bonded_warehouse", name: "Boete Rail Bonded Warehouse", type: "Logistics", cost: 22000, reward: 150000, heat: 55, duration: 2400, minCrew: 0, tier: 4, minPower: 750, minDefense: 180, desc: "Armed compound holding mining machinery and foreign currency crates." },
  { id: "bank_branch", name: "Adansi Commercial Bank - Ring Road", type: "Financial", cost: 45000, reward: 350000, heat: 85, duration: 3600, minCrew: 0, tier: 5, minPower: 1500, minDefense: 350, desc: "A heavily guarded branch vault. Requires stealth bypass or heavy firepower." },
  { id: "casino_vault", name: "Grand Royale Casino Vault", type: "Enterprise", cost: 95000, reward: 850000, heat: 130, duration: 7200, minCrew: 0, tier: 6, minPower: 3000, minDefense: 700, desc: "The crown jewel heist. Massive cash reserves and armed private security." },
  { id: "bullion_depot", name: "Obuasi Airfield Bullion Depository", type: "Sovereign", cost: 180000, reward: 1800000, heat: 200, duration: 10800, minCrew: 0, tier: 7, minPower: 5500, minDefense: 1300, desc: "Air cargo gold transit vault guarded by elite armed units and biometric locks." },
  { id: "central_bank", name: "Adansi Gold Reserve Bank - Obuasi Central", type: "State", cost: 350000, reward: 4000000, heat: 300, duration: 14400, minCrew: 0, tier: 8, minPower: 9500, minDefense: 2400, desc: "The ultimate score. Heavy military-grade security and state-of-the-art surveillance." },
];
export const ROBBERY_MAP = Object.fromEntries(ROBBERIES.map((r) => [r.id, r]));
export interface TraffickingRoute {
  id: string;
  name: string;
  district: string;
  strainReq: string;
  amountReq: number;
  duration: number;
  payout: number;
  heat: number;
  desc: string;
}
export const TRAFFICKING_ROUTES: TraffickingRoute[] = [
  { id: "osu_clubs", name: "Gausu Nightclub Distribution", district: "osu", strainReq: "wee", amountReq: 5, duration: 600, payout: 22000, heat: 10, desc: "Supply weekend partygoers and lounge VIPs across the Gausu Strip." },
  { id: "makola_hub", name: "Obuasi Central Market Bulk Transit", district: "central", strainReq: "kush", amountReq: 12, duration: 1800, payout: 75000, heat: 25, desc: "Smuggle wholesale product through bustling central market stalls." },
  { id: "tema_port", name: "Boete Rail Container Smuggling Ring", district: "dockside", strainReq: "shrooms", amountReq: 25, duration: 3600, payout: 210000, heat: 55, desc: "Bribe rail yard officers to dispatch freight containers down the corridor." },
  { id: "airport_run", name: "Sanso Airfield Private Courier", district: "airport", strainReq: "coca", amountReq: 50, duration: 7200, payout: 1850000, heat: 120, desc: "Top-tier export via private charter pilots from the Obuasi airstrip. Maximum risk, sovereign returns." },
];
export const TRAFFICKING_MAP = Object.fromEntries(TRAFFICKING_ROUTES.map((t) => [t.id, t]));
export interface GirlfriendProfile {
  id: string;
  name: string;
  title: string;
  desc: string;
  perkDesc: string;
  giftCost: number;
  dateCost: number;
  courtCost: number;
  perkType: string;
}
export const GIRLFRIENDS: GirlfriendProfile[] = [
  { id: "akosua", name: "Akosua", title: "The Bank Insider", desc: "Works at Adansi Commercial Bank. Knows every security blind spot.", perkDesc: "−20% Robbery prep costs & +15% robbery cash payouts.", giftCost: 5000, dateCost: 2500, courtCost: 2000, perkType: "robbery" },
  { id: "efua", name: "Efua", title: "Osu Fashion Icon", desc: "Trendsetter on the Osu strip with deep connections to high-end boutique dealers.", perkDesc: "−25% Luxury & boutique shop prices.", giftCost: 6000, dateCost: 3000, courtCost: 2500, perkType: "luxury" },
  { id: "abena", name: "Abena", title: "Police Dispatcher", desc: "Controls the Greater Accra emergency switchboard. Hears about raids before anyone else.", perkDesc: "−30% Heat accumulation rate & automatic raid warning.", giftCost: 8000, dateCost: 4000, courtCost: 3500, perkType: "heat" },
  { id: "yaa", name: "Yaa", title: "Cartel Heiress", desc: "Daughter of an international syndicate boss. Brings raw smuggling connections.", perkDesc: "+30% Drug trafficking payout speeds & bonuses.", giftCost: 12000, dateCost: 6000, courtCost: 5000, perkType: "trafficking" },
];
export const GIRLFRIEND_MAP = Object.fromEntries(GIRLFRIENDS.map((g) => [g.id, g]));
export interface MethProduct {
  id: string;
  tier: 1 | 2 | 3 | 4 | 5;
  name: string;
  shortName: string;
  desc: string;
  unlock: number;
  unlockLvl: number;
  cost: number;
  costDirty: number;
  ingredients: Record<string, number>;
  ingredientLabel: string;
  time: number;
  cookTime: number;
  yield: [number, number];
  yieldMin: number;
  yieldMax: number;
  price: number;
  sellPriceClean: number;
  heat: number;
  purity: number;
  color: string;
}
export const METHLAB_PRODUCTS: MethProduct[] = [
  {
    id: "pseudo",
    tier: 1,
    name: "Pseudo-Ephedrine",
    shortName: "Pseudo",
    desc: "Street-grade starter crystal cut with raw Kumasi Wee resin.",
    unlock: 1,
    unlockLvl: 1,
    cost: 500,
    costDirty: 500,
    ingredients: { wee: 3 },
    ingredientLabel: "3x Kumasi Wee",
    time: 480,
    cookTime: 480,
    yield: [5, 10],
    yieldMin: 5,
    yieldMax: 10,
    price: 1400,
    sellPriceClean: 1400,
    heat: 5,
    purity: 78,
    color: "#d1d5db",
  },
  {
    id: "kush_shake",
    tier: 1,
    name: "Kush-Cut Crank",
    shortName: "Kush Crank",
    desc: "Fast-burning terpene-washed crank distilled from Wee and Osu Kush.",
    unlock: 2,
    unlockLvl: 2,
    cost: 1400,
    costDirty: 1400,
    ingredients: { wee: 2, kush: 2 },
    ingredientLabel: "2x Wee · 2x Kush",
    time: 720,
    cookTime: 720,
    yield: [4, 9],
    yieldMin: 4,
    yieldMax: 9,
    price: 3800,
    sellPriceClean: 3800,
    heat: 8,
    purity: 83,
    color: "#4ade80",
  },
  {
    id: "blue_crystal",
    tier: 2,
    name: "Osu Blue Crystals",
    shortName: "Osu Blue",
    desc: "Potent nightlife shards crystallized with Osu Kush and Zongo Miraa alkaloids.",
    unlock: 3,
    unlockLvl: 3,
    cost: 3200,
    costDirty: 3200,
    ingredients: { kush: 3, miraa: 2 },
    ingredientLabel: "3x Kush · 2x Miraa",
    time: 900,
    cookTime: 900,
    yield: [4, 8],
    yieldMin: 4,
    yieldMax: 8,
    price: 8500,
    sellPriceClean: 8500,
    heat: 12,
    purity: 88,
    color: "#38bdf8",
  },
  {
    id: "shroom_ice",
    tier: 2,
    name: "Ashanti Shroom Ice",
    shortName: "Shroom Ice",
    desc: "Amber hallucinogenic ice synthesized from Zongo Miraa and Forest Shrooms.",
    unlock: 4,
    unlockLvl: 4,
    cost: 6500,
    costDirty: 6500,
    ingredients: { miraa: 2, shrooms: 2 },
    ingredientLabel: "2x Miraa · 2x Shrooms",
    time: 1320,
    cookTime: 1320,
    yield: [4, 7],
    yieldMin: 4,
    yieldMax: 7,
    price: 16500,
    sellPriceClean: 16500,
    heat: 17,
    purity: 91,
    color: "#f59e0b",
  },
  {
    id: "p2p_meth",
    tier: 3,
    name: "Zongo High-Octane Shards",
    shortName: "High-Octane",
    desc: "Heavy industrial shards infused with Forest Shrooms and Blue Lotus extract.",
    unlock: 5,
    unlockLvl: 5,
    cost: 12000,
    costDirty: 12000,
    ingredients: { shrooms: 2, lotus: 2 },
    ingredientLabel: "2x Shrooms · 2x Lotus",
    time: 1800,
    cookTime: 1800,
    yield: [3, 7],
    yieldMin: 3,
    yieldMax: 7,
    price: 28000,
    sellPriceClean: 28000,
    heat: 22,
    purity: 94,
    color: "#818cf8",
  },
  {
    id: "crimson_glass",
    tier: 3,
    name: "Crimson Lotus Crystal",
    shortName: "Crimson Lotus",
    desc: "Ruby-tinted syndicate crystal refined from Blue Lotus nectar and Red Poppy.",
    unlock: 6,
    unlockLvl: 6,
    cost: 24000,
    costDirty: 24000,
    ingredients: { lotus: 2, poppy: 2 },
    ingredientLabel: "2x Lotus · 2x Poppy",
    time: 2400,
    cookTime: 2400,
    yield: [3, 6],
    yieldMin: 3,
    yieldMax: 6,
    price: 52000,
    sellPriceClean: 52000,
    heat: 28,
    purity: 97,
    color: "#f43f5e",
  },
  {
    id: "pure_glass",
    tier: 4,
    name: "Cartel Pure Glass",
    shortName: "Pure Glass",
    desc: "Ultra-pure export crystal compounded from Red Poppy resin and Hills Coca Leaf.",
    unlock: 8,
    unlockLvl: 8,
    cost: 48000,
    costDirty: 48000,
    ingredients: { poppy: 2, coca: 2 },
    ingredientLabel: "2x Poppy · 2x Coca",
    time: 2700,
    cookTime: 2700,
    yield: [3, 6],
    yieldMin: 3,
    yieldMax: 6,
    price: 98000,
    sellPriceClean: 98000,
    heat: 36,
    purity: 99,
    color: "#c084fc",
  },
  {
    id: "sovereign_black_ice",
    tier: 5,
    name: "Ashanti Sovereign Diamond Ice",
    shortName: "Sovereign Ice",
    desc: "Apex 5-crop cartel masterpiece blending Kush, Shrooms, Lotus, Poppy, and Coca Leaf for astronomical VIP export margins.",
    unlock: 10,
    unlockLvl: 10,
    cost: 140000,
    costDirty: 140000,
    ingredients: { kush: 3, shrooms: 2, lotus: 2, poppy: 2, coca: 3 },
    ingredientLabel: "3x Kush · 2x Shrooms · 2x Lotus · 2x Poppy · 3x Coca",
    time: 3600,
    cookTime: 3600,
    yield: [3, 5],
    yieldMin: 3,
    yieldMax: 5,
    price: 265000,
    sellPriceClean: 265000,
    heat: 48,
    purity: 100,
    color: "#fbbf24",
  },
];
export interface WorkshopProduct {
  id: string;
  name: string;
  desc: string;
  unlock: number;
  unlockLvl: number;
  costDirty: number;
  cookTime: number;
  yieldMin: number;
  yieldMax: number;
  sellPriceClean: number;
  heat: number;
  color: string;
}
export const WORKSHOP_PRODUCTS: WorkshopProduct[] = [
  { id: "molotov", name: "Molotov Cocktail", desc: "Crude incendiary device.", unlock: 1, unlockLvl: 1, costDirty: 300, cookTime: 300, yieldMin: 2, yieldMax: 5, sellPriceClean: 1100, heat: 4, color: "#ef4444" },
  { id: "pipe_bomb", name: "Pipe Bomb", desc: "Reliable explosive for sabotage.", unlock: 3, unlockLvl: 3, costDirty: 1500, cookTime: 900, yieldMin: 1, yieldMax: 3, sellPriceClean: 5200, heat: 10, color: "#e11d48" },
  { id: "pistol", name: "Street Pistol", desc: "Basic firearm for personal defense.", unlock: 5, unlockLvl: 5, costDirty: 5000, cookTime: 1800, yieldMin: 1, yieldMax: 2, sellPriceClean: 16000, heat: 18, color: "#6b7280" },
  { id: "assault_rifle", name: "Assault Rifle", desc: "Military-grade tactical hardware.", unlock: 8, unlockLvl: 8, costDirty: 15000, cookTime: 2700, yieldMin: 1, yieldMax: 2, sellPriceClean: 52000, heat: 26, color: "#374151" },
];
export const WORKSHOP_MAP = Object.fromEntries(WORKSHOP_PRODUCTS.map((p) => [p.id, p]));
export const WORKSHOP_CRAFTING = {
  max_benches: 6,
  bench_cost: 5000,
  upgrades: {
    forge_speed: { name: "Forge Speed", desc: "Reduce crafting time.", max: 3, cost: 55000 },
    bomb_yield: { name: "Explosive Yield", desc: "Increase bomb production.", max: 3, cost: 75000 },
    weapon_quality: { name: "Weapon Quality", desc: "Higher sell price for weapons.", max: 3, cost: 95000 },
  },
};
export const METHLAB_MAP = Object.fromEntries(METHLAB_PRODUCTS.map((m) => [m.id, m]));
export const METHLAB = {
  bench_cost: 15000,
  bench_growth: 2.1,
  max_benches: 4,
  upgrades: {
    filters: { name: "HEPA Filters", desc: "-10% cook time per level", cost: 80000, max: 3 },
    purity: { name: "Purity Enhancers", desc: "+10% yield per level", cost: 110000, max: 3 },
    ventilation: { name: "Rooftop Scrubber", desc: "-15% cook heat per level", cost: 95000, max: 3 },
  },
};
export interface Mineral {
  id: string;
  name: string;
  desc: string;
  unlock: number;
  unlockLvl: number;
  cost: number;
  costDirty: number;
  time: number;
  mineTime: number;
  yield: [number, number];
  yieldMin: number;
  yieldMax: number;
  price: number;
  sellPriceClean: number;
  heat: number;
  color: string;
  carat: string;
}
export const MINERALS: Mineral[] = [
  { id: "iron", name: "Black Sand & Iron Ore", desc: "Common heavy metal from coastal deposits.", unlock: 1, unlockLvl: 1, cost: 300, costDirty: 300, time: 360, mineTime: 360, yield: [8, 16], yieldMin: 8, yieldMax: 16, price: 650, sellPriceClean: 650, heat: 2, color: "#78716c", carat: "Raw Ore" },
  { id: "bauxite", name: "Eastern Bauxite Nuggets", desc: "Raw aluminum mineral mined in the hills.", unlock: 2, unlockLvl: 2, cost: 1200, costDirty: 1200, time: 720, mineTime: 720, yield: [6, 12], yieldMin: 6, yieldMax: 12, price: 2800, sellPriceClean: 2800, heat: 5, color: "#ea580c", carat: "Industrial" },
  { id: "gold_dust", name: "Ankobra River Gold Dust", desc: "Fine alluvial gold sifted from riverbeds.", unlock: 4, unlockLvl: 4, cost: 5000, costDirty: 5000, time: 1200, mineTime: 1200, yield: [3, 7], yieldMin: 3, yieldMax: 7, price: 12000, sellPriceClean: 12000, heat: 15, color: "#f59e0b", carat: "18K Gold" },
  { id: "pit_gold", name: "Deep Pit Raw Bullion", desc: "Heavy underground veins dug by galamsey excavators.", unlock: 6, unlockLvl: 6, cost: 18000, costDirty: 18000, time: 1800, mineTime: 1800, yield: [3, 6], yieldMin: 3, yieldMax: 6, price: 38000, sellPriceClean: 38000, heat: 28, color: "#ffd700", carat: "24K Bullion" },
  { id: "rough_diamond", name: "Birim Alluvial Diamonds", desc: "Uncut rough stones washed down the river basin.", unlock: 8, unlockLvl: 8, cost: 45000, costDirty: 45000, time: 2700, mineTime: 2700, yield: [2, 5], yieldMin: 2, yieldMax: 5, price: 95000, sellPriceClean: 95000, heat: 40, color: "#38bdf8", carat: "VVS Flawless" },
];
export const MINERAL_MAP = Object.fromEntries(MINERALS.map((m) => [m.id, m]));
export const MINING = {
  rig_cost: 12000,
  rig_growth: 2.1,
  max_rigs: 4,
  upgrades: {
    drills: { name: "Heavy Hydraulic Drills", desc: "-10% mining time per level", cost: 65000, max: 3 },
    sifting: { name: "Vibrating Sluice Boxes", desc: "+10% mineral yield per level", cost: 85000, max: 3 },
    bribe_chiefs: { name: "Local Chief Retainer", desc: "-15% heat and inspection risk per level", cost: 95000, max: 3 },
  },
};
export interface MusicTrack {
  id: string;
  tier?: number;
  baseChance?: number;
  name: string;
  genre: string;
  desc: string;
  dur: number;
  cost: number;
  payout: number;
  respect: number;
  color: string;
}
export const MUSIC_TRACKS: MusicTrack[] = [
  { id: "track_drill", tier: 1, baseChance: 0.62, name: "Accra Drill Anthem", genre: "Drill", desc: "Hard-hitting street verses over heavy 808s.", dur: 240, cost: 25000, payout: 95000, respect: 15, color: "#ef4444" },
  { id: "track_afro", tier: 2, baseChance: 0.54, name: "Osu Sunset Groove", genre: "Afrobeats", desc: "Smooth highlife guitar chords and infectious rhythm.", dur: 480, cost: 95000, payout: 420000, respect: 40, color: "#f59e0b" },
  { id: "track_album", tier: 3, baseChance: 0.45, name: "Kingpin Legend Album", genre: "Highlife", desc: "A masterpiece studio record chronicling street sovereignty.", dur: 900, cost: 350000, payout: 1850000, respect: 120, color: "#10b981" },
  { id: "track_world", tier: 4, baseChance: 0.38, name: "Global Afro-Fusion Tour Masterpiece", genre: "World", desc: "International blockbuster record streamed across continents.", dur: 1500, cost: 1200000, payout: 7200000, respect: 400, color: "#6366f1" },
];
export const MUSIC_MAP = Object.fromEntries(MUSIC_TRACKS.map((m) => [m.id, m]));
export const STUDIO = {
  booth_cost: 60000,
  booth_growth: 2.2,
  max_booths: 4,
  hit_chance: 0.55,
  upgrades: {acoustics: { name: "Soundproof Acoustics", desc: "-10% recording time per level", cost: 25000, max: 10 }, mixing: { name: "Pro Mixing Console", desc: "+10% royalty payout per level", cost: 40000, max: 10 },},
};
export interface RecruitTier {
  tier: number;
  name: string;
  probability: number;
  statMin: number;
  statMax: number;
  hireMultiplier: number;
  salaryMultiplier: number;
  color: string;
}
export const CREW_RECRUIT_TIERS: RecruitTier[] = [
  { tier: 1, name: "Corner Runner", probability: 0.55, statMin: 3, statMax: 6, hireMultiplier: 220, salaryMultiplier: 12, color: "#71717a" },
  { tier: 2, name: "Lorry Park Enforcer", probability: 0.28, statMin: 6, statMax: 10, hireMultiplier: 480, salaryMultiplier: 20, color: "#38bdf8" },
  { tier: 3, name: "Wharf Specialist", probability: 0.10, statMin: 10, statMax: 14, hireMultiplier: 950, salaryMultiplier: 32, color: "#a855f7" },
  { tier: 4, name: "Zongo Heavyweight", probability: 0.07, statMin: 14, statMax: 19, hireMultiplier: 1600, salaryMultiplier: 48, color: "#ffd700" },
];
export interface BackstreetArchRival {
  id: string;
  name: string;
  title: string;
  turf: string;
  specialty: string;
  signatureMove: string;
  counterplay: string;
  desc: string;
}
export const BACKSTREET_ARCH_RIVALS: BackstreetArchRival[] = [
  {
    id: "shatta_waleed",
    name: "Bantama Waleed",
    title: "The Dancehall Block Warlord",
    turf: "Nima & Osu Nightlife Strip",
    specialty: "Okada convoy ambushes & club extortion",
    signatureMove: "Midnight Siren Blitz — floods your block with loud bike riders to spike police heat (+15 Heat) while skimming street hustles.",
    counterplay: "Station an Enforcer with Compound Sentry or keep Heat below 40% before collecting Osu/Zongo hustles.",
    desc: "Runs underground sound-system block parties as cover for protection rackets from Nima gutter lanes to Osu VIP lounges.",
  },
  {
    id: "kpakpa_red",
    name: "Kpakpa Red",
    title: "Harbour Cutthroat & Alley Enforcer",
    turf: "Dockside & Jamestown Backstreets",
    specialty: "Cargo hijacking & warehouse shakedowns",
    signatureMove: "Red Machete Shakedown — targets unmanaged plots and demands dirty cash tribute or damages plot condition.",
    counterplay: "Assign crew managers to your plots so condition stays Operational/Pristine and keep compound walls upgraded.",
    desc: "A scarred former wharf boxer who built a backstreet extortion ring across fishing canoe landings and container yards.",
  },
  {
    id: "iron_kwame",
    name: "Iron Kwame",
    title: "Suame Scrapyard Strongman",
    turf: "Kejetia Junction & Industrial Yard",
    specialty: "Armored convoy hits & heavy bruiser squads",
    signatureMove: "Scrap-Iron Ram — batters compound gates to test your Defense Power and injure unassigned crew.",
    counterplay: "Build Perimeter High Walls, Armoury, and equip primary firearms on defenders assigned to DEF.",
    desc: "Controls illegal scrap foundries and highway toll muscle; respects only raw firepower and fortified compounds.",
  },
  {
    id: "mama_gold",
    name: "Mama Gold",
    title: "Obuasi Central Queenpin & Bullion Broker",
    turf: "Market Circle & Obuasi Central",
    specialty: "Forex manipulation, informant networks & crew poaching",
    signatureMove: "Golden Handshake — tempts low-morale crew members with cash advances and taxes black-market currency changers.",
    counterplay: "Keep crew morale above 65% via Standard/Generous pay tiers and use Ledger Cook or Street Diplomat managers on fronts.",
    desc: "Finances half the market stalls in central Obuasi; never carries a gun herself, but her ledger can bankrupt a careless boss.",
  },
  {
    id: "ghost_fiifi",
    name: "Ghost Fiifi",
    title: "Tip-Toe Lane Phantom Hacker",
    turf: "Circle & Spintex Back Alleys",
    specialty: "MoMo wire intercepts, police tips & stealth raids",
    signatureMove: "Zero-Trace Siphon — intercepts unguarded dirty cash transfers and tips off CID detectives when your Heat is high.",
    counterplay: "Upgrade your Safehouse & Underground Vault to lock down dirty cash, and station a Hacker in the Intelligence & Radio Hub.",
    desc: "Operates from darkened cyber-cafes behind Circle; nobody sees his crew until a vault alarm or police siren goes off.",
  },
  {
    id: "blade_selasi",
    name: "Blade Selasi",
    title: "Labadi & Cantonments Night Stalker",
    turf: "Labadi Beach & Hills Estate Backroads",
    specialty: "Kidnapping high-level operatives & VIP blackmail",
    signatureMove: "Backstreet Snatch — abducts exhausted or injured operatives returning from heists for ransom.",
    counterplay: "Heal injured crew promptly at the Medical Clinic & Sickbay and maintain high squad power for Rescue Raids.",
    desc: "A ruthless fixer who preys on overextended syndicates, turning their own ambition into ransom payouts.",
  },
];
export const AREA_DON_NAMES = [
  "Alhaji Iron-Fist",
  "Nana Viper",
  "Commander Kpakpa",
  "Chief Timber",
  "Sule Swagger",
  "Oga Bulldozer",
  "Apostle Ghost",
  "Madam Gold-Coast",
  "General Rasta",
  "Capo Sanso",
  "Kweku Razor",
  "Bofo Black-Star",
];
export interface AreaDonArchetype {
  id: string;
  name: string;
  desc: string;
  effect: string;
}
export const AREA_DON_ARCHETYPES: AreaDonArchetype[] = [
  { id: "customs_shark", name: "The Customs Shark", desc: "Halves Plot 1 & 2 wash speed.", effect: "halve_wash_1_2" },
  { id: "macho_boss", name: "The Macho Boss", desc: "+15% crew arrest chance on operations.", effect: "crew_arrest_plus" },
  { id: "checkpoint_snitch", name: "The Checkpoint Snitch", desc: "-30% passive Heat decay rate.", effect: "heat_decay_slow" },
  { id: "wharf_queen", name: "The Wharf Queen", desc: "Controls dock imports; locks 2 Black Market slots.", effect: "lock_market_slots" },
  { id: "okada_raider", name: "The Okada Raider", desc: "Siphons 4% dirty cash per tick when Heat is above 70%.", effect: "siphon_dirty" },
];
export interface AreaDonTactic {
  id: string;
  name: string;
  desc: string;
  effect: string;
}
export const AREA_DON_TACTICS: AreaDonTactic[] = [
  { id: "container_lockout", name: "Container Lockout", desc: "Disables top plot operations if Heat is above 75%.", effect: "disable_top_plot" },
  { id: "forex_skim", name: "Forex Skim", desc: "Taxes 20% of washed Clean Cash on collection.", effect: "skim_clean" },
  { id: "highway_toll", name: "Highway Toll", desc: "Doubles all crew heist cooldown periods.", effect: "double_heist_cd" },
  { id: "cellblock_charge", name: "Cellblock Charge", desc: "Adds +20m to all police lockup arrest timers.", effect: "arrest_longer" },
  { id: "depot_monopoly", name: "Depot Monopoly", desc: "Reduces all heist dirty cash payouts by 25%.", effect: "cut_heist_payout" },
];
export interface BigManPerk {
  id: string;
  name: string;
  cost: number;
  flatCost: number;
  desc: string;
  effect: string;
  bonus: number;
}
export const BIG_MAN_PERKS: BigManPerk[] = [
  {id: "forex_bureau", name: "Shadow Forex Bureau", cost: 1000000, flatCost: 1000000, desc: "+10% bonus Clean Cash generated per wash tick.", effect: "wash_bonus", bonus: 0.10,},
  {id: "bullion_ambush", name: "Bullion Van Ambush", cost: 2500000, flatCost: 2500000, desc: "+25% dirty cash reward from all crew heists.", effect: "heist_dirty", bonus: 0.25,},
  {id: "iron_compound", name: "Iron-Gate Compound", cost: 5000000, flatCost: 5000000, desc: "Blocks 60% of dirty cash loss from Area Don raids & siphons.", effect: "siphon_shield", bonus: 0.60,},
  {id: "trotro_union", name: "Trotro Fleet Union", cost: 4000000, flatCost: 4000000, desc: "Union transport dues pay out GH₵150,000 clean cash daily + 5% facility upgrade discount.", effect: "passive_clean", bonus: 150000,},
];
export interface SmuggleCommodity {
  id: string;
  name: string;
  minPrice: number;
  maxPrice: number;
  basePrice: number;
  desc: string;
  unit: string;
}
export const SMUGGLE_COMMODITIES: SmuggleCommodity[] = [
  { id: "harbor_container", name: "GoldCoin (GLD)", minPrice: 20000, maxPrice: 50000, basePrice: 32000, desc: "Peer-to-peer digital gold routed through cold hardware wallets.", unit: "GLD" },
  { id: "pit_gold", name: "CediChain (CDC)", minPrice: 8000, maxPrice: 18000, basePrice: 12000, desc: "Smart-contract settlement asset traded across shadow liquidity pools.", unit: "CDC" },
  { id: "border_diesel", name: "VoltaNet (VLT)", minPrice: 3000, maxPrice: 9500, basePrice: 5500, desc: "High-throughput digital ledger token favored for rapid cross-border swaps.", unit: "VLT" },
  { id: "kola_crates", name: "ShadowKey (SHK)", minPrice: 1500, maxPrice: 5000, basePrice: 2800, desc: "Untraceable privacy coin built for zero-trail syndicate transfers.", unit: "SHK" },
];
export const COMMODITY_MAP = Object.fromEntries(SMUGGLE_COMMODITIES.map((c) => [c.id, c]));
export interface TurfZone {
  id: string;
  name: string;
  vibe: string;
  perk: string;
  tributeCost: number;
}
export const TURF_ZONES: TurfZone[] = [
  { id: "timber_yard", name: "Iron Timber Yard", vibe: "Sawdust, heavy logs, and diesel haulers", perk: "+15% Street Hustle Payout", tributeCost: 20000 },
  { id: "copper_wharf", name: "Copper Wharf", vibe: "Salt mist, industrial scrap, and crane docks", perk: "+20% Laundering Wash Speed", tributeCost: 35000 },
  { id: "laterite_pits", name: "Red Laterite Pits", vibe: "Dusty red clay quarry and gold sluices", perk: "+25% Mining Extraction Yield", tributeCost: 50000 },
  { id: "lorry_park", name: "Central Lorry Park", vibe: "Hundreds of trotros, horns, and street markets", perk: "-25% Police Heat Accumulation", tributeCost: 65000 },
  { id: "neon_zongo", name: "Neon Zongo Strip", vibe: "Flashing neon, night clubs, and tight loyalty", perk: "+20% Compound & Skirmish Defense", tributeCost: 80000 },
];
export type ApartmentVisualKind = "walkup" | "courtyard" | "terrace" | "lofts" | "tower" | "penthouse";
export interface ApartmentDef {
  id: string;
  name: string;
  turfId: string;
  turfLabel: string;
  tier: 1 | 2 | 3 | 4;
  crewBonus: number;
  cost: number;
  maintCost: number;
  currency: "dirty" | "clean";
  visualKind: ApartmentVisualKind;
  accentHex: string;
  desc: string;
}
export const APARTMENTS: ApartmentDef[] = [
  { id: "apt_1", name: "High Street Walk-Up", turfId: "zone_21", turfLabel: "Turf 01 · Central High Street", tier: 1, crewBonus: 1, cost: 12000, maintCost: 0, currency: "dirty", visualKind: "walkup", accentHex: "#38bdf8", desc: "Compact starter flats above Central High Street shops." },
  { id: "apt_2", name: "Chorkor Cliff Quarters", turfId: "zone_26", turfLabel: "Turf 07 · Chorkor Strait & Peak", tier: 1, crewBonus: 1, cost: 24000, maintCost: 0, currency: "dirty", visualKind: "walkup", accentHex: "#0ea5e9", desc: "Coastal crew quarters perched above Chorkor Strait." },
  { id: "apt_3", name: "Kaneshie Industrial Flats", turfId: "zone_13", turfLabel: "Turf 18 · Kaneshie Industrial", tier: 2, crewBonus: 2, cost: 65000, maintCost: 0, currency: "clean", visualKind: "courtyard", accentHex: "#2dd4bf", desc: "Gated courtyard block anchoring the western industrial belt." },
  { id: "apt_4", name: "Osu Terrace Block", turfId: "zone_22", turfLabel: "Turf 06 · Osu Oxford Strip", tier: 2, crewBonus: 2, cost: 95000, maintCost: 0, currency: "clean", visualKind: "terrace", accentHex: "#14b8a6", desc: "Balconied mid-rise off the eastern Oxford nightlife strip." },
  { id: "apt_5", name: "East Port Lofts", turfId: "zone_33", turfLabel: "Turf 14 · East Port Escarpment", tier: 3, crewBonus: 3, cost: 240000, maintCost: 0, currency: "clean", visualKind: "lofts", accentHex: "#818cf8", desc: "Converted escarpment loft suites overlooking the deepwater port." },
  { id: "apt_6", name: "Volta Ridge Residences", turfId: "zone_2", turfLabel: "Turf 29 · Volta Dam & North Toll", tier: 3, crewBonus: 3, cost: 360000, maintCost: 0, currency: "clean", visualKind: "lofts", accentHex: "#6366f1", desc: "High-security northern ridge compound beside the Volta Dam." },
  { id: "apt_7", name: "Iron Throne Tower", turfId: "zone_29", turfLabel: "Turf 33 · Iron Throne Overlook", tier: 4, crewBonus: 4, cost: 750000, maintCost: 0, currency: "clean", visualKind: "tower", accentHex: "#c084fc", desc: "Fortified southwest overlook high-rise for elite squads." },
  { id: "apt_8", name: "Sanso Canopy Penthouse", turfId: "zone_5", turfLabel: "Turf 32 · Sanso Canopy Summit", tier: 4, crewBonus: 5, cost: 1500000, maintCost: 0, currency: "clean", visualKind: "penthouse", accentHex: "#f59e0b", desc: "Executive northeast summit penthouse suites commanding the city." },
];
export const APARTMENT_MAP: Record<string, ApartmentDef> = Object.fromEntries(APARTMENTS.map((a) => [a.id, a]));

