import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ArrowLeft, ArrowRight, ShieldAlert, Siren, Trophy, X, Zap } from "lucide-react";
import { useGame } from "../store/game";
import { useRunStore } from "../stores/useRunStore";
import { addCash, recordCash, recordHeatAudit, vaultCap } from "../engine/gameEngine";
import { arrestCrewToNsawam, isHardcoreMode } from "../engine/hardcoreStakes";
import { playArenaBassThud, playCoinClink, playLockdownKlaxon } from "../audio/sfxEngine";
import { toast } from "../lib/toastGate";
import {
  configureVanillaAAARenderer,
  configureVanillaPCSSLight,
  createVanillaAAADecorBundle,
  createVanillaAAAPostPipeline,
} from "../engine/aaa";
import { detectSoftwareWebGL } from "../components/game/minigames/miniGameMapWorld";

const TARGET_DISTANCE_M = 1200;
const ESCAPE_DURATION_SEC = 60;
const LANE_X = [-3.4, 0, 3.4];

interface Obstacle {
  mesh: THREE.Group;
  lane: number;
  z: number;
  kind: "barricade" | "police" | "boost";
  hit: boolean;
}

export default function LockdownEscape3D() {
  const session = useRunStore((s) => s.lockdownEscape);
  const closeLockdownEscape = useRunStore((s) => s.closeLockdownEscape);
  const markEscapeAttempted = useRunStore((s) => s.markEscapeAttempted);
  const pushFeedback = useRunStore((s) => s.pushFeedback);
  const triggerScreenShake = useRunStore((s) => s.triggerScreenShake);
  const applyV3Mutation = useGame((s) => s.applyV3Mutation);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const laneRef = useRef<number>(1);
  const nitroRef = useRef<boolean>(false);
  const finishedRef = useRef<boolean>(false);

  const [hud, setHud] = useState({
    distanceLeft: TARGET_DISTANCE_M,
    timeLeft: ESCAPE_DURATION_SEC,
    integrity: 100,
    policeProximity: 28,
    nitroCharge: 100,
    speedKmh: 92,
  });
  const [outcome, setOutcome] = useState<null | {
    escaped: boolean;
    message: string;
    detail: string;
  }>(null);

  const commitOutcome = useCallback(
    (escaped: boolean, reasonText: string) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const attemptKey = `esc_${session?.arrestUntil || Math.floor(Date.now() / 60000)}`;
      markEscapeAttempted(attemptKey);

      if (escaped) {
        playCoinClink(5);
        applyV3Mutation(
          (draft, now) => {
            const prevHeat = Number(draft.heat || 85);
            draft.heat = 45;
            draft.arrested_until = 0;
            draft.v3_lockdown_escapes_won = Number(draft.v3_lockdown_escapes_won || 0) + 1;
            draft.v3_last_escape_arrest_until = Number(session?.arrestUntil || 0);
            draft.rep = Number(draft.rep || 0) + 120;
            addCash(draft, "dirty", 15000n);
            recordCash(draft, now, 15000, "dirty", "Blockade Escape", "Outran Accra police cordon");
            recordHeatAudit(draft, now, 45 - prevHeat, "Escape", "Safehouse Lockdown Escape", prevHeat, 45, "escape3d");
            if (draft.worldSim?.districts) {
              Object.values(draft.worldSim.districts).forEach((d: any) => {
                if (d?.isLockdown) {
                  d.isLockdown = false;
                  d.heat = Math.min(Number(d.heat || 45), 45);
                }
              });
            }
          },
          { saveImmediate: true }
        );
        pushFeedback("ESCAPED · HEAT 45 · +GH₵15K", "emerald");
        setOutcome({
          escaped: true,
          message: "SAFEHOUSE REACHED — BLOCKADE BROKEN!",
          detail: "Police Heat reset to 45, lockdown cancelled, GH₵0 bail paid, +120 Respect & +GH₵15,000 bonus.",
        });
        toast.success("Escaped the Accra police blockade! Heat reset to 45.");
      } else {
        playLockdownKlaxon();
        triggerScreenShake();
        let penaltyCash = 0;
        let hardcoreArrestName = "";
        applyV3Mutation(
          (draft, now) => {
            const cap = Number(vaultCap(draft) || 0);
            const dirtyNum = Math.max(0, Number(draft.dirty || 0));
            const exposedPocket = Math.max(0, dirtyNum - cap);
            penaltyCash = Math.floor(exposedPocket * 0.05);
            if (penaltyCash > 0) {
              addCash(draft, "dirty", BigInt(-penaltyCash));
              recordCash(draft, now, -penaltyCash, "dirty", "Lockdown Bust", "5% exposed pocket cash seized");
            }
            draft.arrested_until = Math.max(Number(draft.arrested_until || 0), now + 900);
            draft.v3_last_escape_arrest_until = draft.arrested_until;
            if (isHardcoreMode(draft)) {
              const { arrestedCrew } = arrestCrewToNsawam(draft, now, "Failed Lockdown Escape");
              if (arrestedCrew) {
                hardcoreArrestName = arrestedCrew.name;
              }
            }
          },
          { saveImmediate: true }
        );
        pushFeedback(
          hardcoreArrestName
            ? `${hardcoreArrestName} → NSAWAM PRISON`
            : penaltyCash > 0
            ? `-GH₵${penaltyCash.toLocaleString()} SEIZED`
            : "LOCKDOWN 15M",
          "red"
        );
        setOutcome({
          escaped: false,
          message: "INTERCEPTED BY POLICE CONVOY",
          detail: `${reasonText}. 15-minute lockdown applied${penaltyCash > 0 ? ` and GH₵${penaltyCash.toLocaleString()} (5% exposed pocket cash) seized` : ""}${hardcoreArrestName ? `. HARDCORE: ${hardcoreArrestName} arrested and sent to Nsawam Prison (24h)!` : ""}.`,
        });
        toast.error(
          hardcoreArrestName
            ? `Hardcore Bust! ${hardcoreArrestName} sent to Nsawam Prison (24h).`
            : "Intercepted during blockade escape — 15m lockdown applied."
        );
      }
    },
    [applyV3Mutation, markEscapeAttempted, pushFeedback, session?.arrestUntil, triggerScreenShake]
  );

  const steerLeft = useCallback(() => {
    laneRef.current = Math.max(0, laneRef.current - 1);
  }, []);

  const steerRight = useCallback(() => {
    laneRef.current = Math.min(2, laneRef.current + 1);
  }, []);

  useEffect(() => {
    if (!session?.active) return;
    finishedRef.current = false;
    laneRef.current = 1;
    nitroRef.current = false;
    setOutcome(null);
    setHud({
      distanceLeft: TARGET_DISTANCE_M,
      timeLeft: ESCAPE_DURATION_SEC,
      integrity: 100,
      policeProximity: 28,
      nitroCharge: 100,
      speedKmh: 92,
    });
  }, [session?.active, session?.startedAt]);

  useEffect(() => {
    if (!session?.active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") steerLeft();
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") steerRight();
      else if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") nitroRef.current = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") nitroRef.current = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [session?.active, steerLeft, steerRight]);

  useEffect(() => {
    if (!session?.active || !mountRef.current) return;
    const container = mountRef.current;
    const width = Math.max(300, container.clientWidth || window.innerWidth);
    const height = Math.max(280, container.clientHeight || window.innerHeight * 0.65);

    const isSoftwareGl = detectSoftwareWebGL();

    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 1.5));
    renderer.setSize(width, height);
    configureVanillaAAARenderer(renderer, { isSoftwareGl });
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#090d16");
    scene.fog = new THREE.FogExp2("#090d16", 0.014);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.2, 220);
    camera.position.set(0, 5.2, 11.5);
    camera.lookAt(0, 1.2, -16);

    const postPipeline = createVanillaAAAPostPipeline(renderer, scene, camera, width, height, {
      isSoftwareGl,
      isMobile,
    });

    // Lighting with PCSS soft shadows
    const hemi = new THREE.HemisphereLight(0x94a3b8, 0x1e293b, 0.85);
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight(0xfde68a, 1.45);
    dirLight.position.set(12, 22, 14);
    configureVanillaPCSSLight(dirLight, { isSoftwareGl, mapSize: 1024, orthoExtent: 34 });
    scene.add(dirLight);
    const sirenRed = new THREE.PointLight(0xef4444, 4.2, 28);
    const sirenBlue = new THREE.PointLight(0x3b82f6, 4.2, 28);
    sirenRed.position.set(-2.2, 3.2, 10.5);
    sirenBlue.position.set(2.2, 3.2, 10.5);
    scene.add(sirenRed, sirenBlue);

    // Road & sidewalks
    const roadGeo = new THREE.PlaneGeometry(13, 240);
    const roadMat = new THREE.MeshStandardMaterial({ color: "#151923", roughness: 0.72, metalness: 0.16 });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.z = -95;
    road.receiveShadow = true;
    scene.add(road);

    // AAA Roadside Nature, Displaced Boulders, Fractal Trees, Volumetric Shafts, Mist & HDR Lanterns
    const aaaDecor = createVanillaAAADecorBundle({
      treeSpots: [
        [-8.4, 0, -14, 1.35],
        [8.4, 0, -28, 1.4],
        [-8.6, 0, -48, 1.3],
        [8.6, 0, -68, 1.45],
        [-8.4, 0, -92, 1.35],
        [8.4, 0, -118, 1.4],
      ],
      boulderSpots: [
        [-7.6, 0, -8, 0.9],
        [7.7, 0, -20, 1.05],
        [-7.8, 0, -38, 0.95],
        [7.6, 0, -58, 1.0],
        [-7.7, 0, -80, 1.1],
        [7.8, 0, -104, 0.95],
      ],
      lanternSpots: [
        [-7.1, 0, -6],
        [7.1, 0, -24],
        [-7.1, 0, -44],
        [7.1, 0, -64],
        [-7.1, 0, -86],
        [7.1, 0, -108],
      ],
      beamSpots: [
        [-5.2, 4.4, -18, 2.2, 9.5],
        [5.2, 4.4, -46, 2.4, 10.0],
        [-4.8, 4.4, -78, 2.3, 9.5],
      ],
      waterPoolSpots: [
        [-6.8, 0.04, -16, 1.8],
        [6.8, 0.04, -36, 1.8],
      ],
      deckSpots: [
        [-7.6, 0, -24, 0.85],
        [7.6, 0, -48, 0.85],
      ],
      mistBounds: [0, 0.35, -36, 9.5, 4.2, 42],
      beamColor: "#93c5fd",
      lanternColor: "#fbbf24",
      isSoftwareGl,
    });
    scene.add(aaaDecor.group);

    const laneDashGeo = new THREE.BoxGeometry(0.18, 0.04, 3.6);
    const laneDashMat = new THREE.MeshBasicMaterial({ color: "#f5a623" });
    const dashes: THREE.Mesh[] = [];
    for (let i = 0; i < 24; i++) {
      [-1.7, 1.7].forEach((xPos) => {
        const d = new THREE.Mesh(laneDashGeo, laneDashMat);
        d.position.set(xPos, 0.03, 12 - i * 10);
        scene.add(d);
        dashes.push(d);
      });
    }

    // Neo-Noir Obuasi/Accra roadside skyline silhouettes
    const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
    const bldgMats = [
      new THREE.MeshStandardMaterial({ color: "#121826", roughness: 0.75 }),
      new THREE.MeshStandardMaterial({ color: "#1c2436", roughness: 0.7 }),
    ];
    const lampMat = new THREE.MeshStandardMaterial({
      color: "#fbbf24",
      emissive: "#fbbf24",
      emissiveIntensity: 3.4,
      toneMapped: false,
    });
    const buildings: THREE.Mesh[] = [];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const h = 4 + ((i * 7) % 10);
      const mesh = new THREE.Mesh(bldgGeo, bldgMats[i % bldgMats.length]);
      mesh.scale.set(4.5, h, 7);
      mesh.position.set(side * (10.5 + (i % 3) * 1.4), h / 2, 10 - i * 9);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = true;
      scene.add(mesh);
      buildings.push(mesh);

      if (i % 3 === 0) {
        const lamp = new THREE.Mesh(bldgGeo, lampMat);
        lamp.scale.set(0.3, 0.3, 0.3);
        lamp.position.set(side * 7.2, 4.8, 10 - i * 9);
        scene.add(lamp);
        buildings.push(lamp);
      }
    }

    // Player getaway car
    const playerCar = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(1.9, 0.75, 4.1);
    const bodyMat = new THREE.MeshStandardMaterial({ color: "#f5a623", metalness: 0.65, roughness: 0.28 });
    const carBody = new THREE.Mesh(bodyGeo, bodyMat);
    carBody.position.y = 0.65;
    carBody.castShadow = !isSoftwareGl;
    playerCar.add(carBody);
    const cabinGeo = new THREE.BoxGeometry(1.55, 0.55, 2.0);
    const cabinMat = new THREE.MeshStandardMaterial({ color: "#0f172a", metalness: 0.8, roughness: 0.15 });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(0, 1.22, -0.15);
    cabin.castShadow = !isSoftwareGl;
    playerCar.add(cabin);
    const tailMat = new THREE.MeshStandardMaterial({
      color: "#ef4444",
      emissive: "#ef4444",
      emissiveIntensity: 3.6,
      toneMapped: false,
    });
    const tailGeo = new THREE.BoxGeometry(0.45, 0.18, 0.08);
    const tailL = new THREE.Mesh(tailGeo, tailMat);
    tailL.position.set(-0.62, 0.72, 2.08);
    const tailR = new THREE.Mesh(tailGeo, tailMat);
    tailR.position.set(0.62, 0.72, 2.08);
    playerCar.add(tailL, tailR);
    playerCar.position.set(0, 0, 2.2);
    scene.add(playerCar);

    // Safehouse emerald garage beacon (approaches near finish)
    const safehouseGroup = new THREE.Group();
    const archGeo = new THREE.BoxGeometry(12.4, 6.2, 2.4);
    const archMat = new THREE.MeshStandardMaterial({
      color: "#064e3b",
      emissive: "#10b981",
      emissiveIntensity: 2.6,
      roughness: 0.35,
      toneMapped: false,
    });
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.y = 3.1;
    safehouseGroup.add(arch);
    safehouseGroup.position.set(0, 0, -240);
    safehouseGroup.visible = false;
    scene.add(safehouseGroup);

    // Reusable obstacles pool
    const obsBarricadeMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.5, emissive: "#7f1d1d", emissiveIntensity: 0.45 });
    const obsPoliceMat = new THREE.MeshStandardMaterial({ color: "#1e293b", metalness: 0.6, roughness: 0.3 });
    const obsBoostMat = new THREE.MeshBasicMaterial({ color: "#2ecc71" });
    const obsBoxGeo = new THREE.BoxGeometry(2.2, 1.05, 1.1);
    const obsCarGeo = new THREE.BoxGeometry(1.9, 0.9, 3.8);
    const obsBoostGeo = new THREE.BoxGeometry(1.6, 0.14, 3.4);

    const obstacles: Obstacle[] = [];
    const spawnObstacle = (zPos: number) => {
      const roll = Math.random();
      const kind: Obstacle["kind"] = roll < 0.2 ? "boost" : roll < 0.62 ? "barricade" : "police";
      const lane = Math.floor(Math.random() * 3);
      const grp = new THREE.Group();
      if (kind === "boost") {
        const m = new THREE.Mesh(obsBoostGeo, obsBoostMat);
        m.position.y = 0.08;
        grp.add(m);
      } else if (kind === "barricade") {
        const m = new THREE.Mesh(obsBoxGeo, obsBarricadeMat);
        m.position.y = 0.55;
        grp.add(m);
      } else {
        const m = new THREE.Mesh(obsCarGeo, obsPoliceMat);
        m.position.y = 0.65;
        grp.add(m);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.3), obsBarricadeMat);
        bar.position.y = 1.25;
        grp.add(bar);
      }
      grp.position.set(LANE_X[lane], 0, zPos);
      scene.add(grp);
      obstacles.push({ mesh: grp, lane, z: zPos, kind, hit: false });
    };

    for (let i = 0; i < 8; i++) {
      spawnObstacle(-38 - i * 24);
    }

    let distanceLeft = TARGET_DISTANCE_M;
    let timeLeft = ESCAPE_DURATION_SEC;
    let integrity = 100;
    let policeProximity = 28;
    let nitroCharge = 100;
    let carX = 0;
    let lastTs = performance.now();
    let hudAccum = 0;
    let rafId = 0;

    const handleResize = () => {
      if (!mountRef.current) return;
      const w = Math.max(300, mountRef.current.clientWidth);
      const h = Math.max(260, mountRef.current.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      postPipeline.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTs) / 1000));
      lastTs = nowMs;

      if (finishedRef.current) {
        postPipeline.render(nowMs * 0.001, dt, { nightFactor: 0.92, bloomStrength: 0.36 });
        return;
      }

      const usingNitro = nitroRef.current && nitroCharge > 4;
      if (usingNitro) nitroCharge = Math.max(0, nitroCharge - dt * 36);
      else nitroCharge = Math.min(100, nitroCharge + dt * 14);

      const speedMps = usingNitro ? 34 : 23;
      distanceLeft = Math.max(0, distanceLeft - speedMps * dt);
      timeLeft = Math.max(0, timeLeft - dt);
      policeProximity = Math.max(
        6,
        Math.min(100, policeProximity + (usingNitro ? -10 : 1.45) * dt)
      );

      // Smooth lane interpolation
      const targetX = LANE_X[laneRef.current];
      carX += (targetX - carX) * Math.min(1, dt * 11);
      playerCar.position.x = carX;
      playerCar.rotation.z = (carX - targetX) * 0.08;

      // Scroll lane dashes and buildings
      const scrollZ = speedMps * 1.45 * dt;
      for (let i = 0; i < dashes.length; i++) {
        dashes[i].position.z += scrollZ;
        if (dashes[i].position.z > 16) dashes[i].position.z -= 240;
      }
      for (let i = 0; i < buildings.length; i++) {
        buildings[i].position.z += scrollZ;
        if (buildings[i].position.z > 20) buildings[i].position.z -= 234;
      }

      // Flashing police siren lights behind player
      const flash = Math.sin(nowMs * 0.018);
      sirenRed.intensity = flash > 0 ? 5.2 : 0.8;
      sirenBlue.intensity = flash <= 0 ? 5.2 : 0.8;

      // Show Safehouse Garage approaching in the final 140m
      if (distanceLeft < 140) {
        safehouseGroup.visible = true;
        safehouseGroup.position.z = -distanceLeft * 0.85;
      }

      // Move obstacles & check collisions
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        o.z += scrollZ * (o.kind === "police" ? 0.82 : 1.0);
        o.mesh.position.z = o.z;

        if (!o.hit && Math.abs(o.z - playerCar.position.z) < 2.35 && Math.abs(LANE_X[o.lane] - carX) < 1.35) {
          o.hit = true;
          if (o.kind === "boost") {
            nitroCharge = Math.min(100, nitroCharge + 35);
            policeProximity = Math.max(5, policeProximity - 14);
            distanceLeft = Math.max(0, distanceLeft - 45);
            playCoinClink(2);
          } else {
            integrity = Math.max(0, integrity - (o.kind === "police" ? 26 : 20));
            policeProximity = Math.min(100, policeProximity + 18);
            playArenaBassThud(true);
            camera.position.x = (Math.random() - 0.5) * 0.5;
          }
        }

        if (o.z > 18) {
          o.z = -175 - Math.random() * 25;
          o.lane = Math.floor(Math.random() * 3);
          o.hit = false;
          o.mesh.position.set(LANE_X[o.lane], 0, o.z);
        }
      }

      aaaDecor.update(nowMs * 0.001, dt, 0.92);
      camera.position.x += (carX * 0.25 - camera.position.x) * Math.min(1, dt * 6);
      postPipeline.render(nowMs * 0.001, dt, { nightFactor: 0.92, bloomStrength: 0.38 });

      if (distanceLeft <= 0) {
        commitOutcome(true, "Safehouse reached");
      } else if (integrity <= 0) {
        commitOutcome(false, "Getaway vehicle wrecked");
      } else if (policeProximity >= 100) {
        commitOutcome(false, "Boxed in by police interceptors");
      } else if (timeLeft <= 0) {
        commitOutcome(false, "City cordon sealed before arrival");
      }

      hudAccum += dt;
      if (hudAccum >= 0.08 || finishedRef.current) {
        hudAccum = 0;
        setHud({
          distanceLeft: Math.round(distanceLeft),
          timeLeft: Math.ceil(timeLeft),
          integrity: Math.round(integrity),
          policeProximity: Math.round(policeProximity),
          nitroCharge: Math.round(nitroCharge),
          speedKmh: Math.round(speedMps * 3.8),
        });
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      postPipeline.dispose();
      aaaDecor.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else if (mesh.material) mesh.material.dispose();
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      container.innerHTML = "";
    };
  }, [session?.active, session?.startedAt, commitOutcome]);

  if (!session?.active || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[165] flex flex-col bg-[#070A12] text-zinc-100 select-none"
      role="dialog"
      aria-modal="true"
      data-testid="lockdown-escape-3d"
    >
      {/* Top Neo-Noir Telemetry Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#0D111A] px-3 py-2.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Siren className="h-4 w-4 text-rose-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400 truncate">
              RUN THE BLOCKADE · ACCRA CORRIDOR
            </div>
            <div className="text-[11px] font-mono text-zinc-400 tabular-nums">
              {hud.distanceLeft}m to Safehouse · {hud.timeLeft}s · {hud.speedKmh} km/h
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!finishedRef.current) commitOutcome(false, "Surrendered to patrol");
            closeLockdownEscape();
          }}
          className="flex h-8 items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 text-[11px] font-bold uppercase text-zinc-300 hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          <X className="h-3.5 w-3.5" />
          <span>{outcome ? "Close" : "Surrender"}</span>
        </button>
      </div>

      {/* Vital Meters Strip */}
      <div className="grid grid-cols-3 gap-2 bg-[#0B0F18] px-3 py-2 border-b border-white/10 shrink-0">
        <div>
          <div className="flex items-center justify-between text-[10px] font-mono uppercase text-zinc-400">
            <span>Vehicle</span>
            <span className="tabular-nums text-emerald-400 font-bold">{hud.integrity}%</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${hud.integrity}%`,
                backgroundColor: hud.integrity > 45 ? "#2ECC71" : "#E74C3C",
              }}
            />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between text-[10px] font-mono uppercase text-zinc-400">
            <span>Police Close</span>
            <span className="tabular-nums text-rose-400 font-bold">{hud.policeProximity}%</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-rose-500 transition-all duration-100"
              style={{ width: `${hud.policeProximity}%` }}
            />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between text-[10px] font-mono uppercase text-zinc-400">
            <span>Nitro</span>
            <span className="tabular-nums text-amber-400 font-bold">{hud.nitroCharge}%</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-amber-400 transition-all duration-100"
              style={{ width: `${hud.nitroCharge}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3D WebGL Viewport */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <div ref={mountRef} className="h-full w-full" />

        {/* Outcome Overlay */}
        {outcome && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#060910]/90 p-4">
            <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#101521] p-5 text-center space-y-3 shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/5 border border-white/10">
                {outcome.escaped ? (
                  <Trophy className="h-6 w-6 text-emerald-400" />
                ) : (
                  <ShieldAlert className="h-6 w-6 text-rose-400" />
                )}
              </div>
              <h3 className={`font-display text-lg uppercase tracking-wide ${outcome.escaped ? "text-emerald-400" : "text-rose-400"}`}>
                {outcome.message}
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed">{outcome.detail}</p>
              <button
                type="button"
                onClick={closeLockdownEscape}
                data-testid="lockdown-escape-finish-btn"
                className="w-full rounded-lg bg-[#F5A623] py-2.5 text-xs font-black uppercase tracking-wider text-[#0B0E14] hover:brightness-105"
              >
                Return to City
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch & Desktop Controls Bar */}
      <div className="grid grid-cols-3 gap-2 border-t border-white/10 bg-[#0D111A] p-3 shrink-0">
        <button
          type="button"
          onPointerDown={steerLeft}
          className="flex h-12 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#161C2A] text-xs font-black uppercase text-zinc-100 active:bg-amber-500 active:text-black"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Left</span>
        </button>
        <button
          type="button"
          onPointerDown={() => {
            nitroRef.current = true;
          }}
          onPointerUp={() => {
            nitroRef.current = false;
          }}
          onPointerLeave={() => {
            nitroRef.current = false;
          }}
          className="flex h-12 items-center justify-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 text-xs font-black uppercase text-amber-300 active:bg-amber-400 active:text-black"
        >
          <Zap className="h-4 w-4" />
          <span>Nitro</span>
        </button>
        <button
          type="button"
          onPointerDown={steerRight}
          className="flex h-12 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#161C2A] text-xs font-black uppercase text-zinc-100 active:bg-amber-500 active:text-black"
        >
          <span>Right</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>,
    document.body
  );
}
