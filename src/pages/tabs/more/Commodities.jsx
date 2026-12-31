import { useMemo, useState } from "react";
import { toast } from "../../../lib/toastGate";
import {TrendingUp, TrendingDown, Clock, Activity, ArrowUpRight, ArrowDownRight, Wallet, Briefcase,} from "lucide-react";
import { useGamePick } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import { cedi, dur, big } from "../../../lib/fmt";
import { Btn, Card } from "../../../components/game/ui";
import { getEraModifiers } from "../../../engine/WorldSimEngine";
const TICKER_META = {
  harbor_container: { symbol: "BTC", market: "BTC/GHS SPOT" },
  pit_gold: { symbol: "ETH", market: "ETH/GHS SPOT" },
  border_diesel: { symbol: "SOL", market: "SOL/GHS SPOT" },
  kola_crates: { symbol: "XMR", market: "XMR/GHS PRIV" },
};
function signedCedi(val) {
  const n = Number(val || 0);
  if (!Number.isFinite(n) || Math.abs(n) < 1) return cedi(0);
  return `${n > 0 ? "+" : "-"}${cedi(Math.abs(n))}`;
}
function signedPct(val) {
  const n = Number(val || 0);
  if (!Number.isFinite(n) || Math.abs(n) < 0.05) return "0.0%";
  return `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;
}
function computeHourlySeries(commodity, currentHour, volMult, hoursBack = 12) {
  const charSum = String(commodity.id || "") .split("") .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const points = [];
  for (let i = hoursBack - 1; i >= 0; i--) {
    const h = currentHour - i;
    const seed = (charSum + h) % 100;
    const variance = ((seed - 50) / 200) * volMult;
    const buyPrice = Math.max(100, Math.floor(commodity.basePrice * (1 + variance)));
    const sellPrice = Math.min(buyPrice - 1, Math.max(90, Math.floor(commodity.basePrice * (1 + variance) * 0.92)));
    points.push({offset: -i, hourLabel: i === 0 ? "NOW" : `-${i}h`, buyPrice, sellPrice, variancePct: Math.round(variance * 100),});
  }
  return points;
}
function PriceSparkline({ points, basePrice, positive, height = 44, showArea = false }) {
  if (!points || points.length < 2) return null;
  const prices = points.map((pt) => pt.buyPrice);
  const minV = Math.min(...prices, basePrice);
  const maxV = Math.max(...prices, basePrice);
  const span = Math.max(1, maxV - minV);
  const w = 180;
  const h = height;
  const padY = 5;
  const innerH = h - padY * 2;
  const coords = points.map((pt, idx) => {
    const x = (idx / (points.length - 1)) * w;
    const y = padY + (1 - (pt.buyPrice - minV) / span) * innerH;
    return { x, y };
  });
  const linePath = coords .map((c, idx) => `${idx === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`) .join(" ");
  const areaPath = `${linePath} L${w},${h} L0,${h} Z`;
  const baseLineY = padY + (1 - (basePrice - minV) / span) * innerH;
  const last = coords[coords.length - 1];
  const strokeColor = positive ? "#22c55e" : "#ef4444";
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full overflow-visible" style={{ height: `${height}px` }} aria-hidden="true" >
      <line x1="0" y1={baseLineY.toFixed(1)} x2={w} y2={baseLineY.toFixed(1)} stroke="currentColor" strokeOpacity="0.22" strokeDasharray="3 3" strokeWidth="1" />
      {showArea && (<path d={areaPath} fill={strokeColor} fillOpacity="0.14" />)}
      <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last.x.toFixed(1)} cy={last.y.toFixed(1)} r="3" fill={strokeColor} />
    </svg>
  );
}
export default function Commodities() {
  const { player: p, derived: d, act } = useGamePick("player", "derived", "act");
  const now = useNow();
  const commodities = d.commodities || [];
  const currentHour = Math.floor(now / 3600);
  const nextHourSeconds = 3600 - (Math.floor(now) % 3600);
  const eraMods = getEraModifiers(p.worldSim?.era?.eraId);
  const volMult = eraMods.stockVolatilityMult || 1;
  const hasForex = (p.big_man_perks || []).includes("forex_bureau");
  const [selectedId, setSelectedId] = useState(commodities[0]?.id || "harbor_container");
  const [lotById, setLotById] = useState({});
  const [rawQtyById, setRawQtyById] = useState({});
  const baseEnriched = useMemo(() => {
    return commodities.map((item) => {
      const meta = TICKER_META[item.id] || {symbol: String(item.id || "CMDT").slice(0, 4).toUpperCase(), market: "BORDER DESK",};
      const series = computeHourlySeries(item, currentHour, volMult, 12);
      const prevPoint = series[series.length - 2] || series[series.length - 1];
      const hourStepPct = prevPoint && prevPoint.buyPrice > 0 ? Math.round(((item.buyPrice - prevPoint.buyPrice) / prevPoint.buyPrice) * 100) : 0;
      const effectiveSell = hasForex ? Math.min(item.buyPrice - 1, Math.floor(item.sellPrice * 1.04)) : Math.min(item.buyPrice - 1, item.sellPrice);
      const spreadPct = item.buyPrice > 0 ? Math.round(((effectiveSell - item.buyPrice) / item.buyPrice) * 100) : -8;
      const bandMin = Math.max(100, Math.floor(item.basePrice * (1 - 0.25 * volMult)));
      const bandMax = Math.max(bandMin + 10, Math.floor(item.basePrice * (1 + 0.245 * volMult)));
      const bandPos = Math.max(0, Math.min(100, ((item.buyPrice - bandMin) / Math.max(1, bandMax - bandMin)) * 100));
      return {...item, symbol: meta.symbol, market: meta.market, series, hourStepPct, effectiveSell, spreadPct, bandMin, bandMax, bandPos,};
    });
  }, [commodities, currentHour, volMult, hasForex]);
  const { enriched, portfolio } = useMemo(() => {
    const ledgerById = {};
    const unitToId = {};
    const nameToId = {};
    const defById = {};
    baseEnriched.forEach((item) => {
      defById[item.id] = item;
      ledgerById[item.id] = {trackedQty: 0, trackedCost: 0, realizedPnL: 0, totalBoughtQty: 0, totalBoughtCost: 0, totalSoldQty: 0, totalSoldProceeds: 0,};
      if (item.unit) unitToId[String(item.unit).toUpperCase()] = item.id;
      if (item.symbol) unitToId[String(item.symbol).toUpperCase()] = item.id;
      if (item.name) nameToId[String(item.name).toLowerCase()] = item.id;
    });
    const statement = Array.isArray(p.cash_statement) ? p.cash_statement : [];
    for (let i = statement.length - 1; i >= 0; i--) {
      const tx = statement[i];
      if (!tx || typeof tx.description !== "string") continue;
      const desc = tx.description.trim();
      const match = desc.match(/^(Bought|Sold)\s+([0-9,]+)\s+([^\s(]+)(?:\s*\(([^)]+)\))?/i);
      if (!match) continue;
      const side = match[1].toLowerCase();
      const qty = parseInt(match[2].replace(/,/g, ""), 10);
      const unitRaw = (match[3] || "").toUpperCase();
      const nameRaw = (match[4] || "").toLowerCase();
      const coinId = nameToId[nameRaw] || unitToId[unitRaw];
      if (!coinId || !ledgerById[coinId]) continue;
      if (!Number.isFinite(qty) || qty <= 0) continue;
      const amount = Math.abs(Number(tx.amount) || 0);
      const st = ledgerById[coinId];
      const fallbackUnitCost = defById[coinId]?.basePrice || 0;
      if (side === "bought") {
        st.trackedQty += qty;
        st.trackedCost += amount;
        st.totalBoughtQty += qty;
        st.totalBoughtCost += amount;
      } else if (side === "sold") {
        let costRemoved = 0;
        if (st.trackedQty > 0) {
          const matchedQty = Math.min(qty, st.trackedQty);
          const avgUnit = st.trackedCost / st.trackedQty;
          costRemoved += avgUnit * matchedQty;
          st.trackedQty -= matchedQty;
          st.trackedCost = Math.max(0, st.trackedCost - avgUnit * matchedQty);
          const unmatchedQty = qty - matchedQty;
          if (unmatchedQty > 0) {costRemoved += unmatchedQty * fallbackUnitCost;}
        } else {costRemoved = qty * fallbackUnitCost;}
        st.realizedPnL += amount - costRemoved;
        st.totalSoldQty += qty;
        st.totalSoldProceeds += amount;
      }
    }
    let totalUnits = 0;
    let totalMarkValue = 0;
    let totalOpenCostBasis = 0;
    let totalUnrealizedPnL = 0;
    let totalRealizedPnL = 0;
    let totalCapitalBasis = 0;
    let hasEstimatedBasis = false;
    let hasTradeHistory = false;
    const withPnl = baseEnriched.map((item) => {
      const held = item.held || 0;
      const st = ledgerById[item.id];
      const markValue = held * item.effectiveSell;
      let openCostBasis = 0;
      let avgEntry = 0;
      let isEstimatedBasis = false;
      if (held > 0) {
        if (st.trackedQty >= held && st.trackedQty > 0) {avgEntry = st.trackedCost / st.trackedQty; openCostBasis = avgEntry * held;} else {
          const untrackedHeld = Math.max(0, held - st.trackedQty);
          openCostBasis = st.trackedCost + untrackedHeld * item.basePrice;
          avgEntry = openCostBasis / held;
          if (untrackedHeld > 0) {isEstimatedBasis = true; hasEstimatedBasis = true;}
        }
      }
      const unrealizedPnL = held > 0 ? markValue - openCostBasis : 0;
      const unrealizedPct = held > 0 && openCostBasis > 0 ? (unrealizedPnL / openCostBasis) * 100 : 0;
      const realizedPnL = st.realizedPnL;
      const netPnL = unrealizedPnL + realizedPnL;
      const coinCapitalBasis = st.totalBoughtCost + Math.max(0, held - st.trackedQty) * item.basePrice + Math.max(0, st.totalSoldQty - st.totalBoughtQty) * item.basePrice;
      if (st.totalBoughtQty > 0 || st.totalSoldQty > 0) hasTradeHistory = true;
      totalUnits += held;
      totalMarkValue += markValue;
      totalOpenCostBasis += openCostBasis;
      totalUnrealizedPnL += unrealizedPnL;
      totalRealizedPnL += realizedPnL;
      totalCapitalBasis += coinCapitalBasis;
      return {...item, markValue, openCostBasis, avgEntry, isEstimatedBasis, unrealizedPnL, unrealizedPct, realizedPnL, netPnL, hasTrades: st.totalBoughtQty > 0 || st.totalSoldQty > 0,};
    });
    const totalNetPnL = totalUnrealizedPnL + totalRealizedPnL;
    const totalUnrealizedPct = totalOpenCostBasis > 0 ? (totalUnrealizedPnL / totalOpenCostBasis) * 100 : 0;
    const totalNetPct = totalCapitalBasis > 0 ? (totalNetPnL / totalCapitalBasis) * 100 : 0;
    return {
      enriched: withPnl,
      portfolio: {
        totalUnits,
        totalMarkValue,
        totalOpenCostBasis,
        totalUnrealizedPnL,
        totalUnrealizedPct,
        totalRealizedPnL,
        totalNetPnL,
        totalNetPct,
        hasEstimatedBasis,
        hasTradeHistory,
        hasActivity: totalUnits > 0 || hasTradeHistory,
      },
    };
  }, [baseEnriched, p.cash_statement]);
  const activeItem = enriched.find((x) => x.id === selectedId) || enriched[0];
  const getLot = (item) => {const chosen = Number(lotById[item.id]) || 1; return Math.max(1, chosen);};
  const setLot = (id, qty) => {
    const clean = Math.max(1, Math.floor(Number(qty) || 1));
    setLotById((prev) => ({ ...prev, [id]: clean }));
    setRawQtyById((prev) => ({ ...prev, [id]: String(clean) }));
  };
  return (
    <div className="space-y-3.5 pb-12" data-testid="commodities-tab">
      <div className="comic-dark rounded-[6px] border-2 border-[#16181D] shadow-[3px_3px_0_#16181D] overflow-hidden">
        <div className="px-3.5 pt-3 pb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-[#EA8C22]">
              <Activity className="h-3 w-3 shrink-0" />
              <span className="truncate">Shadow Crypto Exchange</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl uppercase tracking-wide text-[#F4EFE1] font-bold leading-tight">Crypto Ticker</h2>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <span className="block text-[9px] font-mono uppercase tracking-wider text-zinc-400">Next Tick</span>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-[#F59E0B] whitespace-nowrap"><Clock className="h-3 w-3 shrink-0" />{dur(nextHourSeconds)}</span>
            </div>
            <div className="h-7 w-px bg-zinc-800" aria-hidden="true" />
            <div className="text-right">
              <span className="block text-[9px] font-mono uppercase tracking-wider text-zinc-400">Volatility</span>
              <span className="font-mono text-xs font-bold tabular-nums text-zinc-100 whitespace-nowrap">{volMult.toFixed(1)}x · {eraMods.shortLabel}</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-zinc-800 bg-[#11141B]">
          {enriched.map((item) => {
            const up = item.variancePct >= 0;
            const isSelected = activeItem?.id === item.id;
            const posProfit = item.unrealizedPnL >= 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`px-3 py-2 text-left transition-colors min-w-0 ${isSelected ? "bg-[#1E2430] ring-1 ring-inset ring-[#EA8C22]" : "hover:bg-[#171B24]"}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[11px] font-extrabold tracking-wider text-[#F4EFE1]">{item.symbol}</span>
                  <span className={`inline-flex items-center font-mono text-[10px] font-bold tabular-nums whitespace-nowrap ${up ? "text-[#22C55E]" : "text-[#F87171]"}`} >
                    {up ? (<ArrowUpRight className="h-3 w-3" />) : (<ArrowDownRight className="h-3 w-3" />)}
                    {up ? `+${item.variancePct}%` : `${item.variancePct}%`}
                  </span>
                </div>
                <div className="mt-0.5 flex items-baseline justify-between gap-1">
                  <span className="font-mono text-xs font-bold tabular-nums text-[#F59E0B] truncate">{cedi(item.buyPrice)}</span>
                  <span className="font-mono text-[10px] tabular-nums text-zinc-400 shrink-0"> {item.held > 0 ? `${item.held} held` : item.unit} </span>
                </div>
                {item.held > 0 && (
                  <div className={`mt-0.5 font-mono text-[10px] font-bold tabular-nums truncate ${posProfit ? "text-[#22C55E]" : "text-[#F87171]"}`} >
                    P/L {signedCedi(item.unrealizedPnL)} ({signedPct(item.unrealizedPct)})
                  </div>
                )}
              </button>
            );
          })}
        </div>
        {activeItem && (
          <div className="px-3.5 py-3 bg-[#151922] border-t border-zinc-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded-[3px] bg-[#EA8C22] px-1.5 py-0.5 font-mono text-[10px] font-extrabold tracking-wider text-[#16181D]">{activeItem.symbol}/GHS</span>
                  <span className="font-display text-sm sm:text-base font-bold uppercase text-[#F4EFE1] truncate">{activeItem.name}</span>
                </div>
                <div className="mt-0.5 text-[11px] font-mono text-zinc-400 truncate">{activeItem.market} · 12h Spot Chart · Per {activeItem.unit}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-base sm:text-lg font-extrabold tabular-nums text-[#F4EFE1]">{cedi(activeItem.buyPrice)}</div>
                <div className={`font-mono text-[10px] font-bold tabular-nums ${activeItem.variancePct >= 0 ? "text-[#22C55E]" : "text-[#F87171]"}`} >
                  {activeItem.variancePct >= 0 ? `+${activeItem.variancePct}% vs Base` : `${activeItem.variancePct}% vs Base`}
                  {activeItem.hourStepPct !== 0 && ` · ${activeItem.hourStepPct > 0 ? "+" : ""}${activeItem.hourStepPct}% 1h`}
                </div>
              </div>
            </div>
            <div className="rounded-[4px] border border-zinc-800 bg-[#0D1016] px-2.5 pt-1.5 pb-1">
              <PriceSparkline points={activeItem.series} basePrice={activeItem.basePrice} positive={activeItem.variancePct >= 0} height={52} showArea />
              <div className="mt-1 flex items-center justify-between text-[9px] font-mono text-zinc-500 tabular-nums">
                <span>-12h</span>
                <span>Base {cedi(activeItem.basePrice)}</span>
                <span>-6h</span>
                <span className="text-zinc-300 font-bold">Live</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
              <div className="rounded-[3px] border border-zinc-800 bg-[#1A1E26] px-2 py-1.5">
                <span className="block text-[9px] uppercase text-zinc-400">Range Floor</span>
                <span className="font-bold tabular-nums text-zinc-100">{cedi(activeItem.bandMin)}</span>
              </div>
              <div className="rounded-[3px] border border-zinc-800 bg-[#1A1E26] px-2 py-1.5">
                <span className="block text-[9px] uppercase text-zinc-400">Bid Payout</span>
                <span className="font-bold tabular-nums text-[#22C55E]">{cedi(activeItem.effectiveSell)}</span>
              </div>
              <div className="rounded-[3px] border border-zinc-800 bg-[#1A1E26] px-2 py-1.5">
                <span className="block text-[9px] uppercase text-zinc-400">Range Cap</span>
                <span className="font-bold tabular-nums text-zinc-100">{cedi(activeItem.bandMax)}</span>
              </div>
            </div>
            {(activeItem.held > 0 || Math.abs(activeItem.realizedPnL) >= 1) && (
              <div className="rounded-[4px] border border-zinc-800 bg-[#11141B] px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                <div className="min-w-0">
                  <span className="text-[9px] uppercase tracking-wider text-zinc-400 block">{activeItem.symbol} Position P/L{activeItem.isEstimatedBasis ? " (est. base)" : ""}</span>
                  <span className={`font-extrabold text-xs tabular-nums ${activeItem.netPnL > 0 ? "text-[#22C55E]" : activeItem.netPnL < 0 ? "text-[#F87171]" : "text-zinc-200"}`} >
                    {signedCedi(activeItem.netPnL)}
                    {activeItem.held > 0 && ` (${signedPct(activeItem.unrealizedPct)})`}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-right tabular-nums">
                  {activeItem.held > 0 && (<div> <span className="block text-[9px] uppercase text-zinc-400">Avg Entry</span> <span className="font-bold text-zinc-200"> {cedi(activeItem.avgEntry)} </span> </div>)}
                  {Math.abs(activeItem.realizedPnL) >= 1 && (
                    <div>
                      <span className="block text-[9px] uppercase text-zinc-400">Realized</span>
                      <span className={`font-bold ${activeItem.realizedPnL >= 0 ? "text-[#22C55E]" : "text-[#F87171]"}`} > {signedCedi(activeItem.realizedPnL)} </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
        <div className="rounded-[5px] border-2 border-[#16181D] bg-surface px-3 py-2 shadow-[2px_2px_0_#16181D] min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            <Wallet className="h-3 w-3 shrink-0 text-gold" />
            <span className="truncate">Dirty Buying Power</span>
          </div>
          <div className="mt-0.5 font-mono text-sm sm:text-base font-extrabold tabular-nums text-gold truncate">{cedi(p.dirty)}</div>
        </div>
        <div className="rounded-[5px] border-2 border-[#16181D] bg-surface px-3 py-2 shadow-[2px_2px_0_#16181D] min-w-0">
          <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            <span className="flex items-center gap-1.5 min-w-0"><Briefcase className="h-3 w-3 shrink-0 text-kgreen" /><span className="truncate">Crypto Wallet</span></span>
            <span className="shrink-0 font-extrabold text-zinc-200 tabular-nums">{portfolio.totalUnits.toLocaleString()}</span>
          </div>
          <div className="mt-0.5 font-mono text-sm sm:text-base font-extrabold tabular-nums text-kgreen truncate">{cedi(portfolio.totalMarkValue)}</div>
        </div>
        <div className="col-span-2 md:col-span-1 rounded-[5px] border-2 border-[#16181D] bg-surface px-3 py-2 shadow-[2px_2px_0_#16181D] min-w-0" data-testid="crypto-portfolio-pnl" >
          <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            <span className="flex items-center gap-1.5 min-w-0">
              {portfolio.totalNetPnL >= 0 ? (<TrendingUp className="h-3 w-3 shrink-0 text-kgreen" />) : (<TrendingDown className="h-3 w-3 shrink-0 text-rose-500" />)}
              <span className="truncate">Portfolio P/L</span>
            </span>
            {portfolio.hasActivity && (
              <span className={`shrink-0 font-mono text-[10px] font-extrabold tabular-nums ${portfolio.totalNetPnL > 0 ? "text-kgreen" : portfolio.totalNetPnL < 0 ? "text-rose-500" : "text-zinc-400"}`} >
                {signedPct(portfolio.totalUnits > 0 ? portfolio.totalUnrealizedPct : portfolio.totalNetPct)}
              </span>
            )}
          </div>
          <div className={`mt-0.5 font-mono text-sm sm:text-base font-extrabold tabular-nums truncate ${portfolio.totalNetPnL > 0 ? "text-kgreen" : portfolio.totalNetPnL < 0 ? "text-rose-500" : "text-zinc-300"}`} >
            {portfolio.hasActivity ? signedCedi(portfolio.totalNetPnL) : cedi(0)}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono tabular-nums text-zinc-400">
            {portfolio.hasActivity ? (
              <>
                {portfolio.totalUnits > 0 && (<span> Open:{" "} <strong className={portfolio.totalUnrealizedPnL >= 0 ? "text-kgreen" : "text-rose-500"} > {signedCedi(portfolio.totalUnrealizedPnL)} </strong> </span>)}
                {Math.abs(portfolio.totalRealizedPnL) >= 1 && (
                  <span> Realized:{" "} <strong className={portfolio.totalRealizedPnL >= 0 ? "text-kgreen" : "text-rose-500"} > {signedCedi(portfolio.totalRealizedPnL)} </strong> </span>
                )}
                {portfolio.totalOpenCostBasis > 0 && (<span> Cost: {cedi(portfolio.totalOpenCostBasis)} {portfolio.hasEstimatedBasis ? " (est.)" : ""} </span>)}
              </>
            ) : (
              <span>Buy coins to track profit &amp; loss</span>
            )}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {enriched.map((item) => {
          const held = item.held || 0;
          const lot = getLot(item);
          const rawInput = rawQtyById[item.id] ?? String(lot);
          const affordableRaw = big(p.dirty) / BigInt(Math.max(1, item.buyPrice));
          const maxAffordable = Math.max(1, Number(affordableRaw > 100000n ? 100000n : affordableRaw));
          const lotCost = BigInt(item.buyPrice) * BigInt(lot);
          const canBuyLot = big(p.dirty) >= lotCost;
          const sellQty = held > 0 ? Math.min(held, lot) : 0;
          const sellPayout = BigInt(item.effectiveSell) * BigInt(sellQty);
          const isPositive = item.variancePct >= 0;
          const isFocused = activeItem?.id === item.id;
          const hasPositionInfo = held > 0 || Math.abs(item.realizedPnL) >= 1;
          return (
            <Card key={item.id} accent={isPositive ? "green" : "red"} className={`p-3 bg-surface transition-shadow ${isFocused ? "ring-2 ring-[#EA8C22]/50" : ""}`} >
              <div className="flex items-start justify-between gap-2">
                <button type="button" onClick={() => setSelectedId(item.id)} className="min-w-0 flex-1 text-left group" >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="shrink-0 rounded-[3px] border border-[#16181D] bg-[#1A1E26] px-1.5 py-0.5 font-mono text-[10px] font-extrabold tracking-wider text-[#EA8C22]">{item.symbol}</span>
                    <span className="font-display text-base font-bold uppercase text-zinc-100 truncate group-hover:text-gold transition-colors">{item.name}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] font-mono text-zinc-400">
                    <span>{item.market}</span>
                    <span aria-hidden="true">·</span>
                    <span>per {item.unit}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`inline-flex items-center font-bold tabular-nums ${isPositive ? "text-kgreen" : "text-rose-400"}`} >
                      {isPositive ? (<TrendingUp className="h-3 w-3 mr-0.5" />) : (<TrendingDown className="h-3 w-3 mr-0.5" />)}
                      {isPositive ? `+${item.variancePct}%` : `${item.variancePct}%`}
                    </span>
                  </div>
                </button>
                <div className="text-right shrink-0">
                  <span className="block text-[9px] font-mono uppercase tracking-wider text-zinc-400">Wallet</span>
                  <span className="font-mono text-sm font-extrabold tabular-nums text-zinc-100">{held} {item.unit}</span>
                </div>
              </div>
              <div className="mt-2.5 pt-2.5 border-t border-zinc-800/70 grid grid-cols-[1fr_1fr_84px] items-center gap-2">
                <div className="min-w-0">
                  <span className="block text-[9px] font-mono uppercase tracking-wider text-zinc-400">Ask (Buy)</span>
                  <span className="font-mono text-sm font-extrabold tabular-nums text-gold truncate block">{cedi(item.buyPrice)}</span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[9px] font-mono uppercase tracking-wider text-zinc-400"> Bid ({item.spreadPct >= 0 ? `+${item.spreadPct}` : item.spreadPct}%) </span>
                  <span className="font-mono text-sm font-extrabold tabular-nums text-kgreen truncate block">{cedi(item.effectiveSell)}</span>
                </div>
                <div className="comic-dark text-zinc-300 rounded-[3px] border border-zinc-800/70 bg-[#11141B] px-1.5 py-1">
                  <PriceSparkline points={item.series} basePrice={item.basePrice} positive={isPositive} height={26} />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2 text-[9px] font-mono text-zinc-400 tabular-nums">
                <span className="shrink-0">{cedi(item.bandMin)}</span>
                <div className="relative h-1.5 flex-1 rounded-full bg-zinc-800/70 overflow-hidden">
                  <div className={`h-full rounded-full ${isPositive ? "bg-kgreen" : "bg-[#EA8C22]"}`} style={{ width: `${Math.max(8, Math.round(item.bandPos))}%` }} />
                </div>
                <span className="shrink-0">{cedi(item.bandMax)}</span>
              </div>
              {hasPositionInfo && (
                <div className="mt-2.5 rounded-[4px] border border-zinc-800/80 bg-surface2/50 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
                  <div className="min-w-0">
                    {held > 0 ? (
                      <>
                        <span className="block text-[9px] uppercase tracking-wider text-zinc-400">Value {cedi(item.markValue)} · Avg {cedi(item.avgEntry)} {item.isEstimatedBasis ? " est." : ""}</span>
                        {Math.abs(item.realizedPnL) >= 1 && (
                          <span className="block text-[9px] text-zinc-400"> Realized:{" "} <strong className={item.realizedPnL >= 0 ? "text-kgreen" : "text-rose-500"} > {signedCedi(item.realizedPnL)} </strong> </span>
                        )}
                      </>
                    ) : (
                      <span className="block text-[9px] uppercase tracking-wider text-zinc-400">Closed Position · Realized P/L</span>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-[9px] uppercase tracking-wider text-zinc-400"> {held > 0 ? "Open P/L" : "Net P/L"} </span>
                    <span
                      className={`font-extrabold text-[11px] ${
                        (held > 0 ? item.unrealizedPnL : item.realizedPnL) > 0 ? "text-kgreen" : (held > 0 ? item.unrealizedPnL : item.realizedPnL) < 0 ? "text-rose-500" : "text-zinc-300"
                      }`}
                    >
                      {signedCedi(held > 0 ? item.unrealizedPnL : item.realizedPnL)}
                      {held > 0 && ` (${signedPct(item.unrealizedPct)})`}
                    </span>
                  </div>
                </div>
              )}
              <div className="mt-2.5 pt-2.5 border-t border-zinc-800/70 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 shrink-0">Amount</span>
                    <div className="inline-flex items-center rounded-[4px] border border-zinc-800 bg-surface2/70 overflow-hidden">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} trade amount`}
                        onClick={() => setLot(item.id, Math.max(1, lot - 1))}
                        className="px-2 py-1 text-xs font-mono font-extrabold text-zinc-200 hover:bg-zinc-800/30 active:bg-zinc-800/50"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        aria-label={`${item.name} trade amount`}
                        value={rawInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRawQtyById((prev) => ({ ...prev, [item.id]: val }));
                          const parsed = Math.floor(Number(val));
                          if (Number.isFinite(parsed) && parsed >= 1) {setLotById((prev) => ({ ...prev, [item.id]: Math.min(1000000, parsed) }));}
                        }}
                        onBlur={() => setLot(item.id, lot)}
                        className="w-12 bg-transparent py-1 text-center font-mono text-xs font-extrabold tabular-nums text-zinc-100 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        aria-label={`Increase ${item.name} trade amount`}
                        onClick={() => setLot(item.id, lot + 1)}
                        className="px-2 py-1 text-xs font-mono font-extrabold text-zinc-200 hover:bg-zinc-800/30 active:bg-zinc-800/50"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 5, 10].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setLot(item.id, preset)}
                        className={`rounded-[3px] border px-2 py-1 text-[10px] font-mono font-bold tabular-nums transition-colors ${
                          lot === preset ? "border-[#16181D] bg-[#1A1E26] text-[#EA8C22]" : "border-zinc-800 bg-surface2/60 text-zinc-300 hover:border-zinc-600"
                        }`}
                      >
                        {preset}x
                      </button>
                    ))}
                    {held > 0 && (
                      <button
                        type="button"
                        onClick={() => setLot(item.id, held)}
                        className={`rounded-[3px] border px-2 py-1 text-[10px] font-mono font-bold tabular-nums transition-colors ${
                          lot === held && ![1, 5, 10].includes(lot) ? "border-[#16181D] bg-[#1A1E26] text-[#22C55E]" : "border-zinc-800 bg-surface2/60 text-zinc-300 hover:border-zinc-600"
                        }`}
                      >
                        HELD
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setLot(item.id, maxAffordable)}
                      className={`rounded-[3px] border px-2 py-1 text-[10px] font-mono font-bold transition-colors ${
                        lot === maxAffordable && ![1, 5, 10, held].includes(lot) ? "border-[#16181D] bg-[#1A1E26] text-[#EA8C22]" : "border-zinc-800 bg-surface2/60 text-zinc-300 hover:border-zinc-600"
                      }`}
                    >
                      MAX
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Btn
                    variant={canBuyLot ? "gold" : "ghost"}
                    disabled={!canBuyLot}
                    className="w-full min-w-0 !px-2 !py-2 !text-[11px] truncate"
                    onClick={() => act("commodity_buy", { commodityId: item.id, quantity: lot })}
                  >
                    Buy {lot} · {cedi(lotCost)}
                  </Btn>
                  <Btn
                    variant={sellQty > 0 ? "green" : "ghost"}
                    disabled={sellQty <= 0}
                    className="w-full min-w-0 !px-2 !py-2 !text-[11px] truncate"
                    onClick={() => act("commodity_sell", { commodityId: item.id, quantity: sellQty }, {onResult: (r) => toast.success(`Sold ${r.toSell} ${item.unit} (${item.name}) for ${cedi(r.payout)} Dirty Cash!`),})}
                  >
                    {sellQty > 0 ? `Sell ${sellQty} · ${cedi(sellPayout)}` : "Sell (0)"}
                  </Btn>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
