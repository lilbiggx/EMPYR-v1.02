import React from "react";
import { createPortal } from "react-dom";
import { Siren, ShieldAlert, Coins, Lock, Shield, ChevronRight, X } from "lucide-react";
import { useGame } from "../../store/game";
import { cedi, dur } from "../../lib/fmt";
import { Btn } from "./ui";
import EnemyCrewStrip from "./EnemyCrewStrip";
import { buildEnemyProfile } from "../../lib/enemyLoadout";
export default function RaidAlertModal() {
  const raidAlert = useGame((s) => s.raidAlert);
  const lastRaidAlert = useGame((s) => s.player?.last_raid_alert);
  const shieldUntil = useGame((s) => s.player?.shield_until || 0);
  const dismissRaidAlert = useGame((s) => s.dismissRaidAlert);
  const setTab = useGame((s) => s.setTab);
  const alert = raidAlert || (lastRaidAlert && !lastRaidAlert.seen ? lastRaidAlert : null);
  if (!alert || typeof document === "undefined") return null;
  const player = { shield_until: shieldUntil };
  const loot = Number(alert.loot || 0);
  const vaultProtected = Number(alert.vaultProtected || 0);
  const attackerName = alert.attackerName || "Rival Syndicate";
  const rivalBoss = alert.rivalBoss;
  const attackPower = alert.attackPower;
  const defensePower = alert.defensePower;
  const won = Boolean(alert.won);
  const shieldTimeLeft = Math.max(0, (player?.shield_until || 0) - Math.floor(useGame.getState().now()));
  const handleClose = () => {dismissRaidAlert();};
  const handleInspectDefense = () => {dismissRaidAlert(); setTab("crew");};
  return createPortal(
    <div
      className="fixed inset-0 z-[135] flex items-start sm:items-center justify-center overflow-y-auto touch-pan-y overscroll-contain bg-[#06080E]/80 p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="raid-alert-title"
      data-testid="raid-alert-modal"
    >
      <div className="my-auto max-h-[88dvh] w-full max-w-md flex flex-col overflow-hidden rounded-xl border-2 border-[#2A3140] bg-[#10141C] shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
        <div className="flex shrink-0 items-center justify-between gap-2.5 border-b-2 border-[#16181D] bg-[#1A1E26] px-4 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#090A0D] ${won ? "bg-[#147A46]" : "bg-[#C63327]"} text-[#FFFDF8]`}><Siren className="h-5 w-5" /></div>
            <div className="min-w-0">
              <div className={`flex items-center gap-1 text-[10px] font-mono font-black uppercase tracking-widest ${won ? "text-[#5FC48C]" : "text-[#F87171]"}`}>
                <ShieldAlert className="h-3 w-3 shrink-0" />
                <span>{won ? "Perimeter Defended" : "Perimeter Breached"}</span>
              </div>
              <h2 id="raid-alert-title" className="font-display text-lg uppercase tracking-wide text-[#EA8C22] truncate leading-tight">{won ? "Raid Repelled!" : "You Have Been Raided!"}</h2>
            </div>
            {alert.kind !== "pvp" && (
              <EnemyCrewStrip
                profile={buildEnemyProfile({
                  id: `raid_alert_${attackerName}_${rivalBoss || "cmd"}`,
                  name: rivalBoss || attackerName,
                  title: attackerName,
                  category: "raid_commander",
                  power: Number(attackPower || 90),
                  role: rivalBoss || "Raid Enforcer",
                  traits: ["Compound Breach"],
                })}
                compact
                className="mt-1.5"
              />
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#090A0D] bg-[#242A35] text-[#F4EFE1] hover:border-[#EA8C22] hover:text-[#EA8C22]"
            data-testid="close-raid-alert-btn"
            aria-label="Close raid alert"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-3.5 space-y-3 text-left">
          <div className="rounded-[4px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[10px] font-mono font-black uppercase tracking-wider text-zinc-400">Raider Dossier</span>
              <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded-[3px] border border-[#16181D]/40 bg-[#F4EFE1] dark:bg-zinc-900 text-zinc-300">
                {alert.kind === "pvp" ? "Player PvP Raid" : "Rival Syndicate"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-display text-base uppercase font-bold text-zinc-100 truncate">{attackerName}</div>
                {rivalBoss && (<div className="text-[11px] text-zinc-400"> Lead Enforcer: <b className="text-[#9A4B06] dark:text-amber-400">{rivalBoss}</b> </div>)}
              </div>
              {(attackPower || defensePower) && (
                <div className="text-right text-[11px] font-mono shrink-0">
                  {attackPower && (<div> <span className="text-zinc-500 text-[10px]">ATK: </span> <b className="text-[#B91C1C] dark:text-blood font-black">{attackPower.toLocaleString()}</b> </div>)}
                  {defensePower && (<div> <span className="text-zinc-500 text-[10px]">DEF: </span> <b className="text-[#0F6B3D] dark:text-emerald-400 font-black">{defensePower.toLocaleString()}</b> </div>)}
                </div>
              )}
            </div>
          </div>
          <div className="rounded-[4px] border-2 border-[#16181D] bg-[#FDECEA] dark:bg-red-950/30 p-3 shadow-[2px_2px_0_#16181D] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-[#7F1D1D] dark:text-zinc-200">
                <Coins className="h-4 w-4 text-[#C63327] shrink-0" />
                <span className="font-black uppercase tracking-wider text-[11px]">Money Deducted:</span>
              </div>
              <div className="font-mono text-lg font-black text-[#B91C1C] dark:text-rose-400" data-testid="raid-loot-deducted"> {loot > 0 ? `−${cedi(loot)}` : "GH₵0"} </div>
            </div>
            <div className="text-[11px] text-zinc-300 leading-relaxed">
              {loot > 0 ? (
                <span>Raiders breached compound perimeter and seized <b className="text-[#B91C1C] dark:text-rose-300">{cedi(loot)}</b> from your unprotected dirty cash stash.</span>
              ) : (
                <span>Raiders attempted to breach your hideout, but your enforcers and fortified vault kept all funds secure!</span>
              )}
            </div>
            {vaultProtected > 0 && (
              <div className="pt-2 border-t border-[#16181D]/15 dark:border-zinc-800 flex items-center justify-between text-xs">
                <span className="text-zinc-400 flex items-center gap-1 text-[11px] font-bold"><Lock className="h-3 w-3 text-[#9A4B06] dark:text-gold" /> Vault Protected:</span>
                <span className="font-mono font-black text-[#9A4B06] dark:text-gold">{cedi(vaultProtected)}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 rounded-[4px] border-2 border-[#16181D] bg-[#E6F2FA] dark:bg-cyan-950/30 px-3 py-2 text-xs text-[#075985] dark:text-cyan-200">
            <Shield className="h-4 w-4 text-[#075985] dark:text-cyan-400 shrink-0" />
            <div className="text-[10.5px] leading-snug">
              <b>Raid Shield Activated:</b> Your compound is shielded from hostile attacks{" "}
              {shieldTimeLeft > 0 ? `for another ${dur(shieldTimeLeft)}` : "for 2 hours"}.
            </div>
          </div>
        </div>
        <div className="shrink-0 border-t-2 border-[#16181D] bg-[#E8E1CF] dark:bg-[#14171E] p-3 grid grid-cols-2 gap-2">
          <Btn variant="ghost" onClick={handleInspectDefense} className="text-xs" data-testid="raid-reinforce-btn" ><span>Assign Defense</span><ChevronRight className="h-3.5 w-3.5" /></Btn>
          <Btn variant="gold" onClick={handleClose} className="text-xs font-black" data-testid="raid-acknowledge-btn" >Acknowledge</Btn>
        </div>
      </div>
    </div>,
    document.body
  );
}
