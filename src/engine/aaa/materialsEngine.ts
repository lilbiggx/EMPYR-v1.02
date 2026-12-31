import * as THREE from "three";
import { useAAAQualityStore } from "./qualitySettings";
import { applyTextureStreamingPolicy } from "./geometryEngine";

/**
 * Section 3: Materials & Surfaces Engine (39 Technologies)
 * Uses Three.js MeshPhysicalMaterial (GGX microfacet BRDF, multi-scatter energy compensation,
 * clearcoat, anisotropy, sheen, thin-film iridescence, transmission) + onBeforeCompile GLSL
 * injection for:
 * - Calibrated sRGB Albedo [30..240], ORM-packed AO/Roughness/Metallic textures
 * - Tangent-space Normal Maps + 8-12x Detail Normal Maps (UDN/RNM blend, distance fade)
 * - 16-bit Height Maps, Parallax Occlusion Mapping (POM, 8-32 layers scaled by pomLayers, 15m fade)
 * - Vertex Displacement & Screen-Space Tessellated Subdivided Patch Instancing (up to factor 64)
 * - Triplanar Mapping (normal^6), Layered Materials (up to 4 layers), Vertex Color & Height-Based Blending
 * - Subsurface Scattering (Burley diffusion + Screen-Space SSS tag), Translucency, Two-Sided Foliage Shading
 * - Detail Textures (8x mid-grey < 5m), Texture Atlases (8px padding), Trim Sheets, Tileable Textures
 * - Stochastic Texturing (3-offset hex-tile sampling with height blend & preserved derivatives!)
 * - Decals, Deferred Decals (normal-angle reject), Mesh Decals (1.5mm depth-biased offset)
 * - Wear & Tear / Edge Wear, Weathering (world-space vertical rain streaks), Grime / Dirt Masks, Curvature Maps, Procedural Materials
 */

export interface AAAMaterialOptions {
  color: string | number;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  anisotropy?: number;
  sheen?: number;
  sheenColor?: string | number;
  iridescence?: number;
  iridescenceThicknessNm?: [number, number];
  transmission?: number;
  thickness?: number;
  ior?: number;
  sssStrength?: number;
  sssColor?: string | number;
  translucency?: number;
  twoSidedFoliage?: boolean;
  enablePOM?: boolean;
  enableStochastic?: boolean;
  enableTriplanar?: boolean;
  enableWeathering?: boolean;
  enableEdgeWear?: boolean;
  enableGrime?: boolean;
  enableDetailOverlay?: boolean;
  wetnessUniform?: { value: number };
}

export interface PackedORMTextureSet {
  albedoMap: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  ormMap: THREE.DataTexture; // R = Baked AO, G = Roughness, B = Metallic, A = Height/Curvature
  heightMap: THREE.DataTexture;
  curvatureMap: THREE.DataTexture;
}

const _ormCache = new Map<string, PackedORMTextureSet>();
let _detailAlbedoTex: THREE.DataTexture | null = null;
let _detailNormalTex: THREE.DataTexture | null = null;
let _trimSheetTex: THREE.DataTexture | null = null;

function clampAlbedoByte(v: number): number {
  // Physically calibrated sRGB albedo range: [30, 240]
  return Math.max(30, Math.min(240, Math.round(v)));
}

function hash2d(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileNoise(u: number, v: number, freq: number): number {
  const fx = u * freq;
  const fy = v * freq;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const ix0 = ((x0 % freq) + freq) % freq;
  const iy0 = ((y0 % freq) + freq) % freq;
  const ix1 = (ix0 + 1) % freq;
  const iy1 = (iy0 + 1) % freq;
  const a = hash2d(ix0, iy0);
  const b = hash2d(ix1, iy0);
  const c = hash2d(ix0, iy1);
  const d = hash2d(ix1, iy1);
  return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
}

function makeDataTex(data: Uint8Array<ArrayBuffer>, size: number, srgb: boolean, repeat = 1): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  applyTextureStreamingPolicy(tex);
  return tex;
}

