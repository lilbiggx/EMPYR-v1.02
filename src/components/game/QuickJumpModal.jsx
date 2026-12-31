import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { useGame } from "../../store/game";
import { getSystemUnlockChapter, isSystemUnlocked } from "../../store/slices/storySlice";
import { getBuildingFogLockInfo } from "../../engine/fogLock";
import { toast } from "sonner";
import { useTestToolsEnabled } from "../../lib/devMode";
import { PopIconBadge } from "../three/MapPinGlyph";
import {
  Search, X, Building2, Users, Crosshair, Store, Building, Wrench,
  BarChart3, Coins, Sprout, HeartPulse, Flame, Shield,
  Settings as SettingsIcon, Zap, Siren,
  Tv, Church, Music, Film, Compass,
  FlaskConical, Pickaxe, Laptop, Swords, Hammer, Vault, Landmark,
  TrendingUp, Dices, Backpack, UserPlus, Skull, Handshake, FileWarning,
  Heart, Award, Shirt, Trophy, Crown, Ticket, Car, Gift, BookOpen, ShieldAlert, Clock,
} from "lucide-react";
const RECENT_KEY = "ge_recent_pages_v1";
const DEFAULT_RECENTS = ["tab-hustle", "tab-crew", "tab-heists", "tab-market", "vault", "settings"];
export default function QuickJumpModal() {
  const quickJumpOpen = useGame((s) => s.quickJumpOpen);
  if (!quickJumpOpen) return null;
  return <QuickJumpModalInner />;
}
function QuickJumpModalInner() {
  const quickJumpOpen = useGame((s) => s.quickJumpOpen);
  const setQuickJumpOpen = useGame((s) => s.setQuickJumpOpen);
  const setTab = useGame((s) => s.setTab);
  const openMore = useGame((s) => s.openMore);
  const closeMore = useGame((s) => s.closeMore);
  const storyProgress = useGame((s) => s.storyProgress);
  const player = useGame((s) => s.player);
  const testToolsOn = useTestToolsEnabled();
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [recentIds, setRecentIds] = useState(() => {
    try {
      const stored = localStorage.getItem(RECENT_KEY);
      const parsed = stored ? JSON.parse(stored) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_RECENTS;
    } catch {return DEFAULT_RECENTS;}
  });
  const recordVisit = (id) => {
    try {
      const next = [id, ...recentIds.filter((x) => x !== id)].slice(0, 6);
      setRecentIds(next);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {}
  };
  const ALL_PAGES = useMemo(() => {
    const list = [
      { id: "tab-hustle", glyphId: "hustle_plots", key: "empire", category: "core", color: "#60A5FA", title: "All Plots", desc: "Turf plots & fronts", icon: Coins, tag: "Core", action: () => setTab("hustle_plots", { skipPrompt: true }), keywords: "hustle plots street cash tap collect side hustle fronts money launder" },
      { id: "tab-empire", glyphId: "mansion", key: "empire", category: "core", color: "#FACC15", title: "3D Map", desc: "Live 3D city map", icon: Building2, tag: "Core", action: () => setTab("empire", { skipPrompt: true }), keywords: "turf city 3d business district plot land street hustle cash revenue obuasi mine map" },
      { id: "tab-crew", glyphId: "crew", key: "crew", category: "core", color: "#34D399", title: "Crew", desc: "Roster & training", icon: Users, tag: "Core", action: () => setTab("crew", { skipPrompt: true }), keywords: "crew roster hire recruit agency traits wage train drill" },
      { id: "tab-heists", glyphId: "heists", key: "heists", category: "core", color: "#F472B6", title: "Heists", desc: "Crew scores & loot", icon: Crosshair, tag: "Core", action: () => setTab("heists", { skipPrompt: true }), keywords: "heist score robbery bank armored job truck infiltration plan" },
      { id: "tab-market", glyphId: "market", key: "market", category: "core", color: "#FDE047", title: "Market", desc: "Black market & gear", icon: Store, tag: "Core", action: () => setTab("market", { skipPrompt: true }), keywords: "market boutique weapons arms guns drip black market" },
      { id: "tab-more", glyphId: "stats", key: "empire", category: "core", color: "#38BDF8", title: "All Modules", desc: "Icon hub", icon: Compass, tag: "Core", action: () => closeMore(), keywords: "all modules directory menu browse everything hub" },
      { id: "mansion", glyphId: "mansion", key: "mansion", category: "ops", color: "#60A5FA", title: "Compound", desc: "Base facilities", icon: Building, tag: "Ops", action: () => setTab("mansion", { skipPrompt: true }), keywords: "compound mansion upgrade facilities base headquarters" },
      { id: "vault", glyphId: "vault", key: "vault", category: "ops", color: "#38BDF8", title: "Vault", desc: "Dirty cash shield", icon: Vault, tag: "Ops", action: () => setTab("vault", { skipPrompt: true }), keywords: "vault protect dirty cash cap safehouse storage raid security shield" },
      { id: "farm", glyphId: "farm", key: "farm", category: "ops", color: "#4ADE80", title: "Farm", desc: "Herbal crops", icon: Sprout, tag: "Ops", action: () => setTab("farm", { skipPrompt: true }), keywords: "farm weed cannabis grow crops greenhouse strains harvest seeds" },
      { id: "methlab", glyphId: "methlab", key: "methlab", category: "ops", color: "#A78BFA", title: "Lab", desc: "Synthesis cooks", icon: FlaskConical, tag: "Ops", action: () => setTab("methlab", { skipPrompt: true }), keywords: "meth lab cook chemicals cookhouse product batch production" },
      { id: "mining", glyphId: "mining", key: "mining", category: "ops", color: "#FACC15", title: "Gold Mine", desc: "Ore & rigs", icon: Pickaxe, tag: "Ops", action: () => setTab("mining", { skipPrompt: true }), keywords: "mining gold rigs concession concessions extraction ore galamsey" },
      { id: "musicstudio", glyphId: "musicstudio", key: "empire", category: "ops", color: "#F472B6", title: "Studio", desc: "Highlife records", icon: Music, tag: "Ops", action: () => setTab("musicstudio", { skipPrompt: true }), keywords: "music studio highlife afrobeats record label album royalties artist drill" },
      { id: "streaming", glyphId: "streaming", key: "empire", category: "ops", color: "#34D399", title: "Streaming", desc: "Live broadcasts", icon: Tv, tag: "Ops", action: () => setTab("streaming", { skipPrompt: true }), keywords: "streaming business livestream creator network viral vod subs broadcast twitch youtube" },
      { id: "xstudio", glyphId: "xstudio", key: "empire", category: "ops", color: "#FB7185", title: "X-Studio", desc: "Midnight films", icon: Film, tag: "Ops", action: () => setTab("xstudio", { skipPrompt: true }), keywords: "xstudio x-studio velvet midnight films director adult film ppv shoot cinema" },
      { id: "church", glyphId: "church", key: "empire", category: "ops", color: "#FDE047", title: "Church", desc: "Ministry tithes", icon: Church, tag: "Ops", action: () => setTab("church", { skipPrompt: true }), keywords: "church ministry pastor bishop apostle tithes offerings revival sanctuary crusade" },
      { id: "cyberfraud", glyphId: "cyberfraud", key: "empire", category: "ops", color: "#38BDF8", title: "Cyber Hub", desc: "Darknet & crypto", icon: Laptop, tag: "Ops", action: () => setTab("cyberfraud", { skipPrompt: true }), keywords: "cyber scam fraud syndicate hacker darknet phishing crypto wire romance" },
      { id: "workshop", glyphId: "workshop", key: "workshop", category: "ops", color: "#F59E0B", title: "Forge", desc: "Craft firearms", icon: Hammer, tag: "Ops", action: () => setTab("workshop", { skipPrompt: true }), keywords: "workshop craft weapons forge guns tools crafting bench upgrade" },
      { id: "medical", glyphId: "medical", key: "medical", category: "ops", color: "#34D399", title: "Clinic", desc: "Heal wounded crew", icon: HeartPulse, tag: "Ops", action: () => setTab("medical", { skipPrompt: true }), keywords: "clinic medical hospital heal injured crew doctor health trauma" },
      { id: "robbery", glyphId: "robbery", key: "robbery", category: "ops", color: "#FB7185", title: "Assassins", desc: "Contract hits", icon: Swords, tag: "Ops", action: () => setTab("assassins", { skipPrompt: true }), keywords: "assassins school contract hitman sniper poison ambush dirty cash robbery armored bank heist transport bullion raid strike" },
      ...(testToolsOn ? [{ id: "tab-crew-ops", glyphId: "rivals", key: "empire", category: "ops", color: "#F472B6", title: "Hood Ops", desc: "Street mini-games", icon: Flame, tag: "Ops", action: () => setTab("crew_ops", { skipPrompt: true }), keywords: "hood ops minigames dice ceelo safe crack corner knuckles wiretap turf defense" }] : []),
      { id: "rivals", glyphId: "rivals", key: "rivals", category: "syndicate", color: "#60A5FA", title: "Rivals", desc: "Syndicate war", icon: Shield, tag: "Turf", action: () => setTab("rivals", { skipPrompt: true }), keywords: "rivals syndicates bosses racketeering pvp attack war dossiers bounties" },
      { id: "mercs", glyphId: "mercs", key: "rivals", category: "syndicate", color: "#34D399", title: "Mercs", desc: "Rent enforcers", icon: UserPlus, tag: "Turf", action: () => openMore("mercs"), keywords: "mercs mercenary hire rent trade syndicate" },
      { id: "rivalevents", glyphId: "rivalevents", key: "rivalevents", category: "syndicate", color: "#FB7185", title: "Raids", desc: "Turf defense", icon: ShieldAlert, tag: "Turf", action: () => openMore("rivalevents"), keywords: "war events ambushes disputes retaliations rival attacks raid defense" },
      { id: "heat", glyphId: "heat", key: "heat", category: "syndicate", color: "#F43F5E", title: "Police HQ", desc: "Bribes & heat", icon: Siren, tag: "Turf", action: () => openMore("heat"), keywords: "heat police wanted stars bribe cops lie low lawyer surveillance swat raid" },
      { id: "areadon", glyphId: "areadon", key: "areadon", category: "syndicate", color: "#A78BFA", title: "Area Dons", desc: "District pacts", icon: Skull, tag: "Turf", action: () => openMore("areadon"), keywords: "area don kingpin district territory tribute negotiation pacts" },
      { id: "bigman", glyphId: "bigman", key: "bigman", category: "syndicate", color: "#FACC15", title: "Big Man", desc: "VIP immunity", icon: Handshake, tag: "Turf", action: () => openMore("bigman"), keywords: "big man connections politician judge commissioner bribe influence power" },
      { id: "blackmail", glyphId: "blackmail", key: "blackmail", category: "syndicate", color: "#38BDF8", title: "Blackmail", desc: "Intel & squeeze", icon: FileWarning, tag: "Turf", action: () => openMore("blackmail"), keywords: "blackmail intel extortion squeeze targets documents leverage" },
      { id: "girlfriend", glyphId: "girlfriend", key: "confidante", category: "syndicate", color: "#F472B6", title: "Confidante", desc: "VIP perks", icon: Heart, tag: "Turf", action: () => openMore("girlfriend"), keywords: "girlfriend confidante romance vip lounge gifts perks" },
      { id: "skills", glyphId: "skills", key: "skills", category: "character", color: "#FACC15", title: "Skill Tree", desc: "Hire specialists", icon: Zap, tag: "Ranks", action: () => setTab("skills", { skipPrompt: true }), keywords: "skills skill tree specialists buffs compound synergies" },
      { id: "mastery", glyphId: "mastery", key: "skills", category: "character", color: "#A78BFA", title: "Mastery", desc: "Titles & tiers", icon: Award, tag: "Ranks", action: () => openMore("mastery"), keywords: "mastery titles legacy tiers milestones rewards" },
      { id: "locker", glyphId: "locker", key: "locker", category: "character", color: "#38BDF8", title: "Locker", desc: "3D gear & look", icon: Shirt, tag: "Ranks", action: () => setTab("locker", { skipPrompt: true }), keywords: "locker gear inventory loadout clothes weapons armour builder outfit avatar" },
      { id: "inventory", glyphId: "inventory", key: "inventory", category: "character", color: "#34D399", title: "Supplies", desc: "Buffs & items", icon: Backpack, tag: "Ranks", action: () => openMore("inventory"), keywords: "inventory supplies buffs consumables use item timeskip burner energy feast radio lockpick plasma shield" },
      { id: "stats", glyphId: "stats", key: "stats", category: "character", color: "#FDE047", title: "Stats", desc: "Records & trophies", icon: BarChart3, tag: "Ranks", action: () => setTab("stats", { skipPrompt: true }), keywords: "stats trophies achievements milestones statistics record progress rewards" },
      { id: "leaderboard", glyphId: "leaderboard", key: "stats", category: "character", color: "#FACC15", title: "Ranks", desc: "Top bosses", icon: Trophy, tag: "Ranks", action: () => setTab("leaderboard", { skipPrompt: true }), keywords: "leaderboard rankings top bosses net worth standings" },
      { id: "prestige", glyphId: "prestige", key: "prestige", category: "character", color: "#F472B6", title: "Prestige", desc: "Dynasty reset", icon: Crown, tag: "Ranks", action: () => openMore("prestige"), keywords: "prestige dynasty reset respect permanent multiplier" },
      { id: "season", glyphId: "season", key: "empire", category: "character", color: "#C084FC", title: "Season", desc: "Pass rewards", icon: Ticket, tag: "Ranks", action: () => openMore("season"), keywords: "season pass tiers rewards contracts" },
      { id: "commodities", glyphId: "commodities", key: "commodities", category: "economy", color: "#34D399", title: "Trade", desc: "Crypto market", icon: TrendingUp, tag: "Cash", action: () => openMore("commodities"), keywords: "crypto cryptocurrency bitcoin btc ethereum eth solana sol monero xmr ticker trade market" },
      { id: "betting", glyphId: "betting", key: "betting", category: "economy", color: "#A78BFA", title: "Casino", desc: "Boxing & stakes", icon: Dices, tag: "Cash", action: () => setTab("betting", { skipPrompt: true }), keywords: "betting gamble boxing races dice odds stake casino" },
      { id: "luxury", glyphId: "luxury", key: "luxury", category: "economy", color: "#38BDF8", title: "Luxury", desc: "Cars & estates", icon: Car, tag: "Cash", action: () => openMore("luxury"), keywords: "luxury cars motors vehicles estates supercars penthouse" },
      { id: "statement", glyphId: "statement", key: "statement", category: "economy", color: "#FDE047", title: "Bank", desc: "Cash ledger", icon: Landmark, tag: "Cash", action: () => setTab("statement", { skipPrompt: true }), keywords: "statement ledger cash accounting clean dirty flow financial records bank" },
      { id: "daily", glyphId: "daily", key: "daily", category: "system", color: "#FDE047", title: "Daily", desc: "Streak rewards", icon: Gift, tag: "Sys", action: () => setTab("daily", { skipPrompt: true }), keywords: "daily login streak rewards contracts claim" },
      { id: "encyclopedia", glyphId: "encyclopedia", key: "empire", category: "system", color: "#FB7185", title: "Codex", desc: "Story & guide", icon: BookOpen, tag: "Sys", action: () => setTab("encyclopedia", { skipPrompt: true }), keywords: "encyclopedia codex guide manual story chapters lore help" },
      { id: "settings", glyphId: "settings", key: "settings", category: "system", color: "#38BDF8", title: "Setup", desc: "Audio & saves", icon: SettingsIcon, tag: "Sys", action: () => setTab("settings", { skipPrompt: true }), keywords: "settings sound audio boss name rename cloud save email export import backup" },
      ...(testToolsOn ? [{ id: "testtools", glyphId: "settings", key: "testtools", category: "system", color: "#A78BFA", title: "Test Tools", desc: "Debug overrides", icon: Wrench, tag: "Dev", action: () => openMore("testtools"), keywords: "test tools dev debug cheats presets overrides god mode" }] : []),
    ];
    return list;
  }, [setTab, openMore, closeMore, testToolsOn]);
  const CATEGORIES = [
    { id: "all", label: "All", icon: Compass },
    { id: "core", label: "Core", icon: Zap },
    { id: "ops", label: "Ops", icon: Building },
    { id: "syndicate", label: "Turf", icon: Shield },
    { id: "character", label: "Ranks", icon: Trophy },
    { id: "economy", label: "Cash", icon: Coins },
    { id: "system", label: "Sys", icon: SettingsIcon },
  ];
  const filteredPages = useMemo(() => {
    let list = ALL_PAGES;
    if (selectedCategory !== "all") {list = list.filter((p) => p.category === selectedCategory);}
    const q = query.trim().toLowerCase();
    if (q) {list = list.filter((p) => p.title.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q) || p.tag.toLowerCase().includes(q) || p.keywords.toLowerCase().includes(q));}
    return list.slice().sort((a, bItem) => {
      const aFog = getBuildingFogLockInfo(a.id || a.key, player?.player_plots, player?.area_don);
      const bFog = getBuildingFogLockInfo(bItem.id || bItem.key, player?.player_plots, player?.area_don);
      const aUnl = !aFog?.locked && isSystemUnlocked(a.key, storyProgress);
      const bUnl = !bFog?.locked && isSystemUnlocked(bItem.key, storyProgress);
      if (aUnl !== bUnl) return aUnl ? -1 : 1;
      return 0;
    });
  }, [ALL_PAGES, selectedCategory, query, player?.player_plots, player?.area_don, storyProgress]);
  const recentPages = useMemo(() => {if (query.trim()) return []; return recentIds .map((id) => ALL_PAGES.find((p) => p.id === id || p.key === id)) .filter(Boolean);}, [recentIds, ALL_PAGES, query]);
  useEffect(() => {
    if (quickJumpOpen) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [quickJumpOpen]);
  useEffect(() => {
    if (!quickJumpOpen || !listRef.current) return;
    const item = filteredPages[activeIndex];
    if (!item) return;
    const el = listRef.current.querySelector(`[data-testid="quick-jump-item-${item.id}"]`);
    if (el && typeof el.scrollIntoView === "function") {try {el.scrollIntoView({ block: "nearest" });} catch {}}
  }, [activeIndex, filteredPages, quickJumpOpen]);
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {e.preventDefault(); setQuickJumpOpen(!quickJumpOpen);} else if (e.key === "Escape" && quickJumpOpen) {setQuickJumpOpen(false);}
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [quickJumpOpen, setQuickJumpOpen]);
  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {e.preventDefault(); setActiveIndex((prev) => (prev + 1) % Math.max(1, filteredPages.length));} else if (e.key === "ArrowUp") {e.preventDefault(); setActiveIndex((prev) => (prev - 1 + filteredPages.length) % Math.max(1, filteredPages.length));} else if (e.key === "Enter" && filteredPages[activeIndex]) {e.preventDefault(); handleSelect(filteredPages[activeIndex]);}
  };
  const handleSelect = (page) => {
    const fogLock = getBuildingFogLockInfo(page.id || page.key, player?.player_plots, player?.area_don);
    if (fogLock?.locked) {toast.error(`${page.title} is under fog — buy Plot #${fogLock.plotNumber} (${fogLock.turfName}) to unlock.`, {id: `fog-lock-${fogLock.zoneId}`,}); return;}
    if (isSystemUnlocked(page.key, storyProgress)) {recordVisit(page.id);}
    setQuickJumpOpen(false);
    page.action();
  };
  if (!quickJumpOpen || typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center bg-black/75 backdrop-blur-[4px] p-3 pt-8 sm:pt-14"
      onClick={() => setQuickJumpOpen(false)}
      role="dialog"
      aria-modal="true"
      data-testid="quick-jump-modal"
    >
      <div
        className="w-full max-w-xl rounded-[14px] border border-zinc-700/85 dark:border-white/[0.1] bg-ink dark:bg-[#0B0E14] text-zinc-100 shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col max-h-[82dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 border-b border-zinc-800/90 dark:border-white/[0.08] bg-surface dark:bg-[#10141D] px-3 py-2 flex items-center gap-2">
          <Search className="h-4 w-4 text-amber-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActiveIndex(0); }}
            onKeyDown={handleKeyDown}
            placeholder="Jump..."
            className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none font-medium"
            data-testid="quick-jump-input"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); inputRef.current?.focus(); }}
              className="btn-press flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface2 dark:bg-white/[0.08] text-zinc-300 hover:text-zinc-100"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setQuickJumpOpen(false)}
            className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] border border-zinc-800 dark:border-white/[0.08] bg-surface2 dark:bg-[#171C27] text-zinc-200 hover:border-amber-400/60 hover:text-amber-300"
            aria-label="Close Quick Jump"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-2.5 py-1.5 border-b border-zinc-800/80 dark:border-white/[0.07] bg-zinc-900/50 dark:bg-[#0D1017] shrink-0">
          <div className="grid grid-cols-7 gap-0.5 rounded-[6px] border border-zinc-800 dark:border-white/[0.07] bg-surface2 dark:bg-[#121620] p-0.5">
            {CATEGORIES.map((cat) => {
              const CatIcon = cat.icon;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  title={cat.label}
                  aria-label={cat.label}
                  onClick={() => { setSelectedCategory(cat.id); setActiveIndex(0); }}
                  className={`btn-press flex h-7 items-center justify-center gap-1 rounded-[4px] px-1 text-[10px] font-bold transition-colors ${
                    active ? "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60"
                  }`}
                >
                  <CatIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline truncate">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-2.5 space-y-2.5 hide-scrollbar">
          {recentPages.length > 0 && selectedCategory === "all" && !query && (
            <div className="pb-2 border-b border-zinc-800/80 dark:border-white/[0.07]">
              <div className="grid grid-cols-4 gap-1.5">
                {recentPages.slice(0, 4).map((page) => {
                  const fogLock = getBuildingFogLockInfo(page.id || page.key, player?.player_plots, player?.area_don);
                  const isFogLocked = Boolean(fogLock?.locked);
                  const unlocked = !isFogLocked && isSystemUnlocked(page.key, storyProgress);
                  return (
                    <button
                      key={`rec-${page.id}`}
                      type="button"
                      onClick={() => handleSelect(page)}
                      title={`Recent: ${page.title}`}
                      className={`btn-press flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-[8px] border text-center transition-colors ${
                        unlocked
                          ? "border-zinc-800 dark:border-white/[0.07] bg-surface dark:bg-[#13161E] hover:border-amber-400/50"
                          : "border-zinc-800/50 bg-surface2/50 opacity-55"
                      }`}
                    >
                      <PopIconBadge glyphId={page.glyphId} FallbackIcon={page.icon} accent={page.color} size={17} boxClassName="h-7 w-7 rounded-[7px]" locked={!unlocked} />
                      <span className={`text-[10px] font-semibold truncate w-full ${unlocked ? "text-zinc-200" : "text-zinc-500"}`}>{page.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {filteredPages.length > 0 ? (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
              {filteredPages.map((page, idx) => {
                const active = idx === activeIndex;
                const fogLock = getBuildingFogLockInfo(page.id || page.key, player?.player_plots, player?.area_don);
                const isFogLocked = Boolean(fogLock?.locked);
                const unlocked = !isFogLocked && isSystemUnlocked(page.key, storyProgress);
                const reqCh = getSystemUnlockChapter(page.key);
                return (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => handleSelect(page)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    data-testid={`quick-jump-item-${page.id}`}
                    title={`${page.title} — ${page.desc}`}
                    className={`btn-press relative flex flex-col items-center justify-center gap-1 p-2 rounded-[8px] border text-center transition-all ${
                      !unlocked
                        ? "border-zinc-800/50 dark:border-white/[0.04] bg-surface2/50 dark:bg-[#0F1117] opacity-55"
                        : active
                          ? "border-amber-500/70 dark:border-amber-400/60 bg-surface2 dark:bg-[#1B202C]"
                          : "border-zinc-800 dark:border-white/[0.07] bg-surface dark:bg-[#13161E] hover:border-amber-400/50"
                    }`}
                  >
                    <PopIconBadge glyphId={page.glyphId} FallbackIcon={page.icon} accent={page.color} size={19} boxClassName="h-8 w-8 rounded-[8px]" locked={!unlocked} />
                    <span className={`text-[10.5px] font-semibold tracking-tight truncate w-full ${!unlocked ? "text-zinc-500" : active ? "text-amber-300" : "text-zinc-100"}`}>{page.title}</span>
                    {!unlocked && (
                      <span className="absolute top-1 right-1 rounded bg-zinc-900/90 px-1 py-px font-mono text-[8px] font-bold text-amber-400 tabular-nums">
                        {isFogLocked ? `P${fogLock.plotNumber}` : `C${reqCh}`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-6 text-center text-zinc-400 text-xs rounded-[10px] border border-dashed border-zinc-800 bg-surface dark:bg-[#11141B] space-y-2">
              <div>No match for <b className="text-zinc-100">"{query}"</b></div>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedCategory("all");
                  inputRef.current?.focus();
                }}
                className="btn-press inline-flex h-7 items-center gap-1 rounded-md bg-amber-400 px-3 text-[11px] font-bold text-[#0B0E14]"
              >
                Reset
              </button>
            </div>
          )}
        </div>
        <div className="shrink-0 border-t border-zinc-800/80 dark:border-white/[0.07] bg-surface dark:bg-[#10141D] px-3 py-1.5 flex items-center justify-between gap-2 text-[10.5px] text-zinc-400">
          <button
            type="button"
            onClick={() => {setQuickJumpOpen(false); closeMore();}}
            className="btn-press inline-flex h-7 items-center gap-1.5 rounded-md border border-zinc-800 dark:border-white/[0.08] bg-surface2 dark:bg-[#171C27] px-2.5 text-[11px] font-semibold text-zinc-100 hover:border-amber-400/60 hover:text-amber-300"
          >
            <Compass className="h-3.5 w-3.5 text-amber-400" />
            <span>Hub</span>
          </button>
          <span className="font-mono font-semibold text-zinc-500 tabular-nums">{filteredPages.length}</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
