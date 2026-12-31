import type { RoomId } from "../../types/compoundHQ";
import { accruedPlot, getCombinedStashSummary } from "../../engine/gameEngine";
import { getBuildingFogLockInfo } from "../../engine/fogLock";
import { cedi } from "../../lib/fmt";
export type RoomActionKind =
  | "tab" | "more" | "vault" | "locker" | "fronts" | "collect_fronts" | "smuggle" | "facilities" | "heal_injured" | "open_room";
export interface RoomActionDef {
  id: string;
  label: string;
  sublabel: string;
  kind: RoomActionKind;
  target?: string;
  emphasis?: "primary" | "secondary" | "emerald";
}
export interface RoomOpsConfig {
  id: RoomId;
  shortLabel: string;
  roleTag: string;
  title: string;
  summary: string;
  accentHex: string;
  actions: RoomActionDef[];
}
export interface ReadyOpItem {
  id: string;
  roomId: RoomId;
  label: string;
  detail: string;
  count: number;
  accent: "emerald" | "amber" | "red" | "cyan";
  urgent?: boolean;
  actionKind: RoomActionKind;
  target?: string;
}
export interface RoomReadySummary {
  count: number;
  urgent: boolean;
  badgeText: string;
  accent: "emerald" | "amber" | "red" | "cyan";
  items: ReadyOpItem[];
}
export interface CompoundReadyOpsState {
  items: ReadyOpItem[];
  byRoom: Record<RoomId, RoomReadySummary>;
  totalReadyCount: number;
  urgentCount: number;
}
export const ROOM_OPS_CONFIG: Record<RoomId, RoomOpsConfig> = {
  front_ops: {
    id: "front_ops",
    shortLabel: "BOSS DEN",
    roleTag: "HEIST PREP",
    title: "Boss Den · Heist Prep",
    summary: "Allocate Infiltrators to War Tables to forge Heist Plans required for Tier 1–8 heists.",
    accentHex: "#f59e0b",
    actions: [],
  },
  syndicate_vault: {
    id: "syndicate_vault",
    shortLabel: "STASH VAULT",
    roleTag: "VAULT & BANK",
    title: "Stash Vault · Bank & Bullion",
    summary: "Shield dirty cedis from rival raids, check Commercial Bank statements, and trade contraband commodities.",
    accentHex: "#eab308",
    actions: [
      {id: "open_vault", label: "Safehouse Vault", sublabel: "Deposit, withdraw & raid shield", kind: "vault", emphasis: "primary",},
      {id: "open_bank", label: "Commercial Bank Ledger", sublabel: "Cash flow, loans & statements", kind: "more", target: "statement",},
    ],
  },
  wiretap_lab: {
    id: "wiretap_lab",
    shortLabel: "BURNER DEN",
    roleTag: "SCAM LAB (1 LAB)",
    title: "Burner & Hack Den · Scam Lab",
    summary: "Dedicated 1-lab compound scam terminal (GH₵6,000 to open). Convert hackers, run wire scams, and siphon crypto.",
    accentHex: "#22d3ee",
    actions: [{id: "open_burner_scam", label: "Open Burner Scam Lab", sublabel: "1-Lab Scam Ops · GH₵6,000 to open", kind: "more", target: "burner_den", emphasis: "primary",},],
  },
  tactical_armory: {
    id: "tactical_armory",
    shortLabel: "STRAP ROOM",
    roleTag: "1-BENCH FORGE",
    title: "Strap Room · 1-Bench Weapon Forge",
    summary: "Dedicated 1-bench indoor compound forge (GH₵6,000 to open). Smelt mined Iron Ore, Bauxite, Gold & Rough Diamonds into Weapon Upgrade Kits and fit them onto crew weapons.",
    accentHex: "#ef4444",
    actions: [
      {id: "open_strap_forge", label: "Open Strap Room Forge", sublabel: "1-Bench 3D Forge · Weapon Upgrade Kits", kind: "tab", target: "strap_forge", emphasis: "primary",},
      {id: "open_locker", label: "Crew Armory & Locker", sublabel: "Equip upgraded weapons & squad loadouts", kind: "locker",},
      {id: "open_mine_ores", label: "Obuasi Gold Mine", sublabel: "Mine Iron, Bauxite, Gold & Diamonds", kind: "tab", target: "mining",},
    ],
  },
  boxing_gym: {
    id: "boxing_gym",
    shortLabel: "SCRAP GYM",
    roleTag: "DOJO & CREW",
    title: "Scrap Gym · PvE Dojo & Crew",
    summary: "Spar your own free crew in the PvE Dojo with full HP reset and zero deaths, train stats, and hire mercenaries.",
    accentHex: "#f97316",
    actions: [
      {id: "open_crew", label: "Crew Squad & Training", sublabel: "Train stats, pay & assignments", kind: "tab", target: "crew", emphasis: "primary",},
      {id: "open_mercs", label: "Mercenary Guild", sublabel: "Hire & rent street operatives", kind: "more", target: "mercs",},
    ],
  },
  bunk_quarters: {
    id: "bunk_quarters",
    shortLabel: "CRASH BUNKS",
    roleTag: "DAILY & PASS",
    title: "Crash Bunks · Daily & Roster",
    summary: "Claim daily login streak bonuses, track Season Pass milestones, check Confidante perks, and rest tired operatives.",
    accentHex: "#d97706",
    actions: [
      {id: "open_daily", label: "Daily Streak Rewards", sublabel: "Claim daily clean cash bonus", kind: "more", target: "daily", emphasis: "primary",},
      {id: "open_season", label: "Syndicate Season Pass", sublabel: "Claim tier milestones & rewards", kind: "more", target: "season",},
      {id: "open_crew_bunks", label: "Crew Roster", sublabel: "Inspect morale & rest status", kind: "tab", target: "crew",},
    ],
  },
  bathroom_bay: {
    id: "bathroom_bay",
    shortLabel: "BATHHOUSE",
    roleTag: "CLINIC & HEAL",
    title: "Bathhouse & Clinic · Trauma Recovery",
    summary: "Patch up injured operatives on the spot or jump to the Underground Hospital for full trauma recovery.",
    accentHex: "#38bdf8",
    actions: [
      {id: "open_medical", label: "Underground Hospital", sublabel: "Treat injured crew & recovery", kind: "more", target: "medical", emphasis: "primary",},
      {id: "heal_injured_now", label: "Field Doctor Quick Heal", sublabel: "Treat first injured operative now", kind: "heal_injured", emphasis: "emerald",},
    ],
  },
  jollof_kitchen: {
    id: "jollof_kitchen",
    shortLabel: "JOLLOF SPOT",
    roleTag: "TONICS & BUFFS",
    title: "Jollof Spot · Tonic Brewing & Buffs",
    summary: "Simmer farm medicinal herbs into crew recovery tonics on timed pots, bottle finished brews, and inspect active status buffs.",
    accentHex: "#f59e0b",
    actions: [],
  },
  armored_gatehouse: {
    id: "armored_gatehouse",
    shortLabel: "IRON GATE",
    roleTag: "HEAT & DEFENSE",
    title: "Iron Gate Check · Heat & Perimeter",
    summary: "Bribe police to drop Wanted stars, defend against incoming rival raids, and challenge District Area Dons.",
    accentHex: "#ea580c",
    actions: [
      {id: "open_heat", label: "Police Precinct & Heat", sublabel: "Bribe officers & clear wanted stars", kind: "more", target: "heat", emphasis: "primary",},
      {id: "open_raid_alerts", label: "Turf Defense & Raid Alerts", sublabel: "Active clashes & perimeter guard", kind: "more", target: "rivalevents",},
    ],
  },
  crew_lounge: {
    id: "crew_lounge",
    shortLabel: "HANGOUT",
    roleTag: "MARKET & CASINO",
    title: "Block Hangout · Market & Command",
    summary: "Browse the Underworld Market, place bets at the Underground Casino, check leaderboards, or open all modules.",
    accentHex: "#ea8c22",
    actions: [
      {id: "open_market", label: "Underworld Market", sublabel: "Boutique, gun shop & black market", kind: "tab", target: "market", emphasis: "primary",},
      {id: "open_betting", label: "Underground Casino", sublabel: "High-stakes street betting", kind: "more", target: "betting",},
      {id: "open_leaderboard", label: "Syndicate Leaderboard", sublabel: "Rankings & boss trophies", kind: "more", target: "leaderboard",},
      {id: "open_all_modules", label: "All Command Modules", sublabel: "Full directory of empyr systems", kind: "more", target: "more",},
    ],
  },
  generator_sobolo: {
    id: "generator_sobolo",
    shortLabel: "GENSET BAY",
    roleTag: "HQ LAB (4 STATIONS)",
    title: "Genset & Sobolo · HQ Syndicate Lab",
    summary: "Operate your private 4-station Command HQ Syndicate Lab with separate benches, stash, upgrades, and smuggling.",
    accentHex: "#eab308",
    actions: [{id: "open_hq_syndicate_lab", label: "HQ Syndicate Lab (4 Labs)", sublabel: "Separate 4-station HQ synthesis lab & stash", kind: "tab", target: "hq_syndicate_lab", emphasis: "emerald",},],
  },
  getaway_garage: {
    id: "getaway_garage",
    shortLabel: "CHOP SHOP",
    roleTag: "SMUGGLE & HEIST",
    title: "Chop Shop Bay · Smuggling & Getaway",
    summary: "Launch getaway heists, load your combined empyr stash for smuggling runs, and manage your Luxury Fleet.",
    accentHex: "#22c55e",
    actions: [{id: "start_smuggle", label: "Start Smuggling Run", sublabel: "Move combined farm, lab, mine & forge stash", kind: "smuggle", emphasis: "emerald",},],
  },
};
const ALL_ROOM_IDS: RoomId[] = [
  "front_ops",
  "syndicate_vault",
  "wiretap_lab",
  "tactical_armory",
  "boxing_gym",
  "bunk_quarters",
  "bathroom_bay",
  "jollof_kitchen",
  "armored_gatehouse",
  "crew_lounge",
  "generator_sobolo",
  "getaway_garage",
];
function createEmptyByRoom(): Record<RoomId, RoomReadySummary> {
  const rec = {} as Record<RoomId, RoomReadySummary>;
  for (const id of ALL_ROOM_IDS) {rec[id] = { count: 0, urgent: false, badgeText: "", accent: "emerald", items: [] };}
  return rec;
}
export function computeCompoundReadyOps(player: any, nowSec: number): CompoundReadyOpsState {
  const items: ReadyOpItem[] = [];
  const byRoom = createEmptyByRoom();
  if (!player) {return { items, byRoom, totalReadyCount: 0, urgentCount: 0 };}
  const HQ_LOCAL_TARGETS = new Set(["hq_syndicate_lab", "strap_forge", "burner_den", "front_ops", "jollof_kitchen", "tactical_armory"]);
  const push = (item: ReadyOpItem) => {
    if (item.target && !HQ_LOCAL_TARGETS.has(item.target.toLowerCase())) {
      const fogLock = getBuildingFogLockInfo(item.target, player.player_plots, player.area_don);
      if (fogLock?.locked) return;
    }
    items.push(item);
    const bucket = byRoom[item.roomId];
    if (!bucket) return;
    bucket.items.push(item);
    bucket.count += Math.max(1, item.count);
    if (item.urgent) {bucket.urgent = true; bucket.accent = "red";} else if (!bucket.urgent && bucket.items.length === 1) {bucket.accent = item.accent;}
  };
  if (player.raid && Number(player.raid.resolve_at || 0) > 0) {
    push({id: "raid_alert", roomId: "armored_gatehouse", label: "Incoming Raid!", detail: "Defend perimeter now", count: 1, accent: "red", urgent: true, actionKind: "more", target: "rivalevents",});
  }
  const activeCrisisCount = (player.heists || []).reduce((acc: number, h: any) => {
    if (nowSec >= Number(h?.end || 0)) return acc;
    const cnt = (h?.events || []).filter((ev: any) => ev && !ev.resolved && nowSec >= Number(ev.trigger_at || 0) && nowSec < Number(ev.expires_at || 0)).length;
    return acc + cnt;
  }, 0);
  if (activeCrisisCount > 0) {
    push({
      id: "heist_crisis",
      roomId: "wiretap_lab",
      label: activeCrisisCount > 1 ? `${activeCrisisCount} Heist Crises!` : "Heist Crisis!",
      detail: "Crew waiting on your decision",
      count: activeCrisisCount,
      accent: "red",
      urgent: true,
      actionKind: "tab",
      target: "heists",
    });
  }
  const readyHeists = (player.heists || []).filter((h: any) => Number(h?.end || 0) <= nowSec).length;
  if (readyHeists > 0) {
    push({
      id: "ready_heists",
      roomId: "wiretap_lab",
      label: readyHeists > 1 ? `${readyHeists} Heists Ready` : "Heist Ready",
      detail: "Claim big score payout",
      count: readyHeists,
      accent: "emerald",
      actionKind: "tab",
      target: "heists",
    });
  }
  const readyHeistPlans = (player.heist_prep?.tables || []).filter((t: any) => t?.crewId && Number(t.end || 0) > 0 && Number(t.end || 0) <= nowSec).length;
  if (readyHeistPlans > 0) {
    push({
      id: "ready_heist_plans",
      roomId: "front_ops",
      label: readyHeistPlans > 1 ? `${readyHeistPlans} Heist Plans Ready` : "Heist Plan Ready",
      detail: "Collect finished blueprint in Boss Den",
      count: readyHeistPlans,
      accent: "emerald",
      actionKind: "open_room",
      target: "front_ops",
    });
  }
  const readyBatches = (player.batches || []).filter((b: any) => Number(b?.end || 0) <= nowSec).length;
  if (readyBatches > 0) {
    push({
      id: "ready_batches",
      roomId: "front_ops",
      label: readyBatches > 1 ? `${readyBatches} Wash Batches` : "Wash Batch Ready",
      detail: "Collect clean laundered cedis",
      count: readyBatches,
      accent: "emerald",
      actionKind: "collect_fronts",
    });
  }
  let totalAccrued = 0;
  let readyPlotBuilds = 0;
  for (const pl of player.player_plots || []) {
    if (pl?.building && Number(pl.building.end || 0) <= nowSec) {readyPlotBuilds += 1;}
    if (pl?.isUnlocked && pl?.hustleID) {const amt = accruedPlot(player, pl.plotID, nowSec); if (amt > 0) totalAccrued += amt;}
  }
  if (totalAccrued >= 50) {push({id: "ready_front_cash", roomId: "front_ops", label: `${cedi(totalAccrued)} Ready`, detail: "Collect from active fronts", count: 1, accent: "amber", actionKind: "collect_fronts",});}
  if (readyPlotBuilds > 0) {
    push({
      id: "ready_plot_builds",
      roomId: "front_ops",
      label: readyPlotBuilds > 1 ? `${readyPlotBuilds} Builds Done` : "Plot Build Done",
      detail: "Inspect unlocked turf plots",
      count: readyPlotBuilds,
      accent: "emerald",
      actionKind: "fronts",
    });
  }
  const readyFarm = (player.farm?.plots || []).filter((pl: any) => pl?.strain && Number(pl.end || 0) <= nowSec).length;
  if (readyFarm > 0) {
    push({
      id: "ready_farm",
      roomId: "generator_sobolo",
      label: readyFarm > 1 ? `${readyFarm} Crops Ready` : "Crop Ready",
      detail: "Harvest at Herbal Farmstead",
      count: readyFarm,
      accent: "emerald",
      actionKind: "tab",
      target: "farm",
    });
  }
  const readyTonicPots = (player.jollof_brews || []).filter((pot: any) => pot?.tonicId && Number(pot.end || 0) <= nowSec).length;
  if (readyTonicPots > 0) {
    push({
      id: "ready_jollof_tonics",
      roomId: "jollof_kitchen",
      label: readyTonicPots > 1 ? `${readyTonicPots} Tonics Ready` : "Tonic Ready",
      detail: "Bottle finished brew in Jollof Room",
      count: readyTonicPots,
      accent: "amber",
      actionKind: "open_room",
      target: "jollof_kitchen",
    });
  }
  const readyLab = (player.methlab?.benches || []).filter((b: any) => b?.productId && Number(b.end || 0) <= nowSec).length;
  if (readyLab > 0) {
    push({
      id: "ready_lab",
      roomId: "generator_sobolo",
      label: readyLab > 1 ? `${readyLab} Lab Batches` : "Lab Batch Ready",
      detail: "Claim at Synthesis Lab",
      count: readyLab,
      accent: "cyan",
      actionKind: "tab",
      target: "methlab",
    });
  }
  const readyMine = (player.mining?.rigs || []).filter((r: any) => r?.mineralId && Number(r.end || 0) <= nowSec).length;
  if (readyMine > 0) {
    push({
      id: "ready_mine",
      roomId: "generator_sobolo",
      label: readyMine > 1 ? `${readyMine} Mine Rigs` : "Mine Rig Ready",
      detail: "Collect gold at Obuasi Mine",
      count: readyMine,
      accent: "amber",
      actionKind: "tab",
      target: "mining",
    });
  }
  const readyFacBuilds = (player.facility_builds || []).filter((b: any) => Number(b?.end || 0) <= nowSec).length;
  if (readyFacBuilds > 0) {
    push({
      id: "ready_fac_builds",
      roomId: "generator_sobolo",
      label: readyFacBuilds > 1 ? `${readyFacBuilds} HQ Bays Ready` : "HQ Bay Ready",
      detail: "Check compound facility bays",
      count: readyFacBuilds,
      accent: "emerald",
      actionKind: "facilities",
    });
  }
  const readyForge = (player.workshop?.benches || []).filter((b: any) => (b?.weaponId || b?.productId) && Number(b.end || 0) <= nowSec).length;
  if (readyForge > 0) {
    push({
      id: "ready_forge",
      roomId: "tactical_armory",
      label: readyForge > 1 ? `${readyForge} Forge Crafts` : "Forge Craft Ready",
      detail: "Claim at Blacksmith Forge",
      count: readyForge,
      accent: "amber",
      actionKind: "tab",
      target: "workshop",
    });
  }
  const readyStudio = (player.music_studio?.booths || []).filter((b: any) => b?.trackId && Number(b.end || 0) <= nowSec).length;
  if (readyStudio > 0) {
    push({
      id: "ready_studio",
      roomId: "front_ops",
      label: readyStudio > 1 ? `${readyStudio} Tracks Ready` : "Track Ready",
      detail: "Claim at Highlife Studio",
      count: readyStudio,
      accent: "amber",
      actionKind: "more",
      target: "musicstudio",
    });
  }
  const readyHqLab = (player.facility_sites?.methlab?.hq_syndicate_lab?.benches || []).filter((b: any) => b?.productId && Number(b.end || 0) <= nowSec).length;
  if (readyHqLab > 0) {
    push({
      id: "ready_hq_syndicate_lab",
      roomId: "generator_sobolo",
      label: readyHqLab > 1 ? `${readyHqLab} HQ Batches Ready` : "HQ Batch Ready",
      detail: "Claim at HQ Syndicate Lab",
      count: readyHqLab,
      accent: "emerald",
      actionKind: "tab",
      target: "hq_syndicate_lab",
    });
  }
  const stash = getCombinedStashSummary(player);
  if (stash.totalCount > 0) {
    push({
      id: "ready_smuggle_stash",
      roomId: "getaway_garage",
      label: `${stash.totalCount} Stash Ready`,
      detail: `Smuggle est. ${cedi(stash.totalCount * stash.unitPrice)}`,
      count: stash.totalCount,
      accent: "emerald",
      actionKind: "smuggle",
    });
  }
  const readyRobberies = (player.robberies || []).filter((r: any) => r?.status === "active" && Number(r.end || 0) <= nowSec).length;
  if (readyRobberies > 0) {
    push({
      id: "ready_robberies",
      roomId: "wiretap_lab",
      label: readyRobberies > 1 ? `${readyRobberies} Robberies Done` : "Robbery Done",
      detail: "Claim at Assassins School",
      count: readyRobberies,
      accent: "emerald",
      actionKind: "tab",
      target: "robbery",
    });
  }
  const churchMeta = player.side_businesses?.church;
  const readyChurch = (churchMeta?.sanctuaries || []).filter((s: any) => s?.serviceId && Number(s.end || 0) <= nowSec).length;
  if (readyChurch > 0) {
    push({id: "ready_church", roomId: "front_ops", label: `${readyChurch} Church Ready`, detail: "Collect Mega Church offerings", count: readyChurch, accent: "amber", actionKind: "more", target: "church",});
  }
  const streamMeta = player.side_businesses?.streaming;
  const readyStream = (streamMeta?.studios || []).filter((s: any) => s?.formatId && Number(s.end || 0) <= nowSec).length;
  if (readyStream > 0) {
    push({id: "ready_stream", roomId: "front_ops", label: `${readyStream} Stream Ready`, detail: "Claim Live Studio payout", count: readyStream, accent: "cyan", actionKind: "more", target: "streaming",});
  }
  const readyStrapBench = (player.facility_sites?.workshop?.strap_forge?.benches || []).filter((b: any) => (b?.productId || b?.weaponId) && Number(b.end || 0) <= nowSec).length;
  const readyLegacyHqForge = (player.hq_forge_slots || []).filter((s: any) => s?.upgradeId && Number(s.end || 0) <= nowSec).length;
  const readyStrapTotal = readyStrapBench + readyLegacyHqForge;
  if (readyStrapTotal > 0) {
    push({
      id: "ready_hq_forge_upgrades",
      roomId: "tactical_armory",
      label: readyStrapTotal > 1 ? `${readyStrapTotal} Upgrade Kits Ready` : "Upgrade Kit Ready",
      detail: "Claim forged weapon kit in Strap Room Forge",
      count: readyStrapTotal,
      accent: "amber",
      actionKind: "tab",
      target: "strap_forge",
    });
  }
  const burnerMeta = player.side_businesses?.burner_den;
  const readyBurner = (burnerMeta?.hubs || []).filter((h: any) => h?.opId && Number(h.end || 0) <= nowSec).length;
  if (readyBurner > 0) {
    push({id: "ready_burner_den", roomId: "wiretap_lab", label: "Burner Scam Ready", detail: "Collect Burner Den scam wire", count: readyBurner, accent: "cyan", actionKind: "more", target: "burner_den",});
  }
  const cyberMeta = player.side_businesses?.cyberfraud;
  const readyCyber = (cyberMeta?.hubs || []).filter((h: any) => h?.opId && Number(h.end || 0) <= nowSec).length;
  if (readyCyber > 0) {
    push({id: "ready_cyber", roomId: "wiretap_lab", label: `${readyCyber} Cyber Ops Ready`, detail: "Collect Cyber Scam wire", count: readyCyber, accent: "cyan", actionKind: "more", target: "cyberfraud",});
  }
  const assassinMeta = player.side_businesses?.assassins_school;
  const readyCells = (assassinMeta?.cells || []).filter((c: any) => c?.contractId && Number(c.end || 0) <= nowSec).length;
  if (readyCells > 0) {
    push({
      id: "ready_assassin_cells",
      roomId: "wiretap_lab",
      label: `${readyCells} Contracts Ready`,
      detail: "Claim Assassin cell payouts",
      count: readyCells,
      accent: "emerald",
      actionKind: "tab",
      target: "robbery",
    });
  }
  const injuredCrew = (player.crew || []).filter((c: any) => c && (c.injury || Number(c.injured_until || 0) > nowSec)).length;
  if (injuredCrew > 0) {
    push({
      id: "injured_crew",
      roomId: "bathroom_bay",
      label: injuredCrew > 1 ? `${injuredCrew} Crew Injured` : "1 Crew Injured",
      detail: "Treat at Underground Clinic",
      count: injuredCrew,
      accent: "red",
      urgent: true,
      actionKind: "more",
      target: "medical",
    });
  }
  if (player.daily && !player.daily.login_claimed) {
    push({id: "daily_reward", roomId: "bunk_quarters", label: "Daily Bonus Ready", detail: "Claim login streak clean cash", count: 1, accent: "amber", actionKind: "more", target: "daily",});
  }
  if (Number(player.heat || 0) >= 65) {
    push({id: "high_heat", roomId: "armored_gatehouse", label: `High Heat (${Math.round(Number(player.heat || 0))})`, detail: "Bribe precinct to cool down", count: 1, accent: "amber", actionKind: "more", target: "heat",});
  }
  for (const id of ALL_ROOM_IDS) {
    const b = byRoom[id];
    if (b.items.length > 0) {
      if (b.urgent) {b.badgeText = b.items[0].label.toUpperCase();} else if (b.items.length === 1) {b.badgeText = `★ ${b.items[0].label.toUpperCase()}`;} else {b.badgeText = `★ ${b.items.length} READY`;}
    }
  }
  items.sort((a, b) => Number(Boolean(b.urgent)) - Number(Boolean(a.urgent)));
  return {items, byRoom, totalReadyCount: items.length, urgentCount: items.filter((i) => i.urgent).length,};
}
