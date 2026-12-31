import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bug,
  CheckCircle2,
  Copy,
  Database,
  Gauge,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Terminal,
  Trash2,
  Wrench,
  XCircle,
} from "lucide-react";
import { toast } from "../../../lib/toastGate";
import { useGame, testClock } from "../../../store/game";
import { useNow } from "../../../hooks/useNow";
import {
  clearDebugActions,
  clearDebugErrors,
  getDebugActions,
  getDebugErrors,
  getStorageUsageBytes,
  installDebugListeners,
  recordDebugError,
  runStateHealthChecks,
  subscribeDebugBus,
} from "../../../lib/debugBus";
import { Btn } from "../ui";
import { fpsOverlayOn, setFpsOverlay } from "./FpsOverlay";

const fmtN = (n) => Number(n || 0).toLocaleString();
const fmtKb = (b) => `${(Number(b || 0) / 1024).toFixed(1)} KB`;

const SUB_TABS = [
  ["health", "Health", Activity],
  ["actions", "Actions", Terminal],
  ["errors", "Errors", Bug],
  ["inspector", "Inspector", Database],
  ["ledger", "Ledger", Gauge],
];

const SLICE_KEYS = [
  ["summary", "Player Summary"],
  ["derived", "Derived Stats"],
  ["crew", "Crew Roster"],
  ["worldSim", "WorldSim"],
  ["heat_log", "Crime History"],
  ["facility_sites", "HQ Lab & Strap Forge"],
  ["heist_daily_runs", "Daily Heist Repeats"],
  ["player_plots", "Land Plots"],
  ["enemy_hp", "Enemy HP"],
  ["heists", "Active Heists"],
  ["cooldowns", "Cooldowns"],
  ["side_businesses", "Side Businesses"],
  ["world_atmo", "Atmosphere"],
  ["storage", "localStorage Keys"],
];

function copyJson(label, data) {
  try {
    const text = JSON.stringify(data, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2);
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => toast.success(`${label} copied`),
        () => toast.error("Clipboard write blocked")
      );
    } else {
      toast.error("Clipboard unavailable");
    }
  } catch {
    toast.error("Failed to serialize JSON");
  }
}

