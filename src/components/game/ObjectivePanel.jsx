import { useState, useMemo, useEffect, useRef } from "react";
import {
  Car,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  HelpCircle,
  AlertTriangle,
  Gamepad2,
  Coins,
  Users,
  Store,
  MapPin,
  Crosshair,
  Swords,
  Lock,
  Crown,
  Siren,
  Target,
  Trophy,
  Zap,
  Shield,
  Wrench,
  Sprout,
  FlaskConical,
  Pickaxe,
  HeartPulse,
  ShoppingBag,
  TrendingUp,
  Gift,
  FileWarning,
  Heart,
  Flame,
  Dice5,
  Gem,
  Landmark,
  Award,
  Star,
  BookOpen,
} from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useGame } from "../../store/game";
import { cedi } from "../../lib/fmt";
import { launchChapterCarChase, launchChapterStoryFight } from "../../lib/storyActionLaunchers";
import { STORY_CHAPTERS, evaluateChapterState } from "../../store/slices/storySlice";

const SYSTEM_ICON_LOOKUP = {
  empire: MapPin,
  front: Store,
  vault: Lock,
  heat: Siren,
  crew: Users,
  market: ShoppingBag,
  locker: Shield,
  buffs: Zap,
  workshop: Wrench,
  contraband: TrendingUp,
  heist: Crosshair,
  clinic: HeartPulse,
  daily: Gift,
  farm: Sprout,
  methlab: FlaskConical,
  mining: Pickaxe,
  rivals: Swords,
  skills: Zap,
  blackmail: FileWarning,
  confidante: Heart,
  war: Flame,
  betting: Dice5,
  areadon: Crown,
  luxury: Gem,
  bigman: Landmark,
  prestige: Award,
  wealth: Coins,
  power: Swords,
  level: Star,
  trophy: Trophy,
};

function navigateToObjective(obj, setTab, openMore, activeChapter) {
  if (!obj) return;
  if (obj.targetTab === "story_fight" || obj.objectiveType === "fight") {
    launchChapterStoryFight(activeChapter);
    return;
  }
  if (obj.targetTab === "car_chase" || obj.objectiveType === "car_chase_time") {
    launchChapterCarChase({
      chapter: activeChapter,
      targetSec: obj.targetSec || activeChapter?.carChase?.targetSec || 30,
      label: obj.shortLabel || activeChapter?.carChase?.label,
    });
    return;
  }
  if (obj.actionLabel === "All Plots" || obj.targetTab === "hustle_plots") {
    window.dispatchEvent(new CustomEvent("uw:open-all-plots"));
    return;
  }
  if (obj.targetMoreTab === "heat" || obj.actionLabel === "Police HQ") {
    window.dispatchEvent(new CustomEvent("uw:focus-police-hq"));
    return;
  }
  if (obj.targetMoreTab) {
    openMore(obj.targetMoreTab);
  } else if (obj.targetTab) {
    setTab(obj.targetTab, { skipPrompt: true });
  }
  const isRoadTap =
    obj.objectiveType === "tap_vehicle" || String(obj.id || "").endsWith("_seq_road_tap");
  if (isRoadTap) {
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent("uw:focus-mission-turf"));
    }, 90);
  }
}

