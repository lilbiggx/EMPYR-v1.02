import { useEffect, useState } from "react";
const KEY = "ge_fps_overlay";
const subs = new Set();
export const fpsOverlayOn = () => localStorage.getItem(KEY) === "1";
export function setFpsOverlay(on) { localStorage.setItem(KEY, on ? "1" : "0"); subs.forEach((f) => f(on)); }
export default function FpsOverlay() {
  const [on, setOn] = useState(fpsOverlayOn());
  const [metrics, setMetrics] = useState({ fps: 60, frameMs: 16.7, heapMb: null });
  useEffect(() => { subs.add(setOn); return () => subs.delete(setOn); }, []);
  useEffect(() => {
    if (!on || typeof window === "undefined") return;
    let rafId = 0;
    let frames = 0;
    let lastSample = performance.now();
    const tick = (now) => {
      frames += 1;
      const elapsed = now - lastSample;
      if (elapsed >= 500) {
        const fps = Math.max(1, Math.round((frames * 1000) / elapsed));
        const frameMs = Number((elapsed / frames).toFixed(1));
        const mem = performance && "memory" in performance ? performance.memory : null;
        const heapMb = mem?.usedJSHeapSize ? Math.round(mem.usedJSHeapSize / (1024 * 1024)) : null;
        setMetrics({ fps, frameMs, heapMb });
        frames = 0;
        lastSample = now;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [on]);
  if (!on) return null;
  const tris = typeof window !== "undefined" && window.__uwFight?.tris;
  const toneCls = metrics.fps >= 50 ? "text-emerald-400 border-emerald-500/45" : metrics.fps >= 30 ? "text-gold border-gold/50" : "text-rose-400 border-rose-500/50";
  return (
    <div className={`pointer-events-none fixed left-1/2 top-1 -translate-x-1/2 z-[200] rounded border bg-zinc-950/90 px-2 py-0.5 font-mono text-[9.5px] font-bold shadow tabular-nums ${toneCls}`} data-testid="fps-overlay" >
      {metrics.fps} FPS · {metrics.frameMs}ms{metrics.heapMb ? ` · ${metrics.heapMb}MB` : ""}{tris ? ` · ${tris} tris` : ""}
    </div>
  );
}
