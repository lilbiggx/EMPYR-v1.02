import React, { useMemo, useState } from "react";
import {
  X,
  Users,
  Car,
  Building2,
  Check,
  Coins,
  Crown,
  Sparkles,
  Flame,
  ShieldAlert,
  HeartPulse,
  Lock,
} from "lucide-react";
import { cedi } from "../../../lib/fmt";
import {
  DRIVER_TRAITS,
  EMPIRE_RACKETS,
  getBailCost,
  xpForNextLevel,
} from "./syndicateRoadData";
import { resolveCharacterLook } from "../../three/characterMesh";
import { renderPortrait3D } from "../../three/portraitRenderer";

const portraitCache = new Map();

export function getCrewPortraitUrl(member, player, config) {
  if (!member) return null;
  const app = member.appearance || {};
  const key = `${member.id}_${member.isBoss ? "boss" : "crew"}_${app.skin || ""}_${app.jacketColor || ""}_${app.hairStyle || ""}`;
  if (portraitCache.has(key)) return portraitCache.get(key);
  try {
    let look;
    if (member.isBoss) {
      look = resolveCharacterLook({ boss: true, player, config });
    } else if (member.sourceCrew) {
      look = resolveCharacterLook({ crew: member.sourceCrew, player, config });
    } else {
      const pseudoCrew = {
        id: member.id,
        name: member.name,
        gender: app.gender || "male",
        look: {
          gender: app.gender || "male",
          skin: app.skin || "#5a3825",
          hair: app.hairStyle || "fade",
          hairColor: "#141418",
          glasses: app.glasses || "none",
          outfit: {
            top: app.jacketColor || "#1f2937",
            bottom: app.bottomColor || "#18181b",
            shoes: "#111827",
          },
        },
      };
      look = resolveCharacterLook({ crew: pseudoCrew, player, config });
    }
    const url = renderPortrait3D(look);
    portraitCache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

function StatBar({ label, value, max = 100, color = "bg-amber-400" }) {
  const pct = Math.max(4, Math.min(100, Math.round((value / max) * 100)));
  return (
    <div className="flex items-center gap-2">
      <span className="w-12 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </span>
      <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-6 text-right text-[11px] font-bold tabular-nums text-slate-200">
        {Math.round(value)}
      </span>
    </div>
  );
}

export default function SafehouseOverlay({
  initialTab = "crew",
  onClose,
  cleanCash = 0,
  heatPct = 0,
  roster,
  assignedDriverId,
  vehicles,
  selectedVehicleId,
  racketLevels,
  player,
  config,
  onAssignDriver,
  onPayBail,
  onBuyVehicle,
  onSelectVehicle,
}) {
  const [tab, setTab] = useState(initialTab);
  const [driversOnly, setDriversOnly] = useState(false);

  const visibleRoster = useMemo(() => {
    if (!driversOnly) return roster;
    return roster.filter((m) => m.archetype === "Driver" || m.isBoss);
  }, [roster, driversOnly]);

  const readyCount = useMemo(
    () => roster.filter((m) => m.status === "IDLE").length,
    [roster]
  );

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#080c15] text-slate-100">
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-amber-500/20 bg-[#0d1322]">
        <div className="flex items-center gap-2 min-w-0">
          <Crown className="w-4 h-4 text-amber-400 shrink-0" />
          <h2 className="text-sm font-black uppercase tracking-[0.14em] text-amber-100 truncate">
            Empyr Safehouse
          </h2>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#141c2f] border border-emerald-500/30"
            title="Clean Cash"
          >
            <Coins className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-extrabold tabular-nums text-emerald-300">
              {cedi(cleanCash)}
            </span>
          </div>
          <div
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#141c2f] border border-amber-500/30"
            title="City Police Heat"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[11px] font-extrabold tabular-nums text-amber-300">
              {Math.round(heatPct)}%
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Safehouse"
            title="Close"
            className="w-8 h-8 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-2 bg-[#0a0f1c] border-b border-slate-800/90">
        {[
          { id: "crew", label: "Crew", icon: Users },
          { id: "garage", label: "Garage", icon: Car },
          { id: "rackets", label: "Empyr", icon: Building2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-bold uppercase tracking-wider transition border ${
                active
                  ? "bg-amber-500/20 text-amber-300 border-amber-400/50"
                  : "bg-[#111827] text-slate-400 border-slate-800 hover:text-slate-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5">
        {tab === "crew" && (
          <>
            <div className="flex items-center justify-between gap-2 bg-[#111827] border border-slate-800 rounded-xl px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-bold text-amber-300 tabular-nums">{readyCount}</span>
                <span>Ready</span>
              </div>
              <button
                type="button"
                onClick={() => setDriversOnly((v) => !v)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border transition ${
                  driversOnly
                    ? "bg-amber-500/25 text-amber-200 border-amber-400/50"
                    : "bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200"
                }`}
              >
                {driversOnly ? "Drivers + Boss" : "All Crew"}
              </button>
            </div>

            <div className="space-y-2">
              {visibleRoster.map((member) => {
                const isDriver = member.archetype === "Driver";
                const isLockup = member.status === "LOCKUP";
                const isClinic = member.status === "CLINIC";
                const isUnavailable = member.status !== "IDLE";
                const isAssigned = !isUnavailable && assignedDriverId === member.id;
                const trait = member.trait ? DRIVER_TRAITS[member.trait] : null;
                const bailCost = getBailCost(member);
                const portraitUrl = getCrewPortraitUrl(member, player, config);
                const nextXp = xpForNextLevel(member.level);
                const xpPct = Math.min(100, Math.round(((member.xp || 0) / Math.max(1, nextXp)) * 100));

                return (
                  <div
                    key={member.id}
                    className={`rounded-xl p-2.5 border transition ${
                      isAssigned
                        ? "bg-[#151e33] border-amber-400/60"
                        : isDriver
                          ? "bg-[#101626] border-amber-500/25"
                          : "bg-[#0e1422] border-slate-800"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="relative w-12 h-12 rounded-lg bg-[#080c16] border border-slate-700/80 overflow-hidden shrink-0 flex items-center justify-center">
                        {portraitUrl ? (
                          <img src={portraitUrl} alt={member.name} className="w-full h-full object-cover" />
                        ) : (
                          <Users className="w-5 h-5 text-slate-500" />
                        )}
                        <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[9px] font-black text-center text-amber-300 py-0.5 tabular-nums">
                          LV {member.level}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <h3 className="text-xs font-extrabold text-slate-100 truncate">{member.name}</h3>
                            {member.isRented && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/40 text-[9px] font-black uppercase shrink-0">
                                Merc
                              </span>
                            )}
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider shrink-0 ${
                              isDriver
                                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                : member.isBoss
                                  ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                                  : "bg-slate-800 text-slate-300 border border-slate-700"
                            }`}
                          >
                            {member.archetype}
                          </span>
                        </div>
                        {trait && (
                          <div className="mt-1 flex items-center gap-1 text-[10px] text-amber-200/90">
                            <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                            <span className="font-bold">{trait.name}</span>
                            <span className="text-amber-300/75 font-mono">· {trait.short}</span>
                          </div>
                        )}
                        {member.isMainCrew && (
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
                              <div className="h-full bg-sky-400" style={{ width: `${xpPct}%` }} />
                            </div>
                            <span className="text-[9px] text-slate-400 tabular-nums">
                              {member.xp || 0}/{nextXp} XP
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                      <StatBar label="Drive" value={member.stats?.driving || 40} color="bg-amber-400" />
                      <StatBar label="Tough" value={member.stats?.toughness || 40} color="bg-emerald-400" />
                      <StatBar label="Agil" value={member.stats?.agility || 40} color="bg-sky-400" />
                      <StatBar label="Nerve" value={member.stats?.nerve || 40} color="bg-purple-400" />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      {isLockup ? (
                        <>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950/70 border border-rose-500/50 text-[10px] font-black uppercase tracking-wider text-rose-300">
                            <ShieldAlert className="w-3 h-3" />
                            {member.bailKind === "nsawam" ? "Nsawam" : "Lockup"}
                          </span>
                          {member.bailUnskippable ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400">
                              <Lock className="w-3 h-3" />
                              Sentence
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={cleanCash < bailCost}
                              onClick={() => onPayBail(member.id)}
                              className={`px-3 py-1 rounded-lg text-[10.5px] font-extrabold uppercase tracking-wider transition ${
                                cleanCash >= bailCost
                                  ? "bg-rose-600 hover:bg-rose-500 text-white"
                                  : "bg-slate-800 text-slate-500 cursor-not-allowed"
                              }`}
                            >
                              Bail {cedi(bailCost)}
                            </button>
                          )}
                        </>
                      ) : isClinic ? (
                        <>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-950/70 border border-sky-500/40 text-[10px] font-black uppercase tracking-wider text-sky-300">
                            <HeartPulse className="w-3 h-3" />
                            Clinic
                          </span>
                          <span className="text-[10px] font-bold text-slate-500 uppercase">Recovering</span>
                        </>
                      ) : isUnavailable ? (
                        <>
                          <span className="text-[10px] font-bold uppercase text-slate-500">Unavailable</span>
                          <Lock className="w-3.5 h-3.5 text-slate-600" />
                        </>
                      ) : isAssigned ? (
                        <>
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-400">
                            <Check className="w-3.5 h-3.5" />
                            Active Driver
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/50 text-[10px] font-black uppercase">
                            Ready
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Ready
                          </span>
                          <button
                            type="button"
                            onClick={() => onAssignDriver(member.id)}
                            className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10.5px] font-black uppercase tracking-wider transition"
                          >
                            Drive
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === "garage" && (
          <div className="space-y-2">
            {vehicles.map((v) => {
              const selected = selectedVehicleId === v.id;
              const canAfford = cleanCash >= v.cost;
              return (
                <div
                  key={v.id}
                  className={`rounded-xl p-2.5 border transition ${
                    selected ? "bg-[#151e33] border-amber-400/60" : "bg-[#101626] border-slate-800"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-lg border border-white/15 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: v.bodyColor }}
                      >
                        <Car className="w-4 h-4" style={{ color: v.accentColor }} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-xs font-extrabold text-slate-100 truncate">{v.name}</h3>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider shrink-0 ${
                              v.source === "luxury"
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                : "bg-slate-800 text-amber-300"
                            }`}
                          >
                            {v.tierName}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{v.desc}</p>
                      </div>
                    </div>
                    {v.unlocked ? (
                      selected ? (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-[10px] font-black uppercase text-amber-300">
                          <Check className="w-3 h-3" />
                          Active
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectVehicle(v.id)}
                          className="shrink-0 px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10.5px] font-black uppercase tracking-wider transition"
                        >
                          Equip
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyVehicle(v.id)}
                        className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition ${
                          canAfford
                            ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                            : "bg-slate-800 text-slate-500 cursor-not-allowed"
                        }`}
                      >
                        {cedi(v.cost)}
                      </button>
                    )}
                  </div>
                  <div className="mt-2 space-y-1">
                    <StatBar label="Speed" value={Math.round((v.speed / 38) * 100)} color="bg-amber-400" />
                    <StatBar label="Grip" value={Math.round((v.handling / 3.9) * 100)} color="bg-sky-400" />
                    <StatBar label="Armor" value={Math.round((v.armor / 300) * 100)} color="bg-emerald-400" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "rackets" && (
          <div className="space-y-2">
            {EMPIRE_RACKETS.map((racket) => {
              const lvl = Number(racketLevels?.[racket.id] || 0);
              return (
                <div key={racket.id} className="rounded-xl p-3 bg-[#101626] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-extrabold text-slate-100">{racket.name}</h3>
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-black tabular-nums text-amber-300">
                          LV {lvl}/{racket.maxLevel}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">{racket.sourceHint}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: racket.maxLevel }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${i < lvl ? "bg-amber-400" : "bg-slate-800"}`}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-300">
                    {lvl > 0 ? racket.bonusLabel(lvl) : `LV 1: ${racket.bonusLabel(1)}`}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="p-2.5 border-t border-slate-800 bg-[#0d1322]">
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-[0.14em] transition"
        >
          Back
        </button>
      </div>
    </div>
  );
}
