import { RIVALS, type Rival } from "../data/gameData";
import type { EliteArchrivalBoss } from "../data/eliteBountyData";
import { getRivalLeaderPersona } from "./npcPersonas";
import { buildEnemyProfile, type EnemyLoadout, type EnemyStats } from "./enemyLoadout";
export interface FallenCrewRecord {
  id: string;
  name: string;
  arch: string;
  lvl: number;
  killedBy: string;
  killedAt: number;
  merc?: boolean;
  look?: Record<string, any>;
  gender?: "male" | "female";
  rivalId?: string;
  bossId?: string;
  generalId?: string;
  reason?: string;
  avenged?: boolean;
  avengedAt?: number;
  avengedBy?: string;
}
export interface ArchrivalKillLink {
  rivalId?: string;
  bossId?: string;
  generalId?: string;
  reason?: string;
}
export interface BloodDebtSummary {
  count: number;
  crewNames: string[];
  bounty: number;
}
export interface SuccessorPromotion {
  kind: "rival_boss" | "rival_general" | "elite_bounty";
  rivalId?: string;
  bossId?: string;
  generalId?: string;
  syndicateName: string;
  killedName: string;
  successorName: string;
  successorRank: string;
  successorPower: number;
  generation: number;
  look?: Record<string, any>;
  gender?: "male" | "female";
  taunt?: string;
  avengedCrewNames?: string[];
  avengeBounty?: number;
}
export interface RivalGeneralBoostEntry {
  powerBonus: number;
  surgeCount: number;
  lastGain: number;
  lastBoostedAt: number;
  promotedFromRank?: number;
}
export interface EnemyPowerSurge {
  kind: "rival_general" | "elite_bounty";
  rivalId?: string;
  bossId?: string;
  generalId?: string;
  enemyName: string;
  syndicateName: string;
  powerGain: number;
  previousPower: number;
  newPower: number;
  previousRankNumber: number;
  newRankNumber: number;
  previousRankLabel: string;
  newRankLabel: string;
  rankPromoted: boolean;
  overtookName?: string;
}
export interface RivalGeneralSuccessionEntry {
  generation: number;
  name: string;
  gender: "male" | "female";
  predecessorName: string;
  killedAt: number;
  look: Record<string, any>;
}
export interface RivalSuccessionEntry {
  bossGeneration: number;
  currentBossName?: string;
  currentBossTitle?: string;
  currentBossGender?: "male" | "female";
  currentBossLook?: Record<string, any>;
  predecessorName?: string;
  killedBosses: string[];
  generalGenerations: Record<string, RivalGeneralSuccessionEntry>;
  generalBoosts?: Record<string, RivalGeneralBoostEntry>;
  lastPromotedAt?: number;
  playerKills?: number;
  bloodDebtCrewIds?: string[];
  bloodDebtCrewNames?: string[];
  lastKillAt?: number;
}
export interface EliteSuccessionEntry {
  generation: number;
  name: string;
  title: string;
  power: number;
  gender: "male" | "female";
  look: Record<string, any>;
  taunt: string;
  predecessorName: string;
  killedAt: number;
  killedNames: string[];
  playerKills?: number;
  bloodDebtCrewIds?: string[];
  bloodDebtCrewNames?: string[];
  lastKillAt?: number;
  powerBonus?: number;
  surgeCount?: number;
  lastBoostedAt?: number;
}
export interface ArchrivalSuccessionState {
  rivals: Record<string, RivalSuccessionEntry>;
  elites: Record<string, EliteSuccessionEntry>;
}
export interface ActiveRivalBossView {
  name: string;
  rank: string;
  generation: number;
  isSuccessor: boolean;
  predecessorName?: string;
  killedCount: number;
  powerBonus: number;
  look?: Record<string, any>;
  gender: "male" | "female";
  bloodDebtCount: number;
  bloodDebtNames: string[];
}
export interface ActiveEliteBountyBoss extends EliteArchrivalBoss {
  generation: number;
  isSuccessor: boolean;
  predecessorName?: string;
  killedCount: number;
  bloodDebtCount: number;
  bloodDebtNames: string[];
  combatPowerBonus?: number;
  surgeCount?: number;
  rankPromoted?: boolean;
  archrivalTierNumber?: number;
  archrivalTierBadge?: string;
  archrivalTierLabel?: string;
  stats: EnemyStats;
  loadout: EnemyLoadout;
  gearPower: number;
}
export interface RivalTierBand {
  rankNumber: number;
  key: string;
  rank: string;
  badgeCode: string;
  isBoss: boolean;
  minPower: number;
  maxPower: number;
}
export const RIVAL_GENERAL_MIN_POWER = 16;
export const RIVAL_GENERAL_MAX_MIN = 176;
export const RIVAL_GENERAL_MAX_MAX = 220;
export const RIVAL_GENERAL_EVOLVED_CAP = 220;
export const RIVAL_GENERAL_RANKS_COUNT = 8;
export const ENEMY_LOSS_SURGE_CHANCE = 0.01;
export const ENEMY_LOSS_SURGE_MIN_GAIN = 10;
export const ENEMY_LOSS_SURGE_MAX_GAIN = 30;
export const RIVAL_TIER_BANDS: ReadonlyArray<RivalTierBand> = [
  { rankNumber: 8, key: "leader", rank: "Syndicate Leader", badgeCode: "BOSS", isBoss: true, minPower: 176, maxPower: 220 },
  { rankNumber: 7, key: "war_general", rank: "War General", badgeCode: "T7", isBoss: false, minPower: 146, maxPower: 175 },
  { rankNumber: 6, key: "vault_keeper", rank: "Vault Keeper", badgeCode: "T6", isBoss: false, minPower: 116, maxPower: 145 },
  { rankNumber: 5, key: "intel_officer", rank: "Intel Officer", badgeCode: "T5", isBoss: false, minPower: 91, maxPower: 115 },
  { rankNumber: 4, key: "gate_captain", rank: "Gate Captain", badgeCode: "T4", isBoss: false, minPower: 69, maxPower: 90 },
  { rankNumber: 3, key: "enforcer", rank: "Enforcer", badgeCode: "T3", isBoss: false, minPower: 49, maxPower: 68 },
  { rankNumber: 2, key: "street_runner", rank: "Street Runner", badgeCode: "T2", isBoss: false, minPower: 31, maxPower: 48 },
  { rankNumber: 1, key: "recruit", rank: "Recruit", badgeCode: "T1", isBoss: false, minPower: 16, maxPower: 30 },
];
export const RIVAL_RANK_LADDER: ReadonlyArray<RivalTierBand> = RIVAL_TIER_BANDS;
export type RivalTierBucket = "low" | "mid" | "high" | "boss";
export type RivalRaidTierBucket = "low" | "mid" | "high";
export const RIVAL_BOSS_UNLOCK_REQS = { low: 3, mid: 2, high: 1 } as const;
export interface RivalTierDefeatCounts { low: number; mid: number; high: number; }
export interface RivalBossUnlockProgress {
  low: number;
  mid: number;
  high: number;
  reqLow: number;
  reqMid: number;
  reqHigh: number;
  bossUnlocked: boolean;
  nextBucket: RivalRaidTierBucket | "boss";
  missingSummary: string;
}
export function getRivalTierBucket(rankNumber: number, isBoss = false): RivalTierBucket {
  if (isBoss || rankNumber >= RIVAL_GENERAL_RANKS_COUNT) return "boss";
  if (rankNumber >= 6) return "high";
  if (rankNumber >= 4) return "mid";
  return "low";
}
export function parseRivalTierBucketFromGeneralId(generalId?: string | null, fallbackRankNumber?: number): RivalTierBucket {
  const id = String(generalId || "").trim().toLowerCase();
  if (id.endsWith("_boss")) return "boss";
  const m = id.match(/_t(\d+)_\d+$/);
  if (m) return getRivalTierBucket(Number(m[1]), false);
  if (fallbackRankNumber !== undefined && Number.isFinite(Number(fallbackRankNumber))) {
    return getRivalTierBucket(Number(fallbackRankNumber), Number(fallbackRankNumber) >= RIVAL_GENERAL_RANKS_COUNT);
  }
  return "low";
}
export function getRivalBossUnlockProgress(player: any, rivalId: string): RivalBossUnlockProgress {
  const raw = player?.rival_tier_defeats?.[rivalId];
  const low = Math.max(0, Math.floor(Number(raw?.low || 0)));
  const mid = Math.max(0, Math.floor(Number(raw?.mid || 0)));
  const high = Math.max(0, Math.floor(Number(raw?.high || 0)));
  const reqLow = RIVAL_BOSS_UNLOCK_REQS.low;
  const reqMid = RIVAL_BOSS_UNLOCK_REQS.mid;
  const reqHigh = RIVAL_BOSS_UNLOCK_REQS.high;
  const bossUnlocked = low >= reqLow && mid >= reqMid && high >= reqHigh;
  const nextBucket: RivalRaidTierBucket | "boss" = low < reqLow ? "low" : mid < reqMid ? "mid" : high < reqHigh ? "high" : "boss";
  const missing: string[] = [];
  if (low < reqLow) missing.push(`${reqLow - low} Low`);
  if (mid < reqMid) missing.push(`${reqMid - mid} Mid`);
  if (high < reqHigh) missing.push(`${reqHigh - high} High`);
  return {
    low,
    mid,
    high,
    reqLow,
    reqMid,
    reqHigh,
    bossUnlocked,
    nextBucket,
    missingSummary: missing.length ? `Defeat ${missing.join(", ")}` : "Boss Unlocked",
  };
}
export function recordRivalTierDefeat(player: any, rivalId: string, bucket: RivalTierBucket): RivalBossUnlockProgress {
  if (!player || typeof player !== "object" || !rivalId) return getRivalBossUnlockProgress(player, rivalId);
  if (!player.rival_tier_defeats || typeof player.rival_tier_defeats !== "object") player.rival_tier_defeats = {};
  const cur = player.rival_tier_defeats[rivalId] || { low: 0, mid: 0, high: 0 };
  const next: RivalTierDefeatCounts = {
    low: Math.max(0, Math.floor(Number(cur.low || 0))),
    mid: Math.max(0, Math.floor(Number(cur.mid || 0))),
    high: Math.max(0, Math.floor(Number(cur.high || 0))),
  };
  if (bucket === "low") next.low += 1;
  else if (bucket === "mid") next.mid += 1;
  else if (bucket === "high") next.high += 1;
  player.rival_tier_defeats[rivalId] = next;
  return getRivalBossUnlockProgress(player, rivalId);
}
export function getRivalTierBucketLabel(bucket: RivalTierBucket): string {
  if (bucket === "boss") return "BOSS";
  if (bucket === "high") return "HIGH TIER";
  if (bucket === "mid") return "MID TIER";
  return "LOW TIER";
}
export function selectRaidTierBucket(grudge: number, rngRoll: number = Math.random()): RivalRaidTierBucket {
  const g = Math.max(0, Math.min(100, Number.isFinite(Number(grudge)) ? Number(grudge) : 0));
  if (g >= 100) return "high";
  const roll = Math.max(0, Math.min(0.999999, Number.isFinite(Number(rngRoll)) ? Number(rngRoll) : 0));
  const midChance = g >= 50 ? 0.2 + ((g - 50) / 50) * 0.25 : 0.1 + (g / 50) * 0.08;
  return roll < midChance ? "mid" : "low";
}
export const RIVAL_TIER_ROSTER_COUNTS: Record<string, ReadonlyArray<number>> = {
  kpakpa: [2, 2, 1, 1, 1, 1, 1, 1],
  coastal: [3, 2, 2, 1, 1, 1, 1, 1],
  circle: [2, 3, 2, 1, 1, 1, 1, 1],
  spintex: [2, 2, 2, 2, 1, 1, 1, 1],
  lions: [3, 3, 2, 2, 1, 1, 1, 1],
  nima: [3, 3, 3, 2, 2, 1, 1, 1],
  silk: [2, 2, 2, 2, 2, 2, 1, 1],
  kings: [3, 2, 2, 2, 2, 1, 1, 1],
  ashanti: [3, 3, 2, 2, 2, 2, 1, 1],
  cantonments: [2, 2, 3, 2, 2, 2, 2, 1],
  tema: [3, 3, 3, 2, 2, 2, 2, 1],
};
export function getRivalTierBand(tierNumber: number): RivalTierBand {
  const clamped = Math.max(1, Math.min(RIVAL_GENERAL_RANKS_COUNT, Math.round(tierNumber || 1)));
  return RIVAL_TIER_BANDS.find((b) => b.rankNumber === clamped) || RIVAL_TIER_BANDS[RIVAL_TIER_BANDS.length - 1];
}
export function getRivalTierFromPower(power: number): RivalTierBand {
  const p = Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, Math.round(Number(power) || RIVAL_GENERAL_MIN_POWER)));
  for (const band of RIVAL_TIER_BANDS) {if (p >= band.minPower) return band;}
  return RIVAL_TIER_BANDS[RIVAL_TIER_BANDS.length - 1];
}
export function getRivalTierRosterCounts(rivalId: string): ReadonlyArray<number> {
  return RIVAL_TIER_ROSTER_COUNTS[rivalId] || [2, 2, 2, 1, 1, 1, 1, 1];
}
export function getRivalTierMemberId(rivalId: string, tierNumber: number, slotIdx = 0): string {
  return tierNumber >= RIVAL_GENERAL_RANKS_COUNT ? `${rivalId}_boss` : `${rivalId}_t${tierNumber}_${slotIdx}`;
}
export function getRivalTierIndex(rivalId: string): number {const idx = RIVALS.findIndex((r) => r.id === rivalId); return idx >= 0 ? idx : 0;}
export function computeRivalTierMemberPower(
  rivalId: string,
  tierNumber: number,
  slotIdx = 0,
  tierCount = 1
): number {
  const band = getRivalTierBand(tierNumber);
  const span = Math.max(0, band.maxPower - band.minPower);
  const denom = Math.max(1, RIVALS.length - 1);
  const rivalRatio = getRivalTierIndex(rivalId) / denom;
  const count = Math.max(1, Math.round(tierCount || 1));
  const clampedSlot = Math.max(0, Math.min(count - 1, Math.round(slotIdx || 0)));
  const t = count === 1 ? rivalRatio : Math.max(0, Math.min(1, rivalRatio * 0.72 + ((count - 1 - clampedSlot) / (count - 1)) * 0.28));
  return Math.max(band.minPower, Math.min(band.maxPower, Math.round(band.minPower + t * span)));
}
export function getRivalMinPowerFloor(rivalId: string): number {
  const counts = getRivalTierRosterCounts(rivalId);
  const t1Count = Math.max(1, counts[0] || 1);
  return computeRivalTierMemberPower(rivalId, 1, t1Count - 1, t1Count);
}
export function getRivalMaxPowerCap(rivalId: string): number {
  return computeRivalTierMemberPower(rivalId, RIVAL_GENERAL_RANKS_COUNT, 0, 1);
}
export function computeRivalRankBasePower(rivalId: string, rankNumber: number, slotIdx = 0, tierCount?: number): number {
  const counts = getRivalTierRosterCounts(rivalId);
  const clamped = Math.max(1, Math.min(RIVAL_GENERAL_RANKS_COUNT, Math.round(rankNumber || 1)));
  const resolvedCount = Math.max(1, tierCount ?? counts[clamped - 1] ?? 1);
  return computeRivalTierMemberPower(rivalId, clamped, slotIdx, resolvedCount);
}
export function pickRivalRaidUnit(
  player: any,
  rivalId: string,
  grudge: number,
  opts: { rngRoll?: number; unitRoll?: number } = {}
): {
  generalId: string;
  generalRank: string;
  rankNumber: number;
  badgeCode: string;
  tierBucket: RivalRaidTierBucket;
  power: number;
} {
  const tierBucket = selectRaidTierBucket(grudge, opts.rngRoll ?? Math.random());
  const entry = player?.archrival_succession?.rivals?.[rivalId];
  const counts = getRivalTierRosterCounts(rivalId);
  const boosts = entry?.generalBoosts || {};
  const candidates: Array<{
    generalId: string;
    generalRank: string;
    rankNumber: number;
    badgeCode: string;
    tierBucket: RivalRaidTierBucket;
    power: number;
  }> = [];
  for (const band of RIVAL_TIER_BANDS) {
    if (band.isBoss) continue;
    const b = getRivalTierBucket(band.rankNumber, false);
    if (b !== tierBucket) continue;
    const tierCount = Math.max(1, counts[band.rankNumber - 1] || 1);
    for (let slotIdx = 0; slotIdx < tierCount; slotIdx += 1) {
      const generalId = getRivalTierMemberId(rivalId, band.rankNumber, slotIdx);
      const basePow = computeRivalTierMemberPower(rivalId, band.rankNumber, slotIdx, tierCount);
      const genCount = Math.max(0, Number(entry?.generalGenerations?.[generalId]?.generation || 0));
      const successionBonus = genCount > 0 ? Math.min(28, genCount * 7) : 0;
      const combatPowerBonus = Math.max(0, Math.round(Number(boosts[generalId]?.powerBonus || 0)));
      const power = Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, basePow + successionBonus + combatPowerBonus));
      const liveBand = getRivalTierFromPower(power);
      candidates.push({
        generalId,
        generalRank: liveBand.rank,
        rankNumber: liveBand.rankNumber,
        badgeCode: liveBand.badgeCode,
        tierBucket,
        power,
      });
    }
  }
  const uRoll = Math.max(0, Math.min(0.999999, Number.isFinite(Number(opts.unitRoll)) ? Number(opts.unitRoll) : Math.random()));
  const idx = Math.floor(uRoll * Math.max(1, candidates.length));
  return candidates[idx] || {
    generalId: getRivalTierMemberId(rivalId, 1, 0),
    generalRank: "Recruit",
    rankNumber: 1,
    badgeCode: "T1",
    tierBucket: "low",
    power: getRivalMinPowerFloor(rivalId),
  };
}
const ARCHRIVAL_MIN_POWER = 330;
const ARCHRIVAL_MAX_POWER = 433;
const ARCHRIVAL_EVOLVED_MAX_POWER = 666;
const BLOOD_DEBT_BOUNTY_PER_CREW = 15000;
const SUCCESSOR_FIRST_NAMES: Array<{ name: string; gender: "male" | "female" }> = [
  { name: "Kwame", gender: "male" },
  { name: "Akua", gender: "female" },
  { name: "Nii", gender: "male" },
  { name: "Ama", gender: "female" },
  { name: "Kofi", gender: "male" },
  { name: "Yaa", gender: "female" },
  { name: "Kojo", gender: "male" },
  { name: "Abena", gender: "female" },
  { name: "Yaw", gender: "male" },
  { name: "Esi", gender: "female" },
  { name: "Kwesi", gender: "male" },
  { name: "Efua", gender: "female" },
  { name: "Mensah", gender: "male" },
  { name: "Maame", gender: "female" },
  { name: "Tetteh", gender: "male" },
  { name: "Adwoa", gender: "female" },
  { name: "Osei", gender: "male" },
  { name: "Naa", gender: "female" },
];
const SUCCESSOR_EPITHETS = ["Ironhand", "Bloodgold", "Viper", "Blackout", "Razor", "Dread", "Redline", "Vengeance", "Stonejaw", "Nightblade", "Hellfire", "Bullion", "Phantom", "Warhawk", "Sovereign", "Breaker",];
const SUCCESSOR_SURNAMES = ["Quartey", "Boateng", "Asamoah", "Odartey", "Bonsu", "Laryea", "Salifu", "Agyemang", "Appiah", "Tawiah", "Sarpong", "Moro", "Kyei", "Owusu",];
const SKINS = ["#3b2219", "#472a1c", "#5a3825", "#6e4226", "#8d5531"];
const MALE_HAIRS = ["fade", "dreads", "flat_top_fade", "cornrows", "buzz", "afro"];
const FEMALE_HAIRS = ["braids", "long", "ponytail", "bob", "afro"];
const BEARDS = ["goatee", "stubble", "full", "none"];
const FACES = ["square", "heavy_jaw", "oval", "narrow"];
const TOP_COLORS = ["#991b1b", "#18181b", "#0f766e", "#7c2d12", "#4c1d95", "#a16207", "#1e293b"];
const ACCENTS = ["#ef4444", "#f59e0b", "#10b981", "#38bdf8", "#a855f7", "#f97316"];
function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {h ^= input.charCodeAt(i); h = Math.imul(h, 16777619);}
  return h >>> 0;
}
export function romanGeneration(gen: number): string {
  const n = Math.max(1, Math.floor(gen));
  const table: Array<[number, string]> = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],];
  let rem = n;
  let out = "";
  for (const [val, sym] of table) {while (rem >= val) {out += sym; rem -= val;}}
  return out || `${n}`;
}
function generateSuccessorPersona(seedKey: string, accentOverride?: string) {
  const h = hashStr(seedKey);
  const first = SUCCESSOR_FIRST_NAMES[h % SUCCESSOR_FIRST_NAMES.length];
  const epithet = SUCCESSOR_EPITHETS[(h >>> 5) % SUCCESSOR_EPITHETS.length];
  const surname = SUCCESSOR_SURNAMES[(h >>> 10) % SUCCESSOR_SURNAMES.length];
  const isFem = first.gender === "female";
  const topColor = accentOverride || TOP_COLORS[(h >>> 14) % TOP_COLORS.length];
  const accent = accentOverride || ACCENTS[(h >>> 18) % ACCENTS.length];
  const look: Record<string, any> = {
    gender: first.gender,
    skin: SKINS[(h >>> 3) % SKINS.length],
    hair: isFem ? FEMALE_HAIRS[(h >>> 7) % FEMALE_HAIRS.length] : MALE_HAIRS[(h >>> 7) % MALE_HAIRS.length],
    hair_color: "#111111",
    hairColor: "#111111",
    build: isFem ? "slim" : "muscular",
    face: FACES[(h >>> 11) % FACES.length],
    nose: isFem ? "button" : "broad",
    brows: isFem ? "thin" : "thick",
    beard: isFem ? "none" : BEARDS[(h >>> 15) % BEARDS.length],
    facial: isFem ? "none" : BEARDS[(h >>> 15) % BEARDS.length],
    glasses: (h & 3) === 0 ? "visor" : "shades",
    marks: "scar",
    scar: true,
    accessory: "cuban_link",
    outerwear: (h & 1) === 0 ? "velvet_blazer" : "biker_jacket",
    stance: "crossed",
    outfit: {top: topColor, under: "#18181b", bottom: "#111827", shoes: accent, top_style: "jacket", bottom_style: "pants", shoe_style: "boots", pattern: (h & 2) === 0 ? "kente" : "plain",},
  };
  return {name: `${first.name} '${epithet}' ${surname}`, shortName: `${first.name} ${epithet}`, gender: first.gender, look,};
}
export function ensureSuccessionState(player: any): ArchrivalSuccessionState {
  if (!player || typeof player !== "object") {return { rivals: {}, elites: {} };}
  if (!player.archrival_succession || typeof player.archrival_succession !== "object") {player.archrival_succession = { rivals: {}, elites: {} };}
  if (!player.archrival_succession.rivals || typeof player.archrival_succession.rivals !== "object") {player.archrival_succession.rivals = {};}
  if (!player.archrival_succession.elites || typeof player.archrival_succession.elites !== "object") {player.archrival_succession.elites = {};}
  return player.archrival_succession as ArchrivalSuccessionState;
}
function safeFiniteInt(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}
function resolveRivalIdFromContext(
  player: any,
  killedBy: string,
  link?: ArchrivalKillLink
): string | undefined {
  if (link?.rivalId && RIVALS.some((r) => r.id === link.rivalId)) {return link.rivalId;}
  if (link?.generalId) {const prefix = String(link.generalId).split("_")[0]; if (RIVALS.some((r) => r.id === prefix)) return prefix;}
  const needle = String(killedBy || "").trim().toLowerCase();
  if (!needle) return undefined;
  for (const r of RIVALS) {
    if (needle.includes(r.id.toLowerCase()) || needle.includes(r.name.toLowerCase()) || needle.includes(r.boss.toLowerCase())) {return r.id;}
    const entry = player?.archrival_succession?.rivals?.[r.id];
    if (entry?.currentBossName && needle.includes(String(entry.currentBossName).toLowerCase())) {return r.id;}
    if (entry?.generalGenerations) {for (const g of Object.values(entry.generalGenerations) as RivalGeneralSuccessionEntry[]) {if (g?.name && needle.includes(String(g.name).toLowerCase())) {return r.id;}}}
  }
  return undefined;
}
function ensureRivalEntry(state: ArchrivalSuccessionState, rivalId: string): RivalSuccessionEntry {
  const prev = state.rivals[rivalId];
  const entry: RivalSuccessionEntry = {
    bossGeneration: safeFiniteInt(prev?.bossGeneration, 0, 0, 999),
    currentBossName: prev?.currentBossName,
    currentBossTitle: prev?.currentBossTitle,
    currentBossGender: prev?.currentBossGender,
    currentBossLook: prev?.currentBossLook,
    predecessorName: prev?.predecessorName,
    killedBosses: Array.isArray(prev?.killedBosses) ? [...prev.killedBosses] : [],
    generalGenerations: prev?.generalGenerations && typeof prev.generalGenerations === "object" ? { ...prev.generalGenerations } : {},
    generalBoosts: prev?.generalBoosts && typeof prev.generalBoosts === "object" ? { ...prev.generalBoosts } : {},
    lastPromotedAt: prev?.lastPromotedAt,
    playerKills: safeFiniteInt(prev?.playerKills, 0, 0, 999),
    bloodDebtCrewIds: Array.isArray(prev?.bloodDebtCrewIds) ? [...prev.bloodDebtCrewIds] : [],
    bloodDebtCrewNames: Array.isArray(prev?.bloodDebtCrewNames) ? [...prev.bloodDebtCrewNames] : [],
    lastKillAt: prev?.lastKillAt,
  };
  state.rivals[rivalId] = entry;
  return entry;
}
export function getArchrivalBloodDebt(
  player: any,
  opts: { rivalId?: string; bossId?: string }
): BloodDebtSummary {
  const fallen: FallenCrewRecord[] = Array.isArray(player?.fallen_crew) ? player.fallen_crew : [];
  const names: string[] = [];
  const seen = new Set<string>();
  for (const fc of fallen) {
    if (!fc || fc.avenged) continue;
    const matchesBoss = Boolean(opts.bossId && fc.bossId && fc.bossId === opts.bossId);
    const matchesRival = Boolean(opts.rivalId && fc.rivalId && fc.rivalId === opts.rivalId);
    if ((matchesBoss || matchesRival) && !seen.has(fc.id)) {seen.add(fc.id); names.push(fc.name);}
  }
  if (names.length === 0) {
    const state = player?.archrival_succession;
    const fallbackNames = opts.bossId ? state?.elites?.[opts.bossId]?.bloodDebtCrewNames : opts.rivalId ? state?.rivals?.[opts.rivalId]?.bloodDebtCrewNames : undefined;
    if (Array.isArray(fallbackNames) && fallbackNames.length > 0) {fallbackNames.forEach((n) => {if (n && !names.includes(n)) names.push(n);});}
  }
  return {count: names.length, crewNames: names, bounty: names.length * BLOOD_DEBT_BOUNTY_PER_CREW,};
}
function recordArchrivalKillOnPlayer(
  player: any,
  record: FallenCrewRecord,
  now: number
): void {
  const state = ensureSuccessionState(player);
  const safeNow = Number.isFinite(now) ? now : Math.floor(Date.now() / 1000);
  if (record.bossId) {
    const prev = state.elites[record.bossId];
    const ids = Array.isArray(prev?.bloodDebtCrewIds) ? [...prev.bloodDebtCrewIds] : [];
    const names = Array.isArray(prev?.bloodDebtCrewNames) ? [...prev.bloodDebtCrewNames] : [];
    if (!ids.includes(record.id)) {ids.push(record.id); names.push(record.name);}
    state.elites[record.bossId] = {
      generation: safeFiniteInt(prev?.generation, 0, 0, 999),
      name: prev?.name || record.killedBy,
      title: prev?.title || "Elite Archrival",
      power: safeFiniteInt(prev?.power, 360, ARCHRIVAL_MIN_POWER, ARCHRIVAL_MAX_POWER),
      gender: prev?.gender || "male",
      look: prev?.look || {},
      taunt: prev?.taunt || `${record.name} fell at 0 HP. Who are you sending next?`,
      predecessorName: prev?.predecessorName || "",
      killedAt: prev?.killedAt || 0,
      killedNames: Array.isArray(prev?.killedNames) ? [...prev.killedNames] : [],
      playerKills: safeFiniteInt(prev?.playerKills, 0, 0, 999) + 1,
      bloodDebtCrewIds: ids.slice(-20),
      bloodDebtCrewNames: names.slice(-20),
      lastKillAt: safeNow,
    };
  }
  if (record.rivalId) {
    const entry = ensureRivalEntry(state, record.rivalId);
    const ids = entry.bloodDebtCrewIds || [];
    const names = entry.bloodDebtCrewNames || [];
    if (!ids.includes(record.id)) {ids.push(record.id); names.push(record.name);}
    entry.bloodDebtCrewIds = ids.slice(-20);
    entry.bloodDebtCrewNames = names.slice(-20);
    entry.playerKills = safeFiniteInt(entry.playerKills, 0, 0, 999) + 1;
    entry.lastKillAt = safeNow;
    state.rivals[record.rivalId] = entry;
    if (!player.grudges || typeof player.grudges !== "object") player.grudges = {};
    player.grudges[record.rivalId] = safeFiniteInt(Number(player.grudges[record.rivalId] || 0) + 20, 20, 0, 100);
  }
  if ((record.rivalId || record.bossId) && Array.isArray(player.log)) {
    const rivalName = RIVALS.find((r) => r.id === record.rivalId)?.name || record.killedBy || "Archrival";
    player.log.unshift({
      t: safeNow,
      msg: `ARCHRIVAL BLOOD FEUD: ${record.killedBy} killed ${record.name} (0 HP). Execute ${rivalName} at 0 HP to avenge ${record.name} (+GH₵${BLOOD_DEBT_BOUNTY_PER_CREW.toLocaleString()} Blood Debt bounty).`,
      kind: "bad",
    });
    if (player.log.length > 120) {player.log = player.log.slice(0, 120);}
  }
}
function settleBloodDebtOnEnemyKill(
  player: any,
  opts: { rivalId?: string; bossId?: string; killedName: string },
  now: number
): { avengedCrewNames: string[]; avengeBounty: number } {
  const safeNow = Number.isFinite(now) ? now : Math.floor(Date.now() / 1000);
  const avengedCrewNames: string[] = [];
  const fallen: FallenCrewRecord[] = Array.isArray(player?.fallen_crew) ? player.fallen_crew : [];
  for (const fc of fallen) {
    if (!fc || fc.avenged) continue;
    const matchesBoss = Boolean(opts.bossId && fc.bossId && fc.bossId === opts.bossId);
    const matchesRival = Boolean(opts.rivalId && fc.rivalId && fc.rivalId === opts.rivalId);
    if (matchesBoss || matchesRival) {
      fc.avenged = true;
      fc.avengedAt = safeNow;
      fc.avengedBy = opts.killedName;
      avengedCrewNames.push(fc.name);
    }
  }
  const state = ensureSuccessionState(player);
  if (opts.bossId && state.elites[opts.bossId]) {state.elites[opts.bossId].bloodDebtCrewIds = []; state.elites[opts.bossId].bloodDebtCrewNames = [];}
  if (opts.rivalId && state.rivals[opts.rivalId]) {state.rivals[opts.rivalId].bloodDebtCrewIds = []; state.rivals[opts.rivalId].bloodDebtCrewNames = [];}
  return {avengedCrewNames, avengeBounty: avengedCrewNames.length * BLOOD_DEBT_BOUNTY_PER_CREW,};
}
export function applyCrewPermadeath(
  player: any,
  crewId: string | undefined,
  killedBy: string,
  now: number,
  unassignFn?: (p: any, cid: string, removePermanentRefs?: boolean) => void,
  archrivalLink?: ArchrivalKillLink
): FallenCrewRecord | null {
  if (!player || !Array.isArray(player.crew) || player.crew.length === 0) return null;
  let idx = -1;
  if (crewId) {idx = player.crew.findIndex((c: any) => c && c.id === crewId); if (idx === -1) return null;} else {idx = player.crew.findIndex((c: any) => c && !c.assign?.startsWith("listed") && c.status !== "kidnapped");}
  if (idx === -1) return null;
  const fallen = player.crew[idx];
  if (!fallen || typeof fallen !== "object") return null;
  const cid = fallen.id;
  fallen.hp = 0;
  if (unassignFn && cid) {
    try {unassignFn(player, cid, true);} catch {
      // defensive fallback below
    }
  }
  if (cid) {
    if (Array.isArray(player.lieutenants)) {player.lieutenants = player.lieutenants.filter((x: any) => x !== cid);} else if (player.lieutenants && typeof player.lieutenants === "object" && player.lieutenants[cid]) {delete player.lieutenants[cid];}
    if (player.front_assign && typeof player.front_assign === "object") {Object.keys(player.front_assign).forEach((k) => {if (player.front_assign[k] === cid) delete player.front_assign[k];});}
    if (player.hustle_assign && typeof player.hustle_assign === "object") {Object.keys(player.hustle_assign).forEach((k) => {if (player.hustle_assign[k] === cid) delete player.hustle_assign[k];});}
    if (player.facility_assign && typeof player.facility_assign === "object") {
      Object.keys(player.facility_assign).forEach((k) => {if (Array.isArray(player.facility_assign[k])) {player.facility_assign[k] = player.facility_assign[k].filter((x: any) => x !== cid);}});
    }
    if (Array.isArray(player.heists)) {player.heists.forEach((h: any) => {if (h?.sel && typeof h.sel === "object") {Object.keys(h.sel).forEach((slotKey) => {if (h.sel[slotKey] === cid) delete h.sel[slotKey];});}});}
    if (Array.isArray(player.rentals)) {player.rentals = player.rentals.filter((r: any) => r?.crew_id !== cid);}
    if (Array.isArray(player._inj)) {player._inj = player._inj.filter((inj: any) => inj?.id !== cid && inj?.cid !== cid);}
  }
  if (fallen.loadout && typeof fallen.loadout === "object") {fallen.loadout = {};}
  player.crew.splice(idx, 1);
  const safeNow = Number.isFinite(now) ? now : Math.floor(Date.now() / 1000);
  const resolvedRivalId = resolveRivalIdFromContext(player, killedBy, archrivalLink);
  const record: FallenCrewRecord = {
    id: cid || `kia_${Math.floor(safeNow)}`,
    name: String(fallen.name || "Operative"),
    arch: String(fallen.arch || "enforcer"),
    lvl: safeFiniteInt(fallen.lvl, 1, 1, 999),
    killedBy: String(killedBy || "Archrival"),
    killedAt: safeNow,
    merc: Boolean(fallen.merc),
    look: fallen.look && typeof fallen.look === "object" ? { ...fallen.look } : undefined,
    gender: fallen.look?.gender === "female" || fallen.gender === "female" ? "female" : "male",
    rivalId: resolvedRivalId,
    bossId: archrivalLink?.bossId,
    generalId: archrivalLink?.generalId,
    reason: archrivalLink?.reason,
    avenged: false,
  };
  if (!Array.isArray(player.fallen_crew)) {player.fallen_crew = [];}
  if (!player.fallen_crew.some((fc: any) => fc && fc.id === record.id && Math.abs(Number(fc.killedAt || 0) - safeNow) < 5)) {
    player.fallen_crew.unshift(record);
    if (player.fallen_crew.length > 30) {player.fallen_crew = player.fallen_crew.slice(0, 30);}
  }
  if (Array.isArray(player.log)) {
    player.log.unshift({t: safeNow, msg: `KIA (0 HP · PERMADEATH): ${record.name} (Lv ${record.lvl} ${record.arch}) was killed in action against ${record.killedBy}. Equipped gear returned to armory.`, kind: "bad",});
    if (player.log.length > 120) {player.log = player.log.slice(0, 120);}
  }
  recordArchrivalKillOnPlayer(player, record, safeNow);
  return record;
}
export function purgeDeadCrew(
  player: any,
  now: number,
  unassignFn?: (p: any, cid: string, removePermanentRefs?: boolean) => void
): FallenCrewRecord[] {
  if (!player || !Array.isArray(player.crew) || player.crew.length === 0) return [];
  const deadIds = player.crew .filter((c: any) => c && c.hp !== undefined && c.hp !== null && Number.isFinite(Number(c.hp)) && Number(c.hp) <= 0)
    .map((c: any) => ({id: c.id, killedBy: String(c?.combat_recovery?.reason || c?.injury?.src || "Fatal Wounds"),}));
  const purged: FallenCrewRecord[] = [];
  for (const item of deadIds) {const rec = applyCrewPermadeath(player, item.id, item.killedBy, now, unassignFn, {reason: "0 HP Fatal Wounds",}); if (rec) purged.push(rec);}
  return purged;
}
export function getActiveRivalBoss(
  player: any,
  rival: Pick<Rival, "id" | "name" | "boss"> | null | undefined
): ActiveRivalBossView {
  const rid = rival?.id || "kpakpa";
  const baseName = rival?.boss || "Syndicate Boss";
  const basePersona = getRivalLeaderPersona(rid);
  const entry: RivalSuccessionEntry | undefined = player?.archrival_succession?.rivals?.[rid];
  const debt = getArchrivalBloodDebt(player, { rivalId: rid });
  if (!entry || !entry.bossGeneration || entry.bossGeneration <= 0 || !entry.currentBossName) {
    return {
      name: baseName,
      rank: "Syndicate Boss",
      generation: 1,
      isSuccessor: false,
      killedCount: 0,
      powerBonus: 0,
      look: basePersona?.look,
      gender: basePersona?.gender || "male",
      bloodDebtCount: debt.count,
      bloodDebtNames: debt.crewNames,
    };
  }
  const gen = entry.bossGeneration + 1;
  return {
    name: entry.currentBossName,
    rank: entry.currentBossTitle || `Archrival Successor · Gen ${romanGeneration(gen)}`,
    generation: gen,
    isSuccessor: true,
    predecessorName: entry.predecessorName || baseName,
    killedCount: Array.isArray(entry.killedBosses) ? entry.killedBosses.length : entry.bossGeneration,
    powerBonus: Math.min(28, entry.bossGeneration * 7),
    look: entry.currentBossLook || basePersona?.look,
    gender: entry.currentBossGender || basePersona?.gender || "male",
    bloodDebtCount: debt.count,
    bloodDebtNames: debt.crewNames,
  };
}
export function applySuccessionToRivalGenerals<T extends Record<string, any>>(
  player: any,
  rivalId: string,
  baseGenerals: T[],
  buildVLook?: (look: any) => any
): Array< T & {generation?: number; isSuccessor?: boolean; predecessorName?: string; bloodDebtCount?: number; baseRankNumber?: number; combatPowerBonus?: number; surgeCount?: number; rankDelta?: number;} > {
  const rival = RIVALS.find((r) => r.id === rivalId);
  const entry: RivalSuccessionEntry | undefined = player?.archrival_succession?.rivals?.[rivalId];
  const debt = getArchrivalBloodDebt(player, { rivalId });
  const boosts = entry?.generalBoosts || {};
  const hasAnyBoost = Object.values(boosts).some((b) => Number(b?.powerBonus || 0) > 0);
  const counts = getRivalTierRosterCounts(rivalId);
  const enriched = baseGenerals.map((g) => {
    const baseRankNumber = Number(g.baseRankNumber || g.rankNumber || (g.isBoss ? RIVAL_GENERAL_RANKS_COUNT : 1));
    const slotIdx = Number.isFinite(Number(g.tierSlotIdx)) ? Number(g.tierSlotIdx) : 0;
    const tierCount = Number.isFinite(Number(g.tierCount)) ? Number(g.tierCount) : Math.max(1, counts[baseRankNumber - 1] || 1);
    const boost = boosts[g.id];
    const combatPowerBonus = Math.max(0, Math.round(Number(boost?.powerBonus || 0)));
    const surgeCount = Math.max(0, Math.round(Number(boost?.surgeCount || 0)));
    let updated: any = {...g, baseRankNumber, tierSlotIdx: slotIdx, tierCount, combatPowerBonus, surgeCount, rankDelta: 0,};
    if (g.isBoss && entry && entry.bossGeneration > 0 && entry.currentBossName) {
      const activeBoss = getActiveRivalBoss(player, rival || { id: rivalId, name: rivalId, boss: g.name });
      const nextLook = activeBoss.look || g.look;
      updated = {
        ...updated,
        name: activeBoss.name,
        rank: activeBoss.rank,
        specialty: `Succeeded ${activeBoss.predecessorName} · Blood Vendetta`,
        gender: activeBoss.gender,
        powerWeight: Math.min(0.32, Number(g.powerWeight || 0.2) + entry.bossGeneration * 0.025),
        look: nextLook,
        vLook: buildVLook ? buildVLook(nextLook) : g.vLook,
        generation: activeBoss.generation,
        isSuccessor: true,
        predecessorName: activeBoss.predecessorName,
        bloodDebtCount: debt.count,
      };
    } else {
      const genOverride = entry?.generalGenerations?.[g.id];
      if (genOverride && genOverride.generation > 0) {
        const nextGen = genOverride.generation + 1;
        const nextLook = genOverride.look || g.look;
        updated = {
          ...updated,
          name: genOverride.name,
          rank: `${g.rank} ${romanGeneration(nextGen)}`,
          specialty: `Promoted after ${genOverride.predecessorName} fell`,
          gender: genOverride.gender || g.gender,
          powerWeight: Math.min(0.3, Number(g.powerWeight || 0.12) + genOverride.generation * 0.02),
          look: nextLook,
          vLook: buildVLook ? buildVLook(nextLook) : g.vLook,
          generation: nextGen,
          isSuccessor: true,
          predecessorName: genOverride.predecessorName,
          bloodDebtCount: debt.count,
        };
      } else if (debt.count > 0 && g.isBoss) {updated.bloodDebtCount = debt.count;}
    }
    const basePow = computeRivalTierMemberPower(rivalId, baseRankNumber, slotIdx, tierCount);
    const genNum = Math.max(1, Number(updated.generation || 1));
    const successionBonus = genNum > 1 ? Math.min(28, (genNum - 1) * 7) : 0;
    const computedPower = Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, basePow + successionBonus + combatPowerBonus));
    return { item: updated, computedPower, baseRankNumber, slotIdx };
  });
  if (!hasAnyBoost && !entry) {return enriched.map((e) => e.item);}
  const ranked = [...enriched].sort((a, b) => {
    if (b.computedPower !== a.computedPower) return b.computedPower - a.computedPower;
    if (b.baseRankNumber !== a.baseRankNumber) return b.baseRankNumber - a.baseRankNumber;
    return a.slotIdx - b.slotIdx;
  });
  return ranked.map((entryObj, idx) => {
    const item = entryObj.item;
    const tierBand = getRivalTierFromPower(entryObj.computedPower);
    const isTopCommander = idx === 0;
    const rankDelta = tierBand.rankNumber - entryObj.baseRankNumber;
    const movedTier = rankDelta !== 0 || isTopCommander !== Boolean(item.isBoss);
    let nextRankLabel = item.rank;
    if (movedTier) {
      const genNum = Math.max(1, Number(item.generation || 1));
      if (isTopCommander && tierBand.isBoss) {nextRankLabel = genNum > 1 ? `Syndicate Leader · Gen ${romanGeneration(genNum)}` : tierBand.rank;}
      else {nextRankLabel = genNum > 1 ? `${tierBand.rank} ${romanGeneration(genNum)}` : tierBand.rank;}
    }
    return {
      ...item,
      rankNumber: tierBand.rankNumber,
      badgeCode: isTopCommander && tierBand.isBoss ? "BOSS" : tierBand.badgeCode,
      isBoss: isTopCommander,
      rank: nextRankLabel,
      rankDelta,
      bloodDebtCount: isTopCommander ? debt.count : item.bloodDebtCount,
    };
  });
}
function getEliteTierFromPower(baseTier: 1 | 2 | 3 | 4, power: number): { tier: 1 | 2 | 3 | 4; label: string } {
  const calcTier: 1 | 2 | 3 | 4 = power >= 450 ? 4 : power >= 400 ? 3 : power >= 360 ? 2 : 1;
  const finalTier = Math.max(baseTier, calcTier) as 1 | 2 | 3 | 4;
  const label = finalTier === 4 ? "APEX ARCHRIVAL" : finalTier === 3 ? "ELITE ARCHRIVAL" : finalTier === 2 ? "VETERAN ARCHRIVAL" : "RISING ARCHRIVAL";
  return { tier: finalTier, label };
}
export function getActiveEliteBountyBoss(
  player: any,
  baseBoss: EliteArchrivalBoss
): ActiveEliteBountyBoss {
  const entry: EliteSuccessionEntry | undefined = player?.archrival_succession?.elites?.[baseBoss.id];
  const debt = getArchrivalBloodDebt(player, { bossId: baseBoss.id });
  const combatPowerBonus = Math.max(0, Math.round(Number(entry?.powerBonus || 0)));
  const surgeCount = Math.max(0, Math.round(Number(entry?.surgeCount || 0)));
  if (!entry || !entry.generation || entry.generation <= 0) {
    const boostedPower = Math.min(ARCHRIVAL_EVOLVED_MAX_POWER, baseBoss.power + combatPowerBonus);
    const tierInfo = combatPowerBonus > 0 ? getEliteTierFromPower(baseBoss.tier, boostedPower) : null;
    const rankPromoted = Boolean(tierInfo && tierInfo.tier > baseBoss.tier);
    const archTier = getRivalTierFromPower(boostedPower);
    const baseTraits = (baseBoss.traits || []).filter((t) => !/\bPWR\b/i.test(t));
    const profile = buildEnemyProfile({
      id: `elite:${baseBoss.id}`,
      power: boostedPower,
      tier: archTier.rankNumber,
      role: baseBoss.title,
      traits: baseBoss.traits,
      signatureWeaponId: baseBoss.weaponId,
      isElite: true,
    });
    return {
      ...baseBoss,
      power: boostedPower,
      tier: tierInfo ? tierInfo.tier : baseBoss.tier,
      tierLabel: rankPromoted && tierInfo ? tierInfo.label : baseBoss.tierLabel,
      archrivalTierNumber: archTier.rankNumber,
      archrivalTierBadge: archTier.badgeCode,
      archrivalTierLabel: `TIER ${archTier.rankNumber} · ${archTier.rank.toUpperCase()}`,
      traits: combatPowerBonus > 0 ? [...baseTraits.slice(0, 2), `+${combatPowerBonus} SURGE`, `${boostedPower} PWR`] : baseBoss.traits,
      generation: 1,
      isSuccessor: false,
      killedCount: 0,
      bloodDebtCount: debt.count,
      bloodDebtNames: debt.crewNames,
      combatPowerBonus,
      surgeCount,
      rankPromoted,
      stats: profile.stats,
      loadout: profile.loadout,
      gearPower: profile.gearPower,
    };
  }
  const gen = entry.generation + 1;
  const roman = romanGeneration(gen);
  const maxCap = combatPowerBonus > 0 ? ARCHRIVAL_EVOLVED_MAX_POWER : ARCHRIVAL_MAX_POWER;
  const nextPower = Math.max(ARCHRIVAL_MIN_POWER, Math.min(maxCap, Number(entry.power || baseBoss.power) + combatPowerBonus));
  const tierInfo = combatPowerBonus > 0 ? getEliteTierFromPower(baseBoss.tier, nextPower) : null;
  const rankPromoted = Boolean(tierInfo && tierInfo.tier > baseBoss.tier);
  const archTier = getRivalTierFromPower(nextPower);
  const baseTraits = (baseBoss.traits || []).filter((t) => !/\bPWR\b/i.test(t));
  const profile = buildEnemyProfile({
    id: `elite:${baseBoss.id}`,
    power: nextPower,
    tier: archTier.rankNumber,
    role: entry.title || baseBoss.title,
    traits: baseBoss.traits,
    signatureWeaponId: baseBoss.weaponId,
    isElite: true,
  });
  return {
    ...baseBoss,
    name: entry.name,
    title: entry.title,
    tier: tierInfo ? tierInfo.tier : baseBoss.tier,
    tierLabel: rankPromoted && tierInfo ? `${tierInfo.label} ${roman}` : `ARCHRIVAL ${roman}`,
    archrivalTierNumber: archTier.rankNumber,
    archrivalTierBadge: archTier.badgeCode,
    archrivalTierLabel: `TIER ${archTier.rankNumber} · ${archTier.rank.toUpperCase()}`,
    power: nextPower,
    gender: entry.gender,
    look: (entry.look ? { ...baseBoss.look, ...entry.look } : baseBoss.look) as EliteArchrivalBoss["look"],
    taunt: entry.taunt,
    traits: [...baseTraits.slice(0, 2), `GEN ${roman} HEIR`, `${nextPower} PWR`],
    generation: gen,
    isSuccessor: true,
    predecessorName: entry.predecessorName,
    killedCount: Array.isArray(entry.killedNames) ? entry.killedNames.length : entry.generation,
    bloodDebtCount: debt.count,
    bloodDebtNames: debt.crewNames,
    combatPowerBonus,
    surgeCount,
    rankPromoted,
    stats: profile.stats,
    loadout: profile.loadout,
    gearPower: profile.gearPower,
  };
}
export function promoteArchrivalSuccessor(
  player: any,
  opts: {
    kind:
      | "hit_rival" | "confront_raid" | "claim_elite_bounty" | "defend_turf_threat" | "resolve_heist_ambush";
    rivalId?: string;
    bossId?: string;
    generalId?: string;
    enemyName?: string;
    enemyRank?: string;
    enemyPower?: number;
    syndicateName?: string;
    accentColor?: string;
    suppressAvengeBounty?: boolean;
  },
  now: number
): SuccessorPromotion | null {
  if (!player || typeof player !== "object") return null;
  const state = ensureSuccessionState(player);
  const safeNow = Number.isFinite(now) ? now : Math.floor(Date.now() / 1000);
  const suppressBounty = Boolean(opts.suppressAvengeBounty);
  if (opts.kind === "claim_elite_bounty" && opts.bossId) {
    const prev = state.elites[opts.bossId];
    if (prev && prev.generation > 0 && Math.abs(safeNow - Number(prev.killedAt || 0)) < 2) {return null;}
    const nextCount = safeFiniteInt(prev?.generation, 0, 0, 999) + 1;
    const displayGen = nextCount + 1;
    const roman = romanGeneration(displayGen);
    const killedName = String(opts.enemyName || prev?.name || "Archrival Boss");
    const persona = generateSuccessorPersona(`elite:${opts.bossId}:gen:${nextCount}`, opts.accentColor);
    const basePow = safeFiniteInt(opts.enemyPower ?? prev?.power, 360, ARCHRIVAL_MIN_POWER, ARCHRIVAL_MAX_POWER);
    const nextPower = safeFiniteInt(basePow + 14, ARCHRIVAL_MIN_POWER, ARCHRIVAL_MIN_POWER, ARCHRIVAL_MAX_POWER);
    const nextTitle = `Archrival Bloodline Heir · Gen ${roman}`;
    const settled = suppressBounty
      ? { avengedCrewNames: [] as string[], avengeBounty: 0 }
      : settleBloodDebtOnEnemyKill(player, { bossId: opts.bossId, rivalId: opts.rivalId, killedName }, safeNow);
    const avengeLine = settled.avengedCrewNames.length > 0 ? ` You avenged ${settled.avengedCrewNames.join(", ")} — now I inherit the blood debt.` : "";
    const nextTaunt = `You killed ${killedName} at 0 HP.${avengeLine} Now their bloodline answers to me at ${nextPower} PWR.`;
    state.elites[opts.bossId] = {
      generation: nextCount,
      name: persona.name,
      title: nextTitle,
      power: nextPower,
      gender: persona.gender,
      look: persona.look,
      taunt: nextTaunt,
      predecessorName: killedName,
      killedAt: safeNow,
      killedNames: [...(Array.isArray(prev?.killedNames) ? prev.killedNames : []), killedName].slice(-20),
      playerKills: safeFiniteInt(prev?.playerKills, 0, 0, 999),
      bloodDebtCrewIds: suppressBounty && Array.isArray(prev?.bloodDebtCrewIds) ? [...prev.bloodDebtCrewIds] : [],
      bloodDebtCrewNames: suppressBounty && Array.isArray(prev?.bloodDebtCrewNames) ? [...prev.bloodDebtCrewNames] : [],
      lastKillAt: prev?.lastKillAt,
    };
    if (Array.isArray(player.log)) {
      const avengeMsg = settled.avengedCrewNames.length > 0 ? ` Avenged ${settled.avengedCrewNames.join(", ")} (+GH₵${settled.avengeBounty.toLocaleString()} Blood Debt).` : "";
      player.log.unshift({t: safeNow, msg: `ARCHRIVAL SUCCESSION (0 HP KILL): ${killedName} is dead! ${persona.name} (Gen ${roman} · ${nextPower} PWR) stepped up on the Elite Bounty Board.${avengeMsg}`, kind: "info",});
      if (player.log.length > 120) player.log = player.log.slice(0, 120);
    }
    return {
      kind: "elite_bounty",
      bossId: opts.bossId,
      syndicateName: opts.syndicateName || "Elite Archrival Syndicate",
      killedName,
      successorName: persona.name,
      successorRank: nextTitle,
      successorPower: nextPower,
      generation: displayGen,
      look: persona.look,
      gender: persona.gender,
      taunt: nextTaunt,
      avengedCrewNames: settled.avengedCrewNames,
      avengeBounty: settled.avengeBounty,
    };
  }
  const rivalId = opts.rivalId || (opts.generalId ? String(opts.generalId).split("_")[0] : undefined) || resolveRivalIdFromContext(player, String(opts.enemyName || ""));
  if (!rivalId) return null;
  const rival = RIVALS.find((r) => r.id === rivalId);
  const syndicateName = String(opts.syndicateName || rival?.name || rivalId);
  const existing = ensureRivalEntry(state, rivalId);
  const isSpecificGeneral = Boolean(opts.generalId) && !String(opts.generalId).endsWith("_boss");
  if (isSpecificGeneral && opts.generalId) {
    const prevGen = existing.generalGenerations[opts.generalId];
    if (prevGen && Math.abs(safeNow - Number(prevGen.killedAt || 0)) < 2) {return null;}
    const nextCount = safeFiniteInt(prevGen?.generation, 0, 0, 999) + 1;
    const displayGen = nextCount + 1;
    const roman = romanGeneration(displayGen);
    const killedName = String(opts.enemyName || prevGen?.name || "Rival General");
    const persona = generateSuccessorPersona(`rival_gen:${rivalId}:${opts.generalId}:gen:${nextCount}`, opts.accentColor);
    const baseRank = String(opts.enemyRank || "Syndicate General").replace(/\s+[IVX]+$/i, "");
    const nextRank = `${baseRank} ${roman}`;
    const nextPower = safeFiniteInt(Number(opts.enemyPower || RIVAL_GENERAL_MIN_POWER) + 4, RIVAL_GENERAL_MIN_POWER + 4, RIVAL_GENERAL_MIN_POWER, RIVAL_GENERAL_MAX_MAX);
    const settled = suppressBounty
      ? { avengedCrewNames: [] as string[], avengeBounty: 0 }
      : settleBloodDebtOnEnemyKill(player, { rivalId, killedName }, safeNow);
    existing.generalGenerations[opts.generalId] = {generation: nextCount, name: persona.shortName, gender: persona.gender, predecessorName: killedName, killedAt: safeNow, look: persona.look,};
    if (existing.generalBoosts && existing.generalBoosts[opts.generalId]) {delete existing.generalBoosts[opts.generalId];}
    state.rivals[rivalId] = existing;
    if (!suppressBounty) {
      if (!player.grudges || typeof player.grudges !== "object") player.grudges = {};
      player.grudges[rivalId] = safeFiniteInt(Number(player.grudges[rivalId] || 0) + 10, 10, 0, 100);
    }
    if (Array.isArray(player.log)) {
      const avengeMsg = settled.avengedCrewNames.length > 0 ? ` Avenged ${settled.avengedCrewNames.join(", ")} (+GH₵${settled.avengeBounty.toLocaleString()} Blood Debt).` : "";
      player.log.unshift({t: safeNow, msg: `ARCHRIVAL SUCCESSION (0 HP KILL): ${killedName} of ${syndicateName} is dead! ${persona.shortName} (${nextRank}) has been promoted.${avengeMsg}`, kind: "info",});
      if (player.log.length > 120) player.log = player.log.slice(0, 120);
    }
    return {
      kind: "rival_general",
      rivalId,
      generalId: opts.generalId,
      syndicateName,
      killedName,
      successorName: persona.shortName,
      successorRank: nextRank,
      successorPower: nextPower,
      generation: displayGen,
      look: persona.look,
      gender: persona.gender,
      taunt: `${killedName} fell at 0 HP. ${persona.shortName} now commands the unit.`,
      avengedCrewNames: settled.avengedCrewNames,
      avengeBounty: settled.avengeBounty,
    };
  }
  if (existing.lastPromotedAt && Math.abs(safeNow - Number(existing.lastPromotedAt)) < 2) {return null;}
  const nextBossCount = existing.bossGeneration + 1;
  const displayGen = nextBossCount + 1;
  const roman = romanGeneration(displayGen);
  const killedName = String(existing.currentBossName || rival?.boss || opts.enemyName || "Syndicate Boss");
  const persona = generateSuccessorPersona(`rival_boss:${rivalId}:gen:${nextBossCount}`, opts.accentColor);
  const nextTitle = `Archrival Successor · Gen ${roman}`;
  const nextPower = safeFiniteInt(Number(opts.enemyPower || RIVAL_GENERAL_MAX_MIN) + 6, RIVAL_GENERAL_MAX_MIN + 6, RIVAL_GENERAL_MIN_POWER, RIVAL_GENERAL_MAX_MAX);
  const settled = suppressBounty
    ? { avengedCrewNames: [] as string[], avengeBounty: 0 }
    : settleBloodDebtOnEnemyKill(player, { rivalId, killedName }, safeNow);
  existing.bossGeneration = nextBossCount;
  existing.currentBossName = persona.name;
  existing.currentBossTitle = nextTitle;
  existing.currentBossGender = persona.gender;
  existing.currentBossLook = persona.look;
  existing.predecessorName = killedName;
  existing.killedBosses = [...existing.killedBosses, killedName].slice(-20);
  existing.lastPromotedAt = safeNow;
  if (existing.generalBoosts && existing.generalBoosts[`${rivalId}_boss`]) {delete existing.generalBoosts[`${rivalId}_boss`];}
  state.rivals[rivalId] = existing;
  if (!suppressBounty) {
    if (!player.grudges || typeof player.grudges !== "object") player.grudges = {};
    player.grudges[rivalId] = safeFiniteInt(Number(player.grudges[rivalId] || 0) + 18, 18, 0, 100);
  }
  if (Array.isArray(player.log)) {
    const avengeMsg = settled.avengedCrewNames.length > 0 ? ` Avenged ${settled.avengedCrewNames.join(", ")} (+GH₵${settled.avengeBounty.toLocaleString()} Blood Debt).` : "";
    player.log.unshift({t: safeNow, msg: `ARCHRIVAL SUCCESSION (0 HP KILL): ${killedName} of ${syndicateName} is dead! ${persona.name} (Gen ${roman}) has taken command and sworn vengeance.${avengeMsg}`, kind: "info",});
    if (player.log.length > 120) player.log = player.log.slice(0, 120);
  }
  return {
    kind: "rival_boss",
    rivalId,
    syndicateName,
    killedName,
    successorName: persona.name,
    successorRank: nextTitle,
    successorPower: nextPower,
    generation: displayGen,
    look: persona.look,
    gender: persona.gender,
    taunt:
      settled.avengedCrewNames.length > 0
        ? `${killedName} is dead and ${settled.avengedCrewNames.join(", ")} avenged. ${persona.name} now leads ${syndicateName}.`
        : `${killedName} is dead at 0 HP. ${persona.name} now leads ${syndicateName}.`,
    avengedCrewNames: settled.avengedCrewNames,
    avengeBounty: settled.avengeBounty,
  };
}
interface RivalRosterSlotSnapshot {
  id: string;
  key: string;
  baseRankNumber: number;
  slotIdx: number;
  currentRankNumber: number;
  rankLabel: string;
  power: number;
  name: string;
}
function buildRivalRosterSnapshot(
  _player: any,
  rivalId: string,
  entry: RivalSuccessionEntry
): RivalRosterSlotSnapshot[] {
  const rival = RIVALS.find((r) => r.id === rivalId);
  const boosts = entry.generalBoosts || {};
  const counts = getRivalTierRosterCounts(rivalId);
  const raw: RivalRosterSlotSnapshot[] = [];
  for (const band of RIVAL_TIER_BANDS) {
    const tierCount = Math.max(1, counts[band.rankNumber - 1] || 1);
    for (let slotIdx = 0; slotIdx < tierCount; slotIdx += 1) {
      const id = getRivalTierMemberId(rivalId, band.rankNumber, slotIdx);
      const boost = boosts[id];
      const combatPowerBonus = Math.max(0, Math.round(Number(boost?.powerBonus || 0)));
      const genCount = band.isBoss ? Math.max(0, Number(entry.bossGeneration || 0)) : Math.max(0, Number(entry.generalGenerations?.[id]?.generation || 0));
      const successionBonus = genCount > 0 ? Math.min(28, genCount * 7) : 0;
      const basePow = computeRivalTierMemberPower(rivalId, band.rankNumber, slotIdx, tierCount);
      const power = Math.max(RIVAL_GENERAL_MIN_POWER, Math.min(RIVAL_GENERAL_MAX_MAX, basePow + successionBonus + combatPowerBonus));
      const name = band.isBoss ? entry.currentBossName || rival?.boss || band.rank : entry.generalGenerations?.[id]?.name || (tierCount > 1 ? `${band.rank} ${slotIdx + 1}` : band.rank);
      raw.push({ id, key: band.key, baseRankNumber: band.rankNumber, slotIdx, currentRankNumber: band.rankNumber, rankLabel: band.rank, power, name });
    }
  }
  raw.sort((a, b) => {
    if (b.power !== a.power) return b.power - a.power;
    if (b.baseRankNumber !== a.baseRankNumber) return b.baseRankNumber - a.baseRankNumber;
    return a.slotIdx - b.slotIdx;
  });
  return raw.map((item) => {
    const tierBand = getRivalTierFromPower(item.power);
    return { ...item, currentRankNumber: tierBand.rankNumber, rankLabel: tierBand.rank };
  });
}
export function rollEnemyLossPowerSurge(
  player: any,
  opts: {
    kind:
      | "hit_rival" | "confront_raid" | "claim_elite_bounty" | "defend_turf_threat" | "resolve_heist_ambush";
    rivalId?: string;
    bossId?: string;
    generalId?: string;
    enemyName?: string;
    enemyPower?: number;
    syndicateName?: string;
    rngRoll?: number;
    gainRoll?: number;
  },
  now: number
): EnemyPowerSurge | null {
  if (!player || typeof player !== "object") return null;
  const roll = opts.rngRoll !== undefined && Number.isFinite(opts.rngRoll) ? opts.rngRoll : Math.random();
  if (roll >= ENEMY_LOSS_SURGE_CHANCE) return null;
  const gRoll = opts.gainRoll !== undefined && Number.isFinite(opts.gainRoll) ? opts.gainRoll : Math.random();
  const clampedGRoll = Math.max(0, Math.min(0.999999, gRoll));
  const powerGain = ENEMY_LOSS_SURGE_MIN_GAIN + Math.floor(clampedGRoll * (ENEMY_LOSS_SURGE_MAX_GAIN - ENEMY_LOSS_SURGE_MIN_GAIN + 1));
  const state = ensureSuccessionState(player);
  const safeNow = Number.isFinite(now) ? now : Math.floor(Date.now() / 1000);
  if (opts.kind === "claim_elite_bounty" && opts.bossId) {
    const prev = state.elites[opts.bossId];
    const prevBonus = Math.max(0, Math.round(Number(prev?.powerBonus || 0)));
    const storedBase = prev && Number.isFinite(Number(prev.power)) ? Number(prev.power) : undefined;
    const rawFallback = opts.enemyPower !== undefined ? Math.max(ARCHRIVAL_MIN_POWER, Number(opts.enemyPower) - prevBonus) : undefined;
    const basePow = safeFiniteInt(storedBase ?? rawFallback, 360, ARCHRIVAL_MIN_POWER, ARCHRIVAL_EVOLVED_MAX_POWER);
    const previousPower = Math.min(ARCHRIVAL_EVOLVED_MAX_POWER, basePow + prevBonus);
    const nextBonus = prevBonus + powerGain;
    const newPower = Math.min(ARCHRIVAL_EVOLVED_MAX_POWER, basePow + nextBonus);
    const prevTier = getEliteTierFromPower(1, previousPower);
    const newTier = getEliteTierFromPower(1, newPower);
    const rankPromoted = newTier.tier > prevTier.tier;
    const enemyName = String(opts.enemyName || prev?.name || "Elite Archrival");
    const syndicateName = String(opts.syndicateName || "Elite Archrival Syndicate");
    state.elites[opts.bossId] = {
      generation: safeFiniteInt(prev?.generation, 0, 0, 999),
      name: prev?.name || enemyName,
      title: prev?.title || "Elite Archrival",
      power: safeFiniteInt(prev?.power ?? basePow, 360, ARCHRIVAL_MIN_POWER, ARCHRIVAL_EVOLVED_MAX_POWER),
      gender: prev?.gender || "male",
      look: prev?.look || {},
      taunt: prev?.taunt || `${enemyName} grew stronger after beating your crew!`,
      predecessorName: prev?.predecessorName || "",
      killedAt: prev?.killedAt || 0,
      killedNames: Array.isArray(prev?.killedNames) ? [...prev.killedNames] : [],
      playerKills: safeFiniteInt(prev?.playerKills, 0, 0, 999),
      bloodDebtCrewIds: Array.isArray(prev?.bloodDebtCrewIds) ? [...prev.bloodDebtCrewIds] : [],
      bloodDebtCrewNames: Array.isArray(prev?.bloodDebtCrewNames) ? [...prev.bloodDebtCrewNames] : [],
      lastKillAt: prev?.lastKillAt,
      powerBonus: nextBonus,
      surgeCount: safeFiniteInt(prev?.surgeCount, 0, 0, 999) + 1,
      lastBoostedAt: safeNow,
    };
    if (Array.isArray(player.log)) {
      player.log.unshift({
        t: safeNow,
        msg: rankPromoted
          ? `ENEMY POWER SURGE & RANK UP: ${enemyName} gained +${powerGain} PWR (${previousPower} → ${newPower}) after defeating you and rose to ${newTier.label}!`
          : `ENEMY POWER SURGE: ${enemyName} gained +${powerGain} PWR (${previousPower} → ${newPower}) after defeating you!`,
        kind: "bad",
      });
      if (player.log.length > 120) player.log = player.log.slice(0, 120);
    }
    return {
      kind: "elite_bounty",
      bossId: opts.bossId,
      enemyName,
      syndicateName,
      powerGain,
      previousPower,
      newPower,
      previousRankNumber: prevTier.tier,
      newRankNumber: newTier.tier,
      previousRankLabel: prevTier.label,
      newRankLabel: newTier.label,
      rankPromoted,
    };
  }
  const rivalId = opts.rivalId || (opts.generalId ? String(opts.generalId).split("_")[0] : undefined) || resolveRivalIdFromContext(player, String(opts.enemyName || ""));
  if (!rivalId) return null;
  const rival = RIVALS.find((r) => r.id === rivalId);
  const syndicateName = String(opts.syndicateName || rival?.name || rivalId);
  const entry = ensureRivalEntry(state, rivalId);
  if (!entry.generalBoosts || typeof entry.generalBoosts !== "object") {entry.generalBoosts = {};}
  const beforeRoster = buildRivalRosterSnapshot(player, rivalId, entry);
  const matchedBefore = (opts.generalId ? beforeRoster.find((s) => s.id === opts.generalId) : undefined) || beforeRoster[0];
  if (!matchedBefore) return null;
  const targetId = matchedBefore.id;
  const prevBoost = entry.generalBoosts[targetId];
  const nextBonus = Math.min(RIVAL_GENERAL_EVOLVED_CAP, Math.max(0, Math.round(Number(prevBoost?.powerBonus || 0))) + powerGain);
  entry.generalBoosts[targetId] = {powerBonus: nextBonus, surgeCount: safeFiniteInt(prevBoost?.surgeCount, 0, 0, 999) + 1, lastGain: powerGain, lastBoostedAt: safeNow, promotedFromRank: prevBoost?.promotedFromRank,};
  const afterRoster = buildRivalRosterSnapshot(player, rivalId, entry);
  const matchedAfter = afterRoster.find((s) => s.id === targetId);
  if (!matchedAfter) return null;
  const rankPromoted = matchedAfter.currentRankNumber > matchedBefore.currentRankNumber;
  let overtookName: string | undefined;
  if (rankPromoted) {
    entry.generalBoosts[targetId].promotedFromRank = prevBoost?.promotedFromRank ?? matchedBefore.currentRankNumber;
    const displaced = beforeRoster.find((s) => s.currentRankNumber === matchedAfter.currentRankNumber && s.id !== targetId);
    if (displaced) overtookName = displaced.name;
  }
  state.rivals[rivalId] = entry;
  const enemyName = String(opts.enemyName || matchedBefore.name || "Rival General");
  if (Array.isArray(player.log)) {
    player.log.unshift({
      t: safeNow,
      msg: rankPromoted
        ? `RIVAL SURGE & RANK PROMOTION: ${enemyName} (${syndicateName}) gained +${powerGain} PWR (${matchedBefore.power} → ${matchedAfter.power}) after defeating you and climbed from #${matchedBefore.currentRankNumber} ${matchedBefore.rankLabel} to #${matchedAfter.currentRankNumber} ${matchedAfter.rankLabel}!`
        : `RIVAL POWER SURGE: ${enemyName} (${syndicateName}) gained +${powerGain} PWR (${matchedBefore.power} → ${matchedAfter.power}) after defeating you!`,
      kind: "bad",
    });
    if (player.log.length > 120) player.log = player.log.slice(0, 120);
  }
  return {
    kind: "rival_general",
    rivalId,
    generalId: targetId,
    enemyName,
    syndicateName,
    powerGain,
    previousPower: matchedBefore.power,
    newPower: matchedAfter.power,
    previousRankNumber: matchedBefore.currentRankNumber,
    newRankNumber: matchedAfter.currentRankNumber,
    previousRankLabel: matchedBefore.rankLabel,
    newRankLabel: matchedAfter.rankLabel,
    rankPromoted,
    overtookName,
  };
}
