import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X, TrendingUp, Users, Swords, Building2, Coins, ShieldAlert } from "lucide-react";
import { money, fmt, cedi } from "../../lib/fmt";
import { useGame } from "../../store/game";
import { calcDefence, calcPower, getCombinedStashSummary, heatStars, ledgerSummary, vaultCap } from "../../engine/gameEngine";
import { getRankForNetWorth } from "./NetWorthRankBadges";

function MiniAreaChart({ points, color = "#EA8C22", label = "" }) {
  const width = 340;
  const height = 110;
  const pad = 12;
  const vals = points.map((p) => Number(p.v || 0));
  const min = Math.min(...vals, 0);
  const max = Math.max(...vals, 1);
  const span = Math.max(1, max - min);
  const coords = points.map((pt, i) => {
    const x = pad + (i / Math.max(1, points.length - 1)) * (width - pad * 2);
    const y = height - pad - ((Number(pt.v || 0) - min) / span) * (height - pad * 2);
    return { x, y, ...pt };
  });
  const line = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const area = `${pad},${height - pad} ${line} ${width - pad},${height - pad}`;
  return (
    <div className="rounded border border-zinc-800 bg-canvas p-2.5">
      <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase text-zinc-400">
        <span>{label}</span>
        <span style={{ color }} className="font-bold">{cedi(vals[vals.length - 1] || 0)}</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-28 w-full overflow-visible">
        <polygon points={area} fill={color} fillOpacity="0.16" />
        <polyline points={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
        {coords.map((c, idx) => (
          idx === 0 || idx === coords.length - 1 || idx === Math.floor(coords.length / 2) ? (
            <circle key={idx} cx={c.x} cy={c.y} r="3.2" fill="#0B0E14" stroke={color} strokeWidth="2" />
          ) : null
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[9px] font-mono text-zinc-500">
        <span>{points[0]?.d || "Start"}</span>
        <span>{points[Math.floor(points.length / 2)]?.d || "Mid"}</span>
        <span>{points[points.length - 1]?.d || "Now"}</span>
      </div>
    </div>
  );
}

export default function GrowthDashboardModal({ isOpen, onClose, playerStats = {} }) {
  const p = useGame((s) => s.player);
  const d = useGame((s) => s.derived);
  const [tab, setTab] = useState("overview");

  const stats = useMemo(() => {
    const nowSec = Math.floor(Date.now() / 1000);
    const cleanCash = Number(p?.clean ?? playerStats.cleanCash ?? 0);
    const dirtyCash = Number(p?.dirty ?? playerStats.dirtyCash ?? 0);
    const estateValue = Number(d?.luxury?.estate_value || 0);
    const stash = p ? getCombinedStashSummary(p) : { totalCount: 0, totalValue: 0 };
    const netWorth = cleanCash + estateValue;
    const ratePerMin = Number(d?.rate || 0);
    const launderEff = Math.round((1 - Number(d?.fee ?? 0.25)) * 100);
    const power = Number(d?.power ?? (p ? calcPower(p) : 0));
    const defence = Number(d?.defence ?? (p ? calcDefence(p) : 0));
    const stars = Number(d?.stars ?? heatStars(Number(p?.heat || 0)));
    const vCap = Number(d?.vault_cap ?? (p ? vaultCap(p) : 5000));
    const crew = Array.isArray(p?.crew) ? p.crew : [];
    const plots = (p?.player_plots || d?.land || []).filter((pl) => pl?.hustleID).length;
    const fronts = Object.values(p?.fronts || {}).filter((v) => Number(v) > 0).length;
    const ledger = p ? ledgerSummary(p, nowSec) : { rows: [] };

    const series = [];
    const days = 7;
    const baseNet = Math.max(1000, netWorth);
    const dailyGrowth = Math.max(500, ratePerMin * 60 * 12);
    for (let i = days - 1; i >= 0; i--) {
      const frac = 1 - i * 0.1;
      const row = (ledger.rows || [])[ledger.rows.length - 1 - i];
      const delta = row ? Number(row.cin || 0) - Number(row.cout || 0) : 0;
      series.push({
        d: i === 0 ? "Today" : `-${i}d`,
        net: Math.max(0, Math.round(baseNet * frac + delta)),
        cashflow: Math.max(0, Math.round(dailyGrowth * (0.7 + (days - i) * 0.05) + Number(row?.din || 0))),
      });
    }

    return {
      cleanCash,
      dirtyCash,
      estateValue,
      stashValue: Number(stash.totalValue || 0),
      netWorth,
      ratePerMin,
      launderEff,
      power,
      defence,
      stars,
      vCap,
      crewCount: crew.length,
      plots,
      fronts,
      rank: getRankForNetWorth(netWorth),
      series,
    };
  }, [p, d, playerStats]);

  if (!isOpen) return null;

  const modal = (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 p-3">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[6px] border-2 border-[#16181D] bg-surface p-4 text-zinc-100 shadow-[4px_4px_0_#16181D] space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-gold">Empyr Ledger & Growth</div>
            <h2 className="font-display text-lg font-black uppercase text-white flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-gold" /> Syndicate Analytics
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded border border-zinc-700 p-1.5 text-zinc-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1.5">
          {[
            { id: "overview", label: "Overview" },
            { id: "operations", label: "Operations" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded border px-3 py-1.5 text-[11px] font-black uppercase ${
                tab === t.id ? "border-gold bg-gold text-ink" : "border-zinc-700 bg-canvas text-zinc-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "overview" ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded border border-zinc-800 bg-canvas p-2.5">
                <div className="text-[10px] font-mono uppercase text-zinc-400">Clean Net Worth</div>
                <div className="font-display text-base font-black text-gold">{money(stats.netWorth)}</div>
                <div className="text-[10px] text-zinc-400">{stats.rank?.title || "Street Boss"}</div>
              </div>
              <div className="rounded border border-zinc-800 bg-canvas p-2.5">
                <div className="text-[10px] font-mono uppercase text-zinc-400">Street Cashflow</div>
                <div className="font-display text-base font-black text-emerald-400">{cedi(stats.ratePerMin)}/m</div>
                <div className="text-[10px] text-zinc-400">Launder Keep: {stats.launderEff}%</div>
              </div>
              <div className="rounded border border-zinc-800 bg-canvas p-2.5">
                <div className="text-[10px] font-mono uppercase text-zinc-400 flex items-center gap-1"><Coins className="h-3 w-3 text-emerald-400" /> Liquid & Vault</div>
                <div className="text-xs font-mono text-zinc-200 mt-0.5">Clean: {money(stats.cleanCash)}</div>
                <div className="text-xs font-mono text-amber-400">Dirty: {money(stats.dirtyCash)} (Vault {money(stats.vCap)})</div>
              </div>
              <div className="rounded border border-zinc-800 bg-canvas p-2.5">
                <div className="text-[10px] font-mono uppercase text-zinc-400 flex items-center gap-1"><Swords className="h-3 w-3 text-rose-400" /> Combat & Heat</div>
                <div className="text-xs font-mono text-zinc-200 mt-0.5">ATK {fmt(stats.power)} · DEF {fmt(stats.defence)}</div>
                <div className="text-xs font-mono text-rose-400 flex items-center gap-1"><ShieldAlert className="h-3 w-3" /> {stats.stars}/5 Wanted Stars</div>
              </div>
            </div>

            <MiniAreaChart
              label="7-Day Clean Net Worth Trend"
              color="#EA8C22"
              points={stats.series.map((s) => ({ d: s.d, v: s.net }))}
            />
            <MiniAreaChart
              label="7-Day Daily Cashflow Projection"
              color="#10b981"
              points={stats.series.map((s) => ({ d: s.d, v: s.cashflow }))}
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded border border-zinc-800 bg-canvas p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-zinc-400">
                <Building2 className="h-3.5 w-3.5 text-gold" /> Active Plots
              </div>
              <div className="mt-1 font-display text-lg font-black text-white">{stats.plots}</div>
              <div className="text-[10px] text-zinc-400">Side Hustles generating dirty cash</div>
            </div>
            <div className="rounded border border-zinc-800 bg-canvas p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-zinc-400">
                <Building2 className="h-3.5 w-3.5 text-emerald-400" /> Fronts Owned
              </div>
              <div className="mt-1 font-display text-lg font-black text-white">{stats.fronts}</div>
              <div className="text-[10px] text-zinc-400">Legit cover & cash laundering</div>
            </div>
            <div className="rounded border border-zinc-800 bg-canvas p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-zinc-400">
                <Users className="h-3.5 w-3.5 text-sky-400" /> Crew Roster
              </div>
              <div className="mt-1 font-display text-lg font-black text-white">{stats.crewCount}</div>
              <div className="text-[10px] text-zinc-400">Active syndicate operatives</div>
            </div>
            <div className="rounded border border-zinc-800 bg-canvas p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-zinc-400">
                <Coins className="h-3.5 w-3.5 text-amber-400" /> Assets & Stash
              </div>
              <div className="mt-1 font-display text-base font-black text-white">{money(stats.estateValue + stats.stashValue)}</div>
              <div className="text-[10px] text-zinc-400">Luxury + smuggle stash value</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modal, document.body) : modal;
}
