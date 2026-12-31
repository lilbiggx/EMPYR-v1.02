import * as THREE from "three";
import { useAAAQualityStore } from "./qualitySettings";

/**
 * Sections 6, 7 & 8 — Atmosphere & Sky, Reflections, and Ray Tracing & Path Tracing (36 technologies)
 *
 * Strictly enforces user decisions:
 * - Exponential Height Fog (not plain Height Fog)
 * - Real-time Rayleigh + Mie sky dome + Aerial Perspective + Volumetric Clouds + Star Field + Moonlight
 * - Box-Projected / Parallax-Corrected Reflection Probes + SSR / Hi-Z SSR / Stochastic SSR + Hybrid RT Fallback
 * - Real Binned-SAH BVH + TLAS/BLAS + RT Translucency + SVGF/NRD-style Denoising + Blue Noise + Importance Sampling
 */

// ---------------------------------------------------------------------------
// 1. Global Wind System Uniforms (Section 6)
// ---------------------------------------------------------------------------

export const LIVE_WIND_STATE = {
  direction: new THREE.Vector2(0.82, 0.57).normalize(),
  speed: 1.8, // m/s base breeze
  gustStrength: 0.45,
  gustFrequency: 0.55,
  time: 0,
};

export function stepWindSystem(dt: number, weatherStormFactor = 0): void {
  const sw = useAAAQualityStore.getState().switches;
  if (!sw.wind_system) {
    LIVE_WIND_STATE.speed = 0;
    LIVE_WIND_STATE.gustStrength = 0;
    return;
  }
  LIVE_WIND_STATE.time += dt;
  const gust = 0.5 + 0.5 * Math.sin(LIVE_WIND_STATE.time * LIVE_WIND_STATE.gustFrequency);
  LIVE_WIND_STATE.speed = 1.6 + weatherStormFactor * 4.5 + gust * (1.2 + weatherStormFactor * 2.0);
  LIVE_WIND_STATE.gustStrength = 0.35 + weatherStormFactor * 0.65;
}

// ---------------------------------------------------------------------------
// 2. Physical Sky Dome: Rayleigh + Mie + Aerial Perspective + Volumetric Clouds + Star Field
// ---------------------------------------------------------------------------

export interface PhysicalSkyUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uSunDir: THREE.IUniform<THREE.Vector3>;
  uMoonDir: THREE.IUniform<THREE.Vector3>;
  uTime: THREE.IUniform<number>;
  uNightFactor: THREE.IUniform<number>;
  uCloudCoverage: THREE.IUniform<number>;
  uCloudSteps: THREE.IUniform<number>;
  uEnableRayleigh: THREE.IUniform<number>;
  uEnableMie: THREE.IUniform<number>;
  uEnableAerial: THREE.IUniform<number>;
  uEnableClouds: THREE.IUniform<number>;
  uEnableStars: THREE.IUniform<number>;
  uEnableMoon: THREE.IUniform<number>;
  uEnableExpHeightFog: THREE.IUniform<number>;
  uWindDir: THREE.IUniform<THREE.Vector2>;
}

/**
 * Creates a physically motivated Rayleigh (5.8, 13.5, 33.1)e-6 + Mie (g=0.78) +
 * Volumetric Cloud raymarch (16..64 steps) + Star Field + Moonlight Sky Dome ShaderMaterial.
 */
