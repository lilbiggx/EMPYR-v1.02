import { Suspense, useState, useMemo } from "react";
import { toast } from "../../../lib/toastGate";
import { Award, BarChart3, Trophy, Swords, Coins, Building, Crown, CheckCircle2, Sparkles, TrendingUp, Gift, Music, Tv, Church, ShieldAlert, Crosshair, PieChart, Activity, BarChart2 } from "lucide-react";
import { useGame } from "../../../store/game";
import { fmt, money } from "../../../lib/fmt";
import { Bar, Btn, Stat } from "../../../components/game/ui";
import { evaluateAchievements, getDivisionForPoints } from "../../../data/achievementsData";
import {bossEffectiveStats, getCombinedStashSummary, heatStars, ledgerSummary,} from "../../../engine/gameEngine";
import NetWorthRankBadges from "../../../components/game/NetWorthRankBadges";
import { lazyWithRetry } from "../../../lib/lazyWithRetry";
const GrowthDashboardModal = lazyWithRetry(() => import("../../../components/game/GrowthDashboardModal"));
const ACH_CATEGORIES = [
  { id: "all", label: "All Trophies" },
  { id: "empire", label: "Empyr & Wealth" },
  { id: "combat", label: "Combat & Turf" },
  { id: "crew", label: "Crew & Arsenal" },
  { id: "prestige", label: "Prestige & Influence" },
];
const BADGE_TIER_STYLE = {
  bronze: {
    label: "Bronze Badge",
    chip: "bg-amber-950/50 border-amber-700/70 text-amber-300",
    pill: "bg-amber-950/60 border-amber-600/80 text-amber-200",
  },
  silver: {
    label: "Silver Badge",
    chip: "bg-slate-800/70 border-slate-500/70 text-slate-200",
    pill: "bg-slate-800/80 border-slate-400/80 text-slate-100",
  },
  gold: {
    label: "Gold Badge",
    chip: "bg-amber-950/60 border-gold/80 text-gold",
    pill: "bg-gold/15 border-gold text-gold",
  },
  legendary: {
    label: "Legendary Badge",
    chip: "bg-purple-950/60 border-purple-400/80 text-purple-200",
    pill: "bg-purple-950/70 border-purple-400 text-purple-100",
  },
};
function readLocalMeta(key) {if (!key || typeof window === "undefined") return null; try {const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : null;} catch {return null;}}
export default function StatsAchievements() {
  const p = useGame((s) => s.player);
  const d = useGame((s) => s.derived);
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const openMore = useGame((s) => s.openMore);
  const setTab = useGame((s) => s.setTab);
  const [view, setView] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [showFullDashboard, setShowFullDashboard] = useState(false);
  if (!p || !d) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  const achSummary = d.achievements || evaluateAchievements(p, d);
  const { items: achItems, claimableCount, unlockedCount, claimedCount, earnedBadgesCount = claimedCount, total: totalAch } = achSummary;
  const earnedBadges = achItems.filter((a) => a.claimed || a.earnedBadge);
  const completionPct = totalAch > 0 ? Math.round((unlockedCount / totalAch) * 100) : 0;
  const filteredAchievements = achItems.filter((a) => catFilter === "all" || a.category === catFilter);
  const pts = Number(p.season?.points || 0);
  const divInfo = getDivisionForPoints(pts);
  const curDiv = divInfo?.current || divInfo || {id: "street_runner", name: "Division VI · Street Runner", color: "text-zinc-300", border: "border-zinc-700", bg: "bg-zinc-900/80", perkPct: 0,};
  const plotsList = p.player_plots || d.land || [];
  const unlockedPlots = plotsList.filter((pl) => pl.isUnlocked || pl.unlocked).length;
  const totalPlots = plotsList.length || 8;
  const activeHustles = plotsList.filter((pl) => (pl.isUnlocked || pl.unlocked) && pl.hustleID).length;
  const managedPlotKeys = new Set();
  Object.entries(p.plot_hustle_managers || {}).forEach(([k, arr]) => {if (Array.isArray(arr) && arr.length > 0) managedPlotKeys.add(`plot:${k}`);});
  Object.entries(p.hustle_managers || {}).forEach(([k, arr]) => {if (Array.isArray(arr) && arr.length > 0) managedPlotKeys.add(`hustle:${k}`);});
  Object.entries(p.hustle_assign || {}).forEach(([k, cid]) => {if (cid) managedPlotKeys.add(`hustle:${k}`);});
  const managedPlots = managedPlotKeys.size;
  const frontSlotsCount = Object.values(p.fronts || {}).filter((v) => Number(v) > 0).length;
  const crewList = Array.isArray(p.crew) ? p.crew : [];
  const crewCount = crewList.length;
  const crewCap = d.crew_cap || 9;
  const injuredCrew = d.medical?.injured ?? crewList.filter((c) => !!c.injury).length;
  const avgMorale = crewCount > 0 ? Math.round(crewList.reduce((acc, c) => acc + Number(c?.morale ?? 85), 0) / crewCount) : 100;
  const dailyPayroll = Number(d.crew_daily_payroll || 0);
  const gearCount = (p.gear || []).length;
  const bossEquippedCount = Object.values(p.loadout || {}).filter(Boolean).length;
  const equippedLoadoutCount = bossEquippedCount + crewList.reduce((acc, c) => acc + Object.values(c.loadout || {}).filter(Boolean).length, 0);
  const defeatedDons = Number(p.area_don_defeated_count || 0);
  const installedFacilities = Math.max((p.installed_facilities || []).length, Object.values(p.facilities || {}).filter((v) => Number(v) > 0).length);
  const luxuryOwnedCount = Number(d.luxury?.owned_count || 0);
  const unlockedRelations = Object.values(p.girlfriend?.companions || {}).filter((g) => g?.status === "dating" || (Number(g?.impress_score) || 0) > 0).length;
  const unlockedSkills = Object.values(p.boss_perks || {}).reduce((acc, lvl) => acc + (Number(lvl) || 0), 0);
  const bossStatsTotal = Object.values(p.boss_stats || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
  const bStats = p.betting?.stats || p.bet_stats || {};
  const betsWon = Number(bStats.total_won ?? bStats.won ?? bStats.wins ?? 0);
  const betsLost = Number(bStats.total_lost ?? bStats.lost ?? bStats.losses ?? 0);
  const betsPlaced = Math.max(Number(bStats.total_bets || 0), betsWon + betsLost);
  const betWinRate = betsPlaced > 0 ? Math.round((betsWon / betsPlaced) * 100) : 0;
  const bestBetWin = Number(bStats.best_win || 0);
  const rankedWins = Number(p.ranked_wins || 0);
  const rankedLosses = Number(p.ranked_losses || 0);
  const rankedTotal = rankedWins + rankedLosses;
  const rankedWinRate = rankedTotal > 0 ? Math.round((rankedWins / rankedTotal) * 100) : 0;
  const cleanCash = Number(p.clean || 0);
  const dirtyCash = Number(p.dirty || 0);
  const lifetimeEarned = Number(p.lifetime || p.total_earned || 0);
  const estateValue = Number(d.luxury?.estate_value || 0);
  const stashSummary = useMemo(() => getCombinedStashSummary(p), [p]);
  const stashValue = Number(stashSummary?.totalValue || 0);
  const netWorth = d.late?.bests?.net_worth_now != null ? Math.max(0, Number(d.late.bests.net_worth_now) - dirtyCash) : cleanCash + estateValue;
  const totalEnterpriseWorth = netWorth + stashValue + gearCount * 15000;
  const vCap = Number(d.vault_cap ?? 5000);
  const protectedDirty = Math.min(dirtyCash, vCap);
  const exposedDirty = Math.max(0, dirtyCash - vCap);
  const totalPower = Number(d.power || p.power || 0);
  const totalDefence = Number(d.defence || 0);
  const bEff = bossEffectiveStats(p).effective;
  const bossCorePower = (p.level || 1) * 4 + (bEff.brains + bEff.wheels + bEff.muscle + bEff.stealth) * 2 + Number(d.boss_power || 0);
  const bossPower = Math.min(totalPower, bossCorePower);
  const crewPower = Math.max(0, totalPower - bossPower);
  const streakDays = typeof p.streak === "object" ? Number(p.streak?.count || 0) : Number(p.streak || 0);
  const passiveDailyDirty = Number(d.rate || 0) * 60 * 24;
  const declaredDailyClean = Number(d.late?.declared_total || 0) * 24;
  const netDailyOperating = passiveDailyDirty + declaredDailyClean - dailyPayroll;
  const ledger30d = useMemo(() => {
    const l = ledgerSummary(p, nowSec);
    let inflow = 0;
    let outflow = 0;
    (l.rows || []).forEach((r) => {inflow += Number(r.cin || 0) + Number(r.din || 0); outflow += Number(r.cout || 0) + Number(r.dout || 0);});
    return { inflow, outflow, net: inflow - outflow, divisions: (l.rows || []).length };
  }, [p, nowSec]);
  const metaId = p?.user_id ? `${p.user_id}_${p.created || 0}` : p?.id || null;
  const localSyndicateMetas = useMemo(
    () => ({
      studioMeta: readLocalMeta(metaId ? `uw_music_studio_meta_v2_${metaId}` : null) || {},
      streamMeta: p?.side_businesses?.streaming || {},
      churchMeta: p?.side_businesses?.church || {},
      cyberMeta: p?.side_businesses?.cyberfraud || {},
      assassinMeta: p?.side_businesses?.assassins_school || {},
    }),
    [metaId, p?.side_businesses]
  );
  const syndicates = useMemo(() => {
    const studioData = p?.music_studio || {};
    const { studioMeta, streamMeta, churchMeta, cyberMeta, assassinMeta } = localSyndicateMetas;
    const studioBooths = studioData.booths || [];
    const streamStudios = streamMeta.studios || [];
    const churchSanctuaries = churchMeta.sanctuaries || [];
    const cyberHubs = cyberMeta.hubs || [];
    const assassinCells = assassinMeta.cells || [];
    return [
      {
        id: "musicstudio",
        name: "Music Studio",
        icon: Music,
        level: Number(studioData.level || 1),
        rep: Number(studioData.reputation || 0),
        momentum: Math.min(100, Number(studioMeta.momentum || studioData.momentum || 0)),
        active: studioBooths.filter((b) => b?.trackId).length,
        total: Math.max(1, studioBooths.length || 1),
        ready: studioBooths.filter((b) => b?.trackId && nowSec >= Number(b.end || 0)).length,
        operators: (studioMeta.convertedArtists || []).length + (studioData.signed_artists || []).length,
        opLabel: "Artists",
      },
      {
        id: "streaming",
        name: "Streaming Net",
        icon: Tv,
        level: Number(streamMeta.level || 1),
        rep: Number(streamMeta.reputation || 0),
        momentum: Math.min(100, Number(streamMeta.momentum || 0)),
        active: streamStudios.filter((s) => s?.formatId).length,
        total: Math.max(1, streamStudios.length || 1),
        ready: streamStudios.filter((s) => s?.formatId && nowSec >= Number(s.end || 0)).length,
        operators: (streamMeta.convertedStreamers || []).length,
        opLabel: "Streamers",
      },
      {
        id: "church",
        name: "Church Ministry",
        icon: Church,
        level: Number(churchMeta.level || 1),
        rep: Number(churchMeta.reputation || 0),
        momentum: Math.min(100, Number(churchMeta.momentum || 0)),
        active: churchSanctuaries.filter((s) => s?.serviceId).length,
        total: Math.max(1, churchSanctuaries.length || 1),
        ready: churchSanctuaries.filter((s) => s?.serviceId && nowSec >= Number(s.end || 0)).length,
        operators: (churchMeta.convertedPastors || []).length,
        opLabel: "Pastors",
      },
      {
        id: "cyberfraud",
        name: "Cyber Syndicate",
        icon: ShieldAlert,
        level: Number(cyberMeta.level || 1),
        rep: Number(cyberMeta.reputation || 0),
        momentum: Math.min(100, Number(cyberMeta.momentum || 0)),
        active: cyberHubs.filter((h) => h?.opId).length,
        total: Math.max(1, cyberHubs.length || 1),
        ready: cyberHubs.filter((h) => h?.opId && nowSec >= Number(h.end || 0)).length,
        operators: (cyberMeta.convertedFraudsters || cyberMeta.convertedOperators || []).length,
        opLabel: "Fraudsters",
      },
      {
        id: "assassins",
        name: "Assassins School",
        icon: Crosshair,
        level: Number(assassinMeta.level || 1),
        rep: Number(assassinMeta.reputation || 0),
        momentum: Math.min(100, Number(assassinMeta.momentum || 0)),
        active: assassinCells.filter((c) => c?.contractId).length,
        total: Math.max(1, assassinCells.length || 1),
        ready: assassinCells.filter((c) => c?.contractId && nowSec >= Number(c.end || 0)).length,
        operators: (assassinMeta.convertedAssassins || []).length,
        opLabel: "Assassins",
      },
    ];
  }, [p?.music_studio, localSyndicateMetas, nowSec]);
  const assetBreakdown = [
    { label: "Clean Bank Cash", value: cleanCash, color: "bg-sky-400", text: "text-sky-400" },
    { label: "Vaulted Dirty Cash", value: protectedDirty, color: "bg-emerald-400", text: "text-emerald-400" },
    { label: "Exposed Street Cash", value: exposedDirty, color: "bg-amber-400", text: "text-amber-400" },
    { label: "Estates & Luxury", value: estateValue, color: "bg-purple-400", text: "text-purple-400" },
    { label: "Stash & Armory", value: stashValue + gearCount * 15000, color: "bg-rose-400", text: "text-rose-400" },
  ];
  const totalAlloc = Math.max(1, assetBreakdown.reduce((a, b) => a + b.value, 0));
  const handleClaimAchievement = (a) => {
    const res = act("claim_achievement", { id: a.id });
    if (res?.ok) {
      const title = a.title || a.name;
      const badgeTitle = res?.result?.badge?.badge_name || a.badgeName || `${title} Badge`;
      const sp = a.rewardSp ?? a.reward_ap ?? 0;
      const ptsGain = a.rewardPts ?? a.reward_season ?? 0;
      toast.success(`Badge Unlocked: "${badgeTitle}"! +${sp} SP & +${ptsGain} Season Pts`);
    }
  };
  const handleClaimAll = () => {
    const res = act("claim_all_achievements");
    if (res?.ok && res?.result) {
      const r = res.result;
      toast.success(`Claimed ${r.count} achievement badge${r.count === 1 ? "" : "s"}! +${r.totalAp} SP & +${r.totalSeason} Season Pts`);
    }
  };
  return (
    <div className="space-y-2.5" data-testid="stats-achievements-page">
      <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Crown className="h-3.5 w-3.5 text-gold shrink-0" />
              <span className="font-display text-sm uppercase text-zinc-100 truncate">{p.name || "The Boss"}</span>
              <span className="rounded-[4px] border border-gold/30 bg-gold/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-gold truncate">{curDiv.name}</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono text-zinc-400 tabular-nums">
              <span>L<b className="text-zinc-100">{p.level}</b></span>
              <span className="uppercase text-gold">{p.district}</span>
              <span>NW <b className="text-kgreen">{money(netWorth)}</b></span>
              <span>Val <b className="text-gold">{money(totalEnterpriseWorth)}</b></span>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {claimableCount > 0 && (
              <Btn size="sm" variant="gold" disabled={busy} onClick={handleClaimAll} data-testid="claim-all-achievements-btn">
                <Gift className="h-3 w-3" /><span>{claimableCount}</span>
              </Btn>
            )}
            <button
              type="button"
              onClick={() => setShowFullDashboard(true)}
              className="btn-press inline-flex h-7 items-center gap-1 rounded-[5px] bg-gold px-2 text-[10px] font-mono font-bold uppercase text-ink"
              data-testid="stats-open-executive-dashboard-btn"
              title="Open 6-Tab Command Room"
            >
              <BarChart2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Room</span>
            </button>
          </div>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-[10px] font-mono">
            <span className="text-zinc-400" data-testid="achievements-progress-chip">
              Badges {earnedBadgesCount}/{totalAch} ({completionPct}%)
            </span>
            <span className="text-gold font-bold tabular-nums">{unlockedCount - claimedCount} ready</span>
          </div>
          <Bar pct={completionPct} color="gold" />
        </div>
      </div>
      <NetWorthRankBadges netWorth={netWorth} />
      <div className="grid grid-cols-3 gap-0.5 rounded-[7px] border border-zinc-800 bg-zinc-950/80 p-0.5">
        {[{ id: "all", label: "All", icon: Sparkles }, { id: "stats", label: "Stats", icon: BarChart3 }, { id: "achievements", label: "Trophies", icon: Award, badge: claimableCount },].map((tab) => {
          const Icon = tab.icon;
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setView(tab.id)}
              title={tab.label}
              aria-label={tab.label}
              data-testid={`stats-tab-${tab.id}`}
              className={`btn-press flex h-8 items-center justify-center gap-1.5 rounded-[5px] px-2 text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                active ? "bg-gold text-ink" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
              {tab.badge > 0 && (
                <span className={`rounded px-1 font-mono text-[9px] font-black ${active ? "bg-ink/20 text-ink" : "bg-blood text-white"}`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {(view === "all" || view === "stats") && (
        <div className="space-y-2.5" data-testid="player-stats-section">
          <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gold"><PieChart className="h-3.5 w-3.5" /> Net Worth Mix</div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-bold text-kgreen tabular-nums">{money(totalEnterpriseWorth)}</span>
                <button type="button" onClick={() => openMore("season")} className="text-[10px] font-mono text-zinc-400 hover:text-gold">Rank →</button>
              </div>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900 flex">
              {assetBreakdown.map((item) => {
                const pct = Math.max(0, (item.value / totalAlloc) * 100);
                if (pct <= 0) return null;
                return (
                  <div key={item.label} className={`${item.color} h-full`} style={{ width: `${pct}%` }} title={`${item.label}: ${money(item.value)} (${pct.toFixed(1)}%)`} />
                );
              })}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {assetBreakdown.map((item) => {
                const pct = ((item.value / totalAlloc) * 100).toFixed(0);
                return (
                  <div key={item.label} className="rounded-[5px] border border-zinc-800 bg-ink/60 px-2 py-1">
                    <div className="flex items-center gap-1 text-[9px] text-zinc-400 truncate"><span className={`h-1.5 w-1.5 rounded-full ${item.color} shrink-0`} /><span className="truncate">{item.label}</span></div>
                    <div className={`font-mono text-[11px] font-bold tabular-nums ${item.text} truncate`}>{money(item.value)} <span className="text-[9px] text-zinc-500">{pct}%</span></div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-kgreen"><Coins className="h-3.5 w-3.5" /> Cashflow</div>
              <button type="button" onClick={() => openMore("statement")} className="text-[10px] font-mono text-gold hover:underline">30D Ledger →</button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <Stat label="Lifetime" value={money(lifetimeEarned)} color="text-gold" sub={`30D +${money(ledger30d.inflow)}`} />
              <Stat label="Net Worth" value={money(netWorth)} color="text-kgreen" sub="Clean + Assets" />
              <Stat label="Clean" value={money(cleanCash)} color="text-kgreen" sub={`Fronts +${money(d.late?.declared_total || 0)}`} />
              <Stat label="Dirty" value={money(dirtyCash)} color="text-gold" sub={exposedDirty > 0 ? `${money(exposedDirty)} risk` : "Vaulted"} />
              <Stat label="Hustle /m" value={money(d.rate || 0)} sub={`+${money(passiveDailyDirty)}`} />
              <Stat label="Daily Net" value={`${netDailyOperating >= 0 ? "+" : ""}${money(netDailyOperating)}`} color={netDailyOperating >= 0 ? "text-kgreen" : "text-blood"} sub={`Pay ${money(dailyPayroll)}`} />
              <Stat label="Vault Cap" value={money(vCap)} sub="Shielded" />
              <Stat label="Assets" value={money(estateValue + stashValue)} sub={`${money(estateValue)} · ${money(stashValue)}`} />
            </div>
          </div>
          <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gold"><Activity className="h-3.5 w-3.5" /> Syndicates</div>
              <span className="font-mono text-[10px] text-zinc-400 tabular-nums">{stashSummary.totalCount || 0} stash</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {syndicates.map((syn) => {
                const Icon = syn.icon;
                return (
                  <button
                    key={syn.id}
                    type="button"
                    onClick={() => setTab(syn.id)}
                    className="btn-press rounded-[5px] border border-zinc-800 bg-ink/60 p-2 text-left hover:border-gold/60 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 font-display text-[10px] uppercase text-zinc-100 truncate">
                        <Icon className="h-3 w-3 text-gold shrink-0" />
                        <span className="truncate">{syn.name}</span>
                      </span>
                      {syn.ready > 0 && (<span className="rounded bg-kgreen px-1 font-mono text-[9px] font-black text-ink">{syn.ready}</span>)}
                    </div>
                    <div className="mt-1 font-mono text-[10px] font-bold text-gold tabular-nums">L{syn.level} · {fmt(syn.rep)}</div>
                    <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-zinc-900"><div className="h-full bg-gold" style={{ width: `${syn.momentum}%` }} /></div>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blood"><Swords className="h-3.5 w-3.5" /> Combat</div>
              <span className="font-mono text-[10px] text-zinc-500 tabular-nums">M{bEff.muscle} S{bEff.stealth} B{bEff.brains} W{bEff.wheels}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <Stat label="Attack" value={fmt(totalPower)} color="text-blood" />
              <Stat label="Defense" value={fmt(totalDefence)} color="text-sky-400" sub={`${d.base_integrity ?? 100}% base`} />
              <Stat label="Boss Pwr" value={fmt(bossPower)} sub={`${bossStatsTotal} pts · ${unlockedSkills}p`} />
              <Stat label="Crew Pwr" value={fmt(crewPower)} sub={`${equippedLoadoutCount} gear`} />
              <Stat label="Season" value={fmt(pts)} color="text-gold" />
              <Stat label="Ranked" value={`${rankedWins}W-${rankedLosses}L`} color="text-kgreen" sub={`${rankedWinRate}%`} />
              <Stat label="Dons Beat" value={fmt(defeatedDons)} color="text-gold" />
              <Stat label="Heat" value={`${Math.round(p.heat || 0)}%`} color={p.heat >= 60 ? "text-blood" : "text-zinc-200"} sub={`${heatStars(p.heat)}/5★`} />
            </div>
          </div>
          <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gold"><Building className="h-3.5 w-3.5" /> Empire & Workforce</div>
              <span className="font-mono text-[10px] text-zinc-500 tabular-nums">{avgMorale}% morale</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <Stat label="Plots" value={`${unlockedPlots}/${totalPlots}`} sub={`${activeHustles} active`} />
              <Stat label="Managers" value={fmt(managedPlots)} />
              <Stat label="Fronts" value={fmt(frontSlotsCount)} />
              <Stat label="Crew" value={`${crewCount}/${crewCap}`} sub={injuredCrew > 0 ? `${injuredCrew} clinic` : "Healthy"} />
              <Stat label="Armory" value={fmt(gearCount)} sub={`${equippedLoadoutCount} eq`} />
              <Stat label="Facilities" value={fmt(installedFacilities)} sub={`${luxuryOwnedCount} lux`} />
              <Stat label="Stash" value={fmt(stashSummary.totalCount || 0)} sub={money(stashValue)} />
              <Stat label="Allies" value={fmt(unlockedRelations)} sub={`${p.skill_points || 0} SP`} />
            </div>
          </div>
          <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gold"><TrendingUp className="h-3.5 w-3.5" /> Betting & Streak</div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <Stat label="Wagers" value={fmt(betsPlaced)} sub={`${betsWon}W/${betsLost}L`} />
              <Stat label="Win Rate" value={`${betWinRate}%`} color="text-kgreen" />
              <Stat label="Best Win" value={money(bestBetWin)} color="text-gold" />
              <Stat label="Streak" value={`${streakDays}d`} sub={`${fmt(p.pass?.xp || 0)} XP`} />
            </div>
          </div>
        </div>
      )}
      {(view === "all" || view === "achievements") && (
        <div className="space-y-2.5" data-testid="achievements-section">
          <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5" data-testid="earned-badges-showcase">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-200">
                <Trophy className="h-3.5 w-3.5 text-gold" /> Badges
              </div>
              <span className="font-mono text-[10px] font-bold text-gold tabular-nums" data-testid="earned-badges-counter">
                {earnedBadgesCount}/{totalAch}
              </span>
            </div>
            {earnedBadges.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {earnedBadges.map((b) => {
                  const tierStyle = BADGE_TIER_STYLE[b.tier] || BADGE_TIER_STYLE.bronze;
                  const badgeTitle = b.earnedBadge?.badge_name || b.badgeName || `${b.title || b.name} Badge`;
                  return (
                    <span
                      key={b.id}
                      data-testid={`earned-badge-${b.id}`}
                      className={`inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-semibold ${tierStyle.pill}`}
                    >
                      <Award className="h-3 w-3 shrink-0" />
                      <span>{badgeTitle}</span>
                    </span>
                  );
                })}
              </div>
            ) : (
              <div className="text-[11px] text-zinc-500">Complete milestones below to earn badges.</div>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {ACH_CATEGORIES.map((c) => {
              const active = catFilter === c.id;
              const catItems = c.id === "all" ? achItems : achItems.filter((a) => a.category === c.id);
              const catClaimable = catItems.filter((a) => a.claimable).length;
              return (
                <button
                  key={c.id}
                  onClick={() => setCatFilter(c.id)}
                  data-testid={`ach-filter-${c.id}`}
                  className={`btn-press flex items-center gap-1 rounded-[5px] border px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                    active ? "border-gold bg-gold text-ink" : "border-zinc-800 bg-surface text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <span>{c.label.split(" ")[0]}</span>
                  {catClaimable > 0 && (<span className={`rounded px-1 font-mono text-[9px] font-black ${active ? "bg-ink/20 text-ink" : "bg-blood text-white"}`}>{catClaimable}</span>)}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" data-testid="achievements-list">
            {filteredAchievements.map((a) => {
              const isMoneyUnit = a.isMoney ?? (a.unit === "cedi");
              const valFormatted = isMoneyUnit ? money(a.current) : fmt(a.current);
              const targetFormatted = isMoneyUnit ? money(a.target) : fmt(a.target);
              const title = a.title || a.name;
              const badgeTitle = a.badgeName || `${title} Badge`;
              const tierStyle = BADGE_TIER_STYLE[a.tier] || BADGE_TIER_STYLE.bronze;
              const rewardSp = a.rewardSp ?? a.reward_ap ?? 0;
              const rewardPts = a.rewardPts ?? a.reward_season ?? 0;
              return (
                <div
                  key={a.id}
                  data-testid={`achievement-card-${a.id}`}
                  className={`flex flex-col justify-between rounded-[6px] border p-2.5 transition-colors ${
                    a.claimable ? "border-gold/60 bg-gold/5" : a.claimed ? "border-kgreen/35 bg-kgreen/5" : "border-zinc-800 bg-surface"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display text-xs uppercase text-zinc-100 truncate">{title}</div>
                        {a.desc && <p className="mt-0.5 text-[10px] text-zinc-400 line-clamp-1">{a.desc}</p>}
                      </div>
                      {a.claimed && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-kgreen" title="Badge Earned" />
                      )}
                    </div>
                    <div className="mt-1.5">
                      <div className="mb-1 flex items-center justify-between text-[10px] font-mono tabular-nums">
                        <span className="text-zinc-400">{valFormatted} / {targetFormatted}</span>
                        <span className={a.unlocked ? "text-gold font-bold" : "text-zinc-500"}>{a.pct}%</span>
                      </div>
                      <Bar pct={a.pct} color={a.claimed ? "green" : a.unlocked ? "gold" : "red"} />
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-zinc-800/60 pt-1.5">
                    <div className="flex items-center gap-1 font-mono text-[10px] min-w-0">
                      <span className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 border truncate ${tierStyle.chip}`} title={badgeTitle}>
                        <Award className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{rewardSp}SP · {rewardPts}pt</span>
                      </span>
                    </div>
                    {!a.claimed && (
                      <Btn size="sm" variant={a.claimable ? "gold" : "ghost"} disabled={!a.claimable || busy} onClick={() => handleClaimAchievement(a)} data-testid={`claim-achievement-${a.id}`}>
                        {a.claimable ? "Claim" : "Locked"}
                      </Btn>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {showFullDashboard && (
        <Suspense fallback={null}>
          <GrowthDashboardModal isOpen={showFullDashboard} onClose={() => setShowFullDashboard(false)} playerStats={{netWorth, cleanCash, dirtyCash, influence: p?.level || 15,}} />
        </Suspense>
      )}
    </div>
  );
}
