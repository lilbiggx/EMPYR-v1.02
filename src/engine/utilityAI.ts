export type MansionActivityId =
  | "gym"
  | "lounge"
  | "armory"
  | "kitchen"
  | "bar"
  | "balcony"
  | "memorial";

export interface CrewNeedState {
  energy: number; // 0..100
  morale: number; // 0..100
  sharpness: number; // 0..100
}

export interface MansionCrewAgent {
  crewId: string;
  name: string;
  arch: string;
  needs: CrewNeedState;
  activity: MansionActivityId;
  activityLabel: string;
  banter: string;
  pos: { x: number; z: number };
  updatedAt: number;
}

interface StationDef {
  id: MansionActivityId;
  label: string;
  pos: { x: number; z: number };
  restores: keyof CrewNeedState;
  preferredArch?: string;
  banterPool: string[];
}

export const MANSION_UTILITY_STATIONS: StationDef[] = [
  {
    id: "gym",
    label: "Boxing Ring",
    pos: { x: -5.4, z: -2.8 },
    restores: "sharpness",
    preferredArch: "enforcer",
    banterPool: [
      "Chale, heavy bag no go survive today!",
      "Area Don boys better stay their lane.",
      "Hands sharp, chin tucked — ready for war.",
    ],
  },
  {
    id: "armory",
    label: "Tactical Armory",
    pos: { x: -4.2, z: 3.1 },
    restores: "sharpness",
    preferredArch: "infiltrator",
    banterPool: [
      "Oiling the barrels before the next score.",
      "Every clip accounted for, Boss.",
      "Clean steel, zero jam on the highway.",
    ],
  },
  {
    id: "lounge",
    label: "Syndicate Lounge",
    pos: { x: 1.2, z: -1.4 },
    restores: "energy",
    preferredArch: "hacker",
    banterPool: [
      "Scanning Obuasi police band while I rest.",
      "Small breather before the night shift.",
      "Wifi steady, burner nodes green.",
    ],
  },
  {
    id: "kitchen",
    label: "Jollof Kitchen",
    pos: { x: 4.8, z: -2.6 },
    restores: "energy",
    banterPool: [
      "Smoky party jollof recharging the whole squad!",
      "Kelewele and sobolo — real Obuasi fuel.",
      "Nobody runs a heist on an empty stomach.",
    ],
  },
  {
    id: "bar",
    label: "Courtyard Bar",
    pos: { x: 5.2, z: 2.9 },
    restores: "morale",
    preferredArch: "driver",
    banterPool: [
      "Toasting to clean cedis and zero sirens.",
      "Detty vibe tonight, Boss!",
      "Engines warm, spirits high.",
    ],
  },
  {
    id: "balcony",
    label: "Overlook Balcony",
    pos: { x: 0.4, z: 5.4 },
    restores: "morale",
    banterPool: [
      "Obuasi lights looking quiet from up here.",
      "Watching the main junction for rival scouts.",
      "Whole turf knows who runs this ridge.",
    ],
  },
  {
    id: "memorial",
    label: "Fallen Memorial Wall",
    pos: { x: -0.2, z: -6.2 },
    restores: "morale",
    banterPool: [
      "Pouring libation for the fallen ones.",
      "We never forget who paid the price for EMPYR.",
      "Vengeance stays etched in gold.",
    ],
  },
];

/**
 * Returns unassigned, healthy, non-imprisoned crew physically present in the Mansion Compound.
 * Crew deployed on Heists, Fronts, Hustles, Facilities, Clinic, or locked in Nsawam Prison are absent.
 */
export function getUnassignedMansionCrew(player: any, nowSec: number): any[] {
  const crew = Array.isArray(player?.crew) ? player.crew : [];
  if (crew.length === 0) return [];

  const busyIds = new Set<string>();
  Object.values(player?.front_assign || {}).forEach((cid) => cid && busyIds.add(String(cid)));
  Object.values(player?.hustle_assign || {}).forEach((cid) => cid && busyIds.add(String(cid)));
  Object.values(player?.hustle_managers || {}).forEach(
    (ids) => Array.isArray(ids) && ids.forEach((cid) => cid && busyIds.add(String(cid)))
  );
  Object.values(player?.plot_hustle_managers || {}).forEach(
    (ids) => Array.isArray(ids) && ids.forEach((cid) => cid && busyIds.add(String(cid)))
  );
  Object.values(player?.facility_assign || {}).forEach(
    (ids) => Array.isArray(ids) && ids.forEach((cid) => cid && busyIds.add(String(cid)))
  );
  (Array.isArray(player?.heists) ? player.heists : []).forEach((h: any) => {
    if (Array.isArray(h?.crew)) h.crew.forEach((cid: any) => cid && busyIds.add(String(cid)));
    if (h?.sel && typeof h.sel === "object") Object.values(h.sel).forEach((cid) => cid && busyIds.add(String(cid)));
  });

  return crew.filter((c: any) => {
    if (!c || !c.id) return false;
    if (c.assign) return false;
    if (busyIds.has(String(c.id))) return false;
    if (c.status === "prison_nsawam" || c.status === "kia" || c.status === "kidnapped") return false;
    if (c.injury || Number(c.injured_until || 0) > nowSec) return false;
    return true;
  });
}

