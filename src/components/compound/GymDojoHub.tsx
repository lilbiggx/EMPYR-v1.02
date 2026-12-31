import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Dumbbell, HeartPulse, ShieldCheck, Swords, Users } from "lucide-react";
import { Portrait } from "../game/v9";
import { DOJO_MIN_FREE_CREW, computeDojoCrewPower, getDojoMaxHp, getFreeDojoCrew } from "../../lib/dojoSpar";
import { playClick } from "../../lib/sound";

interface GymDojoHubProps {
  player: any;
  config: any;
  now: number;
  onLaunchDojo: (playerCrewId: string, cpuCrewId: string) => void;
  onOpenCrew: () => void;
}

export default function GymDojoHub({ player, config, now, onLaunchDojo, onOpenCrew }: GymDojoHubProps) {
  const freeCrew = useMemo(() => getFreeDojoCrew(player, Math.floor(now)), [player, now]);
  const [youId, setYouId] = useState<string | null>(() => freeCrew[0]?.id || null);
  const [cpuId, setCpuId] = useState<string | null>(() => freeCrew[1]?.id || null);
  const [pickTarget, setPickTarget] = useState<"you" | "cpu">("you");

  useEffect(() => {
    if (freeCrew.length === 0) {
      setYouId(null);
      setCpuId(null);
      return;
    }
    const validYou = freeCrew.some((c) => c.id === youId) ? youId : freeCrew[0].id;
    if (validYou !== youId) setYouId(validYou);
    const validCpu = freeCrew.some((c) => c.id === cpuId && c.id !== validYou)
      ? cpuId
      : freeCrew.find((c) => c.id !== validYou)?.id || null;
    if (validCpu !== cpuId) setCpuId(validCpu);
  }, [freeCrew, youId, cpuId]);

  const youCrew = freeCrew.find((c) => c.id === youId) || freeCrew[0] || null;
  const cpuCrew = freeCrew.find((c) => c.id === cpuId && c.id !== youCrew?.id) || freeCrew.find((c) => c.id !== youCrew?.id) || null;
  const ready = freeCrew.length >= DOJO_MIN_FREE_CREW && Boolean(youCrew) && Boolean(cpuCrew) && youCrew?.id !== cpuCrew?.id;

  const youPow = youCrew && player ? computeDojoCrewPower(youCrew, player) : 0;
  const cpuPow = cpuCrew && player ? computeDojoCrewPower(cpuCrew, player) : 0;
  const youMaxHp = youCrew ? getDojoMaxHp(youCrew) : 330;
  const cpuMaxHp = cpuCrew ? getDojoMaxHp(cpuCrew) : 330;

  const handleSwap = () => {
    if (!youCrew || !cpuCrew) return;
    playClick("tap");
    setYouId(cpuCrew.id);
    setCpuId(youCrew.id);
  };

  const handlePickCrew = (id: string) => {
    playClick("tap");
    if (pickTarget === "you") {
      if (id === cpuId && youId) setCpuId(youId);
      setYouId(id);
    } else {
      if (id === youId && cpuId) setYouId(cpuId);
      setCpuId(id);
    }
  };

  return (
    <div className="rounded-xl border border-[#f97316]/40 bg-[#111622] p-3 space-y-2.5" data-testid="gym-dojo-hub">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-[#f97316]">
          <Dumbbell className="h-3.5 w-3.5 shrink-0" />
          <span>PvE Dojo</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] font-bold tabular-nums">
          <span className="inline-flex items-center gap-1 text-emerald-400">
            <ShieldCheck className="h-3 w-3 shrink-0" />
            <span>0 KIA</span>
          </span>
          <span className={`inline-flex items-center gap-1 ${ready ? "text-zinc-300" : "text-amber-400"}`}>
            <Users className="h-3 w-3 shrink-0" />
            <span>{freeCrew.length}/{DOJO_MIN_FREE_CREW}</span>
          </span>
        </div>
      </div>

      {!ready ? (
        <div className="flex items-center justify-between gap-2.5 rounded-lg border border-amber-500/35 bg-amber-950/20 px-3 py-2.5" data-testid="gym-dojo-locked">
          <div className="min-w-0 space-y-0.5">
            <div className="font-display text-xs font-black uppercase text-amber-200">2 Free Crew Needed</div>
            <div className="font-mono text-[10.5px] text-zinc-400 tabular-nums">
              {freeCrew.length} free · Unassign or hire crew
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenCrew}
            className="btn-press shrink-0 rounded-lg border border-[#EA8C22]/70 bg-[#EA8C22] px-3 py-2 font-display text-[10.5px] font-black uppercase text-[#11141B] hover:bg-amber-400"
          >
            Crew
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <button
              type="button"
              onClick={() => {playClick("tap"); setPickTarget("you");}}
              data-testid="dojo-slot-you"
              className={`btn-press flex items-center gap-2 rounded-lg border p-2 text-left transition ${
                pickTarget === "you" ? "border-[#F5A623] bg-[#F5A623]/12" : "border-white/10 bg-[#161C29] hover:border-white/25"
              }`}
            >
              <div className="relative shrink-0">
                <Portrait
                  crew={youCrew}
                  player={player}
                  config={config}
                  gender={youCrew.look?.gender || (youCrew as any).gender}
                  size={36}
                  className="!rounded-[5px] !border !border-[#F5A623]/70 !shadow-none !bg-[#1A1E26]"
                />
                <span className="absolute -bottom-1 -right-1 rounded-[3px] border border-[#16181D] bg-[#0B0F17] px-1 font-mono text-[8px] font-black text-[#F5A623] tabular-nums">
                  L{youCrew.lvl || 1}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="rounded bg-[#F5A623]/20 px-1 font-mono text-[8.5px] font-black uppercase text-[#F5A623]">YOU</span>
                  <span className="truncate font-display text-[11px] font-black text-[#F4EFE1]">{youCrew.name}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] font-bold tabular-nums">
                  <span className="inline-flex items-center gap-0.5 text-[#F5A623]"><Swords className="h-2.5 w-2.5" />{youPow}</span>
                  <span className="inline-flex items-center gap-0.5 text-emerald-400"><HeartPulse className="h-2.5 w-2.5" />{youMaxHp}</span>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap Fighters"
              title="Swap YOU and CPU"
              data-testid="gym-dojo-swap-btn"
              className="btn-press flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-[#181F2E] text-zinc-200 hover:border-[#f97316] hover:text-[#f97316]"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {playClick("tap"); setPickTarget("cpu");}}
              data-testid="dojo-slot-cpu"
              className={`btn-press flex items-center gap-2 rounded-lg border p-2 text-left transition ${
                pickTarget === "cpu" ? "border-[#f97316] bg-[#f97316]/12" : "border-white/10 bg-[#161C29] hover:border-white/25"
              }`}
            >
              <div className="relative shrink-0">
                <Portrait
                  crew={cpuCrew}
                  player={player}
                  config={config}
                  gender={cpuCrew.look?.gender || (cpuCrew as any).gender}
                  size={36}
                  className="!rounded-[5px] !border !border-[#f97316]/70 !shadow-none !bg-[#1A1E26]"
                />
                <span className="absolute -bottom-1 -right-1 rounded-[3px] border border-[#16181D] bg-[#0B0F17] px-1 font-mono text-[8px] font-black text-[#f97316] tabular-nums">
                  L{cpuCrew.lvl || 1}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="rounded bg-[#f97316]/20 px-1 font-mono text-[8.5px] font-black uppercase text-[#f97316]">CPU</span>
                  <span className="truncate font-display text-[11px] font-black text-[#F4EFE1]">{cpuCrew.name}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] font-bold tabular-nums">
                  <span className="inline-flex items-center gap-0.5 text-[#f97316]"><Swords className="h-2.5 w-2.5" />{cpuPow}</span>
                  <span className="inline-flex items-center gap-0.5 text-emerald-400"><HeartPulse className="h-2.5 w-2.5" />{cpuMaxHp}</span>
                </div>
              </div>
            </button>
          </div>

          {freeCrew.length > 2 && (
            <div className="flex flex-wrap gap-1.5">
              {freeCrew.map((c) => {
                const isYou = c.id === youCrew?.id;
                const isCpu = c.id === cpuCrew?.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handlePickCrew(c.id)}
                    className={`btn-press inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10.5px] font-bold transition ${
                      isYou
                        ? "border-[#F5A623]/70 bg-[#F5A623]/15 text-[#F5A623]"
                        : isCpu
                        ? "border-[#f97316]/70 bg-[#f97316]/15 text-[#f97316]"
                        : "border-white/10 bg-[#161C29] text-zinc-200 hover:border-white/30"
                    }`}
                  >
                    <Portrait
                      crew={c}
                      player={player}
                      config={config}
                      gender={c.look?.gender || (c as any).gender}
                      size={20}
                      className="!rounded-[3px] !border !border-[#16181D] !shadow-none !bg-[#1A1E26]"
                    />
                    <span className="max-w-[84px] truncate">{c.name}</span>
                    {isYou ? <span className="font-mono text-[8.5px] font-black">YOU</span> : isCpu ? <span className="font-mono text-[8.5px] font-black">CPU</span> : null}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            disabled={!ready}
            onClick={() => {
              if (!youCrew || !cpuCrew) return;
              playClick("confirm");
              onLaunchDojo(youCrew.id, cpuCrew.id);
            }}
            data-testid="gym-dojo-start-btn"
            className="btn-press min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#f97316] bg-[#f97316] px-4 py-2 font-display text-xs font-black uppercase text-[#11141B] hover:bg-orange-400 disabled:opacity-45"
          >
            <Swords className="h-4 w-4" />
            <span>Start Dojo Spar</span>
          </button>
        </>
      )}
    </div>
  );
}
