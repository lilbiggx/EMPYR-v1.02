import React, { useEffect, useRef, useState, useMemo } from "react";
import * as d3 from "d3";
import { useGame } from "../../store/game";
import { money } from "../../lib/fmt";
import { playTurfCaptureSfx, playClick as playClickSfx } from "../../lib/sound";
import { triggerHaptic } from "../../lib/haptics";
import { EMPIRE_33_TURFS, MAP_HALF_W, MAP_HALF_D } from "../three/ObuasiMapData";
import { Shield, Crosshair, Radio, Award, Compass, Lock, CheckCircle2, MapPin, X } from "lucide-react";

const TIER_FACTION_COLORS = {
  1: "#10b981",
  2: "#f59e0b",
  3: "#38bdf8",
  4: "#c084fc",
};

const TIER_FACTIONS = {
  1: "High Street Crew",
  2: "Market & Rail Syndicate",
  3: "Industrial Cartel",
  4: "Highland Sovereign",
};

const SVG_W = 600;
const SVG_H = 400;
const PAD_X = 16;
const PAD_Y = 20;

function worldToSvgX(x) {
  return PAD_X + ((x + MAP_HALF_W) / (MAP_HALF_W * 2)) * (SVG_W - PAD_X * 2);
}

function worldToSvgY(z) {
  return PAD_Y + ((z + MAP_HALF_D) / (MAP_HALF_D * 2)) * (SVG_H - PAD_Y * 2 - 18);
}

const OBUASI_TURFS_GEO = [...EMPIRE_33_TURFS]
  .sort((a, b) => a.zoneNumber - b.zoneNumber)
  .map((t) => {
    const [bx0, bx1, bz0, bz1] = t.box;
    const x0 = worldToSvgX(bx0);
    const x1 = worldToSvgX(bx1);
    const y0 = worldToSvgY(bz0);
    const y1 = worldToSvgY(bz1);
    const cleanName = t.name.replace(/^Turf\s+\d+\s*·\s*/i, "");
    const heistBonusPct = t.tier + 1;
    return {
      id: t.id,
      zoneNumber: t.zoneNumber,
      code: t.code,
      name: cleanName,
      fullName: t.name,
      shortName: t.code,
      tagline: t.tagline,
      landmarkFeature: t.landmarkFeature,
      parentDistrictId: t.parentDistrictId,
      tier: t.tier,
      rect: { x: x0, y: y0, w: Math.max(12, x1 - x0), h: Math.max(12, y1 - y0) },
      center: [(x0 + x1) / 2, (y0 + y1) / 2],
      defaultFaction: TIER_FACTIONS[t.tier] || "Obuasi Rival Syndicate",
      factionColor: TIER_FACTION_COLORS[t.tier] || "#f59e0b",
      heistBonusLabel: `+${heistBonusPct}% District Heist Cut`,
    };
  });

