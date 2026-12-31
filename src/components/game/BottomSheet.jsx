import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, X } from "lucide-react";
import { UI_LAYERS } from "../../lib/uiLayers";
let activeCompoundSheetDepth = 0;
let activeMenuSheetDepth = 0;
export default function BottomSheet({
  title,
  kicker,
  onClose,
  onBack,
  hideCloseButton = false,
  headerActions = null,
  children,
  testid = "sheet",
  maxH = "82dvh",
  footer = null,
  footerFlush = false,
  topVisual = null,
  fullBleed = false,
  layer = "menu",
  zIndex,
}) {
  const isCompound = layer === "compound";
  const [stackLevel] = useState(() => {
    if (isCompound) {
      activeCompoundSheetDepth += 1;
      return activeCompoundSheetDepth;
    }
    activeMenuSheetDepth += 1;
    return activeMenuSheetDepth;
  });
  useEffect(() => {
    return () => {
      if (isCompound) {
        activeCompoundSheetDepth = Math.max(0, activeCompoundSheetDepth - 1);
      } else {
        activeMenuSheetDepth = Math.max(0, activeMenuSheetDepth - 1);
      }
    };
  }, [isCompound]);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (typeof document === "undefined") return null;
  const defaultZ = isCompound
    ? Math.min(UI_LAYERS.COMPOUND_SHEET_MAX, UI_LAYERS.COMPOUND_SHEET_BASE + stackLevel * 2)
    : Math.min(UI_LAYERS.MENU_SHEET_MAX, UI_LAYERS.MENU_SHEET_BASE + stackLevel * 4);
  const computedZ = typeof zIndex === "number" ? zIndex : defaultZ;
  const safeMaxH = typeof maxH === "string" && maxH.endsWith("dvh") ? `min(${maxH.replace("dvh", "vh")}, ${maxH})` : maxH;
  return createPortal(
    <div
      className={`fixed inset-0 flex ${topVisual ? "flex-col items-center justify-end bg-[#05070B]/86" : "items-end lg:items-center justify-center bg-[#05070B]/80 lg:p-4"}`}
      style={{zIndex: computedZ, paddingLeft: "env(safe-area-inset-left, 0px)", paddingRight: "env(safe-area-inset-right, 0px)", ...(topVisual ? { paddingTop: "max(0.5rem, env(safe-area-inset-top, 0px))" } : {}),}}
      onClick={onClose}
      data-testid={`${testid}-backdrop`}
    >
      {topVisual && (
        <div className="sheet-up mx-auto flex min-h-[180px] w-full min-w-0 max-w-2xl lg:max-w-4xl flex-1 overflow-hidden px-0" onClick={(e) => e.stopPropagation()} data-testid={`${testid}-top-visual`} >
          {topVisual}
        </div>
      )}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testid}
        onClick={(e) => e.stopPropagation()}
        className={`sheet-up mx-auto flex w-full min-w-0 max-w-2xl lg:max-w-4xl flex-col overflow-hidden ${
          topVisual ? "rounded-t-none border-t border-t-gold/45" : "rounded-t-[18px] lg:rounded-[16px] border-t lg:border-b border-zinc-700/80 dark:border-amber-400/20"
        } border-x border-zinc-700/80 dark:border-amber-400/20 bg-ink text-zinc-100 shadow-[0_-18px_52px_rgba(0,0,0,0.62)]`}
        style={{maxHeight: safeMaxH, ...(fullBleed ? { height: safeMaxH } : {}), paddingBottom: fullBleed || footerFlush ? "0px" : "env(safe-area-inset-bottom, 0px)",}}
      >
        <div className="kente-trim shrink-0" aria-hidden="true" />
        {!topVisual && (<div className="flex shrink-0 justify-center bg-surface dark:bg-[#0F1520] pt-1.5 pb-0.5 lg:hidden"> <span className="h-1 w-9 rounded-full bg-amber-400/30" aria-hidden="true" /> </div>)}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-zinc-800/80 dark:border-white/[0.08] bg-surface dark:bg-[#0F1520] py-1.5 pl-3 pr-2">
          <div className="min-w-0 flex items-center gap-2">
            {typeof onBack === "function" && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                title="Go Back"
                data-testid={`${testid}-back`}
                className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] border border-zinc-800 dark:border-white/[0.08] bg-surface2 text-zinc-200 hover:border-gold hover:text-gold"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
            )}
            <div className={`min-w-0 flex flex-col ${typeof onBack === "function" ? "" : "pl-0.5"}`}>
              <h2 className="truncate font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.05em] leading-tight text-gold" data-testid={`${testid}-title`} >{title}</h2>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {headerActions}
            {!hideCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                title="Close to 3D Map"
                data-testid={`${testid}-close`}
                className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] border border-zinc-800 dark:border-white/[0.08] bg-surface2 text-zinc-200 hover:border-gold hover:text-gold"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        <div
          className={fullBleed ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-0" : "min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-2.5 sm:p-3"}
          style={fullBleed ? { paddingBottom: footer ? "0px" : "env(safe-area-inset-bottom, 0px)" } : { paddingBottom: footer ? "0.5rem" : "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
        >
          {children}
        </div>
        {footer && (<div className={`shrink-0 border-t border-zinc-800/80 dark:border-white/[0.08] bg-surface dark:bg-[#0F1520] ${footerFlush ? "p-0" : "p-2.5"}`} > {footer} </div>)}
      </div>
    </div>,
    document.body
  );
}
