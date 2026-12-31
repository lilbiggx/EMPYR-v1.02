import type { VoxelLook } from "./operationCompoundData";

export type CompoundVisitorKind = "customer" | "delivery" | "scout" | "police";

export interface CompoundVisitorDef {
  id: string;
  slotKey: string;
  kind: CompoundVisitorKind;
  name: string;
  badge: string;
  role: string;
  activity: string;
  message: string;
  actionLabel: string;
  actionId: "serve_customer" | "accept_delivery" | "chase_scout" | "handle_patrol";
  accentColor: string;
  gender: "male" | "female";
  look: VoxelLook;
}

const VISIT_SLOT_SEC = 45;
export const RARE_VISITOR_DENOMINATOR = 666;
export const POLICE_VISITOR_DENOMINATOR = 180;

const CUSTOMER_POOL = [
  { name: "Auntie Akosua", gender: "female" as const, role: "VIP Buyer", look: { skin: "#6e4630", top: "#ec4899", pants: "#1f2937", shoes: "#09090b" } },
  { name: "Nana Kwame", gender: "male" as const, role: "Cash Customer", look: { skin: "#5c3824", top: "#f59e0b", pants: "#27272a", shoes: "#111827" } },
  { name: "Esi Mensah", gender: "female" as const, role: "Regular Client", look: { skin: "#7a4e36", top: "#10b981", pants: "#18181b", shoes: "#09090b" } },
];

const DELIVERY_POOL = [
  { name: "Kofi Courier", gender: "male" as const, role: "Supply Runner", look: { skin: "#613c26", top: "#0284c7", pants: "#334155", shoes: "#0f172a" } },
  { name: "Yaw Dispatch", gender: "male" as const, role: "Crate Drop", look: { skin: "#6b422a", top: "#ea580c", pants: "#1e293b", shoes: "#09090b" } },
];

const SCOUT_POOL = [
  { name: "Hooded Spotter", gender: "male" as const, role: "Rival Scout", look: { skin: "#5a3723", top: "#7f1d1d", pants: "#09090b", shoes: "#09090b" } },
  { name: "Street Watchman", gender: "male" as const, role: "Gang Lookout", look: { skin: "#68412b", top: "#991b1b", pants: "#18181b", shoes: "#09090b" } },
];

const POLICE_POOL = [
  { name: "Sgt. Boateng", gender: "male" as const, role: "Police Patrol", look: { skin: "#593826", top: "#1d4ed8", pants: "#0f172a", shoes: "#09090b" } },
  { name: "Insp. Tetteh", gender: "female" as const, role: "Unit Check", look: { skin: "#6c4530", top: "#1e40af", pants: "#111827", shoes: "#09090b" } },
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getActiveCompoundVisitor(opts: {
  opKey: string;
  nowSec: number;
  heat: number;
  maxGrudge?: number;
  visitCooldowns?: Record<string, number>;
}): CompoundVisitorDef | null {
  const { opKey, nowSec, heat, visitCooldowns } = opts;
  const slot = Math.floor(nowSec / VISIT_SLOT_SEC);
  const slotKey = `${opKey}:${slot}`;
  if (visitCooldowns && Number(visitCooldowns[slotKey] || 0) > nowSec) {
    return null;
  }

  const h = hashSeed(`${opKey}_${slot}`);

  // All compound visitors are rare.
  // VIP (customer), Rival (scout), and Delivery each have an exact 1-in-666 chance per slot.
  // Police patrols are rare and only appear when heat >= 30.
  let kind: CompoundVisitorKind | null = null;
  if (heat >= 30 && hashSeed(`${opKey}_${slot}_police`) % POLICE_VISITOR_DENOMINATOR === 0) {
    kind = "police";
  } else if (hashSeed(`${opKey}_${slot}_rival`) % RARE_VISITOR_DENOMINATOR === 0) {
    kind = "scout";
  } else if (hashSeed(`${opKey}_${slot}_delivery`) % RARE_VISITOR_DENOMINATOR === 0) {
    kind = "delivery";
  } else if (hashSeed(`${opKey}_${slot}_vip`) % RARE_VISITOR_DENOMINATOR === 0) {
    kind = "customer";
  }

  if (!kind) {
    return null;
  }

  if (kind === "police") {
    const pick = POLICE_POOL[h % POLICE_POOL.length];
    return {
      id: `visitor_police_${slot}`,
      slotKey,
      kind,
      name: pick.name,
      badge: "Police",
      role: pick.role,
      activity: "Inspecting front gate",
      message: "Patrol dropped in checking permits. Slip a quiet tip to cool heat fast.",
      actionLabel: "Cool Patrol (−4 Heat)",
      actionId: "handle_patrol",
      accentColor: "#38BDF8",
      gender: pick.gender,
      look: pick.look,
    };
  }
  if (kind === "scout") {
    const pick = SCOUT_POOL[h % SCOUT_POOL.length];
    return {
      id: `visitor_scout_${slot}`,
      slotKey,
      kind,
      name: pick.name,
      badge: "Rival",
      role: pick.role,
      activity: "Scoping the yard",
      message: "Caught a rival lookout counting crates near the door. Chase them off for street face.",
      actionLabel: "Chase Off Scout",
      actionId: "chase_scout",
      accentColor: "#FB7185",
      gender: pick.gender,
      look: pick.look,
    };
  }
  if (kind === "delivery") {
    const pick = DELIVERY_POOL[h % DELIVERY_POOL.length];
    return {
      id: `visitor_delivery_${slot}`,
      slotKey,
      kind,
      name: pick.name,
      badge: "Delivery",
      role: pick.role,
      activity: "Unloading fresh crates",
      message: "Courier arrived with restock gear and spare parts. Sign for the drop to tune up.",
      actionLabel: "Receive Delivery",
      actionId: "accept_delivery",
      accentColor: "#FACC15",
      gender: pick.gender,
      look: pick.look,
    };
  }
  const pick = CUSTOMER_POOL[h % CUSTOMER_POOL.length];
  return {
    id: `visitor_customer_${slot}`,
    slotKey,
    kind,
    name: pick.name,
    badge: "VIP",
    role: pick.role,
    activity: "Waiting to pay cash",
    message: "Regular buyer came in ready to pay extra for quick counter service.",
    actionLabel: "Collect Cash Tip",
    actionId: "serve_customer",
    accentColor: "#34D399",
    gender: pick.gender,
    look: pick.look,
  };
}
