import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Siren, Coins, Lock, AlertTriangle, Scale, Building2, Car } from "lucide-react";
import { cedi, dur } from "../../lib/fmt";
import { computeBailAmounts } from "../../engine/gameEngine";
import { useRunStore } from "../../stores/useRunStore";
import { Btn } from "./ui";
import { useConfirm } from "./ConfirmContext";
import PoliceStationView from "../compound/PoliceStationView";
export default function ArrestModal({ open, player, now, act }) {
  const { confirmAction } = useConfirm();
  const [showCell3D, setShowCell3D] = useState(false);
  const startLockdownEscape = useRunStore((s) => s.startLockdownEscape);
  const escapeAttemptedForKey = useRunStore((s) => s.escapeAttemptedForKey);
  if (!open || !player || typeof document === "undefined") return null;
  const arrestTimeLeft = Math.max(0, (player.arrested_until || 0) - now);
  const attemptKey = `esc_${player.arrested_until || 0}`;
  const canRunBlockade =
    escapeAttemptedForKey !== attemptKey &&
    Number(player.v3_last_escape_arrest_until || 0) !== Number(player.arrested_until || 0);
  const cleanN = Number(player.clean || 0);
  const dirtyN = Number(player.dirty || 0);
  const { bailClean, bailDirty } = computeBailAmounts(player);
  const lawyers = player.inv?.lawyer || 0;
  const canClean = bailClean > 0 && cleanN >= bailClean;
  const canDirty = bailDirty > 0 && dirtyN >= bailDirty;
  const canLawyer = lawyers > 0;
  const canBail = canClean || canDirty || canLawyer;
  const handlePayBribe = (method) => {
    const costText = method === "lawyer" ? "1 Lawyer Shield" : method === "dirty" ? `GH₵${bailDirty.toLocaleString()} Dirty` : `GH₵${bailClean.toLocaleString()} Clean`;
    confirmAction("Pay Bribe", `Pay ${costText} to secure immediate release?`, () => act("post_bail", { method }));
  };
  return createPortal(
    <div
      className="fixed inset-0 z-[135] flex items-start sm:items-center justify-center overflow-y-auto touch-pan-y overscroll-contain bg-[#06080E]/84 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      data-testid="arrest-modal"
    >
      <div className="my-auto max-h-[88dvh] w-full max-w-sm flex flex-col overflow-hidden rounded-xl border-2 border-[#2A3140] bg-[#10141C] shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
        <div className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-[#151A24] px-4 py-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-black/40 bg-[#C63327] text-[#FFFDF8]"><Siren className="h-5 w-5" /></div>
          <div className="min-w-0 flex-1 text-left">
            <div className="text-[10px] font-mono font-black uppercase tracking-widest text-[#F87171] flex items-center gap-1"><Lock className="h-3 w-3 shrink-0" /><span>Ghana Police Service</span></div>
            <h2 className="font-display text-lg uppercase tracking-wide text-[#EA8C22] leading-tight">You Are Arrested!</h2>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-4 space-y-3.5 text-center">
          <p className="text-xs font-medium text-zinc-300 leading-relaxed">You are locked in a holding cell and cannot perform operations until your sentence expires, you post bail, or you break the blockade.</p>
          <div className="rounded-[4px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] space-y-0.5">
            <div className="text-[10px] font-mono uppercase text-zinc-400 font-black tracking-wider">Time Until Release</div>
            <div className="font-display text-3xl text-[#9A4B06] dark:text-gold tracking-widest" data-testid="arrest-timer">{dur(arrestTimeLeft)}</div>
          </div>
          {canRunBlockade && (
            <Btn
              variant="red"
              className="w-full py-2.5 text-xs flex items-center justify-center gap-2 font-black"
              onClick={() => startLockdownEscape("arrest", Number(player.arrested_until || 0), Number(player.heat || 90))}
              data-testid="arrest-run-blockade-btn"
            >
              <Car className="h-4 w-4 shrink-0" />
              <span>Run the Blockade (60s 3D Escape)</span>
            </Btn>
          )}
          <Btn
            variant="ghost"
            className="w-full py-2.5 text-xs flex items-center justify-center gap-2 font-black border-[#3B82F6]/60 bg-[#141C2B] text-sky-300"
            onClick={() => setShowCell3D(true)}
            data-testid="view-holding-cell-3d-btn"
          >
            <Building2 className="h-4 w-4 text-sky-400 shrink-0" />
            <span>Inspect Holding Cell (3D Precinct)</span>
          </Btn>
          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-display uppercase tracking-widest text-[#9A4B06] dark:text-gold font-black">Post Bail / Pay Bribe</div>
            <div className="space-y-2">
              <Btn
                variant={canClean ? "green" : "ghost"}
                className="w-full py-3 text-xs flex items-center justify-between px-3.5 font-black"
                onClick={() => handlePayBribe("clean")}
                disabled={!canClean}
                data-testid="post-bail-clean-btn"
              >
                <div className="flex items-center gap-2"><Coins className="h-4 w-4 shrink-0" /><span>Pay Clean</span></div>
                <span className="font-mono text-sm font-black">{cedi(bailClean)}</span>
              </Btn>
              <Btn
                variant={canDirty ? "gold" : "ghost"}
                className="w-full py-3 text-xs flex items-center justify-between px-3.5 font-black"
                onClick={() => handlePayBribe("dirty")}
                disabled={!canDirty}
                data-testid="post-bail-dirty-btn"
              >
                <div className="flex items-center gap-2"><Coins className="h-4 w-4 shrink-0" /><span>Pay Dirty</span></div>
                <span className="font-mono text-sm font-black">{cedi(bailDirty)}</span>
              </Btn>
              {canLawyer && (
                <Btn variant="ghost" className="w-full py-2.5 text-xs flex items-center justify-between px-3.5" onClick={() => handlePayBribe("lawyer")} data-testid="post-bail-lawyer-btn" >
                  <div className="flex items-center gap-2"><Scale className="h-4 w-4 text-[#075985] dark:text-sky-400" /><span>Use Lawyer Shield</span></div>
                  <span className="font-mono text-[11px] font-bold text-[#075985] dark:text-sky-300">1 Available</span>
                </Btn>
              )}
            </div>
            {!canBail && (
              <div className="rounded-[4px] border border-[#16181D]/40 bg-[#FDECEA] dark:bg-red-950/35 px-3 py-2 text-[10px] text-[#B91C1C] dark:text-rose-300 font-bold uppercase flex items-center justify-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>Insufficient funds for bribe. Wait for timer to release.</span>
              </div>
            )}
          </div>
        </div>
      </div>
      {showCell3D && <PoliceStationView topMost onClose={() => setShowCell3D(false)} />}
    </div>,
    document.body
  );
}
