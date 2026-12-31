import { useEffect } from "react";
import { toast } from "../../../lib/toastGate";
import { Flame, CheckCircle2, Gift, RefreshCw, ClipboardList } from "lucide-react";
import { useGamePick } from "../../../store/game";
import { cedi } from "../../../lib/fmt";
import { Btn, Bar } from "../../../components/game/ui";
import EnemyCrewStrip from "../../../components/game/EnemyCrewStrip";
import { buildDailyContractEnemyProfile } from "../../../lib/enemyLoadout";
export default function Daily() {
  const { player: p, derived: d, act, markViewSeen } = useGamePick("player", "derived", "act", "markViewSeen");
  const st = p.streak || { count: 1, grace_used: false };
  useEffect(() => {if (markViewSeen) markViewSeen("more_daily");}, [markViewSeen]);
  const isClaimed = Boolean(p.daily?.login_claimed);
  const nextStreak = isClaimed ? (st.count || 1) : ((st.count || 0) + 1);
  const rewardClean = d?.scaled?.daily || Math.max(100 * nextStreak, Math.floor((d?.net_income || 100) * 0.15 * Math.min(10, nextStreak)));
  return (
    <div className="space-y-2.5">
      <div className="rounded-[6px] border border-gold/40 bg-surface p-2.5 space-y-2" data-testid="streak-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-[5px] border border-blood/35 bg-blood/10 text-blood shrink-0">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl leading-none text-gold tabular-nums" data-testid="streak-count">{st.count}</span>
                <span className="text-[10px] font-mono uppercase text-zinc-400">Day Streak</span>
              </div>
              <div className="text-[10px] font-mono text-zinc-500">
                Grace:{" "}
                <b className={st.grace_used ? "text-blood" : "text-kgreen"} data-testid="streak-grace">
                  {st.grace_used ? "used" : "available"}
                </b>
              </div>
            </div>
          </div>
          {isClaimed ? (
            <div className="inline-flex items-center gap-1 rounded-[5px] border border-kgreen/35 bg-kgreen/10 px-2 py-1 text-[10px] font-mono font-bold text-kgreen" data-testid="streak-claimed-badge">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Claimed</span>
            </div>
          ) : (
            <Btn
              variant="gold"
              size="sm"
              onClick={() => {
                act("daily_claim", {}, {
                  onResult: (res) => {toast.success(`Day ${res?.streak || nextStreak} Login Streak received! +GH₵${(res?.reward || rewardClean).toLocaleString()} dirty cash deposited to Statement.`);}
                });
              }}
              data-testid="daily-streak-claim-btn"
            >
              <Gift className="h-3.5 w-3.5" />
              <span>+{cedi(rewardClean)}</span>
            </Btn>
          )}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className={`h-1.5 rounded-full ${i < (st.count % 7 || (st.count ? 7 : 0)) ? "bg-gold" : "bg-zinc-800"}`} />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
          <ClipboardList className="h-3.5 w-3.5 text-gold" />
          <span>Contracts</span>
        </div>
        <button
          type="button"
          data-testid="contract-refresh-btn"
          onClick={() => {act("contract_refresh", {}, {onResult: () => {toast.success("Issued fresh Syndicate Contracts.");},});}}
          className="btn-press inline-flex items-center gap-1 rounded-[5px] border border-zinc-800 bg-surface px-2 py-1 text-[10px] font-mono font-bold uppercase text-gold hover:border-gold/60"
          title="Request New Syndicate Contracts"
        >
          <RefreshCw className="h-3 w-3" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="space-y-1.5">
        {p.daily.contracts.map((c) => {
          const done = c.progress >= c.target;
          const targetProfile = buildDailyContractEnemyProfile(c, p?.level || 1);
          return (
            <div
              key={c.idx}
              data-testid={`contract-${c.idx}`}
              className={`rounded-[6px] border p-2.5 space-y-2 ${
                c.claimed ? "border-zinc-800 bg-surface/60 opacity-75" : done ? "border-kgreen/45 bg-kgreen/5" : "border-zinc-800 bg-surface"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-100 truncate">{c.label}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[10px] font-mono tabular-nums text-zinc-400">
                    <span>{Math.min(c.progress, c.target).toLocaleString()} / {c.target.toLocaleString()}</span>
                    <span className="text-gold">+{cedi(c.reward_clean)}</span>
                  </div>
                </div>
                <Btn
                  size="sm"
                  variant={done && !c.claimed ? "green" : "ghost"}
                  disabled={!done || c.claimed}
                  onClick={() => act("contract_claim", { idx: c.idx })}
                  data-testid={`contract-claim-btn-${c.idx}`}
                >
                  {c.claimed ? "Done" : "Claim"}
                </Btn>
              </div>
              <Bar pct={(c.progress / c.target) * 100} color={done ? "green" : "gold"} />
              <EnemyCrewStrip profile={targetProfile} compact />
            </div>
          );
        })}
      </div>
    </div>
  );
}
