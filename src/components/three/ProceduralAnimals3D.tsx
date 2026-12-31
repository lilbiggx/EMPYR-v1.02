import { memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { LIVE_ZOOM_LOD, useMapPerfProfile } from "./pixel";
import { getSurfaceTextureSet, type ProceduralSurfaceKind } from "./proceduralTextures";
import {
  EMPIRE_BUILDINGS_LIST,
  EXTRA_FACILITY_SITES,
  MAP_HALF_D,
  MAP_HALF_W,
  NEW_CORE_FACILITY_SITES,
  NEW_FACILITY_COORDS,
  NEW_LAND_COORDS,
  RIVAL_STRONGHOLD_SITES,
  getCoastSignedDist,
  getDirtRoadDist,
  getDrivewayApronDist,
  getNearestRoadDist,
  getObuasiTerrainHeight,
  getRailDist,
  getStreamBridgeDist,
  getStreamDist,
  getSubRoadDist,
  isPointInGreenPitch,
} from "./ObuasiMapData";
import { isBlockedByMajorSite, isBlockedByProceduralBuilding } from "./ObuasiSpatialRegistry";

const _patrolOut = { x: 0, y: 0, z: 0, yaw: 0, moveSpd: 0, dist: 0, pausing: false };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shortestAngleDamp(cur: number, target: number, lambda: number, dt: number): number {
  const diff = Math.atan2(Math.sin(target - cur), Math.cos(target - cur));
  return cur + diff * (1 - Math.exp(-lambda * dt));
}

function buildSculptedWingGeo(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.5, 10, 6);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const tipT = Math.abs(x) * 2;
    const zTaper = z * (1 - tipT * 0.42) - tipT * 0.14;
    const yArch = y * 0.18 + Math.sin(tipT * Math.PI) * 0.04;
    pos.setXYZ(i, x, yArch, zTaper);
  }
  g.computeVertexNormals();
  return g;
}

const ANIMAL_GEOS = (() => {
  const torso = new THREE.CapsuleGeometry(0.42, 0.56, 6, 12);
  torso.rotateX(Math.PI / 2);
  const head = new THREE.SphereGeometry(0.52, 12, 10);
  const snout = new THREE.CylinderGeometry(0.30, 0.48, 1.0, 10);
  snout.rotateX(Math.PI / 2);
  const limb = new THREE.CapsuleGeometry(0.36, 0.56, 5, 10);
  const tail = new THREE.CylinderGeometry(0.16, 0.42, 1.0, 8);
  tail.rotateX(Math.PI / 2);
  const ear = new THREE.ConeGeometry(0.44, 1.0, 8);
  const wing = buildSculptedWingGeo();
  const collar = new THREE.TorusGeometry(0.5, 0.15, 8, 14);
  const comb = new THREE.CapsuleGeometry(0.28, 0.45, 4, 8);
  return { torso, head, snout, limb, tail, ear, wing, collar, comb };
})();

const ANIMAL_MAT_CACHE = new Map<string, THREE.MeshStandardMaterial>();
function animalMat(
  hex: string,
  rough = 0.84,
  surface: ProceduralSurfaceKind = "fur"
): THREE.MeshStandardMaterial {
  const key = `${hex}_${rough.toFixed(2)}_${surface}`;
  let m = ANIMAL_MAT_CACHE.get(key);
  if (!m) {
    const tex = getSurfaceTextureSet(surface);
    m = new THREE.MeshStandardMaterial({
      color: hex,
      map: tex.map,
      bumpMap: tex.bumpMap,
      bumpScale: surface === "leather" ? 0.014 : 0.022,
      roughnessMap: tex.roughnessMap,
      roughness: rough,
      metalness: surface === "leather" ? 0.08 : 0.03,
    });
    ANIMAL_MAT_CACHE.set(key, m);
  }
  return m;
}

const EYE_MAT = new THREE.MeshStandardMaterial({ color: "#0b0f17", roughness: 0.14, metalness: 0.2 });

const INST_FUR_MAT = (() => {
  const tex = getSurfaceTextureSet("fur");
  return new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: tex.map,
    bumpMap: tex.bumpMap,
    bumpScale: 0.02,
    roughnessMap: tex.roughnessMap,
    roughness: 0.86,
    metalness: 0.03,
  });
})();

const INST_FEATHER_MAT = (() => {
  const tex = getSurfaceTextureSet("feathers");
  return new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: tex.map,
    bumpMap: tex.bumpMap,
    bumpScale: 0.018,
    roughnessMap: tex.roughnessMap,
    roughness: 0.78,
    metalness: 0.05,
  });
})();

interface EmpireAnimalSeed {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  segLen: number;
  yaw: number;
  phase: number;
  cycleRate: number;
  scale: number;
  coat: string;
  accent: string;
}

interface EmpireBirdSeed {
  cx: number;
  cz: number;
  radius: number;
  altitude: number;
  speed: number;
  phase: number;
  cw: number;
  scale: number;
  color: string;
}

const DOG_COATS = ["#9a6b3d", "#3f3229", "#c79a63", "#5c4028", "#d6b88e", "#2b2520"];
const GOAT_COATS = ["#ece6dc", "#b58b62", "#3a3531", "#d9cbb8", "#7c5b40"];
const CHICKEN_COATS = ["#f5f2eb", "#9a5029", "#b45309", "#d6c5a9", "#5c3317"];
const BIRD_COATS = ["#1e293b", "#334155", "#f8fafc", "#475569", "#292524"];

