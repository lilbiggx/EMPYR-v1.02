export const DEFAULT_LAYOUT_SEED = 7391;
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function normalizeZoneBounds(zone, pad = 0) {
  if (!zone) return { minX: 0, maxX: 0, minZ: 0, maxZ: 0, x: 0, z: 0, hw: 0, hd: 0, cutRoads: false };
  const zx = zone.x ?? 0;
  const zz = zone.z ?? 0;
  let minX, maxX, minZ, maxZ;
  if (zone.minX !== undefined && zone.maxX !== undefined) {minX = zone.minX - pad; maxX = zone.maxX + pad;} else {
    const hw = (zone.hw !== undefined ? zone.hw : (zone.r !== undefined ? zone.r * 0.95 : 2.0)) + pad;
    minX = zx - hw;
    maxX = zx + hw;
  }
  if (zone.minZ !== undefined && zone.maxZ !== undefined) {minZ = zone.minZ - pad; maxZ = zone.maxZ + pad;} else {
    const hd = (zone.hd !== undefined ? zone.hd : (zone.r !== undefined ? zone.r * 0.90 : 1.8)) + pad;
    minZ = zz - hd;
    maxZ = zz + hd;
  }
  const hw = (maxX - minX) * 0.5;
  const hd = (maxZ - minZ) * 0.5;
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  return {id: zone.id || "", minX, maxX, minZ, maxZ, x: cx, z: cz, hw, hd, cutRoads: Boolean(zone.cutRoads),};
}
export function pointInZoneBounds(px, pz, zone, pad = 0) {const b = normalizeZoneBounds(zone, pad); return px >= b.minX && px <= b.maxX && pz >= b.minZ && pz <= b.maxZ;}
export function boxesOverlap(a, b, gap = 0) {
  const ba = normalizeZoneBounds(a, 0);
  const bb = normalizeZoneBounds(b, 0);
  return (ba.minX < bb.maxX + gap && ba.maxX > bb.minX - gap && ba.minZ < bb.maxZ + gap && ba.maxZ > bb.minZ - gap);
}
export function getIntersectionPhaseOffset(ix, iz) {
  const xi = Math.round((ix + 90) * 0.17);
  const zi = Math.round((iz + 80) * 0.23);
  return ((xi * 3 + zi * 5) % 7) * 1.9;
}
export function getValidRoadJunctions(layout, allNsRoads = [], allEwRoads = []) {
  const nsList = allNsRoads.length > 0 ? allNsRoads : NS_ROAD_DEFS;
  const ewList = allEwRoads.length > 0 ? allEwRoads : EW_ROAD_DEFS;
  const landmarkZones = layout?.allLandmarkZones || [];
  const plotCoords = layout?.allPlayerPlotCoords || [];
  const normalizedObstacles = [...landmarkZones.map((z) => normalizeZoneBounds(z, 0.45)), ...plotCoords.map((p) => ({minX: p.x - 2.45, maxX: p.x + 2.45, minZ: p.z - 2.35, maxZ: p.z + 2.35,})),];
  const junctions = [];
  for (let xi = 0; xi < nsList.length; xi++) {
    const ns = nsList[xi];
    for (let zi = 0; zi < ewList.length; zi++) {
      const ew = ewList[zi];
      if (ew.z >= ns.zMin - 0.1 && ew.z <= ns.zMax + 0.1 && ns.x >= ew.xMin - 0.1 && ns.x <= ew.xMax + 0.1) {
        if (isPointInWater(ns.x, ew.z)) continue;
        let blocked = false;
        for (let i = 0; i < normalizedObstacles.length; i++) {const ob = normalizedObstacles[i]; if (ns.x >= ob.minX && ns.x <= ob.maxX && ew.z >= ob.minZ && ew.z <= ob.maxZ) {blocked = true; break;}}
        if (blocked) continue;
        junctions.push({ix: ns.x, iz: ew.z, nsW: ns.w, ewW: ew.w, isMajor: ns.kind !== "street" && ew.kind !== "street", phaseOffset: getIntersectionPhaseOffset(ns.x, ew.z),});
      }
    }
  }
  return junctions;
}
function assignDerangedSlots(items, candidateSlots, rand, minMoveDist = 2.0) {
  const pool = [...candidateSlots];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const indexedItems = items.map((item, idx) => ({ item, idx }));
  indexedItems.sort((a, b) => ((b.item.hw || 1.6) * (b.item.hd || 1.5)) - ((a.item.hw || 1.6) * (a.item.hd || 1.5)));
  const assignedByOriginalIdx = new Array(items.length);
  const used = new Set();
  for (let k = 0; k < indexedItems.length; k++) {
    const { item, idx } = indexedItems[k];
    const reqHw = item.hw || 1.7;
    const reqHd = item.hd || 1.6;
    let chosenIdx = -1;
    for (let s = 0; s < pool.length; s++) {
      if (used.has(s)) continue;
      const cand = pool[s];
      if (cand.maxHw && reqHw > cand.maxHw) continue;
      if (cand.maxHd && reqHd > cand.maxHd) continue;
      if (item.oldX !== undefined && item.oldZ !== undefined) {if (Math.hypot(cand.x - item.oldX, cand.z - item.oldZ) < minMoveDist) {continue;}}
      chosenIdx = s;
      break;
    }
    if (chosenIdx === -1) {
      for (let s = 0; s < pool.length; s++) {
        if (used.has(s)) continue;
        const cand = pool[s];
        if (cand.maxHw && reqHw > cand.maxHw) continue;
        if (cand.maxHd && reqHd > cand.maxHd) continue;
        chosenIdx = s;
        break;
      }
    }
    if (chosenIdx === -1) {for (let s = 0; s < pool.length; s++) {if (!used.has(s)) {chosenIdx = s; break;}}}
    used.add(chosenIdx);
    const slot = pool[chosenIdx] || { x: item.oldX || 0, z: item.oldZ || 0, street: "Accra Ave" };
    const jx = slot.jitterX ? (rand() - 0.5) * slot.jitterX : 0;
    const jz = slot.jitterZ ? (rand() - 0.5) * slot.jitterZ : 0;
    assignedByOriginalIdx[idx] = {
      ...item,
      x: Math.round((slot.x + jx) * 100) / 100,
      z: Math.round((slot.z + jz) * 100) / 100,
      _slotX: slot.x,
      _slotZ: slot.z,
      rotY: slot.rotY !== undefined ? slot.rotY : (rand() - 0.5) * 0.16,
      street: slot.street || item.street || "Greater Accra Ave",
    };
  }
  return assignedByOriginalIdx;
}
export const REFUSE_DUMP_SITES = [
  {
    id: "dump_agbogbloshie",
    name: "Agbogbloshie Scrap & Municipal Refuse Yard",
    desc: "Vast municipal e-waste, metal scrapyard & refuse dump with stray dogs and local dwarf goats foraging",
    district: "Kaneshie / West Industrial",
    x: -98.0,
    z: -22.6,
    hw: 5.4,
    hd: 4.4,
    rotY: 0.15,
  },
  {
    id: "dump_pokuase",
    name: "Pokuase Outskirts Municipal Landfill",
    desc: "Terraced peri-urban refuse mound & recycling depot with goats browsing rubbish heaps",
    district: "North-West Hills / Pokuase",
    x: -61.0,
    z: -96.0,
    hw: 5.4,
    hd: 4.4,
    rotY: -0.22,
  },
  {
    id: "dump_spintex",
    name: "Spintex Industrial Refuse & Scrap Depot",
    desc: "Industrial transit dump, tire heaps & scrap container depot scavenged by goats and stray dogs",
    district: "East Industrial / Spintex",
    x: 98.0,
    z: -22.6,
    hw: 5.4,
    hd: 4.4,
    rotY: 0.32,
  },
];
export const GHETTO_SITES = [
  {id: "ghetto_nima", name: "Nima Zongo Ghetto", desc: "Packed laterite & corrugated-zinc Zongo compound, narrow gutter alleys, suya grills & night hustle", x: -26.5, z: -66.0, hw: 3.1, hd: 2.5,},
  {id: "ghetto_agbogbloshie", name: "Agbogbloshie / Old Fadama Ghetto", desc: "Dense lagoon-side shantytown, e-waste scrap yard, burning barrel braziers & tin-roof labyrinth", x: -56.5, z: -0.2, hw: 3.1, hd: 2.0,},
  {id: "ghetto_chorkor", name: "Chorkor & Bukom Coastal Ghetto", desc: "Coastal Ga fishing shantytown, open-air street boxing ring, mud-brick compounds & sound systems", x: -31.0, z: 27.6, hw: 3.1, hd: 2.2,},
  {id: "ghetto_ashaiman", name: "Ashaiman Railside Ghetto", desc: "East corridor container-kiosk maze, rusted zinc double-deck shacks & late-night chop bars", x: 79.0, z: -0.2, hw: 3.1, hd: 1.8,},
  {id: "ghetto_sukura", name: "Sukura / Mamprobi Ghetto", desc: "Tightly packed concrete-and-timber compound shacks, hanging laundry lines & street corner kiosks", x: -61.0, z: 36.4, hw: 3.1, hd: 2.2,},
  {id: "ghetto_sabon_zongo", name: "Sabon Zongo / Abossey Okai Ghetto", desc: "Historic Zongo courtyard maze, stacked spare-parts stalls, poly-tanks & glowing coal-pot alleys", x: -61.0, z: -22.6, hw: 3.1, hd: 2.2,},
];
export function buildCityLayout(seed = DEFAULT_LAYOUT_SEED) {
  const rand = mulberry32(seed || DEFAULT_LAYOUT_SEED);
  const centralParkVariants = [
    {
      racing: { x: -15.5, z: -26.1, scale: 0.38, inTown: true, name: "Obuasi Central Turf Club & Race Course" },
      golf: { x: 17.5, z: -26.1, scale: 0.38, inTown: true, name: "Royal Obuasi Central Golf Club" },
      airport: { x: 22.0, z: -105.5, scale: 0.74 },
    },
    {
      golf: { x: -15.5, z: -26.1, scale: 0.38, inTown: true, name: "Royal Obuasi Central Golf Club" },
      racing: { x: 17.5, z: -26.1, scale: 0.38, inTown: true, name: "Obuasi Central Turf Club & Race Course" },
      airport: { x: 22.0, z: -105.5, scale: 0.74 },
    },
  ];
  const cp = centralParkVariants[Math.floor(rand() * centralParkVariants.length)];
  const concertVariants = [
    { x: 204.0, z: -3.2, rotY: Math.PI, roadZ: -3.2, roadXMin: 162.0, roadXMax: 185.0, label: "East Waterfront Concert Bay" },
    { x: -201.0, z: 58.4, rotY: 0, roadZ: 58.4, roadXMin: -182.0, roadXMax: -162.0, label: "South Island West Concert Bay" },
    { x: -201.0, z: -74.0, rotY: 0, roadZ: -74.0, roadXMin: -182.0, roadXMax: -162.0, label: "North-West Concert Bay" },
  ];
  const concert = concertVariants[Math.floor(rand() * concertVariants.length)];
  const harbourVariants = [
    {x: 84.0, z: 92.5, railSpurMinX: 32.6, railSpurMaxX: 102.0, bridges: [-19.2, 22.0, 52.0], wharves: [-12.0, 28.0, 146.0], lighthouses: [[-28.0, 95.8], [44.0, 95.8], [162.0, 96.2], [-181.5, -148.0],],},
    {x: 114.0, z: 92.5, railSpurMinX: 32.6, railSpurMaxX: 132.0, bridges: [-68.0, -19.2, 22.0], wharves: [-84.0, 12.0, 44.0], lighthouses: [[-24.0, 95.8], [-58.0, 95.8], [-162.0, 96.2], [183.5, -148.0],],},
  ];
  const harbour = harbourVariants[Math.floor(rand() * harbourVariants.length)];
  const trainStationVariants = [
    { x: 61.0, z: -35.0, scale: 0.42, name: "Obuasi East Grand Station" },
    { x: 61.0, z: -51.5, scale: 0.42, name: "North-East Junction Station" },
    { x: -79.0, z: -35.0, scale: 0.42, name: "Obuasi West Grand Station" },
  ];
  const trainStation = trainStationVariants[Math.floor(rand() * trainStationVariants.length)];
  const achimotaVariants = [{ x: 1.4, z: -66.0, scaleX: 0.85, scaleZ: 0.82, name: "Obuasi Forest Reserve & Wildlife Sanctuary" },];
  const achimota = achimotaVariants[Math.floor(rand() * achimotaVariants.length)];
  const universityVariants = [{ x: 61.0, z: -81.0, scale: 0.38, name: "Obuasi University of Mining & Technology" },];
  const university = universityVariants[Math.floor(rand() * universityVariants.length)];
  const mine = {x: 107.0, z: -104.2, hw: 16.8, hd: 14.0, name: "Obuasi Apex Gold Mine (OAM)",};
  const makolaGrandMarket = {x: -79.0, z: -4.9, hw: 7.4, hd: 6.2, name: "Makola Grand Central Market",};
  const kejetiaLorryStation = {x: 43.5, z: 41.0, hw: 7.2, hd: 7.2, name: "Kejetia Grand Lorry Station",};
  const koforiduaSecTech = {x: 79.0, z: -66.0, hw: 7.6, hd: 6.6, name: "Koforidua SecTech Senior High School",};
  const prison = {x: -126.0, z: -104.0, hw: 16.5, hd: 14.5, name: "Nsawam Maximum Security Prison",};
  const taxiStations = [
    { id: "taxi_makola", name: "Makola Market Main Taxi Rank", x: -79.0, z: 4.5, rotY: 0, busy: true, cabs: 4 },
    { id: "taxi_kejetia", name: "Kejetia Terminal Taxi Rank", x: 43.5, z: 30.7, rotY: Math.PI, busy: true, cabs: 5 },
    { id: "taxi_sectech", name: "Koforidua SecTech Gate Taxi Rank", x: 79.0, z: -56.3, rotY: 0, busy: false, cabs: 3 },
    { id: "taxi_high_st", name: "High Street Central Taxi Rank", x: -4.6, z: 4.5, rotY: 0, busy: true, cabs: 4 },
    { id: "taxi_osu", name: "Osu Oxford St Taxi Rank", x: 26.8, z: 4.5, rotY: 0, busy: true, cabs: 4 },
    { id: "taxi_kaneshie", name: "Kaneshie Circle Taxi Rank", x: -61.0, z: -10.9, rotY: Math.PI, busy: true, cabs: 4 },
    { id: "taxi_rail", name: "Central Rail Station Taxi Rank", x: 61.0, z: -26.8, rotY: 0, busy: true, cabs: 3 },
    { id: "taxi_umat", name: "University Campus Taxi Rank", x: 61.0, z: -72.3, rotY: 0, busy: false, cabs: 3 },
    { id: "taxi_bridge_s", name: "South Bridgehead Taxi Rank", x: -11.0, z: 24.5, rotY: 0, busy: true, cabs: 4 },
    { id: "taxi_airport", name: "Airport Arrivals Taxi Rank", x: 22.0, z: -86.3, rotY: 0, busy: true, cabs: 4 },
    { id: "taxi_spintex", name: "Spintex East Taxi Rank", x: 79.0, z: -10.9, rotY: Math.PI, busy: false, cabs: 3 },
    { id: "taxi_dansoman", name: "Dansoman Coastal Taxi Rank", x: -79.0, z: 24.5, rotY: 0, busy: false, cabs: 3 },
    { id: "taxi_labadi_beach", name: "Labadi Beach Promenade Taxi Rank", x: -117.0, z: 84.3, rotY: Math.PI, busy: true, cabs: 4 },
    { id: "taxi_harbour_gate", name: "South Waterfront & Port Taxi Rank", x: 28.0, z: 84.3, rotY: Math.PI, busy: true, cabs: 4 },
    { id: "taxi_west_hills", name: "McCarthy Hill West Taxi Rank", x: -135.0, z: -40.3, rotY: 0, busy: false, cabs: 3 },
    { id: "taxi_east_spintex", name: "Sakumono East Corridor Taxi Rank", x: 135.0, z: -18.4, rotY: 0, busy: false, cabs: 3 },
  ];
  const ferryTerminals = [
    { id: "ferry_west", x: -27.0, northZ: 11.2, southZ: 21.8, speed: 1.95, phase: 0.0, name: "West Strait Ferry Terminal" },
    { id: "ferry_east", x: 43.5, northZ: 11.2, southZ: 21.8, speed: 1.85, phase: 11.5, name: "East Strait Ferry Terminal" },
  ];
  const downtownSlots = [
    { x: -27.1, z: -8.2, maxHw: 3.2, maxHd: 2.4, jitterX: 0, jitterZ: 0, rotY: 0, street: "Adansi West Boulevard" },
    { x: -27.1, z: -1.3, maxHw: 3.2, maxHd: 2.2, jitterX: 0, jitterZ: 0, rotY: 0, street: "West Central High St" },
    { x: -27.1, z: 6.3, maxHw: 3.2, maxHd: 2.2, jitterX: 0, jitterZ: 0, rotY: 0, street: "Pra Embankment West" },
    { x: -15.3, z: -8.2, maxHw: 2.65, maxHd: 2.3, jitterX: 0, jitterZ: 0, rotY: 0, street: "Vandepuye North" },
    { x: -15.3, z: -1.3, maxHw: 2.65, maxHd: 2.1, jitterX: 0, jitterZ: 0, rotY: 0, street: "West High Street" },
    { x: -15.3, z: 6.3, maxHw: 2.65, maxHd: 2.1, jitterX: 0, jitterZ: 0, rotY: 0, street: "Jamestown Waterfront" },
    { x: -6.8, z: -8.2, maxHw: 3.05, maxHd: 2.4, jitterX: 0, jitterZ: 0, rotY: 0, street: "Makola Market Lane" },
    { x: -6.8, z: -1.3, maxHw: 3.05, maxHd: 2.1, jitterX: 0, jitterZ: 0, rotY: 0, street: "High Street Central" },
    { x: -6.8, z: 6.3, maxHw: 3.05, maxHd: 2.1, jitterX: 0, jitterZ: 0, rotY: 0, street: "Accra Civic South" },
    { x: 1.2, z: -8.2, maxHw: 2.05, maxHd: 2.1, jitterX: 0, jitterZ: 0, rotY: 0, street: "Post Office Plaza" },
    { x: 1.2, z: -1.3, maxHw: 2.05, maxHd: 2.1, jitterX: 0, jitterZ: 0, rotY: 0, street: "Bank Treasury Square" },
    { x: 1.2, z: 6.3, maxHw: 2.05, maxHd: 2.1, jitterX: 0, jitterZ: 0, rotY: 0, street: "Ministries South Walk" },
    { x: 7.2, z: -8.2, maxHw: 1.58, maxHd: 1.95, jitterX: 0, jitterZ: 0, rotY: 0, street: "Tech Hub Way" },
    { x: 7.2, z: -1.3, maxHw: 1.58, maxHd: 1.95, jitterX: 0, jitterZ: 0, rotY: 0, street: "Osu Exchange Row" },
    { x: 7.2, z: 6.3, maxHw: 1.58, maxHd: 1.95, jitterX: 0, jitterZ: 0, rotY: 0, street: "South Promenade" },
    { x: 12.4, z: -8.2, maxHw: 1.58, maxHd: 1.95, jitterX: 0, jitterZ: 0, rotY: 0, street: "Academy Row" },
    { x: 12.4, z: -1.3, maxHw: 1.58, maxHd: 1.95, jitterX: 0, jitterZ: 0, rotY: 0, street: "Trotro Terminal Blvd" },
    { x: 12.4, z: 6.3, maxHw: 1.58, maxHd: 1.95, jitterX: 0, jitterZ: 0, rotY: 0, street: "Osu Waterfront Rd" },
    { x: 18.5, z: -8.2, maxHw: 2.2, maxHd: 2.1, jitterX: 0, jitterZ: 0, rotY: 0, street: "Methodist Hill" },
    { x: 18.5, z: -1.3, maxHw: 2.2, maxHd: 2.1, jitterX: 0, jitterZ: 0, rotY: 0, street: "Oxford Sports Row" },
    { x: 18.5, z: 6.3, maxHw: 2.2, maxHd: 2.1, jitterX: 0, jitterZ: 0, rotY: 0, street: "Osu Oxford Mall" },
    { x: 29.2, z: -8.2, maxHw: 3.1, maxHd: 2.4, jitterX: 0, jitterZ: 0, rotY: 0, street: "East Ridge Civic Ave" },
    { x: 29.2, z: -1.3, maxHw: 3.1, maxHd: 2.2, jitterX: 0, jitterZ: 0, rotY: 0, street: "Osu Commercial Blvd" },
  ];
  const downtownItemsToPlace = [
    { id: "makola", type: "landmark", name: "Makola Market", desc: "Huge open-air commercial trading hub", oldX: -5.4, oldZ: -7.8, hw: 2.65, hd: 2.2 },
    { id: "football", type: "landmark", name: "Community Football Pitch", desc: "Chalk-marked soccer grounds", oldX: 18.45, oldZ: -0.35, hw: 2.3, hd: 1.75 },
    { id: "park_north", type: "landmark", name: "Vandepuye Park (North)", desc: "Recreational public gardens & walkways", oldX: -15.25, oldZ: -7.8, hw: 2.3, hd: 1.9 },
    { id: "shops", type: "landmark", name: "Osu Cozy Mall", desc: "Warm boutique arcade, café terrace & fairy-lit plaza", oldX: 18.45, oldZ: 6.3, hw: 2.1, hd: 1.65 },
    { id: "plot_land_0", type: "land_plot", plotId: 0, name: "Plot 1: Business Plot", oldX: -6.8, oldZ: -0.35, hw: 2.0, hd: 1.95 },
    { id: "plot_fac_2", type: "fac_plot", plotId: 2, name: "Facility 1", oldX: 7.2, oldZ: 6.3, hw: 2.0, hd: 1.95 },
    { id: "bank_of_ghana", type: "landmark", name: "Central Reserve Bank", desc: "Central reserve bank & gold depository", oldX: 1.2, oldZ: -0.35, hw: 1.9, hd: 1.55 },
    { id: "hospital", type: "landmark", name: "General Hospital", desc: "Emergency medical & recovery trauma center", oldX: 7.2, oldZ: -5.6, hw: 1.85, hd: 1.45 },
    { id: "cultural_center", type: "landmark", name: "Obuasi Cultural Center", desc: "Civic museum gallery, rotunda & amphitheater", oldX: -6.8, oldZ: 6.3, hw: 1.75, hd: 1.35 },
    { id: "park_south", type: "landmark", name: "Vandepuye Park (South)", desc: "Urban shaded palm grove & fountain", oldX: 2.5, oldZ: 6.3, hw: 1.75, hd: 1.55 },
    { id: "police_precinct", type: "landmark", name: "Central Police Precinct", desc: "Metropolitan courthouse & Obuasi patrol headquarters", oldX: -15.3, oldZ: -0.35, hw: 1.65, hd: 1.3 },
    { id: "fuel", type: "landmark", name: "Fuel Station", desc: "24/7 petrol & diesel logistics depot", oldX: 12.4, oldZ: 6.3, hw: 1.55, hd: 1.35 },
    { id: "post_office", type: "landmark", name: "Central Post Office", desc: "National postal dispatch & money transfer", oldX: 1.2, oldZ: -5.6, hw: 1.55, hd: 1.3 },
    { id: "schools", type: "landmark", name: "Schools", desc: "District secondary academy grounds", oldX: 12.4, oldZ: -5.6, hw: 1.55, hd: 1.3 },
    { id: "church", type: "landmark", name: "Methodist Church", desc: "Historic stone spire & bell tower", oldX: 19.7, oldZ: -5.6, hw: 1.45, hd: 1.55 },
    { id: "fire_station", type: "landmark", name: "Central Fire Station", desc: "24/7 emergency fire apparatus & rescue dispatch", oldX: 1.2, oldZ: -10.3, hw: 1.5, hd: 1.25 },
    { id: "transit_terminal", type: "landmark", name: "Central Trotro Terminal", desc: "Covered regional bus & trotro transit interchange", oldX: 12.4, oldZ: -0.35, hw: 1.5, hd: 1.25 },
    { id: "boutique_hotel", type: "landmark", name: "Obuasi Gold Trade Hotel", desc: "Upscale business hotel & rooftop terrace", oldX: 7.2, oldZ: -0.35, hw: 1.48, hd: 1.2 },
    { id: "health_library", type: "landmark", name: "Health & Tech Hub", desc: "Neighborhood pharmacy clinic & innovation library", oldX: 7.2, oldZ: -10.3, hw: 1.5, hd: 1.2 },
  ];
  const assignedDowntown = assignDerangedSlots(downtownItemsToPlace, downtownSlots, rand, 3.0);
  const downtownLandmarks = {};
  const landmarkMetaList = [
    { id: "obuasi_apex_mine", x: mine.x, z: mine.z, name: "Obuasi Apex Gold Mine (OAM)", desc: "Colossal terraced open-pit gold quarry, bucket-wheel excavator, haul fleet & smelter refinery" },
    { id: "makola_grand_market", x: makolaGrandMarket.x, z: makolaGrandMarket.z, name: makolaGrandMarket.name, desc: "Massive multi-aisle Ghanaian open-air trading market, covered halls, colourful stalls & wholesale bays" },
    { id: "kejetia_lorry_station", x: kejetiaLorryStation.x, z: kejetiaLorryStation.z, name: kejetiaLorryStation.name, desc: "Grand arched multi-bay lorry park with regional trotro lanes, VIP coaches & commuter concourse" },
    { id: "koforidua_sectech", x: koforiduaSecTech.x, z: koforiduaSecTech.z, name: koforiduaSecTech.name, desc: "Prestigious Ghanaian Senior High Technical campus with assembly hall, dormitories, workshops & football pitch" },
    { id: "nsawam_prison", x: prison.x, z: prison.z, name: prison.name, desc: "Colossal maximum-security correctional complex with fortified guard towers, cellblocks & expansive recreation yard" },
    ...taxiStations.map((ts) => ({id: ts.id, x: ts.x, z: ts.z, name: ts.name, desc: "Active Ghanaian taxi station rank with waiting shelter & yellow-fender cabs",})),
    { id: "central_race_course", x: cp.racing.x, z: cp.racing.z, name: "Obuasi Central Race Course", desc: "Grand Prix motorsport circuit & turf club in the heart of town" },
    { id: "central_golf_course", x: cp.golf.x, z: cp.golf.z, name: "Royal Obuasi Golf Club", desc: "9-hole championship fairways, clubhouse & water hazard in central town" },
    { id: "accra_zoo", x: achimota.x + 12.2, z: achimota.z, name: "Obuasi Wildlife Sanctuary & Zoo", desc: "Giraffes, zebras, lions & eco-ranger safari enclosure inside Obuasi Forest Park" },
    { id: "achimota_forest", x: achimota.x, z: achimota.z, name: achimota.name, desc: "Tropical rainforest canopy, central lagoon, wooden pontoon & wildlife reserve" },
    { id: "map_facility_mining", x: 98.0, z: -81.0, name: "Gold Mining Concession", desc: "Gold extraction rigs & mineral processing (Click to open)" },
    { id: "map_facility_farm", x: -98.0, z: -81.0, name: "Greenhouse Hydroponic Farm", desc: "Strain cultivation & crop yields (Click to open)" },
    { id: "map_facility_methlab", x: 98.0, z: -46.8, name: "Secret Meth Lab", desc: "Chemical cooks & product synthesis (Click to open)" },
    { id: "map_facility_workshop", x: -98.0, z: -46.8, name: "Armory & Weapon Workshop", desc: "Firearm crafting & mod armaments (Click to open)" },
    { id: "map_facility_clinic", x: -98.0, z: 38.0, name: "Obuasi General Hospital", desc: "Hospital & trauma care (Click to open)" },
    { id: "map_facility_police", x: 26.5, z: -46.8, name: "Central Police Station", desc: "Police station & heat control (Click to open)" },
    { id: "map_facility_mansion", x: -1.0, z: -22.6, name: "Syndicate Home Base", desc: "Boss home base & compound upgrades (Click to open)" },
    { id: "map_facility_bank", x: -11.0, z: 27.6, name: "Obuasi National Bank", desc: "Cash ledger & vault deposits (Click to open)" },
    { id: "map_facility_casino", x: 61.0, z: 38.0, name: "Underground Casino & Betting", desc: "Gamble dirty cash & high stakes (Click to open)" },
    ...REFUSE_DUMP_SITES.map((d) => ({ id: d.id, x: d.x, z: d.z, name: d.name, desc: d.desc })),
    ...GHETTO_SITES.map((g) => ({ id: g.id, x: g.x, z: g.z, name: g.name, desc: g.desc })),
  ];
  const dtLandPlot0 = assignedDowntown.find((x) => x.id === "plot_land_0");
  const dtFacPlot2 = assignedDowntown.find((x) => x.id === "plot_fac_2");
  for (const item of assignedDowntown) {if (item.type === "landmark") {downtownLandmarks[item.id] = item; landmarkMetaList.push({ id: item.id, x: item.x, z: item.z, name: item.name, desc: item.desc });}}
  const coreFacilityPads = [
    { x: 98.0, z: -81.0 },
    { x: -98.0, z: -81.0 },
    { x: 98.0, z: -46.8 },
    { x: -98.0, z: -46.8 },
    { x: -98.0, z: 38.0 },
    { x: 26.5, z: -46.8 },
    { x: -1.0, z: -22.6 },
    { x: -11.0, z: 27.6 },
    { x: 61.0, z: 38.0 },
  ];
  const isClearOfMegaZones = (cx, cz, pad = 0.5) => {
    if (Math.abs(cx - -43.5) < 7.4) return false;
    if (Math.abs(cz - 16.3) < 6.8) return false;
    const megaChecks = [
      { minX: cp.airport.x - 43.5, maxX: cp.airport.x + 43.5, minZ: cp.airport.z - 12.8, maxZ: cp.airport.z + 15.5 },
      { minX: mine.x - 17.5, maxX: mine.x + 17.5, minZ: mine.z - 14.4, maxZ: mine.z + 14.4 },
      { minX: makolaGrandMarket.x - 8.2, maxX: makolaGrandMarket.x + 8.2, minZ: makolaGrandMarket.z - 6.8, maxZ: makolaGrandMarket.z + 6.8 },
      { minX: kejetiaLorryStation.x - 8.0, maxX: kejetiaLorryStation.x + 8.0, minZ: kejetiaLorryStation.z - 8.0, maxZ: kejetiaLorryStation.z + 8.0 },
      { minX: koforiduaSecTech.x - 8.2, maxX: koforiduaSecTech.x + 8.2, minZ: koforiduaSecTech.z - 7.2, maxZ: koforiduaSecTech.z + 7.2 },
      { minX: prison.x - 17.8, maxX: prison.x + 17.8, minZ: prison.z - 15.8, maxZ: prison.z + 15.8 },
      { minX: university.x - 7.5, maxX: university.x + 7.5, minZ: university.z - 5.5, maxZ: university.z + 5.5 },
      { minX: achimota.x - 17.5, maxX: achimota.x + 17.5, minZ: achimota.z - 6.5, maxZ: achimota.z + 6.5 },
      { minX: trainStation.x - 9.0, maxX: trainStation.x + 9.0, minZ: trainStation.z - 4.5, maxZ: trainStation.z + 4.5 },
      { minX: cp.racing.x - 9.8, maxX: cp.racing.x + 9.8, minZ: cp.racing.z - 8.2, maxZ: cp.racing.z + 8.2 },
      { minX: cp.golf.x - 9.8, maxX: cp.golf.x + 9.8, minZ: cp.golf.z - 8.2, maxZ: cp.golf.z + 8.2 },
      { minX: harbour.x - 22.5, maxX: harbour.x + 22.5, minZ: harbour.z - 9.0, maxZ: harbour.z + 20.0 },
      { minX: -68.5, maxX: -18.5, minZ: -151.0, maxZ: -109.5 },
      { minX: 110.0, maxX: 160.0, minZ: -152.0, maxZ: -112.0 },
      { minX: 62.5, maxX: 107.5, minZ: -150.5, maxZ: -123.5 },
      { minX: 128.5, maxX: 167.5, minZ: -114.5, maxZ: -91.5 },
    ];
    for (const mc of megaChecks) {if (cx >= mc.minX - pad && cx <= mc.maxX + pad && cz >= mc.minZ - pad && cz <= mc.maxZ + pad) return false;}
    for (const f of coreFacilityPads) {if (Math.abs(cx - f.x) < 4.2 + pad && Math.abs(cz - f.z) < 3.8 + pad) return false;}
    for (const ts of taxiStations) {if (Math.abs(cx - ts.x) < 3.6 + pad && Math.abs(cz - ts.z) < 2.6 + pad) return false;}
    for (const d of REFUSE_DUMP_SITES) {if (Math.abs(cx - d.x) < d.hw + 1.5 && Math.abs(cz - d.z) < d.hd + 1.5) return false;}
    for (const g of GHETTO_SITES) {if (Math.abs(cx - g.x) < g.hw + 1.5 && Math.abs(cz - g.z) < g.hd + 1.5) return false;}
    for (const bx of harbour.bridges) {if (cz >= 80.0 && Math.abs(cx - bx) < 4.2) return false;}
    for (const wx of harbour.wharves || []) {if (cz >= 80.0 && Math.abs(cx - wx) < 4.5) return false;}
    return true;
  };
  const rawOuterSlots = [
    { x: -135.0, z: -128.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "Aburi Escarpment Ridge" },
    { x: -117.0, z: -128.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "Nsawam Highlands Pkwy" },
    { x: -98.0, z: -128.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "Brekuso Lookout Rd" },
    { x: -135.0, z: -112.0, jitterX: 1.6, jitterZ: 1.4, island: "north", street: "Kwahu West Crest Blvd" },
    { x: -117.0, z: -112.0, jitterX: 1.6, jitterZ: 1.4, island: "north", street: "Pokuase Hills Blvd" },
    { x: -98.0, z: -112.0, jitterX: 1.6, jitterZ: 1.4, island: "north", street: "Amasaman Crest Rd" },
    { x: -79.0, z: -112.0, jitterX: 1.6, jitterZ: 1.4, island: "north", street: "Kwabenya North Ave" },
    { x: 43.5, z: -112.0, jitterX: 1.4, jitterZ: 1.4, island: "north", street: "Haatso University Hwy" },
    { x: 79.0, z: -112.0, jitterX: 1.6, jitterZ: 1.4, island: "north", street: "Madina Zongo Junction" },
    { x: -135.0, z: -96.0, jitterX: 1.6, jitterZ: 1.4, island: "north", street: "West Aburi Foothills Ave" },
    { x: -117.0, z: -96.0, jitterX: 1.6, jitterZ: 1.4, island: "north", street: "Ofankor Barrier Ave" },
    { x: -79.0, z: -96.0, jitterX: 1.6, jitterZ: 1.4, island: "north", street: "Taifa North Parkway" },
    { x: 79.0, z: -96.0, jitterX: 1.6, jitterZ: 1.4, island: "north", street: "Legon Botanical Rd" },
    { x: -153.0, z: -81.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "Sunset Cove Highlands" },
    { x: -135.0, z: -81.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "Anyaa Hills Avenue" },
    { x: -117.0, z: -81.0, jitterX: 1.6, jitterZ: 1.2, island: "north", street: "Sowutuom West Ave" },
    { x: -79.0, z: -81.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "North West Aviation Ave" },
    { x: -61.0, z: -81.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "Airport City West" },
    { x: 43.5, z: -81.0, jitterX: 1.2, jitterZ: 1.2, island: "north", street: "East Legon Aviation Blvd" },
    { x: 79.0, z: -81.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "Spintex North Ridge" },
    { x: 117.0, z: -81.0, jitterX: 1.6, jitterZ: 1.2, island: "north", street: "Trasacco Valley Blvd" },
    { x: 135.0, z: -81.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "Gold Coast Bay Terrace" },
    { x: 153.0, z: -81.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "East Beachfront Ridge" },
    { x: -135.0, z: -66.0, jitterX: 1.4, jitterZ: 1.4, island: "north", street: "Gbawe Ridge Boulevard" },
    { x: -98.0, z: -66.0, jitterX: 1.4, jitterZ: 1.4, island: "north", street: "Anyaa Awoshie Rd" },
    { x: -79.0, z: -66.0, jitterX: 1.4, jitterZ: 1.4, island: "north", street: "Achimota West Way" },
    { x: -61.0, z: -66.0, jitterX: 1.4, jitterZ: 1.4, island: "north", street: "Achimota Hills Blvd" },
    { x: 43.5, z: -66.0, jitterX: 1.2, jitterZ: 1.4, island: "north", street: "East Legon Central" },
    { x: 61.0, z: -66.0, jitterX: 1.4, jitterZ: 1.4, island: "north", street: "Adjiringanor Ave" },
    { x: 98.0, z: -66.0, jitterX: 1.4, jitterZ: 1.4, island: "north", street: "Lashibi Commuter Rd" },
    { x: 135.0, z: -66.0, jitterX: 1.4, jitterZ: 1.4, island: "north", street: "Klagon Coastal Drive" },
    { x: -153.0, z: -49.5, jitterX: 1.4, jitterZ: 1.0, island: "north", street: "West Palm Bay Heights" },
    { x: -135.0, z: -49.5, jitterX: 1.4, jitterZ: 1.0, island: "north", street: "Mallam West Crest" },
    { x: -117.0, z: -46.8, jitterX: 1.6, jitterZ: 0.7, island: "north", street: "Mallam Junction Hwy" },
    { x: -79.0, z: -46.8, jitterX: 1.4, jitterZ: 0.7, island: "north", street: "Kaneshie North Hwy" },
    { x: -61.0, z: -46.8, jitterX: 1.4, jitterZ: 0.7, island: "north", street: "Avenor Market St" },
    { x: 1.2, z: -46.8, jitterX: 1.4, jitterZ: 0.7, island: "north", street: "Kanda National Mosque Blvd" },
    { x: 43.5, z: -46.8, jitterX: 1.2, jitterZ: 0.7, island: "north", street: "Airport Residential Rd" },
    { x: 61.0, z: -46.8, jitterX: 1.4, jitterZ: 0.7, island: "north", street: "Cantonments North" },
    { x: 79.0, z: -46.8, jitterX: 1.4, jitterZ: 0.7, island: "north", street: "Burma Camp Way" },
    { x: 117.0, z: -46.8, jitterX: 1.6, jitterZ: 0.7, island: "north", street: "Sakumono Estates Way" },
    { x: 135.0, z: -49.5, jitterX: 1.4, jitterZ: 1.0, island: "north", street: "Tema Ridge Overlook" },
    { x: 153.0, z: -49.5, jitterX: 1.4, jitterZ: 1.0, island: "north", street: "East Headland Crest" },
    { x: -135.0, z: -22.6, jitterX: 1.4, jitterZ: 1.0, island: "north", street: "Weija Dam Overlook" },
    { x: -117.0, z: -22.6, jitterX: 1.6, jitterZ: 1.0, island: "north", street: "McCarthy Hill Crest" },
    { x: -79.0, z: -22.6, jitterX: 1.4, jitterZ: 1.0, island: "north", street: "Weija Western Beltway" },
    { x: -61.0, z: -22.6, jitterX: 1.4, jitterZ: 1.0, island: "north", street: "Dansoman North Ave" },
    { x: 43.5, z: -22.6, jitterX: 1.2, jitterZ: 1.0, island: "north", street: "Burma Camp Ring Road" },
    { x: 61.0, z: -22.6, jitterX: 1.4, jitterZ: 1.0, island: "north", street: "Airport Hills Blvd" },
    { x: 79.0, z: -22.6, jitterX: 1.4, jitterZ: 1.0, island: "north", street: "Tema Motorway East" },
    { x: 117.0, z: -22.6, jitterX: 1.6, jitterZ: 1.0, island: "north", street: "Community 18 Blvd" },
    { x: 135.0, z: -22.6, jitterX: 1.4, jitterZ: 1.0, island: "north", street: "Community 19 Promenade" },
    { x: -135.0, z: -7.9, jitterX: 1.4, jitterZ: 0.8, island: "north", street: "Gbawe South Terrace" },
    { x: -98.0, z: -7.9, jitterX: 1.4, jitterZ: 0.8, island: "north", street: "Odorkor Official Town" },
    { x: -61.0, z: -7.9, jitterX: 1.4, jitterZ: 0.8, island: "north", street: "West Precinct Blvd" },
    { x: 43.5, z: -7.9, jitterX: 1.2, jitterZ: 0.8, island: "north", street: "Cantonments East Blvd" },
    { x: 61.0, z: -7.9, jitterX: 1.4, jitterZ: 0.8, island: "north", street: "Osu East Way" },
    { x: 79.0, z: -7.9, jitterX: 1.4, jitterZ: 0.8, island: "north", street: "Labadi North Ave" },
    { x: 98.0, z: -7.9, jitterX: 1.4, jitterZ: 0.8, island: "north", street: "Teshie Nungua Estates" },
    { x: 135.0, z: -7.9, jitterX: 1.4, jitterZ: 0.8, island: "north", street: "Nungua Barrier Way" },
    { x: -135.0, z: 6.3, jitterX: 1.4, jitterZ: 0.6, island: "north", street: "West Riverfront Promenade" },
    { x: -98.0, z: 6.3, jitterX: 1.4, jitterZ: 0.6, island: "north", street: "Bortianor Beach Rd" },
    { x: -79.0, z: 6.3, jitterX: 1.4, jitterZ: 0.6, island: "north", street: "West Coastal Blvd" },
    { x: -61.0, z: 6.3, jitterX: 1.4, jitterZ: 0.6, island: "north", street: "Dansoman Coastal Blvd" },
    { x: 43.5, z: 6.3, jitterX: 1.2, jitterZ: 0.6, island: "north", street: "Labone Waterfront" },
    { x: 61.0, z: 6.3, jitterX: 1.4, jitterZ: 0.6, island: "north", street: "Teshie Coastal Highway" },
    { x: 98.0, z: 6.3, jitterX: 1.4, jitterZ: 0.6, island: "north", street: "Sakumono Lagoon Promenade" },
    { x: 135.0, z: 6.3, jitterX: 1.4, jitterZ: 0.6, island: "north", street: "East Riverfront Quay" },
    { x: -135.0, z: 27.6, jitterX: 1.4, jitterZ: 0.7, island: "south", street: "Langma Bayshore Drive" },
    { x: -98.0, z: 27.6, jitterX: 1.4, jitterZ: 0.7, island: "south", street: "Kokrobite Surf Blvd" },
    { x: -79.0, z: 27.6, jitterX: 1.4, jitterZ: 0.7, island: "south", street: "South-West Bayshore" },
    { x: -61.0, z: 27.6, jitterX: 1.4, jitterZ: 0.7, island: "south", street: "Mamprobi Beach Blvd" },
    { x: -26.5, z: 27.6, jitterX: 1.0, jitterZ: 0.7, island: "south", street: "South Ferry Terminal Ave" },
    { x: 1.2, z: 27.6, jitterX: 1.2, jitterZ: 0.7, island: "south", street: "Black Star Independence Sq" },
    { x: 43.5, z: 27.6, jitterX: 1.2, jitterZ: 0.7, island: "south", street: "East Ferry Blvd" },
    { x: 61.0, z: 27.6, jitterX: 1.4, jitterZ: 0.7, island: "south", street: "Tema Port Approach" },
    { x: 79.0, z: 27.6, jitterX: 1.4, jitterZ: 0.7, island: "south", street: "Nungua South Blvd" },
    { x: 98.0, z: 27.6, jitterX: 1.4, jitterZ: 0.7, island: "south", street: "Prampram Ocean Drive" },
    { x: 135.0, z: 27.6, jitterX: 1.4, jitterZ: 0.7, island: "south", street: "East Sunrise Bay Rd" },
    { x: -135.0, z: 41.0, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "Turquoise Cove Heights" },
    { x: -79.0, z: 41.0, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "Korle Gonno Crescent" },
    { x: 1.2, z: 41.0, jitterX: 1.2, jitterZ: 1.2, island: "south", street: "Mid-Island Promenade" },
    { x: 79.0, z: 41.0, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "Labadi Beach Estates" },
    { x: 135.0, z: 41.0, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "Sunrise Resort Villas" },
    { x: -135.0, z: 65.2, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "Kokrobite Headland Blvd" },
    { x: -117.0, z: 65.2, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "Labadi West Resort Way" },
    { x: -79.0, z: 65.2, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "Chorkor Seaside Terrace" },
    { x: -61.0, z: 65.2, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "South Lagoon Villas" },
    { x: 1.2, z: 65.2, jitterX: 1.2, jitterZ: 1.2, island: "south", street: "Osu Beachfront Promenade" },
    { x: 61.0, z: 65.2, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "Atlantic Palm Blvd" },
    { x: 117.0, z: 65.2, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "East Palm Cove Terrace" },
    { x: 153.0, z: 65.2, jitterX: 1.4, jitterZ: 1.2, island: "south", street: "Cape Coast East Ridge" },
    { x: -117.0, z: 79.0, jitterX: 1.4, jitterZ: 1.0, island: "south", street: "Golden Sands Beachfront Rd" },
    { x: -11.0, z: 79.0, jitterX: 1.2, jitterZ: 1.0, island: "south", street: "Jamestown Oceanfront Walk" },
    { x: 1.2, z: 79.0, jitterX: 1.2, jitterZ: 1.0, island: "south", street: "Oceanview Boardwalk Pl" },
    { x: 135.0, z: 79.0, jitterX: 1.4, jitterZ: 1.0, island: "south", street: "East Cape Promenade" },
    { x: -27.0, z: -156.5, jitterX: 1.0, jitterZ: 0.8, island: "north", street: "Volta Hydro Dam North Rd" },
    { x: 1.2, z: -128.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "North Ring Road Blvd" },
    { x: 43.5, z: -128.0, jitterX: 1.4, jitterZ: 1.2, island: "north", street: "Aviation Glidepath Ave" },
    { x: 79.0, z: -156.5, jitterX: 1.2, jitterZ: 0.8, island: "north", street: "Mount Obuasi North Crest" },
    { x: 135.0, z: -156.5, jitterX: 1.2, jitterZ: 0.8, island: "north", street: "Mole Reserve Perimeter Rd" },
    { x: 171.0, z: -128.0, jitterX: 1.2, jitterZ: 1.2, island: "north", street: "Kakum Reserve East Trail" },
    { x: -29.0, z: -81.0, jitterX: 1.0, jitterZ: 1.0, island: "north", street: "Kokomlemle Spillway Way" },
    { x: 1.2, z: -81.0, jitterX: 1.2, jitterZ: 1.0, island: "north", street: "Kotoka Airport Loop" },
    { x: 171.0, z: -96.0, jitterX: 1.2, jitterZ: 1.2, island: "north", street: "Sanso Gold Valley East" },
    { x: -26.5, z: -35.0, jitterX: 1.0, jitterZ: 1.0, island: "north", street: "Nima Zongo South Lane" },
    { x: 1.2, z: -35.0, jitterX: 1.2, jitterZ: 1.0, island: "north", street: "Achimota Sanctuary South" },
    { x: 14.0, z: -46.8, jitterX: 1.0, jitterZ: 0.7, island: "north", street: "Achimota Ring Rd" },
    { x: -26.5, z: 41.0, jitterX: 1.0, jitterZ: 1.0, island: "south", street: "Chorkor Strait West Ave" },
    { x: 14.0, z: 41.0, jitterX: 1.0, jitterZ: 1.0, island: "south", street: "National Bank South Pl" },
    { x: 28.0, z: 41.0, jitterX: 1.0, jitterZ: 1.0, island: "south", street: "Kejetia Strip North" },
    { x: -26.5, z: 65.2, jitterX: 1.0, jitterZ: 1.0, island: "south", street: "Tutuka Bay Estuary St" },
    { x: 28.0, z: 65.2, jitterX: 1.2, jitterZ: 1.0, island: "south", street: "Labone Boardwalk Lane" },
    { x: 28.0, z: 79.0, jitterX: 1.2, jitterZ: 0.9, island: "south", street: "Labone Waterfront Ave" },
  ].filter((s) => isClearOfMegaZones(s.x, s.z));
  const outerLandmarksList = [
    { id: "ext_mosque_kanda", kind: "mosque_kanda", name: "Obuasi Zongo Grand Mosque", desc: "Golden central dome, 4 minarets & marble courtyard", oldX: 1.2, oldZ: -46.8, r: 3.8 },
    { id: "ext_mosque_larabanga", kind: "mosque_larabanga", name: "Adansi Heritage Mosque", desc: "Historic Sudano-Sahelian whitewashed adobe mosque", oldX: -79.0, oldZ: -66.0, r: 3.6 },
    { id: "ext_mosque_zongo", kind: "mosque_kanda", name: "Tutuka Friday Mosque", desc: "District Friday prayer mosque & courtyard", oldX: 79.0, oldZ: -96.0, r: 3.8 },
    { id: "ext_cathedral_ridge", kind: "cathedral", name: "Anyinam Ridge Cathedral", desc: "Twin copper bell spires, rose stained glass & cloister", oldX: 43.5, oldZ: -22.6, r: 3.8 },
    { id: "ext_cathedral_south", kind: "cathedral", name: "Pra Riverfront Cathedral", desc: "Twin-spire cathedral & parish gardens", oldX: -61.0, oldZ: 27.6, r: 3.8 },
    { id: "ext_church_1", kind: "church", name: "Wawasi Hill Chapel", desc: "Historic stone spire & bell tower", oldX: -26.5, oldZ: -47.5, r: 3.3 },
    { id: "ext_church_2", kind: "church", name: "Gausu Grace Sanctuary", desc: "Suburban sanctuary & community hall", oldX: 61.0, oldZ: -81.0, r: 3.3 },
    { id: "ext_univ_upsa", kind: "school", name: "Adansi School of Mines & Commerce", desc: "Professional studies auditorium & modern lecture towers", oldX: 43.5, oldZ: -81.0, r: 3.8 },
    { id: "ext_univ_west", kind: "university", name: "Obuasi Technical University", desc: "Engineering quadrangle, library tower & lecture wings", oldX: -79.0, oldZ: -46.8, r: 4.0 },
    { id: "ext_school_1", kind: "school", name: "Obuasi Senior High Technical", desc: "Historic academy classrooms & assembly yard", oldX: -26.5, oldZ: -64.5, r: 3.6 },
    { id: "ext_school_2", kind: "school", name: "Anyinam Ridge Academy", desc: "District academy compound & sports court", oldX: 78.5, oldZ: -47.5, r: 3.6 },
    { id: "ext_school_3", kind: "school", name: "Bedieso Grammar School", desc: "West Obuasi secondary school campus", oldX: -98.0, oldZ: -66.0, r: 3.6 },
    { id: "ext_school_4", kind: "school", name: "Boete Secondary School", desc: "South-East academy & science block", oldX: 79.0, oldZ: 27.6, r: 3.6 },
    { id: "ext_black_star", kind: "black_star_gate", name: "Golden Valley Miners' Arch", desc: "Ceremonial triumphal arch crowned by the Golden Pick", oldX: 1.2, oldZ: 27.6, r: 3.8 },
    { id: "ext_nat_theatre", kind: "national_theatre", name: "Obuasi Civic Cultural Pavilion", desc: "Sculptural cantilevered white concert halls & Kente frieze", oldX: 43.5, oldZ: -7.9, r: 3.9 },
    { id: "ext_jamestown_fort", kind: "jamestown_fort", name: "Pra River Bastion & Barge Landing", desc: "Historic river bastion, watchtower & timber canoes", oldX: -43.5, oldZ: 27.6, r: 3.8 },
    { id: "ext_chop_garden", kind: "chop_bar_garden", name: "Obuasi Highlife Chop Bar Garden", desc: "Open-air thatched palapas, fufu kitchen & live highlife stage", oldX: -61.0, oldZ: -22.6, r: 3.5 },
    { id: "ext_lorry_park", kind: "lorry_park", name: "Obuasi Central Lorry Station", desc: "Bustling regional minibus depot & dispatch tower", oldX: -43.5, oldZ: -46.8, r: 3.6 },
    { id: "ext_fire_1", kind: "fire", oldX: -61.5, oldZ: -64.5, r: 3.4 },
    { id: "ext_fuel_1", kind: "fuel", oldX: 43.5, oldZ: -64.5, r: 3.4 },
    { id: "ext_hosp_1", kind: "hospital", name: "Obuasi Valley General Hospital", desc: "Major regional medical & trauma center", oldX: -61.0, oldZ: -47.5, r: 3.5 },
    { id: "ext_makola_1", kind: "makola", name: "Obuasi Central Wholesale Market", desc: "Sprawling multi-stall commercial market", oldX: -44.0, oldZ: -47.5, r: 3.8 },
    { id: "ext_hotel_1", kind: "hotel", oldX: 26.5, oldZ: -47.5, r: 3.3 },
    { id: "ext_bank_1", kind: "bank", oldX: 43.5, oldZ: -47.5, r: 3.8 },
    { id: "ext_lib_1", kind: "library", oldX: 61.0, oldZ: -47.5, r: 3.3 },
    { id: "ext_stad_1", kind: "stadium", name: "Horsey Park Obuasi Arena", desc: "Iconic Obuasi football & boxing bowl with floodlit grandstands", oldX: -44.0, oldZ: -23.2, r: 4.0 },
    { id: "ext_stad_2", kind: "stadium", name: "Tutuka Valley Stadium", desc: "East Obuasi athletics & football arena", oldX: 61.0, oldZ: -23.2, r: 4.0 },
    { id: "ext_police_1", kind: "police", oldX: -61.0, oldZ: -8.0, r: 3.3 },
    { id: "ext_cult_1", kind: "cultural", oldX: 61.0, oldZ: -8.0, r: 3.3 },
    { id: "ext_hotel_2", kind: "hotel", oldX: -78.5, oldZ: 6.2, r: 3.3 },
    { id: "ext_fuel_2", kind: "fuel", oldX: -61.0, oldZ: 6.2, r: 3.4 },
    { id: "ext_fuel_3", kind: "fuel", oldX: 44.0, oldZ: 6.2, r: 3.4 },
    { id: "ext_ferris_1", kind: "ferris", oldX: -61.0, oldZ: 23.5, r: 3.3 },
    { id: "ext_bball_1", kind: "basketball", oldX: -43.5, oldZ: 23.5, r: 3.3 },
    { id: "ext_transit_1", kind: "transit", oldX: 26.4, oldZ: 23.5, r: 3.3 },
    { id: "ext_bball_2", kind: "basketball", oldX: 43.5, oldZ: 23.5, r: 3.3 },
    { id: "ext_ferris_2", kind: "ferris", oldX: 61.0, oldZ: 23.5, r: 3.3 },
  ];
  const TURF_PLOT_ZONE_BOXES = [
    [-22, 24, -28, 16],    // Plot 1 -> zone_21 (Central High Street)
    [-68, -22, -28, 16],   // Plot 2 -> zone_20 (Rail Crossroads West)
    [-126, -68, -28, 16],  // Plot 3 -> zone_19 (Makola Market Square)
    [-54, -14, -74, -28],  // Plot 4 -> zone_14 (Apex Pit & Rail Rim)
    [-14, 34, -74, -28],   // Plot 5 -> zone_15 (Central Civic Basin)
    [24, 68, -28, 16],     // Plot 6 -> zone_22 (Osu Oxford Strip)
    [-50, 24, 16, 56],     // Plot 7 -> zone_26 (Chorkor Strait & Peak)
    [24, 68, 16, 56],      // Plot 8 -> zone_27 (Kejetia & Wetlands)
    [-126, -50, 16, 56],   // Plot 9 -> zone_25 (Sukura & Stadium)
    [-110, -44, 56, 96],   // Plot 10 -> zone_30 (Jamestown Creek)
    [-44, 4, 56, 96],      // Plot 11 -> zone_31 (Tutuka Rail & Trade Hub)
    [4, 54, 56, 96],       // Plot 12 -> zone_32 (Tema Harbour & Labone)
    [68, 185, -28, 16],    // Plot 13 -> zone_23 (Eastern Hub & Casino)
    [54, 185, 56, 96],     // Plot 14 -> zone_33 (East Port Escarpment)
    [68, 185, 16, 56],     // Plot 15 -> zone_28 (Sakumono Silos & Studio)
    [34, 90, -74, -28],    // Plot 16 -> zone_16 (East Ridge Racing Circuit)
    [90, 185, -74, -28],   // Plot 17 -> zone_17 (SecTech & Chem Synthesis)
    [-126, -54, -74, -28], // Plot 18 -> zone_13 (Kaneshie Industrial)
    [-182, -126, -28, 16], // Plot 19 -> zone_18 (West Marsh Synthesis)
    [-182, -126, 16, 56],  // Plot 20 -> zone_24 (Labadi West Coast)
    [-182, -126, -74, -28],// Plot 21 -> zone_12 (West Ashanti Cyber Pass)
    [-126, -70, -118, -74],// Plot 22 -> zone_7 (Pokuase Green Valley)
    [-70, -24, -118, -74], // Plot 23 -> zone_8 (Kokomlemle Tanker Terrace)
    [-24, 68, -118, -74],  // Plot 24 -> zone_9 (Kotoka West & Rail)
    [68, 128, -118, -74],  // Plot 25 -> zone_10 (Kotoka East & Smelter)
    [128, 185, -118, -74], // Plot 26 -> zone_11 (Royal Golf & Heliport)
    [-182, -126, -118, -74],// Plot 27 -> zone_6 (Aburi Executive Ridge)
    [-182, -70, -162, -118],// Plot 28 -> zone_1 (Nsawam Prison & Armory)
    [-70, -16, -162, -118], // Plot 29 -> zone_2 (Volta Dam & North Toll)
    [-16, 64, -162, -118],  // Plot 30 -> zone_3 (North Aviation Pass)
    [64, 110, -162, -118],  // Plot 31 -> zone_4 (Achimota Sanctuary)
    [110, 185, -162, -118], // Plot 32 -> zone_5 (Sanso Canopy Summit)
    [-182, -110, 56, 96],   // Plot 33 -> zone_29 (Iron Throne Overlook)
  ];
  const outerPlotItems = [
    ...Array.from({ length: 32 }, (_, idx) => {const plotId = idx + 1; return {id: `land_${plotId}`, type: "land_plot", plotId, name: `Plot ${plotId + 1}: Business Plot`, turfBox: TURF_PLOT_ZONE_BOXES[plotId],};}),
    { id: "fac_3", type: "fac_plot", plotId: 3, name: "Facility 2", oldX: -43.5, oldZ: -38.8 },
    { id: "fac_4", type: "fac_plot", plotId: 4, name: "Facility 3", oldX: 43.5, oldZ: -38.8 },
    { id: "fac_5", type: "fac_plot", plotId: 5, name: "Facility 4", oldX: -79.5, oldZ: -22.6 },
    { id: "fac_6", type: "fac_plot", plotId: 6, name: "Facility 5", oldX: 79.0, oldZ: -22.6 },
    { id: "fac_7", type: "fac_plot", plotId: 7, name: "Facility 6", oldX: 0.8, oldZ: 24.2 },
  ];
  const turfLandAssigned = [];
  const usedTurfSlotIndices = new Set();
  for (const lItem of outerPlotItems.filter((x) => x.type === "land_plot")) {
    const [minX, maxX, minZ, maxZ] = lItem.turfBox || [-180, 180, -160, 90];
    let slotIdx = rawOuterSlots.findIndex((s, i) => !usedTurfSlotIndices.has(i) && s.x >= minX && s.x <= maxX && s.z >= minZ && s.z <= maxZ);
    if (slotIdx === -1) {slotIdx = rawOuterSlots.findIndex((_, i) => !usedTurfSlotIndices.has(i));}
    if (slotIdx !== -1) {
      usedTurfSlotIndices.add(slotIdx);
      const s = rawOuterSlots[slotIdx];
      turfLandAssigned.push({
        ...lItem,
        x: Math.round((s.x + ((rand() - 0.5) * (s.jitterX || 1) * 0.5)) * 100) / 100,
        z: Math.round((s.z + ((rand() - 0.5) * (s.jitterZ || 1) * 0.5)) * 100) / 100,
        _slotX: s.x,
        _slotZ: s.z,
        rotY: (rand() - 0.5) * 0.16,
        street: s.street || lItem.name,
      });
    }
  }
  const availableOuterSlots = rawOuterSlots.filter((_, i) => !usedTurfSlotIndices.has(i));
  const southSlots = availableOuterSlots.filter((s) => s.island === "south");
  const northSlots = availableOuterSlots.filter((s) => s.island === "north");
  const southPlotItems = outerPlotItems.filter((p) => p.id === "fac_7");
  const southLandmarkItems = outerLandmarksList.filter((lm) =>
    ["ext_ferris_1", "ext_bball_1", "ext_transit_1", "ext_bball_2", "ext_ferris_2", "ext_black_star", "ext_jamestown_fort", "ext_cathedral_south", "ext_school_4",].includes(lm.id)
  );
  const assignedSouthAll = assignDerangedSlots([...southPlotItems, ...southLandmarkItems], southSlots, rand, 4.0);
  const usedSouthKeys = new Set(assignedSouthAll.map((a) => `${Math.round(a._slotX ?? a.x)},${Math.round(a._slotZ ?? a.z)}`));
  const remainingSlots = [...northSlots, ...southSlots.filter((s) => !usedSouthKeys.has(`${Math.round(s.x)},${Math.round(s.z)}`) && !assignedSouthAll.some((a) => Math.hypot(a.x - s.x, a.z - s.z) < 4.5)),];
  const southAssignedIds = new Set(assignedSouthAll.map((a) => a.id));
  const remainingItems = [...outerPlotItems.filter((p) => p.type !== "land_plot" && !southAssignedIds.has(p.id)), ...outerLandmarksList.filter((l) => !southAssignedIds.has(l.id)),];
  const assignedRemainingAll = assignDerangedSlots(remainingItems, remainingSlots, rand, 6.0);
  const allOuterAssigned = [...turfLandAssigned, ...assignedSouthAll, ...assignedRemainingAll];
  const outerLandmarks = allOuterAssigned.filter((x) => !x.type);
  for (const olm of outerLandmarks) {if (olm.name) {landmarkMetaList.push({id: olm.id, x: olm.x, z: olm.z, name: olm.name, desc: olm.desc || "Greater Obuasi district landmark",});}}
  const landPlotsMap = new Map();
  const facPlotsMap = new Map();
  landPlotsMap.set(0, { id: 0, x: dtLandPlot0.x, z: dtLandPlot0.z, name: "Plot 1: Business Plot", street: dtLandPlot0.street });
  facPlotsMap.set(2, { id: 2, x: dtFacPlot2.x, z: dtFacPlot2.z, name: "Facility 1", street: dtFacPlot2.street });
  for (const item of allOuterAssigned) {
    if (item.type === "land_plot") {landPlotsMap.set(item.plotId, { id: item.plotId, x: item.x, z: item.z, name: item.name, street: item.street });} else if (item.type === "fac_plot") {facPlotsMap.set(item.plotId, { id: item.plotId, x: item.x, z: item.z, name: item.name, street: item.street });}
  }
  const landCoords = Array.from({ length: 33 }, (_, i) => landPlotsMap.get(i));
  const frontCoords = [];
  const facilityCoords = [2, 3, 4, 5, 6, 7].map((id) => facPlotsMap.get(id));
  const cellTowerSlotPool = [
    { x: -135.0, z: -128.0 },
    { x: -114.0, z: -96.0 },
    { x: -135.0, z: -38.6 },
    { x: -84.6, z: -81.0 },
    { x: 26.8, z: -81.0 },
    { x: 76.8, z: -81.0 },
    { x: -64.0, z: -54.8 },
    { x: 46.8, z: -54.8 },
    { x: 135.0, z: -50.0 },
    { x: -82.0, z: -31.8 },
    { x: 76.8, z: -31.8 },
    { x: 46.8, z: -7.9 },
    { x: -82.0, z: 36.4 },
    { x: 14.0, z: 27.6 },
    { x: 76.8, z: 36.4 },
    { x: 153.0, z: 41.0 },
    { x: -117.0, z: 65.2 },
    { x: 135.0, z: 65.2 },
  ].filter((p) => isClearOfMegaZones(p.x, p.z));
  const cellTowerBrands = [
    { carrier: "GOLDTEL", accent: "#facc15" },
    { carrier: "ADANSINET", accent: "#ef4444" },
    { carrier: "ASHANTILINK", accent: "#2563eb" },
    { carrier: "GOLDTEL", accent: "#facc15" },
    { carrier: "ADANSINET", accent: "#ef4444" },
    { carrier: "ASHANTILINK", accent: "#2563eb" },
    { carrier: "GOLDTEL", accent: "#facc15" },
    { carrier: "ADANSINET", accent: "#ef4444" },
    { carrier: "ASHANTILINK", accent: "#2563eb" },
    { carrier: "GOLDTEL", accent: "#facc15" },
    { carrier: "ADANSINET", accent: "#ef4444" },
    { carrier: "ASHANTILINK", accent: "#2563eb" },
  ];
  const assignedCellTowers = assignDerangedSlots(cellTowerBrands.map((b, i) => ({ ...b, h: 8.8 + (i % 3) * 1.1, oldX: -999, oldZ: -999 })), cellTowerSlotPool, rand, 2.0);
  const lottoSlotPool = [
    { x: -17.4, z: -1.6, rotY: Math.PI / 2 },
    { x: -9.8, z: 4.8, rotY: 0 },
    { x: 3.1, z: -1.6, rotY: Math.PI },
    { x: 16.8, z: -1.6, rotY: -Math.PI / 2 },
    { x: 8.2, z: 4.8, rotY: 0 },
    { x: -4.2, z: -10.6, rotY: Math.PI },
    { x: -25.2, z: 25.4, rotY: 0 },
    { x: 25.2, z: 25.4, rotY: Math.PI },
  ];
  const lottoStyles = [
    { wall: "#15803d", trim: "#f8fafc", umbrella: "#eab308", board: 0, oldX: -4.4, oldZ: -5.2 },
    { wall: "#1d4ed8", trim: "#facc15", umbrella: "#22c55e", board: 1, oldX: 10.8, oldZ: 1.4 },
    { wall: "#eab308", trim: "#15803d", umbrella: "#ef4444", board: 2, oldX: -17.6, oldZ: 4.6 },
    { wall: "#b91c1c", trim: "#f8fafc", umbrella: "#2563eb", board: 3, oldX: 16.4, oldZ: 4.6 },
  ];
  const assignedLottoPool = [...lottoSlotPool].sort(() => rand() - 0.5).slice(0, 4);
  const heroLottoKiosks = lottoStyles.map((k, i) => ({...k, x: assignedLottoPool[i].x, z: assignedLottoPool[i].z, rotY: assignedLottoPool[i].rotY,}));
  const allLandmarkZones = [
    ...Object.values(downtownLandmarks).map((l) => ({
      id: l.id,
      x: l.x,
      z: l.z,
      hw: (l.hw || 1.9) + 0.25,
      hd: (l.hd || 1.5) + 0.25,
      minX: l.x - (l.hw || 1.9) - 0.25,
      maxX: l.x + (l.hw || 1.9) + 0.25,
      minZ: l.z - (l.hd || 1.5) - 0.25,
      maxZ: l.z + (l.hd || 1.5) + 0.25,
      cutRoads: false,
    })),
    ...outerLandmarks.map((olm) => {
      let hw = Math.min(3.8, (olm.r || 3.4) * 0.95);
      let hd = Math.min(3.0, (olm.r || 3.4) * 0.85);
      let cutRoads = false;
      let minX = olm.x - hw;
      let maxX = olm.x + hw;
      let minZ = olm.z - hd;
      let maxZ = olm.z + hd;
      if (olm.kind === "university" || olm.id === "ext_univ_west") {
        hw = 3.7;
        hd = 2.6;
        cutRoads = true;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "stadium" || olm.id === "ext_stad_1" || olm.id === "ext_stad_2") {
        hw = 3.6;
        hd = 2.8;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "mosque_kanda" || olm.kind === "mosque_larabanga") {
        hw = 3.6;
        hd = 2.8;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "cathedral") {
        hw = 3.6;
        hd = 2.8;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "black_star_gate" || olm.kind === "national_theatre" || olm.kind === "jamestown_fort") {
        hw = 3.6;
        hd = 2.8;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "makola" || olm.kind === "lorry_park" || olm.kind === "chop_bar_garden") {
        hw = 3.5;
        hd = 2.8;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "ferris") {
        hw = 2.1;
        hd = 2.1;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "basketball") {
        hw = 2.75;
        hd = 2.4;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "fuel") {
        hw = 2.25;
        hd = 1.65;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "bank") {
        hw = 2.4;
        hd = 2.0;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "hospital") {
        hw = 2.25;
        hd = 1.85;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      } else if (olm.kind === "school") {
        hw = 2.3;
        hd = 1.9;
        minX = olm.x - hw;
        maxX = olm.x + hw;
        minZ = olm.z - hd;
        maxZ = olm.z + hd;
      }
      return {id: olm.id, x: olm.x, z: olm.z, hw, hd, minX, maxX, minZ, maxZ, cutRoads,};
    }),
    {id: "golf", x: cp.golf.x, z: cp.golf.z, hw: 6.4, hd: 5.2, minX: cp.golf.x - 6.4, maxX: cp.golf.x + 6.4, minZ: cp.golf.z - 5.2, maxZ: cp.golf.z + 5.2, cutRoads: true,},
    {id: "airport", x: cp.airport.x, z: cp.airport.z, hw: 45.0, hd: 14.15, minX: cp.airport.x - 45.0, maxX: cp.airport.x + 45.0, minZ: cp.airport.z - 12.8, maxZ: cp.airport.z + 15.5, cutRoads: true,},
    {id: "obuasi_apex_mine", x: mine.x, z: mine.z, hw: mine.hw, hd: mine.hd, minX: mine.x - mine.hw, maxX: mine.x + mine.hw, minZ: mine.z - mine.hd, maxZ: mine.z + mine.hd, cutRoads: true,},
    {
      id: "makola_grand_market",
      x: makolaGrandMarket.x,
      z: makolaGrandMarket.z,
      hw: makolaGrandMarket.hw,
      hd: makolaGrandMarket.hd,
      minX: makolaGrandMarket.x - makolaGrandMarket.hw,
      maxX: makolaGrandMarket.x + makolaGrandMarket.hw,
      minZ: makolaGrandMarket.z - makolaGrandMarket.hd,
      maxZ: makolaGrandMarket.z + makolaGrandMarket.hd,
      cutRoads: true,
    },
    {
      id: "kejetia_lorry_station",
      x: kejetiaLorryStation.x,
      z: kejetiaLorryStation.z,
      hw: kejetiaLorryStation.hw,
      hd: kejetiaLorryStation.hd,
      minX: kejetiaLorryStation.x - kejetiaLorryStation.hw,
      maxX: kejetiaLorryStation.x + kejetiaLorryStation.hw,
      minZ: kejetiaLorryStation.z - kejetiaLorryStation.hd,
      maxZ: kejetiaLorryStation.z + kejetiaLorryStation.hd,
      cutRoads: true,
    },
    {
      id: "koforidua_sectech",
      x: koforiduaSecTech.x,
      z: koforiduaSecTech.z,
      hw: koforiduaSecTech.hw,
      hd: koforiduaSecTech.hd,
      minX: koforiduaSecTech.x - koforiduaSecTech.hw,
      maxX: koforiduaSecTech.x + koforiduaSecTech.hw,
      minZ: koforiduaSecTech.z - koforiduaSecTech.hd,
      maxZ: koforiduaSecTech.z + koforiduaSecTech.hd,
      cutRoads: true,
    },
    {id: "nsawam_prison", x: prison.x, z: prison.z, hw: prison.hw, hd: prison.hd, minX: prison.x - prison.hw, maxX: prison.x + prison.hw, minZ: prison.z - prison.hd, maxZ: prison.z + prison.hd, cutRoads: true,},
    ...taxiStations.map((ts) => ({id: ts.id, x: ts.x, z: ts.z, hw: 2.35, hd: 1.05, minX: ts.x - 2.35, maxX: ts.x + 2.35, minZ: ts.z - 1.05, maxZ: ts.z + 1.05, cutRoads: false,})),
    {id: "university", x: university.x, z: university.z, hw: 7.2, hd: 5.0, minX: university.x - 7.2, maxX: university.x + 7.2, minZ: university.z - 5.0, maxZ: university.z + 5.0, cutRoads: true,},
    ...REFUSE_DUMP_SITES.map((d) => ({id: d.id, x: d.x, z: d.z, hw: d.hw + 0.3, hd: d.hd + 0.3, minX: d.x - d.hw - 0.3, maxX: d.x + d.hw + 0.3, minZ: d.z - d.hd - 0.3, maxZ: d.z + d.hd + 0.3, cutRoads: false,})),
    ...GHETTO_SITES.map((g) => ({id: g.id, x: g.x, z: g.z, hw: g.hw + 0.3, hd: g.hd + 0.3, minX: g.x - g.hw - 0.3, maxX: g.x + g.hw + 0.3, minZ: g.z - g.hd - 0.3, maxZ: g.z + g.hd + 0.3, cutRoads: false,})),
    {id: "trainStation", x: trainStation.x, z: trainStation.z, hw: 7.8, hd: 3.2, minX: trainStation.x - 7.8, maxX: trainStation.x + 7.8, minZ: trainStation.z - 3.2, maxZ: trainStation.z + 3.2, cutRoads: true,},
    {id: "achimota", x: achimota.x, z: achimota.z, hw: 16.5, hd: 6.2, minX: achimota.x - 16.5, maxX: achimota.x + 16.5, minZ: achimota.z - 6.2, maxZ: achimota.z + 6.2, cutRoads: true,},
    {id: "harbour", x: harbour.x, z: harbour.z, hw: 22.0, hd: 14.0, minX: harbour.x - 22.0, maxX: harbour.x + 22.0, minZ: harbour.z - 8.0, maxZ: harbour.z + 20.0, cutRoads: true,},
    {
      id: "concert",
      x: concert.x,
      z: concert.z,
      hw: 24.0,
      hd: 14.0,
      minX: concert.x - (concert.rotY ? 31.0 : 14.5),
      maxX: concert.x + (concert.rotY ? 14.5 : 31.0),
      minZ: concert.z - 14.0,
      maxZ: concert.z + 14.0,
      cutRoads: false,
    },
    {id: "voltaDamLake", x: -43.5, z: -130.0, hw: 23.5, hd: 19.5, minX: -67.0, maxX: -20.0, minZ: -149.5, maxZ: -110.5, cutRoads: true,},
    {id: "wildlifeReserve", x: 135.0, z: -132.0, hw: 23.5, hd: 18.5, minX: 111.5, maxX: 158.5, minZ: -150.5, maxZ: -113.5, cutRoads: true,},
    {id: "mt_obuasi_mine_ridge", x: 85.0, z: -137.0, hw: 21.0, hd: 12.0, minX: 64.0, maxX: 106.0, minZ: -149.0, maxZ: -125.0, cutRoads: true, tunnelThrough: true,},
    {id: "mt_obuasi_gold_peak", x: 148.0, z: -103.0, hw: 18.0, hd: 10.0, minX: 130.0, maxX: 166.0, minZ: -113.0, maxZ: -93.0, cutRoads: true, tunnelThrough: true,},
    ...ferryTerminals.flatMap((ft) => [
      {id: `${ft.id}_north`, x: ft.x, z: ft.northZ - 0.8, hw: 3.2, hd: 1.8, minX: ft.x - 3.2, maxX: ft.x + 3.2, minZ: ft.northZ - 2.6, maxZ: ft.northZ + 1.0, cutRoads: false,},
      {id: `${ft.id}_south`, x: ft.x, z: ft.southZ + 0.8, hw: 3.2, hd: 1.8, minX: ft.x - 3.2, maxX: ft.x + 3.2, minZ: ft.southZ - 1.0, maxZ: ft.southZ + 2.6, cutRoads: false,},
    ]),
    ...assignedCellTowers.map((t, idx) => ({id: `tower_${idx}`, x: t.x, z: t.z, hw: 1.6, hd: 1.6, minX: t.x - 1.6, maxX: t.x + 1.6, minZ: t.z - 1.6, maxZ: t.z + 1.6, cutRoads: false,})),
    { x: -26.4, z: -9.6, hw: 2.6, hd: 2.0, minX: -29.0, maxX: -23.8, minZ: -11.6, maxZ: -7.6, cutRoads: false },
    { x: -24.8, z: -6.0, hw: 1.7, hd: 1.6, minX: -26.5, maxX: -23.1, minZ: -7.6, maxZ: -4.4, cutRoads: false },
    { x: -24.8, z: -0.2, hw: 1.9, hd: 1.6, minX: -26.7, maxX: -22.9, minZ: -1.8, maxZ: 1.4, cutRoads: false },
    { x: -26.6, z: 6.4, hw: 2.6, hd: 2.0, minX: -29.2, maxX: -24.0, minZ: 4.4, maxZ: 8.4, cutRoads: false },
    { x: 26.4, z: -9.8, hw: 2.1, hd: 1.9, minX: 24.3, maxX: 28.5, minZ: -11.7, maxZ: -7.9, cutRoads: false },
    { x: 29.5, z: -9.8, hw: 2.0, hd: 1.9, minX: 27.5, maxX: 31.5, minZ: -11.7, maxZ: -7.9, cutRoads: false },
    { x: 26.4, z: -5.8, hw: 2.1, hd: 1.8, minX: 24.3, maxX: 28.5, minZ: -7.6, maxZ: -4.0, cutRoads: false },
    { x: 29.5, z: -5.8, hw: 2.0, hd: 1.8, minX: 27.5, maxX: 31.5, minZ: -7.6, maxZ: -4.0, cutRoads: false },
    { x: 25.8, z: 6.3, hw: 2.4, hd: 2.0, minX: 23.4, maxX: 28.2, minZ: 4.3, maxZ: 8.3, cutRoads: false },
    { x: 29.5, z: 6.3, hw: 2.2, hd: 2.0, minX: 27.3, maxX: 31.7, minZ: 4.3, maxZ: 8.3, cutRoads: false },
    { id: "map_facility_mining", x: 98.0, z: -81.0, hw: 2.2, hd: 2.0, minX: 95.8, maxX: 100.2, minZ: -83.0, maxZ: -79.0, cutRoads: false },
    { id: "map_facility_farm", x: -98.0, z: -81.0, hw: 2.2, hd: 2.0, minX: -100.2, maxX: -95.8, minZ: -83.0, maxZ: -79.0, cutRoads: false },
    { id: "map_facility_methlab", x: 98.0, z: -46.8, hw: 2.2, hd: 2.0, minX: 95.8, maxX: 100.2, minZ: -48.8, maxZ: -44.8, cutRoads: false },
    { id: "map_facility_workshop", x: -98.0, z: -46.8, hw: 2.2, hd: 2.0, minX: -100.2, maxX: -95.8, minZ: -48.8, maxZ: -44.8, cutRoads: false },
    { id: "map_facility_clinic", x: -98.0, z: 38.0, hw: 2.2, hd: 2.0, minX: -100.2, maxX: -95.8, minZ: 36.0, maxZ: 40.0, cutRoads: false },
    { id: "map_facility_police", x: 26.5, z: -46.8, hw: 2.2, hd: 2.0, minX: 24.3, maxX: 28.7, minZ: -48.8, maxZ: -44.8, cutRoads: false },
    { id: "map_facility_mansion", x: -1.0, z: -22.6, hw: 2.2, hd: 2.0, minX: -3.2, maxX: 1.2, minZ: -24.6, maxZ: -20.6, cutRoads: false },
    { id: "map_facility_bank", x: -11.0, z: 27.6, hw: 2.2, hd: 2.0, minX: -13.2, maxX: -8.8, minZ: 25.6, maxZ: 29.6, cutRoads: false },
    { id: "map_facility_casino", x: 61.0, z: 38.0, hw: 2.2, hd: 2.0, minX: 58.8, maxX: 63.2, minZ: 36.0, maxZ: 40.0, cutRoads: false },
  ];
  const ridgeBuildingsAll = [{ kind: "villa", x: 17.6, z: 27.6, w: 2.7, d: 2.0 }, { kind: "tower", x: 39.2, z: 27.6, h: 6.8, w: 2.5, d: 2.0 },].filter((rb) => isClearOfMegaZones(rb.x, rb.z));
  for (const rb of ridgeBuildingsAll) {
    allLandmarkZones.push({
      x: rb.x,
      z: rb.z,
      hw: (rb.w || 2.6) * 0.55 + 0.35,
      hd: (rb.d || 2.0) * 0.55 + 0.35,
      minX: rb.x - (rb.w || 2.6) * 0.55 - 0.35,
      maxX: rb.x + (rb.w || 2.6) * 0.55 + 0.35,
      minZ: rb.z - (rb.d || 2.0) * 0.55 - 0.35,
      maxZ: rb.z + (rb.d || 2.0) * 0.55 + 0.35,
      cutRoads: false,
    });
  }
  const allPlotsSnapshot = [...landCoords, ...facilityCoords].filter(Boolean);
  const railCrossZs = [-14.8, -35.0, -51.5, 88.2];
  const railCrossXs = [-32.2, 32.6];
  const isChainSiteClear = (cx, cz, hw, hd) => {
    if (!isClearOfMegaZones(cx, cz, Math.max(hw, hd) * 0.55)) return false;
    const pts = [[cx, cz], [cx - hw, cz - hd], [cx + hw, cz - hd], [cx - hw, cz + hd], [cx + hw, cz + hd],];
    for (let i = 0; i < pts.length; i++) {
      const [px, pz] = pts[i];
      if (px < -173 || px > 175 || pz < -153 || pz > 88) return false;
      if (isPointInWater(px, pz)) return false;
      if (Math.abs(pz - getThamesRiverZ(px)) < 5.6) return false;
      if (Math.abs(px - getVoltaRiverX(pz)) < 5.6) return false;
      if (isPointInArtificialLake(px, pz, 1.5)) return false;
    }
    for (let i = 0; i < EW_ROAD_DEFS.length; i++) {const ew = EW_ROAD_DEFS[i]; if (cx + hw >= ew.xMin - 0.3 && cx - hw <= ew.xMax + 0.3 && Math.abs(cz - ew.z) < ew.w * 0.5 + 0.45 + hd) {return false;}}
    for (let i = 0; i < NS_ROAD_DEFS.length; i++) {const ns = NS_ROAD_DEFS[i]; if (cz + hd >= ns.zMin - 0.3 && cz - hd <= ns.zMax + 0.3 && Math.abs(cx - ns.x) < ns.w * 0.5 + 0.45 + hw) {return false;}}
    for (let i = 0; i < railCrossZs.length; i++) {if (Math.abs(cz - railCrossZs[i]) < 1.35 + hd) return false;}
    for (let i = 0; i < railCrossXs.length; i++) {if (Math.abs(cx - railCrossXs[i]) < 1.35 + hw) return false;}
    for (let i = 0; i < allLandmarkZones.length; i++) {const z = normalizeZoneBounds(allLandmarkZones[i], 0.55); if (cx + hw > z.minX && cx - hw < z.maxX && cz + hd > z.minZ && cz - hd < z.maxZ) {return false;}}
    for (let i = 0; i < allPlotsSnapshot.length; i++) {const p = allPlotsSnapshot[i]; if (Math.abs(cx - p.x) < hw + 2.75 && Math.abs(cz - p.z) < hd + 2.65) {return false;}}
    return true;
  };
  const chainCandidates = [
    { id: "chain_factory_1", kind: "factory", name: "Spintex Cocoa Processing Factory", x: 98.0, z: -66.0, hw: 5.4, hd: 4.5, rotY: 0 },
    { id: "chain_factory_2", kind: "factory", name: "Tema Aluminum Smelter Works", x: 117.0, z: -66.0, hw: 5.4, hd: 4.5, rotY: 0 },
    { id: "chain_factory_3", kind: "factory", name: "Ashanti Cement & Clinker Mill", x: 117.0, z: -46.8, hw: 5.4, hd: 2.8, rotY: 0 },
    { id: "chain_factory_4", kind: "factory", name: "Obuasi Steel & Foundry Works", x: 117.0, z: -22.6, hw: 5.4, hd: 3.4, rotY: 0 },
    { id: "chain_factory_5", kind: "factory", name: "Spintex Beverage Bottling Plant", x: 135.0, z: -22.6, hw: 5.4, hd: 3.4, rotY: 0 },
    { id: "chain_factory_6", kind: "factory", name: "Kaneshie Textile & Garment Factory", x: -117.0, z: -46.8, hw: 5.4, hd: 2.8, rotY: 0 },
    { id: "chain_factory_7", kind: "factory", name: "West Industrial Plastics Mill", x: -135.0, z: -46.8, hw: 5.2, hd: 2.8, rotY: 0 },
    { id: "chain_shop_1", kind: "shop", name: "Osu Golden Mile Shop Parade", x: 13.3, z: 41.0, hw: 5.2, hd: 4.4, rotY: 0 },
    { id: "chain_shop_2", kind: "shop", name: "Korle Commercial Shopping Arcade", x: -11.0, z: 41.0, hw: 5.0, hd: 4.4, rotY: 0 },
    { id: "chain_shop_3", kind: "shop", name: "Kaneshie Electronics Shop Row", x: -61.0, z: -31.8, hw: 5.4, hd: 1.7, rotY: 0 },
    { id: "chain_shop_4", kind: "shop", name: "Spintex Cold Store & Retail Strip", x: 79.0, z: -22.6, hw: 5.4, hd: 3.4, rotY: 0 },
    { id: "chain_shop_5", kind: "shop", name: "Tema Community Retail Plaza", x: 98.0, z: 41.0, hw: 5.4, hd: 4.4, rotY: 0 },
    { id: "chain_shop_6", kind: "shop", name: "Mamprobi Market Shop Chain", x: -79.0, z: 41.0, hw: 5.4, hd: 4.4, rotY: 0 },
    { id: "chain_shop_7", kind: "shop", name: "East Legon Boutique Arcade", x: 43.5, z: -66.0, hw: 5.0, hd: 4.4, rotY: 0 },
    { id: "chain_shop_8", kind: "shop", name: "Adansi High Street Mart Row", x: 61.0, z: -4.9, hw: 5.2, hd: 4.2, rotY: 0 },
    { id: "chain_farm_1", kind: "farm", name: "Aburi Highland Cocoa Farm", x: -135.0, z: -144.0, hw: 5.8, hd: 4.6, rotY: 0 },
    { id: "chain_farm_2", kind: "farm", name: "Nsawam Pineapple & Maize Estate", x: -117.0, z: -144.0, hw: 5.8, hd: 4.6, rotY: 0 },
    { id: "chain_farm_3", kind: "farm", name: "Pokuase Greenhouse Crop Farm", x: -98.0, z: -144.0, hw: 5.8, hd: 4.6, rotY: 0 },
    { id: "chain_farm_4", kind: "farm", name: "West Valley Cassava & Poultry Farm", x: -153.0, z: -66.0, hw: 5.4, hd: 4.6, rotY: 0 },
    { id: "chain_farm_5", kind: "farm", name: "Sakumono Irrigated Crop Farm", x: 135.0, z: 41.0, hw: 5.8, hd: 4.6, rotY: 0 },
    { id: "chain_farm_6", kind: "farm", name: "Prampram Coastal Orchard & Silos", x: 153.0, z: 41.0, hw: 5.4, hd: 4.6, rotY: 0 },
    { id: "chain_farm_7", kind: "farm", name: "Gbawe Foothills Agribusiness Farm", x: -153.0, z: -96.0, hw: 5.4, hd: 4.6, rotY: 0 },
    { id: "chain_container_1", kind: "container", name: "Harbour West Container Terminal", x: 61.0, z: 79.0, hw: 5.8, hd: 4.0, rotY: 0 },
    { id: "chain_container_2", kind: "container", name: "Tema Meridian Container Stack", x: 117.0, z: 79.0, hw: 5.8, hd: 4.0, rotY: 0 },
    { id: "chain_container_3", kind: "container", name: "East Port Intermodal Container Yard", x: 135.0, z: 79.0, hw: 5.8, hd: 4.0, rotY: 0 },
    { id: "chain_container_4", kind: "container", name: "Dry-Port Rail Container Depot", x: 98.0, z: 65.2, hw: 5.8, hd: 4.0, rotY: 0 },
    { id: "chain_container_5", kind: "container", name: "Spintex Bonded Container Logistics", x: 79.0, z: -4.9, hw: 5.6, hd: 4.2, rotY: 0 },
    { id: "chain_container_6", kind: "container", name: "North Freight Container Hub", x: -79.0, z: -81.0, hw: 5.6, hd: 3.8, rotY: 0 },
  ];
  const chainSites = [];
  for (let ci = 0; ci < chainCandidates.length; ci++) {
    const cs = chainCandidates[ci];
    if (!isChainSiteClear(cs.x, cs.z, cs.hw, cs.hd)) continue;
    chainSites.push(cs);
    allLandmarkZones.push({id: cs.id, x: cs.x, z: cs.z, hw: cs.hw, hd: cs.hd, minX: cs.x - cs.hw, maxX: cs.x + cs.hw, minZ: cs.z - cs.hd, maxZ: cs.z + cs.hd, cutRoads: false,});
    landmarkMetaList.push({
      id: cs.id,
      x: cs.x,
      z: cs.z,
      name: cs.name,
      desc:
        cs.kind === "factory"
          ? "Industrial manufacturing plant with smokestacks, silos & freight bays"
          : cs.kind === "shop"
          ? "Connected commercial retail shop parade & customer arcade"
          : cs.kind === "farm" ? "Cultivated agricultural farmstead with greenhouses, crop rows & silos" : "Intermodal ISO shipping container depot with gantry cranes & stacked freight",
    });
  }
  const alleyCandidates = [
    { id: "alley_makola_w", x: -97.0, z: -4.9, len: 11.4, axis: "ns", tier: "busy" },
    { id: "alley_makola_n", x: -79.0, z: -22.6, len: 12.2, axis: "ew", tier: "busy" },
    { id: "alley_highst_w", x: -61.0, z: -4.9, len: 10.6, axis: "ns", tier: "busy" },
    { id: "alley_osu_e", x: 43.5, z: -4.9, len: 11.4, axis: "ns", tier: "busy" },
    { id: "alley_kejetia_w", x: 28.5, z: 41.0, len: 12.8, axis: "ns", tier: "busy" },
    { id: "alley_kejetia_e", x: 61.0, z: 41.0, len: 12.4, axis: "ns", tier: "busy" },
    { id: "alley_sectech_e", x: 98.0, z: -66.0, len: 11.8, axis: "ns", tier: "quiet" },
    { id: "alley_sectech_n", x: 79.0, z: -81.0, len: 12.0, axis: "ew", tier: "quiet" },
    { id: "alley_north_w1", x: -98.0, z: -66.0, len: 11.6, axis: "ns", tier: "quiet" },
    { id: "alley_north_w2", x: -79.0, z: -66.0, len: 11.6, axis: "ns", tier: "quiet" },
    { id: "alley_north_w3", x: -117.0, z: -35.2, len: 10.8, axis: "ns", tier: "quiet" },
    { id: "alley_south_w1", x: -79.0, z: 41.0, len: 12.0, axis: "ns", tier: "quiet" },
    { id: "alley_south_w2", x: -98.0, z: 41.0, len: 12.0, axis: "ns", tier: "quiet" },
    { id: "alley_south_c1", x: 13.3, z: 41.0, len: 12.4, axis: "ns", tier: "quiet" },
    { id: "alley_south_c2", x: -8.0, z: 41.0, len: 12.4, axis: "ns", tier: "quiet" },
    { id: "alley_east_r1", x: 98.0, z: -4.9, len: 11.2, axis: "ns", tier: "quiet" },
    { id: "alley_east_r2", x: 117.0, z: -35.2, len: 11.0, axis: "ns", tier: "quiet" },
    { id: "alley_east_r3", x: 117.0, z: 41.0, len: 12.0, axis: "ns", tier: "quiet" },
    { id: "alley_suburb_nw", x: -117.0, z: -96.0, len: 11.6, axis: "ew", tier: "quiet" },
    { id: "alley_suburb_ne", x: 117.0, z: -66.0, len: 11.6, axis: "ew", tier: "quiet" },
    { id: "alley_suburb_sw", x: -117.0, z: 27.6, len: 11.6, axis: "ew", tier: "quiet" },
    { id: "alley_suburb_se", x: 117.0, z: 27.6, len: 11.6, axis: "ew", tier: "quiet" },
    { id: "alley_west_hills_n", x: -135.0, z: -96.0, len: 11.4, axis: "ew", tier: "quiet" },
    { id: "alley_west_hills_m", x: -135.0, z: -35.2, len: 11.2, axis: "ns", tier: "quiet" },
    { id: "alley_east_ridge_m", x: 135.0, z: -35.2, len: 11.2, axis: "ns", tier: "quiet" },
    { id: "alley_south_coast_w", x: -98.0, z: 65.2, len: 11.6, axis: "ew", tier: "quiet" },
    { id: "alley_south_coast_c", x: 1.2, z: 65.2, len: 11.6, axis: "ew", tier: "quiet" },
    { id: "alley_south_coast_e", x: 117.0, z: 65.2, len: 11.6, axis: "ew", tier: "quiet" },
  ];
  const cityAlleys = alleyCandidates.filter((al) => {
    const halfL = (al.len || 10) * 0.5;
    const ahw = al.axis === "ns" ? 1.4 : halfL + 0.4;
    const ahd = al.axis === "ns" ? halfL + 0.4 : 1.4;
    if (!isClearOfMegaZones(al.x, al.z, Math.max(ahw, ahd) * 0.45)) return false;
    if (isPointInWater(al.x, al.z)) return false;
    if (al.axis === "ns") {if (isPointInWater(al.x, al.z - halfL * 0.85) || isPointInWater(al.x, al.z + halfL * 0.85)) return false;} else {if (isPointInWater(al.x - halfL * 0.85, al.z) || isPointInWater(al.x + halfL * 0.85, al.z)) return false;}
    for (let i = 0; i < allLandmarkZones.length; i++) {
      const z = normalizeZoneBounds(allLandmarkZones[i], 0.4);
      if (al.x + ahw > z.minX && al.x - ahw < z.maxX && al.z + ahd > z.minZ && al.z - ahd < z.maxZ) {return false;}
    }
    for (const p of [...landCoords, ...facilityCoords]) {if (!p) continue; if (Math.abs(al.x - p.x) < ahw + 2.3 && Math.abs(al.z - p.z) < ahd + 2.2) {return false;}}
    return true;
  });
  const interiorCarPaths = [];
  const nsCols = [-162.0, -144.0, -126.0, -108.0, -88.0, -70.0, -52.0, -35.0, -19.2, 22.0, 35.0, 52.0, 70.0, 88.0, 108.0, 126.0, 144.0, 162.0];
  const ewRows = [-152.0, -136.0, -120.0, -104.0, -88.0, -74.0, -58.0, -42.0, -28.5, -16.8, -12.6, 2.8, 9.8, 22.8, 32.4, 49.6, 58.4, 72.0, 86.0];
  const layoutPreviewForPaths = {allLandmarkZones, allPlayerPlotCoords: allPlotsSnapshot,};
  for (let zi = 0; zi < ewRows.length - 1; zi++) {
    const zTop = ewRows[zi];
    const zBot = ewRows[zi + 1];
    const spanZ = zBot - zTop;
    if (spanZ < 11.2) continue;
    const zMid = Math.round(((zTop + zBot) * 0.5) * 100) / 100;
    if (Math.abs(zMid - 16.3) < 6.4) continue;
    if (railCrossZs.some((rz) => Math.abs(zMid - rz) < 2.2)) continue;
    for (let xi = 0; xi < nsCols.length - 1; xi++) {
      const x1 = nsCols[xi];
      const x2 = nsCols[xi + 1];
      if (x2 - x1 < 13.0) continue;
      if (((xi + zi) % 3) === 2) continue;
      if (segmentIntersectsObstacle(x1, zMid, x2, zMid, layoutPreviewForPaths, 1.35)) continue;
      interiorCarPaths.push({id: `car_path_ew_${xi}_${zi}`, axis: "ew", x1, z1: zMid, x2, z2: zMid, perp1: zTop, perp2: zBot,});
    }
  }
  for (let xi = 0; xi < nsCols.length - 1; xi++) {
    const xLeft = nsCols[xi];
    const xRight = nsCols[xi + 1];
    const spanX = xRight - xLeft;
    if (spanX < 14.5) continue;
    const xMid = Math.round(((xLeft + xRight) * 0.5) * 100) / 100;
    if (Math.abs(xMid - -43.5) < 6.8) continue;
    if (railCrossXs.some((rx) => Math.abs(xMid - rx) < 2.2)) continue;
    for (let zi = 0; zi < ewRows.length - 1; zi++) {
      const z1 = ewRows[zi];
      const z2 = ewRows[zi + 1];
      if (z2 - z1 < 10.5) continue;
      if (((xi * 2 + zi) % 4) !== 1) continue;
      if (segmentIntersectsObstacle(xMid, z1, xMid, z2, layoutPreviewForPaths, 1.35)) continue;
      const hitsAlley = cityAlleys.some((al) => Math.abs(al.x - xMid) < 2.5 && al.z > z1 && al.z < z2);
      if (hitsAlley) continue;
      interiorCarPaths.push({id: `car_path_ns_${xi}_${zi}`, axis: "ns", x1: xMid, z1, x2: xMid, z2, perp1: xLeft, perp2: xRight,});
    }
  }
  return {
    seed,
    mega: {
      airport: cp.airport,
      mine,
      makolaGrandMarket,
      kejetiaLorryStation,
      koforiduaSecTech,
      prison,
      university,
      golf: cp.golf,
      racing: cp.racing,
      concert,
      harbour,
      trainStation,
      achimota,
      voltaDamLake: { x: -43.5, z: -130.0, damZ: -112.0, hw: 23.5, hd: 19.5 },
      wildlifeReserve: { x: 135.0, z: -132.0, hw: 23.5, hd: 18.5 },
    },
    taxiStations,
    cityAlleys,
    interiorCarPaths,
    chainSites,
    ferryTerminals,
    downtownLandmarks,
    landmarkMetaList,
    outerLandmarks,
    refuseDumps: REFUSE_DUMP_SITES,
    ridgeBuildings: ridgeBuildingsAll,
    landCoords,
    frontCoords,
    facilityCoords,
    allPlayerPlotCoords: [...landCoords, ...facilityCoords],
    cellTowers: assignedCellTowers,
    heroLottoKiosks,
    allLandmarkZones,
  };
}
export const EW_ROAD_DEFS = [
  { z: -152.0, w: 2.0, xMin: -174.0, xMax: 176.0, kind: "arterial", roadTier: 2, busyness: "quiet" },
  { z: -136.0, w: 2.2, xMin: -174.0, xMax: 176.0, kind: "highway", roadTier: 2, busyness: "quiet" },
  { z: -120.0, w: 2.0, xMin: -174.0, xMax: 176.0, kind: "arterial", roadTier: 2, busyness: "quiet" },
  { z: -104.0, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "highway", roadTier: 3, busyness: "moderate" },
  { z: -88.0, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "highway", roadTier: 2, busyness: "moderate" },
  { z: -74.0, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "highway", roadTier: 1, busyness: "moderate" },
  { z: -58.0, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "highway", roadTier: 2, busyness: "moderate" },
  { z: -42.0, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "highway", roadTier: 1, busyness: "busy" },
  { z: -28.5, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "highway", roadTier: 2, busyness: "busy" },
  { z: -16.8, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "highway", roadTier: 3, busyness: "busy" },
  { z: -12.6, w: 2.0, xMin: -176.0, xMax: 178.0, kind: "arterial", roadTier: 1, busyness: "busy" },
  { z: 2.8, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "arterial", roadTier: 4, busyness: "busy" },
  { z: 9.8, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "arterial", roadTier: 3, busyness: "busy" },
  { z: 22.8, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "highway", roadTier: 4, busyness: "busy" },
  { z: 32.4, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "highway", roadTier: 4, busyness: "busy" },
  { z: 49.6, w: 2.2, xMin: -176.0, xMax: 178.0, kind: "highway", roadTier: 3, busyness: "moderate" },
  { z: 58.4, w: 2.0, xMin: -174.0, xMax: 176.0, kind: "arterial", roadTier: 1, busyness: "quiet" },
  { z: 72.0, w: 2.2, xMin: -174.0, xMax: 176.0, kind: "highway", roadTier: 2, busyness: "quiet" },
  { z: 86.0, w: 2.2, xMin: -174.0, xMax: 176.0, kind: "highway", roadTier: 2, busyness: "quiet" },
];
export const NS_ROAD_DEFS = [
  { x: -162.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 3, busyness: "quiet" },
  { x: -144.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 3, busyness: "quiet" },
  { x: -126.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 3, busyness: "quiet" },
  { x: -108.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 2, busyness: "quiet" },
  { x: -88.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 2, busyness: "busy" },
  { x: -70.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 4, busyness: "busy" },
  { x: -52.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 2, busyness: "moderate" },
  { x: -35.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 1, busyness: "busy" },
  { x: -19.2, w: 1.8, zMin: -152.0, zMax: 86.0, kind: "arterial", roadTier: 1, busyness: "busy" },
  { x: 4.6, w: 1.8, zMin: -16.8, zMax: 22.8, kind: "arterial", roadTier: 3, busyness: "busy" },
  { x: 22.0, w: 1.8, zMin: -152.0, zMax: 86.0, kind: "arterial", roadTier: 1, busyness: "busy" },
  { x: 35.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 2, busyness: "busy" },
  { x: 52.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 3, busyness: "busy" },
  { x: 70.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 3, busyness: "moderate" },
  { x: 88.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 1, busyness: "moderate" },
  { x: 108.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 1, busyness: "quiet" },
  { x: 126.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 2, busyness: "quiet" },
  { x: 144.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 3, busyness: "quiet" },
  { x: 162.0, w: 2.2, zMin: -152.0, zMax: 86.0, kind: "highway", roadTier: 4, busyness: "quiet" },
];
export function getThamesRiverZ(x) {return 16.3 + Math.sin(x * 0.082) * 0.22 + Math.cos(x * 0.16) * 0.08;}
export function getThamesRiverSlope(x) {return Math.cos(x * 0.082) * 0.082 * 0.22 - Math.sin(x * 0.16) * 0.16 * 0.08;}
export function getVoltaRiverX(z) {return -43.5 + Math.sin(z * 0.068) * 0.26 + Math.cos(z * 0.14) * 0.09;}
export function getVoltaRiverSlope(z) {return Math.cos(z * 0.068) * 0.068 * 0.26 - Math.sin(z * 0.14) * 0.14 * 0.09;}
export const RIVER_BRIDGES = [
  { x: -162.0, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#f8fafc" },
  { x: -144.0, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#fbbf24" },
  { x: -126.0, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#f8fafc" },
  { x: -108.0, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#fbbf24" },
  { x: -88.0, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#fef3c7" },
  { x: -70.0, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#f59e0b" },
  { x: -52.0, w: 2.6, kind: "westminster", color: "#d6d3d1", neon: "#fde68a" },
  { x: -35.0, w: 2.8, kind: "tower_bridge", color: "#94a3b8", neon: "#fbbf24" },
  { x: -19.2, w: 2.4, kind: "arch", color: "#f1f5f9", neon: "#f8fafc" },
  { x: 4.6, w: 2.8, kind: "tower_bridge", color: "#94a3b8", neon: "#fef3c7" },
  { x: 22.0, w: 2.6, kind: "arch", color: "#f1f5f9", neon: "#f8fafc" },
  { x: 35.0, w: 2.8, kind: "arch", color: "#e2e8f0", neon: "#f59e0b" },
  { x: 52.0, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#fbbf24" },
  { x: 70.0, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#f8fafc" },
  { x: 88.0, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#fde68a" },
  { x: 108.0, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#f59e0b" },
  { x: 126.0, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#fef3c7" },
  { x: 144.0, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#f59e0b" },
  { x: 162.0, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#fef3c7" },
];
export const VOLTA_RIVER_BRIDGES = [
  { z: -152.0, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#f8fafc" },
  { z: -104.0, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#f59e0b" },
  { z: -88.0, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#fbbf24" },
  { z: -74.0, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#fef3c7" },
  { z: -58.0, w: 2.8, kind: "westminster", color: "#d6d3d1", neon: "#fde68a" },
  { z: -42.0, w: 2.8, kind: "arch", color: "#f1f5f9", neon: "#f8fafc" },
  { z: -28.5, w: 2.8, kind: "tower_bridge", color: "#94a3b8", neon: "#fef3c7" },
  { z: -16.8, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#f59e0b" },
  { z: -12.6, w: 2.6, kind: "westminster", color: "#d6d3d1", neon: "#fde68a" },
  { z: 2.8, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#fbbf24" },
  { z: 9.8, w: 2.6, kind: "westminster", color: "#d6d3d1", neon: "#f8fafc" },
  { z: 22.8, w: 2.8, kind: "arch", color: "#f1f5f9", neon: "#f59e0b" },
  { z: 32.4, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#fde68a" },
  { z: 49.6, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#fef3c7" },
  { z: 58.4, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#f8fafc" },
  { z: 72.0, w: 2.6, kind: "arch", color: "#cbd5e1", neon: "#fbbf24" },
  { z: 86.0, w: 2.6, kind: "arch", color: "#e2e8f0", neon: "#fef3c7" },
];
export const VOLTA_ARTIFICIAL_LAKE = {x: -43.5, z: -131.0, rx: 19.5, rz: 15.0, damZ: -112.0,};
export function isPointInArtificialLake(x, z, pad = 0) {
  const dx = (x - VOLTA_ARTIFICIAL_LAKE.x) / (VOLTA_ARTIFICIAL_LAKE.rx + pad);
  const dz = (z - VOLTA_ARTIFICIAL_LAKE.z) / (VOLTA_ARTIFICIAL_LAKE.rz + pad);
  if (dx * dx + dz * dz <= 1.0 && z <= VOLTA_ARTIFICIAL_LAKE.damZ + pad * 0.5) {return true;}
  return false;
}
export const MOUNTAIN_TUNNELS = [
  {id: "tunnel_obuasi_ridge_ew", massifId: "mt_obuasi_mine_ridge", axis: "ew", coord: -136.0, start: 67.0, end: 102.0, roadWidth: 2.2, label: "OBUASI RIDGE TUNNEL",},
  {id: "tunnel_obuasi_west_ns", massifId: "mt_obuasi_mine_ridge", axis: "ns", coord: 70.0, start: -145.6, end: -128.4, roadWidth: 2.2, label: "ASHANTI PASS TUNNEL",},
  {id: "tunnel_obuasi_mine_ns", massifId: "mt_obuasi_mine_ridge", axis: "ns", coord: 88.0, start: -146.2, end: -127.8, roadWidth: 2.2, label: "OBUASI MINE TUNNEL",},
  {id: "tunnel_gold_peak_ew", massifId: "mt_obuasi_gold_peak", axis: "ew", coord: -104.0, start: 132.8, end: 163.2, roadWidth: 2.2, label: "GOLD PEAK TUNNEL",},
  {id: "tunnel_gold_peak_ns_w", massifId: "mt_obuasi_gold_peak", axis: "ns", coord: 144.0, start: -110.6, end: -95.4, roadWidth: 2.2, label: "ADANSI PEAK TUNNEL",},
  {id: "tunnel_gold_peak_ns_e", massifId: "mt_obuasi_gold_peak", axis: "ns", coord: 162.0, start: -109.6, end: -96.4, roadWidth: 2.2, label: "EAST RIDGE TUNNEL",},
];
export function isPointInMountainTunnel(x, z, pad = 0.45) {
  for (let i = 0; i < MOUNTAIN_TUNNELS.length; i++) {
    const t = MOUNTAIN_TUNNELS[i];
    const halfW = t.roadWidth * 0.5 + pad;
    if (t.axis === "ew") {if (Math.abs(z - t.coord) <= halfW && x >= t.start - 6.0 && x <= t.end + 6.0) return true;} else {if (Math.abs(x - t.coord) <= halfW && z >= t.start - 6.0 && z <= t.end + 6.0) return true;}
  }
  return false;
}
export function isPointNearMountainTunnelPortal(x, z, portalMargin = 2.6, sideMargin = 2.8) {
  for (let i = 0; i < MOUNTAIN_TUNNELS.length; i++) {
    const t = MOUNTAIN_TUNNELS[i];
    if (t.axis === "ew") {if (Math.abs(z - t.coord) <= sideMargin) {if (Math.abs(x - (t.start - 1.5)) <= portalMargin || Math.abs(x - (t.end + 1.5)) <= portalMargin) {return true;}}} else {if (Math.abs(x - t.coord) <= sideMargin) {if (Math.abs(z - (t.start - 1.5)) <= portalMargin || Math.abs(z - (t.end + 1.5)) <= portalMargin) {return true;}}}
  }
  return false;
}
export function isSegmentOnMountainTunnel(x1, z1, x2, z2, massifId = null) {
  for (let i = 0; i < MOUNTAIN_TUNNELS.length; i++) {
    const t = MOUNTAIN_TUNNELS[i];
    if (massifId && t.massifId !== massifId) continue;
    if (t.axis === "ew") {if (Math.abs(z1 - t.coord) <= 1.25 && Math.abs(z2 - t.coord) <= 1.25) return true;} else {if (Math.abs(x1 - t.coord) <= 1.25 && Math.abs(x2 - t.coord) <= 1.25) return true;}
  }
  return false;
}
export function isOnThamesBridge(x, z, margin = 0.08) {
  for (let i = 0; i < RIVER_BRIDGES.length; i++) {const b = RIVER_BRIDGES[i]; if (Math.abs(x - b.x) <= b.w * 0.5 + margin) {const bz = getThamesRiverZ(b.x); if (Math.abs(z - bz) <= 5.65) return b;}}
  return null;
}
export function isOnVoltaBridge(x, z, margin = 0.08) {
  for (let i = 0; i < VOLTA_RIVER_BRIDGES.length; i++) {const b = VOLTA_RIVER_BRIDGES[i]; if (Math.abs(z - b.z) <= b.w * 0.5 + margin) {const bx = getVoltaRiverX(b.z); if (Math.abs(x - bx) <= 5.65) return b;}}
  return null;
}
const CONF_X = getVoltaRiverX(16.3);
const CONF_Z = getThamesRiverZ(CONF_X);
export function isPointInWater(x, z, cutBoxes = null) {
  if (x < -178.5 || x > 180.5 || z < -158.0 || z > 92.5) return true;
  const thamesZ = getThamesRiverZ(x);
  if (Math.abs(z - thamesZ) < 4.92 && !isOnThamesBridge(x, z)) {return true;}
  const voltaX = getVoltaRiverX(z);
  if (Math.abs(x - voltaX) < 4.92 && !isOnVoltaBridge(x, z)) {return true;}
  if (isPointInArtificialLake(x, z, 0.5)) {return true;}
  if (Math.abs(x - CONF_X) < 5.25 && Math.abs(z - CONF_Z) < 5.25 && !isOnThamesBridge(x, z) && !isOnVoltaBridge(x, z)) {return true;}
  if (cutBoxes) {for (let i = 0; i < cutBoxes.length; i++) {const cb = cutBoxes[i]; if (Math.abs(x - cb.x) < cb.hw && Math.abs(z - cb.z) < cb.hd) {return true;}}}
  return false;
}
export function segmentCrossesWater(x1, z1, x2, z2, cutBoxes = null) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const steps = Math.max(4, Math.ceil(len / 0.45));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const z = z1 + (z2 - z1) * t;
    if (isPointInWater(x, z, cutBoxes)) return true;
  }
  return false;
}
export function segmentIntersectsAABB(x1, z1, x2, z2, minX, maxX, minZ, maxZ) {
  let t0 = 0.0;
  let t1 = 1.0;
  const dx = x2 - x1;
  const dz = z2 - z1;
  if (Math.abs(dx) < 1e-8) {if (x1 < minX || x1 > maxX) return false;} else {
    const invDx = 1.0 / dx;
    let tx0 = (minX - x1) * invDx;
    let tx1 = (maxX - x1) * invDx;
    if (tx0 > tx1) {
      const tmp = tx0;
      tx0 = tx1;
      tx1 = tmp;
    }
    t0 = Math.max(t0, tx0);
    t1 = Math.min(t1, tx1);
    if (t0 > t1) return false;
  }
  if (Math.abs(dz) < 1e-8) {if (z1 < minZ || z1 > maxZ) return false;} else {
    const invDz = 1.0 / dz;
    let tz0 = (minZ - z1) * invDz;
    let tz1 = (maxZ - z1) * invDz;
    if (tz0 > tz1) {
      const tmp = tz0;
      tz0 = tz1;
      tz1 = tmp;
    }
    t0 = Math.max(t0, tz0);
    t1 = Math.min(t1, tz1);
    if (t0 > t1) return false;
  }
  return t1 >= t0 && t1 >= 0.0 && t0 <= 1.0;
}
export function segmentIntersectsObstacle(x1, z1, x2, z2, layout, pad = 0.55) {
  if (segmentCrossesWater(x1, z1, x2, z2)) return true;
  const zones = layout?.allLandmarkZones || [];
  for (let i = 0; i < zones.length; i++) {
    const zone = zones[i];
    if (zone.tunnelThrough && isSegmentOnMountainTunnel(x1, z1, x2, z2, zone.id)) {continue;}
    const b = normalizeZoneBounds(zone, pad);
    if (segmentIntersectsAABB(x1, z1, x2, z2, b.minX, b.maxX, b.minZ, b.maxZ)) {return true;}
  }
  const plots = layout?.allPlayerPlotCoords || [];
  for (let i = 0; i < plots.length; i++) {
    const pl = plots[i];
    const hw = (pl.hw || 1.8) + pad;
    const hd = (pl.hd || 1.8) + pad;
    if (segmentIntersectsAABB(x1, z1, x2, z2, pl.x - hw, pl.x + hw, pl.z - hd, pl.z + hd)) {return true;}
  }
  return false;
}
export function routeIntersectsObstacles(points, closed = true, layout = null, pad = 0.55) {
  if (!points || points.length < 2) return false;
  const n = points.length;
  const segCount = closed ? n : n - 1;
  for (let i = 0; i < segCount; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    if (segmentIntersectsObstacle(a[0], a[1], b[0], b[1], layout, pad)) {return true;}
  }
  return false;
}
function subtractRoadIntervals(min, max, cuts) {
  if (min >= max) return [];
  if (!cuts || cuts.length === 0) return [[min, max]];
  const sorted = cuts .filter(([a, b]) => b > min && a < max) .map(([a, b]) => [Math.max(min, a), Math.min(max, b)]) .sort((u, v) => u[0] - v[0]);
  const out = [];
  let cur = min;
  for (let i = 0; i < sorted.length; i++) {
    const [a, b] = sorted[i];
    if (a > cur + 0.08) out.push([cur, a]);
    if (b > cur) cur = b;
  }
  if (max > cur + 0.08) out.push([cur, max]);
  return out;
}
export function computeCleanRoadSpans(
  axis,
  coord,
  width,
  minCoord,
  maxCoord,
  crossRoads,
  layout,
  pad = 0.25,
  extraCuts = null
) {
  const landmarkZones = layout?.allLandmarkZones || [];
  const plotCoords = layout?.allPlayerPlotCoords || [];
  const cutZones = landmarkZones.filter((z) => z.cutRoads && !z.tunnelThrough);
  const halfW = width * 0.5;
  const cuts = extraCuts ? [...extraCuts] : [];
  if (axis === "ew") {const vx = getVoltaRiverX(coord); cuts.push([vx - 5.15, vx + 5.15]);} else {const tz = getThamesRiverZ(coord); cuts.push([tz - 5.15, tz + 5.15]);}
  const junctionBlockedByCutZone = (jx, jz) => {
    for (let i = 0; i < cutZones.length; i++) {const b = normalizeZoneBounds(cutZones[i], pad + 0.25); if (jx >= b.minX && jx <= b.maxX && jz >= b.minZ && jz <= b.maxZ) {return true;}}
    return false;
  };
  const validCross = [];
  if (crossRoads && crossRoads.length > 0) {
    for (let i = 0; i < crossRoads.length; i++) {
      const cr = crossRoads[i];
      if (axis === "ew") {
        if (coord < cr.zMin - 0.35 || coord > cr.zMax + 0.35) continue;
        if (cr.x < minCoord - 0.35 || cr.x > maxCoord + 0.35) continue;
        if (junctionBlockedByCutZone(cr.x, coord)) continue;
        validCross.push({ pos: cr.x, halfW: (cr.w || 2.0) * 0.5 });
      } else {
        if (coord < cr.xMin - 0.35 || coord > cr.xMax + 0.35) continue;
        if (cr.z < minCoord - 0.35 || cr.z > maxCoord + 0.35) continue;
        if (junctionBlockedByCutZone(coord, cr.z)) continue;
        validCross.push({ pos: cr.z, halfW: (cr.w || 2.0) * 0.5 });
      }
    }
    validCross.sort((a, b) => a.pos - b.pos);
  }
  for (let i = 0; i < cutZones.length; i++) {
    const b = normalizeZoneBounds(cutZones[i], pad);
    const perpOverlaps = axis === "ew" ? coord + halfW + 0.35 > b.minZ && coord - halfW - 0.35 < b.maxZ : coord + halfW + 0.35 > b.minX && coord - halfW - 0.35 < b.maxX;
    if (!perpOverlaps) continue;
    const obsMin = axis === "ew" ? b.minX : b.minZ;
    const obsMax = axis === "ew" ? b.maxX : b.maxZ;
    let cutStart = obsMin;
    let cutEnd = obsMax;
    let prevCross = null;
    let nextCross = null;
    for (let c = 0; c < validCross.length; c++) {const vc = validCross[c]; if (vc.pos <= obsMin) {prevCross = vc;} else if (vc.pos >= obsMax && !nextCross) {nextCross = vc;}}
    if (prevCross) {cutStart = Math.min(cutStart, prevCross.pos + prevCross.halfW);} else {cutStart = minCoord;}
    if (nextCross) {cutEnd = Math.max(cutEnd, nextCross.pos - nextCross.halfW);} else {cutEnd = maxCoord;}
    cuts.push([cutStart, cutEnd]);
  }
  for (let i = 0; i < landmarkZones.length; i++) {
    const z = landmarkZones[i];
    if (z.cutRoads) continue;
    const b = normalizeZoneBounds(z, pad);
    if (axis === "ew") {if (coord + halfW > b.minZ && coord - halfW < b.maxZ) {cuts.push([b.minX, b.maxX]);}} else {if (coord + halfW > b.minX && coord - halfW < b.maxX) {cuts.push([b.minZ, b.maxZ]);}}
  }
  for (let i = 0; i < plotCoords.length; i++) {
    const pl = plotCoords[i];
    const hw = (pl.hw || 1.5) + pad;
    const hd = (pl.hd || 1.5) + pad;
    if (axis === "ew") {if (coord + halfW > pl.z - hd && coord - halfW < pl.z + hd) {cuts.push([pl.x - hw, pl.x + hw]);}} else {if (coord + halfW > pl.x - hw && coord - halfW < pl.x + hw) {cuts.push([pl.z - hd, pl.z + hd]);}}
  }
  return subtractRoadIntervals(minCoord, maxCoord, cuts).filter(([a, b]) => b - a >= 1.1);
}
export function buildStreetlampData(layout) {
  const nsRoads = layout?.nsRoads || NS_ROAD_DEFS;
  const ewRoads = layout?.ewRoads || EW_ROAD_DEFS;
  const junctions = getValidRoadJunctions(layout, nsRoads, ewRoads);
  const railZ = [-14.8, -35.0, -51.5];
  const landmarkZones = (layout?.allLandmarkZones || []).map((z) => normalizeZoneBounds(z, 0.45));
  const plotZones = (layout?.allPlayerPlotCoords || []).map((p) => ({minX: p.x - (p.hw || 2.25) - 0.35, maxX: p.x + (p.hw || 2.25) + 0.35, minZ: p.z - (p.hd || 2.15) - 0.35, maxZ: p.z + (p.hd || 2.15) + 0.35,}));
  const allObstacleBoxes = [...landmarkZones, ...plotZones];
  const isClearOfObstacles = (x, z) => {
    if (isPointInWater(x, z)) return false;
    if (z > 10.6 && z < 22.0) return false;
    if (Math.abs(x - getVoltaRiverX(z)) < 5.6) return false;
    if (isPointNearMountainTunnelPortal(x, z, 2.8, 3.2) || isPointInMountainTunnel(x, z, 3.6)) return false;
    if (Math.abs(x - 85.0) <= 22.0 && Math.abs(z - -137.0) <= 13.0) return false;
    if (Math.abs(x - 148.0) <= 19.0 && Math.abs(z - -103.0) <= 11.0) return false;
    for (let i = 0; i < allObstacleBoxes.length; i++) {const b = allObstacleBoxes[i]; if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {return false;}}
    for (let i = 0; i < railZ.length; i++) {if (Math.abs(z - railZ[i]) < 1.15) return false;}
    if (z >= -122.0 && z <= -14.0 && Math.abs(x - -32.2) < 1.15) return false;
    if (z >= -122.0 && z <= 58.4 && Math.abs(x - 32.6) < 1.15) return false;
    for (let i = 0; i < junctions.length; i++) {
      const j = junctions[i];
      const jHw = (j.nsW || 2.2) * 0.5 + 0.65;
      const jHd = (j.ewW || 2.2) * 0.5 + 0.65;
      if (Math.abs(x - j.ix) < jHw && Math.abs(z - j.iz) < jHd) return false;
    }
    return true;
  };
  const list = [];
  const tryPush = (x, z, rotY, minSpacing = 2.05, tier = "quiet") => {
    if (!isClearOfObstacles(x, z)) return;
    for (let i = 0; i < list.length; i++) {
      const dx = list[i].x - x;
      const dz = list[i].z - z;
      if (dx * dx + dz * dz < minSpacing * minSpacing) return;
    }
    list.push({ x, z, rotY, tier });
  };
  const addEwRoadLamps = (road, step, xStart, xEnd, bothSides = true, northAllowed = true, southAllowed = true, tierOverride = null) => {
    if (!road) return;
    const tier = tierOverride || (road.busyness === "busy" ? "busy" : "quiet");
    const offset = road.w * 0.5 + 0.20;
    for (let x = xStart; x <= xEnd; x += step) {if (northAllowed) tryPush(x, road.z - offset, -Math.PI / 2, 2.05, tier); if (bothSides && southAllowed) tryPush(x + step * 0.5, road.z + offset, Math.PI / 2, 2.05, tier);}
  };
  const addNsRoadLamps = (road, step, zStart, zEnd, bothSides = true, tierOverride = null) => {
    if (!road) return;
    const tier = tierOverride || (road.busyness === "busy" ? "busy" : "quiet");
    const offset = road.w * 0.5 + 0.20;
    for (let z = zStart; z <= zEnd; z += step) {tryPush(road.x - offset, z, 0, 2.05, tier); if (bothSides) tryPush(road.x + offset, z + step * 0.5, Math.PI, 2.05, tier);}
  };
  const ewByZ = Object.fromEntries(ewRoads.map((r) => [r.z, r]));
  addEwRoadLamps(ewByZ[-16.8], 4.2, -21.0, 21.5, true, true, true, "busy");
  addEwRoadLamps(ewByZ[-12.6], 3.8, -21.0, 21.5, true, true, true, "busy");
  addEwRoadLamps(ewByZ[2.8], 3.5, -21.0, 21.5, true, true, true, "busy");
  addEwRoadLamps(ewByZ[9.8], 3.8, -21.0, 21.5, true, true, true, "busy");
  addEwRoadLamps(ewByZ[22.8], 4.2, -21.0, 21.5, true, true, true, "busy");
  const nsByX = Object.fromEntries(nsRoads.map((r) => [r.x, r]));
  addNsRoadLamps(nsByX[-19.2], 3.9, -15.5, 22.0, true, "busy");
  addNsRoadLamps(nsByX[4.6], 3.6, -15.5, 22.0, true, "busy");
  addNsRoadLamps(nsByX[22.0], 3.9, -15.5, 22.0, true, "busy");
  for (const r of ewRoads) {
    if (r.z < -136.0 || r.z > 86.0) continue;
    const isOuterCoast = r.z <= -120.0 || r.z >= 72.0;
    const step = r.busyness === "busy" ? 6.2 : r.busyness === "moderate" ? 8.8 : isOuterCoast ? 13.8 : 11.6;
    if (r.z >= -12.6 && r.z <= 9.8) {addEwRoadLamps(r, step, -156.0, -24.5, true, true, true); addEwRoadLamps(r, step, 24.5, 156.0, true, true, true);} else {addEwRoadLamps(r, step, -156.0, 156.0, true, true, true);}
  }
  for (const r of nsRoads) {
    if (r.x < -144.0 || r.x > 144.0) continue;
    const isOuterWing = Math.abs(r.x) >= 126.0;
    const step = r.busyness === "busy" ? 6.4 : r.busyness === "moderate" ? 9.0 : isOuterWing ? 14.0 : 11.8;
    if (r.x === -19.2 || r.x === 22.0) {addNsRoadLamps(r, step, -120.0, -15.5, true); addNsRoadLamps(r, step, 22.5, 84.0, true);} else if (r.x !== 4.6) {addNsRoadLamps(r, step, -134.0, 84.0, true);}
  }
  const megaHubs = [layout?.mega?.makolaGrandMarket, layout?.mega?.kejetiaLorryStation, layout?.mega?.koforiduaSecTech,].filter(Boolean);
  for (const hub of megaHubs) {
    const px = (hub.hw || 7.2) + 0.95;
    const pz = (hub.hd || 6.4) + 0.95;
    for (let dx = -px + 1.4; dx <= px - 1.4; dx += 4.2) {tryPush(hub.x + dx, hub.z - pz, Math.PI / 2, 1.8, "busy"); tryPush(hub.x + dx, hub.z + pz, -Math.PI / 2, 1.8, "busy");}
    for (let dz = -pz + 1.4; dz <= pz - 1.4; dz += 4.2) {tryPush(hub.x - px, hub.z + dz, Math.PI, 1.8, "busy"); tryPush(hub.x + px, hub.z + dz, 0, 1.8, "busy");}
  }
  const alleys = layout?.cityAlleys || [];
  for (let i = 0; i < alleys.length; i++) {
    const al = alleys[i];
    const halfL = (al.len || 10) * 0.42;
    if (al.axis === "ns") {tryPush(al.x - 0.85, al.z - halfL * 0.55, 0, 1.6, "alley"); tryPush(al.x + 0.85, al.z + halfL * 0.55, Math.PI, 1.6, "alley");} else {tryPush(al.x - halfL * 0.55, al.z - 0.85, -Math.PI / 2, 1.6, "alley"); tryPush(al.x + halfL * 0.55, al.z + 0.85, Math.PI / 2, 1.6, "alley");}
  }
  const hb = layout?.mega?.harbour;
  const hbX = hb?.x ?? 84.0;
  const hbClearXs = [...(hb?.bridges || []), ...(hb?.wharves || [])];
  for (let bx = -140.0; bx <= 146.0; bx += 9.5) {
    if (Math.abs(bx - -43.5) < 11.0) continue;
    if (Math.abs(bx - hbX) < 24.5) continue;
    if (hbClearXs.some((px) => Math.abs(bx - px) < 5.5)) continue;
    tryPush(bx, 92.2, -Math.PI / 2, 2.0, "quiet");
  }
  for (const fx of [-27.0, 43.5]) {tryPush(fx - 2.6, 10.5, -Math.PI / 2, 1.5, "busy"); tryPush(fx + 2.6, 10.5, -Math.PI / 2, 1.5, "busy");}
  return list;
}
