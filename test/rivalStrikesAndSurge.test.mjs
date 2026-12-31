import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const ENGINE_OUT = path.join(ROOT, "test", ".build", "engine-strikes-surge.mjs");
const GENERALS_OUT = path.join(ROOT, "test", ".build", "rival-generals-surge.mjs");

execFileSync(
  "npx",
  [
    "esbuild",
    "test/engine-exports.ts",
    "--bundle",
    "--platform=node",
    "--format=esm",
    `--outfile=${ENGINE_OUT}`,
    "--packages=external",
    '--define:import.meta.env={"BASE_URL":"/"}',
    "--log-level=warning",
  ],
  { cwd: ROOT, stdio: "inherit" }
);

execFileSync(
  "npx",
  [
    "esbuild",
    "src/components/compound/rivalBaseData.ts",
    "--bundle",
    "--platform=node",
    "--format=esm",
    `--outfile=${GENERALS_OUT}`,
    "--packages=external",
    '--define:import.meta.env={"BASE_URL":"/"}',
    "--log-level=warning",
  ],
  { cwd: ROOT, stdio: "inherit" }
);

const E = await import(`${ENGINE_OUT}?t=${Date.now()}`);
const G = await import(`${GENERALS_OUT}?t=${Date.now()}`);

const NOW = 1_770_000_000;

function makePlayer() {
  const p = E.createPlayer("Boss Test", "mid");
  p.dirty = "500000";
  p.clean = "500000";
  p.shield_until = NOW + 86400;
  return p;
}

test("Rival syndicate allows 3 consecutive attacks before triggering 15m cooldown, then resets to 3 strikes", () => {
  const p = makePlayer();
  const rid = "kpakpa";

  const init = E.getRivalStrikeStatus(p, rid, NOW);
  assert.equal(init.maxStrikes, 3);
  assert.equal(init.remainingStrikes, 3);
  assert.equal(init.usedStrikes, 0);
  assert.equal(init.onCooldown, false);

  const hit1 = E.executeAction(p, "hit_rival", { rival: rid }, NOW);
  assert.equal(hit1.ok, true, hit1.error);
  assert.equal(hit1.result.remainingStrikes, 2);
  assert.equal(hit1.result.cooldownTriggered, false);
  assert.equal(E.getRivalStrikeStatus(p, rid, NOW + 5).onCooldown, false);
  assert.equal(E.getRivalStrikeStatus(p, rid, NOW + 5).remainingStrikes, 2);

  const hit2 = E.executeAction(p, "hit_rival", { rival: rid }, NOW + 10);
  assert.equal(hit2.ok, true, hit2.error);
  assert.equal(hit2.result.remainingStrikes, 1);
  assert.equal(hit2.result.cooldownTriggered, false);
  assert.equal(E.getRivalStrikeStatus(p, rid, NOW + 15).onCooldown, false);
  assert.equal(E.getRivalStrikeStatus(p, rid, NOW + 15).remainingStrikes, 1);

  const hit3 = E.executeAction(p, "hit_rival", { rival: rid }, NOW + 20);
  assert.equal(hit3.ok, true, hit3.error);
  assert.equal(hit3.result.remainingStrikes, 0);
  assert.equal(hit3.result.cooldownTriggered, true);
  assert.equal(p.rival_cd[rid], NOW + 20 + E.RIVAL_LOCKDOWN_SECONDS);

  const cdState = E.getRivalStrikeStatus(p, rid, NOW + 30);
  assert.equal(cdState.onCooldown, true);
  assert.equal(cdState.remainingStrikes, 0);
  assert.ok(cdState.cdLeft > 0);

  const hit4Blocked = E.executeAction(p, "hit_rival", { rival: rid }, NOW + 30);
  assert.equal(hit4Blocked.ok, false);
  assert.match(String(hit4Blocked.error), /still on alert/i);

  const afterCd = NOW + 20 + E.RIVAL_LOCKDOWN_SECONDS + 1;
  const refreshed = E.getRivalStrikeStatus(p, rid, afterCd);
  assert.equal(refreshed.onCooldown, false);
  assert.equal(refreshed.remainingStrikes, 3);

  const hitNextCycle = E.executeAction(p, "hit_rival", { rival: rid }, afterCd);
  assert.equal(hitNextCycle.ok, true, hitNextCycle.error);
  assert.equal(hitNextCycle.result.remainingStrikes, 2);
  assert.equal(hitNextCycle.result.cooldownTriggered, false);
});