export const EmpireAnimals3D = memo(function EmpireAnimals3D() {
  const { dogs, goats, chickens, birds } = useMemo(() => {
    const rng = mulberry32(904421);
    const reserved: Array<[number, number, number]> = [];
    for (const [px, pz] of NEW_LAND_COORDS) reserved.push([px, pz, 5.4]);
    for (const [fx, fz] of NEW_FACILITY_COORDS) reserved.push([fx, fz, 5.2]);
    for (const cf of Object.values(NEW_CORE_FACILITY_SITES)) reserved.push([cf.x, cf.z, 7.2]);
    for (const ef of EXTRA_FACILITY_SITES) reserved.push([ef.x, ef.z, 6.6]);
    for (const b of EMPIRE_BUILDINGS_LIST) reserved.push([b.x, b.z, Math.max(b.hw, b.hd) + 3.4]);
    for (const rs of Object.values(RIVAL_STRONGHOLD_SITES)) reserved.push([rs.x, rs.z, 6.5]);

    const isClear = (x: number, z: number) => {
      if (Math.abs(x) > MAP_HALF_W - 10 || Math.abs(z) > MAP_HALF_D - 10) return false;
      if (getCoastSignedDist(x, z) > -6.5) return false;
      if (isPointInGreenPitch(x, z)) return false;
      if (getNearestRoadDist(x, z).dist < 1.8) return false;
      if (getSubRoadDist(x, z) < 1.35) return false;
      if (getDirtRoadDist(x, z) < 1.2) return false;
      if (getRailDist(x, z) < 3.4) return false;
      if (getStreamDist(x, z) < 2.2) return false;
      if (getStreamBridgeDist(x, z, true) < 2.5) return false;
      if (getDrivewayApronDist(x, z) < 1.2) return false;
      if (isBlockedByMajorSite(x, z, 1.15)) return false;
      if (isBlockedByProceduralBuilding(x, z, 0.9)) return false;
      for (let i = 0; i < reserved.length; i++) {
        const dx = x - reserved[i][0];
        const dz = z - reserved[i][1];
        if (dx * dx + dz * dz < reserved[i][2] * reserved[i][2]) return false;
      }
      return true;
    };

    const pickRoamingList = (
      count: number,
      coats: string[],
      minDist: number,
      maxDist: number,
      speedMin: number,
      speedMax: number,
      scaleMin: number,
      scaleMax: number,
      accentFn: (c: string) => string
    ): EmpireAnimalSeed[] => {
      const list: EmpireAnimalSeed[] = [];
      let tries = 0;
      while (list.length < count && tries < count * 28) {
        tries++;
        const ax = (rng() * 2 - 1) * (MAP_HALF_W - 18);
        const az = (rng() * 2 - 1) * (MAP_HALF_D - 18);
        if (!isClear(ax, az)) continue;
        const ang = rng() * Math.PI * 2;
        const len = minDist + rng() * (maxDist - minDist);
        const bx = ax + Math.sin(ang) * len;
        const bz = az + Math.cos(ang) * len;
        if (!isClear(bx, bz) || !isClear((ax + bx) * 0.5, (az + bz) * 0.5)) continue;
        const coat = coats[Math.floor(rng() * coats.length)];
        const spd = speedMin + rng() * (speedMax - speedMin);
        list.push({
          ax,
          az,
          bx,
          bz,
          segLen: len,
          yaw: Math.atan2(bx - ax, bz - az),
          phase: rng(),
          cycleRate: spd / (len * 2.8),
          scale: scaleMin + rng() * (scaleMax - scaleMin),
          coat,
          accent: accentFn(coat),
        });
      }
      return list;
    };

    const dogList = pickRoamingList(20, DOG_COATS, 3.2, 7.5, 1.35, 2.05, 0.92, 1.15, () => "#1c1917");
    const goatList = pickRoamingList(24, GOAT_COATS, 2.4, 5.8, 0.72, 1.15, 0.92, 1.16, () => "#27272a");
    const chickenList = pickRoamingList(28, CHICKEN_COATS, 1.6, 4.0, 0.65, 1.05, 0.88, 1.15, () => "#dc2626");

    const birdList: EmpireBirdSeed[] = [];
    for (let i = 0; i < 28; i++) {
      const flockIdx = Math.floor(i / 4);
      const baseX = Math.sin(flockIdx * 2.13) * 110;
      const baseZ = Math.cos(flockIdx * 1.71) * 85;
      birdList.push({
        cx: baseX + (rng() - 0.5) * 26,
        cz: baseZ + (rng() - 0.5) * 26,
        radius: 10 + rng() * 18,
        altitude: 14 + rng() * 16,
        speed: 0.24 + rng() * 0.22,
        phase: rng() * Math.PI * 2,
        cw: i % 2 === 0 ? 1 : -1,
        scale: 0.75 + rng() * 0.45,
        color: BIRD_COATS[i % BIRD_COATS.length],
      });
    }
    return { dogs: dogList, goats: goatList, chickens: chickenList, birds: birdList };
  }, []);

  const dogBodyRef = useRef<THREE.InstancedMesh>(null);
  const dogHeadRef = useRef<THREE.InstancedMesh>(null);
  const dogLegsARef = useRef<THREE.InstancedMesh>(null);
  const dogLegsBRef = useRef<THREE.InstancedMesh>(null);
  const dogTailRef = useRef<THREE.InstancedMesh>(null);

  const goatBodyRef = useRef<THREE.InstancedMesh>(null);
  const goatHeadRef = useRef<THREE.InstancedMesh>(null);
  const goatLegsARef = useRef<THREE.InstancedMesh>(null);
  const goatLegsBRef = useRef<THREE.InstancedMesh>(null);

  const chickBodyRef = useRef<THREE.InstancedMesh>(null);
  const chickHeadRef = useRef<THREE.InstancedMesh>(null);
  const chickCombRef = useRef<THREE.InstancedMesh>(null);

  const birdBodyRef = useRef<THREE.InstancedMesh>(null);
  const birdWingLRef = useRef<THREE.InstancedMesh>(null);
  const birdWingRRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const paint = (ref: React.RefObject<THREE.InstancedMesh | null>, arr: Array<{ coat?: string; accent?: string; color?: string }>, field: "coat" | "accent" | "color") => {
      const m = ref.current;
      if (!m) return;
      for (let i = 0; i < arr.length; i++) {
        col.set(arr[i][field] || "#ffffff");
        m.setColorAt(i, col);
      }
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    };
    paint(dogBodyRef, dogs, "coat");
    paint(dogHeadRef, dogs, "coat");
    paint(dogLegsARef, dogs, "accent");
    paint(dogLegsBRef, dogs, "accent");
    paint(dogTailRef, dogs, "coat");
    paint(goatBodyRef, goats, "coat");
    paint(goatHeadRef, goats, "coat");
    paint(goatLegsARef, goats, "accent");
    paint(goatLegsBRef, goats, "accent");
    paint(chickBodyRef, chickens, "coat");
    paint(chickHeadRef, chickens, "coat");
    paint(chickCombRef, chickens, "accent");
    paint(birdBodyRef, birds, "color");
    paint(birdWingLRef, birds, "color");
    paint(birdWingRRef, birds, "color");
  }, [dogs, goats, chickens, birds, col]);

  const accumRef = useRef(1.0);
  useFrame(({ clock }, delta) => {
    const minInterval = LIVE_ZOOM_LOD.tier === "far" ? 0.085 : 0.032;
    accumRef.current += Math.min(0.1, delta || 0.033);
    if (accumRef.current < minInterval) return;
    accumRef.current = 0;
    const t = clock.elapsedTime;
    dummy.rotation.order = "YXZ";

    const evalPatrol = (a: EmpireAnimalSeed) => {
      const u = ((t * a.cycleRate + a.phase) % 1 + 1) % 1;
      let segT = 0;
      let moveSpd = 0;
      let yaw = a.yaw;
      let dist = 0;
      let pausing = false;
      if (u < 0.36) {
        const w = u / 0.36;
        const s = w * w * (3 - 2 * w);
        segT = s;
        moveSpd = Math.min(1, 6 * w * (1 - w) * 1.2);
        dist = s * a.segLen;
      } else if (u < 0.50) {
        segT = 1;
        pausing = true;
        const turnT = THREE.MathUtils.smoothstep((u - 0.43) / 0.07, 0, 1);
        yaw = a.yaw + turnT * Math.PI;
        dist = a.segLen;
      } else if (u < 0.86) {
        const w = (u - 0.50) / 0.36;
        const s = w * w * (3 - 2 * w);
        segT = 1 - s;
        moveSpd = Math.min(1, 6 * w * (1 - w) * 1.2);
        yaw = a.yaw + Math.PI;
        dist = a.segLen + s * a.segLen;
      } else {
        segT = 0;
        pausing = true;
        const turnT = THREE.MathUtils.smoothstep((u - 0.93) / 0.07, 0, 1);
        yaw = a.yaw + Math.PI + turnT * Math.PI;
        dist = a.segLen * 2;
      }
      const x = a.ax + (a.bx - a.ax) * segT;
      const z = a.az + (a.bz - a.az) * segT;
      const y = getObuasiTerrainHeight(x, z) + 0.05;
      _patrolOut.x = x;
      _patrolOut.y = y;
      _patrolOut.z = z;
      _patrolOut.yaw = yaw;
      _patrolOut.moveSpd = moveSpd;
      _patrolOut.dist = dist;
      _patrolOut.pausing = pausing;
      return _patrolOut;
    };

    if (dogBodyRef.current && dogHeadRef.current && dogLegsARef.current && dogLegsBRef.current && dogTailRef.current) {
      for (let i = 0; i < dogs.length; i++) {
        const d = dogs[i];
        const st = evalPatrol(d);
        const s = d.scale * 0.52;
        const sinY = Math.sin(st.yaw);
        const cosY = Math.cos(st.yaw);
        const gait = st.dist * 5.6;
        const stride = Math.sin(gait) * 0.45 * st.moveSpd;
        const bob = Math.abs(Math.sin(gait)) * 0.035 * s * st.moveSpd;
        dummy.position.set(st.x, st.y + 0.42 * s + bob, st.z);
        dummy.rotation.set(0, st.yaw, 0);
        dummy.scale.set(0.34 * s, 0.32 * s, 0.56 * s);
        dummy.updateMatrix();
        dogBodyRef.current.setMatrixAt(i, dummy.matrix);

        const sniffDip = st.pausing ? 0.32 + Math.sin(t * 5.2 + i) * 0.14 : -0.05;
        dummy.position.set(st.x + sinY * 0.38 * s, st.y + (0.60 - sniffDip * 0.25) * s + bob, st.z + cosY * 0.38 * s);
        dummy.rotation.set(sniffDip, st.yaw + (st.pausing ? Math.sin(t * 2.1 + i) * 0.24 : 0), 0);
        dummy.scale.set(0.25 * s, 0.24 * s, 0.36 * s);
        dummy.updateMatrix();
        dogHeadRef.current.setMatrixAt(i, dummy.matrix);

        const wag = Math.sin(t * (st.pausing ? 11 : 7) + i * 1.7) * 0.45;
        dummy.position.set(st.x - sinY * 0.38 * s, st.y + 0.56 * s + bob, st.z - cosY * 0.38 * s);
        dummy.rotation.set(-0.6, st.yaw + wag, 0);
        dummy.scale.set(0.12 * s, 0.12 * s, 0.32 * s);
        dummy.updateMatrix();
        dogTailRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x + sinY * 0.22 * s, st.y + 0.19 * s, st.z + cosY * 0.22 * s);
        dummy.rotation.set(stride, st.yaw, 0);
        dummy.scale.set(0.26 * s, 0.34 * s, 0.14 * s);
        dummy.updateMatrix();
        dogLegsARef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x - sinY * 0.22 * s, st.y + 0.19 * s, st.z - cosY * 0.22 * s);
        dummy.rotation.set(-stride, st.yaw, 0);
        dummy.scale.set(0.26 * s, 0.34 * s, 0.14 * s);
        dummy.updateMatrix();
        dogLegsBRef.current.setMatrixAt(i, dummy.matrix);
      }
      dogBodyRef.current.instanceMatrix.needsUpdate = true;
      dogHeadRef.current.instanceMatrix.needsUpdate = true;
      dogLegsARef.current.instanceMatrix.needsUpdate = true;
      dogLegsBRef.current.instanceMatrix.needsUpdate = true;
      dogTailRef.current.instanceMatrix.needsUpdate = true;
    }

    if (goatBodyRef.current && goatHeadRef.current && goatLegsARef.current && goatLegsBRef.current) {
      for (let i = 0; i < goats.length; i++) {
        const g = goats[i];
        const st = evalPatrol(g);
        const s = g.scale * 0.54;
        const sinY = Math.sin(st.yaw);
        const cosY = Math.cos(st.yaw);
        const gait = st.dist * 5.0;
        const stride = Math.sin(gait) * 0.38 * st.moveSpd;
        const bob = Math.abs(Math.sin(gait)) * 0.025 * s * st.moveSpd;
        dummy.position.set(st.x, st.y + 0.44 * s + bob, st.z);
        dummy.rotation.set(0, st.yaw, 0);
        dummy.scale.set(0.36 * s, 0.36 * s, 0.56 * s);
        dummy.updateMatrix();
        goatBodyRef.current.setMatrixAt(i, dummy.matrix);

        const graze = st.pausing ? 0.58 + Math.sin(t * 4.4 + i) * 0.09 : -0.10;
        dummy.position.set(st.x + sinY * 0.39 * s, st.y + (0.62 - graze * 0.38) * s + bob, st.z + cosY * 0.39 * s);
        dummy.rotation.set(graze, st.yaw, 0);
        dummy.scale.set(0.22 * s, 0.24 * s, 0.34 * s);
        dummy.updateMatrix();
        goatHeadRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x + sinY * 0.21 * s, st.y + 0.19 * s, st.z + cosY * 0.21 * s);
        dummy.rotation.set(stride, st.yaw, 0);
        dummy.scale.set(0.24 * s, 0.34 * s, 0.12 * s);
        dummy.updateMatrix();
        goatLegsARef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x - sinY * 0.21 * s, st.y + 0.19 * s, st.z - cosY * 0.21 * s);
        dummy.rotation.set(-stride, st.yaw, 0);
        dummy.scale.set(0.24 * s, 0.34 * s, 0.12 * s);
        dummy.updateMatrix();
        goatLegsBRef.current.setMatrixAt(i, dummy.matrix);
      }
      goatBodyRef.current.instanceMatrix.needsUpdate = true;
      goatHeadRef.current.instanceMatrix.needsUpdate = true;
      goatLegsARef.current.instanceMatrix.needsUpdate = true;
      goatLegsBRef.current.instanceMatrix.needsUpdate = true;
    }

    if (chickBodyRef.current && chickHeadRef.current && chickCombRef.current) {
      for (let i = 0; i < chickens.length; i++) {
        const ch = chickens[i];
        const st = evalPatrol(ch);
        const s = ch.scale * 0.42;
        const sinY = Math.sin(st.yaw);
        const cosY = Math.cos(st.yaw);
        const peckWave = st.pausing ? Math.pow(Math.max(0, Math.sin(t * 7.5 + i * 2.1)), 3) : 0;
        const hop = Math.abs(Math.sin(st.dist * 9.5)) * 0.045 * s * st.moveSpd;
        dummy.position.set(st.x, st.y + 0.24 * s + hop, st.z);
        dummy.rotation.set(peckWave * 0.45, st.yaw, 0);
        dummy.scale.set(0.28 * s, 0.26 * s, 0.36 * s);
        dummy.updateMatrix();
        chickBodyRef.current.setMatrixAt(i, dummy.matrix);

        const headFwd = (0.18 + Math.sin(st.dist * 9.5) * 0.06 * st.moveSpd + peckWave * 0.09) * s;
        const headY = (0.42 - peckWave * 0.24) * s + hop;
        dummy.position.set(st.x + sinY * headFwd, st.y + headY, st.z + cosY * headFwd);
        dummy.rotation.set(peckWave * 0.9, st.yaw, 0);
        dummy.scale.set(0.16 * s, 0.19 * s, 0.18 * s);
        dummy.updateMatrix();
        chickHeadRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x + sinY * headFwd, st.y + headY + 0.11 * s, st.z + cosY * headFwd);
        dummy.rotation.set(peckWave * 0.9, st.yaw, 0);
        dummy.scale.set(0.06 * s, 0.09 * s, 0.11 * s);
        dummy.updateMatrix();
        chickCombRef.current.setMatrixAt(i, dummy.matrix);
      }
      chickBodyRef.current.instanceMatrix.needsUpdate = true;
      chickHeadRef.current.instanceMatrix.needsUpdate = true;
      chickCombRef.current.instanceMatrix.needsUpdate = true;
    }

    if (birdBodyRef.current && birdWingLRef.current && birdWingRRef.current) {
      for (let i = 0; i < birds.length; i++) {
        const b = birds[i];
        const ang = t * b.speed * b.cw + b.phase;
        const bx = b.cx + Math.cos(ang) * b.radius;
        const bz = b.cz + Math.sin(ang) * b.radius;
        const by = b.altitude + Math.sin(t * 0.7 + b.phase) * 1.4;
        const vx = -Math.sin(ang) * b.cw;
        const vz = Math.cos(ang) * b.cw;
        const yaw = Math.atan2(vx, vz);
        const glideMask = Math.sin(t * 0.65 + b.phase) > 0.35 ? 0.18 : 1.0;
        const flap = Math.sin(t * 10.5 + b.phase * 3.1) * 0.58 * glideMask;
        const bank = -0.22 * b.cw;
        const s = b.scale * 0.52;
        const rx = -Math.cos(yaw);
        const rz = Math.sin(yaw);

        dummy.position.set(bx, by, bz);
        dummy.rotation.set(0, yaw, bank);
        dummy.scale.set(0.18 * s, 0.14 * s, 0.48 * s);
        dummy.updateMatrix();
        birdBodyRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(bx - rx * 0.28 * s, by + Math.sin(flap) * 0.14 * s, bz - rz * 0.28 * s);
        dummy.rotation.set(0, yaw, bank + flap);
        dummy.scale.set(0.60 * s, 0.18 * s, 0.28 * s);
        dummy.updateMatrix();
        birdWingLRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(bx + rx * 0.28 * s, by + Math.sin(flap) * 0.14 * s, bz + rz * 0.28 * s);
        dummy.rotation.set(0, yaw, bank - flap);
        dummy.scale.set(0.60 * s, 0.18 * s, 0.28 * s);
        dummy.updateMatrix();
        birdWingRRef.current.setMatrixAt(i, dummy.matrix);
      }
      birdBodyRef.current.instanceMatrix.needsUpdate = true;
      birdWingLRef.current.instanceMatrix.needsUpdate = true;
      birdWingRRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="empire-procedural-animals">
      {dogs.length > 0 && (
        <>
          <instancedMesh ref={dogBodyRef} args={[ANIMAL_GEOS.torso, INST_FUR_MAT, dogs.length]} frustumCulled={false} />
          <instancedMesh ref={dogHeadRef} args={[ANIMAL_GEOS.head, INST_FUR_MAT, dogs.length]} frustumCulled={false} />
          <instancedMesh ref={dogLegsARef} args={[ANIMAL_GEOS.limb, INST_FUR_MAT, dogs.length]} frustumCulled={false} />
          <instancedMesh ref={dogLegsBRef} args={[ANIMAL_GEOS.limb, INST_FUR_MAT, dogs.length]} frustumCulled={false} />
          <instancedMesh ref={dogTailRef} args={[ANIMAL_GEOS.tail, INST_FUR_MAT, dogs.length]} frustumCulled={false} />
        </>
      )}
      {goats.length > 0 && (
        <>
          <instancedMesh ref={goatBodyRef} args={[ANIMAL_GEOS.torso, INST_FUR_MAT, goats.length]} frustumCulled={false} />
          <instancedMesh ref={goatHeadRef} args={[ANIMAL_GEOS.head, INST_FUR_MAT, goats.length]} frustumCulled={false} />
          <instancedMesh ref={goatLegsARef} args={[ANIMAL_GEOS.limb, INST_FUR_MAT, goats.length]} frustumCulled={false} />
          <instancedMesh ref={goatLegsBRef} args={[ANIMAL_GEOS.limb, INST_FUR_MAT, goats.length]} frustumCulled={false} />
        </>
      )}
      {chickens.length > 0 && (
        <>
          <instancedMesh ref={chickBodyRef} args={[ANIMAL_GEOS.head, INST_FEATHER_MAT, chickens.length]} frustumCulled={false} />
          <instancedMesh ref={chickHeadRef} args={[ANIMAL_GEOS.head, INST_FEATHER_MAT, chickens.length]} frustumCulled={false} />
          <instancedMesh ref={chickCombRef} args={[ANIMAL_GEOS.comb, INST_FEATHER_MAT, chickens.length]} frustumCulled={false} />
        </>
      )}
      {birds.length > 0 && (
        <>
          <instancedMesh ref={birdBodyRef} args={[ANIMAL_GEOS.torso, INST_FEATHER_MAT, birds.length]} frustumCulled={false} />
          <instancedMesh ref={birdWingLRef} args={[ANIMAL_GEOS.wing, INST_FEATHER_MAT, birds.length]} frustumCulled={false} />
          <instancedMesh ref={birdWingRRef} args={[ANIMAL_GEOS.wing, INST_FEATHER_MAT, birds.length]} frustumCulled={false} />
        </>
      )}
    </group>
  );
});

