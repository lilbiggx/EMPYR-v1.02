import React, { Suspense, lazy, memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Block } from "./pixel";
import { MOUNTAIN_PEAKS, QUARRY_SITE, getObuasiTerrainHeight } from "./ObuasiMapData";
import {
  createCrackedRockDisplacementPBR,
  createDisplacedCrackedCliffGeometry,
  createMossyBoulderGeometry,
  createProceduralMossPBR,
} from "../../engine/aaa/natureShowcaseGenerators";
import { useAAAQualityStore } from "../../engine/aaa/qualitySettings";

const ObuasiApexMine = lazy(() =>
  import("./ObuasiApexMine").then((m) => ({ default: m.ObuasiApexMine as React.ComponentType<any> }))
);

export const MountainPeaksAndMine = memo(function MountainPeaksAndMine({ isNight }: { isNight: boolean }) {
  const prominentPeaks = useMemo(() => MOUNTAIN_PEAKS.slice(0, 2), []);
  const peakAssets = useMemo(() => {
    const rockPBR = createCrackedRockDisplacementPBR(256, 4409);
    rockPBR.map.repeat.set(3, 2);
    rockPBR.normalMap.repeat.set(3, 2);
    rockPBR.roughnessMap.repeat.set(3, 2);
    rockPBR.displacementMap.repeat.set(3, 2);

    const mossPBR = createProceduralMossPBR(128, 3191);
    mossPBR.map.repeat.set(2, 2);
    mossPBR.normalMap.repeat.set(2, 2);

    const mainPeakGeo = createDisplacedCrackedCliffGeometry(10.8, 8.2, 9.6, 22, 16, 4409, 0.92);
    const sideCragGeoA = createDisplacedCrackedCliffGeometry(6.8, 5.4, 6.2, 16, 12, 4789, 0.72);
    const sideCragGeoB = createDisplacedCrackedCliffGeometry(6.4, 5.0, 6.0, 16, 12, 5107, 0.68);
    const mossBoulderGeo = createMossyBoulderGeometry(3.1, 2, 5923);

    const primaryMat = new THREE.MeshStandardMaterial({
      color: "#c4845e",
      map: rockPBR.map,
      normalMap: rockPBR.normalMap,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: rockPBR.roughnessMap,
      displacementMap: rockPBR.displacementMap,
      displacementScale: 0.42,
      displacementBias: -0.16,
      roughness: 0.93,
      vertexColors: true,
    });
    const secondaryMat = new THREE.MeshStandardMaterial({
      color: "#a7846b",
      map: rockPBR.map,
      normalMap: rockPBR.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: rockPBR.roughnessMap,
      displacementMap: rockPBR.displacementMap,
      displacementScale: 0.36,
      displacementBias: -0.14,
      roughness: 0.94,
      vertexColors: true,
    });
    const mossMat = new THREE.MeshStandardMaterial({
      color: "#8eb87c",
      map: mossPBR.map,
      normalMap: mossPBR.normalMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.94,
      vertexColors: true,
    });

    return {
      rockPBR,
      mossPBR,
      mainPeakGeo,
      sideCragGeoA,
      sideCragGeoB,
      mossBoulderGeo,
      primaryMat,
      secondaryMat,
      mossMat,
    };
  }, []);

  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      window.setTimeout(() => {
        if (mountedRef.current) return;
        peakAssets.rockPBR.dispose();
        peakAssets.mossPBR.dispose();
        peakAssets.mainPeakGeo.dispose();
        peakAssets.sideCragGeoA.dispose();
        peakAssets.sideCragGeoB.dispose();
        peakAssets.mossBoulderGeo.dispose();
        peakAssets.primaryMat.dispose();
        peakAssets.secondaryMat.dispose();
        peakAssets.mossMat.dispose();
      }, 0);
    };
  }, [peakAssets]);

  useFrame(() => {
    const sw = useAAAQualityStore.getState().switches;
    peakAssets.primaryMat.displacementScale = sw.displacement_mapping ? 0.42 : 0.0;
    peakAssets.secondaryMat.displacementScale = sw.displacement_mapping ? 0.36 : 0.0;
  });

  return (
    <group name="empire-peaks-and-mine">
      {prominentPeaks.map((pk, idx) => {
        const summitY = getObuasiTerrainHeight(pk.x, pk.z);
        return (
          <group key={pk.id} position={[pk.x, summitY, pk.z]}>
            <mesh position={[0, 1.2, 0]} geometry={peakAssets.mainPeakGeo} material={idx === 0 ? peakAssets.primaryMat : peakAssets.secondaryMat} castShadow receiveShadow />
            <mesh position={[-4.6, -0.3, 3.0]} rotation={[0.08, 0.7, 0]} scale={[1.1, 0.9, 1.05]} geometry={peakAssets.sideCragGeoA} material={peakAssets.secondaryMat} castShadow receiveShadow />
            <mesh position={[4.8, -0.5, -2.6]} rotation={[0, 1.4, 0.08]} scale={[1.05, 0.86, 1.1]} geometry={peakAssets.sideCragGeoB} material={peakAssets.secondaryMat} castShadow receiveShadow />
            <mesh position={[2.2, -1.2, 4.4]} rotation={[0.15, 0.5, 0]} geometry={peakAssets.mossBoulderGeo} material={peakAssets.mossMat} castShadow receiveShadow />
            <mesh position={[-3.4, -1.3, -4.1]} rotation={[0.1, 2.2, 0]} scale={0.92} geometry={peakAssets.mossBoulderGeo} material={peakAssets.mossMat} castShadow receiveShadow />
            <Block p={[0, 5.4, 0]} s={[0.42, 4.6, 0.42]} c="#cbd5e1" />
            <Block p={[0, 6.8, 0]} s={[1.6, 0.18, 0.18]} c="#94a3b8" />
            <Block p={[0, 7.8, 0]} s={[0.72, 0.72, 0.72]} c={isNight ? "#f97316" : "#ea580c"} />
          </group>
        );
      })}
      <group position={[0, getObuasiTerrainHeight(QUARRY_SITE.x, QUARRY_SITE.z) - 0.1, 0]}>
        <Suspense fallback={null}>
          <ObuasiApexMine x={QUARRY_SITE.x} z={QUARRY_SITE.z} isNight={isNight} />
        </Suspense>
      </group>
    </group>
  );
});

export default MountainPeaksAndMine;
