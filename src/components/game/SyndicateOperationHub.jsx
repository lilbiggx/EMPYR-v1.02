import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "../../lib/toastGate";
import {computeCrewBusinessRating, getTierForRating,} from "../../lib/businessMetaHelpers";
import { Plus, Clock, Coins, Sparkles, Award, TrendingUp, Lock } from "lucide-react";
import { useGame } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { cedi, dur, big, fmt } from "../../lib/fmt";
import { Btn, Card, Bar, SectionTitle, Sheet, Stat } from "./ui";
import { Portrait } from "./v9";
import { useConfirm } from "./ConfirmContext";
import OperationClaimModal from "./OperationClaimModal";
import OperationCrewConversion, { getArchetypeLabel, isArchetypeAllowed } from "./OperationCrewConversion";
import { calcEffectiveDailyRate, estimateConvertedSpecialistSalary } from "../../engine/gameEngine";
import { getSideBizState } from "../../engine/sideBusinesses";
function buildDefaultMeta(spec, nowSec) {
  const { schema, upgrades } = spec;
  const upDefaults = {};
  Object.keys(upgrades).forEach((k) => {upDefaults[k] = 0;});
  return {
    [schema.slotsKey]: [],
    [schema.upgradesKey]: schema.defaultEmptyUpgrades ? {} : upDefaults,
    [schema.agentsKey]: {},
    [schema.convertedKey]: [],
    [schema.slotAssignKey]: {},
    [schema.lastClaimKey]: nowSec,
    [schema.totalPassiveKey]: 0,
    [schema.totalHitsKey]: 0,
  };
}
function createInitialAgentState(spec, tier) {
  const { schema } = spec;
  return {
    [schema.agentActiveFlag || "active"]: true,
    level: 1,
    [schema.momentumKey]: 45,
    [schema.audienceKey]: schema.initAudienceBase + (tier || 1) * schema.initAudienceStep,
    [schema.agentHitsKey]: 0,
    [schema.agentRunsKey]: 0,
    cooldownUntil: 0,
    [schema.activePassiveKey]: [],
  };
}
function normalizeOperationMeta(raw, spec, playerCrew, nowSec) {
  const { schema, tierLadder, archToSpecialty, defaultSpecialty } = spec;
  const def = buildDefaultMeta(spec, nowSec);
  const parsed = raw && typeof raw === "object" ? raw : {};
  const converted = Array.isArray(parsed?.[schema.convertedKey]) ? [...parsed[schema.convertedKey]] : [];
  if (schema.legacyConvertKey) {
    const legacyIds = Array.isArray(parsed?.[schema.legacyConvertKey]) ? parsed[schema.legacyConvertKey] : [];
    const crewList = Array.isArray(playerCrew) ? playerCrew : [];
    for (const cid of legacyIds) {
      if (converted.some((f) => f.id === cid || f.sourceCrewId === cid)) continue;
      const cm = crewList.find((c) => c.id === cid);
      if (cm?.merc) continue;
      const rating = cm ? computeCrewBusinessRating(cm) : 45;
      const tierDef = getTierForRating(tierLadder, rating);
      const arch = cm?.arch || cm?.archetype || spec.requiredArchetype || "hacker";
      const specialty = archToSpecialty[arch] || defaultSpecialty;
      const fullName = cm?.name || spec.copy.agentSingular;
      const firstWord = String(fullName).trim().split(/\s+/)[0];
      const preConvertSalary = cm ? calcEffectiveDailyRate(cm) : 1500;
      converted.push({
        id: cid,
        sourceCrewId: cid,
        name: fullName,
        [schema.agentHandleKey]: firstWord,
        title: `Tier ${tierDef.tier} ${tierDef.name}`,
        [schema.specialtyKey]: specialty,
        tier: tierDef.tier,
        tierName: tierDef.name,
        rating,
        originArch: arch,
        originLvl: cm?.lvl || 1,
        dailyRate: preConvertSalary,
        daily_rate: preConvertSalary,
        look: cm?.look || null,
        gender: cm?.look?.gender || cm?.gender || null,
        [schema.baseChanceKey]: tierDef[schema.baseChanceKey],
        [schema.baseMultKey]: tierDef[schema.baseMultKey],
        [schema.baseRateKey]: tierDef[schema.baseRateKey],
        color: tierDef.color,
        bio: spec.copy.legacyBio ? spec.copy.legacyBio(cm?.lvl || 1, arch, rating, tierDef.name) : `Former LV${cm?.lvl || 1} ${arch} (Rating ${rating}) recruited permanently as a ${tierDef.name}.`,
      });
    }
  }
  const maxExp = nowSec + 8 * 3600;
  const mergedAgents = { ...(parsed?.[schema.agentsKey] || {}) };
  Object.keys(mergedAgents).forEach((aid) => {
    const aState = mergedAgents[aid];
    const list = aState?.[schema.activePassiveKey];
    if (Array.isArray(list)) {
      const nextList = list.map((item) => {
        const exp = Number(item?.expiresAt || 0);
        return exp > maxExp ? { ...item, expiresAt: maxExp } : item;
      });
      mergedAgents[aid] = { ...aState, [schema.activePassiveKey]: nextList };
    }
  });
  for (const agent of converted) {
    if (!mergedAgents[agent.id]) {
      mergedAgents[agent.id] = createInitialAgentState(spec, agent.tier);
    } else if (schema.legacyConvertKey) {
      const ex = mergedAgents[agent.id];
      mergedAgents[agent.id] = {
        ...ex,
        [schema.agentActiveFlag || "active"]: true,
        level: Math.max(1, Number(ex.level || 1)),
        [schema.momentumKey]: Number.isFinite(Number(ex[schema.momentumKey])) ? Number(ex[schema.momentumKey]) : 45,
        [schema.audienceKey]: Number.isFinite(Number(ex[schema.audienceKey])) ? Number(ex[schema.audienceKey]) : schema.initAudienceBase + (agent.tier || 1) * schema.initAudienceStep,
        [schema.agentHitsKey]: Number(ex[schema.agentHitsKey] || ex.scamsRun || 0),
        [schema.agentRunsKey]: Number(ex[schema.agentRunsKey] || ex.scamsRun || 0),
        cooldownUntil: Number(ex.cooldownUntil || 0),
        [schema.activePassiveKey]: Array.isArray(ex[schema.activePassiveKey]) ? ex[schema.activePassiveKey] : [],
      };
    }
  }
  const mergedAssign = schema.legacyAssignKey
    ? { ...(parsed?.[schema.legacyAssignKey] || {}), ...(parsed?.[schema.slotAssignKey] || {}) }
    : { ...def[schema.slotAssignKey], ...(parsed?.[schema.slotAssignKey] || {}) };
  return {
    ...def,
    ...parsed,
    [schema.slotsKey]: Array.isArray(parsed?.[schema.slotsKey]) ? parsed[schema.slotsKey] : def[schema.slotsKey],
    [schema.upgradesKey]: { ...def[schema.upgradesKey], ...(parsed?.[schema.upgradesKey] || {}) },
    [schema.agentsKey]: mergedAgents,
    [schema.convertedKey]: converted,
    [schema.slotAssignKey]: mergedAssign,
    [schema.lastClaimKey]: Number(parsed?.[schema.lastClaimKey] || nowSec),
    [schema.totalPassiveKey]: Number(parsed?.[schema.totalPassiveKey] || 0),
    [schema.totalHitsKey]: Number(parsed?.[schema.totalHitsKey] || 0),
  };
}
function getAgentComputedStats(spec, agentDef, agentState, upgrades) {
  const { schema } = spec;
  const lvl = Math.max(1, Number(agentState?.level || 1));
  const momentum = Math.max(0, Math.min(100, Number(agentState?.[schema.momentumKey] ?? 0)));
  const hits = Math.max(0, Number(agentState?.[schema.agentHitsKey] || 0));
  const payoutUpgLvl = Number(upgrades?.[schema.payoutUpgradeKey] || 0);
  const chanceBonus = Math.min(0.58, (agentDef[schema.baseChanceKey] || 0.1) + (lvl - 1) * 0.025 + (momentum / 100) * 0.12 + Math.min(0.08, hits * 0.01));
  const payoutMult = (agentDef[schema.baseMultKey] || 1.2) * (1 + (lvl - 1) * 0.12 + (momentum / 100) * 0.25 + payoutUpgLvl * 0.05);
  const passivePerMin = Math.round((agentDef[schema.baseRateKey] || 400) * (1 + (lvl - 1) * 0.22 + (momentum / 100) * 0.5 + hits * 0.15));
  const trainCost = Math.round(spec.trainBaseCost * Math.pow(1.65, lvl - 1));
  return { lvl, momentum, hits, chanceBonus, payoutMult, passivePerMin, trainCost };
}
function OperationLaunchSheet({spec, slotIdx, assignedDef, assignedStats, activeAgents, upgrades, onSelectAgent, onStartJob, onGoConvert, onClose,}) {
  const clean = useGame((s) => s.player?.clean || 0);
  const dirty = useGame((s) => s.player?.dirty || 0);
  const { schema, copy, icons, jobs, defaultBaseChance } = spec;
  const AgentIcon = icons.agent;
  const PrimaryIcon = icons.primary;
  const speedLvl = Number(upgrades?.[schema.speedUpgradeKey] || 0);
  const payoutLvl = Number(upgrades?.[schema.payoutUpgradeKey] || 0);
  return (
    <Sheet open onClose={onClose} testid={spec.testIds.sheet}>
      <div className="space-y-3 pb-2">
        <div className="border-b border-zinc-800 pb-2">
          <div className="text-[10px] font-mono font-black uppercase tracking-[0.2em] text-gold"> {copy.slotUpper} #{slotIdx + 1} · {copy.sheetTag} </div>
          <h3 className="font-display text-2xl uppercase text-zinc-100 tracking-wide">{copy.sheetTitle}</h3>
        </div>
        <div className="rounded-[4px] border border-zinc-700 bg-zinc-900 p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-black uppercase tracking-wider text-zinc-400">Assigned {copy.leadAgentLabel}</span>
            {assignedDef && (
              <span className="rounded-[3px] border border-gold/40 bg-gold/12 px-1.5 py-0.5 text-[9.5px] font-mono font-black uppercase text-gold"> T{assignedDef.tier || 1} · {assignedDef[schema.specialtyKey]} </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeAgents.length === 0 ? (
              <div className="w-full flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-dashed border-gold/45 bg-gold/10 p-2.5 text-xs text-zinc-200">
                <span>No {copy.agentPlural.toLowerCase()} yet. Convert a {getArchetypeLabel(spec.requiredArchetype)} first.</span>
                {onGoConvert && (
                  <button
                    type="button"
                    onClick={() => {onClose(); onGoConvert();}}
                    className="btn-press rounded-[3px] border border-gold bg-[#B57B1B] dark:bg-[#C5A059] px-2.5 py-1 text-[10px] font-mono font-black uppercase text-white dark:text-[#0E1117]"
                  >
                    Convert Crew
                  </button>
                )}
              </div>
            ) : (
              activeAgents.map(({ def, state, stats }) => {
                const isSelected = assignedDef?.id === def.id;
                return (
                  <button
                    key={def.id}
                    type="button"
                    onClick={() => onSelectAgent(slotIdx, def.id)}
                    data-testid={`${spec.testIds.slotPrefix}-${slotIdx}-select-${def.id}`}
                    className={`btn-press flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[10.5px] font-extrabold uppercase transition-colors ${
                      isSelected ? "border-gold bg-gold/15 text-gold" : "border-zinc-700 bg-surface text-zinc-200 hover:border-gold/60"
                    }`}
                  >
                    <AgentIcon className="h-3 w-3 shrink-0" />
                    <span>T{def.tier || 1} {def[schema.agentHandleKey]}</span>
                    <span className="font-mono text-[9px] opacity-85 tabular-nums"> LV{state.level} </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {jobs.map((job) => {
            const cantAfford = big(clean) < big(job.cost) && big(dirty) < big(job.cost);
            const jobSpecialty = job[schema.jobSpecialtyKey];
            const isMatch = assignedDef?.[schema.specialtyKey] === jobSpecialty;
            const effPayout = Math.round(job.payout * (1 + payoutLvl * 0.1) * (assignedStats?.payoutMult || 1) * (isMatch ? 1.2 : 1));
            const effDur = Math.max(30, Math.floor(job.dur * Math.pow(0.9, speedLvl)));
            return (
              <button
                key={job.id}
                type="button"
                disabled={cantAfford || activeAgents.length === 0}
                onClick={() => onStartJob(slotIdx, job.id)}
                data-testid={`${spec.testIds.jobPrefix}-${job.id}`}
                className="btn-press flex items-center gap-3 rounded-[4px] border border-zinc-700 bg-surface p-3 text-left hover:border-gold disabled:opacity-50 transition-colors"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border bg-zinc-900" style={{ borderColor: job.color }} >
                  <PrimaryIcon className="h-5 w-5" style={{ color: job.color }} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-sm font-black text-zinc-100 uppercase tracking-wide">{job.name}</span>
                    <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tabular-nums"> T{job.tier || 1} </span>
                    {isMatch && (<span className="rounded-[3px] border border-kgreen/50 bg-kgreen/18 px-1.5 py-0.5 text-[8.5px] font-mono font-black text-kgreen uppercase">★</span>)}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-mono uppercase text-zinc-300 tabular-nums">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-zinc-400" />{dur(effDur)}</span>
                    <span className="flex items-center gap-1 text-kgreen font-black"><Coins className="h-3 w-3" />{cedi(effPayout)}</span>
                    <span className="flex items-center gap-1 text-zinc-300 font-bold"><Award className="h-3 w-3 text-gold" />+{job.respect}</span>
                  </div>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <span className="block font-mono text-sm font-black text-gold">{cedi(job.cost)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
function OperationSlotTile({spec, idx, slot, now, assignedDef, assignedStats, onStart, onFinish,}) {
  const { schema, copy, icons, jobs, defaultBaseChance } = spec;
  const AgentIcon = icons.agent;
  const ActiveIcon = icons.active;
  const jobId = slot[schema.slotJobKey];
  const job = jobs.find((x) => x.id === jobId);
  const baseChance = job?.baseChance ?? defaultBaseChance;
  const isMatch = Boolean(job && assignedDef && assignedDef[schema.specialtyKey] === job[schema.jobSpecialtyKey]);
  const effChance = Math.min(0.95, baseChance + (assignedStats?.chanceBonus || 0) + (isMatch ? 0.1 : 0));
  const cdUntil = Number(slot.cooldownUntil || 0);
  const onWinCooldown = !jobId && now < cdUntil;
  if (onWinCooldown) {
    const cdRemaining = Math.max(0, cdUntil - now);
    const cdPct = Math.min(100, Math.max(0, Math.round(((12 * 3600 - cdRemaining) / (12 * 3600)) * 100)));
    return (
      <Card accent="red" className="flex min-h-[146px] flex-col justify-between p-3.5 opacity-95" data-testid={`${spec.testIds.slotPrefix}-${idx}`}>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-[3px] border border-blood/55 bg-blood/15 px-2 py-0.5 font-mono text-[10px] font-black uppercase text-blood"> {copy.slotUpper} #{idx + 1} · 12H LOCK </span>
            <Lock className="h-4 w-4 shrink-0 text-blood" />
          </div>
          <div className="font-display text-base font-black uppercase tracking-wide text-zinc-100">{copy.slotSingular} Cooldown Lock</div>
          <div className="text-[10px] font-mono text-zinc-400"> Last {copy.hitWord.toLowerCase()} triggered a 12-hour reset for {copy.slotSingular} #{idx + 1}. </div>
        </div>
        <div className="mt-3 space-y-1.5">
          <Bar pct={cdPct} color="gold" className="h-2" />
          <div className="flex justify-between items-center text-[10px] font-mono font-bold text-blood uppercase tabular-nums">
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{dur(cdRemaining)} left</span>
            <span className="text-zinc-400 font-black">12h Lock</span>
          </div>
        </div>
      </Card>
    );
  }
  if (!jobId) {
    return (
      <div
        onClick={onStart}
        data-testid={`${spec.testIds.slotPrefix}-${idx}`}
        className="btn-press cursor-pointer flex min-h-[146px] flex-col justify-between rounded-[4px] border border-dashed border-zinc-700 bg-zinc-900 p-3.5 hover:border-gold transition-colors"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-[3px] border border-zinc-700 bg-surface px-2 py-0.5 font-mono text-[10px] font-black uppercase text-gold"> {copy.slotUpper} #{idx + 1} · {copy.slotIdleTag} </span>
          {assignedDef ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-zinc-300 tabular-nums">
              <AgentIcon className="h-3 w-3 text-gold" />
              T{assignedDef.tier || 1} {assignedDef[schema.agentHandleKey]}
            </span>
          ) : (
            <span className="text-[10px] font-mono text-zinc-500">—</span>
          )}
        </div>
        <div className="my-2 flex flex-col items-center justify-center gap-1 py-1.5 text-center">
          <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-gold/45 bg-gold/15 text-gold"><Plus className="h-4 w-4 stroke-[2.5]" /></div>
          <span className="font-display text-sm font-black uppercase tracking-wider text-zinc-100">{copy.startJobTitle}</span>
        </div>
      </div>
    );
  }
  const pct = Math.min(100, Math.max(0, Math.round(((now - slot.start) / Math.max(1, slot.end - slot.start)) * 100)));
  const ready = now >= slot.end;
  return (
    <Card accent={ready ? "green" : "gold"} className={`flex min-h-[146px] flex-col justify-between p-3.5 ${ready ? "payout-hero-burst" : ""}`} data-testid={`${spec.testIds.slotPrefix}-${idx}`} >
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase">
              <span className="font-black text-gold"> #{idx + 1} </span>
              {isMatch && (<span className="rounded-[3px] border border-kgreen/45 bg-kgreen/15 px-1 py-0.5 text-[8.5px] font-black text-kgreen">★</span>)}
            </div>
            <div className="mt-1 truncate font-display text-base font-black uppercase tracking-wide text-zinc-100"> {job?.name || jobId} </div>
          </div>
          <ActiveIcon className={`h-5 w-5 shrink-0 ${ready ? "text-kgreen" : "text-gold"}`} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-zinc-300 tabular-nums">
          <span className="inline-flex items-center gap-1 font-bold">
            <AgentIcon className="h-3 w-3 text-gold" />
            {assignedDef ? `T${assignedDef.tier || 1} ${assignedDef[schema.agentHandleKey]} LV${assignedStats?.lvl || 1}` : copy.guestAgentLabel}
          </span>
        </div>
      </div>
      <div className="mt-3">
        {ready ? (
          <Btn variant="green" className="w-full h-9 text-[11px] uppercase font-black tracking-wider" onClick={() => onFinish(idx, job, effChance)} data-testid={`${spec.testIds.claimSlotPrefix}-${idx}`} >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{copy.finishJobBtn}</span>
          </Btn>
        ) : (
          <div className="space-y-1.5">
            <Bar pct={pct} color="gold" className="h-2" />
            <div className="flex justify-between items-center text-[10px] font-mono font-bold text-zinc-400 uppercase tabular-nums">
              <span className="flex items-center gap-1"> <Clock className="h-3 w-3 text-gold" /> {dur(slot.end - now)} </span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
export default function SyndicateOperationHub({spec, siteKey = null, maxSlotsOverride, slotCostOverride, brandKickerOverride, brandTitleOverride,}) {
  const player = useGame((s) => s.player);
  const config = useGame((s) => s.config);
  const act = useGame((s) => s.act);
  const setTab = useGame((s) => s.setTab);
  const { confirmAction } = useConfirm();
  const now = useNow(1000);
  const [activeSlot, setActiveSlot] = useState(null);
  const [view, setView] = useState("slots");
  const [claimReport, setClaimReport] = useState(null);
  const { schema, copy, icons, upgrades: upgradeDefs, jobs, tierLadder, sideOps, archToSpecialty } = spec;
  const PrimaryIcon = icons.primary;
  const AgentIcon = icons.agent;
  const PassiveIcon = icons.passive;
  const maxSlots = maxSlotsOverride ?? spec.maxSlots;
  const slotCostBase = slotCostOverride ?? spec.slotCost;
  const brandKicker = brandKickerOverride ?? copy.bannerKicker;
  const brandTitle = brandTitleOverride ?? copy.bannerTitle;
  const scopedSiteKey = siteKey && siteKey !== spec.defaultSiteKey ? siteKey : null;
  const resolvedKey = scopedSiteKey || spec.defaultSiteKey;
  const rawSideBiz = player?.side_businesses?.[resolvedKey];
  const meta = useMemo(
    () => normalizeOperationMeta(getSideBizState(player, resolvedKey, Math.floor(Date.now() / 1000)), spec, player?.crew, Math.floor(Date.now() / 1000)),
    [rawSideBiz, player?.crew, spec, resolvedKey]
  );
  useEffect(() => {setActiveSlot(null);}, [resolvedKey]);
  const updateMeta = useCallback(
    (updater) => {
      const curPlayer = useGame.getState().player;
      const nowSec = Math.floor(Date.now() / 1000);
      const cur = normalizeOperationMeta(getSideBizState(curPlayer, resolvedKey, nowSec), spec, curPlayer?.crew, nowSec);
      const next = typeof updater === "function" ? updater(cur) : updater;
      act("side_biz_op", { bizKey: resolvedKey, op: "set_state", state: next }, { silent: true });
    },
    [resolvedKey, spec, act]
  );
  const legacyConvertCount = schema.legacyConvertKey ? (Array.isArray(meta?.[schema.legacyConvertKey]) ? meta[schema.legacyConvertKey].length : 0) : 0;
  useEffect(() => {
    if (!schema.legacyConvertKey || legacyConvertCount === 0) return;
    const legacyIds = meta[schema.legacyConvertKey] || [];
    legacyIds.forEach((cid) => {act("convert_crew", { crew_id: cid, reconcile: true, destination: copy.convertDestination }, { confirmed: true, silent: true });});
    updateMeta((prev) => {
      const next = { ...(prev || {}) };
      delete next[schema.legacyConvertKey];
      return next;
    });
  }, [legacyConvertCount, schema.legacyConvertKey, copy.convertDestination, act, updateMeta]);
  const slots = meta[schema.slotsKey] || [];
  const upgrades = meta[schema.upgradesKey] || {};
  const slotAssign = meta[schema.slotAssignKey] || {};
  const readyIndices = useMemo(() => slots .map((s, idx) => (s?.[schema.slotJobKey] && now >= Number(s.end || 0) ? idx : -1)) .filter((idx) => idx >= 0), [slots, schema.slotJobKey, now]);
  const regularCrew = useMemo(() => {const list = Array.isArray(player?.crew) ? player.crew : []; return list.filter((c) => !c.merc);}, [player?.crew]);
  const hasAnyStoredPassive = useMemo(() => {
    const agentsMap = meta[schema.agentsKey] || {};
    return Object.values(agentsMap).some((st) => Array.isArray(st?.[schema.activePassiveKey]) && st[schema.activePassiveKey].length > 0);
  }, [meta, schema.agentsKey, schema.activePassiveKey]);
  const expiryTick = hasAnyStoredPassive ? now : 0;
  const activeAgents = useMemo(() => {
    const converted = Array.isArray(meta[schema.convertedKey]) ? meta[schema.convertedKey] : [];
    const agentsMap = meta[schema.agentsKey] || {};
    return converted.map((def) => {
      const state = agentsMap[def.id] || createInitialAgentState(spec, def.tier);
      const rawPassive = state[schema.activePassiveKey];
      const validPassive = Array.isArray(rawPassive) ? rawPassive.filter((entry) => Number(entry.expiresAt || 0) > expiryTick) : [];
      const cleanState = {...state, [schema.agentActiveFlag || "active"]: true, [schema.activePassiveKey]: validPassive,};
      const stats = getAgentComputedStats(spec, def, cleanState, upgrades);
      return { def, state: cleanState, stats };
    });
  }, [meta, schema, spec, upgrades, expiryTick]);
  const totalPassivePerMin = useMemo(
    () => activeAgents.reduce((sum, a) => {const list = a.state[schema.activePassiveKey]; return sum + (Array.isArray(list) && list.length > 0 ? a.stats.passivePerMin : 0);}, 0),
    [activeAgents, schema.activePassiveKey]
  );
  const totalAudience = useMemo(() => activeAgents.reduce((sum, a) => sum + Number(a.state[schema.audienceKey] || 0), 0), [activeAgents, schema.audienceKey]);
  const accruedPassiveCash = useMemo(() => {
    if (totalPassivePerMin <= 0) return 0;
    const elapsedSec = Math.max(0, Math.min(7200, now - Number(meta[schema.lastClaimKey] || now)));
    return Math.floor((totalPassivePerMin / 60) * elapsedSec);
  }, [now, meta, schema.lastClaimKey, totalPassivePerMin]);
  const topOddsPct = useMemo(() => {const bestBonus = activeAgents.reduce((m, a) => Math.max(m, a.stats.chanceBonus), 0); return Math.round(Math.min(0.95, spec.defaultBaseChance + bestBonus + 0.1) * 100);}, [activeAgents, spec.defaultBaseChance]);
  const nextSlotCost = Math.floor(slotCostBase * Math.pow(spec.slotGrowth, slots.length));
  const rewardField = spec.currency === "dirty" ? "rewardDirty" : "rewardClean";
  const spendOpts = spec.spendPreferDirty ? { preferDirty: true } : {};
  const handleBuySlot = () => {
    if (slots.length >= maxSlots) return;
    if (big(player?.clean || 0) < big(nextSlotCost)) {toast.error(`Need ${cedi(nextSlotCost)} clean cash to open ${copy.slotSingular} #${slots.length + 1}.`); return;}
    const res = act("music_artist_spend", {cost: nextSlotCost, cleanOnly: true, category: copy.category, label: `Opened ${copy.slotSingular} #${slots.length + 1}`,});
    if (!res?.ok) return;
    updateMeta((prev) => {
      const nextSlots = [...(prev[schema.slotsKey] || []), { [schema.slotJobKey]: null, start: 0, end: 0 },];
      const nextAssign = { ...(prev[schema.slotAssignKey] || {}) };
      if (!nextAssign[nextSlots.length - 1] && activeAgents[0]?.def.id) {nextAssign[nextSlots.length - 1] = activeAgents[0].def.id;}
      return {...prev, [schema.slotsKey]: nextSlots, [schema.slotAssignKey]: nextAssign,};
    });
    toast.success(`Opened ${copy.slotSingular} #${slots.length + 1}!`);
  };
  const handleUpgrade = (upKey, upDef) => {
    const currentLvl = Number(upgrades[upKey] || 0);
    if (currentLvl >= upDef.max) return;
    const cost = Math.round(upDef.cost * Math.pow(1.8, currentLvl));
    if (big(player?.clean || 0) < big(cost)) {toast.error(`Need ${cedi(cost)} clean cash for ${upDef.name} LV${currentLvl + 1}.`); return;}
    act(
      "music_artist_spend",
      {
        cost,
        cleanOnly: true,
        category: copy.category,
        label: `${upDef.name} LV${currentLvl + 1}`,
        confirmUpgrade: {title: `Confirm ${copy.shortName} Upgrade`, name: upDef.name, desc: upDef.desc, level: currentLvl, nextLevel: currentLvl + 1, max: upDef.max,},
      },
      {onResult: () => {updateMeta((prev) => ({...prev, [schema.upgradesKey]: {...(prev[schema.upgradesKey] || {}), [upKey]: currentLvl + 1,},})); toast.success(`${upDef.name} upgraded to LV ${currentLvl + 1}!`);},}
    );
  };
  const assignAgentToSlot = (slotIdx, agentId) => {
    updateMeta((prev) => ({...prev, [schema.slotAssignKey]: {...(prev[schema.slotAssignKey] || {}), [slotIdx]: agentId,},}));
    const found = activeAgents.find((a) => a.def.id === agentId)?.def;
    if (found) {toast.success(`Assigned T${found.tier || 1} ${found.name} as ${copy.leadAgentLabel} for ${copy.slotSingular} #${slotIdx + 1}.`);}
  };
  const handleConvertCrew = useCallback(
    (crewMember) => {
      if (!crewMember) return;
      const arch = String(crewMember.arch || crewMember.archetype || "").toLowerCase();
      if (!isArchetypeAllowed(crewMember, spec.requiredArchetype)) {
        const reqPlural = `${getArchetypeLabel(spec.requiredArchetype)}s`;
        toast.error(`${crewMember.name} is a ${arch || "operative"} and cannot be converted. Only ${reqPlural} can become agents for ${copy.operationName}.`);
        return;
      }
      if (regularCrew.length <= 1) {toast.error("Cannot convert your last crew member. Hire another recruit in Crew Agency first."); return;}
      if (crewMember.assign?.startsWith("heist")) {toast.error(`${crewMember.name} is currently assigned to a heist. Unassign them first.`); return;}
      if (crewMember.assign?.startsWith("listed")) {toast.error(`${crewMember.name} is listed on the Mercenary Exchange. Delist them first.`); return;}
      if (crewMember.assign?.startsWith("build:")) {toast.error(`${crewMember.name} is currently on a construction crew. Wait for the build to finish first.`); return;}
      if (crewMember.assign?.startsWith("trafficking:")) {toast.error(`${crewMember.name} is currently on a smuggling run. Wait for them to return first.`); return;}
      if (crewMember.assign?.startsWith("project:")) {toast.error(`${crewMember.name} is working on a syndicate project. Wait for it to finish first.`); return;}
      if (crewMember.status === "kidnapped") {toast.error(`${crewMember.name} is currently kidnapped and cannot be converted.`); return;}
      const rating = computeCrewBusinessRating(crewMember);
      const tierDef = getTierForRating(tierLadder, rating);
      const specialty = archToSpecialty[crewMember.arch] || spec.defaultSpecialty;
      const firstWord = String(crewMember.name || copy.agentSingular).trim().split(/\s+/)[0];
      const carrySalary = calcEffectiveDailyRate(crewMember);
      confirmAction(
        `${copy.convertVerb} ${crewMember.name} as ${copy.agentSingular}?`,
        `${crewMember.name} (Rating ${rating}) will permanently leave your regular Crew Roster and become a Tier ${tierDef.tier} ${tierDef.name} (${specialty}) at ${copy.convertDestination}. Keeps ${cedi(carrySalary)}/d daily salary on syndicate payroll. Any equipped gear returns to your Armory.`,
        () => {
          const res = act("convert_crew", { crew_id: crewMember.id, destination: copy.convertDestination }, { confirmed: true });
          if (!res?.ok) {toast.error(res?.error || "Could not convert crew member."); return;}
          const preConvertSalary = Number(res.result?.salary || carrySalary);
          const newId = `${schema.agentIdPrefix}_${crewMember.id}_${Date.now()}`;
          const newDef = {
            id: newId,
            sourceCrewId: crewMember.id,
            name: crewMember.name,
            [schema.agentHandleKey]: firstWord,
            title: `Tier ${tierDef.tier} ${tierDef.name}`,
            [schema.specialtyKey]: specialty,
            tier: tierDef.tier,
            tierName: tierDef.name,
            rating,
            originArch: crewMember.arch || "operative",
            originLvl: crewMember.lvl || 1,
            dailyRate: preConvertSalary,
            daily_rate: preConvertSalary,
            look: crewMember.look || null,
            gender: crewMember.look?.gender || crewMember.gender || null,
            [schema.baseChanceKey]: tierDef[schema.baseChanceKey],
            [schema.baseMultKey]: tierDef[schema.baseMultKey],
            [schema.baseRateKey]: tierDef[schema.baseRateKey],
            color: tierDef.color,
            bio: `Former LV${crewMember.lvl || 1} ${crewMember.arch || "operative"} (Rating ${rating}) converted permanently as a ${tierDef.name} at ${copy.convertDestination}.`,
          };
          updateMeta((prev) => {
            const nextConverted = [newDef, ...(prev[schema.convertedKey] || [])];
            const nextAssign = { ...(prev[schema.slotAssignKey] || {}) };
            const curSlots = prev[schema.slotsKey] || [];
            for (let i = 0; i < curSlots.length; i++) {if (!nextAssign[i]) {nextAssign[i] = newId; break;}}
            return {...prev, [schema.convertedKey]: nextConverted, [schema.slotAssignKey]: nextAssign, [schema.agentsKey]: {...(prev[schema.agentsKey] || {}), [newId]: createInitialAgentState(spec, tierDef.tier),},};
          });
          toast.success(`${crewMember.name} converted permanently into Tier ${tierDef.tier} ${tierDef.name} (${specialty})!`);
        }
      );
    },
    [spec, copy, schema, tierLadder, archToSpecialty, regularCrew.length, confirmAction, act, updateMeta]
  );
  const handleStartJob = (slotIdx, jobId) => {
    const cdUntil = Number(slots[slotIdx]?.cooldownUntil || 0);
    if (now < cdUntil) {toast.info(`${copy.slotSingular} #${slotIdx + 1} is locked for 12h (${dur(cdUntil - now)} left).`); return;}
    const job = jobs.find((x) => x.id === jobId);
    if (!job) return;
    if (activeAgents.length === 0) {toast.error(`Convert a ${getArchetypeLabel(spec.requiredArchetype)} into a ${copy.agentSingular} first.`); return;}
    if (big(player?.clean || 0) < big(job.cost) && big(player?.dirty || 0) < big(job.cost)) {toast.error(`Need ${cedi(job.cost)} fee for ${job.name}.`); return;}
    const speedLvl = Number(upgrades?.[schema.speedUpgradeKey] || 0);
    const effDur = Math.max(30, Math.floor(job.dur * Math.pow(0.9, speedLvl)));
    const res = act("music_artist_spend", {cost: job.cost, ...spendOpts, category: copy.category, label: `${copy.jobSpendPrefix}: ${job.name}`,});
    if (!res?.ok) return;
    updateMeta((prev) => {
      const nextSlots = [...(prev[schema.slotsKey] || [])];
      nextSlots[slotIdx] = {[schema.slotJobKey]: job.id, start: now, end: now + effDur,};
      return { ...prev, [schema.slotsKey]: nextSlots };
    });
    setActiveSlot(null);
    toast.success(`${copy.slotSingular} #${slotIdx + 1} active: ${job.name}!`);
  };
  const handleFinishJob = (slotIdx, job, effChance, options = {}) => {
    const assignedId = slotAssign[slotIdx] || activeAgents[0]?.def.id;
    const assignedObj = activeAgents.find((a) => a.def.id === assignedId) || activeAgents[0];
    const isMatch = Boolean(job && assignedObj && assignedObj.def[schema.specialtyKey] === job[schema.jobSpecialtyKey]);
    const payoutLvl = Number(upgrades?.[schema.payoutUpgradeKey] || 0);
    const isHit = Math.random() < (effChance || job?.baseChance || spec.defaultBaseChance);
    const baseJobPayout = job?.payout || jobs[0]?.payout || 125000;
    const basePayout = isHit ? Math.floor(baseJobPayout * (1 + payoutLvl * 0.1)) : Math.floor(baseJobPayout * spec.failPayoutFraction);
    const agentBonusCut = isHit && assignedObj ? Math.round(baseJobPayout * Math.max(0.15, assignedObj.stats.payoutMult - 1 + (isMatch ? 0.2 : 0))) : 0;
    const totalEarned = Math.round(basePayout + agentBonusCut);
    const respectEarned = isHit ? job?.respect || 15 : 0;
    if (totalEarned > 0 || respectEarned > 0) {
      act("music_artist_spend", {
        [rewardField]: totalEarned,
        respect: respectEarned,
        category: copy.category,
        label: `${isHit ? copy.hitRewardPrefix : copy.missRewardPrefix}: ${job?.name || copy.jobSingular}`,
        opWin: Boolean(isHit),
        opKey: spec.id,
      });
    }
    const momentumGain = isHit ? spec.gains.momentumHit : spec.gains.momentumMiss;
    const audienceGain = isHit ? spec.gains.audienceHit : spec.gains.audienceMiss;
    updateMeta((prev) => {
      const nextSlots = [...(prev[schema.slotsKey] || [])];
      if (nextSlots[slotIdx]) {nextSlots[slotIdx] = {[schema.slotJobKey]: null, start: 0, end: 0, cooldownUntil: isHit ? now + 12 * 3600 : 0,};}
      const nextAgents = { ...(prev[schema.agentsKey] || {}) };
      const hadActivePassive = Object.values(nextAgents).some((st) => Array.isArray(st?.[schema.activePassiveKey]) && st[schema.activePassiveKey].some((e) => Number(e.expiresAt || 0) > now));
      if (assignedObj) {
        const cur = nextAgents[assignedObj.def.id] || {};
        const passiveList = Array.isArray(cur[schema.activePassiveKey]) ? cur[schema.activePassiveKey].filter((e) => Number(e.expiresAt || 0) > now) : [];
        if (isHit) {passiveList.push({[schema.passiveEntryNameKey]: job?.name || copy.hitWord, [schema.jobSpecialtyKey]: job?.[schema.jobSpecialtyKey] || spec.defaultSpecialty, expiresAt: now + 8 * 3600,});}
        nextAgents[assignedObj.def.id] = {
          ...cur,
          [schema.agentRunsKey]: Number(cur[schema.agentRunsKey] || 0) + 1,
          [schema.agentHitsKey]: Number(cur[schema.agentHitsKey] || 0) + (isHit ? 1 : 0),
          [schema.momentumKey]: Math.min(100, Number(cur[schema.momentumKey] ?? 25) + momentumGain),
          [schema.audienceKey]: Number(cur[schema.audienceKey] || 1000) + audienceGain,
          [schema.activePassiveKey]: passiveList,
        };
      }
      return {
        ...prev,
        [schema.slotsKey]: nextSlots,
        [schema.agentsKey]: nextAgents,
        [schema.totalHitsKey]: Number(prev[schema.totalHitsKey] || 0) + (isHit ? 1 : 0),
        [schema.lastClaimKey]: isHit && !hadActivePassive ? now : prev[schema.lastClaimKey],
      };
    });
    const jobName = job?.name || copy.jobSingular;
    const agentName = assignedObj?.def[schema.agentHandleKey] || copy.agentSingular;
    const agentLevel = assignedObj?.state.level || 1;
    if (Array.isArray(options.batchCollector)) {
      options.batchCollector.push({
        slotIdx,
        jobName,
        specialty: job?.[schema.jobSpecialtyKey] || spec.defaultSpecialty,
        agentName,
        agentLevel,
        isMatch,
        isHit,
        effChance: effChance || job?.baseChance || spec.defaultBaseChance,
        basePayout,
        agentBonusCut,
        totalEarned,
        respectEarned,
        momentumGain,
        audienceGain,
      });
      return;
    }
    setClaimReport({
      domain: spec.modalDomain,
      kind: "release",
      success: isHit,
      currency: spec.currency,
      kicker: isHit ? copy.reportHitKicker : copy.reportMissKicker,
      title: jobName,
      subtitle: isHit
        ? `"${jobName}" led by ${agentName} succeeded and unlocked 8-hour ${copy.passiveName} ${spec.currency} cash revenue.`
        : `"${jobName}" did not trigger a ${copy.hitWord.toLowerCase()}. Coach ${agentName}, boost ${copy.momentumLabel}, or match specialty.`,
      totalCash: totalEarned,
      respect: respectEarned,
      xp: isHit ? 35 : 0,
      activeHitBadge: isHit ? `8-Hour ${copy.passiveBadgeSingular} Active` : null,
      details: [
        {
          label: copy.slotSingular,
          value: `#${slotIdx + 1} · ${job?.[schema.jobSpecialtyKey] || spec.defaultSpecialty}`,
          tone: isMatch ? "gold" : undefined,
        },
        {label: copy.leadAgentLabel, value: `T${assignedObj?.def.tier || 1} ${agentName} LV${agentLevel}`,},
        {label: copy.basePayoutLabel, value: cedi(basePayout), tone: isHit ? "green" : undefined,},
        {
          label: `${copy.agentSingular} Cut`,
          value: agentBonusCut > 0 ? `+${cedi(agentBonusCut)}` : "GH₵0",
          tone: agentBonusCut > 0 ? "gold" : undefined,
        },
      ],
      gains: assignedObj
        ? [{ label: copy.momentumLabel, value: `+${momentumGain}`, icon: "trend" }, { label: copy.audienceLabel, value: `+${fmt(audienceGain)}`, icon: "users" },]
        : [],
    });
  };
  const handleClaimAll = () => {
    const batchCollector = [];
    readyIndices.forEach((idx) => {
      const sSlot = slots[idx];
      const job = jobs.find((x) => x.id === sSlot?.[schema.slotJobKey]);
      const aId = slotAssign[idx] || activeAgents[0]?.def.id;
      const aObj = activeAgents.find((x) => x.def.id === aId) || activeAgents[0];
      const effChance = Math.min(0.95, (job?.baseChance ?? spec.defaultBaseChance) + (aObj?.stats.chanceBonus || 0) + (job && aObj?.def[schema.specialtyKey] === job[schema.jobSpecialtyKey] ? 0.1 : 0));
      handleFinishJob(idx, job, effChance, { batchCollector });
    });
    if (batchCollector.length === 0) return;
    const hitCount = batchCollector.filter((x) => x.isHit).length;
    const totalCash = batchCollector.reduce((s, x) => s + x.totalEarned, 0);
    const totalBase = batchCollector.reduce((s, x) => s + x.basePayout, 0);
    const totalBonus = batchCollector.reduce((s, x) => s + x.agentBonusCut, 0);
    const totalRespect = batchCollector.reduce((s, x) => s + x.respectEarned, 0);
    const totalAudGain = batchCollector.reduce((s, x) => s + x.audienceGain, 0);
    setClaimReport({
      domain: spec.modalDomain,
      kind: "batch",
      success: hitCount > 0,
      currency: spec.currency,
      kicker: `Batch Wrap • ${batchCollector.length} ${copy.slotPlural}`,
      title: hitCount > 0 ? `${hitCount}/${batchCollector.length} ${copy.hitPlural}` : `${batchCollector.length} ${copy.jobPlural} Completed`,
      subtitle:
        hitCount > 0
          ? `Wrapped ${batchCollector.length} ${copy.jobPlural.toLowerCase()}. ${hitCount} triggered 8-hour ${copy.passiveName} income.`
          : `Wrapped ${batchCollector.length} ${copy.jobPlural.toLowerCase()}. Coach your ${copy.agentPlural.toLowerCase()} or match specialties.`,
      totalCash,
      respect: totalRespect,
      xp: hitCount * 35,
      activeHitBadge: hitCount > 0 ? `${hitCount}x 8-Hour ${copy.passiveBadgeSingular}${hitCount > 1 ? "s" : ""} Active` : null,
      details: [
        {label: `${copy.hitWord} Rate`, value: `${hitCount} / ${batchCollector.length}`, tone: hitCount > 0 ? "green" : "red",},
        { label: `Combined ${copy.basePayoutLabel}`, value: cedi(totalBase), tone: "green" },
        {label: `Combined ${copy.agentSingular} Bonus`, value: totalBonus > 0 ? `+${cedi(totalBonus)}` : "GH₵0", tone: totalBonus > 0 ? "gold" : undefined,},
      ],
      gains: [{ label: `New ${copy.audienceLabel}`, value: `+${fmt(totalAudGain)}`, icon: "users" }, { label: copy.hitPlural, value: `+${hitCount}`, icon: "coins" },],
      itemsTitle: `${copy.slotSingular}-by-${copy.slotSingular} Log`,
      items: batchCollector.map((it) => ({
        name: `#${it.slotIdx + 1}: ${it.jobName}`,
        meta: `${it.agentName} LV${it.agentLevel}`,
        success: it.isHit,
        rightPrimary: `+${cedi(it.totalEarned)}`,
        rightSecondary: it.isHit ? `+${it.respectEarned}` : `+${fmt(it.audienceGain)}`,
      })),
    });
  };
  const handleClaimPassive = () => {
    if (accruedPassiveCash < 50) {toast.info(`${copy.passiveName} is still accumulating. Score a ${copy.hitWord.toLowerCase()} to activate 8-hour passive income.`); return;}
    const amt = accruedPassiveCash;
    const elapsedSec = Math.max(0, Math.min(7200, now - Number(meta[schema.lastClaimKey] || now)));
    const activePassives = activeAgents.filter((a) => Array.isArray(a.state[schema.activePassiveKey]) && a.state[schema.activePassiveKey].length > 0);
    const totalEntries = activePassives.reduce((sum, a) => sum + a.state[schema.activePassiveKey].length, 0);
    const nextLifetime = Number(meta[schema.totalPassiveKey] || 0) + amt;
    act("music_artist_spend", {[rewardField]: amt, category: copy.category, label: copy.passiveClaimLabel,});
    updateMeta((prev) => ({...prev, [schema.lastClaimKey]: now, [schema.totalPassiveKey]: Number(prev[schema.totalPassiveKey] || 0) + amt,}));
    setClaimReport({
      domain: spec.modalDomain,
      kind: "streams",
      success: true,
      currency: spec.currency,
      kicker: `${copy.convertDestination} • ${copy.passiveName}`,
      title: `${copy.passiveName} Claimed`,
      subtitle: `Collected ${spec.currency} revenue accrued across ${dur(Math.max(1, elapsedSec))} of active ${copy.passiveBadgePlural.toLowerCase()}.`,
      totalCash: amt,
      respect: 0,
      xp: 0,
      activeHitBadge: `${totalEntries} Active 8-Hour ${totalEntries === 1 ? copy.passiveBadgeSingular : copy.passiveBadgePlural}`,
      details: [
        { label: `Current ${copy.passiveRateLabel}`, value: cedi(totalPassivePerMin), tone: "green" },
        { label: "Accrual Window", value: dur(Math.max(1, elapsedSec)) },
        { label: `Active ${copy.agentPlural}`, value: `${activePassives.length} Active` },
        { label: `Lifetime ${copy.passiveName}`, value: cedi(nextLifetime), tone: "gold" },
      ],
      gains: [{ label: copy.audienceLabel, value: fmt(totalAudience), icon: "users" }, { label: copy.hitPlural, value: `${meta[schema.totalHitsKey] || 0}`, icon: "coins" },],
      itemsTitle: `Active ${copy.agentPlural} Contributing`,
      items: activePassives.map((a) => ({
        name: `T${a.def.tier || 1} ${a.def[schema.agentHandleKey]} (LV ${a.state.level})`,
        meta: `${a.def[schema.specialtyKey]} • ${a.state[schema.activePassiveKey].length} active`,
        success: true,
        rightPrimary: cedi(a.stats.passivePerMin),
        rightSecondary: `${fmt(a.state[schema.audienceKey])} ${copy.audienceLabel.toLowerCase()}`,
      })),
    });
  };
  const handleTrainAgent = (agentDef, state, stats) => {
    if (state.level >= 10) return;
    if (big(player?.clean || 0) < big(stats.trainCost) && big(player?.dirty || 0) < big(stats.trainCost)) {toast.error(`Need ${cedi(stats.trainCost)} for ${copy.trainLabel}.`); return;}
    const curLvl = Number(state.level || 1);
    const handle = agentDef[schema.agentHandleKey];
    act(
      "music_artist_spend",
      {
        cost: stats.trainCost,
        ...spendOpts,
        category: copy.category,
        label: `${copy.trainLabel} LV${curLvl + 1}: ${handle}`,
        confirmUpgrade: {
          title: `Confirm ${copy.shortName} Training`,
          name: `${handle} · ${copy.trainLabel}`,
          desc: `Upgrades performance: +2.5% ${copy.hitWord.toLowerCase()} chance, +12% multiplier, +12% ${copy.momentumLabel}, and +${fmt(spec.gains.trainAudience)} ${copy.audienceLabel}.`,
          level: curLvl,
          nextLevel: Math.min(10, curLvl + 1),
          max: 10,
        },
      },
      {
        onResult: () => {
          updateMeta((prev) => ({
            ...prev,
            [schema.agentsKey]: {
              ...prev[schema.agentsKey],
              [agentDef.id]: {
                ...prev[schema.agentsKey][agentDef.id],
                level: Math.min(10, curLvl + 1),
                [schema.momentumKey]: Math.min(100, Number(state[schema.momentumKey] ?? 25) + 12),
                [schema.audienceKey]: Number(state[schema.audienceKey] || 1000) + spec.gains.trainAudience,
              },
            },
          }));
          toast.success(`${handle} leveled up to LV ${curLvl + 1}!`);
        },
      }
    );
  };
  const handleRunSideOp = (agentDef, state, sideOp) => {
    const handle = agentDef[schema.agentHandleKey];
    if (now < Number(state.cooldownUntil || 0)) {toast.info(`${handle} is on cooldown (${dur(state.cooldownUntil - now)} left).`); return;}
    if (big(player?.clean || 0) < big(sideOp.cost) && big(player?.dirty || 0) < big(sideOp.cost)) {toast.error(`Need ${cedi(sideOp.cost)} for ${sideOp.name}.`); return;}
    const res = act("music_artist_spend", {cost: sideOp.cost, ...spendOpts, category: copy.category, label: `${copy.sideOpPrefix}: ${sideOp.name} (${handle})`,});
    if (!res?.ok) return;
    const mGain = sideOp[schema.sideOpMomentumKey];
    const aGain = sideOp[schema.sideOpAudienceKey];
    updateMeta((prev) => ({
      ...prev,
      [schema.agentsKey]: {
        ...prev[schema.agentsKey],
        [agentDef.id]: {
          ...prev[schema.agentsKey][agentDef.id],
          [schema.momentumKey]: Math.min(100, Number(state[schema.momentumKey] ?? 20) + mGain),
          [schema.audienceKey]: Number(state[schema.audienceKey] || 1000) + aGain,
          cooldownUntil: now + sideOp.cooldownSec,
        },
      },
    }));
    toast.success(`${handle} completed ${sideOp.name}! +${mGain}% ${copy.momentumLabel} & +${fmt(aGain)} ${copy.audienceLabel}!`);
  };
  const activeSlotAgentId = activeSlot !== null ? slotAssign[activeSlot] || activeAgents[0]?.def.id : null;
  const activeSlotAgentObj = activeAgents.find((a) => a.def.id === activeSlotAgentId) || activeAgents[0];
  const getTierForRatingBound = useCallback((r) => getTierForRating(tierLadder, r), [tierLadder]);
  const getSpecialtyBound = useCallback((c) => archToSpecialty[c.arch] || spec.defaultSpecialty, [archToSpecialty, spec.defaultSpecialty]);
  const formatMetricsBound = useCallback(
    (tierDef) => ({
      line1: `T${tierDef.tier || 1}`,
      line2: tierDef.name,
      line3: "",
    }),
    []
  );
  const openCrewAgency = useCallback(() => setTab("crew"), [setTab]);
  return (
    <div className="space-y-4 pb-10" data-testid={spec.testIds.page}>
      <Card className="p-0 overflow-hidden">
        <div className="border-b border-zinc-800 bg-zinc-900 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-gold/40 bg-gold/12 text-gold"><PrimaryIcon className="h-5 w-5 stroke-[2.2]" /></div>
            <div>
              <div className="text-[10px] font-mono font-black uppercase tracking-[0.2em] text-gold">{brandKicker}</div>
              <h1 className="font-display text-xl sm:text-2xl font-black uppercase tracking-wide text-zinc-100 leading-none">{brandTitle}</h1>
            </div>
          </div>
          <Btn
            variant={accruedPassiveCash >= 50 ? "green" : "gold"}
            onClick={handleClaimPassive}
            data-testid={spec.testIds.claimPassiveBtn}
            className={`h-9 px-3 text-[11px] font-black tabular-nums ${accruedPassiveCash >= 50 ? "payout-hero-burst" : ""}`}
          >
            <PassiveIcon className="h-3.5 w-3.5" />
            <span>{cedi(accruedPassiveCash)}</span>
          </Btn>
        </div>
        <div className="grid grid-cols-3 gap-2 p-3">
          <Stat label={copy.statAgentsLabel} value={`${activeAgents.length}`} sub={fmt(totalAudience)} color="text-gold" />
          <Stat label={copy.slotPlural} value={`${slots.length}/${maxSlots}`} sub={`${readyIndices.length} Ready`} color="text-zinc-100" />
          <Stat label={copy.hitPlural} value={`${meta[schema.totalHitsKey] || 0}`} sub={cedi(accruedPassiveCash)} color="text-kgreen" />
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setView("slots")}
          data-testid={spec.testIds.tabSlots}
          className={`btn-press flex items-center justify-center gap-2 rounded-[4px] border py-2.5 px-3 font-display text-xs sm:text-sm font-black uppercase tracking-wider transition-colors tabular-nums ${
            view === "slots" ? "border-gold bg-surface2 text-gold" : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <PrimaryIcon className="h-4 w-4 shrink-0" />
          <span>{copy.tabSlotsLabel} ({slots.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setView("agents")}
          data-testid={spec.testIds.tabAgents}
          className={`btn-press flex items-center justify-center gap-2 rounded-[4px] border py-2.5 px-3 font-display text-xs sm:text-sm font-black uppercase tracking-wider transition-colors tabular-nums ${
            view === "agents" ? "border-gold bg-surface2 text-gold" : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <AgentIcon className="h-4 w-4 shrink-0" />
          <span>{copy.tabAgentsLabel} ({activeAgents.length})</span>
        </button>
      </div>
      {view === "slots" ? (
        <div className="space-y-4">
          <SectionTitle title={copy.infraTitle} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Card className="p-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono font-bold text-zinc-400 uppercase">Expand Network</div>
                <div className="font-display text-lg font-black text-zinc-100 tabular-nums">{slots.length} / {maxSlots} {copy.slotPlural}</div>
                <div className="text-[10px] font-mono text-zinc-400">Run parallel {copy.jobPlural.toLowerCase()}</div>
              </div>
              <Btn
                variant="gold"
                disabled={slots.length >= maxSlots || big(player?.clean || 0) < big(nextSlotCost)}
                onClick={handleBuySlot}
                className="h-8 px-2.5 text-[10px] uppercase font-black shrink-0 tabular-nums"
                data-testid={spec.testIds.buySlotBtn}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{slots.length >= maxSlots ? "Max" : `${cedi(nextSlotCost)} Clean`}</span>
              </Btn>
            </Card>
            {Object.entries(upgradeDefs).map(([upKey, upDef]) => {
              const currentLvl = Number(upgrades[upKey] || 0);
              const cost = Math.round(upDef.cost * Math.pow(1.8, currentLvl));
              const maxed = currentLvl >= upDef.max;
              return (
                <Card key={upKey} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono font-black text-gold uppercase tabular-nums">LV {currentLvl}/{upDef.max}</div>
                    <div className="font-display text-sm font-black uppercase text-zinc-100 truncate">{upDef.name}</div>
                  </div>
                  <Btn
                    variant="green"
                    disabled={maxed || big(player?.clean || 0) < big(cost)}
                    onClick={() => handleUpgrade(upKey, upDef)}
                    className="h-8 px-2.5 text-[10px] uppercase font-black shrink-0 tabular-nums"
                    data-testid={`${spec.testIds.upgradePrefix}-${upKey}`}
                  >
                    {maxed ? "Max" : cedi(cost)}
                  </Btn>
                </Card>
              );
            })}
          </div>
          {readyIndices.length > 1 && (
            <Btn variant="green" className="w-full h-10 text-xs font-black uppercase tracking-wider" onClick={handleClaimAll} data-testid={spec.testIds.claimAllBtn} >
              <Sparkles className="h-4 w-4" />
              <span>{copy.claimAllLabel} ({readyIndices.length})</span>
            </Btn>
          )}
          {slots.length === 0 ? (
            <Card className="p-6 text-center space-y-3 border border-dashed border-zinc-700">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[4px] border border-gold/45 bg-gold/15 text-gold"><PrimaryIcon className="h-5 w-5" /></div>
              <div>
                <h3 className="font-display text-lg font-black uppercase text-zinc-100">No {copy.slotPlural} Owned</h3>
                <p className="text-xs text-zinc-400 max-w-md mx-auto mt-1">
                  Open your first {copy.slotSingular} and convert a {getArchetypeLabel(spec.requiredArchetype)} into a permanent {copy.agentSingular} to launch {copy.jobPlural.toLowerCase()}.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Btn
                  variant="gold"
                  disabled={big(player?.clean || 0) < big(slotCostBase)}
                  onClick={handleBuySlot}
                  className="h-9 px-3 text-xs font-black uppercase tabular-nums"
                  data-testid={spec.testIds.buyFirstSlotBtn}
                >
                  <Plus className="h-4 w-4" />
                  <span>Buy {copy.slotSingular} #1 ({cedi(slotCostBase)} Clean)</span>
                </Btn>
                <Btn variant="ghost" onClick={() => setView("agents")} className="h-9 px-3 text-xs font-black uppercase" > <AgentIcon className="h-4 w-4" /> <span>Convert Crew to {copy.agentSingular}</span> </Btn>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {slots.map((slot, idx) => {
                const assignedId = slotAssign[idx] || activeAgents[0]?.def.id;
                const assignedObj = activeAgents.find((a) => a.def.id === assignedId) || activeAgents[0];
                return (
                  <div key={idx} className="space-y-1.5">
                    <OperationSlotTile
                      spec={spec}
                      idx={idx}
                      slot={slot}
                      now={now}
                      assignedDef={assignedObj?.def}
                      assignedStats={assignedObj?.stats}
                      onStart={() => {
                        const cdUntil = Number(slot.cooldownUntil || 0);
                        if (now < cdUntil) {toast.info(`${copy.slotSingular} #${idx + 1} is locked for 12h (${dur(cdUntil - now)} left).`); return;}
                        setActiveSlot(idx);
                      }}
                      onFinish={handleFinishJob}
                    />
                    <div className="flex items-center justify-between gap-1.5 rounded-[4px] border border-zinc-700 bg-zinc-900 px-2.5 py-1.5">
                      <span className="text-[9.5px] font-mono font-black uppercase text-zinc-400 shrink-0">{copy.leadAgentLabel}:</span>
                      <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                        {activeAgents.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => setView("agents")}
                            className="btn-press rounded-[3px] border border-gold bg-[#B57B1B] dark:bg-[#C5A059] px-2 py-0.5 text-[9.5px] font-mono font-black uppercase text-white dark:text-[#0E1117] whitespace-nowrap"
                          >
                            Convert {getArchetypeLabel(spec.requiredArchetype)}
                          </button>
                        ) : (
                          activeAgents.map(({ def }) => {
                            const active = assignedObj?.def.id === def.id;
                            return (
                              <button
                                key={def.id}
                                type="button"
                                onClick={() => assignAgentToSlot(idx, def.id)}
                                className={`btn-press rounded-[3px] border px-2 py-0.5 text-[9.5px] font-mono font-black uppercase whitespace-nowrap ${
                                  active ? "border-gold bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "border-zinc-700 bg-surface text-zinc-300 hover:border-gold/60"
                                }`}
                              >
                                T{def.tier || 1} {def[schema.agentHandleKey]} ({String(def[schema.specialtyKey] || "").split(" ")[0]})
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
      ) : (
        <div className="space-y-5" data-testid={spec.testIds.agentsMeta}>
          <OperationCrewConversion
            sectionTestId={spec.testIds.convertSection}
            cardTestIdPrefix={spec.testIds.convertCardPrefix}
            btnTestIdPrefix={spec.testIds.convertBtnPrefix}
            kicker={`Permanent ${copy.agentSingular} Contract`}
            title={`Convert Crew to ${copy.agentSingular}`}
            tierLadder={tierLadder}
            regularCrew={regularCrew}
            player={player}
            config={config}
            requiredArchetype={spec.requiredArchetype}
            operationLabel={copy.operationName}
            computeRating={computeCrewBusinessRating}
            getTierForRating={getTierForRatingBound}
            getSpecialty={getSpecialtyBound}
            formatMetrics={formatMetricsBound}
            onConvert={handleConvertCrew}
            onOpenCrew={openCrewAgency}
          />
          <div className="space-y-3">
            <SectionTitle
              kicker={copy.agentSingular}
              title={`${copy.agentPlural} (${activeAgents.length})`}
            />
            {activeAgents.length === 0 ? (
              <Card className="p-6 text-center space-y-2 border border-dashed border-zinc-700">
                <AgentIcon className="h-8 w-8 text-zinc-500 mx-auto" />
                <div className="font-display text-base font-black uppercase text-zinc-100">No {copy.agentPlural}</div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {activeAgents.map(({ def, state, stats }) => {
                  const onCooldown = now < Number(state.cooldownUntil || 0);
                  const assignedSlotIdx = Object.entries(slotAssign).find(([sIdx, aId]) => Number(sIdx) < slots.length && aId === def.id)?.[0];
                  const activePassiveList = state[schema.activePassiveKey] || [];
                  return (
                    <Card key={def.id} accent="gold" className="p-3.5 space-y-3" data-testid={`${spec.testIds.agentCardPrefix}-${def.id}`} >
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          {def.look ? (
                            <div className="shrink-0 rounded-[4px] border bg-zinc-900 overflow-hidden" style={{ borderColor: def.color }} >
                              <Portrait crew={{ look: def.look, arch: def.originArch }} player={player} config={config} gender={def.gender} size={48} />
                            </div>
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[4px] border bg-zinc-900 text-white" style={{ borderColor: def.color }} >
                              <AgentIcon className="h-6 w-6" style={{ color: def.color }} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="font-display text-base font-black uppercase tracking-wide text-zinc-100">{def.name}</h3>
                              <span className="rounded-[3px] px-1.5 py-0.5 font-mono text-[9.5px] font-black uppercase text-white tabular-nums" style={{ backgroundColor: def.color }} > T{def.tier || 1} LV{state.level} </span>
                              {assignedSlotIdx !== undefined && (
                                <span className="rounded-[3px] border border-gold/45 bg-gold/15 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-gold tabular-nums">
                                  #{Number(assignedSlotIdx) + 1}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[11px] font-mono text-zinc-400 tabular-nums">
                              <span className="text-gold font-bold uppercase">{def[schema.specialtyKey]}</span>
                              {" · "}{cedi(estimateConvertedSpecialistSalary(def))}
                            </div>
                          </div>
                        </div>
                        <Btn
                          variant="gold"
                          disabled={state.level >= 10}
                          onClick={() => handleTrainAgent(def, state, stats)}
                          data-testid={`${spec.testIds.trainBtnPrefix}-${def.id}`}
                          className="h-9 px-3 text-[11px] font-black shrink-0 tabular-nums"
                        >
                          <TrendingUp className="h-3.5 w-3.5" />
                          <span> {state.level >= 10 ? "MAX" : `LV${state.level + 1} · ${cedi(stats.trainCost)}`} </span>
                        </Btn>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 p-2">
                          <div className="text-[9.5px] font-bold uppercase text-zinc-400">{copy.hitPlural}</div>
                          <div className="text-sm font-black text-gold">{state[schema.agentHitsKey] || 0}</div>
                        </div>
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 p-2">
                          <div className="text-[9.5px] font-bold uppercase text-zinc-400">{copy.audienceShortLabel}</div>
                          <div className="text-sm font-black text-zinc-100">{fmt(state[schema.audienceKey] || 0)}</div>
                        </div>
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 p-2">
                          <div className="text-[9.5px] font-bold uppercase text-zinc-400">{copy.momentumLabel}</div>
                          <div className="text-sm font-black text-kgreen">{stats.momentum}</div>
                        </div>
                      </div>
                      {activePassiveList.length > 0 && (
                        <div className="rounded-[4px] border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-mono tabular-nums">
                          {activePassiveList.map((entry, eIdx) => (
                            <span key={eIdx} className="rounded-[3px] border border-kgreen/45 bg-kgreen/15 px-1.5 py-0.5 text-[9px] font-bold text-kgreen" >
                              {entry[schema.passiveEntryNameKey] || copy.hitWord} · {dur(Math.max(0, entry.expiresAt - now))}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tabular-nums">
                          <span className="text-zinc-400">{stats.momentum}</span>
                          {onCooldown ? (<span className="text-gold">{dur(state.cooldownUntil - now)}</span>) : (<span className="text-kgreen">Ready</span>)}
                        </div>
                        <Bar pct={stats.momentum} color="gold" className="h-2" />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                        {sideOps.map((op) => (
                          <button
                            key={op.id}
                            type="button"
                            disabled={onCooldown}
                            onClick={() => handleRunSideOp(def, state, op)}
                            data-testid={`${spec.testIds.sideOpPrefix}-${def.id}-${op.id}`}
                            className="btn-press flex flex-col justify-between rounded-[4px] border border-zinc-700 bg-zinc-900 p-2 text-left hover:border-gold disabled:opacity-50"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display text-xs font-black uppercase text-zinc-100 truncate">{op.name}</span>
                              <span className="font-mono text-[9.5px] font-black text-kgreen shrink-0 tabular-nums">+{op[schema.sideOpMomentumKey]}</span>
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[10px] font-mono font-bold tabular-nums">
                              <span className="text-gold">{cedi(op.cost)}</span>
                              <span className="text-zinc-400">+{fmt(op[schema.sideOpAudienceKey])}</span>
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
      {activeSlot !== null && (
        <OperationLaunchSheet
          spec={spec}
          slotIdx={activeSlot}
          assignedDef={activeSlotAgentObj?.def}
          assignedStats={activeSlotAgentObj?.stats}
          activeAgents={activeAgents}
          upgrades={upgrades}
          onSelectAgent={assignAgentToSlot}
          onStartJob={handleStartJob}
          onGoConvert={() => setView("agents")}
          onClose={() => setActiveSlot(null)}
        />
      )}
      <OperationClaimModal open={Boolean(claimReport)} report={claimReport} onClose={() => setClaimReport(null)} />
    </div>
  );
}
