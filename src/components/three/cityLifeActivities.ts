import * as THREE from "three";
import { GREEN_PITCHES } from "./ObuasiMapData";

export type PedestrianActivityMode =
  | "walk"
  | "crosswalk"
  | "social_circle"
  | "sit_dine"
  | "market_trade"
  | "football"
  | "spectator"
  | "exercise"
  | "dance_music"
  | "work_craft"
  | "trotro_hail"
  | "phone_browse"
  | "beach_relax";

export type ActivityPropKind = "none" | "phone" | "bag" | "crate" | "tool" | "bowl";

export interface LivingCitizen {
  mode: PedestrianActivityMode;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  ay: number;
  my: number;
  by: number;
  slopePitch: number;
  segLen: number;
  yaw: number;
  phase: number;
  cycleRate: number;
  color: string;
  skinColor: string;
  hairColor: string;
  pantsColor: string;
  umbrellaColor: string;
  female: boolean;
  hasHeadPan: boolean;
  headPanIdx: number;
  hasUmbrella: boolean;
  umbrellaIdx: number;
  isJogger: boolean;
  heightScale: number;
  crossNodeId: number;
  crossAxis: 0 | 1;
  /** Group ID for turn-taking conversations, synchronized keep-fit, dancing, or football teams */
  groupId: number;
  /** Member slot inside a social circle / team / activity group */
  groupSlot: number;
  /** Total members in the group (used for turn-taking speakers) */
  groupSize: number;
  /** Activity sub-role (e.g. 0=vendor/mate/goalkeeper/sweeper, 1=shopper/commuter/striker/mechanic, 2=diner/ludo/cheerleader) */
  subRole: number;
  /** Optional handheld / activity prop instanced index (-1 if none) */
  propKind: ActivityPropKind;
  propIdx: number;
  propColor: string;
}

export interface PitchMatchState {
  pitchIdx: number;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  cosR: number;
  sinR: number;
  ballX: number;
  ballY: number;
  ballZ: number;
  ballVelX: number;
  ballVelZ: number;
  /** 0..1 celebration burst right after a goal is scored */
  goalPulse: number;
  /** Which team scored (0 or 1) */
  scoringTeam: number;
}

export interface LivingPoseOut {
  wx: number;
  wy: number;
  wz: number;
  faceYaw: number;
  bodyPitch: number;
  bodyRoll: number;
  torsoTwist: number;
  hipDrop: number;
  bob: number;
  sway: number;
  headYaw: number;
  headPitch: number;
  legPitchL: number;
  legPitchR: number;
  legRollL: number;
  legRollR: number;
  armPitchL: number;
  armPitchR: number;
  armRollL: number;
  armRollR: number;
  /** Whether the citizen is actively seated (legs forward, lower torso) */
  isSeated: boolean;
  /** Handheld prop world/local placement */
  propActive: boolean;
  propHand: "left" | "right" | "both" | "table";
  propFwd: number;
  propUp: number;
  propRight: number;
  propPitch: number;
  propYawOff: number;
  propSx: number;
  propSy: number;
  propSz: number;
}

export function createLivingPoseOut(): LivingPoseOut {
  return {
    wx: 0,
    wy: 0,
    wz: 0,
    faceYaw: 0,
    bodyPitch: 0,
    bodyRoll: 0,
    torsoTwist: 0,
    hipDrop: 0,
    bob: 0,
    sway: 0,
    headYaw: 0,
    headPitch: 0,
    legPitchL: 0,
    legPitchR: 0,
    legRollL: 0,
    legRollR: 0,
    armPitchL: 0,
    armPitchR: 0,
    armRollL: 0.07,
    armRollR: -0.07,
    isSeated: false,
    propActive: false,
    propHand: "right",
    propFwd: 0,
    propUp: 0,
    propRight: 0,
    propPitch: 0,
    propYawOff: 0,
    propSx: 0.08,
    propSy: 0.08,
    propSz: 0.08,
  };
}

export function createPitchMatchStates(): PitchMatchState[] {
  return GREEN_PITCHES.map((gp, idx) => ({
    pitchIdx: idx,
    cx: gp.x,
    cz: gp.z,
    rx: gp.rx,
    rz: gp.rz,
    cosR: Math.cos(gp.rot),
    sinR: Math.sin(gp.rot),
    ballX: gp.x,
    ballY: 0,
    ballZ: gp.z,
    ballVelX: 0,
    ballVelZ: 0,
    goalPulse: 0,
    scoringTeam: 0,
  }));
}

/**
 * Updates live bouncing football trajectories on all 3 Obuasi football pitches.
 * Pure math, zero heap allocations.
 */
