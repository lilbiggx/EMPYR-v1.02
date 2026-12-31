import React, { useState, useEffect, useRef } from 'react';
import { Users, Flame } from 'lucide-react';
import { cedi } from '../lib/fmt';
interface HustleButtonProps {
  onEarnDirtyCedi: (amount: number) => void;
  onAddWantedHeat: (heatAmount: number) => void;
  baseAmount?: number;
  variant?: 'default' | 'compound';
}
const BUST_WAIT_MS = 10 * 60 * 1000;
const BUST_HEAT_PENALTY = 10;
export const HustleButton: React.FC<HustleButtonProps> = ({
  onEarnDirtyCedi,
  onAddWantedHeat,
  baseAmount = 1,
  variant = 'default',
}) => {
  const effectiveBase = Math.max(1, Math.round(Number(baseAmount) || 1));
  const [heat, setHeat] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; type: 'dirty' | 'bust' } | null>(null);
  const lastTapRef = useRef<number>(0);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLocked = lockedUntil !== null && nowTick < lockedUntil;
  const remainingMs = isLocked && lockedUntil ? Math.max(0, lockedUntil - nowTick) : 0;
  const inOverdrive = heat >= 70 && heat <= 95 && !isLocked;
  const isActive = heat > 0 || combo > 0 || lockedUntil !== null;
  const getComboMultiplier = (s: number) => s >= 35 ? 10 : s >= 28 ? 8 : s >= 22 ? 6 : s >= 16 ? 4 : s >= 10 ? 2.5 : s >= 5 ? 1.5 : 1;
  const formatCountdown = (ms: number) => {const totalSec = Math.ceil(ms / 1000); return `${Math.floor(totalSec / 60)}:${(totalSec % 60).toString().padStart(2, '0')}`;};
  useEffect(() => {return () => {if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);};}, []);
  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const current = Date.now();
      setNowTick(current);
      setHeat((prev) => (prev <= 2.2 ? 0 : prev - 2.2));
      if (lockedUntil && current >= lockedUntil) {setLockedUntil(null); setHeat(25);}
      if (lastTapRef.current > 0 && current - lastTapRef.current > 1100) {setCombo((prev) => (prev === 0 ? prev : 0));}
    }, 100);
    return () => clearInterval(interval);
  }, [isActive, lockedUntil]);
  const triggerFeedback = (text: string, type: 'dirty' | 'bust') => {
    setFeedback({ text, type });
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => {feedbackTimerRef.current = null; setFeedback(null);}, 750);
  };
  const handleTap = () => {
    if (isLocked) return;
    const current = Date.now();
    const delta = current - lastTapRef.current;
    lastTapRef.current = current;
    const nextCombo = delta >= 180 && delta <= 1000 ? combo + 1 : delta < 140 ? 0 : 1;
    setCombo(nextCombo);
    const nextHeat = heat + 5.5;
    if (nextHeat >= 100) {
      setHeat(100);
      setCombo(0);
      setLockedUntil(current + BUST_WAIT_MS);
      setNowTick(current);
      onAddWantedHeat(BUST_HEAT_PENALTY);
      triggerFeedback('BUSTED! 10m WAIT +10 HEAT', 'bust');
      return;
    }
    setHeat(nextHeat);
    const totalMult = Math.min(10, getComboMultiplier(nextCombo) * (nextHeat >= 70 && nextHeat <= 95 ? 1.5 : 1));
    const dirtyPayout = Math.max(effectiveBase, Math.round(effectiveBase * totalMult));
    onEarnDirtyCedi(dirtyPayout);
    triggerFeedback(`${totalMult > 3 ? 'PEAK HUSTLE ' : totalMult > 1.5 ? 'OVERDRIVE ' : ''}+${cedi(dirtyPayout)} (${totalMult.toFixed(1)}x)`, 'dirty');
  };
  const comboMultVal = Math.min(10, getComboMultiplier(combo) * (heat >= 70 && heat <= 95 ? 1.5 : 1));

  if (variant === 'compound') {
    const accentHex = isLocked ? '#EF4444' : inOverdrive ? '#FBBF24' : '#EA8C22';
    return (
      <div className="relative w-full select-none">
        {feedback && (
          <div
            className={`pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-20 rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-bold tracking-wide whitespace-nowrap shadow-[0_6px_18px_rgba(0,0,0,0.55)] backdrop-blur-md ${
              feedback.type === 'bust'
                ? 'border-rose-500/60 bg-rose-950/90 text-rose-100'
                : 'border-amber-400/60 bg-[#0B0F17]/94 text-amber-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
        <div className="pointer-events-auto w-full overflow-hidden rounded-xl border border-white/[0.12] bg-[#0B0F17]/92 shadow-[0_10px_28px_rgba(0,0,0,0.68)] backdrop-blur-md">
          <div className="h-[2px] w-full transition-colors duration-200" style={{ backgroundColor: accentHex }} />
          <div className="flex items-center justify-between gap-2.5 px-3 py-2">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-mono tabular-nums truncate">
                <span className={isLocked ? 'text-rose-400 font-bold' : inOverdrive ? 'text-amber-300 font-bold' : 'text-amber-200 font-bold'}>
                  {isLocked ? formatCountdown(remainingMs) : `${comboMultVal.toFixed(1)}x`}
                </span>
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span className="text-zinc-200 font-semibold truncate">
                  {isLocked ? 'Heat Lockdown' : inOverdrive ? 'Overdrive' : `₵${effectiveBase} Hustle`}
                </span>
              </div>
              <div className="h-1 w-full max-w-[168px] overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${Math.min(100, Math.max(heat > 0 ? 4 : 0, heat))}%`,
                    backgroundColor: accentHex,
                  }}
                />
              </div>
            </div>
            <button
              type="button"
              disabled={isLocked}
              onClick={handleTap}
              data-testid="tap-hustle-btn"
              className={`btn-press inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3.5 font-display text-[11px] font-bold uppercase tracking-wide whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 disabled:cursor-not-allowed disabled:opacity-45 ${
                isLocked
                  ? 'border-rose-500/50 bg-rose-950/60 text-rose-200'
                  : inOverdrive
                    ? 'border-amber-300 bg-amber-400 text-[#11141B] hover:bg-amber-300'
                    : 'border-amber-400/80 bg-[#EA8C22] text-[#11141B] hover:bg-amber-400'
              }`}
            >
              {inOverdrive ? <Flame className="h-3.5 w-3.5 shrink-0" /> : <Users className="h-3.5 w-3.5 shrink-0" />}
              <span>{isLocked ? 'Locked' : inOverdrive ? 'Peak Hustle' : 'Hustle'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full select-none">
      {feedback && (
        <div
          className={`absolute -top-8 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-[4px] border-2 border-[#16181D] text-xs font-black tracking-wide whitespace-nowrap shadow-[2px_2px_0_#16181D] ${
            feedback.type === 'bust' ? 'bg-[#C63327] text-[#FFFDF8]' : 'bg-[#EA8C22] text-[#16181D]'
          }`}
        >
          {feedback.text}
        </div>
      )}
      <button
        type="button"
        disabled={isLocked}
        onClick={handleTap}
        className={`comic-dark btn-press relative overflow-hidden rounded-[6px] border-2 px-3.5 py-3 text-left transition-all group flex w-full items-center justify-between gap-3 min-h-[66px] ${
          isLocked
            ? 'border-[#C63327] bg-[#1A1E26] opacity-85 cursor-not-allowed shadow-[3px_3px_0_#C63327]'
            : inOverdrive ? 'border-[#EA8C22] bg-[#1A1E26] ring-2 ring-[#16181D] shadow-[4px_4px_0_#16181D]' : 'border-[#16181D] bg-[#1A1E26] hover:bg-[#202631] shadow-[4px_4px_0_#16181D]'
        }`}
        data-testid="tap-hustle-btn"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#EA8C22]/70 bg-[#2A303C] text-[#EA8C22] group-active:scale-105 transition-transform">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-base sm:text-lg uppercase tracking-wider leading-tight font-black text-[#EA8C22] truncate">{isLocked ? formatCountdown(remainingMs) : 'Street Crew Hustle'}</div>
            <div className="text-[11px] font-mono text-[#94A3B8] mt-0.5 truncate">{isLocked ? 'HEAT LOCKDOWN (10M)' : `BASE ₵${effectiveBase} · CREW STREET OP`}</div>
          </div>
        </div>
        <div className="flex flex-col items-end justify-center gap-1 shrink-0">
          <span className="rounded-[4px] border border-[#EA8C22]/70 bg-[#2A303C] px-2.5 py-1 font-mono text-xs font-black text-[#EA8C22] tabular-nums">{isLocked ? 'COOLDOWN' : `${comboMultVal.toFixed(2)}x`}</span>
          {inOverdrive && (<span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-black text-[#FBBF24] uppercase tracking-widest"> <Flame className="h-3 w-3" /> Overdrive </span>)}
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#0F1218] overflow-hidden">
          <div className={`h-full transition-all duration-150 ${isLocked ? 'bg-[#C63327]' : inOverdrive ? 'bg-[#FBBF24]' : 'bg-[#EA8C22]'}`} style={{ width: `${Math.min(100, Math.max(0, heat))}%` }} />
        </div>
      </button>
    </div>
  );
};
