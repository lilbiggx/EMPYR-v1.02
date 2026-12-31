import { computeHardcoreHeistMult } from "./hardcoreStakes";

export type HeistNodeKind = "entry" | "security" | "vault" | "complication" | "getaway";
export type RoguelikeRunMode = "district_heist" | "prison_break";

export interface HeistOption {
  id: string;
  label: string;
  detail: string;
  heatDelta: number;
  lootMultDelta: number;
  successChance: number;
  preferredArch?: string;
}

export interface HeistNode {
  index: number;
  kind: HeistNodeKind;
  title: string;
  district: string;
  intelHint: string;
  baseReward: number;
  options: HeistOption[];
  resolved: boolean;
  chosenOptionId?: string;
  outcomeText?: string;
  succeeded?: boolean;
}

export interface EmpireHeistPerks {
  rerollsRemaining: number;
  intelPeekUnlocked: boolean;
  heatReductionPct: number;
  lootBonusPct: number;
}

export interface RoguelikeHeistRun {
  runId: string;
  mode: RoguelikeRunMode;
  targetPrisonerCrewId?: string;
  targetPrisonerName?: string;
  seed: number;
  seedLabel: string;
  isDaily: boolean;
  utcDate?: string;
  district: string;
  targetName: string;
  currentNodeIndex: number;
  nodes: HeistNode[];
  bankedLoot: number;
  lootMultiplier: number;
  runHeat: number;
  status: "active" | "extracted" | "busted" | "escaped";
  perks: EmpireHeistPerks;
  log: string[];
  startedAt: number;
  completedAt?: number;
}

/** Deterministic Mulberry32 PRNG */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeedString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getUtcDailySeed(date = new Date()): { utcDate: string; seed: number; seedLabel: string } {
  const utcDate = date.toISOString().slice(0, 10);
  const seedLabel = `SYNDICATE_DAILY_${utcDate}`;
  return { utcDate, seed: hashSeedString(seedLabel), seedLabel };
}

/** Extraction bust probability curve from v3 spec:
 *  <= 74: 0% safe
 *  75..99: (runHeat - 74) * 3% bust chance
 *  >= 100: 100% auto-bust (triggers Lockdown Escape)
 */
export function computeExtractionBustChance(runHeat: number): number {
  const h = Math.max(0, Math.round(runHeat));
  if (h <= 74) return 0;
  if (h >= 100) return 100;
  return Math.min(100, (h - 74) * 3);
}

export function deriveEmpireHeistPerks(player: any): EmpireHeistPerks {
  const crew = Array.isArray(player?.crew) ? player.crew : [];
  const hasHacker = crew.some((c: any) => String(c?.arch || "").toLowerCase() === "hacker");
  const hasDriver = crew.some((c: any) => String(c?.arch || "").toLowerCase() === "driver");
  const mansionLevel = Math.max(0, Number(player?.mansion?.level || player?.mansion_lvl || 0));
  const gfBonus = Number(player?.girlfriend?.affinity || player?.girlfriend?.level || 0) >= 2;
  return {
    rerollsRemaining: 1 + (gfBonus ? 1 : 0) + (mansionLevel >= 3 ? 1 : 0),
    intelPeekUnlocked: hasHacker || mansionLevel >= 2,
    heatReductionPct: Math.min(25, (hasDriver ? 10 : 0) + mansionLevel * 3),
    lootBonusPct: Math.min(35, crew.length * 3 + mansionLevel * 4),
  };
}

const TARGET_BANK = [
  { district: "Osu Oxford Street", targetName: "Gold Coast Bullion Exchange", base: 14000 },
  { district: "Tema Deepwater Port", targetName: "Container Yard 4B Manifest", base: 18500 },
  { district: "East Legon Executive", targetName: "Ambassadorial Safe Villa", base: 22000 },
  { district: "Obuasi Central Market", targetName: "Ashanti Assay Vault", base: 16000 },
  { district: "Kaneshie Transit Hub", targetName: "Night Cash-In-Transit Depot", base: 15000 },
];

