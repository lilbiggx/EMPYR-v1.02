import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "../../lib/toastGate";
import { AlertTriangle, Swords, Coins, Crosshair, Wind, Eye, Siren, ChevronRight, Ban, Clock, MapPin, Flame, Wrench, Shield, Handshake, UserPlus } from "lucide-react";
import { useGame } from "../../store/game";
import { cedi } from "../../lib/fmt";

const CRISIS_DECISION_SEC = 35;

const ICON_MAP = {
  swords: Swords,
  coins: Coins,
  crosshair: Crosshair,
  wind: Wind,
  eye: Eye,
  siren: Siren,
  ban: Ban,
  wrench: Wrench,
  shield: Shield,
  handshake: Handshake,
  userplus: UserPlus,
};

const SEVERITY_BADGE = {
  low: "border-emerald-500/40 bg-emerald-950/60 text-emerald-300",
  standard: "border-amber-500/40 bg-amber-950/60 text-amber-300",
  high: "border-orange-500/50 bg-orange-950/70 text-orange-300",
  critical: "border-rose-500/60 bg-rose-950/80 text-rose-200",
};

const TYPE_FALLBACK_STAKES = {
  rival_war: "Disputed war chest & gang standing",
  kidnap: "Operative safety & crew morale",
  ambush: "Convoy dirty cash & street respect",
  hustle_attack: "Business condition & till cash",
  turf_raid: "Corner dirty cash & lookout safety",
  robbery: "Courier cash bundle & respect",
  sabotage: "Operation condition & output",
  threat: "Rival grudge & syndicate standing",
  poach: "Crew loyalty & operative morale",
  supply_hijack: "Supply load & corridor access",
  informant_leak: "Police heat & crew exposure",
  turf_ceasefire: "Heat relief, truce, or ambush play",
  mole_offer: "Rival intel gamble & cash upside",
};

export default function ArchrivalModal() {
  const hasEvent = useGame((s) => Boolean(s.player?.archrival_event));
  if (!hasEvent) return null;
  return <ArchrivalModalInner />;
}

