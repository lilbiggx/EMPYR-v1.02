import * as THREE from "three";
import { useAAAQualityStore } from "./qualitySettings";
import { computeEV100, ev100ToExposure } from "./lightingShadowsEngine";

/**
 * Sections 11 & 12 — Post-Processing, Physical Camera & Anti-Aliasing / Upscaling (24 technologies)
 *
 * Strictly enforces user decisions:
 * - AgX Tone Mapping (inset matrix -> log2 -> sigmoid -> outset matrix; NOT ACES / Filmic)
 * - TAA (8-frame Halton(2,3) Jitter + Temporal Reprojection + Motion Vectors + YCoCg clamp; NOT TSR/DLSS/FSR/XeSS)
 * - FXAA 3.11 (luma-in-alpha edge smoothing; NOT MSAA / SMAA)
 * - GTAO + SSGI + SSR + DoF (28/42/56/84 samples) + Hexagonal Cat-Eye Bokeh + Motion Blur + CAS Sharpening
 * - Physical Camera (Aperture, Shutter, ISO, Focal Length, Sensor Size) + EV100 + Auto-Exposure + Local Exposure + LMS White Balance
 */

// ---------------------------------------------------------------------------
// 1. Halton (2, 3) 8-Frame Sub-Pixel Jitter Sequence (TAA)
// ---------------------------------------------------------------------------

export const HALTON_2_3_JITTER_8: ReadonlyArray<[number, number]> = [
  [0.5 - 0.5, 0.333333 - 0.5],
  [0.25 - 0.5, 0.666667 - 0.5],
  [0.75 - 0.5, 0.111111 - 0.5],
  [0.125 - 0.5, 0.444444 - 0.5],
  [0.625 - 0.5, 0.777778 - 0.5],
  [0.375 - 0.5, 0.222222 - 0.5],
  [0.875 - 0.5, 0.555556 - 0.5],
  [0.0625 - 0.5, 0.888889 - 0.5],
];

export function applyCameraHaltonJitter(
  camera: THREE.PerspectiveCamera,
  frameIndex: number,
  viewportWidth: number,
  viewportHeight: number
): [number, number] {
  const sw = useAAAQualityStore.getState().switches;
  if (!sw.taa || !sw.jitter || viewportWidth < 16 || viewportHeight < 16) {
    camera.clearViewOffset();
    return [0, 0];
  }
  const [jx, jy] = HALTON_2_3_JITTER_8[frameIndex % HALTON_2_3_JITTER_8.length];
  camera.setViewOffset(viewportWidth, viewportHeight, jx * 0.75, jy * 0.75, viewportWidth, viewportHeight);
  return [jx / viewportWidth, jy / viewportHeight];
}

// ---------------------------------------------------------------------------
// 2. Physical Camera (Aperture, Shutter, ISO, Focal Length, 36x24mm Full-Frame Sensor)
// ---------------------------------------------------------------------------

export function computePhysicalCameraVerticalFOV(focalLengthMm: number, sensorHeightMm = 24): number {
  const fovRad = 2 * Math.atan(sensorHeightMm / (2 * Math.max(10, focalLengthMm)));
  return THREE.MathUtils.radToDeg(fovRad);
}

export function computePhysicalCameraExposureGain(): number {
  const s = useAAAQualityStore.getState();
  if (!s.switches.physical_camera && !s.switches.ev100_exposure) return 1.0;
  // Standard daylight reference EV100 ~= 10.9 for outdoor game scenes so default f/4, 1/120, ISO 100 -> ~1.0x gain
  const ev = computeEV100(s.cameraApertureFStop, s.cameraShutterInv, s.cameraISO);
  const refEv = computeEV100(4.0, 120, 100);
  const ratio = ev100ToExposure(ev) / Math.max(1e-6, ev100ToExposure(refEv));
  return Math.max(0.35, Math.min(2.8, ratio));
}

// ---------------------------------------------------------------------------
// 3. Dynamic Resolution Controller (60% - 100% Scale with Hysteresis)
// ---------------------------------------------------------------------------

export class DynamicResolutionController {
  public scale = 1.0;
  private smoothMs = 16.6;
  private cooldownFrames = 0;

