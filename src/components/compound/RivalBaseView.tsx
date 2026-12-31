import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Building2,
  Coins,
  Crosshair,
  Crown,
  Hammer,
  Handshake,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  Scan,
  Shield,
  Siren,
  Skull,
  Swords,
  Tag,
  Target,
  TrendingUp,
  Users,
  Vault,
  Zap,
} from "lucide-react";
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
import { cedi, dur } from "../../lib/fmt";
import type { RoomId } from "../../types/compoundHQ";
import { Portrait } from "../game/v9";
import { getArchrivalBloodDebt } from "../../lib/archrivalSuccession";
import { getEnemyHpKey, getStoredEnemyHp } from "../../lib/enemyLoadout";
import { getRivalStrikeStatus } from "../../engine/gameEngine";
import BottomSheet from "../game/BottomSheet";
import { WorldPinAnchor } from "../three/MapPinGlyph";
import { EmpireDioramaCanvas, type SimsWallMode } from "./EmpireBuilding3DKit";
import {DEFAULT_ISO_PITCH, DEFAULT_ISO_YAW, type HQCameraState,} from "./CompoundHQScene3D";
import RivalBaseScene3D, {type LiveGeneralTrack, type RivalBaseLabelRefs,} from "./RivalBaseScene3D";
import {RIVAL_CORE_ROOM_BY_ID, getRivalAccentColor, getRivalBossUnlockProgress, getSyncedRivalGenerals, pickNextRivalTarget, type SyncedRivalGeneralProfile,} from "./rivalBaseData";
import GeneralCrewCard from "./GeneralCrewCard";
const RivalsPanel = lazy(() => import("../../pages/tabs/more/Rivals"));
export interface RivalBaseViewProps {
  initialRivalId: string;
  initialSelectedGeneralId?: string | null;
  onClose: () => void;
  embedded?: boolean;
  focusSyndicateMeta?: {zoneName?: string; color?: string; personality?: string;} | null;
  onHitRival?: (rival: any) => void;
  onOpenLoadout?: (rival: any) => void;
  onOpenWash?: (rival: any) => void;
  onOpenTruce?: (rival: any) => void;
}
function CommandRoomIcon({ id, accent }: { id: RoomId; accent: string }) {
  const iconProps = {className: "h-[15px] w-[15px] shrink-0 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.85)]", strokeWidth: 2.25, fill: accent, fillOpacity: 0.24,};
  switch (id) {
    case "front_ops":
      return <Crown {...iconProps} />;
    case "syndicate_vault":
      return <Vault {...iconProps} />;
    case "tactical_armory":
      return <Hammer {...iconProps} />;
    case "armored_gatehouse":
      return <Siren {...iconProps} />;
    case "crew_lounge":
      return <Users {...iconProps} />;
    default:
      return <Building2 {...iconProps} />;
  }
}
function getRoomBorderColor(id: RoomId): string {
  if (id === "syndicate_vault") return "#22C55E";
  if (id === "armored_gatehouse" || id === "crew_lounge") {return "#60A5FA";}
  return "#A855F7";
}
export default function RivalBaseView({initialRivalId, initialSelectedGeneralId = null, onClose, embedded = false, focusSyndicateMeta = null, onHitRival, onOpenLoadout, onOpenWash, onOpenTruce,}: RivalBaseViewProps) {
  const player = useGame((s) => s.player);
  const derived = useGame((s) => s.derived);
  const config = useGame((s) => s.config);
  const openTacticalArena = useGame((s) => s.openTacticalArena);
  const mapHour = useGame((s) => s.mapHour);
  const mapWeather = useGame((s) => s.mapWeather);
  const now = useNow(2000);
  const rivalsList = config?.rivals || [];
  const [rivalId, setRivalId] = useState<string>(initialRivalId || rivalsList[0]?.id || "kpakpa");
  const [isFS, setIsFS] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<"ops" | "roster" | null>(null);
  const [rosterTab, setRosterTab] = useState<"generals" | "hubs">("generals");
  const rival = useMemo(() => rivalsList.find((r: any) => r.id === rivalId) || rivalsList[0], [rivalsList, rivalId]);
  const accentColor = useMemo(() => getRivalAccentColor(rival?.id || rivalId), [rival?.id, rivalId]);
  const generals = useMemo(() => getSyncedRivalGenerals(player, rival?.id || rivalId), [rival?.id, rivalId, player]);
  const bossGeneral = generals[0] || null;
  const bossStats = bossGeneral?.stats || null;
  const rivalPow = bossStats?.power ?? (derived?.rival_powers?.[rival?.id] || 16);
  const dailyProfile = derived?.rival_profiles?.[rival?.id];
  const rAtk = bossStats?.atk ?? dailyProfile?.attack ?? rivalPow;
  const rDef = bossStats?.def ?? dailyProfile?.defense ?? rivalPow;
  const stanceName = dailyProfile?.stanceName || "Patrol";
  const grudge = player?.grudges?.[rival?.id] || 0;
  const strikeStatus = getRivalStrikeStatus(player, rival?.id || rivalId, now);
  const cd = strikeStatus.cdLeft;
  const isBossOfWeek = derived?.boss === rival?.id;
  const launderInfo = derived?.rival_launder?.[rival?.id];
  const canWash = Boolean(launderInfo?.is_active_today && !launderInfo?.used_today);
  const bossProgress = useMemo(() => getRivalBossUnlockProgress(player, rival?.id || rivalId), [player, rival?.id, rivalId]);
  const nextTargetGen = useMemo(() => pickNextRivalTarget(generals, bossProgress), [generals, bossProgress]);
  const activeTargetPow = nextTargetGen?.stats?.power ?? rivalPow;
  const estLoot = Math.floor((activeTargetPow * 18 + (player?.level || 1) * 100) * (isBossOfWeek ? 2 : 1));
  const hitBucketLabel = bossProgress.bossUnlocked ? "BOSS" : bossProgress.nextBucket === "high" ? "HIGH" : bossProgress.nextBucket === "mid" ? "MID" : "LOW";
  const gateSummary = `L ${bossProgress.low}/${bossProgress.reqLow} · M ${bossProgress.mid}/${bossProgress.reqMid} · H ${bossProgress.high}/${bossProgress.reqHigh}`;
  const [selectedGeneralId, setSelectedGeneralId] = useState<string | null>(initialSelectedGeneralId);
  const [selectedRoomId, setSelectedRoomId] = useState<RoomId | null>(null);
  const [followMode, setFollowMode] = useState(false);
  const [wallMode, setWallMode] = useState<SimsWallMode>("see_through");
  const [showLabels, setShowLabels] = useState(false);
  const followRef = useRef(false);
  followRef.current = followMode;
  const selectedGeneralIdRef = useRef<string | null>(selectedGeneralId);
  selectedGeneralIdRef.current = selectedGeneralId;
  const labelRefs = useRef<RivalBaseLabelRefs>({ rooms: {}, generals: {} });
  const livePosMapRef = useRef<Map<string, LiveGeneralTrack>>(new Map());
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const camRef = useRef<HQCameraState>({x: -0.5, y: -0.2, zoom: 1.5, yaw: DEFAULT_ISO_YAW, pitch: DEFAULT_ISO_PITCH,});
  const dragRef = useRef({active: false, mode: "pan" as "pan" | "orbit", startX: 0, startY: 0, camX: 0, camY: 0, camYaw: DEFAULT_ISO_YAW, camPitch: DEFAULT_ISO_PITCH, moved: false,});
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{active: boolean; dist: number; midX: number; midY: number; zoom: number; camX: number; camY: number;} | null>(null);
  const wasPinchRef = useRef(false);
  const wasDragRef = useRef(false);
  const clampCamera = useCallback(
    (x: number, y: number, zoom: number, yaw?: number, pitch?: number): HQCameraState => {
      const clampedZoom = Math.max(0.7, Math.min(3.2, zoom));
      const cx = Math.max(-11, Math.min(11, x));
      const cz = Math.max(-8, Math.min(8, y));
      const curYaw = yaw !== undefined ? yaw : camRef.current.yaw;
      const curPitch = pitch !== undefined ? pitch : camRef.current.pitch;
      const clampedPitch = Math.max(0.36, Math.min(0.96, curPitch));
      return { x: cx, y: cz, zoom: clampedZoom, yaw: curYaw, pitch: clampedPitch };
    },
    []
  );
  const clampCameraRef = useRef(clampCamera);
  clampCameraRef.current = clampCamera;
  const fitBase = useCallback(() => {camRef.current = clampCamera(-0.5, -0.2, 1.5, DEFAULT_ISO_YAW, DEFAULT_ISO_PITCH); setFollowMode(false);}, [clampCamera]);
  const rotateIso = useCallback((deltaRad: number) => {camRef.current = clampCamera(camRef.current.x, camRef.current.y, camRef.current.zoom, camRef.current.yaw + deltaRad, camRef.current.pitch);}, [clampCamera]);
  const zoomBy = useCallback((factor: number) => {camRef.current = clampCamera(camRef.current.x, camRef.current.y, camRef.current.zoom * factor);}, [clampCamera]);
  useEffect(() => {if (initialRivalId) setRivalId(initialRivalId);}, [initialRivalId]);
  useEffect(() => {
    const keepInitial = Boolean(initialSelectedGeneralId) && rivalId === initialRivalId && String(initialSelectedGeneralId).startsWith(`${rivalId}_`);
    setSelectedGeneralId(keepInitial ? initialSelectedGeneralId : null);
    setSelectedRoomId(null);
    setFollowMode(false);
    fitBase();
  }, [rivalId, initialRivalId, initialSelectedGeneralId, fitBase]);
  useEffect(() => {
    if (embedded && !isFS) return;
    const onKey = (e: KeyboardEvent) => {if (e.key === "Escape") {e.stopImmediatePropagation(); if (activeDrawer) {setActiveDrawer(null);} else if (isFS) {setIsFS(false);} else {onClose();}}};
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [embedded, isFS, activeDrawer, onClose]);
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchRef.current = {active: true, dist: Math.max(12, dist), midX: (pts[0].x + pts[1].x) * 0.5, midY: (pts[0].y + pts[1].y) * 0.5, zoom: camRef.current.zoom, camX: camRef.current.x, camY: camRef.current.y,};
      dragRef.current.active = false;
      wasPinchRef.current = true;
      wasDragRef.current = true;
      return;
    }
    wasPinchRef.current = false;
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
      const speed = 0.028 / Math.max(0.7, camRef.current.zoom);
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
    if (pointersRef.current.size < 2) {pinchRef.current = null;}
    dragRef.current.active = false;
  };
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {const factor = e.deltaY < 0 ? 1.1 : 0.91; zoomBy(factor);};
  const handleSelectGeneral = useCallback((id: string) => {
    setSelectedRoomId(null);
    setSelectedGeneralId((prev) => (prev === id ? null : id));
    const lp = livePosMapRef.current.get(id);
    if (lp) {camRef.current = clampCameraRef.current(lp.x, lp.z, Math.max(1.75, camRef.current.zoom));}
  }, []);
  const handleSelectRoom = useCallback((id: RoomId) => {
    setSelectedGeneralId(null);
    setFollowMode(false);
    setSelectedRoomId((prev) => (prev === id ? null : id));
    const room = RIVAL_CORE_ROOM_BY_ID[id];
    if (room) {camRef.current = clampCameraRef.current((room.x1 + room.x2) * 0.5, (room.z1 + room.z2) * 0.5, Math.max(1.7, camRef.current.zoom));}
  }, []);
  const triggerGeneralPvE = useCallback(
    (targetGeneral?: SyncedRivalGeneralProfile | null) => {
      if (!rival) return;
      const gen = targetGeneral || nextTargetGen || bossGeneral || generals[0] || null;
      if (gen?.isBoss && !bossProgress.bossUnlocked) {
        toast.error(`Boss locked — defeat ${bossProgress.missingSummary} first.`);
        return;
      }
      const genStats = gen?.stats || null;
      const genPow = genStats ? genStats.power : Math.max(rAtk, rDef);
      const genEstLoot = Math.floor((genPow * 18 + (player?.level || 1) * 100) * (isBossOfWeek ? 2 : 1));
      openTacticalArena({
        kind: "hit_rival",
        rivalId: rival.id,
        title: gen ? `Prep Raid vs ${gen.name}` : `Hit on ${rival.name}`,
        enemyName: gen ? gen.name : rival.name,
        enemyBoss: gen ? `#${gen.rankNumber} ${gen.rank} · ${rival.name}` : rival.boss,
        enemyPower: genPow,
        enemyLook: gen?.look,
        enemyGender: gen?.gender,
        enemyGear: gen?.loadout,
        enemyStats: gen?.crewStats,
        enemyGeneralId: gen?.id,
        enemyGeneralRank: gen?.rank,
        enemyTraits: [
          gen ? `${gen.role} · ${gen.specialty}` : `Stance: ${stanceName}`,
          genStats ? `${genStats.tierLabel} · PWR ${genStats.power}` : `Bloc: ${rival.bloc}`,
          isBossOfWeek ? "2x Boss of the Week" : "Tactical PvE Raid",
        ],
        rewardPreview: `~${cedi(genEstLoot)} Dirty + 20% Corpse Loot on Kill`,
        isBossOfWeek,
        actionType: "hit_rival",
        actionPayload: {rival: rival.id, ...(gen ? { generalId: gen.id, generalName: gen.name, isBossTarget: Boolean(gen.isBoss) } : {}),},
        onConfirmCallback: (res: any) => {
          const targetLabel = gen ? `${gen.name} (${rival.name})` : rival.name;
          if (res?.permadeath) {toast.error(`KIA (Permadeath): ${res.permadeath.name} was killed in action and permanently lost!`);}
          if (res?.successor) {toast.warning(`Archrival Succession: ${res.successor.successorName} (${res.successor.successorRank}) has replaced ${res.successor.killedName}!`);}
          if (res?.corpseLoot) {toast.success(`Corpse Looted: ${res.corpseLoot.name} (${String(res.corpseLoot.slot || "").toUpperCase()})!`);}
          if (res?.enemyPowerSurge) {
            const s = res.enemyPowerSurge;
            toast.warning(
              s.rankPromoted
                ? `Enemy Surge! ${s.enemyName} gained +${s.powerGain} PWR (${s.newPower}) and climbed to #${s.newRankNumber} ${s.newRankLabel}!`
                : `Enemy Surge! ${s.enemyName} gained +${s.powerGain} PWR (${s.newPower})!`
            );
          }
          if (res?.won) {toast.success(`Defeated ${targetLabel}! Grabbed ${cedi(res.loot)}${res.bossOfWeek ? " (2x Boss of Week Bonus!)" : ""}${res.drop ? ` + Loot: ${res.drop}!` : ""}`);} else if (res?.mutualKo) {toast.info(`Mutual KO against ${targetLabel} — both fell at 0 HP with no rewards added or deducted.`);} else if (res?.isDraw) {toast.info(`Mutual standoff against ${targetLabel} — your HP kept, enemy resets to full HP, no rewards added or deducted.`);} else if (!res?.permadeath) {toast.error(`Repelled by ${targetLabel}! Check clinic status.`);}
        },
      });
    },
    [rival, nextTargetGen, bossGeneral, generals, bossProgress, openTacticalArena, rAtk, rDef, stanceName, isBossOfWeek, player?.level]
  );
  const triggerHit = useCallback(() => {
    if (!rival) return;
    const picked = selectedGeneralId ? generals.find((g) => g.id === selectedGeneralId) : null;
    if (picked) {
      triggerGeneralPvE(picked);
      return;
    }
    if (onHitRival) {onHitRival(rival); return;}
    triggerGeneralPvE(nextTargetGen);
  }, [rival, onHitRival, triggerGeneralPvE, selectedGeneralId, generals, nextTargetGen]);
  const triggerLoadout = useCallback(() => {
    if (!rival) return;
    const picked = selectedGeneralId ? generals.find((g) => g.id === selectedGeneralId) : null;
    const activeGen = (picked && (!picked.isBoss || bossProgress.bossUnlocked) ? picked : null) || nextTargetGen || generals[0] || null;
    triggerGeneralPvE(activeGen);
  }, [rival, selectedGeneralId, generals, nextTargetGen, bossProgress.bossUnlocked, triggerGeneralPvE]);
  const triggerFollowToggle = useCallback(() => {
    if (followMode) {setFollowMode(false); return;}
    const targetId = selectedGeneralId || bossGeneral?.id || null;
    if (!targetId) return;
    setSelectedGeneralId(targetId);
    setSelectedRoomId(null);
    setFollowMode(true);
    const lp = livePosMapRef.current.get(targetId);
    if (lp) {camRef.current = clampCameraRef.current(lp.x, lp.z, Math.max(1.75, camRef.current.zoom));}
  }, [followMode, selectedGeneralId, bossGeneral?.id]);
  const selectedGeneral = useMemo(() => generals.find((g) => g.id === selectedGeneralId) || null, [generals, selectedGeneralId]);
  const selectedRoom = selectedRoomId ? RIVAL_CORE_ROOM_BY_ID[selectedRoomId] || null : null;
  const selectedGenLive = selectedGeneral ? livePosMapRef.current.get(selectedGeneral.id) || null : null;
  const isFullscreenOverlay = !embedded || isFS;
  const viewportBody = (
    <div
      className={
        isFullscreenOverlay
          ? "fixed inset-0 z-[72] flex flex-col overflow-hidden bg-[#1A222C] text-zinc-100 select-none"
          : "relative flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden bg-[#1A222C] text-zinc-100 select-none"
      }
      data-testid={`rival-base-view-${rival?.id || rivalId}`}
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
        <EmpireDioramaCanvas camera={{ fov: 24, near: 0.5, far: 260, position: [26, 24, 26] }} className="h-full w-full" >
          <RivalBaseScene3D
            rivalName={rival?.name || "Rival Base"}
            accentColor={accentColor}
            grudge={grudge}
            generals={generals}
            mapHour={mapHour}
            mapWeather={mapWeather}
            camRef={camRef}
            clampCameraRef={clampCameraRef}
            followRef={followRef}
            selectedGeneralIdRef={selectedGeneralIdRef}
            wasDragRef={wasDragRef}
            labelRefs={labelRefs}
            livePosMapRef={livePosMapRef}
            wallMode={wallMode}
            selectedGeneralId={selectedGeneralId}
            selectedRoomId={selectedRoomId}
            onSelectGeneral={handleSelectGeneral}
            onSelectRoom={handleSelectRoom}
          />
        </EmpireDioramaCanvas>
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
          {generals.map((gen) => {
            const isSelected = selectedGeneralId === gen.id;
            const firstName = gen.name.split(" ")[0];
            const borderCol = isSelected ? "#FACC15" : gen.isBoss ? "#F43F5E" : "#FB7185";
            const expanded = showLabels || isSelected;
            return (
              <button
                key={`rbase_gen_${gen.id}`}
                ref={(el) => {labelRefs.current.generals[gen.id] = el;}}
                type="button"
                title={`#${gen.rankNumber} ${gen.name} · ${gen.rank} · PWR ${gen.stats.power}`}
                aria-label={`${gen.name} (${gen.rank}, PWR ${gen.stats.power})`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {e.stopPropagation(); handleSelectGeneral(gen.id);}}
                style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
                className="group absolute left-0 top-0 z-10 flex flex-col items-center cursor-pointer focus:outline-none"
              >
                <div
                  className={`comic-dark relative flex items-center justify-center rounded-[11px] border transition-transform duration-150 ${
                    expanded ? "gap-1.5 p-[2.5px] pr-2" : "p-[2.5px]"
                  } ${isSelected ? "scale-105" : "group-hover:scale-110 group-active:scale-95"}`}
                  style={{
                    background: gen.isBoss ? "linear-gradient(180deg, rgba(244, 63, 94, 0.38) 0%, rgba(18, 10, 14, 0.90) 100%)" : "linear-gradient(180deg, rgba(244, 63, 94, 0.24) 0%, rgba(16, 12, 16, 0.88) 100%)",
                    borderWidth: gen.isBoss ? "3px" : "2.5px",
                    borderColor: borderCol,
                    color: isSelected ? "#FACC15" : "#F6F5F0",
                    boxShadow: isSelected
                      ? "inset 0 1px 0 rgba(255,255,255,0.22), 0 0 16px rgba(250,204,21,0.52), 0 4px 12px rgba(0,0,0,0.52)"
                      : `inset 0 1px 0 rgba(255,255,255,0.16), 0 0 12px ${borderCol}55, 0 4px 11px rgba(0,0,0,0.50)`,
                  }}
                >
                  {gen.isBoss ? (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -top-[5px] -right-[5px] flex h-[14px] w-[14px] items-center justify-center rounded-full border border-[#0B0F17] ${bossProgress.bossUnlocked ? "bg-amber-400 text-[#11141B]" : "bg-zinc-700 text-zinc-200"}`}
                    >
                      {bossProgress.bossUnlocked ? <Crown className="h-2.5 w-2.5" strokeWidth={2.75} /> : <Lock className="h-2.5 w-2.5" strokeWidth={2.75} />}
                    </span>
                  ) : (showLabels || isSelected) ? (
                    <span className="pointer-events-none absolute -top-[5px] -right-[5px] flex h-[13px] min-w-[13px] items-center justify-center rounded-full border border-[#0B0F17] bg-rose-400 px-0.5 font-mono text-[7.5px] font-black text-[#09101A]">
                      {gen.rankNumber}
                    </span>
                  ) : null}
                  <Portrait look={gen.look} gender={gen.gender} size={expanded ? 22 : 27} className="!rounded-[7px] !border-0 !shadow-none !bg-[#141821]" />
                  {expanded && (
                    <span className="font-display text-[9.5px] font-bold tracking-[0.02em] text-[#F6F5F0] whitespace-nowrap leading-none">
                      {firstName} <span className="font-mono text-amber-300">{gen.stats.power}</span>
                    </span>
                  )}
                </div>
                <WorldPinAnchor accent={borderCol} isSelected={isSelected} />
              </button>
            );
          })}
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
            {!embedded && (
              <CompoundToolbarGroup>
                <CompoundIconButton
                  onClick={onClose}
                  title="Back"
                  ariaLabel="Close Rival Base"
                  testId="rival-base-close-btn"
                  tone="amber"
                >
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
              tone="amber"
            >
              <Tag className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton onClick={fitBase} title="Reset Camera" tone="amber">
              <Scan className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={triggerFollowToggle}
              title={followMode ? "Stop following general" : "Follow Boss / General"}
              ariaLabel="Follow General"
              active={followMode}
              tone="rose"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </CompoundIconButton>
            {embedded && (
              <CompoundIconButton
                onClick={() => setIsFS((f) => !f)}
                title={isFS ? "Exit Fullscreen" : "Fullscreen"}
                active={isFS}
                tone="amber"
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
          tone="amber"
          className={`absolute right-2.5 z-20 ${selectedGeneral || selectedRoom ? "bottom-[122px]" : "bottom-[66px]"}`}
          style={
            isFullscreenOverlay
              ? {
                  bottom:
                    selectedGeneral || selectedRoom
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
          {selectedGeneral && (
            <CompoundInspectCard
              borderClass="border-rose-500/50"
              onClose={() => {
                setSelectedGeneralId(null);
                setFollowMode(false);
              }}
              header={
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    <Portrait look={selectedGeneral.look} gender={selectedGeneral.gender} size={42} className="!rounded-[8px] !border-rose-500/80 !bg-[#151923]" />
                    {selectedGeneral.isBoss ? (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#0B0F17] bg-amber-400 text-[#11141B]">
                        <Crown className="h-2.5 w-2.5" strokeWidth={2.75} />
                      </span>
                    ) : (
                      <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#0B0F17] bg-rose-400 px-0.5 font-mono text-[8.5px] font-black text-[#09101A]">
                        {selectedGeneral.rankNumber}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="font-display text-[13px] font-bold uppercase text-white truncate">{selectedGeneral.name}</span>
                      <span className="font-mono text-[10px] font-bold uppercase shrink-0" style={{ color: selectedGeneral.isBoss ? "#FDE047" : "#FDA4AF" }}>
                        · {selectedGeneral.rank}
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                      #{selectedGeneral.rankNumber} {selectedGeneral.badgeCode} · {selectedGeneral.role} · {selectedGeneral.specialty}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-mono text-zinc-400 mt-1 tabular-nums">
                      <span className="font-bold text-amber-300">PWR {selectedGeneral.stats.power}</span>
                      {(selectedGeneral.combatPowerBonus || 0) > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-rose-300">
                          <TrendingUp className="h-2.5 w-2.5 shrink-0" />+{selectedGeneral.combatPowerBonus}
                        </span>
                      )}
                      <span className="text-zinc-600">·</span>
                      <span className="text-rose-400 font-bold">ATK {selectedGeneral.stats.atk}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-sky-400 font-bold">DEF {selectedGeneral.stats.def}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-zinc-300 truncate">
                        {selectedGenLive?.areaLabel || RIVAL_CORE_ROOM_BY_ID[selectedGeneral.homeRoom]?.shortLabel || "STRONGHOLD"}
                      </span>
                    </div>
                  </div>
                </div>
              }
              actions={
                <>
                  <CompoundDockButton
                    onClick={() => setFollowMode((f) => !f)}
                    title={followMode ? "Tracking" : "Follow"}
                    ariaLabel="Follow"
                    variant="subtle"
                    tone={followMode ? "rose" : "neutral"}
                    iconOnly
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                  </CompoundDockButton>
                  <CompoundDockButton
                    onClick={() => {
                      setRosterTab("generals");
                      setActiveDrawer("roster");
                    }}
                    title="Generals"
                    ariaLabel="Generals"
                    variant="subtle"
                    tone="amber"
                    iconOnly
                  >
                    <Users className="h-3.5 w-3.5" />
                  </CompoundDockButton>
                  <CompoundDockButton
                    disabled={cd > 0 || derived?.is_arrested || (Boolean(selectedGeneral.isBoss) && !bossProgress.bossUnlocked)}
                    onClick={() => triggerGeneralPvE(selectedGeneral)}
                    title={selectedGeneral.isBoss && !bossProgress.bossUnlocked ? `Defeat ${bossProgress.missingSummary} first` : "Raid"}
                    testId="rival-general-prep-raid-btn"
                    variant="primary"
                    tone="rose"
                    className="flex-1"
                  >
                    {selectedGeneral.isBoss && !bossProgress.bossUnlocked ? <Lock className="h-3.5 w-3.5" /> : <Target className="h-3.5 w-3.5" />}
                    <span className="tabular-nums">{selectedGeneral.isBoss && !bossProgress.bossUnlocked ? gateSummary : cd > 0 ? dur(cd) : `${strikeStatus.remainingStrikes}/${strikeStatus.maxStrikes}`}</span>
                  </CompoundDockButton>
                </>
              }
            />
          )}

          {selectedRoom && !selectedGeneral && (
            <CompoundInspectCard
              onClose={() => setSelectedRoomId(null)}
              closeLabel="Close Room Info"
              header={
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <CommandRoomIcon id={selectedRoom.id} accent={getRoomBorderColor(selectedRoom.id)} />
                      <span className="font-display text-[13px] font-bold uppercase text-white truncate">{selectedRoom.shortLabel}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums">
                      {selectedRoom.id === "syndicate_vault" ? (
                        <>
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-bold"><Coins className="h-3 w-3" />{cedi(estLoot)}</span>
                          <span className={canWash ? "text-emerald-300 font-bold" : "text-zinc-500"}>{canWash ? cedi(launderInfo?.cap || 0) : "—"}</span>
                        </>
                      ) : selectedRoom.id === "front_ops" ? (
                        <>
                          <span className="inline-flex items-center gap-1 text-amber-300 font-bold"><Zap className="h-3 w-3" />{rivalPow}</span>
                          <span className="inline-flex items-center gap-1 text-rose-400 font-bold"><Skull className="h-3 w-3" />{grudge}</span>
                        </>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 text-amber-300 font-bold"><Zap className="h-3 w-3" />{rivalPow}</span>
                          <span className="inline-flex items-center gap-1 text-rose-400 font-bold"><Swords className="h-3 w-3" />{rAtk}</span>
                          <span className="inline-flex items-center gap-1 text-sky-400 font-bold"><Shield className="h-3 w-3" />{rDef}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <CompoundDockButton onClick={() => setActiveDrawer("ops")} title="War Ops" ariaLabel="War Ops" variant="subtle" tone="amber" iconOnly>
                    <Swords className="h-3.5 w-3.5" />
                  </CompoundDockButton>
                </div>
              }
            />
          )}

          {!selectedGeneral && !selectedRoom && rival && (
            <CompoundDock accentColor={accentColor} testId="rival-base-command-dock">
              <button type="button" onClick={() => setActiveDrawer("ops")} className="min-w-0 flex-1 text-left space-y-1">
                <div className="flex items-center gap-2 text-[10.5px] font-mono tabular-nums truncate">
                  {bossProgress.bossUnlocked ? (
                    <Crown className="h-3 w-3 text-amber-400 shrink-0" />
                  ) : (
                    <Lock className="h-2.5 w-2.5 text-zinc-500 shrink-0" />
                  )}
                  <span className="inline-flex items-center gap-0.5 text-amber-300 font-bold"><Zap className="h-3 w-3" />{rivalPow}</span>
                  <span className="inline-flex items-center gap-0.5 text-rose-400 font-bold"><Swords className="h-3 w-3" />{rAtk}</span>
                  <span className="inline-flex items-center gap-0.5 text-sky-400 font-bold"><Shield className="h-3 w-3" />{rDef}</span>
                  {isBossOfWeek && <span className="text-amber-300 font-bold">2×</span>}
                </div>
                <div className="h-1 w-full max-w-[160px] overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(4, grudge))}%`,
                      backgroundColor: grudge >= 60 ? "#F43F5E" : grudge >= 30 ? "#F59E0B" : accentColor,
                    }}
                  />
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                {canWash && (
                  <CompoundDockButton
                    onClick={() => {
                      if (onOpenWash) {
                        onClose();
                        onOpenWash(rival);
                      } else {
                        setActiveDrawer("ops");
                      }
                    }}
                    title="Launder Dirty Cash"
                    ariaLabel="Launder Dirty Cash"
                    variant="subtle"
                    tone="emerald"
                    iconOnly
                  >
                    <Coins className="h-3.5 w-3.5" />
                  </CompoundDockButton>
                )}
                <CompoundDockButton
                  onClick={() => {
                    setRosterTab("generals");
                    setActiveDrawer("roster");
                  }}
                  title="Enemy Generals"
                  ariaLabel="Enemy Generals"
                  testId="rival-base-manage-generals-btn"
                  variant="ghost"
                >
                  <Users className="h-3.5 w-3.5 text-amber-300" />
                  <span className="font-mono tabular-nums">{generals.length}</span>
                </CompoundDockButton>
                <CompoundDockButton
                  disabled={cd > 0 || derived?.is_arrested}
                  onClick={triggerHit}
                  title={`Hit ${hitBucketLabel} (${strikeStatus.remainingStrikes}/${strikeStatus.maxStrikes})`}
                  testId="rival-base-hit-btn"
                  variant="primary"
                  tone="rose"
                >
                  <Swords className="h-3.5 w-3.5 shrink-0" />
                  <span className="tabular-nums">
                    {derived?.is_arrested ? "🔒" : cd > 0 ? dur(cd) : `${strikeStatus.remainingStrikes}/${strikeStatus.maxStrikes}`}
                  </span>
                </CompoundDockButton>
              </div>
            </CompoundDock>
          )}
        </div>
      </div>
      {activeDrawer === "ops" && rival && (
        <BottomSheet
          title={`${rival.name} · War Ops`}
          kicker={focusSyndicateMeta?.zoneName ? `${focusSyndicateMeta.zoneName} · ${rival.bloc}` : rival.bloc}
          onClose={() => setActiveDrawer(null)}
          maxH="78dvh"
          testid="rival-base-ops-sheet"
        >
          <div className="mb-2.5 flex items-center gap-1.5">
            <button
              type="button"
              disabled={cd > 0 || derived?.is_arrested}
              onClick={() => { setActiveDrawer(null); triggerLoadout(); }}
              className="btn-press flex-1 flex h-8 items-center justify-center gap-1 rounded-lg border border-amber-400/55 bg-amber-500/15 px-2 font-display text-[11px] font-bold uppercase text-amber-200 hover:bg-amber-500/25 disabled:opacity-45"
            >
              <Target className="h-3.5 w-3.5" />
              <span>Loadout</span>
            </button>
            {canWash && onOpenWash && (
              <button
                type="button"
                onClick={() => { setActiveDrawer(null); onClose(); onOpenWash(rival); }}
                className="btn-press flex-1 flex h-8 items-center justify-center gap-1 rounded-lg border border-emerald-500/55 bg-emerald-500/15 px-2 font-display text-[11px] font-bold uppercase text-emerald-300 hover:bg-emerald-500/25"
              >
                <Coins className="h-3.5 w-3.5" />
                <span>Wash</span>
              </button>
            )}
            {grudge > 0 && onOpenTruce && (
              <button
                type="button"
                onClick={() => { setActiveDrawer(null); onClose(); onOpenTruce(rival); }}
                className="btn-press flex-1 flex h-8 items-center justify-center gap-1 rounded-lg border border-sky-500/55 bg-sky-500/15 px-2 font-display text-[11px] font-bold uppercase text-sky-200 hover:bg-sky-500/25"
              >
                <Handshake className="h-3.5 w-3.5" />
                <span>Truce</span>
              </button>
            )}
          </div>
          <Suspense fallback={<div className="py-10 text-center text-xs font-mono text-zinc-400"> Loading Syndicate Dossier… </div>} >
            <RivalsPanel focusSyndicateId={rival.id} focusSyndicateMeta={focusSyndicateMeta || {color: accentColor, personality: rival.personality,}} />
          </Suspense>
        </BottomSheet>
      )}
      {activeDrawer === "roster" && rival && (
        <BottomSheet
          title="Enemy General Command"
          kicker={`${rival.name} · ${generals.length} Active Officers · ${stanceName} Stance`}
          onClose={() => setActiveDrawer(null)}
          maxH="82dvh"
          testid="rival-base-roster-sheet"
        >
          <div className="space-y-3.5">
            <div className="rounded-xl border border-white/12 bg-[#121722] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 min-w-0">
                  {bossGeneral ? (
                    <Portrait look={bossGeneral.look} gender={bossGeneral.gender} size={32} className="!rounded-[6px] !border-rose-500/75 !bg-[#0E131B] shrink-0" />
                  ) : (
                    <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: accentColor }} />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-display text-sm font-bold uppercase text-white truncate">{rival.name}</span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9.5px] font-mono uppercase text-zinc-300">{rival.bloc}</span>
                    </div>
                    <div className="text-[10px] font-mono text-zinc-400 truncate"> Command: <b className="text-amber-300">{bossGeneral?.name || rival.boss}</b> {bossStats ? ` · ${bossStats.tierLabel}` : ""} </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(() => {
                    const debt = getArchrivalBloodDebt(player, { rivalId: rival.id });
                    if (debt.count <= 0) return null;
                    return (
                      <span
                        className="inline-flex items-center gap-1 rounded border border-rose-500/60 bg-rose-950/75 px-1.5 py-0.5 text-[9.5px] font-mono font-bold uppercase text-rose-300"
                        title={`Killed: ${debt.crewNames.join(", ")}`}
                      >
                        <Skull className="h-3 w-3 shrink-0" />
                        <span>{debt.count} KIA · Blood Debt</span>
                      </span>
                    );
                  })()}
                  {isBossOfWeek && (<span className="rounded border border-amber-400/50 bg-amber-400/15 px-1.5 py-0.5 text-[9.5px] font-mono font-bold uppercase text-amber-300"> 2x Boss of Week </span>)}
                  {canWash && (<span className="rounded border border-emerald-400/50 bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-mono font-bold uppercase text-emerald-300"> Wash Open </span>)}
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
                <div className="flex flex-col items-center gap-0.5 rounded-lg border border-white/8 bg-[#0C1018] py-1.5 px-1" title="Boss PWR">
                  <Zap className="h-3 w-3 text-amber-300" />
                  <div className="font-display text-sm font-bold text-amber-300">{rivalPow}</div>
                </div>
                <div className="flex flex-col items-center gap-0.5 rounded-lg border border-white/8 bg-[#0C1018] py-1.5 px-1" title="Attack">
                  <Swords className="h-3 w-3 text-rose-400" />
                  <div className="font-display text-sm font-bold text-rose-400">{rAtk}</div>
                </div>
                <div className="flex flex-col items-center gap-0.5 rounded-lg border border-white/8 bg-[#0C1018] py-1.5 px-1" title="Defense">
                  <Shield className="h-3 w-3 text-sky-400" />
                  <div className="font-display text-sm font-bold text-sky-400">{rDef}</div>
                </div>
                <div className="flex flex-col items-center gap-0.5 rounded-lg border border-white/8 bg-[#0C1018] py-1.5 px-1" title="Grudge">
                  <Skull className="h-3 w-3 text-emerald-300" />
                  <div className="font-display text-sm font-bold text-emerald-300">{grudge}</div>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10" title={`Grudge ${grudge}/100`}>
                <div className="h-full rounded-full transition-all" style={{width: `${Math.min(100, Math.max(4, grudge))}%`, backgroundColor: grudge >= 60 ? "#F43F5E" : grudge >= 30 ? "#F59E0B" : "#38BDF8",}} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#0D121C] p-1">
              <button
                type="button"
                onClick={() => setRosterTab("generals")}
                title="Enemy Generals"
                className={`btn-press flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-mono text-xs font-black transition-colors ${
                  rosterTab === "generals" ? "bg-amber-400 text-[#11141B]" : "text-zinc-300 hover:bg-white/5"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>{generals.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setRosterTab("hubs")}
                title="Rival Hubs"
                className={`btn-press flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-mono text-xs font-black transition-colors ${
                  rosterTab === "hubs" ? "bg-amber-400 text-[#11141B]" : "text-zinc-300 hover:bg-white/5"
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>{rivalsList.length}</span>
              </button>
            </div>
            {rosterTab === "generals" ? (
              <div className="space-y-2.5">
                {generals.map((gen, idx) => {
                  const prevGen = idx > 0 ? generals[idx - 1] : null;
                  const showTierHeader = !prevGen || prevGen.stats.tierNumber !== gen.stats.tierNumber;
                  const tierMemberCount = showTierHeader ? generals.filter((g) => g.stats.tierNumber === gen.stats.tierNumber).length : 0;
                  const lp = livePosMapRef.current.get(gen.id);
                  const locLabel = lp?.areaLabel || RIVAL_CORE_ROOM_BY_ID[gen.homeRoom]?.shortLabel || "STRONGHOLD";
                  const stats = gen.stats;
                  const isCurrentlySelected = selectedGeneralId === gen.id;
                  const genHpKey = getEnemyHpKey({ actionType: "hit_rival", rivalId: rival.id, generalId: gen.id, enemyName: gen.name });
                  const genCurrentHp = getStoredEnemyHp(player, genHpKey, 330);
                  return (
                    <div key={gen.id} className="space-y-1.5">
                      {showTierHeader && (
                        <div className="flex items-center justify-between border-b border-white/10 pb-1 pt-1 font-mono text-[9.5px] font-bold uppercase tracking-wide text-zinc-400 tabular-nums">
                          <span className="text-amber-300">{stats.tierLabel}</span>
                          <span>{stats.tierBandMin}–{stats.tierBandMax} PWR · {tierMemberCount} {tierMemberCount === 1 ? "UNIT" : "UNITS"}</span>
                        </div>
                      )}
                      <GeneralCrewCard
                        gen={gen}
                        accentColor={accentColor}
                        locLabel={locLabel}
                        isWalking={Boolean(lp?.isWalking)}
                        isSelected={isCurrentlySelected}
                        currentHp={genCurrentHp}
                        maxHp={330}
                        cd={cd}
                        disabled={cd > 0 || derived?.is_arrested}
                        remainingStrikes={strikeStatus.remainingStrikes}
                        maxStrikes={strikeStatus.maxStrikes}
                        bossLocked={!bossProgress.bossUnlocked}
                        bossLockLabel={`Defeat ${bossProgress.missingSummary} first`}
                        onLocate={() => {
                          setActiveDrawer(null);
                          setSelectedGeneralId(gen.id);
                          setSelectedRoomId(null);
                          setFollowMode(false);
                          const track = livePosMapRef.current.get(gen.id);
                          if (track) {camRef.current = clampCameraRef.current(track.x, track.z, Math.max(1.85, camRef.current.zoom));}
                        }}
                        onFollow={() => {
                          setActiveDrawer(null);
                          setSelectedGeneralId(gen.id);
                          setSelectedRoomId(null);
                          setFollowMode(true);
                          const track = livePosMapRef.current.get(gen.id);
                          if (track) {camRef.current = clampCameraRef.current(track.x, track.z, Math.max(1.9, camRef.current.zoom));}
                        }}
                        onPrepStrike={() => {setActiveDrawer(null); triggerGeneralPvE(gen);}}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {rivalsList.map((r: any) => {
                  const active = r.id === rival.id;
                  const col = getRivalAccentColor(r.id);
                  const rGrudge = player?.grudges?.[r.id] || 0;
                  const rBossWeek = derived?.boss === r.id;
                  const hubGens = getSyncedRivalGenerals(player, r.id);
                  const hubBoss = hubGens[0];
                  const hubMinPow = hubGens[hubGens.length - 1]?.stats.power ?? 18;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setRivalId(r.id);
                        setSelectedGeneralId(null);
                        setActiveDrawer(null);
                      }}
                      className={`btn-press flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        active ? "border-amber-400/75 bg-amber-400/15 text-amber-100" : "border-white/10 bg-[#141923] text-zinc-200 hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {hubBoss ? (
                          <span className="inline-flex shrink-0 rounded-[7px] border p-[1px]" style={{ borderColor: col }} >
                            <Portrait look={hubBoss.look} gender={hubBoss.gender} size={32} className="!rounded-[6px] !border-0 !shadow-none !bg-[#0E131B] shrink-0" />
                          </span>
                        ) : (
                          <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: col }} />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-xs font-bold uppercase truncate">{r.name}</span>
                            {rBossWeek && (<Crown className="h-3 w-3 text-amber-400 shrink-0" />)}
                          </div>
                          <div className="text-[10px] text-zinc-400 truncate"> {hubBoss?.name || r.boss} · {r.bloc} </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="font-mono text-[11px] font-bold text-amber-300"> PWR {hubMinPow}–{hubBoss?.stats.power ?? 220} </div>
                        {rGrudge > 0 ? (<div className="font-mono text-[9px] text-rose-400"> GRUDGE {rGrudge} </div>) : (<div className="font-mono text-[9px] text-zinc-400"> {hubBoss?.stats.tierLabel || "TIER 8 · LEADER"} </div>)}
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
  if (embedded && !isFS) {return viewportBody;}
  if (typeof document === "undefined") return null;
  return createPortal(viewportBody, document.body);
}
