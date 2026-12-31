import { memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { NEW_LAND_COORDS } from "./ObuasiMapData";
import { getCityHillElevation } from "./TerrainCartographyAndRiverFlow";
import type { RivalRacket } from "../../engine/rivalThreats";

const _dummy = new THREE.Object3D();
const MAX_RACKETS = 24;

interface ResolvedRacketPos {
  racket: RivalRacket;
  x: number;
  y: number;
  z: number;
}

function resolvePlotCoords(plotId: string): { x: number; z: number } | null {
  const m = String(plotId || "").match(/(\d+)/);
  if (!m) return null;
  const idx = Math.max(0, Math.min(NEW_LAND_COORDS.length - 1, Number(m[1]) - 1));
  const pair = NEW_LAND_COORDS[idx];
  if (!pair) return null;
  return { x: pair[0], z: pair[1] };
}

/**
 * Shared <instancedMesh> Rival Racket 3D Map Overlays (zero allocations in useFrame):
 * - Stage 1 (Scouted): Pulsing amber beacon spires (#F5A623)
 * - Stage 2 (Entrenched): Deep red #E74C3C ground perimeter rings
 * - Stage 3 (Siege Node): Instanced barricade blocks + flickering flame cones
 */
export const RivalRacketOverlays3D = memo(function RivalRacketOverlays3D({
  rackets,
  onSelectRacket,
}: {
  rackets: RivalRacket[];
  onSelectRacket?: (racket: RivalRacket, pos: { x: number; z: number }) => void;
}) {
  const stage1Ref = useRef<THREE.InstancedMesh | null>(null);
  const stage2RingRef = useRef<THREE.InstancedMesh | null>(null);
  const stage3BarricadeRef = useRef<THREE.InstancedMesh | null>(null);
  const stage3FlameRef = useRef<THREE.InstancedMesh | null>(null);

  const resolved = useMemo<ResolvedRacketPos[]>(() => {
    if (!Array.isArray(rackets) || rackets.length === 0) return [];
    const out: ResolvedRacketPos[] = [];
    for (const r of rackets.slice(0, MAX_RACKETS)) {
      const coords = resolvePlotCoords(r.targetPlotId);
      if (!coords) continue;
      const y = getCityHillElevation(coords.x, coords.z);
      out.push({ racket: r, x: coords.x, y, z: coords.z });
    }
    return out;
  }, [rackets]);

  const stage1Items = useMemo(() => resolved.filter((x) => x.racket.stage >= 1), [resolved]);
  const stage2Items = useMemo(() => resolved.filter((x) => x.racket.stage >= 2), [resolved]);
  const stage3Items = useMemo(() => resolved.filter((x) => x.racket.stage >= 3), [resolved]);

  const resources = useMemo(() => {
    const beaconGeo = new THREE.OctahedronGeometry(0.95, 0);
    const beaconMat = new THREE.MeshLambertMaterial({ color: "#f5a623", emissive: "#b45309", emissiveIntensity: 0.75 });

    const ringGeo = new THREE.RingGeometry(2.6, 3.6, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: "#e74c3c",
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const barricadeGeo = new THREE.BoxGeometry(2.4, 0.85, 0.55);
    const barricadeMat = new THREE.MeshLambertMaterial({ color: "#3f3f46" });

    const flameGeo = new THREE.ConeGeometry(0.42, 1.35, 7);
    const flameMat = new THREE.MeshBasicMaterial({ color: "#f97316", transparent: true, opacity: 0.88 });

    return { beaconGeo, beaconMat, ringGeo, ringMat, barricadeGeo, barricadeMat, flameGeo, flameMat };
  }, []);

  useEffect(() => {
    return () => {
      resources.beaconGeo.dispose();
      resources.beaconMat.dispose();
      resources.ringGeo.dispose();
      resources.ringMat.dispose();
      resources.barricadeGeo.dispose();
      resources.barricadeMat.dispose();
      resources.flameGeo.dispose();
      resources.flameMat.dispose();
    };
  }, [resources]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (stage1Ref.current) {
      stage1Ref.current.count = stage1Items.length;
      for (let i = 0; i < stage1Items.length; i++) {
        const it = stage1Items[i];
        const pulse = 0.88 + 0.22 * Math.sin(t * 3.5 + i);
        _dummy.position.set(it.x, it.y + 4.2 + Math.sin(t * 2.6 + i) * 0.45, it.z);
        _dummy.rotation.set(0, t * 1.4 + i, 0);
        _dummy.scale.set(pulse, pulse, pulse);
        _dummy.updateMatrix();
        stage1Ref.current.setMatrixAt(i, _dummy.matrix);
      }
      if (stage1Items.length > 0) stage1Ref.current.instanceMatrix.needsUpdate = true;
    }

    if (stage2RingRef.current) {
      stage2RingRef.current.count = stage2Items.length;
      for (let i = 0; i < stage2Items.length; i++) {
        const it = stage2Items[i];
        const s = 1 + 0.14 * Math.sin(t * 2.8 + i * 0.9);
        _dummy.position.set(it.x, it.y + 0.24, it.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(s, 1, s);
        _dummy.updateMatrix();
        stage2RingRef.current.setMatrixAt(i, _dummy.matrix);
      }
      if (stage2Items.length > 0) stage2RingRef.current.instanceMatrix.needsUpdate = true;
    }

    if (stage3BarricadeRef.current && stage3FlameRef.current) {
      const bCount = stage3Items.length * 2;
      stage3BarricadeRef.current.count = bCount;
      stage3FlameRef.current.count = bCount;
      for (let i = 0; i < stage3Items.length; i++) {
        const it = stage3Items[i];
        for (let side = 0; side < 2; side++) {
          const idx = i * 2 + side;
          const angle = side === 0 ? 0.5 : Math.PI + 0.5;
          const bx = it.x + Math.cos(angle) * 2.7;
          const bz = it.z + Math.sin(angle) * 2.7;

          _dummy.position.set(bx, it.y + 0.44, bz);
          _dummy.rotation.set(0, -angle + Math.PI * 0.5, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          stage3BarricadeRef.current.setMatrixAt(idx, _dummy.matrix);

          const flicker = 0.8 + 0.35 * Math.abs(Math.sin(t * 7.2 + idx * 1.7));
          _dummy.position.set(bx, it.y + 1.25, bz);
          _dummy.rotation.set(0, t * 2.5 + idx, 0);
          _dummy.scale.set(0.9, flicker, 0.9);
          _dummy.updateMatrix();
          stage3FlameRef.current.setMatrixAt(idx, _dummy.matrix);
        }
      }
      if (bCount > 0) {
        stage3BarricadeRef.current.instanceMatrix.needsUpdate = true;
        stage3FlameRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  if (resolved.length === 0) return null;

  return (
    <group name="rival-racket-overlays-3d">
      <instancedMesh
        ref={stage1Ref}
        args={[resources.beaconGeo, resources.beaconMat, MAX_RACKETS]}
        frustumCulled={false}
        onClick={(e) => {
          if ((e.delta || 0) > 14 || e.instanceId === undefined) return;
          e.stopPropagation();
          const hit = stage1Items[e.instanceId];
          if (hit && onSelectRacket) onSelectRacket(hit.racket, { x: hit.x, z: hit.z });
        }}
      />
      <instancedMesh
        ref={stage2RingRef}
        args={[resources.ringGeo, resources.ringMat, MAX_RACKETS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={stage3BarricadeRef}
        args={[resources.barricadeGeo, resources.barricadeMat, MAX_RACKETS * 2]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={stage3FlameRef}
        args={[resources.flameGeo, resources.flameMat, MAX_RACKETS * 2]}
        frustumCulled={false}
      />
    </group>
  );
});

export default RivalRacketOverlays3D;
