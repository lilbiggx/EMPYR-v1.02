import { Dumbbell } from "lucide-react";
import { toast } from "../../../lib/toastGate";
import { useGamePick } from "../../../store/game";
import { passTierSpReward } from "../../../engine/gameEngine";
import { Btn, Bar, SectionTitle, Chip } from "../../../components/game/ui";

export default function Pass({ embedded = false }) {
  const { player: p, config, act, openMore, setTab } = useGamePick("player", "config", "act", "openMore", "setTab");
  if (!p) return null;
  const ps = p.pass || { season: 1, xp: 0, premium: false, free: [], prem: [] };
  const xpPerTier = Math.max(1, config.pass.xp_per_tier || 100);
  const maxTiers = config.pass.tiers || 20;
  const tier = Math.min(maxTiers, Math.floor((ps.xp || 0) / xpPerTier));
  const xpInTier = tier >= maxTiers ? xpPerTier : (ps.xp || 0) % xpPerTier;
  const barPct = tier >= maxTiers ? 100 : (xpInTier / xpPerTier) * 100;
  const currentSp = p.skill_points || 0;

  return (
    <div data-testid="season-pass-panel">
      {!embedded && (
        <SectionTitle
          kicker={`Season ${ps.season} · Crew Training SP Track`}
          title="Season Pass"
          right={
            <Chip className={ps.premium ? "border-gold text-gold" : ""} data-testid="pass-status">
              {ps.premium ? "Paid track on" : "Free track"}
            </Chip>
          }
        />
      )}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-zinc-800 bg-surface px-3 py-2">
        <div className="text-xs text-zinc-300">
          Every Season Pass claim rewards <b className="text-gold font-mono">SP</b> only — spend SP in Crew for Intensive Drills (+1 Base Stat).
        </div>
        <button
          type="button"
          onClick={() => setTab("crew")}
          className="btn-press inline-flex items-center gap-1.5 rounded border border-gold/60 bg-gold/15 px-2.5 py-1 text-[11px] font-mono font-bold text-gold hover:bg-gold/25 shrink-0 tabular-nums"
          data-testid="pass-train-crew-btn"
        >
          <Dumbbell className="h-3.5 w-3.5 shrink-0" />
          <span>{currentSp} SP · Train Crew</span>
        </button>
      </div>
      <div className="mb-3">
        <div className="flex justify-between text-[11px] text-zinc-400">
          <span>
            Tier <b className="text-gold" data-testid="pass-tier">{tier}</b>/{maxTiers}
          </span>
          <span className="font-mono tabular-nums">{xpInTier}/{xpPerTier} XP</span>
        </div>
        <Bar pct={barPct} />
      </div>
      {!ps.premium && (
        <Btn className="mb-3 w-full" onClick={() => openMore("shop")} data-testid="pass-buy-btn">
          Unlock Paid SP Track in Shop
        </Btn>
      )}
      <div className="grid grid-cols-1 gap-px bg-zinc-800">
        {Array.from({ length: maxTiers }).map((_, i) => {
          const t = i + 1;
          const open = tier >= t;
          return (
            <div key={t} className="grid grid-cols-[auto_1fr_1fr] items-center gap-2 bg-ink px-2 py-2" data-testid={`pass-tier-row-${t}`}>
              <span className={`font-display text-lg w-7 text-center tabular-nums ${open ? "text-gold" : "text-zinc-600"}`}>{t}</span>
              {["free", "prem"].map((track) => {
                const isPrem = track === "prem";
                const claimed = (ps[track] || []).includes(t);
                const can = open && !claimed && (!isPrem || ps.premium);
                const spReward = passTierSpReward(t, isPrem);
                return (
                  <button
                    key={track}
                    type="button"
                    disabled={!can}
                    onClick={() =>
                      act(
                        "pass_claim",
                        { tier: t, track },
                        {
                          onResult: (res) => {
                            const gained = res?.sp ?? spReward;
                            toast.success(`Tier ${t} (${isPrem ? "Paid" : "Free"}) claimed: +${gained} SP for Crew Training!`);
                          },
                        }
                      )
                    }
                    data-testid={`pass-claim-${track}-${t}`}
                    className={`btn-press min-h-[38px] border px-2.5 py-1.5 text-left text-[11px] font-mono font-bold tabular-nums ${
                      claimed
                        ? "border-zinc-800 text-zinc-600 line-through"
                        : can
                        ? "border-gold bg-gold/10 text-gold hover:bg-gold/20"
                        : isPrem
                        ? "border-zinc-800 text-zinc-500 stripes"
                        : "border-zinc-800 text-zinc-400"
                    }`}
                  >
                    {isPrem ? "PAID · " : "FREE · "}+{spReward} SP
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