export function updateFootballMatches(
  states: PitchMatchState[],
  t: number,
  rainFactor: number,
  getGroundY: (x: number, z: number) => number
): void {
  const pace = rainFactor > 0.65 ? 0.55 : 1.0;
  for (let i = 0; i < states.length; i++) {
    const st = states[i];
    const phase = t * 0.62 * pace + i * 2.15;
    // Periodically score a goal every ~22s so players & spectators cheer!
    const matchCycle = (t * 0.045 + i * 0.37) % 1;
    const isGoalBurst = matchCycle > 0.88;
    st.goalPulse = isGoalBurst ? Math.sin(((matchCycle - 0.88) / 0.12) * Math.PI) : 0;
    st.scoringTeam = Math.floor(t * 0.045 + i * 0.37) & 1;

    // Lissajous passing sequence across the pitch length & width
    let localX: number;
    let localZ: number;
    if (isGoalBurst) {
      const side = st.scoringTeam === 0 ? 1 : -1;
      localX = side * st.rx * 0.86;
      localZ = Math.sin(phase * 2.1) * st.rz * 0.14;
    } else {
      localX = Math.sin(phase * 1.15) * st.rx * 0.72 + Math.cos(phase * 2.65) * st.rx * 0.16;
      localZ = Math.cos(phase * 1.55) * st.rz * 0.62 + Math.sin(phase * 3.1) * st.rz * 0.18;
    }

    const wx = st.cx + localX * st.cosR - localZ * st.sinR;
    const wz = st.cz + localX * st.sinR + localZ * st.cosR;
    st.ballVelX = wx - st.ballX;
    st.ballVelZ = wz - st.ballZ;
    st.ballX = wx;
    st.ballZ = wz;

    // Parabolic pass/shot bounce height
    const passBounce = Math.abs(Math.sin(phase * 2.4)) * (isGoalBurst ? 0.14 : 0.72);
    st.ballY = getGroundY(wx, wz) + 0.14 + passBounce;
  }
}

export interface ActivityWeatherContext {
  t: number;
  pedDt: number;
  rainFactor: number;
  isStorm: boolean;
  dustFactor: number;
  heatFactor: number;
  rainbowFactor: number;
  hour: number;
}

/**
 * Evaluates full articulated citizen posture, locomotion, social turn-taking, sports,
 * dancing, working, sitting/dining, and Ghana weather reactions into `out`.
 * Strictly zero heap allocations.
 */
