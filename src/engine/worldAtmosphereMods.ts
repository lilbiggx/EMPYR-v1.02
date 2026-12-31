export type TimeOfDayPhase = "dawn" | "day" | "dusk" | "night";

export type WeatherModeId =
  | "clear"
  | "partly_cloudy"
  | "humid_heat"
  | "coastal_breeze"
  | "overcast"
  | "drizzle"
  | "rain"
  | "thunderstorm"
  | "rainbow_clearing"
  | "fog"
  | "harmattan"
  | "dust_storm";

export interface WorldAtmosphereModifiers {
  hour: number;
  phase: TimeOfDayPhase;
  weather: WeatherModeId;
  heistOddsDeltaPct: number;
  heistHeatMult: number;
  escapeBonusPct: number;
  hustleIncomeMult: number;
  farmGrowDurationMult: number;
  trafficSpeedMult: number;
  roadblocksActive: boolean;
  roadblockCount: number;
  rivalPatrolCount: number;
  statusTag: string;
}

export const GHANA_WEATHER_IDS: readonly WeatherModeId[] = [
  "clear",
  "partly_cloudy",
  "humid_heat",
  "coastal_breeze",
  "overcast",
  "drizzle",
  "rain",
  "thunderstorm",
  "rainbow_clearing",
  "fog",
  "harmattan",
  "dust_storm",
] as const;

const VALID_WEATHERS = new Set<WeatherModeId>(GHANA_WEATHER_IDS);

export function isRainWeather(weather?: string): boolean {
  const w = String(weather || "").toLowerCase();
  return w === "drizzle" || w === "rain" || w === "thunderstorm";
}

export function isHeavyRainWeather(weather?: string): boolean {
  const w = String(weather || "").toLowerCase();
  return w === "rain" || w === "thunderstorm";
}

export function isDustWeather(weather?: string): boolean {
  const w = String(weather || "").toLowerCase();
  return w === "harmattan" || w === "dust_storm";
}

export function normalizeHour(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 14;
  const wrapped = ((n % 24) + 24) % 24;
  return Math.round(wrapped * 100) / 100;
}

export function normalizeWeather(raw: unknown): WeatherModeId {
  const w = String(raw || "clear").toLowerCase() as WeatherModeId;
  return VALID_WEATHERS.has(w) ? w : "clear";
}

export function getTimeOfDayPhase(hour: number): TimeOfDayPhase {
  const h = normalizeHour(hour);
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}

// Natural Ghanaian weather transition graph (weighted by real West African meteorological progression)
const GHANA_WEATHER_TRANSITIONS: Record<WeatherModeId, Array<[WeatherModeId, number]>> = {
  clear: [
    ["partly_cloudy", 30],
    ["humid_heat", 24],
    ["coastal_breeze", 20],
    ["harmattan", 16],
    ["overcast", 10],
  ],
  partly_cloudy: [
    ["clear", 22],
    ["overcast", 26],
    ["coastal_breeze", 20],
    ["drizzle", 18],
    ["humid_heat", 14],
  ],
  humid_heat: [
    ["overcast", 32],
    ["thunderstorm", 22],
    ["partly_cloudy", 20],
    ["clear", 16],
    ["harmattan", 10],
  ],
  coastal_breeze: [
    ["partly_cloudy", 28],
    ["clear", 24],
    ["fog", 22],
    ["drizzle", 16],
    ["overcast", 10],
  ],
  overcast: [
    ["drizzle", 30],
    ["rain", 28],
    ["thunderstorm", 20],
    ["fog", 12],
    ["partly_cloudy", 10],
  ],
  drizzle: [
    ["rain", 30],
    ["rainbow_clearing", 26],
    ["overcast", 20],
    ["fog", 14],
    ["partly_cloudy", 10],
  ],
  rain: [
    ["thunderstorm", 26],
    ["drizzle", 26],
    ["rainbow_clearing", 24],
    ["overcast", 14],
    ["fog", 10],
  ],
  thunderstorm: [
    ["rain", 38],
    ["drizzle", 24],
    ["rainbow_clearing", 24],
    ["overcast", 14],
  ],
  rainbow_clearing: [
    ["partly_cloudy", 34],
    ["clear", 30],
    ["coastal_breeze", 22],
    ["fog", 14],
  ],
  fog: [
    ["clear", 28],
    ["partly_cloudy", 26],
    ["coastal_breeze", 20],
    ["drizzle", 16],
    ["harmattan", 10],
  ],
  harmattan: [
    ["dust_storm", 26],
    ["clear", 28],
    ["humid_heat", 20],
    ["fog", 14],
    ["partly_cloudy", 12],
  ],
  dust_storm: [
    ["harmattan", 48],
    ["clear", 24],
    ["humid_heat", 16],
    ["overcast", 12],
  ],
};

