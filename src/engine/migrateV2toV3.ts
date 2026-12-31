import {
  createDefaultCompounds,
  type CompoundHubId,
  type CompoundHubState,
} from "./adjacencyGrid";
import {
  createDefaultSkillTree,
  ensureSkillTreeState,
  isLegacyPrepopulatedSkillTree,
  type BossSkillTreeState,
} from "./specialistSkillTree";
import { createInitialChurchMinistry, type ChurchMinistryState } from "./ventures/churchMinistry";
import { createInitialStreamingBusiness, type StreamingBusinessState } from "./ventures/streamingBusiness";
import { createInitialCyberFraud, type CyberFraudState } from "./ventures/cyberFraud";
import { createInitialAdultStudio, type AdultStudioState } from "./ventures/adultStudio";

import type { RivalRacket } from "./rivalThreats";
import type { DifficultyMode, FallenCrewEntry } from "./hardcoreStakes";

export const SCHEMA_VERSION_V3 = 3;

export interface V3VenturesBundle {
  church: ChurchMinistryState;
  streaming: StreamingBusinessState;
  cyber: CyberFraudState;
  adult: AdultStudioState;
}

export interface V3RoguelikeStats {
  runsCompleted: number;
  dailyBestScore: number;
  lastDailyUtcDate: string | null;
  totalExtractedCash: number;
}

export interface V3PlayerExtension {
  schemaVersion: number;
  difficulty: DifficultyMode;
  rivalRackets: RivalRacket[];
  truceFreezeUntil: number | null;
  fallenCrewWall: FallenCrewEntry[];
  vengeanceUntil: number | null;
  informantHeatFloor: number;
  v3_migrated_at?: number;
  v3_veteran_unlocked?: boolean;
  v3_ventures: V3VenturesBundle;
  v3_compounds: Record<CompoundHubId, CompoundHubState>;
  v3_skill_tree: BossSkillTreeState;
  v3_skill_tree_customized?: boolean;
  v3_roguelike: V3RoguelikeStats;
  v3_lockdown_escapes_won: number;
  v3_last_escape_arrest_until: number;
  v3_tabloid_headlines: Array<{ id: string; headline: string; subhead: string; chapter: number; at: number }>;
}

/**
 * Lossless v2.0 -> v3.0 save migration adapter.
 * Preserves all existing v2.0 fields (clean, dirty, vault, crew, gear, heists,
 * prestige, rank, plots, fronts, worldSim, story) verbatim while defaulting
 * difficulty to 'standard' and safely initializing v3.0 ventures, compounds,
 * Rival Rackets, and Hardcore Memorial fields.
 */
export function migrateV2toV3<T extends Record<string, any>>(rawSave: T | null | undefined): (T & V3PlayerExtension) | null {
  if (!rawSave || typeof rawSave !== "object") return null;

  const existingVersion = Number(rawSave.schemaVersion || 0);
  const save: any = { ...rawSave };

  const isVeteranV2 =
    Boolean(save.v3_veteran_unlocked) ||
    Number(save.level || 1) >= 3 ||
    Number(save.prestige?.count || 0) > 0 ||
    (Array.isArray(save.crew) && save.crew.length >= 2) ||
    Object.values(save.fronts || {}).some((v) => Number(v) > 0) ||
    Number(save.story?.chapter || save.story_chapter || 1) >= 3;

  if (!save.v3_compounds || typeof save.v3_compounds !== "object") {
    const defaults = createDefaultCompounds();
    const frontsCount = Object.values(save.fronts || {}).filter((v) => Number(v) > 0).length;
    if (frontsCount >= 2) {
      defaults.clean_hub.plots[2] = "front_shop";
    }
    if (Number(save.mining?.level || 0) > 0) {
      defaults.dirty_hub.plots[5] = "gold_mine";
    }
    if (Number(save.methlab?.level || 0) > 0) {
      defaults.dirty_hub.plots[3] = "methlab";
    }
    save.v3_compounds = defaults;
  }

  if (!save.v3_skill_tree_customized && isLegacyPrepopulatedSkillTree(save.v3_skill_tree)) {
    save.v3_skill_tree = createDefaultSkillTree();
  } else {
    save.v3_skill_tree = ensureSkillTreeState(save.v3_skill_tree);
  }

  const prevVentures = save.v3_ventures && typeof save.v3_ventures === "object" ? save.v3_ventures : {};
  save.v3_ventures = {
    church: prevVentures.church || createInitialChurchMinistry(),
    streaming: prevVentures.streaming || createInitialStreamingBusiness(),
    cyber: prevVentures.cyber || createInitialCyberFraud(),
    adult: prevVentures.adult || createInitialAdultStudio(),
  };

  if (!save.v3_roguelike || typeof save.v3_roguelike !== "object") {
    save.v3_roguelike = {
      runsCompleted: 0,
      dailyBestScore: 0,
      lastDailyUtcDate: null,
      totalExtractedCash: 0,
    };
  }

  save.difficulty = save.difficulty === "hardcore" ? "hardcore" : "standard";
  save.rivalRackets = Array.isArray(save.rivalRackets) ? save.rivalRackets : [];
  save.truceFreezeUntil = typeof save.truceFreezeUntil === "number" ? save.truceFreezeUntil : null;
  save.fallenCrewWall = Array.isArray(save.fallenCrewWall) ? save.fallenCrewWall : [];
  save.vengeanceUntil = typeof save.vengeanceUntil === "number" ? save.vengeanceUntil : null;
  save.informantHeatFloor = Math.max(0, Number(save.informantHeatFloor || 0));

  save.v3_lockdown_escapes_won = Number(save.v3_lockdown_escapes_won || 0);
  save.v3_last_escape_arrest_until = Number(save.v3_last_escape_arrest_until || 0);
  save.v3_tabloid_headlines = Array.isArray(save.v3_tabloid_headlines) ? save.v3_tabloid_headlines : [];
  save.v3_veteran_unlocked = isVeteranV2;

  if (existingVersion < SCHEMA_VERSION_V3) {
    save.schemaVersion = SCHEMA_VERSION_V3;
    save.v3_migrated_at = Date.now();
  }

  return save as T & V3PlayerExtension;
}

