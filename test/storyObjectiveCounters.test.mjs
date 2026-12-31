import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const ENGINE_OUT = path.join(ROOT, "test", ".build", "engine-story-counters.mjs");
const OBJ_OUT = path.join(ROOT, "test", ".build", "story-objectives-counters.mjs");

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
    "src/store/slices/storyChapterObjectives.ts",
    "--bundle",
    "--platform=node",
    "--format=esm",
    `--outfile=${OBJ_OUT}`,
    "--packages=external",
    '--define:import.meta.env={"BASE_URL":"/"}',
    "--log-level=warning",
  ],
  { cwd: ROOT, stdio: "inherit" }
);

const E = await import(`${ENGINE_OUT}?t=${Date.now()}`);
const O = await import(`${OBJ_OUT}?t=${Date.now()}`);
const NOW = 1_770_000_000;

function makePlayer() {
  const p = E.createPlayer("Boss Farm Test", "mid");
  p.dirty = "500000";
  p.clean = "500000";
  p.shield_until = NOW + 86400;
  return p;
}

test("Turf 02 grow_plant and smuggle_stash objectives complete via single harvest, harvest-all, and farm_sell", () => {
  const p = makePlayer();
  const baseSnap = { farmHarvestedBy: {}, smuggledByItem: {}, smuggledUnits: 0 };

  const before = O.buildChapterFiveObjectives("ch2", 2, p, () => baseSnap);
  assert.equal(before[0].done, false);
  assert.equal(before[0].label, "Grow & Harvest Kumasi Wee");

  p.farm.plots = [{ idx: 0, strain: "wee", planted: NOW - 600, start: NOW - 600, end: NOW - 10, yield: 6 }];
  const harvestOne = E.executeAction(p, "farm_harvest", { plot: 0 }, NOW);
  assert.equal(harvestOne.ok, true, harvestOne.error);
  assert.equal(p.farm_harvested_by.wee, 6);
  assert.equal(p.farm_harvest_count, 1);

  const afterHarvest = O.buildChapterFiveObjectives("ch2", 2, p, () => baseSnap);
  assert.equal(afterHarvest[0].done, true);
  assert.equal(afterHarvest[0].currentText, "1");

  p.farm.plots = [{ idx: 0, strain: "wee", planted: NOW - 600, start: NOW - 600, end: NOW - 10, yield: 4 }];
  const harvestAll = E.executeAction(p, "farm_harvest", { plot: "all" }, NOW + 1);
  assert.equal(harvestAll.ok, true, harvestAll.error);
  assert.equal(p.farm_harvested_by.wee, 10);

  const bustedSell = E.executeAction(p, "farm_sell", { strain: "wee", amount: 2, smuggled: true, forfeited: true, heatLevel: 2 }, NOW + 2);
  assert.equal(bustedSell.ok, true, bustedSell.error);
  assert.equal(Number(p.smuggled_by_item?.wee || 0), 0);
  assert.equal(Number(p.smuggled_units_total || 0), 0);

  const smuggle = E.executeAction(p, "farm_sell", { strain: "wee", amount: 3, smuggled: true, heatLevel: 1 }, NOW + 3);
  assert.equal(smuggle.ok, true, smuggle.error);
  assert.equal(p.smuggled_by_item.wee, 3);
  assert.equal(p.smuggled_units_total, 3);

  const afterSmuggle = O.buildChapterFiveObjectives("ch2", 2, p, () => baseSnap);
  assert.equal(afterSmuggle[1].done, true);
  assert.equal(afterSmuggle[1].currentText, "3");
});

test("mining, methlab, and rival raid story objective counters update properly", () => {
  const p = makePlayer();

  p.mining.rigs = [{ idx: 0, mineralId: "iron", start: NOW - 600, end: NOW - 10, yield: 5 }];
  assert.equal(E.executeAction(p, "mining_claim", { rigIdx: 0 }, NOW).ok, true);
  assert.equal(p.mining_claimed_by.iron, 5);
  assert.equal(E.executeAction(p, "mining_sell", { mineralId: "iron", amount: 2, heatLevel: 1 }, NOW + 1).ok, true);
  assert.equal(p.smuggled_by_item.iron, 2);

  p.methlab.benches = [{ idx: 0, productId: "pseudo", start: NOW - 600, end: NOW - 10, yield: 4 }];
  assert.equal(E.executeAction(p, "methlab_claim", { benchIdx: 0 }, NOW + 2).ok, true);
  assert.equal(p.methlab_claimed_by.pseudo, 4);
  assert.equal(E.executeAction(p, "methlab_sell", { productId: "pseudo", amount: 2, heatLevel: 1 }, NOW + 3).ok, true);
  assert.equal(p.smuggled_by_item.pseudo, 2);

  assert.equal(p.smuggled_units_total, 4);

  assert.equal(E.executeAction(p, "hit_rival", { rival: "lions" }, NOW + 4).ok, true);
  assert.equal(p.rival_raids_by.lions, 1);

  const sanitized = E.sanitizePlayer(p);
  assert.equal(sanitized.mining_claimed_by.iron, 5);
  assert.equal(sanitized.methlab_claimed_by.pseudo, 4);
  assert.equal(sanitized.smuggled_units_total, 4);
  assert.equal(sanitized.rival_raids_by.lions, 1);
});
