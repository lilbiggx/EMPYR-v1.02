// Gangster Empire v3.0 Systems & Async Online API Unit Tests. Run: npm test
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import * as E from "./.build/engine.mjs";
import { createApi } from "../server/api.mjs";
import { createMemoryStorage } from "../server/storage/memory.mjs";

test("migrateV2toV3 losslessly preserves all v2.0 fields, sets schemaVersion=3, and flags veterans", () => {
  const v2Save = {
    id: "boss_v2_legacy",
    name: "Obuasi Kingpin",
    level: 14,
    clean: "125000",
    dirty: "48000",
    heat: 32,
    crew: [{ id: "c1", name: "Kwame", role: "enforcer", level: 5 }],
    gear: [{ id: "g1", name: "Gold AK" }],
    prestige: { count: 2, bonus: 1.5 },
    fronts: { f1: 3 },
    custom_v2_flag: "preserve_me",
  };

  const migrated = E.V3_MIGRATE.migrateV2toV3(v2Save);
  assert.equal(migrated.schemaVersion, E.V3_MIGRATE.SCHEMA_VERSION_V3);
  assert.equal(migrated.schemaVersion, 3);
  assert.equal(migrated.clean, "125000");
  assert.equal(migrated.dirty, "48000");
  assert.equal(migrated.crew.length, 1);
  assert.equal(migrated.crew[0].name, "Kwame");
  assert.equal(migrated.prestige.count, 2);
  assert.equal(migrated.custom_v2_flag, "preserve_me");
  assert.equal(migrated.v3_veteran_unlocked, true);
  assert.ok(migrated.v3_compounds?.dirty_hub);
  assert.ok(migrated.v3_compounds?.clean_hub);
  assert.ok(migrated.v3_compounds?.logistics_hub);
  assert.ok(migrated.v3_ventures?.church);
  assert.ok(migrated.v3_ventures?.streaming);
  assert.ok(migrated.v3_ventures?.cyber);
  assert.ok(migrated.v3_ventures?.adult);

  // Idempotent on re-run
  const secondPass = E.V3_MIGRATE.migrateV2toV3(migrated);
  assert.equal(secondPass.schemaVersion, 3);
  assert.equal(secondPass.clean, "125000");
});

test("roguelikeHeist: deterministic Mulberry32 daily seed, exact extraction bust curve, and Push Deeper", () => {
  const s1 = E.V3_ROGUELIKE.getUtcDailySeed(new Date("2026-05-10T12:00:00Z"));
  const s2 = E.V3_ROGUELIKE.getUtcDailySeed(new Date("2026-05-10T23:59:59Z"));
  assert.equal(s1.utcDate, "2026-05-10");
  assert.equal(s1.seed, s2.seed);

  const rngA = E.V3_ROGUELIKE.mulberry32(s1.seed);
  const rngB = E.V3_ROGUELIKE.mulberry32(s1.seed);
  assert.equal(rngA(), rngB());
  assert.equal(rngA(), rngB());

  // Exact extraction bust curve (0..100%): <=74 -> 0%, 75 -> 3%, 80 -> 18%, 100 -> 100%
  assert.equal(E.V3_ROGUELIKE.computeExtractionBustChance(0), 0);
  assert.equal(E.V3_ROGUELIKE.computeExtractionBustChance(74), 0);
  assert.equal(E.V3_ROGUELIKE.computeExtractionBustChance(75), 3);
  assert.equal(E.V3_ROGUELIKE.computeExtractionBustChance(80), 18);
  assert.equal(E.V3_ROGUELIKE.computeExtractionBustChance(100), 100);

  const run = E.V3_ROGUELIKE.createRoguelikeHeistRun({
    isDaily: true,
    utcDate: "2026-05-10",
    seed: s1.seed,
    player: { crew: [], mansion: { level: 0 } },
  });
  assert.equal(run.nodes.length, 5);
  assert.equal(run.lootMultiplier, 1.0);
  assert.equal(run.runHeat, 12);

  const { nextRun, triggeredAutoBust } = E.V3_ROGUELIKE.pushDeeperInHeist(run);
  assert.equal(triggeredAutoBust, false);
  assert.equal(nextRun.lootMultiplier, 1.45);
  assert.equal(nextRun.runHeat, 30);
});

