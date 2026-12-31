import React, { useEffect, useRef, useState } from "react";
import { cedi, fmt } from "../../lib/fmt";
function parseSafeNumber(v: unknown): number | null {
  if (typeof v === "number") {return Number.isFinite(v) && Math.abs(v) <= Number.MAX_SAFE_INTEGER ? v : null;}
  if (typeof v === "bigint") {const num = Number(v); return Number.isFinite(num) && Math.abs(num) <= Number.MAX_SAFE_INTEGER ? num : null;}
  if (typeof v === "string") {
    const cleaned = v.replace(/[^0-9.-]/g, "");
    if (!cleaned) return null;
    const num = Number(cleaned);
    return Number.isFinite(num) && Math.abs(num) <= Number.MAX_SAFE_INTEGER ? num : null;
  }
  return null;
}
export interface AnimatedCediProps {
  value: number | string | bigint;
  mode?: "cedi" | "fmt";
  prefix?: string;
  durationMs?: number;
  className?: string;
  boostClassName?: string;
}
export const AnimatedCedi: React.FC<AnimatedCediProps> = React.memo(function AnimatedCedi({
  value,
  mode = "cedi",
  prefix = "",
  durationMs = 720,
  className = "",
  boostClassName = "scale-[1.08] brightness-125 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]",
}) {
  const targetNum = parseSafeNumber(value);
  const [displayValue, setDisplayValue] = useState<number | string | bigint>(value);
  const [isBoosting, setIsBoosting] = useState(false);
  const prevNumRef = useRef<number | null>(targetNum);
  const currentRenderedNumRef = useRef<number | null>(targetNum);
  const rafRef = useRef<number | null>(null);
  const boostTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstMountRef = useRef(true);
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      prevNumRef.current = targetNum;
      currentRenderedNumRef.current = targetNum;
      setDisplayValue(value);
      return;
    }
    if (rafRef.current !== null) {cancelAnimationFrame(rafRef.current); rafRef.current = null;}
    const fromNum = currentRenderedNumRef.current ?? prevNumRef.current;
    if (targetNum === null || fromNum === null) {
      prevNumRef.current = targetNum;
      currentRenderedNumRef.current = targetNum;
      setDisplayValue(value);
      return;
    }
    const delta = targetNum - fromNum;
    if (Math.abs(delta) < 0.5) {
      prevNumRef.current = targetNum;
      currentRenderedNumRef.current = targetNum;
      setDisplayValue(value);
      return;
    }
    if (delta > 0) {
      setIsBoosting(true);
      if (boostTimerRef.current) clearTimeout(boostTimerRef.current);
      boostTimerRef.current = setTimeout(() => {setIsBoosting(false);}, Math.min(850, Math.max(420, durationMs)));
    }
    const effectiveDuration = Math.abs(delta) <= 50 ? Math.min(340, durationMs) : durationMs;
    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / effectiveDuration);
      const eased = 1 - Math.pow(1 - t, 3);
      const nextVal = Math.round(fromNum + delta * eased);
      currentRenderedNumRef.current = nextVal;
      setDisplayValue(nextVal);
      if (t < 1) {rafRef.current = requestAnimationFrame(tick);} else {
        rafRef.current = null;
        prevNumRef.current = targetNum;
        currentRenderedNumRef.current = targetNum;
        setDisplayValue(value);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {if (rafRef.current !== null) {cancelAnimationFrame(rafRef.current); rafRef.current = null;}};
  }, [value, targetNum, durationMs]);
  useEffect(() => {return () => {if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); if (boostTimerRef.current) clearTimeout(boostTimerRef.current);};}, []);
  const formatted = mode === "fmt" ? fmt(displayValue) : cedi(displayValue);
  return (<span className={`inline-block transition-[color,filter] duration-200 ease-out tabular-nums ${isBoosting ? boostClassName : ""} ${className}`} > {prefix} {formatted} </span>);
});
export default AnimatedCedi;
