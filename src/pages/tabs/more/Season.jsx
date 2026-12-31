import { useEffect, useState, useCallback, useMemo } from "react";
import { toast } from "../../../lib/toastGate";
import { Trophy, Swords, Shield, Crown, Flame, CheckCircle2, Gift, Sparkles, Ticket, Dumbbell } from "lucide-react";
import { api, errMsg } from "../../../lib/api";
import { executeRankedClash } from "../../../lib/multiplayer";
import { useGame } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { dur, fmt, money } from "../../../lib/fmt";
import { Bar, Btn, Chip } from "../../../components/game/ui";
import { RANKING_DIVISIONS, SEASON_MILESTONES, getDivisionForPoints } from "../../../data/achievementsData";
import { calcPower } from "../../../engine/gameEngine";
import Leaderboard from "./Leaderboard";
import Pass from "./Pass";
import TurfWarD3Map from "../../../components/game/TurfWarD3Map";

export default function Season() {
  const p = useGame((s) => s.player);
  const d = useGame((s) => s.derived);
  const act = useGame((s) => s.act);
  const setTab = useGame((s) => s.setTab);
  const busy = useGame((s) => s.busy);
  const saveCloudNow = useGame((s) => s.saveCloudNow);
  const now = useNow();
  const [data, setData] = useState(null);
  const [subTab, setSubTab] = useState("all");
  const [turfFilter, setTurfFilter] = useState("all");
  const [clashing, setClashing] = useState(false);

  const fetchSeason = useCallback(() => {
    api.get("/season").then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e)));
  }, []);

  useEffect(() => {
    fetchSeason();
  }, [fetchSeason, p?.season?.points, p?.ranked_wins, p?.player_plots, p?.gang_reputation]);

  const pts = Number(p?.season?.points || 0);
  const divInfo = getDivisionForPoints(pts);
  const curDiv = divInfo?.current || divInfo || RANKING_DIVISIONS[0] || {
    id: "street_runner",
    name: "Division VI · Street Runner",
    color: "text-zinc-300",
    border: "border-zinc-700",
    bg: "bg-zinc-900/80",
    perkPct: 0,
  };
  const curDivColor = curDiv.color || curDiv.badgeColor || "text-zinc-300";
  const curDivBorder = curDiv.border || curDiv.borderColor || "border-zinc-700";
  const curDivBg = curDiv.bg || curDiv.bgColor || "bg-zinc-900/80";
  const curDivPerkPct = curDiv.perkPct ?? 0;
  const nextDiv = divInfo?.next || RANKING_DIVISIONS.find((r) => r.minPoints > pts) || null;
  const pointsToNext = divInfo?.pointsToNext ?? (nextDiv ? Math.max(0, nextDiv.minPoints - pts) : 0);
  const divPct =
    divInfo?.pct ??
    (nextDiv
      ? Math.min(100, Math.round(((pts - (curDiv.minPoints || 0)) / Math.max(1, nextDiv.minPoints - (curDiv.minPoints || 0))) * 100))
      : 100);

  const claimedMilestones = Array.isArray(p?.season_milestones_claimed) ? p.season_milestones_claimed : [];
  const claimableCount = SEASON_MILESTONES.filter((m) => pts >= m.points && !claimedMilestones.includes(m.id)).length;
  const myPower = p ? calcPower(p) : Math.max(10, Number(d?.power || 10));
  const clashCdLeft = Math.max(0, Math.ceil((p?.ranked_clash_cd || 0) - now));

  const handleDistrictBossClash = async (turf) => {
    if (turf.controlledByMe || busy || clashing || clashCdLeft > 0) return;
    const rivalPower = turf.bossPower || Math.round(myPower * 1.05);
    setClashing(true);
    try {
      const srv = await executeRankedClash(turf.boss, rivalPower, () => saveCloudNow?.());
      if (!srv?.ok) {
        toast.error(srv?.error || "Ranked clash failed. Try again.");
        return;
      }
      const res = act("ranked_clash", {
        rival_id: `district_boss_${turf.id}`,
        rival_name: turf.boss,
        rival_power: rivalPower,
        rival_points: turf.bossPoints || 2000,
        server: { won: srv.won, rival_power: srv.rival_power },
      });
      if (res?.ok && res?.result) {
        if (res.result.won) {
          toast.success(`Turf Victory vs ${turf.boss}! +${fmt(res.result.points_delta)} Season Pts & ${money(res.result.bounty)}`);
        } else {
          toast.error(`Repelled by ${turf.boss}! (${res.result.points_delta} Season Pts)`);
        }
        saveCloudNow?.().catch(() => {});
        fetchSeason();
      }
    } finally {
      setClashing(false);
    }
  };

  const handleClaimMilestone = (m) => {
    const res = act("claim_season_milestone", { id: m.id });
    if (res?.ok) {
      const mLabel = m.label || m.title;
      const mSp = res?.result?.sp ?? m.sp ?? m.reward_ap ?? 1;
      toast.success(`Milestone "${mLabel}" claimed: +${mSp} SP for Crew Training!`);
    }
  };

  const allTurfs = useMemo(() => (Array.isArray(data?.turf) ? data.turf : []), [data?.turf]);
  const myTurf = useMemo(
    () => allTurfs.find((t) => t.isHome || t.id === "zone_21") || allTurfs.find((t) => t.unlockedByMe) || allTurfs[0],
    [allTurfs]
  );
  const controlledTurfsCount = useMemo(() => allTurfs.filter((t) => t.controlledByMe).length, [allTurfs]);
  const unlockedTurfsCount = useMemo(() => allTurfs.filter((t) => t.unlockedByMe).length, [allTurfs]);

  const filteredTurfs = useMemo(() => {
    if (turfFilter === "controlled") return allTurfs.filter((t) => t.controlledByMe);
    if (turfFilter === "unlocked") return allTurfs.filter((t) => t.unlockedByMe);
    if (turfFilter === "all") return allTurfs;
    const tierNum = Number(turfFilter);
    return allTurfs.filter((t) => t.tier === tierNum);
  }, [allTurfs, turfFilter]);

  return (
    <div className="space-y-2.5 w-full max-w-full min-w-0">
      <div className="w-full min-w-0 overflow-hidden rounded-[6px] border border-gold/40 bg-surface p-2.5 space-y-2" data-testid="season-my-points">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Crown className={`h-4 w-4 shrink-0 ${curDivColor}`} />
            <span className="font-display text-xl text-gold tabular-nums leading-none">{fmt(pts)}</span>
            <span className={`rounded-[4px] border px-1.5 py-0.5 text-[9px] font-bold uppercase truncate ${curDivBorder} ${curDivBg} ${curDivColor}`}>{curDiv.name}</span>
          </div>
          {data && (
            <span className="shrink-0 rounded-[4px] border border-zinc-800 bg-ink/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 tabular-nums" data-testid="season-ends">
              S{data.season} · {dur(data.ends - now)}
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 divide-x divide-zinc-800 rounded-[5px] border border-zinc-800 bg-ink/70 text-center font-mono text-[11px] tabular-nums">
          <div className="py-1 px-1" title="Turfs Held">
            <span className="text-[9px] uppercase text-zinc-500 mr-1">Turf</span>
            <b className="text-gold">{controlledTurfsCount}/{allTurfs.length || 33}</b>
          </div>
          <div className="py-1 px-1" title="PvP Wins / Losses">
            <span className="text-[9px] uppercase text-zinc-500 mr-1">PvP</span>
            <b className="text-emerald-400">{p?.pvp_stats?.wins || 0}</b>/<b className="text-red-400">{p?.pvp_stats?.losses || 0}</b>
          </div>
          <div className="py-1 px-1" title="Power">
            <span className="text-[9px] uppercase text-zinc-500 mr-1">Pwr</span>
            <b className="text-amber-300">{fmt(myPower)}</b>
          </div>
        </div>
        <div className="min-w-0">
          <div className="mb-1 flex items-center justify-between gap-1 text-[10px]">
            <span className="text-zinc-400 min-w-0 truncate">
              {nextDiv ? `${nextDiv.name} (${fmt(pointsToNext)} pts)` : "Supreme Kingpin"} · +{curDivPerkPct}% Rep
            </span>
            <span className="font-mono text-gold shrink-0 tabular-nums">{divPct}%</span>
          </div>
          <Bar pct={divPct} color="gold" />
        </div>
        {myTurf && (
          <div className="border-t border-zinc-800/80 pt-1.5 text-[10px] text-zinc-400 truncate">
            Home <b className="text-gold">{myTurf.code} · {myTurf.name}</b> ·{" "}
            {myTurf.controlledByMe ? (
              <span className="text-emerald-400 font-semibold">Kingpin ({myTurf.rep}% Rep)</span>
            ) : (
              <span>{myTurf.boss} ({fmt(myTurf.pointsGap)} pts gap)</span>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-5 gap-0.5 rounded-[7px] border border-zinc-800 bg-zinc-950/80 p-0.5 w-full min-w-0">
        {[
          { id: "all", label: "All", icon: Trophy },
          { id: "turf", label: "Turfs", icon: Shield },
          { id: "pass", label: "Pass", icon: Ticket },
          { id: "milestones", label: "Goals", icon: Gift, badge: claimableCount },
          { id: "leaderboard", label: "Rank", icon: Swords },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              title={tab.label}
              aria-label={tab.label}
              data-testid={`season-subtab-${tab.id}`}
              className={`btn-press relative flex min-w-0 h-8 items-center justify-center gap-1 rounded-[5px] px-1.5 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                active ? "bg-gold text-ink" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline truncate">{tab.label}</span>
              {tab.badge > 0 && (
                <span className={`font-mono text-[9px] font-black tabular-nums rounded px-1 ${active ? "bg-ink/20 text-ink" : "bg-blood text-white"}`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {subTab === "pass" && (
        <div className="rounded-[6px] border border-zinc-800 bg-surface p-2.5 w-full min-w-0">
          <Pass embedded />
        </div>
      )}

      {(subTab === "all" || subTab === "turf") && (
        <div className="space-y-3 w-full min-w-0">
          <TurfWarD3Map compact />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                Obuasi Turf Control ({filteredTurfs.length}/{allTurfs.length || 33})
              </div>
              <div className="text-[10px] text-zinc-500">
                Unlock plots &amp; push Rep to 55%+ or overtake the turf boss to hold control
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: "all", label: "All 33" },
                { id: "controlled", label: `Held (${controlledTurfsCount})` },
                { id: "unlocked", label: `Unlocked (${unlockedTurfsCount})` },
                { id: "1", label: "T1" },
                { id: "2", label: "T2" },
                { id: "3", label: "T3" },
                { id: "4", label: "T4" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTurfFilter(f.id)}
                  className={`btn-press border px-2 py-1 text-[10px] font-mono font-bold uppercase ${
                    turfFilter === f.id
                      ? "border-gold bg-gold/20 text-gold"
                      : "border-zinc-800 bg-surface text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 w-full min-w-0">
            {filteredTurfs.map((t) => {
              const isHome = Boolean(t.isHome || t.id === "zone_21");
              return (
                <div
                  key={t.id}
                  className={`border p-3 transition-colors min-w-0 overflow-hidden ${
                    t.controlledByMe
                      ? "border-emerald-500/70 bg-emerald-950/15"
                      : t.unlockedByMe
                      ? "border-gold/70 bg-surface2"
                      : "border-zinc-800 bg-surface"
                  }`}
                  data-testid={`season-district-${t.id}`}
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[10px] font-black text-amber-300">{t.code}</span>
                        <span className="font-display text-sm uppercase text-zinc-100 truncate">{t.name}</span>
                        {isHome && (
                          <span className="border border-gold/50 bg-gold/10 px-1 py-0.5 text-[8px] font-bold uppercase text-gold">
                            Home
                          </span>
                        )}
                        {!isHome && t.unlockedByMe && (
                          <span className="border border-emerald-500/40 bg-emerald-950/30 px-1 py-0.5 text-[8px] font-bold uppercase text-emerald-300">
                            Owned
                          </span>
                        )}
                        {t.contested && !t.controlledByMe && (
                          <span className="flex items-center gap-0.5 border border-amber-500/40 bg-amber-950/40 px-1 py-0.5 text-[8px] font-bold uppercase text-amber-300">
                            <Flame className="h-2.5 w-2.5" /> Contested
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] font-semibold text-gold">
                        {t.controlledByMe ? `${t.boss} (You)` : t.boss || "Unclaimed"}
                        <span className="ml-1.5 font-mono text-[10px] font-normal text-zinc-400">
                          · T{t.tier || 1} · {t.rep ?? 0}% Rep
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-xs font-bold text-zinc-200 whitespace-nowrap tabular-nums">{fmt(t.bossPoints || 0)} pts</div>
                      <div className="text-[9px] text-zinc-500 whitespace-nowrap font-mono tabular-nums">Pwr {fmt(t.bossPower || 120)}</div>
                    </div>
                  </div>
                  <div className="my-2">
                    <Bar pct={t.rep ?? t.share} color={t.controlledByMe ? "green" : t.unlockedByMe ? "gold" : "red"} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <span className="text-zinc-400 min-w-0 truncate">
                      {t.controlledByMe ? (
                        <span className="text-emerald-400">Holding #1 Spot · {t.landmarkFeature}</span>
                      ) : (
                        <span className="text-zinc-500">{fmt(t.pointsGap || 0)} pts behind boss</span>
                      )}
                    </span>
                    {!t.controlledByMe && (
                      <button
                        type="button"
                        onClick={() => handleDistrictBossClash(t)}
                        disabled={busy || clashing || clashCdLeft > 0}
                        data-testid={`clash-district-boss-${t.id}`}
                        className={`btn-press shrink-0 flex items-center gap-1 border px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${
                          clashCdLeft > 0 ? "border-zinc-800 bg-zinc-900 text-zinc-500" : "border-blood/70 bg-blood/20 text-red-200 hover:bg-blood hover:text-white"
                        }`}
                      >
                        <Swords className="h-3 w-3 shrink-0" />
                        {clashCdLeft > 0 ? `${clashCdLeft}s` : "Clash Boss"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(subTab === "all" || subTab === "milestones") && (
        <div className="space-y-3 border border-zinc-800 bg-surface p-2.5 sm:p-3 w-full min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold">
                <Sparkles className="h-3.5 w-3.5 shrink-0" /> Season Pass Milestones (SP Only)
              </div>
              <div className="text-[10px] text-zinc-400">
                Every milestone claim rewards SP only — spend SP in Crew to train operatives
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setTab("crew")}
                className="btn-press inline-flex items-center gap-1 border border-gold/50 bg-gold/10 px-2 py-1 text-[10px] font-mono font-bold text-gold hover:bg-gold/20 tabular-nums"
              >
                <Dumbbell className="h-3 w-3 shrink-0" />
                <span>{p?.skill_points || 0} SP</span>
              </button>
              <Chip>{claimedMilestones.length}/{SEASON_MILESTONES.length} Claimed</Chip>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 w-full min-w-0">
            {SEASON_MILESTONES.map((m) => {
              const unlocked = pts >= m.points;
              const claimed = claimedMilestones.includes(m.id);
              const pct = Math.min(100, Math.round((pts / m.points) * 100));
              const mLabel = m.label || m.title;
              const mSp = m.sp ?? m.reward_ap ?? 1;
              return (
                <div
                  key={m.id}
                  data-testid={`season-milestone-${m.id}`}
                  className={`flex flex-col justify-between border p-2.5 min-w-0 overflow-hidden ${
                    claimed ? "border-emerald-900/50 bg-emerald-950/10" : unlocked ? "border-gold bg-surface2" : "border-zinc-800 bg-ink/50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-xs uppercase text-zinc-100 truncate">{mLabel}</div>
                        <div className="text-[10px] text-zinc-400">Requires {fmt(m.points)} Season Pts</div>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <div className="text-xs font-black text-gold tabular-nums">+{mSp} SP</div>
                        <div className="text-[9px] text-zinc-400">Crew Training</div>
                      </div>
                    </div>
                    <div className="mt-2"><Bar pct={pct} color={claimed ? "green" : unlocked ? "gold" : "red"} /></div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-zinc-500 tabular-nums">{fmt(Math.min(pts, m.points))} / {fmt(m.points)} pts</span>
                    {claimed ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Claimed
                      </span>
                    ) : (
                      <Btn size="sm" variant={unlocked ? "gold" : "ghost"} disabled={!unlocked || busy} onClick={() => handleClaimMilestone(m)} data-testid={`claim-season-milestone-${m.id}`}>
                        {unlocked ? `Claim +${mSp} SP` : "Locked"}
                      </Btn>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-zinc-800 pt-2.5 min-w-0">
            <div className="mb-1.5 text-[10px] uppercase tracking-widest text-zinc-500">Competitive League Divisions</div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 w-full min-w-0">
              {RANKING_DIVISIONS.map((div) => {
                const isCurrent = div.id === curDiv.id;
                const reached = pts >= div.minPoints;
                const dBorder = div.border || div.borderColor || "border-zinc-700";
                const dBg = div.bg || div.bgColor || "bg-zinc-900/80";
                const dColor = div.color || div.badgeColor || "text-zinc-300";
                const dPerk = div.perkPct ?? 0;
                return (
                  <div key={div.id} className={`border p-2 text-[10px] min-w-0 overflow-hidden ${isCurrent ? `${dBorder} ${dBg}` : reached ? "border-zinc-700 bg-ink/70" : "border-zinc-800/70 bg-ink/30 opacity-60"}`}>
                    <div className={`font-bold uppercase break-words ${dColor}`}>{div.name}</div>
                    <div className="font-mono text-zinc-400 tabular-nums">{fmt(div.minPoints)}+ pts</div>
                    <div className="text-[9px] text-emerald-400">+{dPerk}% Respect</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {(subTab === "all" || subTab === "leaderboard") && (
        <div className="border border-zinc-800 bg-surface p-2 sm:p-3 w-full min-w-0 overflow-hidden">
          <Leaderboard embedded onAfterClash={fetchSeason} />
        </div>
      )}
    </div>
  );
}