test("adjacencyGrid: orthogonal compound synergies (+15% yield, -10% heat) and crew vice resolution", () => {
  const compounds = E.V3_ADJACENCY.createDefaultCompounds();
  const hub = {
    ...compounds.dirty_hub,
    plots: ["vault", "methlab", "empty", "empty", "empty", "empty", "empty", "empty"],
  };
  const evalResult = E.V3_ADJACENCY.evaluateCompoundAdjacency(hub);
  assert.ok(evalResult.links.length >= 1, "Expected orthogonal link between vault(0) and methlab(1)");
  assert.ok(evalResult.totalYieldBonusPct >= 15, `Expected >=15% yield bonus, got ${evalResult.totalYieldBonusPct}`);
  assert.ok(evalResult.totalHeatReductionPct >= 10, `Expected >=10% heat reduction, got ${evalResult.totalHeatReductionPct}`);

  const vice = E.V3_ADJACENCY.resolveCrewVice({ id: "c_reckless", flaw: "reckless", viceCleared: false });
  assert.equal(vice?.id, "hotheaded");
  const cleared = E.V3_ADJACENCY.resolveCrewVice({ id: "c_reckless", flaw: "reckless", viceCleared: true });
  assert.equal(cleared, null);
});

test("specialistSkillTree: starts with all 24 nodes empty and supports 3-branch 2x4 orthogonal synergies (+15% yield, -10% heat)", () => {
  const tree = E.V3_SKILL_TREE.createDefaultSkillTree();
  const baseEval = E.V3_SKILL_TREE.evaluateBossSkillTree(tree);
  assert.equal(baseEval.totalSlots, 24);
  assert.equal(baseEval.totalHired, 0, `Expected 0 starter specialists, got ${baseEval.totalHired}`);
  assert.equal(baseEval.totalLinks, 0, `Expected 0 starter links, got ${baseEval.totalLinks}`);
  assert.equal(baseEval.totalYieldBonusPct, 0, `Expected 0% starter yield bonus, got ${baseEval.totalYieldBonusPct}`);
  assert.equal(baseEval.totalHeatReductionPct, 0, `Expected 0% starter heat reduction, got ${baseEval.totalHeatReductionPct}`);

  // Migration resets untouched legacy pre-populated starter saves back to all 24 empty nodes
  const legacyMigrated = E.V3_MIGRATE.migrateV2toV3({
    clean: "10000",
    dirty: "0",
    level: 0,
    v3_skill_tree: {
      branches: {
        economy_tree: {
          id: "economy_tree",
          nodes: ["vault_keeper", "lab_chemist", "herb_botanist", "empty", "shaft_foreman", "empty", "empty", "empty"],
        },
        launder_tree: {
          id: "launder_tree",
          nodes: ["front_manager", "wash_broker", "empty", "empty", "master_smelter", "empty", "empty", "empty"],
        },
        tactical_tree: {
          id: "tactical_tree",
          nodes: ["street_medic", "dojo_sensei", "empty", "empty", "wheelman", "signal_hacker", "empty", "empty"],
        },
      },
    },
  });
  assert.equal(E.V3_SKILL_TREE.evaluateBossSkillTree(legacyMigrated.v3_skill_tree).totalHired, 0);

  // Preview hiring a Lab Chemist next to a Vault Keeper on an isolated branch
  const branch = {
    ...tree.branches.economy_tree,
    nodes: ["vault_keeper", "empty", "empty", "empty", "empty", "empty", "empty", "empty"],
  };
  const preview = E.V3_SKILL_TREE.previewHireSynergies(branch, 1, "lab_chemist");
  assert.equal(preview.length, 1);
  assert.equal(preview[0].yieldPct, 15);
  assert.equal(preview[0].heatReductionPct, 10);

  // Hiring Lab Chemist at slot 1 activates the orthogonal synergy link with Vault Keeper at slot 0
  branch.nodes[1] = "lab_chemist";
  const branchEval = E.V3_SKILL_TREE.evaluateSkillBranch(branch);
  assert.equal(branchEval.activeSpecialists, 2);
  assert.equal(branchEval.links.length, 1);
  assert.ok(branchEval.totalYieldBonusPct >= 30, `Expected base + synergy yield >=30%, got ${branchEval.totalYieldBonusPct}`);
  assert.equal(branchEval.totalHeatReductionPct, 10);
});

