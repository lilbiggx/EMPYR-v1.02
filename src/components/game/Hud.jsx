import React, { useMemo } from "react";
import {
  Banknote,
  BellRing,
  Briefcase,
  Coins,
  Crosshair,
  HeartPulse,
  Lock,
  Moon,
  Search,
  Shield,
  Siren,
  Skull,
  Sparkles,
  Star,
  Sun,
  Swords,
  UserCheck,
  Zap,
} from "lucide-react";
import { useGame } from "../../store/game";
import { useTheme } from "../ThemeProvider";
import { calcPower, calcDefence, vaultCap, heatStars, xpNeeded } from "../../engine/gameEngine";
import { ERA_MODIFIERS } from "../../engine/WorldSimEngine";
import { useWorldStore } from "../../stores/useWorldStore";
import { fmt, dur, big } from "../../lib/fmt";
import { collectGlobalReadyOps } from "../../lib/globalReadyOps";
import { useNow } from "../../hooks/useNow";
import { getRankForNetWorth } from "./NetWorthRankBadges";
import AnimatedCedi from "./AnimatedCedi";

function ArrestHudBanner({ arrestedUntil, openMore, act }) {
  const now = useNow(1000);
  if (!arrestedUntil || now >= arrestedUntil) return null;
  const arrestTimeLeft = Math.max(0, arrestedUntil - now);
  return (
    <div className="flex min-h-[32px] items-center justify-between gap-2 border-b border-red-500/40 bg-gradient-to-r from-[#8F1D1C] via-[#A62120] to-[#7D1918] px-3 py-1 text-white">
      <button
        type="button"
        onClick={() => openMore("heat")}
        className="btn-press flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase hover:underline tabular-nums text-white"
        title={`Locked Up · ${dur(arrestTimeLeft)}`}
        aria-label="Open Police & Heat Control"
      >
        <Siren className="h-3.5 w-3.5 text-amber-300 shrink-0" />
        <span>Detained · {dur(arrestTimeLeft)}</span>
      </button>
      <button
        type="button"
        onClick={() => act("post_bail")}
        title="Post Bail"
        aria-label="Post Bail"
        className="btn-press flex h-6 items-center gap-1 rounded-md border border-amber-200/45 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] px-2 text-[10px] font-display font-extrabold uppercase tracking-wider text-[#090B10]"
      >
        <Coins className="h-3 w-3 shrink-0" />
        <span>Bail</span>
      </button>
    </div>
  );
}

