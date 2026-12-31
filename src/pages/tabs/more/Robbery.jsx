import { useState, useEffect, useMemo } from "react";
import { toast } from "../../../lib/toastGate";
import {computeCrewBusinessRating, getTierForRating, getPlayerBusinessMetaId, getBusinessStorageKey,} from "../../../lib/businessMetaHelpers";
import {Crosshair, Plus, Clock, Coins, Award, Skull, Target, TrendingUp, Swords, Shield, ShieldAlert, Gem, Lock,} from "lucide-react";
import { useGame } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { cedi, dur, big, fmt } from "../../../lib/fmt";
import { Btn, Card, Bar, SectionTitle, Sheet, Stat, Chip } from "../../../components/game/ui";
import { Portrait } from "../../../components/game/v9";
import { useConfirm } from "../../../components/game/ConfirmContext";
import OperationClaimModal from "../../../components/game/OperationClaimModal";
import OperationCrewConversion from "../../../components/game/OperationCrewConversion";
import { RIVALS } from "../../../data/gameData";
import { calcEffectiveDailyRate, estimateConvertedSpecialistSalary } from "../../../engine/gameEngine";
import { getRivalFogLockInfo } from "../../../engine/fogLock";
import EnemyCrewStrip from "../../../components/game/EnemyCrewStrip";
import { buildAssassinContractEnemyProfile } from "../../../lib/enemyLoadout";
export const ASSASSIN_SCHOOL_CONFIG = {
  cell_cost: 120000,
  cell_growth: 3.0,
  max_cells: 4,
  win_chance: 0.35,
  upgrades: {
    recon_net: {name: "Shadow Recon Network", desc: "-10% contract duration per level", cost: 25000, max: 10,},
    armory_cache: {name: "Silenced Ballistics Cache", desc: "+10% dirty cash bounty per level", cost: 40000, max: 10,},
  },
};
export const ASSASSIN_CONTRACTS = [
  {
    id: "contract_enforcer",
    tier: 1,
    baseChance: 0.35,
    name: "Cartel Enforcer Ambush",
    specialty: "Ambush",
    desc: "Eliminate a rival block lieutenant in a midnight alley trap.",
    dur: 300,
    cost: 30000,
    payout: 140000,
    respect: 15,
    color: "#ef4444",
  },
  {
    id: "contract_convoy",
    tier: 2,
    baseChance: 0.27,
    name: "Armored Bullion Convoy Hit",
    specialty: "Sniper",
    desc: "Long-range precision strike on a syndicate gold transport commander.",
    dur: 600,
    cost: 120000,
    payout: 620000,
    respect: 40,
    color: "#f59e0b",
  },
  {
    id: "contract_judge",
    tier: 3,
    baseChance: 0.18,
    name: "Corrupt Tribunal Poisoning",
    specialty: "Poison",
    desc: "Slip untraceable botanical toxin into a high-court fixer's private lounge.",
    dur: 1200,
    cost: 480000,
    payout: 2600000,
    respect: 120,
    color: "#10b981",
  },
  {
    id: "contract_kingpin",
    tier: 4,
    baseChance: 0.10,
    name: "Supreme Archrival Decapitation",
    specialty: "Infiltration",
    desc: "Breach a fortified penthouse compound and neutralize a cartel warlord.",
    dur: 2400,
    cost: 1600000,
    payout: 9800000,
    respect: 400,
    color: "#a855f7",
  },
];
export const ASSASSIN_ROSTER_CATALOG = [
  {
    id: "assassin_kofi_blade",
    name: 'Kofi "Nightblade" Mensah',
    codename: "Nightblade",
    title: "Zongo Alley Cutthroat",
    specialty: "Ambush",
    origin: "Kumasi / Obuasi",
    recruitCost: 25000,
    defaultRecruited: false,
    baseWinBonus: 0.12,
    baseBountyMult: 1.25,
    color: "#ef4444",
    bio: "Silent close-quarters specialist who vanishes into Zongo alley shadows before sirens sound.",
  },
  {
    id: "assassin_yaw_scope",
    name: 'Yaw "Deadeye" Bosomtwe',
    codename: "Deadeye",
    title: "Sanso Ridge Marksman",
    specialty: "Sniper",
    origin: "Obuasi Ridge",
    recruitCost: 50000,
    defaultRecruited: false,
    baseWinBonus: 0.14,
    baseBountyMult: 1.35,
    color: "#f97316",
    bio: "Former mine-security sharpshooter capable of locking down highway convoys from a kilometer out.",
  },
  {
    id: "assassin_ama_viper",
    name: 'Ama "Black Mamba" Serwaa',
    codename: "Black Mamba",
    title: "Osu Venom Alchemist",
    specialty: "Poison",
    origin: "Osu, Accra",
    recruitCost: 85000,
    defaultRecruited: false,
    baseWinBonus: 0.16,
    baseBountyMult: 1.45,
    color: "#10b981",
    bio: "Masters rare forest alkaloids and VIP lounge disguises; targets drop hours after she leaves the city.",
  },
  {
    id: "assassin_nana_wraith",
    name: 'Nana "Harbour Wraith" Osei',
    codename: "Wraith",
    title: "Ghost Infiltration Operative",
    specialty: "Infiltration",
    origin: "Tema Harbour",
    recruitCost: 240000,
    defaultRecruited: false,
    baseWinBonus: 0.20,
    baseBountyMult: 1.70,
    color: "#38bdf8",
    bio: "Bypasses biometric vault doors, laser grids, and armed compound patrols without leaving a footprint.",
  },
  {
    id: "assassin_efya_lotus",
    name: 'Efya "Iron Lotus" Boateng',
    codename: "Iron Lotus",
    title: "Diplomatic Syndicate Eliminator",
    specialty: "Poison",
    origin: "Airport Residential",
    recruitCost: 420000,
    defaultRecruited: false,
    baseWinBonus: 0.22,
    baseBountyMult: 1.85,
    color: "#ec4899",
    bio: "Infiltrates high-security gala banquets and neutralizes cartel financiers in plain sight.",
  },
  {
    id: "assassin_salifu_ghost",
    name: 'Salifu "The Bukom Ghost"',
    codename: "Bukom Ghost",
    title: "Grandmaster Contract Legend",
    specialty: "Sniper",
    origin: "Bukom Beach Docks",
    recruitCost: 650000,
    defaultRecruited: false,
    baseWinBonus: 0.25,
    baseBountyMult: 2.15,
    color: "#a855f7",
    bio: "West Africa's most feared ghost contractor. His name alone forces rival syndicates into hiding.",
  },
];
const FIELD_DRILLS = [
  {id: "rooftop_drill", name: "Bukom Rooftop Sniper Drill", desc: "Live-fire night ballistics & windage calibration over the docks.", cost: 15000, readinessGain: 18, notorietyGain: 1400, cooldownSec: 45,},
  {id: "dockyard_ambush", name: "Tema Dockyard Night Ambush", desc: "Tactical breach & silent takedown drill on smuggling guards.", cost: 45000, readinessGain: 32, notorietyGain: 4200, cooldownSec: 90,},
  {id: "black_ops_gauntlet", name: "Syndicate Black-Ops Gauntlet", desc: "High-stakes wetwork drill against fortified mercenary courses.", cost: 140000, readinessGain: 55, notorietyGain: 15000, cooldownSec: 180,},
];
export const ASSASSIN_TIER_LADDER = [
  {tier: 1, name: "Street Cutthroat", minRating: 0, maxRating: 24, baseWinBonus: 0.10, baseBountyMult: 1.20, color: "#71717a", badgeCls: "bg-zinc-700 text-zinc-100",},
  {tier: 2, name: "Shadow Marksman", minRating: 25, maxRating: 39, baseWinBonus: 0.14, baseBountyMult: 1.40, color: "#38bdf8", badgeCls: "bg-sky-700 text-white",},
  {tier: 3, name: "Silent Specialist", minRating: 40, maxRating: 55, baseWinBonus: 0.18, baseBountyMult: 1.65, color: "#10b981", badgeCls: "bg-emerald-700 text-white",},
  {tier: 4, name: "Phantom Executioner", minRating: 56, maxRating: 74, baseWinBonus: 0.23, baseBountyMult: 1.95, color: "#a855f7", badgeCls: "bg-purple-700 text-white",},
  {tier: 5, name: "Grandmaster Ghost", minRating: 75, maxRating: 9999, baseWinBonus: 0.28, baseBountyMult: 2.30, color: "#C5A059", badgeCls: "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]",},
];
const ARCH_TO_SPECIALTY = {enforcer: "Ambush", driver: "Sniper", hacker: "Poison", infiltrator: "Infiltration",};
const computeCrewAssassinRating = (crewMember) => computeCrewBusinessRating(crewMember);
const getAssassinTierForRating = (rating) => getTierForRating(ASSASSIN_TIER_LADDER, rating);
function buildDefaultSchoolMeta() {return {cells: [], up: { recon_net: 0, armory_cache: 0 }, assassins: {}, convertedAssassins: [], cellAssassins: {}, confirmedKills: 0, totalDirtyBountiesEarned: 0,};}
function normalizeSchoolMeta(raw) {
  const def = buildDefaultSchoolMeta();
  const parsed = raw && typeof raw === "object" ? raw : {};
  const convertedAssassins = Array.isArray(parsed?.convertedAssassins) ? parsed.convertedAssassins : [];
  const mergedAssassins = { ...(parsed?.assassins || {}) };
  for (const ca of convertedAssassins) {
    if (!mergedAssassins[ca.id]) {mergedAssassins[ca.id] = {recruited: true, level: 1, readiness: 45, notoriety: 1500 + (ca.tier || 1) * 800, kills: 0, contractsRun: 0, cooldownUntil: 0,};}
  }
  return {
    ...def,
    ...parsed,
    cells: Array.isArray(parsed?.cells) ? parsed.cells : def.cells,
    up: { ...def.up, ...(parsed?.up || {}) },
    assassins: mergedAssassins,
    convertedAssassins,
    cellAssassins: { ...def.cellAssassins, ...(parsed?.cellAssassins || {}) },
  };
}
function getAssassinComputedStats(assassinDef, assassinState, schoolUpgrades) {
  const lvl = Math.max(1, Number(assassinState?.level || 1));
  const readiness = Math.max(0, Math.min(100, Number(assassinState?.readiness || 0)));
  const kills = Math.max(0, Number(assassinState?.kills || 0));
  const armoryLvl = Number(schoolUpgrades?.armory_cache || 0);
  const winBonus = Math.min(0.62, (assassinDef.baseWinBonus || 0.1) + (lvl - 1) * 0.025 + (readiness / 100) * 0.12 + Math.min(0.08, kills * 0.01));
  const bountyMult = (assassinDef.baseBountyMult || 1.2) * (1 + (lvl - 1) * 0.12 + (readiness / 100) * 0.25 + armoryLvl * 0.05);
  const trainCost = Math.round(28000 * Math.pow(1.65, lvl - 1));
  return {lvl, readiness, kills, winBonus, bountyMult, trainCost,};
}
function ContractSheet({cellIdx, assignedAssassinDef, assignedAssassinStats, recruitedAssassins, schoolUpgrades, onSelectAssassin, onStartContract, onClose, onGoConvert,}) {
  const p = useGame((s) => s.player);
  const defaultBaseWin = ASSASSIN_SCHOOL_CONFIG.win_chance ?? 0.35;
  const reconLvl = Number(schoolUpgrades?.recon_net || 0);
  const armoryLvl = Number(schoolUpgrades?.armory_cache || 0);
  const unlockedRivals = useMemo(() => {
    const list = RIVALS.filter((r) => !getRivalFogLockInfo(r.id, p?.player_plots, r.name)?.locked);
    return list.length > 0 ? list : RIVALS.slice(0, 1);
  }, [p?.player_plots]);
  const [selectedRivalId, setSelectedRivalId] = useState(() => unlockedRivals[0]?.id);
  useEffect(() => {
    if (unlockedRivals.length > 0 && !unlockedRivals.some((r) => r.id === selectedRivalId)) {
      setSelectedRivalId(unlockedRivals[0].id);
    }
  }, [unlockedRivals, selectedRivalId]);
  return (
    <Sheet open onClose={onClose} testid="assassins-contract-sheet">
      <div className="space-y-3 pb-2">
        <div className="border-b border-zinc-800 pb-2">
          <div className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-gold"> CONTRACT CELL #{cellIdx + 1} · BLACK-OPS DOSSIER </div>
          <h3 className="font-display text-xl uppercase text-zinc-100 tracking-wide">Select Contract, Target & Lead Assassin</h3>
        </div>
        <div className="rounded-[5px] border border-zinc-700 bg-zinc-900 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">Assigned Cell Lead Assassin</span>
            {assignedAssassinDef && (<span className="rounded-[3px] border border-gold/40 bg-gold/12 px-1.5 py-0.5 text-[9.5px] font-mono font-bold uppercase text-gold"> {assignedAssassinDef.specialty} </span>)}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recruitedAssassins.length === 0 ? (
              <div className="w-full rounded-[4px] border border-dashed border-gold/40 bg-gold/10 p-2.5 text-xs text-zinc-200 flex items-center justify-between gap-2">
                <span>No guild assassins yet. Convert an Infiltrator crew member into a permanent guild assassin.</span>
                {onGoConvert && (
                  <button
                    type="button"
                    onClick={onGoConvert}
                    className="btn-press shrink-0 rounded-[4px] border border-gold bg-[#B57B1B] dark:bg-[#C5A059] px-2.5 py-1 text-[10px] font-black uppercase text-white dark:text-[#0E1117]"
                  >
                    Convert Crew →
                  </button>
                )}
              </div>
            ) : (
              recruitedAssassins.map(({ def, state, stats }) => {
                const isSelected = assignedAssassinDef?.id === def.id;
                return (
                  <button
                    key={def.id}
                    type="button"
                    onClick={() => onSelectAssassin(cellIdx, def.id)}
                    data-testid={`cell-${cellIdx}-select-assassin-${def.id}`}
                    className={`btn-press flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[10.5px] font-bold uppercase transition-colors ${
                      isSelected ? "border-gold bg-surface2 text-gold" : "border-zinc-700 bg-surface text-zinc-200 hover:border-gold/60"
                    }`}
                  >
                    <Crosshair className="h-3 w-3 shrink-0" />
                    <span>{def.codename}</span>
                    <span className="font-mono text-[9px] opacity-85 tabular-nums">T{def.tier || 1} · LV{state.level}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
        <div className="rounded-[5px] border border-zinc-700 bg-zinc-900 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">Target</span>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            {unlockedRivals.map((r) => {
              const isSelected = selectedRivalId === r.id;
              const grudgeVal = p.grudges?.[r.id] || 0;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRivalId(r.id)}
                  className={`btn-press flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[10.5px] font-bold uppercase transition-colors ${
                    isSelected ? "border-blood bg-blood/20 text-blood" : "border-zinc-700 bg-surface text-zinc-200 hover:border-blood/60"
                  }`}
                >
                  <Skull className="h-3 w-3 shrink-0" />
                  <span>{r.name}</span>
                  <span className="font-mono text-[9px] text-gold tabular-nums">({grudgeVal})</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {ASSASSIN_CONTRACTS.map((contract) => {
            const cantAfford = big(p?.dirty || 0) < big(contract.cost) && big(p?.clean || 0) < big(contract.cost);
            const isSpecialtyMatch = assignedAssassinDef?.specialty === contract.specialty;
            const effPayout = Math.round(contract.payout * (1 + armoryLvl * 0.1) * (assignedAssassinStats?.bountyMult || 1) * (isSpecialtyMatch ? 1.2 : 1));
            const effDur = Math.max(30, Math.floor(contract.dur * Math.pow(0.9, reconLvl)));
            const targetProfile = buildAssassinContractEnemyProfile(contract, p?.level || 1);
            return (
              <div
                key={contract.id}
                className="rounded-[5px] border border-zinc-700 bg-surface p-2.5 space-y-2 hover:border-gold transition-colors"
              >
                <button
                  type="button"
                  disabled={cantAfford || recruitedAssassins.length === 0}
                  onClick={() => onStartContract(cellIdx, contract.id, selectedRivalId)}
                  data-testid={`assassins-contract-${contract.id}`}
                  className="btn-press flex w-full items-center gap-3 text-left disabled:opacity-50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border bg-zinc-900" style={{ borderColor: contract.color }} >
                    <Target className="h-5 w-5" style={{ color: contract.color }} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-sm font-black text-zinc-100 uppercase tracking-wide">{contract.name}</span>
                      <span className="font-mono text-[9.5px] font-bold text-zinc-400 uppercase tabular-nums">T{contract.tier || 1} · {contract.specialty}</span>
                      {isSpecialtyMatch && (<span className="rounded-[3px] border border-kgreen/50 bg-kgreen/25 px-1.5 py-0.5 text-[8.5px] font-mono font-bold text-kgreen uppercase">Match</span>)}
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-mono uppercase text-zinc-300 tabular-nums">
                      <span className="flex items-center gap-1 text-zinc-400"><Clock className="h-3 w-3" />{dur(effDur)}</span>
                      <span className="flex items-center gap-1 text-gold font-bold"><Coins className="h-3 w-3" />{cedi(effPayout)}</span>
                      <span className="flex items-center gap-1 text-zinc-300"><Award className="h-3 w-3 text-gold" />+{contract.respect}</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <span className="block font-mono text-sm font-black text-gold">{cedi(contract.cost)}</span>
                  </div>
                </button>
                <EnemyCrewStrip profile={targetProfile} compact />
              </div>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
function ContractCellTile({idx, cell, now, assignedAssassinDef, assignedAssassinStats, onStart, onExecuteContract,}) {
  const contract = ASSASSIN_CONTRACTS.find((x) => x.id === cell.contractId);
  const targetProfile = contract ? buildAssassinContractEnemyProfile(contract, Math.max(1, Number(assignedAssassinStats?.lvl || 1))) : null;
  const baseWin = contract?.baseChance ?? ASSASSIN_SCHOOL_CONFIG.win_chance ?? 0.35;
  const isSpecialtyMatch = Boolean(contract && assignedAssassinDef && assignedAssassinDef.specialty === contract.specialty);
  const targetResist = targetProfile ? Math.min(0.06, Math.max(0, ((targetProfile.defense + targetProfile.stats.stealth * 2) - 45) * 0.0005)) : 0;
  const effWinChance = Math.max(0.15, Math.min(0.95, baseWin + (assignedAssassinStats?.winBonus || 0) + (isSpecialtyMatch ? 0.10 : 0) - targetResist));
  const cdUntil = Number(cell.cooldownUntil || 0);
  const onWinCooldown = !cell.contractId && now < cdUntil;
  if (onWinCooldown) {
    const cdRemaining = Math.max(0, cdUntil - now);
    const cdPct = Math.min(100, Math.max(0, Math.round(((12 * 3600 - cdRemaining) / (12 * 3600)) * 100)));
    return (
      <Card className="flex min-h-[144px] flex-col justify-between p-3 opacity-90" data-testid={`assassins-cell-${idx}`} >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-[3px] border border-blood/50 bg-blood/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-blood"> CELL #{idx + 1} · 12H LOCK </span>
            <Lock className="h-4 w-4 shrink-0 text-blood" />
          </div>
          <div className="font-display text-sm font-black uppercase tracking-wide text-zinc-100">Cell Cooldown Lock</div>
          <div className="text-[10px] font-mono text-zinc-400"> Last contract kill triggered a 12-hour extraction sweep for Cell #{idx + 1}. </div>
        </div>
        <div className="mt-2.5 space-y-1">
          <Bar pct={cdPct} color="gold" className="h-1.5" />
          <div className="flex justify-between items-center text-[10px] font-mono font-bold text-blood uppercase tabular-nums">
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{dur(cdRemaining)} left</span>
            <span className="text-zinc-400">12h Win Lock</span>
          </div>
        </div>
      </Card>
    );
  }
  if (!cell.contractId) {
    return (
      <div
        onClick={onStart}
        data-testid={`assassins-cell-${idx}`}
        className="btn-press cursor-pointer flex min-h-[144px] flex-col justify-between rounded-[6px] border border-dashed border-zinc-700 bg-surface p-3 hover:border-gold transition-colors"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-[3px] border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-gold">#{idx + 1}</span>
          {assignedAssassinDef ? (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-zinc-300 tabular-nums">
              <Crosshair className="h-3 w-3 text-gold" />
              T{assignedAssassinDef.tier || 1} {assignedAssassinDef.codename}
            </span>
          ) : (
            <span className="text-[10px] font-mono text-zinc-500">—</span>
          )}
        </div>
        <div className="my-1.5 flex flex-col items-center justify-center gap-1 py-1.5 text-center">
          <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-gold/40 bg-gold/12 text-gold"><Plus className="h-5 w-5 stroke-[2.25]" /></div>
          <span className="font-display text-sm font-black uppercase tracking-wider text-zinc-100">Dispatch</span>
        </div>
      </div>
    );
  }
  const pct = Math.min(100, Math.max(0, Math.round(((now - cell.start) / Math.max(1, cell.end - cell.start)) * 100)));
  const ready = now >= cell.end;
  return (
    <Card accent={ready ? "green" : "gold"} className="flex min-h-[144px] flex-col justify-between p-3" data-testid={`assassins-cell-${idx}`} >
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[9.5px] font-bold uppercase text-gold"> CELL #{idx + 1} </span>
              {contract?.specialty && (<span className="font-mono text-[9.5px] font-bold uppercase text-zinc-400"> · {contract.specialty} </span>)}
              {isSpecialtyMatch && (<span className="rounded-[3px] border border-kgreen/50 bg-kgreen/25 px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase text-kgreen"> Synergy </span>)}
            </div>
            <div className="mt-0.5 truncate font-display text-base font-black uppercase tracking-wide text-zinc-100"> {contract?.name || cell.contractId} </div>
          </div>
          <Target className={`h-5 w-5 shrink-0 ${ready ? "text-kgreen" : "text-gold"}`} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-zinc-300 tabular-nums">
          <span className="inline-flex items-center gap-1 font-bold">
            <Skull className="h-3 w-3 text-gold" />
            {assignedAssassinDef ? `T${assignedAssassinDef.tier || 1} ${assignedAssassinDef.codename} LV${assignedAssassinStats?.lvl || 1}` : "Operative"}
          </span>
          <span className="text-emerald-400 font-bold">{Math.round(effWinChance * 100)}%</span>
        </div>
        {targetProfile && <EnemyCrewStrip profile={targetProfile} compact />}
      </div>
      <div className="mt-2.5">
        {ready ? (
          <Btn
            variant="green"
            className="payout-hero-burst w-full h-9 text-[11px] uppercase font-black tracking-wider"
            onClick={() => onExecuteContract(idx, contract, effWinChance)}
            data-testid={`assassins-claim-btn-${idx}`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>Execute Strike</span>
          </Btn>
        ) : (
          <div className="space-y-1">
            <Bar pct={pct} color="gold" className="h-1.5" />
            <div className="flex justify-between items-center text-[10px] font-mono font-bold text-zinc-400 uppercase tabular-nums">
              <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-gold" />{dur(cell.end - now)}</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
export default function Robbery() {
  const config = useGame((s) => s.config);
  const p = useGame((s) => s.player);
  const d = useGame((s) => s.derived);
  const act = useGame((s) => s.act);
  const openMore = useGame((s) => s.openMore);
  const setTab = useGame((s) => s.setTab);
  const { confirmAction } = useConfirm();
  const now = useNow(1000);
  const [activeCell, setActiveCell] = useState(null);
  const [schoolView, setSchoolView] = useState("cells");
  const [selectedConvoyTarget, setSelectedConvoyTarget] = useState(null);
  const [claimReport, setClaimReport] = useState(null);
  const rawSchoolMeta = p?.side_businesses?.assassins_school;
  const schoolMeta = useMemo(() => normalizeSchoolMeta(rawSchoolMeta), [rawSchoolMeta]);
  const updateSchoolMeta = (updater) => {
    const curPlayer = useGame.getState().player;
    const cur = normalizeSchoolMeta(curPlayer?.side_businesses?.assassins_school);
    const next = typeof updater === "function" ? updater(cur) : updater;
    act("side_biz_op", { bizKey: "assassins_school", op: "set_state", state: next }, { silent: true });
  };
  const cells = schoolMeta.cells || [];
  const schoolUp = schoolMeta.up || { recon_net: 0, armory_cache: 0 };
  const readyIndices = cells .map((c, idx) => (c.contractId && now >= c.end ? idx : -1)) .filter((idx) => idx >= 0);
  const enrichedAssassins = useMemo(() => {
    const converted = Array.isArray(schoolMeta.convertedAssassins) ? schoolMeta.convertedAssassins : [];
    const legacyRecruited = ASSASSIN_ROSTER_CATALOG.filter((def) => Boolean(schoolMeta.assassins?.[def.id]?.recruited) && !converted.some((c) => c.id === def.id)).map((def) => ({
      ...def,
      tier: Math.max(1, Math.min(5, Math.round((def.baseWinBonus - 0.08) / 0.04))),
      tierName: getAssassinTierForRating(Math.round((def.baseWinBonus - 0.05) * 320)).name,
      crewRating: Math.round((def.baseWinBonus - 0.05) * 320),
    }));
    const allDefs = [...converted, ...legacyRecruited];
    return allDefs.map((def) => {
      const state = schoolMeta.assassins?.[def.id] || {recruited: true, level: 1, readiness: 45, notoriety: 1500 + (def.tier || 1) * 800, kills: 0, contractsRun: 0, cooldownUntil: 0,};
      const stats = getAssassinComputedStats(def, state, schoolUp);
      return { def, state: { ...state, recruited: true }, stats };
    });
  }, [schoolMeta.convertedAssassins, schoolMeta.assassins, schoolUp]);
  const recruitedAssassins = enrichedAssassins;
  const regularCrew = useMemo(() => (p?.crew || []).filter((c) => !c.merc), [p?.crew]);
  const totalNotoriety = useMemo(() => recruitedAssassins.reduce((sum, a) => sum + Number(a.state.notoriety || 0), 0), [recruitedAssassins]);
  const assignAssassinToCell = (cellIdx, assassinId) => {
    updateSchoolMeta((prev) => ({...prev, cellAssassins: {...(prev.cellAssassins || {}), [cellIdx]: assassinId,},}));
    const found = enrichedAssassins.find((a) => a.def.id === assassinId)?.def;
    if (found) {toast.success(`Assigned ${found.name} (T${found.tier || 1}) as Lead Operative for Cell #${cellIdx + 1}.`);}
  };
  const handleStartContract = (cellIdx, contractId, rivalId) => {
    const cdUntil = Number(cells[cellIdx]?.cooldownUntil || 0);
    if (now < cdUntil) {toast.info(`Cell #${cellIdx + 1} is locked for 12h after a contract win (${dur(cdUntil - now)} left).`); return;}
    const contract = ASSASSIN_CONTRACTS.find((x) => x.id === contractId);
    if (!contract) return;
    if (big(p?.dirty || 0) < big(contract.cost) && big(p?.clean || 0) < big(contract.cost)) {toast.error(`Need ${cedi(contract.cost)} to fund intel & gear for ${contract.name}.`); return;}
    const targetRivalId = rivalId || RIVALS[0]?.id;
    const res = act("music_artist_spend", {cost: contract.cost, preferDirty: true, category: "Assassins School", label: `Assassin Contract Prep: ${contract.name}`,});
    if (!res?.ok) return;
    act("assassin_contract", {rival: targetRivalId, contract: contractId === "contract_kingpin" ? "boss_hit" : contractId === "contract_enforcer" ? "kneecap" : "sabotage", skip_cost: true,}, { silent: true });
    const reconLvl = Number(schoolUp?.recon_net || 0);
    const durSeconds = Math.max(30, Math.floor(contract.dur * Math.pow(0.9, reconLvl)));
    updateSchoolMeta((prev) => {
      const nextCells = [...(prev.cells || [])];
      nextCells[cellIdx] = {contractId, rivalId: targetRivalId, start: now, end: now + durSeconds,};
      return {...prev, cells: nextCells,};
    });
    setActiveCell(null);
    toast.success(`Dispatched Cell #${cellIdx + 1} on contract: "${contract.name}" against target syndicate!`);
  };
  const handleExecuteContract = (cellIdx, contract, effWinChance, options = {}) => {
    const assignedId = schoolMeta.cellAssassins?.[cellIdx] || recruitedAssassins[0]?.def.id;
    const assignedObj = enrichedAssassins.find((a) => a.def.id === assignedId) || recruitedAssassins[0];
    const isSpecialtyMatch = Boolean(contract && assignedObj && assignedObj.def.specialty === contract.specialty);
    const won = Math.random() < effWinChance;
    const armoryLvl = Number(schoolUp?.armory_cache || 0);
    const basePayout = Math.floor((contract?.payout || 140000) * (1 + armoryLvl * 0.1));
    const bountyMult = assignedObj?.stats.bountyMult || 1;
    const totalEarned = won ? Math.round(basePayout * bountyMult * (isSpecialtyMatch ? 1.2 : 1)) : 0;
    const operativeBonusCut = won ? Math.max(0, totalEarned - basePayout) : 0;
    const respectEarned = won ? Number(contract?.respect || 15) : 0;
    const xpEarned = won ? 40 : 0;
    const readinessGain = won ? 16 : 4;
    const notorietyGain = won ? 3500 : 450;
    if (won && totalEarned > 0) {
      act("music_artist_spend", {rewardDirty: totalEarned, respect: respectEarned, category: "Assassins School", label: `Assassin Contract Dirty Bounty: ${contract?.name || "Target"}`, opWin: true, opKey: "assassins",});
    }
    updateSchoolMeta((prev) => {
      const nextCells = [...(prev.cells || [])];
      nextCells[cellIdx] = { contractId: null, start: 0, end: 0, cooldownUntil: won ? now + 12 * 3600 : 0 };
      const cur = prev.assassins?.[assignedObj?.def.id] || {};
      return {
        ...prev,
        cells: nextCells,
        confirmedKills: Number(prev.confirmedKills || 0) + (won ? 1 : 0),
        totalDirtyBountiesEarned: Number(prev.totalDirtyBountiesEarned || 0) + (won ? totalEarned : 0),
        assassins: assignedObj
          ? {
              ...prev.assassins,
              [assignedObj.def.id]: {
                ...cur,
                contractsRun: Number(cur.contractsRun || 0) + 1,
                kills: Number(cur.kills || 0) + (won ? 1 : 0),
                readiness: Math.min(100, Number(cur.readiness || 25) + readinessGain),
                notoriety: Number(cur.notoriety || 1000) + notorietyGain,
              },
            }
          : prev.assassins,
      };
    });
    const contractName = contract?.name || "Wetwork Contract";
    const operativeName = assignedObj?.def.codename || "Operative";
    const operativeLevel = assignedObj?.state.level || 1;
    if (Array.isArray(options.batchCollector)) {
      options.batchCollector.push({
        cellIdx,
        contractName,
        specialty: contract?.specialty || "Ambush",
        operativeName,
        operativeLevel,
        isSpecialtyMatch,
        won,
        effWinChance: effWinChance || contract?.baseChance || 0.35,
        basePayout: won ? basePayout : 0,
        operativeBonusCut,
        totalEarned,
        respectEarned,
        xpEarned,
        readinessGain,
        notorietyGain,
      });
      return;
    }
    setClaimReport({
      domain: "assassins",
      kind: "contract",
      success: won,
      currency: "dirty",
      kicker: won ? "Contract Strike • Target Eliminated" : "Contract Compromised • Target Escaped",
      title: contractName,
      subtitle: won
        ? `${operativeName} neutralized the target cleanly and extracted the dirty cash bounty for the syndicate.`
        : `Target slipped the security cordon. Train ${operativeName}, raise Readiness, or match a ${contract?.specialty || "specialty"} specialist.`,
      totalCash: totalEarned,
      respect: respectEarned,
      xp: xpEarned,
      details: [
        {label: "Cell", value: `#${cellIdx + 1} · ${contract?.specialty || "Ambush"}`, tone: isSpecialtyMatch ? "gold" : undefined,},
        {label: "Operative", value: `${operativeName} LV${operativeLevel}`,},
        {label: "Bounty", value: won ? cedi(basePayout) : "GH₵0", tone: won ? "gold" : "red",},
        {label: "Bonus", value: operativeBonusCut > 0 ? `+${cedi(operativeBonusCut)}` : "GH₵0", tone: operativeBonusCut > 0 ? "green" : undefined,},
      ],
      gains: assignedObj ? [{ label: "Readiness", value: `+${readinessGain}`, icon: "trend" }, { label: "Notoriety", value: `+${fmt(notorietyGain)}`, icon: "users" },] : [],
    });
  };
  const handleBuyCell = () => {
    if (cells.length >= ASSASSIN_SCHOOL_CONFIG.max_cells) return;
    const cost = Math.floor(ASSASSIN_SCHOOL_CONFIG.cell_cost * Math.pow(ASSASSIN_SCHOOL_CONFIG.cell_growth, cells.length));
    if (big(p?.clean || 0) < big(cost)) {toast.error(`Need ${cedi(cost)} clean cash to establish Contract Cell #${cells.length + 1}.`); return;}
    const res = act("music_artist_spend", {cost, cleanOnly: true, category: "Assassins School", label: `Expanded Assassin School Contract Cell #${cells.length + 1}`,});
    if (!res?.ok) return;
    updateSchoolMeta((prev) => ({...prev, cells: [...(prev.cells || []), { contractId: null, start: 0, end: 0 }],}));
    toast.success(`Established Assassin Contract Cell #${cells.length + 1}!`);
  };
  const handleUpgradeSchool = (upKey, upDef) => {
    const currentLvl = Number(schoolUp?.[upKey] || 0);
    if (currentLvl >= upDef.max) return;
    const cost = Math.round(upDef.cost * Math.pow(1.8, currentLvl));
    if (big(p?.clean || 0) < big(cost)) {toast.error(`Need ${cedi(cost)} clean cash to upgrade ${upDef.name}.`); return;}
    act(
      "music_artist_spend",
      {
        cost,
        cleanOnly: true,
        category: "Assassins School",
        label: `Upgraded Assassin School ${upDef.name} to LV${currentLvl + 1}`,
        confirmUpgrade: {title: "Confirm School Upgrade", name: upDef.name, desc: upDef.desc, level: currentLvl, nextLevel: currentLvl + 1, max: upDef.max,},
      },
      {onResult: () => {updateSchoolMeta((prev) => ({...prev, up: {...(prev.up || {}), [upKey]: currentLvl + 1,},})); toast.success(`Upgraded ${upDef.name} to LV ${currentLvl + 1}!`);},}
    );
  };
  const handleConvertCrewToAssassin = (crewMember) => {
    if (!crewMember || crewMember.merc) return;
    const arch = String(crewMember.arch || crewMember.archetype || "").toLowerCase();
    if (arch !== "infiltrator") {toast.error(`${crewMember.name} is a ${arch || "operative"} and cannot be converted. Only Infiltrators can become agents for Assassin contracts.`); return;}
    if (regularCrew.length <= 1) {toast.error("Hire at least 1 more crew member first — you cannot convert your last syndicate operative."); return;}
    const isBusy =
      crewMember.assign?.startsWith("heist") || crewMember.assign?.startsWith("listed") || crewMember.assign?.startsWith("build:") || crewMember.assign?.startsWith("trafficking:") ||
      crewMember.assign?.startsWith("project:") ||
      crewMember.status === "kidnapped";
    if (isBusy) {toast.error(`${crewMember.name} is currently unavailable (${crewMember.status === "kidnapped" ? "kidnapped" : "on active operation"}).`); return;}
    const rating = computeCrewAssassinRating(crewMember);
    const tierDef = getAssassinTierForRating(rating);
    const specialty = ARCH_TO_SPECIALTY[crewMember.arch] || "Ambush";
    const codename = String(crewMember.name || "Operative").split(" ")[0];
    const carrySalary = calcEffectiveDailyRate(crewMember);
    confirmAction(
      `Convert ${crewMember.name} Permanently?`,
      `Convert ${crewMember.name} to Tier ${tierDef.tier} ${tierDef.name} (${specialty})? Equipped gear returns to Armory.`,
      () => {
        const res = act("convert_crew", { crew_id: crewMember.id, destination: "Bukom Shadow Dojo" }, { confirmed: true });
        if (!res?.ok) {toast.error(res?.error || `Could not convert ${crewMember.name}.`); return;}
        const preConvertSalary = Number(res.result?.salary || carrySalary);
        const assassinId = `crew_assassin_${crewMember.id}_${Date.now()}`;
        const newAssassinDef = {
          id: assassinId,
          sourceCrewId: crewMember.id,
          name: crewMember.name,
          codename,
          title: `Tier ${tierDef.tier} ${tierDef.name}`,
          tier: tierDef.tier,
          tierName: tierDef.name,
          crewRating: rating,
          sourceArch: crewMember.arch || "enforcer",
          sourceLvl: crewMember.lvl || 1,
          dailyRate: preConvertSalary,
          daily_rate: preConvertSalary,
          look: crewMember.look || null,
          gender: crewMember.look?.gender || crewMember.gender || "male",
          specialty,
          origin: crewMember.origin || "Syndicate Roster",
          baseWinBonus: tierDef.baseWinBonus,
          baseBountyMult: tierDef.baseBountyMult,
          color: tierDef.color,
          bio: `Former LV ${crewMember.lvl || 1} ${String(crewMember.arch || "operative").toUpperCase()} (Rating ${rating}) permanently initiated into the Bukom Shadow Dojo as a Tier ${tierDef.tier} ${tierDef.name}.`,
        };
        updateSchoolMeta((prev) => {
          const prevConverted = Array.isArray(prev.convertedAssassins) ? prev.convertedAssassins : [];
          const nextCellAssassins = { ...(prev.cellAssassins || {}) };
          (prev.cells || []).forEach((_, idx) => {if (!nextCellAssassins[idx]) {nextCellAssassins[idx] = assassinId;}});
          return {
            ...prev,
            convertedAssassins: [newAssassinDef, ...prevConverted],
            cellAssassins: nextCellAssassins,
            assassins: {...(prev.assassins || {}), [assassinId]: {recruited: true, level: 1, readiness: 50, notoriety: 1500 + tierDef.tier * 1000, kills: 0, contractsRun: 0, cooldownUntil: 0,},},
          };
        });
        toast.success(`${crewMember.name} permanently became a Tier ${tierDef.tier} ${tierDef.name} (${specialty})!`);
      }
    );
  };
  const handleTrainAssassin = (assassinDef, state, stats) => {
    if (state.level >= 10) return;
    if (big(p?.dirty || 0) < big(stats.trainCost) && big(p?.clean || 0) < big(stats.trainCost)) {toast.error(`Need ${cedi(stats.trainCost)} for Lethal Arts & Ballistics Training.`); return;}
    const curLvl = Number(state.level || 1);
    act(
      "music_artist_spend",
      {
        cost: stats.trainCost,
        preferDirty: true,
        category: "Assassins School",
        label: `Assassin Training LV${curLvl + 1}: ${assassinDef.codename}`,
        confirmUpgrade: {
          title: "Confirm Assassin Upgrade",
          name: `${assassinDef.codename} · Lethal Arts`,
          desc: "Sharpens contract execution and boosts Readiness and Notoriety.",
          level: curLvl,
          nextLevel: Math.min(10, curLvl + 1),
          max: 10,
        },
      },
      {
        onResult: () => {
          updateSchoolMeta((prev) => ({
            ...prev,
            assassins: {
              ...prev.assassins,
              [assassinDef.id]: {...prev.assassins[assassinDef.id], level: Math.min(10, curLvl + 1), readiness: Math.min(100, Number(state.readiness || 25) + 12), notoriety: Number(state.notoriety || 1000) + 1800,},
            },
          }));
          toast.success(`${assassinDef.codename} trained to LV ${curLvl + 1}! Contract win chance & dirty bounty multiplier increased.`);
        },
      }
    );
  };
  const handleRunFieldDrill = (assassinDef, state, _stats, drill) => {
    if (now < Number(state.cooldownUntil || 0)) {toast.info(`${assassinDef.codename} is recovering in the safehouse (${dur(state.cooldownUntil - now)} left).`); return;}
    if (big(p?.dirty || 0) < big(drill.cost) && big(p?.clean || 0) < big(drill.cost)) {toast.error(`Need ${cedi(drill.cost)} munitions fee for ${drill.name}.`); return;}
    const res = act("music_artist_spend", {cost: drill.cost, preferDirty: true, category: "Assassins School", label: `Assassin Field Drill: ${drill.name} (${assassinDef.codename})`,});
    if (!res?.ok) return;
    updateSchoolMeta((prev) => ({
      ...prev,
      assassins: {
        ...prev.assassins,
        [assassinDef.id]: {
          ...prev.assassins[assassinDef.id],
          readiness: Math.min(100, Number(state.readiness || 20) + drill.readinessGain),
          notoriety: Number(state.notoriety || 1000) + drill.notorietyGain,
          cooldownUntil: now + drill.cooldownSec,
        },
      },
    }));
    toast.success(`${assassinDef.codename} completed ${drill.name} (+${drill.readinessGain} Readiness, +${fmt(drill.notorietyGain)} Fear).`);
  };
  const robberies = p?.robberies || [];
  const globalCdLeft = d?.robbery_global_left || 0;
  const currentPower = d?.power || 0;
  const currentDefense = d?.defence || 0;
  const handleStartConvoy = (target) => {act("robbery_start", { target_id: target.id }, {onResult: () => {toast.success(`Convoy strike initiated on ${target.name}!`); setSelectedConvoyTarget(null);},});};
  const handleClaimConvoy = (robId, targetObj) => {
    act("robbery_claim", { robbery_id: robId }, {
      onResult: (r) => {
        const busted = Boolean(r?.arrested);
        const rewardAmt = busted ? 0 : Number(r?.reward || 0);
        setClaimReport({
          domain: "assassins",
          kind: "convoy",
          success: !busted,
          currency: "dirty",
          kicker: busted ? "Convoy Hit • Police Interception" : "Convoy Hit • Dirty Loot Secured",
          title: targetObj?.name || "Armored Convoy Strike",
          subtitle: busted ? "Ghana Police intercepted the strike team during extraction — the dirty cash loot was seized." : "Your strike crew cracked the armored escort and extracted the dirty cash haul cleanly.",
          totalCash: rewardAmt,
          respect: 0,
          xp: 0,
          details: [
            { label: "Target Convoy", value: targetObj?.name || "Armored Convoy" },
            {label: "Extraction Status", value: busted ? "BUSTED / SEIZED" : "EXTRACTED CLEAN", tone: busted ? "red" : "gold",},
            {label: "Crew Power / Defense", value: `${fmt(currentPower)} PWR • ${fmt(currentDefense)} DEF`,},
            ...(targetObj?.min_reward && targetObj?.max_reward ? [{label: "Expected Haul Range", value: `${cedi(targetObj.min_reward)} - ${cedi(targetObj.max_reward)}`,},] : []),
          ],
        });
      },
    });
  };
  const activeCellAssassinId = activeCell !== null ? schoolMeta.cellAssassins?.[activeCell] || recruitedAssassins[0]?.def.id : null;
  const activeCellAssassinObj = enrichedAssassins.find((a) => a.def.id === activeCellAssassinId) || recruitedAssassins[0];
  return (
    <div className="space-y-4 pb-12" data-testid="robbery-page">
      <Card className="p-0 overflow-hidden">
        <div className="border-b border-zinc-800 bg-zinc-900 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-gold/40 bg-gold/12 text-gold"><Crosshair className="h-4.5 w-4.5 stroke-[2.25]" /></div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-gold">BUKOM SHADOW DOJO & BLACK-OPS GUILD</div>
              <h1 className="font-display text-lg sm:text-xl font-black uppercase tracking-wide text-zinc-100 leading-none">Assassins School & Contracts</h1>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Btn variant="ghost" onClick={() => openMore("vault")} className="h-8 px-2.5 text-[10px] font-black uppercase" title="Protect your dirty cash contract bounties in the Safehouse Vault" >
              <Lock className="h-3.5 w-3.5 text-gold" />
              <span>Stash Dirty</span>
            </Btn>
            <Btn variant="gold" onClick={() => openMore("rivals")} className="h-8 px-2.5 text-[10px] font-black uppercase" title="Deploy contracts against Rival Syndicates" >
              <Shield className="h-3.5 w-3.5" />
              <span>Rival Targets</span>
            </Btn>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 p-3">
          <Stat label="Assassins" value={`${recruitedAssassins.length}`} sub={`${fmt(totalNotoriety)}`} color="text-gold" />
          <Stat label="Cells" value={`${cells.length}/${ASSASSIN_SCHOOL_CONFIG.max_cells}`} sub={`${readyIndices.length} Ready`} color="text-zinc-100" />
          <Stat label="Kills" value={`${schoolMeta.confirmedKills || 0}`} sub={`${cedi(schoolMeta.totalDirtyBountiesEarned || 0)}`} color="text-gold" />
        </div>
      </Card>
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setSchoolView("cells")}
          data-testid="assassins-tab-cells"
          className={`btn-press flex items-center justify-center gap-1.5 rounded-[4px] border py-2 px-2 font-display text-xs sm:text-sm font-black uppercase tracking-wider transition-colors ${
            schoolView === "cells" ? "border-gold bg-surface2 text-gold" : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <Target className="h-4 w-4 shrink-0" />
          <span>Cells ({cells.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSchoolView("assassins")}
          data-testid="assassins-tab-roster"
          className={`btn-press flex items-center justify-center gap-1.5 rounded-[4px] border py-2 px-2 font-display text-xs sm:text-sm font-black uppercase tracking-wider transition-colors ${
            schoolView === "assassins" ? "border-gold bg-surface2 text-gold" : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <Skull className="h-4 w-4 shrink-0" />
          <span>Assassins ({recruitedAssassins.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSchoolView("convoys")}
          data-testid="assassins-tab-convoys"
          className={`btn-press flex items-center justify-center gap-1.5 rounded-[4px] border py-2 px-2 font-display text-xs sm:text-sm font-black uppercase tracking-wider transition-colors ${
            schoolView === "convoys" ? "border-gold bg-surface2 text-gold" : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <Swords className="h-4 w-4 shrink-0" />
          <span>Convoys ({config?.robberies?.length || 8})</span>
        </button>
      </div>
      {schoolView === "cells" && (
        <div className="space-y-4">
          <SectionTitle title="Contract Cells & Dojo Infrastructure" right={<span className="text-[10px] font-mono font-bold text-gold"> Pays Dirty Cash + Respect </span>} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Card className="p-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono font-bold text-zinc-400 uppercase">Expand Cells</div>
                <div className="font-display text-lg font-black text-zinc-100">{cells.length} / {ASSASSIN_SCHOOL_CONFIG.max_cells} Cells</div>
                <div className="text-[10px] font-mono text-zinc-400">Run multiple wetwork contracts in parallel</div>
              </div>
              <Btn
                variant="gold"
                disabled={cells.length >= ASSASSIN_SCHOOL_CONFIG.max_cells || big(p?.clean || 0) < big(Math.floor(ASSASSIN_SCHOOL_CONFIG.cell_cost * Math.pow(ASSASSIN_SCHOOL_CONFIG.cell_growth, cells.length)))}
                onClick={handleBuyCell}
                className="h-8 px-2.5 text-[10px] uppercase font-black shrink-0"
                data-testid="assassins-buy-cell-btn"
              >
                <Plus className="h-3.5 w-3.5" />
                <span> {cells.length >= ASSASSIN_SCHOOL_CONFIG.max_cells ? "Max" : `${cedi(Math.floor(ASSASSIN_SCHOOL_CONFIG.cell_cost * Math.pow(ASSASSIN_SCHOOL_CONFIG.cell_growth, cells.length)))} Clean`} </span>
              </Btn>
            </Card>
            {Object.entries(ASSASSIN_SCHOOL_CONFIG.upgrades).map(([upKey, upDef]) => {
              const currentLvl = Number(schoolUp?.[upKey] || 0);
              const cost = Math.round(upDef.cost * Math.pow(1.8, currentLvl));
              const maxed = currentLvl >= upDef.max;
              const cantAfford = big(p?.clean || 0) < big(cost);
              return (
                <Card key={upKey} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono font-black text-gold uppercase">LV {currentLvl}/{upDef.max}</div>
                    <div className="font-display text-sm font-black uppercase text-zinc-100 truncate">{upDef.name}</div>
                  </div>
                  <Btn
                    variant="green"
                    disabled={maxed || cantAfford}
                    onClick={() => handleUpgradeSchool(upKey, upDef)}
                    className="h-8 px-2.5 text-[10px] uppercase font-black shrink-0"
                    data-testid={`assassins-upgrade-${upKey}`}
                  >
                    {maxed ? "Max" : cedi(cost)}
                  </Btn>
                </Card>
              );
            })}
          </div>
          {readyIndices.length > 1 && (
            <Btn
              variant="green"
              className="w-full h-10 text-xs font-black uppercase tracking-wider"
              onClick={() => {
                const batchCollector = [];
                readyIndices.forEach((idx) => {
                  const c = cells[idx];
                  const contract = ASSASSIN_CONTRACTS.find((x) => x.id === c?.contractId);
                  const aId = schoolMeta.cellAssassins?.[idx] || recruitedAssassins[0]?.def.id;
                  const aObj = enrichedAssassins.find((x) => x.def.id === aId) || recruitedAssassins[0];
                  const effWin = Math.min(0.95, (contract?.baseChance ?? ASSASSIN_SCHOOL_CONFIG.win_chance ?? 0.35) + (aObj?.stats.winBonus || 0) + (contract && aObj?.def.specialty === contract.specialty ? 0.1 : 0));
                  handleExecuteContract(idx, contract, effWin, { batchCollector });
                });
                if (batchCollector.length > 0) {
                  const killsCount = batchCollector.filter((x) => x.won).length;
                  const totalCash = batchCollector.reduce((s, x) => s + x.totalEarned, 0);
                  const totalBase = batchCollector.reduce((s, x) => s + x.basePayout, 0);
                  const totalOpBonus = batchCollector.reduce((s, x) => s + x.operativeBonusCut, 0);
                  const totalRespect = batchCollector.reduce((s, x) => s + x.respectEarned, 0);
                  const totalXp = batchCollector.reduce((s, x) => s + x.xpEarned, 0);
                  const totalNotorietyGain = batchCollector.reduce((s, x) => s + x.notorietyGain, 0);
                  setClaimReport({
                    domain: "assassins",
                    kind: "batch",
                    success: killsCount > 0,
                    currency: "dirty",
                    kicker: `Batch Syndicate Strike • ${batchCollector.length} Cells`,
                    title: killsCount > 0 ? `${killsCount}/${batchCollector.length} Targets Eliminated` : `0/${batchCollector.length} Contracts Completed`,
                    subtitle:
                      killsCount > 0
                        ? `Executed ${batchCollector.length} active contract cells. ${killsCount} target${killsCount > 1 ? "s were" : " was"} eliminated for dirty cash bounties.`
                        : `All ${batchCollector.length} targets escaped the cordon. Train your operatives, raise Readiness, or match Specialties.`,
                    totalCash,
                    respect: totalRespect,
                    xp: totalXp,
                    details: [
                      {label: "Contract Success Rate", value: `${killsCount} / ${batchCollector.length} Confirmed Kills`, tone: killsCount > 0 ? "gold" : "red",},
                      {label: "Combined Base Bounties", value: cedi(totalBase), tone: totalBase > 0 ? "gold" : undefined,},
                      {label: "Operative & Synergy Cuts", value: totalOpBonus > 0 ? `+${cedi(totalOpBonus)}` : "GH₵0", tone: totalOpBonus > 0 ? "green" : undefined,},
                    ],
                    gains: [{ label: "Guild Notoriety", value: `+${fmt(totalNotorietyGain)}`, icon: "users" }, { label: "Confirmed Kills", value: `+${killsCount}`, icon: "coins" },],
                    itemsTitle: "Cell-by-Cell Strike Log",
                    items: batchCollector.map((it) => ({
                      name: `Cell #${it.cellIdx + 1}: ${it.contractName}`,
                      meta: `${it.operativeName} LV${it.operativeLevel} · ${it.specialty}`,
                      success: it.won,
                      rightPrimary: it.won ? `+${cedi(it.totalEarned)}` : "ESCAPED",
                      rightSecondary: it.won ? `+${it.respectEarned} Rep • Dirty` : `+${fmt(it.notorietyGain)} Fear`,
                    })),
                  });
                }
              }}
              data-testid="assassins-claim-all-btn"
            >
              <Crosshair className="h-4 w-4" />
              <span>Execute All Ready Contracts ({readyIndices.length})</span>
            </Btn>
          )}
          {cells.length === 0 ? (
            <Card className="p-5 text-center space-y-3 border-dashed border-zinc-700">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[5px] border border-gold/40 bg-gold/12 text-gold"><Target className="h-5 w-5" /></div>
              <div>
                <h3 className="font-display text-base font-black uppercase text-zinc-100">No Contract Cells Established</h3>
                <p className="text-xs text-zinc-400 max-w-md mx-auto mt-1">Establish your first Contract Cell and convert an Infiltrator crew member into a guild assassin to launch contracts.</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Btn
                  variant="gold"
                  disabled={big(p?.clean || 0) < big(Math.floor(ASSASSIN_SCHOOL_CONFIG.cell_cost * Math.pow(ASSASSIN_SCHOOL_CONFIG.cell_growth, cells.length)))}
                  onClick={handleBuyCell}
                  className="h-9 px-3 text-xs font-black uppercase"
                  data-testid="assassins-buy-first-cell-btn"
                >
                  <Plus className="h-4 w-4" />
                  <span> Buy Cell #1 ({cedi(Math.floor(ASSASSIN_SCHOOL_CONFIG.cell_cost * Math.pow(ASSASSIN_SCHOOL_CONFIG.cell_growth, cells.length)))} Clean) </span>
                </Btn>
                <Btn variant="ghost" onClick={() => setSchoolView("assassins")} className="h-9 px-3 text-xs font-black uppercase" > <Skull className="h-4 w-4" /> <span>Convert Crew to Assassin</span> </Btn>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {cells.map((cell, idx) => {
                const assignedId = schoolMeta.cellAssassins?.[idx] || recruitedAssassins[0]?.def.id;
                const assignedObj = enrichedAssassins.find((a) => a.def.id === assignedId) || recruitedAssassins[0];
                return (
                  <div key={idx} className="space-y-1.5">
                    <ContractCellTile
                      idx={idx}
                      cell={cell}
                      now={now}
                      assignedAssassinDef={assignedObj?.def}
                      assignedAssassinStats={assignedObj?.stats}
                      onStart={() => {
                        const cdUntil = Number(cell.cooldownUntil || 0);
                        if (now < cdUntil) {toast.info(`Cell #${idx + 1} is locked for 12h after a contract win (${dur(cdUntil - now)} left).`); return;}
                        setActiveCell(idx);
                      }}
                      onExecuteContract={handleExecuteContract}
                    />
                    <div className="flex items-center justify-between gap-1.5 rounded-[5px] border border-zinc-700 bg-zinc-900 px-2.5 py-1.5">
                      <span className="text-[9.5px] font-mono font-bold uppercase text-zinc-400 shrink-0">Lead:</span>
                      <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                        {recruitedAssassins.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => setSchoolView("assassins")}
                            className="btn-press rounded-[3px] border border-gold bg-[#B57B1B] dark:bg-[#C5A059] px-2 py-0.5 text-[9.5px] font-mono font-black uppercase text-white dark:text-[#0E1117] whitespace-nowrap"
                          >
                            Convert Infiltrator →
                          </button>
                        ) : (
                          recruitedAssassins.map(({ def }) => {
                            const active = assignedObj?.def.id === def.id;
                            return (
                              <button
                                key={def.id}
                                type="button"
                                onClick={() => assignAssassinToCell(idx, def.id)}
                                className={`btn-press rounded-[3px] border px-2 py-0.5 text-[9.5px] font-mono font-bold uppercase whitespace-nowrap transition-colors ${
                                  active ? "border-gold bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "border-zinc-700 bg-surface text-zinc-300 hover:border-gold/60"
                                }`}
                              >
                                T{def.tier || 1} {def.codename} ({def.specialty})
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {schoolView === "assassins" && (
        <div className="space-y-5" data-testid="assassins-roster-meta">
          <OperationCrewConversion
            sectionTestId="convert-crew-section"
            cardTestIdPrefix="convert-crew-card"
            btnTestIdPrefix="convert-crew-btn"
            kicker="Permanent Initiation"
            title="Convert Crew to Assassin"
            tierLadder={ASSASSIN_TIER_LADDER}
            regularCrew={regularCrew}
            player={p}
            config={config}
            requiredArchetype="infiltrator"
            operationLabel="Assassin"
            computeRating={computeCrewAssassinRating}
            getTierForRating={getAssassinTierForRating}
            getSpecialty={(c) => ARCH_TO_SPECIALTY[c.arch] || "Ambush"}
            formatMetrics={(tierDef) => ({line1: `T${tierDef.tier}`, line2: tierDef.name, line3: "",})}
            onConvert={handleConvertCrewToAssassin}
            onOpenCrew={() => setTab("crew")}
          />
          <div className="space-y-3">
            <SectionTitle
              title={`Assassins (${recruitedAssassins.length})`}
            />
            {recruitedAssassins.length === 0 ? (
              <Card className="p-5 text-center space-y-2 border-dashed border-zinc-700">
                <Skull className="h-7 w-7 text-zinc-500 mx-auto" />
                <div className="font-display text-base font-black uppercase text-zinc-100">No Guild Assassins Yet</div>
                <p className="text-xs text-zinc-400 max-w-md mx-auto">Select an eligible Infiltrator above to permanently initiate them into the Assassins Guild.</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {recruitedAssassins.map(({ def, state, stats }) => {
                  const onCooldown = now < Number(state.cooldownUntil || 0);
                  const assignedCellIdx = Object.entries(schoolMeta.cellAssassins || {}).find(([cIdx, aId]) => Number(cIdx) < cells.length && aId === def.id)?.[0];
                  return (
                    <Card key={def.id} accent="gold" className="p-3 space-y-2.5" data-testid={`assassin-card-${def.id}`} >
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {def.look ? (
                            <Portrait
                              crew={{ name: def.name, look: def.look, arch: def.sourceArch }}
                              player={p}
                              config={config}
                              gender={def.gender}
                              size={44}
                              className="border border-zinc-700 rounded-[5px] bg-zinc-900 shrink-0"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px] border bg-zinc-900 text-white" style={{ borderColor: def.color }} >
                              <Skull className="h-5 w-5" style={{ color: def.color }} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="font-display text-base font-black uppercase tracking-wide text-zinc-100">{def.name}</h3>
                              <span className="rounded-[3px] border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tabular-nums" style={{ color: def.color }} >
                                T{def.tier || 1} · LV {state.level}
                              </span>
                              {assignedCellIdx !== undefined && (
                                <span className="rounded-[3px] border border-gold/40 bg-gold/12 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-gold"> Cell #{Number(assignedCellIdx) + 1} </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10.5px] font-mono text-zinc-400 tabular-nums">
                              <span className="text-gold font-bold">{def.specialty}</span>
                              <span>·</span>
                              <span>{def.tierName || "Assassin"}</span>
                              <span>·</span>
                              <span className="text-zinc-300">{cedi(estimateConvertedSpecialistSalary(def))}</span>
                            </div>
                          </div>
                        </div>
                        <Btn
                          variant="gold"
                          disabled={state.level >= 10}
                          onClick={() => handleTrainAssassin(def, state, stats)}
                          data-testid={`train-assassin-${def.id}`}
                          className="h-8 px-3 text-[10.5px] font-black shrink-0 tabular-nums"
                        >
                          <TrendingUp className="h-3.5 w-3.5" />
                          <span> {state.level >= 10 ? "MAX" : `LV${state.level + 1} · ${cedi(stats.trainCost)}`} </span>
                        </Btn>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 p-2">
                          <div className="text-[9.5px] font-bold uppercase text-zinc-400">Kills</div>
                          <div className="text-sm font-black text-zinc-100">{state.kills || 0}/{state.contractsRun || 0}</div>
                        </div>
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 p-2">
                          <div className="text-[9.5px] font-bold uppercase text-zinc-400">Fear</div>
                          <div className="text-sm font-black text-gold">{fmt(state.notoriety || 0)}</div>
                        </div>
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 p-2">
                          <div className="text-[9.5px] font-bold uppercase text-zinc-400">Ready</div>
                          <div className="text-sm font-black text-kgreen">{stats.readiness}</div>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tabular-nums">
                          <span className="text-zinc-400">{stats.readiness}</span>
                          {onCooldown ? (<span className="text-gold">{dur(state.cooldownUntil - now)}</span>) : (<span className="text-kgreen">Ready</span>)}
                        </div>
                        <Bar pct={stats.readiness} color="gold" className="h-1.5" />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
                        {FIELD_DRILLS.map((drill) => (
                          <button
                            key={drill.id}
                            type="button"
                            disabled={onCooldown}
                            onClick={() => handleRunFieldDrill(def, state, stats, drill)}
                            data-testid={`assassin-${def.id}-drill-${drill.id}`}
                            className="btn-press flex flex-col justify-between rounded-[4px] border border-zinc-700 bg-zinc-900 p-2 text-left hover:border-gold disabled:opacity-50 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display text-xs font-black uppercase text-zinc-100 truncate">{drill.name}</span>
                              <span className="text-[9.5px] font-mono font-bold text-kgreen shrink-0 tabular-nums">+{drill.readinessGain}</span>
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[10px] font-mono font-bold tabular-nums">
                              <span className="text-gold">{cedi(drill.cost)}</span>
                              <span className="text-zinc-400">+{fmt(drill.notorietyGain)}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
      {schoolView === "convoys" && (
        <div className="space-y-4">
          <SectionTitle kicker="High-Stakes Convoy Ambush" title="Armored Convoy Targets" />
          <div className="rounded-[5px] border border-zinc-700 bg-surface p-3">
            <div className="flex items-center justify-between gap-3 tabular-nums">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Swords className="h-4 w-4 text-gold shrink-0" />
                  <div>
                    <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400">PWR</div>
                    <div className="font-display text-lg text-zinc-100 leading-none">{currentPower.toLocaleString()}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-sky-400 shrink-0" />
                  <div>
                    <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400">DEF</div>
                    <div className="font-display text-lg text-zinc-100 leading-none">{currentDefense.toLocaleString()}</div>
                  </div>
                </div>
              </div>
              {globalCdLeft > 0 && (
                <div className="text-right shrink-0">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-blood mb-0.5 flex items-center justify-end gap-1"><Clock className="h-3 w-3" /> CD</div>
                  <div className="font-mono text-sm font-bold text-blood">{dur(globalCdLeft)}</div>
                </div>
              )}
            </div>
          </div>
          {robberies.length > 0 && (
            <div className="space-y-2">
              <span className="font-display text-xs uppercase tracking-wider text-gold font-bold">Active Convoy Operation</span>
              {robberies.map((r) => {
                const target = config?.robberies?.find((x) => x.id === r.target);
                const remaining = Math.max(0, r.end - now);
                const isReady = remaining === 0;
                return (
                  <Card key={r.id} accent={isReady ? "good" : "gold"} className="p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-display text-sm font-bold text-zinc-100"> {target?.name || r.target} </div>
                        <div className="text-[10px] text-zinc-400 font-mono mt-0.5 tabular-nums">{isReady ? "READY FOR DIRTY CASH PAYOUT" : `Time remaining: ${dur(remaining)}`}</div>
                      </div>
                      {isReady ? (
                        <Btn variant="good" onClick={() => handleClaimConvoy(r.id, target)} className="payout-hero-burst px-4 py-2 text-[10px] font-black uppercase" > Claim Dirty Cash </Btn>
                      ) : (
                        <div className="text-right"><Chip variant="gold">In Progress</Chip></div>
                      )}
                    </div>
                    {!isReady && (<Bar pct={r.end > r.start ? ((now - r.start) / (r.end - r.start)) * 100 : 0} className="mt-2" />)}
                  </Card>
                );
              })}
            </div>
          )}
          <div className="space-y-3">
            {(config?.robberies || []).map((t) => {
              const isSelected = selectedConvoyTarget?.id === t.id;
              const canAfford = big(p?.dirty || 0) >= big(t.cost);
              const hasPower = currentPower >= t.minPower;
              const hasDefense = currentDefense >= (t.minDefense || 0);
              const cdLeft = Math.max(0, (p?.cooldowns?.robbery_by?.[t.id] || 0) - now);
              const isCoolingDown = cdLeft > 0 || globalCdLeft > 0;
              const isLocked = robberies.length > 0;
              return (
                <Card key={t.id} accent={isSelected ? "gold" : "zinc"} className={`p-3 transition-opacity ${isLocked && !isSelected ? "opacity-50" : ""}`} >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className="font-display text-sm font-bold text-zinc-100 truncate">{t.name}</span>
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded border border-amber-600/60 bg-amber-950/40 text-amber-400 shrink-0">T{t.tier}</span>
                        {cdLeft > 0 && (<Chip variant="gold" className="text-[9px]"> {dur(cdLeft)} </Chip>)}
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10.5px] text-zinc-400 font-mono">
                        <div className="flex items-center justify-between border-b border-zinc-800/50 pb-0.5">
                          <Swords className="h-3 w-3 text-gold shrink-0" />
                          <b className={hasPower ? "text-zinc-200" : "text-blood"}>{t.minPower.toLocaleString()}</b>
                        </div>
                        <div className="flex items-center justify-between border-b border-zinc-800/50 pb-0.5">
                          <Shield className="h-3 w-3 text-sky-400 shrink-0" />
                          <b className={hasDefense ? "text-zinc-200" : "text-blood"}> {(t.minDefense || 0).toLocaleString()} </b>
                        </div>
                        <div className="flex items-center justify-between border-b border-zinc-800/50 pb-0.5">
                          <Coins className="h-3 w-3 text-zinc-400 shrink-0" />
                          <b className={canAfford ? "text-gold" : "text-blood"}>{cedi(t.cost)}</b>
                        </div>
                        <div className="flex items-center justify-between border-b border-zinc-800/50 pb-0.5">
                          <Gem className="h-3 w-3 text-emerald-400 shrink-0" />
                          <b className="text-gold font-bold">{cedi(t.reward)} Dirty</b>
                        </div>
                      </div>
                    </div>
                    <Btn
                      variant={isCoolingDown || isLocked ? "zinc" : isSelected ? "ghost" : "gold"}
                      disabled={isCoolingDown || isLocked}
                      onClick={() => {if (isCoolingDown || isLocked) return; setSelectedConvoyTarget(isSelected ? null : t);}}
                      className="px-3 py-2 text-[10px] font-black uppercase shrink-0"
                    >
                      {isCoolingDown ? "Cooldown" : isLocked ? "Occupied" : isSelected ? "Cancel" : "Launch"}
                    </Btn>
                  </div>
                  {isSelected && !isCoolingDown && !isLocked && (
                    <div className="mt-3 border-t border-zinc-800 pt-3 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-400 font-bold uppercase">Ready for Deployment?</span>
                        <span className="text-gold font-mono">{cedi(t.cost)} dirty</span>
                      </div>
                      {(!hasPower || !hasDefense) && (
                        <div className="p-2 bg-blood/10 border border-blood/20 rounded text-[10px] text-blood-400 flex items-start gap-2">
                          <ShieldAlert className="h-4 w-4 shrink-0" />
                          <span> {!hasPower && !hasDefense ? "Insufficient Power & Defense." : !hasPower ? "Insufficient Power." : "Insufficient Defense."} </span>
                        </div>
                      )}
                      <Btn variant="good" disabled={!canAfford || !hasPower || !hasDefense} onClick={() => handleStartConvoy(t)} className="w-full py-2.5 text-xs font-black uppercase tracking-wider" >
                        {!canAfford ? "Insufficient Dirty Cash" : !hasPower ? "Insufficient Power" : !hasDefense ? "Insufficient Defense" : "Execute Operation"}
                      </Btn>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}
      {activeCell !== null && (
        <ContractSheet
          cellIdx={activeCell}
          assignedAssassinDef={activeCellAssassinObj?.def}
          assignedAssassinStats={activeCellAssassinObj?.stats}
          recruitedAssassins={recruitedAssassins}
          schoolUpgrades={schoolUp}
          onSelectAssassin={assignAssassinToCell}
          onStartContract={handleStartContract}
          onClose={() => setActiveCell(null)}
          onGoConvert={() => {setActiveCell(null); setSchoolView("assassins");}}
        />
      )}
      <OperationClaimModal open={Boolean(claimReport)} report={claimReport} onClose={() => setClaimReport(null)} />
    </div>
  );
}