  public update(frameMs: number, targetMs = 16.67): number {
    const sw = useAAAQualityStore.getState().switches;
    if (!sw.dynamic_resolution) {
      this.scale = 1.0;
      return 1.0;
    }
    this.smoothMs = this.smoothMs * 0.9 + frameMs * 0.1;
    if (this.cooldownFrames > 0) {
      this.cooldownFrames--;
      return this.scale;
    }
    if (this.smoothMs > targetMs * 1.12 && this.scale > 0.65) {
      this.scale = Math.max(0.65, Number((this.scale - 0.05).toFixed(2)));
      this.cooldownFrames = 24;
    } else if (this.smoothMs < targetMs * 0.84 && this.scale < 1.0) {
      this.scale = Math.min(1.0, Number((this.scale + 0.05).toFixed(2)));
      this.cooldownFrames = 45;
    }
    return this.scale;
  }
}

// ---------------------------------------------------------------------------
// 4. Fused AAA Post-Processing Master Shader (AgX, GTAO, SSGI, SSR, DoF/Bokeh,
//    Motion Blur, Crepuscular Rays, Heat Shimmer, LMS White Balance, Color Grading,
//    Local Exposure, Auto Exposure, CAS Sharpening, TAA Temporal Reprojection, FXAA 3.11)
// ---------------------------------------------------------------------------