test("Differentiated Ventures: Church, Streaming, CyberFraud, AdultStudio signature mechanics", () => {
  // 1. Church Ministry: Audit Freeze at >=80 scrutiny & Charity Outreach reset
  let church = E.V3_CHURCH.createInitialChurchMinistry();
  church.scrutinyMeter = 72;
  const tithe1 = E.V3_CHURCH.collectChurchTithe(church, 6500);
  assert.equal(tithe1.frozen, true);
  assert.ok(tithe1.nextState.scrutinyMeter >= 80);
  const titheFrozen = E.V3_CHURCH.collectChurchTithe(tithe1.nextState, 6500);
  assert.equal(titheFrozen.cleanCashGain, 0);
  const outreach = E.V3_CHURCH.runCharityOutreach(tithe1.nextState, 50000);
  assert.equal(outreach.ok, true);
  assert.equal(outreach.nextState.tithesFrozen, false);
  assert.ok(outreach.nextState.scrutinyMeter < 80);

  // 2. Streaming Business: Edgy stream triggers Cancel Wave & PR Clip Push clears it
  let stream = E.V3_STREAMING.createInitialStreamingBusiness();
  stream.dramaRisk = 70;
  const nowMs = 1_750_000_000_000;
  const edgy = E.V3_STREAMING.runStreamingBroadcast(stream, "edgy", nowMs, () => 0.05);
  assert.equal(edgy.triggeredCancelWave, true);
  assert.equal(E.V3_STREAMING.isCancelWaveActive(edgy.nextState, nowMs + 1000), true);
  const pr = E.V3_STREAMING.runPrClipPush(edgy.nextState, 20000, nowMs + 2000);
  assert.equal(pr.ok, true);
  assert.equal(E.V3_STREAMING.isCancelWaveActive(pr.nextState, nowMs + 3000), false);

  // 3. Cyber Fraud: Burner VPN <25% spikes global police heat; Refresh restores 100%
  let cyber = E.V3_CYBER.createInitialCyberFraud();
  cyber.vpnHealth = 20;
  const payload = E.V3_CYBER.runCyberPayloadOp(cyber, 9500);
  assert.equal(payload.globalHeatSpike, 14);
  assert.equal(payload.vpnWarning, true);
  const refreshed = E.V3_CYBER.refreshBurnerVpn(payload.nextState, 20000);
  assert.equal(refreshed.ok, true);
  assert.equal(refreshed.nextState.vpnHealth, 100);

  // 4. Adult Studio: Top-5 catalog cap & Mansion Estate multiplier
  let adult = E.V3_ADULT.createInitialAdultStudio();
  const baseMult = E.V3_ADULT.computeEstateRoyaltyMultiplier(0);
  const luxuryMult = E.V3_ADULT.computeEstateRoyaltyMultiplier(500_000);
  assert.equal(baseMult, 1.0);
  assert.ok(luxuryMult > 2.0);
  for (let i = 0; i < 7; i++) {
    adult = E.V3_ADULT.producePpvRelease(adult, 500_000, () => 0.5).nextState;
  }
  assert.equal(adult.catalogLibrary.length, 5);
  const royalties = E.V3_ADULT.collectPpvRoyalties(adult, 500_000);
  assert.ok(royalties.cleanPayout > 0);
});

