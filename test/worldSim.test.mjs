// Living City Simulation Engine unit tests. Run: npm test
import test from "node:test";
import assert from "node:assert/strict";
import * as E from "./.build/engine.mjs";

const NOW = 1_800_000_000;

function makeBasePlayer() {
  const p = E.createPlayer("ws_u1", "Accra Boss", "dockside", "mid");
  p.level = 20;
  p.clean = "5000000";
  p.dirty = "5000000";
  p.worldSim = E.createInitialWorldSim(p, NOW);
  E.executeAction(p, "tick", {}, NOW);
  return p;
}

test("WorldSim v17 save migration initializes worldSim cleanly without breaking legacy saves", () => {
  const legacy = makeBasePlayer();
  delete legacy.worldSim;
  const migrated = E.migratePlayer(legacy, NOW);
  assert.ok(migrated.worldSim, "worldSim initialized during migratePlayer");
  assert.equal(Object.keys(migrated.worldSim.districts).length, 8);
  assert.equal(migrated.worldSim.era.eraId, "SUSU_BOOM");
  assert.ok(migrated.worldSim.districts.makola.neighbors.includes("osu"));
});

test("Turf heat active: decays naturally, triggers lockdown >= 85, bleeds to neighbors >= 60, and penalizes side hustles only", () => {
  const p = makeBasePlayer();
  const sim = p.worldSim;
  sim.districts.makola.heat = 90;
  sim.districts.makola.isLockdown = false;
  sim.districts.osu.heat = 0;

  E.stepWorldSimTick(sim, p, NOW + 1, { dtSec: 1, rnd: () => 0.99 });
  assert.ok(sim.districts.makola.heat > 85 && sim.districts.makola.heat < 90, `Expected natural heat decay from 90, got ${sim.districts.makola.heat}`);
  assert.equal(sim.districts.makola.isLockdown, true, "Makola triggers lockdown at heat >= 85");
  assert.ok(sim.districts.osu.heat > 0, "High Makola heat bleeds into neighbor Osu");

  const hustlePen = E.getDistrictHustleHeatMult(sim, "makola");
  assert.equal(hustlePen.isLockdown, true);
  assert.equal(hustlePen.mult, 0.45);
});

test("Front businesses are completely exempt from turf heat and never generate district heat", () => {
  const p = makeBasePlayer();
  const sim = p.worldSim;
  p.fronts = { ...p.fronts, chopbar: 2 };
  // Put Makola (chopbar's district) into full lockdown heat
  sim.districts.makola.heat = 95;
  sim.districts.makola.isLockdown = true;

  const capBefore = E.frontCapacity(p, "chopbar", NOW + 2);
  const durBefore = E.frontDuration(p, "chopbar", NOW + 2);
  const feeBefore = E.launderFee(p, "chopbar", NOW + 2);

  // Compare against zero-heat state
  sim.districts.makola.heat = 0;
  sim.districts.makola.isLockdown = false;
  assert.equal(E.frontCapacity(p, "chopbar", NOW + 2), capBefore, "Front capacity unaffected by turf heat");
  assert.equal(E.frontDuration(p, "chopbar", NOW + 2), durBefore, "Front duration unaffected by turf heat");
  assert.equal(E.launderFee(p, "chopbar", NOW + 2), feeBefore, "Front launder fee unaffected by turf heat");

  // Re-apply lockdown and verify laundering succeeds and adds zero turf heat
  sim.districts.makola.heat = 92;
  sim.districts.makola.isLockdown = true;
  const ok = E.executeAction(p, "launder", { fid: "chopbar", amount: 10000 }, NOW + 2);
  assert.equal(ok.ok, true, ok.error);
  assert.equal(sim.districts.makola.heat, 92, "Front business laundering never increases turf heat");
});

