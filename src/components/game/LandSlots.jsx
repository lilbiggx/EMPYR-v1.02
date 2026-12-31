import { useState } from "react";
import { Lock, Plus, Gift, MapPin, Bike, Smartphone, Shirt, Fuel, Package, Coins, Home, Ship, Building2, Hammer, Edit3, ArrowLeftRight, Pencil, Clock, Users, Trash2, Droplets, Footprints, Palmtree, Ticket, Zap, Flame, FlaskConical, Factory, Disc, Truck, Trees, ShoppingBag, Wrench, Cpu, Shield, Banknote, Briefcase, Anchor, Gem, Server, Milestone, Landmark, Search, Car, Dice5, Pickaxe, Globe, Scale, Utensils, Wine } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useGame } from "../../store/game";
import { getTurfPlotStoryGate } from "../../store/slices/storySlice";
import { useNow } from "../../hooks/useNow";
import { cedi, fmt, dur, big } from "../../lib/fmt";
import { getRushHustleFee } from "../../lib/valueOverrides";
import { Badge, Portrait } from "./v9";
import CrewTypeIcon from "./CrewTypeIcon";
import BottomSheet from "./BottomSheet";
import { Btn } from "./ui";
import { useConfirm } from "../../components/game/ConfirmContext";
import { hustleManagers } from "../../engine/gameEngine";
import { toast } from "../../lib/toastGate";
import { HUSTLE_ICONS, HUSTLE_COLORS, HustleIcon } from "./hustleIcons";
export { HUSTLE_ICONS, HUSTLE_COLORS, HustleIcon };
const TIER_ACCENT_COLORS = {1: "#a1a1aa", 2: "#22c55e", 3: "#38bdf8", 4: "#a78bfa", 5: "#eab308", 6: "#f97316", 7: "#ef4444", 8: "#ec4899",};
export function HustlePicker({ land, onClose, initialKind = "all" }) {
  const { player: p, derived: d, config, act } = useGame(useShallow((s) => ({ player: s.player, derived: s.derived, config: s.config, act: s.act })));
  const now = useNow(1000);
  const [bizType, setBizType] = useState(initialKind);
  const [tierFilter, setTierFilter] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const clean = big(p.clean);
  const dirty = big(p.dirty);
  const plots = p.player_plots || [];
  const currentPlot = plots.find((pl) => pl.plotID === land);
  const isUpdating = Boolean(currentPlot?.hustleID || currentPlot?.frontID);
  const currentHustle = currentPlot?.hustleID ? (config.hustles || []).find((h) => h.id === currentPlot.hustleID) : null;
  const currentFront = currentPlot?.frontID ? (config.fronts || []).find((f) => f.id === currentPlot.frontID) : null;
  const currentFrontBatchActive = Boolean(currentPlot?.frontID && (p.batches || []).some((b) => b.front === currentPlot.frontID));
  const currentPlotManagers = currentPlot?.hustleID ? hustleManagers(p, currentPlot.hustleID, land) : [];
  const ownedPlotByHid = {};
  const buildingPlotByHid = {};
  const placedPlotByFid = {};
  const buildingPlotByFid = {};
  plots.forEach((pl) => {
    if (!pl.isUnlocked) return;
    if (pl.hustleID) ownedPlotByHid[pl.hustleID] = pl.plotID;
    if (pl.building?.hid) buildingPlotByHid[pl.building.hid] = pl.plotID;
    if (pl.frontID) placedPlotByFid[pl.frontID] = pl.plotID;
    if (pl.building?.fid) buildingPlotByFid[pl.building.fid] = pl.plotID;
  });
  const availableCrew = (p.crew || []).filter((cr) => {
    if (!cr) return false;
    if (cr.merc) return false;
    if (cr.status === "kidnapped") return false;
    if (cr.injury) return false;
    if (cr.injured_until && cr.injured_until > now) return false;
    if (cr.assign) return false;
    return true;
  });
  const idleCrewCount = availableCrew.length;
  const qLower = searchTerm.trim().toLowerCase();
  const allRows = d?.hustle_catalog || (config.hustles || []).map((h) => ({
    hid: h.id,
    name: h.name,
    income: h.income,
    cost: h.id === "okada" ? 0 : h.cost,
    owned: false,
    locked: false,
    tier: h.tier || 1,
    build_crew: h.build_crew || 1,
    build_time: h.build_time || 20,
  }));
  const rows = allRows.filter((c) => {
    if (bizType === "front") return false;
    if (tierFilter > 0 && Number(c.tier || 1) !== tierFilter) return false;
    if (qLower && !String(c.name || c.hid).toLowerCase().includes(qLower)) return false;
    return true;
  });
  const allFronts = config.fronts || [];
  const frontRows = allFronts.filter((f) => {
    if (bizType === "hustle") return false;
    if (tierFilter > 0 && Number(f.tier || 1) !== tierFilter) return false;
    const fd = d.fronts?.[f.id] || {};
    const lvl = p.fronts?.[f.id] ? 1 : 0;
    if (f.gate && fd.locked && lvl === 0) return false;
    if (qLower && !String(f.name || f.id).toLowerCase().includes(qLower) && !"front launder clean cash".includes(qLower)) return false;
    return true;
  });
  return (
    <BottomSheet
      title={isUpdating ? `Update Plot ${land + 1}` : `Build on Plot ${land + 1}`}
      kicker={isUpdating ? `Current: ${currentFront?.name || currentHustle?.name || "Business"} · Side Hustles & Laundering Fronts` : `${allRows.length} Side Hustles & ${allFronts.length} Laundering Fronts`}
      onClose={onClose}
      testid="land-hustle-sheet"
    >
      <div className="mb-2.5 rounded-lg border border-zinc-800/90 bg-surface/90 p-2.5">
        <div className="flex items-center justify-between pb-1.5 border-b border-zinc-800/80 text-xs">
          <span className="flex items-center gap-1.5 text-zinc-200 font-bold"><Users className="h-3.5 w-3.5 text-gold" /><span>Builders Ready</span><b className="text-zinc-100 font-mono">{idleCrewCount}</b></span>
          <span className="text-[11px] text-zinc-400">Clean <b className="text-kgreen font-mono">{cedi(p.clean)}</b> · Dirty <b className="text-gold font-mono">{cedi(p.dirty)}</b></span>
        </div>
        {availableCrew.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {availableCrew.map((c) => (
              <div key={c.id} className="flex items-center gap-1.5 rounded-md border border-emerald-900/60 bg-emerald-950/20 px-2 py-0.5 text-[11px]" title={`${c.name} (${c.arch || "Crew"})`} >
                <div className="h-4 w-4 shrink-0 overflow-hidden rounded-full ring-1 ring-emerald-500/60 bg-ink"><Portrait crew={c} player={p} config={config} size={16} className="rounded-full border-0" /></div>
                <span className="font-bold text-zinc-200">{c.name}</span>
                <CrewTypeIcon role={c.arch} size="xs" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-2 rounded-md bg-amber-950/20 border border-amber-900/40 p-2 text-[11px] text-amber-300 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 shrink-0 text-amber-400" /><span>No free crew. Unassign a manager or hire in Crew tab.</span></span>
          </div>
        )}
        {currentPlot?.hustleID && currentPlotManagers.length > 0 && (
          <button
            type="button"
            onClick={() => {
              act(
                "assign_hustle",
                { hid: currentPlot.hustleID, cid: null, plot: land },
                {onResult: () => toast.info(`Released ${currentPlotManagers.length} Plot ${land + 1} manager${currentPlotManagers.length > 1 ? "s" : ""} for construction.`),}
              );
            }}
            className="btn-press mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-gold/50 bg-gold/10 py-1.5 text-[11px] font-bold text-gold hover:bg-gold hover:text-ink transition-all"
          >
            <Users className="h-3.5 w-3.5" />
            Free {currentPlotManagers.length} Plot {land + 1} Manager{currentPlotManagers.length > 1 ? "s" : ""} to Build
          </button>
        )}
        {currentPlot?.frontID && p.front_assign?.[currentPlot.frontID] && (
          <button
            type="button"
            onClick={() => {act("assign_front", { fid: currentPlot.frontID, cid: null }, {onResult: () => toast.info(`Released Plot ${land + 1} front manager for construction.`),});}}
            className="btn-press mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-gold/50 bg-gold/10 py-1.5 text-[11px] font-bold text-gold hover:bg-gold hover:text-ink transition-all"
          >
            <Users className="h-3.5 w-3.5" />
            Free Plot {land + 1} Front Manager to Build
          </button>
        )}
      </div>
      {isUpdating && (
        <button
          type="button"
          disabled={currentFrontBatchActive}
          onClick={() => {act("remove_hustle_plot", { plot: land }, { onResult: onClose });}}
          className="btn-press mb-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-red-900/60 bg-red-950/30 py-2 text-xs font-bold text-red-400 hover:bg-red-900/40 hover:border-red-500 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
          data-testid={`sheet-remove-hustle-${land}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
          {currentFrontBatchActive ? `Laundering Batch Active on ${currentFront?.name || "Front"}` : `Clear ${currentFront?.name || currentHustle?.name || "Business"}`}
        </button>
      )}
      <div className="mb-2 space-y-1.5">
        <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-ink/80 p-1 text-[10.5px] font-black uppercase">
          {[{ id: "all", label: "All" }, { id: "hustle", label: "Side Hustle" }, { id: "front", label: "Front Business" },].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBizType(tab.id)}
              data-testid={`picker-tab-${tab.id}`}
              className={`flex-1 rounded py-1 text-center transition-colors ${bizType === tab.id ? tab.id === "front" ? "bg-teal-500 text-zinc-950" : "bg-gold text-ink" : "text-zinc-400 hover:text-zinc-100"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Search ${allRows.length} hustles & ${allFronts.length} laundering fronts...`}
            className="w-full rounded-md border border-zinc-800 bg-ink/80 pl-8 pr-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-gold"
            data-testid="hustle-picker-search"
          />
        </div>
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTierFilter(t)}
                className={`btn-press shrink-0 rounded px-2 py-1 text-[10px] font-black uppercase border transition-colors ${
                  tierFilter === t ? "bg-gold text-ink border-gold" : "bg-ink/70 text-zinc-400 border-zinc-800 hover:text-zinc-200"
                }`}
              >
                {t === 0 ? `All Tiers` : `T${t}`}
              </button>
            ))}
          </div>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-1.5 max-h-[50vh] overflow-y-auto pr-0.5" data-testid="land-hustle-list">
        {frontRows.length > 0 && (
          <>
            {bizType === "all" && (
              <div className="flex items-center justify-between px-1 pt-0.5 text-[10px] font-black uppercase tracking-wider text-teal-400">
                <span>Laundering Fronts ({frontRows.length})</span>
                <span className="text-zinc-400 font-mono">Dirty → Clean GH₵</span>
              </div>
            )}
            {frontRows.map((f) => {
              const fd = d.fronts?.[f.id] || {};
              const frontCost = f.id === "chopbar" ? 0 : (fd.cost !== undefined ? fd.cost : f.cost);
              const isDirtyCost = f.id !== "chopbar" && (f.currency === "dirty" || fd.currency === "dirty");
              const canAfford = frontCost <= 0 || (isDirtyCost ? dirty >= big(frontCost) : clean >= big(frontCost));
              const reqCrew = fd.build_crew || f.build_crew || 1;
              const buildTime = fd.build_time || f.build_time || 300;
              const hasCrew = idleCrewCount >= reqCrew;
              const isHere = placedPlotByFid[f.id] === land;
              const placedOtherIdx = placedPlotByFid[f.id] !== undefined && placedPlotByFid[f.id] !== land ? placedPlotByFid[f.id] : -1;
              const isOwnedElsewhere = placedOtherIdx !== -1;
              const buildingPlot = buildingPlotByFid[f.id];
              const isBuildingElsewhere = buildingPlot !== undefined;
              const isGatedLocked = Boolean(f.gate && fd.locked);
              const disabled = isHere || isOwnedElsewhere || currentFrontBatchActive || isBuildingElsewhere || isGatedLocked || !canAfford || !hasCrew;
              const assignedCrew = availableCrew.slice(0, reqCrew);
              const stateText = isHere
                ? "Active Here"
                : currentFrontBatchActive
                ? "Batch Busy"
                : isOwnedElsewhere
                ? `On Plot ${placedOtherIdx + 1}`
                : isBuildingElsewhere ? `Building P${buildingPlot + 1}` : isGatedLocked ? "Locked" : !canAfford ? "Low Cash" : !hasCrew ? `Need ${reqCrew} Crew` : isUpdating ? "Switch" : "Build Front";
              return (
                <button
                  key={`front_${f.id}`}
                  type="button"
                  disabled={disabled}
                  onClick={() => {act("buy_front", {fid: f.id, plot: land, crew_ids: assignedCrew.map((cr) => cr.id),}, { onResult: onClose });}}
                  data-testid={`land-pick-front-${f.id}`}
                  title={
                    isOwnedElsewhere
                      ? `Already running on Plot ${placedOtherIdx + 1}`
                      : isBuildingElsewhere ? `Already under construction on Plot ${buildingPlot + 1}` : !hasCrew ? `Requires ${reqCrew} free crew (${idleCrewCount} ready)` : undefined
                  }
                  className="btn-press flex min-h-[56px] w-full min-w-0 items-center gap-2.5 rounded-lg border border-teal-800/70 bg-teal-950/20 px-3 py-2 text-left enabled:hover:border-teal-400 disabled:cursor-not-allowed disabled:opacity-60 transition-all"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-teal-700/80 bg-surface text-teal-300"><Building2 className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 truncate text-xs font-bold text-zinc-100">
                      <span className="truncate">{f.name}</span>
                      <span className="rounded bg-teal-500/20 border border-teal-500/40 px-1 py-px text-[9px] font-mono text-teal-300 uppercase">FRONT</span>
                      {(isHere || isOwnedElsewhere) && (<span className="rounded bg-gold/15 border border-gold/40 px-1 py-px text-[9px] font-mono text-gold uppercase">OWNED</span>)}
                    </span>
                    <div className="flex items-center gap-2 text-[10.5px] mt-0.5 font-mono flex-wrap">
                      <span className="text-sky-400 font-bold flex items-center gap-0.5"> <Droplets className="h-3 w-3" /> Cap {fmt(fd.cap || f.cap)} </span>
                      <span className="text-rose-400 flex items-center gap-0.5"> <Scale className="h-3 w-3" /> {Math.round((fd.fee ?? d.fee ?? 0.15) * 100)}% </span>
                      <span className={`inline-flex items-center gap-1 rounded px-1.5 py-px font-mono text-[10px] font-bold border ${idleCrewCount >= reqCrew ? "border-emerald-700/60 bg-emerald-950/30 text-emerald-300" : "border-amber-700/60 bg-amber-950/30 text-amber-300"}`}>
                        <Users className="h-2.5 w-2.5" />
                        Req: {reqCrew} Crew
                      </span>
                      <span className="text-zinc-400">T{f.tier || 1} · {dur(buildTime)}</span>
                    </div>
                  </span>
                  <span className="shrink-0 text-right font-mono text-[11px] leading-tight">
                    <span className={`flex items-center justify-end gap-1 font-bold ${(isHere || isOwnedElsewhere) ? "text-gold" : frontCost === 0 ? "text-kgreen" : canAfford ? (isDirtyCost ? "text-amber-300" : "text-kgreen") : "text-zinc-400"}`}>
                      <Coins className="h-3 w-3" />
                      {(isHere || isOwnedElsewhere) ? "Owned" : frontCost === 0 ? "GH₵0 (FREE)" : `${cedi(frontCost)}${isDirtyCost ? " D" : ""}`}
                    </span>
                    <span
                      className={`block text-[10.5px] font-bold uppercase mt-0.5 ${
                        isHere || isOwnedElsewhere || isBuildingElsewhere ? "text-sky-400" : !canAfford || !hasCrew || isGatedLocked || currentFrontBatchActive ? "text-blood" : "text-teal-300"
                      }`}
                    >
                      {stateText}
                    </span>
                  </span>
                </button>
              );
            })}
          </>
        )}
        {rows.length > 0 && bizType === "all" && (
          <div className="flex items-center justify-between px-1 pt-2 text-[10px] font-black uppercase tracking-wider text-gold">
            <span>Side Hustles ({rows.length})</span>
            <span className="text-zinc-400 font-mono">Dirty Cash</span>
          </div>
        )}
        {rows.map((c) => {
          const hustlePrice = c.hid === "okada" ? 0 : Number(c.cost || 0);
          const afford = hustlePrice <= 0 || clean >= big(hustlePrice);
          const reqCrew = c.build_crew || 1;
          const hasCrew = idleCrewCount >= reqCrew;
          const ownedPlot = ownedPlotByHid[c.hid];
          const buildingPlot = buildingPlotByHid[c.hid];
          const isCurrentHere = ownedPlot === land;
          const isOwnedElsewhere = ownedPlot !== undefined && ownedPlot !== land;
          const isBuildingElsewhere = buildingPlot !== undefined;
          const disabled = c.locked || currentFrontBatchActive || isCurrentHere || isOwnedElsewhere || isBuildingElsewhere || !afford || !hasCrew;
          const assignedCrew = availableCrew.slice(0, reqCrew);
          const state = c.locked
            ? "Locked"
            : currentFrontBatchActive
            ? "Batch Busy"
            : isCurrentHere
            ? "Active Here"
            : isOwnedElsewhere ? `On Plot ${ownedPlot + 1}` : isBuildingElsewhere ? `Building P${buildingPlot + 1}` : !afford ? "Low Cash" : !hasCrew ? `Need ${reqCrew} Crew` : isUpdating ? "Switch" : "Build";
          return (
            <button
              key={c.hid}
              type="button"
              disabled={disabled}
              onClick={() => {act("buy_hustle", {hid: c.hid, plot: land, crew_ids: assignedCrew.map((cr) => cr.id),}, { onResult: onClose });}}
              data-testid={`land-pick-${c.hid}`}
              title={
                c.locked
                  ? `Locked: ${c.lock_label}`
                  : isOwnedElsewhere
                  ? `Already running on Plot ${ownedPlot + 1}`
                  : isBuildingElsewhere
                  ? `Already under construction on Plot ${buildingPlot + 1}`
                  : !hasCrew ? `Requires ${reqCrew} free crew (${idleCrewCount} ready)` : `${c.name}: ${hustlePrice === 0 ? "GH₵0 (FREE)" : cedi(hustlePrice)}, ${reqCrew} Crew, +${fmt(c.income)}`
              }
              className="btn-press flex min-h-[54px] w-full min-w-0 items-center gap-2.5 rounded-lg border border-zinc-800/90 bg-ink/60 px-3 py-2 text-left enabled:hover:border-gold disabled:cursor-not-allowed disabled:opacity-60 transition-all"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-700 bg-surface ${disabled ? "opacity-50" : ""}`} style={{ color: HUSTLE_COLORS[c.hid] || TIER_ACCENT_COLORS[c.tier || 1] || "#eab308" }}>
                {c.locked ? <Lock className="h-4 w-4 text-zinc-400" /> : <HustleIcon hid={c.hid} className="h-4 w-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-xs font-bold ${disabled ? "text-zinc-400" : "text-zinc-100"}`}>{c.name}</span>
                <div className="flex items-center gap-2 text-[11px] mt-0.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 font-mono text-gold font-bold"><Coins className="h-3 w-3" />+{fmt(c.income)}</span>
                  <span className={`inline-flex items-center gap-1 rounded px-1.5 py-px font-mono text-[10px] font-bold border ${idleCrewCount >= reqCrew ? "border-emerald-700/60 bg-emerald-950/30 text-emerald-300" : "border-amber-700/60 bg-amber-950/30 text-amber-300"}`}>
                    <Users className="h-2.5 w-2.5" />
                    Req: {reqCrew} Crew
                  </span>
                  <span className="text-zinc-400 font-mono">T{c.tier || 1} · {dur(c.build_time || 20)}</span>
                </div>
              </span>
              <span className="shrink-0 text-right font-mono text-[11px] leading-tight">
                <span className={`flex items-center justify-end gap-1 font-bold ${afford ? "text-kgreen" : "text-zinc-400"}`} data-testid={`land-price-${c.hid}`}>
                  <Coins className="h-3 w-3" />
                  {hustlePrice === 0 ? "GH₵0 (FREE)" : cedi(hustlePrice)}
                </span>
                <span
                  className={`block text-[10.5px] font-bold uppercase mt-0.5 ${
                    isCurrentHere || isOwnedElsewhere || isBuildingElsewhere ? "text-sky-400" : !afford || !hasCrew || c.locked || currentFrontBatchActive ? "text-blood" : "text-kgreen"
                  }`}
                  data-testid={`land-state-${c.hid}`}
                >
                  {state}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
export function ClaimFirstBusiness({ compact = false }) {
  const claimed = useGame((s) => Boolean(s.derived?.first_business_claimed));
  const act = useGame((s) => s.act);
  if (claimed) return null;
  return (
    <button
      type="button"
      onClick={() => act("claim_first_business")}
      data-testid={compact ? "claim-first-business-onboarding" : "claim-first-business-btn"}
      className={`btn-press relative flex min-h-[56px] w-full min-w-0 items-center gap-3 rounded-lg border-2 px-3.5 py-2.5 text-left text-kgreen ${
        compact ? "border-kgreen/80 bg-emerald-950/45 shadow-lg" : "border-kgreen bg-kgreen/10"
      }`}
    >
      <Gift className="h-6 w-6 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-base uppercase leading-tight">Claim Free Starter Plot</span>
        <span className="block text-[11px] text-zinc-200">Plot 1 + Okada Parcel Runs</span>
      </span>
      {!compact && <Badge n={1} testid="badge-land-claim" />}
    </button>
  );
}
function ConstructionTile({ pl }) {
  const { player: p, config, act } = useGame(useShallow((s) => ({ player: s.player, config: s.config, act: s.act })));
  const now = useNow(1000);
  const building = pl.building;
  const isFront = Boolean(building.fid || building.kind === "front");
  const item = isFront ? (config.fronts || []).find((x) => x.id === building.fid) || { name: building.fid, tier: 1 } : (config.hustles || []).find((x) => x.id === building.hid) || { name: building.hid, tier: 1 };
  const timeLeft = Math.max(0, building.end - now);
  const isDone = timeLeft <= 0;
  const duration = Math.max(1, building.end - building.start);
  const progressPct = Math.min(100, Math.round(((now - building.start) / duration) * 100));
  const builders = (p.crew || []).filter((c) => (building.crew_ids || []).includes(c.id));
  const rushFee = getRushHustleFee();
  return (
    <div className={`rounded-lg border p-3 space-y-2 ${isFront ? "border-teal-500/60 bg-teal-950/20" : "border-amber-500/60 bg-amber-950/20"}`} data-testid={`land-building-${pl.plotID}`} >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Hammer className={`h-4 w-4 ${isFront ? "text-teal-300" : "text-gold"}`} />
          <div>
            <div className={`text-[10.5px] font-bold uppercase tracking-wider ${isFront ? "text-teal-300" : "text-gold"}`}> {isFront ? `Building Front · Plot ${pl.plotID + 1}` : `Building · Plot ${pl.plotID + 1}`} </div>
            <div className="font-display text-sm text-zinc-100">{item.name} (T{item.tier || 1})</div>
          </div>
        </div>
        <div className="text-right">
          <span className={`text-xs font-mono font-bold ${isDone ? "text-kgreen" : isFront ? "text-teal-300" : "text-gold"}`}>{isDone ? "READY" : dur(timeLeft)}</span>
          <div className="text-[10.5px] text-zinc-300 font-mono">{progressPct}%</div>
        </div>
      </div>
      <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden"><div className={`h-full transition-all duration-300 ${isFront ? "bg-teal-400" : "bg-gold"}`} style={{ width: `${progressPct}%` }} /></div>
      <div className="flex items-center justify-between text-[11px] text-zinc-300">
        <span className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5 text-zinc-400" />
          <b className="text-zinc-100">{builders.map((c) => c.name).join(", ") || `${building.crew_ids?.length || 1} Crew`}</b>
        </span>
        {isDone ? (
          <button
            type="button"
            onClick={() => act("complete_hustle_build", { plot: pl.plotID })}
            className="px-3 py-1 rounded-md bg-kgreen text-zinc-950 font-bold hover:brightness-110 font-mono text-[11px] uppercase tracking-wide"
            data-testid={`complete-build-${pl.plotID}`}
          >
            Open
          </button>
        ) : (
          <button
            type="button"
            onClick={() => act("rush_hustle_build", { plot: pl.plotID })}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-kgreen/60 text-kgreen hover:bg-kgreen/10 font-mono text-[11px]"
            data-testid={`rush-build-${pl.plotID}`}
          >
            <Coins className="h-3.5 w-3.5" />
            Rush {cedi(rushFee)}
          </button>
        )}
      </div>
    </div>
  );
}
function LandTile({ pl, isNext, onStart }) {
  const { player: p, derived: d, act, storyProgress } = useGame(useShallow((s) => ({player: s.player, derived: s.derived, act: s.act, storyProgress: s.storyProgress,})));
  const clean = big(p.clean);
  const claimed = !!d?.first_business_claimed;
  const n = pl.plotID + 1;
  const plotBadge = `P${String(n).padStart(2, "0")}`;
  if (pl.isUnlocked) {
    const canStart = (d?.badges?.land?.start || 0) > 0;
    return (
      <div
        className="flex min-h-[58px] min-w-0 items-center justify-between gap-3 rounded-[6px] border-2 border-dashed border-[#16181D] bg-[#FFF4E0] dark:bg-gold/5 px-3 py-2.5 shadow-[2px_2px_0_#16181D]"
        data-testid={`land-slot-${pl.plotID}`}
        data-state="empty"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] text-[#16181D] shadow-[1px_1px_0_#16181D]">
            <MapPin className="h-3.5 w-3.5 stroke-[2.5]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="shrink-0 rounded-[3px] border border-[#16181D] bg-[#16181D] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[#F4EFE1]">{plotBadge}</span>
              <span className="truncate text-xs font-black text-zinc-100"> {pl.streetName || `Plot ${n}`} </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="rounded-[3px] border border-[#9A4B06]/40 bg-[#EA8C22]/20 px-1.5 py-px font-mono text-[9px] font-black uppercase text-[#9A4B06] dark:text-gold shrink-0">Vacant</span>
              <span className="truncate text-[11px] font-semibold text-zinc-400">Ready to build hustle or front</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onStart(pl.plotID)}
          aria-label={`Build business on plot ${n}`}
          title={`Build business on plot ${n}`}
          data-testid={`land-start-${pl.plotID}`}
          className="btn-press relative flex h-9 shrink-0 items-center gap-1.5 rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] px-3 font-display text-xs font-black uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#16181D] hover:brightness-105"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.75]" />
          <span>Build</span>
          {canStart ? (<span className="absolute -right-1.5 -top-1.5"> <Badge dot /> </span>) : null}
        </button>
      </div>
    );
  }
  const fee = Number(pl.plotUnlockFee || 0);
  const afford = clean >= big(fee);
  const storyGate = getTurfPlotStoryGate(pl.plotID, storyProgress);
  const buyable = claimed && storyGate.allowed;
  return (
    <div
      className={`flex min-h-[58px] min-w-0 items-center justify-between gap-2.5 rounded-[6px] border-2 px-3 py-2.5 ${
        buyable ? "border-[#16181D] bg-surface shadow-[3px_3px_0_#16181D]" : "border-[#16181D]/55 bg-[#E8E1CF] dark:bg-zinc-900/60"
      }`}
      data-testid={`land-slot-${pl.plotID}`}
      data-state="locked"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#16181D] bg-[#E8E1CF] dark:bg-zinc-800 text-[#5C5A55] dark:text-zinc-400">
          <Lock className="h-4 w-4 shrink-0" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="shrink-0 rounded-[3px] border border-[#16181D] bg-[#16181D] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[#F4EFE1]">{plotBadge}</span>
            <span className="truncate text-xs font-black text-zinc-100"> {pl.streetName || `Plot ${n}`} </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5">
            <span className="shrink-0 rounded-[3px] border border-[#16181D]/30 bg-[#E8E1CF] dark:bg-zinc-800 px-1.5 py-px font-mono text-[9px] font-bold uppercase text-zinc-400">Locked</span>
            <span className={`truncate font-mono text-[11px] font-black ${!storyGate.allowed ? "text-amber-400" : "text-[#0F6B3D] dark:text-kgreen"}`} data-testid={`land-fee-${pl.plotID}`} >
              {!storyGate.allowed ? `Finish Turf #${storyGate.requiredTurfNum} · ${cedi(fee)}` : `${cedi(fee)} clean`}
            </span>
          </div>
        </div>
      </div>
      {buyable ? (
        <button
          type="button"
          disabled={!afford}
          onClick={() => act("land_buy", { plot: pl.plotID })}
          aria-label={afford ? `Buy land ${n} for ${cedi(fee)} clean` : `Needs ${cedi(fee)} clean cash`}
          title={afford ? `Buy land ${n} for ${cedi(fee)} clean` : `Needs ${cedi(fee)} clean cash`}
          data-testid={`land-buy-${pl.plotID}`}
          className={`btn-press relative flex h-9 shrink-0 items-center gap-1.5 rounded-[4px] border-2 px-3 font-display text-xs font-black uppercase tracking-wider transition-all ${
            afford
              ? "border-[#16181D] bg-[#147A46] text-[#FFFDF8] shadow-[2px_2px_0_#16181D] hover:brightness-110"
              : "cursor-not-allowed border-[#16181D]/45 bg-[#E8E1CF] dark:bg-zinc-800/70 text-[#5C5A55] dark:text-zinc-500 opacity-75"
          }`}
        >
          <Coins className="h-3.5 w-3.5 shrink-0" />
          <span>Unlock</span>
          {afford && (d?.badges?.land?.buy || 0) ? (<span className="absolute -right-1.5 -top-1.5"> <Badge dot /> </span>) : null}
        </button>
      ) : !claimed ? (
        <span className="shrink-0 text-[11px] font-bold text-zinc-400">Claim #1 first</span>
      ) : (
        <span
          title={storyGate.reason}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[4px] border border-amber-500/45 bg-amber-950/60 px-2 font-display text-[10px] font-black uppercase tracking-wide text-amber-300"
        >
          <Lock className="h-3 w-3 shrink-0" />
          <span>{storyGate.shortLabel}</span>
        </span>
      )}
    </div>
  );
}
export function EditPlotModal({ plotIdx, current, originalName, onClose, onSave }) {
  const [name, setName] = useState(current.customName || "");
  return (
    <BottomSheet title="Rename Plot" onClose={onClose}>
        <div className="p-4 space-y-4">
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder={originalName} className="w-full rounded-[4px] bg-surface border-2 border-[#16181D] p-2.5 text-sm font-bold text-zinc-100" />
            <Btn variant="gold" onClick={() => onSave(plotIdx, { customName: name })} className="w-full">Save</Btn>
        </div>
    </BottomSheet>
  );
}
export default function LandSlots({ renderHustle, renderFront, only = null }) {
  const { player: p, derived: d, config, act } = useGame(useShallow((s) => ({ player: s.player, derived: s.derived, config: s.config, act: s.act })));
  const { confirmAction } = useConfirm();
  const [picker, setPicker] = useState(null);
  const [editPlot, setEditPlot] = useState(null);
  const land = d?.land || [];
  const next = land.find((x) => !x.isUnlocked);
  const owned = land.filter((x) => x.isUnlocked).length;
  const handleSaveCustomization = (plotIdx, { customName }) => {act("customize_plot", { plotIdx, customName }); setEditPlot(null);};
  return (
    <div className="grid grid-cols-1 min-w-0 gap-2.5" data-testid="land-slots">
      {only == null && (
        <div className="flex items-center justify-between rounded-[6px] border-2 border-[#16181D] bg-surface px-3 py-1.5 text-[11px] shadow-[2px_2px_0_#16181D]" data-testid="land-summary" >
          <span className="font-display text-xs font-black uppercase tracking-wider text-zinc-100"> Plots <span className="font-mono text-gold">{owned}/{land.length || 33}</span> </span>
          {next && d?.first_business_claimed && (
            <span className="font-mono text-[11px] font-bold text-zinc-300">Next <b className="text-[#0F6B3D] dark:text-kgreen font-black">{cedi(next.plotUnlockFee)}</b> clean</span>
          )}
        </div>
      )}
      {!d?.first_business_claimed && <ClaimFirstBusiness />}
      {land.filter((pl) => only == null || pl.plotID === only).filter((pl) => {
        if (only != null) return true;
        if (pl.isUnlocked) return true;
        const prevUnlocked = pl.plotID === 0 || land[pl.plotID - 1]?.isUnlocked;
        return prevUnlocked;
      }).map((pl) => {
        if (pl.building) {return <ConstructionTile key={pl.plotID} pl={pl} />;}
        const plotBadge = `P${String(pl.plotID + 1).padStart(2, "0")}`;
        if (pl.frontID) {
          const frontObj = pl.frontObj || (config.fronts || []).find((f) => f.id === pl.frontID);
          const batchActive = Boolean((p.batches || []).some((b) => b.front === pl.frontID));
          const headerBar = (
            <div className="flex items-center justify-between text-[11px] gap-2">
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <span className="rounded-[3px] border border-[#16181D] bg-[#16181D] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[#F4EFE1] shrink-0">{plotBadge}</span>
                <span className="truncate font-bold text-zinc-100"> {pl.streetName || `Plot ${pl.plotID + 1}`} </span>
                <span className="rounded-[3px] bg-teal-500/20 border border-teal-500/40 px-1.5 py-0.5 text-[9px] font-mono font-black text-teal-700 dark:text-teal-300 uppercase shrink-0">FRONT</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => confirmAction("Change Business?", "Are you sure you want to switch this plot's business?", () => setPicker(pl.plotID))}
                  disabled={batchActive}
                  title={batchActive ? "Batch active" : "Switch business"}
                  aria-label="Switch business"
                  className="btn-press flex h-7 w-7 items-center justify-center text-[#075985] dark:text-sky-400 border-2 border-[#16181D] bg-[#E6F2FA] dark:bg-sky-950/35 rounded-[4px] shadow-[1px_1px_0_#16181D] disabled:opacity-40 disabled:cursor-not-allowed"
                  data-testid={`edit-hustle-slot-${pl.plotID}`}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditPlot(pl.plotID)}
                  className="btn-press flex h-7 w-7 items-center justify-center text-[#9A4B06] dark:text-gold border-2 border-[#16181D] bg-[#FFF4E0] dark:bg-amber-950/35 rounded-[4px] shadow-[1px_1px_0_#16181D]"
                  title="Rename plot"
                  aria-label="Rename plot"
                  data-testid={`customize-plot-${pl.plotID}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => confirmAction("Clear Front?", `Remove ${frontObj?.name || "front"} from Plot ${pl.plotID + 1}? You will keep its license to redeploy anytime.`, () => act("remove_hustle_plot", { plot: pl.plotID }))}
                  disabled={batchActive}
                  title={batchActive ? "Batch active" : "Clear front"}
                  aria-label="Clear front"
                  className="btn-press flex h-7 w-7 items-center justify-center text-[#B91C1C] dark:text-red-400 border-2 border-[#16181D] bg-[#FDECEA] dark:bg-red-950/35 rounded-[4px] shadow-[1px_1px_0_#16181D] disabled:opacity-40 disabled:cursor-not-allowed"
                  data-testid={`remove-hustle-btn-${pl.plotID}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
          return (
            <div key={pl.plotID} data-testid={`land-slot-${pl.plotID}`} data-state="front" className="min-w-0">
              {renderFront && frontObj ? renderFront(frontObj, {customName: pl.customName, plotID: pl.plotID, streetName: pl.streetName, headerBar,}) : null}
            </div>
          );
        }
        if (pl.hustleID) {
          const hustleObj = (config.hustles || []).find((h) => h.id === pl.hustleID);
          const headerBar = (
            <div className="flex items-center justify-between text-[11px] gap-2">
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <span className="rounded-[3px] border border-[#16181D] bg-[#16181D] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[#F4EFE1] shrink-0">{plotBadge}</span>
                <span className="truncate font-black text-zinc-100"> {pl.streetName || `Plot ${pl.plotID + 1}`} </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => confirmAction("Change Business?", "Are you sure you want to change this plot's business?", () => setPicker(pl.plotID))}
                  disabled={!!pl.building}
                  title="Swap business"
                  aria-label="Swap business"
                  className="btn-press flex h-7 w-7 items-center justify-center text-[#075985] dark:text-sky-400 border-2 border-[#16181D] bg-[#E6F2FA] dark:bg-sky-950/35 rounded-[4px] shadow-[1px_1px_0_#16181D] disabled:opacity-40 disabled:cursor-not-allowed"
                  data-testid={`edit-hustle-slot-${pl.plotID}`}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditPlot(pl.plotID)}
                  className="btn-press flex h-7 w-7 items-center justify-center text-[#9A4B06] dark:text-gold border-2 border-[#16181D] bg-[#FFF4E0] dark:bg-amber-950/35 rounded-[4px] shadow-[1px_1px_0_#16181D]"
                  title="Rename plot"
                  aria-label="Rename plot"
                  data-testid={`customize-plot-${pl.plotID}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => confirmAction("Remove Business?", `Are you sure you want to remove ${hustleObj?.name || "business"} and clear the plot?`, () => act("remove_hustle_plot", { plot: pl.plotID }))}
                  disabled={!!pl.building}
                  title="Remove business"
                  aria-label="Remove business"
                  className="btn-press flex h-7 w-7 items-center justify-center text-[#B91C1C] dark:text-red-400 border-2 border-[#16181D] bg-[#FDECEA] dark:bg-red-950/35 rounded-[4px] shadow-[1px_1px_0_#16181D] disabled:opacity-40 disabled:cursor-not-allowed"
                  data-testid={`remove-hustle-btn-${pl.plotID}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
          return (
            <div key={pl.plotID} data-testid={`land-slot-${pl.plotID}`} data-state="hustle" className="min-w-0">
              {renderHustle(pl.hustleID, pl.plotID + 1, pl.plotID, pl.streetName, {customName: pl.customName, headerBar,})}
            </div>
          );
        }
        return <LandTile key={pl.plotID} pl={pl} isNext={next?.plotID === pl.plotID} onStart={setPicker} />;
      })}
      {picker !== null && <HustlePicker land={picker} onClose={() => setPicker(null)} />}
      {editPlot !== null && (() => {
        const targetPlot = land.find((x) => x.plotID === editPlot) || land[editPlot];
        if (!targetPlot) return null;
        return (
          <EditPlotModal
            plotIdx={editPlot}
            current={targetPlot}
            originalName={targetPlot.frontObj?.name || (config.fronts || []).find((f) => f.id === targetPlot.frontID)?.name || (config.hustles || []).find((h) => h.id === targetPlot.hustleID)?.name}
            onClose={() => setEditPlot(null)}
            onSave={handleSaveCustomization}
          />
        );
      })()}
    </div>
  );
}