test("Enemy loss power surge triggers strictly at 1% chance with +10 to +30 power bounds", () => {
  assert.equal(E.ENEMY_LOSS_SURGE_CHANCE, 0.01);
  assert.equal(E.ENEMY_LOSS_SURGE_MIN_GAIN, 10);
  assert.equal(E.ENEMY_LOSS_SURGE_MAX_GAIN, 30);

  const p = makePlayer();
  const missAtCutoff = E.rollEnemyLossPowerSurge(
    p,
    { kind: "hit_rival", rivalId: "kpakpa", generalId: "kpakpa_t1_1", rngRoll: 0.01, gainRoll: 0.5 },
    NOW
  );
  assert.equal(missAtCutoff, null);

  const missHigh = E.rollEnemyLossPowerSurge(
    p,
    { kind: "hit_rival", rivalId: "kpakpa", generalId: "kpakpa_t1_1", rngRoll: 0.5, gainRoll: 0.5 },
    NOW
  );
  assert.equal(missHigh, null);

  const minSurge = E.rollEnemyLossPowerSurge(
    p,
    { kind: "hit_rival", rivalId: "kpakpa", generalId: "kpakpa_t1_1", rngRoll: 0.0099, gainRoll: 0 },
    NOW
  );
  assert.ok(minSurge);
  assert.equal(minSurge.powerGain, 10);
  assert.equal(minSurge.previousPower, 16);
  assert.equal(minSurge.newPower, 26);
  assert.equal(minSurge.rankPromoted, false, "26 PWR stays within Tier 1 Recruit (16-30)");

  const pPromote = makePlayer();
  const tierJump = E.rollEnemyLossPowerSurge(
    pPromote,
    { kind: "hit_rival", rivalId: "kpakpa", generalId: "kpakpa_t2_0", rngRoll: 0.0, gainRoll: 0.9999 },
    NOW
  );
  assert.ok(tierJump);
  assert.equal(tierJump.powerGain, 30);
  assert.equal(tierJump.previousRankNumber, 2);
  assert.equal(tierJump.newRankNumber, 3, "kpakpa_t2_0 (36 + 30 = 66) promotes into Tier 3 (49-68)");

  const pTemaJump = makePlayer();
  const temaTierJump = E.rollEnemyLossPowerSurge(
    pTemaJump,
    { kind: "hit_rival", rivalId: "tema", generalId: "tema_t1_0", rngRoll: 0.0, gainRoll: 0 },
    NOW
  );
  assert.ok(temaTierJump);
  assert.equal(temaTierJump.previousRankNumber, 1);
  assert.equal(temaTierJump.newRankNumber, 2, "tema_t1_0 (30 + 10 = 40) promotes to Tier 2 Street Runner");
  assert.equal(temaTierJump.rankPromoted, true);
});

test("Surging rival member promotes tiers across synced 8-tier roster and hard-caps at 220", () => {
  const p = makePlayer();
  const before = G.getSyncedRivalGenerals(p, "tema");
  const recruitBefore = before.find((g) => g.id === "tema_t1_0");
  assert.equal(recruitBefore.rankNumber, 1);
  assert.equal(recruitBefore.stats.power, 30);

  const surgePromote = E.rollEnemyLossPowerSurge(
    p,
    {
      kind: "hit_rival",
      rivalId: "tema",
      generalId: "tema_t1_0",
      enemyName: recruitBefore.name,
      rngRoll: 0.004,
      gainRoll: 0.99,
    },
    NOW
  );
  assert.ok(surgePromote);
  assert.equal(surgePromote.powerGain, 30);
  assert.equal(surgePromote.newPower, 60);
  assert.equal(surgePromote.rankPromoted, true);
  assert.equal(surgePromote.previousRankNumber, 1);
  assert.equal(surgePromote.newRankNumber, 3);
  assert.equal(surgePromote.newRankLabel, "Enforcer");

  const after = G.getSyncedRivalGenerals(p, "tema");
  const recruitAfter = after.find((g) => g.id === "tema_t1_0");
  assert.equal(recruitAfter.rankNumber, 3);
  assert.equal(recruitAfter.badgeCode, "T3");
  assert.equal(recruitAfter.rankDelta, 2);
  assert.equal(recruitAfter.stats.power, 60);

  const pCap = makePlayer();
  const capSurge = E.rollEnemyLossPowerSurge(
    pCap,
    { kind: "hit_rival", rivalId: "tema", generalId: "tema_boss", rngRoll: 0.001, gainRoll: 0.99 },
    NOW
  );
  assert.ok(capSurge);
  assert.equal(capSurge.previousPower, 220);
  assert.equal(capSurge.newPower, 220, "rival power must hard-cap at 220");
});

