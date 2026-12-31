import type {ChapterBaselineSnapshot, StoryObjectiveEval, StorySystemIconKey, StoryTutorialStep,} from "../../types/storyCampaign";
import type { SingleTaskType } from "../../engine/objectiveTracker";
import {BIG_MAN_PERKS, FRONT_MAP, GIRLFRIEND_MAP, HUSTLE_MAP, METHLAB_MAP, MINERAL_MAP, RIVAL_MAP, RIVALS, STRAIN_MAP,} from "../../data/gameData";
import { ALL_66_HEISTS } from "../../data/heistsData";
import { LUXURY_CATALOG, LUXURY_CATEGORIES, LUXURY_MAP } from "../../data/luxury";
import { fmtShortCedi } from "./storyHelpers";
export type OperationKey =
  | "cyberfraud" | "assassins" | "xstudio" | "streaming" | "musicstudio" | "church";
export type CrewArchetypeKey = "enforcer" | "hacker" | "driver" | "infiltrator";
const OPERATION_META: Record< OperationKey, {name: string; agentTitle: string; destination: string; requiredArch: CrewArchetypeKey; requiredArchLabel: string; tab: string; iconKey: StorySystemIconKey;} > = {
  cyberfraud: {name: "Scamming (Cyber Fraud)", agentTitle: "Scamming Agent", destination: "Cyber Syndicate", requiredArch: "hacker", requiredArchLabel: "Hacker", tab: "cyberfraud", iconKey: "skills",},
  assassins: {name: "Assassin (Shadow Dojo)", agentTitle: "Shadow Assassin", destination: "Bukom Shadow Dojo", requiredArch: "infiltrator", requiredArchLabel: "Infiltrator", tab: "robbery", iconKey: "rivals",},
  xstudio: {name: "X-Studio", agentTitle: "X-Studio Talent", destination: "Velvet Midnight Films", requiredArch: "enforcer", requiredArchLabel: "Enforcer", tab: "xstudio", iconKey: "luxury",},
  streaming: {name: "Streaming", agentTitle: "Live Streamer", destination: "Obuasi Live Network", requiredArch: "hacker", requiredArchLabel: "Hacker", tab: "streaming", iconKey: "daily",},
  musicstudio: {name: "Studio (Music)", agentTitle: "Recording Artist", destination: "Obuasi Records", requiredArch: "enforcer", requiredArchLabel: "Enforcer", tab: "musicstudio", iconKey: "workshop",},
  church: {name: "Church (Ministry)", agentTitle: "Ministry Pastor", destination: "Obuasi Mega Church", requiredArch: "infiltrator", requiredArchLabel: "Infiltrator", tab: "church", iconKey: "front",},
};
const ARCH_LABEL: Record<CrewArchetypeKey, string> = {enforcer: "Enforcer", hacker: "Hacker", driver: "Driver", infiltrator: "Infiltrator",};
const HEIST_NAME_MAP: Record<string, string> = Object.fromEntries(ALL_66_HEISTS.map((h) => [h.id, h.name]));
const LUXURY_CAT_LABEL: Record<string, string> = Object.fromEntries(LUXURY_CATEGORIES.map((c) => [c.id, c.name]));
export type ChapterObjectiveSpec =
  | { kind: "fight"; count: number }
  | { kind: "smuggle_stash"; itemId: string; qty: number }
  | { kind: "heist"; heistId: string }
  | { kind: "convert_agent"; opKey: OperationKey }
  | { kind: "op_agent_win"; opKey: OperationKey; count?: number }
  | { kind: "car_chase_time"; minutes: number }
  | { kind: "recruit_crew"; arch: CrewArchetypeKey; minCount: number }
  | { kind: "raid_rival"; rivalId: string }
  | { kind: "good_grudge"; maxGrudge: number; rivalId?: string }
  | { kind: "good_heat"; maxHeat: number }
  | { kind: "grow_plant"; strainId: string }
  | { kind: "mine_product"; mineralId: string }
  | { kind: "create_substance"; productId: string }
  | { kind: "clean_amount"; amount: number }
  | { kind: "build_tier"; tier: number }
  | { kind: "luxury_item"; itemId: string; category: string; tier: number }
  | { kind: "assign_crew_facility"; minAssigned: number }
  | { kind: "impress_confidant"; confidantId: string; minScore: number }
  | { kind: "buy_big_man"; perkId: string }
  | { kind: "survive_raid"; count?: number };
