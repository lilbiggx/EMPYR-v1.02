import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { getObuasiTerrainHeight, SEA_LEVEL } from "./ObuasiMapData";
import { useMapPerfProfile } from "./pixel";
import { computeNightLightFactor } from "./MapAtmosphere";
import { useGraphicsStore } from "../../store/graphics";
import { useGame } from "../../store/game";
import { getCloudNoiseTexture } from "./proceduralTextures";
import { LIVE_GRAPHICS_STATE, isSoftwareWebGL } from "./liveGraphicsState";
export { LIVE_GRAPHICS_STATE, isSoftwareWebGL };

const VOLUMETRIC_FOG_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const VOLUMETRIC_FOG_FRAG = /* glsl */ `
  uniform sampler2D uNoiseMap;
  uniform float uTime;
  uniform float uDensity;
  uniform float uNightFactor;
  uniform float uDuskFactor;
  uniform float uRain;
  uniform float uFlash;
  uniform vec3 uFogColor;
  uniform vec3 uSunColor;
  uniform vec3 uFocusPos;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hgPhase(float cosTheta, float g) {
    float g2 = g * g;
    return (1.0 - g2) / max(0.08, 4.0 * 3.14159265 * pow(1.0 + g2 - 2.0 * g * cosTheta, 1.5));
  }

  void main() {
    if (uDensity <= 0.005) discard;
    vec2 xz = vWorldPos.xz;
    vec2 wind = vec2(0.0042, 0.0021) * (1.0 + uRain * 1.4);
    vec2 uv1 = xz * 0.0038 + uTime * wind;
    vec3 s1 = texture2D(uNoiseMap, uv1).rgb;
    vec2 uv2 = xz * 0.0082 - uTime * wind * 0.68 + vec2(s1.r * 0.20, -s1.g * 0.16);
    vec3 s2 = texture2D(uNoiseMap, uv2).rgb;
    vec2 uv3 = xz * 0.0175 + uTime * wind * 1.25 + vec2(s2.g * 0.11, s1.b * 0.11);
    float s3 = texture2D(uNoiseMap, uv3).r;

    // Multi-octave organic fBm cloud density field (smooth volumetric wisps, no cartoon stepping)
    float rawMist = s1.b * 0.50 + s2.b * 0.34 + s3 * 0.16;
    float baseShape = smoothstep(0.30, 0.78, rawMist);
    float detailErode = smoothstep(0.22, 0.85, s2.r * 0.6 + s3 * 0.4);
    float mist = clamp(baseShape * mix(0.72, 1.15, detailErode), 0.0, 1.0);

    // Keep immediate foreground around camera target breathable so buildings stay razor sharp
    float distFocus = length(xz - uFocusPos.xz);
    float innerClear = smoothstep(14.0, 64.0, distFocus);
    float outerFade = 1.0 - smoothstep(160.0, 255.0, length(xz));
    float layerAlpha = mist * uDensity * outerFade * mix(0.20, 1.0, innerClear);
    if (layerAlpha < 0.006) discard;

    // Physically-based Beer-Powder optical attenuation + Henyey-Greenstein forward scattering
    vec3 viewDir = normalize(vWorldPos - cameraPosition);
    vec3 sunDir = normalize(vec3(0.62, 0.36, 0.44));
    float cosTheta = dot(viewDir, sunDir);
    float hg = mix(hgPhase(cosTheta, 0.62), hgPhase(cosTheta, -0.25), 0.22);
    float opticalDepth = mist * (1.25 + uRain * 0.85);
    float beer = exp(-opticalDepth * 0.85);
    float powder = 1.0 - exp(-opticalDepth * 2.1);
    float silverLining = clamp(hg * (0.45 + 0.55 * powder) * (1.0 - uNightFactor * 0.82), 0.0, 1.0);

    // Ambient cloud underside shadow vs sunlit top crown
    vec3 shadowBase = uFogColor * mix(0.78, 0.58, uRain);
    vec3 litCrown = mix(uFogColor * 1.12, uSunColor, clamp(0.42 + uDuskFactor * 0.36, 0.0, 0.86));
    vec3 scatterCol = mix(shadowBase, litCrown, clamp(beer * 0.62 + silverLining * 0.55, 0.0, 1.0));
    scatterCol += uSunColor * silverLining * (0.28 + uDuskFactor * 0.22) * (1.0 - uNightFactor * 0.8);
    scatterCol += vec3(0.58, 0.76, 1.0) * uFlash * 0.52;
    gl_FragColor = vec4(scatterCol, clamp(layerAlpha, 0.0, 0.52));
  }
`;