interface Waypoint2D {
  x: number;
  z: number;
}

const CompoundDogActor3D = memo(function CompoundDogActor3D({
  waypoints,
  coat,
  saddle,
  collarColor = "#dc2626",
  scale = 0.85,
  phase = 0,
}: {
  waypoints: Waypoint2D[];
  coat: string;
  saddle: string;
  collarColor?: string;
  scale?: number;
  phase?: number;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const legFL = useRef<THREE.Group>(null);
  const legFR = useRef<THREE.Group>(null);
  const legRL = useRef<THREE.Group>(null);
  const legRR = useRef<THREE.Group>(null);

  const stRef = useRef({
    x: waypoints[0].x,
    z: waypoints[0].z,
    yaw: 0,
    wpIdx: 1 % waypoints.length,
    wait: 1.2 + phase,
    speed: 0,
    gait: phase * 4,
  });

  const perf = useMapPerfProfile();
  const accumRef = useRef(0);
  useFrame(({ clock }, rawDelta) => {
    let dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    if (perf.isMobile || perf.isLowSpec || perf.isSoft) {
      accumRef.current += dt;
      if (accumRef.current < 0.032) return;
      dt = Math.min(0.05, accumRef.current);
      accumRef.current = 0;
    }
    const t = clock.elapsedTime + phase;
    const s = stRef.current;
    const target = waypoints[s.wpIdx];
    const dx = target.x - s.x;
    const dz = target.z - s.z;
    const dist = Math.hypot(dx, dz);

    let isMoving = false;
    if (s.wait > 0) {
      s.wait -= dt;
      s.speed = THREE.MathUtils.damp(s.speed, 0, 8, dt);
    } else if (dist < 0.22) {
      s.wpIdx = (s.wpIdx + 1) % waypoints.length;
      s.wait = 2.0 + ((s.wpIdx * 1.3 + phase) % 2.8);
    } else {
      const targetYaw = Math.atan2(dx, dz);
      s.yaw = shortestAngleDamp(s.yaw, targetYaw, 7.5, dt);
      s.speed = THREE.MathUtils.damp(s.speed, 1.55, 5.5, dt);
      const step = Math.min(dist, s.speed * dt);
      s.x += (dx / dist) * step;
      s.z += (dz / dist) * step;
      isMoving = s.speed > 0.15;
    }

    const spdRatio = THREE.MathUtils.clamp(s.speed / 1.55, 0, 1);
    if (isMoving) s.gait += dt * (7.5 + spdRatio * 3.5);
    const swing = Math.sin(s.gait) * 0.52 * spdRatio;
    const bob = isMoving ? Math.abs(Math.sin(s.gait)) * 0.032 * spdRatio : Math.sin(t * 2.6) * 0.006;

    if (rootRef.current) {
      rootRef.current.position.set(s.x, 0.05, s.z);
      rootRef.current.rotation.y = s.yaw;
    }
    if (bodyRef.current) bodyRef.current.position.y = 0.38 + bob;
    if (legFL.current) legFL.current.rotation.x = swing;
    if (legRR.current) legRR.current.rotation.x = swing;
    if (legFR.current) legFR.current.rotation.x = -swing;
    if (legRL.current) legRL.current.rotation.x = -swing;
    if (headRef.current) {
      const sniff = !isMoving ? 0.26 + Math.sin(t * 3.8) * 0.14 : -0.04;
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, sniff, 6, dt);
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, !isMoving ? Math.sin(t * 1.4) * 0.28 : 0, 5, dt);
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * (isMoving ? 9.5 : 12.5)) * 0.52;
      tailRef.current.rotation.x = 0.55 + Math.sin(t * 3.2) * 0.08;
    }
  });

  const mCoat = animalMat(coat, 0.86, "fur");
  const mSaddle = animalMat(saddle, 0.88, "fur");
  const mDark = animalMat("#18181b", 0.42, "leather");
  const mCollar = animalMat(collarColor, 0.48, "leather");

  return (
    <group ref={rootRef} position={[waypoints[0].x, 0.05, waypoints[0].z]} scale={scale}>
      <group ref={bodyRef} position={[0, 0.38, 0]}>
        <mesh geometry={ANIMAL_GEOS.torso} material={mCoat} scale={[0.32, 0.30, 0.52]} castShadow />
        <mesh geometry={ANIMAL_GEOS.torso} material={mSaddle} position={[0, 0.05, -0.02]} scale={[0.31, 0.22, 0.36]} />
        <mesh geometry={ANIMAL_GEOS.collar} material={mCollar} position={[0, 0.07, 0.27]} rotation={[0.35, 0, 0]} scale={[0.20, 0.20, 0.18]} />
        <group ref={headRef} position={[0, 0.16, 0.32]}>
          <mesh geometry={ANIMAL_GEOS.head} material={mCoat} position={[0, 0.04, 0.04]} scale={[0.21, 0.20, 0.23]} castShadow />
          <mesh geometry={ANIMAL_GEOS.snout} material={mSaddle} position={[0, 0.0, 0.18]} scale={[0.14, 0.12, 0.16]} />
          <mesh geometry={ANIMAL_GEOS.head} material={mDark} position={[0, 0.02, 0.26]} scale={[0.055, 0.045, 0.045]} />
          <mesh geometry={ANIMAL_GEOS.head} material={EYE_MAT} position={[-0.058, 0.068, 0.13]} scale={[0.024, 0.024, 0.024]} />
          <mesh geometry={ANIMAL_GEOS.head} material={EYE_MAT} position={[0.058, 0.068, 0.13]} scale={[0.024, 0.024, 0.024]} />
          <mesh geometry={ANIMAL_GEOS.ear} material={mSaddle} position={[-0.078, 0.16, 0.02]} rotation={[0.08, 0, 0.18]} scale={[0.08, 0.13, 0.08]} />
          <mesh geometry={ANIMAL_GEOS.ear} material={mSaddle} position={[0.078, 0.16, 0.02]} rotation={[0.08, 0, -0.18]} scale={[0.08, 0.13, 0.08]} />
        </group>
        <group ref={tailRef} position={[0, 0.09, -0.30]}>
          <mesh geometry={ANIMAL_GEOS.tail} material={mSaddle} position={[0, 0.09, -0.09]} scale={[0.10, 0.10, 0.30]} />
        </group>
      </group>
      <group ref={legFL} position={[-0.09, 0.30, 0.21]}>
        <mesh geometry={ANIMAL_GEOS.limb} material={mCoat} position={[0, -0.15, 0]} scale={[0.10, 0.25, 0.11]} />
        <mesh geometry={ANIMAL_GEOS.head} material={mDark} position={[0, -0.28, 0.02]} scale={[0.085, 0.055, 0.10]} />
      </group>
      <group ref={legFR} position={[0.09, 0.30, 0.21]}>
        <mesh geometry={ANIMAL_GEOS.limb} material={mCoat} position={[0, -0.15, 0]} scale={[0.10, 0.25, 0.11]} />
        <mesh geometry={ANIMAL_GEOS.head} material={mDark} position={[0, -0.28, 0.02]} scale={[0.085, 0.055, 0.10]} />
      </group>
      <group ref={legRL} position={[-0.09, 0.30, -0.21]}>
        <mesh geometry={ANIMAL_GEOS.limb} material={mSaddle} position={[0, -0.15, 0]} scale={[0.11, 0.25, 0.12]} />
        <mesh geometry={ANIMAL_GEOS.head} material={mDark} position={[0, -0.28, 0.02]} scale={[0.085, 0.055, 0.10]} />
      </group>
      <group ref={legRR} position={[0.09, 0.30, -0.21]}>
        <mesh geometry={ANIMAL_GEOS.limb} material={mSaddle} position={[0, -0.15, 0]} scale={[0.11, 0.25, 0.12]} />
        <mesh geometry={ANIMAL_GEOS.head} material={mDark} position={[0, -0.28, 0.02]} scale={[0.085, 0.055, 0.10]} />
      </group>
    </group>
  );
});

