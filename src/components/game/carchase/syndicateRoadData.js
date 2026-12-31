import { getCarChaseVehicleCatalog } from "../minigames/miniGameShared";
import { POLYFORK_MODELS } from "../../three/polyforkAssets";
import { getCrewPerkTotals } from "../../../engine/crewProgression";

export const SRW_STORAGE_KEY = "syndicate_road_wanted_v1";

export const DRIVER_TRAITS = {
  apex_drifter: {
    id: "apex_drifter",
    name: "Apex Drifter",
    short: "DRIFT BOOST",
    desc: "Tighter drift recovery and speed burst exiting sharp turns.",
    driftGripBonus: 0.24,
    turnExitBoost: 1.22,
  },
  wheelman: {
    id: "wheelman",
    name: "Wheelman",
    short: "+20% ARMOR",
    desc: "+20% vehicle durability and reduced ramming damage against roadblocks.",
    armorMult: 1.2,
    ramDamageMult: 0.65,
  },
  quick_jacker: {
    id: "quick_jacker",
    name: "Quick Jacker",
    short: "FAST HIJACK",
    desc: "Instant vehicle entry/exit and +45% wider golden hijack radius.",
    hijackRadiusMult: 1.45,
    hijackCooldownMult: 0.35,
  },
  ghost_route: {
    id: "ghost_route",
    name: "Ghost Route",
    short: "LOW HEAT",
    desc: "22% slower police star escalation and delayed 5-star helicopter lock-on.",
    heatRateMult: 0.78,
    heliDelayBonus: 8,
  },
};

export const DRIVER_TRAIT_IDS = Object.keys(DRIVER_TRAITS);

export const FLEET_VEHICLES = [
  {
    id: "getaway_coupe",
    name: "Getaway Coupe",
    tierName: "Street",
    cost: 0,
    speed: 25.5,
    handling: 3.15,
    armor: 100,
    width: 1.82,
    length: 3.6,
    height: 1.12,
    style: "coupe",
    openTop: false,
    bodyColor: "#1f2937",
    accentColor: "#f59e0b",
    roofColor: "#111827",
    polyforkId: POLYFORK_MODELS.sedan,
    desc: "Nimble blacktop coupe built for alley cutbacks.",
  },
  {
    id: "mob_sedan",
    name: "Mob Sedan",
    tierName: "Enforcer",
    cost: 1800,
    speed: 27.5,
    handling: 3.0,
    armor: 135,
    width: 1.94,
    length: 4.05,
    height: 1.22,
    style: "sedan",
    openTop: false,
    bodyColor: "#18181b",
    accentColor: "#d4af37",
    roofColor: "#27272a",
    polyforkId: POLYFORK_MODELS.sedan,
    desc: "Heavy-framed executive four-door with reinforced bumpers.",
  },
  {
    id: "capo_muscle",
    name: "Capo Muscle",
    tierName: "Capo",
    cost: 4200,
    speed: 31.0,
    handling: 3.35,
    armor: 145,
    width: 1.96,
    length: 4.0,
    height: 1.1,
    style: "muscle",
    openTop: true,
    bodyColor: "#7f1d1d",
    accentColor: "#fbbf24",
    roofColor: "#450a0a",
    polyforkId: POLYFORK_MODELS.muscle,
    desc: "Supercharged open-top V8 built to slide sideways through intersections.",
  },
  {
    id: "armored_limo",
    name: "Armored Limo",
    tierName: "Underboss",
    cost: 8500,
    speed: 28.5,
    handling: 2.65,
    armor: 215,
    width: 2.08,
    length: 4.85,
    height: 1.28,
    style: "limo",
    openTop: false,
    bodyColor: "#0f172a",
    accentColor: "#e2e8f0",
    roofColor: "#1e293b",
    polyforkId: POLYFORK_MODELS.limo,
    desc: "Bulletproof syndicate stretch limo that shrugs off SWAT rams.",
  },
  {
    id: "syndicate_supercar",
    name: "Syndicate Supercar",
    tierName: "Kingpin",
    cost: 15000,
    speed: 35.5,
    handling: 3.65,
    armor: 155,
    width: 1.94,
    length: 3.9,
    height: 0.98,
    style: "supercar",
    openTop: true,
    bodyColor: "#b45309",
    accentColor: "#fef08a",
    roofColor: "#18181b",
    polyforkId: POLYFORK_MODELS.supercar,
    desc: "Razor-low exotic wedge capable of outrunning Federal interceptors.",
  },
  {
    id: "boss_war_rig",
    name: "Boss War Rig",
    tierName: "Don",
    cost: 26000,
    speed: 31.5,
    handling: 2.55,
    armor: 300,
    width: 2.35,
    length: 4.7,
    height: 1.68,
    style: "armored",
    openTop: false,
    bodyColor: "#1c1917",
    accentColor: "#ef4444",
    roofColor: "#292524",
    polyforkId: POLYFORK_MODELS.pickup,
    desc: "Plow-nosed armored war truck designed to smash roadblocks and tanks.",
  },
];

