import { calcPower, xpNeeded } from "../../engine/gameEngine";
export function safeBigInt(val: any): bigint {
  try {
    if (typeof val === "bigint") return val;
    if (typeof val === "number") return BigInt(Math.max(0, Math.floor(val)));
    if (typeof val === "string" && val.trim() !== "") {const cleaned = val.split(".")[0].replace(/[^0-9-]/g, ""); return cleaned ? BigInt(cleaned) : 0n;}
  } catch {}
  return 0n;
}
export function fmtShortCedi(val: bigint | number): string {
  const n = typeof val === "bigint" ? Number(val) : Number(val || 0);
  if (n >= 1_000_000_000) return `₵${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `₵${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `₵${(n / 1_000).toFixed(1)}K`;
  return `₵${Math.floor(n).toLocaleString()}`;
}
export function clampPct(cur: number, target: number): number {if (target <= 0) return 100; return Math.max(0, Math.min(100, Math.round((cur / target) * 100)));}
export function clampBigPct(cur: bigint, target: bigint): number {
  if (target <= 0n) return 100;
  if (cur >= target) return 100;
  return Math.max(0, Math.min(100, Number((cur * 100n) / target)));
}
export function sumValues(obj: Record<string, any> | undefined | null): number {if (!obj || typeof obj !== "object") return 0; return Object.values(obj).reduce((acc: number, v: any) => acc + (Number(v) || 0), 0);}
export function getVaultLevel(player: any): number {
  const safeLvl = Number(player?.upgrades?.vault || 0);
  const facLvl = Number(player?.facilities?.vault || 0);
  const legacyLvl = Number(player?.vault || 0);
  const buildingVault = Array.isArray(player?.facility_builds) && player.facility_builds.some((b: any) => b && b.fid === "vault") ? 1 : 0;
  return Math.max(safeLvl + facLvl, legacyLvl, buildingVault);
}
export function getCombatPower(player: any): number {
  if (!player || typeof player !== "object") return 0;
  let livePow = 0;
  try {livePow = Number(calcPower(player) || 0);} catch {}
  return Math.max(Number(player?.power || 0), Math.round(livePow));
}
export function getBossLevel(player: any): number {
  let lvl = Math.max(1, Number(player?.level || 1));
  let remXp = Math.max(0, Number(player?.xp || 0));
  let guard = 0;
  try {
    while (guard < 100 && remXp >= xpNeeded(lvl)) {
      remXp -= xpNeeded(lvl);
      lvl += 1;
      guard += 1;
    }
  } catch {}
  return lvl;
}
export function getOwnedHustleCount(player: any): number {
  const fromPlots = (player?.player_plots || []).filter((pl: any) => pl && pl.isUnlocked && (pl.hustleID || pl.building)).length;
  const fromUnlockedPlots = (player?.player_plots || []).filter((pl: any) => pl && pl.isUnlocked).length;
  const fromLegacy = Object.values(player?.hustles || {}).filter((v: any) => Boolean(v) && (typeof v === "object" || (Number(v) || 0) > 0)).length;
  return Math.max(fromPlots, fromUnlockedPlots, fromLegacy, player?.first_business_claimed ? 1 : 0);
}
export function getOwnedFrontCount(player: any): number {
  const fromMap = Object.values(player?.fronts || {}).filter((v: any) => Boolean(v) && (typeof v === "object" || (Number(v) || 0) > 0)).length;
  const fromUnifiedPlots = (player?.player_plots || []).filter((pl: any) => pl && pl.isUnlocked && pl.frontID).length;
  const fromLegacyPlots = (player?.player_front_plots || []).filter((pl: any) => pl && (pl.frontID || pl.building)).length;
  return Math.max(fromMap, fromUnifiedPlots, fromLegacyPlots);
}
export function getTotalBusinesses(player: any): number {return getOwnedHustleCount(player) + getOwnedFrontCount(player);}
export function getLifetimeWealth(player: any): bigint {
  const life = safeBigInt(player?.lifetime);
  const hand = safeBigInt(player?.dirty) + safeBigInt(player?.clean);
  return life > hand ? life : hand;
}
export function getCleanCash(player: any): bigint {return safeBigInt(player?.clean);}
export function getDirtyCash(player: any): bigint {return safeBigInt(player?.dirty);}
export function getTotalStashUnits(player: any): number {
  return (sumValues(player?.farm?.stash) + sumValues(player?.methlab?.stash) + sumValues(player?.methLab?.stash) + sumValues(player?.mining?.stash) + sumValues(player?.workshop?.stash));
}
export function getCraftedOrGearCount(player: any): number {
  const gearCount = (player?.gear || []).length;
  const benchActive = (player?.workshop?.benches || []).filter((b: any) => Boolean(b?.weaponId || b?.productId)).length;
  const stashCount = sumValues(player?.workshop?.stash);
  const upCount = sumValues(player?.workshop?.up);
  return gearCount + benchActive + stashCount + upCount;
}
export function getEquippedGearCount(player: any): number {
  const bossLoadoutObj = { ...(player?.loadout || {}), ...(player?.boss_loadout || {}) };
  const bossEq = Object.values(bossLoadoutObj).filter(Boolean).length;
  const crewEq = (player?.crew || []).reduce((acc: number, c: any) => {return acc + Object.values(c?.loadout || {}).filter(Boolean).length;}, 0);
  return bossEq + crewEq;
}
export function getActiveBuffCount(player: any): number {
  const list = Array.isArray(player?.active_consumable_buffs) ? player.active_consumable_buffs.length : Array.isArray(player?.activeBuffs) ? player.activeBuffs.length : 0;
  const shield = (Number(player?.shield_until) || 0) > 0 ? 1 : 0;
  const plasma = (Number(player?.medical_boost_until) || 0) > 0 ? 1 : 0;
  const drugBuffs = player?.drug_buffs ? Object.keys(player.drug_buffs).length : 0;
  return list + shield + plasma + drugBuffs;
}
export function getUsedItemAndBuffCount(player: any): number {
  const invOwned = sumValues(player?.inv);
  const delivOwned = sumValues(player?.deliverables_inv);
  const active = getActiveBuffCount(player);
  const logUses = getLogMatches(player, /activated|consumed|plasma|burner|timeskip|feast|energy|shield|lawyer|express/i);
  return invOwned + delivOwned + active + logUses;
}
export function getBossSkillPointsSpent(player: any): number {
  const perks = sumValues(player?.boss_perks);
  const training = sumValues(player?.boss_training);
  const statsAboveBase = Math.max(0, sumValues(player?.boss_stats) - 26);
  const upgs = Object.entries(player?.upgrades || {}).reduce((acc: number, [k, v]: [string, any]) => k === "vault" ? acc : acc + (Number(v) || 0), 0);
  const fac = sumValues(player?.facilities);
  return perks + training + statsAboveBase + upgs + fac;
}
export function getHeatVal(player: any): number {return Math.max(0, Math.round(Number(player?.heat || 0)));}
export type RawStoryChapter = Record<string, any>;
export function getLogMatches(player: any, pattern: RegExp | string[]): number {
  if (!Array.isArray(player?.log)) return 0;
  const rx = pattern instanceof RegExp ? pattern : new RegExp(pattern.join("|"), "i");
  return player.log.filter((entry: any) => rx.test(String(entry?.msg || entry?.txt || ""))).length;
}
export function getRivalOpsCount(player: any): number {
  const cdCount = Object.values(player?.rival_cd || {}).filter((v: any) => Number(v) > 0).length;
  const hitsUsedCount: number = (Object.values(player?.rival_hits_used || {}) as any[]).reduce<number>((acc, v) => acc + Math.max(0, Number(v || 0)), 0);
  const raidLogs = Array.isArray(player?.raid_log) ? player.raid_log.length : 0;
  const rivalEvents = Array.isArray(player?.rival_event_log) ? player.rival_event_log.length : 0;
  const truces = Object.values(player?.rival_truces || {}).filter((v: any) => Number(v) > 0).length;
  const pacts = Object.values(player?.rival_pacts || {}).filter((v: any) => Number(v) > 0).length;
  const contracts = Object.keys(player?.assassin_contracts || {}).length;
  const hits = Object.keys(player?.assassin_hits || {}).length;
  const launderUsed = Object.keys(player?.rival_launder_day?.used || {}).length;
  const bribing = Object.values(player?.rival_relations || {}).filter((v: any) => Number(v) !== 50).length;
  const logHits = getLogMatches(player, /rival|corner|raid|truce|pact|assassin|salifu|laundered.*rival|retaliat|turf/i);
  return cdCount + hitsUsedCount + raidLogs + rivalEvents + truces + pacts + contracts + hits + launderUsed + bribing + logHits;
}
export function getMedicalUsesCount(player: any): number {
  const boostActive = (Number(player?.medical_boost_until) || 0) > 0 ? 1 : 0;
  const traumaWard = Number(player?.upgrades?.trauma_ward || player?.facilities?.infirmary || 0);
  const logHeal = getLogMatches(player, /clinic|discharge|plasma|healed|medical|stitch|trauma/i);
  return boostActive + traumaWard + logHeal;
}
export function getBlackmailOpsCount(player: any): number {
  const bm = player?.blackmail;
  const mapOps =
    bm && typeof bm === "object" && !Array.isArray(bm)
      ? Object.entries(bm).reduce((acc: number, [k, v]: [string, any]) => {if (k === "targets" || k === "total_extorted" || k === "completed" || k === "intel") return acc; return acc + (typeof v === "number" ? v : 0);}, 0)
      : 0;
  const active = Array.isArray(bm?.targets) ? bm.targets.length : 0;
  const extorted = Number(bm?.total_extorted || bm?.completed || 0) > 0 ? 1 : 0;
  const intel = Number(bm?.intel || 0) > 0 ? 1 : 0;
  const logBm = getLogMatches(player, /blackmail|extort|dossier|compromis|wiretap|squeeze/i);
  return mapOps + active + extorted + intel + logBm;
}
export function getConfidanteCount(player: any): number {
  const gf = player?.girlfriends || player?.girlfriend || {};
  const companions = gf?.companions && typeof gf.companions === "object" ? gf.companions : gf;
  const activeId = gf?.active_id ? 1 : 0;
  const dated = Object.values(companions || {}).filter(
    (g: any) => g && typeof g === "object" && (Number(g.affection || g.lvl || g.hearts || g.impress_score || 0) > 0 || g.status === "dating" || g.status === "courting" || g.unlocked || g.active)
  ).length;
  const logGf = getLogMatches(player, /confidante|girlfriend|courted|date|affection|gift/i);
  return activeId + dated + logGf;
}
export function getAreaDonDefeatsCount(player: any): number {
  const ad = player?.area_don;
  const defeatedList = Array.isArray(ad?.defeated) ? ad.defeated.length : 0;
  const levelCleared = Number(ad?.tier || ad?.rank || ad?.defeated_count || 0);
  const currentHpHit = ad && Number(ad.hp) < Number(ad.max_hp || 0) ? 1 : 0;
  const logAd = getLogMatches(player, /area don|toppled|kingpin|tribute|conquered/i);
  return defeatedList + levelCleared + currentHpHit + logAd;
}
export function getBigManCount(player: any): number {
  const perks = Array.isArray(player?.big_man_perks) ? player.big_man_perks.length : 0;
  const mapCount = sumValues(player?.big_man);
  const logBm = getLogMatches(player, /big man|minister|commissioner|judiciary|customs|retainer/i);
  return perks + mapCount + logBm;
}
export function getBettingCount(player: any): number {
  const totalBets = Number(player?.betting?.stats?.total_bets || 0);
  const histCount = Array.isArray(player?.betting?.history) ? player.betting.history.length : 0;
  const wins = Number(player?.late?.bests?.bet_wins || player?.stats?.bets || 0);
  const logBet = getLogMatches(player, /bet|wager|jackpot|kingpin table|arena|odds|roulette/i);
  return totalBets + histCount + wins + logBet;
}
export function getLuxuryCount(player: any): number {
  const luxOwned = Array.isArray(player?.luxury_owned) ? player.luxury_owned.length : sumValues(player?.luxury);
  const cosmetics = Array.isArray(player?.cosmetics) ? player.cosmetics.length : 0;
  const rewardCosmetics = Array.isArray(player?.reward_cosmetics) ? player.reward_cosmetics.length : 0;
  return luxOwned + cosmetics + rewardCosmetics;
}
export function getCommodityActivityCount(player: any): number {
  const holdings = sumValues(player?.commodities_held) + sumValues(player?.commodities?.holdings || player?.commodities?.inv);
  const shipments = Array.isArray(player?.smuggler_shipments) ? player.smuggler_shipments.length : 0;
  const logTrades = getLogMatches(player, /crypto|bitcoin|ethereum|solana|monero|contraband|commodity|smuggl|cocoa|bullion|barrel/i);
  return holdings + shipments + logTrades;
}
export function getUnlockedAchievementCount(player: any): number {
  const achs = Array.isArray(player?.achievements) ? player.achievements.length : Object.values(player?.achievements || {}).filter(Boolean).length;
  const claimed = Array.isArray(player?.claimed_achievements) ? player.claimed_achievements.length : 0;
  const ledgerDone = Array.isArray(player?.ledger_done) ? player.ledger_done.length : 0;
  const storySpecial = Array.isArray(player?.story_special_achievements) ? player.story_special_achievements.length : 0;
  return Math.max(achs, claimed, ledgerDone) + storySpecial;
}
export function getPassClaimedCount(player: any): number {
  const passXp = Number(player?.pass?.xp || 0);
  const claimed = Array.isArray(player?.pass?.claimed) ? player.pass.claimed.length : 0;
  const freeClaimed = Array.isArray(player?.pass?.free) ? player.pass.free.length : 0;
  const premClaimed = Array.isArray(player?.pass?.prem) ? player.pass.prem.length : 0;
  return claimed + freeClaimed + premClaimed + (passXp >= 30 ? 1 : 0);
}
export function getDailyClaimedCount(player: any): number {
  const streak = Math.max(Number(player?.daily?.streak || 0), Number(player?.streak?.count || 0));
  const lastDay = player?.daily?.last_claim_day || player?.daily?.login_claimed ? 1 : 0;
  const contracts = (player?.daily?.contracts || []).filter((c: any) => c?.claimed || (Number(c?.progress) || 0) > 0).length;
  return streak + lastDay + contracts;
}