/**
 * Picks the next authentic Ghanaian weather condition based on current weather,
 * time of day (e.g., morning fog, daytime rainbow sunbreaks, afternoon heat/squalls),
 * and a subtle seasonal rhythm across in-game days (Dry Harmattan vs. Monsoon Wet vs. Hot Transition).
 */
export function getNextGhanaWeather(
  currentRaw: string,
  hour = 14,
  cityDay = 0,
  rand: () => number = Math.random
): WeatherModeId {
  const cur = normalizeWeather(currentRaw);
  const h = normalizeHour(hour);
  const isDaylight = h >= 6.5 && h <= 18.2;
  const isMorning = h >= 4.5 && h <= 9.5;
  const isAfternoon = h >= 12.0 && h <= 17.5;
  // 18-day Ghana mini-season cycle: 0..5 Major Wet, 6..10 Dry Harmattan, 11..14 Hot Transition, 15..17 Minor Wet
  const seasonDay = ((Math.floor(Number(cityDay) || 0) % 18) + 18) % 18;
  const isHarmattanSeason = seasonDay >= 6 && seasonDay <= 10;
  const isWetSeason = seasonDay <= 5 || seasonDay >= 15;

  const base = GHANA_WEATHER_TRANSITIONS[cur] || GHANA_WEATHER_TRANSITIONS.clear;
  let total = 0;
  const weighted: Array<[WeatherModeId, number]> = [];
  for (let i = 0; i < base.length; i++) {
    const [nextId, rawW] = base[i];
    let w = rawW;
    if (nextId === "rainbow_clearing" && !isDaylight) w *= 0.12;
    if (nextId === "fog" && isMorning) w *= 1.8;
    if (nextId === "humid_heat" && !isAfternoon) w *= 0.45;
    if (nextId === "thunderstorm" && isAfternoon) w *= 1.35;
    if (isHarmattanSeason && (nextId === "harmattan" || nextId === "dust_storm")) w *= 1.9;
    if (isWetSeason && (nextId === "rain" || nextId === "thunderstorm" || nextId === "drizzle" || nextId === "overcast")) w *= 1.5;
    if (w > 0) {
      total += w;
      weighted.push([nextId, w]);
    }
  }
  if (total <= 0 || weighted.length === 0) return "clear";
  let pick = rand() * total;
  for (let i = 0; i < weighted.length; i++) {
    pick -= weighted[i][1];
    if (pick <= 0) return weighted[i][0];
  }
  return weighted[weighted.length - 1][0];
}