export const EMPIRE_RACKETS = [
  {
    id: "speakeasy",
    name: "Fronts & Hustles",
    maxLevel: 5,
    baseCost: 1200,
    costScale: 1.85,
    bonusLabel: (lvl) => `+${lvl * 15}% Cash Multiplier`,
    sourceHint: "Synced with Empyr fronts & plots",
    desc: "Your active laundering fronts & plots amplify getaway cash payouts.",
  },
  {
    id: "underground_casino",
    name: "Compound Vault",
    maxLevel: 5,
    baseCost: 1500,
    costScale: 1.85,
    bonusLabel: (lvl) => `+GH₵${(lvl * 500).toLocaleString()} Starting Stash`,
    sourceHint: "Synced with Compound Vault & Quarters",
    desc: "Vault reserves load extra getaway bills in your trunk before launch.",
  },
  {
    id: "docks_smuggling",
    name: "Garage & Armory",
    maxLevel: 5,
    baseCost: 1600,
    costScale: 1.9,
    bonusLabel: (lvl) => `+${lvl * 12}% Vehicle Armor`,
    sourceHint: "Synced with Luxury Cars, Armory & Gear",
    desc: "Armory upgrades and owned rides reinforce getaway chassis plating.",
  },
  {
    id: "bribed_precinct",
    name: "Street Connections",
    maxLevel: 5,
    baseCost: 2000,
    costScale: 1.95,
    bonusLabel: (lvl) => `+${lvl * 6}% Speed · -${lvl * 6}% Heat`,
    sourceHint: "Synced with Big Man, Lawyers & Turfs",
    desc: "Big Man clout, attorneys, and turf control keep dispatch off your tail.",
  },
];

export function computeLiveEmpyrChaseRackets(player) {
  if (!player || typeof player !== "object") {
    return { speakeasy: 0, underground_casino: 0, docks_smuggling: 0, bribed_precinct: 0 };
  }
  const frontsOwned = Object.values(player.fronts || {}).reduce((acc, n) => acc + (Number(n) > 0 ? 1 : 0), 0);
  const hustlesOwned = Object.values(player.hustles || {}).reduce((acc, n) => acc + (Number(n) > 0 ? 1 : 0), 0);
  const unlockedPlots = Array.isArray(player.player_plots)
    ? player.player_plots.filter((pl) => pl && pl.isUnlocked).length
    : 0;
  const speakeasy = Math.min(5, Math.floor((frontsOwned * 2 + hustlesOwned + Math.floor(unlockedPlots / 3)) / 3));

  const vaultLvl = Number(player.facilities?.vault || player.upgrades?.vault || 0);
  const quartersLvl = Number(player.facilities?.quarters || 0);
  const apartmentsOwned = Object.values(player.apartments || {}).reduce((acc, a) => acc + (a?.owned ? 1 : 0), 0);
  const underground_casino = Math.min(5, Math.floor(vaultLvl + Math.floor((quartersLvl + apartmentsOwned) / 2)));

  const luxCarsOwned = Object.entries(player.luxury || {}).reduce((acc, [, qty]) => acc + (Number(qty) > 0 ? 1 : 0), 0);
  const armoryLvl = Number(player.facilities?.armory || player.upgrades?.armory || 0);
  const gearCount = Array.isArray(player.gear) ? player.gear.length : 0;
  const docks_smuggling = Math.min(5, Math.floor(armoryLvl + luxCarsOwned + Math.floor(gearCount / 4)));

  const bigManCount = Array.isArray(player.big_man_perks)
    ? player.big_man_perks.length
    : Object.values(player.big_man_perks || {}).filter(Boolean).length;
  const lawyers = Number(player.inv?.lawyer || 0);
  const turfs = Array.isArray(player.unlocked_districts) ? Math.max(0, player.unlocked_districts.length - 1) : 0;
  const bribed_precinct = Math.min(5, Math.floor(bigManCount + Math.min(2, lawyers) + Math.floor(turfs / 3)));

  return {
    speakeasy: Math.max(0, speakeasy),
    underground_casino: Math.max(0, underground_casino),
    docks_smuggling: Math.max(0, docks_smuggling),
    bribed_precinct: Math.max(0, bribed_precinct),
  };
}