const CompoundGoatActor3D = memo(function CompoundGoatActor3D({
  waypoints,
  coat,
  scale = 0.86,
  phase = 0,
}: {
  waypoints: Waypoint2D[];
  coat: string;
  scale?: number;
  phase?: number;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const legFL = useRef<THREE.Group>(null);
  const legFR = useRef<THREE.Group>(null);
  const legRL = useRef<THREE.Group>(null);
  const legRR = useRef<THREE.Group>(null);

  const stRef = useRef({
    x: waypoints[0].x,
    z: waypoints[0].z,
    yaw: phase,
    wpIdx: 1 % waypoints.length,
    wait: 2.2 + phase,
    speed: 0,
    gait: phase * 3,
  });

  const perf = useMapPerfProfile();
  const accumRef = useRef(0);
  useFrame(({ clock }, rawDelta) => {
    let dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    if (perf.isMobile || perf.isLowSpec || perf.isSoft) {
      accumRef.current += dt;
      if (accumRef.current < 0.032) return;
      dt = Math.min(0.05, accumRef.current);
      accumRef.current = 0;
    }
    const t = clock.elapsedTime + phase;
    const s = stRef.current;
    const target = waypoints[s.wpIdx];
    const dx = target.x - s.x;
    const dz = target.z - s.z;
    const dist = Math.hypot(dx, dz);

    let isMoving = false;
    if (s.wait > 0) {
      s.wait -= dt;
      s.speed = THREE.MathUtils.damp(s.speed, 0, 7, dt);
    } else if (dist < 0.24) {
      s.wpIdx = (s.wpIdx + 1) % waypoints.length;
      s.wait = 2.8 + ((s.wpIdx * 1.7 + phase) % 3.4);
    } else {
      const targetYaw = Math.atan2(dx, dz);
      s.yaw = shortestAngleDamp(s.yaw, targetYaw, 6, dt);
      s.speed = THREE.MathUtils.damp(s.speed, 0.92, 4.5, dt);
      const step = Math.min(dist, s.speed * dt);
      s.x += (dx / dist) * step;
      s.z += (dz / dist) * step;
      isMoving = s.speed > 0.12;
    }

    const spdRatio = THREE.MathUtils.clamp(s.speed / 0.92, 0, 1);
    if (isMoving) s.gait += dt * 6.5;
    const swing = Math.sin(s.gait) * 0.42 * spdRatio;
    if (rootRef.current) {
      rootRef.current.position.set(s.x, 0.05, s.z);
      rootRef.current.rotation.y = s.yaw;
    }
    if (legFL.current) legFL.current.rotation.x = swing;
    if (legRR.current) legRR.current.rotation.x = swing;
    if (legFR.current) legFR.current.rotation.x = -swing;
    if (legRL.current) legRL.current.rotation.x = -swing;
    if (headRef.current) {
      const graze = !isMoving ? 0.68 + Math.sin(t * 4.5) * 0.11 : -0.14;
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, graze, 4.8, dt);
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, !isMoving ? Math.sin(t * 1.2) * 0.22 : 0, 4.5, dt);
    }
  });

  const mCoat = animalMat(coat, 0.88, "fur");
  const mHorn = animalMat("#27272a", 0.52, "leather");

  return (
    <group ref={rootRef} position={[waypoints[0].x, 0.05, waypoints[0].z]} scale={scale}>
      <mesh geometry={ANIMAL_GEOS.torso} material={mCoat} position={[0, 0.42, 0]} scale={[0.34, 0.34, 0.50]} castShadow />
      <mesh geometry={ANIMAL_GEOS.tail} material={mCoat} position={[0, 0.54, -0.29]} rotation={[-0.65, 0, 0]} scale={[0.09, 0.09, 0.14]} />
      <group ref={headRef} position={[0, 0.54, 0.28]}>
        <mesh geometry={ANIMAL_GEOS.limb} material={mCoat} position={[0, 0.06, 0.05]} rotation={[0.35, 0, 0]} scale={[0.18, 0.19, 0.18]} />
        <mesh geometry={ANIMAL_GEOS.snout} material={mCoat} position={[0, 0.12, 0.18]} scale={[0.17, 0.16, 0.24]} castShadow />
        <mesh geometry={ANIMAL_GEOS.head} material={EYE_MAT} position={[-0.065, 0.15, 0.16]} scale={[0.022, 0.022, 0.022]} />
        <mesh geometry={ANIMAL_GEOS.head} material={EYE_MAT} position={[0.065, 0.15, 0.16]} scale={[0.022, 0.022, 0.022]} />
        <mesh geometry={ANIMAL_GEOS.ear} material={mCoat} position={[-0.10, 0.16, 0.11]} rotation={[0.1, 0, 1.05]} scale={[0.06, 0.12, 0.05]} />
        <mesh geometry={ANIMAL_GEOS.ear} material={mCoat} position={[0.10, 0.16, 0.11]} rotation={[0.1, 0, -1.05]} scale={[0.06, 0.12, 0.05]} />
        <mesh geometry={ANIMAL_GEOS.ear} material={mHorn} position={[-0.055, 0.25, 0.11]} rotation={[-0.42, 0, 0.22]} scale={[0.05, 0.15, 0.05]} />
        <mesh geometry={ANIMAL_GEOS.ear} material={mHorn} position={[0.055, 0.25, 0.11]} rotation={[-0.42, 0, -0.22]} scale={[0.05, 0.15, 0.05]} />
      </group>
      <group ref={legFL} position={[-0.095, 0.30, 0.20]}>
        <mesh geometry={ANIMAL_GEOS.limb} material={mCoat} position={[0, -0.14, 0]} scale={[0.095, 0.23, 0.095]} />
        <mesh geometry={ANIMAL_GEOS.head} material={mHorn} position={[0, -0.27, 0.01]} scale={[0.075, 0.05, 0.085]} />
      </group>
      <group ref={legFR} position={[0.095, 0.30, 0.20]}>
        <mesh geometry={ANIMAL_GEOS.limb} material={mCoat} position={[0, -0.14, 0]} scale={[0.095, 0.23, 0.095]} />
        <mesh geometry={ANIMAL_GEOS.head} material={mHorn} position={[0, -0.27, 0.01]} scale={[0.075, 0.05, 0.085]} />
      </group>
      <group ref={legRL} position={[-0.095, 0.30, -0.20]}>
        <mesh geometry={ANIMAL_GEOS.limb} material={mCoat} position={[0, -0.14, 0]} scale={[0.095, 0.23, 0.095]} />
        <mesh geometry={ANIMAL_GEOS.head} material={mHorn} position={[0, -0.27, 0.01]} scale={[0.075, 0.05, 0.085]} />
      </group>
      <group ref={legRR} position={[0.095, 0.30, -0.20]}>
        <mesh geometry={ANIMAL_GEOS.limb} material={mCoat} position={[0, -0.14, 0]} scale={[0.095, 0.23, 0.095]} />
        <mesh geometry={ANIMAL_GEOS.head} material={mHorn} position={[0, -0.27, 0.01]} scale={[0.075, 0.05, 0.085]} />
      </group>
    </group>
  );
});

