import { useEffect, useMemo, useRef, useState } from "react";
import {AlertTriangle, CheckCircle2, Clock, Flame, FlaskConical, Lock, ShieldAlert, ShieldCheck, Sparkles, Sprout, TrendingDown, TrendingUp, Zap,} from "lucide-react";
import {collectActiveStatusEffects, type StatusEffectEntry,} from "../../lib/activeStatusEffects";
import { cedi, dur } from "../../lib/fmt";
import { useGamePick, type ActiveBuff } from "../../store/game";
import {getAvailableFarmHerbs, getJollofBrewState, getRecoveryTonicStatus,} from "../../engine/gameEngine";
import { getBuildingFogLockInfo } from "../../engine/fogLock";
import { calcTonicHealAmount, type TonicId } from "../../engine/recoveryTonics";
import { toast } from "../../lib/toastGate";

type StatusFilter = "all" | "buff" | "debuff";
type KitchenSection = "brewing" | "status";

const HERB_DISPLAY: Array<[string, string]> = [
  ["herb_ginger", "Ginger"],
  ["herb_moringa", "Moringa"],
  ["herb_hibiscus", "Sobolo Petal"],
  ["herb_prekese", "Prekese"],
];

function tierBadgeCls(tier: 1 | 2 | 3): string {
  if (tier === 3) return "bg-fuchsia-500/20 text-fuchsia-300";
  if (tier === 2) return "bg-amber-500/20 text-amber-300";
  return "bg-emerald-500/20 text-emerald-300";
}

function tierSelectedCls(tier: 1 | 2 | 3): string {
  if (tier === 3) return "border-fuchsia-400/80 bg-fuchsia-950/30";
  if (tier === 2) return "border-amber-400/80 bg-amber-950/30";
  return "border-emerald-400/80 bg-emerald-950/30";
}

function tierActionBtnCls(tier: 1 | 2 | 3): string {
  if (tier === 3) return "border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-200 hover:bg-fuchsia-500 hover:text-[#14071c]";
  if (tier === 2) return "border-amber-400/60 bg-amber-500/20 text-amber-200 hover:bg-amber-400 hover:text-[#11141B]";
  return "border-emerald-500/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500 hover:text-[#07130d]";
}

