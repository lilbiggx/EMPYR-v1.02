import { useState } from "react";
import { Crown, Shield, Swords, Flame, Coins, Radar, Zap, CheckCircle2, RotateCcw, Lock } from "lucide-react";
import { toast } from "../../../lib/toastGate";
import { useGamePick } from "../../../store/game";
import { cedi } from "../../../lib/fmt";
import { Btn, Card, SectionTitle, Chip, Bar } from "../../../components/game/ui";
import {
  PRESTIGE_LEGACY_PERKS,
  getLegacyPerkRank,
  getLegacyPerkCost,
  getPrestigeLegacyBonuses,
  getPrestigeTierTitle,
} from "../../../engine/prestigeLegacy";
import { playPrestigeFanfareSfx } from "../../../lib/sound";

const CAT_META = {
  economy: { label: "Economy", icon: Coins, color: "text-gold border-gold/40 bg-gold/10" },
  combat: { label: "Combat", icon: Swords, color: "text-rose-300 border-rose-500/40 bg-rose-950/35" },
  stealth: { label: "Stealth", icon: Radar, color: "text-sky-300 border-sky-500/40 bg-sky-950/35" },
  empire: { label: "Empyr", icon: Shield, color: "text-kgreen border-kgreen/40 bg-kgreen/10" },
};