export function computeInitialChaseStars(player) {
  const heat = Number(player?.heat || 0);
  if (heat >= 80) return 3;
  if (heat >= 50) return 2;
  return 1;
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || "crew");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mapMainArchToSrwArchetype(arch) {
  const a = String(arch || "").toLowerCase();
  if (a === "driver" || a === "wheels") return "Driver";
  if (a === "muscle" || a === "enforcer" || a === "bruiser") return "Enforcer";
  if (a === "stealth" || a === "infiltrator" || a === "ghost" || a === "thief") return "Infiltrator";
  if (a === "brains" || a === "hacker" || a === "tech" || a === "fixer") return "Hacker";
  if (a === "boss") return "Boss";
  return "Enforcer";
}

export function xpForNextLevel(level) {
  return 30 * Math.max(1, Math.floor(Number(level || 1)));
}

export function getBailCost(driver) {
  if (driver?.bailCost && Number(driver.bailCost) > 0) {
    return Math.round(Number(driver.bailCost));
  }
  const lvl = Math.max(1, Number(driver?.level || 1));
  return 450 + lvl * 250;
}

export function getRacketUpgradeCost(racket, currentLevel) {
  return Math.round(racket.baseCost * Math.pow(racket.costScale, currentLevel));
}

export function normalizeGameCrewMember(rawCrew) {
  const h = hashSeed(rawCrew?.id || rawCrew?.name || "crew");
  const archetype = mapMainArchToSrwArchetype(rawCrew?.arch || rawCrew?.archetype);
  const st = rawCrew?.stats || {};
  const perkTotals = getCrewPerkTotals(rawCrew);
  const pb = perkTotals?.statBonuses || { wheels: 0, muscle: 0, stealth: 0, brains: 0 };
  const level = Math.max(1, Math.floor(Number(rawCrew?.lvl ?? rawCrew?.level ?? 1)));
  const xp = Math.max(0, Math.round(Number(rawCrew?.xp ?? 0)));

  const wheelsVal = Number(st.wheels || 8) + Number(pb.wheels || 0) + Math.floor((level - 1) * 0.8);
  const muscleVal = Number(st.muscle || 8) + Number(pb.muscle || 0) + Math.floor((level - 1) * 0.7);
  const stealthVal = Number(st.stealth || st.wheels || 8) + Number(pb.stealth || 0) + Math.floor((level - 1) * 0.7);
  const brainsVal = Number(st.brains || 8) + Number(pb.brains || 0) + Math.floor((level - 1) * 0.7);

  const driverBonus = archetype === "Driver" ? 10 : 0;
  const driving = Math.min(99, Math.max(25, Math.round(30 + wheelsVal * 3.0 + driverBonus)));
  const toughness = Math.min(99, Math.max(30, Math.round(32 + muscleVal * 2.8)));
  const agility = Math.min(99, Math.max(30, Math.round(32 + stealthVal * 2.9)));
  const nerve = Math.min(99, Math.max(30, Math.round(32 + brainsVal * 2.9)));

  const trait = archetype === "Driver" ? DRIVER_TRAIT_IDS[h % DRIVER_TRAIT_IDS.length] : null;
  const look = rawCrew?.look && typeof rawCrew.look === "object" ? rawCrew.look : {};
  const outfit = look.outfit || {};
  const headwearPool = ["cap", "fedora", "shades", "none"];

  const nowSec = Date.now() / 1000;
  const assignStr = String(rawCrew?.assign || "");
  const rec = rawCrew?.combat_recovery || null;
  const isInjuredNow = Boolean(rawCrew?.injury || (rawCrew?.injured_until && rawCrew.injured_until > nowSec));
  const injurySrc = String(rawCrew?.injury?.src || "").toLowerCase();
  const isLockup = Boolean(
    isInjuredNow &&
      (rec?.status === "LOCKUP" ||
        (rec?.status !== "CLINIC" && (injurySrc.includes("police") || injurySrc.includes("arrest") || injurySrc.includes("lockup"))))
  );
  const isNsawam = rawCrew?.status === "prison_nsawam";
  const isClinic = Boolean(isInjuredNow && !isLockup);
  const isUnavailable = Boolean(
    rawCrew?.status === "kia" || rawCrew?.status === "kidnapped" || assignStr.startsWith("listed")
  );

  let status = "IDLE";
  let bailKind = null;
  let bailCost = 0;
  let bailUnskippable = false;

  if (isNsawam) {
    status = "LOCKUP";
    bailKind = "nsawam";
    bailCost = Math.max(1000, Math.round(Number(rawCrew?.prison_bail || level * 2500)));
  } else if (isLockup) {
    status = "LOCKUP";
    bailKind = "lockup";
    bailUnskippable = Boolean(rec?.unskippable);
    const remSec = Math.max(
      60,
      Number(rawCrew?.injured_until ? rawCrew.injured_until - nowSec : rawCrew?.injury?.need || 600)
    );
    bailCost = Math.max(
      300,
      Math.round(Number(rec?.bailOrClinicCostCleanCedi || Math.ceil(remSec / 60) * 120 + level * 150))
    );
  } else if (isClinic) {
    status = "CLINIC";
  } else if (isUnavailable) {
    status = "UNAVAILABLE";
  }

  return {
    id: String(rawCrew?.id || `crew_${h}`),
    name: String(rawCrew?.name || "Syndicate Operative"),
    archetype,
    trait,
    level,
    xp,
    stats: { driving, toughness, agility, nerve },
    appearance: {
      gender: look.gender || rawCrew?.gender || "male",
      skin: look.skin || "#5a3825",
      jacketColor: outfit.top || "#1f2937",
      accentColor: "#f59e0b",
      bottomColor: outfit.bottom || "#18181b",
      headwear: headwearPool[(h >>> 4) % headwearPool.length],
      hairStyle: look.hair || (look.gender === "female" ? "ponytail" : "fade"),
      glasses: look.glasses || "none",
    },
    status,
    bailKind,
    bailCost,
    bailUnskippable,
    assignLabel: assignStr && !assignStr.startsWith("listed") ? assignStr : null,
    sourceCrew: rawCrew,
    isMainCrew: true,
    isBoss: false,
    isRented: Boolean(rawCrew?.merc),
    ownerName: rawCrew?.owner_name || null,
  };
}

