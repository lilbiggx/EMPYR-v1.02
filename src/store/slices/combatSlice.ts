export type CrewCombatStatus = 'READY' | 'LOCKUP' | 'CLINIC';
export type WeaponVfxProfile = 'BLUNT_KNOCKBACK' | 'BALLISTIC_SUPPRESS' | 'HEAVY_PIERCE' | 'TACTICAL_STUN';
export interface CrewRecoveryState {
  status: CrewCombatStatus;
  releaseTimestamp: number | null;
  bailOrClinicCostCleanCedi: number;
  reason?: string;
  unskippable?: boolean;
  cellId?: string | null;
  hpRecovery?: boolean;
  tier?: number;
  arrestHours?: number;
}
export interface CombatOverrideState {
  stimCooldownMs: number;
  focusTargetId: string | null;
  retreatAvailable: boolean;
  stimActiveUntilMs?: number;
  retreated?: boolean;
  lastOverrideMsg?: string | null;
}
export interface TierBracketConfig {
  epochTier: number;
  minEnemyPowerRatio: number;
  maxEnemyPowerRatio: number;
  turfWarOptIn: boolean;
}
export interface PreFightModalPayload {
  open: boolean;
  kind: 'hit_rival' | 'confront_raid' | 'turf_war' | 'pvp_raid' | 'gauntlet' | 'elite_bounty' | 'heist_ambush' | 'defend_turf_threat';
  rivalId?: string;
  isBossOfWeek?: boolean;
  title: string;
  enemyName: string;
  enemyBoss?: string;
  enemyPower: number;
  enemyTraits?: string[];
  enemyLook?: Record<string, any>;
  enemyGender?: 'male' | 'female';
  enemyGear?: Record<string, any>;
  enemyStats?: { muscle: number; brains: number; wheels: number; stealth: number };
  enemyGeneralId?: string;
  enemyGeneralRank?: string;
  districtName?: string;
  rewardPreview?: string;
  riskPreview?: string;
  actionType: string;
  actionPayload: Record<string, any>;
  onConfirmCallback?: (res: any) => void;
}
export interface ArenaOutcomePayload {
  won: boolean;
  isDraw: boolean;
  isDojo?: boolean;
  playerHp: number;
  cpuHp: number;
  isPlayerLoser: boolean;
  playerDied?: boolean;
  cpuKilled?: boolean;
  roundsPlayed: number;
  fighterId?: string;
  fighterName?: string;
  rivalId?: string;
  bountyBossId?: string;
  enemyName?: string;
  enemyBoss?: string;
  enemyPower?: number;
  enemyGeneralId?: string;
  enemyGeneralRank?: string;
  syndicateName?: string;
  accentColor?: string;
  enemyGear?: Record<string, any>;
  enemyStats?: { muscle: number; brains: number; wheels: number; stealth: number };
  injurySeverity?: {label: string; badgeClass: string; recovery: string; sev: number; permadeath?: boolean;};
}
export interface TacticalArenaModalPayload {
  open: boolean;
  kind: 'hit_rival' | 'confront_raid' | 'elite_bounty' | 'heist_ambush' | 'defend_turf_threat' | 'dojo_spar' | 'story_fight';
  rivalId?: string;
  chapterId?: string;
  chapterNumber?: number;
  title: string;
  enemyName: string;
  enemyBoss?: string;
  enemyPower: number;
  enemyTraits?: string[];
  enemyLook?: Record<string, any>;
  enemyGender?: 'male' | 'female';
  enemyGear?: Record<string, any>;
  enemyStats?: { muscle: number; brains: number; wheels: number; stealth: number };
  enemyGeneralId?: string;
  enemyGeneralRank?: string;
  bountyBossId?: string;
  cosmeticWeaponId?: string;
  cosmeticWeaponName?: string;
  weekKey?: string;
  heistId?: string;
  eventUid?: string;
  choiceId?: string;
  preselectedCrewId?: string;
  opponentCrewId?: string;
  rewardPreview?: string;
  isBossOfWeek?: boolean;
  actionType: 'hit_rival' | 'confront_raid' | 'claim_elite_bounty' | 'resolve_heist_ambush' | 'defend_turf_threat' | 'dojo_spar' | 'story_fight_reward';
  actionPayload: Record<string, any>;
  onConfirmCallback?: (res: any) => void;
}
export function clampEnemyPowerToBracket(
  playerPower: number,
  rawEnemyPower: number,
  minRatio = 0.85,
  maxRatio = 1.15
): number {
  const safePlayerPow = Math.max(15, Math.round(Number(playerPower) || 25));
  const floor = Math.max(10, Math.floor(safePlayerPow * minRatio));
  const ceil = Math.max(floor + 4, Math.ceil(safePlayerPow * maxRatio));
  const raw = Math.round(Number(rawEnemyPower) || safePlayerPow);
  return Math.max(floor, Math.min(ceil, raw));
}
export function resolveWeaponVfxProfile(itemIdOrName?: string | null): WeaponVfxProfile {
  const key = String(itemIdOrName || '').toLowerCase();
  if (!key) return 'BLUNT_KNOCKBACK';
  if (
    key.includes('sniper') || key.includes('pierc') || key.includes('rpg') || key.includes('heavy') || key.includes('shotgun') || key.includes('gold_ak') || key.includes('bullion') || key.includes('cannon') ||
    key.includes('c4') ||
    key.includes('breach')
  ) {return 'HEAVY_PIERCE';}
  if (
    key.includes('smg') || key.includes('rifle') || key.includes('ak') || key.includes('pistol') || key.includes('uzi') || key.includes('glock') || key.includes('mac') || key.includes('carbine') || key.includes('gun') ||
    key.includes('draco')
  ) {return 'BALLISTIC_SUPPRESS';}
  if (key.includes('stun') || key.includes('taser') || key.includes('smoke') || key.includes('flash') || key.includes('drone') || key.includes('scanner') || key.includes('emp')) {return 'TACTICAL_STUN';}
  return 'BLUNT_KNOCKBACK';
}
export function hasBallisticArmorEquipped(loadoutIds: string[]): boolean {
  return loadoutIds.some((id) => {
    const k = String(id || '').toLowerCase();
    return (k.includes('vest') || k.includes('armor') || k.includes('riot') || k.includes('kevlar') || k.includes('plate') || k.includes('jacket') || k.includes('shield') || k.includes('helmet'));
  });
}
export const VFX_PROFILE_META: Record< WeaponVfxProfile, {label: string; shortTag: string; color: string; badgeBg: string; desc: string;} > = {
  BLUNT_KNOCKBACK: {label: 'Heavy Blunt / Cutlass', shortTag: 'KNOCKBACK', color: '#fbbf24', badgeBg: 'border-amber-500/50 bg-amber-950/60 text-amber-300', desc: 'Wide melee lunge + 40ms hit-stop + knockback impulse',},
  BALLISTIC_SUPPRESS: {
    label: 'SMG / Assault Burst',
    shortTag: 'SUPPRESS',
    color: '#f97316',
    badgeBg: 'border-orange-500/50 bg-orange-950/60 text-orange-300',
    desc: 'Rapid muzzle flash bursts + tracer lines + suppression slow',
  },
  HEAVY_PIERCE: {label: 'Armor-Piercing Heavy', shortTag: 'AP SHATTER', color: '#ef4444', badgeBg: 'border-rose-500/50 bg-rose-950/60 text-rose-300', desc: 'High-contrast AP tracer streak + armor-shatter spark burst',},
  TACTICAL_STUN: {label: 'Tactical Stun / Disruptor', shortTag: 'DISRUPT', color: '#38bdf8', badgeBg: 'border-sky-500/50 bg-sky-950/60 text-sky-300', desc: 'Arc flash shockwave + target accuracy disruption',},
};
