import { calcCrewMaxHp, type Player } from "../engine/gameEngine";
import { validateAndAuditPlayerSave, type SaveAuditReport } from "../engine/saveAudit";

export interface DebugActionEntry {
  id: number;
  ts: number;
  action: string;
  ok: boolean;
  durationMs: number;
  error?: string;
  payloadSummary: string;
}

export interface DebugErrorEntry {
  id: number;
  ts: number;
  source: "error" | "rejection" | "manual";
  message: string;
  stack?: string;
}

export interface StateHealthCheck {
  id: string;
  label: string;
  status: "pass" | "warn" | "fail";
  detail: string;
}

export interface LedgerReconcileSummary {
  ok: boolean;
  latest: boolean;
  truncated: boolean;
  dirty: { entries: number; sum: number; daily: number; balance: number; ok: boolean };
  clean: { entries: number; sum: number; daily: number; balance: number; ok: boolean };
}

const MAX_ACTIONS = 120;
const MAX_ERRORS = 60;

let nextEntryId = 1;
let installedListeners = false;
const actions: DebugActionEntry[] = [];
const errors: DebugErrorEntry[] = [];
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
}

function summarizePayload(payload: unknown): string {
  if (payload === undefined || payload === null) return "";
  if (typeof payload !== "object") return String(payload).slice(0, 140);
  try {
    const str = JSON.stringify(payload);
    return str.length > 180 ? `${str.slice(0, 177)}...` : str;
  } catch {
    return "[unserializable]";
  }
}

export function installDebugListeners(): void {
  if (installedListeners || typeof window === "undefined") return;
  installedListeners = true;
  window.addEventListener("error", (ev) => {
    recordDebugError({
      source: "error",
      message: ev?.message || "Uncaught runtime error",
      stack: ev?.error?.stack ? String(ev.error.stack).slice(0, 800) : ev?.filename ? `${ev.filename}:${ev.lineno}:${ev.colno}` : undefined,
    });
  });
  window.addEventListener("unhandledrejection", (ev) => {
    const reason: any = ev?.reason;
    recordDebugError({
      source: "rejection",
      message: reason?.message ? String(reason.message) : String(reason || "Unhandled promise rejection"),
      stack: reason?.stack ? String(reason.stack).slice(0, 800) : undefined,
    });
  });
}

export function recordDebugAction(entry: {
  action: string;
  ok: boolean;
  durationMs: number;
  error?: string;
  payload?: unknown;
}): void {
  const safeMs = Number.isFinite(entry.durationMs) ? Math.max(0, Number(entry.durationMs.toFixed(2))) : 0;
  actions.unshift({
    id: nextEntryId++,
    ts: Date.now(),
    action: String(entry.action || "unknown"),
    ok: Boolean(entry.ok),
    durationMs: safeMs,
    error: entry.error ? String(entry.error) : undefined,
    payloadSummary: summarizePayload(entry.payload),
  });
  if (actions.length > MAX_ACTIONS) actions.length = MAX_ACTIONS;
  emitChange();
}

export function recordDebugError(entry: {
  source: "error" | "rejection" | "manual";
  message: string;
  stack?: string;
}): void {
  errors.unshift({
    id: nextEntryId++,
    ts: Date.now(),
    source: entry.source,
    message: String(entry.message || "Error"),
    stack: entry.stack,
  });
  if (errors.length > MAX_ERRORS) errors.length = MAX_ERRORS;
  emitChange();
}

export function getDebugActions(): DebugActionEntry[] {
  return actions.slice();
}

export function getDebugErrors(): DebugErrorEntry[] {
  return errors.slice();
}

export function clearDebugActions(): void {
  actions.length = 0;
  emitChange();
}

export function clearDebugErrors(): void {
  errors.length = 0;
  emitChange();
}

