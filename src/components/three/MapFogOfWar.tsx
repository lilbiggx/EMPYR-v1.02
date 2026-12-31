import { memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { EMPIRE_33_TURFS } from "./ObuasiMapData";
export {
  AREA_DON_ZONE_ORDER,
  HOOD_FOG_UNLOCK_CHAPTER,
  RIVAL_SYNDICATE_ZONE_BY_ID,
  getAreaDonFogLockInfo,
  getBigManFogLockInfo,
  getBuildingFogLockInfo,
  getConfidanteFogLockInfo,
  getCoordFogLockInfo,
  getHoodUnlockChapter,
  getRivalFogLockInfo,
  getZonePlotIndex,
  isHoodPlotOpened,
  isZoneClearedByPlot,
  resolveAreaDonZoneId,
  type AreaDonLike,
  type BuildingFogLockInfo,
  type PlayerPlotLike,
} from "../../engine/fogLock";
export interface FogTerritoryBounds {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
const REGION_IDS = Array.from({ length: 33 }, (_, i) => `zone_${i + 1}`);
const DEFAULT_ZONE_BOUNDS: Array<[number, number, number, number]> = EMPIRE_33_TURFS.map((t) => [t.box[0], t.box[2], t.box[1], t.box[3]]);
const FOG_VERTEX_SHADER = `
  varying vec2 vWorldXZ;
  #include <fog_pars_vertex>
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldXZ = worldPos.xz;
    vec4 mvPosition = viewMatrix * worldPos;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
type FogLayerKind = "mist" | "cloudMid" | "cloudTop";
function createFogFragmentShader(layer: FogLayerKind): string {
  const isMist = layer === "mist";
  const isTop = layer === "cloudTop";
  const flowScaleA = isTop ? "0.032" : isMist ? "0.068" : "0.046";
  const flowScaleB = isTop ? "0.066" : isMist ? "0.135" : "0.094";
  const speedX = isTop ? "0.032" : isMist ? "0.015" : "0.024";
  const speedZ = isTop ? "-0.018" : isMist ? "-0.008" : "-0.013";
  const dayShadow = isTop ? "vec3(0.68, 0.76, 0.86)" : isMist ? "vec3(0.52, 0.62, 0.74)" : "vec3(0.56, 0.66, 0.78)";
  const dayLit = isTop ? "vec3(0.95, 0.97, 0.99)" : isMist ? "vec3(0.80, 0.87, 0.94)" : "vec3(0.90, 0.94, 0.98)";
  const nightShadow = isTop ? "vec3(0.11, 0.16, 0.27)" : isMist ? "vec3(0.06, 0.10, 0.18)" : "vec3(0.08, 0.13, 0.23)";
  const nightLit = isTop ? "vec3(0.28, 0.36, 0.52)" : isMist ? "vec3(0.16, 0.23, 0.36)" : "vec3(0.22, 0.30, 0.45)";
  const alphaLo = isTop ? "0.04" : isMist ? "0.26" : "0.24";
  const alphaHi = isTop ? "0.58" : isMist ? "0.52" : "0.68";
  const maxAlpha = isTop ? "0.62" : isMist ? "0.56" : "0.72";
  const puffPower = isTop ? "1.45" : isMist ? "0.92" : "1.18";
  const frontierMix = isTop ? "0.24" : isMist ? "0.12" : "0.18";
  const frontierBoost = isTop ? "0.07" : isMist ? "0.06" : "0.08";
  const featherBase = isTop ? "6.2" : isMist ? "3.2" : "4.8";
  const featherNoise = isTop ? "7.8" : isMist ? "4.6" : "6.2";
  return `
    uniform float uTime;
    uniform float uNightFactor;
    uniform vec4 uZoneBounds[33];
    uniform float uRegionUnlocked[33];
    varying vec2 vWorldXZ;
    #include <fog_pars_fragment>

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float valueNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float fbm(vec2 p) {
      float sum = 0.0;
      float amp = 0.5;
      mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
      for (int i = 0; i < 5; i++) {
        sum += amp * valueNoise(p);
        p = rot * p * 2.03 + vec2(11.3, 7.1);
        amp *= 0.5;
      }
      return sum;
    }

    float cloudField(vec2 p) {
      vec2 flowA = p * ${flowScaleA} + vec2(-uTime * ${speedX}, -uTime * ${speedZ});
      vec2 flowB = p * ${flowScaleB} + vec2(-uTime * ${speedX} * 1.35, uTime * ${speedZ} * 0.78);
      float baseN = fbm(flowA);
      vec2 warp = vec2(baseN - 0.5, fbm(flowA + vec2(5.2, 1.3)) - 0.5);
      float detailN = fbm(flowB + warp * 1.45);
      float puff = smoothstep(0.18, 0.88, baseN * 0.56 + detailN * 0.44);
      return pow(clamp(puff, 0.0, 1.0), ${puffPower});
    }

    float sdBox(vec2 p, vec2 bMin, vec2 bMax) {
      vec2 center = (bMin + bMax) * 0.5;
      vec2 halfSize = (bMax - bMin) * 0.5;
      vec2 d = abs(p - center) - halfSize;
      return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    }

    void main() {
      vec2 p = vWorldXZ;
      float clouds = cloudField(p);
      float cloudsSun = cloudField(p + vec2(2.6, 1.8));
      float rimShade = clamp((clouds - cloudsSun) * 2.1 + 0.55, 0.0, 1.0);

      float openFeather = ${featherBase} + clouds * ${featherNoise};
      float clearAmt = 0.0;
      float lockedPresence = 0.0;

      for (int i = 0; i < 33; i++) {
        vec4 zb = uZoneBounds[i];
        float d = sdBox(p, zb.xy, zb.zw);
        float unlockAmt = uRegionUnlocked[i];

        if (unlockAmt > 0.005) {
          float openMask = 1.0 - smoothstep(0.0, openFeather, d);
          clearAmt = max(clearAmt, openMask * unlockAmt);
        }

        if (unlockAmt < 0.995) {
          float insideLocked = 1.0 - smoothstep(-0.8, 3.2 + clouds * 2.4, d);
          lockedPresence = max(lockedPresence, insideLocked * (1.0 - unlockAmt));
        }
      }

      float fogStrength = clamp(lockedPresence * (1.0 - clearAmt), 0.0, 1.0);
      if (fogStrength < 0.012) discard;

      float frontierGlow = smoothstep(0.05, 0.34, fogStrength) * (1.0 - smoothstep(0.34, 0.78, fogStrength));

      vec3 shadowCol = mix(${dayShadow}, ${nightShadow}, uNightFactor);
      vec3 litCol = mix(${dayLit}, ${nightLit}, uNightFactor);
      float billowLight = clamp(smoothstep(0.20, 0.85, clouds) * 0.65 + rimShade * 0.35, 0.0, 1.0);
      vec3 cloudCol = mix(shadowCol, litCol, billowLight);

      vec3 warmRim = mix(vec3(0.95, 0.88, 0.74), vec3(0.45, 0.56, 0.78), uNightFactor);
      cloudCol = mix(cloudCol, warmRim, smoothstep(0.62, 0.95, clouds) * 0.28);

      vec3 frontierCol = mix(vec3(0.94, 0.80, 0.54), vec3(0.56, 0.66, 0.86), uNightFactor);
      cloudCol = mix(cloudCol, frontierCol, frontierGlow * ${frontierMix});

      float density = smoothstep(0.10, 0.88, clouds);
      float baseAlpha = mix(${alphaLo}, ${alphaHi}, density);
      float alpha = clamp(fogStrength * baseAlpha + frontierGlow * ${frontierBoost}, 0.0, ${maxAlpha});

      gl_FragColor = vec4(cloudCol, alpha);
      #include <fog_fragment>
    }
  `;
}
export interface MapFogOfWarProps {
  highestUnlockedChapter?: number;
  unlockedZoneIds?: string[] | Set<string>;
  nightFactor?: number;
  revealPoints?: Array<[number, number, number]>;
  territories?: FogTerritoryBounds[];
  activeDistrict?: { zoneIds: string[]; bounds: { minX: number; maxX: number; minZ: number; maxZ: number; cx: number; cz: number } } | null;
}
const FOG_GEO = new THREE.PlaneGeometry(540, 460, 1, 1);
FOG_GEO.rotateX(-Math.PI / 2);
export const MapFogOfWar = memo(function MapFogOfWar({unlockedZoneIds, nightFactor = 0, territories, activeDistrict = null,}: MapFogOfWarProps) {
  const activeZoneSet = useMemo(() => {if (!activeDistrict?.zoneIds?.length) return null; return new Set(activeDistrict.zoneIds);}, [activeDistrict]);
  const unlockedZoneSet = useMemo(() => {if (!unlockedZoneIds) return null; return unlockedZoneIds instanceof Set ? unlockedZoneIds : new Set(unlockedZoneIds);}, [unlockedZoneIds]);
  const zoneBoundsArray = useMemo(() => {
    const byId = new Map<string, FogTerritoryBounds>();
    if (Array.isArray(territories)) {for (const t of territories) {if (t?.id) byId.set(t.id, t);}}
    return REGION_IDS.map((id, idx) => {
      if (activeZoneSet && !activeZoneSet.has(id)) {return new THREE.Vector4(9999, 9999, 9998, 9998);}
      const t = byId.get(id);
      if (t) {return new THREE.Vector4(t.minX, t.minZ, t.maxX, t.maxZ);}
      const fb = DEFAULT_ZONE_BOUNDS[idx] || [-22, -28, 24, 16];
      return new THREE.Vector4(fb[0], fb[1], fb[2], fb[3]);
    });
  }, [territories, activeZoneSet]);
  const targetUnlocks = useMemo(
    () =>
      REGION_IDS.map((id) => {
        if (activeZoneSet && !activeZoneSet.has(id)) return 1.0;
        if (unlockedZoneSet) return unlockedZoneSet.has(id) ? 1.0 : 0.0;
        return 0.0;
      }),
    [unlockedZoneSet, activeZoneSet]
  );
  const [mistMat, midMat, topMat] = useMemo(() => {
    const makeLayer = (kind: FogLayerKind) =>
      new THREE.ShaderMaterial({
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {uTime: { value: 0 }, uNightFactor: { value: nightFactor }, uZoneBounds: { value: zoneBoundsArray }, uRegionUnlocked: { value: [...targetUnlocks] },},]),
        vertexShader: FOG_VERTEX_SHADER,
        fragmentShader: createFogFragmentShader(kind),
        transparent: true,
        depthWrite: false,
        fog: true,
        side: THREE.DoubleSide,
      });
    return [makeLayer("mist"), makeLayer("cloudMid"), makeLayer("cloudTop")];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const animatedUnlocksRef = useRef<number[]>([...targetUnlocks]);
  useEffect(() => {
    mistMat.uniforms.uZoneBounds.value = zoneBoundsArray;
    midMat.uniforms.uZoneBounds.value = zoneBoundsArray;
    topMat.uniforms.uZoneBounds.value = zoneBoundsArray;
  }, [zoneBoundsArray, mistMat, midMat, topMat]);
  useEffect(() => {
    return () => {
      mistMat.dispose();
      midMat.dispose();
      topMat.dispose();
    };
  }, [mistMat, midMat, topMat]);
  useFrame((state, delta) => {
    const dt = Math.min(0.1, delta);
    const t = state.clock.elapsedTime;
    const anim = animatedUnlocksRef.current;
    for (let i = 0; i < 33; i++) {
      anim[i] = THREE.MathUtils.damp(anim[i], targetUnlocks[i], 3.2, dt);
      mistMat.uniforms.uRegionUnlocked.value[i] = anim[i];
      midMat.uniforms.uRegionUnlocked.value[i] = anim[i];
      topMat.uniforms.uRegionUnlocked.value[i] = anim[i];
    }
    mistMat.uniforms.uTime.value = t;
    midMat.uniforms.uTime.value = t + 5.7;
    topMat.uniforms.uTime.value = t + 13.4;
    const dampedNight = THREE.MathUtils.damp(mistMat.uniforms.uNightFactor.value, nightFactor, 4.0, dt);
    mistMat.uniforms.uNightFactor.value = dampedNight;
    midMat.uniforms.uNightFactor.value = dampedNight;
    topMat.uniforms.uNightFactor.value = dampedNight;
  });
  const ignoreRaycast = useMemo(() => () => null, []);
  const fogCenter = activeDistrict ? [activeDistrict.bounds.cx, activeDistrict.bounds.cz] : [0, 0];
  const fogScale = activeDistrict
    ? [Math.max(0.25, (activeDistrict.bounds.maxX - activeDistrict.bounds.minX + 26) / 540), 1, Math.max(0.25, (activeDistrict.bounds.maxZ - activeDistrict.bounds.minZ + 26) / 460),]
    : [1, 1, 1];
  return (
    <group name="story-fog-of-war">
      <mesh position={[fogCenter[0], 1.75, fogCenter[1]]} scale={fogScale as [number, number, number]} geometry={FOG_GEO} material={mistMat} raycast={ignoreRaycast} frustumCulled={false} renderOrder={17} />
      <mesh position={[fogCenter[0], 4.65, fogCenter[1]]} scale={fogScale as [number, number, number]} geometry={FOG_GEO} material={midMat} raycast={ignoreRaycast} frustumCulled={false} renderOrder={18} />
      <mesh position={[fogCenter[0], 8.2, fogCenter[1]]} scale={fogScale as [number, number, number]} geometry={FOG_GEO} material={topMat} raycast={ignoreRaycast} frustumCulled={false} renderOrder={19} />
    </group>
  );
});
export default MapFogOfWar;
