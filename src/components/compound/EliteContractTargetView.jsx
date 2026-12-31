import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Crown, Layers, Lock, Maximize2, MessageSquare, Minimize2, Scan, Sparkles, Swords, X } from "lucide-react";
import {
  CompoundCameraControls,
  CompoundDock,
  CompoundDockButton,
  CompoundIconButton,
  CompoundToolbarDivider,
  CompoundToolbarGroup,
} from "./CompoundHudKit";
import { toast } from "../../lib/toastGate";
import { useGamePick } from "../../store/game";
import { useNow } from "../../hooks/useNow";
import { cedi } from "../../lib/fmt";
import { Portrait } from "../game/v9";
import BottomSheet from "../game/BottomSheet";
import { WorldPinAnchor } from "../three/MapPinGlyph";
import {DEFAULT_ISO_PITCH, DEFAULT_ISO_YAW, FlatHQStudioRig,} from "./CompoundHQScene3D";
import { FlatHQNeighborhood3D } from "./FlatHQNeighborhood3D";
import {
  CompactCompoundShell3D,
  FlatHQWallsAndDoors3D,
  FlatRoomBlock3D,
  Jerrycan3D,
  OilDrum3D,
  TrashBagCluster3D,
  TireStack3D,
  MilkCrate3D,
  GhanaMustGoBag3D,
  PlasticChair3D,
  CardboardStack3D,
  ContrabandCrate3D,
  BlackMarketStash3D,
  AnimatedDieselGenset3D,
} from "./FlatHQFloorplan3D";
import { InnerBlockCityContext3D } from "./InnerBlockCityContext3D";
import {RIVAL_CORE_BOUNDS, RIVAL_CORE_PILASTERS, RIVAL_CORE_ROOMS, RIVAL_CORE_WALLS,} from "./rivalBaseData";
import {EmpireDioramaCanvas, EmpireNeonSign3D, StaticMatrixFreezer, getEmpireAtmosphere,} from "./EmpireBuilding3DKit";
import VoxelPerson from "../three/VoxelPerson";
import { useFrame, useThree } from "@react-three/fiber";
import {
  ELITE_BOUNTY_UPDATED_EVENT,
  getCurrentWeekKey,
  getEliteContractPlotNumber,
  getEliteContractZoneMap,
  getEliteWeaponDef,
  getWeeklyEliteBosses,
  isEliteContractTurfUnlocked,
  loadWeeklyBountyClaims,
  markWeeklyBountyDefeated,
} from "../../data/eliteBountyData";
import { GHANA_STREET_NAMES } from "../../data/gameData";
import { getActiveEliteBountyBoss } from "../../lib/archrivalSuccession";
import * as THREE from "three";
function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {hash = (hash << 5) - hash + str.charCodeAt(i); hash |= 0;}
  return hash;
}
function getProceduralEliteDetails(bossId, weekKey) {
  const h = Math.abs(hashCode(bossId + weekKey));
  const scenarios = [
    "With family at upscale Osu terrace dinner",
    "With girlfriend at private rooftop cocktail party",
    "Exclusive private party with inner circle associates",
    "Secret syndicate summit behind closed doors",
    "VIP birthday celebration at luxury Cantonments mansion",
  ];
  const turfs = [
    "Osu Strip",
    "Cantonments",
    "Makola Market",
    "Tema Harbour",
    "Airport Residential",
    "East Legon",
    "Jamestown",
    "Labone",
    "Labadi Beach",
    "Circle Overhead",
    "Koforidua Plaza",
    "Kumasi Adum",
    "Zongo Lanes",
    "Dockside",
  ];
  const contacts = ["Kwame 'Wire' (Street Informant)", "Esi (Nightclub Hostess & Spotter)", "Kofi 'Sniper' (Backstreet Scout)", "Ama (Syndicate Courier)", "Nii 'Ghost' (Underworld Broker)",];
  const backstreets = [
    "Dark alley behind Osu Night Market",
    "Abandoned warehouse dock 4, Tema Port",
    "Backstreet gambling den off Makola Market",
    "Private underground cellar behind Cantonments villa",
    "Secret courtyard near Jamestown lighthouse",
  ];
  return {socialScenario: scenarios[h % scenarios.length], turfLocation: turfs[(h >> 3) % turfs.length], contactName: contacts[(h >> 6) % contacts.length], backstreet: backstreets[(h >> 9) % backstreets.length],};
}
function EliteCameraController({ camRef, onFacingKeyChange }) {
  const { camera, size } = useThree();
  const smoothRef = useRef({cx: camRef.current.x, cz: camRef.current.y, dist: 34, yaw: camRef.current.yaw ?? DEFAULT_ISO_YAW, pitch: camRef.current.pitch ?? DEFAULT_ISO_PITCH, initialized: false,});
  const facingKeyRef = useRef("");
  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, Math.max(0.001, rawDelta || 0.016));
    const persp = camera;
    const fovRad = ((persp.fov || 24) * Math.PI) / 180;
    const aspect = Math.max(0.45, size.width / Math.max(1, size.height));
    const vHalfTan = Math.tan(fovRad * 0.5);
    const hHalfTan = vHalfTan * aspect;
    const cam = camRef.current;
    const targetYaw = cam.yaw ?? DEFAULT_ISO_YAW;
    const targetPitch = cam.pitch ?? DEFAULT_ISO_PITCH;
    const spanW = 24.5 * Math.abs(Math.cos(targetYaw)) + 16.5 * Math.abs(Math.sin(targetYaw)) + 2.5;
    const spanD = 24.5 * Math.abs(Math.sin(targetYaw)) + 16.5 * Math.abs(Math.cos(targetYaw)) + 2.3;
    const projectedH = spanD * Math.sin(targetPitch) + 4.5;
    const fitDist = Math.max((projectedH * 0.5) / vHalfTan, (spanW * 0.5) / hHalfTan);
    const targetCx = cam.x || 0;
    const targetCz = cam.y || 0;
    const targetDist = Math.max(11, Math.min(185, fitDist / Math.max(0.5, cam.zoom || 1.45)));
    const sm = smoothRef.current;
    if (!sm.initialized) {
      sm.cx = targetCx;
      sm.cz = targetCz;
      sm.dist = targetDist;
      sm.yaw = targetYaw;
      sm.pitch = targetPitch;
      sm.initialized = true;
    } else {
      sm.cx = THREE.MathUtils.damp(sm.cx, targetCx, 10, dt);
      sm.cz = THREE.MathUtils.damp(sm.cz, targetCz, 10, dt);
      sm.dist = THREE.MathUtils.damp(sm.dist, targetDist, 9, dt);
      sm.yaw = THREE.MathUtils.damp(sm.yaw, targetYaw, 8.5, dt);
      sm.pitch = THREE.MathUtils.damp(sm.pitch, targetPitch, 8.5, dt);
    }
    const horiz = sm.dist * Math.cos(sm.pitch);
    const camX = sm.cx + Math.sin(sm.yaw) * horiz;
    const camY = 0.7 + Math.sin(sm.pitch) * sm.dist;
    const camZ = sm.cz + Math.cos(sm.yaw) * horiz;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(sm.cx, 0.7, sm.cz);
    const sx = Math.sin(sm.yaw);
    const cz = Math.cos(sm.yaw);
    const nextKey = `${cz < -0.15 ? 1 : 0}${cz > 0.15 ? 1 : 0}${sx < -0.15 ? 1 : 0}${sx > 0.15 ? 1 : 0}`;
    if (nextKey !== facingKeyRef.current) {facingKeyRef.current = nextKey; if (onFacingKeyChange) onFacingKeyChange(nextKey);}
  });
  return null;
}
const _projVec = new THREE.Vector3();
const _worldVec = new THREE.Vector3();
function EliteBossPinProjector({ bossPosRef, pinElRef }) {
  const { camera, size } = useThree();
  useFrame(() => {
    const el = pinElRef?.current;
    const pos = bossPosRef?.current;
    if (!el || !pos) return;
    const w = size.width;
    const h = size.height;
    if (w <= 0 || h <= 0) return;
    _worldVec.set(pos.x, (pos.y ?? 0.05) + 2.05, pos.z);
    const dist = camera.position.distanceTo(_worldVec);
    _projVec.copy(_worldVec).project(camera);
    const inFront = _projVec.z >= -1 && _projVec.z <= 1;
    const px = (_projVec.x * 0.5 + 0.5) * w;
    const py = (-_projVec.y * 0.5 + 0.5) * h;
    const inView = inFront && px > -40 && px < w + 40 && py > 20 && py < h - 20;
    if (!inView) {
      el.style.opacity = "0";
      el.style.pointerEvents = "none";
      return;
    }
    const depthScale = Math.max(0.86, Math.min(1.15, 1.20 - dist * 0.009));
    el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%) scale(${depthScale.toFixed(3)})`;
    el.style.opacity = "1";
    el.style.pointerEvents = "auto";
  });
  return null;
}
function WanderingCharacter3D({look, isBoss, onSelect, accent, livePosRef, waypoints = [{ x: 0, z: -7.5 }, { x: -3.5, z: -8.5 }, { x: 2.0, z: -7.0 }, { x: -6.5, z: -8.0 }],}) {
  const groupRef = useRef();
  const wpIdxRef = useRef(0);
  const posRef = useRef({x: waypoints[0]?.x ?? 0, z: waypoints[0]?.z ?? -7.5, rotY: 0, speed: 0.85,});
  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const p = posRef.current;
    const targetWp = waypoints[wpIdxRef.current % waypoints.length];
    const dx = targetWp.x - p.x;
    const dz = targetWp.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.35) {wpIdxRef.current = (wpIdxRef.current + 1) % waypoints.length;} else {
      const angle = Math.atan2(dx, dz);
      p.rotY = angle;
      p.x += Math.sin(angle) * p.speed * dt;
      p.z += Math.cos(angle) * p.speed * dt;
    }
    if (groupRef.current) {groupRef.current.position.set(p.x, 0.05, p.z); groupRef.current.rotation.y = p.rotY;}
    if (isBoss && livePosRef) {livePosRef.current = { x: p.x, y: 0.05, z: p.z };}
  });
  return (
    <group ref={groupRef} position={[waypoints[0]?.x ?? 0, 0.05, waypoints[0]?.z ?? -7.5]} onClick={(e) => {if (isBoss && onSelect) {e.stopPropagation(); onSelect();}}} className={isBoss ? "cursor-pointer" : undefined} >
      <VoxelPerson look={look} pose="walk" scale={0.92} />
      {isBoss && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}> <ringGeometry args={[0.38, 0.55, 24]} /> <meshBasicMaterial color={accent || "#f59e0b"} transparent opacity={0.5} side={THREE.DoubleSide} /> </mesh>
      )}
    </group>
  );
}
function EliteAlleyProps3D({ isNight }) {
  return (
    <group>
      <OilDrum3D p={[6.2, 0, 1.8]} burning color="#475569" />
      <PlasticChair3D p={[5.4, 0, 1.4]} color="#1e40af" rotY={1.2} />
      <PlasticChair3D p={[7.0, 0, 1.3]} color="#b91c1c" rotY={-1.2} />
      <MilkCrate3D p={[6.2, 0, 0.9]} color="#dc2626" withBottles />
      <Jerrycan3D p={[5.5, 0, 2.4]} color="#eab308" rotY={0.4} />
      <Jerrycan3D p={[6.7, 0, 2.3]} color="#ef4444" rotY={-0.3} />
      <BlackMarketStash3D p={[8.6, 0, 1.6]} rotY={-0.35} />
      <ContrabandCrate3D p={[6.8, 0, 4.4]} rotY={0.25} />
      <ContrabandCrate3D p={[5.2, 0, 4.0]} rotY={-0.2} />
      <TireStack3D p={[4.8, 0, 5.2]} count={4} />
      <TireStack3D p={[9.8, 0, 4.8]} count={3} />
      <GhanaMustGoBag3D p={[7.4, 0, 4.8]} rotY={0.6} />
      <TrashBagCluster3D p={[10.0, 0, 5.2]} />
      <AnimatedDieselGenset3D p={[9.2, 0, -2.8]} isNight={isNight} />
      <OilDrum3D p={[8.0, 0, -1.6]} rusted />
      <TireStack3D p={[10.4, 0, -4.5]} count={3} />
      <CardboardStack3D p={[7.8, 0, -4.8]} rotY={0.4} />
      <OilDrum3D p={[-12.0, 0, -1.5]} burning color="#334155" />
      <ContrabandCrate3D p={[-11.8, 0, 3.2]} rotY={-0.3} />
      <TrashBagCluster3D p={[-12.2, 0, 1.0]} />
      <TireStack3D p={[-11.6, 0, 4.8]} count={3} />
      <Jerrycan3D p={[-12.0, 0, -3.2]} color="#eab308" />
      <GhanaMustGoBag3D p={[-10.8, 0, 3.8]} rotY={-0.5} />
    </group>
  );
}
function EliteTargetDioramaScene({ boss, details, camRef, wallMode, onSelectBoss, bossPosRef, pinElRef }) {
  const accent = boss.accentColor || "#f59e0b";
  const atmo = getEmpireAtmosphere(14, "clear");
  const livePosMapRef = useRef(new Map());
  const [facingKey, setFacingKey] = useState("0101");
  const hideN = facingKey[0] === "1";
  const hideS = facingKey[1] === "1";
  const hideW = facingKey[2] === "1";
  const hideE = facingKey[3] === "1";
  const companionLook1 = useMemo(() => ({skin: "#5a3825", hair: "afro", hairColor: "#111", outfit: { top: "#27272a", bottom: "#18181b", shoes: "#3f3f46" }, glasses: "none", facial: "none", accessory: "none",}), []);
  const companionLook2 = useMemo(() => ({skin: "#402212", hair: "buzz", hairColor: "#111", outfit: { top: "#1e293b", bottom: "#0f172a", shoes: "#334155" }, glasses: "shades", facial: "goatee", accessory: "none",}), []);
  return (
    <group>
      <EliteCameraController camRef={camRef} onFacingKeyChange={setFacingKey} />
      <EliteBossPinProjector bossPosRef={bossPosRef} pinElRef={pinElRef} />
      <FlatHQStudioRig isNight={atmo.isNight} isGolden={atmo.isGolden} isDawn={atmo.isDawn} isRaining={atmo.isRaining} isStorm={atmo.isStorm} />
      <FlatHQNeighborhood3D isNight={atmo.isNight} highHeat={false} />
      <StaticMatrixFreezer freezeKey={`elite_ctx_${accent}_${atmo.isNight}`}><InnerBlockCityContext3D variant="syndicate" accentColor={accent} bounds={RIVAL_CORE_BOUNDS} isNight={atmo.isNight} /></StaticMatrixFreezer>
      <StaticMatrixFreezer freezeKey={`elite_sh_${atmo.isNight}_${atmo.isLit}`}>
        <CompactCompoundShell3D
          minX={RIVAL_CORE_BOUNDS.minX}
          maxX={RIVAL_CORE_BOUNDS.maxX}
          minZ={RIVAL_CORE_BOUNDS.minZ}
          maxZ={RIVAL_CORE_BOUNDS.maxZ}
          pilasters={RIVAL_CORE_PILASTERS}
          isNight={atmo.isNight}
          isLit={atmo.isLit}
          variant="syndicate"
        />
      </StaticMatrixFreezer>
      <EmpireNeonSign3D position={[0, 2.62, RIVAL_CORE_BOUNDS.minZ - 0.1]} width={7.8} height={0.9} label={`${boss.name.toUpperCase()} · ${details.turfLocation.toUpperCase()}`} textHex="#fff7ed" borderHex={accent} />
      <FlatHQWallsAndDoors3D wallMode={wallMode} hideN={hideN} hideS={hideS} hideW={hideW} hideE={hideE} livePosMapRef={livePosMapRef} walls={RIVAL_CORE_WALLS} />
      {RIVAL_CORE_ROOMS.map((room) => (<FlatRoomBlock3D key={room.id} room={room} selected={false} isNight={atmo.isNight} onClick={() => {}} />))}
      <EliteAlleyProps3D isNight={atmo.isNight} />
      <WanderingCharacter3D
        look={boss.look}
        gender={boss.gender}
        isBoss={true}
        onSelect={onSelectBoss}
        livePosRef={bossPosRef}
        accent={accent}
        waypoints={[{ x: -0.8, z: -3.2 }, { x: 1.8, z: -2.8 }, { x: 5.6, z: -3.0 }, { x: -1.2, z: 2.2 }, { x: 5.8, z: 1.8 },]}
      />
      <WanderingCharacter3D look={companionLook1} gender="female" isBoss={false} waypoints={[{ x: -7.8, z: -2.8 }, { x: -8.0, z: 2.4 }, { x: -3.0, z: 3.2 },]} />
      <WanderingCharacter3D look={companionLook2} gender="male" isBoss={false} waypoints={[{ x: 6.0, z: 1.6 }, { x: 7.2, z: 4.2 }, { x: 6.8, z: 7.2 },]} />
    </group>
  );
}
export default function EliteContractTargetView({bossId, siteKey, onClose, embedded = true,}) {
  const { player: p, derived: d, openTacticalArena } = useGamePick("player", "derived", "openTacticalArena");
  const now = useNow();
  const weekKey = getCurrentWeekKey(now);
  const weeklyBosses = useMemo(
    () => getWeeklyEliteBosses(now).map((b) => getActiveEliteBountyBoss(p, b)),
    [weekKey, p?.archrival_succession] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const resolvedBossId = bossId || (String(siteKey || "").startsWith("elite_bounty_") ? String(siteKey).slice("elite_bounty_".length) : null) || weeklyBosses[0]?.id;
  const boss = useMemo(() => weeklyBosses.find((b) => b.id === resolvedBossId) || weeklyBosses[0], [weeklyBosses, resolvedBossId]);
  const [claims, setClaims] = useState(() => loadWeeklyBountyClaims(p?.user_id, weekKey));
  useEffect(() => {
    setClaims(loadWeeklyBountyClaims(p?.user_id, weekKey));
    const onUpdated = () => setClaims(loadWeeklyBountyClaims(p?.user_id, weekKey));
    window.addEventListener(ELITE_BOUNTY_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(ELITE_BOUNTY_UPDATED_EVENT, onUpdated);
  }, [p?.user_id, weekKey]);
  const isLockedThisWeek = Boolean(claims[boss?.id]);
  const zoneMap = useMemo(() => getEliteContractZoneMap(weeklyBosses, weekKey), [weeklyBosses, weekKey]);
  const assignedZoneId = boss?.id ? zoneMap[boss.id] || "zone_21" : "zone_21";
  const assignedPlotNumber = getEliteContractPlotNumber(assignedZoneId);
  const assignedTurfName = GHANA_STREET_NAMES[assignedPlotNumber - 1] || `Plot #${assignedPlotNumber}`;
  const isTurfLocked = !isEliteContractTurfUnlocked(p, assignedZoneId);
  const details = useMemo(() => getProceduralEliteDetails(boss?.id || "elite", weekKey), [boss?.id, weekKey]);
  const weaponDef = getEliteWeaponDef(boss?.weaponId);
  const [isFS, setIsFS] = useState(false);
  const [activePopup, setActivePopup] = useState(null);
  const [wallMode, setWallMode] = useState("see_through");
  const camRef = useRef({ x: 0, y: 0, zoom: 1.45, yaw: DEFAULT_ISO_YAW, pitch: DEFAULT_ISO_PITCH });
  const dragRef = useRef({ isDragging: false, startX: 0, startY: 0, startYaw: DEFAULT_ISO_YAW, startPitch: DEFAULT_ISO_PITCH });
  const bossPinElRef = useRef(null);
  const bossPosRef = useRef({ x: -0.8, y: 0.05, z: -3.2 });
  const handlePointerDown = (e) => {dragRef.current = {isDragging: true, startX: e.clientX, startY: e.clientY, startYaw: camRef.current.yaw, startPitch: camRef.current.pitch,};};
  const handlePointerMove = (e) => {
    if (!dragRef.current.isDragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    camRef.current.yaw = dragRef.current.startYaw - dx * 0.008;
    camRef.current.pitch = Math.max(0.35, Math.min(1.2, dragRef.current.startPitch + dy * 0.005));
  };
  const handlePointerUp = () => {dragRef.current.isDragging = false;};
  const handleWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    camRef.current.zoom = Math.max(0.65, Math.min(3.5, camRef.current.zoom * factor));
  };
  const handleChallenge = useCallback(() => {
    if (d?.is_arrested) {toast.error("You are currently locked up in police custody. Post bail before hunting elite contracts."); return;}
    if (isTurfLocked) {toast.error(`Unlock Plot #${assignedPlotNumber} (${assignedTurfName}) on the map first to execute this Elite Contract.`); return;}
    if (isLockedThisWeek) {toast.error(`Contract on cooldown. ${boss.name} has evaded until the daily reset.`); return;}
    const enemyGear = boss.loadout && Object.keys(boss.loadout).length > 0 ? boss.loadout : weaponDef ? { [weaponDef.slot]: weaponDef } : {};
    openTacticalArena({
      kind: "elite_bounty",
      rivalId: boss.id,
      bountyBossId: boss.id,
      weekKey,
      title: `Elite Hit: ${boss.name} (${details.turfLocation})`,
      enemyName: boss.name,
      enemyBoss: `${boss.tierLabel} · ${boss.faction}`,
      enemyPower: boss.power,
      enemyTraits: boss.traits,
      enemyLook: boss.look,
      enemyGender: boss.gender,
      enemyGear,
      enemyStats: boss.stats,
      cosmeticWeaponId: boss.weaponId,
      cosmeticWeaponName: weaponDef?.name || boss.cosmeticTag,
      rewardPreview: `${cedi(boss.dirtyReward)} Dirty Cash Bounty + ${weaponDef?.name || "Cosmetic Weapon"} + 20% Corpse Loot on Kill`,
      isBossOfWeek: true,
      actionType: "claim_elite_bounty",
      actionPayload: {bossId: boss.id, bossName: boss.name, tier: boss.tier || 1, weaponId: boss.weaponId, dirtyReward: boss.dirtyReward, cleanReward: 0, weekKey,},
      onConfirmCallback: (res) => {
        if (res?.permadeath) {toast.error(`KIA (Permadeath): ${res.permadeath.name} was killed in action!`);}
        if (res?.successor) {toast.warning(`Archrival Succession: ${res.successor.successorName} stepped up to replace ${boss.name}!`);}
        if (res?.corpseLoot) {toast.success(`Corpse Looted: ${res.corpseLoot.name} (${String(res.corpseLoot.slot || "").toUpperCase()})!`);}
        if (res?.won) {
          const updated = markWeeklyBountyDefeated(p?.user_id, boss.id, boss.weaponId, weekKey);
          setClaims(updated);
          onClose?.();
          toast.success(`Elite contract completed on ${boss.name}! Unlocked ${weaponDef?.name || "Cosmetic Weapon"}!`);
        } else if (res?.isDraw) {toast.info(`Standoff vs ${boss.name}. Regroup and strike again.`);} else if (Array.isArray(res?.arrested) && res.arrested.length > 0) {
          const names = res.arrested.map((a) => a.name).join(", ");
          toast.error(`Police arrested ${names} for ${res.arrestHours || 8}h after failed Tier ${res.tier || boss.tier || 1} Elite Contract!`);
        } else {toast.error(`Repelled by ${boss.name}. Police moved in on the scene.`);}
      },
    });
  }, [d?.is_arrested, isLockedThisWeek, boss, weaponDef, details, weekKey, openTacticalArena, p?.user_id]);
  const handleSelectBoss = useCallback(() => {handleChallenge();}, [handleChallenge]);
  const isFullscreenOverlay = !embedded || isFS;
  if (!boss) return null;
  if (isTurfLocked) {
    const lockedNode = (
      <div
        className={
          isFullscreenOverlay
            ? "fixed inset-0 z-[72] flex items-center justify-center bg-[#0B0F17] p-4 text-zinc-100 select-none"
            : "relative flex h-full w-full flex-1 min-h-0 items-center justify-center bg-[#0B0F17] p-4 text-zinc-100 select-none"
        }
        data-testid="elite-contract-target-locked"
      >
        <div className="w-full max-w-sm rounded-xl border border-amber-500/40 bg-[#121620] p-4 text-center space-y-3 shadow-xl">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-amber-400/40 bg-slate-900 text-amber-300">
            <Lock className="h-5 w-5" />
          </div>
          <div className="font-display text-sm font-black uppercase tracking-wider text-zinc-100">Turf Locked Under Fog</div>
          <p className="text-xs text-zinc-400">
            Unlock Plot #{assignedPlotNumber} ({assignedTurfName}) on the map first to reveal Elite Contract features on this turf.
          </p>
          {onClose && (
            <CompoundDockButton onClick={onClose} variant="subtle" tone="neutral">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Close</span>
            </CompoundDockButton>
          )}
        </div>
      </div>
    );
    return isFullscreenOverlay && typeof document !== "undefined" ? createPortal(lockedNode, document.body) : lockedNode;
  }
  const viewportNode = (
    <div
      className={
        isFullscreenOverlay
          ? "fixed inset-0 z-[72] flex flex-col overflow-hidden bg-[#0B0F17] text-zinc-100 select-none"
          : "relative flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden bg-[#0B0F17] text-zinc-100 select-none"
      }
      data-testid="elite-contract-target-view"
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="relative flex-1 min-h-0 w-full h-full overflow-hidden cursor-grab active:cursor-grabbing touch-none"
      >
        <EmpireDioramaCanvas camera={{ fov: 24, near: 0.5, far: 240, position: [18, 18, 18] }} className="h-full w-full" >
          <EliteTargetDioramaScene boss={boss} details={details} camRef={camRef} wallMode={wallMode} onSelectBoss={handleSelectBoss} bossPosRef={bossPosRef} pinElRef={bossPinElRef} />
        </EmpireDioramaCanvas>
        <div className="pointer-events-none absolute inset-0 z-15 overflow-hidden select-none">
          <button
            ref={bossPinElRef}
            type="button"
            title={isLockedThisWeek ? `${boss.name} (Contract Cooldown)` : `Attack ${boss.name} (${boss.power} PWR)`}
            aria-label={`Attack ${boss.name}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {e.stopPropagation(); handleChallenge();}}
            style={{ opacity: 0, willChange: "transform", transformOrigin: "50% 100%" }}
            className="group absolute left-0 top-0 z-15 flex flex-col items-center cursor-pointer focus:outline-none pointer-events-auto"
          >
            <div
              className="relative flex items-center gap-1.5 rounded-[12px] p-[3px] pr-2.5 transition-transform duration-150 group-hover:scale-105 group-active:scale-95"
              style={{
                background: isLockedThisWeek ? "linear-gradient(180deg, rgba(75, 85, 99, 0.45) 0%, rgba(18, 20, 26, 0.94) 100%)" : "linear-gradient(180deg, rgba(244, 63, 94, 0.42) 0%, rgba(18, 10, 14, 0.94) 100%)",
                borderWidth: "2.5px",
                borderColor: isLockedThisWeek ? "#71717a" : (boss.accentColor || "#f59e0b"),
                boxShadow: isLockedThisWeek ? "0 4px 12px rgba(0,0,0,0.6)" : `inset 0 1px 0 rgba(255,255,255,0.2), 0 0 14px ${(boss.accentColor || "#f59e0b")}66, 0 4px 12px rgba(0,0,0,0.6)`,
              }}
            >
              <span aria-hidden="true" className="pointer-events-none absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#0B0F17] bg-amber-400 text-[#11141B] shadow" >
                <Crown className="h-2.5 w-2.5" strokeWidth={2.75} />
              </span>
              <Portrait look={boss.look} gender={boss.gender} size={28} className="!rounded-[8px] !border-0 !shadow-none !bg-[#141821]" />
              <div className="flex flex-col items-start leading-tight">
                <div className="flex items-center gap-1">
                  <span className="font-display text-[10px] font-black uppercase tracking-[0.03em] text-[#F6F5F0] whitespace-nowrap">{boss.name.split(" ")[0]}</span>
                  <span className="rounded bg-rose-950/80 border border-rose-500/60 px-1 py-0 font-mono text-[8px] font-bold text-rose-300">{boss.power}</span>
                </div>
                <div className={`flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide ${isLockedThisWeek ? "text-zinc-400" : "text-rose-300 group-hover:text-amber-300"}`} >
                  <Swords className="h-2.5 w-2.5 shrink-0" />
                  <span>{isLockedThisWeek ? "COOLDOWN" : "ATTACK"}</span>
                </div>
              </div>
            </div>
            <WorldPinAnchor accent={isLockedThisWeek ? "#71717a" : (boss.accentColor || "#f59e0b")} isSelected={!isLockedThisWeek} />
          </button>
        </div>
        <div
          className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-center justify-between gap-2"
          style={
            isFullscreenOverlay
              ? {
                  top: "calc(0.625rem + env(safe-area-inset-top, 0px))",
                  left: "calc(0.625rem + env(safe-area-inset-left, 0px))",
                  right: "calc(0.625rem + env(safe-area-inset-right, 0px))",
                }
              : undefined
          }
          onPointerDown={(e) => e.stopPropagation()}
        >
          <CompoundToolbarGroup>
            {!embedded && onClose && (
              <>
                <CompoundIconButton onClick={onClose} title="Back" ariaLabel="Close Target View" tone="neutral">
                  <ArrowLeft className="h-3.5 w-3.5" />
                </CompoundIconButton>
                <CompoundToolbarDivider />
              </>
            )}
            <CompoundIconButton
              onClick={() => setActivePopup(activePopup === "intel" ? null : "intel")}
              title="Target Dossier & Intel"
              active={activePopup === "intel"}
              tone="amber"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => setActivePopup(activePopup === "comms" ? null : "comms")}
              title="Spotter Comms"
              active={activePopup === "comms"}
              tone="sky"
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
            </CompoundIconButton>
          </CompoundToolbarGroup>

          <CompoundToolbarGroup>
            <CompoundIconButton
              onClick={() => setWallMode((m) => (m === "see_through" ? "full" : "see_through"))}
              title="Toggle Room Walls"
              active={wallMode === "see_through"}
              tone="teal"
            >
              <Layers className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => {
                camRef.current = { x: 0, y: 0, zoom: 1.45, yaw: DEFAULT_ISO_YAW, pitch: DEFAULT_ISO_PITCH };
              }}
              title="Reset Camera"
              tone="rose"
            >
              <Scan className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => setIsFS((f) => !f)}
              title={isFS ? "Restore View" : "Fullscreen"}
              active={isFS}
              tone="rose"
            >
              {isFS ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </CompoundIconButton>
            {(!embedded || isFS) && onClose && (
              <>
                <CompoundToolbarDivider />
                <CompoundIconButton onClick={onClose} title="Close" tone="neutral">
                  <X className="h-3.5 w-3.5" />
                </CompoundIconButton>
              </>
            )}
          </CompoundToolbarGroup>
        </div>

        <div
          className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 flex flex-col gap-1.5"
          style={isFullscreenOverlay ? { bottom: "calc(0.625rem + env(safe-area-inset-bottom, 0px))" } : undefined}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="mx-auto flex w-full max-w-lg items-center justify-end">
            <CompoundCameraControls
              onZoomIn={() => {
                camRef.current.zoom = Math.min(3.5, (camRef.current.zoom || 1.45) * 1.15);
              }}
              onZoomOut={() => {
                camRef.current.zoom = Math.max(0.65, (camRef.current.zoom || 1.45) * 0.85);
              }}
              onRotate={() => {
                camRef.current.yaw += Math.PI / 4;
              }}
              tone="rose"
            />
          </div>
          <CompoundDock accentColor={boss.accentColor || "#F43F5E"} className="mx-auto">
            <button
              type="button"
              onClick={() => setActivePopup("intel")}
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              <Portrait
                look={boss.look}
                gender={boss.gender}
                size={32}
                className="!rounded-[7px] border shrink-0"
                style={{ borderColor: boss.accentColor || "#F43F5E" }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="font-display text-[12px] font-bold uppercase text-white truncate">{boss.name}</span>
                  <span className="font-mono text-[10px] font-bold text-rose-300 tabular-nums shrink-0">{boss.power} PWR</span>
                </div>
                <div className="font-mono text-[10px] text-zinc-400 truncate tabular-nums">
                  {isLockedThisWeek ? "Cooldown · In Hiding" : `Plot #${assignedPlotNumber} · ${assignedTurfName}`}
                </div>
              </div>
            </button>
            <div className="flex shrink-0 items-center gap-1.5">
              <CompoundDockButton onClick={() => setActivePopup("intel")} variant="subtle" tone="amber">
                <span>Dossier</span>
              </CompoundDockButton>
              <CompoundDockButton
                testId="elite-target-hunt-btn"
                disabled={d?.is_arrested || isLockedThisWeek || isTurfLocked}
                onClick={handleChallenge}
                variant={isLockedThisWeek || isTurfLocked ? "subtle" : "primary"}
                tone={isLockedThisWeek || isTurfLocked ? "neutral" : "rose"}
              >
                {isTurfLocked ? <Lock className="h-3.5 w-3.5 shrink-0" /> : <Swords className="h-3.5 w-3.5 shrink-0" />}
                <span>{isLockedThisWeek ? "Cooldown" : isTurfLocked ? `Plot #${assignedPlotNumber}` : "Hunt"}</span>
              </CompoundDockButton>
            </div>
          </CompoundDock>
        </div>
        {activePopup === "intel" && (
          <BottomSheet title={`Elite Target Dossier: ${boss.name}`} kicker="Scene & Base Setup Intelligence" onClose={() => setActivePopup(null)} maxH="72dvh" >
            <div className="space-y-3 p-1 font-mono text-xs text-zinc-200">
              <div className="rounded-lg border border-amber-500/40 bg-amber-950/20 p-3 space-y-2">
                <div className="font-display font-bold text-amber-300 text-sm uppercase">{boss.name} ({boss.tierLabel})</div>
                <div className="text-zinc-300 text-xs">{boss.title} · {boss.faction} ({boss.power} PWR{boss.archrivalTierLabel ? ` · ${boss.archrivalTierLabel}` : ""})</div>
                <div className="text-[11px] text-zinc-400 italic">&ldquo;{boss.taunt}&rdquo;</div>
                {boss.stats && (
                  <div className="flex flex-wrap gap-3 pt-1 text-[10.5px] font-mono">
                    <span>MUS <b className="text-rose-300">{boss.stats.muscle}</b></span>
                    <span>BRN <b className="text-sky-300">{boss.stats.brains}</b></span>
                    <span>WHL <b className="text-amber-300">{boss.stats.wheels}</b></span>
                    <span>STL <b className="text-emerald-300">{boss.stats.stealth}</b></span>
                  </div>
                )}
              </div>
              {boss.loadout && Object.keys(boss.loadout).length > 0 && (
                <div className="rounded-lg border border-white/10 bg-[#121620] p-3 space-y-2">
                  <div className="text-amber-400 font-bold uppercase text-[11px]">Equipped Loadout (20% Corpse Loot on Kill)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(boss.loadout).map(([slotKey, item]) =>
                      item ? (
                        <span key={slotKey} className="rounded border border-white/10 bg-[#0B0F17] px-2 py-0.5 text-[10px] text-zinc-200">
                          {slotKey.toUpperCase()}: {item.name}
                        </span>
                      ) : null
                    )}
                  </div>
                </div>
              )}
              <div className="rounded-lg border border-white/10 bg-[#121620] p-3 space-y-2">
                <div className="text-cyan-400 font-bold uppercase text-[11px]">Social Scenario & Location</div>
                <div>{details.socialScenario} at {details.turfLocation}.</div>
                <div className="text-zinc-400">Backstreet Approach: {details.backstreet}</div>
              </div>
            </div>
          </BottomSheet>
        )}
        {activePopup === "comms" && (
          <BottomSheet title="Spotter Comms & Backstreet Intel" kicker={`Underworld Recon · ${details.contactName}`} onClose={() => setActivePopup(null)} maxH="72dvh" >
            <div className="space-y-2 p-1 font-mono text-xs text-zinc-200">
              <div className="rounded-lg border border-purple-500/40 bg-purple-950/20 p-3 space-y-1.5">
                <div className="font-display font-bold text-purple-300 uppercase text-xs">Spotter: {details.contactName}</div>
                <p className="text-zinc-300 text-[11px]">&ldquo;Boss, the target is heavily guarded by syndicate veterans. Strike fast before law enforcement taskforces lock down the district.&rdquo;</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#121620] p-3 space-y-1.5">
                <div className="text-emerald-400 font-bold uppercase text-[11px]">Reward Profile</div>
                <div>Dirty Cash Payout: {cedi(boss.dirtyReward)}</div>
                <div className="text-zinc-400">Exclusive Weapon Drop: {weaponDef?.name || boss.cosmeticTag}</div>
                <div className="text-rose-400 font-bold mt-1">Warning: Elite targets are heavily armed. Failure alerts police taskforce to make an immediate arrest.</div>
              </div>
            </div>
          </BottomSheet>
        )}
      </div>
    </div>
  );
  return isFullscreenOverlay && typeof document !== "undefined" ? createPortal(viewportNode, document.body) : viewportNode;
}