export default function TurfWarD3Map({ onClose, compact = false }) {
  const svgRef = useRef(null);
  const p = useGame((s) => s.player);
  const act = useGame((s) => s.act);
  const busy = useGame((s) => s.busy);
  const [selectedId, setSelectedId] = useState("zone_21");
  const [tierFilter, setTierFilter] = useState("all");

  const gangRepMap = p?.gang_reputation || p?.gang_rep || {};
  const turfActivity = p?.turf_feed || p?.turf_activity || [];

  const unlockedZoneIds = useMemo(() => {
    const set = new Set(["zone_21"]);
    (Array.isArray(p?.player_plots) ? p.player_plots : []).forEach((pl) => {
      if (pl?.isUnlocked && pl?.turfZoneId) set.add(pl.turfZoneId);
    });
    return set;
  }, [p?.player_plots]);

  const enrichedTurfs = useMemo(() => {
    return OBUASI_TURFS_GEO.map((geo) => {
      const unlocked = unlockedZoneIds.has(geo.id);
      const defaultRep = geo.id === "zone_21" ? 52 : unlocked ? 42 : 16 + (geo.tier - 1) * 4;
      const rep = Math.max(0, Math.min(100, Number(gangRepMap[geo.id] ?? defaultRep)));
      const status =
        rep >= 75
          ? "LOCKED DOWN"
          : rep >= 50
          ? "SYNDICATE TURF"
          : rep >= 30 || unlocked
          ? "CONTESTED"
          : "RIVAL HELD";
      return {
        ...geo,
        unlocked,
        rep,
        status,
        unlockedBonus: rep >= 50,
      };
    });
  }, [gangRepMap, unlockedZoneIds]);

  const visibleGridTurfs = useMemo(() => {
    if (tierFilter === "owned") return enrichedTurfs.filter((t) => t.unlocked || t.rep >= 50);
    if (tierFilter === "all") return enrichedTurfs;
    const tierNum = Number(tierFilter);
    return enrichedTurfs.filter((t) => t.tier === tierNum);
  }, [enrichedTurfs, tierFilter]);

  const selectedTurf = useMemo(
    () => enrichedTurfs.find((x) => x.id === selectedId) || enrichedTurfs[0],
    [enrichedTurfs, selectedId]
  );

  const totalHeistBonusPct = useMemo(() => {
    const unlockedCount = enrichedTurfs.filter((x) => x.rep >= 50).length;
    const avg = enrichedTurfs.reduce((a, b) => a + b.rep, 0) / Math.max(1, enrichedTurfs.length);
    return Math.min(25, Math.round(avg * 0.12 + unlockedCount * 0.6));
  }, [enrichedTurfs]);

  const controlledCount = useMemo(
    () => enrichedTurfs.filter((x) => x.rep >= 50).length,
    [enrichedTurfs]
  );

  const fortifyCostClean = 4500 + (p?.level || 1) * 400;

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const repColorScale = d3
      .scaleLinear()
      .domain([0, 35, 55, 100])
      .range(["#ef4444", "#f59e0b", "#10b981", "#fbbf24"]);

    const defs = svg.append("defs");
    const filter = defs
      .append("filter")
      .attr("id", "turf-glow")
      .attr("x", "-20%")
      .attr("y", "-20%")
      .attr("width", "140%")
      .attr("height", "140%");
    filter.append("feGaussianBlur").attr("stdDeviation", "3").attr("result", "blur");
    const feMerge = filter.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "blur");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");

    svg
      .append("rect")
      .attr("width", SVG_W)
      .attr("height", SVG_H)
      .attr("rx", 10)
      .attr("fill", "#08121d");

    const polyG = svg.append("g");
    enrichedTurfs.forEach((turf) => {
      const isSelected = turf.id === selectedId;
      const baseColor = repColorScale(turf.rep);
      const fillColor = turf.unlocked
        ? d3.interpolateRgb("#10b981", baseColor)(0.55)
        : d3.interpolateRgb("#1e293b", baseColor)(0.52);

      const group = polyG
        .append("g")
        .style("cursor", "pointer")
        .on("click", () => {
          playClickSfx();
          triggerHaptic("light");
          setSelectedId(turf.id);
        });

      group
        .append("rect")
        .attr("x", turf.rect.x + 1.5)
        .attr("y", turf.rect.y + 1.5)
        .attr("width", Math.max(8, turf.rect.w - 3))
        .attr("height", Math.max(8, turf.rect.h - 3))
        .attr("rx", 4)
        .attr("fill", fillColor)
        .attr("fill-opacity", isSelected ? 0.62 : turf.unlocked ? 0.38 : 0.22)
        .attr("stroke", isSelected ? "#fbbf24" : turf.unlocked ? "#34d399" : baseColor)
        .attr("stroke-width", isSelected ? 2.5 : turf.unlocked ? 1.4 : 0.9)
        .attr("filter", isSelected ? "url(#turf-glow)" : null);

      group
        .append("text")
        .attr("x", turf.center[0])
        .attr("y", turf.center[1] - 2)
        .attr("text-anchor", "middle")
        .attr("fill", isSelected ? "#fef08a" : "#f8fafc")
        .attr("font-size", isSelected ? 10 : 8.5)
        .attr("font-weight", "800")
        .attr("font-family", "JetBrains Mono, monospace")
        .text(turf.code);

      group
        .append("text")
        .attr("x", turf.center[0])
        .attr("y", turf.center[1] + 10)
        .attr("text-anchor", "middle")
        .attr("fill", turf.rep >= 50 ? "#6ee7b7" : "#cbd5e1")
        .attr("font-size", 7.8)
        .attr("font-weight", "700")
        .attr("font-family", "JetBrains Mono, monospace")
        .text(`${turf.rep}%`);
    });

    svg
      .append("text")
      .attr("x", SVG_W / 2)
      .attr("y", SVG_H - 6)
      .attr("text-anchor", "middle")
      .attr("fill", "#94a3b8")
      .attr("font-size", 8.5)
      .attr("font-family", "JetBrains Mono, monospace")
      .attr("letter-spacing", 2)
      .text("OBUASI 33-TURF TERRITORIAL GRID · T01–T33");
  }, [enrichedTurfs, selectedId]);

  const handleTurfAction = (mode) => {
    if (!selectedTurf || busy) return;
    playTurfCaptureSfx();
    triggerHaptic("turf");
    act("turf_war_action", {
      district_id: selectedTurf.id,
      district_name: selectedTurf.fullName,
      parent_district_id: selectedTurf.parentDistrictId,
      rival_faction: selectedTurf.defaultFaction,
      districtId: selectedTurf.id,
      districtName: selectedTurf.fullName,
      mode,
    });
  };

  return (
    <div
      className={`comic-dark rounded-2xl border border-amber-500/30 bg-[#090b10]/[0.98] text-zinc-100 shadow-2xl ${
        compact ? "p-3.5" : "p-3.5 sm:p-5"
      }`}
      data-testid="turf-war-d3-map"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Compass className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-sm sm:text-base font-black uppercase tracking-wider text-amber-300">
                Obuasi 33-Turf Control Map
              </h3>
              <span className="font-mono text-[10.5px] font-bold text-emerald-300 tabular-nums">
                {controlledCount}/33 Held · +{totalHeistBonusPct}% Heist Cut
              </span>
            </div>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
            title="Close Turf Map"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        <div className="lg:col-span-7 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="flex items-center gap-1 text-rose-400">
                <span className="h-2 w-2 rounded-sm bg-rose-500" /> &lt;30% Rival
              </span>
              <span className="flex items-center gap-1 text-amber-300">
                <span className="h-2 w-2 rounded-sm bg-amber-400" /> 30–49% Contested
              </span>
              <span className="flex items-center gap-1 text-emerald-300">
                <span className="h-2 w-2 rounded-sm bg-emerald-400" /> 50%+ Controlled
              </span>
            </div>
            <span className="text-zinc-500 tabular-nums">{unlockedZoneIds.size}/33 Plots Unlocked</span>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#08121d]">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-auto block select-none"
              data-testid="turf-d3-svg"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {[
              { id: "all", label: "All 33" },
              { id: "owned", label: `Owned (${enrichedTurfs.filter((t) => t.unlocked || t.rep >= 50).length})` },
              { id: "1", label: "T1" },
              { id: "2", label: "T2" },
              { id: "3", label: "T3" },
              { id: "4", label: "T4" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  playClickSfx();
                  setTierFilter(f.id);
                }}
                className={`btn-press rounded border px-2 py-1 text-[10px] font-mono font-bold uppercase ${
                  tierFilter === f.id
                    ? "border-amber-400 bg-amber-500/20 text-amber-200"
                    : "border-white/10 bg-zinc-900 text-zinc-400 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-8 gap-1 max-h-32 overflow-y-auto pr-0.5">
            {visibleGridTurfs.map((turf) => {
              const active = turf.id === selectedId;
              return (
                <button
                  key={turf.id}
                  type="button"
                  onClick={() => {
                    playClickSfx();
                    setSelectedId(turf.id);
                  }}
                  title={turf.fullName}
                  className={`btn-press rounded-lg border px-1 py-1.5 min-h-[40px] flex flex-col justify-center text-center transition ${
                    active
                      ? "border-amber-400 bg-amber-500/20 text-amber-200"
                      : turf.unlocked
                      ? "border-emerald-500/35 bg-emerald-950/20 text-zinc-200 hover:border-emerald-400"
                      : "border-white/10 bg-zinc-900/80 text-zinc-400 hover:text-white"
                  }`}
                >
                  <div className="truncate font-mono text-[9.5px] font-bold">{turf.code}</div>
                  <div className="font-mono text-[9px] text-emerald-300 tabular-nums">{turf.rep}%</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-2.5">
          {selectedTurf && (
            <div className="rounded-xl border border-white/10 bg-zinc-900/90 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: selectedTurf.factionColor }}
                    />
                    <h4 className="font-display text-sm font-black uppercase text-white truncate">
                      {selectedTurf.code} · {selectedTurf.name}
                    </h4>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-zinc-400">
                    <MapPin className="h-3 w-3 shrink-0 text-amber-400" />
                    <span className="truncate">{selectedTurf.landmarkFeature}</span>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[9.5px] font-bold ${
                    selectedTurf.rep >= 50
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {selectedTurf.status}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-zinc-400">
                <span>Tier {selectedTurf.tier} · Plot #{selectedTurf.zoneNumber}</span>
                <span className={selectedTurf.unlocked ? "text-emerald-400 font-bold" : "text-zinc-500"}>
                  {selectedTurf.unlocked ? "Plot Unlocked" : "Fogged Plot"}
                </span>
              </div>

              <div className="mt-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-amber-400" />
                    Turf Gang Rep
                  </span>
                  <span className="font-bold text-amber-300 tabular-nums">{selectedTurf.rep} / 100%</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 via-emerald-400 to-yellow-300 transition-all duration-300"
                    style={{ width: `${selectedTurf.rep}%` }}
                  />
                </div>
              </div>

              <div
                className={`mt-2.5 rounded-lg border p-2 text-[11px] ${
                  selectedTurf.unlockedBonus
                    ? "border-emerald-500/35 bg-emerald-950/25 text-emerald-200"
                    : "border-white/10 bg-black/40 text-zinc-400"
                }`}
              >
                <div className="flex items-center justify-between font-bold gap-2">
                  <span className="flex items-center gap-1 truncate">
                    {selectedTurf.unlockedBonus ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    )}
                    <span className="truncate">{selectedTurf.heistBonusLabel}</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase shrink-0">
                    {selectedTurf.unlockedBonus ? "ACTIVE" : "50% Rep"}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTurfAction("capture")}
                  data-testid="turf-capture-btn"
                  className="btn-press flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-amber-200 hover:bg-amber-500/30 disabled:opacity-50 cursor-pointer"
                >
                  <Crosshair className="h-3.5 w-3.5 shrink-0" />
                  Push Turf
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTurfAction("fortify")}
                  data-testid="turf-fortify-btn"
                  className="btn-press flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-50 cursor-pointer"
                >
                  <Shield className="h-3.5 w-3.5 shrink-0" />
                  Fortify
                </button>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
                <span>Push: Combat (+14% Rep)</span>
                <span>Fortify: {money(fortifyCostClean)} Clean (+10%)</span>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-zinc-900/90 p-2.5" data-testid="turf-activity-feed">
            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
              <span className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Radio className="h-3.5 w-3.5 text-amber-400" />
                Live Turf Feed
              </span>
              <span className="font-mono text-[9px] text-zinc-500">OBUASI COMMS</span>
            </div>
            <div className="mt-2 max-h-28 space-y-1.5 overflow-y-auto pr-1 text-[11px]">
              {turfActivity.length > 0 ? (
                turfActivity.slice(0, 6).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-2 rounded border border-white/5 bg-black/40 px-2 py-1"
                  >
                    <span className="text-zinc-200 leading-snug">{ev.msg || ev.text}</span>
                    {ev.repDelta ? (
                      <span className="shrink-0 font-mono text-[9px] text-emerald-400">+{ev.repDelta} REP</span>
                    ) : null}
                  </div>
                ))
              ) : (
                <>
                  <div className="rounded border border-white/5 bg-black/40 px-2 py-1 text-zinc-300">
                    • <strong className="text-amber-300">T01 Central High Street:</strong> Home Base perimeter secure.
                  </div>
                  <div className="rounded border border-white/5 bg-black/40 px-2 py-1 text-zinc-300">
                    • <strong className="text-cyan-300">T03 Makola Market Square:</strong> Push turf rep to 50%+ to unlock bonus heist cut.
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
