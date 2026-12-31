import { useMemo, useState } from "react";
import {
  GitBranch,
  Link2,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { useGame } from "../../store/game";
import { useRunStore } from "../../stores/useRunStore";
import {
  BRANCH_SPECIALISTS,
  SKILL_BRANCH_META,
  SPECIALIST_CATALOG,
  ensureSkillTreeState,
  evaluateBossSkillTree,
  previewHireSynergies,
  type SkillBranchId,
  type SpecialistSlotType,
} from "../../engine/specialistSkillTree";
import { resolveCrewVice } from "../../engine/adjacencyGrid";
import { addCash, recordCash } from "../../engine/gameEngine";
import { playCoinClink, playNodeAdvanceSfx } from "../../audio/sfxEngine";
import { cedi } from "../../lib/fmt";
import { toast } from "../../lib/toastGate";

const BRANCH_ORDER: SkillBranchId[] = ["economy_tree", "launder_tree", "tactical_tree"];

/** Center coordinates in the 400x180 SVG overlay for a 2-row x 4-col grid */
function getGridNodeCenter(idx: number): { x: number; y: number } {
  const col = idx % 4;
  const row = Math.floor(idx / 4);
  return {
    x: 50 + col * 100,
    y: row === 0 ? 44 : 136,
  };
}

const ALL_ORTHOGONAL_EDGES: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3],
  [4, 5], [5, 6], [6, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

export default function BossSpecialistSkillTree() {
  const player = useGame((s) => s.player);
  const applyV3Mutation = useGame((s) => s.applyV3Mutation);
  const pushFeedback = useRunStore((s) => s.pushFeedback);

  const [activeBranch, setActiveBranch] = useState<SkillBranchId>("economy_tree");
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);

  const treeState = useMemo(
    () => ensureSkillTreeState(player?.v3_skill_tree),
    [player?.v3_skill_tree]
  );
  const evalSummary = useMemo(() => evaluateBossSkillTree(treeState), [treeState]);

  if (!player) return null;

  const branchState = treeState.branches[activeBranch];
  const branchEval = evalSummary.byBranch[activeBranch];
  const branchMeta = SKILL_BRANCH_META[activeBranch];
  const cleanCash = Math.max(0, Number(player.clean || 0));

  const activeLinkKeys = new Set(
    branchEval.links.map((lk) =>
      lk.fromIdx < lk.toIdx ? `${lk.fromIdx}-${lk.toIdx}` : `${lk.toIdx}-${lk.fromIdx}`
    )
  );

  const handleHireSpecialist = (slotIdx: number, specialistId: SpecialistSlotType) => {
    const spec = SPECIALIST_CATALOG[specialistId];
    const current = branchState.nodes[slotIdx];
    if (current === specialistId) {
      setSelectedSlot(null);
      return;
    }

    const cost = specialistId === "empty" ? 0 : spec.hireCost;
    if (cost > 0 && cleanCash < cost) {
      toast.error(`Need ${cedi(cost)} clean cash to hire ${spec.label}.`);
      return;
    }

    playNodeAdvanceSfx(specialistId !== "empty");
    applyV3Mutation((draft, now) => {
      const nextTree = ensureSkillTreeState(draft.v3_skill_tree);
      const nextBranch = {
        ...nextTree.branches[activeBranch],
        nodes: [...nextTree.branches[activeBranch].nodes],
      };
      nextBranch.nodes[slotIdx] = specialistId;
      nextTree.branches[activeBranch] = nextBranch;
      draft.v3_skill_tree = nextTree;
      draft.v3_skill_tree_customized = true;
      if (specialistId !== "empty") {
        (draft as any).skills_upgraded_count = Number((draft as any).skills_upgraded_count || 0) + 1;
      }

      if (cost > 0) {
        addCash(draft, "clean", BigInt(-cost));
        recordCash(
          draft,
          now,
          -cost,
          "clean",
          "Specialist Skill Tree",
          `Hired ${spec.label} in ${nextBranch.name} (S${slotIdx + 1})`
        );
      }
    });

    pushFeedback(
      specialistId === "empty" ? "SPECIALIST DISMISSED" : `${spec.label.toUpperCase()} HIRED`,
      specialistId === "empty" ? "gold" : "emerald"
    );
    setSelectedSlot(null);
  };

  const crewList = Array.isArray(player.crew) ? player.crew : [];
  const crewWithVices = crewList
    .map((c: any) => ({ crew: c, vice: resolveCrewVice(c) }))
    .filter((entry) => entry.vice !== null);

  const handleClearVice = (
    crewId: string,
    crewName: string,
    costClean: number,
    cureMethod: string
  ) => {
    if (cleanCash < costClean) {
      toast.error(`Need ${cedi(costClean)} clean cash for ${cureMethod}.`);
      return;
    }
    playCoinClink(3);
    applyV3Mutation((draft, now) => {
      addCash(draft, "clean", BigInt(-costClean));
      recordCash(draft, now, -costClean, "clean", "Specialist Coaching", `${cureMethod} for ${crewName}`);
      draft.crew = (draft.crew || []).map((c: any) =>
        c.id === crewId ? { ...c, viceCleared: true, flaw: "Disciplined" } : c
      );
    });
    pushFeedback(`${crewName.split(" ")[0].toUpperCase()} DISCIPLINED`, "emerald");
    toast.success(`${crewName} completed ${cureMethod}! Flaw penalty permanently cleared.`);
  };

  return (
    <div className="space-y-4 pb-4" data-testid="boss-specialist-skill-tree">
      {/* Specialist Skill Tree Panel */}
      <div className="rounded-xl border border-white/12 bg-[#111622] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <GitBranch className="h-4 w-4 shrink-0 text-[#F5A623]" />
            <h3 className="font-display text-sm font-bold tracking-tight text-zinc-100">
              Boss Specialist Skill Tree (24 Nodes)
            </h3>
          </div>
          <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
            {evalSummary.totalHired}/{evalSummary.totalSlots} Hired · +{evalSummary.totalYieldBonusPct}% Yield · -{evalSummary.totalHeatReductionPct}% Heat ·{" "}
            {evalSummary.totalLinks} Links
          </span>
        </div>

        {/* 3 Skill Tree Branch Tabs */}
        <div
          className="grid grid-cols-3 gap-1.5"
          role="tablist"
          aria-label="Specialist Skill Tree Branches"
        >
          {BRANCH_ORDER.map((bId) => {
            const meta = SKILL_BRANCH_META[bId];
            const on = activeBranch === bId;
            return (
              <button
                key={bId}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setActiveBranch(bId);
                  setSelectedSlot(null);
                }}
                data-testid={`skill-branch-tab-${bId}`}
                className={`min-h-[44px] rounded-lg border px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                  on
                    ? "bg-[#1A2233] text-zinc-100"
                    : "border-white/10 bg-[#0B0F18] text-zinc-400 hover:text-zinc-200"
                }`}
                style={
                  on
                    ? {
                        borderColor: meta.accent,
                        color: meta.accent,
                        backgroundColor: `${meta.accent}18`,
                      }
                    : undefined
                }
              >
                {meta.shortName}
              </button>
            );
          })}
        </div>

        {/* 2x4 Connected Orthogonal Specialist Skill Tree Grid */}
        <div className="relative py-1">
          {/* SVG Skill Tree Branch Connectors behind nodes */}
          <svg
            viewBox="0 0 400 180"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {ALL_ORTHOGONAL_EDGES.map(([a, b]) => {
              const p1 = getGridNodeCenter(a);
              const p2 = getGridNodeCenter(b);
              const key = `${a}-${b}`;
              const isLinked = activeLinkKeys.has(key);
              return (
                <line
                  key={key}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={isLinked ? "#34D399" : "rgba(255,255,255,0.09)"}
                  strokeWidth={isLinked ? 3 : 1.5}
                  strokeDasharray={isLinked ? undefined : "4 4"}
                />
              );
            })}
          </svg>

          <div className="relative z-10 grid grid-cols-4 gap-2">
            {branchState.nodes.map((slotType, idx) => {
              const spec = SPECIALIST_CATALOG[slotType] || SPECIALIST_CATALOG.empty;
              const isHired = slotType !== "empty";
              const hasLink = branchEval.links.some((l) => l.fromIdx === idx || l.toIdx === idx);
              const isSelected = selectedSlot === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedSlot(isSelected ? null : idx)}
                  data-testid={`skill-node-${activeBranch}-${idx}`}
                  aria-pressed={isSelected}
                  className={`flex min-h-[78px] flex-col items-start justify-between rounded-lg border p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623] ${
                    isSelected
                      ? "border-[#F5A623] bg-[#1F1A10]"
                      : hasLink
                        ? "border-emerald-500/50 bg-[#0F2420]"
                        : isHired
                          ? "border-white/20 bg-[#141B29] hover:border-white/35"
                          : "border-white/10 bg-[#0B0F18] hover:border-white/25"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="font-mono text-[10px] text-zinc-500">S{idx + 1}</span>
                    {hasLink ? (
                      <Link2 className="h-3 w-3 shrink-0 text-emerald-400" />
                    ) : !isHired ? (
                      <UserPlus className="h-3 w-3 shrink-0 text-zinc-600" />
                    ) : null}
                  </div>
                  <div className="w-full space-y-0.5">
                    <div
                      className={`text-[11px] font-bold leading-tight line-clamp-2 ${
                        isHired ? "text-zinc-100" : "text-zinc-400"
                      }`}
                    >
                      {spec.label}
                    </div>
                    <div className="text-[9.5px] text-zinc-500 truncate">
                      {isHired ? `+${Math.round(spec.baseYieldBonus * 100)}% Base` : "Hire"}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {evalSummary.totalHired === 0 && selectedSlot === null && (
          <p className="text-xs text-zinc-400">
            All 24 specialist nodes start open. Select any node above to hire your first specialist using clean cash.
          </p>
        )}

        {/* Hire Specialist Drawer for Selected Node */}
        {selectedSlot !== null && (
          <div
            className="rounded-lg border border-[#F5A623]/40 bg-[#0B0F18] p-3 space-y-2.5"
            data-testid="skill-node-hire-panel"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#F5A623]">
                Hire Specialist · Node S{selectedSlot + 1} ({branchMeta.name})
              </span>
              <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                Clean: {cedi(cleanCash)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {BRANCH_SPECIALISTS[activeBranch].map((specId) => {
                const spec = SPECIALIST_CATALOG[specId];
                const isCurrent = branchState.nodes[selectedSlot] === specId;
                const isDismiss = specId === "empty";
                const previewLinks = previewHireSynergies(branchState, selectedSlot, specId);
                const canAfford = isDismiss || cleanCash >= spec.hireCost;

                return (
                  <button
                    key={specId}
                    type="button"
                    onClick={() => handleHireSpecialist(selectedSlot, specId)}
                    data-testid={`hire-specialist-${specId}`}
                    className={`flex min-h-[48px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                      isCurrent
                        ? "border-[#F5A623]/60 bg-[#F5A623]/12 text-[#F5A623]"
                        : isDismiss
                          ? "border-white/10 bg-white/[0.02] text-zinc-300 hover:border-rose-400/50 hover:text-rose-300"
                          : previewLinks.length > 0
                            ? "border-emerald-500/40 bg-emerald-950/20 text-zinc-100 hover:border-emerald-400"
                            : "border-white/12 bg-white/[0.03] text-zinc-100 hover:border-[#F5A623]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        {isDismiss ? "Dismiss Specialist" : spec.label}
                      </div>
                      <div className="text-[10.5px] text-zinc-400 truncate">
                        {isDismiss
                          ? "Vacate this skill node"
                          : previewLinks.length > 0
                            ? `Links with ${previewLinks.map((p) => p.neighborLabel).join(", ")}`
                            : `${spec.roleTitle} · +${Math.round(spec.baseYieldBonus * 100)}% Yield`}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        isCurrent
                          ? "text-[#F5A623]"
                          : isDismiss
                            ? "text-zinc-400"
                            : canAfford
                              ? "text-emerald-400"
                              : "text-rose-400"
                      }`}
                    >
                      {isCurrent ? (
                        "Active"
                      ) : isDismiss ? (
                        <>
                          <UserMinus className="h-3.5 w-3.5" />
                          Clear
                        </>
                      ) : (
                        cedi(spec.hireCost)
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Specialist Synergy Links */}
        {branchEval.links.length > 0 && (
          <div className="space-y-1.5 border-t border-white/10 pt-3">
            <div className="text-[11px] font-semibold text-zinc-400">
              Active Specialist Synergies
            </div>
            {branchEval.links.map((lk, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs text-emerald-300">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{lk.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Specialist Discipline & Crew Vices Section */}
      <div
        className="rounded-xl border border-white/12 bg-[#111622] p-4 space-y-3"
        data-testid="specialist-discipline-panel"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
            <h3 className="font-display text-sm font-bold tracking-tight text-zinc-100">
              Specialist Discipline & Crew Vices
            </h3>
          </div>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            {crewWithVices.length} Active
          </span>
        </div>

        {crewWithVices.length === 0 ? (
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <UserCheck className="h-4 w-4 shrink-0" />
            <span>All active crew specialists are disciplined with zero vice penalties.</span>
          </div>
        ) : (
          <div className="space-y-2">
            {crewWithVices.map(({ crew, vice }) =>
              vice ? (
                <div
                  key={crew.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0B0F18] p-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-zinc-100 truncate">
                      {crew.name} · <span className="text-rose-400">{vice.name}</span>
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {vice.penaltyLabel} · Coach via {vice.cureMethod}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleClearVice(crew.id, crew.name, vice.clearCostClean, vice.cureMethod)
                    }
                    className="min-h-[44px] rounded-lg bg-[#2DD4BF] px-3 py-2 text-xs font-bold text-[#071514] transition-transform active:scale-[0.98] whitespace-nowrap shrink-0"
                  >
                    Coach ({cedi(vice.clearCostClean)})
                  </button>
                </div>
              ) : null
            )}
          </div>
        )}
      </div>
    </div>
  );
}
