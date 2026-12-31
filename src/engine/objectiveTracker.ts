import type { StoryObjectiveEval } from "../types/storyCampaign";
export type SingleTaskType =
  | "tap_vehicle"
  | "system_action"
  | "fresh_money"
  | "pre_heist_milestone"
  | "heist_only"
  | "heat_below_50"
  | "fight"
  | "smuggle_stash"
  | "convert_agent"
  | "op_agent_win"
  | "car_chase_time"
  | "recruit_crew"
  | "raid_rival"
  | "good_grudge"
  | "good_heat"
  | "grow_plant"
  | "mine_product"
  | "create_substance"
  | "clean_amount"
  | "build_tier"
  | "luxury_item"
  | "assign_crew_facility"
  | "impress_confidant"
  | "buy_big_man"
  | "survive_raid";
export function stripStepPrefix(s?: string): string {return String(s || "").replace(/^Step\s+\d+(?:\/\d+)?\s*:\s*/i, "").trim();}
export interface SequentialObjectiveTrackerResult {
  objectives: StoryObjectiveEval[];
  activeStepIndex: number;
  activeObjective: StoryObjectiveEval | null;
  completedCount: number;
  allDone: boolean;
}
export function enforceSequentialObjectives(
  orderedFive: StoryObjectiveEval[],
  completedStepIds: string[] = []
): SequentialObjectiveTrackerResult {
  let activeStepIndex = 0;
  while (
    activeStepIndex < orderedFive.length && completedStepIds.includes(orderedFive[activeStepIndex].id)
  ) {activeStepIndex++;}
  const objectives: StoryObjectiveEval[] = orderedFive.map((obj, idx) => {
    const stepNumber = idx + 1;
    if (idx < activeStepIndex) {
      return {...obj, done: true, progressPct: 100, stepNumber, isRevealed: true, isLockedSequential: false, shortLabel: stripStepPrefix(obj.shortLabel || obj.label), label: stripStepPrefix(obj.label),};
    }
    if (idx === activeStepIndex) {
      return {
        ...obj,
        done: Boolean(obj.done),
        progressPct: obj.done ? 100 : obj.progressPct,
        stepNumber,
        isRevealed: true,
        isLockedSequential: false,
        shortLabel: stripStepPrefix(obj.shortLabel || obj.label),
        label: stripStepPrefix(obj.label),
      };
    }
    return {
      ...obj,
      done: false,
      progressPct: 0,
      currentText: "Locked",
      stepNumber,
      isRevealed: false,
      isLockedSequential: true,
      shortLabel: stripStepPrefix(obj.shortLabel || obj.label),
      label: stripStepPrefix(obj.label),
    };
  });
  const activeObjective = activeStepIndex < objectives.length ? objectives[activeStepIndex] : null;
  const completedCount = objectives.filter((o) => o.isRevealed && o.done).length;
  const allDone = objectives.length > 0 && completedCount >= objectives.length;
  return {objectives, activeStepIndex, activeObjective, completedCount, allDone,};
}