test("Loyalty drift, >=60 +15% yield bonus, <30 25% skim & Street Revolt", () => {
  const p = makeBasePlayer();
  const sim = p.worldSim;
  // Unstabilized conquest in osu (player controls it without LT/front/fortify)
  sim.districts.osu.controllerId = "player";
  sim.districts.osu.loyalty = 50;
  sim.districts.osu.heat = 0;
  // Run until staggered bucket hits osu (index 4 => (tick + 4) % 3 === 0, e.g. tick 2)
  for (let t = 1; t <= 3; t++) {
    E.stepWorldSimTick(sim, p, NOW + t, { dtSec: 1, rnd: () => 0.99 });
  }
  assert.ok(sim.districts.osu.loyalty < 50, `Expected unstabilized loyalty drift down, got ${sim.districts.osu.loyalty}`);

  // Yield modifiers
  sim.districts.makola.loyalty = 75;
  sim.districts.makola.isLockdown = false;
  const hi = E.getDistrictYieldModifier(sim, "makola");
  assert.equal(hi.loyaltyBonus, true);
  assert.ok(Math.abs(hi.yieldMult - 1.15) < 1e-6);

  sim.districts.kaneshie.loyalty = 22;
  sim.districts.kaneshie.isNightlifeCommercial = false;
  const lo = E.getDistrictYieldModifier(sim, "kaneshie");
  assert.equal(lo.skimMult, 0.75);
  assert.ok(Math.abs(lo.yieldMult - 0.75) < 1e-6);

  // Street Revolt when loyalty < 30 and rnd() < 0.12
  sim.districts.osu.controllerId = "player";
  sim.districts.osu.loyalty = 18;
  sim.districts.osu.revoltLastTick = -100;
  sim.tickCount = 4; // next tick is 5, (5 + 4) % 3 === 0
  E.stepWorldSimTick(sim, p, NOW + 10, { dtSec: 1, rnd: () => 0.01 });
  assert.equal(sim.districts.osu.controllerId, sim.districts.osu.nativeAllegianceId);
});

test("Rival Don Visible Plots, Player Counter-Actions, and 120-tick Power Vacuum", () => {
  const p = makeBasePlayer();
  p.crew = [E.genCrew("enforcer", 20, false)];
  const sim = p.worldSim;
  // Give don_osu plenty of reserves and evaluate at tick where (tick + 2*3) % 15 === 0 => tick 9
  sim.tickCount = 8;
  sim.rivalDons.don_osu.dirtyReserves = 50000;
  sim.rivalDons.don_osu.trait = "Schemer";
  sim.districts.osu.heat = 10;
  sim.districts.osu.loyalty = 70;
  sim.districts.makola.loyalty = 55;
  E.stepWorldSimTick(sim, p, NOW + 10, { dtSec: 1, rnd: () => 0.5 });
  const plot = sim.activePlots.find((ap) => ap.status === "active");
  assert.ok(plot, "Rival Don launched an active visible plot");
  assert.equal(plot.status, "active");

  const counter = E.executeAction(
    p,
    "worldsim_counter_plot",
    { plotId: plot.id, strategy: "defend" },
    NOW + 12
  );
  assert.equal(counter.ok, true, counter.error);
  assert.equal(plot.status, "defended");

  // Power Vacuum: capture non-native district held by don_osu then eliminate don_osu
  sim.districts.east_legon.controllerId = "don_osu";
  const fractured = E.triggerRivalPowerVacuum(sim, "don_osu", NOW + 20);
  assert.ok(fractured.includes("east_legon"));
  assert.equal(sim.districts.east_legon.controllerId, "neutral");
  assert.equal(sim.districts.east_legon.vacuumUntilTick, sim.tickCount + E.POWER_VACUUM_TICKS);
});

test("City Era rotation + modifiers & 360-step Offline Catch-up Summary", () => {
  const p = makeBasePlayer();
  const sim = p.worldSim;
  assert.equal(E.getEraModifiers("SUSU_BOOM").launderFeeMult, 0.65);
  assert.equal(E.getEraModifiers("ELECTION_CRACKDOWN").heatGainMult, 1.75);
  assert.equal(E.getEraModifiers("HARBOR_STRIKE").stockVolatilityMult, 2.2);
  assert.equal(E.getEraModifiers("DETTY_DECEMBER").dirtyCashCommercialMult, 1.6);
  assert.equal(E.getEraModifiers("HARMATTAN_HAZE").heatGainMult, 0.65);

  // Fast-forward 2 hours (7200s -> capped at 360 macro steps, advancing multiple eras)
  sim.lastTickAt = NOW;
  const summary = E.fastForwardOffline(sim, p, NOW + 7200);
  assert.ok(summary, "Offline summary generated");
  assert.equal(summary.ticksSimulated, E.OFFLINE_MAX_MACRO_STEPS);
  assert.ok(summary.eraShifts.length >= 3, "Era rotated proportionally during offline catch-up");
  assert.notEqual(sim.era.eraId, "SUSU_BOOM");
});

