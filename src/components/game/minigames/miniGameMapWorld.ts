import * as THREE from "three";
import { computeNightLightFactor } from "../../three/MapAtmosphere";
import {PAL, toonRamp, turfSurfaceMaps, asphaltSurfaceMaps, sidewalkSurfaceMaps, earthSubstrateMaps, windowFacadeMat, softPoolTexture, pauseCityCanvas, resumeCityCanvas,} from "../../three/pixel";
import { POLYFORK_MODELS, loadPolyforkTemplate } from "../../three/polyforkAssets";
export {
  PAL,
  toonRamp,
  turfSurfaceMaps,
  asphaltSurfaceMaps,
  sidewalkSurfaceMaps,
  earthSubstrateMaps,
  windowFacadeMat,
  softPoolTexture,
  pauseCityCanvas,
  resumeCityCanvas,
  POLYFORK_MODELS,
  loadPolyforkTemplate,
  computeNightLightFactor,
};
let _cachedSoftwareWebGL: boolean | null = null;
export function detectSoftwareWebGL(): boolean {
  if (_cachedSoftwareWebGL !== null) return _cachedSoftwareWebGL;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) {_cachedSoftwareWebGL = true; return true;}
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String((ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    _cachedSoftwareWebGL = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {_cachedSoftwareWebGL = true;}
  return _cachedSoftwareWebGL;
}
export interface MapWorldAtmosphere {
  nightFactor: number;
  isNight: boolean;
  isGolden: boolean;
  isDawn: boolean;
  skyZenithHex: string;
  skyHorizonHex: string;
  fogHex: string;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  sunHex: string;
  sunIntensity: number;
  ambientHex: string;
  ambientIntensity: number;
  cloudHex: string;
  cloudEmissiveHex: string;
  exposure: number;
}
export function computeMapWorldAtmosphere(
  mapHour = 13.5,
  mapWeather = "clear"
): MapWorldAtmosphere {
  const h = ((Number(mapHour) || 13.5) % 24 + 24) % 24;
  const w = String(mapWeather || "clear").toLowerCase();
  const nightFactor = computeNightLightFactor(h, w);
  let skyZenithHex = "#3878a8";
  let skyHorizonHex = "#e2cfb0";
  let fogHex = "#c9b394";
  let hemiSkyHex = "#b8d6e6";
  let hemiGroundHex = "#8c5432";
  let hemiIntensity = 0.88;
  let sunHex = "#ffebb8";
  let sunIntensity = 1.24;
  let ambientHex = "#a88f74";
  let ambientIntensity = 0.56;
  let cloudHex = "#f0e5d3";
  let cloudEmissiveHex = "#6b553f";
  let exposure = 1.08;
  const isNight = h >= 19.3 || h < 5.3;
  const isDawn = h >= 5.3 && h < 7.6;
  const isGolden = h >= 16.4 && h < 19.3;
  if (isNight) {
    skyZenithHex = "#0c0a18";
    skyHorizonHex = "#241b2b";
    fogHex = "#161120";
    hemiSkyHex = "#2f3358";
    hemiGroundHex = "#2c1d13";
    hemiIntensity = 0.48;
    sunHex = "#9aa8d4";
    sunIntensity = 0.36;
    ambientHex = "#282238";
    ambientIntensity = 0.40;
    cloudHex = "#261f33";
    cloudEmissiveHex = "#472c18";
    exposure = 0.96;
  } else if (isDawn) {
    skyZenithHex = "#38466e";
    skyHorizonHex = "#e6905a";
    fogHex = "#cf8d6a";
    hemiSkyHex = "#e0a078";
    hemiGroundHex = "#6e4229";
    hemiIntensity = 0.72;
    sunHex = "#ffb066";
    sunIntensity = 0.98;
    ambientHex = "#ab7e68";
    ambientIntensity = 0.50;
    cloudHex = "#ebb08c";
    cloudEmissiveHex = "#784122";
    exposure = 1.04;
  } else if (isGolden) {
    skyZenithHex = "#343960";
    skyHorizonHex = "#e67b3c";
    fogHex = "#c97a49";
    hemiSkyHex = "#e89862";
    hemiGroundHex = "#7a4324";
    hemiIntensity = 0.76;
    sunHex = "#ff9648";
    sunIntensity = 1.12;
    ambientHex = "#b37652";
    ambientIntensity = 0.52;
    cloudHex = "#ea945e";
    cloudEmissiveHex = "#7d3816";
    exposure = 1.06;
  }
  if (w === "dust_storm") {
    skyZenithHex = isNight ? "#211812" : "#8c6340";
    skyHorizonHex = isNight ? "#362519" : "#c79a6b";
    fogHex = isNight ? "#2b1e14" : "#bd9062";
    hemiSkyHex = isNight ? "#573d2b" : "#cfa376";
    sunHex = "#e09a58";
    sunIntensity *= 0.72;
    cloudHex = isNight ? "#3b291d" : "#c4986c";
  } else if (w === "harmattan") {
    skyZenithHex = isNight ? "#1c1714" : "#9c7e61";
    skyHorizonHex = isNight ? "#2e241d" : "#cfb497";
    fogHex = isNight ? "#241c16" : "#c7ac8f";
    hemiSkyHex = isNight ? "#4d3c30" : "#d4bc9e";
    sunHex = "#e8ba82";
    sunIntensity *= 0.84;
    cloudHex = isNight ? "#332820" : "#ccb396";
  } else if (w === "rain" || w === "thunderstorm") {
    skyZenithHex = isNight ? "#070b12" : "#3a4754";
    skyHorizonHex = isNight ? "#121822" : "#687682";
    fogHex = isNight ? "#0d131c" : "#5e6c78";
    hemiSkyHex = isNight ? "#1f2a3a" : "#788896";
    sunIntensity *= w === "thunderstorm" ? 0.54 : 0.62;
    hemiIntensity *= 0.85;
    cloudHex = isNight ? "#171f2c" : "#6e7c87";
    exposure *= 0.95;
  } else if (w === "drizzle" || w === "overcast") {
    skyZenithHex = isNight ? "#0c121c" : "#546575";
    skyHorizonHex = isNight ? "#182230" : "#8695a3";
    fogHex = isNight ? "#131b26" : "#7d8d9b";
    hemiSkyHex = isNight ? "#29374a" : "#94a4b2";
    sunIntensity *= w === "drizzle" ? 0.74 : 0.78;
    hemiIntensity *= 0.92;
    cloudHex = isNight ? "#1f2a38" : "#8e9ca8";
  } else if (w === "fog") {
    skyZenithHex = isNight ? "#141d29" : "#7e90a0";
    skyHorizonHex = isNight ? "#202d3d" : "#b8c6d2";
    fogHex = isNight ? "#1b2736" : "#aebec9";
    hemiSkyHex = isNight ? "#334559" : "#bccad4";
    sunIntensity *= 0.74;
    cloudHex = isNight ? "#253445" : "#c0cdd6";
  } else if (w === "humid_heat") {
    sunHex = "#ffdd96";
    sunIntensity *= 1.05;
    fogHex = isNight ? fogHex : "#d8ccb6";
  } else if (w === "coastal_breeze") {
    skyZenithHex = isNight ? skyZenithHex : "#2c8ad6";
    skyHorizonHex = isNight ? skyHorizonHex : "#9bd4f5";
  } else if (w === "rainbow_clearing") {
    sunHex = "#ffe39e";
    sunIntensity *= 1.04;
  } else if (w === "partly_cloudy") {
    sunIntensity *= 0.94;
  }
  return {nightFactor, isNight, isGolden, isDawn, skyZenithHex, skyHorizonHex, fogHex, hemiSkyHex, hemiGroundHex, hemiIntensity, sunHex, sunIntensity, ambientHex, ambientIntensity, cloudHex, cloudEmissiveHex, exposure,};
}
export interface AttachMapPolyforkOptions {
  fitBox?: [number, number, number];
  fitHeight?: number;
  fitLength?: number;
  position?: [number, number, number];
  rotY?: number;
  rotationY?: number;
  scaleMultiplier?: number;
  tintColor?: string | number;
  tintStrength?: number;
  hideOnLoad?: THREE.Object3D[];
  replaceChildren?: boolean;
}
function isTargetDisposed(obj: THREE.Object3D | null): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {if (cur.userData && cur.userData.disposed) return true; cur = cur.parent;}
  return false;
}
export function attachMapPolyforkModel(
  targetGroup: THREE.Object3D,
  modelId: string,
  opts: AttachMapPolyforkOptions = {}
): void {
  if (!targetGroup || !modelId) return;
  loadPolyforkTemplate(modelId)
    .then((tpl) => {
      if (!tpl || !targetGroup || isTargetDisposed(targetGroup)) return;
      const cloned = tpl.scene.clone(true);
      let s = opts.scaleMultiplier ?? 1;
      if (opts.fitBox && opts.fitBox.length === 3) {
        const [bx, by, bz] = opts.fitBox;
        const sx = bx / Math.max(0.01, tpl.size.x);
        const sy = by / Math.max(0.01, tpl.size.y);
        const sz = bz / Math.max(0.01, tpl.size.z);
        s *= Math.min(sx, sy, sz);
      } else if (opts.fitHeight) {s *= opts.fitHeight / Math.max(0.01, tpl.size.y);} else if (opts.fitLength) {const horiz = Math.max(tpl.size.x, tpl.size.z, 0.01); s *= opts.fitLength / horiz;}
      const wrapper = new THREE.Group();
      wrapper.name = `polyfork_${modelId}`;
      if (opts.position) {wrapper.position.set(opts.position[0], opts.position[1], opts.position[2]);}
      const ry = opts.rotY ?? opts.rotationY;
      if (ry) {wrapper.rotation.y = ry;}
      wrapper.scale.setScalar(s);
      const hasTint = opts.tintColor !== undefined;
      if (hasTint) {
        const tint = new THREE.Color(opts.tintColor);
        const strength = opts.tintStrength ?? 0.25;
        cloned.traverse((n: any) => {
          if (n.isMesh && n.material) {
            const mats = Array.isArray(n.material) ? n.material : [n.material];
            const nextMats = mats.map((m: any) => {
              if (!m || !m.color) return m;
              const cm = m.clone();
              cm.color.lerp(tint, strength);
              return cm;
            });
            n.material = Array.isArray(n.material) ? nextMats : nextMats[0];
          }
        });
      }
      cloned.traverse((n: any) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
          n.userData.sharedGeometry = true;
          if (!hasTint) {n.userData.sharedMaterial = true;}
        }
      });
      if (opts.replaceChildren) {for (const child of targetGroup.children) {child.visible = false;}}
      wrapper.add(cloned);
      targetGroup.add(wrapper);
      if (opts.hideOnLoad && opts.hideOnLoad.length > 0) {for (const obj of opts.hideOnLoad) {if (obj) obj.visible = false;}}
    })
    .catch(() => {
      // Keep procedural fallback visible on load failure
    });
}
export function disposeOwnedSceneResources(
  root: THREE.Object3D,
  sharedMaterials?: Set<THREE.Material>
): void {
  if (!root) return;
  root.userData.disposed = true;
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  root.traverse((obj: any) => {
    if (obj.geometry && !obj.userData?.sharedGeometry && !disposedGeos.has(obj.geometry)) {disposedGeos.add(obj.geometry); if (typeof obj.geometry.dispose === "function") {obj.geometry.dispose();}}
    if (obj.material && !obj.userData?.sharedMaterial) {
      const mats: THREE.Material[] = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m || disposedMats.has(m)) continue;
        if (sharedMaterials && sharedMaterials.has(m)) continue;
        if ((m as any).userData?.sharedMaterial) continue;
        disposedMats.add(m);
        if (typeof m.dispose === "function") {m.dispose();}
      }
    }
  });
}
export function releaseWebGLRenderer(
  renderer: THREE.WebGLRenderer,
  container?: HTMLElement | null
): void {
  try {renderer.renderLists?.dispose();} catch {
    // ignore
  }
  try {renderer.dispose();} catch {
    // ignore
  }
  try {renderer.forceContextLoss();} catch {
    // ignore
  }
  if (container && renderer.domElement?.parentNode === container) {container.removeChild(renderer.domElement);}
}
export function buildMapPolytankTower3D(tankColor: number | string = 0x104e8b): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({color: 0x2a2e33, roughness: 0.55, metalness: 0.72,});
  const tankMat = new THREE.MeshStandardMaterial({color: tankColor, roughness: 0.34, metalness: 0.14,});
  const ribMat = new THREE.MeshStandardMaterial({color: 0x0c2c4d, roughness: 0.42, metalness: 0.2,});
  const legOffsets: [number, number][] = [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18],];
  const legGeo = new THREE.BoxGeometry(0.04, 0.48, 0.04);
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, steelMat);
    leg.position.set(lx, 0.24, lz);
    leg.castShadow = true;
    g.add(leg);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.46), steelMat);
  deck.position.y = 0.48;
  g.add(deck);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.48, 12), tankMat);
  drum.position.y = 0.74;
  drum.castShadow = true;
  g.add(drum);
  for (const ry of [0.62, 0.74, 0.86]) {
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.218, 0.025, 12), ribMat);
    rib.position.y = ry;
    g.add(rib);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), tankMat);
  dome.position.y = 0.98;
  g.add(dome);
  return g;
}
export function buildMapRooftopDetails3D(
  width: number,
  roofY: number,
  depth: number,
  variant = 0
): THREE.Group {
  const g = new THREE.Group();
  g.position.y = roofY;
  const polytank = buildMapPolytankTower3D(variant % 2 === 0 ? 0x104e8b : 0x1e2229);
  polytank.position.set(-width * 0.26, 0, -depth * 0.22);
  polytank.scale.setScalar(Math.min(1.65, Math.max(0.95, Math.min(width, depth) * 0.18)));
  g.add(polytank);
  if (width >= 4.2 && depth >= 4.2) {
    const solarGroup = new THREE.Group();
    solarGroup.position.set(width * 0.16, 0.06, depth * 0.12);
    const frameMat = new THREE.MeshStandardMaterial({color: 0xcbd5e1, metalness: 0.75, roughness: 0.3,});
    const cellMat = new THREE.MeshStandardMaterial({color: 0x0f2547, metalness: 0.65, roughness: 0.22,});
    for (const px of [-0.46, 0.46]) {
      const panel = new THREE.Group();
      panel.position.set(px, 0.12, 0);
      panel.rotation.x = -0.32;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.03, 0.54), frameMat);
      const cell = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.034, 0.48), cellMat);
      cell.position.y = 0.005;
      panel.add(base, cell);
      solarGroup.add(panel);
    }
    g.add(solarGroup);
  }
  const dishGroup = new THREE.Group();
  dishGroup.position.set(width * 0.32, 0.18, -depth * 0.28);
  dishGroup.rotation.y = 0.6 + (variant % 4) * 0.45;
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.4 });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.4 });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.36, 6), mastMat);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.08, 0.09, 10), dishMat);
  dish.position.set(0, 0.2, 0.06);
  dish.rotation.x = 0.65;
  dishGroup.add(mast, dish);
  g.add(dishGroup);
  return g;
}
