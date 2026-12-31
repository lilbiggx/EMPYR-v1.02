import test from "node:test";
import assert from "node:assert/strict";
import * as E from "./.build/engine.mjs";

const { DATA } = E;
const NOW = 1_760_000_000;

function makeLabPlayer() {
  const p = E.createPlayer("u_lab", "Lab Chemist", "dockside", "mid");
  p.clean = "5000000";
  p.dirty = "5000000";
  p.level = 12;
  p.last_seen = NOW;
  p.shield_until = NOW + 86400;
  p.lie_low_until = NOW + 86400;
  p.last_raid_at = NOW + 86400;
  p.next_rival_attack_at = NOW + 86400;
  p.area_don = null;
  p.area_don_cooldown_until = NOW + 86400;
  p.methlab = { benches: [{ productId: null, start: 0, end: 0, yield: 0 }], stash: {}, up: {} };
  p.farm = { ...(p.farm || {}), stash: {} };
  return p;
}

test("METHLAB_PRODUCTS exposes 8 weed-combination tiers preserving legacy IDs with steep high-tier value", () => {
  assert.equal(DATA.METHLAB_PRODUCTS.length, 8);
  for (const legacyId of ["pseudo", "blue_crystal", "p2p_meth", "pure_glass"]) {
    assert.ok(DATA.METHLAB_MAP[legacyId], `Legacy product ${legacyId} must remain defined`);
  }

  const contrabandIds = new Set(
    DATA.STRAINS.filter((s) => s.category !== "herb").map((s) => s.id)
  );
  const herbIds = new Set(
    DATA.STRAINS.filter((s) => s.category === "herb").map((s) => s.id)
  );

  for (let i = 0; i < DATA.METHLAB_PRODUCTS.length; i++) {
    const prod = DATA.METHLAB_PRODUCTS[i];
    const keys = Object.keys(prod.ingredients || {});
    assert.ok(keys.length >= 1, `${prod.id} must require at least one farm weed crop`);
    for (const k of keys) {
      assert.ok(contrabandIds.has(k), `${prod.id} ingredient ${k} must be a contraband farm crop`);
      assert.equal(herbIds.has(k), false, `${prod.id} must not require medicinal herb ${k}`);
    }
    if (i > 0) {
      const prev = DATA.METHLAB_PRODUCTS[i - 1];
      assert.ok(prod.costDirty > prev.costDirty, `${prod.id} precursor cost must exceed ${prev.id}`);
      assert.ok(prod.sellPriceClean > prev.sellPriceClean, `${prod.id} unit payout must exceed ${prev.id}`);
    }
  }

  const apex = DATA.METHLAB_MAP.sovereign_black_ice;
  assert.ok(apex);
  assert.equal(apex.tier, 5);
  assert.ok(apex.costDirty >= 100000, "Apex meth tier must be very expensive to start");
  assert.ok(apex.sellPriceClean >= 250000, "Apex meth tier must command massive unit value");
  assert.equal(Object.keys(apex.ingredients).length, 5, "Apex blend combines 5 distinct farm crops");
});

test("methlab_start rejects atomically when farm weed crops are missing without deducting cash or herbs", () => {
  const p = makeLabPlayer();
  p.farm.stash = { herb_ginger: 10, herb_moringa: 10, wee: 2 };
  const dirtyBefore = p.dirty;

  const supply = E.getAvailableFarmWeed(p);
  assert.equal(supply.total, 2, "Medicinal herbs must never count toward meth lab weed supply");
  assert.equal(supply.byCrop.wee, 2);

  const res = E.executeAction(p, "methlab_start", { benchIdx: 0, productId: "pseudo" }, NOW + 1);
  assert.equal(res.ok, false);
  assert.match(res.error || "", /Kumasi Wee/);
  assert.equal(p.dirty, dirtyBefore, "Failed meth cook must not deduct dirty cash");
  assert.equal(p.farm.stash.wee, 2, "Failed meth cook must not partially deduct weed");
  assert.equal(p.farm.stash.herb_ginger, 10, "Medicinal herbs must remain untouched");
  assert.equal(p.methlab.benches[0].productId, null);
});

