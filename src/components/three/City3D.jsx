import { memo, useMemo, useRef, useState, useEffect, useCallback, lazy, Suspense } from "react";
import { createPortal } from "react-dom";
import { useFrame, useThree } from "@react-three/fiber";
import { MapControls as ThreeMapControls } from "three/examples/jsm/controls/MapControls.js";
import * as THREE from "three";
import { useGame } from "../../store/game";
import { STORY_CHAPTERS, evaluateChapterState, getChapterMissionTurfSpec } from "../../store/slices/storySlice";
import { TURF_PLOT_ZONE_IDS, AREA_DON_NAMES, HUSTLE_MAP, FRONT_MAP, BIG_MAN_PERKS, APARTMENT_MAP } from "../../data/gameData";
const ELITE_BOUNTY_UPDATED_EVENT = "uw:elite-bounty-updated";
import { accruedPlot, heatStars } from "../../engine/gameEngine";
import { getBuildingFogLockInfo, getCoordFogLockInfo, getZonePlotIndex } from "../../engine/fogLock";
const MapFogOfWar = lazy(() => import("./MapFogOfWar"));
import AnimatedCedi from "../game/AnimatedCedi";
import { Portrait } from "../game/v9";
import {getBigManPersona, getGirlfriendPersona, getRivalLeaderPersona, getAreaDonPersona,} from "../../lib/npcPersonas";
const CarChaseModal = lazy(() => import("../game/CarChaseModal"));
import { PixelCanvas, Block, PAL, toon, softPoolTexture, createGlowHaloShaderMaterial, windowFacadeMat, storefrontNeonSignMat, weatheredSandcreteMat, LIVE_ZOOM_LOD, SYNODIC_MONTH_DAYS, useMapPerfProfile, detectMobileDevice, getMapQualityMode, setMapQualityMode } from "./pixel";
import { LowPolyVehicle, AnimatedHelicopter, PoliceChaseSimulation, isCoordInSpotlightBeam } from "./cityAssets";
import ObuasiEmpireScene from "./ObuasiEmpireScene";
import {
  APARTMENT_MAP_SITES,
  BIG_MAN_MAP_SITES,
  CONFIDANTE_MAP_SITES,
  EMPIRE_BUILDINGS,
  EMPIRE_TURF_BY_ID,
  EXTRA_FACILITY_SITES,
  NEW_CORE_FACILITY_SITES,
  NEW_LAND_COORDS,
  PRIMARY_HIGHWAYS,
  QUARRY_SITE,
  RIVAL_STRONGHOLD_SITES,
  getEmpireTurfAt,
  getObuasiTerrainHeight,
} from "./ObuasiMapData";
import { getObuasiChaseLoops, getObuasiCheckpointSpots } from "./ObuasiTrafficSystem";
import { buildCityLayout, DEFAULT_LAYOUT_SEED } from "./cityLayout";
const PrisonWardenNPC3D = lazy(() => import("./SecurityAndWardenAI").then((m) => ({ default: m.PrisonWardenNPC3D })));
import {GuardSuspicionBanner, WantedNotificationBanner, PrisonZoneWardenPill, INSIDE_INFO_QUESTS, loadInsideInfoQuests, saveInsideInfoQuests,} from "./WantedAndWardenHUD";
const WardenDialogueModal = lazy(() => import("./WardenDialogueModal"));
import {BuildingZoomZoneDetector3D, BuildingZoomZonePill,} from "./BuildingZoomZoneSystem";
const BuildingFunctionsModal = lazy(() => import("./BuildingFunctionsModal"));
function getHeistTierMeta(tier = 1) {
  switch (tier) {
    case 8: return { short: "T8", label: "T8 · Sovereign", accentHex: "#DB2777", badgeCls: "bg-[#FCE7F3] dark:bg-pink-950/80 text-[#9D174D] dark:text-pink-300" };
    case 7: return { short: "T7", label: "T7 · National", accentHex: "#DC2626", badgeCls: "bg-[#FDECEA] dark:bg-red-950/80 text-[#B91C1C] dark:text-red-300" };
    case 6: return { short: "T6", label: "T6 · Global", accentHex: "#EA580C", badgeCls: "bg-[#FFEDD5] dark:bg-orange-950/80 text-[#9A3412] dark:text-orange-300" };
    case 5: return { short: "T5", label: "T5 · Legendary", accentHex: "#EA8C22", badgeCls: "bg-[#FFF4E0] dark:bg-amber-950/80 text-[#9A4B06] dark:text-amber-300" };
    case 4: return { short: "T4", label: "T4 · Syndicate", accentHex: "#9333EA", badgeCls: "bg-[#F3E8FF] dark:bg-purple-950/80 text-[#6B21A8] dark:text-purple-300" };
    case 3: return { short: "T3", label: "T3 · Industrial", accentHex: "#0284C7", badgeCls: "bg-[#E6F2FA] dark:bg-sky-950/80 text-[#075985] dark:text-sky-300" };
    case 2: return { short: "T2", label: "T2 · Commercial", accentHex: "#10B981", badgeCls: "bg-[#E6F4EC] dark:bg-emerald-950/80 text-[#0F6B3D] dark:text-emerald-300" };
    default: return { short: "T1", label: "T1 · Street", accentHex: "#D97706", badgeCls: "bg-[#16181D] text-[#F4EFE1]" };
  }
}
const HeistMapBeacons3D = lazy(() => import("./HeistMapMarkers3D").then((m) => ({ default: m.HeistMapBeacons3D })));
const HeistMapPinsOverlay = lazy(() => import("./HeistMapMarkers3D").then((m) => ({ default: m.HeistMapPinsOverlay })));
const HeistMapPreviewModal = lazy(() => import("./HeistMapMarkers3D").then((m) => ({ default: m.HeistMapPreviewModal })));
import { WorldSimTurfSceneBridge, WorldSimHoodBadgesOverlay, HOOD_TERRITORIES_3D, RIVAL_SYNDICATE_TURFS, pointInHoodPoly, isPointInDistrictIsland } from "./TurfMap3DOverlay";
const WorldSimHoodInspectorBridge = lazy(() => import("./HoodInspectorBridge"));
import { playTonalSfx, syncZoomAudio, triggerDistantSiren, updateSpatialAudioListener } from "../../lib/sound";
import { DynamicSkyAndLights, WeatherControlDock, WEATHER_MODES, computeNightLightFactor } from "./MapAtmosphere";
import { getNextGhanaWeather } from "../../engine/worldAtmosphereMods";
const ObuasiAtmosphereRainFX = lazy(() => import("./ObuasiAtmosphereRainFX").then((m) => ({ default: m.ObuasiAtmosphereRainFX })));
const ObuasiPostProcessing = lazy(() => import("./ObuasiPostFX").then((m) => ({ default: m.ObuasiPostProcessing })));
const AAARenderOrchestrator = lazy(() => import("./AAARenderOrchestrator").then((m) => ({ default: m.AAARenderOrchestrator })));
import { getCityHillElevation } from "./TerrainCartographyAndRiverFlow";
import { ZoomIn, ZoomOut, RotateCcw, RotateCw, Compass, Building2, Flame, Lock, Hammer, ChevronRight, X, Utensils, Wrench, Smartphone, Bus, Droplets, Music, Crown, Shield, Crosshair, Landmark, Users, Heart, HeartPulse, Radio, Siren, Plane, Anchor, TrainFront, SlidersHorizontal, Sprout, Building, Pickaxe, Tv, Church, Film, Skull, Dices, Settings as SettingsIcon, MapPin, Search, ArrowUpRight, Tag, FlaskConical, Laptop, ShoppingBag, Store, TrendingUp, Swords, Flag, Plus, Trophy, Handshake, Eye, EyeOff } from "lucide-react";
import { toast } from "../../lib/toastGate";
import { HUSTLE_ICONS } from "../game/hustleIcons";
import { MapPinGlyph, WorldPinAnchor } from "./MapPinGlyph";
const RivalRacketOverlays3D = lazy(() => import("./RivalRacketOverlays3D").then((m) => ({ default: m.RivalRacketOverlays3D })));
const FRONT_ICONS = {chop_bar: Utensils, vulcanizer: Wrench, momo_kiosk: Smartphone, trotro_fleet: Bus, car_wash: Droplets, nightclub: Music, hotel_casino: Crown,};
export const MUTE = {okada: "#f5a623", phones: "#6bc4a6", jerseys: "#f27d8e", fuel: "#e08e1b", container: "#52b798", gold: "#f4b41a", estate: "#d4576b", port_cartel: "#7d635b",};
const AREA_DON_LOCATIONS = [
  { name: "Alhaji Iron-Fist", zoneId: "zone_14", district: "Turf 04 · Apex Pit & Rail Rim", x: RIVAL_STRONGHOLD_SITES.zone_14.x, z: RIVAL_STRONGHOLD_SITES.zone_14.z, roofY: RIVAL_STRONGHOLD_SITES.zone_14.roofY },
  { name: "Nana Viper", zoneId: "zone_10", district: "Turf 25 · Kotoka East & Smelter", x: RIVAL_STRONGHOLD_SITES.zone_10.x, z: RIVAL_STRONGHOLD_SITES.zone_10.z, roofY: RIVAL_STRONGHOLD_SITES.zone_10.roofY },
  { name: "Commander Kpakpa", zoneId: "zone_30", district: "Turf 10 · Jamestown Creek", x: RIVAL_STRONGHOLD_SITES.zone_30.x, z: RIVAL_STRONGHOLD_SITES.zone_30.z, roofY: RIVAL_STRONGHOLD_SITES.zone_30.roofY },
  { name: "Chief Timber", zoneId: "zone_2", district: "Turf 29 · Volta Dam & North Toll", x: EMPIRE_BUILDINGS["outer:ext_lorry_park"].x, z: EMPIRE_BUILDINGS["outer:ext_lorry_park"].z, roofY: EMPIRE_BUILDINGS["outer:ext_lorry_park"].roofY },
  { name: "Sule Swagger", zoneId: "zone_22", district: "Turf 06 · Osu Oxford Strip", x: RIVAL_STRONGHOLD_SITES.zone_22.x, z: RIVAL_STRONGHOLD_SITES.zone_22.z, roofY: RIVAL_STRONGHOLD_SITES.zone_22.roofY },
  { name: "Oga Bulldozer", zoneId: "zone_13", district: "Turf 18 · Kaneshie Industrial", x: EMPIRE_BUILDINGS["outer:ext_univ_west"].x, z: EMPIRE_BUILDINGS["outer:ext_univ_west"].z, roofY: EMPIRE_BUILDINGS["outer:ext_univ_west"].roofY },
  { name: "Apostle Ghost", zoneId: "zone_15", district: "Turf 05 · Central Civic Basin", x: EMPIRE_BUILDINGS["outer:ext_black_star"].x, z: EMPIRE_BUILDINGS["outer:ext_black_star"].z, roofY: EMPIRE_BUILDINGS["outer:ext_black_star"].roofY },
  { name: "Madam Gold-Coast", zoneId: "zone_19", district: "Turf 03 · Makola Market Square", x: RIVAL_STRONGHOLD_SITES.zone_19.x, z: RIVAL_STRONGHOLD_SITES.zone_19.z, roofY: RIVAL_STRONGHOLD_SITES.zone_19.roofY },
  { name: "General Rasta", zoneId: "zone_32", district: "Turf 12 · Tema Harbour & Labone", x: EMPIRE_BUILDINGS["outer:ext_bank_1"].x, z: EMPIRE_BUILDINGS["outer:ext_bank_1"].z, roofY: EMPIRE_BUILDINGS["outer:ext_bank_1"].roofY },
  { name: "Capo Sanso", zoneId: "zone_11", district: "Turf 26 · Royal Golf & Heliport", x: EMPIRE_BUILDINGS["mega:golf"].x, z: EMPIRE_BUILDINGS["mega:golf"].z, roofY: EMPIRE_BUILDINGS["mega:golf"].roofY },
  { name: "Kweku Razor", zoneId: "zone_21", district: "Turf 01 · Central High Street", x: RIVAL_STRONGHOLD_SITES.zone_21.x, z: RIVAL_STRONGHOLD_SITES.zone_21.z, roofY: RIVAL_STRONGHOLD_SITES.zone_21.roofY },
  { name: "Bofo Black-Star", zoneId: "zone_33", district: "Turf 14 · East Port Escarpment", x: RIVAL_STRONGHOLD_SITES.zone_33.x, z: RIVAL_STRONGHOLD_SITES.zone_33.z, roofY: RIVAL_STRONGHOLD_SITES.zone_33.roofY },
];
function resolveAreaDonLocation(areaDon) {
  if (!areaDon) return AREA_DON_LOCATIONS[0];
  const byName = AREA_DON_LOCATIONS.find((loc) => loc.name.toLowerCase() === String(areaDon.name || "").toLowerCase());
  if (byName) return byName;
  const nameIdx = AREA_DON_NAMES.indexOf(areaDon.name);
  if (nameIdx >= 0) return AREA_DON_LOCATIONS[nameIdx % AREA_DON_LOCATIONS.length];
  const fallbackIdx = Math.abs(Number(areaDon.defeatedCount || areaDon.tier || 0)) % AREA_DON_LOCATIONS.length;
  return AREA_DON_LOCATIONS[fallbackIdx];
}
const AreaDonBeacon3D = memo(function AreaDonBeacon3D({ x, z, onClick }) {
  const ringRef = useRef(null);
  const spireRef = useRef(null);
  const yBase = useMemo(() => getCityHillElevation(x, z), [x, z]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ringRef.current) {const s = 1 + 0.22 * Math.sin(t * 3.4); ringRef.current.scale.set(s, s, 1);}
    if (spireRef.current) {spireRef.current.position.y = 7.4 + Math.sin(t * 2.8) * 0.75; spireRef.current.rotation.y = t * 1.4;}
  });
  return (
    <group
      position={[x, yBase, z]}
      onClick={(e) => {
        if ((e.delta || 0) > 14) return;
        e.stopPropagation();
        onClick && onClick();
      }}
    >
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.24, 0]}>
        <ringGeometry args={[3.4, 4.9, 32]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.72} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.28, 0]}>
        <ringGeometry args={[1.6, 2.3, 24]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 4.0, 0]}><cylinderGeometry args={[0.35, 1.35, 8.0, 12, 1, true]} /><meshBasicMaterial color="#dc2626" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh ref={spireRef} position={[0, 7.4, 0]}><octahedronGeometry args={[1.25, 0]} /><meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.15} roughness={0.25} metalness={0.5} /></mesh>
    </group>
  );
});
const LOT_W = 2.2, GAP = 0.5, BLOCK = 4;
export const lotX = (i) => (i - 3.5) * (LOT_W + GAP) + (i >= BLOCK ? 0.9 : -0.9);
const DEFAULT_LAYOUT = buildCityLayout(DEFAULT_LAYOUT_SEED);
export const LAND_COORDS = NEW_LAND_COORDS.map(([x, z]) => ({ x, z }));
export function cityLots(p, d, now) {
  const landCoords = LAND_COORDS;
  const land = (d?.land || []).map((pl) => {
    const raw = (p?.player_plots || []).find((x) => x.plotID === pl.plotID) || {};
    const isBuildingFront = Boolean(pl.building?.fid || pl.building?.kind === "front");
    const isFront = Boolean(pl.frontID || isBuildingFront);
    const h = pl.hustleID ? p?.hustles?.[pl.hustleID] || {} : {};
    let state = !pl.isUnlocked ? "locked" : pl.building ? "building" : isFront || pl.hustleID ? "built" : "empty";
    let progress = 0;
    if (pl.building) {
      const b = pl.building;
      const s = b.start || b.started || 0;
      const e = b.until || b.end || b.done_at || 0;
      progress = e > s ? Math.min(1, Math.max(0, (now - s) / (e - s))) : 0.5;
    }
    const coord = landCoords[pl.plotID] || { x: lotX(pl.plotID), z: -3.4 };
    const frontCond = pl.front?.condition ?? (pl.frontID ? d?.fronts?.[pl.frontID]?.condition : undefined) ?? 100;
    const activeFrontId = pl.frontID || pl.building?.fid || null;
    const activeHustleId = pl.hustleID || pl.building?.hid || null;
    const hustleDef = activeHustleId ? HUSTLE_MAP[activeHustleId] : null;
    const frontDef = activeFrontId ? FRONT_MAP[activeFrontId] : null;
    const rawLvl = isFront ? (pl.front?.lvl || 1) : (h.lvl || raw.lvl || 1);
    const bizTier = isFront ? Math.min(8, Math.max(1, Number(frontDef?.tier || 1))) : Math.min(8, Math.max(1, Number(hustleDef?.tier || 1)));
    return {
      i: pl.plotID,
      x: coord.x,
      z: coord.z,
      state,
      isFront,
      color: isFront ? "#0d9488" : MUTE[pl.hustleID] || "#ea8c22",
      lvl: rawLvl,
      tier: bizTier,
      cond: isFront ? frontCond : raw.condition ?? 100,
      progress,
      label: pl.customName || pl.streetName || `Plot ${pl.plotID + 1}`,
      hustle: pl.hustle?.name || hustleDef?.name,
      hustleID: pl.hustleID,
      frontID: activeFrontId,
      frontName: pl.customName || pl.frontObj?.name || frontDef?.name || (activeFrontId ? activeFrontId.replace(/_/g, " ") : undefined),
    };
  });
  const fronts = [];
  const facilities = [];
  return { land, fronts, facilities };
}
const SIGNAL_HALO_GEO = new THREE.SphereGeometry(0.42, 10, 8);
const MAT_LOT_LANTERN_HALO = createGlowHaloShaderMaterial("#ffb84d", 0.28);
const MAT_TRAFFIC_HALO = createGlowHaloShaderMaterial("#ffc966", 0.32);
function SelectionBeacon({ h }) {
  const beaconRef = useRef();
  useFrame(({ clock }) => {if (beaconRef.current) {beaconRef.current.rotation.y = clock.elapsedTime * 2.5; beaconRef.current.position.y = h + 1.1 + Math.sin(clock.elapsedTime * 4) * 0.12;}});
  return (
    <group ref={beaconRef} position={[0, h + 1.1, 0]}>
      <Block p={[0, 0, 0]} s={[0.42, 0.42, 0.42]} c={PAL.gold} r={[Math.PI / 4, 0, Math.PI / 4]} />
      <Block p={[0, -0.32, 0]} s={[0.12, 0.32, 0.12]} c={PAL.gold} />
    </group>
  );
}
function VacantPlotMarker({ kind, id }) {
  const bobRef = useRef();
  const themeColor = kind === "front" ? "#6bc4a6" : kind === "facility" ? "#f27d8e" : "#f5a623";
  useFrame(({ clock }) => {if (bobRef.current) {bobRef.current.position.y = 0.85 + Math.sin(clock.elapsedTime * 3 + id) * 0.1; bobRef.current.rotation.y = clock.elapsedTime * 1.5;}});
  return (
    <group>
      <Block p={[0, 0.06, 0]} s={[2.16, 0.05, 2.16]} c="#0b0b0e" />
      <Block p={[0, 0.09, 0]} s={[1.88, 0.035, 1.88]} c="#f5efe1" />
      <Block p={[0, 0.11, 0]} s={[1.64, 0.025, 1.64]} c={themeColor} />
      {[[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95],].map(([px, pz], idx) => (<group key={idx} position={[px, 0, pz]}> <Block p={[0, 0.3, 0]} s={[0.08, 0.6, 0.08]} c="#0b0b0e" /> <Block p={[0.09, 0.52, 0]} s={[0.20, 0.13, 0.05]} c={themeColor} /> </group>))}
      <group position={[0, 0, 0]}>
        <Block p={[0, 0.22, 0]} s={[0.75, 0.38, 0.52]} c="#7d635b" />
        <Block p={[0, 0.43, 0]} s={[0.65, 0.04, 0.44]} c="#6bc4a6" />
        <Block p={[0.1, 0.46, 0]} s={[0.4, 0.02, 0.3]} c="#f5efe1" />
      </group>
      <Block p={[-1.32, 0.14, 1.15]} s={[0.48, 0.22, 0.34]} c="#7d635b" />
      <Block p={[-1.32, 0.29, 1.15]} s={[0.38, 0.10, 0.26]} c="#f5efe1" />
      <Block p={[1.34, 0.14, -1.18]} s={[0.52, 0.16, 0.48]} c="#f5a623" />
      <Block p={[1.34, 0.25, 1.15]} s={[0.06, 0.50, 0.06]} c="#0b0b0e" />
      <Block p={[1.34, 0.52, 1.15]} s={[0.62, 0.10, 0.62]} c={themeColor} />
      <Block p={[-1.36, 0.22, -1.18]} s={[0.28, 0.36, 0.28]} c="#6bc4a6" />
      <group ref={bobRef}>
        <Block p={[0, 0, 0]} s={[0.6, 0.16, 0.16]} c={PAL.gold} />
        <Block p={[0, 0, 0]} s={[0.16, 0.6, 0.16]} c={PAL.gold} />
        <mesh geometry={SIGNAL_HALO_GEO} material={MAT_TRAFFIC_HALO} scale={[1.15, 1.15, 1.15]} />
      </group>
    </group>
  );
}
function LockedPlotMarker() {
  return (
    <group>
      <Block p={[0, 0.05, 0]} s={[2.2, 0.04, 2.2]} c="#1e241c" />
      <Block p={[-0.5, 0.12, -0.4]} s={[0.3, 0.14, 0.3]} c="#52525b" />
      <Block p={[0.6, 0.1, 0.5]} s={[0.35, 0.12, 0.25]} c="#3f3f46" />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Block p={[s * 1.08, 0.35, 0]} s={[0.1, 0.65, 2.3]} c="#3f2e22" />
          <Block p={[s * 1.08, 0.7, 0]} s={[0.04, 0.06, 2.3]} c="#9ca3af" />
          <Block p={[0, 0.35, s * 1.08]} s={[2.3, 0.65, 0.1]} c="#3f2e22" />
          <Block p={[0, 0.7, s * 1.08]} s={[2.3, 0.06, 0.04]} c="#9ca3af" />
        </group>
      ))}
      <Block p={[0, 0.32, 0]} s={[0.35, 0.6, 0.35]} c="#27272a" />
      <Block p={[0, 0.78, 0]} s={[0.48, 0.4, 0.18]} c={PAL.blood} />
      <Block p={[0, 1.04, 0]} s={[0.3, 0.22, 0.12]} c="#e5e7eb" />
      <Block p={[0, 0.98, 0]} s={[0.16, 0.18, 0.14]} c="#18181b" />
      <group position={[0, 0, 1.15]}><Block p={[0, 0.24, 0]} s={[1.5, 0.4, 0.08]} c="#eab308" /><Block p={[0, 0.24, 0.05]} s={[0.9, 0.16, 0.02]} c="#18181b" /></group>
    </group>
  );
}
function BuildingPlotMarker({ progress = 0 }) {
  return (
    <group>
      {[[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85],].map(([a, b], idx) => (<Block key={idx} p={[a, 1.0, b]} s={[0.09, 2.0, 0.09]} c="#9ca3af" />))}
      <Block p={[0, 2.0, 0]} s={[1.8, 0.09, 1.8]} c="#9ca3af" />
      <Block p={[0, 1.0, 0]} s={[1.8, 0.08, 1.8]} c="#6b7280" />
      <Block p={[0, 0.1 + 0.8 * progress, 0]} s={[1.55, 0.2 + 1.5 * progress, 1.55]} c={PAL.concrete} />
      <Block p={[0.95, 1.4, 0.95]} s={[0.12, 2.8, 0.12]} c="#f59e0b" />
      <Block p={[0.45, 2.8, 0.95]} s={[1.3, 0.09, 0.09]} c="#f59e0b" />
      <Block p={[1.1, 2.8, 0.95]} s={[0.3, 0.2, 0.2]} c="#18181b" />
      <Block p={[-1.35, 0.14, 1.12]} s={[0.56, 0.20, 0.36]} c="#92400e" />
      <Block p={[-1.35, 0.28, -1.12]} s={[0.34, 0.34, 0.34]} c="#1d4ed8" />
      <Block p={[1.35, 0.18, -1.12]} s={[0.42, 0.32, 0.34]} c="#eab308" />
      <Block p={[-1.38, 0.12, 0.25]} s={[0.16, 0.20, 0.16]} c="#f97316" />
      <Block p={[1.38, 0.12, 0.25]} s={[0.16, 0.20, 0.16]} c="#f97316" />
    </group>
  );
}
const LOT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const LOT_CYL_GEO = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const LOT_CONE_GEO = new THREE.ConeGeometry(0.5, 1, 8);
const LOT_HIP_ROOF_GEO = new THREE.ConeGeometry(0.71, 0.55, 4);
LOT_HIP_ROOF_GEO.rotateY(Math.PI / 4);
const LOT_POOL_GEO = new THREE.PlaneGeometry(1.9, 1.9);
LOT_POOL_GEO.rotateX(-Math.PI / 2);
const MAT_LOT_NEON_ORANGE = new THREE.MeshBasicMaterial({ color: "#ffb84d" });
const MAT_LOT_NEON_TEAL = new THREE.MeshBasicMaterial({ color: "#ffd984" });
const MAT_LOT_NEON_PURPLE = new THREE.MeshBasicMaterial({ color: "#ffc65c" });
const MAT_LOT_NEON_RED = new THREE.MeshBasicMaterial({ color: "#ffbd59" });
const MAT_LOT_POOL = new THREE.MeshBasicMaterial({color: "#ffd166", map: softPoolTexture(), transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_LOT_NEON_HALO_ORANGE = new THREE.MeshBasicMaterial({color: "#ffb84d", map: softPoolTexture(), transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_LOT_NEON_HALO_TEAL = new THREE.MeshBasicMaterial({color: "#ffd166", map: softPoolTexture(), transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending,});
const MAT_LOT_NEON_HALO_PURPLE = new THREE.MeshBasicMaterial({color: "#ffc65c", map: softPoolTexture(), transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending,});
const LOT_TORUS_GEO = new THREE.TorusGeometry(0.92, 0.055, 8, 28);
const LOT_DOME_GEO = new THREE.SphereGeometry(0.86, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
const LOT_OCT_PILLAR_GEO = new THREE.CylinderGeometry(0.11, 0.14, 1, 8);
const MAT_EXOTIC_GOLD = new THREE.MeshStandardMaterial({color: "#f5c542", emissive: "#78490a", emissiveIntensity: 0.18, metalness: 0.84, roughness: 0.22,});
const MAT_EXOTIC_BRONZE = new THREE.MeshStandardMaterial({color: "#c08c46", metalness: 0.72, roughness: 0.28,});
const MAT_EXOTIC_MARBLE = new THREE.MeshStandardMaterial({color: "#f5efe2", roughness: 0.34, metalness: 0.08,});
const MAT_EXOTIC_OBSIDIAN = new THREE.MeshStandardMaterial({color: "#151923", roughness: 0.22, metalness: 0.48,});
const MAT_EXOTIC_GLASS_TEAL = new THREE.MeshStandardMaterial({color: "#14b8a6", emissive: "#0f766e", emissiveIntensity: 0.38, metalness: 0.80, roughness: 0.14,});
const MAT_EXOTIC_GLASS_AMBER = new THREE.MeshStandardMaterial({color: "#f59e0b", emissive: "#b45309", emissiveIntensity: 0.34, metalness: 0.78, roughness: 0.15,});
const MAT_EXOTIC_GLASS_ROYAL = new THREE.MeshStandardMaterial({color: "#a855f7", emissive: "#6b21a8", emissiveIntensity: 0.38, metalness: 0.78, roughness: 0.15,});
const MAT_EXOTIC_NEON_GOLD = new THREE.MeshStandardMaterial({color: "#fef08a", emissive: "#facc15", emissiveIntensity: 1.85, roughness: 0.18, metalness: 0.2,});
const MAT_EXOTIC_NEON_EMERALD = new THREE.MeshStandardMaterial({color: "#5eead4", emissive: "#14b8a6", emissiveIntensity: 1.75, roughness: 0.18, metalness: 0.2,});
const MAT_EXOTIC_NEON_CRIMSON = new THREE.MeshStandardMaterial({color: "#fb7185", emissive: "#e11d48", emissiveIntensity: 1.75, roughness: 0.18, metalness: 0.2,});
const MAT_EXOTIC_WATER = new THREE.MeshStandardMaterial({color: "#22d3ee", emissive: "#0891b2", emissiveIntensity: 0.42, roughness: 0.10, metalness: 0.28,});
const MapLot = memo(function MapLot({
  kind,
  isFront = false,
  id,
  x,
  z,
  state,
  color,
  lvl = 1,
  tier: rawTier = 1,
  bizName = "",
  cond = 100,
  progress = 0,
  selected,
  onPick,
  isNight = false,
  zoomTier = "mid",
  wantedStars = 0,
  onWantedPlotTap,
  activeGlowTag = null,
}) {
  const lotKind = isFront ? "front" : kind;
  const tier = Math.min(8, Math.max(1, Math.floor(rawTier || lvl || 1)));
  const isFar = zoomTier === "far";
  const isClose = zoomTier === "close";
  const lotScale = isFar ? 1.52 : isClose ? 1.72 : 1.64;
  const h = state === "built" ? Math.min(10.8, 2.45 + tier * 0.94 + Math.min(1.1, Math.max(0, (lvl || 1) - 1) * 0.1)) : 0.42;
  const worn = cond < 35;
  const hillY = useMemo(() => getCityHillElevation(x, z), [x, z]);
  const pointerStart = useRef({ x: 0, y: 0, time: 0, id: null, active: false });
  const handlePointerDown = (e) => {
    e.stopPropagation();
    if (e.isPrimary === false) {pointerStart.current.active = false; return;}
    pointerStart.current = { x: e.clientX, y: e.clientY, time: Date.now(), id: e.pointerId, active: true };
  };
  const handlePointerCancel = () => {pointerStart.current.active = false;};
  const handlePointerUp = (e) => {
    e.stopPropagation();
    if (e.isPrimary === false || !pointerStart.current.active || (pointerStart.current.id !== null && e.pointerId !== pointerStart.current.id)) {pointerStart.current.active = false; return;}
    const dx = e.clientX - pointerStart.current.x;
    const dy = e.clientY - pointerStart.current.y;
    const elapsed = Date.now() - pointerStart.current.time;
    pointerStart.current.active = false;
    if (Math.hypot(dx, dy) < 14 && elapsed < 650) {if (onWantedPlotTap) {onWantedPlotTap({ kind, id, x, z, state });} onPick && onPick({ kind, id });}
  };
  const lotWidth = 3.25;
  const lotDepth = 3.25;
  const neonMat = tier >= 6 ? MAT_EXOTIC_NEON_GOLD : lotKind === "front" ? MAT_LOT_NEON_TEAL : lotKind === "facility" ? MAT_LOT_NEON_PURPLE : MAT_LOT_NEON_ORANGE;
  const neonHaloMat = lotKind === "front" ? MAT_LOT_NEON_HALO_TEAL : lotKind === "facility" ? MAT_LOT_NEON_HALO_PURPLE : MAT_LOT_NEON_HALO_ORANGE;
  const exoticGlassMat = lotKind === "front" ? MAT_EXOTIC_GLASS_TEAL : lotKind === "facility" ? MAT_EXOTIC_GLASS_ROYAL : MAT_EXOTIC_GLASS_AMBER;
  const exoticRibbonMat = tier >= 7 ? MAT_EXOTIC_NEON_GOLD : lotKind === "front" ? MAT_EXOTIC_NEON_EMERALD : lotKind === "facility" ? MAT_EXOTIC_NEON_CRIMSON : MAT_EXOTIC_NEON_GOLD;
  const themeHex = tier >= 7 ? "#facc15" : lotKind === "front" ? tier >= 5 ? "#2dd4bf" : "#6bc4a6" : lotKind === "facility" ? "#f27d8e" : tier >= 5 ? "#fbbf24" : "#f5a623";
  const roofRimHalf = (lotWidth - 0.24) / 2;
  const wallHalf = (lotWidth - 0.4) / 2;
  const bodyHex = useMemo(() => {
    if (worn) return "#4b5563";
    if (tier >= 7) return lotKind === "front" ? "#f5efe2" : "#181d28";
    if (tier === 6) return lotKind === "front" ? "#0f292e" : "#1f1926";
    if (tier === 5) return lotKind === "front" ? "#e2efe9" : "#26232e";
    if (tier === 4) return lotKind === "front" ? "#1e3a42" : "#2d3340";
    if (tier === 3) return lotKind === "front" ? "#147a72" : color;
    return color;
  }, [worn, tier, lotKind, color]);
  const signLabel = useMemo(() => {
    const clean = String(bizName || "").trim();
    if (clean.length > 0) {return clean.toUpperCase().slice(0, 18);}
    if (lotKind === "front") return id % 2 === 0 ? "CAFÉ NOIR" : "LAMINU FUEL";
    if (lotKind === "facility") return "OBUASI GOLD • MoMo";
    const fallbacks = ["CAFÉ NOIR", "OBUASI GOLD • MoMo", "LAMINU FUEL"];
    return fallbacks[id % fallbacks.length];
  }, [bizName, lotKind, id]);
  const signMat = useMemo(
    () => storefrontNeonSignMat(signLabel, {textHex: tier >= 6 ? "#fde047" : themeHex, borderHex: tier >= 5 ? "#f5c542" : "#f5efe1", emissiveIntensity: tier >= 6 ? 2.9 : 2.4,}),
    [signLabel, tier, themeHex]
  );
  const sandcreteFacade = useMemo(() => {
    if (tier >= 7 && !worn) return lotKind === "front" ? MAT_EXOTIC_MARBLE : MAT_EXOTIC_OBSIDIAN;
    if (tier === 6 && !worn) return MAT_EXOTIC_OBSIDIAN;
    return weatheredSandcreteMat(bodyHex, id + 1);
  }, [tier, worn, lotKind, bodyHex, id]);
  const winMat = useMemo(() => {
    const winVariant = id % 3;
    return windowFacadeMat(`lot_${lotKind}_t${Math.min(2, tier >= 5 ? 2 : 1)}_win_${winVariant}`, {
      cols: tier >= 5 ? 4 : 3,
      rows: 1,
      warmBias: tier >= 6 ? 0.85 : lotKind === "facility" ? 0.35 : 0.68,
      coolBias: lotKind === "front" && tier >= 4 ? 0.62 : lotKind === "facility" ? 0.52 : 0.22,
      litRatio: tier >= 5 ? 0.86 : lotKind === "facility" ? 0.72 : 0.64,
      seed: 100 + winVariant * 19 + (lotKind === "front" ? 7 : lotKind === "facility" ? 31 : 3),
    });
  }, [id, lotKind, tier]);
  const storefrontMat = useMemo(() => {
    const winVariant = id % 3;
    return windowFacadeMat(`lot_${lotKind}_shop_${winVariant}`, {
      cols: 2,
      rows: 1,
      warmBias: lotKind === "facility" ? 0.30 : 0.78,
      coolBias: lotKind === "facility" ? 0.60 : 0.16,
      litRatio: 0.88,
      seed: 200 + winVariant * 23,
    });
  }, [id, lotKind]);
  const storyYs = useMemo(() => {
    const ys = [];
    for (let wy = 1.42; wy <= h - 0.34; wy += 0.94) {ys.push(wy);}
    if (ys.length === 0 && h >= 1.2) {ys.push(1.25);}
    return ys;
  }, [h]);
  if (isFar && state !== "built" && state !== "building") {
    const farH = 0.72;
    return (
      <group position={[x, hillY, z]} scale={[lotScale, lotScale, lotScale]} onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={handlePointerCancel} >
        {hillY > 0.05 && (<Block p={[0, -(hillY / lotScale) * 0.5, 0]} s={[lotWidth * 1.12, hillY / lotScale + 0.3, lotDepth * 1.12]} c="#57534e" />)}
        <Block p={[0, 0.06, 0]} s={[lotWidth * 1.12, 0.08, lotDepth * 1.12]} c="#0b0b0e" />
        <Block p={[0, 0.12, 0]} s={[lotWidth, 0.08, lotDepth]} c={state === "locked" ? "#5e463f" : state === "empty" ? "#f5efe1" : "#ebe3d2"} />
        <Block p={[0, farH * 0.5 + 0.14, 0]} s={[1.85, farH, 1.85]} c={state === "empty" ? themeHex : "#7d635b"} />
        <Block p={[0, farH + 0.22, 0]} s={[0.75, 0.24, 0.75]} c={selected ? PAL.gold : "#f5efe1"} />
      </group>
    );
  }
  const yardWallColor = tier >= 6 ? "#1e2430" : tier >= 4 ? "#475569" : "#a8a29e";
  const gatePillarColor = tier >= 6 ? "#f5c542" : tier >= 4 ? "#f5efe2" : "#e7e5e4";
  const carColor =
    tier >= 7 ? "#f5c542" : tier === 6 ? lotKind === "front" ? "#14b8a6" : "#e11d48" : tier === 5 ? "#f8fafc" : tier === 4 ? "#1e293b" : lotKind === "front" ? "#0284c7" : lotKind === "facility" ? "#18181b" : "#facc15";
  return (
    <group position={[x, hillY, z]} scale={[lotScale, lotScale, lotScale]} onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={handlePointerCancel} >
      {hillY > 0.05 && (<Block p={[0, -(hillY / lotScale) * 0.5, 0]} s={[lotWidth + 0.14, hillY / lotScale + 0.38, lotDepth + 0.14]} c="#57534e" />)}
      <Block p={[0, 0.025, 0]} s={[lotWidth + 0.14, 0.05, lotDepth + 0.14]} c={tier >= 6 && state === "built" ? "#785310" : "#0b0b0e"} />
      <Block p={[0, 0.05, 0]} s={[lotWidth, 0.08, lotDepth]} c={state === "locked" ? "#3e332d" : state === "empty" ? "#9c9484" : tier >= 6 ? "#1e222b" : tier >= 4 ? "#f8fafc" : "#5a564e"} />
      {selected && (
        <group position={[0, 0.09, 0]}> <Block p={[0, 0, 0]} s={[lotWidth + 0.38, 0.05, lotDepth + 0.38]} c={PAL.gold} /> <Block p={[0, 0.02, 0]} s={[lotWidth + 0.18, 0.06, lotDepth + 0.18]} c={PAL.ink} /> </group>
      )}
      {state === "built" && lotKind === "land" && wantedStars >= 2 && (<group position={[0, 0.085, 0]}> <Block p={[0, 0, 0]} s={[lotWidth + 0.28, 0.035, lotDepth + 0.28]} c="#f59e0b" e="#f59e0b" ei={1.1} /> </group>)}
      {state === "built" && lotKind === "facility" && wantedStars >= 4 && (<group position={[0, 0.095, 0]}> <Block p={[0, 0, 0]} s={[lotWidth + 0.44, 0.04, lotDepth + 0.44]} c="#ef4444" e="#ef4444" ei={1.8} /> </group>)}
      {((lotKind === "land" && activeGlowTag === "hustle_plot") || (lotKind === "front" && activeGlowTag === "laundering_front") ||
        (lotKind === "facility" && ["compound_vault", "armory_building", "farm_plot", "methlab", "mining_rig", "workshop", "raid_target_plot"].includes(String(activeGlowTag || "")))) && (
        <group position={[0, 0.1, 0]}> <Block p={[0, 0, 0]} s={[lotWidth + 0.34, 0.035, lotDepth + 0.34]} c="#fbbf24" e="#fbbf24" ei={1.35} /> </group>
      )}
      {selected && <SelectionBeacon h={h + (tier >= 6 ? 1.6 : tier >= 4 ? 0.8 : 0)} />}
      {state === "locked" && (
        <group>
          <LockedPlotMarker />
          <Block p={[-1.05, 0.22, -0.95]} s={[0.52, 0.28, 0.92]} c="#dc2626" />
          <Block p={[-1.05, 0.50, -0.95]} s={[0.50, 0.26, 0.88]} c="#0284c7" />
          <Block p={[1.05, 0.16, -0.98]} s={[0.46, 0.22, 0.46]} c="#475569" />
        </group>
      )}
      {state === "empty" && (
        <>
          <VacantPlotMarker kind={kind} id={id} />
          {kind === "facility" ? (
            <group position={[0.78, 0.09, -0.78]}>
              <Block p={[0, 0.02, 0]} s={[0.92, 0.04, 0.92]} c="#334155" />
              <Block p={[0, 0.045, 0]} s={[0.76, 0.015, 0.76]} c="#eab308" />
              <Block p={[0, 0.055, 0]} s={[0.64, 0.015, 0.64]} c="#1e293b" />
              <Block p={[-0.14, 0.065, 0]} s={[0.06, 0.015, 0.34]} c="#facc15" />
              <Block p={[0.14, 0.065, 0]} s={[0.06, 0.015, 0.34]} c="#facc15" />
              <Block p={[0, 0.065, 0]} s={[0.28, 0.015, 0.06]} c="#facc15" />
            </group>
          ) : kind === "land" ? (
            <group position={[-0.86, 0.08, -0.78]}>
              <Block p={[0, 0.16, 0]} s={[0.48, 0.32, 0.96]} c="#dc2626" />
              <Block p={[0.02, 0.48, -0.04]} s={[0.46, 0.30, 0.88]} c="#2563eb" />
              <Block p={[0.52, 0.15, 0.08]} s={[0.44, 0.30, 0.78]} c="#eab308" />
            </group>
          ) : (
            <group position={[0.88, 0.08, 0.82]}>
              <Block p={[0, 0.42, 0]} s={[0.12, 0.84, 0.12]} c="#334155" />
              <Block p={[0, 0.86, 0]} s={[0.68, 0.32, 0.16]} c="#0d9488" />
              <Block p={[0, 0.86, 0]} s={[0.58, 0.22, 0.18]} c="#fef08a" />
            </group>
          )}
          {isNight && (<mesh geometry={LOT_POOL_GEO} material={MAT_LOT_POOL} position={[0, 0.125, 0]} scale={[1.05, 1.05, 1]} />)}
        </>
      )}
      {state === "building" && (
        <>
          <BuildingPlotMarker progress={progress} />
          {isNight && (
            <group>
              <mesh geometry={LOT_BOX_GEO} material={MAT_LOT_NEON_RED} position={[0.95, 2.88, 0.95]} scale={[0.16, 0.16, 0.16]} />
              <mesh geometry={LOT_POOL_GEO} material={MAT_LOT_POOL} position={[0, 0.09, 0]} scale={[1.35, 1.35, 1]} />
            </group>
          )}
        </>
      )}
      {state === "built" && (
        <group>
          <Block p={[0, 0.04, 0]} s={[lotWidth - 0.16, 0.08, lotDepth - 0.16]} c={tier >= 6 ? "#111827" : tier >= 4 ? "#e2e8f0" : "#24272d"} />
          <mesh
            geometry={LOT_BOX_GEO}
            material={tier >= 6 ? MAT_EXOTIC_GOLD : tier === 5 ? MAT_EXOTIC_BRONZE : tier === 4 ? MAT_EXOTIC_MARBLE : toon("#3f444c")}
            position={[0, 0.09, 0]}
            scale={[lotWidth - 0.26, 0.045, lotDepth - 0.26]}
          />
          <mesh geometry={LOT_BOX_GEO} material={sandcreteFacade} position={[0, h / 2 + 0.10, 0]} scale={[lotWidth - 0.4, h, lotDepth - 0.4]} castShadow receiveShadow />
          <mesh
            geometry={LOT_BOX_GEO}
            material={worn ? toon("#334155") : tier >= 6 ? MAT_EXOTIC_OBSIDIAN : tier === 5 ? MAT_EXOTIC_MARBLE : toon(tier === 1 ? "#78350f" : PAL.roof)}
            position={[0, h + 0.12, 0]}
            scale={[lotWidth - 0.14, tier >= 5 ? 0.16 : 0.12, lotDepth - 0.14]}
          />
          {tier >= 4 && (<mesh geometry={LOT_BOX_GEO} material={tier >= 6 ? MAT_EXOTIC_GOLD : MAT_EXOTIC_BRONZE} position={[0, h + 0.21, 0]} scale={[lotWidth - 0.08, 0.06, lotDepth - 0.08]} />)}
          {tier <= 4 && (
            <group position={[wallHalf + 0.08, 0, 0]}>
              {Array.from({ length: Math.min(4, Math.max(2, tier + 1)) }).map((_, fIdx) => {
                const fy = 0.98 + fIdx * 0.98;
                if (fy > h - 0.25) return null;
                return (
                  <group key={fIdx}>
                    <Block p={[0, fy, 0.15]} s={[0.16, 0.04, 0.72]} c="#090d14" />
                    <Block p={[0.07, fy + 0.16, 0.15]} s={[0.03, 0.30, 0.72]} c="#090d14" />
                    <Block p={[0, fy - 0.34, -0.20]} s={[0.12, 0.68, 0.10]} r={[0.55, 0, 0]} c="#1e293b" />
                  </group>
                );
              })}
            </group>
          )}
          {tier <= 4 && (<> <Block p={[-(wallHalf + 0.06), 1.15, -0.45]} s={[0.14, 0.22, 0.30]} c="#cbd5e1" /> {tier >= 2 && <Block p={[-(wallHalf + 0.06), 2.18, 0.35]} s={[0.14, 0.22, 0.30]} c="#cbd5e1" />} </>)}
          {tier === 1 && (
            <group>
              <mesh geometry={LOT_HIP_ROOF_GEO} material={toon(lotKind === "front" ? "#0f766e" : "#92400e")} position={[0, h + 0.36, 0]} scale={[lotWidth - 0.16, 0.85, lotDepth - 0.16]} />
              <Block p={[-0.78, 0.35, wallHalf + 0.22]} s={[0.07, 0.62, 0.07]} c="#78350f" />
              <Block p={[0.78, 0.35, wallHalf + 0.22]} s={[0.07, 0.62, 0.07]} c="#78350f" />
            </group>
          )}
          {tier >= 2 && tier <= 3 && (
            <group>
              <Block p={[-0.48, h + 0.24, -0.45]} s={[0.52, 0.16, 0.48]} c="#1e293b" />
              <Block p={[0.52, h + 0.24, -0.44]} s={[0.58, 0.05, 0.44]} r={[0.22, 0, 0]} c="#1d4ed8" />
              <mesh geometry={LOT_CYL_GEO} material={toon("#1d4ed8")} position={[-0.64, h + 0.38, 0.48]} scale={[0.38, 0.40, 0.38]} />
              <mesh geometry={LOT_CYL_GEO} material={toon("#1e3a8a")} position={[-0.64, h + 0.60, 0.48]} scale={[0.16, 0.06, 0.16]} />
            </group>
          )}
          {tier === 3 && (
            <group>
              <Block p={[-wallHalf, h * 0.5 + 0.1, -wallHalf]} s={[0.18, h, 0.18]} c="#1e293b" />
              <Block p={[wallHalf, h * 0.5 + 0.1, -wallHalf]} s={[0.18, h, 0.18]} c="#1e293b" />
              <Block p={[-wallHalf, h * 0.5 + 0.1, wallHalf]} s={[0.18, h, 0.18]} c="#1e293b" />
              <Block p={[wallHalf, h * 0.5 + 0.1, wallHalf]} s={[0.18, h, 0.18]} c="#1e293b" />
              <mesh geometry={LOT_CYL_GEO} material={toon("#64748b")} position={[0.56, h + 0.26, 0.46]} scale={[0.09, 0.24, 0.09]} />
              <mesh geometry={LOT_CONE_GEO} material={toon("#e2e8f0")} position={[0.56, h + 0.42, 0.46]} rotation={[Math.PI + 0.35, 0, 0]} scale={[0.44, 0.18, 0.44]} />
              <mesh geometry={LOT_CYL_GEO} material={toon("#38bdf8")} position={[0.56, h + 0.51, 0.52]} scale={[0.05, 0.14, 0.05]} />
            </group>
          )}
          {tier >= 4 && (
            <group>
              {[[-wallHalf - 0.02, -wallHalf - 0.02], [wallHalf + 0.02, -wallHalf - 0.02], [-wallHalf - 0.02, wallHalf + 0.02], [wallHalf + 0.02, wallHalf + 0.02],].map(([cx, cz], idx) => (
                <mesh
                  key={`fin_${idx}`}
                  geometry={LOT_BOX_GEO}
                  material={tier >= 6 ? MAT_EXOTIC_GOLD : MAT_EXOTIC_BRONZE}
                  position={[cx, h * 0.5 + 0.12, cz]}
                  scale={[tier >= 6 ? 0.22 : 0.16, h + 0.14, tier >= 6 ? 0.22 : 0.16]}
                />
              ))}
              <mesh geometry={LOT_BOX_GEO} material={exoticGlassMat} position={[0, h * 0.64, 0]} scale={[lotWidth - 0.28, 0.52, lotDepth - 0.28]} />
              {tier === 4 && (
                <group position={[0, h + 0.22, 0]}>
                  <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_OBSIDIAN} position={[0, 0.34, 0]} scale={[1.95, 0.68, 1.95]} />
                  <mesh geometry={LOT_BOX_GEO} material={exoticGlassMat} position={[0, 0.36, 0]} scale={[2.02, 0.38, 1.65]} />
                  <mesh geometry={LOT_BOX_GEO} material={exoticGlassMat} position={[0, 0.36, 0]} scale={[1.65, 0.38, 2.02]} />
                  <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_BRONZE} position={[0, 0.71, 0]} scale={[2.12, 0.08, 2.12]} />
                </group>
              )}
            </group>
          )}
          {tier === 5 && (
            <group>
              <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_OBSIDIAN} position={[0, h + 0.58, 0]} scale={[2.18, 0.78, 2.18]} />
              <mesh geometry={LOT_BOX_GEO} material={exoticGlassMat} position={[0, h + 0.60, 0]} scale={[2.24, 0.48, 1.88]} />
              <mesh geometry={LOT_BOX_GEO} material={exoticGlassMat} position={[0, h + 0.60, 0]} scale={[1.88, 0.48, 2.24]} />
              <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_GOLD} position={[0, h + 1.00, 0]} scale={[2.32, 0.08, 2.32]} />
              <group position={[0, h + 1.04, 0]}>
                <mesh geometry={LOT_CYL_GEO} material={MAT_EXOTIC_OBSIDIAN} position={[0, 0.02, 0]} scale={[1.55, 0.05, 1.55]} />
                <mesh geometry={LOT_CYL_GEO} material={MAT_EXOTIC_GOLD} position={[0, 0.05, 0]} scale={[1.32, 0.015, 1.32]} />
                <mesh geometry={LOT_CYL_GEO} material={toon("#090d14")} position={[0, 0.06, 0]} scale={[1.14, 0.016, 1.14]} />
                <Block p={[-0.20, 0.075, 0]} s={[0.07, 0.016, 0.52]} c="#facc15" />
                <Block p={[0.20, 0.075, 0]} s={[0.07, 0.016, 0.52]} c="#facc15" />
                <Block p={[0, 0.075, 0]} s={[0.40, 0.016, 0.07]} c="#facc15" />
                {[[-0.64, -0.64], [0.64, -0.64], [-0.64, 0.64], [0.64, 0.64]].map(([bx, bz], bi) => (<Block key={`hb_${bi}`} p={[bx, 0.08, bz]} s={[0.09, 0.07, 0.09]} c="#22d3ee" e="#22d3ee" ei={1.4} />))}
              </group>
            </group>
          )}
          {tier >= 6 && (
            <group>
              {[[-wallHalf - 0.09, -wallHalf - 0.09], [wallHalf + 0.09, -wallHalf - 0.09], [-wallHalf - 0.09, wallHalf + 0.09], [wallHalf + 0.09, wallHalf + 0.09],].map(([rx, rz], ri) => (<mesh key={`rib_${ri}`} geometry={LOT_BOX_GEO} material={exoticRibbonMat} position={[rx, h * 0.52 + 0.1, rz]} scale={[0.055, h * 0.94, 0.055]} />))}
              <group position={[0, 0.12, wallHalf + 0.24]}>
                <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_GOLD} position={[0, 1.04, 0]} scale={[2.16, 0.10, 0.56]} />
                <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_OBSIDIAN} position={[0, 1.13, 0]} scale={[2.04, 0.08, 0.48]} />
                {[-0.86, -0.34, 0.34, 0.86].map((px, pi) => (
                  <mesh key={`col_${pi}`} geometry={LOT_OCT_PILLAR_GEO} material={tier >= 7 ? MAT_EXOTIC_MARBLE : MAT_EXOTIC_GOLD} position={[px, 0.52, 0.12]} scale={[0.62, 1.0, 0.62]} />
                ))}
              </group>
              <group position={[0, h + 0.24, 0]}>
                <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_MARBLE} position={[0, 0.42, 0]} scale={[2.28, 0.84, 2.28]} />
                <mesh geometry={LOT_BOX_GEO} material={exoticGlassMat} position={[0, 0.44, 0]} scale={[2.34, 0.56, 1.94]} />
                <mesh geometry={LOT_BOX_GEO} material={exoticGlassMat} position={[0, 0.44, 0]} scale={[1.94, 0.56, 2.34]} />
                <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_GOLD} position={[0, 0.87, 0]} scale={[2.46, 0.09, 2.46]} />
                <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_WATER} position={[0, 0.04, 1.12]} scale={[1.55, 0.07, 0.46]} />
                <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_GOLD} position={[0, 0.05, 1.36]} scale={[1.62, 0.10, 0.05]} />
                {[-1.12, 1.12].map((px, pi) => (
                  <group key={`rpalm_${pi}`} position={[px, 0.06, 1.05]}>
                    <mesh geometry={LOT_CYL_GEO} material={toon("#7c5838")} position={[0, 0.32, 0]} scale={[0.12, 0.64, 0.12]} />
                    <mesh geometry={LOT_CONE_GEO} material={toon("#16a34a")} position={[0, 0.68, 0]} scale={[0.72, 0.26, 0.72]} />
                    <mesh geometry={LOT_CONE_GEO} material={toon("#22c55e")} position={[0, 0.80, 0]} scale={[0.48, 0.20, 0.48]} />
                  </group>
                ))}
                <mesh geometry={LOT_DOME_GEO} material={tier >= 7 ? MAT_EXOTIC_GOLD : exoticGlassMat} position={[0, 0.90, 0]} scale={[1.05, 0.92, 1.05]} />
                <mesh geometry={LOT_CONE_GEO} material={MAT_EXOTIC_GOLD} position={[0, 1.98, 0]} scale={[0.24, 0.82, 0.24]} />
                <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_NEON_GOLD} position={[0, 2.42, 0]} scale={[0.14, 0.14, 0.14]} />
                {tier >= 7 && (
                  <group>
                    <mesh geometry={LOT_TORUS_GEO} material={MAT_EXOTIC_NEON_GOLD} position={[0, 1.48, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.18, 1.18, 1.18]} />
                    {[[-1.08, -1.08], [1.08, -1.08], [-1.08, 1.08], [1.08, 1.08]].map(([sx, sz], si) => (
                      <group key={`cspire_${si}`} position={[sx, 0.92, sz]}>
                        <mesh geometry={LOT_OCT_PILLAR_GEO} material={MAT_EXOTIC_GOLD} position={[0, 0.36, 0]} scale={[0.55, 0.72, 0.55]} />
                        <mesh geometry={LOT_CONE_GEO} material={MAT_EXOTIC_NEON_GOLD} position={[0, 0.84, 0]} scale={[0.16, 0.28, 0.16]} />
                      </group>
                    ))}
                  </group>
                )}
              </group>
            </group>
          )}
          <group>
            {storyYs.map((wy, sIdx) => (
              <group key={sIdx}>
                <mesh geometry={LOT_BOX_GEO} material={winMat} position={[0, wy, wallHalf + 0.026]} scale={[1.65, 0.44, 0.025]} />
                <Block p={[0, wy - 0.24, wallHalf + 0.042]} s={[1.72, 0.05, 0.07]} c={tier >= 6 ? "#d4af37" : "#334155"} />
                <mesh geometry={LOT_BOX_GEO} material={winMat} position={[0, wy, -(wallHalf + 0.026)]} scale={[1.65, 0.44, 0.025]} />
                <Block p={[0, wy - 0.24, -(wallHalf + 0.042)]} s={[1.72, 0.05, 0.07]} c={tier >= 6 ? "#d4af37" : "#334155"} />
                <mesh geometry={LOT_BOX_GEO} material={winMat} position={[wallHalf + 0.026, wy, 0]} scale={[0.025, 0.44, 1.65]} />
                <Block p={[wallHalf + 0.042, wy - 0.24, 0]} s={[0.07, 0.05, 1.72]} c={tier >= 6 ? "#d4af37" : "#334155"} />
                <mesh geometry={LOT_BOX_GEO} material={winMat} position={[-(wallHalf + 0.026), wy, 0]} scale={[0.025, 0.44, 1.65]} />
                <Block p={[-(wallHalf + 0.042), wy - 0.24, 0]} s={[0.07, 0.05, 1.72]} c={tier >= 6 ? "#d4af37" : "#334155"} />
              </group>
            ))}
            <Block p={[0, 0.52, wallHalf + 0.015]} s={[0.56, 0.86, 0.04]} c={tier >= 5 ? "#d4af37" : "#1e293b"} />
            <mesh geometry={LOT_BOX_GEO} material={storefrontMat} position={[0, 0.54, wallHalf + 0.036]} scale={[0.44, 0.56, 0.025]} />
            {[-0.64, 0.64].map((sx) => (<mesh key={sx} geometry={LOT_BOX_GEO} material={storefrontMat} position={[sx, 0.54, wallHalf + 0.026]} scale={[0.52, 0.52, 0.028]} />))}
          </group>
          {tier <= 4 && (
            <>
              <Block p={[-0.45, h + 0.24, 0]} s={[0.08, 0.22, 0.08]} c="#090d14" />
              <Block p={[0.45, h + 0.24, 0]} s={[0.08, 0.22, 0.08]} c="#090d14" />
              <Block p={[0, h + 0.44, 0]} s={[1.38, 0.50, 0.16]} c="#090d14" />
              <mesh geometry={LOT_BOX_GEO} material={signMat} position={[0, h + 0.44, 0]} scale={[1.26, 0.38, 0.19]} />
            </>
          )}
          <mesh geometry={LOT_BOX_GEO} material={signMat} position={[0, tier >= 6 ? 1.32 : 1.12, wallHalf + (tier >= 6 ? 0.34 : 0.05)]} scale={[tier >= 6 ? 1.66 : 1.42, 0.30, 0.05]} />
          {isNight && (
            <group>
              <mesh geometry={SIGNAL_HALO_GEO} material={MAT_LOT_LANTERN_HALO} position={[0, h + (tier >= 6 ? 1.75 : 0.48), 0]} scale={[tier >= 6 ? 2.1 : 1.45, tier >= 6 ? 1.45 : 1.15, 1.15]} />
              <mesh geometry={SIGNAL_HALO_GEO} material={MAT_LOT_LANTERN_HALO} position={[-0.58, 0.58, wallHalf + 0.24]} scale={[0.85, 0.85, 0.85]} />
              <mesh geometry={SIGNAL_HALO_GEO} material={MAT_LOT_LANTERN_HALO} position={[0.58, 0.58, wallHalf + 0.24]} scale={[0.85, 0.85, 0.85]} />
              <mesh geometry={LOT_BOX_GEO} material={neonMat} position={[0, h + 0.19, roofRimHalf]} scale={[lotWidth - 0.2, 0.055, 0.055]} />
              <mesh geometry={LOT_BOX_GEO} material={neonMat} position={[0, h + 0.19, -roofRimHalf]} scale={[lotWidth - 0.2, 0.055, 0.055]} />
              <mesh geometry={LOT_BOX_GEO} material={neonMat} position={[roofRimHalf, h + 0.19, 0]} scale={[0.055, 0.055, lotDepth - 0.2]} />
              <mesh geometry={LOT_BOX_GEO} material={neonMat} position={[-roofRimHalf, h + 0.19, 0]} scale={[0.055, 0.055, lotDepth - 0.2]} />
              <mesh geometry={LOT_POOL_GEO} material={MAT_LOT_POOL} position={[0, 0.088, wallHalf + 0.42]} scale={[1.28, 0.92, 1]} />
              <mesh geometry={LOT_POOL_GEO} material={MAT_LOT_POOL} position={[0, 0.088, -(wallHalf + 0.36)]} scale={[1.05, 0.72, 1]} />
              <mesh geometry={LOT_POOL_GEO} material={neonHaloMat} position={[0, 0.085, 0]} scale={[tier >= 6 ? 2.35 : 1.95, tier >= 6 ? 2.35 : 1.95, 1]} />
            </group>
          )}
          {tier <= 5 && lotKind === "front" && (
            <group position={[0, 0.98, wallHalf + 0.18]}>
              <Block p={[0, 0.02, 0]} s={[1.92, 0.06, 0.38]} r={[0.26, 0, 0]} c={tier >= 4 ? "#0f766e" : "#0d9488"} />
              <Block p={[-0.48, 0.035, 0]} s={[0.34, 0.062, 0.37]} r={[0.26, 0, 0]} c={tier >= 5 ? "#f5c542" : "#f8fafc"} />
              <Block p={[0.48, 0.035, 0]} s={[0.34, 0.062, 0.37]} r={[0.26, 0, 0]} c={tier >= 5 ? "#f5c542" : "#f8fafc"} />
              {isNight && <mesh geometry={LOT_BOX_GEO} material={MAT_LOT_NEON_TEAL} position={[0, -0.02, 0.19]} scale={[1.94, 0.05, 0.05]} />}
            </group>
          )}
          {tier <= 5 && lotKind === "land" && (
            <group position={[0, 0.96, wallHalf + 0.16]}>
              <Block p={[0, 0, 0]} s={[1.78, 0.08, 0.32]} c={tier >= 4 ? "#d97706" : "#f97316"} />
              {isNight && <mesh geometry={LOT_BOX_GEO} material={MAT_LOT_NEON_ORANGE} position={[0, 0.01, 0.16]} scale={[1.80, 0.05, 0.05]} />}
            </group>
          )}
          {tier <= 5 && lotKind === "facility" && (
            <group position={[0, 0.96, wallHalf + 0.16]}>
              <Block p={[0, 0, 0]} s={[1.82, 0.08, 0.32]} c="#7e22ce" />
              {isNight && <mesh geometry={LOT_BOX_GEO} material={MAT_LOT_NEON_PURPLE} position={[0, 0.01, 0.16]} scale={[1.84, 0.05, 0.05]} />}
            </group>
          )}
          <group name="AccraPlotCompoundAssets">
            <Block p={[0, 0.16, -1.62]} s={[3.36, 0.24, 0.09]} c={yardWallColor} />
            <Block p={[-1.66, 0.16, 0]} s={[0.09, 0.24, 3.24]} c={yardWallColor} />
            <Block p={[1.66, 0.16, 0]} s={[0.09, 0.24, 3.24]} c={yardWallColor} />
            <Block p={[-1.12, 0.16, 1.62]} s={[1.08, 0.24, 0.09]} c={yardWallColor} />
            <Block p={[1.12, 0.16, 1.62]} s={[1.08, 0.24, 0.09]} c={yardWallColor} />
            <Block p={[-0.56, 0.26, 1.62]} s={[0.18, tier >= 6 ? 0.56 : 0.42, 0.18]} c={gatePillarColor} />
            <Block p={[0.56, 0.26, 1.62]} s={[0.18, tier >= 6 ? 0.56 : 0.42, 0.18]} c={gatePillarColor} />
            {tier >= 7 && (
              <>
                <mesh geometry={LOT_CONE_GEO} material={MAT_EXOTIC_NEON_GOLD} position={[-0.56, 0.64, 1.62]} scale={[0.18, 0.24, 0.18]} />
                <mesh geometry={LOT_CONE_GEO} material={MAT_EXOTIC_NEON_GOLD} position={[0.56, 0.64, 1.62]} scale={[0.18, 0.24, 0.18]} />
              </>
            )}
            {tier <= 4 ? (
              <>
                <Block p={[-1.34, 0.22, -1.28]} s={[0.38, 0.36, 0.38]} c="#475569" />
                <Block p={[-1.34, 0.56, -1.28]} s={[0.36, 0.36, 0.36]} c="#1d4ed8" />
                <Block p={[-0.78, 0.20, -1.32]} s={[0.42, 0.28, 0.30]} c="#eab308" />
                <Block p={[1.34, 0.16, -1.26]} s={[0.34, 0.22, 0.28]} c="#cbd5e1" />
                <Block p={[1.34, 0.12, -0.78]} s={[0.26, 0.16, 0.44]} c="#15803d" />
              </>
            ) : (
              <>
                {[[-1.34, -1.26], [1.34, -1.26], [-1.34, 1.18]].map(([px, pz], pi) => (
                  <group key={`cpalm_${pi}`} position={[px, 0.08, pz]}>
                    <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_MARBLE} position={[0, 0.12, 0]} scale={[0.42, 0.24, 0.42]} />
                    <mesh geometry={LOT_CYL_GEO} material={toon("#7c5838")} position={[0, 0.48, 0]} scale={[0.12, 0.56, 0.12]} />
                    <mesh geometry={LOT_CONE_GEO} material={toon("#15803d")} position={[0, 0.80, 0]} scale={[0.76, 0.26, 0.76]} />
                  </group>
                ))}
              </>
            )}
            <group position={[1.32, 0.08, 0.92]}>
              <Block p={[0, 0.10, 0]} s={[tier >= 6 ? 0.42 : 0.36, tier >= 6 ? 0.12 : 0.15, tier >= 6 ? 0.78 : 0.68]} c={carColor} />
              <Block p={[0, tier >= 6 ? 0.19 : 0.22, -0.04]} s={[0.30, tier >= 6 ? 0.09 : 0.12, 0.38]} c={tier >= 6 ? "#0f172a" : "#e2e8f0"} />
              {tier >= 6 && <Block p={[0, 0.14, 0.38]} s={[0.36, 0.04, 0.05]} c="#fef08a" e="#facc15" ei={1.2} />}
            </group>
            {tier <= 4 && (
              <group position={[-1.32, 0.08, 0.98]}>
                <Block p={[0, 0.15, 0]} s={[0.44, 0.20, 0.34]} c="#92400e" />
                <Block p={[0, 0.44, 0]} s={[0.72, 0.07, 0.72]} c={lotKind === "front" ? "#0d9488" : lotKind === "facility" ? "#9333ea" : "#ef4444"} />
                <Block p={[0, 0.50, 0]} s={[0.38, 0.05, 0.38]} c="#fef3c7" />
                <Block p={[0.34, 0.12, 0.24]} s={[0.18, 0.18, 0.18]} c="#f59e0b" />
              </group>
            )}
            {lotKind === "front" ? (
              <group>
                <group position={[-0.95, 0.08, 1.38]}>
                  <Block p={[0, 0.65, 0]} s={[0.14, 1.30, 0.14]} c={tier >= 6 ? "#f5c542" : "#1e293b"} />
                  <Block p={[0, 1.32, 0]} s={[0.88, 0.42, 0.18]} c="#0f172a" />
                  <Block p={[0, 1.32, 0]} s={[0.78, 0.30, 0.20]} c={tier >= 6 ? "#facc15" : "#14b8a6"} />
                </group>
              </group>
            ) : lotKind === "facility" ? (
              <group position={[1.32, 0.08, -0.10]}>
                <Block p={[0, 0.24, 0]} s={[0.48, 0.42, 0.62]} c="#334155" />
                <Block p={[0, 0.48, 0]} s={[0.52, 0.07, 0.66]} c="#7e22ce" />
                <Block p={[0, 0.72, 0]} s={[0.08, 0.44, 0.08]} c="#94a3b8" />
                <Block p={[0, 0.94, 0]} s={[0.32, 0.10, 0.08]} c="#e2e8f0" />
              </group>
            ) : tier <= 4 ? (
              <group>
                <group position={[-1.34, 0.08, -0.12]}>
                  <Block p={[0, 0.20, 0]} s={[0.48, 0.38, 1.04]} c="#dc2626" />
                  <Block p={[0.02, 0.56, -0.04]} s={[0.46, 0.36, 0.96]} c="#0284c7" />
                  <Block p={[0, 0.90, 0.02]} s={[0.44, 0.32, 0.84]} c="#eab308" />
                </group>
                <group position={[1.34, 0.08, -0.18]}>
                  <Block p={[0, 0.18, 0]} s={[0.46, 0.34, 0.88]} c="#16a34a" />
                  <Block p={[-0.18, 0.48, -0.36]} s={[0.07, 0.92, 0.07]} c="#f59e0b" />
                  <Block p={[-0.18, 0.48, 0.36]} s={[0.07, 0.92, 0.07]} c="#f59e0b" />
                  <Block p={[-0.18, 0.92, 0]} s={[0.10, 0.08, 0.82]} c="#f59e0b" />
                </group>
              </group>
            ) : (
              <group position={[-1.34, 0.08, -0.10]}>
                <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_OBSIDIAN} position={[0, 0.24, 0]} scale={[0.52, 0.46, 0.92]} />
                <mesh geometry={LOT_BOX_GEO} material={MAT_EXOTIC_GOLD} position={[0, 0.50, 0]} scale={[0.56, 0.08, 0.96]} />
              </group>
            )}
          </group>
          {worn && (<mesh geometry={LOT_BOX_GEO} material={MAT_LOT_NEON_RED} position={[0.68, h + 0.28, 0.68]} scale={[0.2, 0.22, 0.2]} />)}
        </group>
      )}
    </group>
  );
});
const DIABLO_ISO_POLAR = (63 * Math.PI) / 180;
const DIABLO_ISO_AZIMUTH = (-33 * Math.PI) / 180;
const DIABLO_ISO_DIST = 62;
const CANVAS_CAMERA = { position: [-30.1, 28.15, 42.3], fov: 25, near: 2.5, far: 700 };
const CANVAS_STYLE = { height: "100%", width: "100%", touchAction: "none" };
const FOG_ARGS = [PAL.ink, 170, 520];
function compileRoute(points, closed = true, chamfer = true, laneOffset = 0) {
  let finalPts = points;
  if (closed && chamfer && points.length >= 3) {
    finalPts = [];
    const n = points.length;
    for (let i = 0; i < n; i++) {
      const prev = points[(i - 1 + n) % n];
      const curr = points[i];
      const next = points[(i + 1) % n];
      const dx1 = curr[0] - prev[0];
      const dz1 = curr[1] - prev[1];
      const len1 = Math.hypot(dx1, dz1);
      const dx2 = next[0] - curr[0];
      const dz2 = next[1] - curr[1];
      const len2 = Math.hypot(dx2, dz2);
      if (len1 > 2.2 && len2 > 2.2) {
        const r = 0.28;
        finalPts.push([curr[0] - (dx1 / len1) * r, curr[1] - (dz1 / len1) * r]);
        finalPts.push([curr[0] + (dx2 / len2) * r, curr[1] + (dz2 / len2) * r]);
      } else {finalPts.push(curr);}
    }
  }
  const segs = [];
  const stops = [];
  let totalLen = 0;
  const count = closed ? finalPts.length : finalPts.length - 1;
  for (let i = 0; i < count; i++) {
    const a = finalPts[i];
    const b = finalPts[(i + 1) % finalPts.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.0001) continue;
    const startDist = totalLen;
    segs.push({ax: a[0], az: a[1], dx, dz, len, startDist, angle: Math.atan2(-dz, dx), rx: -dz / len, rz: dx / len,});
    totalLen += len;
  }
  stops.sort((u, v) => u.stopDist - v.stopDist);
  return { segs, stops, totalLen, closed, rawPoints: points, laneOffset };
}
function evalRoute(route, rawDist, out) {
  const { segs, totalLen, closed, laneOffset = 0 } = route;
  if (!segs.length || totalLen <= 0) return;
  let d = rawDist;
  let reverse = false;
  if (closed) {d = ((d % totalLen) + totalLen) % totalLen;} else {
    const span = totalLen * 2;
    const m = ((d % span) + span) % span;
    if (m <= totalLen) {d = m;} else {d = span - m; reverse = true;}
  }
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (d <= s.startDist + s.len || i === segs.length - 1) {
      const t = Math.max(0, Math.min(1, (d - s.startDist) / s.len));
      const dirSign = reverse ? -1 : 1;
      out.x = s.ax + s.dx * t + s.rx * dirSign * laneOffset;
      out.z = s.az + s.dz * t + s.rz * dirSign * laneOffset;
      out.angle = reverse ? s.angle + Math.PI : s.angle;
      return;
    }
  }
}
const MILITARY_TRUCK_ROUTES = getObuasiChaseLoops().map((loop) => compileRoute(loop, true, true, 1.15));
const OBUASI_CHECKPOINT_SPOTS = getObuasiCheckpointSpots();
const WantedMilitaryTrucks = memo(function WantedMilitaryTrucks({active = false, reducedMotion = false, onTapMilitaryTruck, activeGlowTag = null, activeDistrict = null,}) {
  const truckRefs = [useRef(), useRef(), useRef()];
  const strobeRefs = [useRef(), useRef(), useRef()];
  const posTmp = useMemo(() => ({ x: 0, z: 0, angle: 0 }), []);
  useFrame(({ clock }) => {
    if (!active) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < 3; i++) {
      const g = truckRefs[i].current;
      if (!g) continue;
      const route = MILITARY_TRUCK_ROUTES[i % MILITARY_TRUCK_ROUTES.length];
      evalRoute(route, t * (4.8 + i * 0.35) + i * 28, posTmp);
      const visibleOnIsland = !activeDistrict || isPointInDistrictIsland(posTmp.x, posTmp.z, activeDistrict, 6.0);
      if (g.visible !== visibleOnIsland) g.visible = visibleOnIsland;
      if (!visibleOnIsland) continue;
      const roadY = getObuasiTerrainHeight(posTmp.x, posTmp.z);
      const aheadY = getObuasiTerrainHeight(posTmp.x + Math.cos(posTmp.angle) * 0.9, posTmp.z - Math.sin(posTmp.angle) * 0.9);
      const pitch = Math.atan((aheadY - roadY) / 0.9);
      g.position.set(posTmp.x, 0.24 + roadY, posTmp.z);
      g.rotation.set(0, posTmp.angle, pitch, "YXZ");
      if (strobeRefs[i].current) {strobeRefs[i].current.visible = reducedMotion ? true : Math.sin(t * 16 + i * 2.1) > 0;}
    }
  });
  if (!active) return null;
  return (
    <group>
      {[0, 1, 2].map((idx) => (
        <group
          key={`mil_truck_${idx}`}
          ref={truckRefs[idx]}
          onClick={(e) => {
            if ((e.delta || 0) > 14) return;
            e.stopPropagation();
            onTapMilitaryTruck && onTapMilitaryTruck(idx);
          }}
        >
          <group scale={0.78}>
            {[-0.66, -0.14, 0.60].map((wx, wi) => (
              <group key={wi}>
                <mesh position={[wx, 0.16, -0.40]} rotation={[Math.PI / 2, 0, 0]}> <cylinderGeometry args={[0.16, 0.16, 0.12, 10]} /> <meshStandardMaterial color="#111827" roughness={0.92} /> </mesh>
                <mesh position={[wx, 0.16, 0.40]} rotation={[Math.PI / 2, 0, 0]}> <cylinderGeometry args={[0.16, 0.16, 0.12, 10]} /> <meshStandardMaterial color="#111827" roughness={0.92} /> </mesh>
              </group>
            ))}
            <Block p={[0, 0.28, 0]} s={[1.92, 0.24, 0.80]} c="#1e293b" />
            <Block p={[0.52, 0.52, 0]} s={[0.68, 0.34, 0.76]} c="#334155" />
            <Block p={[0.74, 0.54, 0]} s={[0.28, 0.18, 0.68]} c="#0f172a" />
            <Block p={[0.96, 0.32, -0.24]} s={[0.06, 0.10, 0.14]} c="#fef08a" e="#fef08a" ei={1.8} />
            <Block p={[0.96, 0.32, 0.24]} s={[0.06, 0.10, 0.14]} c="#fef08a" e="#fef08a" ei={1.8} />
            <Block p={[-0.32, 0.58, 0]} s={[1.12, 0.46, 0.78]} c="#365314" />
            <Block p={[0.42, 0.74, 0]} s={[0.32, 0.14, 0.32]} c="#0f172a" />
            <Block p={[0.62, 0.76, 0]} s={[0.40, 0.06, 0.06]} c="#94a3b8" />
            <mesh ref={strobeRefs[idx]} geometry={LOT_BOX_GEO} material={MAT_LOT_NEON_RED} position={[0.42, 0.86, 0]} scale={[0.18, 0.14, 0.18]} />
          </group>
          {activeGlowTag === "military_truck" && (
            <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}> <ringGeometry args={[1.08, 1.44, 24]} /> <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} side={THREE.DoubleSide} /> </mesh>
          )}
        </group>
      ))}
    </group>
  );
});
const StoryMissionTurfAsset3D = memo(function StoryMissionTurfAsset3D({turfSpec, isRoadTapActive = false, isNight = false, onTapAsset, livePosRef = null,}) {
  const movingGroupRef = useRef();
  const ringRef = useRef();
  const beaconRef = useRef();
  const posTmp = useMemo(() => ({ x: 0, z: 0, angle: 0 }), []);
  const compiledTurfRoute = useMemo(() => {
    const pts =
      Array.isArray(turfSpec?.loopPoints) && turfSpec.loopPoints.length >= 3
        ? turfSpec.loopPoints
        : [[5.76, 31.2], [60.0, 29.6], [85.44, 27.2], [109.44, 22.4], [128.64, -22.0], [120.0, -2.4], [80.64, 2.4], [40.8, 2.4], [5.76, 5.6],];
    return compileRoute(pts, true);
  }, [turfSpec]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const g = movingGroupRef.current;
    if (g && compiledTurfRoute) {
      evalRoute(compiledTurfRoute, t * 5.2, posTmp);
      const roadY = getObuasiTerrainHeight(posTmp.x, posTmp.z);
      const aheadY = getObuasiTerrainHeight(posTmp.x + Math.cos(posTmp.angle) * 1.1, posTmp.z - Math.sin(posTmp.angle) * 1.1);
      const pitch = Math.atan2(aheadY - roadY, 1.1);
      g.position.set(posTmp.x, roadY + 0.14, posTmp.z);
      g.rotation.set(0, posTmp.angle, Math.max(-0.24, Math.min(0.24, pitch)));
      if (livePosRef && livePosRef.current) {livePosRef.current.x = posTmp.x; livePosRef.current.z = posTmp.z;}
    }
    if (ringRef.current && isRoadTapActive) {const pulse = 1 + Math.sin(t * 4.5) * 0.14; ringRef.current.scale.set(pulse, pulse, 1);}
    if (beaconRef.current && isRoadTapActive) {beaconRef.current.position.y = 2.65 + Math.sin(t * 4.2) * 0.35; beaconRef.current.rotation.y = t * 2.2;}
  });
  if (!turfSpec) return null;
  return (
    <group>
      <group
        ref={movingGroupRef}
        onClick={(e) => {
          if ((e.delta || 0) > 14) return;
          e.stopPropagation();
          onTapAsset && onTapAsset();
        }}
        data-testid="mission-road-tap-asset"
      >
        <mesh position={[0, 1.1, 0]} scale={[3.8, 2.6, 2.8]} visible={false}><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial transparent opacity={0} /></mesh>
        <group scale={0.62}> <LowPolyVehicle variant={turfSpec.variant || "trotro"} color={turfSpec.color || "#eab308"} isNight={isNight} isBraking={false} isEmergency={turfSpec.variant === "police"} /> </group>
        {isRoadTapActive && (
          <>
            <mesh ref={ringRef} position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.15, 1.58, 28]} />
              <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} side={THREE.DoubleSide} />
            </mesh>
            <mesh ref={beaconRef} position={[0, 2.65, 0]}><octahedronGeometry args={[0.52, 0]} /><meshBasicMaterial color="#fbbf24" /></mesh>
          </>
        )}
      </group>
    </group>
  );
});
const PAN_MIN_X = -236;
const PAN_MAX_X = 236;
const PAN_MIN_Z = -196;
const PAN_MAX_Z = 200;
const _panForward = new THREE.Vector3();
const _panRight = new THREE.Vector3();
const _camKeyOffset = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
function clampControlsTarget(controls, camera, activeDistrict = null) {
  const minX = activeDistrict ? activeDistrict.bounds.minX - 10 : PAN_MIN_X;
  const maxX = activeDistrict ? activeDistrict.bounds.maxX + 10 : PAN_MAX_X;
  const minZ = activeDistrict ? activeDistrict.bounds.minZ - 10 : PAN_MIN_Z;
  const maxZ = activeDistrict ? activeDistrict.bounds.maxZ + 10 : PAN_MAX_Z;
  const t = controls.target;
  const cx = Math.max(minX, Math.min(maxX, t.x));
  const cz = Math.max(minZ, Math.min(maxZ, t.z));
  const cy = 0;
  if (cx !== t.x || cy !== t.y || cz !== t.z) {
    camera.position.x += cx - t.x;
    camera.position.y += cy - t.y;
    camera.position.z += cz - t.z;
    t.set(cx, cy, cz);
  }
}
function setDiabloIsometricCamera(camera, controls, targetX, targetZ, camDist = DIABLO_ISO_DIST) {
  const targetY = 0;
  const horiz = camDist * Math.sin(DIABLO_ISO_POLAR);
  const camX = targetX + horiz * Math.sin(DIABLO_ISO_AZIMUTH);
  const camY = targetY + camDist * Math.cos(DIABLO_ISO_POLAR);
  const camZ = targetZ + horiz * Math.cos(DIABLO_ISO_AZIMUTH);
  camera.position.set(camX, camY, camZ);
  controls.target.set(targetX, targetY, targetZ);
  controls.update();
}
function CameraController({ controlsRef, viewResetTrigger, activeDistrict = null, pendingFocusRef = null, defaultCenter = null }) {
  const { camera, gl, invalidate } = useThree();
  const keysRef = useRef(new Set());
  const prevDistrictIdRef = useRef(activeDistrict?.id || null);
  const defaultCenterRef = useRef(defaultCenter);
  defaultCenterRef.current = defaultCenter;
  useEffect(() => {
    const controls = new ThreeMapControls(camera, gl.domElement);
    const isTouchPhone = detectMobileDevice();
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.screenSpacePanning = false;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.enableRotate = true;
    controls.panSpeed = isTouchPhone ? 1.25 : 1.45;
    controls.zoomSpeed = isTouchPhone ? 1.05 : 1.25;
    controls.rotateSpeed = isTouchPhone ? 0.68 : 0.8;
    controls.zoomToCursor = !isTouchPhone;
    controls.minDistance = 14;
    controls.maxDistance = 240;
    controls.maxPolarAngle = DIABLO_ISO_POLAR;
    controls.minPolarAngle = DIABLO_ISO_POLAR;
    controls.mouseButtons = {LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE,};
    controls.touches = {ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE,};
    const dc = defaultCenterRef.current;
    const initX = activeDistrict ? activeDistrict.bounds.cx : (Number.isFinite(dc?.x) ? dc.x : 1);
    const initZ = activeDistrict ? activeDistrict.bounds.cz : (Number.isFinite(dc?.z) ? dc.z : -6);
    setDiabloIsometricCamera(camera, controls, initX, initZ, DIABLO_ISO_DIST);
    const onChange = () => invalidate();
    controls.addEventListener("change", onChange);
    controlsRef.current = controls;
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) return;
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "Equal", "NumpadAdd", "Minus", "NumpadSubtract",].includes(e.code)
      ) {keysRef.current.add(e.code); invalidate();} else if (e.code === "Home") {
        const dcNow = defaultCenterRef.current;
        const tx = activeDistrict ? activeDistrict.bounds.cx : (Number.isFinite(dcNow?.x) ? dcNow.x : 1);
        const tz = activeDistrict ? activeDistrict.bounds.cz : (Number.isFinite(dcNow?.z) ? dcNow.z : -6);
        setDiabloIsometricCamera(camera, controls, tx, tz, DIABLO_ISO_DIST);
        invalidate();
      }
    };
    const onKeyUp = (e) => {keysRef.current.delete(e.code);};
    const onBlur = () => {keysRef.current.clear();};
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      controls.removeEventListener("change", onChange);
      controls.dispose();
    };
  }, [camera, gl, invalidate, controlsRef]);
  useEffect(() => {
    const nextId = activeDistrict?.id || null;
    if (prevDistrictIdRef.current === nextId) return;
    prevDistrictIdRef.current = nextId;
    if (!controlsRef.current) return;
    const pf = pendingFocusRef?.current;
    if (pf && Number.isFinite(pf.x) && Number.isFinite(pf.z)) {pendingFocusRef.current = null; setDiabloIsometricCamera(camera, controlsRef.current, pf.x, pf.z, DIABLO_ISO_DIST);} else {
      const dc = defaultCenterRef.current;
      const tx = activeDistrict ? activeDistrict.bounds.cx : (Number.isFinite(dc?.x) ? dc.x : 1);
      const tz = activeDistrict ? activeDistrict.bounds.cz : (Number.isFinite(dc?.z) ? dc.z : -6);
      setDiabloIsometricCamera(camera, controlsRef.current, tx, tz, DIABLO_ISO_DIST);
    }
    invalidate();
  }, [activeDistrict, camera, invalidate, controlsRef, pendingFocusRef]);
  useEffect(() => {
    if (!controlsRef.current || !viewResetTrigger) return;
    const dc = defaultCenterRef.current;
    const tx = activeDistrict ? activeDistrict.bounds.cx : (Number.isFinite(dc?.x) ? dc.x : 1);
    const tz = activeDistrict ? activeDistrict.bounds.cz : (Number.isFinite(dc?.z) ? dc.z : -6);
    setDiabloIsometricCamera(camera, controlsRef.current, tx, tz, DIABLO_ISO_DIST);
    invalidate();
  }, [viewResetTrigger, activeDistrict, camera, invalidate, controlsRef]);
  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const keys = keysRef.current;
    if (keys.size > 0) {
      const dt = Math.min(0.1, delta || 0.033);
      const dist = camera.position.distanceTo(controls.target);
      const step = Math.max(6, dist * 0.75) * dt;
      camera.getWorldDirection(_panForward);
      _panForward.y = 0;
      if (_panForward.lengthSq() > 0.0001) _panForward.normalize(); else _panForward.set(0, 0, -1);
      _panRight.crossVectors(_panForward, _worldUp).normalize();
      let dx = 0;
      let dz = 0;
      if (keys.has("ArrowUp") || keys.has("KeyW")) {dx += _panForward.x * step; dz += _panForward.z * step;}
      if (keys.has("ArrowDown") || keys.has("KeyS")) {dx -= _panForward.x * step; dz -= _panForward.z * step;}
      if (keys.has("ArrowRight") || keys.has("KeyD")) {dx += _panRight.x * step; dz += _panRight.z * step;}
      if (keys.has("ArrowLeft") || keys.has("KeyA")) {dx -= _panRight.x * step; dz -= _panRight.z * step;}
      if (dx !== 0 || dz !== 0) {
        controls.target.x += dx;
        controls.target.z += dz;
        camera.position.x += dx;
        camera.position.z += dz;
      }
      const rotDir = (keys.has("KeyE") ? 1 : 0) - (keys.has("KeyQ") ? 1 : 0);
      if (rotDir !== 0) {
        _camKeyOffset.copy(camera.position).sub(controls.target);
        _camKeyOffset.applyAxisAngle(_worldUp, rotDir * 1.45 * dt);
        camera.position.copy(controls.target).add(_camKeyOffset);
        camera.lookAt(controls.target);
      }
      const zoomDir = (keys.has("Minus") || keys.has("NumpadSubtract") ? 1 : 0) - (keys.has("Equal") || keys.has("NumpadAdd") ? 1 : 0);
      if (zoomDir !== 0) {
        _camKeyOffset.copy(camera.position).sub(controls.target);
        const nextDist = Math.max(controls.minDistance, Math.min(controls.maxDistance, _camKeyOffset.length() * (1 + zoomDir * 1.2 * dt)));
        _camKeyOffset.setLength(nextDist);
        camera.position.copy(controls.target).add(_camKeyOffset);
      }
    }
    if (controls.enableDamping) {controls.update();}
    clampControlsTarget(controls, camera, activeDistrict);
  });
  return null;
}
const _spatialFwd = new THREE.Vector3();
const _spatialRight = new THREE.Vector3();
const _spatialUp = new THREE.Vector3(0, 1, 0);
function SpatialAudioListener({ controlsRef, hour, weather, heat = 0, wantedStars = 0, chaseActive = false, suspended = false }) {
  const { camera } = useThree();
  const accumRef = useRef(0.25);
  useFrame((_, delta) => {
    if (suspended) return;
    accumRef.current += Math.min(0.1, delta || 0.033);
    if (accumRef.current < 0.25) return;
    accumRef.current = 0;
    const target = controlsRef.current?.target;
    const tx = target ? target.x : camera.position.x;
    const tz = target ? target.z : camera.position.z;
    const camY = camera.position.y;
    camera.getWorldDirection(_spatialFwd);
    _spatialFwd.y = 0;
    if (_spatialFwd.lengthSq() > 0.0001) {_spatialFwd.normalize();} else {_spatialFwd.set(0, 0, -1);}
    _spatialRight.crossVectors(_spatialFwd, _spatialUp).normalize();
    const liveHour = useGame.getState().mapHour ?? hour ?? 12.0;
    const zoomDist = target ? camera.position.distanceTo(target) : camY;
    updateSpatialAudioListener(tx, tz, camY, _spatialRight.x, _spatialRight.z, liveHour, weather, {heat, wantedStars, chaseActive, zoomDist, zoomTier: LIVE_ZOOM_LOD.tier,});
  });
  return null;
}
function ZoomLodManager({ controlsRef, onZoomTierChange }) {
  const { camera } = useThree();
  const prevTierRef = useRef("mid");
  useFrame(() => {
    if (!controlsRef.current) return;
    const dist = camera.position.distanceTo(controlsRef.current.target);
    LIVE_ZOOM_LOD.dist = dist;
    const cur = prevTierRef.current;
    let next = cur;
    if (cur === "far") {if (dist < 130) next = dist < 32 ? "close" : "mid";} else if (cur === "close") {if (dist > 38) next = dist > 145 ? "far" : "mid";} else {if (dist > 145) next = "far"; else if (dist < 32) next = "close";}
    if (next !== cur) {
      prevTierRef.current = next;
      LIVE_ZOOM_LOD.tier = next;
      syncZoomAudio(dist, next);
      onZoomTierChange && onZoomTierChange(next);
    }
  });
  return null;
}
const _projVec = new THREE.Vector3();
const _worldVec = new THREE.Vector3();
function ActiveBusinessProjector({items, pinRefs, heistMarkers, showHeistPins, heistPinRefs, selectedKey, selectedHeistId, hasBottomDock, showPinLabels,}) {
  const lastCamRef = useRef({
    px: NaN,
    py: NaN,
    pz: NaN,
    qx: NaN,
    qy: NaN,
    qz: NaN,
    qw: NaN,
    zoom: NaN,
    w: 0,
    h: 0,
    items: null,
    heistMarkers: null,
    showHeistPins: true,
    selectedKey: null,
    selectedHeistId: null,
    hasBottomDock: false,
    showPinLabels: false,
  });
  useFrame(({ camera, gl }) => {
    const width = gl.domElement.clientWidth;
    const height = gl.domElement.clientHeight;
    if (!width || !height) return;
    const lc = lastCamRef.current;
    const pos = camera.position;
    const quat = camera.quaternion;
    const camZoom = camera.zoom || 1;
    const layoutChanged = lc.showPinLabels !== showPinLabels || lc.selectedKey !== selectedKey || lc.selectedHeistId !== selectedHeistId;
    if (
      !layoutChanged && lc.items === items && lc.heistMarkers === heistMarkers && lc.showHeistPins === showHeistPins && lc.hasBottomDock === hasBottomDock && lc.w === width && lc.h === height &&
      Math.abs(lc.px - pos.x) < 1e-4 &&
      Math.abs(lc.py - pos.y) < 1e-4 &&
      Math.abs(lc.pz - pos.z) < 1e-4 &&
      Math.abs(lc.qx - quat.x) < 1e-4 &&
      Math.abs(lc.qy - quat.y) < 1e-4 &&
      Math.abs(lc.qz - quat.z) < 1e-4 &&
      Math.abs(lc.qw - quat.w) < 1e-4 &&
      Math.abs(lc.zoom - camZoom) < 1e-4
    ) {return;}
    lc.px = pos.x;
    lc.py = pos.y;
    lc.pz = pos.z;
    lc.qx = quat.x;
    lc.qy = quat.y;
    lc.qz = quat.z;
    lc.qw = quat.w;
    lc.zoom = camZoom;
    lc.w = width;
    lc.h = height;
    lc.items = items;
    lc.heistMarkers = heistMarkers;
    lc.showHeistPins = showHeistPins;
    lc.selectedKey = selectedKey;
    lc.selectedHeistId = selectedHeistId;
    lc.hasBottomDock = hasBottomDock;
    lc.showPinLabels = showPinLabels;
    const candidates = [];
    if (showHeistPins && heistMarkers && heistMarkers.length > 0) {
      for (let idx = 0; idx < heistMarkers.length; idx++) {
        const m = heistMarkers[idx];
        const el = heistPinRefs?.current?.[m.key];
        if (!el) continue;
        const groundY = getCityHillElevation(m.x, m.z);
        _worldVec.set(m.x, groundY + m.y + 1.15, m.z);
        const dist = camera.position.distanceTo(_worldVec);
        _projVec.copy(_worldVec).project(camera);
        if (_projVec.z > 1 || _projVec.z < -1 || Math.abs(_projVec.x) > 1.05 || Math.abs(_projVec.y) > 1.05) {if (el.style.opacity !== "0") {el.style.opacity = "0"; el.style.pointerEvents = "none";} continue;}
        const isSel = selectedHeistId === m.heist.id;
        const pri = isSel ? -1 : m.status === "ready" ? 0 : m.isStoryTarget ? 1 : m.status === "running" || m.status === "available" ? 2 : 5;
        if (layoutChanged) {el._ow = 0; el._oh = 0;}
        const defaultW = showPinLabels || isSel ? 96 : 32;
        const defaultH = 40;
        const depthScale = isSel ? 1.08 : Math.max(0.8, Math.min(1.1, 1.15 - dist * 0.0024));
        const baseW = el._ow || (el._ow = el.offsetWidth || defaultW);
        const baseH = el._oh || (el._oh = el.offsetHeight || defaultH);
        const w = baseW * depthScale;
        const h = baseH * depthScale;
        const px = (_projVec.x * 0.5 + 0.5) * width;
        const py = (-_projVec.y * 0.5 + 0.5) * height;
        const targetOpacity = isSel || m.status === "ready" || m.isStoryTarget ? 1 : dist > 120 ? 0.88 : 1;
        const zOrder = isSel ? 120 : Math.max(2, Math.min(95, Math.round((1 - _projVec.z) * 100)));
        candidates.push({ el, px, py, w, h, pri, ndcZ: _projVec.z, isSel, depthScale, targetOpacity, zOrder });
      }
    }
    if (items && items.length > 0) {
      for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];
        const el = pinRefs.current[item.key];
        if (!el) continue;
        _worldVec.set(item.x, item.y, item.z);
        const dist = camera.position.distanceTo(_worldVec);
        _projVec.copy(_worldVec).project(camera);
        if (_projVec.z > 1 || _projVec.z < -1 || Math.abs(_projVec.x) > 1.05 || Math.abs(_projVec.y) > 1.05) {if (el.style.opacity !== "0") {el.style.opacity = "0"; el.style.pointerEvents = "none";} continue;}
        const isSel = selectedKey === item.key;
        const pri = isSel
          ? -1
          : item.isReady
          ? 1
          : item.key === "core_mansion" || item.key === "core_heat" || item.key === "core_areadon" ? 3 : item.kind === "land" || item.kind === "front" || item.kind === "facility" ? 4 : item.kind === "core_op" ? 6 : 7;
        if (layoutChanged) {el._ow = 0; el._oh = 0;}
        const defaultW = showPinLabels || isSel ? 92 : 32;
        const defaultH = 40;
        const depthScale = isSel ? 1.08 : Math.max(0.8, Math.min(1.1, 1.15 - dist * 0.0024));
        const baseW = el._ow || (el._ow = el.offsetWidth || defaultW);
        const baseH = el._oh || (el._oh = el.offsetHeight || defaultH);
        const w = baseW * depthScale;
        const h = baseH * depthScale;
        const px = (_projVec.x * 0.5 + 0.5) * width;
        const py = (-_projVec.y * 0.5 + 0.5) * height;
        const keepCrisp = isSel || item.isReady || Boolean(item.persona);
        const targetOpacity = keepCrisp ? 1 : dist > 120 ? 0.88 : 1;
        const zOrder = isSel ? 120 : Math.max(2, Math.min(95, Math.round((1 - _projVec.z) * 100)));
        candidates.push({ el, px, py, w, h, pri, ndcZ: _projVec.z, isSel, depthScale, targetOpacity, zOrder });
      }
    }
    candidates.sort((a, b) => (a.pri !== b.pri ? a.pri - b.pri : a.ndcZ - b.ndcZ));
    const occupied = [
      { l: 0, t: 0, r: width, b: 54 }, // Compact top icon command bars
      { l: width - 48, t: height * 0.5 - 56, r: width, b: height * 0.5 + 56 }, // Right-edge zoom dock
      { l: 0, t: height - (hasBottomDock ? 68 : 64), r: width, b: height }, // Bottom inspection dock
    ];
    const staggerOffsets = showPinLabels
      ? [[0, 0], [0, -24], [0, 24], [-52, -10], [52, -10], [-52, 14], [52, 14], [0, -46], [0, 46],]
      : [[0, 0], [0, -28], [0, 28], [-28, 0], [28, 0], [-24, -24], [24, -24], [-24, 24], [24, 24],];
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      let placedPx = c.px;
      let placedPy = c.py;
      let left = placedPx - c.w * 0.5;
      let right = placedPx + c.w * 0.5;
      let top = placedPy - c.h;
      let bottom = placedPy;
      let hidden = false;
      if (!c.isSel) {
        hidden = true;
        const pad = 3;
        for (let s = 0; s < staggerOffsets.length; s++) {
          const [ox, oy] = staggerOffsets[s];
          const candPx = c.px + ox;
          const candPy = c.py + oy;
          const cl = candPx - c.w * 0.5;
          const cr = candPx + c.w * 0.5;
          const ct = candPy - c.h;
          const cb = candPy;
          if (cl < 5 || cr > width - 5 || ct < 5 || cb > height - 5) continue;
          let collides = false;
          for (let j = 0; j < occupied.length; j++) {const o = occupied[j]; if (cr + pad > o.l && cl - pad < o.r && cb + pad > o.t && ct - pad < o.b) {collides = true; break;}}
          if (!collides) {
            placedPx = candPx;
            placedPy = candPy;
            left = cl;
            right = cr;
            top = ct;
            bottom = cb;
            hidden = false;
            break;
          }
        }
      }
      if (hidden) {if (c.el.style.opacity !== "0") {c.el.style.opacity = "0"; c.el.style.pointerEvents = "none";} continue;}
      occupied.push({ l: left, t: top, r: right, b: bottom });
      const opacityStr = String(c.targetOpacity);
      if (c.el.style.opacity !== opacityStr) {c.el.style.opacity = opacityStr; c.el.style.pointerEvents = "auto";}
      const zStr = String(c.zOrder);
      if (c.el.style.zIndex !== zStr) {c.el.style.zIndex = zStr;}
      if (
        Math.abs((c.el._lx ?? -999) - placedPx) > 0.6 || Math.abs((c.el._ly ?? -999) - placedPy) > 0.6 || Math.abs((c.el._ls ?? -999) - c.depthScale) > 0.015
      ) {
        c.el._lx = placedPx;
        c.el._ly = placedPy;
        c.el._ls = c.depthScale;
        c.el.style.transform = `translate3d(${placedPx.toFixed(1)}px, ${placedPy.toFixed(1)}px, 0) translate(-50%, -100%) scale(${c.depthScale.toFixed(3)})`;
      }
    }
  });
  return null;
}
const EXTRA_FACILITY_META = {
  farm:         { Icon: Sprout,       accentText: "text-kgreen",      ringBorder: "border-kgreen/80",      tipColor: "border-t-kgreen" },
  mining:       { Icon: Pickaxe,      accentText: "text-amber-400",   ringBorder: "border-amber-400/80",   tipColor: "border-t-amber-400" },
  galamsey:     { Icon: Pickaxe,      accentText: "text-amber-300",   ringBorder: "border-amber-400/85",   tipColor: "border-t-amber-400" },
  methlab:      { Icon: FlaskConical, accentText: "text-sky-400",     ringBorder: "border-sky-400/80",     tipColor: "border-t-sky-400" },
  church:       { Icon: Church,       accentText: "text-sky-300",     ringBorder: "border-sky-400/80",     tipColor: "border-t-sky-400" },
  musicstudio:  { Icon: Music,        accentText: "text-amber-300",   ringBorder: "border-amber-400/80",   tipColor: "border-t-amber-400" },
  xstudio:      { Icon: Film,         accentText: "text-rose-400",    ringBorder: "border-rose-500/85",    tipColor: "border-t-rose-500" },
  cyberfraud:   { Icon: Laptop,       accentText: "text-cyan-300",    ringBorder: "border-cyan-400/80",    tipColor: "border-t-cyan-400" },
  streaming:    { Icon: Tv,           accentText: "text-purple-300",  ringBorder: "border-purple-400/80",  tipColor: "border-t-purple-400" },
};
const City3D = memo(function City3D({
  p,
  d,
  now,
  selected,
  onPick,
  onPedInspectChange,
  height = 500,
  isFullscreen,
  onToggleFullscreen,
  onOpenAllPlots,
  onOpenSettings,
  onOpenStats,
  onOpenCrew,
  onMapReady,
  renderPlotUI,
  onBuildingModalChange,
  suspended = false,
}) {
  const layoutSeed = useMemo(() => (p?.island_seed ? DEFAULT_LAYOUT_SEED + p.island_seed : DEFAULT_LAYOUT_SEED), [p?.island_seed]);
  const layout = useMemo(() => buildCityLayout(layoutSeed), [layoutSeed]);
  const lots = useMemo(() => cityLots(p, d, now, layout), [p, d, Math.floor(now / 10), layout]);
  const controlsRef = useRef(null);
  const pinRefs = useRef({});
  const chaseStateRef = useRef({ x: 0, z: 2.8 });
  const [expanded, setExpanded] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const [zoomTier, setZoomTier] = useState("mid");
  const [mapWarmedUp, setMapWarmedUp] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [showHexOverlay, setShowHexOverlay] = useState(false);
  const [showToolsModal, setShowToolsModal] = useState(false);
  const perf = useMapPerfProfile();
  const [mapQualityMode, setLocalQualityMode] = useState(() => getMapQualityMode());
  const [wantedOverride, setWantedOverride] = useState(null);
  const [activeWantedModal, setActiveWantedModal] = useState(null);
  const [showCarChaseMiniGame, setShowCarChaseMiniGame] = useState(false);
  const [carChaseMiniGameCrew, setCarChaseMiniGameCrew] = useState(null);
  const [guardSuspicion, setGuardSuspicion] = useState(null);
  const [wantedNotification, setWantedNotification] = useState(null);
  const [isInsidePrisonZone, setIsInsidePrisonZone] = useState(false);
  const [wardenDialogueOpen, setWardenDialogueOpen] = useState(false);
  const [activeZoomZoneId, setActiveZoomZoneId] = useState(null);
  const [buildingModalId, setBuildingModalId] = useState(null);
  const [shiftBlindspotUntil, setShiftBlindspotUntil] = useState(0);
  const heistPinRefs = useRef({});
  const [showHeistPins, setShowHeistPins] = useState(true);
  const [showPinLabels, setShowPinLabels] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [selectedHeistId, setSelectedHeistId] = useState(null);
  const [pinFilter, setPinFilter] = useState("all");
  const [turfPinsFilterId, setTurfPinsFilterId] = useState(null);
  const [showPinsDrawer, setShowPinsDrawer] = useState(false);
  const [pinSearch, setPinSearch] = useState("");
  const [focusedPinKey, setFocusedPinKey] = useState(null);
  const readyCycleIdxRef = useRef(0);
  const gameConfig = useGame((s) => s.config);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (e.key === "h" || e.key === "H") {
        setCinemaMode((prev) => !prev);
      } else if (e.key === "Escape") {
        setCinemaMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  useEffect(() => {
    if (!focusedPinKey) return;
    const t = setTimeout(() => setFocusedPinKey(null), 4500);
    return () => clearTimeout(t);
  }, [focusedPinKey]);
  useEffect(() => {onBuildingModalChange?.(Boolean(buildingModalId || selectedHeistId || wardenDialogueOpen));}, [buildingModalId, selectedHeistId, wardenDialogueOpen, onBuildingModalChange]);
  const [insideQuestMap, setInsideQuestMap] = useState(() => loadInsideInfoQuests());
  const [reducedMotion, setReducedMotion] = useState(() => {if (typeof window === "undefined" || !window.matchMedia) return false; return window.matchMedia("(prefers-reduced-motion: reduce)").matches;});
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const listener = (e) => setReducedMotion(Boolean(e.matches));
    if (mq.addEventListener) mq.addEventListener("change", listener);
    return () => {if (mq.removeEventListener) mq.removeEventListener("change", listener);};
  }, []);
  const prevLiveHeatRef = useRef(Number(p?.heat || 0));
  useEffect(() => {
    const curHeat = Number(p?.heat || 0);
    if (curHeat < prevLiveHeatRef.current || curHeat <= 0) {setWantedOverride(null); if (curHeat <= 0) setWantedNotification(null);}
    prevLiveHeatRef.current = curHeat;
  }, [p?.heat]);
  const computedWantedStars = useMemo(() => {
    const liveStars = heatStars(Number(p?.heat || 0));
    if (typeof wantedOverride === "number") return Math.max(liveStars, wantedOverride);
    return liveStars;
  }, [p?.heat, wantedOverride]);
  const cityDay = useGame((s) => s.cityDay ?? 0);
  const turfOverlayMode = useGame((s) => s.turfOverlayMode);
  const [selectedHoodId, setSelectedHoodId] = useState(null);
  const pendingFocusRef = useRef(null);
  const hoodBadgeRefs = useRef({});
  const activeDistrict = null;
  const activeBounds = useMemo(() => ({ minX: -240, maxX: 240, minZ: -200, maxZ: 200, cx: 0, cz: 0 }), []);
  const { districtChaseWaypoints, secondaryChaseWaypoints } = useMemo(() => {
    const loops = getObuasiChaseLoops();
    const closeLoop = (pts) => (pts && pts.length > 1 ? [...pts, pts[0]] : PRIMARY_HIGHWAYS[1].points.slice(0, 10));
    return {districtChaseWaypoints: closeLoop(loops[0]), secondaryChaseWaypoints: closeLoop(loops[1]),};
  }, []);
  useEffect(() => {if (turfOverlayMode === "off" && selectedHoodId) {setSelectedHoodId(null);}}, [turfOverlayMode, selectedHoodId]);
  useEffect(() => {onPedInspectChange?.(Boolean(selectedHoodId));}, [selectedHoodId, onPedInspectChange]);
  const [chaseActive, setChaseActive] = useState(false);
  const [eliteClaimsVersion, setEliteClaimsVersion] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onEliteUpdated = (ev) => {
      setEliteClaimsVersion((v) => v + 1);
      const completedBossId = ev?.detail?.bossId;
      if (completedBossId) {const completedKey = `elite_bounty_${completedBossId}`; setFocusedPinKey((cur) => (cur === completedKey ? null : cur));}
    };
    const onStorage = (ev) => {if (!ev?.key || String(ev.key).startsWith("ge74_elite_bounty_claims_")) {setEliteClaimsVersion((v) => v + 1);}};
    window.addEventListener(ELITE_BOUNTY_UPDATED_EVENT, onEliteUpdated);
    window.addEventListener("storage", onStorage);
    return () => {window.removeEventListener(ELITE_BOUNTY_UPDATED_EVENT, onEliteUpdated); window.removeEventListener("storage", onStorage);};
  }, []);
  const act = useGame((s) => s.act);
  const islandSeed = p?.island_seed ?? 0;
  const isAutoCycle = useGame((s) => s.isAutoCycle);
  const mapWeather = useGame((s) => s.mapWeather);
  const setMapWeather = useGame((s) => s.setMapWeather);
  const isAutoWeather = useGame((s) => s.isAutoWeather);
  const nightFactor = useGame((s) => Math.round(computeNightLightFactor(s.mapHour, s.mapWeather) * 10) / 10);
  const isNight = nightFactor >= 0.34;
  const activeGlobalEventId = d?.global_city_event?.id || null;
  const rootStoryProgress = useGame((s) => s.storyProgress);
  const unlockedZoneIds = useMemo(() => {
    const ids = [];
    for (const pl of p?.player_plots || []) {if (pl?.isUnlocked) {const zid = pl.turfZoneId || TURF_PLOT_ZONE_IDS[pl.plotID] || `zone_${Number(pl.plotID || 0) + 1}`; if (zid) ids.push(zid);}}
    return ids;
  }, [p?.player_plots]);
  const isZoneUnlocked = useCallback((zoneId) => {
    if (!zoneId) return true;
    if (zoneId === "zone_21") return true;
    return unlockedZoneIds.includes(zoneId);
  }, [unlockedZoneIds]);
  const [mapExtraMods, setMapExtraMods] = useState(null);
  useEffect(() => {
    let alive = true;
    Promise.all([
      import("./heistMapLocations"),
      import("../compound/rivalBaseData"),
      import("../../data/eliteBountyData"),
      import("../../lib/archrivalSuccession"),
    ]).then(([heistMod, rivalMod, eliteMod, archMod]) => {
      if (!alive) return;
      setMapExtraMods({ heistMod, rivalMod, eliteMod, archMod });
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const activeHeistMarkers = useMemo(() => {
    if (!mapExtraMods?.heistMod) return [];
    const all = mapExtraMods.heistMod.getActivePeriodHeistMarkers(p, d, now, layout, rootStoryProgress, gameConfig);
    const runningSet = new Set((p?.heists || []).map((h) => h.tpl));
    return all.filter((m) => {
      if (!isPointInDistrictIsland(m.x, m.z, activeDistrict, 8.0)) return false;
      const turf = getEmpireTurfAt(m.x, m.z);
      const zoneId = m.zoneId || turf?.id || "zone_21";
      return runningSet.has(m.heist.id) || isZoneUnlocked(zoneId);
    });
  }, [mapExtraMods, p, d, now, layout, rootStoryProgress, gameConfig, activeDistrict, isZoneUnlocked]);
  const possibleHeistCount = useMemo(() => activeHeistMarkers.filter((m) => m.status === "available" || m.status === "ready").length, [activeHeistMarkers]);
  const selectedHeistMarker = useMemo(() => (selectedHeistId ? activeHeistMarkers.find((m) => m.heist.id === selectedHeistId) || null : null), [selectedHeistId, activeHeistMarkers]);
  const highestUnlockedChapter = useMemo(() => {
    const cur = Number(rootStoryProgress?.currentChapterIndex || 0) + 1;
    const comp = Array.isArray(rootStoryProgress?.completedChapterIds) ? rootStoryProgress.completedChapterIds.length : 0;
    return Math.max(cur, comp + 1);
  }, [rootStoryProgress?.currentChapterIndex, rootStoryProgress?.completedChapterIds]);
  const activeStoryChapter = useMemo(() => {const idx = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, Number(rootStoryProgress?.currentChapterIndex || 0))); return STORY_CHAPTERS[idx] || STORY_CHAPTERS[0];}, [rootStoryProgress?.currentChapterIndex]);
  const activeStoryEval = useMemo(() => (p && activeStoryChapter ? evaluateChapterState(activeStoryChapter, p, d, rootStoryProgress) : null), [p, d, activeStoryChapter, rootStoryProgress]);
  const activeStoryObjective = useMemo(() => {
    if (!activeStoryEval || activeStoryEval.allDone) return null;
    return (activeStoryEval.objectives.find((o) => !o.isLockedSequential && o.isRevealed !== false && !o.done) || activeStoryEval.objectives.find((o) => !o.done) || null);
  }, [activeStoryEval]);
  const isRoadTapObjectiveActive = Boolean(activeStoryObjective && (activeStoryObjective.objectiveType === "tap_vehicle" || String(activeStoryObjective.id || "").endsWith("_seq_road_tap")));
  const activeGlowTag = activeStoryObjective?.glowTag || (isRoadTapObjectiveActive ? getChapterMissionTurfSpec(activeStoryChapter?.number || 1)?.targetKind : null) || null;
  const missionTurfSpec = useMemo(() => getChapterMissionTurfSpec(activeStoryChapter?.number || 1), [activeStoryChapter?.number]);
  const missionAssetPosRef = useRef({x: missionTurfSpec?.center?.[0] ?? 28, z: missionTurfSpec?.center?.[1] ?? 18,});
  useEffect(() => {if (missionTurfSpec?.center) {missionAssetPosRef.current.x = missionTurfSpec.center[0]; missionAssetPosRef.current.z = missionTurfSpec.center[1];}}, [missionTurfSpec]);
  const handleTapStoryMissionAsset = useCallback(() => {useGame.getState().recordStory3DTap?.("mission_turf_target");}, []);
  const firstUnlockedTurf = useMemo(() => {
    const firstId = unlockedZoneIds[0] || "zone_21";
    return (HOOD_TERRITORIES_3D.find((h) => h.id === firstId) || HOOD_TERRITORIES_3D.find((h) => h.id === "zone_21") || HOOD_TERRITORIES_3D[0] || null);
  }, [unlockedZoneIds]);
  const firstUnlockedTurfCenter = useMemo(() => ({x: firstUnlockedTurf ? firstUnlockedTurf.center[0] : 1, z: firstUnlockedTurf ? firstUnlockedTurf.center[1] : -6,}), [firstUnlockedTurf]);
  const fogRevealPoints = useMemo(() => {
    const pts = [];
    for (const l of lots.land) {if (l.state === "built" || l.state === "building" || l.state === "empty") pts.push([l.x, l.z, 10.5]);}
    for (const f of lots.fronts) {if (f.state === "built" || f.state === "empty") pts.push([f.x, f.z, 10.5]);}
    return pts;
  }, [lots]);
  useEffect(() => {
    if (!isAutoCycle || suspended) return;
    // Relaxed 24h cycle: +0.025h every 3s (~48 real minutes per full Ghana day/night cycle)
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const st = useGame.getState();
      const nextHour = (Number(st.mapHour) || 0) + 0.025;
      if (nextHour >= 24) {st.setLunarDay((st.lunarDay + 1) % SYNODIC_MONTH_DAYS); st.advanceCityDay?.(1);}
      st.setMapHour(Number((nextHour % 24).toFixed(2)));
    }, 3000);
    return () => clearInterval(interval);
  }, [isAutoCycle, suspended]);
  useEffect(() => {
    if (!isAutoWeather || suspended) return;
    // Slow, natural Ghana weather progression (~3.5 to 5 minutes per weather front)
    let timerId = null;
    const scheduleNext = () => {
      const waitMs = 210000 + Math.floor(Math.random() * 90000);
      timerId = setTimeout(() => {
        if (typeof document === "undefined" || document.visibilityState !== "hidden") {
          const st = useGame.getState();
          const nextW = getNextGhanaWeather(st.mapWeather, st.mapHour, st.cityDay);
          st.setMapWeather(nextW);
        }
        scheduleNext();
      }, waitMs);
    };
    scheduleNext();
    return () => { if (timerId) clearTimeout(timerId); };
  }, [isAutoWeather, suspended]);
  const activeBusinessMarkers = useMemo(() => {
    const list = [];
    const safeNow = now || Math.floor(Date.now() / 1000);
    for (const l of lots.land) {
      const plotZoneId = TURF_PLOT_ZONE_IDS[l.i] || "zone_21";
      if (l.state === "built" || l.state === "building") {
        const h = l.state === "built" ? Math.min(9.5, 4.1 + (l.lvl || 1) * 0.85) * 1.42 : 3.2;
        const buildDone = l.state === "building" && (l.progress || 0) >= 1;
        const accrued = l.state === "built" && !l.isFront ? accruedPlot(p, l.i, safeNow) : 0;
        const lowCond = l.state === "built" && (l.cond ?? 100) < 35;
        const badgeText = buildDone ? "DONE" : l.state === "building" ? "BUILD" : accrued >= 1 ? "CASH" : lowCond ? "FIX" : null;
        const badgeTone = buildDone || accrued >= 1 ? "emerald" : lowCond ? "rose" : "amber";
        const isReady = Boolean(buildDone || accrued >= 1 || lowCond);
        if (l.isFront) {
          list.push({
            key: `land_${l.i}`,
            kind: "land",
            category: "plots",
            id: l.i,
            x: l.x,
            y: h + 0.9 + getCityHillElevation(l.x, l.z),
            z: l.z,
            zoneId: plotZoneId,
            tier: l.tier || null,
            name: l.frontName || l.label || `Plot ${l.i + 1}`,
            subtitle: buildDone ? "Construction Finished" : l.state === "building" ? "Under Construction" : "Laundering Front Active",
            isReady,
            badgeText,
            badgeTone,
            Icon: FRONT_ICONS[l.frontID] || Building2,
            accentText: "text-teal-300",
            ringBorder: "border-teal-400/80",
            tipColor: "border-t-teal-400",
          });
        } else {
          list.push({
            key: `land_${l.i}`,
            kind: "land",
            category: "plots",
            id: l.i,
            x: l.x,
            y: h + 0.9 + getCityHillElevation(l.x, l.z),
            z: l.z,
            zoneId: plotZoneId,
            tier: l.tier || null,
            name: l.hustle || l.label || `Plot ${l.i + 1}`,
            subtitle: buildDone
              ? "Construction Finished"
              : l.state === "building" ? "Under Construction" : accrued >= 1 ? "Dirty Cash Ready to Collect" : lowCond ? `${Math.round(l.cond ?? 100)}% Condition · Repair` : `Plot #${l.i + 1} · LV ${l.lvl || 1}`,
            isReady,
            badgeText,
            badgeTone,
            Icon: HUSTLE_ICONS[l.hustleID] || Store,
            accentText: "text-amber-300",
            ringBorder: "border-amber-400/80",
            tipColor: "border-t-amber-400",
          });
        }
      } else if (l.state === "empty") {
        list.push({
          key: `land_${l.i}`,
          kind: "land",
          category: "plots",
          id: l.i,
          x: l.x,
          y: 2.3 + getCityHillElevation(l.x, l.z),
          z: l.z,
          zoneId: plotZoneId,
          name: `Plot ${l.i + 1}`,
          subtitle: "Vacant Plot · Ready to Build",
          isReady: true,
          badgeText: "OPEN",
          badgeTone: "amber",
          Icon: Plus,
          accentText: "text-amber-200",
          ringBorder: "border-amber-400/60",
          tipColor: "border-t-amber-400/80",
        });
      } else {
        list.push({
          key: `land_${l.i}`,
          kind: "land",
          category: "plots",
          id: l.i,
          x: l.x,
          y: 2.3 + getCityHillElevation(l.x, l.z),
          z: l.z,
          zoneId: plotZoneId,
          name: `Plot ${l.i + 1}`,
          subtitle: "Locked Plot",
          isReady: false,
          badgeText: "LOCK",
          badgeTone: "zinc",
          Icon: Lock,
          accentText: "text-amber-100",
          ringBorder: "border-amber-300/60",
          tipColor: "border-t-amber-300/80",
        });
      }
    }
    for (const f of lots.fronts) {
      if (f.state === "built") {
        const h = Math.min(9.5, 4.1 + (f.lvl || 1) * 0.85) * 1.42;
        list.push({
          key: `front_${f.i}`,
          kind: "front",
          category: "plots",
          id: f.i,
          x: f.x,
          y: h + 0.9 + getCityHillElevation(f.x, f.z),
          z: f.z,
          tier: f.tier || FRONT_MAP[f.frontID]?.tier || null,
          name: f.label || `Front ${f.i + 1}`,
          subtitle: `Front · LV ${f.lvl || 1}`,
          isReady: false,
          Icon: FRONT_ICONS[f.frontID] || Building2,
          accentText: "text-teal-300",
          ringBorder: "border-teal-400/80",
          tipColor: "border-t-teal-400",
        });
      }
    }
    const activeDon = p?.area_don || null;
    const donLoc = resolveAreaDonLocation(activeDon);
    const donLabel = activeDon?.name ? `DON: ${activeDon.name.split(" ")[0]}` : "Area Don";
    const S = NEW_CORE_FACILITY_SITES;
    const coreFacilities = [
      { id: "robbery",     name: S.robbery.name,     subtitle: "Contracts & Street Robberies", x: S.robbery.x,     z: S.robbery.z,     y: S.robbery.y,     Icon: Swords,       accentText: "text-red-400",     ringBorder: "border-red-500/80",     tipColor: "border-t-red-500" },
      { id: "streaming",   name: S.streaming.name,   subtitle: "Live Broadcast Network",       x: S.streaming.x,   z: S.streaming.z,   y: S.streaming.y,   Icon: Tv,           accentText: "text-purple-300",  ringBorder: "border-purple-400/80",  tipColor: "border-t-purple-400" },
      { id: "farm",        name: S.farm.name,        subtitle: "Herbal Plots & Harvest",       x: S.farm.x,        z: S.farm.z,        y: S.farm.y,        Icon: Sprout,       accentText: "text-kgreen",      ringBorder: "border-kgreen/80",      tipColor: "border-t-kgreen" },
      { id: "luxury",      name: S.luxury.name,      sheetTitle: S.luxury.sheetTitle, subtitle: S.luxury.subtitle || "Fleet & Estates", x: S.luxury.x, z: S.luxury.z, y: S.luxury.y, Icon: Plane, accentText: "text-sky-300", ringBorder: "border-sky-400/80", tipColor: "border-t-sky-400" },
      { id: "mining",      name: S.mining.name,      subtitle: "Gold Shafts & Bullion",        x: S.mining.x,      z: S.mining.z,      y: S.mining.y,      Icon: Pickaxe,      accentText: "text-amber-400",   ringBorder: "border-amber-400/80",   tipColor: "border-t-amber-400" },
      { id: "methlab",     name: S.methlab.name,     subtitle: "Chemical Synthesis Lab",       x: S.methlab.x,     z: S.methlab.z,     y: S.methlab.y,     Icon: FlaskConical, accentText: "text-sky-400",     ringBorder: "border-sky-400/80",     tipColor: "border-t-sky-400" },
      { id: "cyberfraud",  name: S.cyberfraud.name,  subtitle: "Digital Wire & Server Ops",    x: S.cyberfraud.x,  z: S.cyberfraud.z,  y: S.cyberfraud.y,  Icon: Laptop,       accentText: "text-cyan-300",    ringBorder: "border-cyan-400/80",    tipColor: "border-t-cyan-400" },
      { id: "workshop",    name: S.workshop.name,    subtitle: "Weapons & Gear Crafting",      x: S.workshop.x,    z: S.workshop.z,    y: S.workshop.y,    Icon: Hammer,       accentText: "text-gold",        ringBorder: "border-gold/80",        tipColor: "border-t-gold" },
      { id: "heat",        name: S.police.name,      subtitle: "Wanted Stars & Bribes",        x: S.police.x,      z: S.police.z,      y: S.police.y,      Icon: Siren,        accentText: "text-rose-400",    ringBorder: "border-rose-400/80",    tipColor: "border-t-rose-400" },
      { id: "church",      name: S.church.name,      subtitle: "Revivals & Offerings",         x: S.church.x,      z: S.church.z,      y: S.church.y,      Icon: Church,       accentText: "text-sky-300",     ringBorder: "border-sky-400/80",     tipColor: "border-t-sky-400" },
      { id: "xstudio",     name: S.xstudio.name,     subtitle: "Velvet Midnight Productions",   x: S.xstudio.x,     z: S.xstudio.z,     y: S.xstudio.y,     Icon: Film,         accentText: "text-rose-400",    ringBorder: "border-rose-500/85",    tipColor: "border-t-rose-500" },
      { id: "mansion",     name: S.mansion.name,     subtitle: "Compound HQ · Syndicate Facilities", x: S.mansion.x, z: S.mansion.z,     y: S.mansion.y,     Icon: Building,     accentText: "text-gold",        ringBorder: "border-gold/80",        tipColor: "border-t-gold" },
      { id: "market",      name: S.market.name,      subtitle: "Crew Trading & Black Market",  x: S.market.x,      z: S.market.z,      y: S.market.y,      Icon: Store,        accentText: "text-teal-300",    ringBorder: "border-teal-400/80",    tipColor: "border-t-teal-400" },
      { id: "medical",     name: S.clinic.name,      subtitle: "Trauma & Crew Recovery",       x: S.clinic.x,      z: S.clinic.z,      y: S.clinic.y,      Icon: HeartPulse,   accentText: "text-blood",       ringBorder: "border-blood/80",       tipColor: "border-t-blood" },
      { id: "statement",   name: S.bank.name,        subtitle: "Cash Ledger & Transfers",      x: S.bank.x,        z: S.bank.z,        y: S.bank.y,        Icon: Landmark,     accentText: "text-emerald-400", ringBorder: "border-emerald-400/80", tipColor: "border-t-emerald-400" },
      { id: "betting",     name: S.betting.name,     subtitle: "High-Stakes Street Betting",   x: S.betting.x,     z: S.betting.z,     y: S.betting.y,     Icon: Dices,        accentText: "text-amber-300",   ringBorder: "border-amber-400/80",   tipColor: "border-t-amber-400" },
      { id: "shop",        name: S.shop.name,        subtitle: "Rare Syndicate Gear",          x: S.shop.x,        z: S.shop.z,        y: S.shop.y,        Icon: ShoppingBag,  accentText: "text-amber-300",   ringBorder: "border-amber-400/80",   tipColor: "border-t-amber-400" },
      { id: "musicstudio", name: S.musicstudio.name, subtitle: "Label, Artists & Royalties",   x: S.musicstudio.x, z: S.musicstudio.z, y: S.musicstudio.y, Icon: Music,        accentText: "text-amber-300",   ringBorder: "border-amber-400/80",   tipColor: "border-t-amber-400" },
      { id: "commodities", name: S.commodities.name, subtitle: "Bullion & Contraband Prices",  x: S.commodities.x, z: S.commodities.z, y: S.commodities.y, Icon: TrendingUp,   accentText: "text-emerald-300", ringBorder: "border-emerald-400/80", tipColor: "border-t-emerald-400" },
      ...EXTRA_FACILITY_SITES.map((ef) => {
        const meta = EXTRA_FACILITY_META[ef.visualKind] || EXTRA_FACILITY_META.church;
        return {
          siteKey: ef.siteKey,
          id: ef.panelId,
          name: ef.name,
          sheetTitle: ef.sheetTitle,
          subtitle: ef.subtitle,
          x: ef.x,
          z: ef.z,
          y: ef.y,
          Icon: meta.Icon,
          accentText: meta.accentText,
          ringBorder: meta.ringBorder,
          tipColor: meta.tipColor,
        };
      }),
      { id: "areadon", name: donLabel, subtitle: donLoc.district, x: donLoc.x, z: donLoc.z, y: (donLoc.roofY || 5.2) + 2.2, Icon: Skull, accentText: "text-red-400", ringBorder: "border-red-500", tipColor: "border-t-red-500" },
    ];
    for (const cf of coreFacilities) {
      const turf = getEmpireTurfAt(cf.x, cf.z);
      const zoneId = turf?.id || "zone_21";
      const plotNumber = getZonePlotIndex(zoneId) + 1;
      const fogLocked = !isZoneUnlocked(zoneId);
      let isReady = false;
      let badgeText = null;
      let badgeTone = null;
      if (!fogLocked) {
        if (cf.id === "heat" && computedWantedStars > 0) {
          isReady = true;
          badgeText = `${computedWantedStars}★`;
          badgeTone = "rose";
        } else if (cf.id === "medical" && Number(d?.badges?.medical?.total || 0) > 0) {
          isReady = true;
          badgeText = `${d.badges.medical.total}`;
          badgeTone = "rose";
        } else if (cf.id === "workshop" && Number(d?.badges?.workshop || 0) > 0) {
          isReady = true;
          badgeText = "RDY";
          badgeTone = "emerald";
        } else if (cf.id === "farm") {
          const siteFarm = cf.siteKey && cf.siteKey !== "farm" ? p?.facility_sites?.farm?.[cf.siteKey] : p?.farm;
          const readyFarm = (siteFarm?.plots || []).some((pl) => pl?.strain && pl.end > 0 && now >= Number(pl.end));
          if (readyFarm) {
            isReady = true;
            badgeText = "RDY";
            badgeTone = "emerald";
          }
        } else if (cf.id === "methlab") {
          const siteLab = cf.siteKey && cf.siteKey !== "methlab" ? p?.facility_sites?.methlab?.[cf.siteKey] : p?.methlab;
          const readyLab = (siteLab?.benches || []).some((b) => b?.productId && b.start > 0 && now >= Number(b.end));
          if (readyLab) {
            isReady = true;
            badgeText = "RDY";
            badgeTone = "emerald";
          }
        } else if (cf.id === "mining") {
          const siteMine = cf.siteKey && cf.siteKey !== "mining" ? p?.facility_sites?.mining?.[cf.siteKey] : p?.mining;
          const readyMine = (siteMine?.rigs || []).some((r) => r?.mineralId && r.start > 0 && now >= Number(r.end));
          if (readyMine) {
            isReady = true;
            badgeText = "RDY";
            badgeTone = "emerald";
          }
        } else if (cf.id === "musicstudio") {
          const siteStudio = cf.siteKey && cf.siteKey !== "musicstudio" ? p?.facility_sites?.music_studio?.[cf.siteKey] : p?.music_studio;
          const readyStudio = (siteStudio?.booths || []).some((b) => b?.trackId && b.end > 0 && now >= Number(b.end));
          if (readyStudio) {
            isReady = true;
            badgeText = "RDY";
            badgeTone = "emerald";
          }
        } else if (cf.id === "mansion" && Number(d?.badges?.mansion || 0) > 0) {
          isReady = true;
          badgeText = "UPG";
          badgeTone = "amber";
        } else if (cf.id === "areadon") {
          isReady = true;
          badgeText = "DON";
          badgeTone = "rose";
        }
      }
      const corePersona = cf.id === "areadon" ? getAreaDonPersona(p?.area_don) : null;
      list.push({
        key: `core_${cf.siteKey || cf.id}`,
        kind: "core_op",
        category: cf.id === "areadon" ? "rivals" : "ops",
        id: cf.id,
        siteKey: cf.siteKey || cf.id,
        persona: corePersona,
        x: cf.x,
        y: (cf.y || 4.8) + getCityHillElevation(cf.x, cf.z),
        z: cf.z,
        zoneId,
        plotNumber,
        turfName: turf?.name || `Plot #${plotNumber}`,
        fogLocked,
        isReady,
        badgeText,
        badgeTone,
        name: cf.id === "areadon" && p?.area_don?.name ? p.area_don.name : cf.name,
        sheetTitle: cf.sheetTitle,
        subtitle: cf.subtitle || turf?.name || `Plot #${plotNumber}`,
        Icon: fogLocked ? Lock : cf.Icon,
        accentText: fogLocked ? "text-zinc-400" : cf.accentText,
        ringBorder: fogLocked ? "border-zinc-500/60" : cf.ringBorder,
        tipColor: fogLocked ? "border-t-zinc-500" : cf.tipColor,
      });
    }
    const gfState = p?.girlfriend || { active_id: null, companions: {} };
    const gfActiveId = gfState.active_id || null;
    const gfCompanions = gfState.companions || {};
    for (const cs of CONFIDANTE_MAP_SITES) {
      const turf = getEmpireTurfAt(cs.x, cs.z);
      const zoneId = cs.turfId || turf?.id || "zone_21";
      const plotNumber = getZonePlotIndex(zoneId) + 1;
      const fogLocked = !isZoneUnlocked(zoneId);
      const comp = gfCompanions[cs.girlfriendId] || { status: "courting", impress_score: 0, happiness: 50 };
      const isDating = comp.status === "dating";
      const isActive = gfActiveId === cs.girlfriendId;
      const impress = Number(comp.impress_score || 0);
      const happiness = Number(comp.happiness ?? 50);
      let isReady = false;
      let badgeText = "DATE";
      let badgeTone = "rose";
      if (!fogLocked) {
        if (isActive) {
          isReady = true;
          badgeText = "ACTIVE";
          badgeTone = "amber";
        } else if (isDating) {
          badgeText = `${happiness}`;
          badgeTone = happiness >= 70 ? "emerald" : "rose";
          isReady = happiness < 70;
        } else if (impress >= 100) {
          isReady = true;
          badgeText = "ASK!";
          badgeTone = "emerald";
        } else if (impress > 0) {badgeText = `${impress}`; badgeTone = "rose";}
      } else {badgeText = null; badgeTone = null;}
      const gfPersona = getGirlfriendPersona(cs.girlfriendId);
      list.push({
        key: `core_${cs.siteKey}`,
        kind: "core_op",
        category: "dating",
        id: "girlfriend",
        siteKey: cs.siteKey,
        focusGirlfriendId: cs.girlfriendId,
        persona: gfPersona,
        x: cs.x,
        y: (cs.y || 7.4) + getCityHillElevation(cs.x, cs.z),
        z: cs.z,
        zoneId,
        plotNumber,
        turfName: turf?.name || cs.districtLabel || `Plot #${plotNumber}`,
        fogLocked,
        isReady,
        badgeText,
        badgeTone,
        name: cs.ladyName,
        sheetTitle: cs.sheetTitle || `${cs.ladyName} · ${cs.venueName}`,
        subtitle: cs.subtitle || `${cs.venueName} · ${cs.ladyTitle}`,
        Icon: fogLocked ? Lock : Heart,
        accentText: fogLocked ? "text-zinc-400" : "text-pink-300",
        ringBorder: fogLocked ? "border-zinc-500/60" : "border-pink-400/85",
        tipColor: fogLocked ? "border-t-zinc-500" : "border-t-pink-400",
      });
    }
    const ownedBigManPerks = p?.big_man_perks || [];
    const playerCleanCash = Number(p?.clean || 0);
    for (const bm of BIG_MAN_MAP_SITES) {
      const turf = getEmpireTurfAt(bm.x, bm.z);
      const zoneId = bm.turfId || turf?.id || "zone_21";
      const plotNumber = getZonePlotIndex(zoneId) + 1;
      const fogLocked = !isZoneUnlocked(zoneId);
      const perkDef = BIG_MAN_PERKS.find((x) => x.id === bm.perkId);
      const isOwned = ownedBigManPerks.includes(bm.perkId);
      const canEnlist = !isOwned && perkDef && playerCleanCash >= Number(perkDef.flatCost || 0);
      let isReady = false;
      let badgeText = "VIP";
      let badgeTone = "emerald";
      if (!fogLocked) {
        if (isOwned) {badgeText = "ACTIVE"; badgeTone = "amber";} else if (canEnlist) {
          isReady = true;
          badgeText = "ENLIST";
          badgeTone = "emerald";
        }
      } else {badgeText = null; badgeTone = null;}
      const bmPersona = getBigManPersona(bm.perkId);
      list.push({
        key: `core_${bm.siteKey}`,
        kind: "core_op",
        category: "bigmen",
        id: "bigman",
        siteKey: bm.siteKey,
        focusBigManId: bm.perkId,
        persona: bmPersona,
        x: bm.x,
        y: (bm.y || 7.8) + getCityHillElevation(bm.x, bm.z),
        z: bm.z,
        zoneId,
        plotNumber,
        turfName: turf?.name || bm.districtLabel || `Plot #${plotNumber}`,
        fogLocked,
        isReady,
        badgeText,
        badgeTone,
        name: bmPersona ? bmPersona.name.split(" ").slice(0, 2).join(" ") : bm.shortLabel,
        sheetTitle: bmPersona ? `${bmPersona.name} · ${bm.perkName}` : (bm.sheetTitle || `${bm.perkName} · ${bm.venueName}`),
        subtitle: bm.subtitle || `${bm.venueName} · ${bm.brokerTitle}`,
        Icon: fogLocked ? Lock : Handshake,
        accentText: fogLocked ? "text-zinc-400" : "text-emerald-300",
        ringBorder: fogLocked ? "border-zinc-500/60" : "border-emerald-400/85",
        tipColor: fogLocked ? "border-t-zinc-500" : "border-t-emerald-400",
      });
    }
    for (const aptSite of APARTMENT_MAP_SITES) {
      const apt = APARTMENT_MAP[aptSite.apartmentId];
      if (!apt) continue;
      const turf = EMPIRE_TURF_BY_ID[aptSite.turfId] || getEmpireTurfAt(aptSite.x, aptSite.z);
      const zoneId = aptSite.turfId || turf?.id || "zone_21";
      const fogLocked = !isZoneUnlocked(zoneId);
      const owned = Boolean(p?.apartments?.[apt.id]?.owned);
      const cond = Number(p?.apartment_condition?.[apt.id] ?? 100);
      const needsMaint = owned && cond < 50;
      const critical = owned && cond < 25;
      const funds = Number(apt.currency === "clean" ? p?.clean || 0 : p?.dirty || 0);
      const canBuy = !fogLocked && !owned && funds >= apt.cost;
      const badgeText = fogLocked
        ? `T${apt.tier}`
        : critical
        ? "DOWN!"
        : needsMaint
        ? "REPAIR!"
        : owned
        ? `+${apt.crewBonus}`
        : canBuy
        ? `BUY +${apt.crewBonus}`
        : `+${apt.crewBonus}`;
      const badgeTone = fogLocked
        ? "zinc"
        : critical || needsMaint
        ? "rose"
        : owned
        ? "emerald"
        : canBuy
        ? "amber"
        : "sky";
      list.push({
        key: aptSite.siteKey,
        kind: "core_op",
        category: "plots",
        id: "apartments",
        siteKey: aptSite.siteKey,
        focusApartmentId: apt.id,
        x: aptSite.x,
        y: (aptSite.y || 8.0) + getCityHillElevation(aptSite.x, aptSite.z),
        z: aptSite.z,
        zoneId,
        turfName: turf?.name || apt.turfLabel,
        fogLocked,
        isReady: canBuy || needsMaint,
        badgeText,
        badgeTone,
        name: apt.name,
        sheetTitle: apt.name,
        subtitle: owned
          ? `${Math.round(cond)}% · +${critical ? 0 : apt.crewBonus}`
          : `T${apt.tier} · +${apt.crewBonus}`,
        Icon: fogLocked ? Lock : Building,
        accentText: fogLocked ? "text-zinc-400" : critical || needsMaint ? "text-rose-300" : owned ? "text-emerald-300" : "text-sky-300",
        ringBorder: fogLocked ? "border-zinc-500/60" : critical || needsMaint ? "border-rose-400/90" : owned ? "border-emerald-400/85" : "border-sky-400/85",
        tipColor: fogLocked ? "border-t-zinc-500" : critical || needsMaint ? "border-t-rose-400" : owned ? "border-t-emerald-400" : "border-t-sky-400",
      });
    }
    for (const st of RIVAL_SYNDICATE_TURFS) {
      const stronghold = RIVAL_STRONGHOLD_SITES[st.zoneId];
      const sx = stronghold ? stronghold.x : st.x;
      const sz = stronghold ? stronghold.z : st.z;
      const roofY = stronghold ? stronghold.roofY + 1.4 : 6.4;
      const syncedBoss = mapExtraMods?.rivalMod ? mapExtraMods.rivalMod.getSyncedRivalGenerals(p, st.rival.id)[0] : null;
      const fallbackPersona = getRivalLeaderPersona(st.rival.id);
      const leaderPersona = syncedBoss ? {...(fallbackPersona || {}), name: syncedBoss.name, look: syncedBoss.look, gender: syncedBoss.gender,} : fallbackPersona;
      list.push({
        key: `syndicate_${st.rival.id}`,
        kind: "syndicate",
        category: "rivals",
        id: st.rival.id,
        persona: leaderPersona,
        zoneId: st.zoneId,
        x: sx,
        y: roofY + getCityHillElevation(sx, sz),
        z: sz,
        name: syncedBoss?.name || st.rival.boss || st.rival.name,
        subtitle: `${st.rival.name}${syncedBoss ? ` · PWR ${syncedBoss.stats.power}` : ""} · ${st.zoneName || "Rival Stronghold"}`,
        isReady: false,
        Icon: Flag,
        accentText: "text-rose-300",
        ringBorder: "border-rose-500/85",
        tipColor: "border-t-rose-500",
      });
    }
    if (mapExtraMods?.eliteMod && mapExtraMods?.archMod) {
      const { getCurrentDailyContractKey, loadDailyBountyClaims, getDailyEliteBosses, getEliteContractZoneMap } = mapExtraMods.eliteMod;
      const { getActiveEliteBountyBoss } = mapExtraMods.archMod;
      const eliteNowSec = Math.floor(now || Date.now() / 1000);
      const currentDayKey = getCurrentDailyContractKey(eliteNowSec);
      const completedClaims = loadDailyBountyClaims(p?.user_id, currentDayKey);
      const dailyBosses = getDailyEliteBosses(eliteNowSec).map((b) => getActiveEliteBountyBoss(p, b));
      const eliteZoneMap = getEliteContractZoneMap(dailyBosses, currentDayKey);
      const usedTurfCounts = new Map();
      dailyBosses.forEach((boss) => {
        if (!boss || completedClaims[boss.id]) return;
        const h = Math.abs(hashCode(`${boss.id}_${currentDayKey}`));
        const assignedZoneId = eliteZoneMap[boss.id];
        const turf = HOOD_TERRITORIES_3D.find((t) => t.id === assignedZoneId) || HOOD_TERRITORIES_3D[h % HOOD_TERRITORIES_3D.length] || HOOD_TERRITORIES_3D[0];
        if (!turf || !isZoneUnlocked(turf.id)) return;
        const stackIdx = usedTurfCounts.get(turf.id) || 0;
        usedTurfCounts.set(turf.id, stackIdx + 1);
        const angle = stackIdx * 1.9 + (h % 7) * 0.45;
        const offsetR = stackIdx > 0 ? 5.5 + stackIdx * 2.2 : 0;
        const candX = turf.center[0] + Math.cos(angle) * offsetR;
        const candZ = turf.center[1] + Math.sin(angle) * offsetR;
        const offsetInBounds = offsetR === 0 || isPointInDistrictIsland(candX, candZ, activeDistrict, 2.5);
        const ex = offsetInBounds ? candX : turf.center[0];
        const ez = offsetInBounds ? candZ : turf.center[1];
        const ey = getCityHillElevation(ex, ez) + 5.2;
        const plotNumber = getZonePlotIndex(turf.id) + 1;
        list.push({
          key: `elite_bounty_${boss.id}`,
          kind: "core_op",
          category: "elite_bounties",
          id: "elite_bounties",
          siteKey: `elite_bounty_${boss.id}`,
          focusBossId: boss.id,
          title: `Elite Hit: ${boss.name}`,
          sheetTitle: `${boss.name.toUpperCase()} · ${boss.tierLabel.toUpperCase()}`,
          subtitle: `${boss.tierLabel} · ${boss.faction} (${turf.name})`,
          zoneId: turf.id,
          fogLocked: false,
          plotNumber,
          turfName: turf.name,
          x: ex,
          y: ey,
          z: ez,
          name: boss.name,
          persona: {name: boss.name, gender: boss.gender, look: boss.look,},
          isReady: true,
          Icon: Crown,
          accentText: "text-amber-300",
          ringBorder: "border-amber-400/85",
          tipColor: "border-t-amber-400",
        });
      });
    }
    return list.filter((item) => {
      if (!isPointInDistrictIsland(item.x, item.z, activeDistrict, 2.5)) return false;
      const turf = getEmpireTurfAt(item.x, item.z);
      const zoneId = item.zoneId || turf?.id || "zone_21";
      return isZoneUnlocked(zoneId);
    });
  }, [mapExtraMods, lots, activeDistrict, p, d, Math.floor((now || 0) / 10), computedWantedStars, possibleHeistCount, isZoneUnlocked, eliteClaimsVersion]);
  const turfPinsCountByZone = useMemo(() => {
    const counts = {};
    for (const item of activeBusinessMarkers) {const zId = item.zoneId || getEmpireTurfAt(item.x, item.z)?.id || null; if (zId) counts[zId] = (counts[zId] || 0) + 1;}
    for (const hm of activeHeistMarkers) {const zId = hm.zoneId || getEmpireTurfAt(hm.x, hm.z)?.id || null; if (zId) counts[zId] = (counts[zId] || 0) + 1;}
    return counts;
  }, [activeBusinessMarkers, activeHeistMarkers]);
  const visibleBusinessMarkers = useMemo(() => {
    let base = activeBusinessMarkers;
    if (turfPinsFilterId) {base = base.filter((item) => {const zId = item.zoneId || getEmpireTurfAt(item.x, item.z)?.id || null; return zId === turfPinsFilterId;});}
    if (pinFilter === "all") return base;
    return base.filter((item) => {
      if (focusedPinKey === item.key) return true;
      if (selected && selected.kind === item.kind && selected.id === item.id && (item.kind !== "core_op" || (selected.siteKey || selected.id) === (item.siteKey || item.id))) return true;
      if (pinFilter === "ready") return Boolean(item.isReady);
      if (pinFilter === "plots") return item.category === "plots";
      if (pinFilter === "ops") return item.category === "ops";
      if (pinFilter === "bigmen") return item.category === "bigmen";
      if (pinFilter === "dating") return item.category === "dating";
      if (pinFilter === "rivals") return item.category === "rivals" || item.category === "elite_bounties";
      if (pinFilter === "heists") return false;
      return true;
    });
  }, [activeBusinessMarkers, pinFilter, focusedPinKey, selected, turfPinsFilterId]);
  const visibleHeistMarkers = useMemo(() => {
    let base = activeHeistMarkers;
    if (turfPinsFilterId) {base = base.filter((m) => {const zId = m.zoneId || getEmpireTurfAt(m.x, m.z)?.id || null; return zId === turfPinsFilterId;});}
    if (pinFilter === "plots" || pinFilter === "ops" || pinFilter === "bigmen" || pinFilter === "dating" || pinFilter === "rivals") {return selectedHeistId ? base.filter((m) => m.heist.id === selectedHeistId) : [];}
    if (pinFilter === "ready") {return base.filter((m) => m.status === "ready" || m.status === "available" || m.status === "running" || m.isStoryTarget || m.heist.id === selectedHeistId);}
    return base;
  }, [activeHeistMarkers, pinFilter, selectedHeistId, turfPinsFilterId]);
  const pinDirectoryItems = useMemo(() => {
    const items = activeBusinessMarkers.map((item) => ({
      dirKey: item.key,
      type: "business",
      category: item.category,
      zoneId: item.zoneId || getEmpireTurfAt(item.x, item.z)?.id || null,
      name: item.name,
      subtitle: item.subtitle || item.turfName || "Obuasi Turf",
      x: item.x,
      z: item.z,
      isReady: Boolean(item.isReady),
      badgeText: item.badgeText || null,
      badgeTone: item.badgeTone || null,
      Icon: item.Icon,
      accentText: item.accentText,
      persona: item.persona || null,
      raw: item,
    }));
    for (const hm of activeHeistMarkers) {
      const tm = getHeistTierMeta(hm.heist.tier);
      const isActionable = hm.status === "ready" || hm.status === "available" || hm.status === "running" || hm.isStoryTarget;
      items.push({
        dirKey: `heist_${hm.key}`,
        type: "heist",
        category: "heists",
        zoneId: hm.zoneId || getEmpireTurfAt(hm.x, hm.z)?.id || null,
        name: hm.heist.name,
        subtitle: `${hm.location.buildingName} · ${tm.short}`,
        x: hm.x,
        z: hm.z,
        isReady: isActionable,
        badgeText: hm.status === "ready" ? "CLAIM" : hm.status === "running" ? "LIVE" : hm.isStoryTarget ? "STORY" : hm.status === "available" ? "GO" : "CD",
        badgeTone: hm.status === "ready" ? "emerald" : hm.status === "running" ? "sky" : isActionable ? "amber" : "zinc",
        Icon: Crosshair,
        accentText: "text-orange-300",
        raw: hm,
      });
    }
    const priOf = (entry) => (entry.isReady ? 0 : entry.type === "heist" ? 1 : entry.category === "bigmen" ? 2 : entry.category === "dating" ? 3 : entry.category === "plots" ? 4 : entry.category === "ops" ? 5 : 6);
    items.sort((a, b) => {
      const pa = priOf(a);
      const pb = priOf(b);
      if (pa !== pb) return pa - pb;
      return String(a.name).localeCompare(String(b.name));
    });
    return items;
  }, [activeBusinessMarkers, activeHeistMarkers]);
  const readyPins = useMemo(() => pinDirectoryItems.filter((it) => it.isReady), [pinDirectoryItems]);
  const filteredDirectoryPins = useMemo(() => {
    const q = pinSearch.trim().toLowerCase();
    return pinDirectoryItems.filter((entry) => {
      if (turfPinsFilterId && entry.zoneId !== turfPinsFilterId) return false;
      if (pinFilter === "ready" && !entry.isReady) return false;
      if (pinFilter === "plots" && entry.category !== "plots") return false;
      if (pinFilter === "ops" && entry.category !== "ops") return false;
      if (pinFilter === "bigmen" && entry.category !== "bigmen") return false;
      if (pinFilter === "dating" && entry.category !== "dating") return false;
      if (pinFilter === "rivals" && entry.category !== "rivals") return false;
      if (pinFilter === "heists" && entry.category !== "heists") return false;
      if (!q) return true;
      return (String(entry.name || "").toLowerCase().includes(q) || String(entry.subtitle || "").toLowerCase().includes(q) || String(entry.badgeText || "").toLowerCase().includes(q));
    });
  }, [pinDirectoryItems, pinFilter, pinSearch, turfPinsFilterId]);
  const zoomableBuildingZones = useMemo(() => {
    const zones = [];
    const empMine = EMPIRE_BUILDINGS["mega:mine"];
    const empMakola = EMPIRE_BUILDINGS["mega:makolaGrandMarket"];
    const empKejetia = EMPIRE_BUILDINGS["mega:kejetiaLorryStation"];
    const empAirport = EMPIRE_BUILDINGS["mega:airport"];
    const empHarbour = EMPIRE_BUILDINGS["mega:harbour"];
    const empTrain = EMPIRE_BUILDINGS["mega:trainStation"];
    const empSectech = EMPIRE_BUILDINGS["mega:koforiduaSecTech"];
    const empUniv = EMPIRE_BUILDINGS["outer:ext_univ_west"];
    const empRacing = EMPIRE_BUILDINGS["mega:racing"];
    const empGolf = EMPIRE_BUILDINGS["mega:golf"];
    const empConcert = EMPIRE_BUILDINGS["mega:concert"];
    const megaDefs = [
      empMine && {
        id: "mega_mine",
        name: "Apex Gold Mine",
        subtitle: "Open-Pit Quarry & Processing Plant",
        zoneBadge: "LANDMARK",
        x: empMine.x,
        z: empMine.z,
        halfW: 16.5,
        halfD: 15.0,
        zoomDistThreshold: 64,
        focusDist: 36,
        ringRadius: 8.5,
        accentColor: "#f59e0b",
        statusText: "Historic Ashanti Gold Belt Quarry",
        statusTone: "amber",
        about: "Carved deep into Ghana's legendary Ashanti gold belt, this open-pit quarry and subterranean shafts anchor one of Africa's richest gold mining districts.",
        facts: [
          "Commercial gold mining in the Ashanti gold belt dates back to 1897, making it one of the longest-operating gold fields in the world.",
          "Deep underground workings descend more than 1.5 kilometers beneath the red-earth ridge.",
          "High-grade quartz reefs run beneath the valley hills, feeding the smelter and refinery.",
        ],
        stats: [],
        functions: [{ id: "lm_mine_ops", label: "Open Gold Mine Ops", desc: "Operate mine shafts and collect gold bullion yields.", badge: "Mine", accent: "gold", actionKind: "open_more", actionTarget: "mining" },],
      },
      empMakola && {
        id: "mega_makola",
        name: "Makola Grand Market",
        subtitle: "Accra Central Commercial Hub",
        zoneBadge: "LANDMARK",
        x: empMakola.x,
        z: empMakola.z,
        halfW: 14.5,
        halfD: 13.5,
        zoomDistThreshold: 60,
        focusDist: 32,
        ringRadius: 7.5,
        accentColor: "#f59e0b",
        statusText: "Historic Downtown Trading Square",
        statusTone: "amber",
        about: "Makola Market is the vibrant commercial heart of central Accra, packed with colorful fabric stalls, spices, electronics, and generations of shrewd wholesale traders.",
        facts: [
          "Constructed in 1924, Makola became the premier wholesale and retail marketplace of Ghana's capital.",
          "Women traders known as 'Makola Queens' have historically guided pricing, credit unions, and wholesale supply across Accra.",
          "Thousands of shoppers pass through its tight alleyways every hour for wax-print textiles, fresh produce, and goldsmith goods.",
        ],
        stats: [],
        functions: [{ id: "lm_makola_trade", label: "Trade & Commodities", desc: "Check live wholesale goods and market prices.", badge: "Market", accent: "gold", actionKind: "open_more", actionTarget: "commodities" },],
      },
      empKejetia && {
        id: "mega_kejetia",
        name: "Kejetia Grand Lorry Station",
        subtitle: "Regional Transport & Market Crossroads",
        zoneBadge: "LANDMARK",
        x: empKejetia.x,
        z: empKejetia.z,
        halfW: 15.0,
        halfD: 13.5,
        zoomDistThreshold: 60,
        focusDist: 32,
        ringRadius: 7.5,
        accentColor: "#38bdf8",
        statusText: "West African Transit & Lorry Hub",
        statusTone: "sky",
        about: "Inspired by Kumasi's iconic Kejetia transport and market complex, this bustling lorry park links trotros, VIP coaches, and cargo haulers across every major region.",
        facts: [
          "Kejetia is famously one of the largest single open-air market and transport hubs in West Africa.",
          "Over 10,000 stalls and hundreds of daily intercity buses converge around its central roundabout.",
          "Trotro 'mates' call out destinations in rapid-fire rhythm, keeping passengers moving from dawn until midnight.",
        ],
        stats: [],
        functions: [{ id: "lm_kej_heists", label: "Plan Street Heists", desc: "Coordinate crew runs along busy transit routes.", badge: "Heists", accent: "gold", actionKind: "open_tab", actionTarget: "heists" },],
      },
      empAirport && {
        id: "mega_airport",
        name: "Kotoka International Airport",
        subtitle: "Ghana's Aviation Gateway",
        zoneBadge: "LANDMARK",
        x: empAirport.x,
        z: empAirport.z,
        halfW: 18.0,
        halfD: 15.0,
        zoomDistThreshold: 68,
        focusDist: 40,
        ringRadius: 9.0,
        accentColor: "#38bdf8",
        statusText: "International Terminal & VIP Runway",
        statusTone: "sky",
        about: "Accra's premier international aviation hub connects Ghana directly to Europe, North America, the Middle East, and major cities across Africa.",
        facts: [
          "Originally built as a military airfield during World War II, it was converted into a civilian airport after 1946.",
          "The airport was renamed in 1969 in honor of Lieutenant General Emmanuel Kwasi Kotoka.",
          "Its modern Terminal 3 handles millions of passengers each year alongside a bustling Airport City business skyline.",
        ],
        stats: [],
        functions: [{ id: "lm_air_lux", label: "Luxury Fleet & Jets", desc: "View exotic vehicles, private jets, and estates.", badge: "VIP", accent: "gold", actionKind: "open_more", actionTarget: "luxury" },],
      },
      empHarbour && {
        id: "mega_harbour",
        name: "Tema Deepwater Harbour",
        subtitle: "Atlantic Container Port & Piers",
        zoneBadge: "LANDMARK",
        x: empHarbour.x,
        z: empHarbour.z,
        halfW: 17.5,
        halfD: 15.0,
        zoomDistThreshold: 66,
        focusDist: 38,
        ringRadius: 8.5,
        accentColor: "#14b8a6",
        statusText: "Ghana's Largest Maritime Gateway",
        statusTone: "teal",
        about: "Located along the Gulf of Guinea, Tema Harbour is Ghana's largest deepwater port, handling the vast majority of the nation's maritime freight and container imports.",
        facts: [
          "Commissioned in 1962 under Ghana's first president, Kwame Nkrumah, Tema was purpose-built as a planned industrial port city.",
          "The harbour sits remarkably close to the Prime Meridian (0° longitude), earning Tema the nickname 'Harbour City on the Meridian'.",
          "Its deepwater berths also serve as a crucial maritime gateway for landlocked neighbors Burkina Faso, Mali, and Niger.",
        ],
        stats: [],
        functions: [{ id: "lm_port_trade", label: "Freight Commodities", desc: "Trade imported goods and bulk cargo lots.", badge: "Port", accent: "teal", actionKind: "open_more", actionTarget: "commodities" },],
      },
      empTrain && {
        id: "mega_train",
        name: "Central Rail Terminal",
        subtitle: "Historic Gold Coast Railway Hub",
        zoneBadge: "LANDMARK",
        x: empTrain.x,
        z: empTrain.z,
        halfW: 14.0,
        halfD: 12.0,
        zoomDistThreshold: 58,
        focusDist: 30,
        ringRadius: 7.0,
        accentColor: "#f59e0b",
        statusText: "Coastal-to-Ashanti Rail Corridor",
        statusTone: "amber",
        about: "A classic steel-truss terminal linking coastal port freight with inland mining towns and timber corridors across southern Ghana.",
        facts: [
          "Ghana's first railway line broke ground at Sekondi in 1898 to haul heavy mining machinery inland.",
          "The classic triangular network linked Accra, Kumasi, and Takoradi for cocoa, manganese, timber, and passenger travel.",
          "Modern standard-gauge upgrades are reviving high-capacity commuter and freight rail between Tema and inland depots.",
        ],
        stats: [],
        functions: [{ id: "lm_rail_heists", label: "Launch Heist Operations", desc: "Plan timed jobs across the rail corridor.", badge: "Heists", accent: "gold", actionKind: "open_tab", actionTarget: "heists" },],
      },
      empSectech && {
        id: "mega_sectech",
        name: "Koforidua SecTech Campus",
        subtitle: "Historic Technical & STEM Institution",
        zoneBadge: "LANDMARK",
        x: empSectech.x,
        z: empSectech.z,
        halfW: 14.0,
        halfD: 12.5,
        zoomDistThreshold: 58,
        focusDist: 30,
        ringRadius: 7.0,
        accentColor: "#a855f7",
        statusText: "Eastern Region Engineering & Science Hub",
        statusTone: "purple",
        about: "Koforidua Secondary Technical School (SECTECH) is one of Ghana's celebrated science and technical campuses, famed for its disciplined workshops and engineering talent.",
        facts: [
          "Founded in 1967, SECTECH earned national acclaim for its technical drawing, metalworks, and applied science programs.",
          "Its alumni — proudly known as 'Mmarima Mma' — have gone on to lead engineering, aviation, and tech sectors across West Africa.",
          "Nestled beneath the scenic mountain ridge, the campus pairs green foothills with bustling engineering blocks.",
        ],
        stats: [],
        functions: [{ id: "lm_st_skills", label: "Boss Perks & Attributes", desc: "Invest skill points into empyr perks.", badge: "Perks", accent: "purple", actionKind: "open_more", actionTarget: "skills" },],
      },
      empUniv && {
        id: "mega_university",
        name: "Legon University Campus",
        subtitle: "Ghana's Premier University Hill",
        zoneBadge: "LANDMARK",
        x: empUniv.x,
        z: empUniv.z,
        halfW: 14.5,
        halfD: 13.0,
        zoomDistThreshold: 60,
        focusDist: 32,
        ringRadius: 7.2,
        accentColor: "#38bdf8",
        statusText: "Red-Roofed Towers & Botanical Hill",
        statusTone: "sky",
        about: "Rising above the valley, this university complex is recognized by its signature red terracotta roofs and white colonnades.",
        facts: [
          "Established in 1948 as the University College of the Gold Coast, it gained full independent university status in 1961.",
          "Its iconic tower overlooks tree-lined avenues, libraries, and lush botanical gardens.",
          "The campus architecture blends tropical ventilation courtyards with classical terracotta-tiled pavilions.",
        ],
        stats: [],
        functions: [{ id: "lm_uni_codex", label: "Empyr Codex", desc: "Browse city lore, chapters, and field guides.", badge: "Codex", accent: "sky", actionKind: "open_more", actionTarget: "encyclopedia" },],
      },
      empRacing && {
        id: "mega_racing",
        name: "Accra Street Racing Circuit",
        subtitle: "Motorsport & Drift Arena",
        zoneBadge: "LANDMARK",
        x: empRacing.x,
        z: empRacing.z,
        halfW: 15.0,
        halfD: 13.5,
        zoomDistThreshold: 60,
        focusDist: 34,
        ringRadius: 7.5,
        accentColor: "#f59e0b",
        statusText: "Floodlit Grandstand & Drift Hairpins",
        statusTone: "amber",
        about: "A floodlit urban motorsport track where car clubs, custom tuners, and high-rollers gather for weekend time trials and late-night drift showcases.",
        facts: [
          "Ghana's motorsport scene has surged in popularity around annual gymkhana and drift festivals in Accra and Takoradi.",
          "Wide sweeping bends and red-and-white rumble kerbs reward nimble suspension tuning over raw top speed.",
          "Spectators pack the grandstands after dusk as cool night breezes sharpen lap times.",
        ],
        stats: [],
        functions: [{ id: "lm_race_bet", label: "Street Betting Lounge", desc: "Place wagers and check live street odds.", badge: "Stakes", accent: "gold", actionKind: "open_more", actionTarget: "betting" },],
      },
      empGolf && {
        id: "mega_golf",
        name: "Royal Accra Golf Club",
        subtitle: "Historic Greenways & Clubhouse",
        zoneBadge: "LANDMARK",
        x: empGolf.x,
        z: empGolf.z,
        halfW: 15.0,
        halfD: 13.5,
        zoomDistThreshold: 60,
        focusDist: 34,
        ringRadius: 7.5,
        accentColor: "#22c55e",
        statusText: "Rolling Fairways & Diplomat Clubhouse",
        statusTone: "emerald",
        about: "Inspired by Achimota and Royal Golf Club traditions, these manicured tropical fairways serve as a quiet retreat where business magnates and diplomats close major deals.",
        facts: [
          "Ghana's oldest golf clubs — including Achimota (1934) and Royal Golf Club Kumasi — are celebrated across West Africa.",
          "Tall mahogany, neem, and palm trees frame the fairways, creating natural shade and tricky valley crosswinds.",
          "Major charity tournaments hosted on these greens regularly draw players from across the continent.",
        ],
        stats: [],
        functions: [{ id: "lm_golf_bigman", label: "Big Man Contacts", desc: "Network with influential power brokers.", badge: "Elite", accent: "emerald", actionKind: "open_more", actionTarget: "bigman" },],
      },
      empConcert && {
        id: "mega_concert",
        name: "National Concert Arena",
        subtitle: "Highlife, Afrobeats & Cultural Stage",
        zoneBadge: "LANDMARK",
        x: empConcert.x,
        z: empConcert.z,
        halfW: 14.0,
        halfD: 12.5,
        zoomDistThreshold: 58,
        focusDist: 30,
        ringRadius: 7.0,
        accentColor: "#a855f7",
        statusText: "Open-Air Stage & Cultural Landmark",
        statusTone: "purple",
        about: "Inspired by Ghana's National Theatre and iconic festival stages, this landmark amphitheatre celebrates rich musical heritage from classic Highlife to Afrobeats.",
        facts: [
          "Ghana is the birthplace of Highlife music, which fused Akan percussion and melodies with brass bands and guitar in the early 1900s.",
          "Ghana's famous 'Detty December' season turns the city's concert arenas into a global destination for live music and art.",
          "The National Theatre's distinctive ship-like silhouette has been a centerpiece of Ghanaian performing arts since 1992.",
        ],
        stats: [],
        functions: [{ id: "lm_con_studio", label: "Highlife Music Studio", desc: "Record hits and manage music royalties.", badge: "Live", accent: "gold", actionKind: "open_more", actionTarget: "musicstudio" },],
      },
    ].filter(Boolean);
    for (const md of megaDefs) {if (Array.isArray(md.facts) && md.facts.length > 0) {zones.push({ ...md, category: "landmark" });}}
    return zones.filter((z) => {
      if (!isPointInDistrictIsland(z.x, z.z, activeDistrict, 4.0)) return false;
      const turf = getEmpireTurfAt(z.x, z.z);
      const zoneId = z.zoneId || turf?.id || "zone_21";
      return isZoneUnlocked(zoneId);
    });
  }, [activeDistrict, isZoneUnlocked]);
  const activeZoomBuilding = useMemo(() => (activeZoomZoneId ? zoomableBuildingZones.find((z) => z.id === activeZoomZoneId) || null : null), [activeZoomZoneId, zoomableBuildingZones]);
  const modalBuilding = useMemo(() => (buildingModalId ? zoomableBuildingZones.find((z) => z.id === buildingModalId) || null : null), [buildingModalId, zoomableBuildingZones]);
  const isFS = isFullscreen !== undefined ? isFullscreen : expanded;
  const toggleFS = onToggleFullscreen || (() => setExpanded((prev) => !prev));
  const selectedLotInfo = useMemo(() => {
    if (!selected?.kind || selected.id === undefined) return null;
    if (selected.kind === "land") {
      const lot = lots.land.find((l) => l.i === selected.id);
      if (!lot) return null;
      if (lot.isFront) {
        return {
          kind: "land",
          id: lot.i,
          name: `Plot ${lot.i + 1}: Laundering Front`,
          state: lot.state,
          businessName: lot.frontName || "Commercial Front",
          cond: Math.round(lot.cond ?? 100),
          cost: lot.cost || 0,
          unlockedAt: lot.unlockedAt,
          color: "#0891b2",
          badge: `PLOT ${lot.i + 1} · FRONT`,
        };
      }
      return {
        kind: "land",
        id: lot.i,
        name: `Plot ${lot.i + 1}: Business Plot`,
        state: lot.state,
        businessName: lot.hustle || "No Business Assigned",
        cond: Math.round(lot.cond ?? 100),
        cost: lot.cost || 0,
        unlockedAt: lot.unlockedAt,
        color: "#f97316",
        badge: `PLOT ${lot.i + 1}`,
      };
    }
    if (selected.kind === "front") {
      const front = lots.fronts.find((f) => f.i === selected.id);
      if (!front) return null;
      return {
        kind: "front",
        id: front.i,
        name: `Plot ${front.i + 1}: Commercial Front`,
        state: front.state,
        businessName: front.label || "Commercial Front",
        level: front.lvl || 1,
        cost: front.cost || 0,
        unlockedAt: front.unlockedAt,
        color: "#0891b2",
        badge: `FRONT ${front.i + 1}`,
      };
    }
    return null;
  }, [selected, lots]);
  const gangReputationMap = p?.gang_reputation || p?.gang_rep || {};
  const landmarksByHood = useMemo(() => {
    const map = {};
    const zoneExtraLandmarks = [
      ["Tutuka Trotro Rank", "Red Dust Susu Kiosk"],
      ["Abofu Transformer Hub", "Trench Chop Bar"],
      ["Ring Road Overpass", "Danquah Circle Tower"],
      ["Kwame Nkrumah Interchange", "VIP Coach Terminal"],
      ["Makola Bullion Vault", "Textile Arcade"],
      ["Nima Zongo Mosque Plaza", "Kanda Border Post"],
      ["Kaneshie Footbridge Market", "First Curve Garage"],
      ["Dansoman Roundabout", "Exhibition Beach Road"],
      ["Labadi Pleasure Pier", "La Palm Marina"],
      ["Spintex Bonded Depot", "Spintex Soda Roundabout"],
      ["Achimota Canopy Trail", "Forest Timber Yard"],
      ["Kanda Broadcast Mast", "Flagstaff Checkpoint"],
      ["Black Star Arch", "Independence Square"],
      ["Cantonments Chancery", "Giffard Road Villa"],
      ["Labone Coffee Strip", "Bosphorus Corner"],
      ["Kotoka VIP Hangar", "Airport West Tower"],
      ["Legon Botanical Hill", "Balme Vault Annex"],
      ["Tesano Sports Club", "Abeka Junction Gate"],
      ["Kisseman Lookout Shack", "Westlands Safehouse"],
      ["Kokomlemle Radio Mast", "Mallam Atta Market"],
      ["Adabraka Forex Bureau", "Farrar Avenue Press"],
      ["Tudu Spare Parts Row", "Kinbu Armory Yard"],
      ["James Fort Lighthouse", "Ussher Fort Pier"],
      ["Chorkor Smokehouse Row", "Chemu Lagoon Jetty"],
      ["Agbogbloshie Foundry", "Odaw River Scrap Yard"],
      ["Tema Meridian Crane", "Container Berth 4"],
      ["Ashaiman Timber Market", "Tulaku Cattle Yard"],
      ["Sakumono Lagoon Causeway", "Celebrity Golf Pier"],
      ["Kpong Dam Spillway", "Volta Barge Landing"],
      ["Nsawam Doboro Tollgate", "Amasaman Freight Stop"],
      ["Obuasi Kwesi Mensah Shaft", "KMS Processing Plant"],
      ["Sanso Alluvial Crusher", "Pompora Tailings Dam"],
      ["Sovereign Citadel Penthouse", "Gold Coast Helipad"],
    ];
    for (let i = 0; i < HOOD_TERRITORIES_3D.length; i++) {
      const h = HOOD_TERRITORIES_3D[i];
      const extras = zoneExtraLandmarks[i] || ["Sector Safehouse", "Lookout Post"];
      map[h.id] = [{ id: `${h.id}_lm_1`, name: extras[0], x: h.center[0] - 4, z: h.center[1] - 3 }, { id: `${h.id}_lm_2`, name: extras[1], x: h.center[0] + 4, z: h.center[1] + 3 },];
    }
    for (const lm of layout?.landmarkMetaList || []) {const match = HOOD_TERRITORIES_3D.find((h) => pointInHoodPoly(lm.x, lm.z, h.poly)); if (match) map[match.id].unshift(lm);}
    return map;
  }, [layout]);
  const selectedHoodObj = useMemo(() => (selectedHoodId ? HOOD_TERRITORIES_3D.find((h) => h.id === selectedHoodId) || null : null), [selectedHoodId]);
  const handlePick = useCallback(
    (item) => {
      if (item) {
        let targetZoneId = item.zoneId || null;
        let buildingLabel = item.title || item.name || "Building";
        if (!targetZoneId && item.kind === "land" && typeof item.id === "number") {targetZoneId = TURF_PLOT_ZONE_IDS[item.id] || null;}
        if (!targetZoneId && item.kind === "core_op" && item.id) {
          if (item.id === "areadon") {
            const donLoc = resolveAreaDonLocation(p?.area_don);
            targetZoneId = getEmpireTurfAt(donLoc.x, donLoc.z)?.id || null;
            buildingLabel = "Area Don Stronghold";
          } else {const lockInfo = getBuildingFogLockInfo(String(item.id), p?.player_plots); if (lockInfo) {targetZoneId = lockInfo.zoneId; buildingLabel = lockInfo.buildingName || buildingLabel;}}
        }
        if (!targetZoneId && typeof item.x === "number" && typeof item.z === "number") {targetZoneId = getEmpireTurfAt(item.x, item.z)?.id || null;}
        if (targetZoneId && item.id !== "heists" && !buildingLabel.toLowerCase().includes("heist") && !isZoneUnlocked(targetZoneId)) {
          const plotNumber = getZonePlotIndex(targetZoneId) + 1;
          const turfName = EMPIRE_TURF_BY_ID[targetZoneId]?.name || `Plot #${plotNumber}`;
          playTonalSfx("error");
          toast.error(`${buildingLabel} is under fog — buy Plot #${plotNumber} (${turfName}) to unlock.`, {id: `fog-lock-${targetZoneId}`,});
          setSelectedHoodId(targetZoneId);
          return;
        }
        playTonalSfx("select");
        setSelectedHoodId(null);
      }
      onPick && onPick(item);
    },
    [onPick, isZoneUnlocked, p?.player_plots, p?.area_don]
  );
  const handleWantedPlotTap = useCallback(
    ({ kind, x, z, state }) => {
      const st = useGame.getState();
      if (kind === "land") {st.recordStory3DTap?.("hustle_plot");} else if (kind === "front") {st.recordStory3DTap?.("laundering_front");} else if (kind === "facility") {st.recordStory3DTap?.("compound_vault");}
      if (state !== "built") return;
      if (kind === "facility" && computedWantedStars >= 4) {toast.success("4★ Compound Vault Quick-Stash! Exposed dirty cash locked behind reinforced perimeter walls.", {id: "wanted-vault-stash",}); return;}
      if (kind !== "land") return;
      if (computedWantedStars === 2) {toast.success("2★ Hot Streets Bonus (+30% Dirty GH₵)! Amber street pressure boosts corner payout.", {id: "wanted-2star-tap",});} else if (computedWantedStars >= 3) {
        const inBeam = isCoordInSpotlightBeam(x, z, 0.8);
        if (inBeam) {toast.error(`${computedWantedStars}★ SPOTLIGHT SPOT CHECK! Plot tapped inside chopper beam — police patrol alerted! Wait for the spotlight to sweep past.`, { id: "wanted-beam-hit" });} else {
          const bonusPct = computedWantedStars >= 5 ? 75 : computedWantedStars === 4 ? 60 : 45;
          toast.success(`${computedWantedStars}★ Spotlight Stealth Bonus (+${bonusPct}% Payout)! Clean tap in the shadows outside the chopper beam.`, { id: "wanted-stealth-bonus" });
        }
      }
    },
    [computedWantedStars]
  );
  const handleTapPoliceChase = useCallback(() => {
    const st = useGame.getState();
    st.recordStory3DTap?.("police_chase");
    const driverCrew = st.getEligibleCrewForMiniGame?.("Driver") || null;
    setCarChaseMiniGameCrew(driverCrew);
    setShowCarChaseMiniGame(true);
  }, []);
  const handleTapMilitaryTruck = useCallback(() => {useGame.getState().recordStory3DTap?.("military_truck"); setActiveWantedModal({ kind: "military_truck" });}, []);
  const handleTapChopper = useCallback(() => {
    useGame.getState().recordStory3DTap?.("chopper");
    toast.info("Police Surveillance Helicopter tracked overhead. Time plot taps outside the spotlight cone!", {id: "tap-chopper",});
  }, []);
  const prisonSiteCoords = useMemo(() => {const pr = EMPIRE_BUILDINGS["mega:prison"]; return { x: pr?.x ?? -186.0, z: pr?.z ?? -156.0 };}, []);
  const updateInsideQuestStatus = useCallback((questId, nextStatus) => {
    setInsideQuestMap((prev) => {
      if (prev[questId] === nextStatus) return prev;
      const updated = { ...prev, [questId]: nextStatus };
      saveInsideInfoQuests(updated);
      return updated;
    });
  }, []);
  useEffect(() => {
    if (computedWantedStars >= 2 && insideQuestMap.armored_convoy_intel === "active") {
      updateInsideQuestStatus("armored_convoy_intel", "ready");
      toast.success("Inside Info Ready: Armored Convoy Diversion Code unlocked at 2★+ Wanted! Return to Warden Mensah.", {id: "inside-quest-convoy-ready",});
    }
  }, [computedWantedStars, insideQuestMap.armored_convoy_intel, updateInsideQuestStatus]);
  const handleGuardTriggerWanted = useCallback(
    (payload) => {
      const nextStars = Math.min(5, Math.max(1, computedWantedStars + 1));
      setWantedOverride(nextStars);
      setChaseActive(true);
      triggerDistantSiren();
      setWantedNotification({
        id: `${payload.siteId}_${Date.now()}`,
        stars: nextStars,
        siteId: payload.siteId,
        siteName: payload.siteName,
        siteKind: payload.siteKind,
        guardLabel: payload.guardLabel,
        reason: payload.reason,
        x: payload.x,
        z: payload.z,
        createdAt: Date.now(),
      });
      toast.error(`WANTED ${nextStars}★ — ${payload.guardLabel} alerted dispatch at ${payload.siteName}!`, {id: "guard-wanted-alert",});
    },
    [computedWantedStars]
  );
  const handleEvadeOneStar = useCallback(() => {
    const next = Math.max(0, computedWantedStars - 1);
    setWantedOverride(next === 0 ? null : next);
    setWantedNotification(null);
    toast.success(next === 0 ? "Laid low in the side alleys — Wanted level cleared!" : `Slipped patrol perimeter — Wanted reduced to ${next}★.`, { id: "evade-wanted-star" });
  }, [computedWantedStars]);
  const handleChainSiteInteract = useCallback(
    ({ site, spottedByGuard, guardLabel }) => {
      if (!site) return;
      const matchingQuest = INSIDE_INFO_QUESTS.find((q) => q.targetKind === site.kind);
      if (matchingQuest && insideQuestMap[matchingQuest.id] === "active") {
        if (site.kind === "factory" && spottedByGuard) {toast.warning(`${guardLabel || "Factory Guard"} spotted you scoping ${site.name}! Break line of sight or clear suspicion.`, {id: "chain-site-spotted",}); return;}
        updateInsideQuestStatus(matchingQuest.id, "ready");
        toast.success(`Inside Info Acquired at ${site.name}! Return to Warden Mensah in Nsawam Prison to claim payout.`, {id: `inside-quest-${matchingQuest.id}`,});
        return;
      }
      if (spottedByGuard) {toast.warning(`${guardLabel || "Security Guard"} is investigating your movement at ${site.name}!`, {id: "chain-site-suspicious",});} else {toast.info(`Scouted ${site.name} (${site.kind.toUpperCase()}). Watch the patrol vision cones!`, {id: "chain-site-scout",});}
    },
    [insideQuestMap, updateInsideQuestStatus]
  );
  const handleUnlockInsideQuest = useCallback(
    (questId) => {
      setInsideQuestMap((prev) => {
        if (prev[questId] && prev[questId] !== "locked") return prev;
        const updated = { ...prev, [questId]: "active" };
        saveInsideInfoQuests(updated);
        return updated;
      });
    },
    []
  );
  const handleClaimInsideQuest = useCallback(
    (questId) => {
      const q = INSIDE_INFO_QUESTS.find((item) => item.id === questId);
      if (!q) return;
      updateInsideQuestStatus(questId, "completed");
      if (questId === "armored_convoy_intel") {setWantedOverride(null); setWantedNotification(null);}
      toast.success(`Inside Info Claimed: ${q.title} (${q.rewardText})!`, {id: `claim-${questId}`,});
    },
    [updateInsideQuestStatus]
  );
  const handleActivateShiftBlindspot = useCallback(() => {
    setShiftBlindspotUntil(Date.now() + 30000);
    toast.success("Guard Shift Blindspot active for 30s — factory & shop vision cones narrowed!", {id: "warden-blindspot",});
  }, []);
  const handleSelectHood = useCallback(
    (hoodId) => {
      if (!hoodId) {setSelectedHoodId(null); return;}
      onPick && onPick(null);
      setSelectedHoodId((prev) => (prev === hoodId ? null : hoodId));
    },
    [onPick]
  );
  const handleTurfWarAction3D = useCallback(
    (hood, mode) => {
      if (!hood || !act || useGame.getState().busy) return;
      act(
        "turf_war_action",
        {district_id: hood.id, parent_district_id: hood.parentDistrictId || hood.id, district_name: hood.name, rival_faction: hood.defaultFaction, districtId: hood.id, districtName: hood.name, mode,},
        {
          onResult: (res) => {
            const entry = res?.entry || res?.result?.entry;
            const msg = entry?.msg || `${hood.name} turf updated!`;
            if (res?.won === false || entry?.kind === "lost") {toast.error(msg);} else {toast.success(msg);}
          },
          onError: (err) => {toast.error(typeof err === "string" ? err : err?.message || `Cannot ${mode} ${hood.name} right now.`);},
        }
      );
    },
    [act]
  );
  const handleWorldSimAction3D = useCallback(
    (actionType, payload) => {
      if (!act || useGame.getState().busy) return;
      act(actionType, payload, {onResult: () => {toast.success("District action completed!");}, onError: (err) => {toast.error(typeof err === "string" ? err : err?.message || "Action failed");},});
    },
    [act]
  );
  const focusMapCoord = useCallback(
    (x, z, dist = null) => {
      const controls = controlsRef.current;
      if (!controls) return;
      const cam = controls.object;
      const offset = cam.position.clone().sub(controls.target);
      const minX = activeDistrict ? activeDistrict.bounds.minX - 10 : PAN_MIN_X;
      const maxX = activeDistrict ? activeDistrict.bounds.maxX + 10 : PAN_MAX_X;
      const minZ = activeDistrict ? activeDistrict.bounds.minZ - 10 : PAN_MIN_Z;
      const maxZ = activeDistrict ? activeDistrict.bounds.maxZ + 10 : PAN_MAX_Z;
      const cx = Math.max(minX, Math.min(maxX, x));
      const cz = Math.max(minZ, Math.min(maxZ, z));
      if (typeof dist === "number" && Number.isFinite(dist) && offset.lengthSq() > 0.001) {const clampedDist = Math.max(controls.minDistance, Math.min(controls.maxDistance, dist)); offset.setLength(clampedDist);}
      controls.target.set(cx, 0, cz);
      cam.position.copy(controls.target).add(offset);
      controls.update();
    },
    [activeDistrict]
  );
  const handleZoomIntoBuilding = useCallback(
    (building) => {
      if (!building) return;
      focusMapCoord(building.x, building.z, building.focusDist || 24);
      setActiveZoomZoneId(building.id);
    },
    [focusMapCoord]
  );
  const handleZoomOutCity = useCallback(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const cam = controls.object;
    const offset = cam.position.clone().sub(controls.target);
    if (offset.lengthSq() > 0.001) {
      const nextDist = Math.max(controls.minDistance, Math.min(controls.maxDistance, DIABLO_ISO_DIST));
      offset.setLength(nextDist);
      cam.position.copy(controls.target).add(offset);
      controls.update();
    }
    setActiveZoomZoneId(null);
  }, []);
  const handleRunBuildingFunction = useCallback(
    (fn) => {
      if (!fn) return;
      setBuildingModalId(null);
      if (fn.actionKind === "pick_lot") {handlePick({ kind: fn.pickKind || "land", id: fn.actionTarget });} else if (fn.actionKind === "open_more") {handlePick({ kind: "core_op", id: String(fn.actionTarget) });} else if (fn.actionKind === "open_tab") {const target = String(fn.actionTarget || ""); if (target && target !== "empire") {handlePick({ kind: "core_op", id: target });}} else if (fn.actionKind === "open_all_plots") {onOpenAllPlots && onOpenAllPlots();} else if (fn.actionKind === "focus_prison") {focusMapCoord(prisonSiteCoords.x, prisonSiteCoords.z, 26); setIsInsidePrisonZone(true);} else if (fn.actionKind === "select_hood") {handleSelectHood(String(fn.actionTarget || ""));} else if (fn.actionKind === "attack_area_don") {
        const donLoc = resolveAreaDonLocation(p?.area_don);
        const donZoneId = donLoc.zoneId || getEmpireTurfAt(donLoc.x, donLoc.z)?.id || null;
        if (donZoneId && !isZoneUnlocked(donZoneId)) {
          const plotNumber = getZonePlotIndex(donZoneId) + 1;
          const turfName = EMPIRE_TURF_BY_ID[donZoneId]?.name || `Plot #${plotNumber}`;
          toast.error(`Area Don Stronghold is under fog — buy Plot #${plotNumber} (${turfName}) to unlock.`, { id: `fog-lock-${donZoneId}` });
          setSelectedHoodId(donZoneId);
          return;
        }
        act("attack_area_don", {}, {
          onResult: (r) => {
            const msg = r?.result?.defeated ? `Area Don defeated! New Area Don has moved onto the map.` : `Struck Area Don for ${Number(r?.result?.damage || 0).toLocaleString()} damage!`;
            toast.success(msg);
          },
          onError: (err) => {toast.error(typeof err === "string" ? err : err?.message || "Could not attack Area Don.");},
        });
      } else if (fn.actionKind === "plan_heist") {
        const heistId = String(fn.actionTarget || "");
        const match = activeHeistMarkers.find((m) => m.heist.id === heistId);
        if (heistId && (!match || match.status === "available")) {useGame.getState().setPendingHeistDraft?.({ heistId, crewId: "" });}
        handlePick({ kind: "core_op", id: "heists" });
      }
    },
    [handlePick, onOpenAllPlots, focusMapCoord, prisonSiteCoords, activeHeistMarkers, handleSelectHood, act, p?.area_don, isZoneUnlocked]
  );
  const openLandmarkFacts = useCallback((b) => {
    if (!b) return;
    const lockInfo = getCoordFogLockInfo(b.x, b.z, p?.player_plots, b.zoneId, b.name || "Building");
    if (lockInfo.locked) {
      toast.error(`${lockInfo.buildingName} is under fog — buy Plot #${lockInfo.plotNumber} (${lockInfo.turfName}) to unlock.`, {id: `fog-lock-${lockInfo.zoneId}`,});
      setSelectedHoodId(lockInfo.zoneId);
      return;
    }
    setBuildingModalId(b.id);
  }, [p?.player_plots]);
  const handlePlanHeistFromMap = useCallback(
    (marker) => {
      if (!marker) return;
      const lockInfo = getCoordFogLockInfo(marker.x, marker.z, p?.player_plots, marker.zoneId, marker.heist?.name || "Heist Target");
      if (lockInfo.locked) {
        toast.error(`${lockInfo.buildingName} is under fog — buy Plot #${lockInfo.plotNumber} (${lockInfo.turfName}) to unlock.`, {id: `fog-lock-${lockInfo.zoneId}`,});
        setSelectedHoodId(lockInfo.zoneId);
        return;
      }
      setSelectedHeistId(null);
      handlePick({kind: "core_op", id: "heists", focusHeistId: marker.heist.id, title: marker.heist?.name || "Heist Operations", subtitle: marker.location?.buildingName || "Target Briefing & Crew Assignment",});
    },
    [handlePick, p?.player_plots]
  );
  const handleZoomToHeistBuilding = useCallback(
    (marker) => {
      if (!marker) return;
      const lockInfo = getCoordFogLockInfo(marker.x, marker.z, p?.player_plots, marker.zoneId, marker.heist?.name || "Heist Target");
      if (lockInfo.locked) {
        toast.error(`${lockInfo.buildingName} is under fog — buy Plot #${lockInfo.plotNumber} (${lockInfo.turfName}) to unlock.`, {id: `fog-lock-${lockInfo.zoneId}`,});
        setSelectedHoodId(lockInfo.zoneId);
        return;
      }
      setSelectedHeistId(null);
      focusMapCoord(marker.x, marker.z, 26);
    },
    [focusMapCoord, p?.player_plots]
  );
  const handleFlyToPin = useCallback(
    (entry) => {
      if (!entry) return;
      setBuildingModalId(null);
      setShowPinsDrawer(false);
      if (pinFilter !== "all") setPinFilter("all");
      focusMapCoord(entry.x, entry.z, 28);
      if (entry.type === "heist") {setSelectedHeistId(entry.raw.heist.id); setFocusedPinKey(null);} else {setSelectedHeistId(null); setFocusedPinKey(entry.raw.key);}
    },
    [focusMapCoord, pinFilter]
  );
  const handleOpenDirectoryPin = useCallback(
    (entry) => {
      if (!entry) return;
      setBuildingModalId(null);
      setShowPinsDrawer(false);
      focusMapCoord(entry.x, entry.z, 28);
      if (entry.type === "heist") {handlePlanHeistFromMap(entry.raw); return;}
      const item = entry.raw;
      setFocusedPinKey(item.key);
      if (item.kind === "core_op") {
        handlePick({
          kind: "core_op",
          id: item.id,
          siteKey: item.siteKey || item.id,
          focusGirlfriendId: item.focusGirlfriendId || null,
          focusBigManId: item.focusBigManId || null,
          focusBossId: item.focusBossId || (String(item.siteKey || "").startsWith("elite_bounty_") ? String(item.siteKey).slice("elite_bounty_".length) : null),
          name: item.name,
          title: item.sheetTitle || item.title,
          subtitle: item.subtitle,
          x: item.x,
          z: item.z,
          zoneId: item.zoneId,
        });
      } else if (item.kind === "syndicate") {handlePick({kind: "syndicate", id: item.id, name: item.name, x: item.x, z: item.z, zoneId: item.zoneId,});} else {handlePick({ kind: item.kind, id: item.id, x: item.x, z: item.z, zoneId: item.zoneId });}
    },
    [focusMapCoord, handlePick, handlePlanHeistFromMap]
  );
  const handleCycleReadyPin = useCallback(() => {
    if (readyPins.length === 0) {setShowPinsDrawer(true); return;}
    const idx = readyCycleIdxRef.current % readyPins.length;
    readyCycleIdxRef.current = (idx + 1) % readyPins.length;
    const entry = readyPins[idx];
    setBuildingModalId(null);
    if (pinFilter !== "all" && pinFilter !== "ready") {setPinFilter("all");}
    focusMapCoord(entry.x, entry.z, 28);
    if (entry.type === "heist") {setSelectedHeistId(entry.raw.heist.id); setFocusedPinKey(null);} else {setSelectedHeistId(null); setFocusedPinKey(entry.raw.key);}
  }, [readyPins, pinFilter, focusMapCoord]);
  const handleFocusMissionTurfAsset = useCallback(() => {
    if (!missionTurfSpec) return;
    const liveX = Number.isFinite(missionAssetPosRef.current?.x) ? missionAssetPosRef.current.x : missionTurfSpec.center[0];
    const liveZ = Number.isFinite(missionAssetPosRef.current?.z) ? missionAssetPosRef.current.z : missionTurfSpec.center[1];
    focusMapCoord(liveX, liveZ, 24);
    toast.info(`Focused on ${missionTurfSpec.assetName} in ${missionTurfSpec.turfName} — tap the glowing vehicle!`, { id: "focus-mission-turf" });
  }, [missionTurfSpec, focusMapCoord]);
  useEffect(() => {
    const onFocusMission = () => handleFocusMissionTurfAsset();
    window.addEventListener("uw:focus-mission-turf", onFocusMission);
    return () => window.removeEventListener("uw:focus-mission-turf", onFocusMission);
  }, [handleFocusMissionTurfAsset]);
  const handleReset = useCallback(() => {setResetCount((c) => c + 1);}, []);
  const handleFocusDistrictDefense = useCallback(
    (districtId) => {
      if (!districtId) return;
      const unlockedSet = new Set(unlockedZoneIds || []);
      const match =
        HOOD_TERRITORIES_3D.find(
          (h) => (h.parentDistrictId === districtId || h.id === districtId) && unlockedSet.has(h.id)
        ) ||
        HOOD_TERRITORIES_3D.find((h) => h.parentDistrictId === districtId || h.id === districtId) ||
        HOOD_TERRITORIES_3D[0] ||
        null;
      if (!match) return;
      if (useGame.getState().turfOverlayMode === "off") {
        useGame.getState().setTurfOverlayMode("borders");
      }
      setBuildingModalId(null);
      setShowPinsDrawer(false);
      setSelectedHeistId(null);
      setFocusedPinKey(null);
      onPick?.(null);
      setSelectedHoodId(match.id);
      if (Array.isArray(match.center) && match.center.length >= 2) {
        focusMapCoord(match.center[0], match.center[1], 44);
      }
    },
    [unlockedZoneIds, onPick, focusMapCoord]
  );
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.__uwPendingDistrictDefense) {
      const pendingId = window.__uwPendingDistrictDefense;
      window.__uwPendingDistrictDefense = null;
      handleFocusDistrictDefense(pendingId);
    }
    const onFocusDistrictDefense = (ev) => {
      const targetId = ev?.detail?.districtId;
      if (!targetId) return;
      window.__uwPendingDistrictDefense = null;
      handleFocusDistrictDefense(targetId);
    };
    window.addEventListener("uw:focus-district-defense", onFocusDistrictDefense);
    return () => window.removeEventListener("uw:focus-district-defense", onFocusDistrictDefense);
  }, [handleFocusDistrictDefense]);
  const handleFocusPrisonYard = useCallback(() => {focusMapCoord(prisonSiteCoords.x, prisonSiteCoords.z, 26); setIsInsidePrisonZone(true);}, [focusMapCoord, prisonSiteCoords]);
  const handleInteractWarden = useCallback(() => {
    focusMapCoord(prisonSiteCoords.x + 2.0, prisonSiteCoords.z + 9.0, 22);
    setIsInsidePrisonZone(true);
    setWardenDialogueOpen(true);
  }, [focusMapCoord, prisonSiteCoords]);
  const handleFocusInsideQuestTarget = useCallback(
    (targetKind) => {
      const sites = layout?.chainSites || [];
      if (targetKind === "wanted_2star") {
        const fac = sites.find((s) => s.kind === "factory");
        if (fac) focusMapCoord(fac.x, fac.z, 22);
        return;
      }
      const match = sites.find((s) => s.kind === targetKind);
      if (match) {focusMapCoord(match.x, match.z, 22); toast.info(`Focused ${match.name} — tap the compound while dodging guard vision cones!`, {id: "focus-inside-target",});}
    },
    [layout, focusMapCoord]
  );
  const handleZoom = (inward = true) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const factor = inward ? 0.78 : 1.28;
    const cam = controls.object;
    const target = controls.target;
    const offset = cam.position.clone().sub(target);
    const nextDist = Math.max(controls.minDistance, Math.min(controls.maxDistance, offset.length() * factor));
    offset.setLength(nextDist);
    cam.position.copy(target).add(offset);
    controls.update();
  };
  const handleRotate = (clockwise = true) => {
    if (!controlsRef.current) return;
    const angle = (clockwise ? 1 : -1) * (Math.PI / 8);
    const cam = controlsRef.current.object;
    const target = controlsRef.current.target;
    const offset = cam.position.clone().sub(target);
    offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle);
    cam.position.copy(target).add(offset);
    cam.lookAt(target);
    controlsRef.current.update();
  };
  const warmupRafRef = useRef({ a: 0, b: 0 });
  useEffect(() => {return () => {if (warmupRafRef.current.a) cancelAnimationFrame(warmupRafRef.current.a); if (warmupRafRef.current.b) cancelAnimationFrame(warmupRafRef.current.b);};}, []);
  const effectiveHeight = isFS ? "100dvh" : height;
  return (
    <div
      className={
        isFS
          ? "fixed inset-0 z-50 flex h-viewport-full w-screen flex-col select-none overflow-hidden bg-[#070709] touch-none cursor-grab active:cursor-grabbing"
          : "relative w-full h-full flex-1 min-h-[260px] select-none overflow-hidden bg-[#070709] transition-all duration-300 touch-none cursor-grab active:cursor-grabbing"
      }
      style={{touchAction: "none", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", ...(isFS ? {} : { height: typeof effectiveHeight === "number" ? `${effectiveHeight}px` : effectiveHeight }),}}
      onContextMenu={(e) => e.preventDefault()}
      data-testid="city-3d"
    >
      <PixelCanvas
        pixel={1.0}
        fps={60}
        camera={CANVAS_CAMERA}
        style={CANVAS_STYLE}
        suspended={suspended && mapWarmedUp}
        onCreated={() => {
          if (warmupRafRef.current.a) cancelAnimationFrame(warmupRafRef.current.a);
          if (warmupRafRef.current.b) cancelAnimationFrame(warmupRafRef.current.b);
          warmupRafRef.current.a = requestAnimationFrame(() => {
            warmupRafRef.current.a = 0;
            warmupRafRef.current.b = requestAnimationFrame(() => {
              warmupRafRef.current.b = 0;
              setMapWarmedUp(true);
              if (typeof onMapReady === "function") {onMapReady();}
            });
          });
        }}
      >
        <CameraController controlsRef={controlsRef} viewResetTrigger={resetCount} activeDistrict={activeDistrict} pendingFocusRef={pendingFocusRef} defaultCenter={firstUnlockedTurfCenter} />
        <ZoomLodManager controlsRef={controlsRef} onZoomTierChange={setZoomTier} />
        <fog attach="fog" args={FOG_ARGS} />
        <DynamicSkyAndLights controlsRef={controlsRef} weather={mapWeather} cityEventId={activeGlobalEventId} hideMistCanopy />
        <Suspense fallback={null}>
          <AAARenderOrchestrator
            weather={mapWeather}
            hour={Number(useGame.getState().mapHour ?? p?.world_atmo?.hour ?? 14)}
          />
          <ObuasiAtmosphereRainFX
            weather={mapWeather}
            hour={Number(useGame.getState().mapHour ?? p?.world_atmo?.hour ?? 14)}
            controlsRef={controlsRef}
          />
        </Suspense>
        <ObuasiEmpireScene
          isNight={isNight || mapWeather === "thunderstorm"}
          heat={Number(p?.heat || 0)}
          wantedStars={computedWantedStars}
          weather={mapWeather}
          hour={Number(useGame.getState().mapHour ?? p?.world_atmo?.hour ?? 14)}
          angryRivalCount={Object.values(p?.grudges || {}).filter((g) => Number(g || 0) >= 60).length}
        />
        <Suspense fallback={null}><ObuasiPostProcessing weather={mapWeather} /></Suspense>
        {lots.land .filter((l) => isPointInDistrictIsland(l.x, l.z, activeDistrict, 2.5) && isZoneUnlocked(TURF_PLOT_ZONE_IDS[l.i] || getEmpireTurfAt(l.x, l.z)?.id))
          .map((l) => (
            <MapLot
              key={`land_${l.i}`}
              kind="land"
              isFront={Boolean(l.isFront)}
              id={l.i}
              x={l.x}
              z={l.z}
              state={l.state}
              color={l.color}
              lvl={l.lvl}
              tier={l.tier}
              bizName={l.isFront ? l.frontName : l.hustle}
              cond={l.cond}
              progress={l.progress}
              selected={selected?.kind === "land" && selected?.id === l.i}
              onPick={handlePick}
              isNight={isNight}
              zoomTier={zoomTier}
              wantedStars={computedWantedStars}
              onWantedPlotTap={handleWantedPlotTap}
              activeGlowTag={activeGlowTag}
            />
          ))}
        {computedWantedStars >= 1 && (
          <AnimatedHelicopter
            isNight={isNight}
            heat={p?.heat || 0}
            wantedStars={computedWantedStars}
            trailingLights={computedWantedStars >= 1 || (p?.heat || 0) >= 10}
            spotlightActive={computedWantedStars >= 3}
            beamIndex={0}
            reducedMotion={reducedMotion}
            onTapChopper={handleTapChopper}
            radiusX={Math.min(34, (activeBounds.maxX - activeBounds.minX) * 0.28)}
            radiusZ={Math.min(26, (activeBounds.maxZ - activeBounds.minZ) * 0.28)}
            altitude={computedWantedStars >= 2 ? 25.8 : 29.8}
            clearance={3.8}
            speed={0.13}
            phase={0}
            centerX={activeBounds.cx}
            centerZ={activeBounds.cz}
            bodyColor="#1e293b"
          />
        )}
        {computedWantedStars >= 4 && (
          <AnimatedHelicopter
            isNight={isNight}
            heat={p?.heat || 0}
            wantedStars={computedWantedStars}
            trailingLights={computedWantedStars >= 1 || (p?.heat || 0) >= 10}
            spotlightActive={true}
            beamIndex={1}
            reducedMotion={reducedMotion}
            onTapChopper={handleTapChopper}
            radiusX={Math.min(42, (activeBounds.maxX - activeBounds.minX) * 0.32)}
            radiusZ={Math.min(30, (activeBounds.maxZ - activeBounds.minZ) * 0.30)}
            altitude={27.4}
            clearance={4.0}
            speed={-0.11}
            phase={Math.PI}
            centerX={activeBounds.cx + 18}
            centerZ={activeBounds.cz + 12}
            bodyColor="#0f172a"
          />
        )}
        <WorldSimTurfSceneBridge
          mode={turfOverlayMode}
          selectedHoodId={selectedHoodId}
          onSelectHood={handleSelectHood}
          gangReputationMap={gangReputationMap}
          fallbackWorldSim={p?.worldSim || null}
          zoomTier={zoomTier}
          badgeRefs={hoodBadgeRefs}
          activeDistrictId={activeDistrict ? activeDistrict.id : null}
        />
        {(computedWantedStars >= 1 || activeGlowTag === "police_chase") && (
          <PoliceChaseSimulation
            key="wanted_chase_0"
            active={true}
            chaseStateRef={chaseStateRef}
            isNight={isNight}
            phaseOffset={0}
            speedMult={1 + computedWantedStars * 0.06}
            reducedMotion={reducedMotion}
            waypoints={districtChaseWaypoints}
            activeGlowTag={activeGlowTag}
            onTapChase={handleTapPoliceChase}
          />
        )}
        {computedWantedStars >= 2 && (
          <PoliceChaseSimulation
            key="wanted_chase_1"
            active={true}
            isNight={isNight}
            phaseOffset={18}
            speedMult={1.08 + computedWantedStars * 0.05}
            reducedMotion={reducedMotion}
            waypoints={secondaryChaseWaypoints}
            activeGlowTag={activeGlowTag}
            onTapChase={handleTapPoliceChase}
          />
        )}
        <WantedMilitaryTrucks active={computedWantedStars >= 5} reducedMotion={reducedMotion} onTapMilitaryTruck={handleTapMilitaryTruck} activeGlowTag={activeGlowTag} activeDistrict={activeDistrict} />
        <Suspense fallback={null}>
          <MapFogOfWar
            highestUnlockedChapter={highestUnlockedChapter}
            unlockedZoneIds={unlockedZoneIds}
            nightFactor={nightFactor}
            revealPoints={fogRevealPoints}
            territories={HOOD_TERRITORIES_3D}
            activeDistrict={activeDistrict}
          />
        </Suspense>
        <StoryMissionTurfAsset3D turfSpec={missionTurfSpec} isRoadTapActive={isRoadTapObjectiveActive} isNight={isNight} onTapAsset={handleTapStoryMissionAsset} livePosRef={missionAssetPosRef} />
        <ActiveBusinessProjector
          items={visibleBusinessMarkers}
          pinRefs={pinRefs}
          heistMarkers={visibleHeistMarkers}
          showHeistPins={showHeistPins}
          heistPinRefs={heistPinRefs}
          selectedKey={focusedPinKey || (selected ? `${selected.kind === "core_op" ? "core" : selected.kind}_${selected.siteKey || selected.id}` : null)}
          selectedHeistId={selectedHeistId}
          hasBottomDock={Boolean(selectedLotInfo)}
          showPinLabels={showPinLabels}
        />
        {showHeistPins && visibleHeistMarkers.length > 0 && (
          <Suspense fallback={null}>
            <HeistMapBeacons3D markers={visibleHeistMarkers} visible={showHeistPins} selectedHeistId={selectedHeistId} onSelectMarker={handlePlanHeistFromMap} />
          </Suspense>
        )}
        <SpatialAudioListener controlsRef={controlsRef} weather={mapWeather} heat={p?.heat || 0} wantedStars={computedWantedStars} chaseActive={chaseActive} suspended={suspended} />
        {isPointInDistrictIsland(prisonSiteCoords.x, prisonSiteCoords.z, activeDistrict, 8.0) && isZoneUnlocked(getEmpireTurfAt(prisonSiteCoords.x, prisonSiteCoords.z)?.id) && (
          <Suspense fallback={null}>
            <PrisonWardenNPC3D
              prisonX={prisonSiteCoords.x}
              prisonZ={prisonSiteCoords.z}
              controlsRef={controlsRef}
              dialogueOpen={wardenDialogueOpen}
              isInsidePrisonZone={isInsidePrisonZone}
              hasReadyQuests={INSIDE_INFO_QUESTS.some((q) => insideQuestMap[q.id] === "ready")}
              onPrisonZoneChange={setIsInsidePrisonZone}
              onInteractWarden={handleInteractWarden}
            />
          </Suspense>
        )}
        {(() => {
          const donLoc = resolveAreaDonLocation(p?.area_don);
          const donZoneId = getEmpireTurfAt(donLoc.x, donLoc.z)?.id;
          if (!isPointInDistrictIsland(donLoc.x, donLoc.z, activeDistrict, 8.0)) return null;
          if (!isZoneUnlocked(donZoneId)) return null;
          return (
            <AreaDonBeacon3D x={donLoc.x} z={donLoc.z} onClick={() => {setBuildingModalId(null); handlePick({kind: "core_op", id: "areadon", x: donLoc.x, z: donLoc.z, zoneId: donZoneId, subtitle: donLoc.district,});}} />
          );
        })()}
        <Suspense fallback={null}>
          <RivalRacketOverlays3D
            rackets={Array.isArray(p?.rivalRackets) ? p.rivalRackets : []}
            onSelectRacket={(racket, pos) => {
              const zId = getEmpireTurfAt(pos.x, pos.z)?.id;
              if (zId && !isZoneUnlocked(zId)) {
                toast.info("This operation is under Fog of War — unlock the plot first.");
                return;
              }
              setBuildingModalId(null);
              handlePick({
                kind: "core_op",
              id: "areadon",
              x: pos.x,
              z: pos.z,
              zoneId: zId,
              subtitle: `${racket.targetPlotName || racket.targetPlotId} · Stage ${racket.stage} Racket`,
            });
          }}
        />
        </Suspense>
        <BuildingZoomZoneDetector3D zones={zoomableBuildingZones} controlsRef={controlsRef} activeZoneId={activeZoomZoneId} disabled={isInsidePrisonZone} onActiveZoneChange={setActiveZoomZoneId} />
      </PixelCanvas>
      <div className={`pointer-events-none absolute inset-0 overflow-hidden z-10 transition-opacity duration-200 ${cinemaMode ? "opacity-0 pointer-events-none" : "opacity-100"}`}>
        {(() => {
          const currentStoryTurfId = missionTurfSpec?.turfId || null;
          return visibleBusinessMarkers.map((item) => {
          const IconComp = item.Icon;
          const isSel = (selected?.kind === item.kind && selected?.id === item.id && (item.kind !== "core_op" || (selected?.siteKey || selected?.id) === (item.siteKey || item.id))) || focusedPinKey === item.key;
          const isRival = item.category === "rivals";
          const isConfidante = item.category === "dating";
          const isBigMan = item.category === "bigmen";
          const isFrontPlot = item.kind === "front" || (item.kind === "land" && item.accentText === "text-teal-300");
          const isOpenPlot = item.badgeText === "OPEN";
          const isLockedPin = Boolean(item.fogLocked || item.badgeText === "LOCK");
          const isOwnedHustle = item.kind === "land" && !isFrontPlot && !isOpenPlot && !isLockedPin;
          const expanded = showPinLabels || isSel;
          const isBlueServiceFacility =
            item.kind === "core_op" && (item.id === "heat" || item.id === "medical" || item.id === "statement" || item.id === "market" || item.id === "shop" || item.id === "luxury" || item.id === "commodities");
          const isPurpleOpsFacility = item.kind === "core_op" && !isBigMan && !isConfidante && !isRival && !isBlueServiceFacility;
          const categoryBorderColor = isLockedPin
            ? "#52525B"
            : isBigMan
            ? "#10B981"
            : isConfidante
            ? "#F472B6"
            : isRival ? "#EF4444" : isOpenPlot ? "#6B7280" : isFrontPlot ? "#22C55E" : isOwnedHustle ? "#EAB308" : isBlueServiceFacility ? "#60A5FA" : isPurpleOpsFacility ? "#A855F7" : "#A855F7";
          const pinAccent = isSel ? "#FEF08A" : isOpenPlot ? "#9CA3AF" : isFrontPlot ? "#4ADE80" : isOwnedHustle ? "#FACC15" : isBlueServiceFacility ? "#60A5FA" : isPurpleOpsFacility ? "#C084FC" : categoryBorderColor;
          const statusTextColor = item.badgeTone === "emerald" ? "text-emerald-300" : item.badgeTone === "rose" ? "text-rose-300" : item.badgeTone === "amber" ? "text-amber-300" : "text-zinc-400";
          const isReadyPulse = Boolean(!isLockedPin && !isOpenPlot && item.isReady);
          const readyGlowColor = item.badgeTone === "rose" ? "#F43F5E" : isBigMan ? "#10B981" : isConfidante ? "#F472B6" : isRival ? "#EF4444" : "#22C55E";
          const isActiveTurfPin = item.category === "plots" && !isLockedPin;
          const isActiveFacilityPin = (item.kind === "core_op" || isRival || item.kind === "syndicate") && !isLockedPin;
          const isObjectiveFacility =
            item.kind === "core_op" &&
            ((activeGlowTag === "farm_plot" && item.id === "farm") ||
              (activeGlowTag === "mining_rig" && item.id === "mining") ||
              (activeGlowTag === "methlab" && item.id === "methlab"));
          const isUrgentRing = Boolean(!isLockedPin && (isReadyPulse || isSel || isObjectiveFacility || (isActiveTurfPin && currentStoryTurfId && item.zoneId === currentStoryTurfId)));
          const isSteadyRing = Boolean(!isLockedPin && !isUrgentRing && (isActiveTurfPin || isActiveFacilityPin));
          const ringColor = isSel || isObjectiveFacility ? "#FACC15" : isReadyPulse ? readyGlowColor : categoryBorderColor;
          const glyphId = isLockedPin ? "locked_plot" : isOpenPlot ? "open_plot" : item.kind === "core_op" ? item.id : null;
          return (
            <button
              key={item.key}
              ref={(el) => {if (el) pinRefs.current[item.key] = el; else delete pinRefs.current[item.key];}}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setBuildingModalId(null);
                setFocusedPinKey(item.key);
                if (item.kind === "core_op") {
                  handlePick({
                    kind: "core_op",
                    id: item.id,
                    siteKey: item.siteKey || item.id,
                    focusGirlfriendId: item.focusGirlfriendId || null,
                    focusBigManId: item.focusBigManId || null,
                    focusBossId: item.focusBossId || (String(item.siteKey || "").startsWith("elite_bounty_") ? String(item.siteKey).slice("elite_bounty_".length) : null),
                    name: item.name,
                    title: item.sheetTitle || item.title,
                    subtitle: item.subtitle,
                    x: item.x,
                    z: item.z,
                    zoneId: item.zoneId,
                  });
                } else if (item.kind === "syndicate") {handlePick({kind: "syndicate", id: item.id, name: item.name, x: item.x, z: item.z, zoneId: item.zoneId,});} else {handlePick({ kind: item.kind, id: item.id, x: item.x, z: item.z, zoneId: item.zoneId });}
              }}
              style={{ opacity: 0, left: 0, top: 0, transformOrigin: "50% 100%" }}
              data-testid={`active-business-pointer-${item.key}`}
              title={item.fogLocked ? `${item.name} — Locked under fog (Buy Plot #${item.plotNumber})` : `${item.name}${item.subtitle ? ` (${item.subtitle})` : ""} — Tap to open`}
              aria-label={item.name}
              className="group absolute flex flex-col items-center bg-transparent border-0 outline-none select-none cursor-pointer will-change-transform"
            >
              {(() => {
                const tierMeta = item.tier ? getHeistTierMeta(item.tier) : null;
                const hasFace = Boolean(item.persona && !isLockedPin);
                const showTopDot = Boolean(isReadyPulse || (hasFace && !isLockedPin));
                const topDotColor = isReadyPulse ? readyGlowColor : categoryBorderColor;
                return (
                  <div className="relative flex items-center justify-center">
                    {item.category === "elite_bounties" && !isLockedPin && (
                      <>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-[12px] rounded-full border border-amber-400/70 map-radar-sweep"
                          style={{background: "conic-gradient(from 0deg at 50% 50%, rgba(245,166,35,0.5) 0deg, transparent 70deg, transparent 360deg)",}}
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-[6px] rounded-[15px] elite-target-pulse border border-amber-400/90"
                          style={{background: "radial-gradient(circle, rgba(245,166,35,0.55) 0%, rgba(245,166,35,0.18) 55%, transparent 78%)",}}
                        />
                      </>
                    )}
                    {(isUrgentRing || isSteadyRing) && (
                      <span
                        aria-hidden="true"
                        className={`${isUrgentRing ? "map-pin-ready-ring" : "map-pin-active-ring"} pointer-events-none absolute -inset-[3.5px] rounded-[13px] border-[1.5px]`}
                        style={{borderColor: ringColor, boxShadow: `0 0 8px ${ringColor}55`,}}
                      />
                    )}
                    {isReadyPulse && (
                      <span
                        aria-hidden="true"
                        className="map-pin-ready-glow pointer-events-none absolute -inset-[5px] rounded-[15px]"
                        style={{background: `radial-gradient(circle, ${readyGlowColor}70 0%, ${readyGlowColor}22 54%, transparent 74%)`,}}
                      />
                    )}
                    <div
                      className={`comic-dark relative flex items-center justify-center rounded-[11px] border transition-transform duration-150 ease-out ${
                        hasFace ? expanded ? "gap-1.5 p-[2.5px] pr-2.5" : "p-[2.5px]" : expanded ? "gap-1.5 px-2 py-[4px] pr-2.5" : "h-[34px] w-[34px]"
                      } ${isSel ? "scale-105" : "group-hover:scale-110 group-active:scale-95"} ${
                        isLockedPin ? "opacity-75" : ""
                      }`}
                      style={{
                        background: isBigMan
                          ? "linear-gradient(180deg, rgba(16, 185, 129, 0.30) 0%, rgba(10, 22, 19, 0.88) 100%)"
                          : isConfidante
                          ? "linear-gradient(180deg, rgba(244, 114, 182, 0.30) 0%, rgba(28, 12, 22, 0.88) 100%)"
                          : isRival
                          ? "linear-gradient(180deg, rgba(239, 68, 68, 0.32) 0%, rgba(28, 10, 12, 0.88) 100%)"
                          : isOpenPlot ? "linear-gradient(180deg, rgba(32, 36, 44, 0.78) 0%, rgba(12, 15, 22, 0.86) 100%)" : `linear-gradient(180deg, ${categoryBorderColor}2C 0%, rgba(11, 15, 23, 0.86) 100%)`,
                        borderWidth: hasFace ? "2.5px" : "1.5px",
                        borderColor: isSel ? "#FACC15" : hasFace ? categoryBorderColor : `${categoryBorderColor}CC`,
                        borderStyle: isOpenPlot && !isSel ? "dashed" : "solid",
                        color: pinAccent,
                        filter: isLockedPin ? undefined : `drop-shadow(0 0 ${isSel || isReadyPulse ? 9 : 6}px ${ringColor}${isSel || isReadyPulse ? "7A" : "4F"}) drop-shadow(0 3px 6px rgba(0,0,0,0.55))`,
                        boxShadow: isSel
                          ? "inset 0 1px 0 rgba(255,255,255,0.22), 0 0 16px rgba(250,204,21,0.52), 0 4px 12px rgba(0,0,0,0.52)"
                          : hasFace
                          ? `inset 0 1px 0 rgba(255,255,255,0.18), 0 0 14px ${categoryBorderColor}66, 0 4px 12px rgba(0,0,0,0.52)`
                          : isReadyPulse
                          ? `inset 0 1px 0 rgba(255,255,255,0.18), 0 0 15px ${readyGlowColor}5C, 0 4px 12px rgba(0,0,0,0.50)`
                          : `inset 0 1px 0 rgba(255,255,255,0.14), 0 0 12px ${categoryBorderColor}34, 0 4px 11px rgba(0,0,0,0.46)`,
                      }}
                    >
                      {showTopDot && !expanded && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-[2.5px] -right-[2.5px] h-[7px] w-[7px] rounded-full border border-[#0B0F17]"
                          style={{backgroundColor: topDotColor, boxShadow: `0 0 7px ${topDotColor}`,}}
                        />
                      )}
                      {hasFace ? (
                        <Portrait look={item.persona.look} gender={item.persona.gender} size={expanded ? 22 : 27} className="!rounded-[7px] !border-0 !shadow-none !bg-[#141821]" title={item.persona.name} />
                      ) : (
                        <MapPinGlyph glyphId={glyphId} FallbackIcon={IconComp} accent={pinAccent} size={expanded ? 16 : 17} />
                      )}
                      {tierMeta && !expanded && (
                        <span
                          className="absolute -bottom-[6px] -right-[7px] rounded-[5px] border bg-[#0B0F17]/90 px-[3.5px] py-[1px] font-mono text-[8px] font-black leading-none tracking-tight tabular-nums shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
                          style={{borderColor: isLockedPin ? "#52525B" : `${tierMeta.accentHex}B8`, color: isLockedPin ? "#A1A1AA" : tierMeta.accentHex,}}
                        >
                          {tierMeta.short}
                        </span>
                      )}
                      {expanded && (
                        <>
                          {tierMeta && (
                            <span className="font-mono text-[8.5px] font-black uppercase tracking-tight tabular-nums leading-none shrink-0" style={{ color: isLockedPin ? "#A1A1AA" : tierMeta.accentHex }} >
                              {tierMeta.short}
                            </span>
                          )}
                          <span className={`max-w-[100px] truncate font-display text-[9.5px] font-bold uppercase tracking-[0.04em] leading-none ${isLockedPin ? "text-zinc-300" : "text-[#F6F5F0]"}`} >{item.name}</span>
                          {item.fogLocked && item.plotNumber ? (
                            <>
                              <span className="h-2.5 w-px bg-white/15 shrink-0" aria-hidden="true" />
                              <span className="font-mono text-[8.5px] font-bold tabular-nums text-amber-400/90 leading-none">P{item.plotNumber}</span>
                            </>
                          ) : item.badgeText ? (
                            <>
                              <span className="h-2.5 w-px bg-white/15 shrink-0" aria-hidden="true" />
                              <span className={`font-mono text-[8.5px] font-black uppercase tracking-tight tabular-nums leading-none ${statusTextColor}`}>{item.badgeText}</span>
                            </>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}
              <WorldPinAnchor accent={categoryBorderColor} isSelected={isSel} isReady={isReadyPulse} isMuted={isLockedPin} />
            </button>
          );
        });
        })()}
        <WorldSimHoodBadgesOverlay
          turfOverlayMode={turfOverlayMode}
          selectedHoodId={selectedHoodId}
          gangReputationMap={gangReputationMap}
          fallbackWorldSim={p?.worldSim || null}
          hoodBadgeRefs={hoodBadgeRefs}
          unlockedZoneIds={unlockedZoneIds}
          activeDistrictId={activeDistrict ? activeDistrict.id : null}
          onSelectAndFocus={(hood) => {handleSelectHood(hood.id); focusMapCoord(hood.center[0], hood.center[1], 46);}}
        />
        {showHeistPins && visibleHeistMarkers.length > 0 && (
          <Suspense fallback={null}>
            <HeistMapPinsOverlay markers={visibleHeistMarkers} visible={showHeistPins} selectedHeistId={selectedHeistId} showLabels={showPinLabels} pinRefs={heistPinRefs} onSelectMarker={handlePlanHeistFromMap} />
          </Suspense>
        )}
      </div>
      {!cinemaMode && (
      <div
        className="pointer-events-none absolute left-2.5 top-2.5 z-20 flex max-w-[calc(100%-10.5rem)] items-center gap-1 overflow-x-auto hide-scrollbar"
        style={isFS ? {top: "calc(0.625rem + env(safe-area-inset-top, 0px))", left: "calc(0.625rem + env(safe-area-inset-left, 0px))",} : undefined}
      >
        <div className="comic-dark pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-xl border border-amber-400/25 bg-[#0D121B]/95 p-1 shadow-[0_12px_30px_rgba(0,0,0,0.55)]">
          <button
            type="button"
            onClick={onOpenAllPlots}
            title="Plot Management"
            aria-label="Plot Management"
            data-testid="map-plot-management-btn"
            className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-[#E5B84B] hover:bg-white/10 transition-colors"
          >
            <Building2 className="h-4 w-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={onOpenCrew}
            title="Crew Squad & Operations"
            aria-label="Crew Squad & Operations"
            data-testid="map-crew-btn"
            className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-emerald-400 hover:bg-white/10 transition-colors"
          >
            <Users className="h-4 w-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={onOpenStats}
            title="Boss Stats & Ranks"
            aria-label="Boss Stats & Ranks"
            data-testid="map-stats-btn"
            className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-violet-300 hover:bg-white/10 transition-colors"
          >
            <Trophy className="h-4 w-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Open Settings"
            aria-label="Open Settings"
            data-testid="map-settings-btn"
            className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-sky-300 hover:bg-white/10 transition-colors"
          >
            <SettingsIcon className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
      )}
      {!cinemaMode && (
      <div className="pointer-events-none absolute left-2 right-2 top-14 z-[25] flex flex-col items-center gap-1.5" style={isFS ? {top: "calc(3.5rem + env(safe-area-inset-top, 0px))",} : undefined} >
        {turfPinsFilterId && (
          <div
            data-testid="turf-pins-filter-chip"
            className="comic-dark pointer-events-auto flex items-center gap-2 rounded-full border border-amber-400/65 bg-[#0D111A]/95 px-3 py-1.5 text-[11px] font-bold text-amber-200 shadow-[0_6px_20px_rgba(0,0,0,0.6)]"
          >
            <MapPin className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span> {HOOD_TERRITORIES_3D.find((h) => h.id === turfPinsFilterId)?.shortName || "Turf"} Pins ({turfPinsCountByZone[turfPinsFilterId] || 0}) </span>
            <button
              type="button"
              onClick={() => setTurfPinsFilterId(null)}
              data-testid="clear-turf-pins-filter-btn"
              className="btn-press flex min-h-[24px] items-center gap-0.5 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black uppercase text-[#0B0E14] hover:brightness-110"
            >
              <span>All</span>
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
        <WantedNotificationBanner
          alert={wantedNotification}
          currentStars={computedWantedStars}
          onFocusSite={(wx, wz) => focusMapCoord(wx, wz, 22)}
          onEvadeOneStar={handleEvadeOneStar}
          onDismiss={() => setWantedNotification(null)}
        />
        <GuardSuspicionBanner suspicion={guardSuspicion} />
        {(isInsidePrisonZone || INSIDE_INFO_QUESTS.some((q) => insideQuestMap[q.id] === "active" || insideQuestMap[q.id] === "ready")) && (
          <div className="flex w-full max-w-sm justify-center">
            <PrisonZoneWardenPill isInsidePrisonZone={isInsidePrisonZone} questMap={insideQuestMap} onOpenWarden={() => setWardenDialogueOpen(true)} onFocusPrison={handleFocusPrisonYard} />
          </div>
        )}
        {!isInsidePrisonZone && activeZoomBuilding && (
          <div className="flex w-full max-w-sm justify-center"><BuildingZoomZonePill building={activeZoomBuilding} onOpenFunctions={openLandmarkFacts} onZoomOut={handleZoomOutCity} /></div>
        )}
      </div>
      )}
      {activeWantedModal && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#05070B]/80 px-3 sm:px-4 touch-pan-y overscroll-contain"
          style={{paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))", paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",}}
          onClick={() => setActiveWantedModal(null)}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-sm flex-col overflow-hidden rounded-2xl border border-amber-400/25 bg-[#0E131D] shadow-[0_24px_64px_rgba(0,0,0,0.75)] max-h-[82dvh]"
          >
            <div className="comic-dark flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#121824] px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <Siren className="h-4 w-4 shrink-0 text-[#E5B84B]" />
                <h4 className="font-display text-base font-extrabold uppercase tracking-[0.08em] text-[#E5B84B] truncate">
                  {activeWantedModal.kind === "military_truck" ? "5★ Military Convoy Intercept" : `${Math.max(1, computedWantedStars)}★ Active Street Pursuit`}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveWantedModal(null)}
                className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] text-zinc-200 hover:border-amber-400/45 hover:text-[#E5B84B]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4">
              {activeWantedModal.kind === "military_truck" ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const loot = Math.max(1500, Number(p?.level || 1) * 800);
                      act?.("tap", { amount: loot, count: 1 });
                      useGame.getState().recordStory3DTap?.("military_truck");
                      toast.success(`Military Bullion Crate Hijacked! (+GH₵${loot.toLocaleString()} Dirty Cash)`);
                      setActiveWantedModal(null);
                    }}
                    className="btn-press min-h-[44px] rounded-xl border border-amber-200/40 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] p-2.5 text-center font-display text-xs font-extrabold uppercase tracking-[0.1em] text-[#090B10] shadow-md hover:brightness-105"
                  >
                    Ambush Convoy (+Dirty GH₵)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      act?.("tap", { amount: 0, count: 1, heatDelta: -10 });
                      useGame.getState().recordStory3DTap?.("military_truck");
                      handlePick({ kind: "core_op", id: "heat" });
                      toast.info("Military Comms Jammed! (-10 Heat) Opening Heat & Cooling controls.");
                      setActiveWantedModal(null);
                    }}
                    className="btn-press min-h-[44px] rounded-xl border border-white/12 bg-white/[0.05] p-2.5 text-center font-display text-xs font-extrabold uppercase tracking-[0.1em] text-zinc-100 hover:border-amber-400/45"
                  >
                    Jam Comms (-Heat)
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      act?.("tap", { amount: 0, count: 1, heatDelta: -8 });
                      useGame.getState().recordStory3DTap?.("police_chase");
                      toast.success("Tipped Off Obuasi Patrol! Police diverted away from your plots (-8 Heat).");
                      setActiveWantedModal(null);
                    }}
                    className="btn-press min-h-[44px] rounded-xl border border-white/12 bg-white/[0.05] p-2.5 text-center font-display text-xs font-extrabold uppercase tracking-[0.1em] text-zinc-100 hover:border-amber-400/45"
                  >
                    Tip Off Police (-8 Heat)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const stash = Math.max(600, Number(p?.level || 1) * 350);
                      act?.("tap", { amount: stash, count: 1 });
                      useGame.getState().recordStory3DTap?.("police_chase");
                      toast.success(`Blocked Runner's Escape! Seized dropped stash bag (+GH₵${stash.toLocaleString()} Dirty Cash).`);
                      setActiveWantedModal(null);
                    }}
                    className="btn-press min-h-[44px] rounded-xl border border-amber-200/40 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] p-2.5 text-center font-display text-xs font-extrabold uppercase tracking-[0.1em] text-[#090B10] shadow-md hover:brightness-105"
                  >
                    Block Escape (+Dirty GH₵)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
      {showCarChaseMiniGame && (
        <Suspense
          fallback={(() => {
            const loaderNode = (
              <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#05070B]/88">
                <div className="rounded-xl border border-amber-400/30 bg-[#0F1520] px-5 py-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.75)] font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#E5B84B]">
                  Launching Car Chase...
                </div>
              </div>
            );
            return typeof document !== "undefined" ? createPortal(loaderNode, document.body) : loaderNode;
          })()}
        >
          <CarChaseModal deployedCrew={carChaseMiniGameCrew} onClose={() => setShowCarChaseMiniGame(false)} />
        </Suspense>
      )}
      {showToolsModal && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#05070B]/80 px-3 sm:px-4 touch-pan-y overscroll-contain"
          style={{paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))", paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",}}
          data-testid="map-tools-modal"
          onClick={() => setShowToolsModal(false)}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Obuasi Map & Landmark Tools"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-amber-400/25 bg-[#0D121B] text-zinc-100 shadow-[0_28px_72px_rgba(0,0,0,0.82)] max-h-[84dvh]"
          >
            <div className="comic-dark flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#121824] px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#E5B84B]" />
                <h3 className="font-display text-base font-extrabold uppercase tracking-[0.1em] text-[#E5B84B] truncate">Empyr Map &amp; Tools</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowToolsModal(false)}
                className="btn-press flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] text-zinc-200 hover:border-amber-400/45 hover:text-[#E5B84B]"
                aria-label="Close map tools"
                data-testid="close-map-tools-btn"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-4 space-y-4">
              <div className="space-y-2">
                <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Camera &amp; Orientation</div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRotate(false)}
                    className="btn-press flex flex-col items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-100 hover:border-amber-400/45"
                  >
                    <RotateCcw className="h-4 w-4 text-[#E5B84B]" />
                    <span>Turn L</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRotate(true)}
                    className="btn-press flex flex-col items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-100 hover:border-amber-400/45"
                  >
                    <RotateCw className="h-4 w-4 text-[#E5B84B]" />
                    <span>Turn R</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { handleReset(); setShowToolsModal(false); }}
                    className="btn-press flex flex-col items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-100 hover:border-amber-400/45"
                  >
                    <Compass className="h-4 w-4 text-[#E5B84B]" />
                    <span>Reset</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleZoom(true)}
                    className="btn-press flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-100 hover:border-amber-400/45"
                  >
                    <ZoomIn className="h-4 w-4 text-[#E5B84B]" />
                    <span>Zoom In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleZoom(false)}
                    className="btn-press flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-100 hover:border-amber-400/45"
                  >
                    <ZoomOut className="h-4 w-4 text-[#E5B84B]" />
                    <span>Zoom Out</span>
                  </button>
                </div>
                <div className="hidden sm:block rounded-lg border border-white/8 bg-[#090D14] px-3 py-2 text-[10px] font-mono text-zinc-400">
                  Desktop: <b className="text-zinc-200">WASD / Arrows</b> Pan · <b className="text-zinc-200">Q / E</b> Rotate · <b className="text-zinc-200">Scroll</b> Zoom · <b className="text-zinc-200">H</b> Cinema View · <b className="text-zinc-200">Home</b> Reset
                </div>
              </div>
              <div className="space-y-2"><div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Time of Day, Weather &amp; Tides</div><WeatherControlDock inline /></div>
              <div className="space-y-2">
                <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Map Quality &amp; Performance</div>
                <div className="grid grid-cols-3 gap-2" data-testid="map-quality-selector">
                  {[{ id: "auto", label: "Auto" }, { id: "smooth", label: "Smooth" }, { id: "high", label: "High Detail" },].map((opt) => {
                    const active = mapQualityMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {setMapQualityMode(opt.id); setLocalQualityMode(opt.id);}}
                        data-testid={`map-quality-${opt.id}`}
                        className={`btn-press rounded-lg border py-2.5 px-2 text-[11px] font-bold uppercase tracking-wider transition-all ${
                          active ? "border-amber-300/60 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] text-[#090B10] shadow-sm" : "border-white/10 bg-white/[0.04] text-zinc-200 hover:border-amber-400/45"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-2">
                <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Plot Legend Key</div>
                <button
                  type="button"
                  onClick={() => setShowLegend((v) => !v)}
                  className={`btn-press w-full py-2.5 px-3 rounded-lg border text-xs font-bold uppercase tracking-wider transition-all ${
                    showLegend ? "border-amber-300/60 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] text-[#090B10]" : "border-white/10 bg-white/[0.04] text-zinc-100 hover:border-amber-400/45"
                  }`}
                >
                  {showLegend ? "Hide Plot Legend Key" : "Show Plot Legend Key"}
                </button>
                {showLegend && (
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold text-zinc-300">
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#E5B84B]" /> Hustles</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#22C55E]" /> Fronts</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#60A5FA]" /> Services</span>
                  </div>
                )}
              </div>
              {activeHeistMarkers.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Period Heist Targets ({possibleHeistCount} Possible)</div>
                    <button type="button" onClick={() => setShowHeistPins((prev) => !prev)} className="font-mono text-[10px] font-bold uppercase text-[#E5B84B] hover:underline" >
                      {showHeistPins ? "Hide Pins" : "Show Pins"}
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                    {activeHeistMarkers.map((m) => {
                      const tm = getHeistTierMeta(m.heist.tier);
                      const isLive = m.status === "available" || m.status === "ready" || m.status === "running";
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => {
                            setShowHeistPins(true);
                            setShowToolsModal(false);
                            focusMapCoord(m.x, m.z, 30);
                            setSelectedHeistId(m.heist.id);
                          }}
                          className="btn-press flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-left hover:border-amber-400/45"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded border border-white/15 px-1.5 py-px font-mono text-[9px] font-bold uppercase" style={{ color: tm.accentHex }} >{m.isStoryTarget ? "STORY" : tm.short}</span>
                              <span className="font-display text-xs font-bold uppercase tracking-wide text-zinc-100 truncate">{m.heist.name}</span>
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate mt-0.5">{m.location.buildingName}</div>
                          </div>
                          <span
                            className={`shrink-0 font-mono text-[10px] font-bold uppercase ${
                              m.status === "ready" ? "text-emerald-400" : m.status === "available" ? "text-[#E5B84B]" : isLive ? "text-sky-400" : "text-zinc-500"
                            }`}
                          >
                            {m.status === "ready" ? "CLAIM" : m.status === "running" ? "LIVE" : m.status === "available" ? "READY" : "CD"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Quick Landmark Focus</div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {focusMapCoord(QUARRY_SITE.x, QUARRY_SITE.z, 46); setShowToolsModal(false);}}
                    className="btn-press col-span-3 flex items-center justify-center gap-2 rounded-xl border border-amber-200/45 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] p-2.5 font-display text-xs font-extrabold uppercase tracking-[0.12em] text-[#090B10] shadow-md hover:brightness-105"
                    data-testid="map-focus-obuasi-mine-btn"
                  >
                    <Pickaxe className="h-4 w-4" /> Apex Gold Mine
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const mkPos = layout.mega.makolaGrandMarket || DEFAULT_LAYOUT.mega.makolaGrandMarket;
                      focusMapCoord(mkPos.x, mkPos.z, 36);
                      setShowToolsModal(false);
                    }}
                    className="btn-press flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-xs font-bold uppercase text-zinc-100 hover:border-amber-400/45"
                  >
                    <Landmark className="h-3.5 w-3.5 text-[#E5B84B]" /> Makola
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const kjPos = layout.mega.kejetiaLorryStation || DEFAULT_LAYOUT.mega.kejetiaLorryStation;
                      focusMapCoord(kjPos.x, kjPos.z, 38);
                      setShowToolsModal(false);
                    }}
                    className="btn-press flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-xs font-bold uppercase text-zinc-100 hover:border-amber-400/45"
                  >
                    <Bus className="h-3.5 w-3.5 text-[#E5B84B]" /> Kejetia
                  </button>
                  <button
                    type="button"
                    onClick={() => { focusMapCoord(layout.mega.airport.x, layout.mega.airport.z, 56); setShowToolsModal(false); }}
                    className="btn-press flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-xs font-bold uppercase text-zinc-100 hover:border-amber-400/45"
                  >
                    <Plane className="h-3.5 w-3.5 text-[#E5B84B]" /> Airport
                  </button>
                  <button
                    type="button"
                    onClick={() => { focusMapCoord(layout.mega.harbour.x, layout.mega.harbour.z, 44); setShowToolsModal(false); }}
                    className="btn-press flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-xs font-bold uppercase text-zinc-100 hover:border-amber-400/45"
                  >
                    <Anchor className="h-3.5 w-3.5 text-[#E5B84B]" /> Port
                  </button>
                  <button
                    type="button"
                    onClick={() => { focusMapCoord(layout.mega.trainStation.x, layout.mega.trainStation.z, 34); setShowToolsModal(false); }}
                    className="btn-press flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-xs font-bold uppercase text-zinc-100 hover:border-amber-400/45"
                  >
                    <TrainFront className="h-3.5 w-3.5 text-[#E5B84B]" /> Rail
                  </button>
                  <button
                    type="button"
                    onClick={() => { handleFocusPrisonYard(); setShowToolsModal(false); }}
                    className="btn-press flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-xs font-bold uppercase text-zinc-100 hover:border-amber-400/45"
                    data-testid="map-focus-prison-btn"
                  >
                    <Shield className="h-3.5 w-3.5 text-[#E5B84B]" /> Prison
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
      {showPinsDrawer && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#05070B]/80 px-3 sm:px-4 touch-pan-y overscroll-contain"
          style={{paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))", paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",}}
          data-testid="map-pins-drawer"
          onClick={() => setShowPinsDrawer(false)}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Map Pins & Locations"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-amber-400/25 bg-[#0D121B] text-zinc-100 shadow-[0_28px_72px_rgba(0,0,0,0.82)] max-h-[84dvh]"
          >
            <div className="comic-dark flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#121824] px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin className="h-4 w-4 shrink-0 text-[#E5B84B]" />
                <div className="min-w-0">
                  <h3 className="font-display text-base font-extrabold uppercase tracking-[0.1em] text-[#E5B84B] truncate leading-tight">Map Pins ({pinDirectoryItems.length})</h3>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{readyPins.length} Actionable · Locate or Open</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPinsDrawer(false)}
                className="btn-press flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] text-zinc-200 hover:border-amber-400/45 hover:text-[#E5B84B]"
                aria-label="Close map pins"
                data-testid="close-map-pins-btn"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="shrink-0 border-b border-white/10 bg-[#0A0E16] p-3.5 space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  value={pinSearch}
                  onChange={(e) => setPinSearch(e.target.value)}
                  placeholder="Find plot, operation, big man, lady, heist, or rival..."
                  data-testid="map-pins-search"
                  className="w-full rounded-xl border border-white/12 bg-[#121824] py-2.5 pl-9 pr-9 text-xs font-semibold text-zinc-100 placeholder:text-zinc-500 focus:border-[#E5B84B] focus:outline-none"
                />
                {pinSearch && (
                  <button
                    type="button"
                    onClick={() => setPinSearch("")}
                    aria-label="Clear search"
                    className="btn-press absolute right-1.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
                {[
                  { id: "all", label: "All" },
                  { id: "ready", label: `Ready (${readyPins.length})` },
                  { id: "plots", label: "Plots" },
                  { id: "ops", label: "Operations" },
                  { id: "bigmen", label: "Big Men" },
                  { id: "dating", label: "Dating" },
                  { id: "heists", label: "Heists" },
                  { id: "rivals", label: "Rivals" },
                ].map((f) => {
                  const active = pinFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPinFilter(f.id)}
                      className={`btn-press h-7 shrink-0 rounded-lg border px-2.5 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                        active
                          ? "border-amber-300/60 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] text-[#090B10]"
                          : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-amber-400/40"
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-3 space-y-2">
              {filteredDirectoryPins.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5 text-center space-y-2">
                  <div className="font-display text-sm font-bold uppercase text-zinc-200">No Matching Pins</div>
                  <p className="text-xs text-zinc-400">Clear your filter or unlock more plots to reveal new districts.</p>
                  <button
                    type="button"
                    onClick={() => {setPinSearch(""); setPinFilter("all");}}
                    className="btn-press rounded-lg border border-amber-200/45 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] px-3.5 py-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#090B10]"
                  >
                    Show All Pins
                  </button>
                </div>
              ) : (
                filteredDirectoryPins.map((entry) => {
                  const IconComp = entry.Icon || MapPin;
                  return (
                    <div
                      key={entry.dirKey}
                      data-testid={`map-pin-row-${entry.dirKey}`}
                      className={`flex items-center justify-between gap-2 rounded-xl border bg-[#121824] p-2.5 transition-colors ${entry.isReady ? "border-emerald-500/45" : "border-white/10 hover:border-white/20"}`}
                    >
                      <button type="button" onClick={() => handleFlyToPin(entry)} title="Fly camera to pin on 3D map" className="btn-press flex min-w-0 flex-1 items-center gap-2.5 text-left" >
                        {entry.persona ? (
                          <div
                            className="comic-dark flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border p-[2px]"
                            style={{
                              backgroundColor: entry.category === "bigmen" ? "rgba(8, 28, 22, 0.94)" : entry.category === "dating" ? "rgba(38, 12, 28, 0.94)" : "rgba(38, 10, 12, 0.94)",
                              borderColor: entry.category === "bigmen" ? "#10B981" : entry.category === "dating" ? "#F472B6" : "#EF4444",
                            }}
                          >
                            <Portrait look={entry.persona.look} gender={entry.persona.gender} size={30} className="!rounded-md !border-0 !shadow-none !bg-[#141A24]" title={entry.persona.name} />
                          </div>
                        ) : (
                          <div className="comic-dark flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-[#171F2E]">
                            <IconComp className={`h-4 w-4 ${entry.accentText || "text-[#E5B84B]"}`} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-xs font-extrabold uppercase tracking-wide text-zinc-100 truncate">{entry.name}</span>
                            {entry.badgeText && (
                              <span
                                className={`shrink-0 rounded border border-white/10 px-1.5 py-px font-mono text-[8.5px] font-bold uppercase ${
                                  entry.badgeTone === "emerald"
                                    ? "bg-emerald-500/20 text-emerald-300"
                                    : entry.badgeTone === "rose"
                                    ? "bg-rose-500/20 text-rose-300"
                                    : entry.badgeTone === "sky" ? "bg-sky-500/20 text-sky-300" : entry.badgeTone === "amber" ? "bg-amber-500/20 text-amber-300" : "bg-zinc-700/40 text-zinc-300"
                                }`}
                              >
                                {entry.badgeText}
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[11px] text-zinc-400">{entry.subtitle}</div>
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleFlyToPin(entry)}
                          aria-label={`Locate ${entry.name}`}
                          title="Fly to pin on 3D map"
                          className="btn-press flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#0B0F17] text-zinc-200 hover:border-amber-400/50 hover:text-[#E5B84B]"
                        >
                          <Crosshair className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDirectoryPin(entry)}
                          aria-label={`Open ${entry.name}`}
                          title="Open location"
                          className="btn-press flex h-9 items-center gap-1 rounded-lg border border-amber-200/45 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] px-3 font-display text-[11px] font-extrabold uppercase tracking-wider text-[#090B10] hover:brightness-105"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
      {isFS && !cinemaMode && (
        <div className="comic-dark pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 hidden sm:flex items-center gap-3 rounded-xl border border-amber-400/25 bg-[#0D121B]/95 px-4 py-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.6)] text-[11px] font-mono tabular-nums">
          <span className="text-zinc-300">Clean <b className="text-emerald-400 font-bold"><AnimatedCedi value={p?.clean || 0} mode="fmt" /></b></span>
          <span className="text-zinc-600">|</span>
          <span className="text-zinc-300">Dirty <b className="text-[#E5B84B] font-bold"><AnimatedCedi value={p?.dirty || 0} mode="fmt" /></b></span>
          <span className="text-zinc-600">|</span>
          <span className="text-zinc-300">Heat <b className="text-rose-400 font-bold">{p?.heat || 0}%</b></span>
        </div>
      )}
      <div
        className="absolute right-2.5 top-2.5 z-20 flex items-center gap-1"
        style={isFS ? {top: "calc(0.625rem + env(safe-area-inset-top, 0px))", right: "calc(0.625rem + env(safe-area-inset-right, 0px))",} : undefined}
      >
        {cinemaMode ? (
          <button
            type="button"
            title="Exit Cinema View (H)"
            aria-label="Exit Cinema View"
            onClick={() => setCinemaMode(false)}
            data-testid="map-cinema-toggle-btn"
            className="btn-press flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/40 bg-[#0D121B]/92 px-3 font-display text-xs font-extrabold uppercase tracking-[0.12em] text-[#E5B84B] shadow-[0_12px_30px_rgba(0,0,0,0.65)] hover:bg-[#161E2C]"
          >
            <Eye className="h-3.5 w-3.5 shrink-0" />
            <span>Show HUD</span>
          </button>
        ) : (
        <div className="comic-dark flex items-center gap-0.5 rounded-xl border border-amber-400/25 bg-[#0D121B]/95 p-1 shadow-[0_12px_30px_rgba(0,0,0,0.55)]">
          <button
            type="button"
            title={`Browse Map Pins${readyPins.length > 0 ? ` (${readyPins.length} Ready)` : ""}`}
            aria-label="Browse Map Pins"
            onClick={() => setShowPinsDrawer(true)}
            data-testid="map-pins-btn"
            className="btn-press relative flex h-8 w-8 items-center justify-center rounded-lg text-[#E5B84B] hover:bg-white/10 transition-colors"
          >
            <MapPin className="h-4 w-4 shrink-0" />
            {readyPins.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-400 px-1 font-mono text-[9px] font-black leading-none text-[#07130d] tabular-nums">
                {readyPins.length}
              </span>
            )}
          </button>
          <button
            type="button"
            title={showPinLabels ? "Hide Pin Labels" : "Show Pin Labels"}
            aria-label={showPinLabels ? "Hide Pin Labels" : "Show Pin Labels"}
            onClick={() => setShowPinLabels((v) => !v)}
            data-testid="map-pin-labels-toggle-btn"
            className={`btn-press flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              showPinLabels ? "bg-[#E5B84B] text-[#090B10]" : "text-pink-300 hover:bg-white/10"
            }`}
          >
            <Tag className="h-4 w-4 shrink-0" />
          </button>
          <div className="hidden sm:flex items-center gap-0.5 border-l border-white/10 pl-0.5">
            <button
              type="button"
              title="Zoom In (+)"
              aria-label="Zoom In"
              onClick={() => handleZoom(true)}
              data-testid="map-zoom-in-btn"
              className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-emerald-300 hover:bg-white/10 transition-colors"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              title="Zoom Out (-)"
              aria-label="Zoom Out"
              onClick={() => handleZoom(false)}
              data-testid="map-zoom-out-btn"
              className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-sky-300 hover:bg-white/10 transition-colors"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              title="Rotate Left (Q)"
              aria-label="Rotate Left"
              onClick={() => handleRotate(false)}
              data-testid="map-rotate-left-btn"
              className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-zinc-200 hover:bg-white/10 hover:text-[#E5B84B] transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              title="Rotate Right (E)"
              aria-label="Rotate Right"
              onClick={() => handleRotate(true)}
              data-testid="map-rotate-right-btn"
              className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-zinc-200 hover:bg-white/10 hover:text-[#E5B84B] transition-colors"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            title="Map Tools & Landmarks"
            aria-label="Map Tools"
            onClick={() => setShowToolsModal(true)}
            data-testid="map-tools-btn"
            className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-violet-300 hover:bg-white/10 transition-colors"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Reset Map Orientation (Home)"
            aria-label="Reset Map Orientation"
            onClick={handleReset}
            data-testid="map-reset-btn"
            className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-cyan-300 hover:bg-white/10 transition-colors"
          >
            <Compass className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Cinema View — Hide Map HUD (H)"
            aria-label="Cinema View"
            onClick={() => setCinemaMode(true)}
            data-testid="map-cinema-toggle-btn"
            className="btn-press flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-[#E5B84B] transition-colors"
          >
            <EyeOff className="h-4 w-4" />
          </button>
        </div>
        )}
      </div>
      {!cinemaMode && (
      <div
        className={`pointer-events-none absolute left-1.5 z-40 bottom-1.5 flex flex-col gap-1.5 ${isFS ? "right-1.5" : "right-1.5 sm:right-[20.5rem]"}`}
        style={{bottom: "calc(0.5rem + env(safe-area-inset-bottom, 0px))",}}
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
      >
        {selectedLotInfo ? (
          <div className="comic-dark pointer-events-auto flex items-center justify-between gap-2.5 rounded-xl border border-amber-400/30 bg-[#0D121B]/95 px-3 py-2 shadow-[0_16px_40px_rgba(0,0,0,0.65)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div style={{ backgroundColor: selectedLotInfo.color }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow font-display font-extrabold text-xs" >
                {selectedLotInfo.kind === "land" ? (<Flame className="h-4 w-4" />) : (<Building2 className="h-4 w-4" />)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-sm uppercase tracking-wider text-zinc-100 font-extrabold truncate">{selectedLotInfo.name}</span>
                  {selectedLotInfo.state === "locked" && (
                    <span className="flex items-center gap-0.5 rounded-md bg-red-950/70 border border-red-500/40 px-1.5 py-0.5 text-[10px] font-bold text-red-200 uppercase"><Lock className="h-3 w-3" /> Locked</span>
                  )}
                  {selectedLotInfo.state === "empty" && (<span className="rounded-md bg-amber-950/70 border border-amber-500/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 uppercase"> Vacant </span>)}
                  {selectedLotInfo.state === "building" && (
                    <span className="flex items-center gap-0.5 rounded-md bg-yellow-950/70 border border-yellow-500/40 px-1.5 py-0.5 text-[10px] font-bold text-yellow-200 uppercase">
                      <Hammer className="h-3 w-3" /> Building
                    </span>
                  )}
                  {selectedLotInfo.state === "built" && (<span className="rounded-md bg-emerald-950/70 border border-emerald-500/40 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200 uppercase"> Active </span>)}
                </div>
                <div className="text-[11px] text-zinc-300 truncate">
                  {selectedLotInfo.state === "locked" && "Locked Plot"}
                  {selectedLotInfo.state === "empty" && "Ready to Build"}
                  {selectedLotInfo.state === "building" && "Under Construction"}
                  {selectedLotInfo.state === "built" &&
                    (selectedLotInfo.kind === "land" ? `${selectedLotInfo.businessName} · ${selectedLotInfo.cond ?? 100}% Condition` : `${selectedLotInfo.businessName} · LV ${selectedLotInfo.level}`)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handlePick({ kind: selectedLotInfo.kind, id: selectedLotInfo.id })}
                className="btn-press flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-200/45 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] px-3.5 py-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#090B10] shadow-sm hover:brightness-105"
              >
                <span> {selectedLotInfo.state === "locked" ? "Unlock" : selectedLotInfo.state === "empty" ? "Build" : "Manage"} </span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Deselect lot"
                onClick={() => onPick && onPick(null)}
                className="btn-press flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:bg-white/10 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : selectedHoodObj ? (
          <Suspense fallback={null}>
            <WorldSimHoodInspectorBridge
              hood={selectedHoodObj}
              rep={Math.max(0, Math.min(100, Number(gangReputationMap?.[selectedHoodObj.id] ?? selectedHoodObj.defaultRep)))}
              fallbackWorldSim={p?.worldSim || null}
              landmarksInHood={landmarksByHood[selectedHoodObj.id] || []}
              turfPinsCount={turfPinsCountByZone[selectedHoodObj.id] || 0}
              isTurfPinsFiltered={turfPinsFilterId === selectedHoodObj.id}
              onToggleTurfPins={(h) => {setTurfPinsFilterId((prev) => (prev === h.id ? null : h.id)); focusMapCoord(h.center[0], h.center[1], 48);}}
              p={p}
              highestUnlockedChapter={highestUnlockedChapter}
              onAction={handleTurfWarAction3D}
              onSimAction={handleWorldSimAction3D}
              onFocusHood={(h) => focusMapCoord(h.center[0], h.center[1], 48)}
              onFocusLandmark={(lm) => focusMapCoord(lm.x, lm.z, 18)}
              onOpenMapTab={handlePick}
              onPickPlot={(plotIdx) => handlePick({ kind: "land", id: plotIdx })}
              onClose={() => setSelectedHoodId(null)}
            />
          </Suspense>
        ) : null}
      </div>
      )}
      {wardenDialogueOpen && (
        <Suspense fallback={null}>
          <WardenDialogueModal
            open={wardenDialogueOpen}
            isInsidePrisonZone={isInsidePrisonZone}
            questMap={insideQuestMap}
            shiftBlindspotActive={Date.now() < shiftBlindspotUntil}
            onClose={() => setWardenDialogueOpen(false)}
            onUnlockQuest={handleUnlockInsideQuest}
            onClaimQuest={handleClaimInsideQuest}
            onActivateBlindspot={handleActivateShiftBlindspot}
            onFocusQuestTarget={handleFocusInsideQuestTarget}
            onFocusPrisonYard={handleFocusPrisonYard}
          />
        </Suspense>
      )}
      {modalBuilding && (
        <Suspense fallback={null}>
          <BuildingFunctionsModal
            building={modalBuilding}
            isZoomedInside={Boolean(modalBuilding && activeZoomZoneId === modalBuilding.id)}
            onClose={() => setBuildingModalId(null)}
            onZoomIntoBuilding={handleZoomIntoBuilding}
            onZoomOut={handleZoomOutCity}
            onRunFunction={handleRunBuildingFunction}
            renderPlotUI={renderPlotUI}
          />
        </Suspense>
      )}
      {selectedHeistMarker && (
        <Suspense fallback={null}>
          <HeistMapPreviewModal marker={selectedHeistMarker} now={now} onClose={() => setSelectedHeistId(null)} onPlanHeist={handlePlanHeistFromMap} onZoomToBuilding={handleZoomToHeistBuilding} />
        </Suspense>
      )}
    </div>
  );
}, (prev, next) => {
  if (
    prev.p !== next.p || prev.d !== next.d || prev.selected !== next.selected || prev.height !== next.height || prev.isFullscreen !== next.isFullscreen || prev.onPick !== next.onPick ||
    prev.onPedInspectChange !== next.onPedInspectChange ||
    prev.onToggleFullscreen !== next.onToggleFullscreen ||
    prev.onOpenAllPlots !== next.onOpenAllPlots ||
    prev.renderPlotUI !== next.renderPlotUI ||
    prev.onBuildingModalChange !== next.onBuildingModalChange ||
    prev.suspended !== next.suspended
  ) {return false;}
  return Math.floor((prev.now || 0) / 10) === Math.floor((next.now || 0) / 10);
});
function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {hash = (hash << 5) - hash + str.charCodeAt(i); hash |= 0;}
  return hash;
}
export default City3D;