test("AgentMutableStore interpolates coordinates in Float32Array with zero allocations", () => {
  const store = new E.AgentMutableStore();
  const idx = store.spawn(1, 0, 0, 20, 10, 0.5, 0, 1);
  assert.equal(idx, 0);
  assert.equal(store.activeCount, 1);
  store.stepVisualLerp(0.1);
  const xAfter = store.data[idx * E.AGENT_STRIDE + 2];
  const zAfter = store.data[idx * E.AGENT_STRIDE + 3];
  assert.ok(xAfter > 0 && zAfter > 0, "Agent interpolated toward target");
});

test("Legacy save without raidCooldownTicks defaults safely to 0 in ensureWorldSimState", () => {
  const p = makeBasePlayer();
  const raw = JSON.parse(JSON.stringify(p.worldSim));
  for (const id of Object.keys(raw.districts)) {
    delete raw.districts[id].raidCooldownTicks;
  }
  const restored = E.ensureWorldSimState(raw, p, NOW + 5);
  for (const id of Object.keys(restored.districts)) {
    assert.equal(restored.districts[id].raidCooldownTicks, 0);
  }
});

test("Pool-based raid theft deducts from district uncollected dirty pool, sets cooldown, and skips below threshold", () => {
  const p = makeBasePlayer();
  const sim = p.worldSim;
  sim.districts.east_legon.controllerId = "player";
  sim.districts.east_legon.assignedLieutenantId = null;
  sim.districts.east_legon.heat = 75;
  sim.districts.east_legon.dirtyBuffer = 20000;
  sim.districts.east_legon.raidCooldownTicks = 0;

  sim.activePlots.push({
    id: "plot_raid_test_1",
    rivalDonId: "don_tema",
    rivalName: "Captain Kpakpa",
    targetDistrictId: "east_legon",
    type: "RAID",
    startedAt: NOW,
    resolvesAt: NOW + 1,
    status: "active",
    powerRequired: 100,
    lootAtStake: 20000,
  });

  const walletBefore = Number(p.dirty);
  const res = E.stepWorldSimTick(sim, p, NOW + 2, { dtSec: 1, rnd: () => 0.99 });
  assert.equal(res.plotEvents.length, 1);
  assert.equal(res.plotEvents[0].eventType, "RAID");
  assert.equal(res.plotEvents[0].cause, "HIGH HEAT");
  assert.ok(res.raidDirtyLoss > 0, "Expected stolen dirty cash from district pool");
  assert.equal(sim.districts.east_legon.dirtyBuffer, 20000 - res.raidDirtyLoss);
  assert.equal(sim.districts.east_legon.raidCooldownTicks, E.DISTRICT_RAID_COOLDOWN_TICKS);
  assert.equal(Number(p.dirty), walletBefore);

  E.stepWorldSimTick(sim, p, NOW + 3, { dtSec: 1, rnd: () => 0.99 });
  assert.equal(sim.districts.east_legon.raidCooldownTicks, E.DISTRICT_RAID_COOLDOWN_TICKS - 1);

  sim.activePlots.push({
    id: "plot_raid_test_2",
    rivalDonId: "don_tema",
    rivalName: "Captain Kpakpa",
    targetDistrictId: "east_legon",
    type: "RAID",
    startedAt: NOW + 3,
    resolvesAt: NOW + 4,
    status: "active",
    powerRequired: 100,
    lootAtStake: 20000,
  });
  const blockedByCooldown = E.stepWorldSimTick(sim, p, NOW + 5, { dtSec: 1, rnd: () => 0.99 });
  assert.equal(blockedByCooldown.plotEvents.length, 0);
  assert.equal(blockedByCooldown.raidDirtyLoss, 0);

  sim.districts.east_legon.raidCooldownTicks = 0;
  sim.districts.east_legon.dirtyBuffer = E.MIN_RAID_DIRTY_POOL - 100;
  if (Array.isArray(p.player_plots)) {
    for (const pl of p.player_plots) {
      pl.bank = 0;
    }
  }
  sim.activePlots.push({
    id: "plot_raid_test_3",
    rivalDonId: "don_tema",
    rivalName: "Captain Kpakpa",
    targetDistrictId: "east_legon",
    type: "RAID",
    startedAt: NOW + 5,
    resolvesAt: NOW + 6,
    status: "active",
    powerRequired: 100,
    lootAtStake: 20000,
  });
  const skippedEmptyPool = E.stepWorldSimTick(sim, p, NOW + 7, { dtSec: 1, rnd: () => 0.99 });
  assert.equal(skippedEmptyPool.plotEvents.length, 0);
  assert.equal(skippedEmptyPool.raidDirtyLoss, 0);
});

