import React, { memo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {Building2, Clock, Crosshair, Flame, Gem, Target, Users, X, ZoomIn,} from "lucide-react";
import { getCityHillElevation } from "./TerrainCartographyAndRiverFlow";
import { MapPinGlyph, WorldPinAnchor } from "./MapPinGlyph";
import { dur, cedi } from "../../lib/fmt";
import { cdText } from "../game/v9";
import { CrewTypeIcon } from "../game/CrewTypeIcon";
import {getHeistTierMeta, type ActiveHeistMapMarker, type ActiveHeistStatus,} from "./heistMapLocations";
const HEIST_OUTER_RING_GEO = new THREE.RingGeometry(1.45, 1.85, 32);
HEIST_OUTER_RING_GEO.rotateX(-Math.PI / 2);
const HEIST_INNER_RING_GEO = new THREE.RingGeometry(0.9, 1.15, 32);
HEIST_INNER_RING_GEO.rotateX(-Math.PI / 2);
const HEIST_DIAMOND_GEO = new THREE.OctahedronGeometry(0.52, 0);
const HEIST_BEAM_GEO = new THREE.CylinderGeometry(0.08, 0.24, 3.6, 10, 1, true);
function getStatusColor(status: ActiveHeistStatus, tierHex: string, isStory: boolean): string {
  if (status === "ready") return "#10B981";
  if (status === "running") return "#38BDF8";
  if (status === "available") return isStory ? "#10B981" : tierHex;
  return "#64748B";
}
interface SingleHeistBeaconProps {
  marker: ActiveHeistMapMarker;
  isSelected: boolean;
  onSelect: (marker: ActiveHeistMapMarker) => void;
}
const SingleHeistBeacon3D = memo(function SingleHeistBeacon3D({marker, isSelected, onSelect,}: SingleHeistBeaconProps) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const diamondRef = useRef<THREE.Mesh>(null);
  const groundY = getCityHillElevation(marker.x, marker.z) + 0.14;
  const tierMeta = getHeistTierMeta(marker.heist.tier);
  const color = getStatusColor(marker.status, tierMeta.accentHex, marker.isStoryTarget);
  const isActiveTarget = marker.status === "available" || marker.status === "ready" || marker.status === "running";
  const ringScaleBase = marker.heist.tier && marker.heist.tier >= 5 ? 1.55 : marker.heist.tier && marker.heist.tier >= 3 ? 1.25 : 1.0;
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (outerRingRef.current) {
      const pulse = isActiveTarget ? 1 + Math.sin(t * 3.1 + marker.x * 0.1) * 0.12 : 1.0;
      const s = ringScaleBase * pulse * (isSelected ? 1.18 : 1.0);
      outerRingRef.current.scale.set(s, 1, s);
      outerRingRef.current.rotation.y = t * (isActiveTarget ? 0.65 : 0.2);
    }
    if (innerRingRef.current) {innerRingRef.current.rotation.y = -t * 0.9;}
    if (diamondRef.current) {diamondRef.current.position.y = marker.y + Math.sin(t * 2.8 + marker.z * 0.1) * 0.28; diamondRef.current.rotation.y = t * (isActiveTarget ? 1.8 : 0.5);}
  });
  return (
    <group position={[marker.x, groundY, marker.z]} onClick={(e) => {e.stopPropagation(); onSelect(marker);}} >
      <mesh ref={outerRingRef} geometry={HEIST_OUTER_RING_GEO}><meshBasicMaterial color={color} transparent opacity={isSelected ? 0.9 : isActiveTarget ? 0.62 : 0.26} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <mesh ref={innerRingRef} geometry={HEIST_INNER_RING_GEO} scale={[ringScaleBase, 1, ringScaleBase]}>
        <meshBasicMaterial color={color} transparent opacity={isActiveTarget ? 0.35 : 0.14} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {isActiveTarget && (
        <mesh geometry={HEIST_BEAM_GEO} position={[0, marker.y * 0.55, 0]} > <meshBasicMaterial color={color} transparent opacity={isSelected ? 0.26 : 0.13} depthWrite={false} side={THREE.DoubleSide} /> </mesh>
      )}
      <mesh ref={diamondRef} geometry={HEIST_DIAMOND_GEO} position={[0, marker.y, 0]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isSelected ? 1.15 : isActiveTarget ? 0.72 : 0.2} roughness={0.28} metalness={0.35} />
      </mesh>
    </group>
  );
});
export interface HeistMapBeacons3DProps {
  markers: ActiveHeistMapMarker[];
  visible: boolean;
  selectedHeistId: string | null;
  onSelectMarker: (marker: ActiveHeistMapMarker) => void;
}
export const HeistMapBeacons3D = memo(function HeistMapBeacons3D({markers, visible, selectedHeistId, onSelectMarker,}: HeistMapBeacons3DProps) {
  if (!visible || !markers || markers.length === 0) return null;
  return (<group name="heist-map-beacons-layer"> {markers.map((marker) => (<SingleHeistBeacon3D key={marker.key} marker={marker} isSelected={selectedHeistId === marker.heist.id} onSelect={onSelectMarker} />))} </group>);
});
export interface HeistMapPinsOverlayProps {
  markers: ActiveHeistMapMarker[];
  visible: boolean;
  selectedHeistId: string | null;
  showLabels?: boolean;
  pinRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  onSelectMarker: (marker: ActiveHeistMapMarker) => void;
}
export const HeistMapPinsOverlay = memo(function HeistMapPinsOverlay({markers, visible, selectedHeistId, showLabels = false, pinRefs, onSelectMarker,}: HeistMapPinsOverlayProps) {
  if (!visible || !markers || markers.length === 0) return null;
  return (
    <>
      {markers.map((m) => {
        const tierMeta = getHeistTierMeta(m.heist.tier);
        const isSel = selectedHeistId === m.heist.id;
        const isPossible = m.status === "available";
        const isReady = m.status === "ready";
        const isRunning = m.status === "running";
        const isMuted = m.status === "cooldown" || m.status === "limit_reached" || m.status === "locked";
        const expanded = showLabels || isSel;
        const heistBorderColor = isMuted ? "#52525B" : "#B8652A";
        const pulseGlowColor = isReady ? "#22C55E" : isRunning ? "#D97706" : m.isStoryTarget ? "#22C55E" : "#B8652A";
        const glyphId = isReady
          ? "heist_ready"
          : isRunning
          ? "heist_running"
          : m.status === "cooldown" ? "heist_cooldown" : m.status === "locked" || m.status === "limit_reached" ? "heist_locked" : m.isStoryTarget ? "heist_story" : (m.heist.tier || 1) >= 4 ? "heist_high" : "heist_target";
        const iconColor = isSel ? "#FEF08A" : isReady ? "#34D399" : isRunning ? "#F59E0B" : isMuted ? "#9CA3AF" : m.isStoryTarget ? "#34D399" : "#E5A068";
        const isReadyPulse = Boolean(isReady || isRunning || (m.isStoryTarget && isPossible));
        return (
          <button
            key={m.key}
            ref={(el) => {if (el) pinRefs.current[m.key] = el; else delete pinRefs.current[m.key];}}
            type="button"
            onClick={(e) => {e.stopPropagation(); onSelectMarker(m);}}
            style={{ opacity: 0, left: 0, top: 0, transformOrigin: "50% 100%" }}
            data-testid={`heist-map-pin-${m.heist.id}`}
            title={`${m.heist.name} (${tierMeta.label}) — ${m.location.buildingName} (${m.location.turfShortName})`}
            aria-label={m.heist.name}
            className="comic-dark group absolute z-[30] flex flex-col items-center bg-transparent border-0 outline-none select-none cursor-pointer will-change-transform pointer-events-auto"
          >
            <div className="relative flex items-center justify-center">
              {(isReadyPulse || isSel || isPossible) && (
                <span
                  aria-hidden="true"
                  className={`${isReadyPulse || isSel ? "map-pin-ready-ring" : "map-pin-active-ring"} pointer-events-none absolute -inset-[3.5px] rounded-[13px] border-[1.5px]`}
                  style={{borderColor: isSel ? "#FACC15" : pulseGlowColor, boxShadow: `0 0 8px ${isSel ? "#FACC15" : pulseGlowColor}55`,}}
                />
              )}
              {isReadyPulse && (
                <span
                  aria-hidden="true"
                  className="map-pin-ready-glow pointer-events-none absolute -inset-[5px] rounded-[15px]"
                  style={{background: `radial-gradient(circle, ${pulseGlowColor}70 0%, ${pulseGlowColor}22 54%, transparent 74%)`,}}
                />
              )}
              <div
                className={`relative flex items-center justify-center rounded-[11px] border transition-transform duration-150 ease-out ${
                  expanded ? "gap-1.5 px-2 py-[4px] pr-2.5" : "h-[35px] w-[35px]"
                } ${isSel ? "scale-105" : "group-hover:scale-110 group-active:scale-95"} ${
                  isMuted ? "opacity-75" : ""
                }`}
                style={{
                  background: isReady ? "linear-gradient(180deg, rgba(34, 197, 94, 0.28) 0%, rgba(28, 16, 10, 0.88) 100%)" : "linear-gradient(180deg, rgba(184, 101, 42, 0.34) 0%, rgba(24, 14, 9, 0.88) 100%)",
                  borderWidth: "2.5px",
                  borderColor: isSel ? "#FACC15" : heistBorderColor,
                  color: iconColor,
                  filter: isMuted ? undefined : `drop-shadow(0 0 ${isSel || isReadyPulse ? 9 : 6}px ${isSel ? "#FACC15" : pulseGlowColor}${isSel || isReadyPulse ? "7A" : "4F"}) drop-shadow(0 3px 6px rgba(0,0,0,0.55))`,
                  boxShadow: isSel
                    ? "inset 0 1px 0 rgba(255,255,255,0.22), 0 0 16px rgba(250,204,21,0.52), 0 4px 12px rgba(0,0,0,0.54)"
                    : isReadyPulse
                    ? `inset 0 1px 0 rgba(255,255,255,0.18), 0 0 15px ${pulseGlowColor}62, 0 4px 12px rgba(0,0,0,0.52)`
                    : `inset 0 1px 0 rgba(255,255,255,0.16), 0 0 13px ${heistBorderColor}4D, 0 4px 12px rgba(0,0,0,0.50)`,
                }}
              >
                {isReadyPulse && !expanded && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-[2.5px] -right-[2.5px] h-[7px] w-[7px] rounded-full border border-[#0B0F17]"
                    style={{backgroundColor: pulseGlowColor, boxShadow: `0 0 7px ${pulseGlowColor}`,}}
                  />
                )}
                <MapPinGlyph glyphId={glyphId} accent={iconColor} size={expanded ? 16 : 18} />
                {!expanded && (
                  <span
                    className="absolute -bottom-[6px] -right-[7px] rounded-[5px] border bg-[#0B0F17]/90 px-[3.5px] py-[1px] font-mono text-[8px] font-black leading-none tracking-tight tabular-nums shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
                    style={{borderColor: isMuted ? "#52525B" : `${tierMeta.accentHex}B8`, color: isMuted ? "#A1A1AA" : tierMeta.accentHex,}}
                  >
                    {tierMeta.short}
                  </span>
                )}
                {expanded && (
                  <>
                    <span className="font-mono text-[8.5px] font-black uppercase tracking-tight tabular-nums leading-none shrink-0" style={{ color: isMuted ? "#A1A1AA" : tierMeta.accentHex }} >{tierMeta.short}</span>
                    {(isReady || isRunning || m.isStoryTarget) && (
                      <span className="font-mono text-[8px] font-black uppercase tracking-tight leading-none shrink-0" style={{ color: iconColor }} >{isReady ? "CLAIM" : isRunning ? "LIVE" : "STORY"}</span>
                    )}
                    <span className="h-2.5 w-px bg-white/15 shrink-0" aria-hidden="true" />
                    <span className="max-w-[100px] truncate font-display text-[9.5px] font-bold uppercase tracking-[0.04em] leading-none" style={{ color: isMuted ? "#D4D4D8" : "#F6F5F0" }} >{m.heist.name}</span>
                  </>
                )}
              </div>
            </div>
            <WorldPinAnchor accent={heistBorderColor} isSelected={isSel} isReady={isReadyPulse} isMuted={isMuted} />
          </button>
        );
      })}
    </>
  );
});
export interface HeistMapPreviewModalProps {
  marker: ActiveHeistMapMarker | null;
  now: number;
  onClose: () => void;
  onPlanHeist: (marker: ActiveHeistMapMarker) => void;
  onZoomToBuilding: (marker: ActiveHeistMapMarker) => void;
}
export function HeistMapPreviewModal({marker, now, onClose, onPlanHeist, onZoomToBuilding,}: HeistMapPreviewModalProps) {
  useEffect(() => {
    if (!marker) return;
    const onKey = (e: KeyboardEvent) => {if (e.key === "Escape") onClose();};
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [marker, onClose]);
  if (!marker || typeof document === "undefined") return null;
  const tierMeta = getHeistTierMeta(marker.heist.tier);
  const runningLeft = marker.runningEndSec > 0 ? Math.max(0, marker.runningEndSec - now) : 0;
  const isPossible = marker.status === "available";
  const isReady = marker.status === "ready";
  const isRunning = marker.status === "running";
  const statusPill = isReady
    ? { text: "Ready to Claim", cls: "border-[#147A46] bg-[#E6F4EC] dark:bg-emerald-950/60 text-[#147A46] dark:text-emerald-300" }
    : isRunning
    ? { text: `In Progress · ${dur(runningLeft)}`, cls: "border-[#0284C7] bg-[#E6F2FA] dark:bg-sky-950/60 text-[#075985] dark:text-sky-300" }
    : isPossible
    ? { text: "Heist Possible This Period", cls: "border-[#147A46] bg-[#E6F4EC] dark:bg-emerald-950/60 text-[#147A46] dark:text-emerald-300" }
    : marker.status === "cooldown"
    ? { text: `Cooldown · ${cdText(marker.cooldownSec)}`, cls: "border-[#16181D] bg-panel text-zinc-400" }
    : marker.status === "limit_reached"
    ? { text: "Daily Heist Limit Reached", cls: "border-[#C63327] bg-[#FDECEA] dark:bg-red-950/50 text-[#C63327] dark:text-red-300" }
    : { text: `Unlocks in Chapter ${marker.unlockChapter}`, cls: "border-[#16181D] bg-panel text-zinc-400" };
  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#06080E]/76 px-3 sm:px-4 touch-pan-y overscroll-contain"
      style={{paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))", paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",}}
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      data-testid={`heist-map-modal-${marker.heist.id}`}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-md flex-col overflow-hidden rounded-[8px] border-2 border-[#16181D] comic-grid-bg shadow-[4px_4px_0_#16181D] max-h-[82dvh]"
      >
        <div className="comic-dark flex shrink-0 items-center justify-between gap-2.5 border-b-2 border-[#16181D] bg-[#1A1E26] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border-2 border-[#16181D] bg-[#242A35]" style={{ color: tierMeta.accentHex }} >
              {marker.isStoryTarget ? (<Target className="h-4.5 w-4.5" />) : (marker.heist.tier || 1) >= 4 ? (<Gem className="h-4.5 w-4.5" />) : (<Crosshair className="h-4.5 w-4.5" />)}
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-lg uppercase tracking-wide text-[#EA8C22] leading-tight truncate">{marker.heist.name}</h3>
              <p className="text-[11px] font-semibold text-[#C8C2B4] truncate mt-0.5">{marker.isStoryTarget ? "STORY HEIST" : tierMeta.label} · {marker.location.buildingType}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#2A303C] bg-[#242A35] text-[#F4EFE1] hover:border-[#EA8C22] hover:text-[#EA8C22]"
            aria-label="Close heist location preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-3">
          <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D] flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#16181D] bg-panel text-[#D97712]"><Building2 className="h-4 w-4" /></div>
              <div className="min-w-0">
                <div className="text-[9px] font-extrabold uppercase tracking-wider text-zinc-400">Target Building · {marker.location.turfName} (Tier {marker.location.turfTier} Turf)</div>
                <div className="font-display text-sm uppercase tracking-wide text-zinc-100 truncate">{marker.location.buildingName}</div>
              </div>
            </div>
            <span className={`shrink-0 rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-black uppercase ${statusPill.cls}`}>{statusPill.text}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-[5px] border-2 border-[#16181D] bg-surface px-2.5 py-2 shadow-[2px_2px_0_#16181D]">
              <div className="text-[9px] font-extrabold uppercase tracking-wider text-zinc-400">Payout</div>
              <div className="mt-0.5 font-mono text-xs font-extrabold text-[#D97712] dark:text-[#EA8C22] truncate">{cedi(marker.rewardScaled)}</div>
            </div>
            <div className="rounded-[5px] border-2 border-[#16181D] bg-surface px-2.5 py-2 shadow-[2px_2px_0_#16181D]">
              <div className="text-[9px] font-extrabold uppercase tracking-wider text-zinc-400">Duration</div>
              <div className="mt-0.5 flex items-center gap-1 font-mono text-xs font-extrabold text-zinc-100"><Clock className="h-3 w-3 text-zinc-400 shrink-0" /><span>{dur(marker.heist.dur)}</span></div>
            </div>
            <div className="rounded-[5px] border-2 border-[#16181D] bg-surface px-2.5 py-2 shadow-[2px_2px_0_#16181D]">
              <div className="text-[9px] font-extrabold uppercase tracking-wider text-zinc-400">Heat Risk</div>
              <div className="mt-0.5 flex items-center gap-1 font-mono text-xs font-extrabold text-[#C63327] dark:text-red-400"><Flame className="h-3 w-3 shrink-0" /><span>+{marker.heist.heat}</span></div>
            </div>
          </div>
          <div className="rounded-[6px] border-2 border-[#16181D] bg-surface p-3 shadow-[2px_2px_0_#16181D]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                <Users className="h-3.5 w-3.5 text-[#D97712]" />
                <span>Required Crew Roles ({marker.heist.roles.length})</span>
              </div>
              {marker.heist.luxury_drop_chance && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-extrabold text-[#D97712]"> <Gem className="h-3 w-3" /> {Math.round(marker.heist.luxury_drop_chance * 100)}% Rare Drop </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {marker.heist.roles.map((role, idx) => (
                <div key={`${role}_${idx}`} className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#16181D] bg-panel px-2 py-1 text-[11px] font-semibold text-zinc-200" >
                  <CrewTypeIcon role={role} size="xs" />
                  <span>{role}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-[#16181D] bg-[#E8E1CF] dark:bg-[#14171E] px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => onZoomToBuilding(marker)}
            className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-[4px] border-2 border-[#16181D] bg-surface px-3 py-2 font-display text-xs uppercase tracking-wider text-zinc-100 shadow-[2px_2px_0_#16181D] hover:border-[#D97712]"
          >
            <ZoomIn className="h-3.5 w-3.5 text-[#D97712]" />
            Zoom Building
          </button>
          <button
            type="button"
            onClick={() => onPlanHeist(marker)}
            disabled={marker.status === "locked"}
            className="btn-press flex flex-1 items-center justify-center gap-1.5 rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] px-3 py-2 font-display text-xs uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#16181D] hover:bg-[#F59E0B] disabled:opacity-50"
            data-testid={`heist-map-plan-cta-${marker.heist.id}`}
          >
            {isReady ? "Claim Payout" : isRunning ? "Track Heist" : isPossible ? "Plan Heist" : marker.status === "locked" ? `Ch. ${marker.unlockChapter}` : "Open Heists"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
