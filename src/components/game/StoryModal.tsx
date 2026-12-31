import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useShallow } from "zustand/react/shallow";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Car,
  Check,
  ChevronRight,
  Coins,
  Crosshair,
  Crown,
  Dice5,
  Eye,
  FileWarning,
  Flame,
  FlaskConical,
  Gem,
  Gift,
  Heart,
  HeartPulse,
  Landmark,
  List,
  Lock,
  MapPin,
  MessageSquare,
  Pickaxe,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  Siren,
  Sparkles,
  Sprout,
  Star,
  Store,
  Swords,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Volume2,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useGame } from "../../store/game";
import { playYamPhoneRingtone } from "../../audio/sfxEngine";
import { launchChapterCarChase, launchChapterStoryFight } from "../../lib/storyActionLaunchers";
import {
  STORY_CHAPTERS,
  STORY_CHARACTERS,
  TRAGEDY_ACT_META,
  evaluateChapterState,
} from "../../store/slices/storySlice";
import type {
  StoryCharacterId,
  StoryChoice,
  StoryObjectiveEval,
  StorySystemIconKey,
} from "../../types/storyCampaign";
import { Portrait } from "./v9";

const SYSTEM_ICON_MAP: Record<
  StorySystemIconKey,
  React.ComponentType<{ className?: string }>
