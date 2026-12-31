import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, BadgeAlert, Building2, Coins, Crosshair, Crown, FileText, Layers, Lock, Maximize2, Minimize2, Scale, Scan, Shield, Siren, Tag, Users } from "lucide-react";
import {
  CompoundCameraControls,
  CompoundDock,
  CompoundDockButton,
  CompoundIconButton,
  CompoundInspectCard,
  CompoundToolbarGroup,
} from "./CompoundHudKit";
import { useGame } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { cedi, dur } from "../../lib/fmt";
import { heatStars, computeBailAmounts } from "../../engine/gameEngine";
import { Portrait } from "../game/v9";
import BottomSheet from "../game/BottomSheet";
import { WorldPinAnchor } from "../three/MapPinGlyph";
import { voxelLook } from "../three/VoxelPerson";
import { EmpireDioramaCanvas, type SimsWallMode } from "./EmpireBuilding3DKit";
import {DEFAULT_ISO_PITCH, DEFAULT_ISO_YAW, type HQCameraState,} from "./CompoundHQScene3D";
import PoliceStationScene3D, {type LivePoliceTrack, type PoliceLabelRefs,} from "./PoliceStationScene3D";
import {PLAYER_HOLDING_CELL_ID, POLICE_CELLS, POLICE_CELL_IDS, POLICE_OFFICERS_13, POLICE_ROOM_BY_ID, createInitialInmateRoster, spawnRandomInmateForCell, type PoliceCellId, type PoliceInmateRecord, type PoliceSpaceId,} from "./policeStationData";
import CrimeHistoryLog from "../game/CrimeHistoryLog";
const HeatPanel = lazy(() => import("../../pages/tabs/more/HeatPanel"));
export interface PoliceStationViewProps {
  onClose: () => void;
  embedded?: boolean;
  topMost?: boolean;
}
function PoliceSpaceIcon({ id, accent }: { id: PoliceSpaceId; accent: string }) {
  const props = {className: "h-[14px] w-[14px] shrink-0 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.85)]", strokeWidth: 2.25, color: accent,};
  if (id.startsWith("cell_")) return <Lock {...props} />;
  if (id === "commissioner_office") return <Crown {...props} />;
  if (id === "charge_desk") return <Siren {...props} />;
  if (id === "armory_evidence") return <Shield {...props} />;
  if (id === "cid_detectives") return <BadgeAlert {...props} />;
  return <Building2 {...props} />;
}
export default function PoliceStationView({onClose, embedded = false, topMost = false,}: PoliceStationViewProps) {
  const player = useGame((s) => s.player);
  const derived = useGame((s) => s.derived);
  const act = useGame((s) => s.act);
  const mapHour = useGame((s) => s.mapHour);
  const mapWeather = useGame((s) => s.mapWeather);
  const now = useNow(1000);
  const heat = Math.round(player?.heat || 0);
  const stars = derived?.stars ?? heatStars(heat);
  const isPlayerArrested = Boolean(derived?.is_arrested || (player?.arrested_until || 0) > now);
  const arrestTimeLeft = Math.max(0, Math.ceil((player?.arrested_until || 0) - now));
  const cleanN = Number(player?.clean || 0);
  const dirtyN = Number(player?.dirty || 0);
  const { bailClean, bailDirty } = player ? computeBailAmounts(player) : { bailClean: 0, bailDirty: 0 };
  const lawyers = player?.inv?.lawyer || 0;
  const playerLookObj = useMemo(() => {
    const rawLook = player?.look || {
      gender: "male",
      skin: "#472a1c",
      hair: "fade",
      hair_color: "#18181b",
      build: "muscular",
      face: "square",
      nose: "broad",
      brows: "thick",
      beard: "goatee",
      glasses: "none",
      marks: "none",
      accessory: "none",
      outerwear: "none",
      stance: "relaxed",
      outfit: {top: "#c2410c", under: "#18181b", bottom: "#27272a", shoes: "#09090b", top_style: "tee", bottom_style: "pants", shoe_style: "sneakers", pattern: "plain",},
    };
    return voxelLook(rawLook);
  }, [player?.look]);
  const [cellRoster, setCellRoster] = useState<Partial<Record<PoliceCellId, PoliceInmateRecord>>>(() => createInitialInmateRoster(isPlayerArrested));
  useEffect(() => {
    if (!isPlayerArrested) return;
    setCellRoster((prev) => {
      if (!prev[PLAYER_HOLDING_CELL_ID]) return prev;
      const next = { ...prev };
      delete next[PLAYER_HOLDING_CELL_ID];
      return next;
    });
  }, [isPlayerArrested]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      setCellRoster((prev) => {
        const next: Partial<Record<PoliceCellId, PoliceInmateRecord>> = {};
        const emptyCells: PoliceCellId[] = [];
        let changed = false;
        for (const cid of POLICE_CELL_IDS) {
          if (isPlayerArrested && cid === PLAYER_HOLDING_CELL_ID) continue;
          const occ = prev[cid];
          if (occ) {const rem = occ.remainingSec - 1; if (rem > 0) {next[cid] = { ...occ, remainingSec: rem }; changed = true;} else {changed = true; emptyCells.push(cid);}} else {emptyCells.push(cid);}
        }
        const activeCount = Object.keys(next).length;
        if (emptyCells.length > 0 && (activeCount < 3 || (activeCount < 7 && Math.random() < 0.22))) {
          const targetCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
          next[targetCell] = spawnRandomInmateForCell(targetCell);
          changed = true;
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlayerArrested]);
  const crewCellInmates = useMemo(() => {
    const out: Partial< Record< PoliceCellId, PoliceInmateRecord & {isCrew?: boolean; crewId?: string; unskippable?: boolean; hp?: number; maxHp?: number;} > > = {};
    const crewArr = Array.isArray(player?.crew) ? player.crew : [];
    const used = new Set<string>();
    if (isPlayerArrested) used.add(PLAYER_HOLDING_CELL_ID);
    for (const c of crewArr) {
      if (!c) continue;
      const rec: any = (c as any).combat_recovery;
      const isLockup = rec?.status === "LOCKUP" && Boolean(c.injury || (c.injured_until && Number(c.injured_until) > now));
      if (!isLockup) continue;
      const releaseAt = Number(rec?.releaseTimestamp || c.injured_until || now);
      const remainingSec = Math.max(0, Math.ceil(releaseAt - now));
      if (remainingSec <= 0) continue;
      let targetCell = (rec?.cellId as PoliceCellId) || null;
      if (!targetCell || !POLICE_CELL_IDS.includes(targetCell) || used.has(targetCell)) {
        targetCell = POLICE_CELL_IDS.find((cid) => !used.has(cid) && cid !== PLAYER_HOLDING_CELL_ID) || POLICE_CELL_IDS.find((cid) => !used.has(cid)) || "cell_1";
      }
      used.add(targetCell);
      const rawLook = c.look || {};
      const gender: "male" | "female" = rawLook.gender === "female" ? "female" : "male";
      const maxHp = Math.max(330, Math.min(350, Number(c.max_hp || 330)));
      const hp = Math.max(0, Math.min(maxHp, Math.round(Number(c.hp ?? maxHp))));
      const inmateLook: any = {skin: rawLook.skin || "#6b3e26", hair: rawLook.hair || "#111111", hairStyle: rawLook.hairStyle || "fade", shirt: "#ea580c", pants: "#9a3412", shoes: "#111827", gender,};
      out[targetCell] = {
        id: `crew_${c.id}`,
        name: c.name || "Syndicate Operative",
        gender,
        charge: String(rec?.reason || c.injury?.src || "Police Lockup"),
        cellId: targetCell,
        sentenceSec: Math.max(remainingSec, Number(c.injury?.need || remainingSec || 1)),
        remainingSec,
        look: inmateLook,
        vLook: voxelLook(inmateLook),
        isCrew: true,
        crewId: c.id,
        unskippable: Boolean(rec?.unskippable),
        hp,
        maxHp,
      };
    }
    return out;
  }, [player?.crew, now, isPlayerArrested]);
  const effectiveCellRoster = useMemo(() => {
    const merged: Partial< Record< PoliceCellId, PoliceInmateRecord & {isCrew?: boolean; crewId?: string; unskippable?: boolean; hp?: number; maxHp?: number;} > > = { ...cellRoster };
    if (isPlayerArrested) delete merged[PLAYER_HOLDING_CELL_ID];
    for (const [cid, crewRec] of Object.entries(crewCellInmates)) {if (crewRec) merged[cid as PoliceCellId] = crewRec;}
    return merged;
  }, [cellRoster, crewCellInmates, isPlayerArrested]);
  const inmatesList = useMemo(
    () => Object.values(effectiveCellRoster).filter(Boolean) as Array<PoliceInmateRecord & { isCrew?: boolean; unskippable?: boolean; hp?: number; maxHp?: number }>,
    [effectiveCellRoster]
  );
  const [isFS, setIsFS] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<"heat" | "roster" | "history" | null>(null);
  const [rosterTab, setRosterTab] = useState<"ranks" | "cells">("ranks");
  const [selectedOfficerId, setSelectedOfficerId] = useState<string | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<PoliceSpaceId | null>(() => isPlayerArrested ? PLAYER_HOLDING_CELL_ID : null);
  const [followMode, setFollowMode] = useState(false);
  const [wallMode, setWallMode] = useState<SimsWallMode>("see_through");
  const [showLabels, setShowLabels] = useState(false);
  const followRef = useRef(false);
  followRef.current = followMode;
  const followEntityIdRef = useRef<string | null>(null);
  followEntityIdRef.current = selectedOfficerId || (isPlayerArrested ? "__player_prisoner__" : "pol_rank_13");
  const labelRefs = useRef<PoliceLabelRefs>({rooms: {}, officers: {}, inmates: {}, player: null,});
  const livePosMapRef = useRef<Map<string, LivePoliceTrack>>(new Map());
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const camRef = useRef<HQCameraState>({x: isPlayerArrested ? -6.0 : 0.0, y: isPlayerArrested ? 6.5 : 0.2, zoom: isPlayerArrested ? 1.8 : 1.35, yaw: DEFAULT_ISO_YAW, pitch: DEFAULT_ISO_PITCH,});
  const dragRef = useRef({active: false, mode: "pan" as "pan" | "orbit", startX: 0, startY: 0, camX: 0, camY: 0, camYaw: DEFAULT_ISO_YAW, camPitch: DEFAULT_ISO_PITCH, moved: false,});
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{active: boolean; dist: number; zoom: number; camX: number; camY: number;} | null>(null);
  const wasDragRef = useRef(false);
  const clampCamera = useCallback(
    (x: number, y: number, zoom: number, yaw?: number, pitch?: number): HQCameraState => {
      const clampedZoom = Math.max(0.65, Math.min(3.2, zoom));
      const cx = Math.max(-14, Math.min(14, x));
      const cz = Math.max(-11, Math.min(11, y));
      const curYaw = yaw !== undefined ? yaw : camRef.current.yaw;
      const curPitch = pitch !== undefined ? pitch : camRef.current.pitch;
      const clampedPitch = Math.max(0.36, Math.min(0.96, curPitch));
      return { x: cx, y: cz, zoom: clampedZoom, yaw: curYaw, pitch: clampedPitch };
    },
    []
  );
  const clampCameraRef = useRef(clampCamera);
  clampCameraRef.current = clampCamera;
  const fitPrecinct = useCallback(() => {camRef.current = clampCamera(0, 0.2, 1.35, DEFAULT_ISO_YAW, DEFAULT_ISO_PITCH); setFollowMode(false);}, [clampCamera]);
  const rotateIso = useCallback((deltaRad: number) => {camRef.current = clampCamera(camRef.current.x, camRef.current.y, camRef.current.zoom, camRef.current.yaw + deltaRad, camRef.current.pitch);}, [clampCamera]);
  const zoomBy = useCallback((factor: number) => {camRef.current = clampCamera(camRef.current.x, camRef.current.y, camRef.current.zoom * factor);}, [clampCamera]);
  useEffect(() => {
    if (embedded && !isFS) return;
    const onKey = (e: KeyboardEvent) => {if (e.key === "Escape") {e.stopImmediatePropagation(); if (activeDrawer) setActiveDrawer(null); else if (isFS) setIsFS(false); else onClose();}};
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
      const speed = 0.03 / Math.max(0.65, camRef.current.zoom);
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
  const handleSelectOfficer = useCallback((id: string) => {
    setSelectedRoomId(null);
    setSelectedOfficerId((prev) => (prev === id ? null : id));
    const lp = livePosMapRef.current.get(id);
    if (lp) {camRef.current = clampCameraRef.current(lp.x, lp.z, Math.max(1.65, camRef.current.zoom));}
  }, []);
  const handleSelectRoom = useCallback((id: PoliceSpaceId) => {
    setSelectedOfficerId(null);
    setFollowMode(false);
    setSelectedRoomId((prev) => (prev === id ? null : id));
    const room = POLICE_ROOM_BY_ID[id];
    if (room) {camRef.current = clampCameraRef.current((room.x1 + room.x2) * 0.5, (room.z1 + room.z2) * 0.5, Math.max(1.65, camRef.current.zoom));}
  }, []);
  const handleSelectPlayerCell = useCallback(() => {handleSelectRoom(PLAYER_HOLDING_CELL_ID);}, [handleSelectRoom]);
  const selectedOfficer = useMemo(() => POLICE_OFFICERS_13.find((o) => o.id === selectedOfficerId) || null, [selectedOfficerId]);
  const selectedOfficerLive = selectedOfficer ? livePosMapRef.current.get(selectedOfficer.id) || null : null;
  const selectedRoom = selectedRoomId ? POLICE_ROOM_BY_ID[selectedRoomId] || null : null;
  const selectedCellInmate = selectedRoom?.kind === "cell" ? effectiveCellRoster[selectedRoom.id as PoliceCellId] || null : null;
  const isFullscreenOverlay = !embedded || isFS;
  const viewportBody = (
    <div
      className={
        isFullscreenOverlay
          ? `fixed inset-0 ${topMost ? "z-[76]" : "z-[72]"} flex flex-col overflow-hidden bg-[#131820] text-zinc-100 select-none`
          : "relative flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden bg-[#131820] text-zinc-100 select-none"
      }
      data-testid="police-station-view"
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
        <EmpireDioramaCanvas camera={{ fov: 24, near: 0.5, far: 260, position: [30, 26, 30] }} className="h-full w-full" >
          <PoliceStationScene3D
            wantedStars={stars}
            inmates={inmatesList}
            isPlayerArrested={isPlayerArrested}
            playerLook={playerLookObj}
            mapHour={mapHour}
            mapWeather={mapWeather}
            camRef={camRef}
            clampCameraRef={clampCameraRef}
            followRef={followRef}
            followEntityIdRef={followEntityIdRef}
            wasDragRef={wasDragRef}
            labelRefs={labelRefs}
            livePosMapRef={livePosMapRef}
            wallMode={wallMode}
            selectedOfficerId={selectedOfficerId}
            selectedRoomId={selectedRoomId}
            onSelectOfficer={handleSelectOfficer}
            onSelectRoom={handleSelectRoom}
            onSelectPlayerCell={handleSelectPlayerCell}
          />
        </EmpireDioramaCanvas>
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
          {POLICE_OFFICERS_13.map((off) => {
            const isSelected = selectedOfficerId === off.id;
            const expanded = showLabels || isSelected;
            const borderCol = isSelected ? "#FACC15" : off.isChief ? "#38BDF8" : "#60A5FA";
            return (
              <button
                key={`pol_off_${off.id}`}
                ref={(el) => {labelRefs.current.officers[off.id] = el;}}
                type="button"
                title={`Rank ${off.rankNumber}: ${off.name}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {e.stopPropagation(); handleSelectOfficer(off.id);}}
                style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
                className="group absolute left-0 top-0 z-10 flex flex-col items-center cursor-pointer focus:outline-none"
              >
                <div
                  className={`comic-dark relative flex items-center justify-center rounded-[10px] border transition-transform duration-150 ${
                    expanded ? "gap-1 p-[2px] pr-2" : "p-[2px]"
                  } ${isSelected ? "scale-105" : "group-hover:scale-110"}`}
                  style={{
                    background: off.isChief ? "linear-gradient(180deg, rgba(37, 99, 235, 0.42) 0%, rgba(12, 16, 26, 0.92) 100%)" : "linear-gradient(180deg, rgba(30, 58, 138, 0.32) 0%, rgba(14, 18, 28, 0.90) 100%)",
                    borderWidth: off.isChief ? "2.5px" : "1.5px",
                    borderColor: borderCol,
                  }}
                >
                  {(showLabels || isSelected || off.isChief) && (
                    <span className="pointer-events-none absolute -top-[5px] -right-[5px] flex h-[13px] min-w-[13px] items-center justify-center rounded-full border border-[#0B0F17] bg-sky-400 px-0.5 font-mono text-[7.5px] font-black text-[#09101A]">
                      {off.rankNumber}
                    </span>
                  )}
                  <Portrait look={off.look} gender={off.gender} size={expanded ? 20 : 21} className="!rounded-[6px] !border-0 !shadow-none !bg-[#141821]" />
                  {expanded && (<span className="font-display text-[9px] font-bold tracking-[0.02em] text-[#F6F5F0] whitespace-nowrap leading-none"> {off.isChief ? "IGP Baffour" : off.name.split(" ")[0]} </span>)}
                </div>
                <WorldPinAnchor accent={borderCol} isSelected={isSelected} />
              </button>
            );
          })}
          {inmatesList.map((inm) => (
            <button
              key={`pol_inm_${inm.id}`}
              ref={(el) => {labelRefs.current.inmates[inm.id] = el;}}
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {e.stopPropagation(); handleSelectRoom(inm.cellId);}}
              style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
              className="group absolute left-0 top-0 z-10 flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <div
                className={`comic-dark flex items-center gap-1 rounded-[9px] border p-[2px] pr-1.5 ${
                  inm.isCrew ? "border-rose-400 bg-[#260E12]/95 shadow-[0_0_12px_rgba(244,63,94,0.45)]" : "border-orange-500/80 bg-[#1B120D]/90"
                }`}
              >
                <Portrait look={inm.look} gender={inm.gender} size={18} className="!rounded-[5px] !border-0 !shadow-none !bg-[#141821]" />
                <span className={`font-mono text-[8.5px] font-bold whitespace-nowrap leading-none ${inm.isCrew ? "text-rose-200" : "text-orange-200"}`} >
                  {inm.isCrew ? `${inm.name.split(" ")[0]} · ${dur(inm.remainingSec)}` : `${inm.remainingSec}s`}
                </span>
              </div>
              <WorldPinAnchor accent={inm.isCrew ? "#F43F5E" : "#F97316"} isSelected={Boolean(inm.isCrew)} />
            </button>
          ))}
          {isPlayerArrested && (
            <button
              ref={(el) => {labelRefs.current.player = el;}}
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {e.stopPropagation(); handleSelectPlayerCell();}}
              style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
              className="group absolute left-0 top-0 z-20 flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <div className="comic-dark flex items-center gap-1.5 rounded-[10px] border-2 border-red-500 bg-[#260E12]/95 px-2 py-1 shadow-[0_0_16px_rgba(239,68,68,0.55)]">
                <Lock className="h-3 w-3 text-red-400" />
                <span className="font-display text-[9.5px] font-black uppercase text-red-100 whitespace-nowrap">YOU (CELL 3) · {dur(arrestTimeLeft)}</span>
              </div>
              <WorldPinAnchor accent="#EF4444" isSelected />
            </button>
          )}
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
            {(!embedded || topMost) && (
              <CompoundToolbarGroup>
                <CompoundIconButton onClick={onClose} title="Back" ariaLabel="Close Police Station" tone="sky">
                  <ArrowLeft className="h-3.5 w-3.5" />
                </CompoundIconButton>
              </CompoundToolbarGroup>
            )}
          </div>
          <CompoundToolbarGroup>
            <CompoundIconButton
              onClick={() => setWallMode((prev) => (prev === "see_through" ? "cutaway" : prev === "cutaway" ? "full" : "see_through"))}
              title="Toggle Wall Mode"
              active={wallMode !== "full"}
              tone={wallMode === "see_through" ? "teal" : "amber"}
            >
              <Layers className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => setShowLabels((v) => !v)}
              title={showLabels ? "Hide Labels" : "Show All Labels"}
              active={showLabels}
              tone="amber"
            >
              <Tag className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton onClick={fitPrecinct} title="Reset Camera" tone="sky">
              <Scan className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => setFollowMode((f) => !f)}
              title="Follow Officer / Cell"
              active={followMode}
              tone="sky"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </CompoundIconButton>
            {embedded && !topMost && (
              <CompoundIconButton
                onClick={() => setIsFS((f) => !f)}
                title={isFS ? "Exit Fullscreen" : "Fullscreen"}
                active={isFS}
                tone="sky"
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
          tone="sky"
          className={`absolute right-2.5 z-20 ${selectedOfficer || selectedRoom ? "bottom-[122px]" : "bottom-[66px]"}`}
          style={
            isFullscreenOverlay
              ? {
                  bottom:
                    selectedOfficer || selectedRoom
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
          {selectedOfficer && (
            <CompoundInspectCard
              borderClass="border-sky-500/50"
              onClose={() => {
                setSelectedOfficerId(null);
                setFollowMode(false);
              }}
              header={
                <div className="flex items-center gap-2.5 min-w-0">
                  <Portrait look={selectedOfficer.look} gender={selectedOfficer.gender} size={40} className="!rounded-[8px] !border-sky-500/75 !bg-[#151923] shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="font-display text-[13px] font-bold uppercase text-white truncate">{selectedOfficer.name}</span>
                      <span className="font-mono text-[10px] font-semibold text-sky-300 shrink-0 tabular-nums">
                        · Rank {selectedOfficer.rankNumber}/13
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                      {selectedOfficer.rankTitle} · {selectedOfficer.division}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-400 truncate mt-0.5 tabular-nums">
                      <span className="text-rose-400 font-bold">PWR {selectedOfficer.powerRating}</span>
                      <span className="text-zinc-600"> · </span>
                      <span className="text-amber-300">{selectedOfficerLive?.areaLabel || POLICE_ROOM_BY_ID[selectedOfficer.homeRoom]?.shortLabel}</span>
                    </div>
                  </div>
                </div>
              }
            />
          )}

          {selectedRoom && !selectedOfficer && (
            <CompoundInspectCard
              onClose={() => setSelectedRoomId(null)}
              header={
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 truncate">
                    <PoliceSpaceIcon id={selectedRoom.id} accent={selectedRoom.accentColor} />
                    <span className="font-display text-[13px] font-bold uppercase text-white">{selectedRoom.shortLabel}</span>
                    {isPlayerArrested && selectedRoom.id === PLAYER_HOLDING_CELL_ID && (
                      <span className="font-mono text-[10px] font-bold uppercase text-rose-300 shrink-0">· Your Holding Cell</span>
                    )}
                  </div>
                  <div className="mt-1 text-[10.5px] font-mono text-zinc-300 tabular-nums">
                    {isPlayerArrested && selectedRoom.id === PLAYER_HOLDING_CELL_ID ? (
                      <span className="text-rose-300 font-bold">Sentence Remaining: {dur(arrestTimeLeft)} · Post Bail below or wait for release.</span>
                    ) : selectedRoom.kind === "cell" ? (
                      selectedCellInmate ? (
                        selectedCellInmate.isCrew ? (
                          <span className="text-rose-300">
                            Crew Detainee: <b>{selectedCellInmate.name}</b> ({selectedCellInmate.charge}) · Releases in{" "}
                            <b>{dur(selectedCellInmate.remainingSec)}</b>
                            {selectedCellInmate.unskippable ? " · Unskippable Timer" : ""} · HP{" "}
                            <b>{selectedCellInmate.hp}/{selectedCellInmate.maxHp}</b> (Clinic/Tonic heals after release)
                          </span>
                        ) : (
                          <span className="text-amber-300">
                            Inmate: <b>{selectedCellInmate.name}</b> ({selectedCellInmate.charge}) · Releases in{" "}
                            <b>{selectedCellInmate.remainingSec}s</b>
                          </span>
                        )
                      ) : (
                        <span className="text-zinc-400">Cell Empty · Awaiting next street booking</span>
                      )
                    ) : (
                      <span className="text-sky-300">Active Police Precinct Operations Room</span>
                    )}
                  </div>
                </div>
              }
            />
          )}

          {!selectedOfficer && !selectedRoom && (
            <CompoundDock accentGradient="bg-gradient-to-r from-sky-500 via-blue-600 to-rose-500">
              <button
                type="button"
                onClick={() => {
                  setRosterTab("ranks");
                  setActiveDrawer("roster");
                }}
                className="min-w-0 flex-1 text-left space-y-1"
              >
                <div className="flex items-center gap-1.5 text-[10.5px] font-mono tabular-nums truncate">
                  <span className="text-amber-300 font-bold">{stars}★</span>
                  <span className="text-zinc-600">·</span>
                  <span className="text-zinc-200 font-bold">Heat {heat}/100</span>
                  {isPlayerArrested && (
                    <>
                      <span className="text-zinc-600">·</span>
                      <span className="text-rose-400 font-bold">{dur(arrestTimeLeft)}</span>
                    </>
                  )}
                </div>
                <div className="h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(4, heat))}%`,
                      backgroundColor: heat >= 70 ? "#F43F5E" : heat >= 35 ? "#F59E0B" : "#38BDF8",
                    }}
                  />
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <CompoundDockButton
                  onClick={() => setActiveDrawer("history")}
                  title="Crime History"
                  ariaLabel="Crime History"
                  testId="police-crime-history-btn"
                  variant="ghost"
                >
                  <FileText className="h-3.5 w-3.5 text-amber-300" />
                  <span className="font-mono tabular-nums text-amber-200">{(player?.heat_log || []).length}</span>
                </CompoundDockButton>
                <CompoundDockButton
                  onClick={() => {
                    setRosterTab("cells");
                    setActiveDrawer("roster");
                  }}
                  title="Ranks & Holding Cells"
                  ariaLabel="Ranks & Holding Cells"
                  variant="ghost"
                >
                  <Users className="h-3.5 w-3.5 text-sky-300" />
                  <span className="font-mono tabular-nums text-sky-200">{inmatesList.length + (isPlayerArrested ? 1 : 0)}</span>
                </CompoundDockButton>
                {isPlayerArrested ? (
                  lawyers > 0 ? (
                    <CompoundDockButton onClick={() => act("post_bail", { method: "lawyer" })} variant="primary" tone="sky">
                      <Scale className="h-3.5 w-3.5" />
                      <span>Lawyer</span>
                    </CompoundDockButton>
                  ) : cleanN < bailClean && bailDirty > 0 && dirtyN >= bailDirty ? (
                    <CompoundDockButton onClick={() => act("post_bail", { method: "dirty" })} variant="subtle" tone="amber">
                      <Coins className="h-3.5 w-3.5" />
                      <span className="tabular-nums">Bail {cedi(bailDirty)}</span>
                    </CompoundDockButton>
                  ) : (
                    <CompoundDockButton
                      disabled={bailClean <= 0 || cleanN < bailClean}
                      onClick={() => act("post_bail", { method: "clean" })}
                      variant="primary"
                      tone="emerald"
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span className="tabular-nums">Bail {cedi(bailClean)}</span>
                    </CompoundDockButton>
                  )
                ) : (
                  <CompoundDockButton onClick={() => setActiveDrawer("heat")} variant="primary" tone="sky">
                    <Siren className="h-3.5 w-3.5" />
                    <span>Heat Ops</span>
                  </CompoundDockButton>
                )}
              </div>
            </CompoundDock>
          )}
        </div>
      </div>
      {activeDrawer === "heat" && (
        <BottomSheet title="Police Precinct · Heat Ops" kicker="Wanted Stars, Bribes & Cooling Items" onClose={() => setActiveDrawer(null)} maxH="78dvh" >
          <Suspense fallback={<div className="py-10 text-center text-xs font-mono text-zinc-400">Loading Heat Panel…</div>}><HeatPanel /></Suspense>
        </BottomSheet>
      )}
      {activeDrawer === "history" && (
        <BottomSheet title="Crime History" kicker="Police Heat Audit Log" onClose={() => setActiveDrawer(null)} maxH="78dvh" >
          <CrimeHistoryLog heatLog={player?.heat_log || []} currentHeat={heat} compact />
        </BottomSheet>
      )}
      {activeDrawer === "roster" && (
        <BottomSheet title="Police Taskforce & Cellblock" kicker="13 Ranked Officers · 9 Active Holding Cells" onClose={() => setActiveDrawer(null)} maxH="82dvh" >
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#0D121C] p-1">
              <button
                type="button"
                onClick={() => setRosterTab("ranks")}
                className={`btn-press rounded-lg py-1.5 font-display text-xs font-bold uppercase ${rosterTab === "ranks" ? "bg-sky-400 text-[#09101A]" : "text-zinc-300 hover:bg-white/5"}`}
              >
                13 Police Ranks
              </button>
              <button
                type="button"
                onClick={() => setRosterTab("cells")}
                className={`btn-press rounded-lg py-1.5 font-display text-xs font-bold uppercase ${rosterTab === "cells" ? "bg-amber-400 text-[#11141B]" : "text-zinc-300 hover:bg-white/5"}`}
              >
                9 Holding Cells ({inmatesList.length + (isPlayerArrested ? 1 : 0)}/9)
              </button>
            </div>
            {rosterTab === "ranks" ? (
              <div className="space-y-2">
                {[...POLICE_OFFICERS_13].reverse().map((off) => {
                  const lp = livePosMapRef.current.get(off.id);
                  return (
                    <div key={off.id} className="rounded-xl border border-white/10 bg-[#131924] p-2.5 flex items-center justify-between gap-2.5" >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Portrait look={off.look} gender={off.gender} size={40} className="!rounded-[8px] !border-sky-500/75 !bg-[#0E131B] shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="font-mono text-[10px] font-bold text-sky-300 shrink-0 tabular-nums">#{off.rankNumber}</span>
                            <span className="font-display text-[13px] font-bold uppercase text-white truncate">{off.name}</span>
                          </div>
                          <div className="text-[10.5px] text-amber-200 font-semibold mt-0.5">{off.rankTitle} · {off.division}</div>
                          <div className="text-[10px] font-mono text-zinc-400 mt-0.5 tabular-nums">PWR {off.powerRating} · {lp?.areaLabel || POLICE_ROOM_BY_ID[off.homeRoom]?.shortLabel}</div>
                        </div>
                      </div>
                      <CompoundDockButton
                        onClick={() => {
                          setActiveDrawer(null);
                          handleSelectOfficer(off.id);
                        }}
                        variant="subtle"
                        tone="sky"
                      >
                        <span>Locate</span>
                      </CompoundDockButton>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {POLICE_CELLS.map((cell) => {
                  const isPlayerCell = isPlayerArrested && cell.id === PLAYER_HOLDING_CELL_ID;
                  const inm = effectiveCellRoster[cell.id as PoliceCellId];
                  const isCrewDetainee = Boolean(inm?.isCrew);
                  return (
                    <button
                      key={cell.id}
                      type="button"
                      data-testid={`police-cell-${cell.id}`}
                      onClick={() => {setActiveDrawer(null); handleSelectRoom(cell.id);}}
                      className={`btn-press rounded-xl border p-2.5 text-left transition-colors ${
                        isPlayerCell ? "border-red-500/80 bg-red-950/35" : isCrewDetainee ? "border-rose-500/75 bg-rose-950/30" : inm ? "border-amber-500/50 bg-[#17181E]" : "border-white/10 bg-[#12161F]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-xs font-bold uppercase text-white">Cell #{cell.cellNumber}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tabular-nums ${
                            isPlayerCell ? "bg-red-500/25 text-red-200" : isCrewDetainee ? "bg-rose-500/25 text-rose-200" : inm ? "bg-amber-500/20 text-amber-200" : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          {isPlayerCell ? dur(arrestTimeLeft) : isCrewDetainee && inm ? dur(inm.remainingSec) : inm ? `${inm.remainingSec}s` : "Empty"}
                        </span>
                      </div>
                      <div className="mt-1 text-[10.5px] font-semibold text-zinc-200 truncate">
                        {isPlayerCell ? "YOU (Under Arrest)" : isCrewDetainee && inm ? `${inm.name} (YOUR CREW)` : inm ? inm.name : "Vacant Cell"}
                      </div>
                      <div className="text-[9.5px] text-zinc-400 truncate">
                        {isPlayerCell ? "Post bail to unlock" : isCrewDetainee && inm ? `${inm.unskippable ? "Unskippable · " : ""}HP ${inm.hp}/${inm.maxHp} · ${inm.charge}` : inm ? inm.charge : "Ready for intake"}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </BottomSheet>
      )}
    </div>
  );
  if (embedded && !isFS && !topMost) {return viewportBody;}
  if (typeof document === "undefined") return null;
  return createPortal(viewportBody, document.body);
}