const CompoundChickenActor3D = memo(function CompoundChickenActor3D({
  waypoints,
  coat,
  scale = 0.78,
  phase = 0,
}: {
  waypoints: Waypoint2D[];
  coat: string;
  scale?: number;
  phase?: number;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const stRef = useRef({
    x: waypoints[0].x,
    z: waypoints[0].z,
    yaw: phase,
    wpIdx: 1 % waypoints.length,
    wait: 1.5 + phase,
    speed: 0,
    gait: phase * 5,
  });

  const perf = useMapPerfProfile();
  const accumRef = useRef(0);
  useFrame(({ clock }, rawDelta) => {
    let dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    if (perf.isMobile || perf.isLowSpec || perf.isSoft) {
      accumRef.current += dt;
      if (accumRef.current < 0.032) return;
      dt = Math.min(0.05, accumRef.current);
      accumRef.current = 0;
    }
    const t = clock.elapsedTime + phase;
    const s = stRef.current;
    const target = waypoints[s.wpIdx];
    const dx = target.x - s.x;
    const dz = target.z - s.z;
    const dist = Math.hypot(dx, dz);

    let isMoving = false;
    if (s.wait > 0) {
      s.wait -= dt;
      s.speed = THREE.MathUtils.damp(s.speed, 0, 10, dt);
    } else if (dist < 0.16) {
      s.wpIdx = (s.wpIdx + 1) % waypoints.length;
      s.wait = 1.6 + ((s.wpIdx * 1.1 + phase) % 2.2);
    } else {
      s.yaw = shortestAngleDamp(s.yaw, Math.atan2(dx, dz), 9, dt);
      s.speed = THREE.MathUtils.damp(s.speed, 0.95, 7, dt);
      const step = Math.min(dist, s.speed * dt);
      s.x += (dx / dist) * step;
      s.z += (dz / dist) * step;
      isMoving = s.speed > 0.14;
    }

    if (isMoving) s.gait += dt * 13;
    const peck = !isMoving ? Math.pow(Math.max(0, Math.sin(t * 7.2)), 4) : 0;
    const hop = isMoving ? Math.abs(Math.sin(s.gait)) * 0.032 : 0;

    if (rootRef.current) {
      rootRef.current.position.set(s.x, 0.05 + hop, s.z);
      rootRef.current.rotation.y = s.yaw;
    }
    if (bodyRef.current) bodyRef.current.rotation.x = THREE.MathUtils.damp(bodyRef.current.rotation.x, peck * 0.55, 14, dt);
    if (headRef.current) {
      const targetHeadX = isMoving ? Math.sin(s.gait) * 0.22 : peck * 0.95;
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, targetHeadX, 16, dt);
    }
  });

  const mCoat = animalMat(coat, 0.80, "feathers");
  const mBeak = animalMat("#eab308", 0.48, "leather");
  const mComb = animalMat("#dc2626", 0.62, "leather");

  return (
    <group ref={rootRef} position={[waypoints[0].x, 0.05, waypoints[0].z]} scale={scale}>
      <group ref={bodyRef} position={[0, 0.22, 0]}>
        <mesh geometry={ANIMAL_GEOS.head} material={mCoat} scale={[0.23, 0.20, 0.30]} castShadow />
        <mesh geometry={ANIMAL_GEOS.wing} material={mCoat} position={[-0.11, 0.01, -0.01]} rotation={[0.1, 0, -1.25]} scale={[0.18, 0.12, 0.22]} />
        <mesh geometry={ANIMAL_GEOS.wing} material={mCoat} position={[0.11, 0.01, -0.01]} rotation={[0.1, 0, 1.25]} scale={[0.18, 0.12, 0.22]} />
        <mesh geometry={ANIMAL_GEOS.ear} material={mCoat} position={[0, 0.08, -0.17]} rotation={[-0.55, 0, 0]} scale={[0.14, 0.16, 0.10]} />
        <group ref={headRef} position={[0, 0.11, 0.14]}>
          <mesh geometry={ANIMAL_GEOS.head} material={mCoat} position={[0, 0.06, 0.02]} scale={[0.11, 0.14, 0.12]} />
          <mesh geometry={ANIMAL_GEOS.ear} material={mBeak} position={[0, 0.06, 0.095]} rotation={[Math.PI / 2, 0, 0]} scale={[0.055, 0.09, 0.05]} />
          <mesh geometry={ANIMAL_GEOS.comb} material={mComb} position={[0, 0.14, 0.025]} rotation={[0.15, 0, 0]} scale={[0.055, 0.08, 0.09]} />
          <mesh geometry={ANIMAL_GEOS.head} material={EYE_MAT} position={[-0.042, 0.085, 0.055]} scale={[0.016, 0.016, 0.016]} />
          <mesh geometry={ANIMAL_GEOS.head} material={EYE_MAT} position={[0.042, 0.085, 0.055]} scale={[0.016, 0.016, 0.016]} />
        </group>
      </group>
      <mesh geometry={ANIMAL_GEOS.limb} material={mBeak} position={[-0.05, 0.07, 0]} scale={[0.04, 0.13, 0.04]} />
      <mesh geometry={ANIMAL_GEOS.limb} material={mBeak} position={[0.05, 0.07, 0]} scale={[0.04, 0.13, 0.04]} />
    </group>
  );
});