test("methlab_start aggregates and consumes multi-crop combinations across primary and secondary farm stashes", () => {
  const p = makeLabPlayer();
  p.farm.stash = { kush: 2, miraa: 1, herb_prekese: 5 };
  p.facility_sites = {
    farm: {
      secondary_farm: {
        plots: [],
        stash: { kush: 2, miraa: 3 },
        up: {},
      },
    },
  };

  const supplyBefore = E.getAvailableFarmWeed(p);
  assert.equal(supplyBefore.byCrop.kush, 4);
  assert.equal(supplyBefore.byCrop.miraa, 4);

  const startRes = E.executeAction(p, "methlab_start", { benchIdx: 0, productId: "blue_crystal" }, NOW + 2);
  assert.equal(startRes.ok, true, startRes.error);
  assert.deepEqual(startRes.result.consumedCrops, { kush: 3, miraa: 2 });

  assert.equal(p.farm.stash.kush, 0);
  assert.equal(p.facility_sites.farm.secondary_farm.stash.kush, 1);
  assert.equal(p.farm.stash.miraa, 0);
  assert.equal(p.facility_sites.farm.secondary_farm.stash.miraa, 2);
  assert.equal(p.farm.stash.herb_prekese, 5);
  assert.equal(BigInt(p.dirty), BigInt(5000000 - DATA.METHLAB_MAP.blue_crystal.costDirty));
});

test("Apex 5-crop Ashanti Sovereign Diamond Ice cooks, claims, and smuggles cleanly on both lab sites", () => {
  const p = makeLabPlayer();
  p.farm.stash = { kush: 6, shrooms: 4, lotus: 4, poppy: 4, coca: 6 };

  const maxBatches = E.maxMethBatchesFromWeed(E.getAvailableFarmWeed(p), DATA.METHLAB_MAP.sovereign_black_ice);
  assert.equal(maxBatches, 2);

  const specs = E.getMethSynthesisProducts(p, 0, 1);
  const apexSpec = specs.find((s) => s.id === "sovereign_black_ice");
  assert.ok(apexSpec);
  assert.equal(apexSpec.canCraft, true);
  assert.equal(apexSpec.badgeText, "T5");
  assert.equal(apexSpec.ingredientChecks.every((c) => c.ok), true);

  const startWorld = E.executeAction(p, "methlab_start", { benchIdx: 0, productId: "sovereign_black_ice" }, NOW + 10);
  assert.equal(startWorld.ok, true, startWorld.error);
  assert.equal(p.farm.stash.kush, 3);
  assert.equal(p.farm.stash.coca, 3);

  const endTs = p.methlab.benches[0].end;
  const claimRes = E.executeAction(p, "methlab_claim", { benchIdx: 0 }, endTs + 5);
  assert.equal(claimRes.ok, true, claimRes.error);
  const qty = Number(p.methlab.stash.sovereign_black_ice || 0);
  assert.ok(qty >= 3 && qty <= 5);

  const dirtyBeforeSell = BigInt(p.dirty);
  const sellRes = E.executeAction(p, "methlab_sell", { productId: "sovereign_black_ice", amount: qty, heatLevel: 2 }, endTs + 10);
  assert.equal(sellRes.ok, true, sellRes.error);
  assert.equal(sellRes.result.payout, qty * DATA.METHLAB_MAP.sovereign_black_ice.sellPriceClean);
  assert.equal(BigInt(p.dirty) - dirtyBeforeSell, BigInt(sellRes.result.payout));

  const buyHqBench = E.executeAction(p, "methlab_buy_bench", { siteKey: "hq_syndicate_lab" }, endTs + 12);
  assert.equal(buyHqBench.ok, true, buyHqBench.error);
  const startHq = E.executeAction(p, "methlab_start", { benchIdx: 0, productId: "sovereign_black_ice", siteKey: "hq_syndicate_lab" }, endTs + 13);
  assert.equal(startHq.ok, true, startHq.error);
  assert.equal(p.farm.stash.kush, 0);
  assert.equal(p.farm.stash.coca, 0);

  const specsAfter = E.getMethSynthesisProducts(p, 0, 1);
  assert.equal(specsAfter.find((s) => s.id === "sovereign_black_ice")?.canCraft, false);
});