const NODE_BLUEPRINTS: Array<{
  kind: HeistNodeKind;
  titles: string[];
  hints: string[];
  rewardMult: number;
  options: HeistOption[];
}> = [
  {
    kind: "entry",
    titles: ["Perimeter Breach", "Loading Bay Approach", "Utility Conduit Entry"],
    hints: ["Night shift guard rotates every 4 minutes.", "Service gate camera has a 12-second blind loop."],
    rewardMult: 0.7,
    options: [
      { id: "stealth_cut", label: "Silent Wire Cut", detail: "Low heat, steady entry", heatDelta: 8, lootMultDelta: 0.1, successChance: 0.88, preferredArch: "infiltrator" },
      { id: "fast_breach", label: "Ram the Gate", detail: "Higher loot cut, +16 Heat", heatDelta: 16, lootMultDelta: 0.25, successChance: 0.78, preferredArch: "enforcer" },
    ],
  },
  {
    kind: "security",
    titles: ["Biometric Laser Grid", "CID Patrol Sweep", "Armored Control Booth"],
    hints: ["Backup generator trips the magnetic locks.", "Guard captain carries the keycard."],
    rewardMult: 0.9,
    options: [
      { id: "spoof_feed", label: "Spoof CCTV Feed", detail: "Clean bypass, +10 Heat", heatDelta: 10, lootMultDelta: 0.15, successChance: 0.84, preferredArch: "hacker" },
      { id: "ambush_guard", label: "Neutralize Patrol", detail: "Seize keycards, +18 Heat", heatDelta: 18, lootMultDelta: 0.3, successChance: 0.76, preferredArch: "enforcer" },
    ],
  },
  {
    kind: "vault",
    titles: ["Primary Vault Chamber", "Bullion Reserve Cage", "Executive Cash Strongroom"],
    hints: ["Secondary safety deposit boxes hold unmarked bearer bonds.", "Silent drill takes 20s longer but keeps alarms quiet."],
    rewardMult: 1.5,
    options: [
      { id: "precision_drill", label: "Thermal Lance", detail: "Reliable haul, +14 Heat", heatDelta: 14, lootMultDelta: 0.25, successChance: 0.85, preferredArch: "hacker" },
      { id: "blow_hinges", label: "Shaped Charge", detail: "Massive vault sweep, +24 Heat", heatDelta: 24, lootMultDelta: 0.5, successChance: 0.74, preferredArch: "enforcer" },
    ],
  },
  {
    kind: "complication",
    titles: ["Rival Crew Ambush", "Silent Alarm Tripped", "Armored Van Reinforcement"],
    hints: ["Flank through the roof alley to cut pursuit.", "Counter-ambush yields rival stash bags."],
    rewardMult: 1.15,
    options: [
      { id: "smoke_evade", label: "Smoke & Split", detail: "Minimize heat spike, +11 Heat", heatDelta: 11, lootMultDelta: 0.12, successChance: 0.86, preferredArch: "infiltrator" },
      { id: "counter_strike", label: "Loot the Ambushers", detail: "High reward, +22 Heat", heatDelta: 22, lootMultDelta: 0.45, successChance: 0.72, preferredArch: "enforcer" },
    ],
  },
  {
    kind: "getaway",
    titles: ["Spintex Blockade Sprint", "Harbour Tunnel Escape", "Obuasi Ridge Exfil"],
    hints: ["Police spikes deployed on the main boulevard.", "Tro-tro convoy gives perfect visual cover."],
    rewardMult: 1.35,
    options: [
      { id: "alley_drift", label: "Back-Alley Drift", detail: "Clean getaway, +9 Heat", heatDelta: 9, lootMultDelta: 0.2, successChance: 0.88, preferredArch: "driver" },
      { id: "high_speed_push", label: "Ram Barricade", detail: "Final jackpot bonus, +20 Heat", heatDelta: 20, lootMultDelta: 0.45, successChance: 0.75, preferredArch: "driver" },
    ],
  },
];

