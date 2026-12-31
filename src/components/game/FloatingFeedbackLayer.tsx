import { useEffect } from "react";
import { useRunStore } from "../../stores/useRunStore";

export default function FloatingFeedbackLayer() {
  const popups = useRunStore((s) => s.feedbackPopups);
  const dismissFeedback = useRunStore((s) => s.dismissFeedback);

  useEffect(() => {
    if (popups.length === 0) return;
    const timers = popups.map((p) =>
      setTimeout(() => {
        dismissFeedback(p.id);
      }, 2200)
    );
    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [popups, dismissFeedback]);

  if (popups.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-3 top-16 z-[180] flex flex-col items-end gap-1.5"
      aria-live="polite"
    >
      {popups.map((p) => {
        const toneCls =
          p.tone === "emerald"
            ? "border-emerald-400/60 bg-emerald-950/90 text-emerald-300"
            : p.tone === "red"
              ? "border-rose-400/60 bg-rose-950/90 text-rose-300"
              : p.tone === "cyan"
                ? "border-sky-400/60 bg-sky-950/90 text-sky-300"
                : "border-amber-400/60 bg-amber-950/90 text-amber-300";
        return (
          <div
            key={p.id}
            className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-black uppercase tracking-wide shadow-lg transition-all ${toneCls}`}
          >
            {p.text}
          </div>
        );
      })}
    </div>
  );
}
