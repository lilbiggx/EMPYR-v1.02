import { memo, useMemo } from "react";
import { AlertTriangle, ArrowRight, Users, Lock } from "lucide-react";
import { Btn, Card, SectionTitle } from "./ui";
import { Portrait } from "./v9";
import { cedi } from "../../lib/fmt";
import { calcEffectiveDailyRate } from "../../engine/gameEngine";
const ARCH_LABELS = {hacker: "Hacker", infiltrator: "Infiltrator", enforcer: "Enforcer", driver: "Driver",};
export function getArchetypeLabel(arch) {const key = String(arch || "").toLowerCase(); return ARCH_LABELS[key] || "Operative";}
export function isArchetypeAllowed(crewMember, requiredArchetype) {
  if (!requiredArchetype) return true;
  const arch = String(crewMember?.arch || crewMember?.archetype || "").toLowerCase();
  return arch === String(requiredArchetype).toLowerCase();
}
function OperationCrewConversion({
  sectionTestId,
  cardTestIdPrefix,
  btnTestIdPrefix,
  kicker,
  title,
  tierLadder,
  regularCrew,
  player,
  config,
  requiredArchetype,
  operationLabel,
  computeRating,
  getTierForRating,
  getSpecialty,
  formatMetrics,
  onConvert,
  onOpenCrew,
  lastCrewWarning,
  crewAgencyBtnLabel = "Open Crew Agency",
}) {
  const reqKey = String(requiredArchetype || "").toLowerCase();
  const reqLabel = getArchetypeLabel(reqKey);
  const reqPlural = `${reqLabel}s`;
  const isLastCrew = !Array.isArray(regularCrew) || regularCrew.length <= 1;
  const isCrewBusy = (c) =>
    c?.status === "kidnapped" || Boolean(c?.assign?.startsWith("heist")) || Boolean(c?.assign?.startsWith("listed")) || Boolean(c?.assign?.startsWith("build:")) || Boolean(c?.assign?.startsWith("trafficking:")) ||
    Boolean(c?.assign?.startsWith("project:"));
  const { convertibleCrew, matchingArchCount } = useMemo(() => {
    if (!Array.isArray(regularCrew)) return { convertibleCrew: [], matchingArchCount: 0 };
    const matchingArch = regularCrew.filter((c) => isArchetypeAllowed(c, reqKey));
    if (regularCrew.length <= 1) {return { convertibleCrew: [], matchingArchCount: matchingArch.length };}
    const ready = matchingArch .filter((c) => !isCrewBusy(c)) .sort((a, b) => computeRating(b) - computeRating(a));
    return { convertibleCrew: ready, matchingArchCount: matchingArch.length };
  }, [regularCrew, reqKey, computeRating]);
  return (
    <div className="space-y-2.5" data-testid={sectionTestId}>
      <SectionTitle
        kicker={kicker}
        title={title}
        right={
          <div className="flex items-center gap-1.5">
            {reqKey && (
              <span className="rounded-[3px] border border-gold/40 bg-gold/10 px-1.5 py-0.5 text-[9.5px] font-mono font-black uppercase text-gold tabular-nums">{reqPlural} Only ({convertibleCrew.length})</span>
            )}
            <span className="text-[10.5px] font-mono font-bold text-gold hidden sm:inline">Rating Sets Tier (T1–T5)</span>
          </div>
        }
      />
      {convertibleCrew.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[4px] border border-zinc-700 bg-zinc-900 px-3 py-2 text-[10.5px] font-mono">
          <span className="font-black uppercase text-zinc-400">Tiers:</span>
          {tierLadder.map((t) => (
            <span key={t.tier} className="inline-flex items-center gap-1 font-bold text-zinc-200 tabular-nums">
              <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: t.color }} />
              <span> T{t.tier} {t.name.split(" ")[0]} ({t.maxRating >= 9999 ? `${t.minRating}+` : `${t.minRating}–${t.maxRating}`}) </span>
            </span>
          ))}
        </div>
      )}
      {convertibleCrew.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-gold font-mono font-bold">
            {isLastCrew ? (<AlertTriangle className="h-4 w-4 shrink-0" />) : (<Lock className="h-4 w-4 shrink-0" />)}
            <span>
              {isLastCrew
                ? lastCrewWarning || `Keep at least 1 active operative in your Crew Roster. Recruit another ${reqLabel} to convert.`
                : matchingArchCount === 0 && reqKey
                ? `No ${reqPlural} available. Only ${reqPlural} can convert into agents for ${operationLabel}.`
                : `No ${reqKey ? reqPlural : "crew"} currently free to convert. Free an assigned operative or recruit another ${reqLabel}.`}
            </span>
          </div>
          {onOpenCrew && (
            <Btn variant="gold" onClick={onOpenCrew} className="h-8 px-3 text-[10.5px] font-black uppercase shrink-0" >
              <Users className="h-3.5 w-3.5" />
              <span>{matchingArchCount === 0 && reqKey ? `Recruit ${reqLabel}` : crewAgencyBtnLabel}</span>
            </Btn>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {convertibleCrew.map((c) => {
            const rating = computeRating(c);
            const tierDef = getTierForRating(rating);
            const specialty = getSpecialty(c);
            const metrics = formatMetrics(tierDef);
            return (
              <Card key={c.id} className="p-3 flex flex-col justify-between gap-2.5" data-testid={`${cardTestIdPrefix}-${c.id}`} >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <Portrait crew={c} player={player} config={config} gender={c.look?.gender || c.gender} size={44} className="border border-zinc-700 rounded-[4px] bg-zinc-900" />
                      <span className="absolute -bottom-1 -right-1 rounded-[3px] border border-zinc-700 bg-ink px-1 py-px font-mono text-[9.5px] font-black text-gold tabular-nums"> L{c.lvl || 1} </span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-black uppercase text-zinc-100 truncate">{c.name}</div>
                      <div className="text-[11px] font-mono text-zinc-400 tabular-nums">
                        <span className="text-kgreen font-bold"> {String(c.arch || c.archetype || "operative").toUpperCase()} </span>{" "}
                        · Rating <b className="text-zinc-100">{rating}</b>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono font-bold">
                        <span style={{ color: tierDef.color }} className="font-black uppercase">Tier {tierDef.tier} {tierDef.name}</span>
                        <span className="text-zinc-500">·</span>
                        <span className="text-gold">{specialty}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono text-[10.5px] shrink-0 leading-tight tabular-nums">
                    <div className="font-black text-gold">{metrics.line1}</div>
                    <div className="font-bold text-kgreen">{metrics.line2}</div>
                    <div className="text-[9.5px] text-zinc-400">{metrics.line3}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-zinc-800 pt-2">
                  <span className="text-[10px] font-mono text-zinc-400 tabular-nums">Leaves Roster · Wage {cedi(calcEffectiveDailyRate(c))}/d</span>
                  <Btn variant="gold" onClick={() => onConvert(c)} data-testid={`${btnTestIdPrefix}-${c.id}`} className="h-8 px-3 text-[10.5px] font-black uppercase shrink-0" >
                    <span>Convert to T{tierDef.tier}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Btn>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
export default memo(OperationCrewConversion);
