import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, GitBranch, Skull, Users } from "lucide-react";
import TownCompoundHQ from "../../../components/compound/TownCompoundHQ";
import BossSpecialistSkillTree from "../../../components/compound/BossSpecialistSkillTree";
import { CompoundDockButton } from "../../../components/compound/CompoundHudKit";
import { useGamePick } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { dur } from "../../../lib/fmt";
import { getUnassignedMansionCrew, stepMansionUtilityAI } from "../../../engine/utilityAI";

export default function Mansion() {
  const { player: p } = useGamePick("player");
  const now = useNow(5000);
  const [panel, setPanel] = useState("hq"); // "hq" | "skill_tree" | "crew_ai"
  const [agents, setAgents] = useState([]);

  const unassignedCrew = useMemo(() => getUnassignedMansionCrew(p, now), [p, now]);
  const fallenWall = Array.isArray(p?.fallenCrewWall) ? p.fallenCrewWall : [];
  const vengeanceLeft = p?.vengeanceUntil && p.vengeanceUntil > now ? Math.ceil(p.vengeanceUntil - now) : 0;
  const totalCrewCount = Array.isArray(p?.crew) ? p.crew.length : 0;
  const absentCount = Math.max(0, totalCrewCount - unassignedCrew.length);

  useEffect(() => {
    setAgents((prev) =>
      stepMansionUtilityAI(prev, unassignedCrew, 5, {
        hasFallenMemorial: fallenWall.length > 0,
        nowMs: now * 1000,
      })
    );
  }, [unassignedCrew, fallenWall.length, now]);

  return (
    <div className="relative flex w-full h-full flex-1 min-h-0 flex-col overflow-hidden bg-[#0B0F17]" data-testid="compound-mansion-panel">
      {panel !== "hq" && (
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0B0F17]/95 px-3 py-2 shrink-0 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <CompoundDockButton
              onClick={() => setPanel("hq")}
              variant="subtle"
              tone="neutral"
              title="Back to 3D Compound HQ"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>3D HQ</span>
            </CompoundDockButton>
            <span className="truncate font-display text-xs font-bold uppercase tracking-wide text-zinc-100">
              {panel === "skill_tree" ? "Boss Skill Tree" : "Crew AI & Memorial"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <CompoundDockButton
              onClick={() => setPanel((v) => (v === "crew_ai" ? "hq" : "crew_ai"))}
              variant={panel === "crew_ai" ? "primary" : "subtle"}
              tone="teal"
              testId="mansion-crew-ai-toggle-btn"
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span className="tabular-nums">Crew ({unassignedCrew.length})</span>
            </CompoundDockButton>
            <CompoundDockButton
              onClick={() => setPanel((v) => (v === "skill_tree" ? "hq" : "skill_tree"))}
              variant={panel === "skill_tree" ? "primary" : "subtle"}
              tone="amber"
              testId="mansion-skill-tree-toggle-btn"
            >
              <GitBranch className="h-3.5 w-3.5 shrink-0" />
              <span>Skills</span>
            </CompoundDockButton>
          </div>
        </div>
      )}

      {panel === "skill_tree" ? (
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 bg-[#0B0F17]">
          <BossSpecialistSkillTree />
        </div>
      ) : panel === "crew_ai" ? (
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4 bg-[#0B0F17]" data-testid="mansion-crew-ai-view">
          {/* Living Mansion Utility AI */}
          <div className="rounded-xl border border-white/[0.1] bg-[#111722] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal-300">
                  Mansion Utility AI · Single-Occupancy Stations
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                  {unassignedCrew.length} roaming in compound · {absentCount} deployed on Heists, Ventures, Clinic, or Nsawam Prison.
                </div>
              </div>
            </div>
            {agents.length === 0 ? (
              <div className="rounded-lg border border-white/[0.08] bg-black/25 p-3 text-xs text-zinc-400">
                No unassigned crew currently lounging at the Mansion. Recruit crew or free assigned helpers to see them roam.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {agents.map((ag) => (
                  <div key={ag.crewId} className="rounded-lg border border-white/[0.08] bg-[#161D2B] p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold uppercase text-zinc-100 truncate">{ag.name}</span>
                      <span className="font-mono text-[9.5px] font-bold uppercase text-teal-300 shrink-0">
                        {ag.activityLabel}
                      </span>
                    </div>
                    <p className="text-[11px] italic text-amber-200/90">“{ag.banter}”</p>
                    <div className="flex items-center gap-3 pt-1 font-mono text-[10px] text-zinc-400 tabular-nums">
                      <span>ENG {Math.round(ag.needs.energy)}%</span>
                      <span className="text-zinc-600">·</span>
                      <span>MOR {Math.round(ag.needs.morale)}%</span>
                      <span className="text-zinc-600">·</span>
                      <span>SHP {Math.round(ag.needs.sharpness)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fallen Crew Memorial Wall */}
          <div className="rounded-xl border border-amber-500/25 bg-[#151210] p-3.5 space-y-3" data-testid="fallen-memorial-wall-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Skull className="h-4 w-4 text-amber-400 shrink-0" />
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Fallen Crew Memorial Wall
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Hardcore KIA soldiers engraved in gold. Losing a soldier grants +15% Vengeance Attack for 24h.
                  </div>
                </div>
              </div>
              {vengeanceLeft > 0 && (
                <span className="font-mono text-[10px] font-bold uppercase text-rose-300 tabular-nums">
                  Vengeance +15% ATK · {dur(vengeanceLeft)}
                </span>
              )}
            </div>
            {fallenWall.length === 0 ? (
              <div className="rounded-lg border border-white/[0.08] bg-black/25 p-3 text-xs italic text-zinc-400">
                No fallen soldiers engraved yet. Enable Hardcore Nsawam Stakes in Settings for lethal boss encounters.
              </div>
            ) : (
              <div className="space-y-2">
                {fallenWall.map((entry) => (
                  <div key={`${entry.id}_${entry.fallenAt}`} className="rounded-lg border border-amber-700/30 bg-black/35 px-3 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold uppercase text-amber-300">
                        ★ {entry.name} · LV{entry.lvl} {entry.arch}
                      </div>
                      <div className="text-[11px] text-zinc-400">{entry.fallenNote}</div>
                    </div>
                    <span className="font-mono text-[10px] uppercase text-zinc-500 shrink-0">
                      {entry.gearRecovered ? "Gear Saved" : "Gear Lost"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="relative flex flex-1 min-h-0 flex-col overflow-hidden">
          <TownCompoundHQ
            crewAiCount={unassignedCrew.length}
            onOpenCrewAi={() => setPanel("crew_ai")}
            onOpenSkillTree={() => setPanel("skill_tree")}
          />
        </div>
      )}
    </div>
  );
}
