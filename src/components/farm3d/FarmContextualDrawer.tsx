import { useMemo, useState } from "react";
import {Coins, Droplets, Flame, FlaskConical, Leaf, Lock, Package, ShieldAlert, Sparkles, Sprout, TrendingDown, TrendingUp, Truck, Warehouse, X, Zap,} from "lucide-react";
import { useGame } from "../../store/game";
import { big, cedi, dur } from "../../lib/fmt";
import { toast } from "../../lib/toastGate";
import { playClick } from "../../lib/sound";
import { triggerHaptic } from "../../lib/haptics";
import { computeSmuggleRoute } from "../game/SmugglingMiniGameModal";
import { playFarmChime } from "./farmTextures";
import { TERRACES, FARM_PLOT_SLOTS } from "./farmLayout";
import type { FarmSelection } from "./HerbalFarmScene3D";
export interface SmuggleCargoTarget {
  id: string;
  title: string;
  unitLabel: string;
  unitPrice: number;
  maxQty: number;
  allowPartial: boolean;
  category: string;
}
interface FarmContextualDrawerProps {
  selection: FarmSelection;
  scopedSiteKey: string | null;
  now: number;
  onClose: () => void;
  onFocusPlot: (idx: number) => void;
  onWaterPlot: (idx: number) => void;
  onHarvestFeedback: (label: string, sublabel?: string) => void;
  onOpenSmuggle: (cargo: SmuggleCargoTarget) => void;
}
export default function FarmContextualDrawer({selection, scopedSiteKey, now, onClose, onFocusPlot, onWaterPlot, onHarvestFeedback, onOpenSmuggle,}: FarmContextualDrawerProps) {
  const player = useGame((s) => s.player);
  const config = useGame((s) => s.config);
  const derived = useGame((s) => s.derived);
  const act = useGame((s) => s.act);
  const openMore = useGame((s) => s.openMore);
  const [barnTab, setBarnTab] = useState<"ops" | "stash" | "upgrades">("ops");
  const [cropCategory, setCropCategory] = useState<"contraband" | "herb">("contraband");
  const [bulkStrainId, setBulkStrainId] = useState<string>(() => config.strains?.[0]?.id || "wee");
  const farmState = scopedSiteKey ? player?.facility_sites?.farm?.[scopedSiteKey] || { plots: [], stash: {}, up: {} } : player?.farm || { plots: [], stash: {}, up: {} };
  const plots = farmState.plots || [];
  const stash = farmState.stash || {};
  const ups = farmState.up || {};
  const maxPlots = config.farm?.max_plots || 24;
  const plotCost = Math.floor((config.farm?.plot_cost || 4000) * Math.pow(config.farm?.plot_growth || 2.3, plots.length));
  const contrabandStrains = useMemo(() => config.strains.filter((s) => (s as any).category !== "herb"), [config.strains]);
  const herbStrains = useMemo(() => config.strains.filter((s) => (s as any).category === "herb"), [config.strains]);
  const visibleStrains = cropCategory === "herb" ? herbStrains : contrabandStrains;
  const emptyIndices = useMemo(() => plots.map((pl, idx) => (!pl?.strain ? idx : -1)).filter((i) => i >= 0), [plots]);
  const readyIndices = useMemo(() => plots.map((pl, idx) => (pl?.strain && pl.end <= now ? idx : -1)).filter((i) => i >= 0), [plots, now]);
  const stashItems = useMemo(() => config.strains.filter((s) => (stash[s.id] || 0) > 0), [config.strains, stash]);
  const stashHerbs = useMemo(() => stashItems.filter((s) => (s as any).category === "herb"), [stashItems]);
  const stashContraband = useMemo(() => stashItems.filter((s) => (s as any).category !== "herb"), [stashItems]);
  const switchCropCategory = (next: "contraband" | "herb") => {
    setCropCategory(next);
    const list = next === "herb" ? herbStrains : contrabandStrains;
    if (list.length > 0 && !list.some((s) => s.id === bulkStrainId)) {setBulkStrainId(list[0].id);}
  };
  if (!selection) return null;
  const growTimeForStrain = (s: { id: string; grow: number }) => {
    const lightUp = ups.lights || 0;
    return scopedSiteKey ? Math.max(10, Math.floor(s.grow * Math.max(0.25, 1 - lightUp * 0.1 - Number(derived.farm?.speed_bonus || 0)))) : derived.farm?.grow?.[s.id] || s.grow;
  };
  const handleHarvestOne = (idx: number) => {
    const pl = plots[idx];
    const st = config.strains.find((x) => x.id === pl?.strain);
    const isHerb = (st as any)?.category === "herb";
    act(
      "farm_harvest",
      { plot: idx, siteKey: scopedSiteKey },
      {
        onResult: (r) => {
          const harvestMap = (r?.harvest || {}) as Record<string, number>;
          const units = Object.values(harvestMap).reduce((sum, n) => sum + Number(n || 0), 0);
          const unitPrice = st ? Number(derived.farm?.prices?.[st.id] || st.price || 0) : 0;
          const estVal = units * unitPrice;
          playClick("cash");
          playFarmChime("harvest");
          triggerHaptic("confirm");
          onHarvestFeedback(
            isHerb ? `+${units} Medicinal Herbs` : estVal > 0 ? `+${cedi(estVal)} Dirty Value` : `+${units} Bunches`,
            isHerb ? `${st?.name || "Herb"} · Ready for Tonics` : st ? `${units}× ${st.name} Stashed` : "Harvest Stashed"
          );
          toast.success(isHerb ? `Harvested ${units}× ${st?.name || "Herb"} for Recovery Tonics` : `Harvested ${units}× ${st?.name || "Crop"} into Barn Stash`);
        },
      }
    );
  };
  const handleHarvestAll = () => {
    if (readyIndices.length === 0) return;
    act(
      "farm_harvest",
      { plot: "all", siteKey: scopedSiteKey },
      {
        onResult: (r) => {
          const harvestMap = (r?.harvest || {}) as Record<string, number>;
          let totalUnits = 0;
          let herbUnits = 0;
          let totalEst = 0;
          Object.entries(harvestMap).forEach(([sid, qty]) => {
            const q = Number(qty || 0);
            totalUnits += q;
            const st = config.strains.find((x) => x.id === sid);
            if ((st as any)?.category === "herb") {herbUnits += q;} else {const price = Number(derived.farm?.prices?.[sid] || st?.price || 0); totalEst += q * price;}
          });
          playClick("cash");
          playFarmChime("harvest");
          triggerHaptic("confirm");
          onHarvestFeedback(totalEst > 0 ? `+${cedi(totalEst)} Dirty${herbUnits > 0 ? ` · +${herbUnits} Herbs` : ""}` : `+${herbUnits || totalUnits} Medicinal Herbs`, `Harvested ${readyIndices.length} Plots`);
          toast.success(herbUnits > 0 && totalEst === 0 ? `Harvested ${herbUnits} medicinal herbs for Recovery Tonics` : `Harvested ${totalUnits} bunches across ${readyIndices.length} plots`);
        },
      }
    );
  };
  const handlePlantOne = (idx: number, strainId: string) => {
    act(
      "farm_plant",
      { plot: idx, strain: strainId, siteKey: scopedSiteKey },
      {
        onResult: () => {
          playClick("confirm");
          playFarmChime("plant");
          triggerHaptic("tap");
        },
      }
    );
  };
  const handlePlantAllEmpty = () => {
    const strain = config.strains.find((s) => s.id === bulkStrainId);
    if (!strain || emptyIndices.length === 0) return;
    const isCleanSeed = (strain as any).seedCurrency === "clean" || (strain as any).category === "herb";
    let remainingFunds = big(isCleanSeed ? player.clean : player.dirty);
    const seedCost = big(strain.seed);
    let plantedCount = 0;
    for (const idx of emptyIndices) {
      if (remainingFunds < seedCost) break;
      act("farm_plant", { plot: idx, strain: strain.id, siteKey: scopedSiteKey });
      remainingFunds -= seedCost;
      plantedCount += 1;
    }
    if (plantedCount > 0) {
      playClick("confirm");
      playFarmChime("plant");
      triggerHaptic("confirm");
      toast.success(`Planted ${strain.name} on ${plantedCount} empty plot${plantedCount > 1 ? "s" : ""}`);
    } else {playClick("error"); toast.error(`Need at least ${cedi(strain.seed)} ${isCleanSeed ? "Clean" : "Dirty"} cash to plant ${strain.name}`);}
  };
  const handleUnlockNextPlot = () => {
    if (plots.length >= maxPlots) return;
    const nextIdx = plots.length;
    act(
      "farm_buy_plot",
      { siteKey: scopedSiteKey },
      {
        onResult: () => {
          playClick("confirm");
          playFarmChime("unlock");
          triggerHaptic("confirm");
          onFocusPlot(nextIdx);
          toast.success(`Terraced Plot #${nextIdx + 1} unlocked!`);
        },
      }
    );
  };
  const handleBribePatrol = () => {
    act(
      "bribe",
      {},
      {
        onResult: () => {
          playClick("cash");
          triggerHaptic("confirm");
          toast.success("Patrol bribed — heat pressure cooled down.");
        },
      }
    );
  };
  if (selection.kind === "barn") {
    const bribeCost = Number(derived.bribe_cost || 0);
    const canBribe = Boolean(derived.can_bribe_today) && big(player.clean) >= big(bribeCost) && Number(player.heat || 0) > 0;
    const reduceHeat = 1 - 0.2 * (ups.greenhouse || 0);
    const chosenStrain = config.strains.find((s) => s.id === bulkStrainId) || config.strains[0];
    const chosenIsClean = Boolean(chosenStrain && ((chosenStrain as any).seedCurrency === "clean" || (chosenStrain as any).category === "herb"));
    const chosenBalance = Number(chosenIsClean ? player.clean || 0 : player.dirty || 0);
    const maxAffordablePlant = chosenStrain ? Math.min(emptyIndices.length, Math.floor(chosenBalance / Math.max(1, chosenStrain.seed))) : 0;
    return (
      <div
        data-testid="farm-barn-drawer"
        className="pointer-events-auto absolute bottom-[64px] right-2.5 left-2.5 sm:left-auto sm:w-[348px] z-30 flex max-h-[60%] flex-col overflow-hidden rounded-xl border border-amber-400/35 bg-[#0E131D]/95 shadow-[0_14px_34px_rgba(0,0,0,0.68)]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#141B29] px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <Warehouse className="h-4 w-4 shrink-0 text-amber-400" />
            <div className="min-w-0">
              <div className="truncate font-display text-sm uppercase tracking-wide text-amber-300">Drying Barn Ops</div>
              <div className="font-mono text-[9px] uppercase tracking-widest text-zinc-400">Batch Harvest · Stash · Patrol Bribe</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-white/5 text-zinc-300 hover:border-amber-400 hover:text-amber-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-3 border-b border-white/10 bg-[#0B1018] text-[10px] font-bold uppercase tracking-wider">
          <button
            type="button"
            onClick={() => setBarnTab("ops")}
            className={`py-2 transition-colors ${barnTab === "ops" ? "border-b-2 border-amber-400 text-amber-300 bg-amber-400/10" : "text-zinc-400 hover:text-zinc-200"}`}
          >
            Ops
          </button>
          <button
            type="button"
            onClick={() => setBarnTab("stash")}
            className={`py-2 transition-colors ${barnTab === "stash" ? "border-b-2 border-emerald-400 text-emerald-300 bg-emerald-400/10" : "text-zinc-400 hover:text-zinc-200"}`}
          >
            Stash ({stashItems.length})
          </button>
          <button
            type="button"
            onClick={() => setBarnTab("upgrades")}
            className={`py-2 transition-colors ${barnTab === "upgrades" ? "border-b-2 border-sky-400 text-sky-300 bg-sky-400/10" : "text-zinc-400 hover:text-zinc-200"}`}
          >
            Upgrades
          </button>
        </div>
        <div className="overflow-y-auto p-3 space-y-2.5">
          {barnTab === "ops" && (
            <>
              <button
                type="button"
                disabled={readyIndices.length === 0}
                onClick={handleHarvestAll}
                data-testid="farm-harvest-all-btn"
                className="btn-press flex w-full items-center justify-between rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-2.5 text-left transition hover:bg-emerald-500/25 disabled:opacity-40"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-300" />
                  <div>
                    <div className="font-display text-xs uppercase text-emerald-200">Harvest All Ready</div>
                    <div className="font-mono text-[10px] text-emerald-300/80"> {readyIndices.length > 0 ? `${readyIndices.length} mature plot${readyIndices.length > 1 ? "s" : ""} ready` : "No plots ready yet"} </div>
                  </div>
                </div>
                <span className="rounded bg-emerald-400 px-2 py-0.5 font-mono text-[10px] font-black text-zinc-950">{readyIndices.length}</span>
              </button>
              <div className="rounded-lg border border-white/10 bg-[#141B29]/90 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">Plant All Empty ({emptyIndices.length})</span>
                  <span className={`font-mono text-[10px] ${chosenIsClean ? "text-emerald-300" : "text-amber-300"}`}>{chosenStrain ? `${cedi(chosenStrain.seed)} ${chosenIsClean ? "Clean" : "Dirty"}/bed` : ""}</span>
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-md border border-white/10 bg-black/35 p-0.5">
                  <button
                    type="button"
                    onClick={() => switchCropCategory("contraband")}
                    className={`rounded py-1 font-mono text-[9.5px] font-bold uppercase transition ${
                      cropCategory === "contraband" ? "bg-amber-400/20 text-amber-200 border border-amber-400/50" : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Contraband ({contrabandStrains.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => switchCropCategory("herb")}
                    className={`rounded py-1 font-mono text-[9.5px] font-bold uppercase transition ${
                      cropCategory === "herb" ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/50" : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Medicinal Herbs ({herbStrains.length})
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {visibleStrains.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setBulkStrainId(s.id)}
                      className={`rounded px-2 py-1 font-mono text-[9.5px] font-bold transition border ${
                        bulkStrainId === s.id
                          ? cropCategory === "herb" ? "border-emerald-400 bg-emerald-400/20 text-emerald-200" : "border-amber-400 bg-amber-400/20 text-amber-200"
                          : "border-white/10 bg-black/30 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={emptyIndices.length === 0 || maxAffordablePlant === 0}
                  onClick={handlePlantAllEmpty}
                  className="btn-press flex w-full items-center justify-center gap-1.5 rounded-md border border-sky-400/50 bg-sky-500/20 py-2 font-display text-xs uppercase text-sky-200 hover:bg-sky-500/30 disabled:opacity-40"
                >
                  <Sprout className="h-3.5 w-3.5" />
                  <span>
                    {emptyIndices.length === 0
                      ? "No Empty Beds"
                      : maxAffordablePlant === 0
                        ? chosenIsClean ? "Insufficient Clean Cash" : "Insufficient Dirty Cash"
                        : `Plant ${maxAffordablePlant} Bed${maxAffordablePlant > 1 ? "s" : ""} (${cedi(maxAffordablePlant * (chosenStrain?.seed || 0))} ${chosenIsClean ? "Clean" : "Dirty"})`}
                  </span>
                </button>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#141B29]/90 p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-display text-xs uppercase text-zinc-100"><ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0" /><span>Bribe Patrol</span></div>
                  <div className="mt-0.5 font-mono text-[10px] text-zinc-400"> Heat {Math.round(Number(player.heat || 0))}% ·{" "} {derived.bribes_used_today || 0}/{derived.bribe_daily_limit || 3} today </div>
                </div>
                <button
                  type="button"
                  disabled={!canBribe}
                  onClick={handleBribePatrol}
                  className="btn-press shrink-0 rounded-md border border-amber-400/50 bg-amber-500/20 px-2.5 py-1.5 font-mono text-[10px] font-extrabold uppercase text-amber-200 hover:bg-amber-500/30 disabled:opacity-40"
                >
                  {Number(player.heat || 0) <= 0 ? "Cool" : !derived.can_bribe_today ? "Limit Hit" : `${cedi(bribeCost)} Clean`}
                </button>
              </div>
            </>
          )}
          {barnTab === "stash" && (
            <div className="space-y-2.5" data-testid="farm-stash">
              {stashItems.length === 0 ? (
                <div data-testid="farm-stash-empty" className="rounded-lg border border-white/10 bg-black/30 p-4 text-center font-mono text-[11px] text-zinc-400" >
                  Drying racks empty. Harvest Contraband for smuggling or Medicinal Herbs for Recovery Tonics.
                </div>
              ) : (
                <>
                  {stashHerbs.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-emerald-300">
                        <span>Medicinal Herbs (For Tonics)</span>
                        <button type="button" onClick={() => {onClose(); openMore("medical");}} className="inline-flex items-center gap-1 text-emerald-200 hover:underline" >
                          <FlaskConical className="h-3 w-3" />
                          <span>Brew Tonics</span>
                        </button>
                      </div>
                      {stashHerbs.map((s) => {
                        const qty = stash[s.id];
                        const isPremium = (s as any).herbTier === "premium";
                        return (
                          <div key={s.id} data-testid={`farm-stash-${s.id}`} className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 p-2.5 flex items-center justify-between gap-2" >
                            <div className="min-w-0">
                              <div className="truncate font-display text-xs uppercase text-zinc-100">{s.name} <span className="text-emerald-300">×{qty}</span></div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-zinc-400">
                                <span className={isPremium ? "text-violet-300" : "text-emerald-300"}>{isPremium ? "Premium Elixir Herb" : "Standard Tonic Herb"}</span>
                                <span className="text-zinc-500">0 Heat</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {onClose(); openMore("medical");}}
                              className="btn-press shrink-0 flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-emerald-200 hover:bg-emerald-500/30"
                            >
                              <FlaskConical className="h-3.5 w-3.5" />
                              <span>Clinic</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {stashContraband.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="px-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-amber-300">Street Contraband (Smuggling Only)</div>
                      {stashContraband.map((s) => {
                        const qty = stash[s.id];
                        const price = derived.farm?.prices?.[s.id] || s.price;
                        const up = price >= s.price;
                        const heat = Math.min(25, ((s.heat * qty) / 8) * reduceHeat);
                        const totalVal = price * qty;
                        const route = computeSmuggleRoute(totalVal);
                        return (
                          <div key={s.id} data-testid={`farm-stash-${s.id}`} className="rounded-lg border border-white/10 bg-[#141B29] p-2.5 flex items-center justify-between gap-2" >
                            <div className="min-w-0">
                              <div className="truncate font-display text-xs uppercase text-zinc-100">{s.name} <span className="text-amber-300">×{qty}</span></div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-zinc-400">
                                <span className={`flex items-center gap-0.5 ${up ? "text-emerald-400" : "text-rose-400"}`}>
                                  {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                  {cedi(price)}
                                </span>
                                <span className="flex items-center gap-0.5 text-amber-300"><Flame className="h-3 w-3" />+{heat.toFixed(1)}</span>
                                <span className="text-zinc-300">{route.distanceLabel}</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              data-testid={`farm-sell-btn-${s.id}`}
                              onClick={() => onOpenSmuggle({id: s.id, title: s.name, unitLabel: "bunches", unitPrice: price, maxQty: qty, allowPartial: true, category: "Farm",})}
                              className="btn-press shrink-0 flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-emerald-200 hover:bg-emerald-500/30"
                            >
                              <Truck className="h-3.5 w-3.5" />
                              <span>{cedi(totalVal)}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
          {barnTab === "upgrades" && (
            <div className="space-y-2">
              {(
                Object.entries(config.farm.upgrades) as [
                  string,
                  { name: string; desc?: string; cost: number; max: number }
                ][]
              ).map(([k, u]) => {
                const lvl = ups[k] || 0;
                const isMax = lvl >= u.max;
                const cost = Math.floor(u.cost * Math.pow(3, lvl));
                const cantAfford = big(player.clean) < big(cost);
                return (
                  <div key={k} data-testid={`farm-upgrade-${k}`} className="rounded-lg border border-white/10 bg-[#141B29] p-2.5 flex items-center justify-between gap-2" >
                    <div className="min-w-0">
                      <div className="font-display text-xs uppercase text-zinc-100">{u.name}{" "}<span className="font-mono text-[10px] text-amber-300">{Math.min(lvl, u.max)}/{u.max}</span></div>
                      {u.desc && (<div className="mt-0.5 text-[10px] text-zinc-400 leading-snug">{u.desc}</div>)}
                    </div>
                    <button
                      type="button"
                      disabled={isMax || cantAfford}
                      data-testid={`farm-upgrade-btn-${k}`}
                      onClick={() => {act("farm_upgrade", { key: k, siteKey: scopedSiteKey }); playClick("confirm");}}
                      className="btn-press shrink-0 rounded-md border border-amber-400/50 bg-amber-500/20 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-amber-200 hover:bg-amber-500/30 disabled:opacity-40"
                    >
                      {isMax ? "Max" : cedi(cost)}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }
  const plotIdx = selection.idx;
  const slot = FARM_PLOT_SLOTS[plotIdx];
  const terraceLabel = TERRACES[slot?.terrace || 0]?.label || "Hillside";
  const isUnlocked = plotIdx < plots.length;
  const isNextUnlock = plotIdx === plots.length && plots.length < maxPlots;
  const pl = isUnlocked ? plots[plotIdx] : null;
  const strain = pl?.strain ? config.strains.find((s) => s.id === pl.strain) : null;
  const isReady = Boolean(strain && pl?.end && now >= pl.end);
  const isGrowing = Boolean(strain && !isReady);
  return (
    <div
      data-testid={`farm-plot-drawer-${plotIdx}`}
      className="pointer-events-auto absolute bottom-[64px] right-2.5 left-2.5 sm:left-auto sm:w-[340px] z-30 flex max-h-[58%] flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0E131D]/95 shadow-[0_14px_34px_rgba(0,0,0,0.68)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#141B29] px-3 py-2">
        <div className="min-w-0">
          <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-zinc-400"> {terraceLabel} · Bed #{plotIdx + 1} </div>
          <div className="truncate font-display text-sm uppercase tracking-wide text-zinc-100">
            {!isUnlocked ? isNextUnlock ? "Expand Terraced Bed" : "Uncleared Hillside" : !strain ? "Empty Tilled Soil" : strain.name}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close drawer"
          className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-white/5 text-zinc-300 hover:border-amber-400 hover:text-amber-300"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="overflow-y-auto p-3 space-y-2.5">
        {!isUnlocked && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 rounded-lg border border-emerald-400/25 bg-emerald-950/30 p-2.5">
              {isNextUnlock ? (<Sprout className="h-5 w-5 shrink-0 text-emerald-400" />) : (<Lock className="h-5 w-5 shrink-0 text-zinc-400" />)}
              <div className="text-xs text-zinc-300 leading-snug">
                {isNextUnlock ? `Clear hillside brush and terrace Bed #${plotIdx + 1} for active cultivation.` : `Unlock plots sequentially — Bed #${plots.length + 1} is next in line.`}
              </div>
            </div>
            {plots.length < maxPlots && (
              <button
                type="button"
                disabled={big(player.clean) < big(plotCost)}
                onClick={handleUnlockNextPlot}
                className="btn-press flex w-full items-center justify-between rounded-lg border border-emerald-400/60 bg-emerald-500/20 px-3 py-2.5 font-display text-xs uppercase text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40"
              >
                <span>+ UNLOCK PLOT #{plots.length + 1}</span>
                <span className="flex items-center gap-1 font-mono text-xs font-extrabold text-emerald-300"><Coins className="h-3.5 w-3.5" />{cedi(plotCost)} Clean</span>
              </button>
            )}
          </div>
        )}
        {isUnlocked && !strain && (
          <div className="space-y-2" data-testid="strain-sheet">
            <div className="grid grid-cols-2 gap-1 rounded-md border border-white/10 bg-black/40 p-0.5">
              <button
                type="button"
                data-testid="farm-category-contraband"
                onClick={() => switchCropCategory("contraband")}
                className={`rounded py-1.5 font-mono text-[10px] font-bold uppercase transition ${
                  cropCategory === "contraband" ? "bg-amber-500/20 text-amber-200 border border-amber-400/50" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Weed &amp; Contraband
              </button>
              <button
                type="button"
                data-testid="farm-category-herb"
                onClick={() => switchCropCategory("herb")}
                className={`rounded py-1.5 font-mono text-[10px] font-bold uppercase transition ${
                  cropCategory === "herb" ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/50" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Medicinal Herbs
              </button>
            </div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              {cropCategory === "herb" ? "Clean Cash · 0 Heat · Strictly for Recovery Tonics (weed excluded)" : "Dirty Cash · Street crops for Smuggling Runs (excluded from Tonics)"}
            </div>
            <div className="space-y-1.5">
              {visibleStrains.map((s) => {
                const isHerb = (s as any).category === "herb";
                const isCleanSeed = (s as any).seedCurrency === "clean" || isHerb;
                const cantAfford = big(isCleanSeed ? player.clean : player.dirty) < big(s.seed);
                const growSec = growTimeForStrain(s);
                const marketPrice = derived.farm?.prices?.[s.id] || s.price;
                const isPremiumHerb = (s as any).herbTier === "premium";
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={cantAfford}
                    data-testid={`strain-plant-${s.id}`}
                    onClick={() => handlePlantOne(plotIdx, s.id)}
                    className={`btn-press flex w-full items-center gap-2.5 rounded-lg border bg-[#141B29] p-2 text-left transition disabled:opacity-40 ${
                      isHerb ? "border-emerald-500/25 hover:border-emerald-400/70" : "border-white/10 hover:border-amber-400/60"
                    }`}
                  >
                    {isHerb ? (<Sprout className="h-5 w-5 shrink-0" style={{ color: s.color }} />) : (<Leaf className="h-5 w-5 shrink-0" style={{ color: s.color }} />)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-zinc-100">{s.name}</span>
                        {isHerb && (
                          <span className={`shrink-0 rounded px-1 py-0.5 font-mono text-[8.5px] font-bold uppercase ${isPremiumHerb ? "bg-violet-500/20 text-violet-300" : "bg-emerald-500/20 text-emerald-300"}`} >
                            {isPremiumHerb ? "Elixir" : "Tonic"}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[9.5px] text-zinc-400">
                        {isHerb ? `${dur(growSec)} · ${s.yield[0]}–${s.yield[1]} herbs · 0 Heat` : `${dur(growSec)} · ${s.yield[0]}–${s.yield[1]}u · ~${cedi(marketPrice)}/u`}
                      </div>
                    </div>
                    <span className={`shrink-0 rounded px-2 py-1 font-mono text-[10px] font-bold ${isCleanSeed ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`} >
                      {cedi(s.seed)} {isCleanSeed ? "Clean" : "Dirty"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {isGrowing && strain && pl && (
          <div className="space-y-2.5">
            {(() => {
              const startTs = Number(pl.start || pl.planted || now);
              const total = Math.max(1, Number(pl.end) - startTs);
              const rem = Math.max(0, Math.ceil(Number(pl.end) - now));
              const pct = Math.min(100, Math.max(2, ((total - rem) / total) * 100));
              const price = derived.farm?.prices?.[strain.id] || strain.price;
              const estMinVal = strain.yield[0] * price;
              const estMaxVal = strain.yield[1] * price;
              const lightsCfg = config.farm.upgrades.lights;
              const lightsLvl = ups.lights || 0;
              const lightsMax = lightsLvl >= lightsCfg.max;
              const lightsCost = Math.floor(lightsCfg.cost * Math.pow(3, lightsLvl));
              return (
                <>
                  <div className="rounded-lg border border-white/10 bg-[#141B29] p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-zinc-400">Time Remaining</span>
                      <span className="font-bold text-emerald-300 tabular-nums">{dur(rem)}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-400 transition-all duration-500" style={{ width: `${pct}%` }} /></div>
                    <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[10px]">
                      <div className="rounded bg-black/30 px-2 py-1">
                        <div className="text-zinc-500 uppercase">Est. Yield</div>
                        <div className="font-bold text-zinc-100"> {strain.yield[0]}–{strain.yield[1]} {(strain as any).category === "herb" ? "herbs" : "bunches"} </div>
                      </div>
                      <div className="rounded bg-black/30 px-2 py-1">
                        <div className="text-zinc-500 uppercase"> {(strain as any).category === "herb" ? "Apothecary Use" : "Dirty Value"} </div>
                        <div className={`font-bold ${(strain as any).category === "herb" ? "text-emerald-300" : "text-amber-300"}`}>
                          {(strain as any).category === "herb" ? (strain as any).herbTier === "premium" ? "Sobolo Elixir · 0 Heat" : "Herbal Tonic · 0 Heat" : `${cedi(estMinVal)}–${cedi(estMaxVal)}`}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onWaterPlot(plotIdx);
                        playFarmChime("water");
                        triggerHaptic("tap");
                        toast.success(`Misted Bed #${plotIdx + 1} (${strain.name})`);
                      }}
                      className="btn-press flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/15 py-2 font-display text-xs uppercase text-sky-200 hover:bg-sky-500/25"
                    >
                      <Droplets className="h-3.5 w-3.5" />
                      <span>Water Mist</span>
                    </button>
                    <button
                      type="button"
                      disabled={lightsMax || big(player.clean) < big(lightsCost)}
                      onClick={() => {act("farm_upgrade", { key: "lights", siteKey: scopedSiteKey }); playClick("confirm");}}
                      className="btn-press flex items-center justify-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/15 py-2 font-display text-[11px] uppercase text-amber-200 hover:bg-amber-500/25 disabled:opacity-40"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>{lightsMax ? "Lights Max" : `Lights ${cedi(lightsCost)}`}</span>
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}
        {isReady && strain && (
          <div className="space-y-2.5">
            <div className="rounded-lg border border-emerald-400/40 bg-emerald-950/35 p-2.5 flex items-center justify-between">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-300"> {(strain as any).category === "herb" ? "Medicinal Herbs Ready" : "Mature Crop Ready"} </div>
                <div className="mt-0.5 font-mono text-xs text-zinc-200">
                  {(strain as any).category === "herb"
                    ? `${strain.yield[0]}–${strain.yield[1]} herbs · Ready for Recovery Tonics`
                    : `${strain.yield[0]}–${strain.yield[1]} bunches · ~${cedi(Math.round(((strain.yield[0] + strain.yield[1]) * 0.5) * (derived.farm?.prices?.[strain.id] || strain.price)))} Dirty Value`}
                </div>
              </div>
              <Package className="h-5 w-5 text-emerald-300 shrink-0" />
            </div>
            <button
              type="button"
              data-testid={`farm-harvest-btn-${plotIdx}`}
              onClick={() => handleHarvestOne(plotIdx)}
              className="btn-press flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-500 py-2.5 font-display text-sm font-black uppercase tracking-wide text-zinc-950 shadow-[0_0_18px_rgba(16,185,129,0.45)] hover:bg-emerald-400"
            >
              <Sparkles className="h-4 w-4" />
              <span>Harvest Bed #{plotIdx + 1}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