const LIGHT_SHAFT_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const LIGHT_SHAFT_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform float uPhase;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    if (uOpacity <= 0.004) discard;
    // Soft horizontal bell curve + smooth vertical fade from top to ground
    float horiz = sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265);
    horiz = pow(horiz, 2.2);
    float vert = smoothstep(0.0, 0.24, vUv.y) * (1.0 - smoothstep(0.52, 1.0, vUv.y));
    float shimmer = 0.72 + 0.28 * sin(vUv.x * 9.0 + uTime * 0.55 + uPhase) * cos(vUv.y * 5.0 - uTime * 0.35);
    // Grazing-angle fade prevents hard thin cards when viewed edge-on
    float faceFade = pow(abs(dot(normalize(vNormalW), normalize(vViewDir))), 0.65);
    float alpha = horiz * vert * shimmer * faceFade * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const RAINBOW_ARC_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RAINBOW_ARC_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    if (uOpacity <= 0.005) discard;
    // vUv.y spans radial band across the rainbow arc (0 = inner violet, 1 = outer red)
    // vUv.x spans along the arch (0..1)
    float archFade = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
    float bandFade = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));
    float t = vUv.y;
    vec3 cViolet = vec3(0.46, 0.28, 0.92);
    vec3 cBlue   = vec3(0.18, 0.56, 0.98);
    vec3 cGreen  = vec3(0.20, 0.86, 0.45);
    vec3 cYellow = vec3(0.98, 0.86, 0.22);
    vec3 cOrange = vec3(0.98, 0.52, 0.18);
    vec3 cRed    = vec3(0.96, 0.22, 0.26);
    vec3 col = mix(cViolet, cBlue, smoothstep(0.05, 0.24, t));
    col = mix(col, cGreen, smoothstep(0.24, 0.44, t));
    col = mix(col, cYellow, smoothstep(0.44, 0.62, t));
    col = mix(col, cOrange, smoothstep(0.62, 0.78, t));
    col = mix(col, cRed, smoothstep(0.78, 0.95, t));
    float alpha = archFade * bandFade * uOpacity * 0.42;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export interface ObuasiAtmosphereRainFXProps {
  weather: string;
  hour: number;
  controlsRef?: React.RefObject<{ target?: THREE.Vector3 } | null>;
}

const SHAFT_OFFSETS: Array<[number, number, number, number]> = [
  [-26, -18, 1.15, 0.4],
  [22, -24, 1.0, 1.9],
  [-8, 12, 1.25, 3.1],
  [34, 16, 0.95, 4.5],
  [-38, 22, 1.05, 5.2],
  [8, -36, 1.1, 2.6],
];