export function computeWorldAtmosphereModifiers(params: {
  hour?: number;
  weather?: string;
  heat?: number;
  wantedStars?: number;
  angryRivalCount?: number;
}): WorldAtmosphereModifiers {
  const hour = normalizeHour(params.hour ?? 14);
  const phase = getTimeOfDayPhase(hour);
  const weather = normalizeWeather(params.weather);
  const heat = Math.max(0, Math.min(100, Number(params.heat || 0)));
  const wantedStars = Math.max(0, Math.min(5, Math.floor(Number(params.wantedStars || 0))));
  const angryRivals = Math.max(0, Math.floor(Number(params.angryRivalCount || 0)));

  let heistOddsDeltaPct = 0;
  let heistHeatMult = 1.0;
  let escapeBonusPct = 0;
  let hustleIncomeMult = 1.0;
  let farmGrowDurationMult = 1.0;
  let trafficSpeedMult = 1.0;

  if (phase === "night") {
    heistOddsDeltaPct += 4;
    escapeBonusPct += 8;
    hustleIncomeMult *= 0.96;
  } else if (phase === "day") {
    hustleIncomeMult *= 1.06;
  } else if (phase === "dawn") {
    heistHeatMult *= 0.92;
  } else if (phase === "dusk") {
    heistOddsDeltaPct += 2;
  }

  if (weather === "rain") {
    heistHeatMult *= 0.88;
    farmGrowDurationMult *= 0.84;
    trafficSpeedMult *= 0.84;
    escapeBonusPct += 4;
  } else if (weather === "thunderstorm") {
    heistHeatMult *= 0.80;
    heistOddsDeltaPct += 3;
    farmGrowDurationMult *= 0.76;
    trafficSpeedMult *= 0.74;
    escapeBonusPct += 8;
  } else if (weather === "harmattan") {
    heistOddsDeltaPct += 3;
    trafficSpeedMult *= 0.88;
    escapeBonusPct += 5;
  } else if (weather === "fog") {
    heistOddsDeltaPct += 4;
    heistHeatMult *= 0.90;
    trafficSpeedMult *= 0.82;
    escapeBonusPct += 6;
  } else if (weather === "drizzle") {
    heistHeatMult *= 0.93;
    farmGrowDurationMult *= 0.90;
    trafficSpeedMult *= 0.92;
    escapeBonusPct += 2;
  } else if (weather === "overcast") {
    heistHeatMult *= 0.95;
    heistOddsDeltaPct += 1;
    farmGrowDurationMult *= 0.94;
    escapeBonusPct += 2;
  } else if (weather === "dust_storm") {
    heistOddsDeltaPct += 5;
    heistHeatMult *= 0.85;
    trafficSpeedMult *= 0.76;
    escapeBonusPct += 7;
  } else if (weather === "humid_heat") {
    hustleIncomeMult *= 1.05;
    heistHeatMult *= 1.06;
    farmGrowDurationMult *= 1.04;
  } else if (weather === "coastal_breeze") {
    hustleIncomeMult *= 1.04;
    trafficSpeedMult *= 1.04;
    escapeBonusPct += 2;
  } else if (weather === "partly_cloudy") {
    hustleIncomeMult *= 1.02;
    farmGrowDurationMult *= 0.96;
  } else if (weather === "rainbow_clearing") {
    hustleIncomeMult *= 1.08;
    farmGrowDurationMult *= 0.86;
    heistHeatMult *= 0.94;
  }

  const roadblocksActive = heat >= 40 || wantedStars >= 2;
  const roadblockCount = !roadblocksActive ? 0 : wantedStars >= 4 ? 3 : wantedStars >= 3 ? 2 : 1;
  const rivalPatrolCount = Math.min(4, angryRivals);

  const weatherLabelMap: Record<WeatherModeId, string> = {
    clear: "Clear Skies",
    partly_cloudy: "Trade Clouds",
    humid_heat: "Sultry Heatwave",
    coastal_breeze: "Gulf Breeze",
    overcast: "Monsoon Overcast",
    drizzle: "Light Showers",
    rain: "Monsoon Rain",
    thunderstorm: "Storm Front",
    rainbow_clearing: "After-Rain Glow",
    fog: "Misty Fog",
    harmattan: "Harmattan Haze",
    dust_storm: "Dust Squall",
  };
  const weatherLabel = weatherLabelMap[weather] || "Clear Skies";

  const phaseLabel =
    phase === "dawn" ? "Dawn" : phase === "day" ? "Daylight" : phase === "dusk" ? "Dusk" : "Nightfall";

  return {
    hour,
    phase,
    weather,
    heistOddsDeltaPct: Math.max(-10, Math.min(12, heistOddsDeltaPct)),
    heistHeatMult: Math.max(0.7, Math.min(1.2, Math.round(heistHeatMult * 100) / 100)),
    escapeBonusPct: Math.max(0, Math.min(20, escapeBonusPct)),
    hustleIncomeMult: Math.max(0.85, Math.min(1.15, Math.round(hustleIncomeMult * 100) / 100)),
    farmGrowDurationMult: Math.max(0.65, Math.min(1.1, Math.round(farmGrowDurationMult * 100) / 100)),
    trafficSpeedMult: Math.max(0.65, Math.min(1.1, Math.round(trafficSpeedMult * 100) / 100)),
    roadblocksActive,
    roadblockCount,
    rivalPatrolCount,
    statusTag: `${phaseLabel} · ${weatherLabel}`,
  };
}
