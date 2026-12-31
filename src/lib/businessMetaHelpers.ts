export interface CrewRatingWeights {
  brains?: number;
  wheels?: number;
  muscle?: number;
  stealth?: number;
  lvlBonus?: number;
}
export interface TierLadderEntry {
  minRating: number;
  [key: string]: any;
}
export function computeCrewBusinessRating(
  crewMember: any,
  weights: CrewRatingWeights = {}
): number {
  const stats = crewMember?.stats || crewMember?.base_stats || {};
  const statSum =
    (Number(stats.brains) || 0) * (weights.brains ?? 1) + (Number(stats.wheels) || 0) * (weights.wheels ?? 1) + (Number(stats.muscle) || 0) * (weights.muscle ?? 1) + (Number(stats.stealth) || 0) * (weights.stealth ?? 1);
  const lvl = Math.max(1, Number(crewMember?.lvl || 1));
  const lvlBonus = weights.lvlBonus ?? 3;
  return Math.max(1, Math.round(statSum + (lvl - 1) * lvlBonus));
}
export function getTierForRating<T extends TierLadderEntry>(
  ladder: readonly T[],
  rating: number | string | null | undefined
): T {
  const r = Math.max(0, Number(rating || 0));
  for (let i = ladder.length - 1; i >= 0; i--) {if (r >= ladder[i].minRating) {return ladder[i];}}
  return ladder[0];
}
export function getPlayerBusinessMetaId(player: any): string | null {if (player?.user_id) return `${player.user_id}_${player.created || 0}`; return player?.id || null;}
export function getBusinessStorageKey(
  prefix: string,
  playerId?: string | null,
  siteKey?: string | null
): string {const base = `${prefix}_${playerId || "default"}`; return siteKey ? `${base}__${siteKey}` : base;}
