import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Car,
  Coins,
  Star,
  Building2,
  Users,
  Trophy,
  Sparkles,
  CheckCircle2,
  Skull,
  Smartphone,
  Sun,
  Moon,
  CloudRain,
  Wind,
  CloudFog,
  Zap,
  Flame,
} from "lucide-react";
import { useGame } from "../../store/game";
import { cedi } from "../../lib/fmt";
import { toast } from "../../lib/toastGate";
import { isHapticsEnabled, setHapticsEnabled } from "../../lib/haptics";
import { recordMiniGameRun } from "./minigames/miniGameShared";
import {
  DRIVER_TRAITS,
  buildCombinedVehicleCatalog,
  buildSyndicateCrewRoster,
  computeDriverGameplayMods,
  computeInitialChaseStars,
  computeLiveEmpyrChaseRackets,
  getBailCost,
  loadSrwState,
  saveSrwState,
} from "./carchase/syndicateRoadData";
import { createSyndicateChaseAudio } from "./carchase/syndicateRoadAudio";
import { createSyndicateRoadEngine } from "./carchase/syndicateRoadWorld";
import ChaseHudControls from "./carchase/ChaseHudControls";
import SafehouseOverlay, { getCrewPortraitUrl } from "./carchase/SafehouseOverlay";

const HAPTIC_PATTERNS = {
  steer: 6,
  coin: 10,
  nearMiss: [12, 16, 14],
  smash: 16,
  scrape: 12,
  hit: [38, 22, 34],
  wreck: [28, 20, 48],
  gameover: [80, 36, 110],
};

function sanitizeDriverForGlobal(driver) {
  if (!driver) return null;
  return {
    id: driver.id,
    name: driver.name,
    archetype: driver.archetype,
    trait: driver.trait || null,
    level: driver.level,
    stats: { ...(driver.stats || {}) },
    appearance: { ...(driver.appearance || {}) },
    status: driver.status,
    xp: driver.xp || 0,
  };
}

function getEmpyrAtmosphereLabels(hour = 13.0, weather = "clear") {
  const h = ((Number(hour) || 0) % 24 + 24) % 24;
  const timeLabel =
    h >= 19.3 || h < 5.3 ? "Night" : h >= 5.3 && h < 7.6 ? "Dawn" : h >= 16.4 && h < 19.3 ? "Dusk" : "Day";
  const isNight = timeLabel === "Night";
  const w = String(weather || "clear").toLowerCase();
  const weatherLabel =
    w === "rain"
      ? "Rain"
      : w === "thunderstorm"
        ? "Storm"
        : w === "harmattan"
          ? "Harmattan"
          : w === "fog"
            ? "Mist"
            : "Clear";
  return { timeLabel, weatherLabel, weatherKey: w, isNight };
}

const CHASE_APPROACHES = [
  { id: "ghost_route", label: "Ghost", tag: "-30% Heat · +10%", speedMult: 0.96, armorMult: 1.0, payoutMult: 1.1, heatMult: 0.7 },
  { id: "turbo_run", label: "Turbo", tag: "+12% Spd · +25%", speedMult: 1.12, armorMult: 0.92, payoutMult: 1.25, heatMult: 1.15 },
  { id: "armored_ram", label: "Ram", tag: "+35% Arm · +15%", speedMult: 0.94, armorMult: 1.35, payoutMult: 1.15, heatMult: 1.05 },
];

