import { computeCompoundReadyOps } from "../components/compound/compoundOpsHub";
import { cedi, dur } from "./fmt";
export type ReadyOpCategory = "alerts" | "daily" | "ops";
export type ReadyOpAccent = "red" | "amber" | "emerald" | "cyan" | "gold";
export type GlobalReadyOpAction =
  | { type: "daily_claim" }
  | { type: "contract_claim"; idx: number }
  | { type: "collect_all_fronts" }
  | { type: "collect_batches"; batchIds: string[] }
  | { type: "tab"; tab: string }
  | { type: "more"; moreTab: string }
  | { type: "defend_raid" }
  | { type: "defend_turf"; rivalId: string; label: string; power: number; isReclaim?: boolean };
export interface GlobalReadyOpItem {
  id: string;
  category: ReadyOpCategory;
  label: string;
  detail: string;
  count: number;
  accent: ReadyOpAccent;
  urgent?: boolean;
  actionLabel: string;
  action: GlobalReadyOpAction;
}
export interface GlobalReadyOpsSummary {
  items: GlobalReadyOpItem[];
  counts: {total: number; alerts: number; daily: number; ops: number;};
  urgentCount: number;
}
export function collectGlobalReadyOps(player: any, derived: any, nowSec: number): GlobalReadyOpsSummary {
  const safeNow = Number.isFinite(nowSec) ? nowSec : Math.floor(Date.now() / 1000);
  const items: GlobalReadyOpItem[] = [];
  if (!player) {return {items, counts: { total: 0, alerts: 0, daily: 0, ops: 0 }, urgentCount: 0,};}
  const compound = computeCompoundReadyOps(player, safeNow);
  const territoryAlerts = derived?.territory_alerts || {incoming_raid: null, seized_assets: [], encroaching_threats: [], active_truces: [], urgent_count: 0,};
  if (!player.first_business_claimed) {
    items.push({
      id: "starter_free_plot",
      category: "ops",
      label: "Claim Your Free Turf Plot #1",
      detail: "Unlock your starter Okada Hustle for free to ignite cash flow",
      count: 1,
      accent: "gold",
      urgent: true,
      actionLabel: "Claim Free",
      action: { type: "tab", tab: "hustle_plots" },
    });
  }
  if (player.raid && Number(player.raid.resolve_at || 0) > 0) {
    const left = Math.max(0, Math.round(Number(player.raid.resolve_at || 0) - safeNow));
    items.push({
      id: "alert_incoming_raid",
      category: "alerts",
      label: `Compound Raid · ${territoryAlerts.incoming_raid?.rivalName || "Rival Crew"}`,
      detail: `Breach impact in ${dur(left)} · Defend perimeter in Tactical Arena`,
      count: 1,
      accent: "red",
      urgent: true,
      actionLabel: "Defend",
      action: { type: "defend_raid" },
    });
  }
  const activeCrises = (player.heists || []).reduce((acc: number, h: any) => {
    if (safeNow >= Number(h?.end || 0)) return acc;
    const cnt = (h?.events || []).filter((ev: any) => ev && !ev.resolved && safeNow >= Number(ev.trigger_at || 0) && safeNow < Number(ev.expires_at || 0)).length;
    return acc + cnt;
  }, 0);
  if (activeCrises > 0) {
    items.push({
      id: "alert_heist_crisis",
      category: "alerts",
      label: activeCrises > 1 ? `${activeCrises} Active Heist Crises` : "Active Heist Crisis",
      detail: "Crew waiting on emergency call or tactical ambush",
      count: activeCrises,
      accent: "red",
      urgent: true,
      actionLabel: "Resolve",
      action: { type: "tab", tab: "heists" },
    });
  }
  for (const seized of territoryAlerts.seized_assets || []) {
    const label = seized.name || seized.id || "Turf Asset";
    const power = Number(derived?.rival_powers?.[seized.rivalId] || 100);
    items.push({
      id: `alert_seized_${seized.id || seized.key}`,
      category: "alerts",
      label: `Seized Turf · ${label}`,
      detail: `Held by ${seized.rivalName} · Reclaim via Tactical Arena`,
      count: 1,
      accent: "red",
      urgent: true,
      actionLabel: "Reclaim",
      action: {type: "defend_turf", rivalId: seized.rivalId, label, power, isReclaim: true,},
    });
  }
  for (const threat of territoryAlerts.encroaching_threats || []) {
    items.push({
      id: `alert_threat_${threat.rivalId}`,
      category: "alerts",
      label: `Border Threat · ${threat.rivalName}`,
      detail: `Grudge ${Math.round(Number(threat.grudge || 0))}/100 · Push back or negotiate truce`,
      count: 1,
      accent: "amber",
      urgent: true,
      actionLabel: "Skirmish",
      action: {type: "defend_turf", rivalId: threat.rivalId, label: threat.rivalName, power: Number(threat.rivalPower || 85), isReclaim: false,},
    });
  }
  const injuredCrew = (player.crew || []).filter((c: any) => c && (c.injury || Number(c.injured_until || 0) > safeNow)).length;
  if (injuredCrew > 0) {
    items.push({
      id: "alert_injured_crew",
      category: "alerts",
      label: injuredCrew > 1 ? `${injuredCrew} Crew in Clinic` : "1 Operative in Clinic",
      detail: "Accelerate trauma recovery or pay bail at Medical",
      count: injuredCrew,
      accent: "red",
      urgent: true,
      actionLabel: "Clinic",
      action: { type: "more", moreTab: "medical" },
    });
  }
  if (Number(player.heat || 0) >= 65) {
    items.push({
      id: "alert_high_heat",
      category: "alerts",
      label: `High Wanted Heat (${Math.round(Number(player.heat || 0))}%)`,
      detail: "Bribe precinct or go to ground before a police sweep",
      count: 1,
      accent: "amber",
      urgent: Number(player.heat || 0) >= 85,
      actionLabel: "Cool Down",
      action: { type: "more", moreTab: "heat" },
    });
  }
  if (player.daily && !player.daily.login_claimed) {
    const streakDay = Number(player.streak?.count || 0) + 1;
    const rewardEst = Number(derived?.scaled?.daily || Math.max(100 * streakDay, 250));
    items.push({
      id: "daily_login_claim",
      category: "daily",
      label: `Day ${streakDay} Login Bonus`,
      detail: `Claim ${cedi(rewardEst)} dirty + 50 Season Pass XP`,
      count: 1,
      accent: "gold",
      actionLabel: "Claim",
      action: { type: "daily_claim" },
    });
  }
  const contracts = Array.isArray(player.daily?.contracts) ? player.daily.contracts : [];
  for (const c of contracts) {
    if (!c || c.claimed) continue;
    if (Number(c.progress || 0) >= Number(c.target || 1)) {
      items.push({
        id: `daily_contract_${c.idx}`,
        category: "daily",
        label: `Contract Ready · ${c.label}`,
        detail: `Claim +${cedi(Number(c.reward_clean || 0))} reward`,
        count: 1,
        accent: "emerald",
        actionLabel: "Claim",
        action: { type: "contract_claim", idx: Number(c.idx) },
      });
    }
  }
  const activeLaunder = Array.isArray(derived?.active_launder_syndicates) ? derived.active_launder_syndicates : [];
  const launderMap = derived?.rival_launder || {};
  const availableLaunderCount = activeLaunder.filter((rid: string) => {const info = launderMap[rid]; return info ? !info.usedToday : true;}).length;
  if (availableLaunderCount > 0) {
    items.push({
      id: "daily_rival_launder",
      category: "daily",
      label: `${availableLaunderCount} Syndicate Launder Drop${availableLaunderCount > 1 ? "s" : ""}`,
      detail: "Wash dirty cash through today's rotating syndicates",
      count: availableLaunderCount,
      accent: "cyan",
      actionLabel: "War Room",
      action: { type: "more", moreTab: "rivals" },
    });
  }
  if (Number(player.skill_points || 0) > 0) {
    const pts = Number(player.skill_points || 0);
    items.push({
      id: "daily_skill_points",
      category: "daily",
      label: `${pts} Unspent Skill Point${pts > 1 ? "s" : ""}`,
      detail: "Unlock boss perks and passive syndicate bonuses",
      count: pts,
      accent: "gold",
      actionLabel: "Skills",
      action: { type: "more", moreTab: "skills" },
    });
  }
  const hasHiredSpecialist = Object.values(player.v3_skill_tree?.branches || {}).some(
    (b: any) => Array.isArray(b?.nodes) && b.nodes.some((n: any) => n && n !== "empty")
  );
  if (player.first_business_claimed && !hasHiredSpecialist && Number(player.clean || 0) >= 3600) {
    items.push({
      id: "starter_first_specialist",
      category: "ops",
      label: "Hire Your 1st Boss Specialist",
      detail: "Your 24-node Skill Tree is open · Hire Herb Botanist or Vault Keeper",
      count: 1,
      accent: "gold",
      actionLabel: "Skill Tree",
      action: { type: "more", moreTab: "skills" },
    });
  }
  const readyBatchIds = (player.batches || []) .filter((b: any) => b && Number(b.end || 0) <= safeNow && b.id) .map((b: any) => String(b.id));
  if (readyBatchIds.length > 0) {
    items.push({
      id: "ops_ready_batches",
      category: "ops",
      label: readyBatchIds.length > 1 ? `${readyBatchIds.length} Wash Batches Ready` : "Wash Batch Ready",
      detail: "Collect clean laundered cedis from completed washes",
      count: readyBatchIds.length,
      accent: "emerald",
      actionLabel: "Collect",
      action: { type: "collect_batches", batchIds: readyBatchIds },
    });
  }
  const skipCompoundIds = new Set(["raid_alert", "heist_crisis", "injured_crew", "daily_reward", "high_heat", "ready_batches",]);
  for (const ci of compound.items) {
    if (skipCompoundIds.has(ci.id)) continue;
    let action: GlobalReadyOpAction = { type: "tab", tab: "empire" };
    let actionLabel = "Open";
    if (ci.id === "ready_front_cash") {action = { type: "collect_all_fronts" }; actionLabel = "Collect";} else if (ci.actionKind === "tab" && ci.target) {action = { type: "tab", tab: ci.target };} else if (ci.actionKind === "more" && ci.target) {action = { type: "more", moreTab: ci.target };} else if (ci.actionKind === "fronts") {action = { type: "tab", tab: "hustle_plots" };} else if (ci.actionKind === "facilities") {action = { type: "more", moreTab: "mansion" };} else if (ci.actionKind === "smuggle") {action = { type: "tab", tab: "crew_ops" };}
    items.push({id: `ops_${ci.id}`, category: "ops", label: ci.label, detail: ci.detail, count: Number(ci.count || 1), accent: ci.accent || "emerald", urgent: ci.urgent, actionLabel, action,});
  }
  const alertsCount = items.filter((i) => i.category === "alerts").length;
  const dailyCount = items.filter((i) => i.category === "daily").length;
  const opsCount = items.filter((i) => i.category === "ops").length;
  const urgentCount = items.filter((i) => i.urgent).length;
  return {items, counts: {total: items.length, alerts: alertsCount, daily: dailyCount, ops: opsCount,}, urgentCount,};
}
