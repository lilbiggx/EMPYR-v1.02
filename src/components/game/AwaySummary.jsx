import { createPortal } from "react-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Coins,
  Droplets,
  Flame,
  MapPin,
  Shield,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import { useGame } from "../../store/game";
import { cedi, dur } from "../../lib/fmt";
import {
  aggregateOfflinePlotEvents,
  formatAwayRegionTitle,
  getDistrictDisplayName,
  getDistrictRegion,
} from "../../engine/WorldSimEngine";
import { Btn } from "./ui";
import { TYPE_LABEL, outcomeText, when } from "./rivalFmt";

const CAUSE_BADGE_STYLE = {
  UNPROTECTED: "border-amber-400/35 bg-amber-500/12 text-amber-300",
  "HIGH HEAT": "border-rose-400/35 bg-rose-500/12 text-rose-300",
  "RIVAL BORDER": "border-orange-400/35 bg-orange-500/12 text-orange-300",
};

function formatSignedCedi(value) {
  const n = Math.round(Number(value) || 0);
  if (n === 0) return cedi(0);
  return `${n > 0 ? "+" : "-"}${cedi(Math.abs(n))}`;
}

function formatSignedHeat(value) {
  const n = Math.round((Number(value) || 0) * 10) / 10;
  if (n === 0) return "0%";
  const formatted = Number.isInteger(n) ? `${Math.abs(n)}` : Math.abs(n).toFixed(1);
  return `${n > 0 ? "+" : "-"}${formatted}%`;
}

function groupRivalLogEvents(events) {
  const grouped = new Map();
  for (const ev of events) {
    const key = `${ev.rival || "Rival"}::${ev.type || "move"}`;
    const cur = grouped.get(key);
    const d = Number(ev.outcome?.dirty || 0);
    const c = Number(ev.outcome?.clean || 0);
    const inj = Array.isArray(ev.outcome?.injuries) ? ev.outcome.injuries : [];
    if (!cur) {
      grouped.set(key, {
        key,
        id: ev.id,
        rival: ev.rival,
        arch: ev.arch,
        type: ev.type,
        t: ev.t,
        count: 1,
        outcome: { dirty: d, clean: c, injuries: [...inj] },
      });
    } else {
      cur.count += 1;
      cur.t = Math.max(cur.t || 0, ev.t || 0);
      cur.outcome.dirty += d;
      cur.outcome.clean += c;
      if (inj.length) cur.outcome.injuries.push(...inj);
    }
  }
  return Array.from(grouped.values());
}

export default function AwaySummary() {
  const hasAway = useGame(
    (s) =>
      !s.player?.archrival_event &&
      Boolean(
        s.player?.away_summary ||
          s.player?.offline_income_summary ||
          (s.worldSim || s.player?.worldSim)?.yamAwaySummary
      )
  );
  if (!hasAway || typeof document === "undefined") return null;
  return <AwaySummaryInner />;
}

