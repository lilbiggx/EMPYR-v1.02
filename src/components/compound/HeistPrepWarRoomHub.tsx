import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Crosshair,
  FileText,
  Glasses,
  Lock,
  Plus,
  RotateCcw,
  Sparkles,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import { cedi, dur } from "../../lib/fmt";
import { useGamePick } from "../../store/game";
import { getHeistPrepStatus, HEIST_PREP_TIER_SUCCESS } from "../../engine/gameEngine";
import { toast } from "../../lib/toastGate";
import { playClick } from "../../lib/sound";
import { triggerHaptic } from "../../lib/haptics";
import { Portrait } from "../game/v9";

type PrepSection = "tables" | "upgrades";

function oddsTone(pct: number): string {
  if (pct >= 85) return "text-emerald-300";
  if (pct >= 70) return "text-amber-300";
  return "text-rose-300";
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

export default function HeistPrepWarRoomHub({
  player,
  config,
  now,
  onOpenHeists,
  onOpenRecruit,
}: {
  player: any;
  config: any;
  now: number;
  onOpenHeists: () => void;
  onOpenRecruit: () => void;
}) {
  const { act } = useGamePick("act");
  const [section, setSection] = useState<PrepSection>("tables");
  const [pickedInfId, setPickedInfId] = useState<string>("");
  const safeNow = Number.isFinite(now) ? now : Date.now() / 1000;

  const hasActivePrep = useMemo(() => {
    const tables = Array.isArray(player?.heist_prep?.tables) ? player.heist_prep.tables : [];
    return tables.some((t: any) => t?.crewId && Number(t.end || 0) > safeNow);
  }, [player?.heist_prep?.tables, safeNow]);

  const smoothNow = useSmoothNow(safeNow, section === "tables" && hasActivePrep);
  const status = useMemo(() => getHeistPrepStatus(player, smoothNow), [player, smoothNow]);

  const availableInfiltrators = useMemo(
    () => status.infiltrators.filter((inf) => inf.isAvailable),
    [status.infiltrators]
  );

  const selectedInfiltrator = useMemo(() => {
    const exact = availableInfiltrators.find((inf) => inf.id === pickedInfId);
    return exact || availableInfiltrators[0] || null;
  }, [availableInfiltrators, pickedInfId]);

  const pendingPlans = status.activeCount + status.readyCount;
  const storageFull = status.plans + pendingPlans >= status.maxPlans;
  const canAffordFee = Number(player?.dirty || 0) >= status.planCostDirty;
  const canAffordNextTable = status.nextTableCost !== null && Number(player?.clean || 0) >= status.nextTableCost;

  const handleStartTable = (slot: number) => {
    if (!selectedInfiltrator) {
      toast.error("Assign a free Infiltrator to draft a Heist Plan.");
      return;
    }
    act(
      "heist_prep_start",
      { slot, crewId: selectedInfiltrator.id },
      {
        onResult: (r: any) => {
          playClick("confirm");
          triggerHaptic("confirm");
          toast.success(`${selectedInfiltrator.name} started +1 Heist Plan (T${r.tier} · ${r.successPct}% · ${dur(r.durSec)}).`);
        },
      }
    );
  };

  const handleClaim = (payload: { slot?: number; all?: boolean }) => {
    act("heist_prep_claim", payload, {
      onResult: (r: any) => {
        const gained = Number(r?.total || 0);
        const failed = Number(r?.failed || 0);
        if (gained > 0 && failed === 0) {
          playClick("cash");
          triggerHaptic("confirm");
          toast.success(`Collected +${gained} Heist Plan${gained > 1 ? "s" : ""} (${r.plans}/${r.maxPlans} stored).`);
        } else if (gained > 0 && failed > 0) {
          playClick("confirm");
          triggerHaptic("confirm");
          toast.info(`+${gained} Plan${gained > 1 ? "s" : ""} secured, ${failed} failed (${r.plans}/${r.maxPlans} stored).`);
        } else if (failed > 0) {
          playClick("tap");
          toast.error(`${failed > 1 ? `${failed} plans` : "Plan"} compromised — 0 plans gained.`);
        }
      },
    });
  };

  const handleCancel = (slot: number) => {
    act("heist_prep_cancel", { slot }, {
      onResult: () => {
        playClick("tap");
        toast.info(`Recalled Infiltrator from War Table #${slot + 1}.`);
      },
    });
  };

  const handleBuyTable = () => {
    act("heist_prep_buy_table", {}, {
      onResult: (r: any) => {
        playClick("confirm");
        triggerHaptic("confirm");
        toast.success(`Unlocked War Table #${r.tables}!`);
      },
    });
  };

  const handleUpgrade = (upId: string) => {
    act("heist_prep_upgrade", { upId }, {
      onResult: (r: any) => {
        playClick("confirm");
        triggerHaptic("confirm");
        toast.success(`Upgraded War Room to LV ${r.level}!`);
      },
    });
  };

  return (
    <div className="space-y-2.5" data-testid="heist-prep-hub">
      <div className="rounded-xl border border-amber-500/35 bg-[#111622] p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-500/15 text-amber-300">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-xs font-black uppercase tracking-wide text-[#F4EFE1]">
                Heist Prep · War Table
              </div>
              <div className="font-mono text-[9.5px] text-zinc-400">
                Allocate an Infiltrator to forge blueprints (+1 Plan each)
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              data-testid="heist-prep-plan-count"
              className={`rounded-md border px-2 py-1 font-mono text-[10px] font-black uppercase tabular-nums ${
                status.plans > 0
                  ? "border-emerald-400/55 bg-emerald-500/15 text-emerald-300"
                  : "border-amber-500/45 bg-amber-500/15 text-amber-300"
              }`}
            >
              Plans: {status.plans}/{status.maxPlans}
            </span>
            <button
              type="button"
              onClick={onOpenHeists}
              className="btn-press inline-flex items-center gap-1 rounded-md border border-[#EA8C22]/70 bg-[#EA8C22] px-2.5 py-1 font-mono text-[10px] font-black uppercase text-[#11141B] hover:bg-[#f59e0b]"
            >
              <Crosshair className="h-3 w-3 shrink-0" />
              <span>Heists</span>
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-white/10 pt-1.5 font-mono text-[9.5px] text-zinc-300">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded border border-white/10 bg-[#0B0F17] px-1.5 py-0.5 tabular-nums">
              T1–2: <b className="text-emerald-300">1 Plan</b>
            </span>
            <span className="rounded border border-white/10 bg-[#0B0F17] px-1.5 py-0.5 tabular-nums">
              T3–5: <b className="text-amber-300">2 Plans</b>
            </span>
            <span className="rounded border border-white/10 bg-[#0B0F17] px-1.5 py-0.5 tabular-nums">
              T6–8: <b className="text-rose-300">3 Plans</b>
            </span>
          </div>
          <span className="text-gold tabular-nums">
            Fee: <b>{cedi(status.planCostDirty)}</b> dirty
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/5 pt-1.5 font-mono text-[9px] text-zinc-400 tabular-nums">
          <span className="uppercase tracking-wider text-zinc-500">Plan Odds:</span>
          {[1, 2, 3, 4].map((tier) => {
            const pct = HEIST_PREP_TIER_SUCCESS[tier];
            return (
              <span key={tier} className="rounded border border-white/10 bg-[#0B0F17] px-1.5 py-0.5">
                T{tier} <b className={oddsTone(pct)}>{pct}%</b>
              </span>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#0B0F17] p-1">
        <button
          type="button"
          data-testid="heist-prep-tab-tables"
          onClick={() => setSection("tables")}
          className={`btn-press flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-mono text-[10px] font-black uppercase transition-colors ${
            section === "tables" ? "bg-[#EA8C22] text-[#11141B]" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
          }`}
        >
          <FileText className="h-3.5 w-3.5 shrink-0" />
          <span>
            War Tables {status.readyCount > 0 ? `(${status.readyCount} Ready)` : `(${status.tableCount}/${status.maxTables})`}
          </span>
        </button>
        <button
          type="button"
          data-testid="heist-prep-tab-upgrades"
          onClick={() => setSection("upgrades")}
          className={`btn-press flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-mono text-[10px] font-black uppercase transition-colors ${
            section === "upgrades" ? "bg-emerald-500 text-[#07130d]" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
          }`}
        >
          <Wrench className="h-3.5 w-3.5 shrink-0" />
          <span>Upgrades</span>
        </button>
      </div>

      {section === "tables" ? (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Glasses className="h-3.5 w-3.5 shrink-0" />
                <span>Infiltrators ({availableInfiltrators.length}/{status.infiltrators.length} Free)</span>
              </span>
              {status.infiltrators.length === 0 && (
                <button
                  type="button"
                  onClick={onOpenRecruit}
                  className="btn-press rounded-md border border-amber-400/60 bg-amber-500/15 px-2 py-0.5 font-mono text-[9.5px] font-black uppercase text-amber-300 hover:bg-amber-500 hover:text-[#11141B]"
                >
                  Hire Infiltrator
                </button>
              )}
            </div>
            {status.infiltrators.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {status.infiltrators.map((inf) => {
                  const isPicked = selectedInfiltrator?.id === inf.id;
                  return (
                    <button
                      key={inf.id}
                      type="button"
                      disabled={!inf.isAvailable}
                      data-testid={`heist-prep-inf-${inf.id}`}
                      onClick={() => setPickedInfId(inf.id)}
                      className={`btn-press flex items-center gap-2 rounded-lg border p-1.5 pr-2.5 text-left transition-colors ${
                        !inf.isAvailable
                          ? "border-white/10 bg-[#0D121C] opacity-55 cursor-not-allowed"
                          : isPicked
                          ? "border-amber-400 bg-amber-500/20 text-[#F4EFE1]"
                          : "border-white/12 bg-[#161D2B] text-zinc-200 hover:border-amber-400/60"
                      }`}
                    >
                      <div className="relative shrink-0">
                        <Portrait
                          crew={inf.crew}
                          player={player}
                          config={config}
                          gender={inf.crew?.look?.gender || inf.crew?.gender}
                          size={30}
                          className="!rounded-[4px] !border !border-[#16181D] !shadow-none !bg-[#1A1E26]"
                        />
                        <span className="absolute -bottom-1 -right-1 rounded-[3px] border border-[#16181D] bg-[#0B0F17] px-0.5 font-mono text-[7.5px] font-black leading-tight text-[#EA8C22]">
                          T{inf.tier}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="font-display text-[11px] font-bold leading-tight truncate max-w-[90px]">
                            {inf.name}
                          </span>
                          <span className={`font-mono text-[8.5px] font-black tabular-nums ${oddsTone(inf.successPct)}`}>
                            {inf.successPct}%
                          </span>
                        </div>
                        <div className="font-mono text-[9px] tabular-nums text-zinc-400">
                          {inf.isAvailable ? (
                            <span className="text-zinc-300">L{inf.lvl} · STL {inf.stealth} · {dur(inf.estDurSec)}</span>
                          ) : (
                            <span className="text-amber-300">{inf.busyReason}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-amber-500/40 bg-amber-950/20 px-3 py-2 text-[11px] text-amber-200">
                <div className="flex items-center gap-2 min-w-0">
                  <Users className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>You need an Infiltrator to draft Heist Plans.</span>
                </div>
                <button
                  type="button"
                  onClick={onOpenRecruit}
                  className="btn-press shrink-0 rounded border border-amber-400 bg-amber-500 px-2 py-1 font-mono text-[9.5px] font-black uppercase text-[#11141B]"
                >
                  Recruit
                </button>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                <Zap className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>Planning Tables ({status.activeCount + status.readyCount}/{status.tableCount} Active)</span>
              </span>
              {status.readyCount > 1 && (
                <button
                  type="button"
                  data-testid="heist-prep-claim-all"
                  onClick={() => handleClaim({ all: true })}
                  className="btn-press rounded-md border border-emerald-400/70 bg-emerald-500 px-2 py-1 font-mono text-[9.5px] font-black uppercase text-[#07130d]"
                >
                  Collect All (+{status.readyCount})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {status.tables.map((t) => (
                <div
                  key={t.slot}
                  data-testid={`heist-prep-table-${t.slot}`}
                  className={`rounded-lg border p-2.5 space-y-2 ${
                    t.status === "ready"
                      ? "border-emerald-400/70 bg-emerald-950/30"
                      : t.status === "planning"
                      ? "border-amber-500/45 bg-amber-950/20"
                      : "border-white/10 bg-[#161D2B]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9.5px] font-black uppercase text-zinc-200">
                      War Table #{t.slot + 1}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[8.5px] font-black uppercase tabular-nums ${
                        t.status === "ready"
                          ? "bg-emerald-500/25 text-emerald-200"
                          : t.status === "planning"
                          ? "bg-amber-500/20 text-amber-200"
                          : "bg-white/5 text-zinc-400"
                      }`}
                    >
                      {t.status === "ready" ? "+1 Plan Ready" : t.status === "planning" ? `${dur(t.remainingSec)} left` : "Idle"}
                    </span>
                  </div>

                  {t.status === "empty" ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[9.5px] text-zinc-400 tabular-nums">
                        <span>
                          Yield: <b className="text-emerald-300">+1</b>
                          {selectedInfiltrator ? (
                            <>
                              {" · "}Odds: <b className={oddsTone(selectedInfiltrator.successPct)}>{selectedInfiltrator.successPct}%</b>
                            </>
                          ) : null}
                        </span>
                        <span className={canAffordFee ? "text-gold" : "text-rose-400"}>{cedi(status.planCostDirty)}</span>
                      </div>
                      <button
                        type="button"
                        disabled={!selectedInfiltrator || !canAffordFee || storageFull}
                        data-testid={`heist-prep-start-${t.slot}`}
                        onClick={() => handleStartTable(t.slot)}
                        className="btn-press w-full rounded-md border border-amber-400/60 bg-amber-500/20 px-2.5 py-1.5 font-mono text-[10px] font-black uppercase text-amber-200 hover:bg-[#EA8C22] hover:text-[#11141B] disabled:opacity-40"
                      >
                        {storageFull
                          ? `Dossiers Full (${status.plans}/${status.maxPlans})`
                          : !selectedInfiltrator
                          ? "Need Free Infiltrator"
                          : !canAffordFee
                          ? `Need ${cedi(status.planCostDirty)} Dirty`
                          : `Assign ${selectedInfiltrator.name.split(" ")[0]} (${selectedInfiltrator.successPct}% · ${dur(selectedInfiltrator.estDurSec)})`}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-display text-[11px] font-black uppercase text-[#F4EFE1] truncate">
                          {t.crewName || "Infiltrator"} ·{" "}
                          <span className={`font-mono text-[10px] tabular-nums ${oddsTone(t.successPct || 55)}`}>
                            T{t.tier || 1} {t.successPct || 55}%
                          </span>
                        </div>
                        {t.status === "planning" && (
                          <button
                            type="button"
                            onClick={() => handleCancel(t.slot)}
                            title="Recall Infiltrator"
                            className="btn-press inline-flex items-center gap-0.5 rounded border border-white/10 bg-[#0B0F17] px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase text-zinc-400 hover:border-rose-400/50 hover:text-rose-300"
                          >
                            <RotateCcw className="h-2.5 w-2.5" />
                            <span>Recall</span>
                          </button>
                        )}
                      </div>
                      <div
                        className="relative h-2 w-full overflow-hidden rounded-full border border-white/10 bg-[#0B0F17]"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={t.pct}
                      >
                        <div
                          className={`h-full w-full origin-left rounded-full ${
                            t.status === "ready"
                              ? "bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300"
                              : "bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300"
                          }`}
                          style={{ transform: `scaleX(${t.progress})` }}
                        />
                      </div>
                      {t.status === "ready" ? (
                        <button
                          type="button"
                          data-testid={`heist-prep-claim-${t.slot}`}
                          onClick={() => handleClaim({ slot: t.slot })}
                          className="btn-press flex w-full items-center justify-center gap-1 rounded-md border border-emerald-400/70 bg-emerald-500 px-2.5 py-1.5 font-mono text-[10px] font-black uppercase text-[#07130d]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Resolve Plan ({t.successPct || 55}%)</span>
                        </button>
                      ) : (
                        <div className="flex items-center justify-between font-mono text-[9px] text-zinc-300 tabular-nums">
                          <span className="inline-flex items-center gap-1 text-amber-300/90">
                            <Clock className="h-2.5 w-2.5 shrink-0" />
                            <span>Mapping target routes...</span>
                          </span>
                          <span>{Math.min(99.9, t.progress * 100).toFixed(1)}%</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}

              {status.nextTableCost !== null && (
                <button
                  type="button"
                  disabled={!canAffordNextTable}
                  data-testid="heist-prep-buy-table"
                  onClick={handleBuyTable}
                  className="btn-press flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-amber-500/45 bg-[#0D1320] p-3 text-center transition-colors hover:border-amber-400 hover:bg-amber-950/20 disabled:opacity-45"
                >
                  <div className="flex items-center gap-1 font-display text-[11px] font-black uppercase text-amber-300">
                    {canAffordNextTable ? <Plus className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    <span>Unlock Table #{status.tableCount + 1}</span>
                  </div>
                  <div className="font-mono text-[9.5px] text-zinc-400 tabular-nums">
                    {cedi(status.nextTableCost)} clean · Parallel Planning
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>War Table Upgrades</span>
            </span>
            <span className="font-mono text-[9.5px] text-gold tabular-nums">
              Clean: <b>{cedi(player?.clean || 0)}</b>
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {status.upgrades.map((up) => {
              const affordable = !up.maxed && Number(player?.clean || 0) >= up.cost;
              return (
                <div
                  key={up.id}
                  data-testid={`heist-prep-up-${up.id}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#161D2B] px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-[11.5px] font-black uppercase text-[#F4EFE1] truncate">
                        {up.name}
                      </span>
                      <span className="rounded border border-amber-400/35 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[8.5px] font-black text-amber-300 tabular-nums">
                        LV {up.level}/{up.max}
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">{up.desc}</div>
                  </div>
                  <button
                    type="button"
                    disabled={up.maxed || !affordable}
                    onClick={() => handleUpgrade(up.id)}
                    className="btn-press shrink-0 rounded-md border border-emerald-400/60 bg-emerald-500/20 px-2.5 py-1.5 font-mono text-[9.5px] font-black uppercase text-emerald-200 hover:bg-emerald-500 hover:text-[#07130d] disabled:opacity-40 tabular-nums"
                  >
                    {up.maxed ? "Maxed" : cedi(up.cost)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
