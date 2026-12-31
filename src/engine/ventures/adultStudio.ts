export interface PpvCatalogHit {
  id: string;
  title: string;
  qualityScore: number; // 1..100
  baseRoyalty: number;
  decayFactor: number; // 1.0 -> 0.25 over time
  releasedAt: number;
}

export interface AdultStudioState {
  catalogLibrary: PpvCatalogHit[]; // top 5 active hits
  estateMultiplierCache: number;
  totalReleases: number;
  lastUpdatedAt: number;
}

const RELEASE_TITLES = [
  "East Legon Midnight Pool",
  "Labadi Penthouse Exclusive",
  "Osu Neon Velvet Tape",
  "Gold Coast VIP Suite",
  "Airport Residential Afterhours",
  "Cantonments Rooftop Reel",
];

export function createInitialAdultStudio(): AdultStudioState {
  return {
    catalogLibrary: [
      {
        id: "ppv_init_1",
        title: "East Legon Midnight Pool",
        qualityScore: 68,
        baseRoyalty: 3200,
        decayFactor: 1.0,
        releasedAt: Date.now(),
      },
    ],
    estateMultiplierCache: 1.0,
    totalReleases: 1,
    lastUpdatedAt: Date.now(),
  };
}

export function computeEstateRoyaltyMultiplier(mansionEstateValue: number): number {
  const val = Math.max(0, Number(mansionEstateValue) || 0);
  // Scales smoothly from 1.0x up to 3.5x based on Mansion Luxury Estate Value
  return Number(Math.min(3.5, 1 + Math.sqrt(val / 25000) * 0.35).toFixed(2));
}

export function producePpvRelease(
  state: AdultStudioState,
  mansionEstateValue: number,
  rng: () => number = Math.random
): { nextState: AdultStudioState; newHit: PpvCatalogHit; estateMult: number; message: string } {
  const estateMult = computeEstateRoyaltyMultiplier(mansionEstateValue);
  const title = RELEASE_TITLES[(state.totalReleases + Math.floor(rng() * 3)) % RELEASE_TITLES.length];
  const qualityScore = Math.min(100, Math.round(58 + rng() * 28 + (estateMult - 1) * 14));
  const baseRoyalty = Math.round((2800 + qualityScore * 55) * estateMult);
  const newHit: PpvCatalogHit = {
    id: `ppv_${Date.now().toString(36)}_${state.totalReleases + 1}`,
    title: `${title} #${state.totalReleases + 1}`,
    qualityScore,
    baseRoyalty,
    decayFactor: 1.0,
    releasedAt: Date.now(),
  };

  // Decay older hits slightly and retain Top-5 highest yielding hits
  const aged = state.catalogLibrary.map((h) => ({
    ...h,
    decayFactor: Math.max(0.25, Number((h.decayFactor * 0.86).toFixed(2))),
  }));
  const topFive = [newHit, ...aged]
    .sort((a, b) => b.baseRoyalty * b.decayFactor - a.baseRoyalty * a.decayFactor)
    .slice(0, 5);

  return {
    nextState: {
      catalogLibrary: topFive,
      estateMultiplierCache: estateMult,
      totalReleases: state.totalReleases + 1,
      lastUpdatedAt: Date.now(),
    },
    newHit,
    estateMult,
    message: `Dropped "${newHit.title}" (Q${qualityScore}) · Estate Mult ${estateMult}x · Top-5 Catalog updated.`,
  };
}

export function collectPpvRoyalties(
  state: AdultStudioState,
  mansionEstateValue: number
): { nextState: AdultStudioState; cleanPayout: number; estateMult: number } {
  const estateMult = computeEstateRoyaltyMultiplier(mansionEstateValue);
  const rawSum = state.catalogLibrary.reduce((sum, hit) => sum + hit.baseRoyalty * hit.decayFactor, 0);
  const cleanPayout = Math.round(rawSum * (0.65 + estateMult * 0.35));
  const decayed = state.catalogLibrary.map((h) => ({
    ...h,
    decayFactor: Math.max(0.25, Number((h.decayFactor * 0.92).toFixed(2))),
  }));
  return {
    nextState: {
      ...state,
      catalogLibrary: decayed,
      estateMultiplierCache: estateMult,
      lastUpdatedAt: Date.now(),
    },
    cleanPayout,
    estateMult,
  };
}