const CompoundBirdFlock3D = memo(function CompoundBirdFlock3D({ count = 5, radius = 14, altitude = 8.5 }: { count?: number; radius?: number; altitude?: number }) {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const wingLRef = useRef<THREE.InstancedMesh>(null);
  const wingRRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => ({
    r: radius * (0.72 + (i % 3) * 0.22),
    alt: altitude + (i % 4) * 1.15,
    spd: 0.26 + (i % 3) * 0.06,
    phase: i * 1.37,
    cw: i % 2 === 0 ? 1 : -1,
    ox: ((i % 3) - 1) * 3.2,
    oz: ((i % 2) - 0.5) * 3.6,
  })), [count, radius, altitude]);

  const perf = useMapPerfProfile();
  const accumRef = useRef(0);
  useFrame(({ clock }, rawDelta) => {
    if (!bodyRef.current || !wingLRef.current || !wingRRef.current) return;
    if (perf.isMobile || perf.isLowSpec || perf.isSoft) {
      accumRef.current += rawDelta;
      if (accumRef.current < 0.032) return;
      accumRef.current = 0;
    }
    const t = clock.elapsedTime;
    dummy.rotation.order = "YXZ";
    for (let i = 0; i < seeds.length; i++) {
      const b = seeds[i];
      const ang = t * b.spd * b.cw + b.phase;
      const x = b.ox + Math.cos(ang) * b.r;
      const z = b.oz + Math.sin(ang) * b.r;
      const y = b.alt + Math.sin(t * 0.8 + b.phase) * 0.7;
      const vx = -Math.sin(ang) * b.cw;
      const vz = Math.cos(ang) * b.cw;
      const yaw = Math.atan2(vx, vz);
      const glide = Math.sin(t * 0.7 + b.phase) > 0.35 ? 0.16 : 1.0;
      const flap = Math.sin(t * 11.2 + b.phase * 2.3) * 0.62 * glide;
      const bank = -0.22 * b.cw;
      const rx = -Math.cos(yaw);
      const rz = Math.sin(yaw);

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, yaw, bank);
      dummy.scale.set(0.12, 0.09, 0.32);
      dummy.updateMatrix();
      bodyRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x - rx * 0.18, y + Math.sin(flap) * 0.09, z - rz * 0.18);
      dummy.rotation.set(0, yaw, bank + flap);
      dummy.scale.set(0.38, 0.12, 0.18);
      dummy.updateMatrix();
      wingLRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + rx * 0.18, y + Math.sin(flap) * 0.09, z + rz * 0.18);
      dummy.rotation.set(0, yaw, bank - flap);
      dummy.scale.set(0.38, 0.12, 0.18);
      dummy.updateMatrix();
      wingRRef.current.setMatrixAt(i, dummy.matrix);
    }
    bodyRef.current.instanceMatrix.needsUpdate = true;
    wingLRef.current.instanceMatrix.needsUpdate = true;
    wingRRef.current.instanceMatrix.needsUpdate = true;
  });

  const birdMat = animalMat("#27303f", 0.72, "feathers");
  return (
    <group name="compound-birds">
      <instancedMesh ref={bodyRef} args={[ANIMAL_GEOS.torso, birdMat, count]} frustumCulled={false} />
      <instancedMesh ref={wingLRef} args={[ANIMAL_GEOS.wing, birdMat, count]} frustumCulled={false} />
      <instancedMesh ref={wingRRef} args={[ANIMAL_GEOS.wing, birdMat, count]} frustumCulled={false} />
    </group>
  );
});

