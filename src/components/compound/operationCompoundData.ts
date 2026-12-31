import { buildWallColliders, findGridPath, resolveCircleAABBCollision, type GridNavSpec } from "./gridNav";
import { WALL_T, type CollisionAABB, type FlatFloorKind, type FlatWallDef } from "./flatHQNav";
import { FRONT_MAP, HUSTLE_MAP } from "../../data/gameData";

export type VoxelLook = Record<string, any>;

export type StationPropKind =
  | "vault_door"
  | "counting_desk"
  | "medical_bed"
  | "pharmacy_rack"
  | "mixing_console"
  | "vocal_booth"
  | "camera_rig"
  | "stream_desk"
  | "pulpit_altar"
  | "server_rack"
  | "war_table"
  | "weapon_rack"
  | "casino_table"
  | "car_pedestal"
  | "exec_desk"
  | "cash_register"
  | "laundry_press"
  | "sparring_ring"
  | "crate_pallet"
  | "intel_archive"
  | "lounge_couch"
  | "tool_bench";

export type DecorPropKind =
  | "gold_pallet"
  | "deposit_bank"
  | "security_cam_pole"
  | "laser_stanchion"
  | "money_cart"
  | "iv_stand"
  | "ecg_monitor"
  | "privacy_screen"
  | "med_fridge"
  | "wheelchair"
  | "bio_bin"
  | "waiting_bench"
  | "speaker_tower"
  | "acoustic_rack"
  | "guitar_stand"
  | "vinyl_crate"
  | "drum_kit"
  | "synth_stand"
  | "ring_light"
  | "green_screen"
  | "vanity_mirror"
  | "softbox"
  | "velvet_stanchion"
  | "church_pew"
  | "candelabra"
  | "organ_stand"
  | "cable_rack"
  | "ac_unit"
  | "antenna_mast"
  | "burner_bin"
  | "sandbag_wall"
  | "ammo_crates"
  | "punching_bag"
  | "weight_rack"
  | "bunk_bed"
  | "gear_mannequin"
  | "target_stand"
  | "flag_banner"
  | "slot_machine"
  | "roulette_wheel"
  | "bar_counter"
  | "bar_stool"
  | "cocktail_table"
  | "display_pedestal"
  | "brass_scale"
  | "bookshelf"
  | "globe_stand"
  | "trophy_case"
  | "file_cabinet"
  | "leather_sofa"
  | "floor_lamp"
  | "car_display_mini"
  | "led_arch"
  | "market_stall"
  | "spice_sacks"
  | "oil_drum"
  | "clothes_rack"
  | "jollof_pot"
  | "barber_chair"
  | "carwash_hose"
  | "bakery_case"
  | "washer_stack"
  | "potted_palm"
  | "office_plant"
  | "coffee_station";

export type WallDecorKind =
  | "corkboard"
  | "tactical_map"
  | "ticker_screen"
  | "gold_records"
  | "acoustic_foam"
  | "stained_glass"
  | "cross_emblem"
  | "ecg_chart"
  | "red_cross_sign"
  | "neon_tube"
  | "neon_on_air"
  | "matrix_display"
  | "odds_board"
  | "radar_screen"
  | "dossier_wall"
  | "portrait_gallery"
  | "vanity_lights"
  | "crest_banner"
  | "showroom_logo"
  | "chalkboard"
  | "menu_board"
  | "mirror_panel";

export interface CompoundDecorProp {
  id: string;
  roomId: string;
  kind: DecorPropKind;
  x: number;
  z: number;
  rotY?: number;
  scale?: number;
  color?: string;
}

export interface CompoundWallDecor {
  id: string;
  roomId: string;
  kind: WallDecorKind;
  wall: "N" | "W" | "E";
  offset?: number;
  color?: string;
}

export interface CompoundRugDef {
  id: string;
  roomId: string;
  x: number;
  z: number;
  w: number;
  d: number;
  color: string;
  borderColor?: string;
  pattern?: "solid" | "runner" | "striped" | "hazard" | "ring";
}

export type QuickActionKind =
  | "vault_verify"
  | "vault_upgrade"
  | "medical_checkup"
  | "medical_bail_all"
  | "medical_stim"
  | "crew_train_cash"
  | "crew_bonus_clean"
  | "crew_bonus_dirty"
  | "plot_collect"
  | "plot_repair"
  | "plot_unlock"
  | "plot_complete_build"
  | "plot_rush_build"
  | "front_launder"
  | "front_collect_batch"
  | "front_repair"
  | "music_claim_ready"
  | "robbery_claim_ready"
  | "collect_all_plots"
  | "open_ledger";

export interface CompoundQuickAction {
  id: string;
  label: string;
  kind: QuickActionKind;
  accent?: "gold" | "emerald" | "cyan" | "rose" | "amber";
}

export interface OperationRoomDef {
  id: string;
  shortLabel: string;
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  floor: FlatFloorKind;
  wallColor: string;
  accentColor: string;
  lightColor?: string;
  lightIntensity?: number;
}

export interface CompoundStationDef {
  id: string;
  roomId: string;
  label: string;
  subtitle: string;
  propKind: StationPropKind;
  x: number;
  z: number;
  rotY?: number;
  standX: number;
  standZ: number;
  standRotY?: number;
  pose: "idle" | "work" | "guard" | "chill" | "combo";
  colliderHalfW?: number;
  colliderHalfD?: number;
  accentColor?: string;
  quickActions: CompoundQuickAction[];
}

export interface CompoundStaffProfile {
  id: string;
  name: string;
  role: string;
  homeStationId: string;
  look: VoxelLook;
  accentColor: string;
}

export interface OperationCompoundSpec {
  id: string;
  opKey: string;
  tier?: number;
  lotMode?: "compound" | "empty_lot" | "construction_lot";
  title: string;
  subtitle: string;
  neonSign: string;
  accentColor: string;
  shellVariant: "syndicate" | "dating";
  presetName?: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  pilasters: [number, number][];
  rooms: OperationRoomDef[];
  walls: FlatWallDef[];
  stations: CompoundStationDef[];
  decorProps?: CompoundDecorProp[];
  wallDecor?: CompoundWallDecor[];
  rugs?: CompoundRugDef[];
  staff: CompoundStaffProfile[];
  colliders: CollisionAABB[];
  grid: GridNavSpec;
  defaultLedgerLabel: string;
}

type FloorplanPreset =
  | "bunker_4"
  | "clinic_4"
  | "studio_4"
  | "broadcast_4"
  | "velvet_3"
  | "chapel_3"
  | "cyber_4"
  | "dojo_4"
  | "casino_3"
  | "exchange_3"
  | "accounting_3"
  | "citadel_5"
  | "showroom_3"
  | "market_3"
  | "bazaar_4"
  | "armory_3"
  | "academy_3"
  | "patron_3"
  | "barracks_4"
  | "crew_hq_4"
  | "intel_3"
  | "library_3"
  | "shop_2"
  | "front_2";

type DecorSlot =
  | "nw"
  | "ne"
  | "sw"
  | "se"
  | "n_mid"
  | "n_left"
  | "n_right"
  | "w_mid"
  | "w_north"
  | "w_south"
  | "e_mid"
  | "e_north"
  | "e_south"
  | "s_left"
  | "s_right"
  | "center_south"
  | "aisle_l1"
  | "aisle_r1"
  | "aisle_l2"
  | "aisle_r2";

interface DecorItemTpl {
  roomIdx: number;
  kind: DecorPropKind;
  slot: DecorSlot;
  rotY?: number;
  scale?: number;
  color?: string;
}

interface WallDecorItemTpl {
  roomIdx: number;
  kind: WallDecorKind;
  wall: "N" | "W" | "E";
  offset?: number;
  color?: string;
}

interface RugItemTpl {
  roomIdx: number;
  kind?: "solid" | "runner" | "striped" | "hazard" | "ring";
  color: string;
  borderColor?: string;
  wRatio?: number;
  dRatio?: number;
  xOffset?: number;
  zOffset?: number;
}

interface BlueprintTemplate {
  opKey: string;
  tier?: number;
  title: string;
  subtitle: string;
  neonSign: string;
  accentColor: string;
  shellVariant: "syndicate" | "dating";
  preset: FloorplanPreset;
  customGeom?: PresetGeomDef;
  presetNameOverride?: string;
  floors: FlatFloorKind[];
  wallTint: string;
  roomLabels: string[];
  lightColor?: string;
  lightIntensity?: number;
  glassInterior?: boolean;
  stations: Array<{
    id: string;
    roomIdx: number;
    slot: "center" | "back" | "side_l" | "side_r";
    label: string;
    subtitle: string;
    propKind: StationPropKind;
    pose: "idle" | "work" | "guard" | "chill" | "combo";
    quickActions: CompoundQuickAction[];
  }>;
  decor?: DecorItemTpl[];
  wallDecor?: WallDecorItemTpl[];
  rugs?: RugItemTpl[];
  staff: Array<{
    name: string;
    role: string;
    stationIdx: number;
    skin: string;
    top: string;
    pants: string;
    shoes: string;
    hat?: string;
  }>;
  defaultLedgerLabel: string;
}

interface PresetGeomDef {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  pilasters: [number, number][];
  roomRects: Array<{ id: string; x1: number; x2: number; z1: number; z2: number }>;
  buildWalls: (wallTint: string, glassInterior: boolean) => FlatWallDef[];
}

