import React, { useMemo, useState } from "react";
import {
  Coins,
  Crosshair,
  Factory,
  FileText,
  Flame,
  Landmark,
  Lock,
  Shield,
  Siren,
  Skull,
  Swords,
  Truck,
  Wind,
} from "lucide-react";
import { Card } from "./ui";

const CATEGORY_ICON = {
  Arrest: Lock,
  Heists: Crosshair,
  Robbery: Skull,
  Smuggling: Truck,
  Laundering: Coins,
  Police: Siren,
  Cooling: Wind,
  Rivals: Swords,
  Turf: Swords,
  Facility: Factory,
  Finance: Landmark,
};

function fmtHeatNum(n) {
  const v = Math.round((Number(n) || 0) * 10) / 10;
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

function fmtShortTime(ts) {
  if (!ts) return "--:--";
  const d = new Date(ts * 1000);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleString("en-GB", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function CrimeHistoryLog({ heatLog = [], currentHeat = 0, compact = false }) {
  const [filter, setFilter] = useState("all");
  const entries = useMemo(() => (Array.isArray(heatLog) ? heatLog : []), [heatLog]);

  const summary = useMemo(() => {
    let crimes = 0;
    let added = 0;
    let cooled = 0;
    let arrests = 0;
    for (const e of entries) {
      if (e.category === "Arrest") arrests += 1;
      const d = Number(e.delta || 0);
      if (d > 0) {
        crimes += 1;
        added += d;
      } else if (d < 0) {
        cooled += Math.abs(d);
      }
    }
    return {
      crimes,
      added: Math.round(added * 10) / 10,
      cooled: Math.round(cooled * 10) / 10,
      arrests,
    };
  }, [entries]);

  const filtered = useMemo(() => {
    if (filter === "crimes") return entries.filter((e) => Number(e.delta || 0) > 0);
    if (filter === "cool") return entries.filter((e) => Number(e.delta || 0) < 0);
    if (filter === "arrests") return entries.filter((e) => e.category === "Arrest");
    return entries;
  }, [entries, filter]);

  return (
    <div className="space-y-2.5" data-testid="crime-history-log">
      <div className="grid grid-cols-3 gap-1.5">
        <Card accent="red" className="!p-2 min-w-0">
          <div className="flex items-center gap-1 text-[9px] font-mono font-bold uppercase text-zinc-400">
            <Flame className="h-3 w-3 text-red-400 shrink-0" />
            <span className="truncate">Crimes</span>
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-sm font-black text-red-400" data-testid="crime-history-count">{summary.crimes}</span>
            <span className="text-[10px] font-bold text-red-300/80">+{fmtHeatNum(summary.added)}</span>
          </div>
        </Card>
        <Card accent="green" className="!p-2 min-w-0">
          <div className="flex items-center gap-1 text-[9px] font-mono font-bold uppercase text-zinc-400">
            <Shield className="h-3 w-3 text-emerald-400 shrink-0" />
            <span className="truncate">Cooled</span>
          </div>
          <div className="mt-0.5 font-mono text-sm font-black text-emerald-400 tabular-nums" data-testid="crime-history-cooled">
            -{fmtHeatNum(summary.cooled)}
          </div>
        </Card>
        <Card accent={summary.arrests > 0 ? "red" : "none"} className="!p-2 min-w-0">
          <div className="flex items-center gap-1 text-[9px] font-mono font-bold uppercase text-zinc-400">
            <Lock className="h-3 w-3 text-amber-400 shrink-0" />
            <span className="truncate">Arrests</span>
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-sm font-black text-zinc-100" data-testid="crime-history-arrests">{summary.arrests}</span>
            <span className="text-[10px] font-bold text-zinc-400">{Math.round(currentHeat || 0)}/100</span>
          </div>
        </Card>
      </div>

      <div className="flex items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {[
            ["all", `All (${entries.length})`],
            ["crimes", `Crimes (${summary.crimes})`],
            ["cool", "Cool"],
            ["arrests", `Arrests (${summary.arrests})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              data-testid={`crime-filter-${key}`}
              className={`btn-press rounded-[4px] border border-[#16181D] px-2 py-1 font-mono text-[10px] font-black uppercase tracking-wide ${
                filter === key
                  ? "bg-[#EA8C22] text-[#16181D] shadow-[1px_1px_0_#16181D]"
                  : "bg-surface text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={`space-y-1.5 ${compact ? "max-h-[46dvh] overflow-y-auto pr-0.5" : ""}`} data-testid="crime-history-list">
        {filtered.length === 0 ? (
          <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-5 text-center text-zinc-500">
            <FileText className="mx-auto h-6 w-6 text-zinc-600 mb-1.5" />
            <div className="font-mono text-xs font-bold uppercase text-zinc-300">Clean Record</div>
            <div className="font-mono text-[10px] text-zinc-500 mt-0.5">No matching heat entries</div>
          </div>
        ) : (
          filtered.map((entry) => {
            const delta = Number(entry.delta || 0);
            const isArrest = entry.category === "Arrest";
            const isCrime = delta > 0;
            const Icon = CATEGORY_ICON[entry.category] || FileText;
            return (
              <div
                key={entry.id}
                data-testid="crime-history-row"
                className={`flex items-center justify-between gap-2 rounded-[5px] border-2 px-2.5 py-2 text-xs shadow-[1.5px_1.5px_0_#16181D] ${
                  isArrest
                    ? "border-red-600/80 bg-red-950/35"
                    : "border-[#16181D] bg-surface"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div
                    className={`h-7 w-7 rounded-[4px] border border-[#16181D] flex items-center justify-center shrink-0 ${
                      isArrest
                        ? "bg-red-600 text-white"
                        : isCrime
                          ? "bg-red-950/60 text-red-400"
                          : "bg-emerald-950/60 text-emerald-400"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[11px] font-black text-zinc-100 truncate leading-tight">
                      {entry.charge}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 font-mono text-[9.5px] text-zinc-400 tabular-nums">
                      <span className="uppercase font-bold text-zinc-500">{entry.category}</span>
                      <span className="text-zinc-600">·</span>
                      <span>{fmtShortTime(entry.t)}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 font-mono tabular-nums">
                  <div
                    className={`text-xs font-black leading-tight ${
                      isArrest || isCrime ? "text-red-400" : "text-emerald-400"
                    }`}
                  >
                    {isArrest && delta === 0
                      ? "100"
                      : `${delta > 0 ? "+" : ""}${fmtHeatNum(delta)}`}
                  </div>
                  <div className="text-[9.5px] font-bold text-zinc-500 leading-tight mt-0.5">
                    {fmtHeatNum(entry.before)} → {fmtHeatNum(entry.after)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
