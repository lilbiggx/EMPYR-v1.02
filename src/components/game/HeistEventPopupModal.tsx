import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Clock, Flame, MapPin, ShieldAlert, Swords, Users, X } from "lucide-react";
import { useGame } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { HEIST_EVENT_MAP, ROLE_ARCH, type HeistEvent, type HeistEventChoice } from "../../data/gameData";
import { ALL_66_HEISTS } from "../../data/heistsData";
import { big, cedi, dur } from "../../lib/fmt";
import { toast } from "../../lib/toastGate";
import { sendNotification } from "../../lib/notifications";
import { triggerHaptic } from "../../lib/haptics";
import { playClick } from "../../lib/sound";
import { CrewTypeIcon } from "./CrewTypeIcon";
import { getActiveStoryObjectiveHeist, getCachedCityLayout, resolveHeistBuildingLocation } from "../three/heistMapLocations";
import { buildHeistSecurityEnemyProfile } from "../../lib/enemyLoadout";
const NOTIFIED_STORAGE_KEY = "ge_heist_crisis_notified_v1";
interface ActiveHeistEvent {
  uid: string;
  event_id: string;
  trigger_at: number;
  expires_at: number;
  resolved?: boolean;
}
interface ActiveHeist {
  id: string;
  tpl: string;
  approach?: string;
  pct?: number;
  start?: number;
  end: number;
  sel?: Record<string, string>;
  events?: ActiveHeistEvent[];
}
interface CrisisItem {
  heist: ActiveHeist;
  tpl: { id: string; name: string; dur?: number; tier?: number };
  ev: ActiveHeistEvent;
  evDef: HeistEvent;
}
function loadNotifiedUids(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.sessionStorage.getItem(NOTIFIED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {return new Set(parsed.filter((v): v is string => typeof v === "string"));}
  } catch {}
  return new Set();
}
function persistNotifiedUids(uids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {const recent = Array.from(uids).slice(-40); window.sessionStorage.setItem(NOTIFIED_STORAGE_KEY, JSON.stringify(recent));} catch {}
}
export default function HeistEventPopupModal() {
  const hasHeistEvents = useGame((s) => Array.isArray(s.player?.heists) && s.player.heists.some((h) => Array.isArray(h?.events) && h.events.length > 0));
  if (!hasHeistEvents) return null;
  return <HeistEventPopupModalInner />;
}
function HeistEventPopupModalInner() {
  const player = useGame((s) => s.player);
  const derived = useGame((s) => s.derived);
  const storyProgress = useGame((s) => s.storyProgress);
  const config = useGame((s) => s.config);
  const act = useGame((s) => s.act);
  const openTacticalArena = useGame((s) => s.openTacticalArena);
  const tacticalArenaOpen = useGame((s) => Boolean(s.tacticalArenaModal?.open));
  const now = useNow(250);
  const notifiedUidsRef = useRef<Set<string>>(loadNotifiedUids());
  const [dismissedUids, setDismissedUids] = useState<Set<string>>(() => new Set());
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const activeCrises = useMemo<CrisisItem[]>(() => {
    const heists = (player?.heists || []) as ActiveHeist[];
    if (!heists.length) return [];
    const configHeists = (config?.heists || []) as Array<{ id: string; name: string; dur?: number; tier?: number }>;
    const list: CrisisItem[] = [];
    for (const h of heists) {
      if (!h || now >= Number(h.end || 0)) continue;
      const events = h.events || [];
      if (!events.length) continue;
      const tpl = ALL_66_HEISTS.find((t) => t.id === h.tpl) || configHeists.find((t) => t.id === h.tpl) || { id: h.tpl, name: h.tpl, dur: 1800, tier: 1 };
      for (const ev of events) {
        if (!ev || ev.resolved) continue;
        const triggerAt = Number(ev.trigger_at || 0);
        const expiresAt = Number(ev.expires_at || 0);
        if (now < triggerAt || now >= expiresAt) continue;
        const evDef = HEIST_EVENT_MAP[ev.event_id];
        if (!evDef) continue;
        list.push({ heist: h, tpl, ev, evDef });
      }
    }
    list.sort((a, b) => a.ev.expires_at - b.ev.expires_at);
    return list;
  }, [player?.heists, config?.heists, now]);
  useEffect(() => {
    if (!player || player?.bank_loan?.liquidated || activeCrises.length === 0) return;
    let added = false;
    for (const item of activeCrises) {
      const uid = item.ev.uid;
      if (!uid || notifiedUidsRef.current.has(uid)) continue;
      notifiedUidsRef.current.add(uid);
      added = true;
      const summaryText = item.evDef.radio_chatter || item.evDef.desc;
      toast.warning(`HEIST CRISIS: ${item.evDef.title}`, {description: `${item.tpl.name} — ${summaryText}`, duration: 8500,});
      void sendNotification(`HEIST CRISIS: ${item.evDef.title}`, {body: `${item.tpl.name}: ${summaryText}`, tag: `heist_event_${uid}`, data: { url: "/?tab=heists" },}, "heists");
      triggerHaptic("warning");
      playClick("error");
    }
    if (added) {persistNotifiedUids(notifiedUidsRef.current);}
  }, [activeCrises, player]);
  useEffect(() => {
    if (!submittingKey) return;
    const stillActive = activeCrises.some((c) => submittingKey.startsWith(`${c.ev.uid}::`));
    if (!stillActive) {setSubmittingKey(null);}
  }, [activeCrises, submittingKey]);
  const visibleCrisis = activeCrises.find((c) => !dismissedUids.has(c.ev.uid)) || null;
  const targetTplId = visibleCrisis?.tpl?.id || activeCrises[0]?.tpl?.id || null;
  const targetBuilding = useMemo(() => {
    if (!targetTplId) return null;
    const full = ALL_66_HEISTS.find((h) => h.id === targetTplId);
    if (!full) return null;
    const activeStoryHeist = getActiveStoryObjectiveHeist(player, derived, storyProgress);
    const hasCrewPitch = Boolean((player?.crew || []).some((c: any) => c?.active_request?.kind === "heist" && c.active_request.heist_id === full.id));
    try {
      return resolveHeistBuildingLocation(full, getCachedCityLayout(player?.island_seed), {
        playerPlots: player?.player_plots,
        requireOpenTurf: Boolean((activeStoryHeist && full.id === activeStoryHeist.id) || hasCrewPitch),
      });
    } catch {
      return null;
    }
  }, [targetTplId, player, derived, storyProgress]);
  if (!player || player?.bank_loan?.liquidated || typeof document === "undefined") return null;
  if (tacticalArenaOpen) return null;
  if (activeCrises.length === 0) return null;
  if (!visibleCrisis) {
    const urgent = activeCrises[0];
    const timeLeft = Math.max(0, urgent.ev.expires_at - now);
    return createPortal(
      <button
        type="button"
        onClick={() => {
          playClick("toggle");
          setDismissedUids((prev) => {
            const next = new Set(prev);
            next.delete(urgent.ev.uid);
            return next;
          });
        }}
        className="btn-press fixed left-1/2 bottom-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] z-[118] -translate-x-1/2 flex items-center gap-2 rounded-lg border border-rose-400/60 bg-[#B91C1C] px-3.5 py-2 text-white shadow-[0_10px_28px_rgba(0,0,0,0.65)] hover:bg-[#DC2626] max-w-[calc(100vw-1.5rem)]"
        data-testid="heist-crisis-reopen-btn"
      >
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span className="font-display text-xs font-black uppercase tracking-wider truncate">Crisis: {urgent.evDef.title}</span>
        <span className="shrink-0 rounded border border-black/35 bg-black/40 px-1.5 py-0.5 font-mono text-[10px] font-black tabular-nums">{dur(Math.ceil(timeLeft))}</span>
      </button>,
      document.body
    );
  }
  const { heist, tpl, ev, evDef } = visibleCrisis;
  const totalWindowSec = Math.max(30, Number(ev.expires_at || 0) - Number(ev.trigger_at || 0));
  const timeLeft = Math.max(0, ev.expires_at - now);
  const pctLeft = Math.max(0, Math.min(100, (timeLeft / totalWindowSec) * 100));
  const isUrgent = timeLeft <= 10;
  const crewList = (player.crew || []) as Array<{ id: string; name: string; arch?: string }>;
  const assignedCrewNames = Object.values(heist.sel || {}) .map((cid) => crewList.find((c) => c.id === cid)?.name?.split(" ")[0]) .filter(Boolean) .join(" · ");
  const handleDismiss = () => {
    playClick("tap");
    setDismissedUids((prev) => {
      const next = new Set(prev);
      next.add(ev.uid);
      return next;
    });
  };
  const handleSelectChoice = (choice: HeistEventChoice) => {
    const key = `${ev.uid}::${choice.id}`;
    if (submittingKey) return;
    setSubmittingKey(key);
    playClick("confirm");
    triggerHaptic("confirm");
    if (choice.launches_ambush) {
      act("engage_heist_ambush", {hid: heist.id, event_uid: ev.uid,});
      setDismissedUids((prev) => {
        const next = new Set(prev);
        next.add(ev.uid);
        return next;
      });
      const selCrewIds = Object.values(heist.sel || {}).filter(Boolean) as string[];
      const eligibleIds = selCrewIds.filter((cid) => {const cm = (player.crew || []).find((c: any) => c.id === cid); return Boolean(cm && !cm.injury && Number(cm.injured_until || 0) <= now);});
      const preselectedCrewId =
        eligibleIds.find((cid) => {
          const cm = (player.crew || []).find((c: any) => c.id === cid);
          if (!cm) return false;
          if (choice.req_role) return cm.arch === ROLE_ARCH[choice.req_role];
          return cm.arch === "enforcer";
        }) || eligibleIds[0];
      const tier = Number(tpl.tier || 1);
      const ambushProfile = buildHeistSecurityEnemyProfile(tpl, Number(player.level || 1), choice);
      openTacticalArena({
        kind: "heist_ambush",
        heistId: heist.id,
        eventUid: ev.uid,
        choiceId: choice.id,
        preselectedCrewId,
        title: `${evDef.title} — Ambush`,
        enemyName: ambushProfile.name,
        enemyBoss: tpl.name,
        enemyPower: ambushProfile.power,
        enemyStats: ambushProfile.stats,
        enemyGear: ambushProfile.loadout,
        enemyLook: ambushProfile.look,
        enemyGender: ambushProfile.gender,
        enemyTraits: [`T${tier} Ambush`, ...ambushProfile.combatTraits.map((t) => `${t.name} (${t.summary})`)],
        rewardPreview: "Bonus Loot",
        actionType: "resolve_heist_ambush",
        actionPayload: {hid: heist.id, event_uid: ev.uid, choice_id: choice.id,},
        onConfirmCallback: (res: any) => {
          if (res?.won) {toast.success("Ambush cleared!");} else if (res?.isDraw) {toast.info("Standoff — broke contact.");} else {toast.error("Ambush setback — operative injured.");}
        },
      });
      return;
    }
    act("resolve_heist_event", {hid: heist.id, event_uid: ev.uid, choice_id: choice.id,});
  };
  return createPortal(
    <div
      className="fixed inset-0 z-[135] flex items-center justify-center overflow-y-auto touch-pan-y overscroll-contain bg-[#05070C]/80 p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="heist-crisis-modal-title"
      data-testid="heist-event-popup-modal"
    >
      <div
        className={`noir-surface my-auto max-h-[88dvh] w-full max-w-[410px] flex flex-col overflow-hidden rounded-xl border bg-[#0E1219] text-zinc-100 shadow-[0_24px_60px_rgba(0,0,0,0.85)] transition-colors ${
          isUrgent ? "border-rose-500/80" : "border-white/14"
        }`}
      >
        <div className="h-1 w-full bg-white/8 overflow-hidden shrink-0">
          <div className={`h-full transition-[width] duration-200 ease-linear ${isUrgent ? "bg-rose-500" : "bg-amber-400"}`} style={{ width: `${pctLeft}%` }} />
        </div>
        <div className="flex shrink-0 items-start justify-between gap-2.5 border-b border-white/8 bg-[#121721] px-3.5 py-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-white ${isUrgent ? "bg-rose-600" : "bg-[#B92B27]"}`} ><ShieldAlert className="h-4 w-4" /></div>
            <div className="min-w-0">
              <div className="text-[9.5px] font-mono font-bold uppercase tracking-[0.14em] text-rose-400">HEIST CRISIS · {tpl.name}</div>
              <h2 id="heist-crisis-modal-title" className="mt-0.5 font-display text-[15px] font-black uppercase tracking-wide text-amber-300 leading-snug line-clamp-2" >{evDef.title}</h2>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] font-black tabular-nums ${
                isUrgent ? "border-rose-500/70 bg-rose-950/80 text-rose-200 animate-pulse" : "border-amber-500/35 bg-amber-950/35 text-amber-300"
              }`}
              data-testid="heist-crisis-timer"
            >
              <Clock className="h-3 w-3 shrink-0" />
              {dur(Math.ceil(timeLeft))}
            </span>
            <button
              type="button"
              onClick={handleDismiss}
              className="btn-press flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/12 bg-[#1A202C] text-zinc-300 hover:border-amber-400 hover:text-amber-300"
              data-testid="close-heist-crisis-modal-btn"
              aria-label="Decide later"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3.5 py-3 space-y-2.5 text-left">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-zinc-400">
            {targetBuilding && (<span className="inline-flex items-center gap-1 text-zinc-200"> <MapPin className="h-3 w-3 shrink-0 text-amber-400" /> <span>{targetBuilding.buildingName}</span> </span>)}
            <span className="text-amber-300 font-bold">{heist.pct ?? 0}% odds</span>
            {assignedCrewNames && (<span className="inline-flex items-center gap-1"> <Users className="h-3 w-3 shrink-0 text-zinc-500" /> <span>{assignedCrewNames}</span> </span>)}
          </div>
          <div className="rounded-lg border border-white/8 bg-[#131822] px-3 py-2.5 space-y-2">
            <p className="text-[12px] text-zinc-200 leading-relaxed line-clamp-3"> {evDef.desc || evDef.radio_chatter} </p>
            <div className="flex items-center gap-1.5 border-t border-white/8 pt-2 text-[11px] font-mono text-rose-300">
              <Flame className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span>Timeout: −{evDef.fail_penalty.chance_drop}% odds · +{evDef.fail_penalty.heat_spike} heat</span>
            </div>
          </div>
          <div className="space-y-1.5 pt-0.5">
            {evDef.choices.map((choice) => {
              const req = choice.req_role;
              const matchedSpecialist = req
                ? Object.values(heist.sel || {})
                    .map((cid) => crewList.find((c) => c.id === cid))
                    .find((cm) => cm && (cm.arch === ROLE_ARCH[req] || cm.arch === req.toLowerCase()))
                : null;
              const hasRole = !req || Boolean(matchedSpecialist);
              const hasCleanCost = !choice.cost_clean || big(player.clean) >= big(choice.cost_clean);
              const hasDirtyCost = !choice.cost_dirty || big(player.dirty) >= big(choice.cost_dirty);
              const canDo = hasRole && hasCleanCost && hasDirtyCost;
              const isSubmitting = submittingKey === `${ev.uid}::${choice.id}`;
              let lockReason: string | null = null;
              if (!hasRole && req) lockReason = `Needs ${req}`;
              else if (!hasCleanCost && choice.cost_clean) lockReason = `Need ${cedi(choice.cost_clean)}`; else if (!hasDirtyCost && choice.cost_dirty) lockReason = `Need ${cedi(choice.cost_dirty)}`;
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={!canDo || Boolean(submittingKey)}
                  onClick={() => handleSelectChoice(choice)}
                  className={`btn-press w-full flex items-center justify-between gap-2.5 rounded-lg border px-2.5 py-2 text-left disabled:opacity-45 transition-colors ${
                    choice.launches_ambush
                      ? "border-amber-500/40 bg-[#1A1710] hover:border-amber-400 hover:bg-[#221D13]"
                      : matchedSpecialist
                      ? "border-emerald-500/45 bg-[#101C19] hover:border-emerald-400 hover:bg-[#142520]"
                      : "border-white/10 bg-[#141923] hover:border-white/25 hover:bg-[#19202D]"
                  }`}
                  data-testid={`heist-popup-choice-${choice.id}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-bold text-zinc-100 flex items-center gap-1.5 flex-wrap">
                      {choice.launches_ambush ? (<Swords className="h-3.5 w-3.5 text-amber-400 shrink-0" />) : req ? (<CrewTypeIcon role={req} size="xs" muted={!hasRole} />) : null}
                      <span>{isSubmitting ? "Deploying..." : choice.label}</span>
                      {matchedSpecialist && (
                        <span className="rounded border border-emerald-500/45 bg-emerald-950/60 px-1.5 py-0.5 font-mono text-[8.5px] font-black uppercase tracking-wider text-emerald-300 shrink-0">
                          {matchedSpecialist.name.split(" ")[0]} Synergy
                        </span>
                      )}
                      {choice.launches_ambush && (
                        <span className="rounded border border-amber-500/45 bg-amber-950/50 px-1.5 py-0.5 font-mono text-[8.5px] font-black uppercase tracking-wider text-amber-300 shrink-0">Arena</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-400 leading-snug line-clamp-2">{choice.desc}</p>
                    {lockReason && (<div className="mt-0.5 text-[10px] font-mono font-bold text-rose-400">{lockReason}</div>)}
                  </div>
                  <div className="shrink-0 text-right font-mono space-y-0.5">
                    <span className={`text-[11px] font-black block ${choice.chance_mod >= 0 ? "text-emerald-400" : "text-rose-400"}`} >
                      {choice.chance_mod >= 0 ? `+${choice.chance_mod}%` : `${choice.chance_mod}%`}
                    </span>
                    {choice.heat_mod !== 0 && (
                      <span className={`text-[9.5px] font-bold block ${choice.heat_mod > 0 ? "text-amber-400" : "text-emerald-400"}`} >
                        {choice.heat_mod > 0 ? `+${choice.heat_mod} heat` : `${choice.heat_mod} heat`}
                      </span>
                    )}
                    {choice.cost_clean ? (<span className="text-[9.5px] text-emerald-300 block">{cedi(choice.cost_clean)}</span>) : null}
                    {choice.cost_dirty ? (<span className="text-[9.5px] text-amber-300 block">{cedi(choice.cost_dirty)}</span>) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/8 bg-[#121721] px-3.5 py-2">
          <span className="text-[10.5px] font-mono text-zinc-400"> {activeCrises.length > 1 ? `1 of ${activeCrises.length} crises` : isUrgent ? `${Math.ceil(timeLeft)}s remaining` : "Live call"} </span>
          <button
            type="button"
            onClick={handleDismiss}
            className="btn-press rounded-md border border-white/12 bg-[#1A202C] px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-zinc-200 hover:border-amber-400 hover:text-amber-300"
            data-testid="heist-crisis-decide-later-btn"
          >
            Later
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
