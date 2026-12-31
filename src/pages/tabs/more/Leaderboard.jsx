import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { toast } from "../../../lib/toastGate";
import { Swords, TrendingUp, TrendingDown, Minus, Crown, RefreshCw, Users, Activity } from "lucide-react";
import { api, errMsg } from "../../../lib/api";
import { subscribeServerEvents } from "../../../lib/server";
import { useGamePick } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { cedi, fmt, money } from "../../../lib/fmt";
import { SectionTitle, Card, Btn } from "../../../components/game/ui";
import { getDivisionForPoints } from "../../../data/achievementsData";
import { fetchCompetitiveLeaderboard, clearProfileCache, executeRankedClash } from "../../../lib/multiplayer";
import { calcPower } from "../../../engine/gameEngine";
const SCOPES = [["national", "National"], ["district", "My District"], ["season", "Season"], ["power", "Power"], ["minigames", "Crew Ops"],];
const VIEW_MODES = [["combined", "Top + Rivals"], ["players", "Real Players"], ["top", "Top 15"], ["bracket", "My Bracket"],];
export default function Leaderboard({ embedded = false, onAfterClash }) {
  const { player: p, derived: d, config, act, saveCloudNow } = useGamePick("player", "derived", "config", "act", "saveCloudNow");
  const now = useNow(1000);
  const [scope, setScope] = useState("national");
  const [viewMode, setViewMode] = useState("combined");
  const [board, setBoard] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [clashing, setClashing] = useState(false);
  const playerRef = useRef(p);
  playerRef.current = p;
  const reqSeqRef = useRef(0);
  const fetchBoard = useCallback((forceRefresh = false) => {
    const seq = ++reqSeqRef.current;
    if (forceRefresh) setRefreshing(true);
    fetchCompetitiveLeaderboard(scope, playerRef.current, { forceRefresh })
      .then((res) => {
        if (seq !== reqSeqRef.current) return;
        if (res && Array.isArray(res.rows) && res.rows.length > 0) {setBoard(res);} else {api .get("/leaderboard", { params: { scope } }) .then((r) => {if (seq === reqSeqRef.current) setBoard(r.data);}) .catch((e) => {if (seq === reqSeqRef.current) toast.error(errMsg(e));});}
      })
      .catch(() => {
        if (seq !== reqSeqRef.current) return;
        api .get("/leaderboard", { params: { scope } }) .then((r) => {if (seq === reqSeqRef.current) setBoard(r.data);})
          .catch(() => {if (seq === reqSeqRef.current) toast.error("Could not load competitive leaderboards");});
      })
      .finally(() => {if (forceRefresh && seq === reqSeqRef.current) setRefreshing(false);});
  }, [scope]);
  useEffect(() => {fetchBoard(false);}, [fetchBoard, p?.season?.points, p?.clean, p?.dirty, p?.district, d?.power, p?.ranked_wins]);
  useEffect(() => {
    let lastRefreshAt = 0;
    const unsub = subscribeServerEvents(["profile"], () => {
      const t = Date.now();
      if (t - lastRefreshAt < 60_000) return;
      lastRefreshAt = t;
      clearProfileCache();
      fetchBoard(false);
    });
    return () => {unsub();};
  }, [fetchBoard]);
  const rows = board?.rows || null;
  const totalSyndicates = board?.totalSyndicates || rows?.length || 15000;
  const myRow = rows?.find((r) => r.me);
  const myRank = board?.myRank || myRow?.rank || null;
  const percentile = board?.percentile;
  const myDiv = getDivisionForPoints(p?.season?.points || 0);
  const clashCdLeft = Math.max(0, Math.ceil((p?.ranked_clash_cd || 0) - now));
  const myPow = p ? calcPower(p) : Math.max(10, Number(d?.power || 50));
  const nextRival = useMemo(() => {
    if (!rows || !myRow || myRow.rank <= 1) return null;
    const exact = rows.find((r) => r.rank === myRow.rank - 1);
    if (exact) return exact;
    const ahead = rows.filter((r) => r.rank < myRow.rank);
    return ahead.length ? ahead[ahead.length - 1] : null;
  }, [rows, myRow]);
  const visibleRows = useMemo(() => {
    if (!rows) return null;
    if (viewMode === "players") {return rows .filter((r) => r.isRealPlayer) .map((r, i) => (i === 0 ? { ...r, dividerBefore: false } : r));}
    if (viewMode === "top") return rows.filter((r) => r.rank <= 15);
    if (viewMode === "bracket" && myRank) {return rows .filter((r) => Math.abs(r.rank - myRank) <= 8 || r.me) .map((r, i) => (i === 0 ? { ...r, dividerBefore: false } : r));}
    return rows;
  }, [rows, viewMode, myRank]);
  const getDisplayNw = (r) => {return Number(r?.nw_score || 0);};
  const formatScore = (r) => {
    if (scope === "season") return `${fmt(r.season?.points || 0)} pts`;
    if (scope === "power") return `${fmt(r.power || 0)} PWR`;
    if (scope === "minigames") return `${fmt(r.minigames_score || 0)} pts`;
    return cedi(getDisplayNw(r));
  };
  const getGapText = () => {
    if (!myRow) return null;
    if (myRow.rank === 1) return "You are #1 Supreme Sovereign in this bracket!";
    if (!nextRival) return null;
    const rivalLabel = nextRival.name.split(" (")[0];
    if (scope === "season") {const diff = Math.max(1, Number(nextRival.season?.points || 0) - Number(myRow.season?.points || 0)); return `${fmt(diff)} pts behind #${fmt(nextRival.rank)} ${rivalLabel}`;}
    if (scope === "power") {const diff = Math.max(1, Number(nextRival.power || 0) - Number(myRow.power || 0)); return `${fmt(diff)} PWR behind #${fmt(nextRival.rank)} ${rivalLabel}`;}
    if (scope === "minigames") {const diff = Math.max(1, Number(nextRival.minigames_score || 0) - Number(myRow.minigames_score || 0)); return `${fmt(diff)} pts behind #${fmt(nextRival.rank)} ${rivalLabel}`;}
    const diff = Math.max(1, getDisplayNw(nextRival) - getDisplayNw(myRow));
    return `${cedi(diff)} behind #${fmt(nextRival.rank)} ${rivalLabel}`;
  };
  const handleRivalClash = async (r) => {
    if (r.me || clashing || clashCdLeft > 0) return;
    const rivalPower = Math.max(15, Number(r.power || 50));
    const rivalShortName = r.name.split(" (")[0];
    setClashing(true);
    try {
      const srv = await executeRankedClash(rivalShortName, rivalPower, () => saveCloudNow?.());
      if (!srv?.ok) {toast.error(srv?.error || "Ranked clash failed. Try again."); return;}
      const res = act("ranked_clash", {rival_id: r.id, rival_name: rivalShortName, rival_power: rivalPower, rival_points: Number(r.season?.points || 500), server: { won: srv.won, rival_power: srv.rival_power },});
      if (res?.ok && res?.result) {
        if (res.result.won) {toast.success(`Clashed & defeated #${fmt(r.rank)} ${rivalShortName}! +${fmt(res.result.points_delta)} Season Pts & ${money(res.result.bounty)}`);} else {toast.error(`Repelled by #${fmt(r.rank)} ${rivalShortName}! (${res.result.points_delta} Season Pts)`);}
        saveCloudNow?.().catch(() => {});
        fetchBoard(true);
        onAfterClash && onAfterClash();
      }
    } finally {setClashing(false);}
  };
  return (
    <div className="space-y-3 w-full max-w-full min-w-0">
      {!embedded && <SectionTitle kicker="Who runs the city" title="Competitive Leaderboards" />}
      <Card accent="gold" className="p-2.5 sm:p-3 w-full min-w-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 min-w-0">
          <div className="min-w-0 flex-1 basis-48">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-black uppercase tracking-wider text-gold">
              <span className="flex items-center gap-1 min-w-0"> <Crown className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{board?.bracketTitle || myDiv.name}</span> </span>
              {percentile !== undefined && (<> <span className="text-zinc-600">·</span> <span className="text-emerald-300 font-mono shrink-0">Top {percentile}%</span> </>)}
            </div>
            <div className="mt-0.5 flex items-baseline gap-2 flex-wrap">
              <span className="font-display text-xl sm:text-2xl font-bold text-zinc-100" data-testid="leaderboard-my-rank">Rank #{myRank ? fmt(myRank) : "—"}</span>
              <span className="text-xs font-mono text-zinc-400" data-testid="leaderboard-total-count">of {fmt(totalSyndicates)} Syndicates</span>
              <span className="text-xs font-mono text-emerald-300" data-testid="leaderboard-real-count"> · {fmt(board?.realPlayerCount || 1)} Real </span>
            </div>
            <div className="text-[11px] text-amber-300/90 font-mono mt-0.5 break-words">{getGapText()}</div>
          </div>
          <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-4 border-t border-zinc-800/70 pt-2 sm:border-t-0 sm:pt-0 text-left sm:text-right font-mono shrink-0">
            <div>
              <div className="text-[10px] uppercase text-zinc-400 flex items-center sm:justify-end gap-1"><Users className="h-3 w-3 text-emerald-400 shrink-0" /> Active Now</div>
              <div className="text-sm font-bold text-emerald-300"> {fmt(board?.onlineCount || 1520)} </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-zinc-400">Ranked Clash W/L</div>
              <div className="text-sm font-bold text-zinc-100">
                <span className="text-kgreen">{p?.ranked_wins || p?.pvp_stats?.wins || 0}W</span>
                {" - "}
                <span className="text-blood">{p?.ranked_losses || p?.pvp_stats?.losses || 0}L</span>
              </div>
            </div>
          </div>
        </div>
      </Card>
      {board?.liveFeed?.length > 0 && (
        <div className="w-full min-w-0 overflow-hidden rounded border border-zinc-800/90 bg-ink/80 px-2.5 sm:px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
            <span className="flex items-center gap-1 font-bold text-gold min-w-0">
              <Activity className="h-3 w-3 shrink-0" />
              <span className="truncate">Live Syndicate Activity</span>
              <span className="shrink-0 font-mono">({fmt(totalSyndicates)})</span>
            </span>
            <span className="font-mono text-zinc-500 shrink-0"> {clashCdLeft > 0 ? `Clash CD ${clashCdLeft}s` : "Clash Ready"} </span>
          </div>
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 min-w-0">
            {board.liveFeed.slice(0, 2).map((ev) => (
              <div key={ev.id} className="min-w-0 truncate text-[11px] text-zinc-300 font-mono">
                <span className="text-gold font-semibold">{ev.actor}</span>{" "}
                <span className="text-zinc-400">{ev.action}</span>{" "}
                <span className="text-zinc-600">· {ev.agoText}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="space-y-1.5 w-full min-w-0">
        <div className="flex items-center gap-1 w-full min-w-0">
          <div className="grid grid-cols-5 gap-1 flex-1 min-w-0">
            {SCOPES.map(([id, l]) => (
              <button
                key={id}
                onClick={() => setScope(id)}
                data-testid={`leaderboard-scope-${id}`}
                className={`btn-press min-w-0 truncate border px-1 py-1.5 text-[9px] sm:text-[11px] font-extrabold uppercase transition-colors ${
                  scope === id ? "border-gold bg-gold text-ink" : "border-zinc-800 bg-surface text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <Btn variant="ghost" onClick={() => fetchBoard(true)} disabled={refreshing} className="py-1.5 px-2 text-[10px] shrink-0" title="Refresh live player standings" >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          </Btn>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 w-full min-w-0">
          {VIEW_MODES.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setViewMode(id)}
              data-testid={`leaderboard-view-${id}`}
              className={`min-w-0 truncate border px-1.5 py-1 text-[10px] font-bold uppercase tracking-wide transition-colors ${
                viewMode === id ? "border-amber-500/70 bg-amber-950/30 text-amber-200" : "border-zinc-800/80 bg-ink text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-1 w-full min-w-0" data-testid="leaderboard-list">
        {visibleRows?.map((r) => {
          const isTop3 = r.rank <= 3;
          const districtName = config.districts.find((dist) => dist.id === r.district)?.name || r.district;
          const rowPower = r.me ? myPow : r.power;
          const winOdds = rowPower ? Math.min(95, Math.max(8, Math.round((myPow / (myPow + rowPower)) * 100))) : 50;
          const canClash = !r.me && (!myRank || Math.abs(r.rank - myRank) <= 12 || r.rank <= 15);
          return (
            <div key={r.id || r.rank} className="space-y-1 min-w-0 w-full">
              {r.dividerBefore && r.dividerLabel && (
                <div className="my-1.5 flex items-center gap-2 px-1 text-[10px] font-mono text-zinc-500 min-w-0">
                  <div className="h-[1px] flex-1 bg-zinc-800" />
                  <span className="truncate">{r.dividerLabel}</span>
                  <div className="h-[1px] flex-1 bg-zinc-800" />
                </div>
              )}
              <div
                className={`flex items-center gap-2 sm:gap-2.5 rounded border px-2 sm:px-3 py-2 sm:py-2.5 transition-all w-full min-w-0 overflow-hidden ${
                  r.me ? "border-gold bg-gold/10 shadow-[0_0_12px_rgba(212,175,55,0.15)]" : isTop3 ? "border-amber-500/40 bg-surface2" : "border-zinc-800/90 bg-ink"
                }`}
                data-testid={`leaderboard-row-${r.rank}`}
              >
                <div className="flex min-w-[2.5rem] sm:min-w-[3rem] flex-col items-center justify-center shrink-0">
                  <span className={`font-display text-xs sm:text-base font-bold leading-none ${r.rank === 1 ? "text-gold" : r.rank === 2 ? "text-zinc-200" : r.rank === 3 ? "text-amber-500" : "text-zinc-400"}`} >
                    #{fmt(r.rank)}
                  </span>
                  <span className="mt-0.5 flex items-center text-[8px] font-mono">
                    {r.trend > 0 ? (
                      <span className="text-kgreen flex items-center"><TrendingUp className="h-2.5 w-2.5" /></span>
                    ) : r.trend < 0 ? (<span className="text-blood flex items-center"> <TrendingDown className="h-2.5 w-2.5" /> </span>) : (<Minus className="h-2.5 w-2.5 text-zinc-600" />)}
                  </span>
                </div>
                <div className="min-w-0 flex-1 overflow-hidden">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className={`inline-block h-2 w-2 rounded-full shrink-0 ${r.isOnline ? "bg-emerald-400" : "bg-zinc-600"}`} title={r.isOnline ? "Active Online" : "Offline"} />
                    <span className={`truncate text-xs sm:text-sm font-bold min-w-0 ${r.me ? "text-gold" : "text-zinc-100"}`}>{r.name}</span>
                    {r.me && <span className="text-xs sm:text-sm font-bold text-gold shrink-0">(you)</span>}
                    {r.isRealPlayer && !r.me && (<span className="text-[10px] font-bold uppercase text-emerald-300 shrink-0"> · Player </span>)}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[9px] sm:text-[10px] text-zinc-400 font-mono">
                    <span>LV {r.level}</span>
                    <span>·</span>
                    <span className="text-zinc-300 truncate max-w-[100px] sm:max-w-none">{districtName}</span>
                    {rowPower && (<> <span>·</span> <span className="text-amber-400 font-bold">{fmt(rowPower)} PWR</span> </>)}
                    {r.prestige?.count > 0 && (<> <span>·</span> <span className="text-violet-300">★×{r.prestige.count}</span> </>)}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-2 shrink-0">
                  <div className="text-right">
                    <div className="font-display text-xs sm:text-base font-bold text-zinc-100 whitespace-nowrap">{formatScore(r)}</div>
                    {scope !== "season" && (<div className="text-[9px] font-mono text-gold/80 whitespace-nowrap"> {fmt(r.season?.points || 0)} season pts </div>)}
                  </div>
                  {canClash && (
                    <button
                      type="button"
                      onClick={() => handleRivalClash(r)}
                      disabled={clashing || clashCdLeft > 0}
                      title={`Ranked Clash (${winOdds}% win odds)`}
                      data-testid={`leaderboard-clash-${r.rank}`}
                      className={`btn-press flex items-center gap-1 border px-1.5 py-0.5 sm:px-2 sm:py-1 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                        clashCdLeft > 0 ? "border-zinc-800 bg-zinc-900 text-zinc-500" : "border-blood/70 bg-blood/20 text-red-200 hover:bg-blood hover:text-white"
                      }`}
                    >
                      <Swords className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                      {clashCdLeft > 0 ? `${clashCdLeft}s` : `${winOdds}%`}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {viewMode === "players" && visibleRows && visibleRows.length <= 1 && (
          <div className="rounded border border-zinc-800/80 bg-ink/70 p-3 text-center text-[11px] text-zinc-400">
            Showing active human bosses on this board. Other signed-in players appear here automatically as they join and build their syndicates.
          </div>
        )}
        {!visibleRows && (<div className="bg-ink p-6 text-center text-xs text-zinc-500"> Loading 15,000+ syndicate standings... </div>)}
      </div>
    </div>
  );
}
