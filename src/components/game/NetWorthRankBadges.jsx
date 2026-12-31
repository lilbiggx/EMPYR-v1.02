import React, { Suspense, useState } from "react";
import { createPortal } from "react-dom";
import { Crown, Trophy, Shield, Award, Lock, CheckCircle2, Star, Gem, ChevronRight, BarChart2, X, Zap } from "lucide-react";
import { money } from "../../lib/fmt";
import { Bar } from "./ui";
import { lazyWithRetry } from "../../lib/lazyWithRetry";
import { useGame } from "../../store/game";
const GrowthDashboardModal = lazyWithRetry(() => import("./GrowthDashboardModal"));
export const NET_WORTH_RANKS = [
  {
    id: "street_runner",
    name: "Street Runner",
    subtitle: "Kaneshie Gutter Hustler",
    minNetWorth: 0,
    maxNetWorth: 100000,
    icon: Shield,
    badgeColor: "text-zinc-300",
    border: "border-zinc-700",
    bg: "bg-zinc-900/80",
    gradient: "from-zinc-900 to-zinc-950",
    perk: "+10% hustle speed, basic street credit",
  },
  {
    id: "block_boss",
    name: "Block Boss",
    subtitle: "Corner & Taxi Stand Master",
    minNetWorth: 100000,
    maxNetWorth: 1000000,
    icon: Award,
    badgeColor: "text-slate-200",
    border: "border-slate-500",
    bg: "bg-slate-950/80",
    gradient: "from-slate-900 to-zinc-950",
    perk: "Auto-collect unlocked for 1 plot, reduced police heat gain",
  },
  {
    id: "syndicate_baron",
    name: "Syndicate Baron",
    subtitle: "Osu & Cantonments Tycoon",
    minNetWorth: 1000000,
    maxNetWorth: 10000000,
    icon: Trophy,
    badgeColor: "text-amber-300",
    border: "border-amber-500",
    bg: "bg-amber-950/80",
    gradient: "from-amber-950/90 to-zinc-950",
    perk: "+15% laundering efficiency, crew slot bonus",
  },
  {
    id: "cartel_overlord",
    name: "Cartel Overlord",
    subtitle: "Harbour & Real Estate Magnate",
    minNetWorth: 10000000,
    maxNetWorth: 100000000,
    icon: Gem,
    badgeColor: "text-sky-300",
    border: "border-sky-500",
    bg: "bg-sky-950/80",
    gradient: "from-sky-950/90 to-zinc-950",
    perk: "Zero laundering fees, VIP access to Airport & Port hubs",
  },
  {
    id: "supreme_sovereign",
    name: "Supreme Sovereign",
    subtitle: "Greater Obuasi Elite Controller",
    minNetWorth: 100000000,
    maxNetWorth: 1000000000,
    icon: Crown,
    badgeColor: "text-emerald-300",
    border: "border-emerald-500",
    bg: "bg-emerald-950/80",
    gradient: "from-emerald-950/90 to-zinc-950",
    perk: "+25% global business yield, supreme syndicate protection",
  },
  {
    id: "accra_living_legend",
    name: "Obuasi Living Legend",
    subtitle: "Immortal Financial Titan",
    minNetWorth: 1000000000,
    maxNetWorth: 999000000000000,
    icon: Star,
    badgeColor: "text-purple-300",
    border: "border-purple-500",
    bg: "bg-purple-950/80",
    gradient: "from-purple-950/90 to-zinc-950",
    perk: "Legendary status on the Obuasi Daily Gazette, 2x All Payouts",
  },
  {
    id: "trillionaire_999",
    name: "999 Trillionaire",
    subtitle: "Absolute Sovereign of Global Wealth",
    minNetWorth: 999000000000000,
    maxNetWorth: Infinity,
    icon: Zap,
    badgeColor: "text-yellow-300",
    border: "border-yellow-500",
    bg: "bg-amber-950/90",
    gradient: "from-amber-900/90 to-yellow-950",
    perk: "Ultimate 999T Apex Status, Infinite Empyr Clout, 5x Payouts",
  },
];
export function getRankForNetWorth(netWorthVal) {
  let matched = NET_WORTH_RANKS[0];
  for (let i = NET_WORTH_RANKS.length - 1; i >= 0; i--) {if (netWorthVal >= NET_WORTH_RANKS[i].minNetWorth) {matched = NET_WORTH_RANKS[i]; break;}}
  return matched;
}
export default function NetWorthRankBadges({ netWorth = 0 }) {
  const [showModal, setShowModal] = useState(false);
  const [showGrowthDashboard, setShowGrowthDashboard] = useState(false);
  const p = useGame((s) => s.player);
  const currentRank = getRankForNetWorth(netWorth);
  const currentIndex = NET_WORTH_RANKS.findIndex((r) => r.id === currentRank.id);
  const nextRank = NET_WORTH_RANKS[currentIndex + 1];
  let progressPct = 100;
  if (nextRank) {
    const span = nextRank.minNetWorth - currentRank.minNetWorth;
    const currentProgress = Math.max(0, netWorth - currentRank.minNetWorth);
    progressPct = Math.min(100, Math.max(0, Math.round((currentProgress / Math.max(1, span)) * 100)));
  }
  const CurIcon = currentRank.icon || Shield;
  return (
    <>
      <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-3 shadow-[3px_3px_0_#16181D] transition-all" data-testid="net-worth-rank-card" >
        <div className="flex items-center justify-between gap-3">
          <div onClick={() => setShowModal(true)} className="flex items-center gap-2.5 cursor-pointer hover:opacity-90 transition-opacity flex-1 min-w-0" >
            <div className="comic-dark flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#16181D] bg-[#1A1E26] text-gold shadow-[2px_2px_0_#16181D]"><CurIcon className="h-5 w-5" /></div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-display text-xs uppercase tracking-wider text-gold font-bold">Net Worth Rank</span>
                <span className="rounded-[3px] px-1.5 py-0.2 text-[9px] font-black uppercase border border-[#16181D] bg-[#FFF4E0] dark:bg-amber-950/60 text-[#9A4B06] dark:text-amber-300">{currentRank.name}</span>
              </div>
              <div className="text-[11px] text-zinc-300 font-mono font-semibold truncate">
                Net Worth: <strong className="text-kgreen">{money(netWorth)}</strong>{" "}
                <span className="text-[9.5px] text-zinc-400 font-normal">(Dirty excl.)</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowGrowthDashboard(true)}
              className="btn-press flex items-center gap-1 rounded-[4px] border-2 border-[#16181D] bg-[#FFF4E0] dark:bg-amber-950/60 px-2.5 py-1 text-xs font-bold text-[#9A4B06] dark:text-gold hover:border-gold transition-colors shadow-[2px_2px_0_#16181D]"
              title="View 30-Day Growth Dashboard"
              data-testid="open-growth-dashboard-btn"
            >
              <BarChart2 className="h-3.5 w-3.5" />
              <span>Growth Chart</span>
            </button>
            <button onClick={() => setShowModal(true)} className="flex items-center gap-1 text-xs font-bold text-zinc-400 hover:text-gold transition-colors" >
              <span>Badges</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        {nextRank && (
          <div className="mt-2.5">
            <div className="mb-1 flex items-center justify-between text-[10px] font-mono text-zinc-400">
              <span>Next: {nextRank.name} ({money(nextRank.minNetWorth)})</span>
              <span className="text-gold font-bold">{progressPct}%</span>
            </div>
            <Bar pct={progressPct} color="gold" />
          </div>
        )}
      </div>
      {showModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[135] flex items-start sm:items-center justify-center overflow-y-auto touch-pan-y overscroll-contain bg-black/80 p-3 backdrop-blur-[2px]" data-testid="net-worth-badges-modal">
          <div className="my-auto w-full max-w-lg max-h-[88dvh] flex flex-col overflow-hidden rounded-[6px] border-2 border-[#16181D] comic-grid-bg shadow-[4px_4px_0_#16181D]">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#16181D] bg-[#1A1E26] px-4 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Crown className="h-4 w-4 text-[#EA8C22] shrink-0" />
                <h3 className="font-display text-base uppercase text-[#EA8C22] tracking-wide truncate leading-tight">Net Worth Ranks &amp; Badges</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#090A0D] bg-[#242A35] text-[#F4EFE1] hover:border-[#EA8C22] hover:text-[#EA8C22]"
                data-testid="close-badges-modal-btn"
                aria-label="Close badges modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-3.5 space-y-3">
              <div className="rounded-[6px] border-2 border-[#16181D] bg-[#FFF4E0] dark:bg-amber-950/40 p-3 text-center shadow-[2px_2px_0_#16181D]">
                <div className="text-[10px] font-mono font-black uppercase tracking-wider text-[#9A4B06] dark:text-amber-200">Your Current Net Worth</div>
                <div className="mt-1 font-mono text-2xl font-black text-[#0F6B3D] dark:text-kgreen">{money(netWorth)}</div>
                <div className="mt-0.5 text-[10px] text-zinc-400">Clean cash, fronts &amp; estates only · Dirty cash excluded</div>
                <div className="mt-1 flex items-center justify-center gap-1.5 text-xs text-zinc-300">
                  <span>Current Rank:</span>
                  <strong className="text-[#9A4B06] dark:text-gold">{currentRank.name} ({currentRank.subtitle})</strong>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-[11px] font-display uppercase tracking-wider text-zinc-400"> All Tiers &amp; Unlockable Badges ({currentIndex + 1}/{NET_WORTH_RANKS.length} Unlocked) </div>
                {NET_WORTH_RANKS.map((r) => {
                  const isUnlocked = netWorth >= r.minNetWorth;
                  const isCurrent = r.id === currentRank.id;
                  const RIcon = r.icon || Shield;
                  return (
                    <div
                      key={r.id}
                      className={`relative flex items-center justify-between gap-3 rounded-[4px] border-2 border-[#16181D] p-3 transition-all ${
                        isCurrent ? "bg-[#FFF4E0] dark:bg-amber-950/40 shadow-[3px_3px_0_#EA8C22]" : isUnlocked ? "bg-surface shadow-[2px_2px_0_#16181D]" : "bg-[#E8E1CF] dark:bg-zinc-900/75 opacity-65"
                      }`}
                      data-testid={`rank-badge-item-${r.id}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="comic-dark flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#16181D] bg-[#1A1E26] text-[#EA8C22] shadow-[2px_2px_0_#16181D]">
                          <RIcon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-display text-xs uppercase tracking-wider text-zinc-100 font-bold truncate">{r.name}</span>
                            {isCurrent && (<span className="rounded-[3px] border border-[#16181D] bg-[#EA8C22] px-1.5 py-0.2 text-[9px] font-black uppercase text-[#16181D]"> Active Rank </span>)}
                            {isUnlocked && !isCurrent && (<span className="flex items-center gap-0.5 text-[9px] font-black text-[#0F6B3D] dark:text-kgreen"> <CheckCircle2 className="h-3 w-3" /> Unlocked </span>)}
                            {!isUnlocked && (<span className="flex items-center gap-0.5 text-[9px] font-bold text-zinc-500"> <Lock className="h-3 w-3" /> Locked </span>)}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate">{r.subtitle}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-mono">
                            <span className="text-[#9A4B06] dark:text-amber-200 font-bold">Threshold: {money(r.minNetWorth)}</span>
                            <span className="text-zinc-500">·</span>
                            <span className="text-[#075985] dark:text-sky-300 font-semibold">Perk: {r.perk}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
      {showGrowthDashboard && (
        <Suspense fallback={null}>
          <GrowthDashboardModal isOpen={showGrowthDashboard} onClose={() => setShowGrowthDashboard(false)} playerStats={{netWorth, cleanCash: p?.clean || 0, dirtyCash: p?.dirty || 0, influence: p?.level || 15,}} />
        </Suspense>
      )}
    </>
  );
}