export function buildBossDriverEntry(player) {
  const level = Math.max(1, Math.floor(Number(player?.level || 1)));
  const bs = player?.boss_stats || {};
  const driving = Math.min(95, Math.max(38, Math.round(36 + Number(bs.wheels || 6) * 2.8 + level * 1.4)));
  const toughness = Math.min(95, Math.max(40, Math.round(38 + Number(bs.muscle || 6) * 2.8 + level * 1.4)));
  const agility = Math.min(95, Math.max(38, Math.round(36 + Number(bs.stealth || 6) * 2.8 + level * 1.3)));
  const nerve = Math.min(95, Math.max(42, Math.round(40 + Number(bs.brains || 6) * 2.8 + level * 1.5)));
  const look = player?.look && typeof player.look === "object" ? player.look : {};
  const outfit = look.outfit || {};
  return {
    id: "__boss__",
    name: String(player?.name || "Boss"),
    archetype: "Boss",
    trait: null,
    level,
    xp: Math.max(0, Math.round(Number(player?.xp || 0))),
    stats: { driving, toughness, agility, nerve },
    appearance: {
      gender: look.gender || player?.gender || "male",
      skin: look.skin || "#5a3825",
      jacketColor: outfit.top || "#1f2937",
      accentColor: "#f59e0b",
      bottomColor: outfit.bottom || "#18181b",
      headwear: "none",
      hairStyle: look.hair || "fade",
      glasses: look.glasses || "none",
    },
    status: "IDLE",
    bailKind: null,
    bailCost: 0,
    bailUnskippable: false,
    assignLabel: null,
    sourceCrew: null,
    isMainCrew: false,
    isBoss: true,
    isRented: false,
    ownerName: null,
  };
}

