import { LUXURY_CATALOG } from "../../../data/luxury";
import type { Player } from "../../../engine/gameEngine";

export type MiniGameId =
  | "car_chase"
  | "street_shakedown"
  | "stealth_drop"
  | "signal_hack"
  | "smuggle_run";

export interface MiniGameRecord {
  bestScore: number;
  bestCash: number;
  runs: number;
  wins: number;
  lastPlayedAt: number;
}

export interface RecordRunInput {
  score: number;
  cashEarned: number;
  won: boolean;
}

export interface RecordRunResult {
  record: MiniGameRecord;
  isNewBestScore: boolean;
  isNewBestCash: boolean;
}

export const RECORDS_UPDATED_EVENT = "ge_minigame_records_updated";
const STORAGE_PREFIX = "ge_mg_rec_v2_";

const EMPTY_RECORD: MiniGameRecord = {
  bestScore: 0,
  bestCash: 0,
  runs: 0,
  wins: 0,
  lastPlayedAt: 0,
};

export function readMiniGameRecord(gameId: MiniGameId): MiniGameRecord {
  if (typeof window === "undefined") return { ...EMPTY_RECORD };
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${gameId}`);
    if (!raw) return { ...EMPTY_RECORD };
    const parsed = JSON.parse(raw);
    return {
      bestScore: Number(parsed.bestScore || 0),
      bestCash: Number(parsed.bestCash || 0),
      runs: Number(parsed.runs || 0),
      wins: Number(parsed.wins || 0),
      lastPlayedAt: Number(parsed.lastPlayedAt || 0),
    };
  } catch {
    return { ...EMPTY_RECORD };
  }
}

export function recordMiniGameRun(gameId: MiniGameId, input: RecordRunInput): RecordRunResult {
  const prev = readMiniGameRecord(gameId);
  const score = Math.max(0, Math.round(Number(input.score || 0)));
  const cash = Math.max(0, Math.round(Number(input.cashEarned || 0)));
  const isNewBestScore = score > prev.bestScore;
  const isNewBestCash = cash > prev.bestCash;
  const record: MiniGameRecord = {
    bestScore: Math.max(prev.bestScore, score),
    bestCash: Math.max(prev.bestCash, cash),
    runs: prev.runs + 1,
    wins: prev.wins + (input.won ? 1 : 0),
    lastPlayedAt: Date.now(),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${gameId}`, JSON.stringify(record));
      window.dispatchEvent(new CustomEvent(RECORDS_UPDATED_EVENT, { detail: { gameId, record } }));
    } catch {
      // ignore quota errors
    }
  }
  return { record, isNewBestScore, isNewBestCash };
}

export interface LuxuryCarChaseSpec {
  id: string;
  name: string;
  subtitle: string;
  tier: number;
  owned: boolean;
  isStarter: boolean;
  speed: number;
  turnRate: number;
  maxHp: number;
  style: "coupe" | "sedan" | "suv" | "racer" | "armored";
  bodyColor: number;
  accentColor: number;
  roofColor: number;
}

const CAR_PALETTES: Array<{ body: number; accent: number; roof: number; style: LuxuryCarChaseSpec["style"] }> = [
  { body: 0x1e293b, accent: 0xf59e0b, roof: 0x0f172a, style: "sedan" },
  { body: 0x111827, accent: 0xd4af37, roof: 0x090d16, style: "suv" },
  { body: 0x18181b, accent: 0xef4444, roof: 0x09090b, style: "armored" },
  { body: 0x7f1d1d, accent: 0xfbbf24, roof: 0x450a0a, style: "coupe" },
  { body: 0xb91c1c, accent: 0xfef08a, roof: 0x18181b, style: "racer" },
  { body: 0x0f172a, accent: 0x38bdf8, roof: 0x020617, style: "racer" },
];

export function getCarChaseVehicleCatalog(player: Player | null | undefined): LuxuryCarChaseSpec[] {
  const ownedMap = (player?.luxury && typeof player.luxury === "object" ? player.luxury : {}) as Record<string, number>;
  const starter: LuxuryCarChaseSpec = {
    id: "starter_corolla",
    name: "Obuasi Street Corolla",
    subtitle: "Reliable street getaway sedan",
    tier: 1,
    owned: true,
    isStarter: true,
    speed: 24,
    turnRate: 2.9,
    maxHp: 6,
    style: "sedan",
    bodyColor: 0x334155,
    accentColor: 0xf59e0b,
    roofColor: 0x1e293b,
  };
  const cars = LUXURY_CATALOG.filter((it) => it.category === "cars").map((it, idx): LuxuryCarChaseSpec => {
    const pal = CAR_PALETTES[idx % CAR_PALETTES.length];
    const t = Math.max(1, Math.min(7, Number(it.tier || 1)));
    const isSuv = /cruiser|g63|range|cullinan|escalade|armored|lexus/i.test(it.name);
    const isRacer = /ferrari|lambo|porsche|bugatti|mclaren|amg gt|aston/i.test(it.name);
    const style: LuxuryCarChaseSpec["style"] = /armored|g63/i.test(it.name)
      ? "armored"
      : isSuv
        ? "suv"
        : isRacer
          ? "racer"
          : pal.style;
    return {
      id: it.id,
      name: it.name,
      subtitle: it.desc || `Tier ${t} Luxury Ride`,
      tier: t,
      owned: Number(ownedMap[it.id] || 0) > 0,
      isStarter: false,
      speed: 25 + t * 1.4,
      turnRate: 2.85 + t * 0.12,
      maxHp: 6 + Math.floor(t * 0.8),
      style,
      bodyColor: pal.body,
      accentColor: pal.accent,
      roofColor: pal.roof,
    };
  });
  return [starter, ...cars];
}
