import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, BedDouble, Check, Crosshair, Crown, Gift, Heart, Layers, Maximize2, Minimize2, Scan, Sparkles, Star, Tag, Users, Utensils } from "lucide-react";
import {
  CompoundCameraControls,
  CompoundDock,
  CompoundDockButton,
  CompoundIconButton,
  CompoundInspectCard,
  CompoundToolbarGroup,
} from "./CompoundHudKit";
import { toast } from "../../lib/toastGate";
import { useGame } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { big, cedi, dur } from "../../lib/fmt";
import type { RoomId } from "../../types/compoundHQ";
import { Portrait } from "../game/v9";
import BottomSheet from "../game/BottomSheet";
import { WorldPinAnchor } from "../three/MapPinGlyph";
import { EmpireDioramaCanvas, type SimsWallMode } from "./EmpireBuilding3DKit";
import {DEFAULT_ISO_PITCH, DEFAULT_ISO_YAW, type HQCameraState,} from "./CompoundHQScene3D";
import ConfidanteSuiteScene3D, {type ConfidanteLabelRefs, type LiveConfidanteTrack,} from "./ConfidanteSuiteScene3D";
import {getConfidanteAvatarProfile, getConfidanteSuiteLayout,} from "./confidanteSuiteData";
const GirlfriendDossier = lazy(() => import("../../pages/tabs/more/Girlfriend"));
export interface ConfidanteSuiteViewProps {
  initialGirlfriendId?: string | null;
  siteKey?: string | null;
  onClose?: () => void;
  embedded?: boolean;
}
function SuiteRoomIcon({ id, accent }: { id: RoomId; accent: string }) {
  const iconProps = {className: "h-[15px] w-[15px] shrink-0 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.85)]", strokeWidth: 2.25, fill: accent, fillOpacity: 0.24,};
  if (id === "bunk_quarters") return <BedDouble {...iconProps} />;
  if (id === "jollof_kitchen") return <Utensils {...iconProps} />;
  if (id === "front_ops") return <Sparkles {...iconProps} />;
  return <Heart {...iconProps} />;
}
export default function ConfidanteSuiteView({initialGirlfriendId = null, siteKey = null, onClose, embedded = true,}: ConfidanteSuiteViewProps) {
  const player = useGame((s) => s.player);
  const derived = useGame((s) => s.derived);
  const config = useGame((s) => s.config);
  const act = useGame((s) => s.act);
  const mapHour = useGame((s) => s.mapHour);
  const mapWeather = useGame((s) => s.mapWeather);
  useNow(2000);
  const girlfriendsList = config?.girlfriends || [];
  const resolvedInitialId =
    initialGirlfriendId || (String(siteKey || "").startsWith("confidante_") ? String(siteKey).slice("confidante_".length) : null) || player?.girlfriend?.active_id || girlfriendsList[0]?.id || "akosua";
  const [girlfriendId, setGirlfriendId] = useState<string>(resolvedInitialId);
  const [isFS, setIsFS] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<"dossier" | "switcher" | null>(null);
  useEffect(() => {if (resolvedInitialId) setGirlfriendId(resolvedInitialId);}, [resolvedInitialId]);
  const gf = useMemo(() => girlfriendsList.find((g: any) => g.id === girlfriendId) || girlfriendsList[0], [girlfriendsList, girlfriendId]);
  const gfId = gf?.id || girlfriendId;
  const profile = useMemo(() => getConfidanteAvatarProfile(gfId, gf?.name, gf?.title), [gfId, gf?.name, gf?.title]);
  const layout = useMemo(() => getConfidanteSuiteLayout(gfId), [gfId]);
  const girlfriendState = player?.girlfriend || { active_id: null, companions: {} };
  const activeId = girlfriendState.active_id;
  const comp = girlfriendState.companions?.[gfId] || {status: "courting", impress_score: 0, happiness: 50,};
  const isDating = comp.status === "dating";
  const isActive = activeId === gfId;
  const isImpressiveDone = (comp.impress_score || 0) >= 100;
  const isHappy = (comp.happiness ?? 50) >= 70;
  const gfCourtLeft = derived?.cooldowns?.gf_court_left_by?.[gfId] || 0;
  const isCourtingCd = gfCourtLeft > 0;
  const canAffordCourt = gf ? big(player?.dirty || 0) >= big(gf.courtCost) : false;
  const canAffordGift = gf ? big(player?.dirty || 0) >= big(gf.giftCost) : false;
  const canAffordDate = gf ? big(player?.dirty || 0) >= big(gf.dateCost) : false;
  const [selectedConfidante, setSelectedConfidante] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<RoomId | null>(null);
  const [followMode, setFollowMode] = useState(false);
  const [wallMode, setWallMode] = useState<SimsWallMode>("see_through");
  const [showLabels, setShowLabels] = useState(false);
  const followRef = useRef(false);
  followRef.current = followMode;
  const labelRefs = useRef<ConfidanteLabelRefs>({ rooms: {}, confidante: null });
  const livePosMapRef = useRef<Map<string, LiveConfidanteTrack>>(new Map());
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const suiteCx = (layout.bounds.minX + layout.bounds.maxX) * 0.5;
  const suiteCz = (layout.bounds.minZ + layout.bounds.maxZ) * 0.5;
  const defaultZoom = layout.roomCount === 1 ? 1.32 : 1.42;
  const camRef = useRef<HQCameraState>({x: suiteCx, y: suiteCz, zoom: defaultZoom, yaw: DEFAULT_ISO_YAW, pitch: DEFAULT_ISO_PITCH,});
  const dragRef = useRef({active: false, mode: "pan" as "pan" | "orbit", startX: 0, startY: 0, camX: suiteCx, camY: suiteCz, camYaw: DEFAULT_ISO_YAW, camPitch: DEFAULT_ISO_PITCH, moved: false,});
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{active: boolean; dist: number; zoom: number; camX: number; camY: number;} | null>(null);
  const wasDragRef = useRef(false);
  const clampCamera = useCallback(
    (x: number, y: number, zoom: number, yaw?: number, pitch?: number): HQCameraState => {
      const clampedZoom = Math.max(0.75, Math.min(3.0, zoom));
      const cx = Math.max(-9, Math.min(9, x));
      const cz = Math.max(-6, Math.min(6, y));
      const curYaw = yaw !== undefined ? yaw : camRef.current.yaw;
      const curPitch = pitch !== undefined ? pitch : camRef.current.pitch;
      const clampedPitch = Math.max(0.36, Math.min(0.96, curPitch));
      return { x: cx, y: cz, zoom: clampedZoom, yaw: curYaw, pitch: clampedPitch };
    },
    []
  );
  const clampCameraRef = useRef(clampCamera);
  clampCameraRef.current = clampCamera;
  const fitSuite = useCallback(() => {camRef.current = clampCamera(suiteCx, suiteCz, defaultZoom, DEFAULT_ISO_YAW, DEFAULT_ISO_PITCH); setFollowMode(false);}, [clampCamera, suiteCx, suiteCz, defaultZoom]);
  const rotateIso = useCallback((deltaRad: number) => {camRef.current = clampCamera(camRef.current.x, camRef.current.y, camRef.current.zoom, camRef.current.yaw + deltaRad, camRef.current.pitch);}, [clampCamera]);
  const zoomBy = useCallback((factor: number) => {camRef.current = clampCamera(camRef.current.x, camRef.current.y, camRef.current.zoom * factor);}, [clampCamera]);
  useEffect(() => {
    setSelectedConfidante(false);
    setSelectedRoomId(null);
    setFollowMode(false);
    fitSuite();
  }, [gfId, fitSuite]);
  useEffect(() => {
    if (embedded && !isFS) return;
    const onKey = (e: KeyboardEvent) => {if (e.key === "Escape") {e.stopImmediatePropagation(); if (activeDrawer) {setActiveDrawer(null);} else if (isFS) {setIsFS(false);} else if (onClose) {onClose();}}};
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [embedded, isFS, activeDrawer, onClose]);
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchRef.current = {active: true, dist: Math.max(12, dist), zoom: camRef.current.zoom, camX: camRef.current.x, camY: camRef.current.y,};
      dragRef.current.active = false;
      wasDragRef.current = true;
      return;
    }
    wasDragRef.current = false;
    const isOrbit = e.button === 2 || e.shiftKey;
    dragRef.current = {
      active: true,
      mode: isOrbit ? "orbit" : "pan",
      startX: e.clientX,
      startY: e.clientY,
      camX: camRef.current.x,
      camY: camRef.current.y,
      camYaw: camRef.current.yaw,
      camPitch: camRef.current.pitch,
      moved: false,
    };
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(e.pointerId)) {pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });}
    if (pinchRef.current?.active && pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const scale = dist / pinchRef.current.dist;
      camRef.current = clampCamera(pinchRef.current.camX, pinchRef.current.camY, pinchRef.current.zoom * scale);
      return;
    }
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 5) {
      d.moved = true;
      wasDragRef.current = true;
      setFollowMode(false);
    }
    if (!d.moved) return;
    if (d.mode === "orbit") {camRef.current = clampCamera(camRef.current.x, camRef.current.y, camRef.current.zoom, d.camYaw - dx * 0.008, d.camPitch + dy * 0.006);} else {
      const speed = 0.024 / Math.max(0.7, camRef.current.zoom);
      const yaw = camRef.current.yaw;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const wx = d.camX - (dx * cosY + dy * sinY) * speed;
      const wz = d.camY - (-dx * sinY + dy * cosY) * speed;
      camRef.current = clampCamera(wx, wz, camRef.current.zoom);
    }
  };
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    dragRef.current.active = false;
  };
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {zoomBy(e.deltaY < 0 ? 1.1 : 0.91);};
  const handleSelectConfidante = useCallback(() => {
    setSelectedRoomId(null);
    setSelectedConfidante((prev) => !prev);
    const lp = livePosMapRef.current.get(profile.id);
    if (lp) {camRef.current = clampCameraRef.current(lp.x, lp.z, Math.max(1.55, camRef.current.zoom));}
  }, [profile.id]);
  const handleSelectRoom = useCallback(
    (id: RoomId) => {
      setSelectedConfidante(false);
      setFollowMode(false);
      setSelectedRoomId((prev) => (prev === id ? null : id));
      const r = layout.rooms.find((rm) => rm.id === id);
      if (r) {camRef.current = clampCameraRef.current((r.x1 + r.x2) * 0.5, (r.z1 + r.z2) * 0.5, Math.max(1.5, camRef.current.zoom));}
    },
    [layout.rooms]
  );
  const handleCourt = () => {if (!gf) return; act("gf_court", { id: gf.id }, {onResult: (r: any) => {toast.success(`Courtship effort successful! Impression score is now ${r?.impress_score}%.`);},});};
  const handleCommit = () => {if (!gf) return; act("gf_commit", { id: gf.id }, {onResult: () => {toast.success("She said YES! Official girlfriend unlocked.");},});};
  const handleGift = () => {if (!gf) return; act("gf_gift", { id: gf.id }, {onResult: (r: any) => {toast.success(`Sent luxury gift! Happiness is now ${r?.happiness}%.`);},});};
  const handleDate = () => {if (!gf) return; act("gf_date", { id: gf.id }, {onResult: (r: any) => {toast.success(`Romantic date successful! Happiness is now ${r?.happiness}%.`);},});};
  const handleToggleActive = () => {
    if (!gf) return;
    act("gf_select", { id: isActive ? null : gf.id }, {onResult: (r: any) => {toast.success(r?.active_id ? `Active girlfriend set to ${gf.name}!` : "Deactivated active partner.");},});
  };
  const selectedRoom = selectedRoomId ? layout.rooms.find((r) => r.id === selectedRoomId) || null : null;
  const liveTrack = livePosMapRef.current.get(profile.id) || null;
  const isFullscreenOverlay = !embedded || isFS;
  const viewportBody = (
    <div
      className={
        isFullscreenOverlay
          ? "fixed inset-0 z-[72] flex flex-col overflow-hidden bg-[#1A1C26] text-zinc-100 select-none"
          : "relative flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden bg-[#1A1C26] text-zinc-100 select-none"
      }
      data-testid={`confidante-suite-view-${gfId}`}
    >
      <div
        ref={wrapRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className="relative flex-1 min-h-0 w-full h-full overflow-hidden cursor-grab touch-none active:cursor-grabbing"
      >
        <EmpireDioramaCanvas camera={{ fov: 24, near: 0.5, far: 240, position: [18, 18, 18] }} className="h-full w-full" >
          <ConfidanteSuiteScene3D
            profile={profile}
            layout={layout}
            isHappy={isHappy}
            mapHour={mapHour}
            mapWeather={mapWeather}
            camRef={camRef}
            clampCameraRef={clampCameraRef}
            followRef={followRef}
            wasDragRef={wasDragRef}
            labelRefs={labelRefs}
            livePosMapRef={livePosMapRef}
            wallMode={wallMode}
            selectedConfidante={selectedConfidante}
            selectedRoomId={selectedRoomId}
            onSelectConfidante={handleSelectConfidante}
            onSelectRoom={handleSelectRoom}
          />
        </EmpireDioramaCanvas>
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
          <button
            ref={(el) => {labelRefs.current.confidante = el;}}
            type="button"
            title={`${profile.name} · ${profile.title}`}
            aria-label={`${profile.name} (${profile.title})`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {e.stopPropagation(); handleSelectConfidante();}}
            style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
            className="group absolute left-0 top-0 z-10 flex flex-col items-center cursor-pointer focus:outline-none"
          >
            <div
              className={`comic-dark relative flex items-center justify-center rounded-[11px] border transition-transform duration-150 ${
                showLabels || selectedConfidante ? "gap-1.5 p-[2.5px] pr-2.5" : "p-[2.5px]"
              } ${selectedConfidante ? "scale-105" : "group-hover:scale-110 group-active:scale-95"}`}
              style={{
                background: "linear-gradient(180deg, rgba(236, 72, 153, 0.34) 0%, rgba(18, 10, 18, 0.90) 100%)",
                borderWidth: "2.5px",
                borderColor: selectedConfidante ? "#FACC15" : profile.accentColor,
                color: selectedConfidante ? "#FACC15" : "#FDF2F8",
                boxShadow: selectedConfidante
                  ? "inset 0 1px 0 rgba(255,255,255,0.22), 0 0 16px rgba(250,204,21,0.52), 0 4px 12px rgba(0,0,0,0.52)"
                  : `inset 0 1px 0 rgba(255,255,255,0.16), 0 0 12px ${profile.accentColor}55, 0 4px 11px rgba(0,0,0,0.50)`,
              }}
            >
              {(isActive || isDating) && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-[5px] -right-[5px] flex h-[14px] w-[14px] items-center justify-center rounded-full border border-[#0B0F17] ${
                    isActive ? "bg-amber-400 text-[#11141B]" : "bg-pink-500 text-white"
                  }`}
                >
                  {isActive ? (<Crown className="h-2.5 w-2.5" strokeWidth={2.75} />) : (<Heart className="h-2.5 w-2.5 fill-current" strokeWidth={2.5} />)}
                </span>
              )}
              <Portrait look={profile.look} gender={profile.gender} size={showLabels || selectedConfidante ? 22 : 28} className="!rounded-[7px] !border-0 !shadow-none !bg-[#141821]" />
              {(showLabels || selectedConfidante) && (<span className="font-display text-[9.5px] font-bold tracking-[0.02em] text-[#FDF2F8] whitespace-nowrap leading-none"> {profile.name} </span>)}
            </div>
            <WorldPinAnchor accent={profile.accentColor} isSelected={selectedConfidante} />
          </button>
        </div>
        <div
          className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-center justify-between gap-2"
          style={
            isFullscreenOverlay
              ? {
                  top: "calc(0.625rem + env(safe-area-inset-top, 0px))",
                  left: "calc(0.625rem + env(safe-area-inset-left, 0px))",
                  right: "calc(0.625rem + env(safe-area-inset-right, 0px))",
                }
              : undefined
          }
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div>
            {!embedded && onClose && (
              <CompoundToolbarGroup>
                <CompoundIconButton onClick={onClose} title="Back" ariaLabel="Close Confidante Suite" tone="pink">
                  <ArrowLeft className="h-3.5 w-3.5" />
                </CompoundIconButton>
              </CompoundToolbarGroup>
            )}
          </div>
          <CompoundToolbarGroup>
            <CompoundIconButton
              onClick={() => setWallMode((prev) => (prev === "see_through" ? "cutaway" : prev === "cutaway" ? "full" : "see_through"))}
              title={`Wall View: ${wallMode === "see_through" ? "See-Through" : wallMode === "cutaway" ? "Cutaway" : "Full Walls"}`}
              ariaLabel="Toggle Wall Mode"
              active={wallMode !== "full"}
              tone={wallMode === "see_through" ? "teal" : "amber"}
            >
              <Layers className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => setShowLabels((v) => !v)}
              title={showLabels ? "Hide Pin Labels" : "Show Pin Labels"}
              active={showLabels}
              tone="pink"
            >
              <Tag className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton onClick={fitSuite} title="Reset Camera" tone="pink">
              <Scan className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => setFollowMode((f) => !f)}
              title={followMode ? "Stop Following" : `Follow ${profile.name}`}
              ariaLabel="Follow Confidante"
              active={followMode}
              tone="pink"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </CompoundIconButton>
            {embedded && (
              <CompoundIconButton
                onClick={() => setIsFS((f) => !f)}
                title={isFS ? "Exit Fullscreen" : "Fullscreen"}
                active={isFS}
                tone="pink"
              >
                {isFS ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </CompoundIconButton>
            )}
          </CompoundToolbarGroup>
        </div>

        <CompoundCameraControls
          onZoomIn={() => zoomBy(1.16)}
          onZoomOut={() => zoomBy(0.86)}
          onRotate={() => rotateIso(Math.PI / 4)}
          tone="pink"
          className={`absolute right-2.5 z-20 ${selectedConfidante || selectedRoom ? "bottom-[122px]" : "bottom-[66px]"}`}
          style={
            isFullscreenOverlay
              ? {
                  bottom:
                    selectedConfidante || selectedRoom
                      ? "calc(7.6rem + env(safe-area-inset-bottom, 0px))"
                      : "calc(4.15rem + env(safe-area-inset-bottom, 0px))",
                  right: "calc(0.625rem + env(safe-area-inset-right, 0px))",
                }
              : undefined
          }
        />

        <div
          className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 flex flex-col items-center gap-1.5"
          style={isFullscreenOverlay ? { bottom: "calc(0.625rem + env(safe-area-inset-bottom, 0px))" } : undefined}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {selectedConfidante && gf && (
            <CompoundInspectCard
              borderClass="border-pink-500/50"
              onClose={() => setSelectedConfidante(false)}
              header={
                <div className="flex items-center gap-2.5 min-w-0">
                  <Portrait look={profile.look} gender={profile.gender} size={38} className="!rounded-[8px] !border-pink-400/75 !bg-[#151923] shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="font-display text-[13px] font-bold uppercase text-pink-100 truncate">{profile.name}</span>
                      <span className="rounded border border-pink-500/40 bg-pink-500/15 px-1 font-mono text-[9px] font-bold text-pink-300 shrink-0">
                        {layout.roomCount}R
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-pink-200/80 truncate mt-0.5" title={gf.perkDesc}>
                      {isDating ? `♥ ${comp.happiness ?? 50}%` : `★ ${comp.impress_score || 0}%`}
                    </div>
                  </div>
                </div>
              }
              actions={
                !isDating ? (
                  <>
                    <CompoundDockButton
                      disabled={!canAffordCourt || isImpressiveDone || isCourtingCd}
                      onClick={handleCourt}
                      title={`Impress (${cedi(gf.courtCost)})`}
                      variant="subtle"
                      tone="amber"
                      className="flex-1"
                    >
                      <Star className="h-3.5 w-3.5" />
                      <span className="tabular-nums">{isCourtingCd ? dur(gfCourtLeft) : cedi(gf.courtCost)}</span>
                    </CompoundDockButton>
                    <CompoundDockButton
                      disabled={!isImpressiveDone}
                      onClick={handleCommit}
                      title="Ask Official"
                      variant="primary"
                      tone="pink"
                      className="flex-1"
                    >
                      <Heart className="h-3.5 w-3.5" />
                      <span className="tabular-nums">{comp.impress_score || 0}%</span>
                    </CompoundDockButton>
                  </>
                ) : (
                  <>
                    <CompoundDockButton disabled={!canAffordGift} onClick={handleGift} title={`Gift (${cedi(gf.giftCost)})`} variant="subtle" tone="amber" className="flex-1">
                      <Gift className="h-3.5 w-3.5" />
                      <span className="tabular-nums">{cedi(gf.giftCost)}</span>
                    </CompoundDockButton>
                    <CompoundDockButton disabled={!canAffordDate} onClick={handleDate} title={`VIP Date (${cedi(gf.dateCost)})`} variant="primary" tone="pink" className="flex-1">
                      <Heart className="h-3.5 w-3.5" />
                      <span className="tabular-nums">{cedi(gf.dateCost)}</span>
                    </CompoundDockButton>
                    <CompoundDockButton
                      onClick={handleToggleActive}
                      title={isActive ? "Active" : "Set Active"}
                      ariaLabel={isActive ? "Active" : "Set Active"}
                      variant="subtle"
                      tone={isActive ? "amber" : "neutral"}
                      iconOnly
                    >
                      {isActive ? <Check className="h-3.5 w-3.5" /> : <Crown className="h-3.5 w-3.5" />}
                    </CompoundDockButton>
                  </>
                )
              }
            />
          )}

          {selectedRoom && !selectedConfidante && (
            <CompoundInspectCard
              borderClass="border-pink-400/40"
              onClose={() => setSelectedRoomId(null)}
              closeLabel="Close Room Info"
              header={
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <SuiteRoomIcon id={selectedRoom.id} accent={profile.accentColor} />
                    <span className="font-display text-[13px] font-bold uppercase text-white truncate">{selectedRoom.shortLabel}</span>
                    <span className="rounded border border-pink-400/35 bg-pink-500/15 px-1 font-mono text-[9px] text-pink-300 shrink-0">{layout.roomCount}R</span>
                  </div>
                  <CompoundDockButton onClick={() => setActiveDrawer("dossier")} title="Dossier" ariaLabel="Dossier" variant="subtle" tone="pink" iconOnly>
                    <Heart className="h-3.5 w-3.5" />
                  </CompoundDockButton>
                </div>
              }
            />
          )}

          {!selectedConfidante && !selectedRoom && gf && (
            <CompoundDock accentColor={profile.accentColor} testId="confidante-romance-dock">
              <button type="button" onClick={() => setActiveDrawer("dossier")} className="min-w-0 flex-1 text-left space-y-1">
                <div className="flex items-center gap-1.5 text-[10.5px] font-mono tabular-nums truncate">
                  {isActive ? <Crown className="h-3 w-3 text-amber-400 shrink-0" /> : isDating ? <Heart className="h-3 w-3 text-pink-400 shrink-0" /> : <Star className="h-3 w-3 text-amber-300 shrink-0" />}
                  <span className={isDating ? (isHappy ? "text-emerald-400 font-bold" : "text-amber-300 font-bold") : "text-amber-300 font-bold"}>
                    {isDating ? `${comp.happiness ?? 50}%` : `${comp.impress_score || 0}%`}
                  </span>
                  <span className="text-zinc-400 truncate">{profile.name}</span>
                </div>
                <div className="relative h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(4, isDating ? comp.happiness ?? 50 : comp.impress_score || 0))}%`,
                      background: isDating
                        ? isHappy ? "linear-gradient(90deg, #10B981, #34D399)" : "linear-gradient(90deg, #F59E0B, #FBBF24)"
                        : isImpressiveDone ? "linear-gradient(90deg, #EC4899, #F472B6)" : "linear-gradient(90deg, #F59E0B, #EC4899)",
                    }}
                  />
                  {isDating && <div className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] bg-white/75" style={{ left: "70%" }} />}
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <CompoundDockButton
                  onClick={() => setActiveDrawer("switcher")}
                  title="Switch Confidante"
                  ariaLabel="Switch Confidante"
                  variant="ghost"
                >
                  <Users className="h-3.5 w-3.5 text-pink-300" />
                  <span className="font-mono tabular-nums text-pink-200">{girlfriendsList.length}</span>
                </CompoundDockButton>
                {!isDating ? (
                  isImpressiveDone ? (
                    <CompoundDockButton onClick={handleCommit} title="Ask Official" ariaLabel="Ask Official" testId="confidante-commit-btn" variant="primary" tone="pink" iconOnly>
                      <Heart className="h-3.5 w-3.5 shrink-0" />
                    </CompoundDockButton>
                  ) : (
                    <CompoundDockButton
                      disabled={!canAffordCourt || isCourtingCd}
                      onClick={handleCourt}
                      title={`Impress (${cedi(gf.courtCost)})`}
                      testId="confidante-court-btn"
                      variant="subtle"
                      tone="amber"
                    >
                      <Star className="h-3.5 w-3.5 shrink-0" />
                      <span className="tabular-nums">{isCourtingCd ? dur(gfCourtLeft) : cedi(gf.courtCost)}</span>
                    </CompoundDockButton>
                  )
                ) : (
                  <>
                    <CompoundDockButton
                      disabled={!canAffordGift}
                      onClick={handleGift}
                      testId="confidante-gift-btn"
                      title={`Send Luxury Gift (${cedi(gf.giftCost)})`}
                      ariaLabel="Send Luxury Gift"
                      variant="subtle"
                      tone="amber"
                      iconOnly
                    >
                      <Gift className="h-3.5 w-3.5" />
                    </CompoundDockButton>
                    <CompoundDockButton
                      disabled={!canAffordDate}
                      onClick={handleDate}
                      testId="confidante-date-btn"
                      title={`VIP Date (${cedi(gf.dateCost)})`}
                      ariaLabel="VIP Date"
                      variant="primary"
                      tone="pink"
                      iconOnly
                    >
                      <Heart className="h-3.5 w-3.5 shrink-0" />
                    </CompoundDockButton>
                  </>
                )}
              </div>
            </CompoundDock>
          )}
        </div>
      </div>
      {activeDrawer === "dossier" && (
        <BottomSheet title={profile.name} kicker={`${profile.venueName} · ${layout.layoutLabel}`} onClose={() => setActiveDrawer(null)} maxH="78dvh" testid="confidante-dossier-sheet" >
          <Suspense fallback={<div className="py-10 text-center text-xs font-mono text-zinc-400">…</div>} >
            <GirlfriendDossier focusGirlfriendId={gfId} siteKey={`confidante_${gfId}`} insideSuite />
          </Suspense>
        </BottomSheet>
      )}
      {activeDrawer === "switcher" && (
        <BottomSheet title="Confidantes" kicker={`${girlfriendsList.length} VIP Partners`} onClose={() => setActiveDrawer(null)} maxH="78dvh" testid="confidante-switcher-sheet" >
          <div className="grid grid-cols-2 gap-1.5">
            {girlfriendsList.map((item: any) => {
              const pInfo = getConfidanteAvatarProfile(item.id, item.name, item.title);
              const lInfo = getConfidanteSuiteLayout(item.id);
              const cState = girlfriendState.companions?.[item.id] || {status: "courting", impress_score: 0, happiness: 50,};
              const selectedNow = item.id === gfId;
              const isOff = cState.status === "dating";
              return (
                <button
                  key={item.id}
                  type="button"
                  title={pInfo.venueName}
                  onClick={() => {setGirlfriendId(item.id); setActiveDrawer(null);}}
                  className={`btn-press flex items-center justify-between gap-2 rounded-lg border px-2 py-2 text-left transition-colors ${
                    selectedNow ? "border-pink-400/80 bg-pink-500/15 text-pink-100" : "border-white/10 bg-[#141923] text-zinc-200 hover:border-white/25"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Portrait look={pInfo.look} gender={pInfo.gender} size={32} className="!rounded-[7px] !border-pink-400/75 !bg-[#0E131B] shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 truncate">
                        <span className="font-display text-xs font-bold uppercase truncate">{pInfo.name}</span>
                        <span className="font-mono text-[9px] text-pink-300 shrink-0">{lInfo.roomCount}R</span>
                      </div>
                      <div className="font-mono text-[10px] text-zinc-400 tabular-nums">
                        {isOff ? `♥ ${cState.happiness ?? 50}%` : `★ ${cState.impress_score || 0}%`}
                      </div>
                    </div>
                  </div>
                  <Heart className={`h-3.5 w-3.5 shrink-0 ${isOff ? "text-pink-400 fill-pink-400/30" : "text-zinc-600"}`} />
                </button>
              );
            })}
          </div>
        </BottomSheet>
      )}
    </div>
  );
  if (embedded && !isFS) {return viewportBody;}
  if (typeof document === "undefined") return null;
  return createPortal(viewportBody, document.body);
}