export default function DebugPanel({ onManualTick }) {
  const p = useGame((s) => s.player);
  const derived = useGame((s) => s.derived);
  const act = useGame((s) => s.act);
  const now = useNow(1000);
  const [subTab, setSubTab] = useState("health");
  const [fpsOn, setFpsOn] = useState(fpsOverlayOn());
  const [liveFps, setLiveFps] = useState(60);
  const [onlyTest, setOnlyTest] = useState(false);
  const [actionQuery, setActionQuery] = useState("");
  const [onlyFailedActions, setOnlyFailedActions] = useState(false);
  const [sliceKey, setSliceKey] = useState("summary");
  const [sliceQuery, setSliceQuery] = useState("");
  const [busVersion, setBusVersion] = useState(0);
  const [checkNonce, setCheckNonce] = useState(0);

  useEffect(() => {
    installDebugListeners();
    return subscribeDebugBus(() => setBusVersion((v) => v + 1));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let rafId = 0;
    let frames = 0;
    let last = performance.now();
    const step = (t) => {
      frames += 1;
      const dt = t - last;
      if (dt >= 750) {
        setLiveFps(Math.max(1, Math.round((frames * 1000) / dt)));
        frames = 0;
        last = t;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const health = useMemo(() => runStateHealthChecks(p, derived, now), [p, derived, now, checkNonce]);
  const storageStats = useMemo(() => getStorageUsageBytes(), [p, busVersion, checkNonce]);
  const actionLog = useMemo(() => getDebugActions(), [busVersion]);
  const errorLog = useMemo(() => getDebugErrors(), [busVersion]);

  const filteredActions = useMemo(() => {
    const q = actionQuery.trim().toLowerCase();
    return actionLog.filter((item) => {
      if (onlyFailedActions && item.ok) return false;
      if (!q) return true;
      return (
        item.action.toLowerCase().includes(q) ||
        (item.error && item.error.toLowerCase().includes(q)) ||
        item.payloadSummary.toLowerCase().includes(q)
      );
    });
  }, [actionLog, actionQuery, onlyFailedActions]);

  const ledgerRows = useMemo(
    () => (p?.cash_statement || []).filter((t) => !onlyTest || t.category === "TEST").slice(0, 60),
    [p?.cash_statement, onlyTest]
  );

  const inspectedData = useMemo(() => {
    if (!p) return null;
    if (sliceKey === "summary") {
      return {
        id: p.id,
        name: p.name,
        level: p.level,
        xp: p.xp,
        clean: p.clean,
        dirty: p.dirty,
        heat: p.heat,
        crewCount: (p.crew || []).length,
        gearCount: (p.gear || []).length,
        plotsUnlocked: (p.player_plots || []).filter((pl) => pl?.isUnlocked).length,
        testClock: { warp: testClock.warp, scale: testClock.scale },
      };
    }
    if (sliceKey === "derived") return derived || null;
    if (sliceKey === "crew") {
      return (p.crew || []).map((c) => ({
        id: c.id,
        name: c.name,
        arch: c.arch,
        lvl: c.lvl,
        xp: c.xp || 0,
        perks: c.perks || [],
        hp: c.hp,
        assign: c.assign || null,
        injury: c.injury || null,
        status: c.status || null,
      }));
    }
    if (sliceKey === "worldSim") return p.worldSim || null;
    if (sliceKey === "heat_log") return p.heat_log || [];
    if (sliceKey === "facility_sites") return p.facility_sites || {};
    if (sliceKey === "heist_daily_runs") return p.heist_daily_runs || {};
    if (sliceKey === "player_plots") return p.player_plots || [];
    if (sliceKey === "enemy_hp") return p.enemy_hp || {};
    if (sliceKey === "heists") return p.heists || [];
    if (sliceKey === "cooldowns") return p.cooldowns || {};
    if (sliceKey === "side_businesses") return p.side_businesses || {};
    if (sliceKey === "world_atmo") return p.world_atmo || {};
    if (sliceKey === "storage") {
      const out = {};
      if (typeof localStorage !== "undefined") {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k) continue;
          const val = localStorage.getItem(k) || "";
          out[k] = `${(val.length * 2 / 1024).toFixed(1)} KB`;
        }
      }
      return out;
    }
    return null;
  }, [p, derived, sliceKey, busVersion, checkNonce]);

  const inspectedText = useMemo(() => {
    try {
      const full = JSON.stringify(inspectedData, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2) || "null";
      const q = sliceQuery.trim().toLowerCase();
      if (!q) return full.length > 16000 ? `${full.slice(0, 16000)}\n... [truncated]` : full;
      const lines = full.split("\n").filter((ln) => ln.toLowerCase().includes(q));
      return lines.length ? lines.join("\n") : `No lines matching "${sliceQuery}"`;
    } catch {
      return "[unserializable]";
    }
  }, [inspectedData, sliceQuery]);

  if (!p) return null;

  const rc = health.ledger;
  const heapMb =
    typeof performance !== "undefined" && "memory" in performance && performance.memory?.usedJSHeapSize
      ? Math.round(performance.memory.usedJSHeapSize / (1024 * 1024))
      : null;

  const exportFullBundle = () => {
    copyJson("Debug report", {
      capturedAt: new Date().toISOString(),
      viewport: typeof window !== "undefined" ? `${window.innerWidth}x${window.innerHeight}` : "unknown",
      fps: liveFps,
      heapMb,
      storage: storageStats,
      clock: { warp: testClock.warp, scale: testClock.scale },
      health: health.checks,
      recentErrors: errorLog.slice(0, 20),
      recentActions: actionLog.slice(0, 30),
    });
  };

  return (
    <div data-testid="tt-tab-debug" className="mt-3 space-y-3">
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5" data-testid="tt-debug-metrics">
        <div className="border border-zinc-800 bg-surface2 px-2 py-1.5">
          <div className="text-[9px] font-bold uppercase text-zinc-500">FPS</div>
          <div className={`font-mono text-xs font-black tabular-nums ${liveFps >= 50 ? "text-emerald-400" : liveFps >= 30 ? "text-gold" : "text-rose-400"}`}>{liveFps}</div>
        </div>
        <div className="border border-zinc-800 bg-surface2 px-2 py-1.5">
          <div className="text-[9px] font-bold uppercase text-zinc-500">Save Size</div>
          <div className="font-mono text-xs font-black text-zinc-200 tabular-nums">{fmtKb(storageStats.saveBytes)}</div>
        </div>
        <div className="border border-zinc-800 bg-surface2 px-2 py-1.5">
          <div className="text-[9px] font-bold uppercase text-zinc-500">Health</div>
          <div className={`font-mono text-xs font-black tabular-nums ${health.failCount > 0 ? "text-rose-400" : health.warnCount > 0 ? "text-amber-300" : "text-emerald-400"}`}>
            {health.failCount > 0 ? `${health.failCount} FAIL` : health.warnCount > 0 ? `${health.warnCount} WARN` : "OK"}
          </div>
        </div>
        <div className="border border-zinc-800 bg-surface2 px-2 py-1.5">
          <div className="text-[9px] font-bold uppercase text-zinc-500">Actions</div>
          <div className="font-mono text-xs font-black text-sky-300 tabular-nums">{actionLog.length}</div>
        </div>
        <div className="border border-zinc-800 bg-surface2 px-2 py-1.5">
          <div className="text-[9px] font-bold uppercase text-zinc-500">Errors</div>
          <div className={`font-mono text-xs font-black tabular-nums ${errorLog.length > 0 ? "text-rose-400" : "text-zinc-300"}`}>{errorLog.length}</div>
        </div>
        <div className="border border-zinc-800 bg-surface2 px-2 py-1.5">
          <div className="text-[9px] font-bold uppercase text-zinc-500">{heapMb ? "Heap" : "Clock"}</div>
          <div className="font-mono text-xs font-black text-gold tabular-nums">{heapMb ? `${heapMb} MB` : `${testClock.scale}x`}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Btn
          variant={fpsOn ? "gold" : "ghost"}
          className="min-h-[36px] text-[11px]"
          onClick={() => { setFpsOverlay(!fpsOn); setFpsOn(!fpsOn); }}
          data-testid="tt-fps-toggle"
        >
          <Gauge className="h-3.5 w-3.5 mr-1 inline" />
          {fpsOn ? "FPS ON" : "FPS OFF"}
        </Btn>
        <Btn variant="ghost" className="min-h-[36px] text-[11px]" onClick={() => setCheckNonce((n) => n + 1)} data-testid="tt-debug-refresh">
          <RefreshCw className="h-3.5 w-3.5 mr-1 inline" />
          Re-check
        </Btn>
        {onManualTick && (
          <Btn variant="ghost" className="min-h-[36px] text-[11px]" onClick={onManualTick} data-testid="tt-debug-tick">
            <Play className="h-3.5 w-3.5 mr-1 inline" />
            Tick
          </Btn>
        )}
        <Btn variant="ghost" className="min-h-[36px] text-[11px]" onClick={exportFullBundle} data-testid="tt-debug-copy-report">
          <Copy className="h-3.5 w-3.5 mr-1 inline" />
          Copy Report
        </Btn>
      </div>

      <div className="grid grid-cols-5 gap-1 border border-zinc-800 bg-ink p-1" role="tablist" data-testid="tt-debug-subtabs">
        {SUB_TABS.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            onClick={() => setSubTab(id)}
            data-testid={`tt-debug-subtab-${id}`}
            className={`btn-press flex min-h-[36px] items-center justify-center gap-1 px-1.5 text-[10px] font-extrabold uppercase tracking-wider transition ${
              subTab === id ? "bg-gold text-ink" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Icon className="h-3 w-3 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {subTab === "health" && (
        <div className="space-y-3">
          <div className="border border-zinc-800 bg-surface2 p-3" data-testid="tt-reconcile">
            <div className="mb-2 font-display text-sm uppercase text-gold">State Health & Ledger</div>
            <div className={`text-sm font-extrabold ${rc.ok ? "text-kgreen" : "text-blood"}`} data-testid="tt-reconcile-result">
              {rc.ok ? "PASS: statement reconciles" : "FAIL: statement does not reconcile"}
            </div>
            <div className="mt-1 text-[11px] text-zinc-400">
              Wallet match: <b className={rc.latest ? "text-kgreen" : "text-blood"}>{rc.latest ? "yes" : "no"}</b>
              {rc.truncated ? " · statement capped at 1500 rows" : ""}
            </div>
            {["dirty", "clean"].map((c) => (
              <div key={c} className="mt-1 font-mono text-[10.5px] text-zinc-400">
                {c}: {rc[c].entries} rows · net ₵{fmtN(rc[c].sum)} · 30d ₵{fmtN(rc[c].daily)} · wallet ₵{fmtN(rc[c].balance)}{" "}
                <b className={rc[c].ok ? "text-kgreen" : "text-blood"}>{rc[c].ok ? "OK" : "MISMATCH"}</b>
              </div>
            ))}
          </div>

          <div className="border border-zinc-800 bg-surface2 p-3 space-y-2" data-testid="tt-schema-audit">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-display text-sm uppercase text-gold">Save Schema Audit</div>
                <div className="font-mono text-[10.5px] text-zinc-400 tabular-nums">
                  {health.schemaAudit.errorCount} err · {health.schemaAudit.warningCount} warn · {health.schemaAudit.sideBusinessKeys} side biz · {health.schemaAudit.workshopSiteCount} workshop sites
                </div>
              </div>
              <Btn
                variant="gold"
                className="min-h-[34px] text-[10.5px]"
                data-testid="tt-repair-save-btn"
                onClick={() => {
                  const res = act("repair_save", {});
                  setCheckNonce((n) => n + 1);
                  const count = Number(res?.result?.repairedCount || 0);
                  toast.success(count > 0 ? `Repaired ${count} save issue(s)` : "Save schema verified clean");
                }}
              >
                <Wrench className="h-3.5 w-3.5 mr-1 inline" />
                Repair Save
              </Btn>
            </div>
            {health.schemaAudit.issues.length > 0 && (
              <div className="max-h-[160px] overflow-y-auto space-y-1 border-t border-zinc-800 pt-2">
                {health.schemaAudit.issues.slice(0, 12).map((iss) => (
                  <div key={iss.id} className="flex items-start justify-between gap-2 font-mono text-[10px]">
                    <span className={iss.severity === "error" ? "text-rose-400" : "text-amber-300"}>
                      [{iss.severity.toUpperCase()}] {iss.path}: {iss.message}
                    </span>
                    <span className="shrink-0 text-zinc-500">{iss.repairable ? "FIXABLE" : "MANUAL"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border border-zinc-800 bg-surface2 p-3 space-y-1.5" data-testid="tt-debug-health-list">
            <div className="font-display text-sm uppercase text-gold">Invariant Audit</div>
            {health.checks.map((chk) => {
              const Icon = chk.status === "pass" ? CheckCircle2 : chk.status === "warn" ? AlertTriangle : XCircle;
              const cls = chk.status === "pass" ? "text-emerald-400" : chk.status === "warn" ? "text-amber-300" : "text-rose-400";
              return (
                <div key={chk.id} className="flex items-start justify-between gap-2 border-b border-zinc-800/80 py-1.5 last:border-b-0">
                  <div className="flex items-start gap-2 min-w-0">
                    <Icon className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${cls}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-zinc-100">{chk.label}</div>
                      <div className="font-mono text-[10px] text-zinc-400 break-words">{chk.detail}</div>
                    </div>
                  </div>
                  <span className={`shrink-0 font-mono text-[10px] font-black uppercase ${cls}`}>{chk.status}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === "actions" && (
        <div className="border border-zinc-800 bg-surface2 p-3 space-y-2" data-testid="tt-debug-actions">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[140px]">
              <Search className="pointer-events-none absolute left-2 top-2.5 h-3.5 w-3.5 text-zinc-500" />
              <input
                type="text"
                value={actionQuery}
                onChange={(e) => setActionQuery(e.target.value)}
                placeholder="Filter actions..."
                className="min-h-[36px] w-full border border-zinc-700 bg-ink pl-7 pr-2 font-mono text-xs text-zinc-100 focus:border-gold focus:outline-none"
              />
            </div>
            <Btn variant={onlyFailedActions ? "red" : "ghost"} className="min-h-[36px] text-[10.5px]" onClick={() => setOnlyFailedActions((v) => !v)}>
              Errors Only
            </Btn>
            <Btn variant="ghost" className="min-h-[36px] text-[10.5px]" onClick={clearDebugActions}>
              <Trash2 className="h-3.5 w-3.5" />
            </Btn>
          </div>
          <div className="max-h-[44dvh] overflow-y-auto font-mono text-[10.5px] divide-y divide-zinc-800/80">
            {filteredActions.map((a) => (
              <div key={a.id} className="py-1.5 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span className={`px-1 text-[9px] font-black shrink-0 ${a.ok ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>
                      {a.ok ? "OK" : "ERR"}
                    </span>
                    <b className="truncate text-zinc-100">{a.action}</b>
                  </span>
                  <span className="shrink-0 text-zinc-500 tabular-nums">
                    {a.durationMs}ms · {new Date(a.ts).toLocaleTimeString()}
                  </span>
                </div>
                {a.error && <div className="text-rose-400 break-words">{a.error}</div>}
                {a.payloadSummary && <div className="text-zinc-500 truncate">{a.payloadSummary}</div>}
              </div>
            ))}
            {filteredActions.length === 0 && <div className="py-4 text-center text-zinc-500">No actions traced yet.</div>}
          </div>
        </div>
      )}

      {subTab === "errors" && (
        <div className="border border-zinc-800 bg-surface2 p-3 space-y-2" data-testid="tt-debug-errors">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-sm uppercase text-gold">Runtime Error Capture</span>
            <div className="flex items-center gap-1.5">
              <Btn
                variant="ghost"
                className="min-h-[34px] text-[10.5px]"
                onClick={() => recordDebugError({ source: "manual", message: "Manual debug test error", stack: "DebugPanel -> Test Trigger" })}
                data-testid="tt-debug-test-err"
              >
                <ShieldAlert className="h-3.5 w-3.5 mr-1 inline" />
                Test Error
              </Btn>
              <Btn variant="ghost" className="min-h-[34px] text-[10.5px]" onClick={clearDebugErrors}>
                <Trash2 className="h-3.5 w-3.5" />
              </Btn>
            </div>
          </div>
          <div className="max-h-[44dvh] overflow-y-auto font-mono text-[10.5px] space-y-2">
            {errorLog.map((e) => (
              <div key={e.id} className="border border-rose-500/35 bg-rose-950/20 p-2 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-black uppercase text-rose-400">{e.source}</span>
                  <span className="text-zinc-500">{new Date(e.ts).toLocaleTimeString()}</span>
                </div>
                <div className="text-rose-200 break-words">{e.message}</div>
                {e.stack && <pre className="whitespace-pre-wrap text-[9.5px] text-zinc-400 overflow-x-auto">{e.stack}</pre>}
              </div>
            ))}
            {errorLog.length === 0 && <div className="py-4 text-center text-zinc-500">0 runtime errors captured.</div>}
          </div>
        </div>
      )}

      {subTab === "inspector" && (
        <div className="border border-zinc-800 bg-surface2 p-3 space-y-2" data-testid="tt-debug-inspector">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
            <select
              value={sliceKey}
              onChange={(e) => setSliceKey(e.target.value)}
              data-testid="tt-debug-slice-sel"
              className="min-h-[38px] border border-zinc-700 bg-ink px-2 font-mono text-xs text-zinc-100 focus:border-gold focus:outline-none"
            >
              {SLICE_KEYS.map(([k, lbl]) => (
                <option key={k} value={k}>{lbl}</option>
              ))}
            </select>
            <input
              type="text"
              value={sliceQuery}
              onChange={(e) => setSliceQuery(e.target.value)}
              placeholder="Grep JSON lines..."
              className="min-h-[38px] border border-zinc-700 bg-ink px-2 font-mono text-xs text-zinc-100 focus:border-gold focus:outline-none"
            />
            <Btn variant="ghost" className="min-h-[38px] text-[11px]" onClick={() => copyJson(sliceKey, inspectedData)}>
              <Copy className="h-3.5 w-3.5 mr-1 inline" />
              Copy
            </Btn>
          </div>
          <pre className="max-h-[46dvh] overflow-auto border border-zinc-800 bg-ink p-2.5 font-mono text-[10px] leading-relaxed text-zinc-200">
            {inspectedText}
          </pre>
        </div>
      )}

      {subTab === "ledger" && (
        <div className="border border-zinc-800 bg-surface2 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-sm uppercase text-gold">Ledger Entries</span>
            <Btn variant={onlyTest ? "gold" : "ghost"} className="min-h-[34px] text-[10.5px]" onClick={() => setOnlyTest(!onlyTest)} data-testid="tt-ledger-onlytest">
              {onlyTest ? "TEST Only" : "All Entries"}
            </Btn>
          </div>
          <div className="max-h-[46dvh] overflow-y-auto font-mono text-[10px]" data-testid="tt-ledger">
            {ledgerRows.map((t) => (
              <div key={t.id} className="grid grid-cols-[auto_1fr_auto] gap-2 border-b border-zinc-800 py-1">
                <span className="text-zinc-500">{new Date(t.t * 1000).toLocaleTimeString()}</span>
                <span className="truncate text-zinc-300"><b className={t.category === "TEST" ? "text-gold" : ""}>{t.category}</b> {t.description}</span>
                <span className={t.type === "inflow" ? "text-kgreen" : "text-blood"}>{t.type === "inflow" ? "+" : "-"}{fmtN(t.amount)} {t.currency[0]}</span>
              </div>
            ))}
            {!ledgerRows.length && <div className="text-zinc-500">No entries.</div>}
          </div>
        </div>
      )}
    </div>
  );
}
