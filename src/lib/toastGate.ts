import { toast as sonner } from "sonner";
type Store = { getState: () => any; subscribe: (fn: (s: any, prev: any) => void) => () => void };
const MAX_QUEUED_TOASTS = 24;
let store: Store | null = null;
let unsubscribeStore: (() => void) | null = null;
const queue: Array<() => void> = [];
let safetyFlushTimer: ReturnType<typeof setTimeout> | null = null;
const pendingFlushTimers = new Set<ReturnType<typeof setTimeout>>();
function clearSafetyTimer() {if (safetyFlushTimer) {clearTimeout(safetyFlushTimer); safetyFlushTimer = null;}}
function clearPendingFlushTimers() {pendingFlushTimers.forEach((t) => clearTimeout(t)); pendingFlushTimers.clear();}
function battleActive(): boolean {
  try {
    const b = store?.getState()?.player?.last_battle;
    if (!b || b.seen) return false;
    const age = Date.now() / 1000 - Number(b.t || 0);
    if (age >= 0 && age < 5) return true;
    return typeof document !== "undefined" && !!document.querySelector('[data-testid="battle-playback"]');
  } catch {return false;}
}
function flush() {
  clearSafetyTimer();
  const items = queue.splice(0);
  items.forEach((fn, i) => {
    const tid = setTimeout(() => {
      pendingFlushTimers.delete(tid);
      try {fn();} catch {
        // never let a queued toast throw an unhandled exception
      }
    }, 250 + i * 150);
    pendingFlushTimers.add(tid);
  });
}
export function flushToastQueue() {if (queue.length > 0 && !battleActive()) {flush();}}
export function clearToastQueue() {
  clearSafetyTimer();
  clearPendingFlushTimers();
  queue.length = 0;
}
export function bindBattleGate(s: Store) {
  if (unsubscribeStore) {
    try {unsubscribeStore();} catch {
      // ignore cleanup errors
    }
    unsubscribeStore = null;
  }
  store = s;
  unsubscribeStore = s.subscribe((st, prev) => {
    const b = st?.player?.last_battle;
    const pb = prev?.player?.last_battle;
    if (queue.length && (!b || b.seen || (pb && b.id !== pb.id && !battleActive()))) {flush();}
  });
}
function gate<T extends (...a: any[]) => any>(fn: T): T {
  return ((...args: any[]) => {
    if (battleActive()) {
      if (queue.length >= MAX_QUEUED_TOASTS) {queue.shift();}
      queue.push(() => fn(...args));
      if (!safetyFlushTimer) {safetyFlushTimer = setTimeout(() => {safetyFlushTimer = null; if (!battleActive() && queue.length > 0) flush();}, 6000);}
      return undefined;
    }
    try {return fn(...args);} catch {return undefined;}
  }) as T;
}
const base: any = gate((...a: any[]) => (sonner as any)(...a));
for (const k of ["success", "error", "info", "warning", "message", "loading"]) {base[k] = gate((sonner as any)[k].bind(sonner));}
base.dismiss = sonner.dismiss.bind(sonner);
base.promise = (sonner as any).promise?.bind(sonner);
base.custom = (sonner as any).custom?.bind(sonner);
export const toast: typeof sonner = base;
