import React, { useMemo, useState, useEffect } from "react";
import {
  Building2,
  Lock,
  Users,
  AlertTriangle,
  ShieldCheck,
  Wrench,
  MapPin,
  LayoutGrid,
  Focus,
  X,
  TrendingDown,
  ShoppingCart,
  Banknote,
  Sparkles,
} from "lucide-react";
import { useGame } from "../../../store/game";
import { APARTMENTS, CONDITION_THRESHOLDS, STATION_REPAIR_RATE, WEAR_RATES } from "../../../data/gameData";
import { toast } from "../../../lib/toastGate";

const TIER_BADGE = {
  1: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  2: "bg-teal-500/20 text-teal-300 border-teal-500/40",
  3: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
  4: "bg-amber-500/20 text-amber-300 border-amber-500/40",
};

function condColor(cond) {
  if (cond >= 80) return { bar: "bg-emerald-400", text: "text-emerald-300" };
  if (cond >= 50) return { bar: "bg-amber-400", text: "text-amber-300" };
  if (cond >= CONDITION_THRESHOLDS.worn) return { bar: "bg-orange-500", text: "text-orange-300" };
  return { bar: "bg-rose-500", text: "text-rose-300" };
}

function shortMoney(n) {
  const num = Number(n || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(num % 1_000_000 === 0 ? 0 : 1)}M`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}K`;
  return String(num);
}

function shortTurf(label) {
  const m = String(label || "").match(/Turf\s+(\d+)/i);
  return m ? `T${m[1]}` : String(label || "").split(" ")[0];
}