function clampNeed(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v * 10) / 10));
}

function pickBestFreeStation(
  agent: MansionCrewAgent,
  occupied: Set<MansionActivityId>,
  hasFallenMemorial: boolean,
  rng: () => number
): StationDef {
  const candidates = MANSION_UTILITY_STATIONS.filter(
    (st) => !occupied.has(st.id) && (st.id !== "memorial" || hasFallenMemorial)
  );
  const pool = candidates.length > 0 ? candidates : MANSION_UTILITY_STATIONS;

  let best = pool[0];
  let bestScore = -Infinity;
  for (const st of pool) {
    const deficit = 100 - agent.needs[st.restores];
    const archBonus = st.preferredArch && st.preferredArch === agent.arch.toLowerCase() ? 14 : 0;
    const memorialBonus = st.id === "memorial" && hasFallenMemorial ? 18 : 0;
    const score = deficit + archBonus + memorialBonus + rng() * 12;
    if (score > bestScore) {
      bestScore = score;
      best = st;
    }
  }
  return best;
}

/**
 * Steps the Mansion Utility AI with decaying needs, single-occupancy station selection,
 * and fresh Ghanaian Pidgin/English banter bubbles.
 */
export function stepMansionUtilityAI(
  prevAgents: MansionCrewAgent[],
  unassignedCrew: any[],
  dtSec: number,
  opts?: { hasFallenMemorial?: boolean; nowMs?: number; rng?: () => number }
): MansionCrewAgent[] {
  const rng = opts?.rng || Math.random;
  const nowMs = opts?.nowMs ?? Date.now();
  const hasMemorial = Boolean(opts?.hasFallenMemorial);
  const safeDt = Math.max(0, Math.min(300, Number(dtSec || 0)));

  const prevById = new Map<string, MansionCrewAgent>();
  for (const a of prevAgents || []) prevById.set(a.crewId, a);

  const occupied = new Set<MansionActivityId>();
  const nextAgents: MansionCrewAgent[] = [];

  for (const c of unassignedCrew) {
    const id = String(c.id);
    const existing = prevById.get(id);
    const baseNeeds: CrewNeedState = existing
      ? {
          energy: clampNeed(existing.needs.energy - safeDt * 0.45),
          morale: clampNeed(existing.needs.morale - safeDt * 0.3),
          sharpness: clampNeed(existing.needs.sharpness - safeDt * 0.35),
        }
      : {
          energy: 55 + Math.floor(rng() * 35),
          morale: Math.max(30, Math.min(100, Number(c.morale ?? 75))),
          sharpness: 50 + Math.floor(rng() * 40),
        };

    const draftAgent: MansionCrewAgent = {
      crewId: id,
      name: String(c.name || "Soldier"),
      arch: String(c.arch || "enforcer"),
      needs: baseNeeds,
      activity: existing?.activity || "lounge",
      activityLabel: existing?.activityLabel || "Syndicate Lounge",
      banter: existing?.banter || "Keeping watch over the compound.",
      pos: existing?.pos || { x: 0, z: 0 },
      updatedAt: nowMs,
    };

    const currentStation = MANSION_UTILITY_STATIONS.find((s) => s.id === draftAgent.activity);
    const needsSwitch =
      !existing ||
      !currentStation ||
      occupied.has(currentStation.id) ||
      draftAgent.needs[currentStation.restores] >= 92 ||
      Math.min(draftAgent.needs.energy, draftAgent.needs.morale, draftAgent.needs.sharpness) < 35;

    const chosen = needsSwitch
      ? pickBestFreeStation(draftAgent, occupied, hasMemorial, rng)
      : currentStation;

    occupied.add(chosen.id);

    // Restore the active station's target need
    const restoredNeeds: CrewNeedState = {
      ...draftAgent.needs,
      [chosen.restores]: clampNeed(draftAgent.needs[chosen.restores] + safeDt * 1.4),
    };

    const banter =
      needsSwitch || !existing?.banter
        ? chosen.banterPool[Math.floor(rng() * chosen.banterPool.length)]
        : existing.banter;

    nextAgents.push({
      ...draftAgent,
      needs: restoredNeeds,
      activity: chosen.id,
      activityLabel: chosen.label,
      banter,
      pos: { ...chosen.pos },
      updatedAt: nowMs,
    });
  }

  return nextAgents;
}
