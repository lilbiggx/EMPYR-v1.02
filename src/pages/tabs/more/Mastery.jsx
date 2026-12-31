import { toast } from "../../../lib/toastGate";
import { useGame } from "../../../store/game";
import { money, fmt } from "../../../lib/fmt";
import { Bar, Btn, SectionTitle, Chip } from "../../../components/game/ui";
import { MASTERY_CATEGORIES, MASTERY_TIERS } from "../../../data/masteryData";
import { Crown, Trophy, CheckCircle2, Crosshair, Coins, Users, Building2 } from "lucide-react";
const ICON_MAP = {Crosshair: Crosshair, Coins: Coins, Users: Users, Building2: Building2,};
export default function Mastery() {
  const p = useGame((s) => s.player);
  const d = useGame((s) => s.derived);
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  if (!p || !d) return null;
  const masteryData = p.mastery || { claimed: {}, active_title: "Street Runner" };
  const claimedMap = masteryData.claimed || {};
  const stats = {
    heist: Number(p.stats?.heists_completed || p.stats?.heists || 0),
    launder: Number(p.lifetime || p.total_earned || 0),
    crew: (p.crew || []).length,
    territory: Object.values(p.player_plots || {}).filter(pl => pl.isUnlocked || pl.unlocked).length + Object.values(p.fronts || {}).reduce((a, b) => a + Number(b), 0),
  };
  const handleClaim = (catId, tierNum) => {
    const res = act("claim_mastery", { category: catId, tier: tierNum });
    if (res?.ok) {toast.success(`Claimed Mastery Tier ${tierNum} for ${catId.toUpperCase()}! Reward: +${money(res.result?.rewardDirty || 0)} Dirty & +${res.result?.rewardSp || 0} SP`);} else if (res?.error) {toast.error(res.error);}
  };
  const handleSelectTitle = (title) => {const res = act("set_active_title", { title }); if (res?.ok) {toast.success(`Active underworld title set to "${title}"!`);}};
  const unlockedTitles = ["Street Runner", p.name];
  Object.entries(MASTERY_TIERS).forEach(([catId, tiers]) => {
    tiers.forEach((t) => {
      const key = `${catId}_${t.tier}`;
      const val = stats[catId] || 0;
      if (val >= t.req) {unlockedTitles.push(t.title);}
    });
  });
  return (
    <div className="space-y-4" data-testid="mastery-tab">
      <SectionTitle
        kicker="Underworld Mastery & Legacy"
        title="Crime Mastery & Titles"
        right={<Chip data-testid="mastery-chip"> Active Title: <strong className="text-gold ml-1">{p.active_title || "Street Runner"}</strong> </Chip>}
      />
      <div className="border border-gold/60 bg-gradient-to-r from-surface2 via-surface to-surface2 p-4 rounded-sm shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><div className="flex items-center gap-2"><Crown className="h-5 w-5 text-gold" /><span className="font-display text-xl uppercase text-zinc-100 font-bold">Syndicate Legacy & Mastery</span></div></div>
          <div className="flex items-center gap-2">
            <select
              value={p.active_title || "Street Runner"}
              onChange={(e) => handleSelectTitle(e.target.value)}
              className="bg-zinc-900 border border-zinc-700 text-xs font-bold text-gold px-3 py-2 rounded focus:outline-none focus:border-gold"
              title="Select Active Underworld Title"
            >
              {Array.from(new Set(unlockedTitles)).map((t) => (<option key={t} value={t}> Title: {t} </option>))}
            </select>
          </div>
        </div>
      </div>
      <div className="space-y-4">
        {MASTERY_CATEGORIES.map((cat) => {
          const CatIcon = ICON_MAP[cat.icon] || Trophy;
          const currentVal = stats[cat.id] || 0;
          const tiers = MASTERY_TIERS[cat.id] || [];
          return (
            <div key={cat.id} className={`border ${cat.border} ${cat.bg} p-4 rounded-sm space-y-3`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded border ${cat.border} bg-black/40 ${cat.color}`}><CatIcon className="h-5 w-5" /></div>
                  <div><h3 className={`font-display text-lg uppercase font-black ${cat.color}`}>{cat.name}</h3></div>
                </div>
                <div className="text-right font-mono text-xs font-bold text-zinc-200"> Current Stat: <span className="text-gold">{cat.id === "launder" ? money(currentVal) : fmt(currentVal)}</span> </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-2 pt-2 border-t border-zinc-800/80">
                {tiers.map((t) => {
                  const key = `${cat.id}_${t.tier}`;
                  const isUnlocked = currentVal >= t.req;
                  const isClaimed = !!claimedMap[key];
                  const pct = Math.min(100, Math.max(0, (currentVal / t.req) * 100));
                  return (
                    <div
                      key={key}
                      className={`flex flex-col justify-between border p-2.5 rounded text-xs transition-all ${
                        isClaimed ? "border-emerald-600/50 bg-emerald-950/20" : isUnlocked ? "border-gold/80 bg-gold/10 shadow-[0_0_10px_rgba(255,215,0,0.1)]" : "border-zinc-800 bg-zinc-950/60 opacity-80"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-[10px] uppercase text-zinc-400 font-mono">Tier {t.tier}</span>
                          {isClaimed ? (
                            <span className="text-emerald-400 font-bold flex items-center gap-0.5 text-[9px]"><CheckCircle2 className="h-3 w-3" /> Claimed</span>
                          ) : isUnlocked ? (
                            <span className="text-gold font-bold text-[9px] animate-pulse">Ready!</span>
                          ) : (
                            <span className="text-zinc-500 text-[9px] font-mono"> {cat.id === "launder" ? money(t.req) : fmt(t.req)} </span>
                          )}
                        </div>
                        <div className="font-display font-bold uppercase text-zinc-100 text-sm truncate" title={t.title}>"{t.title}"</div>
                        <div className="text-[11px] text-gold font-mono font-bold mt-0.5">{t.bonusDesc}</div>
                        <div className="mt-2 text-[10px] text-zinc-400 font-mono">Reward: +{money(t.rewardDirty)} · +{t.rewardSp} SP</div>
                      </div>
                      <div className="mt-3 pt-2 border-t border-zinc-800/80">
                        <div className="mb-1 flex items-center justify-between text-[9px] font-mono text-zinc-400">
                          <span>{cat.id === "launder" ? money(currentVal) : fmt(currentVal)}</span>
                          <span className={isUnlocked ? "text-gold font-bold" : "text-zinc-500"}>{Math.round(pct)}%</span>
                        </div>
                        <Bar pct={pct} color={isClaimed ? "green" : isUnlocked ? "gold" : "zinc"} />
                        {!isClaimed && (
                          <Btn size="sm" variant={isUnlocked ? "gold" : "ghost"} disabled={!isUnlocked || busy} onClick={() => handleClaim(cat.id, t.tier)} className="w-full mt-2 text-[10px] py-1" >
                            {isUnlocked ? "Claim Reward" : "Locked"}
                          </Btn>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