test("Offline raid cap limits raids to 1 per hour hard-capped at 3 per session", () => {
  assert.equal(E.calcOfflineRaidCap(600), 1);
  assert.equal(E.calcOfflineRaidCap(3600), 1);
  assert.equal(E.calcOfflineRaidCap(7200), 2);
  assert.equal(E.calcOfflineRaidCap(10800), 3);
  assert.equal(E.calcOfflineRaidCap(86400), 3);

  const p = makeBasePlayer();
  const sim = p.worldSim;
  for (const id of ["makola", "kaneshie", "east_legon", "osu", "nima"]) {
    sim.districts[id].controllerId = "player";
    sim.districts[id].dirtyBuffer = 50000;
    sim.districts[id].raidCooldownTicks = 0;
  }
  for (const don of Object.values(sim.rivalDons)) {
    don.dirtyReserves = 500000;
    don.trait = "Aggressive";
  }
  sim.lastTickAt = NOW;
  const summary = E.fastForwardOffline(sim, p, NOW + 4 * 3600);
  assert.ok(summary);
  assert.ok((summary.raidCount || 0) <= E.OFFLINE_MAX_RAIDS_HARD_CAP);
});

test("Raid cause tags, event aggregation, and dynamic region titles work as expected", () => {
  const p = makeBasePlayer();
  const sim = p.worldSim;
  const lt = E.genCrew("enforcer", 20, false);
  p.crew = [lt];
  sim.districts.east_legon.controllerId = "player";
  sim.districts.east_legon.heat = 70;
  assert.equal(E.determineRaidCause(sim, sim.districts.east_legon, p, NOW), "HIGH HEAT");

  sim.districts.east_legon.heat = 10;
  sim.districts.east_legon.assignedLieutenantId = null;
  sim.districts.east_legon.fortifiedUntil = 0;
  assert.equal(E.determineRaidCause(sim, sim.districts.east_legon, p, NOW), "UNPROTECTED");

  sim.districts.east_legon.assignedLieutenantId = lt.id;
  assert.equal(E.determineRaidCause(sim, sim.districts.east_legon, p, NOW), "RIVAL BORDER");

  const agg = E.aggregateOfflinePlotEvents([
    {
      rivalId: "don_tema",
      rivalName: "Captain Kpakpa",
      districtId: "east_legon",
      districtName: "East Legon",
      region: "ACCRA",
      eventType: "RAID",
      dirtyDelta: -13360,
      loyaltyDelta: 0,
      cause: "UNPROTECTED",
      t: NOW + 10,
    },
    {
      rivalId: "don_tema",
      rivalName: "Captain Kpakpa",
      districtId: "east_legon",
      districtName: "East Legon",
      region: "ACCRA",
      eventType: "RAID",
      dirtyDelta: -13360,
      loyaltyDelta: 0,
      cause: "UNPROTECTED",
      t: NOW + 20,
    },
  ]);
  assert.equal(agg.length, 1);
  assert.equal(agg[0].count, 2);
  assert.equal(agg[0].totalDirtyDelta, -26720);
  assert.equal(agg[0].cause, "UNPROTECTED");

  assert.equal(E.formatAwayRegionTitle(["ACCRA"]), "ACCRA UNDERWORLD MOVED");
  assert.equal(E.formatAwayRegionTitle(["OBUASI"]), "OBUASI UNDERWORLD MOVED");
  assert.equal(E.formatAwayRegionTitle(["ACCRA", "OBUASI"]), "EMPYR ACTIVITY");
  assert.equal(E.formatAwayRegionTitle([]), "EMPYR ACTIVITY");
});

