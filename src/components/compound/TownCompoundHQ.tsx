import { Component, Suspense, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Crosshair,
  Dumbbell,
  GitBranch,
  Handshake,
  HeartPulse,
  Layers,
  Lock,
  Maximize2,
  MessageSquare,
  Minimize2,
  Play,
  Radio,
  Scan,
  Shield,
  ShieldCheck,
  Siren,
  Sparkles,
  Store,
  Tag,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useGame } from "../../store/game";
import type {CompoundHQSnapshot, CompoundSim, RoomId, WeatherCondition,} from "../../types/compoundHQ";
import {CUTAWAY_ROOMS, STATION_LIST, formatFloorCode,} from "../../engine/compoundHQLayout";
import { CompoundHQEngine } from "../../engine/compoundHQEngine";
import { EmpireDioramaCanvas, type SimsWallMode } from "./EmpireBuilding3DKit";
import CompoundHQScene3D, {DEFAULT_ISO_PITCH, DEFAULT_ISO_YAW, type HQCameraState,} from "./CompoundHQScene3D";
import {CompoundLabelsOverlay, type CompoundLabelRefs, type LiveSimTrack,} from "./CompoundLabelsOverlay";
import { FLAT_ROOM_BY_ID, getFlatAreaLabel } from "./flatHQNav";
import {ROOM_OPS_CONFIG, computeCompoundReadyOps, type RoomActionKind,} from "./compoundOpsHub";
import { getBuildingFogLockInfo } from "../../engine/fogLock";
import CompoundOperationOverlay, { hasCompoundOpOverlay } from "./CompoundOperationOverlay";
import { buildDojoArenaPayload } from "../../lib/dojoSpar";
import { lazyWithRetry } from "../../lib/lazyWithRetry";
import BottomSheet from "../game/BottomSheet";
import { Btn } from "../game/ui";
import { Portrait } from "../game/v9";
import { useConfirm } from "../game/ConfirmContext";
import { useNow } from "../../hooks/useNow";
import {CrewCard, CrewLoadoutSheet, CrewStationSheet, PayMoraleSheet, RentOut, TrainSheet, statusOf,} from "../../pages/tabs/Crew";
import { SyndicateFacilitySlotEditor } from "../../pages/tabs/more/Skills";
import { fastHealCost, getCombinedStashSummary, pendingCompletion } from "../../engine/gameEngine";
import { returnRentedCrewToMarket } from "../../lib/multiplayer";
import { big, cedi, dur } from "../../lib/fmt";
import { toast } from "../../lib/toastGate";
import { HustleButton } from "../HustleButton";
import {
  CompoundCameraControls,
  CompoundIconButton,
  CompoundToolbarDivider,
  CompoundToolbarGroup,
} from "./CompoundHudKit";

const JollofBuffsHub = lazyWithRetry(() => import("./JollofBuffsHub"));
const HeistPrepWarRoomHub = lazyWithRetry(() => import("./HeistPrepWarRoomHub"));
const GymDojoHub = lazyWithRetry(() => import("./GymDojoHub"));
const SmugglingMiniGameModal = lazyWithRetry(() => import("../game/SmugglingMiniGameModal"));
const Vault = lazyWithRetry(() => import("../../pages/tabs/more/Vault"));
const Locker = lazyWithRetry(() => import("../../pages/tabs/more/Locker"));
const AllPlotsManagerSheet = lazyWithRetry(() => import("../game/AllPlotsManagerSheet"));
const WEATHER_LABELS: Record<WeatherCondition, string> = {clear: "Dry Heat", harmattan: "Harmattan", rain: "Tropical Rain", thunderstorm: "Squall", fog: "Coastal Mist",};
class RoomSheetErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {super(props); this.state = { hasError: false };}
  static getDerivedStateFromError() {return { hasError: true };}
  componentDidCatch(err: unknown) {console.error("Compound room sheet error:", err);}
  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-amber-500/40 bg-[#111622] p-4 text-center space-y-2">
          <div className="font-display text-sm uppercase text-amber-300">Room Panel Recovered</div>
          <p className="text-[11px] text-zinc-400">A display glitch was caught safely without affecting your save.</p>
          <button type="button" onClick={() => this.setState({ hasError: false })} className="btn-press rounded-md bg-gold px-3 py-1.5 font-mono text-[10px] font-black uppercase text-ink" > Retry Room </button>
        </div>
      );
    }
    return this.props.children;
  }
}
export interface TownCompoundHQProps {
  crewAiCount?: number;
  onOpenCrewAi?: () => void;
  onOpenSkillTree?: () => void;
}

