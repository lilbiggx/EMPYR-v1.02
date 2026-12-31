import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Clock, Flame, Maximize2, Minimize2, Plus, Scan, Sparkles, Warehouse } from "lucide-react";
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
import { cedi, dur } from "../../../lib/fmt";
import { toast } from "../../../lib/toastGate";
import { playClick } from "../../../lib/sound";
import { triggerHaptic } from "../../../lib/haptics";
import SmugglingMiniGameModal from "../../../components/game/SmugglingMiniGameModal";
import HerbalFarmScene3D, {createInitialFarmCamera,} from "../../../components/farm3d/HerbalFarmScene3D";
import FarmContextualDrawer from "../../../components/farm3d/FarmContextualDrawer";
import { useEmpireAtmosphereState } from "../../../components/farm3d/EmpireDaylightRig";
import { playFarmChime } from "../../../components/farm3d/farmTextures";
import { WorldAreaPin } from "../../../components/three/MapPinGlyph";
import { CompoundAAANatureProps, UniversalAAARig } from "../../../components/three/UniversalAAASceneKit";
import { useMapPerfProfile } from "../../../components/three/pixel";
import { reuploadAllProceduralTextures } from "../../../components/three/proceduralTextures";
import {BARN_POS, DEFAULT_CAM_DIST, DEFAULT_ISO_PITCH, DEFAULT_ISO_YAW, DIORAMA_CENTER, FARM_PLOT_SLOTS,} from "../../../components/farm3d/farmLayout";
export default function Farm({ siteKey = null, siteTitle = null } = {}) {
  const { player: p, config, derived: d, act } = useGamePick("player", "config", "derived", "act");
  const lowGraphics = useGraphicsStore((s) => s.lowGraphics);
  const perf = useMapPerfProfile();
  const softMode = lowGraphics || perf.isSoft;
  const cleanupContextRef = useRef(null);
  const atmo = useEmpireAtmosphereState();
  const now = useNow();
  useEffect(() => {return () => {cleanupContextRef.current?.(); cleanupContextRef.current = null;};}, []);
  const scopedSiteKey = siteKey && siteKey !== "farm" ? siteKey : null;
  const farmState = scopedSiteKey ? p?.facility_sites?.farm?.[scopedSiteKey] || { plots: [], stash: {}, up: {} } : p?.farm || { plots: [], stash: {}, up: {} };
  const plots = farmState.plots || [];
  const maxPlots = config.farm?.max_plots || 24;
  const readyCount = plots.filter((x) => x?.strain && x.end <= now).length;
  const full = plots.length >= maxPlots;
  const resetAt = Number(farmState?.heat_reset_at || 0);
  const resetIn = resetAt > now ? Math.min(12 * 3600, Math.max(0, Math.ceil(resetAt - now))) : 0;
  const farmHeat = resetAt > 0 && now >= resetAt ? 0 : Math.max(0, Number(scopedSiteKey ? farmState?.heat ?? 0 : d.farm?.heat ?? farmState?.heat ?? 0));
  const [selection, setSelection] = useState(null);
  const [smuggleTarget, setSmuggleTarget] = useState(null);
  const [webglLost, setWebglLost] = useState(false);
  const [popups, setPopups] = useState([]);
  const [isFS, setIsFS] = useState(false);
  const camRef = useRef(createInitialFarmCamera());
  const wateredPlotsRef = useRef({});
  const isDragGestureRef = useRef(false);
  const labelAnchorsRef = useRef({});
  const plotCost = Math.floor((config.farm?.plot_cost || 4000) * Math.pow(config.farm?.plot_growth || 2.3, plots.length));
  const firstEmptyIdx = plots.findIndex((x) => !x?.strain);
  const pointerStateRef = useRef({pointers: new Map(), startX: 0, startY: 0, lastX: 0, lastY: 0, pinchDist: 0, active: false,});
  const pushHarvestPopup = useCallback((label, sublabel = "") => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setPopups((prev) => [...prev.slice(-3), { id, label, sublabel }]);
    window.setTimeout(() => {setPopups((prev) => prev.filter((item) => item.id !== id));}, 2200);
  }, []);
  const focusCameraOn = useCallback((x, y, z, dist = 16.5) => {
    const c = camRef.current;
    c.desiredTargetX = x;
    c.desiredTargetY = y;
    c.desiredTargetZ = z;
    c.targetDist = THREE.MathUtils.clamp(dist, 12.5, 32);
  }, []);
  const handleSelectPlot = useCallback(
    (idx) => {
      const slot = FARM_PLOT_SLOTS[idx];
      if (!slot) return;
      playClick("tap");
      setSelection({ kind: "plot", idx });
      focusCameraOn(slot.x, slot.y + 0.35, slot.z, 15.8);
    },
    [focusCameraOn]
  );
  const handleSelectBarn = useCallback(() => {
    playClick("tap");
    setSelection({ kind: "barn" });
    focusCameraOn(BARN_POS[0], BARN_POS[1] + 0.9, BARN_POS[2], 16.2);
  }, [focusCameraOn]);
  const handleSnapRotate90 = useCallback(() => {playClick("toggle"); camRef.current.targetYaw += Math.PI / 2;}, []);
  const handleZoomIn = useCallback(() => {
    playClick("tap");
    camRef.current.targetDist = THREE.MathUtils.clamp(camRef.current.targetDist * 0.84, 12.5, 34);
  }, []);
  const handleZoomOut = useCallback(() => {
    playClick("tap");
    camRef.current.targetDist = THREE.MathUtils.clamp(camRef.current.targetDist * 1.18, 12.5, 34);
  }, []);
  const handleResetCamera = useCallback(() => {
    playClick("tap");
    const c = camRef.current;
    c.targetYaw = DEFAULT_ISO_YAW;
    c.targetPitch = DEFAULT_ISO_PITCH;
    c.targetDist = DEFAULT_CAM_DIST;
    c.desiredTargetX = DIORAMA_CENTER[0];
    c.desiredTargetY = DIORAMA_CENTER[1];
    c.desiredTargetZ = DIORAMA_CENTER[2];
  }, []);
  const handleWaterPlot = useCallback((idx) => {wateredPlotsRef.current[idx] = Date.now() / 1000;}, []);
  const handleQuickHarvestReady = useCallback(() => {
    if (readyCount === 0) {
      const firstGrowing = plots.findIndex((pl) => pl?.strain && pl.end > now);
      if (firstGrowing >= 0) {handleSelectPlot(firstGrowing);} else {handleSelectBarn();}
      return;
    }
    act(
      "farm_harvest",
      { plot: "all", siteKey: scopedSiteKey },
      {
        onResult: (r) => {
          const harvestMap = r?.harvest || {};
          let totalUnits = 0;
          let herbUnits = 0;
          let totalEst = 0;
          Object.entries(harvestMap).forEach(([sid, qty]) => {
            const q = Number(qty || 0);
            totalUnits += q;
            const st = config.strains.find((x) => x.id === sid);
            if (st?.category === "herb") {herbUnits += q;} else {const price = Number(d.farm?.prices?.[sid] || st?.price || 0); totalEst += q * price;}
          });
          playClick("cash");
          playFarmChime("harvest");
          triggerHaptic("confirm");
          pushHarvestPopup(
            totalEst > 0 ? `+${cedi(totalEst)} Dirty${herbUnits > 0 ? ` · +${herbUnits} Herbs` : ""}` : `+${herbUnits || totalUnits} Medicinal Herbs`,
            `Harvested ${readyCount} Ready Bed${readyCount > 1 ? "s" : ""}`
          );
          toast.success(herbUnits > 0 && totalEst === 0 ? `Harvested ${herbUnits} medicinal herbs for Recovery Tonics!` : `Harvested ${totalUnits} bunches into Barn Stash!`);
        },
      }
    );
  }, [readyCount, plots, now, handleSelectPlot, handleSelectBarn, act, scopedSiteKey, config.strains, d.farm?.prices, pushHarvestPopup,]);
  const handleQuickNextPlot = useCallback(() => {if (full) {toast.info("All 24 terraced plots are unlocked!"); return;} handleSelectPlot(plots.length);}, [full, plots.length, handleSelectPlot]);
  const onPointerDown = useCallback((e) => {
    const ps = pointerStateRef.current;
    ps.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ps.pointers.size === 1) {
      ps.active = true;
      ps.startX = e.clientX;
      ps.startY = e.clientY;
      ps.lastX = e.clientX;
      ps.lastY = e.clientY;
      isDragGestureRef.current = false;
    } else if (ps.pointers.size === 2) {
      isDragGestureRef.current = true;
      const pts = Array.from(ps.pointers.values());
      ps.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  }, []);
  const onPointerMove = useCallback((e) => {
    const ps = pointerStateRef.current;
    if (!ps.pointers.has(e.pointerId)) return;
    ps.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ps.pointers.size === 2) {
      const pts = Array.from(ps.pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (ps.pinchDist > 0) {const delta = ps.pinchDist - dist; camRef.current.targetDist = THREE.MathUtils.clamp(camRef.current.targetDist + delta * 0.045, 12.5, 34);}
      ps.pinchDist = dist;
      isDragGestureRef.current = true;
      return;
    }
    if (!ps.active) return;
    const totalMove = Math.hypot(e.clientX - ps.startX, e.clientY - ps.startY);
    if (totalMove > 4) {isDragGestureRef.current = true;}
    if (isDragGestureRef.current) {
      const dx = e.clientX - ps.lastX;
      const dy = e.clientY - ps.lastY;
      camRef.current.targetYaw -= dx * 0.0075;
      camRef.current.targetPitch = THREE.MathUtils.clamp(camRef.current.targetPitch + dy * 0.0055, 0.32, 1.12);
    }
    ps.lastX = e.clientX;
    ps.lastY = e.clientY;
  }, []);
  const onPointerUpOrCancel = useCallback((e) => {
    const ps = pointerStateRef.current;
    ps.pointers.delete(e.pointerId);
    if (ps.pointers.size < 2) {ps.pinchDist = 0;}
    if (ps.pointers.size === 0) {ps.active = false; window.setTimeout(() => {isDragGestureRef.current = false;}, 40);}
  }, []);
  const onWheel = useCallback((e) => {camRef.current.targetDist = THREE.MathUtils.clamp(camRef.current.targetDist + e.deltaY * 0.015, 12.5, 34);}, []);
  useEffect(() => {
    const onKey = (e) => {if (e.key === "Escape") setSelection(null);};
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const pageBody = (
    <div
      data-testid="farm-page"
      className={
        isFS
          ? "fixed inset-0 z-[72] flex flex-col overflow-hidden bg-[#1d2438] select-none"
          : "relative flex h-full min-h-[540px] w-full flex-col overflow-hidden bg-[#1d2438] select-none"
      }
    >
      <div className="relative h-full w-full flex-1 touch-none" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUpOrCancel} onPointerCancel={onPointerUpOrCancel} onWheel={onWheel} >
        {webglLost ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="font-display text-lg uppercase text-amber-300">3D Farmstead Graphics Paused</div>
            <p className="max-w-xs text-xs text-zinc-400">WebGL context was interrupted on this device. Tap below to restore the hillside diorama.</p>
            <button type="button" onClick={() => setWebglLost(false)} className="btn-press rounded-md border border-amber-400 bg-amber-500/20 px-4 py-2 font-display text-xs uppercase text-amber-200" >
              Reload 3D Farmstead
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
            camera={{ fov: 35, near: 0.5, far: 140, position: [16, 14, 16] }}
            onCreated={({ gl }) => {
              const dom = gl.domElement;
              cleanupContextRef.current?.();
              const handleLost = (ev) => {ev.preventDefault(); setWebglLost(true);};
              const handleRestored = () => {setWebglLost(false); reuploadAllProceduralTextures();};
              dom.addEventListener("webglcontextlost", handleLost, false);
              dom.addEventListener("webglcontextrestored", handleRestored, false);
              cleanupContextRef.current = () => {dom.removeEventListener("webglcontextlost", handleLost, false); dom.removeEventListener("webglcontextrestored", handleRestored, false);};
            }}
            onPointerMissed={() => {if (!isDragGestureRef.current) setSelection(null);}}
          >
            <UniversalAAARig enablePostFX={!softMode} />
            <CompoundAAANatureProps
              position={[-12.2, 0.02, -9.8]}
              scale={0.9}
              rotationY={0.52}
              accentColor="#4ade80"
              compact
            />
            <HerbalFarmScene3D
              scopedSiteKey={scopedSiteKey}
              selection={selection}
              onSelectPlot={handleSelectPlot}
              onSelectBarn={handleSelectBarn}
              camRef={camRef}
              isDragGestureRef={isDragGestureRef}
              wateredPlotsRef={wateredPlotsRef}
              labelAnchorsRef={labelAnchorsRef}
              now={now}
            />
          </Canvas>
        )}
        {!webglLost && (
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            <div ref={(el) => {labelAnchorsRef.current.barn = el;}} className="absolute left-0 top-0 will-change-transform" style={{ opacity: 0, transformOrigin: "50% 100%" }} >
              <WorldAreaPin glyphId="farm" borderColor="#A855F7" accentColor="#C084FC" isSelected={selection?.kind === "barn"} title="Drying Barn · Farm Ops" onClick={handleSelectBarn} />
            </div>
            {FARM_PLOT_SLOTS.map((slot) => {
              const isUnlocked = slot.idx < plots.length;
              const isNextUnlock = slot.idx === plots.length && !full;
              const pl = isUnlocked ? plots[slot.idx] : null;
              const strain = pl?.strain ? config.strains.find((s) => s.id === pl.strain) : null;
              const isEmpty = isUnlocked && !strain;
              const isReady = Boolean(strain && pl?.end && now >= pl.end);
              const isGrowing = Boolean(strain && !isReady);
              const isSelected = selection?.kind === "plot" && selection.idx === slot.idx;
              if (!isNextUnlock && !isEmpty && !isGrowing && !isReady) {return null;}
              let ay = "0.72";
              let pinEl = null;
              if (isNextUnlock) {
                ay = "0.62";
                pinEl = (
                  <WorldAreaPin
                    glyphId="open_plot"
                    borderColor="#22C55E"
                    accentColor="#4ADE80"
                    isSelected={isSelected}
                    microTag={cedi(plotCost)}
                    title={`Unlock Plot #${slot.idx + 1} (${cedi(plotCost)})`}
                    onClick={() => handleSelectPlot(slot.idx)}
                  />
                );
              } else if (isReady) {
                ay = "1.45";
                pinEl = (
                  <WorldAreaPin
                    glyphId="farm"
                    borderColor="#22C55E"
                    accentColor="#4ADE80"
                    glowColor="#22C55E"
                    isReady
                    isSelected={isSelected}
                    title={`Plot #${slot.idx + 1} · Harvest Ready`}
                    onClick={() => handleSelectPlot(slot.idx)}
                  />
                );
              } else if (isGrowing && pl?.end) {
                ay = "0.95";
                const st = Number(pl.start || pl.planted || now);
                const total = Math.max(1, pl.end - st);
                const remSec = Math.max(0, Math.ceil(pl.end - now));
                const pct = Math.min(100, Math.max(4, ((total - remSec) / total) * 100));
                pinEl = (
                  <WorldAreaPin
                    glyphId="farm"
                    borderColor="#EAB308"
                    accentColor="#FACC15"
                    isSelected={isSelected}
                    microTag={dur(remSec)}
                    progressPct={pct}
                    progressColor="#4ADE80"
                    title={`Plot #${slot.idx + 1} · Growing (${dur(remSec)})`}
                    onClick={() => handleSelectPlot(slot.idx)}
                  />
                );
              } else if (isEmpty) {
                ay = "0.55";
                pinEl = (
                  <WorldAreaPin
                    glyphId="open_plot"
                    borderColor="#6B7280"
                    accentColor="#9CA3AF"
                    dashed
                    isSelected={isSelected}
                    title={`Plot #${slot.idx + 1} · Empty (Tap to plant)`}
                    onClick={() => handleSelectPlot(slot.idx)}
                  />
                );
              }
              return (
                <div
                  key={`badge_${slot.idx}`}
                  data-ay={ay}
                  ref={(el) => {if (el) {labelAnchorsRef.current[`plot_${slot.idx}`] = el;} else {delete labelAnchorsRef.current[`plot_${slot.idx}`];}}}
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
          <div className="flex items-center gap-1.5">
            {p.cooldowns?.farm_until > now && (
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-rose-500/45 bg-[#0B0F17]/90 px-2.5 py-1.5 font-mono text-[10px] font-bold text-rose-200 shadow-[0_6px_18px_rgba(0,0,0,0.48)] backdrop-blur-md tabular-nums">
                <Clock className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                <span>Lockout {dur(p.cooldowns.farm_until - now)}</span>
              </div>
            )}
          </div>
          <CompoundToolbarGroup>
            <CompoundIconButton onClick={handleResetCamera} title="Reset Camera View" tone="emerald">
              <Scan className="h-3.5 w-3.5" />
            </CompoundIconButton>
            <CompoundIconButton
              onClick={() => setIsFS((v) => !v)}
              title={isFS ? "Exit Fullscreen" : "Fullscreen Farmstead"}
              active={isFS}
              tone="emerald"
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

        <FarmContextualDrawer
          selection={selection}
          scopedSiteKey={scopedSiteKey}
          now={now}
          onClose={() => setSelection(null)}
          onFocusPlot={handleSelectPlot}
          onWaterPlot={handleWaterPlot}
          onHarvestFeedback={pushHarvestPopup}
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
              onRotate={handleSnapRotate90}
              tone="emerald"
            />
          </div>
          <CompoundDock accentColor="#22C55E" className="mx-auto">
            <div className="min-w-0 flex-1" title={resetIn > 0 ? `Heat resets in ${dur(resetIn)}` : "12h heat reset"}>
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] leading-none tabular-nums">
                <span data-testid="farm-plot-count" className="font-bold text-emerald-300 whitespace-nowrap">
                  {plots.length}/{maxPlots} Plots
                </span>
                <span className="text-zinc-600">·</span>
                <span className={`inline-flex items-center gap-0.5 font-semibold whitespace-nowrap ${farmHeat >= 50 ? "text-rose-400" : farmHeat > 0 ? "text-amber-300" : "text-zinc-400"}`}>
                  <Flame className="h-3 w-3 shrink-0" />
                  +{Math.round(farmHeat * 10) / 10}
                </span>
                <span className="hidden sm:inline text-zinc-600">·</span>
                <span className="hidden sm:inline text-zinc-400 truncate">{atmo.timeLabel}</span>
              </div>
              <div className="mt-1.5 h-1 w-full max-w-[150px] overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${farmHeat >= 50 ? "bg-rose-500" : "bg-emerald-400"}`}
                  style={{ width: `${Math.min(100, Math.max(farmHeat > 0 ? 4 : 0, farmHeat))}%` }}
                />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <CompoundDockButton
                testId="farm-buy-plot-btn"
                disabled={full}
                onClick={handleQuickNextPlot}
                variant="subtle"
                tone="emerald"
                title={full ? "All 24 plots unlocked" : `Unlock Plot #${plots.length + 1} (${cedi(plotCost)})`}
              >
                {!full && <Plus className="h-3.5 w-3.5 shrink-0" />}
                <span>{full ? "Max" : "Plot"}</span>
              </CompoundDockButton>
              <CompoundDockButton
                onClick={handleSelectBarn}
                variant={selection?.kind === "barn" ? "primary" : "subtle"}
                tone="amber"
                title="Barn Operations"
              >
                <Warehouse className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Barn</span>
              </CompoundDockButton>
              <CompoundDockButton
                onClick={handleQuickHarvestReady}
                variant={readyCount > 0 ? "primary" : "subtle"}
                tone={readyCount > 0 ? "emerald" : "neutral"}
                title={readyCount > 0 ? `Harvest ${readyCount} ready plots` : "Inspect active plots"}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span className="tabular-nums">Harvest ({readyCount})</span>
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
            "farm_sell",
            {strain: smuggleTarget.id, amount: qtySold, smuggled: true, heatLevel, siteKey: scopedSiteKey,},
            {
              onResult: (r) => {
                resultPayload = r;
                playClick("cash");
                pushHarvestPopup(`+${cedi(r.payout || r.cash)} Dirty`, `Smuggled ${r.sold}× ${smuggleTarget.title}`);
                toast.success(`Smuggled ${r.sold}x ${smuggleTarget.title} for ${cedi(r.payout || r.cash)} dirty cedis (+${r.heatDelta ?? 10} Heat)!`);
              },
            }
          );
          return resultPayload;
        }}
        onFail={(qtyLost, _cashout, heatLevel) => {
          if (!smuggleTarget) return null;
          let resultPayload = null;
          act(
            "farm_sell",
            {strain: smuggleTarget.id, amount: qtyLost, smuggled: true, forfeited: true, heatLevel, siteKey: scopedSiteKey,},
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
