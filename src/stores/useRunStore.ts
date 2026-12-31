import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { RoguelikeHeistRun } from "../engine/roguelikeHeist";

export interface FeedbackPopup {
  id: string;
  text: string;
  tone: "emerald" | "red" | "gold" | "cyan";
  createdAt: number;
}

export interface LockdownEscapeSession {
  active: boolean;
  reason: "arrest" | "heat_85" | "heist_bust";
  arrestUntil: number;
  initialHeat: number;
  startedAt: number;
}

interface RunStoreState {
  activeHeistRun: RoguelikeHeistRun | null;
  heistModalOpen: boolean;
  lockdownEscape: LockdownEscapeSession | null;
  escapeAttemptedForKey: string | null;
  feedbackPopups: FeedbackPopup[];
  shakeNonce: number;

  setActiveHeistRun: (run: RoguelikeHeistRun | null) => void;
  startRoguelikeRun: (opts?: { player?: any; isDaily?: boolean }) => void;
  startPrisonBreakoutRun: (opts: { player?: any; crewId: string; crewName: string }) => void;
  openHeistModal: (run?: RoguelikeHeistRun | null) => void;
  closeHeistModal: () => void;

  startLockdownEscape: (reason: LockdownEscapeSession["reason"], arrestUntil: number, initialHeat: number) => void;
  closeLockdownEscape: () => void;
  markEscapeAttempted: (key: string) => void;

  pushFeedback: (text: string, tone?: FeedbackPopup["tone"]) => void;
  dismissFeedback: (id: string) => void;
  triggerScreenShake: () => void;
}

export const useRunStore = create<RunStoreState>()(
  persist(
    (set) => ({
      activeHeistRun: null,
      heistModalOpen: false,
      lockdownEscape: null,
      escapeAttemptedForKey: null,
      feedbackPopups: [],
      shakeNonce: 0,

      setActiveHeistRun: (run) => set({ activeHeistRun: run }),
      startRoguelikeRun: (opts) => {
        import("../engine/roguelikeHeist")
          .then((m) =>
            set({
              activeHeistRun: m.createRoguelikeHeistRun(opts || {}),
              heistModalOpen: true,
            })
          )
          .catch(() => {});
      },
      startPrisonBreakoutRun: ({ player, crewId, crewName }) => {
        import("../engine/roguelikeHeist")
          .then((m) =>
            set({
              activeHeistRun: m.createRoguelikeHeistRun({
                player,
                mode: "prison_break",
                targetPrisonerCrewId: crewId,
                targetPrisonerName: crewName,
              }),
              heistModalOpen: true,
            })
          )
          .catch(() => {});
      },
      openHeistModal: (run) =>
        set((s) => ({
          activeHeistRun: run !== undefined ? run : s.activeHeistRun,
          heistModalOpen: true,
        })),
      closeHeistModal: () => set({ heistModalOpen: false }),

      startLockdownEscape: (reason, arrestUntil, initialHeat) =>
        set({
          lockdownEscape: {
            active: true,
            reason,
            arrestUntil,
            initialHeat,
            startedAt: Date.now(),
          },
        }),
      closeLockdownEscape: () => set({ lockdownEscape: null }),
      markEscapeAttempted: (key) => set({ escapeAttemptedForKey: key }),

      pushFeedback: (text, tone = "emerald") => {
        const id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        set((s) => ({
          feedbackPopups: [...s.feedbackPopups.slice(-5), { id, text, tone, createdAt: Date.now() }],
        }));
      },
      dismissFeedback: (id) =>
        set((s) => ({
          feedbackPopups: s.feedbackPopups.filter((p) => p.id !== id),
        })),
      triggerScreenShake: () => set((s) => ({ shakeNonce: s.shakeNonce + 1 })),
    }),
    {
      name: "gangster-empire-run-v3",
      partialize: (state) => ({
        activeHeistRun: state.activeHeistRun,
        escapeAttemptedForKey: state.escapeAttemptedForKey,
      }),
    }
  )
);
