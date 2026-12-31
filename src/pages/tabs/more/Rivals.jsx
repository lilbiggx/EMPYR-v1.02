import { useState, useEffect, useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { toast } from "../../../lib/toastGate";
import { ShieldAlert, Users, Swords, AlertTriangle, Handshake, Siren, Shield, Crosshair, Target, Skull, Coins, Clock, RefreshCw, Building2, Crown, TrendingUp, ArrowLeftRight, Flame, Lock } from "lucide-react";
import { useGame } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { cedi, dur, big } from "../../../lib/fmt";
import { Btn, Card, Bar, SectionTitle, Chip, Sheet } from "../../../components/game/ui";
import { Portrait } from "../../../components/game/v9";
import { getRivalLeaderPersona } from "../../../lib/npcPersonas";
import { fetchOfflinePvpTargets, executeOfflinePvpRaid, clearProfileCache } from "../../../lib/multiplayer";
import { subscribeServerEvents } from "../../../lib/server";
import { calcPower, calcDefence, vaultCap, getRivalStrikeStatus } from "../../../engine/gameEngine";
import { getRivalFogLockInfo } from "../../../engine/fogLock";
import RivalBaseView from "../../../components/compound/RivalBaseView";
import { getRivalBossUnlockProgress, getRivalTierBucketLabel, getSyncedRivalGenerals, pickNextRivalTarget, resolveRaidGeneral } from "../../../components/compound/rivalBaseData";
import PoliceStationView from "../../../components/compound/PoliceStationView";
import { POLICE_OFFICERS_13 } from "../../../components/compound/policeStationData";
import WeeklyEliteBountyBoard from "../../../components/game/WeeklyEliteBountyBoard";
import {ELITE_BOUNTY_UPDATED_EVENT, getCurrentWeekKey, getWeeklyEliteBosses, loadWeeklyBountyClaims,} from "../../../data/eliteBountyData";
import TerritoryDefensePanel from "../../../components/game/TerritoryDefensePanel";
import { getArchrivalBloodDebt } from "../../../lib/archrivalSuccession";
import SyndicateHubPanel from "../../../components/game/SyndicateHubPanel";
import EnemyCrewStrip from "../../../components/game/EnemyCrewStrip";
import { buildEnemyProfile, buildOfflineTargetEnemyProfile, buildRaidEnemyProfile } from "../../../lib/enemyLoadout";
const mood = (g) => (g >= 70 ? "Blood feud (Allies mobilizing)" : g >= 50 ? "Solidarity war pact" : g >= 30 ? "Holding a grudge" : g >= 15 ? "Watching you" : "Calm");
function TruceSheet({ r, onClose }) {
  const { player: p, act } = useGame(useShallow((s) => ({ player: s.player, act: s.act })));
  const g = p.grudges?.[r.id] || 0;
  const costDirty = Math.floor(2500 + g * 80);
  const costClean = Math.floor(5500 + g * 140);
  const sendTruce = (kind) => {act("truce_rival", { rival: r.id, kind }, {onResult: () => {toast.success(`Peace envoy tribute delivered to ${r.boss}! Tensions lowered.`); onClose();},});};
  return (
    <Sheet open onClose={onClose} testid="truce-sheet">
      <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-gold">Underworld Diplomacy</div>
      <h3 className="font-display text-2xl uppercase text-zinc-100">Peace Envoy with {r.name}</h3>
      <div className="mt-1 text-xs text-zinc-400 tabular-nums">Grudge: <b className="text-blood">{g}/100</b> ({mood(g)})</div>
      <div className="mt-4 space-y-2.5">
        <div className="rounded-[4px] border border-zinc-700 p-3 bg-zinc-900">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-display text-sm uppercase text-zinc-100 font-bold">Peace Envoy · 12h Street Truce</div>
              <div className="text-[11px] text-zinc-400 tabular-nums">-25 Grudge · 12h Non-Aggression Pact · Pay <b className="text-gold font-mono">{cedi(costDirty)} dirty</b></div>
            </div>
            <Btn disabled={big(p.dirty) < big(costDirty)} onClick={() => sendTruce("gift")} data-testid="truce-gift-btn" > Send <span className="text-gold font-mono font-bold tabular-nums">{cedi(costDirty)}</span> </Btn>
          </div>
        </div>
        <div className="rounded-[4px] border border-gold/40 p-3 bg-gold/8">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-display text-sm uppercase text-gold font-bold">Alliance Treaty · 24h Peace & Ally Pact</div>
              <div className="text-[11px] text-zinc-400 tabular-nums">-50 Grudge, 24h Truce, 12h Ally Truce & frees seized turf · <b className="text-kgreen font-mono">{cedi(costClean)} clean</b></div>
            </div>
            <Btn variant="green" disabled={big(p.clean) < big(costClean)} onClick={() => sendTruce("treaty")} data-testid="truce-treaty-btn" >
              Sign (<span className="font-mono font-black tabular-nums">{cedi(costClean)}</span> clean)
            </Btn>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
function RivalLaunderSheet({ r, onClose }) {
  const { player: p, derived: d, act } = useGame(useShallow((s) => ({ player: s.player, derived: s.derived, act: s.act })));
  const launderInfo = d.rival_launder?.[r.id] || {
    cap: 5000,
    relationship: 50,
    relationship_label: "Neutral",
    grudge: p.grudges?.[r.id] || 0,
    commission_rate: 0.45,
    clean_rate: 0.55,
    used_today: false,
    can_launder_today: true,
  };
  const isActiveToday = Boolean(launderInfo.is_active_today);
  const isUsedToday = Boolean(launderInfo.used_today);
  const maxWash = (!isActiveToday || isUsedToday) ? 0 : Math.min(Number(p.dirty || 0), launderInfo.cap);
  const [washAmt, setWashAmt] = useState(maxWash > 0 ? Math.min(maxWash, 3000) : 0);
  useEffect(() => {
    setWashAmt((prev) => {
      if (maxWash <= 0) return 0;
      if (prev <= 0 || prev > maxWash) return Math.min(maxWash, 3000);
      return prev;
    });
  }, [r.id, maxWash]);
  const cleanReturn = Math.round(washAmt * (1 - launderInfo.commission_rate));
  const feeCut = washAmt - cleanReturn;
  const handleLaunder = () => {
    if (!isActiveToday) {toast.error(`${r.name} is offline today. Only 3 randomly picked rival syndicates can launder per day.`); return;}
    if (isUsedToday) {toast.error(`${r.name} has already laundered dirty cash for you today. Each syndicate can only launder once per day.`); return;}
    if (washAmt <= 0) return;
    act("rival_launder", { rival: r.id, amount: washAmt }, {onResult: () => {toast.success(`${r.name} laundered ${cedi(washAmt)} dirty cash into ${cedi(cleanReturn)} clean cedis! (Daily drop complete)`); onClose();},});
  };
  return (
    <Sheet open onClose={onClose} testid="rival-launder-sheet">
      <div className="flex items-center gap-2">
        <Coins className="h-4 w-4 text-emerald-400" />
        <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-400">Laundering</span>
      </div>
      <h3 className="font-display text-2xl uppercase text-zinc-100 flex items-center justify-between"><span>{r.name}</span><span className="text-xs font-mono text-zinc-400 font-normal">{r.boss}</span></h3>
      {!isActiveToday ? (
        <div className="mt-2 rounded border border-red-900/60 bg-red-950/30 p-2.5 text-xs text-red-200">
          <div className="flex items-center gap-1.5 font-bold"><AlertTriangle className="h-4 w-4 text-red-400" /><span>Offline</span></div>
        </div>
      ) : isUsedToday ? (
        <div className="mt-2 rounded border border-amber-900/60 bg-amber-950/30 p-2.5 text-xs text-amber-200">
          <div className="flex items-center gap-1.5 font-bold"><Clock className="h-4 w-4 text-amber-400" /><span>1/1 Used</span></div>
        </div>
      ) : (
        <div className="mt-2 rounded border border-emerald-900/60 bg-emerald-950/20 p-2.5 text-xs text-emerald-200 tabular-nums">
          <div className="flex items-center justify-between font-mono font-bold">
            <span className="inline-flex items-center gap-1"><Handshake className="h-3.5 w-3.5" />{launderInfo.relationship}/100</span>
            <span className="inline-flex items-center gap-1 text-rose-300"><AlertTriangle className="h-3.5 w-3.5" />{launderInfo.grudge}/100</span>
          </div>
        </div>
      )}
      <div className="mt-3 space-y-2 border border-zinc-800 p-3 bg-surface tabular-nums">
        <div className="flex justify-between text-xs text-zinc-300"><span>Cap</span><b className="font-mono text-gold">{cedi(launderInfo.cap)}</b></div>
        <div className="flex justify-between text-xs text-zinc-300 border-t border-zinc-800 pt-1.5">
          <span>Quota</span>
          <b className={`font-mono ${!isActiveToday ? "text-zinc-500" : isUsedToday ? "text-amber-400" : "text-emerald-400"}`}>
            {!isActiveToday ? "Offline" : isUsedToday ? "1/1" : "0/1"}
          </b>
        </div>
      </div>
      {!isUsedToday && (
        <>
          <div className="mt-4 space-y-2">
            <label className="text-xs text-zinc-300 block font-bold uppercase tracking-wider tabular-nums">Dirty ({cedi(maxWash)})</label>
            <div className="flex gap-2">
              {[
                { pct: 0.25, label: "¼" },
                { pct: 0.5, label: "½" },
                { pct: 0.75, label: "¾" },
                { pct: 1, label: "MAX" },
              ].map(({ pct, label }) => {
                const val = Math.floor(maxWash * pct);
                return (
                  <button key={pct} onClick={() => setWashAmt(val)} className="flex-1 py-1 rounded border border-zinc-700 bg-zinc-900 text-[11px] font-mono font-bold hover:border-gold hover:text-gold transition-all" >
                    {label}
                  </button>
                );
              })}
            </div>
            <input
              type="range"
              min="0"
              max={maxWash}
              step="100"
              disabled={maxWash <= 0}
              value={Math.min(washAmt, maxWash)}
              onChange={(e) => setWashAmt(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            />
            <div className="text-right text-xs font-mono text-gold font-bold tabular-nums">{cedi(washAmt)}</div>
          </div>
          <div className="mt-3 p-3 rounded border border-zinc-800 bg-zinc-950/80 space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between text-zinc-300"><span>Dirty</span><span className="font-mono text-gold font-bold">{cedi(washAmt)}</span></div>
            <div className="flex justify-between text-zinc-400 text-[11px]">
              <span>Cut</span>
              <span className="font-mono text-red-400">−{cedi(feeCut)}</span>
            </div>
            <div className="flex justify-between border-t border-zinc-800 pt-1.5 text-sm font-bold">
              <span className="text-zinc-200">Clean</span>
              <span className="font-mono text-kgreen font-bold">+{cedi(cleanReturn)}</span>
            </div>
          </div>
        </>
      )}
      <div className="mt-4">
        <Btn
          variant={isUsedToday ? "ghost" : "green"}
          className="w-full py-2.5 font-bold uppercase tracking-wider tabular-nums"
          disabled={isUsedToday || washAmt <= 0 || washAmt > maxWash}
          onClick={handleLaunder}
          data-testid="confirm-rival-launder-btn"
        >
          {isUsedToday ? "1/1 Used" : washAmt <= 0 ? "Select Amount" : `Wash ${cedi(washAmt)}`}
        </Btn>
      </div>
    </Sheet>
  );
}
export default function Rivals({ focusSyndicateId = null, focusSyndicateMeta = null } = {}) {
  const isFocusedSyndicate = Boolean(focusSyndicateId);
  const {player: p, derived: d, config, act, authUser, saveCloudNow, lastCloudSyncAt, openMore, openPreFightLoadout, openTacticalArena,} = useGame(
    useShallow((s) => ({
      player: s.player,
      derived: s.derived,
      config: s.config,
      act: s.act,
      authUser: s.authUser,
      saveCloudNow: s.saveCloudNow,
      lastCloudSyncAt: s.lastCloudSyncAt,
      openMore: s.openMore,
      openPreFightLoadout: s.openPreFightLoadout,
      openTacticalArena: s.openTacticalArena,
    }))
  );
  const now = useNow(2000);
  const [rivalTab, setRivalTab] = useState(isFocusedSyndicate ? "cartels" : "pvp");
  const [offlineTargets, setOfflineTargets] = useState([]);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [raidingTargetId, setRaidingTargetId] = useState(null);
  const [truceRival, setTruceRival] = useState(null);
  const [launderRival, setLaunderRival] = useState(null);
  const [, setEliteClaimsVersion] = useState(0);
  useEffect(() => {
    const onEliteUpdated = () => setEliteClaimsVersion((v) => v + 1);
    window.addEventListener(ELITE_BOUNTY_UPDATED_EVENT, onEliteUpdated);
    return () => window.removeEventListener(ELITE_BOUNTY_UPDATED_EVENT, onEliteUpdated);
  }, []);
  const [baseRivalId, setBaseRivalId] = useState(null);
  const [baseFocusGeneralId, setBaseFocusGeneralId] = useState(null);
  const [showPolice3D, setShowPolice3D] = useState(false);
  const turfWarOptIn = Boolean(p?.turf_war_opt_in);
  const pvpCdLeft = Math.max(0, Math.ceil((p.pvp_cd || 0) - now));
  const myHudPower = calcPower(p);
  const myHudDefence = calcDefence(p);
  const myVaultCap = vaultCap(p);
  const loadOfflineTargets = useCallback(async (forceRefresh = false) => {
    setLoadingTargets(true);
    try {const targets = await fetchOfflinePvpTargets(authUser?.uid || "guest", {forceRefresh, attackPower: myHudPower,}); setOfflineTargets(targets);} catch (e) {console.warn("Failed to fetch offline targets:", e);} finally {setLoadingTargets(false);}
  }, [authUser?.uid, myHudPower]);
  useEffect(() => {
    if (isFocusedSyndicate) return;
    loadOfflineTargets(false);
    let lastRefreshAt = 0;
    const unsub = subscribeServerEvents(["profile"], () => {
      const t = Date.now();
      if (t - lastRefreshAt < 60_000) return;
      lastRefreshAt = t;
      clearProfileCache();
      loadOfflineTargets(false);
    });
    return () => unsub();
  }, [loadOfflineTargets, isFocusedSyndicate]);
  useEffect(() => {if (authUser && !lastCloudSyncAt) {saveCloudNow?.().catch(() => {});}}, [authUser, lastCloudSyncAt, saveCloudNow]);
  const handleOfflineRaid = async (target) => {
    if (d.is_arrested) {toast.error("You are currently under arrest and cannot conduct compound raids"); return;}
    if (pvpCdLeft > 0) {toast.error(`Offline player raid cooldown active (${dur(pvpCdLeft)} remaining)`); return;}
    setRaidingTargetId(target.uid);
    try {
      const res = await executeOfflinePvpRaid(p.name || "Obuasi Boss", myHudPower, target, () => saveCloudNow?.());
      const actRes = act("pvp_raid_loot", { loot: res.loot, target_name: target.name, won: res.won });
      if (!actRes?.ok && actRes?.error) {toast.error(actRes.error);} else if (res.won) {toast.success(res.message);} else {toast.error(res.message);}
      saveCloudNow?.().catch(() => {});
      loadOfflineTargets(true);
    } catch (err) {toast.error(err?.message || "Raid attempt failed");} finally {setRaidingTargetId(null);}
  };
  const activeRaidRival = p.raid ? config.rivals.find((r) => r.id === p.raid.rival) : null;
  const raidTimeLeft = p.raid ? Math.max(0, p.raid.resolve_at - now) : 0;
  const contact = config.assassin_contact;
  const activeHitsCount = Object.keys(p.assassin_hits || {}).filter((k) => (p.assassin_hits[k]?.until || 0) > now).length;
  const visibleRivals = isFocusedSyndicate ? config.rivals.filter((r) => r.id === focusSyndicateId) : config.rivals;
  return (
    <div className="space-y-2.5">
      {!isFocusedSyndicate && (
        <>
          <div className="flex items-center justify-between gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-1.5 text-[11px] font-mono tabular-nums">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 text-gold font-bold" title="Attack Power">
                <Swords className="h-3.5 w-3.5 text-gold" /> {myHudPower}
              </span>
              <span className="inline-flex items-center gap-1 text-sky-400 font-bold" title="Defense">
                <Shield className="h-3.5 w-3.5 text-sky-400" /> {myHudDefence}
              </span>
              <span className="inline-flex items-center gap-1 text-gold font-bold" title="Protected Vault">
                <Coins className="h-3.5 w-3.5 text-gold" /> {cedi(myVaultCap)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => openMore("mercs")}
              className="btn-press inline-flex items-center gap-1 rounded-[5px] border border-kgreen/40 bg-kgreen/10 px-2 py-1 text-[10px] font-bold uppercase text-kgreen hover:bg-kgreen/20"
              data-testid="rivals-open-mercs-btn"
              title="Mercenary Market"
            >
              <Handshake className="h-3 w-3" />
              <span>Mercs</span>
            </button>
          </div>
          <div className="grid grid-cols-4 gap-0.5 rounded-[7px] border border-zinc-800 bg-zinc-950/80 p-0.5">
            {(() => {
              const pvpCount = offlineTargets.filter((t) => !t.isShielded).length;
              const wkKey = getCurrentWeekKey(now);
              const wkBosses = getWeeklyEliteBosses(now);
              const wkClaims = loadWeeklyBountyClaims(p?.user_id, wkKey);
              const remainingBounties = wkBosses.filter((b) => !wkClaims[b.id]).length;
              const tabs = [
                { id: "pvp", label: "PvP", Icon: Swords, count: pvpCount > 0 ? pvpCount : null, testid: "rivals-tab-pvp" },
                { id: "clans", label: "Clans", Icon: ArrowLeftRight, count: null, testid: "rivals-tab-clans" },
                { id: "cartels", label: "Rivals", Icon: Users, count: config.rivals.length, testid: "rivals-tab-cartels" },
                { id: "bounties", label: "Bounties", Icon: Crown, count: remainingBounties > 0 ? remainingBounties : null, testid: "rivals-tab-bounties" },
              ];
              return tabs.map(({ id, label, Icon, count, testid }) => {
                const active = rivalTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRivalTab(id)}
                    title={label}
                    aria-label={label}
                    data-testid={testid}
                    className={`btn-press flex items-center justify-center gap-1 rounded-[5px] py-1.5 text-[10.5px] font-bold uppercase transition-colors tabular-nums ${
                      active ? "bg-gold text-[#0E1117]" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline truncate">{label}</span>
                    {count !== null && (
                      <span className={`font-mono text-[9.5px] font-bold ${active ? "text-[#0E1117]/80" : id === "pvp" || id === "bounties" ? "text-blood" : "text-zinc-500"}`}>{count}</span>
                    )}
                  </button>
                );
              });
            })()}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="flex items-center justify-between gap-1.5 rounded-[6px] border border-zinc-800 bg-surface px-2 py-1.5 text-[11px]" data-testid="assassin-dossier-banner">
              <div className="flex items-center gap-1.5 min-w-0">
                <Skull className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                <span className="font-bold uppercase text-zinc-200 truncate">Hits</span>
                {activeHitsCount > 0 && <span className="font-mono text-[10px] font-bold text-purple-300">{activeHitsCount}</span>}
              </div>
              <button
                type="button"
                onClick={() => openMore("robbery")}
                data-testid="rivals-open-assassins-school-btn"
                title={contact?.name || "Assassins School"}
                className="btn-press inline-flex h-6 items-center gap-1 rounded-[4px] border border-gold/40 bg-gold/10 px-1.5 text-[9.5px] font-black uppercase text-gold"
              >
                <Crosshair className="h-3 w-3" />
              </button>
            </div>
            <div className="flex items-center justify-between gap-1.5 rounded-[6px] border border-zinc-800 bg-surface px-2 py-1.5 text-[11px]" data-testid="turf-war-opt-in-banner">
              <div className="flex items-center gap-1.5 min-w-0">
                <Shield className={`h-3.5 w-3.5 shrink-0 ${turfWarOptIn ? "text-gold" : "text-sky-400"}`} />
                <span className="font-bold uppercase text-zinc-200 truncate">Turf War</span>
              </div>
              <button
                type="button"
                data-testid="toggle-turf-war-opt-in"
                onClick={() => act("set_turf_war_opt_in", { enabled: !turfWarOptIn })}
                className={`btn-press h-6 rounded-[4px] border px-1.5 text-[9.5px] font-black uppercase ${
                  turfWarOptIn ? "border-gold/60 bg-gold text-[#0E1117]" : "border-zinc-700 bg-zinc-900 text-zinc-300"
                }`}
              >
                {turfWarOptIn ? "ON" : "Safe"}
              </button>
            </div>
          </div>
          <TerritoryDefensePanel onOpenTruce={(r) => setTruceRival(r)} compact />
        </>
      )}
      {p.raid && (!isFocusedSyndicate || p.raid.rival === focusSyndicateId) && (() => {
        const raidGen = resolveRaidGeneral(p, p.raid);
        const raidTierBucket = p.raid.tierBucket || "low";
        const raidTierLabel = getRivalTierBucketLabel(raidTierBucket);
        const raidLeader = getRivalLeaderPersona(p.raid.rival);
        return (
        <Card accent="red" className="p-3 border-blood bg-blood/10 space-y-2" data-testid="active-raid-alert">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Siren className="h-4 w-4 text-blood shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-display text-xs uppercase text-white font-bold truncate"> {activeRaidRival?.name || "Rival Raiders"} </span>
                  <span className="rounded border border-rose-500/45 bg-rose-950/60 px-1 py-0.5 font-mono text-[9px] font-bold uppercase text-rose-200">
                    {p.raid.badgeCode || `T${p.raid.rankNumber || 1}`} · {raidTierLabel}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-zinc-300 truncate">
                  {raidGen?.name || p.raid.generalRank || "Raider"} · <b className="text-gold">{dur(raidTimeLeft)}</b> · <Swords className="h-3 w-3 inline text-red-400" /> ~{p.raid.attack} vs <Shield className="h-3 w-3 inline text-sky-400" /> {d.defence}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Btn
                variant="ghost"
                className="py-1 px-2 text-[10px] font-bold border-amber-500/50 text-amber-300"
                data-testid="prefight-confront-raid-btn"
                onClick={() =>
                  openPreFightLoadout({
                    kind: "confront_raid",
                    rivalId: p.raid.rival,
                    title: `Defend Compound vs ${activeRaidRival?.name || "Raiders"}`,
                    enemyName: raidGen?.name || activeRaidRival?.name || "Rival Raiders",
                    enemyBoss: raidGen ? `${raidGen.rank} · ${activeRaidRival?.name || "Raiders"}` : p.raid.generalRank || "Raid Commander",
                    enemyPower: p.raid.attack,
                    enemyLook: raidGen?.look || raidLeader?.look,
                    enemyGender: raidGen?.gender || raidLeader?.gender,
                    enemyGear: raidGen?.loadout,
                    enemyStats: raidGen?.crewStats,
                    enemyGeneralId: raidGen?.id || p.raid.generalId,
                    enemyGeneralRank: raidGen?.rank || p.raid.generalRank,
                    enemyTraits: [`${raidTierLabel} Raid Squad`, "Compound Breach"],
                    rewardPreview: `${cedi(Math.floor(p.raid.attack * 25 + p.level * 60))}`,
                    actionType: "confront_raid",
                    actionPayload: {},
                  })
                }
              >
                Prep
              </Btn>
              <Btn
                variant="red"
                className="py-1 px-2.5 text-xs font-bold"
                onClick={() => {
                  openTacticalArena({
                    kind: "confront_raid",
                    rivalId: p.raid.rival,
                    title: `Defend Compound vs ${activeRaidRival?.name || "Raiders"}`,
                    enemyName: raidGen?.name || activeRaidRival?.name || "Rival Raiders",
                    enemyBoss: raidGen ? `${raidGen.rank} · ${activeRaidRival?.name || "Raiders"}` : p.raid.generalRank || "Raid Commander",
                    enemyPower: p.raid.attack,
                    enemyTraits: [`${raidTierLabel} Raid Squad`, "Compound Breach"],
                    enemyLook: raidGen?.look || raidLeader?.look,
                    enemyGender: raidGen?.gender || raidLeader?.gender,
                    enemyGear: raidGen?.loadout,
                    enemyStats: raidGen?.crewStats,
                    enemyGeneralId: raidGen?.id || p.raid.generalId,
                    enemyGeneralRank: raidGen?.rank || p.raid.generalRank,
                    rewardPreview: `${cedi(Math.floor(p.raid.attack * 25 + p.level * 60))}`,
                    actionType: "confront_raid",
                    actionPayload: {},
                  });
                }}
                data-testid="confront-raid-btn"
              >
                <Swords className="h-3.5 w-3.5" />
              </Btn>
            </div>
          </div>
          <EnemyCrewStrip profile={buildRaidEnemyProfile(p.raid, activeRaidRival, raidGen)} compact className="mt-2" />
        </Card>
        );
      })()}
      {!isFocusedSyndicate && rivalTab === "pvp" && (
        <div className="space-y-3" data-testid="offline-pvp-panel">
          {p.shield_until && p.shield_until > now ? (
            <Card accent="green" className="p-2.5">
              <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                <div className="flex items-center gap-1.5 font-display uppercase text-kgreen font-bold"> <Shield className="h-4 w-4 shrink-0" /> <span>{dur(p.shield_until - now)}</span> </div>
                <span className="font-mono text-[11px] text-gold font-bold">{cedi(myVaultCap)}</span>
              </div>
            </Card>
          ) : (
            <div className="rounded-[4px] border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 flex items-center justify-between gap-2 tabular-nums">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold">
                <ShieldAlert className="h-4 w-4 text-gold shrink-0" />
                <span><Shield className="h-3 w-3 inline text-sky-400" /> {myHudDefence} · <Coins className="h-3 w-3 inline text-gold" /> {cedi(myVaultCap)}</span>
              </div>
              <Btn variant="ghost" onClick={() => openMore("vault")} className="py-1 px-2 text-[10px] shrink-0"> Vault </Btn>
            </div>
          )}
          {pvpCdLeft > 0 && (
            <div className="rounded-[4px] border border-gold/40 bg-gold/10 px-3 py-2 flex items-center justify-between gap-2 tabular-nums" data-testid="offline-pvp-cooldown-banner">
              <div className="flex items-center gap-1.5 text-xs text-gold"><Clock className="h-4 w-4 shrink-0" /><span className="font-bold uppercase text-[11px]">Cooldown</span></div>
              <span className="font-mono text-xs font-bold text-gold bg-zinc-900 px-2 py-0.5 rounded-[3px] border border-zinc-700 shrink-0">{dur(pvpCdLeft)}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gold">Targets</span>
            <Btn variant="ghost" onClick={() => loadOfflineTargets(true)} disabled={loadingTargets} className="text-[10px] py-1 px-2" > <RefreshCw className={`h-3 w-3 ${loadingTargets ? "animate-spin" : ""}`} /> </Btn>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {offlineTargets.map((target) => {
              const myPow = myHudPower;
              const oppDef = Math.max(10, target.defence);
              const winOdds = Math.min(95, Math.max(10, Math.round((myPow / (myPow + oppDef)) * 100)));
              const isRaiding = raidingTargetId === target.uid;
              const offlineLabel = target.lastActive > 0 ? `${Math.max(1, Math.floor((now * 1000 - target.lastActive) / 60000))}m ago` : "Offline";
              const targetVault = target.vaultCap ?? 5000;
              const unprotectedCash = target.unprotectedCash ?? Math.max(0, (target.dirtyCash || 0) - targetVault);
              const outOfSizeBand = oppDef < myPow * 0.5 || oppDef > myPow * 2.5;
              return (
                <Card key={target.uid} accent={target.isShielded ? "none" : winOdds >= 60 ? "green" : "red"} className="p-2.5 space-y-2 relative" >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display uppercase text-sm text-zinc-100 flex flex-wrap items-center gap-1.5">
                        <span>{target.name}</span>
                        <span className={`text-[8px] px-1 rounded uppercase font-bold ${target.isSimulated ? "bg-sky-500/20 text-sky-300" : "bg-gold/20 text-gold"}`}>{target.isSimulated ? "Syndicate" : "Player"}</span>
                      </div>
                      <div className="text-[10px] text-zinc-400 font-mono mt-0.5">LV {target.level} · {target.district} · <span className="text-zinc-500">{offlineLabel}</span></div>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-sm text-gold font-bold flex items-center justify-end gap-1"><Coins className="h-3.5 w-3.5 text-gold" /><span>{cedi(unprotectedCash)}</span></div>
                      <div className="text-[9px] font-mono text-zinc-500">Vault {cedi(targetVault)}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-[4px] border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[10px] font-mono tabular-nums">
                    <div className="flex items-center gap-2.5">
                      <span className="text-gold font-bold inline-flex items-center gap-1"><Swords className="h-3 w-3" /> {myPow}</span>
                      <span className="text-zinc-500">vs</span>
                      <span className="text-sky-300 font-bold inline-flex items-center gap-1"><Shield className="h-3 w-3" /> {oppDef}</span>
                    </div>
                    <span className={`inline-flex items-center gap-1 font-bold ${winOdds >= 60 ? "text-kgreen" : "text-gold"}`}><Target className="h-3 w-3" /> {winOdds}%</span>
                  </div>
                  <EnemyCrewStrip profile={buildOfflineTargetEnemyProfile(target)} compact />
                  <div className="flex items-center justify-between pt-0.5 tabular-nums">
                    <span className="text-[10px] font-mono">
                      {target.isShielded ? (
                        <span className="text-kgreen flex items-center gap-1 font-bold"> <Shield className="h-3 w-3" /> {dur((target.shieldUntil - now * 1000) / 1000)} </span>
                      ) : outOfSizeBand ? (<span className="text-zinc-500 font-bold">Out of Range</span>) : (<span className="text-blood font-bold">Exposed</span>)}
                    </span>
                    <Btn
                      variant={target.isShielded || pvpCdLeft > 0 || outOfSizeBand ? "zinc" : "red"}
                      disabled={target.isShielded || d.is_arrested || isRaiding || pvpCdLeft > 0 || outOfSizeBand}
                      onClick={() => handleOfflineRaid(target)}
                      className="text-xs py-1 px-2.5 font-bold"
                      data-testid={`raid-player-btn-${target.uid}`}
                    >
                      <Swords className="h-3.5 w-3.5 inline mr-1" />
                      {isRaiding ? "..." : target.isShielded ? "Shield" : outOfSizeBand ? "Locked" : pvpCdLeft > 0 ? dur(pvpCdLeft) : "Raid"}
                    </Btn>
                  </div>
                </Card>
              );
            })}
            {offlineTargets.length === 0 && (
              <div className="col-span-2 rounded-[4px] border border-zinc-700 p-6 text-center space-y-2 bg-surface">
                <ShieldAlert className="h-8 w-8 text-gold mx-auto opacity-70" />
                <div className="font-display text-sm uppercase text-zinc-200 font-bold">No Exposed Compounds</div>
                <div className="pt-2"> <Btn variant="zinc" onClick={() => loadOfflineTargets(true)} className="text-xs"> <RefreshCw className="h-3 w-3 mr-1" /> Re-scan Turf Compounds </Btn> </div>
              </div>
            )}
          </div>
        </div>
      )}
      {!isFocusedSyndicate && rivalTab === "clans" && (<SyndicateHubPanel />)}
      {!isFocusedSyndicate && rivalTab === "bounties" && (<WeeklyEliteBountyBoard />)}
      {(isFocusedSyndicate || rivalTab === "cartels") && (
        <div className="space-y-4">
          {!isFocusedSyndicate && (
            <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2" data-testid="weekly-bounty-shortcut-banner">
              <div className="flex items-center gap-2 min-w-0">
                <Crown className="h-4 w-4 text-gold shrink-0" />
                <span className="font-display text-xs uppercase font-bold text-gold truncate">Daily Elite Bounties</span>
              </div>
              <Btn variant="gold" className="py-1 px-2.5 text-[10px] font-black uppercase shrink-0" onClick={() => setRivalTab("bounties")}>Open</Btn>
            </div>
          )}
          {!isFocusedSyndicate && (() => {
            const activeIds = d.active_launder_syndicates || [];
            const activeRivals = config.rivals.filter((r) => activeIds.includes(r.id));
            const usedCount = activeIds.filter((id) => d.rival_launder?.[id]?.used_today).length;
            return (
              <div className="border-b border-zinc-800 pb-2 space-y-1.5" data-testid="daily-launder-banner">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5"><Coins className="h-3.5 w-3.5 text-kgreen" /><span className="font-display uppercase text-kgreen font-bold">Daily Wash</span></div>
                  <span className="text-[10px] font-mono font-bold text-zinc-400 tabular-nums">{usedCount}/3</span>
                </div>
                <div className="flex flex-wrap gap-1.5 tabular-nums">
                  {activeRivals.map((ar) => {
                    const info = d.rival_launder?.[ar.id];
                    const used = info?.used_today;
                    return (
                      <span
                        key={ar.id}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold border border-zinc-800 ${used ? "text-zinc-500" : "bg-surface text-zinc-200"}`}
                      >
                        <span>{ar.name}</span>
                        <span className="font-mono text-[9px] text-gold font-bold">{cedi(info?.cap || 5000)}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })()}
          {!isFocusedSyndicate && (() => {
            const igp = POLICE_OFFICERS_13[POLICE_OFFICERS_13.length - 1];
            const wantedStars = Math.max(0, Number(d?.stars ?? 0));
            const heatPct = Math.round(Number(p?.heat || 0));
            return (
              <Card accent="red" className="p-3 space-y-2.5" data-testid="police-archrival-card">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {igp && (<Portrait look={igp.look} gender={igp.gender} size={40} className="!rounded-[4px] !border-sky-500/65 !bg-zinc-900 shrink-0" title={`${igp.rankTitle} ${igp.name}`} />)}
                    <div className="min-w-0">
                      <div className="font-display text-sm uppercase text-zinc-100 leading-tight font-bold truncate">Ghana Police Taskforce</div>
                      <div className="mt-0.5 text-[11px] text-zinc-400 truncate tabular-nums">{igp?.rankTitle} {igp?.name} · PWR {igp?.powerRating}</div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] font-bold text-sky-300 tabular-nums">{wantedStars}★ · {heatPct}%</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Btn variant="gold" className="py-1.5 px-2.5 text-[11px] font-black uppercase flex items-center gap-1.5" onClick={() => setShowPolice3D(true)} data-testid="rivals-open-police-3d-btn" >
                    <Building2 className="h-3.5 w-3.5" />
                    <span>3D Precinct</span>
                  </Btn>
                  <Btn variant="ghost" className="py-1.5 px-2.5 text-[11px] font-bold" onClick={() => openMore("heat")} data-testid="rivals-open-heat-btn" >
                    <Siren className="h-3.5 w-3.5 text-sky-400" />
                    <span>Heat</span>
                  </Btn>
                  <Btn variant="ghost" className="py-1.5 px-2.5 text-[11px] font-bold" onClick={() => act("bribe")} data-testid="rivals-bribe-police-btn" >
                    <Coins className="h-3.5 w-3.5 text-gold" />
                    <span>Bribe</span>
                  </Btn>
                </div>
              </Card>
            );
          })()}
          <div className="grid grid-cols-1 gap-2.5">
        {visibleRivals.slice().sort((a, b) => {
          const aLock = Boolean(getRivalFogLockInfo(a.id, p?.player_plots, a.name)?.locked);
          const bLock = Boolean(getRivalFogLockInfo(b.id, p?.player_plots, b.name)?.locked);
          return Number(aLock) - Number(bLock);
        }).map((r) => {
          const rivalFog = getRivalFogLockInfo(r.id, p?.player_plots, r.name);
          const isRivalFogLocked = Boolean(rivalFog?.locked);
          const g = p.grudges?.[r.id] || 0;
          const strikeStatus = getRivalStrikeStatus(p, r.id, now);
          const cd = strikeStatus.cdLeft;
          const isBossOfWeek = d.boss === r.id;
          const ally = config.rivals.find((x) => x.id === r.ally_id);
          const allianceActive = g >= 50;
          const syncedGenerals = getSyncedRivalGenerals(p, r.id);
          const bossGen = syncedGenerals[0];
          const bossStats = bossGen?.stats;
          const bossProgress = getRivalBossUnlockProgress(p, r.id);
          const nextTargetGen = pickNextRivalTarget(syncedGenerals, bossProgress) || bossGen;
          const targetLabelBucket = bossProgress.bossUnlocked ? "BOSS" : bossProgress.nextBucket === "high" ? "HIGH" : bossProgress.nextBucket === "mid" ? "MID" : "LOW";
          const minGenPow = syncedGenerals[syncedGenerals.length - 1]?.stats.power ?? 16;
          const rivalPow = bossStats?.power ?? (d.rival_powers?.[r.id] || 16);
          const dailyProfile = d.rival_profiles?.[r.id];
          const rAtk = bossStats?.atk ?? dailyProfile?.attack ?? rivalPow;
          const rDef = bossStats?.def ?? dailyProfile?.defense ?? rivalPow;
          const stanceName = dailyProfile?.stanceName || "Patrol";
          const myPow = d.power || 50;
          const activeHit = p.assassin_hits?.[r.id];
          const hasActiveHit = activeHit && activeHit.until > now;
          const hitContractDef = hasActiveHit ? contact?.contracts?.find((c) => c.id === activeHit.contract_type) : null;
          const threatLevel =
            myPow >= rivalPow * 1.12
              ? { text: "Favorable", color: "text-kgreen", bg: "bg-kgreen/14 border-kgreen/45" }
              : myPow >= rivalPow * 0.88 ? { text: "Even", color: "text-gold", bg: "bg-gold/12 border-gold/40" } : { text: "Threat", color: "text-blood font-bold", bg: "bg-blood/15 border-blood/55" };
          const debt = getArchrivalBloodDebt(p, { rivalId: r.id });
          const zoneLabel = isFocusedSyndicate && focusSyndicateMeta?.zoneName ? focusSyndicateMeta.zoneName : config.districts.find((x) => x.id === r.district)?.name;
          return (
            <Card key={r.id} accent={isRivalFogLocked ? "none" : hasActiveHit ? "none" : allianceActive ? "red" : isBossOfWeek ? "gold" : "none"} className={`p-3 relative space-y-2.5 ${isRivalFogLocked ? "opacity-75" : ""}`} data-testid={`rival-card-${r.id}`} >
              <div className="space-y-1.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  {bossGen?.look ? (
                    <Portrait look={bossGen.look} gender={bossGen.gender} size={44} className="!rounded-[4px] !border-blood/70 !bg-zinc-900 shrink-0" title={`${bossGen.rank} ${bossGen.name} (PWR ${rivalPow})`} />
                  ) : isFocusedSyndicate && focusSyndicateMeta?.color ? (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-zinc-700 text-white" style={{ backgroundColor: focusSyndicateMeta.color }} >
                      <Shield className="h-4 w-4" />
                    </div>
                  ) : null}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="font-display text-base uppercase text-zinc-100 leading-tight font-bold truncate">{r.name}</span>
                      {isBossOfWeek && <span className="shrink-0 font-mono text-[10px] font-black text-gold" data-testid={`rival-boss-week-${r.id}`}>★ 2x</span>}
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-300 truncate tabular-nums">
                      {bossGen?.name || r.boss} · <span className="font-mono text-gold font-bold">PWR {rivalPow}</span>
                      {bossGen?.isSuccessor ? <span className="font-mono text-[10px] text-amber-300"> · Gen {bossGen.generation}</span> : null}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-zinc-400 font-mono tabular-nums">
                      <span>{bossStats?.tierLabel || "TIER 8"} ({minGenPow}–{rivalPow})</span>
                      {zoneLabel ? <><span>·</span><span className="font-sans">{zoneLabel}</span></> : null}
                      <span>·</span>
                      <span className="text-sky-400 uppercase">{r.bloc}</span>
                      <span>·</span>
                      <span className="text-gold uppercase">{stanceName}</span>
                    </div>
                  </div>
                </div>
                {(debt.count > 0 || (bossGen?.isSuccessor && bossGen.predecessorName)) && (
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums">
                    {debt.count > 0 && (
                      <span
                        className="inline-flex items-center gap-1 rounded border border-rose-500/50 bg-rose-950/60 px-1.5 py-0.5 font-bold text-rose-300"
                        title={`Killed: ${debt.crewNames.join(", ")} · Execute at 0 HP for +${cedi(debt.bounty)}`}
                        data-testid={`rival-blood-debt-${r.id}`}
                      >
                        <Skull className="h-3 w-3" />{debt.count} KIA · +{cedi(debt.bounty)}
                      </span>
                    )}
                    {bossGen?.isSuccessor && bossGen.predecessorName && (
                      <span className="text-blood truncate">Succeeded {bossGen.predecessorName}</span>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 rounded-[4px] border border-zinc-800/90 bg-zinc-950/70 px-2 py-1 text-[10px] font-mono tabular-nums" data-testid={`rival-boss-gate-${r.id}`}>
                <span className={`inline-flex items-center gap-1 font-bold uppercase ${bossProgress.bossUnlocked ? "text-emerald-300" : "text-zinc-300"}`}>
                  {bossProgress.bossUnlocked ? <Crown className="h-3 w-3 text-amber-400 shrink-0" /> : <Lock className="h-3 w-3 text-zinc-500 shrink-0" />}
                  <span>{bossProgress.bossUnlocked ? "Boss Unlocked" : "Boss Gate"}</span>
                </span>
                <span className="text-zinc-400">
                  L {bossProgress.low}/{bossProgress.reqLow} · M {bossProgress.mid}/{bossProgress.reqMid} · H {bossProgress.high}/{bossProgress.reqHigh}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1 tabular-nums">
                {syncedGenerals.map((gen) => (
                  <button
                    key={gen.id}
                    type="button"
                    onClick={() => {
                      if (isRivalFogLocked && rivalFog) {
                        toast.error(`${r.name} stronghold is under fog — buy Plot #${rivalFog.plotNumber} (${rivalFog.turfName}) to unlock.`, { id: `fog-lock-${rivalFog.zoneId}` });
                        return;
                      }
                      setBaseFocusGeneralId(gen.id);
                      setBaseRivalId(r.id);
                    }}
                    title={`#${gen.rankNumber} ${gen.rank} ${gen.name} · PWR ${gen.stats.power} · ATK ${gen.stats.atk} · DEF ${gen.stats.def}${gen.isBoss && !bossProgress.bossUnlocked ? ` · Locked (defeat ${bossProgress.missingSummary})` : ""}${gen.combatPowerBonus > 0 ? ` (+${gen.combatPowerBonus} Surge)` : ""}${gen.rankDelta > 0 ? ` · Promoted +${gen.rankDelta} Rank` : ""}`}
                    className={`inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 font-mono text-[9.5px] font-bold transition-colors ${
                      gen.isBoss
                        ? bossProgress.bossUnlocked
                          ? "border-amber-500/50 bg-amber-950/40 text-amber-200 hover:border-amber-400"
                          : "border-zinc-700 bg-zinc-900/70 text-zinc-400"
                        : gen.rankDelta > 0 || gen.combatPowerBonus > 0
                        ? "border-rose-500/55 bg-rose-950/35 text-rose-100 hover:border-rose-400"
                        : "border-zinc-800 bg-zinc-900/90 text-zinc-300 hover:border-rose-500/55 hover:text-white"
                    }`}
                  >
                    <Portrait look={gen.look} gender={gen.gender} size={16} className="!rounded-[3px] !border-0 !shadow-none !bg-zinc-950 shrink-0" />
                    <span className={gen.isBoss ? (bossProgress.bossUnlocked ? "text-amber-300" : "text-zinc-500") : "text-rose-300"}>{gen.badgeCode}</span>
                    {gen.isBoss && !bossProgress.bossUnlocked && <Lock className="h-2.5 w-2.5 text-zinc-500 shrink-0" />}
                    <span className="max-w-[74px] truncate">{gen.name.split(" ")[0]}</span>
                    <span className="text-zinc-400">{gen.stats.power}</span>
                    {(gen.combatPowerBonus > 0 || gen.rankDelta > 0) && (<TrendingUp className="h-2.5 w-2.5 text-rose-400 shrink-0" />)}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 border-y border-zinc-800/80 py-1.5 text-[10.5px] font-mono tabular-nums">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 text-gold font-bold" title="Power"><Crown className="h-3 w-3 shrink-0" />{rivalPow}</span>
                  <span className="inline-flex items-center gap-1 text-blood font-bold" title="Attack"><Swords className="h-3 w-3 shrink-0" />{rAtk}</span>
                  <span className="inline-flex items-center gap-1 text-sky-400 font-bold" title="Defense"><Shield className="h-3 w-3 shrink-0" />{rDef}</span>
                </div>
                <span className={`inline-flex items-center px-1.5 py-0.5 text-[9.5px] font-bold uppercase leading-none rounded-[3px] border ${threatLevel.bg} ${threatLevel.color}`}>{threatLevel.text}</span>
              </div>
              {nextTargetGen && (
                <EnemyCrewStrip
                  profile={buildEnemyProfile({
                    id: nextTargetGen.id || `${r.id}_next`,
                    name: nextTargetGen.name || r.boss,
                    title: `#${nextTargetGen.rankNumber || 1} ${nextTargetGen.rank || "Officer"}`,
                    category: nextTargetGen.isBoss ? "rival_boss" : "rival_general",
                    power: nextTargetGen.stats?.power ?? rivalPow,
                    role: nextTargetGen.role || nextTargetGen.rank,
                    traits: nextTargetGen.specialty ? [nextTargetGen.specialty] : [],
                    isElite: Boolean(nextTargetGen.isBoss),
                    existingLoadout: nextTargetGen.loadout,
                    existingStats: nextTargetGen.crewStats,
                    look: nextTargetGen.look,
                    gender: nextTargetGen.gender,
                  })}
                  compact
                />
              )}
              {hasActiveHit && (
                <div className="rounded-[4px] border border-purple-500/45 bg-purple-950/25 px-2.5 py-1.5 text-[10px] text-purple-200 flex items-center justify-between tabular-nums" data-testid={`active-assassin-hit-${r.id}`}>
                  <div className="flex items-center gap-1.5 font-bold">
                    <Crosshair className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                    <span>{hitContractDef?.name || "Hit"}</span>
                  </div>
                  <span className="font-mono text-purple-300 font-bold shrink-0">{dur(activeHit.until - now)}</span>
                </div>
              )}
              {(() => {
                const truceUntil = Number(p.rival_truces?.[r.id] || 0);
                const truceLeft = Math.max(0, truceUntil - now);
                if (truceLeft <= 0) return null;
                return (
                  <div className="rounded-[4px] border border-emerald-500/45 bg-emerald-950/30 px-2.5 py-1.5 text-[10px] text-emerald-200 flex items-center justify-between font-semibold tabular-nums" data-testid={`rival-active-truce-${r.id}`}>
                    <span className="flex items-center gap-1.5"><Handshake className="h-3.5 w-3.5 text-emerald-400 shrink-0" /><span>Truce Active</span></span>
                    <span className="font-mono text-emerald-300 font-bold shrink-0">{dur(truceLeft)}</span>
                  </div>
                );
              })()}
              {allianceActive && (
                <div className="rounded-[4px] border border-blood/55 bg-blood/14 px-2.5 py-1 text-[10px] text-blood flex items-center gap-1.5 font-semibold tabular-nums">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span><b>{ally?.name || "Ally"}</b> Pact ({g}/100)</span>
                </div>
              )}
              <div className="space-y-1">
                <div className="flex justify-between gap-2 text-[10px] uppercase text-zinc-400 font-semibold tabular-nums">
                  <span>Grudge</span>
                  <span data-testid={`rival-grudge-${r.id}`} className={`truncate ${allianceActive ? "text-blood font-bold" : ""}`}>{g}/100 · {mood(g)}</span>
                </div>
                <Bar pct={g} color={g >= 50 ? "red" : "gold"} />
              </div>
              {(() => {
                const launderInfo = d.rival_launder?.[r.id] || {cap: 5000, relationship: 50, relationship_label: "Neutral", commission_rate: 0.45, is_active_today: false, used_today: false,};
                const isActiveToday = Boolean(launderInfo.is_active_today);
                const isUsedToday = Boolean(launderInfo.used_today);
                return (
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold tabular-nums text-zinc-400">
                    <span className="text-sky-400"><Handshake className="h-3 w-3 inline mr-1" />{launderInfo.relationship}/100</span>
                    <span>
                      {!isActiveToday ? (
                        <span className="text-zinc-500">Wash Offline</span>
                      ) : (
                        <>
                          <span className="text-gold">{cedi(launderInfo.cap)}</span>
                          <span className="text-zinc-500 mx-1">·</span>
                          <span className={isUsedToday ? "text-gold" : "text-kgreen"}>{isUsedToday ? "1/1" : "0/1"}</span>
                        </>
                      )}
                    </span>
                  </div>
                );
              })()}
              {isRivalFogLocked && rivalFog ? (
                <div className="pt-0.5">
                  <div className="flex items-center justify-between gap-2 rounded-[4px] border border-amber-500/45 bg-amber-950/30 px-3 py-2 text-[11px] font-mono text-amber-300">
                    <span className="inline-flex items-center gap-1.5 font-bold uppercase">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span>Stronghold Under Fog · Plot #{rivalFog.plotNumber}</span>
                    </span>
                    <span className="truncate text-[10px] text-zinc-300">{rivalFog.turfName}</span>
                  </div>
                </div>
              ) : (
              <div className="space-y-2 pt-0.5">
                <Btn
                  variant="red"
                  className="w-full py-2 font-bold overflow-hidden"
                  disabled={cd > 0 || d.is_arrested}
                  data-testid={`rival-hit-btn-${r.id}`}
                  onClick={() => {
                    const targetGen = nextTargetGen;
                    const targetPower = targetGen?.stats?.power ?? rivalPow;
                    openTacticalArena({
                      kind: "hit_rival",
                      rivalId: r.id,
                      title: `Hit on ${r.name}`,
                      enemyName: targetGen?.name || r.boss,
                      enemyBoss: `#${targetGen?.rankNumber || 1} ${targetGen?.rank || "Officer"} · ${r.name}`,
                      enemyPower: targetPower,
                      enemyLook: targetGen?.look,
                      enemyGender: targetGen?.gender,
                      enemyGear: targetGen?.loadout,
                      enemyStats: targetGen?.crewStats,
                      enemyGeneralId: targetGen?.id,
                      enemyGeneralRank: targetGen?.rank,
                      enemyTraits: [
                        targetGen ? `${targetGen.role} · ${targetGen.specialty}` : `Stance: ${stanceName}`,
                        `${targetGen?.stats?.tierLabel || "TIER 1"} · PWR ${targetPower}`,
                        targetGen?.isSuccessor ? `Gen ${targetGen.generation} Archrival Successor` : isBossOfWeek ? "2x Boss of the Week" : `Bloc: ${r.bloc}`,
                      ],
                      rewardPreview: `~${cedi(Math.floor((targetPower * 18 + p.level * 100) * (isBossOfWeek ? 2 : 1)))}`,
                      isBossOfWeek,
                      actionType: "hit_rival",
                      actionPayload: { rival: r.id, ...(targetGen ? { generalId: targetGen.id, generalName: targetGen.name, isBossTarget: Boolean(targetGen.isBoss) } : {}) },
                      onConfirmCallback: (res) => {
                        if (res?.permadeath) {toast.error(`KIA (Permadeath): ${res.permadeath.name} was killed in action and lost from your crew!`);}
                        if (res?.successor) {toast.warning(`Archrival Succession: ${res.successor.successorName} (Gen ${res.successor.generation}) took command of ${r.name}!`);}
                        if (res?.corpseLoot) {toast.success(`Corpse Looted: ${res.corpseLoot.name} (${String(res.corpseLoot.slot || "").toUpperCase()})!`);}
                        if (res?.enemyPowerSurge) {
                          const s = res.enemyPowerSurge;
                          toast.warning(
                            s.rankPromoted
                              ? `Enemy Surge! ${s.enemyName} gained +${s.powerGain} PWR (${s.newPower}) and rose to #${s.newRankNumber} ${s.newRankLabel}!`
                              : `Enemy Surge! ${s.enemyName} grew stronger (+${s.powerGain} PWR → ${s.newPower})!`
                          );
                        }
                        if (res?.won) {
                          toast.success(`Hit landed on ${r.name}! Grabbed ${cedi(res.loot)}${res.bossOfWeek ? " (2x Boss of Week Bonus!)" : ""}${res.drop ? ` + Loot: ${res.drop}!` : ""}`);
                          if (res.retaliated) {toast.warning(`Retaliation! Their ally launched a solidarity raid against your compound!`);}
                        } else if (res?.isDraw) {toast.info(`Standoff Draw against ${r.name}!`);} else if (!res?.permadeath) {toast.error(`Repelled by ${r.name}! Check clinic status.`); if (res?.retaliated) {toast.warning(`Retaliation raid launched by treaty ally!`);}}
                      },
                    });
                  }}
                >
                  <Swords className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate"> {d.is_arrested ? "Arrested" : cd > 0 ? dur(cd) : `Hit ${targetLabelBucket} (${strikeStatus.remainingStrikes}/${strikeStatus.maxStrikes})`} </span>
                </Btn>
                {(() => {
                  const crUntil = Number(p.counter_raid_windows?.[r.id] || 0);
                  const crActive = crUntil > now;
                  const canCounterRaid = g >= 45 || crActive;
                  if (!canCounterRaid) return null;
                  return (
                    <Btn
                      variant="gold"
                      disabled={d.is_arrested}
                      className="w-full py-1.5 text-xs font-black uppercase"
                      data-testid={`rival-counter-raid-btn-${r.id}`}
                      onClick={() =>
                        act(
                          "launch_counter_raid",
                          { rival: r.id },
                          {
                            onResult: (res) => {
                              if (res?.won) {
                                toast.success(`Counter-Raid Blitz crushed ${r.name}! +${cedi(res.loot)} dirty, -35 Grudge & 18h Truce.`);
                              } else {
                                toast.error(`Counter-Raid on ${r.name} ambushed! +10 Heat.`);
                              }
                            },
                          }
                        )
                      }
                    >
                      <Flame className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Counter-Raid Blitz (2.2x Loot · -35 Grudge{crActive ? ` · ${dur(crUntil - now)}` : ""})
                      </span>
                    </Btn>
                  );
                })()}
                <div className="grid grid-cols-4 gap-1">
                  <Btn
                    variant="ghost"
                    className="w-full py-1 px-1.5 text-[10.5px] min-h-[30px] border-purple-500/45 text-purple-300 hover:border-purple-400 hover:text-purple-200"
                    title={`Inspect ${r.name} 3D Base & Generals`}
                    data-testid={`rival-base-btn-${r.id}`}
                    onClick={() => {setBaseFocusGeneralId(null); setBaseRivalId(r.id);}}
                  >
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-purple-400" />
                    <span className="hidden sm:inline">Base</span>
                  </Btn>
                  <Btn
                    variant="ghost"
                    className="w-full py-1 px-1.5 text-[10.5px] min-h-[30px] border-amber-500/45 text-amber-300 hover:border-gold hover:text-gold"
                    disabled={cd > 0 || d.is_arrested}
                    title="Pre-Fight Loadout & Tactical Deploy"
                    data-testid={`rival-prefight-btn-${r.id}`}
                    onClick={() => {
                      const targetGen = nextTargetGen;
                      const targetPow = targetGen?.stats?.power ?? rivalPow;
                      openPreFightLoadout({
                        kind: "hit_rival",
                        rivalId: r.id,
                        isBossOfWeek,
                        title: `Hit on ${r.name}`,
                        enemyName: targetGen?.name || r.boss,
                        enemyBoss: `${targetGen?.rank || "Officer"} · ${r.name}`,
                        enemyPower: targetPow,
                        enemyLook: targetGen?.look,
                        enemyGender: targetGen?.gender,
                        enemyGear: targetGen?.loadout,
                        enemyStats: targetGen?.crewStats,
                        enemyGeneralId: targetGen?.id,
                        enemyGeneralRank: targetGen?.rank,
                        enemyTraits: [`Stance: ${stanceName}`, `${targetGen?.stats?.tierLabel || "TIER 1"} · PWR ${targetPow}`, isBossOfWeek ? "2x Boss of the Week" : `Bloc: ${r.bloc}`,],
                        rewardPreview: `~${cedi(Math.floor((targetPow * 18 + p.level * 100) * (isBossOfWeek ? 2 : 1)))}`,
                        actionType: "hit_rival",
                        actionPayload: { rival: r.id, ...(targetGen ? { generalId: targetGen.id, generalName: targetGen.name, isBossTarget: Boolean(targetGen.isBoss) } : {}) },
                        onConfirmCallback: (res) => {
                          if (res?.permadeath) {toast.error(`KIA (Permadeath): ${res.permadeath.name} was killed in action and lost from your crew!`);}
                          if (res?.successor) {toast.warning(`Archrival Succession: ${res.successor.successorName} (Gen ${res.successor.generation}) took command of ${r.name}!`);}
                          if (res?.corpseLoot) {toast.success(`Corpse Looted: ${res.corpseLoot.name} (${String(res.corpseLoot.slot || "").toUpperCase()})!`);}
                          if (res?.enemyPowerSurge) {
                            const s = res.enemyPowerSurge;
                            toast.warning(
                              s.rankPromoted
                                ? `Enemy Surge! ${s.enemyName} gained +${s.powerGain} PWR (${s.newPower}) and rose to #${s.newRankNumber} ${s.newRankLabel}!`
                                : `Enemy Surge! ${s.enemyName} grew stronger (+${s.powerGain} PWR → ${s.newPower})!`
                            );
                          }
                          if (res?.won) {
                            toast.success(`Hit landed on ${r.name}! Grabbed ${cedi(res.loot)}${res.bossOfWeek ? " (2x Boss of Week Bonus!)" : ""}${res.drop ? ` + Loot: ${res.drop}!` : ""}`);
                            if (res.retaliated) {toast.warning(`Retaliation! Their ally launched a solidarity raid against your compound!`);}
                          } else if (res?.mutualKo) {toast.info(`Mutual KO against ${r.name} — both fell at 0 HP with no rewards added or deducted.`);} else if (res?.isDraw) {toast.info(`Standoff Draw against ${r.name}!`);} else if (!res?.permadeath) {toast.error(`Repelled by ${r.name}! Check Clinic status.`); if (res?.retaliated) {toast.warning(`Retaliation raid launched by treaty ally!`);}}
                        },
                      });
                    }}
                  >
                    <Target className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span className="hidden sm:inline">Prep</span>
                  </Btn>
                  <Btn
                    variant="ghost"
                    className="w-full py-1 px-1.5 text-[10.5px] min-h-[30px] border-sky-500/40 text-sky-300 hover:border-sky-400 hover:text-sky-200"
                    title="Negotiate Peace Envoy or Alliance Treaty"
                    data-testid={`rival-truce-btn-${r.id}`}
                    onClick={() => setTruceRival(r)}
                  >
                    <Handshake className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    <span className="hidden sm:inline">Truce</span>
                  </Btn>
                  {(() => {
                    const launderInfo = d.rival_launder?.[r.id];
                    const isActiveToday = Boolean(launderInfo?.is_active_today);
                    const isUsedToday = Boolean(launderInfo?.used_today);
                    return (
                      <Btn
                        variant="ghost"
                        className={`w-full py-1 px-1.5 text-[10.5px] min-h-[30px] ${
                          !isActiveToday
                            ? "text-zinc-600 border-zinc-800 opacity-50 cursor-not-allowed"
                            : isUsedToday ? "text-zinc-500 border-zinc-800 opacity-60" : "text-kgreen border-emerald-800/80 hover:border-emerald-500 hover:text-emerald-300"
                        }`}
                        onClick={() => setLaunderRival(r)}
                        disabled={!isActiveToday || isUsedToday}
                        title="Launder dirty cash"
                        data-testid={`rival-launder-btn-${r.id}`}
                      >
                        <Coins className="h-3.5 w-3.5 shrink-0 text-kgreen" />
                        <span className="hidden sm:inline">{!isActiveToday ? "Off" : isUsedToday ? "1/1" : "Wash"}</span>
                      </Btn>
                    );
                  })()}
                </div>
                {(() => {
                  const opCdLeft = Math.max(0, Math.ceil(Number(p.rival_op_cd?.[r.id] || 0) - now));
                  const lvl = Math.max(1, Number(p.level || 1));
                  const reconFee = Math.floor(1200 + lvl * 150);
                  const parleyFee = Math.floor(800 + lvl * 100);
                  const disabled = opCdLeft > 0 || d.is_arrested;
                  return (
                    <div className="grid grid-cols-3 gap-1.5" data-testid={`rival-ops-strip-${r.id}`}>
                      <button
                        type="button"
                        disabled={disabled || big(p.clean) < big(reconFee)}
                        onClick={() =>
                          act(
                            "rival_player_op",
                            { rival: r.id, op: "recon" },
                            {
                              onResult: (res) => {
                                if (res?.hitScore) toast.success(`Intel Recon scored ${cedi(res.loot)} dirty cash!`);
                                else toast.info(`Perimeter mapped — Counter-Raid Blitz window open for 2h!`);
                              },
                            }
                          )
                        }
                        data-testid={`rival-op-recon-${r.id}`}
                        className="btn-press rounded-[4px] border border-cyan-500/45 bg-cyan-950/25 px-2 py-1.5 text-[10px] font-bold uppercase text-cyan-200 hover:border-cyan-400 disabled:opacity-40 tabular-nums truncate"
                        title={`Intel Recon (${cedi(reconFee)} clean)`}
                      >
                        {opCdLeft > 0 ? dur(opCdLeft) : `Recon ${cedi(reconFee)}`}
                      </button>
                      <button
                        type="button"
                        disabled={disabled || Boolean(p.archrival_event)}
                        onClick={() =>
                          act(
                            "rival_player_op",
                            { rival: r.id, op: "provoke" },
                            { onResult: (res) => toast.warning(`Event triggered: ${res?.title || "Rival clash"}!`) }
                          )
                        }
                        data-testid={`rival-op-provoke-${r.id}`}
                        className="btn-press rounded-[4px] border border-rose-500/45 bg-rose-950/25 px-2 py-1.5 text-[10px] font-bold uppercase text-rose-200 hover:border-rose-400 disabled:opacity-40 truncate"
                        title="Bait a live rival event on demand (Free)"
                      >
                        {opCdLeft > 0 ? "Wait" : "Bait Event"}
                      </button>
                      <button
                        type="button"
                        disabled={disabled || Boolean(p.archrival_event) || big(p.clean) < big(parleyFee)}
                        onClick={() =>
                          act(
                            "rival_player_op",
                            { rival: r.id, op: "parley" },
                            { onResult: () => toast.info(`Parley envoy reached ${r.name}! Choose truce or double-cross.`) }
                          )
                        }
                        data-testid={`rival-op-parley-${r.id}`}
                        className="btn-press rounded-[4px] border border-amber-500/45 bg-amber-950/25 px-2 py-1.5 text-[10px] font-bold uppercase text-amber-200 hover:border-amber-400 disabled:opacity-40 tabular-nums truncate"
                        title={`Send truce parley envoy (${cedi(parleyFee)} clean)`}
                      >
                        {opCdLeft > 0 ? "Wait" : `Parley ${cedi(parleyFee)}`}
                      </button>
                    </div>
                  );
                })()}
              </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  )}
       {truceRival && <TruceSheet r={truceRival} onClose={() => setTruceRival(null)} />}
       {launderRival && <RivalLaunderSheet r={launderRival} onClose={() => setLaunderRival(null)} />}
       {baseRivalId && (
         <RivalBaseView
           initialRivalId={baseRivalId}
           initialSelectedGeneralId={baseFocusGeneralId}
           onClose={() => {setBaseRivalId(null); setBaseFocusGeneralId(null);}}
           onHitRival={(r) => {
              const prof = d.rival_profiles?.[r.id];
              const syncedList = getSyncedRivalGenerals(p, r.id);
              const gateProg = getRivalBossUnlockProgress(p, r.id);
              const targetUnit = pickNextRivalTarget(syncedList, gateProg) || syncedList[0];
              const unitPow = targetUnit?.stats.power ?? (prof?.defense ?? (d.rival_powers?.[r.id] || 16));
              const isBow = d.boss === r.id;
              openTacticalArena({
                kind: "hit_rival",
                rivalId: r.id,
                title: `Hit on ${r.name}`,
                enemyName: targetUnit?.name || r.boss,
                enemyBoss: `#${targetUnit?.rankNumber || 1} ${targetUnit?.rank || "Officer"} · ${r.name}`,
                enemyPower: unitPow,
                enemyLook: targetUnit?.look,
                enemyGender: targetUnit?.gender,
                enemyGear: targetUnit?.loadout,
                enemyStats: targetUnit?.crewStats,
                enemyGeneralId: targetUnit?.id,
                enemyGeneralRank: targetUnit?.rank,
                enemyTraits: [
                  targetUnit ? `${targetUnit.role} · ${targetUnit.specialty}` : `Stance: ${prof?.stanceName || "Patrol"}`,
                  `${targetUnit?.stats.tierLabel || "TIER 1"} · PWR ${unitPow}`,
                  targetUnit?.isSuccessor ? `Gen ${targetUnit.generation} Archrival Successor` : isBow ? "2x Boss of the Week" : `Bloc: ${r.bloc}`,
                ],
                rewardPreview: `~${cedi(Math.floor((unitPow * 18 + p.level * 100) * (isBow ? 2 : 1)))}`,
                isBossOfWeek: isBow,
                actionType: "hit_rival",
                actionPayload: { rival: r.id, ...(targetUnit ? { generalId: targetUnit.id, generalName: targetUnit.name, isBossTarget: Boolean(targetUnit.isBoss) } : {}) },
                onConfirmCallback: (res) => {
                  if (res?.permadeath) {toast.error(`KIA (Permadeath): ${res.permadeath.name} was killed in action and permanently lost!`);}
                  if (res?.successor) {toast.warning(`Archrival Succession: ${res.successor.successorName} took command of ${r.name}!`);}
                  if (res?.corpseLoot) {toast.success(`Corpse Looted: ${res.corpseLoot.name} (${String(res.corpseLoot.slot || "").toUpperCase()})!`);}
                  if (res?.enemyPowerSurge) {
                    const s = res.enemyPowerSurge;
                    toast.warning(
                      s.rankPromoted
                        ? `Enemy Surge! ${s.enemyName} gained +${s.powerGain} PWR (${s.newPower}) and rose to #${s.newRankNumber} ${s.newRankLabel}!`
                        : `Enemy Surge! ${s.enemyName} grew stronger (+${s.powerGain} PWR → ${s.newPower})!`
                    );
                  }
                  if (res?.won) {toast.success(`Hit landed on ${r.name}! Grabbed ${cedi(res.loot)}${res.bossOfWeek ? " (2x Boss of Week Bonus!)" : ""}${res.drop ? ` + Loot: ${res.drop}!` : ""}`);} else if (res?.isDraw) {toast.info(`Standoff Draw against ${r.name}!`);} else if (!res?.permadeath) {toast.error(`Repelled by ${r.name}!`);}
                },
              });
           }}
           onOpenLoadout={(r) => {
             const prof = d.rival_profiles?.[r.id];
             const syncedList = getSyncedRivalGenerals(p, r.id);
             const gateProg = getRivalBossUnlockProgress(p, r.id);
             const targetUnit = pickNextRivalTarget(syncedList, gateProg) || syncedList[0];
             const unitPow = targetUnit?.stats.power ?? (prof?.defense ?? (d.rival_powers?.[r.id] || 16));
             const isBow = d.boss === r.id;
             openPreFightLoadout({
               kind: "hit_rival",
               rivalId: r.id,
               isBossOfWeek: isBow,
               title: `Hit on ${r.name}`,
               enemyName: targetUnit?.name || r.boss,
               enemyBoss: `${targetUnit?.rank || "Officer"} · ${r.name}`,
               enemyPower: unitPow,
               enemyLook: targetUnit?.look,
               enemyGender: targetUnit?.gender,
               enemyGear: targetUnit?.loadout,
               enemyStats: targetUnit?.crewStats,
               enemyGeneralId: targetUnit?.id,
               enemyGeneralRank: targetUnit?.rank,
               enemyTraits: [`Stance: ${prof?.stanceName || "Patrol"}`, `${targetUnit?.stats.tierLabel || "TIER 1"} · PWR ${unitPow}`, isBow ? "2x Boss of the Week" : `Bloc: ${r.bloc}`,],
               rewardPreview: `~${cedi(Math.floor((unitPow * 18 + p.level * 100) * (isBow ? 2 : 1)))}`,
               actionType: "hit_rival",
               actionPayload: { rival: r.id, ...(targetUnit ? { generalId: targetUnit.id, generalName: targetUnit.name, isBossTarget: Boolean(targetUnit.isBoss) } : {}) },
               onConfirmCallback: (res) => {
                 if (res?.permadeath) {toast.error(`KIA (Permadeath): ${res.permadeath.name} was killed in action and permanently lost!`);}
                 if (res?.successor) {toast.warning(`Archrival Succession: ${res.successor.successorName} took command of ${r.name}!`);}
                 if (res?.corpseLoot) {toast.success(`Corpse Looted: ${res.corpseLoot.name} (${String(res.corpseLoot.slot || "").toUpperCase()})!`);}
                 if (res?.enemyPowerSurge) {
                   const s = res.enemyPowerSurge;
                   toast.warning(
                     s.rankPromoted
                       ? `Enemy Surge! ${s.enemyName} gained +${s.powerGain} PWR (${s.newPower}) and rose to #${s.newRankNumber} ${s.newRankLabel}!`
                       : `Enemy Surge! ${s.enemyName} grew stronger (+${s.powerGain} PWR → ${s.newPower})!`
                   );
                 }
                 if (res?.won) {toast.success(`Hit landed on ${r.name}! Grabbed ${cedi(res.loot)}${res.bossOfWeek ? " (2x Boss of Week Bonus!)" : ""}${res.drop ? ` + Loot: ${res.drop}!` : ""}`);} else if (res?.mutualKo) {toast.info(`Mutual KO against ${r.name} — both fell at 0 HP with no rewards added or deducted.`);} else if (res?.isDraw) {toast.info(`Standoff Draw against ${r.name}!`);} else if (!res?.permadeath) {toast.error(`Repelled by ${r.name}! Check Clinic status.`);}
               },
             });
           }}
           onOpenWash={(r) => setLaunderRival(r)}
           onOpenTruce={(r) => setTruceRival(r)}
         />
       )}
       {showPolice3D && <PoliceStationView topMost onClose={() => setShowPolice3D(false)} />}
      {!isFocusedSyndicate && (p.raid_log || []).length > 0 && (
        <div className="space-y-2">
          <SectionTitle title="Raid Defense History" />
          <div className="grid grid-cols-1 gap-1.5" data-testid="raid-history">
            {(p.raid_log || []).slice(0, 8).map((r, i) => (
              <div key={i} className={`rounded-[4px] border p-2.5 text-xs tabular-nums ${r.won ? "border-kgreen/45 bg-kgreen/10 text-kgreen" : "border-blood/55 bg-blood/12 text-blood"}`} >
                <div className="flex justify-between font-bold">
                  <span>{r.won ? `Repelled ${r.rival}` : `Breached by ${r.rival}`}</span>
                  <span className="font-mono">{r.won ? `+${cedi(r.amount)} seized` : `-${cedi(r.amount)} lost`}</span>
                </div>
                <div className="text-[10px] text-zinc-400 mt-0.5 font-mono">Your Defense {r.defence} vs Attack {r.attack}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
