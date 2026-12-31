import { useGame } from "../store/game";
import type { StoryChapterDefinition } from "../types/storyCampaign";
import { buildEnemyProfile } from "./enemyLoadout";
import { toast } from "./toastGate";

function pickPreferredStoryFighter(player: any): string | undefined {
  const crew = Array.isArray(player?.crew) ? player.crew : [];
  const available = crew.filter(
    (c: any) =>
      c &&
      !c.merc &&
      c.status !== "prison_nsawam" &&
      c.status !== "kia" &&
      !c.injury
  );
  if (available.length === 0) return undefined;
  available.sort((a: any, b: any) => {
    const ap =
      Number(a?.stats?.muscle || 0) +
      Number(a?.stats?.brains || 0) +
      Number(a?.stats?.wheels || 0) +
      Number(a?.stats?.stealth || 0);
    const bp =
      Number(b?.stats?.muscle || 0) +
      Number(b?.stats?.brains || 0) +
      Number(b?.stats?.wheels || 0) +
      Number(b?.stats?.stealth || 0);
    return bp - ap;
  });
  return String(available[0].id);
}

export function launchChapterStoryFight(chapter?: StoryChapterDefinition | null): boolean {
  const st = useGame.getState();
  const player = st.player;
  if (!player || !chapter) return false;
  const spec = chapter.fight;
  const chNum = Math.max(1, Math.min(34, Number(chapter.number || 1)));
  const enemyName = spec?.enemyName || `Turf ${chNum} Enforcer`;
  const enemyBoss = spec?.enemyRole || enemyName;
  const playerPower = Math.max(25, Math.round(Number(st.derived?.power || player.power || 40)));
  const rawBase = Number(spec?.basePower || 120 + chNum * 28);
  const scaledEnemyPow = Math.max(
    18,
    Math.min(
      Math.round(playerPower * 1.15),
      Math.max(Math.round(playerPower * 0.85), Math.round(rawBase))
    )
  );
  const rewardCash = Math.max(500, Math.round(1200 * Math.pow(1.14, chNum - 1)));
  const enemyProfile = buildEnemyProfile({
    id: `story_boss_ch_${chNum}_${spec?.rivalId || enemyName}`,
    name: enemyName,
    title: enemyBoss,
    category: "story_boss",
    power: scaledEnemyPow,
    role: enemyBoss,
    traits: [`Chapter ${chNum} Boss`, chapter.title || "Turf Conflict"],
    isElite: chNum >= 10 || chNum % 5 === 0,
  });
  st.closeStoryModal?.();
  st.openTacticalArena({
    kind: "story_fight",
    rivalId: spec?.rivalId || `story_rival_${chNum}`,
    chapterId: chapter.id,
    chapterNumber: chNum,
    title: `T${chNum} · ${enemyName}`,
    enemyName,
    enemyBoss,
    enemyPower: scaledEnemyPow,
    enemyStats: enemyProfile.stats,
    enemyGear: enemyProfile.loadout,
    enemyLook: enemyProfile.look,
    enemyGender: enemyProfile.gender,
    enemyTraits: enemyProfile.combatTraits.map((t) => `${t.name} (${t.summary})`),
    preselectedCrewId: pickPreferredStoryFighter(player),
    rewardPreview: `GH₵${rewardCash.toLocaleString()}`,
    actionType: "story_fight_reward",
    actionPayload: {
      chapterId: chapter.id,
      chapterNumber: chNum,
      enemyName,
      rewardCash,
    },
    onConfirmCallback: (res: any) => {
      if (res?.won) {
        toast.success(`Won vs ${enemyName}! +GH₵${Number(res.cashEarned || rewardCash).toLocaleString()}`);
      }
      useGame.getState().onGameStoryAction?.("story_sync");
    },
  });
  return true;
}

export function launchChapterCarChase(opts?: {
  chapter?: StoryChapterDefinition | null;
  targetSec?: number;
  label?: string;
}): boolean {
  const st = useGame.getState();
  if (!st.player) return false;
  const ch = opts?.chapter || null;
  const targetSec = Math.max(
    15,
    Math.round(Number(opts?.targetSec || ch?.carChase?.targetSec || 30))
  );
  const label =
    opts?.label ||
    ch?.carChase?.label ||
    (ch ? `T${ch.number} Getaway` : "Getaway Chase");
  let deployedCrew = st.getEligibleCrewForMiniGame?.("Driver") || null;
  if (!deployedCrew && Array.isArray(st.player?.crew)) {
    const nowSec = Date.now() / 1000;
    const readyCrew = st.player.crew
      .filter(
        (c: any) =>
          c &&
          c.status !== "prison_nsawam" &&
          c.status !== "kia" &&
          c.status !== "kidnapped" &&
          !c.injury &&
          !(c.injured_until && c.injured_until > nowSec) &&
          !String(c.assign || "").startsWith("listed")
      )
      .sort((a: any, b: any) => {
        const aIsDriver = String(a.arch || "").toLowerCase() === "driver" ? 1 : 0;
        const bIsDriver = String(b.arch || "").toLowerCase() === "driver" ? 1 : 0;
        if (bIsDriver !== aIsDriver) return bIsDriver - aIsDriver;
        return Number(b?.stats?.wheels || 0) - Number(a?.stats?.wheels || 0);
      });
    deployedCrew = readyCrew[0] || null;
  }
  st.closeStoryModal?.();
  st.openCarChaseModal({
    targetSec,
    chapterId: ch?.id,
    chapterNumber: ch?.number,
    label,
    deployedCrew,
  });
  return true;
}
