import { useState } from "react";
import {Brain, Car, ChevronDown, ChevronUp, Crosshair, Flame, Glasses, HeartPulse, Lock, Shield, Sparkles, Swords, Zap,} from "lucide-react";
import {ARCHETYPE_LABELS, type CrewArchetype, type CrewSynergyEvaluation,} from "../../engine/crewSynergies";
const ROLE_UI: Record<
  CrewArchetype,
  { short: string; label: string; icon: typeof Swords; activeCls: string }
> = {
  enforcer: {short: "ENF", label: "Enforcer", icon: Swords, activeCls: "border-red-500/60 bg-red-950/40 text-red-300",},
  driver: {short: "DRV", label: "Driver", icon: Car, activeCls: "border-amber-500/60 bg-amber-950/35 text-amber-300",},
  hacker: {short: "HCK", label: "Hacker", icon: Brain, activeCls: "border-sky-500/60 bg-sky-950/40 text-sky-300",},
  infiltrator: {short: "INF", label: "Infiltrator", icon: Glasses, activeCls: "border-emerald-500/60 bg-emerald-950/40 text-emerald-300",},
};
export default function SquadSynergyBanner({synergies, onRecruitClick,}: {synergies: CrewSynergyEvaluation | null | undefined; onRecruitClick?: () => void;}) {
  const [expanded, setExpanded] = useState(false);
  if (!synergies) return null;
  const { roleCounts, active, locked, nextUnlock, totals } = synergies;
  const activeCount = active.length;
  const totalCombos = activeCount + locked.length;
  const statBadges = [
    totals.attackPct > 0 ? { id: "atk", label: "ATK", icon: Swords, cls: "border-red-500/40 bg-red-950/30 text-red-300" } : null,
    totals.defensePct > 0 ? { id: "def", label: "DEF", icon: Shield, cls: "border-sky-500/40 bg-sky-950/30 text-sky-300" } : null,
    totals.heistPayoutPct > 0 ? { id: "heist", label: "HEIST", icon: Crosshair, cls: "border-amber-500/45 bg-amber-950/30 text-amber-300" } : null,
    totals.heatReducePct > 0 || totals.heistHeatReducePct > 0
      ? { id: "heat", label: "COOL", icon: Flame, cls: "border-emerald-500/40 bg-emerald-950/30 text-emerald-300" }
      : null,
    totals.heistSpeedPct > 0 ? { id: "spd", label: "SPD", icon: Zap, cls: "border-purple-500/40 bg-purple-950/30 text-purple-300" } : null,
    totals.healSpeedPct > 0 ? { id: "heal", label: "HEAL", icon: HeartPulse, cls: "border-teal-500/40 bg-teal-950/30 text-teal-300" } : null,
  ].filter(Boolean) as Array<{ id: string; label: string; icon: typeof Swords; cls: string }>;
  return (
    <div data-testid="squad-synergy-banner" className="rounded-[6px] border border-zinc-800 bg-[#121620] px-2 py-1.5 space-y-1.5">
      <div className="flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          data-testid="squad-synergy-toggle"
          aria-expanded={expanded}
          title={`Squad Synergy: ${activeCount}/${totalCombos} active`}
          className="flex items-center gap-1.5 shrink-0 cursor-pointer text-left hover:text-gold transition-colors"
        >
          <Sparkles className={`h-3.5 w-3.5 shrink-0 ${activeCount > 0 ? "text-gold" : "text-zinc-500"}`} />
          <span className={`font-mono text-[11px] font-black tabular-nums ${activeCount > 0 ? "text-gold" : "text-zinc-400"}`}>
            {activeCount}/{totalCombos}
          </span>
        </button>
        <div className="flex items-center gap-1 min-w-0">
          {(["enforcer", "driver", "hacker", "infiltrator"] as CrewArchetype[]).map((role) => {
            const meta = ROLE_UI[role];
            const Icon = meta.icon;
            const count = roleCounts[role] || 0;
            return (
              <span
                key={role}
                title={`${meta.label}: ${count}`}
                className={`inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  count > 0 ? meta.activeCls : "border-zinc-800/80 bg-zinc-950/60 text-zinc-600"
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="font-black">{count}</span>
              </span>
            );
          })}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {statBadges.length > 0 ? (
            <div className="flex items-center gap-0.5">
              {statBadges.slice(0, 3).map((pill) => {
                const Icon = pill.icon;
                return (
                  <span key={pill.id} title={pill.label} className={`inline-flex h-6 w-6 items-center justify-center rounded-[4px] border ${pill.cls}`}>
                    <Icon className="h-3 w-3 shrink-0" />
                  </span>
                );
              })}
            </div>
          ) : nextUnlock && onRecruitClick ? (() => {
            const missingRole = nextUnlock.missingRoles[0];
            const MissingIcon = ROLE_UI[missingRole]?.icon || Swords;
            return (
              <button
                type="button"
                onClick={onRecruitClick}
                title={`Recruit ${ARCHETYPE_LABELS[missingRole]} to unlock ${nextUnlock.name}`}
                aria-label={`Recruit ${ARCHETYPE_LABELS[missingRole]}`}
                className="btn-press inline-flex items-center gap-0.5 h-6 px-1.5 rounded-[4px] border border-gold/50 bg-gold/10 font-mono text-[10px] font-black text-gold hover:bg-gold hover:text-[#11141B] transition-colors"
              >
                <span>+</span>
                <MissingIcon className="h-3 w-3 shrink-0" />
              </button>
            );
          })() : null}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? "Collapse synergies" : "Expand synergies"}
            title={expanded ? "Hide synergy combos" : "Show synergy combos"}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] text-zinc-400 hover:text-gold hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
      {expanded && (
        <div className="grid grid-cols-2 gap-1.5 border-t border-zinc-800 pt-1.5">
          {active.map((combo) => (
            <div key={combo.id} data-testid={`synergy-active-${combo.id}`} className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/20 px-2 py-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-display text-[10.5px] font-black uppercase text-emerald-300 truncate">{combo.name}</span>
                <div className="flex items-center gap-1 shrink-0">
                  {combo.roles.map((r) => {
                    const RIcon = ROLE_UI[r].icon;
                    return <RIcon key={r} className="h-3 w-3 text-emerald-300" />;
                  })}
                </div>
              </div>
            </div>
          ))}
          {locked.map((combo) => (
            <div key={combo.id} data-testid={`synergy-locked-${combo.id}`} className="rounded-[4px] border border-zinc-800 bg-zinc-950/60 px-2 py-1 opacity-75">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-display text-[10.5px] font-black uppercase text-zinc-400 truncate">{combo.name}</span>
                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] font-bold text-zinc-500 shrink-0">
                  <Lock className="h-2.5 w-2.5" />
                  {combo.missingRoles.map((r) => {
                    const RIcon = ROLE_UI[r].icon;
                    return <RIcon key={r} className="h-3 w-3" />;
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
