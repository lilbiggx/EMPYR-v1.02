import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Reflector } from "three/addons/objects/Reflector.js";
import { getObuasiTerrainHeight } from "./ObuasiMapData";
import { LIVE_QFSTC_STATE, useMapPerfProfile } from "./pixel";
import { isSoftwareWebGL, LIVE_GRAPHICS_STATE } from "./ObuasiAtmosphereRainFX";
import {
  createAlphaMaskedFoliageTextures,
  createCrackedRockDisplacementPBR,
  createCrossedFernCardGeometry,
  createDisplacedCrackedCliffGeometry,
  createFractalTreeGeometry,
  createHangingVineCardGeometry,
  createMistParticleTexture,
  createMossyBoulderGeometry,
  createProceduralBarkPBR,
  createProceduralMossPBR,
  createProceduralWoodGrainPBR,
  createWaterfallFlowMapTexture,
  LIVE_AAA_LIGHTING,
  useAAAQualityStore,
} from "../../engine/aaa";

/**
 * Custom Reflector Shader combining:
 * - Planar Reflection (upside-down mirror of cliff, fractal trees, wooden deck, and glowing lanterns)
 * - Dual-Phase Flow Map Advection (ripples and lacy foam streaming outward from the waterfall & around rocks)
 * - Fresnel Grazing Reflection & Sun/Lantern Specular Glints
 * Strictly WebGL2 / Android Chrome GLSL ES safe (no duplicate precision, strictly ascending smoothstep).
 */
