import { Suspense, lazy, useState, useEffect, useCallback, Component } from "react";
import { useShallow } from "zustand/react/shallow";
import { toast } from "../../lib/toastGate";
import { Clock, Scale, Timer, Vault, Droplets, Hourglass, Coins, MapPin, Plus, HeartPulse, Crosshair, Shield, ShieldCheck, CheckCircle2, TrendingUp, Users, UserCheck, UserPlus, AlertTriangle, Siren, Building2, Skull, Store, Sprout, FlaskConical, Pickaxe, Hammer, Church, Laptop, Music, Package, Truck, Swords, Zap, EyeOff, Flame, Snowflake } from "lucide-react";
import { HustleIcon } from "../../components/game/hustleIcons";
import { useGame } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { cedi, dur, fmt, big } from "../../lib/fmt";
import { lazyWithRetry } from "../../lib/lazyWithRetry";
import { Btn, Card, Bar, SectionTitle } from "../../components/game/ui";
import CrewTypeIcon from "../../components/game/CrewTypeIcon";
import { webglOk } from "../../lib/webglOk";
import { MapObjectivePill } from "../../components/game/ObjectivePanel";
import EmpireMapLoadingPage from "../../components/game/EmpireMapLoadingPage";
import BottomSheet from "../../components/game/BottomSheet";
import { Badge, ConditionStrip } from "../../components/game/v9";
import { accruedPlot, activeAssignedFrontCrew, activeAssignedHustleCrew, hustleRate, hustleCond, hustleManagers, conditionTier } from "../../engine/gameEngine";
import { getDistrictHustleHeatMult, resolvePlotDistrict, FRONT_ID_TO_DISTRICT } from "../../engine/WorldSimEngine";
const loadCity3D = () => import("../../components/three/City3D");
export const preloadCity3D = () => loadCity3D().catch(() => {});
const City3D = lazy(loadCity3D);
const LandSlots = lazyWithRetry(() => import("../../components/game/LandSlots"));
const ClaimFirstBusiness = lazyWithRetry(() =>
  import("../../components/game/LandSlots").then((m) => ({ default: m.ClaimFirstBusiness }))
);
const AllPlotsManagerSheet = lazyWithRetry(() => import("../../components/game/AllPlotsManagerSheet"));
const MapLocationSheet = lazyWithRetry(() => import("../../components/game/MapLocationSheet"));
const BattleHistory = lazyWithRetry(() => import("../../components/game/BattleHistory"));
const Settings = lazyWithRetry(() => import("./more/Settings"));
const StatsAchievements = lazyWithRetry(() => import("./more/StatsAchievements"));
const Crew = lazyWithRetry(() => import("./Crew"));
const OperationCompoundView = lazyWithRetry(() => import("../../components/compound/OperationCompoundView"));
class CityBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e) { console.warn("City view failed, using plot list:", e); this.props.onFail && this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
function useCityMode() {const [mode, setMode] = useState(() => (webglOk() ? "city" : "list")); return [mode, () => setMode("list")];}
function GlobalCityEventBanner({ ev, now }) {
  if (!ev) return null;
  const rem = Math.max(0, Math.ceil((ev.endsAt || 0) - now));
  const mins = Math.floor(rem / 60);
  const secs = String(rem % 60).padStart(2, "0");
  const incDelta = Math.round(((ev.incomeMult || 1) - 1) * 100);
  const riskDelta = Math.round(((ev.riskMult || 1) - 1) * 100);
  const heistShift = Math.round(ev.heistRiskShift || 0);
  const durMult = ev.frontDurMult || 1;
  const borderCls =
    ev.tone === "good" ? "border-emerald-400/45 bg-[#0D121B]/95 text-emerald-100" : ev.tone === "danger" ? "border-red-400/45 bg-[#0D121B]/95 text-red-100" : "border-amber-400/45 bg-[#0D121B]/95 text-amber-100";
  return (
    <div className={`comic-dark rounded-xl border px-3.5 py-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.55)] flex items-center justify-between gap-2 text-[10.5px] ${borderCls}`} data-testid="global-city-event-banner">
      <div className="flex items-center gap-1.5 min-w-0 truncate"><Siren className="h-3 w-3 shrink-0 text-gold" /><span className="font-display uppercase tracking-wider font-bold truncate">{ev.name}</span></div>
      <div className="flex items-center gap-1.5 font-mono font-bold shrink-0 tabular-nums">
        {incDelta !== 0 && (<Coins className={`h-3 w-3 ${incDelta > 0 ? "text-emerald-300" : "text-rose-300"}`} />)}
        {riskDelta !== 0 && (<Flame className={`h-3 w-3 ${riskDelta < 0 ? "text-emerald-300" : "text-rose-300"}`} />)}
        {heistShift !== 0 && (<Crosshair className={`h-3 w-3 ${heistShift > 0 ? "text-emerald-300" : "text-amber-300"}`} />)}
        {durMult !== 1 && (<Zap className={`h-3 w-3 ${durMult < 1 ? "text-sky-300" : "text-amber-300"}`} />)}
        <span className="text-gold pl-1 border-l border-white/15">{mins}:{secs}</span>
      </div>
    </div>
  );
}
function HustleCard({ h, now, landNo, plotIdx, streetName, custom }) {
  const { p, d, config, act } = useGame(useShallow((s) => ({ p: s.player, d: s.derived, config: s.config, act: s.act })));
  const [pickerSlot, setPickerSlot] = useState(null);
  const pl = plotIdx !== undefined ? (p.player_plots || []).find((x) => x.plotID === plotIdx) : null;
  const owned = Boolean(pl?.hustleID === h.id);
  const lvl = 1;
  const managersList = plotIdx !== undefined ? hustleManagers(p, h.id, plotIdx) : [];
  const acc = plotIdx !== undefined ? accruedPlot(p, plotIdx, now) : 0;
  const rate = hustleRate(h, lvl, p, now, plotIdx);
  const condition = hustleCond(p, h.id, plotIdx);
  const condState = conditionTier(condition);
  const seizedByRival = d?.hustles?.[h.id]?.seized_by;
  const isArrested = Boolean(p.arrested_until && now < p.arrested_until);
  const isHalted = condState === "critical" || Boolean(seizedByRival) || isArrested;
  const clean = big(p.clean);
  const dirty = big(p.dirty);
  const cost = h.id === "okada" ? 0 : (d?.hustles?.[h.id]?.cost ?? (h.cost || 0));
  const canAfford = cost <= 0 || clean >= big(cost);
  const reqCrew = h.build_crew || 1;
  const freeCrewCount = (p.crew || []).filter((cr) => cr && !cr.merc && cr.status !== "kidnapped" && !cr.injury && !(cr.injured_until && cr.injured_until > now) && !cr.assign).length;
  const hasCrew = freeCrewCount >= reqCrew;
  const district = useGame((s) => s.config.districts.find((x) => x.id === h.district)?.name);
  const turfDistId = plotIdx !== undefined ? resolvePlotDistrict(plotIdx) : null;
  const turfHeat = turfDistId ? getDistrictHustleHeatMult(p.worldSim, turfDistId) : null;
  const showTurfHeat = owned && turfHeat && turfHeat.heat >= 25;
  return (
    <Card accent={owned ? (isHalted ? "red" : turfHeat?.isLockdown ? "red" : "gold") : "none"} className="p-2.5">
      {custom?.headerBar && (<div className="mb-2 border-b-2 border-[#16181D]/15 pb-2"> {custom.headerBar} </div>)}
      {showTurfHeat && (
        <div
          className={`mb-2 flex items-center justify-between gap-2 rounded-[4px] border px-2 py-1 text-[10px] font-mono font-bold ${
            turfHeat.isLockdown ? "border-rose-500/50 bg-rose-950/35 text-rose-300" : turfHeat.isPatrol ? "border-amber-500/45 bg-amber-950/30 text-amber-300" : "border-orange-500/30 bg-orange-950/20 text-orange-300"
          }`}
        >
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Flame className="h-3 w-3 shrink-0" />
            <span>{Math.round(turfHeat.heat)}{turfHeat.isLockdown ? " · LOCKDOWN" : turfHeat.isPatrol ? " · PATROL" : ""}</span>
          </span>
          {turfHeat.heat >= 45 && turfDistId && (
            <button
              type="button"
              onClick={() => act("worldsim_heat_sink", { districtId: turfDistId })}
              className="btn-press inline-flex items-center gap-1 rounded border border-sky-500/50 bg-sky-950/60 px-1.5 py-0.5 text-[9.5px] font-black uppercase text-sky-300 hover:bg-sky-900/70"
              title="Deploy District Heat Sink (cools turf heat for hustles)"
            >
              <Snowflake className="h-2.5 w-2.5" />
              <span>Cool</span>
            </button>
          )}
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 font-display text-sm uppercase text-zinc-100">
            <HustleIcon hid={h.id} className="h-4 w-4 text-gold shrink-0" />
            <span className="truncate">{custom?.customName || h.name}</span>
          </div>
          <div className="flex items-center gap-2.5 mt-1 flex-wrap">
            {!custom?.headerBar && (
              <div className="flex items-center gap-1 text-[11px] text-zinc-300 font-semibold">
                <MapPin className="h-3.5 w-3.5 text-gold shrink-0" />
                <span className="truncate">{streetName || (landNo ? `Plot ${landNo}` : district)}</span>
              </div>
            )}
            {owned ? (
              isHalted ? (
                <div className="flex items-center gap-1 text-[11px] text-rose-400 font-bold uppercase">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{isArrested ? "Paused · Arrested" : seizedByRival ? "Seized by Rival" : "Shut Down · Assign Crew"}</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-[11px] text-[#0F6B3D] dark:text-kgreen font-mono font-black tabular-nums">
                  <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                  <span>+{fmt(rate)}</span>
                </div>
              )
            ) : (
              <div className="flex items-center gap-1 text-[11px] text-kgreen font-mono font-bold"><Coins className="h-3.5 w-3.5" />{cost === 0 ? "0" : fmt(cost)}</div>
            )}
          </div>
        </div>
        {owned ? (
          <div className="flex flex-col items-end shrink-0">
            {managersList.length === 0 ? (
              <button
                type="button"
                disabled={acc <= 0}
                onClick={() =>
                  act(
                    "collect",
                    { hid: h.id, plot: plotIdx },
                    {onResult: (r) => {const amt = Number(r?.collected || 0); if (amt > 0) {toast.success(`Collected ${cedi(amt)} dirty cash from ${custom?.customName || h.name}!`);}},}
                  )
                }
                className={`btn-press flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-right transition-all ${
                  acc > 0
                    ? "border-amber-300/55 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] text-[#090B10] shadow-sm hover:brightness-105"
                    : "border-zinc-700/60 bg-surface2 text-zinc-400 cursor-default"
                }`}
                data-testid={`collect-hustle-plot-${plotIdx}`}
                title="Collect side hustle revenue"
              >
                <Coins className="h-3.5 w-3.5 shrink-0" />
                <span className="font-display text-sm font-extrabold leading-none tabular-nums"> {acc > 0 ? cedi(acc) : cedi(0)} </span>
              </button>
            ) : (
              <span
                className="flex items-center gap-1 text-[11px] font-bold uppercase text-emerald-400 bg-emerald-500/12 border border-emerald-500/35 px-2.5 py-1 rounded-lg"
                data-testid={`auto-collect-plot-${plotIdx}`}
                title="Crew stationed: revenue auto-collects"
              >
                <UserCheck className="h-3 w-3 shrink-0" /> Auto
              </span>
            )}
          </div>
        ) : (
          <Btn
            variant={canAfford && hasCrew ? "green" : "ghost"}
            onClick={() => act("buy_land_hustle", { plot: plotIdx, hid: h.id })}
            disabled={!canAfford || !hasCrew}
            title={!canAfford ? `Needs ${fmt(cost)} clean cash` : !hasCrew ? `Requires ${reqCrew} free crew (${freeCrewCount} ready)` : `Claim ${h.name} (${cost === 0 ? "FREE" : fmt(cost)} · Req ${reqCrew} Crew)`}
            aria-label={`Claim ${h.name}`}
            className="h-9 w-9 p-0"
          >
            <Coins className="h-4 w-4" />
          </Btn>
        )}
      </div>
      {owned && (
        <div className="mt-2.5 space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <ConditionStrip
                kind="hustle"
                id={h.id}
                cond={condition}
                state={condState}
                managed={activeAssignedHustleCrew(p, h.id, now, plotIdx).length > 0}
                rateText=""
              />
            </div>
            {condition < 100 && (
              activeAssignedHustleCrew(p, h.id, now, plotIdx).length > 0 ? (
                <span
                  className="mt-2 shrink-0 rounded-[4px] border border-kgreen/40 bg-kgreen/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-kgreen"
                  title="Assigned crew is slowly repairing this side hustle"
                >
                  Repairing
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setPickerSlot(0)}
                  className="mt-2 shrink-0 rounded-[4px] border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-400 hover:bg-amber-500/20"
                  title="Assign an active crew member so this side hustle slowly repairs"
                >
                  Assign Crew
                </button>
              )
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              <span className="flex items-center gap-1 font-bold text-zinc-200"><Users className="h-3 w-3 text-gold" />{managersList.length}/3</span>
              {managersList.length > 0 && <span className="text-emerald-400 font-bold">AUTO</span>}
            </div>
            <div className="flex gap-1.5">
              {[0, 1, 2].map((idx) => {
                const mid = managersList[idx];
                const crew = p.crew.find(c => c.id === mid);
                return (
                  <button
                    key={idx}
                    onClick={() => setPickerSlot(idx)}
                    className={`btn-press flex-1 h-8 rounded-lg border flex items-center justify-center gap-1.5 px-2 text-[11px] font-bold uppercase transition-all ${
                      crew
                        ? "border-amber-400/40 bg-amber-400/12 text-[#E5B84B] hover:border-amber-300/65"
                        : "border-dashed border-zinc-700 bg-surface2/60 text-zinc-400 hover:border-amber-400/40 hover:text-zinc-200"
                    }`}
                  >
                    {crew ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-[#EA8C22] shrink-0" />
                        <span className="truncate">{crew.name.split(" ")[0]}</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3 w-3 shrink-0" />
                        <span className="text-[10px] font-bold">Slot {idx + 1}</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {pickerSlot !== null && (
        <BottomSheet title={`Assign Manager · Slot ${pickerSlot + 1}`} kicker={h.name} onClose={() => setPickerSlot(null)}>
           <div className="space-y-2 p-1">
              {managersList[pickerSlot] && (
                <button
                  onClick={() => {
                    act("assign_hustle", { hid: h.id, cid: null, slot: pickerSlot, plot: plotIdx });
                    setPickerSlot(null);
                    toast.info(`Cleared manager assignment on Plot ${plotIdx + 1}`);
                  }}
                  className="btn-press w-full text-center py-2 text-xs font-black uppercase tracking-wider text-[#B91C1C] dark:text-rose-300 border-2 border-[#16181D] bg-[#FDECEA] dark:bg-rose-950/35 hover:brightness-95 rounded-[5px] shadow-[2px_2px_0_#16181D]"
                >
                  Unassign Slot {pickerSlot + 1} Manager
                </button>
              )}
              {(!p.crew || p.crew.length === 0) ? (
                <div className="rounded-[6px] border-2 border-dashed border-[#16181D]/55 bg-surface p-4 text-center text-xs font-semibold text-zinc-400">No crew available.</div>
              ) : (
                p.crew.map((c) => {
                  const alreadyHere = managersList.includes(c.id);
                  const blocked =
                    alreadyHere || c.status === "kidnapped" || Boolean(c.injury) || Boolean(c.injured_until && c.injured_until > now) ||
                    Boolean(c.assign && (c.assign.startsWith("heist") || c.assign.startsWith("listed") || c.assign.startsWith("build:") || c.assign.startsWith("trafficking:") || c.assign.startsWith("project:")));
                  const statusLabel = alreadyHere
                    ? "On This Plot"
                    : c.injury
                    ? "Injured"
                    : c.status === "kidnapped"
                    ? "Kidnapped"
                    : c.assign?.startsWith("build:")
                    ? "Building"
                    : c.assign?.startsWith("trafficking:")
                    ? "Smuggling"
                    : c.assign?.startsWith("project:")
                    ? "Project"
                    : c.assign?.startsWith("heist")
                    ? "On Heist"
                    : c.assign?.startsWith("listed") ? "Listed" : c.assign ? c.assign.replace(/^hustle:plot_/, "P").replace(/^front:/, "") : "Ready";
                  return (
                    <button
                      key={c.id}
                      disabled={blocked}
                      onClick={() => {
                        act(
                          "assign_hustle",
                          { hid: h.id, cid: c.id, slot: pickerSlot, plot: plotIdx },
                          {
                            onResult: (r) => {
                              if (r.autoCollected > 0) {toast.success(`Assigned ${c.name} & auto-collected ${cedi(r.autoCollected)} dirty cash!`);} else {toast.success(`Assigned ${c.name} to Plot ${plotIdx + 1}! Auto-collect active.`);}
                            },
                          }
                        );
                        setPickerSlot(null);
                      }}
                      className={`w-full flex items-center justify-between gap-2 p-2.5 border-2 rounded-[5px] transition-all ${
                        blocked ? "border-[#16181D]/45 bg-[#EFE9DA] dark:bg-zinc-900/70 opacity-80 cursor-not-allowed" : "btn-press border-[#16181D] bg-surface shadow-[2px_2px_0_#16181D] hover:border-[#EA8C22]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CrewTypeIcon role={c.arch} size="sm" />
                        <div className="text-left min-w-0">
                          <div className="text-sm font-black text-zinc-100 truncate">{c.name}</div>
                          <div className="text-[10px] text-zinc-400 font-mono font-bold">L{c.lvl || 1}</div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-[4px] border border-[#16181D]/40 px-2 py-0.5 text-[10px] font-mono font-black uppercase ${
                          blocked
                            ? alreadyHere ? "bg-[#FFF4E0] dark:bg-amber-950/50 text-[#9A4B06] dark:text-amber-300" : "bg-[#FDECEA] dark:bg-rose-950/50 text-[#B91C1C] dark:text-rose-300"
                            : c.assign ? "bg-[#FFF4E0] dark:bg-amber-950/40 text-[#9A4B06] dark:text-amber-300" : "bg-[#E6F4EC] dark:bg-emerald-950/40 text-[#0F6B3D] dark:text-kgreen"
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </button>
                  );
                })
              )}
           </div>
        </BottomSheet>
      )}
    </Card>
  );
}
function FrontCard({ f, now, custom }) {
  const { p, d, config, act } = useGame(useShallow((s) => ({ p: s.player, d: s.derived, config: s.config, act: s.act })));
  const [pickerOpen, setPickerOpen] = useState(false);
  const lvl = p.fronts[f.id] ? 1 : 0;
  const fd = d.fronts[f.id] || {};
  const batch = p.batches.find((b) => b.front === f.id);
  const cap = fd.cap;
  const maxWash = big(p.dirty) < big(cap) ? big(p.dirty) : big(cap);
  const [amtText, setAmtText] = useState("");
  const cds = d.cooldowns || {};
  const frontLeft = Math.max(0, (cds.front_until?.[f.id] || 0) - now);
  const activeWashingBatches = (p.batches || []).filter((b) => Number(b.end || 0) > now);
  const activeWashingCount = activeWashingBatches.length;
  const maxWashesActive = activeWashingCount >= 2;
  const nextWashSlotLeft = maxWashesActive ? Math.max(0, Math.min(...activeWashingBatches.map((b) => Number(b.end || 0))) - now) : 0;
  const critical = fd.condition_state === "critical";
  const mgrId = p.front_assign?.[f.id];
  const mgr = p.crew.find((c) => c.id === mgrId);
  const isDirtyCost = f.id !== "chopbar" && (f.currency === "dirty" || fd.currency === "dirty");
  const frontPrice = f.id === "chopbar" ? 0 : (fd.cost !== undefined ? fd.cost : f.cost);
  const canBuy = frontPrice <= 0 || (isDirtyCost ? big(p.dirty) >= big(frontPrice) : big(p.clean) >= big(frontPrice));
  const reqCrew = fd.build_crew || f.build_crew || 1;
  const buildTime = fd.build_time || f.build_time || 300;
  const isBuilding = Boolean(fd.is_building);
  const buildingPlot = fd.building_plot;
  const availableCrew = (p.crew || []).filter((cr) => {
    if (!cr || cr.merc || cr.status === "kidnapped" || cr.injury) return false;
    if (cr.injured_until && cr.injured_until > now) return false;
    return !cr.assign;
  });
  const hasCrew = availableCrew.length >= reqCrew;
  const ownedFrontsCount = Object.values(p.fronts || {}).filter((v) => v).length;
  const isFrontLimitReached = lvl === 0 && ownedFrontsCount >= config.fronts.length;
  let blocked = null;
  let blockedTitle = "Start washing";
  if (d.is_arrested) {blocked = <Siren className="h-4 w-4 text-blood animate-pulse" />; blockedTitle = "Blocked while arrested";} else if (critical) {blocked = <AlertTriangle className="h-4 w-4 text-blood" />; blockedTitle = "Front is Critical — assign crew to repair";} else if (frontLeft > 0) {blocked = <Hourglass className="h-4 w-4 text-zinc-600" />; blockedTitle = `Front resting: ${dur(frontLeft)} left`;} else if (maxWashesActive) {blocked = <Clock className="h-4 w-4 text-orange-400" />; blockedTitle = `2/2 fronts currently washing (next slot in ${dur(nextWashSlotLeft)})`;}
  const washAmt = big(amtText || "0") || maxWash;
  const IconC = Building2;
  return (
    <Card accent={batch ? "green" : lvl ? (critical ? "red" : "gold") : "none"} className="p-2.5">
      {custom?.headerBar && (<div className="mb-2 border-b-2 border-[#16181D]/15 pb-2"> {custom.headerBar} </div>)}
      {frontLeft > 0 && (
        <div className="flex items-center gap-1.5 text-[9px] font-bold text-orange-400 mb-2 bg-orange-950/20 p-1 rounded border border-orange-900/30">
          <Clock className="h-3 w-3" />
          <span>Resting: {dur(frontLeft)}</span>
        </div>
      )}
      {lvl > 0 && !batch && frontLeft <= 0 && maxWashesActive && (
        <div className="flex items-center gap-1.5 text-[9px] font-bold text-amber-300 mb-2 bg-amber-950/25 p-1 rounded border border-amber-800/40">
          <Clock className="h-3 w-3 shrink-0" />
          <span>2/2 Fronts Washing · Next slot in {dur(nextWashSlotLeft)}</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 font-display text-sm uppercase text-zinc-100"> <IconC className="h-3.5 w-3.5 text-gold" /> <span className="truncate">{custom?.customName || f.name}</span> </div>
          <div className="flex flex-wrap items-center gap-2.5 mt-1 text-[11px] text-zinc-300 font-semibold">
            <div className="flex items-center gap-1"><Droplets className="h-3.5 w-3.5 text-sky-400" /> {fmt(cap)}</div>
            <div className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-zinc-400" /> {lvl === 0 ? dur(buildTime) : dur(fd.dur || f.dur)}</div>
            {lvl > 0 && (() => {
              const placed = (p.player_plots || []).find((pl) => pl?.isUnlocked && pl?.frontID === f.id);
              const fDist = placed ? resolvePlotDistrict(placed.plotID) : FRONT_ID_TO_DISTRICT[f.id];
              const dHeat = fDist ? (p.worldSim?.districts?.[fDist]?.heat || 0) : 0;
              if (dHeat < 25) return null;
              return (
                <div title="Legit Front Businesses are completely immune to Turf Heat & Lockdowns" className="flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400" >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Heat Immune</span>
                </div>
              );
            })()}
            {lvl === 0 && (<div className={`flex items-center gap-1 font-mono text-[10px] ${hasCrew ? "text-emerald-300" : "text-amber-300"}`}> <Users className="h-3 w-3" /> {reqCrew} Crew </div>)}
          </div>
        </div>
        {lvl === 0 ? (
          <Btn
            variant={canBuy && hasCrew && !isBuilding && !isFrontLimitReached && !fd.locked ? "green" : "ghost"}
            size="sm"
            onClick={() => act("buy_front", { fid: f.id, ...(custom?.plotID !== undefined ? { plot: custom.plotID } : {}), crew_ids: availableCrew.slice(0, reqCrew).map((c) => c.id) })}
            disabled={!canBuy || !hasCrew || isBuilding || isFrontLimitReached || Boolean(fd.locked)}
            title={
              fd.locked
                ? "Locked by progression gate"
                : isBuilding
                ? `Under construction on Plot ${(buildingPlot ?? 0) + 1}`
                : isFrontLimitReached
                ? "Front business limit reached"
                : !canBuy ? isDirtyCost ? "Insufficient dirty cash" : "Insufficient clean cash" : !hasCrew ? `Requires ${reqCrew} free crew (${availableCrew.length} ready)` : undefined
            }
          >
            <div className="flex items-center gap-1">
              <Coins className="h-3.5 w-3.5" />
              <span>
                {fd.locked
                  ? "Locked"
                  : isBuilding
                  ? `Building P${(buildingPlot ?? 0) + 1}`
                  : isFrontLimitReached ? "Limit" : !hasCrew ? `Need ${reqCrew} Crew` : frontPrice === 0 ? "GH₵0 (FREE)" : `${fmt(frontPrice)}${isDirtyCost ? " Dirty" : ""}`}
              </span>
            </div>
          </Btn>
        ) : (
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            title={mgr ? `Assigned: ${mgr.name}` : "Assign front manager"}
            aria-label={mgr ? `Assigned: ${mgr.name}` : "Assign front manager"}
            className={`h-8 rounded-md border flex items-center justify-center text-[11px] font-bold uppercase ${
              mgr ? "px-2.5 border-gold/40 bg-gold/10 text-gold" : "w-8 border-zinc-700 text-zinc-300 hover:border-gold/50"
            }`}
          >
            {mgr ? mgr.name.split(" ")[0] : <UserPlus className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>
      {lvl > 0 && (() => {
        const frontCondVal = fd.condition ?? 100;
        const canRepairFront = Boolean(activeAssignedFrontCrew(p, f.id, now));
        return (
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1">
              <ConditionStrip
                kind="front"
                id={f.id}
                cond={frontCondVal}
                state={fd.condition_state || "pristine"}
                managed={canRepairFront}
                rateText={canRepairFront ? "Repairing" : "Needs Manager"}
              />
            </div>
            {frontCondVal < 100 && (
              canRepairFront ? (
                <span
                  className="mt-2 shrink-0 rounded-[4px] border border-kgreen/40 bg-kgreen/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-kgreen"
                  title="Assigned crew is slowly repairing this front business"
                >
                  Repairing
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="mt-2 shrink-0 rounded-[4px] border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-400 hover:bg-amber-500/20"
                  title="Assign an active crew member so this front business slowly repairs"
                >
                  Assign Crew
                </button>
              )
            )}
          </div>
        );
      })()}
      {lvl > 0 && !batch && (
        <div className="mt-2 flex items-center gap-1">
           <input type="number" placeholder={fmt(maxWash)} value={amtText} onChange={(e) => setAmtText(e.target.value)} className="flex-1 h-8 bg-ink border border-zinc-800 px-2 text-xs text-gold font-display" />
          <button
            disabled={!!blocked || washAmt <= 0n}
            onClick={() => act("launder", { fid: f.id, amount: washAmt.toString() })}
            title={blockedTitle}
            className="h-8 px-3 bg-kgreen text-ink font-black text-[10px] uppercase rounded disabled:opacity-20"
          >
            {blocked || <CheckCircle2 className="h-4 w-4" />}
          </button>
        </div>
      )}
      {batch && (
        <div className="mt-2">
          <div className="flex justify-between items-center mb-1 text-[10px] font-black text-kgreen uppercase tracking-tight">
            <span>{batch.end > now ? dur(batch.end - now) : "Ready"}</span>
            <span>{cedi(batch.out)}</span>
          </div>
          <Bar pct={batch.end > (batch.start || 0) ? ((now - (batch.start || 0)) / (batch.end - (batch.start || 0))) * 100 : 100} color="green" h={2} />
          {batch.end <= now && (<button onClick={() => act("collect_batch", { bid: batch.id })} className="w-full mt-2 h-7 bg-kgreen text-ink font-black text-[10px] uppercase rounded" > Collect </button>)}
        </div>
      )}
      {pickerOpen && (
        <BottomSheet title={`Front Manager: ${f.name}`} onClose={() => setPickerOpen(false)}>
           <div className="space-y-1.5 p-1">
              <button onClick={() => { act("assign_front", { fid: f.id, cid: null }); setPickerOpen(false); }} className="w-full text-center py-2 text-xs text-zinc-500 border border-zinc-900 mb-2" > No Manager </button>
              {p.crew.map(c => {
                const isInjured = Boolean(c.injury || (c.injured_until && c.injured_until > now));
                const isUnavailable = Boolean(
                  c.assign?.startsWith("heist") || c.assign?.startsWith("listed") || c.assign?.startsWith("build:") || c.assign?.startsWith("trafficking:") || c.assign?.startsWith("project:") || c.status === "kidnapped" ||
                    isInjured
                );
                const formattedAssign = c.assign
                  ? c.assign === "defense"
                    ? "Defense"
                    : c.assign.startsWith("hustle:")
                    ? (() => {const plotPart = c.assign.split(":").find((x) => x.startsWith("plot_")); return plotPart ? `Plot ${Number(plotPart.replace("plot_", "")) + 1}` : "Hustle";})()
                    : c.assign.startsWith("front:")
                    ? "Front"
                    : c.assign.startsWith("facility:")
                    ? "Facility"
                    : c.assign.startsWith("build:")
                    ? "Building"
                    : c.assign.startsWith("trafficking:")
                    ? "Smuggling"
                    : c.assign.startsWith("project:") ? "Project" : c.assign.startsWith("heist") ? "On Heist" : c.assign.startsWith("listed") ? "Market Listed" : c.assign
                  : "";
                const currentStation = c.assign === `front:${f.id}` ? "Busy (Here)" : c.assign ? `Busy (${formattedAssign})` : "Ready";
                return (
                  <button
                    key={c.id}
                    disabled={isUnavailable}
                    onClick={() => {
                      act("assign_front", { fid: f.id, cid: c.id });
                      setPickerOpen(false);
                      toast.success(`Assigned ${c.name} as manager of ${f.name}!`);
                    }}
                    className={`w-full flex items-center justify-between p-2 border-2 rounded-[4px] bg-surface ${isUnavailable ? "border-[#16181D]/30 opacity-45 cursor-not-allowed" : "border-[#16181D] shadow-[2px_2px_0_#16181D] hover:border-gold"}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CrewTypeIcon role={c.arch} size="sm" />
                      <div className="text-left min-w-0"> <div className="text-sm font-bold text-zinc-100 truncate">{c.name}</div> <div className="text-[10px] text-zinc-400 font-mono">L{c.lvl || 1}</div> </div>
                    </div>
                    {isUnavailable ? (
                      <span className="text-[10px] text-rose-400 font-bold"> {isInjured ? "Injured" : c.status === "kidnapped" ? "Kidnapped" : formattedAssign} </span>
                    ) : (
                      <span className={`text-[10px] font-mono font-bold ${c.assign ? "text-amber-400" : "text-kgreen"}`}>{currentStation}</span>
                    )}
                  </button>
                );
              })}
           </div>
        </BottomSheet>
      )}
    </Card>
  );
}
function LiveGlobalCityEventBanner({ ev, suspended = false }) {const now = useNow(suspended ? 15000 : 1000); return <GlobalCityEventBanner ev={ev} now={now} />;}
function CooldownsAndWaitingStrip({ p, d, now, activeBuffs, setTab, openMore, onOpenAllPlots }) {
  if (!p) return null;
  const items = [];
  const cds = p.cooldowns || {};
  const pushGroupWait = (id, label, icon, ends, onClick) => {
    if (!ends || ends.length === 0) return;
    const readyCount = ends.filter((e) => e <= now).length;
    const minEnd = Math.min(...ends);
    const rem = Math.max(0, Math.ceil(minEnd - now));
    items.push({id, label: ends.length > 1 ? `${label} (${ends.length})` : label, icon, rem, ready: readyCount > 0, kind: readyCount > 0 ? "ready" : "waiting", onClick,});
  };
  const pushMaxCd = (id, label, icon, untilTs, kind = "cooldown", onClick) => {const rem = Math.ceil((Number(untilTs) || 0) - now); if (rem > 0) {items.push({ id, label, icon, rem, ready: false, kind, onClick });}};
  if (p.raid && (p.raid.resolve_at || 0) > 0) {
    const rem = Math.max(0, Math.ceil(p.raid.resolve_at - now));
    items.push({id: "raid", label: "Raid", icon: Siren, rem, ready: rem <= 0, kind: "danger", onClick: () => openMore("rivals"),});
  }
  const plotBuilds = (p.player_plots || []).filter((pl) => pl.building).map((pl) => Number(pl.building.end || 0));
  pushGroupWait("plot_build", "Build", Building2, plotBuilds, onOpenAllPlots);
  const facBuilds = (p.facility_builds || []).map((b) => Number(b.end || 0));
  pushGroupWait("fac_build", "Compound", Building2, facBuilds, () => openMore("mansion"));
  const batchEnds = (p.batches || []).map((b) => Number(b.end || 0));
  pushGroupWait("batches", "Wash", Droplets, batchEnds, () => setTab("hustle_plots"));
  const heistEnds = (p.heists || []).map((h) => Number(h.end || 0));
  pushGroupWait("heists_run", "Heist", Crosshair, heistEnds, () => setTab("heists"));
  const farmEnds = (p.farm?.plots || []).filter((pl) => pl.strain).map((pl) => Number(pl.end || 0));
  pushGroupWait("farm_grow", "Farm", Sprout, farmEnds, () => setTab("farm"));
  const workEnds = [
    ...(p.workshop?.benches || []),
    ...Object.values(p.facility_sites?.workshop || {}).flatMap((site) => site?.benches || []),
  ].filter((b) => b.weaponId || b.productId).map((b) => Number(b.end || 0));
  pushGroupWait("workshop", "Forge", Hammer, workEnds, () => openMore("workshop"));
  const labEnds = [
    ...(p.methlab?.benches || []),
    ...Object.values(p.facility_sites?.methlab || {}).flatMap((site) => site?.benches || []),
  ].filter((b) => b.productId).map((b) => Number(b.end || 0));
  pushGroupWait("methlab", "Lab", FlaskConical, labEnds, () => setTab("methlab"));
  const mineEnds = (p.mining?.rigs || []).filter((r) => r.mineralId).map((r) => Number(r.end || 0));
  pushGroupWait("mining", "Mine", Pickaxe, mineEnds, () => setTab("mining"));
  const studioEnds = (p.music_studio?.booths || []).filter((b) => b.trackId).map((b) => Number(b.end || 0));
  pushGroupWait("studio", "Studio", Music, studioEnds, () => openMore("musicstudio"));
  const sb = p?.side_businesses || {};
  const churchEnds = (sb.church?.sanctuaries || []).filter((s) => s?.serviceId).map((s) => Number(s.end || 0));
  if (churchEnds.length > 0) pushGroupWait("church", "Church", Church, churchEnds, () => openMore("church"));
  const streamEnds = (sb.streaming?.studios || []).filter((s) => s?.formatId).map((s) => Number(s.end || 0));
  if (streamEnds.length > 0) pushGroupWait("streaming", "Stream", Zap, streamEnds, () => openMore("streaming"));
  const cyberEnds = (sb.cyberfraud?.hubs || []).filter((h) => h?.opId).map((h) => Number(h.end || 0));
  if (cyberEnds.length > 0) pushGroupWait("cyberfraud", "Cyber", Laptop, cyberEnds, () => openMore("cyberfraud"));
  const cellEnds = (sb.assassins_school?.cells || []).filter((c) => c?.contractId).map((c) => Number(c.end || 0));
  if (cellEnds.length > 0) pushGroupWait("assassin_cells", "Contract", Crosshair, cellEnds, () => setTab("robbery"));
  const robberyEnds = (p.robberies || []).filter((r) => r.status === "active").map((r) => Number(r.end || 0));
  pushGroupWait("robbery_run", "Robbery", AlertTriangle, robberyEnds, () => setTab("robbery"));
  const trafEnds = (p.trafficking || []).filter((t) => t.status === "active").map((t) => Number(t.end || 0));
  pushGroupWait("trafficking", "Trafficking", Truck, trafEnds, () => setTab("farm"));
  const smugEnds = (p.smuggler_shipments || []).filter((s) => s.status === "active").map((s) => Number(s.end || 0));
  pushGroupWait("smuggler", "Smuggler", Package, smugEnds, () => openMore("locker"));
  const injuredEnds = (p.crew || []).filter((c) => Number(c.injured_until || 0) > now).map((c) => Number(c.injured_until || 0));
  if (injuredEnds.length > 0) {pushMaxCd("injured", injuredEnds.length > 1 ? `Heal (${injuredEnds.length})` : "Heal", HeartPulse, Math.min(...injuredEnds), "danger", () => openMore("medical"));}
  const frontCds = Object.values(cds.front || {}).map((t) => Number(t || 0)).filter((t) => t > now);
  if (frontCds.length > 0) {pushMaxCd("cd_front", frontCds.length > 1 ? `Front CD (${frontCds.length})` : "Front CD", Store, Math.min(...frontCds), "cooldown", () => setTab("hustle_plots"));}
  const activeHeistTpls = new Set((p.heists || []).map((h) => h.tpl));
  const heistCds = [Number(cds.heist_until || 0), ...Object.entries(cds.heist_by || {}) .filter(([id]) => !activeHeistTpls.has(id)) .map(([, t]) => Number(t || 0)),].filter((t) => t > now);
  if (heistCds.length > 0) {pushMaxCd("cd_heist", heistCds.length > 1 ? `Heist CD (${heistCds.length})` : "Heist CD", Timer, Math.min(...heistCds), "cooldown", () => setTab("heists"));}
  const robCds = [Number(cds.robbery_until || 0), ...Object.values(cds.robbery_by || {}).map((t) => Number(t || 0))].filter((t) => t > now);
  if (robCds.length > 0) {pushMaxCd("cd_rob", "Rob CD", Timer, Math.min(...robCds), "cooldown", () => setTab("robbery"));}
  const smugCds = Object.values(cds.smuggling_by || {}).map((t) => Number(t || 0)).filter((t) => t > now);
  if (smugCds.length > 0) {pushMaxCd("cd_smug", "Route CD", Truck, Math.min(...smugCds), "cooldown", () => setTab("farm"));}
  pushMaxCd("cd_blackmail", "Extort CD", Scale, cds.blackmail_until, "cooldown", () => openMore("blackmail"));
  pushMaxCd("cd_farm", "Farm CD", Sprout, cds.farm_until, "cooldown", () => setTab("farm"));
  pushMaxCd("cd_lab", "Lab CD", FlaskConical, cds.methlab_until, "cooldown", () => setTab("methlab"));
  pushMaxCd("cd_mine", "Mine CD", Pickaxe, cds.mining_until, "cooldown", () => setTab("mining"));
  const rivalCds = Object.values(p.rival_cd || {}).map((t) => Number(t || 0)).filter((t) => t > now);
  if (rivalCds.length > 0) {pushMaxCd("cd_rival", rivalCds.length > 1 ? `Rival CD (${rivalCds.length})` : "Rival CD", Swords, Math.min(...rivalCds), "cooldown", () => openMore("rivals"));}
  const donCd = Math.max(Number(p.area_don?.next_attack_at || 0), Number(p.area_don_cooldown_until || 0));
  pushMaxCd("cd_don", "Don CD", Skull, donCd, "cooldown", () => openMore("rivals"));
  const gfDateCds = Object.values(cds.gf_date_by || {}).map((t) => Number(t || 0)).filter((t) => t > now);
  if (gfDateCds.length > 0) {pushMaxCd("cd_gf_date", "Date CD", Clock, Math.min(...gfDateCds), "cooldown", () => openMore("girlfriend"));}
  const gfCourtCds = Object.values(cds.gf_court_by || {}).map((t) => Number(t || 0)).filter((t) => t > now);
  if (gfCourtCds.length > 0) {pushMaxCd("cd_gf_court", "Court CD", Clock, Math.min(...gfCourtCds), "cooldown", () => openMore("girlfriend"));}
  pushMaxCd("shield", "Shield", Shield, p.shield_until, "buff");
  pushMaxCd("lie_low", "Lie Low", EyeOff, p.lie_low_until, "buff");
  (p.active_consumable_buffs || []).forEach((b) => {
    const rem = Math.ceil((Number(b.expires_at) || 0) - now);
    if (rem > 0 && rem <= 86400) {items.push({ id: `cbuf_${b.id}`, label: b.name, icon: Zap, rem, ready: false, kind: "buff" });}
  });
  const nowMs = now * 1000;
  (activeBuffs || []).forEach((mb) => {
    const rem = Math.ceil(((Number(mb.expiresAt) || 0) - nowMs) / 1000);
    if (rem > 0) {items.push({ id: `mbuf_${mb.id}`, label: mb.label || mb.id.replace(/_/g, " "), icon: Zap, rem, ready: false, kind: "buff" });}
  });
  const readyTotal = items.filter((it) => it.ready).length;
  return (
    <div className="my-2.5 rounded-[6px] border-2 border-[#16181D] bg-surface comic-tile-grid overflow-hidden shadow-[3px_3px_0_#16181D]" data-testid="cooldowns-waiting-strip" >
      <div className="comic-dark flex items-center justify-between gap-2 border-b-2 border-[#16181D] bg-[#1A1E26] px-2.5 py-1.5 text-[#F4EFE1]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Timer className="h-3.5 w-3.5 text-[#EA8C22] shrink-0" />
          <span className="font-display text-[10.5px] font-black uppercase tracking-wider text-[#F4EFE1] truncate">Live Ops &amp; Cooldowns</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {readyTotal > 0 && (<span className="rounded-[3px] border border-[#16181D] bg-[#147A46] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[#FFFDF8]"> {readyTotal} Ready </span>)}
          <span className="font-mono text-[9.5px] font-bold uppercase text-[#EA8C22]"> {items.length > 0 ? `${items.length} Active` : "All Clear"} </span>
        </div>
      </div>
      <div className="px-2.5 py-2">
        {items.length === 0 ? (
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-kgreen"><CheckCircle2 className="h-3.5 w-3.5 shrink-0" /><span>No active cooldowns or waiting timers</span></div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {items.map((it) => {
              const Icon = it.icon || Clock;
              const styleCls =
                it.kind === "ready"
                  ? "border-[#147A46] bg-[#E6F4EC] dark:bg-[#147A46]/20 text-[#0F6B3D] dark:text-emerald-300"
                  : it.kind === "danger"
                  ? "border-[#C63327] bg-[#FDECEA] dark:bg-[#C63327]/20 text-[#B91C1C] dark:text-rose-300"
                  : it.kind === "waiting"
                  ? "border-[#D97712] bg-[#FFF4E0] dark:bg-[#EA8C22]/15 text-[#9A4B06] dark:text-[#EA8C22]"
                  : it.kind === "buff" ? "border-[#147A46] bg-[#E6F4EC] dark:bg-emerald-500/15 text-[#0F6B3D] dark:text-emerald-300" : "border-[#16181D] bg-[#EFE9DA] dark:bg-zinc-900/90 text-[#075985] dark:text-sky-300";
              const Tag = it.onClick ? "button" : "div";
              return (
                <Tag
                  key={it.id}
                  {...(it.onClick ? { type: "button", onClick: it.onClick } : {})}
                  className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-1 text-[10px] leading-none shadow-[1.5px_1.5px_0_#16181D] ${styleCls} ${
                    it.onClick ? "btn-press hover:brightness-95 cursor-pointer" : ""
                  }`}
                  title={`${it.label}: ${it.ready ? "Ready" : dur(it.rem)}`}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span className="font-extrabold text-zinc-100 whitespace-nowrap">{it.label}</span>
                  <span className="font-mono font-black tabular-nums whitespace-nowrap">{it.ready ? "READY!" : dur(it.rem)}</span>
                </Tag>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
export default function Empire({forceListMode = false, isBackgroundPreload = false, isSuspended = false, onPreloadStatusChange,}) {
  const [rawCityMode, cityFail] = useCityMode();
  const cityMode = forceListMode ? "list" : rawCityMode;
  const [citySel, setCitySel] = useState(null);
  const [isPedInspectOpen, setIsPedInspectOpen] = useState(false);
  const [isBuildingModalOpen, setIsBuildingModalOpen] = useState(false);
  const [showAllPlots, setShowAllPlots] = useState(false);
  const [showSettingsSheet, setShowSettingsSheet] = useState(false);
  const [showStatsSheet, setShowStatsSheet] = useState(false);
  const [showCrewSheet, setShowCrewSheet] = useState(false);
  const [isFullscreenMap, setIsFullscreenMap] = useState(false);
  const [mapWebglReady, setMapWebglReady] = useState(false);
  const [mapLoadingDone, setMapLoadingDone] = useState(() => forceListMode || cityMode !== "city");
  const [loadProgress, setLoadProgress] = useState(6);
  const handleMapReady = useCallback(() => setMapWebglReady(true), []);
  const handleMapLoadComplete = useCallback(() => setMapLoadingDone(true), []);
  const toggleFullscreenMap = useCallback(() => setIsFullscreenMap((prev) => !prev), []);
  const openAllPlotsModal = useCallback(() => setShowAllPlots(true), []);
  useEffect(() => {
    const handleOpenAllPlots = () => setShowAllPlots(true);
    const handleFocusPolice = () => {window.dispatchEvent(new CustomEvent("uw:focus-coord", { detail: { x: -4.0, z: 24.0, zoom: 48 } }));};
    window.addEventListener("uw:open-all-plots", handleOpenAllPlots);
    window.addEventListener("uw:focus-police-hq", handleFocusPolice);
    return () => {window.removeEventListener("uw:open-all-plots", handleOpenAllPlots); window.removeEventListener("uw:focus-police-hq", handleFocusPolice);};
  }, []);
  useEffect(() => {if (cityMode !== "city") {setMapLoadingDone(true);}}, [cityMode]);
  useEffect(() => {
    if (isBackgroundPreload || isSuspended) {
      setShowAllPlots(false);
      setShowSettingsSheet(false);
      setShowStatsSheet(false);
      setShowCrewSheet(false);
      setCitySel(null);
    }
  }, [isBackgroundPreload, isSuspended]);
  useEffect(() => {if (typeof onPreloadStatusChange === "function") {onPreloadStatusChange({ready: mapLoadingDone, progress: mapLoadingDone ? 100 : loadProgress,});}}, [loadProgress, mapLoadingDone, onPreloadStatusChange]);
  const renderLand = (only) => (
    <Suspense fallback={null}>
      <LandSlots
        only={only}
        renderHustle={(hid, landNo, plotIdx, streetName, custom) => {
          const h = config.hustles.find((x) => x.id === hid);
          return h ? <HustleCard h={h} now={now} landNo={landNo} plotIdx={plotIdx} streetName={streetName} custom={custom} /> : null;
        }}
        renderFront={(f, custom) => (<FrontCard key={f.id} f={f} now={now} custom={custom} />)}
      />
    </Suspense>
  );
  const { p, d, config, activeBuffs, openMore, setTab } = useGame(
    useShallow((s) => ({p: s.player, d: s.derived, config: s.config, activeBuffs: s.activeBuffs, openMore: s.openMore, setTab: s.setTab,}))
  );
  const effectiveSuspended = Boolean(isSuspended || (isBackgroundPreload && mapLoadingDone));
  const now = useNow(effectiveSuspended ? 30000 : cityMode === "city" && !citySel && !isBuildingModalOpen ? 10000 : 1000);
  const renderPlotForZoom = useCallback(
    (plotId) => (
      <div className="space-y-2.5">
        <Suspense fallback={null}>
          <LandSlots
            only={plotId}
            renderHustle={(hid, landNo, plotIdx, streetName, custom) => {
              const h = config.hustles.find((x) => x.id === hid);
              return h ? <HustleCard h={h} now={now} landNo={landNo} plotIdx={plotIdx} streetName={streetName} custom={custom} /> : null;
            }}
            renderFront={(f, custom) => (<FrontCard key={f.id} f={f} now={now} custom={custom} />)}
          />
        </Suspense>
      </div>
    ),
    [config.hustles, now]
  );
  const exposed = Math.max(0, Number(p.dirty) - Number(d.vault_cap));
  return (
    <div
      className={
        cityMode === "city"
          ? "relative w-full h-full flex-1 min-h-0 flex flex-col overflow-hidden"
          : forceListMode ? "relative w-full" : "relative w-full h-full flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-3 sm:px-6"
      }
    >
      {cityMode === "city" ? (
        <div className="relative w-full h-full flex-1 min-h-0 flex flex-col overflow-hidden">
          {!p.first_business_claimed && (
            <div className="absolute top-14 left-2.5 right-2.5 sm:left-auto sm:right-3 sm:w-80 z-30 pointer-events-none"><div className="pointer-events-auto"><Suspense fallback={null}><ClaimFirstBusiness compact /></Suspense></div></div>
          )}
          <CityBoundary onFail={cityFail}>
            <Suspense fallback={null}>
              <City3D
                p={p}
                d={d}
                now={now}
                selected={citySel}
                onPick={setCitySel}
                onPedInspectChange={setIsPedInspectOpen}
                height="100%"
                isFullscreen={isFullscreenMap}
                onToggleFullscreen={toggleFullscreenMap}
                onOpenAllPlots={openAllPlotsModal}
                onOpenSettings={() => setShowSettingsSheet(true)}
                onOpenStats={() => setShowStatsSheet(true)}
                onOpenCrew={() => setShowCrewSheet(true)}
                onMapReady={handleMapReady}
                renderPlotUI={renderPlotForZoom}
                onBuildingModalChange={setIsBuildingModalOpen}
                suspended={
                  effectiveSuspended || showAllPlots || showSettingsSheet || showStatsSheet || showCrewSheet || citySel?.kind === "land" || citySel?.kind === "front" || citySel?.kind === "core_op" ||
                  citySel?.kind === "syndicate"
                }
              />
            </Suspense>
            {!mapLoadingDone && (<EmpireMapLoadingPage webglReady={mapWebglReady} onProgress={setLoadProgress} onComplete={handleMapLoadComplete} />)}
            <div
              className={`pointer-events-none absolute left-2 right-2 sm:left-auto sm:right-2.5 sm:w-[328px] z-[25] flex flex-col items-stretch gap-1.5 ${isPedInspectOpen || citySel ? "hidden sm:flex" : "flex"}`}
              style={{bottom: "calc(0.5rem + env(safe-area-inset-bottom, 0px))",}}
            >
              {d?.global_city_event && (<div className="pointer-events-auto"> <LiveGlobalCityEventBanner ev={d.global_city_event} suspended={effectiveSuspended} /> </div>)}
              <MapObjectivePill />
            </div>
            {citySel?.kind === "land" && (() => {
              const selectedPlot = (d.land || []).find((x) => x.plotID === citySel.id);
              const playerPlot = (p.player_plots || []).find((x) => x.plotID === citySel.id);
              const streetName = playerPlot?.streetName || selectedPlot?.streetName || `Plot #${citySel.id + 1}`;

              // If a Laundering Front is deployed on this plot, show its Laundering Front Compound
              if (playerPlot?.frontID) {
                const f = (config.fronts || []).find((x) => x.id === playerPlot.frontID);
                if (f) {
                  const frontSpecArgs = {
                    frontId: f.id,
                    frontName: playerPlot.customName || f.name,
                    tier: Number(f.tier || 1),
                    level: Number(p.fronts?.[f.id] || 1),
                    condition: Number(d?.fronts?.[f.id]?.condition ?? p.front_condition?.[f.id] ?? 100),
                  };
                  return (
                    <BottomSheet title={playerPlot.customName || f.name} kicker={`${streetName} · Laundering Front`} onClose={() => setCitySel(null)} layer="compound" testid="city-lot-sheet" maxH="88dvh" fullBleed >
                      <Suspense fallback={null}>
                        <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
                          <OperationCompoundView frontSpecArgs={frontSpecArgs} frontId={f.id} onClose={() => setCitySel(null)} ledgerTitle="Front Controls">
                            {renderLand(citySel.id)}
                          </OperationCompoundView>
                        </div>
                      </Suspense>
                    </BottomSheet>
                  );
                }
              }

              const hustleMeta = playerPlot?.hustleID ? (config.hustles || []).find((x) => x.id === playerPlot.hustleID) : null;
              const buildingMeta = playerPlot?.building
                ? playerPlot.building.fid
                  ? (config.fronts || []).find((x) => x.id === playerPlot.building.fid)
                  : (config.hustles || []).find((x) => x.id === playerPlot.building.hid)
                : null;
              const isEmpty = !playerPlot?.hustleID && !playerPlot?.building;
              const landSpecArgs = {
                plotId: citySel.id,
                streetName,
                businessName: playerPlot?.customName || hustleMeta?.name,
                hustleId: playerPlot?.hustleID || null,
                tier: Number(hustleMeta?.tier || 1),
                isUnlocked: Boolean(playerPlot?.isUnlocked),
                buildingName: buildingMeta?.name || (playerPlot?.building ? (playerPlot.building.fid || playerPlot.building.hid) : null),
                level: Number(p.hustles?.[playerPlot?.hustleID]?.lvl || 1),
                condition: playerPlot?.hustleID ? hustleCond(p, playerPlot.hustleID, citySel.id) : 100,
              };
              const sheetKicker = playerPlot?.building
                ? "Construction Site"
                : isEmpty
                  ? (playerPlot?.isUnlocked ? "Empty Turf Lot" : "Locked Turf Lot")
                  : "Street Hustle Compound";
              return (
                <BottomSheet title={playerPlot?.customName || hustleMeta?.name || streetName} kicker={sheetKicker} onClose={() => setCitySel(null)} layer="compound" testid="city-lot-sheet" maxH="88dvh" fullBleed >
                  <Suspense fallback={null}>
                    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
                      <OperationCompoundView landSpecArgs={landSpecArgs} plotId={citySel.id} onClose={() => setCitySel(null)} ledgerTitle={isEmpty ? (playerPlot?.isUnlocked ? "Build on Plot" : "Unlock Plot") : "Manage Plot"}>
                        {renderLand(citySel.id)}
                      </OperationCompoundView>
                    </div>
                  </Suspense>
                </BottomSheet>
              );
            })()}
            {citySel?.kind === "front" && (() => {
              const f = config.fronts[citySel.id] || config.fronts.find((x) => x.id === citySel.id);
              if (!f) return null;
              const frontSpecArgs = {
                frontId: f.id,
                frontName: f.name,
                tier: Number(f.tier || 1),
                level: Number(p.fronts?.[f.id] || 1),
                condition: Number(d?.fronts?.[f.id]?.condition ?? p.front_condition?.[f.id] ?? 100),
              };
              return (
                <BottomSheet title={f.name} kicker="Laundering Front Compound" onClose={() => setCitySel(null)} layer="compound" testid="city-front-sheet" maxH="88dvh" fullBleed >
                  <Suspense fallback={null}>
                    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
                      <OperationCompoundView frontSpecArgs={frontSpecArgs} frontId={f.id} onClose={() => setCitySel(null)} ledgerTitle="Front Controls">
                        <FrontCard f={f} now={now} />
                      </OperationCompoundView>
                    </div>
                  </Suspense>
                </BottomSheet>
              );
            })()}
            {(citySel?.kind === "core_op" || citySel?.kind === "syndicate") && (
              <Suspense fallback={null}>
                <MapLocationSheet selection={citySel} onClose={() => setCitySel(null)} />
              </Suspense>
            )}
          </CityBoundary>
        </div>
      ) : (
        <div className={forceListMode ? "pb-4" : "mx-auto w-full max-w-5xl pb-8 pt-2"}>
          {d?.global_city_event && (<div className="my-2"> <GlobalCityEventBanner ev={d.global_city_event} now={now} /> </div>)}
          <div className="grid grid-cols-3 gap-1.5 my-2">
            <button
              type="button"
              onClick={() => setTab("empire", { skipPrompt: true })}
              title="Open 3D Obuasi Turf Map"
              aria-label="Open 3D Turf Map"
              className="btn-press flex items-center gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-2 text-left hover:border-gold/60"
            >
              <Building2 className="h-4 w-4 text-gold shrink-0" />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="font-display text-[11px] uppercase tracking-wider text-zinc-100 truncate">3D Turf</div>
                <div className="font-mono text-[9px] font-bold text-gold truncate tabular-nums">{(p.player_plots || []).filter((pl) => pl.isUnlocked).length}/{(p.player_plots || []).length || 33}</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTab("crew", { skipPrompt: true })}
              title="Open Crew Squad & Operations"
              aria-label="Open Crew Squad"
              className="btn-press flex items-center gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-2 text-left hover:border-gold/60"
            >
              <Users className="h-4 w-4 text-gold shrink-0" />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="font-display text-[11px] uppercase tracking-wider text-zinc-100 truncate">Crew</div>
                <div className="font-mono text-[9px] font-bold text-kgreen truncate tabular-nums">{(p.crew || []).filter((c) => !c.assign && !c.injury && c.status !== "kidnapped").length}/{(p.crew || []).length}</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTab("vault", { skipPrompt: true })}
              title="Open Safehouse Vault & Cash Protection"
              aria-label="Open Vault"
              className="btn-press flex items-center gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-2 text-left hover:border-gold/60"
            >
              <Vault className={`h-4 w-4 shrink-0 ${exposed > 0 ? "text-blood" : "text-kgreen"}`} />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="font-display text-[11px] uppercase tracking-wider text-zinc-100 truncate">Vault</div>
                <div className={`font-mono text-[9px] font-bold truncate ${exposed > 0 ? "text-blood" : "text-kgreen"}`}>{exposed > 0 ? "Risk" : "Safe"}</div>
              </div>
            </button>
          </div>
          <CooldownsAndWaitingStrip p={p} d={d} now={now} activeBuffs={activeBuffs} setTab={setTab} openMore={openMore} onOpenAllPlots={openAllPlotsModal} />
          {d?.interlinks?.links && (
            <div className="my-2 rounded-[6px] border border-zinc-800 bg-surface p-2" data-testid="empire-interlinks-panel">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-display text-[11px] uppercase tracking-wider text-gold">Interlinks</span>
                <span className="font-mono text-[10px] font-bold text-emerald-400 tabular-nums">
                  {d.interlinks.links.filter((l) => l.active).length}/{d.interlinks.links.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                {d.interlinks.links.map((lk) => (
                  <div
                    key={lk.id}
                    className={`rounded-[5px] border px-2 py-1 text-[10px] leading-tight ${
                      lk.active
                        ? "border-emerald-700/50 bg-emerald-950/25 text-zinc-100"
                        : "border-zinc-800 bg-canvas/60 text-zinc-500"
                    }`}
                  >
                    <div className="truncate font-bold">{lk.from} → {lk.to}</div>
                    <div className={`font-mono text-[9px] truncate ${lk.active ? "text-emerald-400" : "text-zinc-500"}`}>
                      {lk.active ? lk.effect : "Locked"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <SectionTitle kicker="District Control · 33 Turf Plots" title="Businesses & Laundering Fronts" />
          {renderLand(null)}
          <div className="mt-4">
            <Suspense fallback={null}>
              <BattleHistory />
            </Suspense>
          </div>
        </div>
      )}
      {showAllPlots && (
        <Suspense fallback={null}>
          <AllPlotsManagerSheet isOpen={showAllPlots} onClose={() => setShowAllPlots(false)} onSelectPlot={(item) => {setCitySel(item);}} />
        </Suspense>
      )}
      {showSettingsSheet && (
        <BottomSheet title="Settings" onClose={() => setShowSettingsSheet(false)} testid="settings-modal-sheet" maxH="84vh">
          <Suspense fallback={null}><Settings /></Suspense>
        </BottomSheet>
      )}
      {showStatsSheet && (
        <BottomSheet title="Boss Stats & Trophies" onClose={() => setShowStatsSheet(false)} testid="stats-modal-sheet" maxH="84vh">
          <Suspense fallback={null}><StatsAchievements /></Suspense>
        </BottomSheet>
      )}
      {showCrewSheet && (
        <BottomSheet title="Crew Squad & Operations" onClose={() => setShowCrewSheet(false)} testid="crew-modal-sheet" maxH="84vh">
          <Suspense fallback={null}><Crew /></Suspense>
        </BottomSheet>
      )}
    </div>
  );
}
