import { memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { applyDepthDesaturationShader, softPoolTexture, createSoftRayShaderMaterial } from "./pixel.jsx";
import { getCityHillElevation } from "./TerrainCartographyAndRiverFlow";
import { isPointInDistrictIsland } from "./TurfMap3DOverlay.jsx";
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scl = new THREE.Vector3();
const _euler = new THREE.Euler();
const _col = new THREE.Color();
function makeColoredBox(
  lx: number,
  ly: number,
  lz: number,
  sx: number,
  sy: number,
  sz: number,
  hexColor: string,
  parentX = 0,
  parentY = 0,
  parentZ = 0,
  parentRotY = 0,
  pitchX = 0
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed();
  if (pitchX !== 0) g.rotateX(pitchX);
  const cosR = Math.cos(parentRotY);
  const sinR = Math.sin(parentRotY);
  const wx = parentX + lx * cosR + lz * sinR;
  const wz = parentZ - lx * sinR + lz * cosR;
  _pos.set(wx, parentY + ly, wz);
  _euler.set(0, parentRotY, 0);
  _quat.setFromEuler(_euler);
  _scl.set(1, 1, 1);
  _mat4.compose(_pos, _quat, _scl);
  g.applyMatrix4(_mat4);
  const count = g.getAttribute("position").count;
  const cols = new Float32Array(count * 3);
  _col.set(hexColor);
  for (let i = 0; i < count; i++) {
    cols[i * 3] = _col.r;
    cols[i * 3 + 1] = _col.g;
    cols[i * 3 + 2] = _col.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return g;
}
function makeColoredCyl(
  lx: number,
  ly: number,
  lz: number,
  rTop: number,
  rBot: number,
  h: number,
  segs: number,
  hexColor: string,
  parentX = 0,
  parentY = 0,
  parentZ = 0,
  parentRotY = 0
): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, segs, 1, false).toNonIndexed();
  const cosR = Math.cos(parentRotY);
  const sinR = Math.sin(parentRotY);
  const wx = parentX + lx * cosR + lz * sinR;
  const wz = parentZ - lx * sinR + lz * cosR;
  _pos.set(wx, parentY + ly, wz);
  _euler.set(0, parentRotY, 0);
  _quat.setFromEuler(_euler);
  _scl.set(1, 1, 1);
  _mat4.compose(_pos, _quat, _scl);
  g.applyMatrix4(_mat4);
  const count = g.getAttribute("position").count;
  const cols = new Float32Array(count * 3);
  _col.set(hexColor);
  for (let i = 0; i < count; i++) {
    cols[i * 3] = _col.r;
    cols[i * 3 + 1] = _col.g;
    cols[i * 3 + 2] = _col.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return g;
}
const PRISON_WATCHTOWERS: ReadonlyArray<[number, number]> = [[-15.8, -13.8], [15.8, -13.8], [-15.8, 13.8], [15.8, 13.8], [-15.8, 0.2], [15.8, 0.2],];
interface YardAgent {
  kind: "inmate" | "guard";
  mode: "track" | "pitch" | "bball" | "patrol";
  phase: number;
  speed: number;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
}
const YARD_AGENTS: YardAgent[] = (() => {
  const list: YardAgent[] = [];
  for (let i = 0; i < 10; i++) {list.push({kind: "inmate", mode: "track", phase: (i / 10) * Math.PI * 2, speed: 0.42 + (i % 3) * 0.06, cx: 0.2, cz: 1.2, rx: 9.0, rz: 8.1,});}
  for (let i = 0; i < 7; i++) {list.push({kind: "inmate", mode: "pitch", phase: i * 1.15, speed: 0.9 + (i % 3) * 0.22, cx: -2.2 + ((i % 3) - 1) * 2.4, cz: -1.6 + (Math.floor(i / 3) - 1) * 1.5, rx: 1.5, rz: 1.2,});}
  for (let i = 0; i < 4; i++) {list.push({kind: "inmate", mode: "bball", phase: i * 1.57, speed: 0.85 + (i % 2) * 0.2, cx: 6.7 + (i % 2 === 0 ? -0.9 : 0.9), cz: -1.2 + (i < 2 ? -1.2 : 1.2), rx: 0.75, rz: 0.95,});}
  for (let i = 0; i < 5; i++) {
    list.push({kind: "guard", mode: "patrol", phase: i * 1.25, speed: 0.24 + (i % 2) * 0.05, cx: i === 4 ? 0 : 0.2, cz: i === 4 ? 11.4 : 1.2, rx: i === 4 ? 3.2 : 10.1, rz: i === 4 ? 0.5 : 9.0,});
  }
  return list;
})();
export const NsawamPrisonComplex = memo(function NsawamPrisonComplex({x = -126.0, z = -104.0, isNight = false,}: {x?: number; z?: number; isNight?: boolean;}) {
  const baseElev = useMemo(() => getCityHillElevation(x, z), [x, z]);
  const { staticGeo, edgesGeo, nightEmissiveGeo, staticMat, edgeMat, emissiveMat } = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const eParts: THREE.BufferGeometry[] = [];
    const pushBox = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, color: string, rotY = 0) => {parts.push(makeColoredBox(lx, ly, lz, sx, sy, sz, color, 0, 0, 0, rotY));};
    const pushCyl = (lx: number, ly: number, lz: number, rTop: number, rBot: number, h: number, segs: number, color: string) => {parts.push(makeColoredCyl(lx, ly, lz, rTop, rBot, h, segs, color));};
    const pushGlow = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, color: string) => {eParts.push(makeColoredBox(lx, ly, lz, sx, sy, sz, color));};
    pushBox(0, 0.06, 0, 32.8, 0.14, 28.8, "#64748b");
    pushBox(0, 0.14, 0, 31.2, 0.04, 27.2, "#cbd5e1");
    const wallH = 4.4;
    const wallY = 0.14 + wallH * 0.5;
    pushBox(0, wallY, -13.8, 32.0, wallH, 0.65, "#94a3b8");
    pushBox(0, wallH + 0.24, -13.8, 32.2, 0.24, 0.82, "#334155");
    pushBox(0, wallH + 0.48, -13.8, 31.8, 0.18, 0.34, "#e2e8f0");
    pushBox(-15.8, wallY, 0, 0.65, wallH, 27.8, "#94a3b8");
    pushBox(-15.8, wallH + 0.24, 0, 0.82, 0.24, 28.0, "#334155");
    pushBox(-15.8, wallH + 0.48, 0, 0.34, 0.18, 27.6, "#e2e8f0");
    pushBox(15.8, wallY, 0, 0.65, wallH, 27.8, "#94a3b8");
    pushBox(15.8, wallH + 0.24, 0, 0.82, 0.24, 28.0, "#334155");
    pushBox(15.8, wallH + 0.48, 0, 0.34, 0.18, 27.6, "#e2e8f0");
    pushBox(-9.8, wallY, 13.8, 12.2, wallH, 0.65, "#94a3b8");
    pushBox(-9.8, wallH + 0.24, 13.8, 12.4, 0.24, 0.82, "#334155");
    pushBox(-9.8, wallH + 0.48, 13.8, 12.0, 0.18, 0.34, "#e2e8f0");
    pushBox(9.8, wallY, 13.8, 12.2, wallH, 0.65, "#94a3b8");
    pushBox(9.8, wallH + 0.24, 13.8, 12.4, 0.24, 0.82, "#334155");
    pushBox(9.8, wallH + 0.48, 13.8, 12.0, 0.18, 0.34, "#e2e8f0");
    for (let bx = -12; bx <= 12; bx += 4) {pushBox(bx, wallY * 0.96, -13.45, 0.44, wallH * 0.92, 0.95, "#64748b"); if (Math.abs(bx) > 4.2) {pushBox(bx, wallY * 0.96, 13.45, 0.44, wallH * 0.92, 0.95, "#64748b");}}
    for (let bz = -10; bz <= 10; bz += 4) {pushBox(-15.45, wallY * 0.96, bz, 0.95, wallH * 0.92, 0.44, "#64748b"); pushBox(15.45, wallY * 0.96, bz, 0.95, wallH * 0.92, 0.44, "#64748b");}
    pushBox(-3.5, 3.15, 13.3, 1.6, 6.0, 2.7, "#475569");
    pushBox(3.5, 3.15, 13.3, 1.6, 6.0, 2.7, "#475569");
    pushBox(0, 5.20, 13.3, 8.8, 1.75, 2.9, "#1e293b");
    pushBox(0, 6.20, 13.3, 9.1, 0.30, 3.1, "#0f172a");
    pushBox(0, 5.20, 14.78, 6.4, 0.78, 0.14, "#f59e0b");
    pushBox(0, 1.95, 13.8, 5.4, 3.6, 0.18, "#334155");
    for (let gx = -2.2; gx <= 2.2; gx += 0.55) {pushBox(gx, 1.95, 13.82, 0.12, 3.5, 0.24, "#94a3b8");}
    pushBox(-1.9, 1.35, 12.1, 1.2, 2.4, 1.2, "#e2e8f0");
    pushBox(-1.9, 2.65, 12.1, 1.4, 0.22, 1.4, "#1d4ed8");
    pushBox(0, 0.15, 14.8, 6.4, 0.08, 2.1, "#334155");
    pushGlow(0, 4.65, 14.80, 5.8, 0.22, 0.08, "#fef08a");
    pushBox(5.6, 0.62, 14.8, 3.2, 0.98, 1.15, "#1d4ed8");
    pushBox(5.6, 1.15, 14.8, 3.1, 0.15, 1.12, "#f8fafc");
    pushBox(4.3, 0.76, 14.8, 0.45, 0.44, 1.05, "#0f172a");
    for (let i = 0; i < PRISON_WATCHTOWERS.length; i++) {
      const [tx, tz] = PRISON_WATCHTOWERS[i];
      pushBox(tx, 3.35, tz, 1.65, 6.4, 1.65, "#64748b");
      pushBox(tx, 6.65, tz, 2.35, 0.28, 2.35, "#334155");
      pushBox(tx, 7.55, tz, 2.0, 1.55, 2.0, "#475569");
      pushBox(tx, 8.50, tz, 2.5, 0.32, 2.5, "#1e293b");
      pushBox(tx, 8.80, tz, 1.55, 0.34, 1.55, "#0f172a");
      pushGlow(tx, 7.58, tz, 2.06, 0.52, 2.06, "#fde68a");
    }
    pushBox(0, 4.05, -10.8, 25.6, 7.8, 4.2, "#cbd5e1");
    pushBox(0, 8.15, -10.8, 26.2, 0.40, 4.7, "#334155");
    pushBox(0, 8.52, -10.8, 24.4, 0.38, 3.2, "#475569");
    for (let fl = 0; fl < 3; fl++) {
      const fy = 1.65 + fl * 2.45;
      pushBox(0, fy - 0.85, -8.52, 24.8, 0.18, 0.48, "#475569");
      pushBox(0, fy, -8.68, 23.6, 0.96, 0.14, "#0f172a");
      pushGlow(0, fy, -8.62, 23.2, 0.72, 0.12, fl === 1 ? "#fef08a" : "#fed7aa");
    }
    pushCyl(-8.0, 9.45, -10.8, 0.72, 0.72, 1.5, 8, "#0284c7");
    pushCyl(-6.3, 9.45, -10.8, 0.72, 0.72, 1.5, 8, "#1d4ed8");
    pushBox(7.5, 10.2, -10.8, 0.26, 3.4, 0.26, "#94a3b8");
    pushGlow(7.5, 12.0, -10.8, 0.28, 0.28, 0.28, "#ef4444");
    pushBox(-12.8, 3.75, 0.8, 3.8, 7.2, 15.6, "#e2e8f0");
    pushBox(-12.8, 7.55, 0.8, 4.3, 0.38, 16.2, "#334155");
    for (let fl = 0; fl < 3; fl++) {
      const fy = 1.55 + fl * 2.30;
      pushBox(-10.72, fy - 0.78, 0.8, 0.46, 0.18, 14.8, "#475569");
      pushBox(-10.88, fy, 0.8, 0.14, 0.90, 14.0, "#0f172a");
      pushGlow(-10.82, fy, 0.8, 0.12, 0.68, 13.6, "#fed7aa");
    }
    pushBox(13.1, 2.65, 0.6, 3.6, 5.0, 13.6, "#d6cab8");
    pushBox(13.1, 5.32, 0.6, 4.1, 0.38, 14.2, "#9a3412");
    pushBox(10.6, 2.85, 0.6, 1.8, 0.16, 10.6, "#f59e0b");
    for (let pz = -4.2; pz <= 5.4; pz += 3.2) {pushCyl(9.8, 1.50, pz, 0.10, 0.10, 2.7, 6, "#334155");}
    pushGlow(11.28, 2.45, 0.6, 0.12, 1.05, 10.2, "#fde68a");
    pushBox(0.2, 0.165, -7.1, 18.8, 0.03, 1.35, "#b45309");
    pushBox(0.2, 0.165, 9.5, 18.8, 0.03, 1.35, "#b45309");
    pushBox(-8.9, 0.165, 1.2, 1.35, 0.03, 17.9, "#b45309");
    pushBox(9.2, 0.165, 1.2, 1.35, 0.03, 17.9, "#b45309");
    pushBox(-2.2, 0.175, -1.5, 11.4, 0.04, 7.6, "#15803d");
    pushBox(-2.2, 0.20, -5.05, 10.8, 0.015, 0.10, "#f8fafc");
    pushBox(-2.2, 0.20, 2.05, 10.8, 0.015, 0.10, "#f8fafc");
    pushBox(-7.55, 0.20, -1.5, 0.10, 0.015, 7.2, "#f8fafc");
    pushBox(3.15, 0.20, -1.5, 0.10, 0.015, 7.2, "#f8fafc");
    pushBox(-2.2, 0.20, -1.5, 0.10, 0.015, 7.2, "#f8fafc");
    for (const gx of [-7.55, 3.15]) {
      pushBox(gx, 0.72, -2.55, 0.10, 1.05, 0.10, "#f8fafc");
      pushBox(gx, 0.72, -0.45, 0.10, 1.05, 0.10, "#f8fafc");
      pushBox(gx, 1.24, -1.5, 0.10, 0.10, 2.2, "#f8fafc");
    }
    pushBox(6.6, 0.175, -1.5, 4.6, 0.04, 7.4, "#9a3412");
    pushBox(6.6, 0.20, -1.5, 2.8, 0.016, 4.2, "#1e3a8a");
    pushBox(6.6, 0.20, -1.5, 4.4, 0.018, 0.10, "#f8fafc");
    for (const bz of [-4.9, 1.9]) {
      pushCyl(6.6, 1.05, bz, 0.07, 0.08, 1.8, 6, "#1e293b");
      pushBox(6.6, 1.85, bz + (bz < 0 ? 0.18 : -0.18), 0.95, 0.58, 0.08, "#f8fafc");
      pushBox(6.6, 1.66, bz + (bz < 0 ? 0.34 : -0.34), 0.28, 0.06, 0.28, "#ea580c");
    }
    pushBox(-4.4, 0.175, 5.8, 6.2, 0.04, 3.8, "#475569");
    for (let bx = -6.6; bx <= -2.2; bx += 1.45) {pushCyl(bx, 0.85, 5.2, 0.05, 0.05, 1.4, 6, "#f8fafc"); pushBox(bx + 0.72, 1.52, 5.2, 1.45, 0.07, 0.07, "#f59e0b");}
    pushBox(-5.6, 0.42, 6.9, 1.2, 0.32, 0.48, "#1e293b");
    pushBox(-3.2, 0.42, 6.9, 1.2, 0.32, 0.48, "#1e293b");
    pushBox(4.8, 0.175, 5.8, 6.0, 0.04, 3.8, "#d6cab8");
    pushBox(4.8, 2.35, 5.8, 4.4, 0.18, 2.6, "#15803d");
    for (const [px, pz] of [[2.8, 4.7], [6.8, 4.7], [2.8, 6.9], [6.8, 6.9]]) {pushCyl(px, 1.25, pz, 0.09, 0.09, 2.2, 6, "#78350f");}
    for (let tx = 3.6; tx <= 6.0; tx += 2.4) {pushBox(tx, 0.52, 5.8, 1.35, 0.12, 0.82, "#92400e");}
    for (const [fx, fz] of [[-7.6, -6.4], [8.6, -6.4], [-7.6, 8.2], [8.6, 8.2]]) {
      pushCyl(fx, 4.5, fz, 0.14, 0.22, 8.8, 6, "#334155");
      pushBox(fx, 8.95, fz, 1.05, 0.48, 0.48, "#0f172a");
      pushGlow(fx, 8.92, fz, 0.94, 0.36, 0.52, "#fef9c3");
    }
    const sGeo = mergeGeometries(parts, false);
    for (let i = 0; i < parts.length; i++) parts[i].dispose();
    sGeo.computeVertexNormals();
    const eGeo = new THREE.EdgesGeometry(sGeo, 26);
    const nGeo = mergeGeometries(eParts, false);
    for (let i = 0; i < eParts.length; i++) eParts[i].dispose();
    const sMat = applyDepthDesaturationShader(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { near: 55.0, far: 170.0, strength: 0.34 });
    const lMat = new THREE.LineBasicMaterial({ color: "#0b0b0e", transparent: true, opacity: 0.34 });
    const nMat = new THREE.MeshBasicMaterial({ color: "#e6d8ad", vertexColors: true });
    return {staticGeo: sGeo, edgesGeo: eGeo, nightEmissiveGeo: nGeo, staticMat: sMat, edgeMat: lMat, emissiveMat: nMat,};
  }, []);
  const { beamGeo, poolGeo, bodyGeo, headGeo, beamMat, poolMat, agentMat } = useMemo(() => {
    const bGeo = new THREE.ConeGeometry(3.2, 12.5, 10, 1, true);
    bGeo.translate(0, -6.25, 0);
    bGeo.rotateX(Math.PI * 0.34);
    const pGeo = new THREE.CircleGeometry(2.6, 12);
    pGeo.rotateX(-Math.PI * 0.5);
    const bdGeo = new THREE.BoxGeometry(0.24, 0.46, 0.18);
    const hdGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const bMat = createSoftRayShaderMaterial("#fef08a", 0.14);
    const pMat = new THREE.MeshBasicMaterial({color: "#fde68a", map: softPoolTexture(), transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending,});
    const aMat = new THREE.MeshLambertMaterial({ color: "#ffffff", flatShading: true });
    return { beamGeo: bGeo, poolGeo: pGeo, bodyGeo: bdGeo, headGeo: hdGeo, beamMat: bMat, poolMat: pMat, agentMat: aMat };
  }, []);
  useEffect(() => {
    return () => {
      staticGeo.dispose();
      edgesGeo.dispose();
      nightEmissiveGeo.dispose();
      staticMat.dispose();
      edgeMat.dispose();
      emissiveMat.dispose();
    };
  }, [staticGeo, edgesGeo, nightEmissiveGeo, staticMat, edgeMat, emissiveMat]);
  useEffect(() => {
    return () => {
      beamGeo.dispose();
      poolGeo.dispose();
      bodyGeo.dispose();
      headGeo.dispose();
      beamMat.dispose();
      poolMat.dispose();
      agentMat.dispose();
    };
  }, [beamGeo, poolGeo, bodyGeo, headGeo, beamMat, poolMat, agentMat]);
  const beamRefs = useRef<Array<THREE.Mesh | null>>([]);
  const poolRefs = useRef<Array<THREE.Mesh | null>>([]);
  const bodyInstRef = useRef<THREE.InstancedMesh | null>(null);
  const headInstRef = useRef<THREE.InstancedMesh | null>(null);
  useEffect(() => {
    const bMesh = bodyInstRef.current;
    const hMesh = headInstRef.current;
    if (!bMesh || !hMesh) return;
    for (let i = 0; i < YARD_AGENTS.length; i++) {
      const ag = YARD_AGENTS[i];
      bMesh.setColorAt(i, _col.set(ag.kind === "inmate" ? "#ea580c" : "#1e3a8a"));
      hMesh.setColorAt(i, _col.set(ag.kind === "inmate" ? "#5c3a21" : "#0f172a"));
    }
    if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
    if (hMesh.instanceColor) hMesh.instanceColor.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    if (!isNight) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < PRISON_WATCHTOWERS.length; i++) {
      const [tx, tz] = PRISON_WATCHTOWERS[i];
      const sweep = Math.sin(t * (0.65 + (i % 3) * 0.12) + i * 1.4) * 0.85;
      const baseYaw = Math.atan2(-tx, -tz);
      const yaw = baseYaw + sweep;
      const b = beamRefs.current[i];
      const p = poolRefs.current[i];
      if (b) b.rotation.y = yaw;
      if (p) {p.position.x = tx + Math.sin(yaw) * 6.5; p.position.z = tz + Math.cos(yaw) * 6.5;}
    }
  });
  return (
    <group name="nsawam_maximum_security_prison" position={[x, baseElev, z]}>
      <mesh geometry={staticGeo} material={staticMat} castShadow receiveShadow matrixAutoUpdate={false}><lineSegments geometry={edgesGeo} material={edgeMat} matrixAutoUpdate={false} /></mesh>
      <mesh geometry={nightEmissiveGeo} material={emissiveMat} matrixAutoUpdate={false} />
      {PRISON_WATCHTOWERS.map(([tx, tz], i) => (
        <group key={`prison_sl_${i}`}>
          <mesh ref={(el) => {beamRefs.current[i] = el;}} geometry={beamGeo} material={beamMat} position={[tx, 8.2, tz]} />
          <mesh ref={(el) => {poolRefs.current[i] = el;}} geometry={poolGeo} material={poolMat} position={[tx * 0.6, 0.21, tz * 0.6]} />
        </group>
      ))}
    </group>
  );
});
export interface ChainSiteDef {
  id: string;
  kind: "factory" | "shop" | "farm" | "container";
  name: string;
  x: number;
  z: number;
  hw: number;
  hd: number;
  rotY?: number;
}
export const ChainEconomyComplexes = memo(function ChainEconomyComplexes({layout, isNight = false, activeDistrict = null,}: {
  layout?: { chainSites?: ChainSiteDef[] } | null;
  isNight?: boolean;
  activeDistrict?: any;
}) {
  const chainSites = useMemo(() => {
    const raw = layout?.chainSites || [];
    if (!activeDistrict) return raw;
    return raw.filter((cs) => isPointInDistrictIsland(cs.x, cs.z, activeDistrict, 2.0));
  }, [layout, activeDistrict]);
  const { staticGeo, edgesGeo, emissiveGeo, staticMat, edgeMat, emissiveMat, puffGeo, puffMat, smokeStacks } =
    useMemo(() => {
      const parts: THREE.BufferGeometry[] = [];
      const eParts: THREE.BufferGeometry[] = [];
      const stacks: Array<{ x: number; y: number; z: number; phase: number }> = [];
      const containerPalette = ["#dc2626", "#0284c7", "#15803d", "#d97706", "#334155", "#ea580c"];
      const shopAwningPalette = ["#f5a623", "#ef4444", "#10b981", "#3b82f6"];
      const shopWallPalette = ["#f5efe1", "#fef3c7", "#e0f2fe", "#fce7f3"];
      for (let idx = 0; idx < chainSites.length; idx++) {
        const cs = chainSites[idx];
        const elev = getCityHillElevation(cs.x, cs.z);
        const rotY = cs.rotY || 0;
        const hw = cs.hw;
        const hd = cs.hd;
        const addBox = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, c: string) => {parts.push(makeColoredBox(lx, ly, lz, sx, sy, sz, c, cs.x, elev, cs.z, rotY));};
        const addCyl = (lx: number, ly: number, lz: number, rt: number, rb: number, h: number, segs: number, c: string) => {parts.push(makeColoredCyl(lx, ly, lz, rt, rb, h, segs, c, cs.x, elev, cs.z, rotY));};
        const addGlow = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, c: string) => {eParts.push(makeColoredBox(lx, ly, lz, sx, sy, sz, c, cs.x, elev, cs.z, rotY));};
        if (cs.kind === "factory") {
          addBox(0, 0.05, 0, hw * 1.92, 0.12, hd * 1.92, "#475569");
          const hallW = hw * 1.18;
          const hallD = hd * 1.18;
          addBox(-hw * 0.25, 2.35, -hd * 0.12, hallW, 4.5, hallD, "#64748b");
          addBox(-hw * 0.25, 4.82, -hd * 0.35, hallW + 0.22, 0.56, hallD * 0.45, "#334155");
          addBox(-hw * 0.25, 4.82, hd * 0.15, hallW + 0.22, 0.56, hallD * 0.45, "#475569");
          addGlow(-hw * 0.25, 4.78, -hd * 0.10, hallW * 0.9, 0.36, 0.18, "#bae6fd");
          for (const szOff of [-hd * 0.42, hd * 0.16]) {
            const sx = hw * 0.56;
            addCyl(sx, 3.85, szOff, 0.32, 0.44, 7.6, 8, "#cbd5e1");
            addCyl(sx, 6.55, szOff, 0.33, 0.35, 0.72, 8, "#dc2626");
            addCyl(sx, 7.45, szOff, 0.34, 0.33, 0.34, 8, "#1e293b");
            const cosR = Math.cos(rotY);
            const sinR = Math.sin(rotY);
            stacks.push({x: cs.x + sx * cosR + szOff * sinR, y: elev + 7.95, z: cs.z - sx * sinR + szOff * cosR, phase: idx * 1.3 + szOff,});
          }
          addCyl(hw * 0.56, 2.25, hd * 0.58, 0.58, 0.58, 4.2, 8, "#e2e8f0");
          addBox(-hw * 0.45, 0.52, hd * 0.65, 1.75, 0.76, 0.78, idx % 2 === 0 ? "#2563eb" : "#eab308");
          addBox(-hw * 0.45 + 0.98, 0.46, hd * 0.65, 0.56, 0.62, 0.74, "#f8fafc");
        } else if (cs.kind === "shop") {
          addBox(0, 0.05, 0, hw * 1.94, 0.10, hd * 1.92, "#e5dccb");
          const bayCount = 4;
          const totalW = hw * 1.82;
          const bayW = totalW / bayCount;
          const bDepth = hd * 1.08;
          for (let b = 0; b < bayCount; b++) {
            const bx = -totalW * 0.5 + (b + 0.5) * bayW;
            const bayH = 3.5 + ((idx + b) % 2) * 0.95;
            const wallCol = shopWallPalette[(idx + b) % shopWallPalette.length];
            const awnCol = shopAwningPalette[(idx + b) % shopAwningPalette.length];
            addBox(bx, bayH * 0.5 + 0.10, -hd * 0.14, bayW - 0.10, bayH, bDepth, wallCol);
            addBox(bx, bayH + 0.24, -hd * 0.14, bayW, 0.30, bDepth + 0.16, "#1e293b");
            addBox(bx, 1.55, -hd * 0.14 + bDepth * 0.5 + 0.26, bayW - 0.08, 0.18, 0.60, awnCol);
            addBox(bx, bayH + 0.06, -hd * 0.14 + bDepth * 0.5 + 0.10, bayW * 0.80, 0.40, 0.14, "#0f172a");
            addGlow(bx, 0.92, -hd * 0.14 + bDepth * 0.5 + 0.05, bayW * 0.74, 0.85, 0.10, "#fde68a");
            addGlow(bx, 2.55, -hd * 0.14 + bDepth * 0.5 + 0.05, bayW * 0.70, 0.62, 0.10, "#fed7aa");
            if ((b + idx) % 2 === 0) {addCyl(bx, bayH + 0.76, -hd * 0.22, 0.30, 0.30, 0.82, 7, "#0284c7");}
            addBox(bx, 0.36, hd * 0.54, bayW * 0.58, 0.46, 0.46, "#92400e");
          }
        } else if (cs.kind === "farm") {
          addBox(0, 0.05, 0, hw * 1.94, 0.10, hd * 1.92, "#78350f");
          for (let rz = -hd * 0.72; rz <= hd * 0.72; rz += 0.92) {
            addBox(-hw * 0.28, 0.14, rz, hw * 1.24, 0.10, 0.44, "#451a03");
            addBox(-hw * 0.28, 0.34, rz, hw * 1.18, 0.34, 0.32, Math.abs(Math.round(rz)) % 2 === 0 ? "#16a34a" : "#65a30d");
          }
          for (let g = 0; g < 2; g++) {
            const gx = hw * 0.52;
            const gz = -hd * 0.36 + g * (hd * 0.66);
            addBox(gx, 0.95, gz, hw * 0.66, 1.65, hd * 0.48, "#ecfdf5");
            addBox(gx, 1.88, gz, hw * 0.56, 0.34, hd * 0.44, "#a7f3d0");
          }
          addBox(hw * 0.54, 1.45, hd * 0.58, 2.25, 2.65, 1.65, "#b91c1c");
          addBox(hw * 0.54, 2.90, hd * 0.58, 2.48, 0.36, 1.88, "#1e293b");
          addCyl(-hw * 0.68, 1.95, -hd * 0.52, 0.60, 0.60, 3.65, 8, "#cbd5e1");
          addCyl(-hw * 0.68, 3.92, -hd * 0.52, 0.12, 0.62, 0.52, 8, "#94a3b8");
          addGlow(hw * 0.54, 1.55, hd * 0.58 + 0.84, 0.72, 0.56, 0.08, "#fef08a");
          addBox(-hw * 0.62, 0.44, hd * 0.58, 1.08, 0.54, 0.66, "#15803d");
          addBox(-hw * 0.72, 0.82, hd * 0.58, 0.58, 0.44, 0.58, "#facc15");
        } else if (cs.kind === "container") {
          addBox(0, 0.06, 0, hw * 1.94, 0.12, hd * 1.92, "#94a3b8");
          addBox(0, 0.13, 0, hw * 1.84, 0.02, hd * 1.82, "#475569");
          const cols = 3;
          const rows = 3;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const cx = (c - 1) * 3.15;
              const cz = (r - 1) * 1.95;
              const tiers = 1 + ((idx + r * 2 + c) % 3);
              for (let t = 0; t < tiers; t++) {
                const colHex = containerPalette[(idx + r + c * 2 + t) % containerPalette.length];
                const ly = 0.14 + 0.58 + t * 1.18;
                addBox(cx, ly, cz, 2.65, 1.14, 1.06, colHex);
                addBox(cx + 1.33, ly, cz, 0.05, 1.02, 0.94, "#e2e8f0");
              }
            }
          }
          const craneX = ((idx % 3) - 1) * 2.2;
          addBox(craneX - 1.5, 3.25, -hd * 0.78, 0.28, 6.2, 0.28, "#eab308");
          addBox(craneX + 1.5, 3.25, -hd * 0.78, 0.28, 6.2, 0.28, "#eab308");
          addBox(craneX - 1.5, 3.25, hd * 0.78, 0.28, 6.2, 0.28, "#eab308");
          addBox(craneX + 1.5, 3.25, hd * 0.78, 0.28, 6.2, 0.28, "#eab308");
          addBox(craneX, 6.45, 0, 3.5, 0.42, hd * 1.68, "#facc15");
          addBox(craneX, 6.08, 0.35, 1.5, 0.38, 1.0, "#dc2626");
          addGlow(craneX, 6.78, 0, 0.32, 0.28, 0.32, "#f97316");
        }
      }
      if (parts.length === 0) {parts.push(makeColoredBox(0, -25, 0, 0.1, 0.1, 0.1, "#475569"));}
      if (eParts.length === 0) {eParts.push(makeColoredBox(0, -25, 0, 0.1, 0.1, 0.1, "#fde68a"));}
      const sGeo = mergeGeometries(parts, false);
      for (let i = 0; i < parts.length; i++) parts[i].dispose();
      sGeo.computeVertexNormals();
      const eGeo = new THREE.EdgesGeometry(sGeo, 26);
      const nGeo = mergeGeometries(eParts, false);
      for (let i = 0; i < eParts.length; i++) eParts[i].dispose();
      const sMat = applyDepthDesaturationShader(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { near: 55.0, far: 170.0, strength: 0.34 });
      const lMat = new THREE.LineBasicMaterial({ color: "#0b0b0e", transparent: true, opacity: 0.34 });
      const nMat = new THREE.MeshBasicMaterial({ color: "#e6d8ad", vertexColors: true });
      const pGeo = new THREE.SphereGeometry(0.28, 6, 5);
      const pMat = new THREE.MeshBasicMaterial({color: "#e2e8f0", transparent: true, opacity: 0.42, depthWrite: false,});
      return {staticGeo: sGeo, edgesGeo: eGeo, emissiveGeo: nGeo, staticMat: sMat, edgeMat: lMat, emissiveMat: nMat, puffGeo: pGeo, puffMat: pMat, smokeStacks: stacks,};
    }, [chainSites]);
  useEffect(() => {
    return () => {
      staticGeo.dispose();
      edgesGeo.dispose();
      emissiveGeo.dispose();
      staticMat.dispose();
      edgeMat.dispose();
      emissiveMat.dispose();
      puffGeo.dispose();
      puffMat.dispose();
    };
  }, [staticGeo, edgesGeo, emissiveGeo, staticMat, edgeMat, emissiveMat, puffGeo, puffMat]);
  const puffRef = useRef<THREE.InstancedMesh | null>(null);
  const puffCount = smokeStacks.length * 3;
  useFrame(({ clock }) => {
    const mesh = puffRef.current;
    if (!mesh || puffCount === 0) return;
    const t = clock.getElapsedTime();
    _quat.identity();
    for (let s = 0; s < smokeStacks.length; s++) {
      const st = smokeStacks[s];
      for (let k = 0; k < 3; k++) {
        const life = ((t * 0.42 + st.phase * 0.3 + k / 3) % 1 + 1) % 1;
        const scale = 0.55 + life * 1.35;
        _pos.set(st.x + Math.sin(t + k + s) * 0.22 + life * 0.55, st.y + life * 2.8, st.z);
        _scl.set(scale, scale * 0.82, scale);
        _mat4.compose(_pos, _quat, _scl);
        mesh.setMatrixAt(s * 3 + k, _mat4);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  if (chainSites.length === 0) return null;
  return (
    <group name="chain_economy_complexes">
      <mesh geometry={staticGeo} material={staticMat} castShadow receiveShadow matrixAutoUpdate={false}><lineSegments geometry={edgesGeo} material={edgeMat} matrixAutoUpdate={false} /></mesh>
      <mesh geometry={emissiveGeo} material={emissiveMat} matrixAutoUpdate={false} />
      {puffCount > 0 && (<instancedMesh ref={puffRef} args={[puffGeo, puffMat, puffCount]} frustumCulled={false} />)}
    </group>
  );
});
