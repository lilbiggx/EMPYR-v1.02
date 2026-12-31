import { memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useMapPerfProfile } from "./pixel";
import { getLeafParticleTexture, getSoftParticleTexture } from "./proceduralTextures";

export type EnvironmentalParticlePreset =
  | "obuasi"
  | "compound"
  | "forge"
  | "mine"
  | "lab"
  | "farm"
  | "arena";

interface EnvironmentalParticles3DProps {
  preset?: EnvironmentalParticlePreset;
  weather?: string;
  isNight?: boolean;
  nightFactor?: number;
  center?: [number, number, number];
  bounds?: [number, number, number];
  followCamera?: boolean;
  intensity?: number;
}

interface PresetConfig {
  baseCount: number;
  secondaryCount: number;
  defaultBounds: [number, number, number];
  primarySize: number;
  secondarySize: number;
}

const PRESETS: Record<EnvironmentalParticlePreset, PresetConfig> = {
  obuasi: { baseCount: 220, secondaryCount: 70, defaultBounds: [86, 22, 86], primarySize: 0.78, secondarySize: 0.56 },
  compound: { baseCount: 95, secondaryCount: 36, defaultBounds: [26, 9, 26], primarySize: 0.24, secondarySize: 0.22 },
  forge: { baseCount: 120, secondaryCount: 44, defaultBounds: [20, 9, 20], primarySize: 0.22, secondarySize: 0.34 },
  mine: { baseCount: 110, secondaryCount: 40, defaultBounds: [24, 10, 24], primarySize: 0.24, secondarySize: 0.22 },
  lab: { baseCount: 100, secondaryCount: 38, defaultBounds: [20, 8, 20], primarySize: 0.28, secondarySize: 0.20 },
  farm: { baseCount: 110, secondaryCount: 46, defaultBounds: [26, 10, 26], primarySize: 0.22, secondarySize: 0.28 },
  arena: { baseCount: 85, secondaryCount: 30, defaultBounds: [14, 6, 14], primarySize: 0.16, secondarySize: 0.15 },
};

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const EnvironmentalParticles3D = memo(function EnvironmentalParticles3D({
  preset = "obuasi",
  weather = "clear",
  isNight = false,
  nightFactor = 0,
  center = [0, 0, 0],
  bounds,
  followCamera = false,
  intensity = 1,
}: EnvironmentalParticles3DProps) {
  const perf = useMapPerfProfile();
  const cfg = PRESETS[preset] || PRESETS.obuasi;
  const scaleMult = perf.isSoft ? 0.3 : perf.isLowSpec ? 0.48 : perf.isMobile ? 0.55 : 1.0;
  const primaryCount = Math.max(16, Math.round(cfg.baseCount * scaleMult * Math.max(0.3, intensity)));
  const secondaryCount = Math.max(10, Math.round(cfg.secondaryCount * scaleMult * Math.max(0.3, intensity)));
  const bx = bounds ? bounds[0] : cfg.defaultBounds[0];
  const by = bounds ? bounds[1] : cfg.defaultBounds[1];
  const bz = bounds ? bounds[2] : cfg.defaultBounds[2];

  const primaryRef = useRef<THREE.Points>(null);
  const secondaryRef = useRef<THREE.Points>(null);
  const frameAccumRef = useRef(0);

  const w = String(weather || "clear").toLowerCase();
  const isDustStorm = w === "dust_storm";
  const isHarmattan = isDustStorm || w.includes("harmattan") || w.includes("dust") || w.includes("dry");
  const isRain = w === "drizzle" || w.includes("rain") || w.includes("storm") || w.includes("monsoon");
  const isFog = w.includes("fog") || w.includes("mist") || w === "overcast";
  const isBreeze = w === "coastal_breeze";
  const isHeat = w === "humid_heat";
  const isRainbow = w === "rainbow_clearing";
  const effectiveNight = Math.max(isNight ? 0.85 : 0, nightFactor || 0);

  const primaryData = useMemo(() => {
    const rng = seededRand(104729 + primaryCount * 31 + preset.length * 17);
    const pos = new Float32Array(primaryCount * 3);
    const vel = new Float32Array(primaryCount * 3);
    const phase = new Float32Array(primaryCount);
    for (let i = 0; i < primaryCount; i++) {
      pos[i * 3 + 0] = (rng() - 0.5) * bx;
      pos[i * 3 + 1] = rng() * by + 0.3;
      pos[i * 3 + 2] = (rng() - 0.5) * bz;
      vel[i * 3 + 0] = (rng() - 0.5) * 0.8;
      vel[i * 3 + 1] = 0.2 + rng() * 0.9;
      vel[i * 3 + 2] = (rng() - 0.5) * 0.8;
      phase[i] = rng() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { geo, pos, vel, phase };
  }, [primaryCount, bx, by, bz, preset]);

  const secondaryData = useMemo(() => {
    const rng = seededRand(224737 + secondaryCount * 47 + preset.length * 29);
    const pos = new Float32Array(secondaryCount * 3);
    const vel = new Float32Array(secondaryCount * 3);
    const phase = new Float32Array(secondaryCount);
    for (let i = 0; i < secondaryCount; i++) {
      pos[i * 3 + 0] = (rng() - 0.5) * bx;
      pos[i * 3 + 1] = rng() * by + 0.4;
      pos[i * 3 + 2] = (rng() - 0.5) * bz;
      vel[i * 3 + 0] = 0.35 + rng() * 0.9;
      vel[i * 3 + 1] = -0.15 - rng() * 0.45;
      vel[i * 3 + 2] = (rng() - 0.5) * 0.7;
      phase[i] = rng() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { geo, pos, vel, phase };
  }, [secondaryCount, bx, by, bz, preset]);

  const primaryMat = useMemo(() => {
    return new THREE.PointsMaterial({
      map: getSoftParticleTexture(),
      size: cfg.primarySize,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      color: "#fde68a",
    });
  }, [cfg.primarySize]);

  const secondaryMat = useMemo(() => {
    const useLeaf = preset === "obuasi" || preset === "farm" || preset === "compound";
    return new THREE.PointsMaterial({
      map: useLeaf ? getLeafParticleTexture() : getSoftParticleTexture(),
      size: cfg.secondarySize,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      sizeAttenuation: true,
      blending: useLeaf ? THREE.NormalBlending : THREE.AdditiveBlending,
      color: useLeaf ? "#84a955" : "#fb923c",
    });
  }, [cfg.secondarySize, preset]);

  useEffect(() => {
    return () => {
      primaryData.geo.dispose();
      secondaryData.geo.dispose();
      primaryMat.dispose();
      secondaryMat.dispose();
    };
  }, [primaryData, secondaryData, primaryMat, secondaryMat]);

  useEffect(() => {
    if (preset === "forge") {
      primaryMat.color.set("#ff8c24");
      primaryMat.opacity = 0.82;
      primaryMat.blending = THREE.AdditiveBlending;
      secondaryMat.color.set("#cbd5e1");
      secondaryMat.opacity = 0.24;
      secondaryMat.blending = THREE.NormalBlending;
    } else if (preset === "lab") {
      primaryMat.color.set("#67e8f9");
      primaryMat.opacity = 0.46;
      primaryMat.blending = THREE.AdditiveBlending;
      secondaryMat.color.set("#c084fc");
      secondaryMat.opacity = 0.52;
      secondaryMat.blending = THREE.AdditiveBlending;
    } else if (preset === "mine") {
      primaryMat.color.set("#d6b98c");
      primaryMat.opacity = 0.42;
      primaryMat.blending = THREE.NormalBlending;
      secondaryMat.color.set("#facc15");
      secondaryMat.opacity = 0.72;
      secondaryMat.blending = THREE.AdditiveBlending;
    } else if (preset === "arena") {
      primaryMat.color.set(effectiveNight > 0.45 ? "#93c5fd" : "#f5d08a");
      primaryMat.opacity = 0.42;
      primaryMat.blending = THREE.AdditiveBlending;
      secondaryMat.color.set("#e2e8f0");
      secondaryMat.opacity = 0.28;
      secondaryMat.blending = THREE.AdditiveBlending;
    } else {
      if (isDustStorm) {
        primaryMat.color.set("#d97736");
        primaryMat.opacity = 0.72;
        primaryMat.blending = THREE.NormalBlending;
      } else if (isHarmattan) {
        primaryMat.color.set("#e0a458");
        primaryMat.opacity = 0.54;
        primaryMat.blending = THREE.NormalBlending;
      } else if (isRain) {
        primaryMat.color.set("#cbd5e1");
        primaryMat.opacity = 0.34;
        primaryMat.blending = THREE.NormalBlending;
      } else if (isFog) {
        primaryMat.color.set("#e2e8f0");
        primaryMat.opacity = 0.32;
        primaryMat.blending = THREE.NormalBlending;
      } else if (isHeat && effectiveNight < 0.45) {
        primaryMat.color.set("#fbbf24");
        primaryMat.opacity = 0.46;
        primaryMat.blending = THREE.AdditiveBlending;
      } else if (isRainbow && effectiveNight < 0.45) {
        primaryMat.color.set("#e0f2fe");
        primaryMat.opacity = 0.50;
        primaryMat.blending = THREE.AdditiveBlending;
      } else if (effectiveNight > 0.45) {
        primaryMat.color.set("#bef264");
        primaryMat.opacity = 0.78;
        primaryMat.blending = THREE.AdditiveBlending;
      } else {
        primaryMat.color.set("#fef08a");
        primaryMat.opacity = 0.38;
        primaryMat.blending = THREE.AdditiveBlending;
      }

      if (preset === "obuasi" || preset === "farm" || preset === "compound") {
        secondaryMat.color.set(isDustStorm ? "#b45309" : isHarmattan ? "#c0843c" : effectiveNight > 0.5 ? "#86efac" : "#84a955");
        secondaryMat.opacity = isRain ? 0.25 : isBreeze || isDustStorm ? 0.78 : 0.62;
        secondaryMat.blending = effectiveNight > 0.5 ? THREE.AdditiveBlending : THREE.NormalBlending;
      }
    }
    primaryMat.needsUpdate = true;
    secondaryMat.needsUpdate = true;
  }, [preset, isDustStorm, isHarmattan, isRain, isFog, isBreeze, isHeat, isRainbow, effectiveNight, primaryMat, secondaryMat]);

  useFrame(({ clock, camera }, delta) => {
    const dt = Math.min(0.06, delta || 0.016);
    if (perf.isLowSpec || perf.isMobile || perf.isSoft) {
      frameAccumRef.current += dt;
      if (frameAccumRef.current < 0.032) return;
      frameAccumRef.current = 0;
    }

    const t = clock.elapsedTime;
    const cx = followCamera ? camera.position.x : center[0];
    const cy = followCamera ? Math.max(center[1], camera.position.y - by * 0.45) : center[1];
    const cz = followCamera ? camera.position.z : center[2];

    if (primaryRef.current) {
      primaryRef.current.position.set(cx, cy, cz);
    }
    if (secondaryRef.current) {
      secondaryRef.current.position.set(cx, cy, cz);
    }

    const halfX = bx * 0.5;
    const halfZ = bz * 0.5;
    const windX = isDustStorm ? 7.2 : isHarmattan ? 4.4 : isBreeze ? 3.8 : isRain ? 2.6 : preset === "forge" ? 0.35 : 0.75;
    const windZ = isDustStorm ? 2.8 : isHarmattan ? 1.8 : isBreeze ? 1.6 : isRain ? 1.2 : 0.3;
    const riseMult = preset === "forge" ? 2.4 : preset === "lab" ? 1.3 : isRain ? -2.8 : isHeat ? 0.95 : 0.45;

    const pPos = primaryData.pos;
    const pVel = primaryData.vel;
    const pPh = primaryData.phase;
    for (let i = 0; i < primaryCount; i++) {
      const i3 = i * 3;
      const ph = pPh[i];
      let x = pPos[i3] + (pVel[i3] + windX + Math.sin(t * 0.9 + ph) * 0.45) * dt;
      let y = pPos[i3 + 1] + (pVel[i3 + 1] * riseMult + Math.cos(t * 1.3 + ph) * 0.25) * dt;
      let z = pPos[i3 + 2] + (pVel[i3 + 2] + windZ + Math.cos(t * 0.8 + ph) * 0.40) * dt;

      if (x > halfX) x -= bx;
      else if (x < -halfX) x += bx;
      if (z > halfZ) z -= bz;
      else if (z < -halfZ) z += bz;
      if (y > by) y = 0.25;
      else if (y < 0.15) y = by - 0.25;

      pPos[i3] = x;
      pPos[i3 + 1] = y;
      pPos[i3 + 2] = z;
    }
    (primaryData.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    const sPos = secondaryData.pos;
    const sVel = secondaryData.vel;
    const sPh = secondaryData.phase;
    const secRise = preset === "forge" || preset === "lab" ? 1.0 : -0.85;
    for (let i = 0; i < secondaryCount; i++) {
      const i3 = i * 3;
      const ph = sPh[i];
      let x = sPos[i3] + (sVel[i3] * (isHarmattan ? 2.2 : 1.0) + Math.sin(t * 1.4 + ph) * 0.65) * dt;
      let y = sPos[i3 + 1] + (sVel[i3 + 1] * Math.abs(secRise) * (secRise < 0 ? 1 : -1) + Math.sin(t * 2.1 + ph) * 0.20) * dt;
      let z = sPos[i3 + 2] + (sVel[i3 + 2] + Math.cos(t * 1.2 + ph) * 0.55) * dt;

      if (x > halfX) x -= bx;
      else if (x < -halfX) x += bx;
      if (z > halfZ) z -= bz;
      else if (z < -halfZ) z += bz;
      if (y > by) y = 0.35;
      else if (y < 0.2) y = by - 0.35;

      sPos[i3] = x;
      sPos[i3 + 1] = y;
      sPos[i3 + 2] = z;
    }
    (secondaryData.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <group>
      <points ref={primaryRef} geometry={primaryData.geo} material={primaryMat} frustumCulled={false} renderOrder={4} />
      <points ref={secondaryRef} geometry={secondaryData.geo} material={secondaryMat} frustumCulled={false} renderOrder={4} />
    </group>
  );
});

export default EnvironmentalParticles3D;
