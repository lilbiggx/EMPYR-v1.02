import { useState, useMemo, Suspense } from "react";
import { useShallow } from "zustand/react/shallow";
import { useGame } from "../../store/game";
import { getSystemUnlockChapter, isSystemUnlocked } from "../../store/slices/storySlice";
import { getBuildingFogLockInfo } from "../../components/three/MapFogOfWar";
import { toast } from "sonner";
import {
  Shield, Trophy, Users, Store,
  Settings as SettingsIcon, Gift, ArrowLeft, Wrench, BarChart3, Zap, Siren, Search,
  Crown, Handshake, Heart, FileWarning, Award,
  X, Landmark, ChevronDown, ChevronRight, Lock, Compass, ArrowRight,
  ShoppingBag, TrendingUp, Dices, Backpack, UserPlus, Skull, Ticket, BookOpen,
  Medal, Car, ShieldAlert, Shirt, GitBranch,
} from "lucide-react";
import { money } from "../../lib/fmt";
import { heatStars } from "../../engine/gameEngine";
import { Card, SectionTitle } from "../../components/game/ui";
import { NET_WORTH_RANKS, getRankForNetWorth } from "../../components/game/NetWorthRankBadges";
import { useTestToolsEnabled } from "../../lib/devMode";
import { getLazyTab, preloadTab } from "../../lib/tabRegistry";
import { PopIconBadge } from "../../components/three/MapPinGlyph";

const CATEGORIES = [
  { id: "all", label: "Hub", icon: Compass },
  { id: "syndicate", label: "Turf", icon: Shield },
  { id: "economy", label: "Cash", icon: Landmark },
  { id: "character", label: "Ranks", icon: Trophy },
  { id: "system", label: "Sys", icon: SettingsIcon },
];

const GROUP_META = [
  { id: "syndicate", label: "Turf & Rivals", accent: "text-rose-300" },
  { id: "economy", label: "Cash & Empyr", accent: "text-emerald-300" },
  { id: "character", label: "Character & Progression", accent: "text-amber-300" },
  { id: "system", label: "Tools & Rewards", accent: "text-sky-300" },
];

const CORE_LOOP_IDS = ["crew", "market", "rivals", "heat"];

