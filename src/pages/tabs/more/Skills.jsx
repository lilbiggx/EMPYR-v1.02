import React, { useState } from "react";
import { toast } from "../../../lib/toastGate";
import { useGamePick, useGame } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { MANSION_FACILITIES, VAULT_CAP_PER_LEVEL, UPGRADES } from "../../../data/gameData";
import { cedi, dur, big } from "../../../lib/fmt";
import { Building, Plus, Users, Hammer, Trash2, Clock, Sparkles, Lock, Dumbbell, ArrowRight } from "lucide-react";
import BottomSheet from "../../../components/game/BottomSheet";
import { ConditionStrip } from "../../../components/game/v9";
import CrewTypeIcon from "../../../components/game/CrewTypeIcon";
import BossSpecialistSkillTree from "../../../components/compound/BossSpecialistSkillTree";
import { statusOf } from "../Crew";
import { facilityArchMatch, facilityCond, conditionTier, facilityUpgradeCost, pendingCompletion, vaultCap, vaultUpgradeCost, bossEffectiveStats } from "../../../engine/gameEngine";
export default function Skills() {
  const { player: p, derived: d, config, act, openMore, setTab } = useGamePick("player", "derived", "config", "act", "openMore", "setTab");
  const now = useNow(1000);
  const [pickerSlot, setPickerSlot] = useState(null);
  const [crewPicker, setCrewPicker] = useState(null);
  const [stationPicker, setStationPicker] = useState(null);
  if (!p) return null;
  const bossStats = p.boss_stats || { brains: 5, wheels: 5, muscle: 7, stealth: 5 };
  const statBreakdown = bossEffectiveStats(p);
  const skillPoints = p.skill_points || 0;
  const facilities = p.facilities || {};
  const FACILITY_SLOTS_COUNT = 6;
  const installedFacilities = p.installed_facilities || [];
  const activeBuilds = p.facility_builds || [];
  return (
    <div className="space-y-2.5 pb-8" data-testid="skills-panel">
      <BossSpecialistSkillTree />
      <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <h2 className="font-display text-xs uppercase tracking-wider text-gold truncate">Boss Stats</h2>
            <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-zinc-800 bg-ink px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums">
              <b className={statBreakdown.totalEffective >= statBreakdown.totalRecommended ? "text-emerald-400" : "text-amber-300"}>
                {statBreakdown.totalEffective}
              </b>
              <span className="text-zinc-500">/{statBreakdown.totalRecommended}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab("crew")}
            data-testid="skills-train-crew-sp-btn"
            className="btn-press inline-flex items-center gap-1 h-7 rounded-[5px] bg-gold px-2 text-[10px] font-mono font-bold uppercase text-ink hover:opacity-90 tabular-nums shrink-0"
          >
            <Dumbbell className="h-3 w-3 shrink-0" />
            <span>{skillPoints} SP</span>
            <ArrowRight className="h-3 w-3 shrink-0" />
          </button>
        </div>
        <div className="grid grid-cols-4 divide-x divide-zinc-800 rounded-[5px] border border-zinc-800 bg-ink/80">
          {(["muscle", "brains", "wheels", "stealth"]).map((stat) => {
            const baseVal = statBreakdown.base[stat] ?? bossStats[stat] ?? 5;
            const gearBonus = statBreakdown.gear[stat] || 0;
            const effVal = statBreakdown.effective[stat] || baseVal;
            const recVal = statBreakdown.recommended[stat] || 7;
            const meetsRec = effVal >= recVal;
            return (
              <div key={stat} className="px-2 py-1.5 text-center" data-testid={`boss-stat-card-${stat}`}>
                <div className="text-[9px] font-mono uppercase text-zinc-500">{stat.slice(0, 3)}</div>
                <div className={`font-mono text-xs font-bold tabular-nums ${meetsRec ? "text-emerald-400" : "text-amber-300"}`}>
                  {effVal}
                  {gearBonus > 0 && <span className="text-[9px] text-sky-400 ml-0.5">+{gearBonus}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xs uppercase tracking-wider text-gold flex items-center gap-1.5">
            <Building className="h-3.5 w-3.5" />
            <span>Facilities</span>
          </h2>
          {activeBuilds.length > 0 && (() => {
            const quote = pendingCompletion(p, useGame.getState().now());
            const short = big(p.clean) < big(quote.cost);
            return (
              <button
                onClick={() => {act("complete_all_pending", {}, {onResult: () => {toast.success(`Completed ${quote.running} running task${quote.running === 1 ? "" : "s"} for GH₵${quote.cost.toLocaleString()}`);},});}}
                disabled={short}
                className="btn-press inline-flex items-center gap-1 h-7 px-2 bg-gold text-ink font-mono font-bold text-[10px] uppercase rounded-[5px] disabled:opacity-45 tabular-nums"
                title={`Rush every running build now: GH₵${quote.fee_each.toLocaleString()} clean each`}
                data-testid="complete-all-pending-btn"
              >
                <Sparkles className="h-3 w-3" />
                <span>Rush {cedi(quote.cost)}</span>
              </button>
            );
          })()}
        </div>
        <div className="grid grid-cols-1 gap-2">
          {Array.from({ length: FACILITY_SLOTS_COUNT }).map((_, slotIdx) => {
            const installed = installedFacilities.find((f) => f.slotIdx === slotIdx);
            const build = activeBuilds.find((b) => b.slotIdx === slotIdx);
            const facDef = installed ? MANSION_FACILITIES[installed.facilityId] : build ? MANSION_FACILITIES[build.fid] : null;
            const curLvl = installed ? (facilities[installed.facilityId] || 1) : 0;
            const assignedCrew = build ? p.crew.find(c => c.id === build.crew_id) : null;
            if (build && facDef) {
              const remaining = Math.max(0, build.end - now);
              const elapsed = now - build.start;
              const total = build.end - build.start;
              const pct = Math.min(100, Math.max(0, (elapsed / (total || 3600)) * 100));
              return (
                <div key={slotIdx} className="rounded-[6px] border border-gold/45 bg-amber-950/20 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] border border-gold/40 bg-gold/10 text-gold">
                        <Hammer className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-xs uppercase text-zinc-100 truncate">{facDef.name}</div>
                        <div className="text-[10px] font-mono text-zinc-400 truncate flex items-center gap-1">
                          <Users className="h-3 w-3 text-gold shrink-0" />
                          <span>{assignedCrew?.name || "Operative"}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-mono font-bold text-amber-300 inline-flex items-center gap-0.5 tabular-nums">
                        <Clock className="h-3 w-3" />{dur(remaining)}
                      </span>
                      <button
                        onClick={() => {act("complete_facility_build", { fid: build.fid }, {onResult: () => {toast.success(`${facDef.name} construction completed!`);},});}}
                        className="btn-press inline-flex items-center gap-1 h-7 px-2 bg-gold hover:opacity-90 text-ink font-mono font-bold text-[10px] uppercase rounded-[5px]"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Done</span>
                      </button>
                    </div>
                  </div>
                  <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-gold h-full transition-all duration-1000" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            }
            if (!facDef) {
              return (
                <div key={slotIdx} className="flex items-center justify-between px-2.5 py-2 rounded-[6px] border border-dashed border-zinc-800 bg-ink/50">
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Building className="h-3.5 w-3.5 text-zinc-500" />
                    <span className="text-[11px] font-mono uppercase">Slot {slotIdx + 1} · Empty</span>
                  </div>
                  <button
                    onClick={() => setPickerSlot(slotIdx)}
                    className="btn-press inline-flex items-center gap-1 h-7 px-2.5 bg-gold text-ink text-[10px] font-mono font-bold uppercase rounded-[5px]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Build</span>
                  </button>
                </div>
              );
            }
            const isMaxed = curLvl >= facDef.max;
            const cost = isMaxed ? 0 : facilityUpgradeCost(installed.facilityId, curLvl, p).clean;
            const facCond = facilityCond(p, installed.facilityId);
            const facCondState = conditionTier(facCond);
            const stationedIds = p.facility_assign?.[installed.facilityId] || [];
            const maxStationSlots = curLvl >= 2 ? 2 : 1;
            return (
              <div key={slotIdx} className="rounded-[6px] border border-zinc-800 bg-ink/60 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 font-display text-xs uppercase text-zinc-100">
                    <Building className="h-3.5 w-3.5 text-gold shrink-0" />
                    <span className="truncate">{facDef.name}</span>
                    <span className="text-[9px] font-mono text-gold px-1 rounded bg-gold/10 border border-gold/30 shrink-0">L{curLvl}/{facDef.max}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      disabled={isMaxed}
                      onClick={() => setCrewPicker({ fid: installed.facilityId, slotIdx, isUpgrade: true })}
                      className={`btn-press h-7 px-2 font-mono font-bold text-[10px] uppercase rounded-[5px] tabular-nums ${
                        isMaxed ? "border border-zinc-800 bg-surface text-zinc-500 cursor-not-allowed" : "bg-kgreen text-ink hover:opacity-90"
                      }`}
                      title={isMaxed ? "Already at max level" : `Upgrade for ${cedi(cost)} clean`}
                    >
                      {isMaxed ? "Max" : cedi(cost)}
                    </button>
                    <button
                      onClick={() => {
                        const updated = installedFacilities.filter((f) => f.slotIdx !== slotIdx);
                        act("update_installed_facilities", { facilities: updated });
                        toast.info(`Demolished ${facDef.name}`);
                      }}
                      className="btn-press flex h-7 w-7 items-center justify-center text-blood hover:bg-blood/15 rounded-[5px] border border-zinc-800 bg-surface"
                      title="Demolish facility"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-[10px] text-zinc-400 font-mono truncate">
                  {facDef.perks?.[0] || "Syndicate operational synergy active"}
                </div>
                <ConditionStrip
                  kind="facility"
                  id={installed.facilityId}
                  cond={facCond}
                  state={facCondState}
                  managed={stationedIds.length > 0}
                />
                <div className="flex items-center gap-1 pt-0.5">
                  {Array.from({ length: maxStationSlots }).map((_, sIdx) => {
                    const cid = stationedIds[sIdx];
                    const crewMember = cid ? (p.crew || []).find((c) => c.id === cid) : null;
                    const isSynergy = crewMember ? facilityArchMatch(facDef, crewMember.arch) : false;
                    return (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() => setStationPicker({ fid: installed.facilityId, facDef, slotIdx: sIdx })}
                        className={`flex-1 h-7 rounded-[5px] border flex items-center justify-center gap-1 px-2 text-[10px] font-mono font-bold uppercase transition-colors ${
                          crewMember
                            ? "border-gold/40 bg-gold/10 text-gold"
                            : "border-dashed border-zinc-700 bg-surface text-zinc-400 hover:border-gold hover:text-gold"
                        }`}
                        title={crewMember ? `${crewMember.name} stationed (gradual repair active)` : "Assign crew to stop wear and gradually repair facility"}
                        data-testid={`facility-station-slot-${installed.facilityId}-${sIdx}`}
                      >
                        <Users className="h-3 w-3 shrink-0" />
                        {crewMember ? (<span className="truncate">{crewMember.name.split(" ")[0]}{isSynergy ? " ★" : ""}</span>) : (<span>Assign</span>)}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {(() => {
        const vLvl = p.upgrades?.vault || 0;
        const vMax = UPGRADES.vault?.max || 99;
        const maxed = vLvl >= vMax;
        const nextCost = maxed ? 0 : vaultUpgradeCost(vLvl);
        const curCap = d?.vault_cap ?? vaultCap(p);
        const cleanBal = big(p.clean);
        const dirtyBal = big(p.dirty);
        const canAfford = !maxed && (cleanBal >= big(nextCost) || dirtyBal >= big(nextCost));
        const exposed = Math.max(0, Number(p.dirty || "0") - curCap);
        return (
          <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-display text-xs uppercase text-zinc-100 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-gold shrink-0" />
                <span>Vault L{vLvl}/{vMax}</span>
                <span className="font-mono text-[10px] text-gold tabular-nums">{cedi(curCap)}</span>
              </div>
              <div className={`text-[10px] font-mono mt-0.5 ${exposed > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                {exposed > 0 ? `${cedi(exposed)} exposed` : "All dirty shielded"}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openMore("vault")}
                className="btn-press h-7 rounded-[5px] border border-zinc-800 bg-ink px-2 text-[10px] font-mono font-bold uppercase text-zinc-300 hover:border-gold/60"
              >
                Vault
              </button>
              <button
                disabled={!canAfford || maxed}
                onClick={() => {
                  act("upgrade", { key: "vault" }, {onResult: (result) => {toast.success(`Vault upgraded to Level ${result?.lvl || vLvl + 1}! Protected capacity: ${cedi(curCap + VAULT_CAP_PER_LEVEL)}`);},});
                }}
                className="btn-press disabled:opacity-40 h-7 rounded-[5px] bg-gold px-2.5 text-[10px] font-mono font-bold uppercase text-ink tabular-nums"
                data-testid="skills-expand-vault-btn"
              >
                {maxed ? "Max" : `+${cedi(nextCost)}`}
              </button>
            </div>
          </div>
        );
      })()}
      {pickerSlot !== null && (() => {
        const availableCrewCount = (p.crew || []).filter((c) => !c.assign && !c.merc && c.status !== "kidnapped" && !c.injury && !(c.injured_until && c.injured_until > now)).length;
        return (
          <BottomSheet title={`Select Facility for Slot ${pickerSlot + 1}`} onClose={() => setPickerSlot(null)}>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-900 px-3 py-1.5 text-[11px] font-mono shadow-[2px_2px_0_#16181D]">
                <span className="font-bold text-zinc-300">Clean: <b className="text-[#0F6B3D] dark:text-emerald-400">{cedi(p.clean)}</b></span>
                <span className="font-bold text-zinc-300"> Free Crew: <b className={availableCrewCount > 0 ? "text-[#0F6B3D] dark:text-emerald-400" : "text-[#B91C1C] dark:text-rose-400"}>{availableCrewCount}</b> </span>
              </div>
              {Object.entries(MANSION_FACILITIES).map(([fid, fac]) => {
                const buildCost = facilityUpgradeCost(fid, 0, p).clean;
                const canAfford = big(p.clean) >= big(buildCost);
                const alreadyInstalled = installedFacilities.some((f) => f.facilityId === fid) || (facilities[fid] || 0) > 0;
                const alreadyBuilding = activeBuilds.some((b) => b.fid === fid);
                const blocked = alreadyInstalled || alreadyBuilding;
                return (
                  <button
                    key={fid}
                    type="button"
                    disabled={blocked}
                    onClick={() => {
                      if (blocked) return;
                      if (!canAfford) {toast.error(`Need GH₵${buildCost.toLocaleString()} Clean Cash to purchase this facility.`); return;}
                      if (availableCrewCount < 1) {toast.error("You need at least 1 free crew member to assign to the construction site!"); return;}
                      setPickerSlot(null);
                      setCrewPicker({ fid, slotIdx: pickerSlot, isUpgrade: false });
                    }}
                    className={`btn-press w-full flex items-center justify-between gap-2.5 p-3 border-2 rounded-[4px] bg-surface text-left transition-colors ${
                      blocked ? "border-[#16181D]/40 opacity-55 cursor-not-allowed" : "border-[#16181D] shadow-[2px_2px_0_#16181D] hover:border-[#EA8C22]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-black text-sm uppercase text-zinc-100 flex items-center gap-1.5 flex-wrap">
                        <Building className="h-4 w-4 shrink-0 text-[#9A4B06] dark:text-gold" />
                        <span className="truncate">{fac.name}</span>
                        {alreadyInstalled && <span className="text-[9px] font-mono text-[#0F6B3D] dark:text-teal-300 px-1.5 py-0.2 rounded-[3px] bg-[#E6F4EC] dark:bg-teal-950/60 border border-[#16181D]">BUILT</span>}
                        {alreadyBuilding && <span className="text-[9px] font-mono text-[#9A4B06] dark:text-amber-300 px-1.5 py-0.2 rounded-[3px] bg-[#FFF4E0] dark:bg-amber-950/60 border border-[#16181D]">BUILDING</span>}
                      </div>
                      {fac.perks?.[0] && (<div className="text-[10.5px] font-medium text-zinc-300 mt-0.5 truncate">{fac.perks[0]}</div>)}
                      <div className="text-[10px] font-mono font-bold text-[#9A4B06] dark:text-amber-300 mt-0.5">1h Build · 1 Crew</div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block rounded-[3px] border border-[#16181D] px-2 py-1 text-[10px] font-mono font-black ${
                          blocked
                            ? "bg-[#E8E1CF] dark:bg-zinc-900 text-zinc-400"
                            : canAfford ? "bg-[#E6F4EC] dark:bg-emerald-950/60 text-[#0F6B3D] dark:text-emerald-300" : "bg-[#FDECEA] dark:bg-rose-950/60 text-[#B91C1C] dark:text-rose-300"
                        }`}
                      >
                        {alreadyInstalled ? "Installed" : alreadyBuilding ? "In Progress" : `${cedi(buildCost)} Clean`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </BottomSheet>
        );
      })()}
      {crewPicker && (
        <BottomSheet title={`Assign Crew Builder: ${MANSION_FACILITIES[crewPicker.fid]?.name || "Facility"}`} kicker="Construction Site Assignment (1 Hour)" onClose={() => setCrewPicker(null)} >
          <div className="p-1 space-y-2">
            <div className="space-y-1.5 max-h-[360px] overflow-y-auto">
              {p.crew.map((c) => {
                const isInjured = Boolean(c.injury || (c.injured_until && c.injured_until > now));
                const isUnavailable = Boolean(c.assign || c.merc || c.status === "kidnapped" || isInjured);
                const stationStatus = statusOf(c, now, config, p);
                return (
                  <button
                    key={c.id}
                    disabled={isUnavailable}
                    onClick={() => {
                      act("upgrade_facility", {facility_id: crewPicker.fid, crew_id: c.id, slot_idx: crewPicker.slotIdx,}, {onResult: () => {toast.success(`Assigned ${c.name} to ${MANSION_FACILITIES[crewPicker.fid].name} construction! Takes 1h.`); setCrewPicker(null);},});
                    }}
                    className={`w-full flex items-center justify-between p-2.5 border-2 rounded-[4px] bg-surface transition-all ${
                      isUnavailable ? "border-[#16181D]/30 opacity-45 cursor-not-allowed" : "border-[#16181D] shadow-[2px_2px_0_#16181D] hover:border-gold"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-900 flex items-center justify-center font-display font-black text-xs text-gold">
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="text-left">
                        <div className="text-sm font-bold text-zinc-100 flex items-center gap-1.5"><span className="truncate">{c.name}</span><CrewTypeIcon role={c.arch} size="xs" /></div>
                        <div className="text-[10px] text-zinc-400 font-mono">L{c.lvl || 1}</div>
                      </div>
                    </div>
                    {isUnavailable ? (
                      <span className={`text-[10px] font-bold font-mono ${c.assign && !isInjured && c.status !== "kidnapped" ? "text-amber-400" : "text-rose-400"}`}>
                        {isInjured ? "Injured" : c.status === "kidnapped" ? "Kidnapped" : c.merc ? "Mercenary" : `Busy (${stationStatus.label})`}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#0F6B3D] dark:text-kgreen font-black border-2 border-[#16181D] bg-[#E6F4EC] dark:bg-kgreen/10 px-2 py-0.5 rounded-[4px] uppercase">Assign Builder →</span>
                    )}
                  </button>
                );
              })}
              {p.crew.length === 0 && (<div className="p-4 text-center text-xs text-zinc-500"> No crew available. </div>)}
            </div>
          </div>
        </BottomSheet>
      )}
      {stationPicker && (
        <BottomSheet title={stationPicker.facDef?.name || "Facility"} kicker="Maintenance" onClose={() => setStationPicker(null)} >
          <div className="p-1 space-y-2">
            {(p.facility_assign?.[stationPicker.fid] || [])[stationPicker.slotIdx] && (
              <button
                type="button"
                onClick={() => {
                  act("assign_facility_crew", {facility_id: stationPicker.fid, cid: null, slot: stationPicker.slotIdx,});
                  setStationPicker(null);
                  toast.info(`Unassigned crew from ${stationPicker.facDef?.name || "facility"}.`);
                }}
                className="w-full text-center py-2 text-xs font-black text-[#B91C1C] dark:text-rose-300 border-2 border-[#16181D] bg-[#FDECEA] dark:bg-rose-950/20 hover:opacity-90 rounded-[4px]"
              >
                Unassign Slot {stationPicker.slotIdx + 1}
              </button>
            )}
            <div className="space-y-1.5 max-h-[360px] overflow-y-auto">
              {(p.crew || []).map((c) => {
                const assignedHere = (p.facility_assign?.[stationPicker.fid] || []).includes(c.id);
                const otherAssign = Boolean(c.assign && !c.assign.startsWith(`facility:${stationPicker.fid}`));
                const isInjured = Boolean(c.injury || (c.injured_until && c.injured_until > now));
                const isUnavailable = Boolean(assignedHere || otherAssign || c.merc || c.status === "kidnapped" || isInjured);
                const stationStatus = statusOf(c, now, config, p);
                const isSynergy = facilityArchMatch(stationPicker.facDef, c.arch);
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={isUnavailable}
                    onClick={() => {
                      act(
                        "assign_facility_crew",
                        {facility_id: stationPicker.fid, crew_id: c.id, slot: stationPicker.slotIdx,},
                        {onResult: () => {toast.success(`Stationed ${c.name}.`); setStationPicker(null);},}
                      );
                    }}
                    className={`w-full flex items-center justify-between p-2.5 border-2 rounded-[4px] bg-surface transition-all ${
                      isUnavailable ? "border-[#16181D]/30 opacity-45 cursor-not-allowed" : "border-[#16181D] shadow-[2px_2px_0_#16181D] hover:border-gold"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-900 flex items-center justify-center font-display font-black text-xs text-gold">
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="text-left">
                        <div className="text-sm font-bold text-zinc-100 flex items-center gap-1.5">
                          <span className="truncate">{c.name}</span>
                          <CrewTypeIcon role={c.arch} size="xs" />
                          {isSynergy && (<span className="text-[9px] font-mono font-bold text-emerald-300 border border-emerald-500/40 bg-emerald-950/40 px-1 rounded">★</span>)}
                        </div>
                        <div className="text-[10px] text-zinc-400 font-mono">L{c.lvl || 1}</div>
                      </div>
                    </div>
                    {isUnavailable ? (
                      <span className={`text-[10px] font-bold font-mono ${c.assign && !isInjured && c.status !== "kidnapped" ? "text-amber-400" : "text-rose-400"}`}>
                        {assignedHere ? "Stationed Here" : isInjured ? "Injured" : c.status === "kidnapped" ? "Kidnapped" : c.merc ? "Mercenary" : `Busy (${stationStatus.label})`}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#0F6B3D] dark:text-kgreen font-black border-2 border-[#16181D] bg-[#E6F4EC] dark:bg-kgreen/10 px-2 py-0.5 rounded-[4px] uppercase">Station →</span>
                    )}
                  </button>
                );
              })}
              {(p.crew || []).length === 0 && (<div className="p-4 text-center text-xs text-zinc-500"> No crew available. </div>)}
            </div>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
export function SyndicateFacilitySlotEditor({ slotIdx = 0, directBuildOnEmpty = false }) {
  const { player: p, config, act } = useGamePick("player", "config", "act");
  const now = useNow(1000);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [crewPicker, setCrewPicker] = useState(null);
  const [stationPicker, setStationPicker] = useState(null);
  if (!p) return null;
  const facilities = p.facilities || {};
  const installedFacilities = p.installed_facilities || [];
  const activeBuilds = p.facility_builds || [];
  const installed = installedFacilities.find((f) => f.slotIdx === slotIdx);
  const build = activeBuilds.find((b) => b.slotIdx === slotIdx);
  const facDef = installed ? MANSION_FACILITIES[installed.facilityId] : build ? MANSION_FACILITIES[build.fid] : null;
  const curLvl = installed ? facilities[installed.facilityId] || 1 : 0;
  const assignedCrew = build ? (p.crew || []).find((c) => c.id === build.crew_id) : null;
  return (
    <div className="space-y-2.5" data-testid={`facility-slot-editor-${slotIdx}`}>
      {build && facDef ? (
        (() => {
          const remaining = Math.max(0, build.end - now);
          const elapsed = now - build.start;
          const total = build.end - build.start;
          const pct = Math.min(100, Math.max(0, (elapsed / (total || 3600)) * 100));
          return (
            <div className="border-2 border-[#16181D] bg-[#FFF4E0] dark:bg-amber-950/40 p-3 rounded-[4px] shadow-[2px_2px_0_#16181D] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 bg-[#EA8C22]/20 border-2 border-[#16181D] rounded-[4px] text-[#9A4B06] dark:text-amber-400 shrink-0"><Hammer className="h-5 w-5" /></div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display text-sm uppercase text-zinc-100 font-black truncate">{facDef.name}</span>
                      <span className="text-[9px] font-mono text-[#9A4B06] dark:text-amber-300 font-black px-1.5 py-0.5 rounded-[3px] bg-surface border border-[#16181D]">UNDER CONSTRUCTION</span>
                    </div>
                    <div className="text-[10px] text-zinc-300 mt-0.5 flex items-center gap-1.5">
                      <Users className="h-3 w-3 text-gold shrink-0" />
                      <span>Builder: <b>{assignedCrew?.name || "Assigned Operative"}</b></span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono font-bold text-amber-400 flex items-center justify-end gap-1"><Clock className="h-3.5 w-3.5" /><span>{dur(remaining)}</span></div>
                </div>
              </div>
              <div className="w-full bg-[#E8E1CF] dark:bg-zinc-900 border border-[#16181D] h-2 rounded-[3px] overflow-hidden">
                <div className="bg-[#EA8C22] h-full transition-all duration-1000" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] text-zinc-400 font-mono">{remaining > 0 ? "Building" : "Ready"}</span>
                <button
                  type="button"
                  onClick={() => {act("complete_facility_build", { fid: build.fid }, {onResult: () => {toast.success(`${facDef.name} construction completed!`);},});}}
                  className="btn-press flex items-center gap-1 px-3 py-1 bg-[#EA8C22] hover:opacity-90 text-[#16181D] border-2 border-[#16181D] shadow-[2px_2px_0_#16181D] font-black text-[10px] uppercase rounded-[4px]"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Complete Now</span>
                </button>
              </div>
            </div>
          );
        })()
      ) : !facDef ? (
        directBuildOnEmpty ? (
          (() => {
            if (crewPicker && !crewPicker.isUpgrade) {
              return (
                <div className="space-y-2" data-testid={`facility-slot-builder-${slotIdx}`}>
                  <div className="flex items-center justify-between gap-2 rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-900 px-3 py-1.5">
                    <div className="min-w-0">
                      <div className="text-[11px] font-black uppercase text-zinc-100 truncate"> Assign Builder · {MANSION_FACILITIES[crewPicker.fid]?.name || "Facility"} </div>
                      <div className="text-[10px] font-mono text-zinc-400">1h Construction · Pick a free crew member</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCrewPicker(null)}
                      className="btn-press shrink-0 rounded-[4px] border-2 border-[#16181D] bg-surface px-2.5 py-1 text-[10px] font-black uppercase text-zinc-200 hover:border-gold"
                    >
                      ← Back
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-0.5">
                    {(p.crew || []).map((c) => {
                      const isInjured = Boolean(c.injury || (c.injured_until && c.injured_until > now));
                      const isUnavailable = Boolean(c.assign || c.merc || c.status === "kidnapped" || isInjured);
                      const stationStatus = statusOf(c, now, config, p);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          disabled={isUnavailable}
                          onClick={() => {
                            act(
                              "upgrade_facility",
                              { facility_id: crewPicker.fid, crew_id: c.id, slot_idx: crewPicker.slotIdx },
                              {onResult: () => {toast.success(`Assigned ${c.name} to ${MANSION_FACILITIES[crewPicker.fid].name} construction! Takes 1h.`); setCrewPicker(null);},}
                            );
                          }}
                          className={`w-full flex items-center justify-between p-2.5 border-2 rounded-[4px] bg-surface transition-all ${
                            isUnavailable ? "border-[#16181D]/30 opacity-45 cursor-not-allowed" : "border-[#16181D] shadow-[2px_2px_0_#16181D] hover:border-gold"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="h-8 w-8 rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-900 flex items-center justify-center font-display font-black text-xs text-gold">
                              {c.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="text-left">
                              <div className="text-sm font-bold text-zinc-100 flex items-center gap-1.5"><span className="truncate">{c.name}</span><CrewTypeIcon role={c.arch} size="xs" /></div>
                              <div className="text-[10px] text-zinc-400 font-mono">L{c.lvl || 1}</div>
                            </div>
                          </div>
                          {isUnavailable ? (
                            <span className={`text-[10px] font-bold font-mono ${c.assign && !isInjured && c.status !== "kidnapped" ? "text-amber-400" : "text-rose-400"}`}>
                              {isInjured ? "Injured" : c.status === "kidnapped" ? "Kidnapped" : c.merc ? "Mercenary" : `Busy (${stationStatus.label})`}
                            </span>
                          ) : (
                            <span className="text-[10px] text-[#0F6B3D] dark:text-kgreen font-black border-2 border-[#16181D] bg-[#E6F4EC] dark:bg-kgreen/10 px-2 py-0.5 rounded-[4px] uppercase">Assign Builder →</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            }
            const availableCrewCount = (p.crew || []).filter((c) => !c.assign && !c.merc && c.status !== "kidnapped" && !c.injury && !(c.injured_until && c.injured_until > now)).length;
            return (
              <div className="space-y-2.5" data-testid={`facility-slot-direct-picker-${slotIdx}`}>
                <div className="flex items-center justify-between gap-2 rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-900 px-3 py-1.5 text-[11px] font-mono shadow-[2px_2px_0_#16181D]">
                  <span className="font-bold text-zinc-300">Clean: <b className="text-[#0F6B3D] dark:text-emerald-400">{cedi(p.clean)}</b></span>
                  <span className="font-bold text-zinc-300">
                    Free Crew: <b className={availableCrewCount > 0 ? "text-[#0F6B3D] dark:text-emerald-400" : "text-[#B91C1C] dark:text-rose-400"}>{availableCrewCount}</b>
                  </span>
                </div>
                <div className="space-y-2">
                  {Object.entries(MANSION_FACILITIES).map(([fid, fac]) => {
                    const buildCost = facilityUpgradeCost(fid, 0, p).clean;
                    const canAfford = big(p.clean) >= big(buildCost);
                    const alreadyInstalled = installedFacilities.some((f) => f.facilityId === fid) || (facilities[fid] || 0) > 0;
                    const alreadyBuilding = activeBuilds.some((b) => b.fid === fid);
                    const blocked = alreadyInstalled || alreadyBuilding;
                    return (
                      <button
                        key={fid}
                        type="button"
                        disabled={blocked}
                        onClick={() => {
                          if (blocked) return;
                          if (!canAfford) {toast.error(`Need GH₵${buildCost.toLocaleString()} Clean Cash to purchase this facility.`); return;}
                          if (availableCrewCount < 1) {toast.error("You need at least 1 free crew member to assign to the construction site!"); return;}
                          setCrewPicker({ fid, slotIdx, isUpgrade: false });
                        }}
                        className={`btn-press w-full flex items-center justify-between gap-2.5 p-3 border-2 rounded-[4px] bg-surface text-left transition-colors ${
                          blocked ? "border-[#16181D]/40 opacity-55 cursor-not-allowed" : "border-[#16181D] shadow-[2px_2px_0_#16181D] hover:border-[#EA8C22]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-display font-black text-sm uppercase text-zinc-100 flex items-center gap-1.5 flex-wrap">
                            <Building className="h-4 w-4 shrink-0 text-[#9A4B06] dark:text-gold" />
                            <span className="truncate">{fac.name}</span>
                            {alreadyInstalled && <span className="text-[9px] font-mono text-[#0F6B3D] dark:text-teal-300 px-1.5 py-0.2 rounded-[3px] bg-[#E6F4EC] dark:bg-teal-950/60 border border-[#16181D]">BUILT</span>}
                            {alreadyBuilding && <span className="text-[9px] font-mono text-[#9A4B06] dark:text-amber-300 px-1.5 py-0.2 rounded-[3px] bg-[#FFF4E0] dark:bg-amber-950/60 border border-[#16181D]">BUILDING</span>}
                          </div>
                          {fac.perks?.[0] && (<div className="text-[10.5px] font-medium text-zinc-300 mt-0.5 truncate">{fac.perks[0]}</div>)}
                          <div className="text-[10px] font-mono font-bold text-[#9A4B06] dark:text-amber-300 mt-0.5">1h Build · 1 Crew</div>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`inline-block rounded-[3px] border border-[#16181D] px-2 py-1 text-[10px] font-mono font-black ${
                              blocked
                                ? "bg-[#E8E1CF] dark:bg-zinc-900 text-zinc-400"
                                : canAfford ? "bg-[#E6F4EC] dark:bg-emerald-950/60 text-[#0F6B3D] dark:text-emerald-300" : "bg-[#FDECEA] dark:bg-rose-950/60 text-[#B91C1C] dark:text-rose-300"
                            }`}
                          >
                            {alreadyInstalled ? "Installed" : alreadyBuilding ? "In Progress" : `${cedi(buildCost)} Clean`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()
        ) : (
          <div className="flex items-center justify-between gap-2 p-3 rounded-[4px] border-2 border-dashed border-[#16181D]/45 dark:border-zinc-700 bg-[#F4EFE1] dark:bg-surface/30">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-[4px] border-2 border-[#16181D] bg-surface flex items-center justify-center text-zinc-400 shrink-0"><Building className="h-4 w-4" /></div>
              <div className="min-w-0">
                <div className="text-xs font-black uppercase text-zinc-200 tracking-tight font-display"> Facility Slot {slotIdx + 1} · Empty </div>
                <div className="text-[10px] text-zinc-400">Build a compound facility and assign crew here.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              data-testid={`facility-slot-build-btn-${slotIdx}`}
              className="btn-press shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-[#EA8C22] text-[#16181D] border-2 border-[#16181D] shadow-[2px_2px_0_#16181D] text-[10px] font-black uppercase rounded-[4px]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Build Facility</span>
            </button>
          </div>
        )
      ) : (
        (() => {
          const isMaxed = curLvl >= facDef.max;
          const cost = isMaxed ? 0 : facilityUpgradeCost(installed.facilityId, curLvl, p).clean;
          const facCond = facilityCond(p, installed.facilityId);
          const facCondState = conditionTier(facCond);
          const stationedIds = p.facility_assign?.[installed.facilityId] || [];
          const maxStationSlots = curLvl >= 2 ? 2 : 1;
          return (
            <div className="border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-ink p-3 rounded-[4px] shadow-[2px_2px_0_#16181D] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display text-sm uppercase text-zinc-100 font-black min-w-0">
                  <Building className="h-4 w-4 text-gold shrink-0" />
                  <span className="truncate">{facDef.name}</span>
                  <span className="text-[9px] font-mono text-[#9A4B06] dark:text-gold px-1.5 rounded-[3px] bg-surface border border-[#16181D] shrink-0">LV{curLvl}/{facDef.max}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isMaxed}
                    onClick={() => setCrewPicker({ fid: installed.facilityId, slotIdx, isUpgrade: true })}
                    className={`btn-press px-2.5 py-1 font-black text-[10px] uppercase rounded-[4px] border-2 border-[#16181D] shadow-[2px_2px_0_#16181D] ${
                      isMaxed ? "bg-surface text-zinc-400 cursor-not-allowed" : "comic-dark bg-[#147A46] text-[#FFFDF8] hover:opacity-90"
                    }`}
                  >
                    {isMaxed ? "Maxed" : `Upgrade (${cedi(cost)})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = installedFacilities.filter((f) => f.slotIdx !== slotIdx);
                      act("update_installed_facilities", { facilities: updated });
                      toast.info(`Demolished ${facDef.name}`);
                    }}
                    className="btn-press p-1.5 text-blood hover:bg-blood/15 rounded-[4px] border-2 border-[#16181D] bg-surface"
                    title="Demolish facility"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-[10px] text-[#9A4B06] dark:text-gold font-mono font-bold bg-surface p-1.5 rounded-[4px] border border-[#16181D]"> {facDef.perks?.[0] || "Syndicate operational synergy active"} </div>
              <ConditionStrip
                kind="facility"
                id={installed.facilityId}
                cond={facCond}
                state={facCondState}
                managed={stationedIds.length > 0}
                rateText={
                  stationedIds.length > 0
                    ? `Repairing (${stationedIds.length}/${maxStationSlots})`
                    : "Needs Crew"
                }
              />
              <div className="flex items-center gap-1.5 pt-0.5">
                {Array.from({ length: maxStationSlots }).map((_, sIdx) => {
                  const cid = stationedIds[sIdx];
                  const crewMember = cid ? (p.crew || []).find((c) => c.id === cid) : null;
                  const isSynergy = crewMember ? facilityArchMatch(facDef, crewMember.arch) : false;
                  return (
                    <button
                      key={sIdx}
                      type="button"
                      onClick={() => setStationPicker({ fid: installed.facilityId, facDef, slotIdx: sIdx })}
                      className={`flex-1 h-8 rounded-[4px] border-2 flex items-center justify-center gap-1 px-2 text-[10px] font-black uppercase transition-all ${
                        crewMember
                          ? "border-[#16181D] bg-[#FFF4E0] dark:bg-gold/15 text-[#9A4B06] dark:text-gold shadow-[1px_1px_0_#16181D]"
                          : "border-dashed border-[#16181D]/45 dark:border-zinc-700 bg-surface text-zinc-400 hover:border-gold hover:text-gold"
                      }`}
                    >
                      <Users className="h-3 w-3 shrink-0" />
                      {crewMember ? (<span className="truncate"> {crewMember.name.split(" ")[0]} {isSynergy ? " ★" : ""} </span>) : (<span>Assign Crew</span>)}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()
      )}
      {pickerOpen && (() => {
        const availableCrewCount = (p.crew || []).filter((c) => !c.assign && !c.merc && c.status !== "kidnapped" && !c.injury && !(c.injured_until && c.injured_until > now)).length;
        return (
          <BottomSheet title={`Select Facility for Slot ${slotIdx + 1}`} onClose={() => setPickerOpen(false)}>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-900 px-3 py-1.5 text-[11px] font-mono shadow-[2px_2px_0_#16181D]">
                <span className="font-bold text-zinc-300">Clean: <b className="text-[#0F6B3D] dark:text-emerald-400">{cedi(p.clean)}</b></span>
                <span className="font-bold text-zinc-300"> Free Crew: <b className={availableCrewCount > 0 ? "text-[#0F6B3D] dark:text-emerald-400" : "text-[#B91C1C] dark:text-rose-400"}>{availableCrewCount}</b> </span>
              </div>
              {Object.entries(MANSION_FACILITIES).map(([fid, fac]) => {
                const buildCost = facilityUpgradeCost(fid, 0, p).clean;
                const canAfford = big(p.clean) >= big(buildCost);
                const alreadyInstalled = installedFacilities.some((f) => f.facilityId === fid) || (facilities[fid] || 0) > 0;
                const alreadyBuilding = activeBuilds.some((b) => b.fid === fid);
                const blocked = alreadyInstalled || alreadyBuilding;
                return (
                  <button
                    key={fid}
                    type="button"
                    disabled={blocked}
                    onClick={() => {
                      if (blocked) return;
                      if (!canAfford) {toast.error(`Need GH₵${buildCost.toLocaleString()} Clean Cash to purchase this facility.`); return;}
                      if (availableCrewCount < 1) {toast.error("You need at least 1 free crew member to assign to the construction site!"); return;}
                      setPickerOpen(false);
                      setCrewPicker({ fid, slotIdx, isUpgrade: false });
                    }}
                    className={`btn-press w-full flex items-center justify-between gap-2.5 p-3 border-2 rounded-[4px] bg-surface text-left transition-colors ${
                      blocked ? "border-[#16181D]/40 opacity-55 cursor-not-allowed" : "border-[#16181D] shadow-[2px_2px_0_#16181D] hover:border-[#EA8C22]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-black text-sm uppercase text-zinc-100 flex items-center gap-1.5 flex-wrap">
                        <Building className="h-4 w-4 shrink-0 text-[#9A4B06] dark:text-gold" />
                        <span className="truncate">{fac.name}</span>
                        {alreadyInstalled && <span className="text-[9px] font-mono text-[#0F6B3D] dark:text-teal-300 px-1.5 py-0.2 rounded-[3px] bg-[#E6F4EC] dark:bg-teal-950/60 border border-[#16181D]">BUILT</span>}
                        {alreadyBuilding && <span className="text-[9px] font-mono text-[#9A4B06] dark:text-amber-300 px-1.5 py-0.2 rounded-[3px] bg-[#FFF4E0] dark:bg-amber-950/60 border border-[#16181D]">BUILDING</span>}
                      </div>
                      {fac.perks?.[0] && (<div className="text-[10.5px] font-medium text-zinc-300 mt-0.5 truncate">{fac.perks[0]}</div>)}
                      <div className="text-[10px] font-mono font-bold text-[#9A4B06] dark:text-amber-300 mt-0.5">1h Build · 1 Crew</div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block rounded-[3px] border border-[#16181D] px-2 py-1 text-[10px] font-mono font-black ${
                          blocked
                            ? "bg-[#E8E1CF] dark:bg-zinc-900 text-zinc-400"
                            : canAfford ? "bg-[#E6F4EC] dark:bg-emerald-950/60 text-[#0F6B3D] dark:text-emerald-300" : "bg-[#FDECEA] dark:bg-rose-950/60 text-[#B91C1C] dark:text-rose-300"
                        }`}
                      >
                        {alreadyInstalled ? "Installed" : alreadyBuilding ? "In Progress" : `${cedi(buildCost)} Clean`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </BottomSheet>
        );
      })()}
      {crewPicker && (!directBuildOnEmpty || crewPicker.isUpgrade || facDef) && (
        <BottomSheet title={`Assign Crew Builder: ${MANSION_FACILITIES[crewPicker.fid]?.name || "Facility"}`} kicker="Construction Site Assignment (1 Hour)" onClose={() => setCrewPicker(null)} >
          <div className="p-1 space-y-1.5 max-h-[360px] overflow-y-auto">
            {(p.crew || []).map((c) => {
              const isInjured = Boolean(c.injury || (c.injured_until && c.injured_until > now));
              const isUnavailable = Boolean(c.assign || c.merc || c.status === "kidnapped" || isInjured);
              const stationStatus = statusOf(c, now, config, p);
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={isUnavailable}
                  onClick={() => {
                    act(
                      "upgrade_facility",
                      { facility_id: crewPicker.fid, crew_id: c.id, slot_idx: crewPicker.slotIdx },
                      {onResult: () => {toast.success(`Assigned ${c.name} to ${MANSION_FACILITIES[crewPicker.fid].name} construction! Takes 1h.`); setCrewPicker(null);},}
                    );
                  }}
                  className={`w-full flex items-center justify-between p-2.5 border-2 rounded-[4px] bg-surface transition-all ${
                    isUnavailable ? "border-[#16181D]/30 opacity-45 cursor-not-allowed" : "border-[#16181D] shadow-[2px_2px_0_#16181D] hover:border-gold"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-900 flex items-center justify-center font-display font-black text-xs text-gold">
                      {c.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-bold text-zinc-100 flex items-center gap-1.5"><span className="truncate">{c.name}</span><CrewTypeIcon role={c.arch} size="xs" /></div>
                      <div className="text-[10px] text-zinc-400 font-mono">L{c.lvl || 1}</div>
                    </div>
                  </div>
                  {isUnavailable ? (
                    <span className={`text-[10px] font-bold font-mono ${c.assign && !isInjured && c.status !== "kidnapped" ? "text-amber-400" : "text-rose-400"}`}>
                      {isInjured ? "Injured" : c.status === "kidnapped" ? "Kidnapped" : c.merc ? "Mercenary" : `Busy (${stationStatus.label})`}
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#0F6B3D] dark:text-kgreen font-black border-2 border-[#16181D] bg-[#E6F4EC] dark:bg-kgreen/10 px-2 py-0.5 rounded-[4px] uppercase">Assign Builder →</span>
                  )}
                </button>
              );
            })}
          </div>
        </BottomSheet>
      )}
      {stationPicker && (
        <BottomSheet title={`Station Crew: ${stationPicker.facDef?.name || "Facility"}`} kicker="Auto-Repair" onClose={() => setStationPicker(null)} >
          <div className="p-1 space-y-2">
            {(p.facility_assign?.[stationPicker.fid] || [])[stationPicker.slotIdx] && (
              <button
                type="button"
                onClick={() => {
                  act("assign_facility_crew", {facility_id: stationPicker.fid, cid: null, slot: stationPicker.slotIdx,});
                  setStationPicker(null);
                  toast.info(`Unassigned crew from ${stationPicker.facDef?.name || "facility"}.`);
                }}
                className="w-full text-center py-2 text-xs font-black text-[#B91C1C] dark:text-rose-300 border-2 border-[#16181D] bg-[#FDECEA] dark:bg-rose-950/20 hover:opacity-90 rounded-[4px]"
              >
                Unassign Slot {stationPicker.slotIdx + 1} Crew
              </button>
            )}
            <div className="space-y-1.5 max-h-[360px] overflow-y-auto">
              {(p.crew || []).map((c) => {
                const assignedHere = (p.facility_assign?.[stationPicker.fid] || []).includes(c.id);
                const otherAssign = Boolean(c.assign && !c.assign.startsWith(`facility:${stationPicker.fid}`));
                const isInjured = Boolean(c.injury || (c.injured_until && c.injured_until > now));
                const isUnavailable = Boolean(assignedHere || otherAssign || c.merc || c.status === "kidnapped" || isInjured);
                const stationStatus = statusOf(c, now, config, p);
                const isSynergy = facilityArchMatch(stationPicker.facDef, c.arch);
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={isUnavailable}
                    onClick={() => {
                      act(
                        "assign_facility_crew",
                        { facility_id: stationPicker.fid, crew_id: c.id, slot: stationPicker.slotIdx },
                        {onResult: () => {toast.success(`Stationed ${c.name} at ${stationPicker.facDef?.name || "facility"}! Gradual repair active.`); setStationPicker(null);},}
                      );
                    }}
                    className={`w-full flex items-center justify-between p-2.5 border-2 rounded-[4px] bg-surface transition-all ${
                      isUnavailable ? "border-[#16181D]/30 opacity-45 cursor-not-allowed" : "border-[#16181D] shadow-[2px_2px_0_#16181D] hover:border-gold"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-[4px] border-2 border-[#16181D] bg-[#F4EFE1] dark:bg-zinc-900 flex items-center justify-center font-display font-black text-xs text-gold">
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="text-left">
                        <div className="text-sm font-bold text-zinc-100 flex items-center gap-1.5">
                          <span className="truncate">{c.name}</span>
                          <CrewTypeIcon role={c.arch} size="xs" />
                          {isSynergy && (<span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold text-emerald-300 border border-emerald-500/40 bg-emerald-950/40 px-1 rounded"><Sparkles className="h-2.5 w-2.5" />Synergy</span>)}
                        </div>
                        <div className="text-[10px] text-zinc-400 font-mono"> L{c.lvl || 1} · {isSynergy ? "Fast Repair" : "Repair"} </div>
                      </div>
                    </div>
                    {isUnavailable ? (
                      <span className={`text-[10px] font-bold font-mono ${c.assign && !isInjured && c.status !== "kidnapped" ? "text-amber-400" : "text-rose-400"}`}>
                        {assignedHere ? "Stationed Here" : isInjured ? "Injured" : c.status === "kidnapped" ? "Kidnapped" : c.merc ? "Mercenary" : `Busy (${stationStatus.label})`}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#0F6B3D] dark:text-kgreen font-black border-2 border-[#16181D] bg-[#E6F4EC] dark:bg-kgreen/10 px-2 py-0.5 rounded-[4px] uppercase">Station →</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
