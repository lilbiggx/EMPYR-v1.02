import { createPortal } from "react-dom";
import { Swords, Shield, Flame, Coins, Wrench, X, Zap, Trophy, TrendingUp, HeartPulse } from "lucide-react";
import { useGame } from "../../store/game";
import { cedi } from "../../lib/fmt";
import { Portrait } from "./v9";
import { fastHealCost } from "../../engine/gameEngine";
const KIND = {
  raid: { icon: Shield, verb: "Raid on your compound" },
  hit: { icon: Swords, verb: "Hit on a rival corner" },
  turf: { icon: Swords, verb: "Turf war" },
  ambush: { icon: Zap, verb: "Ambush" },
  rescue: { icon: Swords, verb: "Rescue raid" },
};
export default function BattlePlayback() {
  const b = useGame((s) => s.player?.last_battle);
  const fresh = Boolean(b && b.id && !b.seen && Date.now() / 1000 - Number(b.t || 0) < 900);
  if (!fresh) return null;
  return <BattlePlaybackInner b={b} />;
}
function BattlePlaybackInner({ b }) {
  const p = useGame((s) => s.player);
  const act = useGame((s) => s.act);
  const config = useGame((s) => s.config);
  const combatOverrides = useGame((s) => s.combatOverrides);
  const resetCombatOverrides = useGame((s) => s.resetCombatOverrides);
  const close = () => {resetCombatOverrides(); if (b?.id) {act("battle_seen", { id: b.id });}};
  const K = KIND[b?.kind] || KIND.hit;
  const retreated = Boolean(combatOverrides?.retreated || b?.retreated);
  const myPow = Math.round(Number(b?.us?.power || 0));
  const themPow = Math.round(Number(b?.them?.power || 0));
  const rows = [
    Number(b?.loot || 0) > 0 && { icon: Coins, label: "Loot", value: `+${cedi(b.loot)}`, cls: "text-kgreen", id: "loot" },
    (Number(b?.lost || 0) > 0 || !b?.won) && {icon: Coins, label: "Cash lost", value: Number(b?.lost || 0) > 0 ? `−${cedi(b.lost)}` : "none", cls: Number(b?.lost || 0) > 0 ? "text-blood" : "text-zinc-300", id: "lost",},
    {icon: Flame, label: "Heat", value: Number(b?.heat || 0) > 0 ? `+${b.heat}` : "none", cls: Number(b?.heat || 0) > 0 ? "text-orange-400" : "text-zinc-400", id: "heat",},
    ...Object.entries(b?.damage || {}).map(([k, v]) => ({
      icon: Wrench,
      label: k === "walls" ? "Walls" : k === "armoury" ? "Armoury" : k === "vehicle" ? "Vehicle" : k,
      value: k === "vehicle" ? "damaged" : `−${v}%`,
      cls: "text-orange-400",
      id: `dmg-${k}`,
    })),
    b?.drop && { icon: Trophy, label: "Drop", value: b.drop, cls: "text-gold", id: "drop" },
  ].filter(Boolean);
  const crew = (b?.us?.crew || []).filter((c) => c && (c.xp || c.morale));
  const downedCrew = (p?.crew || []).filter((c) => c?.injury);
  const hasLoot = Number(b?.loot || 0) > 0;
  const isVictory = Boolean(b?.won && !retreated);
  const modal = (
    <div className="fixed inset-0 z-[135] flex items-center justify-center bg-black/82 backdrop-blur-[2px] p-3" role="dialog" aria-modal="true" aria-label="Combat debrief" data-testid="battle-playback" >
      <div className="noir-surface relative flex max-h-[90dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-[6px] border border-[#2A3240] bg-[#11151C] text-zinc-100">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#252D3A] bg-[#151A22] px-3.5 py-2.5">
          <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-[#C5A059] truncate"> <K.icon className="h-3.5 w-3.5 text-[#C5A059] shrink-0" /> {b?.title || K.verb} </span>
          <button
            type="button"
            onClick={close}
            title="Close"
            aria-label="Close"
            className="btn-press flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#2A3240] bg-[#1B222E] text-zinc-300 hover:border-[#A62C2B] hover:text-white"
            data-testid="battle-x-btn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-3.5 space-y-3">
          <div
            className={`relative rounded-[5px] border px-3 py-3 text-center ${
              isVictory ? "border-[#2F8A5C]/45 bg-[#151E1B] payout-hero-burst" : retreated ? "border-[#C5A059]/40 bg-[#1B1813]" : "border-[#A62C2B]/50 bg-[#1D1316] combat-hit-recoil"
            }`}
            data-testid="battle-results"
          >
            <div className="relative inline-flex items-center justify-center">
              {isVictory && <span className="payout-ring-pulse text-[#C5A059]" />}
              <div
                className={`font-display text-2xl sm:text-3xl uppercase font-black tracking-tight ${retreated ? "text-[#C5A059]" : isVictory ? "text-[#4ADE80] payout-value-pop" : "text-[#E05252]"}`}
                data-testid="battle-outcome"
              >
                {retreated ? "Extracted (Getaway)" : b?.won ? "Victory" : "Defeat"}
              </div>
            </div>
            <div className="mt-1 font-mono text-[11px] text-zinc-400 tabular-nums">
              {b?.us?.name || p?.name || "Squad"} ({myPow.toLocaleString()}) vs{" "}
              {b?.them?.boss || b?.them?.name || "Enemy"} ({themPow.toLocaleString()})
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {rows.map((r) => (
              <div
                key={r.id}
                className={`flex items-center justify-between gap-1 rounded-[4px] border px-2.5 py-2 text-[11px] ${
                  r.id === "loot" && hasLoot ? "border-[#2F8A5C]/45 bg-[#151F1B]" : r.id === "lost" && Number(b?.lost || 0) > 0 ? "border-[#A62C2B]/45 bg-[#1D1316]" : "border-[#252D3A] bg-[#151A22]"
                }`}
                data-testid={`battle-res-${r.id}`}
              >
                <span className="flex items-center gap-1.5 text-zinc-400"><r.icon className="h-3.5 w-3.5 shrink-0" />{r.label}</span>
                <b className={`truncate font-mono tabular-nums ${r.cls}`}>{r.value}</b>
              </div>
            ))}
          </div>
          {downedCrew.length > 0 && (
            <div className="rounded-[5px] border border-[#C5A059]/35 bg-[#151A22] p-2.5 space-y-2" data-testid="battle-recovery-panel" >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#C5A059] flex items-center gap-1.5"><HeartPulse className="h-3.5 w-3.5 text-[#C5A059]" />Clinic &amp; Lockup · Gear Intact</span>
                <span className="text-[9.5px] font-mono text-zinc-500">Recovery</span>
              </div>
              <div className="space-y-1.5">
                {downedCrew.map((c, idx) => {
                  const cid = c?.id || `crew_${idx}`;
                  const status = c?.combat_recovery?.status || "CLINIC";
                  const isLockup = status === "LOCKUP";
                  const costClean = fastHealCost(c);
                  const canAfford = Number(p?.clean || 0) >= costClean;
                  return (
                    <div key={cid} className="flex items-center justify-between gap-2 rounded-[4px] border border-[#252D3A] bg-[#1B222E] px-2.5 py-1.5 text-[11px]" >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-bold text-zinc-100">
                          <span className="truncate">{c?.name || "Operative"}</span>
                          <span
                            className={`rounded-[3px] border px-1 py-0.5 font-mono text-[8.5px] font-bold uppercase ${
                              isLockup ? "border-[#C5A059]/45 bg-[#1F1A12] text-[#C5A059]" : "border-[#A62C2B]/50 bg-[#231416] text-[#E05252]"
                            }`}
                          >
                            {isLockup ? "LOCKUP" : "CLINIC"}
                          </span>
                        </div>
                      </div>
                      {isLockup ? (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => act("heal_crew", { cid })}
                          data-testid={`battle-instant-release-${cid}`}
                          className="btn-press min-h-[32px] shrink-0 rounded-[4px] border border-[#2F8A5C]/55 bg-[#15241D] px-2.5 py-1 font-mono text-[10px] font-bold text-[#4ADE80] tabular-nums hover:bg-[#1B3026] disabled:opacity-40"
                        >
                          Bail {cedi(costClean)}
                        </button>
                      ) : (
                        <span className="shrink-0 rounded-[4px] border border-[#A62C2B]/45 bg-[#231416] px-2 py-1 font-mono text-[10px] font-bold text-[#E05252]">Serving Clinic Time</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {crew.length > 0 && (
            <div className="rounded-[5px] border border-[#252D3A] bg-[#151A22] p-2.5 space-y-1.5" data-testid="battle-res-crew">
              <div className="text-[9.5px] font-mono font-bold uppercase tracking-widest text-zinc-500">Squad Summary</div>
              {crew.map((c, idx) => {
                const fullCrew = p?.crew?.find((x) => x?.id === c?.id) || c;
                return (
                  <div key={c?.id || idx} className="flex items-center justify-between text-[11px] text-zinc-200">
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <Portrait crew={fullCrew} player={p} config={config} gender={c?.gender || "male"} size={20} />
                      <span className="truncate">{c?.name || "Operative"}</span>
                    </span>
                    <span className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                      {c?.xp ? (<span className="flex items-center gap-0.5 text-sky-300"> <TrendingUp className="h-3 w-3" />+{c.xp} XP </span>) : null}
                      {c?.morale ? (<span className={c.morale > 0 ? "text-[#4ADE80]" : "text-[#E05252]"}> {c.morale > 0 ? "+" : ""} {c.morale} MOR </span>) : null}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {(b?.notes || []).length > 0 && (<ul className="text-[10.5px] text-zinc-400 space-y-0.5 px-1"> {b.notes.map((n, idx) => (<li key={`${idx}_${n}`}>· {n}</li>))} </ul>)}
          <button
            type="button"
            onClick={close}
            className="btn-press min-h-[40px] w-full rounded-[4px] border border-[#C5A059] bg-[#C5A059] py-2 text-[12px] font-black uppercase tracking-wider text-[#0E1218] hover:brightness-105"
            data-testid="battle-close-btn"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(modal, document.body) : modal;
}