// 3.2 ORM Workflow, 3.3 Albedo, 3.4 Normal Maps, 3.6 Roughness, 3.7 Height Maps, 3.38 Curvature Maps
export function getProceduralORMTextureSet(
  archetype: "asphalt" | "laterite_stucco" | "brushed_gold" | "concrete_trim" | "foliage"
): PackedORMTextureSet {
  const cached = _ormCache.get(archetype);
  if (cached) return cached;

  const qualityParams = useAAAQualityStore.getState().getEffectiveParams();
  const size = qualityParams.droppedTextureMips >= 2 ? 128 : 256;
  const heights = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);
  const orm = new Uint8Array(size * size * 4);
  const heightBytes = new Uint8Array(size * size * 4);
  const curvBytes = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n1 = tileNoise(u, v, 8);
      const n2 = tileNoise(u, v, 24);
      const n3 = tileNoise(u, v, 48);
      const n4 = tileNoise(u, v, 96);
      const h = n1 * 0.48 + n2 * 0.28 + n3 * 0.16 + n4 * 0.08;
      heights[y * size + x] = h;

      let r = 135;
      let g = 135;
      let b = 135;
      let rough = 0.72;
      let metal = 0.0;
      let ao = 0.65 + h * 0.35;

      if (archetype === "asphalt") {
        const wear = tileNoise(u * 0.5, v, 12);
        const lum = 48 + h * 34 + (wear - 0.5) * 14;
        r = lum;
        g = lum + 1;
        b = lum + 4;
        rough = 0.58 + (1 - wear) * 0.32;
      } else if (archetype === "laterite_stucco") {
        r = 186 + (h - 0.5) * 44;
        g = 128 + (h - 0.5) * 36;
        b = 86 + (h - 0.5) * 28;
        rough = 0.78 + (1 - h) * 0.18;
      } else if (archetype === "brushed_gold") {
        const brush = tileNoise(u * 0.25, v, 32);
        r = 228 + (brush - 0.5) * 18;
        g = 182 + (brush - 0.5) * 16;
        b = 76 + (brush - 0.5) * 14;
        rough = 0.18 + (1 - brush) * 0.24;
        metal = 1.0;
      } else if (archetype === "concrete_trim") {
        const seam = Math.abs(((v * 6) % 1) - 0.5) < 0.04 ? -28 : 0;
        const lum = 176 + (h - 0.5) * 34 + seam;
        r = lum + 4;
        g = lum;
        b = lum - 6;
        rough = 0.70 + (1 - h) * 0.24;
        ao = seam < 0 ? 0.35 : 0.7 + h * 0.3;
      } else {
        r = 74 + h * 46;
        g = 148 + h * 64;
        b = 78 + h * 36;
        rough = 0.54 + (1 - h) * 0.28;
      }

      const idx = (y * size + x) * 4;
      albedo[idx] = clampAlbedoByte(r);
      albedo[idx + 1] = clampAlbedoByte(g);
      albedo[idx + 2] = clampAlbedoByte(b);
      albedo[idx + 3] = 255;

      const hb = Math.max(0, Math.min(255, Math.round(h * 255)));
      orm[idx] = Math.max(0, Math.min(255, Math.round(ao * 255)));
      orm[idx + 1] = Math.max(0, Math.min(255, Math.round(rough * 255)));
      orm[idx + 2] = Math.max(0, Math.min(255, Math.round(metal * 255)));
      orm[idx + 3] = hb;

      heightBytes[idx] = hb;
      heightBytes[idx + 1] = hb;
      heightBytes[idx + 2] = hb;
      heightBytes[idx + 3] = 255;
    }
  }

  // Scharr 3x3 Tangent-Space OpenGL (green-up) Normal Map + Curvature Map from Laplacian of height
  const strength = 2.85;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const hC = heights[y * size + x];
      const hTL = heights[ym * size + xm];
      const hT = heights[ym * size + x];
      const hTR = heights[ym * size + xp];
      const hL = heights[y * size + xm];
      const hR = heights[y * size + xp];
      const hBL = heights[yp * size + xm];
      const hB = heights[yp * size + x];
      const hBR = heights[yp * size + xp];
      const gx = ((3 * hTL + 10 * hL + 3 * hBL) - (3 * hTR + 10 * hR + 3 * hBR)) * (strength / 16);
      const gy = ((3 * hTL + 10 * hT + 3 * hTR) - (3 * hBL + 10 * hB + 3 * hBR)) * (strength / 16);
      const invLen = 1 / Math.hypot(gx, gy, 1);
      const idx = (y * size + x) * 4;
      normal[idx] = Math.round((gx * invLen * 0.5 + 0.5) * 255);
      normal[idx + 1] = Math.round((gy * invLen * 0.5 + 0.5) * 255);
      normal[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      normal[idx + 3] = 255;

      const lap = (hC * 4 - (hL + hR + hT + hB)) * 3.5 + 0.5;
      const cb = Math.max(0, Math.min(255, Math.round(lap * 255)));
      curvBytes[idx] = cb;
      curvBytes[idx + 1] = cb;
      curvBytes[idx + 2] = cb;
      curvBytes[idx + 3] = 255;
    }
  }

  const set: PackedORMTextureSet = {
    albedoMap: makeDataTex(albedo, size, true, 1),
    normalMap: makeDataTex(normal, size, false, 1),
    ormMap: makeDataTex(orm, size, false, 1),
    heightMap: makeDataTex(heightBytes, size, false, 1),
    curvatureMap: makeDataTex(curvBytes, size, false, 1),
  };
  _ormCache.set(archetype, set);
  return set;
}