export const ObuasiAtmosphereRainFX = memo(function ObuasiAtmosphereRainFX({
  weather,
  hour,
  controlsRef,
}: ObuasiAtmosphereRainFXProps) {
  const { camera } = useThree();
  const perf = useMapPerfProfile();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const reducedFx = perf.isLowSpec || lowGraphics;

  const rainCount = reducedFx ? 220 : perf.isMobile ? 360 : 620;
  const splashCount = reducedFx ? 56 : perf.isMobile ? 88 : 150;

  const lowFogRef = useRef<THREE.Mesh>(null);
  const midFogRef = useRef<THREE.Mesh>(null);
  const shaftsGroupRef = useRef<THREE.Group>(null);
  const rainbowRef = useRef<THREE.Mesh>(null);
  const rainMeshRef = useRef<THREE.InstancedMesh>(null);
  const splashMeshRef = useRef<THREE.InstancedMesh>(null);

  const ignoreRaycast = useMemo(() => () => null, []);

  // Pre-allocated scratch helpers (zero per-frame GC)
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const focusTmp = useMemo(() => new THREE.Vector3(), []);
  const fogColTmp = useMemo(() => new THREE.Color(), []);
  const sunColTmp = useMemo(() => new THREE.Color(), []);
  const shaftColTmp = useMemo(() => new THREE.Color(), []);

  // Rain drop particle state buffers
  const rainState = useMemo(() => {
    const ox = new Float32Array(rainCount);
    const oy = new Float32Array(rainCount);
    const oz = new Float32Array(rainCount);
    const spd = new Float32Array(rainCount);
    const len = new Float32Array(rainCount);
    for (let i = 0; i < rainCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * 44;
      ox[i] = Math.cos(ang) * rad;
      oy[i] = Math.random() * 32;
      oz[i] = Math.sin(ang) * rad;
      spd[i] = 30 + Math.random() * 14;
      len[i] = 1.0 + Math.random() * 0.75;
    }
    return { ox, oy, oz, spd, len };
  }, [rainCount]);

  // Ground & water rain splash ripple buffers
  const splashState = useMemo(() => {
    const x = new Float32Array(splashCount);
    const y = new Float32Array(splashCount);
    const z = new Float32Array(splashCount);
    const age = new Float32Array(splashCount);
    const dur = new Float32Array(splashCount);
    const maxScale = new Float32Array(splashCount);
    for (let i = 0; i < splashCount; i++) {
      age[i] = Math.random();
      dur[i] = 0.34 + Math.random() * 0.32;
      maxScale[i] = 0.28 + Math.random() * 0.42;
      x[i] = (Math.random() - 0.5) * 70;
      z[i] = (Math.random() - 0.5) * 70;
      y[i] = Math.max(SEA_LEVEL + 0.07, getObuasiTerrainHeight(x[i], z[i]) + 0.25);
    }
    return { x, y, z, age, dur, maxScale };
  }, [splashCount]);

  // Volumetric fog, rainbow arc, rain, & splash materials and geometries
  const { fogGeo, lowFogMat, midFogMat, shaftGeo, shaftMats, rainbowGeo, rainbowMat, rainGeo, rainMat, splashGeo, splashMat } = useMemo(() => {
    const fGeo = new THREE.PlaneGeometry(540, 540, 1, 1);
    fGeo.rotateX(-Math.PI / 2);

    const cloudNoise = getCloudNoiseTexture();
    const makeFogMat = (densityScale: number) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uNoiseMap: { value: cloudNoise },
          uTime: { value: 0 },
          uDensity: { value: 0.14 * densityScale },
          uNightFactor: { value: 0 },
          uDuskFactor: { value: 0 },
          uRain: { value: 0 },
          uFlash: { value: 0 },
          uFogColor: { value: new THREE.Color("#8fa4b8") },
          uSunColor: { value: new THREE.Color("#ffe4b5") },
          uFocusPos: { value: new THREE.Vector3() },
        },
        vertexShader: VOLUMETRIC_FOG_VERT,
        fragmentShader: VOLUMETRIC_FOG_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

    const sGeo = new THREE.PlaneGeometry(18, 42, 1, 1);
    const sMats = SHAFT_OFFSETS.map(([, , , phase]) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.08 },
          uColor: { value: new THREE.Color("#ffe5ad") },
          uPhase: { value: phase },
        },
        vertexShader: LIGHT_SHAFT_VERT,
        fragmentShader: LIGHT_SHAFT_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );

    // 3D Tropical Rainbow Arc ribbon spanning the Obuasi horizon after rain showers
    const rbSegs = 40;
    const rbInnerR = 112;
    const rbOuterR = 128;
    const rbPos = new Float32Array((rbSegs + 1) * 2 * 3);
    const rbUv = new Float32Array((rbSegs + 1) * 2 * 2);
    const rbIdx: number[] = [];
    for (let i = 0; i <= rbSegs; i++) {
      const f = i / rbSegs;
      const ang = f * Math.PI;
      const c = Math.cos(ang), s = Math.sin(ang);
      const vi = i * 2;
      rbPos[vi * 3 + 0] = c * rbInnerR;
      rbPos[vi * 3 + 1] = s * rbInnerR * 0.62;
      rbPos[vi * 3 + 2] = 0;
      rbUv[vi * 2 + 0] = f;
      rbUv[vi * 2 + 1] = 0;

      rbPos[(vi + 1) * 3 + 0] = c * rbOuterR;
      rbPos[(vi + 1) * 3 + 1] = s * rbOuterR * 0.62;
      rbPos[(vi + 1) * 3 + 2] = 0;
      rbUv[(vi + 1) * 2 + 0] = f;
      rbUv[(vi + 1) * 2 + 1] = 1;
      if (i < rbSegs) {
        const a = vi, b = vi + 1, cIdx = vi + 2, d = vi + 3;
        rbIdx.push(a, b, cIdx, b, d, cIdx);
      }
    }
    const rbGeo = new THREE.BufferGeometry();
    rbGeo.setAttribute("position", new THREE.BufferAttribute(rbPos, 3));
    rbGeo.setAttribute("uv", new THREE.BufferAttribute(rbUv, 2));
    rbGeo.setIndex(rbIdx);
    const rbMat = new THREE.ShaderMaterial({
      uniforms: { uOpacity: { value: 0 } },
      vertexShader: RAINBOW_ARC_VERT,
      fragmentShader: RAINBOW_ARC_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    // 3-sided slender tapered prism catches specular glints from every orbit angle
    const rGeo = new THREE.CylinderGeometry(0.012, 0.022, 1.0, 3, 1, true);
    const rMat = new THREE.MeshBasicMaterial({
      color: "#d8f0ff",
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const spGeo = new THREE.RingGeometry(0.64, 1.0, 12);
    spGeo.rotateX(-Math.PI / 2);
    const spMat = new THREE.MeshBasicMaterial({
      color: "#cceeff",
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      fogGeo: fGeo,
      lowFogMat: makeFogMat(1.0),
      midFogMat: makeFogMat(0.68),
      shaftGeo: sGeo,
      shaftMats: sMats,
      rainbowGeo: rbGeo,
      rainbowMat: rbMat,
      rainGeo: rGeo,
      rainMat: rMat,
      splashGeo: spGeo,
      splashMat: spMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      fogGeo.dispose();
      lowFogMat.dispose();
      midFogMat.dispose();
      shaftGeo.dispose();
      shaftMats.forEach((m) => m.dispose());
      rainbowGeo.dispose();
      rainbowMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      splashGeo.dispose();
      splashMat.dispose();
    };
  }, [fogGeo, lowFogMat, midFogMat, shaftGeo, shaftMats, rainbowGeo, rainbowMat, rainGeo, rainMat, splashGeo, splashMat]);

  const lightningCooldownRef = useRef(2.4);
  const lightningPhaseRef = useRef(99);

  useFrame((state, rawDelta) => {
    const dt = Math.min(0.05, rawDelta || 0.016);
    const t = state.clock.elapsedTime;
    const rawHour = useGame.getState().mapHour;
    const h = (((typeof rawHour === "number" ? rawHour : Number(hour)) || 14) % 24 + 24) % 24;
    const night = computeNightLightFactor(h, weather);
    const dawnGlow = Math.max(0, 1 - Math.abs(h - 6.3) / 1.8);
    const duskGlow = Math.max(0, 1 - Math.abs(h - 17.8) / 1.8);
    const dusk = Math.max(dawnGlow, duskGlow);

    const isDrizzle = weather === "drizzle";
    const isRain = weather === "rain";
    const isStorm = weather === "thunderstorm";
    const isFog = weather === "fog";
    const isHarmattan = weather === "harmattan";
    const isDustStorm = weather === "dust_storm";
    const isOvercast = weather === "overcast";
    const isHumidHeat = weather === "humid_heat";
    const isRainbow = weather === "rainbow_clearing";
    const isBreeze = weather === "coastal_breeze";

    const targetRain = isStorm ? 1.0 : isRain ? 0.78 : isDrizzle ? 0.40 : 0.0;
    const targetWet = isStorm ? 1.0 : isRain ? 0.88 : isRainbow ? 0.68 : isDrizzle ? 0.62 : isFog ? 0.34 : 0.0;
    const targetFog = isDustStorm
      ? 0.48
      : isFog
        ? 0.44
        : isStorm
          ? 0.34
          : isOvercast
            ? 0.31
            : isHarmattan
              ? 0.30
              : isRain
                ? 0.27
                : isDrizzle
                  ? 0.22
                  : isHumidHeat
                    ? 0.19
                    : dusk > 0.25
                      ? 0.20
                      : night > 0.5
                        ? 0.16
                        : isBreeze
                          ? 0.08
                          : 0.11;

    LIVE_GRAPHICS_STATE.rainIntensity = THREE.MathUtils.damp(LIVE_GRAPHICS_STATE.rainIntensity, targetRain, 2.8, dt);
    LIVE_GRAPHICS_STATE.wetness = THREE.MathUtils.damp(LIVE_GRAPHICS_STATE.wetness, targetWet, isRain || isStorm || isDrizzle ? 1.8 : 0.65, dt);
    LIVE_GRAPHICS_STATE.fogDensity = THREE.MathUtils.damp(LIVE_GRAPHICS_STATE.fogDensity, targetFog, 2.4, dt);
    LIVE_GRAPHICS_STATE.nightFactor = night;
    LIVE_GRAPHICS_STATE.duskFactor = dusk;
    LIVE_GRAPHICS_STATE.weather = weather;
    LIVE_GRAPHICS_STATE.hour = h;

    // Sheet-lightning flash envelope for color grading & mist scatter
    let flash = 0;
    if (isStorm || isRain) {
      lightningCooldownRef.current -= dt;
      if (lightningCooldownRef.current <= 0) {
        lightningPhaseRef.current = 0;
        lightningCooldownRef.current = isStorm ? 3.2 + Math.random() * 5.0 : 8.0 + Math.random() * 10.0;
      }
      if (lightningPhaseRef.current < 0.36) {
        lightningPhaseRef.current += dt;
        const p = lightningPhaseRef.current / 0.36;
        const p1 = Math.max(0, 1 - p * 3.8);
        const p2 = p > 0.32 && p < 0.78 ? Math.sin(((p - 0.32) / 0.46) * Math.PI) * 0.72 : 0;
        flash = Math.max(p1, p2) * (isStorm ? 1.0 : 0.55);
      }
    } else {
      lightningPhaseRef.current = 99;
    }
    LIVE_GRAPHICS_STATE.stormFlash = THREE.MathUtils.damp(LIVE_GRAPHICS_STATE.stormFlash, flash, 22, dt);

    // Focus point for camera-centered rain & volumetric shafts
    if (controlsRef?.current?.target) {
      focusTmp.copy(controlsRef.current.target);
    } else {
      focusTmp.set(camera.position.x * 0.6, 0, camera.position.z * 0.6);
    }

    // Update volumetric valley & mid-altitude fog uniforms
    if (isDustStorm) {
      fogColTmp.set(night > 0.5 ? "#3d2214" : "#c4743e");
      sunColTmp.set("#ff9b4a");
    } else if (isHarmattan) {
      fogColTmp.set(night > 0.5 ? "#382419" : "#c89764");
      sunColTmp.set("#ffbe6b");
    } else if (isStorm) {
      fogColTmp.set("#162338");
      sunColTmp.set("#8bb4e8");
    } else if (isRain) {
      fogColTmp.set(night > 0.5 ? "#162436" : "#56708c");
      sunColTmp.set("#a8c8e8");
    } else if (isDrizzle) {
      fogColTmp.set(night > 0.5 ? "#1a293d" : "#7690a8");
      sunColTmp.set("#d4e6f7");
    } else if (isOvercast) {
      fogColTmp.set(night > 0.5 ? "#1c2536" : "#7e8e9e");
      sunColTmp.set("#cbd5e1");
    } else if (isFog) {
      fogColTmp.set(night > 0.5 ? "#22344c" : "#b8ccde");
      sunColTmp.set("#e2effa");
    } else if (isHumidHeat) {
      fogColTmp.set(night > 0.5 ? "#291e1a" : "#cfb084");
      sunColTmp.set("#ffd070");
    } else if (isRainbow) {
      fogColTmp.set(night > 0.5 ? "#1c2940" : "#9dc2d9");
      sunColTmp.set("#ffe8a3");
    } else if (dusk > 0.25) {
      fogColTmp.set("#8f5946");
      sunColTmp.set("#ffad5c");
    } else if (night > 0.5) {
      fogColTmp.set("#1c243b");
      sunColTmp.set("#7d98d6");
    } else {
      fogColTmp.set("#a5b8c7");
      sunColTmp.set("#fff0ca");
    }

    const lowD = LIVE_GRAPHICS_STATE.fogDensity;
    const midD = LIVE_GRAPHICS_STATE.fogDensity * 0.66;
    lowFogMat.uniforms.uTime.value = t;
    lowFogMat.uniforms.uDensity.value = lowD;
    lowFogMat.uniforms.uNightFactor.value = night;
    lowFogMat.uniforms.uDuskFactor.value = dusk;
    lowFogMat.uniforms.uRain.value = LIVE_GRAPHICS_STATE.rainIntensity;
    lowFogMat.uniforms.uFlash.value = LIVE_GRAPHICS_STATE.stormFlash;
    lowFogMat.uniforms.uFogColor.value.lerp(fogColTmp, Math.min(1, dt * 3));
    lowFogMat.uniforms.uSunColor.value.lerp(sunColTmp, Math.min(1, dt * 3));
    lowFogMat.uniforms.uFocusPos.value.copy(focusTmp);

    const showMidFog = !reducedFx && !perf.isMobile && lowD > 0.22;
    if (showMidFog) {
      midFogMat.uniforms.uTime.value = t * 1.18 + 14.0;
      midFogMat.uniforms.uDensity.value = midD;
      midFogMat.uniforms.uNightFactor.value = night;
      midFogMat.uniforms.uDuskFactor.value = dusk;
      midFogMat.uniforms.uRain.value = LIVE_GRAPHICS_STATE.rainIntensity;
      midFogMat.uniforms.uFlash.value = LIVE_GRAPHICS_STATE.stormFlash;
      midFogMat.uniforms.uFogColor.value.copy(lowFogMat.uniforms.uFogColor.value);
      midFogMat.uniforms.uSunColor.value.copy(lowFogMat.uniforms.uSunColor.value);
      midFogMat.uniforms.uFocusPos.value.copy(focusTmp);
    }

    if (lowFogRef.current) lowFogRef.current.visible = lowD > 0.01;
    if (midFogRef.current) midFogRef.current.visible = showMidFog;

    // 3D Tropical Rainbow Arc (appears cleanly during daylight After-Rain Clearing)
    if (rainbowRef.current) {
      const targetRb = isRainbow && night < 0.55 ? (1.0 - night * 1.4) : 0.0;
      rainbowMat.uniforms.uOpacity.value = THREE.MathUtils.damp(rainbowMat.uniforms.uOpacity.value, Math.max(0, targetRb), 1.8, dt);
      rainbowRef.current.visible = rainbowMat.uniforms.uOpacity.value > 0.01;
      if (rainbowRef.current.visible) {
        rainbowRef.current.position.set(focusTmp.x - 12, 2.0, focusTmp.z - 86);
      }
    }

    // Volumetric crepuscular sunbeams / misty night shafts
    if (shaftsGroupRef.current) {
      const shaftAlpha = reducedFx
        ? 0
        : isStorm
          ? 0.025 + LIVE_GRAPHICS_STATE.stormFlash * 0.09
          : isRain || isOvercast
            ? 0.030
            : isRainbow
              ? 0.145
              : isHumidHeat
                ? 0.115
                : dusk > 0.25
                  ? 0.115
                  : isFog || isHarmattan || isDustStorm
                    ? 0.098
                    : isDrizzle
                      ? 0.060
                      : night > 0.5
                        ? 0.048
                        : 0.068;

      shaftsGroupRef.current.visible = shaftAlpha > 0.005;
      if (shaftsGroupRef.current.visible) {
        shaftsGroupRef.current.position.set(focusTmp.x, 0, focusTmp.z);
        const dayT = Math.max(0, Math.min(1, (h - 6.0) / 12.0));
        shaftsGroupRef.current.rotation.y = night > 0.5 ? 0.55 : THREE.MathUtils.lerp(-0.45, 0.72, dayT);
        if (dusk > 0.25) shaftColTmp.set("#ffb866");
        else if (isDustStorm) shaftColTmp.set("#f28f4b");
        else if (isHarmattan) shaftColTmp.set("#f5b878");
        else if (isHumidHeat) shaftColTmp.set("#ffd97d");
        else if (isRainbow) shaftColTmp.set("#fff2b8");
        else if (night > 0.5) shaftColTmp.set("#8eb4f0");
        else if (isRain || isStorm || isDrizzle) shaftColTmp.set("#b6d4f0");
        else shaftColTmp.set("#fff0c4");

        for (let i = 0; i < shaftMats.length; i++) {
          shaftMats[i].uniforms.uTime.value = t;
          shaftMats[i].uniforms.uOpacity.value = shaftAlpha;
          shaftMats[i].uniforms.uColor.value.lerp(shaftColTmp, Math.min(1, dt * 3));
        }
      }
    }

    // Dynamic slanted tropical rain streaks around camera focus
    const rInt = LIVE_GRAPHICS_STATE.rainIntensity;
    if (rainMeshRef.current) {
      const showRain = rInt > 0.02;
      rainMeshRef.current.visible = showRain;
      if (showRain) {
        rainMat.opacity = (0.28 + rInt * 0.40) * (night > 0.5 ? 0.85 : 1.0) + LIVE_GRAPHICS_STATE.stormFlash * 0.24;
        const windX = isStorm ? 8.8 : isDrizzle ? 2.4 : 4.8;
        const windZ = isStorm ? 4.4 : isDrizzle ? 1.1 : 2.2;
        const tiltZ = isStorm ? 0.24 : isDrizzle ? 0.07 : 0.13;
        const tiltX = isStorm ? -0.12 : isDrizzle ? -0.03 : -0.06;
        const { ox, oy, oz, spd, len } = rainState;
        const activeCount = Math.floor(rainCount * Math.min(1, 0.25 + rInt * 0.75));
        rainMeshRef.current.count = activeCount;
        for (let i = 0; i < activeCount; i++) {
          oy[i] -= spd[i] * (0.72 + rInt * 0.48) * dt;
          ox[i] += windX * dt;
          oz[i] += windZ * dt;
          if (oy[i] < -1.0 || Math.abs(ox[i]) > 48 || Math.abs(oz[i]) > 48) {
            const ang = Math.random() * Math.PI * 2;
            const rad = Math.sqrt(Math.random()) * 44;
            ox[i] = Math.cos(ang) * rad;
            oy[i] = 26 + Math.random() * 10;
            oz[i] = Math.sin(ang) * rad;
          }
          dummy.position.set(focusTmp.x + ox[i], oy[i], focusTmp.z + oz[i]);
          dummy.rotation.set(tiltX, 0, tiltZ);
          dummy.scale.set(1, len[i] * (0.8 + rInt * 0.5), 1);
          dummy.updateMatrix();
          rainMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
        rainMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Ground & water rain splash ripple rings
    if (splashMeshRef.current) {
      const showSplash = rInt > 0.05;
      splashMeshRef.current.visible = showSplash;
      if (showSplash) {
        splashMat.opacity = 0.26 + rInt * 0.34 + LIVE_GRAPHICS_STATE.stormFlash * 0.18;
        const { x, y, z, age, dur, maxScale } = splashState;
        const activeSplashes = Math.floor(splashCount * Math.min(1, 0.3 + rInt * 0.7));
        splashMeshRef.current.count = activeSplashes;
        for (let i = 0; i < activeSplashes; i++) {
          age[i] += dt / dur[i];
          if (age[i] >= 1.0) {
            age[i] -= 1.0;
            const ang = Math.random() * Math.PI * 2;
            const rad = Math.sqrt(Math.random()) * 38;
            const sx = focusTmp.x + Math.cos(ang) * rad;
            const sz = focusTmp.z + Math.sin(ang) * rad;
            x[i] = sx;
            z[i] = sz;
            y[i] = Math.max(SEA_LEVEL + 0.07, getObuasiTerrainHeight(sx, sz) + 0.25);
          }
          const p = age[i];
          // Rapid expansion then collapse so rings dissolve cleanly without per-instance alpha
          const s = p < 0.78 ? (0.06 + (p / 0.78) * maxScale[i]) : maxScale[i] * (1.0 - (p - 0.78) / 0.22);
          dummy.position.set(x[i], y[i], z[i]);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(Math.max(0.001, s), 1, Math.max(0.001, s));
          dummy.updateMatrix();
          splashMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
        splashMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group name="obuasi-atmosphere-volumetric-rain-fx">
      {/* Height-layered volumetric valley & mid-canopy mist */}
      <mesh
        ref={lowFogRef}
        position={[0, 2.8, 0]}
        geometry={fogGeo}
        material={lowFogMat}
        raycast={ignoreRaycast}
        frustumCulled={false}
        renderOrder={11}
      />
      <mesh
        ref={midFogRef}
        position={[0, 12.2, 0]}
        geometry={fogGeo}
        material={midFogMat}
        raycast={ignoreRaycast}
        frustumCulled={false}
        renderOrder={12}
      />

      {/* 3D Tropical Rainbow Arc after Ghanaian rain showers */}
      <mesh
        ref={rainbowRef}
        position={[-12, 2.0, -86]}
        rotation={[0, 0.22, 0]}
        geometry={rainbowGeo}
        material={rainbowMat}
        visible={false}
        raycast={ignoreRaycast}
        frustumCulled={false}
        renderOrder={13}
      />

      {/* Volumetric crepuscular light shafts */}
      <group ref={shaftsGroupRef} visible={false}>
        {SHAFT_OFFSETS.map(([sx, sz, sc], idx) => (
          <mesh
            key={`vol-shaft-${idx}`}
            position={[sx, 17, sz]}
            rotation={[0.32, idx * 0.42, -0.26]}
            scale={[sc, 1, 1]}
            geometry={shaftGeo}
            material={shaftMats[idx]}
            raycast={ignoreRaycast}
            frustumCulled={false}
            renderOrder={13}
          />
        ))}
      </group>

      {/* Slanted tropical rain curtain */}
      <instancedMesh
        ref={rainMeshRef}
        args={[rainGeo, rainMat, rainCount]}
        visible={false}
        frustumCulled={false}
        raycast={ignoreRaycast}
        renderOrder={15}
      />

      {/* Ground & water splash ripple rings */}
      <instancedMesh
        ref={splashMeshRef}
        args={[splashGeo, splashMat, splashCount]}
        visible={false}
        frustumCulled={false}
        raycast={ignoreRaycast}
        renderOrder={14}
      />
    </group>
  );
});

export default ObuasiAtmosphereRainFX;
