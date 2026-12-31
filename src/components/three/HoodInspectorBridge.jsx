import { memo } from "react";
import { Shield, MapPin, Navigation, X, Flame, AlertTriangle, Siren, Coins, Snowflake, UserCheck, Swords, Lock } from "lucide-react";
import { getEraModifiers } from "../../engine/WorldSimEngine";
import { useGame } from "../../store/game";
import { getTurfPlotStoryGate } from "../../store/slices/storySlice";
import { getBuildingFogLockInfo, getHoodUnlockChapter, isHoodPlotOpened } from "../../engine/fogLock";
import { TURF_PLOT_ZONE_IDS, LAND_FEES, HUSTLE_MAP, FRONT_MAP } from "../../data/gameData";
import { cedi, big } from "../../lib/fmt";
import { getHoodStatus, resolveControllerColor } from "./TurfMap3DOverlay";

export const HoodAllocationCard = memo(function HoodAllocationCard({
  hood,
  rep,
  worldSim = null,
  landmarksInHood = [],
  turfPinsCount = 0,
  isTurfPinsFiltered = false,
  onToggleTurfPins,
  busy = false,
  p,
  highestUnlockedChapter = 1,
  onAction,
  onSimAction,
  onFocusHood,
  onFocusLandmark,
  onOpenMapTab,
  onPickPlot,
  onClose,
}) {
  const storyProgress = useGame((s) => s.storyProgress);
  if (!hood) return null;
  const plotIdx = TURF_PLOT_ZONE_IDS.indexOf(hood.id);
  const plotObj = plotIdx >= 0 ? (p?.player_plots || []).find((x) => x.plotID === plotIdx) : null;
  const isPlotLocked = plotIdx >= 0 ? !isHoodPlotOpened(hood.id, p?.player_plots) : false;
  const plotStoryGate = getTurfPlotStoryGate(plotIdx, storyProgress);
  if (isPlotLocked) {
    const fee = LAND_FEES[plotIdx] ?? plotObj?.plotUnlockFee ?? 0;
    const firstClaimed = Boolean(p?.first_business_claimed);
    const canCleanBuy = firstClaimed && plotStoryGate.allowed && big(p?.clean || 0) >= big(fee);
    return (
      <div
        data-testid="hood-allocation-card"
        className="comic-dark pointer-events-auto flex flex-col gap-2.5 rounded-xl border border-white/12 bg-[#141822]/95 p-3 shadow-lg max-h-[55dvh] overflow-y-auto touch-pan-y overscroll-contain"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-zinc-900 text-amber-300"><Lock className="h-4 w-4" /></div>
            <div className="min-w-0">
              <div className="font-display text-sm font-black uppercase tracking-wider text-zinc-100 truncate">{hood.name}</div>
              <div className="font-mono text-[10px] uppercase text-amber-300 mt-0.5">Fogged · Plot #{plotIdx + 1}</div>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onFocusHood && onFocusHood(hood)}
              title="Center map on street sector"
              className="btn-press flex h-7 w-7 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900/80 text-zinc-200 hover:border-amber-400 hover:text-amber-300"
            >
              <Navigation className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={onClose} title="Close territory card" className="btn-press flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-300 hover:bg-zinc-800 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2 text-[11px]">
          <span className={`min-w-0 truncate ${plotStoryGate.allowed ? "text-zinc-300" : "text-amber-300"}`}>
            {plotIdx === 0 && !firstClaimed
              ? "Free Starter Plot + Okada Runs"
              : !firstClaimed ? "Claim Plot #1 first" : !plotStoryGate.allowed ? plotStoryGate.reason : `Unlock Fee: ${cedi(fee)}`}
          </span>
          {plotIdx === 0 && !firstClaimed ? (
            <button
              type="button"
              onClick={() => useGame.getState().act("claim_first_business")}
              className="btn-press rounded-md bg-emerald-600 px-3 py-1.5 text-[11px] font-bold uppercase text-white hover:bg-emerald-500 shrink-0"
            >
              Claim Free
            </button>
          ) : (
            <button
              type="button"
              disabled={!canCleanBuy}
              onClick={() => useGame.getState().act("land_buy", { plot: plotIdx })}
              title={!plotStoryGate.allowed ? plotStoryGate.reason : undefined}
              className={`btn-press rounded-md border px-3 py-1.5 text-[11px] font-bold uppercase shrink-0 disabled:opacity-55 ${
                !plotStoryGate.allowed ? "border-amber-500/45 bg-amber-950/50 text-amber-200 cursor-not-allowed" : "border-emerald-500/70 bg-emerald-950/70 text-emerald-200 hover:bg-emerald-900/80"
              }`}
            >
              {!firstClaimed ? "Claim #1" : !plotStoryGate.allowed ? plotStoryGate.shortLabel : `Open (${cedi(fee)})`}
            </button>
          )}
        </div>
      </div>
    );
  }
  void getHoodUnlockChapter(hood.id);
  const status = getHoodStatus(rep);
  const simDistrictId = hood.parentDistrictId || hood.id;
  const dist = worldSim?.districts?.[hood.id] || worldSim?.districts?.[simDistrictId];
  const eraMod = getEraModifiers(worldSim?.era?.eraId);
  const nowSec = worldSim?.lastTickAt || Math.floor(Date.now() / 1000);
  const tributeCost = 2500 + (p?.level || 1) * 500;
  const sinkCost = Math.floor((3500 + (p?.level || 1) * 600) * eraMod.bribeCostMult);
  const loyalty = Math.round(dist?.loyalty ?? rep);
  const heat = Math.round(dist?.heat ?? 0);
  const isLockdown = !!dist?.isLockdown;
  const sinkActiveSec = dist?.heatSinkUntil ? Math.max(0, Math.round(dist.heatSinkUntil - nowSec)) : 0;
  const controllerLabel = !dist
    ? hood.defaultFaction
    : dist.controllerId === "player" ? p?.name || "Your Syndicate" : dist.controllerId === "neutral" ? "Independent Crews" : worldSim?.rivalDons?.[dist.controllerId]?.factionName || dist.controllerId;
  const activePlot = (worldSim?.activePlots || []).find((ap) => ap.status === "active" && (ap.targetDistrictId === hood.id || ap.targetDistrictId === simDistrictId));
  const plotLeftSec = activePlot ? Math.max(0, Math.ceil(activePlot.resolvesAt - nowSec)) : 0;
  const healthyCrew = (p?.crew || []).filter((c) => !c.injury && c.status !== "kidnapped");
  return (
    <div
      data-testid="hood-allocation-card"
      className="comic-dark pointer-events-auto flex flex-col gap-2 rounded-xl border-2 border-[#16181D] bg-[#1A1E26]/[0.97] p-3 shadow-[3px_3px_0_#16181D] max-h-[55dvh] overflow-y-auto touch-pan-y overscroll-contain"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            style={{ backgroundColor: dist ? resolveControllerColor(dist, worldSim, hood.factionColor) : hood.factionColor }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/25 text-white shadow"
          >
            <Shield className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-display text-sm font-black uppercase tracking-wider text-zinc-100 truncate">{hood.name}</span>
              <span style={{ borderColor: `${hood.tierColor || "#38bdf8"}75`, color: hood.tierColor || "#38bdf8" }} className="rounded-md border bg-zinc-900/90 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                {hood.tierShortBadge || `TIER ${hood.tier || 2}`}
              </span>
              <span style={{ borderColor: `${status.color}70`, color: status.color }} className="rounded-md border bg-zinc-900/85 px-1.5 py-0.5 text-[10px] font-bold uppercase">{status.label} · {rep}%</span>
              {dist && dist.controllerId !== dist.nativeAllegianceId && dist.controllerId !== "neutral" && (
                <span className="rounded-md border border-amber-400/60 bg-amber-950/70 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-200">
                  Assimilation {Math.min(100, Math.round((dist.assimilationTicks / 1800) * 100))}%
                </span>
              )}
              {isLockdown && (
                <span className="flex items-center gap-1 rounded-md border border-red-500/80 bg-red-950/90 px-1.5 py-0.5 text-[10px] font-bold uppercase text-red-200"><Siren className="h-3 w-3" /> Lock</span>
              )}
              {sinkActiveSec > 0 && (
                <span className="flex items-center gap-1 rounded-md border border-sky-400/70 bg-sky-950/85 px-1.5 py-0.5 text-[10px] font-bold uppercase text-sky-200">
                  <Snowflake className="h-3 w-3" /> {sinkActiveSec}s
                </span>
              )}
            </div>
            <div className="text-[11px] text-zinc-300 truncate mt-0.5"><b className="text-zinc-100">{controllerLabel}</b></div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onFocusHood && onFocusHood(hood)}
            title="Center map on street sector"
            className="btn-press flex h-7 items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900/80 px-2 text-[11px] font-bold uppercase text-zinc-100 hover:border-amber-400 hover:text-amber-300"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Focus</span>
          </button>
          <button type="button" onClick={onClose} title="Close territory card" className="btn-press flex h-7 w-7 items-center justify-center rounded-md text-zinc-300 hover:bg-zinc-800 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      {hood.syndicate && (
        <div data-testid={`hood-syndicate-banner-${hood.syndicate.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/55 bg-rose-950/50 px-2.5 py-2 text-[11px]">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-display text-xs font-black uppercase tracking-wide text-rose-200">
              <Swords className="h-3.5 w-3.5 shrink-0" style={{ color: hood.syndicate.color }} />
              <span className="truncate">{hood.syndicate.name} Stronghold</span>
            </div>
            <div className="text-[10.5px] text-zinc-300 mt-0.5">
              Boss: <b className="text-zinc-100">{hood.syndicate.boss}</b> · Bloc: <b className="text-amber-300">{hood.syndicate.bloc}</b> · {hood.syndicate.personality}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {onClose?.(); if (onOpenMapTab) {onOpenMapTab({kind: "syndicate", id: hood.syndicate.id, name: hood.syndicate.name, zoneId: hood.id,});} else {useGame.getState().openMore("rivals");}}}
            className="btn-press flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-[10.5px] font-bold uppercase text-white hover:bg-rose-500 shrink-0"
          >
            <Swords className="h-3 w-3" />
            <span>Raid / Rivals</span>
          </button>
        </div>
      )}
      {dist && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-2">
          <div>
            <div className="flex items-center justify-between text-[11px] font-mono mb-1">
              <span className="text-zinc-300 font-semibold">LOYALTY</span>
              <span className={`font-bold ${loyalty >= 60 ? "text-emerald-300" : loyalty < 30 ? "text-red-300" : "text-amber-300"}`}> {loyalty}% {loyalty >= 60 ? "(+15%)" : loyalty < 30 ? "(-25%)" : ""} </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div className="h-full rounded-full transition-all duration-300" style={{width: `${loyalty}%`, backgroundColor: loyalty >= 60 ? "#10b981" : loyalty < 30 ? "#ef4444" : "#f59e0b",}} />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-[11px] font-mono mb-1" title="Turf Heat slows Side Hustles only — Front Businesses are immune">
              <span className="flex items-center gap-1 text-zinc-300 font-semibold"><Flame className="h-3 w-3 text-orange-400" /> TURF HEAT</span>
              <span className={`font-bold tabular-nums ${heat >= 85 ? "text-red-400" : heat >= 60 ? "text-amber-300" : "text-zinc-200"}`}> {heat}% {isLockdown ? "· LOCK (Hustles)" : heat >= 60 ? "· PATROL" : ""} </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div className="h-full rounded-full transition-all duration-300" style={{width: `${heat}%`, backgroundColor: heat >= 85 ? "#ef4444" : heat >= 60 ? "#f97316" : "#38bdf8",}} />
            </div>
          </div>
        </div>
      )}
      {activePlot && (
        <div data-testid="district-active-plot-banner" className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-red-500/75 bg-red-950/65 px-2.5 py-2">
          <div className="flex items-center gap-1.5 text-xs text-red-100">
            <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0" />
            <span><b>{activePlot.donName}</b> · <b className="text-amber-300">{activePlot.type.replace("_", " ")}</b> ·{" "}<span className="font-mono text-red-200 font-bold">{plotLeftSec}s</span></span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={() => onSimAction && onSimAction("worldsim_counter_plot", { plotId: activePlot.id, strategy: "defend" })}
              className="btn-press rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-bold uppercase text-white hover:bg-emerald-600"
            >
              Defend
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onSimAction && onSimAction("worldsim_counter_plot", { plotId: activePlot.id, strategy: "bribe_big_man" })}
              className="btn-press rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-bold uppercase text-ink hover:bg-amber-400"
            >
              Bribe
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onSimAction && onSimAction("worldsim_counter_plot", { plotId: activePlot.id, strategy: "preemptive_strike" })}
              className="btn-press flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-bold uppercase text-white hover:bg-red-500"
            >
              <Swords className="h-3 w-3" /> Strike
            </button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 px-2.5 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {onToggleTurfPins && (
            <button
              type="button"
              onClick={() => onToggleTurfPins(hood)}
              data-testid="hood-pins-filter-btn"
              title={isTurfPinsFiltered ? "Show all map pins" : `Show only pins available on ${hood.name}`}
              className={`btn-press flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold uppercase transition-colors ${
                isTurfPinsFiltered ? "border-amber-300 bg-amber-400 text-[#0B0E14] shadow-[0_0_12px_rgba(250,204,21,0.35)]" : "border-amber-400/60 bg-amber-950/65 text-amber-200 hover:bg-amber-900/80"
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>{isTurfPinsFiltered ? `Turf Pins (${turfPinsCount}) · On` : `Pins (${turfPinsCount})`}</span>
            </button>
          )}
          {dist && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => onSimAction && onSimAction("worldsim_tribute", { districtId: simDistrictId })}
                data-testid="hood-elder-tribute-btn"
                className="btn-press flex items-center gap-1 rounded-md border border-amber-500/60 bg-amber-950/65 px-2.5 py-1 text-[11px] font-bold uppercase text-amber-200 hover:bg-amber-900/80 disabled:opacity-45"
              >
                <Coins className="h-3.5 w-3.5" />
                <span>Tribute ({tributeCost.toLocaleString()})</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onSimAction && onSimAction("worldsim_heat_sink", { districtId: simDistrictId })}
                data-testid="hood-heat-sink-btn"
                className="btn-press flex items-center gap-1 rounded-md border border-sky-500/60 bg-sky-950/65 px-2.5 py-1 text-[11px] font-bold uppercase text-sky-200 hover:bg-sky-900/80 disabled:opacity-45"
              >
                <Snowflake className="h-3.5 w-3.5" />
                <span>Sink ({sinkCost.toLocaleString()})</span>
              </button>
              <label className="flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950/80 px-2 py-1 text-[11px] text-zinc-200">
                <UserCheck className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                <select
                  value={dist.assignedLieutenantId || ""}
                  onChange={(e) => onSimAction && onSimAction("worldsim_assign_lt", {districtId: simDistrictId, crewId: e.target.value || null,})}
                  data-testid="hood-assign-lt-select"
                  className="bg-transparent text-[11px] font-bold text-zinc-100 outline-none max-w-[120px]"
                >
                  <option value="" className="bg-zinc-950 text-zinc-400">No Lt.</option>
                  {healthyCrew.map((c) => (<option key={c.id} value={c.id} className="bg-zinc-950 text-zinc-100"> Lt. {c.name} (LV{c.lvl}) </option>))}
                </select>
              </label>
            </>
          )}
        </div>
      </div>
      {(() => {
        const plotIdx = TURF_PLOT_ZONE_IDS.indexOf(hood.id);
        if (plotIdx < 0) return null;
        const plotObj = (p?.player_plots || []).find((x) => x.plotID === plotIdx);
        const isUnlocked = Boolean(plotObj?.isUnlocked);
        const fee = LAND_FEES[plotIdx] ?? plotObj?.plotUnlockFee ?? 0;
        const firstClaimed = Boolean(p?.first_business_claimed);
        const linkedStoryGate = getTurfPlotStoryGate(plotIdx, storyProgress);
        const canCleanBuy = firstClaimed && linkedStoryGate.allowed && big(p?.clean || 0) >= big(fee);
        const hustleObj = plotObj?.hustleID ? HUSTLE_MAP[plotObj.hustleID] : null;
        const frontObj = plotObj?.frontID ? FRONT_MAP[plotObj.frontID] : null;
        return (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/75 px-2.5 py-2 text-[11px]" data-testid={`hood-linked-plot-${hood.id}`}>
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <span className="font-bold text-zinc-100">Plot #{plotIdx + 1}</span>
                <span className="text-zinc-400"> · </span>
                {isUnlocked ? (
                  frontObj ? (
                    <span className="font-semibold text-teal-300">{plotObj.customName || frontObj.name} (Front)</span>
                  ) : hustleObj ? (
                    <span className="font-semibold text-emerald-300">{plotObj.customName || hustleObj.name}</span>
                  ) : plotObj?.building ? (
                    <span className="font-semibold text-amber-300">
                      Building{" "}
                      {plotObj.building.fid ? FRONT_MAP[plotObj.building.fid]?.name || plotObj.building.fid : HUSTLE_MAP[plotObj.building.hid]?.name || plotObj.building.hid}
                    </span>
                  ) : (
                    <span className="font-semibold text-amber-200">Vacant · Ready to Equip</span>
                  )
                ) : (
                  <span className={linkedStoryGate.allowed ? "font-mono font-bold text-emerald-300" : "font-semibold text-amber-300"}>
                    {plotIdx === 0 && !firstClaimed ? "Free Starter Claim" : !linkedStoryGate.allowed ? `Finish Turf #${linkedStoryGate.requiredTurfNum} Objectives (${cedi(fee)})` : `${cedi(fee)} Clean Cash`}
                  </span>
                )}
              </div>
            </div>
            <div className="shrink-0">
              {!isUnlocked ? (
                plotIdx === 0 && !firstClaimed ? (
                  <button
                    type="button"
                    onClick={() => useGame.getState().act("claim_first_business")}
                    className="btn-press rounded-md bg-emerald-600 px-2.5 py-1 text-[10.5px] font-bold uppercase text-white hover:bg-emerald-500"
                  >
                    Claim Starter Plot
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canCleanBuy}
                    onClick={() => useGame.getState().act("land_buy", { plot: plotIdx })}
                    title={!linkedStoryGate.allowed ? linkedStoryGate.reason : undefined}
                    className={`btn-press rounded-md border px-2.5 py-1 text-[10.5px] font-bold uppercase disabled:opacity-55 ${
                      !linkedStoryGate.allowed ? "border-amber-500/50 bg-amber-950/60 text-amber-200 cursor-not-allowed" : "border-emerald-500/70 bg-emerald-950/70 text-emerald-200 hover:bg-emerald-900/80"
                    }`}
                  >
                    {!firstClaimed ? "Claim #1 First" : !linkedStoryGate.allowed ? linkedStoryGate.shortLabel : `Unlock (${cedi(fee)})`}
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => {onClose?.(); if (onPickPlot) {onPickPlot(plotIdx);} else {useGame.getState().setTab("empire");}}}
                  className="btn-press rounded-md border border-amber-500/60 bg-amber-950/60 px-2.5 py-1 text-[10.5px] font-bold uppercase text-amber-200 hover:bg-amber-900/75"
                >
                  {frontObj ? "Manage Front" : hustleObj ? "Manage Hustle" : "Equip Business"}
                </button>
              )}
            </div>
          </div>
        );
      })()}
      {landmarksInHood.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <MapPin className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          {landmarksInHood.slice(0, 8).map((lm) => {
            const facTabMap = {
              map_facility_mining: "mining",
              map_facility_farm: "farm",
              map_facility_methlab: "methlab",
              map_facility_workshop: "workshop",
              map_facility_clinic: "medical",
              map_facility_police: "heat",
              map_facility_mansion: "mansion",
              map_facility_bank: "statement",
              map_facility_casino: "betting",
            };
            const facTabId = facTabMap[lm.id] || null;
            const lmFog = facTabId ? getBuildingFogLockInfo(facTabId, p?.player_plots, p?.area_don) : null;
            const lmLocked = Boolean(lmFog?.locked);
            return (
              <button
                key={lm.id}
                type="button"
                onClick={() => {
                  const openFacility = (tabId) => {
                    onClose?.();
                    if (onOpenMapTab) {onOpenMapTab({ kind: "core_op", id: tabId });} else {useGame.getState().openMore(tabId);}
                  };
                  if (facTabId) {openFacility(facTabId);} else {onFocusLandmark && onFocusLandmark(lm);}
                }}
                className={`btn-press inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                  lmLocked
                    ? "border-amber-500/40 bg-zinc-900/60 text-zinc-400 opacity-75"
                    : "border-zinc-700/80 bg-zinc-900/75 text-zinc-200 hover:border-amber-400 hover:text-amber-300"
                }`}
              >
                {lmLocked && <Lock className="h-3 w-3 text-amber-400 shrink-0" />}
                <span>{lm.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});

export const WorldSimHoodInspectorBridge = memo(function WorldSimHoodInspectorBridge({
  hood,
  rep,
  fallbackWorldSim,
  landmarksInHood,
  turfPinsCount = 0,
  isTurfPinsFiltered = false,
  onToggleTurfPins,
  p,
  highestUnlockedChapter = 1,
  onAction,
  onSimAction,
  onFocusHood,
  onFocusLandmark,
  onOpenMapTab,
  onPickPlot,
  onClose,
}) {
  const worldSim = useGame((s) => s.worldSim || fallbackWorldSim || null);
  const busy = useGame((s) => s.busy);
  return (
    <HoodAllocationCard
      hood={hood}
      rep={rep}
      worldSim={worldSim}
      landmarksInHood={landmarksInHood}
      turfPinsCount={turfPinsCount}
      isTurfPinsFiltered={isTurfPinsFiltered}
      onToggleTurfPins={onToggleTurfPins}
      busy={busy}
      p={p}
      highestUnlockedChapter={highestUnlockedChapter}
      onAction={onAction}
      onSimAction={onSimAction}
      onFocusHood={onFocusHood}
      onFocusLandmark={onFocusLandmark}
      onOpenMapTab={onOpenMapTab}
      onPickPlot={onPickPlot}
      onClose={onClose}
    />
  );
});

export default WorldSimHoodInspectorBridge;