export default function Apartments({ focusApartmentId = null, siteKey = null } = {}) {
  const player = useGame((s) => s.player);
  const derived = useGame((s) => s.derived);
  const act = useGame((s) => s.act);

  const resolvedFocusId = useMemo(() => {
    if (focusApartmentId && APARTMENTS.some((a) => a.id === focusApartmentId)) return focusApartmentId;
    const keyStr = String(siteKey || "");
    if (keyStr.startsWith("apartment_")) {
      const id = keyStr.slice("apartment_".length);
      if (APARTMENTS.some((a) => a.id === id)) return id;
    }
    return null;
  }, [focusApartmentId, siteKey]);

  const [selectedId, setSelectedId] = useState(resolvedFocusId || APARTMENTS[0]?.id || "apt_1");
  const [showAll, setShowAll] = useState(!resolvedFocusId);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (resolvedFocusId) {
      setSelectedId(resolvedFocusId);
      setShowAll(false);
    } else {
      setShowAll(true);
    }
  }, [resolvedFocusId]);

  const list = useMemo(() => {
    const derivedApts = Array.isArray(derived?.apartments) ? derived.apartments : null;
    if (derivedApts && derivedApts.length === APARTMENTS.length) return derivedApts;
    return APARTMENTS.map((apt) => {
      const owned = Boolean(player?.apartments?.[apt.id]?.owned);
      const condition = Number(player?.apartment_condition?.[apt.id] ?? 100);
      const active = owned && condition >= CONDITION_THRESHOLDS.worn;
      const turf_unlocked = apt.turfId === "zone_21"
        || Boolean(player?.pacified_turfs?.[apt.turfId])
        || (player?.player_plots || []).some((pl) => pl?.isUnlocked && pl.turfZoneId === apt.turfId);
      const assigned_crew_id = player?.apartment_assign?.[apt.id] || null;
      return { ...apt, owned, condition, active, turf_unlocked, assigned_crew_id };
    });
  }, [derived?.apartments, player]);

  const selected = list.find((a) => a.id === (resolvedFocusId && !showAll ? resolvedFocusId : selectedId)) || list[0];
  const quartersBonus = Math.min(5, player?.upgrades?.quarters || 0);
  const aptBonus = list.reduce((sum, a) => sum + (a.active ? a.crewBonus : 0), 0);
  const crewCap = 9 + quartersBonus + aptBonus;
  const crewCount = (player?.crew || []).filter((c) => !c.merc).length;

  const eligibleCrew = useMemo(() => {
    const now = Date.now() / 1000;
    return (player?.crew || []).filter((c) => {
      if (c.merc || c.status === "kidnapped" || c.injury || (c.injured_until && c.injured_until > now)) return false;
      return !c.assign || c.assign === `apartment:${selected?.id}`;
    });
  }, [player?.crew, selected?.id]);

  const runAction = async (type, payload, okMsg) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await act(type, payload);
      if (res?.ok !== false) toast.success(okMsg);
    } catch (e) {
      toast.error(e?.message || "Failed");
    } finally {
      setBusy(false);
    }
  };

  if (!selected) return null;
  const tone = condColor(selected.condition);
  const curBal = Number(selected.currency === "clean" ? player?.clean || 0 : player?.dirty || 0);
  const canAffordBuy = curBal >= selected.cost;
  const assignedCrew = selected.assigned_crew_id
    ? (player?.crew || []).find((c) => c.id === selected.assigned_crew_id) || null
    : null;
  const isStaffed = Boolean(
    assignedCrew &&
    assignedCrew.assign === `apartment:${selected.id}` &&
    !assignedCrew.injury &&
    assignedCrew.status !== "kidnapped"
  );

  return (
    <div className="space-y-2.5 pb-3 text-zinc-100" data-testid={`apartment-ui-${selected.id}`}>
      {/* Minimal Icon Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-black ${TIER_BADGE[selected.tier] || TIER_BADGE[1]}`}>
            T{selected.tier}
          </span>
          <Building2 className="h-4 w-4 shrink-0" style={{ color: selected.accentHex || "#38bdf8" }} />
          <h2 className="truncate font-display text-lg font-bold uppercase leading-none text-white">
            {selected.name}
          </h2>
        </div>
        {resolvedFocusId && (
          <button
            type="button"
            title={showAll ? "Focus" : "All 8"}
            aria-label={showAll ? "Focus" : "All 8"}
            onClick={() => setShowAll((prev) => !prev)}
            className="btn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 text-sky-300 hover:border-sky-400"
          >
            {showAll ? <Focus className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Icon Stat Strip */}
      <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-xs">
        <div className="flex flex-col items-center justify-center gap-0.5 rounded-md border border-zinc-800 bg-zinc-900/90 py-2" title="Crew / Cap">
          <Users className="h-3.5 w-3.5 text-sky-400" />
          <span className="font-black text-white">{crewCount}/{crewCap}</span>
        </div>
        <div className="flex flex-col items-center justify-center gap-0.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 py-2" title="Crew Bonus">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          <span className="font-black text-emerald-300">+{selected.crewBonus}</span>
        </div>
        <div className="flex flex-col items-center justify-center gap-0.5 rounded-md border border-zinc-800 bg-zinc-900/90 py-2" title="Turf">
          <MapPin className="h-3.5 w-3.5" style={{ color: selected.accentHex || "#38bdf8" }} />
          <span className="font-black text-zinc-200">{shortTurf(selected.turfLabel)}</span>
        </div>
        <div className="flex flex-col items-center justify-center gap-0.5 rounded-md border border-zinc-800 bg-zinc-900/90 py-2" title="Status">
          {!selected.turf_unlocked ? (
            <>
              <Lock className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-black text-amber-300">--</span>
            </>
          ) : !selected.owned ? (
            <>
              <Banknote className={`h-3.5 w-3.5 ${selected.currency === "clean" ? "text-emerald-400" : "text-amber-400"}`} />
              <span className="font-black text-white">₵{shortMoney(selected.cost)}</span>
            </>
          ) : (
            <>
              {selected.active ? (
                <ShieldCheck className={`h-3.5 w-3.5 ${tone.text}`} />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              )}
              <span className={`font-black ${tone.text}`}>{Math.round(selected.condition)}%</span>
            </>
          )}
        </div>
      </div>

      {/* Compact Icon Grid (only when "All 8" toggled or no focus site) */}
      {showAll && (
        <div className="grid grid-cols-4 gap-1.5">
          {list.map((apt) => {
            const isSel = apt.id === selected.id;
            const c = condColor(apt.condition);
            return (
              <button
                key={apt.id}
                type="button"
                title={apt.name}
                onClick={() => setSelectedId(apt.id)}
                className={`flex flex-col items-center gap-0.5 rounded-md border px-1.5 py-2 font-mono text-[10px] transition ${
                  isSel
                    ? "border-sky-400 bg-sky-500/15"
                    : "border-zinc-800 bg-zinc-900/80 hover:border-zinc-600"
                }`}
              >
                <span className={`rounded border px-1 text-[9px] font-black ${TIER_BADGE[apt.tier] || TIER_BADGE[1]}`}>
                  T{apt.tier}
                </span>
                <span className="font-black text-emerald-300">+{apt.crewBonus}</span>
                {!apt.turf_unlocked ? (
                  <Lock className="h-3 w-3 text-zinc-500" />
                ) : apt.owned ? (
                  <span className={`font-bold ${c.text}`}>{Math.round(apt.condition)}%</span>
                ) : (
                  <ShoppingCart className="h-3 w-3 text-amber-300" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Primary Action Card — Zero Fluff */}
      {!selected.turf_unlocked ? (
        <div className="flex items-center justify-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/90 py-3 font-mono text-xs font-bold text-amber-300">
          <Lock className="h-4 w-4" />
          <span>{shortTurf(selected.turfLabel)}</span>
        </div>
      ) : !selected.owned ? (
        <button
          type="button"
          disabled={busy || !canAffordBuy}
          onClick={() => runAction("buy_apartment", { id: selected.id }, `${selected.name} +${selected.crewBonus}`)}
          className={`flex w-full items-center justify-center gap-2 rounded-md py-3 font-mono text-sm font-black uppercase tracking-wider transition ${
            canAffordBuy
              ? "bg-sky-500 text-zinc-950 hover:bg-sky-400"
              : "cursor-not-allowed border border-zinc-800 bg-zinc-900 text-zinc-500"
          }`}
        >
          <ShoppingCart className="h-4 w-4" />
          <span>₵{selected.cost.toLocaleString()}</span>
          <span className={`rounded px-1.5 py-0.5 text-[10px] ${selected.currency === "clean" ? "bg-emerald-950/70 text-emerald-300" : "bg-amber-950/70 text-amber-300"}`}>
            {selected.currency === "clean" ? "CLN" : "DRT"}
          </span>
        </button>
      ) : (
        <div className="space-y-2.5 rounded-md border border-zinc-800 bg-zinc-900/90 p-2.5">
          {/* Condition Gauge + Rate Icon */}
          <div className="flex items-center gap-2">
            {isStaffed ? (
              <Wrench className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <TrendingDown className="h-4 w-4 shrink-0 text-amber-400" />
            )}
            <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
              <div className={`h-full transition-all ${tone.bar}`} style={{ width: `${Math.max(0, Math.min(100, selected.condition))}%` }} />
              <div className="absolute top-0 bottom-0 w-0.5 bg-white/70" style={{ left: `${CONDITION_THRESHOLDS.worn}%` }} />
            </div>
            <span className={`shrink-0 font-mono text-[11px] font-black ${isStaffed ? "text-emerald-300" : "text-amber-300"}`}>
              {isStaffed ? `+${STATION_REPAIR_RATE}%/m` : `-${WEAR_RATES.apartment}%/m`}
            </span>
          </div>

          {/* Caretaker Crew Picker (Icon-First) */}
          <div className="flex items-center gap-1.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-zinc-700 bg-zinc-950">
              <Wrench className={`h-4 w-4 ${isStaffed ? "text-emerald-400" : "text-zinc-500"}`} />
            </div>
            <select
              aria-label="Crew"
              value={selected.assigned_crew_id || ""}
              disabled={busy}
              onChange={(e) => {
                const cid = e.target.value || null;
                runAction(
                  "assign_apartment_crew",
                  { id: selected.id, cid },
                  cid ? `+${STATION_REPAIR_RATE}%/m` : "—"
                );
              }}
              className="h-9 flex-1 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 font-mono text-xs text-zinc-100 focus:border-sky-400 focus:outline-none"
            >
              <option value="">—</option>
              {eligibleCrew.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · L{c.lvl || 1}
                </option>
              ))}
            </select>
            {assignedCrew && (
              <button
                type="button"
                aria-label="Clear"
                title="Clear"
                disabled={busy}
                onClick={() => runAction("assign_apartment_crew", { id: selected.id, cid: null }, "—")}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
