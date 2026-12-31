import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Building2, ChevronRight, Crosshair, Factory, Info, Landmark, Lock, Shield, Store, X, ZoomIn, ZoomOut } from "lucide-react";
import type { BuildingFunctionItem, ZoomableBuildingZone } from "./BuildingZoomZoneSystem";

function CategoryIcon({ category, className }: { category: ZoomableBuildingZone["category"]; className?: string }) {
  if (category === "land") return <Store className={className} />;
  if (category === "facility") return <Shield className={className} />;
  if (category === "landmark") return <Landmark className={className} />;
  if (category === "chain") return <Factory className={className} />;
  return <Building2 className={className} />;
}

export function BuildingFunctionsModal({
  building,
  isZoomedInside,
  onClose,
  onZoomIntoBuilding,
  onZoomOut,
  onRunFunction,
  renderPlotUI,
  renderFacilityUI,
}: {
  building: ZoomableBuildingZone | null;
  isZoomedInside: boolean;
  onClose: () => void;
  onZoomIntoBuilding: (building: ZoomableBuildingZone) => void;
  onZoomOut: () => void;
  onRunFunction: (fn: BuildingFunctionItem, building: ZoomableBuildingZone) => void;
  renderPlotUI?: (plotId: number) => React.ReactNode;
  renderFacilityUI?: (slotIdx: number) => React.ReactNode;
}) {
  useEffect(() => {
    if (!building) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [building, onClose]);
  if (!building || typeof document === "undefined") return null;
  const isLandPlot = building.category === "land" && typeof building.plotId === "number" && Boolean(renderPlotUI);
  const isFacilityPlot = building.category === "facility" && typeof building.facilitySlotIdx === "number" && Boolean(renderFacilityUI);
  const isPlotModal = isLandPlot || isFacilityPlot;
  const isLandmarkView = building.category === "landmark" || building.category === "chain";
  const overlaySafeStyle: React.CSSProperties = {
    paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))",
    paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",
  };
  const statGridCols = building.stats.length === 1 ? "grid-cols-1" : building.stats.length === 3 ? "grid-cols-3" : "grid-cols-2";
  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 backdrop-blur-[2px] px-3 sm:px-4 touch-pan-y overscroll-contain"
      style={overlaySafeStyle}
      data-testid="building-functions-modal"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={building.name}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-md flex-col overflow-hidden rounded-[8px] border-2 border-[#16181D] comic-grid-bg shadow-[4px_4px_0_#16181D] max-h-[82dvh]"
      >
        <div className="comic-dark flex shrink-0 items-center justify-between gap-2.5 border-b-2 border-[#16181D] bg-[#1A1E26] px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#2A303C] bg-[#242A35] text-[#EA8C22]"><CategoryIcon category={building.category} className="h-4.5 w-4.5" /></div>
            <div className="min-w-0">
              <div className="font-display text-base uppercase tracking-wide text-[#EA8C22] truncate leading-tight">{building.name}</div>
              <div className="text-[10.5px] font-mono text-[#94A3B8] truncate">{building.zoneBadge} · {building.subtitle}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-press flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#2A303C] bg-[#242A35] text-[#F4EFE1] hover:border-[#EA8C22] hover:text-[#EA8C22]"
            aria-label={isPlotModal ? "Close plot editor" : "Close building view"}
            data-testid="close-building-functions-btn"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-3.5 space-y-3">
          {!isZoomedInside ? (
            <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-3.5 shadow-[2px_2px_0_#16181D] space-y-2.5">
              <div className="flex items-center gap-2 font-display text-sm uppercase tracking-wide text-zinc-100">
                <Lock className="h-4 w-4 shrink-0 text-[#D97712] dark:text-[#EA8C22]" />
                <span>Zoom Into {building.name}</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">Move closer on the 3D map to inspect this location and open its controls.</p>
              <button
                type="button"
                onClick={() => onZoomIntoBuilding(building)}
                data-testid="zoom-into-building-btn"
                className="btn-press flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] px-3 py-2 font-display text-xs uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#16181D] hover:bg-[#F59E0B]"
              >
                <ZoomIn className="h-4 w-4" />
                <span>Zoom Camera Inside</span>
              </button>
            </div>
          ) : isPlotModal ? (
            isLandPlot ? renderPlotUI!(building.plotId!) : renderFacilityUI!(building.facilitySlotIdx!)
          ) : isLandmarkView ? (
            <>
              {building.about && (
                <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] space-y-1.5" data-testid="landmark-about-card">
                  <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-[#9A4B06] dark:text-[#EA8C22]">
                    <Info className="h-3.5 w-3.5 shrink-0" />
                    <span>About This Landmark</span>
                  </div>
                  <p className="text-xs text-zinc-200 leading-relaxed">{building.about}</p>
                </div>
              )}
              {building.facts && building.facts.length > 0 && (
                <div className="rounded-[6px] border-2 border-[#16181D] bg-[#FFF8EB] dark:bg-[#1E222B] p-3 shadow-[2px_2px_0_#16181D] space-y-2" data-testid="landmark-facts-card">
                  <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-[#9A4B06] dark:text-[#EA8C22]">
                    <BookOpen className="h-3.5 w-3.5 shrink-0" />
                    <span>Interesting Facts</span>
                  </div>
                  <ul className="space-y-2">
                    {building.facts.map((fact, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-zinc-200 leading-snug">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-[1px] bg-[#D97712] dark:bg-[#EA8C22]" />
                        <span>{fact}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {building.functions.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between border-b border-[#16181D]/15 dark:border-zinc-700 pb-1">
                    <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-zinc-400">Nearby Actions</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#0F6B3D] dark:text-[#22C55E]"><Crosshair className="h-3 w-3" /> In Zone</span>
                  </div>
                  <div className="space-y-2">
                    {building.functions.map((fn) => (
                      <button
                        key={fn.id}
                        type="button"
                        onClick={() => onRunFunction(fn, building)}
                        data-testid={`building-fn-${fn.id}`}
                        className="group btn-press flex w-full items-center justify-between gap-3 rounded-[6px] border-2 border-[#16181D] bg-surface px-3 py-2.5 text-left shadow-[2px_2px_0_#16181D] hover:border-[#D97712] dark:hover:border-[#EA8C22]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-1.5 min-w-0">
                            <span className="font-display text-sm uppercase tracking-wide text-zinc-100 truncate">{fn.label}</span>
                            {fn.badge && (<span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider text-[#9A4B06] dark:text-[#EA8C22]"> · {fn.badge} </span>)}
                          </div>
                          <div className="mt-0.5 text-xs text-zinc-400 leading-snug">{fn.desc}</div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-[#D97712] dark:group-hover:text-[#EA8C22]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {building.stats.length > 0 && (
                <div className={`grid ${statGridCols} gap-2`}>
                  {building.stats.map((st, idx) => (
                    <div key={`${st.label}_${idx}`} className="rounded-[6px] border-2 border-[#16181D] bg-surface comic-tile-grid px-2.5 py-2 shadow-[2px_2px_0_#16181D]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 truncate">{st.label}</div>
                      <div className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-zinc-100 tabular-nums truncate">{st.value}</div>
                    </div>
                  ))}
                </div>
              )}
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-[#16181D]/15 dark:border-zinc-700 pb-1">
                  <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-zinc-400">Building Functions · {building.functions.length}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#0F6B3D] dark:text-[#22C55E]"><Crosshair className="h-3 w-3" /> In Zone</span>
                </div>
                <div className="space-y-2">
                  {building.functions.map((fn) => (
                    <button
                      key={fn.id}
                      type="button"
                      onClick={() => onRunFunction(fn, building)}
                      data-testid={`building-fn-${fn.id}`}
                      className="group btn-press flex w-full items-center justify-between gap-3 rounded-[6px] border-2 border-[#16181D] bg-surface px-3 py-2.5 text-left shadow-[2px_2px_0_#16181D] hover:border-[#D97712] dark:hover:border-[#EA8C22]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="font-display text-sm uppercase tracking-wide text-zinc-100 truncate">{fn.label}</span>
                          {fn.badge && (<span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider text-[#9A4B06] dark:text-[#EA8C22]"> · {fn.badge} </span>)}
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-400 leading-snug">{fn.desc}</div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-[#D97712] dark:group-hover:text-[#EA8C22]" />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
        {(isZoomedInside || isPlotModal) && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-[#16181D] bg-[#E8E1CF] dark:bg-[#14171E] px-3 py-2">
            <button
              type="button"
              onClick={() => onZoomIntoBuilding(building)}
              className="btn-press flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[4px] border-2 border-[#16181D] bg-surface py-1.5 font-display text-xs uppercase tracking-wider text-zinc-100 shadow-[2px_2px_0_#16181D] hover:border-[#D97712] dark:hover:border-[#EA8C22]"
            >
              <ZoomIn className="h-3.5 w-3.5 text-[#D97712] dark:text-[#EA8C22]" />
              <span>Recenter</span>
            </button>
            <button
              type="button"
              onClick={() => {onClose(); onZoomOut();}}
              className="btn-press flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[4px] border-2 border-[#16181D] bg-surface py-1.5 font-display text-xs uppercase tracking-wider text-zinc-100 shadow-[2px_2px_0_#16181D] hover:border-[#D97712] dark:hover:border-[#EA8C22]"
            >
              <ZoomOut className="h-3.5 w-3.5 text-[#D97712] dark:text-[#EA8C22]" />
              <span>Zoom Out</span>
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export default BuildingFunctionsModal;