export default function TownCompoundHQ({
  crewAiCount = 0,
  onOpenCrewAi,
  onOpenSkillTree,
}: TownCompoundHQProps = {}) {
  const player = useGame((s) => s.player);
  const config = useGame((s) => s.config);
  const activeBuffs = useGame((s) => s.activeBuffs);
  const mapHour = useGame((s) => s.mapHour);
  const mapWeather = useGame((s) => s.mapWeather);
  const act = useGame((s) => s.act);
  const setTab = useGame((s) => s.setTab);
  const openMore = useGame((s) => s.openMore);
  const openTacticalArena = useGame((s) => s.openTacticalArena);
  const now = useNow();
  const { confirmAction } = useConfirm();
  const engineRef = useRef<CompoundHQEngine | null>(null);
  if (!engineRef.current) {engineRef.current = new CompoundHQEngine();}
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<CompoundLabelRefs>({ rooms: {}, bays: {}, sims: {} });
  const livePosMapRef = useRef<Map<string, LiveSimTrack>>(new Map());
  const camRef = useRef<HQCameraState>({x: 0, y: -0.5, zoom: 1.55, yaw: DEFAULT_ISO_YAW, pitch: DEFAULT_ISO_PITCH,});
  const dragRef = useRef<{active: boolean; mode: "pan" | "orbit"; startX: number; startY: number; camX: number; camY: number; camYaw: number; camPitch: number; moved: boolean;}>({active: false, mode: "pan", startX: 0, startY: 0, camX: 0, camY: 0, camYaw: DEFAULT_ISO_YAW, camPitch: DEFAULT_ISO_PITCH, moved: false,});
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{active: boolean; dist: number; midX: number; midY: number; zoom: number; camX: number; camY: number;} | null>(null);
  const wasPinchRef = useRef(false);
  const wasDragRef = useRef(false);
  const [snapshot, setSnapshot] = useState<CompoundHQSnapshot>(() => {
    engineRef.current.syncFromStore(player, mapHour, mapWeather, config);
    engineRef.current.randomizeAllNeeds();
    return engineRef.current.getSnapshot();
  });
  const [selectedSimId, setSelectedSimId] = useState<string | null>(() => engineRef.current.sims[0]?.id || null);
  const [followMode, setFollowMode] = useState(false);
  const followRef = useRef(false);
  followRef.current = followMode;
  const selectedIdRef = useRef<string | null>(selectedSimId);
  selectedIdRef.current = selectedSimId;
  const [activePopup, setActivePopup] = useState<"ops" | "facilities" | "comms" | null>(null);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const selectedSlotRef = useRef<number | null>(selectedSlotIdx);
  selectedSlotRef.current = selectedSlotIdx;
  const [selectedRoomId, setSelectedRoomId] = useState<RoomId | null>(null);
  const [inspectedCrewId, setInspectedCrewId] = useState<string | null>(null);
  const [loadoutCrew, setLoadoutCrew] = useState<any>(null);
  const [loadoutSlot, setLoadoutSlot] = useState<string>("primary");
  const [rentingCrew, setRentingCrew] = useState<any>(null);
  const [trainingCrew, setTrainingCrew] = useState<any>(null);
  const [payCrew, setPayCrew] = useState<any>(null);
  const [stationCrew, setStationCrew] = useState<any>(null);
  const [smuggleTarget, setSmuggleTarget] = useState<any>(null);
  const [activeCompoundModal, setActiveCompoundModal] = useState<"vault" | "locker" | "fronts" | null>(null);
  const [activeOpOverlay, setActiveOpOverlay] = useState<string | null>(null);
  const [isFS, setIsFS] = useState(false);
  const [wallMode, setWallMode] = useState<SimsWallMode>("see_through");
  const [showLabels, setShowLabels] = useState(false);
  const userAdjustedCamRef = useRef(false);
  const clampCamera = useCallback(
    (x: number, y: number, zoom: number, yaw?: number, pitch?: number): HQCameraState => {
      const clampedZoom = Math.max(0.62, Math.min(3.8, zoom));
      const cx = Math.max(-25.0, Math.min(25.0, x));
      const cz = Math.max(-22.0, Math.min(22.0, y));
      const curYaw = yaw !== undefined ? yaw : camRef.current.yaw;
      const curPitch = pitch !== undefined ? pitch : camRef.current.pitch;
      const clampedPitch = Math.max(0.36, Math.min(0.96, curPitch));
      return { x: cx, y: cz, zoom: clampedZoom, yaw: curYaw, pitch: clampedPitch };
    },
    []
  );
  const clampCameraRef = useRef(clampCamera);
  clampCameraRef.current = clampCamera;
  const fitCompound = useCallback(() => {
    camRef.current = clampCamera(0, -0.5, 1.52, DEFAULT_ISO_YAW, DEFAULT_ISO_PITCH);
    userAdjustedCamRef.current = false;
    setFollowMode(false);
  }, [clampCamera]);
  const rotateIso = useCallback(
    (deltaRad: number) => {userAdjustedCamRef.current = true; camRef.current = clampCamera(camRef.current.x, camRef.current.y, camRef.current.zoom, camRef.current.yaw + deltaRad, camRef.current.pitch);},
    [clampCamera]
  );
  const cycleWallMode = useCallback(() => {setWallMode((prev) => prev === "see_through" ? "cutaway" : prev === "cutaway" ? "full" : "see_through");}, []);
  const fitCompoundRef = useRef(fitCompound);
  fitCompoundRef.current = fitCompound;
  useEffect(() => {
    engineRef.current.syncFromStore(player, mapHour, mapWeather, config);
    const snap = engineRef.current.getSnapshot();
    setSnapshot(snap);
    setSelectedSimId((prev) => {if (prev && snap.sims.some((s) => s.id === prev)) return prev; return snap.sims[0]?.id || null;});
  }, [player, config, mapHour, mapWeather]);
  useEffect(() => {
    userAdjustedCamRef.current = false;
    const raf = requestAnimationFrame(() => fitCompound());
    const onResize = () => {if (!userAdjustedCamRef.current) fitCompound();};
    window.addEventListener("resize", onResize);
    return () => {cancelAnimationFrame(raf); window.removeEventListener("resize", onResize);};
  }, [fitCompound]);
  const handleSelectCrew3D = useCallback((id: string) => {
    setSelectedSimId(id);
    setActivePopup(null);
    setSelectedSlotIdx(null);
    setSelectedRoomId(null);
    setInspectedCrewId(id);
  }, []);
  const handleSelectSlot3D = useCallback((slotIdx: number) => {
    setActivePopup(null);
    setInspectedCrewId(null);
    setSelectedRoomId(null);
    setSelectedSlotIdx(slotIdx);
  }, []);
  const handleSelectRoom3D = useCallback((roomId: RoomId) => {
    setActivePopup(null);
    setInspectedCrewId(null);
    setSelectedSlotIdx(null);
    setSelectedRoomId(roomId);
  }, []);
  const readyOps = useMemo(() => computeCompoundReadyOps(player, Math.floor(now)), [player, now]);
  const executeRoomAction = useCallback(
    (kind: RoomActionKind, target?: string) => {
      if ((kind === "tab" || kind === "more") && target) {
        const key = target.toLowerCase();
        const isHqLocal = key === "hq_syndicate_lab" || key === "strap_forge" || key === "burner_den";
        if (!isHqLocal) {
          const curP = useGame.getState().player;
          const fogLock = getBuildingFogLockInfo(key, curP?.player_plots, curP?.area_don);
          if (fogLock?.locked) {
            toast.error(`${fogLock.buildingName} is under fog — buy Plot #${fogLock.plotNumber} (${fogLock.turfName}) to unlock.`, {
              id: `fog-lock-${fogLock.zoneId}`,
            });
            return;
          }
        }
      }
      setSelectedRoomId(null);
      setActivePopup(null);
      setSelectedSlotIdx(null);
      setInspectedCrewId(null);
      if ((kind === "tab" || kind === "more") && target) {
        if (hasCompoundOpOverlay(target)) {setActiveOpOverlay(target); return;}
        if (kind === "tab") setTab(target); else openMore(target);
        return;
      }
      if (kind === "vault") {setActiveCompoundModal("vault"); return;}
      if (kind === "locker") {setActiveCompoundModal("locker"); return;}
      if (kind === "fronts") {setActiveCompoundModal("fronts"); return;}
      if (kind === "facilities") {setActivePopup("facilities"); return;}
      if (kind === "collect_fronts") {
        const st = useGame.getState();
        const curPlayer = st.player;
        const nowSec = Math.floor(st.now());
        const readyBatches = (curPlayer?.batches || []).filter((b: any) => Number(b.end || 0) <= nowSec);
        let collectedAny = false;
        if (readyBatches.length > 0) {collectedAny = true; readyBatches.forEach((b: any) => {act("collect_batch", { bid: b.id });});}
        act(
          "collect",
          { hid: "all" },
          {
            silent: true,
            onResult: (r: any) => {
              const amt = Number(r?.collected || 0);
              if (amt > 0) {toast.success(`Collected ${cedi(amt)} dirty cash from active fronts!`);} else if (collectedAny) {toast.success(`Claimed ${readyBatches.length} laundered wash batch${readyBatches.length === 1 ? "" : "es"}!`);} else {setActiveCompoundModal("fronts");}
            },
          }
        );
        return;
      }
      if (kind === "smuggle") {
        const stashSummary = getCombinedStashSummary(useGame.getState().player);
        if (stashSummary.totalCount > 0) {
          setSmuggleTarget({
            id: "all_stash",
            title: "Combined Empyr Stash",
            subtitle: "Farm · Lab · Workshop · Mine",
            unitLabel: "items",
            unitPrice: stashSummary.unitPrice,
            maxQty: stashSummary.totalCount,
            allowPartial: true,
            category: "Empyr Smuggling",
          });
        } else {toast.info("Your smuggling stash is currently empty. Harvest crops, lab cooks, gold, or forge gear first.");}
        return;
      }
      if (kind === "open_room" && target) {setSelectedRoomId(target as RoomId); return;}
      if (kind === "heal_injured") {
        const curPlayer = useGame.getState().player;
        const nowSec = Math.floor(useGame.getState().now());
        const lockedUp = (curPlayer?.crew || []).find((c: any) => c && (c.injury || Number(c.injured_until || 0) > nowSec) && c.combat_recovery?.status === "LOCKUP");
        if (!lockedUp) {
          const clinicPatient = (curPlayer?.crew || []).find((c: any) => c && (c.injury || Number(c.injured_until || 0) > nowSec));
          if (clinicPatient) {toast.info(`${clinicPatient.name} is serving Clinic Recovery time. Opening Trauma Center.`);} else {toast.info("All crew operatives are healthy. Opening Underground Hospital.");}
          setActiveOpOverlay("medical");
          return;
        }
        const cost = fastHealCost(lockedUp, nowSec);
        confirmAction(
          "Post Precinct Bail?",
          `Post GH₵${cost.toLocaleString()} clean cedis bail to release ${lockedUp.name} from Police Lockup?`,
          () => {act("heal_crew", { cid: lockedUp.id }, {onResult: () => toast.success(`${lockedUp.name} bailed out and back on duty!`),});}
        );
      }
    },
    [act, confirmAction, openMore, setTab]
  );
  const selectedSim: CompoundSim | null = useMemo(() => snapshot.sims.find((s) => s.id === selectedSimId) || snapshot.sims[0] || null, [snapshot.sims, selectedSimId]);
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      wasPinchRef.current = false;
      wasDragRef.current = false;
      pinchRef.current = null;
      const isOrbitGesture = e.button === 2 || e.shiftKey;
      dragRef.current = {
        active: true,
        mode: isOrbitGesture ? "orbit" : "pan",
        startX: e.clientX,
        startY: e.clientY,
        camX: camRef.current.x,
        camY: camRef.current.y,
        camYaw: camRef.current.yaw,
        camPitch: camRef.current.pitch,
        moved: false,
      };
    } else if (pointersRef.current.size >= 2) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      dragRef.current.active = false;
      wasPinchRef.current = true;
      wasDragRef.current = true;
      userAdjustedCamRef.current = true;
      if (followMode) setFollowMode(false);
      pinchRef.current = {active: true, dist, midX: (p1.x + p2.x) * 0.5, midY: (p1.y + p2.y) * 0.5, zoom: camRef.current.zoom, camX: camRef.current.x, camY: camRef.current.y,};
    }
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(e.pointerId)) {pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });}
    if (pointersRef.current.size >= 2 && pinchRef.current?.active && wrapRef.current) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const curDist = Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const curMidX = (p1.x + p2.x) * 0.5;
      const curMidY = (p1.y + p2.y) * 0.5;
      const pinch = pinchRef.current;
      const rect = wrapRef.current.getBoundingClientRect();
      const clampedZoom = Math.max(0.62, Math.min(3.8, pinch.zoom * (curDist / pinch.dist)));
      const panScale = 36 / Math.max(280, Math.min(rect.width, rect.height));
      const dMidX = curMidX - pinch.midX;
      const dMidY = curMidY - pinch.midY;
      const yaw = camRef.current.yaw;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const worldDX = (-dMidX * cosY - dMidY * sinY) * (panScale / clampedZoom);
      const worldDZ = (dMidX * sinY - dMidY * cosY) * (panScale / clampedZoom);
      camRef.current = clampCamera(pinch.camX + worldDX, pinch.camY + worldDZ, clampedZoom);
      return;
    }
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved) {
      if (Math.hypot(dx, dy) <= 14) return;
      d.moved = true;
      wasDragRef.current = true;
      userAdjustedCamRef.current = true;
      if (followMode) setFollowMode(false);
    }
    if (d.mode === "orbit") {camRef.current = clampCamera(camRef.current.x, camRef.current.y, camRef.current.zoom, d.camYaw - dx * 0.0065, d.camPitch + dy * 0.0045); return;}
    const rect = wrapRef.current?.getBoundingClientRect();
    const panScale = 36 / Math.max(280, Math.min(rect?.width || 400, rect?.height || 480));
    const z = camRef.current.zoom;
    const yaw = camRef.current.yaw;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const worldDX = (-dx * cosY - dy * sinY) * (panScale / z);
    const worldDZ = (dx * sinY - dy * cosY) * (panScale / z);
    camRef.current = clampCamera(d.camX + worldDX, d.camY + worldDZ, z);
  };
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 1) {
      pinchRef.current = null;
      const [rem] = Array.from(pointersRef.current.values());
      dragRef.current = {active: true, mode: "pan", startX: rem.x, startY: rem.y, camX: camRef.current.x, camY: camRef.current.y, camYaw: camRef.current.yaw, camPitch: camRef.current.pitch, moved: wasPinchRef.current,};
      return;
    }
    if (pointersRef.current.size >= 2) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      pinchRef.current = {
        active: true,
        dist: Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
        midX: (p1.x + p2.x) * 0.5,
        midY: (p1.y + p2.y) * 0.5,
        zoom: camRef.current.zoom,
        camX: camRef.current.x,
        camY: camRef.current.y,
      };
      return;
    }
    pinchRef.current = null;
    dragRef.current.active = false;
    wasPinchRef.current = false;
  };
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    userAdjustedCamRef.current = true;
    if (followMode) setFollowMode(false);
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    const nextZoom = Math.max(0.62, Math.min(3.8, camRef.current.zoom * factor));
    camRef.current = clampCamera(camRef.current.x, camRef.current.y, nextZoom);
  };
  const adjustZoom = (mult: number) => {userAdjustedCamRef.current = true; camRef.current = clampCamera(camRef.current.x, camRef.current.y, camRef.current.zoom * mult);};
  const toggleFS = () => {setIsFS((prev) => !prev); requestAnimationFrame(() => {if (!userAdjustedCamRef.current) fitCompound();});};
  const builtFacCount = snapshot.facilitySlots.filter((s) => Boolean(s.facilityId) && !s.building).length;
  const activeBuilds = player?.facility_builds || [];
  const modalSlot = selectedSlotIdx !== null ? snapshot.facilitySlots.find((s) => s.slotIdx === selectedSlotIdx) || null : null;
  const rosterCrew = player?.crew || [];
  const crewById = useMemo(() => {
    const map = new Map<string, any>();
    for (const c of rosterCrew) {if (c?.id) map.set(c.id, c);}
    return map;
  }, [rosterCrew]);
  const ownCrewCount = rosterCrew.filter((c: any) => !c.merc).length;
  const inspectedCrewRaw = inspectedCrewId ? rosterCrew.find((c: any) => c.id === inspectedCrewId) || null : null;
  const inspectedHeistAssign = useMemo(() => {
    if (!inspectedCrewId) return null;
    for (const h of player?.heists || []) {
      const hid = h?.tpl || h?.id || "op";
      if (Array.isArray(h?.crew) && h.crew.includes(inspectedCrewId)) return `heist:${hid}`;
      if (h?.sel && typeof h.sel === "object" && Object.values(h.sel).includes(inspectedCrewId)) {return `heist:${hid}`;}
    }
    return null;
  }, [player?.heists, inspectedCrewId]);
  const inspectedCrew = inspectedCrewRaw && (inspectedCrewRaw.assign || !inspectedHeistAssign) ? inspectedCrewRaw : inspectedCrewRaw ? { ...inspectedCrewRaw, assign: inspectedHeistAssign } : null;
  const inspectedSim = inspectedCrewId ? snapshot.sims.find((s) => s.id === inspectedCrewId) || null : null;
  const nowMs = Date.now();
  const hasStreetHustle2x = (activeBuffs || []).some((b: any) => b.id === "street_hustle_2x" && b.expiresAt > nowMs);
  const hasGearOverclock = (activeBuffs || []).some((b: any) => b.id === "gear_overclock" && b.expiresAt > nowMs);
  const hasGetawayBuffer = (activeBuffs || []).some((b: any) => b.id === "getaway_buffer" && b.expiresAt > nowMs);
  const hasRaidDeterrence = (activeBuffs || []).some((b: any) => b.id === "raid_deterrence" && b.expiresAt > nowMs);
  const handleEarnDirtyCedi = (amount: number) => {
    const mult = (hasStreetHustle2x ? 2 : 1) * (hasGearOverclock ? 1.25 : 1);
    const finalAmount = Math.round(amount * mult);
    act("tap", { amount: finalAmount, count: 1 });
  };
  const handleAddWantedHeat = (heatAmount: number) => {
    const heatMult = (hasGetawayBuffer ? 0.65 : 1) * (hasRaidDeterrence ? 0.8 : 1);
    act("tap", { amount: 0, count: 1, heatDelta: Math.max(0.2, Math.round(heatAmount * heatMult * 10) / 10) });
  };
  const modalZIndex = undefined;
  const viewportBody = (
    <div className={isFS ? "fixed inset-0 z-[72] flex flex-col overflow-hidden bg-[#0E131D]" : "relative w-full h-full flex-1 min-h-0 flex flex-col overflow-hidden bg-[#0E131D]"} >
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
        <EmpireDioramaCanvas camera={{ fov: 24, near: 0.5, far: 300, position: [28, 26, 28] }} className="h-full w-full" >
          <CompoundHQScene3D
            engineRef={engineRef}
            snapshot={snapshot}
            camRef={camRef}
            clampCameraRef={clampCameraRef}
            followRef={followRef}
            selectedIdRef={selectedIdRef}
            wasDragRef={wasDragRef}
            labelRefs={labelRefs}
            livePosMapRef={livePosMapRef}
            wallMode={wallMode}
            selectedSimId={selectedSimId}
            selectedSlotIdx={selectedSlotIdx}
            selectedRoomId={selectedRoomId}
            roomReadyByRoom={readyOps.byRoom}
            onSnapshot={setSnapshot}
            onSelectCrew={handleSelectCrew3D}
            onSelectSlot={handleSelectSlot3D}
            onSelectRoom={handleSelectRoom3D}
          />
        </EmpireDioramaCanvas>
        <CompoundLabelsOverlay
          labelRefs={labelRefs}
          sims={snapshot.sims}
          player={player}
          config={config}
          facilitySlots={snapshot.facilitySlots}
          roomReadyByRoom={readyOps.byRoom}
          selectedRoomId={selectedRoomId}
          selectedSlotIdx={selectedSlotIdx}
          selectedSimId={selectedSimId}
          showLabels={showLabels}
          onSelectRoom={handleSelectRoom3D}
          onSelectSlot={handleSelectSlot3D}
          onSelectCrew={handleSelectCrew3D}
        />
        <div
          className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-center justify-between gap-2"
          style={isFS ? {top: "calc(0.625rem + env(safe-area-inset-top, 0px))", left: "calc(0.625rem + env(safe-area-inset-left, 0px))", right: "calc(0.625rem + env(safe-area-inset-right, 0px))",} : undefined}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <CompoundToolbarGroup>
            {readyOps.totalReadyCount > 0 && (
              <CompoundIconButton
                onClick={() => {
                  setSelectedSlotIdx(null);
                  setSelectedRoomId(null);
                  setInspectedCrewId(null);
                  setActivePopup((p) => (p === "ops" ? null : "ops"));
                }}
                title={`Ready Items (${readyOps.totalReadyCount})`}
                active={activePopup === "ops"}
                tone={readyOps.urgentCount > 0 ? "rose" : "emerald"}
                badge={readyOps.totalReadyCount}
                badgeTone={readyOps.urgentCount > 0 ? "rose" : "emerald"}
                testId="compound-ops-btn"
              >
                {readyOps.urgentCount > 0 ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> : <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
              </CompoundIconButton>
            )}
            <CompoundIconButton
              onClick={() => {
                setSelectedSlotIdx(null);
                setSelectedRoomId(null);
                setInspectedCrewId(null);
                setActivePopup((p) => (p === "facilities" ? null : "facilities"));
              }}
              title={`Syndicate Facilities (${builtFacCount}/6)`}
              active={activePopup === "facilities"}
              tone="amber"
              badge={builtFacCount || null}
              testId="compound-facs-btn"
            >
              <Building2 className="h-3.5 w-3.5 shrink-0" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => {
                setSelectedSlotIdx(null);
                setSelectedRoomId(null);
                setInspectedCrewId(null);
                setActivePopup((p) => (p === "comms" ? null : "comms"));
              }}
              title={`Base Comms (${snapshot.commsLog.length})`}
              active={activePopup === "comms"}
              tone="neutral"
              badge={snapshot.commsLog.length || null}
              badgeTone="neutral"
              testId="compound-comms-btn"
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
            </CompoundIconButton>
            {(onOpenCrewAi || onOpenSkillTree) && <CompoundToolbarDivider />}
            {onOpenCrewAi && (
              <CompoundIconButton
                onClick={onOpenCrewAi}
                title={`Crew AI & Memorial (${crewAiCount})`}
                tone="teal"
                badge={crewAiCount || null}
                testId="mansion-crew-ai-toggle-btn"
              >
                <Users className="h-3.5 w-3.5 shrink-0" />
              </CompoundIconButton>
            )}
            {onOpenSkillTree && (
              <CompoundIconButton
                onClick={onOpenSkillTree}
                title="Boss Specialist Skill Tree"
                tone="amber"
                testId="mansion-skill-tree-toggle-btn"
              >
                <GitBranch className="h-3.5 w-3.5 shrink-0" />
              </CompoundIconButton>
            )}
          </CompoundToolbarGroup>

          <CompoundToolbarGroup>
            <CompoundIconButton
              onClick={cycleWallMode}
              title={`Wall View: ${wallMode === "see_through" ? "See-Through" : wallMode === "cutaway" ? "Cutaway" : "Full Walls"}`}
              ariaLabel="Toggle Wall Mode"
              active={wallMode !== "full"}
              tone={wallMode === "see_through" ? "teal" : "amber"}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => setShowLabels((v) => !v)}
              title={showLabels ? "Hide Pin Labels" : "Show Pin Labels"}
              active={showLabels}
              tone="amber"
            >
              <Tag className="h-3.5 w-3.5 shrink-0" />
            </CompoundIconButton>
            <CompoundIconButton onClick={fitCompound} title="Reset Camera View" tone="amber">
              <Scan className="h-3.5 w-3.5" />
            </CompoundIconButton>
            {selectedSim && (
              <CompoundIconButton
                onClick={() => setFollowMode((f) => !f)}
                title={followMode ? `Stop following ${selectedSim.name}` : `Follow ${selectedSim.name}`}
                active={followMode}
                tone="sky"
              >
                <Crosshair className="h-3.5 w-3.5 shrink-0" />
              </CompoundIconButton>
            )}
            <CompoundToolbarDivider />
            <CompoundIconButton
              onClick={toggleFS}
              title={isFS ? "Exit Fullscreen Base" : "Fullscreen Base"}
              active={isFS}
              tone="amber"
              testId="compound-toggle-fullscreen-btn"
            >
              {isFS ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </CompoundIconButton>
          </CompoundToolbarGroup>
        </div>

        <div
          className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 z-20 flex flex-col gap-1.5"
          style={isFS ? {bottom: "calc(0.625rem + env(safe-area-inset-bottom, 0px))", left: "calc(0.625rem + env(safe-area-inset-left, 0px))", right: "calc(0.625rem + env(safe-area-inset-right, 0px))",} : undefined}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="mx-auto flex w-full max-w-lg items-center justify-end">
            <CompoundCameraControls
              onZoomIn={() => adjustZoom(1.22)}
              onZoomOut={() => adjustZoom(0.82)}
              onRotate={() => rotateIso(Math.PI / 4)}
              tone="amber"
            />
          </div>
          <div className="pointer-events-auto w-full max-w-lg mx-auto" data-testid="compound-hustle-dock">
            <HustleButton
              variant="compound"
              baseAmount={10}
              onEarnDirtyCedi={handleEarnDirtyCedi}
              onAddWantedHeat={handleAddWantedHeat}
            />
          </div>
        </div>
      </div>
      {activePopup === "ops" && (
        <BottomSheet
          title="Ready Across Your Empyr"
          kicker={readyOps.totalReadyCount > 0 ? `${readyOps.totalReadyCount} Ready Item${readyOps.totalReadyCount === 1 ? "" : "s"}` : "All Clear"}
          onClose={() => setActivePopup(null)}
          testid="compound-ops-sheet"
          maxH="72dvh"
          zIndex={modalZIndex}
        >
          <div className="space-y-2 p-1">
            {readyOps.items.length > 0 ? (
              readyOps.items.map((item) => {
                const roomCfg = ROOM_OPS_CONFIG[item.roomId];
                const rowBorder =
                  item.accent === "red"
                    ? "border-red-500/50 bg-red-950/30"
                    : item.accent === "amber" ? "border-amber-500/45 bg-amber-950/20" : item.accent === "cyan" ? "border-cyan-500/45 bg-cyan-950/20" : "border-emerald-500/45 bg-emerald-950/25";
                const btnTone =
                  item.accent === "red" ? "bg-red-600 text-white" : item.accent === "amber" ? "bg-[#EA8C22] text-[#11141B]" : item.accent === "cyan" ? "bg-cyan-400 text-[#0c141c]" : "bg-emerald-500 text-[#08170f]";
                return (
                  <div key={item.id} className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 ${rowBorder}`} >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-display font-bold uppercase text-[#F4EFE1] truncate">{item.label}</span>
                        {roomCfg?.shortLabel && (
                          <span className="shrink-0 font-mono text-[10px] font-medium text-zinc-400">· {roomCfg.shortLabel}</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-300 truncate">{item.detail}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => executeRoomAction(item.actionKind, item.target)}
                      className={`btn-press shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-display font-black uppercase ${btnTone}`}
                    >
                      <span>{item.urgent ? "Handle" : "Open"}</span>
                      <ArrowRight className="h-3 w-3 shrink-0" />
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#121722] px-3.5 py-3 text-xs text-zinc-400">No pending harvests, cooks, deliveries, or alerts right now.</div>
            )}
          </div>
        </BottomSheet>
      )}
      {activePopup === "facilities" && (
        <BottomSheet title={`Facility Bays (${builtFacCount}/6)`} kicker="South Annex Syndicate Facility Bays" onClose={() => setActivePopup(null)} testid="compound-facilities-sheet" zIndex={modalZIndex} >
          <div className="space-y-2.5 p-1">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#111622] px-3 py-2">
              <div className="min-w-0">
                <div className="font-display text-xs font-black uppercase text-[#F4EFE1]">South Annex Facility Bays ({builtFacCount}/6)</div>
                <div className="text-[10.5px] text-zinc-400">Tap any bay on the compound map or below to build, upgrade, repair, or station crew.</div>
              </div>
              {activeBuilds.length > 0 && (() => {
                const quote = pendingCompletion(player, useGame.getState().now());
                const short = big(player?.clean) < big(quote.cost);
                return (
                  <button
                    type="button"
                    disabled={short}
                    onClick={() => {act("complete_all_pending", {}, {onResult: () => {toast.success(`Completed ${quote.running} running task${quote.running === 1 ? "" : "s"} for GH₵${quote.cost.toLocaleString()}`);},});}}
                    className="btn-press shrink-0 inline-flex items-center gap-1 rounded-lg border border-amber-400/60 bg-[#EA8C22] px-2.5 py-1.5 text-[10px] font-black uppercase text-[#11141B] disabled:opacity-50"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Complete All</span>
                  </button>
                );
              })()}
            </div>
            <div className="space-y-2.5">
              {snapshot.facilitySlots.map((slot) => (
                <div key={slot.slotIdx} className="space-y-1">
                  <div className="flex items-center justify-between px-0.5 font-mono text-[10px] font-bold uppercase text-zinc-400">
                    <span> Bay {slot.slotIdx + 1} · {slot.facName || "Empty Pad"} </span>
                    <button type="button" onClick={() => {setActivePopup(null); setSelectedSlotIdx(slot.slotIdx);}} className="text-amber-300 hover:underline" > Inspect Bay </button>
                  </div>
                  <SyndicateFacilitySlotEditor slotIdx={slot.slotIdx} />
                </div>
              ))}
            </div>
          </div>
        </BottomSheet>
      )}
      {activePopup === "comms" && (
        <BottomSheet
          title={`Base Comms (${snapshot.commsLog.length})`}
          kicker={`Syndicate HQ · ${WEATHER_LABELS[snapshot.weather]}`}
          onClose={() => setActivePopup(null)}
          testid="compound-comms-sheet"
          zIndex={modalZIndex}
        >
          <div className="space-y-1.5 p-1">
            {snapshot.commsLog.length > 0 ? (
              snapshot.commsLog.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-xl border px-3 py-2 text-[11px] ${
                    entry.tone === "tense"
                      ? "border-red-500/45 bg-red-950/30 text-red-100"
                      : entry.tone === "tactical" ? "border-amber-500/40 bg-amber-950/25 text-amber-100" : "border-white/10 bg-[#111622] text-zinc-200"
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase text-zinc-400">
                    <span className="text-amber-300">{entry.speaker}</span>
                    <span className="tabular-nums">{entry.simTimeLabel}</span>
                  </div>
                  <p className="mt-0.5 font-medium text-[#F4EFE1]">{entry.text}</p>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#111622] px-3 py-2.5 text-xs text-zinc-400">Compound radio is quiet. Operatives will report activity here.</div>
            )}
          </div>
        </BottomSheet>
      )}
      {selectedSlotIdx !== null && (() => {
        const slot = modalSlot;
        const facId = slot?.facilityId || null;
        const slotCrew = snapshot.sims.filter((s) => s.assignedFacilitySlotIdx === selectedSlotIdx);
        const quickActions: { label: string; icon: ReactNode; onClick: () => void }[] = [];
        if (facId && !slot?.building) {
          const jump = (opKey: string) => () => {setSelectedSlotIdx(null); setActiveOpOverlay(opKey);};
          if (facId === "infirmary") {quickActions.push({label: "Open Medical Clinic", icon: <HeartPulse className="h-3.5 w-3.5 shrink-0" />, onClick: jump("medical"),});} else if (facId === "vault") {quickActions.push({label: "Open Syndicate Vault", icon: <Lock className="h-3.5 w-3.5 shrink-0" />, onClick: () => {setSelectedSlotIdx(null); setActiveCompoundModal("vault");},});} else if (facId === "armoury") {
            quickActions.push(
              {label: "Armory Inventory", icon: <Shield className="h-3.5 w-3.5 shrink-0" />, onClick: jump("inventory"),},
              {label: "Gear Forge", icon: <Wrench className="h-3.5 w-3.5 shrink-0" />, onClick: jump("workshop"),}
            );
          } else if (facId === "radio_tower") {
            quickActions.push(
              {label: "Rivals Intel", icon: <Radio className="h-3.5 w-3.5 shrink-0" />, onClick: jump("rivals"),},
              {label: "Raid Alerts", icon: <Siren className="h-3.5 w-3.5 shrink-0" />, onClick: jump("rivalevents"),}
            );
          } else if (facId === "barracks") {quickActions.push({label: "Crew Roster", icon: <Users className="h-3.5 w-3.5 shrink-0" />, onClick: jump("crew"),});} else if (facId === "walls") {
            quickActions.push(
              {label: "Heat & Defense", icon: <ShieldCheck className="h-3.5 w-3.5 shrink-0" />, onClick: jump("heat"),},
              {label: "Raid Alerts", icon: <Siren className="h-3.5 w-3.5 shrink-0" />, onClick: jump("rivalevents"),}
            );
          } else if (facId === "generator") {quickActions.push({label: "Boss Perks & Base", icon: <Zap className="h-3.5 w-3.5 shrink-0" />, onClick: jump("skills"),});}
        }
        return (
          <BottomSheet
            title={slot?.facName ? `${slot.facName}` : `Build Facility · Bay ${selectedSlotIdx + 1}`}
            kicker={`South Annex · Facility Bay ${selectedSlotIdx + 1}`}
            onClose={() => setSelectedSlotIdx(null)}
            testid="compound-facility-plot-sheet"
            zIndex={modalZIndex}
          >
            <div className="space-y-3">
              <SyndicateFacilitySlotEditor slotIdx={selectedSlotIdx} directBuildOnEmpty />
              {quickActions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Facility Operations</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {quickActions.map((qa) => (
                      <button
                        key={qa.label}
                        type="button"
                        onClick={qa.onClick}
                        className="btn-press flex items-center justify-between gap-2 rounded-lg border border-amber-400/70 bg-[#EA8C22] px-3 py-2 text-[11px] font-display font-bold uppercase tracking-wide text-[#11141B] transition-colors hover:bg-amber-400"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">{qa.icon}<span className="truncate">{qa.label}</span></span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {slotCrew.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Operatives On Site ({slotCrew.length})</div>
                  <div className="space-y-1">
                    {slotCrew.map((sim) => {
                      const crewObj = crewById.get(sim.id) || null;
                      return (
                        <button
                          key={sim.id}
                          type="button"
                          onClick={() => {
                            setSelectedSlotIdx(null);
                            setSelectedSimId(sim.id);
                            setInspectedCrewId(sim.id);
                          }}
                          className="btn-press w-full flex items-center justify-between gap-2 rounded-lg border border-white/[0.1] bg-[#151A26] px-2.5 py-2 text-left transition-colors hover:border-[#EA8C22]/60"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {crewObj && (
                              <Portrait
                                crew={crewObj}
                                player={player}
                                config={config}
                                gender={crewObj.look?.gender || crewObj.gender}
                                size={28}
                                className="!rounded-[4px] !border !border-[#16181D] !shadow-none !bg-[#1A1E26]"
                              />
                            )}
                            <div className="min-w-0"><div className="text-xs font-black text-zinc-100 truncate">{sim.name}</div><div className="text-[10px] font-mono text-zinc-400 truncate">{sim.actionLabel}</div></div>
                          </div>
                          <span className="shrink-0 text-[10px] font-black uppercase text-[#EA8C22]">Inspect →</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </BottomSheet>
        );
      })()}
      {inspectedCrew && (() => {
        const c = inspectedCrew;
        const isAssigned = Boolean(c.assign);
        const missionLocked = Boolean(
          c.assign && (c.assign.startsWith("heist") || c.assign.startsWith("listed") || c.assign.startsWith("build:") || c.assign.startsWith("trafficking:") || c.assign.startsWith("project:"))
        );
        const isLastPermanent = !c.merc && ownCrewCount <= 1;
        const isUnavailable = Boolean(isAssigned || c.status === "kidnapped" || c.injury || (c.injured_until && c.injured_until > now));
        const st = statusOf(c, now, config, player);
        const unavailableTitle = isAssigned ? `Busy (${st.label}) — unassign first` : st.label;
        const liveTrack = inspectedSim ? livePosMapRef.current.get(inspectedSim.id) : null;
        const liveAreaName = liveTrack ? getFlatAreaLabel(liveTrack.x, liveTrack.z) : inspectedSim ? formatFloorCode(inspectedSim.floor) : "Compound HQ";
        return (
          <BottomSheet
            title={c.name}
            kicker={inspectedSim ? `${liveAreaName} · ${inspectedSim.actionLabel}` : "Syndicate Operative"}
            onClose={() => setInspectedCrewId(null)}
            testid="compound-crew-sheet"
            zIndex={modalZIndex}
          >
            <div className="space-y-2.5">
              {inspectedSim && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.1] bg-[#151A26] px-2.5 py-1.5 text-[11px] text-[#F4EFE1]">
                  <div className="min-w-0 truncate font-mono">
                    <span className="font-bold text-[#EA8C22]">{liveAreaName}</span>
                    <span className="mx-1.5 text-zinc-500">·</span>
                    <span className="font-medium text-zinc-200">{inspectedSim.actionLabel}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSimId(c.id);
                      setFollowMode(true);
                      setInspectedCrewId(null);
                    }}
                    className="btn-press shrink-0 inline-flex h-7 items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/15 px-2 text-[10px] font-display font-bold uppercase tracking-wide text-sky-200 transition-colors hover:bg-sky-500/25"
                  >
                    <Crosshair className="h-3 w-3 shrink-0" />
                    <span>Follow</span>
                  </button>
                </div>
              )}
              <CrewCard
                c={c}
                onInspectLoadout={(member: any) => {setLoadoutCrew(member); setLoadoutSlot("primary");}}
                onPickSlot={(member: any, slotId: string) => {setLoadoutCrew(member); setLoadoutSlot(slotId);}}
                onManagePay={setPayCrew}
                onStation={setStationCrew}
              >
                <div className="mt-3 pt-2.5 border-t border-zinc-800/80 flex items-center justify-end gap-1.5">
                  <Btn
                    variant={c.assign === "defense" ? "gold" : c.assign ? "green" : "zinc"}
                    className="w-9 h-9 !p-0 justify-center shrink-0"
                    title={c.arch === "enforcer" ? `Station Duty (${st.label}): Tap to station at Defense, Fronts, Hustles, or Facilities` : `Station Duty (${st.label}): Tap to station at Fronts, Hustles, or Facilities (Defense is Enforcers only)`}
                    disabled={Boolean(missionLocked || c.status === "kidnapped" || c.injury || (c.injured_until && c.injured_until > now))}
                    onClick={() => {if (missionLocked) {toast.error(`${c.name} is on an active operation`); return;} setStationCrew(c);}}
                  >
                    {c.assign === "defense" ? (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#16181D]" strokeWidth={2.5} />
                    ) : c.assign?.startsWith("front:") ? (
                      <Store className="h-4 w-4 shrink-0 text-[#FFFDF8]" strokeWidth={2.4} />
                    ) : c.assign?.startsWith("hustle:") ? (
                      <Briefcase className="h-4 w-4 shrink-0 text-[#FFFDF8]" strokeWidth={2.4} />
                    ) : c.assign?.startsWith("facility:") ? (
                      <Building2 className="h-4 w-4 shrink-0 text-[#FFFDF8]" strokeWidth={2.4} />
                    ) : (
                      <Shield className="h-4 w-4 shrink-0 text-[#9A4B06] dark:text-gold" strokeWidth={2.4} />
                    )}
                  </Btn>
                  {(c.injury || (c.injured_until && c.injured_until > now)) && (() => {
                    const isLockup = (c as any).combat_recovery?.status === "LOCKUP";
                    const remSec = Math.max(0, Math.ceil((c.injured_until || now) - now));
                    return (
                      <Btn
                        variant={isLockup ? "gold" : "red"}
                        className="w-9 h-9 !p-0 justify-center shrink-0"
                        title={isLockup ? `Police Lockup: Post Bail (GH₵${fastHealCost(c, now).toLocaleString()} clean)` : `Clinic Recovery: Serving ${dur(remSec)} recovery time`}
                        onClick={() => {
                          if (!isLockup) {
                            toast.info(`${c.name} must serve Clinic Recovery (${dur(remSec)} remaining).`);
                            setActiveOpOverlay("medical");
                            return;
                          }
                          const cost = fastHealCost(c, now);
                          confirmAction(
                            "Post Precinct Bail?",
                            `Post GH₵${cost.toLocaleString()} clean cedis bail to release ${c.name} from Police Lockup?`,
                            () => {act("heal_crew", { cid: c.id }, {onResult: () => toast.success(`${c.name} bailed out and returned to active duty!`),});}
                          );
                        }}
                      >
                        <HeartPulse className="h-4 w-4 shrink-0 text-[#FFFDF8]" strokeWidth={2.5} />
                      </Btn>
                    );
                  })()}
                  <Btn
                    variant="zinc"
                    className="w-9 h-9 !p-0 justify-center shrink-0"
                    title={c.merc ? "Rented mercenaries cannot be trained" : isUnavailable ? unavailableTitle : "Train Operative with AP"}
                    disabled={isUnavailable || c.merc}
                    onClick={() => setTrainingCrew(c)}
                  >
                    <Dumbbell className="h-4 w-4 shrink-0 text-[#9A4B06] dark:text-gold" strokeWidth={2.4} />
                  </Btn>
                  <Btn
                    variant="zinc"
                    className="w-9 h-9 !p-0 justify-center shrink-0"
                    title={c.merc ? "Rented mercenaries cannot be rented out" : isUnavailable ? unavailableTitle : "Rent out on Mercenary Market"}
                    disabled={isUnavailable || c.merc}
                    onClick={() => setRentingCrew(c)}
                  >
                    <Handshake className="h-4 w-4 shrink-0 text-[#075985] dark:text-sky-400" strokeWidth={2.4} />
                  </Btn>
                  <Btn
                    variant="red"
                    className="w-9 h-9 !p-0 justify-center shrink-0"
                    title={isLastPermanent ? "Cannot fire your last permanent crew member" : missionLocked ? `Busy (${st.label}) — cannot dismiss right now` : c.merc ? "Return Rented Mercenary" : "Fire Crew Operative"}
                    disabled={Boolean(missionLocked || c.status === "kidnapped" || isLastPermanent)}
                    onClick={() => {
                      if (missionLocked) {toast.error(`${c.name} is on an active operation`); return;}
                      if (c.merc) {
                        const isPlayerCrew = Boolean(c.owner_id && c.owner_id !== "system_npc");
                        const targetLabel = isPlayerCrew ? c.owner_name || "their syndicate owner" : "the merchant page";
                        confirmAction("Return Mercenary?", `Send back ${c.name} to ${targetLabel}?`, async () => {
                          if (isPlayerCrew && c.listing_id) {await returnRentedCrewToMarket(c.listing_id).catch(() => {});}
                          act("dismiss_crew", { crew_id: c.id });
                          setInspectedCrewId(null);
                          toast.success(`${c.name} returned to ${targetLabel}.`);
                        });
                      } else {
                        confirmAction(
                          "Fire Crew Operative?",
                          `Are you sure you want to dismiss ${c.name}? Any equipped gear will return to your armory.`,
                          () => {act("dismiss_crew", { crew_id: c.id }); setInspectedCrewId(null);}
                        );
                      }
                    }}
                  >
                    <X className="h-4 w-4 shrink-0 text-[#FFFDF8]" strokeWidth={2.75} />
                  </Btn>
                </div>
              </CrewCard>
            </div>
          </BottomSheet>
        );
      })()}
      {selectedRoomId && (() => {
        const room = CUTAWAY_ROOMS.find((r) => r.id === selectedRoomId);
        if (!room) return null;
        const flatRoom = FLAT_ROOM_BY_ID[room.id];
        const roomOps = ROOM_OPS_CONFIG[room.id];
        const roomReady = readyOps.byRoom[room.id];
        const roomStations = STATION_LIST.filter((s) => s.roomId === room.id);
        const simsInRoom = snapshot.sims.filter((s) => {
          const lp = livePosMapRef.current.get(s.id);
          if (lp && flatRoom) {return (lp.x >= flatRoom.x1 - 0.35 && lp.x <= flatRoom.x2 + 0.35 && lp.z >= flatRoom.z1 - 0.35 && lp.z <= flatRoom.z2 + 0.35);}
          return s.floor === room.floor && s.x >= room.x - 10 && s.x <= room.x + room.w + 10;
        });
        return (
          <BottomSheet
            title={roomOps?.title || room.title}
            kicker={`Command HQ · ${roomOps?.roleTag || flatRoom?.shortLabel || "Wing"}`}
            onBack={() => setSelectedRoomId(null)}
            onClose={() => setSelectedRoomId(null)}
            hideCloseButton
            testid="compound-room-sheet"
            maxH="72dvh"
            zIndex={modalZIndex}
          >
            <div className="space-y-3">
              {room.id === "jollof_kitchen" ? (
                <RoomSheetErrorBoundary key="jollof-kitchen">
                  <Suspense fallback={null}>
                    <JollofBuffsHub player={player} activeBuffs={activeBuffs} now={now} />
                  </Suspense>
                </RoomSheetErrorBoundary>
              ) : (
                <>
                  {room.id === "front_ops" && (
                    <RoomSheetErrorBoundary key="boss-den-heist-prep">
                      <Suspense fallback={null}>
                        <HeistPrepWarRoomHub
                          player={player}
                          config={config}
                          now={now}
                          onOpenHeists={() => executeRoomAction("tab", "heists")}
                          onOpenRecruit={() => executeRoomAction("more", "mercs")}
                        />
                      </Suspense>
                    </RoomSheetErrorBoundary>
                  )}
                  {room.id === "boxing_gym" && (
                    <RoomSheetErrorBoundary key="boxing-gym-dojo">
                      <Suspense fallback={null}>
                        <GymDojoHub
                          player={player}
                          config={config}
                          now={now}
                          onOpenCrew={() => executeRoomAction("tab", "crew")}
                          onLaunchDojo={(playerCrewId, cpuCrewId) => {
                            const payload = buildDojoArenaPayload(player, playerCrewId, cpuCrewId, Math.floor(now));
                            if (!payload) {
                              toast.error("Need 2 free crew members to start a Dojo spar.");
                              return;
                            }
                            setSelectedRoomId(null);
                            openTacticalArena(payload);
                          }}
                        />
                      </Suspense>
                    </RoomSheetErrorBoundary>
                  )}
                  {roomReady && roomReady.items.length > 0 && (
                    <div className="space-y-1.5">
                      {roomReady.items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => executeRoomAction(item.actionKind, item.target)}
                          className={`btn-press flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                            item.urgent ? "border-red-500/60 bg-red-950/35 hover:border-red-400" : "border-emerald-500/50 bg-emerald-950/30 hover:border-emerald-400"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-display text-xs font-black uppercase text-[#F4EFE1] truncate">{item.label}</div>
                            <div className="text-[10.5px] text-zinc-300 truncate">{item.detail}</div>
                          </div>
                          <span
                            className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-display text-[10px] font-black uppercase ${
                              item.urgent ? "bg-red-500 text-white" : "bg-emerald-500 text-[#07130d]"
                            }`}
                          >
                            <Play className="h-3 w-3 shrink-0 fill-current" />
                            <span>{item.urgent ? "Handle" : "Claim"}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {roomOps && roomOps.actions.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">Room Actions</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {roomOps.actions.map((action) => {
                          const targetKey = action.target?.toLowerCase() || "";
                          const isHqLocal = targetKey === "hq_syndicate_lab" || targetKey === "strap_forge" || targetKey === "burner_den";
                          const actionFog = targetKey && !isHqLocal ? getBuildingFogLockInfo(targetKey, player?.player_plots, player?.area_don) : null;
                          const isFogLocked = Boolean(actionFog?.locked);
                          const isPrimary = action.emphasis === "primary";
                          const isEmerald = action.emphasis === "emerald";
                          return (
                            <button
                              key={action.id}
                              type="button"
                              onClick={() => executeRoomAction(action.kind, action.target)}
                              className={`btn-press flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                                isFogLocked
                                  ? "border-amber-500/35 bg-[#121620] text-zinc-400 opacity-75 hover:border-amber-400/55"
                                  : isPrimary
                                    ? "border-[#EA8C22]/70 bg-[#EA8C22] text-[#11141B] hover:bg-[#f59e0b]"
                                    : isEmerald ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30" : "border-white/10 bg-[#151A26] text-[#F4EFE1] hover:border-[#EA8C22]/60"
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-display text-[11px] font-black uppercase leading-tight truncate">{action.label}</div>
                                <div className={`mt-0.5 text-[10px] truncate ${isFogLocked ? "text-amber-300/90 font-mono" : isPrimary ? "text-[#11141B]/75 font-semibold" : "text-zinc-400"}`} >
                                  {isFogLocked && actionFog ? `Locked · Plot #${actionFog.plotNumber}` : action.sublabel}
                                </div>
                              </div>
                              {isFogLocked ? (
                                <Lock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                              ) : (
                                <Play className={`h-3.5 w-3.5 shrink-0 ${isPrimary ? "fill-current" : "opacity-80"}`} />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
              <div className="border-t border-white/[0.08] pt-3 text-xs text-zinc-300">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA8C22]">Crew Inside ({simsInRoom.length})</span>
                  <span className="font-mono text-[10px] uppercase text-zinc-500">{flatRoom?.shortLabel || room.title}</span>
                </div>
                {simsInRoom.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {simsInRoom.map((s) => {
                      const crewObj = crewById.get(s.id) || null;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSelectCrew3D(s.id)}
                          title={`${s.name} — ${s.actionLabel}`}
                          className="btn-press flex items-center gap-2 rounded-lg border border-white/10 bg-[#151A26] p-1.5 pr-2.5 text-left transition-colors hover:border-[#EA8C22]/70"
                        >
                          {crewObj ? (
                            <Portrait
                              crew={crewObj}
                              player={player}
                              config={config}
                              gender={crewObj.look?.gender || crewObj.gender}
                              size={30}
                              className="!rounded-[4px] !border !border-[#16181D] !shadow-none !bg-[#1A1E26] shrink-0"
                            />
                          ) : (
                            <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[4px] bg-[#1A1E26] text-amber-300"><Users className="h-4 w-4" /></span>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1 font-display text-[11px] font-bold text-[#F4EFE1]">
                              <span className="truncate max-w-[100px]">{s.name}</span>
                              {crewObj?.lvl ? <span className="font-mono text-[9px] text-[#EA8C22] shrink-0">L{crewObj.lvl}</span> : null}
                            </div>
                            <div className="truncate font-mono text-[9.5px] text-zinc-400 max-w-[120px]">{s.actionLabel}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-1 text-[11px] text-zinc-500">None assigned.</p>
                )}
              </div>
              {snapshot.sims.length > 0 && roomStations.length > 0 && (
                <div className="border-t border-white/[0.08] pt-3 space-y-2">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">Send Crew</div>
                  <div className="flex flex-wrap gap-1.5">
                    {snapshot.sims.map((sim) => {
                      const crewObj = crewById.get(sim.id) || null;
                      return (
                        <button
                          key={sim.id}
                          type="button"
                          title={`Send ${sim.name} here`}
                          onClick={() => {
                            const targetSt = roomStations[0];
                            const res = engineRef.current.commandSimToStation(sim.id, targetSt.id);
                            setSnapshot(engineRef.current.getSnapshot());
                            if (res.ok) {
                              toast.success(res.message);
                              setSelectedSimId(sim.id);
                              setSelectedRoomId(null);
                            } else {toast.error(res.message);}
                          }}
                          className="btn-press inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#151A26] px-2 py-1.5 text-[11px] font-bold text-[#F4EFE1] transition-colors hover:border-[#EA8C22] hover:text-[#EA8C22]"
                        >
                          {crewObj ? (
                            <Portrait
                              crew={crewObj}
                              player={player}
                              config={config}
                              gender={crewObj.look?.gender || crewObj.gender}
                              size={24}
                              className="!rounded-[4px] !border !border-[#16181D] !shadow-none !bg-[#1A1E26] shrink-0"
                            />
                          ) : (
                            <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-[4px] bg-[#1A1E26] text-amber-300"><Users className="h-3.5 w-3.5" /></span>
                          )}
                          <span className="max-w-[96px] truncate">{sim.name}</span>
                          {crewObj?.lvl ? <span className="font-mono text-[9px] text-[#EA8C22] shrink-0">L{crewObj.lvl}</span> : null}
                          <ArrowRight className="h-3 w-3 shrink-0 opacity-70" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </BottomSheet>
        );
      })()}
      {loadoutCrew && (
        <CrewLoadoutSheet
          crew={loadoutCrew}
          initialSlot={loadoutSlot}
          onClose={() => setLoadoutCrew(null)}
          onOpenInventory={() => {
            setLoadoutCrew(null);
            setInspectedCrewId(null);
            setActiveOpOverlay("crew");
          }}
        />
      )}
      {rentingCrew && <RentOut c={rentingCrew} onClose={() => setRentingCrew(null)} />}
      {trainingCrew && <TrainSheet c={trainingCrew} onClose={() => setTrainingCrew(null)} />}
      {payCrew && <PayMoraleSheet c={payCrew} onClose={() => setPayCrew(null)} />}
      {stationCrew && <CrewStationSheet c={stationCrew} onClose={() => setStationCrew(null)} />}
      <CompoundOperationOverlay opKey={activeOpOverlay} onClose={() => setActiveOpOverlay(null)} onOpenFronts={() => setActiveCompoundModal("fronts")} zIndex={modalZIndex} />
      {activeCompoundModal === "vault" && (
        <BottomSheet title="Safehouse Vault" kicker="Dirty Cash Shield & Raid Protection" onClose={() => setActiveCompoundModal(null)} testid="compound-vault-sheet" maxH="78dvh" zIndex={modalZIndex} >
          <Suspense fallback={null}>
            <Vault />
          </Suspense>
        </BottomSheet>
      )}
      {activeCompoundModal === "locker" && (
        <BottomSheet title="Crew Armory & Locker" kicker="Weapons, Armor & Squad Loadouts" onClose={() => setActiveCompoundModal(null)} testid="compound-locker-sheet" maxH="78dvh" zIndex={modalZIndex} >
          <Suspense fallback={null}>
            <Locker />
          </Suspense>
        </BottomSheet>
      )}
      {activeCompoundModal === "fronts" && (
        <Suspense fallback={null}>
          <AllPlotsManagerSheet isOpen onClose={() => setActiveCompoundModal(null)} zIndex={modalZIndex} />
        </Suspense>
      )}
      {Boolean(smuggleTarget) && (
        <Suspense fallback={null}>
          <SmugglingMiniGameModal
            open
            cargo={smuggleTarget}
            onClose={() => setSmuggleTarget(null)}
            onComplete={(qtySold: number, heatLevel: number) => {
              let resultPayload = null;
              act(
                "smuggle_all_stash",
                { amount: qtySold, heatLevel },
                {onResult: (r: any) => {resultPayload = r || null; if (r) {toast.success(`Smuggled ${r.sold}x Empyr Stash for ${cedi(r.payout || r.cash)} dirty cedis (+${r.heatDelta ?? 10} Heat)!`);}},}
              );
              return resultPayload;
            }}
            onFail={(qtyLost: number, _cashout: any, heatLevel: number) => {
              let resultPayload = null;
              act(
                "smuggle_all_stash",
                { amount: qtyLost, forfeited: true, heatLevel },
                {
                  onResult: (r: any) => {
                    resultPayload = r || null;
                    if (r) {
                      if ((r.remaining ?? 0) > 0) {
                        const updatedSummary = getCombinedStashSummary(useGame.getState().player);
                        setSmuggleTarget((prev: any) => prev ? {...prev, maxQty: updatedSummary.totalCount || r.remaining, unitPrice: updatedSummary.unitPrice || prev.unitPrice,} : null);
                      }
                      toast.error(`Busted! Lost ${r.lost}x Empyr Stash (${cedi(r.lostValue)}) to police (+${r.heatDelta ?? 10} Heat).`);
                    }
                  },
                }
              );
              return resultPayload;
            }}
          />
        </Suspense>
      )}
    </div>
  );
  if (isFS && typeof document !== "undefined") {return createPortal(viewportBody, document.body);}
  return viewportBody;
}