test("Combat loss actions (defend_turf_threat and claim_elite_bounty) apply power surge and never trigger on wins", () => {
  const pWin = makePlayer();
  const winRes = E.executeAction(
    pWin,
    "defend_turf_threat",
    { rival: "kpakpa", won: true, surgeRoll: 0.001, surgeGainRoll: 0.99 },
    NOW
  );
  assert.equal(winRes.ok, true);
  assert.equal(winRes.result.enemyPowerSurge, undefined);

  const pLoss = makePlayer();
  const lossRes = E.executeAction(
    pLoss,
    "defend_turf_threat",
    {
      rival: "tema",
      generalId: "tema_t1_0",
      won: false,
      isDraw: false,
      playerHp: 80,
      surgeRoll: 0.002,
      surgeGainRoll: 0.99,
    },
    NOW
  );
  assert.equal(lossRes.ok, true);
  assert.ok(lossRes.result.enemyPowerSurge);
  assert.equal(lossRes.result.enemyPowerSurge.powerGain, 30);
  assert.equal(lossRes.result.enemyPowerSurge.rankPromoted, true);
  assert.equal(lossRes.result.enemyPowerSurge.previousRankNumber, 1);
  assert.equal(lossRes.result.enemyPowerSurge.newRankNumber, 3);

  const pElite = makePlayer();
  const baseBoss = {
    id: "elite_test_boss",
    name: "Nana Iron",
    title: "Gold Syndicate Enforcer",
    faction: "Obuasi Cartel",
    district: "market",
    tier: 1,
    tierLabel: "TIER 1",
    power: 345,
    dirtyReward: 180000,
    cleanReward: 45000,
    weaponId: "w_elite_ghostfang_dagger",
    cosmeticTag: "Gold",
    accentColor: "#f59e0b",
    traits: ["345 PWR"],
    taunt: "Step up.",
    gender: "male",
    look: {
      skin: "#472a1c",
      hair: "fade",
      hairColor: "#111",
      facial: "goatee",
      glasses: "shades",
      outfit: { top: "#111", bottom: "#111", shoes: "#111" },
      accessory: "cuban_link",
    },
  };
  const eliteLoss = E.executeAction(
    pElite,
    "claim_elite_bounty",
    {
      won: false,
      isDraw: false,
      bossId: baseBoss.id,
      bossName: baseBoss.name,
      enemyPower: baseBoss.power,
      playerHp: 60,
      surgeRoll: 0.001,
      surgeGainRoll: 0.99,
    },
    NOW
  );
  assert.equal(eliteLoss.ok, true);
  assert.ok(eliteLoss.result.enemyPowerSurge);
  assert.equal(eliteLoss.result.enemyPowerSurge.powerGain, 30);
  assert.equal(eliteLoss.result.enemyPowerSurge.newPower, 375);
  assert.equal(eliteLoss.result.enemyPowerSurge.rankPromoted, true);

  const activeBoss = E.getActiveEliteBountyBoss(pElite, baseBoss);
  assert.equal(activeBoss.power, 375);
  assert.equal(activeBoss.combatPowerBonus, 30);
  assert.equal(activeBoss.tier, 2);
  assert.equal(activeBoss.archrivalTierNumber, 8);
  assert.equal(activeBoss.rankPromoted, true);

  const eliteLoss2 = E.executeAction(
    pElite,
    "claim_elite_bounty",
    {
      won: false,
      isDraw: false,
      bossId: baseBoss.id,
      bossName: baseBoss.name,
      enemyPower: activeBoss.power,
      playerHp: 50,
      surgeRoll: 0.001,
      surgeGainRoll: 0,
    },
    NOW + 60
  );
  assert.equal(eliteLoss2.ok, true);
  assert.ok(eliteLoss2.result.enemyPowerSurge);
  assert.equal(eliteLoss2.result.enemyPowerSurge.powerGain, 10);
  assert.equal(eliteLoss2.result.enemyPowerSurge.previousPower, 375);
  assert.equal(eliteLoss2.result.enemyPowerSurge.newPower, 385);
  const activeBoss2 = E.getActiveEliteBountyBoss(pElite, baseBoss);
  assert.equal(activeBoss2.power, 385);
  assert.equal(activeBoss2.combatPowerBonus, 40);
});