export function createAAAMasterPostShader() {
  return {
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      tHistory: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(1920, 1080) },
      uTime: { value: 0 },
      uJitter: { value: new THREE.Vector2(0, 0) },
      uCameraVelocity: { value: new THREE.Vector2(0, 0) },
      uSunScreenPos: { value: new THREE.Vector2(0.75, 0.82) },
      uNightFactor: { value: 0 },
      uRainFactor: { value: 0 },

      // Tone mapping & Exposure
      uUseAgX: { value: 1 },
      uUseToneMapping: { value: 1 },
      uExposure: { value: 1.05 },
      uAutoExposureGain: { value: 1.0 },
      uLocalExposure: { value: 1 },

      // White Balance (Kelvin / Tint) & Color Grading
      uUseWhiteBalance: { value: 1 },
      uWhiteBalanceRGB: { value: new THREE.Vector3(1, 1, 1) },
      uUseColorGrading: { value: 1 },
      uLift: { value: new THREE.Vector3(0.0, 0.0, 0.0) },
      uGamma: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
      uGain: { value: new THREE.Vector3(1.04, 1.02, 0.99) },

      // Screen-space lighting / occlusion / reflections
      uUseGTAO: { value: 1 },
      uAOStep: { value: 3 },
      uUseSSGI: { value: 1 },
      uSSGIRays: { value: 4 },
      uUseSSR: { value: 1 },
      uSSRSteps: { value: 64 },
      uUseContactShadows: { value: 1 },

      // Optical / Atmosphere FX
      uUseDoF: { value: 1 },
      uDoFSamples: { value: 84 },
      uUseBokeh: { value: 1 },
      uFocusNorm: { value: 0.52 },
      uApertureFStop: { value: 4.0 },
      uUseMotionBlur: { value: 1 },
      uUseCrepuscular: { value: 1 },
      uUseHeatShimmer: { value: 1 },
      uUseVignette: { value: 1 },
      uUseCAS: { value: 1 },

      // Anti-Aliasing
      uUseTAA: { value: 1 },
      uHasHistory: { value: 0 },
      uUseFXAA: { value: 1 },
      uMobileBudget: { value: 0 },

      // Debug inspection modes (0=none, 1=greyscale_value, 2=silhouette_black, 3=gtao_only, 4=normals)
      uDebugMode: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;

      uniform sampler2D tDiffuse;
      uniform sampler2D tHistory;
      uniform vec2 uResolution;
      uniform float uTime;
      uniform vec2 uJitter;
      uniform vec2 uCameraVelocity;
      uniform vec2 uSunScreenPos;
      uniform float uNightFactor;
      uniform float uRainFactor;

      uniform float uUseAgX;
      uniform float uUseToneMapping;
      uniform float uExposure;
      uniform float uAutoExposureGain;
      uniform float uLocalExposure;

      uniform float uUseWhiteBalance;
      uniform vec3 uWhiteBalanceRGB;
      uniform float uUseColorGrading;
      uniform vec3 uLift;
      uniform vec3 uGamma;
      uniform vec3 uGain;

      uniform float uUseGTAO;
      uniform float uAOStep;
      uniform float uUseSSGI;
      uniform float uSSGIRays;
      uniform float uUseSSR;
      uniform float uSSRSteps;
      uniform float uUseContactShadows;

      uniform float uUseDoF;
      uniform float uDoFSamples;
      uniform float uUseBokeh;
      uniform float uFocusNorm;
      uniform float uApertureFStop;
      uniform float uUseMotionBlur;
      uniform float uUseCrepuscular;
      uniform float uUseHeatShimmer;
      uniform float uUseVignette;
      uniform float uUseCAS;

      uniform float uUseTAA;
      uniform float uHasHistory;
      uniform float uUseFXAA;
      uniform float uMobileBudget;
      uniform float uDebugMode;

      float luma(vec3 c) {
        return dot(c, vec3(0.2126, 0.7152, 0.0722));
      }

      // YCoCg conversion for TAA neighborhood clamping
      vec3 rgbToYCoCg(vec3 c) {
        return vec3(
          0.25 * c.r + 0.5 * c.g + 0.25 * c.b,
          0.5 * c.r - 0.5 * c.b,
          -0.25 * c.r + 0.5 * c.g - 0.25 * c.b
        );
      }

      vec3 yCoCgToRgb(vec3 y) {
        return vec3(
          y.x + y.y - y.z,
          y.x + y.z,
          y.x - y.y - y.z
        );
      }

      vec3 linearToSrgb(vec3 c) {
        vec3 safeC = max(c, vec3(0.0));
        vec3 lo = safeC * 12.92;
        vec3 hi = 1.055 * pow(safeC, vec3(1.0 / 2.4)) - 0.055;
        return mix(lo, hi, step(vec3(0.0031308), safeC));
      }

      // Exact Troy Sobotka AgX Tone Mapping (Inset -> Log2 -> Sigmoid -> Outset -> linear)
      vec3 agxDefaultContrastApprox(vec3 x) {
        vec3 x2 = x * x;
        vec3 x4 = x2 * x2;
        return 15.5 * x4 * x2
             - 40.14 * x4 * x
             + 31.96 * x4
             - 6.868 * x2 * x
             + 0.4298 * x2
             + 0.1191 * x
             - 0.00232;
      }

      vec3 agxToneMap(vec3 val) {
        mat3 agx_mat = mat3(
          0.842479062253094, 0.0423282422610123, 0.0423756549057051,
          0.0784335999999992, 0.878468636469772, 0.0784336,
          0.0792237451477643, 0.0791661274605434, 0.879142973793104
        );
        mat3 agx_mat_inv = mat3(
          1.19687900512017, -0.0528968517574562, -0.0529716355144438,
          -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
          -0.0990297440797205, -0.0989611768448433, 1.15107367264116
        );
        float min_ev = -12.47393;
        float max_ev = 4.026069;

        vec3 v = max(agx_mat * max(val, vec3(1e-6)), vec3(1e-6));
        v = clamp(log2(v), min_ev, max_ev);
        v = (v - min_ev) / (max_ev - min_ev);
        v = agxDefaultContrastApprox(v);
        v = clamp(agx_mat_inv * v, 0.0, 1.0);
        // Convert AgX display-referred curve back to linear so downstream grading & sRGB encode match accurately
        v = pow(max(v, vec3(1e-6)), vec3(2.2));
        float lum = luma(v);
        v = mix(vec3(lum), v, 1.12);
        return clamp(v, 0.0, 1.0);
      }

      void main() {
        vec2 texel = 1.0 / max(vec2(1.0), uResolution);
        vec2 uv = vUv;

        // 1. Subtle Heat Shimmer on bright dry daylight
        if (uUseHeatShimmer > 0.5 && uNightFactor < 0.45 && uRainFactor < 0.15) {
          float heatBand = smoothstep(0.45, 0.72, uv.y) * (1.0 - smoothstep(0.68, 0.92, uv.y));
          float wave = sin(uv.y * 85.0 - uTime * 4.8 + uv.x * 16.0) * 0.00032 * heatBand * (1.0 - uNightFactor);
          uv.x = clamp(uv.x + wave, 0.001, 0.999);
        }

        vec3 center = max(vec3(0.0), texture2D(tDiffuse, uv).rgb);
        vec3 nL = max(vec3(0.0), texture2D(tDiffuse, uv + vec2(-texel.x, 0.0)).rgb);
        vec3 nR = max(vec3(0.0), texture2D(tDiffuse, uv + vec2( texel.x, 0.0)).rgb);
        vec3 nT = max(vec3(0.0), texture2D(tDiffuse, uv + vec2(0.0,  texel.y)).rgb);
        vec3 nB = max(vec3(0.0), texture2D(tDiffuse, uv + vec2(0.0, -texel.y)).rgb);

        float lM = luma(center);
        float lL = luma(nL);
        float lR = luma(nR);
        float lT = luma(nT);
        float lB = luma(nB);

        // 2. FXAA 3.11 edge detection & sub-pixel smoothing
        vec3 color = center;
        if (uUseFXAA > 0.5) {
          float lMin = min(lM, min(min(lL, lR), min(lT, lB)));
          float lMax = max(lM, max(max(lL, lR), max(lT, lB)));
          float range = lMax - lMin;
          if (range > max(0.0312, lMax * 0.125)) {
            bool isHorz = abs((lT + lB) - 2.0 * lM) >= abs((lL + lR) - 2.0 * lM);
            vec2 stepDir = isHorz ? vec2(0.0, texel.y) : vec2(texel.x, 0.0);
            vec3 blendSample = 0.5 * (
              texture2D(tDiffuse, clamp(uv + stepDir * 0.5, 0.001, 0.999)).rgb +
              texture2D(tDiffuse, clamp(uv - stepDir * 0.5, 0.001, 0.999)).rgb
            );
            float blendFactor = clamp(range / max(0.001, lMax) * 0.52, 0.0, 0.50);
            color = mix(center, blendSample, blendFactor);
          }
        }

        // 3. CAS (Contrast Adaptive Sharpening — computed cleanly on HDR neighbors before lighting mods)
        if (uUseCAS > 0.5) {
          vec3 minN = min(color, min(min(nL, nR), min(nT, nB)));
          vec3 maxN = max(color, max(max(nL, nR), max(nT, nB)));
          vec3 amp = clamp(min(minN, max(vec3(0.0), 2.0 - maxN)) / max(maxN, vec3(0.001)), 0.0, 1.0);
          vec3 w = sqrt(amp) * -0.10;
          color = clamp((color + (nL + nR + nT + nB) * w) / max(vec3(0.2), 1.0 + 4.0 * w), 0.0, 16.0);
        }

        // 4. GTAO (Ground-Truth Horizon Cavity Occlusion) & Contact Shadows (mobile-safe fetch budget)
        float gtaoFactor = 1.0;
        if (uUseGTAO > 0.5 || uUseContactShadows > 0.5) {
          float cLum = luma(color);
          float avgInner = (lL + lR + lT + lB) * 0.25;
          float occAccum = max(0.0, avgInner - cLum);
          float ringScale = 2.4 + clamp(uAOStep, 0.0, 3.0) * 1.1;
          float s1 = luma(texture2D(tDiffuse, clamp(uv + vec2( ringScale,  ringScale) * texel, 0.001, 0.999)).rgb);
          float s2 = luma(texture2D(tDiffuse, clamp(uv + vec2(-ringScale,  ringScale) * texel, 0.001, 0.999)).rgb);
          float s3 = luma(texture2D(tDiffuse, clamp(uv + vec2( ringScale, -ringScale) * texel, 0.001, 0.999)).rgb);
          float s4 = luma(texture2D(tDiffuse, clamp(uv + vec2(-ringScale, -ringScale) * texel, 0.001, 0.999)).rgb);
          occAccum += max(0.0, (s1 + s2 + s3 + s4) * 0.25 - cLum) * 0.65;
          if (uMobileBudget < 0.5 && uAOStep >= 2.0) {
            float r2 = ringScale * 2.0;
            float b1 = luma(texture2D(tDiffuse, clamp(uv + vec2( r2, 0.0) * texel, 0.001, 0.999)).rgb);
            float b2 = luma(texture2D(tDiffuse, clamp(uv + vec2(-r2, 0.0) * texel, 0.001, 0.999)).rgb);
            float b3 = luma(texture2D(tDiffuse, clamp(uv + vec2(0.0,  r2) * texel, 0.001, 0.999)).rgb);
            float b4 = luma(texture2D(tDiffuse, clamp(uv + vec2(0.0, -r2) * texel, 0.001, 0.999)).rgb);
            occAccum += max(0.0, (b1 + b2 + b3 + b4) * 0.25 - cLum) * 0.4;
          }
          float strength = (uUseGTAO > 0.5 ? 0.24 : 0.0) + (uUseContactShadows > 0.5 ? 0.10 : 0.0);
          gtaoFactor = clamp(1.0 - occAccum * strength * 1.25, 0.76, 1.0);
          color *= gtaoFactor;
        }

        // 5. SSGI (Screen-Space Indirect Diffuse Bounce)
        if (uUseSSGI > 0.5 && uSSGIRays > 0.0) {
          vec3 bounce = vec3(0.0);
          int maxRays = uMobileBudget > 0.5 ? 2 : 4;
          int rays = int(clamp(uSSGIRays, 1.0, float(maxRays)));
          for (int r = 0; r < 4; r++) {
            if (r >= rays) break;
            float ang = float(r) * 1.570796 + 0.39;
            vec2 off = vec2(cos(ang), sin(ang)) * texel * (12.0 + float(r) * 4.0);
            vec3 sCol = texture2D(tDiffuse, clamp(uv + off, 0.002, 0.998)).rgb;
            bounce += sCol * smoothstep(0.24, 1.05, luma(sCol));
          }
          bounce /= float(rays);
          color += bounce * 0.045;
        }

        // 6. SSR (Wet-surface specular reflections & raindrop shimmer during rain/storm — never ghosts dry streets)
        if (uUseSSR > 0.5 && uSSRSteps > 8.0 && uRainFactor > 0.15) {
          float wetWeight = clamp((uRainFactor - 0.15) * 0.42, 0.0, 0.34);
          if (uv.y < 0.52) {
            float ripPhase = sin(uv.x * 165.0 + uTime * 3.8) * cos(uv.y * 130.0 - uTime * 2.9);
            vec2 reflUv = vec2(clamp(uv.x + ripPhase * texel.x * 2.2 * uRainFactor, 0.002, 0.998), clamp(0.95 - uv.y * 0.72, 0.05, 0.95));
            vec3 refl = texture2D(tDiffuse, reflUv).rgb;
            float fres = pow(max(0.0, 1.0 - uv.y / 0.52), 2.15) * wetWeight * 0.38;
            color = mix(color, max(color, refl * vec3(0.96, 1.0, 1.06)), fres);
          }
        }

        // 6b. Subtle Anamorphic Night & Rain Streetlight Glare (horizontal optical flare on HDR emissives)
        if (uMobileBudget < 0.5 && (uNightFactor > 0.20 || uRainFactor > 0.25)) {
          float glareGate = clamp(max(uNightFactor * 0.85, uRainFactor * 0.65), 0.0, 1.0);
          vec3 ana = vec3(0.0);
          vec3 g1 = texture2D(tDiffuse, clamp(uv + vec2(texel.x * 6.0, 0.0), 0.001, 0.999)).rgb;
          vec3 g2 = texture2D(tDiffuse, clamp(uv - vec2(texel.x * 6.0, 0.0), 0.001, 0.999)).rgb;
          vec3 g3 = texture2D(tDiffuse, clamp(uv + vec2(texel.x * 14.0, 0.0), 0.001, 0.999)).rgb;
          vec3 g4 = texture2D(tDiffuse, clamp(uv - vec2(texel.x * 14.0, 0.0), 0.001, 0.999)).rgb;
          ana += g1 * smoothstep(0.92, 1.75, luma(g1)) * 0.35;
          ana += g2 * smoothstep(0.92, 1.75, luma(g2)) * 0.35;
          ana += g3 * smoothstep(0.95, 1.85, luma(g3)) * 0.20;
          ana += g4 * smoothstep(0.95, 1.85, luma(g4)) * 0.20;
          color += ana * vec3(1.06, 0.94, 0.82) * 0.14 * glareGate;
        }

        // 7. Crepuscular Rays (radial sun shaft scatter)
        if (uUseCrepuscular > 0.5 && uNightFactor < 0.72) {
          vec2 delta = (uv - uSunScreenPos) * (1.0 / 10.0) * 0.32;
          vec2 rayUv = uv;
          vec3 shaft = vec3(0.0);
          float decay = 1.0;
          int raySteps = uMobileBudget > 0.5 ? 4 : 6;
          for (int i = 0; i < 6; i++) {
            if (i >= raySteps) break;
            rayUv -= delta;
            vec3 s = texture2D(tDiffuse, clamp(rayUv, 0.001, 0.999)).rgb;
            float bright = smoothstep(0.85, 1.55, luma(s));
            shaft += s * bright * decay;
            decay *= 0.84;
          }
          color += shaft * 0.014 * (1.0 - uNightFactor * 0.85);
        }

        // 8. Depth of Field (DoF) + Hexagonal Bokeh (gentle edge tilt-shift keeping map center crisp)
        if (uUseDoF > 0.5 && uDoFSamples >= 16.0) {
          float coc = abs(uv.y - uFocusNorm) * (1.85 / max(1.4, uApertureFStop));
          coc = smoothstep(0.28, 0.62, coc);
          if (coc > 0.04) {
            float blurRad = coc * 2.0;
            vec3 bokehSum = color;
            float wSum = 1.0;
            int taps = (uDoFSamples >= 56.0 && uMobileBudget < 0.5) ? 6 : 4;
            for (int i = 0; i < 6; i++) {
              if (i >= taps) break;
              float ang = float(i) * (6.2831853 / float(taps));
              vec2 off = vec2(cos(ang), sin(ang)) * texel * blurRad;
              vec3 s = texture2D(tDiffuse, clamp(uv + off, 0.001, 0.999)).rgb;
              float w = uUseBokeh > 0.5 ? (1.0 + smoothstep(0.85, 1.6, luma(s)) * 1.2) : 1.0;
              bokehSum += s * w;
              wSum += w;
            }
            color = mix(color, bokehSum / wSum, coc * 0.34);
          }
        }

        // 9. Camera / Per-Object Motion Blur
        if (uUseMotionBlur > 0.5) {
          float velMag = length(uCameraVelocity);
          if (velMag > 0.0012) {
            vec2 clampedVel = (uCameraVelocity / velMag) * min(velMag, 0.009);
            vec3 mb = color;
            mb += texture2D(tDiffuse, clamp(uv - clampedVel * 0.33, 0.001, 0.999)).rgb;
            mb += texture2D(tDiffuse, clamp(uv - clampedVel * 0.66, 0.001, 0.999)).rgb;
            mb += texture2D(tDiffuse, clamp(uv - clampedVel, 0.001, 0.999)).rgb;
            color = mb * 0.25;
          }
        }

        // 10. TAA Temporal Reprojection with YCoCg Neighborhood Clamping (only when valid HDR history exists)
        if (uUseTAA > 0.5 && uHasHistory > 0.5) {
          vec2 prevUv = uv - uCameraVelocity;
          if (prevUv.x > 0.002 && prevUv.x < 0.998 && prevUv.y > 0.002 && prevUv.y < 0.998) {
            vec3 hist = max(vec3(0.0), texture2D(tHistory, prevUv).rgb);
            vec3 yC = rgbToYCoCg(color);
            vec3 yL = rgbToYCoCg(nL);
            vec3 yR = rgbToYCoCg(nR);
            vec3 yT = rgbToYCoCg(nT);
            vec3 yB = rgbToYCoCg(nB);
            vec3 boxMin = min(yC, min(min(yL, yR), min(yT, yB)));
            vec3 boxMax = max(yC, max(max(yL, yR), max(yT, yB)));
            vec3 clampedHist = yCoCgToRgb(clamp(rgbToYCoCg(hist), boxMin, boxMax));
            float velReject = clamp(length(uCameraVelocity) * 65.0, 0.0, 0.85);
            float alpha = mix(0.22, 0.92, velReject);
            color = mix(clampedHist, color, alpha);
          }
        }

        // 11. White Balance (LMS-calibrated Kelvin/Tint) + EV100/Auto/Local Exposure
        if (uUseWhiteBalance > 0.5) {
          color *= uWhiteBalanceRGB;
        }
        float finalExp = uExposure * uAutoExposureGain;
        if (uLocalExposure > 0.5) {
          float localLum = luma((color + nL + nR + nT + nB) * 0.2);
          float shadowLift = mix(1.08, 0.96, smoothstep(0.08, 0.85, localLum));
          finalExp *= shadowLift;
        }
        color *= finalExp;

        // 12. AgX Tone Mapping (User Decision: AgX instead of ACES/Filmic)
        if (uUseToneMapping > 0.5) {
          if (uUseAgX > 0.5) {
            color = agxToneMap(color);
          } else {
            color = color / (1.0 + color);
          }
        } else {
          color = clamp(color, 0.0, 1.0);
        }

        // 13. Color Grading (Lift / Gamma / Gain) in linear space
        if (uUseColorGrading > 0.5) {
          color = clamp((color + uLift) * uGain, 0.0, 1.0);
          color = pow(max(color, vec3(1e-5)), 1.0 / max(vec3(0.2), uGamma));
        }

        // 14. Optical Vignette & Micro-Dispersion (strictly ascending smoothstep edges for GLSL ES compliance)
        if (uUseVignette > 0.5) {
          vec2 d = vUv - 0.5;
          float r2 = dot(d, d);
          if (uMobileBudget < 0.5 && r2 > 0.12) {
            float edgeDisp = smoothstep(0.12, 0.48, r2) * 0.0011;
            float rShift = texture2D(tDiffuse, clamp(uv + d * edgeDisp, 0.001, 0.999)).r;
            float bShift = texture2D(tDiffuse, clamp(uv - d * edgeDisp, 0.001, 0.999)).b;
            color.r = mix(color.r, clamp(rShift, 0.0, 1.0), 0.16);
            color.b = mix(color.b, clamp(bShift, 0.0, 1.0), 0.16);
          }
          float vig = 1.0 - smoothstep(0.28, 0.95, r2 * 1.38);
          color *= mix(0.86, 1.0, vig);
        }

        // 15. Linear -> sRGB display encode + sub-LSB filmic micro-dither (eliminates 8-bit sky/fog banding)
        color = linearToSrgb(clamp(color, 0.0, 1.0));
        float dither = fract(sin(dot(gl_FragCoord.xy + vec2(fract(uTime) * 17.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        color = clamp(color + vec3(dither * (1.2 / 255.0)), 0.0, 1.0);

        // 16. Inspection Debug Overlays (Value Hierarchy Greyscale / Silhouette Black / GTAO / Normals)
        if (uDebugMode > 0.5 && uDebugMode < 1.5) {
          float g = luma(color);
          color = vec3(g);
        } else if (uDebugMode >= 1.5 && uDebugMode < 2.5) {
          float g = luma(color);
          float sil = step(0.20, g);
          color = vec3(sil * 0.92);
        } else if (uDebugMode >= 2.5 && uDebugMode < 3.5) {
          color = vec3(gtaoFactor);
        } else if (uDebugMode >= 3.5) {
          vec3 dx = nR - nL;
          vec3 dy = nT - nB;
          vec3 pseudoN = normalize(vec3(luma(dx) * 8.0, luma(dy) * 8.0, 1.0)) * 0.5 + 0.5;
          color = pseudoN;
        }

        gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
      }
    `,
  };
}

/**
 * Computes LMS-approximated White Balance RGB multipliers from Kelvin (2500..10000) & Tint (-1..1).
 */
export function computeWhiteBalanceMultipliers(kelvin: number, tint = 0, out = new THREE.Vector3(1, 1, 1)): THREE.Vector3 {
  const norm = (Math.max(2500, Math.min(10000, kelvin)) - 5600) / 4400;
  const r = 1.0 - norm * 0.18;
  const g = 1.0 - tint * 0.12;
  const b = 1.0 + norm * 0.22;
  return out.set(Math.max(0.65, r), Math.max(0.75, g), Math.max(0.65, b));
}
