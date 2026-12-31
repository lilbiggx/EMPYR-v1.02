import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const ENGINE_OUT = path.join(ROOT, "test", ".build", "engine-rival-gates.mjs");
const GENERALS_OUT = path.join(ROOT, "test", ".build", "rival-generals-gates.mjs");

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
  const p = E.createPlayer("u_boss_gate", "Boss Gate Tester", "dockside", "kingpin");
  p.dirty = "500000";
  p.clean = "500000";
  p.shield_until = NOW + 86400;
  p.test_force_fight = "win";
  return p;
}

test("All 11 rivals keep stats within normal player-aligned ranges (power 16-220, stats <= 42, T1 <= 8)", () => {
  for (const r of E.DATA.RIVALS) {
    const roster = G.getSyncedRivalGenerals(null, r.id);
    for (const g of roster) {
      assert.ok(g.stats.power >= 16 && g.stats.power <= 220, `${r.id}/${g.id} power ${g.stats.power} out of 16-220`);
      const statCap = g.rankNumber === 1 ? 8 : 42;
      for (const k of ["muscle", "brains", "wheels", "stealth"]) {
        assert.ok(g.stats[k] >= 1 && g.stats[k] <= statCap, `${r.id}/${g.id} ${k}=${g.stats[k]} > ${statCap}`);
      }
    }
  }
});

test("Rival Boss attack is blocked until 3 Low, 2 Mid, and 1 High tier defeats are recorded", () => {
  const p = makePlayer();
  const rid = "nima";

  const blocked0 = E.executeAction(p, "hit_rival", { rival: rid, generalId: `${rid}_boss`, isBossTarget: true }, NOW);
  assert.equal(blocked0.ok, false);
  assert.match(String(blocked0.error), /Boss locked/i);
  assert.equal(E.getRivalStrikeStatus(p, rid, NOW).usedStrikes, 0, "blocked boss click must not spend strike");

  for (let i = 0; i < 3; i += 1) {
    const res = E.executeAction(p, "hit_rival", { rival: rid, generalId: `${rid}_t1_0` }, NOW + i * 2);
    assert.equal(res.ok, true, res.error);
    assert.equal(res.result.tierBucket, "low");
  }
  p.rival_cd[rid] = 0;
  p.rival_hits_used[rid] = 0;

  const blockedAfterLow = E.executeAction(p, "hit_rival", { rival: rid, generalId: `${rid}_boss` }, NOW + 10);
  assert.equal(blockedAfterLow.ok, false);
  assert.match(String(blockedAfterLow.error), /2 Mid/i);

  for (let i = 0; i < 2; i += 1) {
    const res = E.executeAction(p, "hit_rival", { rival: rid, generalId: `${rid}_t4_0` }, NOW + 20 + i * 2);
    assert.equal(res.ok, true, res.error);
    assert.equal(res.result.tierBucket, "mid");
  }

  const blockedAfterMid = E.executeAction(p, "hit_rival", { rival: rid, generalId: `${rid}_boss` }, NOW + 30);
  assert.equal(blockedAfterMid.ok, false);
  assert.match(String(blockedAfterMid.error), /1 High/i);

  const highRes = E.executeAction(p, "hit_rival", { rival: rid, generalId: `${rid}_t6_0` }, NOW + 40);
  assert.equal(highRes.ok, true, highRes.error);
  assert.equal(highRes.result.tierBucket, "high");
  assert.equal(highRes.result.bossUnlockProgress.bossUnlocked, true);

  p.rival_cd[rid] = 0;
  p.rival_hits_used[rid] = 0;

  const otherBlocked = E.executeAction(p, "hit_rival", { rival: "kpakpa", generalId: "kpakpa_boss" }, NOW + 50);
  assert.equal(otherBlocked.ok, false, "boss unlock must be per-rival");

  const bossRes = E.executeAction(p, "hit_rival", { rival: rid, generalId: `${rid}_boss`, isBossTarget: true }, NOW + 60);
  assert.equal(bossRes.ok, true, bossRes.error);
  assert.equal(bossRes.result.won, true);
});

test("Incoming raids scale unit tier by grudge: mostly Low, rare Mid, High when grudge is full", () => {
  assert.equal(E.selectRaidTierBucket(0, 0.99), "low");
  assert.equal(E.selectRaidTierBucket(0, 0.01), "mid");
  assert.equal(E.selectRaidTierBucket(49, 0.99), "low");
  assert.equal(E.selectRaidTierBucket(50, 0.15), "mid");
  assert.equal(E.selectRaidTierBucket(50, 0.99), "low");
  assert.equal(E.selectRaidTierBucket(99, 0.3), "mid");
  assert.equal(E.selectRaidTierBucket(99, 0.99), "low");
  assert.equal(E.selectRaidTierBucket(100, 0.99), "high");
  assert.equal(E.selectRaidTierBucket(100, 0.0), "high");

  const p = makePlayer();
  const lowUnit = E.pickRivalRaidUnit(p, "kpakpa", 10, { rngRoll: 0.9 });
  assert.equal(lowUnit.tierBucket, "low");
  assert.ok(lowUnit.rankNumber >= 1 && lowUnit.rankNumber <= 3);

  const midUnit = E.pickRivalRaidUnit(p, "kpakpa", 80, { rngRoll: 0.05 });
  assert.equal(midUnit.tierBucket, "mid");
  assert.ok(midUnit.rankNumber >= 4 && midUnit.rankNumber <= 5);

  const highUnit = E.pickRivalRaidUnit(p, "kpakpa", 100, { rngRoll: 0.5 });
  assert.equal(highUnit.tierBucket, "high");
  assert.ok(highUnit.rankNumber >= 6 && highUnit.rankNumber <= 7);
});
