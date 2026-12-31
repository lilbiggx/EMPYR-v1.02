import { useEffect, useMemo, useState } from "react";
import { toast } from "../../lib/toastGate";
import {CheckCircle2, Clock, Crown, Flame, Lock, MapPin, ShieldAlert, Skull, Sparkles, Swords, Trophy, UserCheck, Users,} from "lucide-react";
import { useGamePick } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { cedi, dur } from "../../lib/fmt";
import { Btn, Card } from "./ui";
import { Portrait } from "./v9";
import {
  ELITE_BOUNTY_UPDATED_EVENT,
  getCurrentWeekKey,
  getEliteContractPlotNumber,
  getEliteContractZoneMap,
  getEliteWeaponDef,
  getWeeklyEliteBosses,
  getWeeklyResetRemainingSec,
  isEliteContractTurfUnlocked,
  loadWeeklyBountyClaims,
  markWeeklyBountyDefeated,
} from "../../data/eliteBountyData";
import { GHANA_STREET_NAMES } from "../../data/gameData";
import { getActiveEliteBountyBoss } from "../../lib/archrivalSuccession";
import { buildEnemyProfile } from "../../lib/enemyLoadout";
import EnemyCrewStrip from "./EnemyCrewStrip";
function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {hash = (hash << 5) - hash + str.charCodeAt(i); hash |= 0;}
  return hash;
}
function getProceduralEliteDetails(bossId, weekKey) {
  const h = Math.abs(hashCode(bossId + weekKey));
  const scenarios = [
    "With family at upscale Osu terrace dinner",
    "With girlfriend at private rooftop cocktail party",
    "Exclusive private party with inner circle associates",
    "Secret syndicate summit behind closed doors",
    "VIP birthday celebration at luxury Cantonments mansion",
  ];
  const turfs = [
    "Osu Strip", "Cantonments", "Makola Market", "Tema Harbour", "Airport Residential",
    "East Legon", "Jamestown", "Labone", "Labadi Beach", "Circle Overhead", "Koforidua Plaza", "Kumasi Adum", "Zongo Lanes", "Dockside"
  ];
  const contacts = ["Kwame 'Wire' (Street Informant)", "Esi (Nightclub Hostess & Spotter)", "Kofi 'Sniper' (Backstreet Scout)", "Ama (Syndicate Courier)", "Nii 'Ghost' (Underworld Broker)",];
  const backstreets = [
    "Dark alley behind Osu Night Market",
    "Abandoned warehouse dock 4, Tema Port",
    "Backstreet gambling den off Makola Market",
    "Private underground cellar behind Cantonments villa",
    "Secret courtyard near Jamestown lighthouse",
  ];
  return {socialScenario: scenarios[h % scenarios.length], turfLocation: turfs[(h >> 3) % turfs.length], contactName: contacts[(h >> 6) % contacts.length], backstreet: backstreets[(h >> 9) % backstreets.length],};
}
export default function WeeklyEliteBountyBoard() {
  const { player: p, derived: d, openTacticalArena } = useGamePick("player", "derived", "openTacticalArena");
  const now = useNow();
  const weekKey = getCurrentWeekKey(now);
  const resetLeft = getWeeklyResetRemainingSec(now);
  const weeklyBosses = useMemo(
    () => getWeeklyEliteBosses(now).map((b) => getActiveEliteBountyBoss(p, b)),
    [weekKey, p?.archrival_succession, p?.fallen_crew] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const zoneMap = useMemo(() => getEliteContractZoneMap(weeklyBosses, weekKey), [weeklyBosses, weekKey]);
  const [claims, setClaims] = useState(() => loadWeeklyBountyClaims(p?.user_id, weekKey));
  useEffect(() => {
    setClaims(loadWeeklyBountyClaims(p?.user_id, weekKey));
    const onUpdated = () => setClaims(loadWeeklyBountyClaims(p?.user_id, weekKey));
    window.addEventListener(ELITE_BOUNTY_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(ELITE_BOUNTY_UPDATED_EVENT, onUpdated);
  }, [p?.user_id, weekKey]);
  const visibleBosses = useMemo(
    () => weeklyBosses.filter((b) => isEliteContractTurfUnlocked(p, zoneMap[b.id] || "zone_21")),
    [weeklyBosses, zoneMap, p]
  );
  const ownedGearIds = useMemo(() => {
    const s = new Set();
    (p?.gear || []).forEach((g) => {if (g?.id) s.add(g.id);});
    return s;
  }, [p?.gear]);
  const defeatedCount = visibleBosses.filter((b) => Boolean(claims[b.id])).length;
  const handleChallengeBoss = (boss) => {
    if (d?.is_arrested) {toast.error("You are currently locked up in police custody. Post bail before hunting elite contracts."); return;}
    const assignedZoneId = zoneMap[boss.id] || "zone_21";
    const assignedPlotNumber = getEliteContractPlotNumber(assignedZoneId);
    const assignedTurfName = GHANA_STREET_NAMES[assignedPlotNumber - 1] || `Plot #${assignedPlotNumber}`;
    if (!isEliteContractTurfUnlocked(p, assignedZoneId)) {toast.error(`Unlock Plot #${assignedPlotNumber} (${assignedTurfName}) on the map first to execute this Elite Contract.`); return;}
    const currentClaims = loadWeeklyBountyClaims(p?.user_id, weekKey);
    if (currentClaims[boss.id]) {toast.error(`Contract completed. ${boss.name} is off the map until tomorrow's daily rotation.`); return;}
    const weaponDef = getEliteWeaponDef(boss.weaponId);
    const bossProfile = buildEnemyProfile({
      id: boss.id,
      name: boss.name,
      title: `${boss.tierLabel} · ${boss.faction}`,
      category: "elite_bounty",
      power: boss.power,
      role: boss.title,
      traits: boss.traits,
      signatureWeaponId: boss.weaponId,
      isElite: true,
      existingLoadout: boss.loadout,
      existingStats: boss.stats,
      look: boss.look,
      gender: boss.gender,
    });
    const details = getProceduralEliteDetails(boss.id, weekKey);
    openTacticalArena({
      kind: "elite_bounty",
      rivalId: boss.id,
      bountyBossId: boss.id,
      weekKey,
      title: `Elite Hit: ${boss.name} (${details.turfLocation})`,
      enemyName: boss.name,
      enemyBoss: `${boss.tierLabel} · ${boss.faction}`,
      enemyPower: boss.power,
      enemyTraits: boss.traits,
      enemyLook: boss.look || bossProfile.look,
      enemyGender: boss.gender || bossProfile.gender,
      enemyGear: bossProfile.loadout,
      enemyStats: bossProfile.stats,
      cosmeticWeaponId: boss.weaponId,
      cosmeticWeaponName: weaponDef?.name || boss.cosmeticTag,
      rewardPreview: `${cedi(boss.dirtyReward)} Dirty Cash Bounty + ${weaponDef?.name || "Cosmetic Weapon"} + 20% Corpse Loot on Kill`,
      isBossOfWeek: true,
      actionType: "claim_elite_bounty",
      actionPayload: {bossId: boss.id, bossName: boss.name, tier: boss.tier || 1, weaponId: boss.weaponId, dirtyReward: boss.dirtyReward, cleanReward: 0, weekKey,},
      onConfirmCallback: (res) => {
        if (res?.permadeath) {toast.error(`KIA (Permadeath): ${res.permadeath.name} was killed in action!`);}
        if (res?.successor) {toast.warning(`Archrival Succession: ${res.successor.successorName} stepped up to replace ${boss.name}!`);}
        if (res?.corpseLoot) {toast.success(`Corpse Looted: ${res.corpseLoot.name} (${String(res.corpseLoot.slot || "").toUpperCase()})!`);}
        if (res?.won) {
          const updated = markWeeklyBountyDefeated(p?.user_id, boss.id, boss.weaponId, weekKey);
          setClaims(updated);
          toast.success(`Elite contract completed on ${boss.name}! Unlocked ${weaponDef?.name || "Cosmetic Weapon"}!`);
        } else if (res?.isDraw) {toast.info(`Standoff vs ${boss.name}. Regroup and strike again.`);} else if (Array.isArray(res?.arrested) && res.arrested.length > 0) {
          const names = res.arrested.map((a) => a.name).join(", ");
          toast.error(`Police arrested ${names} for ${res.arrestHours || 8}h after failed Tier ${res.tier || boss.tier || 1} Elite Contract!`);
        } else {toast.error(`Repelled by ${boss.name}. Police moved in on the scene.`);}
      },
    });
  };
  return (
    <div className="space-y-3" data-testid="weekly-elite-bounty-board">
      <Card accent="gold" className="comic-dark p-3.5 relative overflow-hidden bg-gradient-to-br from-[#191512] via-[#121620] to-[#0E1118] text-zinc-100" >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#F5A623]">
              <Crown className="h-3.5 w-3.5 shrink-0" />
              <span>Daily Elite Bounty Contracts · {visibleBosses.length} Unlocked</span>
            </div>
            <h3 className="font-display text-lg uppercase font-black text-white leading-tight">Syndicate Solo Hit Squads & Social Scenarios</h3>
            <p className="text-[11px] text-zinc-300 leading-snug max-w-xl">
              High-value archrival contracts spawn on unlocked turfs every day. Defeat a target to clear them from the map and claim the black market bounty and trophy gear — failure triggers immediate police taskforce response.
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#F5A623]/60 bg-[#F5A623]/15 px-2.5 py-1 font-mono text-[11px] font-bold text-[#F5A623] tabular-nums">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>Daily Reset {dur(resetLeft)}</span>
            </div>
            <div className="font-mono text-[11px] text-zinc-300 tabular-nums">
              Completed:{" "}
              <b className={visibleBosses.length > 0 && defeatedCount === visibleBosses.length ? "text-emerald-400" : "text-white"}> {defeatedCount}/{visibleBosses.length} </b>
            </div>
          </div>
        </div>
      </Card>
      <div className="grid grid-cols-1 gap-3">
        {visibleBosses.length === 0 && (
          <Card className="p-4 text-xs text-zinc-400 space-y-1" data-testid="elite-bounty-empty-unlocked">
            <div className="font-display text-sm font-black uppercase text-zinc-200">No Active Elite Contracts In Unlocked Turfs</div>
            <p>All of today&apos;s Elite Bounty targets spawned in turfs still covered by Fog of War. Unlock more Turf Plots on the map to reveal and hunt them.</p>
          </Card>
        )}
        {visibleBosses.map((boss) => {
          const weaponDef = getEliteWeaponDef(boss.weaponId);
          const isLockedThisWeek = Boolean(claims[boss.id]);
          const assignedZoneId = zoneMap[boss.id] || "zone_21";
          const assignedPlotNumber = getEliteContractPlotNumber(assignedZoneId);
          const assignedTurfName = GHANA_STREET_NAMES[assignedPlotNumber - 1] || `Plot #${assignedPlotNumber}`;
          const isTurfLocked = !isEliteContractTurfUnlocked(p, assignedZoneId);
          const ownsCosmetic = ownedGearIds.has(boss.weaponId);
          const details = getProceduralEliteDetails(boss.id, weekKey);
          return (
            <Card key={boss.id} accent={isLockedThisWeek ? "green" : boss.tier === 3 ? "red" : "gold"} className="p-3.5 space-y-3" data-testid={`elite-bounty-card-${boss.id}`} >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <Portrait look={boss.look} gender={boss.gender} size={58} className="!rounded-[8px] !border-2 !bg-[#141821]" style={{ borderColor: boss.accentColor }} title={boss.name} />
                    <span
                      className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-[3px] border border-[#16181D] px-1.5 py-0.2 font-mono text-[8.5px] font-black uppercase text-[#11141B] whitespace-nowrap"
                      style={{ backgroundColor: boss.accentColor }}
                    >
                      {boss.tierLabel}
                    </span>
                  </div>
                  <div className="min-w-0 pt-0.5 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-display text-base uppercase font-black text-zinc-100 leading-tight truncate">{boss.name}</span>
                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 border border-amber-500/50 px-1.5 py-0.2 font-mono text-[8.5px] font-bold uppercase text-amber-300">Solo Target</span>
                      {boss.bloodDebtCount > 0 && (
                        <span
                          className="inline-flex items-center gap-1 rounded-[3px] border border-rose-500/60 bg-rose-950/75 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-rose-300"
                          title={`Killed: ${(boss.bloodDebtNames || []).join(", ")}`}
                          data-testid={`elite-blood-debt-${boss.id}`}
                        >
                          <Skull className="h-3 w-3" />
                          <span>{boss.bloodDebtCount} KIA · Blood Debt</span>
                        </span>
                      )}
                      {isLockedThisWeek && (
                        <span className="inline-flex items-center gap-1 rounded-[3px] border border-emerald-500/60 bg-emerald-950/60 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Contract Completed</span>
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-zinc-400">{boss.title} · <span className="text-zinc-300">{boss.faction}</span></div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[10.5px] font-mono text-zinc-300 bg-black/20 p-2 rounded border border-white/5">
                      <div className="flex items-center gap-1.5 text-amber-300 truncate"><Users className="h-3 w-3 shrink-0" /><span className="truncate">Scene: {details.socialScenario}</span></div>
                      <div className="flex items-center gap-1.5 text-cyan-300 truncate"><MapPin className="h-3 w-3 shrink-0" /><span className="truncate">Turf: Plot #{assignedPlotNumber} · {assignedTurfName}</span></div>
                      <div className="flex items-center gap-1.5 text-purple-300 truncate"><UserCheck className="h-3 w-3 shrink-0" /><span className="truncate">Contact: {details.contactName}</span></div>
                      <div className="flex items-center gap-1.5 text-emerald-300 truncate"><ShieldAlert className="h-3 w-3 shrink-0" /><span className="truncate">Backstreet: {details.backstreet}</span></div>
                    </div>
                    <p className="text-[11px] italic text-zinc-400 leading-snug">&ldquo;{boss.taunt}&rdquo;</p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="inline-flex items-center gap-1 rounded-[4px] border-2 border-[#16181D] bg-[#FDECEA] dark:bg-rose-950/70 px-2 py-1 font-mono text-xs font-black text-[#B91C1C] dark:text-rose-300 tabular-nums">
                    <Flame className="h-3.5 w-3.5 shrink-0" />
                    <span>{boss.power} PWR</span>
                  </div>
                  <div className="mt-1 font-mono text-[9.5px] uppercase text-zinc-500">Tier {boss.tier} Solo Hit</div>
                </div>
              </div>
              <div className="comic-dark rounded-[6px] border-2 border-[#16181D] bg-[#141822] p-2.5 text-zinc-100 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] border-2 border-[#16181D] shadow-inner"
                      style={{ backgroundColor: `${boss.accentColor}28`, borderColor: boss.accentColor }}
                    >
                      <Sparkles className="h-4 w-4" style={{ color: boss.accentColor }} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[9.5px] font-black uppercase tracking-wider text-[#F5A623]">Unique Cosmetic Trophy Weapon</span>
                        {ownsCosmetic && (<span className="rounded bg-emerald-500/20 border border-emerald-500/50 px-1.5 py-0.2 font-mono text-[8.5px] font-bold uppercase text-emerald-300"> In Armory </span>)}
                      </div>
                      <div className="font-display text-sm font-black uppercase text-white truncate"> {weaponDef?.name || boss.cosmeticTag} </div>
                      <div className="font-mono text-[10px] text-zinc-400 flex items-center gap-2 flex-wrap">
                        <span className="uppercase">{weaponDef?.slot || "primary"}</span>
                        <span>·</span>
                        <span className="text-[#F5A623] font-bold">+{weaponDef?.power || 40} POW</span>
                        <span>·</span>
                        <span>{boss.cosmeticTag}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <EnemyCrewStrip
                  profile={buildEnemyProfile({
                    id: boss.id,
                    name: boss.name,
                    title: boss.title,
                    category: "elite_bounty",
                    power: boss.power,
                    role: boss.title,
                    traits: boss.traits,
                    signatureWeaponId: boss.weaponId,
                    isElite: true,
                    existingLoadout: boss.loadout,
                    existingStats: boss.stats,
                    look: boss.look,
                    gender: boss.gender,
                  })}
                  className="mt-1"
                />
                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2 text-[11px] font-mono">
                  <span className="flex items-center gap-1 text-zinc-400"><Trophy className="h-3.5 w-3.5 text-[#F5A623]" /><span>Black Market Bounty Payout</span></span>
                  <span className="font-bold tabular-nums text-[#F5A623]">{cedi(boss.dirtyReward)} Dirty <span className="text-zinc-500 text-[9.5px] font-normal">(20% Corpse Loot on Kill)</span></span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-[10.5px] font-mono text-zinc-400 flex items-center gap-1.5">
                  {isTurfLocked ? (<Lock className="h-3.5 w-3.5 text-zinc-400 shrink-0" />) : (<ShieldAlert className="h-3.5 w-3.5 text-rose-400 shrink-0" />)}
                  <span>
                    {isLockedThisWeek
                      ? "Contract completed · Target neutralized or in hiding"
                      : isTurfLocked ? `Locked · Unlock Plot #${assignedPlotNumber} (${assignedTurfName}) to execute` : "High-Risk Contract · Armed Archrival Target"}
                  </span>
                </div>
                <Btn
                  variant={!isLockedThisWeek && !isTurfLocked ? "red" : "ghost"}
                  disabled={d?.is_arrested || isLockedThisWeek || isTurfLocked}
                  onClick={() => handleChallengeBoss(boss)}
                  className="min-h-[40px] px-3.5 py-2 text-xs font-black uppercase shrink-0"
                  data-testid={`challenge-elite-boss-${boss.id}`}
                >
                  {isTurfLocked ? (<Lock className="h-3.5 w-3.5" />) : (<Swords className="h-3.5 w-3.5" />)}
                  <span>{isLockedThisWeek ? "Contract Completed" : isTurfLocked ? `Plot #${assignedPlotNumber} Locked` : "Hunt Contract"}</span>
                </Btn>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