function EffectRow({ item }: { item: StatusEffectEntry }) {
  const isBuff = item.kind === "buff";
  const isCritical = !isBuff && item.severity === "critical";
  const containerCls = isBuff ? "border-emerald-500/35 bg-emerald-950/20" : isCritical ? "border-red-500/65 bg-red-950/35" : "border-red-500/40 bg-red-950/20";
  const iconBoxCls = isBuff ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/35" : isCritical ? "bg-red-500/25 text-red-200 border-red-500/55" : "bg-amber-500/15 text-amber-300 border-amber-500/40";
  const badgeCls = isBuff ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-200" : isCritical ? "border-red-500/50 bg-red-500/25 text-red-100" : "border-red-500/35 bg-red-500/15 text-red-200";
  return (
    <div data-testid={`status-effect-${item.id}`} className={`flex items-start justify-between gap-2.5 rounded-lg border px-2.5 py-2 ${containerCls}`}>
      <div className="flex min-w-0 items-start gap-2">
        <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${iconBoxCls}`}>
          {isBuff ? (<TrendingUp className="h-3.5 w-3.5" />) : isCritical ? (<ShieldAlert className="h-3.5 w-3.5" />) : (<TrendingDown className="h-3.5 w-3.5" />)}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-[11.5px] font-black text-[#F4EFE1] leading-tight">{item.title}</span>
            <span className="font-mono text-[8.5px] font-bold uppercase tracking-wide text-zinc-400">· {item.source}</span>
          </div>
          <p className="mt-0.5 text-[10.5px] leading-snug text-zinc-300">{item.effect}</p>
        </div>
      </div>
      <span className={`shrink-0 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-black uppercase tabular-nums ${badgeCls}`}>
        {item.remainingSec !== null && <Clock className="h-2.5 w-2.5 shrink-0" />}
        <span>{item.remainingSec !== null ? dur(item.remainingSec) : item.statusTag || "ACTIVE"}</span>
      </span>
    </div>
  );
}

function useSmoothNow(nowSec: number, active: boolean): number {
  const safeNow = Number.isFinite(nowSec) ? nowSec : Date.now() / 1000;
  const anchorRef = useRef({ base: safeNow, perf: typeof performance !== "undefined" ? performance.now() : 0 });
  const [smoothNow, setSmoothNow] = useState(safeNow);
  useEffect(() => {
    anchorRef.current = { base: safeNow, perf: typeof performance !== "undefined" ? performance.now() : 0 };
    setSmoothNow(safeNow);
  }, [safeNow]);
  useEffect(() => {
    if (!active || typeof window === "undefined" || typeof requestAnimationFrame !== "function") return;
    let rafId = 0;
    const tick = (ts: number) => {
      if (!document.hidden) {
        const dt = Math.min(1.25, Math.max(0, (ts - anchorRef.current.perf) / 1000));
        setSmoothNow(anchorRef.current.base + dt);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active]);
  return active ? smoothNow : safeNow;
}

export default function JollofBuffsHub({player, activeBuffs, now}: {player: any; activeBuffs?: ActiveBuff[]; now: number;}) {
  const { act, derived, setTab } = useGamePick("act", "derived", "setTab");
  const [section, setSection] = useState<KitchenSection>("brewing");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [selectedRecipe, setSelectedRecipe] = useState<TonicId>("jollof_herb_tonic");
  const safeNow = Number.isFinite(now) ? now : Date.now() / 1000;
  const hasActiveBrew = useMemo(() => {
    const rawPots = Array.isArray(player?.jollof_brews) ? player.jollof_brews : [];
    return rawPots.some((pot: any) => pot?.tonicId && Number(pot.end || 0) > safeNow);
  }, [player?.jollof_brews, safeNow]);
  const smoothNow = useSmoothNow(safeNow, section === "brewing" && hasActiveBrew);
  const tonics = useMemo(() => getRecoveryTonicStatus(player), [player]);
  const farmHerbs = useMemo(() => getAvailableFarmHerbs(player), [player]);
  const brewState = useMemo(() => getJollofBrewState(player, smoothNow), [player, smoothNow]);
  const activeRecipe = tonics.find((t) => t.id === selectedRecipe) || tonics[0];
  const stockedTonics = useMemo(() => tonics.filter((t) => (t.stock || 0) > 0), [tonics]);
  const stockedBuffTonics = useMemo(
    () => stockedTonics.filter((t) => Boolean(t.timedBuff || (t.heatDrop && t.heatDrop > 0))),
    [stockedTonics]
  );
  const totalTonicStock = tonics.reduce((sum, t) => sum + (t.stock || 0), 0);
  const clinicPatients = useMemo(
    () => (Array.isArray(derived?.medical?.patients) ? derived.medical.patients : []).filter((x: any) => x && x.recovery_status !== "LOCKUP"),
    [derived?.medical?.patients]
  );
  const woundedCrew = useMemo(
    () => (Array.isArray(derived?.medical?.wounded_ready) ? derived.medical.wounded_ready : []),
    [derived?.medical?.wounded_ready]
  );
  const woundedIds = useMemo(() => new Set(woundedCrew.map((w: any) => w.id)), [woundedCrew]);
  const lowMoraleCrew = useMemo(
    () =>
      (Array.isArray(player?.crew) ? player.crew : []).filter(
        (c: any) => c && !woundedIds.has(c.id) && c.combat_recovery?.status !== "LOCKUP" && !c.injury && !(c.injured_until && c.injured_until > safeNow) && (Number.isFinite(Number(c.morale)) ? Number(c.morale) : 85) < 85
      ),
    [player?.crew, safeNow, woundedIds]
  );
  const summary = useMemo(
    () => collectActiveStatusEffects({ player, activeBuffs: Array.isArray(activeBuffs) ? activeBuffs : [], nowSec: Math.floor(safeNow) }),
    [player, activeBuffs, safeNow]
  );
  const visibleItems = useMemo(() => {
    if (filter === "buff") return summary.buffs;
    if (filter === "debuff") return summary.debuffs;
    return [...summary.debuffs.filter((d) => d.severity === "critical"), ...summary.buffs, ...summary.debuffs.filter((d) => d.severity !== "critical")];
  }, [filter, summary]);

  const startBrew = (slot: number, tonicId: TonicId) => {
    const rec = tonics.find((t) => t.id === tonicId);
    act("craft_recovery_tonic", { slot, tonicId, qty: 1 }, {
      onResult: (r: any) => toast.success(`Started brewing ${rec?.shortName || "Tonic"} in Pot #${slot + 1} (${dur(r.brewSec || rec?.brewTimeSec || 180)})`),
    });
  };

  const bottleBrew = (payload: { slot?: number; all?: boolean }) =>
    act("collect_recovery_tonic", payload, {
      onResult: (r: any) => toast.success(`Bottled ${r.totalQty}x tonic${r.totalQty > 1 ? "s" : ""} into stash.`),
    });

  const activateBuffTonic = (tonicId: TonicId, shortName: string) =>
    act("use_recovery_tonic", { tonicId, boss_self: true }, {
      onResult: (r: any) => {
        const parts: string[] = [];
        if (r?.heatDropped > 0) parts.push(`-${r.heatDropped} Heat`);
        if (r?.buffApplied) parts.push(`${r.buffApplied.statLabel} (${Math.round(r.buffApplied.durationSec / 60)}m)`);
        toast.success(`${shortName} active: ${parts.join(" · ") || "Boost applied"}`);
      },
    });

  const applyTonic = (tonicId: TonicId, cid: string, name: string) =>
    act("use_recovery_tonic", { tonicId, cid }, {
      onResult: (r: any) => {
        const bonus = r?.buffApplied ? ` · ${r.buffApplied.statLabel}` : r?.heatDropped > 0 ? ` · -${r.heatDropped} Heat` : "";
        toast.success(
          r.discharged
            ? `${name} restored to ${r.hp ?? r.max_hp}/${r.max_hp ?? 330} HP & READY${bonus}`
            : r.hpRestored > 0
            ? `${name} healed +${r.hpRestored} HP (${r.hp}/${r.max_hp})${bonus}`
            : r.remSecAfter > 0
            ? `${name}'s clinic time slashed to ${dur(r.remSecAfter)}${bonus}`
            : `${name}'s morale boosted to ${Math.round(r.morale)}%${bonus}`
        );
      },
    });

  return (
    <div className="space-y-2.5" data-testid="jollof-buffs-hub">
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#0B0F17] p-1">
        <button
          type="button"
          data-testid="jollof-tab-brewing"
          onClick={() => setSection("brewing")}
          className={`btn-press flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-mono text-[10px] font-black uppercase whitespace-nowrap transition-colors ${
            section === "brewing" ? "bg-emerald-500 text-[#07130d]" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
          }`}
        >
          <FlaskConical className="h-3.5 w-3.5 shrink-0" />
          <span>Tonic Brewing {brewState.readyCount > 0 ? `(${brewState.readyCount} Ready)` : `(${totalTonicStock})`}</span>
        </button>
        <button
          type="button"
          data-testid="jollof-tab-status"
          onClick={() => setSection("status")}
          className={`btn-press flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-mono text-[10px] font-black uppercase whitespace-nowrap transition-colors ${
            section === "status" ? "bg-[#EA8C22] text-[#11141B]" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>Status &amp; Buffs ({summary.totalBuffs + summary.totalDebuffs})</span>
        </button>
      </div>

      {section === "brewing" ? (
        <div className="space-y-2.5" data-testid="jollof-tonic-brew-card">
          <div className="rounded-xl border border-emerald-500/35 bg-[#111622] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Sprout className="h-4 w-4 shrink-0 text-emerald-400" />
                <div className="min-w-0">
                  <div className="font-display text-xs font-black uppercase text-[#F4EFE1]">Jollof Kitchen Apothecary</div>
                  <div className="font-mono text-[9.5px] text-zinc-400">4 Medicinal Herbs · Combine harvests for healing &amp; syndicate buffs</div>
                </div>
              </div>
              {(() => {
                const farmFog = getBuildingFogLockInfo("farm", player?.player_plots);
                const farmLocked = Boolean(farmFog?.locked);
                return (
                  <button
                    type="button"
                    onClick={() => setTab("farm", { skipPrompt: true })}
                    className={`btn-press shrink-0 inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 font-mono text-[9.5px] font-bold uppercase whitespace-nowrap ${
                      farmLocked
                        ? "border-amber-500/45 bg-amber-950/35 text-amber-300 opacity-80"
                        : "border-emerald-500/50 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-500/20"
                    }`}
                  >
                    {farmLocked && <Lock className="h-3 w-3 shrink-0" />}
                    <span>{farmLocked && farmFog ? `Farm · P#${farmFog.plotNumber}` : "Grow Herbs"}</span>
                  </button>
                );
              })()}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/5 pt-1.5 font-mono text-[9.5px] text-zinc-400 tabular-nums">
              {HERB_DISPLAY.map(([id, label]) => {
                const qty = farmHerbs.byStrain?.[id] || 0;
                return (
                  <span key={id}>
                    {label}: <b className={qty > 0 ? "text-emerald-300" : "text-zinc-500"}>{qty}</b>
                  </span>
                );
              })}
              <span className="ml-auto text-gold">Clean: <b>{cedi(player?.clean || 0)}</b></span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {tonics.map((t) => {
              const isSelected = activeRecipe?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`jollof-select-${t.id}`}
                  onClick={() => setSelectedRecipe(t.id)}
                  className={`btn-press text-left rounded-lg border px-2.5 py-2 transition-colors ${
                    isSelected ? tierSelectedCls(t.tier) : "border-white/10 bg-[#161D2B] hover:border-white/25"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span className={`shrink-0 rounded px-1 py-0.5 font-mono text-[8.5px] font-black uppercase ${tierBadgeCls(t.tier)}`}>
                        T{t.tier}
                      </span>
                      <span className="font-display text-[11px] font-black uppercase text-[#F4EFE1] truncate">{t.shortName}</span>
                    </span>
                    <span className="font-mono text-[9px] font-bold text-gold tabular-nums shrink-0">Stash {t.stock}</span>
                  </div>
                  <div className="mt-0.5 text-[9.5px] text-emerald-300 leading-snug">{t.effectLabel}</div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-mono text-[9px] text-zinc-400 tabular-nums">
                    <span className="flex flex-wrap items-center gap-x-1.5">
                      {t.ingredientChecks ? (
                        t.ingredientChecks.map((ing, idx) => (
                          <span key={ing.herbId} className={ing.ok ? "text-emerald-300" : "text-rose-400"}>
                            {idx > 0 ? "· " : ""}{ing.need}x {ing.label}
                          </span>
                        ))
                      ) : (
                        <span className={t.hasHerbs ? "text-emerald-300" : "text-rose-400"}>
                          {t.ingredientLabel}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      <span className={t.hasCash ? "text-gold" : "text-rose-400"}>{cedi(t.jollofCost)}</span>
                      <span className="inline-flex items-center gap-0.5 text-zinc-300"><Clock className="h-2.5 w-2.5" />{dur(t.brewTimeSec)}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Flame className="h-3.5 w-3.5 shrink-0" />
                <span>Jollof Brew Pots ({brewState.activeCount + brewState.readyCount}/{brewState.pots.length})</span>
              </span>
              {brewState.readyCount > 1 && (
                <button
                  type="button"
                  data-testid="jollof-bottle-all"
                  onClick={() => bottleBrew({ all: true })}
                  className="btn-press rounded-md border border-emerald-400/70 bg-emerald-500 px-2.5 py-1 font-mono text-[9.5px] font-black uppercase text-[#07130d] whitespace-nowrap"
                >
                  Bottle All ({brewState.readyCount})
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {brewState.pots.map((pot) => (
                <div
                  key={pot.slot}
                  data-testid={`jollof-pot-${pot.slot}`}
                  className={`rounded-lg border p-2.5 space-y-1.5 ${
                    pot.status === "ready" ? "border-emerald-400/70 bg-emerald-950/30" : pot.status === "brewing" ? "border-amber-500/45 bg-amber-950/20" : "border-white/10 bg-[#161D2B]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9.5px] font-black uppercase text-zinc-300">Pot #{pot.slot + 1}</span>
                    <span
                      className={`font-mono text-[9px] font-black uppercase tabular-nums ${
                        pot.status === "ready" ? "text-emerald-300" : pot.status === "brewing" ? "text-amber-300" : "text-zinc-500"
                      }`}
                    >
                      {pot.status === "ready" ? "Ready" : pot.status === "brewing" ? `${dur(pot.remainingSec)} left` : "Empty"}
                    </span>
                  </div>
                  {pot.status === "empty" ? (
                    <button
                      type="button"
                      disabled={!activeRecipe?.canCraft}
                      data-testid={`jollof-start-pot-${pot.slot}`}
                      onClick={() => activeRecipe && startBrew(pot.slot, activeRecipe.id)}
                      className="btn-press min-h-[36px] w-full rounded-md border border-emerald-500/60 bg-emerald-500/20 px-2.5 py-1.5 font-mono text-[10px] font-black uppercase text-emerald-200 hover:bg-emerald-500 hover:text-[#07130d] disabled:opacity-40"
                    >
                      Simmer {activeRecipe?.shortName} ({dur(activeRecipe?.brewTimeSec || 180)})
                    </button>
                  ) : (
                    <>
                      <div className="font-display text-[11px] font-black uppercase text-[#F4EFE1] truncate">
                        {pot.qty}x {pot.recipe?.shortName || "Recovery Tonic"}
                      </div>
                      <div
                        className="relative h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-[#0B0F17]"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={pot.pct}
                        data-testid={`jollof-pot-progress-${pot.slot}`}
                      >
                        <div
                          className={`relative h-full w-full origin-left overflow-hidden rounded-full ${
                            pot.status === "ready" ? "bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300 jollof-ready-glow" : "bg-gradient-to-r from-orange-600 via-amber-400 to-yellow-300"
                          }`}
                          style={{ transform: `scaleX(${pot.progress})` }}
                        >
                          {pot.status === "brewing" && (<div className="jollof-brew-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2" />)}
                        </div>
                      </div>
                      {pot.status === "ready" ? (
                        <button
                          type="button"
                          data-testid={`jollof-bottle-pot-${pot.slot}`}
                          onClick={() => bottleBrew({ slot: pot.slot })}
                          className="btn-press flex min-h-[36px] w-full items-center justify-center gap-1 rounded-md border border-emerald-400/70 bg-emerald-500 px-2.5 py-1.5 font-mono text-[10px] font-black uppercase text-[#07130d]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Bottle {pot.qty}x {pot.recipe?.shortName || "Tonic"}</span>
                        </button>
                      ) : (
                        <div className="flex items-center justify-between font-mono text-[9px] text-zinc-300 tabular-nums">
                          <span className="inline-flex items-center gap-1 text-amber-300/90"><Flame className="h-2.5 w-2.5 shrink-0" /><span>Simmering...</span></span>
                          <span>{Math.min(99.9, pot.progress * 100).toFixed(1)}%</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {stockedBuffTonics.length > 0 && (
            <div className="rounded-xl border border-amber-500/35 bg-[#111622] p-2.5 space-y-1.5" data-testid="jollof-activate-buffs">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-300">
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span>Drink Brewed Buff Tonics (Syndicate-Wide)</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {stockedBuffTonics.map((t) => (
                  <div key={`self-${t.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#161D2B] px-2.5 py-1.5">
                    <div className="min-w-0">
                      <div className="font-display text-[11px] font-black uppercase text-[#F4EFE1] truncate">
                        {t.shortName} <span className="font-mono text-[9.5px] font-bold text-gold tabular-nums">· x{t.stock}</span>
                      </div>
                      <div className="font-mono text-[9.5px] text-emerald-300 truncate">{t.timedBuff?.statLabel || t.effectLabel}</div>
                    </div>
                    <button
                      type="button"
                      data-testid={`jollof-drink-buff-${t.id}`}
                      onClick={() => activateBuffTonic(t.id, t.shortName)}
                      className={`btn-press shrink-0 rounded border px-2.5 py-1.5 font-mono text-[9.5px] font-black uppercase whitespace-nowrap ${tierActionBtnCls(t.tier)}`}
                    >
                      Drink Buff
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {totalTonicStock > 0 && (clinicPatients.length > 0 || woundedCrew.length > 0 || lowMoraleCrew.length > 0) && (
            <div className="rounded-xl border border-gold/40 bg-[#111622] p-2.5 space-y-1.5" data-testid="jollof-administer-tonics">
              <div className="font-mono text-[10px] font-black uppercase tracking-wider text-gold">Serve Bottled Tonic to Crew</div>
              {clinicPatients.map((pt: any) => {
                const maxHp = Math.max(330, Math.round(Number(pt.max_hp || 330)));
                const curHp = Math.max(0, Math.min(maxHp, Math.round(Number(pt.hp ?? maxHp))));
                return (
                  <div key={`pt-${pt.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#161D2B] px-2.5 py-1.5">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-zinc-100 truncate">{pt.name}</div>
                      <div className="font-mono text-[9.5px] text-rose-300 tabular-nums">
                        Clinic · HP {curHp}/{maxHp} · {dur(pt.release_at ? Math.max(0, Math.ceil(pt.release_at - now)) : pt.left)} left
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      {stockedTonics.map((t) => {
                        const heal = calcTonicHealAmount(t.id, curHp, maxHp);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => applyTonic(t.id, pt.id, pt.name)}
                            className={`btn-press rounded border px-2 py-1 font-mono text-[9px] font-black uppercase tabular-nums ${tierActionBtnCls(t.tier)}`}
                          >
                            {t.shortName} ({t.hpRestorePct >= 1 ? "Full" : `+${heal}`})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {woundedCrew.map((w: any) => {
                const maxHp = Math.max(330, Math.round(Number(w.max_hp || 330)));
                const curHp = Math.max(0, Math.min(maxHp, Math.round(Number(w.hp ?? maxHp))));
                return (
                  <div key={`wounded-${w.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-[#161D2B] px-2.5 py-1.5">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-zinc-100 truncate">{w.name}</div>
                      <div className="font-mono text-[9.5px] text-amber-300 tabular-nums">
                        Wounded · HP {curHp}/{maxHp}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      {stockedTonics.map((t) => {
                        const heal = calcTonicHealAmount(t.id, curHp, maxHp);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => applyTonic(t.id, w.id, w.name)}
                            className={`btn-press rounded border px-2 py-1 font-mono text-[9px] font-black uppercase tabular-nums ${tierActionBtnCls(t.tier)}`}
                          >
                            {t.shortName} (+{heal} HP)
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {lowMoraleCrew.slice(0, 4).map((c: any) => (
                <div key={`morale-${c.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#161D2B] px-2.5 py-1.5">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-zinc-100 truncate">{c.name}</div>
                    <div className="font-mono text-[9.5px] text-amber-300 tabular-nums">Morale {Math.round(c.morale ?? 85)}%</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {stockedTonics.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => applyTonic(t.id, c.id, c.name)}
                        className={`btn-press rounded border px-2 py-1 font-mono text-[9px] font-black uppercase tabular-nums ${tierActionBtnCls(t.tier)}`}
                      >
                        {t.shortName} (+{t.moraleGain})
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
                <div className="min-w-0">
                  <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-emerald-300/80">Active Buffs</div>
                  <div className="font-display text-sm font-black text-emerald-200 tabular-nums">{summary.totalBuffs}</div>
                </div>
              </div>
              <TrendingUp className="h-3.5 w-3.5 shrink-0 text-emerald-400/70" />
            </div>
            <div className={`flex items-center justify-between rounded-xl border px-3 py-2 ${summary.totalDebuffs > 0 ? "border-red-500/50 bg-red-950/30" : "border-white/10 bg-[#111622]"}`}>
              <div className="flex items-center gap-2 min-w-0">
                {summary.totalDebuffs > 0 ? (<AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />) : (<ShieldCheck className="h-4 w-4 shrink-0 text-zinc-400" />)}
                <div className="min-w-0">
                  <div className={`font-mono text-[9px] font-bold uppercase tracking-wider ${summary.totalDebuffs > 0 ? "text-red-300/85" : "text-zinc-400"}`}>Active Debuffs</div>
                  <div className={`font-display text-sm font-black tabular-nums ${summary.totalDebuffs > 0 ? "text-red-200" : "text-zinc-300"}`}>{summary.totalDebuffs}</div>
                </div>
              </div>
              <TrendingDown className={`h-3.5 w-3.5 shrink-0 ${summary.totalDebuffs > 0 ? "text-red-400/75" : "text-zinc-500"}`} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-[#0B0F17] p-1">
            {(
              [
                { id: "all", label: `All (${summary.totalBuffs + summary.totalDebuffs})` },
                { id: "buff", label: `Buffs (${summary.totalBuffs})` },
                { id: "debuff", label: `Debuffs (${summary.totalDebuffs})` },
              ] as Array<{ id: StatusFilter; label: string }>
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`btn-press rounded-md px-2 py-1.5 font-mono text-[10px] font-black uppercase transition-colors ${
                    active ? tab.id === "debuff" ? "bg-red-500 text-white" : tab.id === "buff" ? "bg-emerald-500 text-[#07130d]" : "bg-[#EA8C22] text-[#11141B]" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA8C22]">
                {filter === "buff" ? "Active Empyr Buffs" : filter === "debuff" ? "Active Penalties & Threats" : "Live Status Effects"}
              </span>
              <span className="font-mono text-[9.5px] uppercase text-zinc-400">Live Readout</span>
            </div>
            {visibleItems.length > 0 ? (
              <div className="space-y-1.5 max-h-[34dvh] overflow-y-auto pr-0.5">
                {visibleItems.map((item) => (<EffectRow key={item.id} item={item} />))}
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#161D2B] px-3 py-2.5 text-[11px] text-zinc-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  {filter === "debuff"
                    ? "All clear — no active debuffs or penalties affecting your syndicate."
                    : filter === "buff" ? "No active buffs yet. Brew herbal tonics, eat at Street Vendors, or unlock Perks." : "No active buffs or debuffs right now."}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
