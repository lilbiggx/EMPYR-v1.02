import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Radio } from "lucide-react";
import { toast } from "../../lib/toastGate";
import { useGame } from "../../store/game";
import { cedi } from "../../lib/fmt";
import { Btn } from "./ui";
export default function AdModal() {
  const ad = useGame((s) => s.ad);
  const closeAd = useGame((s) => s.closeAd);
  const act = useGame((s) => s.act);
  const [left, setLeft] = useState(5);
  useEffect(() => {
    if (!ad) return;
    setLeft(5);
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, [ad]);
  if (!ad || typeof document === "undefined") return null;
  const claim = () => {act("ad_reward", { kind: ad }, {onResult: (r) => toast.success(ad === "double" ? `Doubled! +${cedi(r.earned)}` : "Stores restocked, chale!"),}); closeAd();};
  return createPortal(
    <div
      className="fixed inset-0 z-[135] flex items-start sm:items-center justify-center overflow-y-auto touch-pan-y overscroll-contain bg-black/85 backdrop-blur-[2px] p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      data-testid="ad-modal"
    >
      <div className="my-auto max-h-[88dvh] w-full max-w-sm flex flex-col overflow-hidden rounded-[6px] border-2 border-[#16181D] comic-grid-bg shadow-[4px_4px_0_#16181D]">
        <div className="flex shrink-0 items-center gap-2.5 border-b-2 border-[#16181D] bg-[#1A1E26] px-4 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#090A0D] bg-[#EA8C22] text-[#16181D]"><Radio className="h-4 w-4" /></div>
          <div className="min-w-0 text-left">
            <div className="text-[9.5px] font-mono font-bold uppercase tracking-widest text-[#94A3B8]">Underworld Broadcast · Sponsor</div>
            <h2 className="font-display text-lg uppercase tracking-wide text-[#EA8C22] leading-tight truncate">Chale Cola</h2>
          </div>
        </div>
        <div className="kente h-1.5 w-full shrink-0 border-b border-[#16181D]" />
        <div className="p-5 text-center space-y-4">
          <p className="text-xs font-medium text-zinc-300 leading-relaxed">The cold drink every boss trusts.</p>
          <div className="mx-auto flex h-20 w-24 items-center justify-center rounded-[6px] border-2 border-[#16181D] bg-surface shadow-[2px_2px_0_#16181D]">
            <span className="font-display text-5xl text-[#9A4B06] dark:text-gold" data-testid="ad-countdown">{left}</span>
          </div>
        </div>
        <div className="shrink-0 border-t-2 border-[#16181D] bg-[#E8E1CF] dark:bg-[#14171E] p-3 grid grid-cols-1 gap-2">
          <Btn disabled={left > 0} onClick={claim} data-testid="ad-claim-btn"> {left > 0 ? "Wait small..." : "Claim reward"} </Btn>
          <Btn variant="ghost" onClick={closeAd} data-testid="ad-close-btn">No thanks</Btn>
        </div>
      </div>
    </div>,
    document.body
  );
}
