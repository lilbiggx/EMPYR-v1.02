import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useGraphicsStore } from "../../store/graphics";
import { isSoftwareWebGL, LIVE_GRAPHICS_STATE } from "./ObuasiAtmosphereRainFX";
import { getObuasiTerrainHeight, SEA_LEVEL } from "./ObuasiMapData";
import {
  configureOverdrawReduction,
  createAAAFoliageMaterial,
  createGPUParticleMaterial,
  createGrassClumpGeometry,
  createPhysicalSkyDomeMaterial,
  generateProceduralScattering,
  getGrassCullDistanceMeters,
  LIVE_AAA_AUDIO,
  LIVE_AAA_LIGHTING,
  LIVE_GAME_FEEL,
  LIVE_PHYSICS_WORLD,
  LIVE_WIND_STATE,
  LIVE_WORLD_PARTITION,
  setGrassInteractor,
  stepWindSystem,
  useAAAQualityStore,
  warmShaderAndPSOCache,
} from "../../engine/aaa";

export interface AAARenderOrchestratorProps {
  weather: string;
  hour: number;
}

const MAX_GRASS_INSTANCES = 1800;
const DUST_PARTICLE_COUNT = 520;

/**
 * Live 3D AAA Technology Orchestrator mounted inside City3D:
 * - Physical Rayleigh/Mie Sky Dome + Volumetric Clouds + Star Field + Moonlight
 * - Real-time DDGI + L2 Spherical Harmonics LightProbe
 * - Instanced Wind-Animated Grass & Ground Cover (driven by grassDensity & grassDistanceStep)
 * - GPU-Simulated Dust/Haze Atmospheric Particles
 * - Continuous updates for Wind System, World Partition Streaming, Clustered Forward Lighting,
 *   Fixed-Step Physics, Game Feel Shake, Overdraw Reduction & PSO Precaching.
 */
