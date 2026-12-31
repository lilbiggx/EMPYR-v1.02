import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Building2, Factory, Info, Landmark, Shield, Store, Wrench, ZoomOut } from "lucide-react";
import { getCityHillElevation } from "./TerrainCartographyAndRiverFlow";
export interface BuildingFunctionItem {
  id: string;
  label: string;
  desc: string;
  badge?: string;
  accent?: "gold" | "emerald" | "sky" | "rose" | "purple" | "teal";
  actionKind: "pick_lot" | "open_more" | "open_tab" | "open_all_plots" | "focus_prison" | "plan_heist";
  actionTarget?: string | number;
  pickKind?: "land" | "facility";
}
export interface ZoomableBuildingZone {
  id: string;
  category: "land" | "facility" | "core" | "landmark" | "chain";
  name: string;
  subtitle: string;
  zoneBadge: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  zoomDistThreshold: number;
  focusDist: number;
  ringRadius: number;
  accentColor: string;
  statusText: string;
  statusTone: "emerald" | "amber" | "sky" | "rose" | "purple" | "teal" | "zinc";
  stats: Array<{ label: string; value: string }>;
  functions: BuildingFunctionItem[];
  about?: string;
  facts?: string[];
  plotId?: number;
  facilitySlotIdx?: number;
  pickPayload?: { kind: "land" | "facility"; id: number };
}
const ZONE_RING_GEO = new THREE.RingGeometry(0.84, 1.0, 36);
ZONE_RING_GEO.rotateX(-Math.PI / 2);
const ZONE_INNER_RING_GEO = new THREE.RingGeometry(0.68, 0.75, 36);
ZONE_INNER_RING_GEO.rotateX(-Math.PI / 2);
const BEACON_OCT_GEO = new THREE.OctahedronGeometry(0.36, 0);
export function BuildingZoomZoneDetector3D({zones, controlsRef, activeZoneId, disabled = false, onActiveZoneChange,}: {zones: ZoomableBuildingZone[]; controlsRef: React.RefObject<any>; activeZoneId: string | null; disabled?: boolean; onActiveZoneChange: (zoneId: string | null) => void;}) {
  const { camera } = useThree();
  const lastCheckRef = useRef(0);
  const lastMatchedIdRef = useRef<string | null>(null);
  const zonesRef = useRef(zones);
  zonesRef.current = zones;
  const cbRef = useRef(onActiveZoneChange);
  cbRef.current = onActiveZoneChange;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const outerRingRef = useRef<THREE.Mesh | null>(null);
  const innerRingRef = useRef<THREE.Mesh | null>(null);
  const beaconRef = useRef<THREE.Mesh | null>(null);
  const activeZone = useMemo(() => (activeZoneId ? zones.find((z) => z.id === activeZoneId) || null : null), [zones, activeZoneId]);
  const activeGroundY = useMemo(() => (activeZone ? getCityHillElevation(activeZone.x, activeZone.z) + 0.14 : 0), [activeZone]);
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({color: activeZone?.accentColor || "#f59e0b", transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false,}), [activeZone?.accentColor]);
  const innerRingMat = useMemo(() => new THREE.MeshBasicMaterial({color: activeZone?.accentColor || "#fbbf24", transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false,}), [activeZone?.accentColor]);
  const beaconMat = useMemo(
    () => new THREE.MeshStandardMaterial({color: activeZone?.accentColor || "#fbbf24", emissive: activeZone?.accentColor || "#f59e0b", emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.3,}),
    [activeZone?.accentColor]
  );
  React.useEffect(() => {
    return () => {
      ringMat.dispose();
      innerRingMat.dispose();
      beaconMat.dispose();
    };
  }, [ringMat, innerRingMat, beaconMat]);
  useFrame(({ clock }) => {
    const nowMs = Date.now();
    const t = clock.getElapsedTime();
    if (nowMs - lastCheckRef.current > 140) {
      lastCheckRef.current = nowMs;
      let matchedId: string | null = null;
      if (!disabledRef.current) {
        const controls = controlsRef.current;
        if (controls && controls.target) {
          const tx = controls.target.x;
          const tz = controls.target.z;
          const dist = camera.position.distanceTo(controls.target);
          let bestScore = Infinity;
          const list = zonesRef.current;
          for (let i = 0; i < list.length; i++) {
            const b = list[i];
            if (dist > b.zoomDistThreshold) continue;
            const dx = Math.abs(tx - b.x);
            const dz = Math.abs(tz - b.z);
            if (dx <= b.halfW && dz <= b.halfD) {
              const nx = dx / Math.max(1, b.halfW);
              const nz = dz / Math.max(1, b.halfD);
              const score = nx * nx + nz * nz + (b.category === "landmark" ? 0.12 : 0);
              if (score < bestScore) {bestScore = score; matchedId = b.id;}
            }
          }
        }
      }
      if (matchedId !== lastMatchedIdRef.current) {lastMatchedIdRef.current = matchedId; cbRef.current(matchedId);}
    }
    if (activeZone) {
      const pulse = 1 + Math.sin(t * 3.2) * 0.045;
      if (outerRingRef.current) {outerRingRef.current.scale.set(activeZone.ringRadius * pulse, 1, activeZone.ringRadius * pulse); outerRingRef.current.rotation.y = t * 0.45;}
      if (innerRingRef.current) {innerRingRef.current.scale.set(activeZone.ringRadius * (1.03 - Math.sin(t * 3.2) * 0.03), 1, activeZone.ringRadius * (1.03 - Math.sin(t * 3.2) * 0.03));}
      if (beaconRef.current) {beaconRef.current.rotation.y = t * 2.2; beaconRef.current.position.y = 7.4 + Math.sin(t * 3.4) * 0.25;}
    }
  });
  if (!activeZone || disabled) return null;
  return (
    <group name={`building_zoom_zone_ring_${activeZone.id}`} position={[activeZone.x, activeGroundY, activeZone.z]} >
      <mesh ref={outerRingRef} geometry={ZONE_RING_GEO} material={ringMat} position={[0, 0.04, 0]} raycast={() => null} />
      <mesh ref={innerRingRef} geometry={ZONE_INNER_RING_GEO} material={innerRingMat} position={[0, 0.03, 0]} raycast={() => null} />
      <mesh ref={beaconRef} geometry={BEACON_OCT_GEO} material={beaconMat} position={[0, 7.4, 0]} raycast={() => null} />
    </group>
  );
}
function CategoryIcon({ category, className }: { category: ZoomableBuildingZone["category"]; className?: string }) {
  if (category === "land") return <Store className={className} />;
  if (category === "facility") return <Shield className={className} />;
  if (category === "landmark") return <Landmark className={className} />;
  if (category === "chain") return <Factory className={className} />;
  return <Building2 className={className} />;
}
export function BuildingZoomZonePill({building, onOpenFunctions, onZoomOut,}: {building: ZoomableBuildingZone | null; onOpenFunctions: (building: ZoomableBuildingZone) => void; onZoomOut: () => void;}) {
  if (!building) return null;
  const actionLabel = building.category === "landmark" ? "Facts" : building.category === "land" || building.category === "facility" ? "Edit Plot" : "Open";
  return (
    <div
      className="comic-dark pointer-events-auto flex w-full max-w-sm items-center justify-between gap-2 rounded-[6px] border-2 border-[#16181D] bg-[#1A1E26]/95 px-2.5 py-2 shadow-[3px_3px_0_#16181D]"
      data-testid="building-zoom-zone-pill"
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#2A303C] bg-[#242A35] text-[#EA8C22]"><CategoryIcon category={building.category} className="h-4 w-4" /></div>
        <div className="min-w-0">
          <div className="font-display text-xs uppercase tracking-wide text-[#EA8C22] truncate">{building.name}</div>
          <div className="text-[10.5px] font-mono text-[#94A3B8] truncate">{building.zoneBadge} · {building.statusText}</div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => onOpenFunctions(building)}
          data-testid="building-zone-functions-btn"
          className="btn-press flex items-center gap-1 rounded-[4px] border-2 border-[#16181D] bg-[#EA8C22] px-2.5 py-1.5 font-display text-xs uppercase tracking-wider text-[#16181D] shadow-[2px_2px_0_#090A0D] hover:bg-[#F59E0B] whitespace-nowrap"
        >
          {building.category === "landmark" || building.category === "chain" ? (<Info className="h-3.5 w-3.5" />) : (<Wrench className="h-3.5 w-3.5" />)}
          <span>{actionLabel}</span>
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom Out to City View"
          aria-label="Zoom Out"
          data-testid="building-zone-zoom-out-btn"
          className="btn-press flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#2A303C] bg-[#242A35] text-[#F4EFE1] hover:border-[#EA8C22] hover:text-[#EA8C22]"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