export function evaluateLivingCitizenPose(
  p: LivingCitizen,
  ctx: ActivityWeatherContext,
  segTIn: number,
  speedRatioIn: number,
  faceYawIn: number,
  distWalkedIn: number,
  idleLookIn: number,
  pitchStates: PitchMatchState[],
  out: LivingPoseOut
): void {
  const { t, rainFactor, isStorm, dustFactor, heatFactor, rainbowFactor, hour } = ctx;
  const hs = p.heightScale;

  // Per-citizen staggered rain reaction wave
  const pedRain =
    rainFactor <= 0
      ? 0
      : rainFactor >= 1
      ? 1
      : Math.max(0, Math.min(1, (rainFactor - p.phase * 0.28) / 0.72));
  const carryingUmbrella = p.hasUmbrella && pedRain > 0.02;
  const sprintingNoUmbrella = !p.hasUmbrella && pedRain > 0.05;

  // Time-of-day activity energy modulation
  const isMorningFitness = hour >= 5.2 && hour <= 9.6;
  const isEveningFitness = hour >= 16.2 && hour <= 19.2;
  const isNightlife = hour >= 18.0 || hour <= 3.5;
  const isDeepNight = hour >= 23.0 || hour <= 4.5;

  // Base interpolation along segment (default for walk / crosswalk / wait / trotro)
  let segT = segTIn;
  let speedRatio = speedRatioIn;
  let faceYaw = faceYawIn;
  let distWalked = distWalkedIn;
  let idleLook = idleLookIn;
  let headPitchExtra = 0;
  let hipDrop = 0;
  let bodyPitchExtra = 0;
  let bodyRollExtra = 0;
  let torsoTwistExtra = 0;
  let bobExtra = 0;
  let isSeated = false;

  // Default standing/walking limbs
  const rushCadence = p.isJogger ? 5.8 : 4.5 + pedRain * (p.hasUmbrella ? 1.1 : 1.9);
  let legPitchL = 0;
  let legPitchR = 0;
  let legRollL = 0;
  let legRollR = 0;
  let armPitchL = 0;
  let armPitchR = 0;
  let armRollL = 0.07;
  let armRollR = -0.07;
  let overrideArms = false;
  let overrideLegs = false;

  // Default handheld prop state
  let propActive = false;
  let propHand: "left" | "right" | "both" | "table" = "right";
  let propFwd = 0.14;
  let propUp = 0.28;
  let propRight = 0.09;
  let propPitch = 0;
  let propYawOff = 0;
  let propSx = 0.07;
  let propSy = 0.07;
  let propSz = 0.07;

  // Compute world position (can be overridden by dynamic modes like football)
  let wx = p.ax + (p.bx - p.ax) * segT;
  let wz = p.az + (p.bz - p.az) * segT;
  const invT = 1 - segT;
  let wy = invT * invT * p.ay + 2 * invT * segT * p.my + segT * segT * p.by;
  const slopePitch = p.mode === "walk" ? (faceYaw === p.yaw ? p.slopePitch : -p.slopePitch) : 0;

  const breathe = Math.sin(t * 2.2 + p.phase * 12) * 0.005;

  // =========================================================================
  // ACTIVITY MODE BEHAVIORS
  // =========================================================================
  if (p.mode === "social_circle") {
    // Turn-taking conversation inside a 3–6 friend circle!
    const turnSpeed = 0.34;
    const activeSpeakerSlot = Math.floor(t * turnSpeed + p.groupId * 1.73) % Math.max(1, p.groupSize);
    const isSpeaking = p.groupSlot === activeSpeakerSlot;
    const rainHuddle = pedRain * 0.26;
    segT = rainHuddle;
    wx = p.ax + (p.bx - p.ax) * segT;
    wz = p.az + (p.bz - p.az) * segT;
    speedRatio = pedRain * 0.18;

    // Slight body shift & facing toward current speaker
    const speakerAngleOff = isSpeaking ? 0 : Math.sin(t * 0.7 + p.groupSlot * 1.9) * 0.24;
    faceYaw = p.yaw + speakerAngleOff * 0.45;
    idleLook = speakerAngleOff * 0.65;

    if (isSpeaking && pedRain < 0.75) {
      // Animated storyteller gestures with both hands & lively head nods
      const g1 = Math.sin(t * 4.4 + p.phase * 15);
      const g2 = Math.cos(t * 3.1 + p.phase * 11);
      bodyPitchExtra = 0.09 + Math.abs(g1) * 0.04;
      torsoTwistExtra = g2 * 0.16;
      headPitchExtra = Math.sin(t * 5.2 + p.phase * 9) * 0.14;
      armPitchL = -0.95 - Math.max(0, g1) * 0.62;
      armPitchR = -1.05 - Math.max(0, -g1) * 0.68;
      armRollL = 0.22 + Math.abs(g2) * 0.24;
      armRollR = -0.22 - Math.abs(g1) * 0.24;
      overrideArms = true;
    } else {
      // Listening: nodding, occasional laugh bob, relaxed arms / hand on hip
      const laughWave = Math.sin(t * 1.35 + p.groupId * 2.1);
      const isLaughing = laughWave > 0.78 && pedRain < 0.5;
      headPitchExtra = isLaughing
        ? -0.18 + Math.sin(t * 9.5 + p.phase * 7) * 0.12
        : Math.sin(t * 2.6 + p.phase * 13) * 0.10;
      bobExtra = isLaughing ? Math.abs(Math.sin(t * 8.5)) * 0.018 : 0;
      armPitchL = isLaughing ? -0.55 : -0.22;
      armPitchR = p.subRole === 1 ? -0.45 : -0.18;
      armRollL = 0.14;
      armRollR = -0.14;
      overrideArms = true;
    }
  } else if (p.mode === "sit_dine") {
    // Seated on a Ghanaian park bench, chop-bar stool, or Ludo/Oware table!
    isSeated = true;
    hipDrop = -0.145 * hs;
    speedRatio = 0;
    const isEating = p.subRole === 0;
    const isBoardGame = p.subRole === 1;
    // Slight turn toward tablemates / bench partner
    const chatTurn = Math.sin(t * 1.15 + p.phase * 14) * 0.28;
    faceYaw = p.yaw + chatTurn * 0.35;
    idleLook = chatTurn * 0.75;

    // Seated legs bent forward at hip!
    legPitchL = -1.26 + Math.sin(t * 1.2 + p.phase * 8) * 0.06;
    legPitchR = -1.24 - Math.sin(t * 1.1 + p.phase * 11) * 0.06;
    legRollL = 0.08;
    legRollR = -0.08;
    overrideLegs = true;

    if (isEating) {
      // Rhythmic eating fufu/jollof or sipping drink at chop bar
      const biteCycle = 0.5 + 0.5 * Math.sin(t * 2.3 + p.phase * 17);
      const lift = Math.pow(biteCycle, 2.2);
      bodyPitchExtra = 0.14 - lift * 0.05;
      headPitchExtra = 0.16 - lift * 0.12;
      armPitchR = -0.82 - lift * 0.92;
      armRollR = -0.18 - lift * 0.18;
      armPitchL = -0.68;
      armRollL = 0.16;
      overrideArms = true;
      if (p.propKind === "bowl") {
        propActive = true;
        propHand = "table";
        propFwd = 0.24 * hs;
        propUp = 0.24 * hs;
        propRight = 0.02 * hs;
        propSx = 0.12 * hs;
        propSy = 0.055 * hs;
        propSz = 0.12 * hs;
      }
    } else if (isBoardGame) {
      // Playing Oware / Ludo / Drafts — alternating reaches across the board!
      const myTurn = (Math.floor(t * 0.55 + p.groupId) % Math.max(1, p.groupSize)) === p.groupSlot;
      const reach = myTurn ? Math.max(0, Math.sin(t * 3.4 + p.phase * 10)) : 0;
      bodyPitchExtra = 0.22 + reach * 0.12;
      headPitchExtra = 0.34;
      armPitchR = -0.78 - reach * 0.65;
      armRollR = -0.10 + reach * 0.15;
      armPitchL = -0.62;
      armRollL = 0.14;
      overrideArms = true;
    } else {
      // Relaxing on bench chatting / checking phone
      const g = Math.sin(t * 2.1 + p.phase * 13);
      bodyPitchExtra = -0.05;
      armPitchL = -0.52 + g * 0.12;
      armPitchR = -0.65 - g * 0.18;
      armRollL = 0.14;
      armRollR = -0.14;
      overrideArms = true;
      if (p.propKind === "phone" && pedRain < 0.4) {
        headPitchExtra = 0.32;
        armPitchL = -1.08;
        armPitchR = -1.12;
        armRollL = -0.14;
        armRollR = 0.14;
        propActive = true;
        propHand = "both";
        propFwd = 0.16 * hs;
        propUp = 0.26 * hs;
        propRight = 0;
        propPitch = -0.55;
        propSx = 0.042 * hs;
        propSy = 0.072 * hs;
        propSz = 0.014 * hs;
      }
    }
  } else if (p.mode === "market_trade") {
    // Vendors waving & calling customers + shoppers inspecting wares & haggling!
    const isVendor = p.subRole === 0;
    speedRatio = pedRain * 0.12;
    if (isVendor) {
      // Vendor behind stall / kiosk waving hand high & beckoning passersby
      const wavePhase = Math.sin(t * 1.1 + p.phase * 14);
      const isWaving = wavePhase > 0.22 && pedRain < 0.7;
      faceYaw = p.yaw + Math.sin(t * 0.95 + p.phase * 9) * 0.36;
      idleLook = Math.sin(t * 1.8 + p.phase * 12) * 0.35;
      torsoTwistExtra = Math.sin(t * 1.9 + p.phase * 7) * 0.14;
      if (isWaving) {
        armPitchR = -2.42 + Math.sin(t * 8.2 + p.phase * 5) * 0.22;
        armRollR = -0.26 + Math.sin(t * 8.2 + p.phase * 5) * 0.30;
        armPitchL = -0.78;
        armRollL = 0.18;
      } else {
        // Arranging wares / handing change
        const tend = Math.sin(t * 3.1 + p.phase * 11);
        bodyPitchExtra = 0.12;
        armPitchL = -0.95 + tend * 0.22;
        armPitchR = -0.98 - tend * 0.24;
        armRollL = 0.16;
        armRollR = -0.16;
      }
      overrideArms = true;
    } else {
      // Shopper inspecting stall goods, pointing, haggling, holding shopping bag!
      const haggle = Math.sin(t * 3.6 + p.phase * 16);
      const swayStep = Math.sin(t * 0.65 + p.phase * 11) * 0.5 + 0.5;
      segT = swayStep * 0.35;
      wx = p.ax + (p.bx - p.ax) * segT;
      wz = p.az + (p.bz - p.az) * segT;
      faceYaw = p.yaw + Math.sin(t * 1.2 + p.phase * 10) * 0.22;
      bodyPitchExtra = 0.08 + Math.max(0, haggle) * 0.06;
      headPitchExtra = 0.14 + Math.sin(t * 2.8 + p.phase * 8) * 0.10;
      armPitchR = -1.12 - Math.max(0, haggle) * 0.42;
      armRollR = -0.12 + haggle * 0.16;
      armPitchL = p.propKind === "bag" ? -0.18 : -0.48;
      armRollL = 0.14;
      overrideArms = true;
      if (p.propKind === "bag") {
        propActive = true;
        propHand = "left";
        propFwd = 0.03 * hs;
        propUp = 0.16 * hs;
        propRight = -0.14 * hs;
        propSx = 0.11 * hs;
        propSy = 0.14 * hs;
        propSz = 0.06 * hs;
      }
    }
  } else if (p.mode === "football") {
    // Live match on the 3 Obuasi GREEN_PITCHES!
    const pitch = pitchStates[p.groupId % Math.max(1, pitchStates.length)];
    const isKeeper = p.subRole === 0;
    const team = p.subRole === 2 ? 1 : 0; // 0 = Home (Gold/Red), 1 = Away (Blue/White)
    const rainSlow = 1 - pedRain * 0.35;

    if (pitch) {
      // Base tactical anchor is (p.ax, p.az); dynamic drift pulls toward ball!
      const dxBall = pitch.ballX - p.ax;
      const dzBall = pitch.ballZ - p.az;
      const distBall = Math.hypot(dxBall, dzBall);

      let targetX = p.ax;
      let targetZ = p.az;
      if (isKeeper) {
        // Goalkeeper shuffles laterally tracking the ball across the goal line
        const lateral = Math.max(-1.35, Math.min(1.35, (pitch.ballZ - p.az) * 0.42));
        targetX = p.ax - pitch.sinR * lateral;
        targetZ = p.az + pitch.cosR * lateral;
      } else {
        // Outfield players dynamically surge toward the ball & weave around their tactical zone
        const pull = distBall < 4.8 ? 0.62 : distBall < 9.0 ? 0.34 : 0.16;
        const weaveX = Math.sin(t * 1.45 * rainSlow + p.phase * 17) * 0.85;
        const weaveZ = Math.cos(t * 1.25 * rainSlow + p.phase * 13) * 0.85;
        targetX = p.ax + dxBall * pull + weaveX;
        targetZ = p.az + dzBall * pull + weaveZ;
      }

      wx = targetX;
      wz = targetZ;
      wy = p.ay; // Pitches are flat-leveled turf

      // Face the ball (or celebrate toward crowd on goal!)
      const toBallX = pitch.ballX - wx;
      const toBallZ = pitch.ballZ - wz;
      const curDistToBall = Math.hypot(toBallX, toBallZ);
      faceYaw = Math.atan2(toBallX, toBallZ);

      const isCelebrating = pitch.goalPulse > 0.08 && team === pitch.scoringTeam;
      if (isCelebrating) {
        // Goal celebration! Jumping & raising both arms to the sky!
        const jump = Math.abs(Math.sin(t * 9.5 + p.phase * 11));
        bobExtra = jump * 0.12 * hs;
        speedRatio = 0.25;
        armPitchL = -2.75 + Math.sin(t * 10 + p.phase * 6) * 0.18;
        armPitchR = -2.75 - Math.sin(t * 10 + p.phase * 6) * 0.18;
        armRollL = -0.35;
        armRollR = 0.35;
        overrideArms = true;
      } else if (!isKeeper && curDistToBall < 1.35) {
        // Kicking the ball! Dynamic leg swing + leaning counter-arms
        const kickWave = Math.sin(t * 8.5 + p.phase * 9);
        speedRatio = 1.25;
        legPitchR = -1.25 * Math.max(0, kickWave) + 0.55 * Math.max(0, -kickWave);
        legPitchL = 0.22;
        overrideLegs = true;
        bodyPitchExtra = 0.16;
        armPitchL = -0.85;
        armPitchR = 0.55;
        armRollL = 0.32;
        armRollR = -0.28;
        overrideArms = true;
      } else {
        // Active running / jockeying on the pitch
        const runEnergy = isKeeper ? 0.55 : curDistToBall < 5.5 ? 1.35 : 0.92;
        speedRatio = runEnergy * rainSlow;
        distWalked = t * (isKeeper ? 1.9 : 3.2 * runEnergy) * rainSlow + p.phase * 10;
        bodyPitchExtra = isKeeper ? 0.18 : 0.12;
        if (isKeeper) {
          armPitchL = -0.78;
          armPitchR = -0.78;
          armRollL = 0.35;
          armRollR = -0.35;
          overrideArms = true;
        }
      }
    }
  } else if (p.mode === "spectator") {
    // Touchline football fans & concert/busker audience cheering and clapping!
    const pitch = pitchStates[p.groupId % Math.max(1, pitchStates.length)];
    const goalCheer = p.subRole === 0 && pitch ? pitch.goalPulse : 0;
    const cheerWave = Math.max(goalCheer, Math.sin(t * 0.85 + p.groupId * 1.4 + p.phase * 4) > 0.65 ? 0.85 : 0);
    speedRatio = 0;
    faceYaw = p.yaw + Math.sin(t * 0.9 + p.phase * 8) * 0.18;
    idleLook = Math.sin(t * 1.6 + p.phase * 10) * 0.26;

    if (cheerWave > 0.2 && pedRain < 0.7) {
      // Cheering with raised arms or bouncing in excitement!
      const hop = Math.abs(Math.sin(t * 8.2 + p.phase * 12));
      bobExtra = hop * 0.085 * cheerWave * hs;
      armPitchL = -2.55 + Math.sin(t * 9.0 + p.phase * 6) * 0.24;
      armPitchR = -2.55 - Math.sin(t * 9.0 + p.phase * 6) * 0.24;
      armRollL = -0.25;
      armRollR = 0.25;
      overrideArms = true;
    } else if (pedRain < 0.65) {
      // Rhythmic clapping in front of chest
      const clap = Math.abs(Math.sin(t * 5.6 + p.phase * 5));
      armPitchL = -1.18;
      armPitchR = -1.18;
      armRollL = -0.18 - clap * 0.22;
      armRollR = 0.18 + clap * 0.22;
      bobExtra = clap * 0.012;
      overrideArms = true;
    }
  } else if (p.mode === "exercise") {
    // Ghanaian Keep-Fit Clubs: synchronized jumping jacks, squats & stretches!
    // Energetic in morning & evening; gentler stretching midday; stops in heavy rain
    const fitnessEnergy =
      pedRain > 0.55 ? 0.15 : isMorningFitness || isEveningFitness ? 1.0 : isDeepNight ? 0.2 : 0.68;
    const exerciseCycle = Math.floor((t * 0.12 + p.groupId * 0.5) % 3); // rotates: 0=jumping jacks, 1=squats, 2=stretches
    speedRatio = 0;

    if (exerciseCycle === 0 && fitnessEnergy > 0.45) {
      // Synchronized Jumping Jacks!
      const jj = 0.5 + 0.5 * Math.sin(t * 6.2 + p.groupId * 1.9);
      bobExtra = Math.sin(jj * Math.PI) * 0.075 * fitnessEnergy * hs;
      armPitchL = -0.25 - jj * 2.55 * fitnessEnergy;
      armPitchR = -0.25 - jj * 2.55 * fitnessEnergy;
      armRollL = 0.18 + (1 - Math.abs(jj * 2 - 1)) * 0.72;
      armRollR = -0.18 - (1 - Math.abs(jj * 2 - 1)) * 0.72;
      legRollL = jj * 0.26 * fitnessEnergy;
      legRollR = -jj * 0.26 * fitnessEnergy;
      overrideArms = true;
      overrideLegs = true;
    } else if (exerciseCycle === 1 && fitnessEnergy > 0.35) {
      // Synchronized Deep Squats with arms forward!
      const sq = 0.5 + 0.5 * Math.sin(t * 3.1 + p.groupId * 1.9);
      const dip = Math.pow(sq, 1.5) * fitnessEnergy;
      hipDrop = -0.11 * dip * hs;
      bodyPitchExtra = 0.24 * dip;
      legPitchL = -0.68 * dip;
      legPitchR = -0.68 * dip;
      armPitchL = -1.35 * dip;
      armPitchR = -1.35 * dip;
      overrideArms = true;
      overrideLegs = true;
    } else {
      // Side torso stretches / cool-down breathing
      const swayEx = Math.sin(t * 2.0 + p.groupId * 1.3) * 0.22 * fitnessEnergy;
      bodyRollExtra = swayEx;
      armPitchL = swayEx > 0 ? -2.45 : -0.45;
      armPitchR = swayEx < 0 ? -2.45 : -0.45;
      armRollL = 0.24;
      armRollR = -0.24;
      overrideArms = true;
    }
  } else if (p.mode === "dance_music") {
    // Highlife / Afrobeats / Azonto street jam & nightlife dance circles!
    const vibeEnergy = pedRain > 0.6 ? 0.2 : isNightlife ? 1.0 : 0.72;
    const beat = t * 5.8 + p.groupId * 1.1;
    const bounce = Math.abs(Math.sin(beat));
    const groove = Math.sin(beat * 0.5 + p.phase * 4);
    const alt = Math.sin(beat + p.groupSlot * 1.4);

    speedRatio = 0.45 * vibeEnergy;
    distWalked = t * 1.35 * vibeEnergy + p.phase * 6;
    bobExtra = bounce * 0.048 * vibeEnergy * hs;
    bodyRollExtra = groove * 0.14 * vibeEnergy;
    torsoTwistExtra = Math.cos(beat * 0.5 + p.phase * 6) * 0.26 * vibeEnergy;
    faceYaw = p.yaw + groove * 0.34 * vibeEnergy;
    headPitchExtra = bounce * 0.14 * vibeEnergy;

    // Alternating Azonto / Afrobeats arm pumps!
    armPitchL = (-1.15 - Math.max(0, alt) * 0.95) * vibeEnergy;
    armPitchR = (-1.15 - Math.max(0, -alt) * 0.95) * vibeEnergy;
    armRollL = (0.28 + Math.max(0, groove) * 0.35) * vibeEnergy;
    armRollR = (-0.28 + Math.min(0, groove) * 0.35) * vibeEnergy;
    overrideArms = true;
  } else if (p.mode === "work_craft") {
    // Artisans, Vulcanizers hammering tires, Street Sweepers, & Dock/Market Loaders!
    if (p.subRole === 0) {
      // Street Sweeper: rhythmic broom-pushing side-to-side while stepping slowly
      const sweep = Math.sin(t * 3.8 + p.phase * 14);
      const stepT = 0.5 + 0.5 * Math.sin(t * 0.38 + p.phase * 9);
      segT = stepT;
      wx = p.ax + (p.bx - p.ax) * segT;
      wz = p.az + (p.bz - p.az) * segT;
      speedRatio = 0.32;
      distWalked = segT * p.segLen;
      bodyPitchExtra = 0.24;
      torsoTwistExtra = sweep * 0.28;
      armPitchL = -1.15 + sweep * 0.28;
      armPitchR = -1.22 - sweep * 0.28;
      armRollL = -0.10 + sweep * 0.18;
      armRollR = 0.10 + sweep * 0.18;
      overrideArms = true;
      if (p.propKind === "tool") {
        propActive = true;
        propHand = "both";
        propFwd = 0.22 * hs;
        propUp = 0.18 * hs;
        propRight = sweep * 0.08 * hs;
        propPitch = 0.65;
        propSx = 0.025 * hs;
        propSy = 0.42 * hs;
        propSz = 0.025 * hs;
      }
    } else if (p.subRole === 1) {
      // Vulcanizer / Mechanic crouched repairing tires or machinery with wrench/hammer
      const strike = Math.sin(t * 5.2 + p.phase * 13);
      hipDrop = -0.095 * hs;
      bodyPitchExtra = 0.38;
      headPitchExtra = 0.32;
      legPitchL = -0.58;
      legPitchR = -0.45;
      overrideLegs = true;
      armPitchL = -1.25;
      armPitchR = -1.05 - Math.max(0, strike) * 0.85;
      armRollL = 0.12;
      armRollR = -0.16;
      overrideArms = true;
      if (p.propKind === "tool") {
        propActive = true;
        propHand = "right";
        propFwd = 0.20 * hs;
        propUp = (0.28 + Math.max(0, strike) * 0.14) * hs;
        propRight = 0.10 * hs;
        propPitch = -0.9 + strike * 0.5;
        propSx = 0.03 * hs;
        propSy = 0.22 * hs;
        propSz = 0.03 * hs;
      }
    } else {
      // Market / Harbour Loader carrying a heavy crate back and forth!
      bodyPitchExtra = -0.06;
      armPitchL = -1.18;
      armPitchR = -1.18;
      armRollL = -0.12;
      armRollR = 0.12;
      overrideArms = true;
      if (p.propKind === "crate") {
        propActive = true;
        propHand = "both";
        propFwd = 0.19 * hs;
        propUp = 0.30 * hs;
        propRight = 0;
        propSx = 0.20 * hs;
        propSy = 0.15 * hs;
        propSz = 0.16 * hs;
      }
    }
  } else if (p.mode === "trotro_hail") {
    // Trotro Mate shouting & waving at traffic OR Commuter hailing / queuing at bus stop
    const isMate = p.subRole === 0;
    if (isMate) {
      // Energetic trotro mate leaning toward road & waving arm high calling routes!
      const callWave = Math.sin(t * 7.4 + p.phase * 11);
      const stepLean = 0.5 + 0.5 * Math.sin(t * 1.1 + p.phase * 7);
      segT = stepLean * 0.45;
      wx = p.ax + (p.bx - p.ax) * segT;
      wz = p.az + (p.bz - p.az) * segT;
      speedRatio = 0.28;
      faceYaw = p.yaw + Math.sin(t * 1.4 + p.phase * 8) * 0.35;
      bodyPitchExtra = 0.12;
      armPitchR = -2.35 + callWave * 0.38;
      armRollR = -0.22 + callWave * 0.26;
      armPitchL = -0.65;
      overrideArms = true;
    } else {
      // Commuter waiting, scanning traffic, occasionally raising hand to hail trotro!
      const hailWindow = Math.sin(t * 0.52 + p.phase * 17) > 0.72;
      const paceFreq = 0.42 + pedRain * 0.75;
      const pace = 0.5 + 0.5 * Math.sin(t * paceFreq + p.phase * 15);
      const thresh = 0.74 - pedRain * 0.28;
      segT = pace > thresh ? (pace - thresh) / (1 - thresh) : 0;
      wx = p.ax + (p.bx - p.ax) * segT;
      wz = p.az + (p.bz - p.az) * segT;
      speedRatio = pace > thresh ? 0.32 + pedRain * 0.45 : 0;
      distWalked = segT * p.segLen;
      faceYaw = p.yaw + Math.sin(t * 0.65 + p.phase * 9) * 0.32;
      idleLook = Math.sin(t * 1.4 + p.phase * 11) * 0.48;
      if (hailWindow && !carryingUmbrella) {
        armPitchR = -2.28 + Math.sin(t * 5.0) * 0.14;
        armRollR = -0.18;
        overrideArms = true;
      }
    }
  } else if (p.mode === "phone_browse") {
    // Making a phone call (hand to ear + free-hand talking gestures) OR texting/selfie!
    const isCalling = p.subRole === 0;
    const paceSlow = 0.5 + 0.5 * Math.sin(t * 0.35 + p.phase * 13);
    segT = isCalling ? paceSlow * 0.55 : 0;
    wx = p.ax + (p.bx - p.ax) * segT;
    wz = p.az + (p.bz - p.az) * segT;
    speedRatio = isCalling ? 0.25 : 0;
    distWalked = segT * p.segLen;

    if (isCalling) {
      faceYaw = p.yaw + Math.sin(t * 0.8 + p.phase * 7) * 0.45;
      armPitchR = -2.08;
      armRollR = 0.36; // tucked inward to ear!
      armPitchL = -0.68 - Math.max(0, Math.sin(t * 3.6 + p.phase * 11)) * 0.45;
      armRollL = 0.22;
      overrideArms = true;
      if (p.propKind === "phone") {
        propActive = true;
        propHand = "right";
        propFwd = 0.03 * hs;
        propUp = 0.46 * hs;
        propRight = 0.08 * hs;
        propPitch = 0.2;
        propSx = 0.025 * hs;
        propSy = 0.068 * hs;
        propSz = 0.042 * hs;
      }
    } else {
      // Texting / watching video / window-shopping
      headPitchExtra = 0.36;
      bodyPitchExtra = 0.08;
      armPitchL = -1.16;
      armPitchR = -1.18 + Math.sin(t * 6.5 + p.phase * 9) * 0.05;
      armRollL = -0.16;
      armRollR = 0.16;
      overrideArms = true;
      if (p.propKind === "phone") {
        propActive = true;
        propHand = "both";
        propFwd = 0.16 * hs;
        propUp = 0.36 * hs;
        propRight = 0;
        propPitch = -0.58;
        propSx = 0.045 * hs;
        propSy = 0.075 * hs;
        propSz = 0.014 * hs;
      }
    }
  } else if (p.mode === "beach_relax") {
    // Coastal beachgoers sitting on sand & harbour fishermen tending nets!
    if (p.subRole === 0) {
      // Sitting on the warm Ghanaian beach sand enjoying the Gulf breeze
      isSeated = true;
      hipDrop = -0.165 * hs;
      bodyPitchExtra = -0.14;
      legPitchL = -1.42;
      legPitchR = -1.36;
      legRollL = 0.12;
      legRollR = -0.12;
      armPitchL = 0.32;
      armPitchR = 0.32;
      armRollL = 0.24;
      armRollR = -0.24;
      idleLook = Math.sin(t * 0.8 + p.phase * 10) * 0.38;
      overrideLegs = true;
      overrideArms = true;
    } else {
      // Harbour fisherman hauling / mending nets (rhythmic pull-back motion)
      const pull = Math.sin(t * 2.5 + p.phase * 12);
      bodyPitchExtra = 0.18 - pull * 0.14;
      armPitchL = -1.18 + pull * 0.38;
      armPitchR = -1.24 + pull * 0.38;
      armRollL = 0.12;
      armRollR = -0.12;
      overrideArms = true;
    }
  } else if (p.mode === "walk") {
    // Even sidewalk walkers feel alive: spontaneous phone-checks or shopping bags!
    if (speedRatio < 0.06 && pedRain < 0.35 && p.propKind === "phone") {
      // Checking phone during brief sidewalk pause!
      headPitchExtra = 0.34;
      armPitchR = -1.14;
      armRollR = 0.14;
      overrideArms = true;
      propActive = true;
      propHand = "right";
      propFwd = 0.15 * hs;
      propUp = 0.36 * hs;
      propRight = 0.04 * hs;
      propPitch = -0.52;
      propSx = 0.042 * hs;
      propSy = 0.072 * hs;
      propSz = 0.014 * hs;
    } else if (p.propKind === "bag") {
      propActive = true;
      propHand = "left";
      propFwd = 0.02 * hs;
      propUp = 0.16 * hs;
      propRight = -0.13 * hs;
      propSx = 0.10 * hs;
      propSy = 0.13 * hs;
      propSz = 0.055 * hs;
    }
  }

  // =========================================================================
  // GHANA WEATHER REACTIONS (All 12 Weather Modes!)
  // =========================================================================
  const gaitAngle = distWalked * rushCadence;
  const strideSin = Math.sin(gaitAngle);
  const stride = strideSin * 0.54 * Math.min(1.55, speedRatio);

  // Rainbow gaze: people pause/glance skyward in awe during After-Rain Glow
  if (rainbowFactor > 0.25 && speedRatio < 0.4 && !isSeated) {
    headPitchExtra -= 0.24 * rainbowFactor;
  }

  // Humid Heatwave: occasional fanning hand gesture near face when standing still
  if (heatFactor > 0.45 && speedRatio < 0.15 && !overrideArms && pedRain < 0.1) {
    const fanWave = Math.sin(t * 7.5 + p.phase * 19);
    if (Math.sin(t * 0.65 + p.phase * 11) > 0.35) {
      armPitchR = -1.85 + fanWave * 0.18;
      armRollR = 0.25 + fanWave * 0.18;
      overrideArms = true;
    }
  }

  // Rain & Dust Storm posture hunch
  const rainHunch = pedRain * (p.hasUmbrella ? 0.095 : 0.23);
  const dustHunch = dustFactor * 0.20;
  const weatherHunch = Math.max(rainHunch, dustHunch);

  const bob =
    (isSeated
      ? breathe * 0.6
      : Math.abs(strideSin) * (p.isJogger || sprintingNoUmbrella ? 0.036 : 0.022) * Math.min(1.4, speedRatio) +
        breathe) + bobExtra;
  const sway = isSeated ? 0 : Math.cos(gaitAngle) * 0.011 * Math.min(1.2, speedRatio);
  const torsoTwist = (isSeated ? 0 : strideSin * 0.14 * Math.min(1.3, speedRatio)) + torsoTwistExtra;
  const bodyPitch =
    slopePitch +
    (isSeated ? 0 : (p.isJogger ? 0.13 : 0.055) * Math.min(1.35, speedRatio)) +
    weatherHunch +
    bodyPitchExtra;

  // Compute legs if not already explicitly posed (sitting / squatting / kicking / jumping jacks)
  if (!overrideLegs) {
    legPitchL = slopePitch + stride;
    legPitchR = slopePitch - stride;
  }

  // Compute arms if not already explicitly posed by an activity
  if (!overrideArms) {
    const armSwingScale = p.hasHeadPan ? 0.18 : p.isJogger ? 1.08 : 0.78;
    armPitchL = bodyPitch - stride * armSwingScale;
    armPitchR = p.hasHeadPan ? -1.35 : bodyPitch + stride * armSwingScale;
    armRollL = 0.07;
    armRollR = p.hasHeadPan ? -0.32 : -0.07;
  }

  // Weather arm overrides: umbrella grip / head shielding in rain or Harmattan dust storm!
  if (carryingUmbrella) {
    armPitchR = THREE.MathUtils.lerp(armPitchR, -1.26, pedRain);
    armRollR = THREE.MathUtils.lerp(armRollR, -0.14, pedRain);
  } else if (sprintingNoUmbrella) {
    armPitchL = THREE.MathUtils.lerp(armPitchL, -2.25, pedRain * 0.85);
    armPitchR = THREE.MathUtils.lerp(armPitchR, -2.18, pedRain * 0.85);
    armRollL = THREE.MathUtils.lerp(armRollL, 0.36, pedRain * 0.85);
    armRollR = THREE.MathUtils.lerp(armRollR, -0.36, pedRain * 0.85);
  } else if (dustFactor > 0.35 && !isSeated && p.mode !== "football") {
    // Shielding eyes/mouth from Saharan Dust Squall gusts
    armPitchR = THREE.MathUtils.lerp(armPitchR, -1.92, dustFactor * 0.75);
    armRollR = THREE.MathUtils.lerp(armRollR, 0.34, dustFactor * 0.75);
  }

  out.wx = wx;
  out.wy = wy;
  out.wz = wz;
  out.faceYaw = faceYaw;
  out.bodyPitch = bodyPitch;
  out.bodyRoll = -sway * 1.8 + bodyRollExtra;
  out.torsoTwist = torsoTwist;
  out.hipDrop = hipDrop;
  out.bob = bob;
  out.sway = sway;
  out.headYaw = faceYaw + idleLook - torsoTwist * 0.35;
  out.headPitch = slopePitch * 0.4 + breathe * 2 + weatherHunch * 0.65 + headPitchExtra;
  out.legPitchL = legPitchL;
  out.legPitchR = legPitchR;
  out.legRollL = legRollL;
  out.legRollR = legRollR;
  out.armPitchL = armPitchL;
  out.armPitchR = armPitchR;
  out.armRollL = armRollL;
  out.armRollR = armRollR;
  out.isSeated = isSeated;
  out.propActive = propActive;
  out.propHand = propHand;
  out.propFwd = propFwd;
  out.propUp = propUp;
  out.propRight = propRight;
  out.propPitch = propPitch;
  out.propYawOff = propYawOff;
  out.propSx = propSx;
  out.propSy = propSy;
  out.propSz = propSz;
}

export const FOOTBALL_HOME_JERSEY = "#facc15"; // Ghana Black Stars Gold
export const FOOTBALL_HOME_SHORTS = "#15803d";
export const FOOTBALL_AWAY_JERSEY = "#2563eb"; // Royal Blue Rivals
export const FOOTBALL_AWAY_SHORTS = "#f8fafc";
export const FOOTBALL_KEEPER_JERSEY = "#dc2626";

export const HANDHELD_PROP_COLORS = {
  phone: "#38bdf8",
  bag: ["#ef4444", "#eab308", "#16a34a", "#2563eb", "#ec4899", "#f97316", "#f8fafc"],
  crate: ["#b45309", "#dc2626", "#1d4ed8", "#15803d", "#92400e"],
  tool: "#94a3b8",
  bowl: ["#d97706", "#f59e0b", "#e2e8f0", "#b91c1c"],
} as const;
