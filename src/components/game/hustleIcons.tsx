import {
  Bike, Smartphone, Shirt, Fuel, Package, Coins, Home, Ship, Building2, Hammer, Edit3,
  Trash2, Droplets, Footprints, Palmtree, Ticket, Zap, Flame, FlaskConical, Factory, Disc,
  Truck, Trees, ShoppingBag, Wrench, Cpu, Shield, Banknote, Briefcase, Anchor, Gem, Server,
  Milestone, Landmark, Car, Dice5, Pickaxe, Globe, Utensils, Wine,
} from "lucide-react";

export const HUSTLE_ICONS: Record<string, any> = {
  shoes_shine: Footprints, water: Droplets, okada: Bike, fanice_cart: ShoppingBag, bofrot_stand: Utensils,
  traffic_hawker: Package, plastic_bottles: Trash2, phones: Smartphone, tailor_patch: Shirt,
  kejetia_kayo: Truck, scratch_cards: Ticket,
  coconuts: Palmtree, barber_trim: Edit3, lottery: Ticket, waakye_pot: Utensils, bet_slip_den: Dice5,
  scrap_wire: Zap, kenkey_smokehouse: Utensils, obroni_wawu: ShoppingBag, jerseys: Shirt,
  bike_wash: Droplets, battery_charge: Zap,
  charcoal: Flame, sobolo_brewery: FlaskConical, herbal: FlaskConical, kente_replica: Shirt,
  cassava: Factory, ewaste_smelt: Cpu, ice_block_plant: Droplets, tyres: Disc,
  suya_cattle: Utensils, trotro_dispatch: Truck, yam_barn: Package,
  fuel: Fuel, abossey_parts: Wrench, pirate_radio: Zap, scooter: Bike, akpeteshie_still: FlaskConical,
  sand: Truck, quarry_blasting: Pickaxe, chorkor_trawler: Ship, container: Package,
  sprinter_park: Truck, generator_diesel: Fuel,
  bitumen: Hammer, cement_block: Factory, timber: Trees, bush_casino: Dice5, cocoa: ShoppingBag,
  solar_battery_ring: Zap, gold: Coins, galamsey_pump: Pickaxe, shea_convoy: Truck,
  club_bottle_svc: Wine, vin_cloning: Wrench,
  scrap_metal: Wrench, cold_store_hub: Package, lux_car_yard: Car, estate: Home,
  pharma_diversion: FlaskConical, bonded_warehouse: Building2, cyber: Cpu, steel_rebar: Factory,
  rooftop_lounge: Wine, private_security: Shield, cash_in_transit: Truck,
  forex: Banknote, cargo_charter: Globe, import_broker: Briefcase, gold_assay_smelt: Coins,
  telecom_tower_cut: Server, offshore: Anchor, penthouse_deeds: Home, mercenary_armory: Shield,
  diamond: Gem, hydro_grid_tap: Zap, diplomatic_pouch: Briefcase,
  tech_monopoly: Server, volta_barge_fleet: Ship, toll_gate: Milestone, lithium_concession: Pickaxe,
  syndicate_bank: Landmark, offshore_tanker: Ship, cartel_terminal: Truck, gold_reserve_vault: Coins,
  satellite_uplink: Globe, sovereign_airstrip: Globe, port_cartel: Ship,
};

export const HUSTLE_COLORS: Record<string, string> = {
  okada: "#f5c518", phones: "#38bdf8", water: "#38bdf8", shoes_shine: "#d97706", coconuts: "#22c55e",
  lottery: "#facc15", scrap_wire: "#f59e0b", jerseys: "#a78bfa", charcoal: "#ef4444", herbal: "#10b981",
  cassava: "#eab308", tyres: "#71717a", fuel: "#f97316", scooter: "#38bdf8", sand: "#d97706",
  container: "#22c55e", bitumen: "#f59e0b", timber: "#16a34a", cocoa: "#b45309", gold: "#eab308",
  scrap_metal: "#94a3b8", estate: "#f472b6", cyber: "#38bdf8", private_security: "#ef4444",
  forex: "#10b981", import_broker: "#60a5fa", offshore: "#0284c7", diamond: "#ec4899",
  tech_monopoly: "#a855f7", toll_gate: "#f59e0b", syndicate_bank: "#eab308", cartel_terminal: "#f97316",
  port_cartel: "#60a5fa",
};

export const HustleIcon = ({ hid, className }: { hid?: string; className?: string }) => {
  const I = (hid && HUSTLE_ICONS[hid]) || Building2;
  return <I className={className} />;
};
