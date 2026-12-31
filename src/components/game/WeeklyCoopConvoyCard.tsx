import { useCallback, useEffect, useMemo, useState } from "react";
import { Crosshair, RefreshCw, ShieldAlert, Trophy, Users } from "lucide-react";
import { useGame } from "../../store/game";
import { calcPower } from "../../engine/gameEngine";
import { serverCall, serverGet } from "../../lib/server";
import { toast } from "../../lib/toastGate";

interface CoopContributor {
  uid: string;
  bossName: string;
  damage: number;
  strikes: number;
}

interface CoopProgress {
  weekKey: string;
  bossName: string;
  maxHp: number;
  currentHp: number;
  totalDamage: number;
  defeated: boolean;
  cooldownUntil: number;
  contributors: CoopContributor[];
}

function formatCooldown(msRemaining: number): string {
  const sec = Math.max(0, Math.ceil(msRemaining / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function WeeklyCoopConvoyCard() {
  const player = useGame((s) => s.player);
  const [data, setData] = useState<CoopProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [striking, setStriking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const strikePower = useMemo(() => {
    if (!player) return 2500;
    let rawPow = 40;
    try {
      rawPow = Math.max(10, Number(calcPower(player as any, Math.floor(Date.now() / 1000)) || 40));
    } catch {
      rawPow = Math.max(10, Number(player.level || 1) * 20);
    }
    return Math.max(2500, Math.min(25000, Math.round(rawPow * 35)));
  }, [player]);

  const loadProgress = useCallback(async () => {
    setLoading(true);
    setErr(null);
    const res = await serverGet("/api/syndicate/coop-progress");
    if (res?.ok) {
      setData({
        weekKey: String(res.weekKey || "THIS WEEK"),
        bossName: String(res.bossName || "Inspector-General Ironclad Convoy"),
        maxHp: Number(res.maxHp || 1_000_000),
        currentHp: Math.max(0, Number(res.currentHp ?? 1_000_000)),
        totalDamage: Math.max(0, Number(res.totalDamage || 0)),
        defeated: Boolean(res.defeated),
        cooldownUntil: Number(res.cooldownUntil || 0),
        contributors: Array.isArray(res.contributors) ? res.contributors : [],
      });
    } else {
      setErr(res?.status === 401 ? "Sign in to join the Weekly Syndicate Co-Op Convoy raid." : res?.error || "Server unreachable");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const cooldownRemainingMs = data?.cooldownUntil ? Math.max(0, data.cooldownUntil - nowMs) : 0;

  useEffect(() => {
    if (!data?.cooldownUntil || data.cooldownUntil <= Date.now()) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [data?.cooldownUntil]);

  const handleStrike = async () => {
    if (striking || !player) return;
    setStriking(true);
    const res = await serverCall("/api/syndicate/coop-progress", {
      damage: strikePower,
      bossName: player.name || "Obuasi Boss",
    });
    setStriking(false);
    if (res?.ok) {
      setNowMs(Date.now());
      setData({
        weekKey: String(res.weekKey || data?.weekKey || "THIS WEEK"),
        bossName: String(res.bossName || data?.bossName || "Inspector-General Ironclad Convoy"),
        maxHp: Number(res.maxHp || 1_000_000),
        currentHp: Math.max(0, Number(res.currentHp ?? 0)),
        totalDamage: Math.max(0, Number(res.totalDamage || 0)),
        defeated: Boolean(res.defeated),
        cooldownUntil: Number(res.cooldownUntil || 0),
        contributors: Array.isArray(res.contributors) ? res.contributors : data?.contributors || [],
      });
      toast.success(
        `Convoy Hit! Dealt ${Number(res.appliedDamage || strikePower).toLocaleString()} DMG to ${res.bossName || "Ironclad Convoy"}!`
      );
    } else {
      toast.error(res?.error || "Could not strike convoy");
      if (res?.status === 429) loadProgress();
    }
  };

  const hpPct = data ? Math.max(0, Math.min(100, (data.currentHp / Math.max(1, data.maxHp)) * 100)) : 100;

  return (
    <section
      className="rounded-xl border border-amber-500/35 bg-[#101521] p-3.5 text-zinc-100 space-y-3"
      data-testid="weekly-coop-convoy-card"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-[#F5A623]">
            <ShieldAlert className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F5A623]">
                Weekly Syndicate Co-Op Boss · {data?.weekKey || "LIVE"}
              </span>
              {data?.defeated && (
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-emerald-300">
                  DEFEATED
                </span>
              )}
            </div>
            <h3 className="font-display text-sm uppercase tracking-wide text-zinc-100 truncate">
              {data?.bossName || "Inspector-General Ironclad Convoy"}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={loadProgress}
          disabled={loading}
          aria-label="Refresh Co-Op Convoy"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 hover:border-[#F5A623]/50 hover:text-[#F5A623] disabled:opacity-40"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {err && !data ? (
        <div className="rounded-lg border border-white/10 bg-[#0B0F18] px-3 py-2.5 text-xs text-zinc-400">
          {err}
        </div>
      ) : (
        <>
          {/* Convoy Armor HP Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="text-zinc-400 uppercase">Convoy Armor Integrity</span>
              <span className="font-black text-amber-300">
                {(data?.currentHp ?? 1_000_000).toLocaleString()} / {(data?.maxHp ?? 1_000_000).toLocaleString()} HP
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border border-white/10 bg-[#090C13]">
              <div
                className={`h-full transition-all duration-300 ${
                  data?.defeated ? "bg-emerald-500" : hpPct <= 30 ? "bg-rose-500" : "bg-[#F5A623]"
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
              <span>Syndicate Total DMG: {(data?.totalDamage ?? 0).toLocaleString()}</span>
              <span>Your Strike Power: {strikePower.toLocaleString()} DMG</span>
            </div>
          </div>

          {/* Strike Action Button */}
          <button
            type="button"
            onClick={handleStrike}
            disabled={striking || Boolean(data?.defeated) || cooldownRemainingMs > 0}
            data-testid="coop-convoy-strike-btn"
            className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-[#E74C3C] py-2.5 px-3 text-xs font-black uppercase tracking-wider text-white hover:bg-[#DC2626] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <Crosshair className="h-4 w-4" />
            <span>
              {data?.defeated
                ? "Convoy Destroyed — Next Raid Monday UTC"
                : cooldownRemainingMs > 0
                ? `Reloading Ambush (${formatCooldown(cooldownRemainingMs)})`
                : striking
                ? "Launching Strike..."
                : `Launch Convoy Strike (${strikePower.toLocaleString()} DMG)`}
            </span>
          </button>

          {/* Top Syndicate Contributors */}
          <div className="rounded-lg border border-white/10 bg-[#0B0F18] p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase text-zinc-400">
              <span className="flex items-center gap-1">
                <Trophy className="h-3 w-3 text-[#F5A623]" />
                Top Raid Contributors
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                {data?.contributors?.length || 0} Bosses
              </span>
            </div>
            {data && data.contributors.length > 0 ? (
              <div className="space-y-1">
                {data.contributors.slice(0, 6).map((c, idx) => (
                  <div
                    key={`${c.uid}_${idx}`}
                    className="flex items-center justify-between gap-2 rounded border border-white/5 bg-white/[0.02] px-2 py-1 text-[11px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-black text-[#F5A623] w-5 shrink-0 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span className="font-semibold text-zinc-100 truncate">{c.bossName}</span>
                      <span className="font-mono text-[10px] text-zinc-500 shrink-0 tabular-nums">
                        {c.strikes}x
                      </span>
                    </div>
                    <span className="font-mono font-bold text-rose-400 shrink-0 tabular-nums">
                      {Number(c.damage || 0).toLocaleString()} DMG
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-1.5 text-center text-[11px] text-zinc-500">
                No strikes recorded yet this week — lead the assault!
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
