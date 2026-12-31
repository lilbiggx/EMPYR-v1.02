import React, { useEffect, useState } from "react";
import { useGamePick, useGame } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { Siren, Shield, Coins, Flame, Phone, Scale, FileText, Gift, EyeOff, Car } from "lucide-react";
import { cedi, dur, big } from "../../../lib/fmt";
import { heatStars, vaultCap, computeBailAmounts, computeBribeCost } from "../../../engine/gameEngine";
import { useRunStore } from "../../../stores/useRunStore";
import { Bar, Btn, Card } from "../../../components/game/ui";
import CrimeHistoryLog from "../../../components/game/CrimeHistoryLog";
export default function HeatPanel({ initialView = "ops" } = {}) {
  const { player: p, derived: d, act, openMore } = useGamePick("player", "derived", "act", "openMore");
  const [view, setView] = useState(initialView === "history" ? "history" : "ops");
  const now = useNow(1000);
  const heat = Math.round(p?.heat || 0);
  const heatBelow50 = Boolean(p) && heat < 50;
  useEffect(() => {if (heatBelow50) {useGame.getState().onGameStoryAction?.("heat_check");}}, [heatBelow50]);
  if (!p) return null;
  const stars = d?.stars ?? heatStars(heat);
  const tierName = d?.tier_name || "Low Profile";
  const lieLowLeft = Math.max(0, Math.ceil((p.lie_low_until || 0) - now));
  const usedLieLowToday = d?.can_lie_low === false;
  const shieldLeft = Math.max(0, Math.ceil((p.shield_until || 0) - now));
  const todayKey = new Date(now * 1000).toISOString().slice(0, 10);
  const bribesUsedToday = d?.bribes_used_today ?? (p.bribe_day?.day === todayKey ? Number(p.bribe_day.count || 0) : 0);
  const bribeLimit = d?.bribe_daily_limit ?? 3;
  const bribeLimitReached = bribesUsedToday >= bribeLimit || d?.can_bribe_today === false;
  const bribeCost = d?.bribe_cost != null ? Number(d.bribe_cost) : computeBribeCost(p, now);
  const vCap = Number(d?.vault_cap ?? vaultCap(p));
  const overVault = big(p.dirty) > big(vCap);
  const canAffordBribe = big(p.clean) >= big(bribeCost) || big(p.dirty) >= big(bribeCost);
  const isArrested = Boolean(p.arrested_until && now < p.arrested_until);
  const arrestLeft = isArrested ? Math.max(0, Math.ceil(p.arrested_until - now)) : 0;
  const { bailClean, bailDirty } = computeBailAmounts(p);
  const hasLawyerInInv = (p.inv?.lawyer || 0) >= 1;
  const heatItems = [
    { id: "burner", label: "Burner", drop: 35, icon: Phone },
    { id: "envelope", label: "Envelope", drop: 50, icon: Coins },
    { id: "receipt", label: "Receipt", drop: 25, icon: FileText },
    { id: "donation", label: "Donation", drop: 80, icon: Gift },
    { id: "lawyer", label: "Lawyer", drop: 20, shield: "4h", icon: Scale },
  ];
  const heatLog = Array.isArray(p.heat_log) ? p.heat_log : [];
  return (
    <div className="space-y-2.5 pb-6" data-testid="heat-panel">
      <div className="grid grid-cols-2 gap-0.5 rounded-[7px] border border-zinc-800 bg-zinc-950/80 p-0.5">
        <button
          type="button"
          onClick={() => setView("ops")}
          data-testid="heat-tab-ops"
          className={`btn-press inline-flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 font-mono text-[10.5px] font-bold uppercase ${
            view === "ops" ? "bg-gold text-[#0E1117]" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
          }`}
        >
          <Siren className="h-3.5 w-3.5" />
          <span>Heat</span>
        </button>
        <button
          type="button"
          onClick={() => setView("history")}
          data-testid="heat-tab-history"
          className={`btn-press inline-flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 font-mono text-[10.5px] font-bold uppercase tabular-nums ${
            view === "history" ? "bg-gold text-[#0E1117]" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>History</span>
          <span className="opacity-75">{heatLog.length}</span>
        </button>
      </div>
      {view === "history" ? (
        <CrimeHistoryLog heatLog={heatLog} currentHeat={heat} />
      ) : (
      <>
      {isArrested && (
        <Card accent="red" className="p-2.5 space-y-2 border-red-600/70 bg-red-950/35">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-8 w-8 rounded-[6px] border border-red-500/60 bg-blood text-white flex items-center justify-center shrink-0 animate-pulse">
                <Siren className="h-4 w-4" />
              </div>
              <span className="font-mono text-xs font-black uppercase text-red-400 tracking-wider">LOCKUP</span>
              <span className="font-mono text-xs font-black text-white bg-red-600/90 px-1.5 py-0.5 rounded-[4px] tabular-nums">{dur(arrestLeft)}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-red-900/40">
            {bailClean > 0 && (
              <Btn variant="gold" disabled={big(p.clean) < big(bailClean)} onClick={() => act("post_bail", { method: "clean" })} className="text-[11px] py-1 px-2.5 font-bold tabular-nums min-h-[30px]" > Bail {cedi(bailClean)} </Btn>
            )}
            {bailDirty > 0 && (
              <Btn variant="zinc" disabled={big(p.dirty) < big(bailDirty)} onClick={() => act("post_bail", { method: "dirty" })} className="text-[11px] py-1 px-2.5 font-bold tabular-nums min-h-[30px]" > Bribe {cedi(bailDirty)} </Btn>
            )}
            <Btn variant={hasLawyerInInv ? "green" : "ghost"} disabled={!hasLawyerInInv} onClick={() => act("post_bail", { method: "lawyer" })} className="text-[11px] py-1 px-2.5 font-bold min-h-[30px]" >
              <Scale className="h-3.5 w-3.5" />
              <span>{hasLawyerInInv ? "Lawyer" : "No Lawyer"}</span>
            </Btn>
          </div>
        </Card>
      )}
      {!isArrested && heat >= 85 && (
        <div className="rounded-[6px] border border-red-500/60 bg-red-950/30 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs font-mono font-bold text-red-400">
          <span className="flex items-center gap-1.5"><Flame className="h-3.5 w-3.5 text-red-500" />{heat}/100</span>
          <Btn
            variant="red"
            onClick={() => useRunStore.getState().startLockdownEscape("heat_85", Math.floor(now) + 900, heat)}
            className="text-[10px] py-1 px-2.5 font-black min-h-[28px]"
            data-testid="heat-run-blockade-btn"
          >
            <Car className="h-3.5 w-3.5" />
            <span>Run Blockade</span>
          </Btn>
        </div>
      )}
      <Card accent={stars >= 3 ? "red" : stars >= 1 ? "gold" : "green"} className="p-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className={`h-8 w-8 rounded-[6px] border flex items-center justify-center shrink-0 ${
              stars >= 3 ? "border-blood/60 bg-blood/20 text-[#F87171]" : "border-gold/40 bg-gold/10 text-gold"
            }`}>
              <Siren className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (<span key={i} className={`text-sm leading-none ${i < stars ? "text-gold" : "text-zinc-700"}`}>★</span>))}
                </div>
                <span className="font-mono text-xs font-bold text-zinc-100 tabular-nums">{heat}/100</span>
                <span
                  data-testid="heat-tier-name"
                  className={`rounded-[4px] border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                    stars >= 4 ? "border-blood/60 bg-blood/20 text-[#F87171]" : stars >= 2 ? "border-gold/50 bg-gold/15 text-gold" : "border-kgreen/40 bg-kgreen/10 text-kgreen"
                  }`}
                >
                  {tierName}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-zinc-400 mt-0.5 tabular-nums">
                {overVault && <span className="text-amber-400 font-bold">Over Vault</span>}
                <span className={bribeLimitReached ? "text-rose-400 font-bold" : "text-amber-400 font-bold"}>{bribesUsedToday}/{bribeLimit}</span>
                {lieLowLeft > 0 && <span className="text-kgreen font-bold">· {dur(lieLowLeft)}</span>}
                {shieldLeft > 0 && <span className="text-sky-400 font-bold inline-flex items-center gap-0.5">· <Shield className="h-2.5 w-2.5" />{dur(shieldLeft)}</span>}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Btn
              variant="zinc"
              disabled={isArrested || lieLowLeft > 0 || usedLieLowToday}
              onClick={() => act("lie_low")}
              className="text-[11px] py-1 px-2 font-bold tabular-nums min-h-[30px]"
              title="Lie Low"
              data-testid="heat-lie-low-btn"
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>{isArrested ? "Lockup" : lieLowLeft > 0 ? dur(lieLowLeft) : usedLieLowToday ? "Used" : "Hide"}</span>
            </Btn>
            <Btn
              variant={!isArrested && !bribeLimitReached && canAffordBribe && heat > 0 ? "gold" : "zinc"}
              disabled={isArrested || bribeLimitReached || !canAffordBribe || heat <= 0}
              onClick={() => act("bribe")}
              className="text-[11px] py-1 px-2 font-bold tabular-nums min-h-[30px]"
              title="Bribe"
              data-testid="heat-bribe-btn"
            >
              <Coins className="h-3.5 w-3.5" />
              <span>{isArrested ? "Lockup" : bribeLimitReached ? `${bribeLimit}/${bribeLimit}` : cedi(bribeCost)}</span>
            </Btn>
          </div>
        </div>
        <Bar pct={Math.min(100, heat)} color={stars >= 4 ? "red" : stars >= 2 ? "gold" : "green"} testid="heat-bar" />
        <div className="grid grid-cols-5 gap-1">
          {[{ s: 1, tag: "Chase" }, { s: 2, tag: "Hot" }, { s: 3, tag: "Blocks" }, { s: 4, tag: "Hunt" }, { s: 5, tag: "Convoy" }].map((tier) => {
            const active = stars >= tier.s;
            const current = stars === tier.s;
            return (
              <div
                key={tier.s}
                className={`rounded-[5px] border px-1 py-1 text-center transition-colors ${
                  current
                    ? tier.s >= 4 ? "border-blood/70 bg-blood/25 text-[#FCA5A5]" : "border-gold/70 bg-gold/20 text-gold"
                    : active
                      ? "border-amber-500/35 bg-amber-950/25 text-amber-300"
                      : "border-zinc-800/80 bg-zinc-950/50 text-zinc-500"
                }`}
                title={`${tier.s}★ ${tier.tag}`}
              >
                <div className="font-mono text-[9.5px] font-bold leading-none">{tier.s}★</div>
                <div className="mt-0.5 text-[8.5px] font-semibold uppercase tracking-tight leading-none truncate">{tier.tag}</div>
              </div>
            );
          })}
        </div>
      </Card>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {heatItems.map((it) => {
          const count = p.inv?.[it.id] || 0;
          const isLawyer = it.id === "lawyer";
          const canDirectRetainLawyer = isLawyer && count <= 0 && (big(p.clean) >= 25000n || big(p.dirty) >= 25000n);
          const Icon = it.icon;
          return (
            <div key={it.id} className="rounded-[6px] border border-zinc-800 bg-surface p-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="h-7 w-7 rounded-[5px] border border-zinc-800 bg-zinc-950/70 flex items-center justify-center text-gold shrink-0">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-zinc-100 leading-tight truncate">{it.label}</div>
                  <div className="text-[10px] font-mono font-bold text-kgreen flex items-center gap-1 tabular-nums">
                    <span className="inline-flex items-center gap-0.5">-{it.drop}<Flame className="h-2.5 w-2.5" /></span>
                    {it.shield && <span className="text-sky-300">·{it.shield}</span>}
                  </div>
                </div>
              </div>
              <Btn
                variant={count > 0 ? "green" : canDirectRetainLawyer ? "gold" : "ghost"}
                disabled={(count <= 0 && !canDirectRetainLawyer) || (heat <= 0 && !it.shield && !isArrested)}
                onClick={() => {if (isLawyer && isArrested && count > 0) {act("post_bail", { method: "lawyer" });} else {act("use_item", { item: it.id });}}}
                className="text-[10px] py-1 px-2 shrink-0 font-mono font-bold min-h-[28px]"
                data-testid={`use-heat-item-${it.id}`}
              >
                {count > 0 ? `×${count}` : isLawyer ? "25K" : "0"}
              </Btn>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => openMore("bigman")}
          className="btn-press rounded-[6px] border border-dashed border-gold/45 bg-gold/8 hover:border-gold p-2 flex items-center justify-center gap-1.5 text-gold text-[11px] font-bold uppercase tracking-wider"
        >
          <Shield className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Immunity</span>
        </button>
      </div>
      </>
      )}
    </div>
  );
}