function computeNextGoal(p, d, storyProgress) {
  const level = Number(p?.level || 1);
  const crewCount = Array.isArray(p?.crew) ? p.crew.filter((c) => c && !c.merc).length : 0;
  const hustleCount = Object.keys(p?.hustles || {}).length;
  const frontCount = Object.keys(p?.fronts || {}).length;
  const heat = Math.round(Number(p?.heat || 0));
  const clean = Number(p?.clean || 0);
  const estateValue = Number(d?.luxury?.estate_value || 0);
  const netWorth = d?.late?.bests?.net_worth_now != null
    ? Math.max(0, Number(d.late.bests.net_worth_now) - Number(p?.dirty || 0))
    : clean + estateValue;

  if (!d?.first_business_claimed) {
    return {
      phase: "Early Game",
      title: "Claim Your First Plot",
      subtitle: "Open the city map and unlock Plot #1 to start cash flow.",
      progress: 15,
      cta: "Open Map",
      target: { kind: "tab", id: "empire" },
      accent: "amber",
    };
  }
  if (crewCount < 1) {
    return {
      phase: "Early Game",
      title: "Recruit Your First Operative",
      subtitle: "Hire crew to run operations, guard turf, and unlock heists.",
      progress: 25,
      cta: "Hire Crew",
      target: { kind: "tab", id: "crew" },
      accent: "emerald",
    };
  }
  if (heat >= 45) {
    return {
      phase: "Priority",
      title: "Cool Down Police Heat",
      subtitle: `Heat is at ${heat}% — bribe or lay low before patrols escalate.`,
      progress: Math.max(10, 100 - heat),
      cta: "Manage Heat",
      target: { kind: "more", id: "heat" },
      accent: "rose",
    };
  }
  if (hustleCount < 2) {
    return {
      phase: "Early Game",
      title: "Expand to 2 Active Hustles",
      subtitle: `Running ${hustleCount}/2 hustles — stack a second stream for momentum.`,
      progress: Math.round((hustleCount / 2) * 100),
      cta: "View Plots",
      target: { kind: "tab", id: "empire" },
      accent: "amber",
    };
  }
  if (level >= 4 && crewCount < 3) {
    return {
      phase: "Early Game",
      title: "Build a 3-Person Crew",
      subtitle: `${crewCount}/3 operatives hired — run raids while operations stay staffed.`,
      progress: Math.round((crewCount / 3) * 100),
      cta: "Crew Roster",
      target: { kind: "tab", id: "crew" },
      accent: "emerald",
    };
  }
  if (level >= 5 && frontCount < 1) {
    return {
      phase: "Mid Game",
      title: "Open a Clean Front Business",
      subtitle: "Turn dirty street cash into clean GH₵ to buy land and upgrades.",
      progress: 35,
      cta: "Build Front",
      target: { kind: "tab", id: "empire" },
      accent: "emerald",
    };
  }
  if (level >= 6 && isSystemUnlocked("rivals", storyProgress) && (d?.late?.bests?.hits_won || 0) < 1) {
    return {
      phase: "Mid Game",
      title: "Run Your First Rival Op",
      subtitle: "Hit a rival, launch Intel Recon, or bait a street encounter.",
      progress: 40,
      cta: "Open Rivals",
      target: { kind: "more", id: "rivals" },
      accent: "rose",
    };
  }

  const nextRank = NET_WORTH_RANKS.find((r) => netWorth < r.minNetWorth);
  if (nextRank) {
    const pct = nextRank.minNetWorth > 0 ? Math.min(99, Math.max(4, Math.round((netWorth / nextRank.minNetWorth) * 100))) : 100;
    return {
      phase: level >= 15 ? "Late Game" : "Empyr Goal",
      title: `Reach ${nextRank.name}`,
      subtitle: `${money(netWorth)} / ${money(nextRank.minNetWorth)} net worth · ${nextRank.perk}`,
      progress: pct,
      cta: "View Tiers",
      target: { kind: "more", id: "rankbadges" },
      accent: "amber",
    };
  }

  return {
    phase: "Endgame",
    title: "Claim Prestige & Weekly Bounties",
    subtitle: "Reset for permanent syndicate perks or crush weekly elite bosses.",
    progress: 100,
    cta: "Prestige",
    target: { kind: "more", id: "prestige" },
    accent: "amber",
  };
}

