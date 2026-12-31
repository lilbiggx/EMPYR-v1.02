import React, { Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Car, ShieldAlert, EyeOff, Cpu, Package, Play, Trophy, Users, X, Zap } from "lucide-react";
import { CrewTypeIcon } from "./CrewTypeIcon";
import { useGame, type ActiveBuff, type CrewArchetype } from "../../store/game";
import { getCombinedStashSummary, type CrewMember } from "../../engine/gameEngine";
import { toast } from "../../lib/toastGate";
import { cedi } from "../../lib/fmt";
import { lazyWithRetry } from "../../lib/lazyWithRetry";
import SmugglingMiniGameModal from "./SmugglingMiniGameModal";
import {
  readMiniGameRecord,
  recordMiniGameRun,
  RECORDS_UPDATED_EVENT,
  type MiniGameId,
  type MiniGameRecord,
} from "./minigames/miniGameShared";

const CarChaseModal = lazyWithRetry(() => import("./CarChaseModal"));

export type CrewOpId = "car_chase" | "street_shakedown" | "stealth_drop" | "signal_hack";

interface CrewOpDef {
  id: CrewOpId;
  title: string;
  archetype: CrewArchetype;
  statKey: "wheels" | "muscle" | "stealth" | "brains";
  statLabel: string;
  summary: string;
  buffId: ActiveBuff["id"];
  buffLabel: string;
  buffDurationMs: number;
  icon: React.ComponentType<{ className?: string }>;
}

const CREW_OPS: readonly CrewOpDef[] = [
  {
    id: "car_chase",
    title: "3D Accra Car Chase",
    archetype: "Driver",
    statKey: "wheels",
    statLabel: "Wheels",
    summary: "Outrun Obuasi patrol cruisers in your owned luxury fleet for dirty cash & Getaway Buffer.",
    buffId: "getaway_buffer",
    buffLabel: "Getaway Buffer",
    buffDurationMs: 15 * 60 * 1000,
    icon: Car,
  },
  {
    id: "street_shakedown",
    title: "District Shakedown",
    archetype: "Enforcer",
    statKey: "muscle",
    statLabel: "Muscle",
    summary: "Press rival street corners to collect protection tribute & activate Raid Deterrence.",
    buffId: "raid_deterrence",
    buffLabel: "Raid Deterrence",
    buffDurationMs: 15 * 60 * 1000,
    icon: ShieldAlert,
  },
  {
    id: "stealth_drop",
    title: "Ghost Drop Run",
    archetype: "Infiltrator",
    statKey: "stealth",
    statLabel: "Stealth",
    summary: "Slip past checkpoints to deliver high-margin packs & trigger 2x Street Hustle.",
    buffId: "street_hustle_2x",
    buffLabel: "2x Street Hustle",
    buffDurationMs: 10 * 60 * 1000,
    icon: EyeOff,
  },
  {
    id: "signal_hack",
    title: "Cell Tower Scramble",
    archetype: "Hacker",
    statKey: "brains",
    statLabel: "Brains",
    summary: "Scramble CID wiretaps, skim mobile-money floats & trigger Gear Overclock.",
    buffId: "gear_overclock",
    buffLabel: "Gear Overclock",
    buffDurationMs: 15 * 60 * 1000,
    icon: Cpu,
  },
];

