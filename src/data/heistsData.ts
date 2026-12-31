import type { Heist } from "./gameData";
export interface ExtendedHeist extends Heist {
  tier?: number;
  luxury_drop_chance?: number;
  luxury_drop_tier?: number;
  category?: string;
  storyOnly?: boolean;
}
export const ALL_66_HEISTS: ExtendedHeist[] = [
  { id: "float", name: "MoMo Float Grab", tier: 1, dur: 300, roles: ["Driver", "Infiltrator"], diff: 35, reward: 12000, unlock: 1, heat: 5, category: "Street" },
  { id: "betting", name: "Betting Shop Safe", tier: 1, dur: 300, roles: ["Hacker", "Infiltrator", "Driver"], diff: 55, reward: 54000, unlock: 1, heat: 8, category: "Street" },
  { id: "fuel_station", name: "Late Night Fuel Cash Drop", tier: 1, dur: 300, roles: ["Driver", "Enforcer"], diff: 45, reward: 36000, unlock: 1, heat: 6, category: "Street" },
  { id: "kiosk_strip", name: "Kejetia Kiosk Cash Boxes", tier: 1, dur: 300, roles: ["Infiltrator", "Driver"], diff: 40, reward: 28500, unlock: 1, heat: 5, category: "Street" },
  { id: "trotro_union", name: "Trotro Union Ticket Strongbox", tier: 1, dur: 300, roles: ["Driver", "Enforcer"], diff: 48, reward: 42000, unlock: 1, heat: 7, category: "Street" },
  { id: "chop_bar_vault", name: "High-Volume Chop Bar Safe", tier: 1, dur: 300, roles: ["Infiltrator", "Enforcer"], diff: 50, reward: 49500, unlock: 1, heat: 7, category: "Street" },
  { id: "timber_depot", name: "Timber Market Cash Registry", tier: 1, dur: 300, roles: ["Driver", "Enforcer"], diff: 52, reward: 60000, unlock: 1, heat: 8, category: "Street" },
  { id: "cold_store", name: "Fishing Harbour Cold Store Take", tier: 1, dur: 300, roles: ["Hacker", "Infiltrator"], diff: 58, reward: 75000, unlock: 1, heat: 8, category: "Street" },
  { id: "port", name: "Harbour Container Lift", tier: 2, dur: 540, roles: ["Hacker", "Driver", "Enforcer", "Enforcer (Support)"], diff: 85, reward: 195000, unlock: 1, heat: 12, category: "Commercial" },
  { id: "phone_wholesaler", name: "Circle Phone Wholesaler Safe", tier: 2, dur: 540, roles: ["Hacker", "Infiltrator", "Driver"], diff: 65, reward: 126000, unlock: 1, heat: 9, category: "Commercial" },
  { id: "pharmacy_depot", name: "Central Pharma Supply Cash Vault", tier: 2, dur: 540, roles: ["Hacker", "Infiltrator", "Enforcer"], diff: 70, reward: 144000, unlock: 1, heat: 10, category: "Commercial" },
  { id: "bonded_warehouse", name: "Tema Bonded Electronics Cache", tier: 2, dur: 540, roles: ["Hacker", "Driver", "Enforcer"], diff: 78, reward: 174000, unlock: 1, heat: 11, category: "Commercial" },
  { id: "supermarket_drop", name: "Spintex Mega Supermarket Night Drop", tier: 2, dur: 540, roles: ["Driver", "Infiltrator", "Enforcer"], diff: 72, reward: 156000, unlock: 1, heat: 10, category: "Commercial" },
  { id: "car_dealership", name: "Airport Residential Auto Showroom Safe", tier: 2, dur: 540, roles: ["Driver", "Hacker", "Infiltrator"], diff: 80, reward: 216000, unlock: 1, heat: 12, category: "Commercial" },
  { id: "boutique_vault", name: "Osu Designer Drip Vault", tier: 2, dur: 540, roles: ["Infiltrator", "Driver", "Hacker"], diff: 75, reward: 186000, unlock: 1, heat: 11, category: "Commercial" },
  { id: "jewelry_wholesaler", name: "Adabraka Gold Merchants Strongbox", tier: 2, dur: 540, roles: ["Hacker", "Infiltrator", "Enforcer"], diff: 88, reward: 246000, unlock: 1, heat: 13, category: "Commercial" },
  { id: "express_courier", name: "International Air Freight Parcel Safe", tier: 2, dur: 540, roles: ["Driver", "Hacker", "Infiltrator"], diff: 84, reward: 234000, unlock: 1, heat: 12, category: "Commercial" },
  { id: "nightclub_cashout", name: "Osu VIP Lounge Weekend Cashout", tier: 2, dur: 540, roles: ["Infiltrator", "Enforcer", "Driver"], diff: 80, reward: 210000, unlock: 1, heat: 11, category: "Commercial" },
  { id: "hotel_vault", name: "5-Star Beach Resort Main Vault", tier: 2, dur: 540, roles: ["Hacker", "Infiltrator", "Driver"], diff: 92, reward: 270000, unlock: 1, heat: 13, category: "Commercial" },
  { id: "private_hospital", name: "Specialist Clinic Cash Safe", tier: 2, dur: 540, roles: ["Hacker", "Infiltrator", "Enforcer"], diff: 86, reward: 252000, unlock: 1, heat: 12, category: "Commercial" },
  { id: "shipping_office", name: "Canoe Harbour Clearing Agency", tier: 2, dur: 540, roles: ["Driver", "Enforcer", "Hacker"], diff: 95, reward: 294000, unlock: 1, heat: 14, category: "Commercial" },
  { id: "cement_distributor", name: "Industrial Cement Depot Strongbox", tier: 2, dur: 540, roles: ["Driver", "Enforcer", "Driver (Escort)"], diff: 98, reward: 315000, unlock: 1, heat: 14, category: "Commercial" },
  { id: "brewery_safe", name: "Achimota Beverage Plant Vault", tier: 2, dur: 540, roles: ["Hacker", "Driver", "Enforcer"], diff: 102, reward: 360000, unlock: 1, heat: 15, category: "Commercial" },
  { id: "tanker", name: "Fuel Tanker Convoy", tier: 3, dur: 900, roles: ["Driver", "Driver (Escort)", "Enforcer", "Enforcer (Gunner)"], diff: 120, reward: 660000, unlock: 1, heat: 15, category: "Industrial" },
  { id: "gold_refinery_drop", name: "Tarkwa Transit Gold Escort", tier: 3, dur: 900, roles: ["Driver", "Enforcer", "Hacker", "Infiltrator"], diff: 130, reward: 780000, unlock: 1, heat: 16, category: "Industrial" },
  { id: "bauxite_rail", name: "Awaso Mineral Train Hijack", tier: 3, dur: 900, roles: ["Driver", "Enforcer", "Enforcer (Heavy)", "Hacker"], diff: 140, reward: 900000, unlock: 1, heat: 17, category: "Industrial" },
  { id: "cocoa_board_vault", name: "Cocoa Marketing Syndicate Safe", tier: 3, dur: 900, roles: ["Hacker", "Infiltrator", "Driver", "Enforcer"], diff: 148, reward: 1020000, unlock: 1, heat: 17, category: "Industrial" },
  { id: "offshore_vessel", name: "Saltpond Rig Supply Vessel Raid", tier: 3, dur: 900, roles: ["Driver", "Infiltrator", "Enforcer", "Hacker"], diff: 155, reward: 1140000, unlock: 1, heat: 18, category: "Industrial" },
  { id: "telecom_server", name: "Ridge Telecom Switching Centre", tier: 3, dur: 900, roles: ["Hacker", "Hacker (Cyber)", "Infiltrator", "Driver"], diff: 162, reward: 1260000, unlock: 1, heat: 18, category: "Industrial" },
  { id: "diamond_consignment", name: "Awatia Gem Transport Intercept", tier: 3, dur: 900, roles: ["Driver", "Enforcer", "Infiltrator", "Driver (Escort)"], diff: 170, reward: 1410000, unlock: 1, heat: 19, category: "Industrial" },
  { id: "armored_transit", name: "Commercial Bank Armored Bullion Van", tier: 3, dur: 900, roles: ["Driver", "Enforcer", "Enforcer (Heavy)", "Hacker"], diff: 178, reward: 1560000, unlock: 1, heat: 19, category: "Industrial" },
  { id: "free_zone_warehouse", name: "Kpone Export Processing Vault", tier: 3, dur: 900, roles: ["Hacker", "Infiltrator", "Enforcer", "Driver"], diff: 185, reward: 1680000, unlock: 1, heat: 20, category: "Industrial" },
  { id: "manganese_dock", name: "Takoradi Manganese Berth Stronghold", tier: 3, dur: 900, roles: ["Driver", "Enforcer", "Enforcer (Heavy)", "Infiltrator"], diff: 192, reward: 1800000, unlock: 1, heat: 20, category: "Industrial" },
  { id: "oil_storage_depot", name: "Tema BOST Petroleum Cash Office", tier: 3, dur: 900, roles: ["Hacker", "Driver", "Enforcer", "Infiltrator"], diff: 200, reward: 1950000, unlock: 1, heat: 21, category: "Industrial" },
  { id: "customs_confiscation", name: "Airport Cargo Seizure Lockup", tier: 3, dur: 900, roles: ["Infiltrator", "Hacker", "Driver"], diff: 125, reward: 720000, unlock: 1, heat: 16, category: "Industrial" },
  { id: "textile_cartel", name: "Juapong Factory Cash Stash", tier: 3, dur: 900, roles: ["Driver", "Enforcer", "Infiltrator"], diff: 135, reward: 840000, unlock: 1, heat: 16, category: "Industrial" },
  { id: "gold_buyer_safe", name: "Obuasi Licensed Gold Buyer Citadel", tier: 3, dur: 900, roles: ["Hacker", "Enforcer", "Infiltrator"], diff: 145, reward: 960000, unlock: 1, heat: 17, category: "Industrial" },
  { id: "quarry_explosives", name: "Industrial Granite Quarry Vault", tier: 3, dur: 900, roles: ["Driver", "Enforcer", "Infiltrator"], diff: 150, reward: 1080000, unlock: 1, heat: 18, category: "Industrial" },
  { id: "fertilizer_monopoly", name: "Fertilizer Cartel Harbour Depot", tier: 3, dur: 900, roles: ["Driver", "Hacker", "Enforcer"], diff: 160, reward: 1200000, unlock: 1, heat: 18, category: "Industrial" },
  { id: "airline_caterer", name: "Kotoka In-Flight Catering Cashier", tier: 3, dur: 900, roles: ["Infiltrator", "Hacker", "Driver"], diff: 168, reward: 1350000, unlock: 1, heat: 19, category: "Industrial" },
  { id: "real_estate_escrow", name: "East Legon Land Syndicate Escrow", tier: 3, dur: 900, roles: ["Hacker", "Infiltrator", "Enforcer"], diff: 175, reward: 1500000, unlock: 1, heat: 19, category: "Industrial" },
  { id: "lockup", name: "Market Gold Lockup", tier: 4, dur: 1500, roles: ["Hacker", "Hacker (Cyber)", "Driver", "Enforcer", "Infiltrator"], diff: 180, reward: 2250000, unlock: 1, heat: 18, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "casino", name: "Strip Casino Vault", tier: 4, dur: 1500, roles: ["Hacker", "Hacker (Security)", "Driver", "Enforcer", "Enforcer (Muscle)", "Infiltrator"], diff: 260, reward: 8400000, unlock: 1, heat: 22, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "crypto_exchange", name: "Airport City Off-Grid Crypto Farm", tier: 4, dur: 1500, roles: ["Hacker", "Hacker (Mainframe)", "Infiltrator", "Driver", "Enforcer"], diff: 210, reward: 3600000, unlock: 1, heat: 20, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "luxury_car_ring", name: "Cantonments Smuggled Supercar Depot", tier: 4, dur: 1500, roles: ["Driver", "Driver (Convoy)", "Hacker", "Infiltrator", "Enforcer"], diff: 225, reward: 4650000, unlock: 1, heat: 21, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "diplomatic_courier", name: "Embassy Row Diplomatic Pouch Intercept", tier: 4, dur: 1500, roles: ["Infiltrator", "Infiltrator (Inside)", "Driver", "Hacker", "Enforcer"], diff: 240, reward: 5700000, unlock: 1, heat: 21, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "private_jet_charter", name: "Kotoka VIP FBO Terminal Strongbox", tier: 4, dur: 1500, roles: ["Driver", "Infiltrator", "Hacker", "Enforcer", "Enforcer (Heavy)"], diff: 250, reward: 6900000, unlock: 1, heat: 22, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "yacht_club_vault", name: "Takoradi Royal Yacht Club Vault", tier: 4, dur: 1500, roles: ["Hacker", "Infiltrator", "Driver", "Enforcer", "Enforcer (Gunner)"], diff: 270, reward: 9300000, unlock: 1, heat: 23, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "diamond_clearing", name: "Precious Minerals Marketing Corp Depository", tier: 4, dur: 1500, roles: ["Hacker", "Hacker (Cyber)", "Infiltrator", "Enforcer", "Driver"], diff: 285, reward: 10500000, unlock: 1, heat: 23, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "cartel_mansion", name: "Rival Cartel Boss Underground Bunker", tier: 4, dur: 1500, roles: ["Enforcer", "Enforcer (Heavy)", "Hacker", "Infiltrator", "Driver"], diff: 300, reward: 11700000, unlock: 1, heat: 24, luxury_drop_chance: 0.15, luxury_drop_tier: 4, category: "Syndicate" },
  { id: "dockside_smuggling", name: "Meridian Smuggler Submersible Cache", tier: 4, dur: 1500, roles: ["Infiltrator", "Driver", "Hacker", "Enforcer", "Enforcer (Gunner)"], diff: 315, reward: 12900000, unlock: 1, heat: 25, luxury_drop_chance: 0.15, luxury_drop_tier: 4, category: "Syndicate" },
  { id: "presidential_hotel", name: "Gold Coast Grand Presidential Safe", tier: 4, dur: 1500, roles: ["Infiltrator", "Hacker", "Driver", "Enforcer"], diff: 205, reward: 3300000, unlock: 1, heat: 19, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "arms_dealer_cache", name: "Aflao Border Gunrunner Depot", tier: 4, dur: 1500, roles: ["Enforcer", "Enforcer (Heavy)", "Driver", "Infiltrator"], diff: 220, reward: 4200000, unlock: 1, heat: 20, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "gold_air_cargo", name: "Bullion Cargo Aircraft Hold", tier: 4, dur: 1500, roles: ["Hacker", "Infiltrator", "Driver", "Enforcer"], diff: 235, reward: 5250000, unlock: 1, heat: 21, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "state_lottery_vault", name: "National Lotteries Central Safe", tier: 4, dur: 1500, roles: ["Hacker", "Hacker (Cyber)", "Infiltrator", "Driver"], diff: 255, reward: 7500000, unlock: 1, heat: 22, luxury_drop_chance: 0.15, luxury_drop_tier: 3, category: "Syndicate" },
  { id: "offshore_fund_cache", name: "Labone Private Wealth Management Vault", tier: 4, dur: 1500, roles: ["Hacker", "Infiltrator", "Driver", "Enforcer"], diff: 275, reward: 9900000, unlock: 1, heat: 23, luxury_drop_chance: 0.15, luxury_drop_tier: 4, category: "Syndicate" },
  { id: "central_bank", name: "Central Bank Gold Reserves", tier: 5, dur: 2400, roles: ["Hacker", "Hacker (Mainframe)", "Driver", "Driver (Convoy)", "Enforcer", "Enforcer (Heavy)", "Infiltrator"], diff: 450, reward: 36000000, unlock: 1, heat: 30, luxury_drop_chance: 0.35, luxury_drop_tier: 5, category: "Legendary" },
  { id: "interbank_settlement", name: "GHIPSS Mainframe Digital Clearing", tier: 6, dur: 2400, roles: ["Hacker", "Hacker (Mainframe)", "Hacker (Cyber)", "Driver", "Infiltrator"], diff: 440, reward: 33000000, unlock: 1, heat: 29, luxury_drop_chance: 0.35, luxury_drop_tier: 5, category: "Legendary" },
  { id: "crude_super_tanker", name: "Ten Field Super-Tanker Oil Siphon", tier: 6, dur: 2400, roles: ["Driver", "Driver (Convoy)", "Enforcer", "Enforcer (Heavy)", "Infiltrator", "Hacker"], diff: 480, reward: 46500000, unlock: 1, heat: 31, luxury_drop_chance: 0.35, luxury_drop_tier: 5, category: "Legendary" },
  { id: "royal_ashanti_heritage", name: "Manhyia Sacred Gold Treasure Chamber", tier: 7, dur: 2400, roles: ["Infiltrator", "Infiltrator (Inside)", "Hacker", "Driver", "Enforcer", "Enforcer (Heavy)"], diff: 520, reward: 63000000, unlock: 1, heat: 32, luxury_drop_chance: 0.35, luxury_drop_tier: 6, category: "Legendary" },
  { id: "jubilee_house_archive", name: "Diplomatic Black Budget Strongroom", tier: 7, dur: 2400, roles: ["Hacker", "Hacker (Mainframe)", "Infiltrator", "Infiltrator (Inside)", "Driver", "Enforcer (Heavy)"], diff: 600, reward: 87000000, unlock: 1, heat: 34, luxury_drop_chance: 0.35, luxury_drop_tier: 6, category: "Legendary" },
  { id: "global_diamond_consortium", name: "Antwerp Direct Chartered Vault", tier: 7, dur: 2400, roles: ["Hacker", "Infiltrator", "Driver", "Driver (Convoy)", "Enforcer", "Enforcer (Heavy)"], diff: 650, reward: 111000000, unlock: 1, heat: 35, luxury_drop_chance: 0.35, luxury_drop_tier: 6, category: "Legendary" },
  { id: "sovereign", name: "Sovereign Gold Vault", tier: 8, dur: 2400, roles: ["Hacker", "Hacker (Mainframe)", "Driver", "Driver (Convoy)", "Enforcer", "Enforcer (Heavy)", "Infiltrator", "Infiltrator (Inside)"], diff: 700, reward: 135000000, unlock: 1, heat: 35, gate: "heist:sovereign", luxury_drop_chance: 0.40, luxury_drop_tier: 8, category: "Legendary" },
  { id: "billionaire_bunker", name: "Private Island Offshore Mega-Bunker", tier: 8, dur: 2400, roles: ["Hacker", "Hacker (Mainframe)", "Driver", "Driver (Convoy)", "Enforcer", "Enforcer (Heavy)", "Infiltrator", "Infiltrator (Inside)"], diff: 750, reward: 150000000, unlock: 1, heat: 36, luxury_drop_chance: 0.50, luxury_drop_tier: 8, category: "Legendary" },
  { id: "dockside_manifest", name: "Two-Signature Bullion Manifest", tier: 2, dur: 120, roles: ["Hacker", "Driver"], diff: 45, reward: 135000, unlock: 1, heat: 8, category: "Story", storyOnly: true },
  { id: "market_surge_intercept", name: "Market Circle Surge Intercept", tier: 2, dur: 150, roles: ["Driver", "Infiltrator"], diff: 55, reward: 180000, unlock: 1, heat: 9, category: "Story", storyOnly: true },
  { id: "zongo_warning_score", name: "Zongo Lanes Counter-Strike", tier: 2, dur: 180, roles: ["Enforcer", "Driver"], diff: 65, reward: 225000, unlock: 1, heat: 10, category: "Story", storyOnly: true },
  { id: "forest_crate_extract", name: "Forest Edge Crate Extraction", tier: 3, dur: 180, roles: ["Driver", "Enforcer", "Infiltrator"], diff: 75, reward: 285000, unlock: 1, heat: 11, category: "Story", storyOnly: true },
  { id: "corridor_toll_raid", name: "Obuasi Ridge Toll Vault Raid", tier: 3, dur: 210, roles: ["Hacker", "Enforcer", "Driver"], diff: 90, reward: 420000, unlock: 1, heat: 12, category: "Story", storyOnly: true },
  { id: "harbour_vault_crack", name: "Tema Pier Bonded Strongroom", tier: 3, dur: 240, roles: ["Hacker", "Infiltrator", "Driver"], diff: 105, reward: 570000, unlock: 1, heat: 13, category: "Story", storyOnly: true },
  { id: "susu_armored_intercept", name: "High-Street Armored Van Strike", tier: 4, dur: 240, roles: ["Driver", "Enforcer", "Hacker", "Infiltrator"], diff: 125, reward: 780000, unlock: 1, heat: 14, category: "Story", storyOnly: true },
  { id: "ministerial_escrow_lift", name: "Ridge Black-Ledger Courier Lift", tier: 4, dur: 270, roles: ["Hacker", "Infiltrator", "Driver", "Enforcer"], diff: 145, reward: 1020000, unlock: 1, heat: 15, category: "Story", storyOnly: true },
  { id: "refinery_gold_sweep", name: "Tarkwa Night Smelter Sweep", tier: 4, dur: 300, roles: ["Driver", "Enforcer", "Hacker", "Infiltrator"], diff: 170, reward: 1380000, unlock: 1, heat: 16, category: "Story", storyOnly: true },
  { id: "cartel_treasury_breach", name: "Syndicate Treasury Breach", tier: 5, dur: 330, roles: ["Hacker", "Enforcer", "Infiltrator", "Driver"], diff: 205, reward: 2040000, unlock: 1, heat: 18, category: "Story", storyOnly: true },
  { id: "crown_reserve_siphon", name: "Sovereign Bullion Clearing", tier: 5, dur: 360, roles: ["Hacker", "Driver", "Enforcer", "Infiltrator"], diff: 240, reward: 2850000, unlock: 1, heat: 20, category: "Story", storyOnly: true },
];
export function getDailyHeists(daySeed: string): ExtendedHeist[] {
  const hash = (str: string) => {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
    return Math.abs(h);
  };
  const seed = hash(daySeed || "2026-11-06");
  const byTier = (t: number) => ALL_66_HEISTS.filter((h) => h.tier === t && !h.storyOnly);
  const pickFrom = (arr: ExtendedHeist[], count: number, offset: number) => {
    const res: ExtendedHeist[] = [];
    for (let i = 0; i < count; i++) {const idx = (seed + offset + i * 3) % arr.length; res.push(arr[idx]);}
    return res;
  };
  const t1 = pickFrom(byTier(1), 2, 1);
  const t2 = pickFrom(byTier(2), 2, 7);
  const t3 = pickFrom(byTier(3), 2, 13);
  const t4 = pickFrom(byTier(4), 1, 19);
  const t5 = pickFrom(byTier(5), 1, 23);
  return [...t1, ...t2, ...t3, ...t4, ...t5];
}