const STEPS = [
  { id: "claim", icon: MapPin, label: "Claim Plot #1", done: (p) => !!p.first_business_claimed, tab: "hustle_plots" },
  { id: "tap", icon: Coins, label: "Earn GH₵150", done: (p) => Number(p.lifetime || 0) >= 150, tab: "hustle_plots" },
  {
    id: "manager",
    icon: Users,
    label: "Assign Crew",
    done: (p) =>
      Object.values(p.plot_hustle_managers || {}).some((arr) => Array.isArray(arr) && arr.length > 0) ||
      Object.values(p.hustle_managers || {}).some((arr) => Array.isArray(arr) && arr.length > 0) ||
      Object.keys(p.hustle_assign || {}).length > 0,
    tab: "hustle_plots",
  },
  { id: "launder", icon: Store, label: "Wash Cash", done: (p) => Number(p.clean || 0) > 0 || (p.batches || []).length > 0, tab: "hustle_plots" },
  { id: "land", icon: Landmark, label: "Unlock Plot #2", done: (p) => (p.player_plots || []).filter((x) => x.isUnlocked).length >= 2, tab: "hustle_plots" },
  {
    id: "build",
    icon: Wrench,
    label: "Build Plot #2",
    done: (p) => (p.player_plots || []).filter((x) => x.isUnlocked && (x.hustleID || x.building)).length >= 2,
    tab: "hustle_plots",
  },
  { id: "crew", icon: Users, label: "Recruit Crew", done: (p) => (p.crew || []).filter((c) => !c.merc).length >= 3, tab: "crew" },
  {
    id: "heist",
    icon: Crosshair,
    label: "Run Heist",
    done: (p) => (p.heists || []).length > 0 || (p.log || []).some((l) => /Clean job|heist/i.test(l.msg)) || p.level >= 6,
    tab: "heists",
  },
  {
    id: "rival",
    icon: Swords,
    label: "Hit Rival",
    done: (p) => Object.keys(p.rival_launder_day?.used || {}).length > 0 || Number(p.rival_hits_count || 0) > 0,
    tab: "rivals",
  },
  { id: "vault", icon: Lock, label: "Upgrade Vault", done: (p) => (p.upgrades?.vault || 0) >= 1 || (p.facilities?.vault || 0) >= 1, tab: "vault" },
  {
    id: "skills",
    icon: Zap,
    label: "Hire Specialist",
    done: (p) =>
      Number(p.skills_upgraded_count || 0) > 0 ||
      Object.values(p.v3_skill_tree?.branches || {}).some((b) => Array.isArray(b?.nodes) && b.nodes.some((n) => n && n !== "empty")),
    tab: "skills",
  },
  { id: "farm", icon: Sprout, label: "Harvest Crop", done: (p) => Number(p.farm_harvest_count || 0) > 0, tab: "farm" },
];

export function nextAction(p, d) {
  const nowSec = useGame.getState().now();
  const exposed = Math.max(0, Number(p.dirty) - Number(d.vault_cap));
  if (!p.first_business_claimed) {
    return { tone: "good", text: "Claim free Plot #1", tab: "hustle_plots" };
  }
  if (p.raid) {
    return { tone: "danger", text: "Raid incoming · Defend", tab: "rivals" };
  }
  if (p.heat >= 60) {
    return { tone: "danger", text: `Heat ${Math.round(p.heat)}% · Cool down`, more: "heat" };
  }
  if ((p.heists || []).some((h) => h.end <= nowSec)) {
    return { tone: "good", text: "Heist ready · Collect", tab: "heists" };
  }
  if ((p.batches || []).some((b) => b.end <= nowSec)) {
    return { tone: "good", text: "Wash ready · Collect", tab: "hustle_plots" };
  }
  if ((p.farm?.plots || []).some((x) => x.strain && x.end <= nowSec)) {
    return { tone: "good", text: "Crop ready · Harvest", tab: "farm" };
  }
  if (exposed > Number(d.vault_cap) * 2 && Object.keys(p.fronts || {}).length) {
    return { tone: "warn", text: `${cedi(exposed)} exposed · Vault`, tab: "vault" };
  }
  if (!p.daily?.login_claimed) {
    return { tone: "good", text: "Daily reward ready", tab: "daily" };
  }
  const step = STEPS.find((s) => !s.done(p));
  if (step) return { tone: "info", text: step.label, tab: step.tab, more: step.more };
  return { tone: "info", text: "Expand empyr turfs", tab: "hustle_plots" };
}