const Hud = React.memo(function Hud() {
  const p = useGame((s) => s.player);
  const d = useGame((s) => s.derived);
  const openMore = useGame((s) => s.openMore);
  const setTab = useGame((s) => s.setTab);
  const setQuickJumpOpen = useGame((s) => s.setQuickJumpOpen);
  const setReadyOpsOpen = useGame((s) => s.setReadyOpsOpen);
  const act = useGame((s) => s.act);
  const worldEraId = useGame((s) => s.worldSim?.era?.eraId || s.player?.worldSim?.era?.eraId);
  const storeEraId = useWorldStore((s) => s.activeEraId);
  const activeEra = ERA_MODIFIERS[worldEraId || storeEraId] || ERA_MODIFIERS.SUSU_BOOM;
  const { theme, toggleTheme } = useTheme();
  const liveNow = useNow(3000);
  const nowSec = Math.floor(liveNow || useGame.getState().now());
  const readyOpsSummary = useMemo(() => collectGlobalReadyOps(p, d, nowSec), [p, d, nowSec]);

  const crewStats = useMemo(() => {
    const crewList = Array.isArray(p?.crew) ? p.crew : [];
    const totalCrew = crewList.length;
    const isCrewInjured = (c) => Boolean(c?.injury || Number(c?.injured_until || 0) > nowSec);
    const sickCrew = crewList.filter(isCrewInjured).length;
    const busyIds = new Set();
    crewList.forEach((c) => {
      if (c.assign) busyIds.add(c.id);
    });
    Object.values(p?.front_assign || {}).forEach((cid) => cid && busyIds.add(cid));
    Object.values(p?.hustle_assign || {}).forEach((cid) => cid && busyIds.add(cid));
    Object.values(p?.hustle_managers || {}).forEach((ids) => Array.isArray(ids) && ids.forEach((cid) => cid && busyIds.add(cid)));
    Object.values(p?.plot_hustle_managers || {}).forEach((ids) => Array.isArray(ids) && ids.forEach((cid) => cid && busyIds.add(cid)));
    Object.values(p?.facility_assign || {}).forEach((ids) => Array.isArray(ids) && ids.forEach((cid) => cid && busyIds.add(cid)));
    (Array.isArray(p?.heists) ? p.heists : []).forEach((h) => {
      if (Array.isArray(h?.crew)) h.crew.forEach((cid) => cid && busyIds.add(cid));
      if (h?.sel && typeof h.sel === "object") Object.values(h.sel).forEach((cid) => cid && busyIds.add(cid));
    });
    const busyCrew = crewList.filter((c) => !isCrewInjured(c) && c.status !== "kidnapped" && busyIds.has(c.id)).length;
    const readyCrew = crewList.filter(
      (c) => !isCrewInjured(c) && c.status !== "kidnapped" && (c.morale ?? 85) >= 30 && !busyIds.has(c.id)
    ).length;
    return { totalCrew, sickCrew, busyCrew, readyCrew };
  }, [p, nowSec]);

  if (!p || !d) return null;

  const { totalCrew, sickCrew, busyCrew, readyCrew } = crewStats;
  const atkPower = d.power ?? calcPower(p);
  const defPower = d.defence ?? calcDefence(p);
  const heat = Number(p.heat || 0);
  const stars = d.stars ?? heatStars(heat);
  const activeHeists = p.heists?.length || 0;
  const vCap = Number(d.vault_cap ?? vaultCap(p));
  const exposed = big(p.dirty) > big(vCap);
  const estateValue = Number(d?.luxury?.estate_value || 0);
  const dirtyCash = Number(p?.dirty || 0);
  const netWorth =
    d?.late?.bests?.net_worth_now != null
      ? Math.max(0, Number(d.late.bests.net_worth_now) - dirtyCash)
      : Number(p?.clean || 0) + estateValue;
  const currentRank = getRankForNetWorth(netWorth);
  const RankIcon = currentRank.icon || Shield;
  const xpReq = Math.max(1, Number(d?.xp_needed ?? xpNeeded(p.level || 1)));
  const xpCur = Number(p.xp || 0);
  const xpPct = Math.min(100, Math.max(0, Math.round((xpCur / xpReq) * 100)));

  return (
    <header
      className="z-20 w-full shrink-0 border-b border-zinc-800/80 dark:border-white/[0.08] bg-surface dark:bg-[#0B0F17] text-xs select-none shadow-[0_6px_24px_rgba(0,0,0,0.35)]"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      data-testid="hud"
    >
      <div className="kente-trim" aria-hidden="true" />
      <div className="mx-auto w-full max-w-7xl">
        {!!p.arrested_until && <ArrestHudBanner arrestedUntil={p.arrested_until} openMore={openMore} act={act} />}
        <div className="flex items-center justify-between gap-1.5 border-b border-zinc-800/60 dark:border-white/[0.06] bg-surface dark:bg-[#0E131D] px-2.5 py-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 whitespace-nowrap">
            <button
              type="button"
              onClick={() => openMore("stats")}
              className={`btn-press flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface2/80 dark:bg-white/[0.05] ${currentRank.badgeColor} hover:text-gold transition-colors`}
              title={`Rank: ${currentRank.name} · Open Boss Stats`}
              aria-label={`Rank: ${currentRank.name}`}
            >
              <RankIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openMore("stats")}
              className="btn-press font-display text-xs sm:text-sm font-extrabold uppercase tracking-[0.07em] text-zinc-100 hover:text-gold truncate min-w-0 transition-colors"
              title="Open Boss Stats & Trophies"
            >
              {p.name}
            </button>
            <button
              type="button"
              onClick={() => openMore("skills")}
              className="btn-press flex h-6 items-center gap-0.5 rounded-md px-1.5 font-mono text-[10.5px] font-bold shrink-0 tabular-nums transition-colors bg-surface2/80 dark:bg-white/[0.05] text-gold hover:bg-gold/15"
              title={`Level ${p.level} · Skill Tree`}
              aria-label={`Level ${p.level}`}
            >
              <Zap className="h-3 w-3 text-gold shrink-0" />
              <span>{p.level}</span>
            </button>
            {(p.skill_points || 0) > 0 && (
              <button
                type="button"
                onClick={() => setTab("crew")}
                data-testid="hud-sp-train-crew-btn"
                className="btn-press flex h-6 items-center gap-0.5 rounded-md px-1.5 font-mono text-[10.5px] font-extrabold shrink-0 border tabular-nums transition-colors border-amber-200/45 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] text-[#090B10]"
                title={`${p.skill_points} SP Available · Train Crew`}
                aria-label={`${p.skill_points} Skill Points`}
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>{p.skill_points}</span>
              </button>
            )}
            {p.difficulty === "hardcore" && (
              <button
                type="button"
                onClick={() => openMore("settings")}
                data-testid="hud-hardcore-badge"
                className="btn-press flex h-6 w-6 items-center justify-center rounded-md border border-red-500/40 bg-red-950/60 text-red-300 shrink-0"
                title="Hardcore Nsawam Stakes Active (+25% Heists, +35% Legacy)"
                aria-label="Hardcore Mode"
              >
                <Skull className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => openMore("rivalevents")}
              data-testid="hud-world-era-btn"
              className="btn-press hidden sm:flex h-6 w-6 items-center justify-center rounded-md hover:bg-white/[0.06] shrink-0"
              title={`${activeEra.name}: ${activeEra.description}`}
              aria-label={activeEra.name}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: activeEra.badgeColor }} />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              data-sound="toggle"
              data-testid="hud-theme-toggle"
              className="btn-press flex h-6 w-6 items-center justify-center rounded-md text-gold hover:bg-white/[0.06] shrink-0"
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5 text-[#E5B84B] shrink-0" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-amber-700 shrink-0" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setReadyOpsOpen(true)}
              data-sound="toggle"
              data-testid="hud-ready-ops-btn"
              className={`btn-press relative flex h-6 items-center justify-center gap-0.5 rounded-md px-1.5 shrink-0 transition-colors ${
                readyOpsSummary.urgentCount > 0
                  ? "bg-rose-950/60 text-rose-300"
                  : readyOpsSummary.counts.total > 0
                  ? "bg-emerald-950/55 text-emerald-300"
                  : "text-zinc-400 hover:text-gold hover:bg-white/[0.06]"
              }`}
              title={`Ready Ops & Alerts (${readyOpsSummary.counts.total})`}
              aria-label={`Ready Ops and Alerts (${readyOpsSummary.counts.total})`}
            >
              <BellRing className="h-3.5 w-3.5 shrink-0" />
              {readyOpsSummary.counts.total > 0 && (
                <span className="font-mono text-[10px] font-bold tabular-nums leading-none">
                  {readyOpsSummary.counts.total}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setQuickJumpOpen(true)}
              data-sound="toggle"
              data-testid="hud-quick-jump-btn"
              className="btn-press flex h-6 w-6 items-center justify-center rounded-md text-zinc-300 hover:text-gold hover:bg-white/[0.06] shrink-0"
              title="Quick Jump"
              aria-label="Quick Jump"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => openMore("heat")}
              data-testid="hud-wanted-btn"
              className={`btn-press flex h-6 items-center gap-0.5 rounded-md px-1.5 shrink-0 transition-colors ${
                stars >= 4
                  ? "bg-rose-950/60 text-rose-300"
                  : stars >= 2
                  ? "bg-amber-950/40 text-amber-300"
                  : "bg-white/[0.04] hover:bg-white/[0.08]"
              }`}
              title={`Wanted ${stars}/5`}
            >
              <span className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className={`h-2.5 w-2.5 shrink-0 ${
                      i <= stars
                        ? stars >= 4
                          ? "text-rose-400 fill-rose-400"
                          : "text-[#E5B84B] fill-[#E5B84B]"
                        : "text-zinc-600"
                    }`}
                  />
                ))}
              </span>
              {((p.lie_low_until || 0) > nowSec || (p.shield_until || 0) > nowSec) && (
                <span
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    (p.lie_low_until || 0) > nowSec ? "bg-emerald-400" : "bg-sky-400"
                  }`}
                />
              )}
            </button>
          </div>
        </div>

        <div className="h-[2px] w-full bg-zinc-800/80 dark:bg-[#080B10] overflow-hidden" title={`LV${p.level}`}>
          <div
            className="h-full bg-gradient-to-r from-[#B57B1B] via-[#E5B84B] to-[#FFE082] transition-[width] duration-500"
            style={{ width: `${xpPct}%` }}
          />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 bg-surface2/80 dark:bg-[#0B0F17] px-2.5 py-1 text-zinc-100">
          <button
            type="button"
            onClick={() => openMore("statement")}
            className="btn-press flex items-center gap-1 min-w-0 text-left hover:opacity-90"
            title={`Dirty · ${fmt(p.dirty)}`}
          >
            <Banknote className="h-3.5 w-3.5 shrink-0 text-gold" />
            <div className="font-mono text-xs sm:text-sm font-extrabold tracking-tight text-gold tabular-nums leading-none truncate">
              <AnimatedCedi value={p.dirty} mode="fmt" boostClassName="brightness-125" />
            </div>
          </button>

          <div className="flex flex-col items-center gap-1 font-mono tabular-nums shrink-0 px-3 border-x border-zinc-800/70 dark:border-white/[0.08]">
            <div className="flex items-center justify-center gap-2.5 text-[11px] font-bold leading-none">
              <button
                type="button"
                onClick={() => openMore("inventory")}
                className="btn-press flex items-center gap-1 text-gold hover:brightness-125"
                title={`ATK ${atkPower}`}
              >
                <Swords className="h-3 w-3 text-gold shrink-0" />
                <span>{atkPower}</span>
              </button>
              <button
                type="button"
                onClick={() => openMore("vault")}
                className="btn-press flex items-center gap-1 text-sky-300 hover:brightness-125"
                title={`DEF ${defPower}`}
              >
                <Shield className="h-3 w-3 text-sky-400 shrink-0" />
                <span>{defPower}</span>
              </button>
              <button
                type="button"
                onClick={() => openMore("vault")}
                data-testid="hud-vault-btn"
                className={`btn-press flex items-center gap-1 hover:brightness-125 ${
                  exposed ? "text-rose-400 font-bold" : "text-zinc-300"
                }`}
                title={`Vault ${fmt(vCap)}`}
              >
                <Lock className={`h-3 w-3 shrink-0 ${exposed ? "text-rose-400" : "text-zinc-400"}`} />
                <span>{fmt(vCap)}</span>
              </button>
            </div>
            <div className="flex items-center justify-center gap-2.5 text-[10.5px] leading-none">
              <button
                type="button"
                onClick={() => setTab("crew")}
                data-testid="hud-crew-ready-btn"
                className={`btn-press flex items-center gap-0.5 hover:brightness-125 ${
                  readyCrew > 0 ? "text-emerald-400 font-bold" : "text-zinc-400"
                }`}
                title={`Ready ${readyCrew}/${totalCrew}`}
              >
                <UserCheck className="h-3 w-3 shrink-0" />
                <span>{readyCrew}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("crew")}
                data-testid="hud-crew-busy-btn"
                className={`btn-press flex items-center gap-0.5 hover:brightness-125 ${
                  busyCrew > 0 ? "text-gold font-bold" : "text-zinc-400"
                }`}
                title={`Busy ${busyCrew}/${totalCrew}`}
              >
                <Briefcase className="h-3 w-3 shrink-0" />
                <span>{busyCrew}</span>
              </button>
              <button
                type="button"
                onClick={() => openMore("medical")}
                data-testid="hud-crew-injured-btn"
                className={`btn-press flex items-center gap-0.5 ${
                  sickCrew > 0 ? "text-rose-400 font-bold" : "text-zinc-400 hover:text-zinc-200"
                }`}
                title={`Injured ${sickCrew}`}
              >
                <HeartPulse className="h-3 w-3 shrink-0" />
                <span>{sickCrew}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("heists")}
                data-testid="hud-heists-btn"
                className={`btn-press flex items-center gap-0.5 hover:brightness-125 ${
                  activeHeists > 0 ? "text-pink-400 font-bold" : "text-zinc-400"
                }`}
                title={`Heists ${activeHeists}`}
              >
                <Crosshair className="h-3 w-3 shrink-0" />
                <span>{activeHeists}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openMore("statement")}
            className="btn-press flex items-center justify-end gap-1.5 min-w-0 text-right hover:opacity-90"
            title={`Clean · ${fmt(p.clean)}`}
          >
            <div className="font-mono text-[13px] sm:text-sm font-extrabold tracking-tight text-emerald-400 tabular-nums leading-none truncate">
              <AnimatedCedi value={p.clean} mode="fmt" boostClassName="brightness-125" />
            </div>
            <Coins className="h-4 w-4 shrink-0 text-emerald-400" />
          </button>
        </div>
      </div>
    </header>
  );
});

export default Hud;
