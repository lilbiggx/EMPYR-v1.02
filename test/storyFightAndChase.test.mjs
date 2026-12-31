import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const ENGINE_OUT = path.join(ROOT, "test", ".build", "engine-story-fight-chase.mjs");
const OBJ_OUT = path.join(ROOT, "test", ".build", "story-objectives-fight-chase.mjs");
const DATA_OUT = path.join(ROOT, "test", ".build", "story-tragedy-fight-chase.mjs");
const CHASE_DATA_OUT = path.join(ROOT, "test", ".build", "syndicate-road-data-test.mjs");

const bundle = (entry, out) => {
  execFileSync(
    "npx",
    [
      "esbuild",
      entry,
      "--bundle",
      "--platform=node",
      "--format=esm",
      `--outfile=${out}`,
      "--packages=external",
      '--define:import.meta.env={"BASE_URL":"/"}',
      "--log-level=warning",
    ],
    { cwd: ROOT, stdio: "inherit" }
  );
};

bundle("test/engine-exports.ts", ENGINE_OUT);
bundle("src/store/slices/storyChapterObjectives.ts", OBJ_OUT);
bundle("src/store/slices/storyTragedyData.ts", DATA_OUT);
bundle("src/components/game/carchase/syndicateRoadData.js", CHASE_DATA_OUT);

const { createPlayer, executeAction, sanitizePlayer } = await import(`${ENGINE_OUT}?t=${Date.now()}`);
const {
  CHAPTER_FIVE_OBJECTIVES_BLUEPRINT,
  buildChapterFiveObjectives,
  getChapterCarChaseSpec,
  getFightsWonTotal,
} = await import(`${OBJ_OUT}?t=${Date.now()}`);
const { STORY_TRAGEDY_CHAPTERS } = await import(`${DATA_OUT}?t=${Date.now()}`);
const {
  buildSyndicateCrewRoster,
  computeInitialChaseStars,
  computeLiveEmpyrChaseRackets,
} = await import(`${CHASE_DATA_OUT}?t=${Date.now()}`);

const NOW = 1_770_000_000;

test("story_fight_reward records single-credit chapter win and advances fight objective", () => {
  const p = createPlayer("Boss Story Fight", "mid");
  const startDirty = Number(p.dirty || 0);
  const startFights = getFightsWonTotal(p);

  const first = executeAction(
    p,
    "story_fight_reward",
    {
      outcome: "win",
      chapterId: "ch1_mines_quarters_dust",
      chapterNumber: 1,
      enemyName: "High Street Enforcer",
      rewardCash: 1200,
    },
    NOW
  );
  assert.equal(first.ok, true, first.error);
  assert.equal(p.story_fights_won.ch1_mines_quarters_dust, true);
  assert.equal(getFightsWonTotal(p), startFights + 1);
  assert.ok(Number(p.dirty || 0) >= startDirty + 1200);

  const ch1Objs = buildChapterFiveObjectives("ch1_mines_quarters_dust", 1, p, () => ({
    fightsWon: startFights,
    carChaseRuns: 0,
    carChaseBestSec: 0,
    lifetime: 0,
    clean: 0,
    dirty: 0,
    businesses: 0,
    crew: 0,
    plots: 0,
    gear: 0,
    power: 0,
    level: 1,
    hitsWon: 0,
    heistsRun: 0,
    capturedAtMs: Date.now(),
  }));
  const fightObj = ch1Objs.find((o) => o.objectiveType === "fight");
  assert.ok(fightObj, "Ch. 1 should have a fight objective");
  assert.equal(fightObj.done, true);
  assert.equal(fightObj.targetTab, "story_fight");

  const prevRepeat = Number(p.fights_won_count || 0);
  const repeat = executeAction(
    p,
    "story_fight_reward",
    {
      outcome: "win",
      chapterId: "ch1_mines_quarters_dust",
      chapterNumber: 1,
      enemyName: "High Street Enforcer",
      rewardCash: 1200,
    },
    NOW + 1
  );
  assert.equal(repeat.ok, true, repeat.error);
  assert.equal(Number(p.fights_won_count || 0), prevRepeat + 1);
});

