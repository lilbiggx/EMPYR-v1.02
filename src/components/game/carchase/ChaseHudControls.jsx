import React from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  DoorOpen,
  Flame,
  Gauge,
  Skull,
  Star,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { cedi } from "../../../lib/fmt";

export default function ChaseHudControls({
  hud,
  touchState,
  activeDriver,
  activeTrait,
  smuggling,
  muted,
  onToggleMute,
  onExitChase,
  onSteerDown,
  onSteerUp,
  onReverseDown,
  onReverseUp,
  onExitOrHijack,
}) {
  const hpPct = Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)));
  const hpBarColor = hud.burning || hpPct <= 25 ? "bg-rose-500" : hpPct <= 55 ? "bg-amber-400" : "bg-emerald-400";
  const driftPct = Math.max(0, Math.min(100, Math.round((hud.driftCharge || 0) * 100)));

  return (
    <>
      <div className="pointer-events-none absolute top-0 inset-x-0 z-20 px-2.5 pt-2.5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-1.5 w-full">
          <div className="shrink-0 flex flex-col gap-1 px-2 py-1.5 rounded-xl bg-slate-950/95 border border-amber-500/45 shadow-lg">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-3.5 h-3.5 ${s <= hud.heatStars ? "text-amber-400 fill-amber-400" : "text-slate-700"}`}
                />
              ))}
              <span className="ml-1 text-[10px] font-black uppercase tracking-wider text-amber-300 tabular-nums whitespace-nowrap">
                {hud.heatStars}S
              </span>
            </div>
            <div className="h-1 w-full rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-amber-400 transition-all duration-150" style={{ width: `${hud.heatPct}%` }} />
            </div>
          </div>

          <div className="flex items-center gap-1.5 min-w-0">
            <div className="flex flex-col items-end px-2 py-1 rounded-xl bg-slate-950/95 border border-emerald-500/45 shadow-lg whitespace-nowrap">
              <div className="flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-[11px] font-black tabular-nums text-emerald-300">
                  {cedi(hud.dirtyReward || 0)}
                </span>
                {(hud.cashStreak || 0) >= 2 && (
                  <span className="px-1 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[9px] font-black tabular-nums text-amber-300 leading-none">
                    x{hud.cashStreak}
                  </span>
                )}
              </div>
              <span className="text-[9px] font-extrabold tabular-nums text-slate-300 leading-tight">
                {hud.policeWrecked || 0} KO · {hud.nearMisses || 0} Close
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute audio" : "Mute audio"}
              className="pointer-events-auto shrink-0 w-9 h-9 rounded-xl bg-slate-950/95 border border-slate-600 text-slate-100 flex items-center justify-center shadow-lg active:scale-95 hover:border-amber-400/60"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onExitChase}
              aria-label="Exit chase"
              className="pointer-events-auto shrink-0 w-9 h-9 rounded-xl bg-slate-950/95 border border-slate-600 text-slate-100 flex items-center justify-center shadow-lg active:scale-95 hover:border-rose-400/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-1.5 w-full">
          {activeDriver ? (
            <div className="flex-1 min-w-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/95 border border-slate-700 shadow-md">
              <span className="text-[11px] font-extrabold text-white truncate">{activeDriver.name}</span>
              <span className="shrink-0 whitespace-nowrap text-[10px] font-black text-amber-300 tabular-nums">
                LV {activeDriver.level}
              </span>
              {activeTrait && (
                <span className="shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/45 text-[9px] font-black uppercase tracking-wide text-amber-200 leading-none">
                  {activeTrait.short}
                </span>
              )}
            </div>
          ) : (
            <div className="flex-1" />
          )}

          <div className="w-[144px] shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-950/95 border border-slate-700 shadow-md">
            <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
              <span className="truncate text-slate-100">{hud.inVehicle ? hud.vehicleName : "ON FOOT"}</span>
              {hud.inVehicle ? (
                <span
                  className={`shrink-0 whitespace-nowrap tabular-nums font-black ${hud.burning ? "text-rose-400" : "text-slate-200"}`}
                >
                  {hud.burning ? "FIRE" : `${hpPct}%`}
                </span>
              ) : (
                <span className="shrink-0 whitespace-nowrap text-amber-300 font-black uppercase">STEAL</span>
              )}
            </div>
            <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${hud.inVehicle ? hpBarColor : "bg-sky-400"}`}
                style={{ width: `${hud.inVehicle ? hpPct : 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {smuggling && (
        <div className="pointer-events-none absolute top-[92px] inset-x-0 z-20 flex justify-center px-3">
          <div
            className={`inline-flex items-center px-3.5 py-1 rounded-xl bg-slate-950/95 border shadow-lg transition-colors duration-150 ${
              hud.smuggleProximity >= 0.72
                ? "border-amber-400 text-amber-300"
                : hud.smuggleProximity >= 0.38
                  ? "border-emerald-400 text-emerald-200"
                  : "border-emerald-500/50 text-white"
            }`}
          >
            <span className="text-sm font-black tabular-nums tracking-tight">{hud.smuggleRemainingM}m</span>
          </div>
        </div>
      )}

      {hud.bustedPct > 4 && (
        <div className="pointer-events-none absolute top-36 inset-x-0 z-20 flex justify-center px-6">
          <div className="w-56 px-3 py-2 rounded-xl bg-rose-950/95 border-2 border-rose-500 shadow-2xl text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs font-black uppercase tracking-[0.18em] text-rose-100">
              <Skull className="w-4 h-4 text-rose-400" />
              BUSTED {hud.bustedPct}%
            </div>
            <div className="mt-1.5 h-2 w-full rounded-full bg-slate-950 overflow-hidden border border-rose-500/50">
              <div className="h-full bg-rose-500 transition-all duration-75" style={{ width: `${hud.bustedPct}%` }} />
            </div>
          </div>
        </div>
      )}

      {hud.inVehicle && hud.burning && (
        <div className="pointer-events-none absolute bottom-[108px] inset-x-0 z-20 flex justify-center px-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 border border-amber-300 text-[11px] font-black uppercase tracking-wider text-white shadow-xl">
            <Flame className="w-3.5 h-3.5 text-amber-200 shrink-0" />
            Vehicle Burning — Bail Out
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-0 inset-x-0 z-20 px-2.5 pb-3.5 flex flex-col gap-2">
        {hud.inVehicle && (
          <div className="flex items-center justify-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/95 border border-slate-700/90 shadow-lg">
              <Gauge className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="text-xs font-black tabular-nums text-white min-w-[44px]">
                {hud.speedKmh || 0}
                <span className="text-[9px] text-slate-400 ml-0.5 font-bold">KPH</span>
              </span>
            </div>
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/95 border shadow-lg ${
                hud.boostActive
                  ? "border-amber-400 text-amber-300"
                  : driftPct >= 42
                    ? "border-emerald-400/80 text-emerald-300"
                    : "border-slate-700/90 text-slate-300"
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.boostActive ? "bg-amber-400" : driftPct >= 42 ? "bg-emerald-400" : "bg-sky-400"
                  }`}
                  style={{ width: `${hud.boostActive ? 100 : driftPct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex items-end justify-between gap-2">
          {hud.inVehicle ? (
            <div className="pointer-events-auto flex items-center gap-2 touch-none">
              <button
                type="button"
                aria-label="Steer left"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSteerDown("left", e.pointerId);
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onSteerUp(e.pointerId);
                }}
                onPointerCancel={(e) => onSteerUp(e.pointerId)}
                onPointerLeave={(e) => onSteerUp(e.pointerId)}
                className={`w-[62px] h-[60px] rounded-2xl border-2 flex items-center justify-center shadow-2xl transition select-none touch-none ${
                  touchState.left
                    ? "bg-amber-500 border-amber-200 text-slate-950 scale-95"
                    : "bg-slate-950/95 border-slate-600/90 text-amber-300"
                }`}
              >
                <ChevronLeft className="w-7 h-7" />
              </button>
              <button
                type="button"
                aria-label="Steer right"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSteerDown("right", e.pointerId);
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onSteerUp(e.pointerId);
                }}
                onPointerCancel={(e) => onSteerUp(e.pointerId)}
                onPointerLeave={(e) => onSteerUp(e.pointerId)}
                className={`w-[62px] h-[60px] rounded-2xl border-2 flex items-center justify-center shadow-2xl transition select-none touch-none ${
                  touchState.right
                    ? "bg-amber-500 border-amber-200 text-slate-950 scale-95"
                    : "bg-slate-950/95 border-slate-600/90 text-amber-300"
                }`}
              >
                <ChevronRight className="w-7 h-7" />
              </button>
            </div>
          ) : (
            <div className="px-3 py-2.5 rounded-xl bg-slate-950/95 border border-amber-400/55 text-[10px] font-extrabold uppercase tracking-wider text-amber-200 shadow-lg truncate max-w-[190px]">
              {hud.canHijack ? `Near ${hud.hijackName}` : "Drag to Run"}
            </div>
          )}

          <div className="pointer-events-auto flex items-end gap-2 touch-none">
            {hud.inVehicle && (
              <button
                type="button"
                aria-label="Brake or Reverse"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onReverseDown();
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onReverseUp();
                }}
                onPointerLeave={onReverseUp}
                onPointerCancel={onReverseUp}
                className={`h-[60px] min-w-[74px] px-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 text-[10px] font-black uppercase tracking-[0.12em] shadow-2xl transition select-none touch-none ${
                  touchState.reverse
                    ? "bg-rose-600 border-rose-300 text-white scale-95"
                    : "bg-slate-950/95 border-slate-600/90 text-white"
                }`}
              >
                <ChevronDown className="w-5 h-5 text-rose-400" />
                Brake
              </button>
            )}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onExitOrHijack();
              }}
              aria-label={hud.inVehicle ? "Exit Vehicle" : "Hijack Vehicle"}
              className={`shrink-0 w-[62px] h-[60px] rounded-2xl border-2 flex flex-col items-center justify-center shadow-2xl transition active:scale-95 select-none touch-none ${
                !hud.inVehicle && hud.canHijack
                  ? "bg-amber-500 border-amber-200 text-slate-950"
                  : hud.inVehicle && hud.burning
                    ? "bg-rose-600 border-amber-300 text-white"
                    : "bg-slate-950/95 border-amber-500/75 text-amber-300"
              }`}
            >
              <DoorOpen className="w-5 h-5" />
              <span className="text-[9px] font-black uppercase tracking-wider mt-0.5">
                {hud.inVehicle ? "Exit" : hud.canHijack ? "Steal" : "Door"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
