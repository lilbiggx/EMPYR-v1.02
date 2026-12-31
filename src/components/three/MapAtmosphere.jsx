import { useRef, useMemo, useEffect, useState, memo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bindSafeStudioEnvironment } from "../../lib/studioEnvironment";
import { softPoolTexture, updateFacadeLighting, useMapPerfProfile, LIVE_ZOOM_LOD, computeTideSnapshot, updateLiveTideState } from "./pixel";
import { getCityHillElevation } from "./TerrainCartographyAndRiverFlow";
import { EnvironmentalParticles3D } from "./EnvironmentalParticles3D";
import { useGame } from "../../store/game";
import { useGraphicsStore } from "../../store/graphics";
import { useAAAQualityStore } from "../../engine/aaa/qualitySettings";
import { applyTexelSnappedShadowConfig } from "../../engine/aaa/lightingShadowsEngine";
import { getCloudNoiseTexture } from "./proceduralTextures";
import {
  getSoundPrefs,
  setSoundPrefs,
  subscribeSoundPrefs,
  startRain as startRealRain,
  stopRain as stopRealRain,
  startLofiBeat as startRealLofi,
  stopLofiBeat as stopRealLofi,
  triggerThunder as triggerRealThunder,
  syncEnvironmentAudio,
} from "../../lib/sound";
import {Sun, Moon, Cloud, CloudSun, CloudDrizzle, CloudRain, Wind, CloudFog, Zap, Rainbow, Clock, Sparkles, ChevronDown, ChevronUp, Shield, Eye, Flame, Waves,} from "lucide-react";
export const TIME_MODES = [
  { id: "dawn", label: "Dawn", icon: Sun, hour: 6.5, desc: "Golden Amber Sunrise" },
  { id: "day", label: "Day", icon: Sun, hour: 13.0, desc: "Tropical Midday Sun" },
  { id: "dusk", label: "Dusk", icon: Sun, hour: 18.5, desc: "Sunset & Golden Hour" },
  { id: "night", label: "Night", icon: Moon, hour: 23.5, desc: "Midnight Underworld" },
];
export const MOON_PRESETS = [{ id: "new", label: "New", day: 0 }, { id: "waxing", label: "1st Qtr", day: 7.38 }, { id: "full", label: "Full", day: 14.77 }, { id: "waning", label: "3rd Qtr", day: 22.15 },];
export const WEATHER_MODES = [
  {
    id: "clear",
    label: "Equatorial Sun",
    shortLabel: "Clear Sun",
    icon: Sun,
    color: "#f59e0b",
    desc: "Bright Ghanaian Equatorial Sun",
    visibility: "520m (Crystal Clear)",
    perk: "Crisp rooftop sightlines across all 33 street zones under bright tropical West African sunshine.",
    perkIcon: Eye,
  },
  {
    id: "partly_cloudy",
    label: "Trade Clouds",
    shortLabel: "Cloudy",
    icon: CloudSun,
    color: "#fbbf24",
    desc: "Scattered Tropical Cumulus",
    visibility: "450m (Dappled Skies)",
    perk: "Warm dappled sunshine breaks through drifting tropical clouds, keeping markets lively and crops thriving.",
    perkIcon: Eye,
  },
  {
    id: "humid_heat",
    label: "Sultry Heatwave",
    shortLabel: "Heatwave",
    icon: Flame,
    color: "#f97316",
    desc: "Scorching March-April Heat",
    visibility: "360m (Thermal Shimmer)",
    perk: "Blazing 38°C equatorial heat shimmers off the asphalt, driving busy cold-drink hustles and tense patrols.",
    perkIcon: Flame,
  },
  {
    id: "coastal_breeze",
    label: "Gulf Breeze",
    shortLabel: "Sea Breeze",
    icon: Waves,
    color: "#22d3ee",
    desc: "Refreshing Atlantic Trade Wind",
    visibility: "560m (Crisp Sea Air)",
    perk: "Brisk Gulf of Guinea breezes sweep palms and open avenues, accelerating traffic and coastal commerce.",
    perkIcon: Eye,
  },
  {
    id: "overcast",
    label: "Monsoon Overcast",
    shortLabel: "Overcast",
    icon: Cloud,
    color: "#94a3b8",
    desc: "Heavy Pre-Rain Cloud Deck",
    visibility: "290m (Humid Overcast)",
    perk: "Thick silver-grey clouds gather over the Ashanti hills, muting daylight and softening patrol visibility.",
    perkIcon: Shield,
  },
  {
    id: "drizzle",
    label: "Light Showers",
    shortLabel: "Showers",
    icon: CloudDrizzle,
    color: "#7dd3fc",
    desc: "Passing Tropical Sun-Showers",
    visibility: "240m (Light Drizzle)",
    perk: "Gentle tropical showers glisten on the avenues as pedestrians pop umbrellas and hurry through the mist.",
    perkIcon: Shield,
  },
  {
    id: "rain",
    label: "Tropical Rain",
    shortLabel: "Monsoon",
    icon: CloudRain,
    color: "#38bdf8",
    desc: "Heavy Wet-Season Downpour",
    visibility: "180m (Monsoon Downpour)",
    perk: "Heavy tropical rain sheets drench the concrete trenches and shroud patrol sightlines at street level.",
    perkIcon: Shield,
  },
  {
    id: "thunderstorm",
    label: "Monsoon Squall",
    shortLabel: "Squall",
    icon: Zap,
    color: "#a855f7",
    desc: "West African Line Squall",
    visibility: "135m (Squall Obscured)",
    perk: "Low storm clouds, driving rain, and rolling thunder swallow engine noise along the expressway corridors.",
    perkIcon: Zap,
  },
  {
    id: "rainbow_clearing",
    label: "After-Rain Glow",
    shortLabel: "Rainbow",
    icon: Rainbow,
    color: "#34d399",
    desc: "Post-Shower Sunbreak & Rainbow",
    visibility: "490m (Fresh Washed Air)",
    perk: "Golden sunbeams and a vivid rainbow arch over steaming wet avenues, boosting hustles and rapid farm growth.",
    perkIcon: Sparkles,
  },
  {
    id: "fog",
    label: "Coastal Mist",
    shortLabel: "Sea Mist",
    icon: CloudFog,
    color: "#cbd5e1",
    desc: "Gulf & Rainforest Morning Mist",
    visibility: "155m (Dense Morning Mist)",
    perk: "Thick cool mist drifts inland from the coast and forest hills, cloaking backstreet syndicate movements.",
    perkIcon: Shield,
  },
  {
    id: "harmattan",
    label: "Harmattan Haze",
    shortLabel: "Harmattan",
    icon: Wind,
    color: "#d97706",
    desc: "Dry Saharan Trade Wind (Dec-Feb)",
    visibility: "210m (Dry Harmattan Haze)",
    perk: "Cool, parched Harmattan winds sweep fine golden Saharan dust across avenues, veiling checkpoints and roofs.",
    perkIcon: Flame,
  },
  {
    id: "dust_storm",
    label: "Dust Squall",
    shortLabel: "Dust Storm",
    icon: Wind,
    color: "#ea580c",
    desc: "Severe Harmattan Sahel Blow",
    visibility: "120m (Dense Red Dust)",
    perk: "Fierce laterite dust gusts engulf the skyline in amber haze, slowing convoys and granting premier stealth cover.",
    perkIcon: Flame,
  },
];
const _lerpColA = new THREE.Color();
const _lerpColB = new THREE.Color();
const _sunDirScratch = new THREE.Vector3();
const _focusScratch = new THREE.Vector3();
function smoothStep01(t) {const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c);}
function lerpHexColor(hexA, hexB, t) {
  _lerpColA.set(hexA);
  _lerpColB.set(hexB);
  _lerpColA.lerp(_lerpColB, smoothStep01(t));
  return `#${_lerpColA.getHexString()}`;
}
function lerpNum(a, b, t) {return a + (b - a) * smoothStep01(t);}
export function computeNightLightFactor(hour = 12, weather = "clear") {
  const h = ((Number(hour) || 0) % 24 + 24) % 24;
  let night = 0.0;
  if (h < 5.0 || h >= 20.0) {night = 1.0;} else if (h >= 5.0 && h < 7.6) {night = 1.0 - smoothStep01((h - 5.0) / 2.6);} else if (h >= 16.8 && h < 20.0) {night = smoothStep01((h - 16.8) / 3.2);}
  if (weather === "thunderstorm") night = Math.max(night, 0.34);
  else if (weather === "dust_storm") night = Math.max(night, 0.24);
  else if (weather === "rain" || weather === "fog" || weather === "overcast") night = Math.max(night, 0.16);
  else if (weather === "drizzle") night = Math.max(night, 0.10);
  return Math.max(0, Math.min(1, night));
}
const DAY_NIGHT_KEYFRAMES = [
  {
    hour: 0.0,
    sunColor: "#b8ccff",
    sunIntensity: 1.05,
    skyColor: "#263357",
    groundColor: "#4a2c1c",
    hemiIntensity: 0.72,
    rimColor: "#ffae42",
    rimIntensity: 0.74,
    envIntensity: 0.64,
    fogColor: "#0e1324",
    fogNear: 205,
    fogFar: 600,
  },
  {
    hour: 5.5,
    sunColor: "#ffad4e",
    sunIntensity: 2.38,
    skyColor: "#c8a182",
    groundColor: "#8a4826",
    hemiIntensity: 0.82,
    rimColor: "#ffc86b",
    rimIntensity: 0.56,
    envIntensity: 0.88,
    fogColor: "#432b26",
    fogNear: 195,
    fogFar: 585,
  },
  {
    hour: 8.0,
    sunColor: "#ffe4b0",
    sunIntensity: 2.74,
    skyColor: "#88c2e4",
    groundColor: "#834b2b",
    hemiIntensity: 0.8,
    rimColor: "#ffe0a8",
    rimIntensity: 0.42,
    envIntensity: 0.96,
    fogColor: "#78736c",
    fogNear: 190,
    fogFar: 575,
  },
  {
    hour: 13.0,
    sunColor: "#fff1cb",
    sunIntensity: 2.88,
    skyColor: "#7ec2e8",
    groundColor: "#8a502d",
    hemiIntensity: 0.82,
    rimColor: "#ffe6b0",
    rimIntensity: 0.44,
    envIntensity: 1.02,
    fogColor: "#87847a",
    fogNear: 195,
    fogFar: 590,
  },
  {
    hour: 17.5,
    sunColor: "#ff9538",
    sunIntensity: 2.78,
    skyColor: "#cc845c",
    groundColor: "#8f4222",
    hemiIntensity: 0.8,
    rimColor: "#ffb852",
    rimIntensity: 0.66,
    envIntensity: 0.92,
    fogColor: "#4c2c22",
    fogNear: 200,
    fogFar: 590,
  },
  {
    hour: 19.8,
    sunColor: "#b8c7ff",
    sunIntensity: 1.18,
    skyColor: "#303a66",
    groundColor: "#54311e",
    hemiIntensity: 0.74,
    rimColor: "#ffb54a",
    rimIntensity: 0.68,
    envIntensity: 0.68,
    fogColor: "#14182b",
    fogNear: 205,
    fogFar: 600,
  },
  {
    hour: 24.0,
    sunColor: "#b8ccff",
    sunIntensity: 1.05,
    skyColor: "#263357",
    groundColor: "#4a2c1c",
    hemiIntensity: 0.72,
    rimColor: "#ffae42",
    rimIntensity: 0.74,
    envIntensity: 0.64,
    fogColor: "#0e1324",
    fogNear: 205,
    fogFar: 600,
  },
];
function computeAtmosphereTarget(hour, weather) {
  const h = ((hour % 24) + 24) % 24;
  const nightFactor = computeNightLightFactor(h, weather);
  const sunOrbitAngle = ((h - 6.0) / 24.0) * Math.PI * 2.0;
  const sunElev = Math.sin(sunOrbitAngle);
  const moonOrbitAngle = sunOrbitAngle + Math.PI;
  const moonElev = Math.sin(moonOrbitAngle);
  const sunSkyRadius = 240.0;
  const moonSkyRadius = 240.0;
  const sunWorldPos = [Math.cos(sunOrbitAngle) * sunSkyRadius, 112.0 + Math.max(0, sunElev) * 98.0, -38.0 + sunElev * 128.0,];
  const moonWorldPos = [Math.cos(moonOrbitAngle) * moonSkyRadius, 112.0 + Math.max(0, moonElev) * 92.0, -28.0 + moonElev * 112.0,];
  const dayT = Math.max(0, Math.min(1, (h - 6.0) / 12.0));
  const isDaySun = h >= 5.5 && h <= 19.0;
  const keyAzimuth = isDaySun ? THREE.MathUtils.lerp(0.92, 1.38, dayT) : 1.12;
  const keyElev = isDaySun ? 0.58 + Math.sin(dayT * Math.PI) * 0.34 : 0.68;
  const keyDist = 96.0;
  const horizR = Math.cos(keyElev) * keyDist;
  const sunPos = [Math.sin(keyAzimuth) * horizR, Math.sin(keyElev) * keyDist, Math.cos(keyAzimuth) * horizR,];
  let kf0 = DAY_NIGHT_KEYFRAMES[0];
  let kf1 = DAY_NIGHT_KEYFRAMES[DAY_NIGHT_KEYFRAMES.length - 1];
  for (let i = 0; i < DAY_NIGHT_KEYFRAMES.length - 1; i++) {
    if (h >= DAY_NIGHT_KEYFRAMES[i].hour && h <= DAY_NIGHT_KEYFRAMES[i + 1].hour) {
      kf0 = DAY_NIGHT_KEYFRAMES[i];
      kf1 = DAY_NIGHT_KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.001, kf1.hour - kf0.hour);
  const segT = (h - kf0.hour) / span;
  let sunColor = lerpHexColor(kf0.sunColor, kf1.sunColor, segT);
  let sunIntensity = lerpNum(kf0.sunIntensity, kf1.sunIntensity, segT);
  let skyColor = lerpHexColor(kf0.skyColor, kf1.skyColor, segT);
  let groundColor = lerpHexColor(kf0.groundColor, kf1.groundColor, segT);
  let hemiIntensity = lerpNum(kf0.hemiIntensity, kf1.hemiIntensity, segT);
  let rimColor = lerpHexColor(kf0.rimColor, kf1.rimColor, segT);
  let rimIntensity = lerpNum(kf0.rimIntensity, kf1.rimIntensity, segT);
  let envIntensity = lerpNum(kf0.envIntensity, kf1.envIntensity, segT);
  let fogColor = lerpHexColor(kf0.fogColor, kf1.fogColor, segT);
  let fogNear = lerpNum(kf0.fogNear, kf1.fogNear, segT);
  let fogFar = lerpNum(kf0.fogFar, kf1.fogFar, segT);
  const isNight = nightFactor >= 0.5;
  if (weather === "rain") {
    sunIntensity *= 0.74;
    hemiIntensity *= 0.90;
    fogColor = lerpHexColor(fogColor, isNight ? "#141f30" : "#3a4f69", 0.46);
    fogNear = 155;
    fogFar = 430;
  } else if (weather === "drizzle") {
    sunIntensity *= 0.85;
    hemiIntensity *= 0.95;
    fogColor = lerpHexColor(fogColor, isNight ? "#182436" : "#647c94", 0.34);
    fogNear = 172;
    fogFar = 485;
  } else if (weather === "thunderstorm") {
    sunIntensity *= 0.62;
    hemiIntensity *= 0.82;
    fogColor = lerpHexColor(fogColor, "#0e1526", 0.58);
    fogNear = 150;
    fogFar = 400;
  } else if (weather === "overcast") {
    sunIntensity *= 0.69;
    hemiIntensity *= 0.94;
    skyColor = lerpHexColor(skyColor, isNight ? "#222c3f" : "#8094a8", 0.45);
    fogColor = lerpHexColor(fogColor, isNight ? "#192233" : "#6f8091", 0.48);
    fogNear = 162;
    fogFar = 450;
  } else if (weather === "partly_cloudy") {
    sunIntensity *= 0.93;
    hemiIntensity *= 1.02;
    fogColor = lerpHexColor(fogColor, isNight ? "#162033" : "#8ca5b8", 0.16);
    fogNear = 195;
    fogFar = 575;
  } else if (weather === "humid_heat") {
    sunIntensity *= 1.14;
    sunColor = lerpHexColor(sunColor, "#ffd27d", 0.38);
    rimColor = lerpHexColor(rimColor, "#ff9933", 0.42);
    fogColor = lerpHexColor(fogColor, isNight ? "#241914" : "#b89668", 0.36);
    fogNear = 176;
    fogFar = 490;
  } else if (weather === "coastal_breeze") {
    sunIntensity *= 1.04;
    skyColor = lerpHexColor(skyColor, isNight ? "#1c3352" : "#56b7e6", 0.28);
    fogColor = lerpHexColor(fogColor, isNight ? "#102136" : "#7eb6cf", 0.24);
    fogNear = 215;
    fogFar = 640;
  } else if (weather === "rainbow_clearing") {
    sunIntensity *= 1.08;
    sunColor = lerpHexColor(sunColor, "#ffe39c", 0.30);
    skyColor = lerpHexColor(skyColor, isNight ? "#233659" : "#68bce6", 0.25);
    fogColor = lerpHexColor(fogColor, isNight ? "#162236" : "#8fb8cc", 0.26);
    fogNear = 205;
    fogFar = 610;
  } else if (weather === "harmattan") {
    sunColor = lerpHexColor(sunColor, "#f5a54d", 0.52);
    fogColor = lerpHexColor(fogColor, isNight ? "#2a1b13" : "#9c7046", 0.54);
    fogNear = 150;
    fogFar = 405;
  } else if (weather === "dust_storm") {
    sunIntensity *= 0.66;
    hemiIntensity *= 0.88;
    sunColor = lerpHexColor(sunColor, "#e67e35", 0.68);
    skyColor = lerpHexColor(skyColor, isNight ? "#2e1b11" : "#b87442", 0.62);
    fogColor = lerpHexColor(fogColor, isNight ? "#2e1a10" : "#b56c3b", 0.72);
    fogNear = 112;
    fogFar = 320;
  } else if (weather === "fog") {
    sunIntensity *= 0.70;
    hemiIntensity *= 0.96;
    const mistTarget = isNight ? "#1e2e44" : "#8ba2b8";
    fogColor = lerpHexColor(fogColor, mistTarget, 0.62);
    fogNear = 128;
    fogFar = 365;
  }
  return {
    sunPos,
    sunWorldPos,
    moonWorldPos,
    sunElev,
    moonElev,
    sunColor,
    sunIntensity,
    skyColor,
    groundColor,
    hemiIntensity,
    rimColor,
    rimIntensity,
    envIntensity,
    ambientIntensity: 0.0,
    fogColor,
    fogNear,
    fogFar,
    isNight,
    nightFactor,
  };
}
class AtmosphereAudioEngine {
  startRain() {startRealRain();}
  stopRain() {stopRealRain();}
  playThunder() {triggerRealThunder();}
  startLofiBeat() {startRealLofi();}
  stopLofiBeat() {stopRealLofi();}
  setAudioEnabled(enable) {setSoundPrefs({ enabled: enable, lofi: enable, ambient: enable });}
}
export const soundEngine = new AtmosphereAudioEngine();
const LIGHTNING_BOLT_POOL_SEGS = 44;
const LIGHTNING_SHAFT_GEO = new THREE.CylinderGeometry(0.16, 0.42, 30, 8, 1, true);
const LIGHTNING_IMPACT_GEO = new THREE.CircleGeometry(6.5, 16);
LIGHTNING_IMPACT_GEO.rotateX(-Math.PI / 2);
const MIST_CLOUD_CANOPY_GEO = new THREE.PlaneGeometry(520, 440, 1, 1);
MIST_CLOUD_CANOPY_GEO.rotateX(-Math.PI / 2);
const MIST_CLOUD_VERT = `
  varying vec2 vWorldXZ;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldXZ = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const MIST_CLOUD_FRAG = `
  uniform sampler2D uNoiseMap;
  uniform float uTime;
  uniform float uNightFactor;
  uniform float uMistDensity;
  uniform vec3 uTint;
  varying vec2 vWorldXZ;
  void main() {
    if (uMistDensity <= 0.01) discard;
    vec2 p = vWorldXZ;
    vec3 s1 = texture2D(uNoiseMap, p * 0.0046 + vec2(-uTime * 0.0055, uTime * 0.0022)).rgb;
    vec3 s2 = texture2D(uNoiseMap, p * 0.0092 + vec2(-uTime * 0.0082, -uTime * 0.0035) + vec2(s1.r * 0.2, -s1.g * 0.16)).rgb;
    float puff = smoothstep(0.42, 0.84, s1.b * 0.56 + s2.b * 0.44);
    float edgeFade = 1.0 - smoothstep(140.0, 235.0, length(p * vec2(0.9, 1.1)));
    float alpha = puff * uMistDensity * edgeFade;
    if (alpha < 0.008) discard;
    vec3 dayCol = mix(vec3(0.82, 0.88, 0.94), vec3(0.97, 0.98, 1.0), puff);
    vec3 nightCol = mix(vec3(0.14, 0.21, 0.34), vec3(0.28, 0.36, 0.52), puff);
    vec3 col = mix(mix(dayCol, nightCol, uNightFactor), uTint, 0.28);
    gl_FragColor = vec4(col, alpha);
  }
`;
function populateLightningBoltArray(arr, strikeX, strikeZ) {
  let ptr = 0;
  const pushSeg = (x1, y1, z1, x2, y2, z2) => {
    if (ptr + 6 > arr.length) return;
    arr[ptr++] = x1;
    arr[ptr++] = y1;
    arr[ptr++] = z1;
    arr[ptr++] = x2;
    arr[ptr++] = y2;
    arr[ptr++] = z2;
  };
  let cx = strikeX + (Math.random() - 0.5) * 8.0;
  let cy = 31.0;
  let cz = strikeZ + (Math.random() - 0.5) * 8.0;
  const trunkSteps = 16;
  for (let i = 1; i <= trunkSteps; i++) {
    const t = i / trunkSteps;
    const ny = 31.0 * (1 - t);
    const spread = (1 - t * 0.65) * 2.2;
    const nx = i === trunkSteps ? strikeX : cx + (strikeX - cx) * (1 / (trunkSteps - i + 1)) + (Math.random() - 0.5) * spread;
    const nz = i === trunkSteps ? strikeZ : cz + (strikeZ - cz) * (1 / (trunkSteps - i + 1)) + (Math.random() - 0.5) * spread;
    pushSeg(cx, cy, cz, nx, ny, nz);
    if (i === 4 || i === 8 || i === 11) {
      let fx = nx;
      let fy = ny;
      let fz = nz;
      const dirX = (Math.random() > 0.5 ? 1 : -1) * (1.4 + Math.random() * 1.6);
      const dirZ = (Math.random() - 0.5) * 2.2;
      for (let f = 0; f < 5; f++) {
        const fnx = fx + dirX + (Math.random() - 0.5) * 1.1;
        const fny = Math.max(1.2, fy - (1.8 + Math.random() * 1.5));
        const fnz = fz + dirZ + (Math.random() - 0.5) * 1.1;
        pushSeg(fx, fy, fz, fnx, fny, fnz);
        fx = fnx;
        fy = fny;
        fz = fnz;
      }
    }
    cx = nx;
    cy = ny;
    cz = nz;
  }
  while (ptr < arr.length) arr[ptr++] = 0;
}
export function DynamicSkyAndLights({ hour, weather, cityEventId = null, controlsRef = null, hideMistCanopy = false }) {
  const { scene, gl } = useThree();
  const perf = useMapPerfProfile();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const storeHourBucket = useGame((s) => Math.round(((s.mapHour ?? 12.0) * 2)) * 0.5);
  const particleNightFactor = computeNightLightFactor(hour !== undefined ? hour : storeHourBucket, weather);
  const isSoft = perf.isSoft;
  const isLowSpec = perf.isLowSpec || lowGraphics;
  const shadowMapSize = perf.shadowMapSize;
  const shadowFrustumHalf = 58;
  const hemiRef = useRef();
  const keyLightRef = useRef();
  const rimLightRef = useRef();
  const keyTarget = useMemo(() => new THREE.Object3D(), []);
  const sunOffsetRef = useRef(new THREE.Vector3(68, 56, 36));
  const atmoAccumRef = useRef(1.0);
  const rainWetnessRef = useRef(0.0);
  useEffect(() => {if (keyLightRef.current) {keyLightRef.current.target = keyTarget;}}, [keyTarget]);
  const lightningTimerRef = useRef(1.8);
  const lightningAgeRef = useRef(99.0);
  const lightningDurRef = useRef(0.32);
  const lightningPosRef = useRef({ x: 8, z: -6, y: 0 });
  const lightningLineRef = useRef();
  const lightningGlowLineRef = useRef();
  const lightningShaftRef = useRef();
  const lightningImpactRef = useRef();
  const lightningPointRef = useRef();
  const lightningGeo = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(LIGHTNING_BOLT_POOL_SEGS * 6), 3));
    return geom;
  }, []);
  const lightningMat = useMemo(() => new THREE.LineBasicMaterial({color: "#f0f9ff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,}), []);
  const lightningGlowMat = useMemo(() => new THREE.LineBasicMaterial({color: "#38bdf8", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,}), []);
  const lightningShaftMat = useMemo(() => new THREE.MeshBasicMaterial({color: "#bae6fd", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,}), []);
  const lightningImpactMat = useMemo(() => new THREE.MeshBasicMaterial({color: "#e0f2fe", map: softPoolTexture("#ffffff"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,}), []);
  const mistCloudMat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uNoiseMap: { value: getCloudNoiseTexture() },
      uTime: { value: 0 },
      uNightFactor: { value: 0 },
      uMistDensity: { value: 0.14 },
      uTint: { value: new THREE.Color("#cbd5e1") },
    },
    vertexShader: MIST_CLOUD_VERT,
    fragmentShader: MIST_CLOUD_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }), []);
  const ignoreRaycast = useMemo(() => () => null, []);
  useEffect(() => {
    return () => {
      lightningGeo.dispose();
      lightningMat.dispose();
      lightningGlowMat.dispose();
      lightningShaftMat.dispose();
      lightningImpactMat.dispose();
      mistCloudMat.dispose();
    };
  }, [lightningGeo, lightningMat, lightningGlowMat, lightningShaftMat, lightningImpactMat, mistCloudMat]);
  useEffect(() => {if (!gl || isLowSpec || isSoft) {scene.environment = null; return;} return bindSafeStudioEnvironment(gl, scene, { intensity: 0.72 });}, [scene, gl, isLowSpec, isSoft]);
  const _skyColor = useMemo(() => new THREE.Color(), []);
  const _groundColor = useMemo(() => new THREE.Color(), []);
  const _sunColor = useMemo(() => new THREE.Color(), []);
  const _rimColor = useMemo(() => new THREE.Color(), []);
  const _flashCol = useMemo(() => new THREE.Color("#dbeafe"), []);
  const _fogColor = useMemo(() => new THREE.Color(), []);
  useEffect(() => {if (weather === "thunderstorm") {lightningTimerRef.current = 0.7;} else if (weather === "rain") {lightningTimerRef.current = 1.6;} else {lightningAgeRef.current = 99.0;}}, [weather]);
  useEffect(() => {
    const liveHour = hour !== undefined ? hour : (useGame.getState().mapHour ?? 12.0);
    syncEnvironmentAudio(liveHour, weather);
    if (weather === "drizzle" || weather === "rain" || weather === "thunderstorm") {soundEngine.startRain();} else {soundEngine.stopRain();}
  }, [weather, hour]);
  useFrame((state, delta) => {
    const dt = Math.min(0.1, delta || 0.033);
    const isStormActive = weather === "thunderstorm" || weather === "rain";
    atmoAccumRef.current += dt;
    if (!isStormActive && atmoAccumRef.current < 0.065) return;
    const stepDt = Math.min(0.15, atmoAccumRef.current);
    atmoAccumRef.current = 0;
    const st = useGame.getState();
    const liveHour = hour !== undefined ? hour : (st.mapHour ?? 12.0);
    const liveLunarDay = st.lunarDay ?? 14.77;
    updateLiveTideState(liveHour, liveLunarDay);
    const target = computeAtmosphereTarget(liveHour, weather);
    let flashIntensity = 0;
    if (isStormActive) {
      lightningTimerRef.current -= dt;
      if (lightningTimerRef.current <= 0) {
        const sx = (Math.random() - 0.5) * 165;
        const sz = -72 + Math.random() * 115;
        const sy = getCityHillElevation(sx, sz);
        lightningPosRef.current.x = sx;
        lightningPosRef.current.z = sz;
        lightningPosRef.current.y = sy;
        lightningAgeRef.current = 0;
        lightningDurRef.current = weather === "thunderstorm" ? 0.34 : 0.26;
        const posAttr = lightningGeo.attributes.position;
        populateLightningBoltArray(posAttr.array, sx, sz);
        posAttr.needsUpdate = true;
        lightningGeo.computeBoundingSphere();
        soundEngine.playThunder();
        lightningTimerRef.current = weather === "thunderstorm" ? 2.2 + Math.random() * 4.2 : 5.8 + Math.random() * 7.5;
      }
      if (lightningAgeRef.current < lightningDurRef.current) {
        lightningAgeRef.current += dt;
        const p = lightningAgeRef.current / lightningDurRef.current;
        const pulse1 = Math.max(0, 1 - p * 3.4);
        const pulse2 = p > 0.28 && p < 0.78 ? Math.sin(((p - 0.28) / 0.5) * Math.PI) * 0.85 : 0;
        flashIntensity = Math.min(1.0, Math.max(pulse1, pulse2));
      }
    }
    const boltVisible = isStormActive && flashIntensity > 0.02;
    const groundY = lightningPosRef.current.y || 0;
    if (lightningLineRef.current) {
      lightningLineRef.current.visible = boltVisible;
      lightningLineRef.current.position.y = groundY;
      lightningMat.opacity = flashIntensity;
    }
    if (lightningGlowLineRef.current) {
      lightningGlowLineRef.current.visible = boltVisible;
      lightningGlowLineRef.current.position.set(0.14, groundY, 0.14);
      lightningGlowMat.opacity = flashIntensity * 0.65;
    }
    if (lightningShaftRef.current) {
      lightningShaftRef.current.visible = boltVisible;
      lightningShaftRef.current.position.set(lightningPosRef.current.x, groundY + 15.0, lightningPosRef.current.z);
      lightningShaftMat.opacity = flashIntensity * 0.26;
    }
    if (lightningImpactRef.current) {
      lightningImpactRef.current.visible = boltVisible;
      lightningImpactRef.current.position.set(lightningPosRef.current.x, groundY + 0.18, lightningPosRef.current.z);
      const s = 0.8 + flashIntensity * 1.3;
      lightningImpactRef.current.scale.set(s, s, 1);
      lightningImpactMat.opacity = flashIntensity * 0.85;
    }
    if (lightningPointRef.current) {
      lightningPointRef.current.position.set(lightningPosRef.current.x, groundY + 11.0, lightningPosRef.current.z);
      lightningPointRef.current.intensity = boltVisible ? flashIntensity * 22.0 : 0;
    }
    const aaaState = useAAAQualityStore.getState();
    const aaaSw = aaaState.switches;
    const blend = Math.min(1, stepDt * 3.2);
    if (keyLightRef.current) {
      _sunColor.set(target.sunColor);
      if (flashIntensity > 0.05) _sunColor.lerp(_flashCol, flashIntensity * 0.65);
      keyLightRef.current.color.lerp(_sunColor, flashIntensity > 0.05 ? 0.65 : blend);
      const dirEnabled = aaaSw.directional_light && aaaSw.physical_sun_sky;
      keyLightRef.current.intensity = dirEnabled
        ? THREE.MathUtils.damp(keyLightRef.current.intensity, target.sunIntensity + flashIntensity * 1.4, flashIntensity > 0.05 ? 18 : 3.2, stepDt)
        : 0;
      sunOffsetRef.current.set(
        THREE.MathUtils.damp(sunOffsetRef.current.x, target.sunPos[0], 2.5, stepDt),
        THREE.MathUtils.damp(sunOffsetRef.current.y, target.sunPos[1], 2.5, stepDt),
        THREE.MathUtils.damp(sunOffsetRef.current.z, target.sunPos[2], 2.5, stepDt)
      );
      const focus = controlsRef?.current?.target;
      _sunDirScratch.copy(sunOffsetRef.current).normalize();
      if (focus) _focusScratch.copy(focus); else _focusScratch.set(0, 0, 0);
      applyTexelSnappedShadowConfig(keyLightRef.current, _focusScratch, _sunDirScratch, shadowFrustumHalf);
      keyTarget.position.copy(keyLightRef.current.target.position);
      keyTarget.updateMatrixWorld();
      keyLightRef.current.position.set(keyTarget.position.x + sunOffsetRef.current.x, sunOffsetRef.current.y, keyTarget.position.z + sunOffsetRef.current.z);
    }
    if (hemiRef.current) {
      _skyColor.set(target.skyColor);
      _groundColor.set(target.groundColor);
      if (flashIntensity > 0.05) _skyColor.lerp(_flashCol, flashIntensity * 0.55);
      hemiRef.current.color.lerp(_skyColor, flashIntensity > 0.05 ? 0.65 : blend);
      hemiRef.current.groundColor.lerp(_groundColor, blend);
      const skyScale = aaaSw.sky_light ? 1.0 : 0.25;
      hemiRef.current.intensity = THREE.MathUtils.damp(hemiRef.current.intensity, (target.hemiIntensity + (lowGraphics ? 0.28 : 0) + flashIntensity * 0.55) * skyScale, flashIntensity > 0.05 ? 18 : 3.2, stepDt);
    }
    if (rimLightRef.current) {
      _rimColor.set(target.rimColor);
      rimLightRef.current.color.lerp(_rimColor, blend);
      rimLightRef.current.intensity = aaaSw.rim_light && aaaSw.three_point_lighting
        ? THREE.MathUtils.damp(rimLightRef.current.intensity, target.rimIntensity, 3.2, stepDt)
        : 0;
    }
    if ("environmentIntensity" in scene) {
      const envTarget = aaaSw.ibl ? target.envIntensity : 0.05;
      scene.environmentIntensity = THREE.MathUtils.damp(scene.environmentIntensity ?? 0.34, envTarget, 3.0, stepDt);
    }
    if (scene.fog) {
      _fogColor.set(target.fogColor);
      if (flashIntensity > 0.05) {_fogColor.lerp(_flashCol, Math.min(0.55, flashIntensity * 0.55));}
      scene.fog.color.lerp(_fogColor, flashIntensity > 0.05 ? 0.72 : stepDt * 3.0);
      const fogOffBoost = aaaSw.exponential_height_fog ? 1.0 : 5.0;
      scene.fog.near = THREE.MathUtils.damp(scene.fog.near, target.fogNear * fogOffBoost, 3.0, stepDt);
      scene.fog.far = THREE.MathUtils.damp(scene.fog.far, target.fogFar * fogOffBoost, 3.0, stepDt);
      gl.setClearColor(scene.fog.color);
    }
    const blackoutScale = cityEventId === "grid_blackout" ? 0.16 : cityEventId === "festival_day" ? 1.15 : 1.0;
    const targetWetness =
      weather === "thunderstorm" ? 1.0
      : weather === "rain" ? 0.88
      : weather === "drizzle" ? 0.58
      : weather === "rainbow_clearing" ? 0.48
      : weather === "fog" ? 0.24
      : weather === "overcast" ? 0.12
      : 0.0;
    rainWetnessRef.current = THREE.MathUtils.damp(rainWetnessRef.current, targetWetness, 1.4, stepDt);
    updateFacadeLighting(target.nightFactor, blackoutScale, state.clock.elapsedTime, target.sunPos, target.skyColor, rainWetnessRef.current);
    if (!hideMistCanopy) {
      const targetMistDensity =
        weather === "fog" ? 0.36
        : weather === "dust_storm" ? 0.34
        : weather === "thunderstorm" ? 0.26
        : weather === "overcast" ? 0.23
        : weather === "rain" ? 0.20
        : weather === "harmattan" ? 0.18
        : weather === "drizzle" ? 0.15
        : weather === "partly_cloudy" ? 0.11
        : 0.08;
      mistCloudMat.uniforms.uTime.value = state.clock.elapsedTime;
      mistCloudMat.uniforms.uNightFactor.value = THREE.MathUtils.damp(mistCloudMat.uniforms.uNightFactor.value, target.nightFactor, 3.0, stepDt);
      mistCloudMat.uniforms.uMistDensity.value = THREE.MathUtils.damp(mistCloudMat.uniforms.uMistDensity.value, targetMistDensity, 2.5, stepDt);
      mistCloudMat.uniforms.uTint.value.lerp(_fogColor, Math.min(1, stepDt * 3.0));
    }
  });
  return (
    <>
      <primitive object={keyTarget} />
      <hemisphereLight ref={hemiRef} args={["#94c6de", "#965b36", lowGraphics ? 0.95 : 0.78]} />
      <directionalLight
        ref={keyLightRef}
        position={[68, 56, 36]}
        intensity={2.42}
        color="#ffebb8"
        castShadow={!lowGraphics && !isSoft}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-left={-shadowFrustumHalf}
        shadow-camera-right={shadowFrustumHalf}
        shadow-camera-top={shadowFrustumHalf}
        shadow-camera-bottom={-shadowFrustumHalf}
        shadow-camera-near={8}
        shadow-camera-far={220}
        shadow-bias={-0.00028}
        shadow-normalBias={0.022}
        shadow-radius={2.0}
      />
      {!lowGraphics && (<directionalLight ref={rimLightRef} position={[-56, 36, -58]} intensity={0.28} color="#ffdca8" />)}
      {!lowGraphics && (<pointLight ref={lightningPointRef} position={[0, 12, 0]} intensity={0} distance={150} decay={2} color="#e0f2fe" />)}
      <lineSegments ref={lightningLineRef} geometry={lightningGeo} material={lightningMat} visible={false} frustumCulled={false} />
      <lineSegments ref={lightningGlowLineRef} geometry={lightningGeo} material={lightningGlowMat} position={[0.14, 0, 0.14]} visible={false} frustumCulled={false} />
      <mesh ref={lightningShaftRef} geometry={LIGHTNING_SHAFT_GEO} material={lightningShaftMat} visible={false} frustumCulled={false} />
      <mesh ref={lightningImpactRef} geometry={LIGHTNING_IMPACT_GEO} material={lightningImpactMat} visible={false} frustumCulled={false} />
      {!hideMistCanopy && (
        <mesh name="obuasi-mist-canopy" position={[0, 26, 0]} geometry={MIST_CLOUD_CANOPY_GEO} material={mistCloudMat} raycast={ignoreRaycast} frustumCulled={false} renderOrder={14} />
      )}
      <EnvironmentalParticles3D preset="obuasi" weather={weather} isNight={particleNightFactor >= 0.5} nightFactor={particleNightFactor} followCamera />
    </>
  );
}
export const RainParticles = memo(function RainParticles({ count = 900, speed = 38 }) {
  const lineSegmentsRef = useRef();
  const perf = useMapPerfProfile();
  const effMaxCount = perf.isLowSpec ? Math.floor(count * 0.42) : perf.isMobile ? Math.floor(count * 0.65) : count;
  const accumRef = useRef(0);
  const { geometry } = useMemo(() => {
    const pos = new Float32Array(effMaxCount * 6);
    for (let i = 0; i < effMaxCount; i++) {
      const x = (Math.random() - 0.5) * 300;
      const y = Math.random() * 42;
      const z = -28 + (Math.random() - 0.5) * 225;
      pos[i * 6 + 0] = x;
      pos[i * 6 + 1] = y;
      pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x + 0.45;
      pos[i * 6 + 4] = y - 1.45;
      pos[i * 6 + 5] = z + 0.28;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { geometry: geom };
  }, [effMaxCount]);
  const material = useMemo(() => new THREE.LineBasicMaterial({color: 0xbae6fd, transparent: true, opacity: 0.65, depthWrite: false,}), []);
  useEffect(() => {return () => {geometry.dispose(); material.dispose();};}, [geometry, material]);
  useFrame((_, delta) => {
    const dtRaw = Math.min(0.08, delta || 0.033);
    accumRef.current += dtRaw;
    if (perf.isLowSpec && accumRef.current < 0.055) return;
    const dt = Math.min(0.14, accumRef.current);
    accumRef.current = 0;
    const posAttr = lineSegmentsRef.current?.geometry?.attributes?.position;
    if (!posAttr) return;
    const activeCount = LIVE_ZOOM_LOD.tier === "far" ? Math.max(120, Math.floor(effMaxCount * 0.55)) : effMaxCount;
    geometry.setDrawRange(0, activeCount * 2);
    const arr = posAttr.array;
    for (let i = 0; i < activeCount; i++) {
      const idx = i * 6;
      arr[idx + 1] -= speed * dt;
      arr[idx + 4] -= speed * dt;
      arr[idx + 0] += 6.2 * dt;
      arr[idx + 3] += 6.2 * dt;
      if (arr[idx + 1] < 0) {
        const nx = (Math.random() - 0.5) * 300;
        const ny = 34 + Math.random() * 8;
        const nz = -28 + (Math.random() - 0.5) * 225;
        arr[idx + 0] = nx;
        arr[idx + 1] = ny;
        arr[idx + 2] = nz;
        arr[idx + 3] = nx + 0.45;
        arr[idx + 4] = ny - 1.45;
        arr[idx + 5] = nz + 0.28;
      }
    }
    posAttr.needsUpdate = true;
  });
  return <lineSegments ref={lineSegmentsRef} geometry={geometry} material={material} frustumCulled={false} />;
});
export function WeatherControlDock({
  hour: hourProp,
  setHour: setHourProp,
  isAutoCycle: isAutoCycleProp,
  setIsAutoCycle: setIsAutoCycleProp,
  weather: weatherProp,
  setWeather: setWeatherProp,
  isAudioEnabled: isAudioProp,
  setIsAudioEnabled: setIsAudioProp,
  inline = false,
} = {}) {
  const [isOpen, setIsOpen] = useState(inline);
  const [prefsEnabled, setPrefsEnabled] = useState(() => getSoundPrefs().enabled);
  const storeHour = useGame((s) => s.mapHour);
  const storeSetHour = useGame((s) => s.setMapHour);
  const lunarDay = useGame((s) => s.lunarDay ?? 14.77);
  const setLunarDay = useGame((s) => s.setLunarDay);
  const cityDay = useGame((s) => s.cityDay ?? 0);
  const storeAutoCycle = useGame((s) => s.isAutoCycle);
  const storeSetAutoCycle = useGame((s) => s.setIsAutoCycle);
  const storeWeather = useGame((s) => s.mapWeather);
  const storeSetWeather = useGame((s) => s.setMapWeather);
  const isAutoWeather = useGame((s) => s.isAutoWeather);
  const setIsAutoWeather = useGame((s) => s.setIsAutoWeather);
  const storeSetAudio = useGame((s) => s.setIsAudioEnabled);
  const hour = hourProp ?? storeHour;
  const setHour = setHourProp ?? storeSetHour;
  const isAutoCycle = isAutoCycleProp ?? storeAutoCycle;
  const setIsAutoCycle = (val) => {const next = typeof val === "function" ? val(isAutoCycle) : val; if (setIsAutoCycleProp) setIsAutoCycleProp(next); else storeSetAutoCycle(next);};
  const weather = weatherProp ?? storeWeather;
  const setWeather = setWeatherProp ?? storeSetWeather;
  const setIsAudioEnabled = setIsAudioProp ?? storeSetAudio;
  useEffect(() => {return subscribeSoundPrefs((p) => {setPrefsEnabled(p.enabled);});}, []);
  const audioActive = prefsEnabled;
  const currentWeatherDef = WEATHER_MODES.find((w) => w.id === weather) || WEATHER_MODES[0];
  const WeatherIcon = currentWeatherDef.icon;
  const tideSnap = computeTideSnapshot(hour, lunarDay);
  const currentPhase = hour >= 5.0 && hour < 8.25 ? "Dawn (Sunrise)" : hour >= 8.25 && hour < 17.0 ? "Tropical Day" : hour >= 17.0 && hour < 19.5 ? "Dusk (Sunset)" : "Night (Midnight)";
  const safeHour = ((Number(hour) || 0) % 24 + 24) % 24;
  const totalMinutes = Math.round(safeHour * 60) % 1440;
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  const formattedTime = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  const TimeIcon = safeHour >= 6.0 && safeHour < 18.0 ? Sun : Moon;
  return (
    <div className="relative pointer-events-none flex flex-col gap-1.5 select-none">
      <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-lg border border-white/12 bg-[#0E131D] px-3 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.45)] w-full">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          data-testid="map-weather-dock-toggle"
          className="btn-press flex flex-1 items-center justify-between gap-2 text-xs font-semibold text-zinc-100 hover:text-[#E5B84B] transition-colors min-w-0"
          title={`Click to toggle weather, ${tideSnap.moonName} (${tideSnap.tideName}) & time controls`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <div className="flex items-center gap-1.5 text-[#E5B84B]"><TimeIcon className="h-3.5 w-3.5 shrink-0" /><span className="font-mono font-bold tabular-nums">{formattedTime}</span></div>
            <span className="text-zinc-600">|</span>
            <div className="flex items-center gap-1.5 min-w-0" style={{ color: currentWeatherDef.color }}>
              <WeatherIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate font-semibold">{currentWeatherDef.label}</span>
            </div>
            <span className="text-zinc-600">|</span>
            <div className="flex items-center gap-1 font-mono text-[11px] text-zinc-300"><Waves className="h-3 w-3 shrink-0 text-sky-400" /><span>{tideSnap.isHighTide ? "High Tide" : "Low Tide"}</span></div>
          </div>
          {isOpen ? (<ChevronUp className="h-3.5 w-3.5 shrink-0 text-zinc-400" />) : (<ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />)}
        </button>
      </div>
      {isOpen && (
        <div
          className={`pointer-events-auto ${
            inline ? "w-full" : "absolute left-0 top-full mt-1.5 z-40 w-[min(296px,calc(100vw-2rem))] sm:w-[310px] max-h-[58dvh] overflow-y-auto"
          } touch-pan-y overscroll-contain space-y-3 rounded-xl border border-amber-400/20 bg-[#0D121B] p-3.5 shadow-[0_18px_42px_rgba(0,0,0,0.65)]`}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="font-display text-xs font-extrabold uppercase tracking-[0.14em] text-[#E5B84B] flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" /><span>Obuasi Clock &amp; Sky</span></div>
            <span className="text-[11px] font-mono font-medium text-zinc-400 tabular-nums">Day {cityDay + 1} · {currentPhase}</span>
          </div>
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-400 mb-2">
              <span className="tabular-nums">Time of Day ({formattedTime})</span>
              <button
                type="button"
                onClick={() => setIsAutoCycle(!isAutoCycle)}
                className={`btn-press flex items-center gap-1 px-2.5 py-1 rounded-md border text-[10px] font-mono font-bold uppercase transition-colors ${
                  isAutoCycle ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200" : "border-white/12 bg-white/5 text-zinc-300 hover:border-amber-400/40"
                }`}
                title="Toggle continuous 24h real-time simulation"
              >
                <Clock className="h-2.5 w-2.5" />
                <span>{isAutoCycle ? "Auto Clock" : "Manual"}</span>
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {TIME_MODES.map((tm) => {
                const Icon = tm.icon;
                const isMatch = Math.abs(safeHour - tm.hour) <= 1.5;
                return (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => {setIsAutoCycle(false); setHour(tm.hour);}}
                    className={`btn-press flex flex-col items-center justify-center p-2 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all ${
                      isMatch ? "border-amber-300/60 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] text-[#090B10] shadow-sm" : "border-white/10 bg-white/[0.04] text-zinc-200 hover:border-amber-400/40"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 mb-0.5" />
                    <span>{tm.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5">
              <input
                type="range"
                min="0"
                max="23.95"
                step="0.05"
                value={safeHour}
                onChange={(e) => {setIsAutoCycle(false); setHour(Number(e.target.value));}}
                className="w-full h-1.5 bg-white/12 rounded-lg appearance-none cursor-pointer accent-[#E5B84B]"
              />
            </div>
          </div>
          <div className="pt-2.5 border-t border-white/10">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-400 mb-2">
              <span>Weather System</span>
              <button
                type="button"
                onClick={() => setIsAutoWeather(!isAutoWeather)}
                className={`btn-press px-2.5 py-1 rounded-md border text-[10px] font-mono font-bold uppercase transition-colors ${
                  isAutoWeather ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200" : "border-white/12 bg-white/5 text-zinc-300 hover:border-amber-400/40"
                }`}
              >
                {isAutoWeather ? "Auto" : "Manual"}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {WEATHER_MODES.map((wm) => {
                const Icon = wm.icon;
                const active = weather === wm.id;
                const shortLabel = wm.shortLabel || wm.label.split(" ")[0];
                return (
                  <button
                    key={wm.id}
                    type="button"
                    onClick={() => {setIsAutoWeather(false); setWeather(wm.id);}}
                    className={`btn-press flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wide transition-all ${
                      active ? "border-amber-300/60 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] text-[#090B10] shadow-sm" : "border-white/10 bg-white/[0.04] text-zinc-200 hover:border-amber-400/40"
                    }`}
                    title={`${wm.label} — ${wm.desc}`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span className="truncate">{shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="pt-2.5 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-400">
              <span className="flex items-center gap-1.5"><Waves className="h-3 w-3 text-sky-400" /><span>Moon &amp; Tides</span></span>
              <span className="font-mono text-[10px] font-medium text-zinc-300 tabular-nums">{tideSnap.tideName} ({tideSnap.tideMeters >= 0 ? "+" : ""}{tideSnap.tideMeters.toFixed(2)}m)</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {MOON_PRESETS.map((mp) => {
                const isSelected = Math.abs(lunarDay - mp.day) < 2.2 || (mp.day === 0 && lunarDay > 27.3);
                return (
                  <button
                    key={mp.id}
                    type="button"
                    onClick={() => setLunarDay?.(mp.day)}
                    className={`btn-press px-1.5 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wide transition-all ${
                      isSelected ? "border-amber-300/60 bg-gradient-to-b from-[#F2CA66] to-[#C6922B] text-[#090B10]" : "border-white/10 bg-white/[0.04] text-zinc-200 hover:border-amber-400/40"
                    }`}
                  >
                    {mp.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5 text-[11px] text-zinc-300 space-y-1">
            <div className="flex items-center justify-between text-[#E5B84B] font-bold uppercase tracking-wider text-[10px]">
              <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /><span>Visibility</span></span>
              <span className="font-mono text-zinc-300">{currentWeatherDef.visibility}</span>
            </div>
            <div className="text-zinc-300 leading-snug border-t border-white/8 pt-1.5">{currentWeatherDef.perk}</div>
          </div>
        </div>
      )}
    </div>
  );
}