function QuickTacticalOpModal({
  op,
  crew,
  playerLevel,
  onClose,
  onComplete,
}: {
  op: CrewOpDef;
  crew: CrewMember;
  playerLevel: number;
  onClose: () => void;
  onComplete: (res: { cash: number; score: number; won: boolean }) => void;
}) {
  const [phase, setPhase] = useState<"ready" | "running" | "done">("ready");
  const [cursor, setCursor] = useState(50);
  const [hits, setHits] = useState(0);
  const [round, setRound] = useState(1);
  const totalRounds = 3;
  const crewStat = Math.max(10, Number(crew?.[op.statKey] || 20));
  const targetHalfWidth = Math.min(22, 11 + Math.floor(crewStat / 12));

  useEffect(() => {
    if (phase !== "running") return;
    let frame = 0;
    let start = performance.now();
    const speed = 1.65 + round * 0.35;
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const val = 50 + Math.sin(t * speed * Math.PI) * 44;
      setCursor(val);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, round]);

  const handleLock = () => {
    if (phase !== "running") return;
    const hit = Math.abs(cursor - 50) <= targetHalfWidth;
    const nextHits = hits + (hit ? 1 : 0);
    setHits(nextHits);
    if (round >= totalRounds) {
      setPhase("done");
      const won = nextHits >= 2;
      const baseCash = (1200 + playerLevel * 450 + crewStat * 35) * (0.4 + nextHits * 0.45);
      const cash = Math.round(baseCash);
      const score = nextHits * 350 + crewStat * 5;
      onComplete({ cash, score, won });
    } else {
      setRound((r) => r + 1);
    }
  };

  const modal = (
    <div className="fixed inset-0 z-[145] flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-sm rounded-[6px] border-2 border-[#16181D] bg-surface p-4 text-zinc-100 shadow-[4px_4px_0_#16181D] space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-gold">{op.archetype} Op · {crew.name}</div>
            <h3 className="font-display text-base font-black uppercase text-white">{op.title}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded border border-zinc-700 p-1 text-zinc-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-zinc-300">{op.summary}</p>

        <div className="rounded border border-zinc-800 bg-canvas p-3 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-zinc-400">Round {Math.min(round, totalRounds)}/{totalRounds}</span>
            <span className="text-gold font-bold">Hits: {hits}/{totalRounds}</span>
          </div>
          <div className="relative h-7 w-full overflow-hidden rounded border border-zinc-700 bg-zinc-950">
            <div
              className="absolute top-0 bottom-0 bg-emerald-500/35 border-x border-emerald-400"
              style={{ left: `${50 - targetHalfWidth}%`, width: `${targetHalfWidth * 2}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-1.5 bg-amber-400 shadow-[0_0_8px_#f59e0b]"
              style={{ left: `calc(${cursor}% - 3px)` }}
            />
          </div>
          <div className="text-[10px] font-mono text-zinc-400 text-center">
            Tap LOCK when the gold bar enters the green sweet spot ({op.statLabel} {crewStat} widens target).
          </div>
        </div>

        {phase === "ready" ? (
          <button
            type="button"
            onClick={() => setPhase("running")}
            className="btn-press w-full rounded border-2 border-[#16181D] bg-gold py-2.5 font-display text-xs font-black uppercase tracking-wider text-[#16181D]"
          >
            Start Operation
          </button>
        ) : phase === "running" ? (
          <button
            type="button"
            onClick={handleLock}
            className="btn-press w-full rounded border-2 border-[#16181D] bg-emerald-500 py-3 font-display text-sm font-black uppercase tracking-wider text-zinc-950"
          >
            LOCK SIGNAL ({round}/{totalRounds})
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="btn-press w-full rounded border-2 border-[#16181D] bg-zinc-800 py-2.5 font-display text-xs font-black uppercase tracking-wider text-white"
          >
            Done
          </button>
        )}
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modal, document.body) : modal;
}

export function HustleOpsGrid({ compact = false }: { compact?: boolean }) {
  const player = useGame((s) => s.player);
  const claimMiniGameReward = useGame((s) => s.claimMiniGameReward);
  const activeBuffs = useGame((s) => s.activeBuffs);
  const [activeOp, setActiveOp] = useState<{ op: CrewOpDef; crew: CrewMember } | null>(null);
  const [smuggleOpen, setSmuggleOpen] = useState(false);
  const [recordsTick, setRecordsTick] = useState(0);

  useEffect(() => {
    const onUpdate = () => setRecordsTick((t) => t + 1);
    window.addEventListener(RECORDS_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(RECORDS_UPDATED_EVENT, onUpdate);
  }, []);

  const crewList: CrewMember[] = Array.isArray(player?.crew) ? player.crew : [];
  const stashSummary = player ? getCombinedStashSummary(player) : { totalCount: 0, totalValue: 0 };

  const pickBestCrew = (op: CrewOpDef): CrewMember | null => {
    const nowSec = Math.floor(Date.now() / 1000);
    const ready = crewList.filter((c) => !c.injury && Number(c.injured_until || 0) <= nowSec && c.status !== "kidnapped");
    if (ready.length === 0) return null;
    const archMatch = ready.filter((c) => String(c.arch || "").toLowerCase() === op.archetype.toLowerCase());
    const pool = archMatch.length > 0 ? archMatch : ready;
    return [...pool].sort((a, b) => Number(b[op.statKey] || 0) - Number(a[op.statKey] || 0))[0] || null;
  };

  const handleLaunch = (op: CrewOpDef) => {
    const chosen = pickBestCrew(op);
    if (!chosen) {
      toast.error("Recruit or heal at least one crew member to run street ops.");
      return;
    }
    setActiveOp({ op, crew: chosen });
  };

  const finishOp = (op: CrewOpDef, crewId: string, cash: number, score: number, won: boolean) => {
    recordMiniGameRun(op.id as MiniGameId, { score, cashEarned: cash, won });
    claimMiniGameReward({
      crewId,
      archetype: op.archetype,
      dirtyCash: Math.max(0, Math.round(cash)),
      score: Math.max(0, Math.round(score)),
      buff: won
        ? {
            id: op.buffId,
            label: op.buffLabel,
            expiresAt: Date.now() + op.buffDurationMs,
          }
        : undefined,
    });
    if (won) {
      toast.success(`${op.title} complete: +${cedi(cash)} dirty & ${op.buffLabel} active!`);
    } else {
      toast.info(`${op.title} netted ${cedi(cash)} dirty cash.`);
    }
  };

  return (
    <div className="space-y-3" data-testid="hustle-ops-grid" data-records-tick={recordsTick}>
      {stashSummary.totalCount > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-[5px] border-2 border-[#16181D] bg-amber-950/35 px-3 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Package className="h-4 w-4 text-gold shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-black uppercase text-gold truncate">
                Smuggle Stash ({stashSummary.totalCount} units · ~{cedi(stashSummary.totalValue)})
              </div>
              <div className="text-[10px] text-zinc-400">Run live road smuggle for bonus payout</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSmuggleOpen(true)}
            className="btn-press shrink-0 rounded border border-gold bg-gold px-2.5 py-1.5 text-[10px] font-black uppercase text-ink"
          >
            Smuggle Run
          </button>
        </div>
      )}

      <div className={`grid gap-2.5 ${compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2"}`}>
        {CREW_OPS.map((op) => {
          const Icon = op.icon;
          const rec: MiniGameRecord = readMiniGameRecord(op.id as MiniGameId);
          const bestCrew = pickBestCrew(op);
          const isBuffActive = (activeBuffs || []).some((b) => b.id === op.buffId && b.expiresAt > Date.now());
          return (
            <div
              key={op.id}
              className="flex flex-col justify-between rounded-[6px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-zinc-700 bg-canvas text-gold">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-xs font-black uppercase tracking-wide text-zinc-100 truncate">
                        {op.title}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400">
                        <CrewTypeIcon archetype={op.archetype} className="h-3 w-3" />
                        <span>{op.archetype}</span>
                        <span>·</span>
                        <span className="text-emerald-400">{op.buffLabel}</span>
                      </div>
                    </div>
                  </div>
                  {isBuffActive && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase text-emerald-300">
                      <Zap className="h-2.5 w-2.5" /> Live
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[11px] leading-snug text-zinc-400">{op.summary}</p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-800/80 pt-2">
                <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="h-3 w-3 text-gold" /> {rec.bestScore}
                  </span>
                  {bestCrew && (
                    <span className="inline-flex items-center gap-1 truncate max-w-[110px]">
                      <Users className="h-3 w-3 text-zinc-500" /> {bestCrew.name}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleLaunch(op)}
                  className="btn-press inline-flex items-center gap-1 rounded border border-[#16181D] bg-gold px-2.5 py-1 text-[10px] font-black uppercase text-ink hover:bg-amber-400"
                >
                  <Play className="h-3 w-3" /> Launch
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {activeOp?.op.id === "car_chase" && (
        <Suspense fallback={null}>
          <CarChaseModal
            isOpen
            crewMember={activeOp.crew}
            onClose={() => setActiveOp(null)}
            onSuccess={(cash: number) => {
              finishOp(activeOp.op, activeOp.crew.id, Math.max(0, Number(cash || 0)), Math.max(100, Math.round(Number(cash || 0) / 10)), true);
              setActiveOp(null);
            }}
          />
        </Suspense>
      )}

      {activeOp && activeOp.op.id !== "car_chase" && (
        <QuickTacticalOpModal
          op={activeOp.op}
          crew={activeOp.crew}
          playerLevel={Number(player?.level || 1)}
          onClose={() => setActiveOp(null)}
          onComplete={({ cash, score, won }) => finishOp(activeOp.op, activeOp.crew.id, cash, score, won)}
        />
      )}

      {smuggleOpen && (
        <SmugglingMiniGameModal isOpen onClose={() => setSmuggleOpen(false)} />
      )}
    </div>
  );
}

export default HustleOpsGrid;