test("car_chase_reward tracks elapsed time, best time, sanitizePlayer, and completes chase objective", () => {
  const p = createPlayer("Boss Chase", "mid");
  const res = executeAction(
    p,
    "car_chase_reward",
    {
      elapsed: 48,
      cash: 900,
      xp: 35,
    },
    NOW
  );
  assert.equal(res.ok, true, res.error);
  assert.equal(p.car_chase_runs, 1);
  assert.equal(p.car_chase_last_sec, 48);
  assert.equal(p.car_chase_best_sec, 48);

  const sanitized = sanitizePlayer(p);
  assert.equal(sanitized.car_chase_runs, 1);
  assert.equal(sanitized.car_chase_last_sec, 48);
  assert.equal(sanitized.car_chase_best_sec, 48);

  const ch1Objs = buildChapterFiveObjectives("ch1_mines_quarters_dust", 1, sanitized, () => ({
    fightsWon: 0,
    carChaseRuns: 0,
    carChaseBestSec: 0,
    lifetime: 0,
    clean: 0,
    dirty: 0,
    businesses: 0,
    crew: 0,
    plots: 0,
    gear: 0,
    power: 0,
    level: 1,
    hitsWon: 0,
    heistsRun: 0,
    capturedAtMs: Date.now(),
  }));
  const chaseObj = ch1Objs.find((o) => o.objectiveType === "car_chase_time");
  assert.ok(chaseObj, "Ch. 1 should have a car_chase_time objective");
  assert.equal(chaseObj.done, true);
  assert.equal(chaseObj.targetTab, "car_chase");
  assert.equal(chaseObj.targetSec, 30);
});

test("all 34 chapters have fight and reachable car chase specs with Empyr spelling", () => {
  const nums = Object.keys(STORY_TRAGEDY_CHAPTERS).map(Number).sort((a, b) => a - b);
  assert.equal(nums.length, 34);
  for (const num of nums) {
    const ch = STORY_TRAGEDY_CHAPTERS[num];
    assert.ok(ch.fight?.enemyName, `Chapter ${num} missing fight enemyName`);
    const chase = getChapterCarChaseSpec(num, ch.location);
    assert.ok(chase.targetSec >= 15 && chase.targetSec <= 150, `Chapter ${num} chase target out of range`);
    const specs = CHAPTER_FIVE_OBJECTIVES_BLUEPRINT[num];
    assert.equal(specs?.length, 5, `Chapter ${num} should have 5 objectives`);
    assert.ok(!/\bempire\b/i.test(ch.title), `Chapter ${num} title leaks 'empire'`);
    assert.ok(!/\bempire\b/i.test(ch.subtitle), `Chapter ${num} subtitle leaks 'empire'`);
    for (const line of ch.openingScene) {
      assert.ok(!/\bempire\b/i.test(line.text), `Chapter ${num} dialogue leaks 'empire': ${line.text}`);
    }
  }
});

test("car chase syncs crew XP, real clean-cash vehicle unlocks, heat stars, and live Empyr bonuses", () => {
  const p = createPlayer("Boss Sync", "mid");
  p.clean = "10000";
  p.heat = 62;
  p.fronts = { taxi: 2, chopshop: 1 };
  p.facilities = { vault: 2, armory: 1 };
  p.luxury = { g63: 1 };
  p.inv = { lawyer: 1 };
  const crewMember = {
    id: "crew_drv_1",
    name: "Kojo Wheels",
    arch: "driver",
    lvl: 1,
    xp: 0,
    stats: { wheels: 12, muscle: 8, stealth: 7, brains: 9 },
  };
  p.crew = [crewMember];

  const rackets = computeLiveEmpyrChaseRackets(p);
  assert.ok(rackets.speakeasy >= 1, "Fronts should grant Fronts & Hustles chase bonus");
  assert.ok(rackets.underground_casino >= 2, "Vault should grant Compound Vault bonus");
  assert.ok(rackets.docks_smuggling >= 2, "Armory + luxury car should grant Garage & Armory bonus");
  assert.ok(rackets.bribed_precinct >= 1, "Lawyer should grant Street Connections bonus");
  assert.equal(computeInitialChaseStars(p), 2, "Heat 62 should start chase at 2 stars");

  const roster = buildSyndicateCrewRoster(p);
  assert.equal(roster.length, 2, "Roster should include real crew member + Boss fallback");
  assert.equal(roster[0].id, "crew_drv_1");
  assert.equal(roster[0].status, "IDLE");
  assert.equal(roster[1].isBoss, true);

  const rewardRes = executeAction(
    p,
    "car_chase_reward",
    { score: 1200, cash: 800, heatLevel: 2, elapsed: 40, crewId: "crew_drv_1", crewXp: 45 },
    NOW
  );
  assert.equal(rewardRes.ok, true, rewardRes.error);
  assert.ok(crewMember.lvl >= 2, "Driver should level up from real car chase crew XP");

  const buyRes = executeAction(
    p,
    "buy_chase_vehicle",
    { vehicleId: "mob_sedan", cost: 1800, name: "Mob Sedan" },
    NOW + 2
  );
  assert.equal(buyRes.ok, true, buyRes.error);
  assert.equal(Number(p.clean), 8200, "Clean cash should be deducted for chase vehicle");
  assert.ok(p.chase_vehicles.includes("mob_sedan"));
  const sanitized = sanitizePlayer(p);
  assert.ok(sanitized.chase_vehicles.includes("mob_sedan"));
});

