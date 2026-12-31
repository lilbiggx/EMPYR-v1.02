import { Clock, Handshake, Lock, ShieldAlert, ShieldCheck, Swords } from "lucide-react";
import { toast } from "../../lib/toastGate";
import { useGame } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { cedi, dur } from "../../lib/fmt";
import { Btn } from "./ui";
import { getRivalLeaderPersona } from "../../lib/npcPersonas";
import { getRivalBossUnlockProgress, getRivalTierBucketLabel, getSyncedRivalGenerals, pickNextRivalTarget, resolveRaidGeneral } from "../compound/rivalBaseData";
import EnemyCrewStrip from "./EnemyCrewStrip";
import { buildEnemyProfile, buildRaidEnemyProfile } from "../../lib/enemyLoadout";
interface TerritoryDefensePanelProps {
  onOpenTruce?: (rival: any) => void;
  compact?: boolean;
}
export default function TerritoryDefensePanel({ onOpenTruce, compact = false }: TerritoryDefensePanelProps) {
  const player = useGame((s) => s.player);
  const derived = useGame((s) => s.derived);
  const config = useGame((s) => s.config);
  const openTacticalArena = useGame((s) => s.openTacticalArena);
  const openMore = useGame((s) => s.openMore);
  const now = useNow(1000);
  if (!player || !derived) return null;
  const alerts = derived.territory_alerts || {incoming_raid: null, seized_assets: [], encroaching_threats: [], active_truces: [], urgent_count: 0,};
  const rivals = Array.isArray(config?.rivals) ? config.rivals : [];
  const findRival = (id: string) => rivals.find((r: any) => r.id === id);
  const launchDefendSkirmish = (rivalId: string, label: string, rawPower: number, isReclaim = false) => {
    const rivalObj = findRival(rivalId);
    const persona = getRivalLeaderPersona(rivalId);
    const syncedGenerals = getSyncedRivalGenerals(player, rivalId);
    const gateProg = getRivalBossUnlockProgress(player, rivalId);
    const targetUnit = pickNextRivalTarget(syncedGenerals, gateProg) || syncedGenerals[0] || null;
    const enemyPower = Math.max(16, Math.round(Number(targetUnit?.stats?.power || rawPower) || 80));
    openTacticalArena({
      kind: "defend_turf_threat",
      rivalId,
      title: isReclaim ? `Reclaim ${label}` : `Repel ${rivalObj?.name || label}`,
      enemyName: targetUnit?.name || rivalObj?.boss || "Rival Enforcer",
      enemyBoss: targetUnit ? `#${targetUnit.rankNumber} ${targetUnit.rank} · ${rivalObj?.name || "Rival Crew"}` : `${rivalObj?.name || "Rival Crew"} · Turf Force`,
      enemyPower,
      enemyLook: targetUnit?.look || persona?.look,
      enemyGender: targetUnit?.gender || persona?.gender,
      enemyGear: targetUnit?.loadout,
      enemyStats: targetUnit?.crewStats,
      enemyGeneralId: targetUnit?.id,
      enemyGeneralRank: targetUnit?.rank,
      enemyTraits: [isReclaim ? "Occupied Territory" : "Turf Encroachment Squad", rivalObj?.bloc ? `Bloc: ${rivalObj.bloc}` : "Accra Underworld",],
      rewardPreview: `Win: ~${cedi(Math.floor(enemyPower * 16 + (player.level || 1) * 90))} Dirty + Reclaim Turf`,
      actionType: "defend_turf_threat",
      actionPayload: { rival: rivalId, ...(targetUnit ? { generalId: targetUnit.id, generalName: targetUnit.name } : {}) },
      onConfirmCallback: (res: any) => {
        if (res?.permadeath) {toast.error(`KIA (Permadeath): ${res.permadeath.name} was killed in action and permanently lost!`);}
        if (res?.successor) {toast.warning(`Archrival Succession: ${res.successor.successorName} took command after ${res.successor.killedName} fell!`);}
        if (res?.corpseLoot) {toast.success(`Corpse Looted: ${res.corpseLoot.name} (${String(res.corpseLoot.slot || "").toUpperCase()})!`);}
        if (res?.enemyPowerSurge) {
          const s = res.enemyPowerSurge;
          toast.warning(
            s.rankPromoted
              ? `Enemy Surge! ${s.enemyName} gained +${s.powerGain} PWR (${s.newPower}) and rose to #${s.newRankNumber} ${s.newRankLabel}!`
              : `Enemy Surge! ${s.enemyName} grew stronger (+${s.powerGain} PWR → ${s.newPower})!`
          );
        }
        if (res?.won) {
          const retakenCount = Array.isArray(res.retaken) ? res.retaken.length : 0;
          toast.success(`Turf defended! Claimed ${cedi(res.loot || 0)}${retakenCount > 0 ? ` and reclaimed ${res.retaken.join(", ")}` : ""}.`);
        } else if (res?.mutualKo) {toast.info("Turf mutual KO — both fell at 0 HP with no rewards added or deducted.");} else if (res?.isDraw) {toast.info("Turf standoff — enemy pushed back temporarily.");} else if (!res?.permadeath) {toast.error(`Skirmish lost.${res?.injuredCrew ? ` ${res.injuredCrew} admitted to Clinic.` : ""} Heat spiked.`);}
      },
    });
  };
  const launchRaidDefense = () => {
    const raid = player.raid;
    if (!raid) return;
    const rivalObj = findRival(raid.rival);
    const raidGen = resolveRaidGeneral(player, raid);
    const raidTierLabel = getRivalTierBucketLabel(raid.tierBucket || "low");
    const persona = getRivalLeaderPersona(raid.rival);
    openTacticalArena({
      kind: "confront_raid",
      rivalId: raid.rival,
      title: `Defend Compound vs ${rivalObj?.name || "Raiders"}`,
      enemyName: raidGen?.name || rivalObj?.name || "Rival Raiders",
      enemyBoss: raidGen ? `${raidGen.rank} · ${rivalObj?.name || "Raiders"}` : raid.generalRank || "Raid Commander",
      enemyPower: raid.attack,
      enemyLook: raidGen?.look || persona?.look,
      enemyGender: raidGen?.gender || persona?.gender,
      enemyGear: raidGen?.loadout,
      enemyStats: raidGen?.crewStats,
      enemyGeneralId: raidGen?.id || raid.generalId,
      enemyGeneralRank: raidGen?.rank || raid.generalRank,
      enemyTraits: [`${raidTierLabel} Raid Squad`, "Live Perimeter Defense"],
      rewardPreview: `Defend vault & seize ~${cedi(Math.floor(raid.attack * 25 + (player.level || 1) * 60))} Dirty`,
      actionType: "confront_raid",
      actionPayload: {},
    });
  };
  const triggerTruce = (rivalId: string) => {
    const rivalObj = findRival(rivalId);
    if (!rivalObj) return;
    if (onOpenTruce) {onOpenTruce(rivalObj);} else {openMore("rivals");}
  };
  const hasAlerts = Boolean(alerts.incoming_raid) || alerts.seized_assets.length > 0 || alerts.encroaching_threats.length > 0;
  const hasTruces = alerts.active_truces.length > 0;
  if (!hasAlerts && !hasTruces) {
    return (
      <div className="rounded-[4px] border border-emerald-500/35 bg-emerald-950/20 px-3 py-2 flex items-center justify-between gap-2 text-xs" data-testid="territory-defense-clear" >
        <div className="flex items-center gap-2 text-emerald-300 font-semibold min-w-0">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="truncate">Perimeter Clear · No Active Rival Encroachments</span>
        </div>
        <span className="font-mono text-[10px] text-zinc-400 shrink-0 tabular-nums"> DEF {derived.defence || 0} </span>
      </div>
    );
  }
  return (
    <div className="rounded-[6px] border border-zinc-700/90 bg-zinc-950/85 p-3 space-y-2.5" data-testid="territory-defense-panel" >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldAlert className={`h-4 w-4 shrink-0 ${hasAlerts ? "text-rose-400" : "text-emerald-400"}`} />
          <span className="font-display text-xs uppercase tracking-wider font-bold text-zinc-100 truncate">Territory Defense & Truce Watch</span>
        </div>
        <span className="font-mono text-[10px] font-bold text-zinc-400 shrink-0 tabular-nums">
          {alerts.urgent_count} Alert{alerts.urgent_count === 1 ? "" : "s"} · {alerts.active_truces.length} Truce{alerts.active_truces.length === 1 ? "" : "s"}
        </span>
      </div>
      {alerts.incoming_raid && (() => {
        const left = Math.max(0, Number(alerts.incoming_raid.resolveAt || 0) - now);
        const raidRival = findRival(alerts.incoming_raid.rivalId);
        const raidGen = player.raid ? resolveRaidGeneral(player, player.raid) : null;
        const raidProfile = buildRaidEnemyProfile(
          player.raid || { rival: alerts.incoming_raid.rivalId, attack: alerts.incoming_raid.attack, tierBucket: "low" },
          raidRival,
          raidGen
        );
        return (
          <div className="rounded-[4px] border border-rose-500/60 bg-rose-950/35 p-2.5 space-y-2" data-testid="territory-alert-raid" >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-rose-200 truncate">Incoming Raid: {alerts.incoming_raid.rivalName}</div>
                <div className="text-[10.5px] font-mono text-zinc-300 tabular-nums"> ETA {dur(left)} · ATK ~{alerts.incoming_raid.attack} vs Your DEF {derived.defence || 0} </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Btn variant="red" className="py-1 px-2.5 text-[10.5px] font-bold" disabled={Boolean(derived.is_arrested)} onClick={launchRaidDefense} data-testid="territory-defend-raid-btn" >
                  <Swords className="h-3 w-3" />
                  <span>Defend</span>
                </Btn>
                <Btn variant="ghost" className="py-1 px-2 text-[10.5px] border-amber-500/45 text-amber-300" onClick={() => triggerTruce(alerts.incoming_raid.rivalId)} data-testid="territory-truce-raid-btn" >
                  <Handshake className="h-3 w-3" />
                  <span>Truce</span>
                </Btn>
              </div>
            </div>
            <EnemyCrewStrip profile={raidProfile} compact />
          </div>
        );
      })()}
      {alerts.seized_assets.map((asset: any) => {
        const rPow = derived.rival_powers?.[asset.rivalId] || 100;
        return (
          <div key={asset.key} className="rounded-[4px] border border-rose-500/45 bg-rose-950/20 p-2.5 flex flex-wrap items-center justify-between gap-2" data-testid={`territory-alert-seized-${asset.id}`} >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-200">
                <Lock className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                <span className="truncate">{asset.name} Seized by {asset.rivalName}</span>
              </div>
              <div className="text-[10.5px] text-zinc-400">Revenue frozen until reclaimed or settled by peace treaty</div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Btn
                variant="red"
                className="py-1 px-2.5 text-[10.5px] font-bold"
                disabled={Boolean(derived.is_arrested)}
                onClick={() => launchDefendSkirmish(asset.rivalId, asset.name, rPow, true)}
                data-testid={`territory-reclaim-btn-${asset.id}`}
              >
                <Swords className="h-3 w-3" />
                <span>Reclaim</span>
              </Btn>
              <Btn variant="ghost" className="py-1 px-2 text-[10.5px] border-amber-500/45 text-amber-300" onClick={() => triggerTruce(asset.rivalId)} > <Handshake className="h-3 w-3" /> <span>Treaty</span> </Btn>
            </div>
          </div>
        );
      })}
      {(!compact ? alerts.encroaching_threats : alerts.encroaching_threats.slice(0, 2)).map((thr: any) => {
        const synced = getSyncedRivalGenerals(player, thr.rivalId);
        const gateProg = getRivalBossUnlockProgress(player, thr.rivalId);
        const targetUnit = pickNextRivalTarget(synced, gateProg) || synced[0] || null;
        const thrProfile = buildEnemyProfile({
          id: targetUnit?.id || `threat_${thr.rivalId}`,
          name: targetUnit?.name || thr.rivalName,
          title: targetUnit?.rank || "Turf Enforcer",
          category: "rival_general",
          power: Number(targetUnit?.stats?.power || thr.rivalPower || 85),
          role: targetUnit?.role || targetUnit?.rank || "Enforcer",
          existingLoadout: targetUnit?.loadout,
          look: targetUnit?.look,
          gender: targetUnit?.gender,
        });
        return (
          <div key={thr.rivalId} className="rounded-[4px] border border-amber-500/45 bg-amber-950/20 p-2.5 space-y-2" data-testid={`territory-alert-threat-${thr.rivalId}`} >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-amber-200 truncate">{thr.rivalName} Mobilizing ({thr.bloc})</div>
                <div className="text-[10.5px] font-mono text-zinc-400 tabular-nums">{thr.isAlliancePact ? `Grudge ${thr.grudge}/100 · Alliance Raid Risk` : `${thr.uncheckedDays}d unchecked · Turf seizure risk`}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Btn
                  variant="gold"
                  className="py-1 px-2.5 text-[10.5px] font-bold"
                  disabled={Boolean(derived.is_arrested)}
                  onClick={() => launchDefendSkirmish(thr.rivalId, thr.rivalName, thr.rivalPower, false)}
                  data-testid={`territory-skirmish-btn-${thr.rivalId}`}
                >
                  <Swords className="h-3 w-3" />
                  <span>Push Back</span>
                </Btn>
                <Btn variant="ghost" className="py-1 px-2 text-[10.5px] border-emerald-500/45 text-emerald-300" onClick={() => triggerTruce(thr.rivalId)} data-testid={`territory-truce-btn-${thr.rivalId}`} >
                  <Handshake className="h-3 w-3" />
                  <span>Truce</span>
                </Btn>
              </div>
            </div>
            <EnemyCrewStrip profile={thrProfile} compact />
          </div>
        );
      })}
      {hasTruces && (
        <div className="border-t border-zinc-800/80 pt-2 flex flex-wrap items-center gap-2" data-testid="territory-active-truces">
          {alerts.active_truces.map((t: any) => {
            const left = Math.max(0, Number(t.until || 0) - now);
            return (
              <div key={t.rivalId} className="inline-flex items-center gap-1.5 rounded-[4px] border border-emerald-500/35 bg-emerald-950/25 px-2 py-1 text-[10.5px] font-mono text-emerald-200 tabular-nums" >
                <Handshake className="h-3 w-3 text-emerald-400 shrink-0" />
                <span className="font-sans font-semibold text-zinc-100">{t.rivalName}</span>
                <span className="text-emerald-400 flex items-center gap-0.5"><Clock className="h-2.5 w-2.5" />{dur(left)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