export default function Prestige() {
  const { player: p, derived: d, act } = useGamePick("player", "derived", "act");
  const [confirm, setConfirm] = useState(false);
  const [catFilter, setCatFilter] = useState("all");

  const prestigeCount = Number(p?.prestige?.count || 0);
  const respectNow = Number(p?.prestige?.respect || 0);
  const respectGain = Number(d?.respect_gain || 0);
  const legacy = d?.legacy_bonuses || getPrestigeLegacyBonuses(p);
  const tier = d?.prestige_tier || getPrestigeTierTitle(prestigeCount);
  const lifetimeNum = Number(p?.lifetime || 0);
  const lifetimePct = Math.min(100, Math.round((lifetimeNum / 500_000) * 100));
  const ready = lifetimeNum >= 500_000 && respectGain >= 1;

  const visiblePerks = PRESTIGE_LEGACY_PERKS.filter((pk) => catFilter === "all" || pk.category === catFilter);

  const handleBuyPerk = (perk) => {
    act(
      "buy_legacy_perk",
      { perkId: perk.id },
      {
        onResult: (res) => {
          toast.success(`${perk.name} upgraded to Rank ${res.rank}/${perk.maxRank}`);
        },
      }
    );
  };

  const handleConfirmPrestige = () => {
    act(
      "prestige",
      {},
      {
        onResult: (r) => {
          playPrestigeFanfareSfx();
          toast.success(
            `Dynasty Reborn! +${r.respect} Respect${r.inheritanceClean > 0 ? ` · +${cedi(r.inheritanceClean)} Clean Inheritance` : ""}`
          );
          setConfirm(false);
        },
      }
    );
  };

  return (
    <div className="space-y-3.5" data-testid="prestige-page">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle kicker="Dynasty & Legacy Vault" title="Retire to the Village" />
        <Chip className="border-gold/50 bg-gold/12 text-gold font-bold">
          <Crown className="h-3 w-3 inline mr-1" />
          Tier {tier.tier} · {tier.title}
        </Chip>
      </div>

      <Card accent="gold" className="p-3.5 space-y-3" data-testid="prestige-card">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center tabular-nums">
          <div className="rounded-[4px] border border-zinc-800 bg-zinc-950/70 p-2">
            <div className="text-[10px] uppercase text-zinc-500 font-bold">Respect Vault</div>
            <div className="font-display text-2xl text-gold font-black" data-testid="prestige-respect">{respectNow}</div>
          </div>
          <div className="rounded-[4px] border border-zinc-800 bg-zinc-950/70 p-2">
            <div className="text-[10px] uppercase text-zinc-500 font-bold">On Retire</div>
            <div className="font-display text-2xl text-kgreen font-black" data-testid="prestige-gain">+{respectGain}</div>
          </div>
          <div className="rounded-[4px] border border-zinc-800 bg-zinc-950/70 p-2">
            <div className="text-[10px] uppercase text-zinc-500 font-bold">Income Mult</div>
            <div className="font-display text-2xl text-zinc-100 font-black">{d.mult}x</div>
          </div>
          <div className="rounded-[4px] border border-zinc-800 bg-zinc-950/70 p-2">
            <div className="text-[10px] uppercase text-zinc-500 font-bold">Dynasties</div>
            <div className="font-display text-2xl text-amber-300 font-black">{prestigeCount}</div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10.5px] font-mono text-zinc-400 tabular-nums">
            <span>Retirement Threshold (GH₵500,000 Lifetime)</span>
            <span className={ready ? "text-kgreen font-bold" : "text-gold"}>
              {cedi(lifetimeNum)} ({lifetimePct}%)
            </span>
          </div>
          <Bar pct={lifetimePct} color={ready ? "green" : "gold"} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-[4px] border border-emerald-900/60 bg-emerald-950/20 p-2.5 space-y-1">
            <div className="font-display text-[11px] uppercase font-bold text-kgreen flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Permanently Kept
            </div>
            <div className="text-zinc-300 leading-relaxed">
              All Legacy Perks, Respect Vault, Crew Roster, Gear & Weapons, Cosmetics, Luxury Assets, Prestige Tier, and Clean Inheritance ({cedi(legacy.starterCleanCash)}).
            </div>
          </div>
          <div className="rounded-[4px] border border-red-900/55 bg-red-950/20 p-2.5 space-y-1">
            <div className="font-display text-[11px] uppercase font-bold text-rose-300 flex items-center gap-1">
              <RotateCcw className="h-3.5 w-3.5" /> Resets for Fresh Run
            </div>
            <div className="text-zinc-400 leading-relaxed">
              Boss Level (Lv 1), Dirty Cash (GH₵200), Heat (0%), Hustles, Laundering Fronts, and Active Batches.
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[10px] font-mono tabular-nums">
          <span className="rounded-[3px] border border-gold/35 bg-gold/10 px-2 py-0.5 text-gold">
            +{Math.round(legacy.incomePct * 100)}% Income
          </span>
          <span className="rounded-[3px] border border-rose-500/35 bg-rose-950/35 px-2 py-0.5 text-rose-300">
            +{Math.round(legacy.powerPct * 100)}% Power
          </span>
          <span className="rounded-[3px] border border-sky-500/35 bg-sky-950/35 px-2 py-0.5 text-sky-300">
            +{Math.round(legacy.heatCoolPct * 100)}% Heat Cool
          </span>
          <span className="rounded-[3px] border border-kgreen/35 bg-kgreen/10 px-2 py-0.5 text-kgreen">
            +{Math.round(legacy.vaultCapPct * 100)}% Vault Cap
          </span>
          <span className="rounded-[3px] border border-amber-500/35 bg-amber-950/35 px-2 py-0.5 text-amber-300">
            +{Math.round(legacy.encounterLootPct * 100)}% Convoy/Drop Loot
          </span>
        </div>

        {!confirm ? (
          <Btn
            variant={ready ? "gold" : "ghost"}
            className="w-full py-2.5 font-black uppercase"
            disabled={!ready}
            onClick={() => setConfirm(true)}
            data-testid="prestige-start-btn"
          >
            {ready ? `Retire to Village (+${respectGain} Respect)` : "Reach GH₵500,000 Lifetime Earnings to Retire"}
          </Btn>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Btn variant="ghost" onClick={() => setConfirm(false)} data-testid="prestige-cancel-btn">
              Cancel
            </Btn>
            <Btn variant="red" data-testid="prestige-confirm-btn" onClick={handleConfirmPrestige}>
              Confirm Dynasty Reset (+{respectGain})
            </Btn>
          </div>
        )}
      </Card>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-gold" />
            <span className="font-display text-sm uppercase font-black text-zinc-100">Permanent Legacy Skill Tree</span>
          </div>
          <div className="flex items-center gap-1">
            {["all", "economy", "combat", "stealth", "empire"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-2 py-0.5 rounded-[3px] text-[10px] font-mono uppercase border transition-colors ${
                  catFilter === cat ? "border-gold text-gold bg-gold/12 font-bold" : "border-zinc-800 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {visiblePerks.map((perk) => {
            const rank = getLegacyPerkRank(p, perk.id);
            const maxed = rank >= perk.maxRank;
            const cost = getLegacyPerkCost(perk.id, rank);
            const canAfford = !maxed && respectNow >= cost;
            const meta = CAT_META[perk.category] || CAT_META.economy;
            const Icon = meta.icon;
            return (
              <Card key={perk.id} accent={rank > 0 ? "gold" : "none"} className="p-3 space-y-2" data-testid={`legacy-perk-${perk.id}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <div className={`h-8 w-8 rounded-[4px] border flex items-center justify-center shrink-0 ${meta.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-sm uppercase font-bold text-zinc-100 truncate">{perk.name}</div>
                      <div className="text-[10.5px] text-zinc-400 leading-snug">{perk.summary}</div>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-gold shrink-0 tabular-nums">
                    {rank}/{perk.maxRank}
                  </span>
                </div>

                <Bar pct={Math.round((rank / perk.maxRank) * 100)} color={maxed ? "green" : "gold"} />

                <div className="flex items-center justify-between gap-2 pt-0.5 tabular-nums">
                  <div className="text-[10.5px] font-mono text-zinc-300">
                    {rank > 0 ? (
                      <span className="text-kgreen font-bold">Active: {perk.perRankLabel(rank)}</span>
                    ) : (
                      <span className="text-zinc-500">Next: {perk.perRankLabel(1)}</span>
                    )}
                  </div>
                  <Btn
                    variant={maxed ? "ghost" : canAfford ? "gold" : "zinc"}
                    disabled={maxed || !canAfford}
                    onClick={() => handleBuyPerk(perk)}
                    className="py-1 px-2.5 text-[10.5px] font-black uppercase shrink-0"
                    data-testid={`buy-legacy-perk-${perk.id}`}
                  >
                    {maxed ? (
                      "MAXED"
                    ) : canAfford ? (
                      <>
                        <Zap className="h-3 w-3 mr-1" /> Upgrade ({cost} R)
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3 mr-1" /> {cost} Respect
                      </>
                    )}
                  </Btn>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