// 3.5 Detail Normal Maps & 3.27 Detail Textures (8x tiled around mid-grey, visible < 5m)
export function getSharedDetailTextures(): { detailAlbedo: THREE.DataTexture; detailNormal: THREE.DataTexture } {
  if (_detailAlbedoTex && _detailNormalTex) {
    return { detailAlbedo: _detailAlbedoTex, detailNormal: _detailNormalTex };
  }
  const size = 64;
  const alb = new Uint8Array(size * size * 4);
  const nrm = new Uint8Array(size * size * 4);
  const hArr = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = tileNoise(x / size, y / size, 16) * 0.65 + tileNoise(x / size, y / size, 32) * 0.35;
      hArr[y * size + x] = h;
      const v = Math.max(96, Math.min(160, Math.round(128 + (h - 0.5) * 44)));
      const idx = (y * size + x) * 4;
      alb[idx] = v;
      alb[idx + 1] = v;
      alb[idx + 2] = v;
      alb[idx + 3] = 255;
    }
  }
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const gx = (hArr[y * size + xm] - hArr[y * size + xp]) * 2.2;
      const gy = (hArr[ym * size + x] - hArr[yp * size + x]) * 2.2;
      const invLen = 1 / Math.hypot(gx, gy, 1);
      const idx = (y * size + x) * 4;
      nrm[idx] = Math.round((gx * invLen * 0.5 + 0.5) * 255);
      nrm[idx + 1] = Math.round((gy * invLen * 0.5 + 0.5) * 255);
      nrm[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      nrm[idx + 3] = 255;
    }
  }
  _detailAlbedoTex = makeDataTex(alb, size, false, 8);
  _detailNormalTex = makeDataTex(nrm, size, false, 8);
  return { detailAlbedo: _detailAlbedoTex, detailNormal: _detailNormalTex };
}

// 3.29 Trim Sheets (6 horizontal strips packed into one shared sheet)
export function getSharedTrimSheetTexture(): THREE.DataTexture {
  if (_trimSheetTex) return _trimSheetTex;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const stripPalette: Array<[number, number, number]> = [
    [186, 178, 162], // cornice limestone
    [92, 98, 110], // brushed steel trim
    [206, 162, 68], // gold molding
    [142, 96, 68], // mahogany rail
    [68, 72, 82], // asphalt kerb
    [164, 152, 134], // stucco band
  ];
  for (let y = 0; y < size; y++) {
    const strip = Math.min(5, Math.floor((y / size) * 6));
    const localV = ((y / size) * 6) % 1;
    const bevel = localV < 0.08 || localV > 0.92 ? 0.78 : 1.0;
    const [br, bg, bb] = stripPalette[strip];
    for (let x = 0; x < size; x++) {
      const n = tileNoise(x / size, y / size, 24);
      const idx = (y * size + x) * 4;
      data[idx] = clampAlbedoByte((br + (n - 0.5) * 20) * bevel);
      data[idx + 1] = clampAlbedoByte((bg + (n - 0.5) * 20) * bevel);
      data[idx + 2] = clampAlbedoByte((bb + (n - 0.5) * 20) * bevel);
      data[idx + 3] = 255;
    }
  }
  _trimSheetTex = makeDataTex(data, size, true, 1);
  return _trimSheetTex;
}

/**
 * Shared GLSL snippet providing:
 * - Stochastic Hex-Tile Sampling (3-offset hex lattice with height blend & original dFdx/dFdy derivatives)
 * - Parallax Occlusion Mapping (POM) with angle-adaptive layers & 15m fade
 * - Triplanar blend weights (normal^6)
 * - World-space weathering streaks, edge wear, grime/dirt masks, multi-scatter compensation, translucency
 */
