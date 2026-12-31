import { useState, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { toast } from "../../lib/toastGate";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,} from "../../components/ui/dialog";
import { useGame } from "../../store/game";
import { TIER_PALETTE, HUSTLE_MAP, FRONT_MAP, MANSION_FACILITIES } from "../../data/gameData";
import { buildCrewDossier } from "../../lib/crewTraits";
import { useNow } from "../../hooks/useNow";
import { dur, cedi, big } from "../../lib/fmt";
import { Btn, Bar, Sheet } from "../../components/game/ui";
import { holderOf } from "../../lib/gear";
import { Portrait } from "../../components/game/v9";
import { useConfirm } from "../../components/game/ConfirmContext";
import IconInspect from "../../components/game/IconInspect";
import CrewTypeIcon from "../../components/game/CrewTypeIcon";
import Mercs from "./more/Mercs";
import Inventory from "./more/Inventory";
import { publishCrewListing, returnRentedCrewToMarket } from "../../lib/multiplayer";
import { auth } from "../../lib/firebase";
import {calcCrewMaxHp, calcEffectiveDailyRate, crewStat, evaluateCrewSynergies, gearItemDefense, gearItemPower, loadoutDefense, loadoutPower, traitAtkMult, traitDefMult, facilityArchMatch, fastHealCost,} from "../../engine/gameEngine";
import { getCrewPerkTotals, getCrewSkillTree } from "../../engine/crewProgression";
import SquadSynergyBanner from "../../components/game/SquadSynergyBanner";
import { Award, Sword, Crosshair, Target, Shield, ShieldCheck, Shirt, Layers, HardHat, Footprints, Plus, Building2, Flame, Sparkles, X, Check, Brain, Car, Glasses, Swords, Coins, HeartPulse, AlertTriangle, Package, Dumbbell, Lock, ShieldAlert, ShieldOff, Clock, DollarSign, Volume2, Ghost, Eye, Smile, Meh, Frown, SlidersHorizontal, Users, UserPlus, Handshake, Search, ArrowUpDown, CheckCircle2, Briefcase, Store, Hammer, Siren, Zap, BookOpen, PlusCircle, MinusCircle, Droplets, MapPin, Heart, Vault, Stethoscope, Crown, Skull, ChevronDown } from "lucide-react";
const METRIC_ICON_MAP = {
  muscle: Dumbbell,
  wheels: Car,
  brains: Brain,
  stealth: Glasses,
  attack: Swords,
  defense: Shield,
  heat: Flame,
  cash: Coins,
  xp: Sparkles,
  speed: Zap,
  heal: HeartPulse,
  heist: Crosshair,
  wash: Droplets,
  vault: Vault,
  wage: DollarSign,
  risk: AlertTriangle,
  morale: Heart,
};
function MetricToken({ token }) {
  const Icon = METRIC_ICON_MAP[token.icon] || Sparkles;
  const toneCls = token.polarity === "positive" ? "text-[#0F6B3D] dark:text-emerald-300" : token.polarity === "negative" ? "text-[#B91C1C] dark:text-rose-400" : "text-zinc-300";
  return (<span className={`inline-flex items-center gap-1 font-mono text-[10.5px] font-black tabular-nums ${toneCls}`}> <Icon className="h-3 w-3 shrink-0" /> <span>{token.value}</span> </span>);
}
export const TRAIT_ICON_MAP = {
  iron_jaw: ShieldAlert,
  ghost_step: Ghost,
  quick_draw: Zap,
  tactician: Brain,
  heavy_hitter: Flame,
  gold_hound: Coins,
  street_medic: HeartPulse,
  deadeye: Crosshair,
  loose_cannon: AlertTriangle,
  lead_foot_clumsy: Footprints,
  glass_jaw: ShieldOff,
  slow_reloader: Clock,
  greedy_eyes: DollarSign,
  loudmouth: Volume2,
};
const STAT_INFO = {
  muscle: { name: "Muscle", desc: "Melee striking force, damage absorption and compound defense." },
  wheels: { name: "Wheels", desc: "Getaway driving speed, agility, and combat reflex aim." },
  brains: { name: "Brains", desc: "Hacking operations, tech security, and syndicate tactical planning." },
  stealth: { name: "Stealth", desc: "Silent movement in alleys, ambush surprises, and police heat suppression." },
};
export function getCrewTraits(c, config) {
  if (Array.isArray(c?.traits) && c.traits.length >= 3) {return c.traits.slice(0, 3);}
  const poolGood = (config?.crew_traits || []).filter((t) => t.type === "good");
  const poolBad = (config?.crew_traits || []).filter((t) => t.type === "bad");
  const t0 = c?.traits?.[0] || poolGood[0]?.id || "iron_jaw";
  const t1 = c?.traits?.[1] || poolBad[0]?.id || "loudmouth";
  const t2 = c?.traits?.[2] || poolGood[1]?.id || "ghost_step";
  return [t0, t1, t2];
}
const STAT_CONFIG = {
  muscle: { label: "MUS", name: "Muscle", icon: Swords },
  wheels: { label: "WHL", name: "Wheels", icon: Car },
  brains: { label: "BRN", name: "Brains", icon: Brain },
  stealth: { label: "STL", name: "Stealth", icon: Glasses },
};
const STATS = STAT_CONFIG;
const ARCH_META = {
  enforcer: { label: "Enforcer", bg: "bg-blood/10", text: "text-[#F87171]", border: "border-blood/55", icon: Swords },
  driver: { label: "Driver", bg: "bg-[#211C13]", text: "text-gold", border: "border-gold/50", icon: Car },
  hacker: { label: "Hacker", bg: "bg-[#121D28]", text: "text-sky-300", border: "border-sky-500/45", icon: Brain },
  infiltrator: { label: "Infiltrator", bg: "bg-[#13221B]", text: "text-kgreen", border: "border-kgreen/50", icon: Glasses },
};
const RARITY_BORDER = {common: "border border-zinc-700 bg-surface", rare: "border border-sky-500/45 bg-[#131B25]", legendary: "border border-gold/55 bg-[#191815]",};
const CORE_SLOTS = [
  { id: "primary", name: "Primary", icon: Crosshair, label: "Primary Firearm" },
  { id: "secondary", name: "Secondary", icon: Target, label: "Secondary Sidearm" },
  { id: "melee", name: "Melee", icon: Sword, label: "Melee Weapon" },
  { id: "hat", name: "Hat", icon: HardHat, label: "Headwear & Helmet" },
  { id: "top", name: "Top", icon: Shirt, label: "Tactical Vest & Top" },
  { id: "bottom", name: "Bottom", icon: Layers, label: "Pants & Slacks" },
  { id: "shoes", name: "Shoes", icon: Footprints, label: "Footwear & Boots" },
];
export function statusOf(c, now, config = null, p = null) {
  if (c.status === "kia") {return { label: "KIA", icon: Skull, cls: "text-rose-400 font-black border-rose-500/60 bg-rose-950/35", unfit: true };}
  if (c.status === "prison_nsawam") {return { label: "Prison", icon: Lock, cls: "text-amber-300 font-black border-amber-500/60 bg-amber-950/35", unfit: true };}
  if (c.injury || (c.injured_until && c.injured_until > now)) {
    const isLockup = c.combat_recovery?.status === "LOCKUP";
    const isClinic = c.combat_recovery?.status === "CLINIC";
    return isLockup
      ? { label: "Lockup", icon: Lock, cls: "text-amber-300 font-black border-amber-500/60 bg-amber-950/35", unfit: true }
      : { label: isClinic ? "Clinic" : "Injured", icon: HeartPulse, cls: "text-blood font-black border-blood/60 bg-blood/15", unfit: true };
  }
  if ((c.morale ?? 85) < 30) {return { label: "Low Morale", icon: AlertTriangle, cls: "text-rose-400 font-black border-rose-500/60 bg-rose-950/30", unfit: true };}
  if (c.status === "kidnapped") {return { label: "Kidnapped", icon: Siren, cls: "text-blood font-black border-blood/60 bg-blood/15", unfit: true };}
  if (!c.assign) return { label: "Ready", icon: CheckCircle2, cls: "text-emerald-400 border-emerald-500/50 bg-emerald-950/30" };
  if (c.assign === "defense") return { label: "Defending", icon: Shield, cls: "text-gold border-gold/50 bg-gold/15" };
  if (c.assign.startsWith("heist")) return { label: "Heist Op", icon: Crosshair, cls: "text-blood border-blood/50 bg-blood/15" };
  if (c.assign.startsWith("listed")) return { label: "Market", icon: Handshake, cls: "text-sky-300 border-sky-600 bg-sky-950/40" };
  if (c.assign.startsWith("build:")) return { label: "Building", icon: Hammer, cls: "text-amber-400 border-amber-600 bg-amber-950/40" };
  if (c.assign.startsWith("trafficking:")) return { label: "Smuggling", icon: Car, cls: "text-amber-300 border-amber-500/60 bg-amber-950/40" };
  if (c.assign.startsWith("project:")) return { label: "Project", icon: Zap, cls: "text-purple-300 border-purple-500/60 bg-purple-950/40" };
  if (c.assign.startsWith("hustle:")) {
    const parts = c.assign.split(":");
    const plotPart = parts.find((x) => x.startsWith("plot_"));
    const plotNum = plotPart ? Number(plotPart.replace("plot_", "")) : null;
    const plot = plotNum !== null ? p?.player_plots?.[plotNum] : null;
    const hustleName = plot?.hustleID ? config?.hustles?.find((h) => h.id === plot.hustleID)?.name || plot.hustleID : "Hustle";
    const labelText = plotNum !== null ? `Plot ${plotNum + 1}` : hustleName;
    return { label: labelText, icon: Briefcase, cls: "text-sky-400 border-sky-600/60 bg-sky-950/35" };
  }
  if (c.assign.startsWith("front:")) return { label: "Front", icon: Store, cls: "text-emerald-400 border-emerald-600/60 bg-emerald-950/35" };
  if (c.assign.startsWith("facility:")) return { label: "Facility", icon: Building2, cls: "text-purple-400 border-purple-600/60 bg-purple-950/35" };
  return { label: "Assigned", icon: Zap, cls: "text-zinc-400 border-zinc-700 bg-zinc-900" };
}
function moraleMeta(rawMorale) {
  const morale = Math.max(0, Math.min(100, Math.round(rawMorale ?? 85)));
  if (morale >= 75) {return {morale, label: "High", barColor: "green", textCls: "text-emerald-300", icon: Smile,};}
  if (morale >= 45) {return {morale, label: "Steady", barColor: "gold", textCls: "text-amber-300", icon: Meh,};}
  if (morale >= 30) {return {morale, label: "Low", barColor: "gold", textCls: "text-orange-400", icon: Frown,};}
  return {morale, label: "Critical", barColor: "red", textCls: "text-rose-400", icon: AlertTriangle,};
}
export function CrewCard({ c, children, onInspectLoadout, onPickSlot, onManagePay, onStation, hideDetails = false }) {
  const { p, config, openMore, act } = useGame(useShallow((s) => ({ p: s.player, config: s.config, openMore: s.openMore, act: s.act })));
  const now = useNow();
  const [dossierOpen, setDossierOpen] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const st = statusOf(c, now, config, p);
  const StatusIcon = st.icon;
  const isInjured = Boolean(c.injury || (c.injured_until && c.injured_until > now));
  const isLockup = isInjured && c.combat_recovery?.status === "LOCKUP";
  const isKidnapped = c.status === "kidnapped";
  const isImprisoned = c.status === "prison_nsawam";
  const isKia = c.status === "kia";
  const maxHp = calcCrewMaxHp(c);
  const curHp = typeof c.hp === "number" && Number.isFinite(c.hp) ? Math.max(0, Math.min(maxHp, Math.round(c.hp))) : maxHp;
  const isWounded = !isInjured && !isKia && curHp > 0 && curHp < maxHp;
  const stats = c.stats || {};
  const baseSalary = c.daily_rate || 1500;
  const salary = calcEffectiveDailyRate(c);
  const payTier = c.pay_tier || "standard";
  const mm = moraleMeta(c.morale);
  const MoraleIcon = mm.icon;
  const rawStatSum = Object.values(stats).reduce((a, b) => a + (Number(b) || 0), 0);
  const wPow = p ? loadoutPower(p, c.loadout, c) : 0;
  const cDefGear = p ? loadoutDefense(p, c.loadout, c) : 0;
  const foundryBonus = 1 + (p?.workshop?.up?.foundry || p?.workshop?.up?.weapon_quality || 0) * 0.05;
  const pwrContribution = Math.round((Math.round((rawStatSum + (c.lvl || 1) * 2 + wPow) * traitAtkMult(c)) + ((p?.boss_perks?.commander || 0) * 4)) * foundryBonus);
  const defMoraleMult = (c.morale ?? 85) < 40 ? 0.75 : (c.morale ?? 85) >= 80 ? 1.2 : 1.0;
  const effMuscle = p ? crewStat(c, "muscle", p) : (stats.muscle || 5);
  const effStats = {
    muscle: effMuscle,
    wheels: p ? crewStat(c, "wheels", p) : (stats.wheels || 5),
    brains: p ? crewStat(c, "brains", p) : (stats.brains || 5),
    stealth: p ? crewStat(c, "stealth", p) : (stats.stealth || 5),
  };
  const defMultFactor = c.assign === "defense" ? 3 : 2;
  const defContribution = Math.floor((effMuscle * defMultFactor + (c.lvl || 1) * defMultFactor + cDefGear) * defMoraleMult * traitDefMult(c));
  const archMeta = ARCH_META[c.arch] || {label: c.arch || "Operative", bg: "bg-zinc-700", text: "text-zinc-200", border: "border-zinc-600", icon: Swords,};
  const ArchIcon = archMeta.icon;
  const dossier = useMemo(() => buildCrewDossier(c, p, config), [c, p, config]);
  const perkTotals = useMemo(() => getCrewPerkTotals(c), [c]);
  const skillTree = useMemo(() => getCrewSkillTree(c.arch), [c.arch]);
  const innateStrength = dossier.innateTraits.find((tr) => tr.kind === "strength");
  const innateFlaw = dossier.innateTraits.find((tr) => tr.kind === "flaw");
  const xpNeeded = 30 * (c.lvl || 1);
  const xpPct = Math.min(100, Math.max(0, ((c.xp || 0) / Math.max(1, xpNeeded)) * 100));
  const missionLocked = Boolean(c.assign && (c.assign.startsWith("heist") || c.assign.startsWith("listed") || c.assign.startsWith("build:") || c.assign.startsWith("trafficking:") || c.assign.startsWith("project:")));
  return (
    <div className={`min-w-0 w-full relative p-3 transition-colors rounded-[5px] flex flex-col justify-between ${RARITY_BORDER[c.rarity || "common"]}`} data-testid={`crew-card-${c.id}`} >
      <div>
        {c.merc && (
          <div className="mb-2 px-2 py-1 rounded-[4px] bg-[#121D28] border border-sky-500/40 text-sky-200 text-[10.5px] flex items-center justify-between gap-2 font-mono" title="Rented Mercenary Contract" >
            <span className="flex items-center gap-1 font-bold uppercase tracking-wider text-sky-300"><Handshake className="h-3 w-3 shrink-0" /><span>Contract</span></span>
            <span className="text-gold font-bold tabular-nums"> {c.merc_until ? dur(c.merc_until - now) : "MERC"} </span>
          </div>
        )}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <Portrait crew={c} player={p} config={config} gender={c.look?.gender || c.gender} size={44} className="border border-zinc-700 rounded-[4px] bg-surface2" />
              <div className="absolute -bottom-1 -right-1 bg-zinc-900 text-gold text-[9.5px] font-mono font-black px-1 py-0.5 rounded-[3px] border border-zinc-700 tabular-nums">L{c.lvl}</div>
              {c.hired && (<div className="absolute -top-1 -left-1 bg-[#147644] dark:bg-[#266D49] text-white rounded-full p-0.5 z-20 border border-[#0E1218]"> <CheckCircle2 className="h-2.5 w-2.5" /> </div>)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5"><span className="font-display text-sm font-black uppercase tracking-tight text-zinc-100 truncate">{c.name}</span></div>
              <div className="text-[10px] font-mono text-zinc-400 truncate mt-0.5 leading-none">
                <span className="font-bold text-gold uppercase">{dossier.standing.tier}</span>
                <span className="mx-1 text-zinc-600">·</span>
                <span>{dossier.origin}</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                <IconInspect title={`Archetype: ${archMeta.label}`} subtitle={`${dossier.temperament} · ${dossier.origin}`} desc={dossier.bio} >
                  <span
                    title={`${archMeta.label} · ${dossier.origin}`}
                    className={`inline-flex items-center justify-center gap-1 h-5 px-1.5 rounded-[3px] border text-[9.5px] font-mono font-bold uppercase cursor-pointer ${archMeta.bg} ${archMeta.text} ${archMeta.border}`}
                  >
                    <ArchIcon className="h-3 w-3 shrink-0" />
                    <span className="hidden sm:inline">{archMeta.label}</span>
                  </span>
                </IconInspect>
                {innateFlaw && (
                  <IconInspect
                    title={innateFlaw.storyTitle}
                    badge="REHAB"
                    badgeCls="bg-blood/10 text-[#F87171] border border-blood/55"
                    subtitle={`${innateFlaw.engineName} · Street Flaw`}
                    perk={innateFlaw.negatives.map((item) => `− ${item}`).join(" · ")}
                    desc={innateFlaw.backstory}
                  >
                    <span
                      title={`${innateFlaw.storyTitle} (${innateFlaw.engineName})`}
                      className="inline-flex items-center justify-center h-5 w-5 rounded-[3px] border border-blood/55 bg-blood/10 text-[#F87171] cursor-pointer"
                    >
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                    </span>
                  </IconInspect>
                )}
                <IconInspect
                  title="24-Hour Salary & Payroll"
                  subtitle={`Active Wage: GH₵${salary.toLocaleString()}/24h (Base GH₵${baseSalary.toLocaleString()})`}
                  desc="Pay tier impacts 24-hour syndicate cash deductions and operative morale drift."
                >
                  <span
                    title={`24h Wage: GH₵${salary.toLocaleString()}/24h`}
                    className={`inline-flex items-center gap-1 text-[10.5px] font-mono font-bold tabular-nums cursor-pointer ${
                      payTier === "generous" ? "text-kgreen" : payTier === "cut" ? "text-[#F87171]" : "text-gold"
                    }`}
                  >
                    <Coins className="h-3 w-3 shrink-0" />
                    <span>{salary >= 1000 ? `${(salary / 1000).toFixed(1)}K` : salary}</span>
                  </span>
                </IconInspect>
              </div>
            </div>
          </div>
          <div className="shrink-0 flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={() => {
                if (isKia) {toast.error(`${c.name} is KIA.`); return;}
                if (isImprisoned) {toast.error(`${c.name} is held in Nsawam Prison.`); return;}
                if (isLockup) {toast.info(`${c.name} is in Police Lockup (${dur(Math.max(0, Math.ceil((c.injured_until || now) - now)))} left).`); return;}
                if (isInjured) {openMore("medical"); return;}
                if (isKidnapped) {toast.error(`${c.name} is kidnapped and cannot be stationed.`); return;}
                if (missionLocked) {toast.error(`${c.name} is busy (${st.label}) and cannot change stations right now.`); return;}
                onStation?.(c);
              }}
              title={
                isKia
                  ? "Killed in Action"
                  : isImprisoned
                  ? "Held in Nsawam Maximum Security Prison"
                  : isLockup
                  ? "Police Lockup — wait out sentence or post bail"
                  : isInjured
                  ? `${st.label} — Tap to open Medical Clinic`
                  : isKidnapped
                  ? "Kidnapped — rescue operative first"
                  : missionLocked ? `Locked: ${st.label}` : c.assign ? `Busy: ${st.label} (Tap to change duty station)` : `Status: ${st.label} (Tap to change duty station)`
              }
              className={`inline-flex items-center justify-center gap-1 h-6 px-2 rounded-[3px] border transition-colors cursor-pointer text-[9.5px] font-mono font-bold uppercase ${st.cls}`}
            >
              <StatusIcon className="h-3 w-3 shrink-0" />
              <span>{st.label}</span>
            </button>
            <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold tabular-nums">
              {isWounded && (
                <span className="inline-flex items-center gap-0.5 text-rose-400" title={`Wounded: ${curHp}/${maxHp} HP — admit to Clinic or use Jollof Tonic`}>
                  <HeartPulse className="h-3 w-3 shrink-0" />
                  <span>{curHp}/{maxHp}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-0.5 text-gold" title={`Syndicate Combat Power: +${pwrContribution} PWR`}><Flame className="h-3 w-3 shrink-0" /><span>{pwrContribution}</span></span>
              <span className="inline-flex items-center gap-0.5 text-sky-300" title={`Perimeter Defense: +${defContribution} DEF`}><Shield className="h-3 w-3 shrink-0" /><span>{defContribution}</span></span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-1.5 mt-2.5 pt-2 border-t border-zinc-800/80">
          {Object.entries(STATS).map(([k, meta]) => {
            const Icon = meta.icon;
            const baseVal = stats[k] || 0;
            let gearBonus = 0;
            Object.values(c.loadout || {}).forEach((uid) => {
              const gi = p?.gear?.find((g) => g.uid === uid) || c?.initial_gear?.find((g) => g.uid === uid) || (config?.gear?.some((g) => g.id === uid) ? { uid, id: uid, lvl: 0 } : null);
              const def = gi && config?.gear?.find((g) => g.id === gi.id);
              if (def) {
                if (def.stat === k) gearBonus += (def.mod || 0) + (gi.lvl || 0);
                if (def.effects && def.effects[k]) gearBonus += def.effects[k];
                if (def.tier && k === "muscle") gearBonus += def.tier;
              }
            });
            const effVal = p ? crewStat(c, k, p) : Math.max(1, baseVal + gearBonus);
            const effMod = effVal - baseVal;
            const statMeta = STAT_INFO[k] || { name: meta.name, desc: "Attribute" };
            return (
              <IconInspect key={k} className="w-full" title={`${statMeta.name} (${meta.label})`} subtitle={`Effective: ${effVal} · Base: ${baseVal}${gearBonus > 0 ? ` · Gear: +${gearBonus}` : ""}`} desc={statMeta.desc} >
                <div
                  title={`${statMeta.name}: ${effVal} effective (Base ${baseVal}${effMod >= 0 ? (effMod > 0 ? ` +${effMod}` : "") : ` ${effMod}`})`}
                  className="w-full flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-[4px] border border-zinc-800 bg-zinc-900 hover:border-gold transition-colors cursor-pointer group"
                >
                  <Icon className="h-3 w-3 text-gold/85 shrink-0" />
                  <div className="font-mono text-xs font-black tabular-nums text-zinc-100 flex items-center gap-0.5">
                    <span>{baseVal}</span>
                    {effMod !== 0 && (<span className={`text-[10px] font-black ${effMod > 0 ? "text-gold" : "text-[#F87171]"}`}> {effMod > 0 ? `+${effMod}` : effMod} </span>)}
                  </div>
                </div>
              </IconInspect>
            );
          })}
        </div>
        {!hideDetails && (() => {
          const needVal = Math.max(0, Math.min(100, Math.round(c.need ?? 25)));
          const inspVal = Math.max(0, Math.min(100, Math.round(c.inspiration ?? 60)));
          const isDormant = !c.assign && !isInjured && !isKidnapped;
          return (
          <>
            <div className="mt-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setDetailsExpanded((prev) => !prev)}
                aria-expanded={detailsExpanded}
                data-testid={`crew-details-toggle-${c.id}`}
                title={detailsExpanded ? "Collapse morale, drive & dossier" : "Expand morale, drive & dossier"}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[4px] border transition-colors cursor-pointer text-left ${
                  detailsExpanded
                    ? "border-gold/50 bg-zinc-900 text-zinc-100"
                    : "border-zinc-800 bg-zinc-900/75 hover:border-gold/60 text-zinc-300"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1 font-mono text-[10.5px] font-bold tabular-nums">
                  <span className={`inline-flex items-center gap-1 shrink-0 ${mm.textCls}`}>
                    <MoraleIcon className="h-3 w-3 shrink-0" />
                    <span>{mm.morale}</span>
                  </span>
                  {!c.merc && (
                    <>
                      <span className={`inline-flex items-center gap-0.5 shrink-0 ${needVal >= 70 ? "text-gold" : "text-zinc-300"}`}>
                        <Flame className={`h-3 w-3 shrink-0 ${needVal >= 70 ? "text-gold" : "text-zinc-500"}`} />
                        <span>{needVal}</span>
                      </span>
                      <span className={`inline-flex items-center gap-0.5 shrink-0 ${inspVal >= 70 ? "text-kgreen" : "text-sky-300"}`}>
                        <Sparkles className={`h-3 w-3 shrink-0 ${inspVal >= 70 ? "text-kgreen" : "text-sky-400"}`} />
                        <span>{inspVal}</span>
                      </span>
                    </>
                  )}
                  <span className="inline-flex items-center gap-1 min-w-0 truncate font-sans text-[10.5px] font-semibold text-zinc-300">
                    <Crown className="h-3 w-3 text-gold shrink-0" />
                    <span className="truncate">{dossier.heroPerk?.name || dossier.temperament}</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!c.merc && perkTotals.availablePicks > 0 && (
                    <span className="rounded-[3px] border border-gold/55 bg-gold/15 px-1 py-0.5 font-mono text-[9px] font-black text-gold leading-none tabular-nums">
                      +{perkTotals.availablePicks}
                    </span>
                  )}
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                      detailsExpanded ? "rotate-180 text-gold" : "text-zinc-400"
                    }`}
                  />
                </div>
              </button>
              {detailsExpanded && (
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between gap-2" data-testid={`crew-morale-${c.id}`} >
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <IconInspect
                        title={`Morale · ${mm.label}`}
                        subtitle={`${payTier.toUpperCase()} · GH₵${salary.toLocaleString()}`}
                      >
                        <div className="flex items-center gap-1 text-[11px] cursor-pointer shrink-0" title={mm.label}>
                          <MoraleIcon className={`h-3.5 w-3.5 shrink-0 ${mm.textCls}`} />
                          <span className={`font-mono font-bold tabular-nums ${mm.textCls}`}>{mm.morale}</span>
                        </div>
                      </IconInspect>
                      <div className="flex-1 min-w-[36px] max-w-[76px]"><Bar pct={mm.morale} color={mm.barColor} testid={`crew-morale-bar-${c.id}`} /></div>
                      {onManagePay && !c.merc && (
                        <button
                          type="button"
                          onClick={() => onManagePay(c)}
                          data-testid={`crew-pay-btn-${c.id}`}
                          title="Manage Pay & Morale Bonus"
                          className="btn-press inline-flex items-center justify-center h-6 w-6 text-zinc-300 border border-zinc-700 bg-surface2 hover:border-gold rounded-[4px] transition-colors shrink-0"
                        >
                          <SlidersHorizontal className="h-3 w-3 text-gold" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0 pl-1">
                      {dossier.rankTraits.map((tr, idx) => {
                        const TraitIcon = TRAIT_ICON_MAP[tr.id] || Sparkles;
                        const standingTag = tr.reqRank === 5 ? "Citizen R5" : tr.reqRank === 18 ? "Veteran R18" : "Hero R30";
                        const effectsSummary = [...tr.positives.map((pos) => `+ ${pos}`), ...tr.negatives.map((neg) => `− ${neg}`),].join(" · ");
                        const badgeText = !tr.unlocked ? `RANK ${tr.reqRank}` : tr.polarity === "mixed" ? "MIXED" : tr.polarity === "positive" ? "PERK" : "RISK";
                        const badgeCls = !tr.unlocked
                          ? "bg-surface2 text-zinc-400 border border-zinc-700"
                          : tr.polarity === "mixed"
                          ? "bg-[#211C13] text-gold border border-gold/45"
                          : tr.polarity === "positive" ? "bg-kgreen/10 text-kgreen border border-kgreen/50" : "bg-blood/10 text-[#F87171] border border-blood/55";
                        const iconBoxCls = !tr.unlocked
                          ? "bg-zinc-900 border-zinc-800 text-zinc-500"
                          : tr.polarity === "mixed" ? "bg-[#211C13] border-gold/60 text-gold" : tr.polarity === "positive" ? "bg-kgreen/10 border-kgreen/60 text-kgreen" : "bg-blood/10 border-blood/65 text-[#F87171]";
                        return (
                          <IconInspect key={`${c.id}-trait-${idx}`} title={tr.storyTitle} badge={badgeText} badgeCls={badgeCls} subtitle={`${tr.engineName} · ${standingTag}`} perk={effectsSummary} desc={tr.backstory} >
                            <div className={`flex items-center justify-center h-6 w-6 rounded-[4px] border transition-colors cursor-pointer select-none ${iconBoxCls}`} >
                              {tr.unlocked ? (
                                <TraitIcon className="h-3 w-3" />
                              ) : (
                                <div className="relative flex items-center justify-center">
                                  <TraitIcon className="h-3 w-3 opacity-60" />
                                  <Lock className="h-2.5 w-2.5 absolute -top-1.5 -right-1.5 text-zinc-300 bg-zinc-900 border border-zinc-700 rounded-full p-[1px]" />
                                </div>
                              )}
                            </div>
                          </IconInspect>
                        );
                      })}
                    </div>
                    {!c.merc && (
                      <div className="w-11 sm:w-12 shrink-0 flex flex-col items-end gap-0.5 pl-1" title={`XP ${c.xp || 0}/${xpNeeded} to Rank ${(c.lvl || 1) + 1}`} >
                        <span className="text-[10px] font-mono text-gold font-black leading-none tabular-nums"> R{(c.lvl || 1) + 1} </span>
                        <div className="w-full opacity-90"><Bar pct={xpPct} color="gold" /></div>
                      </div>
                    )}
                  </div>
                  {!c.merc && (
                    <div className="pt-2 border-t border-zinc-800 grid grid-cols-2 gap-1.5" data-testid={`crew-drive-${c.id}`}>
                      <IconInspect
                        className="w-full"
                        title="Drive"
                        subtitle={isDormant ? "Restless" : "On Duty"}
                      >
                        <div className="w-full flex items-center gap-2 rounded-[4px] border border-zinc-800 bg-zinc-900 px-2 py-1.5 cursor-pointer">
                          <Flame className={`h-3 w-3 shrink-0 ${needVal >= 70 ? "text-gold" : "text-zinc-500"}`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-end text-[10px] font-mono leading-none mb-1">
                              <span className={`font-black tabular-nums ${needVal >= 70 ? "text-gold" : "text-zinc-200"}`}>{needVal}</span>
                            </div>
                            <Bar pct={needVal} color={needVal >= 70 ? "red" : "gold"} />
                          </div>
                        </div>
                      </IconInspect>
                      <IconInspect
                        className="w-full"
                        title="Inspiration"
                        subtitle={isDormant ? "Ready to Pitch" : "Active"}
                      >
                        <div className="w-full flex items-center gap-2 rounded-[4px] border border-zinc-800 bg-zinc-900 px-2 py-1.5 cursor-pointer">
                          <Sparkles className={`h-3 w-3 shrink-0 ${inspVal >= 70 ? "text-kgreen" : "text-sky-400"}`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-end text-[10px] font-mono leading-none mb-1">
                              <span className={`font-black tabular-nums ${inspVal >= 70 ? "text-kgreen" : "text-sky-300"}`}>{inspVal}</span>
                            </div>
                            <Bar pct={inspVal} color={inspVal >= 70 ? "green" : "gold"} />
                          </div>
                        </div>
                      </IconInspect>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setDossierOpen(true)}
                    data-testid={`crew-dossier-btn-${c.id}`}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[4px] border border-zinc-800 bg-zinc-900 hover:border-gold transition-colors text-left cursor-pointer"
                    title="Operative Dossier"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Crown className="h-3.5 w-3.5 text-gold shrink-0" />
                      <span className="text-[11px] font-bold text-zinc-200 truncate"> {dossier.heroPerk?.name || dossier.temperament} </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px] font-black tabular-nums">
                      {!c.merc && perkTotals.availablePicks > 0 && (
                        <span className="rounded-[3px] border border-gold/55 bg-gold/15 px-1.5 py-0.5 text-[9px] text-gold">
                          +{perkTotals.availablePicks} PERK
                        </span>
                      )}
                      <span className="inline-flex items-center gap-0.5 text-kgreen"><PlusCircle className="h-3 w-3" />{dossier.netPositiveCount}</span>
                      {dossier.netNegativeCount > 0 && (<span className="inline-flex items-center gap-0.5 text-[#F87171]"> <MinusCircle className="h-3 w-3" /> {dossier.netNegativeCount} </span>)}
                      <BookOpen className="h-3.5 w-3.5 text-gold" />
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="mt-2 border-t border-zinc-800 pt-2 flex items-center gap-1">
              <button
                type="button"
                onClick={() => onInspectLoadout?.(c)}
                title={c.merc ? "Loadout Locked" : "Open Tactical Armory"}
                className="btn-press flex items-center justify-center h-8 w-8 rounded-[4px] border border-gold/45 bg-[#1F1B13] text-gold hover:bg-[#B57B1B] dark:hover:bg-[#C5A059] hover:text-white dark:hover:text-[#0E1117] transition-colors shrink-0"
              >
                <Crosshair className="h-3.5 w-3.5" />
              </button>
              <div className="grid grid-cols-7 gap-1 flex-1">
                {CORE_SLOTS.map((s) => {
                  const eqUid = c.loadout?.[s.id];
                  const gi = eqUid
                    ? p?.gear?.find((item) => item.uid === eqUid) || c?.initial_gear?.find((item) => item.uid === eqUid) || (config?.gear?.some((g) => g.id === eqUid) ? { uid: eqUid, id: eqUid, lvl: 0 } : null)
                    : null;
                  const def = gi && config?.gear?.find((g) => g.id === gi.id);
                  const validDef = def && def.slot === s.id ? def : null;
                  const tierColor = validDef ? TIER_PALETTE[validDef.tier] || TIER_PALETTE[1] : "#71717a";
                  const SlotIcon = s.icon;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`btn-press flex items-center justify-center h-8 rounded-[4px] border transition-colors cursor-pointer ${
                        c.merc ? "border-zinc-800 bg-zinc-900/60" : validDef ? "border-zinc-700 bg-surface2 hover:border-gold" : "border-dashed border-zinc-800 bg-ink text-zinc-500 hover:border-[#3A4558]"
                      }`}
                      title={c.merc ? `Rented Mercenary - Loadout Locked (${validDef?.name || "Empty"})` : `${s.name}: ${validDef?.name || "Empty"}`}
                      onClick={() => {if (c.merc) {toast.error("Rented mercenary loadout is locked by contract!"); return;} onPickSlot?.(c, s.id);}}
                    >
                      <SlotIcon className="h-3.5 w-3.5 shrink-0" style={validDef ? { color: tierColor } : undefined} />
                    </button>
                  );
                })}
              </div>
            </div>
          </>
          );
        })()}
      </div>
      <Dialog open={dossierOpen} onOpenChange={setDossierOpen}>
        <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto bg-zinc-900 border border-zinc-700 rounded-[6px] text-zinc-100 p-4 pt-5">
          <DialogHeader className="text-left">
            <div className="flex items-center gap-3 pr-6">
              <Portrait crew={c} player={p} config={config} gender={c.look?.gender || c.gender} size={52} className="border border-zinc-700 rounded-[5px] bg-surface2 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <DialogTitle className="font-display text-lg uppercase font-black tracking-tight text-gold truncate">{c.name}</DialogTitle>
                  <span className="font-mono text-[10.5px] font-black uppercase tracking-wide text-gold shrink-0 tabular-nums">{dossier.standing.tier}</span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-zinc-400">
                  <span className="inline-flex items-center gap-1 text-zinc-200 font-bold"> <CrewTypeIcon role={c.arch} size="xs" /> <span>LV {c.lvl || 1}</span> </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-300 font-semibold truncate"><MapPin className="h-3 w-3 shrink-0" /><span className="truncate">{dossier.origin}</span></span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {[{ rank: 5, label: "Citizen" }, { rank: 18, label: "Veteran" }, { rank: 30, label: "Hero" },].map((step) => {
                    const reached = (c.lvl || 1) >= step.rank;
                    return (
                      <div
                        key={step.rank}
                        className={`flex items-center justify-between gap-1 rounded-[4px] border px-1.5 py-0.5 font-mono text-[9.5px] font-bold tabular-nums ${
                          reached ? "border-emerald-500/45 bg-emerald-950/30 text-emerald-300" : "border-zinc-800 bg-zinc-950/60 text-zinc-500"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1 truncate">{reached ? <CheckCircle2 className="h-2.5 w-2.5 shrink-0" /> : <Lock className="h-2.5 w-2.5 shrink-0" />}<span>R{step.rank}</span></span>
                        <span className="truncate">{step.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </DialogHeader>
          <DialogDescription asChild>
            <div className="space-y-3 pt-1 text-zinc-200">
              <div className="grid grid-cols-6 gap-1.5">
                {[
                  { key: "muscle", icon: Dumbbell, val: effStats.muscle, cls: "text-rose-400" },
                  { key: "wheels", icon: Car, val: effStats.wheels, cls: "text-sky-400" },
                  { key: "brains", icon: Brain, val: effStats.brains, cls: "text-violet-400" },
                  { key: "stealth", icon: Glasses, val: effStats.stealth, cls: "text-emerald-400" },
                  { key: "morale", icon: Heart, val: Math.round(c.morale ?? 85), cls: (c.morale ?? 85) >= 70 ? "text-emerald-400" : "text-amber-400" },
                  { key: "insp", icon: Sparkles, val: Math.round(c.inspiration ?? 60), cls: (c.inspiration ?? 60) >= 70 ? "text-gold" : "text-sky-300" },
                ].map((st) => {
                  const StIcon = st.icon;
                  return (
                    <div key={st.key} title={st.key.toUpperCase()} className="flex flex-col items-center justify-center rounded-[5px] border border-zinc-800 bg-zinc-950/75 py-1.5 px-1" >
                      <StIcon className={`h-3.5 w-3.5 ${st.cls}`} />
                      <span className="mt-0.5 font-mono text-[11px] font-black text-zinc-100 tabular-nums">{st.val}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-start gap-2 rounded-[5px] border border-zinc-800/90 bg-zinc-950/65 px-2.5 py-2">
                <BookOpen className="h-3.5 w-3.5 text-gold shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1"><p className="text-[11px] leading-snug text-zinc-300 italic">"{dossier.bio}"</p></div>
              </div>
              {dossier.heroPerk && (() => {
                const PerkIcon = METRIC_ICON_MAP[dossier.heroPerk.icon] || Crown;
                return (
                  <div className="rounded-[6px] border border-gold/45 bg-amber-950/20 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="h-6 w-6 rounded-[4px] border border-gold/50 bg-gold/15 flex items-center justify-center shrink-0"><PerkIcon className="h-3.5 w-3.5 text-gold" /></div>
                        <div className="min-w-0"><div className="text-xs font-black text-gold truncate">{dossier.heroPerk.name}</div></div>
                      </div>
                      <span className="font-mono text-[10px] font-black uppercase text-emerald-400 shrink-0 tabular-nums">{dossier.standing.tier}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gold/20 pt-1.5">
                      <span className="inline-flex items-center gap-1 text-[9.5px] font-mono font-bold uppercase text-zinc-400"><Crown className="h-3 w-3 text-gold" /><span>Core</span></span>
                      {dossier.heroPerk.coreTokens.map((tk, ti) => (<MetricToken key={`core-${ti}`} token={tk} />))}
                    </div>
                    {dossier.heroPerk.specialistTokens.length > 0 && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-zinc-300">
                        <span className="inline-flex items-center gap-1 text-[9.5px] font-mono font-bold uppercase text-zinc-400"><Building2 className="h-3 w-3 text-sky-400" /><span>Post</span></span>
                        {dossier.heroPerk.specialistTokens.map((tk, ti) => (<MetricToken key={`spec-${ti}`} token={tk} />))}
                      </div>
                    )}
                  </div>
                );
              })()}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono font-bold text-zinc-400">
                  <span>Backstory Traits ({dossier.allTraits.length})</span>
                  <span className="tabular-nums">
                    <span className="text-emerald-400">+{dossier.netPositiveCount}</span>
                    {dossier.netNegativeCount > 0 && (<span className="text-rose-400 ml-1.5">−{dossier.netNegativeCount}</span>)}
                  </span>
                </div>
                <div className="divide-y divide-zinc-800/80 rounded-[6px] border border-zinc-800 bg-zinc-950/55">
                  {dossier.allTraits.map((tr, idx) => {
                    const TraitIcon = tr.kind === "trait" ? TRAIT_ICON_MAP[tr.id] || Sparkles : tr.kind === "strength" ? Sparkles : tr.kind === "lived" ? BookOpen : AlertTriangle;
                    const iconTone = !tr.unlocked
                      ? "text-zinc-500 border-zinc-800 bg-zinc-900/60"
                      : tr.kind === "lived"
                      ? tr.polarity === "mixed" ? "text-amber-300 border-amber-500/40 bg-amber-950/40" : "text-sky-300 border-sky-500/35 bg-sky-950/35"
                      : tr.polarity === "mixed"
                      ? "text-amber-300 border-amber-500/40 bg-amber-950/40"
                      : tr.polarity === "positive" ? "text-emerald-400 border-emerald-500/35 bg-emerald-950/35" : "text-rose-400 border-rose-500/35 bg-rose-950/35";
                    return (
                      <div key={`${tr.id}-${idx}`} className={`flex items-start gap-2.5 p-2 ${!tr.unlocked ? "opacity-60" : ""}`} >
                        <div className={`h-7 w-7 rounded-[5px] border flex items-center justify-center shrink-0 mt-0.5 ${iconTone}`} title={tr.engineName} >
                          {tr.unlocked ? <TraitIcon className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-zinc-100 leading-tight truncate">{tr.storyTitle}</span>
                            <span className="font-mono text-[9.5px] font-bold text-zinc-500 shrink-0 tabular-nums">
                              {!tr.unlocked ? `R${tr.reqRank}` : tr.rehabbable ? "Rehab" : tr.kind === "strength" ? "Innate" : tr.kind === "lived" ? "Past" : `R${tr.reqRank}`}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-zinc-400 leading-snug">{tr.backstory}</p>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5">
                            {tr.tokens.map((tk, ti) => (<MetricToken key={`tk-${ti}`} token={tk} />))}
                            {tr.rehabbable && (
                              <span title="Clearable via Clinic Rehab" className="inline-flex items-center gap-0.5 font-mono text-[9.5px] font-bold text-amber-300" >
                                <Stethoscope className="h-3 w-3" />
                                <span>Clinic</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {dossier.activeBuffs.length > 0 && (
                <div className="space-y-1.5 border-t border-zinc-800 pt-2.5">
                  <div className="text-[10px] font-mono font-bold text-zinc-400">Active Modifiers ({dossier.activeBuffs.length})</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {dossier.activeBuffs.map((b, bi) => {
                      const BIcon = METRIC_ICON_MAP[b.icon] || Sparkles;
                      return (
                        <div key={`${b.source}-${bi}`} className="flex items-center justify-between gap-1.5 rounded-[4px] border border-zinc-800/90 bg-zinc-950/70 px-2 py-1" >
                          <span className={`inline-flex items-center gap-1 font-mono text-[10px] font-black tabular-nums truncate ${b.polarity === "positive" ? "text-emerald-300" : "text-rose-400"}`} >
                            <BIcon className="h-3 w-3 shrink-0" />
                            <span className="truncate">{b.value}</span>
                          </span>
                          <span className="text-[9px] text-zinc-500 truncate">{b.source}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {!c.merc && (
                <div className="space-y-1.5 border-t border-zinc-800 pt-2.5" data-testid={`crew-perk-tree-${c.id}`}>
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold text-zinc-400">
                    <span className="inline-flex items-center gap-1 uppercase text-gold"><Award className="h-3 w-3" />Specialization Tree (Lv 2 / 5 / 9)</span>
                    <span className="tabular-nums text-zinc-300">
                      {perkTotals.unlockedPerks.length}/3 Active
                      {perkTotals.availablePicks > 0 ? ` · ${perkTotals.availablePicks} Ready` : ""}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {[1, 2, 3].map((tier) => {
                      const tierNodes = skillTree.filter((n) => n.tier === tier);
                      const reqLvl = tier === 1 ? 2 : tier === 2 ? 5 : 9;
                      const unlocked = Number(c.lvl || 1) >= reqLvl;
                      return (
                        <div key={tier} className="grid grid-cols-2 gap-1.5">
                          {tierNodes.map((node) => {
                            const selected = Array.isArray(c.perks) && c.perks.includes(node.id);
                            return (
                              <button
                                key={node.id}
                                type="button"
                                disabled={!unlocked || selected}
                                data-testid={`crew-perk-node-${node.id}`}
                                onClick={() => {
                                  const res = act("crew_unlock_perk", { crew_id: c.id, perk_id: node.id });
                                  if (res?.ok) toast.success(`${c.name} specialized: ${node.name}`);
                                }}
                                className={`btn-press flex flex-col justify-between rounded-[4px] border p-2 text-left transition-colors ${
                                  selected
                                    ? "border-gold bg-gold/15 text-gold"
                                    : unlocked
                                    ? "border-zinc-700 bg-zinc-950/80 text-zinc-200 hover:border-gold/70"
                                    : "border-zinc-800/80 bg-zinc-950/40 text-zinc-500 opacity-65 cursor-not-allowed"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[11px] font-black uppercase truncate">{node.name}</span>
                                  <span className="font-mono text-[9px] font-black shrink-0 tabular-nums">
                                    {selected ? <Zap className="h-3 w-3 text-gold" /> : unlocked ? `T${tier}` : <Lock className="h-2.5 w-2.5" />}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[9.5px] font-mono leading-tight text-zinc-400">
                                  {unlocked ? node.summary : `Lv ${reqLvl} · ${node.summary}`}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </DialogDescription>
          <DialogFooter className="pt-1"> <Btn variant="zinc" onClick={() => setDossierOpen(false)}> Close </Btn> </DialogFooter>
        </DialogContent>
      </Dialog>
      {children}
    </div>
  );
}
export function CrewLoadoutSheet({ crew, initialSlot = "primary", onClose, onOpenInventory }) {
  const { p, config, act, openLocker } = useGame(useShallow((s) => ({ p: s.player, config: s.config, act: s.act, openLocker: s.openLocker })));
  const [slot, setSlot] = useState(initialSlot);
  const live = p.crew.find((x) => x.id === crew.id) || crew;
  const currentUid = live.loadout?.[slot];
  const armoryItems = (p.gear || []).filter((gi) => {const d = config.gear.find((x) => x.id === gi.id); return d && d.slot === slot;});
  const isListed = Boolean(live.assign?.startsWith("listed"));
  const handleEquip = (gearUid, itemSlot) => {
    if (live.merc) {toast.error("Rented mercenary loadout is locked by contract!"); return;}
    if (isListed) {toast.error("Cancel the multiplayer market listing before editing gear!"); return;}
    const holder = holderOf(p, gearUid);
    act("equip_gear", { target: live.id, slot: itemSlot, uid: gearUid });
    if (holder && holder !== live.name) {toast.success(`Reassigned from ${holder} to ${live.name}`);} else {toast.success(`Equipped to ${live.name}`);}
  };
  const handleUnequip = () => {
    if (live.merc) {toast.error("Rented mercenary loadout is locked by contract!"); return;}
    if (isListed) {toast.error("Cancel the multiplayer market listing before editing gear!"); return;}
    if (!currentUid) return;
    act("equip_gear", { target: live.id, slot, uid: null });
    toast.info(`Unequipped from ${live.name}`);
  };
  return (
    <Sheet open onClose={onClose} testid="crew-loadout-sheet">
      <div className="border-b border-zinc-800 pb-3.5">
        <div className="flex items-start gap-3">
          <Portrait crew={live} player={p} config={config} gender={live.look?.gender || live.gender} size={56} className="border border-zinc-700 bg-zinc-900 rounded shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-black uppercase tracking-wider text-gold flex items-center gap-1.5"><Crosshair className="h-3.5 w-3.5" /><span>Tactical Loadout & Armory</span></div>
            <h3 className="font-display text-xl sm:text-2xl uppercase text-zinc-100 font-black leading-tight mt-0.5 tracking-tight truncate">{live.name}</h3>
            <div className="text-xs text-zinc-400 font-mono mt-1 flex items-center gap-2 flex-wrap tabular-nums">
              <CrewTypeIcon role={live.arch} size="xs" inspect />
              <span className="text-gold font-bold">LV {live.lvl}</span>
              <span className="text-zinc-600">·</span>
              <span className="text-amber-300 font-bold" title="Total Attack Power from equipped weapons">Weapons +{loadoutPower(p, live.loadout, live)} PWR</span>
              <span className="text-zinc-600">·</span>
              <span className="text-sky-300 font-bold" title="Total Defense from equipped clothing">Clothing +{loadoutDefense(p, live.loadout, live)} DEF</span>
            </div>
            {!live.merc && (
              <div className="flex items-center gap-2 mt-2.5">
                <button
                  type="button"
                  onClick={() => {onClose(); onOpenInventory?.();}}
                  className="btn-press flex items-center justify-center gap-1.5 text-xs uppercase font-extrabold text-gold border border-gold/50 bg-gold/10 hover:bg-gold/20 px-3 py-1.5 rounded transition-colors"
                  title="Open Crew Inventory & Fits"
                >
                  <Package className="h-3.5 w-3.5" />
                  <span>Inventory</span>
                </button>
                <button
                  type="button"
                  onClick={() => {onClose(); openLocker(live.id);}}
                  className="btn-press flex items-center justify-center gap-1.5 text-xs uppercase font-extrabold text-zinc-200 hover:text-gold border border-zinc-700 bg-zinc-900 hover:border-gold px-3 py-1.5 rounded transition-colors"
                  title="Open in 3D Character Locker"
                >
                  <Eye className="h-3.5 w-3.5 text-gold" />
                  <span>3D Locker</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {live.merc && (
        <div className="mt-3 p-3 rounded border border-sky-800/80 bg-sky-950/40 text-sky-200 text-xs flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-sky-400 shrink-0" />
          <span>
            <b>Rented Mercenary:</b> Loadout & equipment are locked by contract. Equipment cannot be edited, unequipped,
            or swapped.
          </span>
        </div>
      )}
      <div className="mt-5">
        <div className="text-[10px] font-black uppercase tracking-wider text-zinc-400 mb-2.5">Select Equipment Slot</div>
        <div className="grid grid-cols-7 gap-2">
          {CORE_SLOTS.map((s) => {
            const eqUid = live.loadout?.[s.id];
            const active = slot === s.id;
            const gi = eqUid ? p.gear.find((g) => g.uid === eqUid) || live?.initial_gear?.find((g) => g.uid === eqUid) || (config?.gear?.some((g) => g.id === eqUid) ? { uid: eqUid, id: eqUid, lvl: 0 } : null) : null;
            const def = gi ? config?.gear?.find((g) => g.id === gi.id) : null;
            const validDef = def && def.slot === s.id ? def : null;
            const tierColor = validDef ? TIER_PALETTE[validDef.tier] || TIER_PALETTE[1] : "#71717a";
            const SlotIcon = s.icon;
            return (
              <button
                key={s.id}
                onClick={() => setSlot(s.id)}
                className={`btn-press flex flex-col items-center justify-center p-2 rounded-[4px] border transition-colors ${
                  active
                    ? "border-gold bg-gold/12 text-gold"
                    : validDef ? "border-zinc-700 bg-surface text-zinc-200 hover:border-zinc-500" : "border-dashed border-zinc-800 bg-zinc-900 text-zinc-500 hover:border-zinc-700"
                }`}
              >
                <SlotIcon className="h-4 w-4" style={validDef ? { color: tierColor } : undefined} />
                <span className="text-[9px] font-black uppercase mt-1 tracking-tight truncate w-full px-0.5">{s.name}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 border-t border-zinc-800 pt-3">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-black uppercase tracking-wider text-zinc-300"> Available {CORE_SLOTS.find((s) => s.id === slot)?.name} Equipment ({armoryItems.length}) </span>
            {currentUid && !live.merc && (
              <button type="button" onClick={handleUnequip} className="btn-press text-[11px] text-rose-400 hover:text-rose-300 font-bold border border-rose-900/60 bg-rose-950/40 px-2.5 py-1 rounded" >
                Unequip Current Slot
              </button>
            )}
          </div>
          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {armoryItems.map((gi) => {
              const def = config.gear.find((g) => g.id === gi.id);
              if (!def) return null;
              const isEquippedHere = live.loadout?.[slot] === gi.uid;
              const equippedCrew = p.crew.find((cr) => cr.id !== live.id && Object.values(cr.loadout || {}).includes(gi.uid));
              const equippedBoss = live.id !== "boss" && Object.values(p.loadout || {}).includes(gi.uid);
              const tierColor = TIER_PALETTE[def.tier] || TIER_PALETTE[1];
              return (
                <div key={gi.uid} className={`flex items-center justify-between p-2.5 rounded border text-xs ${isEquippedHere ? "border-gold/60 bg-gold/10" : "border-zinc-800 bg-zinc-900/70"}`} >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-3 h-3 rounded-full shrink-0 shadow-sm" style={{ backgroundColor: tierColor }} />
                    <div className="min-w-0">
                      <div className="font-bold text-zinc-100 truncate flex items-center gap-1.5 text-sm">
                        <span>{def.name}</span>
                        {(gi.lvl || 0) > 0 && <span className="text-[10px] text-gold font-mono">+{gi.lvl}</span>}
                      </div>
                      <div className="text-[11px] text-zinc-400 font-mono flex items-center gap-2 flex-wrap mt-0.5 tabular-nums">
                        {(() => {
                          const itemPwr = gearItemPower(def, gi, 1 + (p?.workshop?.up?.foundry || p?.workshop?.up?.weapon_quality || 0) * 0.05);
                          const itemDef = gearItemDefense(def, gi);
                          return (
                            <>
                              {itemPwr > 0 && <span className="text-amber-300 font-bold">+{itemPwr} PWR</span>}
                              {itemDef > 0 && <span className="text-sky-300 font-bold">+{itemDef} DEF</span>}
                              {def.stat && <span className="text-zinc-300">+{def.mod || 0} {def.stat.toUpperCase()}</span>}
                              {!itemPwr && !itemDef && !def.stat && <span className="text-zinc-300">Equipment</span>}
                            </>
                          );
                        })()}
                        {isEquippedHere ? (
                          <span className="text-gold font-bold">[Equipped Here]</span>
                        ) : equippedCrew ? (
                          <span className="text-amber-400 font-bold">[With: {equippedCrew.name}]</span>
                        ) : equippedBoss ? (<span className="text-sky-400 font-bold">[With: Syndicate Boss]</span>) : (<span className="text-emerald-400 font-bold">[In Armory]</span>)}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 ml-3">
                    {live.merc ? (
                      <span className="text-[10px] text-zinc-500 font-mono italic px-2 py-1 border border-zinc-800 bg-zinc-900/60 rounded">Contract Locked</span>
                    ) : isEquippedHere ? (
                      <Btn variant="red" className="text-xs py-1 px-3" onClick={handleUnequip}>Unequip</Btn>
                    ) : equippedCrew || equippedBoss ? (
                      <Btn variant="gold" className="text-xs py-1 px-3" onClick={() => handleEquip(gi.uid, slot)}> Swap Here </Btn>
                    ) : (
                      <Btn variant="green" className="text-xs py-1 px-3" onClick={() => handleEquip(gi.uid, slot)}> Equip </Btn>
                    )}
                  </div>
                </div>
              );
            })}
            {armoryItems.length === 0 && (<div className="p-4 text-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded"> No items in armory. </div>)}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
export function RentOut({ c, onClose }) {
  const { act, p, authUser } = useGame(useShallow((s) => ({ act: s.act, p: s.player, authUser: s.authUser })));
  const [hours, setHours] = useState(4);
  const [price, setPrice] = useState(5000);
  const [submitting, setSubmitting] = useState(false);
  const guestUid = typeof window !== "undefined" ? localStorage.getItem("ge_guest_uid") : null;
  const activeUser = authUser || auth.currentUser || (guestUid ? { uid: guestUid, isAnonymous: true } : null);
  const isOnlineReady = Boolean(activeUser?.uid);
  const handleList = async () => {
    if (!isOnlineReady) {
      toast.error("Sign in to use multiplayer crew rentals on the Mercenary Market.");
      return;
    }
    setSubmitting(true);
    try {
      const listingId = `listing_${activeUser.uid}_${c.id}_${Date.now()}`;
      const res = act("rent_crew", { crew_id: c.id, hours, price, listing_id: listingId });
      if (res && res.ok) {
        try {
          await publishCrewListing(c, price, hours, p?.name || "Syndicate Boss", listingId, p?.gear);
        } catch (err) {
          act("cancel_market_listing", { listing_id: listingId }, { silent: true });
          toast.error(err?.message || "Could not publish listing to the live multiplayer market. Please try again.");
          return;
        }
        toast.success(`Listed ${c.name} on the live Mercenary Market for GH₵${price.toLocaleString()}! Other players can now hire them.`);
        onClose();
      } else {toast.error(res?.error || "Could not list crew member");}
    } catch (e) {toast.error(e?.message || "Failed to publish listing");} finally {setSubmitting(false);}
  };
  return (
    <Sheet open onClose={onClose} testid="rent-sheet">
      <div className="mb-3 space-y-1">
        <div className="text-[10px] font-black uppercase tracking-wider text-sky-400">Multiplayer Mercenary Market</div>
        <h3 className="font-display text-xl uppercase text-zinc-100">Rent out {c.name}</h3>
      </div>
      <div className="space-y-4">
        <div className="rounded border border-sky-500/35 bg-sky-950/20 px-3 py-2 text-[11px] text-sky-200 leading-snug">
          {isOnlineReady
            ? "Live multiplayer feature: your operative and their equipped gear are locked and listed for other players to hire."
            : "Multiplayer connection required: sign in to list crew members for other players to rent."}
        </div>
        <div>
          <div className="flex items-center justify-between text-xs uppercase font-bold text-zinc-300 mb-1.5"><span>Contract Duration</span><span className="text-gold font-mono">{hours} Hours</span></div>
          <input type="range" min="1" max="72" value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full accent-gold" />
        </div>
        <div>
          <label className="text-xs uppercase font-bold text-zinc-300 block mb-1.5">Rental Fee (GH₵)</label>
          <input type="number" min="100" max="5000000" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full bg-zinc-900 border border-zinc-700 p-2.5 text-sm font-mono text-gold rounded" />
        </div>
        <Btn variant="gold" disabled={submitting || !isOnlineReady} onClick={handleList} className="w-full py-2.5 text-xs font-black uppercase" >{submitting ? "Publishing to Market..." : isOnlineReady ? `List for GH₵${price.toLocaleString()}` : "Sign In Required"}</Btn>
      </div>
    </Sheet>
  );
}
export function TrainSheet({ c: rawCrew, onClose }) {
  const { p, act } = useGame(useShallow((s) => ({ p: s.player, act: s.act })));
  const now = useNow();
  const c = (p?.crew || []).find((x) => x.id === rawCrew?.id) || rawCrew;
  const ap = p?.skill_points || 0;
  const canAffordCashDrill = big(p?.clean || 0) >= 1500n || big(p?.dirty || 0) >= 3000n;
  const busyAssign = Boolean(c.assign && (c.assign.startsWith("heist") || c.assign.startsWith("listed") || c.assign.startsWith("build:") || c.assign.startsWith("trafficking:") || c.assign.startsWith("project:")));
  const blocked = Boolean(c.merc || busyAssign || c.status === "kidnapped" || c.status === "prison_nsawam" || c.status === "kia" || c.injury || (c.injured_until && c.injured_until > now));
  return (
    <Sheet open onClose={onClose} testid="train-sheet">
      <h3 className="font-display text-xl uppercase text-zinc-100 mb-2">Crew Training: {c.name}</h3>
      <p className="text-xs text-zinc-400 mb-3">
        Spend SP earned from Season Pass &amp; Leveling Up to permanently boost an operative&apos;s base stats.
      </p>
      <div className="mb-4 flex items-center justify-between rounded border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-xs font-mono">
        <span className="text-zinc-400">Available Crew Training SP</span>
        <span className={ap >= 1 ? "text-gold font-bold text-sm tabular-nums" : "text-rose-400 font-bold text-sm tabular-nums"}> {ap} SP (1 SP / Drill) </span>
      </div>
      <div className="space-y-2">
        <Btn
          variant="gold"
          disabled={blocked || ap < 1}
          onClick={() => {act("crew_train", { crew_id: c.id }, {onResult: (result) => {toast.success(`Trained ${c.name}! ${String(result?.stat || "stat").toUpperCase()} upgraded to ${result?.value}.`); onClose();},});}}
          className="w-full py-2.5 text-xs font-black uppercase"
          data-testid="crew-sp-drill-btn"
        >
          Train Crew with SP (+1 Base Stat · 1 SP)
        </Btn>
        <Btn
          variant="green"
          disabled={blocked || !canAffordCashDrill}
          onClick={() => {act("crew_train", { crew_id: c.id, mode: "cash" }, {onResult: () => {toast.success(`${c.name} completed a Street Drill (+25 XP, +5% Morale)!`); onClose();},});}}
          className="w-full py-2.5 text-xs font-black uppercase"
          data-testid="crew-cash-drill-btn"
        >
          Street Drill (+25 XP · GH₵1.5K Clean or GH₵3K Dirty)
        </Btn>
      </div>
    </Sheet>
  );
}
const PAY_TIERS = [
  { id: "cut", label: "Low", effect: "▼", cls: "border-rose-700/60 text-rose-300" },
  { id: "standard", label: "Standard", effect: "•", cls: "border-zinc-700 text-zinc-200" },
  { id: "generous", label: "High", effect: "▲", cls: "border-emerald-600/60 text-emerald-300" },
];
export function PayMoraleSheet({ c, onClose }) {
  const { p, act } = useGame(useShallow((s) => ({ p: s.player, act: s.act })));
  const now = useNow();
  const live = p.crew.find((x) => x.id === c.id) || c;
  const mm = moraleMeta(live.morale);
  const MoraleIcon = mm.icon;
  const tier = live.pay_tier || "standard";
  const rate = calcEffectiveDailyRate(live);
  const bonusCooldownLeft = Math.max(0, Math.ceil((live.bonus_cd_until || 0) - now));
  const onBonusCooldown = bonusCooldownLeft > 0;
  const canDirtyBonus = big(p.dirty) >= 10000n && !onBonusCooldown;
  const canCleanBonus = big(p.clean) >= 4000n && !onBonusCooldown;
  const setTier = (nextTier) => {
    const res = act("set_crew_pay", { crew_id: live.id, pay_tier: nextTier });
    if (res?.ok) {toast.success(`${live.name} wage: ${nextTier.toUpperCase()}`);} else if (res?.error) {toast.error(res.error);}
  };
  const giveBonus = (currency) => {act("crew_bonus", { crew_id: live.id, currency }, {onResult: () => {toast.success(`${live.name} morale boosted!`);},});};
  return (
    <Sheet open onClose={onClose} testid="pay-morale-sheet">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-3">
        <div><div className="text-[10px] font-black uppercase tracking-widest text-gold">Payroll</div><h3 className="font-display text-xl uppercase text-zinc-100">{live.name}</h3></div>
        <div className="text-right font-mono">
          <div className={`flex items-center justify-end gap-1 text-sm font-bold ${mm.textCls}`}><MoraleIcon className="h-4 w-4" /><span className="tabular-nums">{mm.morale}</span></div>
          <div className="text-xs text-gold font-bold tabular-nums">GH₵{rate.toLocaleString()}</div>
        </div>
      </div>
      <Bar pct={mm.morale} color={mm.barColor} testid="sheet-morale-bar" />
      <div className="mt-4 space-y-2">
        <div className="text-xs font-black uppercase tracking-wider text-zinc-400">Wage</div>
        <div className="grid grid-cols-3 gap-2">
          {PAY_TIERS.map((pt) => {
            const active = tier === pt.id;
            return (
              <button
                key={pt.id}
                type="button"
                onClick={() => setTier(pt.id)}
                data-testid={`pay-tier-${pt.id}`}
                className={`btn-press flex items-center justify-between p-2.5 rounded border text-left transition-all ${active ? "border-gold bg-gold/15 text-gold" : `bg-zinc-900 hover:border-zinc-500 ${pt.cls}`}`}
              >
                <span className="text-xs font-black uppercase">{pt.label}</span>
                <span className="text-xs font-mono font-black">{pt.effect}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-zinc-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-black uppercase tracking-wider text-zinc-400">Bonus</div>
          {onBonusCooldown && (
            <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-amber-400 tabular-nums">
              <Clock className="h-3.5 w-3.5" />
              <span>{dur(bonusCooldownLeft)}</span>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="gold" disabled={!canDirtyBonus || mm.morale >= 100} onClick={() => giveBonus("dirty")} className="text-xs py-2.5 tabular-nums" data-testid="bonus-dirty-btn" >
            {onBonusCooldown ? dur(bonusCooldownLeft) : "GH₵10,000"}
          </Btn>
          <Btn variant="green" disabled={!canCleanBonus || mm.morale >= 100} onClick={() => giveBonus("clean")} className="text-xs py-2.5 tabular-nums" data-testid="bonus-clean-btn" >
            {onBonusCooldown ? dur(bonusCooldownLeft) : "GH₵4,000"}
          </Btn>
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-zinc-800 space-y-2">
        {(() => {
          const insp = Math.max(0, Math.min(100, Math.round(live.inspiration ?? 60)));
          const sparkCdLeft = Math.max(0, Math.ceil((live.spark_cd_until || 0) - now));
          const onSparkCd = sparkCdLeft > 0;
          return (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-emerald-400" /><span className="tabular-nums">{insp}</span></div>
                {onSparkCd && (
                  <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-amber-400 tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{dur(sparkCdLeft)}</span>
                  </div>
                )}
              </div>
              <Bar pct={insp} color="green" />
              <Btn
                variant="gold"
                disabled={onSparkCd}
                onClick={() => {
                  act("spark_crew_inspiration", { cid: live.id }, {
                    onResult: (result) => {toast.success(result?.request ? `${live.name}: "${result.request.title}"` : `${live.name} inspired!`);},
                  });
                }}
                className="w-full text-xs py-2.5 font-black uppercase"
                data-testid="crew-spark-inspiration-btn"
              >
                <Zap className="h-3.5 w-3.5 mr-1" />
                {onSparkCd ? dur(sparkCdLeft) : "Pep Talk"}
              </Btn>
            </>
          );
        })()}
      </div>
    </Sheet>
  );
}
function AgencyShop() {
  const p = useGame((s) => s.player);
  const d = useGame((s) => s.derived);
  const act = useGame((s) => s.act);
  const config = useGame((s) => s.config);
  const [selectedItem, setSelectedItem] = useState(null);
  const [archFilter, setArchFilter] = useState("all");
  const agencyRecruits = d.store?.agency || [];
  const ownCrewCount = (p.crew || []).filter((c) => !c.merc).length;
  const quartersFull = ownCrewCount >= (d.crew_cap || 9);
  const filteredRecruits = useMemo(() => {if (archFilter === "all") return agencyRecruits; return agencyRecruits.filter((c) => c.arch === archFilter);}, [agencyRecruits, archFilter]);
  return (
    <div className="space-y-4" data-testid="agency-shop">
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-surface border border-zinc-700 p-3 rounded-[6px]">
        <div className="min-w-0">
          <h3 className="font-display text-base sm:text-lg uppercase text-zinc-100 font-black leading-none flex items-center gap-1.5"><UserPlus className="h-4 w-4 text-gold shrink-0" /><span>Agency</span></h3>
          <div className="flex items-center gap-2.5 text-xs font-mono text-zinc-400 mt-1 tabular-nums">
            <span className="inline-flex items-center gap-1 font-bold text-zinc-200"> <Coins className="h-3.5 w-3.5 text-gold" /> {cedi(d.crew_daily_payroll || 0)}/d </span>
            <span className={`inline-flex items-center gap-1 font-bold ${quartersFull ? "text-gold" : "text-zinc-200"}`}><Users className="h-3.5 w-3.5 text-sky-400" />{ownCrewCount}/{d.crew_cap}</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setArchFilter("all")}
            title="All Recruits"
            aria-label="All Recruits"
            className={`btn-press h-8 px-2.5 rounded-[4px] border transition-colors inline-flex items-center justify-center gap-1 ${
              archFilter === "all" ? "border-gold bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-gold/60"
            }`}
          >
            <Users className="h-4 w-4 shrink-0" />
          </button>
          {["enforcer", "driver", "hacker", "infiltrator"].map((arch) => {
            const active = archFilter === arch;
            return (
              <button
                key={arch}
                type="button"
                onClick={() => setArchFilter(arch)}
                title={arch.charAt(0).toUpperCase() + arch.slice(1)}
                aria-label={arch}
                className={`btn-press h-8 w-8 rounded-[4px] border transition-colors inline-flex items-center justify-center ${
                  active ? "border-gold bg-surface2" : "border-zinc-700 bg-zinc-900 opacity-75 hover:opacity-100"
                }`}
              >
                <CrewTypeIcon role={arch} size="sm" />
              </button>
            );
          })}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredRecruits.map((c) => {
          const cost = c.elite ? c.clean_price : c.price;
          const isClean = !!c.elite;
          const canAfford = isClean ? big(p.clean) >= big(cost) : big(p.dirty) >= big(cost);
          return (
            <CrewCard key={c.id} c={c}>
              <div className="mt-3 pt-2.5 border-t border-zinc-800/80 flex items-center gap-2">
                <Btn variant="zinc" className="w-10 h-9 p-0 justify-center shrink-0" title="Inspect Recruit" aria-label="Inspect Recruit" onClick={() => setSelectedItem(c)} > <Eye className="h-4 w-4" /> </Btn>
                <Btn
                  variant={c.elite ? "green" : "gold"}
                  className="flex-1 h-9 text-xs"
                  onClick={() => {const hiredName = c.name; act("store_buy", { store: "agency", id: c.id }, {onResult: () => {toast.success(`Recruited ${hiredName}!`);},});}}
                  disabled={!!c.hired || !canAfford || quartersFull}
                  title={quartersFull ? `Quarters Full (${ownCrewCount}/${d.crew_cap})` : undefined}
                >
                  {c.hired ? (<CheckCircle2 className="h-4 w-4" />) : quartersFull ? (<span>Full</span>) : (<> <UserPlus className="h-3.5 w-3.5 shrink-0" /> <span>{cedi(cost)}</span> </>)}
                </Btn>
              </div>
            </CrewCard>
          );
        })}
        {filteredRecruits.length === 0 && (
          <div className="col-span-full p-8 text-center text-zinc-500 italic border border-dashed border-zinc-800 rounded">
            No agency recruits available for the selected archetype right now. Check back at the next 12h agency rotation.
          </div>
        )}
      </div>
      <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <DialogContent className="max-w-md max-h-[88vh] overflow-y-auto bg-surface border border-zinc-700 rounded-[6px] text-zinc-100 p-4 pt-5">
          {selectedItem &&
            (() => {
              const cost = selectedItem.elite ? selectedItem.clean_price : selectedItem.price;
              const isClean = !!selectedItem.elite;
              const canAfford = isClean ? big(p.clean) >= big(cost) : big(p.dirty) >= big(cost);
              const previewCrew = { ...selectedItem, lvl: 1 };
              const dossier = buildCrewDossier(previewCrew, p, config);
              const stats = selectedItem.stats || {};
              const PerkIcon = dossier.heroPerk ? METRIC_ICON_MAP[dossier.heroPerk.icon] || Crown : Crown;
              return (
                <div className="space-y-3">
                  <DialogHeader className="text-left">
                    <div className="flex items-center gap-3 pr-6">
                      <Portrait crew={previewCrew} player={p} config={config} gender={selectedItem.look?.gender || selectedItem.gender} size={52} className="border border-zinc-700 rounded-[5px] bg-zinc-900 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <DialogTitle className="font-display text-lg uppercase font-black tracking-tight text-gold truncate">{selectedItem.name}</DialogTitle>
                          <span className="font-mono text-[10px] font-black uppercase text-gold shrink-0 tabular-nums">{dossier.standing.tier} · {dossier.standing.perkMult}×</span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-zinc-400">
                          <span className="inline-flex items-center gap-1 text-zinc-200 font-bold"><CrewTypeIcon role={selectedItem.arch} size="xs" /><span>LV 1</span></span>
                          {selectedItem.elite && (
                            <span title="Elite Specialist" className="inline-flex items-center gap-0.5 text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-600 text-white" >
                              <Sparkles className="h-2.5 w-2.5" />
                              <span>ELITE</span>
                            </span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-amber-300 font-semibold truncate"><MapPin className="h-3 w-3 shrink-0" /><span className="truncate">{dossier.origin}</span></span>
                        </div>
                      </div>
                    </div>
                    <DialogDescription className="space-y-3 pt-2 text-left" asChild>
                      <div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[
                            { key: "muscle", icon: Dumbbell, val: stats.muscle || 5, cls: "text-rose-400" },
                            { key: "wheels", icon: Car, val: stats.wheels || 5, cls: "text-sky-400" },
                            { key: "brains", icon: Brain, val: stats.brains || 5, cls: "text-violet-400" },
                            { key: "stealth", icon: Glasses, val: stats.stealth || 5, cls: "text-emerald-400" },
                          ].map((st) => {
                            const StIcon = st.icon;
                            return (
                              <div key={st.key} title={st.key.toUpperCase()} className="flex flex-col items-center justify-center rounded-[5px] border border-zinc-800 bg-zinc-950/75 py-1.5 px-1" >
                                <StIcon className={`h-3.5 w-3.5 ${st.cls}`} />
                                <span className="mt-0.5 font-mono text-xs font-black text-zinc-100 tabular-nums">{st.val}</span>
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-2.5 flex items-start gap-2 rounded-[5px] border border-zinc-800/90 bg-zinc-950/65 px-2.5 py-2">
                          <BookOpen className="h-3.5 w-3.5 text-gold shrink-0 mt-0.5" />
                          <p className="text-[11px] text-zinc-300 italic leading-snug">"{dossier.bio}"</p>
                        </div>
                        {dossier.heroPerk && (
                          <div className="mt-2.5 rounded-[6px] border border-gold/45 bg-amber-950/20 p-2.5 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <div className="h-6 w-6 rounded-[4px] border border-gold/50 bg-gold/15 flex items-center justify-center shrink-0"><PerkIcon className="h-3.5 w-3.5 text-gold" /></div>
                                <span className="text-xs font-black text-gold truncate">{dossier.heroPerk.name}</span>
                              </div>
                              <span className="font-mono text-[9.5px] font-black uppercase text-emerald-400 shrink-0 tabular-nums">Scales 1×→2×</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gold/20 pt-1.5">
                              <span className="inline-flex items-center gap-1 text-[9.5px] font-mono font-bold uppercase text-zinc-400"><Crown className="h-3 w-3 text-gold" /><span>Core</span></span>
                              {dossier.heroPerk.coreTokens.map((tk, ti) => (<MetricToken key={`ac-${ti}`} token={tk} />))}
                            </div>
                            {dossier.heroPerk.specialistTokens.length > 0 && (
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span className="inline-flex items-center gap-1 text-[9.5px] font-mono font-bold uppercase text-zinc-400"><Building2 className="h-3 w-3 text-sky-400" /><span>Post</span></span>
                                {dossier.heroPerk.specialistTokens.map((tk, ti) => (<MetricToken key={`as-${ti}`} token={tk} />))}
                              </div>
                            )}
                          </div>
                        )}
                        <div className="mt-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] font-mono font-bold text-zinc-400">
                            <span>Backstory Traits ({dossier.allTraits.length})</span>
                            <span className="tabular-nums">
                              <span className="text-emerald-400">+{dossier.netPositiveCount}</span>
                              {dossier.netNegativeCount > 0 && (<span className="text-rose-400 ml-1.5">−{dossier.netNegativeCount}</span>)}
                            </span>
                          </div>
                          <div className="divide-y divide-zinc-800/80 rounded-[6px] border border-zinc-800 bg-zinc-950/55">
                            {dossier.allTraits.map((tr, idx) => {
                              const Icon = tr.kind === "trait" ? TRAIT_ICON_MAP[tr.id] || Sparkles : tr.kind === "strength" ? Sparkles : tr.kind === "lived" ? BookOpen : AlertTriangle;
                              const iconTone = !tr.unlocked
                                ? "text-zinc-500 border-zinc-800 bg-zinc-900/60"
                                : tr.kind === "lived"
                                ? tr.polarity === "mixed" ? "text-amber-300 border-amber-500/40 bg-amber-950/40" : "text-sky-300 border-sky-500/35 bg-sky-950/35"
                                : tr.polarity === "mixed"
                                ? "text-amber-300 border-amber-500/40 bg-amber-950/40"
                                : tr.polarity === "positive" ? "text-emerald-400 border-emerald-500/35 bg-emerald-950/35" : "text-rose-400 border-rose-500/35 bg-rose-950/35";
                              return (
                                <div key={`${tr.id}-${idx}`} className={`flex items-start gap-2.5 p-2 ${!tr.unlocked ? "opacity-60" : ""}`} >
                                  <div className={`h-7 w-7 rounded-[5px] border flex items-center justify-center shrink-0 mt-0.5 ${iconTone}`} title={tr.engineName} >
                                    {tr.unlocked ? <Icon className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                                  </div>
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[11.5px] font-bold text-zinc-100 leading-tight truncate">{tr.storyTitle}</span>
                                      <span className="font-mono text-[9.5px] font-bold text-zinc-500 shrink-0 tabular-nums">
                                        {!tr.unlocked ? `R${tr.reqRank}` : tr.rehabbable ? "Rehab" : tr.kind === "lived" ? "Past" : tr.engineName}
                                      </span>
                                    </div>
                                    <p className="text-[10.5px] text-zinc-400 leading-snug">{tr.backstory}</p>
                                    {tr.tokens?.length > 0 && (
                                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5"> {tr.tokens.map((tk, ti) => (<MetricToken key={`rt-${idx}-${ti}`} token={tk} />))} </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex items-center justify-between border-t border-zinc-800 pt-2.5">
                    <div className="text-xs font-mono text-zinc-300">Fee:{" "}<span className={isClean ? "text-kgreen font-bold" : "text-gold font-bold"}>{cedi(cost)} {isClean ? "clean" : "dirty"}</span></div>
                    <div className="text-xs text-zinc-400 font-mono uppercase"> Wage: {cedi(selectedItem.daily_rate || 0)}/d </div>
                  </div>
                  <DialogFooter className="gap-2">
                    <Btn variant="ghost" onClick={() => setSelectedItem(null)}> Cancel </Btn>
                    <Btn
                      variant={isClean ? "green" : "gold"}
                      disabled={!canAfford || quartersFull}
                      onClick={() => {
                        const hiredName = selectedItem.name;
                        const hiredId = selectedItem.id;
                        setSelectedItem(null);
                        act("store_buy", { store: "agency", id: hiredId }, {onResult: () => {toast.success(`Recruited ${hiredName}!`);},});
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        <Plus className="h-4 w-4" />
                        <span>{quartersFull ? `Quarters Full (${ownCrewCount}/${d.crew_cap})` : isClean ? "Hire Elite Operative" : "Hire Recruit"}</span>
                      </div>
                    </Btn>
                  </DialogFooter>
                </div>
              );
            })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
export function CrewStationSheet({ c: rawCrew, onClose }) {
  const { p, config, act, openMore } = useGame(useShallow((s) => ({ p: s.player, config: s.config, act: s.act, openMore: s.openMore })));
  const now = useNow();
  const c = (p?.crew || []).find((x) => x.id === rawCrew?.id) || rawCrew;
  const isInjured = Boolean(c.injury || (c.injured_until && c.injured_until > now));
  const isKidnapped = c.status === "kidnapped";
  const isImprisoned = c.status === "prison_nsawam";
  const isKia = c.status === "kia";
  const missionLocked = Boolean(c.assign && (c.assign.startsWith("heist") || c.assign.startsWith("listed") || c.assign.startsWith("build:") || c.assign.startsWith("trafficking:") || c.assign.startsWith("project:")));
  const dutyBlocked = isInjured || isKidnapped || isImprisoned || isKia || missionLocked;
  const isEnforcer = String(c.arch || "").toLowerCase() === "enforcer";
  const handleStation = (stationType, targetId, slot) => {
    if (stationType === "defense" && !isEnforcer) {
      toast.error("Only Enforcers can be assigned to defend the compound.");
      return;
    }
    if (dutyBlocked && (stationType !== "reserve" || missionLocked)) {
      toast.error(isKia ? `${c.name} is KIA.` : isImprisoned ? `${c.name} is in Nsawam Prison.` : isInjured ? `${c.name} is recovering and cannot take a station.` : isKidnapped ? `${c.name} is kidnapped.` : `${c.name} is on an active operation.`);
      return;
    }
    act("station_crew", {cid: c.id, station_type: stationType, target_id: targetId, slot,}, {onResult: () => {toast.success(`Station updated for ${c.name}!`); onClose();}});
  };
  const isDefending = c.assign === "defense";
  const plots = (p.player_plots || []).filter((pl) => pl.isUnlocked);
  const activePlots = plots.filter((pl) => pl.hustleID && !pl.building);
  const activeFrontKeys = Object.keys(p.fronts || {}).filter((fid) => (p.fronts[fid] || 0) > 0);
  const activeFronts = activeFrontKeys.map((fid) => FRONT_MAP[fid]).filter(Boolean);
  const builtFacKeys = Object.keys(p.facilities || {}).filter((fid) => (p.facilities[fid] || 0) > 0);
  const builtFacilities = builtFacKeys.map((fid) => MANSION_FACILITIES[fid]).filter(Boolean);
  const st = statusOf(c, now, config, p);
  return (
    <Sheet open onClose={onClose} testid="crew-station-sheet">
      <div className="border-b-2 border-[#16181D]/30 dark:border-zinc-800 pb-3">
        <div className="text-[10px] font-black uppercase tracking-wider text-gold flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /><span>Syndicate Duty Stationing</span></div>
        <h3 className="font-display text-xl uppercase text-zinc-100 font-black leading-tight mt-0.5">Station Operative: {c.name}</h3>
        <div className="text-xs text-zinc-400 font-mono mt-1 flex items-center gap-2">
          <CrewTypeIcon role={c.arch} size="xs" inspect />
          <span className="text-gold font-bold">LV {c.lvl}</span>
          <span>·</span>
          <span className={dutyBlocked ? "text-blood font-black" : c.assign ? "text-amber-400 font-bold" : "text-emerald-400 font-bold"}>{c.assign ? `Busy · ${st.label}` : st.label}</span>
        </div>
      </div>
      {dutyBlocked && (
        <div className="mt-3 rounded-[4px] border border-blood/60 bg-blood/15 p-3 flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-blood">
            {isInjured ? `${c.name} is recovering (${dur(Math.max(0, (c.injured_until || 0) - now))} left) and cannot be stationed until treated.` : `${c.name} is currently kidnapped and unavailable for duty.`}
          </div>
          {isInjured && (<Btn variant="red" className="shrink-0 text-[10px] px-2.5 py-1.5" onClick={() => {onClose(); openMore("medical");}} > <HeartPulse className="h-3.5 w-3.5" /> <span>Clinic</span> </Btn>)}
        </div>
      )}
      <div className="mt-4 space-y-4 max-h-[60vh] overflow-y-auto pr-1">
        <div className={`p-3 rounded-[5px] border transition-colors ${isDefending ? "border-gold bg-gold/10" : !isEnforcer ? "border-zinc-800 bg-surface/60 opacity-75" : "border-zinc-700 bg-surface"}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="h-8 w-8 rounded-[4px] border border-gold/40 bg-gold/12 flex items-center justify-center shrink-0 mt-0.5"><Shield className="h-4 w-4 text-gold" /></div>
              <div>
                <div className="font-display text-sm uppercase text-zinc-100 font-black flex flex-wrap items-center gap-1.5">
                  <span>Compound Perimeter Defense</span>
                  <span className="text-[9px] bg-zinc-800 text-amber-300 border border-amber-500/35 px-1.5 py-0.5 rounded-[3px] font-mono font-bold">ENFORCERS ONLY</span>
                  {isDefending && <span className="text-[9px] bg-gold/20 text-gold px-1.5 py-0.5 rounded-[3px] font-mono font-bold">ACTIVE</span>}
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5">
                  {isEnforcer
                    ? `Station ${c.name} on wall defense duty. Adds muscle & weapon power to base defense against rival raids and gang incursions.`
                    : `Only Enforcers can be assigned to compound perimeter defense. Assign ${c.name} to a Front, Hustle, or Facility instead.`}
                </div>
              </div>
            </div>
            <Btn variant={isDefending || !isEnforcer ? "zinc" : "gold"} className="shrink-0 text-xs py-1.5 px-3" disabled={dutyBlocked || isDefending || !isEnforcer} onClick={() => handleStation("defense")} >
              {isDefending ? "Defending" : !isEnforcer ? "Enforcers Only" : "Assign Defense"}
            </Btn>
          </div>
        </div>
        <div>
          <div className="text-[10px] font-black uppercase tracking-wider text-kgreen mb-1.5 flex items-center gap-1.5">
            <Store className="h-3.5 w-3.5" />
            <span>Commercial Front Businesses ({activeFronts.length})</span>
          </div>
          {activeFronts.length === 0 ? (
            <div className="p-3 text-xs text-zinc-400 border border-dashed border-zinc-700 rounded-[4px]">No commercial fronts built yet. Build Fronts in Hustle to assign laundering managers!</div>
          ) : (
            <div className="space-y-1.5">
              {activeFronts.map((f) => {
                const currentMgrId = p.front_assign?.[f.id];
                const currentMgr = currentMgrId ? p.crew.find((cr) => cr.id === currentMgrId) : null;
                const isAssignedHere = currentMgrId === c.id;
                const isSpecialty = c.specialty_biz === f.id;
                return (
                  <div key={f.id} className={`p-2.5 rounded-[4px] border flex items-center justify-between gap-2 ${isAssignedHere ? "border-kgreen bg-kgreen/15" : "border-zinc-700 bg-surface"}`} >
                    <div className="min-w-0">
                      <div className="font-display text-xs uppercase text-zinc-200 font-black flex items-center gap-1.5">
                        <span>{f.name}</span>
                        {isSpecialty && <span className="text-[9px] text-gold font-mono font-bold border border-gold/40 px-1 py-0.5 rounded-[3px]">SPECIALTY</span>}
                        {isAssignedHere && <span className="text-[9px] text-kgreen font-mono font-bold bg-kgreen/25 px-1 py-0.5 rounded-[3px]">ASSIGNED</span>}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">
                        {currentMgr ? (<span>Manager: <b>{currentMgr.name}</b> {currentMgr.id === c.id ? "(Self)" : ""}</span>) : (<span className="text-zinc-500 italic">No manager stationed</span>)}
                      </div>
                    </div>
                    <Btn variant={isAssignedHere ? "zinc" : "green"} className="shrink-0 text-xs py-1 px-2.5" disabled={dutyBlocked || isAssignedHere} onClick={() => handleStation("front", f.id)} >
                      {isAssignedHere ? "Managing" : "Assign Manager"}
                    </Btn>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div>
          <div className="text-[10px] font-black uppercase tracking-wider text-sky-400 mb-1.5 flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5" /><span>Built Hustle Plots ({activePlots.length})</span></div>
          {activePlots.length === 0 ? (
            <div className="p-3 text-xs text-zinc-400 border border-dashed border-zinc-700 rounded-[4px]">
              {plots.length === 0 ? "No land plots unlocked. Unlock plots in Hustle to station hustle managers!" : "No finished side hustles on unlocked plots yet. Build a hustle first."}
            </div>
          ) : (
            <div className="space-y-1.5">
              {activePlots.map((pl) => {
                const mgrIds = p.plot_hustle_managers?.[pl.plotID] || [];
                const isAssignedHere = mgrIds.includes(c.id);
                const hName = HUSTLE_MAP[pl.hustleID]?.name || pl.hustleID;
                return (
                  <div key={pl.plotID} className={`p-2.5 rounded-[4px] border flex items-center justify-between gap-2 ${isAssignedHere ? "border-sky-500/60 bg-sky-950/20" : "border-zinc-700 bg-surface"}`} >
                    <div className="min-w-0">
                      <div className="font-display text-xs uppercase text-zinc-200 font-black flex items-center gap-1.5">
                        <span>Plot {pl.plotID + 1}: {hName}</span>
                        {isAssignedHere && <span className="text-[9px] text-sky-300 font-mono font-bold bg-sky-950/60 px-1 py-0.5 rounded-[3px]">ASSIGNED</span>}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">
                        {mgrIds.length > 0 ? (
                          <span>Managers ({mgrIds.length}/3): {mgrIds.map((id) => p.crew.find((cr) => cr.id === id)?.name.split(" ")[0]).filter(Boolean).join(", ")}</span>
                        ) : (
                          <span className="text-zinc-500 italic">No managers (0/3 slots)</span>
                        )}
                        <span className="text-gold ml-1">· +10% cash rate</span>
                      </div>
                    </div>
                    <Btn variant={isAssignedHere ? "zinc" : "ghost"} className="shrink-0 text-xs py-1 px-2.5" disabled={dutyBlocked || isAssignedHere} onClick={() => handleStation("hustle", pl.plotID)} >
                      {isAssignedHere ? "Stationed" : mgrIds.length >= 3 ? "Replace Slot 1" : "Assign to Plot"}
                    </Btn>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div>
          <div className="text-[10px] font-black uppercase tracking-wider text-purple-400 mb-1.5 flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5" />
            <span>Compound Facilities ({builtFacilities.length} Built)</span>
          </div>
          {builtFacilities.length === 0 ? (
            <div className="p-3 text-xs text-zinc-400 border border-dashed border-zinc-700 rounded-[4px]">No compound facilities built yet. Construct Infirmary, Armoury, or Walls in Compound Ops!</div>
          ) : (
            <div className="space-y-1.5">
              {builtFacilities.map((fac) => {
                const assignedIds = p.facility_assign?.[fac.id] || [];
                const isAssignedHere = assignedIds.includes(c.id);
                const isSynergy = facilityArchMatch(fac, c.arch);
                const facLvl = p.facilities[fac.id] || 1;
                const maxSlots = facLvl >= 2 ? 2 : 1;
                return (
                  <div key={fac.id} className={`p-2.5 rounded-[4px] border flex items-center justify-between gap-2 ${isAssignedHere ? "border-purple-500/60 bg-purple-950/20" : "border-zinc-700 bg-surface"}`} >
                    <div className="min-w-0">
                      <div className="font-display text-xs uppercase text-zinc-200 font-black flex items-center gap-1.5">
                        <span>{fac.name}</span>
                        {isSynergy && <span className="text-[9px] text-purple-300 font-mono font-bold border border-purple-600 px-1 py-0.2 rounded">★ SPECIALIST MATCH</span>}
                        {isAssignedHere && <span className="text-[9px] text-purple-300 font-mono font-bold bg-purple-950/60 px-1 py-0.2 rounded">STATIONED</span>}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">Stationed ({assignedIds.length}/{maxSlots}) · {fac.station_role}</div>
                    </div>
                    <Btn variant={isAssignedHere ? "zinc" : "ghost"} className="shrink-0 text-xs py-1 px-2.5" disabled={dutyBlocked || isAssignedHere} onClick={() => handleStation("facility", fac.id)} >
                      {isAssignedHere ? "Stationed" : assignedIds.length >= maxSlots ? "Replace Slot 1" : "Station"}
                    </Btn>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {c.assign && !missionLocked && (
          <div className="pt-2 border-t border-zinc-800/40">
            <Btn variant="zinc" className="w-full py-2 text-xs font-bold uppercase tracking-wider" onClick={() => handleStation("reserve")} > Relieve {c.name} to Reserve Roster (Standby) </Btn>
          </div>
        )}
      </div>
    </Sheet>
  );
}
export default function Crew() {
  const { p, d, config, act } = useGame(useShallow((s) => ({ p: s.player, d: s.derived, config: s.config, act: s.act })));
  const now = useNow();
  const { confirmAction } = useConfirm();
  const [crewTab, setCrewTab] = useState("roster");
  const [renting, setRenting] = useState(null);
  const [training, setTraining] = useState(null);
  const [payCrew, setPayCrew] = useState(null);
  const [stationCrew, setStationCrew] = useState(null);
  const [loadoutCrew, setLoadoutCrew] = useState(null);
  const [loadoutSlot, setLoadoutSlot] = useState("primary");
  const [search, setSearch] = useState("");
  const [dutyFilter, setDutyFilter] = useState("all");
  const [sortBy, setSortBy] = useState("level");
  const rosterCrew = p.crew || [];
  const agencyRecruits = d.store?.agency || [];
  const activeHeistAssignMap = useMemo(() => {
    const map = new Map();
    (p.heists || []).forEach((h) => {
      const hid = h?.tpl || h?.id || "op";
      if (Array.isArray(h?.crew)) {h.crew.forEach((cid) => cid && map.set(cid, `heist:${hid}`));}
      if (h?.sel && typeof h.sel === "object") {Object.values(h.sel).forEach((cid) => cid && map.set(cid, `heist:${hid}`));}
    });
    return map;
  }, [p.heists]);
  const { totalPwr, totalDef, readyCount, defenseCount, stationedCount, mercCount, ownCrewCount } = useMemo(() => {
    let pwr = 0;
    let def = 0;
    let ready = 0;
    let defending = 0;
    let stationed = 0;
    let mercs = 0;
    let own = 0;
    rosterCrew.forEach((c) => {
      const isExpiredMerc = Boolean(c.merc && c.merc_until && now >= c.merc_until);
      const isOut = Boolean(c.injury || (c.injured_until && c.injured_until > now) || c.status === "kidnapped" || c.status === "prison_nsawam" || c.status === "kia" || isExpiredMerc);
      const effectiveAssign = c.assign || activeHeistAssignMap.get(c.id) || null;
      const combatActive = !isOut && (!effectiveAssign || effectiveAssign === "defense");
      if (combatActive) {
        const stats = c.stats || {};
        const rawStatSum = Object.values(stats).reduce((a, b) => a + (Number(b) || 0), 0);
        const wPow = p ? loadoutPower(p, c.loadout, c) : 0;
        const cDefGear = p ? loadoutDefense(p, c.loadout, c) : 0;
        const foundryBonus = 1 + (p?.workshop?.up?.foundry || p?.workshop?.up?.weapon_quality || 0) * 0.05;
        const cPwr = Math.round((Math.round((rawStatSum + (c.lvl || 1) * 2 + wPow) * traitAtkMult(c)) + ((p?.boss_perks?.commander || 0) * 4)) * foundryBonus);
        const defMoraleMult = (c.morale ?? 85) < 40 ? 0.75 : (c.morale ?? 85) >= 80 ? 1.2 : 1.0;
        const effMuscle = p ? crewStat(c, "muscle", p) : (stats.muscle || 5);
        const defMultFactor = effectiveAssign === "defense" ? 3 : 2;
        const cDef = Math.floor((effMuscle * defMultFactor + (c.lvl || 1) * defMultFactor + cDefGear) * defMoraleMult * traitDefMult(c));
        pwr += cPwr;
        def += cDef;
      }
      if (c.merc) mercs++; else own++;
      if (!effectiveAssign && !isOut && (c.morale ?? 85) >= 30) ready++;
      if (effectiveAssign === "defense") defending++;
      if (effectiveAssign && effectiveAssign !== "defense") stationed++;
    });
    return { totalPwr: pwr, totalDef: def, readyCount: ready, defenseCount: defending, stationedCount: stationed, mercCount: mercs, ownCrewCount: own };
  }, [rosterCrew, activeHeistAssignMap, p, now]);
  const filteredAndSortedCrew = useMemo(() => {
    const foundryBonus = 1 + (p?.workshop?.up?.foundry || p?.workshop?.up?.weapon_quality || 0) * 0.05;
    const pwrScore = (c) => {
      const rawStatSum = Object.values(c.stats || {}).reduce((x, y) => x + (Number(y) || 0), 0);
      const wPow = p ? loadoutPower(p, c.loadout, c) : 0;
      return Math.round((Math.round((rawStatSum + (c.lvl || 1) * 2 + wPow) * traitAtkMult(c)) + ((p?.boss_perks?.commander || 0) * 4)) * foundryBonus);
    };
    const defScore = (c) => {
      const effectiveAssign = c.assign || activeHeistAssignMap.get(c.id) || null;
      const cDefGear = p ? loadoutDefense(p, c.loadout, c) : 0;
      const effMuscle = p ? crewStat(c, "muscle", p) : (c.stats?.muscle || 5);
      const defMoraleMult = (c.morale ?? 85) < 40 ? 0.75 : (c.morale ?? 85) >= 80 ? 1.2 : 1.0;
      const defMultFactor = effectiveAssign === "defense" ? 3 : 2;
      return Math.floor((effMuscle * defMultFactor + (c.lvl || 1) * defMultFactor + cDefGear) * defMoraleMult * traitDefMult(c));
    };
    return rosterCrew
      .filter((c) => {
        if (search.trim()) {
          const q = search.toLowerCase();
          const matchesName = c.name?.toLowerCase().includes(q);
          const matchesArch = c.arch?.toLowerCase().includes(q);
          if (!matchesName && !matchesArch) return false;
        }
        const effectiveAssign = c.assign || activeHeistAssignMap.get(c.id) || null;
        const isExpiredMerc = Boolean(c.merc && c.merc_until && now >= c.merc_until);
        const isOut = Boolean(c.injury || (c.injured_until && c.injured_until > now) || c.status === "kidnapped" || c.status === "prison_nsawam" || c.status === "kia" || isExpiredMerc);
        if (dutyFilter === "ready") return !effectiveAssign && !isOut && (c.morale ?? 85) >= 30;
        if (dutyFilter === "defense") return effectiveAssign === "defense";
        if (dutyFilter === "stationed") return Boolean(effectiveAssign && effectiveAssign !== "defense");
        if (dutyFilter === "merc") return Boolean(c.merc);
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "level") return (b.lvl || 1) - (a.lvl || 1);
        if (sortBy === "morale") return (a.morale ?? 85) - (b.morale ?? 85);
        if (sortBy === "wage") return calcEffectiveDailyRate(b) - calcEffectiveDailyRate(a);
        if (sortBy === "power") return pwrScore(b) - pwrScore(a);
        if (sortBy === "defense") return defScore(b) - defScore(a);
        return 0;
      });
  }, [rosterCrew, activeHeistAssignMap, search, dutyFilter, sortBy, now, p]);
  const handleInspectLoadout = (crewMember) => {setLoadoutCrew(crewMember); setLoadoutSlot("primary");};
  const handlePickSlot = (crewMember, slotId) => {setLoadoutCrew(crewMember); setLoadoutSlot(slotId);};
  return (
    <div className="w-full max-w-full space-y-2 pb-12" data-testid="crew-tab">
      <div className="flex items-center gap-1.5">
        <div className="grid grid-cols-4 flex-1 items-center gap-1 bg-zinc-900 border border-zinc-800 p-1 rounded-[6px] min-w-0">
          <button
            type="button"
            onClick={() => setCrewTab("roster")}
            title={`Active Roster (${ownCrewCount}/${d.crew_cap})`}
            aria-label={`Roster (${ownCrewCount}/${d.crew_cap})`}
            className={`btn-press h-8 justify-center px-1.5 sm:px-2.5 text-[10.5px] font-black uppercase rounded-[4px] flex items-center gap-1.5 min-w-0 transition-colors ${
              crewTab === "roster" ? "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "text-zinc-400 hover:text-zinc-200 hover:bg-surface2"
            }`}
            data-testid="crew-subtab-roster"
          >
            <Users className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline truncate">Roster</span>
            <span className={`font-mono text-[10px] font-black tabular-nums ${crewTab === "roster" ? "text-white dark:text-[#0E1117]" : "text-zinc-400"}`}>
              {ownCrewCount}/{d.crew_cap}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setCrewTab("agency")}
            title={`Recruitment Agency (${agencyRecruits.length})`}
            aria-label={`Agency (${agencyRecruits.length})`}
            className={`btn-press h-8 justify-center px-1.5 sm:px-2.5 text-[10.5px] font-black uppercase rounded-[4px] flex items-center gap-1.5 min-w-0 transition-colors ${
              crewTab === "agency" ? "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "text-zinc-400 hover:text-zinc-200 hover:bg-surface2"
            }`}
            data-testid="crew-subtab-agency"
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline truncate">Agency</span>
            {agencyRecruits.length > 0 && (
              <span className={`font-mono text-[10px] font-black tabular-nums ${crewTab === "agency" ? "text-white dark:text-[#0E1117]" : "text-gold"}`}>
                {agencyRecruits.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCrewTab("merchant")}
            title={`Mercenary Market${mercCount > 0 ? ` (${mercCount} active)` : ""}`}
            aria-label={`Mercenaries${mercCount > 0 ? ` (${mercCount})` : ""}`}
            className={`btn-press h-8 justify-center px-1.5 sm:px-2.5 text-[10.5px] font-black uppercase rounded-[4px] flex items-center gap-1.5 min-w-0 transition-colors ${
              crewTab === "merchant" ? "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "text-zinc-400 hover:text-zinc-200 hover:bg-surface2"
            }`}
            data-testid="crew-subtab-merchant"
          >
            <Handshake className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline truncate">Mercs</span>
            {mercCount > 0 && (
              <span className={`font-mono text-[10px] font-black tabular-nums ${crewTab === "merchant" ? "text-white dark:text-[#0E1117]" : "text-sky-300"}`}>
                {mercCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCrewTab("inventory")}
            title="Armory & Fits Inventory"
            aria-label="Armory"
            className={`btn-press h-8 justify-center px-1.5 sm:px-2.5 text-[10.5px] font-black uppercase rounded-[4px] flex items-center gap-1.5 min-w-0 transition-colors ${
              crewTab === "inventory" ? "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "text-zinc-400 hover:text-zinc-200 hover:bg-surface2"
            }`}
            data-testid="crew-subtab-inventory"
          >
            <Package className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline truncate">Armory</span>
          </button>
        </div>
        <div
          className={`inline-flex h-10 items-center justify-center gap-1 rounded-[6px] border px-2 font-mono text-[11px] font-black tabular-nums shrink-0 ${
            (p?.skill_points || 0) > 0
              ? "border-gold/60 bg-gold/15 text-gold"
              : "border-zinc-800 bg-zinc-900 text-zinc-400"
          }`}
          title="Skill Points: +1 Base Stat per SP"
          data-testid="crew-sp-balance"
        >
          <Dumbbell className="h-3.5 w-3.5 shrink-0" />
          <span>{p?.skill_points || 0}</span>
        </div>
      </div>
      {crewTab === "roster" && (
        <div className="space-y-2">
          <div className="grid grid-cols-4 divide-x divide-zinc-800/80 rounded-[6px] border border-zinc-800 bg-surface">
            <IconInspect
              className="w-full"
              title="Roster Capacity"
              subtitle={`${ownCrewCount} / ${d.crew_cap} Permanent${mercCount > 0 ? ` · +${mercCount} Merc` : ""}`}
              desc={`${readyCount} Ready · ${defenseCount} Defending · ${stationedCount} Stationed`}
            >
              <div className="w-full flex items-center justify-center gap-1.5 py-2 px-1 cursor-pointer hover:bg-zinc-800/40 transition-colors">
                <Users className="h-3.5 w-3.5 text-gold shrink-0" />
                <span className="font-mono text-xs font-black text-zinc-100 tabular-nums whitespace-nowrap">
                  {ownCrewCount}<span className="text-zinc-500 text-[10px]">/{d.crew_cap}</span>
                </span>
              </div>
            </IconInspect>
            <IconInspect className="w-full" title="Crew Combat Power" subtitle={`+${totalPwr.toLocaleString()} PWR`} desc="Total raid and heist strike power contributed by your active roster and equipped loadouts." >
              <div className="w-full flex items-center justify-center gap-1 py-2 px-1 cursor-pointer hover:bg-zinc-800/40 transition-colors">
                <Flame className="h-3.5 w-3.5 text-gold shrink-0" />
                <span className="font-mono text-xs font-black text-gold tabular-nums whitespace-nowrap">+{totalPwr.toLocaleString()}</span>
              </div>
            </IconInspect>
            <IconInspect className="w-full" title="Perimeter Defense" subtitle={`+${totalDef.toLocaleString()} DEF · ${defenseCount} Guarding`} desc="Compound armor shield contributed by operatives (only Enforcers can be assigned to Defense duty for 1.5x defense)." >
              <div className="w-full flex items-center justify-center gap-1 py-2 px-1 cursor-pointer hover:bg-zinc-800/40 transition-colors">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                <span className="font-mono text-xs font-black text-sky-300 tabular-nums whitespace-nowrap">+{totalDef.toLocaleString()}</span>
              </div>
            </IconInspect>
            <IconInspect
              className="w-full"
              title="Payroll"
              subtitle={`GH₵${(d.crew_daily_payroll || 0).toLocaleString()} · ${dur(d.next_payroll_in || 0)}`}
            >
              <div className="w-full flex items-center justify-center gap-1 py-2 px-1 cursor-pointer hover:bg-zinc-800/40 transition-colors">
                <Coins className="h-3.5 w-3.5 text-gold shrink-0" />
                <span className="font-mono text-xs font-black text-zinc-100 tabular-nums whitespace-nowrap">
                  {(d.crew_daily_payroll || 0) >= 1000 ? `${((d.crew_daily_payroll || 0) / 1000).toFixed(1)}K` : d.crew_daily_payroll || 0}
                </span>
              </div>
            </IconInspect>
          </div>
          <SquadSynergyBanner synergies={d?.crew_synergies || evaluateCrewSynergies(rosterCrew, now)} onRecruitClick={() => setCrewTab("agency")} />
          {(() => {
            const crewRequests = rosterCrew.filter((c) => !c.merc && !c.assign && c.active_request && c.active_request.expires_at > now);
            if (crewRequests.length === 0) return null;
            return (
              <div className="rounded-[6px] border border-gold/40 bg-[#171510] divide-y divide-zinc-800/80" data-testid="dormant-crew-requests">
                {crewRequests.map((c) => {
                  const req = c.active_request;
                  const isHeistReq = req.kind === "heist";
                  const reqLeft = Math.max(0, Math.ceil(req.expires_at - now));
                  return (
                    <div key={`req-${c.id}-${req.id}`} className="flex items-center justify-between gap-2 px-2.5 py-2" data-testid={`crew-request-card-${c.id}`} >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          title={isHeistReq ? "Heist Pitch" : "Station Request"}
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border ${
                            isHeistReq ? "border-blood/55 bg-blood/15 text-[#F87171]" : "border-kgreen/50 bg-kgreen/15 text-kgreen"
                          }`}
                        >
                          {isHeistReq ? <Crosshair className="h-3.5 w-3.5" /> : <Briefcase className="h-3.5 w-3.5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-[11.5px] uppercase font-black text-zinc-100 truncate leading-tight">
                            {c.name.split(" ")[0]} · {req.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] font-bold text-zinc-400 tabular-nums">
                            <Clock className="h-2.5 w-2.5 text-gold shrink-0" />
                            <span>{dur(reqLeft)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {act("dismiss_crew_request", { cid: c.id }, {onResult: () => toast.info(`Passed on ${c.name}'s pitch.`),});}}
                          title={`Pass on ${c.name}'s pitch`}
                          aria-label="Pass"
                          className="btn-press flex h-8 w-8 items-center justify-center rounded-[4px] border border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500 hover:text-zinc-100 transition-colors"
                          data-testid={`dismiss-request-${c.id}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isHeistReq) {
                              act("accept_crew_request", { cid: c.id }, { silent: true });
                              useGame.getState().setPendingHeistDraft({heistId: req.heist_id, crewId: c.id, roleHint: req.suggested_role, requestTitle: req.title,});
                              useGame.getState().setTab("heists");
                            } else {act("accept_crew_request", { cid: c.id }, {onResult: (r) => toast.success(`${c.name} deployed to ${r?.target_label || "duty"}!`),});}
                          }}
                          title={isHeistReq ? "Greenlight Heist Pitch" : "Deploy Operative"}
                          aria-label={isHeistReq ? "Greenlight" : "Deploy"}
                          className="btn-press flex h-8 w-8 items-center justify-center rounded-[4px] border border-kgreen bg-[#147644] dark:bg-[#266D49] text-white hover:brightness-110 transition-all"
                          data-testid={`accept-request-${c.id}`}
                        >
                          <Check className="h-4 w-4" strokeWidth={2.75} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
          <div className="min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <div className="grid grid-cols-5 sm:flex items-center gap-0.5 bg-zinc-900 border border-zinc-800 p-0.5 rounded-[5px] w-full sm:w-auto min-w-0">
              {[
                { id: "all", label: "All Operatives", icon: Users, count: rosterCrew.length },
                { id: "ready", label: "Ready", icon: CheckCircle2, count: readyCount },
                { id: "defense", label: "Defending", icon: Shield, count: defenseCount },
                { id: "stationed", label: "Stationed", icon: Briefcase, count: stationedCount },
                { id: "merc", label: "Mercenaries", icon: Handshake, count: mercCount },
              ].map((f) => {
                const FilterIcon = f.icon;
                return (
                  <button
                    key={f.id}
                    type="button"
                    title={`${f.label} (${f.count})`}
                    aria-label={`${f.label} (${f.count})`}
                    onClick={() => setDutyFilter(f.id)}
                    className={`btn-press h-7 justify-center px-1.5 py-0.5 rounded-[4px] transition-colors flex items-center gap-1 ${
                      dutyFilter === f.id ? "bg-[#B57B1B] dark:bg-[#C5A059] text-white dark:text-[#0E1117]" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70"
                    }`}
                  >
                    <FilterIcon className="h-3.5 w-3.5 shrink-0" />
                    <span className={`text-[10px] font-mono tabular-nums ${dutyFilter === f.id ? "text-white dark:text-[#0E1117] font-black" : "font-bold"}`}>{f.count}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1.5 w-full sm:w-auto sm:flex-initial justify-end min-w-0">
              <div className="relative min-w-0 flex-1 sm:w-36 sm:flex-initial">
                <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-2 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-8 min-w-0 bg-zinc-900 border border-zinc-800 rounded-[5px] text-xs pl-7 pr-2 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-gold"
                />
              </div>
              <div className="flex items-center gap-1 shrink-0" title="Sort Crew">
                <ArrowUpDown className="h-3.5 w-3.5 text-zinc-500" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort crew"
                  className="h-8 bg-zinc-900 border border-zinc-800 rounded-[5px] text-[11px] font-mono font-bold px-2 text-zinc-100 focus:outline-none focus:border-gold"
                >
                  <option value="level">LV</option>
                  <option value="power">PWR</option>
                  <option value="defense">DEF</option>
                  <option value="morale">MOR</option>
                  <option value="wage">PAY</option>
                </select>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredAndSortedCrew.map((rawCrew) => {
              const heistAssign = activeHeistAssignMap.get(rawCrew.id);
              const c = rawCrew.assign || !heistAssign ? rawCrew : { ...rawCrew, assign: heistAssign };
              const isAssigned = Boolean(c.assign);
              const missionLocked = Boolean(
                c.assign && (c.assign.startsWith("heist") || c.assign.startsWith("listed") || c.assign.startsWith("build:") || c.assign.startsWith("trafficking:") || c.assign.startsWith("project:"))
              );
              const isLastPermanent = !c.merc && ownCrewCount <= 1;
              const isOutStatus = Boolean(c.status === "kidnapped" || c.status === "prison_nsawam" || c.status === "kia" || c.injury || (c.injured_until && c.injured_until > now));
              const isUnavailable = Boolean(isAssigned || isOutStatus);
              const maxHp = calcCrewMaxHp(c);
              const curHp = typeof c.hp === "number" && Number.isFinite(c.hp) ? Math.max(0, Math.min(maxHp, Math.round(c.hp))) : maxHp;
              const canAdmitClinic = !isOutStatus && !missionLocked && curHp > 0 && curHp < maxHp;
              const st = statusOf(c, now, config, p);
              const unavailableTitle = isAssigned ? `Busy (${st.label}) — unassign first` : st.label;
              return (
                <CrewCard key={c.id} c={c} onInspectLoadout={handleInspectLoadout} onPickSlot={handlePickSlot} onManagePay={setPayCrew} onStation={setStationCrew} >
                  <div className="mt-3 pt-2.5 border-t border-zinc-800/80 flex items-center justify-end gap-1.5">
                    {canAdmitClinic && (
                      <Btn
                        variant="red"
                        className="h-9 px-2.5 text-[10px] font-black uppercase justify-center shrink-0"
                        title={`Wounded (${curHp}/${maxHp} HP) — Admit ${c.name} to Medical Clinic for HP recovery`}
                        data-testid={`crew-admit-clinic-btn-${c.id}`}
                        onClick={() => {
                          act("assign_clinic", { cid: c.id }, { onResult: () => toast.success(`${c.name} admitted to Medical Clinic to recover HP.`) });
                        }}
                      >
                        <Stethoscope className="h-3.5 w-3.5 shrink-0" />
                        <span>Clinic</span>
                      </Btn>
                    )}
                    <Btn
                      variant={c.assign === "defense" ? "gold" : c.assign ? "green" : "zinc"}
                      className="w-9 h-9 !p-0 justify-center shrink-0"
                      title={`Station Duty (${st.label}): Tap to station at Defense, Fronts, Hustles, or Facilities`}
                      disabled={Boolean(missionLocked || isOutStatus)}
                      onClick={() => {if (missionLocked) {toast.error(`${c.name} is on an active operation`); return;} setStationCrew(c);}}
                    >
                      {c.assign === "defense" ? (
                        <ShieldCheck className="h-4 w-4 shrink-0 text-[#16181D]" strokeWidth={2.5} />
                      ) : c.assign?.startsWith("front:") ? (
                        <Store className="h-4 w-4 shrink-0 text-[#FFFDF8]" strokeWidth={2.4} />
                      ) : c.assign?.startsWith("hustle:") ? (
                        <Briefcase className="h-4 w-4 shrink-0 text-[#FFFDF8]" strokeWidth={2.4} />
                      ) : c.assign?.startsWith("facility:") ? (
                        <Building2 className="h-4 w-4 shrink-0 text-[#FFFDF8]" strokeWidth={2.4} />
                      ) : (
                        <Shield className="h-4 w-4 shrink-0 text-[#9A4B06] dark:text-gold" strokeWidth={2.4} />
                      )}
                    </Btn>
                    {(c.injury || (c.injured_until && c.injured_until > now)) && (() => {
                      const isLockup = c.combat_recovery?.status === "LOCKUP";
                      const isUnskippable = Boolean(c.combat_recovery?.unskippable);
                      const remSec = Math.max(0, Math.ceil((c.injured_until || now) - now));
                      return (
                        <Btn
                          variant={isLockup ? "gold" : "red"}
                          className="w-9 h-9 !p-0 justify-center shrink-0"
                          title={
                            isLockup
                              ? isUnskippable
                                ? `Police Precinct Lockup (${dur(remSec)} left): Unskippable sentence`
                                : `Police Lockup (${dur(remSec)} left): Post Bail for GH₵${fastHealCost(c, now).toLocaleString()} clean`
                              : `Clinic Recovery: Serving ${dur(remSec)} recovery time`
                          }
                          onClick={() => {
                            if (!isLockup) {toast.info(`${c.name} is serving Clinic Recovery (${dur(remSec)} remaining). Upgrade Infirmary or apply a Jollof Tonic in the Clinic to heal immediately.`); return;}
                            if (isUnskippable) {toast.info(`${c.name} is serving an unskippable Police Precinct sentence (${dur(remSec)} remaining). Bail is denied.`); return;}
                            const cost = fastHealCost(c, now);
                            confirmAction(
                              "Post Precinct Bail?",
                              `Post GH₵${cost.toLocaleString()} clean cedis bail to release ${c.name} from Police Lockup (${dur(remSec)} remaining)?`,
                              () => {act("heal_crew", { cid: c.id }, {onResult: () => toast.success(`${c.name} bailed out of Police Lockup and back on duty!`),});}
                            );
                          }}
                        >
                          {isLockup ? <Lock className="h-4 w-4 shrink-0 text-[#16181D]" strokeWidth={2.5} /> : <HeartPulse className="h-4 w-4 shrink-0 text-[#FFFDF8]" strokeWidth={2.5} />}
                        </Btn>
                      );
                    })()}
                    <Btn
                      variant={(p?.skill_points || 0) >= 1 && !isUnavailable && !c.merc ? "gold" : "zinc"}
                      className="w-9 h-9 !p-0 justify-center shrink-0"
                      title={c.merc ? "Rented mercenaries cannot be trained" : isUnavailable ? unavailableTitle : `Train Operative (+1 Base Stat · 1 SP, ${p?.skill_points || 0} SP available)`}
                      disabled={isUnavailable || c.merc}
                      onClick={() => setTraining(c)}
                    >
                      <Dumbbell className={`h-4 w-4 shrink-0 ${(p?.skill_points || 0) >= 1 && !isUnavailable && !c.merc ? "text-[#16181D]" : "text-[#9A4B06] dark:text-gold"}`} strokeWidth={2.4} />
                    </Btn>
                    <Btn
                      variant="zinc"
                      className="w-9 h-9 !p-0 justify-center shrink-0"
                      title={c.merc ? "Rented mercenaries cannot be rented out" : isUnavailable ? unavailableTitle : "Rent out on Mercenary Market"}
                      disabled={isUnavailable || c.merc}
                      onClick={() => setRenting(c)}
                    >
                      <Handshake className="h-4 w-4 shrink-0 text-[#075985] dark:text-sky-400" strokeWidth={2.4} />
                    </Btn>
                    <Btn
                      variant="red"
                      className="w-9 h-9 !p-0 justify-center shrink-0"
                      title={isLastPermanent ? "Cannot fire your last permanent crew member" : missionLocked ? `Busy (${st.label}) — cannot dismiss right now` : c.merc ? "Return Rented Mercenary" : "Fire Crew Operative"}
                      disabled={Boolean(missionLocked || c.status === "kidnapped" || c.status === "prison_nsawam" || c.status === "kia" || isLastPermanent)}
                      onClick={() => {
                        if (missionLocked) {toast.error(`${c.name} is on an active operation`); return;}
                        if (c.merc) {
                          const isPlayerCrew = Boolean(c.owner_id && c.owner_id !== "system_npc");
                          const targetLabel = isPlayerCrew ? c.owner_name || "their syndicate owner" : "the merchant page";
                          confirmAction("Return Mercenary?", `Send back ${c.name} to ${targetLabel}?`, async () => {
                            if (isPlayerCrew && c.listing_id) {await returnRentedCrewToMarket(c.listing_id).catch(() => {});}
                            act("dismiss_crew", { crew_id: c.id });
                            toast.success(`${c.name} returned to ${targetLabel}.`);
                          });
                        } else {confirmAction("Fire Crew Operative?", `Are you sure you want to dismiss ${c.name}? Any equipped gear will return to your armory.`, () => act("dismiss_crew", { crew_id: c.id }));}
                      }}
                    >
                      <X className="h-4 w-4 shrink-0 text-[#FFFDF8]" strokeWidth={2.75} />
                    </Btn>
                  </div>
                </CrewCard>
              );
            })}
            {filteredAndSortedCrew.length === 0 && (
              <div className="col-span-full p-12 text-center text-zinc-500 border border-dashed border-zinc-800 rounded space-y-2">
                <Users className="h-8 w-8 text-zinc-600 mx-auto" />
                <div className="text-sm font-bold text-zinc-300"> {rosterCrew.length === 0 ? "No active crew members in your syndicate." : "No crew members match your current filter."} </div>
                <div className="text-xs text-zinc-500">
                  {rosterCrew.length === 0 ? "Head to the Agency or Mercenaries tab to recruit operatives." : "Try resetting your search or duty filter to see all operatives."}
                </div>
              </div>
            )}
            {Array.isArray(p?.fallen_crew) && p.fallen_crew.length > 0 && (
              <div className="rounded-[6px] border border-rose-500/35 bg-[#120D10] p-3 space-y-2" data-testid="crew-fallen-memorial" >
                <div className="flex items-center justify-between gap-2 border-b border-rose-500/20 pb-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-rose-300">
                    <Skull className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                    <span>Fallen Operatives · KIA ({p.fallen_crew.length})</span>
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">Permadeath · Gear Recovered</span>
                </div>
                <div className="space-y-1.5">
                  {p.fallen_crew.slice(0, 8).map((fc, idx) => (
                    <div key={`${fc.id || idx}_${fc.killedAt || idx}`} className="flex items-center justify-between gap-2 rounded-[4px] border border-zinc-800/80 bg-[#0B0E14] px-2.5 py-1.5 text-xs" >
                      <div className="flex items-center gap-2 min-w-0">
                        {fc.look && (<Portrait look={fc.look} gender={fc.gender || "male"} size={28} className="!rounded-[4px] !border-rose-500/50 grayscale opacity-80 shrink-0" />)}
                        <div className="min-w-0">
                          <div className="font-bold text-zinc-200 truncate"> {fc.name}{" "} <span className="font-mono text-[10px] font-normal text-zinc-500"> Lv {fc.lvl || 1} · {fc.arch || "operative"} </span> </div>
                          <div className="font-mono text-[10px] text-rose-300/80 truncate"> Killed by {fc.killedBy || "Archrival"} </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {fc.avenged ? (
                          <span className="rounded-[3px] border border-emerald-500/45 bg-emerald-950/50 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-emerald-300">AVENGED</span>
                        ) : fc.rivalId || fc.bossId ? (
                          <span className="rounded-[3px] border border-rose-500/50 bg-rose-950/60 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-rose-300">BLOOD FEUD</span>
                        ) : null}
                        <span className="font-mono text-[9.5px] font-black uppercase text-rose-400">KIA</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {crewTab === "agency" && <AgencyShop />}
      {crewTab === "merchant" && <Mercs />}
      {crewTab === "inventory" && <Inventory />}
      {loadoutCrew && (<CrewLoadoutSheet crew={loadoutCrew} initialSlot={loadoutSlot} onClose={() => setLoadoutCrew(null)} onOpenInventory={() => setCrewTab("inventory")} />)}
      {renting && <RentOut c={renting} onClose={() => setRenting(null)} />}
      {training && <TrainSheet c={training} onClose={() => setTraining(null)} />}
      {payCrew && <PayMoraleSheet c={payCrew} onClose={() => setPayCrew(null)} />}
      {stationCrew && <CrewStationSheet c={stationCrew} onClose={() => setStationCrew(null)} />}
    </div>
  );
}
