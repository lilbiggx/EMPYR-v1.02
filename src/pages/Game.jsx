import React, { Suspense, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useGame, useGamePick, gameClock } from "../store/game";
import { accruedPlot, dayKey, hustleManagers } from "../engine/gameEngine";
import Hud from "../components/game/Hud";
import { BellRing, Building2, Compass, Landmark, Lock, MapPin, Search } from "lucide-react";
import { getBuildingFogLockInfo } from "../engine/fogLock";
import RaidBanner from "../components/game/RaidBanner";
import { useNow } from "../hooks/useNow";
import { useTestToolsEnabled } from "../lib/devMode";
const scheduleOfflineNotifications = (...args) => {
  import("../lib/notifications").then((m) => m.scheduleOfflineNotifications(...args)).catch(() => {});
};
import { pingServerPresence, flushPendingCloudSave } from "../lib/firebase";
import { canonicalTabKey, getLazyTab, preloadHotTabs, preloadTab } from "../lib/tabRegistry";
import { BESPOKE_COMPOUND_TABS } from "../lib/uiLayers";
import { lazyWithRetry } from "../lib/lazyWithRetry";
import Empire, { preloadCity3D } from "./tabs/Empire";
import BottomSheet from "../components/game/BottomSheet";
import emblemCrest from "../assets/images/empyr_emblem_crest_1798649760920.jpg";
const Onboarding = lazyWithRetry(() => import("./Onboarding"));
const WelcomeSheet = lazyWithRetry(() => import("../components/game/WelcomeSheet"));
const AdModal = lazyWithRetry(() => import("../components/game/AdModal"));
const ArrestModal = lazyWithRetry(() => import("../components/game/ArrestModal"));
const RaidAlertModal = lazyWithRetry(() => import("../components/game/RaidAlertModal"));
const HeistEventPopupModal = lazyWithRetry(() => import("../components/game/HeistEventPopupModal"));
const PurchaseConfirmModal = lazyWithRetry(() => import("../components/game/PurchaseConfirmModal"));
const FpsOverlay =
  typeof __GE_TEST_TOOLS__ !== "undefined" && __GE_TEST_TOOLS__
    ? lazyWithRetry(() => import("../components/game/testtools/FpsOverlay"))
    : () => null;
