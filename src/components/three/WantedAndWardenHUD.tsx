import { useMemo } from "react";
import { Compass, Eye, KeyRound, MessageSquare, ShieldAlert, Siren, Star, X } from "lucide-react";
import type { GuardSuspicionSnapshot } from "./SecurityAndWardenAI";
export interface WantedAlertNotification {
  id: string;
  stars: number;
  siteId: string;
  siteName: string;
  siteKind: "factory" | "shop";
  guardLabel: string;
  reason: string;
  x: number;
  z: number;
  createdAt: number;
}
export type InsideQuestStatus = "locked" | "active" | "ready" | "completed";
export interface InsideInfoQuestDef {
  id: string;
  codename: string;
  title: string;
  targetKind: "factory" | "shop" | "container" | "wanted_2star";
  brief: string;
  objective: string;
  rewardText: string;
  unlockHint: string;
}
export const INSIDE_INFO_QUESTS: ReadonlyArray<InsideInfoQuestDef> = [
  {
    id: "spintex_ghost_shift",
    codename: "OPS // GHOST SHIFT",
    title: "Spintex Factory Ghost Shift",
    targetKind: "factory",
    brief: "Inmates on the Spintex transport detail leaked the midnight foreman keycode.",
    objective: "Tap & case any Chain Factory compound without getting busted—or outlast the patrol.",
    rewardText: "GH₵ 45,000 Stash Intel · -15% Heat",
    unlockHint: "Ask Warden Mensah about Factory & Convoy Schedules.",
  },
  {
    id: "osu_ledger_drop",
    codename: "OPS // LEDGER DROP",
    title: "Osu Syndicate Ledger Drop",
    targetKind: "shop",
    brief: "A corrupt clerk stashed rival protection ledgers behind the front awnings.",
    objective: "Tap & scout any Chain Shop Parade on the map to lift the ledger.",
    rewardText: "GH₵ 32,000 Clean Cut · +8 Turf Rep",
    unlockHint: "Trade intel with Warden Mensah about Syndicate Ledger Leaks.",
  },
  {
    id: "harbour_container_tip",
    codename: "OPS // PORT MANIFEST",
    title: "Bonded Container Yard Tip-Off",
    targetKind: "container",
    brief: "Customs seals on Container Row B are swapped every morning from Nsawam.",
    objective: "Inspect any Shipping Container Depot on the map to secure the manifest.",
    rewardText: "GH₵ 58,000 Contraband Cut",
    unlockHint: "Trade intel with Warden Mensah about Syndicate Ledger Leaks.",
  },
  {
    id: "armored_convoy_intel",
    codename: "OPS // ARMORED ESCORT",
    title: "Armored Convoy Diversion Code",
    targetKind: "wanted_2star",
    brief: "Warden Mensah holds the radio squelch frequency used when patrol dispatch hits 2★+.",
    objective: "Trigger a 2★+ Wanted alert in Factory or Shop zones, then claim the diversion cut.",
    rewardText: "GH₵ 85,000 Vault Cut · Instant Wanted Clear",
    unlockHint: "Ask Warden Mensah about Factory & Convoy Schedules.",
  },
];
const QUEST_STORAGE_KEY = "ge_prison_inside_quests_v1";
export type InsideQuestStateMap = Record<string, InsideQuestStatus>;
export function loadInsideInfoQuests(): InsideQuestStateMap {
  const initial: InsideQuestStateMap = {spintex_ghost_shift: "locked", osu_ledger_drop: "locked", harbour_container_tip: "locked", armored_convoy_intel: "locked",};
  if (typeof window === "undefined") return initial;
  try {
    const raw = window.localStorage.getItem(QUEST_STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {for (const q of INSIDE_INFO_QUESTS) {const val = parsed[q.id]; if (val === "locked" || val === "active" || val === "ready" || val === "completed") {initial[q.id] = val;}}}
  } catch {
    // ignore storage failures
  }
  return initial;
}
export function saveInsideInfoQuests(map: InsideQuestStateMap): void {
  if (typeof window === "undefined") return;
  try {window.localStorage.setItem(QUEST_STORAGE_KEY, JSON.stringify(map));} catch {
    // ignore storage failures
  }
}
export function GuardSuspicionBanner({suspicion,}: {suspicion: GuardSuspicionSnapshot | null;}) {
  if (!suspicion) return null;
  const pct = Math.min(100, Math.max(5, Math.round(suspicion.level * 100)));
  const isAlert = suspicion.state === "alerted";
  return (
    <div
      className={`comic-dark pointer-events-none mx-auto w-full max-w-xs rounded-xl border-2 px-3 py-1.5 shadow-[2px_2px_0_#16181D] transition-colors ${
        isAlert ? "border-red-500 bg-red-950/95 text-red-100" : "border-amber-400/80 bg-[#1A1E26]/95 text-amber-100"
      }`}
      data-testid="guard-suspicion-banner"
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-display uppercase tracking-wider font-bold">
        <span className="flex items-center gap-1.5 truncate">
          {isAlert ? (<Siren className="h-3.5 w-3.5 shrink-0 text-red-400" />) : (<Eye className="h-3.5 w-3.5 shrink-0 text-amber-400" />)}
          <span className="truncate">{isAlert ? `ALERTED · ${suspicion.guardLabel}` : `SUSPICIOUS · ${suspicion.siteName}`}</span>
        </span>
        <span className="font-mono text-[10px] shrink-0">{pct}%</span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800"><div className={`h-full transition-all duration-100 ${isAlert ? "bg-red-500" : "bg-amber-400"}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
export function WantedNotificationBanner({alert, currentStars, onFocusSite, onEvadeOneStar, onDismiss,}: {alert: WantedAlertNotification | null; currentStars: number; onFocusSite: (x: number, z: number) => void; onEvadeOneStar: () => void; onDismiss: () => void;}) {
  if (!alert) return null;
  const stars = Math.max(1, Math.min(5, currentStars || alert.stars));
  return (
    <div className="comic-dark pointer-events-auto mx-auto w-full max-w-sm rounded-2xl border-2 border-red-500/85 bg-[#1A1E26]/95 p-2.5 shadow-[3px_3px_0_#16181D]" data-testid="wanted-notification-banner" >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-red-500/70 bg-red-950 text-red-300"><Siren className="h-4 w-4" /></div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-display text-[11px] font-black uppercase tracking-wider text-red-300">WANTED LEVEL {stars}★</span>
              <span className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, idx) => (<Star key={idx} className={`h-3 w-3 ${idx < stars ? "fill-amber-400 text-amber-400" : "text-zinc-700"}`} />))}
              </span>
            </div>
            <div className="text-[10px] font-mono uppercase tracking-wide text-amber-300 truncate"> {alert.siteKind === "factory" ? "FACTORY SECURITY DISPATCH" : "SHOP PATROL ALERT"} · {alert.guardLabel} </div>
          </div>
        </div>
        <button type="button" onClick={onDismiss} className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100" title="Dismiss notification" ><X className="h-3.5 w-3.5" /></button>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onFocusSite(alert.x, alert.z)}
          className="btn-press flex items-center gap-1 rounded-lg border border-sky-500/60 bg-sky-950/85 px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider text-sky-200 hover:bg-sky-900"
        >
          <Compass className="h-3 w-3" />
          <span>Focus Site</span>
        </button>
        <button
          type="button"
          onClick={onEvadeOneStar}
          className="btn-press flex items-center gap-1 rounded-lg border border-emerald-500/60 bg-emerald-950/85 px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider text-emerald-200 hover:bg-emerald-900"
        >
          <ShieldAlert className="h-3 w-3" />
          <span>Lay Low (-1★)</span>
        </button>
      </div>
    </div>
  );
}
export function PrisonZoneWardenPill({isInsidePrisonZone, questMap, onOpenWarden, onFocusPrison,}: {isInsidePrisonZone: boolean; questMap: InsideQuestStateMap; onOpenWarden: () => void; onFocusPrison: () => void;}) {
  const counts = useMemo(() => {
    let active = 0;
    let ready = 0;
    let completed = 0;
    for (const q of INSIDE_INFO_QUESTS) {const st = questMap[q.id]; if (st === "active") active++; else if (st === "ready") ready++; else if (st === "completed") completed++;}
    return { active, ready, completed };
  }, [questMap]);
  if (isInsidePrisonZone) {
    return (
      <div
        className="comic-dark pointer-events-auto flex items-center justify-between gap-2 rounded-xl border-2 border-amber-400/85 bg-[#1A1E26]/95 px-3 py-2 shadow-[3px_3px_0_#16181D]"
        data-testid="prison-zone-warden-pill"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 border border-amber-400/70 text-amber-300"><KeyRound className="h-4 w-4" /></div>
          <div className="min-w-0">
            <div className="font-display text-[11px] font-black uppercase tracking-wider text-amber-300 truncate">Nsawam Prison Zone · Chief Warden Mensah</div>
            <div className="text-[10px] text-zinc-300 truncate"> {counts.ready > 0 ? `${counts.ready} Payout Ready` : counts.active > 0 ? `${counts.active} Active` : "Nsawam"} </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenWarden}
          data-testid="talk-to-warden-btn"
          className="btn-press flex shrink-0 items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 font-display text-[11px] font-black uppercase tracking-wider text-zinc-950 hover:bg-amber-300"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Talk</span>
        </button>
      </div>
    );
  }
  if (counts.active + counts.ready === 0) return null;
  return (
    <button
      type="button"
      onClick={onFocusPrison}
      className="comic-dark pointer-events-auto btn-press flex items-center gap-1.5 rounded-full border-2 border-[#16181D] bg-[#1A1E26]/95 px-3 py-1 text-[10px] font-display font-bold uppercase tracking-wider text-amber-200 shadow-[2px_2px_0_#16181D] hover:border-amber-300"
      data-testid="inside-info-tracker-pill"
    >
      <KeyRound className="h-3 w-3 text-amber-400" />
      <span> Inside Info: {counts.ready > 0 ? `${counts.ready} Ready` : `${counts.active} Active`} · Return to Prison </span>
    </button>
  );
}
