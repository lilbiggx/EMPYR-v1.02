import React, { memo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import {BedDouble, Briefcase, Building2, Car, Crosshair, Dumbbell, Flame, Hammer, HeartPulse, Lock, Plus, Radio, Shield, Sofa, User, Zap,} from "lucide-react";
import type { CompoundSim, FacilitySlotSnapshot, RoomId } from "../../types/compoundHQ";
import { FLAT_FACILITY_BAYS, FLAT_ROOMS } from "./flatHQNav";
import { ROOM_OPS_CONFIG, type RoomReadySummary } from "./compoundOpsHub";
import { Portrait } from "../game/v9";
import { WorldPinAnchor } from "../three/MapPinGlyph";
export interface CompoundLabelRefs {
  rooms: Record<string, HTMLButtonElement | null>;
  bays: Record<number, HTMLButtonElement | null>;
  sims: Record<string, HTMLButtonElement | null>;
}
export interface LiveSimTrack {
  x: number;
  y?: number;
  z: number;
  verb?: string;
}
const ROOM_PIN_ICON: Record<RoomId, React.ComponentType<any>> = {
  syndicate_vault: Lock,
  front_ops: Briefcase,
  wiretap_lab: Radio,
  tactical_armory: Crosshair,
  boxing_gym: Dumbbell,
  bunk_quarters: BedDouble,
  bathroom_bay: HeartPulse,
  jollof_kitchen: Flame,
  armored_gatehouse: Shield,
  crew_lounge: Sofa,
  generator_sobolo: Zap,
  getaway_garage: Car,
};
const _projVec = new THREE.Vector3();
const _worldVec = new THREE.Vector3();
export const CompoundLabelProjector = memo(function CompoundLabelProjector({labelRefs, livePosMapRef, sims,}: {labelRefs: React.MutableRefObject<CompoundLabelRefs>; livePosMapRef: React.MutableRefObject<Map<string, LiveSimTrack>>; sims: CompoundSim[];}) {
  const { camera, size } = useThree();
  const prevPosRef = React.useRef<Record<string, { x: number; y: number; s: number; vis: boolean }>>({});
  useFrame(() => {
    const w = size.width;
    const h = size.height;
    if (w <= 0 || h <= 0) return;
    const refs = labelRefs.current;
    const prevMap = prevPosRef.current;
    const projectEl = (
      key: string,
      el: HTMLButtonElement | null | undefined,
      wx: number,
      wy: number,
      wz: number,
      zBoost = 0
    ) => {
      if (!el) return;
      _worldVec.set(wx, wy, wz);
      const dist = camera.position.distanceTo(_worldVec);
      _projVec.copy(_worldVec).project(camera);
      const inFront = _projVec.z >= -1 && _projVec.z <= 1;
      const px = (_projVec.x * 0.5 + 0.5) * w;
      const py = (-_projVec.y * 0.5 + 0.5) * h;
      const inView = inFront && px > 24 && px < w - 24 && py > 46 && py < h - 22;
      const prev = prevMap[key];
      if (!inView) {
        if (!prev || prev.vis) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          prevMap[key] = { x: -9999, y: -9999, s: 1, vis: false };
        }
        return;
      }
      const depthScale = Math.max(0.84, Math.min(1.08, 1.16 - dist * 0.0085));
      const zOrder = Math.max(2, Math.min(95, Math.round((1 - _projVec.z) * 90))) + zBoost;
      const zStr = String(zOrder);
      if (el.style.zIndex !== zStr) {el.style.zIndex = zStr;}
      if (
        !prev || !prev.vis || Math.abs(px - prev.x) > 0.5 || Math.abs(py - prev.y) > 0.5 || Math.abs(depthScale - prev.s) > 0.015
      ) {
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%) scale(${depthScale.toFixed(3)})`;
        if (!prev || !prev.vis) {el.style.opacity = "1"; el.style.pointerEvents = "auto";}
        prevMap[key] = { x: px, y: py, s: depthScale, vis: true };
      }
    };
    for (let i = 0; i < FLAT_ROOMS.length; i++) {
      const r = FLAT_ROOMS[i];
      const cx = (r.x1 + r.x2) * 0.5;
      const cz = (r.z1 + r.z2) * 0.5;
      projectEl(`r_${r.id}`, refs.rooms[r.id], cx, 2.25, cz - 0.15, 0);
    }
    for (let i = 0; i < FLAT_FACILITY_BAYS.length; i++) {
      const b = FLAT_FACILITY_BAYS[i];
      const cx = (b.x1 + b.x2) * 0.5;
      const cz = (b.z1 + b.z2) * 0.5;
      projectEl(`b_${b.slotIdx}`, refs.bays[b.slotIdx], cx, 1.88, cz - 0.35, 2);
    }
    const posMap = livePosMapRef.current;
    for (let i = 0; i < sims.length; i++) {
      const sim = sims[i];
      const lp = posMap.get(sim.id);
      if (!lp) continue;
      const headY = (lp.y ?? 0.05) + 1.85;
      projectEl(`s_${sim.id}`, refs.sims[sim.id], lp.x, headY, lp.z, 12);
    }
  });
  return null;
});
export interface CompoundLabelsOverlayProps {
  labelRefs: React.MutableRefObject<CompoundLabelRefs>;
  sims: CompoundSim[];
  player?: any;
  config?: any;
  facilitySlots: FacilitySlotSnapshot[];
  roomReadyByRoom?: Record<RoomId, RoomReadySummary>;
  selectedRoomId: RoomId | null;
  selectedSlotIdx: number | null;
  selectedSimId: string | null;
  showLabels?: boolean;
  onSelectRoom: (roomId: RoomId) => void;
  onSelectSlot: (slotIdx: number) => void;
  onSelectCrew: (id: string) => void;
}
export const CompoundLabelsOverlay = memo(function CompoundLabelsOverlay({
  labelRefs,
  sims,
  player,
  config,
  facilitySlots,
  roomReadyByRoom,
  selectedRoomId,
  selectedSlotIdx,
  selectedSimId,
  showLabels = false,
  onSelectRoom,
  onSelectSlot,
  onSelectCrew,
}: CompoundLabelsOverlayProps) {
  const crewById = React.useMemo(() => {
    const map = new Map<string, any>();
    for (const c of player?.crew || []) {if (c?.id) map.set(c.id, c);}
    return map;
  }, [player?.crew]);
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
      {FLAT_ROOMS.map((room) => {
        const cfg = ROOM_OPS_CONFIG[room.id];
        const ready = roomReadyByRoom?.[room.id];
        const hasReady = Boolean(ready && ready.count > 0);
        const isUrgent = Boolean(ready?.urgent);
        const isSelected = selectedRoomId === room.id;
        const Icon = ROOM_PIN_ICON[room.id] || Building2;
        const accent = isUrgent ? "#EF4444" : hasReady ? "#22C55E" : cfg?.accentHex || room.accentColor || "#F59E0B";
        const label = cfg?.shortLabel || room.shortLabel;
        const expanded = showLabels || isSelected;
        return (
          <button
            key={`room_pin_${room.id}`}
            ref={(el) => {labelRefs.current.rooms[room.id] = el;}}
            type="button"
            title={`${cfg?.title || room.shortLabel}${hasReady ? ` (${ready!.count} Ready)` : ""}`}
            aria-label={cfg?.title || room.shortLabel}
            data-testid={`compound-room-pin-${room.id}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {e.stopPropagation(); onSelectRoom(room.id);}}
            style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
            className="group absolute left-0 top-0 flex flex-col items-center cursor-pointer focus:outline-none"
          >
            <div
              className={`comic-dark relative flex items-center justify-center rounded-[11px] border transition-transform duration-150 ${
                expanded ? "gap-1.5 px-2 py-[4px] pr-2.5" : "h-[32px] w-[32px]"
              } ${isSelected ? "scale-105" : "group-hover:scale-110 group-active:scale-95"}`}
              style={{
                background: `linear-gradient(180deg, ${accent}34 0%, rgba(11, 15, 23, 0.90) 100%)`,
                borderWidth: "1.5px",
                borderColor: isSelected ? "#FACC15" : `${accent}DD`,
                color: isSelected ? "#FEF08A" : accent,
                boxShadow: isSelected
                  ? "inset 0 1px 0 rgba(255,255,255,0.22), 0 0 16px rgba(250,204,21,0.52), 0 4px 12px rgba(0,0,0,0.52)"
                  : hasReady ? `inset 0 1px 0 rgba(255,255,255,0.18), 0 0 14px ${accent}66, 0 4px 11px rgba(0,0,0,0.50)` : `inset 0 1px 0 rgba(255,255,255,0.14), 0 0 10px ${accent}30, 0 4px 10px rgba(0,0,0,0.46)`,
              }}
            >
              {hasReady && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-[#0B0F17] px-1 font-mono text-[8.5px] font-black leading-none tabular-nums ${
                    isUrgent ? "bg-red-500 text-white" : "bg-emerald-400 text-[#07130d]"
                  }`}
                >
                  {ready!.count}
                </span>
              )}
              <Icon className="h-[15px] w-[15px] shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]" strokeWidth={2.35} fill={accent} fillOpacity={0.2} />
              {expanded && (<span className="font-display text-[9.5px] font-bold uppercase tracking-[0.04em] text-[#F6F5F0] whitespace-nowrap leading-none"> {label} </span>)}
            </div>
            <WorldPinAnchor accent={accent} isSelected={isSelected} isReady={hasReady} />
          </button>
        );
      })}
      {FLAT_FACILITY_BAYS.map((bay) => {
        const slot = facilitySlots.find((s) => s.slotIdx === bay.slotIdx);
        const isBuilt = Boolean(slot?.facilityId) && !slot?.building;
        const isBuilding = Boolean(slot?.building);
        const isEmptyBay = !isBuilt && !isBuilding;
        const isSelected = selectedSlotIdx === bay.slotIdx;
        const borderColor = isBuilding ? "#EAB308" : isBuilt ? "#A855F7" : "#6B7280";
        const iconColor = isSelected ? "#FEF08A" : isBuilding ? "#FACC15" : isBuilt ? "#C084FC" : "#9CA3AF";
        const label = isBuilding ? `BAY ${bay.slotIdx + 1}` : isBuilt ? `${(slot?.facName || "FACILITY").toUpperCase()} L${slot?.level || 1}` : `BAY ${bay.slotIdx + 1}`;
        return (
          <button
            key={`bay_pin_${bay.slotIdx}`}
            ref={(el) => {labelRefs.current.bays[bay.slotIdx] = el;}}
            type="button"
            title={label}
            aria-label={label}
            data-testid={`compound-bay-pin-${bay.slotIdx}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {e.stopPropagation(); onSelectSlot(bay.slotIdx);}}
            style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
            className="group absolute left-0 top-0 flex flex-col items-center cursor-pointer focus:outline-none"
          >
            <div
              className={`comic-dark relative flex items-center justify-center rounded-[11px] border transition-transform duration-150 ${
                showLabels ? "gap-1.5 px-2 py-[4px] pr-2.5" : "h-[34px] w-[34px]"
              } ${isSelected ? "scale-105" : "group-hover:scale-110 group-active:scale-95"}`}
              style={{
                background: isEmptyBay ? "linear-gradient(180deg, rgba(32, 36, 44, 0.78) 0%, rgba(12, 15, 22, 0.86) 100%)" : `linear-gradient(180deg, ${borderColor}2C 0%, rgba(11, 15, 23, 0.86) 100%)`,
                borderWidth: "1.5px",
                borderColor: isSelected ? "#FACC15" : `${borderColor}CC`,
                borderStyle: isEmptyBay && !isSelected ? "dashed" : "solid",
                color: iconColor,
                boxShadow: isSelected
                  ? "inset 0 1px 0 rgba(255,255,255,0.22), 0 0 16px rgba(250,204,21,0.52), 0 4px 12px rgba(0,0,0,0.52)"
                  : `inset 0 1px 0 rgba(255,255,255,0.14), 0 0 12px ${borderColor}34, 0 4px 11px rgba(0,0,0,0.46)`,
              }}
            >
              {isBuilding && !showLabels && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-[2.5px] -right-[2.5px] h-[7px] w-[7px] rounded-full border border-[#0B0F17]"
                  style={{backgroundColor: "#EAB308", boxShadow: "0 0 7px #EAB308",}}
                />
              )}
              {isBuilding ? (
                <Hammer className="h-[16px] w-[16px] shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]" strokeWidth={2.25} fill={iconColor} fillOpacity={0.22} />
              ) : isBuilt ? (
                <Building2 className="h-[16px] w-[16px] shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]" strokeWidth={2.25} fill={iconColor} fillOpacity={0.22} />
              ) : (
                <Plus className="h-[17px] w-[17px] shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]" strokeWidth={2.5} />
              )}
              {showLabels && (<span className="font-display text-[9.5px] font-bold uppercase tracking-[0.04em] text-[#F6F5F0] whitespace-nowrap leading-none"> {label} </span>)}
            </div>
            <WorldPinAnchor accent={borderColor} isSelected={isSelected} isReady={isBuilding} />
          </button>
        );
      })}
      {sims.map((sim) => {
        const isSelected = selectedSimId === sim.id;
        const firstName = (sim.name || "Crew").split(" ")[0];
        const borderCol = isSelected ? "#FACC15" : "#EAB308";
        const crewObj = crewById.get(sim.id) || null;
        const expanded = showLabels || isSelected;
        return (
          <button
            key={`sim_pin_${sim.id}`}
            ref={(el) => {labelRefs.current.sims[sim.id] = el;}}
            type="button"
            title={sim.name}
            aria-label={sim.name}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {e.stopPropagation(); onSelectCrew(sim.id);}}
            style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
            className="group absolute left-0 top-0 z-10 flex flex-col items-center cursor-pointer focus:outline-none"
          >
            <div
              className={`comic-dark relative flex items-center justify-center rounded-[11px] border transition-transform duration-150 ${
                expanded ? "gap-1.5 p-[2.5px] pr-2.5" : "p-[2.5px]"
              } ${isSelected ? "scale-105" : "group-hover:scale-110 group-active:scale-95"}`}
              style={{
                background: "linear-gradient(180deg, rgba(234, 179, 8, 0.30) 0%, rgba(16, 15, 10, 0.88) 100%)",
                borderWidth: "2.5px",
                borderColor: borderCol,
                color: isSelected ? "#FACC15" : "#F6F5F0",
                boxShadow: isSelected
                  ? "inset 0 1px 0 rgba(255,255,255,0.22), 0 0 16px rgba(250,204,21,0.52), 0 4px 12px rgba(0,0,0,0.52)"
                  : `inset 0 1px 0 rgba(255,255,255,0.16), 0 0 13px ${borderCol}55, 0 4px 12px rgba(0,0,0,0.50)`,
              }}
            >
              {crewObj ? (
                <Portrait crew={crewObj} player={player} config={config} gender={crewObj.look?.gender || crewObj.gender} size={expanded ? 22 : 27} className="!rounded-[7px] !border-0 !shadow-none !bg-[#141821]" />
              ) : (
                <span className="flex h-[26px] w-[26px] items-center justify-center rounded-[7px] bg-[#141821]"><User className="h-[14px] w-[14px] shrink-0 text-amber-300" strokeWidth={2.5} /></span>
              )}
              {expanded && (<span className="font-display text-[9.5px] font-bold tracking-[0.02em] text-[#F6F5F0] whitespace-nowrap leading-none"> {firstName} </span>)}
            </div>
            <WorldPinAnchor accent={borderCol} isSelected={isSelected} />
          </button>
        );
      })}
    </div>
  );
});
