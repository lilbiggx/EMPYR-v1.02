import { toast } from "../../../lib/toastGate";
import { Swords, Heart, Lock, ShieldAlert, Flame, Handshake, ShieldCheck } from "lucide-react";
import { useGamePick } from "../../../store/game";
import { cedi, dur, big } from "../../../lib/fmt";
import { useNow } from "../../../hooks/useNow";
import { Btn, Card, Bar } from "../../../components/game/ui";
import { Portrait } from "../../../components/game/v9";
import { getAreaDonPersona } from "../../../lib/npcPersonas";
import { getAreaDonFogLockInfo } from "../../../engine/fogLock";
import {
  RACKET_STAGE_META,
  computeAreaDonDefense,
  computeDiplomaticTruceOffer,
} from "../../../engine/rivalThreats";
import TerritoryDefensePanel from "../../../components/game/TerritoryDefensePanel";
import EnemyCrewStrip from "../../../components/game/EnemyCrewStrip";
import { buildAreaDonProfile, buildRacketEnemyProfile } from "../../../lib/enemyLoadout";
export default function AreaDonPanel() {
  const { player: p, derived: d, act, openMore } = useGamePick("player", "derived", "act", "openMore");
  const now = useNow(1000);
  const nowMs = now * 1000;
  const don = d.area_don || p.area_don;
  const rackets = Array.isArray(p?.rivalRackets) ? p.rivalRackets : [];
  const truceLeftSec = p?.truceFreezeUntil && p.truceFreezeUntil > nowMs ? Math.ceil((p.truceFreezeUntil - nowMs) / 1000) : 0;
  const truceOffer = computeDiplomaticTruceOffer(p?.level || 1, nowMs);
  if (!don) {
    return (
      <div className="space-y-4 pb-12">
        <div className="p-6 text-center text-xs text-zinc-500 border border-zinc-800 rounded-[4px] bg-zinc-950/60">No active Area Don. Area control vacuum resetting.</div>
        <TerritoryDefensePanel />
      </div>
    );
  }
  const donFog = getAreaDonFogLockInfo(don, p?.player_plots);
  const isDonFogLocked = Boolean(donFog?.locked);
  const onCd = don.next_attack_at && now < don.next_attack_at;
  const cdLeft = onCd ? don.next_attack_at - now : 0;
  const hpPct = Math.min(100, Math.max(0, Math.round(((don.hp || 0) / Math.max(1, don.maxHp || 1000)) * 100)));
  const baseDonDef = Number(don.defense || 120);
  const effectiveDonDef = computeAreaDonDefense(baseDonDef, rackets, don.id);
  const linkedRackets = rackets.filter((r) => r.parentDonId === don.id);
  const donProfile = buildAreaDonProfile({ ...don, defense: effectiveDonDef });
  const crewPow = (p.crew || []).reduce((acc, c) => {
    const mus = Number(c.stats?.muscle || 5);
    const whl = Number(c.stats?.wheels || 5);
    return acc + mus * 3 + whl * 2;
  }, 0);
  const bossPow = (Number(p.boss_stats?.muscle || 10) * 4) + (Number(p.boss_stats?.wheels || 10) * 3);
  const totalPow = crewPow + bossPow;
  return (
    <div className="space-y-4 pb-12" data-testid="area-don-tab">
      <div className="border-b border-zinc-800 pb-3 mt-2 flex items-center justify-between gap-2">
        <h2 className="font-display text-2xl uppercase text-zinc-100 font-bold leading-tight">Area Don: {don.name}</h2>
        <Btn variant="ghost" className="py-1 px-2.5 text-[10px] font-bold border-zinc-700" onClick={() => openMore("rivals")} > War Room </Btn>
      </div>
      <Card accent="red" className="p-4 bg-zinc-950/80 border-blood/50">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {(() => {
              const donPersona = getAreaDonPersona(don);
              return (<Portrait look={donPersona.look} gender={donPersona.gender} size={52} className="!rounded-[6px] !border-rose-500/85 !bg-[#1A1E26] shrink-0" title={don.name} />);
            })()}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display text-xl uppercase font-black text-zinc-100">{don.name}</span>
                <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded bg-blood/20 text-rose-300 border border-blood/40 font-bold tabular-nums"> Defeats: {don.defeatedCount || 0} </span>
              </div>
              <div className="mt-2 space-y-1">
                <div className="text-xs text-zinc-300 flex items-center gap-1.5">
                  <span className="text-zinc-500 uppercase font-mono text-[10px]">Archetype:</span>
                  <b className="text-amber-400">{don.archetypeName || don.archetypeId}</b>
                </div>
                <div className="text-xs text-zinc-300 flex items-center gap-1.5">
                  <span className="text-zinc-500 uppercase font-mono text-[10px]">Tactic:</span>
                  <b className="text-rose-400">{don.tacticName || don.tacticId}</b>
                </div>
                <div className="text-xs text-zinc-300 flex items-center gap-1.5 font-mono tabular-nums">
                  <span className="text-zinc-500 uppercase text-[10px]">Stronghold Def:</span>
                  <b className={effectiveDonDef > baseDonDef ? "text-red-400" : "text-zinc-200"}>{effectiveDonDef} DEF</b>
                  {effectiveDonDef > baseDonDef && (
                    <span className="text-[10px] text-amber-400">(+{effectiveDonDef - baseDonDef} from {linkedRackets.length} Rival Racket{linkedRackets.length === 1 ? "" : "s"})</span>
                  )}
                </div>
                {don.tacticDesc && (<div className="text-[11px] text-zinc-400 flex items-start gap-1.5 pt-0.5"> <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" /> <span>{don.tacticDesc}</span> </div>)}
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[10px] uppercase font-mono text-zinc-500 block">Dirty Bounty</span>
            <span className="text-base font-mono font-black text-gold tabular-nums"> {cedi(don.bounty || 20000)} </span>
          </div>
        </div>
        <div className="mt-4 space-y-1">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-zinc-400 flex items-center gap-1"><Heart className="h-3 w-3 text-blood" /> Don Health</span>
            <span className="font-bold text-zinc-200">{don.hp} / {don.maxHp} HP ({hpPct}%)</span>
          </div>
          <Bar pct={hpPct} color="blood" className="h-2 rounded-full" />
        </div>
        <EnemyCrewStrip profile={donProfile} className="mt-3" testId="area-don-crew-profile" />
        <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between gap-3">
          <div className="text-[11px] font-mono text-zinc-400 tabular-nums">
            <span>Your Attack Force: </span>
            <b className="text-gold font-bold">{totalPow} PWR</b>
            <span className="text-zinc-500 text-[10px] ml-1">(Crew + Boss)</span>
          </div>
          {isDonFogLocked ? (
            <div className="inline-flex items-center gap-1.5 rounded border border-amber-500/45 bg-amber-950/35 px-3 py-2 font-mono text-[11px] font-bold uppercase text-amber-300">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>Plot #{donFog.plotNumber} Fog ({donFog.turfName})</span>
            </div>
          ) : (
            <Btn
              variant={onCd ? "ghost" : "red"}
              disabled={onCd}
              className="text-xs py-2 px-4 uppercase font-bold tracking-wider"
              onClick={() =>
                act("attack_area_don", {}, {
                  onResult: (r) => {
                    if (r?.corpseLoot) toast.success(`Looted ${r.corpseLoot.name} from ${don.name}!`);
                    if (r?.defeated) {toast.success(`Area Don toppled! Bounty claimed: ${cedi(r.bounty)} Dirty Cash!`);} else {toast.info(`Clashed with Don enforcers! Dealt ${r.damage} damage.`);}
                  },
                })
              }
            >
              <Swords className="h-4 w-4 mr-1.5" />
              {onCd ? `Regrouping (${dur(cdLeft)})` : "Attack Area Don"}
            </Btn>
          )}
        </div>
      </Card>

      {/* Autonomous Rival Rackets & Supply Lines */}
      <Card accent="gold" className="p-3.5 bg-zinc-950/80 border-amber-500/35 space-y-3" data-testid="rival-rackets-panel">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5" />
              <span>Autonomous Rival Rackets ({rackets.length})</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Clear encroaching rackets to cut Area Don defense bonuses and restore adjacent Front Shop yields. Assign an Enforcer to border Fronts to slow escalation by 60%.
            </p>
          </div>
          {truceLeftSec > 0 ? (
            <span className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-950/40 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-emerald-300 tabular-nums">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Truce Freeze · {dur(truceLeftSec)}</span>
            </span>
          ) : (
            <Btn
              variant="gold"
              disabled={big(p.clean) < big(truceOffer.cleanCost)}
              className="px-2.5 py-1.5 text-[10px] font-black uppercase"
              data-testid="sign-racket-truce-btn"
              onClick={() =>
                act("sign_racket_truce", {}, {
                  onResult: () => toast.success("6-hour Diplomatic Truce signed! Rival Racket expansion frozen."),
                })
              }
            >
              <Handshake className="h-3.5 w-3.5 mr-1" />
              <span>6h Truce ({cedi(truceOffer.cleanCost)})</span>
            </Btn>
          )}
        </div>

        {rackets.length === 0 ? (
          <div className="rounded border border-zinc-800 bg-black/30 px-3 py-2.5 text-[11px] font-mono text-zinc-400">
            All street plots clear. No encroaching Rival Rackets detected on your border fronts.
          </div>
        ) : (
          <div className="space-y-2">
            {rackets.map((r) => {
              const meta = RACKET_STAGE_META[r.stage] || RACKET_STAGE_META[1];
              const racketProfile = buildRacketEnemyProfile(r, don);
              return (
                <div
                  key={r.id}
                  data-testid={`rival-racket-row-${r.id}`}
                  className="space-y-2 rounded-[5px] border border-zinc-800 bg-[#12151E] px-3 py-2"
                  style={{ borderLeftWidth: 3, borderLeftColor: meta.colorHex }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display text-xs font-black uppercase text-zinc-100">
                          {r.targetPlotName || r.targetPlotId}
                        </span>
                        <span
                          className="rounded px-1.5 py-0.5 font-mono text-[9.5px] font-black uppercase text-black"
                          style={{ backgroundColor: meta.colorHex }}
                        >
                          {meta.label}
                        </span>
                        {r.suppressedByEnforcer && (
                          <span className="rounded border border-teal-500/40 bg-teal-950/50 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-teal-300">
                            Enforcer -60% Growth
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-zinc-400">{meta.summary}</div>
                    </div>
                    <Btn
                      variant="red"
                      className="px-2.5 py-1.5 text-[10px] font-black uppercase shrink-0"
                      data-testid={`clear-racket-btn-${r.id}`}
                      onClick={() =>
                        act("clear_rival_racket", { racketId: r.id }, {
                          onResult: (res) => {
                            if (res?.corpseLoot) toast.success(`Seized ${res.corpseLoot.name} from racket captain!`);
                            toast.success(`Supply line cut! Claimed ${cedi(res?.dirtyBounty || 0)} dirty cash.`);
                          },
                        })
                      }
                    >
                      <Swords className="h-3 w-3 mr-1" />
                      <span>Cut Supply Line</span>
                    </Btn>
                  </div>
                  <EnemyCrewStrip profile={racketProfile} compact />
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <TerritoryDefensePanel />
    </div>
  );
}