const PRISON_BREAK_BLUEPRINTS: Array<{
  kind: HeistNodeKind;
  title: string;
  hint: string;
  options: HeistOption[];
}> = [
  {
    kind: "entry",
    title: "Nsawam Highway Ambush Point",
    hint: "Prison convoy slows near the Akwapim ridge bend.",
    options: [
      { id: "pb_fake_checkpoint", label: "Fake Police Barrier", detail: "Controlled stop, +10 Heat", heatDelta: 10, lootMultDelta: 0.1, successChance: 0.86, preferredArch: "infiltrator" },
      { id: "pb_tire_spikes", label: "Spike Strip Intercept", detail: "Instant halt, +18 Heat", heatDelta: 18, lootMultDelta: 0.25, successChance: 0.78, preferredArch: "driver" },
    ],
  },
  {
    kind: "security",
    title: "Escort Cruiser Comms",
    hint: "Cut dispatch radio before backup deploys from Nsawam.",
    options: [
      { id: "pb_jam_freq", label: "Jam Police Band", detail: "Silent blackout, +9 Heat", heatDelta: 9, lootMultDelta: 0.12, successChance: 0.88, preferredArch: "hacker" },
      { id: "pb_disable_cruiser", label: "Pin Lead Cruiser", detail: "Forceful breach, +20 Heat", heatDelta: 20, lootMultDelta: 0.25, successChance: 0.76, preferredArch: "enforcer" },
    ],
  },
  {
    kind: "vault",
    title: "Armored Transport Van Doors",
    hint: "Heavy deadbolt holds your crewmate inside the rear cage.",
    options: [
      { id: "pb_torch_hinges", label: "Thermal Hinge Cut", detail: "Steady breach, +12 Heat", heatDelta: 12, lootMultDelta: 0.15, successChance: 0.85, preferredArch: "hacker" },
      { id: "pb_shape_charge", label: "Blow Rear Lock", detail: "Fast extraction, +24 Heat", heatDelta: 24, lootMultDelta: 0.3, successChance: 0.75, preferredArch: "enforcer" },
    ],
  },
  {
    kind: "complication",
    title: "SWAT Reinforcement Roadblock",
    hint: "Two patrol vans closing from the tollbooth.",
    options: [
      { id: "pb_smoke_flank", label: "Smoke Screen Detour", detail: "Slip into feeder lane, +12 Heat", heatDelta: 12, lootMultDelta: 0.15, successChance: 0.86, preferredArch: "infiltrator" },
      { id: "pb_suppress_fire", label: "Suppressing Volley", detail: "Hold them back, +22 Heat", heatDelta: 22, lootMultDelta: 0.25, successChance: 0.74, preferredArch: "enforcer" },
    ],
  },
  {
    kind: "getaway",
    title: "Safehouse Extraction Run",
    hint: "Switch plates in the Obuasi timber yard and vanish.",
    options: [
      { id: "pb_backroad_drift", label: "Timber Yard Backroad", detail: "Clean extract, +10 Heat", heatDelta: 10, lootMultDelta: 0.2, successChance: 0.88, preferredArch: "driver" },
      { id: "pb_full_throttle", label: "Full-Throttle Dash", detail: "High speed exfil, +20 Heat", heatDelta: 20, lootMultDelta: 0.3, successChance: 0.78, preferredArch: "driver" },
    ],
  },
];

export function createRoguelikeHeistRun(opts: {
  player?: any;
  isDaily?: boolean;
  mode?: RoguelikeRunMode;
  targetPrisonerCrewId?: string;
  targetPrisonerName?: string;
  seed?: number;
  seedLabel?: string;
  utcDate?: string;
  playerLevel?: number;
}): RoguelikeHeistRun {
  const mode: RoguelikeRunMode = opts.mode === "prison_break" ? "prison_break" : "district_heist";
  const dailyInfo = mode === "district_heist" && opts.isDaily ? getUtcDailySeed() : null;
  const seed = opts.seed ?? (dailyInfo ? dailyInfo.seed : hashSeedString(`${mode}_${Date.now()}_${Math.random()}`));
  const seedLabel =
    opts.seedLabel ??
    (mode === "prison_break"
      ? `NSAWAM_BREAK_${seed.toString(16).toUpperCase().slice(0, 6)}`
      : dailyInfo
      ? dailyInfo.seedLabel
      : `RUN_${seed.toString(16).toUpperCase().slice(0, 6)}`);
  const rng = mulberry32(seed);
  const target = TARGET_BANK[Math.floor(rng() * TARGET_BANK.length)];
  const lvlScale = 1 + Math.max(0, (opts.playerLevel ?? Number(opts.player?.level || 1)) - 1) * 0.14;
  const hardcoreMult = mode === "district_heist" ? computeHardcoreHeistMult(opts.player) : 1;
  const perks = deriveEmpireHeistPerks(opts.player);

  const nodes: HeistNode[] =
    mode === "prison_break"
      ? PRISON_BREAK_BLUEPRINTS.map((bp, index) => ({
          index,
          kind: bp.kind,
          title: bp.title,
          district: "Nsawam Highway",
          intelHint: bp.hint,
          baseReward: 0, // Zero cash cost / rescue mission
          options: bp.options.map((o) => ({ ...o })),
          resolved: false,
        }))
      : NODE_BLUEPRINTS.map((bp, index) => {
          const title = bp.titles[Math.floor(rng() * bp.titles.length)];
          const hint = bp.hints[Math.floor(rng() * bp.hints.length)];
          const baseReward = Math.round(target.base * bp.rewardMult * lvlScale * hardcoreMult * (0.9 + rng() * 0.25));
          return {
            index,
            kind: bp.kind,
            title,
            district: target.district,
            intelHint: hint,
            baseReward,
            options: bp.options.map((o) => ({ ...o })),
            resolved: false,
          };
        });

  const targetName =
    mode === "prison_break"
      ? `Nsawam Convoy · Free ${opts.targetPrisonerName || "Operative"}`
      : target.targetName;
  const district = mode === "prison_break" ? "Nsawam Highway" : target.district;

  return {
    runId: `rh_${seed.toString(36)}_${Date.now().toString(36)}`,
    mode,
    targetPrisonerCrewId: opts.targetPrisonerCrewId,
    targetPrisonerName: opts.targetPrisonerName,
    seed,
    seedLabel,
    isDaily: mode === "district_heist" && Boolean(opts.isDaily),
    utcDate: opts.utcDate ?? dailyInfo?.utcDate,
    district,
    targetName,
    currentNodeIndex: 0,
    nodes,
    bankedLoot: 0,
    lootMultiplier: 1 + perks.lootBonusPct / 100,
    runHeat: mode === "prison_break" ? 20 : 12,
    status: "active",
    perks,
    log: [
      mode === "prison_break"
        ? `Intercepting Nsawam Convoy to rescue ${opts.targetPrisonerName || "your crewmate"} · GH₵0 cost, high Heat!`
        : `Deployed to ${target.targetName} (${target.district}) · Seed ${seedLabel}${hardcoreMult > 1 ? " · Hardcore +25%" : ""}`,
    ],
    startedAt: Date.now(),
  };
}

