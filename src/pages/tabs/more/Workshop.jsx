import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Flame, Hammer, Maximize2, Minimize2, Pickaxe, Plus, Scan, Sparkles, Warehouse } from "lucide-react";
import {
  CompoundCameraControls,
  CompoundDock,
  CompoundDockButton,
  CompoundIconButton,
  CompoundToolbarGroup,
} from "../../../components/compound/CompoundHudKit";
import { useGamePick } from "../../../store/game";
import { useGraphicsStore } from "../../../store/graphics";
import { useNow } from "../../../hooks/useNow";
import { big, cedi, dur } from "../../../lib/fmt";
import { toast } from "../../../lib/toastGate";
import { playClick } from "../../../lib/sound";
import { triggerHaptic } from "../../../lib/haptics";
import { WORKSHOP_CRAFTING, WORKSHOP_PRODUCTS } from "../../../data/gameData";
import { getAvailableMineMetals, getWeaponUpgradeStatus } from "../../../engine/gameEngine";
import SmugglingMiniGameModal from "../../../components/game/SmugglingMiniGameModal";
import {ISO_PITCH, ISO_YAW, createFacilityCamera, useEmpireAtmosphereState, useFacilityTouchOrbit,} from "../../../components/farm3d/EmpireDaylightRig";
import { playFarmChime } from "../../../components/farm3d/farmTextures";
import BlacksmithForgeScene3D, {FORGE_ARMORY_POS, FORGE_BENCH_SLOTS, FORGE_CENTER, INDOOR_FORGE_ARMORY_POS, INDOOR_FORGE_CENTER, SINGLE_FORGE_BENCH_SLOTS,} from "../../../components/facility3d/BlacksmithForgeScene3D";
import { CompoundAAANatureProps, UniversalAAARig } from "../../../components/three/UniversalAAASceneKit";
import FacilityContextualDrawer from "../../../components/facility3d/FacilityContextualDrawer";
import { WorldAreaPin } from "../../../components/three/MapPinGlyph";
import { useMapPerfProfile } from "../../../components/three/pixel";
import { reuploadAllProceduralTextures } from "../../../components/three/proceduralTextures";
export default function Workshop({
  siteKey = null,
  maxBenches = WORKSHOP_CRAFTING.max_benches,
  benchCost: benchCostProp = null,
  hubBadgeLabel = "ARMORY · FORGE OPS",
  hubTitle = "Armory Forge Ops",
  hubSubtitle = "Batch Claim · Arms Smuggling · Foundry",
  indoorRoom = false,
} = {}) {
  const { player: p, derived: d, act, setTab } = useGamePick("player", "derived", "act", "setTab");
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const perf = useMapPerfProfile();
  const softMode = lowGraphics || perf.isSoft;
  const cleanupContextRef = useRef(null);
  const now = useNow();
  const atmo = useEmpireAtmosphereState();
  useEffect(() => {return () => {cleanupContextRef.current?.(); cleanupContextRef.current = null;};}, []);
  const scopedSiteKey = siteKey && siteKey !== "workshop" ? siteKey : null;
  const isClonedSite = Boolean(scopedSiteKey);
  const isWeaponUpgradeForge = scopedSiteKey === "strap_forge";
  const activeSlots = useMemo(() => maxBenches === 1 ? SINGLE_FORGE_BENCH_SLOTS : FORGE_BENCH_SLOTS.slice(0, maxBenches), [maxBenches]);
  const activeWorkshop = isClonedSite ? p?.facility_sites?.workshop?.[scopedSiteKey] || {} : p.workshop || {};
  const benches = Array.isArray(activeWorkshop?.benches) ? activeWorkshop.benches : [];
  const benchCost = benchCostProp != null ? Number(benchCostProp) : d.workshop?.bench_cost || WORKSHOP_CRAFTING.bench_cost;
  const isMaxBenches = benches.length >= maxBenches;
  const readyCount = benches.filter((b) => (b?.productId || b?.weaponId) && b.start > 0 && now >= b.end).length;
  const firstIdleIdx = benches.findIndex((b) => !(b?.productId || b?.weaponId));
  const resetAt = Number(activeWorkshop?.heat_reset_at || 0);
  const resetIn = resetAt > now ? Math.min(12 * 3600, Math.max(0, Math.ceil(resetAt - now))) : 0;
  const forgeHeat = resetAt > 0 && now >= resetAt ? 0 : Math.max(0, Number(isClonedSite ? activeWorkshop?.heat ?? 0 : d.workshop?.heat ?? p.workshop?.heat ?? 0));
  const qualityLvl = activeWorkshop?.up?.weapon_quality || 0;
  const speedLvl = activeWorkshop?.up?.forge_speed || activeWorkshop?.up?.tools || 0;
  const mineMetals = useMemo(() => (isWeaponUpgradeForge ? getAvailableMineMetals(p) : null), [isWeaponUpgradeForge, p]);
  const upgradeRecipes = useMemo(() => (isWeaponUpgradeForge ? getWeaponUpgradeStatus(p) : []), [isWeaponUpgradeForge, p]);
  const weaponKitStash = useMemo(() => {
    if (!isWeaponUpgradeForge) return null;
    const map = {};
    for (const r of upgradeRecipes) {
      if ((r.stock || 0) > 0) map[r.id] = r.stock;
    }
    return map;
  }, [isWeaponUpgradeForge, upgradeRecipes]);
  const totalKitStock = useMemo(
    () => (isWeaponUpgradeForge ? upgradeRecipes.reduce((sum, r) => sum + (r.stock || 0), 0) : 0),
    [isWeaponUpgradeForge, upgradeRecipes]
  );
  const products = useMemo(() => {
    if (isWeaponUpgradeForge) {
      return upgradeRecipes.map((rec) => ({
        id: rec.id,
        name: rec.name,
        shortName: rec.shortName,
        costDirty: rec.dirtyCost,
        durationSec: Math.max(10, Math.floor(rec.forgeTimeSec * (1 - speedLvl * 0.1))),
        yieldMin: 1,
        yieldMax: 1,
        unitRate: 0,
        badgeText: `T${rec.tier}`,
        effectLabel: rec.effectLabel,
        ingredientChecks: rec.ingredientChecks,
        canCraft: rec.canCraft,
        tier: rec.tier,
        bonusPower: rec.bonusPower,
        stock: rec.stock,
        color: rec.color,
      }));
    }
    return WORKSHOP_PRODUCTS.map((prod) => ({
      id: prod.id,
      name: prod.name,
      costDirty: prod.costDirty,
      durationSec: prod.cookTime,
      yieldMin: prod.yieldMin,
      yieldMax: prod.yieldMax,
      unitRate: Math.floor(prod.sellPriceClean * (1 + qualityLvl * 0.15)),
      heat: prod.heat,
      color: prod.color,
    }));
  }, [isWeaponUpgradeForge, upgradeRecipes, speedLvl, qualityLvl]);
  const upCosts = d.workshop?.up_costs || {};
  const upgrades = useMemo(() => {
    const entries = isWeaponUpgradeForge
      ? [["forge_speed", { ...WORKSHOP_CRAFTING.upgrades.forge_speed, desc: "Reduce weapon upgrade forging time (-10% per level)." }]]
      : Object.entries(WORKSHOP_CRAFTING.upgrades);
    return entries.map(([key, up]) => {
      const level = activeWorkshop?.up?.[key] || 0;
      return {key, name: up.name, desc: up.desc, level, max: up.max, cost: isClonedSite ? Math.round(up.cost * Math.pow(1.9, level)) : upCosts[key] || up.cost,};
    });
  }, [isWeaponUpgradeForge, activeWorkshop?.up, upCosts, isClonedSite]);
  const [selection, setSelection] = useState(null);
  const [smuggleTarget, setSmuggleTarget] = useState(null);
  const [webglLost, setWebglLost] = useState(false);
  const [popups, setPopups] = useState([]);
  const [isFS, setIsFS] = useState(false);
  const sceneCenter = indoorRoom ? INDOOR_FORGE_CENTER : FORGE_CENTER;
  const armoryPos = indoorRoom ? INDOOR_FORGE_ARMORY_POS : FORGE_ARMORY_POS;
  const defaultCamDist = indoorRoom ? 15.2 : 20.8;
  const camRef = useRef(createFacilityCamera(sceneCenter, defaultCamDist));
  const isDragGestureRef = useRef(false);
  const labelAnchorsRef = useRef({});
  const orbitHandlers = useFacilityTouchOrbit(camRef, isDragGestureRef);
  const pushPopup = useCallback((label, sublabel = "") => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setPopups((prev) => [...prev.slice(-3), { id, label, sublabel }]);
    window.setTimeout(() => {setPopups((prev) => prev.filter((item) => item.id !== id));}, 2200);
  }, []);
  const focusOn = useCallback(
    (x, y, z, dist = indoorRoom ? 12.2 : 14.5) => {
      const c = camRef.current;
      c.desiredTargetX = x;
      c.desiredTargetY = y;
      c.desiredTargetZ = z;
      c.targetDist = THREE.MathUtils.clamp(dist, indoorRoom ? 9.5 : 11.5, indoorRoom ? 22 : 32);
    },
    [indoorRoom]
  );
  const handleSelectSlot = useCallback(
    (idx) => {
      const slot = activeSlots[idx];
      if (!slot) return;
      playClick("tap");
      setSelection({ kind: "slot", idx });
      focusOn(slot.x, slot.y + 0.45, slot.z, indoorRoom ? 11.4 : 14.0);
    },
    [activeSlots, focusOn, indoorRoom]
  );
  const handleSelectHub = useCallback((preferredTab = null) => {
    playClick("tap");
    const tab = preferredTab || (isWeaponUpgradeForge ? "stash" : undefined);
    setSelection(tab ? { kind: "hub", tab } : { kind: "hub" });
    focusOn(armoryPos[0], armoryPos[1] + 0.85, armoryPos[2], indoorRoom ? 12.2 : 14.8);
  }, [armoryPos, focusOn, indoorRoom, isWeaponUpgradeForge]);
  const handleResetCam = useCallback(() => {
    playClick("tap");
    const c = camRef.current;
    c.targetYaw = ISO_YAW;
    c.targetPitch = ISO_PITCH;
    c.targetDist = defaultCamDist;
    c.desiredTargetX = sceneCenter[0];
    c.desiredTargetY = sceneCenter[1];
    c.desiredTargetZ = sceneCenter[2];
  }, [defaultCamDist, sceneCenter]);
  const handleZoomIn = useCallback(() => {
    playClick("tap");
    camRef.current.targetDist = THREE.MathUtils.clamp(camRef.current.targetDist * 0.84, indoorRoom ? 9.5 : 11.5, indoorRoom ? 22 : 32);
  }, [indoorRoom]);
  const handleZoomOut = useCallback(() => {
    playClick("tap");
    camRef.current.targetDist = THREE.MathUtils.clamp(camRef.current.targetDist * 1.18, indoorRoom ? 9.5 : 11.5, indoorRoom ? 22 : 32);
  }, [indoorRoom]);
  const handleRotateCam = useCallback(() => {
    playClick("toggle");
    camRef.current.targetYaw += Math.PI / 2;
  }, []);
  const handleBuyBench = useCallback(() => {
    const payload = isClonedSite ? { siteKey: scopedSiteKey } : {};
    act("workshop_buy_bench", payload, {
      onResult: () => {
        playClick("confirm");
        playFarmChime("unlock");
        triggerHaptic("confirm");
        toast.success(maxBenches === 1 ? "Opened Strap Room Forge!" : "Installed new forging bench!");
      },
    });
  }, [isClonedSite, scopedSiteKey, act, maxBenches]);
  const handleStartSlot = useCallback(
    (idx, productId) => {
      const payload = isClonedSite ? { benchIdx: idx, productId, siteKey: scopedSiteKey } : { benchIdx: idx, productId };
      act("workshop_start", payload, {
        onResult: (r) => {
          if (isWeaponUpgradeForge) {
            const prod = products.find((x) => x.id === productId);
            toast.success(`Forging ${prod?.shortName || prod?.name || "Upgrade Kit"} (${dur(r?.forgeSec || prod?.durationSec || 180)})`);
          }
        },
      });
    },
    [isClonedSite, scopedSiteKey, act, isWeaponUpgradeForge, products]
  );
  const handleClaimSlot = useCallback(
    (idx) => {
      const b = benches[idx];
      const pid = b?.productId || b?.weaponId;
      const prod = products.find((x) => x.id === pid);
      const payload = isClonedSite ? { benchIdx: idx, siteKey: scopedSiteKey } : { benchIdx: idx };
      act("workshop_claim", payload, {
        onResult: (r) => {
          const qty = Number(r?.quantity || b?.yield || 1);
          playClick("cash");
          playFarmChime("harvest");
          triggerHaptic("confirm");
          if (isWeaponUpgradeForge) {
            pushPopup(`+${qty} Upgrade Kit`, `${prod?.shortName || prod?.name || "Kit"} ready to fit`);
            toast.success(`Claimed ${qty}x ${prod?.name || pid}! Open Fit Kits to mount it onto a weapon.`);
            handleSelectHub("stash");
          } else {
            const est = prod ? qty * prod.unitRate : 0;
            pushPopup(est > 0 ? `+${cedi(est)} Dirty Value` : `+${qty} Units`, `${qty}× ${prod?.name || "Gear"} Stashed`);
            toast.success(`Claimed ${qty}x ${prod?.name || pid} to ${isClonedSite ? "forge" : "workshop"} stash!`);
          }
        },
      });
    },
    [benches, products, isClonedSite, scopedSiteKey, act, pushPopup, isWeaponUpgradeForge, handleSelectHub]
  );
  const handleClaimAll = useCallback(() => {
    if (readyCount === 0) {
      const activeIdx = benches.findIndex((b) => (b?.productId || b?.weaponId) && now < b.end);
      if (activeIdx >= 0) handleSelectSlot(activeIdx); else handleSelectHub();
      return;
    }
    const payload = isClonedSite ? { benchIdx: "all", siteKey: scopedSiteKey } : { benchIdx: "all" };
    act("workshop_claim", payload, {
      onResult: (r) => {
        playClick("cash");
        playFarmChime("harvest");
        triggerHaptic("confirm");
        if (isWeaponUpgradeForge) {
          pushPopup(`+${r?.total || readyCount} Upgrade Kit`, "Ready to fit onto weapons");
          toast.success(`Claimed ${r?.total || readyCount}x forged Weapon Upgrade Kit!`);
          handleSelectHub("stash");
        } else {
          pushPopup(`+${r?.total || readyCount} Units`, `Claimed ${readyCount} Forge ${readyCount === 1 ? "Bench" : "Benches"}`);
          toast.success(`Claimed all ${isClonedSite ? "forge" : "workshop"} items (${r.total} total units)!`);
        }
      },
    });
  }, [readyCount, benches, now, handleSelectSlot, handleSelectHub, isClonedSite, scopedSiteKey, act, pushPopup, isWeaponUpgradeForge]);
  const handleUpgrade = useCallback(
    (upId) => {
      const payload = isClonedSite ? { upId, siteKey: scopedSiteKey } : { upId };
      act("workshop_upgrade", payload, {
        onResult: () => {
          playClick("confirm");
          toast.success(isWeaponUpgradeForge ? "Upgraded Strap Room Forge speed!" : "Upgraded blacksmith foundry!");
        },
      });
    },
    [isClonedSite, scopedSiteKey, act, isWeaponUpgradeForge]
  );
  const handleFitWeaponUpgrade = useCallback(
    (upgradeId, uid, weaponName, kitShortName) => {
      act("apply_weapon_upgrade", { upgradeId, uid }, {
        onResult: (r) => {
          playClick("confirm");
          triggerHaptic("confirm");
          pushPopup(`+${r?.forge_mod?.bonusPower || 0} PWR`, `${weaponName} upgraded to +${r?.lvl || 1}`);
          toast.success(`Fitted ${kitShortName} onto ${weaponName} (+${r?.lvl || 1} Lv · +${r?.forge_mod?.bonusPower || 0} PWR)`);
        },
      });
    },
    [act, pushPopup]
  );
  useEffect(() => {
    const onKey = (e) => {if (e.key === "Escape") setSelection(null);};
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const slotsRuntime = useMemo(() => benches.map((b) => ({productId: b?.productId || b?.weaponId || null, start: b?.start || 0, end: b?.end || 0, yield: b?.yield || 0,})), [benches]);
  const pageBody = (
    <div
      data-testid="workshop-tab"
      className={
        isFS
          ? "fixed inset-0 z-[72] flex flex-col overflow-hidden bg-[#1d2438] select-none"
          : "relative flex h-full min-h-[540px] w-full flex-col overflow-hidden bg-[#1d2438] select-none"
      }
    >
      <div className="relative h-full w-full flex-1 touch-none" {...orbitHandlers}>
        {webglLost ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#0E131D] p-6 text-center">
            <div className="font-display text-lg uppercase text-orange-300">3D Blacksmith Forge Paused</div>
            <button type="button" onClick={() => setWebglLost(false)} className="btn-press rounded-md border border-orange-400 bg-orange-500/20 px-4 py-2 font-display text-xs uppercase text-orange-200" >
              Reload 3D Forge
            </button>
          </div>
        ) : (
          <Canvas
            key={softMode ? "low" : "high"}
            dpr={softMode ? 1 : [1, perf.maxDpr]}
            shadows={!softMode && perf.shadows !== false ? "soft" : false}
            gl={{
              antialias: !softMode,
              precision: softMode ? "mediump" : "highp",
              powerPreference: perf.isLowSpec ? "default" : "high-performance",
              preserveDrawingBuffer: false,
              stencil: false,
              alpha: false,
              toneMapping: THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.06,
            }}
            camera={{ fov: 35, near: 0.5, far: 140, position: [15, 13, 15] }}
            onCreated={({ gl }) => {
              const dom = gl.domElement;
              cleanupContextRef.current?.();
              const onLost = (ev) => {ev.preventDefault(); setWebglLost(true);};
              const onRestored = () => {setWebglLost(false); reuploadAllProceduralTextures();};
              dom.addEventListener("webglcontextlost", onLost, false);
              dom.addEventListener("webglcontextrestored", onRestored, false);
              cleanupContextRef.current = () => {dom.removeEventListener("webglcontextlost", onLost, false); dom.removeEventListener("webglcontextrestored", onRestored, false);};
            }}
            onPointerMissed={() => {if (!isDragGestureRef.current) setSelection(null);}}
          >
            <UniversalAAARig enablePostFX={!softMode} indoor={Boolean(indoorRoom)} />
            {!indoorRoom && (
              <CompoundAAANatureProps
                position={[-11.6, 0.02, -9.0]}
                scale={0.86}
                rotationY={0.58}
                accentColor="#fb923c"
                compact
              />
            )}
            <BlacksmithForgeScene3D
              selection={selection}
              onSelectSlot={handleSelectSlot}
              onSelectHub={handleSelectHub}
              camRef={camRef}
              isDragGestureRef={isDragGestureRef}
              labelAnchorsRef={labelAnchorsRef}
              now={now}
              benchesOverride={isClonedSite ? benches : null}
              maxBenches={maxBenches}
              benchSlots={activeSlots}
              indoorRoom={indoorRoom}
            />
          </Canvas>
        )}
        {!webglLost && (
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            <div ref={(el) => {labelAnchorsRef.current.hub = el;}} className="absolute left-0 top-0 will-change-transform" style={{ opacity: 0, transformOrigin: "50% 100%" }} >
              <WorldAreaPin glyphId="workshop" borderColor="#A855F7" accentColor="#C084FC" isSelected={selection?.kind === "hub"} title={hubBadgeLabel} onClick={handleSelectHub} />
            </div>
            {activeSlots.map((slot) => {
              const isUnlocked = slot.idx < benches.length;
              const isNextUnlock = slot.idx === benches.length && !isMaxBenches;
              const b = isUnlocked ? benches[slot.idx] : null;
              const pid = b?.productId || b?.weaponId;
              const active = Boolean(pid);
              const ready = Boolean(active && b?.end && now >= b.end);
              const working = Boolean(active && !ready);
              const isIdle = isUnlocked && !active;
              const isSelected = selection?.kind === "slot" && selection.idx === slot.idx;
              if (!isNextUnlock && !isIdle && !working && !ready) return null;
              let ay = "1.05";
              let pinEl = null;
              if (isNextUnlock) {
                ay = "0.72";
                pinEl = (
                  <WorldAreaPin
                    glyphId="open_plot"
                    borderColor="#22C55E"
                    accentColor="#4ADE80"
                    isSelected={isSelected}
                    microTag={cedi(benchCost)}
                    title={`Unlock ${maxBenches === 1 ? "Forge" : "Bench"} #${slot.idx + 1} (${cedi(benchCost)})`}
                    onClick={() => handleSelectSlot(slot.idx)}
                  />
                );
              } else if (ready) {
                ay = "1.85";
                pinEl = (
                  <WorldAreaPin
                    glyphId="workshop"
                    borderColor="#22C55E"
                    accentColor="#4ADE80"
                    glowColor="#22C55E"
                    isReady
                    isSelected={isSelected}
                    title={`Bench #${slot.idx + 1} · Gear Ready`}
                    onClick={() => handleSelectSlot(slot.idx)}
                  />
                );
              } else if (working && b?.end) {
                ay = "1.4";
                const total = Math.max(1, b.end - (b.start || now));
                const rem = Math.max(0, Math.ceil(b.end - now));
                const pct = Math.min(100, Math.max(4, ((total - rem) / total) * 100));
                pinEl = (
                  <WorldAreaPin
                    glyphId="workshop"
                    borderColor="#EAB308"
                    accentColor="#FACC15"
                    isSelected={isSelected}
                    microTag={dur(rem)}
                    progressPct={pct}
                    progressColor="#FACC15"
                    title={`Bench #${slot.idx + 1} · Forging (${dur(rem)})`}
                    onClick={() => handleSelectSlot(slot.idx)}
                  />
                );
              } else if (isIdle) {
                ay = "1.1";
                pinEl = (
                  <WorldAreaPin
                    glyphId="open_plot"
                    borderColor="#6B7280"
                    accentColor="#9CA3AF"
                    dashed
                    isSelected={isSelected}
                    title={`Bench #${slot.idx + 1} · Idle (Tap to forge)`}
                    onClick={() => handleSelectSlot(slot.idx)}
                  />
                );
              }
              return (
                <div
                  key={`forge_badge_${slot.idx}`}
                  data-ay={ay}
                  ref={(el) => {if (el) labelAnchorsRef.current[`slot_${slot.idx}`] = el; else delete labelAnchorsRef.current[`slot_${slot.idx}`];}}
                  className="absolute left-0 top-0 will-change-transform"
                  style={{ opacity: 0, transformOrigin: "50% 100%" }}
                >
                  {pinEl}
                </div>
              );
            })}
          </div>
        )}
        <div
          className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-start justify-end gap-2"
          style={isFS ? { top: "calc(0.625rem + env(safe-area-inset-top, 0px))" } : undefined}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <CompoundToolbarGroup>
            <CompoundIconButton onClick={handleResetCam} title="Reset Camera View" tone="amber">
              <Scan className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => setIsFS((v) => !v)}
              title={isFS ? "Exit Fullscreen" : "Fullscreen Forge"}
              active={isFS}
              tone="amber"
            >
              {isFS ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </CompoundIconButton>
          </CompoundToolbarGroup>
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-16 z-30 flex flex-col items-center gap-1.5">
          {popups.map((item) => (
            <div key={item.id} className="animate-bounce rounded-xl border border-emerald-400/50 bg-[#0B0F17]/94 px-3 py-1.5 text-center shadow-[0_8px_24px_rgba(0,0,0,0.6)] backdrop-blur-md">
              <div className="font-display text-sm uppercase text-emerald-300 tabular-nums">{item.label}</div>
              {item.sublabel && <div className="font-mono text-[10px] text-zinc-300">{item.sublabel}</div>}
            </div>
          ))}
        </div>

        <FacilityContextualDrawer
          selection={selection}
          now={now}
          slotLabelSingular={maxBenches === 1 ? "Forge" : "Bench"}
          slotLabelPlural={maxBenches === 1 ? "Forge" : "Benches"}
          hubTitle={hubTitle}
          hubSubtitle={hubSubtitle}
          actionVerb="Forge"
          actionVerbGerund="Forging"
          unitLabel={isWeaponUpgradeForge ? "kits" : "units"}
          smuggleCategory={isClonedSite ? "Strap Room Forge" : "Workshop"}
          testIdPrefix={isClonedSite ? "strap-forge" : "workshop"}
          slots={slotsRuntime}
          maxSlots={maxBenches}
          nextSlotCost={benchCost}
          products={products}
          stash={isWeaponUpgradeForge ? weaponKitStash || {} : activeWorkshop?.stash || {}}
          upgrades={upgrades}
          speedUpgradeKey="forge_speed"
          weaponUpgradeMode={isWeaponUpgradeForge}
          mineMetals={mineMetals || undefined}
          onOpenMine={isWeaponUpgradeForge ? () => setTab("mining", { skipPrompt: true }) : undefined}
          onFitWeaponUpgrade={isWeaponUpgradeForge ? handleFitWeaponUpgrade : undefined}
          onClose={() => setSelection(null)}
          onFocusSlot={handleSelectSlot}
          onBuySlot={handleBuyBench}
          onStartSlot={handleStartSlot}
          onClaimSlot={handleClaimSlot}
          onClaimAll={handleClaimAll}
          onUpgrade={handleUpgrade}
          onOpenSmuggle={(cargo) => setSmuggleTarget(cargo)}
        />

        <div
          className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 flex flex-col gap-1.5"
          style={isFS ? { bottom: "calc(0.625rem + env(safe-area-inset-bottom, 0px))" } : { paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="mx-auto flex w-full max-w-lg items-center justify-end">
            <CompoundCameraControls
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              onRotate={handleRotateCam}
              tone="amber"
            />
          </div>
          <CompoundDock accentColor="#F97316" className="mx-auto">
            <div className="min-w-0 flex-1" title={!isWeaponUpgradeForge ? (resetIn > 0 ? `Heat resets in ${dur(resetIn)}` : "12h heat reset") : undefined}>
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] leading-none tabular-nums">
                <span className="font-bold text-orange-300 whitespace-nowrap">
                  {benches.length}/{maxBenches} {maxBenches === 1 ? "Forge" : "Benches"}
                </span>
                {!isWeaponUpgradeForge && (
                  <>
                    <span className="text-zinc-600">·</span>
                    <span className={`inline-flex items-center gap-0.5 font-semibold whitespace-nowrap ${forgeHeat >= 50 ? "text-rose-400" : forgeHeat > 0 ? "text-amber-300" : "text-zinc-400"}`}>
                      <Flame className="h-3 w-3 shrink-0" />
                      +{Math.round(forgeHeat * 10) / 10}
                    </span>
                    <span className="hidden sm:inline text-zinc-600">·</span>
                    <span className="hidden sm:inline text-zinc-400 truncate">{atmo.timeLabel}</span>
                  </>
                )}
              </div>
              {isWeaponUpgradeForge && mineMetals ? (
                <div className="mt-1 flex items-center gap-1.5 font-mono text-[9.5px] text-zinc-400 tabular-nums truncate">
                  <Pickaxe className="h-3 w-3 text-amber-400 shrink-0" />
                  <span>Fe <b className={(mineMetals.byMetal.iron || 0) > 0 ? "text-amber-300" : "text-zinc-500"}>{mineMetals.byMetal.iron || 0}</b></span>
                  <span className="text-zinc-600">·</span>
                  <span>Bx <b className={(mineMetals.byMetal.bauxite || 0) > 0 ? "text-sky-300" : "text-zinc-500"}>{mineMetals.byMetal.bauxite || 0}</b></span>
                  <span className="text-zinc-600">·</span>
                  <span>Au <b className={(mineMetals.byMetal.gold || 0) > 0 ? "text-yellow-300" : "text-zinc-500"}>{mineMetals.byMetal.gold || 0}</b></span>
                  <span className="text-zinc-600">·</span>
                  <span>Dia <b className={(mineMetals.byMetal.rough_diamond || 0) > 0 ? "text-fuchsia-300" : "text-zinc-500"}>{mineMetals.byMetal.rough_diamond || 0}</b></span>
                </div>
              ) : (
                <div className="mt-1.5 h-1 w-full max-w-[150px] overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${forgeHeat >= 50 ? "bg-rose-500" : "bg-orange-400"}`}
                    style={{ width: `${Math.min(100, Math.max(forgeHeat > 0 ? 4 : 0, forgeHeat))}%` }}
                  />
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <CompoundDockButton
                testId={isClonedSite ? "strap-forge-buy-first-bench-btn" : "workshop-buy-first-bench-btn"}
                disabled={isMaxBenches}
                onClick={() => {if (isMaxBenches) return; handleSelectSlot(benches.length);}}
                variant="subtle"
                tone="emerald"
                title={isMaxBenches ? "Max benches unlocked" : maxBenches === 1 ? "Open Strap Room Forge" : `Unlock Bench #${benches.length + 1} (${cedi(benchCost)})`}
              >
                {!isMaxBenches && <Plus className="h-3.5 w-3.5 shrink-0" />}
                <span>{isMaxBenches ? "Max" : maxBenches === 1 ? "Open" : "Bench"}</span>
              </CompoundDockButton>
              <CompoundDockButton
                onClick={() => handleSelectHub(isWeaponUpgradeForge ? "stash" : "ops")}
                variant={selection?.kind === "hub" ? "primary" : "subtle"}
                tone="amber"
                title={isWeaponUpgradeForge ? "Fit Weapon Upgrade Kits" : "Forge Operations"}
              >
                {isWeaponUpgradeForge ? <Hammer className="h-3.5 w-3.5 shrink-0" /> : <Warehouse className="h-3.5 w-3.5 shrink-0" />}
                <span className="tabular-nums">{isWeaponUpgradeForge ? `Kits (${totalKitStock})` : "Ops"}</span>
              </CompoundDockButton>
              <CompoundDockButton
                onClick={handleClaimAll}
                variant={readyCount > 0 ? "primary" : "subtle"}
                tone={readyCount > 0 ? "emerald" : "neutral"}
                title={readyCount > 0 ? `Claim ${readyCount} finished item${readyCount === 1 ? "" : "s"}` : "Inspect active bench"}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span className="tabular-nums">Claim ({readyCount})</span>
              </CompoundDockButton>
            </div>
          </CompoundDock>
        </div>
      </div>
      <SmugglingMiniGameModal
        open={Boolean(smuggleTarget)}
        cargo={smuggleTarget}
        onClose={() => setSmuggleTarget(null)}
        onComplete={(qtySold, heatLevel) => {
          if (!smuggleTarget) return null;
          let resultPayload = null;
          act(
            "workshop_sell",
            {
              productId: smuggleTarget.id,
              amount: qtySold,
              heatLevel,
              ...(isClonedSite ? { siteKey: scopedSiteKey } : {}),
            },
            {
              onResult: (r) => {
                resultPayload = r;
                playClick("cash");
                pushPopup(`+${cedi(r.payout)} Dirty`, `Smuggled ${r.sold}× ${smuggleTarget.title}`);
                toast.success(`Smuggled ${r.sold}x ${smuggleTarget.title} for ${cedi(r.payout)} Dirty Cash (+${r.heatDelta ?? 10} Heat)!`);
              },
            }
          );
          return resultPayload;
        }}
        onFail={(qtyLost, _cashout, heatLevel) => {
          if (!smuggleTarget) return null;
          let resultPayload = null;
          act(
            "workshop_sell",
            {
              productId: smuggleTarget.id,
              amount: qtyLost,
              forfeited: true,
              heatLevel,
              ...(isClonedSite ? { siteKey: scopedSiteKey } : {}),
            },
            {
              onResult: (r) => {
                resultPayload = r;
                if ((r.remaining ?? 0) > 0) {setSmuggleTarget((prev) => (prev ? { ...prev, maxQty: r.remaining } : null));}
                toast.error(`Busted! Lost ${r.lost}x ${smuggleTarget.title} (${cedi(r.lostValue)}) to police (+${r.heatDelta ?? 10} Heat).`);
              },
            }
          );
          return resultPayload;
        }}
      />
    </div>
  );
  if (isFS && typeof document !== "undefined") {
    return createPortal(pageBody, document.body);
  }
  return pageBody;
}