> = {
  empire: MapPin,
  front: Store,
  vault: Lock,
  heat: Siren,
  crew: Users,
  market: ShoppingBag,
  locker: Shield,
  buffs: Sparkles,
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

const CHOICE_TONE_META: Record<
  StoryChoice["reputationTone"],
  {
    icon: React.ComponentType<{ className?: string }>;
    textClass: string;
  }
> = {
  enforcer: { icon: Swords, textClass: "text-[#E07A7A]" },
  hustler: { icon: Coins, textClass: "text-[#E2B665]" },
  protector: { icon: Shield, textClass: "text-[#63CC92]" },
  ghost: { icon: Eye, textClass: "text-[#82B7EB]" },
};

const NOIR_CHARACTER_LOOKS: Record<
  Exclude<StoryCharacterId, "protagonist">,
  { gender: "male" | "female"; look: any }
> = {
  baba: { gender: "male", look: { gender: "male", skin: "#4a2c1a", hair: "fade", hair_color: "#6b7280", beard: "goatee", glasses: "round", outfit: { top_style: "jacket", top: "#3b2814", pattern: "kente" } } },
  kojo: { gender: "male", look: { gender: "male", skin: "#3d2214", hair: "buzz", hair_color: "#111114", beard: "full", marks: "scar", outfit: { top_style: "hoodie", top: "#1e293b", pattern: "plain" } } },
  tetteh: { gender: "male", look: { gender: "male", skin: "#5a3825", hair: "fade", hair_color: "#27272a", beard: "stubble", glasses: "shades", outfit: { top_style: "jacket", top: "#27272a", pattern: "plain" } } },
  abena: { gender: "female", look: { gender: "female", skin: "#7b4b2a", hair: "braids", hair_color: "#141418", beard: "none", outfit: { top_style: "jacket", top: "#3f2e18", pattern: "plain" } } },
  kweku: { gender: "male", look: { gender: "male", skin: "#5c3924", hair: "dreads", hair_color: "#111318", beard: "stubble", glasses: "round", outfit: { top_style: "hoodie", top: "#172554", pattern: "plain" } } },
  goldtooth: { gender: "male", look: { gender: "male", skin: "#623c26", hair: "fade", hair_color: "#0d0d10", beard: "goatee", glasses: "shades", outfit: { top_style: "open_shirt", top: "#5c1717", pattern: "plain" } } },
  esi: { gender: "female", look: { gender: "female", skin: "#472919", hair: "ponytail", hair_color: "#18181b", beard: "none", outfit: { top_style: "tee", top: "#7c2d12", pattern: "kente" } } },
  ama: { gender: "female", look: { gender: "female", skin: "#52321f", hair: "braids", hair_color: "#141418", beard: "none", glasses: "round", outfit: { top_style: "jacket", top: "#1e3a3a", pattern: "plain" } } },
  akua: { gender: "female", look: { gender: "female", skin: "#754628", hair: "braids", hair_color: "#18181b", beard: "none", glasses: "shades", outfit: { top_style: "jacket", top: "#451a03", pattern: "plain" } } },
  mensah: { gender: "male", look: { gender: "male", skin: "#3e2314", hair: "buzz", hair_color: "#111114", beard: "stubble", glasses: "shades", outfit: { top_style: "jacket", top: "#1c2536", pattern: "plain" } } },
  adjei: { gender: "male", look: { gender: "male", skin: "#5d3924", hair: "fade", hair_color: "#52525b", beard: "goatee", glasses: "round", outfit: { top_style: "jacket", top: "#18181b", pattern: "stripes" } } },
  minister: { gender: "male", look: { gender: "male", skin: "#422616", hair: "fade", hair_color: "#27272a", beard: "full", glasses: "shades", outfit: { top_style: "jacket", top: "#292524", pattern: "plain" } } },
  nana: { gender: "male", look: { gender: "male", skin: "#3f2415", hair: "bald", hair_color: "#52525b", beard: "full", outfit: { top_style: "jacket", top: "#422006", pattern: "kente" } } },
};

function CharacterAvatar({
  id,
  player,
  config,
  size = 56,
  accentHex,
}: {
  id: StoryCharacterId;
  player: any;
  config: any;
  size?: number;
  accentHex?: string;
}) {
  const charMeta = STORY_CHARACTERS[id] || STORY_CHARACTERS.protagonist;
  const ringColor = accentHex || "#D4A44C";
  if (id === "protagonist") {
    return (
      <div
        className="shrink-0 overflow-hidden rounded-2xl bg-[#141820] shadow-[0_8px_24px_rgba(0,0,0,0.55)]"
        style={{ width: size, height: size, border: `2px solid ${ringColor}66` }}
      >
        <Portrait
          boss
          player={player}
          config={config}
          size={size}
          className="!rounded-none !border-0 !shadow-none !bg-[#141820]"
          title={charMeta.name}
        />
      </div>
    );
  }
  const spec = NOIR_CHARACTER_LOOKS[id] || NOIR_CHARACTER_LOOKS.kojo;
  return (
    <div
      className="shrink-0 overflow-hidden rounded-2xl bg-[#141820] shadow-[0_8px_24px_rgba(0,0,0,0.55)]"
      style={{ width: size, height: size, border: `2px solid ${ringColor}66` }}
    >
      <Portrait
        gender={spec.gender}
        look={spec.look}
        size={size}
        className="!rounded-none !border-0 !shadow-none !bg-[#141820]"
        title={charMeta.name}
      />
    </div>
  );
}

export default function StoryModal() {
  const {
    player,
    derived,
    config,
    welcome,
    chapters,
    storyProgress,
    storyModalOpen,
    storyViewingChapterIdx,
    activeDialogueIndex,
    openStoryModal,
    closeStoryModal,
    setActiveDialogueIndex,
    advanceDialogue,
    prevDialogue,
    triggerStoryEvent,
    selectStoryChoice,
    completeCurrentStoryChapter,
    onGameStoryAction,
    restartStoryFromBeginning,
    resetStoryCampaign,
    setTab,
    openMore,
  } = useGame(
    useShallow((s) => ({
      player: s.player,
      derived: s.derived,
      config: s.config,
      welcome: s.welcome,
      chapters: s.chapters,
      storyProgress: s.storyProgress,
      storyModalOpen: s.storyModalOpen,
      storyViewingChapterIdx: s.storyViewingChapterIdx,
      activeDialogueIndex: s.activeDialogueIndex,
      openStoryModal: s.openStoryModal,
      closeStoryModal: s.closeStoryModal,
      setActiveDialogueIndex: s.setActiveDialogueIndex,
      advanceDialogue: s.advanceDialogue,
      prevDialogue: s.prevDialogue,
      triggerStoryEvent: s.triggerStoryEvent,
      selectStoryChoice: s.selectStoryChoice,
      completeCurrentStoryChapter: s.completeCurrentStoryChapter,
      onGameStoryAction: s.onGameStoryAction,
      restartStoryFromBeginning: s.restartStoryFromBeginning,
      resetStoryCampaign: s.resetStoryCampaign,
      setTab: s.setTab,
      openMore: s.openMore,
    }))
  );

  const [viewMode, setViewMode] = useState<"dossier" | "chapters">("dossier");
  const [confirmReset, setConfirmReset] = useState(false);
  const [typedChars, setTypedChars] = useState<number>(999);
  const listRef = useRef<HTMLDivElement>(null);

  const chapterList = chapters || STORY_CHAPTERS;
  const activeIdx = storyProgress?.currentChapterIndex || 0;
  const activeChapter = chapterList[activeIdx] || chapterList[0];
  const viewingIdx =
    typeof storyViewingChapterIdx === "number" ? storyViewingChapterIdx : activeIdx;
  const chapter = chapterList[viewingIdx] || chapterList[0];

  const completedSet = useMemo(
    () => new Set(storyProgress?.completedChapterIds || []),
    [storyProgress?.completedChapterIds]
  );

  const activeEval = useMemo(
    () =>
      player ? evaluateChapterState(activeChapter, player, derived, storyProgress) : null,
    [activeChapter, player, derived, storyProgress]
  );

  const lastModalSyncRef = useRef("");
  useEffect(() => {
    if (!storyModalOpen || !activeChapter || !activeEval || !onGameStoryAction) return;
    const completedIds = storyProgress?.completedStepsByChapter?.[activeChapter.id] || [];
    const currentStepObj = activeEval.objectives?.[completedIds.length];
    if (currentStepObj && currentStepObj.done && !completedIds.includes(currentStepObj.id)) {
      const syncKey = `${activeChapter.id}:${completedIds.length}:${currentStepObj.id}`;
      if (lastModalSyncRef.current !== syncKey) {
        lastModalSyncRef.current = syncKey;
        onGameStoryAction("story_sync");
      }
    }
  }, [storyModalOpen, activeChapter, activeEval, storyProgress, onGameStoryAction]);

  const evalState = useMemo(
    () =>
      !storyModalOpen
        ? activeEval
        : chapter.id === activeChapter.id
          ? activeEval
          : player
            ? evaluateChapterState(chapter, player, derived, storyProgress)
            : null,
    [storyModalOpen, chapter, activeChapter.id, activeEval, player, derived, storyProgress]
  );

  const isViewingCompleted = completedSet.has(chapter.id);
  const isViewingCurrent = viewingIdx === activeIdx;
  const campaignCompleted = completedSet.size >= chapterList.length;
  const choiceStepIdx = chapter.openingScene.length;
  const missionStepIdx = chapter.openingScene.length + 1;
  const stepIdx = Math.max(0, Math.min(missionStepIdx, activeDialogueIndex || 0));
  const isChoiceStep = stepIdx === choiceStepIdx;
  const isMissionStep = stepIdx >= missionStepIdx;
  const currentDialogue =
    stepIdx < chapter.openingScene.length ? chapter.openingScene[stepIdx] : null;

  useEffect(() => {
    if (!storyModalOpen || !currentDialogue?.text) {
      setTypedChars(999);
      return;
    }
    const text = currentDialogue.text;
    const fullLen = text.length;
    setTypedChars(0);
    let idx = 0;
    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const tick = () => {
      if (cancelled) return;
      idx = Math.min(fullLen, idx + 1);
      setTypedChars(idx);
      if (idx >= fullLen) return;
      const ch = text[idx - 1];
      const nextCh = text[idx];
      let delay = 14;
      if ((ch === "." || ch === "?" || ch === "!" || ch === "…") && nextCh === " ") {
        delay = 120;
      } else if (ch === "—" || ch === ",") {
        delay = 55;
      }
      timerId = setTimeout(tick, delay);
    };
    timerId = setTimeout(tick, 14);
    return () => {
      cancelled = true;
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [storyModalOpen, stepIdx, chapter.id, currentDialogue?.text]);

  useEffect(() => {
    if (!player || welcome || storyModalOpen || campaignCompleted) return;
    const isArrested = !!player.arrested_until && Date.now() / 1000 < player.arrested_until;
    if (isArrested) return;
    const introSeen = (storyProgress?.seenIntroChapterIds || []).includes(activeChapter.id);
    const clearedSeen = (storyProgress?.seenClearedChapterIds || []).includes(activeChapter.id);
    if (!introSeen && !completedSet.has(activeChapter.id)) {
      const timer = setTimeout(() => {
        triggerStoryEvent(activeChapter.triggerEvent);
      }, 650);
      return () => clearTimeout(timer);
    }
    const chapterCooldownReady =
      storyProgress?.chapterCooldownForId === activeChapter.id &&
      Date.now() >= Number(storyProgress?.chapterCooldownUntilMs || 0);
    if (
      activeEval?.allDone &&
      !completedSet.has(activeChapter.id) &&
      !clearedSeen &&
      chapterCooldownReady
    ) {
      const timer = setTimeout(() => {
        triggerStoryEvent("chapter_cleared");
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [
    player,
    welcome,
    storyModalOpen,
    campaignCompleted,
    activeChapter.id,
    activeChapter.triggerEvent,
    activeEval?.allDone,
    completedSet,
    storyProgress?.seenIntroChapterIds,
    storyProgress?.seenClearedChapterIds,
    storyProgress?.chapterCooldownForId,
    storyProgress?.chapterCooldownUntilMs,
    triggerStoryEvent,
  ]);

  useEffect(() => {
    if (storyModalOpen) {
      setViewMode("dossier");
      playYamPhoneRingtone();
    }
  }, [storyModalOpen, chapter.id]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [viewMode, storyModalOpen]);

  useEffect(() => {
    if (!storyModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeStoryModal();
        return;
      }
      if (viewMode !== "dossier") return;
      if (e.key === "ArrowRight") {
        if (stepIdx < missionStepIdx) advanceDialogue();
      } else if (e.key === "ArrowLeft") {
        if (stepIdx > 0) prevDialogue();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    storyModalOpen,
    viewMode,
    stepIdx,
    missionStepIdx,
    advanceDialogue,
    prevDialogue,
    closeStoryModal,
  ]);

  if (!storyModalOpen || !player || !evalState) return null;

  const selectedChoiceId = storyProgress.choicesByChapter[chapter.id] || null;
  const selectedChoice = selectedChoiceId
    ? chapter.choice.options.find((o) => o.id === selectedChoiceId) || null
    : null;
  const acts = TRAGEDY_ACT_META.map((meta) => ({
    ...meta,
    chapters: chapterList.filter((c) => c.actNumber === meta.actNumber),
  }));

  const handleDialogueClick = () => {
    if (currentDialogue && typedChars < currentDialogue.text.length) {
      setTypedChars(currentDialogue.text.length);
      return;
    }
    advanceDialogue();
  };

  const launchObjective = (obj: StoryObjectiveEval) => {
    if (!obj) return;
    if (obj.targetTab === "story_fight" || obj.objectiveType === "fight") {
      launchChapterStoryFight(chapter);
      return;
    }
    if (obj.targetTab === "car_chase" || obj.objectiveType === "car_chase_time") {
      launchChapterCarChase({
        chapter,
        targetSec: obj.targetSec || chapter.carChase?.targetSec || 30,
        label: obj.shortLabel || chapter.carChase?.label,
      });
      return;
    }
    closeStoryModal();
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
  };

  const revealedObjectives = evalState.objectives.filter(
    (o) => !o.isLockedSequential && o.isRevealed !== false
  );
  const activeObj =
    revealedObjectives.find((o) => !o.done) ||
    (!evalState.allDone ? evalState.objectives.find((o) => !o.done) : null) ||
    null;
  const totalCount = evalState.objectives.length || 5;

  const getObjectiveActionIcon = (obj: StoryObjectiveEval) => {
    if (obj.targetTab === "story_fight" || obj.objectiveType === "fight") return Swords;
    if (obj.targetTab === "car_chase" || obj.objectiveType === "car_chase_time") return Car;
    return ChevronRight;
  };

  const storyNode = (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) closeStoryModal();
      }}
      className="fixed inset-0 z-[135] flex flex-col justify-end bg-[#05070C]/80 backdrop-blur-[3px] text-[#F6F4EF] select-none overflow-hidden"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 12px)" }}
      data-testid="story-modal"
    >
      <div className="mx-auto w-full max-w-[460px] px-3 shrink-0">
        <div className="rounded-2xl border border-white/[0.14] bg-[#0B0F17] shadow-[0_20px_60px_rgba(0,0,0,0.9)] overflow-hidden">
          <header className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-3 py-2">
            <div className="min-w-0 flex items-center gap-2">
              <span className="shrink-0 rounded-md border border-[#E2B665]/40 bg-[#E2B665]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#E2B665] tabular-nums">
                {chapter.number === 34 ? "FIN" : `T${chapter.number}`}
              </span>
              <h2 className="text-[13.5px] font-semibold text-[#F7F4ED] truncate">
                {chapter.title}
              </h2>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => playYamPhoneRingtone()}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-[#E2B665] transition-colors"
                title="Ring Tone"
                aria-label="Play Ring Tone"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={closeStoryModal}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#C2CBD9] hover:bg-white/[0.08] hover:text-white transition-colors"
                aria-label="Close"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <nav className="grid grid-cols-3 border-b border-white/[0.08] text-[12px]">
            <button
              type="button"
              onClick={() => {
                setViewMode("dossier");
                if (isMissionStep) setActiveDialogueIndex(0);
              }}
              data-testid="story-mode-scene"
              title="Story"
              aria-label="Story"
              className={`flex min-h-[38px] items-center justify-center gap-1.5 border-b-2 transition-colors ${
                viewMode === "dossier" && !isMissionStep
                  ? "border-[#E2B665] text-[#E2B665]"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span className="font-mono text-[10.5px] tabular-nums">
                {Math.min(stepIdx + 1, chapter.openingScene.length + 1)}/{chapter.openingScene.length + 1}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("dossier");
                setActiveDialogueIndex(missionStepIdx);
              }}
              data-testid="story-mode-mission"
              title="Objectives"
              aria-label="Objectives"
              className={`flex min-h-[38px] items-center justify-center gap-1.5 border-b-2 transition-colors ${
                viewMode === "dossier" && isMissionStep
                  ? "border-[#E2B665] text-[#E2B665]"
                  : evalState.allDone && !isViewingCompleted
                    ? "border-transparent text-emerald-400"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Target className="h-3.5 w-3.5" />
              <span className="font-mono text-[10.5px] tabular-nums">
                {evalState.completedCount}/{totalCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === "chapters" ? "dossier" : "chapters"))}
              data-testid="story-mode-issues"
              title="Chapters"
              aria-label="Chapters"
              className={`flex min-h-[38px] items-center justify-center gap-1.5 border-b-2 transition-colors ${
                viewMode === "chapters"
                  ? "border-[#E2B665] text-[#E2B665]"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span className="font-mono text-[10.5px] tabular-nums">
                {completedSet.size}/{chapterList.length}
              </span>
            </button>
          </nav>

          {viewMode === "dossier" && !isMissionStep && (
            <div className="h-[2px] w-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full bg-[#E2B665] transition-all duration-300 ease-out"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(8, Math.round(((stepIdx + 1) / (chapter.openingScene.length + 1)) * 100))
                  )}%`,
                }}
              />
            </div>
          )}

          {viewMode === "chapters" ? (
            <section className="flex flex-col max-h-[52dvh]">
              <div ref={listRef} className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
                {acts.map((act) => {
                  const doneInAct = act.chapters.filter((c) => completedSet.has(c.id)).length;
                  return (
                    <div key={act.actNumber} className="py-1">
                      <div className="flex items-center justify-between px-3.5 py-1.5 text-[11px] font-semibold text-[#E2B665]">
                        <span className="truncate">{act.actTitle}</span>
                        <span className="font-mono text-[10px] tabular-nums text-zinc-400 shrink-0">
                          {doneInAct}/{act.chapters.length}
                        </span>
                      </div>
                      <div>
                        {act.chapters.map((ch) => {
                          const idx = ch.number - 1;
                          const done = completedSet.has(ch.id);
                          const unlocked = idx <= activeIdx || done;
                          const current = idx === activeIdx && !campaignCompleted;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => {
                                if (!unlocked) return;
                                openStoryModal(idx, 0, "manual");
                                setViewMode("dossier");
                              }}
                              className={`flex min-h-[40px] w-full items-center justify-between gap-2 px-3.5 py-1.5 text-left transition-colors ${
                                unlocked ? "hover:bg-white/[0.06] cursor-pointer" : "opacity-35 cursor-not-allowed"
                              }`}
                            >
                              <div className="min-w-0 flex items-center gap-2">
                                <span className="font-mono text-[10.5px] text-zinc-500 tabular-nums w-6 shrink-0">
                                  {ch.number === 34 ? "FIN" : String(ch.number).padStart(2, "0")}
                                </span>
                                <span className="text-[12.5px] font-medium text-[#F3EFE6] truncate">
                                  {ch.title}
                                </span>
                              </div>
                              <span className="shrink-0">
                                {done ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                ) : current ? (
                                  <Play className="h-3.5 w-3.5 text-[#E2B665]" />
                                ) : (
                                  <Lock className="h-3 w-3 text-zinc-600" />
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] px-3.5 py-2.5">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    data-testid="story-restart-btn"
                    title="Restart"
                    aria-label="Restart"
                    className="btn-press flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-zinc-400 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof restartStoryFromBeginning === "function") {
                          restartStoryFromBeginning();
                        } else if (typeof resetStoryCampaign === "function") {
                          resetStoryCampaign({ openModal: true });
                        }
                        setConfirmReset(false);
                        setViewMode("dossier");
                      }}
                      data-testid="story-restart-confirm-btn"
                      className="btn-press h-9 rounded-xl bg-[#B83232] px-3 text-[12px] font-semibold text-white"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="btn-press flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] text-zinc-300"
                      aria-label="Cancel"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setViewMode("dossier")}
                  className="btn-press flex h-9 items-center justify-center rounded-xl bg-[#E2B665] px-4 text-[#0B0E14]"
                  aria-label="Done"
                  title="Done"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            </section>
          ) : currentDialogue && !isChoiceStep && !isMissionStep ? (
            (() => {
              const speakerMeta = STORY_CHARACTERS[currentDialogue.speaker] || STORY_CHARACTERS.protagonist;
              const displayName = currentDialogue.speakerLabelOverride || speakerMeta.name;
              const accentHex = speakerMeta.accentHex || "#E2B665";
              const shownText = currentDialogue.text.slice(0, typedChars);
              const isTyping = typedChars < currentDialogue.text.length;
              return (
                <article
                  onClick={handleDialogueClick}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleDialogueClick();
                    }
                  }}
                  className="cursor-pointer px-3.5 py-3 space-y-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <CharacterAvatar
                      id={currentDialogue.speaker}
                      player={player}
                      config={config}
                      size={48}
                      accentHex={accentHex}
                    />
                    <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold truncate leading-tight" style={{ color: accentHex }}>
                          {displayName}
                        </div>
                        <div className="text-[10.5px] text-zinc-400 truncate mt-0.5 leading-tight">
                          {chapter.location}
                        </div>
                      </div>
                      <span className="font-mono text-[10.5px] tabular-nums text-zinc-400 shrink-0">
                        {stepIdx + 1}/{chapter.openingScene.length}
                      </span>
                    </div>
                  </div>
                  <p className="text-[14.5px] leading-[1.52] text-[#F7F4ED] min-h-[56px]">
                    {shownText}
                    {isTyping && <span className="inline-block ml-0.5 text-[#E2B665]">▍</span>}
                  </p>
                  <div
                    className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {stepIdx > 0 ? (
                      <button
                        type="button"
                        onClick={prevDialogue}
                        className="btn-press flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-[#D6DCE8] hover:text-white"
                        aria-label="Back"
                        title="Back"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveDialogueIndex(missionStepIdx)}
                        data-testid="story-skip-btn"
                        className="btn-press flex h-10 items-center gap-1 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 text-[11px] font-mono text-zinc-300 hover:text-white"
                        aria-label="Skip to Tasks"
                        title="Tasks"
                      >
                        <Target className="h-3.5 w-3.5" />
                        <span>{evalState.completedCount}/{totalCount}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleDialogueClick}
                      data-testid="story-next-btn"
                      className="btn-press flex h-10 items-center justify-center rounded-xl bg-[#E2B665] px-5 text-[#0B0E14] shadow-[0_6px_20px_rgba(226,182,101,0.28)] hover:brightness-105"
                      aria-label={stepIdx + 1 < chapter.openingScene.length ? "Next" : "Choose"}
                      title={stepIdx + 1 < chapter.openingScene.length ? "Next" : "Choose"}
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </article>
              );
            })()
          ) : isChoiceStep && !isMissionStep ? (
            <section className="px-3.5 py-3 space-y-2.5">
              <h3 className="text-[14px] font-semibold leading-snug text-[#F7F4ED]">
                {chapter.choice.prompt}
              </h3>
              <div className="space-y-1.5">
                {chapter.choice.options.map((opt) => {
                  const decisionLocked = Boolean(selectedChoiceId);
                  const picked = selectedChoiceId === opt.id;
                  const toneMeta = CHOICE_TONE_META[opt.reputationTone] || CHOICE_TONE_META.protector;
                  const ToneIcon = toneMeta.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={decisionLocked}
                      onClick={() => {
                        if (!decisionLocked) selectStoryChoice(chapter.id, opt.id);
                      }}
                      data-testid={`story-choice-${opt.id}`}
                      className={`w-full min-h-[44px] rounded-xl border px-3 py-2 text-left transition-colors flex items-center justify-between gap-2.5 ${
                        picked
                          ? "border-[#E2B665] bg-[#E2B665]/15 cursor-default"
                          : decisionLocked
                            ? "border-white/[0.06] bg-white/[0.02] opacity-40 cursor-not-allowed"
                            : "btn-press border-white/[0.11] bg-white/[0.04] hover:border-white/[0.28] hover:bg-white/[0.08]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ToneIcon className={`h-4 w-4 shrink-0 ${toneMeta.textClass}`} />
                        <span className="text-[13px] font-medium text-[#F7F4ED] leading-snug">
                          {opt.label}
                        </span>
                      </div>
                      {picked && <Check className="h-4 w-4 shrink-0 text-[#E2B665]" />}
                    </button>
                  );
                })}
              </div>
              {selectedChoice && (() => {
                const replySpeakerId = selectedChoice.speakerAfter || "kojo";
                const replySpeaker = STORY_CHARACTERS[replySpeakerId] || STORY_CHARACTERS.kojo;
                return (
                  <div className="flex items-start gap-2 border-t border-white/[0.08] pt-2">
                    <CharacterAvatar
                      id={replySpeakerId}
                      player={player}
                      config={config}
                      size={32}
                      accentHex={replySpeaker.accentHex}
                    />
                    <p className="min-w-0 flex-1 text-[12.5px] leading-snug text-[#D7DDE8]">
                      {selectedChoice.reply}
                    </p>
                  </div>
                );
              })()}
              <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5">
                <button
                  type="button"
                  onClick={prevDialogue}
                  className="btn-press flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-[#D6DCE8] hover:text-white"
                  aria-label="Back"
                  title="Back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDialogueIndex(missionStepIdx)}
                  data-testid="story-next-btn"
                  className="btn-press flex h-10 items-center gap-1.5 rounded-xl bg-[#E2B665] px-4 text-[12px] font-semibold text-[#0B0E14] shadow-[0_6px_20px_rgba(226,182,101,0.28)] hover:brightness-105"
                  aria-label="Tasks"
                >
                  <Target className="h-4 w-4" />
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </section>
          ) : (
            <section className="px-3.5 py-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-1 flex-1">
                  {evalState.objectives.map((stepObj) => {
                    const isDone = Boolean(stepObj.done && !stepObj.isLockedSequential);
                    const isCurrent = activeObj?.id === stepObj.id;
                    return (
                      <span
                        key={stepObj.id}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          isDone ? "bg-emerald-400" : isCurrent ? "bg-[#E2B665]" : "bg-white/[0.12]"
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="font-mono text-[10.5px] font-semibold tabular-nums text-[#E2B665] shrink-0">
                  {evalState.completedCount}/{totalCount}
                </span>
              </div>

              {!evalState.allDone ? (
                <div className="space-y-1.5 max-h-[42dvh] overflow-y-auto pr-0.5">
                  {evalState.objectives.map((obj, idx) => {
                    const isDone = Boolean(obj.done && !obj.isLockedSequential);
                    const isCurrent = activeObj?.id === obj.id;
                    const isLocked = Boolean(obj.isLockedSequential && !isCurrent && !isDone);
                    const ObjIcon = (obj.iconKey && SYSTEM_ICON_MAP[obj.iconKey]) || Target;
                    const ActionIcon = getObjectiveActionIcon(obj);
                    return (
                      <div
                        key={obj.id}
                        className={`rounded-xl border px-2.5 py-2 transition-colors ${
                          isCurrent
                            ? "border-[#E2B665]/55 bg-[#E2B665]/[0.08]"
                            : isDone
                              ? "border-emerald-500/25 bg-emerald-500/[0.05]"
                              : "border-white/[0.06] bg-white/[0.02] opacity-55"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              isDone
                                ? "bg-emerald-500/15 text-emerald-300"
                                : isCurrent
                                  ? "bg-[#E2B665]/20 text-[#E2B665]"
                                  : "bg-white/[0.05] text-zinc-500"
                            }`}
                          >
                            {isDone ? (
                              <Check className="h-4 w-4" />
                            ) : isLocked ? (
                              <Lock className="h-3.5 w-3.5" />
                            ) : (
                              <ObjIcon className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[12.5px] font-medium truncate ${
                                  isDone
                                    ? "text-emerald-200 line-through decoration-emerald-400/50"
                                    : isCurrent
                                      ? "text-[#F7F4ED]"
                                      : "text-zinc-400"
                                }`}
                              >
                                {idx + 1}. {obj.shortLabel || obj.label}
                              </span>
                              <span className="font-mono text-[10px] tabular-nums shrink-0 text-zinc-400">
                                {isDone ? "OK" : isLocked ? obj.targetText : `${obj.currentText}/${obj.targetText}`}
                              </span>
                            </div>
                            {isCurrent && (
                              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.1]">
                                <div
                                  className="h-full rounded-full bg-[#E2B665] transition-all duration-300"
                                  style={{ width: `${obj.progressPct}%` }}
                                />
                              </div>
                            )}
                          </div>
                          {!isDone && !isLocked && (obj.targetTab || obj.targetMoreTab) && (
                            <button
                              type="button"
                              onClick={() => launchObjective(obj)}
                              className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E2B665] text-[#0B0E14] hover:brightness-110"
                              title={obj.actionLabel || "Go"}
                              aria-label={obj.actionLabel || "Go"}
                            >
                              <ActionIcon className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {Array.isArray(chapter.closingScene) && chapter.closingScene.length > 0 && (
                    <div className="space-y-2">
                      {chapter.closingScene.map((closingLine, cIdx) => {
                        const sp = STORY_CHARACTERS[closingLine.speaker] || STORY_CHARACTERS.kojo;
                        return (
                          <div key={`${chapter.id}-close-${cIdx}`} className="flex items-start gap-2.5">
                            <CharacterAvatar
                              id={closingLine.speaker}
                              player={player}
                              config={config}
                              size={38}
                              accentHex={sp.accentHex}
                            />
                            <div className="min-w-0 flex-1">
                              <div
                                className="text-[12px] font-semibold truncate leading-tight"
                                style={{ color: sp.accentHex || "#E2B665" }}
                              >
                                {sp.name}
                              </div>
                              <p className="mt-0.5 text-[13px] leading-snug text-[#F7F4ED]">
                                {closingLine.text}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5">
                <button
                  type="button"
                  onClick={prevDialogue}
                  className="btn-press flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-[#D6DCE8] hover:text-white"
                  aria-label="Back"
                  title="Back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>

                {isViewingCurrent && !isViewingCompleted && evalState.allDone ? (
                  <button
                    type="button"
                    onClick={completeCurrentStoryChapter}
                    data-testid="story-complete-chapter-btn"
                    className="btn-press flex h-10 items-center gap-1.5 rounded-xl bg-[#54C484] px-4 text-[12.5px] font-semibold text-[#07150D] shadow-[0_6px_20px_rgba(84,196,132,0.28)] hover:brightness-105"
                  >
                    <Trophy className="h-4 w-4" />
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : evalState.allDone ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeIdx !== viewingIdx) {
                        openStoryModal(activeIdx, 0, "manual");
                      } else {
                        closeStoryModal();
                      }
                    }}
                    className="btn-press flex h-10 items-center justify-center rounded-xl bg-[#E2B665] px-4 text-[#0B0E14]"
                    aria-label={activeIdx !== viewingIdx ? "Current" : "Close"}
                    title={activeIdx !== viewingIdx ? "Current" : "Close"}
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : activeObj && (activeObj.targetTab || activeObj.targetMoreTab) ? (
                  <button
                    type="button"
                    onClick={() => launchObjective(activeObj)}
                    className="btn-press flex h-10 items-center gap-1 rounded-xl bg-[#E2B665] px-4 text-[12px] font-semibold text-[#0B0E14] hover:brightness-105"
                    aria-label={activeObj.actionLabel || "Go"}
                  >
                    {(() => {
                      const GoIcon = getObjectiveActionIcon(activeObj);
                      return <GoIcon className="h-4 w-4" />;
                    })()}
                  </button>
                ) : null}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(storyNode, document.body) : storyNode;
}