test("v3 async server API: PvP snapshot/targets grace window & cap, Daily Run seed, Co-Op Convoy cooldown", async () => {
  let clock = 1_760_000_000_000;
  const storage = createMemoryStorage();
  storage.verifyIdToken = async (tok) => {
    const [, uid] = String(tok).split(":");
    if (!uid) throw new Error("bad token");
    return { uid, firebase: { sign_in_provider: "google.com" } };
  };
  const app = express();
  app.use("/api", createApi({ storage, engine: E, now: () => clock }));

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}/api`;
  const call = async (path, { method = "GET", uid = "boss_1", body } = {}) => {
    const r = await fetch(`${base}${path}`, {
      method,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer uid:${uid}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: r.status, json: await r.json() };
  };

  try {
    // 1. PvP snapshot + 5-min online grace window + 15% cap & GH₵150k ceiling
    await storage.add("profiles", "boss_target", {
      uid: "boss_target",
      isPublic: true,
      name: "Labadi Shark",
      district: "osu",
      level: 10,
      power: 400,
      defence: 350,
      vaultCap: 50_000,
      dirty: "2500000", // exposed = 2,450,000 -> 15% = 367,500 -> capped at 150,000
      lastActive: clock - 60_000, // only 1m ago -> protected by 5-min grace!
      shieldUntil: 0,
    });

    const snap = await call("/pvp/snapshot", {
      method: "POST",
      uid: "boss_1",
      body: { bossName: "Accra King", power: 500, defence: 450, vaultCap: 20_000, dirtyCash: 80_000 },
    });
    assert.equal(snap.status, 200);
    assert.equal(snap.json.snapshot.exposedPocketCash, 60_000);

    // Target should be hidden while within 5-min grace
    const targetsEarly = await call("/pvp/targets", { uid: "boss_1" });
    assert.equal(targetsEarly.status, 200);
    assert.equal(targetsEarly.json.targets.length, 0);

    // Advance clock past 5-min grace
    clock += 6 * 60_000;
    const targetsLater = await call("/pvp/targets", { uid: "boss_1" });
    assert.equal(targetsLater.status, 200);
    assert.equal(targetsLater.json.targets.length, 1);
    assert.equal(targetsLater.json.targets[0].estimatedMaxLoot, 150_000);

    // 2. Daily Seeded Run validation + submit + leaderboard
    const badDate = await call("/daily-run/not-a-date", { uid: "boss_1" });
    assert.equal(badDate.status, 400);

    const sub = await call("/daily-run/2026-05-10/submit", {
      method: "POST",
      uid: "boss_1",
      body: { score: 92_500, nodesCleared: 5, bossName: "Accra King" },
    });
    assert.equal(sub.status, 200);
    assert.equal(sub.json.entry.score, 92_500);

    const board = await call("/daily-run/2026-05-10", { uid: "boss_1" });
    assert.equal(board.status, 200);
    assert.equal(board.json.leaderboard.length, 1);
    assert.equal(board.json.leaderboard[0].score, 92_500);

    // 3. Syndicate Co-Op Convoy Boss: damage clamp (max 25,000) + 60s cooldown
    const hit1 = await call("/syndicate/coop-progress", {
      method: "POST",
      uid: "boss_1",
      body: { damage: 999_999, bossName: "Accra King" },
    });
    assert.equal(hit1.status, 200);
    assert.equal(hit1.json.appliedDamage, 25_000);
    assert.equal(hit1.json.currentHp, 975_000);

    // Immediate second hit rejected by 60s cooldown
    const hit2 = await call("/syndicate/coop-progress", {
      method: "POST",
      uid: "boss_1",
      body: { damage: 10_000, bossName: "Accra King" },
    });
    assert.equal(hit2.status, 429);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("Commercial Bank loan: capped at 60% of Net Worth and enforces 3-day cooldown", () => {
  const T0 = 1_800_000_000;
  const p = E.createPlayer("loan_u1", "EMPYR Boss", "dockside", "mid");
  p.clean = "100000";
  p.dirty = "0";
  p.hustles = {};
  p.fronts = {};
  const nw = E.netWorth(p);
  const maxLoan = E.getMaxBankLoan(p);
  assert.equal(maxLoan, Math.floor(nw * 0.6));

  // Reject above 60% Net Worth
  const overRes = E.executeAction(p, "bank_loan_take", { amount: maxLoan + 1, term_days: 7 }, T0);
  assert.equal(overRes.ok, false);
  assert.match(String(overRes.error || ""), /60% of your Net Worth/);

  // Approve at exact 60% Net Worth
  const res = E.executeAction(p, "bank_loan_take", { amount: maxLoan, term_days: 7 }, T0);
  assert.equal(res.ok, true);
  assert.equal(p.bank_loan?.principal, maxLoan);
  assert.equal(p.bank_loan_cooldown_until, T0 + 3 * 86400);

  // Pay off early -> 3-day cooldown still enforced
  const payAt = T0 + 3600;
  p.clean = "500000";
  E.executeAction(p, "bank_loan_payoff", { currency: "clean" }, payAt);
  assert.equal(p.bank_loan, null);
  assert.equal(p.bank_loan_cooldown_until, payAt + 3 * 86400);

  // Attempting new loan 2 days later must fail
  const cdRes = E.executeAction(p, "bank_loan_take", { amount: 10000, term_days: 7 }, payAt + 2 * 86400);
  assert.equal(cdRes.ok, false);
  assert.match(String(cdRes.error || ""), /cooldown active/i);

  // Attempting new loan after full 3-day cooldown succeeds
  const afterCd = payAt + 3 * 86400 + 1;
  const res2 = E.executeAction(p, "bank_loan_take", { amount: 10000, term_days: 7 }, afterCd);
  assert.equal(res2.ok, true);
});

test("Autonomous Rival Rackets: Stages 1-3 penalties, Enforcer 60% suppression, Diplomatic Truce, and offline cap", () => {
  const T0 = 1_760_000_000_000;
  const donId = "area_don_test";
  let rackets = [];

  // Spawn Stage 1 racket on plot_5
  const sp = E.V3_RIVAL_THREATS.spawnRivalRacket({
    rackets,
    parentDonId: donId,
    targetPlotId: "plot_5",
    nowMs: T0,
  });
  assert.equal(sp.spawned, true);
  rackets = sp.rackets;

  // Stage 1: -10% yield on adjacent Front Shop (plot_4), +5% Area Don Defense
  const s1Fx = E.V3_RIVAL_THREATS.getPlotRacketEffects("plot_4", rackets);
  assert.equal(s1Fx.maxStage, 1);
  assert.equal(s1Fx.yieldMult, 0.9);
  assert.equal(s1Fx.decayMult, 1);
  assert.equal(s1Fx.launderingBlocked, false);
  assert.equal(E.V3_RIVAL_THREATS.computeAreaDonDefense(100, rackets, donId), 105);

  // Enforcer suppression slows Stage 1 -> Stage 2 by 60% (45m -> 112.5m)
  const enforcerSet = new Set(["plot_5"]);
  const after1hSuppressed = E.V3_RIVAL_THREATS.stepRivalRackets(rackets, T0 + 60 * 60 * 1000, {
    enforcerPlotIds: enforcerSet,
  });
  assert.equal(after1hSuppressed.rackets[0].stage, 1);
  assert.equal(after1hSuppressed.rackets[0].suppressedByEnforcer, true);

  // Without Enforcer, 45m escalates Stage 1 -> Stage 2 (-25% yield, 2x decay, +15% Don Def)
  const after45m = E.V3_RIVAL_THREATS.stepRivalRackets(rackets, T0 + 45 * 60 * 1000);
  assert.equal(after45m.rackets[0].stage, 2);
  const s2Fx = E.V3_RIVAL_THREATS.getPlotRacketEffects("plot_4", after45m.rackets);
  assert.equal(s2Fx.yieldMult, 0.75);
  assert.equal(s2Fx.decayMult, 2);
  assert.equal(E.V3_RIVAL_THREATS.computeAreaDonDefense(100, after45m.rackets, donId), 115);

  // Diplomatic Truce freezes expansion for 2h
  const truce = E.V3_RIVAL_THREATS.computeDiplomaticTruceOffer(5, T0 + 45 * 60 * 1000);
  const duringTruce = E.V3_RIVAL_THREATS.stepRivalRackets(after45m.rackets, T0 + 105 * 60 * 1000, {
    truceFreezeUntil: truce.truceFreezeUntil,
  });
  assert.equal(duringTruce.rackets[0].stage, 2);

  // Offline cap: even after 48h offline, each racket advances AT MOST +1 stage (1 -> 2, never 1 -> 3)
  const offline48h = E.V3_RIVAL_THREATS.stepRivalRackets(rackets, T0 + 48 * 3600 * 1000, { isOffline: true });
  assert.equal(offline48h.rackets[0].stage, 2);

  // Online 135m+ (45m + 90m) reaches Stage 3 Siege Node: 0% laundering + forces Tactical Arena Ambush
  const stage3 = E.V3_RIVAL_THREATS.stepRivalRackets(rackets, T0 + 150 * 60 * 1000);
  assert.equal(stage3.rackets[0].stage, 3);
  const s3Fx = E.V3_RIVAL_THREATS.getPlotRacketEffects("plot_4", stage3.rackets);
  assert.equal(s3Fx.launderingBlocked, true);
  assert.equal(s3Fx.forcesSiegeAmbush, true);

  // Cutting the supply line clears the racket and restores base Area Don Def
  const cleared = E.V3_RIVAL_THREATS.clearRivalRacket(stage3.rackets, stage3.rackets[0].id);
  assert.ok(cleared.cleared);
  assert.equal(cleared.rackets.length, 0);
  assert.equal(E.V3_RIVAL_THREATS.computeAreaDonDefense(100, cleared.rackets, donId), 100);
});

test("Hardcore Nsawam Stakes: Standard migration default, Prison Bail/Breakout/30% Informant, KIA Memorial & 24h Vengeance", () => {
  const T0 = 1_800_000_000;
  // Migration defaults veteran saves safely to Standard mode
  const migrated = E.V3_MIGRATE.migrateV2toV3({ clean: "100000", dirty: "20000", level: 5 });
  assert.equal(migrated.difficulty, "standard");
  assert.deepEqual(migrated.rivalRackets, []);
  assert.deepEqual(migrated.fallenCrewWall, []);
  assert.equal(migrated.informantHeatFloor, 0);

  // Opt-in Hardcore grants +25% Heist Payouts and +35% Legacy Points
  const p = E.createPlayer("hc_u1", "Nsawam Boss", "dockside", "mid");
  p.clean = "250000";
  p.crew = [
    { id: "c1", name: "Kwame Drift", arch: "driver", lvl: 5, stats: { muscle: 10, wheels: 12, brains: 6, stealth: 6 }, loadout: { primary: "g1" } },
    { id: "c2", name: "Ama Iron", arch: "enforcer", lvl: 6, stats: { muscle: 14, wheels: 8, brains: 7, stealth: 7 }, loadout: {} },
  ];
  p.gear = [{ uid: "g1", id: "ak47" }];
  assert.equal(E.executeAction(p, "set_difficulty", { difficulty: "hardcore" }, T0).ok, true);
  assert.equal(E.V3_HARDCORE.computeHardcoreHeistMult(p), 1.25);
  assert.equal(E.V3_HARDCORE.computeHardcoreLegacyMult(p), 1.35);

  // Arrest lead driver to Nsawam Prison (24h, payroll paused)
  const arrest = E.V3_HARDCORE.arrestCrewToNsawam(p, T0, "Failed Lockdown Escape");
  assert.equal(arrest.arrestedCrew.id, "c1");
  assert.equal(arrest.arrestedCrew.status, "prison_nsawam");
  assert.equal(arrest.arrestedCrew.payrollPaused, true);

  // Exit 2: 5-Node Prison Convoy Breakout frees prisoner at GH₵0 cash cost
  const pbRun = E.V3_ROGUELIKE.createRoguelikeHeistRun({
    player: p,
    mode: "prison_break",
    targetPrisonerCrewId: "c1",
    targetPrisonerName: "Kwame Drift",
    seed: 12345,
  });
  assert.equal(pbRun.mode, "prison_break");
  assert.equal(pbRun.nodes.length, 5);
  assert.equal(E.V3_HARDCORE.releaseCrewViaBreakout(p, "c1").ok, true);
  assert.equal(p.crew[0].status, "active");

  // Exit 3: Abandon triggers 30% Informant Roll -> +15 permanent Heat Floor cleared via Blackmail
  E.V3_HARDCORE.arrestCrewToNsawam(p, T0, "Heist Bust", "c1");
  const snitchRes = E.V3_HARDCORE.abandonPrisonerAndRollInformant(p, "c1", () => 0.1); // < 0.30 => snitches
  assert.equal(snitchRes.snitched, true);
  assert.equal(p.informantHeatFloor, 15);
  const blackmailClear = E.executeAction(p, "blackmail_clear_informant", {}, T0);
  assert.equal(blackmailClear.ok, true);
  assert.equal(p.informantHeatFloor, 0);

  // Loser-only triage: winning/drawing NEVER causes KIA
  const winSafe = E.V3_HARDCORE.resolveHardcoreLethalOutcome(p, {
    didWinOrDraw: true,
    isLethalEncounter: true,
    fallenCrewId: "c1",
    squadExtracted: true,
    cause: "Area Don Stronghold",
    nowSec: T0,
  });
  assert.equal(winSafe.kiaTriggered, false);
  assert.equal(p.crew.length, 2);

  // Lethal Hardcore loss engraves Memorial Wall, recovers gear on extract, activates 24h Vengeance (+15% Atk)
  const powBefore = E.calcPower(p, T0);
  const kiaRes = E.V3_HARDCORE.resolveHardcoreLethalOutcome(p, {
    didWinOrDraw: false,
    isLethalEncounter: true,
    fallenCrewId: "c1",
    squadExtracted: true,
    cause: "Area Don Stronghold",
    nowSec: T0,
  });
  assert.equal(kiaRes.kiaTriggered, true);
  assert.equal(p.crew.length, 1);
  assert.equal(p.fallenCrewWall.length, 1);
  assert.equal(p.gear.length, 1); // Gear saved because squad extracted
  assert.equal(E.V3_HARDCORE.computeVengeanceAttackMult(p, T0 + 100), 1.15);
  assert.ok(powBefore > 0);
});

test("Living Mansion Utility AI: unassigned crew pick single-occupancy stations and absent deployed/imprisoned crew are filtered", () => {
  const T0 = 1_800_000_000;
  const p = {
    crew: [
      { id: "a1", name: "Kofi Free", arch: "enforcer", morale: 70 },
      { id: "a2", name: "Esi Free", arch: "hacker", morale: 80 },
      { id: "a3", name: "Yaw Heist", arch: "driver", morale: 80 },
      { id: "a4", name: "Nii Nsawam", arch: "infiltrator", status: "prison_nsawam", morale: 60 },
    ],
    heists: [{ crew: ["a3"] }],
  };
  const unassigned = E.V3_UTILITY_AI.getUnassignedMansionCrew(p, T0);
  assert.deepEqual(unassigned.map((c) => c.id), ["a1", "a2"]);

  const agents = E.V3_UTILITY_AI.stepMansionUtilityAI([], unassigned, 10, {
    hasFallenMemorial: true,
    nowMs: T0 * 1000,
    rng: () => 0.25,
  });
  assert.equal(agents.length, 2);
  // Single-occupancy guarantee: two crew never occupy the same station
  assert.notEqual(agents[0].activity, agents[1].activity);
  assert.ok(agents[0].banter.length > 0);
});

test("Live Rival Rackets in gameEngine: Ch. 6+ auto-spawn gating, Stage 1-3 Front Shop launder & decay penalties", () => {
  const T0 = 1_810_000_000;
  const p = E.createPlayer("racket_live_u1", "Obuasi Boss", "dockside", "mid");
  p.dirty = "500000";
  p.clean = "250000";
  p.heat = 0;
  const firstFrontId = "chopbar";
  p.fronts = { [firstFrontId]: 1 };
  p.player_plots[0].isUnlocked = true;
  p.player_plots[0].frontID = firstFrontId;
  p.front_condition = { [firstFrontId]: 100 };
  p.rivalRackets = [];

  // 1. Pre-Chapter 6 must NOT auto-spawn Rival Rackets
  p.story = { chapter: 3, step: 0 };
  p.last_seen = T0;
  E.executeAction(p, "tick", {}, T0 + 10);
  E.executeAction(p, "tick", {}, T0 + 8 * 3600);
  assert.equal((p.rivalRackets || []).length, 0);

  // 2. Chapter 6+ auto-spawns Stage 1 Rival Racket after cadence, without deleting Front Shop
  p.story = { chapter: 6, step: 0 };
  E.executeAction(p, "tick", {}, T0 + 8 * 3600 + 5);
  E.executeAction(p, "tick", {}, T0 + 8 * 3600 + 700);
  assert.ok((p.rivalRackets || []).length >= 1, "Expected Stage 1 Rival Racket to auto-spawn at Ch. 6+");
  assert.equal(p.player_plots[0].frontID, firstFrontId, "Owned Front Shop must never be deleted by Rival Rackets");

  // 3. Stage 1 penalty reduces launder clean output by 10%
  p.front_condition[firstFrontId] = 100;
  p.last_condition_ts = T0 + 9 * 3600;
  E.executeAction(p, "tick", {}, T0 + 9 * 3600);
  p.rivalRackets = [
    {
      id: "rk_stage1",
      parentDonId: p.area_don?.id || "don_1",
      targetPlotId: "plot_1",
      stage: 1,
      spawnedAt: (T0 + 9 * 3600) * 1000,
      lastEscalatedAt: (T0 + 9 * 3600) * 1000,
      suppressedByEnforcer: false,
    },
  ];
  const baselinePlayer = structuredClone(p);
  baselinePlayer.rivalRackets = [];
  baselinePlayer.truceFreezeUntil = (T0 + 24 * 3600) * 1000;
  const baseLaunder = E.executeAction(baselinePlayer, "launder", { fid: firstFrontId, amount: 10000 }, T0 + 9 * 3600);
  assert.equal(baseLaunder.ok, true);
  assert.equal(baseLaunder.result.racketStage, 0);
  const s1Launder = E.executeAction(p, "launder", { fid: firstFrontId, amount: 10000 }, T0 + 9 * 3600);
  assert.equal(baseLaunder.ok, true);
  assert.equal(s1Launder.ok, true);
  assert.equal(s1Launder.result.racketStage, 1);
  assert.equal(s1Launder.result.racketYieldMult, 0.9);
  assert.ok(s1Launder.result.clean < baseLaunder.result.clean);

  // 4. Stage 2 doubles front wear rate during tick()
  const pNormalDecay = E.createPlayer("decay_norm", "Boss A", "dockside", "mid");
  pNormalDecay.fronts = { [firstFrontId]: 1 };
  pNormalDecay.player_plots[0].isUnlocked = true;
  pNormalDecay.player_plots[0].frontID = firstFrontId;
  pNormalDecay.front_condition = { [firstFrontId]: 100 };
  pNormalDecay.last_biz_wear = T0;
  pNormalDecay.rivalRackets = [];

  const pStage2Decay = structuredClone(pNormalDecay);
  pStage2Decay.rivalRackets = [
    {
      id: "rk_stage2",
      parentDonId: "don_1",
      targetPlotId: "plot_1",
      stage: 2,
      spawnedAt: T0 * 1000,
      lastEscalatedAt: T0 * 1000,
      suppressedByEnforcer: false,
    },
  ];
  E.executeAction(pNormalDecay, "tick", {}, T0 + 600);
  E.executeAction(pStage2Decay, "tick", {}, T0 + 600);
  const normalLoss = 100 - pNormalDecay.front_condition[firstFrontId];
  const stage2Loss = 100 - pStage2Decay.front_condition[firstFrontId];
  assert.ok(normalLoss > 0, "Expected front wear over 10m");
  assert.ok(Math.abs(stage2Loss - normalLoss * 2) < 0.05, `Expected 2x Stage 2 front decay, got ${stage2Loss} vs ${normalLoss}`);

  // 5. Stage 3 Siege Node blocks cash laundering completely until cleared
  p.batches = [];
  p.cooldowns.front = {};
  p.rivalRackets = [
    {
      id: "rk_stage3",
      parentDonId: p.area_don?.id || "don_1",
      targetPlotId: "plot_1",
      stage: 3,
      spawnedAt: T0 * 1000,
      lastEscalatedAt: T0 * 1000,
      suppressedByEnforcer: false,
    },
  ];
  const s3Launder = E.executeAction(p, "launder", { fid: firstFrontId, amount: 5000 }, T0 + 9 * 3600 + 10);
  assert.equal(s3Launder.ok, false);
  assert.match(String(s3Launder.error || ""), /Stage 3 Rival Siege Node/i);

  // Enforcer 0-indexed plot normalization helper works for plotID = 0 -> plot_1
  assert.equal(E.V3_RIVAL_THREATS.plotIndexToRacketPlotId(0), "plot_1");
  const suppressed = E.V3_RIVAL_THREATS.getEnforcerSuppressedPlotIds({
    crew: [{ id: "e1", arch: "enforcer", status: "active" }],
    player_plots: [{ plotID: 0, isUnlocked: true, frontID: firstFrontId }],
    front_assign: { [firstFrontId]: "e1" },
  });
  assert.equal(suppressed.has("plot_1"), true);
  assert.equal(suppressed.has("plot_2"), true);
});


