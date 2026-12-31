export type GlobalCityEventTone = "good" | "warn" | "danger";
export type GlobalCityEventAudio = "siren" | "horn" | "harbour";
export interface GlobalCityEventDef {
  id: string;
  name: string;
  shortLabel: string;
  desc: string;
  tone: GlobalCityEventTone;
  audio: GlobalCityEventAudio;
  durationSec: number;
  incomeMult: number;
  riskMult: number;
  heistRiskShift: number;
  frontDurMult: number;
}
export interface ActiveGlobalCityEvent {
  id: string;
  name: string;
  shortLabel: string;
  desc: string;
  tone: GlobalCityEventTone;
  audio: GlobalCityEventAudio;
  startedAt: number;
  endsAt: number;
  incomeMult: number;
  riskMult: number;
  heistRiskShift: number;
  frontDurMult: number;
}
export interface GlobalCityEventMods {
  incomeMult: number;
  riskMult: number;
  heistRiskShift: number;
  frontDurMult: number;
}
export interface DerivedGlobalCityEvent extends ActiveGlobalCityEvent {
  remainingSec: number;
}
export const NEUTRAL_GLOBAL_MODS: GlobalCityEventMods = {incomeMult: 1, riskMult: 1, heistRiskShift: 0, frontDurMult: 1,};
export const GLOBAL_CITY_EVENTS: GlobalCityEventDef[] = [
  {
    id: "police_crackdown",
    name: "Police Crackdown",
    shortLabel: "CRACKDOWN",
    desc: "Heavy taskforce checkpoints across Osu & High Street. Street cash slows while heat and rival risk surge.",
    tone: "danger",
    audio: "siren",
    durationSec: 120,
    incomeMult: 0.8,
    riskMult: 1.55,
    heistRiskShift: -8,
    frontDurMult: 1.25,
  },
  {
    id: "festival_day",
    name: "Festival Day",
    shortLabel: "FESTIVAL",
    desc: "Homowo street parade floods Downtown Accra with spending crowds and distracts patrols.",
    tone: "good",
    audio: "horn",
    durationSec: 135,
    incomeMult: 1.4,
    riskMult: 0.75,
    heistRiskShift: 5,
    frontDurMult: 0.85,
  },
  {
    id: "harbour_boom",
    name: "Harbour Freight Boom",
    shortLabel: "PORT BOOM",
    desc: "Container ships berth early at Jamestown Wharf — hustles and fronts clear volume faster with slightly warmer scrutiny.",
    tone: "good",
    audio: "harbour",
    durationSec: 120,
    incomeMult: 1.3,
    riskMult: 1.15,
    heistRiskShift: 0,
    frontDurMult: 0.8,
  },
  {
    id: "grid_blackout",
    name: "Grid Blackout (Dumsor)",
    shortLabel: "BLACKOUT",
    desc: "City grid goes dark across districts. Street foot traffic dips, cameras fail for heist crews, and risk creeps up.",
    tone: "warn",
    audio: "siren",
    durationSec: 110,
    incomeMult: 0.85,
    riskMult: 1.25,
    heistRiskShift: 8,
    frontDurMult: 1.15,
  },
  {
    id: "diplomatic_lockdown",
    name: "AU Diplomatic Lockdown",
    shortLabel: "LOCKDOWN",
    desc: "Armored convoys sweep Independence Avenue. High heat penalties and tightened vault security.",
    tone: "danger",
    audio: "siren",
    durationSec: 105,
    incomeMult: 0.9,
    riskMult: 1.4,
    heistRiskShift: -6,
    frontDurMult: 1.2,
  },
  {
    id: "night_market",
    name: "Night Market Surge",
    shortLabel: "NIGHT MARKET",
    desc: "Osu Night Market & roadside grills pack the avenues with cash buyers and low patrol presence.",
    tone: "good",
    audio: "horn",
    durationSec: 140,
    incomeMult: 1.35,
    riskMult: 0.9,
    heistRiskShift: 3,
    frontDurMult: 0.9,
  },
  {
    id: "double_income_day",
    name: "Double Income Day",
    shortLabel: "2X INCOME DAY",
    desc: "Accra commercial boom! All hustles and street enterprises pay out 2.0x cash with brisk front turnover.",
    tone: "good",
    audio: "horn",
    durationSec: 135,
    incomeMult: 2.0,
    riskMult: 1.0,
    heistRiskShift: 0,
    frontDurMult: 0.85,
  },
  {
    id: "faction_war_alert",
    name: "Faction War Alert",
    shortLabel: "FACTION WAR",
    desc: "Rival syndicates clash across commercial corridors! Heat and raid tension spike citywide.",
    tone: "danger",
    audio: "siren",
    durationSec: 120,
    incomeMult: 0.9,
    riskMult: 1.45,
    heistRiskShift: -6,
    frontDurMult: 1.15,
  },
  {
    id: "prophetic_revival",
    name: "Jesus Is Coming Revival",
    shortLabel: "REVIVAL NIGHT",
    desc: "Open-air gospel crusade sweeps Accra billboards & streets — calm patrols and lowered street risk.",
    tone: "good",
    audio: "horn",
    durationSec: 125,
    incomeMult: 1.15,
    riskMult: 0.7,
    heistRiskShift: 4,
    frontDurMult: 0.95,
  },
];
export const GLOBAL_CITY_EVENT_MAP: Record<string, GlobalCityEventDef> = Object.fromEntries(GLOBAL_CITY_EVENTS.map((ev) => [ev.id, ev]));
export function activeGlobalCityEvent(p: any, now: number): ActiveGlobalCityEvent | null {
  const ev = p?.global_city_event;
  if (!ev || typeof ev !== "object") return null;
  if (!Number.isFinite(ev.endsAt) || now >= ev.endsAt) return null;
  return ev as ActiveGlobalCityEvent;
}
export function globalCityMods(p: any, now: number): GlobalCityEventMods {
  const ev = activeGlobalCityEvent(p, now);
  if (!ev) return NEUTRAL_GLOBAL_MODS;
  return {
    incomeMult: Number.isFinite(ev.incomeMult) ? ev.incomeMult : 1,
    riskMult: Number.isFinite(ev.riskMult) ? ev.riskMult : 1,
    heistRiskShift: Number.isFinite(ev.heistRiskShift) ? ev.heistRiskShift : 0,
    frontDurMult: Number.isFinite(ev.frontDurMult) ? ev.frontDurMult : 1,
  };
}
export function derivedGlobalCityEvent(p: any, now: number): DerivedGlobalCityEvent | null {
  const ev = activeGlobalCityEvent(p, now);
  if (!ev) return null;
  return {...ev, remainingSec: Math.max(0, Math.ceil(ev.endsAt - now)),};
}
function makeActiveEvent(def: GlobalCityEventDef, now: number): ActiveGlobalCityEvent {
  return {
    id: def.id,
    name: def.name,
    shortLabel: def.shortLabel,
    desc: def.desc,
    tone: def.tone,
    audio: def.audio,
    startedAt: now,
    endsAt: now + def.durationSec,
    incomeMult: def.incomeMult,
    riskMult: def.riskMult,
    heistRiskShift: def.heistRiskShift,
    frontDurMult: def.frontDurMult,
  };
}
export function forceGlobalCityEvent(p: any, eventId: string | undefined, now: number, rnd: () => number = Math.random): ActiveGlobalCityEvent {
  const def = (eventId && GLOBAL_CITY_EVENT_MAP[eventId]) || GLOBAL_CITY_EVENTS[Math.floor(rnd() * GLOBAL_CITY_EVENTS.length)];
  const active = makeActiveEvent(def, now);
  p.global_city_event = active;
  p.global_city_event_next_check = active.endsAt + 180 + Math.floor(rnd() * 180);
  if (Array.isArray(p.log)) {
    p.log.unshift({t: now, msg: `CITY EVENT: ${active.name} (${Math.round(def.durationSec)}s) — ${active.desc}`, kind: active.tone === "good" ? "good" : active.tone === "danger" ? "bad" : "info",});
  }
  return active;
}
export function clearGlobalCityEvent(p: any, now: number): void {p.global_city_event = null; p.global_city_event_next_check = now + 180;}
export function evaluateGlobalCityEvents(p: any, now: number, rnd: () => number = Math.random): ActiveGlobalCityEvent | null {
  if (!p || typeof p !== "object") return null;
  const existing = p.global_city_event;
  if (existing) {
    if (Number.isFinite(existing.endsAt) && now < existing.endsAt) {return existing as ActiveGlobalCityEvent;}
    p.global_city_event = null;
    if (!p.global_city_event_next_check || p.global_city_event_next_check <= now) {p.global_city_event_next_check = now + 210 + Math.floor(rnd() * 210);}
    return null;
  }
  if (!p.first_business_claimed || (p.level || 1) < 2) {p.global_city_event_next_check = now + 180; return null;}
  if (!Number.isFinite(p.global_city_event_next_check) || p.global_city_event_next_check <= 0) {p.global_city_event_next_check = now + 90 + Math.floor(rnd() * 90); return null;}
  if (now < p.global_city_event_next_check) {return null;}
  p.global_city_event_next_check = now + 180 + Math.floor(rnd() * 180);
  if (rnd() < 0.45) {return forceGlobalCityEvent(p, undefined, now, rnd);}
  return null;
}
