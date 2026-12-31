import { useEffect, useMemo, useRef, useState } from "react";
import { voxelLook } from "./VoxelPerson";
import { portraitCacheKey } from "./portraitRenderer";
import { BACKDROPS, renderCharacter25DSpriteLayers, shadeHex } from "./illustrativePortrait";
const LINES = ["Who you dey push?", "Chale, mind yourself.", "Respect the boss.", "Eii! Easy.", "I go remember this.", "Money first.",];
export default function BlockyCharacter({look = {}, gear = {}, height = 300, testid = "character-3d", mood = "cocky", zoom = "full", turnTick = 0, compact = false,}) {
  const v = useMemo(() => voxelLook(look, gear), [look, gear]);
  const key = portraitCacheKey(v);
  const layers = useMemo(() => renderCharacter25DSpriteLayers(v, key), [v, key]);
  const [tilt, setTilt] = useState({ yaw: -8, pitch: 2, flip: false });
  const [hitPulse, setHitPulse] = useState(false);
  const [bubble, setBubble] = useState(null);
  const drag = useRef(null);
  const moved = useRef(0);
  const timer = useRef(null);
  const prevTurnTick = useRef(turnTick);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (turnTick !== prevTurnTick.current) {
      const deltaSteps = turnTick - prevTurnTick.current;
      prevTurnTick.current = turnTick;
      setTilt((prev) => {
        const nextYaw = prev.yaw + deltaSteps * 14;
        if (Math.abs(nextYaw) > 26) {return { yaw: -Math.sign(nextYaw) * 14, pitch: prev.pitch, flip: !prev.flip };}
        return { ...prev, yaw: nextYaw };
      });
    }
  }, [turnTick]);
  const onHit = () => {
    setHitPulse(true);
    setBubble(LINES[Math.floor(Math.random() * LINES.length)]);
    try {if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(35);} catch {}
    clearTimeout(timer.current);
    setTimeout(() => setHitPulse(false), 320);
    timer.current = setTimeout(() => {setBubble(null);}, 1800);
  };
  const seed = layers?.seed || 0;
  const pal = v.female ? BACKDROPS[1] : BACKDROPS[seed % 4];
  const isFace = zoom === "face";
  const bottomCol = v.bottom || "#1e2028";
  const bottomDark = shadeHex(bottomCol, 0.65);
  const shoeCol = v.shoes || "#e4e4e7";
  const skinCol = v.skin || "#7a4b2f";
  const topCol = v.top || "#1c191b";
  return (
    <div
      className="relative w-full overflow-hidden touch-pan-y select-none border-2 border-zinc-950 rounded-lg shadow-[3px_3px_0_rgba(0,0,0,0.9)]"
      style={{height, touchAction: "pan-y", background: `linear-gradient(180deg, ${pal.bg} 0%, ${pal.grad} 100%)`, perspective: "820px",}}
      data-testid={testid}
      onPointerDown={(e) => {drag.current = { x: e.clientX, y: e.clientY, locking: null }; moved.current = 0;}}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const dx = e.clientX - drag.current.x;
        const dy = e.clientY - drag.current.y;
        if (!drag.current.locking) {if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {drag.current.locking = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";}}
        if (drag.current.locking === "y") return;
        moved.current += Math.abs(dx);
        setTilt((prev) => {
          const nextYaw = Math.max(-26, Math.min(26, prev.yaw + dx * 0.25));
          const nextPitch = Math.max(-10, Math.min(10, prev.pitch - dy * 0.12));
          return { ...prev, yaw: nextYaw, pitch: nextPitch };
        });
        drag.current.x = e.clientX;
        drag.current.y = e.clientY;
      }}
      onPointerUp={() => {if (drag.current && moved.current < 6 && drag.current.locking !== "y") onHit(); drag.current = null;}}
      onPointerCancel={() => {drag.current = null;}}
      onPointerLeave={() => {drag.current = null;}}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: "radial-gradient(#110d0e 1.1px, transparent 1.1px), repeating-linear-gradient(-45deg, rgba(17,13,14,0.12) 0px, rgba(17,13,14,0.12) 2px, transparent 2px, transparent 9px)",
          backgroundSize: "10px 10px, 16px 16px",
        }}
      />
      <div className="comic-dark pointer-events-none absolute right-2 top-2 z-20 rounded border border-zinc-950 bg-zinc-950/85 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase tracking-wider text-amber-300 shadow-[1.5px_1.5px_0_#000]">
        2.5D v2.5
      </div>
      <div
        className="relative flex h-full w-full items-center justify-center transition-transform duration-200 ease-out"
        style={{transformStyle: "preserve-3d", transform: `rotateY(${tilt.yaw}deg) rotateX(${tilt.pitch}deg) scaleX(${tilt.flip ? -1 : 1}) ${hitPulse ? "translateX(-6px) rotateZ(-4deg) scale(0.96)" : ""}`,}}
      >
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-300"
          style={{transform: `translate3d(${-tilt.yaw * 0.65 + 7}px, ${isFace ? "8px" : "-18px"}, -26px) scale(${isFace ? 1.05 : 0.78})`, opacity: 0.36, filter: "brightness(0) blur(1px)",}}
        >
          {layers?.fullBustUrl && (<img src={layers.fullBustUrl} alt="" draggable={false} className="h-full w-full max-w-[260px] object-contain" />)}
        </div>
        {!isFace && (
          <svg viewBox="0 0 256 170" className="pointer-events-none absolute bottom-1 w-full max-w-[235px] drop-shadow-[3px_3px_0_#110d0e]" style={{transform: `translate3d(${tilt.yaw * 0.15}px, 0px, 6px)`,}} >
            <ellipse cx="128" cy="154" rx="68" ry="11" fill="rgba(17,13,14,0.45)" />
            <path d="M84 12 L124 12 L120 126 L88 126 Z" fill={bottomDark} stroke="#110d0e" strokeWidth="4.2" strokeLinejoin="round" />
            <path d="M128 12 L172 12 L166 126 L134 126 Z" fill={bottomCol} stroke="#110d0e" strokeWidth="4.2" strokeLinejoin="round" />
            <line x1="92" y1="74" x2="114" y2="74" stroke="#110d0e" strokeWidth="3" strokeLinecap="round" />
            <line x1="138" y1="74" x2="162" y2="74" stroke="#110d0e" strokeWidth="3" strokeLinecap="round" />
            <rect x="82" y="6" width="92" height="15" rx="2" fill="#18181b" stroke="#110d0e" strokeWidth="3.8" />
            <rect x="118" y="5" width="20" height="17" rx="2" fill="#facc15" stroke="#110d0e" strokeWidth="3.2" />
            <path d="M54 0 L80 4 L76 74 L52 72 Z" fill={shadeHex(topCol, 0.72)} stroke="#110d0e" strokeWidth="4" strokeLinejoin="round" />
            <circle cx="64" cy="82" r="11" fill={skinCol} stroke="#110d0e" strokeWidth="3.8" />
            <path d="M176 4 L202 0 L204 72 L180 74 Z" fill={topCol} stroke="#110d0e" strokeWidth="4" strokeLinejoin="round" />
            <circle cx="192" cy="82" r="11" fill={skinCol} stroke="#110d0e" strokeWidth="3.8" />
            {(v.melee || v.weapon) && (<rect x="194" y="76" width="36" height="10" rx="2" transform="rotate(18 194 76)" fill={v.melee?.color || "#cbd5e1"} stroke="#110d0e" strokeWidth="3.2" />)}
            <path d="M74 124 L120 124 L122 146 L68 146 Q68 130 74 124 Z" fill={shoeCol} stroke="#110d0e" strokeWidth="4" strokeLinejoin="round" />
            <rect x="68" y="142" width="54" height="7" fill="#facc15" stroke="#110d0e" strokeWidth="3" />
            <path d="M134 124 L180 124 Q188 130 188 146 L134 146 Z" fill={shoeCol} stroke="#110d0e" strokeWidth="4" strokeLinejoin="round" />
            <rect x="134" y="142" width="54" height="7" fill="#facc15" stroke="#110d0e" strokeWidth="3" />
          </svg>
        )}
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-300"
          style={{transform: `translate3d(${tilt.yaw * 0.22}px, ${isFace ? "10px" : "-26px"}, 14px) scale(${isFace ? 1.08 : 0.76})`,}}
        >
          {layers?.torsoUrl && (<img src={layers.torsoUrl} alt="2.5D Character Outerwear" draggable={false} className="h-full w-full max-w-[260px] object-contain drop-shadow-[2px_3px_0_rgba(17,13,14,0.85)]" />)}
        </div>
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-300"
          style={{transform: `translate3d(${tilt.yaw * 0.48}px, ${isFace ? `${10 + tilt.pitch * 0.5}px` : `${-26 + tilt.pitch * 0.4}px`}, 32px) scale(${isFace ? 1.08 : 0.76})`,}}
        >
          {layers?.headUrl && (<img src={layers.headUrl} alt="2.5D Character Head" draggable={false} className="h-full w-full max-w-[260px] object-contain drop-shadow-[2px_4px_0_rgba(17,13,14,0.65)]" />)}
        </div>
        {layers?.glassesUrl && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-300"
            style={{transform: `translate3d(${tilt.yaw * 0.76}px, ${isFace ? `${10 + tilt.pitch * 0.75}px` : `${-26 + tilt.pitch * 0.6}px`}, 50px) scale(${isFace ? 1.09 : 0.77})`,}}
          >
            <img src={layers.glassesUrl} alt="2.5D Eyewear" draggable={false} className="h-full w-full max-w-[260px] object-contain drop-shadow-[2px_3px_0_rgba(17,13,14,0.85)]" />
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute inset-0 border-4 border-[#110d0e]" />
      {bubble && (
        <div
          className="pointer-events-none absolute left-1/2 top-2 z-30 -translate-x-1/2 whitespace-nowrap rounded border-2 border-zinc-950 bg-[#f6f1e4] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-zinc-950 shadow-[2px_2px_0_#000]"
          data-testid="locker-bubble"
        >
          {bubble}
        </div>
      )}
      {!compact && (
        <div className="comic-dark pointer-events-none absolute bottom-1.5 right-2 z-20 rounded bg-zinc-950/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-amber-100">
          drag to tilt 2.5D · tap to poke
        </div>
      )}
    </div>
  );
}
