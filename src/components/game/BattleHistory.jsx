import React from "react";
import { useGame } from "../../store/game";
import { Skull, Trophy, Coins } from "lucide-react";
import { Card, SectionTitle } from "./ui";
import { cedi } from "../../lib/fmt";
export default function BattleHistory() {
  const player = useGame((s) => s.player);
  const rawLog = Array.isArray(player?.raid_log) ? player.raid_log : [];
  const lastBattle = player?.last_battle;
  const combined = [...rawLog];
  if (lastBattle && typeof lastBattle === "object" && !combined.some((x) => x.t && lastBattle.t && Math.abs(Number(x.t) - Number(lastBattle.t)) < 5)) {combined.unshift(lastBattle);}
  const history = combined.slice(0, 10);
  if (history.length === 0) {
    return (
      <Card className="px-3 py-2.5" data-testid="battle-history-card">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle kicker="Underworld Combat" title="Battle History" />
          <span className="shrink-0 rounded-[4px] border border-[#16181D]/30 bg-[#E8E1CF] dark:bg-zinc-900 px-2 py-1 font-mono text-[10px] font-bold uppercase text-zinc-500">No battles recorded</span>
        </div>
      </Card>
    );
  }
  return (
    <Card className="p-3 space-y-2.5" data-testid="battle-history-card">
      <div className="flex items-center justify-between gap-2">
        <SectionTitle kicker="Underworld Combat" title="Battle History (Last 10)" />
        <span className="text-[10px] font-mono font-bold text-[#9A4B06] dark:text-gold px-2 py-0.5 rounded-[4px] bg-[#FFF4E0] dark:bg-gold/10 border border-[#16181D]/40 dark:border-gold/30">
          {history.length} Encounters
        </span>
      </div>
      <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
        {history.map((item, idx) => {
          const won = item.won;
          const opponent = item.rival || item.attackerName || item.defenderName || "Rival Syndicate";
          const lootVal = Number(item.amount || item.loot || item.wonLoot || 0);
          return (
            <div
              key={item.id || idx}
              className={`flex items-center justify-between p-2.5 rounded border text-xs font-mono transition-all ${won ? "bg-kgreen/10 border-kgreen/30 text-kgreen" : "bg-rose-950/20 border-rose-500/30 text-rose-300"}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {won ? (<Trophy className="h-4 w-4 text-kgreen shrink-0" />) : (<Skull className="h-4 w-4 text-rose-400 shrink-0" />)}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-display uppercase tracking-tight text-zinc-200">
                    <span className="truncate">{opponent}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${won ? "bg-kgreen/20 text-kgreen border-kgreen/40" : "bg-rose-950 text-rose-400 border-rose-500/40"}`} >
                      {won ? "Victory" : "Defeat"}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-400 mt-0.5"> {item.t ? new Date(item.t * (item.t > 1e12 ? 1 : 1000)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Recent"} </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-bold flex items-center gap-1 text-gold"> <Coins className="h-3 w-3 text-gold/80" /> <span>{lootVal > 0 ? `+${cedi(lootVal)}` : "GH₵0"}</span> </div>
                <div className="text-[9px] text-zinc-500 uppercase tracking-widest">{won ? "Loot Secured" : "Repelled"}</div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
