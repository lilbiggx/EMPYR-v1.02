import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Calendar,
  CheckCircle2,
  Coins,
  Crosshair,
  RefreshCw,
  ShieldAlert,
  Siren,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { useGame } from "../../store/game";
import { useRunStore } from "../../stores/useRunStore";
import {
  attemptHeistExtraction,
  computeExtractionBustChance,
  createRoguelikeHeistRun,
  getUtcDailySeed,
  pushDeeperInHeist,
  rerollCurrentHeistNode,
  resolveHeistNodeChoice,
} from "../../engine/roguelikeHeist";
import { addCash, recordCash, recordHeatAudit } from "../../engine/gameEngine";
import { arrestCrewToNsawam, isHardcoreMode, releaseCrewViaBreakout } from "../../engine/hardcoreStakes";
import { hasActiveSiegeAmbush } from "../../engine/rivalThreats";
import { playCoinClink, playLockdownKlaxon, playNodeAdvanceSfx } from "../../audio/sfxEngine";
import { serverCall, serverGet } from "../../lib/server";
import { cedi } from "../../lib/fmt";
import { toast } from "../../lib/toastGate";
import EnemyCrewStrip from "./EnemyCrewStrip";
import { buildRoguelikeNodeEnemyProfile } from "../../lib/enemyLoadout";

interface DailyLeaderboardEntry {
  uid: string;
  bossName: string;
  score: number;
  nodesCleared: number;
  submittedAt?: number;
}

