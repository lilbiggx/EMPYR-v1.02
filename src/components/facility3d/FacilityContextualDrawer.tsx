import { useEffect, useMemo, useState } from "react";
import {Coins, Crosshair, Hammer, Lock, Package, Pickaxe, ShieldAlert, Sparkles, Sprout, Sword, Target, Truck, Warehouse, X, Zap,} from "lucide-react";
import { useGame } from "../../store/game";
import { big, cedi, dur } from "../../lib/fmt";
import { toast } from "../../lib/toastGate";
import { playClick } from "../../lib/sound";
import { triggerHaptic } from "../../lib/haptics";
import { computeSmuggleRoute } from "../game/SmugglingMiniGameModal";
import { playFarmChime } from "../farm3d/farmTextures";
import { GEAR_MAP } from "../../data/gameData";
import { holderOf } from "../../lib/gear";
import { isUpgradeableWeaponSlot, type WeaponUpgradeId } from "../../engine/weaponUpgrades";
export type FacilitySelection =
  | { kind: "slot"; idx: number }
  | { kind: "hub"; tab?: "ops" | "stash" | "upgrades" }
  | null;
export interface FacilityIngredientCheck {
  metal: string;
  label: string;
  need: number;
  have: number;
  ok: boolean;
}
export interface FacilitySupplyBanner {
  title: string;
  actionLabel: string;
  missingHint: string;
  total: number;
  items: { key: string; label: string; qty: number; colorClass?: string }[];
  stockByKey: Record<string, number>;
  onAction?: () => void;
}
export interface FacilityProductSpec {
  id: string;
  name: string;
  shortName?: string;
  costDirty: number;
  durationSec: number;
  yieldMin: number;
  yieldMax: number;
  unitRate: number;
  heat?: number;
  badgeText?: string;
  effectLabel?: string;
  ingredients?: Record<string, number>;
  ingredientChecks?: FacilityIngredientCheck[];
  canCraft?: boolean;
  tier?: 1 | 2 | 3 | 4 | 5;
  bonusPower?: number;
  stock?: number;
  color: string;
}
export interface FacilityUpgradeSpec {
  key: string;
  name: string;
  desc?: string;
  level: number;
  max: number;
  cost: number;
}
export interface FacilitySlotRuntime {
  productId?: string | null;
  start?: number;
  end?: number;
  yield?: number;
}
export interface FacilitySmuggleCargo {
  id: string;
  title: string;
  unitLabel: string;
  unitPrice: number;
  maxQty: number;
  allowPartial: boolean;
  category: string;
}
export interface FacilityContextualDrawerProps {
  selection: FacilitySelection;
  now: number;
  slotLabelSingular: string;
  slotLabelPlural: string;
  hubTitle: string;
  hubSubtitle: string;
  actionVerb: string;
  actionVerbGerund: string;
  unitLabel: string;
  smuggleCategory: string;
  testIdPrefix: string;
  slots: FacilitySlotRuntime[];
  maxSlots: number;
  nextSlotCost: number;
  products: FacilityProductSpec[];
  stash: Record<string, number>;
  upgrades: FacilityUpgradeSpec[];
  speedUpgradeKey: string;
  onClose: () => void;
  onFocusSlot: (idx: number) => void;
  onBuySlot: () => void;
  onStartSlot: (idx: number, productId: string) => void;
  onClaimSlot: (idx: number) => void;
  onClaimAll: () => void;
  onUpgrade: (upKey: string) => void;
  onOpenSmuggle: (cargo: FacilitySmuggleCargo) => void;
  weaponUpgradeMode?: boolean;
  mineMetals?: { total: number; byMetal: Record<string, number> };
  onOpenMine?: () => void;
  onFitWeaponUpgrade?: (upgradeId: WeaponUpgradeId, uid: string, weaponName: string, kitShortName: string) => void;
  supplyBanner?: FacilitySupplyBanner | null;
}
export default function FacilityContextualDrawer({
  selection,
  now,
  slotLabelSingular,
  slotLabelPlural,
  hubTitle,
  hubSubtitle,
  actionVerb,
  actionVerbGerund,
  unitLabel,
  smuggleCategory,
  testIdPrefix,
  slots,
  maxSlots,
  nextSlotCost,
  products,
  stash,
  upgrades,
  speedUpgradeKey,
  onClose,
  onFocusSlot,
  onBuySlot,
  onStartSlot,
  onClaimSlot,
  onClaimAll,
  onUpgrade,
  onOpenSmuggle,
  weaponUpgradeMode = false,
  mineMetals,
  onOpenMine,
  onFitWeaponUpgrade,
  supplyBanner = null,
}: FacilityContextualDrawerProps) {
  const player = useGame((s) => s.player);
  const derived = useGame((s) => s.derived);
  const act = useGame((s) => s.act);
  const [hubTab, setHubTab] = useState<"ops" | "stash" | "upgrades">("ops");
  const [bulkProductId, setBulkProductId] = useState<string>(() => products[0]?.id || "");
  useEffect(() => {
    if (selection?.kind === "hub" && selection.tab) {
      setHubTab(selection.tab);
    }
  }, [selection]);
  const idleIndices = useMemo(() => slots.map((s, idx) => (!s?.productId ? idx : -1)).filter((i) => i >= 0), [slots]);
  const readyIndices = useMemo(() => slots .map((s, idx) => (s?.productId && (s.start || 0) > 0 && now >= (s.end || 0) ? idx : -1)) .filter((i) => i >= 0), [slots, now]);
  const stashItems = useMemo(() => products.filter((prod) => (stash[prod.id] || 0) > 0), [products, stash]);
  const totalKitStock = useMemo(() => stashItems.reduce((sum, prod) => sum + (stash[prod.id] || 0), 0), [stashItems, stash]);
  const ownedWeapons = useMemo(() => {
    if (!weaponUpgradeMode) return [];
    const rawGear: any[] = Array.isArray(player?.gear) ? player.gear : [];
    return rawGear
      .map((gi) => {
        const def = GEAR_MAP[gi.id];
        if (!def || !isUpgradeableWeaponSlot(def.slot)) return null;
        const holder = holderOf(player, gi.uid);
        const mod = gi.forge_mod || null;
        const basePower = Number(def.power || 0) + Number((def as any).tier || 0) * 15 + Number((def as any).effects?.power || 0);
        const effectivePower = Math.round(basePower + Math.max(0, Math.floor(Number(gi.lvl || 0))) * 2 + Number(mod?.bonusPower || 0));
        return {
          uid: gi.uid as string,
          id: gi.id as string,
          name: def.name as string,
          slot: def.slot as string,
          lvl: Math.max(0, Math.floor(Number(gi.lvl || 0))),
          holder,
          forgeMod: mod,
          effectivePower,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .sort((a, b) => Number(Boolean(b.holder)) - Number(Boolean(a.holder)) || b.effectivePower - a.effectivePower);
  }, [weaponUpgradeMode, player]);
  if (!selection) return null;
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
  const handleStartAllIdle = () => {
    const prod = products.find((p) => p.id === bulkProductId) || products[0];
    if (!prod || idleIndices.length === 0) return;
    if (weaponUpgradeMode) {
      if (prod.canCraft === false) {
        playClick("error");
        toast.error(`Missing mined ores or Dirty Cash for ${prod.name}`);
        return;
      }
      onStartSlot(idleIndices[0], prod.id);
      playClick("confirm");
      playFarmChime("plant");
      triggerHaptic("confirm");
      return;
    }
    let remainingDirty = Number(player.dirty || 0);
    const remainingStock: Record<string, number> = { ...(supplyBanner?.stockByKey || {}) };
    const reqEntries = Object.entries(prod.ingredients || {});
    let started = 0;
    for (const idx of idleIndices) {
      if (remainingDirty < prod.costDirty) break;
      if (reqEntries.length > 0 && supplyBanner) {
        const hasStock = reqEntries.every(([k, need]) => (remainingStock[k] || 0) >= need);
        if (!hasStock) break;
        for (const [k, need] of reqEntries) {
          remainingStock[k] = Math.max(0, (remainingStock[k] || 0) - need);
        }
      }
      onStartSlot(idx, prod.id);
      remainingDirty -= prod.costDirty;
      started += 1;
    }
    if (started > 0) {
      playClick("confirm");
      playFarmChime("plant");
      triggerHaptic("confirm");
      toast.success(`Started ${prod.name} across ${started} ${slotLabelPlural.toLowerCase()}`);
    } else {
      playClick("error");
      toast.error(
        supplyBanner
          ? `${supplyBanner.missingHint} for ${prod.name}`
          : `Need at least ${cedi(prod.costDirty)} Dirty cash for ${prod.name}`
      );
    }
  };
  if (selection.kind === "hub") {
    const bribeCost = Number(derived.bribe_cost || 0);
    const canBribe = Boolean(derived.can_bribe_today) && big(player.clean) >= big(bribeCost) && Number(player.heat || 0) > 0;
    const chosenProd = products.find((p) => p.id === bulkProductId) || products[0];
    const maxByIngredients = (() => {
      if (!chosenProd?.ingredients || !supplyBanner) return idleIndices.length;
      let cap = idleIndices.length;
      for (const [k, rawNeed] of Object.entries(chosenProd.ingredients)) {
        const need = Math.max(1, Math.floor(Number(rawNeed || 0)));
        const have = Math.max(0, Math.floor(Number(supplyBanner.stockByKey[k] || 0)));
        cap = Math.min(cap, Math.floor(have / need));
      }
      return Math.max(0, cap);
    })();
    const maxAffordable = weaponUpgradeMode
      ? (idleIndices.length > 0 && chosenProd?.canCraft !== false ? 1 : 0)
      : (chosenProd ? Math.min(idleIndices.length, Math.floor(Number(player.dirty || 0) / Math.max(1, chosenProd.costDirty)), maxByIngredients) : 0);
    return (
      <div
        data-testid={`${testIdPrefix}-hub-drawer`}
        className="pointer-events-auto absolute bottom-[64px] right-2.5 left-2.5 sm:left-auto sm:w-[368px] z-30 flex max-h-[64%] flex-col overflow-hidden rounded-[6px] border border-zinc-700 bg-ink/96"
      >
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-surface px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <Warehouse className="h-4 w-4 shrink-0 text-gold" />
            <div className="min-w-0">
              <div className="truncate font-display text-sm uppercase tracking-wide text-gold">{hubTitle}</div>
              <div className="font-mono text-[9px] uppercase tracking-widest text-zinc-400">{hubSubtitle}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-zinc-700 bg-surface2 text-zinc-300 hover:border-gold hover:text-gold"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-3 border-b border-zinc-800 bg-zinc-900 text-[10px] font-bold uppercase tracking-wider">
          <button type="button" onClick={() => setHubTab("ops")} className={`py-2 transition-colors ${hubTab === "ops" ? "border-b-2 border-gold text-gold bg-gold/10" : "text-zinc-400 hover:text-zinc-200"}`} >
            Ops
          </button>
          <button
            type="button"
            onClick={() => setHubTab("stash")}
            className={`py-2 transition-colors tabular-nums ${hubTab === "stash" ? "border-b-2 border-[#4ADE80] text-kgreen bg-kgreen/12" : "text-zinc-400 hover:text-zinc-200"}`}
          >
            {weaponUpgradeMode ? `Fit Kits (${totalKitStock})` : `Stash (${stashItems.length})`}
          </button>
          <button
            type="button"
            onClick={() => setHubTab("upgrades")}
            className={`py-2 transition-colors ${hubTab === "upgrades" ? "border-b-2 border-sky-400 text-sky-300 bg-sky-500/10" : "text-zinc-400 hover:text-zinc-200"}`}
          >
            Upgrades
          </button>
        </div>
        <div className="overflow-y-auto p-3 space-y-2.5">
          {hubTab === "ops" && (
            <>
              {weaponUpgradeMode && mineMetals && (
                <div className="rounded-lg border border-amber-500/30 bg-[#141B29]/90 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      <Pickaxe className="h-3.5 w-3.5" />
                      <span>Mined Ores Stash</span>
                    </span>
                    {onOpenMine && (
                      <button
                        type="button"
                        onClick={onOpenMine}
                        className="btn-press rounded border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-amber-200 hover:bg-amber-500/30"
                      >
                        Mine Ores
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px] text-zinc-300 tabular-nums">
                    <div>Iron: <b className={(mineMetals.byMetal.iron || 0) > 0 ? "text-amber-300" : "text-zinc-500"}>{mineMetals.byMetal.iron || 0}</b></div>
                    <div>Bauxite: <b className={(mineMetals.byMetal.bauxite || 0) > 0 ? "text-sky-300" : "text-zinc-500"}>{mineMetals.byMetal.bauxite || 0}</b></div>
                    <div>Gold: <b className={(mineMetals.byMetal.gold || 0) > 0 ? "text-yellow-300" : "text-zinc-500"}>{mineMetals.byMetal.gold || 0}</b></div>
                    <div>Diamond: <b className={(mineMetals.byMetal.rough_diamond || 0) > 0 ? "text-fuchsia-300" : "text-zinc-500"}>{mineMetals.byMetal.rough_diamond || 0}</b></div>
                  </div>
                </div>
              )}
              {!weaponUpgradeMode && supplyBanner && (
                <div className="rounded-lg border border-emerald-500/30 bg-[#141B29]/90 p-2.5 space-y-1.5" data-testid={`${testIdPrefix}-supply-card`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      <Sprout className="h-3.5 w-3.5" />
                      <span>{supplyBanner.title}</span>
                    </span>
                    {supplyBanner.onAction && (
                      <button
                        type="button"
                        onClick={supplyBanner.onAction}
                        className="btn-press rounded border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-200 hover:bg-emerald-500/30"
                      >
                        {supplyBanner.actionLabel}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-x-2 gap-y-1 font-mono text-[9.5px] text-zinc-300 tabular-nums">
                    {supplyBanner.items.map((item) => (
                      <div key={item.key} className="truncate">
                        {item.label}: <b className={item.qty > 0 ? (item.colorClass || "text-emerald-300") : "text-zinc-500"}>{item.qty}</b>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <button
                type="button"
                disabled={readyIndices.length === 0}
                onClick={onClaimAll}
                className={`btn-press flex w-full items-center justify-between rounded-[4px] border border-kgreen/60 bg-kgreen/18 px-3 py-2.5 text-left transition hover:bg-kgreen/28 disabled:opacity-40 tabular-nums ${
                  readyIndices.length > 0 ? "payout-hero-burst" : ""
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-kgreen" />
                  <div>
                    <div className="font-display text-xs uppercase text-kgreen">Claim All Ready</div>
                    <div className="font-mono text-[10px] text-zinc-300">
                      {readyIndices.length > 0 ? `${readyIndices.length} ready ${slotLabelPlural.toLowerCase()}` : `No ${slotLabelPlural.toLowerCase()} finished yet`}
                    </div>
                  </div>
                </div>
                <span className="rounded-[3px] bg-kgreen px-2 py-0.5 font-mono text-[10px] font-black text-white">{readyIndices.length}</span>
              </button>
              <div className="rounded-lg border border-white/10 bg-[#141B29]/90 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    {weaponUpgradeMode ? `Forge Upgrade Kit (${idleIndices.length} idle)` : `${actionVerb} All Idle (${idleIndices.length})`}
                  </span>
                  <span className="font-mono text-[10px] text-amber-300">{chosenProd ? `${cedi(chosenProd.costDirty)}/ea` : ""}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {products.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => setBulkProductId(prod.id)}
                      className={`rounded px-2 py-1 font-mono text-[9.5px] font-bold transition border ${
                        bulkProductId === prod.id ? "border-amber-400 bg-amber-400/20 text-amber-200" : "border-white/10 bg-black/30 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {prod.shortName || prod.name}
                    </button>
                  ))}
                </div>
                {(weaponUpgradeMode || Boolean(chosenProd?.ingredientChecks?.length)) && chosenProd && (
                  <div className="space-y-0.5 rounded bg-black/30 px-2 py-1.5 font-mono text-[9.5px] tabular-nums">
                    {chosenProd.effectLabel ? (
                      <div className="text-amber-300">{chosenProd.effectLabel}</div>
                    ) : (
                      <div className="text-zinc-300">
                        {chosenProd.badgeText ? `${chosenProd.badgeText} · ` : ""}{dur(chosenProd.durationSec)} · {chosenProd.yieldMin}–{chosenProd.yieldMax} {unitLabel} · <span className="text-emerald-300">{cedi(chosenProd.unitRate)}/{unitLabel}</span>
                      </div>
                    )}
                    {chosenProd.ingredientChecks && (
                      <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-zinc-400">
                        {chosenProd.ingredientChecks.map((ing) => (
                          <span key={ing.metal} className={ing.ok ? "text-emerald-300" : "text-rose-400"}>
                            {ing.need}x {ing.label} ({ing.have})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  disabled={idleIndices.length === 0 || maxAffordable === 0}
                  onClick={handleStartAllIdle}
                  className="btn-press flex w-full items-center justify-center gap-1.5 rounded-md border border-sky-400/50 bg-sky-500/20 py-2 font-display text-xs uppercase text-sky-200 hover:bg-sky-500/30 disabled:opacity-40"
                >
                  <span>
                    {idleIndices.length === 0
                      ? `No Idle ${slotLabelPlural}`
                      : maxAffordable === 0
                      ? weaponUpgradeMode
                        ? "Missing Ores or Dirty Cash"
                        : supplyBanner
                        ? supplyBanner.missingHint
                        : "Insufficient Dirty Cash"
                      : weaponUpgradeMode
                      ? `Forge ${chosenProd?.shortName || chosenProd?.name} (${cedi(chosenProd?.costDirty || 0)})`
                      : `${actionVerb} ${maxAffordable} ${slotLabelPlural} (${cedi(maxAffordable * (chosenProd?.costDirty || 0))})`}
                  </span>
                </button>
              </div>
              {!weaponUpgradeMode && (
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
              )}
            </>
          )}
          {hubTab === "stash" && (
            weaponUpgradeMode ? (
              <div className="space-y-2" data-testid="strap-forge-fit-panel">
                {stashItems.length === 0 ? (
                  <div className="rounded-lg border border-white/10 bg-black/30 p-3.5 text-center font-mono text-[10.5px] text-zinc-400">
                    No forged Weapon Upgrade Kits in stash yet. Smelt ores on the Strap Room bench and claim finished kits to fit them onto your weapons.
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1">
                      {stashItems.map((kit) => (
                        <span
                          key={kit.id}
                          className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[9.5px] font-bold text-amber-200 tabular-nums"
                        >
                          <Hammer className="h-2.5 w-2.5" />
                          {kit.shortName || kit.name} ×{stash[kit.id] || 0}
                        </span>
                      ))}
                    </div>
                    {ownedWeapons.length === 0 ? (
                      <div className="rounded-lg border border-white/10 bg-black/30 p-3 text-center font-mono text-[10.5px] text-zinc-400">
                        No firearms or blades in your armory yet. Buy weapons at the Market first.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {ownedWeapons.map((w) => {
                          const Icon = w.slot === "melee" ? Sword : w.slot === "secondary" ? Target : Crosshair;
                          return (
                            <div
                              key={w.uid}
                              data-testid={`strap-forge-weapon-${w.uid}`}
                              className="rounded-lg border border-white/10 bg-[#141B29] p-2 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Icon className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                                  <span className="truncate font-display text-xs uppercase text-zinc-100">
                                    {w.name} {w.lvl > 0 && <span className="font-mono text-[10px] text-gold">+{w.lvl}</span>}
                                  </span>
                                </div>
                                <span className="shrink-0 font-mono text-[9.5px] text-zinc-400 tabular-nums">
                                  {w.effectivePower} PWR · {w.holder || "Armory"}
                                </span>
                              </div>
                              {w.forgeMod && (
                                <div className="font-mono text-[9px] text-amber-300">
                                  Fitted: {w.forgeMod.shortName} (+{w.forgeMod.bonusPower} PWR)
                                </div>
                              )}
                              <div className="flex flex-wrap gap-1">
                                {stashItems.map((kit) => (
                                  <button
                                    key={`${w.uid}_${kit.id}`}
                                    type="button"
                                    data-testid={`strap-forge-fit-${kit.id}-${w.uid}`}
                                    onClick={() => onFitWeaponUpgrade?.(kit.id as WeaponUpgradeId, w.uid, w.name, kit.shortName || kit.name)}
                                    className="btn-press rounded border border-emerald-400/50 bg-emerald-500/20 px-2 py-1 font-mono text-[9.5px] font-bold uppercase text-emerald-200 hover:bg-emerald-500 hover:text-zinc-950 tabular-nums"
                                  >
                                    Fit {kit.shortName || kit.name} (+{kit.bonusPower || 0})
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {stashItems.length === 0 ? (
                  <div className="rounded-lg border border-white/10 bg-black/30 p-4 text-center font-mono text-[11px] text-zinc-400">Vault empty. Claim finished output to stockpile cargo for smuggling runs.</div>
                ) : (
                  stashItems.map((prod) => {
                    const qty = stash[prod.id] || 0;
                    const totalVal = qty * prod.unitRate;
                    const route = computeSmuggleRoute(totalVal);
                    return (
                      <div key={prod.id} className="rounded-lg border border-white/10 bg-[#141B29] p-2.5 flex items-center justify-between gap-2" >
                        <div className="min-w-0">
                          <div className="truncate font-display text-xs uppercase text-zinc-100">{prod.name} <span className="text-amber-300">×{qty}</span></div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-zinc-400">
                            <span className="text-emerald-400">{cedi(prod.unitRate)}/{unitLabel}</span>
                            <span className="text-zinc-300">{route.distanceLabel}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenSmuggle({id: prod.id, title: prod.name, unitLabel, unitPrice: prod.unitRate, maxQty: qty, allowPartial: true, category: smuggleCategory,})}
                          className="btn-press shrink-0 flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-emerald-200 hover:bg-emerald-500/30"
                        >
                          <Truck className="h-3.5 w-3.5" />
                          <span>{cedi(totalVal)}</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )
          )}
          {hubTab === "upgrades" && (
            <div className="space-y-2">
              {upgrades.map((u) => {
                const isMax = u.level >= u.max;
                const cantAfford = big(player.clean) < big(u.cost);
                return (
                  <div key={u.key} className="rounded-lg border border-white/10 bg-[#141B29] p-2.5 flex items-center justify-between gap-2" >
                    <div className="min-w-0">
                      <div className="font-display text-xs uppercase text-zinc-100">{u.name}{" "}<span className="font-mono text-[10px] text-amber-300">{Math.min(u.level, u.max)}/{u.max}</span></div>
                      {u.desc && (<div className="mt-0.5 text-[10px] text-zinc-400 leading-snug">{u.desc}</div>)}
                    </div>
                    <button
                      type="button"
                      disabled={isMax || cantAfford}
                      onClick={() => onUpgrade(u.key)}
                      className="btn-press shrink-0 rounded-md border border-amber-400/50 bg-amber-500/20 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-amber-200 hover:bg-amber-500/30 disabled:opacity-40"
                    >
                      {isMax ? "Max" : cedi(u.cost)}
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
  const idx = selection.idx;
  const isUnlocked = idx < slots.length;
  const isNextUnlock = idx === slots.length && slots.length < maxSlots;
  const slotData = isUnlocked ? slots[idx] : null;
  const prod = slotData?.productId ? products.find((x) => x.id === slotData.productId) : null;
  const isReady = Boolean(prod && slotData?.end && now >= slotData.end);
  const isActive = Boolean(prod && !isReady);
  const speedUp = upgrades.find((u) => u.key === speedUpgradeKey);
  return (
    <div
      data-testid={`${testIdPrefix}-slot-drawer-${idx}`}
      className="pointer-events-auto absolute bottom-[64px] right-2.5 left-2.5 sm:left-auto sm:w-[340px] z-30 flex max-h-[58%] flex-col overflow-hidden rounded-[6px] border border-zinc-700 bg-ink/96"
    >
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-surface px-3 py-2">
        <div className="min-w-0">
          <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-zinc-400"> {slotLabelSingular} #{idx + 1} </div>
          <div className="truncate font-display text-sm uppercase tracking-wide text-zinc-100">
            {!isUnlocked ? isNextUnlock ? `Install ${slotLabelSingular} #${idx + 1}` : `Locked ${slotLabelSingular} Bay` : !prod ? `Idle ${slotLabelSingular}` : prod.name}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close drawer"
          className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-zinc-700 bg-surface2 text-zinc-300 hover:border-gold hover:text-gold"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="overflow-y-auto p-3 space-y-2.5">
        {!isUnlocked && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 rounded-lg border border-emerald-400/25 bg-emerald-950/30 p-2.5">
              {isNextUnlock ? (<Sparkles className="h-5 w-5 shrink-0 text-emerald-400" />) : (<Lock className="h-5 w-5 shrink-0 text-zinc-400" />)}
              <div className="text-xs text-zinc-300 leading-snug">
                {isNextUnlock ? `Clear and equip ${slotLabelSingular} #${idx + 1} to expand production output.` : `Unlock sequentially — ${slotLabelSingular} #${slots.length + 1} is next in line.`}
              </div>
            </div>
            {slots.length < maxSlots && (
              <button
                type="button"
                disabled={big(player.clean) < big(nextSlotCost)}
                data-testid={slots.length === 0 ? `${testIdPrefix}-buy-first-btn` : undefined}
                onClick={() => {
                  const nextIdx = slots.length;
                  onBuySlot();
                  onFocusSlot(nextIdx);
                }}
                className="btn-press flex w-full items-center justify-between rounded-lg border border-emerald-400/60 bg-emerald-500/20 px-3 py-2.5 font-display text-xs uppercase text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40"
              >
                <span> + UNLOCK {slotLabelSingular.toUpperCase()} #{slots.length + 1} </span>
                <span className="flex items-center gap-1 font-mono text-xs font-extrabold text-emerald-300"><Coins className="h-3.5 w-3.5" />{cedi(nextSlotCost)} Clean</span>
              </button>
            )}
          </div>
        )}
        {isUnlocked && !prod && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                {weaponUpgradeMode
                  ? "Select Weapon Upgrade Kit (Mined Ores + Dirty Cash)"
                  : supplyBanner
                  ? "Select Synthesis Blend (Farm Crops + Dirty Cash)"
                  : "Select operation to start immediately (Dirty Cash)"}
              </span>
              {weaponUpgradeMode && onOpenMine && (
                <button
                  type="button"
                  onClick={onOpenMine}
                  className="btn-press shrink-0 rounded border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-amber-200 hover:bg-amber-500/30"
                >
                  Mine Ores
                </button>
              )}
              {!weaponUpgradeMode && supplyBanner?.onAction && (
                <button
                  type="button"
                  onClick={supplyBanner.onAction}
                  className="btn-press shrink-0 rounded border border-emerald-400/50 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-200 hover:bg-emerald-500/30"
                >
                  {supplyBanner.actionLabel}
                </button>
              )}
            </div>
            {products.map((item) => {
              const cantAfford = item.canCraft !== undefined ? !item.canCraft : big(player.dirty) < big(item.costDirty);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={cantAfford}
                  data-testid={`${testIdPrefix}-start-${item.id}`}
                  onClick={() => {
                    onStartSlot(idx, item.id);
                    playClick("confirm");
                    playFarmChime("plant");
                    triggerHaptic("tap");
                  }}
                  className="btn-press flex w-full items-start gap-2.5 rounded-lg border border-white/10 bg-[#141B29] p-2 text-left transition hover:border-amber-400/60 disabled:opacity-40"
                >
                  <span className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full border border-white/30" style={{ backgroundColor: item.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-zinc-100">{item.name}</span>
                      {item.badgeText && (<span className="shrink-0 rounded bg-white/10 px-1 font-mono text-[8.5px] font-bold text-amber-300"> {item.badgeText} </span>)}
                    </div>
                    {weaponUpgradeMode ? (
                      <>
                        {item.effectLabel && <div className="text-[9.5px] text-amber-300 leading-snug">{item.effectLabel}</div>}
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[9px] text-zinc-400 tabular-nums">
                          <span>{dur(item.durationSec)}</span>
                          {item.ingredientChecks?.map((ing) => (
                            <span key={ing.metal} className={ing.ok ? "text-emerald-300" : "text-rose-400"}>
                              {ing.need}x {ing.label}
                            </span>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="font-mono text-[9.5px] text-zinc-400 tabular-nums">{dur(item.durationSec)} · {item.yieldMin}–{item.yieldMax} {unitLabel} · ~ {cedi(item.unitRate)}/{unitLabel}</div>
                        {item.ingredientChecks && item.ingredientChecks.length > 0 && (
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[9px] tabular-nums">
                            {item.ingredientChecks.map((ing) => (
                              <span key={ing.metal} className={ing.ok ? "text-emerald-300" : "text-rose-400"}>
                                {ing.need}x {ing.label} ({ing.have})
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <span className="shrink-0 rounded bg-amber-500/15 px-2 py-1 font-mono text-[10px] font-bold text-amber-300 tabular-nums">{cedi(item.costDirty)}</span>
                </button>
              );
            })}
          </div>
        )}
        {isActive && prod && slotData && (
          <div className="space-y-2.5">
            {(() => {
              const startTs = Number(slotData.start || now);
              const total = Math.max(1, Number(slotData.end) - startTs);
              const rem = Math.max(0, Math.ceil(Number(slotData.end) - now));
              const pct = Math.min(100, Math.max(2, ((total - rem) / total) * 100));
              return (
                <>
                  <div className="rounded-lg border border-white/10 bg-[#141B29] p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-zinc-400">{actionVerbGerund}...</span>
                      <span className="font-bold text-emerald-300 tabular-nums">{dur(rem)}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-emerald-400 transition-all duration-500" style={{ width: `${pct}%` }} /></div>
                    {weaponUpgradeMode ? (
                      <div className="rounded bg-black/30 px-2 py-1.5 font-mono text-[10px]">
                        <div className="text-zinc-400 uppercase">Weapon Mod Bonus</div>
                        <div className="font-bold text-amber-300">{prod.effectLabel || "Permanent Weapon Upgrade"}</div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[10px]">
                        <div className="rounded bg-black/30 px-2 py-1">
                          <div className="text-zinc-500 uppercase">Est. Output</div>
                          <div className="font-bold text-zinc-100">{prod.yieldMin}–{prod.yieldMax} {unitLabel}</div>
                        </div>
                        <div className="rounded bg-black/30 px-2 py-1">
                          <div className="text-zinc-500 uppercase">Dirty Value</div>
                          <div className="font-bold text-amber-300"> {cedi(prod.yieldMin * prod.unitRate)}–{cedi(prod.yieldMax * prod.unitRate)} </div>
                        </div>
                      </div>
                    )}
                  </div>
                  {speedUp && (
                    <button
                      type="button"
                      disabled={speedUp.level >= speedUp.max || big(player.clean) < big(speedUp.cost)}
                      onClick={() => onUpgrade(speedUp.key)}
                      className="btn-press flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 py-2 font-display text-xs uppercase text-amber-200 hover:bg-amber-500/25 disabled:opacity-40"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span> {speedUp.level >= speedUp.max ? `${speedUp.name} Max` : `Upgrade ${speedUp.name} (${cedi(speedUp.cost)} Clean)`} </span>
                    </button>
                  )}
                </>
              );
            })()}
          </div>
        )}
        {isReady && prod && slotData && (
          <div className="space-y-2.5">
            <div className="rounded-[4px] border border-kgreen/55 bg-kgreen/14 p-2.5 flex items-center justify-between tabular-nums">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-kgreen">
                  {weaponUpgradeMode ? "Weapon Upgrade Kit Ready" : "Output Ready to Claim"}
                </div>
                <div className="mt-0.5 font-mono text-xs text-zinc-200">
                  {weaponUpgradeMode
                    ? `${prod.name} · ${prod.effectLabel || "Ready to fit"}`
                    : `${slotData.yield || prod.yieldMin} ${unitLabel} · ~ ${cedi((slotData.yield || prod.yieldMin) * prod.unitRate)} Dirty Value`}
                </div>
              </div>
              <Package className="h-5 w-5 text-kgreen shrink-0" />
            </div>
            <button
              type="button"
              data-testid={`${testIdPrefix}-claim-btn-${idx}`}
              onClick={() => onClaimSlot(idx)}
              className="btn-press payout-hero-burst flex w-full items-center justify-center gap-2 rounded-[4px] border border-kgreen bg-kgreen py-2.5 font-display text-sm font-black uppercase tracking-wide text-white hover:bg-[#147644] dark:bg-[#266D49]"
            >
              <Sparkles className="h-4 w-4" />
              <span> Claim {slotLabelSingular} #{idx + 1} </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