export function resolveHeistNodeChoice(
  run: RoguelikeHeistRun,
  optionId: string,
  crewArchetypes: string[] = []
): { nextRun: RoguelikeHeistRun; triggeredAutoBust: boolean; payoutGain: number; heatGain: number } {
  if (run.status !== "active") {
    return { nextRun: run, triggeredAutoBust: false, payoutGain: 0, heatGain: 0 };
  }
  const node = run.nodes[run.currentNodeIndex];
  if (!node || node.resolved) {
    return { nextRun: run, triggeredAutoBust: false, payoutGain: 0, heatGain: 0 };
  }
  const option = node.options.find((o) => o.id === optionId) || node.options[0];
  const rng = mulberry32(run.seed ^ ((run.currentNodeIndex + 1) * 2654435761) ^ hashSeedString(option.id));
  const hasPreferred = Boolean(
    option.preferredArch &&
      crewArchetypes.some((a) => String(a || "").toLowerCase() === option.preferredArch)
  );
  const effectiveChance = Math.min(0.96, option.successChance + (hasPreferred ? 0.1 : 0));
  const succeeded = rng() <= effectiveChance;

  const heatMult = 1 - run.perks.heatReductionPct / 100;
  const rawHeat = succeeded ? option.heatDelta : Math.round(option.heatDelta * 1.45);
  const heatGain = Math.max(4, Math.round(rawHeat * heatMult));
  const nextHeat = Math.min(100, run.runHeat + heatGain);
  const nextMult = Number((run.lootMultiplier + (succeeded ? option.lootMultDelta : 0)).toFixed(2));
  const payoutGain = Math.round(node.baseReward * (succeeded ? nextMult : 0.35));

  const updatedNodes = run.nodes.map((n, idx) =>
    idx === run.currentNodeIndex
      ? {
          ...n,
          resolved: true,
          chosenOptionId: option.id,
          succeeded,
          outcomeText: succeeded
            ? `${option.label} succeeded${hasPreferred ? " (Crew Synergy!)" : ""} · +GH₵${payoutGain.toLocaleString()} · +${heatGain} Heat`
            : `${option.label} tripped resistance · Salvaged GH₵${payoutGain.toLocaleString()} · +${heatGain} Heat`,
        }
      : n
  );

  const triggeredAutoBust = nextHeat >= 100;
  const nextBanked = run.bankedLoot + payoutGain;
  const isFinalNode = run.currentNodeIndex >= run.nodes.length - 1;

  let status: RoguelikeHeistRun["status"] = "active";
  if (triggeredAutoBust) status = "busted";
  else if (isFinalNode) status = "extracted";

  const nextRun: RoguelikeHeistRun = {
    ...run,
    nodes: updatedNodes,
    bankedLoot: triggeredAutoBust ? Math.round(nextBanked * 0.2) : nextBanked,
    lootMultiplier: nextMult,
    runHeat: nextHeat,
    status,
    currentNodeIndex: isFinalNode ? run.currentNodeIndex : run.currentNodeIndex + 1,
    completedAt: status !== "active" ? Date.now() : undefined,
    log: [
      updatedNodes[run.currentNodeIndex].outcomeText || "",
      ...(triggeredAutoBust ? ["HEAT HIT 100 — POLICE CORDON CLOSED IN!"] : []),
      ...(status === "extracted" ? [`ALL 5 NODES CLEARED! Extracted GH₵${nextBanked.toLocaleString()}!`] : []),
      ...run.log,
    ].slice(0, 12),
  };

  return { nextRun, triggeredAutoBust, payoutGain, heatGain };
}

