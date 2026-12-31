import { memo, useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGame } from "../../store/game";
import { isHoodPlotOpened } from "../../engine/fogLock";
import { RIVALS } from "../../data/gameData";
import { EMPIRE_33_TURFS, getObuasiTerrainHeight } from "./ObuasiMapData";
export const ZONE_TIER_META = {
  1: {
    tier: 1,
    shortBadge: "T1 SLUM",
    tierLabel: "Tier 1 · Lowland Slum & Shanty Quarter",
    roadTierLabel: "Tier 1 Road · Red Laterite & Unpaved Shanty Track",
    architectureLabel: "Corrugated zinc shanties, wood-smoke kiosks, scrap compounds",
    color: "#d97706",
  },
  2: {
    tier: 2,
    shortBadge: "T2 WORKER",
    tierLabel: "Tier 2 · Working-Class Market & Mining Hub",
    roadTierLabel: "Tier 2 Road · Weathered District Asphalt & Drainage Curbs",
    architectureLabel: "Bustling trade stalls, trotro depots, Obuasi pit headframes & workshops",
    color: "#38bdf8",
  },
  3: {
    tier: 3,
    shortBadge: "T3 CIVIC",
    tierLabel: "Tier 3 · Commercial, Civic & Harbour District",
    roadTierLabel: "Tier 3 Road · Paved Commercial Avenue & Marked Lanes",
    architectureLabel: "Mid-rise commercial plazas, deepwater gantry docks & estate blocks",
    color: "#a855f7",
  },
  4: {
    tier: 4,
    shortBadge: "T4 ELITE",
    tierLabel: "Tier 4 · Sovereign, Diplomatic & Executive Ridge",
    roadTierLabel: "Tier 4 Road · Polished Granite Boulevard & Gold Median",
    architectureLabel: "Glass towers, diplomatic chanceries, manicured villas & monument plazas",
    color: "#eab308",
  },
};
const ZONE_ARCHETYPE_BY_NUM = {
  1: { archetype: "industrial", soundscape: "Nsawam Gatehouse Sirens & Armory Yard" },
  2: { archetype: "transit", soundscape: "Northern Toll Weighbridge & Highway Approach" },
  3: { archetype: "transit", soundscape: "Kotoka Glidepath & North Rail Cut" },
  4: { archetype: "residential", soundscape: "Achimota Forest Canopy & Broadcast Dish" },
  5: { archetype: "industrial", soundscape: "Highland Mine Hoist & Summit Wind" },
  6: { archetype: "residential", soundscape: "Aburi Executive Gardens & Ridge Wind" },
  7: { archetype: "residential", soundscape: "Pokuase Greenhouses & Cocoa Valley" },
  8: { archetype: "industrial", soundscape: "North Ring Tanker Pumps & Synthesis Vents" },
  9: { archetype: "transit", soundscape: "Kotoka West Cargo Containers & Saddle Mine" },
  10: { archetype: "industrial", soundscape: "Minerals Smelter Hum & Runway Roar" },
  11: { archetype: "residential", soundscape: "Royal Golf Greens & VIP Rotor Wash" },
  12: { archetype: "transit", soundscape: "West Ashanti Ridge & Encrypted Microwave Links" },
  13: { archetype: "industrial", soundscape: "Kaneshie Electronics Arcade & Data Switching" },
  14: { archetype: "industrial", soundscape: "Apex Pit Crushers, Forge Anvils & Zongo Murmur" },
  15: { archetype: "market", soundscape: "Concert Arena Echo, Mega Choir & Civic Plaza" },
  16: { archetype: "transit", soundscape: "Accra Street Racing Engines & Tower Breeze" },
  17: { archetype: "industrial", soundscape: "SecTech Bells, Cocoa Presses & Lab Venting" },
  18: { archetype: "coastal", soundscape: "West Marsh Frogs, Cold Store & Fuel Pumps" },
  19: { archetype: "market", soundscape: "Makola Market Chatter & Bottling Line" },
  20: { archetype: "transit", soundscape: "Central Rail Crossing, Farm Pumps & Foundry" },
  21: { archetype: "market", soundscape: "High Street Treasury, Trotros & Market Hum" },
  22: { archetype: "market", soundscape: "Osu Oxford Strip, Highlife Studio & Lounge" },
  23: { archetype: "market", soundscape: "Casino Chips, Boutique Doors & BOST Tankers" },
  24: { archetype: "coastal", soundscape: "Labadi Breaking Surf & Studio Floodlights" },
  25: { archetype: "residential", soundscape: "Stadium Crowd Roar & Cathedral Bells" },
  26: { archetype: "coastal", soundscape: "Chorkor Peak Wind & Dry-Port Berth Cranes" },
  27: { archetype: "transit", soundscape: "Kejetia Lorry Horns & Wetland Breeze" },
  28: { archetype: "industrial", soundscape: "Sakumono Silo Conveyors & Export Yard" },
  29: { archetype: "coastal", soundscape: "Iron Throne Cliff Surf & Diplomatic Silence" },
  30: { archetype: "coastal", soundscape: "Pra River Barge Engines & Jamestown Pier" },
  31: { archetype: "industrial", soundscape: "South Rail Freight & Bullion Trade Hall" },
  32: { archetype: "coastal", soundscape: "Tema Deepwater Gantries & Labone Bank" },
  33: { archetype: "industrial", soundscape: "SE Escarpment Foghorn & Container Cartel" },
};
const RAW_ISLAND_DISTRICTS_13 = [
  { id: "dist_1", index: 1, name: "High Street & Osu Sovereign", shortName: "HIGH ST & OSU", tagline: "Central High Street, Home Base & Osu Oxford Strip", zoneIds: ["zone_21", "zone_22"] },
  { id: "dist_2", index: 2, name: "Makola, Rail West & Marsh", shortName: "MAKOLA & RAIL", tagline: "Makola Market, Central Rail & West Marsh", zoneIds: ["zone_18", "zone_19", "zone_20"] },
  { id: "dist_3", index: 3, name: "Civic Basin & Apex Pit", shortName: "CIVIC & APEX", tagline: "Concert Arena, Mega Church & Apex Gold Mine", zoneIds: ["zone_14", "zone_15"] },
  { id: "dist_4", index: 4, name: "Chorkor & Kejetia Hub", shortName: "CHORKOR & KEJETIA", tagline: "Dry-Port Berth & Kejetia Grand Lorry Park", zoneIds: ["zone_26", "zone_27"] },
  { id: "dist_5", index: 5, name: "Kaneshie Industrial & Cyber", shortName: "KANESHIE IND.", tagline: "Electronics Row, Technical Vault & West Pass", zoneIds: ["zone_12", "zone_13"] },
  { id: "dist_6", index: 6, name: "East Ridge Racing & SecTech", shortName: "RACING & SECTECH", tagline: "Street Circuit, Campus & Chem Synthesis", zoneIds: ["zone_16", "zone_17"] },
  { id: "dist_7", index: 7, name: "Eastern Hub & Sakumono", shortName: "EASTERN HUB", tagline: "Underground Casino, Export Yards & X-Studio", zoneIds: ["zone_23", "zone_28"] },
  { id: "dist_8", index: 8, name: "Sukura Stadium & Labadi West", shortName: "SUKURA & LABADI", tagline: "Community Stadium, Coast & Labadi X-Studio", zoneIds: ["zone_24", "zone_25"] },
  { id: "dist_9", index: 9, name: "Tema Harbour & Escarpment", shortName: "TEMA HARBOUR", tagline: "Deepwater Harbour, Labone Bank & Container Cartel", zoneIds: ["zone_32", "zone_33"] },
  { id: "dist_10", index: 10, name: "Iron Throne & Jamestown Creek", shortName: "IRON & JAMESTOWN", tagline: "Big Man Overlook, Pra River Barge & Trade Hub", zoneIds: ["zone_29", "zone_30", "zone_31"] },
  { id: "dist_11", index: 11, name: "Nsawam, Aburi & Pokuase", shortName: "NSAWAM & ABURI", tagline: "Nsawam Prison, Aburi Ridge & Cocoa Valley", zoneIds: ["zone_1", "zone_6", "zone_7"] },
  { id: "dist_12", index: 12, name: "Kotoka & Volta Highlands", shortName: "KOTOKA & VOLTA", tagline: "North Toll, Tanker Terrace & Kotoka West", zoneIds: ["zone_2", "zone_3", "zone_8", "zone_9"] },
  { id: "dist_13", index: 13, name: "Achimota, Golf & Sanso", shortName: "SANSO & GOLF", tagline: "Achimota Sanctuary, Golf Heliport & Summit Mine", zoneIds: ["zone_4", "zone_5", "zone_10", "zone_11"] },
];
const ZONE_TO_DISTRICT_ID = {};
RAW_ISLAND_DISTRICTS_13.forEach((d) => {d.zoneIds.forEach((zid) => {ZONE_TO_DISTRICT_ID[zid] = d.id;});});
export const SYNDICATE_ZONE_ASSIGNMENTS = {
  zone_30: { rivalId: "kpakpa", color: "#ef4444" },       // Jamestown Colonial Coast & Pier -> Kpakpa Crew
  zone_31: { rivalId: "coastal", color: "#06b6d4" },      // Tutuka Estuary & Smokehouse Bay -> Coastal Smugglers
  zone_14: { rivalId: "lions", color: "#f97316" },        // Nima Zongo Shanty Corridor -> Zongo Lions
  zone_21: { rivalId: "nima", color: "#e11d48" },         // Central High Street (Turf 01) -> Nima Black Stars
  zone_22: { rivalId: "silk", color: "#ec4899" },         // Osu Oxford & Cantonments Strip -> Osu Silk Syndicate
  zone_6:  { rivalId: "cantonments", color: "#a855f7" },  // Aburi Hill Executive Estates -> Cantonments Cartel
  zone_27: { rivalId: "kings", color: "#eab308" },        // Kejetia Grand Terminal & Casino -> Junction Kings
  zone_10: { rivalId: "ashanti", color: "#f59e0b" },      // Obuasi Apex Open-Pit Gold Mine -> Ashanti Vipers
  zone_19: { rivalId: "circle", color: "#3b82f6" },       // Makola Grand Central Market -> Circle Phone Mafia
  zone_23: { rivalId: "spintex", color: "#10b981" },      // Ashaiman Railside & Spintex Yard -> Spintex Speedsters
  zone_33: { rivalId: "tema", color: "#dc2626" },         // Tema Deepwater Harbour & Port -> Tema Container Cartel
};
const RIVAL_BY_ID = Object.fromEntries((RIVALS || []).map((r) => [r.id, r]));
export const SYNDICATE_BY_ZONE_ID = Object.fromEntries(
  Object.entries(SYNDICATE_ZONE_ASSIGNMENTS)
    .map(([zoneId, meta]) => {
      const rival = RIVAL_BY_ID[meta.rivalId];
      if (!rival) return null;
      return [zoneId, {...rival, zoneId, color: meta.color,},];
    })
    .filter(Boolean)
);
export const HOOD_TERRITORIES_3D = Array.from({ length: 33 }, (_, i) => {
  const num = i + 1;
  const zoneInfo = EMPIRE_33_TURFS[i] || {
    name: `Sector ${String(num).padStart(2, "0")}`,
    shortName: `S${String(num).padStart(2, "0")}`,
    tagline: "Strategic Territory",
    parentDistrictId: "makola",
    box: [-55, -5, -24, 0],
    tier: 2,
    landmarkFeature: "Strategic Syndicate Sector",
  };
  const archInfo = ZONE_ARCHETYPE_BY_NUM[num] || ZONE_ARCHETYPE_BY_NUM[1];
  const tierMeta = ZONE_TIER_META[zoneInfo.tier] || ZONE_TIER_META[2];
  const [minX, maxX, minZ, maxZ] = zoneInfo.box;
  const colors = ["#eab308", "#a855f7", "#ef4444", "#3b82f6", "#ec4899", "#10b981", "#f97316", "#06b6d4"];
  const factions = ["Gold Coast Cartel", "Zongo Lions", "Iron Axle Union", "Harbour Wolves", "Neon Syndicate", "Black Star Sovereign", "Viper Dock Crew", "Atlantic Tide Kings"];
  const zoneId = `zone_${num}`;
  const assignedSyndicate = SYNDICATE_BY_ZONE_ID[zoneId] || null;
  return {
    id: zoneId,
    zoneNumber: zoneInfo.zoneNumber || num,
    districtId: ZONE_TO_DISTRICT_ID[zoneId] || "dist_1",
    parentDistrictId: zoneInfo.parentDistrictId,
    archetype: archInfo.archetype,
    soundscape: archInfo.soundscape,
    tier: tierMeta.tier,
    tierShortBadge: tierMeta.shortBadge,
    tierLabel: tierMeta.tierLabel,
    roadTierLabel: tierMeta.roadTierLabel,
    architectureLabel: tierMeta.architectureLabel,
    tierColor: tierMeta.color,
    landmarkFeature: zoneInfo.landmarkFeature,
    name: zoneInfo.name,
    shortName: zoneInfo.shortName,
    tagline: zoneInfo.tagline,
    syndicate: assignedSyndicate,
    defaultFaction: assignedSyndicate ? assignedSyndicate.name : factions[i % factions.length],
    factionColor: assignedSyndicate ? assignedSyndicate.color : colors[i % colors.length],
    defaultRep: 35 + (num % 35),
    heistBonusLabel: `+${(num % 5) + 3 + tierMeta.tier}% Territorial Yield & Muscle Cut`,
    perkDesc: assignedSyndicate
      ? `Home turf stronghold of ${assignedSyndicate.name} (Boss: ${assignedSyndicate.boss} · ${assignedSyndicate.bloc}).`
      : `Secures vital district safehouse defenses and local syndicate influence.`,
    minX,
    maxX,
    minZ,
    maxZ,
    center: [(minX + maxX) * 0.5, (minZ + maxZ) * 0.5],
    poly: [[minX, minZ], [maxX, minZ], [maxX, maxZ], [minX, maxZ],],
  };
});
export const RIVAL_SYNDICATE_TURFS = HOOD_TERRITORIES_3D.filter((h) => Boolean(h.syndicate)).map((h) => ({
  rival: h.syndicate,
  zoneId: h.id,
  zoneName: h.name,
  shortName: h.shortName,
  x: h.center[0],
  z: h.center[1],
  color: h.syndicate.color,
}));
export function isPointInDistrictIsland(x, z, district, pad = 0) {
  if (!district) return true;
  const b = district.bounds;
  if (x < b.minX - pad || x > b.maxX + pad || z < b.minZ - pad || z > b.maxZ + pad) return false;
  const boxes = district.turfBoxes;
  if (!boxes || boxes.length <= 1) return true;
  for (let i = 0; i < boxes.length; i++) {const tb = boxes[i]; if (x >= tb[0] - pad && x <= tb[1] + pad && z >= tb[2] - pad && z <= tb[3] + pad) {return true;}}
  return false;
}
export function pointInHoodPoly(x, z, poly) {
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
export function getHoodStatus(rep) {
  if (rep >= 75) return { label: "LOCKED DOWN", color: "#34d399", tint: "#10b981" };
  if (rep >= 50) return { label: "SYNDICATE TURF", color: "#facc15", tint: "#eab308" };
  if (rep >= 32) return { label: "CONTESTED", color: "#fb923c", tint: "#f97316" };
  return { label: "RIVAL HELD", color: "#f87171", tint: "#ef4444" };
}
export function resolveControllerColor(dist, worldSim, fallbackColor) {
  if (!dist) return fallbackColor;
  if (dist.controllerId === "player") return "#10b981";
  if (dist.controllerId === "neutral") return "#94a3b8";
  const don = worldSim?.rivalDons?.[dist.controllerId];
  return don?.color || fallbackColor;
}
function buildHoodGeometries(poly) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [px, pz] of poly) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
  }
  const segX = 6;
  const segZ = 6;
  const fillPos = [];
  const fillIdx = [];
  for (let iz = 0; iz <= segZ; iz++) {
    const vz = iz / segZ;
    const pz = minZ + (maxZ - minZ) * vz;
    for (let ix = 0; ix <= segX; ix++) {
      const vx = ix / segX;
      const px = minX + (maxX - minX) * vx;
      const py = getObuasiTerrainHeight(px, pz) + 0.14;
      fillPos.push(px, py, pz);
    }
  }
  const stride = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      fillIdx.push(a, c, b, b, c, d);
    }
  }
  const fillGeo = new THREE.BufferGeometry();
  fillGeo.setAttribute("position", new THREE.Float32BufferAttribute(fillPos, 3));
  fillGeo.setIndex(fillIdx);
  fillGeo.computeVertexNormals();
  const edgeSteps = 10;
  const borderPts = [];
  const ribbonPos = [];
  const ribbonIdx = [];
  let v = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i];
    const [x1, z1] = poly[(i + 1) % poly.length];
    for (let s = 0; s < edgeSteps; s++) {
      const t0 = s / edgeSteps;
      const t1 = (s + 1) / edgeSteps;
      const ax = x0 + (x1 - x0) * t0;
      const az = z0 + (z1 - z0) * t0;
      const bx = x0 + (x1 - x0) * t1;
      const bz = z0 + (z1 - z0) * t1;
      const ay = getObuasiTerrainHeight(ax, az);
      const by = getObuasiTerrainHeight(bx, bz);
      borderPts.push(ax, ay + 0.28, az, bx, by + 0.28, bz);
      ribbonPos.push(ax, ay + 0.12, az, bx, by + 0.12, bz, bx, by + 0.62, bz, ax, ay + 0.62, az);
      ribbonIdx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      v += 4;
    }
  }
  const borderGeo = new THREE.BufferGeometry();
  borderGeo.setAttribute("position", new THREE.Float32BufferAttribute(borderPts, 3));
  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute("position", new THREE.Float32BufferAttribute(ribbonPos, 3));
  ribbonGeo.setIndex(ribbonIdx);
  ribbonGeo.computeVertexNormals();
  return { fillGeo, borderGeo, ribbonGeo };
}
const _pulseBase = new THREE.Color();
const _pulseWarn = new THREE.Color("#ef4444");
const _pulseAmber = new THREE.Color("#f59e0b");
export const TurfMap3DSceneLayer = memo(function TurfMap3DSceneLayer({
  mode = "borders", // "off" | "borders" | "full"
  selectedHoodId,
  onSelectHood,
  gangReputationMap = {},
  worldSim = null,
  playerPlots = null,
  zoomTier = "mid",
  badgeRefs,
  activeDistrictId = null,
}) {
  const projVec = useMemo(() => new THREE.Vector3(), []);
  const fillMatRefs = useRef({});
  const ribbonMatRefs = useRef({});
  const visibleTerritories = useMemo(() => {
    const base = activeDistrictId ? HOOD_TERRITORIES_3D.filter((h) => h.districtId === activeDistrictId) : HOOD_TERRITORIES_3D;
    return base.map((h) => ({...h, ...buildHoodGeometries(h.poly),}));
  }, [activeDistrictId]);
  useEffect(() => {
    return () => {
      visibleTerritories.forEach((t) => {
        t.fillGeo.dispose();
        t.borderGeo.dispose();
        t.ribbonGeo.dispose();
      });
    };
  }, [visibleTerritories]);
  useFrame(({ camera, gl, clock }) => {
    if (mode === "off") return;
    const t = clock.getElapsedTime();
    const pulseWave = 0.5 + 0.5 * Math.sin(t * 4.5);
    const liveSim = useGame.getState().worldSim || worldSim;
    const livePlots = Array.isArray(playerPlots) ? playerPlots : useGame.getState().player?.player_plots;
    for (let i = 0; i < visibleTerritories.length; i++) {
      const hood = visibleTerritories[i];
      const isLocked = Array.isArray(livePlots) ? !isHoodPlotOpened(hood.id, livePlots) : false;
      const dist = !isLocked ? (liveSim?.districts?.[hood.id] || liveSim?.districts?.[hood.parentDistrictId]) : null;
      const isSelected = selectedHoodId === hood.id;
      const baseCol = isLocked ? "#334155" : dist ? resolveControllerColor(dist, liveSim, hood.factionColor) : hood.factionColor;
      const fillMat = fillMatRefs.current[hood.id];
      const ribbonMat = ribbonMatRefs.current[hood.id];
      const highHeat = !isLocked && !!dist && (dist.isLockdown || dist.heat >= 75);
      if (fillMat) {
        const baseOp = isLocked ? (isSelected ? 0.16 : 0.04) : isSelected ? 0.28 : mode === "full" ? 0.17 : 0.06;
        if (highHeat) {
          _pulseBase.set(baseCol);
          const warnColor = dist.isLockdown ? _pulseWarn : _pulseAmber;
          fillMat.color.copy(_pulseBase).lerp(warnColor, 0.45 + pulseWave * 0.45);
          fillMat.opacity = baseOp + 0.08 + pulseWave * 0.14;
        } else {fillMat.color.set(baseCol); fillMat.opacity = baseOp;}
      }
      if (ribbonMat) {
        if (highHeat && !isSelected) {ribbonMat.color.copy(dist.isLockdown ? _pulseWarn : _pulseAmber); ribbonMat.opacity = 0.22 + pulseWave * 0.28;} else {ribbonMat.color.set(isSelected ? "#fde047" : isLocked ? "#475569" : baseCol); ribbonMat.opacity = isLocked ? (isSelected ? 0.28 : 0.06) : isSelected ? 0.36 : mode === "full" ? 0.18 : 0.11;}
      }
    }
    if (mode === "off" || !badgeRefs?.current) return;
    const w = gl.domElement.clientWidth;
    const h = gl.domElement.clientHeight;
    if (!w || !h) return;
    const isFar = zoomTier === "far";
    for (let i = 0; i < visibleTerritories.length; i++) {
      const hood = visibleTerritories[i];
      const el = badgeRefs.current[hood.id];
      if (!el) continue;
      if (isFar) {if (el.style.opacity !== "0") {el.style.opacity = "0"; el.style.pointerEvents = "none";} continue;}
      projVec.set(hood.center[0], 2.2, hood.center[1]).project(camera);
      if (projVec.z > 1 || projVec.z < -1 || Math.abs(projVec.x) > 1.08 || Math.abs(projVec.y) > 1.08) {if (el.style.opacity !== "0") {el.style.opacity = "0"; el.style.pointerEvents = "none";} continue;}
      const px = (projVec.x * 0.5 + 0.5) * w;
      const py = (-projVec.y * 0.5 + 0.5) * h;
      if (el.style.opacity !== "1") {el.style.opacity = "1"; el.style.pointerEvents = "auto";}
      if (Math.abs((el._lx ?? -999) - px) > 0.5 || Math.abs((el._ly ?? -999) - py) > 0.5) {
        el._lx = px;
        el._ly = py;
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
    }
  });
  if (mode === "off") return null;
  return (
    <group name="Accra3DTurfOverlay">
      {visibleTerritories.map((hood) => {
        const isLocked = Array.isArray(playerPlots) ? !isHoodPlotOpened(hood.id, playerPlots) : false;
        const rep = isLocked ? 0 : Math.max(0, Math.min(100, Number(gangReputationMap?.[hood.id] ?? hood.defaultRep)));
        const isSelected = selectedHoodId === hood.id;
        const fillOpacity = isLocked ? (isSelected ? 0.16 : 0.04) : isSelected ? 0.28 : mode === "full" ? 0.17 : 0.06;
        const status = getHoodStatus(rep);
        const dist = !isLocked ? (worldSim?.districts?.[hood.id] || worldSim?.districts?.[hood.parentDistrictId]) : null;
        const col = isLocked ? "#334155" : dist ? resolveControllerColor(dist, worldSim, hood.factionColor) : rep >= 50 ? status.tint : hood.factionColor;
        return (
          <group key={hood.id}>
            <mesh
              geometry={hood.fillGeo}
              position={[0, isSelected ? 0.092 : 0.084, 0]}
              onClick={(e) => {
                if ((e.delta || 0) > 14) return;
                e.stopPropagation();
                onSelectHood && onSelectHood(hood.id);
              }}
            >
              <meshBasicMaterial
                ref={(m) => {if (m) fillMatRefs.current[hood.id] = m; else delete fillMatRefs.current[hood.id];}}
                color={col}
                transparent
                opacity={fillOpacity}
                depthWrite={false}
                polygonOffset
                polygonOffsetFactor={-1}
              />
            </mesh>
            <lineSegments geometry={hood.borderGeo}> <lineBasicMaterial color={isSelected ? "#fde047" : col} transparent opacity={isSelected ? 0.98 : mode === "full" ? 0.85 : 0.72} /> </lineSegments>
            <mesh geometry={hood.ribbonGeo}>
              <meshBasicMaterial
                ref={(m) => {if (m) ribbonMatRefs.current[hood.id] = m; else delete ribbonMatRefs.current[hood.id];}}
                color={isSelected ? "#fde047" : col}
                transparent
                opacity={isSelected ? 0.34 : mode === "full" ? 0.18 : 0.11}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
});
export const WorldSimTurfSceneBridge = memo(function WorldSimTurfSceneBridge({mode, selectedHoodId, onSelectHood, gangReputationMap, fallbackWorldSim, zoomTier, badgeRefs, activeDistrictId = null,}) {
  const worldSim = useGame((s) => s.worldSim || fallbackWorldSim || null);
  const playerPlots = useGame((s) => s.player?.player_plots || null);
  return (
    <TurfMap3DSceneLayer
      mode={mode}
      selectedHoodId={selectedHoodId}
      onSelectHood={onSelectHood}
      gangReputationMap={gangReputationMap}
      worldSim={worldSim}
      playerPlots={playerPlots}
      zoomTier={zoomTier}
      badgeRefs={badgeRefs}
      activeDistrictId={activeDistrictId}
    />
  );
});
export const WorldSimHoodBadgesOverlay = memo(function WorldSimHoodBadgesOverlay() {return null;});