const PRESET_GEOM: Record<FloorplanPreset, PresetGeomDef> = {
  // 1. Fortified 4-room vault bunker with airlock corridor
  bunker_4: {
    bounds: { minX: -10.5, maxX: 10.5, minZ: -5.5, maxZ: 5.5 },
    pilasters: [
      [-10.5, -5.5], [-3.0, -5.5], [3.5, -5.5], [10.5, -5.5],
      [-10.5, 5.5], [-3.0, 5.5], [3.5, 5.5], [10.5, 5.5],
    ],
    roomRects: [
      { id: "steel_vault", x1: -10.5, x2: -3.0, z1: -5.5, z2: 5.5 },
      { id: "airlock_corridor", x1: -3.0, x2: 3.5, z1: -5.5, z2: -1.0 },
      { id: "counting_floor", x1: -3.0, x2: 3.5, z1: -1.0, z2: 5.5 },
      { id: "guard_barracks", x1: 3.5, x2: 10.5, z1: -5.5, z2: 5.5 },
    ],
    buildWalls: (c, g) => [
      { id: "ext_n", axis: "H", fixed: -5.5, a: -10.5, b: 10.5, side: "N", color: c, hasBarbedWire: true, hasZincPatch: true },
      { id: "ext_s", axis: "H", fixed: 5.5, a: -10.5, b: 10.5, side: "S", color: c, doors: [{ id: "main_entry", pos: 0.25, width: 2.0, style: "vault_heavy" }] },
      { id: "ext_w", axis: "V", fixed: -10.5, a: -5.5, b: 5.5, side: "W", color: c, hasBarbedWire: true },
      { id: "ext_e", axis: "V", fixed: 10.5, a: -5.5, b: 5.5, side: "E", color: c, hasBarbedWire: true, hasWindow: true },
      { id: "int_l", axis: "V", fixed: -3.0, a: -5.5, b: 5.5, side: "INT", color: c, doors: [{ id: "d_vault_air", pos: -3.1, width: 1.7, style: "vault_heavy" }, { id: "d_vault_cnt", pos: 2.5, width: 1.7, style: "vault_heavy" }] },
      { id: "int_r", axis: "V", fixed: 3.5, a: -5.5, b: 5.5, side: "INT", color: c, hasGlassPartition: g, doors: [{ id: "d_sec_air", pos: -3.1, width: 1.7, style: "metal_grille" }, { id: "d_sec_cnt", pos: 2.5, width: 1.7, style: "open_arch" }] },
      { id: "int_mid", axis: "H", fixed: -1.0, a: -3.0, b: 3.5, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_air_cnt", pos: 0.25, width: 1.8, style: "metal_grille" }] },
    ],
  },

  // 2. Medical 4-quadrant clinic (deep rooms)
  clinic_4: {
    bounds: { minX: -10.0, maxX: 10.0, minZ: -6.0, maxZ: 5.5 },
    pilasters: [
      [-10.0, -6.0], [0.5, -6.0], [10.0, -6.0],
      [-10.0, 5.5], [0.5, 5.5], [10.0, 5.5],
    ],
    roomRects: [
      { id: "trauma_ward", x1: -10.0, x2: 0.5, z1: -6.0, z2: 0.2 },
      { id: "recovery_bay", x1: -10.0, x2: 0.5, z1: 0.2, z2: 5.5 },
      { id: "pharmacy_lab", x1: 0.5, x2: 10.0, z1: -6.0, z2: -0.2 },
      { id: "triage_lobby", x1: 0.5, x2: 10.0, z1: -0.2, z2: 5.5 },
    ],
    buildWalls: (c, g) => [
      { id: "ext_n", axis: "H", fixed: -6.0, a: -10.0, b: 10.0, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 5.5, a: -10.0, b: 10.0, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: 5.2, width: 2.1, style: "open_arch" }] },
      { id: "ext_w", axis: "V", fixed: -10.0, a: -6.0, b: 5.5, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 10.0, a: -6.0, b: 5.5, side: "E", color: c, hasWindow: true },
      { id: "int_v", axis: "V", fixed: 0.5, a: -6.0, b: 5.5, side: "INT", color: c, hasGlassPartition: g, doors: [{ id: "d_tw_ph", pos: -2.8, width: 1.8, style: "open_arch" }, { id: "d_rec_tri", pos: 2.9, width: 1.8, style: "open_arch" }] },
      { id: "int_hw", axis: "H", fixed: 0.2, a: -10.0, b: 0.5, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_tw_rec", pos: -4.6, width: 1.8, style: "open_arch" }] },
      { id: "int_he", axis: "H", fixed: -0.2, a: 0.5, b: 10.0, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_ph_tri", pos: 5.2, width: 1.8, style: "hinged_wood" }] },
    ],
  },

  // 3. Music studio 4-room asymmetric wrap (live tracking + control + iso booth + wide VIP lounge)
  studio_4: {
    bounds: { minX: -10.5, maxX: 10.5, minZ: -5.5, maxZ: 5.5 },
    pilasters: [
      [-10.5, -5.5], [-1.5, -5.5], [4.5, -5.5], [10.5, -5.5],
      [-10.5, 5.5], [-1.5, 5.5], [10.5, 5.5],
    ],
    roomRects: [
      { id: "live_stage", x1: -10.5, x2: -1.5, z1: -5.5, z2: 1.0 },
      { id: "control_room", x1: -1.5, x2: 4.5, z1: -5.5, z2: 1.0 },
      { id: "vocal_booth", x1: 4.5, x2: 10.5, z1: -5.5, z2: 1.0 },
      { id: "artist_lounge", x1: -10.5, x2: 10.5, z1: 1.0, z2: 5.5 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.5, a: -10.5, b: 10.5, side: "N", color: c },
      { id: "ext_s", axis: "H", fixed: 5.5, a: -10.5, b: 10.5, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: 0.0, width: 2.2, style: "hinged_wood" }] },
      { id: "ext_w", axis: "V", fixed: -10.5, a: -5.5, b: 5.5, side: "W", color: c },
      { id: "ext_e", axis: "V", fixed: 10.5, a: -5.5, b: 5.5, side: "E", color: c, hasWindow: true },
      { id: "int_vl", axis: "V", fixed: -1.5, a: -5.5, b: 1.0, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_live_ctrl", pos: -2.0, width: 1.7, style: "open_arch" }] },
      { id: "int_vr", axis: "V", fixed: 4.5, a: -5.5, b: 1.0, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_ctrl_vox", pos: -2.0, width: 1.6, style: "hinged_wood" }] },
      { id: "int_h", axis: "H", fixed: 1.0, a: -10.5, b: 10.5, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_stage_lng", pos: -6.0, width: 1.9, style: "open_arch" }, { id: "d_ctrl_lng", pos: 1.5, width: 1.8, style: "open_arch" }, { id: "d_vox_lng", pos: 7.5, width: 1.6, style: "hinged_wood" }] },
    ],
  },

  // 4. Broadcast house L-stage + editing + comms + green room
  broadcast_4: {
    bounds: { minX: -10.0, maxX: 10.0, minZ: -6.0, maxZ: 5.0 },
    pilasters: [
      [-10.0, -6.0], [2.0, -6.0], [10.0, -6.0],
      [-10.0, 5.0], [2.0, 5.0], [10.0, 5.0],
    ],
    roomRects: [
      { id: "broadcast_stage", x1: -10.0, x2: 2.0, z1: -6.0, z2: 0.4 },
      { id: "edit_suite", x1: 2.0, x2: 10.0, z1: -6.0, z2: -0.6 },
      { id: "comms_nook", x1: 2.0, x2: 10.0, z1: -0.6, z2: 5.0 },
      { id: "green_room", x1: -10.0, x2: 2.0, z1: 0.4, z2: 5.0 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -6.0, a: -10.0, b: 10.0, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 5.0, a: -10.0, b: 10.0, side: "S", color: c, doors: [{ id: "main_entry", pos: -4.2, width: 2.1, style: "hinged_wood" }] },
      { id: "ext_w", axis: "V", fixed: -10.0, a: -6.0, b: 5.0, side: "W", color: c },
      { id: "ext_e", axis: "V", fixed: 10.0, a: -6.0, b: 5.0, side: "E", color: c, hasWindow: true },
      { id: "int_v", axis: "V", fixed: 2.0, a: -6.0, b: 5.0, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_st_ed", pos: -3.0, width: 1.8, style: "open_arch" }, { id: "d_gr_cm", pos: 2.8, width: 1.8, style: "open_arch" }] },
      { id: "int_hl", axis: "H", fixed: 0.4, a: -10.0, b: 2.0, side: "INT", color: c, doors: [{ id: "d_st_gr", pos: -4.0, width: 1.9, style: "open_arch" }] },
      { id: "int_hr", axis: "H", fixed: -0.6, a: 2.0, b: 10.0, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_ed_cm", pos: 6.0, width: 1.7, style: "open_arch" }] },
    ],
  },

  // 5. Intimate 3-room velvet set (wide neon set + vanity suite + private VIP lounge)
  velvet_3: {
    bounds: { minX: -9.5, maxX: 9.5, minZ: -5.0, maxZ: 5.0 },
    pilasters: [
      [-9.5, -5.0], [1.5, -5.0], [9.5, -5.0],
      [-9.5, 5.0], [1.5, 5.0], [9.5, 5.0],
    ],
    roomRects: [
      { id: "neon_set", x1: -9.5, x2: 1.5, z1: -5.0, z2: 5.0 },
      { id: "vanity_suite", x1: 1.5, x2: 9.5, z1: -5.0, z2: -0.2 },
      { id: "vip_lounge", x1: 1.5, x2: 9.5, z1: -0.2, z2: 5.0 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.0, a: -9.5, b: 9.5, side: "N", color: c },
      { id: "ext_s", axis: "H", fixed: 5.0, a: -9.5, b: 9.5, side: "S", color: c, doors: [{ id: "main_entry", pos: -4.0, width: 2.0, style: "hinged_wood" }] },
      { id: "ext_w", axis: "V", fixed: -9.5, a: -5.0, b: 5.0, side: "W", color: c },
      { id: "ext_e", axis: "V", fixed: 9.5, a: -5.0, b: 5.0, side: "E", color: c, hasWindow: true },
      { id: "int_v", axis: "V", fixed: 1.5, a: -5.0, b: 5.0, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_van", pos: -2.4, width: 1.7, style: "open_arch" }, { id: "d_vip", pos: 2.5, width: 1.7, style: "open_arch" }] },
      { id: "int_h", axis: "H", fixed: -0.2, a: 1.5, b: 9.5, side: "INT", color: c, doors: [{ id: "d_vv", pos: 5.5, width: 1.6, style: "hinged_wood" }] },
    ],
  },

  // 6. Vertical cathedral-style 3-room mega-chapel (deep north sanctuary nave + choir + tithe vault)
  chapel_3: {
    bounds: { minX: -9.0, maxX: 9.0, minZ: -6.5, maxZ: 6.0 },
    pilasters: [
      [-9.0, -6.5], [-3.0, -6.5], [3.0, -6.5], [9.0, -6.5],
      [-9.0, 1.2], [9.0, 1.2],
      [-9.0, 6.0], [0.0, 6.0], [9.0, 6.0],
    ],
    roomRects: [
      { id: "sanctuary_nave", x1: -9.0, x2: 9.0, z1: -6.5, z2: 1.2 },
      { id: "choir_alcove", x1: -9.0, x2: 0.0, z1: 1.2, z2: 6.0 },
      { id: "tithe_study", x1: 0.0, x2: 9.0, z1: 1.2, z2: 6.0 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -6.5, a: -9.0, b: 9.0, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 6.0, a: -9.0, b: 9.0, side: "S", color: c, doors: [{ id: "main_entry", pos: -4.5, width: 2.2, style: "open_arch" }] },
      { id: "ext_w", axis: "V", fixed: -9.0, a: -6.5, b: 6.0, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 9.0, a: -6.5, b: 6.0, side: "E", color: c, hasWindow: true },
      { id: "int_h", axis: "H", fixed: 1.2, a: -9.0, b: 9.0, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_nave_ch", pos: -4.5, width: 2.2, style: "open_arch" }, { id: "d_nave_ti", pos: 4.5, width: 1.8, style: "hinged_wood" }] },
      { id: "int_v", axis: "V", fixed: 0.0, a: 1.2, b: 6.0, side: "INT", color: c, doors: [{ id: "d_ch_ti", pos: 3.6, width: 1.6, style: "hinged_wood" }] },
    ],
  },

  // 7. Cyber bunker 4-room (cold-aisle server farm spanning north + 3 southern pods)
  cyber_4: {
    bounds: { minX: -10.5, maxX: 10.5, minZ: -5.5, maxZ: 5.5 },
    pilasters: [
      [-10.5, -5.5], [-3.5, -5.5], [3.5, -5.5], [10.5, -5.5],
      [-10.5, 5.5], [-3.5, 5.5], [3.5, 5.5], [10.5, 5.5],
    ],
    roomRects: [
      { id: "server_farm", x1: -10.5, x2: 10.5, z1: -5.5, z2: -0.6 },
      { id: "hacker_deck", x1: -10.5, x2: -3.5, z1: -0.6, z2: 5.5 },
      { id: "burner_bay", x1: -3.5, x2: 3.5, z1: -0.6, z2: 5.5 },
      { id: "hardware_bench", x1: 3.5, x2: 10.5, z1: -0.6, z2: 5.5 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.5, a: -10.5, b: 10.5, side: "N", color: c, hasBarbedWire: true },
      { id: "ext_s", axis: "H", fixed: 5.5, a: -10.5, b: 10.5, side: "S", color: c, doors: [{ id: "main_entry", pos: 0.0, width: 2.0, style: "metal_grille" }] },
      { id: "ext_w", axis: "V", fixed: -10.5, a: -5.5, b: 5.5, side: "W", color: c, hasBarbedWire: true },
      { id: "ext_e", axis: "V", fixed: 10.5, a: -5.5, b: 5.5, side: "E", color: c, hasWindow: true },
      { id: "int_h", axis: "H", fixed: -0.6, a: -10.5, b: 10.5, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_sf_hk", pos: -7.0, width: 1.7, style: "open_arch" }, { id: "d_sf_bn", pos: 0.0, width: 1.8, style: "metal_grille" }, { id: "d_sf_hw", pos: 7.0, width: 1.7, style: "open_arch" }] },
      { id: "int_v1", axis: "V", fixed: -3.5, a: -0.6, b: 5.5, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_hk_bn", pos: 2.6, width: 1.7, style: "open_arch" }] },
      { id: "int_v2", axis: "V", fixed: 3.5, a: -0.6, b: 5.5, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_bn_hw", pos: 2.6, width: 1.7, style: "open_arch" }] },
    ],
  },

  // 8. Tactical 4-room dojo & ambush den
  dojo_4: {
    bounds: { minX: -10.0, maxX: 10.0, minZ: -6.0, maxZ: 6.0 },
    pilasters: [
      [-10.0, -6.0], [-0.5, -6.0], [10.0, -6.0],
      [-10.0, 6.0], [-0.5, 6.0], [10.0, 6.0],
    ],
    roomRects: [
      { id: "war_room", x1: -10.0, x2: -0.5, z1: -6.0, z2: 0.0 },
      { id: "shadow_armory", x1: -0.5, x2: 10.0, z1: -6.0, z2: -0.8 },
      { id: "combat_ring", x1: -10.0, x2: -0.5, z1: 0.0, z2: 6.0 },
      { id: "briefing_bay", x1: -0.5, x2: 10.0, z1: -0.8, z2: 6.0 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -6.0, a: -10.0, b: 10.0, side: "N", color: c, hasBarbedWire: true },
      { id: "ext_s", axis: "H", fixed: 6.0, a: -10.0, b: 10.0, side: "S", color: c, doors: [{ id: "main_entry", pos: 4.8, width: 2.2, style: "metal_grille" }] },
      { id: "ext_w", axis: "V", fixed: -10.0, a: -6.0, b: 6.0, side: "W", color: c, hasBarbedWire: true },
      { id: "ext_e", axis: "V", fixed: 10.0, a: -6.0, b: 6.0, side: "E", color: c, hasZincPatch: true },
      { id: "int_v", axis: "V", fixed: -0.5, a: -6.0, b: 6.0, side: "INT", color: c, doors: [{ id: "d_wr_sa", pos: -3.2, width: 1.8, style: "metal_grille" }, { id: "d_cr_bb", pos: 3.0, width: 2.0, style: "open_arch" }] },
      { id: "int_hl", axis: "H", fixed: 0.0, a: -10.0, b: -0.5, side: "INT", color: c, doors: [{ id: "d_wr_cr", pos: -5.2, width: 1.9, style: "open_arch" }] },
      { id: "int_hr", axis: "H", fixed: -0.8, a: -0.5, b: 10.0, side: "INT", color: c, doors: [{ id: "d_sa_bb", pos: 4.8, width: 1.8, style: "metal_grille" }] },
    ],
  },

  // 9. Wide casino gaming hall + high-roller lounge + cashier cage
  casino_3: {
    bounds: { minX: -10.0, maxX: 10.0, minZ: -5.2, maxZ: 5.2 },
    pilasters: [
      [-10.0, -5.2], [2.5, -5.2], [10.0, -5.2],
      [-10.0, 5.2], [2.5, 5.2], [10.0, 5.2],
    ],
    roomRects: [
      { id: "gaming_floor", x1: -10.0, x2: 2.5, z1: -5.2, z2: 5.2 },
      { id: "high_roller", x1: 2.5, x2: 10.0, z1: -5.2, z2: 0.0 },
      { id: "cashier_cage", x1: 2.5, x2: 10.0, z1: 0.0, z2: 5.2 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.2, a: -10.0, b: 10.0, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 5.2, a: -10.0, b: 10.0, side: "S", color: c, doors: [{ id: "main_entry", pos: -3.7, width: 2.2, style: "open_arch" }] },
      { id: "ext_w", axis: "V", fixed: -10.0, a: -5.2, b: 5.2, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 10.0, a: -5.2, b: 5.2, side: "E", color: c, hasBarbedWire: true },
      { id: "int_v", axis: "V", fixed: 2.5, a: -5.2, b: 5.2, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_hr", pos: -2.6, width: 1.9, style: "open_arch" }, { id: "d_cage", pos: 2.6, width: 1.6, style: "metal_grille" }] },
      { id: "int_h", axis: "H", fixed: 0.0, a: 2.5, b: 10.0, side: "INT", color: c, doors: [{ id: "d_hr_cage", pos: 6.2, width: 1.5, style: "metal_grille" }] },
    ],
  },

  // 10. Exchange floor (broad trading pit north + ticker gallery + assay vault)
  exchange_3: {
    bounds: { minX: -9.8, maxX: 9.8, minZ: -5.4, maxZ: 5.4 },
    pilasters: [
      [-9.8, -5.4], [0.2, -5.4], [9.8, -5.4],
      [-9.8, 5.4], [0.2, 5.4], [9.8, 5.4],
    ],
    roomRects: [
      { id: "trading_pit", x1: -9.8, x2: 9.8, z1: -5.4, z2: 0.4 },
      { id: "ticker_gallery", x1: -9.8, x2: 0.2, z1: 0.4, z2: 5.4 },
      { id: "assay_vault", x1: 0.2, x2: 9.8, z1: 0.4, z2: 5.4 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.4, a: -9.8, b: 9.8, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 5.4, a: -9.8, b: 9.8, side: "S", color: c, doors: [{ id: "main_entry", pos: -4.8, width: 2.1, style: "hinged_wood" }] },
      { id: "ext_w", axis: "V", fixed: -9.8, a: -5.4, b: 5.4, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 9.8, a: -5.4, b: 5.4, side: "E", color: c, hasBarbedWire: true },
      { id: "int_h", axis: "H", fixed: 0.4, a: -9.8, b: 9.8, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_pit_tk", pos: -4.8, width: 2.0, style: "open_arch" }, { id: "d_pit_av", pos: 5.0, width: 1.7, style: "vault_heavy" }] },
      { id: "int_v", axis: "V", fixed: 0.2, a: 0.4, b: 5.4, side: "INT", color: c, doors: [{ id: "d_tk_av", pos: 2.9, width: 1.6, style: "metal_grille" }] },
    ],
  },

  // 11. Executive accounting suite (audit hall + CPA office + ledger archive vault)
  accounting_3: {
    bounds: { minX: -9.0, maxX: 9.0, minZ: -5.0, maxZ: 5.0 },
    pilasters: [
      [-9.0, -5.0], [-0.5, -5.0], [9.0, -5.0],
      [-9.0, 5.0], [-0.5, 5.0], [9.0, 5.0],
    ],
    roomRects: [
      { id: "audit_floor", x1: -9.0, x2: -0.5, z1: -5.0, z2: 5.0 },
      { id: "cpa_office", x1: -0.5, x2: 9.0, z1: -5.0, z2: 0.0 },
      { id: "ledger_archive", x1: -0.5, x2: 9.0, z1: 0.0, z2: 5.0 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.0, a: -9.0, b: 9.0, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 5.0, a: -9.0, b: 9.0, side: "S", color: c, doors: [{ id: "main_entry", pos: -4.8, width: 2.0, style: "hinged_wood" }] },
      { id: "ext_w", axis: "V", fixed: -9.0, a: -5.0, b: 5.0, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 9.0, a: -5.0, b: 5.0, side: "E", color: c, hasWindow: true },
      { id: "int_v", axis: "V", fixed: -0.5, a: -5.0, b: 5.0, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_cpa", pos: -2.4, width: 1.7, style: "hinged_wood" }, { id: "d_arc", pos: 2.6, width: 1.6, style: "vault_heavy" }] },
      { id: "int_h", axis: "H", fixed: 0.0, a: -0.5, b: 9.0, side: "INT", color: c, doors: [{ id: "d_cpa_arc", pos: 4.3, width: 1.6, style: "hinged_wood" }] },
    ],
  },

  // 12. Grand 5-room Area Don Citadel
  citadel_5: {
    bounds: { minX: -11.0, maxX: 11.0, minZ: -6.0, maxZ: 6.0 },
    pilasters: [
      [-11.0, -6.0], [-4.0, -6.0], [4.0, -6.0], [11.0, -6.0],
      [-11.0, 0.2], [11.0, 0.2],
      [-11.0, 6.0], [0.0, 6.0], [11.0, 6.0],
    ],
    roomRects: [
      { id: "tribute_gallery", x1: -11.0, x2: -4.0, z1: -6.0, z2: 0.2 },
      { id: "throne_hall", x1: -4.0, x2: 4.0, z1: -6.0, z2: 0.2 },
      { id: "enforcer_armory", x1: 4.0, x2: 11.0, z1: -6.0, z2: 0.2 },
      { id: "war_planning", x1: -11.0, x2: 0.0, z1: 0.2, z2: 6.0 },
      { id: "armored_gatehouse", x1: 0.0, x2: 11.0, z1: 0.2, z2: 6.0 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -6.0, a: -11.0, b: 11.0, side: "N", color: c, hasBarbedWire: true, hasZincPatch: true },
      { id: "ext_s", axis: "H", fixed: 6.0, a: -11.0, b: 11.0, side: "S", color: c, hasBarbedWire: true, doors: [{ id: "main_entry", pos: 5.5, width: 2.3, style: "vault_heavy" }] },
      { id: "ext_w", axis: "V", fixed: -11.0, a: -6.0, b: 6.0, side: "W", color: c, hasBarbedWire: true },
      { id: "ext_e", axis: "V", fixed: 11.0, a: -6.0, b: 6.0, side: "E", color: c, hasBarbedWire: true },
      { id: "int_h", axis: "H", fixed: 0.2, a: -11.0, b: 11.0, side: "INT", color: c, doors: [{ id: "d_tg_wp", pos: -7.5, width: 1.8, style: "open_arch" }, { id: "d_th_wp", pos: -1.8, width: 1.8, style: "open_arch" }, { id: "d_th_ag", pos: 2.0, width: 1.8, style: "open_arch" }, { id: "d_ea_ag", pos: 7.5, width: 1.7, style: "metal_grille" }] },
      { id: "int_vl", axis: "V", fixed: -4.0, a: -6.0, b: 0.2, side: "INT", color: c, doors: [{ id: "d_tg_th", pos: -2.8, width: 1.8, style: "open_arch" }] },
      { id: "int_vr", axis: "V", fixed: 4.0, a: -6.0, b: 0.2, side: "INT", color: c, doors: [{ id: "d_th_ea", pos: -2.8, width: 1.7, style: "metal_grille" }] },
      { id: "int_vb", axis: "V", fixed: 0.0, a: 0.2, b: 6.0, side: "INT", color: c, doors: [{ id: "d_wp_ag", pos: 3.1, width: 2.0, style: "open_arch" }] },
    ],
  },

  // 13. Luxury glass showroom atrium + concierge + detailing bay
  showroom_3: {
    bounds: { minX: -10.5, maxX: 10.5, minZ: -5.2, maxZ: 5.2 },
    pilasters: [
      [-10.5, -5.2], [3.0, -5.2], [10.5, -5.2],
      [-10.5, 5.2], [3.0, 5.2], [10.5, 5.2],
    ],
    roomRects: [
      { id: "turntable_atrium", x1: -10.5, x2: 3.0, z1: -5.2, z2: 5.2 },
      { id: "vip_concierge", x1: 3.0, x2: 10.5, z1: -5.2, z2: 0.0 },
      { id: "detailing_bay", x1: 3.0, x2: 10.5, z1: 0.0, z2: 5.2 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.2, a: -10.5, b: 10.5, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 5.2, a: -10.5, b: 10.5, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: -3.8, width: 2.6, style: "open_arch" }] },
      { id: "ext_w", axis: "V", fixed: -10.5, a: -5.2, b: 5.2, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 10.5, a: -5.2, b: 5.2, side: "E", color: c, hasWindow: true },
      { id: "int_v", axis: "V", fixed: 3.0, a: -5.2, b: 5.2, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_vip", pos: -2.6, width: 1.9, style: "open_arch" }, { id: "d_det", pos: 2.6, width: 2.0, style: "open_arch" }] },
      { id: "int_h", axis: "H", fixed: 0.0, a: 3.0, b: 10.5, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_vd", pos: 6.7, width: 1.7, style: "open_arch" }] },
    ],
  },

  // 14. Underground black market arcade (open front + dealer counter + contraband bay)
  market_3: {
    bounds: { minX: -9.5, maxX: 9.5, minZ: -5.2, maxZ: 5.0 },
    pilasters: [
      [-9.5, -5.2], [0.0, -5.2], [9.5, -5.2],
      [-9.5, 5.0], [9.5, 5.0],
    ],
    roomRects: [
      { id: "dealer_counter", x1: -9.5, x2: 0.0, z1: -5.2, z2: 0.4 },
      { id: "contraband_bay", x1: 0.0, x2: 9.5, z1: -5.2, z2: 0.4 },
      { id: "stall_arcade", x1: -9.5, x2: 9.5, z1: 0.4, z2: 5.0 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.2, a: -9.5, b: 9.5, side: "N", color: c, hasZincPatch: true, hasBarbedWire: true },
      { id: "ext_s", axis: "H", fixed: 5.0, a: -9.5, b: 9.5, side: "S", color: c, doors: [{ id: "main_entry", pos: 0.0, width: 2.6, style: "open_arch" }] },
      { id: "ext_w", axis: "V", fixed: -9.5, a: -5.2, b: 5.0, side: "W", color: c, hasZincPatch: true },
      { id: "ext_e", axis: "V", fixed: 9.5, a: -5.2, b: 5.0, side: "E", color: c, hasBarbedWire: true },
      { id: "int_h", axis: "H", fixed: 0.4, a: -9.5, b: 9.5, side: "INT", color: c, doors: [{ id: "d_dc_sa", pos: -4.8, width: 2.0, style: "metal_grille" }, { id: "d_cb_sa", pos: 4.8, width: 2.0, style: "open_arch" }] },
      { id: "int_v", axis: "V", fixed: 0.0, a: -5.2, b: 0.4, side: "INT", color: c, doors: [{ id: "d_dc_cb", pos: -2.4, width: 1.7, style: "metal_grille" }] },
    ],
  },

  // 15. Open-air 4-stall trade market bazaar grid
  bazaar_4: {
    bounds: { minX: -10.0, maxX: 10.0, minZ: -5.5, maxZ: 5.5 },
    pilasters: [
      [-10.0, -5.5], [0.0, -5.5], [10.0, -5.5],
      [-10.0, 0.0], [10.0, 0.0],
      [-10.0, 5.5], [0.0, 5.5], [10.0, 5.5],
    ],
    roomRects: [
      { id: "spice_arcade", x1: -10.0, x2: 0.0, z1: -5.5, z2: 0.0 },
      { id: "broker_stall", x1: 0.0, x2: 10.0, z1: -5.5, z2: 0.0 },
      { id: "goods_alley", x1: -10.0, x2: 0.0, z1: 0.0, z2: 5.5 },
      { id: "bulk_cargo", x1: 0.0, x2: 10.0, z1: 0.0, z2: 5.5 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.5, a: -10.0, b: 10.0, side: "N", color: c, hasWindow: true, hasZincPatch: true },
      { id: "ext_s", axis: "H", fixed: 5.5, a: -10.0, b: 10.0, side: "S", color: c, doors: [{ id: "entry_w", pos: -5.0, width: 2.3, style: "open_arch" }, { id: "entry_e", pos: 5.0, width: 2.3, style: "open_arch" }] },
      { id: "ext_w", axis: "V", fixed: -10.0, a: -5.5, b: 5.5, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 10.0, a: -5.5, b: 5.5, side: "E", color: c, hasZincPatch: true },
      { id: "int_h", axis: "H", fixed: 0.0, a: -10.0, b: 10.0, side: "INT", color: c, doors: [{ id: "d_nw_sw", pos: -5.0, width: 2.2, style: "open_arch" }, { id: "d_ne_se", pos: 5.0, width: 2.2, style: "open_arch" }] },
      { id: "int_v", axis: "V", fixed: 0.0, a: -5.5, b: 5.5, side: "INT", color: c, doors: [{ id: "d_nw_ne", pos: -2.7, width: 2.0, style: "open_arch" }, { id: "d_sw_se", pos: 2.8, width: 2.0, style: "open_arch" }] },
    ],
  },

  // 16. Tactical armory & locker (wide weapon gallery + fitting room + gear workshop)
  armory_3: {
    bounds: { minX: -9.2, maxX: 9.2, minZ: -5.2, maxZ: 5.2 },
    pilasters: [
      [-9.2, -5.2], [0.0, -5.2], [9.2, -5.2],
      [-9.2, 5.2], [0.0, 5.2], [9.2, 5.2],
    ],
    roomRects: [
      { id: "weapon_gallery", x1: -9.2, x2: 9.2, z1: -5.2, z2: -0.2 },
      { id: "fitting_room", x1: -9.2, x2: 0.0, z1: -0.2, z2: 5.2 },
      { id: "gear_workshop", x1: 0.0, x2: 9.2, z1: -0.2, z2: 5.2 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.2, a: -9.2, b: 9.2, side: "N", color: c, hasBarbedWire: true },
      { id: "ext_s", axis: "H", fixed: 5.2, a: -9.2, b: 9.2, side: "S", color: c, doors: [{ id: "main_entry", pos: -4.6, width: 2.0, style: "metal_grille" }] },
      { id: "ext_w", axis: "V", fixed: -9.2, a: -5.2, b: 5.2, side: "W", color: c, hasZincPatch: true },
      { id: "ext_e", axis: "V", fixed: 9.2, a: -5.2, b: 5.2, side: "E", color: c, hasWindow: true },
      { id: "int_h", axis: "H", fixed: -0.2, a: -9.2, b: 9.2, side: "INT", color: c, doors: [{ id: "d_wg_fit", pos: -4.6, width: 1.9, style: "open_arch" }, { id: "d_wg_ws", pos: 4.6, width: 1.9, style: "open_arch" }] },
      { id: "int_v", axis: "V", fixed: 0.0, a: -0.2, b: 5.2, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_fit_ws", pos: 2.5, width: 1.7, style: "hinged_wood" }] },
    ],
  },

  // 17. Training academy (tall sparring floor + classroom study + archive)
  academy_3: {
    bounds: { minX: -9.4, maxX: 9.4, minZ: -5.6, maxZ: 5.6 },
    pilasters: [
      [-9.4, -5.6], [1.6, -5.6], [9.4, -5.6],
      [-9.4, 5.6], [1.6, 5.6], [9.4, 5.6],
    ],
    roomRects: [
      { id: "drill_floor", x1: -9.4, x2: 1.6, z1: -5.6, z2: 5.6 },
      { id: "tactical_study", x1: 1.6, x2: 9.4, z1: -5.6, z2: 0.0 },
      { id: "mastery_archive", x1: 1.6, x2: 9.4, z1: 0.0, z2: 5.6 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.6, a: -9.4, b: 9.4, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 5.6, a: -9.4, b: 9.4, side: "S", color: c, doors: [{ id: "main_entry", pos: -3.9, width: 2.1, style: "open_arch" }] },
      { id: "ext_w", axis: "V", fixed: -9.4, a: -5.6, b: 5.6, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 9.4, a: -5.6, b: 5.6, side: "E", color: c, hasWindow: true },
      { id: "int_v", axis: "V", fixed: 1.6, a: -5.6, b: 5.6, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_df_ts", pos: -2.8, width: 1.8, style: "open_arch" }, { id: "d_df_ma", pos: 2.8, width: 1.8, style: "hinged_wood" }] },
      { id: "int_h", axis: "H", fixed: 0.0, a: 1.6, b: 9.4, side: "INT", color: c, doors: [{ id: "d_ts_ma", pos: 5.5, width: 1.6, style: "open_arch" }] },
    ],
  },

  // 18. Big Man patronage mansion suite (cigar parlor + deal salon + private study)
  patron_3: {
    bounds: { minX: -9.2, maxX: 9.2, minZ: -5.0, maxZ: 5.2 },
    pilasters: [
      [-9.2, -5.0], [0.8, -5.0], [9.2, -5.0],
      [-9.2, 5.2], [0.8, 5.2], [9.2, 5.2],
    ],
    roomRects: [
      { id: "cigar_parlor", x1: -9.2, x2: 0.8, z1: -5.0, z2: 5.2 },
      { id: "deal_salon", x1: 0.8, x2: 9.2, z1: -5.0, z2: 0.2 },
      { id: "private_study", x1: 0.8, x2: 9.2, z1: 0.2, z2: 5.2 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.0, a: -9.2, b: 9.2, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 5.2, a: -9.2, b: 9.2, side: "S", color: c, doors: [{ id: "main_entry", pos: -4.2, width: 2.0, style: "hinged_wood" }] },
      { id: "ext_w", axis: "V", fixed: -9.2, a: -5.0, b: 5.2, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 9.2, a: -5.0, b: 5.2, side: "E", color: c, hasWindow: true },
      { id: "int_v", axis: "V", fixed: 0.8, a: -5.0, b: 5.2, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_cp_ds", pos: -2.3, width: 1.8, style: "open_arch" }, { id: "d_cp_ps", pos: 2.7, width: 1.6, style: "hinged_wood" }] },
      { id: "int_h", axis: "H", fixed: 0.2, a: 0.8, b: 9.2, side: "INT", color: c, doors: [{ id: "d_ds_ps", pos: 5.0, width: 1.6, style: "open_arch" }] },
    ],
  },

  // 19. Mercenary barracks 4-room (contract war room + bunk quarters + weapons bay + staging yard)
  barracks_4: {
    bounds: { minX: -10.0, maxX: 10.0, minZ: -5.5, maxZ: 5.5 },
    pilasters: [
      [-10.0, -5.5], [0.0, -5.5], [10.0, -5.5],
      [-10.0, 5.5], [0.0, 5.5], [10.0, 5.5],
    ],
    roomRects: [
      { id: "contract_war", x1: -10.0, x2: 0.0, z1: -5.5, z2: 0.2 },
      { id: "merc_weapons", x1: 0.0, x2: 10.0, z1: -5.5, z2: 0.2 },
      { id: "bunk_quarters", x1: -10.0, x2: 0.0, z1: 0.2, z2: 5.5 },
      { id: "staging_yard", x1: 0.0, x2: 10.0, z1: 0.2, z2: 5.5 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.5, a: -10.0, b: 10.0, side: "N", color: c, hasBarbedWire: true },
      { id: "ext_s", axis: "H", fixed: 5.5, a: -10.0, b: 10.0, side: "S", color: c, doors: [{ id: "main_entry", pos: 5.0, width: 2.3, style: "metal_grille" }] },
      { id: "ext_w", axis: "V", fixed: -10.0, a: -5.5, b: 5.5, side: "W", color: c, hasZincPatch: true },
      { id: "ext_e", axis: "V", fixed: 10.0, a: -5.5, b: 5.5, side: "E", color: c, hasBarbedWire: true },
      { id: "int_v", axis: "V", fixed: 0.0, a: -5.5, b: 5.5, side: "INT", color: c, doors: [{ id: "d_cw_mw", pos: -2.6, width: 1.8, style: "metal_grille" }, { id: "d_bq_sy", pos: 2.9, width: 1.9, style: "open_arch" }] },
      { id: "int_h", axis: "H", fixed: 0.2, a: -10.0, b: 10.0, side: "INT", color: c, doors: [{ id: "d_cw_bq", pos: -5.0, width: 1.9, style: "open_arch" }, { id: "d_mw_sy", pos: 5.0, width: 1.9, style: "metal_grille" }] },
    ],
  },

  // 20. Crew HQ 4-room (roll call hall + drill gym + crew lounge + pay/locker room)
  crew_hq_4: {
    bounds: { minX: -10.5, maxX: 10.5, minZ: -5.8, maxZ: 5.8 },
    pilasters: [
      [-10.5, -5.8], [0.5, -5.8], [10.5, -5.8],
      [-10.5, 5.8], [0.5, 5.8], [10.5, 5.8],
    ],
    roomRects: [
      { id: "roll_call_hall", x1: -10.5, x2: 0.5, z1: -5.8, z2: 0.0 },
      { id: "drill_gym", x1: 0.5, x2: 10.5, z1: -5.8, z2: 0.0 },
      { id: "crew_lounge", x1: -10.5, x2: 0.5, z1: 0.0, z2: 5.8 },
      { id: "bunk_locker", x1: 0.5, x2: 10.5, z1: 0.0, z2: 5.8 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.8, a: -10.5, b: 10.5, side: "N", color: c, hasBarbedWire: true },
      { id: "ext_s", axis: "H", fixed: 5.8, a: -10.5, b: 10.5, side: "S", color: c, doors: [{ id: "main_entry", pos: -5.0, width: 2.3, style: "open_arch" }] },
      { id: "ext_w", axis: "V", fixed: -10.5, a: -5.8, b: 5.8, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 10.5, a: -5.8, b: 5.8, side: "E", color: c, hasZincPatch: true },
      { id: "int_v", axis: "V", fixed: 0.5, a: -5.8, b: 5.8, side: "INT", color: c, doors: [{ id: "d_rc_dg", pos: -2.9, width: 2.0, style: "open_arch" }, { id: "d_cl_bl", pos: 2.9, width: 1.9, style: "open_arch" }] },
      { id: "int_h", axis: "H", fixed: 0.0, a: -10.5, b: 10.5, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_rc_cl", pos: -5.0, width: 2.1, style: "open_arch" }, { id: "d_dg_bl", pos: 5.5, width: 1.8, style: "hinged_wood" }] },
    ],
  },

  // 21. Intel & dispatch 3-room (radar ops + dossier archive + wiretap radio room)
  intel_3: {
    bounds: { minX: -9.4, maxX: 9.4, minZ: -5.2, maxZ: 5.2 },
    pilasters: [
      [-9.4, -5.2], [1.4, -5.2], [9.4, -5.2],
      [-9.4, 5.2], [1.4, 5.2], [9.4, 5.2],
    ],
    roomRects: [
      { id: "radar_room", x1: -9.4, x2: 1.4, z1: -5.2, z2: 5.2 },
      { id: "dossier_archive", x1: 1.4, x2: 9.4, z1: -5.2, z2: 0.0 },
      { id: "wiretap_radio", x1: 1.4, x2: 9.4, z1: 0.0, z2: 5.2 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.2, a: -9.4, b: 9.4, side: "N", color: c, hasBarbedWire: true },
      { id: "ext_s", axis: "H", fixed: 5.2, a: -9.4, b: 9.4, side: "S", color: c, doors: [{ id: "main_entry", pos: -4.0, width: 2.0, style: "metal_grille" }] },
      { id: "ext_w", axis: "V", fixed: -9.4, a: -5.2, b: 5.2, side: "W", color: c },
      { id: "ext_e", axis: "V", fixed: 9.4, a: -5.2, b: 5.2, side: "E", color: c, hasWindow: true },
      { id: "int_v", axis: "V", fixed: 1.4, a: -5.2, b: 5.2, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_da", pos: -2.6, width: 1.7, style: "open_arch" }, { id: "d_wr", pos: 2.6, width: 1.7, style: "hinged_wood" }] },
      { id: "int_h", axis: "H", fixed: 0.0, a: 1.4, b: 9.4, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_da_wr", pos: 5.4, width: 1.6, style: "open_arch" }] },
    ],
  },

  // 22. Grand library & codex archive (reading hall north + lore stacks + kingpin study)
  library_3: {
    bounds: { minX: -9.6, maxX: 9.6, minZ: -5.4, maxZ: 5.4 },
    pilasters: [
      [-9.6, -5.4], [0.0, -5.4], [9.6, -5.4],
      [-9.6, 5.4], [0.0, 5.4], [9.6, 5.4],
    ],
    roomRects: [
      { id: "reading_hall", x1: -9.6, x2: 9.6, z1: -5.4, z2: 0.2 },
      { id: "lore_stacks", x1: -9.6, x2: 0.0, z1: 0.2, z2: 5.4 },
      { id: "kingpin_study", x1: 0.0, x2: 9.6, z1: 0.2, z2: 5.4 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -5.4, a: -9.6, b: 9.6, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 5.4, a: -9.6, b: 9.6, side: "S", color: c, doors: [{ id: "main_entry", pos: -4.8, width: 2.1, style: "hinged_wood" }] },
      { id: "ext_w", axis: "V", fixed: -9.6, a: -5.4, b: 5.4, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 9.6, a: -5.4, b: 5.4, side: "E", color: c, hasWindow: true },
      { id: "int_h", axis: "H", fixed: 0.2, a: -9.6, b: 9.6, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_rh_ls", pos: -4.8, width: 2.0, style: "open_arch" }, { id: "d_rh_ks", pos: 4.8, width: 1.9, style: "hinged_wood" }] },
      { id: "int_v", axis: "V", fixed: 0.0, a: 0.2, b: 5.4, side: "INT", color: c, doors: [{ id: "d_ls_ks", pos: 2.8, width: 1.6, style: "open_arch" }] },
    ],
  },

  // Dynamic 2-room street hustle shop (keeps 2-room test contract)
  shop_2: {
    bounds: { minX: -7.5, maxX: 7.5, minZ: -4.5, maxZ: 4.5 },
    pilasters: [
      [-7.5, -4.5], [1.0, -4.5], [7.5, -4.5],
      [-7.5, 4.5], [1.0, 4.5], [7.5, 4.5],
    ],
    roomRects: [
      { id: "shop_front", x1: -7.5, x2: 1.0, z1: -4.5, z2: 4.5 },
      { id: "back_stash", x1: 1.0, x2: 7.5, z1: -4.5, z2: 4.5 },
    ],
    buildWalls: (c, glass) => [
      { id: "ext_n", axis: "H", fixed: -4.5, a: -7.5, b: 7.5, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 4.5, a: -7.5, b: 7.5, side: "S", color: c, doors: [{ id: "shop_entry", pos: -3.2, width: 2.0, style: "open_arch" }] },
      { id: "ext_w", axis: "V", fixed: -7.5, a: -4.5, b: 4.5, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 7.5, a: -4.5, b: 4.5, side: "E", color: c },
      { id: "int_v", axis: "V", fixed: 1.0, a: -4.5, b: 4.5, side: "INT", color: c, hasGlassPartition: glass, doors: [{ id: "d_back", pos: 0.6, width: 1.7, style: "hinged_wood" }] },
    ],
  },

  // Dynamic 2-room laundering front (distinct wider footprint, keeps 2-room test contract)
  front_2: {
    bounds: { minX: -8.2, maxX: 8.2, minZ: -4.8, maxZ: 4.8 },
    pilasters: [
      [-8.2, -4.8], [1.4, -4.8], [8.2, -4.8],
      [-8.2, 4.8], [1.4, 4.8], [8.2, 4.8],
    ],
    roomRects: [
      { id: "customer_front", x1: -8.2, x2: 1.4, z1: -4.8, z2: 4.8 },
      { id: "wash_backroom", x1: 1.4, x2: 8.2, z1: -4.8, z2: 4.8 },
    ],
    buildWalls: (c, _g) => [
      { id: "ext_n", axis: "H", fixed: -4.8, a: -8.2, b: 8.2, side: "N", color: c, hasWindow: true },
      { id: "ext_s", axis: "H", fixed: 4.8, a: -8.2, b: 8.2, side: "S", color: c, hasWindow: true, doors: [{ id: "front_entry", pos: -3.4, width: 2.2, style: "open_arch" }] },
      { id: "ext_w", axis: "V", fixed: -8.2, a: -4.8, b: 4.8, side: "W", color: c, hasWindow: true },
      { id: "ext_e", axis: "V", fixed: 8.2, a: -4.8, b: 4.8, side: "E", color: c },
      { id: "int_v", axis: "V", fixed: 1.4, a: -4.8, b: 4.8, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_wash", pos: 0.4, width: 1.8, style: "hinged_wood" }] },
    ],
  },
};

function placeInRoom(
  room: { x1: number; x2: number; z1: number; z2: number },
  slot: "center" | "back" | "side_l" | "side_r"
): { x: number; z: number; standX: number; standZ: number; rotY: number; standRotY: number } {
  const cx = (room.x1 + room.x2) * 0.5;
  const cz = (room.z1 + room.z2) * 0.5;
  const w = room.x2 - room.x1;
  const d = room.z2 - room.z1;
  if (slot === "back") {
    const z = room.z1 + Math.min(1.55, d * 0.28);
    return { x: cx, z, standX: cx, standZ: Math.min(room.z2 - 0.95, z + 1.45), rotY: 0, standRotY: Math.PI };
  }
  if (slot === "side_l") {
    const x = room.x1 + Math.min(1.85, w * 0.28);
    return { x, z: cz - 0.2, standX: Math.min(room.x2 - 1.0, x + 1.45), standZ: cz - 0.2, rotY: Math.PI * 0.5, standRotY: -Math.PI * 0.5 };
  }
  if (slot === "side_r") {
    const x = room.x2 - Math.min(1.85, w * 0.28);
    return { x, z: cz + 0.15, standX: Math.max(room.x1 + 1.0, x - 1.45), standZ: cz + 0.15, rotY: -Math.PI * 0.5, standRotY: Math.PI * 0.5 };
  }
  return { x: cx, z: cz - 0.25, standX: cx, standZ: Math.min(room.z2 - 0.95, cz + 1.3), rotY: 0, standRotY: Math.PI };
}

function placeDecorInRoom(
  room: { x1: number; x2: number; z1: number; z2: number },
  slot: DecorSlot
): { x: number; z: number; rotY: number } {
  const cx = (room.x1 + room.x2) * 0.5;
  const cz = (room.z1 + room.z2) * 0.5;
  const w = room.x2 - room.x1;
  const d = room.z2 - room.z1;
  const px = Math.min(0.85, w * 0.14);
  const pz = Math.min(0.85, d * 0.15);
  switch (slot) {
    case "nw": return { x: room.x1 + px, z: room.z1 + pz, rotY: 0 };
    case "ne": return { x: room.x2 - px, z: room.z1 + pz, rotY: 0 };
    case "sw": return { x: room.x1 + px, z: room.z2 - pz, rotY: Math.PI };
    case "se": return { x: room.x2 - px, z: room.z2 - pz, rotY: Math.PI };
    case "n_mid": return { x: cx, z: room.z1 + Math.min(0.75, d * 0.14), rotY: 0 };
    case "n_left": return { x: room.x1 + w * 0.26, z: room.z1 + Math.min(0.75, d * 0.14), rotY: 0 };
    case "n_right": return { x: room.x2 - w * 0.26, z: room.z1 + Math.min(0.75, d * 0.14), rotY: 0 };
    case "w_mid": return { x: room.x1 + Math.min(0.78, w * 0.14), z: cz, rotY: Math.PI * 0.5 };
    case "w_north": return { x: room.x1 + Math.min(0.78, w * 0.14), z: room.z1 + d * 0.32, rotY: Math.PI * 0.5 };
    case "w_south": return { x: room.x1 + Math.min(0.78, w * 0.14), z: room.z2 - d * 0.3, rotY: Math.PI * 0.5 };
    case "e_mid": return { x: room.x2 - Math.min(0.78, w * 0.14), z: cz, rotY: -Math.PI * 0.5 };
    case "e_north": return { x: room.x2 - Math.min(0.78, w * 0.14), z: room.z1 + d * 0.32, rotY: -Math.PI * 0.5 };
    case "e_south": return { x: room.x2 - Math.min(0.78, w * 0.14), z: room.z2 - d * 0.3, rotY: -Math.PI * 0.5 };
    case "s_left": return { x: room.x1 + w * 0.24, z: room.z2 - Math.min(0.78, d * 0.14), rotY: Math.PI };
    case "s_right": return { x: room.x2 - w * 0.24, z: room.z2 - Math.min(0.78, d * 0.14), rotY: Math.PI };
    case "center_south": return { x: cx, z: room.z2 - Math.min(0.88, d * 0.16), rotY: Math.PI };
    case "aisle_l1": return { x: cx - Math.min(2.6, w * 0.22), z: cz + 0.15, rotY: 0 };
    case "aisle_r1": return { x: cx + Math.min(2.6, w * 0.22), z: cz + 0.15, rotY: 0 };
    case "aisle_l2": return { x: cx - Math.min(2.6, w * 0.22), z: cz + Math.min(1.65, d * 0.26), rotY: 0 };
    case "aisle_r2": return { x: cx + Math.min(2.6, w * 0.22), z: cz + Math.min(1.65, d * 0.26), rotY: 0 };
  }
}

function buildNavGrid(
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  colliders: CollisionAABB[]
): GridNavSpec {
  const cell = 0.45;
  const cols = Math.max(8, Math.ceil((bounds.maxX - bounds.minX) / cell));
  const rows = Math.max(8, Math.ceil((bounds.maxZ - bounds.minZ) / cell));
  const walkable = new Uint8Array(cols * rows);
  const pad = 0.28;
  for (let r = 0; r < rows; r++) {
    const wz = bounds.minZ + (r + 0.5) * cell;
    for (let c = 0; c < cols; c++) {
      const wx = bounds.minX + (c + 0.5) * cell;
      if (wx < bounds.minX + 0.45 || wx > bounds.maxX - 0.45 || wz < bounds.minZ + 0.45 || wz > bounds.maxZ - 0.45) {
        walkable[r * cols + c] = 0;
        continue;
      }
      let blocked = false;
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        if (wx >= b.x1 - pad && wx <= b.x2 + pad && wz >= b.z1 - pad && wz <= b.z2 + pad) {
          blocked = true;
          break;
        }
      }
      walkable[r * cols + c] = blocked ? 0 : 1;
    }
  }
  return { minX: bounds.minX, minZ: bounds.minZ, cell, cols, rows, walkable };
}

function compileBlueprint(tpl: BlueprintTemplate): OperationCompoundSpec {
  const geom = tpl.customGeom || PRESET_GEOM[tpl.preset];
  const rooms: OperationRoomDef[] = geom.roomRects.map((r, i) => ({
    id: r.id,
    shortLabel: tpl.roomLabels[i] || `ZONE ${i + 1}`,
    x1: r.x1,
    x2: r.x2,
    z1: r.z1,
    z2: r.z2,
    floor: tpl.floors[i] || tpl.floors[0],
    wallColor: tpl.wallTint,
    accentColor: tpl.accentColor,
    lightColor: tpl.lightColor,
    lightIntensity: tpl.lightIntensity,
  }));
  const glass = Boolean(
    tpl.glassInterior ||
    tpl.shellVariant === "dating" ||
    tpl.opKey === "musicstudio" ||
    tpl.opKey === "streaming" ||
    tpl.opKey === "cyberfraud"
  );
  const walls = geom.buildWalls(tpl.wallTint, glass);

  const stations: CompoundStationDef[] = tpl.stations.map((st) => {
    const room = rooms[Math.min(st.roomIdx, rooms.length - 1)];
    const pos = placeInRoom(room, st.slot);
    return {
      id: st.id,
      roomId: room.id,
      label: st.label,
      subtitle: st.subtitle,
      propKind: st.propKind,
      x: pos.x,
      z: pos.z,
      rotY: pos.rotY,
      standX: pos.standX,
      standZ: pos.standZ,
      standRotY: pos.standRotY,
      pose: st.pose,
      colliderHalfW: 0.72,
      colliderHalfD: 0.56,
      accentColor: tpl.accentColor,
      quickActions: st.quickActions,
    };
  });

  const decorProps: CompoundDecorProp[] = (tpl.decor || []).map((d, idx) => {
    const room = rooms[Math.min(d.roomIdx, rooms.length - 1)];
    const pos = placeDecorInRoom(room, d.slot);
    return {
      id: `${tpl.opKey}_dec_${idx}`,
      roomId: room.id,
      kind: d.kind,
      x: pos.x,
      z: pos.z,
      rotY: d.rotY ?? pos.rotY,
      scale: d.scale,
      color: d.color,
    };
  });

  const wallDecor: CompoundWallDecor[] = (tpl.wallDecor || []).map((wd, idx) => {
    const room = rooms[Math.min(wd.roomIdx, rooms.length - 1)];
    return {
      id: `${tpl.opKey}_wd_${idx}`,
      roomId: room.id,
      kind: wd.kind,
      wall: wd.wall,
      offset: wd.offset ?? 0,
      color: wd.color,
    };
  });

  const rugs: CompoundRugDef[] = (tpl.rugs || []).map((rg, idx) => {
    const room = rooms[Math.min(rg.roomIdx, rooms.length - 1)];
    const rw = room.x2 - room.x1;
    const rd = room.z2 - room.z1;
    return {
      id: `${tpl.opKey}_rug_${idx}`,
      roomId: room.id,
      x: (room.x1 + room.x2) * 0.5 + (rg.xOffset ?? 0),
      z: (room.z1 + room.z2) * 0.5 + (rg.zOffset ?? 0),
      w: Math.max(1.2, rw * (rg.wRatio ?? 0.58)),
      d: Math.max(1.0, rd * (rg.dRatio ?? 0.54)),
      color: rg.color,
      borderColor: rg.borderColor,
      pattern: rg.kind ?? "solid",
    };
  });

  const wallColliders = buildWallColliders(walls, WALL_T);
  const propColliders: CollisionAABB[] = stations.map((st) => ({
    x1: st.x - (st.colliderHalfW ?? 0.7),
    x2: st.x + (st.colliderHalfW ?? 0.7),
    z1: st.z - (st.colliderHalfD ?? 0.55),
    z2: st.z + (st.colliderHalfD ?? 0.55),
    kind: "prop",
  }));
  const colliders = [...wallColliders, ...propColliders];
  const grid = buildNavGrid(geom.bounds, colliders);

  const staff: CompoundStaffProfile[] = tpl.staff.map((s, idx) => ({
    id: `${tpl.opKey}_staff_${idx}`,
    name: s.name,
    role: s.role,
    homeStationId: stations[Math.min(s.stationIdx, Math.max(0, stations.length - 1))]?.id || stations[0]?.id || "lot_center",
    accentColor: tpl.accentColor,
    look: {
      skin: s.skin,
      top: s.top,
      pants: s.pants,
      shoes: s.shoes,
      hat: s.hat,
    },
  }));

  return {
    id: `compound_${tpl.opKey}`,
    opKey: tpl.opKey,
    tier: tpl.tier ?? 1,
    lotMode: "compound",
    title: tpl.title,
    subtitle: tpl.subtitle,
    neonSign: tpl.neonSign,
    accentColor: tpl.accentColor,
    shellVariant: tpl.shellVariant,
    presetName: tpl.presetNameOverride || tpl.preset,
    bounds: geom.bounds,
    pilasters: geom.pilasters,
    rooms,
    walls,
    stations,
    decorProps,
    wallDecor,
    rugs,
    staff,
    colliders,
    grid,
    defaultLedgerLabel: tpl.defaultLedgerLabel,
  };
}

export function pointHitsCompound(spec: OperationCompoundSpec, x: number, z: number, pad = 0.24): boolean {
  if (x < spec.bounds.minX + pad || x > spec.bounds.maxX - pad || z < spec.bounds.minZ + pad || z > spec.bounds.maxZ - pad) {
    return true;
  }
  for (let i = 0; i < spec.colliders.length; i++) {
    const c = spec.colliders[i];
    if (x >= c.x1 - pad && x <= c.x2 + pad && z >= c.z1 - pad && z <= c.z2 + pad) return true;
  }
  return false;
}

export function findCompoundPath(
  spec: OperationCompoundSpec,
  sx: number,
  sz: number,
  gx: number,
  gz: number
): { x: number; z: number }[] {
  return findGridPath(spec.grid, sx, sz, gx, gz, {
    pointHits: (px, pz, pad) => pointHitsCompound(spec, px, pz, pad),
    linePad: 0.24,
    maxNodes: 1200,
    nearestRadius: 8,
  });
}

export function resolveCompoundCollision(spec: OperationCompoundSpec, x: number, z: number, radius = 0.28): { x: number; z: number } {
  return resolveCircleAABBCollision(x, z, spec.colliders, radius, (px, pz, r) => ({
    x: Math.max(spec.bounds.minX + r + 0.2, Math.min(spec.bounds.maxX - r - 0.2, px)),
    z: Math.max(spec.bounds.minZ + r + 0.2, Math.min(spec.bounds.maxZ - r - 0.2, pz)),
  }));
}

export function getRoomAtPoint(spec: OperationCompoundSpec, x: number, z: number): OperationRoomDef | null {
  for (const r of spec.rooms) {
    if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) return r;
  }
  return null;
}

const BLUEPRINTS: Record<string, BlueprintTemplate> = {
  vault: {
    opKey: "vault",
    title: "Safehouse Bullion Vault",
    subtitle: "Armored Cash Shield · Reserve Lock",
    neonSign: "BULLION VAULT",
    accentColor: "#eab308",
    shellVariant: "syndicate",
    preset: "bunker_4",
    floors: ["concrete_stained", "concrete_raw", "tile_grimy", "concrete_raw"],
    wallTint: "#5f6766",
    lightColor: "#ffe4a0",
    roomLabels: ["STEEL VAULT", "AIRLOCK CORRIDOR", "COUNTING FLOOR", "GUARD BARRACKS"],
    stations: [
      {
        id: "vault_door",
        roomIdx: 0,
        slot: "back",
        label: "Reinforced Vault Door",
        subtitle: "Lock & verify protected stash against raids",
        propKind: "vault_door",
        pose: "work",
        quickActions: [
          { id: "verify", label: "Lock & Verify Stash", kind: "vault_verify", accent: "emerald" },
          { id: "upgrade", label: "Expand Vault Capacity", kind: "vault_upgrade", accent: "gold" },
          { id: "ledger", label: "Vault Controls", kind: "open_ledger", accent: "amber" },
        ],
      },
      {
        id: "counting_desk",
        roomIdx: 2,
        slot: "center",
        label: "Cash Counting Table",
        subtitle: "Sweep accrued hustle cash into safehouse",
        propKind: "counting_desk",
        pose: "work",
        quickActions: [
          { id: "sweep", label: "Collect Ready Plots", kind: "collect_all_plots", accent: "emerald" },
          { id: "ledger", label: "Open Vault Sheet", kind: "open_ledger", accent: "gold" },
        ],
      },
      {
        id: "security_desk",
        roomIdx: 3,
        slot: "back",
        label: "Vault Security Console",
        subtitle: "Audit raid exposure & armored guard shifts",
        propKind: "exec_desk",
        pose: "guard",
        quickActions: [{ id: "ledger", label: "Inspect Protection", kind: "open_ledger", accent: "cyan" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "gold_pallet", slot: "sw" },
      { roomIdx: 0, kind: "deposit_bank", slot: "w_mid" },
      { roomIdx: 0, kind: "deposit_bank", slot: "e_north" },
      { roomIdx: 0, kind: "money_cart", slot: "se" },
      { roomIdx: 0, kind: "security_cam_pole", slot: "ne" },
      { roomIdx: 1, kind: "laser_stanchion", slot: "w_mid" },
      { roomIdx: 1, kind: "laser_stanchion", slot: "e_mid" },
      { roomIdx: 1, kind: "security_cam_pole", slot: "nw" },
      { roomIdx: 2, kind: "money_cart", slot: "nw" },
      { roomIdx: 2, kind: "gold_pallet", slot: "ne" },
      { roomIdx: 2, kind: "file_cabinet", slot: "e_south" },
      { roomIdx: 3, kind: "bunk_bed", slot: "sw" },
      { roomIdx: 3, kind: "gear_mannequin", slot: "e_mid" },
      { roomIdx: 3, kind: "ammo_crates", slot: "se" },
      { roomIdx: 3, kind: "coffee_station", slot: "nw" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "crest_banner", wall: "W", color: "#eab308" },
      { roomIdx: 1, kind: "radar_screen", wall: "N", color: "#22d3ee" },
      { roomIdx: 2, kind: "ticker_screen", wall: "W", color: "#22c55e" },
      { roomIdx: 3, kind: "tactical_map", wall: "N" },
    ],
    rugs: [
      { roomIdx: 0, kind: "hazard", color: "#eab308", borderColor: "#18181b", wRatio: 0.72, dRatio: 0.65 },
      { roomIdx: 1, kind: "hazard", color: "#ef4444", borderColor: "#18181b", wRatio: 0.8, dRatio: 0.52 },
      { roomIdx: 2, kind: "solid", color: "#1e293b", borderColor: "#eab308", wRatio: 0.68, dRatio: 0.62 },
    ],
    staff: [
      { name: "Opanin Mensah", role: "Vault Keeper", stationIdx: 0, skin: "#6f4730", top: "#1e293b", pants: "#0f172a", shoes: "#111827" },
      { name: "Kofi Steel", role: "Armored Guard", stationIdx: 2, skin: "#5c3a24", top: "#374151", pants: "#18181b", shoes: "#09090b", hat: "#1f2937" },
    ],
    defaultLedgerLabel: "Vault Ledger",
  },
  medical: {
    opKey: "medical",
    title: "Underground Street Clinic",
    subtitle: "Trauma Triage · Bail & Recovery Bay",
    neonSign: "STREET CLINIC",
    accentColor: "#10b981",
    shellVariant: "dating",
    preset: "clinic_4",
    floors: ["tile_grimy", "linoleum_worn", "tile_grimy", "linoleum_worn"],
    wallTint: "#7b918c",
    lightColor: "#e6fff8",
    lightIntensity: 1.15,
    glassInterior: true,
    roomLabels: ["TRAUMA WARD", "RECOVERY BAY", "PHARMACY LAB", "TRIAGE LOBBY"],
    stations: [
      {
        id: "trauma_bed",
        roomIdx: 0,
        slot: "back",
        label: "Trauma Recovery Bed",
        subtitle: "Run full crew check-up & monitor patients",
        propKind: "medical_bed",
        pose: "work",
        quickActions: [
          { id: "checkup", label: "Run Crew Check-Up", kind: "medical_checkup", accent: "emerald" },
          { id: "bail", label: "Post All Lockup Bail", kind: "medical_bail_all", accent: "gold" },
          { id: "ledger", label: "Assign Patients", kind: "open_ledger", accent: "cyan" },
        ],
      },
      {
        id: "pharmacy_rack",
        roomIdx: 2,
        slot: "back",
        label: "Tonic & Stimulant Lab",
        subtitle: "Administer energy tonics & speed healing",
        propKind: "pharmacy_rack",
        pose: "work",
        quickActions: [
          { id: "stim", label: "Administer Stimulant", kind: "medical_stim", accent: "cyan" },
          { id: "ledger", label: "Open Pharmacy", kind: "open_ledger", accent: "emerald" },
        ],
      },
      {
        id: "intake_desk",
        roomIdx: 3,
        slot: "center",
        label: "Bail & Discharge Desk",
        subtitle: "Clear police lockup holds & check rosters",
        propKind: "exec_desk",
        pose: "idle",
        quickActions: [
          { id: "bail", label: "Post Bail Release", kind: "medical_bail_all", accent: "gold" },
          { id: "ledger", label: "Clinic Roster", kind: "open_ledger", accent: "emerald" },
        ],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "iv_stand", slot: "nw" },
      { roomIdx: 0, kind: "ecg_monitor", slot: "ne" },
      { roomIdx: 0, kind: "privacy_screen", slot: "w_mid" },
      { roomIdx: 0, kind: "bio_bin", slot: "se" },
      { roomIdx: 1, kind: "wheelchair", slot: "nw" },
      { roomIdx: 1, kind: "waiting_bench", slot: "w_mid" },
      { roomIdx: 1, kind: "iv_stand", slot: "ne" },
      { roomIdx: 1, kind: "office_plant", slot: "se" },
      { roomIdx: 2, kind: "med_fridge", slot: "nw" },
      { roomIdx: 2, kind: "med_fridge", slot: "ne" },
      { roomIdx: 2, kind: "bio_bin", slot: "sw" },
      { roomIdx: 2, kind: "file_cabinet", slot: "e_mid" },
      { roomIdx: 3, kind: "waiting_bench", slot: "w_mid" },
      { roomIdx: 3, kind: "waiting_bench", slot: "e_south" },
      { roomIdx: 3, kind: "potted_palm", slot: "ne" },
      { roomIdx: 3, kind: "coffee_station", slot: "nw" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "ecg_chart", wall: "N" },
      { roomIdx: 0, kind: "red_cross_sign", wall: "W" },
      { roomIdx: 2, kind: "red_cross_sign", wall: "N" },
      { roomIdx: 3, kind: "menu_board", wall: "E", color: "#0f766e" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#0f766e", borderColor: "#99f6e4", wRatio: 0.65, dRatio: 0.56 },
      { roomIdx: 3, kind: "runner", color: "#115e59", borderColor: "#5eead4", wRatio: 0.72, dRatio: 0.48 },
    ],
    staff: [
      { name: "Dr. Abena Boateng", role: "Chief Trauma Medic", stationIdx: 0, skin: "#7a4e35", top: "#ecfdf5", pants: "#0f766e", shoes: "#f8fafc" },
      { name: "Nurse Kwame", role: "Tonic Pharmacist", stationIdx: 1, skin: "#613e28", top: "#ccfbf1", pants: "#115e59", shoes: "#e2e8f0" },
    ],
    defaultLedgerLabel: "Clinic Roster",
  },
  musicstudio: {
    opKey: "musicstudio",
    title: "Obuasi Records Compound",
    subtitle: "Hiplife Booths · Royalties & Artist Hype",
    neonSign: "OBUASI RECORDS",
    accentColor: "#f59e0b",
    shellVariant: "dating",
    preset: "studio_4",
    floors: ["wood_planks", "linoleum_worn", "concrete_raw", "wood_planks"],
    wallTint: "#6c5650",
    lightColor: "#ffdca8",
    glassInterior: true,
    roomLabels: ["LIVE TRACKING STAGE", "CONTROL ROOM", "VOCAL BOOTH", "ARTIST LOUNGE"],
    stations: [
      {
        id: "mixing_desk",
        roomIdx: 1,
        slot: "back",
        label: "64-Track Mixing Console",
        subtitle: "Claim completed hits & mix fresh records",
        propKind: "mixing_console",
        pose: "work",
        quickActions: [
          { id: "claim", label: "Claim Ready Tracks", kind: "music_claim_ready", accent: "gold" },
          { id: "ledger", label: "Studio Console", kind: "open_ledger", accent: "amber" },
        ],
      },
      {
        id: "vocal_booth",
        roomIdx: 2,
        slot: "center",
        label: "Soundproof Vocal Booth",
        subtitle: "Record tracks with signed syndicate artists",
        propKind: "vocal_booth",
        pose: "combo",
        quickActions: [{ id: "ledger", label: "Start Recording", kind: "open_ledger", accent: "gold" }],
      },
      {
        id: "artist_lounge",
        roomIdx: 3,
        slot: "center",
        label: "VIP Artist Lounge",
        subtitle: "Promo gigs, hype boosts & royalties",
        propKind: "lounge_couch",
        pose: "chill",
        quickActions: [{ id: "ledger", label: "Manage Artists", kind: "open_ledger", accent: "emerald" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "drum_kit", slot: "n_mid" },
      { roomIdx: 0, kind: "guitar_stand", slot: "nw" },
      { roomIdx: 0, kind: "guitar_stand", slot: "ne" },
      { roomIdx: 0, kind: "synth_stand", slot: "w_mid" },
      { roomIdx: 0, kind: "speaker_tower", slot: "sw" },
      { roomIdx: 0, kind: "speaker_tower", slot: "se" },
      { roomIdx: 1, kind: "speaker_tower", slot: "nw" },
      { roomIdx: 1, kind: "speaker_tower", slot: "ne" },
      { roomIdx: 1, kind: "acoustic_rack", slot: "w_south" },
      { roomIdx: 1, kind: "vinyl_crate", slot: "e_south" },
      { roomIdx: 2, kind: "acoustic_rack", slot: "nw" },
      { roomIdx: 2, kind: "guitar_stand", slot: "ne" },
      { roomIdx: 3, kind: "leather_sofa", slot: "w_mid" },
      { roomIdx: 3, kind: "vinyl_crate", slot: "nw" },
      { roomIdx: 3, kind: "cocktail_table", slot: "e_mid" },
      { roomIdx: 3, kind: "potted_palm", slot: "ne" },
      { roomIdx: 3, kind: "floor_lamp", slot: "sw" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "acoustic_foam", wall: "N" },
      { roomIdx: 0, kind: "gold_records", wall: "W" },
      { roomIdx: 1, kind: "neon_on_air", wall: "N", color: "#ef4444" },
      { roomIdx: 2, kind: "acoustic_foam", wall: "N" },
      { roomIdx: 3, kind: "gold_records", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#78350f", borderColor: "#f59e0b", wRatio: 0.72, dRatio: 0.65 },
      { roomIdx: 3, kind: "striped", color: "#451a03", borderColor: "#fbbf24", wRatio: 0.66, dRatio: 0.56 },
    ],
    staff: [
      { name: "DJ Kobby Beats", role: "Sound Engineer", stationIdx: 0, skin: "#5f3b26", top: "#f59e0b", pants: "#18181b", shoes: "#fafafa", hat: "#18181b" },
      { name: "Shatta Junior", role: "Lead Vocalist", stationIdx: 1, skin: "#6e4630", top: "#dc2626", pants: "#1f2937", shoes: "#f59e0b" },
    ],
    defaultLedgerLabel: "Studio Console",
  },
  streaming: {
    opKey: "streaming",
    title: "Obuasi Live Broadcast House",
    subtitle: "Creator Streams · Ad Drops & Viral Clips",
    neonSign: "LIVE STREAM HQ",
    accentColor: "#a855f7",
    shellVariant: "dating",
    preset: "broadcast_4",
    floors: ["wood_planks", "linoleum_worn", "concrete_raw", "wood_planks"],
    wallTint: "#5f5270",
    lightColor: "#e9d5ff",
    glassInterior: true,
    roomLabels: ["BROADCAST STAGE", "EDITING SUITE", "COMMS SERVER BAY", "GREEN ROOM"],
    stations: [
      {
        id: "camera_stage",
        roomIdx: 0,
        slot: "center",
        label: "Main Broadcast Rig",
        subtitle: "Go live & collect viewer tips and sponsors",
        propKind: "camera_rig",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Manage Live Streams", kind: "open_ledger", accent: "cyan" }],
      },
      {
        id: "edit_bay",
        roomIdx: 1,
        slot: "back",
        label: "Clip & Sponsor Desk",
        subtitle: "Upgrade studio gear & hire streamers",
        propKind: "stream_desk",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Creator Controls", kind: "open_ledger", accent: "gold" }],
      },
      {
        id: "green_room",
        roomIdx: 3,
        slot: "center",
        label: "VIP Green Room",
        subtitle: "Keep talent hype & stamina high",
        propKind: "lounge_couch",
        pose: "chill",
        quickActions: [{ id: "ledger", label: "Open Roster", kind: "open_ledger", accent: "amber" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "green_screen", slot: "n_mid" },
      { roomIdx: 0, kind: "ring_light", slot: "nw" },
      { roomIdx: 0, kind: "softbox", slot: "ne" },
      { roomIdx: 0, kind: "speaker_tower", slot: "w_south" },
      { roomIdx: 0, kind: "velvet_stanchion", slot: "e_south" },
      { roomIdx: 1, kind: "acoustic_rack", slot: "nw" },
      { roomIdx: 1, kind: "ring_light", slot: "ne" },
      { roomIdx: 1, kind: "file_cabinet", slot: "e_mid" },
      { roomIdx: 2, kind: "cable_rack", slot: "nw" },
      { roomIdx: 2, kind: "ac_unit", slot: "ne" },
      { roomIdx: 2, kind: "antenna_mast", slot: "e_south" },
      { roomIdx: 3, kind: "vanity_mirror", slot: "nw" },
      { roomIdx: 3, kind: "coffee_station", slot: "ne" },
      { roomIdx: 3, kind: "potted_palm", slot: "sw" },
      { roomIdx: 3, kind: "floor_lamp", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "neon_on_air", wall: "W", color: "#a855f7" },
      { roomIdx: 1, kind: "neon_tube", wall: "N", color: "#22d3ee" },
      { roomIdx: 2, kind: "matrix_display", wall: "E", color: "#a855f7" },
      { roomIdx: 3, kind: "vanity_lights", wall: "W" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#3b0764", borderColor: "#a855f7", wRatio: 0.62, dRatio: 0.56 },
      { roomIdx: 3, kind: "solid", color: "#1e1b4b", borderColor: "#c084fc", wRatio: 0.58, dRatio: 0.58 },
    ],
    staff: [
      { name: "Esi Streamz", role: "Lead Broadcaster", stationIdx: 0, skin: "#7e5138", top: "#9333ea", pants: "#1e1b4b", shoes: "#f8fafc" },
      { name: "Nana Cuts", role: "Broadcast Tech", stationIdx: 1, skin: "#5c3924", top: "#0ea5e9", pants: "#0f172a", shoes: "#1e293b" },
    ],
    defaultLedgerLabel: "Broadcast Console",
  },
  xstudio: {
    opKey: "xstudio",
    title: "Velvet After-Hours Studio",
    subtitle: "Private Shoots · VIP Subscriptions",
    neonSign: "VELVET STUDIO",
    accentColor: "#ec4899",
    shellVariant: "dating",
    preset: "velvet_3",
    floors: ["wood_planks", "tile_grimy", "linoleum_worn"],
    wallTint: "#674358",
    lightColor: "#fbcfe8",
    glassInterior: true,
    roomLabels: ["NEON SET STAGE", "GLAM VANITY SUITE", "PRIVATE VIP LOUNGE"],
    stations: [
      {
        id: "neon_set",
        roomIdx: 0,
        slot: "center",
        label: "Neon Camera Stage",
        subtitle: "Direct shoots & collect clean subscriptions",
        propKind: "camera_rig",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Studio Controls", kind: "open_ledger", accent: "rose" }],
      },
      {
        id: "velvet_lounge",
        roomIdx: 1,
        slot: "back",
        label: "VIP Production Desk",
        subtitle: "Upgrade sets & manage talent bookings",
        propKind: "stream_desk",
        pose: "chill",
        quickActions: [{ id: "ledger", label: "Manage Velvet Studio", kind: "open_ledger", accent: "gold" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "led_arch", slot: "n_mid", color: "#ec4899" },
      { roomIdx: 0, kind: "ring_light", slot: "nw" },
      { roomIdx: 0, kind: "softbox", slot: "ne" },
      { roomIdx: 0, kind: "velvet_stanchion", slot: "sw" },
      { roomIdx: 0, kind: "velvet_stanchion", slot: "se" },
      { roomIdx: 0, kind: "speaker_tower", slot: "w_mid" },
      { roomIdx: 1, kind: "vanity_mirror", slot: "nw" },
      { roomIdx: 1, kind: "clothes_rack", slot: "ne" },
      { roomIdx: 1, kind: "floor_lamp", slot: "e_south" },
      { roomIdx: 2, kind: "leather_sofa", slot: "n_mid", color: "#9d174d" },
      { roomIdx: 2, kind: "cocktail_table", slot: "w_south" },
      { roomIdx: 2, kind: "bar_counter", slot: "e_mid" },
      { roomIdx: 2, kind: "potted_palm", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "neon_tube", wall: "N", color: "#ec4899" },
      { roomIdx: 0, kind: "neon_tube", wall: "W", color: "#f472b6" },
      { roomIdx: 1, kind: "vanity_lights", wall: "E" },
      { roomIdx: 2, kind: "mirror_panel", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#500724", borderColor: "#ec4899", wRatio: 0.68, dRatio: 0.6 },
      { roomIdx: 2, kind: "solid", color: "#4a044e", borderColor: "#f472b6", wRatio: 0.62, dRatio: 0.56 },
    ],
    staff: [
      { name: "Akua Velvet", role: "Creative Director", stationIdx: 0, skin: "#7c4e36", top: "#db2777", pants: "#18181b", shoes: "#f472b6" },
    ],
    defaultLedgerLabel: "Studio Controls",
  },
  church: {
    opKey: "church",
    title: "Prosperity Mega-Chapel",
    subtitle: "Sunday Tithes · Clean Offerings & Influence",
    neonSign: "MEGA CHAPEL",
    accentColor: "#fbbf24",
    shellVariant: "dating",
    preset: "chapel_3",
    floors: ["wood_planks", "wood_planks", "tile_grimy"],
    wallTint: "#877a66",
    lightColor: "#ffefc2",
    lightIntensity: 1.15,
    roomLabels: ["MAIN SANCTUARY NAVE", "CHOIR & ORGAN ALCOVE", "TITHE VAULT & STUDY"],
    stations: [
      {
        id: "pulpit_altar",
        roomIdx: 0,
        slot: "back",
        label: "Golden Pulpit & Altar",
        subtitle: "Hold miracle services & gather clean tithes",
        propKind: "pulpit_altar",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Lead Service", kind: "open_ledger", accent: "gold" }],
      },
      {
        id: "tithe_desk",
        roomIdx: 2,
        slot: "center",
        label: "Tithe Counting Room",
        subtitle: "Collect offering revenue & expand chapel",
        propKind: "counting_desk",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Chapel Ledger", kind: "open_ledger", accent: "emerald" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "church_pew", slot: "aisle_l1" },
      { roomIdx: 0, kind: "church_pew", slot: "aisle_r1" },
      { roomIdx: 0, kind: "church_pew", slot: "aisle_l2" },
      { roomIdx: 0, kind: "church_pew", slot: "aisle_r2" },
      { roomIdx: 0, kind: "candelabra", slot: "nw" },
      { roomIdx: 0, kind: "candelabra", slot: "ne" },
      { roomIdx: 0, kind: "potted_palm", slot: "sw" },
      { roomIdx: 0, kind: "potted_palm", slot: "se" },
      { roomIdx: 1, kind: "organ_stand", slot: "n_mid" },
      { roomIdx: 1, kind: "speaker_tower", slot: "nw" },
      { roomIdx: 1, kind: "candelabra", slot: "sw" },
      { roomIdx: 2, kind: "bookshelf", slot: "nw" },
      { roomIdx: 2, kind: "money_cart", slot: "ne" },
      { roomIdx: 2, kind: "gold_pallet", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "cross_emblem", wall: "N" },
      { roomIdx: 0, kind: "stained_glass", wall: "W" },
      { roomIdx: 0, kind: "stained_glass", wall: "E" },
      { roomIdx: 2, kind: "portrait_gallery", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "runner", color: "#991b1b", borderColor: "#fbbf24", wRatio: 0.16, dRatio: 0.92 },
      { roomIdx: 2, kind: "solid", color: "#78350f", borderColor: "#fbbf24", wRatio: 0.56, dRatio: 0.55 },
    ],
    staff: [
      { name: "Prophet Gideon", role: "Head Pastor", stationIdx: 0, skin: "#653f28", top: "#f8fafc", pants: "#1e293b", shoes: "#111827" },
      { name: "Deacon Tetteh", role: "Tithe Steward", stationIdx: 1, skin: "#714831", top: "#78350f", pants: "#1c1917", shoes: "#0c0a09" },
    ],
    defaultLedgerLabel: "Chapel Controls",
  },
  cyberfraud: {
    opKey: "cyberfraud",
    title: "Sakawa Server Bunker",
    subtitle: "Wiretap Terminals · Crypto & Cyber Ops",
    neonSign: "CYBER BUNKER",
    accentColor: "#22d3ee",
    shellVariant: "syndicate",
    preset: "cyber_4",
    floors: ["concrete_raw", "concrete_stained", "linoleum_worn", "concrete_raw"],
    wallTint: "#4d5c66",
    lightColor: "#cffafe",
    glassInterior: true,
    roomLabels: ["COLD-AISLE SERVER FARM", "HACKER DECK", "BURNER PROXY BAY", "HARDWARE BENCH"],
    stations: [
      {
        id: "server_farm",
        roomIdx: 0,
        slot: "back",
        label: "Main Server Rack Cluster",
        subtitle: "Run phishing networks & crypto drains",
        propKind: "server_rack",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Launch Cyber Ops", kind: "open_ledger", accent: "cyan" }],
      },
      {
        id: "wiretap_desk",
        roomIdx: 1,
        slot: "center",
        label: "Encrypted Ops Console",
        subtitle: "Monitor active scams & cash out wallets",
        propKind: "stream_desk",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Cyber Terminal", kind: "open_ledger", accent: "emerald" }],
      },
      {
        id: "burner_lounge",
        roomIdx: 2,
        slot: "center",
        label: "Burner Phone Bay",
        subtitle: "Cool digital footprint & rotate proxies",
        propKind: "lounge_couch",
        pose: "chill",
        quickActions: [{ id: "ledger", label: "Upgrade Hardware", kind: "open_ledger", accent: "gold" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "cable_rack", slot: "nw" },
      { roomIdx: 0, kind: "cable_rack", slot: "ne" },
      { roomIdx: 0, kind: "ac_unit", slot: "w_mid" },
      { roomIdx: 0, kind: "ac_unit", slot: "e_mid" },
      { roomIdx: 0, kind: "antenna_mast", slot: "s_left" },
      { roomIdx: 0, kind: "antenna_mast", slot: "s_right" },
      { roomIdx: 1, kind: "burner_bin", slot: "nw" },
      { roomIdx: 1, kind: "cable_rack", slot: "ne" },
      { roomIdx: 1, kind: "coffee_station", slot: "sw" },
      { roomIdx: 2, kind: "burner_bin", slot: "nw" },
      { roomIdx: 2, kind: "file_cabinet", slot: "ne" },
      { roomIdx: 3, kind: "ac_unit", slot: "ne" },
      { roomIdx: 3, kind: "cable_rack", slot: "nw" },
      { roomIdx: 3, kind: "ammo_crates", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "matrix_display", wall: "N", color: "#22d3ee" },
      { roomIdx: 0, kind: "matrix_display", wall: "W", color: "#22c55e" },
      { roomIdx: 1, kind: "radar_screen", wall: "W", color: "#22d3ee" },
      { roomIdx: 2, kind: "neon_tube", wall: "N", color: "#22d3ee" },
      { roomIdx: 3, kind: "tactical_map", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "hazard", color: "#0891b2", borderColor: "#0f172a", wRatio: 0.85, dRatio: 0.36, zOffset: 0.55 },
      { roomIdx: 1, kind: "solid", color: "#082f49", borderColor: "#22d3ee", wRatio: 0.62, dRatio: 0.56 },
    ],
    staff: [
      { name: "ZeroDay Yaw", role: "Lead Hacker", stationIdx: 0, skin: "#66402a", top: "#0891b2", pants: "#0f172a", shoes: "#1e293b", hat: "#0f172a" },
      { name: "Proxy Ama", role: "Social Engineer", stationIdx: 1, skin: "#7a4e34", top: "#1e293b", pants: "#111827", shoes: "#06b6d4" },
    ],
    defaultLedgerLabel: "Cyber Terminal",
  },
  robbery: {
    opKey: "robbery",
    title: "Bukom Shadow Dojo & Raid Den",
    subtitle: "Convoy Ambushes · Shadow Contracts",
    neonSign: "SHADOW DOJO",
    accentColor: "#ef4444",
    shellVariant: "syndicate",
    preset: "dojo_4",
    floors: ["concrete_stained", "concrete_raw", "garage", "concrete_raw"],
    wallTint: "#6b5454",
    lightColor: "#ffd6d6",
    roomLabels: ["CONVOY WAR ROOM", "SHADOW ARMORY", "COMBAT RING", "STRIKE BRIEFING"],
    stations: [
      {
        id: "convoy_table",
        roomIdx: 0,
        slot: "center",
        label: "Convoy Ambush Map",
        subtitle: "Claim completed convoy raids & dispatch hits",
        propKind: "war_table",
        pose: "work",
        quickActions: [
          { id: "claim_rob", label: "Claim Ready Raids", kind: "robbery_claim_ready", accent: "gold" },
          { id: "ledger", label: "Plan Convoy Strike", kind: "open_ledger", accent: "rose" },
        ],
      },
      {
        id: "shadow_armory",
        roomIdx: 1,
        slot: "back",
        label: "Assassin Weapons Rack",
        subtitle: "Train shadows & launch rival contracts",
        propKind: "weapon_rack",
        pose: "guard",
        quickActions: [{ id: "ledger", label: "Shadow Contracts", kind: "open_ledger", accent: "rose" }],
      },
      {
        id: "drill_ring",
        roomIdx: 2,
        slot: "center",
        label: "Combat Conditioning Mat",
        subtitle: "Run field drills for your strike team",
        propKind: "sparring_ring",
        pose: "combo",
        quickActions: [{ id: "ledger", label: "Open Dojo Roster", kind: "open_ledger", accent: "amber" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "sandbag_wall", slot: "nw" },
      { roomIdx: 0, kind: "ammo_crates", slot: "ne" },
      { roomIdx: 0, kind: "flag_banner", slot: "w_south", color: "#dc2626" },
      { roomIdx: 1, kind: "gear_mannequin", slot: "nw" },
      { roomIdx: 1, kind: "ammo_crates", slot: "ne" },
      { roomIdx: 1, kind: "target_stand", slot: "e_mid" },
      { roomIdx: 1, kind: "oil_drum", slot: "sw" },
      { roomIdx: 2, kind: "punching_bag", slot: "nw" },
      { roomIdx: 2, kind: "weight_rack", slot: "ne" },
      { roomIdx: 2, kind: "sandbag_wall", slot: "sw" },
      { roomIdx: 3, kind: "target_stand", slot: "ne" },
      { roomIdx: 3, kind: "ammo_crates", slot: "nw" },
      { roomIdx: 3, kind: "bunk_bed", slot: "e_south" },
      { roomIdx: 3, kind: "flag_banner", slot: "sw", color: "#991b1b" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "tactical_map", wall: "N" },
      { roomIdx: 1, kind: "crest_banner", wall: "E", color: "#ef4444" },
      { roomIdx: 2, kind: "crest_banner", wall: "W", color: "#991b1b" },
      { roomIdx: 3, kind: "dossier_wall", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#450a0a", borderColor: "#ef4444", wRatio: 0.62, dRatio: 0.56 },
      { roomIdx: 2, kind: "ring", color: "#7f1d1d", borderColor: "#f8fafc", wRatio: 0.72, dRatio: 0.68 },
    ],
    staff: [
      { name: "Master Bukom", role: "Shadow Trainer", stationIdx: 1, skin: "#5a3622", top: "#991b1b", pants: "#18181b", shoes: "#09090b" },
      { name: "Viper Kojo", role: "Convoy Scout", stationIdx: 0, skin: "#6e452e", top: "#27272a", pants: "#18181b", shoes: "#dc2626" },
    ],
    defaultLedgerLabel: "Strike Console",
  },
  betting: {
    opKey: "betting",
    title: "Obuasi Turf Bookie & Casino",
    subtitle: "High-Stakes Tables · Live Sportsbook",
    neonSign: "TURF CASINO",
    accentColor: "#22c55e",
    shellVariant: "dating",
    preset: "casino_3",
    floors: ["wood_planks", "linoleum_worn", "tile_grimy"],
    wallTint: "#4d6152",
    lightColor: "#fef08a",
    glassInterior: true,
    roomLabels: ["GAMING FLOOR", "HIGH-ROLLER LOUNGE", "CASHIER CAGE"],
    stations: [
      {
        id: "casino_table",
        roomIdx: 0,
        slot: "center",
        label: "High-Stakes Felt Table",
        subtitle: "Place turf bets & ride the odds",
        propKind: "casino_table",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Place Wagers", kind: "open_ledger", accent: "emerald" }],
      },
      {
        id: "cashier_cage",
        roomIdx: 2,
        slot: "back",
        label: "VIP Payout Cage",
        subtitle: "Collect winnings & audit house books",
        propKind: "cash_register",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Open Sportsbook", kind: "open_ledger", accent: "gold" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "slot_machine", slot: "nw" },
      { roomIdx: 0, kind: "slot_machine", slot: "n_left" },
      { roomIdx: 0, kind: "slot_machine", slot: "n_right" },
      { roomIdx: 0, kind: "roulette_wheel", slot: "w_south" },
      { roomIdx: 0, kind: "bar_counter", slot: "e_south" },
      { roomIdx: 0, kind: "bar_stool", slot: "sw" },
      { roomIdx: 0, kind: "potted_palm", slot: "ne" },
      { roomIdx: 1, kind: "leather_sofa", slot: "n_mid", color: "#14532d" },
      { roomIdx: 1, kind: "cocktail_table", slot: "w_south" },
      { roomIdx: 1, kind: "bar_stool", slot: "e_south" },
      { roomIdx: 1, kind: "floor_lamp", slot: "ne" },
      { roomIdx: 2, kind: "money_cart", slot: "sw" },
      { roomIdx: 2, kind: "gold_pallet", slot: "se" },
      { roomIdx: 2, kind: "security_cam_pole", slot: "ne" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "odds_board", wall: "N" },
      { roomIdx: 0, kind: "neon_tube", wall: "W", color: "#22c55e" },
      { roomIdx: 1, kind: "odds_board", wall: "E" },
      { roomIdx: 2, kind: "ticker_screen", wall: "N", color: "#22c55e" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#14532d", borderColor: "#facc15", wRatio: 0.72, dRatio: 0.64 },
      { roomIdx: 1, kind: "striped", color: "#7f1d1d", borderColor: "#fbbf24", wRatio: 0.64, dRatio: 0.58 },
    ],
    staff: [
      { name: "Lucky Paa", role: "Pit Boss", stationIdx: 0, skin: "#6c442d", top: "#15803d", pants: "#111827", shoes: "#09090b" },
    ],
    defaultLedgerLabel: "Betting Floor",
  },
  commodities: {
    opKey: "commodities",
    title: "Gold & Cocoa Exchange Floor",
    subtitle: "Live Bullion Ticker · Commodity Trades",
    neonSign: "GOLD EXCHANGE",
    accentColor: "#eab308",
    shellVariant: "syndicate",
    preset: "exchange_3",
    floors: ["tile_grimy", "wood_planks", "concrete_stained"],
    wallTint: "#726a58",
    lightColor: "#fef3c7",
    glassInterior: true,
    roomLabels: ["LIVE TRADING PIT", "TICKER GALLERY", "BULLION ASSAY VAULT"],
    stations: [
      {
        id: "exchange_terminals",
        roomIdx: 0,
        slot: "center",
        label: "Live Commodity Ticker Desk",
        subtitle: "Buy low & sell high on Gold, Cocoa & Fuel",
        propKind: "stream_desk",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Open Exchange", kind: "open_ledger", accent: "gold" }],
      },
      {
        id: "assay_vault",
        roomIdx: 2,
        slot: "back",
        label: "Bullion Assay Scale",
        subtitle: "Inspect inventory & price trends",
        propKind: "counting_desk",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Trade Commodities", kind: "open_ledger", accent: "emerald" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "display_pedestal", slot: "nw", color: "#eab308" },
      { roomIdx: 0, kind: "display_pedestal", slot: "ne", color: "#78350f" },
      { roomIdx: 0, kind: "brass_scale", slot: "w_mid" },
      { roomIdx: 0, kind: "oil_drum", slot: "e_mid" },
      { roomIdx: 0, kind: "spice_sacks", slot: "sw" },
      { roomIdx: 1, kind: "leather_sofa", slot: "w_mid" },
      { roomIdx: 1, kind: "coffee_station", slot: "e_north" },
      { roomIdx: 1, kind: "office_plant", slot: "sw" },
      { roomIdx: 2, kind: "gold_pallet", slot: "sw" },
      { roomIdx: 2, kind: "brass_scale", slot: "ne" },
      { roomIdx: 2, kind: "deposit_bank", slot: "e_south" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "ticker_screen", wall: "N", color: "#eab308" },
      { roomIdx: 0, kind: "ticker_screen", wall: "W", color: "#22c55e" },
      { roomIdx: 1, kind: "odds_board", wall: "W" },
      { roomIdx: 2, kind: "crest_banner", wall: "E", color: "#eab308" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#1c1917", borderColor: "#eab308", wRatio: 0.72, dRatio: 0.62 },
      { roomIdx: 2, kind: "hazard", color: "#ca8a04", borderColor: "#18181b", wRatio: 0.68, dRatio: 0.56 },
    ],
    staff: [
      { name: "Broker Osei", role: "Chief Trader", stationIdx: 0, skin: "#69412b", top: "#ca8a04", pants: "#1c1917", shoes: "#0c0a09" },
    ],
    defaultLedgerLabel: "Exchange Desk",
  },
  statement: {
    opKey: "statement",
    title: "Syndicate Accounting Office",
    subtitle: "Cash Flow Audits · Clean vs Dirty Books",
    neonSign: "ACCOUNTING HQ",
    accentColor: "#38bdf8",
    shellVariant: "dating",
    preset: "accounting_3",
    floors: ["wood_planks", "tile_grimy", "concrete_raw"],
    wallTint: "#67727b",
    lightColor: "#e0f2fe",
    glassInterior: true,
    roomLabels: ["AUDIT FLOOR", "CHIEF CPA OFFICE", "LEDGER ARCHIVE VAULT"],
    stations: [
      {
        id: "audit_desk",
        roomIdx: 0,
        slot: "center",
        label: "Chief Accountant Desk",
        subtitle: "Inspect empyr cashflow & daily P&L",
        propKind: "exec_desk",
        pose: "work",
        quickActions: [
          { id: "collect_all", label: "Sweep Ready Cash", kind: "collect_all_plots", accent: "emerald" },
          { id: "ledger", label: "Full Statement", kind: "open_ledger", accent: "cyan" },
        ],
      },
      {
        id: "archive_shelves",
        roomIdx: 2,
        slot: "back",
        label: "Syndicate Ledger Vault",
        subtitle: "Review revenue history & laundering fees",
        propKind: "intel_archive",
        pose: "idle",
        quickActions: [{ id: "ledger", label: "Inspect Ledgers", kind: "open_ledger", accent: "gold" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "file_cabinet", slot: "nw" },
      { roomIdx: 0, kind: "file_cabinet", slot: "ne" },
      { roomIdx: 0, kind: "coffee_station", slot: "sw" },
      { roomIdx: 0, kind: "office_plant", slot: "se" },
      { roomIdx: 1, kind: "bookshelf", slot: "nw" },
      { roomIdx: 1, kind: "globe_stand", slot: "ne" },
      { roomIdx: 1, kind: "leather_sofa", slot: "s_right" },
      { roomIdx: 1, kind: "floor_lamp", slot: "e_mid" },
      { roomIdx: 2, kind: "file_cabinet", slot: "w_mid" },
      { roomIdx: 2, kind: "deposit_bank", slot: "e_mid" },
      { roomIdx: 2, kind: "money_cart", slot: "sw" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "ticker_screen", wall: "N", color: "#38bdf8" },
      { roomIdx: 1, kind: "portrait_gallery", wall: "N" },
      { roomIdx: 2, kind: "dossier_wall", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#0c4a6e", borderColor: "#38bdf8", wRatio: 0.64, dRatio: 0.56 },
      { roomIdx: 1, kind: "solid", color: "#1e293b", borderColor: "#cbd5e1", wRatio: 0.58, dRatio: 0.58 },
    ],
    staff: [
      { name: "Madam Akosua", role: "Syndicate CPA", stationIdx: 0, skin: "#794d34", top: "#0284c7", pants: "#0f172a", shoes: "#1e293b" },
    ],
    defaultLedgerLabel: "Financial Statement",
  },
  areadon: {
    opKey: "areadon",
    title: "Area Don Citadel",
    subtitle: "District Throne · Turf Tribute & Challenges",
    neonSign: "AREA DON CITADEL",
    accentColor: "#f59e0b",
    shellVariant: "syndicate",
    preset: "citadel_5",
    floors: ["tile_grimy", "wood_planks", "concrete_stained", "concrete_raw", "garage"],
    wallTint: "#725e50",
    lightColor: "#fde68a",
    roomLabels: ["TRIBUTE GALLERY", "THRONE HALL", "ENFORCER ARMORY", "WAR PLANNING", "ARMORED GATEHOUSE"],
    stations: [
      {
        id: "don_throne",
        roomIdx: 1,
        slot: "back",
        label: "Area Don Seat",
        subtitle: "Challenge district rulers & claim turf perks",
        propKind: "exec_desk",
        pose: "guard",
        quickActions: [{ id: "ledger", label: "District Throne", kind: "open_ledger", accent: "gold" }],
      },
      {
        id: "tribute_map",
        roomIdx: 3,
        slot: "center",
        label: "Turf Tribute Table",
        subtitle: "Inspect influence & tribute payouts",
        propKind: "war_table",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Manage Territory", kind: "open_ledger", accent: "amber" }],
      },
      {
        id: "don_armory",
        roomIdx: 2,
        slot: "back",
        label: "Citadel Guard Armory",
        subtitle: "Prepare enforcers for turf dominance",
        propKind: "weapon_rack",
        pose: "guard",
        quickActions: [{ id: "ledger", label: "Area Don Actions", kind: "open_ledger", accent: "rose" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "trophy_case", slot: "nw" },
      { roomIdx: 0, kind: "gold_pallet", slot: "sw" },
      { roomIdx: 0, kind: "display_pedestal", slot: "e_mid", color: "#f59e0b" },
      { roomIdx: 1, kind: "flag_banner", slot: "nw", color: "#f59e0b" },
      { roomIdx: 1, kind: "flag_banner", slot: "ne", color: "#f59e0b" },
      { roomIdx: 1, kind: "leather_sofa", slot: "sw", color: "#78350f" },
      { roomIdx: 1, kind: "globe_stand", slot: "se" },
      { roomIdx: 2, kind: "gear_mannequin", slot: "nw" },
      { roomIdx: 2, kind: "ammo_crates", slot: "ne" },
      { roomIdx: 2, kind: "sandbag_wall", slot: "se" },
      { roomIdx: 3, kind: "file_cabinet", slot: "nw" },
      { roomIdx: 3, kind: "bookshelf", slot: "ne" },
      { roomIdx: 4, kind: "sandbag_wall", slot: "nw" },
      { roomIdx: 4, kind: "oil_drum", slot: "ne" },
      { roomIdx: 4, kind: "security_cam_pole", slot: "se" },
      { roomIdx: 4, kind: "laser_stanchion", slot: "w_south" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "portrait_gallery", wall: "N" },
      { roomIdx: 1, kind: "crest_banner", wall: "N", color: "#f59e0b" },
      { roomIdx: 2, kind: "crest_banner", wall: "E", color: "#dc2626" },
      { roomIdx: 3, kind: "tactical_map", wall: "W" },
    ],
    rugs: [
      { roomIdx: 1, kind: "runner", color: "#7f1d1d", borderColor: "#fbbf24", wRatio: 0.42, dRatio: 0.88 },
      { roomIdx: 3, kind: "solid", color: "#292524", borderColor: "#f59e0b", wRatio: 0.58, dRatio: 0.56 },
    ],
    staff: [
      { name: "Nana Don", role: "District Boss", stationIdx: 0, skin: "#5c3923", top: "#b45309", pants: "#18181b", shoes: "#09090b", hat: "#eab308" },
      { name: "Iron Kweku", role: "Bodyguard", stationIdx: 2, skin: "#663f28", top: "#1f2937", pants: "#09090b", shoes: "#111827" },
    ],
    defaultLedgerLabel: "Area Don Controls",
  },
  luxury: {
    opKey: "luxury",
    title: "Prestige Exotic Showroom",
    subtitle: "Supercars · Mansions · Respect Jewels",
    neonSign: "LUXURY SHOWROOM",
    accentColor: "#facc15",
    shellVariant: "dating",
    preset: "showroom_3",
    floors: ["tile_grimy", "wood_planks", "concrete_raw"],
    wallTint: "#7e786e",
    lightColor: "#ffffff",
    lightIntensity: 1.25,
    glassInterior: true,
    roomLabels: ["EXOTIC TURNTABLE ATRIUM", "VIP CONCIERGE", "DETAILING BAY"],
    stations: [
      {
        id: "car_pedestal",
        roomIdx: 0,
        slot: "center",
        label: "Exotic Vehicle Turntable",
        subtitle: "Acquire prestige rides & boost syndicate respect",
        propKind: "car_pedestal",
        pose: "chill",
        quickActions: [{ id: "ledger", label: "Browse Showroom", kind: "open_ledger", accent: "gold" }],
      },
      {
        id: "concierge_desk",
        roomIdx: 1,
        slot: "back",
        label: "VIP Concierge Vault",
        subtitle: "Watches, estates & private jets",
        propKind: "exec_desk",
        pose: "idle",
        quickActions: [{ id: "ledger", label: "Luxury Catalog", kind: "open_ledger", accent: "amber" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "car_display_mini", slot: "nw", color: "#eab308" },
      { roomIdx: 0, kind: "led_arch", slot: "n_mid", color: "#facc15" },
      { roomIdx: 0, kind: "velvet_stanchion", slot: "sw" },
      { roomIdx: 0, kind: "velvet_stanchion", slot: "se" },
      { roomIdx: 0, kind: "trophy_case", slot: "ne" },
      { roomIdx: 0, kind: "potted_palm", slot: "w_south" },
      { roomIdx: 0, kind: "potted_palm", slot: "e_north" },
      { roomIdx: 1, kind: "leather_sofa", slot: "s_left" },
      { roomIdx: 1, kind: "trophy_case", slot: "nw" },
      { roomIdx: 1, kind: "display_pedestal", slot: "e_mid", color: "#38bdf8" },
      { roomIdx: 2, kind: "oil_drum", slot: "nw" },
      { roomIdx: 2, kind: "carwash_hose", slot: "ne" },
      { roomIdx: 2, kind: "floor_lamp", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "showroom_logo", wall: "N" },
      { roomIdx: 0, kind: "mirror_panel", wall: "W" },
      { roomIdx: 1, kind: "portrait_gallery", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#18181b", borderColor: "#facc15", wRatio: 0.72, dRatio: 0.62 },
      { roomIdx: 1, kind: "solid", color: "#27272a", borderColor: "#eab308", wRatio: 0.6, dRatio: 0.54 },
    ],
    staff: [
      { name: "Chantal Gold", role: "VIP Concierge", stationIdx: 1, skin: "#7e5138", top: "#eab308", pants: "#18181b", shoes: "#fafafa" },
    ],
    defaultLedgerLabel: "Luxury Catalog",
  },
  shop: {
    opKey: "shop",
    title: "Underground Black Market",
    subtitle: "Weapons · Armor · Street Consumables",
    neonSign: "BLACK MARKET",
    accentColor: "#f97316",
    shellVariant: "syndicate",
    preset: "market_3",
    floors: ["concrete_stained", "garage", "concrete_raw"],
    wallTint: "#6a5f56",
    lightColor: "#fed7aa",
    roomLabels: ["ARMORY COUNTER", "CONTRABAND BAY", "STALL ARCADE"],
    stations: [
      {
        id: "dealer_counter",
        roomIdx: 0,
        slot: "back",
        label: "Black Market Counter",
        subtitle: "Buy firearms, kevlar, chains & stimulants",
        propKind: "weapon_rack",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Open Black Market", kind: "open_ledger", accent: "gold" }],
      },
      {
        id: "stash_crates",
        roomIdx: 1,
        slot: "center",
        label: "Smuggled Crate Pallet",
        subtitle: "Fresh drops & rare syndicate gear",
        propKind: "crate_pallet",
        pose: "guard",
        quickActions: [{ id: "ledger", label: "Browse Inventory", kind: "open_ledger", accent: "amber" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "ammo_crates", slot: "nw" },
      { roomIdx: 0, kind: "gear_mannequin", slot: "ne" },
      { roomIdx: 0, kind: "oil_drum", slot: "sw" },
      { roomIdx: 1, kind: "oil_drum", slot: "nw" },
      { roomIdx: 1, kind: "oil_drum", slot: "ne" },
      { roomIdx: 1, kind: "ammo_crates", slot: "se" },
      { roomIdx: 1, kind: "burner_bin", slot: "sw" },
      { roomIdx: 2, kind: "market_stall", slot: "nw", color: "#c2410c" },
      { roomIdx: 2, kind: "market_stall", slot: "ne", color: "#3f6212" },
      { roomIdx: 2, kind: "spice_sacks", slot: "sw" },
      { roomIdx: 2, kind: "clothes_rack", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "chalkboard", wall: "N" },
      { roomIdx: 1, kind: "tactical_map", wall: "E" },
      { roomIdx: 2, kind: "neon_tube", wall: "W", color: "#f97316" },
    ],
    rugs: [
      { roomIdx: 1, kind: "hazard", color: "#f97316", borderColor: "#18181b", wRatio: 0.72, dRatio: 0.62 },
    ],
    staff: [
      { name: "Sargeant Kofi", role: "Arms Dealer", stationIdx: 0, skin: "#5e3a24", top: "#431407", pants: "#1c1917", shoes: "#0c0a09" },
    ],
    defaultLedgerLabel: "Black Market",
  },
  locker: {
    opKey: "locker",
    title: "Tactical Armory & Gear Locker",
    subtitle: "Weapons Power · Outfit Defense Loadouts",
    neonSign: "GEAR LOCKER",
    accentColor: "#38bdf8",
    shellVariant: "syndicate",
    preset: "armory_3",
    floors: ["concrete_raw", "wood_planks", "garage"],
    wallTint: "#5f6a73",
    lightColor: "#e0f2fe",
    glassInterior: true,
    roomLabels: ["WEAPON WALL GALLERY", "TACTICAL FITTING ROOM", "GEAR WORKSHOP"],
    stations: [
      {
        id: "weapon_wall",
        roomIdx: 0,
        slot: "back",
        label: "Armory Weapon Wall",
        subtitle: "Equip weapons to stack crew Power",
        propKind: "weapon_rack",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Equip Weapons", kind: "open_ledger", accent: "rose" }],
      },
      {
        id: "armor_bench",
        roomIdx: 2,
        slot: "center",
        label: "Tactical Outfit Locker",
        subtitle: "Equip hats, tops, pants & kicks for Defense",
        propKind: "tool_bench",
        pose: "idle",
        quickActions: [{ id: "ledger", label: "Equip Clothing", kind: "open_ledger", accent: "cyan" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "gear_mannequin", slot: "nw" },
      { roomIdx: 0, kind: "gear_mannequin", slot: "ne" },
      { roomIdx: 0, kind: "ammo_crates", slot: "w_mid" },
      { roomIdx: 0, kind: "target_stand", slot: "e_mid" },
      { roomIdx: 1, kind: "clothes_rack", slot: "nw" },
      { roomIdx: 1, kind: "clothes_rack", slot: "ne" },
      { roomIdx: 1, kind: "vanity_mirror", slot: "w_south" },
      { roomIdx: 1, kind: "waiting_bench", slot: "s_right" },
      { roomIdx: 2, kind: "oil_drum", slot: "ne" },
      { roomIdx: 2, kind: "file_cabinet", slot: "nw" },
      { roomIdx: 2, kind: "ammo_crates", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "crest_banner", wall: "W", color: "#38bdf8" },
      { roomIdx: 1, kind: "mirror_panel", wall: "W" },
      { roomIdx: 2, kind: "chalkboard", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "hazard", color: "#0284c7", borderColor: "#0f172a", wRatio: 0.78, dRatio: 0.44 },
      { roomIdx: 1, kind: "solid", color: "#1e293b", borderColor: "#38bdf8", wRatio: 0.56, dRatio: 0.54 },
    ],
    staff: [
      { name: "Quartermaster Yaw", role: "Armorer", stationIdx: 0, skin: "#633d26", top: "#0369a1", pants: "#0f172a", shoes: "#111827" },
    ],
    defaultLedgerLabel: "Gear Locker",
  },
  skills: {
    opKey: "skills",
    title: "Syndicate Training Academy",
    subtitle: "Kingpin Skill Tree · Street Perks",
    neonSign: "SKILL ACADEMY",
    accentColor: "#a855f7",
    shellVariant: "syndicate",
    preset: "academy_3",
    floors: ["concrete_raw", "wood_planks", "linoleum_worn"],
    wallTint: "#69607a",
    lightColor: "#f3e8ff",
    glassInterior: true,
    roomLabels: ["COMBAT DRILL FLOOR", "TACTICAL STUDY", "MASTERY ARCHIVE"],
    stations: [
      {
        id: "drill_mat",
        roomIdx: 0,
        slot: "center",
        label: "Combat & Street Drill Mat",
        subtitle: "Train operatives & unlock boss masteries",
        propKind: "sparring_ring",
        pose: "combo",
        quickActions: [{ id: "ledger", label: "Unlock Skills", kind: "open_ledger", accent: "gold" }],
      },
      {
        id: "tactical_desk",
        roomIdx: 2,
        slot: "back",
        label: "Mastery Archive Desk",
        subtitle: "Spend Skill Points on permanent perks",
        propKind: "intel_archive",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Open Skill Tree", kind: "open_ledger", accent: "cyan" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "punching_bag", slot: "nw" },
      { roomIdx: 0, kind: "weight_rack", slot: "ne" },
      { roomIdx: 0, kind: "target_stand", slot: "w_south" },
      { roomIdx: 0, kind: "flag_banner", slot: "e_north", color: "#a855f7" },
      { roomIdx: 1, kind: "waiting_bench", slot: "sw" },
      { roomIdx: 1, kind: "globe_stand", slot: "ne" },
      { roomIdx: 1, kind: "bookshelf", slot: "nw" },
      { roomIdx: 2, kind: "trophy_case", slot: "nw" },
      { roomIdx: 2, kind: "bookshelf", slot: "ne" },
      { roomIdx: 2, kind: "floor_lamp", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "crest_banner", wall: "N", color: "#a855f7" },
      { roomIdx: 1, kind: "chalkboard", wall: "N" },
      { roomIdx: 2, kind: "portrait_gallery", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "ring", color: "#4c1d95", borderColor: "#c084fc", wRatio: 0.72, dRatio: 0.66 },
    ],
    staff: [
      { name: "Coach Tetteh", role: "Head Instructor", stationIdx: 0, skin: "#5c3923", top: "#7e22ce", pants: "#18181b", shoes: "#f8fafc" },
    ],
    defaultLedgerLabel: "Skill Tree",
  },
  bigman: {
    opKey: "bigman",
    title: "Big Man Patronage Lounge",
    subtitle: "Political Connections · Bribes & Favors",
    neonSign: "BIG MAN LOUNGE",
    accentColor: "#eab308",
    shellVariant: "dating",
    preset: "patron_3",
    floors: ["wood_planks", "tile_grimy", "wood_planks"],
    wallTint: "#74614d",
    lightColor: "#fde68a",
    glassInterior: true,
    roomLabels: ["EXECUTIVE CIGAR PARLOR", "DEAL SALON", "SECRET PATRONAGE STUDY"],
    stations: [
      {
        id: "exec_suite",
        roomIdx: 0,
        slot: "center",
        label: "Executive Cigar Lounge",
        subtitle: "Call in favors & protect syndicate fronts",
        propKind: "lounge_couch",
        pose: "chill",
        quickActions: [{ id: "ledger", label: "Meet Big Men", kind: "open_ledger", accent: "gold" }],
      },
      {
        id: "deal_desk",
        roomIdx: 2,
        slot: "back",
        label: "Secret Patronage Desk",
        subtitle: "Negotiate political cover & contracts",
        propKind: "exec_desk",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Patronage Deals", kind: "open_ledger", accent: "amber" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "bar_counter", slot: "nw" },
      { roomIdx: 0, kind: "bar_stool", slot: "n_left" },
      { roomIdx: 0, kind: "potted_palm", slot: "ne" },
      { roomIdx: 0, kind: "floor_lamp", slot: "sw" },
      { roomIdx: 0, kind: "cocktail_table", slot: "se" },
      { roomIdx: 1, kind: "leather_sofa", slot: "n_mid", color: "#451a03" },
      { roomIdx: 1, kind: "trophy_case", slot: "ne" },
      { roomIdx: 1, kind: "cocktail_table", slot: "w_south" },
      { roomIdx: 2, kind: "bookshelf", slot: "nw" },
      { roomIdx: 2, kind: "globe_stand", slot: "ne" },
      { roomIdx: 2, kind: "gold_pallet", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "portrait_gallery", wall: "N" },
      { roomIdx: 1, kind: "crest_banner", wall: "E", color: "#eab308" },
      { roomIdx: 2, kind: "dossier_wall", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#7f1d1d", borderColor: "#eab308", wRatio: 0.68, dRatio: 0.6 },
      { roomIdx: 2, kind: "solid", color: "#1c1917", borderColor: "#eab308", wRatio: 0.58, dRatio: 0.56 },
    ],
    staff: [
      { name: "Hon. Agyemang", role: "Senior Patron", stationIdx: 1, skin: "#67402a", top: "#1e293b", pants: "#0f172a", shoes: "#09090b" },
    ],
    defaultLedgerLabel: "Big Man Network",
  },
  mercs: {
    opKey: "mercs",
    title: "Mercenary Exchange Barracks",
    subtitle: "Hire Guns · List Crew on Global Exchange",
    neonSign: "MERC EXCHANGE",
    accentColor: "#ef4444",
    shellVariant: "syndicate",
    preset: "barracks_4",
    floors: ["concrete_stained", "garage", "concrete_raw", "concrete_stained"],
    wallTint: "#675954",
    lightColor: "#fed7aa",
    roomLabels: ["CONTRACT WAR ROOM", "MERC WEAPONS BAY", "BUNK QUARTERS", "STAGING YARD"],
    stations: [
      {
        id: "merc_board",
        roomIdx: 0,
        slot: "center",
        label: "Mercenary Contract Desk",
        subtitle: "Recruit hired muscle or rent out crew",
        propKind: "war_table",
        pose: "guard",
        quickActions: [{ id: "ledger", label: "Browse Mercenaries", kind: "open_ledger", accent: "rose" }],
      },
      {
        id: "merc_rack",
        roomIdx: 1,
        slot: "back",
        label: "Mercenary Gear Bay",
        subtitle: "Inspect combat stats & buyout rates",
        propKind: "weapon_rack",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Merc Exchange", kind: "open_ledger", accent: "gold" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "file_cabinet", slot: "nw" },
      { roomIdx: 0, kind: "flag_banner", slot: "ne", color: "#ef4444" },
      { roomIdx: 0, kind: "coffee_station", slot: "sw" },
      { roomIdx: 1, kind: "ammo_crates", slot: "nw" },
      { roomIdx: 1, kind: "gear_mannequin", slot: "ne" },
      { roomIdx: 1, kind: "target_stand", slot: "e_mid" },
      { roomIdx: 2, kind: "bunk_bed", slot: "nw" },
      { roomIdx: 2, kind: "bunk_bed", slot: "ne" },
      { roomIdx: 2, kind: "oil_drum", slot: "sw" },
      { roomIdx: 3, kind: "sandbag_wall", slot: "nw" },
      { roomIdx: 3, kind: "sandbag_wall", slot: "ne" },
      { roomIdx: 3, kind: "ammo_crates", slot: "w_south" },
      { roomIdx: 3, kind: "oil_drum", slot: "e_south" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "tactical_map", wall: "N" },
      { roomIdx: 0, kind: "dossier_wall", wall: "W" },
      { roomIdx: 1, kind: "crest_banner", wall: "E", color: "#ef4444" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#292524", borderColor: "#ef4444", wRatio: 0.64, dRatio: 0.56 },
      { roomIdx: 3, kind: "hazard", color: "#ef4444", borderColor: "#18181b", wRatio: 0.72, dRatio: 0.44 },
    ],
    staff: [
      { name: "Captain Doku", role: "Merc Broker", stationIdx: 0, skin: "#5c3923", top: "#7f1d1d", pants: "#18181b", shoes: "#111827" },
    ],
    defaultLedgerLabel: "Mercenary Exchange",
  },
  crew: {
    opKey: "crew",
    title: "Syndicate Crew Barracks",
    subtitle: "Roll Call · Drills · Morale & Assignments",
    neonSign: "CREW BARRACKS",
    accentColor: "#f59e0b",
    shellVariant: "syndicate",
    preset: "crew_hq_4",
    floors: ["wood_planks", "concrete_raw", "linoleum_worn", "concrete_stained"],
    wallTint: "#726759",
    lightColor: "#fef3c7",
    roomLabels: ["ROLL CALL HALL", "DRILL GYM", "CREW LOUNGE", "LOCKER & PAY BAY"],
    stations: [
      {
        id: "roll_call",
        roomIdx: 0,
        slot: "center",
        label: "Crew Command Table",
        subtitle: "Click any 3D operative to command, train or pay",
        propKind: "war_table",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Full Crew Roster", kind: "open_ledger", accent: "gold" }],
      },
      {
        id: "barracks_gym",
        roomIdx: 1,
        slot: "center",
        label: "Tactical Drill Ring",
        subtitle: "Run Street Drills & upgrade stats",
        propKind: "sparring_ring",
        pose: "combo",
        quickActions: [{ id: "ledger", label: "Manage Training", kind: "open_ledger", accent: "emerald" }],
      },
      {
        id: "barracks_lounge",
        roomIdx: 2,
        slot: "center",
        label: "Morale & Pay Lounge",
        subtitle: "Drop spot bonuses & inspect gear loadouts",
        propKind: "lounge_couch",
        pose: "chill",
        quickActions: [{ id: "ledger", label: "Crew Morale & Gear", kind: "open_ledger", accent: "amber" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "flag_banner", slot: "nw", color: "#f59e0b" },
      { roomIdx: 0, kind: "file_cabinet", slot: "ne" },
      { roomIdx: 0, kind: "coffee_station", slot: "w_south" },
      { roomIdx: 1, kind: "punching_bag", slot: "nw" },
      { roomIdx: 1, kind: "weight_rack", slot: "ne" },
      { roomIdx: 1, kind: "target_stand", slot: "se" },
      { roomIdx: 2, kind: "speaker_tower", slot: "nw" },
      { roomIdx: 2, kind: "cocktail_table", slot: "e_mid" },
      { roomIdx: 2, kind: "potted_palm", slot: "sw" },
      { roomIdx: 3, kind: "bunk_bed", slot: "nw" },
      { roomIdx: 3, kind: "bunk_bed", slot: "ne" },
      { roomIdx: 3, kind: "clothes_rack", slot: "sw" },
      { roomIdx: 3, kind: "gear_mannequin", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "tactical_map", wall: "N" },
      { roomIdx: 1, kind: "crest_banner", wall: "E", color: "#f59e0b" },
      { roomIdx: 2, kind: "gold_records", wall: "W" },
      { roomIdx: 3, kind: "chalkboard", wall: "E" },
    ],
    rugs: [
      { roomIdx: 1, kind: "ring", color: "#92400e", borderColor: "#fbbf24", wRatio: 0.72, dRatio: 0.68 },
      { roomIdx: 2, kind: "striped", color: "#292524", borderColor: "#f59e0b", wRatio: 0.64, dRatio: 0.56 },
    ],
    staff: [
      { name: "Sarge Boateng", role: "Drill Sergeant", stationIdx: 1, skin: "#5f3b26", top: "#d97706", pants: "#1c1917", shoes: "#0c0a09" },
    ],
    defaultLedgerLabel: "Crew Roster",
  },
  market: {
    opKey: "market",
    title: "Obuasi Open-Air Trade Market",
    subtitle: "Live Street Deals · Bulk Contraband Exchange",
    neonSign: "OBUASI MARKET",
    accentColor: "#22c55e",
    shellVariant: "syndicate",
    preset: "bazaar_4",
    floors: ["concrete_stained", "linoleum_worn", "concrete_raw", "garage"],
    wallTint: "#796d5c",
    lightColor: "#fef9c3",
    roomLabels: ["SPICE & PRODUCE STALLS", "BROKER COUNTER", "GOODS & APPAREL ALLEY", "BULK CARGO BAY"],
    stations: [
      {
        id: "trade_counter",
        roomIdx: 1,
        slot: "center",
        label: "Market Broker Counter",
        subtitle: "Flip street stock & player listings",
        propKind: "cash_register",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Open Trade Market", kind: "open_ledger", accent: "emerald" }],
      },
      {
        id: "bulk_crates",
        roomIdx: 3,
        slot: "center",
        label: "Bulk Cargo Bay",
        subtitle: "Inspect warehouse inventory & demand",
        propKind: "crate_pallet",
        pose: "work",
        quickActions: [{ id: "ledger", label: "View Listings", kind: "open_ledger", accent: "gold" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "market_stall", slot: "nw", color: "#16a34a" },
      { roomIdx: 0, kind: "market_stall", slot: "ne", color: "#ea580c" },
      { roomIdx: 0, kind: "spice_sacks", slot: "sw" },
      { roomIdx: 0, kind: "jollof_pot", slot: "e_south" },
      { roomIdx: 1, kind: "brass_scale", slot: "nw" },
      { roomIdx: 1, kind: "spice_sacks", slot: "ne" },
      { roomIdx: 1, kind: "money_cart", slot: "se" },
      { roomIdx: 2, kind: "clothes_rack", slot: "nw" },
      { roomIdx: 2, kind: "market_stall", slot: "ne", color: "#2563eb" },
      { roomIdx: 2, kind: "potted_palm", slot: "sw" },
      { roomIdx: 3, kind: "oil_drum", slot: "nw" },
      { roomIdx: 3, kind: "spice_sacks", slot: "ne" },
      { roomIdx: 3, kind: "ammo_crates", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "menu_board", wall: "N", color: "#15803d" },
      { roomIdx: 1, kind: "ticker_screen", wall: "N", color: "#22c55e" },
      { roomIdx: 3, kind: "chalkboard", wall: "E" },
    ],
    rugs: [
      { roomIdx: 1, kind: "solid", color: "#14532d", borderColor: "#4ade80", wRatio: 0.62, dRatio: 0.56 },
      { roomIdx: 3, kind: "hazard", color: "#eab308", borderColor: "#18181b", wRatio: 0.72, dRatio: 0.44 },
    ],
    staff: [
      { name: "Maame Serwaa", role: "Market Queen", stationIdx: 0, skin: "#744931", top: "#16a34a", pants: "#1c1917", shoes: "#09090b" },
    ],
    defaultLedgerLabel: "Trade Market",
  },
  rivalevents: {
    opKey: "rivalevents",
    title: "Turf Intel & Dispatch Center",
    subtitle: "Rival Sightings · Live Street Alerts",
    neonSign: "TURF INTEL HQ",
    accentColor: "#f43f5e",
    shellVariant: "syndicate",
    preset: "intel_3",
    floors: ["concrete_raw", "wood_planks", "linoleum_worn"],
    wallTint: "#635a64",
    lightColor: "#ffe4e6",
    glassInterior: true,
    roomLabels: ["LIVE RADAR ROOM", "DOSSIER ARCHIVE", "DISPATCH RADIO ROOM"],
    stations: [
      {
        id: "radar_table",
        roomIdx: 0,
        slot: "center",
        label: "City Street Radar Table",
        subtitle: "Track rival raids, drops & flash events",
        propKind: "war_table",
        pose: "work",
        quickActions: [{ id: "ledger", label: "View Rival Events", kind: "open_ledger", accent: "rose" }],
      },
      {
        id: "comms_desk",
        roomIdx: 2,
        slot: "back",
        label: "Wiretap Radio Desk",
        subtitle: "Intercept street chatter & respond fast",
        propKind: "server_rack",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Event Feed", kind: "open_ledger", accent: "cyan" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "antenna_mast", slot: "nw" },
      { roomIdx: 0, kind: "security_cam_pole", slot: "ne" },
      { roomIdx: 0, kind: "coffee_station", slot: "sw" },
      { roomIdx: 0, kind: "burner_bin", slot: "se" },
      { roomIdx: 1, kind: "file_cabinet", slot: "nw" },
      { roomIdx: 1, kind: "bookshelf", slot: "ne" },
      { roomIdx: 1, kind: "globe_stand", slot: "se" },
      { roomIdx: 2, kind: "cable_rack", slot: "nw" },
      { roomIdx: 2, kind: "antenna_mast", slot: "ne" },
      { roomIdx: 2, kind: "burner_bin", slot: "sw" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "radar_screen", wall: "N", color: "#f43f5e" },
      { roomIdx: 0, kind: "tactical_map", wall: "W" },
      { roomIdx: 1, kind: "dossier_wall", wall: "N" },
      { roomIdx: 2, kind: "matrix_display", wall: "E", color: "#f43f5e" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#4c0519", borderColor: "#f43f5e", wRatio: 0.68, dRatio: 0.58 },
    ],
    staff: [
      { name: "Scout Nii", role: "Intel Officer", stationIdx: 0, skin: "#67402a", top: "#e11d48", pants: "#18181b", shoes: "#09090b" },
    ],
    defaultLedgerLabel: "Rival Events",
  },
  encyclopedia: {
    opKey: "encyclopedia",
    title: "Syndicate Dossier Archive",
    subtitle: "Obuasi Lore · Systems Guide & Codex",
    neonSign: "SYNDICATE CODEX",
    accentColor: "#60a5fa",
    shellVariant: "dating",
    preset: "library_3",
    floors: ["wood_planks", "linoleum_worn", "wood_planks"],
    wallTint: "#686e7a",
    lightColor: "#dbeafe",
    glassInterior: true,
    roomLabels: ["GRAND READING HALL", "LORE ARCHIVE STACKS", "KINGPIN STUDY"],
    stations: [
      {
        id: "codex_shelves",
        roomIdx: 1,
        slot: "center",
        label: "Dossier Archive Library",
        subtitle: "Browse hustles, fronts, rivals & mechanics",
        propKind: "intel_archive",
        pose: "idle",
        quickActions: [{ id: "ledger", label: "Open Codex", kind: "open_ledger", accent: "cyan" }],
      },
      {
        id: "study_desk",
        roomIdx: 2,
        slot: "back",
        label: "Kingpin Study Desk",
        subtitle: "Review formulas, perks & combat tips",
        propKind: "exec_desk",
        pose: "work",
        quickActions: [{ id: "ledger", label: "Read Guide", kind: "open_ledger", accent: "gold" }],
      },
    ],
    decor: [
      { roomIdx: 0, kind: "bookshelf", slot: "nw" },
      { roomIdx: 0, kind: "bookshelf", slot: "ne" },
      { roomIdx: 0, kind: "globe_stand", slot: "n_mid" },
      { roomIdx: 0, kind: "leather_sofa", slot: "w_south", color: "#1e3a8a" },
      { roomIdx: 0, kind: "trophy_case", slot: "e_south" },
      { roomIdx: 0, kind: "floor_lamp", slot: "sw" },
      { roomIdx: 1, kind: "bookshelf", slot: "nw" },
      { roomIdx: 1, kind: "file_cabinet", slot: "ne" },
      { roomIdx: 1, kind: "potted_palm", slot: "sw" },
      { roomIdx: 2, kind: "bookshelf", slot: "nw" },
      { roomIdx: 2, kind: "globe_stand", slot: "ne" },
      { roomIdx: 2, kind: "floor_lamp", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "portrait_gallery", wall: "N" },
      { roomIdx: 0, kind: "crest_banner", wall: "W", color: "#3b82f6" },
      { roomIdx: 1, kind: "dossier_wall", wall: "W" },
      { roomIdx: 2, kind: "chalkboard", wall: "E" },
    ],
    rugs: [
      { roomIdx: 0, kind: "solid", color: "#1e3a8a", borderColor: "#93c5fd", wRatio: 0.72, dRatio: 0.6 },
      { roomIdx: 2, kind: "solid", color: "#172554", borderColor: "#60a5fa", wRatio: 0.6, dRatio: 0.56 },
    ],
    staff: [
      { name: "Elder Kofi", role: "Archivist", stationIdx: 0, skin: "#6d452e", top: "#2563eb", pants: "#1e293b", shoes: "#111827" },
    ],
    defaultLedgerLabel: "Open Codex",
  },
};

const _compiledCache = new Map<string, OperationCompoundSpec>();

export const ALL_OPERATION_COMPOUND_KEYS = Object.keys(BLUEPRINTS);

export function hasOperationCompoundSpec(opKey: string): boolean {
  return Boolean(BLUEPRINTS[opKey]);
}

export function getOperationCompoundSpec(opKey: string): OperationCompoundSpec {
  const existing = _compiledCache.get(opKey);
  if (existing) return existing;
  const tpl = BLUEPRINTS[opKey] || BLUEPRINTS.market;
  const spec = compileBlueprint(tpl);
  _compiledCache.set(opKey, spec);
  return spec;
}

function hashCompoundKey(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function round2(n: number): number {
  return Math.round(n * 20) / 20;
}

function clampDoor(pos: number, lo: number, hi: number, width: number): number {
  const pad = width * 0.5 + 0.55;
  if (hi - lo <= pad * 2) return (lo + hi) * 0.5;
  return Math.max(lo + pad, Math.min(hi - pad, pos));
}

function buildDistinctBusinessGeom(
  key: string,
  kind: "hustle" | "front",
  tier: number
): { geom: PresetGeomDef; archName: string; roomCount: number } {
  const t = Math.max(1, Math.min(8, Math.round(tier || 1)));
  const rng = seededRand(hashCompoundKey(`${kind}:${key}:t${t}`));
  const baseMinW = kind === "front" ? 7.6 : 7.0;
  const hw = round2(baseMinW + (t - 1) * 0.68 + rng() * 1.35);
  const hd = round2((kind === "front" ? 4.5 : 4.25) + (t - 1) * 0.28 + rng() * 0.85);
  const bounds = { minX: -hw, maxX: hw, minZ: -hd, maxZ: hd };
  const extDoorStyle = t >= 7 ? "vault_heavy" : t >= 5 ? "open_arch" : t >= 3 ? "hinged_wood" : (rng() > 0.5 ? "open_arch" : "metal_grille");
  const intDoorStyle = t >= 5 ? "open_arch" : (rng() > 0.45 ? "open_arch" : "hinged_wood");
  const hasWire = kind === "hustle" && t <= 2;
  const hasGlass = t >= 2 || kind === "front";
  const hasWin = t >= 3 || rng() > 0.35;
  const hasZinc = kind === "hustle" && t === 1 && rng() > 0.4;

  // Room count escalates with tier (Tier 1-2: 2 rooms -> preserves unit test contract)
  if (t <= 2) {
    const modes = ["v_left", "v_right", "h_north", "h_south"] as const;
    const mode = modes[Math.floor(rng() * modes.length)];
    if (mode === "v_left" || mode === "v_right") {
      const frac = mode === "v_left" ? 0.52 + rng() * 0.14 : 0.34 + rng() * 0.14;
      const sx = round2(bounds.minX + (bounds.maxX - bounds.minX) * frac);
      const entryX = clampDoor((bounds.minX + sx) * 0.5, bounds.minX, sx, 2.0);
      const intZ = clampDoor(rng() * 1.2 - 0.6, bounds.minZ, bounds.maxZ, 1.8);
      return {
        archName: `${kind}_2_${mode}`,
        roomCount: 2,
        geom: {
          bounds,
          pilasters: [
            [bounds.minX, bounds.minZ], [sx, bounds.minZ], [bounds.maxX, bounds.minZ],
            [bounds.minX, bounds.maxZ], [sx, bounds.maxZ], [bounds.maxX, bounds.maxZ],
          ],
          roomRects: [
            { id: "main_floor", x1: bounds.minX, x2: sx, z1: bounds.minZ, z2: bounds.maxZ },
            { id: "back_suite", x1: sx, x2: bounds.maxX, z1: bounds.minZ, z2: bounds.maxZ },
          ],
          buildWalls: (c, g) => [
            { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: hasWin, hasBarbedWire: hasWire, hasZincPatch: hasZinc },
            { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: t >= 2, doors: [{ id: "main_entry", pos: entryX, width: 2.0, style: extDoorStyle }] },
            { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: hasWin },
            { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasBarbedWire: hasWire },
            { id: "int_v", axis: "V", fixed: sx, a: bounds.minZ, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: g || hasGlass, doors: [{ id: "d_main", pos: intZ, width: 1.85, style: intDoorStyle }] },
          ],
        },
      };
    } else {
      const frac = mode === "h_north" ? 0.52 + rng() * 0.12 : 0.36 + rng() * 0.12;
      const sz = round2(bounds.minZ + (bounds.maxZ - bounds.minZ) * frac);
      const entryX = clampDoor((rng() - 0.5) * hw * 0.8, bounds.minX, bounds.maxX, 2.0);
      const intX = clampDoor((rng() - 0.5) * hw * 0.7, bounds.minX, bounds.maxX, 1.9);
      return {
        archName: `${kind}_2_${mode}`,
        roomCount: 2,
        geom: {
          bounds,
          pilasters: [
            [bounds.minX, bounds.minZ], [0, bounds.minZ], [bounds.maxX, bounds.minZ],
            [bounds.minX, sz], [bounds.maxX, sz],
            [bounds.minX, bounds.maxZ], [0, bounds.maxZ], [bounds.maxX, bounds.maxZ],
          ],
          roomRects: mode === "h_north"
            ? [
                { id: "main_floor", x1: bounds.minX, x2: bounds.maxX, z1: bounds.minZ, z2: sz },
                { id: "back_suite", x1: bounds.minX, x2: bounds.maxX, z1: sz, z2: bounds.maxZ },
              ]
            : [
                { id: "main_floor", x1: bounds.minX, x2: bounds.maxX, z1: sz, z2: bounds.maxZ },
                { id: "back_suite", x1: bounds.minX, x2: bounds.maxX, z1: bounds.minZ, z2: sz },
              ],
          buildWalls: (c, g) => [
            { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: hasWin, hasBarbedWire: hasWire },
            { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: t >= 2, doors: [{ id: "main_entry", pos: entryX, width: 2.1, style: extDoorStyle }] },
            { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: hasWin },
            { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasZincPatch: hasZinc },
            { id: "int_h", axis: "H", fixed: sz, a: bounds.minX, b: bounds.maxX, side: "INT", color: c, hasGlassPartition: g || hasGlass, doors: [{ id: "d_main", pos: intX, width: 1.9, style: intDoorStyle }] },
          ],
        },
      };
    }
  }

  // Tier 3–4: 4 distinct 3-room architectural layouts
  if (t <= 4) {
    const modes = ["L_right", "L_left", "T_north", "T_south"] as const;
    const mode = modes[Math.floor(rng() * modes.length)];
    const sx = round2(bounds.minX + (bounds.maxX - bounds.minX) * (mode === "L_left" ? 0.36 + rng() * 0.1 : mode === "L_right" ? 0.54 + rng() * 0.1 : 0.43 + rng() * 0.14));
    const sz = round2(bounds.minZ + (bounds.maxZ - bounds.minZ) * (mode === "T_north" ? 0.52 + rng() * 0.08 : mode === "T_south" ? 0.4 + rng() * 0.08 : 0.46 + rng() * 0.1));
    if (mode === "L_right") {
      return {
        archName: `${kind}_3_L_right`,
        roomCount: 3,
        geom: {
          bounds,
          pilasters: [
            [bounds.minX, bounds.minZ], [sx, bounds.minZ], [bounds.maxX, bounds.minZ],
            [bounds.minX, bounds.maxZ], [sx, bounds.maxZ], [bounds.maxX, bounds.maxZ],
          ],
          roomRects: [
            { id: "grand_front", x1: bounds.minX, x2: sx, z1: bounds.minZ, z2: bounds.maxZ },
            { id: "ops_suite", x1: sx, x2: bounds.maxX, z1: bounds.minZ, z2: sz },
            { id: "vip_salon", x1: sx, x2: bounds.maxX, z1: sz, z2: bounds.maxZ },
          ],
          buildWalls: (c) => [
            { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
            { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: clampDoor((bounds.minX + sx) * 0.5, bounds.minX, sx, 2.2), width: 2.2, style: extDoorStyle }] },
            { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
            { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
            { id: "int_v", axis: "V", fixed: sx, a: bounds.minZ, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_ops", pos: clampDoor((bounds.minZ + sz) * 0.5, bounds.minZ, sz, 1.8), width: 1.8, style: "open_arch" }, { id: "d_vip", pos: clampDoor((sz + bounds.maxZ) * 0.5, sz, bounds.maxZ, 1.8), width: 1.8, style: "open_arch" }] },
            { id: "int_h", axis: "H", fixed: sz, a: sx, b: bounds.maxX, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_mid", pos: clampDoor((sx + bounds.maxX) * 0.5, sx, bounds.maxX, 1.7), width: 1.7, style: "open_arch" }] },
          ],
        },
      };
    }
    if (mode === "L_left") {
      return {
        archName: `${kind}_3_L_left`,
        roomCount: 3,
        geom: {
          bounds,
          pilasters: [
            [bounds.minX, bounds.minZ], [sx, bounds.minZ], [bounds.maxX, bounds.minZ],
            [bounds.minX, bounds.maxZ], [sx, bounds.maxZ], [bounds.maxX, bounds.maxZ],
          ],
          roomRects: [
            { id: "grand_front", x1: sx, x2: bounds.maxX, z1: bounds.minZ, z2: bounds.maxZ },
            { id: "ops_suite", x1: bounds.minX, x2: sx, z1: bounds.minZ, z2: sz },
            { id: "vip_salon", x1: bounds.minX, x2: sx, z1: sz, z2: bounds.maxZ },
          ],
          buildWalls: (c) => [
            { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
            { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: clampDoor((sx + bounds.maxX) * 0.5, sx, bounds.maxX, 2.2), width: 2.2, style: extDoorStyle }] },
            { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
            { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
            { id: "int_v", axis: "V", fixed: sx, a: bounds.minZ, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_ops", pos: clampDoor((bounds.minZ + sz) * 0.5, bounds.minZ, sz, 1.8), width: 1.8, style: "open_arch" }, { id: "d_vip", pos: clampDoor((sz + bounds.maxZ) * 0.5, sz, bounds.maxZ, 1.8), width: 1.8, style: "open_arch" }] },
            { id: "int_h", axis: "H", fixed: sz, a: bounds.minX, b: sx, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_mid", pos: clampDoor((bounds.minX + sx) * 0.5, bounds.minX, sx, 1.7), width: 1.7, style: "open_arch" }] },
          ],
        },
      };
    }
    if (mode === "T_north") {
      return {
        archName: `${kind}_3_T_north`,
        roomCount: 3,
        geom: {
          bounds,
          pilasters: [
            [bounds.minX, bounds.minZ], [sx, bounds.minZ], [bounds.maxX, bounds.minZ],
            [bounds.minX, sz], [bounds.maxX, sz],
            [bounds.minX, bounds.maxZ], [sx, bounds.maxZ], [bounds.maxX, bounds.maxZ],
          ],
          roomRects: [
            { id: "grand_front", x1: bounds.minX, x2: bounds.maxX, z1: bounds.minZ, z2: sz },
            { id: "ops_suite", x1: bounds.minX, x2: sx, z1: sz, z2: bounds.maxZ },
            { id: "vip_salon", x1: sx, x2: bounds.maxX, z1: sz, z2: bounds.maxZ },
          ],
          buildWalls: (c) => [
            { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
            { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: clampDoor((bounds.minX + sx) * 0.5, bounds.minX, sx, 2.2), width: 2.2, style: extDoorStyle }] },
            { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
            { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
            { id: "int_h", axis: "H", fixed: sz, a: bounds.minX, b: bounds.maxX, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_sw", pos: clampDoor((bounds.minX + sx) * 0.5, bounds.minX, sx, 1.9), width: 1.9, style: "open_arch" }, { id: "d_se", pos: clampDoor((sx + bounds.maxX) * 0.5, sx, bounds.maxX, 1.9), width: 1.9, style: "open_arch" }] },
            { id: "int_v", axis: "V", fixed: sx, a: sz, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_mid", pos: clampDoor((sz + bounds.maxZ) * 0.5, sz, bounds.maxZ, 1.7), width: 1.7, style: "open_arch" }] },
          ],
        },
      };
    }
    return {
      archName: `${kind}_3_T_south`,
      roomCount: 3,
      geom: {
        bounds,
        pilasters: [
          [bounds.minX, bounds.minZ], [sx, bounds.minZ], [bounds.maxX, bounds.minZ],
          [bounds.minX, sz], [bounds.maxX, sz],
          [bounds.minX, bounds.maxZ], [sx, bounds.maxZ], [bounds.maxX, bounds.maxZ],
        ],
        roomRects: [
          { id: "grand_front", x1: bounds.minX, x2: bounds.maxX, z1: sz, z2: bounds.maxZ },
          { id: "ops_suite", x1: bounds.minX, x2: sx, z1: bounds.minZ, z2: sz },
          { id: "vip_salon", x1: sx, x2: bounds.maxX, z1: bounds.minZ, z2: sz },
        ],
        buildWalls: (c) => [
          { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
          { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: 0, width: 2.3, style: extDoorStyle }] },
          { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
          { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
          { id: "int_h", axis: "H", fixed: sz, a: bounds.minX, b: bounds.maxX, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_nw", pos: clampDoor((bounds.minX + sx) * 0.5, bounds.minX, sx, 1.9), width: 1.9, style: "open_arch" }, { id: "d_ne", pos: clampDoor((sx + bounds.maxX) * 0.5, sx, bounds.maxX, 1.9), width: 1.9, style: "open_arch" }] },
          { id: "int_v", axis: "V", fixed: sx, a: bounds.minZ, b: sz, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_mid", pos: clampDoor((bounds.minZ + sz) * 0.5, bounds.minZ, sz, 1.7), width: 1.7, style: "open_arch" }] },
        ],
      },
    };
  }

  // Tier 5–6: 4 distinct luxury 4-room villa layouts
  if (t <= 6) {
    const modes = ["quad_asym", "wing_wrap", "atrium_wrap", "bunker_split"] as const;
    const mode = modes[Math.floor(rng() * modes.length)];
    if (mode === "quad_asym") {
      const sx = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.43 + rng() * 0.14));
      const sz = round2(bounds.minZ + (bounds.maxZ - bounds.minZ) * (0.44 + rng() * 0.12));
      return {
        archName: `${kind}_4_quad_asym`,
        roomCount: 4,
        geom: {
          bounds,
          pilasters: [
            [bounds.minX, bounds.minZ], [sx, bounds.minZ], [bounds.maxX, bounds.minZ],
            [bounds.minX, sz], [bounds.maxX, sz],
            [bounds.minX, bounds.maxZ], [sx, bounds.maxZ], [bounds.maxX, bounds.maxZ],
          ],
          roomRects: [
            { id: "grand_atrium", x1: bounds.minX, x2: sx, z1: bounds.minZ, z2: sz },
            { id: "ops_wing", x1: sx, x2: bounds.maxX, z1: bounds.minZ, z2: sz },
            { id: "vip_lounge", x1: bounds.minX, x2: sx, z1: sz, z2: bounds.maxZ },
            { id: "vault_gallery", x1: sx, x2: bounds.maxX, z1: sz, z2: bounds.maxZ },
          ],
          buildWalls: (c) => [
            { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
            { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: clampDoor((bounds.minX + sx) * 0.5, bounds.minX, sx, 2.3), width: 2.3, style: extDoorStyle }] },
            { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
            { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
            { id: "int_v", axis: "V", fixed: sx, a: bounds.minZ, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_top", pos: clampDoor((bounds.minZ + sz) * 0.5, bounds.minZ, sz, 1.9), width: 1.9, style: "open_arch" }, { id: "d_bot", pos: clampDoor((sz + bounds.maxZ) * 0.5, sz, bounds.maxZ, 1.9), width: 1.9, style: "open_arch" }] },
            { id: "int_h", axis: "H", fixed: sz, a: bounds.minX, b: bounds.maxX, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_l", pos: clampDoor((bounds.minX + sx) * 0.5, bounds.minX, sx, 1.9), width: 1.9, style: "open_arch" }, { id: "d_r", pos: clampDoor((sx + bounds.maxX) * 0.5, sx, bounds.maxX, 1.9), width: 1.9, style: "open_arch" }] },
          ],
        },
      };
    }
    if (mode === "wing_wrap") {
      const x1 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.31 + rng() * 0.05));
      const x2 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.64 + rng() * 0.05));
      const sz = round2(bounds.minZ + (bounds.maxZ - bounds.minZ) * (0.5 + rng() * 0.08));
      return {
        archName: `${kind}_4_wing_wrap`,
        roomCount: 4,
        geom: {
          bounds,
          pilasters: [
            [bounds.minX, bounds.minZ], [x1, bounds.minZ], [x2, bounds.minZ], [bounds.maxX, bounds.minZ],
            [bounds.minX, bounds.maxZ], [bounds.maxX, bounds.maxZ],
          ],
          roomRects: [
            { id: "grand_atrium", x1: bounds.minX, x2: bounds.maxX, z1: sz, z2: bounds.maxZ },
            { id: "ops_wing", x1: bounds.minX, x2: x1, z1: bounds.minZ, z2: sz },
            { id: "vip_lounge", x1: x1, x2: x2, z1: bounds.minZ, z2: sz },
            { id: "vault_gallery", x1: x2, x2: bounds.maxX, z1: bounds.minZ, z2: sz },
          ],
          buildWalls: (c) => [
            { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
            { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: 0, width: 2.5, style: extDoorStyle }] },
            { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
            { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
            { id: "int_h", axis: "H", fixed: sz, a: bounds.minX, b: bounds.maxX, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_w", pos: (bounds.minX + x1) * 0.5, width: 1.8, style: "open_arch" }, { id: "d_c", pos: (x1 + x2) * 0.5, width: 1.9, style: "open_arch" }, { id: "d_e", pos: (x2 + bounds.maxX) * 0.5, width: 1.8, style: "open_arch" }] },
            { id: "int_v1", axis: "V", fixed: x1, a: bounds.minZ, b: sz, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_1", pos: (bounds.minZ + sz) * 0.5, width: 1.7, style: "open_arch" }] },
            { id: "int_v2", axis: "V", fixed: x2, a: bounds.minZ, b: sz, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_2", pos: (bounds.minZ + sz) * 0.5, width: 1.7, style: "open_arch" }] },
          ],
        },
      };
    }
    if (mode === "atrium_wrap") {
      const x1 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.31 + rng() * 0.05));
      const x2 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.64 + rng() * 0.05));
      const sz = round2(bounds.minZ + (bounds.maxZ - bounds.minZ) * (0.44 + rng() * 0.08));
      return {
        archName: `${kind}_4_atrium_wrap`,
        roomCount: 4,
        geom: {
          bounds,
          pilasters: [
            [bounds.minX, bounds.minZ], [bounds.maxX, bounds.minZ],
            [bounds.minX, bounds.maxZ], [x1, bounds.maxZ], [x2, bounds.maxZ], [bounds.maxX, bounds.maxZ],
          ],
          roomRects: [
            { id: "grand_atrium", x1: bounds.minX, x2: bounds.maxX, z1: bounds.minZ, z2: sz },
            { id: "ops_wing", x1: bounds.minX, x2: x1, z1: sz, z2: bounds.maxZ },
            { id: "vip_lounge", x1: x1, x2: x2, z1: sz, z2: bounds.maxZ },
            { id: "vault_gallery", x1: x2, x2: bounds.maxX, z1: sz, z2: bounds.maxZ },
          ],
          buildWalls: (c) => [
            { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
            { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: (x1 + x2) * 0.5, width: 2.3, style: extDoorStyle }] },
            { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
            { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
            { id: "int_h", axis: "H", fixed: sz, a: bounds.minX, b: bounds.maxX, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_w", pos: (bounds.minX + x1) * 0.5, width: 1.8, style: "open_arch" }, { id: "d_c", pos: (x1 + x2) * 0.5, width: 1.9, style: "open_arch" }, { id: "d_e", pos: (x2 + bounds.maxX) * 0.5, width: 1.8, style: "open_arch" }] },
            { id: "int_v1", axis: "V", fixed: x1, a: sz, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_1", pos: (sz + bounds.maxZ) * 0.5, width: 1.7, style: "open_arch" }] },
            { id: "int_v2", axis: "V", fixed: x2, a: sz, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_2", pos: (sz + bounds.maxZ) * 0.5, width: 1.7, style: "open_arch" }] },
          ],
        },
      };
    }
    const x1 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.31 + rng() * 0.05));
    const x2 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.65 + rng() * 0.05));
    const sz = round2(bounds.minZ + (bounds.maxZ - bounds.minZ) * (0.42 + rng() * 0.08));
    return {
      archName: `${kind}_4_bunker_split`,
      roomCount: 4,
      geom: {
        bounds,
        pilasters: [
          [bounds.minX, bounds.minZ], [x1, bounds.minZ], [x2, bounds.minZ], [bounds.maxX, bounds.minZ],
          [bounds.minX, bounds.maxZ], [x1, bounds.maxZ], [x2, bounds.maxZ], [bounds.maxX, bounds.maxZ],
        ],
        roomRects: [
          { id: "grand_atrium", x1, x2, z1: sz, z2: bounds.maxZ },
          { id: "ops_wing", x1: bounds.minX, x2: x1, z1: bounds.minZ, z2: bounds.maxZ },
          { id: "vip_lounge", x1, x2, z1: bounds.minZ, z2: sz },
          { id: "vault_gallery", x1: x2, x2: bounds.maxX, z1: bounds.minZ, z2: bounds.maxZ },
        ],
        buildWalls: (c) => [
          { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
          { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: (x1 + x2) * 0.5, width: 2.3, style: extDoorStyle }] },
          { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
          { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
          { id: "int_v1", axis: "V", fixed: x1, a: bounds.minZ, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_nw", pos: (bounds.minZ + sz) * 0.5, width: 1.7, style: "open_arch" }, { id: "d_sw", pos: (sz + bounds.maxZ) * 0.5, width: 1.8, style: "open_arch" }] },
          { id: "int_v2", axis: "V", fixed: x2, a: bounds.minZ, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_ne", pos: (bounds.minZ + sz) * 0.5, width: 1.7, style: "open_arch" }, { id: "d_se", pos: (sz + bounds.maxZ) * 0.5, width: 1.8, style: "open_arch" }] },
          { id: "int_h", axis: "H", fixed: sz, a: x1, b: x2, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_c", pos: (x1 + x2) * 0.5, width: 1.9, style: "open_arch" }] },
        ],
      },
    };
  }

  // Tier 7–8: 3 grand exotic 5-room estate/palace layouts!
  const modes = ["palace_5", "penthouse_5", "embassy_5"] as const;
  const mode = modes[Math.floor(rng() * modes.length)];
  if (mode === "palace_5") {
    const x1 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.29 + rng() * 0.05));
    const x2 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.66 + rng() * 0.05));
    const xm = round2((rng() - 0.5) * 1.4);
    const sz = round2(bounds.minZ + (bounds.maxZ - bounds.minZ) * (0.48 + rng() * 0.08));
    return {
      archName: `${kind}_5_palace`,
      roomCount: 5,
      geom: {
        bounds,
        pilasters: [
          [bounds.minX, bounds.minZ], [x1, bounds.minZ], [x2, bounds.minZ], [bounds.maxX, bounds.minZ],
          [bounds.minX, sz], [bounds.maxX, sz],
          [bounds.minX, bounds.maxZ], [xm, bounds.maxZ], [bounds.maxX, bounds.maxZ],
        ],
        roomRects: [
          { id: "throne_atrium", x1, x2, z1: bounds.minZ, z2: sz },
          { id: "tribute_gallery", x1: bounds.minX, x2: x1, z1: bounds.minZ, z2: sz },
          { id: "crown_vault", x1: x2, x2: bounds.maxX, z1: bounds.minZ, z2: sz },
          { id: "diplomatic_salon", x1: bounds.minX, x2: xm, z1: sz, z2: bounds.maxZ },
          { id: "emerald_court", x1: xm, x2: bounds.maxX, z1: sz, z2: bounds.maxZ },
        ],
        buildWalls: (c) => [
          { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
          { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: clampDoor((bounds.minX + xm) * 0.5, bounds.minX, xm, 2.5), width: 2.5, style: "open_arch" }] },
          { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
          { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
          { id: "int_h", axis: "H", fixed: sz, a: bounds.minX, b: bounds.maxX, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_tl", pos: (bounds.minX + x1) * 0.5, width: 1.8, style: "open_arch" }, { id: "d_tc", pos: (x1 + x2) * 0.5, width: 2.1, style: "open_arch" }, { id: "d_tr", pos: (x2 + bounds.maxX) * 0.5, width: 1.8, style: "open_arch" }] },
          { id: "int_vl", axis: "V", fixed: x1, a: bounds.minZ, b: sz, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_l", pos: (bounds.minZ + sz) * 0.5, width: 1.8, style: "open_arch" }] },
          { id: "int_vr", axis: "V", fixed: x2, a: bounds.minZ, b: sz, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_r", pos: (bounds.minZ + sz) * 0.5, width: 1.8, style: "open_arch" }] },
          { id: "int_vb", axis: "V", fixed: xm, a: sz, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_b", pos: (sz + bounds.maxZ) * 0.5, width: 2.0, style: "open_arch" }] },
        ],
      },
    };
  }
  if (mode === "penthouse_5") {
    const x1 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.31 + rng() * 0.05));
    const x2 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.64 + rng() * 0.05));
    const xm = round2((rng() - 0.5) * 1.4);
    const sz = round2(bounds.minZ + (bounds.maxZ - bounds.minZ) * (0.44 + rng() * 0.08));
    return {
      archName: `${kind}_5_penthouse`,
      roomCount: 5,
      geom: {
        bounds,
        pilasters: [
          [bounds.minX, bounds.minZ], [xm, bounds.minZ], [bounds.maxX, bounds.minZ],
          [bounds.minX, sz], [bounds.maxX, sz],
          [bounds.minX, bounds.maxZ], [x1, bounds.maxZ], [x2, bounds.maxZ], [bounds.maxX, bounds.maxZ],
        ],
        roomRects: [
          { id: "throne_atrium", x1: bounds.minX, x2: xm, z1: bounds.minZ, z2: sz },
          { id: "tribute_gallery", x1: xm, x2: bounds.maxX, z1: bounds.minZ, z2: sz },
          { id: "crown_vault", x1: bounds.minX, x2: x1, z1: sz, z2: bounds.maxZ },
          { id: "diplomatic_salon", x1: x1, x2: x2, z1: sz, z2: bounds.maxZ },
          { id: "emerald_court", x1: x2, x2: bounds.maxX, z1: sz, z2: bounds.maxZ },
        ],
        buildWalls: (c) => [
          { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
          { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: (x1 + x2) * 0.5, width: 2.5, style: "open_arch" }] },
          { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
          { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
          { id: "int_h", axis: "H", fixed: sz, a: bounds.minX, b: bounds.maxX, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_bl", pos: (bounds.minX + x1) * 0.5, width: 1.8, style: "open_arch" }, { id: "d_bc", pos: (x1 + x2) * 0.5, width: 2.0, style: "open_arch" }, { id: "d_br", pos: (x2 + bounds.maxX) * 0.5, width: 1.8, style: "open_arch" }] },
          { id: "int_vt", axis: "V", fixed: xm, a: bounds.minZ, b: sz, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_t", pos: (bounds.minZ + sz) * 0.5, width: 2.0, style: "open_arch" }] },
          { id: "int_vl", axis: "V", fixed: x1, a: sz, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_l", pos: (sz + bounds.maxZ) * 0.5, width: 1.8, style: "open_arch" }] },
          { id: "int_vr", axis: "V", fixed: x2, a: sz, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_r", pos: (sz + bounds.maxZ) * 0.5, width: 1.8, style: "open_arch" }] },
        ],
      },
    };
  }
  const x1 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.31 + rng() * 0.04));
  const x2 = round2(bounds.minX + (bounds.maxX - bounds.minX) * (0.65 + rng() * 0.04));
  const sz1 = round2(bounds.minZ + (bounds.maxZ - bounds.minZ) * (0.34 + rng() * 0.06));
  const sz2 = round2(bounds.minZ + (bounds.maxZ - bounds.minZ) * (0.66 + rng() * 0.06));
  return {
    archName: `${kind}_5_embassy`,
    roomCount: 5,
    geom: {
      bounds,
      pilasters: [
        [bounds.minX, bounds.minZ], [x1, bounds.minZ], [x2, bounds.minZ], [bounds.maxX, bounds.minZ],
        [bounds.minX, bounds.maxZ], [x1, bounds.maxZ], [x2, bounds.maxZ], [bounds.maxX, bounds.maxZ],
      ],
      roomRects: [
        { id: "throne_atrium", x1: bounds.minX, x2: x1, z1: bounds.minZ, z2: bounds.maxZ },
        { id: "tribute_gallery", x1: x2, x2: bounds.maxX, z1: bounds.minZ, z2: bounds.maxZ },
        { id: "crown_vault", x1, x2, z1: bounds.minZ, z2: sz1 },
        { id: "diplomatic_salon", x1, x2, z1: sz1, z2: sz2 },
        { id: "emerald_court", x1, x2, z1: sz2, z2: bounds.maxZ },
      ],
      buildWalls: (c) => [
        { id: "ext_n", axis: "H", fixed: bounds.minZ, a: bounds.minX, b: bounds.maxX, side: "N", color: c, hasWindow: true },
        { id: "ext_s", axis: "H", fixed: bounds.maxZ, a: bounds.minX, b: bounds.maxX, side: "S", color: c, hasWindow: true, doors: [{ id: "main_entry", pos: (x1 + x2) * 0.5, width: 2.3, style: "open_arch" }] },
        { id: "ext_w", axis: "V", fixed: bounds.minX, a: bounds.minZ, b: bounds.maxZ, side: "W", color: c, hasWindow: true },
        { id: "ext_e", axis: "V", fixed: bounds.maxX, a: bounds.minZ, b: bounds.maxZ, side: "E", color: c, hasWindow: true },
        { id: "int_v1", axis: "V", fixed: x1, a: bounds.minZ, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_l1", pos: (sz1 + sz2) * 0.5, width: 1.9, style: "open_arch" }] },
        { id: "int_v2", axis: "V", fixed: x2, a: bounds.minZ, b: bounds.maxZ, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_r1", pos: (sz1 + sz2) * 0.5, width: 1.9, style: "open_arch" }] },
        { id: "int_h1", axis: "H", fixed: sz1, a: x1, b: x2, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_h1", pos: (x1 + x2) * 0.5, width: 1.9, style: "open_arch" }] },
        { id: "int_h2", axis: "H", fixed: sz2, a: x1, b: x2, side: "INT", color: c, hasGlassPartition: true, doors: [{ id: "d_h2", pos: (x1 + x2) * 0.5, width: 1.9, style: "open_arch" }] },
      ],
    },
  };
}

function exoticizeFloors(baseFloors: FlatFloorKind[], tier: number, seed: number): FlatFloorKind[] {
  if (tier >= 7) {
    const sets: FlatFloorKind[][] = [
      ["marble_obsidian", "marble_cream", "jade_mosaic", "terrazzo_gold", "marble_obsidian"],
      ["marble_cream", "jade_mosaic", "marble_obsidian", "terrazzo_gold", "marble_cream"],
      ["jade_mosaic", "terrazzo_gold", "marble_obsidian", "marble_cream", "jade_mosaic"],
    ];
    return sets[seed % sets.length];
  }
  if (tier >= 5) {
    const sets: FlatFloorKind[][] = [
      ["marble_cream", "terrazzo_gold", "jade_mosaic", "marble_cream"],
      ["terrazzo_gold", "marble_cream", "wood_planks", "marble_obsidian"],
      ["jade_mosaic", "marble_cream", "terrazzo_gold", "tile_grimy"],
    ];
    return sets[seed % sets.length];
  }
  if (tier >= 3) {
    const sets: FlatFloorKind[][] = [
      [baseFloors[0] || "wood_planks", "terrazzo_gold", "marble_cream"],
      ["terrazzo_gold", baseFloors[1] || "tile_grimy", "wood_planks"],
      ["marble_cream", baseFloors[0] || "wood_planks", "tile_grimy"],
    ];
    return sets[seed % sets.length];
  }
  return baseFloors;
}

function exoticizeWallTint(baseTint: string, tier: number, seed: number): string {
  if (tier >= 7) {
    return ["#1e293b", "#0f3d3e", "#2e1a47", "#1f2937"][seed % 4];
  }
  if (tier >= 5) {
    return ["#312e3f", "#22423d", "#3d3328", "#2d3748"][seed % 4];
  }
  return baseTint;
}

function buildExoticDecorExtras(roomCount: number, tier: number, accent: string, seed: number): {
  decor: DecorItemTpl[];
  wallDecor: WallDecorItemTpl[];
  rugs: RugItemTpl[];
} {
  const decor: DecorItemTpl[] = [];
  const wallDecor: WallDecorItemTpl[] = [];
  const rugs: RugItemTpl[] = [];
  if (roomCount >= 3) {
    decor.push(
      { roomIdx: 2, kind: "potted_palm", slot: "nw" },
      { roomIdx: 2, kind: "leather_sofa", slot: "ne", color: tier >= 7 ? "#1e1b4b" : "#451a03" },
      { roomIdx: 2, kind: tier >= 5 ? "trophy_case" : "bookshelf", slot: "se" },
      { roomIdx: 2, kind: "cocktail_table", slot: "sw" }
    );
    wallDecor.push({ roomIdx: 2, kind: tier >= 5 ? "portrait_gallery" : "crest_banner", wall: "N", color: accent });
    rugs.push({ roomIdx: 2, kind: "solid", color: tier >= 7 ? "#4c0519" : "#1e293b", borderColor: "#eab308", wRatio: 0.62, dRatio: 0.54 });
  }
  if (roomCount >= 4) {
    decor.push(
      { roomIdx: 3, kind: tier >= 6 ? "gold_pallet" : "display_pedestal", slot: "nw" },
      { roomIdx: 3, kind: "globe_stand", slot: "ne" },
      { roomIdx: 3, kind: "velvet_stanchion", slot: "sw" },
      { roomIdx: 3, kind: "floor_lamp", slot: "se" }
    );
    wallDecor.push({ roomIdx: 3, kind: "neon_tube", wall: "E", color: tier >= 7 ? "#facc15" : accent });
    rugs.push({ roomIdx: 3, kind: "ring", color: tier >= 7 ? "#064e3b" : "#312e81", borderColor: "#facc15", wRatio: 0.64, dRatio: 0.56 });
  }
  if (roomCount >= 5) {
    decor.push(
      { roomIdx: 4, kind: "potted_palm", slot: "nw" },
      { roomIdx: 4, kind: "gold_pallet", slot: "ne" },
      { roomIdx: 4, kind: seed % 2 === 0 ? "trophy_case" : "bar_counter", slot: "sw" },
      { roomIdx: 4, kind: "laser_stanchion", slot: "se" },
      { roomIdx: 0, kind: "velvet_stanchion", slot: "s_left" },
      { roomIdx: 0, kind: "potted_palm", slot: "s_right" }
    );
    wallDecor.push({ roomIdx: 4, kind: "crest_banner", wall: "N", color: "#eab308" });
    rugs.push({ roomIdx: 4, kind: "solid", color: "#1c1917", borderColor: "#facc15", wRatio: 0.66, dRatio: 0.56 });
  }
  return { decor, wallDecor, rugs };
}

function getHustleTheme(hustleId?: string | null, businessName?: string): {
  wallTint: string;
  accent: string;
  floors: FlatFloorKind[];
  labels: [string, string];
  decor: DecorItemTpl[];
  wallDecor: WallDecorItemTpl[];
  rugs: RugItemTpl[];
} {
  const key = `${hustleId || ""} ${businessName || ""}`.toLowerCase();
  if (/chop|jollof|food|waakye|khebab|suya|kenkey|bofrot|kitchen|bar\b|drink|pito|sobolo|bakery|cafe|yam/.test(key)) {
    return {
      wallTint: "#8c6d53",
      accent: "#f97316",
      floors: ["linoleum_worn", "tile_grimy"],
      labels: ["DINING & SERVING", "KITCHEN & STASH"],
      decor: [
        { roomIdx: 0, kind: /bakery/.test(key) ? "bakery_case" : "jollof_pot", slot: "nw" },
        { roomIdx: 0, kind: "waiting_bench", slot: "w_south" },
        { roomIdx: 0, kind: "bar_stool", slot: "ne" },
        { roomIdx: 0, kind: "potted_palm", slot: "sw" },
        { roomIdx: 1, kind: "spice_sacks", slot: "nw" },
        { roomIdx: 1, kind: "jollof_pot", slot: "ne" },
        { roomIdx: 1, kind: "oil_drum", slot: "se" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "menu_board", wall: "N", color: "#9a3412" },
        { roomIdx: 1, kind: "chalkboard", wall: "E" },
      ],
      rugs: [{ roomIdx: 0, kind: "striped", color: "#7c2d12", borderColor: "#fb923c", wRatio: 0.56, dRatio: 0.5 }],
    };
  }
  if (/barber|salon|hair|beauty|spa|boutique|tailor|cloth|fashion|jersey|kente|thrift|obroni/.test(key)) {
    return {
      wallTint: "#705d6e",
      accent: "#ec4899",
      floors: ["wood_planks", "linoleum_worn"],
      labels: ["STYLE FLOOR", "SUPPLY & STASH"],
      decor: [
        { roomIdx: 0, kind: /barber|salon|hair/.test(key) ? "barber_chair" : "clothes_rack", slot: "nw" },
        { roomIdx: 0, kind: "vanity_mirror", slot: "ne" },
        { roomIdx: 0, kind: "waiting_bench", slot: "sw" },
        { roomIdx: 0, kind: "potted_palm", slot: "se" },
        { roomIdx: 1, kind: "clothes_rack", slot: "nw" },
        { roomIdx: 1, kind: "file_cabinet", slot: "ne" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "vanity_lights", wall: "N" },
        { roomIdx: 0, kind: "mirror_panel", wall: "W" },
        { roomIdx: 1, kind: "neon_tube", wall: "E", color: "#ec4899" },
      ],
      rugs: [{ roomIdx: 0, kind: "solid", color: "#4a044e", borderColor: "#f472b6", wRatio: 0.6, dRatio: 0.52 }],
    };
  }
  if (/car|wash|mechanic|garage|auto|tyre|tire|fuel|bike|okada|trotro|diesel|sprinter|vin|bitumen|scooter|barge|tanker|cargo_charter|airstrip/.test(key)) {
    return {
      wallTint: "#5d686b",
      accent: "#38bdf8",
      floors: ["garage", "concrete_stained"],
      labels: ["SERVICE BAY", "PARTS & STASH"],
      decor: [
        { roomIdx: 0, kind: /lux_car|airstrip|charter/.test(key) ? "car_display_mini" : "carwash_hose", slot: "nw" },
        { roomIdx: 0, kind: "oil_drum", slot: "ne" },
        { roomIdx: 0, kind: "oil_drum", slot: "sw" },
        { roomIdx: 1, kind: "ammo_crates", slot: "nw" },
        { roomIdx: 1, kind: "oil_drum", slot: "ne" },
        { roomIdx: 1, kind: "ac_unit", slot: "se" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "chalkboard", wall: "N" },
        { roomIdx: 1, kind: "tactical_map", wall: "E" },
      ],
      rugs: [{ roomIdx: 0, kind: "hazard", color: "#0ea5e9", borderColor: "#18181b", wRatio: 0.72, dRatio: 0.48 }],
    };
  }
  if (/\b(gold|diamond|bullion|vault|bank|assay|estate|penthouse|forex|deed|diplomatic)\b/.test(key)) {
    return {
      wallTint: "#5c5346",
      accent: "#eab308",
      floors: ["marble_cream", "marble_obsidian"],
      labels: ["DEAL ATRIUM", "BULLION VAULT"],
      decor: [
        { roomIdx: 0, kind: "gold_pallet", slot: "nw" },
        { roomIdx: 0, kind: "brass_scale", slot: "ne" },
        { roomIdx: 0, kind: "velvet_stanchion", slot: "sw" },
        { roomIdx: 0, kind: "potted_palm", slot: "se" },
        { roomIdx: 1, kind: "deposit_bank", slot: "nw" },
        { roomIdx: 1, kind: "money_cart", slot: "ne" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "ticker_screen", wall: "N", color: "#facc15" },
        { roomIdx: 1, kind: "crest_banner", wall: "E", color: "#eab308" },
      ],
      rugs: [{ roomIdx: 0, kind: "solid", color: "#451a03", borderColor: "#facc15", wRatio: 0.64, dRatio: 0.56 }],
    };
  }
  if (/pharm|chem|clinic|drug|herb|med|dental/.test(key)) {
    return {
      wallTint: "#6b847e",
      accent: "#10b981",
      floors: ["tile_grimy", "linoleum_worn"],
      labels: ["DISPENSARY", "STOCKROOM"],
      decor: [
        { roomIdx: 0, kind: "med_fridge", slot: "nw" },
        { roomIdx: 0, kind: "waiting_bench", slot: "sw" },
        { roomIdx: 0, kind: "office_plant", slot: "ne" },
        { roomIdx: 1, kind: "med_fridge", slot: "nw" },
        { roomIdx: 1, kind: "bio_bin", slot: "se" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "red_cross_sign", wall: "N" },
        { roomIdx: 1, kind: "ecg_chart", wall: "E" },
      ],
      rugs: [{ roomIdx: 0, kind: "solid", color: "#0f766e", borderColor: "#99f6e4", wRatio: 0.58, dRatio: 0.5 }],
    };
  }
  if (/bet|gambl|slot|lotto|casino|club|lounge|music|dj|movie|video|cyber|cafe|phone|tech|net|radio|sim|satellite|fiber|solar|battery/.test(key)) {
    return {
      wallTint: "#5a5870",
      accent: "#a855f7",
      floors: ["concrete_raw", "wood_planks"],
      labels: ["SHOP FLOOR", "TECH BACKROOM"],
      decor: [
        { roomIdx: 0, kind: /bet|slot|gambl|lotto|casino/.test(key) ? "slot_machine" : "speaker_tower", slot: "nw" },
        { roomIdx: 0, kind: "cocktail_table", slot: "ne" },
        { roomIdx: 0, kind: "bar_stool", slot: "sw" },
        { roomIdx: 1, kind: "cable_rack", slot: "nw" },
        { roomIdx: 1, kind: "burner_bin", slot: "ne" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "neon_tube", wall: "N", color: "#a855f7" },
        { roomIdx: 1, kind: "matrix_display", wall: "E", color: "#22d3ee" },
      ],
      rugs: [{ roomIdx: 0, kind: "solid", color: "#3b0764", borderColor: "#c084fc", wRatio: 0.62, dRatio: 0.52 }],
    };
  }
  if (/container|port|steel|scrap|ewaste|copper|timber|cocoa|sand|quarry|cement|bonded|cold_store|freeport|armory|security|lithium/.test(key)) {
    return {
      wallTint: "#545d66",
      accent: "#14b8a6",
      floors: ["concrete_stained", "garage"],
      labels: ["CARGO FLOOR", "DISPATCH VAULT"],
      decor: [
        { roomIdx: 0, kind: "ammo_crates", slot: "nw" },
        { roomIdx: 0, kind: "oil_drum", slot: "ne" },
        { roomIdx: 0, kind: "sandbag_wall", slot: "sw" },
        { roomIdx: 1, kind: "gold_pallet", slot: "nw" },
        { roomIdx: 1, kind: "money_cart", slot: "ne" },
        { roomIdx: 1, kind: "ac_unit", slot: "se" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "tactical_map", wall: "N" },
        { roomIdx: 1, kind: "radar_screen", wall: "E", color: "#14b8a6" },
      ],
      rugs: [{ roomIdx: 0, kind: "hazard", color: "#14b8a6", borderColor: "#0f172a", wRatio: 0.68, dRatio: 0.46 }],
    };
  }
  return {
    wallTint: "#746b5f",
    accent: "#f59e0b",
    floors: ["concrete_stained", "garage"],
    labels: ["SHOP FLOOR", "BACKROOM STASH"],
    decor: [
      { roomIdx: 0, kind: "market_stall", slot: "nw", color: "#d97706" },
      { roomIdx: 0, kind: "spice_sacks", slot: "sw" },
      { roomIdx: 0, kind: "potted_palm", slot: "ne" },
      { roomIdx: 1, kind: "oil_drum", slot: "nw" },
      { roomIdx: 1, kind: "ammo_crates", slot: "ne" },
      { roomIdx: 1, kind: "money_cart", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "menu_board", wall: "N", color: "#92400e" },
      { roomIdx: 1, kind: "chalkboard", wall: "E" },
    ],
    rugs: [{ roomIdx: 0, kind: "solid", color: "#451a03", borderColor: "#f59e0b", wRatio: 0.58, dRatio: 0.5 }],
  };
}

function getFrontTheme(frontId: string, frontName: string): {
  wallTint: string;
  accent: string;
  floors: FlatFloorKind[];
  labels: [string, string];
  decor: DecorItemTpl[];
  wallDecor: WallDecorItemTpl[];
  rugs: RugItemTpl[];
} {
  const key = `${frontId} ${frontName}`.toLowerCase();
  if (/carwash|wash|auto|garage|detail|spare|bike|scooter/.test(key)) {
    return {
      wallTint: "#5a7178",
      accent: "#0ea5e9",
      floors: ["garage", "tile_grimy"],
      labels: ["SERVICE FLOOR", "WASH BACKROOM"],
      decor: [
        { roomIdx: 0, kind: "carwash_hose", slot: "nw" },
        { roomIdx: 0, kind: "oil_drum", slot: "ne" },
        { roomIdx: 0, kind: "car_display_mini", slot: "sw", color: "#0ea5e9" },
        { roomIdx: 1, kind: "washer_stack", slot: "nw" },
        { roomIdx: 1, kind: "money_cart", slot: "ne" },
        { roomIdx: 1, kind: "file_cabinet", slot: "se" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "neon_tube", wall: "N", color: "#38bdf8" },
        { roomIdx: 1, kind: "ticker_screen", wall: "E", color: "#22c55e" },
      ],
      rugs: [{ roomIdx: 0, kind: "hazard", color: "#0ea5e9", borderColor: "#18181b", wRatio: 0.72, dRatio: 0.48 }],
    };
  }
  if (/laundry|dry|clean|soap/.test(key)) {
    return {
      wallTint: "#677c7e",
      accent: "#22d3ee",
      floors: ["tile_grimy", "linoleum_worn"],
      labels: ["DROP-OFF FRONT", "PRESS BACKROOM"],
      decor: [
        { roomIdx: 0, kind: "washer_stack", slot: "nw" },
        { roomIdx: 0, kind: "clothes_rack", slot: "ne" },
        { roomIdx: 0, kind: "waiting_bench", slot: "sw" },
        { roomIdx: 1, kind: "washer_stack", slot: "nw" },
        { roomIdx: 1, kind: "money_cart", slot: "ne" },
        { roomIdx: 1, kind: "office_plant", slot: "se" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "menu_board", wall: "N", color: "#0e7490" },
        { roomIdx: 1, kind: "ticker_screen", wall: "E", color: "#22c55e" },
      ],
      rugs: [{ roomIdx: 0, kind: "runner", color: "#155e75", borderColor: "#67e8f9", wRatio: 0.68, dRatio: 0.44 }],
    };
  }
  if (/bakery|restaurant|chop|food|cafe|catering|juice|smoothie/.test(key)) {
    return {
      wallTint: "#7c6756",
      accent: "#f59e0b",
      floors: ["wood_planks", "tile_grimy"],
      labels: ["DINING FRONT", "KITCHEN & BOOKS"],
      decor: [
        { roomIdx: 0, kind: "bakery_case", slot: "nw" },
        { roomIdx: 0, kind: "cocktail_table", slot: "ne" },
        { roomIdx: 0, kind: "bar_stool", slot: "sw" },
        { roomIdx: 0, kind: "potted_palm", slot: "se" },
        { roomIdx: 1, kind: "jollof_pot", slot: "nw" },
        { roomIdx: 1, kind: "money_cart", slot: "ne" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "menu_board", wall: "N", color: "#92400e" },
        { roomIdx: 1, kind: "ticker_screen", wall: "E", color: "#22c55e" },
      ],
      rugs: [{ roomIdx: 0, kind: "solid", color: "#78350f", borderColor: "#fbbf24", wRatio: 0.6, dRatio: 0.5 }],
    };
  }
  if (/club|casino|lounge|music/.test(key)) {
    return {
      wallTint: "#4a3c58",
      accent: "#c084fc",
      floors: ["wood_planks", "concrete_raw"],
      labels: ["VIP FLOOR", "COUNTING ROOM"],
      decor: [
        { roomIdx: 0, kind: /casino/.test(key) ? "roulette_wheel" : "speaker_tower", slot: "nw" },
        { roomIdx: 0, kind: "bar_counter", slot: "ne" },
        { roomIdx: 0, kind: "velvet_stanchion", slot: "sw" },
        { roomIdx: 0, kind: "cocktail_table", slot: "se" },
        { roomIdx: 1, kind: "money_cart", slot: "nw" },
        { roomIdx: 1, kind: "gold_pallet", slot: "ne" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "neon_tube", wall: "N", color: "#e879f9" },
        { roomIdx: 1, kind: "odds_board", wall: "E", color: "#facc15" },
      ],
      rugs: [{ roomIdx: 0, kind: "solid", color: "#4a044e", borderColor: "#f0abfc", wRatio: 0.66, dRatio: 0.56 }],
    };
  }
  if (/boutique|tailor|shoe|sneaker|fashion|cosmetic|perfume|art|gallery|decor|florist|watch|optician/.test(key)) {
    return {
      wallTint: "#74626c",
      accent: "#f472b6",
      floors: ["marble_cream", "wood_planks"],
      labels: ["SHOWROOM FRONT", "ATELIER & LEDGER"],
      decor: [
        { roomIdx: 0, kind: "display_pedestal", slot: "nw" },
        { roomIdx: 0, kind: "clothes_rack", slot: "ne" },
        { roomIdx: 0, kind: "vanity_mirror", slot: "sw" },
        { roomIdx: 0, kind: "potted_palm", slot: "se" },
        { roomIdx: 1, kind: "money_cart", slot: "nw" },
        { roomIdx: 1, kind: "file_cabinet", slot: "ne" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: "vanity_lights", wall: "N" },
        { roomIdx: 1, kind: "portrait_gallery", wall: "E" },
      ],
      rugs: [{ roomIdx: 0, kind: "solid", color: "#500724", borderColor: "#fbcfe8", wRatio: 0.64, dRatio: 0.54 }],
    };
  }
  if (/pharmacy|dental|clinic|gym|fitness|barber|salon|pet/.test(key)) {
    return {
      wallTint: "#617c7a",
      accent: "#2dd4bf",
      floors: ["tile_grimy", "terrazzo_gold"],
      labels: ["RECEPTION HALL", "BACK OFFICE"],
      decor: [
        { roomIdx: 0, kind: /gym/.test(key) ? "weight_rack" : /barber|salon/.test(key) ? "barber_chair" : "med_fridge", slot: "nw" },
        { roomIdx: 0, kind: "waiting_bench", slot: "sw" },
        { roomIdx: 0, kind: "office_plant", slot: "ne" },
        { roomIdx: 1, kind: "money_cart", slot: "nw" },
        { roomIdx: 1, kind: "file_cabinet", slot: "ne" },
        { roomIdx: 1, kind: "office_plant", slot: "se" },
      ],
      wallDecor: [
        { roomIdx: 0, kind: /gym/.test(key) ? "crest_banner" : "red_cross_sign", wall: "N", color: "#2dd4bf" },
        { roomIdx: 1, kind: "ticker_screen", wall: "E", color: "#22c55e" },
      ],
      rugs: [{ roomIdx: 0, kind: "runner", color: "#134e4a", borderColor: "#5eead4", wRatio: 0.62, dRatio: 0.5 }],
    };
  }
  return {
    wallTint: "#64766c",
    accent: "#22c55e",
    floors: ["tile_grimy", "wood_planks"],
    labels: ["CUSTOMER FRONT", "WASH BACKROOM"],
    decor: [
      { roomIdx: 0, kind: "waiting_bench", slot: "sw" },
      { roomIdx: 0, kind: "potted_palm", slot: "ne" },
      { roomIdx: 0, kind: "clothes_rack", slot: "nw" },
      { roomIdx: 1, kind: "washer_stack", slot: "nw" },
      { roomIdx: 1, kind: "money_cart", slot: "ne" },
      { roomIdx: 1, kind: "file_cabinet", slot: "se" },
    ],
    wallDecor: [
      { roomIdx: 0, kind: "menu_board", wall: "N", color: "#15803d" },
      { roomIdx: 1, kind: "ticker_screen", wall: "E", color: "#22c55e" },
    ],
    rugs: [{ roomIdx: 0, kind: "solid", color: "#14532d", borderColor: "#4ade80", wRatio: 0.6, dRatio: 0.5 }],
  };
}

export function buildLandPlotCompoundSpec(opts: {
  plotId: number;
  streetName?: string;
  businessName?: string;
  hustleId?: string | null;
  isUnlocked?: boolean;
  buildingName?: string | null;
  level?: number;
  condition?: number;
  tier?: number;
}): OperationCompoundSpec {
  const street = opts.streetName || `Turf Plot #${opts.plotId + 1}`;
  const hasHustle = Boolean(opts.hustleId);
  const isBuilding = Boolean(opts.buildingName);
  const isUnlocked = opts.isUnlocked !== false;

  // Empty / Vacant or Locked plot: authentic open bare lot (no walls, no shop, no staff)
  if (!hasHustle && !isBuilding) {
    const bounds = { minX: -7.5, maxX: 7.5, minZ: -5.0, maxZ: 5.0 };
    const rooms: OperationRoomDef[] = [
      {
        id: "vacant_yard",
        shortLabel: isUnlocked ? "EMPTY LOT" : "LOCKED LOT",
        x1: bounds.minX,
        x2: bounds.maxX,
        z1: bounds.minZ,
        z2: bounds.maxZ,
        floor: "concrete_raw",
        wallColor: "#78716c",
        accentColor: isUnlocked ? "#f59e0b" : "#94a3b8",
      },
    ];
    const grid = buildNavGrid(bounds, []);
    return {
      id: `compound_plot_${opts.plotId}_empty`,
      opKey: `plot_${opts.plotId}`,
      lotMode: "empty_lot",
      title: street,
      subtitle: isUnlocked ? "Empty Turf Lot · Ready to Build" : "Locked Turf Lot · Purchase to Claim",
      neonSign: "",
      accentColor: isUnlocked ? "#f59e0b" : "#94a3b8",
      shellVariant: "syndicate",
      bounds,
      pilasters: [
        [bounds.minX, bounds.minZ],
        [bounds.maxX, bounds.minZ],
        [bounds.minX, bounds.maxZ],
        [bounds.maxX, bounds.maxZ],
      ],
      rooms,
      walls: [],
      stations: [],
      staff: [],
      colliders: [],
      grid,
      defaultLedgerLabel: isUnlocked ? "Build on Plot" : "Unlock Plot",
    };
  }

  // Active construction site on this plot: open lot with materials & real builders only
  if (!hasHustle && isBuilding) {
    const bounds = { minX: -7.5, maxX: 7.5, minZ: -5.0, maxZ: 5.0 };
    const rooms: OperationRoomDef[] = [
      {
        id: "construction_yard",
        shortLabel: "BUILD SITE",
        x1: bounds.minX,
        x2: bounds.maxX,
        z1: bounds.minZ,
        z2: bounds.maxZ,
        floor: "concrete_raw",
        wallColor: "#78716c",
        accentColor: "#f59e0b",
      },
    ];
    const stations: CompoundStationDef[] = [
      {
        id: "build_materials",
        roomId: "construction_yard",
        label: `Building: ${opts.buildingName}`,
        subtitle: "Construction underway on this lot",
        propKind: "crate_pallet",
        x: 0,
        z: -0.6,
        rotY: 0,
        standX: 0,
        standZ: 1.35,
        standRotY: Math.PI,
        pose: "work",
        colliderHalfW: 0.85,
        colliderHalfD: 0.65,
        accentColor: "#f59e0b",
        quickActions: [
          { id: "rush_build", label: "Rush Build", kind: "plot_rush_build", accent: "gold" },
          { id: "manage", label: "Build Details", kind: "open_ledger", accent: "amber" },
        ],
      },
    ];
    const colliders: CollisionAABB[] = [
      { x1: -0.85, x2: 0.85, z1: -1.25, z2: 0.05, kind: "prop" },
    ];
    const grid = buildNavGrid(bounds, colliders);
    return {
      id: `compound_plot_${opts.plotId}_building`,
      opKey: `plot_${opts.plotId}`,
      lotMode: "construction_lot",
      title: `${opts.buildingName} · ${street}`,
      subtitle: "Under Construction · Builders Active on Site",
      neonSign: "",
      accentColor: "#f59e0b",
      shellVariant: "syndicate",
      bounds,
      pilasters: [
        [bounds.minX, bounds.minZ],
        [bounds.maxX, bounds.minZ],
        [bounds.minX, bounds.maxZ],
        [bounds.maxX, bounds.maxZ],
      ],
      rooms,
      walls: [],
      stations,
      staff: [],
      colliders,
      grid,
      defaultLedgerLabel: "Construction Site",
    };
  }

  // Active built Street Hustle Compound — distinct layout per hustle & tier-scaled exotic design!
  const label = (opts.businessName || street).toUpperCase();
  const hId = String(opts.hustleId || "hustle");
  const resolvedTier = Math.max(1, Math.min(8, Number(opts.tier || HUSTLE_MAP[hId]?.tier || 1)));
  const seed = hashCompoundKey(`hustle:${hId}`);
  const theme = getHustleTheme(hId, opts.businessName);
  const { geom, archName, roomCount } = buildDistinctBusinessGeom(hId, "hustle", resolvedTier);
  const exoticExtras = buildExoticDecorExtras(roomCount, resolvedTier, theme.accent, seed);
  const floors = exoticizeFloors(theme.floors, resolvedTier, seed);
  const wallTint = exoticizeWallTint(theme.wallTint, resolvedTier, seed);
  const roomLabels = [
    theme.labels[0],
    theme.labels[1],
    resolvedTier >= 7 ? "VIP SKY LOUNGE" : "EXECUTIVE SUITE",
    resolvedTier >= 7 ? "CROWN VAULT" : "BULLION GALLERY",
    "EMERALD COURT",
  ].slice(0, roomCount);

  const stations: BlueprintTemplate["stations"] = [
    {
      id: "plot_register",
      roomIdx: 0,
      slot: seed % 3 === 0 ? "back" : "center",
      label: "Hustle Cash Register",
      subtitle: "Collect accrued dirty cash directly from this plot",
      propKind: resolvedTier >= 7 ? "exec_desk" : "cash_register",
      pose: "work",
      quickActions: [
        { id: "collect_plot", label: "Collect Cash", kind: "plot_collect", accent: "emerald" },
        { id: "manage", label: "Manage Plot", kind: "open_ledger", accent: "gold" },
      ],
    },
    {
      id: "plot_bench",
      roomIdx: 1,
      slot: seed % 2 === 0 ? "center" : "back",
      label: "Maintenance Bench",
      subtitle: "Assign crew to slowly repair & maintain plot condition",
      propKind: resolvedTier >= 6 ? "war_table" : "tool_bench",
      pose: "work",
      quickActions: [
        { id: "manage", label: "Assign Crew", kind: "open_ledger", accent: "amber" },
      ],
    },
  ];
  if (roomCount >= 3) {
    stations.push({
      id: "plot_vip_lounge",
      roomIdx: 2,
      slot: "center",
      label: resolvedTier >= 5 ? "Executive VIP Lounge" : "Operations Office",
      subtitle: "Review crew output & prestige perks",
      propKind: resolvedTier >= 7 ? "car_pedestal" : resolvedTier >= 5 ? "lounge_couch" : "exec_desk",
      pose: "chill",
      quickActions: [
        { id: "manage", label: "Manage Plot", kind: "open_ledger", accent: "gold" },
      ],
    });
  }
  if (roomCount >= 4) {
    stations.push({
      id: "plot_vault",
      roomIdx: 3,
      slot: "back",
      label: resolvedTier >= 7 ? "Crown Bullion Vault" : "High-Value Reserve",
      subtitle: "Protected reserve & high-tier stash showcase",
      propKind: resolvedTier >= 7 ? "vault_door" : "intel_archive",
      pose: "guard",
      quickActions: [
        { id: "collect_plot", label: "Collect Cash", kind: "plot_collect", accent: "emerald" },
        { id: "manage", label: "Plot Ledger", kind: "open_ledger", accent: "amber" },
      ],
    });
  }

  return compileBlueprint({
    opKey: `plot_${opts.plotId}`,
    tier: resolvedTier,
    title: opts.businessName ? `${opts.businessName} · ${street}` : street,
    subtitle: `Tier ${resolvedTier} Hustle · Lv.${opts.level || 1} · ${Math.round(opts.condition ?? 100)}% Condition`,
    neonSign: label.slice(0, 18),
    accentColor: resolvedTier >= 7 ? "#facc15" : theme.accent,
    shellVariant: resolvedTier >= 5 ? "dating" : "syndicate",
    preset: "shop_2",
    customGeom: geom,
    presetNameOverride: archName,
    floors,
    wallTint,
    lightColor: resolvedTier >= 7 ? "#fef08a" : resolvedTier >= 5 ? "#fde68a" : undefined,
    lightIntensity: resolvedTier >= 7 ? 1.25 : resolvedTier >= 5 ? 1.12 : 1.0,
    glassInterior: resolvedTier >= 3,
    roomLabels,
    decor: [...theme.decor, ...exoticExtras.decor],
    wallDecor: [...theme.wallDecor, ...exoticExtras.wallDecor],
    rugs: [...theme.rugs, ...exoticExtras.rugs],
    stations,
    staff: [
      {
        name: "Yaw Runner",
        role: resolvedTier >= 7 ? "Estate Director" : resolvedTier >= 5 ? "Floor Manager" : "Shop Keeper",
        stationIdx: 0,
        skin: "#6b432c",
        top: resolvedTier >= 7 ? "#0f172a" : resolvedTier >= 5 ? "#1e3a8a" : "#d97706",
        pants: "#18181b",
        shoes: "#111827",
      },
    ],
    defaultLedgerLabel: "Manage Plot",
  });
}

export function buildFrontCompoundSpec(opts: {
  frontId: string;
  frontName: string;
  level?: number;
  condition?: number;
  tier?: number;
}): OperationCompoundSpec {
  const fId = String(opts.frontId || "front");
  const resolvedTier = Math.max(1, Math.min(8, Number(opts.tier || FRONT_MAP[fId]?.tier || 1)));
  const seed = hashCompoundKey(`front:${fId}`);
  const theme = getFrontTheme(fId, opts.frontName);
  const { geom, archName, roomCount } = buildDistinctBusinessGeom(fId, "front", resolvedTier);
  const exoticExtras = buildExoticDecorExtras(roomCount, resolvedTier, theme.accent, seed);
  const floors = exoticizeFloors(theme.floors, resolvedTier, seed);
  const wallTint = exoticizeWallTint(theme.wallTint, resolvedTier, seed);
  const roomLabels = [
    theme.labels[0],
    theme.labels[1],
    resolvedTier >= 7 ? "ROYAL CONCIERGE" : "VIP LOUNGE",
    resolvedTier >= 7 ? "DIAMOND CLEARING" : "RESERVE SUITE",
    "GARDEN ATRIUM",
  ].slice(0, roomCount);

  const stations: BlueprintTemplate["stations"] = [
    {
      id: "front_counter",
      roomIdx: 0,
      slot: seed % 3 === 0 ? "back" : "center",
      label: "Front Business Counter",
      subtitle: "Collect completed clean batches & run front",
      propKind: resolvedTier >= 6 ? "exec_desk" : "cash_register",
      pose: "work",
      quickActions: [
        { id: "collect_batch", label: "Collect Clean Batch", kind: "front_collect_batch", accent: "emerald" },
        { id: "wash_now", label: "Start Cash Wash", kind: "front_launder", accent: "gold" },
        { id: "manage", label: "Front Controls", kind: "open_ledger", accent: "cyan" },
      ],
    },
    {
      id: "wash_press",
      roomIdx: 1,
      slot: seed % 2 === 0 ? "center" : "back",
      label: "Backroom Laundering Press",
      subtitle: "Wash dirty cedis & station crew for gradual repair",
      propKind: "laundry_press",
      pose: "work",
      quickActions: [
        { id: "wash_now", label: "Wash Dirty Cash", kind: "front_launder", accent: "emerald" },
        { id: "manage", label: "Assign Manager", kind: "open_ledger", accent: "amber" },
      ],
    },
  ];
  if (roomCount >= 3) {
    stations.push({
      id: "front_vip_salon",
      roomIdx: 2,
      slot: "center",
      label: resolvedTier >= 6 ? "Royal Client Salon" : "Private Client Lounge",
      subtitle: "High-trust deals & premium laundering throughput",
      propKind: resolvedTier >= 7 ? "car_pedestal" : resolvedTier >= 5 ? "casino_table" : "lounge_couch",
      pose: "chill",
      quickActions: [
        { id: "wash_now", label: "Wash Dirty Cash", kind: "front_launder", accent: "emerald" },
        { id: "manage", label: "Front Controls", kind: "open_ledger", accent: "gold" },
      ],
    });
  }
  if (roomCount >= 4) {
    stations.push({
      id: "front_vault",
      roomIdx: 3,
      slot: "back",
      label: resolvedTier >= 7 ? "Diamond Clearing Vault" : "Clean Reserve Vault",
      subtitle: "Protected clean-cash clearing & audit room",
      propKind: "vault_door",
      pose: "guard",
      quickActions: [
        { id: "collect_batch", label: "Collect Clean Batch", kind: "front_collect_batch", accent: "emerald" },
        { id: "manage", label: "Front Controls", kind: "open_ledger", accent: "amber" },
      ],
    });
  }

  return compileBlueprint({
    opKey: `front_${fId}`,
    tier: resolvedTier,
    title: opts.frontName,
    subtitle: `Tier ${resolvedTier} Front · Lv.${opts.level || 1} · ${Math.round(opts.condition ?? 100)}% Condition`,
    neonSign: opts.frontName.toUpperCase().slice(0, 18),
    accentColor: resolvedTier >= 7 ? "#facc15" : theme.accent,
    shellVariant: "dating",
    preset: "front_2",
    customGeom: geom,
    presetNameOverride: archName,
    floors,
    wallTint,
    lightColor: resolvedTier >= 7 ? "#fef08a" : resolvedTier >= 5 ? "#fde68a" : undefined,
    lightIntensity: resolvedTier >= 7 ? 1.25 : resolvedTier >= 5 ? 1.12 : 1.0,
    roomLabels,
    decor: [...theme.decor, ...exoticExtras.decor],
    wallDecor: [...theme.wallDecor, ...exoticExtras.wallDecor],
    rugs: [...theme.rugs, ...exoticExtras.rugs],
    glassInterior: true,
    stations,
    staff: [
      {
        name: "Abena Books",
        role: resolvedTier >= 7 ? "Chief Financier" : resolvedTier >= 5 ? "Managing Director" : "Front Bookkeeper",
        stationIdx: 1,
        skin: "#774c34",
        top: resolvedTier >= 7 ? "#eab308" : resolvedTier >= 5 ? "#065f46" : "#15803d",
        pants: "#111827",
        shoes: "#f8fafc",
      },
    ],
    defaultLedgerLabel: "Front Controls",
  });
}