/** Push Deeper action between nodes: +45% loot multiplier, +18 Run Heat */
export function pushDeeperInHeist(run: RoguelikeHeistRun): { nextRun: RoguelikeHeistRun; triggeredAutoBust: boolean } {
  if (run.status !== "active") return { nextRun: run, triggeredAutoBust: false };
  const nextHeat = Math.min(100, run.runHeat + 18);
  const nextMult = Number((run.lootMultiplier + 0.45).toFixed(2));
  const triggeredAutoBust = nextHeat >= 100;
  const nextRun: RoguelikeHeistRun = {
    ...run,
    lootMultiplier: nextMult,
    runHeat: nextHeat,
    status: triggeredAutoBust ? "busted" : "active",
    completedAt: triggeredAutoBust ? Date.now() : undefined,
    log: [
      triggeredAutoBust
        ? "PUSHED TOO DEEP — HEAT 100 AUTO-BUST!"
        : `Pushed Deeper: Loot Multiplier ${nextMult.toFixed(2)}x (+45%), Run Heat ${nextHeat}/100 (+18).`,
      ...run.log,
    ].slice(0, 12),
  };
  return { nextRun, triggeredAutoBust };
}

/** Extract Now action applying exact v3 extraction curve */
export function attemptHeistExtraction(run: RoguelikeHeistRun): {
  nextRun: RoguelikeHeistRun;
  extracted: boolean;
  bustChance: number;
  finalPayout: number;
} {
  if (run.status !== "active") {
    return { nextRun: run, extracted: run.status === "extracted", bustChance: 0, finalPayout: run.bankedLoot };
  }
  const bustChance = computeExtractionBustChance(run.runHeat);
  const rng = mulberry32(run.seed ^ (run.currentNodeIndex * 9973) ^ Math.round(run.runHeat * 131));
  const roll = rng() * 100;
  const busted = bustChance >= 100 || (bustChance > 0 && roll < bustChance);
  const finalPayout = busted ? 0 : Math.round(run.bankedLoot);
  const nextRun: RoguelikeHeistRun = {
    ...run,
    status: busted ? "busted" : "extracted",
    bankedLoot: finalPayout,
    completedAt: Date.now(),
    log: [
      busted
        ? `EXTRACTION INTERCEPTED (${bustChance}% bust risk)! Trigger Lockdown Escape or surrender.`
        : `CLEAN EXTRACTION (${bustChance}% risk) · Secured GH₵${finalPayout.toLocaleString()}!`,
      ...run.log,
    ].slice(0, 12),
  };
  return { nextRun, extracted: !busted, bustChance, finalPayout };
}

export function rerollCurrentHeistNode(run: RoguelikeHeistRun): RoguelikeHeistRun {
  if (run.status !== "active" || run.perks.rerollsRemaining <= 0) return run;
  const node = run.nodes[run.currentNodeIndex];
  if (!node || node.resolved) return run;
  const boostedOptions = node.options.map((o) => ({
    ...o,
    heatDelta: Math.max(4, o.heatDelta - 3),
    successChance: Math.min(0.95, Number((o.successChance + 0.08).toFixed(2))),
  }));
  const nodes = run.nodes.map((n, idx) =>
    idx === run.currentNodeIndex ? { ...n, options: boostedOptions } : n
  );
  return {
    ...run,
    nodes,
    perks: { ...run.perks, rerollsRemaining: run.perks.rerollsRemaining - 1 },
    log: [`Empyr Intel Reroll used on ${node.title} (+8% odds, -3 Heat).`, ...run.log].slice(0, 12),
  };
}