export default function RoguelikeHeistModal() {
  const open = useRunStore((s) => s.heistModalOpen);
  const run = useRunStore((s) => s.activeHeistRun);
  const setActiveHeistRun = useRunStore((s) => s.setActiveHeistRun);
  const closeHeistModal = useRunStore((s) => s.closeHeistModal);
  const startLockdownEscape = useRunStore((s) => s.startLockdownEscape);
  const pushFeedback = useRunStore((s) => s.pushFeedback);
  const triggerScreenShake = useRunStore((s) => s.triggerScreenShake);

  const player = useGame((s) => s.player);
  const applyV3Mutation = useGame((s) => s.applyV3Mutation);

  const todaySeed = useMemo(() => getUtcDailySeed(), []);
  const [dailyBoard, setDailyBoard] = useState<DailyLeaderboardEntry[]>([]);
  const [dailyMyBest, setDailyMyBest] = useState<DailyLeaderboardEntry | null>(null);
  const [dailyBoardLoading, setDailyBoardLoading] = useState(false);
  const [dailyBoardErr, setDailyBoardErr] = useState<string | null>(null);

  const fetchDailyLeaderboard = useCallback(async () => {
    setDailyBoardLoading(true);
    setDailyBoardErr(null);
    const res = await serverGet(`/api/daily-run/${todaySeed.utcDate}`);
    if (res?.ok) {
      setDailyBoard(Array.isArray(res.leaderboard) ? res.leaderboard : []);
      setDailyMyBest(res.myBest || null);
    } else {
      setDailyBoardErr(res?.status === 401 ? "Sign in to sync live UTC scores" : res?.error || "Offline mode");
    }
    setDailyBoardLoading(false);
  }, [todaySeed.utcDate]);

  useEffect(() => {
    if (!open) return;
    fetchDailyLeaderboard();
  }, [open, fetchDailyLeaderboard]);

  if (!open || !player || typeof document === "undefined") return null;

  const hardcoreActive = isHardcoreMode(player);

  const crewArchs = (Array.isArray(player.crew) ? player.crew : [])
    .map((c: any) => String(c?.arch || ""))
    .filter(Boolean);

  const settleExtractedPayout = (payout: number, finishedRun: NonNullable<typeof run>) => {
    const isPrisonBreak = finishedRun.mode === "prison_break";
    if (isPrisonBreak) {
      playCoinClink(3);
      pushFeedback(`PRISONER FREED: ${finishedRun.targetPrisonerName || "CREW"}`, "emerald");
    } else if (payout > 0) {
      playCoinClink(4);
      pushFeedback(`+${cedi(payout)} HEIST LOOT`, "emerald");
    }
    applyV3Mutation(
      (draft, now) => {
        if (isPrisonBreak && finishedRun.targetPrisonerCrewId) {
          releaseCrewViaBreakout(draft, finishedRun.targetPrisonerCrewId);
        } else if (payout > 0) {
          addCash(draft, "dirty", BigInt(payout));
          recordCash(draft, now, payout, "dirty", "District Heist", `${finishedRun.targetName} (${finishedRun.seedLabel})`);
        }
        const prevH = Number(draft.heat || 0);
        const addH = Math.round(finishedRun.runHeat * (isPrisonBreak ? 0.42 : 0.28));
        const nextH = Math.min(100, prevH + addH);
        draft.heat = nextH;
        recordHeatAudit(
          draft,
          now,
          nextH - prevH,
          isPrisonBreak ? "Prison Break" : "Heist",
          finishedRun.targetName,
          prevH,
          nextH,
          isPrisonBreak ? "nsawam_breakout" : "roguelike_heist"
        );
        if (!isPrisonBreak) {
          draft.v3_roguelike = {
            runsCompleted: Number(draft.v3_roguelike?.runsCompleted || 0) + 1,
            dailyBestScore: finishedRun.isDaily
              ? Math.max(Number(draft.v3_roguelike?.dailyBestScore || 0), payout)
              : Number(draft.v3_roguelike?.dailyBestScore || 0),
            lastDailyUtcDate: finishedRun.isDaily ? finishedRun.utcDate || null : draft.v3_roguelike?.lastDailyUtcDate || null,
            totalExtractedCash: Number(draft.v3_roguelike?.totalExtractedCash || 0) + payout,
          };
        }
      },
      { saveImmediate: true }
    );

    if (!isPrisonBreak && finishedRun.isDaily && finishedRun.utcDate && payout > 0) {
      serverCall(`/api/daily-run/${finishedRun.utcDate}/submit`, {
        score: payout,
        nodesCleared: finishedRun.nodes.filter((n) => n.resolved).length,
        bossName: player.name || "Obuasi Boss",
      })
        .then((res) => {
          if (res?.ok && Array.isArray(res.leaderboard)) {
            setDailyBoard(res.leaderboard);
            if (res.entry) setDailyMyBest(res.entry);
          } else {
            fetchDailyLeaderboard();
          }
        })
        .catch(() => {});
    }
  };

  const handleStart = (isDaily: boolean) => {
    const newRun = createRoguelikeHeistRun({ player, isDaily });
    setActiveHeistRun(newRun);
    playNodeAdvanceSfx(false);
  };

  const handlePickOption = (optionId: string) => {
    if (!run || run.status !== "active") return;
    const { nextRun, triggeredAutoBust, payoutGain } = resolveHeistNodeChoice(run, optionId, crewArchs);
    setActiveHeistRun(nextRun);
    if (triggeredAutoBust) {
      playLockdownKlaxon();
      triggerScreenShake();
      toast.error("Run Heat hit 100! Police cordon closed in — run the blockade!");
    } else if (nextRun.status === "extracted") {
      settleExtractedPayout(nextRun.bankedLoot, nextRun);
      toast.success(`All 5 nodes cleared! Extracted ${cedi(nextRun.bankedLoot)}!`);
    } else {
      playNodeAdvanceSfx(nextRun.runHeat >= 75);
      if (payoutGain > 0) pushFeedback(`+${cedi(payoutGain)}`, "gold");
    }
  };

  const handlePushDeeper = () => {
    if (!run || run.status !== "active") return;
    const { nextRun, triggeredAutoBust } = pushDeeperInHeist(run);
    setActiveHeistRun(nextRun);
    if (triggeredAutoBust) {
      playLockdownKlaxon();
      triggerScreenShake();
      toast.error("Pushed too deep — Auto-Bust at 100 Heat!");
    } else {
      playNodeAdvanceSfx(true);
      pushFeedback(`+45% LOOT · +18 HEAT`, "red");
    }
  };

  const handleExtractNow = () => {
    if (!run || run.status !== "active") return;
    const { nextRun, extracted, finalPayout } = attemptHeistExtraction(run);
    setActiveHeistRun(nextRun);
    if (extracted) {
      settleExtractedPayout(finalPayout, nextRun);
      toast.success(`Extracted cleanly with ${cedi(finalPayout)}!`);
    } else {
      playLockdownKlaxon();
      triggerScreenShake();
      toast.error("Extraction intercepted! Run the Blockade to keep your freedom.");
    }
  };

  const handleReroll = () => {
    if (!run || run.status !== "active" || run.perks.rerollsRemaining <= 0) return;
    const updated = rerollCurrentHeistNode(run);
    setActiveHeistRun(updated);
    playNodeAdvanceSfx(false);
  };

  const handleLaunchEscapeFromBust = () => {
    closeHeistModal();
    setActiveHeistRun(null);
    startLockdownEscape("heist_bust", Math.floor(Date.now() / 1000) + 900, 95);
  };

  const handleDismissBust = () => {
    if (run && run.status === "busted" && hardcoreActive) {
      let arrestedName: string | null = null;
      applyV3Mutation(
        (draft, now) => {
          const res = arrestCrewToNsawam(draft, now, `District Heist Bust (${run.targetName})`);
          if (res.arrestedCrew) arrestedName = res.arrestedCrew.name;
        },
        { saveImmediate: true }
      );
      if (arrestedName) {
        toast.error(`[HARDCORE] ${arrestedName} was arrested on the heist bust and sent to Nsawam Max Security (24h)!`);
      }
    }
    setActiveHeistRun(null);
  };

  const currentNode = run ? run.nodes[run.currentNodeIndex] : null;
  const bustChance = run ? computeExtractionBustChance(run.runHeat) : 0;

  return createPortal(
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-[#060910]/85 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      data-testid="roguelike-heist-modal"
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0E131D] text-zinc-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#131926] px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <Crosshair className="h-4 w-4 text-[#E74C3C] shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E74C3C]">
                {run?.mode === "prison_break" ? "NSAWAM PRISON CONVOY BREAKOUT · GH₵0 BAIL" : "5-NODE DISTRICT EXTRACTION HEIST"}
              </div>
              <h2 className="font-display text-base uppercase tracking-wide text-zinc-100 truncate">
                {run ? run.targetName : "Select Heist Contract"}
              </h2>
              {hasActiveSiegeAmbush((player as any)?.rivalRackets) && run?.mode !== "prison_break" && (
                <div className="mt-0.5 text-[10px] font-mono font-bold text-amber-300">
                  ⚠ Stage 3 Rival Siege active — expect heightened heat & ambush resistance
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={closeHeistModal}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!run ? (
            <div className="space-y-3">
              <p className="text-xs text-zinc-300 leading-relaxed">
                Push through 5 tactical nodes (<span className="text-zinc-100 font-semibold">Entry → Security → Vault → Complication → Getaway</span>).
                Extract safely while Run Heat stays at or below 74, or Push Deeper for +45% Loot Multiplier.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleStart(false)}
                  data-testid="start-district-heist-btn"
                  className="flex flex-col items-start gap-1 rounded-xl border border-[#E74C3C]/50 bg-[#E74C3C]/10 p-3.5 text-left hover:bg-[#E74C3C]/20 transition-colors"
                >
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase text-[#F87171]">
                    <Crosshair className="h-4 w-4" />
                    <span>Standard District Run</span>
                  </div>
                  <span className="text-[11px] text-zinc-400">Fresh procedural target across Accra & Obuasi.</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStart(true)}
                  data-testid="start-daily-seeded-heist-btn"
                  className="flex flex-col items-start gap-1 rounded-xl border border-[#F5A623]/50 bg-[#F5A623]/10 p-3.5 text-left hover:bg-[#F5A623]/20 transition-colors"
                >
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase text-[#F5A623]">
                    <Calendar className="h-4 w-4" />
                    <span>Daily Seeded Run (UTC)</span>
                  </div>
                  <span className="text-[11px] text-zinc-400">Same deterministic Mulberry32 seed for all players today.</span>
                </button>
              </div>

              {/* Daily Seeded Run (UTC) Live Leaderboard */}
              <div
                className="rounded-xl border border-[#F5A623]/25 bg-[#121825] p-3 space-y-2.5"
                data-testid="daily-seeded-leaderboard"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Trophy className="h-3.5 w-3.5 text-[#F5A623] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-black uppercase tracking-wide text-[#F5A623] truncate">
                        Daily Seeded Leaderboard · {todaySeed.utcDate}
                      </div>
                      <div className="font-mono text-[10px] text-zinc-400 tabular-nums">
                        Seed #{todaySeed.seed}
                        {dailyMyBest ? ` · Your Best: ${cedi(dailyMyBest.score)}` : ""}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={fetchDailyLeaderboard}
                    disabled={dailyBoardLoading}
                    aria-label="Refresh Daily Leaderboard"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/5 text-zinc-300 hover:border-[#F5A623]/50 hover:text-[#F5A623] disabled:opacity-40"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${dailyBoardLoading ? "animate-spin" : ""}`} />
                  </button>
                </div>

                {dailyBoardLoading && dailyBoard.length === 0 ? (
                  <div className="py-3 text-center text-[11px] text-zinc-400">Loading today&apos;s UTC board...</div>
                ) : dailyBoard.length > 0 ? (
                  <div className="space-y-1">
                    {dailyBoard.slice(0, 5).map((entry, idx) => {
                      const isMe = dailyMyBest && entry.uid === dailyMyBest.uid;
                      return (
                        <div
                          key={`${entry.uid}_${idx}`}
                          className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs ${
                            isMe
                              ? "border-[#F5A623]/50 bg-[#F5A623]/10 text-amber-100"
                              : "border-white/5 bg-[#0B0F18] text-zinc-200"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`font-mono text-[11px] font-black tabular-nums w-5 shrink-0 ${
                                idx === 0 ? "text-[#F5A623]" : idx === 1 ? "text-zinc-300" : idx === 2 ? "text-amber-600" : "text-zinc-500"
                              }`}
                            >
                              #{idx + 1}
                            </span>
                            <span className="font-bold truncate">{entry.bossName}</span>
                            <span className="font-mono text-[10px] text-zinc-400 shrink-0 tabular-nums">
                              {entry.nodesCleared}/5
                            </span>
                          </div>
                          <span className="font-mono text-xs font-black text-emerald-400 shrink-0 tabular-nums">
                            {cedi(entry.score)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-md border border-white/5 bg-[#0B0F18] px-3 py-2 text-center text-[11px] text-zinc-400">
                    {dailyBoardErr
                      ? dailyBoardErr
                      : "No scores submitted for today's UTC seed yet — launch the Daily Run to claim #1."}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* 5-Node Stepper */}
              <div className="grid grid-cols-5 gap-1.5">
                {run.nodes.map((n, idx) => {
                  const isActive = idx === run.currentNodeIndex && run.status === "active";
                  return (
                    <div
                      key={n.kind}
                      className={`rounded-md border px-2 py-1.5 text-center ${
                        n.resolved
                          ? "border-emerald-500/50 bg-emerald-950/30 text-emerald-300"
                          : isActive
                            ? "border-[#F5A623] bg-[#F5A623]/15 text-[#F5A623]"
                            : "border-white/10 bg-white/[0.02] text-zinc-500"
                      }`}
                    >
                      <div className="font-mono text-[9px] font-bold uppercase">{idx + 1}/5</div>
                      <div className="text-[10px] font-black uppercase truncate">{n.kind}</div>
                    </div>
                  );
                })}
              </div>

              {/* Run Telemetry */}
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-[#131926] p-3">
                <div>
                  <div className="text-[10px] font-mono uppercase text-zinc-400">Banked Loot</div>
                  <div className="font-mono text-sm font-black text-emerald-400 tabular-nums">{cedi(run.bankedLoot)}</div>
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase text-zinc-400">Multiplier</div>
                  <div className="font-mono text-sm font-black text-[#F5A623] tabular-nums">{run.lootMultiplier.toFixed(2)}x</div>
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase text-zinc-400">Run Heat</div>
                  <div
                    className={`font-mono text-sm font-black tabular-nums ${
                      run.runHeat >= 75 ? "text-rose-400" : "text-zinc-100"
                    }`}
                  >
                    {run.runHeat}/100 · {bustChance}% bust
                  </div>
                </div>
              </div>

              {/* Active Node Choices */}
              {run.status === "active" && currentNode && (
                <div className="space-y-3 rounded-xl border border-white/10 bg-[#121825] p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-mono uppercase text-[#F5A623]">
                        Node {currentNode.index + 1}: {currentNode.kind.toUpperCase()} · {run.district}
                      </div>
                      <h3 className="text-sm font-black text-zinc-100">{currentNode.title}</h3>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-emerald-400 tabular-nums shrink-0">
                      ~{cedi(Math.round(currentNode.baseReward * run.lootMultiplier))}
                    </span>
                  </div>

                  <EnemyCrewStrip profile={buildRoguelikeNodeEnemyProfile(run, currentNode)} compact />

                  {run.perks.intelPeekUnlocked && (
                    <div className="rounded-md bg-sky-950/40 border border-sky-500/30 px-2.5 py-1.5 text-[11px] text-sky-300">
                      <span className="font-bold uppercase">Hacker Intel:</span> {currentNode.intelHint}
                    </div>
                  )}

                  <div className="space-y-2">
                    {currentNode.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handlePickOption(opt.id)}
                        data-testid={`heist-opt-${opt.id}`}
                        className="w-full rounded-lg border border-white/12 bg-white/[0.03] px-3 py-2.5 text-left hover:border-[#F5A623] hover:bg-white/[0.06] transition-colors flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-black text-zinc-100">{opt.label}</div>
                          <div className="text-[11px] text-zinc-400">{opt.detail}</div>
                        </div>
                        <div className="text-right font-mono text-[10px] shrink-0 tabular-nums">
                          <div className="text-emerald-400 font-bold">{Math.round(opt.successChance * 100)}% odds</div>
                          <div className="text-rose-400">+{opt.heatDelta} Heat</div>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Push Deeper / Reroll / Extract Controls */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={handlePushDeeper}
                      data-testid="heist-push-deeper-btn"
                      className="flex-1 min-w-[120px] flex items-center justify-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/15 py-2 px-2.5 text-[11px] font-black uppercase text-rose-300 hover:bg-rose-500/25 whitespace-nowrap"
                    >
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>Push Deeper (+45%)</span>
                    </button>
                    <button
                      type="button"
                      disabled={run.perks.rerollsRemaining <= 0}
                      onClick={handleReroll}
                      className="flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 py-2 px-2.5 text-[11px] font-bold uppercase text-zinc-200 disabled:opacity-40 whitespace-nowrap"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Reroll ({run.perks.rerollsRemaining})</span>
                    </button>
                    <button
                      type="button"
                      disabled={run.bankedLoot <= 0}
                      onClick={handleExtractNow}
                      data-testid="heist-extract-now-btn"
                      className="flex-1 min-w-[120px] flex items-center justify-center gap-1 rounded-lg bg-[#2ECC71] py-2 px-2.5 text-[11px] font-black uppercase text-[#07150D] disabled:opacity-40 whitespace-nowrap"
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span>Extract ({bustChance}% Bust)</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Run Completed / Busted State */}
              {run.status !== "active" && (
                <div className="rounded-xl border border-white/15 bg-[#131A27] p-4 text-center space-y-3">
                  {run.status === "extracted" ? (
                    <>
                      <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
                      <h3 className="font-display text-lg uppercase text-emerald-400">
                        Extraction Complete · {cedi(run.bankedLoot)}
                      </h3>
                      <p className="text-xs text-zinc-300">Dirty cash secured in your ledger. Seed: {run.seedLabel}</p>
                      <button
                        type="button"
                        onClick={() => setActiveHeistRun(null)}
                        className="w-full rounded-lg bg-[#F5A623] py-2.5 text-xs font-black uppercase text-[#0B0E14]"
                      >
                        New Contract
                      </button>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="mx-auto h-8 w-8 text-rose-400" />
                      <h3 className="font-display text-lg uppercase text-rose-400">Police Cordon Closed In!</h3>
                      <p className="text-xs text-zinc-300">
                        Your heist run busted at {run.runHeat} Heat. Run the 60s 3D Blockade Escape now to avoid lockup!
                      </p>
                      {hardcoreActive && (
                        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-[11px] font-bold text-rose-200">
                          HARDCORE STAKES: Accepting arrest sends your lead crew member to Nsawam Max Security Prison (24h). Run the Blockade to escape!
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleLaunchEscapeFromBust}
                          data-testid="heist-bust-run-blockade-btn"
                          className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-[#E74C3C] py-2.5 text-xs font-black uppercase text-white"
                        >
                          <Siren className="h-4 w-4" />
                          <span>Run the Blockade (3D)</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDismissBust}
                          data-testid="heist-bust-dismiss-btn"
                          className="rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-bold uppercase text-zinc-300"
                        >
                          {hardcoreActive ? "Accept Bust" : "Dismiss"}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Compact Run Log */}
              <div className="rounded-lg border border-white/10 bg-[#0A0E16] p-2.5 space-y-1">
                <div className="text-[10px] font-mono uppercase text-zinc-500">Operation Telemetry · {run.seedLabel}</div>
                {run.log.slice(0, 4).map((line, i) => (
                  <div key={i} className="text-[11px] text-zinc-300 leading-snug">
                    {line}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