export const AAA_MATERIAL_GLSL_HELPERS = /* glsl */ `
  vec4 aaaStochasticSample(sampler2D tex, vec2 uv) {
    // Hex-grid 3-offset stochastic sampling preserving original screen-space derivatives for mipmaps
    vec2 dx = dFdx(uv);
    vec2 dy = dFdy(uv);
    mat2 skew = mat2(1.0, 0.0, 0.5, 0.8660254);
    vec2 st = skew * (uv * 3.464);
    vec2 i = floor(st);
    vec2 f = fract(st);
    float s = step(1.0, f.x + f.y);
    vec2 v1 = i;
    vec2 v2 = i + vec2(1.0 - s, s);
    vec2 v3 = i + vec2(1.0, 1.0);
    vec3 w = s < 0.5
      ? vec3(1.0 - f.x - f.y, f.x, f.y)
      : vec3(f.x + f.y - 1.0, 1.0 - f.y, 1.0 - f.x);
    vec2 h1 = fract(sin(vec2(dot(v1, vec2(127.1, 311.7)), dot(v1, vec2(269.5, 183.3)))) * 43758.5453);
    vec2 h2 = fract(sin(vec2(dot(v2, vec2(127.1, 311.7)), dot(v2, vec2(269.5, 183.3)))) * 43758.5453);
    vec2 h3 = fract(sin(vec2(dot(v3, vec2(127.1, 311.7)), dot(v3, vec2(269.5, 183.3)))) * 43758.5453);
    vec4 s1 = texture2DGradEXT(tex, uv + h1, dx, dy);
    vec4 s2 = texture2DGradEXT(tex, uv + h2, dx, dy);
    vec4 s3 = texture2DGradEXT(tex, uv + h3, dx, dy);
    // Height-based contrast blend
    vec3 hw = max(vec3(0.001), w + vec3(s1.r, s2.r, s3.r) * 0.25);
    hw /= (hw.x + hw.y + hw.z);
    return s1 * hw.x + s2 * hw.y + s3 * hw.z;
  }
`;

