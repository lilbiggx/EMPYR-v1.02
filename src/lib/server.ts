import { getIdToken } from "./firebase";
export async function serverCall(path: string, body: any): Promise<any> {
  try {
    const token = await getIdToken();
    if (!token) return { ok: false, status: 401, error: "Sign in first" };
    const r = await fetch(path, {method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, credentials: "same-origin", body: JSON.stringify(body || {}),});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, status: r.status, error: j?.error || `Server error ${r.status}` };
    return { ok: true, status: r.status, ...j };
  } catch {return { ok: false, status: 0, error: "Can't reach the game server. Check your connection." };}
}
export async function serverGet(path: string): Promise<any> {
  try {
    const token = await getIdToken();
    if (!token) return { ok: false, status: 401, error: "Sign in first" };
    const r = await fetch(path, {method: "GET", headers: { authorization: `Bearer ${token}` }, credentials: "same-origin", cache: "no-store",});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, status: r.status, error: j?.error || `Server error ${r.status}` };
    return { ok: true, status: r.status, ...j };
  } catch {return { ok: false, status: 0, error: "Can't reach the game server. Check your connection." };}
}
let cachedHealth: { at: number; storage: string } | null = null;
export async function getServerStorageMode(force = false): Promise<string> {
  if (!force && cachedHealth && Date.now() - cachedHealth.at < 60_000) {return cachedHealth.storage;}
  try {
    const r = await fetch("/api/health", { cache: "no-store", credentials: "same-origin" });
    const j: any = await r.json().catch(() => ({}));
    const storage = String(j?.storage || "unknown");
    cachedHealth = { at: Date.now(), storage };
    return storage;
  } catch {return cachedHealth?.storage || "unknown";}
}
type ServerEventListener = (ev: { type: string; [key: string]: any }) => void;
const listeners = new Set<ServerEventListener>();
let streamAbort: AbortController | null = null;
let reconnectTimer: any = null;
let streamRunning = false;
let streamGeneration = 0;
async function runEventStream(gen: number) {
  if (streamRunning || listeners.size === 0 || typeof window === "undefined") return;
  streamRunning = true;
  let retryMs = 2000;
  try {
    while (listeners.size > 0 && gen === streamGeneration) {
      const token = await getIdToken();
      if (gen !== streamGeneration || listeners.size === 0) break;
      if (!token) {await new Promise((r) => {reconnectTimer = setTimeout(r, 3000);}); continue;}
      const ctrl = new AbortController();
      streamAbort = ctrl;
      try {
        const res = await fetch("/api/events", {method: "GET", headers: { authorization: `Bearer ${token}` }, credentials: "same-origin", signal: ctrl.signal,});
        if (!res.ok || !res.body) throw new Error(`SSE ${res.status}`);
        retryMs = 2000;
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        while (listeners.size > 0 && gen === streamGeneration) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let idx: number;
          while ((idx = buf.indexOf("\n\n")) !== -1) {
            const chunk = buf.slice(0, idx);
            buf = buf.slice(idx + 2);
            const dataLine = chunk .split("\n") .find((line) => line.startsWith("data:"));
            if (dataLine) {try {const payload = JSON.parse(dataLine.slice(5).trim()); listeners.forEach((fn) => {try { fn(payload); } catch {}});} catch {}}
          }
        }
      } catch {
        // reconnect quietly with backoff while subscribers remain
      } finally {if (streamAbort === ctrl) streamAbort = null;}
      if (listeners.size === 0 || gen !== streamGeneration) break;
      await new Promise((r) => {reconnectTimer = setTimeout(r, retryMs);});
      retryMs = Math.min(20_000, retryMs * 1.5);
    }
  } finally {if (gen === streamGeneration) {streamRunning = false;}}
}
export function subscribeServerEvents(
  types: string[] | null,
  onEvent: ServerEventListener
): () => void {
  const wrapped: ServerEventListener = (ev) => {if (!types || types.includes(ev.type)) onEvent(ev);};
  listeners.add(wrapped);
  if (!streamRunning) {const gen = ++streamGeneration; runEventStream(gen).catch(() => {});}
  return () => {
    listeners.delete(wrapped);
    if (listeners.size === 0) {
      streamGeneration += 1;
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      if (streamAbort) { streamAbort.abort(); streamAbort = null; }
      streamRunning = false;
    }
  };
}