function AwaySummaryInner() {
  const p = useGame((s) => s.player);
  const worldSim = useGame((s) => s.worldSim);
  const act = useGame((s) => s.act);
  const openMore = useGame((s) => s.openMore);
  const setTab = useGame((s) => s.setTab);
  const setTurfOverlayMode = useGame((s) => s.setTurfOverlayMode);
  const s = p?.away_summary;
  const list = s ? (p.rival_event_log || []).filter((e) => s.ids?.includes(e.id)) : [];
  const simAway = (worldSim || p?.worldSim)?.yamAwaySummary || null;
  const offlineIncome = p?.offline_income_summary || null;
  if (p?.archrival_event || typeof document === "undefined") return null;
  if (!list.length && !simAway && !offlineIncome) return null;

  const tot = list.reduce(
    (a, e) => ({
      d: a.d + (e.outcome?.dirty || 0),
      c: a.c + (e.outcome?.clean || 0),
      i: a.i + (e.outcome?.injuries?.length || 0),
    }),
    { d: 0, c: 0, i: 0 }
  );

  const groupedRivalLog = groupRivalLogEvents(list);
  const aggregatedPlotEvents = aggregateOfflinePlotEvents(simAway?.plotEvents || []);
  const raidEvents = aggregatedPlotEvents.filter((ev) => ev.eventType === "RAID");

  let mostHitDistrict = null;
  if (raidEvents.length > 0) {
    const byDistrict = new Map();
    for (const ev of raidEvents) {
      const prev = byDistrict.get(ev.districtId) || {
        districtId: ev.districtId,
        districtName: ev.districtName || getDistrictDisplayName(ev.districtId),
        loss: 0,
        count: 0,
      };
      prev.loss += Math.abs(Number(ev.totalDirtyDelta) || 0);
      prev.count += Number(ev.count) || 1;
      byDistrict.set(ev.districtId, prev);
    }
    mostHitDistrict =
      Array.from(byDistrict.values()).sort(
        (a, b) => b.loss - a.loss || b.count - a.count
      )[0] || null;
  }

  const regionsFromSummary = Array.isArray(simAway?.affectedRegions) && simAway.affectedRegions.length > 0
    ? simAway.affectedRegions
    : Array.from(
        new Set(
          [
            ...(Array.isArray(simAway?.affectedDistrictIds)
              ? simAway.affectedDistrictIds.map((id) => getDistrictRegion(id))
              : []),
            ...aggregatedPlotEvents.map((ev) => ev.region || getDistrictRegion(ev.districtId)),
          ].filter(Boolean)
        )
      );
  const dynamicRegionTitle = formatAwayRegionTitle(regionsFromSummary);

  const raidLossFromEvents = raidEvents.reduce(
    (acc, ev) => acc + Math.abs(Number(ev.totalDirtyDelta) || 0),
    0
  );
  const raidDirtyLoss =
    typeof simAway?.raidDirtyLoss === "number" ? simAway.raidDirtyLoss : raidLossFromEvents;
  const netDirtyCash =
    (offlineIncome?.totalEarned || 0) +
    (simAway?.netDirtyDelta || 0) -
    raidDirtyLoss +
    tot.d;
  const cleanLaundered = (simAway?.cleanLaundered || 0) + Math.max(0, tot.c);
  const heatDelta = typeof simAway?.heatDelta === "number" ? simAway.heatDelta : 0;
  const elapsedSec = offlineIncome?.elapsedSec || simAway?.elapsedSec || 0;

  const close = (collectOffline = true) => {
    if (offlineIncome) {
      if (collectOffline) {
        act("claim_offline_income", {});
      } else {
        act("dismiss_offline_income", {}, { silent: true });
      }
    }
    if (list.length) act("away_summary_seen", {});
    if (simAway) act("worldsim_dismiss_away", {}, { silent: true });
  };

  const handleDefendDistrict = () => {
    if (!mostHitDistrict) {
      close(true);
      return;
    }
    const targetId = mostHitDistrict.districtId;
    close(true);
    if (useGame.getState().turfOverlayMode === "off") {
      setTurfOverlayMode?.("borders");
    }
    setTab?.("empire");
    if (typeof window !== "undefined") {
      window.__uwPendingDistrictDefense = targetId;
      window.dispatchEvent(
        new CustomEvent("uw:focus-district-defense", { detail: { districtId: targetId } })
      );
      window.setTimeout(() => {
        if (window.__uwPendingDistrictDefense === targetId) {
          window.dispatchEvent(
            new CustomEvent("uw:focus-district-defense", { detail: { districtId: targetId } })
          );
        }
      }, 140);
    }
  };

  const hasRaids = Boolean(mostHitDistrict);

  return createPortal(
    <div
      className="fixed inset-0 z-[135] flex items-start sm:items-center justify-center overflow-y-auto touch-pan-y overscroll-contain bg-[#05070C]/82 backdrop-blur-[2px] p-3"
      role="dialog"
      aria-modal="true"
      data-testid="away-summary"
    >
      <div className="my-auto max-h-[88dvh] w-full max-w-[464px] flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0E121A] shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-white/[0.08] bg-[#141923] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-sm ${
                hasRaids
                  ? "border-rose-400/30 bg-rose-500/15 text-rose-300"
                  : "border-amber-400/30 bg-amber-500/15 text-amber-300"
              }`}
            >
              {hasRaids ? <ShieldAlert className="h-4.5 w-4.5" /> : <Activity className="h-4.5 w-4.5" />}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Offline Report
              </div>
              <h2 className="font-display text-[15px] font-bold uppercase tracking-wide text-zinc-100 truncate leading-tight">
                {simAway ? dynamicRegionTitle : "Welcome Back, Boss"}
              </h2>
            </div>
          </div>
          {elapsedSec > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] font-semibold text-zinc-300">
              <Clock className="h-3 w-3 text-amber-300" />
              {dur(elapsedSec)}
            </span>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-3.5 space-y-3">
          <div
            className="grid grid-cols-3 gap-2"
            data-testid="away-net-summary-bar"
          >
            <div className="rounded-lg border border-white/[0.07] bg-[#141923] px-2.5 py-2 shadow-sm">
              <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-wider text-zinc-400">
                <Coins className="h-3 w-3 text-amber-400 shrink-0" />
                <span className="truncate">Net Dirty</span>
              </div>
              <div
                className={`mt-1 font-mono text-xs font-bold truncate ${
                  netDirtyCash > 0
                    ? "text-amber-300"
                    : netDirtyCash < 0
                    ? "text-rose-300"
                    : "text-zinc-400"
                }`}
                data-testid="net-summary-dirty"
              >
                {formatSignedCedi(netDirtyCash)}
              </div>
            </div>

            <div className="rounded-lg border border-white/[0.07] bg-[#141923] px-2.5 py-2 shadow-sm">
              <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-wider text-zinc-400">
                <Droplets className="h-3 w-3 text-emerald-400 shrink-0" />
                <span className="truncate">Laundered</span>
              </div>
              <div
                className={`mt-1 font-mono text-xs font-bold truncate ${
                  cleanLaundered > 0 ? "text-emerald-300" : "text-zinc-400"
                }`}
                data-testid="net-summary-clean"
              >
                {cleanLaundered > 0 ? `+${cedi(cleanLaundered)}` : cedi(0)}
              </div>
            </div>

            <div className="rounded-lg border border-white/[0.07] bg-[#141923] px-2.5 py-2 shadow-sm">
              <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-wider text-zinc-400">
                <Flame className="h-3 w-3 text-orange-400 shrink-0" />
                <span className="truncate">Heat</span>
              </div>
              <div
                className={`mt-1 font-mono text-xs font-bold truncate ${
                  heatDelta < 0
                    ? "text-emerald-300"
                    : heatDelta > 0
                    ? "text-rose-300"
                    : "text-zinc-400"
                }`}
                data-testid="net-summary-heat"
              >
                {formatSignedHeat(heatDelta)}
              </div>
            </div>
          </div>

          {simAway && (
            <div
              className="rounded-lg border border-white/[0.07] bg-[#141923] p-3 shadow-sm space-y-2.5"
              data-testid="yam-away-summary"
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="font-display text-xs font-bold uppercase tracking-wider text-amber-300 truncate"
                  data-testid="yam-away-title"
                >
                  {dynamicRegionTitle}
                </div>
                <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                  {Math.max(1, Math.round(simAway.elapsedSec / 60))}m · {simAway.ticksSimulated} ticks
                </span>
              </div>

              {aggregatedPlotEvents.length > 0 ? (
                <div className="space-y-1.5" data-testid="away-aggregated-events">
                  {aggregatedPlotEvents.map((ev) => {
                    const isRaid = ev.eventType === "RAID";
                    const mult = ev.count > 1 ? ` (${ev.count}x)` : "";
                    const detailText = isRaid
                      ? `${ev.rivalName} raided ${ev.districtName}${mult} · -${cedi(Math.abs(Math.round(ev.totalDirtyDelta)))} dirty`
                      : ev.eventType === "POACH_FRONT"
                      ? `${ev.rivalName} poached ${ev.districtName}${mult} · ${ev.totalLoyaltyDelta}% loyalty`
                      : `${ev.rivalName} leaked intel in ${ev.districtName}${mult}`;
                    const badgeStyle = ev.cause
                      ? CAUSE_BADGE_STYLE[ev.cause] || "border-zinc-600/40 bg-zinc-800/70 text-zinc-300"
                      : null;
                    return (
                      <div
                        key={ev.key}
                        className="flex items-start justify-between gap-2 rounded-md border border-white/[0.06] bg-[#0F131C] px-2.5 py-2"
                        data-testid="away-plot-event-row"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          {isRaid ? (
                            <ShieldAlert className="h-3.5 w-3.5 mt-0.5 shrink-0 text-rose-400" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-400" />
                          )}
                          <span className="text-[11.5px] leading-snug text-zinc-200 break-words">
                            {detailText}
                          </span>
                        </div>
                        {isRaid && ev.cause && (
                          <span
                            className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${badgeStyle}`}
                            data-testid="away-raid-cause-badge"
                          >
                            {ev.cause}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                simAway.plotsResolved?.length > 0 && (
                  <div className="space-y-1.5">
                    {simAway.plotsResolved.map((line, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 rounded-md border border-white/[0.06] bg-[#0F131C] px-2.5 py-2 text-[11.5px] text-zinc-200"
                      >
                        <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-400" />
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                )
              )}

              {simAway.turfFlips?.length > 0 && (
                <div className="flex items-start gap-2 text-[11px] text-zinc-300">
                  <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-sky-400" />
                  <span>
                    <span className="font-semibold text-zinc-100">Turf Shifts:</span>{" "}
                    {simAway.turfFlips.join(" · ")}
                  </span>
                </div>
              )}

              {simAway.lockdowns?.length > 0 && (
                <div className="flex items-start gap-2 text-[11px] text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-rose-400" />
                  <span>
                    <span className="font-semibold text-rose-200">Lockdowns:</span>{" "}
                    {simAway.lockdowns.join(", ")}
                  </span>
                </div>
              )}

              {simAway.eraShifts?.length > 0 && (
                <div className="flex items-start gap-2 text-[11px] text-emerald-300">
                  <TrendingUp className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-400" />
                  <span>
                    <span className="font-semibold text-emerald-200">City Eras:</span>{" "}
                    {simAway.eraShifts.join(" -> ")}
                  </span>
                </div>
              )}
            </div>
          )}

          {offlineIncome && (
            <div
              className="rounded-lg border border-white/[0.07] bg-[#141923] p-3 shadow-sm space-y-2.5"
              data-testid="offline-income-summary"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-emerald-400">
                    Street Hustles · Offline Output
                  </div>
                  <div className="font-display text-xl font-bold text-amber-300 flex items-center gap-1.5 mt-0.5">
                    <Coins className="h-4.5 w-4.5 shrink-0 text-amber-400" />
                    <span>+{cedi(offlineIncome.totalEarned)}</span>
                    <span className="rounded border border-amber-400/30 bg-amber-500/12 px-1.5 py-0.5 text-[9.5px] font-mono font-semibold uppercase text-amber-300">
                      Dirty
                    </span>
                  </div>
                </div>
                <div className="text-right font-mono text-[10px] text-zinc-400 shrink-0">
                  <div>{dur(offlineIncome.cappedSec)}</div>
                  <div className="text-[9.5px] text-zinc-500">Cap {offlineIncome.capHours}h</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-md border border-emerald-500/20 bg-emerald-500/[0.07] px-2.5 py-1.5">
                  <div className="text-[9.5px] font-mono uppercase text-emerald-300 flex items-center gap-1">
                    <Users className="h-3 w-3 shrink-0" />
                    <span>Manager Banked</span>
                  </div>
                  <div className="font-mono text-xs font-bold text-emerald-300 mt-0.5">
                    +{cedi(offlineIncome.autoCollected)}
                  </div>
                </div>
                <div className="rounded-md border border-amber-500/20 bg-amber-500/[0.07] px-2.5 py-1.5">
                  <div className="text-[9.5px] font-mono uppercase text-amber-300 flex items-center gap-1">
                    <Coins className="h-3 w-3 shrink-0" />
                    <span>Stash Ready</span>
                  </div>
                  <div className="font-mono text-xs font-bold text-amber-300 mt-0.5">
                    +{cedi(offlineIncome.readyToCollect)}
                  </div>
                </div>
              </div>

              {Array.isArray(offlineIncome.plots) && offlineIncome.plots.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                  <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-400">
                    Hustle Breakdown ({offlineIncome.plots.length})
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {offlineIncome.plots.map((pl) => (
                      <div
                        key={pl.plotID}
                        className="flex items-center justify-between gap-2 rounded-md border border-white/[0.06] bg-[#0F131C] px-2.5 py-1.5 text-[11px]"
                        data-testid={`offline-plot-row-${pl.plotID}`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-zinc-100 truncate flex items-center gap-1.5">
                            <span className="truncate">{pl.hustleName}</span>
                            <span className="text-[9.5px] font-mono text-zinc-500">
                              ({pl.streetName})
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400 flex items-center gap-1.5">
                            <span>{cedi(pl.ratePerMin)}/m</span>
                            <span>·</span>
                            <span
                              className={
                                pl.autoCollected
                                  ? "text-emerald-400 font-semibold"
                                  : "text-amber-300 font-semibold"
                              }
                            >
                              {pl.autoCollected ? `Managed (${pl.managersCount})` : "Awaiting Pickup"}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono text-xs font-bold text-amber-300">
                            +{cedi(pl.earned)}
                          </div>
                          <div className="text-[9.5px] font-mono text-zinc-500">
                            Cond {pl.condition}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {groupedRivalLog.length > 0 && (
            <div className="rounded-lg border border-white/[0.07] bg-[#141923] p-3 shadow-sm space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-amber-300">
                  Rival Activity ({list.length})
                </h3>
                <button
                  type="button"
                  className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 transition-colors"
                  data-testid="away-summary-log"
                  onClick={() => {
                    close(true);
                    setTab?.("more");
                    openMore?.("rivalevents");
                  }}
                >
                  Open Log
                </button>
              </div>
              <ul className="space-y-1.5">
                {groupedRivalLog.map((e) => (
                  <li
                    key={e.key}
                    className="rounded-md border border-white/[0.06] bg-[#0F131C] px-2.5 py-2"
                    data-testid="away-summary-row"
                  >
                    <div className="flex justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-zinc-100">
                        {e.arch ? "ARCH · " : ""}
                        {e.rival}
                        {e.count > 1 ? ` (${e.count}x)` : ""}
                      </span>
                      <span className="text-zinc-500 font-mono">{when(e.t)}</span>
                    </div>
                    <div className="text-[11px] font-semibold text-rose-300">
                      {TYPE_LABEL[e.type] || e.type}
                    </div>
                    <div className="text-[11px] text-zinc-400">{outcomeText(e.outcome)}</div>
                  </li>
                ))}
              </ul>
              <div
                className="border-t border-white/[0.06] pt-2 text-[11px] font-mono text-zinc-300"
                data-testid="away-summary-total"
              >
                Total:{" "}
                {tot.d
                  ? `${tot.d < 0 ? "-" : "+"}${cedi(Math.abs(tot.d))} dirty`
                  : "no dirty lost"}
                {tot.c ? ` · ${tot.c < 0 ? "-" : "+"}${cedi(Math.abs(tot.c))} clean` : ""}
                {tot.i ? ` · ${tot.i} injured` : ""}
              </div>
            </div>
          )}
        </div>

        <div
          className={`shrink-0 border-t border-white/[0.08] bg-[#141923] p-3 grid ${
            hasRaids ? "grid-cols-2" : "grid-cols-1"
          } gap-2`}
        >
          {hasRaids ? (
            <>
              <Btn
                variant="ghost"
                className="min-h-[42px] font-semibold"
                data-testid="away-summary-ok"
                onClick={() => close(true)}
              >
                <span>Got It</span>
              </Btn>
              <Btn
                variant="gold"
                className="min-h-[42px] font-bold"
                data-testid="away-summary-defend"
                onClick={handleDefendDistrict}
              >
                <Shield className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  Defend {mostHitDistrict.districtName.toUpperCase()}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Btn>
            </>
          ) : (
            <Btn
              variant={offlineIncome ? "green" : "gold"}
              className="min-h-[42px] font-bold"
              data-testid="away-summary-ok"
              onClick={() => close(true)}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="truncate">Got It</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Btn>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
