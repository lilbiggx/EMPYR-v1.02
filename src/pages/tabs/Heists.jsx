import { useState, useMemo, useEffect, useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { AlertTriangle, Shield, Clock, Coins, Flame, CheckCircle2, ChevronRight, Zap, Lock, Sparkles, Gem, Swords, Glasses, Smile, Users, Star, MapPin, FileText } from "lucide-react";
import { useGame } from "../../store/game";
import { getSystemUnlockChapter, isSystemUnlocked } from "../../store/slices/storySlice";
import { getBuildingFogLockInfo, isZoneClearedByPlot } from "../../engine/fogLock";
import { heistPlanPreview, bossHeistFactor, getHeistDailyRepeatInfo, getRequiredHeistPlans, getHeistPrepMaxPlans } from "../../engine/gameEngine";
import { useNow } from "../../hooks/useNow";
import { dur, cedi, big } from "../../lib/fmt";
import { Btn, Card, Bar, SectionTitle, Chip, Sheet } from "../../components/game/ui";
import { HEIST_EVENT_MAP, ROLE_ARCH } from "../../data/gameData";
import { getDailyHeists, ALL_66_HEISTS } from "../../data/heistsData";
import { cdText } from "../../components/game/v9";
import { CrewTypeIcon, CrewStatIcon } from "../../components/game/CrewTypeIcon";
import { playHeistLaunchSfx, playHeistCompleteSfx } from "../../lib/sound";
import { triggerHaptic } from "../../lib/haptics";
import { toast } from "../../lib/toastGate";
import { resolveHeistBuildingLocation, getCachedCityLayout, getActiveStoryObjectiveHeist, getObjectiveRequiredHeistIds } from "../../components/three/heistMapLocations";
import { useRunStore } from "../../stores/useRunStore";
import EnemyCrewStrip from "../../components/game/EnemyCrewStrip";
import { buildHeistSecurityEnemyProfile } from "../../lib/enemyLoadout";
function PlanSheet({ tpl, draft = null, isStoryTarget = false, onClose, onLaunchAnim }) {
  const { p, d, config, act } = useGame(useShallow((s) => ({ p: s.player, d: s.derived, config: s.config, act: s.act })));
  const now = useNow(1000);
  const [sel, setSel] = useState(() => {
    if (!draft?.crewId) return {};
    const c = (p.crew || []).find((x) => x.id === draft.crewId);
    const a = String(c?.assign || "");
    if (!c || a.startsWith("heist") || a.startsWith("build:") || a.startsWith("trafficking:") || a.startsWith("project:") || a === "listed" || c.status === "kidnapped" || c.injury || (c.injured_until && c.injured_until > now)) return {};
    const matchIdx = tpl.roles.findIndex((r) => {const baseRole = r.split(" ")[0]; return c.arch === ROLE_ARCH[baseRole];});
    if (matchIdx < 0) return {};
    return { [`${matchIdx}::${tpl.roles[matchIdx]}`]: draft.crewId };
  });
  const [approach, setApproach] = useState("balanced");
  const [prep, setPrep] = useState([]);
  const isInjured = (c) => Boolean(c.injury || (c.injured_until && c.injured_until > now));
  const isHardLocked = (c) => {const a = String(c?.assign || ""); return a.startsWith("heist") || a.startsWith("build:") || a.startsWith("trafficking:") || a.startsWith("project:") || a === "listed";};
  const getStationLabel = (c) => {
    const a = String(c?.assign || "");
    if (a === "defense") return "Defense";
    if (a.startsWith("hustle:plot_")) return "Plot";
    if (a.startsWith("hustle:")) return "Business";
    if (a.startsWith("front:")) return "Front";
    if (a.startsWith("facility:")) return "Facility";
    if (a) return "Busy";
    return null;
  };
  const slotKeys = tpl.roles.map((r, i) => `${i}::${r}`);
  const filled = slotKeys.every((k) => {
    const cid = sel[k];
    if (!cid) return false;
    const role = k.split("::")[1];
    const baseRole = role.split(" ")[0];
    const reqArch = ROLE_ARCH[baseRole];
    const cm = (p.crew || []).find((x) => x.id === cid);
    if (!cm || isInjured(cm) || cm.status === "kidnapped" || isHardLocked(cm)) return false;
    return !reqArch || cm.arch === reqArch;
  });
  const missingRoleTypes = useMemo(() => {
    const needed = {};
    for (const r of tpl.roles) {
      const baseRole = r.split(" ")[0];
      const reqArch = ROLE_ARCH[baseRole];
      if (!reqArch) continue;
      if (!needed[reqArch]) needed[reqArch] = { label: baseRole, need: 0 };
      needed[reqArch].need += 1;
    }
    const eligibleByArch = {};
    for (const c of p.crew || []) {
      if (isInjured(c) || c.status === "kidnapped" || isHardLocked(c)) continue;
      eligibleByArch[c.arch] = (eligibleByArch[c.arch] || 0) + 1;
    }
    const missing = [];
    for (const [arch, info] of Object.entries(needed)) {
      if ((eligibleByArch[arch] || 0) < info.need) missing.push(info.label);
    }
    return missing;
  }, [tpl.roles, p.crew, now]);
  const cleanSel = useMemo(() => Object.fromEntries(Object.entries(sel).filter(([, v]) => v)), [sel]);
  const hasInspiredPitch = Object.values(sel).some((cid) => {const cm = (p.crew || []).find((x) => x.id === cid); return cm?.active_request?.kind === "heist" && cm.active_request.heist_id === tpl.id;});
  const ap = config.approaches[approach];
  const ownedBoostItems = config.black_market.filter((i) => i.kind === "heist_boost" && (p.inv?.[i.id] || 0) > 0);
  const preview = useMemo(() => heistPlanPreview(p, tpl, cleanSel, approach, prep, now), [p, tpl, cleanSel, approach, prep, now]);
  const pct = preview.pct;
  const reward = preview.baseReward;
  const bossOdds = useMemo(() => bossHeistFactor(p, approach), [p, approach]);
  const oddsTier = useMemo(() => {
    if (!filled) return { label: "Incomplete Crew", badgeClass: "border-zinc-700 bg-surface2 text-zinc-400", barClass: "bg-zinc-700" };
    if (pct < 40) return { label: "High Risk", badgeClass: "border-blood/60 bg-blood/10 text-[#F87171]", barClass: "bg-[#B42322] dark:bg-[#A62C2B]" };
    if (pct < 65) return { label: "Moderate", badgeClass: "border-gold/55 bg-[#201B12] text-gold", barClass: "bg-[#B57B1B] dark:bg-[#C5A059]" };
    if (pct < 80) return { label: "Favorable", badgeClass: "border-kgreen/55 bg-kgreen/10 text-kgreen", barClass: "bg-kgreen" };
    return { label: "High Advantage", badgeClass: "border-sky-500/45 bg-[#11202B] text-sky-300", barClass: "bg-sky-400" };
  }, [filled, pct]);
  const baseScaleReward = Math.floor(tpl.reward * (1 + 0.08 * p.level));
  const prepCost = prep.reduce((s, k) => s + Math.floor(baseScaleReward * config.prep[k].cost), 0);
  const requiredPlans = getRequiredHeistPlans(Number(tpl.tier || 1));
  const availablePlans = Number(p.heist_prep?.plans || 0);
  const hasEnoughPlans = availablePlans >= requiredPlans;
  const durS = preview.durSeconds;
  const togglePrep = (k) => setPrep(prep.includes(k) ? prep.filter((x) => x !== k) : [...prep, k]);
  const autoFillBestCrew = () => {
    const nextSel = {};
    const usedIds = new Set();
    for (const slotKey of slotKeys) {
      const role = slotKey.split("::")[1];
      const baseRole = role.split(" ")[0];
      const reqArch = ROLE_ARCH[baseRole];
      const statKey = config.roles[baseRole] || "muscle";
      const candidates = (p.crew || [])
        .filter((c) => {
          if (usedIds.has(c.id)) return false;
          if (reqArch && c.arch !== reqArch) return false;
          if (isInjured(c) || c.status === "kidnapped") return false;
          if (isHardLocked(c)) return false;
          return true;
        })
        .sort((a, b) => {
          const aStat = d?.crew_eff?.[a.id]?.[statKey] ?? a.stats?.[statKey] ?? 5;
          const bStat = d?.crew_eff?.[b.id]?.[statKey] ?? b.stats?.[statKey] ?? 5;
          if (bStat !== aStat) return bStat - aStat;
          const aFree = !a.assign ? 1 : 0;
          const bFree = !b.assign ? 1 : 0;
          return bFree - aFree;
        });
      if (candidates[0]) {nextSel[slotKey] = candidates[0].id; usedIds.add(candidates[0].id);}
    }
    setSel(nextSel);
  };
  return (
    <Sheet open onClose={onClose} testid="heist-plan-sheet">
      <div className="text-[11px] font-bold uppercase tracking-widest text-blood"> Operation ({d?.heist_count ?? 0}/{d?.heist_limit ?? 3} Today) </div>
      <h3 className="font-display text-2xl uppercase text-zinc-100">{tpl.name}</h3>
      <div className="mt-1 text-xs text-zinc-300 flex flex-wrap items-center gap-x-2 gap-y-1" data-testid="heist-plan-summary">
        <span>{dur(durS)} · +{preview.heat} heat</span>
        {preview.isDailyRepeat && (
          <span className="inline-flex items-center gap-1 rounded-[3px] border border-blood/65 bg-blood/15 px-1.5 py-0.5 font-mono text-[10px] font-black uppercase text-[#F87171] tabular-nums" data-testid="heist-plan-repeat-warning">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            <span>Repeat Today · x1.5 Timer · x2 Heat</span>
          </span>
        )}
        {(ownedBoostItems.length > 0 || preview.activeHeistBuffs.length > 0) && <span>· {[...ownedBoostItems.map((i) => i.name), ...preview.activeHeistBuffs.map((b) => b.name)].join(", ")}</span>}
      </div>
      <div className="mt-4 text-[10.5px] font-mono font-bold uppercase tracking-wider text-gold">Approach</div>
      <div className="mt-1.5 grid grid-cols-4 gap-1.5">
        {Object.entries(config.approaches).map(([k, a]) => (
          <button
            key={k}
            onClick={() => setApproach(k)}
            data-testid={`heist-approach-${k}`}
            className={`btn-press min-h-[36px] rounded-[4px] border px-1.5 py-2 text-[11px] font-black uppercase transition-colors ${
              approach === k ? "border-gold bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "border-zinc-700 bg-surface text-zinc-200 hover:border-gold/60"
            }`}
          >
            {a.name}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {Object.entries(config.prep).map(([k, x]) => (
          <button
            key={k}
            onClick={() => togglePrep(k)}
            data-testid={`heist-prep-${k}`}
            className={`btn-press rounded-[4px] border p-2.5 text-left transition-colors ${prep.includes(k) ? "border-kgreen/65 bg-[#15221C]" : "border-zinc-700 bg-surface hover:border-[#3A4558]"}`}
          >
            <div className={`text-xs font-bold ${prep.includes(k) ? "text-kgreen" : "text-zinc-100"}`}>{x.name}</div>
            <div className="text-[11px] font-mono tabular-nums text-gold mt-0.5">{cedi(Math.floor(baseScaleReward * x.cost))}</div>
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-zinc-300 tabular-nums">Crew Roster ({Object.values(sel).filter(Boolean).length}/{slotKeys.length})</span>
        <div className="flex items-center gap-1.5">
          {Object.values(sel).some(Boolean) && (
            <button
              type="button"
              onClick={() => setSel({})}
              className="btn-press min-h-[32px] rounded-[4px] border border-zinc-700 bg-surface px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-zinc-100"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={autoFillBestCrew}
            data-testid="heist-autofill-crew-btn"
            className="btn-press min-h-[32px] flex items-center gap-1 rounded-[4px] border border-gold/60 bg-[#1F1B13] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-gold hover:bg-[#B57B1B] dark:bg-[#C5A059] hover:text-white dark:text-[#0E1117]"
          >
            <Zap className="h-3 w-3" />
            Auto-Fill
          </button>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-1 gap-3">
        {slotKeys.map((slotKey, slotIdx) => {
          const role = slotKey.split("::")[1];
          const baseRole = role.split(" ")[0];
          const reqArch = ROLE_ARCH[baseRole];
          const statKey = config.roles[baseRole] || "muscle";
          const availableCrew = (p.crew || [])
            .filter((c) => {
              if (reqArch && c.arch !== reqArch) return false;
              if (sel[slotKey] === c.id) return true;
              if (Object.entries(sel).some(([k, id]) => id === c.id && k !== slotKey)) return false;
              if (isInjured(c) || c.status === "kidnapped") return false;
              if (isHardLocked(c)) return false;
              return true;
            })
            .sort((a, b) => {
              if (sel[slotKey] === a.id) return -1;
              if (sel[slotKey] === b.id) return 1;
              const aStat = d?.crew_eff?.[a.id]?.[statKey] ?? a.stats?.[statKey] ?? 5;
              const bStat = d?.crew_eff?.[b.id]?.[statKey] ?? b.stats?.[statKey] ?? 5;
              if (bStat !== aStat) return bStat - aStat;
              const aFree = !a.assign ? 1 : 0;
              const bFree = !b.assign ? 1 : 0;
              return bFree - aFree;
            });
          const hasAnyOfRole = (p.crew || []).some((c) => !reqArch || c.arch === reqArch);
          return (
            <div key={slotKey} className={`min-w-0 rounded-[5px] border bg-surface p-2.5 ${availableCrew.length === 0 ? "border-blood/50" : "border-zinc-700"}`}>
              <div className="mb-2 flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="rounded-[3px] border border-zinc-700 bg-surface2 px-1.5 py-0.5 font-mono text-[9px] text-zinc-300 tabular-nums"> #{slotIdx + 1} </span>
                  <CrewTypeIcon role={baseRole} size="xs" />
                  <span className="truncate font-display text-xs text-zinc-100">{baseRole}</span>
                  <span className="font-mono text-[9px] text-zinc-500">({statKey})</span>
                </div>
                <span className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold tabular-nums ${availableCrew.length === 0 ? "text-[#F87171]" : "text-zinc-400"}`}><Users className="h-3 w-3" />{availableCrew.length}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {availableCrew.map((c) => {
                  const stationLabel = getStationLabel(c);
                  const on = sel[slotKey] === c.id;
                  const statVal = d?.crew_eff?.[c.id]?.[statKey] ?? c.stats?.[statKey] ?? 5;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSel({ ...sel, [slotKey]: on ? undefined : c.id })}
                      data-testid={`heist-role-${role}-${c.id}`}
                      className={`btn-press min-w-0 rounded-[4px] border px-2.5 py-2 text-left text-[11px] transition-colors ${
                        on
                          ? "border-gold bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]"
                          : stationLabel ? "border-zinc-700 bg-[#1B1D19] text-zinc-100 hover:border-gold/65" : "border-zinc-800 bg-surface2 text-zinc-100 hover:border-gold/65"
                      }`}
                    >
                      <div className="font-black flex items-center justify-between gap-1 min-w-0">
                        <div className="flex items-center gap-1 min-w-0">
                          <CrewTypeIcon role={c.arch} size="xs" />
                          <span className="truncate">{c.name.split(" ")[0]}</span>
                          <Star className={`h-3 w-3 shrink-0 ${on ? "text-white dark:text-[#0E1117] fill-[#0E1218]" : "text-gold fill-[#C5A059]"}`} title="Role Match" />
                        </div>
                        {on ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-white dark:text-[#0E1117] shrink-0" />
                        ) : stationLabel ? (<span className="font-mono text-[8.5px] font-bold uppercase text-gold shrink-0" title={`Stationed: ${stationLabel}`}> {stationLabel} </span>) : null}
                      </div>
                      <div className={`mt-1.5 flex items-center gap-2.5 text-[10px] font-mono tabular-nums ${on ? "text-white dark:text-[#0E1117] font-black" : "text-zinc-400 font-bold"}`}>
                        <span className="inline-flex items-center gap-0.5"><CrewStatIcon stat={statKey} className={`h-3 w-3 shrink-0 ${on ? "text-white dark:text-[#0E1117]" : "text-gold"}`} />{statVal}</span>
                        <span className="inline-flex items-center gap-0.5"><Smile className="h-3 w-3 shrink-0" />{c.morale ?? 85}</span>
                      </div>
                    </button>
                  );
                })}
                {availableCrew.length === 0 && (
                  <div className="col-span-full py-2 px-3 border border-dashed border-blood/45 bg-blood/5 text-[11px] font-semibold text-[#F87171] rounded-[4px] flex items-center justify-center gap-1.5" data-testid={`heist-missing-role-${slotIdx}`}>
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    <span>{hasAnyOfRole ? `No free ${baseRole}` : `Requires ${baseRole}`}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 rounded-[5px] border border-zinc-700 bg-surface p-3" data-testid="heist-odds-visual-indicator">
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs mb-2">
          <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-zinc-200"><Sparkles className="h-3.5 w-3.5 text-gold" />{oddsTier.label}</span>
          <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
            {hasInspiredPitch && (
              <span className="px-1.5 py-0.5 rounded-[3px] text-[9.5px] font-bold uppercase border border-kgreen/55 bg-kgreen/10 text-kgreen" data-testid="heist-inspired-pitch-badge">PITCH</span>
            )}
            <span className="inline-flex items-center gap-1 text-zinc-300"><Glasses className="h-3.5 w-3.5 text-kgreen shrink-0" />{bossOdds.bossStealth}</span>
            <span className="inline-flex items-center gap-1 text-zinc-300"><Swords className="h-3.5 w-3.5 text-blood shrink-0" />{bossOdds.bossMuscle}</span>
          </div>
        </div>
        <Bar pct={filled ? pct : 0} color={pct >= 65 ? "green" : pct >= 40 ? "gold" : "red"} />
      </div>
      <div
        data-testid="heist-plan-requirement-box"
        className={`mt-3 flex items-center justify-between gap-2 rounded-[5px] border px-3 py-2 text-xs ${
          hasEnoughPlans ? "border-kgreen/50 bg-[#13211A] text-kgreen" : "border-blood/60 bg-blood/10 text-[#F87171]"
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <FileText className="h-3.5 w-3.5 shrink-0" />
          <span className="font-bold uppercase tracking-wide truncate">
            Tier {tpl.tier || 1} Blueprint Cost: {requiredPlans} Plan{requiredPlans > 1 ? "s" : ""}
          </span>
        </div>
        <span className="font-mono text-[11px] font-black tabular-nums shrink-0">
          {hasEnoughPlans ? `Stock: ${availablePlans}` : `Have ${availablePlans}/${requiredPlans} · Boss Den`}
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-zinc-800 pt-3">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 tabular-nums" data-testid="heist-chance">
          <Clock className="h-3.5 w-3.5 text-zinc-400" />
          <span>{dur(durS)}</span>
          {prepCost > 0 && <span className="text-zinc-500">· {cedi(prepCost)}</span>}
        </div>
        <div className="flex items-center gap-1.5 text-gold font-display text-lg tabular-nums">
          <Coins className="h-4 w-4 shrink-0" />
          <b>{cedi(preview.payoutEst)}</b>
        </div>
      </div>
      <Btn
        className="mt-3 w-full py-3"
        disabled={!filled || !hasEnoughPlans || Number(p.dirty) < prepCost || (!(tpl.storyOnly || isStoryTarget) && (d.cooldowns?.heist_left_by?.[tpl.id] || 0) > 0) || Boolean(p.arrested_until && now < p.arrested_until)}
        data-testid="heist-start-btn"
        onClick={() => {
          playHeistLaunchSfx();
          triggerHaptic("heist");
          onLaunchAnim && onLaunchAnim(tpl.name);
          act("heist_start", {tpl: tpl.id, approach, prep, crew: cleanSel, pct, story_target: Boolean(tpl.storyOnly || isStoryTarget),});
          onClose();
        }}
      >
        {p.arrested_until && now < p.arrested_until
          ? "Locked Up"
          : !hasEnoughPlans
          ? `Need ${requiredPlans} Plan${requiredPlans > 1 ? "s" : ""} (Have ${availablePlans})`
          : !filled && missingRoleTypes.length > 0
          ? `Need ${missingRoleTypes.join(" & ")}`
          : `Launch (-${requiredPlans} Plan${requiredPlans > 1 ? "s" : ""})`}
      </Btn>
    </Sheet>
  );
}
function ResultSheet({ res, onClose }) {
  const isSuccess = res.outcome === "success";
  const isPartial = res.outcome === "partial";
  const color = isSuccess ? "text-kgreen" : isPartial ? "text-gold" : "text-blood";
  return (
    <Sheet open onClose={onClose} testid="heist-result-sheet">
      <div
        className={`relative rounded-[5px] border px-3.5 py-3 text-center ${
          isSuccess ? "border-kgreen/50 bg-[#14221B] payout-hero-burst" : isPartial ? "border-gold/45 bg-[#1D1912] payout-hero-burst" : "border-blood/55 bg-[#1E1316] combat-hit-recoil"
        }`}
      >
        <div className="relative inline-flex items-center justify-center">
          {(isSuccess || isPartial) && <span className="payout-ring-pulse text-gold" />}
          <div className={`font-display text-2xl sm:text-3xl uppercase font-black ${color}`} data-testid="heist-result-outcome">{isSuccess ? "Clean Extraction" : isPartial ? "Partial Take" : "Heist Botched"}</div>
        </div>
        <div className="mt-1.5 text-xs text-zinc-400 font-mono tabular-nums">
          <b className={`text-gold font-display text-lg ${isSuccess || isPartial ? "inline-block payout-value-pop" : ""}`}>{cedi(res.reward)}</b>
        </div>
      </div>
      {res.drop && (
        <div className="mt-3 rounded-[4px] border border-gold/45 bg-[#1E1A12] px-3 py-2 text-xs text-gold flex items-center gap-1.5" data-testid="heist-result-drop">
          <Zap className="h-4 w-4 shrink-0" />
          Rare Loot Acquired: {useGame.getState().config.gear.find((g) => g.id === res.drop)?.name || res.drop}. Check your Locker.
        </div>
      )}
      {res.luxury_drop && (
        <div className="mt-3 rounded-[4px] border border-pink-500/45 bg-pink-950/20 px-3 py-2 text-xs text-pink-300 flex items-center gap-1.5" data-testid="heist-result-luxury-drop">
          <Gem className="h-4 w-4 text-pink-400 shrink-0" />
          <span>Rare Luxury Asset Plundered: <b>{res.luxury_drop}</b>. Stashed in Syndicate Vault.</span>
        </div>
      )}
      <div className="mt-3 rounded-[5px] border border-zinc-700 bg-zinc-900 p-3 font-mono text-xs text-zinc-300 space-y-1" data-testid="heist-log">
        {res.log.map((l, i) => (<div key={i} className={l.includes("Botched") || l.includes("Alarm") ? "text-blood" : i === res.log.length - 1 ? color : ""}> &gt; {l} </div>))}
      </div>
      <Btn className="mt-4 w-full" onClick={onClose} data-testid="heist-result-close-btn">Continue</Btn>
    </Sheet>
  );
}
export default function Heists({ focusHeistId = null } = {}) {
  const isFocusedHeist = Boolean(focusHeistId);
  const { p, d, config, act, openMore, openTacticalArena, storyProgress, pendingHeistDraft, clearPendingHeistDraft } = useGame(
    useShallow((s) => ({
      p: s.player,
      d: s.derived,
      config: s.config,
      act: s.act,
      openMore: s.openMore,
      openTacticalArena: s.openTacticalArena,
      storyProgress: s.storyProgress,
      pendingHeistDraft: s.pendingHeistDraft,
      clearPendingHeistDraft: s.clearPendingHeistDraft,
    }))
  );
  const now = useNow(1000);
  const [plan, setPlan] = useState(null);
  const [res, setRes] = useState(null);
  const [shakeScreen, setShakeScreen] = useState(false);
  const [heistFlashBanner, setHeistFlashBanner] = useState(null);
  const triggerHeistShake = useCallback((bannerText = null) => {
    setShakeScreen(true);
    if (bannerText) setHeistFlashBanner(bannerText);
    setTimeout(() => setShakeScreen(false), 620);
    if (bannerText) setTimeout(() => setHeistFlashBanner(null), 1650);
  }, []);
  const todayKey = new Date(now * 1000).toISOString().slice(0, 10);
  const dailyTargets = useMemo(() => getDailyHeists(todayKey), [todayKey]);
  const mapLayout = useMemo(() => getCachedCityLayout(p?.island_seed), [p?.island_seed]);
  const bossOverview = useMemo(() => bossHeistFactor(p, "balanced"), [p]);
  const heistCount = d?.heist_count ?? (p.heist_day?.day === todayKey ? p.heist_day.count : 0);
  const heistLimit = d?.heist_limit ?? (config.daily_heist_base_limit || 3);
  const heistCdOf = (id) => {
    if (p.heists.some((h) => h.tpl === id)) return 0;
    const until = d?.cooldowns?.heist_until_by?.[id] || 0;
    return Math.max(0, until - now);
  };
  const readyIds = d?.badges?.heist?.ready_ids || [];
  const limitReached = d?.heist_limit_reached ?? (heistCount >= heistLimit);
  const heistsUnlocked = isSystemUnlocked("heists", storyProgress);
  const heistsUnlockCh = getSystemUnlockChapter("heists");
  const activeStoryHeist = useMemo(
    () => (heistsUnlocked ? getActiveStoryObjectiveHeist(p, d, storyProgress) : null),
    [heistsUnlocked, p, d, storyProgress]
  );
  const objectiveRequiredHeistIds = useMemo(
    () => getObjectiveRequiredHeistIds(p, d, storyProgress, dailyTargets, mapLayout),
    [p, d, storyProgress, dailyTargets, mapLayout]
  );
  const combinedTargets = useMemo(() => {
    if (!activeStoryHeist) return dailyTargets;
    const rest = dailyTargets.filter((t) => t.id !== activeStoryHeist.id);
    return [activeStoryHeist, ...rest];
  }, [activeStoryHeist, dailyTargets]);
  const runningHeistTplSet = useMemo(() => new Set((p.heists || []).map((h) => h.tpl)), [p.heists]);
  const unlockedTargets = useMemo(() => {
    return combinedTargets.filter((t) => {
      if (runningHeistTplSet.has(t.id)) return true;
      const isStoryTarget = Boolean(activeStoryHeist && t.id === activeStoryHeist.id);
      const loc = resolveHeistBuildingLocation(t, mapLayout, {
        playerPlots: p?.player_plots,
        requireOpenTurf: isStoryTarget || objectiveRequiredHeistIds.has(t.id),
      });
      return isZoneClearedByPlot(loc.zoneId, p?.player_plots);
    });
  }, [combinedTargets, runningHeistTplSet, activeStoryHeist, mapLayout, p?.player_plots, objectiveRequiredHeistIds]);
  const lockedCount = unlockedTargets.filter((t) => heistCdOf(t.id) > 0).length;
  const visibleActiveHeists = useMemo(() => (isFocusedHeist ? p.heists.filter((h) => h.tpl === focusHeistId) : p.heists), [isFocusedHeist, focusHeistId, p.heists]);
  const visibleTargets = useMemo(() => {
    if (!isFocusedHeist) return unlockedTargets;
    const match = unlockedTargets.find((t) => t.id === focusHeistId) || (runningHeistTplSet.has(focusHeistId) ? ALL_66_HEISTS.find((t) => t.id === focusHeistId) : null);
    return match ? [match] : [];
  }, [isFocusedHeist, focusHeistId, unlockedTargets, runningHeistTplSet]);
  useEffect(() => {
    if (!pendingHeistDraft?.heistId) return;
    const match = unlockedTargets.find((t) => t.id === pendingHeistDraft.heistId) || (runningHeistTplSet.has(pendingHeistDraft.heistId) ? ALL_66_HEISTS.find((t) => t.id === pendingHeistDraft.heistId) : null);
    if (match) {setPlan({ tpl: match, draft: pendingHeistDraft });}
    clearPendingHeistDraft();
  }, [pendingHeistDraft, unlockedTargets, runningHeistTplSet, clearPendingHeistDraft]);
  const tierBadge = (tier = 1) => {
    switch (tier) {
      case 8: return { label: "T8", cls: "bg-[#221520] text-pink-300 border-pink-500/40" };
      case 7: return { label: "T7", cls: "bg-blood/10 text-[#F87171] border-blood/55" };
      case 6: return { label: "T6", cls: "bg-[#211913] text-orange-300 border-orange-500/45" };
      case 5: return { label: "T5", cls: "bg-[#1F1B12] text-gold border-gold/45" };
      case 4: return { label: "T4", cls: "bg-[#1B1624] text-purple-300 border-purple-500/40" };
      case 3: return { label: "T3", cls: "bg-[#121D26] text-sky-300 border-sky-500/40" };
      case 2: return { label: "T2", cls: "bg-[#13211A] text-kgreen border-kgreen/45" };
      default: return { label: "T1", cls: "bg-surface2 text-zinc-300 border-zinc-700" };
    }
  };
  useEffect(() => {
    const hasExpiredEvents = p.heists?.some((h) => now < h.end && (h.events || []).some((e) => !e.resolved && now >= e.expires_at && e.expires_at <= h.end));
    if (hasExpiredEvents) {act("tick", {}, { silent: true });}
  }, [now, p.heists, act]);
  const startRoguelikeRun = useRunStore((s) => s.startRoguelikeRun);
  const openHeistModal = useRunStore((s) => s.openHeistModal);
  const activeRoguelikeRun = useRunStore((s) => s.activeHeistRun);
  return (
    <div className={`space-y-2.5 transition-transform ${shakeScreen ? "animate-heist-shake" : ""}`} data-testid="heists-tab-root">
      {!isFocusedHeist && (
        <div className="flex items-center justify-between gap-2 rounded-[6px] border border-amber-500/30 bg-surface px-2.5 py-1.5" data-testid="roguelike-heist-launcher">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span className="font-display text-xs font-bold uppercase text-zinc-100 truncate">5-Node Run</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {activeRoguelikeRun?.status === "active" ? (
              <button
                type="button"
                onClick={() => openHeistModal()}
                className="btn-press rounded-[5px] border border-amber-400/60 bg-amber-500/20 px-2.5 py-1 text-[10px] font-black uppercase text-amber-200 whitespace-nowrap"
              >
                Resume
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => startRoguelikeRun({ player: p, isDaily: false })}
                  className="btn-press rounded-[5px] border border-amber-400/50 bg-amber-500/15 px-2 py-1 text-[10px] font-bold uppercase text-amber-200 hover:bg-amber-500/25 whitespace-nowrap"
                >
                  Run
                </button>
                <button
                  type="button"
                  onClick={() => startRoguelikeRun({ player: p, isDaily: true })}
                  className="btn-press rounded-[5px] border border-emerald-400/50 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold uppercase text-emerald-200 hover:bg-emerald-500/25 whitespace-nowrap"
                >
                  Daily
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {heistFlashBanner && (
        <div className="rounded-[5px] border border-gold/55 bg-[#1B1812] px-3 py-2 text-center font-display text-xs uppercase tracking-widest text-gold payout-hero-burst" data-testid="heist-transition-banner" >
          {heistFlashBanner}
        </div>
      )}
      {visibleActiveHeists.length > 0 && (
        <div className="min-w-0">
          {!isFocusedHeist && <SectionTitle kicker="Operation in Progress" title="Live Tactical Heists" />}
          <div className="grid grid-cols-1 gap-3">
            {visibleActiveHeists.map((h) => {
              const tpl = ALL_66_HEISTS.find((t) => t.id === h.tpl) || config.heists.find((t) => t.id === h.tpl) || { id: h.tpl, name: h.tpl, dur: 1800, tier: 1 };
              const loc = resolveHeistBuildingLocation(tpl, mapLayout, {
                playerPlots: p?.player_plots,
                requireOpenTurf: objectiveRequiredHeistIds.has(tpl.id),
              });
              const ready = h.end <= now;
              const elapsed = now - (h.start || (h.end - tpl.dur));
              const total = h.end - (h.start || (h.end - tpl.dur));
              const progressPct = Math.min(100, Math.max(0, (elapsed / (total || 1)) * 100));
              const activeEvents = (h.events || []).filter((e) => now >= e.trigger_at && !e.resolved && now < e.expires_at);
              const resolvedEvents = (h.events || []).filter((e) => e.resolved);
              return (
                <Card key={h.id} accent={ready ? "green" : activeEvents.length > 0 ? "red" : "gold"} className={ready ? "payout-hero-burst" : ""} data-testid={`active-heist-${h.tpl}`} >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <span className="font-display uppercase text-sm sm:text-base text-zinc-100 font-bold block truncate">{tpl.name}</span>
                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-mono tabular-nums">
                        <b className="capitalize text-gold">{h.approach || "balanced"}</b> · <b className="text-zinc-100">{h.pct}%</b> · <MapPin className="h-2.5 w-2.5 text-gold shrink-0" /><span className="truncate font-sans">{loc.buildingName} · {loc.turfShortName}</span>
                      </div>
                    </div>
                    <span className={`font-mono text-xs sm:text-sm font-black tabular-nums shrink-0 ${ready ? "text-kgreen" : "text-gold"}`}> {ready ? "READY" : dur(h.end - now)} </span>
                  </div>
                  <div className="my-2"> <Bar pct={progressPct} color={ready ? "green" : activeEvents.length > 0 ? "red" : "gold"} /> </div>
                  <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-zinc-400 font-mono">
                    <Users className="h-3 w-3 shrink-0" />
                    <span>{Object.values(h.sel || {}).map((cid) => p.crew.find((c) => c.id === cid)?.name.split(" ")[0]).filter(Boolean).join(" · ")}</span>
                  </div>
                  {activeEvents.map((ev) => {
                    const evDef = HEIST_EVENT_MAP[ev.event_id];
                    if (!evDef) return null;
                    const timeLeft = Math.max(0, ev.expires_at - now);
                    return (
                      <div key={ev.uid} className="mt-2.5 rounded-[5px] border border-blood/70 bg-[#1D1215] p-2.5 space-y-2" data-testid={`heist-crisis-${ev.event_id}`} >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#F87171] min-w-0">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-blood" />
                            <span className="truncate">{evDef.title}</span>
                          </div>
                          <span className="text-[10.5px] font-mono font-bold text-[#F87171] bg-[#281417] px-2 py-0.5 rounded-[3px] border border-blood/55 tabular-nums shrink-0">{dur(timeLeft)}</span>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 pt-0.5">
                          {evDef.choices.map((choice) => {
                            const req = choice.req_role;
                            const hasRole = !req || Object.values(h.sel || {}).some((cid) => {const cm = p.crew.find((c) => c.id === cid); return cm && (cm.arch === ROLE_ARCH[req] || cm.arch === req.toLowerCase());});
                            const hasCleanCost = !choice.cost_clean || big(p.clean) >= big(choice.cost_clean);
                            const hasDirtyCost = !choice.cost_dirty || big(p.dirty) >= big(choice.cost_dirty);
                            const canDo = hasRole && hasCleanCost && hasDirtyCost;
                            return (
                              <button
                                key={choice.id}
                                disabled={!canDo}
                                onClick={() => {
                                  if (choice.launches_ambush) {
                                    act("engage_heist_ambush", { hid: h.id, event_uid: ev.uid });
                                    const selCrewIds = Object.values(h.sel || {}).filter(Boolean);
                                    const eligibleIds = selCrewIds.filter((cid) => {const cm = (p.crew || []).find((c) => c.id === cid); return Boolean(cm && !cm.injury && Number(cm.injured_until || 0) <= now);});
                                    const preselectedCrewId =
                                      eligibleIds.find((cid) => {
                                        const cm = (p.crew || []).find((c) => c.id === cid);
                                        if (!cm) return false;
                                        if (req) return cm.arch === ROLE_ARCH[req];
                                        return cm.arch === "enforcer";
                                      }) || eligibleIds[0];
                                    const tier = Number(tpl.tier || 1);
                                    const ambushProfile = buildHeistSecurityEnemyProfile(tpl, Number(p.level || 1), choice);
                                    openTacticalArena({
                                      kind: "heist_ambush",
                                      heistId: h.id,
                                      eventUid: ev.uid,
                                      choiceId: choice.id,
                                      preselectedCrewId,
                                      title: `${evDef.title} — Ambush`,
                                      enemyName: ambushProfile.name,
                                      enemyBoss: tpl.name,
                                      enemyPower: ambushProfile.power,
                                      enemyStats: ambushProfile.stats,
                                      enemyGear: ambushProfile.loadout,
                                      enemyLook: ambushProfile.look,
                                      enemyGender: ambushProfile.gender,
                                      enemyTraits: [`T${tier} Ambush`, ...ambushProfile.combatTraits.map((tr) => `${tr.label} (${tr.summary})`)],
                                      rewardPreview: "Bonus Loot",
                                      actionType: "resolve_heist_ambush",
                                      actionPayload: { hid: h.id, event_uid: ev.uid, choice_id: choice.id },
                                      onConfirmCallback: (r) => {
                                        if (r?.won) toast.success("Ambush cleared!");
                                        else if (r?.isDraw) toast.info("Standoff — broke contact.");
                                        else toast.error("Ambush setback — operative injured.");
                                      },
                                    });
                                    return;
                                  }
                                  act("resolve_heist_event", { hid: h.id, event_uid: ev.uid, choice_id: choice.id });
                                }}
                                className={`btn-press flex items-center justify-between gap-2 rounded-[4px] border p-2 text-left hover:border-gold disabled:opacity-40 transition-colors ${
                                  choice.launches_ambush ? "border-gold/55 bg-[#1D1812]" : "border-zinc-700 bg-surface"
                                }`}
                                data-testid={`heist-choice-${choice.id}`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                                    {choice.launches_ambush ? (<Swords className="h-3.5 w-3.5 text-gold shrink-0" />) : req ? (<CrewTypeIcon role={req} size="xs" muted={!hasRole} />) : null}
                                    <span className="truncate">{choice.label}</span>
                                    {choice.launches_ambush && (<span className="rounded border border-gold/45 bg-gold/10 px-1 py-0.5 font-mono text-[8.5px] font-black uppercase text-gold shrink-0"> Arena </span>)}
                                  </div>
                                </div>
                                <div className="shrink-0 text-right font-mono tabular-nums">
                                  {choice.cost_clean && <span className="text-[10px] text-emerald-400 block">{cedi(choice.cost_clean)}</span>}
                                  {choice.cost_dirty && <span className="text-[10px] text-gold block">{cedi(choice.cost_dirty)}</span>}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {resolvedEvents.length > 0 && (
                    <div className="mt-2 space-y-1 text-[10px]">
                      {resolvedEvents.map((e, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 text-zinc-400">
                          {e.penalty_applied ? (<span className="text-blood">{e.outcome}</span>) : (<span className="text-kgreen flex items-center gap-1"> <CheckCircle2 className="h-3 w-3" /> {e.outcome} </span>)}
                        </div>
                      ))}
                    </div>
                  )}
                  {ready && (
                    <Btn
                      variant="green"
                      className="mt-3 w-full py-2.5 font-bold"
                      onClick={() => {
                        triggerHeistShake(`Extracting Crew from ${tpl.name}...`);
                        act("heist_claim", { hid: h.id }, {
                          onResult: (r) => {
                            const won = r?.outcome === "success";
                            playHeistCompleteSfx(won);
                            triggerHaptic(won ? "success" : "danger");
                            if (!won && Array.isArray(r?.arrested) && r.arrested.length > 0) {
                              const names = r.arrested.map((a) => a.name).join(", ");
                              toast.error(`Police arrested ${names} for ${r.arrestHours || 8}h (Tier ${r.tier || 1} Heist failed)!`);
                            }
                            setRes(r);
                          },
                        });
                      }}
                      data-testid={`heist-claim-btn-${h.tpl}`}
                    >
                      Inspect Scores & Claim Loot
                    </Btn>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}
      {(!isFocusedHeist || visibleActiveHeists.length === 0) && (
      <div>
        {!isFocusedHeist && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-[6px] border border-zinc-800 bg-surface px-2.5 py-1.5 min-w-0" data-testid="boss-heist-readiness">
          <div className="flex items-center gap-2.5 text-[11px] font-mono font-bold tabular-nums text-zinc-300 min-w-0 overflow-x-auto hide-scrollbar">
            <span
              className={`inline-flex items-center gap-1 shrink-0 ${Number(p.heist_prep?.plans || 0) > 0 ? "text-kgreen" : "text-gold"}`}
              title="Heist Plans crafted in Boss Den"
              data-testid="heists-plan-stock-badge"
            >
              <FileText className="h-3 w-3 shrink-0" />
              <span>{Number(p.heist_prep?.plans || 0)}/{getHeistPrepMaxPlans(p)}</span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0" title="Stealth"><Glasses className="h-3 w-3 text-kgreen shrink-0" /><b className="text-zinc-100">{bossOverview.bossStealth}</b></span>
            <span className="inline-flex items-center gap-1 shrink-0" title="Muscle"><Swords className="h-3 w-3 text-blood shrink-0" /><b className="text-zinc-100">{bossOverview.bossMuscle}</b></span>
            <span
              data-testid="heist-daily-status"
              title={`Daily Heists (${heistCount}/${heistLimit})`}
              className={`inline-flex items-center gap-0.5 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-mono font-bold shrink-0 ${
                limitReached ? "border-blood/50 bg-blood/10 text-[#F87171]" : "border-kgreen/40 bg-kgreen/10 text-kgreen"
              }`}
            >
              {heistCount}/{heistLimit}
            </span>
            {lockedCount > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-gold shrink-0" data-testid="heist-cooldown" title={`${lockedCount} on cooldown`}>
                <Lock className="h-3 w-3 shrink-0" />{lockedCount}
              </span>
            )}
          </div>
          {(() => {
            const robFog = getBuildingFogLockInfo("robbery", p?.player_plots);
            const robFogLocked = Boolean(robFog?.locked);
            const robUnlocked = !robFogLocked && isSystemUnlocked("robbery", storyProgress);
            const rivUnlocked = isSystemUnlocked("rivals", storyProgress);
            return (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openMore("robbery")}
                  title="Hits & Robberies"
                  aria-label="Hits & Robberies"
                  className={`btn-press inline-flex h-7 items-center gap-1 rounded-[5px] border border-zinc-800 bg-zinc-950/70 px-2 text-[10px] font-bold uppercase ${robUnlocked ? "hover:border-gold text-zinc-200" : "opacity-60 text-zinc-400"}`}
                >
                  {!robUnlocked ? <Lock className="h-3 w-3 text-gold shrink-0" /> : <Zap className="h-3 w-3 text-gold shrink-0" />}
                  <span className="hidden sm:inline">Hits</span>
                </button>
                <button
                  type="button"
                  onClick={() => openMore("rivals")}
                  title="Rivals"
                  aria-label="Rivals"
                  className={`btn-press inline-flex h-7 items-center gap-1 rounded-[5px] border border-zinc-800 bg-zinc-950/70 px-2 text-[10px] font-bold uppercase ${rivUnlocked ? "hover:border-gold text-zinc-200" : "opacity-60 text-zinc-400"}`}
                >
                  {!rivUnlocked ? <Lock className="h-3 w-3 text-gold shrink-0" /> : <Swords className="h-3 w-3 text-blood shrink-0" />}
                  <span className="hidden sm:inline">Rivals</span>
                </button>
              </div>
            );
          })()}
        </div>
        )}
        {limitReached && p.heists.length === 0 && (!isFocusedHeist || !(activeStoryHeist && activeStoryHeist.id === focusHeistId)) && (
          <div className="mb-2 rounded-[5px] border border-zinc-800 bg-surface px-2.5 py-1.5 text-[11px] text-zinc-400" data-testid="heist-limit-banner">
            Daily limit hit ({heistCount}/{heistLimit}). Resets at midnight.
          </div>
        )}
        {!heistsUnlocked && (
          <div className="mb-2 rounded-[5px] border border-gold/45 bg-[#1B1812] px-2.5 py-1.5 text-[11px] text-gold flex items-center gap-1.5" data-testid="heist-story-lock-banner">
            <Lock className="h-3.5 w-3.5 text-gold shrink-0" />
            <span>Unlocks in <b>Ch. {heistsUnlockCh}</b>.</span>
          </div>
        )}
        <div className="grid grid-cols-1 gap-2">
          {visibleTargets.length === 0 && (
            <Card className="p-3 text-xs text-zinc-400 flex items-center justify-between gap-2" data-testid="heist-no-unlocked-targets">
              <span>No rotating heists available in unlocked turfs today.</span>
            </Card>
          )}
          {visibleTargets.map((t) => {
            const running = p.heists.some((h) => h.tpl === t.id);
            const heistCd = running ? 0 : heistCdOf(t.id);
            const readyAgain = readyIds.includes(t.id);
            const rewardAmt = Math.floor(t.reward * (1 + 0.08 * p.level));
            const tb = tierBadge(t.tier);
            const isStoryTarget = Boolean(activeStoryHeist && t.id === activeStoryHeist.id);
            const repeatInfo = getHeistDailyRepeatInfo(p, t.id, now);
            const displayDur = Math.round(t.dur * repeatInfo.durMult);
            const displayHeat = Math.round(t.heat * repeatInfo.heatMult);
            const loc = resolveHeistBuildingLocation(t, mapLayout, {
              playerPlots: p?.player_plots,
              requireOpenTurf: isStoryTarget || objectiveRequiredHeistIds.has(t.id),
            });
            const reqPlans = getRequiredHeistPlans(Number(t.tier || 1));
            const hasPlans = Number(p.heist_prep?.plans || 0) >= reqPlans;
            const disabled = !heistsUnlocked || running || (!isStoryTarget && (limitReached || heistCd > 0));
            return (
              <Card key={t.id} accent={isStoryTarget ? "green" : "gold"} data-testid={`heist-card-${t.id}`} className="p-2.5 min-w-0 w-full">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className={`text-[9px] font-mono font-bold uppercase px-1 py-0.5 rounded-[3px] border shrink-0 ${tb.cls}`}>{tb.label}</span>
                      <span
                        title={`Requires ${reqPlans} Heist Plan${reqPlans > 1 ? "s" : ""}`}
                        className={`inline-flex items-center gap-0.5 text-[9px] font-mono font-bold uppercase px-1 py-0.5 rounded-[3px] border shrink-0 tabular-nums ${
                          hasPlans ? "border-kgreen/40 bg-kgreen/10 text-kgreen" : "border-blood/50 bg-blood/10 text-[#F87171]"
                        }`}
                      >
                        <FileText className="h-2.5 w-2.5 shrink-0" />
                        <span>{reqPlans}</span>
                      </span>
                      {isStoryTarget && <Sparkles className="h-3 w-3 text-kgreen shrink-0" title="Active Story Target" />}
                      <div className="font-display text-[13px] uppercase text-zinc-100 font-bold truncate tracking-tight">{t.name}</div>
                      {repeatInfo.isDailyRepeat && (
                        <span className="inline-flex items-center gap-0.5 rounded-[3px] border border-blood/55 bg-blood/15 px-1 py-0.5 font-mono text-[8.5px] font-bold text-[#F87171] shrink-0" title="Repeat penalty: x1.5 timer, x2 heat">
                          <AlertTriangle className="h-2.5 w-2.5 shrink-0" />×2
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-400 min-w-0">
                      <MapPin className="h-3 w-3 text-gold shrink-0" />
                      <span className="truncate text-zinc-300">{loc.buildingName}</span>
                      <span className="shrink-0 font-mono text-[9.5px] text-zinc-500">{loc.turfShortName}</span>
                      {t.luxury_drop_chance && (
                        <span title={`${Math.round(t.luxury_drop_chance * 100)}% Luxury Drop`} className="inline-flex items-center gap-0.5 text-[9.5px] font-mono font-bold text-gold shrink-0 tabular-nums">
                          <Gem className="h-2.5 w-2.5" />{Math.round(t.luxury_drop_chance * 100)}%
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1">{t.roles.map((r, i) => (<CrewTypeIcon key={i} role={r} size="xs" inspect />))}</div>
                      <div className="flex items-center gap-2 whitespace-nowrap font-mono text-[10px] font-bold tabular-nums">
                        <span className={`inline-flex items-center gap-0.5 ${repeatInfo.isDailyRepeat ? "text-amber-300" : "text-zinc-400"}`}><Clock className="h-2.5 w-2.5 shrink-0" />{dur(displayDur)}</span>
                        <span className="inline-flex items-center gap-0.5 text-blood"><Flame className="h-2.5 w-2.5 shrink-0" />{displayHeat}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <div className="font-mono text-xs sm:text-sm text-gold font-black tracking-tight leading-none whitespace-nowrap tabular-nums">{cedi(rewardAmt)}</div>
                    <Btn
                      className="relative min-h-[30px] px-2.5 py-1 text-[10.5px] uppercase font-black tracking-wider"
                      disabled={disabled}
                      onClick={() => setPlan({ tpl: t })}
                      data-testid={`heist-plan-btn-${t.id}`}
                    >
                      {!heistsUnlocked
                        ? <><Lock className="h-3 w-3 mr-0.5" />Ch.{heistsUnlockCh}</>
                        : running ? "Active" : !isStoryTarget && heistCd > 0 ? <><Lock className="h-3 w-3 mr-0.5" />{cdText(heistCd)}</> : !isStoryTarget && limitReached ? "Limit" : <><span>Plan</span><ChevronRight className="h-3 w-3" /></>}
                      {!disabled && readyAgain && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 bg-kgreen rounded-full" />}
                    </Btn>
                  </div>
                </div>
                <EnemyCrewStrip profile={buildHeistSecurityEnemyProfile(t, p.level)} compact className="mt-2" />
              </Card>
            );
          })}
        </div>
      </div>
      )}
      {plan && (
        <PlanSheet tpl={plan.tpl} draft={plan.draft || null} isStoryTarget={activeStoryHeist?.id === plan.tpl.id} onClose={() => setPlan(null)} onLaunchAnim={(name) => triggerHeistShake(`Crew Deployed: ${name}`)} />
      )}
      {res && <ResultSheet res={res} onClose={() => setRes(null)} />}
    </div>
  );
}