export const AAARenderOrchestrator = memo(function AAARenderOrchestrator({
  weather,
  hour,
}: AAARenderOrchestratorProps) {
  const { gl, scene, camera } = useThree();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const softGl = useMemo(() => isSoftwareWebGL(gl), [gl]);

  const skyMat = useMemo(() => createPhysicalSkyDomeMaterial(), []);
  const skyGeo = useMemo(() => new THREE.SphereGeometry(520, 32, 20), []);

  const grassGeo = useMemo(() => createGrassClumpGeometry(), []);
  const grassMat = useMemo(() => createAAAFoliageMaterial(), []);
  const grassMeshRef = useRef<THREE.InstancedMesh | null>(null);

  const dustGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(DUST_PARTICLE_COUNT * 3);
    const seed = new Float32Array(DUST_PARTICLE_COUNT * 3);
    let s = 9001;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 0xffffffff;
    };
    for (let i = 0; i < DUST_PARTICLE_COUNT; i++) {
      pos[i * 3] = (rand() - 0.5) * 110;
      pos[i * 3 + 1] = 1.5 + rand() * 14;
      pos[i * 3 + 2] = (rand() - 0.5) * 110;
      seed[i * 3] = rand();
      seed[i * 3 + 1] = rand();
      seed[i * 3 + 2] = rand();
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 3));
    return g;
  }, []);
  const dustMat = useMemo(() => createGPUParticleMaterial(), []);

  // L2 Spherical Harmonics LightProbe driven by DDGI Sky Light
  const shLightProbe = useMemo(() => {
    const lp = new THREE.LightProbe();
    lp.intensity = 0.55;
    return lp;
  }, []);

  // Precompute deterministic Obuasi savannah/courtyard grass scatter transforms
  const grassSamples = useMemo(() => {
    return generateProceduralScattering(108, MAX_GRASS_INSTANCES, 8821, (x, z) => {
      const r = Math.hypot(x, z);
      // Exclude central paved downtown plaza and water below sea level
      if (r < 24) return true;
      const y = getObuasiTerrainHeight(x, z);
      return y < SEA_LEVEL + 0.55;
    });
  }, []);

  useEffect(() => {
    const mesh = grassMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < grassSamples.length; i++) {
      const s = grassSamples[i];
      const y = getObuasiTerrainHeight(s.x, s.z);
      dummy.position.set(s.x, y - 0.04, s.z);
      dummy.rotation.set(0, s.rotationY, 0);
      dummy.scale.set(s.scale, s.scale * (0.85 + (i % 5) * 0.08), s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [grassSamples]);

  // One-time Overdraw Reduction & deferred PSO Precaching (StrictMode-safe: cancelled on simulated unmount)
  useEffect(() => {
    if (softGl) return;
    let active = true;
    configureOverdrawReduction(gl, scene);
    const timer = window.setTimeout(() => {
      if (!active) return;
      try {
        const ctx = gl.getContext?.();
        if (!ctx || (typeof ctx.isContextLost === "function" && ctx.isContextLost())) return;
      } catch {
        return;
      }
      void warmShaderAndPSOCache(gl, scene, camera);
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [gl, scene, camera, softGl]);

  // Dispose GPU resources only on genuine unmount (deferred microtask avoids React 19 StrictMode double-mount disposal)
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      window.setTimeout(() => {
        if (mountedRef.current) return;
        skyGeo.dispose();
        skyMat.dispose();
        grassGeo.dispose();
        grassMat.dispose();
        dustGeo.dispose();
        dustMat.dispose();
      }, 0);
    };
  }, [skyGeo, skyMat, grassGeo, grassMat, dustGeo, dustMat]);

  const skyMeshRef = useRef<THREE.Mesh | null>(null);
  const dustPointsRef = useRef<THREE.Points | null>(null);
  const sunVecTmp = useMemo(() => new THREE.Vector3(), []);
  const moonVecTmp = useMemo(() => new THREE.Vector3(), []);
  const zenithTmp = useMemo(() => new THREE.Color(), []);
  const horizonTmp = useMemo(() => new THREE.Color(), []);
  const groundTmp = useMemo(() => new THREE.Color(), []);
  const sunColTmp = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta || 0.016);
    const t = clock.elapsedTime;
    const aaa = useAAAQualityStore.getState();
    const sw = aaa.switches;
    const params = aaa.getEffectiveParams();
    const night = LIVE_GRAPHICS_STATE.nightFactor;

    // 1. Update Global Wind System (tailored to all 12 Ghana weather modes)
    const stormFactor =
      weather === "thunderstorm" ? 1.0
      : weather === "dust_storm" ? 0.92
      : weather === "harmattan" ? 0.72
      : weather === "coastal_breeze" ? 0.62
      : weather === "rain" ? 0.56
      : weather === "drizzle" ? 0.34
      : weather === "overcast" ? 0.28
      : weather === "partly_cloudy" || weather === "rainbow_clearing" ? 0.22
      : 0.14;
    stepWindSystem(dt, stormFactor);

    // 2. Physical Sun & Moon orbital directions from Obuasi 24h clock
    const sunAngle = ((hour - 6) / 12) * Math.PI;
    sunVecTmp.set(Math.cos(sunAngle) * 0.75, Math.sin(sunAngle), 0.48).normalize();
    moonVecTmp.copy(sunVecTmp).negate();
    moonVecTmp.y = Math.max(0.24, moonVecTmp.y);
    moonVecTmp.normalize();
    LIVE_AAA_LIGHTING.sunDirection.copy(sunVecTmp);

    // 3. Update Physical Sky Dome uniforms (centered on camera so it is infinitely distant)
    if (skyMeshRef.current) {
      skyMeshRef.current.visible = Boolean(sw.sky_dome && !lowGraphics);
      skyMeshRef.current.position.copy(camera.position);
      const su = skyMat.uniforms;
      su.uSunDir.value.copy(sunVecTmp);
      su.uMoonDir.value.copy(moonVecTmp);
      su.uTime.value = t;
      su.uNightFactor.value = night;
      su.uCloudCoverage.value =
        weather === "overcast" ? 0.86
        : weather === "thunderstorm" ? 0.82
        : weather === "rain" ? 0.72
        : weather === "drizzle" ? 0.64
        : weather === "fog" ? 0.62
        : weather === "partly_cloudy" ? 0.56
        : weather === "rainbow_clearing" ? 0.46
        : weather === "dust_storm" ? 0.52
        : weather === "coastal_breeze" ? 0.28
        : weather === "humid_heat" ? 0.22
        : 0.34;
      su.uCloudSteps.value = params.volumetricCloudSteps;
      su.uEnableRayleigh.value = sw.rayleigh_scattering ? 1 : 0;
      su.uEnableMie.value = sw.mie_scattering ? 1 : 0;
      su.uEnableAerial.value = sw.aerial_perspective ? 1 : 0;
      su.uEnableClouds.value = sw.volumetric_clouds ? 1 : 0;
      su.uEnableStars.value = sw.star_field_night_sky ? 1 : 0;
      su.uEnableMoon.value = sw.moonlight ? 1 : 0;
      su.uEnableExpHeightFog.value = sw.exponential_height_fog ? 1 : 0;
      su.uWindDir.value.copy(LIVE_WIND_STATE.direction);
    }

    // 4. Update DDGI Probe Volume & L2 SH Sky LightProbe
    zenithTmp.setRGB(
      THREE.MathUtils.lerp(0.24, 0.03, night),
      THREE.MathUtils.lerp(0.48, 0.05, night),
      THREE.MathUtils.lerp(0.88, 0.14, night)
    );
    horizonTmp.setRGB(
      THREE.MathUtils.lerp(0.76, 0.08, night),
      THREE.MathUtils.lerp(0.82, 0.10, night),
      THREE.MathUtils.lerp(0.90, 0.18, night)
    );
    groundTmp.setRGB(0.28, 0.20, 0.14);
    sunColTmp.setRGB(1.0, THREE.MathUtils.lerp(0.94, 0.68, LIVE_GRAPHICS_STATE.duskFactor), 0.80);

    LIVE_AAA_LIGHTING.ddgi.updateSkySphericalHarmonics(zenithTmp, horizonTmp, groundTmp, sunVecTmp, sunColTmp);
    LIVE_AAA_LIGHTING.ddgi.stepUpdate(sunVecTmp, sunColTmp, zenithTmp, groundTmp, night);
    shLightProbe.sh.copy(LIVE_AAA_LIGHTING.ddgi.skySH);
    shLightProbe.intensity = sw.sky_light && sw.sh_lighting && sw.realtime_gi ? (night > 0.5 ? 0.12 : 0.22) : 0;

    // 5. Update Instanced Grass & Ground Cover (respects grassDensity & grassDistanceStep live)
    if (grassMeshRef.current) {
      const grassOn = Boolean(sw.grass_instancing && !lowGraphics && !softGl);
      grassMeshRef.current.visible = grassOn;
      if (grassOn) {
        grassMeshRef.current.count = Math.max(0, Math.floor(grassSamples.length * params.grassDensity));
        const gu = grassMat.uniforms;
        gu.uTime.value = t;
        gu.uWindDir.value.copy(LIVE_WIND_STATE.direction);
        gu.uWindSpeed.value = LIVE_WIND_STATE.speed;
        gu.uSunDir.value.copy(sunVecTmp);
        gu.uSunColor.value.copy(sunColTmp);
        gu.uMaxDistance.value = getGrassCullDistanceMeters();
        gu.uEnableWind.value = sw.foliage_wind_animation && sw.vertex_wind ? 1 : 0;
        gu.uEnableTranslucency.value = sw.foliage_translucency || sw.leaf_backlighting ? 1 : 0;
        gu.uEnableDitherFade.value = sw.dithered_lod_transition && sw.distance_culling ? 1 : 0;
        gu.uEnableInteraction.value = sw.grass_interaction ? 1 : 0;
        gu.uNightFactor.value = night;
        setGrassInteractor(0, camera.position.x * 0.25, 0, camera.position.z * 0.25, 2.2);
      }
    }

    // 6. Update GPU Atmospheric Dust/Haze Particles
    if (dustPointsRef.current) {
      const showDust = Boolean(sw.dust_haze && sw.gpu_particles && !lowGraphics && !softGl);
      dustPointsRef.current.visible = showDust;
      if (showDust) {
        dustMat.uniforms.uTime.value = t;
        dustMat.uniforms.uWindDir.value.copy(LIVE_WIND_STATE.direction);
        dustMat.uniforms.uWindSpeed.value = LIVE_WIND_STATE.speed;
        dustMat.uniforms.uOpacity.value =
          weather === "dust_storm" ? 0.76
          : weather === "harmattan" ? 0.48
          : weather === "humid_heat" ? 0.32
          : night > 0.5 ? 0.14
          : 0.22;
      }
    }

    // 7. Clustered Forward Lighting, World Partition Streaming, Physics & Game Feel tick
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const res = LIVE_AAA_LIGHTING.clusters.cullLightsToClusters(camera as THREE.PerspectiveCamera);
      LIVE_AAA_LIGHTING.activeClusterAssignments = res.clusterAssignments;
    }
    LIVE_WORLD_PARTITION.updateAroundCamera(camera.position);
    const { simDt } = LIVE_GAME_FEEL.step(dt);
    LIVE_PHYSICS_WORLD.step(simDt, 0);
    LIVE_AAA_AUDIO.stepDynamicMix(dt);
  });

  if (softGl) return null;

  return (
    <group name="obuasi-aaa-orchestrator">
      <primitive object={shLightProbe} />
      <mesh ref={skyMeshRef} geometry={skyGeo} material={skyMat} frustumCulled={false} renderOrder={-10} />
      <instancedMesh
        ref={grassMeshRef}
        args={[grassGeo, grassMat, Math.max(1, grassSamples.length)]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      />
      <points ref={dustPointsRef} geometry={dustGeo} material={dustMat} frustumCulled={false} />
    </group>
  );
});

export default AAARenderOrchestrator;
