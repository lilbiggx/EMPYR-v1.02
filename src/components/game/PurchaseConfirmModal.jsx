import React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AlertTriangle, Coins, ShieldCheck, Wrench, Sparkles, TrendingUp, X } from "lucide-react";
import { useGame } from "../../store/game";
import { Btn } from "./ui";
const CATEGORY_ICON = {repair: Wrench, upgrade: Sparkles, purchase: Coins, sale: TrendingUp,};
export default function PurchaseConfirmModal() {
  const pendingConfirm = useGame((s) => s.pendingConfirm);
  const confirmPendingAction = useGame((s) => s.confirmPendingAction);
  const cancelPendingAction = useGame((s) => s.cancelPendingAction);
  if (!pendingConfirm) return null;
  const Icon = CATEGORY_ICON[pendingConfirm.category] || Coins;
  const isSale = pendingConfirm.category === "sale";
  const displayDescription = pendingConfirm.description;
  const isFreeStarterBiz = String(pendingConfirm.itemLabel || "").startsWith("Auntie Esi's Chop Bar") || String(pendingConfirm.itemLabel || "").startsWith("Okada Parcel Runs");
  const displayCostText = isFreeStarterBiz ? "GH₵0 (FREE)" : pendingConfirm.costText;
  return (
    <DialogPrimitive.Root open={Boolean(pendingConfirm)} onOpenChange={(open) => {if (!open) cancelPendingAction();}} >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[165] bg-black/80 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          data-testid="purchase-confirm-modal"
          className="fixed left-[50%] top-[50%] z-[165] w-[calc(100vw-2rem)] max-w-sm max-h-[88dvh] flex flex-col overflow-hidden translate-x-[-50%] translate-y-[-50%] rounded-[10px] border-2 border-[#16181D] comic-grid-bg shadow-[4px_4px_0_#16181D] focus:outline-none"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#16181D] bg-[#1A1E26] py-2.5 pl-3.5 pr-2">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#090A0D] ${isSale ? "bg-[#147A46] text-[#FFFDF8]" : "bg-[#EA8C22] text-[#16181D]"}`} >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <DialogPrimitive.Title className={`font-display text-base uppercase tracking-wide leading-tight truncate ${isSale ? "text-[#5FC48C]" : "text-[#EA8C22]"}`} >{pendingConfirm.title}</DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-0.5 text-xs font-bold text-[#F4EFE1] truncate">{pendingConfirm.itemLabel}</DialogPrimitive.Description>
              </div>
            </div>
            <button
              type="button"
              onClick={cancelPendingAction}
              aria-label="Close"
              title="Close"
              className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#090A0D] bg-[#242A35] text-[#F4EFE1] hover:border-[#EA8C22] hover:text-[#EA8C22]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-3.5 space-y-3">
            {pendingConfirm.levelChange && (
              <div
                className="inline-flex items-center rounded-[4px] border-2 border-[#16181D] bg-[#FFF4E0] dark:bg-amber-950/60 px-2.5 py-0.5 font-mono text-[10px] font-black uppercase text-[#9A4B06] dark:text-gold"
                data-testid="purchase-confirm-level"
              >
                {pendingConfirm.levelChange}
              </div>
            )}
            {displayDescription && (
              <div className="rounded-[4px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] space-y-1" data-testid="purchase-confirm-description" >
                <div className="text-[10px] font-mono font-black uppercase tracking-wider text-zinc-400"> {pendingConfirm.category === "upgrade" ? "Upgrade Description" : "Item Details"} </div>
                <p className="text-xs font-medium text-zinc-100 leading-relaxed break-words">{displayDescription}</p>
              </div>
            )}
            <div className="rounded-[4px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-zinc-400"> {pendingConfirm.costLabel || "Total Cost"} </span>
              <span className={`font-mono text-sm font-black text-right ${isSale || isFreeStarterBiz ? "text-[#0F6B3D] dark:text-kgreen" : "text-[#9A4B06] dark:text-gold"}`} data-testid="purchase-confirm-cost" >
                {displayCostText}
              </span>
            </div>
            <div className="flex items-start gap-2 rounded-[4px] border-2 border-[#16181D] bg-[#FFF4E0] dark:bg-amber-950/35 p-2.5 text-xs font-medium text-[#7C3A03] dark:text-amber-200 leading-relaxed">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97712] dark:text-amber-400 mt-0.5" />
              <span> {pendingConfirm.warning || "This action cannot be undone. Purchases, repairs, and upgrades are permanent."} </span>
            </div>
          </div>
          <div className="shrink-0 border-t-2 border-[#16181D] bg-[#E8E1CF] dark:bg-[#14171E] p-3 flex gap-2">
            <Btn type="button" variant="ghost" onClick={cancelPendingAction} className="flex-1" data-testid="purchase-confirm-cancel" >Cancel</Btn>
            <Btn type="button" variant={isSale ? "green" : "gold"} onClick={confirmPendingAction} className="flex-1 font-black" data-testid="purchase-confirm-submit" >
              <ShieldCheck className="h-4 w-4" />
              <span>Confirm</span>
            </Btn>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