export default function More() {
  const { moreTab, closeMore, openMore, setTab, setQuickJumpOpen, d, p, storyProgress } = useGame(
    useShallow((s) => ({
      moreTab: s.moreTab,
      closeMore: s.closeMore,
      openMore: s.openMore,
      setTab: s.setTab,
      setQuickJumpOpen: s.setQuickJumpOpen,
      d: s.derived,
      p: s.player,
      storyProgress: s.storyProgress,
    }))
  );
  const testToolsOn = useTestToolsEnabled();
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("all");
  const [showLocked, setShowLocked] = useState(false);
  const [openGroups, setOpenGroups] = useState({
    syndicate: true,
    economy: true,
    character: false,
    system: false,
  });

  const MENU_ITEMS = useMemo(() => [
    { id: "crew", label: "Crew", icon: Users, color: "#34D399", category: "character", desc: "Hire & train", isTab: true },
    { id: "market", label: "Market", icon: Store, color: "#FACC15", category: "economy", desc: "Black market", isTab: true },
    { id: "rivals", label: "Rivals", icon: Shield, color: "#60A5FA", category: "syndicate", desc: "Raids & ops" },
    { id: "mercs", label: "Mercs", icon: UserPlus, color: "#34D399", category: "syndicate", desc: "Rent crew" },
    { id: "rivalevents", label: "Events", icon: ShieldAlert, color: "#FB7185", category: "syndicate", desc: "Turf defense" },
    { id: "heat", label: "Heat", icon: Siren, color: "#F43F5E", category: "syndicate", desc: "Drop stars" },
    { id: "areadon", label: "Dons", icon: Skull, color: "#A78BFA", category: "syndicate", desc: "District pacts" },
    { id: "bigman", label: "Big Man", icon: Handshake, color: "#FACC15", category: "syndicate", desc: "Immunity" },
    { id: "blackmail", label: "Blackmail", icon: FileWarning, color: "#38BDF8", category: "syndicate", desc: "Extortion" },
    { id: "girlfriend", label: "Confidante", icon: Heart, color: "#F472B6", category: "syndicate", desc: "VIP perks" },
    { id: "skills", label: "Skill Tree", icon: GitBranch, color: "#FACC15", category: "character", desc: "Hire specialists" },
    { id: "mastery", label: "Mastery", icon: Award, color: "#A78BFA", category: "character", desc: "Milestones" },
    { id: "locker", label: "Locker", icon: Shirt, color: "#38BDF8", category: "character", desc: "Loadouts" },
    { id: "inventory", label: "Supplies", icon: Backpack, color: "#34D399", category: "character", desc: "Buffs & items" },
    { id: "stats", label: "Stats", icon: BarChart3, color: "#FDE047", category: "character", desc: "Trophies" },
    { id: "leaderboard", label: "Ranks", icon: Trophy, color: "#FACC15", category: "character", desc: "Top bosses" },
    { id: "rankbadges", label: "Tiers", icon: Medal, color: "#60A5FA", category: "character", desc: "Net worth" },
    { id: "prestige", label: "Prestige", icon: Crown, color: "#F472B6", category: "character", desc: "Syndicate reset" },
    { id: "season", label: "Season", icon: Ticket, color: "#C084FC", category: "character", desc: "Turfs & SP pass" },
    { id: "commodities", label: "Trade", icon: TrendingUp, color: "#34D399", category: "economy", desc: "Crypto" },
    { id: "betting", label: "Betting", icon: Dices, color: "#A78BFA", category: "economy", desc: "Street stakes" },
    { id: "shop", label: "Boutique", icon: ShoppingBag, color: "#F472B6", category: "economy", desc: "VIP store" },
    { id: "luxury", label: "Luxury", icon: Car, color: "#38BDF8", category: "economy", desc: "Cars & estates" },
    { id: "statement", label: "Bank", icon: Landmark, color: "#FDE047", category: "economy", desc: "Cash flow" },
    { id: "settings", label: "Setup", icon: SettingsIcon, color: "#38BDF8", category: "system", desc: "Audio & saves" },
    { id: "daily", label: "Daily", icon: Gift, color: "#FDE047", category: "system", desc: "Login rewards" },
    { id: "encyclopedia", label: "Codex", icon: BookOpen, color: "#FB7185", category: "system", desc: "Story & guide" },
    ...(testToolsOn ? [{ id: "testtools", label: "Test Tools", icon: Wrench, color: "#A78BFA", category: "system", desc: "Debug overrides" }] : []),
  ], [testToolsOn]);

  const nextGoal = useMemo(() => computeNextGoal(p, d, storyProgress), [p, d, storyProgress]);

  const getBadgeCount = (id) => {
    if (!d || !d.badges) return 0;
    const nowSec = useGame.getState().now();
    const sb = p?.side_businesses || {};
    switch (id) {
      case "medical": return d.badges.medical?.total || 0;
      case "robbery": {
        const cellReady = (sb.assassins_school?.cells || []).filter((c) => c?.contractId && nowSec >= Number(c.end || 0)).length;
        return cellReady + (d.badges.heist?.ready || 0);
      }
      case "musicstudio": { const booths = p?.music_studio?.booths || []; return booths.filter((x) => x?.trackId && nowSec >= Number(x.end || 0)).length; }
      case "streaming": return (sb.streaming?.studios || []).filter((s) => s?.formatId && nowSec >= Number(s.end || 0)).length;
      case "xstudio": return (sb.xstudio?.stages || []).filter((s) => (s?.filmId || s?.shootId || s?.formatId) && nowSec >= Number(s.end || 0)).length;
      case "church": return (sb.church?.sanctuaries || []).filter((s) => s?.serviceId && nowSec >= Number(s.end || 0)).length;
      case "cyberfraud": return (sb.cyberfraud?.hubs || []).filter((h) => h?.opId && nowSec >= Number(h.end || 0)).length;
      case "mansion": return d.badges.mansion || 0;
      case "methlab": return d.badges.methlab || 0;
      case "mining": return d.badges.mining || 0;
      case "workshop": return d.badges.workshop || 0;
      case "shop": return d.badges.boutique || 0;
      case "stats": return d.badges.stats || 0;
      case "season": return d.badges.season || 0;
      case "heat": return heatStars(p?.heat);
      case "crew": return (p?.skill_points || 0) + (d.badges.crew || 0);
      case "skills": return 0;
      default: return d.badges[id] || 0;
    }
  };

  const withStatus = useMemo(() => {
    return MENU_ITEMS.map((item) => {
      const fogLock = getBuildingFogLockInfo(item.id, p?.player_plots, p?.area_don);
      const isFogLocked = Boolean(fogLock?.locked);
      const unlocked = !isFogLocked && isSystemUnlocked(item.id, storyProgress);
      const reqCh = getSystemUnlockChapter(item.id);
      return { ...item, fogLock, isFogLocked, unlocked, reqCh };
    });
  }, [MENU_ITEMS, p?.player_plots, p?.area_don, storyProgress]);

  const filteredItems = useMemo(() => {
    let list = withStatus;
    if (selectedCat !== "all") list = list.filter((it) => it.category === selectedCat);
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((it) => it.label.toLowerCase().includes(q) || it.desc.toLowerCase().includes(q) || it.id.toLowerCase().includes(q));
    return list.slice().sort((a, bItem) => {
      if (a.unlocked !== bItem.unlocked) return a.unlocked ? -1 : 1;
      if (!a.unlocked && !bItem.unlocked) {
        const aReq = a.isFogLocked ? 100 + (a.fogLock?.plotNumber || 0) : a.reqCh;
        const bReq = bItem.isFogLocked ? 100 + (bItem.fogLock?.plotNumber || 0) : bItem.reqCh;
        return aReq - bReq;
      }
      return 0;
    });
  }, [withStatus, selectedCat, search]);

  const coreLoopItems = useMemo(
    () => CORE_LOOP_IDS.map((id) => withStatus.find((x) => x.id === id)).filter(Boolean),
    [withStatus]
  );

  const lockedCount = useMemo(() => withStatus.filter((x) => !x.unlocked).length, [withStatus]);
  const isGroupedMode = selectedCat === "all" && !search.trim();

  const renderTile = (item, compact = false) => {
    const badgeCount = item.unlocked ? getBadgeCount(item.id) : 0;
    return (
      <button
        key={item.id}
        type="button"
        onMouseEnter={() => preloadTab(item.id)}
        onFocus={() => preloadTab(item.id)}
        onClick={() => {
          if (item.isFogLocked) {
            toast.error(`${item.label} is under fog — buy Plot #${item.fogLock.plotNumber} (${item.fogLock.turfName}) to unlock.`, { id: `fog-lock-${item.fogLock.zoneId}` });
            return;
          }
          item.isTab ? setTab(item.id, { skipPrompt: true }) : openMore(item.id);
        }}
        data-testid={`more-item-${item.id}`}
        aria-disabled={!item.unlocked}
        className={`btn-press flex flex-col items-center justify-center gap-1 rounded-[8px] border text-center relative overflow-hidden group transition-colors ${
          compact ? "px-1.5 py-2" : "px-1.5 py-2.5"
        } ${
          item.unlocked
            ? "border-zinc-800 dark:border-white/[0.07] bg-surface dark:bg-[#13161D] hover:border-amber-400/55 dark:hover:bg-[#191E28]"
            : "border-zinc-800/50 dark:border-white/[0.04] bg-surface2/50 dark:bg-[#0D0F14] opacity-55"
        }`}
        title={item.unlocked ? `${item.label} — ${item.desc}` : item.isFogLocked ? `${item.label} · Buy Plot #${item.fogLock.plotNumber}` : `${item.label} · Chapter ${item.reqCh}`}
      >
        <PopIconBadge glyphId={item.id} FallbackIcon={item.icon} accent={item.color} size={compact ? 18 : 20} boxClassName={compact ? "h-8 w-8 rounded-[7px]" : "h-9 w-9 rounded-[8px]"} locked={!item.unlocked} />
        <span className={`text-[10.5px] font-semibold tracking-tight truncate w-full leading-tight ${item.unlocked ? "text-zinc-100" : "text-zinc-500"}`}>{item.label}</span>
        {!item.unlocked ? (
          <span className="absolute top-1 right-1 rounded bg-zinc-900/90 px-1 py-px font-mono text-[8px] font-bold text-amber-400 tabular-nums">
            {item.isFogLocked ? `P${item.fogLock.plotNumber}` : `C${item.reqCh}`}
          </span>
        ) : badgeCount > 0 ? (
          <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 bg-rose-500 rounded-full flex items-center justify-center text-[9px] text-white font-mono font-bold tabular-nums">
            {badgeCount > 9 ? "9+" : badgeCount}
          </span>
        ) : null}
      </button>
    );
  };

  if (moreTab) {
    const moreFog = getBuildingFogLockInfo(moreTab, p?.player_plots, p?.area_don);
    if (moreFog?.locked) {
      return (
        <div className="py-4 space-y-3 text-center">
          <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-400">
            Territory Under Fog · Plot #{moreFog.plotNumber}
          </div>
          <div className="font-display text-lg font-black uppercase text-zinc-100">{moreFog.buildingName} Locked</div>
          <p className="text-xs text-zinc-300">
            Unlock <b className="text-amber-300">Plot #{moreFog.plotNumber}</b> ({moreFog.turfName}) to clear the fog and access this system.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setTab("hustle_plots", { skipPrompt: true })}
              className="btn-press rounded-md bg-amber-500 px-3.5 py-2 text-xs font-black uppercase text-[#11141B]"
            >
              Buy Plot #{moreFog.plotNumber}
            </button>
            <button
              type="button"
              onClick={() => closeMore()}
              className="btn-press rounded-md border border-zinc-700 bg-surface2 px-3.5 py-2 text-xs font-bold uppercase text-zinc-100"
            >
              Back to Hub
            </button>
          </div>
        </div>
      );
    }
    let Content = null;
    if (moreTab === "rankbadges" || moreTab === "badges") {
      Content = NetWorthBadgesPage;
    } else if (moreTab === "testtools") {
      Content = testToolsOn ? getLazyTab("testtools") : getLazyTab("mansion");
    } else {
      Content = getLazyTab(moreTab) || getLazyTab("mansion");
    }
    const isFullBleedSub = moreTab === "mansion" || moreTab === "farm" || moreTab === "methlab" || moreTab === "mining" || moreTab === "workshop";
    return (
      <div className={isFullBleedSub ? "flex h-full min-h-0 flex-1 flex-col overflow-hidden w-full min-w-0" : "py-1.5 w-full min-w-0"}>
        <div
          className={
            isFullBleedSub
              ? "shrink-0 flex items-center justify-between border-b border-zinc-800/90 dark:border-white/[0.08] bg-surface dark:bg-[#0D1119] px-2.5 py-1.5"
              : "mb-2 flex items-center justify-between border-b border-zinc-800/80 dark:border-white/[0.08] pb-2"
          }
        >
          <button
            type="button"
            onClick={() => closeMore()}
            data-testid="more-back-to-all-btn"
            className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-zinc-700/80 dark:border-white/[0.1] bg-surface2 dark:bg-[#141720] px-3 py-1.5 text-[11px] font-bold tracking-wide text-zinc-100 hover:border-amber-400/60 hover:text-amber-300 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-amber-400" />
            <span>Hub</span>
          </button>
        </div>
        <div className={isFullBleedSub ? "flex min-h-0 flex-1 flex-col overflow-hidden" : ""}>
          <Suspense
            fallback={
              <div className="space-y-3 p-2 animate-pulse">
                <div className="h-8 w-1/2 rounded-md bg-zinc-800/80" />
                <div className="h-24 rounded-lg border border-zinc-800/70 bg-surface" />
                <div className="h-24 rounded-lg border border-zinc-800/70 bg-surface" />
              </div>
            }
          >
            {Content ? <Content /> : null}
          </Suspense>
        </div>
      </div>
    );
  }

  const goalAccentBorder = nextGoal.accent === "rose"
    ? "border-rose-500/45 bg-rose-950/20"
    : nextGoal.accent === "emerald"
      ? "border-emerald-500/45 bg-emerald-950/20"
      : "border-amber-500/45 bg-amber-950/20";
  const goalAccentText = nextGoal.accent === "rose"
    ? "text-rose-300"
    : nextGoal.accent === "emerald"
      ? "text-emerald-300"
      : "text-amber-300";
  const goalBarColor = nextGoal.accent === "rose"
    ? "bg-rose-400"
    : nextGoal.accent === "emerald"
      ? "bg-emerald-400"
      : "bg-amber-400";

  return (
    <div className="py-1 space-y-2" data-testid="more-menu">
      {/* Compact Next Goal Strip */}
      <div className={`rounded-[8px] border px-2.5 py-2 ${goalAccentBorder}`} data-testid="more-next-goal-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Compass className={`h-4 w-4 shrink-0 ${goalAccentText}`} />
            <div className="min-w-0 flex-1">
              <div className="font-display text-xs font-black uppercase tracking-wide text-zinc-100 truncate">
                {nextGoal.title}
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-zinc-900/80">
                <div className={`h-full rounded-full transition-all duration-300 ${goalBarColor}`} style={{ width: `${Math.min(100, Math.max(4, nextGoal.progress))}%` }} />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (nextGoal.target.kind === "tab") setTab(nextGoal.target.id, { skipPrompt: true });
              else openMore(nextGoal.target.id);
            }}
            data-testid="more-next-goal-cta"
            title={`${nextGoal.cta} — ${nextGoal.subtitle}`}
            className="btn-press inline-flex h-8 shrink-0 items-center gap-1 rounded-[6px] border border-white/15 bg-zinc-900/90 px-2 text-[10px] font-black uppercase text-zinc-100 hover:border-amber-400/70 hover:text-amber-200 transition-colors"
          >
            <span>{nextGoal.cta}</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Iconized Category Switcher + Inline Search */}
      <div className="flex items-center gap-1.5">
        <div className="grid grid-cols-5 flex-1 items-center gap-0.5 rounded-[6px] border border-zinc-800 dark:border-white/[0.08] bg-surface2 dark:bg-[#101218] p-0.5">
          {CATEGORIES.map((cat) => {
            const active = selectedCat === cat.id;
            const CatIcon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                title={cat.label}
                aria-label={cat.label}
                onClick={() => setSelectedCat(cat.id)}
                className={`btn-press flex h-8 items-center justify-center gap-1 rounded-[4px] px-1.5 text-[10.5px] font-bold transition-colors ${
                  active ? "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                <CatIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline truncate">{cat.label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setQuickJumpOpen(true)}
          className="btn-press flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-zinc-800 dark:border-white/[0.08] bg-surface dark:bg-[#151821] text-amber-300 hover:border-amber-400 transition-colors"
          title="Quick Jump (Ctrl+K)"
          aria-label="Quick Jump"
          data-testid="more-quick-jump-trigger"
        >
          <Search className="h-4 w-4" />
        </button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter..."
          className="h-8 w-full rounded-[6px] border border-zinc-800 dark:border-white/[0.08] bg-surface dark:bg-[#11141B] pl-8 pr-8 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-amber-400/60 transition-colors"
          data-testid="more-inline-filter-input"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Clear filter"
            className="absolute right-1 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:text-zinc-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {isGroupedMode ? (
        <div className="space-y-2">
          {/* Pinned Core Loop */}
          <div className="grid grid-cols-4 gap-1.5">
            {coreLoopItems.map((it) => renderTile(it, true))}
          </div>

          {/* Collapsible Category Groups */}
          {GROUP_META.map((grp) => {
            const grpItems = withStatus.filter(
              (it) => it.category === grp.id && !CORE_LOOP_IDS.includes(it.id) && (showLocked || it.unlocked)
            );
            const totalUnlocked = withStatus.filter((it) => it.category === grp.id && !CORE_LOOP_IDS.includes(it.id) && it.unlocked).length;
            const totalInGroup = withStatus.filter((it) => it.category === grp.id && !CORE_LOOP_IDS.includes(it.id)).length;
            if (grpItems.length === 0) return null;
            const isOpen = Boolean(openGroups[grp.id]);
            const grpBadges = grpItems.reduce((sum, it) => sum + (it.unlocked ? getBadgeCount(it.id) : 0), 0);
            return (
              <div key={grp.id} className="rounded-[8px] border border-zinc-800/80 dark:border-white/[0.06] bg-zinc-950/35 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenGroups((prev) => ({ ...prev, [grp.id]: !prev[grp.id] }))}
                  className="btn-press flex w-full items-center justify-between px-2.5 py-2 text-left hover:bg-white/[0.03] transition-colors"
                  data-testid={`more-group-toggle-${grp.id}`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isOpen ? <ChevronDown className="h-3.5 w-3.5 text-zinc-400 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />}
                    <span className={`font-display text-[11px] font-black uppercase tracking-wider truncate ${grp.accent}`}>{grp.label}</span>
                    <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                      {showLocked ? `${totalUnlocked}/${totalInGroup}` : totalUnlocked}
                    </span>
                  </div>
                  {grpBadges > 0 && (
                    <span className="min-w-[16px] h-[16px] px-1 bg-rose-500 rounded-full flex items-center justify-center text-[9.5px] text-white font-mono font-bold tabular-nums">
                      {grpBadges > 9 ? "9+" : grpBadges}
                    </span>
                  )}
                </button>
                {isOpen && (
                  <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-1.5 border-t border-zinc-800/70 p-1.5">
                    {grpItems.map((it) => renderTile(it))}
                  </div>
                )}
              </div>
            );
          })}

          {lockedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowLocked((v) => !v)}
              data-testid="more-toggle-locked-btn"
              className="btn-press flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-dashed border-zinc-800 bg-zinc-950/30 py-1.5 text-[10.5px] font-mono font-bold uppercase text-zinc-400 hover:border-amber-400/50 hover:text-amber-300 transition-colors"
            >
              <Lock className="h-3 w-3" />
              <span>{showLocked ? "Hide Locked" : `Locked (${lockedCount})`}</span>
            </button>
          )}
        </div>
      ) : filteredItems.length > 0 ? (
        <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-1.5">
          {filteredItems.map((item) => renderTile(item))}
        </div>
      ) : (
        <div className="p-5 text-center text-zinc-400 text-xs border border-dashed border-zinc-800 bg-surface dark:bg-[#11141B] rounded-lg">
          No match for <b className="text-zinc-100">"{search}"</b>
        </div>
      )}
    </div>
  );
}

function NetWorthBadgesPage() {
  const p = useGame((s) => s.player);
  const d = useGame((s) => s.derived);
  const estateValue = Number(d?.luxury?.estate_value || 0);
  const netWorth = d?.late?.bests?.net_worth_now != null ? Math.max(0, Number(d.late.bests.net_worth_now) - Number(p?.dirty || 0)) : Number(p?.clean || 0) + estateValue;
  const currentRank = getRankForNetWorth(netWorth);
  const CurrentRankIcon = typeof currentRank?.icon === "string" ? null : currentRank?.icon;
  return (
    <div className="space-y-4 pb-10" data-testid="net-worth-badges-page">
      <SectionTitle kicker="Prestige Tiers" title="Net Worth Ranks" />
      <Card accent="gold" className="p-4 text-center comic-tile-grid">
        <div className="text-[11px] uppercase tracking-wider text-gold font-black">Net Worth</div>
        <div className="mt-1 font-mono text-3xl font-black text-emerald-400 tabular-nums">{money(netWorth)}</div>
        <div className="mt-2 flex items-center justify-center gap-2 text-xs text-zinc-200">
          <strong className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border border-zinc-700/70 dark:border-white/15 ${currentRank.bg} ${currentRank.badgeColor}`}>
            {CurrentRankIcon ? <CurrentRankIcon className="h-4 w-4 shrink-0" /> : currentRank.icon}
            <span>{currentRank.name}</span>
          </strong>
        </div>
      </Card>
      <div className="space-y-2.5">
        {NET_WORTH_RANKS.map((r) => {
          const isUnlocked = netWorth >= r.minNetWorth;
          const isCurrent = r.id === currentRank.id;
          const RankItemIcon = typeof r?.icon === "string" ? null : r?.icon;
          return (
            <div
              key={r.id}
              className={`flex items-center justify-between gap-3 rounded-[16px] border p-3.5 transition-all ${
                isCurrent
                  ? "border-amber-500/60 dark:border-amber-400/50 bg-amber-950/25"
                  : isUnlocked ? "border-zinc-700/75 dark:border-white/[0.08] bg-surface dark:bg-[#13161D]" : "border-zinc-800/65 dark:border-white/[0.04] bg-surface2/60 dark:bg-[#0D0F14] opacity-65"
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border border-zinc-700/70 dark:border-white/15 ${r.bg} ${r.badgeColor}`}>
                  {RankItemIcon ? <RankItemIcon className="h-6 w-6" /> : r.icon}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display text-sm uppercase tracking-wider text-zinc-100 font-black truncate">{r.name}</span>
                    {isCurrent && <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black uppercase text-[#11141B]">Active</span>}
                    {isUnlocked && !isCurrent && <span className="text-[10px] font-bold uppercase text-emerald-400">Unlocked</span>}
                    {!isUnlocked && <span className="text-[10px] font-bold uppercase text-zinc-500">Locked</span>}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
                    <span className="text-amber-300 font-bold">{money(r.minNetWorth)}</span>
                    <span className="text-sky-300 font-bold">{r.perk}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
