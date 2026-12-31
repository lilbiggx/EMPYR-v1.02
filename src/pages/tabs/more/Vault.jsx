import React from "react";
import { Lock, Shield, ShieldAlert, ArrowUpCircle, Building, Wrench, Coins, History } from "lucide-react";
import { useGamePick } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { cedi, dur, big } from "../../../lib/fmt";
import { VAULT_BASE_CAP, VAULT_CAP_PER_LEVEL, MANSION_FACILITIES, UPGRADES } from "../../../data/gameData";
import { vaultCap, vaultUpgradeCost, facilityCond, conditionPenalty } from "../../../engine/gameEngine";
import { toast } from "../../../lib/toastGate";
import { Btn, Bar, Card } from "../../../components/game/ui";
export default function Vault() {
  const { player: p, derived: d, act, openMore, setTab } = useGamePick("player", "derived", "act", "openMore", "setTab");
  const now = useNow(1000);
  if (!p) return null;
  const vCap = d?.vault_cap ?? vaultCap(p);
  const totalDirty = Math.max(0, Number(p.dirty || "0"));
  const protectedCash = Math.min(totalDirty, vCap);
  const exposedCash = Math.max(0, totalDirty - vCap);
  const fillPct = vCap > 0 ? Math.min(100, Math.round((protectedCash / vCap) * 100)) : 0;
  const safeLvl = p.upgrades?.vault || 0;
  const safeMax = UPGRADES.vault?.max || 99;
  const isSafeMaxed = safeLvl >= safeMax;
  const nextUpgradeCost = isSafeMaxed ? 0 : vaultUpgradeCost(safeLvl);
  const cleanBal = big(p.clean);
  const dirtyBal = big(p.dirty);
  const canAffordUpgrade = !isSafeMaxed && (cleanBal >= big(nextUpgradeCost) || dirtyBal >= big(nextUpgradeCost));
  const facLvl = p.facilities?.vault || 0;
  const facCond = facLvl > 0 ? Math.round(facilityCond(p, "vault")) : 100;
  const facEff = facLvl > 0 ? conditionPenalty(facCond) : 1;
  const facCapBonus = Math.floor(VAULT_CAP_PER_LEVEL * facLvl * facEff);
  const safeCapBonus = VAULT_CAP_PER_LEVEL * safeLvl;
  const facBuilding = (p.facility_builds || []).find((b) => b.fid === "vault");
  const facDef = MANSION_FACILITIES.vault;
  const shieldLeft = Math.max(0, Math.ceil((p.shield_until || 0) - now));
  const raidLogs = Array.isArray(p.raid_log) ? p.raid_log.slice(0, 6) : [];
  const handleExpandVault = () => {
    act("upgrade", { key: "vault" }, {onResult: (result) => {toast.success(`Safehouse Vault expanded to Level ${result?.lvl || safeLvl + 1}! +GH₵${VAULT_CAP_PER_LEVEL.toLocaleString()} Protected Capacity.`);},});
  };
  return (
    <div className="space-y-2.5 pb-6" data-testid="vault-panel">
      <div className="flex items-center justify-between gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-1.5 text-[11px] font-mono tabular-nums">
        <span className="inline-flex items-center gap-1 text-kgreen font-bold" title="Clean Cash">
          <Coins className="h-3.5 w-3.5" /> {cedi(p.clean)}
        </span>
        <span className={`inline-flex items-center gap-1 font-bold ${shieldLeft > 0 ? "text-kgreen" : "text-sky-400"}`} title="Compound Shield / Defense">
          <Shield className="h-3.5 w-3.5" /> {shieldLeft > 0 ? dur(shieldLeft) : `${d?.defence || 0} DEF`}
        </span>
      </div>
      <Card accent={exposedCash > 0 ? "red" : "green"} className="p-2.5 space-y-2.5" data-testid="vault-overview-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className={`h-8 w-8 rounded-[6px] border flex items-center justify-center shrink-0 ${exposedCash > 0 ? "border-amber-500/40 bg-amber-950/30 text-amber-400" : "border-kgreen/40 bg-emerald-950/30 text-kgreen"}`}>
              <Lock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="font-mono text-lg font-black text-gold leading-tight tabular-nums" data-testid="vault-total-cap">{cedi(vCap)}</div>
              <div className="text-[10px] font-mono text-zinc-400 tabular-nums">{cedi(protectedCash)} / {cedi(vCap)} ({fillPct}%)</div>
            </div>
          </div>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] border text-[10px] font-bold uppercase shrink-0 ${exposedCash > 0 ? "border-blood/50 bg-blood/15 text-[#FCA5A5]" : "border-kgreen/40 bg-kgreen/10 text-kgreen"}`}>
            {exposedCash > 0 ? <ShieldAlert className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
            {exposedCash > 0 ? "Exposed" : "Safe"}
          </span>
        </div>
        <Bar pct={fillPct} color={exposedCash > 0 ? "gold" : "green"} />
        <div className="grid grid-cols-3 divide-x divide-zinc-800 rounded-[6px] border border-zinc-800 bg-zinc-950/60 text-center tabular-nums">
          <div className="min-w-0 px-1.5 py-1">
            <div className="text-[9px] font-bold uppercase text-zinc-500 truncate">Base</div>
            <div className="font-mono text-[11px] font-bold text-zinc-200 truncate">{cedi(VAULT_BASE_CAP)}</div>
          </div>
          <div className="min-w-0 px-1.5 py-1">
            <div className="text-[9px] font-bold uppercase text-zinc-500 truncate">Safe L{safeLvl}</div>
            <div className="font-mono text-[11px] font-bold text-gold truncate">+{cedi(safeCapBonus)}</div>
          </div>
          <div className="min-w-0 px-1.5 py-1">
            <div className="text-[9px] font-bold uppercase text-zinc-500 truncate">Wing L{facLvl}</div>
            <div className={`font-mono text-[11px] font-bold truncate ${facLvl > 0 && facEff < 1 ? "text-amber-400" : "text-sky-400"}`}>+{cedi(facCapBonus)}</div>
          </div>
        </div>
        {exposedCash > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-[5px] border border-blood/45 bg-blood/10 px-2.5 py-1.5 text-[11px]">
            <span className="text-[#FCA5A5] font-mono font-bold tabular-nums" data-testid="vault-exposed-cash">
              <ShieldAlert className="h-3.5 w-3.5 inline mr-1" />{cedi(exposedCash)} exposed
            </span>
            <Btn variant="gold" onClick={() => setTab("hustle_plots")} className="py-1 px-2 text-[10px] min-h-[26px] shrink-0"><Coins className="h-3 w-3" />Wash</Btn>
          </div>
        )}
        <div className="flex items-center justify-between gap-2 rounded-[5px] border border-kgreen/30 bg-emerald-950/20 px-2.5 py-1.5 text-[11px]">
          <span className="text-zinc-300 font-mono tabular-nums">Stash: <b className="text-kgreen">{cedi(protectedCash)}</b></span>
          <Btn
            variant="green"
            onClick={() => {act("vault_deposit_verify", {}, {onResult: () => {toast.success(`Vault stash locked & verified (${cedi(protectedCash)} protected).`);},});}}
            className="py-1 px-2 text-[10px] min-h-[26px] shrink-0"
            data-testid="vault-deposit-verify-btn"
          >
            <Lock className="h-3 w-3" />
            <span>Fortify</span>
          </Btn>
        </div>
      </Card>
      <Card accent="gold" className="p-2.5" data-testid="vault-upgrade-card">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-display text-xs uppercase font-bold text-gold flex items-center gap-1.5">
              <ArrowUpCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Safe L{safeLvl}/{safeMax}</span>
            </div>
            <div className="text-[10.5px] font-mono text-zinc-400 tabular-nums">+{cedi(VAULT_CAP_PER_LEVEL)} → <b className="text-gold">{cedi(vCap + VAULT_CAP_PER_LEVEL)}</b></div>
          </div>
          <Btn variant={canAffordUpgrade ? "gold" : "zinc"} disabled={!canAffordUpgrade || isSafeMaxed} onClick={handleExpandVault} className="text-[11px] py-1 px-2.5 font-bold shrink-0 min-h-[30px]" data-testid="vault-expand-btn">
            <ArrowUpCircle className="h-3.5 w-3.5" />
            <span>{isSafeMaxed ? "MAX" : cedi(nextUpgradeCost)}</span>
          </Btn>
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-1.5">
        <div className="rounded-[6px] border border-zinc-800 bg-surface p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold uppercase text-zinc-200 flex items-center gap-1 truncate"><Building className="h-3.5 w-3.5 text-sky-400 shrink-0" /><span className="truncate">{facDef?.name || "Vault Wing"}</span></span>
            <span className="text-[9.5px] font-mono font-bold text-sky-300 shrink-0">L{facLvl}/{facDef?.max || 2}</span>
          </div>
          {facBuilding && <div className="text-[9.5px] font-mono text-amber-300">{dur(Math.max(0, facBuilding.end - now))}</div>}
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-mono text-zinc-500 truncate">+{cedi(VAULT_CAP_PER_LEVEL)}/L{facLvl > 0 ? ` · ${facCond}%` : ""}</span>
            <button type="button" onClick={() => openMore("mansion")} className="btn-press inline-flex h-6 items-center gap-1 rounded-[4px] border border-zinc-700 bg-zinc-900 px-1.5 text-[9.5px] font-bold text-zinc-200 hover:border-gold"><Wrench className="h-2.5 w-2.5" /></button>
          </div>
        </div>
        <div className="rounded-[6px] border border-zinc-800 bg-surface p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold uppercase text-zinc-200 flex items-center gap-1 truncate"><Shield className={`h-3.5 w-3.5 shrink-0 ${shieldLeft > 0 ? "text-kgreen" : "text-zinc-400"}`} /><span>Shield</span></span>
            <span className={`text-[9.5px] font-mono font-bold shrink-0 ${shieldLeft > 0 ? "text-kgreen" : "text-zinc-500"}`}>{shieldLeft > 0 ? dur(shieldLeft) : "OFF"}</span>
          </div>
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-mono text-zinc-500 truncate">DEF {d?.defence || 0} · L {p.inv?.lawyer || 0}</span>
            <button type="button" onClick={() => openMore("rivals")} className="btn-press inline-flex h-6 items-center rounded-[4px] border border-zinc-700 bg-zinc-900 px-1.5 text-[9.5px] font-bold text-zinc-200 hover:border-gold">PvP</button>
          </div>
        </div>
      </div>
      <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5 space-y-1.5">
        <div className="text-[11px] font-bold uppercase text-gold flex items-center gap-1.5"><History className="h-3.5 w-3.5" /><span>Raid Log</span></div>
        {raidLogs.length === 0 ? (
          <div className="text-[11px] text-zinc-500">No raids recorded.</div>
        ) : (
          <div className="space-y-1">
            {raidLogs.map((entry, idx) => (
              <div key={`${entry.t}-${idx}`} className="flex items-center justify-between text-[11px] rounded-[5px] border border-zinc-800/80 bg-zinc-950/60 px-2 py-1">
                <div className="min-w-0">
                  <div className="font-bold text-zinc-200 truncate">{entry.rival || "Rival Raiders"}</div>
                  <div className="text-[9.5px] font-mono text-zinc-500">DEF {entry.defence} vs ATK {entry.attack}</div>
                </div>
                <span className={`font-mono font-bold text-[11px] shrink-0 tabular-nums ${entry.won ? "text-kgreen" : "text-rose-400"}`}>
                  {entry.won ? `+${cedi(entry.amount || 0)}` : `-${cedi(entry.amount || 0)}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
