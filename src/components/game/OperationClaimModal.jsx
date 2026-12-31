import { useEffect } from "react";
import { createPortal } from "react-dom";
import {X, Disc3, Crosshair, Radio, Sparkles, Skull, Coins, Award, TrendingUp, Users, CheckCircle2, AlertTriangle, Clock, Swords,} from "lucide-react";
import { cedi } from "../../lib/fmt";
import { playClick } from "../../lib/sound";
import { Btn } from "./ui";
export default function OperationClaimModal({ open, report, onClose }) {
  useEffect(() => {if (!open || !report) return; playClick(report.success ? "cash" : "error");}, [open, report]);
  if (!open || !report || typeof document === "undefined") return null;
  const isStudio = report.domain === "studio";
  const isSuccess = Boolean(report.success);
  const isDirty = report.currency === "dirty";
  const accentTopCls = isSuccess ? isDirty ? "bg-gold" : "bg-kgreen" : "bg-blood";
  const HeaderIcon = report.kind === "streams" ? Radio : report.kind === "convoy" ? Swords : isStudio ? isSuccess ? Sparkles : Disc3 : isSuccess ? Crosshair : Skull;
  const cashColorCls = isDirty ? "text-gold" : "text-kgreen";
  const cashBadgeCls = isDirty ? "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117] border-[#9E6A14] dark:border-[#D4B06A]" : "bg-[#147644] dark:bg-[#266D49] text-white border-[#116339] dark:border-[#388E63]";
  const cashLabel = isDirty ? "DIRTY CASH" : "CLEAN CASH";
  return createPortal(
    <div className="fixed inset-0 z-[135] flex items-center justify-center bg-black/82 p-3 sm:p-4 overflow-y-auto touch-pan-y overscroll-contain" onClick={onClose} data-testid="operation-claim-modal-backdrop" >
      <div
        className={`relative mx-auto my-auto w-full max-w-md overflow-hidden rounded-[6px] border border-zinc-700 bg-ink text-zinc-100 ${isSuccess ? "empire-modal-enter" : "combat-hit-recoil"}`}
        onClick={(e) => e.stopPropagation()}
        data-testid="operation-claim-modal"
      >
        <div className={`h-1 w-full ${accentTopCls}`} />
        <div className="flex items-start justify-between gap-2 border-b border-zinc-800 bg-surface px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border ${
                isSuccess ? isDirty ? "bg-gold/15 border-gold/60 text-gold" : "bg-kgreen/15 border-kgreen/60 text-kgreen" : "bg-blood/15 border-blood/65 text-blood"
              }`}
            >
              <HeaderIcon className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="text-[9.5px] font-mono font-bold uppercase tracking-[0.16em] text-gold truncate">{report.kicker}</div>
              <h3 className="font-display text-lg uppercase tracking-wide text-zinc-100 leading-tight truncate">{report.title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            data-testid="operation-claim-modal-close"
            className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-zinc-700 bg-surface2 text-zinc-100 hover:border-gold hover:text-gold"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[72dvh] overflow-y-auto overscroll-contain p-3.5 space-y-2.5">
          <div className={`relative rounded-[5px] border p-3.5 text-center ${isSuccess ? "payout-hero-burst border-gold/45 bg-surface" : "border-blood/65 bg-blood/10"}`} >
            {isSuccess && (<span aria-hidden="true" className="payout-ring-pulse pointer-events-none absolute inset-0 rounded-[5px] border border-gold/60" />)}
            <div className="flex items-center justify-center gap-1.5 mb-1">
              {isSuccess ? (<CheckCircle2 className={`h-3.5 w-3.5 ${cashColorCls}`} />) : (<AlertTriangle className="h-3.5 w-3.5 text-blood" />)}
              <span className="text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-zinc-400">{isSuccess ? "Total Reward Credited" : "Operation Failed"}</span>
            </div>
            <div className={`payout-value-pop font-mono text-2xl sm:text-3xl font-black tabular-nums ${isSuccess ? cashColorCls : "text-blood"}`}> {isSuccess ? `+${cedi(report.totalCash || 0)}` : "GH₵0"} </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              <span
                className={`rounded-[3px] border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase ${isSuccess ? cashBadgeCls : "bg-[#B42322] dark:bg-[#8F2625] border-[#961D1C] dark:border-[#B53736] text-white"}`}
              >
                {isSuccess ? cashLabel : "NO PAYOUT"}
              </span>
              {Number(report.respect || 0) > 0 && (
                <span className="inline-flex items-center gap-1 rounded-[3px] border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-gold tabular-nums">
                  <Award className="h-3 w-3" />+{report.respect} Respect
                </span>
              )}
              {Number(report.xp || 0) > 0 && (
                <span className="rounded-[3px] border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-sky-700 dark:text-sky-300 tabular-nums">+{report.xp} XP</span>
              )}
              {report.activeHitBadge && (
                <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#116339] dark:border-[#388E63] bg-[#147644] dark:bg-[#266D49] px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-white">
                  <Clock className="h-3 w-3" />
                  {report.activeHitBadge}
                </span>
              )}
            </div>
            {report.subtitle && (<p className="mt-2 text-xs text-zinc-300 leading-snug"> {report.subtitle} </p>)}
          </div>
          {Array.isArray(report.details) && report.details.length > 0 && (
            <div className="rounded-[5px] border border-zinc-800 bg-surface p-2.5 space-y-1">
              <div className="text-[9.5px] font-mono font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800 pb-1">Payout & Mission Breakdown</div>
              {report.details.map((row, i) => (
                <div key={i} className="flex items-center justify-between gap-2 text-xs font-mono py-0.5 tabular-nums" >
                  <span className="text-zinc-400 truncate">{row.label}</span>
                  <span className={`font-bold text-right shrink-0 ${row.tone === "green" ? "text-kgreen" : row.tone === "gold" ? "text-gold" : row.tone === "red" ? "text-blood" : "text-zinc-100"}`} > {row.value} </span>
                </div>
              ))}
            </div>
          )}
          {Array.isArray(report.gains) && report.gains.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {report.gains.map((g, i) => (
                <div key={i} className="rounded-[4px] border border-zinc-800 bg-surface p-2 flex items-center gap-2" >
                  {g.icon === "users" ? (
                    <Users className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  ) : g.icon === "coins" ? (<Coins className="h-3.5 w-3.5 text-gold shrink-0" />) : (<TrendingUp className="h-3.5 w-3.5 text-kgreen shrink-0" />)}
                  <div className="min-w-0">
                    <div className="text-[9px] font-mono font-bold uppercase text-zinc-400 truncate">{g.label}</div>
                    <div className="font-mono text-xs font-bold text-zinc-100 truncate tabular-nums">{g.value}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {Array.isArray(report.items) && report.items.length > 0 && (
            <div className="rounded-[5px] border border-zinc-800 bg-surface p-2.5 space-y-1.5">
              <div className="text-[9.5px] font-mono font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800 pb-1"> {report.itemsTitle || "Operations Log"} </div>
              <div className="space-y-1">
                {report.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 rounded-[4px] border border-zinc-800 bg-ink px-2.5 py-1.5 text-[11px]" >
                    <div className="min-w-0"><div className="font-display uppercase text-zinc-100 truncate">{item.name}</div><div className="text-[9.5px] font-mono text-zinc-400 truncate">{item.meta}</div></div>
                    <div className="shrink-0 text-right font-mono tabular-nums">
                      <div className={`text-xs font-bold ${item.success ? isDirty ? "text-gold" : "text-kgreen" : "text-blood"}`} >{item.rightPrimary}</div>
                      {item.rightSecondary && (<div className="text-[9px] text-zinc-400"> {item.rightSecondary} </div>)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <Btn variant={isSuccess ? (isDirty ? "gold" : "green") : "ghost"} onClick={onClose} data-testid="operation-claim-modal-confirm" className="w-full h-10 text-xs font-black uppercase tracking-wider" >
            {isSuccess ? "Collect & Continue" : "Acknowledge & Continue"}
          </Btn>
        </div>
      </div>
    </div>,
    document.body
  );
}
