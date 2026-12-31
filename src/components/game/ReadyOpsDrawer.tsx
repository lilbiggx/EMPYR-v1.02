import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {AlertTriangle, BellRing, CheckCircle2, Coins, Crosshair, Flame, Gift, HeartPulse, ShieldAlert, Sparkles, Swords, X,} from "lucide-react";
import { useGame } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { collectGlobalReadyOps, type GlobalReadyOpItem, type ReadyOpCategory } from "../../lib/globalReadyOps";
import { getRivalLeaderPersona } from "../../lib/npcPersonas";
import { getRivalTierBucketLabel, resolveRaidGeneral } from "../compound/rivalBaseData";
import { cedi } from "../../lib/fmt";
import { toast } from "../../lib/toastGate";
export default function ReadyOpsDrawer() {
  const readyOpsOpen = useGame((s) => s.readyOpsOpen);
  if (!readyOpsOpen) return null;
  return <ReadyOpsDrawerInner />;
}
function ReadyOpsDrawerInner() {
  const player = useGame((s) => s.player);
  const derived = useGame((s) => s.derived);
  const config = useGame((s) => s.config);
  const setReadyOpsOpen = useGame((s) => s.setReadyOpsOpen);
  const setTab = useGame((s) => s.setTab);
  const openMore = useGame((s) => s.openMore);
  const openTacticalArena = useGame((s) => s.openTacticalArena);
  const act = useGame((s) => s.act);
  const now = useNow(1000);
  const [filter, setFilter] = useState<"all" | ReadyOpCategory>("all");
  const summary = useMemo(() => collectGlobalReadyOps(player, derived, now), [player, derived, now]);
  const visibleItems = useMemo(() => {if (filter === "all") return summary.items; return summary.items.filter((it) => it.category === filter);}, [summary.items, filter]);
  const instantClaimItems = useMemo(
    () =>
      summary.items.filter(
        (it) =>
          it.action.type === "daily_claim" ||
          it.action.type === "contract_claim" ||
          it.action.type === "collect_all_fronts" ||
          it.action.type === "collect_batches"
      ),
    [summary.items]
  );
  const handleCollectAllReady = () => {
    let swept = 0;
    for (const it of instantClaimItems) {
      const a = it.action;
      if (a.type === "daily_claim") {
        act("daily_claim", {}, { silent: true });
        swept++;
      } else if (a.type === "contract_claim") {
        act("contract_claim", { idx: a.idx }, { silent: true });
        swept++;
      } else if (a.type === "collect_all_fronts") {
        act("collect", { hid: "all" }, { silent: true });
        swept++;
      } else if (a.type === "collect_batches") {
        for (const bid of a.batchIds) act("collect_batch", { bid }, { silent: true });
        swept++;
      }
    }
    if (swept > 0) {
      toast.success(`Collected & claimed ${swept} ready payout${swept > 1 ? "s" : ""} across your empyr.`);
    }
  };
  const handleAction = (item: GlobalReadyOpItem) => {
    const a = item.action;
    if (a.type === "daily_claim") {act("daily_claim", {}, {onResult: (res: any) => {toast.success(`Day ${res?.streak || 1} login reward claimed!`);},}); return;}
    if (a.type === "contract_claim") {act("contract_claim", { idx: a.idx }, {onResult: () => {toast.success("Contract reward claimed.");},}); return;}
    if (a.type === "collect_all_fronts") {act("collect", { hid: "all" }, {onResult: (res: any) => {if (Number(res?.total || 0) > 0) {toast.success(`Collected ${cedi(res.total)} from active fronts.`);}},}); return;}
    if (a.type === "collect_batches") {
      for (const bid of a.batchIds) {act("collect_batch", { bid });}
      toast.success(`Collected ${a.batchIds.length} laundered batch${a.batchIds.length > 1 ? "es" : ""}.`);
      return;
    }
    if (a.type === "tab") {
      setReadyOpsOpen(false);
      setTab(a.tab, { skipPrompt: true });
      return;
    }
    if (a.type === "more") {
      setReadyOpsOpen(false);
      openMore(a.moreTab);
      return;
    }
    if (a.type === "defend_raid") {
      const raid = player?.raid;
      if (!raid) {
        setReadyOpsOpen(false);
        openMore("rivalevents");
        return;
      }
      const rivalObj = (config?.rivals || []).find((r: any) => r.id === raid.rival);
      const raidGen = resolveRaidGeneral(player, raid);
      const raidTierLabel = getRivalTierBucketLabel(raid.tierBucket || "low");
      const persona = getRivalLeaderPersona(raid.rival);
      setReadyOpsOpen(false);
      openTacticalArena({
        kind: "confront_raid",
        rivalId: raid.rival,
        title: `Defend Compound vs ${rivalObj?.name || "Raiders"}`,
        enemyName: raidGen?.name || rivalObj?.name || "Rival Raiders",
        enemyBoss: raidGen ? `${raidGen.rank} · ${rivalObj?.name || "Raiders"}` : raid.generalRank || "Raid Commander",
        enemyPower: raid.attack,
        enemyLook: raidGen?.look || persona?.look,
        enemyGender: raidGen?.gender || persona?.gender,
        enemyGear: raidGen?.loadout,
        enemyStats: raidGen?.crewStats,
        enemyGeneralId: raidGen?.id || raid.generalId,
        enemyGeneralRank: raidGen?.rank || raid.generalRank,
        enemyTraits: [`${raidTierLabel} Raid Squad`, "Live Perimeter Defense"],
        rewardPreview: `Defend vault & seize ~${cedi(Math.floor(raid.attack * 25 + (player?.level || 1) * 60))} Dirty`,
        actionType: "confront_raid",
        actionPayload: {},
      });
      return;
    }
    if (a.type === "defend_turf") {
      const rivalObj = (config?.rivals || []).find((r: any) => r.id === a.rivalId);
      const persona = getRivalLeaderPersona(a.rivalId);
      const enemyPower = Math.max(40, Math.round(Number(a.power) || 85));
      setReadyOpsOpen(false);
      openTacticalArena({
        kind: "defend_turf_threat",
        rivalId: a.rivalId,
        title: a.isReclaim ? `Reclaim ${a.label}` : `Repel ${rivalObj?.name || a.label}`,
        enemyName: rivalObj?.boss || "Rival Enforcer",
        enemyBoss: `${rivalObj?.name || "Rival Crew"} · Turf Force`,
        enemyPower,
        enemyLook: persona?.look,
        enemyGender: persona?.gender,
        enemyTraits: [a.isReclaim ? "Occupied Territory" : "Turf Encroachment Squad", "Accra Underworld"],
        rewardPreview: `Win: ~${cedi(Math.floor(enemyPower * 16 + (player?.level || 1) * 90))} Dirty + Reclaim Turf`,
        actionType: "defend_turf_threat",
        actionPayload: { rival: a.rivalId },
        onConfirmCallback: (res: any) => {
          if (res?.won) {toast.success(`Turf defended! Claimed ${cedi(res.loot || 0)}.`);} else if (res?.isDraw) {toast.info("Turf standoff — enemy pushed back temporarily.");} else {toast.error(`Skirmish lost.${res?.injuredCrew ? ` ${res.injuredCrew} admitted to Clinic.` : ""} Heat spiked.`);}
        },
      });
    }
  };
  const renderIcon = (item: GlobalReadyOpItem) => {
    if (item.id.includes("raid") || item.id.includes("seized") || item.id.includes("threat")) {return <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />;}
    if (item.id.includes("crisis")) return <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />;
    if (item.id.includes("injured")) return <HeartPulse className="h-4 w-4 text-rose-400 shrink-0" />;
    if (item.id.includes("heat")) return <Flame className="h-4 w-4 text-amber-400 shrink-0" />;
    if (item.id.includes("daily_login") || item.id.includes("contract")) {return <Gift className="h-4 w-4 text-[#C5A059] shrink-0" />;}
    if (item.id.includes("skill")) return <Sparkles className="h-4 w-4 text-[#C5A059] shrink-0" />;
    if (item.id.includes("heist")) return <Crosshair className="h-4 w-4 text-emerald-400 shrink-0" />;
    return <Coins className="h-4 w-4 text-emerald-400 shrink-0" />;
  };
  const accentBorder = (accent: GlobalReadyOpItem["accent"]) => {
    if (accent === "red") return "border-rose-500/45 bg-rose-950/35 dark:bg-[#1B1317]";
    if (accent === "amber") return "border-amber-500/45 bg-amber-950/35 dark:bg-[#1B1812]";
    if (accent === "cyan") return "border-cyan-500/40 bg-cyan-950/35 dark:bg-[#121A20]";
    if (accent === "gold") return "border-gold/50 bg-amber-950/30 dark:bg-[#191712]";
    return "border-emerald-500/40 bg-emerald-950/35 dark:bg-[#121C18]";
  };
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center bg-black/75 backdrop-blur-[3px] p-3 pt-10 sm:pt-16"
      onClick={() => setReadyOpsOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Ready Operations & Alerts"
      data-testid="ready-ops-drawer"
    >
      <div
        className="flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-[14px] border border-zinc-700/85 dark:border-white/[0.1] bg-ink dark:bg-[#10141C] text-zinc-100 shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-zinc-800/90 dark:border-white/[0.08] bg-surface dark:bg-[#151A24] px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <BellRing className="h-4 w-4 text-gold shrink-0" />
            <div className="font-display text-sm font-black uppercase tracking-wide text-zinc-100 truncate">Ready Ops</div>
            <span className="font-mono text-[10.5px] font-bold text-zinc-400 tabular-nums shrink-0">{summary.counts.total}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {instantClaimItems.length >= 2 && (
              <button
                type="button"
                onClick={handleCollectAllReady}
                data-testid="ready-ops-collect-all-btn"
                title={`Claim All (${instantClaimItems.length})`}
                className="btn-press inline-flex h-8 items-center gap-1 rounded-[6px] border border-emerald-400/70 bg-emerald-500 px-2.5 font-mono text-[10px] font-black uppercase text-[#07140D] hover:brightness-110"
              >
                <Coins className="h-3.5 w-3.5 shrink-0" />
                <span>All ({instantClaimItems.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setReadyOpsOpen(false)}
              aria-label="Close Ready Ops"
              data-testid="ready-ops-close-btn"
              className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] border border-zinc-800 dark:border-white/[0.08] bg-surface2 text-zinc-200 hover:border-gold hover:text-gold"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="shrink-0 border-b border-zinc-800/80 dark:border-white/[0.07] bg-zinc-900/50 dark:bg-[#121620] px-2.5 py-1.5">
          <div className="grid grid-cols-4 gap-1 rounded-[6px] border border-zinc-800 bg-zinc-950/60 p-0.5">
            {[
              { id: "all", label: "All", icon: BellRing, count: summary.counts.total },
              { id: "alerts", label: "Alerts", icon: AlertTriangle, count: summary.counts.alerts },
              { id: "daily", label: "Daily", icon: Gift, count: summary.counts.daily },
              { id: "ops", label: "Ops", icon: Coins, count: summary.counts.ops },
            ].map((tab) => {
              const active = filter === tab.id;
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as "all" | ReadyOpCategory)}
                  data-testid={`ready-ops-filter-${tab.id}`}
                  title={`${tab.label} (${tab.count})`}
                  aria-label={`${tab.label} (${tab.count})`}
                  className={`btn-press flex h-7 items-center justify-center gap-1 rounded-[4px] px-1.5 text-[10px] font-mono font-black tabular-nums transition-colors ${
                    active
                      ? "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70"
                  }`}
                >
                  <TabIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline font-sans uppercase">{tab.label}</span>
                  <span className={active ? "opacity-90" : "text-zinc-500"}>{tab.count}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y p-2.5 space-y-1.5">
          {visibleItems.length === 0 ? (
            <div className="rounded-[8px] border border-emerald-500/30 bg-emerald-950/15 p-5 text-center space-y-1.5" data-testid="ready-ops-empty" >
              <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-400" />
              <div className="font-display text-xs font-black uppercase text-zinc-100">All Clear</div>
            </div>
          ) : (
            visibleItems.map((item) => (
              <div key={item.id} className={`flex items-center justify-between gap-2 rounded-[8px] border px-2.5 py-2 ${accentBorder(item.accent)}`} data-testid={`ready-op-item-${item.id}`} >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {renderIcon(item)}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-zinc-100 truncate leading-tight">{item.label}</div>
                    <div className="text-[10.5px] text-zinc-400 truncate leading-tight mt-0.5">{item.detail}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAction(item)}
                  data-testid={`ready-op-action-${item.id}`}
                  className={`btn-press shrink-0 inline-flex h-8 items-center gap-1 rounded-[6px] border px-2.5 font-mono text-[10px] font-black uppercase whitespace-nowrap ${
                    item.accent === "red"
                      ? "border-rose-400 bg-rose-600 text-white hover:bg-rose-500"
                      : item.accent === "gold"
                      ? "border-[#9E6A14] dark:border-[#D4B06A] bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117] hover:brightness-110"
                      : "border-emerald-500/60 bg-emerald-600 text-white hover:bg-emerald-500"
                  }`}
                >
                  {(item.action.type === "defend_raid" || item.action.type === "defend_turf") && (<Swords className="h-3 w-3 shrink-0" />)}
                  <span>{item.actionLabel}</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
