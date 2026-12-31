import { useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, ChevronRight, Compass, Lock, Sparkles } from "lucide-react";
import { INSIDE_INFO_QUESTS, type InsideInfoQuestDef, type InsideQuestStateMap } from "./WantedAndWardenHUD";

type DialogueNodeId =
  | "root" | "convoy_branch" | "syndicate_branch" | "blindspot_branch" | "quests_branch";

export function WardenDialogueModal({
  open,
  isInsidePrisonZone,
  questMap,
  shiftBlindspotActive,
  onClose,
  onUnlockQuest,
  onClaimQuest,
  onActivateBlindspot,
  onFocusQuestTarget,
  onFocusPrisonYard,
}: {
  open: boolean;
  isInsidePrisonZone: boolean;
  questMap: InsideQuestStateMap;
  shiftBlindspotActive: boolean;
  onClose: () => void;
  onUnlockQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
  onActivateBlindspot: () => void;
  onFocusQuestTarget: (targetKind: InsideInfoQuestDef["targetKind"]) => void;
  onFocusPrisonYard: () => void;
}) {
  const [node, setNode] = useState<DialogueNodeId>("root");
  if (!open || typeof document === "undefined") return null;
  const unlockedCount = INSIDE_INFO_QUESTS.filter((q) => questMap[q.id] !== "locked").length;
  const completedCount = INSIDE_INFO_QUESTS.filter((q) => questMap[q.id] === "completed").length;
  const unlockPair = (ids: string[]) => {
    for (const id of ids) onUnlockQuest(id);
  };
  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 backdrop-blur-[2px] px-3 sm:px-4 touch-pan-y overscroll-contain"
      style={{
        paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))",
        paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",
      }}
      data-testid="warden-dialogue-modal"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chief Warden Kojo Mensah"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-md flex-col overflow-hidden rounded-[8px] border-2 border-[#16181D] comic-grid-bg shadow-[4px_4px_0_#16181D] max-h-[82dvh]"
      >
        <div className="comic-dark flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#16181D] bg-[#1A1E26] px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#2A303C] bg-[#242A35] text-[#EA8C22] font-display text-sm">WM</div>
            <div className="min-w-0">
              <div className="font-display text-base uppercase tracking-wide text-[#EA8C22] truncate leading-tight">Chief Warden Kojo Mensah</div>
              <div className="text-[10.5px] font-mono text-[#94A3B8] truncate">Nsawam Prison · {unlockedCount}/4 Unlocked · {completedCount}/4 Done</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-press shrink-0 rounded-[4px] border border-[#2A303C] bg-[#242A35] px-2.5 py-1.5 text-xs font-bold text-[#F4EFE1] hover:border-[#EA8C22] hover:text-[#EA8C22]"
            data-testid="close-warden-dialogue-btn"
          >
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-3.5 space-y-3">
          {!isInsidePrisonZone ? (
            <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-3.5 shadow-[2px_2px_0_#16181D] space-y-2.5">
              <div className="flex items-center gap-2 font-display text-sm uppercase tracking-wide text-zinc-100">
                <Lock className="h-4 w-4 shrink-0 text-[#D97712] dark:text-[#EA8C22]" />
                <span>Must Be Inside Nsawam Prison Zone</span>
              </div>
              <button
                type="button"
                onClick={onFocusPrisonYard}
                className="btn-press min-h-[42px] w-full rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] py-2 font-display text-xs uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#16181D] hover:bg-[#F59E0B]"
              >
                Move Camera Inside Nsawam Prison Yard
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setNode("root")}
                  className={`btn-press rounded-[4px] border-2 border-[#16181D] px-2.5 py-1.5 font-display text-xs uppercase tracking-wider shadow-[2px_2px_0_#16181D] ${
                    node !== "quests_branch" ? "comic-dark bg-[#1A1E26] text-[#EA8C22]" : "bg-surface text-zinc-300 hover:border-[#D97712]"
                  }`}
                >
                  Conversation
                </button>
                <button
                  type="button"
                  onClick={() => setNode("quests_branch")}
                  className={`btn-press rounded-[4px] border-2 border-[#16181D] px-2.5 py-1.5 font-display text-xs uppercase tracking-wider shadow-[2px_2px_0_#16181D] ${
                    node === "quests_branch" ? "comic-dark bg-[#1A1E26] text-[#EA8C22]" : "bg-surface text-zinc-300 hover:border-[#D97712]"
                  }`}
                  data-testid="warden-quests-tab-btn"
                >
                  Inside Quests ({unlockedCount}/4)
                </button>
              </div>
              {node === "root" && (
                <div className="space-y-3">
                  <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] text-xs leading-relaxed text-zinc-200">
                    <span className="font-bold text-[#9A4B06] dark:text-[#EA8C22]">Warden Mensah:</span>{" "}
                    "Keep your voice low near the south sally-port. Everything that moves through Spintex factories, Osu shops, and the port stacks passes across my desk first. What inside information are you buying today?"
                  </div>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {unlockPair(["spintex_ghost_shift", "armored_convoy_intel"]); setNode("convoy_branch");}}
                      data-testid="warden-choice-convoy"
                      className="group btn-press flex w-full items-center justify-between gap-2 rounded-[6px] border-2 border-[#16181D] bg-surface px-3 py-2.5 text-left text-xs font-semibold text-zinc-100 shadow-[2px_2px_0_#16181D] hover:border-[#D97712] dark:hover:border-[#EA8C22]"
                    >
                      <span>1. "Give me the Factory Shift &amp; Armored Convoy schedules."</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-[#D97712]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {unlockPair(["osu_ledger_drop", "harbour_container_tip"]); setNode("syndicate_branch");}}
                      data-testid="warden-choice-syndicate"
                      className="group btn-press flex w-full items-center justify-between gap-2 rounded-[6px] border-2 border-[#16181D] bg-surface px-3 py-2.5 text-left text-xs font-semibold text-zinc-100 shadow-[2px_2px_0_#16181D] hover:border-[#D97712] dark:hover:border-[#EA8C22]"
                    >
                      <span>2. "Leak the Shop Syndicate Ledgers &amp; Container Manifests."</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-[#D97712]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {onActivateBlindspot(); setNode("blindspot_branch");}}
                      data-testid="warden-choice-blindspot"
                      className="group btn-press flex w-full items-center justify-between gap-2 rounded-[6px] border-2 border-[#16181D] bg-surface px-3 py-2.5 text-left text-xs font-semibold text-zinc-100 shadow-[2px_2px_0_#16181D] hover:border-[#D97712] dark:hover:border-[#EA8C22]"
                    >
                      <span>3. "Call off your private security patrols for 30 seconds."</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-[#D97712]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setNode("quests_branch")}
                      className="group btn-press flex w-full items-center justify-between gap-2 rounded-[6px] border-2 border-[#16181D] bg-surface px-3 py-2.5 text-left text-xs font-semibold text-zinc-300 shadow-[2px_2px_0_#16181D] hover:border-[#D97712] dark:hover:border-[#EA8C22]"
                    >
                      <span>4. "Let me review my active Inside Information contracts."</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-[#D97712]" />
                    </button>
                  </div>
                </div>
              )}
              {node === "convoy_branch" && (
                <div className="space-y-3">
                  <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] text-xs leading-relaxed text-zinc-200 space-y-2">
                    <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-[#9A4B06] dark:text-[#EA8C22]">Unlocked: Ghost Shift &amp; Armored Convoy Intel</div>
                    <p>
                      <span className="font-bold text-zinc-100">Warden Mensah:</span>{" "}
                      "Two factory plants run light watch between whistles—watch their vision cones before you tap the compound. If the patrol clocks you and Wanted hits 2★, transmit my squelch code to pocket the diversion cut."
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNode("quests_branch")}
                      className="btn-press flex-1 rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] py-2 font-display text-xs uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#16181D] hover:bg-[#F59E0B]"
                    >
                      View Unlocked Quests
                    </button>
                    <button
                      type="button"
                      onClick={() => setNode("root")}
                      className="btn-press rounded-[4px] border-2 border-[#16181D] bg-surface px-3 py-2 text-xs font-bold uppercase text-zinc-200 shadow-[2px_2px_0_#16181D] hover:border-[#D97712]"
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}
              {node === "syndicate_branch" && (
                <div className="space-y-3">
                  <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] text-xs leading-relaxed text-zinc-200 space-y-2">
                    <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-[#9A4B06] dark:text-[#EA8C22]">Unlocked: Osu Ledger Drop &amp; Container Tip-Off</div>
                    <p>
                      <span className="font-bold text-zinc-100">Warden Mensah:</span>{" "}
                      "Retail guards patrol the front arcades along Osu and Kaneshie—approach from the flank or move quick while their cone faces away. The dry-port container yards have zero guard detail, just don't linger in town hot."
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNode("quests_branch")}
                      className="btn-press flex-1 rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] py-2 font-display text-xs uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#16181D] hover:bg-[#F59E0B]"
                    >
                      View Unlocked Quests
                    </button>
                    <button
                      type="button"
                      onClick={() => setNode("root")}
                      className="btn-press rounded-[4px] border-2 border-[#16181D] bg-surface px-3 py-2 text-xs font-bold uppercase text-zinc-200 shadow-[2px_2px_0_#16181D] hover:border-[#D97712]"
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}
              {node === "blindspot_branch" && (
                <div className="space-y-3">
                  <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] text-xs leading-relaxed text-zinc-200 space-y-2">
                    <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-[#0F6B3D] dark:text-[#22C55E]">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Shift Blindspot Active (30 Seconds)</span>
                    </div>
                    <p>
                      <span className="font-bold text-zinc-100">Warden Mensah:</span>{" "}
                      "Done. I radioed a false roll-call across the factory and shop security channels. Their vision cones are narrowed and suspicion rises half as fast—move now."
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {onFocusQuestTarget("factory"); onClose();}}
                      className="btn-press comic-dark flex-1 rounded-[4px] border-2 border-[#16181D] bg-[#147A46] py-2 font-display text-xs uppercase tracking-wider text-[#FFFDF8] shadow-[2px_2px_0_#16181D] hover:bg-[#15803D]"
                    >
                      Jump to Factory Zone
                    </button>
                    <button
                      type="button"
                      onClick={() => setNode("root")}
                      className="btn-press rounded-[4px] border-2 border-[#16181D] bg-surface px-3 py-2 text-xs font-bold uppercase text-zinc-200 shadow-[2px_2px_0_#16181D] hover:border-[#D97712]"
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}
              {node === "quests_branch" && (
                <div className="space-y-2.5">
                  {shiftBlindspotActive && (
                    <div className="rounded-[6px] border-2 border-[#147A46] bg-[#E6F4EC] dark:bg-emerald-950/50 px-3 py-1.5 text-xs font-bold text-[#0F6B3D] dark:text-emerald-200">Guard Blindspot Active</div>
                  )}
                  {INSIDE_INFO_QUESTS.map((q) => {
                    const st = questMap[q.id] || "locked";
                    return (
                      <div key={q.id} className={`rounded-[6px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] space-y-1.5 ${st === "locked" ? "opacity-75" : ""}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#9A4B06] dark:text-[#EA8C22]">{q.codename}</span>
                          <span
                            className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
                              st === "completed" ? "text-[#0F6B3D] dark:text-[#22C55E]" : st === "ready" ? "text-[#9A4B06] dark:text-[#EA8C22]" : st === "active" ? "text-zinc-200" : "text-zinc-500"
                            }`}
                          >
                            {st === "ready" ? "Ready to Claim" : st}
                          </span>
                        </div>
                        <div className="font-display text-sm uppercase tracking-wide text-zinc-100">{q.title}</div>
                        <div className="text-[11px] font-mono font-bold text-[#0F6B3D] dark:text-[#22C55E]">Reward: {q.rewardText}</div>
                        {st === "active" && (
                          <button
                            type="button"
                            onClick={() => {onFocusQuestTarget(q.targetKind); onClose();}}
                            className="btn-press mt-1 inline-flex items-center gap-1.5 rounded-[4px] border-2 border-[#16181D] bg-[#EFE9DA] dark:bg-zinc-800 px-2.5 py-1.5 font-display text-[11px] uppercase tracking-wider text-zinc-100 shadow-[2px_2px_0_#16181D] hover:border-[#D97712]"
                          >
                            <Compass className="h-3.5 w-3.5 text-[#D97712] dark:text-[#EA8C22]" />
                            <span>Focus Target Zone</span>
                          </button>
                        )}
                        {st === "ready" && (
                          <button
                            type="button"
                            onClick={() => onClaimQuest(q.id)}
                            data-testid={`claim-inside-quest-${q.id}`}
                            className="btn-press mt-1 inline-flex items-center gap-1.5 rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#16181D] hover:bg-[#F59E0B]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Claim Inside Payout</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default WardenDialogueModal;
