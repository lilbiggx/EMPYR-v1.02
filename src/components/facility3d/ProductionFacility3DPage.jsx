import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Clock, Flame, Maximize2, Minimize2, Plus, Scan, Sparkles, Sprout, Warehouse } from "lucide-react";
import {
  CompoundCameraControls,
  CompoundDock,
  CompoundDockButton,
  CompoundIconButton,
  CompoundToolbarGroup,
} from "../compound/CompoundHudKit";
import { useGame } from "../../store/game";
import { useGraphicsStore } from "../../store/graphics";
import { useNow } from "../../hooks/useNow";
import { cedi, dur } from "../../lib/fmt";
import { toast } from "../../lib/toastGate";
import { playClick } from "../../lib/sound";
import { triggerHaptic } from "../../lib/haptics";
import SmugglingMiniGameModal from "../game/SmugglingMiniGameModal";
import {ISO_PITCH, ISO_YAW, createFacilityCamera, useEmpireAtmosphereState, useFacilityTouchOrbit,} from "../farm3d/EmpireDaylightRig";
import { playFarmChime } from "../farm3d/farmTextures";
import FacilityContextualDrawer from "./FacilityContextualDrawer";
import { WorldAreaPin } from "../three/MapPinGlyph";
import { useMapPerfProfile } from "../three/pixel";
import { CompoundAAANatureProps, UniversalAAARig } from "../three/UniversalAAASceneKit";
import { reuploadAllProceduralTextures } from "../three/proceduralTextures";
export default function ProductionFacility3DPage({ spec, siteKey = null }) {
  const p = useGame((s) => s.player);
  const d = useGame((s) => s.derived);
  const act = useGame((s) => s.act);
  const now = useNow();
  const atmo = useEmpireAtmosphereState();
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const perf = useMapPerfProfile();
  const softMode = lowGraphics || perf.isSoft;
  const cleanupContextRef = useRef(null);
  useEffect(() => {return () => {cleanupContextRef.current?.(); cleanupContextRef.current = null;};}, []);
  const SceneComponent = spec.SceneComponent;
  const scopedSiteKey = siteKey && siteKey !== spec.defaultSiteKey ? siteKey : null;
  const emptyState = useMemo(() => ({ [spec.slotsStateKey]: [], stash: {}, up: {} }), [spec.slotsStateKey]);
  const facilityState = scopedSiteKey ? p?.facility_sites?.[spec.facilityKey]?.[scopedSiteKey] || emptyState : p?.[spec.facilityKey] || emptyState;
  const slots = facilityState[spec.slotsStateKey] || [];
  const slotCost = Math.floor(spec.slotCostBase * Math.pow(spec.slotGrowth, slots.length));
  const isMaxSlots = slots.length >= spec.maxSlots;
  const readyCount = slots.filter((s) => s?.[spec.slotItemKey] && s.start > 0 && now >= s.end).length;
  const resetAt = Number(facilityState?.heat_reset_at || 0);
  const resetIn = resetAt > now ? Math.min(12 * 3600, Math.max(0, Math.ceil(resetAt - now))) : 0;
  const heat = resetAt > 0 && now >= resetAt ? 0 : Math.max(0, Number(scopedSiteKey ? facilityState?.heat ?? 0 : d?.[spec.facilityKey]?.heat ?? facilityState?.heat ?? 0));
  const purityLvl = facilityState?.up?.[spec.purityUpgradeKeys[0]] || facilityState?.up?.[spec.purityUpgradeKeys[1]] || 0;
  const forexMult = p?.big_man_perks?.includes("forex_bureau") ? 1.2 : 1;
  const openTab = useCallback((tabId) => {
    playClick("tap");
    useGame.getState().setTab(tabId, { skipPrompt: true });
  }, []);
  const products = useMemo(() => spec.mapProducts(purityLvl, forexMult, p), [spec, purityLvl, forexMult, p]);
  const supplyBanner = useMemo(() => (spec.getSupplyBanner ? spec.getSupplyBanner(p, openTab) : null), [spec, p, openTab]);
  const upgrades = useMemo(
    () =>
      Object.entries(spec.upgradesConfig).map(([key, up]) => {const level = facilityState?.up?.[key] || 0; return {key, name: up.name, desc: up.desc, level, max: up.max, cost: Math.round(up.cost * Math.pow(3, level)),};}),
    [spec.upgradesConfig, facilityState?.up]
  );
  const [selection, setSelection] = useState(null);
  const [smuggleTarget, setSmuggleTarget] = useState(null);
  const [webglLost, setWebglLost] = useState(false);
  const [popups, setPopups] = useState([]);
  const [isFS, setIsFS] = useState(false);
  const camRef = useRef(createFacilityCamera(spec.camCenter, spec.camDist));
  const isDragGestureRef = useRef(false);
  const labelAnchorsRef = useRef({});
  const orbitHandlers = useFacilityTouchOrbit(camRef, isDragGestureRef);
  const pushPopup = useCallback((label, sublabel = "") => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setPopups((prev) => [...prev.slice(-3), { id, label, sublabel }]);
    window.setTimeout(() => {setPopups((prev) => prev.filter((item) => item.id !== id));}, 2200);
  }, []);
  const focusOn = useCallback(
    (x, y, z, dist = spec.focusDistDefault) => {
      const c = camRef.current;
      c.desiredTargetX = x;
      c.desiredTargetY = y;
      c.desiredTargetZ = z;
      c.targetDist = THREE.MathUtils.clamp(dist, 11.5, 32);
    },
    [spec.focusDistDefault]
  );
  const handleSelectSlot = useCallback(
    (idx) => {
      const slot = spec.slotCoords[idx];
      if (!slot) return;
      playClick("tap");
      setSelection({ kind: "slot", idx });
      focusOn(slot.x, slot.y + 0.5, slot.z, spec.focusSlotDist);
    },
    [spec.slotCoords, spec.focusSlotDist, focusOn]
  );
  const handleSelectHub = useCallback(() => {
    playClick("tap");
    setSelection({ kind: "hub" });
    focusOn(spec.hubPos[0], spec.hubPos[1] + spec.hubFocusOffsetY, spec.hubPos[2], spec.focusHubDist);
  }, [spec.hubPos, spec.hubFocusOffsetY, spec.focusHubDist, focusOn]);
  const handleResetCam = useCallback(() => {
    playClick("tap");
    const c = camRef.current;
    c.targetYaw = ISO_YAW;
    c.targetPitch = ISO_PITCH;
    c.targetDist = spec.camDist;
    c.desiredTargetX = spec.camCenter[0];
    c.desiredTargetY = spec.camCenter[1];
    c.desiredTargetZ = spec.camCenter[2];
  }, [spec.camCenter, spec.camDist]);
  const handleZoomIn = useCallback(() => {
    playClick("tap");
    camRef.current.targetDist = THREE.MathUtils.clamp(camRef.current.targetDist * 0.84, 11.5, 32);
  }, []);
  const handleZoomOut = useCallback(() => {
    playClick("tap");
    camRef.current.targetDist = THREE.MathUtils.clamp(camRef.current.targetDist * 1.18, 11.5, 32);
  }, []);
  const handleRotateCam = useCallback(() => {
    playClick("toggle");
    camRef.current.targetYaw += Math.PI / 2;
  }, []);
  const handleClaimSlot = useCallback(
    (idx) => {
      const slot = slots[idx];
      const prod = products.find((x) => x.id === slot?.[spec.slotItemKey]);
      act(
        spec.actions.claim,
        { [spec.slotIdxParam]: idx, siteKey: scopedSiteKey },
        {
          onResult: (r) => {
            const qty = Number(r?.quantity || slot?.yield || 1);
            const est = prod ? qty * prod.unitRate : 0;
            playClick("cash");
            playFarmChime("harvest");
            triggerHaptic("confirm");
            pushPopup(est > 0 ? `+${cedi(est)} Dirty Value` : `+${qty} ${spec.unitLabel}`, spec.formatSlotClaimSub(qty, prod?.name));
            toast.success(`Claimed ${qty} ${spec.unitLabel} of ${prod?.name || spec.defaultProductLabel}!`);
          },
        }
      );
    },
    [slots, products, act, spec, scopedSiteKey, pushPopup]
  );
  const handleClaimAll = useCallback(() => {
    if (readyCount === 0) {
      const activeIdx = slots.findIndex((s) => s?.[spec.slotItemKey] && now < s.end);
      if (activeIdx >= 0) handleSelectSlot(activeIdx); else handleSelectHub();
      return;
    }
    act(
      spec.actions.claim,
      { [spec.slotIdxParam]: "all", siteKey: scopedSiteKey },
      {
        onResult: (r) => {
          playClick("cash");
          playFarmChime("harvest");
          triggerHaptic("confirm");
          pushPopup(`+${r?.total || readyCount} ${spec.batchPopupUnit}`, `Claimed ${readyCount} ${spec.batchSlotPlural}`);
          toast.success(spec.formatClaimAllToast(r.total));
        },
      }
    );
  }, [readyCount, slots, now, handleSelectSlot, handleSelectHub, act, spec, scopedSiteKey, pushPopup]);
  useEffect(() => {
    const onKey = (e) => {if (e.key === "Escape") setSelection(null);};
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const slotsRuntime = useMemo(() => slots.map((s) => ({productId: s?.[spec.slotItemKey] || null, start: s?.start || 0, end: s?.end || 0, yield: s?.yield || 0,})), [slots, spec.slotItemKey]);
  const lockoutUntil = scopedSiteKey ? Number(facilityState?.lockout_until || 0) : Number(p?.cooldowns?.[spec.lockoutKey] || 0);
  const accentColor = spec.workingProgressColor || (spec.facilityKey === "mining" ? "#F59E0B" : "#38BDF8");
  const hudTone = spec.facilityKey === "mining" ? "amber" : "sky";
  const pageBody = (
    <div
      data-testid={spec.tabTestId}
      className={
        isFS
          ? "fixed inset-0 z-[72] flex flex-col overflow-hidden bg-[#1d2438] select-none"
          : "relative flex h-full min-h-[540px] w-full flex-col overflow-hidden bg-[#1d2438] select-none"
      }
    >
      <div className="relative h-full w-full flex-1 touch-none" {...orbitHandlers}>
        {webglLost ? (
          <div className="noir-surface flex h-full w-full flex-col items-center justify-center gap-3 bg-[#0E131D] p-6 text-center">
            <div className={`font-display text-lg uppercase ${spec.pausedTitleCls}`}>{spec.pausedTitle}</div>
            <button type="button" onClick={() => setWebglLost(false)} className={`btn-press rounded-md border px-4 py-2 font-display text-xs uppercase ${spec.pausedBtnCls}`} > {spec.reloadBtnLabel} </button>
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
            <UniversalAAARig enablePostFX={!softMode} indoor={Boolean(spec.indoorRoom)} />
            {!spec.indoorRoom && (
              <CompoundAAANatureProps
                position={[-11.8, 0.02, -9.2]}
                scale={0.86}
                rotationY={0.55}
                accentColor={accentColor}
                compact
              />
            )}
            <SceneComponent
              scopedSiteKey={scopedSiteKey}
              indoorRoom={Boolean(spec.indoorRoom)}
              maxSlots={spec.maxSlots}
              selection={selection}
              onSelectSlot={handleSelectSlot}
              onSelectHub={handleSelectHub}
              camRef={camRef}
              isDragGestureRef={isDragGestureRef}
              labelAnchorsRef={labelAnchorsRef}
              now={now}
            />
          </Canvas>
        )}
        {!webglLost && (
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            <div ref={(el) => {labelAnchorsRef.current.hub = el;}} className="absolute left-0 top-0 will-change-transform" style={{ opacity: 0, transformOrigin: "50% 100%" }} >
              <WorldAreaPin glyphId={spec.glyphId} borderColor="#A855F7" accentColor="#C084FC" isSelected={selection?.kind === "hub"} title={spec.hubPinTitle} onClick={handleSelectHub} />
            </div>
            {spec.slotCoords.map((slot) => {
              const isUnlocked = slot.idx < slots.length;
              const isNextUnlock = slot.idx === slots.length && !isMaxSlots;
              const entry = isUnlocked ? slots[slot.idx] : null;
              const active = Boolean(entry?.[spec.slotItemKey]);
              const ready = Boolean(active && entry?.end && now >= entry.end);
              const working = Boolean(active && !ready);
              const isIdle = isUnlocked && !active;
              const isSelected = selection?.kind === "slot" && selection.idx === slot.idx;
              if (!isNextUnlock && !isIdle && !working && !ready) return null;
              let ay = spec.pinAy.default;
              let pinEl = null;
              if (isNextUnlock) {
                ay = "0.75";
                pinEl = (
                  <WorldAreaPin
                    glyphId="open_plot"
                    borderColor="#22C55E"
                    accentColor="#4ADE80"
                    isSelected={isSelected}
                    microTag={cedi(slotCost)}
                    title={`Unlock ${spec.slotSingular} #${slot.idx + 1} (${cedi(slotCost)})`}
                    onClick={() => handleSelectSlot(slot.idx)}
                  />
                );
              } else if (ready) {
                ay = spec.pinAy.ready;
                pinEl = (
                  <WorldAreaPin
                    glyphId={spec.glyphId}
                    borderColor="#22C55E"
                    accentColor="#4ADE80"
                    glowColor="#22C55E"
                    isReady
                    isSelected={isSelected}
                    title={`${spec.slotSingular} #${slot.idx + 1} · ${spec.readyPinSuffix}`}
                    onClick={() => handleSelectSlot(slot.idx)}
                  />
                );
              } else if (working && entry?.end) {
                ay = spec.pinAy.working;
                const total = Math.max(1, entry.end - (entry.start || now));
                const rem = Math.max(0, Math.ceil(entry.end - now));
                const pct = Math.min(100, Math.max(4, ((total - rem) / total) * 100));
                pinEl = (
                  <WorldAreaPin
                    glyphId={spec.glyphId}
                    borderColor="#EAB308"
                    accentColor="#FACC15"
                    isSelected={isSelected}
                    microTag={dur(rem)}
                    progressPct={pct}
                    progressColor={spec.workingProgressColor}
                    title={`${spec.slotSingular} #${slot.idx + 1} · ${spec.workingPinLabel} (${dur(rem)})`}
                    onClick={() => handleSelectSlot(slot.idx)}
                  />
                );
              } else if (isIdle) {
                ay = spec.pinAy.idle;
                pinEl = (
                  <WorldAreaPin
                    glyphId="open_plot"
                    borderColor="#6B7280"
                    accentColor="#9CA3AF"
                    dashed
                    isSelected={isSelected}
                    title={`${spec.slotSingular} #${slot.idx + 1} · Idle (Tap to ${spec.actionVerb.toLowerCase()})`}
                    onClick={() => handleSelectSlot(slot.idx)}
                  />
                );
              }
              return (
                <div
                  key={`${spec.badgeKeyPrefix}_${slot.idx}`}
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
          className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-start justify-between gap-2"
          style={isFS ? { top: "calc(0.625rem + env(safe-area-inset-top, 0px))" } : undefined}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {supplyBanner && (
              <CompoundDockButton
                onClick={supplyBanner.onAction}
                testId={`${spec.testIdPrefix}-hud-supply-btn`}
                variant="subtle"
                tone="emerald"
                className="pointer-events-auto !bg-[#0B0F17]/88 backdrop-blur-md shadow-[0_6px_18px_rgba(0,0,0,0.48)]"
              >
                <Sprout className="h-3.5 w-3.5 shrink-0" />
                <span className="tabular-nums">Crops: {supplyBanner.total}</span>
              </CompoundDockButton>
            )}
            {lockoutUntil > now && (
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-rose-500/45 bg-[#0B0F17]/90 px-2.5 py-1.5 font-mono text-[10px] font-bold text-rose-200 shadow-[0_6px_18px_rgba(0,0,0,0.48)] backdrop-blur-md tabular-nums">
                <Clock className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                <span>{spec.lockoutLabel}: {dur(lockoutUntil - now)}</span>
              </div>
            )}
          </div>
          <CompoundToolbarGroup>
            <CompoundIconButton onClick={handleResetCam} title="Reset Camera View" tone={hudTone}>
              <Scan className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => setIsFS((v) => !v)}
              title={isFS ? "Exit Fullscreen" : "Fullscreen Compound"}
              active={isFS}
              tone={hudTone}
            >
              {isFS ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </CompoundIconButton>
          </CompoundToolbarGroup>
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-16 z-30 flex flex-col items-center gap-1.5">
          {popups.map((item) => (
            <div key={item.id} className="payout-value-pop rounded-xl border border-emerald-400/50 bg-[#0B0F17]/94 px-3 py-1.5 text-center shadow-[0_8px_24px_rgba(0,0,0,0.6)] backdrop-blur-md">
              <div className="font-display text-sm uppercase text-emerald-300 tabular-nums">{item.label}</div>
              {item.sublabel && <div className="font-mono text-[10px] text-zinc-300">{item.sublabel}</div>}
            </div>
          ))}
        </div>

        <FacilityContextualDrawer
          selection={selection}
          now={now}
          slotLabelSingular={spec.slotSingular}
          slotLabelPlural={spec.slotPlural}
          hubTitle={spec.hubTitle}
          hubSubtitle={spec.hubSubtitle}
          actionVerb={spec.actionVerb}
          actionVerbGerund={spec.actionVerbGerund}
          unitLabel={spec.unitLabel}
          smuggleCategory={spec.smuggleCategory}
          testIdPrefix={spec.testIdPrefix}
          slots={slotsRuntime}
          maxSlots={spec.maxSlots}
          nextSlotCost={slotCost}
          products={products}
          stash={facilityState?.stash || {}}
          upgrades={upgrades}
          speedUpgradeKey={spec.speedUpgradeKey}
          onClose={() => setSelection(null)}
          onFocusSlot={handleSelectSlot}
          onBuySlot={() =>
            act(
              spec.actions.buySlot,
              { siteKey: scopedSiteKey },
              {
                onResult: () => {
                  playClick("confirm");
                  playFarmChime("unlock");
                  triggerHaptic("confirm");
                  toast.success(spec.buySlotToast);
                },
              }
            )
          }
          onStartSlot={(idx, itemId) => act(spec.actions.start, {[spec.slotIdxParam]: idx, [spec.itemIdParam]: itemId, siteKey: scopedSiteKey,})}
          onClaimSlot={handleClaimSlot}
          onClaimAll={handleClaimAll}
          onUpgrade={(upId) => act(spec.actions.upgrade, { upId, siteKey: scopedSiteKey }, {onResult: () => {playClick("confirm"); toast.success(spec.upgradeToast);},})}
          onOpenSmuggle={(cargo) => setSmuggleTarget(cargo)}
          supplyBanner={supplyBanner}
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
              tone={hudTone}
            />
          </div>
          <CompoundDock accentColor={accentColor} className="mx-auto">
            <div className="min-w-0 flex-1" title={resetIn > 0 ? `Heat resets in ${dur(resetIn)}` : "12h heat reset"}>
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] leading-none tabular-nums">
                <span className={`font-bold whitespace-nowrap ${hudTone === "amber" ? "text-amber-300" : "text-sky-300"}`}>
                  {slots.length}/{spec.maxSlots} {spec.slotPlural}
                </span>
                <span className="text-zinc-600">·</span>
                <span className={`inline-flex items-center gap-0.5 font-semibold whitespace-nowrap ${heat >= 50 ? "text-rose-400" : heat > 0 ? "text-amber-300" : "text-zinc-400"}`}>
                  <Flame className="h-3 w-3 shrink-0" />
                  +{Math.round(heat * 10) / 10}
                </span>
                <span className="hidden sm:inline text-zinc-600">·</span>
                <span className="hidden sm:inline text-zinc-400 truncate">{atmo.timeLabel}</span>
              </div>
              <div className="mt-1.5 h-1 w-full max-w-[150px] overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${heat >= 50 ? "bg-rose-500" : hudTone === "amber" ? "bg-amber-400" : "bg-sky-400"}`}
                  style={{ width: `${Math.min(100, Math.max(heat > 0 ? 4 : 0, heat))}%` }}
                />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <CompoundDockButton
                testId={spec.buyFirstBtnTestId}
                disabled={isMaxSlots}
                onClick={() => {if (isMaxSlots) return; handleSelectSlot(slots.length);}}
                variant="subtle"
                tone="emerald"
                title={isMaxSlots ? `All ${spec.maxSlots} unlocked` : `Unlock ${spec.slotSingular} #${slots.length + 1} (${cedi(slotCost)})`}
              >
                {!isMaxSlots && <Plus className="h-3.5 w-3.5 shrink-0" />}
                <span>{isMaxSlots ? "Max" : spec.slotSingular}</span>
              </CompoundDockButton>
              <CompoundDockButton
                onClick={handleSelectHub}
                variant={selection?.kind === "hub" ? "primary" : "subtle"}
                tone={hudTone}
                title={spec.hubTitle}
              >
                <Warehouse className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">{spec.hubShortLabel}</span>
              </CompoundDockButton>
              <CompoundDockButton
                onClick={handleClaimAll}
                variant={readyCount > 0 ? "primary" : "subtle"}
                tone={readyCount > 0 ? "emerald" : "neutral"}
                title={readyCount > 0 ? `Claim ${readyCount} ready` : `Inspect active ${spec.slotSingular.toLowerCase()}`}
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
            spec.actions.sell,
            {[spec.itemIdParam]: smuggleTarget.id, amount: qtySold, heatLevel, siteKey: scopedSiteKey,},
            {
              onResult: (r) => {
                resultPayload = r;
                playClick("cash");
                pushPopup(`+${cedi(r.payout)} Dirty`, spec.formatSmuggleSub(r.sold, smuggleTarget.title));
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
            spec.actions.sell,
            {[spec.itemIdParam]: smuggleTarget.id, amount: qtyLost, forfeited: true, heatLevel, siteKey: scopedSiteKey,},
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