export type CompoundAnimalPreset = "hq" | "police" | "rival" | "confidante";

export const CompoundAnimals3D = memo(function CompoundAnimals3D({
  preset,
  bounds,
}: {
  preset: CompoundAnimalPreset;
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
}) {
  const perf = useMapPerfProfile();
  if (perf.isSoft) return null;
  const lite = perf.isMobile || perf.isLowSpec;
  const minX = bounds?.minX ?? -14.5;
  const maxX = bounds?.maxX ?? 14.5;
  const minZ = bounds?.minZ ?? -11.5;
  const maxZ = bounds?.maxZ ?? 12.0;

  if (preset === "hq") {
    return (
      <group name="hq-compound-animals">
        <CompoundDogActor3D
          waypoints={[{ x: -16.8, z: 12.6 }, { x: -8.5, z: 13.8 }, { x: 4.5, z: 13.5 }, { x: -12.0, z: 14.2 }]}
          coat="#9a6b3d"
          saddle="#241c17"
          collarColor="#ea8c22"
          scale={0.92}
          phase={0.3}
        />
        {!lite && (
          <CompoundDogActor3D
            waypoints={[{ x: 17.2, z: -6.5 }, { x: 17.4, z: 4.2 }, { x: 16.5, z: 11.2 }, { x: 18.0, z: -1.0 }]}
            coat="#6b4b32"
            saddle="#1e1b18"
            collarColor="#dc2626"
            scale={0.88}
            phase={2.1}
          />
        )}
        <CompoundGoatActor3D
          waypoints={[{ x: -17.6, z: -9.0 }, { x: -18.4, z: -3.2 }, { x: -17.2, z: 2.5 }, { x: -18.5, z: -5.4 }]}
          coat="#ece6dc"
          scale={0.9}
          phase={0.8}
        />
        {!lite && (
          <>
            <CompoundGoatActor3D
              waypoints={[{ x: -12.0, z: -13.6 }, { x: -4.2, z: -14.2 }, { x: 3.5, z: -13.8 }, { x: -7.5, z: -14.0 }]}
              coat="#b58b62"
              scale={0.84}
              phase={2.4}
            />
            <CompoundChickenActor3D
              waypoints={[{ x: 16.4, z: -11.2 }, { x: 18.2, z: -9.8 }, { x: 16.8, z: -8.2 }]}
              coat="#f5f2eb"
              phase={0.2}
            />
            <CompoundChickenActor3D
              waypoints={[{ x: 17.8, z: -12.0 }, { x: 16.2, z: -10.5 }, { x: 18.5, z: -8.8 }]}
              coat="#b45309"
              phase={1.7}
            />
            <CompoundChickenActor3D
              waypoints={[{ x: -16.8, z: 6.5 }, { x: -18.2, z: 8.4 }, { x: -16.4, z: 9.8 }]}
              coat="#9a5029"
              phase={3.1}
            />
          </>
        )}
        <CompoundBirdFlock3D count={lite ? 3 : 6} radius={17} altitude={9.5} />
      </group>
    );
  }

  if (preset === "police") {
    return (
      <group name="police-compound-animals">
        <CompoundDogActor3D
          waypoints={[{ x: minX - 1.8, z: maxZ + 1.8 }, { x: -3.5, z: maxZ + 2.2 }, { x: 5.5, z: maxZ + 1.9 }, { x: -8.0, z: maxZ + 2.1 }]}
          coat="#8b5e34"
          saddle="#18181b"
          collarColor="#2563eb"
          scale={0.95}
          phase={0.5}
        />
        {!lite && (
          <>
            <CompoundDogActor3D
              waypoints={[{ x: maxX + 1.8, z: minZ + 2.0 }, { x: maxX + 2.2, z: 3.5 }, { x: maxX + 1.9, z: maxZ - 1.0 }]}
              coat="#5c4028"
              saddle="#111827"
              collarColor="#38bdf8"
              scale={0.92}
              phase={2.2}
            />
            <CompoundGoatActor3D
              waypoints={[{ x: minX - 2.6, z: minZ - 1.8 }, { x: -5.5, z: minZ - 2.4 }, { x: 4.5, z: minZ - 2.1 }]}
              coat="#d9cbb8"
              scale={0.86}
              phase={1.1}
            />
          </>
        )}
        <CompoundBirdFlock3D count={lite ? 3 : 5} radius={15} altitude={9.0} />
      </group>
    );
  }

  if (preset === "rival") {
    return (
      <group name="rival-compound-animals">
        <CompoundDogActor3D
          waypoints={[{ x: minX - 1.9, z: maxZ + 1.7 }, { x: 0, z: maxZ + 2.1 }, { x: maxX + 1.6, z: maxZ + 1.5 }]}
          coat="#3f3229"
          saddle="#111111"
          collarColor="#ef4444"
          scale={0.95}
          phase={0.4}
        />
        {!lite && (
          <>
            <CompoundDogActor3D
              waypoints={[{ x: minX - 2.1, z: minZ + 1.5 }, { x: minX - 2.0, z: maxZ - 1.2 }, { x: minX - 2.6, z: 0 }]}
              coat="#7c4a26"
              saddle="#1c1917"
              collarColor="#f59e0b"
              scale={0.9}
              phase={1.9}
            />
            <CompoundGoatActor3D
              waypoints={[{ x: maxX + 2.1, z: minZ + 1.0 }, { x: maxX + 2.6, z: 2.5 }, { x: maxX + 1.8, z: maxZ - 2.0 }]}
              coat="#ece6dc"
              scale={0.85}
              phase={1.4}
            />
            <CompoundChickenActor3D
              waypoints={[{ x: maxX + 1.7, z: minZ - 1.6 }, { x: maxX - 1.2, z: minZ - 2.2 }, { x: maxX + 0.8, z: minZ - 2.6 }]}
              coat="#b45309"
              phase={0.7}
            />
            <CompoundChickenActor3D
              waypoints={[{ x: minX + 1.0, z: minZ - 1.9 }, { x: minX + 3.2, z: minZ - 2.4 }, { x: minX - 0.5, z: minZ - 2.1 }]}
              coat="#f5f2eb"
              phase={2.5}
            />
          </>
        )}
        <CompoundBirdFlock3D count={lite ? 3 : 5} radius={13} altitude={8.5} />
      </group>
    );
  }

  return (
    <group name="confidante-compound-animals">
      <CompoundDogActor3D
        waypoints={[{ x: minX - 1.6, z: maxZ + 1.5 }, { x: 0.4, z: maxZ + 1.9 }, { x: maxX + 1.4, z: maxZ + 1.4 }]}
        coat="#e2c290"
        saddle="#c79a63"
        collarColor="#ec4899"
        scale={0.76}
        phase={0.6}
      />
      {!lite && (
        <CompoundChickenActor3D
          waypoints={[{ x: maxX + 1.5, z: minZ + 1.2 }, { x: maxX + 2.0, z: 1.8 }, { x: maxX + 1.4, z: maxZ - 1.5 }]}
          coat="#f5f2eb"
          scale={0.72}
          phase={1.2}
        />
      )}
      <CompoundBirdFlock3D count={lite ? 2 : 4} radius={11} altitude={8.0} />
    </group>
  );
});
