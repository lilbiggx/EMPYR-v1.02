export type StreetVendorKind =
  | "fruit_seller" | "phone_hawker" | "drink_seller" | "food_vendor" | "shades_peddler" | "herbal_vendor";
export interface StreetVendorOffering {
  id: string;
  vendorKind: StreetVendorKind;
  name: string;
  shortDesc: string;
  price: number;
  kind: "boost" | "unique_item";
  uniqueItemId?: string;
  instant?: {xp?: number; heatDrop?: number; crewMorale?: number; passXp?: number;};
  buff?: {id: string; name: string; category: string; stat_label: string; durationSecs: number; data: Record<string, any>;};
}
export const STREET_VENDOR_ARCHETYPES: Record< StreetVendorKind, {roleTitle: string; umbrellaColor: string; accentColor: string; cartColor: string; offerings: [StreetVendorOffering, StreetVendorOffering];} > = {
  fruit_seller: {
    roleTitle: "Fruit & Mango Seller",
    umbrellaColor: "#eab308",
    accentColor: "#16a34a",
    cartColor: "#b45309",
    offerings: [
      {id: "sv_mango_cup", vendorKind: "fruit_seller", name: "Chilled Cut Mango & Pineapple", shortDesc: "+45 Boss XP & +8 Crew Morale", price: 35, kind: "boost", instant: { xp: 45, crewMorale: 8, passXp: 8 },},
      {
        id: "sv_golden_pineapple",
        vendorKind: "fruit_seller",
        name: "Golden Krobo Pineapple",
        shortDesc: "Unique Item · +8% Hustle Income (30m)",
        price: 250,
        kind: "unique_item",
        uniqueItemId: "golden_pineapple",
        instant: { xp: 65, crewMorale: 5 },
        buff: {id: "sv_buff_pineapple", name: "Krobo Golden Harvest", category: "vendor_income", stat_label: "+8% Street Income", durationSecs: 1800, data: { income_pct: 0.08 },},
      },
    ],
  },
  phone_hawker: {
    roleTitle: "Phone Card & SIM Hawker",
    umbrellaColor: "#facc15",
    accentColor: "#2563eb",
    cartColor: "#1e3a8a",
    offerings: [
      {
        id: "sv_burner_topup",
        vendorKind: "phone_hawker",
        name: "Encrypted Burner Scratch Card",
        shortDesc: "−6% Police Heat & +5% Launder Speed (30m)",
        price: 120,
        kind: "boost",
        instant: { heatDrop: 6, xp: 35 },
        buff: {id: "sv_buff_topup", name: "Encrypted Comms Line", category: "vendor_comms", stat_label: "+5% Wash Speed", durationSecs: 1800, data: { launder_speed_pct: 0.05 },},
      },
      {
        id: "sv_clone_sim",
        vendorKind: "phone_hawker",
        name: "Gold-Line Clone SIM",
        shortDesc: "Unique Item · +10% Heist Reward & −10% Heat Gain (45m)",
        price: 650,
        kind: "unique_item",
        uniqueItemId: "gold_clone_sim",
        instant: { xp: 90, passXp: 15 },
        buff: {id: "sv_buff_clonesim", name: "Ghost Signal Routing", category: "vendor_stealth", stat_label: "+10% Heist Pay / −10% Heat", durationSecs: 2700, data: { heist_reward_pct: 0.1, heat_reduction_pct: 0.1 },},
      },
    ],
  },
  drink_seller: {
    roleTitle: "Iced Sobolo & Pure Water Vendor",
    umbrellaColor: "#dc2626",
    accentColor: "#0284c7",
    cartColor: "#0369a1",
    offerings: [
      {id: "sv_iced_sobolo", vendorKind: "drink_seller", name: "Spiced Ginger Sobolo", shortDesc: "−5% Stress Heat & +10 Crew Morale", price: 30, kind: "boost", instant: { heatDrop: 5, crewMorale: 10, xp: 30 },},
      {
        id: "sv_royal_bissap",
        vendorKind: "drink_seller",
        name: "Royal Bissap Elixir Flask",
        shortDesc: "Unique Item · +10% Hustle Income (35m)",
        price: 280,
        kind: "unique_item",
        uniqueItemId: "royal_bissap",
        instant: { xp: 70, crewMorale: 6 },
        buff: {id: "sv_buff_bissap", name: "Bissap Street Vitality", category: "vendor_income", stat_label: "+10% Street Income", durationSecs: 2100, data: { income_pct: 0.1 },},
      },
    ],
  },
  food_vendor: {
    roleTitle: "Kelewele & Roasted Plantain Grill",
    umbrellaColor: "#ea580c",
    accentColor: "#facc15",
    cartColor: "#27272a",
    offerings: [
      {id: "sv_kelewele_pack", vendorKind: "food_vendor", name: "Hot Kelewele & Groundnuts", shortDesc: "+14 Crew Morale & +60 Boss XP", price: 45, kind: "boost", instant: { crewMorale: 14, xp: 60, passXp: 10 },},
      {
        id: "sv_aburi_pepper",
        vendorKind: "food_vendor",
        name: "Aburi Heritage Pepper Jar",
        shortDesc: "Unique Item · +12% Heist Reward (45m)",
        price: 350,
        kind: "unique_item",
        uniqueItemId: "aburi_pepper_jar",
        instant: { xp: 85, crewMorale: 8 },
        buff: {id: "sv_buff_pepper", name: "Aburi Fire Boost", category: "vendor_heist", stat_label: "+12% Heist Loot", durationSecs: 2700, data: { heist_reward_pct: 0.12 },},
      },
    ],
  },
  shades_peddler: {
    roleTitle: "Street Shades & Drip Peddler",
    umbrellaColor: "#9333ea",
    accentColor: "#facc15",
    cartColor: "#18181b",
    offerings: [
      {
        id: "sv_kente_bandana",
        vendorKind: "shades_peddler",
        name: "Kente Street Bandana",
        shortDesc: "−8% Police Heat & −8% Heat Gain (30m)",
        price: 150,
        kind: "boost",
        instant: { heatDrop: 8, xp: 55 },
        buff: {id: "sv_buff_bandana", name: "Low-Profile Disguise", category: "vendor_stealth", stat_label: "−8% Heat Gain", durationSecs: 1800, data: { heat_reduction_pct: 0.08 },},
      },
      {
        id: "sv_makola_aviators",
        vendorKind: "shades_peddler",
        name: "Tutuka Gold-Rim Aviators",
        shortDesc: "Unique Item · +12% Income & −2% Launder Fee (45m)",
        price: 450,
        kind: "unique_item",
        uniqueItemId: "makola_aviators",
        instant: { xp: 100, passXp: 18 },
        buff: {id: "sv_buff_aviators", name: "Gold-Rim Street Prestige", category: "vendor_prestige", stat_label: "+12% Income / −2% Wash Fee", durationSecs: 2700, data: { income_pct: 0.12, launder_fee_pct: -0.02 },},
      },
    ],
  },
  herbal_vendor: {
    roleTitle: "Roots & Bitters Apothecary Cart",
    umbrellaColor: "#15803d",
    accentColor: "#84cc16",
    cartColor: "#78350f",
    offerings: [
      {id: "sv_roots_tonic", vendorKind: "herbal_vendor", name: "Atadwe Roots Energy Shot", shortDesc: "+12 Crew Morale, −6% Heat & +80 XP", price: 80, kind: "boost", instant: { heatDrop: 6, crewMorale: 12, xp: 80 },},
      {
        id: "sv_achimota_amulet",
        vendorKind: "herbal_vendor",
        name: "Achimota Brass Street Charm",
        shortDesc: "Unique Item · +10% Wash Speed & −12% Heat Gain (60m)",
        price: 550,
        kind: "unique_item",
        uniqueItemId: "achimota_amulet",
        instant: { xp: 120, passXp: 20 },
        buff: {id: "sv_buff_amulet", name: "Achimota Fortune Charm", category: "vendor_luck", stat_label: "+10% Wash Speed / −12% Heat", durationSecs: 3600, data: { launder_speed_pct: 0.1, heat_reduction_pct: 0.12 },},
      },
    ],
  },
};
export const STREET_VENDOR_OFFERING_MAP: Record<string, StreetVendorOffering> = Object.fromEntries(Object.values(STREET_VENDOR_ARCHETYPES).flatMap((arch) => arch.offerings.map((o) => [o.id, o])));