const ArchrivalModal = lazyWithRetry(() => import("../components/game/ArchrivalModal"));
const AwaySummary = lazyWithRetry(() => import("../components/game/AwaySummary"));
const BattlePlayback = lazyWithRetry(() => import("../components/game/BattlePlayback"));
const TacticalPvEArena = lazyWithRetry(() => import("../components/game/TacticalPvEArena"));
const PreFightLoadoutDrawer = lazyWithRetry(() => import("../components/game/PreFightLoadoutDrawer"));
const QuickJumpModal = lazyWithRetry(() => import("../components/game/QuickJumpModal"));
const ReadyOpsDrawer = lazyWithRetry(() => import("../components/game/ReadyOpsDrawer"));
const EmpireGoOutModal = lazyWithRetry(() => import("../components/game/EmpireGoOutModal"));
const StoryModal = lazyWithRetry(() => import("../components/game/StoryModal"));
const LockdownEscape3D = lazyWithRetry(() => import("../combat/LockdownEscape3D"));
const RoguelikeHeistModal = lazyWithRetry(() => import("../components/game/RoguelikeHeistModal"));
const CarChaseModal = lazyWithRetry(() => import("../components/game/CarChaseModal"));
import FloatingFeedbackLayer from "../components/game/FloatingFeedbackLayer";
import { useRunStore } from "../stores/useRunStore";
const HustlePlotsTab = () => <Empire forceListMode />;
const TAB_SHEET_META = {
  hustle_plots: { title: "All Turf Plots", kicker: "District Control · 33 Turf Plots" },
  crew: { title: "Crew Squad & Operations", kicker: "Operatives, Mercs & Armory" },
  crew_ops: { title: "Street Crew Operations", kicker: "Tactical Street Mini-Games" },
  heists: { title: "Heist Staging Yard", kicker: "Crew Briefings & Big Scores" },
  market: { title: "Underworld Market", kicker: "Crew Trading & Black Market" },
  vault: { title: "Safehouse Vault", kicker: "Dirty Cash Shield & Raid Protection" },
  mansion: { title: "Home Base Compound", kicker: "8-Plot Syndicate Command HQ", fullBleed: true, maxH: "86dvh" },
  farm: { title: "Herbal Farmstead", kicker: "Cultivation, Greenhouses & Harvest", fullBleed: true, maxH: "86dvh" },
  methlab: { title: "Synthesis Lab", kicker: "Chemical Processing & Batch Cooks", fullBleed: true, maxH: "86dvh" },
  mining: { title: "Gold Mine Operations", kicker: "Obuasi Shafts & Bullion Refining", fullBleed: true, maxH: "86dvh" },
  musicstudio: { title: "Highlife Music Studio", kicker: "Record Label, Artists & Royalties" },
  streaming: { title: "Live Streaming Studio", kicker: "Creator Network & Broadcasts" },
  xstudio: { title: "Velvet Midnight Films", kicker: "X-Rated Film Studio & Directors" },
  church: { title: "Mega Church Ministry", kicker: "Revivals, Pastors & Offerings" },
  cyberfraud: { title: "Cyber Scam Hub", kicker: "Server Racks & Digital Wire Ops" },
  robbery: { title: "Assassins School", kicker: "Shadow Contracts & Armed Robberies" },
  workshop: { title: "Blacksmith Forge", kicker: "Weapon Crafting & Gear Mods", fullBleed: true, maxH: "86dvh" },
  medical: { title: "Underground Hospital", kicker: "Trauma Care & Crew Recovery" },
  heat: { title: "Police Precinct HQ", kicker: "Wanted Stars, Bribes & Heat Control" },
  rivals: { title: "Syndicate War Room", kicker: "11 Rival Syndicates, Raids & PvP" },
  rivalevents: { title: "Turf Defense & Raids", kicker: "Active Rival Clashes & Events" },
  areadon: { title: "Area Don Stronghold", kicker: "District Arch-Rival & Direct Strikes" },
  bigman: { title: "Big Man Contacts", kicker: "Political Immunity & Elite Favors" },
  mercs: { title: "Mercenary Guild", kicker: "Hire & Rent Street Operatives" },
  skills: { title: "Boss Skill Tree", kicker: "Specialist Nodes, Synergies & Compound HQ" },
  mastery: { title: "Syndicate Mastery", kicker: "Specialization & Milestones" },
  locker: { title: "Crew Armory & 3D Locker", kicker: "Weapons, Armor & Squad Loadouts" },
  inventory: { title: "Armory & Fits Inventory", kicker: "Weapons, Gear & Supplies" },
  statement: { title: "Accra Commercial Bank", kicker: "Cash Flow & Financial Ledger" },
  commodities: { title: "Commodities Exchange", kicker: "Bullion, Contraband & Live Markets" },
  betting: { title: "Underground Casino", kicker: "High-Stakes Street Betting" },
  shop: { title: "VIP Boutique", kicker: "Rare Syndicate Gear & Upgrades" },
  luxury: { title: "Luxury Fleet & Estates", kicker: "Private Jets, Exotic Cars & Real Estate" },
  stats: { title: "Boss Stats & Trophies", kicker: "Growth & Achievements" },
  leaderboard: { title: "Syndicate Leaderboard", kicker: "Top Underworld Bosses" },
  daily: { title: "Daily Rewards", kicker: "Login Bonuses & Streak" },
  settings: { title: "Settings & Preferences", kicker: "Syndicate Setup & Controls" },
  encyclopedia: { title: "Empyr Codex", kicker: "City Lore, Chapters & Field Guide" },
  season: { title: "Ranking & Turf Control", kicker: "Obuasi 33-Turf Standings & SP Milestones" },
  pass: { title: "Season Pass", kicker: "SP Rewards for Crew Training" },
  prestige: { title: "Syndicate Prestige", kicker: "Empyr Reset & Multipliers" },
  girlfriend: { title: "Confidante Lounge", kicker: "Relationships & Social Perks" },
  blackmail: { title: "Blackmail Dossiers", kicker: "Leverage & Extortion" },
  testtools: { title: "Syndicate Test Tools", kicker: "Developer Overrides" },
  more: { title: "Syndicate Command Modules", kicker: "Turf, Ranks & Economy" },
};
function resolveTabComponent(tabKey) {
  if (tabKey === "empire") return Empire;
  if (tabKey === "hustle_plots") return HustlePlotsTab;
  return getLazyTab(tabKey) || HustlePlotsTab;
}
function isBackgroundTickDue(cur, nowSec) {
  const evEnds = cur.global_city_event?.endsAt;
  if ((evEnds && nowSec >= evEnds) || (!evEnds && nowSec >= (cur.global_city_event_next_check || 0))) return true;
  const plots = cur.player_plots || [];
  for (let i = 0; i < plots.length; i++) {
    const pl = plots[i];
    if (pl?.building && nowSec >= (pl.building.end || 0)) return true;
    if (pl?.isUnlocked && pl.hustleID && hustleManagers(cur, pl.hustleID, pl.plotID).length > 0 && accruedPlot(cur, pl.plotID, nowSec) > 0) return true;
  }
  const lastWage = Number(cur.last_wage_day || 0);
  if (lastWage > 100000 && nowSec - lastWage >= 86400) return true;
  if ((cur.crew || []).some((c) => !c.merc) && nowSec - Number(cur.last_crew_need_tick || 0) >= 15) return true;
  if (cur.raid && nowSec >= (cur.raid.resolve_at || 0)) return true;
  if (cur.bank_loan && !cur.bank_loan.liquidated && cur.bank_loan.nextDueAt && nowSec >= cur.bank_loan.nextDueAt) return true;
  if ((cur.heists || []).some((h) => nowSec < (h.end || 0) && (h.events || []).some((ev) => !ev.resolved && nowSec >= (ev.expires_at || 0) && (ev.expires_at || 0) <= (h.end || 0)))) return true;
  if ((cur.rentals || []).some((r) => nowSec >= (r.end || 0))) return true;
  if ((cur.arrested_until || 0) > 0 && nowSec >= cur.arrested_until) return true;
  if (cur.big_man_perks?.includes("trotro_union") && nowSec - Number(cur.trotro_last_payout || 0) >= 259200) return true;
  if (((cur.heat || 0) > 0 && nowSec - Number(cur.heat_ts || 0) >= 20) || nowSec - Number(cur.last_biz_wear || 0) >= 30 || nowSec - Number(cur.last_facility_decay || 0) >= 60) return true;
  if ((cur.active_consumable_buffs || []).some((b) => nowSec >= (b.expires_at || 0))) return true;
  if (cur.daily?.day && dayKey(nowSec) !== cur.daily.day) return true;
  return Boolean(cur.store && cur.store.slot !== Math.floor(nowSec / 43200) + (cur.store.offset || 0));
}
function isStaleChunkOrHookMismatch(error) {
  const msg = String(error?.message || error || "");
  return (
    msg.includes("Cannot read properties of null (reading 'use") || msg.includes("Invalid hook call") || msg.includes("Failed to fetch dynamically imported module") || msg.includes("Importing a module script failed") ||
    msg.includes("Outdated Optimize Dep")
  );
}
class TabErrorBoundary extends React.Component {
  constructor(props) {super(props); this.state = { hasError: false, error: null, reloading: false };}
  static getDerivedStateFromError(error) {return { hasError: true, error };}
  componentDidCatch(error, errorInfo) {
    if (typeof window !== "undefined" && isStaleChunkOrHookMismatch(error)) {
      try {
        const key = "ge_chunk_reload_at";
        const last = Number(sessionStorage.getItem(key) || 0);
        const now = Date.now();
        if (!last || now - last > 4000) {
          sessionStorage.setItem(key, String(now));
          this.setState({ reloading: true });
          window.location.reload();
          return;
        }
      } catch {}
    }
    console.error("Tab rendering error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 my-6 border border-blood/60 bg-blood/10 rounded text-center space-y-3">
          <div className="font-display text-lg text-blood uppercase font-bold tracking-wider">{this.state.reloading ? "Updating App..." : "Connection Hiccup"}</div>
          <p className="text-xs text-zinc-300"> {this.state.reloading ? "Refreshing to sync updated app modules." : this.state.error?.message || "Failed to load tab. Tap below to reload."} </p>
          <button onClick={() => {this.setState({ hasError: false, error: null }); window.location.reload();}} className="btn-press px-4 py-2 bg-gold text-ink font-bold text-xs uppercase tracking-wider rounded" >
            Reload Tab
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
const TabSkeleton = () => (
  <div className="space-y-3 p-2 animate-pulse" data-testid="tab-skeleton">
    <div className="h-9 w-2/3 rounded-[5px] bg-zinc-800/80" />
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      <div className="h-16 rounded-[5px] border border-zinc-800 bg-zinc-900/80" />
      <div className="h-16 rounded-[5px] border border-zinc-800 bg-zinc-900/80" />
      <div className="h-16 rounded-[5px] border border-zinc-800 bg-zinc-900/80" />
      <div className="h-16 rounded-[5px] border border-zinc-800 bg-zinc-900/80" />
    </div>
    <div className="h-28 rounded-[5px] border border-zinc-800 bg-zinc-900/70" />
    <div className="h-28 rounded-[5px] border border-zinc-800 bg-zinc-900/60" />
  </div>
);
function ArrestModalTicker({ player, act }) {
  const now = useNow(1000);
  const isArrested = !!player.arrested_until && now < player.arrested_until;
  return isArrested ? <ArrestModal open={isArrested} player={player} now={now} act={act} /> : null;
}
function ArrestModalGate({ player, act }) {return player?.arrested_until ? <ArrestModalTicker player={player} act={act} /> : null;}
export default function Game() {
  const {loaded, noPlayer, player, authUser, tab, moreTab, navHistory, empireExitPromptOpen, storyModalOpen, load, act, setTab, goBack, openMore, closeMore, setQuickJumpOpen, setReadyOpsOpen, restart,} = useGamePick(
    "loaded", "noPlayer", "player", "authUser", "tab", "moreTab", "navHistory",
    "empireExitPromptOpen", "storyModalOpen", "load", "act", "setTab", "goBack",
    "openMore", "closeMore", "setQuickJumpOpen", "setReadyOpsOpen", "restart"
  );
  const hasWelcome = useGame((s) => Boolean(s.welcome));
  const hasAd = useGame((s) => Boolean(s.ad));
  const hasRaidAlert = useGame((s) => Boolean(s.raidAlert || s.player?.last_raid_alert));
  const hasHeistEvents = useGame((s) => Array.isArray(s.player?.heists) && s.player.heists.some((h) => Array.isArray(h?.events) && h.events.length > 0));
  const hasPendingConfirm = useGame((s) => Boolean(s.pendingConfirm));
  const hasArchrival = useGame((s) => Boolean(s.player?.archrival_event));
  const hasAwaySummary = useGame((s) => !s.player?.archrival_event && Boolean(s.player?.away_summary || s.player?.offline_income_summary || (s.worldSim || s.player?.worldSim)?.yamAwaySummary));
  const hasPreFight = useGame((s) => Boolean(s.preFightModal?.open && s.player));
  const hasTacticalArena = useGame((s) => Boolean(s.tacticalArenaModal?.open));
  const carChaseModal = useGame((s) => s.carChaseModal);
  const closeCarChaseModal = useGame((s) => s.closeCarChaseModal);
  const hasLastBattle = useGame((s) => Boolean(s.player?.last_battle));
  const quickJumpOpen = useGame((s) => Boolean(s.quickJumpOpen));
  const readyOpsOpen = useGame((s) => Boolean(s.readyOpsOpen));
  const lockdownEscapeActive = useRunStore((s) => Boolean(s.lockdownEscape?.active));
  const roguelikeModalOpen = useRunStore((s) => Boolean(s.heistModalOpen));
  const shakeNonce = useRunStore((s) => s.shakeNonce);
  const [isShaking, setIsShaking] = React.useState(false);
  useEffect(() => {
    if (!shakeNonce) return;
    setIsShaking(true);
    const t = setTimeout(() => setIsShaking(false), 260);
    return () => clearTimeout(t);
  }, [shakeNonce]);
  const testToolsOn = useTestToolsEnabled();
  const [empirePreloadStatus, setEmpirePreloadStatus] = React.useState({ ready: false, progress: 6 });
  const mainScrollRef = useRef(null);
  useEffect(() => {if (mainScrollRef.current) mainScrollRef.current.scrollTop = 0;}, [tab, moreTab]);
  useEffect(() => {preloadCity3D();}, []);
  useEffect(() => {
    if (!player) return;
    let cancelled = false;
    let idleId = null;
    let timerId = null;
    const warmChunk = () => {if (!cancelled) {preloadCity3D(); preloadHotTabs();}};
    if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {idleId = window.requestIdleCallback(warmChunk, { timeout: 2500 });} else {timerId = setTimeout(warmChunk, 1200);}
    return () => {
      cancelled = true;
      if (idleId !== null && typeof window !== "undefined" && typeof window.cancelIdleCallback === "function") {window.cancelIdleCallback(idleId);}
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [Boolean(player)]);
  useEffect(() => {if (!loaded) load();}, [loaded, load]);
  useEffect(() => {
    if (!player || !authUser) return;
    pingServerPresence().catch(() => {});
    const timer = setInterval(() => {if (typeof document === "undefined" || document.visibilityState === "visible") {pingServerPresence().catch(() => {});}}, 120_000);
    return () => clearInterval(timer);
  }, [Boolean(player), authUser?.uid]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const navigateFromParams = (params) => {
      const targetTab = params.get("tab");
      const targetMore = params.get("moreTab") || params.get("sub");
      if (!targetTab) return false;
      if (targetTab === "more" && targetMore) openMore(targetMore); else setTab(targetTab, { skipPrompt: true });
      return true;
    };
    try {if (navigateFromParams(new URLSearchParams(window.location.search))) {window.history.replaceState({}, "", window.location.pathname);}} catch (e) {console.warn("Failed to process notification URL params:", e);}
    if (!("serviceWorker" in navigator)) return;
    const handleSwMessage = (event) => {if (event.data?.type === "NAVIGATE_TO" && event.data.url) {try {navigateFromParams(new URL(event.data.url, window.location.origin).searchParams);} catch {}}};
    navigator.serviceWorker.addEventListener("message", handleSwMessage);
    return () => navigator.serviceWorker.removeEventListener("message", handleSwMessage);
  }, [setTab, openMore]);
  const syncSnapshotRef = useRef({ player, authUser });
  syncSnapshotRef.current = { player, authUser };
  const lastNotifSyncRef = useRef(0);
  useEffect(() => {
    if (!player) return;
    const nowMs = Date.now();
    if (nowMs - lastNotifSyncRef.current < 15000) return;
    lastNotifSyncRef.current = nowMs;
    scheduleOfflineNotifications(player);
  }, [player]);
  useEffect(() => {
    const handleVisibilityChange = () => {
      const { player: curPlayer, authUser: curAuthUser } = syncSnapshotRef.current;
      if (!curPlayer) return;
      if (document.visibilityState === "hidden") {scheduleOfflineNotifications(curPlayer, { force: true }); flushPendingCloudSave(curAuthUser, curPlayer).catch(() => {});} else if (document.visibilityState === "visible") {act("tick", {}, { silent: true });}
    };
    const handleBeforeUnload = () => {
      const { player: curPlayer, authUser: curAuthUser } = syncSnapshotRef.current;
      if (!curPlayer) return;
      scheduleOfflineNotifications(curPlayer, { force: true });
      flushPendingCloudSave(curAuthUser, curPlayer, { keepalive: true }).catch(() => {});
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handleBeforeUnload);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handleBeforeUnload);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [act]);
  useEffect(() => {
    if (!player) return;
    const id = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const { player: cur, act: doAct } = useGame.getState();
      if (cur && isBackgroundTickDue(cur, gameClock())) doAct("tick", {}, { silent: true });
    }, 3000);
    return () => clearInterval(id);
  }, [Boolean(player)]);
  if (!loaded) {
    return (
      <div className="flex h-viewport-full flex-col items-center justify-center gap-4 bg-[#080B10] px-6 text-center" data-testid="game-loading">
        <img
          src={emblemCrest}
          alt="EMPYR Crest"
          referrerPolicy="no-referrer"
          className="h-16 w-16 rounded-2xl border border-amber-300/35 object-cover shadow-[0_16px_40px_rgba(0,0,0,0.75)]"
        />
        <div className="font-sovereign text-2xl font-extrabold uppercase tracking-[0.22em] text-[#F8F3E6]">EMPYR</div>
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-[#E5B84B]">Loading turf...</div>
      </div>
    );
  }
  if (noPlayer || !player) {
    return (
      <Suspense
        fallback={
          <div className="flex h-viewport-full flex-col items-center justify-center gap-4 bg-[#080B10] px-6 text-center">
            <img
              src={emblemCrest}
              alt="EMPYR Crest"
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-2xl border border-amber-300/35 object-cover shadow-[0_16px_40px_rgba(0,0,0,0.75)]"
            />
            <div className="font-sovereign text-2xl font-extrabold uppercase tracking-[0.22em] text-[#F8F3E6]">EMPYR</div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-[#E5B84B]">Loading turf...</div>
          </div>
        }
      >
        <Onboarding />
      </Suspense>
    );
  }
  const Tab = resolveTabComponent(tab);
  const activeMetaKey = tab === "more" && moreTab ? String(moreTab).toLowerCase() : String(tab).toLowerCase();
  const activeSheetMeta =
    TAB_SHEET_META[canonicalTabKey(activeMetaKey)] || TAB_SHEET_META[activeMetaKey] || TAB_SHEET_META[tab] || {title: String(moreTab || tab || "Syndicate Operations").replace(/_/g, " "), kicker: "Syndicate Command & Operations",};
  const isFullBleedSheet = Boolean(activeSheetMeta.fullBleed);
  const fogLockInfo = tab !== "empire" ? getBuildingFogLockInfo(activeMetaKey, player?.player_plots, player?.area_don) : null;
  const isBuildingFogLocked = Boolean(fogLockInfo?.locked);
  const isCompoundTabSheet = !isBuildingFogLocked && BESPOKE_COMPOUND_TABS.has(canonicalTabKey(activeMetaKey));
  return (
    <div
      className={`comic-grid-bg relative flex h-viewport-full w-full flex-col overflow-hidden transition-transform duration-100 ${isShaking ? "translate-x-[2px] -translate-y-[1px]" : ""}`}
      style={{paddingLeft: "env(safe-area-inset-left, 0px)", paddingRight: "env(safe-area-inset-right, 0px)",}}
      data-testid="game-shell"
    >
      <Hud />
      <RaidBanner />
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
        <main className="hide-scrollbar relative z-10 mx-auto w-full min-h-0 min-w-0 flex-1 flex flex-col overflow-hidden p-0" style={{ paddingBottom: 0 }} data-testid="tab-empire" >
          <div className="mx-auto w-full min-w-0 flex flex-1 flex-col h-full max-w-full">
            <TabErrorBoundary key="empire-persistent">
              <Empire isBackgroundPreload={false} isSuspended={tab !== "empire" && !storyModalOpen && !(empireExitPromptOpen && !empirePreloadStatus.ready)} onPreloadStatusChange={setEmpirePreloadStatus} />
            </TabErrorBoundary>
          </div>
        </main>
        {tab !== "empire" && !storyModalOpen && (
          <BottomSheet
            title={activeSheetMeta.title}
            kicker={isBuildingFogLocked ? `Locked Under Fog · Plot #${fogLockInfo.plotNumber}` : activeSheetMeta.kicker}
            layer={isCompoundTabSheet ? "compound" : "menu"}
            onClose={() => setTab("empire", { skipPrompt: true })}
            onBack={navHistory.length > 0 || (tab === "more" && Boolean(moreTab)) ? goBack : undefined}
            headerActions={
              <>
                {!(tab === "more" && !moreTab) && (
                  <button
                    type="button"
                    onMouseEnter={() => preloadTab("more")}
                    onClick={() => closeMore()}
                    aria-label="All Modules"
                    title="Browse All Modules"
                    data-testid="sheet-all-modules-btn"
                    className="btn-press flex h-8 w-8 items-center justify-center rounded-[7px] border border-zinc-800 dark:border-white/[0.08] bg-surface2 text-zinc-200 hover:border-gold hover:text-gold"
                  >
                    <Compass className="h-3.5 w-3.5 shrink-0" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReadyOpsOpen(true)}
                  aria-label="Ready Ops"
                  title="Ready Operations & Alerts"
                  data-testid="sheet-ready-ops-btn"
                  className="btn-press flex h-8 w-8 items-center justify-center rounded-[7px] border border-emerald-500/45 bg-surface2 text-emerald-300 hover:bg-emerald-500 hover:text-[#07140D]"
                >
                  <BellRing className="h-3.5 w-3.5 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => setQuickJumpOpen(true)}
                  aria-label="Quick Jump"
                  title="Quick Jump (Ctrl+K)"
                  data-testid="sheet-quick-jump-btn"
                  className="btn-press flex h-8 w-8 items-center justify-center rounded-[7px] border border-gold/45 bg-surface2 text-gold hover:bg-gold hover:text-white dark:hover:text-[#0E1117]"
                >
                  <Search className="h-3.5 w-3.5 shrink-0" />
                </button>
              </>
            }
            testid={`tab-sheet-${activeMetaKey}`}
            maxH={isBuildingFogLocked ? "64dvh" : activeSheetMeta.maxH || "82dvh"}
            fullBleed={!isBuildingFogLocked && isFullBleedSheet}
          >
            <div ref={mainScrollRef} data-testid={`tab-${tab}`} className={!isBuildingFogLocked && isFullBleedSheet ? "flex min-h-0 flex-1 flex-col overflow-hidden" : "mx-auto w-full min-w-0 max-w-4xl space-y-3"} >
              {isBuildingFogLocked ? (
                <div className="mx-auto my-4 max-w-md rounded-[6px] border border-zinc-700 bg-surface p-5 text-center space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[5px] border border-gold/40 bg-gold/12 text-gold"><Lock className="h-6 w-6" /></div>
                  <div className="space-y-1">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-gold">Territory Under Fog · Plot #{fogLockInfo.plotNumber}</div>
                    <h3 className="font-display text-lg font-black uppercase tracking-wide text-zinc-100">{activeSheetMeta.title} Locked</h3>
                    <p className="text-xs leading-relaxed text-zinc-300">
                      This building sits inside <b className="text-zinc-100">{fogLockInfo.turfName}</b> and is still covered by Fog of War.
                      Buy <b className="text-gold">Plot #{fogLockInfo.plotNumber}</b> to clear the fog and unlock access.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setTab("hustle_plots", { skipPrompt: true })}
                      className="btn-press inline-flex items-center gap-1.5 rounded-[4px] border border-[#9E6A14] dark:border-[#D4B06A] bg-[#B57B1B] dark:bg-[#C5A059] px-4 py-2 text-xs font-black uppercase tracking-wider text-white dark:text-[#0E1117]"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>Buy Plot #{fogLockInfo.plotNumber}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("empire", { skipPrompt: true })}
                      className="btn-press inline-flex items-center gap-1.5 rounded-[4px] border border-zinc-700 bg-surface2 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-zinc-100 hover:border-gold/60"
                    >
                      <Building2 className="h-3.5 w-3.5" />
                      <span>3D Map</span>
                    </button>
                  </div>
                </div>
              ) : (
                <TabErrorBoundary key={`${tab}-${moreTab || ""}`}> <Suspense fallback={<TabSkeleton />}> <Tab /> </Suspense> </TabErrorBoundary>
              )}
            </div>
          </BottomSheet>
        )}
      </div>
      <FloatingFeedbackLayer />
      <Suspense fallback={null}>
        {hasWelcome && <WelcomeSheet />}
        {hasAd && <AdModal />}
        {Boolean(player?.arrested_until) && <ArrestModalGate player={player} act={act} />}
        {hasRaidAlert && <RaidAlertModal />}
        {hasHeistEvents && <HeistEventPopupModal />}
        {hasPendingConfirm && <PurchaseConfirmModal />}
        {hasArchrival && <ArchrivalModal />}
        {hasAwaySummary && <AwaySummary />}
        {hasPreFight && <PreFightLoadoutDrawer />}
        {hasTacticalArena && <TacticalPvEArena />}
        {hasLastBattle && <BattlePlayback />}
        {quickJumpOpen && <QuickJumpModal />}
        {readyOpsOpen && <ReadyOpsDrawer />}
        {roguelikeModalOpen && <RoguelikeHeistModal />}
        {carChaseModal?.open && (
          <CarChaseModal
            deployedCrew={carChaseModal.deployedCrew || null}
            storyTargetSec={Number(carChaseModal.targetSec || 0)}
            storyLabel={carChaseModal.label || ""}
            onClose={() => closeCarChaseModal()}
          />
        )}
        {lockdownEscapeActive && <LockdownEscape3D />}
        <StoryModal />
        {empireExitPromptOpen && <EmpireGoOutModal preloadStatus={empirePreloadStatus} />}
        {testToolsOn && <FpsOverlay />}
      </Suspense>
      {player?.bank_loan?.liquidated && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[155] flex items-center justify-center bg-[#05070B]/90 p-4" data-testid="global-bank-liquidation-modal">
          <div className="w-full max-w-md rounded-2xl border border-red-500/35 bg-[#10151F] p-6 shadow-[0_28px_72px_rgba(0,0,0,0.85)] text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-950/80 text-red-400 border border-red-500/35"><Landmark className="h-8 w-8" /></div>
            <div>
              <div className="font-sovereign text-2xl font-extrabold uppercase tracking-[0.14em] text-red-400">GAME OVER</div>
              <div className="font-display text-sm font-bold uppercase tracking-[0.12em] text-zinc-200 mt-1">Commercial Bank Liquidation</div>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">Your syndicate missed 3 consecutive Commercial Bank loan payments. All liquid cash has been seized and your Obuasi empyr has been liquidated.</p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => restart()}
                className="btn-press min-h-[46px] w-full rounded-xl border border-red-400/40 bg-gradient-to-b from-red-500 to-red-700 py-3 font-display text-sm font-extrabold uppercase tracking-[0.14em] text-white shadow-[0_12px_28px_rgba(220,38,38,0.3)] hover:brightness-110"
                data-testid="global-liquidation-restart-btn"
              >
                Restart New Empyr
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
