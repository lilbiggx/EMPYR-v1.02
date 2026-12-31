import { useState } from "react";
import {Store, Building2, Lock, Plus, Coins, UserCheck, ChevronRight,} from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useGame } from "../../store/game";
import { getTurfPlotStoryGate } from "../../store/slices/storySlice";
import { useNow } from "../../hooks/useNow";
import { cedi, fmt, dur, big } from "../../lib/fmt";
import BottomSheet from "./BottomSheet";
import { HustleIcon, HUSTLE_COLORS, HustlePicker, ClaimFirstBusiness } from "./LandSlots";
import { accruedPlot, activeAssignedFrontCrew, activeAssignedHustleCrew, hustleRate, hustleCond, hustleManagers, conditionTier } from "../../engine/gameEngine";
import { getRushHustleFee } from "../../lib/valueOverrides";
import { toast } from "../../lib/toastGate";
export default function AllPlotsManagerSheet({ isOpen, onClose, onSelectPlot, zIndex }) {if (!isOpen) return null; return <AllPlotsManagerSheetInner onClose={onClose} onSelectPlot={onSelectPlot} zIndex={zIndex} />;}
function AllPlotsManagerSheetInner({ onClose, onSelectPlot, zIndex }) {
  const { player: p, derived: d, config, act, storyProgress } = useGame(useShallow((s) => ({player: s.player, derived: s.derived, config: s.config, act: s.act, storyProgress: s.storyProgress,})));
  const now = useNow(1000);
  const [filter, setFilter] = useState("all");
  const [pickerLand, setPickerLand] = useState(null);
  const clean = big(p.clean);
  const dirty = big(p.dirty);
  const landPlots = d.land || [];
  const totalPendingDirty = (p.player_plots || []).reduce((s, pl) => {
    if (!pl.isUnlocked || !pl.hustleID) return s;
    const mgrs = hustleManagers(p, pl.hustleID, pl.plotID);
    if (mgrs.length > 0) return s;
    return s + accruedPlot(p, pl.plotID, now);
  }, 0);
  const firstClaimed = Boolean(d?.first_business_claimed);
  const hustlesCount = landPlots.filter((pl) => Boolean(pl.hustle)).length;
  const frontsCount = landPlots.filter((pl) => Boolean(pl.frontID && pl.frontObj)).length;
  const filteredPlots = landPlots.filter((pl) => {
    const isHustle = Boolean(pl.hustle);
    const isFront = Boolean(pl.frontID && pl.frontObj);
    const isBuildingFront = Boolean(pl.building?.fid || pl.building?.kind === "front");
    if (filter === "hustles") return isHustle || (Boolean(pl.building) && !isBuildingFront);
    if (filter === "fronts") return isFront || isBuildingFront;
    if (filter === "attention") {
      const cond = pl.hustleID ? hustleCond(p, pl.hustleID, pl.plotID) : 100;
      const isHustleWorn = Boolean(pl.hustle && cond < 50);
      const isFrontWorn = Boolean(isFront && pl.front?.condition_state === "critical");
      const frontBatchReady = Boolean(isFront && (p.batches || []).some((b) => b.front === pl.frontID && b.end <= now));
      const isBuildingDone = Boolean(pl.building && Math.max(0, pl.building.end - now) <= 0);
      const canUnlock = !pl.isUnlocked && firstClaimed && getTurfPlotStoryGate(pl.plotID, storyProgress).allowed && clean >= big(pl.plotUnlockFee || 0);
      const isEmpty = Boolean(pl.isUnlocked && !pl.hustleID && !pl.frontID && !pl.building);
      const mgrs = pl.hustleID ? hustleManagers(p, pl.hustleID, pl.plotID) : [];
      const hasCollectReady = Boolean(pl.hustle && mgrs.length === 0 && accruedPlot(p, pl.plotID, now) > 0);
      const needsStarterClaim = !firstClaimed && pl.plotID === 0;
      return (isHustleWorn || isFrontWorn || frontBatchReady || isBuildingDone || canUnlock || isEmpty || hasCollectReady || needsStarterClaim);
    }
    return true;
  });
  return (
    <>
      <BottomSheet title="All Plots" kicker={`${landPlots.length || 33} Unified Turf Plots · Hustles & Fronts`} onClose={onClose} testid="all-plots-sheet" maxH="82vh" zIndex={zIndex} >
        <div className="space-y-2 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-1.5 text-[11px] font-mono tabular-nums">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 font-bold text-gold"><Store className="h-3.5 w-3.5" />{hustlesCount}</span>
              <span className="inline-flex items-center gap-1 font-bold text-teal-400"><Building2 className="h-3.5 w-3.5" />{frontsCount}</span>
              <span className="text-zinc-500">/ {landPlots.length || 33}</span>
            </div>
            <div className="flex items-center gap-2 text-zinc-400">
              <span><b className="text-kgreen">{cedi(p.clean)}</b></span>
              <span><b className="text-gold">{cedi(p.dirty)}</b></span>
              {totalPendingDirty > 0 && (
                <button
                  type="button"
                  onClick={() => act("collect", { hid: "all" }, {onResult: (r) => {const amt = Number(r?.collected || 0); if (amt > 0) toast.success(`Collected ${cedi(amt)} dirty cash!`);},})}
                  className="btn-press inline-flex items-center gap-1 rounded-[5px] bg-kgreen px-2 py-1 text-[10px] font-bold uppercase text-ink"
                  title="Collect all accrued dirty cash from unmanaged hustles"
                >
                  <Coins className="h-3 w-3" />
                  <span>+{cedi(totalPendingDirty)}</span>
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-4 gap-0.5 rounded-[7px] border border-zinc-800 bg-zinc-950/80 p-0.5 text-[10px] font-mono font-bold uppercase tracking-wider">
            {[
              { id: "all", label: "All", count: landPlots.length || 33 },
              { id: "hustles", label: "Hustles", count: hustlesCount },
              { id: "fronts", label: "Fronts", count: frontsCount },
              { id: "attention", label: "Alerts", count: null },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`btn-press h-7 rounded-[5px] text-center transition-colors tabular-nums ${
                  filter === tab.id ? "bg-gold text-ink" : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {tab.label}{tab.count !== null ? ` ${tab.count}` : ""}
              </button>
            ))}
          </div>
          {!firstClaimed && <ClaimFirstBusiness compact />}
          {filteredPlots.length === 0 ? (
            <div className="rounded-[5px] border border-dashed border-zinc-700 bg-zinc-900 p-4 text-center text-xs text-zinc-400">
              {filter === "fronts" ? "No laundering fronts placed yet. Equip any Front on an unlocked plot." : filter === "hustles" ? "No active side hustles on your plots yet." : "No plots require attention right now."}
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredPlots.map((pl) => {
                const plotIdx = pl.plotID;
                const isLocked = !pl.isUnlocked;
                const isBuilding = Boolean(pl.building);
                const isFrontBuilt = Boolean(pl.frontID && pl.frontObj);
                const isHustleBuilt = Boolean(pl.hustle);
                const isBuilt = isHustleBuilt || isFrontBuilt;
                const fee = Number(pl.plotUnlockFee || 0);
                const canAffordUnlock = clean >= big(fee);
                const managersList = pl.hustleID ? hustleManagers(p, pl.hustleID, plotIdx) : [];
                const canRepairHustle = Boolean(pl.hustleID && activeAssignedHustleCrew(p, pl.hustleID, now, plotIdx).length > 0);
                const accrued = isHustleBuilt ? accruedPlot(p, plotIdx, now) : 0;
                const h = pl.hustle ? (config.hustles || []).find((x) => x.id === pl.hustleID) : null;
                const buildingF = pl.building?.fid ? (config.fronts || []).find((x) => x.id === pl.building.fid) : null;
                const buildingH = pl.building?.hid ? (config.hustles || []).find((x) => x.id === pl.building.hid) : null;
                const rate = h ? hustleRate(h, 1, p, now, plotIdx) : 0;
                const plotCond = Math.round(pl.hustleID ? hustleCond(p, pl.hustleID, plotIdx) : 100);
                const plotCondState = conditionTier(plotCond);
                const fid = pl.frontID;
                const fObj = pl.frontObj;
                const fd = pl.front || (fid ? d.fronts?.[fid] : null) || {};
                const frontCap = fd.cap || fObj?.cap || 0;
                const frontCond = fd.condition !== undefined ? Math.round(fd.condition) : 100;
                const frontCritical = fd.condition_state === "critical";
                const canRepairFront = Boolean(fid && activeAssignedFrontCrew(p, fid, now));
                const batch = fid ? (p.batches || []).find((b) => b.front === fid) : null;
                const cds = d.cooldowns || {};
                const frontLeft = fid ? Math.max(0, (cds.front_until?.[fid] || 0) - now) : 0;
                const activeWashingCount = (p.batches || []).filter((b) => Number(b.end || 0) > now).length;
                const maxWashesActive = activeWashingCount >= 2;
                const maxWash = dirty < big(frontCap) ? dirty : big(frontCap);
                const plotStoryGate = getTurfPlotStoryGate(plotIdx, storyProgress);
                const canWashNow = isFrontBuilt && !batch && !d.is_arrested && !frontCritical && !maxWashesActive && frontLeft <= 0 && maxWash > 0n;
                return (
                  <div
                    key={`unified_plot_${plotIdx}`}
                    className={`flex flex-col gap-1.5 rounded-[5px] border p-2.5 transition-colors ${
                      isLocked
                        ? "border-zinc-800 bg-zinc-900"
                        : isBuilding
                        ? "border-gold/45 bg-gold/10"
                        : isFrontBuilt ? "border-zinc-700 bg-surface hover:border-teal-500/60" : isHustleBuilt ? "border-zinc-700 bg-surface hover:border-gold/60" : "border-dashed border-zinc-700 bg-zinc-900"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-zinc-700 ${
                            isFrontBuilt ? "bg-teal-500/15 text-teal-700 dark:text-teal-700 dark:text-teal-300" : isLocked ? "bg-ink text-zinc-500" : "bg-surface2 text-gold"
                          }`}
                          style={!isFrontBuilt && pl.hustleID ? { color: HUSTLE_COLORS[pl.hustleID] || "#C5A059" } : undefined}
                        >
                          {isFrontBuilt ? (
                            <Building2 className="h-4 w-4 text-teal-700 dark:text-teal-300" />
                          ) : pl.hustleID ? (<HustleIcon hid={pl.hustleID} className="h-4 w-4" />) : isLocked ? (<Lock className="h-3.5 w-3.5 text-zinc-500" />) : (<Plus className="h-4 w-4 text-gold" />)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-display text-xs uppercase text-zinc-100 truncate"> {plotIdx + 1}. {pl.streetName || `Plot ${plotIdx + 1}`} </span>
                            {!isLocked && !isBuilding && !isBuilt && (
                              <span className="shrink-0 rounded-[3px] border border-gold/40 bg-gold/10 px-1 py-px text-[9px] font-mono font-bold text-gold uppercase">Vacant</span>
                            )}
                            {isBuilding && (
                              <span className="shrink-0 rounded-[3px] border border-gold bg-[#B57B1B] dark:bg-[#C5A059] px-1 py-px text-[9px] font-mono font-black text-white dark:text-[#0E1117] uppercase">Building</span>
                            )}
                            {isFrontBuilt && (frontCritical || batch || frontLeft > 0) && (
                              <span
                                className={`shrink-0 rounded-[3px] px-1 py-px text-[9px] font-mono font-bold uppercase border ${
                                  frontCritical ? "border-blood bg-blood/10 text-rose-300" : "border-teal-500/40 bg-teal-500/15 text-teal-700 dark:text-teal-700 dark:text-teal-300"
                                }`}
                              >
                                {frontCritical ? "Critical" : batch ? batch.end <= now ? "Ready" : "Washing" : `Rest ${dur(frontLeft)}`}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[11px] text-zinc-300">
                            {isLocked && (
                              <span className={plotStoryGate.allowed ? "font-mono text-kgreen" : "font-semibold text-amber-400"}>
                                {!firstClaimed && plotIdx === 0
                                  ? "Free Starter Plot"
                                  : !plotStoryGate.allowed ? `Finish Turf #${plotStoryGate.requiredTurfNum} objectives first · ${cedi(fee)}` : `${cedi(fee)} clean to unlock`}
                              </span>
                            )}
                            {!isLocked && !isBuilding && !isBuilt && (<span className="text-zinc-400">Open slot · Equip any hustle or laundering front</span>)}
                            {isBuilding && (
                              <span className={buildingF ? "text-teal-700 dark:text-teal-300 font-mono" : "text-amber-300 font-mono"}>
                                {buildingF ? `${buildingF.name} (Front)` : buildingH?.name || pl.building?.fid || pl.building?.hid} · {dur(Math.max(0, (pl.building?.end || 0) - now))}
                              </span>
                            )}
                            {isFrontBuilt && (
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span className="font-bold text-teal-800 dark:text-teal-200"> {pl.customName || fObj?.name || fid} </span>
                                <span className="text-teal-700 dark:text-teal-400 font-mono">Cap {cedi(frontCap)}</span>
                                <span className={`font-mono ${frontCritical ? "text-blood font-bold" : "text-zinc-400"}`}>{frontCond}%{canRepairFront && frontCond < 100 ? " ▲" : ""}</span>
                                {batch && batch.end > now && (<span className="text-kgreen font-mono font-bold"> {dur(batch.end - now)} → {cedi(batch.out)} </span>)}
                              </div>
                            )}
                            {isHustleBuilt && (
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span className="font-bold text-zinc-100">{pl.customName || pl.hustle?.name}</span>
                                {plotCondState === "critical" ? (<span className="text-rose-400 font-bold uppercase">Shut Down</span>) : (<span className="text-kgreen font-mono font-bold">+{fmt(rate)}/m</span>)}
                                <span className={`font-mono font-bold ${plotCondState === "critical" ? "text-rose-400" : plotCondState === "worn" ? "text-amber-300" : "text-zinc-400"}`} >
                                  {plotCond}%{canRepairHustle && plotCond < 100 ? " ▲" : ""}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isLocked && (
                          !firstClaimed && plotIdx === 0 ? (
                            <button
                              type="button"
                              onClick={() => act("claim_first_business")}
                              className="btn-press flex items-center gap-1 rounded-[4px] border border-kgreen bg-[#147644] dark:bg-[#266D49] px-2.5 py-1.5 text-[10.5px] font-mono font-bold uppercase text-white"
                            >
                              Claim Free
                            </button>
                          ) : !firstClaimed ? (
                            <span className="text-[10px] font-mono text-zinc-500 px-1">Claim #1</span>
                          ) : !plotStoryGate.allowed ? (
                            <span title={plotStoryGate.reason} className="inline-flex items-center gap-1 rounded-[4px] border border-gold/35 bg-gold/10 px-2 py-1 text-[10px] font-mono font-bold uppercase text-gold" >
                              <Lock className="h-3 w-3 shrink-0" />
                              {plotStoryGate.shortLabel}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAffordUnlock}
                              onClick={() => act("land_buy", { plot: plotIdx })}
                              className="btn-press flex items-center gap-1 rounded-[4px] border border-kgreen bg-kgreen/25 px-2.5 py-1.5 text-[10.5px] font-mono font-bold uppercase text-kgreen hover:bg-[#147644] dark:bg-[#266D49] hover:text-white disabled:opacity-40 tabular-nums"
                            >
                              <Coins className="h-3 w-3" />
                              {cedi(fee)}
                            </button>
                          )
                        )}
                        {!isLocked && !isBuilding && !isBuilt && (
                          <button
                            type="button"
                            onClick={() => setPickerLand(plotIdx)}
                            title="Equip hustle or front"
                            aria-label="Equip hustle or front"
                            className="btn-press flex h-8 w-8 items-center justify-center rounded-[4px] border border-gold bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117] hover:bg-[#9E6A14] dark:hover:bg-[#D4B06A]"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        )}
                        {isBuilding && (
                          <div className="flex items-center gap-1">
                            {Math.max(0, (pl.building?.end || 0) - now) <= 0 ? (
                              <button
                                type="button"
                                onClick={() => act("complete_hustle_build", { plot: plotIdx })}
                                className="btn-press rounded-[4px] border border-kgreen bg-[#147644] dark:bg-[#266D49] px-2.5 py-1.5 text-[10.5px] font-mono font-bold uppercase text-white"
                              >
                                Open
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => act("rush_hustle_build", { plot: plotIdx })}
                                className="btn-press rounded-[4px] border border-kgreen/60 bg-kgreen/20 px-2 py-1 text-[10.5px] font-mono font-bold text-kgreen tabular-nums"
                              >
                                Rush {cedi(getRushHustleFee())}
                              </button>
                            )}
                          </div>
                        )}
                        {isFrontBuilt && (
                          <div className="flex items-center gap-1.5">
                            {batch && batch.end <= now && (
                              <button
                                type="button"
                                onClick={() => act("collect_batch", { bid: batch.id })}
                                className="btn-press rounded-[4px] border border-kgreen bg-[#147644] dark:bg-[#266D49] px-2.5 py-1.5 text-[10.5px] font-mono font-bold uppercase text-white tabular-nums"
                              >
                                Collect {cedi(batch.out)}
                              </button>
                            )}
                            {canWashNow && (
                              <button
                                type="button"
                                onClick={() => act("launder", { fid, amount: maxWash.toString() })}
                                className="btn-press rounded-[4px] border border-teal-500/70 bg-teal-600/25 px-2.5 py-1.5 text-[10.5px] font-mono font-bold uppercase text-teal-800 dark:text-teal-200 hover:bg-teal-600/40 tabular-nums"
                                title={`Launder ${cedi(maxWash)} dirty cash`}
                              >
                                Wash {cedi(maxWash)}
                              </button>
                            )}
                            {frontCond < 100 && canRepairFront && (
                              <span
                                className="rounded-[4px] border border-kgreen/40 bg-kgreen/10 px-2 py-1 text-[10px] font-mono font-bold uppercase text-kgreen"
                                title="Assigned crew is slowly repairing this front"
                              >
                                Repairing
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => {onSelectPlot && onSelectPlot({ kind: "land", id: plotIdx }); onClose();}}
                              title="Manage plot"
                              aria-label="Manage plot"
                              className="btn-press flex h-8 w-8 items-center justify-center rounded-[4px] border border-zinc-700 bg-surface2 text-teal-700 dark:text-teal-300 hover:border-teal-400"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                        {isHustleBuilt && (
                          <div className="flex items-center gap-1.5">
                            {plotCond < 100 && canRepairHustle && (
                              <span
                                className="rounded-[4px] border border-kgreen/40 bg-kgreen/10 px-2 py-1 text-[10px] font-mono font-bold uppercase text-kgreen"
                                title="Assigned crew is slowly repairing this hustle"
                              >
                                Repairing
                              </span>
                            )}
                            {managersList.length > 0 ? (
                              <span
                                className="flex items-center gap-1 rounded-[4px] bg-kgreen/15 border border-kgreen/50 px-2 py-1 text-[10px] font-mono font-bold uppercase text-kgreen tabular-nums"
                                title={`${managersList.length} crew stationed: auto-collecting`}
                              >
                                <UserCheck className="h-3 w-3" /> {managersList.length}
                              </span>
                            ) : accrued > 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  act(
                                    "collect",
                                    { hid: pl.hustle?.id || pl.hustleID || "all", plot: plotIdx },
                                    {onResult: (r) => {const amt = Number(r?.collected || 0); if (amt > 0) toast.success(`Collected ${cedi(amt)} dirty cash!`);},}
                                  )
                                }
                                className="btn-press rounded-[4px] border border-gold/60 bg-gold/15 px-2 py-1 text-[10.5px] font-mono font-bold text-gold hover:bg-[#B57B1B] dark:bg-[#C5A059] hover:text-white dark:text-[#0E1117] tabular-nums"
                              >
                                +{cedi(accrued)}
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => {onSelectPlot && onSelectPlot({ kind: "land", id: plotIdx }); onClose();}}
                              title="Manage plot"
                              aria-label="Manage plot"
                              className="btn-press flex h-8 w-8 items-center justify-center rounded-[4px] border border-zinc-700 bg-surface2 text-zinc-300 hover:border-gold"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </BottomSheet>
      {pickerLand !== null && (<HustlePicker land={pickerLand} initialKind={filter === "fronts" ? "front" : "all"} onClose={() => setPickerLand(null)} />)}
    </>
  );
}