export const CHAPTER_FIVE_OBJECTIVES_BLUEPRINT: Record<number, ChapterObjectiveSpec[]> = {
  1: [
    { kind: "build_tier", tier: 1 },
    { kind: "recruit_crew", arch: "enforcer", minCount: 1 },
    { kind: "assign_crew_facility", minAssigned: 1 },
    { kind: "fight", count: 1 },
    { kind: "car_chase_time", minutes: 0.5 },
  ],
  2: [
    { kind: "grow_plant", strainId: "wee" },
    { kind: "smuggle_stash", itemId: "wee", qty: 3 },
    { kind: "recruit_crew", arch: "hacker", minCount: 1 },
    { kind: "fight", count: 1 },
    { kind: "clean_amount", amount: 5000 },
  ],
  3: [
    { kind: "heist", heistId: "market_surge_intercept" },
    { kind: "clean_amount", amount: 7500 },
    { kind: "car_chase_time", minutes: 0.75 },
    { kind: "good_heat", maxHeat: 45 },
    { kind: "luxury_item", itemId: "lx_clothing_kente", category: "clothing", tier: 1 },
  ],
  4: [
    { kind: "mine_product", mineralId: "iron" },
    { kind: "raid_rival", rivalId: "lions" },
    { kind: "heist", heistId: "fuel_station" },
    { kind: "build_tier", tier: 2 },
    { kind: "fight", count: 1 },
  ],
  5: [
    { kind: "recruit_crew", arch: "infiltrator", minCount: 1 },
    { kind: "convert_agent", opKey: "church" },
    { kind: "op_agent_win", opKey: "church", count: 1 },
    { kind: "impress_confidant", confidantId: "akosua", minScore: 25 },
    { kind: "survive_raid", count: 1 },
  ],
  6: [
    { kind: "convert_agent", opKey: "musicstudio" },
    { kind: "op_agent_win", opKey: "musicstudio", count: 1 },
    { kind: "heist", heistId: "boutique_vault" },
    { kind: "car_chase_time", minutes: 0.75 },
    { kind: "luxury_item", itemId: "lx_watches_tudor", category: "watches", tier: 1 },
  ],
  7: [
    { kind: "clean_amount", amount: 25000 },
    { kind: "raid_rival", rivalId: "nima" },
    { kind: "heist", heistId: "cold_store" },
    { kind: "car_chase_time", minutes: 1 },
    { kind: "fight", count: 1 },
  ],
  8: [
    { kind: "recruit_crew", arch: "driver", minCount: 1 },
    { kind: "car_chase_time", minutes: 1 },
    { kind: "heist", heistId: "express_courier" },
    { kind: "impress_confidant", confidantId: "yaa", minScore: 25 },
    { kind: "assign_crew_facility", minAssigned: 2 },
  ],
  9: [
    { kind: "grow_plant", strainId: "kush" },
    { kind: "good_heat", maxHeat: 35 },
    { kind: "fight", count: 1 },
    { kind: "heist", heistId: "zongo_warning_score" },
    { kind: "build_tier", tier: 3 },
  ],
  10: [
    { kind: "car_chase_time", minutes: 1.25 },
    { kind: "smuggle_stash", itemId: "bauxite", qty: 4 },
    { kind: "fight", count: 1 },
    { kind: "heist", heistId: "dockside_manifest" },
    { kind: "clean_amount", amount: 50000 },
  ],
  11: [
    { kind: "convert_agent", opKey: "streaming" },
    { kind: "op_agent_win", opKey: "streaming", count: 1 },
    { kind: "heist", heistId: "gold_refinery_drop" },
    { kind: "car_chase_time", minutes: 1.25 },
    { kind: "luxury_item", itemId: "lx_cars_corolla", category: "cars", tier: 2 },
  ],
  12: [
    { kind: "clean_amount", amount: 76000 },
    { kind: "heist", heistId: "harbour_vault_crack" },
    { kind: "fight", count: 1 },
    { kind: "car_chase_time", minutes: 1.25 },
    { kind: "good_heat", maxHeat: 30 },
  ],
  13: [
    { kind: "convert_agent", opKey: "cyberfraud" },
    { kind: "op_agent_win", opKey: "cyberfraud", count: 1 },
    { kind: "build_tier", tier: 4 },
    { kind: "heist", heistId: "gold_buyer_safe" },
    { kind: "luxury_item", itemId: "lx_tech_burners", category: "tech", tier: 1 },
  ],
  14: [
    { kind: "raid_rival", rivalId: "tema" },
    { kind: "fight", count: 2 },
    { kind: "heist", heistId: "forest_crate_extract" },
    { kind: "clean_amount", amount: 110000 },
    { kind: "survive_raid", count: 1 },
  ],
  15: [
    { kind: "convert_agent", opKey: "xstudio" },
    { kind: "op_agent_win", opKey: "xstudio", count: 1 },
    { kind: "clean_amount", amount: 130000 },
    { kind: "heist", heistId: "fertilizer_monopoly" },
    { kind: "assign_crew_facility", minAssigned: 3 },
  ],
  16: [
    { kind: "car_chase_time", minutes: 1.5 },
    { kind: "fight", count: 1 },
    { kind: "raid_rival", rivalId: "spintex" },
    { kind: "heist", heistId: "car_dealership" },
    { kind: "luxury_item", itemId: "lx_bikes_mt09", category: "bikes", tier: 2 },
  ],
  17: [
    { kind: "create_substance", productId: "pseudo" },
    { kind: "smuggle_stash", itemId: "pseudo", qty: 3 },
    { kind: "build_tier", tier: 5 },
    { kind: "heist", heistId: "cocoa_board_vault" },
    { kind: "good_grudge", maxGrudge: 35 },
  ],
  18: [
    { kind: "op_agent_win", opKey: "church", count: 1 },
    { kind: "raid_rival", rivalId: "circle" },
    { kind: "heist", heistId: "phone_wholesaler" },
    { kind: "car_chase_time", minutes: 1.5 },
    { kind: "assign_crew_facility", minAssigned: 3 },
  ],
  19: [
    { kind: "create_substance", productId: "blue_crystal" },
    { kind: "smuggle_stash", itemId: "blue_crystal", qty: 3 },
    { kind: "fight", count: 2 },
    { kind: "heist", heistId: "textile_cartel" },
    { kind: "survive_raid", count: 1 },
  ],
  20: [
    { kind: "fight", count: 2 },
    { kind: "raid_rival", rivalId: "silk" },
    { kind: "good_heat", maxHeat: 25 },
    { kind: "clean_amount", amount: 305000 },
    { kind: "luxury_item", itemId: "lx_boats_skiff", category: "boats", tier: 2 },
  ],
  21: [
    { kind: "fight", count: 2 },
    { kind: "car_chase_time", minutes: 1.5 },
    { kind: "op_agent_win", opKey: "cyberfraud", count: 1 },
    { kind: "clean_amount", amount: 355000 },
    { kind: "good_grudge", maxGrudge: 30 },
  ],
  22: [
    { kind: "grow_plant", strainId: "lotus" },
    { kind: "smuggle_stash", itemId: "lotus", qty: 4 },
    { kind: "build_tier", tier: 6 },
    { kind: "assign_crew_facility", minAssigned: 4 },
    { kind: "fight", count: 1 },
  ],
  23: [
    { kind: "create_substance", productId: "p2p_meth" },
    { kind: "smuggle_stash", itemId: "p2p_meth", qty: 3 },
    { kind: "car_chase_time", minutes: 1.5 },
    { kind: "heist", heistId: "corridor_toll_raid" },
    { kind: "survive_raid", count: 1 },
  ],
  24: [
    { kind: "mine_product", mineralId: "gold_dust" },
    { kind: "fight", count: 2 },
    { kind: "heist", heistId: "gold_air_cargo" },
    { kind: "car_chase_time", minutes: 1.75 },
    { kind: "good_heat", maxHeat: 30 },
  ],
  25: [
    { kind: "raid_rival", rivalId: "ashanti" },
    { kind: "fight", count: 2 },
    { kind: "heist", heistId: "airline_caterer" },
    { kind: "luxury_item", itemId: "lx_jets_r66", category: "jets", tier: 4 },
    { kind: "good_grudge", maxGrudge: 30, rivalId: "ashanti" },
  ],
  26: [
    { kind: "clean_amount", amount: 710000 },
    { kind: "build_tier", tier: 7 },
    { kind: "heist", heistId: "presidential_hotel" },
    { kind: "good_heat", maxHeat: 25 },
    { kind: "luxury_item", itemId: "lx_estate_eastlegon", category: "estate", tier: 3 },
  ],
  27: [
    { kind: "raid_rival", rivalId: "cantonments" },
    { kind: "fight", count: 2 },
    { kind: "car_chase_time", minutes: 2 },
    { kind: "heist", heistId: "susu_armored_intercept" },
    { kind: "survive_raid", count: 1 },
  ],
  28: [
    { kind: "convert_agent", opKey: "assassins" },
    { kind: "op_agent_win", opKey: "assassins", count: 1 },
    { kind: "fight", count: 2 },
    { kind: "heist", heistId: "arms_dealer_cache" },
    { kind: "good_heat", maxHeat: 25 },
  ],
  29: [
    { kind: "clean_amount", amount: 1050000 },
    { kind: "raid_rival", rivalId: "kings" },
    { kind: "heist", heistId: "tanker" },
    { kind: "car_chase_time", minutes: 2 },
    { kind: "good_heat", maxHeat: 25 },
  ],
  30: [
    { kind: "car_chase_time", minutes: 2 },
    { kind: "fight", count: 2 },
    { kind: "clean_amount", amount: 1200000 },
    { kind: "survive_raid", count: 1 },
    { kind: "good_heat", maxHeat: 25 },
  ],
  31: [
    { kind: "op_agent_win", opKey: "streaming", count: 1 },
    { kind: "survive_raid", count: 1 },
    { kind: "heist", heistId: "refinery_gold_sweep" },
    { kind: "luxury_item", itemId: "lx_arms_carbine", category: "arms", tier: 2 },
    { kind: "good_grudge", maxGrudge: 25 },
  ],
  32: [
    { kind: "mine_product", mineralId: "rough_diamond" },
    { kind: "smuggle_stash", itemId: "rough_diamond", qty: 3 },
    { kind: "build_tier", tier: 8 },
    { kind: "heist", heistId: "cartel_treasury_breach" },
    { kind: "fight", count: 3 },
  ],
  33: [
    { kind: "recruit_crew", arch: "infiltrator", minCount: 2 },
    { kind: "assign_crew_facility", minAssigned: 5 },
    { kind: "heist", heistId: "diplomatic_courier" },
    { kind: "op_agent_win", opKey: "musicstudio", count: 1 },
    { kind: "clean_amount", amount: 1800000 },
  ],
  34: [
    { kind: "clean_amount", amount: 2200000 },
    { kind: "car_chase_time", minutes: 2.5 },
    { kind: "luxury_item", itemId: "lx_art_canvas", category: "art", tier: 2 },
    { kind: "heist", heistId: "crown_reserve_siphon" },
    { kind: "fight", count: 3 },
  ],
};
export function getChapterCarChaseSpec(chapterNumber: number, location?: string): { targetSec: number; label: string; rewardBonus?: number } {
  const num = Math.max(1, Math.min(34, Number(chapterNumber || 1)));
  const specs = CHAPTER_FIVE_OBJECTIVES_BLUEPRINT[num] || CHAPTER_FIVE_OBJECTIVES_BLUEPRINT[1];
  const chaseSpec = specs.find((s): s is Extract<ChapterObjectiveSpec, { kind: "car_chase_time" }> => s.kind === "car_chase_time");
  const targetSec = chaseSpec
    ? Math.max(15, Math.round(chaseSpec.minutes * 60))
    : Math.min(150, 30 + Math.floor((num - 1) / 4) * 15);
  return {
    targetSec,
    label: location ? `T${num} · ${location}` : `T${num} Getaway`,
    rewardBonus: Math.round(400 + num * 120),
  };
}
function getItemDisplayName(itemId: string): { name: string; tab: string; actionLabel: string; iconKey: StorySystemIconKey } {
  if (STRAIN_MAP[itemId]) {return { name: STRAIN_MAP[itemId].name, tab: "farm", actionLabel: "Farm", iconKey: "farm" };}
  if (MINERAL_MAP[itemId]) {return { name: MINERAL_MAP[itemId].name, tab: "mining", actionLabel: "Gold Mine", iconKey: "mining" };}
  if (METHLAB_MAP[itemId]) {return { name: METHLAB_MAP[itemId].name, tab: "methlab", actionLabel: "Meth Lab", iconKey: "methlab" };}
  return { name: itemId, tab: "empire", actionLabel: "Smuggle", iconKey: "contraband" };
}
function formatMinutesLabel(minutes: number): string {
  const totalSec = Math.round(minutes * 60);
  if (totalSec < 60) return `${totalSec}s`;
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}
function getHighestOwnedBuildingTier(player: any): number {
  let maxTier = 0;
  const checkHustle = (hid: any) => {const h = hid ? HUSTLE_MAP[String(hid)] : null; if (h?.tier && h.tier > maxTier) maxTier = h.tier;};
  const checkFront = (fid: any) => {const f = fid ? FRONT_MAP[String(fid)] : null; if (f?.tier && f.tier > maxTier) maxTier = f.tier;};
  (player?.player_plots || []).forEach((pl: any) => {
    if (!pl?.isUnlocked) return;
    if (pl.hustleID) checkHustle(pl.hustleID);
    if (pl.frontID) checkFront(pl.frontID);
    if (pl.building?.hid) checkHustle(pl.building.hid);
    if (pl.building?.fid) checkFront(pl.building.fid);
  });
  Object.entries(player?.hustles || {}).forEach(([hid, v]: [string, any]) => {if (v && (typeof v === "object" || Number(v) > 0)) checkHustle(hid);});
  Object.entries(player?.fronts || {}).forEach(([fid, v]: [string, any]) => {if (v && (typeof v === "object" || Number(v) > 0)) checkFront(fid);});
  return maxTier;
}
function countAssignedFacilityCrew(player: any): number {
  const uniqueIds = new Set<string>();
  Object.values(player?.plot_hustle_managers || {}).forEach((arr: any) => {if (Array.isArray(arr)) arr.forEach((id) => id && uniqueIds.add(String(id)));});
  Object.values(player?.hustle_managers || {}).forEach((arr: any) => {if (Array.isArray(arr)) arr.forEach((id) => id && uniqueIds.add(String(id)));});
  Object.values(player?.front_assign || {}).forEach((id: any) => {if (id) uniqueIds.add(String(id));});
  Object.values(player?.hustle_assign || {}).forEach((id: any) => {if (id) uniqueIds.add(String(id));});
  Object.values(player?.facility_assign || {}).forEach((arr: any) => {if (Array.isArray(arr)) arr.forEach((id) => id && uniqueIds.add(String(id))); else if (arr) uniqueIds.add(String(arr));});
  (player?.crew || []).forEach((c: any) => {if (c?.id && c?.assign && !String(c.assign).startsWith("heist") && !String(c.assign).startsWith("listed")) {uniqueIds.add(String(c.id));}});
  return uniqueIds.size;
}
export function getConvertedAgentsByOp(player: any): Record<string, number> {
  const out: Record<string, number> = {};
  const tracked = player?.converted_agents_by_op || {};
  Object.entries(tracked).forEach(([k, v]) => {out[k] = Math.max(Number(out[k] || 0), Number(v || 0));});
  const fromSalaries: Record<string, number> = {};
  Object.values(player?.converted_crew_salaries || {}).forEach((entry: any) => {
    const d = String(entry?.destination || "").toLowerCase();
    const key = d.includes("cyber") || d.includes("scam")
      ? "cyberfraud"
      : d.includes("shadow") || d.includes("dojo") || d.includes("assassin")
        ? "assassins"
        : d.includes("velvet") || d.includes("film") || d.includes("x-studio")
          ? "xstudio"
          : d.includes("live") || d.includes("stream")
            ? "streaming"
            : d.includes("church") || d.includes("ministry") ? "church" : d.includes("record") || d.includes("music") || d.includes("studio") ? "musicstudio" : "other";
    fromSalaries[key] = (fromSalaries[key] || 0) + 1;
  });
  Object.entries(fromSalaries).forEach(([k, v]) => {out[k] = Math.max(Number(out[k] || 0), v);});
  return out;
}
export function getFightsWonTotal(player: any): number {
  const storyWins = Object.values(player?.story_fights_won || {}).filter(Boolean).length;
  return (Number(player?.fights_won_count || 0) + Number(player?.bests?.hits_won || 0) + Number(player?.bests?.raids_won || 0) + storyWins);
}
export function getRaidsSurvivedTotal(player: any): number {
  const logWins = Array.isArray(player?.raid_log) ? player.raid_log.filter((r: any) => r && r.won).length : 0;
  return Math.max(Number(player?.raids_survived_count || 0), Number(player?.bests?.raids_won || 0), logWins);
}
function describeSpecForSummary(spec: ChapterObjectiveSpec): {title: string; detail: string; targetTab: string; targetMoreTab?: string; actionLabel: string; iconKey: StorySystemIconKey;} {
  switch (spec.kind) {
    case "fight":
      return {
        title: spec.count > 1 ? `Win ${spec.count} Fights` : "Win 1 Fight",
        detail: `Launch a story fight or syndicate clash and win ${spec.count} battle${spec.count > 1 ? "s" : ""}.`,
        targetTab: "story_fight",
        actionLabel: "Fight",
        iconKey: "war",
      };
    case "smuggle_stash": {
      const meta = getItemDisplayName(spec.itemId);
      return {
        title: `Smuggle ${spec.qty}x ${meta.name}`,
        detail: `Run a Smuggling Escape carrying ${spec.qty}+ units of ${meta.name} past police patrols.`,
        targetTab: meta.tab,
        actionLabel: "Smuggle",
        iconKey: meta.iconKey,
      };
    }
    case "heist": {
      const hName = HEIST_NAME_MAP[spec.heistId] || spec.heistId;
      return {title: `Perform Heist: ${hName}`, detail: `Open Heists and complete "${hName}" with your strike team.`, targetTab: "heists", actionLabel: "Heists", iconKey: "heist",};
    }
    case "convert_agent": {
      const op = OPERATION_META[spec.opKey];
      return {
        title: `Convert ${op.requiredArchLabel} to ${op.agentTitle}`,
        detail: `Open ${op.name} and convert an eligible ${op.requiredArchLabel} crew member into a permanent ${op.agentTitle}.`,
        targetTab: op.tab,
        actionLabel: op.name.split(" ")[0],
        iconKey: op.iconKey,
      };
    }
    case "op_agent_win": {
      const op = OPERATION_META[spec.opKey];
      const cnt = spec.count || 1;
      return {title: `Win with ${op.agentTitle}`, detail: `Complete ${cnt} winning gig${cnt > 1 ? "s" : ""} using an agent at ${op.name}.`, targetTab: op.tab, actionLabel: op.name.split(" ")[0], iconKey: op.iconKey,};
    }
    case "car_chase_time": {
      const timeLabel = formatMinutesLabel(spec.minutes);
      return {title: `Evade ${timeLabel} Chase`, detail: `Launch Car Chase and stay free for ${timeLabel}.`, targetTab: "car_chase", actionLabel: "Chase", iconKey: "heat",};
    }
    case "recruit_crew": {
      const role = ARCH_LABEL[spec.arch];
      return {
        title: `Recruit ${spec.minCount} ${role}${spec.minCount > 1 ? "s" : ""}`,
        detail: `Hire ${spec.minCount > 1 ? `at least ${spec.minCount}` : "a"} ${role} operative${spec.minCount > 1 ? "s" : ""} in the Crew Agency.`,
        targetTab: "crew",
        actionLabel: "Crew",
        iconKey: "crew",
      };
    }
    case "raid_rival": {
      const rName = RIVAL_MAP[spec.rivalId]?.name || spec.rivalId;
      return {title: `Raid ${rName}`, detail: `Open War Room and launch a syndicate raid against ${rName}.`, targetTab: "rivals", actionLabel: "War Room", iconKey: "rivals",};
    }
    case "good_grudge": {
      const rName = spec.rivalId ? RIVAL_MAP[spec.rivalId]?.name : null;
      return {
        title: rName ? `Keep ${rName} Grudge ≤ ${spec.maxGrudge}` : `Maintain Grudge ≤ ${spec.maxGrudge}`,
        detail: rName ? `Lower ${rName}'s grudge to ${spec.maxGrudge} or below via peace offerings or treaties.` : `Keep all rival syndicate grudges at or below ${spec.maxGrudge}/100 in War Room.`,
        targetTab: "rivals",
        actionLabel: "War Room",
        iconKey: "rivals",
      };
    }
    case "good_heat":
      return {
        title: `Maintain Heat ≤ ${spec.maxHeat}`,
        detail: `Keep Police Heat at or below ${spec.maxHeat}/100 using Lie Low, Bribe, or Lawyer.`,
        targetTab: "more",
        targetMoreTab: "heat",
        actionLabel: "Police HQ",
        iconKey: "heat",
      };
    case "grow_plant": {
      const sName = STRAIN_MAP[spec.strainId]?.name || spec.strainId;
      return {title: `Grow & Harvest ${sName}`, detail: `Plant and harvest ${sName} at the Herbal Farmstead.`, targetTab: "farm", actionLabel: "Farm", iconKey: "farm",};
    }
    case "mine_product": {
      const mName = MINERAL_MAP[spec.mineralId]?.name || spec.mineralId;
      return {title: `Mine ${mName}`, detail: `Excavate and claim ${mName} at the Gold Mine.`, targetTab: "mining", actionLabel: "Gold Mine", iconKey: "mining",};
    }
    case "create_substance": {
      const pName = METHLAB_MAP[spec.productId]?.name || spec.productId;
      return {title: `Synthesize ${pName}`, detail: `Cook and claim a batch of ${pName} inside the Chem Lab.`, targetTab: "methlab", actionLabel: "Meth Lab", iconKey: "methlab",};
    }
    case "clean_amount":
      return {
        title: `Clean ${fmtShortCedi(spec.amount)} Cash`,
        detail: `Launder ${fmtShortCedi(spec.amount)} in fresh Clean Cedis through your Laundering Fronts.`,
        targetTab: "hustle_plots",
        actionLabel: "Fronts",
        iconKey: "front",
      };
    case "build_tier":
      return {
        title: `Build Tier ${spec.tier} Building`,
        detail: `Construct or own a Tier ${spec.tier}+ Hustle or Laundering Front on your empyr plots.`,
        targetTab: "hustle_plots",
        actionLabel: "All Plots",
        iconKey: "empire",
      };
    case "luxury_item": {
      const item = LUXURY_MAP[spec.itemId];
      const catName = LUXURY_CAT_LABEL[spec.category] || spec.category;
      return {
        title: `Own ${item?.name || `Tier ${spec.tier} ${catName}`}`,
        detail: `Buy "${item?.name || catName}" (or any Tier ${spec.tier}+ ${catName} piece) in Luxury Assets.`,
        targetTab: "more",
        targetMoreTab: "luxury",
        actionLabel: "Luxury",
        iconKey: "luxury",
      };
    }
    case "assign_crew_facility":
      return {
        title: `Assign ${spec.minAssigned} Crew to Facility`,
        detail: `Assign at least ${spec.minAssigned} crew operative${spec.minAssigned > 1 ? "s" : ""} to manage plots, fronts, or facilities.`,
        targetTab: "hustle_plots",
        actionLabel: "All Plots",
        iconKey: "crew",
      };
    case "impress_confidant": {
      const gfName = GIRLFRIEND_MAP[spec.confidantId]?.name || spec.confidantId;
      return {
        title: `Impress ${gfName} (${spec.minScore}%)`,
        detail: `Court ${gfName} in Confidants until her impression reaches ${spec.minScore}% (or official dating).`,
        targetTab: "more",
        targetMoreTab: "girlfriend",
        actionLabel: "Confidants",
        iconKey: "confidante",
      };
    }
    case "buy_big_man": {
      const perk = BIG_MAN_PERKS.find((b) => b.id === spec.perkId);
      return {
        title: `Buy Big Man: ${perk?.name || spec.perkId}`,
        detail: `Purchase the "${perk?.name || spec.perkId}" patronage perk in Big Man.`,
        targetTab: "more",
        targetMoreTab: "bigman",
        actionLabel: "Big Man",
        iconKey: "bigman",
      };
    }
    case "survive_raid": {
      const cnt = spec.count || 1;
      return {
        title: cnt > 1 ? `Survive ${cnt} Compound Raids` : "Survive a Compound Raid",
        detail: `Fortify your compound and repel ${cnt} incoming rival raid${cnt > 1 ? "s" : ""}.`,
        targetTab: "vault",
        actionLabel: "Vault",
        iconKey: "vault",
      };
    }
  }
}
export function getChapterTutorialSteps(chapterNumber: number): StoryTutorialStep[] {
  const num = Math.max(1, Math.min(34, Number(chapterNumber || 1)));
  const specs = CHAPTER_FIVE_OBJECTIVES_BLUEPRINT[num] || CHAPTER_FIVE_OBJECTIVES_BLUEPRINT[1];
  return specs.map((spec) => {
    const info = describeSpecForSummary(spec);
    return {title: info.title, detail: info.detail, targetTab: info.targetTab, targetMoreTab: info.targetMoreTab, actionLabel: info.actionLabel, iconKey: info.iconKey,};
  });
}
export function buildChapterFiveObjectives(
  chapterId: string,
  chapterNumber: number,
  player: any,
  getStepBase: (objId: string) => ChapterBaselineSnapshot | undefined
): StoryObjectiveEval[] {
  const num = Math.max(1, Math.min(34, Number(chapterNumber || 1)));
  const specs = CHAPTER_FIVE_OBJECTIVES_BLUEPRINT[num] || CHAPTER_FIVE_OBJECTIVES_BLUEPRINT[1];
  const p = player || {};
  const crewArr = Array.isArray(p.crew) ? p.crew : [];
  const completedHeistIdsNow: string[] = Array.isArray(p.completed_heist_ids) ? p.completed_heist_ids : [];
  const cleanStoryNow = p.clean_story_earned !== undefined && p.clean_story_earned !== null ? Number(p.clean_story_earned) : Number(p.clean_laundered_earned || 0);
  const fightsWonNow = getFightsWonTotal(p);
  const raidsSurvivedNow = getRaidsSurvivedTotal(p);
  const convertedNow = getConvertedAgentsByOp(p);
  const opWinsNow = (p.op_agent_wins_by || {}) as Record<string, number>;
  const smuggledByNow = (p.smuggled_by_item || {}) as Record<string, number>;
  const smuggledUnitsNow = Number(p.smuggled_units_total || 0);
  const rivalRaidsNow = (p.rival_raids_by || {}) as Record<string, number>;
  const farmByNow = (p.farm_harvested_by || {}) as Record<string, number>;
  const mineByNow = (p.mining_claimed_by || {}) as Record<string, number>;
  const labByNow = (p.methlab_claimed_by || {}) as Record<string, number>;
  const carChaseBestNow = Number(p.car_chase_best_sec || 0);
  const carChaseLastNow = Number(p.car_chase_last_sec || 0);
  const currentHeat = Math.round(Number(p.heat || 0));
  const highestTier = getHighestOwnedBuildingTier(p);
  const assignedCrewNow = countAssignedFacilityCrew(p);
  return specs.map((spec, idx): StoryObjectiveEval => {
    const id = `ch${num}_obj_${idx + 1}_${spec.kind}`;
    const stepBase = getStepBase(id);
    const info = describeSpecForSummary(spec);
    switch (spec.kind) {
      case "fight": {
        const base = Number(stepBase?.fightsWon ?? fightsWonNow);
        const delta = Math.max(0, fightsWonNow - base);
        const done = delta >= spec.count;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `${Math.min(delta, spec.count)}`,
          targetText: `${spec.count} ${spec.count > 1 ? "Fights" : "Fight"}`,
          progressPct: done ? 100 : Math.min(99, Math.round((delta / spec.count) * 100)),
          done,
          targetTab: "story_fight",
          actionLabel: "Fight",
          iconKey: info.iconKey,
          strategic: true,
          glowTag: "rival_vehicle",
          objectiveType: "fight" as SingleTaskType,
          chapterNumber: num,
        };
      }
      case "smuggle_stash": {
        const curItem = Number(smuggledByNow[spec.itemId] || 0);
        const baseItem = stepBase?.smuggledByItem ? Number(stepBase.smuggledByItem[spec.itemId] || 0) : curItem;
        const itemDelta = Math.max(0, curItem - baseItem);
        const baseTotal = Number(stepBase?.smuggledUnits ?? smuggledUnitsNow);
        const totalDelta = Math.max(0, smuggledUnitsNow - baseTotal);
        const effective = Math.max(itemDelta, totalDelta >= spec.qty * 2 ? spec.qty : 0);
        const done = effective >= spec.qty;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `${Math.min(effective, spec.qty)}`,
          targetText: `${spec.qty} units`,
          progressPct: done ? 100 : Math.min(99, Math.round((effective / spec.qty) * 100)),
          done,
          targetTab: info.targetTab,
          actionLabel: info.actionLabel,
          iconKey: info.iconKey,
          glowTag: "smuggle",
          objectiveType: "smuggle_stash" as SingleTaskType,
        };
      }
      case "heist": {
        const baseMatches = (stepBase?.completedHeistIds || []).filter((x) => x === spec.heistId).length;
        const nowMatches = completedHeistIdsNow.filter((x) => x === spec.heistId).length;
        const done = nowMatches > baseMatches;
        return {
          id,
          label: info.title,
          shortLabel: HEIST_NAME_MAP[spec.heistId] || info.title,
          hint: info.detail,
          currentText: done ? "1" : "0",
          targetText: "1 Heist",
          progressPct: done ? 100 : 0,
          done,
          targetTab: "heists",
          actionLabel: "Heists",
          iconKey: "heist",
          strategic: true,
          glowTag: "heist",
          objectiveType: "heist_only" as SingleTaskType,
          heistId: spec.heistId,
        };
      }
      case "convert_agent": {
        const op = OPERATION_META[spec.opKey];
        const curCount = Number(convertedNow[spec.opKey] || 0);
        const baseCount = Number(stepBase?.convertedAgentsByOp?.[spec.opKey] ?? 0);
        const done = curCount > baseCount || curCount >= 1;
        return {
          id,
          label: info.title,
          shortLabel: `Convert → ${op.agentTitle}`,
          hint: info.detail,
          currentText: done ? "1" : "0",
          targetText: `1 ${op.requiredArchLabel}`,
          progressPct: done ? 100 : 0,
          done,
          targetTab: op.tab,
          actionLabel: info.actionLabel,
          iconKey: op.iconKey,
          glowTag: op.tab,
          objectiveType: "convert_agent" as SingleTaskType,
        };
      }
      case "op_agent_win": {
        const target = spec.count || 1;
        const curWins = Number(opWinsNow[spec.opKey] || 0);
        const baseWins = stepBase?.opAgentWinsBy ? Number(stepBase.opAgentWinsBy[spec.opKey] || 0) : curWins;
        const delta = Math.max(0, curWins - baseWins);
        const done = delta >= target;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `${Math.min(delta, target)}`,
          targetText: `${target} ${target > 1 ? "Wins" : "Win"}`,
          progressPct: done ? 100 : Math.min(99, Math.round((delta / target) * 100)),
          done,
          targetTab: info.targetTab,
          actionLabel: info.actionLabel,
          iconKey: info.iconKey,
          glowTag: info.targetTab,
          objectiveType: "op_agent_win" as SingleTaskType,
        };
      }
      case "car_chase_time": {
        const targetSec = Math.round(spec.minutes * 60);
        const baseRuns = Number(stepBase?.carChaseRuns ?? 0);
        const curRuns = Number(p.car_chase_runs || 0);
        const bestSec = curRuns > baseRuns ? Math.max(carChaseLastNow, carChaseBestNow) : carChaseBestNow;
        const done = bestSec >= targetSec;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `${Math.min(bestSec, targetSec)}s`,
          targetText: `${targetSec}s`,
          progressPct: done ? 100 : Math.min(99, Math.round((bestSec / targetSec) * 100)),
          done,
          targetTab: "car_chase",
          actionLabel: "Chase",
          iconKey: "heat",
          glowTag: "crew_vehicle",
          objectiveType: "car_chase_time" as SingleTaskType,
          targetSec,
          chapterNumber: num,
        };
      }
      case "recruit_crew": {
        const archCount = crewArr.filter((c: any) => {const a = String(c?.arch || c?.role || c?.archetype || "").toLowerCase(); return a === spec.arch;}).length;
        const done = archCount >= spec.minCount;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `${Math.min(archCount, spec.minCount)}`,
          targetText: `${spec.minCount} ${ARCH_LABEL[spec.arch]}`,
          progressPct: done ? 100 : Math.min(95, Math.round((archCount / spec.minCount) * 100)),
          done,
          targetTab: "crew",
          actionLabel: "Crew",
          iconKey: "crew",
          glowTag: "crew_vehicle",
          objectiveType: "recruit_crew" as SingleTaskType,
        };
      }
      case "raid_rival": {
        const cur = Number(rivalRaidsNow[spec.rivalId] || 0);
        const base = stepBase?.rivalRaidsBy ? Number(stepBase.rivalRaidsBy[spec.rivalId] || 0) : cur;
        const done = cur > base;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: done ? "1" : "0",
          targetText: "1 Raid",
          progressPct: done ? 100 : 0,
          done,
          targetTab: "rivals",
          actionLabel: "War Room",
          iconKey: "rivals",
          strategic: true,
          glowTag: "rival_vehicle",
          objectiveType: "raid_rival" as SingleTaskType,
        };
      }
      case "good_grudge": {
        const grudgesObj = p.grudges || {};
        const curGrudge = spec.rivalId ? Math.round(Number(grudgesObj[spec.rivalId] || 0)) : Math.round(Math.max(0, ...RIVALS.map((r) => Number(grudgesObj[r.id] || 0))));
        const done = curGrudge <= spec.maxGrudge;
        const progressPct = done ? 100 : Math.max(0, Math.min(95, Math.round(((100 - curGrudge) / Math.max(1, 100 - spec.maxGrudge)) * 100)));
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `${curGrudge}`,
          targetText: `≤ ${spec.maxGrudge}`,
          progressPct,
          done,
          targetTab: "rivals",
          actionLabel: "War Room",
          iconKey: "rivals",
          glowTag: "rival_vehicle",
          objectiveType: "good_grudge" as SingleTaskType,
        };
      }
      case "good_heat": {
        const done = currentHeat <= spec.maxHeat;
        const progressPct = done ? 100 : Math.max(0, Math.min(95, Math.round(((100 - currentHeat) / Math.max(1, 100 - spec.maxHeat)) * 100)));
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `${currentHeat}`,
          targetText: `≤ ${spec.maxHeat}`,
          progressPct,
          done,
          targetTab: "more",
          targetMoreTab: "heat",
          actionLabel: "Police HQ",
          iconKey: "heat",
          glowTag: "heat",
          objectiveType: "good_heat" as SingleTaskType,
        };
      }
      case "grow_plant": {
        const cur = Number(farmByNow[spec.strainId] || 0);
        const base = stepBase?.farmHarvestedBy ? Number(stepBase.farmHarvestedBy[spec.strainId] || 0) : cur;
        const done = cur > base;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: done ? "1" : "0",
          targetText: "1 Harvest",
          progressPct: done ? 100 : 0,
          done,
          targetTab: "farm",
          actionLabel: "Farm",
          iconKey: "farm",
          glowTag: "farm_plot",
          objectiveType: "grow_plant" as SingleTaskType,
        };
      }
      case "mine_product": {
        const cur = Number(mineByNow[spec.mineralId] || 0);
        const base = stepBase?.miningClaimedBy ? Number(stepBase.miningClaimedBy[spec.mineralId] || 0) : cur;
        const done = cur > base;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: done ? "1" : "0",
          targetText: "1 Yield",
          progressPct: done ? 100 : 0,
          done,
          targetTab: "mining",
          actionLabel: "Gold Mine",
          iconKey: "mining",
          glowTag: "mining_rig",
          objectiveType: "mine_product" as SingleTaskType,
        };
      }
      case "create_substance": {
        const cur = Number(labByNow[spec.productId] || 0);
        const base = stepBase?.methlabClaimedBy ? Number(stepBase.methlabClaimedBy[spec.productId] || 0) : cur;
        const done = cur > base;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: done ? "1" : "0",
          targetText: "1 Batch",
          progressPct: done ? 100 : 0,
          done,
          targetTab: "methlab",
          actionLabel: "Meth Lab",
          iconKey: "methlab",
          glowTag: "methlab",
          objectiveType: "create_substance" as SingleTaskType,
        };
      }
      case "clean_amount": {
        const cleanBase = stepBase?.cleanStoryEarned !== undefined ? Number(stepBase.cleanStoryEarned) : Number(stepBase?.cleanLaunderedEarned ?? cleanStoryNow);
        const earned = Math.max(0, cleanStoryNow - cleanBase);
        const done = earned >= spec.amount;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `+${fmtShortCedi(earned)}`,
          targetText: `+${fmtShortCedi(spec.amount)}`,
          progressPct: done ? 100 : Math.min(99, Math.round((earned / spec.amount) * 100)),
          done,
          targetTab: "hustle_plots",
          actionLabel: "Fronts",
          iconKey: "front",
          strategic: true,
          glowTag: "laundering_front",
          objectiveType: "clean_amount" as SingleTaskType,
          currency: "clean",
        };
      }
      case "build_tier": {
        const done = highestTier >= spec.tier;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `T${Math.min(highestTier, spec.tier)}`,
          targetText: `Tier ${spec.tier}`,
          progressPct: done ? 100 : Math.min(95, Math.round((highestTier / spec.tier) * 100)),
          done,
          targetTab: "hustle_plots",
          actionLabel: "All Plots",
          iconKey: "empire",
          glowTag: "hustle_plot",
          objectiveType: "build_tier" as SingleTaskType,
        };
      }
      case "luxury_item": {
        const ownedObj = (p.luxury && typeof p.luxury === "object" ? p.luxury : {}) as Record<string, number>;
        const ownsExact = Number(ownedObj[spec.itemId] || 0) > 0;
        const ownsCatTier = Object.keys(ownedObj).some((lid) => {
          if (Number(ownedObj[lid] || 0) <= 0) return false;
          const it = LUXURY_MAP[lid];
          return Boolean(it && it.category === spec.category && it.tier >= spec.tier);
        });
        const done = ownsExact || ownsCatTier;
        const catName = LUXURY_CAT_LABEL[spec.category] || spec.category;
        return {
          id,
          label: info.title,
          shortLabel: `Buy T${spec.tier} ${catName}`,
          hint: info.detail,
          currentText: done ? "1" : "0",
          targetText: "1 Item",
          progressPct: done ? 100 : 0,
          done,
          targetTab: "more",
          targetMoreTab: "luxury",
          actionLabel: "Luxury",
          iconKey: "luxury",
          glowTag: "luxury",
          objectiveType: "luxury_item" as SingleTaskType,
        };
      }
      case "assign_crew_facility": {
        const done = assignedCrewNow >= spec.minAssigned;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `${Math.min(assignedCrewNow, spec.minAssigned)}`,
          targetText: `${spec.minAssigned} Assigned`,
          progressPct: done ? 100 : Math.min(95, Math.round((assignedCrewNow / spec.minAssigned) * 100)),
          done,
          targetTab: "hustle_plots",
          actionLabel: "All Plots",
          iconKey: "crew",
          glowTag: "hustle_plot",
          objectiveType: "assign_crew_facility" as SingleTaskType,
        };
      }
      case "impress_confidant": {
        const comp = p.girlfriend?.companions?.[spec.confidantId] || p.girlfriends?.companions?.[spec.confidantId];
        const isDating = comp?.status === "dating";
        const score = isDating ? 100 : Math.round(Number(comp?.impress_score || 0));
        const done = isDating || score >= spec.minScore;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `${Math.min(score, spec.minScore)}%`,
          targetText: `${spec.minScore}%`,
          progressPct: done ? 100 : Math.min(99, Math.round((score / spec.minScore) * 100)),
          done,
          targetTab: "more",
          targetMoreTab: "girlfriend",
          actionLabel: "Confidants",
          iconKey: "confidante",
          glowTag: "confidante",
          objectiveType: "impress_confidant" as SingleTaskType,
        };
      }
      case "buy_big_man": {
        const perks = Array.isArray(p.big_man_perks) ? p.big_man_perks : [];
        const done = perks.includes(spec.perkId);
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: done ? "1" : "0",
          targetText: "1 Perk",
          progressPct: done ? 100 : 0,
          done,
          targetTab: "more",
          targetMoreTab: "bigman",
          actionLabel: "Big Man",
          iconKey: "bigman",
          glowTag: "bigman",
          objectiveType: "buy_big_man" as SingleTaskType,
        };
      }
      case "survive_raid": {
        const target = spec.count || 1;
        const base = Number(stepBase?.raidsSurvived ?? raidsSurvivedNow);
        const delta = Math.max(0, raidsSurvivedNow - base);
        const done = delta >= target;
        return {
          id,
          label: info.title,
          shortLabel: info.title,
          hint: info.detail,
          currentText: `${Math.min(delta, target)}`,
          targetText: `${target} ${target > 1 ? "Raids" : "Raid"}`,
          progressPct: done ? 100 : Math.min(99, Math.round((delta / target) * 100)),
          done,
          targetTab: "vault",
          actionLabel: "Vault",
          iconKey: "vault",
          glowTag: "raid_target_plot",
          objectiveType: "survive_raid" as SingleTaskType,
        };
      }
    }
  });
}
export const STORY_LUXURY_CATALOG_SIZE = LUXURY_CATALOG.length;