const TONE = {
  danger: "border-blood bg-blood/10 text-blood",
  warn: "border-orange-400 bg-orange-400/10 text-orange-300",
  good: "border-kgreen bg-kgreen/10 text-kgreen",
  info: "border-gold bg-gold/5 text-gold",
};

function getActionIcon(obj) {
  if (obj?.targetTab === "story_fight" || obj?.objectiveType === "fight") return Swords;
  if (obj?.targetTab === "car_chase" || obj?.objectiveType === "car_chase_time") return Car;
  return ChevronRight;
}

export default function ObjectivePanel() {
  const {
    player: p,
    derived: d,
    chapters,
    storyProgress,
    openStoryModal,
    completeCurrentStoryChapter,
    onGameStoryAction,
    setTab,
    openMore,
  } = useGame(
    useShallow((s) => ({
      player: s.player,
      derived: s.derived,
      chapters: s.chapters,
      storyProgress: s.storyProgress,
      openStoryModal: s.openStoryModal,
      completeCurrentStoryChapter: s.completeCurrentStoryChapter,
      onGameStoryAction: s.onGameStoryAction,
      setTab: s.setTab,
      openMore: s.openMore,
    }))
  );
  const [help, setHelp] = useState(false);
  const [minimized, setMinimized] = useState(localStorage.getItem("uw_obj_min") === "1");
  const lastAutoSyncRef = useRef("");
  const chapterList = chapters || STORY_CHAPTERS;
  const activeIdx = storyProgress?.currentChapterIndex || 0;
  const activeChapter = chapterList[activeIdx] || chapterList[0];
  const storyEval = useMemo(
    () => (p && activeChapter ? evaluateChapterState(activeChapter, p, d, storyProgress) : null),
    [p, d, activeChapter, storyProgress]
  );

  useEffect(() => {
    if (!activeChapter || !storyEval || !onGameStoryAction) return;
    const completedIds = storyProgress?.completedStepsByChapter?.[activeChapter.id] || [];
    const currentStepObj = storyEval.objectives?.[completedIds.length];
    if (currentStepObj && currentStepObj.done && !completedIds.includes(currentStepObj.id)) {
      const syncKey = `${activeChapter.id}:${completedIds.length}:${currentStepObj.id}`;
      if (lastAutoSyncRef.current !== syncKey) {
        lastAutoSyncRef.current = syncKey;
        onGameStoryAction("story_sync");
      }
    }
  }, [activeChapter, storyEval, storyProgress, onGameStoryAction]);

  const na = nextAction(p, d);
  const go = () => (na.more ? openMore(na.more) : na.tab && setTab(na.tab, { skipPrompt: true }));
  const helpBtn = (
    <button
      type="button"
      onClick={() => setHelp(!help)}
      className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-gold"
      data-testid="money-help-btn"
      title="Help"
      aria-label="Help"
    >
      <HelpCircle className="h-4 w-4" />
    </button>
  );
  const PrimaryChapterIcon = SYSTEM_ICON_LOOKUP[activeChapter?.primaryIconKey || "empire"] || Gamepad2;

  return (
    <div className="mt-2 grid grid-cols-1 gap-2" data-testid="objective-panel">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
          <Target className="h-3.5 w-3.5 text-gold" />
          <span>{activeChapter ? `T${activeChapter.number}` : "Task"}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setMinimized(!minimized);
            localStorage.setItem("uw_obj_min", !minimized ? "1" : "0");
          }}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-gold hover:bg-white/[0.08]"
          data-testid="minimize-objectives-btn"
          title={minimized ? "Show" : "Hide"}
          aria-label={minimized ? "Show" : "Hide"}
        >
          {minimized ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
      </div>
      {!minimized && (
        <>
          {activeChapter &&
            storyEval &&
            (() => {
              const revealedObjectives = storyEval.objectives.filter(
                (o) => !o.isLockedSequential && o.isRevealed !== false
              );
              const activeObj =
                revealedObjectives.find((o) => !o.done) ||
                (!storyEval.allDone ? storyEval.objectives.find((o) => !o.done) : null) ||
                null;
              const totalCount = storyEval.objectives.length || 5;
              const ActiveObjIcon = activeObj
                ? SYSTEM_ICON_LOOKUP[activeObj.iconKey || "empire"] || Target
                : Trophy;
              const ActionIcon = getActionIcon(activeObj);
              return (
                <div
                  className="noir-surface rounded-xl border border-[#2A3240] bg-[#12161E] p-2.5 space-y-2"
                  data-testid="story-objective-tracker"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openStoryModal(
                          activeIdx,
                          activeChapter.openingScene.length + 1,
                          storyEval.allDone ? "cleared" : "mission"
                        )
                      }
                      className="flex items-center gap-2 min-w-0 text-left hover:text-[#C9A05B] transition-colors"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#C9A05B]/45 bg-[#1B1811] text-[#D4A44C]">
                        <PrimaryChapterIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#F3EFE6] truncate">
                          {activeChapter.title}
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {storyEval.allDone ? (
                        <button
                          type="button"
                          onClick={() => completeCurrentStoryChapter()}
                          className="btn-press flex h-8 items-center gap-1 rounded-lg bg-[#3FA66C] px-2.5 text-[#08130D] hover:brightness-110"
                          title="Claim"
                          aria-label="Claim"
                        >
                          <Trophy className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            openStoryModal(activeIdx, activeChapter.openingScene.length + 1, "mission")
                          }
                          className="btn-press flex h-8 items-center gap-1 rounded-lg border border-zinc-700/80 bg-[#161A24] px-2 text-[10.5px] font-mono text-[#D4A44C] hover:border-[#C9A05B]"
                          title="Story"
                          aria-label="Story"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>
                            {storyEval.completedCount}/{totalCount}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {storyEval.objectives.map((stepObj) => {
                      const isDone = Boolean(stepObj.done && !stepObj.isLockedSequential);
                      const isCurrent = activeObj?.id === stepObj.id;
                      return (
                        <span
                          key={stepObj.id}
                          className={`h-1.5 flex-1 rounded-full transition-all flex items-center justify-center ${
                            isDone ? "bg-[#3FA66C]" : isCurrent ? "bg-[#C9A05B]" : "bg-zinc-800"
                          }`}
                        />
                      );
                    })}
                  </div>
                  {activeObj && (
                    <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-[#151923] p-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#C9A05B]/40 bg-[#1B1811] text-[#D4A44C]">
                        <ActiveObjIcon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-medium text-[#F3EFE6] truncate">
                            {activeObj.shortLabel || activeObj.label}
                          </span>
                          <span className="font-mono text-[10px] tabular-nums text-[#D4A44C] shrink-0">
                            {activeObj.currentText}/{activeObj.targetText}
                          </span>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                          <div
                            className="h-full bg-[#C9A05B] transition-all duration-300"
                            style={{ width: `${activeObj.progressPct}%` }}
                          />
                        </div>
                      </div>
                      {(activeObj.targetTab || activeObj.targetMoreTab) && (
                        <button
                          type="button"
                          onClick={() => navigateToObjective(activeObj, setTab, openMore, activeChapter)}
                          className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C9A05B] text-[#0B0E13] hover:brightness-110"
                          title={activeObj.actionLabel || "Go"}
                          aria-label={activeObj.actionLabel || "Go"}
                        >
                          <ActionIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          {(p.raid || na.tone === "danger") && (
            <div
              className={`flex min-h-[40px] items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left ${TONE[na.tone]}`}
              data-testid="next-action"
            >
              <button
                type="button"
                onClick={go}
                className="btn-press flex flex-1 items-center gap-2 min-w-0 text-left"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <div className="text-xs font-bold leading-snug text-zinc-100 truncate" data-testid="next-action-text">
                  {na.text}
                </div>
              </button>
              {helpBtn}
            </div>
          )}
        </>
      )}
      {help && (
        <div
          className="grid grid-cols-2 gap-1.5 rounded-lg border border-zinc-800/90 bg-ink p-2 text-[11px] text-zinc-200"
          data-testid="money-help"
        >
          <div className="flex items-center gap-1.5">
            <Coins className="h-3.5 w-3.5 text-gold shrink-0" />
            <span>Dirty</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Landmark className="h-3.5 w-3.5 text-kgreen shrink-0" />
            <span>Clean</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Siren className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>Heat</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-blood shrink-0" />
            <span>{cedi(d.vault_cap)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function MapObjectivePill() {
  const {
    player: p,
    derived: d,
    chapters,
    storyProgress,
    storyModalOpen,
    openStoryModal,
    completeCurrentStoryChapter,
    onGameStoryAction,
    setTab,
    openMore,
  } = useGame(
    useShallow((s) => ({
      player: s.player,
      derived: s.derived,
      chapters: s.chapters,
      storyProgress: s.storyProgress,
      storyModalOpen: s.storyModalOpen,
      openStoryModal: s.openStoryModal,
      completeCurrentStoryChapter: s.completeCurrentStoryChapter,
      onGameStoryAction: s.onGameStoryAction,
      setTab: s.setTab,
      openMore: s.openMore,
    }))
  );
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== "undefined" && localStorage.getItem("uw_map_obj_collapsed") === "1"
  );
  const lastMapSyncRef = useRef("");
  const chapterList = chapters || STORY_CHAPTERS;
  const activeIdx = storyProgress?.currentChapterIndex || 0;
  const activeChapter = chapterList[activeIdx] || chapterList[0];
  const storyFinished = (storyProgress?.completedChapterIds?.length || 0) >= chapterList.length;
  const storyEval = useMemo(
    () =>
      p && activeChapter && !storyFinished
        ? evaluateChapterState(activeChapter, p, d, storyProgress)
        : null,
    [p, d, activeChapter, storyFinished, storyProgress]
  );

  useEffect(() => {
    if (!activeChapter || !storyEval || storyFinished || !onGameStoryAction) return;
    const completedIds = storyProgress?.completedStepsByChapter?.[activeChapter.id] || [];
    const currentStepObj = storyEval.objectives?.[completedIds.length];
    if (currentStepObj && currentStepObj.done && !completedIds.includes(currentStepObj.id)) {
      const syncKey = `${activeChapter.id}:${completedIds.length}:${currentStepObj.id}`;
      if (lastMapSyncRef.current !== syncKey) {
        lastMapSyncRef.current = syncKey;
        onGameStoryAction("story_sync");
      }
    }
  }, [activeChapter, storyEval, storyFinished, storyProgress, onGameStoryAction]);

  if (!p || !activeChapter || storyFinished || !storyEval || storyModalOpen) return null;

  const revealedObjectives = storyEval.objectives.filter(
    (o) => !o.isLockedSequential && o.isRevealed !== false
  );
  const activeObj =
    revealedObjectives.find((o) => !o.done) ||
    (!storyEval.allDone ? storyEval.objectives.find((o) => !o.done) : null) ||
    null;
  const ActiveObjIcon = activeObj ? SYSTEM_ICON_LOOKUP[activeObj.iconKey || "empire"] || Target : Trophy;
  const ActionIcon = getActionIcon(activeObj);

  if (collapsed) {
    return (
      <div className="pointer-events-auto flex items-center gap-1.5" data-testid="map-objective-pill-collapsed">
        <button
          type="button"
          onClick={() => {
            setCollapsed(false);
            localStorage.setItem("uw_map_obj_collapsed", "0");
          }}
          className={`noir-surface btn-press flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/15 bg-[#0D1017]/95 px-3 py-1 text-[11px] font-mono font-bold shadow-[0_6px_18px_rgba(0,0,0,0.5)] ${
            storyEval.allDone ? "text-emerald-400" : "text-amber-300"
          }`}
          title="Show Objectives"
          aria-label="Show Objectives"
        >
          {storyEval.allDone ? <Check className="h-3.5 w-3.5" /> : <Target className="h-3.5 w-3.5" />}
          <span>
            {storyEval.allDone
              ? `T${activeChapter.number}`
              : `T${activeChapter.number} ${storyEval.completedCount}/${storyEval.objectives.length}`}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`noir-surface pointer-events-auto rounded-2xl border bg-[#0D1017]/95 backdrop-blur-[4px] p-2 shadow-[0_8px_24px_rgba(0,0,0,0.55)] transition-colors ${
        storyEval.allDone ? "border-emerald-500/65" : "border-white/15"
      }`}
      data-testid="map-objective-pill"
    >
      <div className="flex items-center justify-between gap-1.5 mb-1.5">
        <button
          type="button"
          onClick={() =>
            openStoryModal(
              activeIdx,
              activeChapter.openingScene.length + 1,
              storyEval.allDone ? "cleared" : "mission"
            )
          }
          className="flex items-center gap-1.5 min-w-0 text-left hover:text-amber-300 transition-colors"
          title="Open Story"
        >
          <span className="shrink-0 rounded-md bg-amber-400/15 border border-amber-400/35 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-amber-300">
            {activeChapter.number === 34 ? "FIN" : `T${activeChapter.number}`}
          </span>
          <span className="text-[11.5px] font-semibold text-zinc-100 truncate">
            {activeChapter.title}
          </span>
        </button>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              openStoryModal(
                activeIdx,
                activeChapter.openingScene.length + 1,
                storyEval.allDone ? "cleared" : "mission"
              )
            }
            className="btn-press flex h-7 w-7 items-center justify-center rounded-lg text-amber-300 hover:bg-white/10"
            title="Story"
            aria-label="Open Story"
          >
            <BookOpen className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCollapsed(true);
              localStorage.setItem("uw_map_obj_collapsed", "1");
            }}
            className="btn-press flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10"
            title="Hide"
            aria-label="Minimize"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {storyEval.allDone ? (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 flex-1">
            {storyEval.objectives.map((stepObj) => (
              <span key={stepObj.id} className="h-1.5 flex-1 rounded-full bg-emerald-400" />
            ))}
          </div>
          <button
            type="button"
            onClick={() => completeCurrentStoryChapter()}
            className="btn-press flex h-8 items-center gap-1 rounded-lg bg-emerald-400 px-3 text-[11px] font-bold text-[#08130D] shrink-0"
            title="Claim"
            aria-label="Claim"
          >
            <Trophy className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        activeObj && (
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-500/15 text-amber-300">
              <ActiveObjIcon className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-zinc-100 truncate">
                  {activeObj.shortLabel || activeObj.label}
                </span>
                <span className="font-mono text-[9.5px] font-bold text-amber-300 shrink-0 tabular-nums">
                  {activeObj.currentText}/{activeObj.targetText}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {storyEval.objectives.map((stepObj) => {
                  const isDone = Boolean(stepObj.done && !stepObj.isLockedSequential);
                  const isCurrent = activeObj?.id === stepObj.id;
                  return (
                    <span
                      key={stepObj.id}
                      className={`h-1 flex-1 rounded-full transition-all ${
                        isDone ? "bg-emerald-400" : isCurrent ? "bg-amber-400" : "bg-zinc-800"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
            {(activeObj.targetTab || activeObj.targetMoreTab) && (
              <button
                type="button"
                onClick={() => navigateToObjective(activeObj, setTab, openMore, activeChapter)}
                data-testid="map-objective-go-btn"
                className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-[#0B0E13] hover:brightness-110"
                title={activeObj.actionLabel || "Go"}
                aria-label={activeObj.actionLabel || "Go"}
              >
                <ActionIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        )
      )}
    </div>
  );
}
