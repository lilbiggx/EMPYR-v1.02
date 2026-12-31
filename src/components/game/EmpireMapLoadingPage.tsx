import { useEffect, useRef, useState } from "react";
import heroKeyArt from "../../assets/images/empyr_hero_keyart_1798649759964.jpg";
import emblemCrest from "../../assets/images/empyr_emblem_crest_1798649760920.jpg";

const LOAD_STAGES = [
  { at: 0, label: "Initializing Obuasi 3D terrain & PBR shaders..." },
  { at: 26, label: "Streaming harbour, highways & Apex Gold Mine..." },
  { at: 54, label: "Calibrating golden-hour lighting & reflections..." },
  { at: 80, label: "Deploying street traffic & syndicate patrols..." },
  { at: 96, label: "Entering Obuasi..." },
];

export default function EmpireMapLoadingPage({
  webglReady = false,
  onComplete,
  onProgress,
  suspenseOnly = false,
}: {
  webglReady?: boolean;
  onComplete?: () => void;
  onProgress?: (progress: number) => void;
  suspenseOnly?: boolean;
}) {
  const [progress, setProgress] = useState(suspenseOnly ? 18 : 6);
  const [fadingOut, setFadingOut] = useState(false);
  const progressRef = useRef(suspenseOnly ? 18 : 6);
  const readyRef = useRef(webglReady);
  const readyAtRef = useRef(webglReady ? performance.now() : 0);
  const onCompleteRef = useRef(onComplete);
  const onProgressRef = useRef(onProgress);
  onCompleteRef.current = onComplete;
  onProgressRef.current = onProgress;

  useEffect(() => {
    readyRef.current = webglReady;
    if (webglReady && !readyAtRef.current) {
      readyAtRef.current = performance.now();
    }
  }, [webglReady]);

  useEffect(() => {
    if (suspenseOnly) return;
    let rafId = 0;
    let doneTimer = 0;
    let finished = false;
    const start = performance.now();
    const prepDurationMs = 950;
    const finishRampMs = 260;

    const tick = (now: number) => {
      let next: number;
      if (readyRef.current) {
        const readyElapsed = now - (readyAtRef.current || now);
        const ratio = Math.min(1, readyElapsed / finishRampMs);
        const base = Math.max(progressRef.current, 6);
        next = Math.min(100, Math.round(base + (100 - base) * (1 - Math.pow(1 - ratio, 2))));
      } else {
        const ratio = Math.min(1, (now - start) / prepDurationMs);
        const eased = 1 - Math.pow(1 - ratio, 2.2);
        next = Math.min(92, Math.max(progressRef.current, Math.round(6 + eased * 86)));
      }
      if (next !== progressRef.current) {
        progressRef.current = next;
        setProgress(next);
        onProgressRef.current?.(next);
      }
      if (next >= 100 && readyRef.current && !finished) {
        finished = true;
        setFadingOut(true);
        doneTimer = window.setTimeout(() => {
          onCompleteRef.current?.();
        }, 160);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, [suspenseOnly]);

  const activeStage = [...LOAD_STAGES].reverse().find((s) => progress >= s.at) || LOAD_STAGES[0];
  const clamped = Math.max(4, Math.min(100, progress));

  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col justify-between overflow-hidden bg-[#07090E] text-zinc-100 transition-opacity duration-200 ${
        fadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      data-testid="empire-map-loading-page"
    >
      <img
        src={heroKeyArt}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55 scale-[1.02]"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(6,8,13,0.86) 0%, rgba(7,10,16,0.42) 44%, rgba(6,8,13,0.92) 82%, rgba(5,7,11,0.98) 100%)",
        }}
      />
      <div className="kente relative z-10 h-[3px] w-full shrink-0" />

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-8 text-center">
        <div className="relative mb-5 h-20 w-20 sm:h-24 sm:w-24 overflow-hidden rounded-2xl border border-amber-300/40 bg-[#0C1018] shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
          <img
            src={emblemCrest}
            alt="EMPYR Crest"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.34em] text-[#E5B84B]/90">
          Obuasi · Gold Coast Syndicate
        </div>
        <h1 className="font-sovereign mt-2 text-4xl sm:text-6xl font-extrabold uppercase tracking-[0.22em] text-[#F8F3E6] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
          EMPYR
        </h1>
        <div className="mt-3 h-px w-28 bg-gradient-to-r from-transparent via-[#E5B84B]/70 to-transparent" />
        <p className="mt-3 max-w-md text-xs sm:text-sm font-medium text-zinc-300/90 leading-relaxed">
          Command street rackets, gold mines, and coastal smuggling lanes across a living 3D Ghanaian metropolis.
        </p>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-2xl px-5 pb-7 sm:px-8 sm:pb-10">
        <div className="rounded-xl border border-white/12 bg-[#0B0F17]/92 p-4 sm:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate text-xs sm:text-sm font-semibold text-zinc-100">
              {activeStage.label}
            </span>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                {webglReady ? "Ready" : "Streaming"}
              </span>
              <span className="font-mono text-sm font-bold tabular-nums text-[#E5B84B]">
                {progress}%
              </span>
            </div>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-[#B57B1B] via-[#E5B84B] to-[#FFE082] transition-[width] duration-150 ease-out"
              style={{ width: `${clamped}%` }}
            >
              <div className="map-load-bar-stripes absolute inset-y-0 left-0 right-[-32px] opacity-35" />
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-zinc-400 leading-snug">
              Press <span className="font-mono text-zinc-200">H</span> on the 3D map to toggle Cinema View at any time.
            </p>
            {!suspenseOnly && webglReady && (
              <button
                type="button"
                onClick={() => onComplete?.()}
                className="btn-press shrink-0 min-h-[38px] rounded-lg border border-amber-200/45 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] px-4 py-1.5 font-display text-xs font-extrabold uppercase tracking-[0.14em] text-[#090B10] shadow-[0_8px_22px_rgba(229,184,75,0.28)] hover:brightness-105 whitespace-nowrap"
              >
                Enter Obuasi
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
