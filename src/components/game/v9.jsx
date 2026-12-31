import { useEffect, useState } from "react";
import { ShieldCheck, Shield, AlertTriangle, OctagonX, ChevronDown, Info } from "lucide-react";
import { dur } from "../../lib/fmt";

export function Badge({ n = 0, dot = false, className = "", testid }) {
  if (!dot && !(n > 0)) return null;
  return (
    <span
      data-testid={testid}
      aria-label={dot ? "New" : `${n} new`}
      className={`pointer-events-none absolute -right-1 -top-1 z-10 flex items-center justify-center rounded-full border border-rose-300/40 bg-[#C82338] text-[10px] font-mono font-bold leading-none text-white shadow-sm ${
        dot ? "h-2.5 w-2.5" : "h-4 min-w-[18px] px-1"
      } ${className}`}
    >
      {dot ? "" : n > 99 ? "99+" : n}
    </span>
  );
}

export const TIER_META = {
  pristine: { label: "Pristine", icon: ShieldCheck, cls: "text-kgreen border-emerald-500/35 bg-kgreen/12", bar: "bg-kgreen" },
  operational: { label: "Good", icon: Shield, cls: "text-gold border-amber-400/35 bg-gold/12", bar: "bg-gold" },
  worn: { label: "Worn", icon: AlertTriangle, cls: "text-orange-700 dark:text-orange-400 border-orange-500/35 bg-orange-500/12", bar: "bg-orange-500" },
  critical: { label: "Critical", icon: OctagonX, cls: "text-blood border-rose-500/40 bg-blood/12", bar: "bg-blood" },
};

export function TierChip({ state = "pristine", cond = 100, testid }) {
  const m = TIER_META[state] || TIER_META.pristine;
  const I = m.icon;
  return (
    <span
      data-testid={testid}
      title={m.label}
      className={`inline-flex items-center gap-1 rounded-[5px] border px-1.5 py-0.5 text-[11px] font-bold font-mono tabular-nums ${m.cls}`}
    >
      <I className="h-3 w-3 shrink-0" />
      {Math.floor(cond)}
    </span>
  );
}

export function ConditionStrip({ kind, id, cond = 100, state, managed }) {
  const m = TIER_META[state] || TIER_META.pristine;
  return (
    <div className="mt-2 flex items-center gap-2" data-testid={`${kind}-condition-${id}`}>
      <TierChip state={state} cond={cond} testid={`${kind}-tier-${id}`} />
      <div
        className="h-2 flex-1 overflow-hidden rounded-full border border-zinc-700/60 dark:border-white/[0.08] bg-zinc-200/80 dark:bg-zinc-900"
        title={m.label}
      >
        <div
          className={`h-full rounded-full ${m.bar} transition-[width] duration-700`}
          style={{ width: `${Math.max(0, Math.min(100, cond))}%` }}
        />
      </div>
      <span
        title={
          managed
            ? "Active crew assigned — slowly repairing & maintaining"
            : "No active crew assigned — assign crew to slowly repair"
        }
        className={`text-[10px] font-mono font-black ${
          managed ? "text-kgreen" : cond < 50 ? "text-amber-400" : "text-zinc-500"
        }`}
      >
        {managed ? "▲" : "▼"}
      </span>
    </div>
  );
}

export function Details({ children, label = "Details", testid }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? `Hide ${label}` : `Show ${label}`}
        title={open ? `Hide ${label}` : `Show ${label}`}
        data-testid={testid}
        className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400 hover:text-gold"
      >
        <Info className="h-3.5 w-3.5" />
        {label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mt-1.5 space-y-1 rounded-[8px] border border-zinc-700/70 dark:border-white/[0.08] bg-surface2 p-3 text-xs leading-relaxed text-zinc-200">
          {children}
        </div>
      )}
    </div>
  );
}

export const cdText = (left) => (left > 0 ? dur(left) : "Ready");
const PORTRAIT_BASE = (import.meta.env?.BASE_URL || "/").replace(/\/$/, "");
let _portraitMods = null;
let _portraitModsPromise = null;
function loadPortraitMods() {
  if (_portraitMods) return Promise.resolve(_portraitMods);
  if (!_portraitModsPromise) {
    _portraitModsPromise = Promise.all([
      import("../three/characterMesh"),
      import("../three/portraitRenderer"),
    ]).then(([cm, pr]) => {
      _portraitMods = {
        resolveCharacterLook: cm.resolveCharacterLook,
        portraitCacheKey: pr.portraitCacheKey,
        renderPortrait3D: pr.renderPortrait3D,
      };
      return _portraitMods;
    });
  }
  return _portraitModsPromise;
}

export function Portrait({
  gender = "male",
  look = null,
  gear = null,
  crew = null,
  player = null,
  config = null,
  boss = false,
  size = 48,
  className = "",
  testid,
  title,
}) {
  const fallbackGender = crew?.gender || (boss && player?.gender) || gender || "male";
  const [modsReady, setModsReady] = useState(Boolean(_portraitMods));
  useEffect(() => {
    if (_portraitMods) return;
    let alive = true;
    loadPortraitMods()
      .then(() => {
        if (alive) setModsReady(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  let g = fallbackGender === "female" ? "female" : "male";
  let src3d = null;
  if (modsReady && _portraitMods) {
    const resolved = _portraitMods.resolveCharacterLook({ gender, look, gear, crew, player, config, boss });
    g = resolved.gender || g;
    src3d = _portraitMods.renderPortrait3D(resolved.vLook);
  }
  const src = src3d || `${PORTRAIT_BASE}/portraits/${g}.png`;
  const alt = crew?.name ? `${crew.name} (${g})` : `${g} portrait`;
  return (
    <span
      className={`relative inline-flex shrink-0 items-end justify-center overflow-hidden rounded-[8px] border border-amber-400/45 bg-gradient-to-b from-[#1A2232] to-[#0D1119] shadow-[0_4px_12px_rgba(0,0,0,0.35)] ${className}`}
      style={{ width: size, height: size }}
      data-testid={testid}
      title={title}
    >
      <img src={src} alt={alt} width={size} height={size} draggable={false} className="h-full w-full object-cover" />
    </span>
  );
}
