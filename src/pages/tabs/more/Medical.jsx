import { useEffect, useState } from "react";
import { toast } from "../../../lib/toastGate";
import { HeartPulse, Coins, FlaskConical, Syringe, CheckCircle2, Zap, Sprout } from "lucide-react";
import { useGamePick } from "../../../store/game";
import { cedi, big, dur } from "../../../lib/fmt";
import { Btn, Card, Bar } from "../../../components/game/ui";
import { useNow } from "../../../hooks/useNow";
import { calcTonicHealAmount, getRecoveryTonicStatus } from "../../../engine/recoveryTonics";
import { computeNsawamBailCost, getImprisonedCrew } from "../../../engine/hardcoreStakes";
import { useRunStore } from "../../../stores/useRunStore";
function TonicPicker({ tonics, totalStock, target, onApply, onGoJollof }) {
  const curHp = Math.max(0, Math.min(target.maxHp, Math.round(target.hp)));
  const maxHp = Math.max(330, Math.round(target.maxHp));
  return (
    <div data-testid={`clinic-tonic-picker-${target.id}`} className="mt-2.5 rounded-[5px] border border-emerald-500/35 bg-[#0D131D] p-2.5 space-y-2" >
      <div className="flex items-center justify-between gap-2">
        <div className="font-mono text-[10px] font-black uppercase tracking-wider text-emerald-300">Select Tonic · Stock {totalStock}</div>
        <button
          type="button"
          onClick={onGoJollof}
          className="inline-flex items-center gap-1 rounded-[3px] border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-emerald-300 hover:bg-emerald-500/20"
        >
          <Sprout className="h-3 w-3 shrink-0" />
          <span>Brew in Jollof</span>
        </button>
      </div>
      <div className="grid grid-cols-1 gap-1.5">
        {tonics.map((t) => {
          const healAmt = calcTonicHealAmount(t.id, curHp, maxHp);
          const afterHp = Math.min(maxHp, curHp + healAmt);
          const isTier3 = t.tier === 3;
          const isTier2 = t.tier === 2;
          const canApply = t.stock > 0;
          return (
            <div
              key={t.id}
              data-testid={`clinic-tonic-option-${target.id}-${t.id}`}
              className={`flex items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 ${isTier3 ? "border-fuchsia-500/40 bg-fuchsia-950/15" : isTier2 ? "border-amber-500/35 bg-amber-950/15" : "border-emerald-500/30 bg-emerald-950/15"}`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`rounded-[3px] border border-[#16181D] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase ${isTier3 ? "bg-fuchsia-500/20 text-fuchsia-300" : isTier2 ? "bg-amber-500/20 text-amber-300" : "bg-emerald-500/20 text-emerald-300"}`}>
                    T{t.tier}
                  </span>
                  <span className="font-display text-xs font-black uppercase text-zinc-100 truncate">{t.shortName}</span>
                  <span data-testid={`clinic-tonic-stock-${t.id}`} className={`font-mono text-[9.5px] font-bold ${t.stock > 0 ? "text-zinc-200" : "text-zinc-500"}`}>x{t.stock}</span>
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-zinc-400 tabular-nums">
                  {healAmt > 0 ? `+${healAmt} HP (${curHp} → ${afterHp}/${maxHp})` : `${maxHp}/${maxHp} HP`}
                </div>
              </div>
              <Btn
                variant={isTier3 || isTier2 ? "gold" : "green"}
                disabled={!canApply}
                data-testid={`clinic-apply-tonic-${target.id}-${t.id}`}
                onClick={() => onApply(t.id, target.id, target.name)}
                className="px-2.5 py-1.5 text-[10px] font-black uppercase shrink-0"
              >
                {canApply ? "Apply" : "Empty"}
              </Btn>
            </div>
          );
        })}
      </div>
    </div>
  );
}
export default function Medical() {
  const { player: p, derived: d, act, setTab } = useGamePick("player", "derived", "act", "setTab");
  const now = useNow(1000);
  const m = d?.medical || { patients: [] };
  const [subsys, setSubsys] = useState("infirmary");
  const [openTonicFor, setOpenTonicFor] = useState(null);
  const [selectedTonicTarget, setSelectedTonicTarget] = useState("");
  useEffect(() => {if (d?.badges?.medical?.healed) act("medical_seen", {});}, []); // eslint-disable-line
  const woundedReady = Array.isArray(m.wounded_ready) ? m.wounded_ready : [];
  const lockupPatients = m.patients.filter((x) => x.recovery_status === "LOCKUP");
  const clinicPatients = m.patients.filter((x) => x.recovery_status !== "LOCKUP");
  const bailableLockup = lockupPatients.filter((x) => !x.unskippable && Number(x.heal_cost || 0) > 0);
  const allLockupBail = bailableLockup.reduce((a, x) => a + Number(x.heal_cost || 0), 0);
  const tonics = getRecoveryTonicStatus(p);
  const tier1Stock = tonics.filter((t) => t.tier === 1).reduce((s, t) => s + (t.stock || 0), 0);
  const tier2Stock = tonics.filter((t) => t.tier === 2).reduce((s, t) => s + (t.stock || 0), 0);
  const tier3Stock = tonics.filter((t) => t.tier === 3).reduce((s, t) => s + (t.stock || 0), 0);
  const totalTonicStock = tier1Stock + tier2Stock + tier3Stock;
  const tonicTargets = [
    ...clinicPatients.map((x) => ({id: x.id, name: x.name, hp: Math.max(0, Math.round(Number(x.hp ?? x.max_hp ?? 330))), maxHp: Math.max(330, Math.round(Number(x.max_hp || 330))), statusLabel: "Clinic",})),
    ...woundedReady.map((w) => ({id: w.id, name: w.name, hp: Math.max(0, Math.round(Number(w.hp ?? w.max_hp ?? 330))), maxHp: Math.max(330, Math.round(Number(w.max_hp || 330))), statusLabel: "Wounded",})),
  ];
  const activeTarget = tonicTargets.find((t) => t.id === selectedTonicTarget) || tonicTargets[0] || null;
  const hasLegacyBoost = (p.medical_boost_until || 0) > now;
  const goToJollofRoom = () => setTab("mansion", { skipPrompt: true });
  const heal = (payload) => act("heal_crew", payload, {onResult: (r) => toast.success(`Bail posted & released: ${r.healed.length} operative(s) READY for duty (-${cedi(r.cost)} clean)`),});
  const assignToClinic = (cid, name) => act("assign_clinic", { cid }, {onResult: () => toast.success(`${name} assigned to the Clinic — HP will gradually recover to max.`),});
  const dischargeFromClinic = (cid, name) => act("discharge_clinic", { cid }, {onResult: (r) => toast.info(`${name} discharged from Clinic at ${r?.hp ?? 0}/${r?.max_hp ?? 330} HP.`),});
  const applyTonic = (tonicId, cid, name) =>
    act(
      "use_recovery_tonic",
      { tonicId, cid },
      {
        onResult: (r) => {
          if (r?.discharged || (r?.hp >= r?.max_hp && openTonicFor === cid)) {setOpenTonicFor(null);}
          toast.success(
            r.discharged
              ? `${name} ${r.hp ?? r.max_hp}/${r.max_hp ?? 330} HP`
              : r.hpRestored > 0
              ? `${name} +${r.hpRestored} HP`
              : r.remSecAfter > 0 ? `${name} ${dur(r.remSecAfter)}` : `${name} healed`
          );
        },
      }
    );
  const imprisonedCrew = getImprisonedCrew(p);
  return (
    <div data-testid="medical-page" className="space-y-2.5 pb-6">
      {imprisonedCrew.length > 0 && (
        <Card accent="red" className="p-2.5 border-red-600/60 bg-red-950/30 space-y-2" data-testid="nsawam-prison-panel">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-400">
            Nsawam Prison ({imprisonedCrew.length}) · Payroll Paused
          </div>
          <div className="space-y-1.5">
            {imprisonedCrew.map((c) => {
              const bailCost = Math.max(1000, Number(c.bailCostClean || computeNsawamBailCost(c)));
              const leftSec = Math.max(0, Math.ceil(Number(c.prisonReleaseAt || 0) - now));
              return (
                <div key={c.id} className="rounded-[5px] border border-red-900/60 bg-[#120D10] p-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-display text-xs font-bold uppercase text-zinc-100">{c.name} · L{c.lvl || 1}</div>
                    <div className="font-mono text-[10px] text-zinc-400 tabular-nums">{leftSec > 0 ? dur(leftSec) : "Ready"}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <Btn variant="gold" disabled={big(p.clean) < big(bailCost)} className="px-2 py-1 text-[10px] font-bold uppercase min-h-[28px]" data-testid={`nsawam-bail-btn-${c.id}`} onClick={() => act("nsawam_bail", { crewId: c.id }, { onResult: (r) => toast.success(`${r?.crewName || c.name} bailed out of Nsawam Prison!`) })}>Bail {cedi(bailCost)}</Btn>
                    <Btn variant="red" className="px-2 py-1 text-[10px] font-bold uppercase min-h-[28px]" data-testid={`nsawam-breakout-btn-${c.id}`} onClick={() => useRunStore.getState().startPrisonBreakoutRun({ player: p, crewId: c.id, crewName: c.name })}>Breakout</Btn>
                    <Btn variant="ghost" className="px-2 py-1 text-[10px] font-bold uppercase border-zinc-700 min-h-[28px]" data-testid={`nsawam-abandon-btn-${c.id}`} onClick={() => act("nsawam_abandon", { crewId: c.id }, { onResult: (r) => r?.snitched ? toast.error(`${c.name} snitched to CID! Permanent Heat Floor raised to ${r.newHeatFloor}.`) : toast.info(`${c.name} served sentence and kept silent.`) })}>Abandon</Btn>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
      <div className="grid grid-cols-2 gap-0.5 rounded-[7px] border border-zinc-800 bg-zinc-950/80 p-0.5">
        {[["infirmary", "Clinic", (m.patients?.length || 0) + woundedReady.length, HeartPulse], ["bloodbank", "Tonics", totalTonicStock, FlaskConical]].map(([id, label, count, Icon]) => (
          <button
            key={id}
            type="button"
            data-testid={`medical-tab-${id}`}
            onClick={() => setSubsys(id)}
            className={`btn-press flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 text-[10.5px] font-bold uppercase tracking-wider transition-colors tabular-nums ${
              subsys === id ? "bg-blood text-white" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{label}</span>
            <span className={`font-mono text-[9.5px] ${subsys === id ? "text-white/80" : "text-zinc-500"}`}>{count}</span>
          </button>
        ))}
      </div>
      {subsys === "infirmary" ? (
        <>
          <Card accent="red" className="p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-8 w-8 rounded-[6px] border border-blood/40 bg-blood/15 flex items-center justify-center shrink-0"><HeartPulse className="h-4 w-4 text-blood" /></div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-xs text-zinc-100 uppercase truncate">{m.level ? `Infirmary L${m.level} · ${m.capacity} Beds` : "Base Ward"}</div>
                  <div className="text-[10px] font-mono text-zinc-400 tabular-nums" data-testid="medical-counts">
                    {m.injured || 0} in ({m.lockup_count || 0} cell · {m.clinic_count || 0} bed){woundedReady.length ? ` · ${woundedReady.length} wounded` : ""}
                  </div>
                </div>
              </div>
              {hasLegacyBoost && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-kgreen font-bold shrink-0"><Zap className="h-3 w-3" />{dur((p.medical_boost_until || 0) - now)}</span>
              )}
            </div>
            <div data-testid="clinic-tonic-stock-bar" className="pt-1.5 border-t border-zinc-800/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums">
                <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-emerald-300 font-bold"><FlaskConical className="h-2.5 w-2.5" />T1:{tier1Stock}</span>
                <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-amber-300 font-bold"><FlaskConical className="h-2.5 w-2.5" />T2:{tier2Stock}</span>
                {tier3Stock > 0 && <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-fuchsia-500/30 bg-fuchsia-500/10 px-1.5 py-0.5 text-fuchsia-300 font-bold"><FlaskConical className="h-2.5 w-2.5" />T3:{tier3Stock}</span>}
              </div>
              <button
                type="button"
                onClick={goToJollofRoom}
                className="btn-press inline-flex items-center gap-1 rounded-[5px] border border-zinc-800 bg-zinc-950/70 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <Sprout className="h-3 w-3 shrink-0" />
                <span>Brew</span>
              </button>
            </div>
          </Card>
          {woundedReady.length > 0 && (
            <Card accent="gold" data-testid="medical-wounded-section">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="font-display text-xs font-black uppercase tracking-wider text-gold">Wounded Crew Awaiting Clinic ({woundedReady.length})</div>
                <span className="font-mono text-[10px] text-zinc-400">HP does not regen outside Clinic</span>
              </div>
              <div className="space-y-2">
                {woundedReady.map((w) => {
                  const maxHp = Math.max(330, Math.round(Number(w.max_hp || 330)));
                  const curHp = Math.max(0, Math.min(maxHp, Math.round(Number(w.hp ?? maxHp))));
                  const hpPct = Math.min(100, Math.max(0, Math.round((curHp / maxHp) * 100)));
                  const pickerOpen = openTonicFor === w.id;
                  return (
                    <div key={w.id} data-testid={`medical-wounded-${w.id}`} className="rounded-[5px] border border-zinc-800 bg-[#121620] p-2.5 space-y-1.5" >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-display text-xs font-black uppercase text-zinc-100 truncate">{w.name}</div>
                          <div className="font-mono text-[10px] text-amber-300 tabular-nums">{curHp}/{maxHp} HP</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            data-testid={`wounded-tonic-toggle-${w.id}`}
                            onClick={() => setOpenTonicFor(pickerOpen ? null : w.id)}
                            className={`rounded-[3px] border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase ${
                              pickerOpen ? "border-emerald-400 bg-emerald-500/25 text-emerald-200" : "border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                            }`}
                          >
                            Tonic ({totalTonicStock})
                          </button>
                          <Btn variant="red" className="px-3 py-1.5 text-[10.5px] font-black uppercase shrink-0" data-testid={`assign-clinic-${w.id}`} onClick={() => assignToClinic(w.id, w.name)} >
                            Assign to Clinic
                          </Btn>
                        </div>
                      </div>
                      <Bar pct={hpPct} color={hpPct <= 25 ? "red" : "gold"} />
                      {pickerOpen && (<TonicPicker tonics={tonics} totalStock={totalTonicStock} target={{ id: w.id, name: w.name, hp: curHp, maxHp }} onApply={applyTonic} onGoJollof={goToJollofRoom} />)}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
          {!m.patients.length && woundedReady.length === 0 && (
            <div
              className="rounded-[6px] border border-dashed border-zinc-800 bg-surface p-4 text-center text-xs text-zinc-400 space-y-2.5"
              data-testid="medical-empty"
            >
              <div className="font-display text-xs uppercase font-bold text-zinc-200">All crew at full HP</div>
              <Btn variant="green" onClick={() => act("heal_crew", { checkup: true })} className="text-[11px] font-bold uppercase px-3 py-1.5 min-h-[30px]" data-testid="medical-checkup-btn">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Checkup</span>
              </Btn>
            </div>
          )}
          <div className="grid grid-cols-1 gap-2.5">
            {m.patients.map((x) => {
              const isLockup = x.recovery_status === "LOCKUP";
              const isUnskippable = Boolean(x.unskippable);
              const liveLeft = x.release_at ? Math.max(0, Math.ceil(x.release_at - now)) : Math.max(0, Number(x.left || 0));
              const totalSec = Math.max(1, Number(x.total_sec || liveLeft || 1));
              const maxHp = Math.max(330, Number(x.max_hp || 330));
              const curHp = Math.max(0, Math.min(maxHp, Math.round(Number(x.hp ?? maxHp))));
              const hpPct = Math.min(100, Math.max(0, Math.round((curHp / maxHp) * 100)));
              const livePct = isLockup
                ? Math.min(100, Math.max(0, Math.round(((totalSec - liveLeft) / totalSec) * 100)))
                : x.hp_recovery ? hpPct : Math.min(100, Math.max(0, Math.round(((totalSec - liveLeft) / totalSec) * 100)));
              const pickerOpen = openTonicFor === x.id;
              return (
                <Card key={x.id} accent={isLockup ? "gold" : "red"} data-testid={`medical-patient-${x.id}`} className="p-3" >
                  <div className="flex justify-between items-center text-xs gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <b className="text-zinc-100 font-display uppercase text-sm font-black">{x.name}</b>
                      <span
                        className={`rounded-[4px] border-2 border-[#16181D] px-1.5 py-0.5 font-mono text-[9.5px] font-black uppercase ${
                          isLockup ? "bg-[#FFF4E0] text-[#9A4B06] dark:bg-amber-950/60 dark:text-amber-300" : "bg-[#FDECEA] text-[#B91C1C] dark:bg-rose-950/60 dark:text-rose-300"
                        }`}
                      >
                        {isLockup ? x.cell_number ? `Police Cell #${x.cell_number}` : "Police Lockup" : "Clinic Recovery"}
                      </span>
                    </div>
                    <span className="text-blood font-black text-[10px] uppercase border-2 border-[#16181D] px-1.5 py-0.5 bg-blood/10 rounded-[4px] tabular-nums">HP {curHp}/{maxHp}</span>
                  </div>
                  {x.src && (<div className="mt-1 text-[10.5px] text-zinc-400 truncate"> {isLockup ? "Charge: " : "Cause: "} <span className="text-zinc-300">{x.src}</span> </div>)}
                  <div className="mt-2"><Bar pct={livePct} color={isLockup ? "gold" : "green"} /></div>
                  <div className="mt-1.5 flex justify-between text-[11px] text-zinc-400">
                    <span>
                      {isLockup ? (isUnskippable ? "Locked" : "Cell") : x.in_clinic ? "Bed" : "Waiting"}
                    </span>
                    <span className="font-mono font-bold text-gold tabular-nums" data-testid="medical-left">{dur(liveLeft)}</span>
                  </div>
                  {isLockup ? (
                    isUnskippable ? (
                      <div data-testid={`medical-unskippable-${x.id}`} className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-amber-500/45 bg-amber-950/30 px-3 py-2 text-[11px]" >
                        <span className="font-semibold text-amber-200"> Locked in Police Cell #{x.cell_number || 1} — cannot be sped up or bailed out ({dur(liveLeft)} left). </span>
                        <span className="font-mono text-[10px] font-bold text-zinc-300">Auto-releases at 0s</span>
                      </div>
                    ) : (
                      <Btn variant="green" className="mt-3 w-full py-2.5 text-xs font-black uppercase" disabled={big(p.clean) < big(x.heal_cost)} data-testid={`medical-heal-${x.id}`} onClick={() => heal({ cid: x.id })} >
                        <div className="flex items-center justify-center gap-1.5"><Coins className="h-4 w-4" /><span>Post Precinct Bail Now · {cedi(x.heal_cost)} clean</span></div>
                      </Btn>
                    )
                  ) : (
                    <>
                      <div data-testid={`medical-serving-${x.id}`} className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-blood/40 bg-blood/10 px-3 py-2 text-[11px]" >
                        <span className="font-semibold text-zinc-200">Recovering HP ({curHp}/{maxHp} · {dur(liveLeft)} remaining)</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            data-testid={`clinic-tonic-toggle-${x.id}`}
                            onClick={() => setOpenTonicFor(pickerOpen ? null : x.id)}
                            className={`shrink-0 rounded-[3px] border px-2 py-1 font-mono text-[10px] font-bold uppercase ${
                              pickerOpen ? "border-emerald-400 bg-emerald-500/25 text-emerald-200" : "border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                            }`}
                          >
                            Tonic ({totalTonicStock})
                          </button>
                          <button
                            type="button"
                            onClick={() => dischargeFromClinic(x.id, x.name)}
                            className="shrink-0 rounded-[3px] border border-zinc-600 bg-zinc-800 px-2 py-1 font-mono text-[10px] font-bold uppercase text-zinc-200 hover:bg-zinc-700"
                          >
                            Discharge
                          </button>
                        </div>
                      </div>
                      {pickerOpen && (<TonicPicker tonics={tonics} totalStock={totalTonicStock} target={{ id: x.id, name: x.name, hp: curHp, maxHp }} onApply={applyTonic} onGoJollof={goToJollofRoom} />)}
                    </>
                  )}
                </Card>
              );
            })}
          </div>
          {bailableLockup.length > 1 && (
            <Btn variant="green" className="w-full py-3 text-xs font-black uppercase" disabled={big(p.clean) < big(allLockupBail)} data-testid="medical-heal-all" onClick={() => heal({ all: true })} >
              <div className="flex items-center justify-center gap-1.5"><Coins className="h-4 w-4" /><span>Post Bail for Bailable Crew ({bailableLockup.length}) · {cedi(allLockupBail)} clean</span></div>
            </Btn>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <Card accent="green" data-testid="medical-tonics-panel">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-emerald-500/15 border-2 border-[#16181D] rounded-[4px] text-emerald-400"><FlaskConical className="h-6 w-6" /></div>
                <div>
                  <h4 className="font-display uppercase text-sm text-zinc-100 font-black">Jollof Recovery Tonics</h4>
                  <div className="text-[10.5px] font-mono text-zinc-400">Total in stock: <b className="text-emerald-300">{totalTonicStock}</b></div>
                </div>
              </div>
              <button
                type="button"
                onClick={goToJollofRoom}
                className="inline-flex items-center gap-1 rounded-[4px] border border-emerald-500/45 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-emerald-300 hover:bg-emerald-500/20 shrink-0"
              >
                <Sprout className="h-3.5 w-3.5 shrink-0" />
                <span>Brew More</span>
              </button>
            </div>
            {tonicTargets.length > 0 ? (
              <div className="mt-3 pt-3 border-t border-zinc-800/40 space-y-1.5">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">Select Crew to Heal</div>
                <div className="grid grid-cols-1 gap-1.5">
                  {tonicTargets.map((t) => {
                    const selected = activeTarget?.id === t.id;
                    const hpPct = Math.min(100, Math.max(0, Math.round((t.hp / Math.max(1, t.maxHp)) * 100)));
                    return (
                      <button
                        key={t.id}
                        type="button"
                        data-testid={`tonic-target-${t.id}`}
                        onClick={() => setSelectedTonicTarget(t.id)}
                        className={`w-full rounded-[4px] border p-2 text-left transition-colors ${selected ? "border-emerald-400 bg-emerald-500/10" : "border-zinc-800 bg-[#121620] hover:border-zinc-600"}`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-display font-black uppercase text-zinc-100 truncate">{t.name}</span>
                          <span className="font-mono text-[10px] text-zinc-300 shrink-0 tabular-nums">{t.statusLabel} · HP {t.hp}/{t.maxHp}</span>
                        </div>
                        <div className="mt-1"> <Bar pct={hpPct} color={hpPct <= 35 ? "red" : "green"} /> </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-3 pt-3 border-t border-zinc-800/40 text-xs text-zinc-400 font-mono">No wounded or Clinic-admitted crew right now.</div>
            )}
            <div className="mt-3 pt-3 border-t border-zinc-800/40 space-y-2">
              {tonics.map((t) => {
                const isTier3 = t.tier === 3;
                const isTier2 = t.tier === 2;
                const healAmt = activeTarget ? calcTonicHealAmount(t.id, activeTarget.hp, activeTarget.maxHp) : 0;
                const afterHp = activeTarget ? Math.min(activeTarget.maxHp, activeTarget.hp + healAmt) : 0;
                const canApply = t.stock > 0 && Boolean(activeTarget);
                return (
                  <div
                    key={t.id}
                    data-testid={`tonic-tier-card-${t.id}`}
                    className={`rounded-[5px] border p-2.5 flex items-center justify-between gap-2 ${isTier3 ? "border-fuchsia-500/45 bg-fuchsia-950/15" : isTier2 ? "border-amber-500/40 bg-amber-950/15" : "border-emerald-500/35 bg-emerald-950/15"}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`rounded-[3px] border border-[#16181D] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase ${isTier3 ? "bg-fuchsia-500/20 text-fuchsia-300" : isTier2 ? "bg-amber-500/20 text-amber-300" : "bg-emerald-500/20 text-emerald-300"}`}
                        >
                          T{t.tier}
                        </span>
                        <span className="font-display text-xs font-black uppercase text-zinc-100">{t.name}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-zinc-400">{t.effectLabel}</div>
                      <div className="mt-1 font-mono text-[10.5px] font-bold">
                        <span className={t.stock > 0 ? "text-emerald-300" : "text-zinc-500"}> Stock: {t.stock} </span>
                        {activeTarget && (<span className="text-zinc-300 tabular-nums"> {" "} · Heals {activeTarget.name}: +{healAmt} HP ({activeTarget.hp} -&gt; {afterHp}/{activeTarget.maxHp}) </span>)}
                      </div>
                    </div>
                    <Btn
                      variant={isTier3 || isTier2 ? "gold" : "green"}
                      disabled={!canApply}
                      data-testid={`tonic-tab-apply-${t.id}`}
                      onClick={() => activeTarget && applyTonic(t.id, activeTarget.id, activeTarget.name)}
                      className="px-3.5 py-2 text-[10.5px] font-black uppercase shrink-0"
                    >
                      {t.stock < 1 ? "Out of Stock" : !activeTarget ? "No Target" : "Apply"}
                    </Btn>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card accent="gold">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-[#FFF4E0] dark:bg-gold/20 border-2 border-[#16181D] rounded-[4px] text-[#9A4B06] dark:text-gold"><Syringe className="h-6 w-6" /></div>
              <div><h4 className="font-display uppercase text-sm text-zinc-100 font-black">Trauma Stimulants &amp; Painkillers</h4></div>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-800/40 flex items-center justify-between gap-2">
              <div className="text-xs text-zinc-300"> Stash: <b className="text-gold font-mono">{p.inv?.energy || 0} Stimulant Doses</b> </div>
              <Btn
                variant="gold"
                disabled={!(p.inv?.energy > 0) || m.patients.length === 0}
                className="px-4 py-2 text-xs font-black uppercase shrink-0"
                onClick={() => {act("use_item", { item: "energy" }); toast.success("Stimulant administered! Patient recovery expedited.");}}
              >
                Administer Stimulant
              </Btn>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