export default function CarChaseModal({
  onClose,
  deployedCrew = null,
  onBackToCrewPicker = undefined,
  smuggling = null,
  storyTargetSec = 0,
  storyLabel = "",
}) {
  const player = useGame((s) => s.player);
  const config = useGame((s) => s.config);
  const act = useGame((s) => s.act);
  const claimMiniGameReward = useGame((s) => s.claimMiniGameReward);
  const mapHour = useGame((s) => s.mapHour ?? 13.0);
  const mapWeather = useGame((s) => s.mapWeather ?? "clear");

  const [srwState, setSrwState] = useState(() => loadSrwState());
  const [phase, setPhase] = useState("title");
  const [safehouseTab, setSafehouseTab] = useState(null);
  const [tacticalApproach, setTacticalApproach] = useState("turbo_run");
  const activeApproach = useMemo(
    () => CHASE_APPROACHES.find((a) => a.id === tacticalApproach) || CHASE_APPROACHES[1],
    [tacticalApproach]
  );
  const [muted, setMuted] = useState(false);
  const [hapticsOn, setHapticsOn] = useState(() => isHapticsEnabled());
  const [summary, setSummary] = useState(null);
  const [hud, setHud] = useState({
    runCash: 0,
    pickedUpCash: 0,
    cashPickupsCount: 0,
    dirtyReward: 0,
    multiplier: 1,
    heatStars: 1,
    heatPct: 0,
    hp: 100,
    maxHp: 100,
    inVehicle: true,
    vehicleName: "Getaway Coupe",
    burning: false,
    bustedPct: 0,
    canHijack: false,
    hijackName: "",
    policeWrecked: 0,
    roadblocksSmashed: 0,
    nearMisses: 0,
    cashStreak: 0,
    speedKmh: 0,
    driftCharge: 0,
    boostActive: false,
    elapsed: 0,
    smuggleRemainingM: 0,
    smuggleProximity: 0,
  });
  const [touchState, setTouchState] = useState({
    left: false,
    right: false,
    reverse: false,
    joyOrigin: null,
    joyKnob: null,
  });

  const canvasMountRef = useRef(null);
  const engineRef = useRef(null);
  const audioRef = useRef(null);
  const activePointersRef = useRef(new Map());
  const joyPointerRef = useRef(null);
  const reverseBtnHeldRef = useRef(false);
  const keyStateRef = useRef({ left: false, right: false, up: false, down: false });
  const phaseRef = useRef(phase);
  const inVehicleRef = useRef(true);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    inVehicleRef.current = hud.inVehicle;
  }, [hud.inVehicle]);
  useEffect(() => {
    saveSrwState(srwState);
  }, [srwState]);

  const cleanCash = useMemo(() => Math.max(0, Number(player?.clean || 0)), [player?.clean]);
  const liveHeat = useMemo(() => Math.max(0, Math.min(100, Number(player?.heat || 0))), [player?.heat]);
  const liveRackets = useMemo(() => computeLiveEmpyrChaseRackets(player), [player]);
  const roster = useMemo(() => buildSyndicateCrewRoster(player), [player]);
  const vehicles = useMemo(
    () => buildCombinedVehicleCatalog(player, srwState.unlockedVehicles),
    [player, srwState.unlockedVehicles]
  );

  const activeDriver = useMemo(() => {
    const readyRoster = roster.filter((m) => m.status === "IDLE");
    if (readyRoster.length === 0) return null;
    if (srwState.assignedDriverId) {
      const found = readyRoster.find((d) => d.id === srwState.assignedDriverId);
      if (found) return found;
    }
    if (deployedCrew?.id) {
      const dep = readyRoster.find((d) => d.id === deployedCrew.id);
      if (dep) return dep;
    }
    return readyRoster[0];
  }, [roster, srwState.assignedDriverId, deployedCrew]);

  useEffect(() => {
    if (!deployedCrew?.id) return;
    const match = roster.find((m) => m.id === deployedCrew.id && m.status === "IDLE");
    if (match && srwState.assignedDriverId !== match.id) {
      setSrwState((prev) => ({ ...prev, assignedDriverId: match.id }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deployedCrew?.id]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.assignedDriver = sanitizeDriverForGlobal(activeDriver);
    }
  }, [activeDriver]);

  const selectedVehicle = useMemo(() => {
    const found = vehicles.find((v) => v.id === srwState.selectedVehicleId && v.unlocked);
    if (found) return found;
    return vehicles.find((v) => v.unlocked) || vehicles[0];
  }, [vehicles, srwState.selectedVehicleId]);

  const activeMods = useMemo(
    () => computeDriverGameplayMods(activeDriver, liveRackets),
    [activeDriver, liveRackets]
  );

  const fireHaptic = useCallback(
    (type, intensity = 0) => {
      if (!hapticsOn || typeof navigator === "undefined" || !navigator.vibrate) return;
      if (type === "proximity") {
        const clamped = Math.max(0, Math.min(1, Number(intensity) || 0));
        try {
          navigator.vibrate(Math.round(10 + clamped * 26));
        } catch {}
        return;
      }
      const pattern = HAPTIC_PATTERNS[type];
      if (pattern) {
        try {
          navigator.vibrate(pattern);
        } catch {}
      }
    },
    [hapticsOn]
  );

  const latestRef = useRef({
    activeDriver,
    selectedVehicle,
    liveRackets,
    smuggling,
    player,
    act,
    claimMiniGameReward,
    fireHaptic,
    activeApproach,
  });
  latestRef.current = {
    activeDriver,
    selectedVehicle,
    liveRackets,
    smuggling,
    player,
    act,
    claimMiniGameReward,
    fireHaptic,
    activeApproach,
  };

  const handleRunEnd = useCallback(
    (result) => {
      const {
        activeDriver: driver,
        selectedVehicle: veh,
        smuggling: smug,
        act: doAct,
        claimMiniGameReward: claimReward,
        activeApproach: approach,
      } = latestRef.current;

      const finishStars = Math.max(1, Math.min(5, Number(result.heatStars || 1)));
      const elapsedSec = Math.max(1, Math.round(result.elapsed || 0));
      const rawRunXp = Math.max(0, Math.round(result.earnedXp || 0));
      const scaledCrewXp = Math.max(10, Math.min(180, Math.round(rawRunXp / 4 + elapsedSec * 0.6)));
      let driverName = driver?.name || "Boss";

      if (smug) {
        smug.onFail?.(smug.selectedQty, smug.effectiveCashout, finishStars);
        const cashVal = Number(smug.effectiveCashout || 0);
        const valTier =
          cashVal >= 200000 ? 5 : cashVal >= 80000 ? 4 : cashVal >= 30000 ? 3 : cashVal >= 10000 ? 2 : 1;
        const smuggleTier = Math.max(1, Math.min(5, Math.max(finishStars, valTier)));
        const cargoName = smug.cargo?.title || smug.cargo?.name || smug.cargoTitle || "Contraband";
        let arrestHours = Math.round(8 + ((smuggleTier - 1) / 4) * 16);
        try {
          if (driver?.isMainCrew && driver?.id) {
            const arrRes = doAct?.(
              "arrest_smuggle_driver",
              { driverId: driver.id, tier: smuggleTier, heatLevel: finishStars, cargoName },
              { silent: true, confirmed: true }
            );
            if (arrRes?.result?.arrestHours) {
              arrestHours = Number(arrRes.result.arrestHours);
            }
            const arrestedName = arrRes?.result?.arrested?.name || driverName;
            toast.error(`Police arrested ${arrestedName} for ${arrestHours}h after Tier ${smuggleTier} smuggling bust!`);
          } else {
            toast.error(`Smuggling run busted (${finishStars}★).`);
          }
        } catch {
          // keep minigame resilient
        }
        setSummary({
          ...result,
          elapsed: elapsedSec,
          earnedXp: 0,
          driverId: driver?.id,
          driverName,
          vehicleName: veh?.name || "Getaway Coupe",
          leveledUp: false,
          newLevel: driver?.level || 1,
          smuggleOutcome: "failed",
          arrestHours: driver?.isMainCrew ? arrestHours : 0,
          arrestTier: smuggleTier,
        });
        setPhase("summary");
        return;
      }

      const pickedUpCash = Math.max(0, Math.round(result.pickedUpCash || 0));
      const nearMisses = Math.max(0, Number(result.nearMisses || 0));
      const roadblocksSmashed = Math.max(0, Number(result.roadblocksSmashed || 0));
      const masteryBadges = [];
      let masteryBonusPct = 0;
      if (nearMisses >= 4) {
        masteryBadges.push("Near-Miss Ace +15%");
        masteryBonusPct += 0.15;
      }
      if (roadblocksSmashed >= 2 || (result.policeWrecked || 0) >= 3) {
        masteryBadges.push("Wrecker +15%");
        masteryBonusPct += 0.15;
      }
      if (!result.busted && elapsedSec >= 25) {
        masteryBadges.push("Clean Getaway +10%");
        masteryBonusPct += 0.1;
      }
      const payoutMult = (approach?.payoutMult || 1) * (1 + masteryBonusPct);
      const mainDirtyCash = Math.max(pickedUpCash, Math.round((result.dirtyCashReward ?? pickedUpCash) * payoutMult));
      const finalScore = Math.max(0, Math.round(mainDirtyCash + (result.chaosScore || 0)));
      const gearParts = finishStars >= 3 ? Math.min(4, finishStars - 1) : 0;
      const heatStarDelta = Math.min(1.2, Math.max(0.15, Number((finishStars * 0.2 * (approach?.heatMult || 1)).toFixed(2))));
      const heatPtsDelta = Math.max(2, Math.min(24, Math.round(heatStarDelta * 20)));

      let crewXpResult = null;
      try {
        recordMiniGameRun("car_chase", {
          score: finalScore,
          cash: mainDirtyCash,
          wrecked: result.policeWrecked || 0,
          heatLevel: finishStars,
          elapsedSec,
        });
        if (driver?.isMainCrew && driver?.id) {
          const validArch = ["Driver", "Enforcer", "Infiltrator", "Hacker"].includes(driver.archetype)
            ? driver.archetype
            : "Driver";
          const res = claimReward?.({
            crewId: driver.id,
            archetype: validArch,
            dirtyCash: mainDirtyCash,
            gearParts,
            score: finalScore,
            heatDelta: heatStarDelta,
            elapsedSec,
            crewXp: scaledCrewXp,
            isCarChase: true,
          });
          crewXpResult = res?.crewXpResult || null;
        } else {
          const res = doAct?.("car_chase_reward", {
            score: finalScore,
            cash: mainDirtyCash,
            heatLevel: finishStars,
            heatDelta: heatPtsDelta,
            elapsed: elapsedSec,
          });
          crewXpResult = res?.result?.crewXpResult || null;
        }
        useGame.getState().onGameStoryAction?.("story_sync");
      } catch {
        // keep minigame resilient
      }

      const metStoryTarget = storyTargetSec > 0 && elapsedSec >= storyTargetSec;
      const shownXp = crewXpResult ? crewXpResult.xpGained : Math.max(10, Math.round(finalScore / 10));
      setSummary({
        ...result,
        elapsed: elapsedSec,
        pickedUpCash,
        earnedXp: shownXp,
        xpTargetLabel: driver?.isMainCrew ? "Crew XP" : "Boss XP",
        driverId: driver?.id,
        driverName,
        vehicleName: veh?.name || "Getaway Coupe",
        leveledUp: Boolean(crewXpResult?.leveledUp),
        newLevel: crewXpResult?.newLvl || driver?.level || 1,
        mainDirtyCash,
        gearParts,
        masteryBadges,
        approachLabel: approach?.label,
        smuggleOutcome: null,
        metStoryTarget,
        storyTargetSec,
      });
      setPhase("summary");
    },
    [storyTargetSec]
  );

  const handleSmuggleVictory = useCallback((res) => {
    const { activeDriver: driver, selectedVehicle: veh, smuggling: smug, activeApproach: approach } = latestRef.current;
    const finishStars = Math.max(1, Math.min(5, Number(res?.heatLevel || 1)));
    const elapsedSec = Math.max(1, Math.round(res?.elapsed || 1));
    const crewXp = Math.max(18, Math.min(180, Math.round(28 + elapsedSec * 0.8 + (res?.wrecked || 0) * 8)));
    const bonusCash = Math.max(600, Math.round((smug?.effectiveCashout || 1200) * 0.35 * (approach?.payoutMult || 1)));
    const masteryBadges = [];
    if ((res?.nearMisses || 0) >= 3) masteryBadges.push("Ghost Weaving");
    if ((res?.wrecked || 0) >= 2) masteryBadges.push("Escort Breaker");
    masteryBadges.push(`${approach?.label || "Tactical"} Clear`);

    const smuggleResult = smug?.onComplete?.(smug.selectedQty, finishStars);
    let crewXpResult = null;
    try {
      const rewardRes = latestRef.current.act?.(
        "car_chase_reward",
        {
          score: Math.round(bonusCash),
          cash: 0,
          heatLevel: finishStars,
          heatDelta: Math.max(2, Math.min(16, finishStars * 3)),
          elapsed: elapsedSec,
          crewId: driver?.isMainCrew ? driver.id : undefined,
          crewXp: driver?.isMainCrew ? crewXp : 0,
        },
        { silent: true }
      );
      crewXpResult = rewardRes?.result?.crewXpResult || null;
      useGame.getState().onGameStoryAction?.("story_sync");
    } catch {
      // keep minigame resilient
    }

    const smugglePickedUp = Math.max(0, Math.round(res?.pickedUpCash || 0));
    const smugglePayout = Math.max(
      0,
      Math.round(Number(smuggleResult?.payout ?? smuggleResult?.cash ?? smug?.effectiveCashout ?? 0))
    );
    setSummary({
      busted: false,
      runCash: bonusCash,
      pickedUpCash: smugglePickedUp,
      cashPickupsCount: res?.cashPickupsCount || 0,
      mainDirtyCash: smugglePayout,
      smuggledQty: Number(smuggleResult?.sold ?? smug?.selectedQty ?? 0),
      smuggledTitle: smug?.cargo?.title || "Stash",
      policeWrecked: res?.wrecked || 0,
      heatStars: finishStars,
      elapsed: elapsedSec,
      earnedXp: crewXpResult ? crewXpResult.xpGained : crewXp,
      xpTargetLabel: driver?.isMainCrew ? "Crew XP" : "Boss XP",
      driverId: driver?.id,
      driverName: driver?.name || "Boss",
      vehicleName: veh?.name || "Getaway Coupe",
      leveledUp: Boolean(crewXpResult?.leveledUp),
      newLevel: crewXpResult?.newLvl || driver?.level || 1,
      masteryBadges,
      approachLabel: approach?.label,
      smuggleOutcome: "victory",
    });
    setPhase("summary");
  }, []);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return undefined;
    const audio = createSyndicateChaseAudio();
    audioRef.current = audio;
    const engine = createSyndicateRoadEngine({
      container,
      audio,
      player: latestRef.current.player,
      config,
      getAtmosphere: () => {
        const st = useGame.getState();
        return { mapHour: st.mapHour ?? 13.0, mapWeather: st.mapWeather ?? "clear" };
      },
      onHudUpdate: (snap) => setHud(snap),
      onRunEnd: handleRunEnd,
      onSmuggleVictory: handleSmuggleVictory,
      onHaptic: (t, intensity) => latestRef.current.fireHaptic(t, intensity),
    });
    engineRef.current = engine;
    engine.setupPreviewScene({
      driver: latestRef.current.activeDriver,
      vehicleSpec: latestRef.current.selectedVehicle,
      rackets: latestRef.current.liveRackets,
    });
    return () => {
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== "title" || !engineRef.current) return;
    engineRef.current.setupPreviewScene({
      driver: activeDriver,
      vehicleSpec: selectedVehicle,
      rackets: liveRackets,
    });
  }, [phase, activeDriver, selectedVehicle, liveRackets]);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted]);

  const syncInputToEngine = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    let touchLeft = false;
    let touchRight = false;
    activePointersRef.current.forEach((side) => {
      if (side === "left") touchLeft = true;
      if (side === "right") touchRight = true;
    });
    const kb = keyStateRef.current;
    const left = touchLeft || kb.left;
    const right = touchRight || kb.right;
    const reverse = reverseBtnHeldRef.current || kb.down || (left && right);
    eng.setInput({ left, right, up: kb.up, down: kb.down, reverse });
    setTouchState((prev) => {
      if (prev.left === left && prev.right === right && prev.reverse === reverse) return prev;
      return { ...prev, left, right, reverse };
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (phaseRef.current !== "playing") return;
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") {
        e.preventDefault();
        keyStateRef.current.left = true;
        syncInputToEngine();
      } else if (k === "arrowright" || k === "d") {
        e.preventDefault();
        keyStateRef.current.right = true;
        syncInputToEngine();
      } else if (k === "arrowup" || k === "w") {
        e.preventDefault();
        keyStateRef.current.up = true;
        syncInputToEngine();
      } else if (k === "arrowdown" || k === "s") {
        e.preventDefault();
        keyStateRef.current.down = true;
        syncInputToEngine();
      } else if (k === " " || k === "e" || k === "f") {
        e.preventDefault();
        engineRef.current?.triggerExitOrHijack();
      }
    };
    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") {
        keyStateRef.current.left = false;
        syncInputToEngine();
      } else if (k === "arrowright" || k === "d") {
        keyStateRef.current.right = false;
        syncInputToEngine();
      } else if (k === "arrowup" || k === "w") {
        keyStateRef.current.up = false;
        syncInputToEngine();
      } else if (k === "arrowdown" || k === "s") {
        keyStateRef.current.down = false;
        syncInputToEngine();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [syncInputToEngine]);

  const handleStagePointerDown = useCallback(
    (e) => {
      if (phaseRef.current !== "playing") return;
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      if (!inVehicleRef.current) {
        if (joyPointerRef.current === null) {
          joyPointerRef.current = { id: e.pointerId, ox: relX, oy: relY };
          engineRef.current?.setInput({ joyActive: true, joyX: 0, joyZ: 0 });
          setTouchState((prev) => ({
            ...prev,
            joyOrigin: { x: relX, y: relY },
            joyKnob: { x: 0, y: 0 },
          }));
        }
        return;
      }
      const side = relX < rect.width * 0.5 ? "left" : "right";
      activePointersRef.current.set(e.pointerId, side);
      syncInputToEngine();
    },
    [syncInputToEngine]
  );

  const handleStagePointerMove = useCallback(
    (e) => {
      if (phaseRef.current !== "playing") return;
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      if (joyPointerRef.current && joyPointerRef.current.id === e.pointerId) {
        const dx = relX - joyPointerRef.current.ox;
        const dy = relY - joyPointerRef.current.oy;
        const maxR = 46;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(maxR, dist);
        const nx = dist > 1 ? (dx / dist) * (clamped / maxR) : 0;
        const ny = dist > 1 ? (dy / dist) * (clamped / maxR) : 0;
        engineRef.current?.setInput({ joyActive: true, joyX: nx, joyZ: ny });
        setTouchState((prev) => ({ ...prev, joyKnob: { x: nx * maxR, y: ny * maxR } }));
        return;
      }
      if (activePointersRef.current.has(e.pointerId) && inVehicleRef.current) {
        const side = relX < rect.width * 0.5 ? "left" : "right";
        if (activePointersRef.current.get(e.pointerId) !== side) {
          activePointersRef.current.set(e.pointerId, side);
          syncInputToEngine();
        }
      }
    },
    [syncInputToEngine]
  );

  const handleStagePointerUp = useCallback(
    (e) => {
      if (joyPointerRef.current && joyPointerRef.current.id === e.pointerId) {
        joyPointerRef.current = null;
        engineRef.current?.setInput({ joyActive: false, joyX: 0, joyZ: 0 });
        setTouchState((prev) => ({ ...prev, joyOrigin: null, joyKnob: null }));
      }
      if (activePointersRef.current.has(e.pointerId)) {
        activePointersRef.current.delete(e.pointerId);
        syncInputToEngine();
      }
    },
    [syncInputToEngine]
  );

  const handleStartChase = useCallback(() => {
    if (!activeDriver || activeDriver.status !== "IDLE") {
      toast.error("Select a ready driver in the Safehouse.");
      setSafehouseTab("crew");
      return;
    }
    if (!selectedVehicle) return;
    activePointersRef.current.clear();
    joyPointerRef.current = null;
    reverseBtnHeldRef.current = false;
    keyStateRef.current = { left: false, right: false, up: false, down: false };
    setTouchState({ left: false, right: false, reverse: false, joyOrigin: null, joyKnob: null });
    setSummary(null);
    setSafehouseTab(null);
    setPhase("playing");
    const tunedVehicle = {
      ...selectedVehicle,
      speed: Math.round((selectedVehicle.speed || 26) * activeApproach.speedMult),
      armor: Math.round((selectedVehicle.armor || 100) * activeApproach.armorMult),
    };
    engineRef.current?.startRun({
      driver: activeDriver,
      vehicleSpec: tunedVehicle,
      rackets: liveRackets,
      smuggling,
      initialHeatStars: computeInitialChaseStars(player),
    });
  }, [activeDriver, selectedVehicle, liveRackets, smuggling, activeApproach, player]);

  const handleAssignDriver = useCallback(
    (driverId) => {
      const target = roster.find((m) => m.id === driverId);
      if (!target || target.status !== "IDLE") return;
      setSrwState((prev) => ({ ...prev, assignedDriverId: driverId }));
      toast.success(`${target.name} assigned to drive.`);
    },
    [roster]
  );

  const handlePayBail = useCallback(
    (driverId) => {
      const target = roster.find((m) => m.id === driverId);
      if (!target || target.status !== "LOCKUP") return;
      const res =
        target.bailKind === "nsawam"
          ? act?.("nsawam_bail", { crewId: target.id })
          : act?.("heal_crew", { cid: target.id });
      if (res?.ok) {
        setSrwState((prev) => ({ ...prev, assignedDriverId: driverId }));
      }
    },
    [roster, act]
  );

  const handleBuyVehicle = useCallback(
    (vehicleId) => {
      const v = vehicles.find((item) => item.id === vehicleId);
      if (!v || v.unlocked) return;
      if (cleanCash < v.cost) {
        toast.error(`Need ${cedi(v.cost)} Clean Cash.`);
        return;
      }
      const res = act?.("buy_chase_vehicle", { vehicleId: v.id, cost: v.cost, name: v.name });
      if (res?.ok) {
        setSrwState((prev) => ({
          ...prev,
          unlockedVehicles: Array.from(new Set([...(prev.unlockedVehicles || []), vehicleId])),
          selectedVehicleId: vehicleId,
        }));
      }
    },
    [vehicles, cleanCash, act]
  );

  const handleSelectVehicle = useCallback((vehicleId) => {
    setSrwState((prev) => ({ ...prev, selectedVehicleId: vehicleId }));
  }, []);

  const toggleHaptics = () => {
    const next = !hapticsOn;
    setHapticsOn(next);
    setHapticsEnabled(next);
  };

  const activeDriverPortrait = useMemo(
    () => (activeDriver ? getCrewPortraitUrl(activeDriver, player, config) : null),
    [activeDriver, player, config]
  );
  const activeTrait = activeDriver?.trait ? DRIVER_TRAITS[activeDriver.trait] : null;
  const lockedSummaryDriver = summary?.driverId
    ? roster.find((m) => m.id === summary.driverId && m.status === "LOCKUP" && !m.bailUnskippable)
    : null;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center sm:p-3">
      <div className="relative w-full max-w-[540px] h-full sm:h-[94vh] sm:rounded-2xl overflow-hidden bg-slate-950 border border-amber-500/30 shadow-2xl select-none touch-none">
        <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

        {phase === "playing" && (
          <>
            <div
              className="absolute inset-0 z-10 touch-none"
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              onPointerCancel={handleStagePointerUp}
            >
              {hud.inVehicle && touchState.left && (
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-amber-400/10 border-r border-amber-400/25" />
              )}
              {hud.inVehicle && touchState.right && (
                <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-amber-400/10 border-l border-amber-400/25" />
              )}
              {!hud.inVehicle && touchState.joyOrigin && (
                <div
                  className="pointer-events-none absolute w-24 h-24 -ml-12 -mt-12 rounded-full border-2 border-amber-400/70 bg-slate-950/65 flex items-center justify-center"
                  style={{ left: touchState.joyOrigin.x, top: touchState.joyOrigin.y }}
                >
                  <div
                    className="w-9 h-9 rounded-full bg-amber-400 border border-amber-200 shadow-lg"
                    style={{
                      transform: `translate(${touchState.joyKnob?.x || 0}px, ${touchState.joyKnob?.y || 0}px)`,
                    }}
                  />
                </div>
              )}
            </div>
            <ChaseHudControls
              hud={hud}
              touchState={touchState}
              activeDriver={activeDriver}
              activeTrait={activeTrait}
              smuggling={smuggling}
              muted={muted}
              onToggleMute={() => setMuted((m) => !m)}
              onExitChase={() => {
                engineRef.current?.stopRun();
                setPhase("title");
              }}
              onSteerDown={(side, pointerId) => {
                activePointersRef.current.set(`btn_${pointerId}`, side);
                fireHaptic("steer");
                syncInputToEngine();
              }}
              onSteerUp={(pointerId) => {
                if (activePointersRef.current.delete(`btn_${pointerId}`)) {
                  syncInputToEngine();
                }
              }}
              onReverseDown={() => {
                reverseBtnHeldRef.current = true;
                fireHaptic("steer");
                syncInputToEngine();
              }}
              onReverseUp={() => {
                if (reverseBtnHeldRef.current) {
                  reverseBtnHeldRef.current = false;
                  syncInputToEngine();
                }
              }}
              onExitOrHijack={() => engineRef.current?.triggerExitOrHijack()}
            />
          </>
        )}

        {phase === "title" && !safehouseTab && (
          <div className="absolute inset-0 z-30 flex flex-col justify-between p-3.5 bg-gradient-to-b from-slate-950/95 via-slate-950/30 to-slate-950">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <Flame className="w-3 h-3 text-amber-400" />
                    <span>{Math.round(liveHeat)}%</span>
                  </div>
                  {(() => {
                    const atmo = getEmpyrAtmosphereLabels(mapHour, mapWeather);
                    const WeatherIcon =
                      atmo.weatherKey === "rain"
                        ? CloudRain
                        : atmo.weatherKey === "thunderstorm"
                          ? Zap
                          : atmo.weatherKey === "harmattan"
                            ? Wind
                            : atmo.weatherKey === "fog"
                              ? CloudFog
                              : atmo.isNight
                                ? Moon
                                : Sun;
                    return (
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900/95 border border-slate-700 text-[10px] font-bold uppercase tracking-wider text-slate-100">
                        <WeatherIcon className="w-3 h-3 text-sky-300" />
                        <span>
                          {atmo.timeLabel} · {atmo.weatherLabel}
                        </span>
                      </div>
                    );
                  })()}
                </div>
                <h1 className="mt-1.5 text-xl font-black uppercase tracking-[0.08em] text-white leading-none">
                  EMPYR CHASE
                  <span className="block text-[11px] tracking-[0.26em] text-amber-400 mt-1">WANTED</span>
                </h1>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-900/95 border border-emerald-500/40"
                  title="Clean Cash"
                >
                  <Coins className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[11px] font-black tabular-nums text-emerald-300">{cedi(cleanCash)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label="Toggle Sound"
                  title="Sound"
                  className="w-8 h-8 rounded-lg bg-slate-900/95 border border-slate-700 text-slate-200 flex items-center justify-center"
                >
                  {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={toggleHaptics}
                  aria-label="Toggle Haptics"
                  title="Haptics"
                  className={`w-8 h-8 rounded-lg bg-slate-900/95 border flex items-center justify-center ${
                    hapticsOn ? "border-amber-500/45 text-amber-300" : "border-slate-700 text-slate-500"
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  title="Close"
                  className="w-8 h-8 rounded-lg bg-slate-900/95 border border-slate-700 text-slate-200 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {storyTargetSec > 0 && (
                <div
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 bg-amber-500/15 border border-amber-400/50"
                  data-testid="chase-story-target"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Car className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="text-xs font-black uppercase tracking-wider text-amber-200 truncate">
                      {storyLabel || "Chase Target"}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-black tabular-nums text-amber-300 shrink-0">
                    {storyTargetSec}s
                  </span>
                </div>
              )}

              {smuggling && (
                <div className="rounded-xl p-2.5 bg-slate-900/95 border border-emerald-500/45 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                      {smuggling.route?.name || "Drop Route"}
                    </div>
                    <div className="text-xs font-black tabular-nums text-white">
                      {cedi(smuggling.effectiveCashout || 0)}
                    </div>
                  </div>
                  {smuggling.allowPartial && smuggling.maxQty > 1 && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        {smuggling.selectedQty}/{smuggling.maxQty}
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={smuggling.maxQty}
                        value={smuggling.selectedQty}
                        onChange={(e) => smuggling.setSelectedQty?.(Number(e.target.value))}
                        className="flex-1 accent-emerald-400"
                      />
                    </div>
                  )}
                </div>
              )}

              <div
                className="grid grid-cols-3 gap-1.5"
                data-testid="chase-tactical-approach"
              >
                {CHASE_APPROACHES.map((ap) => {
                  const picked = tacticalApproach === ap.id;
                  return (
                    <button
                      key={ap.id}
                      type="button"
                      onClick={() => setTacticalApproach(ap.id)}
                      className={`rounded-xl border px-2.5 py-2 text-left transition-colors ${
                        picked
                          ? "border-amber-400 bg-amber-500/20 text-amber-200"
                          : "border-slate-700 bg-slate-900/95 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <div className="text-[11px] font-black uppercase leading-tight truncate">{ap.label}</div>
                      <div className="text-[8.5px] font-mono opacity-85 mt-0.5 truncate">{ap.tag}</div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl p-3 bg-slate-900/95 border border-amber-500/35 space-y-2.5 shadow-xl">
                {activeDriver && (
                  <div className="flex items-center gap-3">
                    <div className="relative w-14 h-14 rounded-lg bg-slate-950 border border-amber-500/45 overflow-hidden shrink-0 flex items-center justify-center">
                      {activeDriverPortrait ? (
                        <img
                          src={activeDriverPortrait}
                          alt={activeDriver.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Users className="w-6 h-6 text-slate-500" />
                      )}
                      <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[9px] font-black text-center text-amber-300 py-0.5 tabular-nums">
                        LV {activeDriver.level}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                          {activeDriver.archetype}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSafehouseTab("crew")}
                          className="text-[10px] font-bold uppercase tracking-wider text-sky-300 hover:text-sky-200"
                        >
                          Switch
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="text-sm font-black text-white truncate">{activeDriver.name}</div>
                        {activeDriver.isRented && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[9px] font-black uppercase text-sky-300 shrink-0">
                            Merc
                          </span>
                        )}
                      </div>
                      {activeTrait && (
                        <div className="flex items-center gap-1 text-[10px] text-amber-200/90 mt-0.5">
                          <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                          <span className="font-bold">{activeTrait.name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/90">
                  <div className="flex items-center gap-2 min-w-0">
                    <Car className="w-4 h-4 text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-100 truncate">{selectedVehicle?.name}</div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        SPD {Math.round((selectedVehicle?.speed || 26) * activeMods.speedScale)} · ARM{" "}
                        {Math.round((selectedVehicle?.armor || 100) * activeMods.armorScale)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSafehouseTab("garage")}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold uppercase tracking-wider text-slate-200"
                  >
                    Garage
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={() => setSafehouseTab("crew")}
                  className="col-span-2 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/45 text-amber-200 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition"
                >
                  <Building2 className="w-4 h-4 text-amber-400" />
                  Safehouse
                </button>
                <button
                  type="button"
                  disabled={!activeDriver}
                  onClick={handleStartChase}
                  className="col-span-3 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition shadow-lg"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  Start Chase
                </button>
              </div>
              {onBackToCrewPicker && (
                <button
                  type="button"
                  onClick={onBackToCrewPicker}
                  className="w-full py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-200"
                >
                  Back
                </button>
              )}
            </div>
          </div>
        )}

        {phase === "summary" && summary && !safehouseTab && (
          <div className="absolute inset-0 z-30 flex flex-col justify-center p-5 bg-slate-950/95">
            <div className="rounded-2xl p-4 bg-slate-900 border border-amber-500/40 space-y-4 shadow-2xl">
              <div className="text-center space-y-1">
                {summary.smuggleOutcome === "victory" ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-xs font-black uppercase tracking-[0.18em] text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    Drop Delivered
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/20 border border-rose-500/50 text-xs font-black uppercase tracking-[0.18em] text-rose-300">
                    <Skull className="w-4 h-4" />
                    {summary.busted ? "Busted" : "Run Ended"}
                  </div>
                )}
                <h2 className="text-xl font-black uppercase tracking-wider text-white">{summary.driverName}</h2>
                <p className="text-xs text-slate-400">
                  {summary.vehicleName} · {summary.elapsed}s
                </p>
                {summary.storyTargetSec > 0 && (
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-bold ${
                      summary.metStoryTarget
                        ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                        : "border-amber-400/45 bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    <Car className="w-3 h-3" />
                    <span>
                      {summary.elapsed}s / {summary.storyTargetSec}s
                    </span>
                  </div>
                )}
                {summary.smuggleOutcome === "failed" && summary.arrestHours > 0 && (
                  <div className="mt-2 rounded-lg border border-rose-500/60 bg-rose-950/60 px-3 py-1.5 text-[11px] font-bold text-rose-200">
                    ARRESTED: {summary.driverName} · {summary.arrestHours}h Lockup
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl p-2.5 bg-slate-950 border border-emerald-500/40">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Dirty Cash</div>
                  <div className="text-base font-black tabular-nums text-emerald-400 mt-0.5">
                    +{cedi(summary.mainDirtyCash || 0)}
                  </div>
                  <div className="text-[10px] text-slate-400 tabular-nums mt-0.5">
                    {summary.smuggleOutcome === "victory"
                      ? `${summary.smuggledQty || 0}x ${summary.smuggledTitle || "Stash"}`
                      : `${cedi(summary.pickedUpCash || 0)} (${summary.cashPickupsCount || 0})`}
                  </div>
                </div>
                <div className="rounded-xl p-2.5 bg-[#090e1a] border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    {summary.xpTargetLabel || "Crew XP"}
                  </div>
                  <div className="text-base font-black tabular-nums text-sky-400 mt-0.5">
                    +{summary.earnedXp || 0} XP{" "}
                    {summary.leveledUp && (
                      <span className="text-[10px] text-amber-300 font-black">LV {summary.newLevel}!</span>
                    )}
                  </div>
                  {summary.gearParts > 0 && (
                    <div className="text-[10px] text-amber-300 tabular-nums mt-0.5">
                      +{summary.gearParts} Parts
                    </div>
                  )}
                </div>
                <div className="rounded-xl p-2.5 bg-[#090e1a] border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Peak Heat</div>
                  <div className="flex items-center gap-0.5 mt-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= (summary.heatStars || 1) ? "text-amber-400 fill-amber-400" : "text-slate-700"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="rounded-xl p-2.5 bg-[#090e1a] border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Wrecked</div>
                  <div className="text-base font-black tabular-nums text-amber-300 mt-0.5 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    {summary.policeWrecked || 0}
                  </div>
                </div>
              </div>

              {Array.isArray(summary.masteryBadges) && summary.masteryBadges.length > 0 && (
                <div className="flex flex-wrap gap-1.5" data-testid="chase-mastery-badges">
                  {summary.masteryBadges.map((b, i) => (
                    <span
                      key={i}
                      className="rounded border border-amber-500/45 bg-amber-950/40 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              )}

              {lockedSummaryDriver && (
                <div className="rounded-xl p-3 bg-rose-950/50 border border-rose-500/45 flex items-center justify-between gap-2">
                  <div className="text-xs text-rose-200">
                    <div className="font-black uppercase text-rose-300">In Police Lockup</div>
                  </div>
                  <button
                    type="button"
                    disabled={cleanCash < getBailCost(lockedSummaryDriver)}
                    onClick={() => handlePayBail(lockedSummaryDriver.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider ${
                      cleanCash >= getBailCost(lockedSummaryDriver)
                        ? "bg-rose-600 hover:bg-rose-500 text-white"
                        : "bg-slate-800 text-slate-500 cursor-not-allowed"
                    }`}
                  >
                    Bail {cedi(getBailCost(lockedSummaryDriver))}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSafehouseTab("crew")}
                  className="py-2.5 rounded-xl bg-[#131c31] hover:bg-[#1b2744] border border-amber-500/35 text-amber-200 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  <Building2 className="w-4 h-4 text-amber-400" />
                  Safehouse
                </button>
                {smuggling ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!activeDriver}
                    onClick={handleStartChase}
                    className="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Run Again
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold uppercase tracking-wider text-slate-300"
              >
                Return to City
              </button>
            </div>
          </div>
        )}

        {safehouseTab && (
          <SafehouseOverlay
            initialTab={safehouseTab}
            onClose={() => setSafehouseTab(null)}
            cleanCash={cleanCash}
            heatPct={liveHeat}
            roster={roster}
            assignedDriverId={activeDriver?.id || null}
            vehicles={vehicles}
            selectedVehicleId={selectedVehicle?.id}
            racketLevels={liveRackets}
            player={player}
            config={config}
            onAssignDriver={handleAssignDriver}
            onPayBail={handlePayBail}
            onBuyVehicle={handleBuyVehicle}
            onSelectVehicle={handleSelectVehicle}
          />
        )}
      </div>
    </div>
  );

  if (typeof document === "undefined") return modalContent;
  return createPortal(modalContent, document.body);
}