const PLUNGE_POOL_FLOW_REFLECTOR_SHADER = {
  name: "ObuasiWaterfallFlowReflectorShader",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    tFlowMap: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uNightFactor: { value: 0 },
    uUsePlanarRefl: { value: 1 },
    uUseFlowMap: { value: 1 },
    uUseFoam: { value: 1 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vProjUv;
    varying vec2 vPoolUv;
    varying vec3 vWorldPos;
    void main() {
      vPoolUv = uv;
      vProjUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform sampler2D tFlowMap;
    uniform float uTime;
    uniform float uNightFactor;
    uniform float uUsePlanarRefl;
    uniform float uUseFlowMap;
    uniform float uUseFoam;

    varying vec4 vProjUv;
    varying vec2 vPoolUv;
    varying vec3 vWorldPos;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float vNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float fbmRipple(vec2 p) {
      float v = 0.0;
      float a = 0.55;
      for (int i = 0; i < 3; i++) {
        v += vNoise(p) * a;
        p = p * 2.04 + vec2(17.1, 31.7);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      // Soft elliptical shoreline mask so plunge pool blends organically into mossy banks
      vec2 centered = (vPoolUv - vec2(0.5)) * 2.0;
      float edgeDist = length(centered * vec2(1.02, 1.04));
      float shoreAlpha = 1.0 - smoothstep(0.76, 0.99, edgeDist);
      if (shoreAlpha < 0.01) discard;

      // Sample 2D directional Flow Map (RG = current vector, B = foam mask, A = speed)
      vec4 flowSample = texture2D(tFlowMap, vPoolUv);
      vec2 flowVec = (flowSample.rg * 2.0 - 1.0) * (0.35 + flowSample.a * 0.95) * uUseFlowMap;
      float flowTurbulence = flowSample.b;

      // Dual-phase flow advection (seamless continuous current with zero UV stretching)
      float cycle = uTime * 0.44;
      float phase0 = fract(cycle);
      float phase1 = fract(cycle + 0.5);
      float flowBlend = abs(2.0 * phase0 - 1.0);

      vec2 uv0 = vPoolUv * 6.5 - flowVec * phase0 * 1.35;
      vec2 uv1 = vPoolUv * 6.5 - flowVec * phase1 * 1.35;

      float r0 = fbmRipple(uv0);
      float r1 = fbmRipple(uv1);
      float rippleHeight = mix(r0, r1, flowBlend);

      // Finite-difference ripple gradient along flow
      float rx0 = fbmRipple(uv0 + vec2(0.14, 0.0));
      float rx1 = fbmRipple(uv1 + vec2(0.14, 0.0));
      float ry0 = fbmRipple(uv0 + vec2(0.0, 0.14));
      float ry1 = fbmRipple(uv1 + vec2(0.0, 0.14));
      vec2 rippleGrad = vec2(mix(rx0, rx1, flowBlend) - rippleHeight, mix(ry0, ry1, flowBlend) - rippleHeight);

      // Subtle concentric splash rings radiating from waterfall impact at (0.5, 0.22)
      float splashDist = length(vPoolUv - vec2(0.5, 0.22));
      float splashRing = sin(splashDist * 42.0 - uTime * 6.2) * exp(-splashDist * 5.2) * uUseFlowMap;

      vec3 N = normalize(vec3(-rippleGrad.x * 2.4 - splashRing * 0.18, 1.0, -rippleGrad.y * 2.4 - splashRing * 0.18));

      // Distorted upside-down planar reflection lookup
      vec4 projUv = vProjUv;
      vec2 reflDistort = N.xz * (0.032 + flowTurbulence * 0.025) * (0.35 + 0.65 * uUseFlowMap);
      projUv.xy += reflDistort * projUv.w;

      vec3 skyFallback = mix(vec3(0.32, 0.56, 0.66), vec3(0.05, 0.10, 0.18), uNightFactor);
      vec3 reflCol = uUsePlanarRefl > 0.5
        ? texture2DProj(tDiffuse, projUv).rgb
        : skyFallback;

      // Rich emerald-jade tropical gorge water depth tint
      vec3 shallowWater = mix(vec3(0.07, 0.44, 0.42), vec3(0.02, 0.14, 0.18), uNightFactor);
      vec3 deepWater    = mix(vec3(0.02, 0.18, 0.22), vec3(0.01, 0.05, 0.09), uNightFactor);
      vec3 waterBase = mix(deepWater, shallowWater, smoothstep(0.35, 0.92, edgeDist));

      // Schlick Fresnel so calm pool strongly reflects inverted cliffs, trees, deck, and glowing lanterns
      vec3 V = normalize(cameraPosition - vWorldPos);
      float ndotv = clamp(dot(N, V), 0.0, 1.0);
      float fresnel = 0.08 + 0.92 * pow(1.0 - ndotv, 3.6);

      float reflWeight = uUsePlanarRefl > 0.5 ? clamp(0.42 + fresnel * 0.52, 0.40, 0.92) : 0.26;
      vec3 finalCol = mix(waterBase, reflCol, reflWeight);

      // Sun/moon specular sparkle dancing on flow-advected ripples
      vec3 lightDir = normalize(vec3(0.55, 0.72, 0.42));
      vec3 H = normalize(lightDir + V);
      float spec = pow(max(0.0, dot(N, H)), 72.0) * (1.0 - uNightFactor * 0.65);
      finalCol += vec3(1.12, 1.04, 0.90) * spec * 1.15;

      // Flow-advected white waterfall foam & shore froth
      if (uUseFoam > 0.5) {
        float lacyFoam0 = smoothstep(0.44, 0.78, fbmRipple(uv0 * 1.65 + vec2(0.0, 2.3)));
        float lacyFoam1 = smoothstep(0.44, 0.78, fbmRipple(uv1 * 1.65 + vec2(0.0, 2.3)));
        float advectedFoam = mix(lacyFoam0, lacyFoam1, flowBlend);

        float impactBurst = exp(-splashDist * splashDist * 58.0);
        float shoreFroth = smoothstep(0.70, 0.88, edgeDist) * (0.45 + 0.55 * advectedFoam);
        float foamMask = clamp(
          impactBurst * 0.95 +
          flowTurbulence * advectedFoam * 1.15 +
          shoreFroth * 0.48 +
          max(0.0, splashRing) * 0.35,
          0.0,
          1.0
        );
        vec3 foamTint = mix(vec3(0.95, 0.98, 1.0), vec3(0.38, 0.48, 0.60), uNightFactor);
        finalCol = mix(finalCol, foamTint, foamMask * 0.86);
      }

      gl_FragColor = vec4(finalCol, shoreAlpha * 0.95);
    }
  `,
};

/**
 * Animated Cascading Waterfall Ribbon Shader (dual-layer flow streaks + aerated white froth)
 */
const WATERFALL_SHEET_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WATERFALL_SHEET_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uNightFactor;
  uniform float uUseFlowMap;
  varying vec2 vUv;

  float h21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x),
      mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    float speed = 1.45 + uUseFlowMap * 1.15;
    vec2 uvA = vec2(vUv.x * 7.0, vUv.y * 2.6 + uTime * speed);
    vec2 uvB = vec2(vUv.x * 13.0 + 1.7, vUv.y * 4.4 + uTime * speed * 1.45);
    float streakA = noise(uvA);
    float streakB = noise(uvB);
    float foam = smoothstep(0.32, 0.78, streakA * 0.62 + streakB * 0.38);

    // Taper waterfall softly on left/right edges & intensify white spray at crest and plunge base
    float sideFade = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
    float crestFoam = smoothstep(0.82, 0.99, vUv.y);
    float baseSplash = 1.0 - smoothstep(0.0, 0.24, vUv.y);
    float totalFoam = clamp(foam * 0.75 + crestFoam * 0.65 + baseSplash * 0.78, 0.0, 1.0);

    vec3 waterCol = mix(vec3(0.20, 0.68, 0.78), vec3(0.06, 0.22, 0.34), uNightFactor);
    vec3 foamCol = mix(vec3(0.96, 0.99, 1.0), vec3(0.42, 0.56, 0.70), uNightFactor);
    vec3 col = mix(waterCol, foamCol, totalFoam);

    float alpha = sideFade * (0.62 + totalFoam * 0.34);
    if (alpha < 0.03) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Volumetric Light Shaft Shader (sun/moon crepuscular beams catching gorge haze & waterfall mist)
 */
const VOLUMETRIC_SHAFT_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const VOLUMETRIC_SHAFT_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;

  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    // Soft grazing-angle fade so volumetric beam cylinders never show hard geometric silhouettes
    float facing = abs(dot(normalize(vNormalW), V));
    float softEdge = pow(clamp(facing, 0.0, 1.0), 1.65);

    // Smooth vertical fade at both top canopy entry and bottom gorge floor
    float verticalFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.74, 1.0, vUv.y));
    float sideFade = sin(vUv.x * 3.14159265);
    sideFade = sideFade * sideFade;

    // Animated drifting haze bands & waterfall mist shimmer catching the light beam
    float rayStripes = 0.65 + 0.35 * sin(vUv.x * 18.8495 + uTime * 0.35);
    float mistDrift = 0.72 + 0.28 * sin(vUv.y * 10.0 - uTime * 0.65 + vWorldPos.x * 0.8);

    float alpha = softEdge * verticalFade * sideFade * rayStripes * mistDrift * uIntensity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uColor * (1.0 + mistDrift * 0.35), alpha);
  }
`;

/**
 * Waterfall Mist & Spray Particle System Shader (GPU-animated rising mist + ballistic spray droplets)
 */
const MIST_PARTICLES_VERT = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;
  attribute float aSpeed;
  attribute float aKind; // 0 = billowing mist cloud, 1 = ballistic spray droplet
  attribute vec3 aVelocity;

  uniform float uTime;
  uniform float uPixelRatio;

  varying float vLife;
  varying float vKind;

  void main() {
    float life = fract(aPhase + uTime * aSpeed);
    vLife = life;
    vKind = aKind;

    vec3 pos = position;
    if (aKind < 0.5) {
      // Rising, swirling, expanding mist cloud beneath the falls
      pos.x += aVelocity.x * life + sin(uTime * 1.1 + aPhase * 12.56) * 0.28 * life;
      pos.y += aVelocity.y * life * 1.25;
      pos.z += aVelocity.z * life + cos(uTime * 0.9 + aPhase * 9.42) * 0.25 * life;
    } else {
      // Ballistic water spray droplets arcing outward from plunge splash under gravity
      pos.x += aVelocity.x * life;
      pos.y += aVelocity.y * life - 2.35 * life * life;
      pos.z += aVelocity.z * life;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float sizeGrow = aKind < 0.5 ? (0.55 + life * 1.65) : (1.15 - life * 0.55);
    float ptSize = aSize * sizeGrow * uPixelRatio * (180.0 / max(1.0, -mvPos.z));
    gl_PointSize = clamp(ptSize, 2.0, 96.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MIST_PARTICLES_FRAG = /* glsl */ `
  uniform sampler2D uSprite;
  uniform float uNightFactor;
  uniform float uOpacityScale;
  varying float vLife;
  varying float vKind;

  void main() {
    vec4 tex = texture2D(uSprite, gl_PointCoord);
    float fadeIn = smoothstep(0.0, 0.18, vLife);
    float fadeOut = 1.0 - smoothstep(0.55, 1.0, vLife);
    float env = fadeIn * fadeOut;

    vec3 mistDay = vec3(0.92, 0.97, 1.0);
    vec3 mistNight = vec3(0.45, 0.58, 0.74);
    vec3 sprayDay = vec3(1.0, 1.0, 1.0);
    vec3 sprayNight = vec3(0.68, 0.80, 0.94);

    vec3 col = vKind < 0.5
      ? mix(mistDay, mistNight, uNightFactor)
      : mix(sprayDay, sprayNight, uNightFactor);
    float baseAlpha = vKind < 0.5 ? 0.34 : 0.78;
    float alpha = tex.a * env * baseAlpha * uOpacityScale;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

function supportsRenderableHalfFloat(gl: THREE.WebGLRenderer): boolean {
  try {
    const ctx = gl.getContext();
    if (!ctx) return false;
    if (gl.capabilities.isWebGL2) {
      return Boolean(
        ctx.getExtension("EXT_color_buffer_float") || ctx.getExtension("EXT_color_buffer_half_float")
      );
    }
    return Boolean(ctx.getExtension("EXT_color_buffer_half_float"));
  } catch {
    return false;
  }
}

interface SanctuaryPlacement {
  id: string;
  x: number;
  z: number;
  rotY: number;
  scale: number;
  enablePlanarReflector: boolean;
}

const SANCTUARY_PLACEMENTS: SanctuaryPlacement[] = [
  // Primary Hero Showcase right inside unlocked Turf 01 clearing (immediately visible from default camera!)
  { id: "turf01_emerald_gorge", x: 21.5, z: 20.5, rotY: -0.58, scale: 0.92, enablePlanarReflector: true },
  // Secondary Grand Quarry Falls perched at natural quarry basin lagoon north of downtown
  { id: "quarry_falls_gorge", x: -2.4, z: -43.2, rotY: 0.18, scale: 1.38, enablePlanarReflector: false },
];

interface SingleGorgeProps {
  placement: SanctuaryPlacement;
  isNight: boolean;
  isMobile: boolean;
  sharedAssets: SharedShowcaseAssets;
}

interface SharedShowcaseAssets {
  rockPBR: ReturnType<typeof createCrackedRockDisplacementPBR>;
  woodPBR: ReturnType<typeof createProceduralWoodGrainPBR>;
  barkPBR: ReturnType<typeof createProceduralBarkPBR>;
  mossPBR: ReturnType<typeof createProceduralMossPBR>;
  foliageTex: ReturnType<typeof createAlphaMaskedFoliageTextures>;
  flowMapTex: THREE.DataTexture;
  mistSpriteTex: THREE.DataTexture;
  mainCliffGeo: THREE.BufferGeometry;
  leftCliffGeo: THREE.BufferGeometry;
  rightCliffGeo: THREE.BufferGeometry;
  boulderGeoA: THREE.BufferGeometry;
  boulderGeoB: THREE.BufferGeometry;
  fernGeo: THREE.BufferGeometry;
  vineGeo: THREE.BufferGeometry;
  leafCardGeo: THREE.BufferGeometry;
  waterfallGeo: THREE.BufferGeometry;
  fractalTrees: Array<ReturnType<typeof createFractalTreeGeometry>>;
  dispose: () => void;
}

function buildCurvedWaterfallGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1.75, 4.6, 10, 22);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // -2.3 .. +2.3
    const t = (2.3 - y) / 4.6; // 0 top lip -> 1 bottom plunge
    // Parabolic free-fall curve outward from cliff lip into the plunge pool
    const zArc = Math.sin(t * Math.PI * 0.52) * 1.15 + t * 0.25;
    // Slight widening as falling water aerates downward
    const widen = 1.0 + t * 0.24;
    pos.setXYZ(i, x * widen, y, zArc);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildCrossedLeafClusterCardGeo(): THREE.BufferGeometry {
  const p1 = new THREE.PlaneGeometry(1.05, 1.05, 1, 1);
  const p2 = new THREE.PlaneGeometry(1.05, 1.05, 1, 1);
  p2.rotateY(Math.PI * 0.5);
  const g1 = p1.toNonIndexed();
  const g2 = p2.toNonIndexed();
  p1.dispose();
  p2.dispose();
  // Manual merge of two identical attribute planes
  const pos1 = g1.attributes.position.array as Float32Array;
  const pos2 = g2.attributes.position.array as Float32Array;
  const norm1 = g1.attributes.normal.array as Float32Array;
  const norm2 = g2.attributes.normal.array as Float32Array;
  const uv1 = g1.attributes.uv.array as Float32Array;
  const uv2 = g2.attributes.uv.array as Float32Array;

  const merged = new THREE.BufferGeometry();
  const pos = new Float32Array(pos1.length + pos2.length);
  pos.set(pos1, 0);
  pos.set(pos2, pos1.length);
  const norm = new Float32Array(norm1.length + norm2.length);
  norm.set(norm1, 0);
  norm.set(norm2, norm1.length);
  const uv = new Float32Array(uv1.length + uv2.length);
  uv.set(uv1, 0);
  uv.set(uv2, uv1.length);

  merged.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
  merged.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g1.dispose();
  g2.dispose();
  merged.computeBoundingSphere();
  return merged;
}

function createSharedShowcaseAssets(isMobile: boolean): SharedShowcaseAssets {
  const texSize = isMobile ? 128 : 256;
  const rockPBR = createCrackedRockDisplacementPBR(texSize, 4109);
  rockPBR.map.repeat.set(2, 2);
  rockPBR.normalMap.repeat.set(2, 2);
  rockPBR.roughnessMap.repeat.set(2, 2);
  rockPBR.displacementMap.repeat.set(2, 2);

  const woodPBR = createProceduralWoodGrainPBR(texSize, 731);
  woodPBR.map.repeat.set(2.2, 2.2);
  woodPBR.normalMap.repeat.set(2.2, 2.2);
  woodPBR.roughnessMap.repeat.set(2.2, 2.2);

  const barkPBR = createProceduralBarkPBR(texSize, 1847);
  barkPBR.map.repeat.set(1.5, 2.0);
  barkPBR.normalMap.repeat.set(1.5, 2.0);
  barkPBR.roughnessMap.repeat.set(1.5, 2.0);

  const mossPBR = createProceduralMossPBR(texSize, 2903);
  mossPBR.map.repeat.set(2.5, 2.5);
  mossPBR.normalMap.repeat.set(2.5, 2.5);
  mossPBR.roughnessMap.repeat.set(2.5, 2.5);

  const foliageTex = createAlphaMaskedFoliageTextures(texSize);
  const flowMapTex = createWaterfallFlowMapTexture(isMobile ? 128 : 256);
  const mistSpriteTex = createMistParticleTexture(128);

  const mainCliffGeo = createDisplacedCrackedCliffGeometry(6.6, 5.1, 3.2, isMobile ? 20 : 28, isMobile ? 16 : 22, 4109, 0.56);
  const leftCliffGeo = createDisplacedCrackedCliffGeometry(3.4, 3.8, 2.6, isMobile ? 14 : 20, isMobile ? 12 : 16, 4817, 0.48);
  const rightCliffGeo = createDisplacedCrackedCliffGeometry(3.2, 3.4, 2.5, isMobile ? 14 : 20, isMobile ? 12 : 16, 5209, 0.48);
  const boulderGeoA = createMossyBoulderGeometry(0.95, isMobile ? 2 : 3, 5509);
  const boulderGeoB = createMossyBoulderGeometry(0.72, isMobile ? 2 : 3, 6199);

  const fernGeo = createCrossedFernCardGeometry(0.58, 0.86);
  const vineGeo = createHangingVineCardGeometry(1.15, 2.35);
  const leafCardGeo = buildCrossedLeafClusterCardGeo();
  const waterfallGeo = buildCurvedWaterfallGeometry();

  const fractalTrees = [
    createFractalTreeGeometry(1337, { baseRadius: 0.21, trunkLength: 1.55, maxDepth: 3, radialSegments: isMobile ? 6 : 7 }),
    createFractalTreeGeometry(2411, { baseRadius: 0.18, trunkLength: 1.38, maxDepth: 3, radialSegments: isMobile ? 6 : 7 }),
    createFractalTreeGeometry(3907, { baseRadius: 0.16, trunkLength: 1.24, maxDepth: 3, radialSegments: isMobile ? 5 : 6 }),
  ];

  return {
    rockPBR,
    woodPBR,
    barkPBR,
    mossPBR,
    foliageTex,
    flowMapTex,
    mistSpriteTex,
    mainCliffGeo,
    leftCliffGeo,
    rightCliffGeo,
    boulderGeoA,
    boulderGeoB,
    fernGeo,
    vineGeo,
    leafCardGeo,
    waterfallGeo,
    fractalTrees,
    dispose: () => {
      rockPBR.dispose();
      woodPBR.dispose();
      barkPBR.dispose();
      mossPBR.dispose();
      foliageTex.dispose();
      flowMapTex.dispose();
      mistSpriteTex.dispose();
      mainCliffGeo.dispose();
      leftCliffGeo.dispose();
      rightCliffGeo.dispose();
      boulderGeoA.dispose();
      boulderGeoB.dispose();
      fernGeo.dispose();
      vineGeo.dispose();
      leafCardGeo.dispose();
      waterfallGeo.dispose();
      for (const ft of fractalTrees) ft.trunkGeometry.dispose();
    },
  };
}

// Module-scope scratch objects (zero GC allocations inside useFrame)
const _dummyObj = new THREE.Object3D();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quatScratch = new THREE.Quaternion();
const _shaftColorDay = new THREE.Color("#ffe7b3");
const _shaftColorDusk = new THREE.Color("#ffb26b");
const _shaftColorNight = new THREE.Color("#8fb7ff");

/**
 * Handcrafted Wooden Overlook Deck with Individual Planks, Timber Railings (PCSS Shadow Casters),
 * Subtle Crevice AO Skirts, and 4 Glowing Emissive+Bloom Hanging Lanterns.
 */
const WoodenOverlookDeckAndLanterns = memo(function WoodenOverlookDeckAndLanterns({
  woodMat,
  postWoodMat,
  ironMat,
  lanternCoreMat,
  lanternGlassMat,
  aoContactMat,
  isNight,
}: {
  woodMat: THREE.MeshStandardMaterial;
  postWoodMat: THREE.MeshStandardMaterial;
  ironMat: THREE.MeshStandardMaterial;
  lanternCoreMat: THREE.MeshStandardMaterial;
  lanternGlassMat: THREE.MeshStandardMaterial;
  aoContactMat: THREE.MeshBasicMaterial;
  isNight: boolean;
}) {
  const deckW = 4.6;
  const deckD = 2.75;
  const deckY = 1.08;
  const plankCount = 11;
  const plankDepth = deckD / plankCount - 0.022;

  const railPosts: Array<[number, number, boolean]> = [
    [-deckW * 0.5 + 0.14, -deckD * 0.5 + 0.14, true], // back-left overlooking pool (with lantern!)
    [deckW * 0.5 - 0.14, -deckD * 0.5 + 0.14, true],  // back-right overlooking pool (with lantern!)
    [-deckW * 0.5 + 0.14, deckD * 0.5 - 0.14, true],  // front-left entry post (with lantern!)
    [deckW * 0.5 - 0.14, deckD * 0.5 - 0.14, true],   // front-right entry post (with lantern!)
    [0, -deckD * 0.5 + 0.14, false],                  // center back post
    [-deckW * 0.5 + 0.14, 0, false],                  // mid left post
    [deckW * 0.5 - 0.14, 0, false],                   // mid right post
  ];

  // Vertical balusters along back & side railings so sun casts distinct PCSS railing shadow bars onto the wooden deck!
  const backBalusterXs = [-1.85, -1.45, -1.05, -0.65, -0.25, 0.25, 0.65, 1.05, 1.45, 1.85];
  const sideBalusterZs = [-0.95, -0.52, 0.52, 0.95];

  return (
    <group name="obuasi-wooden-overlook-deck" position={[0, 0, 2.45]}>
      {/* Timber support pilings planted into riverbed & rocky shore */}
      {[
        [-deckW * 0.44, -deckD * 0.42],
        [0, -deckD * 0.42],
        [deckW * 0.44, -deckD * 0.42],
        [-deckW * 0.44, deckD * 0.40],
        [0, deckD * 0.40],
        [deckW * 0.44, deckD * 0.40],
      ].map(([px, pz], idx) => (
        <mesh key={`pile_${idx}`} position={[px, deckY * 0.5 - 0.25, pz]} material={postWoodMat} castShadow receiveShadow>
          <cylinderGeometry args={[0.11, 0.13, deckY + 0.55, 8]} />
        </mesh>
      ))}

      {/* Longitudinal structural timber joists beneath planks */}
      <mesh position={[0, deckY - 0.12, -deckD * 0.36]} material={postWoodMat} castShadow receiveShadow>
        <boxGeometry args={[deckW + 0.12, 0.14, 0.16]} />
      </mesh>
      <mesh position={[0, deckY - 0.12, 0]} material={postWoodMat} castShadow receiveShadow>
        <boxGeometry args={[deckW + 0.12, 0.14, 0.16]} />
      </mesh>
      <mesh position={[0, deckY - 0.12, deckD * 0.36]} material={postWoodMat} castShadow receiveShadow>
        <boxGeometry args={[deckW + 0.12, 0.14, 0.16]} />
      </mesh>

      {/* Individual procedural wood-grain planks (receive PCSS railing shadows cleanly!) */}
      {Array.from({ length: plankCount }).map((_, idx) => {
        const pz = -deckD * 0.5 + (idx + 0.5) * (deckD / plankCount);
        return (
          <mesh key={`plank_${idx}`} position={[0, deckY, pz]} material={woodMat} castShadow receiveShadow>
            <boxGeometry args={[deckW, 0.085, plankDepth]} />
          </mesh>
        );
      })}

      {/* Entry timber steps leading onto the deck */}
      <mesh position={[0, deckY - 0.32, deckD * 0.5 + 0.32]} material={woodMat} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.09, 0.38]} />
      </mesh>
      <mesh position={[0, deckY - 0.64, deckD * 0.5 + 0.66]} material={woodMat} castShadow receiveShadow>
        <boxGeometry args={[1.75, 0.09, 0.38]} />
      </mesh>

      {/* Top & Mid horizontal wooden rails along waterfall-facing back edge and both sides */}
      <mesh position={[0, deckY + 0.88, -deckD * 0.5 + 0.14]} material={postWoodMat} castShadow receiveShadow>
        <boxGeometry args={[deckW - 0.12, 0.09, 0.12]} />
      </mesh>
      <mesh position={[0, deckY + 0.48, -deckD * 0.5 + 0.14]} material={postWoodMat} castShadow receiveShadow>
        <boxGeometry args={[deckW - 0.18, 0.06, 0.07]} />
      </mesh>
      <mesh position={[-deckW * 0.5 + 0.14, deckY + 0.88, 0]} material={postWoodMat} castShadow receiveShadow>
        <boxGeometry args={[0.12, 0.09, deckD - 0.14]} />
      </mesh>
      <mesh position={[-deckW * 0.5 + 0.14, deckY + 0.48, 0]} material={postWoodMat} castShadow receiveShadow>
        <boxGeometry args={[0.07, 0.06, deckD - 0.22]} />
      </mesh>
      <mesh position={[deckW * 0.5 - 0.14, deckY + 0.88, 0]} material={postWoodMat} castShadow receiveShadow>
        <boxGeometry args={[0.12, 0.09, deckD - 0.14]} />
      </mesh>
      <mesh position={[deckW * 0.5 - 0.14, deckY + 0.48, 0]} material={postWoodMat} castShadow receiveShadow>
        <boxGeometry args={[0.07, 0.06, deckD - 0.22]} />
      </mesh>

      {/* Vertical balusters (cast crisp-near / soft-far PCSS striped shadows onto deck planks) */}
      {backBalusterXs.map((bx, i) => (
        <mesh key={`bb_${i}`} position={[bx, deckY + 0.46, -deckD * 0.5 + 0.14]} material={postWoodMat} castShadow receiveShadow>
          <boxGeometry args={[0.065, 0.84, 0.065]} />
        </mesh>
      ))}
      {sideBalusterZs.map((bz, i) => (
        <group key={`sb_${i}`}>
          <mesh position={[-deckW * 0.5 + 0.14, deckY + 0.46, bz]} material={postWoodMat} castShadow receiveShadow>
            <boxGeometry args={[0.065, 0.84, 0.065]} />
          </mesh>
          <mesh position={[deckW * 0.5 - 0.14, deckY + 0.46, bz]} material={postWoodMat} castShadow receiveShadow>
            <boxGeometry args={[0.065, 0.84, 0.065]} />
          </mesh>
        </group>
      ))}

      {/* Corner & mid railing posts + subtle contact AO base pads + Glowing Emissive+Bloom Lanterns */}
      {railPosts.map(([px, pz, hasLantern], idx) => (
        <group key={`post_${idx}`} position={[px, deckY, pz]}>
          {/* Subtle grounded AO contact crease where post meets wooden deck */}
          <mesh position={[0, 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]} material={aoContactMat}>
            <circleGeometry args={[0.21, 14]} />
          </mesh>
          {/* Main square timber newel post */}
          <mesh position={[0, hasLantern ? 0.62 : 0.48, 0]} material={postWoodMat} castShadow receiveShadow>
            <boxGeometry args={[0.14, hasLantern ? 1.24 : 0.96, 0.14]} />
          </mesh>
          {/* Beveled timber cap */}
          <mesh position={[0, hasLantern ? 1.26 : 0.98, 0]} material={ironMat} castShadow>
            <boxGeometry args={[0.19, 0.05, 0.19]} />
          </mesh>

          {/* Multi-part Hanging Iron-and-Glass Glowing Lantern (HDR Emissive + Bloom!) */}
          {hasLantern && (
            <group position={[0, 1.48, 0]}>
              {/* Forged iron lantern base collar */}
              <mesh position={[0, -0.18, 0]} material={ironMat}>
                <cylinderGeometry args={[0.11, 0.13, 0.05, 6]} />
              </mesh>
              {/* Frosted warm glowing glass chamber */}
              <mesh position={[0, 0.0, 0]} material={lanternGlassMat}>
                <cylinderGeometry args={[0.105, 0.088, 0.28, 6]} />
              </mesh>
              {/* High-HDR incandescent filament core (triggers UnrealBloomPass!) */}
              <mesh position={[0, -0.01, 0]} material={lanternCoreMat}>
                <sphereGeometry args={[0.068, 10, 8]} />
              </mesh>
              {/* Pitched iron pagoda roof hood & finial */}
              <mesh position={[0, 0.19, 0]} material={ironMat} castShadow>
                <coneGeometry args={[0.18, 0.14, 6]} />
              </mesh>
              <mesh position={[0, 0.28, 0]} material={ironMat}>
                <sphereGeometry args={[0.032, 8, 6]} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Single warm shared local point light bathing the wood-grain deck & railings in lantern glow */}
      <pointLight
        position={[0, deckY + 1.55, -0.1]}
        color="#ffaa44"
        intensity={isNight ? 4.8 : 1.85}
        distance={11}
        decay={2}
      />
    </group>
  );
});

const SingleWaterfallGorgeSanctuary = memo(function SingleWaterfallGorgeSanctuary({
  placement,
  isNight,
  isMobile,
  sharedAssets,
}: SingleGorgeProps) {
  const { gl } = useThree();
  const baseTerrainY = useMemo(() => getObuasiTerrainHeight(placement.x, placement.z), [placement.x, placement.z]);

  // Materials owned per sanctuary (or lightweight clones) so quality switches update cleanly
  const materials = useMemo(() => {
    const cliffMat = new THREE.MeshStandardMaterial({
      color: "#d4cec4",
      map: sharedAssets.rockPBR.map,
      normalMap: sharedAssets.rockPBR.normalMap,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughnessMap: sharedAssets.rockPBR.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
      displacementMap: sharedAssets.rockPBR.displacementMap,
      displacementScale: 0.34,
      displacementBias: -0.14,
      vertexColors: true,
    });

    const mossRockMat = new THREE.MeshStandardMaterial({
      color: "#cbe0b8",
      map: sharedAssets.mossPBR.map,
      normalMap: sharedAssets.mossPBR.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: sharedAssets.mossPBR.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
      vertexColors: true,
    });

    const woodMat = new THREE.MeshStandardMaterial({
      color: "#e6d2bc",
      map: sharedAssets.woodPBR.map,
      normalMap: sharedAssets.woodPBR.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: sharedAssets.woodPBR.roughnessMap,
      roughness: 0.84,
      metalness: 0.04,
    });

    const postWoodMat = new THREE.MeshStandardMaterial({
      color: "#c8a98a",
      map: sharedAssets.woodPBR.map,
      normalMap: sharedAssets.woodPBR.normalMap,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: sharedAssets.woodPBR.roughnessMap,
      roughness: 0.86,
      metalness: 0.04,
    });

    const barkMat = new THREE.MeshStandardMaterial({
      color: "#ccb9a6",
      map: sharedAssets.barkPBR.map,
      normalMap: sharedAssets.barkPBR.normalMap,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: sharedAssets.barkPBR.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
    });

    const leafCardMat = new THREE.MeshStandardMaterial({
      color: "#e2f5d0",
      map: sharedAssets.foliageTex.leafClusterMap,
      alphaTest: 0.44,
      side: THREE.DoubleSide,
      roughness: 0.72,
      metalness: 0.02,
    });

    const fernCardMat = new THREE.MeshStandardMaterial({
      color: "#dff7cb",
      map: sharedAssets.foliageTex.fernFrondMap,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.76,
      metalness: 0.02,
    });

    const vineCardMat = new THREE.MeshStandardMaterial({
      color: "#d4f0c2",
      map: sharedAssets.foliageTex.hangingVineMap,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.02,
    });

    const ironMat = new THREE.MeshStandardMaterial({
      color: "#22252b",
      roughness: 0.42,
      metalness: 0.84,
    });

    // HDR Emissive Lantern Core (triggers UnrealBloomPass even in daylight!)
    const lanternCoreMat = new THREE.MeshStandardMaterial({
      color: "#fff8dc",
      emissive: new THREE.Color("#ff9b24"),
      emissiveIntensity: 3.6,
      roughness: 0.12,
      metalness: 0.0,
      toneMapped: false,
    });

    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: "#ffe3a8",
      emissive: new THREE.Color("#ffaa33"),
      emissiveIntensity: 1.55,
      roughness: 0.2,
      metalness: 0.05,
      transparent: true,
      opacity: 0.78,
      toneMapped: false,
    });

    const aoContactMat = new THREE.MeshBasicMaterial({
      color: "#090b0d",
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    const waterfallMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uNightFactor: { value: 0 },
        uUseFlowMap: { value: 1 },
      },
      vertexShader: WATERFALL_SHEET_VERT,
      fragmentShader: WATERFALL_SHEET_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const shaftMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.22 },
        uColor: { value: new THREE.Color("#ffe7b3") },
      },
      vertexShader: VOLUMETRIC_SHAFT_VERT,
      fragmentShader: VOLUMETRIC_SHAFT_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const mistParticlesMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(2, window.devicePixelRatio || 1) },
        uSprite: { value: sharedAssets.mistSpriteTex },
        uNightFactor: { value: 0 },
        uOpacityScale: { value: 1.0 },
      },
      vertexShader: MIST_PARTICLES_VERT,
      fragmentShader: MIST_PARTICLES_FRAG,
      transparent: true,
      depthWrite: false,
    });

    // Fallback flow-mapped pool material for secondary sanctuary (when planar reflector is disabled for GPU budget)
    const fallbackPoolMat = new THREE.ShaderMaterial({
      uniforms: {
        color: { value: new THREE.Color("#145e66") },
        tDiffuse: { value: null },
        tFlowMap: { value: sharedAssets.flowMapTex },
        textureMatrix: { value: new THREE.Matrix4() },
        uTime: { value: 0 },
        uNightFactor: { value: 0 },
        uUsePlanarRefl: { value: 0 },
        uUseFlowMap: { value: 1 },
        uUseFoam: { value: 1 },
      },
      vertexShader: PLUNGE_POOL_FLOW_REFLECTOR_SHADER.vertexShader,
      fragmentShader: PLUNGE_POOL_FLOW_REFLECTOR_SHADER.fragmentShader,
      transparent: true,
      depthWrite: false,
    });

    return {
      cliffMat,
      mossRockMat,
      woodMat,
      postWoodMat,
      barkMat,
      leafCardMat,
      fernCardMat,
      vineCardMat,
      ironMat,
      lanternCoreMat,
      lanternGlassMat,
      aoContactMat,
      waterfallMat,
      shaftMat,
      mistParticlesMat,
      fallbackPoolMat,
    };
  }, [sharedAssets]);

  // Dedicated Planar Reflection + Flow Map Plunge Pool Reflector
  const poolReflector = useMemo(() => {
    if (!placement.enablePlanarReflector) return null;
    const res = isMobile ? 192 : 384;
    const poolGeo = new THREE.PlaneGeometry(7.2, 6.2, 1, 1);
    const refl = new Reflector(poolGeo, {
      color: 0x165e64,
      textureWidth: res,
      textureHeight: res,
      clipBias: 0.004,
      multisample: 0,
      shader: PLUNGE_POOL_FLOW_REFLECTOR_SHADER,
    });
    refl.rotation.x = -Math.PI / 2;
    refl.position.set(0, 0.24, 0.52);
    refl.renderOrder = 3;
    refl.raycast = () => null;

    const rMat = refl.material as THREE.ShaderMaterial;
    rMat.transparent = true;
    rMat.depthWrite = false;
    rMat.uniforms.tFlowMap.value = sharedAssets.flowMapTex;

    const origBefore = refl.onBeforeRender.bind(refl);
    let frameIdx = 0;
    let renderedOnce = false;
    let cachedAtmo: THREE.Object3D | null = null;
    let cachedScene: THREE.Scene | null = null;

    refl.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
      const sw = useAAAQualityStore.getState().switches;
      if (!sw.planar_reflections || !sw.water_reflections) return;

      frameIdx++;
      const moving = LIVE_QFSTC_STATE.camVelocity > 0.25;
      const stride = isMobile ? (moving ? 3 : 8) : moving ? 2 : 5;
      if (renderedOnce && frameIdx % stride !== 0) return;
      renderedOnce = true;

      if (cachedScene !== scene) {
        cachedScene = scene;
        cachedAtmo = scene.getObjectByName("obuasi-atmosphere-volumetric-rain-fx") ?? null;
      }

      const prevShadowAuto = renderer.shadowMap.autoUpdate;
      const prevAtmoVis = cachedAtmo ? cachedAtmo.visible : false;
      renderer.shadowMap.autoUpdate = false;
      if (cachedAtmo) cachedAtmo.visible = false;
      try {
        origBefore(renderer, scene, camera, geometry, material, group);
      } finally {
        renderer.shadowMap.autoUpdate = prevShadowAuto;
        if (cachedAtmo) cachedAtmo.visible = prevAtmoVis;
      }
    };

    return refl;
  }, [placement.enablePlanarReflector, isMobile, sharedAssets.flowMapTex]);

  // Waterfall Mist + Spray Particle Cloud Geometry (billowing mist clouds + ballistic water spray droplets)
  const mistParticlesGeo = useMemo(() => {
    const mistCount = isMobile ? 42 : 76;
    const sprayCount = isMobile ? 54 : 96;
    const total = mistCount + sprayCount;

    const positions = new Float32Array(total * 3);
    const velocities = new Float32Array(total * 3);
    const phases = new Float32Array(total);
    const sizes = new Float32Array(total);
    const speeds = new Float32Array(total);
    const kinds = new Float32Array(total);

    for (let i = 0; i < total; i++) {
      const isSpray = i >= mistCount;
      const angle = ((i * 2.39996) % (Math.PI * 2));
      const rad = isSpray ? 0.15 + ((i * 0.37) % 0.72) : 0.1 + ((i * 0.53) % 1.05);

      positions[i * 3] = Math.cos(angle) * rad * (isSpray ? 1.0 : 1.25);
      positions[i * 3 + 1] = isSpray ? 0.28 : 0.35 + ((i * 0.19) % 0.45);
      positions[i * 3 + 2] = -0.95 + Math.sin(angle) * rad * 0.55;

      if (!isSpray) {
        velocities[i * 3] = Math.cos(angle) * 0.65;
        velocities[i * 3 + 1] = 1.15 + ((i * 0.29) % 0.95);
        velocities[i * 3 + 2] = 0.55 + Math.abs(Math.sin(angle)) * 0.85;
        sizes[i] = 1.35 + ((i * 0.41) % 1.15);
        speeds[i] = 0.24 + ((i * 0.17) % 0.18);
        kinds[i] = 0;
      } else {
        velocities[i * 3] = Math.cos(angle) * (0.9 + ((i * 0.31) % 1.1));
        velocities[i * 3 + 1] = 2.0 + ((i * 0.47) % 1.45);
        velocities[i * 3 + 2] = 0.65 + ((i * 0.23) % 1.35);
        sizes[i] = 0.24 + ((i * 0.13) % 0.22);
        speeds[i] = 0.62 + ((i * 0.37) % 0.48);
        kinds[i] = 1;
      }
      phases[i] = (i / total + ((i * 0.618034) % 1)) % 1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aVelocity", new THREE.BufferAttribute(velocities, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute("aKind", new THREE.BufferAttribute(kinds, 1));
    geo.computeBoundingSphere();
    return geo;
  }, [isMobile]);

  // Tree placements around the gorge (using our 3 recursive fractal trees!)
  const treePlacements = useMemo(
    () => [
      { treeIdx: 0, pos: [-2.85, 0.32, -1.65] as [number, number, number], rotY: 0.4, scale: 1.18 },
      { treeIdx: 1, pos: [2.75, 0.35, -1.55] as [number, number, number], rotY: -1.1, scale: 1.12 },
      { treeIdx: 2, pos: [-1.85, 4.42, -3.15] as [number, number, number], rotY: 1.9, scale: 0.94 },
      { treeIdx: 1, pos: [2.15, 4.35, -3.05] as [number, number, number], rotY: 2.6, scale: 0.88 },
    ],
    []
  );

  // Collect all alpha-masked leaf card transforms anchored directly to every fractal branch tip
  const leafInstances = useMemo(() => {
    const out: Array<{ pos: THREE.Vector3; dir: THREE.Vector3; scale: number; roll: number }> = [];
    for (const tp of treePlacements) {
      const ft = sharedAssets.fractalTrees[tp.treeIdx];
      const cosR = Math.cos(tp.rotY);
      const sinR = Math.sin(tp.rotY);
      for (const a of ft.leafAnchors) {
        const lx = a.position.x * tp.scale;
        const ly = a.position.y * tp.scale;
        const lz = a.position.z * tp.scale;
        const wx = tp.pos[0] + lx * cosR + lz * sinR;
        const wy = tp.pos[1] + ly;
        const wz = tp.pos[2] - lx * sinR + lz * cosR;
        const dx = a.direction.x * cosR + a.direction.z * sinR;
        const dz = -a.direction.x * sinR + a.direction.z * cosR;
        out.push({
          pos: new THREE.Vector3(wx, wy, wz),
          dir: new THREE.Vector3(dx, a.direction.y, dz).normalize(),
          scale: a.scale * tp.scale * 1.12,
          roll: a.roll,
        });
      }
    }
    return out;
  }, [treePlacements, sharedAssets.fractalTrees]);

  // Alpha-masked fern placements around mossy rocks & deck banks
  const fernPlacements = useMemo(
    () => [
      { pos: [-2.65, 0.28, 0.95], scale: 1.05, rotY: 0.3 },
      { pos: [-3.15, 0.26, 1.85], scale: 0.92, rotY: 1.4 },
      { pos: [-2.15, 0.32, -0.35], scale: 1.12, rotY: 2.1 },
      { pos: [2.55, 0.28, 0.85], scale: 1.02, rotY: 0.8 },
      { pos: [3.05, 0.26, 1.95], scale: 0.96, rotY: 2.7 },
      { pos: [2.25, 0.32, -0.45], scale: 1.14, rotY: 1.7 },
      { pos: [-1.45, 0.24, 3.85], scale: 0.88, rotY: 0.5 },
      { pos: [1.55, 0.24, 3.75], scale: 0.94, rotY: 2.3 },
      { pos: [-0.95, 4.55, -2.15], scale: 0.90, rotY: 1.1 },
      { pos: [1.15, 4.52, -2.20], scale: 0.86, rotY: 2.9 },
    ],
    []
  );

  // Alpha-masked hanging vine placements draping down over the cracked cliff face
  const vinePlacements = useMemo(
    () => [
      { pos: [-1.45, 4.32, -1.08], rotY: 0.14, scale: [1.05, 1.15, 1] as [number, number, number] },
      { pos: [1.42, 4.25, -1.06], rotY: -0.18, scale: [1.0, 1.08, 1] as [number, number, number] },
      { pos: [-2.55, 3.65, -0.82], rotY: 0.36, scale: [0.92, 0.95, 1] as [number, number, number] },
      { pos: [2.48, 3.45, -0.80], rotY: -0.34, scale: [0.92, 0.92, 1] as [number, number, number] },
    ],
    []
  );

  const leafMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const fernGroupRef = useRef<THREE.Group | null>(null);
  const vineGroupRef = useRef<THREE.Group | null>(null);
  const shaftsGroupRef = useRef<THREE.Group | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const mountedRef = useRef(false);

  // Populate fractal tree leaf-card InstancedMesh matrices
  useEffect(() => {
    const inst = leafMeshRef.current;
    if (!inst) return;
    for (let i = 0; i < leafInstances.length; i++) {
      const li = leafInstances[i];
      _dummyObj.position.copy(li.pos);
      _quatScratch.setFromUnitVectors(_upVec, li.dir);
      _dummyObj.quaternion.copy(_quatScratch);
      _dummyObj.rotateY(li.roll);
      _dummyObj.scale.setScalar(li.scale);
      _dummyObj.updateMatrix();
      inst.setMatrixAt(i, _dummyObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
  }, [leafInstances]);

  // StrictMode-safe GPU disposal + WebGL2 HalfFloat fallback check on Reflector RT
  useEffect(() => {
    mountedRef.current = true;
    if (poolReflector && !supportsRenderableHalfFloat(gl)) {
      try {
        const rt = poolReflector.getRenderTarget();
        if (rt && rt.texture.type === THREE.HalfFloatType) {
          rt.texture.type = THREE.UnsignedByteType;
        }
      } catch {}
    }
    return () => {
      mountedRef.current = false;
      window.setTimeout(() => {
        if (mountedRef.current) return;
        mistParticlesGeo.dispose();
        if (poolReflector) {
          poolReflector.geometry.dispose();
          poolReflector.dispose();
        }
        Object.values(materials).forEach((m) => m.dispose());
      }, 0);
    };
  }, [gl, poolReflector, mistParticlesGeo, materials]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const sw = useAAAQualityStore.getState().switches;
    const night = LIVE_GRAPHICS_STATE.nightFactor;
    const dusk = LIVE_GRAPHICS_STATE.duskFactor;

    // 1. Displacement Mapping live switch (flat cliff -> deeply cracked rock!)
    materials.cliffMat.displacementScale = sw.displacement_mapping ? 0.34 : 0.0;
    materials.cliffMat.normalScale.setScalar(sw.normal_maps ? 1.45 : 0.0);

    // 2. Subtle GTAO / crevice contact shadows live switch
    materials.aoContactMat.opacity = sw.gtao || sw.ambient_occlusion ? 0.34 : 0.0;

    // 3. Flow Map + Planar Reflection plunge pool uniforms
    if (poolReflector) {
      const rMat = poolReflector.material as THREE.ShaderMaterial;
      rMat.uniforms.uTime.value = t;
      rMat.uniforms.uNightFactor.value = night;
      rMat.uniforms.uUsePlanarRefl.value = sw.planar_reflections && sw.water_reflections ? 1 : 0;
      rMat.uniforms.uUseFlowMap.value = sw.ripples || sw.water_foam ? 1 : 0;
      rMat.uniforms.uUseFoam.value = sw.water_foam ? 1 : 0;
    } else {
      const fMat = materials.fallbackPoolMat;
      fMat.uniforms.uTime.value = t;
      fMat.uniforms.uNightFactor.value = night;
      fMat.uniforms.uUseFlowMap.value = sw.ripples || sw.water_foam ? 1 : 0;
      fMat.uniforms.uUseFoam.value = sw.water_foam ? 1 : 0;
    }

    // 4. Cascading Waterfall sheet flow animation
    materials.waterfallMat.uniforms.uTime.value = t;
    materials.waterfallMat.uniforms.uNightFactor.value = night;
    materials.waterfallMat.uniforms.uUseFlowMap.value = sw.water_foam ? 1 : 0;

    // 5. Mist & Spray particle system
    if (particlesRef.current) {
      particlesRef.current.visible = Boolean(sw.gpu_particles);
    }
    materials.mistParticlesMat.uniforms.uTime.value = t;
    materials.mistParticlesMat.uniforms.uNightFactor.value = night;
    materials.mistParticlesMat.uniforms.uOpacityScale.value = sw.gpu_particles ? 1.0 : 0.0;

    // 6. Volumetric Lighting Shafts catching canyon haze & mist
    const showShafts = Boolean(sw.volumetric_lighting || sw.god_rays || sw.crepuscular_rays);
    if (shaftsGroupRef.current) {
      shaftsGroupRef.current.visible = showShafts;
      // Gently orient light shafts toward live sun/moon azimuth
      const sunYaw = Math.atan2(LIVE_AAA_LIGHTING.sunDirection.x, LIVE_AAA_LIGHTING.sunDirection.z);
      shaftsGroupRef.current.rotation.y = sunYaw * 0.28;
    }
    materials.shaftMat.uniforms.uTime.value = t;
    const shaftStrength = night > 0.5 ? 0.14 : dusk > 0.25 ? 0.28 : 0.22;
    materials.shaftMat.uniforms.uIntensity.value = showShafts ? shaftStrength : 0.0;
    materials.shaftMat.uniforms.uColor.value.copy(
      night > 0.5 ? _shaftColorNight : dusk > 0.25 ? _shaftColorDusk : _shaftColorDay
    );

    // 7. Emissive + Bloom Lantern warm flame flicker
    const flicker = 0.92 + 0.08 * Math.sin(t * 7.4) + 0.04 * Math.sin(t * 16.3);
    const emissiveOn = sw.emissive_materials;
    materials.lanternCoreMat.emissiveIntensity = emissiveOn ? (isNight ? 4.4 : 3.2) * flicker : 0.2;
    materials.lanternGlassMat.emissiveIntensity = emissiveOn ? (isNight ? 2.1 : 1.35) * flicker : 0.1;

    // 8. Wind sway on alpha-masked ferns & hanging cliffside vines
    if (sw.foliage_wind_animation) {
      if (vineGroupRef.current) {
        vineGroupRef.current.rotation.z = Math.sin(t * 1.45) * 0.055;
        vineGroupRef.current.rotation.x = Math.cos(t * 1.15) * 0.035;
      }
      if (fernGroupRef.current) {
        fernGroupRef.current.rotation.z = Math.sin(t * 1.85 + 0.7) * 0.028;
      }
    }
  });

  return (
    <group
      name={`obuasi-waterfall-sanctuary-${placement.id}`}
      position={[placement.x, baseTerrainY, placement.z]}
      rotation={[0, placement.rotY, 0]}
      scale={[placement.scale, placement.scale, placement.scale]}
    >
      {/* Dark riverbed basin pad underneath water for rich underwater depth */}
      <mesh position={[0, 0.06, 0.52]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[3.9, 28]} />
        <meshStandardMaterial color="#122726" roughness={0.96} />
      </mesh>

      {/* 1. DISPLACEMENT-MAPPED CRACKED ROCK CLIFFS (Main waterfall escarpment + flanking crags) */}
      <mesh
        position={[0, 2.35, -2.85]}
        geometry={sharedAssets.mainCliffGeo}
        material={materials.cliffMat}
        castShadow
        receiveShadow
      />
      <mesh
        position={[-3.35, 1.55, -1.45]}
        rotation={[0.04, 0.42, 0.05]}
        geometry={sharedAssets.leftCliffGeo}
        material={materials.cliffMat}
        castShadow
        receiveShadow
      />
      <mesh
        position={[3.25, 1.42, -1.40]}
        rotation={[-0.03, -0.48, -0.04]}
        geometry={sharedAssets.rightCliffGeo}
        material={materials.cliffMat}
        castShadow
        receiveShadow
      />

      {/* Procedural Mossy Boulders framing the waterfall plunge pool & flow-map boulder wakes */}
      {[
        { pos: [-1.45, 0.25, 0.45], scale: 0.92, rot: 0.5, geo: sharedAssets.boulderGeoA },
        { pos: [1.65, 0.22, 0.28], scale: 0.86, rot: 1.8, geo: sharedAssets.boulderGeoA },
        { pos: [0.35, 0.12, 1.65], scale: 0.64, rot: 2.6, geo: sharedAssets.boulderGeoB },
        { pos: [-2.65, 0.34, 1.35], scale: 0.95, rot: 1.1, geo: sharedAssets.boulderGeoA },
        { pos: [2.72, 0.32, 1.15], scale: 0.88, rot: 3.0, geo: sharedAssets.boulderGeoB },
        { pos: [-2.2, 0.40, -0.75], scale: 1.05, rot: 0.2, geo: sharedAssets.boulderGeoA },
        { pos: [2.25, 0.38, -0.72], scale: 1.0, rot: 2.2, geo: sharedAssets.boulderGeoB },
      ].map((b, idx) => (
        <group key={`boulder_${idx}`} position={b.pos as [number, number, number]}>
          <mesh rotation={[0, b.rot, 0]} scale={b.scale} geometry={b.geo} material={materials.mossRockMat} castShadow receiveShadow />
          {/* Subtle crevice AO shadow ring where boulder meets bank/water */}
          <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.aoContactMat}>
            <circleGeometry args={[b.scale * 0.95, 14]} />
          </mesh>
        </group>
      ))}

      {/* 2. FRACTAL BRANCHING TREES (Recursive splitting trunks/limbs/twigs + Procedural Bark) */}
      {treePlacements.map((tp, idx) => (
        <mesh
          key={`fractal_tree_${idx}`}
          position={tp.pos}
          rotation={[0, tp.rotY, 0]}
          scale={tp.scale}
          geometry={sharedAssets.fractalTrees[tp.treeIdx].trunkGeometry}
          material={materials.barkMat}
          castShadow
          receiveShadow
        />
      ))}

      {/* 3A. ALPHA-MASKED LEAF CLUSTER CARDS anchored directly to every fractal tree branch tip */}
      <instancedMesh
        ref={leafMeshRef}
        args={[sharedAssets.leafCardGeo, materials.leafCardMat, leafInstances.length]}
        castShadow={!isMobile}
        receiveShadow
      />

      {/* 3B. ALPHA-MASKED ARCHING FERNS clustered along mossy stones & wooden deck */}
      <group ref={fernGroupRef}>
        {fernPlacements.map((fp, idx) => (
          <mesh
            key={`fern_${idx}`}
            position={fp.pos as [number, number, number]}
            rotation={[0, fp.rotY, 0]}
            scale={fp.scale}
            geometry={sharedAssets.fernGeo}
            material={materials.fernCardMat}
            castShadow={!isMobile}
            receiveShadow
          />
        ))}
      </group>

      {/* 3C. ALPHA-MASKED HANGING CLIFFSIDE VINES draped down over the cracked rock overhang */}
      <group ref={vineGroupRef}>
        {vinePlacements.map((vp, idx) => (
          <mesh
            key={`vine_${idx}`}
            position={vp.pos as [number, number, number]}
            rotation={[0, vp.rotY, 0]}
            scale={vp.scale}
            geometry={sharedAssets.vineGeo}
            material={materials.vineCardMat}
          />
        ))}
      </group>

      {/* 4 + 5 + 6 + 11. PROCEDURAL WOOD-GRAIN DECK + PCSS RAILING SHADOWS + GTAO CREVICES + EMISSIVE/BLOOM LANTERNS */}
      <WoodenOverlookDeckAndLanterns
        woodMat={materials.woodMat}
        postWoodMat={materials.postWoodMat}
        ironMat={materials.ironMat}
        lanternCoreMat={materials.lanternCoreMat}
        lanternGlassMat={materials.lanternGlassMat}
        aoContactMat={materials.aoContactMat}
        isNight={isNight}
      />

      {/* 7 + 8. PLANAR REFLECTION + DUAL-PHASE FLOW-MAP PLUNGE POOL */}
      {poolReflector ? (
        <primitive object={poolReflector} />
      ) : (
        <mesh position={[0, 0.24, 0.52]} rotation={[-Math.PI / 2, 0, 0]} material={materials.fallbackPoolMat} renderOrder={3}>
          <planeGeometry args={[7.2, 6.2, 1, 1]} />
        </mesh>
      )}

      {/* Cascading Animated Waterfall Sheet */}
      <mesh
        position={[0, 2.38, -2.02]}
        geometry={sharedAssets.waterfallGeo}
        material={materials.waterfallMat}
        renderOrder={4}
      />

      {/* 9. WATERFALL MIST & SPRAY PARTICLE SYSTEM billowing under the falls */}
      <points
        ref={particlesRef}
        geometry={mistParticlesGeo}
        material={materials.mistParticlesMat}
        renderOrder={6}
        frustumCulled={false}
      />

      {/* 10. VOLUMETRIC LIGHTING SHAFTS slicing through the canyon mist & trees */}
      <group ref={shaftsGroupRef} position={[0, 3.85, -0.35]}>
        {[
          { pos: [-1.15, 0.1, -0.55], rotZ: -0.34, rotX: 0.18, rTop: 0.42, rBot: 1.38, h: 6.4 },
          { pos: [0.15, 0.25, -0.85], rotZ: -0.32, rotX: 0.16, rTop: 0.52, rBot: 1.65, h: 6.8 },
          { pos: [1.35, 0.0, -0.35], rotZ: -0.36, rotX: 0.20, rTop: 0.38, rBot: 1.26, h: 6.0 },
          { pos: [-0.45, -0.1, 0.45], rotZ: -0.30, rotX: 0.14, rTop: 0.36, rBot: 1.18, h: 5.6 },
        ].map((sh, idx) => (
          <mesh
            key={`vol_shaft_${idx}`}
            position={sh.pos as [number, number, number]}
            rotation={[sh.rotX, 0, sh.rotZ]}
            material={materials.shaftMat}
            renderOrder={7}
          >
            <cylinderGeometry args={[sh.rTop, sh.rBot, sh.h, 14, 1, true]} />
          </mesh>
        ))}
      </group>
    </group>
  );
});

export interface ObuasiScenicWaterfallShowcaseProps {
  isNight: boolean;
}

export const ObuasiScenicWaterfallShowcase = memo(function ObuasiScenicWaterfallShowcase({
  isNight,
}: ObuasiScenicWaterfallShowcaseProps) {
  const { gl } = useThree();
  const perf = useMapPerfProfile();
  const isSoft = perf.isSoft || isSoftwareWebGL(gl);
  const sharedAssets = useMemo(() => createSharedShowcaseAssets(perf.isMobile || perf.isLowSpec), [perf.isMobile, perf.isLowSpec]);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      window.setTimeout(() => {
        if (mountedRef.current) return;
        sharedAssets.dispose();
      }, 0);
    };
  }, [sharedAssets]);

  return (
    <group name="obuasi-scenic-waterfall-showcase">
      {SANCTUARY_PLACEMENTS.map((p) => (
        <SingleWaterfallGorgeSanctuary
          key={p.id}
          placement={isSoft ? { ...p, enablePlanarReflector: false } : p}
          isNight={isNight}
          isMobile={perf.isMobile || perf.isLowSpec}
          sharedAssets={sharedAssets}
        />
      ))}
    </group>
  );
});

export default ObuasiScenicWaterfallShowcase;