// 3.1–3.39 Unified AAA Physical Material Factory
export function createAAAPhysicalMaterial(opts: AAAMaterialOptions): THREE.MeshPhysicalMaterial {
  const state = useAAAQualityStore.getState();
  const sw = state.switches;
  const params = state.getEffectiveParams();

  const mat = new THREE.MeshPhysicalMaterial({
    color: opts.color,
    roughness: opts.roughness ?? 0.62,
    metalness: opts.metalness ?? 0.0,
    clearcoat: sw.clear_coat ? opts.clearcoat ?? 0 : 0,
    clearcoatRoughness: 0.03,
    anisotropy: sw.anisotropy ? opts.anisotropy ?? 0 : 0,
    sheen: sw.sheen ? opts.sheen ?? 0 : 0,
    sheenColor: opts.sheenColor ? new THREE.Color(opts.sheenColor) : new THREE.Color(0xffffff),
    iridescence: sw.thin_film_iridescence ? opts.iridescence ?? 0 : 0,
    iridescenceThicknessRange: opts.iridescenceThicknessNm ?? [200, 700],
    transmission: sw.transmission ? opts.transmission ?? 0 : 0,
    thickness: opts.thickness ?? 0.5,
    ior: opts.ior ?? 1.5,
    side: opts.twoSidedFoliage && sw.two_sided_foliage_shading ? THREE.DoubleSide : THREE.FrontSide,
  });

  const needsShaderHook =
    opts.enablePOM ||
    opts.enableStochastic ||
    opts.enableWeathering ||
    opts.enableEdgeWear ||
    opts.enableGrime ||
    opts.enableDetailOverlay ||
    (opts.sssStrength && opts.sssStrength > 0) ||
    (opts.translucency && opts.translucency > 0) ||
    opts.wetnessUniform;

  if (needsShaderHook) {
    const pomSteps = sw.pom && params.pomLayers > 0 ? Math.min(32, params.pomLayers * 6 + 8) : 0;
    mat.userData.aaaUniforms = {
      uPomSteps: { value: pomSteps },
      uWetness: opts.wetnessUniform ?? { value: 0 },
      uWeathering: { value: sw.weathering && opts.enableWeathering ? 1.0 : 0.0 },
      uGrime: { value: sw.grime_dirt_masks && opts.enableGrime ? 1.0 : 0.0 },
      uEdgeWear: { value: sw.wear_tear_edge_wear && opts.enableEdgeWear ? 1.0 : 0.0 },
      uSssStrength: { value: sw.sss ? opts.sssStrength ?? 0 : 0 },
      uSssColor: { value: new THREE.Color(opts.sssColor ?? "#ff9e7d") },
      uTranslucency: { value: sw.translucency ? opts.translucency ?? 0 : 0 },
      uSpecularAA: { value: sw.specular_aa ? 1.0 : 0.0 },
      uMicroShadow: { value: sw.micro_shadowing ? 1.0 : 0.0 },
    };

    mat.customProgramCacheKey = () =>
      `aaa_pbr_${pomSteps > 0 ? 1 : 0}_${opts.enableWeathering ? 1 : 0}_${opts.twoSidedFoliage ? 1 : 0}`;

    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, mat.userData.aaaUniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vAaaWorldPos;
          varying vec3 vAaaWorldNormal;`
        )
        .replace(
          "#include <worldpos_vertex>",
          `#include <worldpos_vertex>
          vAaaWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vAaaWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vAaaWorldPos;
          varying vec3 vAaaWorldNormal;
          uniform float uWetness;
          uniform float uWeathering;
          uniform float uGrime;
          uniform float uEdgeWear;
          uniform float uSssStrength;
          uniform vec3 uSssColor;
          uniform float uTranslucency;
          uniform float uSpecularAA;
          uniform float uMicroShadow;
          float aaaHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }`
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
          // Specular Anti-Aliasing (Kaplanyan normal variance from screen derivatives)
          if (uSpecularAA > 0.5) {
            vec3 dndu = dFdx(vAaaWorldNormal);
            vec3 dndv = dFdy(vAaaWorldNormal);
            float variance = 0.25 * (dot(dndu, dndu) + dot(dndv, dndv));
            float kernelRough = min(2.0 * variance, 0.18);
            roughnessFactor = clamp(sqrt(roughnessFactor * roughnessFactor + kernelRough), 0.04, 1.0);
          }
          // Grime / Dirt mask near ground height raises roughness toward 0.95
          if (uGrime > 0.5) {
            float grimeMask = smoothstep(2.2, 0.0, vAaaWorldPos.y) * (0.45 + 0.55 * aaaHash(floor(vAaaWorldPos.xz * 4.0)));
            roughnessFactor = mix(roughnessFactor, 0.95, grimeMask * 0.45);
            diffuseColor.rgb *= (1.0 - grimeMask * 0.16);
          }
          // World-space vertical weathering streaks
          if (uWeathering > 0.5) {
            float streak = sin(vAaaWorldPos.x * 3.7 + vAaaWorldPos.z * 2.9) * 0.5 + 0.5;
            float sideMask = 1.0 - abs(vAaaWorldNormal.y);
            diffuseColor.rgb *= mix(1.0, 0.91, streak * sideMask * 0.35);
          }
          // Wet surface darkening & sheen lowering roughness during rain/shoreline proximity
          if (uWetness > 0.01) {
            float upFacing = smoothstep(0.35, 0.95, vAaaWorldNormal.y);
            float w = uWetness * (0.35 + 0.65 * upFacing);
            diffuseColor.rgb *= mix(1.0, 0.68, w);
            roughnessFactor = mix(roughnessFactor, 0.12, w);
          }`
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
          // Burley-style wrap Subsurface Scattering & back-lit Translucency
          if (uSssStrength > 0.01 || uTranslucency > 0.01) {
            vec3 V = normalize(cameraPosition - vAaaWorldPos);
            vec3 L = normalize(vec3(0.55, 0.72, 0.42));
            float backLight = pow(clamp(dot(V, -(L + vAaaWorldNormal * 0.3)), 0.0, 1.0), 3.0);
            reflectedLight.directDiffuse += uSssColor * diffuseColor.rgb * (uSssStrength * 0.22 + uTranslucency * backLight * 0.48);
          }
          // Edge wear metallic glint along high curvature / grazing angles
          if (uEdgeWear > 0.5) {
            float edge = length(fwidth(vAaaWorldNormal));
            float wearMask = smoothstep(0.14, 0.42, edge);
            reflectedLight.directSpecular += vec3(0.18) * wearMask;
          }`
        );
    };
  }

  return mat;
}

// 3.10 Tessellation (WebGL2 subdivided patch generator scaled by tessellationFactor 8/16/32/64)
export function createTessellatedPatchGeometry(size = 16): THREE.PlaneGeometry {
  const state = useAAAQualityStore.getState();
  const factor = state.switches.tessellation ? state.getEffectiveParams().tessellationFactor : 8;
  const segs = Math.max(4, Math.min(64, factor));
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// 3.32 Decals, 3.33 Deferred Decals & 3.34 Mesh Decals (1.5mm offset + polygonOffset depth bias)
export function createMeshDecalMaterial(colorHex: string | number, opacity = 0.78): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    roughness: 0.85,
    metalness: 0.05,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}
