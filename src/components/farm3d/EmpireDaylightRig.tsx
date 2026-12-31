import React, { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useGame } from "../../store/game";
import { useGraphicsStore } from "../../store/graphics";
import { computeNightLightFactor } from "../three/MapAtmosphere";
export interface FacilityCameraState {
  yaw: number;
  targetYaw: number;
  pitch: number;
  targetPitch: number;
  dist: number;
  targetDist: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  desiredTargetX: number;
  desiredTargetY: number;
  desiredTargetZ: number;
}
export const ISO_PITCH = (35.264 * Math.PI) / 180;
export const ISO_YAW = Math.PI / 4;
export function createFacilityCamera(
  center: [number, number, number],
  dist = 22.5
): FacilityCameraState {
  return {
    yaw: ISO_YAW,
    targetYaw: ISO_YAW,
    pitch: ISO_PITCH,
    targetPitch: ISO_PITCH,
    dist,
    targetDist: dist,
    targetX: center[0],
    targetY: center[1],
    targetZ: center[2],
    desiredTargetX: center[0],
    desiredTargetY: center[1],
    desiredTargetZ: center[2],
  };
}
const EMPIRE_KEYFRAMES = [
  {hour: 0.0, sunColor: "#d8e4ff", sunIntensity: 0.86, skyColor: "#4c5b8c", groundColor: "#6d5240", hemiIntensity: 0.92, rimColor: "#ffcb82", rimIntensity: 0.46, fogColor: "#1d2438",},
  {hour: 5.5, sunColor: "#ffc482", sunIntensity: 1.85, skyColor: "#92a4cf", groundColor: "#75523b", hemiIntensity: 0.82, rimColor: "#ffd294", rimIntensity: 0.36, fogColor: "#2f2c3f",},
  {hour: 8.0, sunColor: "#ffebc2", sunIntensity: 2.38, skyColor: "#a2d4f5", groundColor: "#7c634a", hemiIntensity: 0.80, rimColor: "#b8ecff", rimIntensity: 0.34, fogColor: "#465a6e",},
  {hour: 13.0, sunColor: "#fff2d4", sunIntensity: 2.48, skyColor: "#a8dcf8", groundColor: "#856a50", hemiIntensity: 0.84, rimColor: "#c2f2ff", rimIntensity: 0.34, fogColor: "#4d6378",},
  {hour: 17.5, sunColor: "#ffb362", sunIntensity: 2.26, skyColor: "#8c92c2", groundColor: "#774d36", hemiIntensity: 0.80, rimColor: "#ffc880", rimIntensity: 0.40, fogColor: "#362b3e",},
  {hour: 19.8, sunColor: "#c9d8ff", sunIntensity: 1.02, skyColor: "#505d8f", groundColor: "#70533c", hemiIntensity: 0.88, rimColor: "#ffca7d", rimIntensity: 0.44, fogColor: "#232942",},
  {hour: 24.0, sunColor: "#d8e4ff", sunIntensity: 0.86, skyColor: "#4c5b8c", groundColor: "#6d5240", hemiIntensity: 0.92, rimColor: "#ffcb82", rimIntensity: 0.46, fogColor: "#1d2438",},
];
const _tmpC0 = new THREE.Color();
const _tmpC1 = new THREE.Color();
function lerpHex(a: string, b: string, t: number): string {
  _tmpC0.set(a);
  _tmpC1.set(b);
  _tmpC0.lerp(_tmpC1, t);
  return `#${_tmpC0.getHexString()}`;
}
export const EMPIRE_WEATHER_LABELS: Record<string, string> = {
  clear: "Equatorial Sun",
  partly_cloudy: "Trade Clouds",
  humid_heat: "Sultry Heatwave",
  coastal_breeze: "Gulf Breeze",
  overcast: "Monsoon Overcast",
  drizzle: "Light Showers",
  rain: "Tropical Rain",
  thunderstorm: "Monsoon Squall",
  rainbow_clearing: "After-Rain Glow",
  fog: "Coastal Mist",
  harmattan: "Harmattan Haze",
  dust_storm: "Dust Squall",
};
export interface EmpireAtmosphereSnapshot {
  hour: number;
  weather: string;
  weatherLabel: string;
  timeLabel: string;
  sunPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  skyColor: string;
  groundColor: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  nightFactor: number;
  isNight: boolean;
  isRaining: boolean;
  isStorm: boolean;
  isHarmattan: boolean;
  isFog: boolean;
  lampPower: number;
}
export function formatEmpireHour(hour: number): string {
  const h = ((Number(hour) || 13) % 24 + 24) % 24;
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
export function computeEmpireFacilityAtmosphere(
  rawHour = 13.0,
  rawWeather = "clear"
): EmpireAtmosphereSnapshot {
  const h = ((Number(rawHour) || 13.0) % 24 + 24) % 24;
  const weather = String(rawWeather || "clear").toLowerCase();
  const nightFactor = computeNightLightFactor(h, weather);
  const dayT = Math.max(0, Math.min(1, (h - 6.0) / 12.0));
  const isDaySun = h >= 5.5 && h <= 19.0;
  const keyAzimuth = isDaySun ? THREE.MathUtils.lerp(0.92, 1.38, dayT) : 1.12;
  const keyElev = isDaySun ? 0.58 + Math.sin(dayT * Math.PI) * 0.34 : 0.68;
  const keyDist = 34.0;
  const horizR = Math.cos(keyElev) * keyDist;
  const sunPos: [number, number, number] = [Math.sin(keyAzimuth) * horizR, Math.sin(keyElev) * keyDist, Math.cos(keyAzimuth) * horizR,];
  let kf0 = EMPIRE_KEYFRAMES[0];
  let kf1 = EMPIRE_KEYFRAMES[EMPIRE_KEYFRAMES.length - 1];
  for (let i = 0; i < EMPIRE_KEYFRAMES.length - 1; i++) {
    if (h >= EMPIRE_KEYFRAMES[i].hour && h <= EMPIRE_KEYFRAMES[i + 1].hour) {
      kf0 = EMPIRE_KEYFRAMES[i];
      kf1 = EMPIRE_KEYFRAMES[i + 1];
      break;
    }
  }
  const segT = (h - kf0.hour) / Math.max(0.001, kf1.hour - kf0.hour);
  let sunColor = lerpHex(kf0.sunColor, kf1.sunColor, segT);
  let sunIntensity = THREE.MathUtils.lerp(kf0.sunIntensity, kf1.sunIntensity, segT);
  let skyColor = lerpHex(kf0.skyColor, kf1.skyColor, segT);
  let groundColor = lerpHex(kf0.groundColor, kf1.groundColor, segT);
  let hemiIntensity = THREE.MathUtils.lerp(kf0.hemiIntensity, kf1.hemiIntensity, segT);
  let rimColor = lerpHex(kf0.rimColor, kf1.rimColor, segT);
  let rimIntensity = THREE.MathUtils.lerp(kf0.rimIntensity, kf1.rimIntensity, segT);
  let fogColor = lerpHex(kf0.fogColor, kf1.fogColor, segT);
  let fogNear = 44;
  let fogFar = 104;
  const isNight = nightFactor >= 0.45;
  const isRaining = weather === "rain" || weather === "thunderstorm" || weather === "drizzle";
  const isStorm = weather === "thunderstorm";
  const isHarmattan = weather === "harmattan" || weather === "dust_storm";
  const isFog = weather === "fog";
  if (weather === "drizzle") {
    sunIntensity *= 0.84;
    hemiIntensity *= 0.94;
    fogColor = lerpHex(fogColor, isNight ? "#162233" : "#4b627d", 0.34);
    fogNear = 36;
    fogFar = 90;
  } else if (weather === "rain") {
    sunIntensity *= 0.74;
    hemiIntensity *= 0.90;
    fogColor = lerpHex(fogColor, isNight ? "#141f30" : "#3a4f69", 0.46);
    fogNear = 32;
    fogFar = 82;
  } else if (weather === "thunderstorm") {
    sunIntensity *= 0.62;
    hemiIntensity *= 0.82;
    fogColor = lerpHex(fogColor, "#0e1526", 0.58);
    fogNear = 28;
    fogFar = 74;
  } else if (weather === "overcast") {
    sunIntensity *= 0.78;
    hemiIntensity *= 0.92;
    fogColor = lerpHex(fogColor, isNight ? "#182230" : "#6b7988", 0.38);
    fogNear = 34;
    fogFar = 86;
  } else if (weather === "dust_storm") {
    sunColor = lerpHex(sunColor, "#e69448", 0.62);
    sunIntensity *= 0.76;
    fogColor = lerpHex(fogColor, isNight ? "#2b1c12" : "#8c613b", 0.66);
    fogNear = 20;
    fogFar = 60;
  } else if (weather === "harmattan") {
    sunColor = lerpHex(sunColor, "#f5b062", 0.42);
    fogColor = lerpHex(fogColor, isNight ? "#241a14" : "#6c523c", 0.48);
    fogNear = 28;
    fogFar = 78;
  } else if (weather === "fog") {
    sunIntensity *= 0.72;
    hemiIntensity *= 0.92;
    fogColor = lerpHex(fogColor, isNight ? "#1b283b" : "#667e96", 0.50);
    fogNear = 24;
    fogFar = 68;
  } else if (weather === "humid_heat") {
    sunColor = lerpHex(sunColor, "#ffd88a", 0.25);
    sunIntensity *= 1.06;
    fogColor = lerpHex(fogColor, isNight ? "#1d2536" : "#b8ab96", 0.26);
    fogNear = 36;
    fogFar = 92;
  } else if (weather === "coastal_breeze") {
    skyColor = lerpHex(skyColor, "#7fd0ff", 0.16);
    fogNear = 50;
    fogFar = 114;
  } else if (weather === "rainbow_clearing") {
    sunColor = lerpHex(sunColor, "#ffe09a", 0.28);
    sunIntensity *= 1.04;
    fogNear = 42;
    fogFar = 102;
  } else if (weather === "partly_cloudy") {
    sunIntensity *= 0.94;
    fogNear = 44;
    fogFar = 102;
  }
  const lampPower = Math.max(nightFactor, isStorm ? 0.82 : weather === "dust_storm" ? 0.52 : isRaining ? 0.35 : weather === "overcast" ? 0.22 : 0);
  return {
    hour: h,
    weather,
    weatherLabel: EMPIRE_WEATHER_LABELS[weather] || "Dry Heat",
    timeLabel: formatEmpireHour(h),
    sunPos,
    sunColor,
    sunIntensity,
    skyColor,
    groundColor,
    hemiIntensity,
    rimColor,
    rimIntensity,
    fogColor,
    fogNear,
    fogFar,
    nightFactor,
    isNight,
    isRaining,
    isStorm,
    isHarmattan,
    isFog,
    lampPower,
  };
}
export function useEmpireAtmosphereState(): EmpireAtmosphereSnapshot {
  const mapHour = useGame((s) => s.mapHour);
  const mapWeather = useGame((s) => s.mapWeather);
  return useMemo(() => computeEmpireFacilityAtmosphere(mapHour, mapWeather), [mapHour, mapWeather]);
}
const _rainDummy = new THREE.Object3D();
const _flashCol = new THREE.Color("#dbeafe");
const _lerpSunCol = new THREE.Color();
const _lerpSkyCol = new THREE.Color();
const _lerpFogCol = new THREE.Color();
export function EmpireSyncedAtmosphere() {
  const atmo = useEmpireAtmosphereState();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const { scene, gl } = useThree();
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const dustRef = useRef<THREE.InstancedMesh>(null);
  const lightningTimerRef = useRef(4.5);
  const lightningAgeRef = useRef(99);
  const rainGeo = useMemo(() => new THREE.BoxGeometry(0.032, 0.92, 0.032), []);
  const rainMat = useMemo(() => new THREE.MeshBasicMaterial({color: "#c8e3f8", transparent: true, opacity: 0.44, depthWrite: false,}), []);
  const dustGeo = useMemo(() => new THREE.BoxGeometry(0.14, 0.04, 0.14), []);
  const dustMat = useMemo(() => new THREE.MeshBasicMaterial({color: "#d4a373", transparent: true, opacity: 0.34, depthWrite: false,}), []);
  useEffect(() => {
    return () => {
      rainGeo.dispose();
      rainMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
    };
  }, [rainGeo, rainMat, dustGeo, dustMat]);
  const rainDrops = useMemo(() => {
    const arr: { x: number; y: number; z: number; speed: number }[] = [];
    for (let i = 0; i < 96; i++) {arr.push({x: (((i * 37) % 100) / 100) * 26 - 13, y: (((i * 53) % 100) / 100) * 16 + 1, z: (((i * 29) % 100) / 100) * 24 - 12, speed: 15 + (i % 5) * 2.4,});}
    return arr;
  }, []);
  const dustMotes = useMemo(() => {
    const arr: { x: number; y: number; z: number; speed: number; phase: number }[] = [];
    for (let i = 0; i < 64; i++) {arr.push({x: (((i * 41) % 100) / 100) * 26 - 13, y: (((i * 61) % 100) / 100) * 9 + 0.6, z: (((i * 23) % 100) / 100) * 24 - 12, speed: 2.2 + (i % 4) * 0.7, phase: i * 0.73,});}
    return arr;
  }, []);
  useEffect(() => {
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.04;
    scene.background = new THREE.Color(atmo.fogColor);
    scene.fog = new THREE.Fog(atmo.fogColor, atmo.fogNear, atmo.fogFar);
  }, [gl, scene, atmo.fogColor, atmo.fogNear, atmo.fogFar]);
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta || 0.016);
    let flash = 0;
    if (atmo.isStorm) {
      lightningTimerRef.current -= dt;
      if (lightningTimerRef.current <= 0) {lightningTimerRef.current = 4.5 + ((clock.elapsedTime * 13.7) % 5.5); lightningAgeRef.current = 0;}
      if (lightningAgeRef.current < 0.42) {
        lightningAgeRef.current += dt;
        const p = lightningAgeRef.current / 0.42;
        const p1 = Math.max(0, 1 - p * 3.5);
        const p2 = p > 0.3 && p < 0.78 ? Math.sin(((p - 0.3) / 0.48) * Math.PI) * 0.75 : 0;
        flash = Math.min(1, Math.max(p1, p2));
      }
    }
    if (keyLightRef.current) {
      _lerpSunCol.set(atmo.sunColor);
      if (flash > 0.04) _lerpSunCol.lerp(_flashCol, flash * 0.65);
      keyLightRef.current.color.copy(_lerpSunCol);
      keyLightRef.current.intensity = atmo.sunIntensity + flash * 1.45;
      keyLightRef.current.position.set(atmo.sunPos[0], atmo.sunPos[1], atmo.sunPos[2]);
    }
    if (hemiRef.current) {
      _lerpSkyCol.set(atmo.skyColor);
      if (flash > 0.04) _lerpSkyCol.lerp(_flashCol, flash * 0.5);
      hemiRef.current.color.copy(_lerpSkyCol);
      hemiRef.current.groundColor.set(atmo.groundColor);
      hemiRef.current.intensity = atmo.hemiIntensity + (lowGraphics ? 0.28 : 0) + flash * 0.55;
    }
    if (rimRef.current) {rimRef.current.color.set(atmo.rimColor); rimRef.current.intensity = atmo.rimIntensity;}
    if (scene.fog instanceof THREE.Fog && scene.background instanceof THREE.Color) {
      _lerpFogCol.set(atmo.fogColor);
      if (flash > 0.04) _lerpFogCol.lerp(_flashCol, flash * 0.35);
      scene.fog.color.copy(_lerpFogCol);
      scene.background.copy(_lerpFogCol);
    }
    if (atmo.isRaining && rainRef.current) {
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        d.y -= d.speed * dt;
        d.x -= (atmo.isStorm ? 3.2 : 1.7) * dt;
        if (d.y < -0.5) {d.y = 15.5 + (i % 3); d.x = (((i * 43 + Math.floor(clock.elapsedTime * 7)) % 100) / 100) * 26 - 13;}
        _rainDummy.position.set(d.x, d.y, d.z);
        _rainDummy.rotation.set(0, 0, atmo.isStorm ? -0.22 : -0.12);
        _rainDummy.scale.set(1, 1, 1);
        _rainDummy.updateMatrix();
        rainRef.current.setMatrixAt(i, _rainDummy.matrix);
      }
      rainRef.current.instanceMatrix.needsUpdate = true;
    }
    if (atmo.isHarmattan && dustRef.current) {
      const t = clock.elapsedTime;
      for (let i = 0; i < dustMotes.length; i++) {
        const m = dustMotes[i];
        m.x += m.speed * dt;
        if (m.x > 13) m.x = -13;
        const py = m.y + Math.sin(t * 1.4 + m.phase) * 0.35;
        _rainDummy.position.set(m.x, py, m.z);
        _rainDummy.rotation.set(0, t * 0.8 + m.phase, 0);
        _rainDummy.scale.set(1.2, 1, 1.2);
        _rainDummy.updateMatrix();
        dustRef.current.setMatrixAt(i, _rainDummy.matrix);
      }
      dustRef.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      <hemisphereLight ref={hemiRef} args={[atmo.skyColor, atmo.groundColor, atmo.hemiIntensity + (lowGraphics ? 0.28 : 0)]} />
      <directionalLight
        ref={keyLightRef}
        position={atmo.sunPos}
        intensity={atmo.sunIntensity}
        color={atmo.sunColor}
        castShadow={!lowGraphics}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.00024}
        shadow-normalBias={0.022}
        shadow-radius={3.4}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={1}
        shadow-camera-far={90}
      />
      {!lowGraphics && (<directionalLight ref={rimRef} position={[-18, 16, -14]} intensity={atmo.rimIntensity} color={atmo.rimColor} />)}
      {atmo.isRaining && (<instancedMesh ref={rainRef} args={[rainGeo, rainMat, rainDrops.length]} frustumCulled={false} />)}
      {atmo.isHarmattan && (<instancedMesh ref={dustRef} args={[dustGeo, dustMat, dustMotes.length]} frustumCulled={false} />)}
    </>
  );
}
export function EmpireNaturalDaylight() {return <EmpireSyncedAtmosphere />;}
export function useFacilityTouchOrbit(
  camRef: React.MutableRefObject<FacilityCameraState>,
  isDragGestureRef: React.MutableRefObject<boolean>,
  minDist = 11.5,
  maxDist = 34
) {
  const pointerStateRef = useRef({
    pointers: new Map<number, { x: number; y: number }>(),
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    pinchDist: 0,
    active: false,
  });
  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      const ps = pointerStateRef.current;
      ps.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ps.pointers.size === 1) {
        ps.active = true;
        ps.startX = e.clientX;
        ps.startY = e.clientY;
        ps.lastX = e.clientX;
        ps.lastY = e.clientY;
        isDragGestureRef.current = false;
      } else if (ps.pointers.size === 2) {
        isDragGestureRef.current = true;
        const pts = Array.from(ps.pointers.values());
        ps.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    },
    [isDragGestureRef]
  );
  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const ps = pointerStateRef.current;
      if (!ps.pointers.has(e.pointerId)) return;
      ps.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ps.pointers.size === 2) {
        const pts = Array.from(ps.pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (ps.pinchDist > 0) {const delta = ps.pinchDist - dist; camRef.current.targetDist = THREE.MathUtils.clamp(camRef.current.targetDist + delta * 0.045, minDist, maxDist);}
        ps.pinchDist = dist;
        isDragGestureRef.current = true;
        return;
      }
      if (!ps.active) return;
      const totalMove = Math.hypot(e.clientX - ps.startX, e.clientY - ps.startY);
      if (totalMove > 4) {isDragGestureRef.current = true;}
      if (isDragGestureRef.current) {
        const dx = e.clientX - ps.lastX;
        const dy = e.clientY - ps.lastY;
        camRef.current.targetYaw -= dx * 0.0075;
        camRef.current.targetPitch = THREE.MathUtils.clamp(camRef.current.targetPitch + dy * 0.0055, 0.32, 1.12);
      }
      ps.lastX = e.clientX;
      ps.lastY = e.clientY;
    },
    [camRef, isDragGestureRef, minDist, maxDist]
  );
  const onPointerUpOrCancel = useCallback(
    (e: React.PointerEvent) => {
      const ps = pointerStateRef.current;
      ps.pointers.delete(e.pointerId);
      if (ps.pointers.size < 2) {ps.pinchDist = 0;}
      if (ps.pointers.size === 0) {ps.active = false; window.setTimeout(() => {isDragGestureRef.current = false;}, 40);}
    },
    [isDragGestureRef]
  );
  const onWheel = useCallback((e: React.WheelEvent) => {camRef.current.targetDist = THREE.MathUtils.clamp(camRef.current.targetDist + e.deltaY * 0.015, minDist, maxDist);}, [camRef, minDist, maxDist]);
  return {onPointerDown, onPointerMove, onPointerUp: onPointerUpOrCancel, onPointerCancel: onPointerUpOrCancel, onWheel,};
}