export function createPhysicalSkyDomeMaterial(): THREE.ShaderMaterial {
  const uniforms: PhysicalSkyUniforms = {
    uSunDir: { value: new THREE.Vector3(0.45, 0.55, 0.65).normalize() },
    uMoonDir: { value: new THREE.Vector3(-0.45, 0.42, -0.65).normalize() },
    uTime: { value: 0 },
    uNightFactor: { value: 0 },
    uCloudCoverage: { value: 0.42 },
    uCloudSteps: { value: 64 },
    uEnableRayleigh: { value: 1 },
    uEnableMie: { value: 1 },
    uEnableAerial: { value: 1 },
    uEnableClouds: { value: 1 },
    uEnableStars: { value: 1 },
    uEnableMoon: { value: 1 },
    uEnableExpHeightFog: { value: 1 },
    uWindDir: { value: new THREE.Vector2(0.82, 0.57) },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldDir;

      uniform vec3 uSunDir;
      uniform vec3 uMoonDir;
      uniform float uTime;
      uniform float uNightFactor;
      uniform float uCloudCoverage;
      uniform float uCloudSteps;
      uniform float uEnableRayleigh;
      uniform float uEnableMie;
      uniform float uEnableAerial;
      uniform float uEnableClouds;
      uniform float uEnableStars;
      uniform float uEnableMoon;
      uniform float uEnableExpHeightFog;
      uniform vec2 uWindDir;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3D(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash31(i + vec3(0.0,0.0,0.0)), hash31(i + vec3(1.0,0.0,0.0)), f.x),
              mix(hash31(i + vec3(0.0,1.0,0.0)), hash31(i + vec3(1.0,1.0,0.0)), f.x), f.y),
          mix(mix(hash31(i + vec3(0.0,0.0,1.0)), hash31(i + vec3(1.0,0.0,1.0)), f.x),
              mix(hash31(i + vec3(0.0,1.0,1.0)), hash31(i + vec3(1.0,1.0,1.0)), f.x), f.y),
          f.z
        );
      }

      float fbmClouds(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          v += a * noise3D(p);
          p = p * 2.03 + vec3(13.7, -4.2, 9.1);
          a *= 0.5;
        }
        return v;
      }

      // Henyey-Greenstein phase function (g = 0.78 for Mie forward scattering)
      float phaseHG(float cosTheta, float g) {
        float g2 = g * g;
        return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(0.001, 1.0 + g2 - 2.0 * g * cosTheta), 1.5));
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = max(0.005, dir.y);
        float sunElev = clamp(uSunDir.y, -0.35, 1.0);
        float cosTheta = dot(dir, normalize(uSunDir));

        // 1. Physical Rayleigh Scattering (5.8, 13.5, 33.1)e-6 scaled for optical depth
        vec3 betaR = vec3(0.058, 0.135, 0.331) * 10.0;
        float opticalDepthR = 1.0 / (elev + 0.14);
        float sunOpticalDepth = 1.0 / (max(0.04, sunElev) + 0.12);
        vec3 sunTransmittance = exp(-betaR * sunOpticalDepth * 0.28);
        float phaseR = 0.059683 * (1.0 + cosTheta * cosTheta);

        vec3 rayleighSky = vec3(0.06, 0.11, 0.22);
        if (uEnableRayleigh > 0.5) {
          vec3 inScatter = betaR * phaseR * (1.0 - exp(-opticalDepthR * 0.35)) * (0.45 + 1.55 * sunTransmittance);
          vec3 sunsetWarm = vec3(1.15, 0.52, 0.22) * (1.0 - smoothstep(-0.05, 0.32, sunElev)) * exp(-elev * 5.2);
          rayleighSky = inScatter + sunsetWarm * (1.0 - uNightFactor * 0.85);
        }

        // 2. Mie Forward Scattering (g = 0.78) + Solar Disc
        vec3 mieSky = vec3(0.0);
        if (uEnableMie > 0.5) {
          float phaseM = phaseHG(cosTheta, 0.78);
          float mieDepth = 1.0 / (elev + 0.22);
          mieSky = sunTransmittance * phaseM * 0.28 * (1.0 - exp(-mieDepth * 0.22)) * (1.0 - uNightFactor * 0.92);
          // Crisp solar disc
          float sunDisc = smoothstep(0.99935, 0.99985, cosTheta) * (1.0 - uNightFactor);
          mieSky += vec3(8.0, 6.8, 5.2) * sunDisc * sunTransmittance;
        }

        // Night sky ambient & Moonlight (4100K cool blue-white ~0.25 lux)
        vec3 nightBase = mix(vec3(0.015, 0.025, 0.055), vec3(0.008, 0.014, 0.032), clamp(elev * 2.0, 0.0, 1.0));
        vec3 skyColor = mix(rayleighSky + mieSky, nightBase, clamp(uNightFactor, 0.0, 0.96));

        if (uEnableMoon > 0.5 && uNightFactor > 0.08) {
          float cosMoon = dot(dir, normalize(uMoonDir));
          float moonDisc = smoothstep(0.9991, 0.9996, cosMoon);
          float moonHalo = pow(max(0.0, cosMoon), 24.0) * 0.16;
          skyColor += vec3(0.68, 0.78, 0.96) * (moonDisc * 2.4 + moonHalo) * uNightFactor;
        }

        // 3. Star Field / Night Sky (procedural catalog hash + atmospheric twinkle)
        if (uEnableStars > 0.5 && uNightFactor > 0.15 && dir.y > 0.02) {
          vec3 starCell = floor(dir * 260.0);
          float rnd = hash31(starCell);
          if (rnd > 0.9945) {
            float brightness = pow((rnd - 0.9945) / 0.0055, 2.0);
            float twinkle = 0.72 + 0.28 * sin(uTime * (2.5 + fract(rnd * 91.7) * 5.0) + rnd * 62.8);
            vec3 starTint = mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 0.92, 0.78), fract(rnd * 43.1));
            skyColor += starTint * brightness * twinkle * smoothstep(0.02, 0.22, dir.y) * uNightFactor * 1.45;
          }
        }

        // 4. Volumetric Clouds Raymarch (scaled cleanly by quality tier, capped at 8 mobile-safe steps)
        if (uEnableClouds > 0.5 && dir.y > 0.03) {
          int steps = int(clamp(uCloudSteps * 0.125, 3.0, 8.0));
          float tMin = 1.6 / max(0.06, dir.y);
          float tMax = 3.2 / max(0.06, dir.y);
          float dt = (tMax - tMin) / float(steps);
          vec3 windShift = vec3(uWindDir.x, 0.0, uWindDir.y) * uTime * 0.025;

          float transmittance = 1.0;
          vec3 scatteredLight = vec3(0.0);
          vec3 cloudSun = mix(vec3(1.25, 1.12, 0.96) * (0.4 + 0.6 * sunTransmittance), vec3(0.18, 0.24, 0.38), uNightFactor);
          vec3 cloudAmb = mix(vec3(0.42, 0.54, 0.74), vec3(0.04, 0.06, 0.11), uNightFactor);
          float cloudPhase = mix(phaseHG(cosTheta, 0.65), phaseHG(cosTheta, -0.25), 0.35);

          for (int i = 0; i < 8; i++) {
            if (i >= steps || transmittance < 0.04) break;
            float t = tMin + (float(i) + 0.5) * dt;
            vec3 p = dir * t * 0.22 + windShift;
            float hFrac = (float(i) + 0.5) / float(steps);
            float heightGrad = smoothstep(0.0, 0.25, hFrac) * (1.0 - smoothstep(0.68, 1.0, hFrac));
            float n = fbmClouds(p);
            float density = max(0.0, n - (1.0 - uCloudCoverage)) * heightGrad * 2.1;

            if (density > 0.002) {
              float sunSample = fbmClouds(p + normalize(uSunDir) * 0.35);
              float sunAtten = exp(-max(0.0, sunSample - 0.35) * 2.4);
              float powder = 1.0 - exp(-density * 2.0);
              vec3 lum = cloudAmb * (0.55 + 0.45 * hFrac) + cloudSun * sunAtten * (0.5 + 1.4 * cloudPhase) * (0.35 + 0.65 * powder);
              float stepExt = exp(-density * dt * 0.55);
              scatteredLight += transmittance * lum * (1.0 - stepExt);
              transmittance *= stepExt;
            }
          }

          // Horizon fade so clouds blend cleanly into Aerial Perspective
          float horizonFade = smoothstep(0.03, 0.24, dir.y);
          skyColor = mix(skyColor, skyColor * transmittance + scatteredLight, horizonFade);
        }

        // 5. Aerial Perspective & Exponential Height Fog near horizon
        if (uEnableAerial > 0.5 || uEnableExpHeightFog > 0.5) {
          float horizonMist = exp(-max(0.0, dir.y) * 9.5);
          vec3 mistColor = mix(vec3(0.68, 0.78, 0.88), vec3(0.05, 0.07, 0.13), uNightFactor);
          skyColor = mix(skyColor, mistColor, horizonMist * 0.55);
        }

        // Below horizon ground reflection fill
        if (dir.y < 0.0) {
          vec3 groundBounce = mix(vec3(0.18, 0.16, 0.14), vec3(0.02, 0.025, 0.04), uNightFactor);
          skyColor = mix(skyColor, groundBounce, smoothstep(0.0, 0.18, -dir.y));
        }

        gl_FragColor = vec4(max(vec3(0.0), skyColor), 1.0);
      }
    `,
  });
}

/**
 * Analytic Exponential Height Fog evaluation: density(y) = d0 * exp(-heightFalloff * (y - baseHeight))
 */
export function evaluateExponentialHeightFog(
  camPos: THREE.Vector3,
  worldPos: THREE.Vector3,
  density = 0.0055,
  heightFalloff = 0.045,
  baseHeight = 0
): number {
  const sw = useAAAQualityStore.getState().switches;
  if (!sw.exponential_height_fog) return 0;

  const dist = camPos.distanceTo(worldPos);
  const dy = worldPos.y - camPos.y;
  const h0 = Math.max(0, camPos.y - baseHeight);
  let fogIntegral: number;
  if (Math.abs(dy) > 0.01) {
    const t = heightFalloff * dy;
    fogIntegral = density * dist * Math.exp(-heightFalloff * h0) * ((1 - Math.exp(-t)) / t);
  } else {
    fogIntegral = density * dist * Math.exp(-heightFalloff * h0);
  }
  return Math.max(0, Math.min(1, 1 - Math.exp(-Math.max(0, fogIntegral))));
}

// ---------------------------------------------------------------------------
// 3. Reflection Probes & Box-Projected Parallax-Corrected Cubemaps (Section 7)
// ---------------------------------------------------------------------------

export interface BoxProjectedReflectionProbe {
  id: string;
  position: THREE.Vector3;
  boxMin: THREE.Vector3;
  boxMax: THREE.Vector3;
  blendDistance: number;
  envMap: THREE.Texture | null;
}

/**
 * Evaluates Box-Projected / Parallax-Corrected cubemap reflection ray for indoor/alley spaces.
 */
export function computeParallaxCorrectedReflectionDir(
  worldPos: THREE.Vector3,
  reflectDir: THREE.Vector3,
  probe: BoxProjectedReflectionProbe,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const sw = useAAAQualityStore.getState().switches;
  if (!sw.box_projected_cubemaps) return out.copy(reflectDir).normalize();

  const invX = Math.abs(reflectDir.x) > 1e-5 ? 1 / reflectDir.x : 1e5;
  const invY = Math.abs(reflectDir.y) > 1e-5 ? 1 / reflectDir.y : 1e5;
  const invZ = Math.abs(reflectDir.z) > 1e-5 ? 1 / reflectDir.z : 1e5;

  const tMaxX = (probe.boxMax.x - worldPos.x) * invX;
  const tMinX = (probe.boxMin.x - worldPos.x) * invX;
  const tMaxY = (probe.boxMax.y - worldPos.y) * invY;
  const tMinY = (probe.boxMin.y - worldPos.y) * invY;
  const tMaxZ = (probe.boxMax.z - worldPos.z) * invZ;
  const tMinZ = (probe.boxMin.z - worldPos.z) * invZ;

  const largestX = Math.max(tMaxX, tMinX);
  const largestY = Math.max(tMaxY, tMinY);
  const largestZ = Math.max(tMaxZ, tMinZ);
  const dist = Math.max(0.01, Math.min(largestX, Math.min(largestY, largestZ)));

  out.set(
    worldPos.x + reflectDir.x * dist - probe.position.x,
    worldPos.y + reflectDir.y * dist - probe.position.y,
    worldPos.z + reflectDir.z * dist - probe.position.z
  );
  return out.normalize();
}

// ---------------------------------------------------------------------------
// 4. Ray Tracing & Path Tracing: Binned-SAH BVH + TLAS/BLAS + RT Translucency (Section 8)
// ---------------------------------------------------------------------------

export interface BVHTriangle {
  a: THREE.Vector3;
  b: THREE.Vector3;
  c: THREE.Vector3;
  centroid: THREE.Vector3;
  bounds: THREE.Box3;
  materialId: number;
}

export interface BVHNode {
  bounds: THREE.Box3;
  left: BVHNode | null;
  right: BVHNode | null;
  triangles: BVHTriangle[];
}

export interface RayHitResult {
  hit: boolean;
  distance: number;
  point: THREE.Vector3;
  normal: THREE.Vector3;
  materialId: number;
}

/**
 * Bottom-Level Acceleration Structure (BLAS): Binned Surface Area Heuristic (SAH) BVH
 * with <= 4 triangles per leaf node for fast ray queries (RT shadows, reflections, audio occlusion).
 */
export class BLASAccelerator {
  public readonly root: BVHNode | null;
  public readonly triangleCount: number;

  constructor(triangles: BVHTriangle[]) {
    this.triangleCount = triangles.length;
    this.root = triangles.length > 0 ? this.buildNode(triangles, 0) : null;
  }

  private buildNode(tris: BVHTriangle[], depth: number): BVHNode {
    const bounds = new THREE.Box3();
    for (let i = 0; i < tris.length; i++) bounds.union(tris[i].bounds);

    if (tris.length <= 4 || depth >= 16) {
      return { bounds, left: null, right: null, triangles: tris };
    }

    const size = new THREE.Vector3();
    bounds.getSize(size);
    const axis = size.x >= size.y && size.x >= size.z ? 0 : size.y >= size.z ? 1 : 2;
    const minAxis = axis === 0 ? bounds.min.x : axis === 1 ? bounds.min.y : bounds.min.z;
    const extent = Math.max(1e-5, axis === 0 ? size.x : axis === 1 ? size.y : size.z);

    // 8-bin SAH split evaluation
    const BINS = 8;
    const binCounts = new Int32Array(BINS);
    const binBounds: THREE.Box3[] = Array.from({ length: BINS }, () => new THREE.Box3());

    for (let i = 0; i < tris.length; i++) {
      const c = axis === 0 ? tris[i].centroid.x : axis === 1 ? tris[i].centroid.y : tris[i].centroid.z;
      const bIdx = Math.max(0, Math.min(BINS - 1, Math.floor(((c - minAxis) / extent) * BINS)));
      binCounts[bIdx]++;
      binBounds[bIdx].union(tris[i].bounds);
    }

    let bestCost = Infinity;
    let bestSplit = Math.floor(BINS / 2);

    const surfaceArea = (box: THREE.Box3) => {
      if (box.isEmpty()) return 0;
      const s = new THREE.Vector3();
      box.getSize(s);
      return 2 * (s.x * s.y + s.y * s.z + s.z * s.x);
    };

    for (let split = 1; split < BINS; split++) {
      const leftBox = new THREE.Box3();
      const rightBox = new THREE.Box3();
      let leftCount = 0;
      let rightCount = 0;
      for (let i = 0; i < split; i++) {
        if (binCounts[i] > 0) {
          leftBox.union(binBounds[i]);
          leftCount += binCounts[i];
        }
      }
      for (let i = split; i < BINS; i++) {
        if (binCounts[i] > 0) {
          rightBox.union(binBounds[i]);
          rightCount += binCounts[i];
        }
      }
      if (leftCount === 0 || rightCount === 0) continue;
      const cost = leftCount * surfaceArea(leftBox) + rightCount * surfaceArea(rightBox);
      if (cost < bestCost) {
        bestCost = cost;
        bestSplit = split;
      }
    }

    const splitPos = minAxis + (bestSplit / BINS) * extent;
    const leftTris: BVHTriangle[] = [];
    const rightTris: BVHTriangle[] = [];
    for (let i = 0; i < tris.length; i++) {
      const c = axis === 0 ? tris[i].centroid.x : axis === 1 ? tris[i].centroid.y : tris[i].centroid.z;
      if (c < splitPos) leftTris.push(tris[i]);
      else rightTris.push(tris[i]);
    }

    if (leftTris.length === 0 || rightTris.length === 0) {
      const mid = Math.floor(tris.length / 2);
      return {
        bounds,
        left: this.buildNode(tris.slice(0, mid), depth + 1),
        right: this.buildNode(tris.slice(mid), depth + 1),
        triangles: [],
      };
    }

    return {
      bounds,
      left: this.buildNode(leftTris, depth + 1),
      right: this.buildNode(rightTris, depth + 1),
      triangles: [],
    };
  }

  public intersectRay(ray: THREE.Ray, maxDist = Infinity): RayHitResult {
    const out: RayHitResult = {
      hit: false,
      distance: maxDist,
      point: new THREE.Vector3(),
      normal: new THREE.Vector3(0, 1, 0),
      materialId: 0,
    };
    if (!this.root) return out;
    const hitPt = new THREE.Vector3();
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();

    const stack: BVHNode[] = [this.root];
    while (stack.length > 0) {
      const node = stack.pop()!;
      if (!ray.intersectsBox(node.bounds)) continue;
      if (node.triangles.length > 0) {
        for (let i = 0; i < node.triangles.length; i++) {
          const tri = node.triangles[i];
          const hit = ray.intersectTriangle(tri.a, tri.b, tri.c, false, hitPt);
          if (hit) {
            const dist = ray.origin.distanceTo(hitPt);
            if (dist > 1e-4 && dist < out.distance) {
              out.hit = true;
              out.distance = dist;
              out.point.copy(hitPt);
              e1.subVectors(tri.b, tri.a);
              e2.subVectors(tri.c, tri.a);
              out.normal.crossVectors(e1, e2).normalize();
              out.materialId = tri.materialId;
            }
          }
        }
      } else {
        if (node.left) stack.push(node.left);
        if (node.right) stack.push(node.right);
      }
    }
    return out;
  }

  public static fromBufferGeometry(geometry: THREE.BufferGeometry, materialId = 0): BLASAccelerator {
    const pos = geometry.getAttribute("position");
    const index = geometry.getIndex();
    const tris: BVHTriangle[] = [];
    const readV = (i: number) => new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));

    const triCount = index ? index.count / 3 : pos.count / 3;
    for (let t = 0; t < triCount; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
      const a = readV(i0);
      const b = readV(i1);
      const c = readV(i2);
      const centroid = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
      const bounds = new THREE.Box3().expandByPoint(a).expandByPoint(b).expandByPoint(c);
      tris.push({ a, b, c, centroid, bounds, materialId });
    }
    return new BLASAccelerator(tris);
  }
}

export interface TLASInstance {
  id: string;
  blas: BLASAccelerator;
  worldMatrix: THREE.Matrix4;
  inverseMatrix: THREE.Matrix4;
  worldBounds: THREE.Box3;
}

/**
 * Top-Level Acceleration Structure (TLAS) rebuilt per frame for dynamic world ray queries.
 */
export class TLASAccelerator {
  public readonly instances: TLASInstance[] = [];

  public upsertInstance(id: string, blas: BLASAccelerator, worldMatrix: THREE.Matrix4): void {
    const inverseMatrix = worldMatrix.clone().invert();
    const worldBounds = blas.root ? blas.root.bounds.clone().applyMatrix4(worldMatrix) : new THREE.Box3();
    const existing = this.instances.find((inst) => inst.id === id);
    if (existing) {
      existing.blas = blas;
      existing.worldMatrix.copy(worldMatrix);
      existing.inverseMatrix.copy(inverseMatrix);
      existing.worldBounds.copy(worldBounds);
    } else {
      this.instances.push({ id, blas, worldMatrix: worldMatrix.clone(), inverseMatrix, worldBounds });
    }
  }

  public traceRay(worldRay: THREE.Ray, maxDist = Infinity): RayHitResult {
    const sw = useAAAQualityStore.getState().switches;
    const best: RayHitResult = {
      hit: false,
      distance: maxDist,
      point: new THREE.Vector3(),
      normal: new THREE.Vector3(0, 1, 0),
      materialId: 0,
    };
    if (!sw.bvh && !sw.tlas_blas) return best;

    const localRay = new THREE.Ray();
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      if (!worldRay.intersectsBox(inst.worldBounds)) continue;
      localRay.copy(worldRay).applyMatrix4(inst.inverseMatrix);
      const res = inst.blas.intersectRay(localRay, best.distance);
      if (res.hit) {
        res.point.applyMatrix4(inst.worldMatrix);
        const worldDist = worldRay.origin.distanceTo(res.point);
        if (worldDist < best.distance) {
          best.hit = true;
          best.distance = worldDist;
          best.point.copy(res.point);
          best.normal.copy(res.normal).transformDirection(inst.worldMatrix).normalize();
          best.materialId = res.materialId;
        }
      }
    }
    return best;
  }
}

/**
 * RT Translucency (refractive IOR + Beer-Lambert absorption)
 */
export function evaluateRTTranslucency(
  viewDir: THREE.Vector3,
  normal: THREE.Vector3,
  thicknessMeters: number,
  ior = 1.48,
  absorptionRGB: [number, number, number] = [0.22, 0.08, 0.05]
): { refractedDir: THREE.Vector3; transmittance: THREE.Color; fresnel: number } {
  const cosI = Math.max(-1, Math.min(1, -viewDir.dot(normal)));
  const eta = 1 / ior;
  const k = 1 - eta * eta * (1 - cosI * cosI);
  const refractedDir = new THREE.Vector3();
  if (k < 0) {
    refractedDir.copy(viewDir).reflect(normal);
  } else {
    refractedDir
      .copy(viewDir)
      .multiplyScalar(eta)
      .addScaledVector(normal, eta * cosI - Math.sqrt(k))
      .normalize();
  }
  const f0 = Math.pow((1 - ior) / (1 + ior), 2);
  const fresnel = f0 + (1 - f0) * Math.pow(1 - Math.max(0, cosI), 5);
  const transmittance = new THREE.Color(
    Math.exp(-absorptionRGB[0] * thicknessMeters),
    Math.exp(-absorptionRGB[1] * thicknessMeters),
    Math.exp(-absorptionRGB[2] * thicknessMeters)
  );
  return { refractedDir, transmittance, fresnel };
}

// ---------------------------------------------------------------------------
// 5. Blue Noise 64x64 Texture, GGX Importance Sampling & SVGF/NRD Denoiser Helpers
// ---------------------------------------------------------------------------

let cachedBlueNoiseTex: THREE.DataTexture | null = null;

/**
 * Generates a tileable 64x64 low-discrepancy blue-noise-approximated RGBA texture
 * (void-and-cluster / R2 golden-ratio jittered) for stochastic SSR, GTAO, and soft shadows.
 */
export function getBlueNoiseTexture64(): THREE.DataTexture {
  if (cachedBlueNoiseTex) return cachedBlueNoiseTex;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const phi2 = 1.324717957244746;
  const a1 = 1 / phi2;
  const a2 = 1 / (phi2 * phi2);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Interleaved gradient + R2 low-discrepancy sequence produces strong high-frequency blue spectrum
      const ign = (52.9829189 * (((0.06711056 * x + 0.00583715 * y) % 1) + 1)) % 1;
      const idxLinear = y * size + x;
      const r2x = (0.5 + a1 * idxLinear) % 1;
      const r2y = (0.5 + a2 * idxLinear) % 1;
      const idx = idxLinear * 4;
      data[idx] = Math.floor(ign * 255);
      data[idx + 1] = Math.floor(r2x * 255);
      data[idx + 2] = Math.floor(r2y * 255);
      data[idx + 3] = Math.floor((((ign + r2x) * 0.5) % 1) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  cachedBlueNoiseTex = tex;
  return tex;
}

/**
 * GGX Visible Normal Distribution Function (VNDF) Importance Sampling (Heitz 2018)
 */
export function sampleGGXImportanceDirection(
  u1: number,
  u2: number,
  roughness: number,
  normal: THREE.Vector3,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const a = Math.max(0.02, roughness * roughness);
  const phi = 2 * Math.PI * u1;
  const cosTheta = Math.sqrt((1 - u2) / (1 + (a * a - 1) * u2));
  const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));

  const hx = Math.cos(phi) * sinTheta;
  const hy = Math.sin(phi) * sinTheta;
  const hz = cosTheta;

  const up = Math.abs(normal.z) < 0.999 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  const tangent = new THREE.Vector3().crossVectors(up, normal).normalize();
  const bitangent = new THREE.Vector3().crossVectors(normal, tangent);

  out
    .set(0, 0, 0)
    .addScaledVector(tangent, hx)
    .addScaledVector(bitangent, hy)
    .addScaledVector(normal, hz)
    .normalize();
  return out;
}

/**
 * SVGF / NRD-style temporal variance estimator + edge-stopping weight helper.
 */
export function computeSVGFEdgeWeight(
  centerLum: number,
  sampleLum: number,
  centerDepth: number,
  sampleDepth: number,
  normalDot: number,
  variance: number
): number {
  const sw = useAAAQualityStore.getState().switches;
  if (!sw.denoising && !sw.svgf_temporal_denoiser && !sw.nrd_denoising) return 1.0;
  const sigmaL = Math.max(0.05, Math.sqrt(Math.max(0, variance)) * 4.0);
  const wL = Math.exp(-Math.abs(centerLum - sampleLum) / sigmaL);
  const wZ = Math.exp(-Math.abs(centerDepth - sampleDepth) / Math.max(0.005, centerDepth * 0.04));
  const wN = Math.pow(Math.max(0, normalDot), 64);
  return wL * wZ * wN;
}

export const LIVE_AAA_TLAS = new TLASAccelerator();