export function computeRacketBonuses(racketLevels = {}) {
  const spk = Number(racketLevels.speakeasy || 0);
  const cas = Number(racketLevels.underground_casino || 0);
  const dck = Number(racketLevels.docks_smuggling || 0);
  const prc = Number(racketLevels.bribed_precinct || 0);
  return {
    cashMult: 1 + spk * 0.15,
    startingCash: cas * 500,
    armorMult: 1 + dck * 0.12,
    speedMult: 1 + prc * 0.06,
    heatRateMult: Math.max(0.55, 1 - prc * 0.06),
  };
}

export function computeDriverGameplayMods(driver, racketLevels = {}) {
  const r = computeRacketBonuses(racketLevels);
  const st = driver?.stats || { driving: 55, toughness: 55, agility: 55, nerve: 55 };
  const trait = driver?.trait ? DRIVER_TRAITS[driver.trait] : null;
  const speedScale = (0.9 + (st.driving / 100) * 0.32) * r.speedMult;
  const gripScale = 0.88 + (st.driving / 100) * 0.34 + (trait?.driftGripBonus || 0);
  const armorScale = (0.85 + (st.toughness / 100) * 0.45) * r.armorMult * (trait?.armorMult || 1);
  const bustedDelayMult = 0.9 + (st.toughness / 100) * 0.65;
  const sprintSpeed = 10.5 + (st.agility / 100) * 5.2;
  const hijackRadius = (4.8 + (st.agility / 100) * 2.2) * (trait?.hijackRadiusMult || 1);
  const hijackCooldown = Math.max(0.22, (0.7 - (st.agility / 100) * 0.28) * (trait?.hijackCooldownMult || 1));
  const heatRateMult = Math.max(0.45, (1.12 - (st.nerve / 100) * 0.32) * r.heatRateMult * (trait?.heatRateMult || 1));
  const cashMult = (0.95 + (st.nerve / 100) * 0.45) * r.cashMult;
  const ramDamageMult = trait?.ramDamageMult || 1;
  const turnExitBoost = trait?.turnExitBoost || 1;
  const heliDelayBonus = trait?.heliDelayBonus || 0;
  return {
    speedScale,
    gripScale,
    armorScale,
    bustedDelayMult,
    sprintSpeed,
    hijackRadius,
    hijackCooldown,
    heatRateMult,
    cashMult,
    startingCash: r.startingCash,
    ramDamageMult,
    turnExitBoost,
    heliDelayBonus,
    trait,
  };
}