function ArchrivalModalInner() {
  const p = useGame((s) => s.player);
  const act = useGame((s) => s.act);
  const [resolving, setResolving] = useState(false);
  const [remainingMs, setRemainingMs] = useState(CRISIS_DECISION_SEC * 1000);
  const ev = p?.archrival_event;
  const deadlineRef = useRef({ id: null, deadlineMs: 0, totalMs: CRISIS_DECISION_SEC * 1000 });
  const resolvedIdRef = useRef(null);

  const handleChoice = useCallback(
    (choice, isTimeout = false) => {
      if (!ev || resolving || resolvedIdRef.current === ev.id) return;
      resolvedIdRef.current = ev.id;
      setResolving(true);
      act(
        "resolve_archrival_event",
        { choice, event_id: ev.id },
        {
          onResult: (res) => {
            setResolving(false);
            const r = res || {};
            const bits = [];
            if (r.dirty && r.dirty !== "0") { bits.push(`${Number(r.dirty) > 0 ? "+" : "−"}${cedi(String(r.dirty).replace("-", ""))} dirty`); }
            if (r.clean && r.clean !== "0") { bits.push(`${Number(r.clean) > 0 ? "+" : "−"}${cedi(String(r.clean).replace("-", ""))} clean`); }
            if (r.respect) bits.push(`respect ${r.respect > 0 ? "+" : ""}${r.respect}`);
            if (r.injuries?.length) bits.push(`${r.injuries.length} injured`);
            const prefix = isTimeout ? "Time expired — " : "";
            const msg = `${prefix}${[r.note, bits.join(" · ")].filter(Boolean).join(" — ") || "Crisis resolved"}`;
            (isTimeout || choice === "ignore" || r.won === false || Number(r.dirty) < 0 ? toast.error : toast.success)(msg);
          },
          onError: () => { resolvedIdRef.current = null; setResolving(false); },
        }
      );
      setTimeout(() => setResolving(false), 700);
    },
    [act, ev, resolving]
  );

  useEffect(() => {
    if (!ev?.id) return;
    if (deadlineRef.current.id !== ev.id) {
      resolvedIdRef.current = null;
      const totalSec = Number(ev.decision_sec || CRISIS_DECISION_SEC);
      const totalMs = Math.max(10000, Math.min(60000, totalSec * 1000));
      const nowMs = Date.now();
      const serverExpMs = Number(ev.expires_at || 0) * 1000;
      const hasValidServerExp = Number.isFinite(serverExpMs) && serverExpMs > nowMs + 2500 && serverExpMs <= nowMs + totalMs + 3000;
      const deadlineMs = hasValidServerExp ? serverExpMs : nowMs + totalMs;
      deadlineRef.current = { id: ev.id, deadlineMs, totalMs };
      setRemainingMs(Math.max(0, deadlineMs - nowMs));
    }
    const timer = setInterval(() => {
      const left = Math.max(0, deadlineRef.current.deadlineMs - Date.now());
      setRemainingMs(left);
      if (left <= 0 && resolvedIdRef.current !== ev.id) { clearInterval(timer); handleChoice("ignore", true); }
    }, 100);
    return () => clearInterval(timer);
  }, [ev?.id, ev?.decision_sec, ev?.expires_at, handleChoice]);

  if (!ev || typeof document === "undefined") return null;

  const dirtyCash = Number(p?.dirty || 0);
  const cleanCash = Number(p?.clean || 0);
  const isRivalWar = ev.type === "rival_war";
  const kicker = ev.source === "rival" ? ev.label || "RIVAL MOVE" : "STREET CRISIS";
  const totalMs = deadlineRef.current.totalMs || CRISIS_DECISION_SEC * 1000;
  const secLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const pctLeft = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
  const isUrgent = secLeft <= 10;
  const districtLabel = ev.turf_name || ev.location || "Obuasi Sector";
  const rivalLabel = isRivalWar
    ? [ev.rival1_boss || ev.rival1_name, ev.rival2_boss || ev.rival2_name].filter(Boolean).join(" vs ")
    : ev.rival_boss ? `${ev.rival_boss}${ev.rival_name ? ` · ${ev.rival_name}` : ""}` : ev.rival_name || "";
  const stakesText = ev.stakes || TYPE_FALLBACK_STAKES[ev.type] || "Territory standing & street cash";
  const briefText = ev.desc || ev.chatter || "Hostile movement reported on your turf.";
  const sevCls = SEVERITY_BADGE[ev.severity] || SEVERITY_BADGE.standard;

  const fallbackChoices = [
    { id: "attack", title: "Strike Back", hint: "Free · Cash & respect (risk injury)", badge: "Attack", tone: "action", icon: "swords" },
    { id: "payoff_dirty", title: "Pay Off Dirty", hint: "Settle & lower grudge", badge: "Pay", costCurrency: "dirty", costAmount: Number(ev.fee_dirty || ev.ransom_dirty || ev.bribe_cost || 2500), icon: "coins" },
    { id: "payoff_clean", title: "Clean Settlement", hint: "Broker peace · −15 grudge", badge: "Clean", costCurrency: "clean", costAmount: Number(ev.fee_clean || ev.ransom_clean || 1200), icon: "handshake" },
    { id: "snitch", title: "Tip Police", hint: "−10 Heat · +15 Rival grudge", badge: "Tip", icon: "siren" },
    { id: "ignore", title: "Take the Hit", hint: "Accept street loss", badge: "Pass", tone: "danger", icon: "ban" },
  ];
  const choices = Array.isArray(ev.choices) && ev.choices.length > 0 ? ev.choices : fallbackChoices;

  const ChoiceRow = ({ c }) => {
    const Icon = ICON_MAP[c.icon] || Swords;
    const isDanger = c.tone === "danger";
    const isAction = c.tone === "action";
    const costAmount = Number(c.costAmount || 0);
    const hasCost = costAmount > 0 && (c.costCurrency === "dirty" || c.costCurrency === "clean");
    const costLabel = hasCost ? `${cedi(costAmount)}${c.costCurrency === "clean" ? " Clean" : ""}` : null;
    const unaffordable = hasCost && (c.costCurrency === "clean" ? cleanCash < costAmount : dirtyCash < costAmount);
    const rowCls = unaffordable
      ? "border-white/8 bg-[#131720]/50 opacity-45 cursor-not-allowed"
      : isDanger
      ? "border-rose-500/30 bg-[#1B1115] hover:border-rose-400/75 hover:bg-[#231419]"
      : isAction ? "border-amber-500/40 bg-[#1A1710] hover:border-amber-400 hover:bg-[#221D13]" : "border-white/10 bg-[#141923] hover:border-white/25 hover:bg-[#19202D]";
    const iconCls = isDanger ? "bg-rose-500/18 text-rose-300 border-rose-500/30" : isAction ? "bg-amber-500/20 text-amber-300 border-amber-500/35" : "bg-white/6 text-zinc-200 border-white/10";
    const pillCls = unaffordable
      ? "border-rose-500/40 bg-rose-950/60 text-rose-300"
      : costLabel
      ? "border-amber-500/35 bg-amber-950/45 text-amber-300"
      : isDanger ? "border-rose-500/40 bg-rose-950/60 text-rose-300" : isAction ? "border-amber-400/50 bg-amber-500/20 text-amber-200" : "border-emerald-500/35 bg-emerald-950/45 text-emerald-300";

    return (
      <button
        type="button"
        disabled={resolving || unaffordable}
        onClick={() => handleChoice(c.id)}
        className={`btn-press w-full rounded-lg border px-2.5 py-2 text-left transition-all disabled:opacity-50 ${rowCls}`}
        data-testid={`archrival-choice-${c.id}`}
      >
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${iconCls}`}><Icon className="h-4 w-4" /></span>
            <div className="min-w-0">
              <div className={`font-display text-[13px] font-bold uppercase tracking-wide leading-tight ${isDanger ? "text-rose-200" : "text-zinc-100"}`}>{c.title}</div>
              {c.hint && (<div className={`mt-0.5 text-[11px] leading-snug ${isDanger ? "text-rose-300/75" : "text-zinc-400"}`}>{c.hint}</div>)}
            </div>
          </div>
          <span className={`shrink-0 inline-flex items-center gap-0.5 rounded-md border px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${pillCls}`}>
            <span>{unaffordable && costLabel ? `Need ${costLabel}` : costLabel || c.badge}</span>
            {!unaffordable && <ChevronRight className="h-3 w-3 opacity-80" />}
          </span>
        </div>
      </button>
    );
  };

  return createPortal(
    <div className="fixed inset-0 z-[135] flex items-center justify-center overflow-y-auto touch-pan-y overscroll-contain bg-[#05070C]/80 p-3" role="dialog" aria-modal="true" data-testid="archrival-event-modal">
      <div
        className={`noir-surface my-auto w-full max-w-[400px] max-h-[88dvh] flex flex-col overflow-hidden rounded-xl border bg-[#0E1219] text-zinc-100 shadow-[0_24px_60px_rgba(0,0,0,0.85)] transition-colors ${
          isUrgent ? "border-rose-500/80" : "border-white/14"
        }`}
        data-testid="archrival-event-panel"
      >
        <div className="h-1 w-full bg-white/8 overflow-hidden shrink-0">
          <div className={`h-full transition-[width] duration-100 ease-linear ${isUrgent ? "bg-rose-500" : "bg-amber-400"}`} style={{ width: `${pctLeft}%` }} />
        </div>
        <div className="flex shrink-0 items-start justify-between gap-2.5 border-b border-white/8 bg-[#121721] px-3.5 py-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-white ${isUrgent ? "bg-rose-600" : "bg-[#B92B27]"}`}>
              {isRivalWar ? <Swords className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[9.5px] font-mono font-bold uppercase tracking-[0.14em] text-rose-400">{kicker}</span>
                {ev.severity_label && (
                  <span className={`rounded border px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wider ${sevCls}`}>
                    {ev.severity_label}
                  </span>
                )}
              </div>
              <h2 className="mt-0.5 font-display text-[15px] font-black uppercase tracking-wide text-amber-300 leading-snug line-clamp-2">{ev.title}</h2>
            </div>
          </div>
          <div
            className={`shrink-0 inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] font-black tabular-nums ${
              isUrgent ? "border-rose-500/70 bg-rose-950/80 text-rose-200 animate-pulse" : "border-amber-500/35 bg-amber-950/35 text-amber-300"
            }`}
            data-testid="archrival-crisis-timer"
          >
            <Clock className="h-3 w-3 shrink-0" />
            <span>{secLeft}s</span>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3.5 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-zinc-400">
            <span className="inline-flex items-center gap-1 text-zinc-200"><MapPin className="h-3 w-3 text-amber-400 shrink-0" /><span>{districtLabel}</span></span>
            {rivalLabel && (<span className="inline-flex items-center gap-1 text-rose-300"><Swords className="h-3 w-3 text-rose-400 shrink-0" /><span>{rivalLabel}</span></span>)}
          </div>
          <div className="rounded-lg border border-white/8 bg-[#131822] px-3 py-2.5 space-y-2">
            <p className="text-[12px] text-zinc-200 leading-relaxed">{briefText}</p>
            {ev.chatter && (<p className="text-[11px] italic text-zinc-400 border-t border-white/6 pt-1.5 leading-snug">{ev.chatter}</p>)}
            <div className="flex items-start gap-1.5 border-t border-white/8 pt-2 text-[11px] font-mono text-amber-200/95">
              <Flame className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
              <span className="leading-snug">{stakesText}</span>
            </div>
          </div>
          <div className="space-y-1.5 pt-0.5">
            {choices.map((c) => <ChoiceRow key={c.id} c={c} />)}
          </div>
        </div>
        {isUrgent && (<div className="shrink-0 border-t border-rose-500/30 bg-rose-950/45 px-3.5 py-1.5 text-center font-mono text-[10.5px] font-bold text-rose-200">Auto-surrender in {secLeft}s — pick a move</div>)}
      </div>
    </div>,
    document.body
  );
}