export function subscribeDebugBus(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function reconcileLedger(p: Player | null | undefined): LedgerReconcileSummary {
  const emptySide = { entries: 0, sum: 0, daily: 0, balance: 0, ok: true };
  if (!p) return { ok: true, latest: true, truncated: false, dirty: emptySide, clean: emptySide };
  const st = Array.isArray(p.cash_statement) ? p.cash_statement : [];
  const latest = st[0];
  const balOk = !latest || (String(latest.balance_dirty) === String(p.dirty) && String(latest.balance_clean) === String(p.clean));
  const truncated = st.length >= 1500;
  const side = (cur: "dirty" | "clean") => {
    const rows = st.filter((t) => t.currency === cur);
    const sum = rows.reduce((a, t) => a + (t.type === "inflow" ? Number(t.amount || 0) : -Number(t.amount || 0)), 0);
    const daily = Object.values(p.cash_daily || {}).reduce(
      (a, byCat) =>
        a +
        Object.values(byCat || {}).reduce(
          (b, v: any) => b + (cur === "dirty" ? Number(v?.din || 0) - Number(v?.dout || 0) : Number(v?.cin || 0) - Number(v?.cout || 0)),
          0
        ),
      0
    );
    return { entries: rows.length, sum, daily, balance: Number((p as any)[cur] || 0), ok: truncated || daily === sum };
  };
  const dirty = side("dirty");
  const clean = side("clean");
  return { ok: balOk && dirty.ok && clean.ok, latest: balOk, truncated, dirty, clean };
}

export function runStateHealthChecks(
  p: Player | null | undefined,
  derived?: any,
  nowSec = Date.now() / 1000
): { checks: StateHealthCheck[]; ledger: LedgerReconcileSummary; schemaAudit: SaveAuditReport; failCount: number; warnCount: number } {
  const ledger = reconcileLedger(p);
  const schemaAudit = validateAndAuditPlayerSave(p, nowSec);
  if (!p) {
    return {
      checks: [{ id: "player", label: "Player State", status: "fail", detail: "No active player loaded" }],
      ledger,
      schemaAudit,
      failCount: 1,
      warnCount: 0,
    };
  }

  const checks: StateHealthCheck[] = [];

  checks.push({
    id: "ledger",
    label: "Ledger Reconcile",
    status: ledger.ok ? "pass" : "fail",
    detail: ledger.ok
      ? `Clean ₵${ledger.clean.balance.toLocaleString()} · Dirty ₵${ledger.dirty.balance.toLocaleString()}`
      : `Mismatch (latest=${ledger.latest ? "ok" : "bad"}, dirty=${ledger.dirty.ok ? "ok" : "bad"}, clean=${ledger.clean.ok ? "ok" : "bad"})`,
  });

  const numericFields: [string, unknown][] = [
    ["clean", Number(p.clean)],
    ["dirty", Number(p.dirty)],
    ["level", p.level],
    ["xp", p.xp],
    ["heat", p.heat],
    ["power", derived?.power],
    ["defence", derived?.defence],
  ];
  const badNums = numericFields
    .filter(([, v]) => v !== undefined && (!Number.isFinite(Number(v)) || Number(v) < 0))
    .map(([k]) => k);
  checks.push({
    id: "numerics",
    label: "Numeric Bounds (NaN / Neg)",
    status: badNums.length === 0 ? "pass" : "fail",
    detail: badNums.length === 0 ? "All core economy & combat metrics finite >= 0" : `Invalid: ${badNums.join(", ")}`,
  });

  const crewList = Array.isArray(p.crew) ? p.crew : [];
  const crewIds = new Set(crewList.map((c) => c?.id).filter(Boolean));
  const orphanRefs: string[] = [];
  for (const [k, cid] of Object.entries(p.front_assign || {})) {
    if (cid && !crewIds.has(String(cid))) orphanRefs.push(`front:${k}`);
  }
  for (const [k, cid] of Object.entries(p.hustle_assign || {})) {
    if (cid && !crewIds.has(String(cid))) orphanRefs.push(`hustle:${k}`);
  }
  for (const [k, ids] of Object.entries(p.facility_assign || {})) {
    for (const cid of Array.isArray(ids) ? ids : []) {
      if (cid && !crewIds.has(String(cid))) orphanRefs.push(`facility:${k}`);
    }
  }
  for (const [k, ids] of Object.entries(p.plot_hustle_managers || {})) {
    for (const cid of Array.isArray(ids) ? ids : []) {
      if (cid && !crewIds.has(String(cid))) orphanRefs.push(`plot:${k}`);
    }
  }
  checks.push({
    id: "crew_refs",
    label: "Crew Assignment Refs",
    status: orphanRefs.length === 0 ? "pass" : "warn",
    detail: orphanRefs.length === 0 ? `${crewList.length} operatives · 0 orphan refs` : `${orphanRefs.length} orphan ref(s): ${orphanRefs.slice(0, 4).join(", ")}`,
  });

  const hpIssues: string[] = [];
  for (const c of crewList) {
    if (!c) continue;
    const maxHp = calcCrewMaxHp(c);
    const hp = c.hp;
    if (hp !== undefined && (!Number.isFinite(Number(hp)) || Number(hp) < 0 || Number(hp) > maxHp + 1)) {
      hpIssues.push(`${c.name || c.id}(${hp}/${maxHp})`);
    }
  }
  checks.push({
    id: "crew_hp",
    label: "Crew HP Integrity",
    status: hpIssues.length === 0 ? "pass" : "fail",
    detail: hpIssues.length === 0 ? `${crewList.length} crew within [0, maxHp]` : `Out of bounds: ${hpIssues.slice(0, 3).join(", ")}`,
  });

  const enemyHpMap = (p as any).enemy_hp || {};
  const badEnemyHp: string[] = [];
  let deadEnemies = 0;
  for (const [k, raw] of Object.entries(enemyHpMap)) {
    const v = Number(raw);
    if (!Number.isFinite(v) || v < 0) badEnemyHp.push(k);
    else if (v === 0) deadEnemies++;
  }
  checks.push({
    id: "enemy_hp",
    label: "Enemy HP Registry",
    status: badEnemyHp.length === 0 ? "pass" : "fail",
    detail:
      badEnemyHp.length === 0
        ? `${Object.keys(enemyHpMap).length} tracked · ${deadEnemies} dead (0 HP locked)`
        : `Corrupt HP keys: ${badEnemyHp.slice(0, 3).join(", ")}`,
  });

  const ws = (p as any).worldSim;
  const distCount = ws?.districts ? Object.keys(ws.districts).length : 0;
  const activePlots = Array.isArray(ws?.activePlots) ? ws.activePlots.length : 0;
  const stalledHeists = (p.heists || []).filter((h: any) => Number(h?.end || 0) > 0 && Number(h.end) < nowSec - 86400).length;
  checks.push({
    id: "worldsim",
    label: "WorldSim & Timers",
    status: !ws ? "warn" : stalledHeists > 0 ? "warn" : "pass",
    detail: !ws
      ? "WorldSim uninitialized"
      : `${distCount} districts · ${activePlots} plots · era ${ws.era?.eraId || "default"}${stalledHeists > 0 ? ` · ${stalledHeists} stale heist(s)` : ""}`,
  });

  const firstIssue = schemaAudit.issues[0];
  checks.push({
    id: "schema_audit",
    label: "Schema Validation Audit",
    status: schemaAudit.errorCount > 0 ? "fail" : schemaAudit.warningCount > 0 ? "warn" : "pass",
    detail:
      schemaAudit.issues.length === 0
        ? `v${schemaAudit.schemaVersion} clean · ${schemaAudit.sideBusinessKeys} side biz · ${schemaAudit.workshopSiteCount} workshop sites`
        : `${schemaAudit.errorCount} err / ${schemaAudit.warningCount} warn · ${schemaAudit.sideBusinessKeys} side biz · ${firstIssue?.message || ""}`,
  });

  const failCount = checks.filter((c) => c.status === "fail").length;
  const warnCount = checks.filter((c) => c.status === "warn").length;
  return { checks, ledger, schemaAudit, failCount, warnCount };
}

export function getStorageUsageBytes(): { totalBytes: number; keyCount: number; saveBytes: number } {
  if (typeof window === "undefined" || typeof localStorage === "undefined") {
    return { totalBytes: 0, keyCount: 0, saveBytes: 0 };
  }
  let totalBytes = 0;
  let saveBytes = 0;
  const keyCount = localStorage.length;
  for (let i = 0; i < keyCount; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    const v = localStorage.getItem(k) || "";
    const bytes = (k.length + v.length) * 2;
    totalBytes += bytes;
    if (k === "ge_player_v1") saveBytes = bytes;
  }
  return { totalBytes, keyCount, saveBytes };
}
