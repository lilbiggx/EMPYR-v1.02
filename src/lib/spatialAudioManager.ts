export type SpatialOneShotKey = "car_passby" | "horn_trotro" | "harbour_ship" | "siren_accra";
export type ZoneAcousticArchetype = "market" | "industrial" | "coastal" | "residential" | "transit" | "wildlife" | "lake";
interface SpatialOneShotOptions {
  bus?: "ambient" | "sfx";
  gain?: number;
  rate?: number;
  pan?: number;
  panTo?: number;
  reverb?: number;
  lowpassHz?: number;
}
interface SpatialAudioHost {
  getContext: () => AudioContext | null;
  getAmbientBus: () => GainNode | null;
  getReverbSend: () => GainNode | null;
  isAmbientPlaybackAllowed: () => boolean;
  playOneShot: (key: SpatialOneShotKey, opts?: SpatialOneShotOptions) => void;
}
export interface SpatialZoneTelemetry {
  oceanProximity: number;
  marketProximity: number;
  trafficProximity: number;
  industrialProximity?: number;
  residentialProximity?: number;
  wildlifeProximity?: number;
  lakeProximity?: number;
  nearestLandmark: string;
  activeZoneId?: string;
  activeZoneName?: string;
  zoneArchetype?: ZoneAcousticArchetype;
  soundscapeLabel?: string;
  weatherReactionLabel?: string;
}
interface AcousticAnchor {
  id: string;
  label: string;
  kind: "market" | "traffic" | "harbour" | "police" | "industrial" | "residential" | "wildlife" | "lake";
  x: number;
  z: number;
  radius: number;
  weight: number;
}
interface ZoneAcousticSpec {
  id: string;
  zoneNumber: number;
  name: string;
  archetype: ZoneAcousticArchetype;
  box: [number, number, number, number];
  soundscapeBase: string;
}
const ZONE_ACOUSTIC_SPECS: ZoneAcousticSpec[] = [
  { id: "zone_volta_lake", zoneNumber: 34, name: "Volta Dam & Artificial Lake", archetype: "lake", box: [-69, -18, -150, -108], soundscapeBase: "Lake Songbirds, Shoreline Ripples & Dam Spillway" },
  { id: "zone_wildlife_reserve", zoneNumber: 35, name: "Mole-Kakum Wildlife Reserve", archetype: "wildlife", box: [110, 162, -154, -110], soundscapeBase: "Savanna Wildlife Calls, Acacia Wind & Bush Chorus" },
  { id: "zone_1", zoneNumber: 1, name: "Tutuka Red Dust Station", archetype: "market", box: [-55, -5, -24, 0], soundscapeBase: "Shantytown Market & Trotro Station Hum" },
  { id: "zone_2", zoneNumber: 2, name: "Abofu Junction Trench", archetype: "transit", box: [-55, -5, -70, -24], soundscapeBase: "Alleyway Generator & Junction Traffic" },
  { id: "zone_3", zoneNumber: 3, name: "Ring Road Central Corridor", archetype: "transit", box: [-55, -5, -116, -70], soundscapeBase: "Metropolitan Bypass Engine Flow" },
  { id: "zone_4", zoneNumber: 4, name: "Circle Overpass Expressway", archetype: "market", box: [-55, -5, -162, -116], soundscapeBase: "Bustling Terminal & Hawker Swarm" },
  { id: "zone_5", zoneNumber: 5, name: "Makola Central Market", archetype: "market", box: [-126, -55, -162, -116], soundscapeBase: "Dense Bullion Stalls & Trader Chatter" },
  { id: "zone_6", zoneNumber: 6, name: "Nima Zongo Highway", archetype: "transit", box: [-126, -55, -116, -70], soundscapeBase: "Zongo Motorway & Okada Exhaust" },
  { id: "zone_7", zoneNumber: 7, name: "Kaneshie First Curve", archetype: "market", box: [-126, -55, -70, -24], soundscapeBase: "Overpass Market & Freight Loading" },
  { id: "zone_8", zoneNumber: 8, name: "Dansoman Estate Outskirts", archetype: "residential", box: [-126, -55, -24, 0], soundscapeBase: "Quiet Villa Courtyards & Evening Breeze" },
  { id: "zone_9", zoneNumber: 9, name: "Labadi Atlantic Beach Road", archetype: "coastal", box: [-182, -126, -24, 0], soundscapeBase: "Atlantic Rolling Surf & Palm Wind" },
  { id: "zone_10", zoneNumber: 10, name: "Spintex Industrial Corridor", archetype: "industrial", box: [-182, -126, -70, -24], soundscapeBase: "Quiet Warehouse Turbines & Freight Yard" },
  { id: "zone_11", zoneNumber: 11, name: "Achimota Forest Edge", archetype: "residential", box: [-182, -126, -116, -70], soundscapeBase: "Deep Forest Canopy & Cicada Shimmer" },
  { id: "zone_12", zoneNumber: 12, name: "Kanda Police Broadcast Belt", archetype: "transit", box: [-182, -126, -162, -116], soundscapeBase: "Radio Mast Hum & Patrol Corridor" },
  { id: "zone_13", zoneNumber: 13, name: "Independence Arch Plaza", archetype: "coastal", box: [-182, -126, 0, 52], soundscapeBase: "Open Sea Wind & Monument Echo" },
  { id: "zone_14", zoneNumber: 14, name: "Cantonments Embassy Ridge", archetype: "residential", box: [-126, -55, 0, 52], soundscapeBase: "Hushed Diplomatic Gardens & Tree Wind" },
  { id: "zone_15", zoneNumber: 15, name: "Labone Nightspot Strip", archetype: "market", box: [-55, -5, 0, 52], soundscapeBase: "Evening Lounge Murmur & Curbside Bustle" },
  { id: "zone_16", zoneNumber: 16, name: "Airport Residential Enclave", archetype: "residential", box: [-5, 68, 12, 52], soundscapeBase: "Quiet Compound Hedges & Distant Turbine" },
  { id: "zone_17", zoneNumber: 17, name: "Legon Campus Ridge", archetype: "residential", box: [68, 185, 12, 52], soundscapeBase: "Hilltop Avenue Canopy & Quiet Air" },
  { id: "zone_18", zoneNumber: 18, name: "Tesano Residential Boulevard", archetype: "residential", box: [82, 185, -24, 12], soundscapeBase: "Suburban Shade Trees & Calm Streets" },
  { id: "zone_19", zoneNumber: 19, name: "Kisseman Backstreet Shacks", archetype: "residential", box: [82, 185, -92, -24], soundscapeBase: "Backstreet Courtyard Murmur & Wind" },
  { id: "zone_20", zoneNumber: 20, name: "Kokomlemle Drainage Trench", archetype: "transit", box: [82, 185, -162, -92], soundscapeBase: "Culvert Water Flow & Crossroads Hum" },
  { id: "zone_21", zoneNumber: 21, name: "Adabraka Commercial Strip", archetype: "market", box: [55, 82, -162, -92], soundscapeBase: "Forex Arcade Chatter & Street Hawkers" },
  { id: "zone_22", zoneNumber: 22, name: "Tudu Hardware & Spare Parts", archetype: "industrial", box: [55, 82, -92, -24], soundscapeBase: "Quiet Machine Lathe & Spare-Part Workshops" },
  { id: "zone_23", zoneNumber: 23, name: "James Town Fishing Harbour", archetype: "coastal", box: [55, 82, -24, 12], soundscapeBase: "Harbour Swell, Canoe Rigging & Sea Spray" },
  { id: "zone_24", zoneNumber: 24, name: "Chorkor Coastal Shoreline", archetype: "coastal", box: [-5, 55, -162, -92], soundscapeBase: "Smokehouse Coastline & Breaking Waves" },
  { id: "zone_25", zoneNumber: 25, name: "Agbogbloshie Metal Scrap Yard", archetype: "industrial", box: [-5, 55, -92, -24], soundscapeBase: "Scrap Foundry Drone & Smelting Furnaces" },
  { id: "zone_26", zoneNumber: 26, name: "Tema Deepwater Harbour Gate", archetype: "industrial", box: [-5, 55, -24, 12], soundscapeBase: "Gantry Crane Hydraulics & Bonded Yard Hum" },
  { id: "zone_27", zoneNumber: 27, name: "Ashaiman Quarters Hub", archetype: "market", box: [-38, 38, 52, 74], soundscapeBase: "Railway Siding Market & Yard Bustle" },
  { id: "zone_28", zoneNumber: 28, name: "Sakumono Wetlands Track", archetype: "coastal", box: [38, 102, 52, 74], soundscapeBase: "Lagoon Reeds, Marsh Wind & Distant Surf" },
  { id: "zone_29", zoneNumber: 29, name: "Kpong River Crossing", archetype: "coastal", box: [102, 185, 52, 74], soundscapeBase: "Spillway Current & Ferry Slipway Wash" },
  { id: "zone_30", zoneNumber: 30, name: "Nsawam Highway Tollway", archetype: "transit", box: [-182, -38, 52, 74], soundscapeBase: "Long-Haul Diesel Idling & Tollway Breeze" },
  { id: "zone_31", zoneNumber: 31, name: "Obuasi Main Pit Head", archetype: "industrial", box: [-50, 50, 74, 96], soundscapeBase: "Deep-Shaft Ore Crusher & Hoist Winding Hum" },
  { id: "zone_32", zoneNumber: 32, name: "Sanso Gold Valley Ridge", archetype: "industrial", box: [50, 185, 74, 96], soundscapeBase: "Alluvial Sluice Pumps & Valley Generator" },
  { id: "zone_33", zoneNumber: 33, name: "Iron Throne Sovereign Overlook", archetype: "residential", box: [-182, -50, 74, 96], soundscapeBase: "High Summit Wind & Sovereign Citadel Quiet" },
];
const ACCRA_ACOUSTIC_ANCHORS: AcousticAnchor[] = [
  { id: "makola", label: "Makola Central Market", kind: "market", x: -75.0, z: -120.0, radius: 46, weight: 1.0 },
  { id: "circle", label: "Circle Overpass Expressway", kind: "market", x: -25.0, z: -120.0, radius: 44, weight: 0.96 },
  { id: "kaneshie", label: "Kaneshie First Curve", kind: "market", x: -75.0, z: -40.0, radius: 44, weight: 0.92 },
  { id: "adabraka", label: "Adabraka Commercial Strip", kind: "market", x: 55.0, z: -110.0, radius: 38, weight: 0.9 },
  { id: "tutuka", label: "Tutuka Red Dust Station", kind: "market", x: -25.0, z: -10.0, radius: 38, weight: 0.88 },
  { id: "labone", label: "Labone Nightspot Strip", kind: "market", x: -25.0, z: 24.0, radius: 38, weight: 0.84 },
  { id: "spintex", label: "Spintex Industrial Corridor", kind: "industrial", x: -124.0, z: -40.0, radius: 48, weight: 1.0 },
  { id: "agbogbloshie", label: "Agbogbloshie Metal Scrap Yard", kind: "industrial", x: 20.0, z: -50.0, radius: 46, weight: 0.96 },
  { id: "tudu", label: "Tudu Hardware & Spare Parts", kind: "industrial", x: 55.0, z: -50.0, radius: 40, weight: 0.88 },
  { id: "tema_gate", label: "Tema Deepwater Harbour Gate", kind: "industrial", x: 20.0, z: -5.0, radius: 44, weight: 0.94 },
  { id: "pit_head", label: "Obuasi Main Pit Head", kind: "industrial", x: 0.0, z: 76.0, radius: 52, weight: 1.0 },
  { id: "sanso_ridge", label: "Sanso Gold Valley Ridge", kind: "industrial", x: 89.0, z: 76.0, radius: 52, weight: 0.92 },
  { id: "ring_road", label: "Ring Road Central Corridor", kind: "traffic", x: -25.0, z: -80.0, radius: 46, weight: 0.94 },
  { id: "abofu", label: "Abofu Junction Trench", kind: "traffic", x: -25.0, z: -40.0, radius: 42, weight: 0.86 },
  { id: "nima_zongo", label: "Nima Zongo Highway", kind: "traffic", x: -75.0, z: -80.0, radius: 46, weight: 0.92 },
  { id: "nsawam", label: "Nsawam Highway Tollway", kind: "traffic", x: -87.0, z: 57.0, radius: 48, weight: 0.88 },
  { id: "labadi_coast", label: "Labadi Atlantic Beach Road", kind: "harbour", x: -124.0, z: -10.0, radius: 54, weight: 0.95 },
  { id: "jamestown_pier", label: "James Town Fishing Harbour", kind: "harbour", x: 55.0, z: -5.0, radius: 50, weight: 0.92 },
  { id: "chorkor_coast", label: "Chorkor Coastal Shoreline", kind: "harbour", x: 20.0, z: -110.0, radius: 50, weight: 0.88 },
  { id: "achimota", label: "Achimota Forest Edge", kind: "residential", x: -124.0, z: -80.0, radius: 48, weight: 0.95 },
  { id: "cantonments", label: "Cantonments Embassy Ridge", kind: "residential", x: -75.0, z: 24.0, radius: 46, weight: 0.92 },
  { id: "legon_hill", label: "Legon Campus Ridge", kind: "residential", x: 96.0, z: 29.0, radius: 52, weight: 0.92 },
  { id: "iron_throne", label: "Iron Throne Sovereign Overlook", kind: "residential", x: -92.0, z: 76.0, radius: 52, weight: 0.95 },
  { id: "kanda_police", label: "Kanda Police Broadcast Belt", kind: "police", x: -124.0, z: -120.0, radius: 52, weight: 1.0 },
  { id: "volta_artificial_lake", label: "Volta Artificial Lake", kind: "lake", x: -43.5, z: -131.0, radius: 58, weight: 1.32 },
  { id: "volta_dam_spillway", label: "Volta Hydroelectric Dam", kind: "lake", x: -43.5, z: -112.0, radius: 44, weight: 1.15 },
  { id: "mole_wildlife_reserve", label: "Mole-Kakum Wildlife Reserve", kind: "wildlife", x: 135.0, z: -132.0, radius: 60, weight: 1.35 },
  { id: "mole_watering_hole", label: "Reserve Oasis Watering Hole", kind: "wildlife", x: 141.0, z: -136.0, radius: 44, weight: 1.18 },
];
function clamp(v: number, min: number, max: number): number {return Math.max(min, Math.min(max, v));}
function randRange(min: number, max: number): number {return min + Math.random() * (max - min);}
function resolveZoneAtPoint(x: number, z: number): ZoneAcousticSpec {
  for (let i = 0; i < ZONE_ACOUSTIC_SPECS.length; i++) {
    const zSpec = ZONE_ACOUSTIC_SPECS[i];
    const [minX, maxX, minZ, maxZ] = zSpec.box;
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {return zSpec;}
  }
  let best = ZONE_ACOUSTIC_SPECS[0];
  let bestDist = Infinity;
  for (let i = 0; i < ZONE_ACOUSTIC_SPECS.length; i++) {
    const zSpec = ZONE_ACOUSTIC_SPECS[i];
    const cx = (zSpec.box[0] + zSpec.box[1]) * 0.5;
    const cz = (zSpec.box[2] + zSpec.box[3]) * 0.5;
    const d = Math.hypot(x - cx, z - cz);
    if (d < bestDist) {bestDist = d; best = zSpec;}
  }
  return best;
}
function resolveZoneClimateCycle(zoneNumber: number, globalWeather: string, nowSec = Math.floor(Date.now() / 1000)): {
  climateId: "tropical_rain" | "monsoon_squall" | "harmattan_heat" | "equatorial_heat";
  isRaining: boolean;
  isSquall: boolean;
  isHarmattan: boolean;
  weatherReactionLabel: string;
} {
  if (globalWeather === "thunderstorm") {return {climateId: "monsoon_squall", isRaining: true, isSquall: true, isHarmattan: false, weatherReactionLabel: "Squall Downpour · Tin-awning rain muffling & surf surge",};}
  if (globalWeather === "rain") {return {climateId: "tropical_rain", isRaining: true, isSquall: false, isHarmattan: false, weatherReactionLabel: "Tropical Rain · Wet asphalt sheen & sheltered street echoes",};}
  if (globalWeather === "drizzle") {return {climateId: "tropical_rain", isRaining: true, isSquall: false, isHarmattan: false, weatherReactionLabel: "Light Showers · Soft iron-roof patter & damp street acoustics",};}
  if (globalWeather === "dust_storm") {return {climateId: "harmattan_heat", isRaining: false, isSquall: false, isHarmattan: true, weatherReactionLabel: "Dust Squall · Howling Saharan trade-wind gusts & dry grit",};}
  if (globalWeather === "harmattan") {return {climateId: "harmattan_heat", isRaining: false, isSquall: false, isHarmattan: true, weatherReactionLabel: "Harmattan Haze · Dry trade-wind whistle & crisp midday acoustics",};}
  if (globalWeather === "coastal_breeze") {return {climateId: "equatorial_heat", isRaining: false, isSquall: false, isHarmattan: false, weatherReactionLabel: "Gulf Breeze · Fresh Atlantic wind rustle & bright coastal echoes",};}
  if (globalWeather === "fog") {return {climateId: "equatorial_heat", isRaining: false, isSquall: false, isHarmattan: false, weatherReactionLabel: "Coastal Mist · Muffled marine air & distant harbour horns",};}
  if (globalWeather === "overcast") {return {climateId: "equatorial_heat", isRaining: false, isSquall: false, isHarmattan: false, weatherReactionLabel: "Monsoon Overcast · Heavy pre-rain calm & resonant street acoustics",};}
  if (globalWeather === "humid_heat") {return {climateId: "equatorial_heat", isRaining: false, isSquall: false, isHarmattan: false, weatherReactionLabel: "Sultry Heatwave · Dense humid air & lively thermal cicada hum",};}
  if (globalWeather === "rainbow_clearing") {return {climateId: "equatorial_heat", isRaining: false, isSquall: false, isHarmattan: false, weatherReactionLabel: "After-Rain Glow · Dripping eaves, wet asphalt & bright sunbreak",};}
  if (globalWeather === "partly_cloudy" || globalWeather === "clear") {
    return {climateId: "equatorial_heat", isRaining: false, isSquall: false, isHarmattan: false, weatherReactionLabel: globalWeather === "partly_cloudy" ? "Trade Clouds · Open street acoustics & shifting shadow breeze" : "Equatorial Sun · Open street acoustics & warm thermal cicada hum",};
  }
  const phase = ((nowSec / 180) + zoneNumber * 0.42) % 4;
  if (phase < 1.0) {return {climateId: "tropical_rain", isRaining: true, isSquall: false, isHarmattan: false, weatherReactionLabel: "Localized Monsoon Shower · Awning rain patters & dampened street noise",};}
  if (phase < 2.2) {return {climateId: "harmattan_heat", isRaining: false, isSquall: false, isHarmattan: true, weatherReactionLabel: "Harmattan Dust Wind · Dry trade-wind whistle & crisp midday acoustics",};}
  return {climateId: "equatorial_heat", isRaining: false, isSquall: false, isHarmattan: false, weatherReactionLabel: "Blazing Dry Heat · Open street acoustics & warm thermal cicada hum",};
}
function computeCoastProximity(x: number, z: number): {dist: number; coastX: number; coastZ: number;} {
  const dSouth = Math.max(0, 62 - z);
  const dEast = Math.max(0, 126 - x);
  const dWest = Math.max(0, x + 126);
  const dNorth = Math.max(0, z + 118);
  let dist = dSouth;
  let coastX = x;
  let coastZ = 66;
  if (dEast < dist) {
    dist = dEast;
    coastX = 132;
    coastZ = z;
  }
  if (dWest < dist) {
    dist = dWest;
    coastX = -132;
    coastZ = z;
  }
  if (dNorth < dist) {
    dist = dNorth;
    coastX = x;
    coastZ = -124;
  }
  return { dist, coastX, coastZ };
}
function createOceanWavesBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const dur = 7.5;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  const tau = Math.PI * 2;
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let brown = 0;
    let lpFoam = 0;
    const phaseOffset = ch * 0.65;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const w = Math.random() * 2 - 1;
      brown = clamp(brown * 0.985 + w * 0.085, -1, 1);
      lpFoam = lpFoam * 0.78 + w * 0.22;
      const swell1 = 0.5 + 0.5 * Math.sin((tau * t) / dur + phaseOffset);
      const swell2 = 0.5 + 0.5 * Math.sin((tau * 2 * t) / dur + 1.3 - phaseOffset * 0.5);
      const crest = Math.pow(swell1, 2.2) * 0.65 + Math.pow(swell2, 2.8) * 0.45;
      const foamWash = Math.pow(swell1, 4.0) * 0.22 + Math.pow(swell2, 4.5) * 0.16;
      data[i] = clamp(brown * (0.28 + crest * 0.58) + lpFoam * foamWash, -0.92, 0.92);
    }
  }
  return buf;
}
function createMarketMurmurBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const dur = 6.0;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  const tau = Math.PI * 2;
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0;
    let voiceLp = 0;
    let voiceHp = 0;
    let prev = 0;
    const chOff = ch * 1.15;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const white = Math.random() * 2 - 1;
      b0 = 0.996 * b0 + white * 0.04;
      b1 = 0.978 * b1 + white * 0.08;
      b2 = 0.910 * b2 + white * 0.14;
      const pink = (b0 + b1 + b2) * 0.65;
      voiceLp = voiceLp * 0.84 + pink * 0.16;
      voiceHp = 0.92 * (voiceHp + voiceLp - prev);
      prev = voiceLp;
      const cadenceA = 0.55 + 0.45 * Math.sin((tau * 3 * t) / dur + chOff);
      const cadenceB = 0.60 + 0.40 * Math.sin((tau * 7 * t) / dur + 2.1 - chOff);
      const cadenceC = 0.72 + 0.28 * Math.sin((tau * 13 * t) / dur + chOff * 0.7);
      const crowdBody = b0 * 0.35;
      const voices = voiceHp * 1.55 * cadenceA * cadenceB * cadenceC;
      data[i] = clamp(crowdBody + voices, -0.85, 0.85);
    }
  }
  return buf;
}
function createTrafficBedBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const dur = 5.0;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  const tau = Math.PI * 2;
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let lp1 = 0;
    let lp2 = 0;
    const ph = ch * 0.9;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const white = Math.random() * 2 - 1;
      lp1 = lp1 * 0.96 + white * 0.06;
      lp2 = lp2 * 0.91 + lp1 * 0.18;
      const flow = 0.7 + 0.3 * Math.sin((tau * 2 * t) / dur + ph);
      const engineHum = Math.sin(tau * 62 * t + ph) * 0.03 + Math.sin(tau * 94 * t) * 0.018;
      data[i] = clamp((lp2 * 2.1 + engineHum) * flow, -0.82, 0.82);
    }
  }
  return buf;
}
function createIndustrialDroneBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const dur = 6.0;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  const tau = Math.PI * 2;
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let airLp = 0;
    const ph = ch * 0.75;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const white = Math.random() * 2 - 1;
      airLp = airLp * 0.97 + white * 0.03;
      const gridHum = Math.sin(tau * 50 * t + ph * 0.3) * 0.11 + Math.sin(tau * 100 * t + ph) * 0.055 + Math.sin(tau * 150 * t) * 0.022;
      const pistonPulse = Math.pow(0.5 + 0.5 * Math.sin((tau * 6 * t) / dur + ph), 3.0);
      const ductRumble = airLp * (0.45 + 0.55 * pistonPulse);
      data[i] = clamp(gridHum + ductRumble * 0.75, -0.78, 0.78);
    }
  }
  return buf;
}
function createResidentialCanopyBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const dur = 6.0;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  const tau = Math.PI * 2;
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let leafLp = 0;
    const ph = ch * 1.1;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const white = Math.random() * 2 - 1;
      leafLp = leafLp * 0.94 + white * 0.06;
      const breezeSwell = 0.55 + 0.45 * Math.sin((tau * 2 * t) / dur + ph);
      const cicadaEnv = Math.pow(0.5 + 0.5 * Math.sin((tau * 3 * t) / dur - ph), 2.0);
      const cicada = (Math.sin(tau * 3840 * t + ph) * 0.032 + Math.sin(tau * 4260 * t) * 0.024) * cicadaEnv;
      data[i] = clamp(leafLp * breezeSwell * 0.42 + cicada, -0.72, 0.72);
    }
  }
  return buf;
}
function createWildlifeSavannaBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const dur = 6.5;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  const tau = Math.PI * 2;
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let windLp = 0;
    let grassLp = 0;
    const ph = ch * 1.35;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const white = Math.random() * 2 - 1;
      windLp = windLp * 0.985 + white * 0.03;
      grassLp = grassLp * 0.89 + white * 0.11;
      const gust = 0.45 + 0.55 * Math.sin((tau * t) / dur + ph) * (0.65 + 0.35 * Math.sin((tau * 3 * t) / dur - ph * 0.5));
      const cricketGate = Math.pow(0.5 + 0.5 * Math.sin((tau * 18 * t) / dur + ph), 3.0);
      const bushPulse = (Math.sin(tau * 4350 * t + ph) * 0.022 + Math.sin(tau * 4880 * t) * 0.016) * cricketGate;
      data[i] = clamp(windLp * (0.42 + gust * 0.45) + grassLp * 0.14 * gust + bushPulse, -0.76, 0.76);
    }
  }
  return buf;
}
function createLakeSpillwayBuffer(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate;
  const dur = 6.0;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(2, len, sr);
  const tau = Math.PI * 2;
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let waterLp = 0;
    let sprayLp = 0;
    const ph = ch * 0.95;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const white = Math.random() * 2 - 1;
      waterLp = waterLp * 0.955 + white * 0.065;
      sprayLp = sprayLp * 0.82 + white * 0.18;
      const lap1 = 0.5 + 0.5 * Math.sin((tau * 2 * t) / dur + ph);
      const lap2 = 0.5 + 0.5 * Math.sin((tau * 5 * t) / dur + 1.4 - ph);
      const spillFlow = 0.65 + 0.35 * Math.sin((tau * 3 * t) / dur + ph * 0.5);
      data[i] = clamp(waterLp * (0.48 + lap1 * 0.36) + sprayLp * (0.14 * spillFlow + 0.12 * lap2), -0.82, 0.82);
    }
  }
  return buf;
}
interface SpatialBedNode {
  source: AudioBufferSourceNode | null;
  filter: BiquadFilterNode;
  panner: StereoPannerNode | null;
  gain: GainNode;
}
class SpatialAudioManager {
  private host: SpatialAudioHost | null = null;
  private cachedCtx: AudioContext | null = null;
  private graphReady = false;
  private running = false;
  private oceanBed: SpatialBedNode | null = null;
  private marketBed: SpatialBedNode | null = null;
  private trafficBed: SpatialBedNode | null = null;
  private industrialBed: SpatialBedNode | null = null;
  private residentialBed: SpatialBedNode | null = null;
  private wildlifeBed: SpatialBedNode | null = null;
  private lakeBed: SpatialBedNode | null = null;
  private oceanBuf: AudioBuffer | null = null;
  private marketBuf: AudioBuffer | null = null;
  private trafficBuf: AudioBuffer | null = null;
  private industrialBuf: AudioBuffer | null = null;
  private residentialBuf: AudioBuffer | null = null;
  private wildlifeBuf: AudioBuffer | null = null;
  private lakeBuf: AudioBuffer | null = null;
  private listenerX = -25;
  private listenerZ = -10;
  private listenerHeight = 42;
  private camRightX = 1;
  private camRightZ = 0;
  private hour = 12;
  private weather = "clear";
  private cueTimer: ReturnType<typeof setTimeout> | null = null;
  private lastTelemetry: SpatialZoneTelemetry = {
    oceanProximity: 0,
    marketProximity: 0,
    trafficProximity: 0,
    industrialProximity: 0,
    residentialProximity: 0,
    wildlifeProximity: 0,
    lakeProximity: 0,
    nearestLandmark: "Tutuka Red Dust Station",
    activeZoneId: "zone_1",
    activeZoneName: "Tutuka Red Dust Station",
    zoneArchetype: "market",
    soundscapeLabel: "Shantytown Market & Trotro Station Hum",
    weatherReactionLabel: "Blazing Dry Heat · Open street acoustics",
  };
  attachHost(host: SpatialAudioHost): void {this.host = host;}
  private ensureGraph(): boolean {
    if (!this.host) return false;
    const c = this.host.getContext();
    const bus = this.host.getAmbientBus();
    if (!c || !bus) return false;
    if (this.cachedCtx === c && this.graphReady && this.oceanBed && this.marketBed && this.trafficBed && this.industrialBed && this.residentialBed && this.wildlifeBed && this.lakeBed) {return true;}
    if (this.cachedCtx !== c) {
      this.cachedCtx = c;
      this.oceanBuf = null;
      this.marketBuf = null;
      this.trafficBuf = null;
      this.industrialBuf = null;
      this.residentialBuf = null;
      this.wildlifeBuf = null;
      this.lakeBuf = null;
    }
    const createBed = (filterType: BiquadFilterType, freq: number, q = 0.8): SpatialBedNode => {
      const filter = c.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freq, c.currentTime);
      filter.Q.setValueAtTime(q, c.currentTime);
      let panner: StereoPannerNode | null = null;
      try {if (typeof c.createStereoPanner === "function") {panner = c.createStereoPanner(); panner.pan.setValueAtTime(0, c.currentTime);}} catch {panner = null;}
      const gain = c.createGain();
      gain.gain.setValueAtTime(0, c.currentTime);
      if (panner) {filter.connect(panner); panner.connect(gain);} else {filter.connect(gain);}
      gain.connect(bus);
      return { source: null, filter, panner, gain };
    };
    this.oceanBed = createBed("lowpass", 1200, 0.65);
    this.marketBed = createBed("bandpass", 920, 0.72);
    this.trafficBed = createBed("lowpass", 640, 0.6);
    this.industrialBed = createBed("lowpass", 420, 0.95);
    this.residentialBed = createBed("bandpass", 1650, 0.55);
    this.wildlifeBed = createBed("bandpass", 1450, 0.48);
    this.lakeBed = createBed("lowpass", 1480, 0.6);
    if (!this.oceanBuf) this.oceanBuf = createOceanWavesBuffer(c);
    if (!this.marketBuf) this.marketBuf = createMarketMurmurBuffer(c);
    if (!this.trafficBuf) this.trafficBuf = createTrafficBedBuffer(c);
    if (!this.industrialBuf) this.industrialBuf = createIndustrialDroneBuffer(c);
    if (!this.residentialBuf) this.residentialBuf = createResidentialCanopyBuffer(c);
    if (!this.wildlifeBuf) this.wildlifeBuf = createWildlifeSavannaBuffer(c);
    if (!this.lakeBuf) this.lakeBuf = createLakeSpillwayBuffer(c);
    this.graphReady = true;
    return true;
  }
  private startLoopOnBed(bed: SpatialBedNode | null, buf: AudioBuffer | null): void {
    if (!bed || !buf || bed.source || !this.host) return;
    const c = this.host.getContext();
    if (!c) return;
    try {
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(bed.filter);
      src.start(c.currentTime);
      bed.source = src;
    } catch {}
  }
  private stopLoopOnBed(bed: SpatialBedNode | null): void {
    if (!bed) return;
    if (bed.source) {
      const src = bed.source;
      bed.source = null;
      try {src.stop(); src.disconnect();} catch {}
    }
    const c = this.host?.getContext();
    if (c) {bed.gain.gain.setTargetAtTime(0, c.currentTime, 0.25);}
  }
  start(): void {
    if (!this.host || !this.host.isAmbientPlaybackAllowed()) return;
    if (!this.ensureGraph()) return;
    this.running = true;
    this.startLoopOnBed(this.oceanBed, this.oceanBuf);
    this.startLoopOnBed(this.marketBed, this.marketBuf);
    this.startLoopOnBed(this.trafficBed, this.trafficBuf);
    this.startLoopOnBed(this.industrialBed, this.industrialBuf);
    this.startLoopOnBed(this.residentialBed, this.residentialBuf);
    this.startLoopOnBed(this.wildlifeBed, this.wildlifeBuf);
    this.startLoopOnBed(this.lakeBed, this.lakeBuf);
    this.applySpatialMix();
    this.scheduleNextCue();
  }
  stop(): void {
    this.running = false;
    if (this.cueTimer) {clearTimeout(this.cueTimer); this.cueTimer = null;}
    this.stopLoopOnBed(this.oceanBed);
    this.stopLoopOnBed(this.marketBed);
    this.stopLoopOnBed(this.trafficBed);
    this.stopLoopOnBed(this.industrialBed);
    this.stopLoopOnBed(this.residentialBed);
    this.stopLoopOnBed(this.wildlifeBed);
    this.stopLoopOnBed(this.lakeBed);
  }
  updateListener(
    targetX: number,
    targetZ: number,
    camHeight: number,
    rightX: number,
    rightZ: number,
    hour: number,
    weather: string
  ): void {
    this.listenerX = Number.isFinite(targetX) ? targetX : 0;
    this.listenerZ = Number.isFinite(targetZ) ? targetZ : 0;
    this.listenerHeight = Number.isFinite(camHeight) ? camHeight : 42;
    const rLen = Math.hypot(rightX, rightZ) || 1;
    this.camRightX = rightX / rLen;
    this.camRightZ = rightZ / rLen;
    this.hour = ((hour % 24) + 24) % 24;
    this.weather = weather || "clear";
    if (!this.running && this.host?.isAmbientPlaybackAllowed()) {const c = this.host.getContext(); if (c && c.state === "running") {this.start(); return;}}
    if (this.running) {this.applySpatialMix();}
  }
  getTelemetry(): SpatialZoneTelemetry {return { ...this.lastTelemetry };}
  private computePan(srcX: number, srcZ: number): number {
    const dx = srcX - this.listenerX;
    const dz = srcZ - this.listenerZ;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.5) return 0;
    const dot = (dx * this.camRightX + dz * this.camRightZ) / Math.max(14, dist);
    return clamp(dot, -0.88, 0.88);
  }
  private applySpatialMix(): void {
    const activeZone = resolveZoneAtPoint(this.listenerX, this.listenerZ);
    const climate = resolveZoneClimateCycle(activeZone.zoneNumber, this.weather);
    if (!this.host || !this.graphReady) {
      this.lastTelemetry = {
        ...this.lastTelemetry,
        activeZoneId: activeZone.id,
        activeZoneName: activeZone.name,
        zoneArchetype: activeZone.archetype,
        soundscapeLabel: activeZone.soundscapeBase,
        weatherReactionLabel: climate.weatherReactionLabel,
      };
      return;
    }
    const c = this.host.getContext();
    if (!c) return;
    const now = c.currentTime;
    if (!this.host.isAmbientPlaybackAllowed()) {
      this.oceanBed?.gain.gain.setTargetAtTime(0, now, 0.25);
      this.marketBed?.gain.gain.setTargetAtTime(0, now, 0.25);
      this.trafficBed?.gain.gain.setTargetAtTime(0, now, 0.25);
      this.industrialBed?.gain.gain.setTargetAtTime(0, now, 0.25);
      this.residentialBed?.gain.gain.setTargetAtTime(0, now, 0.25);
      this.wildlifeBed?.gain.gain.setTargetAtTime(0, now, 0.25);
      this.lakeBed?.gain.gain.setTargetAtTime(0, now, 0.25);
      return;
    }
    const zoomDetail = clamp(1.18 - (this.listenerHeight - 14) / 145, 0.24, 1.0);
    const isRain = climate.isRaining;
    const isSquall = climate.isSquall;
    const isHarmattan = climate.isHarmattan;
    const h = this.hour;
    const isMarketPeak = h >= 6.5 && h <= 19.5;
    const marketTimeMult = isMarketPeak ? 1.0 : h >= 19.5 && h <= 22.5 ? 0.48 : 0.15;
    const trafficTimeMult = h >= 6.0 && h <= 21.0 ? 1.0 : 0.38;
    const arch = activeZone.archetype;
    const zoneMarketBoost = arch === "market" ? 0.35 : 0;
    const zoneIndustrialBoost = arch === "industrial" ? 0.45 : 0;
    const zoneCoastalBoost = arch === "coastal" ? 0.35 : 0;
    const zoneResidentialBoost = arch === "residential" ? 0.42 : 0;
    const zoneTransitBoost = arch === "transit" ? 0.35 : 0;
    const zoneWildlifeBoost = arch === "wildlife" ? 0.52 : 0;
    const zoneLakeBoost = arch === "lake" ? 0.52 : 0;
    const coast = computeCoastProximity(this.listenerX, this.listenerZ);
    const oceanProx = clamp(Math.max(zoneCoastalBoost, 1 / (1 + Math.pow(coast.dist / 38, 1.85))), 0, 1);
    const oceanPan = this.computePan(coast.coastX, coast.coastZ);
    const oceanWeatherMult = isSquall ? 0.42 : isRain ? 0.34 : 0.26;
    const oceanTargetGain = oceanProx * oceanWeatherMult * (0.55 + 0.45 * zoomDetail);
    const oceanCutoff = (isSquall ? 620 : 480) + oceanProx * 1250 * zoomDetail;
    if (this.oceanBed) {
      this.oceanBed.gain.gain.setTargetAtTime(oceanTargetGain, now, 0.45);
      this.oceanBed.filter.frequency.setTargetAtTime(oceanCutoff, now, 0.45);
      this.oceanBed.panner?.pan.setTargetAtTime(oceanPan, now, 0.35);
    }
    let bestMarketScore = zoneMarketBoost;
    let bestMarketAnchor: AcousticAnchor | null = null;
    let bestTrafficScore = zoneTransitBoost;
    let bestTrafficAnchor: AcousticAnchor | null = null;
    let bestIndustrialScore = zoneIndustrialBoost;
    let bestIndustrialAnchor: AcousticAnchor | null = null;
    let bestResidentialScore = zoneResidentialBoost;
    let bestResidentialAnchor: AcousticAnchor | null = null;
    let bestWildlifeScore = zoneWildlifeBoost;
    let bestWildlifeAnchor: AcousticAnchor | null = null;
    let bestLakeScore = zoneLakeBoost;
    let bestLakeAnchor: AcousticAnchor | null = null;
    let nearestLabel = activeZone.name;
    let nearestDist = Infinity;
    for (let i = 0; i < ACCRA_ACOUSTIC_ANCHORS.length; i++) {
      const a = ACCRA_ACOUSTIC_ANCHORS[i];
      const d = Math.hypot(a.x - this.listenerX, a.z - this.listenerZ);
      if (d < nearestDist) {nearestDist = d; nearestLabel = a.label;}
      const prox = (1 / (1 + Math.pow(d / a.radius, 2.0))) * a.weight;
      if (a.kind === "market" && prox > bestMarketScore) {bestMarketScore = prox; bestMarketAnchor = a;} else if (a.kind === "traffic" && prox > bestTrafficScore) {bestTrafficScore = prox; bestTrafficAnchor = a;} else if (a.kind === "industrial" && prox > bestIndustrialScore) {bestIndustrialScore = prox; bestIndustrialAnchor = a;} else if (a.kind === "residential" && prox > bestResidentialScore) {bestResidentialScore = prox; bestResidentialAnchor = a;} else if (a.kind === "wildlife" && prox > bestWildlifeScore) {bestWildlifeScore = prox; bestWildlifeAnchor = a;} else if (a.kind === "lake" && prox > bestLakeScore) {bestLakeScore = prox; bestLakeAnchor = a;}
    }
    const marketProx = clamp(bestMarketScore, 0, 1);
    const marketWeatherMult = isSquall ? 0.09 : isRain ? 0.13 : isHarmattan ? 0.22 : 0.26;
    const marketGain = marketProx * marketTimeMult * marketWeatherMult * zoomDetail;
    const marketPan = bestMarketAnchor ? this.computePan(bestMarketAnchor.x, bestMarketAnchor.z) : 0;
    const marketFreq = (isRain ? 480 : 640) + marketProx * (isRain ? 320 : 540);
    if (this.marketBed) {
      this.marketBed.gain.gain.setTargetAtTime(marketGain, now, 0.45);
      this.marketBed.filter.frequency.setTargetAtTime(marketFreq, now, 0.45);
      this.marketBed.panner?.pan.setTargetAtTime(marketPan, now, 0.35);
    }
    const trafficProx = clamp(bestTrafficScore, 0, 1);
    const trafficWeatherMult = isRain ? 0.19 : 0.16;
    const trafficGain = trafficProx * trafficTimeMult * trafficWeatherMult * zoomDetail;
    const trafficPan = bestTrafficAnchor ? this.computePan(bestTrafficAnchor.x, bestTrafficAnchor.z) : 0;
    const trafficFreq = (isRain ? 460 : 320) + trafficProx * (isRain ? 680 : 520);
    if (this.trafficBed) {
      this.trafficBed.gain.gain.setTargetAtTime(trafficGain, now, 0.45);
      this.trafficBed.filter.frequency.setTargetAtTime(trafficFreq, now, 0.45);
      this.trafficBed.panner?.pan.setTargetAtTime(trafficPan, now, 0.35);
    }
    const industrialProx = clamp(bestIndustrialScore, 0, 1);
    const industrialWeatherMult = isSquall ? 0.15 : isRain ? 0.18 : 0.22;
    const industrialGain = industrialProx * industrialWeatherMult * zoomDetail;
    const industrialPan = bestIndustrialAnchor ? this.computePan(bestIndustrialAnchor.x, bestIndustrialAnchor.z) : 0;
    const industrialFreq = (isRain ? 290 : 380) + industrialProx * (isHarmattan ? 360 : 280);
    if (this.industrialBed) {
      this.industrialBed.gain.gain.setTargetAtTime(industrialGain, now, 0.5);
      this.industrialBed.filter.frequency.setTargetAtTime(industrialFreq, now, 0.5);
      this.industrialBed.panner?.pan.setTargetAtTime(industrialPan, now, 0.4);
    }
    const residentialProx = clamp(bestResidentialScore, 0, 1);
    const residentialWeatherMult = isRain ? 0.12 : isHarmattan ? 0.20 : 0.24;
    const residentialGain = residentialProx * residentialWeatherMult * zoomDetail;
    const residentialPan = bestResidentialAnchor ? this.computePan(bestResidentialAnchor.x, bestResidentialAnchor.z) : 0;
    const residentialFreq = isRain ? 780 : 1680 + residentialProx * 620;
    if (this.residentialBed) {
      this.residentialBed.gain.gain.setTargetAtTime(residentialGain, now, 0.5);
      this.residentialBed.filter.frequency.setTargetAtTime(residentialFreq, now, 0.5);
      this.residentialBed.panner?.pan.setTargetAtTime(residentialPan, now, 0.4);
    }
    const wildlifeProx = clamp(bestWildlifeScore, 0, 1);
    const wildlifeWeatherMult = isSquall ? 0.16 : isRain ? 0.20 : 0.32;
    const wildlifeGain = wildlifeProx * wildlifeWeatherMult * (0.55 + 0.45 * zoomDetail);
    const wildlifePan = bestWildlifeAnchor ? this.computePan(bestWildlifeAnchor.x, bestWildlifeAnchor.z) : 0;
    const wildlifeFreq = isRain ? 950 : 1480 + wildlifeProx * 780;
    if (this.wildlifeBed) {
      this.wildlifeBed.gain.gain.setTargetAtTime(wildlifeGain, now, 0.45);
      this.wildlifeBed.filter.frequency.setTargetAtTime(wildlifeFreq, now, 0.45);
      this.wildlifeBed.panner?.pan.setTargetAtTime(wildlifePan, now, 0.35);
    }
    const lakeProx = clamp(bestLakeScore, 0, 1);
    const lakeWeatherMult = isSquall ? 0.36 : isRain ? 0.32 : 0.29;
    const lakeGain = lakeProx * lakeWeatherMult * (0.55 + 0.45 * zoomDetail);
    const lakePan = bestLakeAnchor ? this.computePan(bestLakeAnchor.x, bestLakeAnchor.z) : 0;
    const lakeFreq = (isRain ? 1100 : 1280) + lakeProx * 920;
    if (this.lakeBed) {
      this.lakeBed.gain.gain.setTargetAtTime(lakeGain, now, 0.45);
      this.lakeBed.filter.frequency.setTargetAtTime(lakeFreq, now, 0.45);
      this.lakeBed.panner?.pan.setTargetAtTime(lakePan, now, 0.35);
    }
    this.lastTelemetry = {
      oceanProximity: oceanProx,
      marketProximity: marketProx,
      trafficProximity: trafficProx,
      industrialProximity: industrialProx,
      residentialProximity: residentialProx,
      wildlifeProximity: wildlifeProx,
      lakeProximity: lakeProx,
      nearestLandmark: nearestLabel,
      activeZoneId: activeZone.id,
      activeZoneName: activeZone.name,
      zoneArchetype: activeZone.archetype,
      soundscapeLabel: activeZone.soundscapeBase,
      weatherReactionLabel: climate.weatherReactionLabel,
    };
  }
  triggerStreetEventAudioCue(archetype: ZoneAcousticArchetype, eventCategory: "vendor" | "traffic" | "weather" | "industrial"): void {
    if (!this.host || !this.host.isAmbientPlaybackAllowed()) return;
    const c = this.host.getContext();
    if (!c || c.state !== "running") return;
    const pan = randRange(-0.55, 0.55);
    if (eventCategory === "vendor" || archetype === "market") {this.playMarketMurmurBurst(pan, 0.65);} else if (eventCategory === "industrial" || archetype === "industrial") {this.playIndustrialAnvilPulse(pan, 0.55);} else if (archetype === "coastal") {this.playWaveCrashSwell(pan, 0.55);} else {const dir = Math.random() > 0.5 ? 1 : -1; this.host.playOneShot("car_passby", {bus: "ambient", gain: 0.14, rate: randRange(0.92, 1.08), pan: -dir * 0.45, panTo: dir * 0.45, reverb: 0.35, lowpassHz: 1950,});}
  }
  triggerNatureCue(kind: "wildlife" | "birds"): void {
    if (!this.host || !this.host.isAmbientPlaybackAllowed()) return;
    const c = this.host.getContext();
    if (!c) return;
    if (c.state === "suspended") {c.resume().catch(() => {});}
    const pan = randRange(-0.55, 0.55);
    if (kind === "birds") {this.playLakeBirdChirp(pan, 0.95); setTimeout(() => this.playLakeBirdChirp(clamp(-pan * 0.7, -0.75, 0.75), 0.72), 420);} else {
      const roll = Math.random();
      if (roll < 0.42) {this.playElephantTrumpet(pan, 0.9);} else if (roll < 0.76) {this.playLionRoar(pan, 0.92);} else {this.playSavannaBushBirdCall(pan, 0.95, this.hour >= 20 || this.hour < 5.5);}
    }
  }
  private scheduleNextCue(): void {
    if (this.cueTimer) {clearTimeout(this.cueTimer); this.cueTimer = null;}
    if (!this.running) return;
    const nearNature = (this.lastTelemetry.wildlifeProximity || 0) > 0.24 || (this.lastTelemetry.lakeProximity || 0) > 0.24;
    const isQuietNight = this.hour >= 23.0 || this.hour < 5.0;
    const delayMs = nearNature ? randRange(2100, 4400) : isQuietNight ? randRange(6500, 13000) : randRange(3800, 8800);
    this.cueTimer = setTimeout(() => {
      if (!this.running) return;
      this.triggerLocalizedCue();
      this.scheduleNextCue();
    }, delayMs);
  }
  private triggerLocalizedCue(): void {
    if (!this.host || !this.host.isAmbientPlaybackAllowed()) return;
    const c = this.host.getContext();
    if (!c || c.state !== "running") return;
    const zoomDetail = clamp(1.15 - (this.listenerHeight - 16) / 150, 0.25, 1.0);
    const activeZone = resolveZoneAtPoint(this.listenerX, this.listenerZ);
    const climate = resolveZoneClimateCycle(activeZone.zoneNumber, this.weather);
    const coast = computeCoastProximity(this.listenerX, this.listenerZ);
    const isNight = this.hour >= 19.5 || this.hour < 5.5;
    const candidates: Array<{anchor: AcousticAnchor; dist: number; score: number;}> = [];
    for (let i = 0; i < ACCRA_ACOUSTIC_ANCHORS.length; i++) {
      const a = ACCRA_ACOUSTIC_ANCHORS[i];
      const dist = Math.hypot(a.x - this.listenerX, a.z - this.listenerZ);
      const atten = 1 / (1 + Math.pow(dist / (a.radius * 1.18), 2));
      const natureBoost = (a.kind === "wildlife" && activeZone.archetype === "wildlife") || (a.kind === "lake" && activeZone.archetype === "lake") ? 2.4 : 1.0;
      const score = atten * a.weight * natureBoost;
      if (score > 0.05) {candidates.push({ anchor: a, dist, score });}
    }
    const oceanWeight = coast.dist < 58 ? (1 / (1 + Math.pow(coast.dist / 38, 2))) * 1.15 : 0;
    let totalWeight = oceanWeight;
    for (let i = 0; i < candidates.length; i++) totalWeight += candidates[i].score;
    if (totalWeight <= 0.01) return;
    let pick = Math.random() * totalWeight;
    if (pick < oceanWeight) {
      const pan = this.computePan(coast.coastX + randRange(-25, 25), coast.coastZ);
      const atten = clamp(1 / (1 + Math.pow(coast.dist / 45, 1.8)), 0.12, 1.0);
      if (Math.random() < 0.45) {this.host.playOneShot("harbour_ship", {bus: "ambient", gain: randRange(0.18, 0.34) * atten * zoomDetail, rate: randRange(0.92, 1.05), pan, reverb: 0.65, lowpassHz: 750 + atten * 1200,});} else {this.playWaveCrashSwell(pan, atten * zoomDetail);}
      return;
    }
    pick -= oceanWeight;
    let chosen = candidates[candidates.length - 1];
    for (let i = 0; i < candidates.length; i++) {pick -= candidates[i].score; if (pick <= 0) {chosen = candidates[i]; break;}}
    const { anchor, dist } = chosen;
    const sx = anchor.x + randRange(-12, 12);
    const sz = anchor.z + randRange(-12, 12);
    const pan = this.computePan(sx, sz);
    const atten = clamp(1 / (1 + Math.pow(dist / anchor.radius, 1.85)), 0.14, 1.0);
    const gainScale = atten * zoomDetail * (climate.isSquall ? 0.78 : 1.0);
    const distanceLowpass = (climate.isRaining ? 680 : 880) + atten * 2000;
    const distanceReverb = clamp(0.28 + (1 - atten) * 0.45, 0.25, 0.72);
    if (anchor.kind === "lake") {
      const roll = Math.random();
      if (roll < 0.78) {
        const birdScale = gainScale * (isNight ? 0.45 : 1.05);
        this.playLakeBirdChirp(pan, birdScale);
        if (Math.random() < 0.52) {const replyPan = clamp(pan + randRange(-0.55, 0.55), -0.88, 0.88); setTimeout(() => {if (this.running) this.playLakeBirdChirp(replyPan, birdScale * 0.78);}, randRange(340, 760));}
      } else {this.playWaterfowlSplash(pan, gainScale);}
    } else if (anchor.kind === "wildlife") {
      const roll = Math.random();
      if (roll < 0.30) {this.playElephantTrumpet(pan, gainScale * 0.95);} else if (roll < 0.54) {this.playLionRoar(pan, gainScale * (isNight ? 1.08 : 0.85));} else if (roll < 0.82) {this.playSavannaBushBirdCall(pan, gainScale, isNight);} else {this.playLakeBirdChirp(pan, gainScale * 0.8);}
    } else if (anchor.kind === "harbour") {
      this.host.playOneShot("harbour_ship", {bus: "ambient", gain: randRange(0.22, 0.38) * gainScale, rate: randRange(0.93, 1.04), pan, reverb: Math.max(0.55, distanceReverb), lowpassHz: Math.min(1900, distanceLowpass),});
    } else if (anchor.kind === "industrial") {this.playIndustrialAnvilPulse(pan, gainScale);} else if (anchor.kind === "police") {
      this.host.playOneShot("siren_accra", {
        bus: "ambient",
        gain: randRange(0.14, 0.26) * gainScale,
        rate: randRange(0.95, 1.05),
        pan,
        panTo: clamp(pan + randRange(-0.28, 0.28), -0.9, 0.9),
        reverb: Math.max(0.52, distanceReverb),
        lowpassHz: Math.min(2000, distanceLowpass),
      });
    } else if (anchor.kind === "market") {
      const roll = Math.random();
      if (roll < 0.44) {this.host.playOneShot("horn_trotro", {bus: "ambient", gain: randRange(0.16, 0.28) * gainScale, rate: randRange(0.92, 1.08), pan, reverb: distanceReverb, lowpassHz: distanceLowpass,});} else if (roll < 0.74) {
        const sweepDir = Math.random() > 0.5 ? 1 : -1;
        this.host.playOneShot("car_passby", {
          bus: "ambient",
          gain: randRange(0.18, 0.30) * gainScale,
          rate: randRange(0.9, 1.12),
          pan: clamp(pan - sweepDir * 0.32, -0.9, 0.9),
          panTo: clamp(pan + sweepDir * 0.32, -0.9, 0.9),
          reverb: distanceReverb * 0.75,
          lowpassHz: distanceLowpass,
        });
      } else {this.playMarketMurmurBurst(pan, gainScale);}
    } else {
      if (Math.random() < 0.65) {
        const sweepDir = Math.random() > 0.5 ? 1 : -1;
        this.host.playOneShot("car_passby", {
          bus: "ambient",
          gain: randRange(0.20, 0.34) * gainScale,
          rate: randRange(0.88, 1.14),
          pan: clamp(pan - sweepDir * 0.42, -0.92, 0.92),
          panTo: clamp(pan + sweepDir * 0.42, -0.92, 0.92),
          reverb: distanceReverb * 0.7,
          lowpassHz: distanceLowpass,
        });
      } else {this.host.playOneShot("horn_trotro", {bus: "ambient", gain: randRange(0.15, 0.27) * gainScale, rate: randRange(0.92, 1.08), pan, reverb: distanceReverb, lowpassHz: distanceLowpass,});}
    }
  }
  private playIndustrialAnvilPulse(pan: number, gainScale: number): void {
    const c = this.host?.getContext();
    const bus = this.host?.getAmbientBus();
    const rev = this.host?.getReverbSend();
    if (!c || !bus) return;
    try {
      const now = c.currentTime;
      const dur = 0.65;
      const osc1 = c.createOscillator();
      const osc2 = c.createOscillator();
      osc1.type = "triangle";
      osc2.type = "sine";
      const baseHz = randRange(185, 260);
      osc1.frequency.setValueAtTime(baseHz, now);
      osc2.frequency.setValueAtTime(baseHz * 2.42, now);
      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(920, now);
      const env = c.createGain();
      const peak = clamp(0.08 * gainScale, 0.01, 0.11);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0004, now + dur);
      osc1.connect(filter);
      osc2.connect(filter);
      let head: AudioNode = filter;
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(pan, now);
        head.connect(panner);
        head = panner;
      }
      head.connect(env);
      env.connect(bus);
      let wet: GainNode | null = null;
      if (rev) {
        wet = c.createGain();
        wet.gain.setValueAtTime(0.45, now);
        env.connect(wet);
        wet.connect(rev);
      }
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.02);
      osc2.stop(now + dur + 0.02);
      osc1.onended = () => {
        try {
          osc1.disconnect();
          osc2.disconnect();
          filter.disconnect();
          panner?.disconnect();
          env.disconnect();
          wet?.disconnect();
        } catch {}
      };
    } catch {}
  }
  private playWaveCrashSwell(pan: number, gainScale: number): void {
    const c = this.host?.getContext();
    const bus = this.host?.getAmbientBus();
    if (!c || !bus) return;
    try {
      const dur = randRange(2.4, 3.8);
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const p = i / len;
        const env = Math.sin(p * Math.PI) * Math.pow(1 - p, 0.55);
        lp = lp * 0.86 + (Math.random() * 2 - 1) * 0.14;
        data[i] = lp * env * 1.45;
      }
      const now = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.linearRampToValueAtTime(1150, now + dur * 0.35);
      filter.frequency.exponentialRampToValueAtTime(280, now + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(clamp(0.24 * gainScale, 0.02, 0.28), now + dur * 0.32);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      let head: AudioNode = filter;
      src.connect(filter);
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(pan, now);
        head.connect(panner);
        head = panner;
      }
      head.connect(g);
      g.connect(bus);
      src.start(now);
      src.onended = () => {
        try {
          src.disconnect();
          filter.disconnect();
          panner?.disconnect();
          g.disconnect();
        } catch {}
      };
    } catch {}
  }
  private playMarketMurmurBurst(pan: number, gainScale: number): void {
    const c = this.host?.getContext();
    const bus = this.host?.getAmbientBus();
    const rev = this.host?.getReverbSend();
    if (!c || !bus) return;
    try {
      const dur = randRange(1.4, 2.3);
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      let lp = 0;
      const syllableHz = randRange(3.2, 5.4);
      for (let i = 0; i < len; i++) {
        const t = i / c.sampleRate;
        const p = i / len;
        const env = Math.sin(p * Math.PI);
        const mod = 0.55 + 0.45 * Math.sin(t * syllableHz * Math.PI * 2);
        lp = lp * 0.8 + (Math.random() * 2 - 1) * 0.2;
        data[i] = lp * env * mod;
      }
      const now = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(randRange(680, 1180), now);
      bp.Q.setValueAtTime(1.4, now);
      const g = c.createGain();
      g.gain.setValueAtTime(clamp(0.18 * gainScale, 0.02, 0.22), now);
      let head: AudioNode = bp;
      src.connect(bp);
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(pan, now);
        head.connect(panner);
        head = panner;
      }
      head.connect(g);
      g.connect(bus);
      let wet: GainNode | null = null;
      if (rev) {
        wet = c.createGain();
        wet.gain.setValueAtTime(0.32, now);
        g.connect(wet);
        wet.connect(rev);
      }
      src.start(now);
      src.onended = () => {
        try {
          src.disconnect();
          bp.disconnect();
          panner?.disconnect();
          g.disconnect();
          wet?.disconnect();
        } catch {}
      };
    } catch {}
  }
  private playLakeBirdChirp(pan: number, gainScale: number): void {
    const c = this.host?.getContext();
    const bus = this.host?.getAmbientBus();
    const rev = this.host?.getReverbSend();
    if (!c || !bus) return;
    try {
      const now = c.currentTime;
      const phraseNotes = Math.floor(randRange(2, 5));
      const baseHz = randRange(2350, 3650);
      const peakGain = clamp(0.11 * gainScale, 0.015, 0.14);
      const master = c.createGain();
      master.gain.setValueAtTime(1.0, now);
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(clamp(pan, -0.9, 0.9), now);
        master.connect(panner);
        panner.connect(bus);
      } else {master.connect(bus);}
      let wet: GainNode | null = null;
      if (rev) {
        wet = c.createGain();
        wet.gain.setValueAtTime(0.36, now);
        master.connect(wet);
        wet.connect(rev);
      }
      let cursor = now;
      for (let i = 0; i < phraseNotes; i++) {
        const noteDur = randRange(0.065, 0.145);
        const osc = c.createOscillator();
        const modOsc = c.createOscillator();
        const modGain = c.createGain();
        const env = c.createGain();
        osc.type = "sine";
        modOsc.type = "sine";
        const startF = baseHz * randRange(0.92, 1.18);
        const endF = startF * (Math.random() > 0.45 ? randRange(1.18, 1.48) : randRange(0.72, 0.88));
        osc.frequency.setValueAtTime(startF, cursor);
        osc.frequency.exponentialRampToValueAtTime(Math.max(900, endF), cursor + noteDur);
        modOsc.frequency.setValueAtTime(randRange(28, 52), cursor);
        modGain.gain.setValueAtTime(randRange(65, 160), cursor);
        modOsc.connect(modGain);
        modGain.connect(osc.frequency);
        env.gain.setValueAtTime(0.0001, cursor);
        env.gain.linearRampToValueAtTime(peakGain * randRange(0.75, 1.05), cursor + noteDur * 0.24);
        env.gain.exponentialRampToValueAtTime(0.0003, cursor + noteDur);
        osc.connect(env);
        env.connect(master);
        osc.start(cursor);
        modOsc.start(cursor);
        osc.stop(cursor + noteDur + 0.02);
        modOsc.stop(cursor + noteDur + 0.02);
        if (i === phraseNotes - 1) {
          osc.onended = () => {
            try {
              master.disconnect();
              panner?.disconnect();
              wet?.disconnect();
            } catch {}
          };
        }
        cursor += noteDur + randRange(0.045, 0.12);
      }
    } catch {}
  }
  private playWaterfowlSplash(pan: number, gainScale: number): void {
    const c = this.host?.getContext();
    const bus = this.host?.getAmbientBus();
    if (!c || !bus) return;
    try {
      const dur = randRange(0.55, 0.95);
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const p = i / len;
        const env = Math.pow(Math.sin(p * Math.PI), 0.7) * Math.exp(-p * 3.1);
        lp = lp * 0.75 + (Math.random() * 2 - 1) * 0.25;
        data[i] = lp * env * 1.4;
      }
      const now = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1150, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + dur);
      bp.Q.setValueAtTime(1.2, now);
      const g = c.createGain();
      g.gain.setValueAtTime(clamp(0.14 * gainScale, 0.02, 0.18), now);
      let head: AudioNode = bp;
      src.connect(bp);
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(pan, now);
        head.connect(panner);
        head = panner;
      }
      head.connect(g);
      g.connect(bus);
      src.start(now);
      src.onended = () => {
        try {
          src.disconnect();
          bp.disconnect();
          panner?.disconnect();
          g.disconnect();
        } catch {}
      };
    } catch {}
  }
  private playElephantTrumpet(pan: number, gainScale: number): void {
    const c = this.host?.getContext();
    const bus = this.host?.getAmbientBus();
    const rev = this.host?.getReverbSend();
    if (!c || !bus) return;
    try {
      const now = c.currentTime;
      const dur = randRange(1.15, 1.65);
      const osc1 = c.createOscillator();
      const osc2 = c.createOscillator();
      osc1.type = "sawtooth";
      osc2.type = "triangle";
      const startHz = randRange(310, 380);
      const peakHz = randRange(590, 740);
      osc1.frequency.setValueAtTime(startHz, now);
      osc1.frequency.exponentialRampToValueAtTime(peakHz, now + dur * 0.28);
      osc1.frequency.exponentialRampToValueAtTime(startHz * 0.82, now + dur);
      osc2.frequency.setValueAtTime(startHz * 1.5, now);
      osc2.frequency.exponentialRampToValueAtTime(peakHz * 1.48, now + dur * 0.28);
      osc2.frequency.exponentialRampToValueAtTime(startHz * 1.15, now + dur);
      const formant = c.createBiquadFilter();
      formant.type = "bandpass";
      formant.frequency.setValueAtTime(920, now);
      formant.frequency.linearRampToValueAtTime(1650, now + dur * 0.3);
      formant.frequency.exponentialRampToValueAtTime(680, now + dur);
      formant.Q.setValueAtTime(2.6, now);
      const env = c.createGain();
      const peak = clamp(0.14 * gainScale, 0.02, 0.18);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.12);
      env.gain.setValueAtTime(peak * 0.85, now + dur * 0.55);
      env.gain.exponentialRampToValueAtTime(0.0005, now + dur);
      osc1.connect(formant);
      osc2.connect(formant);
      let head: AudioNode = formant;
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(pan, now);
        head.connect(panner);
        head = panner;
      }
      head.connect(env);
      env.connect(bus);
      let wet: GainNode | null = null;
      if (rev) {
        wet = c.createGain();
        wet.gain.setValueAtTime(0.55, now);
        env.connect(wet);
        wet.connect(rev);
      }
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.03);
      osc2.stop(now + dur + 0.03);
      osc1.onended = () => {
        try {
          osc1.disconnect();
          osc2.disconnect();
          formant.disconnect();
          panner?.disconnect();
          env.disconnect();
          wet?.disconnect();
        } catch {}
      };
    } catch {}
  }
  private playLionRoar(pan: number, gainScale: number): void {
    const c = this.host?.getContext();
    const bus = this.host?.getAmbientBus();
    const rev = this.host?.getReverbSend();
    if (!c || !bus) return;
    try {
      const now = c.currentTime;
      const dur = randRange(1.5, 2.2);
      const osc = c.createOscillator();
      const growlMod = c.createOscillator();
      const growlDepth = c.createGain();
      osc.type = "sawtooth";
      growlMod.type = "sine";
      osc.frequency.setValueAtTime(randRange(118, 142), now);
      osc.frequency.exponentialRampToValueAtTime(randRange(72, 92), now + dur * 0.72);
      osc.frequency.exponentialRampToValueAtTime(54, now + dur);
      growlMod.frequency.setValueAtTime(randRange(22, 31), now);
      growlDepth.gain.setValueAtTime(24, now);
      growlMod.connect(growlDepth);
      growlDepth.connect(osc.frequency);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(480, now);
      lp.frequency.linearRampToValueAtTime(640, now + dur * 0.35);
      lp.frequency.exponentialRampToValueAtTime(220, now + dur);
      lp.Q.setValueAtTime(2.0, now);
      const env = c.createGain();
      const peak = clamp(0.15 * gainScale, 0.02, 0.20);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.22);
      env.gain.setValueAtTime(peak * 0.78, now + dur * 0.58);
      env.gain.exponentialRampToValueAtTime(0.0004, now + dur);
      osc.connect(lp);
      let head: AudioNode = lp;
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(pan, now);
        head.connect(panner);
        head = panner;
      }
      head.connect(env);
      env.connect(bus);
      let wet: GainNode | null = null;
      if (rev) {
        wet = c.createGain();
        wet.gain.setValueAtTime(0.62, now);
        env.connect(wet);
        wet.connect(rev);
      }
      osc.start(now);
      growlMod.start(now);
      osc.stop(now + dur + 0.04);
      growlMod.stop(now + dur + 0.04);
      osc.onended = () => {
        try {
          osc.disconnect();
          growlMod.disconnect();
          growlDepth.disconnect();
          lp.disconnect();
          panner?.disconnect();
          env.disconnect();
          wet?.disconnect();
        } catch {}
      };
    } catch {}
  }
  private playSavannaBushBirdCall(pan: number, gainScale: number, isNight: boolean): void {
    const c = this.host?.getContext();
    const bus = this.host?.getAmbientBus();
    const rev = this.host?.getReverbSend();
    if (!c || !bus) return;
    try {
      const now = c.currentTime;
      const calls = isNight ? 2 : 3;
      const baseHz = isNight ? randRange(520, 690) : randRange(980, 1480);
      const peak = clamp(0.11 * gainScale, 0.015, 0.14);
      const master = c.createGain();
      master.gain.setValueAtTime(1.0, now);
      let panner: StereoPannerNode | null = null;
      if (typeof c.createStereoPanner === "function") {
        panner = c.createStereoPanner();
        panner.pan.setValueAtTime(pan, now);
        master.connect(panner);
        panner.connect(bus);
      } else {master.connect(bus);}
      let wet: GainNode | null = null;
      if (rev) {
        wet = c.createGain();
        wet.gain.setValueAtTime(0.48, now);
        master.connect(wet);
        wet.connect(rev);
      }
      let cursor = now;
      for (let i = 0; i < calls; i++) {
        const d = isNight ? randRange(0.28, 0.42) : randRange(0.14, 0.24);
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = isNight ? "sine" : "triangle";
        osc.frequency.setValueAtTime(baseHz * (isNight ? 0.85 : 1.0), cursor);
        osc.frequency.exponentialRampToValueAtTime(baseHz * (isNight ? 1.38 : 0.78), cursor + d);
        env.gain.setValueAtTime(0.0001, cursor);
        env.gain.linearRampToValueAtTime(peak, cursor + d * 0.28);
        env.gain.exponentialRampToValueAtTime(0.0004, cursor + d);
        osc.connect(env);
        env.connect(master);
        osc.start(cursor);
        osc.stop(cursor + d + 0.03);
        if (i === calls - 1) {
          osc.onended = () => {
            try {
              master.disconnect();
              panner?.disconnect();
              wet?.disconnect();
            } catch {}
          };
        }
        cursor += d + randRange(0.12, 0.24);
      }
    } catch {}
  }
}
export const spatialAudioManager = new SpatialAudioManager();
