import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Compass, CheckCircle2, Loader2, LogOut } from "lucide-react";
import { useGame } from "../../store/game";
export interface EmpirePreloadStatus {
  ready: boolean;
  progress: number;
}
export default function EmpireGoOutModal({preloadStatus,}: {preloadStatus: EmpirePreloadStatus;}) {
  const open = useGame((s) => s.empireExitPromptOpen);
  const confirmGoOutToEmpire = useGame((s) => s.confirmGoOutToEmpire);
  const cancelGoOutToEmpire = useGame((s) => s.cancelGoOutToEmpire);
  if (!open) return null;
  const pct = Math.max(4, Math.min(100, Math.round(preloadStatus?.progress ?? 6)));
  const isReady = Boolean(preloadStatus?.ready);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(nextOpen) => {if (!nextOpen) cancelGoOutToEmpire();}} >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[135] bg-black/75 backdrop-blur-xs" />
        <DialogPrimitive.Content
          data-testid="empire-go-out-modal"
          className="fixed left-[50%] top-[50%] z-[135] w-[calc(100vw-2rem)] max-w-sm translate-x-[-50%] translate-y-[-50%] rounded-[6px] border-[3px] border-[#090a0d] bg-[#f4ebd9] text-[#14161b] shadow-[7px_7px_0_#090a0d] overflow-hidden focus:outline-none"
        >
          <div className="flex items-center justify-between border-b-[3px] border-[#090a0d] bg-[#f5a623] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#090a0d]" strokeWidth={2.5} />
              <DialogPrimitive.Title className="font-display text-base font-black uppercase tracking-wider text-[#090a0d] leading-none">Go Outside?</DialogPrimitive.Title>
            </div>
            <span className="font-mono text-[11px] font-extrabold tabular-nums text-[#090a0d]">{isReady ? "READY" : `${pct}%`}</span>
          </div>
          <div className="p-4 space-y-3.5">
            <DialogPrimitive.Description className="text-sm font-bold text-[#16181D] leading-snug">Do you want to go out to the 3D Empyr Map?</DialogPrimitive.Description>
            <div className="rounded-[4px] border-2 border-[#090a0d] bg-[#e9dec6] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#14161b]">
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  {isReady ? (<CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#147a46]" />) : (<Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#d97712]" />)}
                  <span className="truncate">{isReady ? "Empyr Map loaded & ready outside" : "Loading Empyr Map in background..."}</span>
                </span>
                <span className="font-mono text-[10px] font-extrabold tabular-nums text-[#5c5a55] shrink-0">{pct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-[2px] border-2 border-[#090a0d] bg-[#dfd4bc]">
                <div className={`h-full transition-[width] duration-150 ease-out ${isReady ? "bg-[#147a46]" : "bg-[#f5a623]"}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={cancelGoOutToEmpire}
                data-testid="empire-go-out-cancel"
                className="btn-press flex-1 rounded-[4px] border-2 border-[#090a0d] bg-[#fffdf8] px-3 py-2 font-display text-xs font-black uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#090a0d] hover:bg-[#efe9da]"
              >
                No, Stay
              </button>
              <button
                type="button"
                onClick={confirmGoOutToEmpire}
                data-testid="empire-go-out-confirm"
                className="btn-press flex-1 inline-flex items-center justify-center gap-1.5 rounded-[4px] border-2 border-[#090a0d] bg-[#147a46] px-3 py-2 font-display text-xs font-black uppercase tracking-wider text-[#fffdf8] shadow-[2px_2px_0_#090a0d] hover:bg-[#11683b]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Yes, Go Out</span>
              </button>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