export function buildCombinedVehicleCatalog(player, unlockedIds = []) {
  const playerUnlocked = Array.isArray(player?.chase_vehicles) ? player.chase_vehicles : [];
  const unlockedSet = new Set(["getaway_coupe", ...playerUnlocked, ...(unlockedIds || [])]);
  const ownedLuxury = getCarChaseVehicleCatalog(player)
    .filter((c) => c.owned && !c.isStarter)
    .map((c) => ({
      id: `lux_${c.id}`,
      name: c.name,
      tierName: `Empyr T${c.tier}`,
      cost: 0,
      unlocked: true,
      speed: Math.max(26, Math.min(37, Number(c.speed || 28) * 1.15)),
      handling: Math.max(2.6, Math.min(3.75, Number(c.turnRate || 3.0) * 1.08)),
      armor: Math.max(120, Number(c.maxHp || 8) * 20),
      width: c.style === "armored" ? 2.2 : c.style === "suv" ? 2.02 : 1.9,
      length: c.style === "armored" ? 4.35 : c.style === "suv" ? 4.1 : 3.85,
      height: c.style === "armored" ? 1.55 : c.style === "suv" ? 1.38 : 1.02,
      style: c.style === "racer" ? "supercar" : c.style || "coupe",
      openTop: c.style === "racer",
      bodyColor: `#${Number(c.bodyColor || 0x1f2937).toString(16).padStart(6, "0")}`,
      accentColor: `#${Number(c.accentColor || 0xf59e0b).toString(16).padStart(6, "0")}`,
      roofColor: `#${Number(c.roofColor || 0x111827).toString(16).padStart(6, "0")}`,
      polyforkId:
        c.style === "racer"
          ? POLYFORK_MODELS.supercar
          : c.style === "armored"
            ? POLYFORK_MODELS.pickup
            : c.style === "suv"
              ? POLYFORK_MODELS.suv
              : POLYFORK_MODELS.muscle,
      desc: c.subtitle || "Owned Empyr Luxury Garage Ride.",
      source: "luxury",
    }));
  const fleet = FLEET_VEHICLES.map((v) => ({
    ...v,
    unlocked: unlockedSet.has(v.id),
    source: "fleet",
  }));
  return [...ownedLuxury, ...fleet];
}

export function loadSrwState() {
  const fallback = {
    selectedVehicleId: "getaway_coupe",
    unlockedVehicles: ["getaway_coupe"],
    assignedDriverId: null,
  };
  try {
    const raw = localStorage.getItem(SRW_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      selectedVehicleId: parsed.selectedVehicleId || "getaway_coupe",
      unlockedVehicles: Array.from(new Set(["getaway_coupe", ...(parsed.unlockedVehicles || [])])),
      assignedDriverId: parsed.assignedDriverId || null,
    };
  } catch {
    return fallback;
  }
}

export function saveSrwState(state) {
  try {
    localStorage.setItem(
      SRW_STORAGE_KEY,
      JSON.stringify({
        selectedVehicleId: state?.selectedVehicleId || "getaway_coupe",
        unlockedVehicles: Array.from(new Set(["getaway_coupe", ...(state?.unlockedVehicles || [])])),
        assignedDriverId: state?.assignedDriverId || null,
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function buildSyndicateCrewRoster(player) {
  const list = [];
  const seenIds = new Set();
  const gameCrew = Array.isArray(player?.crew) ? player.crew : [];
  for (const gc of gameCrew) {
    if (!gc?.id || seenIds.has(gc.id)) continue;
    if (gc.status === "kia") continue;
    if (String(gc?.assign || "").startsWith("listed")) continue;
    seenIds.add(gc.id);
    list.push(normalizeGameCrewMember(gc));
  }
  if (player) {
    list.push(buildBossDriverEntry(player));
  }
  return list.sort((a, b) => {
    const rank = (c) => {
      if (c.archetype === "Driver" && c.status === "IDLE") return 0;
      if (c.isMainCrew && c.status === "IDLE") return 1;
      if (c.isBoss) return 2;
      if (c.archetype === "Driver") return 3;
      return 4;
    };
    const diff = rank(a) - rank(b);
    if (diff !== 0) return diff;
    return (b.stats?.driving || 0) - (a.stats?.driving || 0);
  });
}

export function awardDriverXp(driver, earnedXp) {
  let level = Math.max(1, Number(driver?.level || 1));
  let xp = Math.max(0, Number(driver?.xp || 0)) + Math.max(0, Math.round(earnedXp));
  const stats = { ...(driver?.stats || { driving: 60, toughness: 55, agility: 60, nerve: 60 }) };
  let leveledUp = false;
  while (xp >= xpForNextLevel(level) && level < 50) {
    xp -= xpForNextLevel(level);
    level += 1;
    leveledUp = true;
    stats.driving = Math.min(99, stats.driving + 2);
    stats.toughness = Math.min(99, stats.toughness + 2);
    stats.agility = Math.min(99, stats.agility + 2);
    stats.nerve = Math.min(99, stats.nerve + 2);
  }
  return { level, xp, stats, leveledUp };
}
