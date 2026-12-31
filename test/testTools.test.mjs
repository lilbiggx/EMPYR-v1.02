// Automated unit tests for Test Tools operations, WorldSim test actions, cooldowns & value overrides. Run: npm test
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildSync } from "esbuild";
import * as E from "./.build/engine.mjs";

const outDir = path.resolve("test/.build/tt");
buildSync({
  entryPoints: [
    path.resolve("src/engine/testTools.ts"),
    path.resolve("src/lib/valueOverrides.ts"),
  ],
  bundle: true,
  platform: "node",
  format: "esm",
  outdir: outDir,
  define: { __GE_TEST_TOOLS__: "true" },
  logLevel: "warning",
});

const { runTestTool, TEST_OPS } = await import(
  pathToFileURL(path.join(outDir, "engine/testTools.js")).href
);
const { ORIGINAL_DEFAULTS, buildOverridesExportPayload } = await import(
  pathToFileURL(path.join(outDir, "lib/valueOverrides.js")).href
);

const NOW = 1_800_000_000;

function makePlayer() {
  const p = E.createPlayer("tt_u1", "Accra Boss", "dockside", "mid");
  p.level = 15;
  p.clean = "500000";
  p.dirty = "500000";
  p.worldSim = E.createInitialWorldSim(p, NOW);
  E.executeAction(p, "tick", {}, NOW);
  return p;
}

function assertLedgerReconciles(p) {
  const st = p.cash_statement || [];
  const latest = st[0];
  if (latest) {
    assert.equal(String(latest.balance_dirty), String(p.dirty), "Latest statement dirty matches wallet");
    assert.equal(String(latest.balance_clean), String(p.clean), "Latest statement clean matches wallet");
  }
  for (const cur of ["dirty", "clean"]) {
    const sum = st
      .filter((t) => t.currency === cur)
      .reduce((a, t) => a + (t.type === "inflow" ? t.amount : -t.amount), 0);
    const daily = Object.values(p.cash_daily || {}).reduce(
      (a, byCat) =>
        a +
        Object.values(byCat).reduce(
          (b, v) => b + (cur === "dirty" ? v.din - v.dout : v.cin - v.cout),
          0
        ),
      0
    );
    assert.equal(daily, sum, `${cur} cash_daily net equals statement sum`);
  }
}

test("TEST_OPS includes worldsim and worldsim sub-actions mutate WorldSim accurately", () => {
  assert.ok(TEST_OPS.includes("worldsim"));
  const p = makePlayer();

  // 1. set_district (controller, loyalty, heat -> lockdown -> clear, heatSink)
  runTestTool(
    p,
    "worldsim",
    { action: "set_district", districtId: "osu", controllerId: "player", loyalty: 75, heat: 90 },
    NOW + 1
  );
  assert.equal(p.worldSim.districts.osu.controllerId, "player");
  assert.equal(p.worldSim.districts.osu.loyalty, 75);
  assert.equal(p.worldSim.districts.osu.isLockdown, true);

  runTestTool(
    p,
    "worldsim",
    { action: "set_district", districtId: "osu", heat: 20, heatSinkSec: 180 },
    NOW + 2
  );
  assert.equal(p.worldSim.districts.osu.isLockdown, false);
  assert.equal(p.worldSim.districts.osu.heatSinkUntil, NOW + 2 + 180);

  // 2. set_era switches era and adds Yam Phone dispatch
  const eraRes = runTestTool(
    p,
    "worldsim",
    { action: "set_era", eraId: "ELECTION_CRACKDOWN" },
    NOW + 3
  );
  assert.equal(eraRes.era.eraId, "ELECTION_CRACKDOWN");
  assert.equal(p.worldSim.era.eraId, "ELECTION_CRACKDOWN");
  assert.match(p.worldSim.yamMessages[0].title, /ELECTION CRACKDOWN/i);

  // 3. spawn_plot + clear_plots
  const plotRes = runTestTool(
    p,
    "worldsim",
    { action: "spawn_plot", donId: "don_kaneshie", districtId: "makola", type: "SNITCH_LEAK", seconds: 45 },
    NOW + 4
  );
  assert.equal(plotRes.plot.type, "SNITCH_LEAK");
  assert.equal(plotRes.plot.targetDistrictId, "makola");
  assert.equal(p.worldSim.activePlots.length, 1);

  runTestTool(p, "worldsim", { action: "clear_plots" }, NOW + 5);
  assert.equal(p.worldSim.activePlots.length, 0);

  // 4. power_vacuum fractures unassimilated districts
  p.worldSim.districts.east_legon.controllerId = "don_osu";
  const vacRes = runTestTool(p, "worldsim", { action: "power_vacuum", donId: "don_osu" }, NOW + 6);
  assert.ok(vacRes.fractured.includes("east_legon"));
  assert.equal(p.worldSim.rivalDons.don_osu.defeated, true);
  assert.equal(p.worldSim.districts.east_legon.controllerId, "neutral");

  // 5. yam_message custom dispatch
  const yamRes = runTestTool(
    p,
    "worldsim",
    { action: "yam_message", title: "YAM PING", body: "Test dispatch", actionable: true },
    NOW + 7
  );
  assert.equal(yamRes.message.title, "YAM PING");

  // 6. step_ticks runs macro ticks cleanly and keeps cash ledger reconciled
  const stepRes = runTestTool(p, "worldsim", { action: "step_ticks", ticks: 20, dtSec: 1 }, NOW + 8);
  assert.equal(stepRes.ticks, 20);
  assertLedgerReconciles(p);
});

test("Cooldown tool handles smuggling routes and 3D pedestrian intel cooldowns", () => {
  const p = makePlayer();

  // Set per-route smuggling cooldown
  const firstRoute = E.DATA.TRAFFICKING_ROUTES[0].id;
  runTestTool(p, "cooldown", { kind: "smuggling", key: firstRoute, seconds: 600 }, NOW + 1);
  assert.equal(p.cooldowns.smuggling_by[firstRoute], NOW + 601);

  // Clear per-route smuggling cooldown
  runTestTool(p, "cooldown", { kind: "smuggling", key: firstRoute, seconds: 0 }, NOW + 2);
  assert.equal(p.cooldowns.smuggling_by[firstRoute], undefined);

  // Set & clear ped_intel cooldown
  runTestTool(p, "cooldown", { kind: "ped_intel", seconds: 20 }, NOW + 3);
  assert.equal(p.cooldowns.ped_intel_until, NOW + 23);

  // Clear all resets both smuggling_by and ped_intel_until
  runTestTool(p, "cooldown", { kind: "smuggling", seconds: 300 }, NOW + 4);
  runTestTool(p, "cooldown", { kind: "all" }, NOW + 5);
  assert.deepEqual(p.cooldowns.smuggling_by, {});
  assert.equal(p.cooldowns.ped_intel_until, 0);
});

test("collect_all_plots, area_don_reset, and trigger_news work and keep ledger balanced", () => {
  const p = makePlayer();
  runTestTool(p, "hustle", { id: "okada", lvl: 3 }, NOW);
  p.player_plots[0].ts = NOW - 120;
  p.hustles.okada.ts = NOW - 120;

  const col = runTestTool(p, "collect_all_plots", {}, NOW + 1);
  assert.ok(Number(col.collected) > 0, "Collected accrued dirty cash from plots");
  assertLedgerReconciles(p);

  p.area_don_cooldown_until = NOW + 1000;
  runTestTool(p, "area_don_reset", {}, NOW + 2);
  assert.equal(p.area_don_cooldown_until, 0);

  const news = runTestTool(p, "trigger_news", {}, NOW + 3);
  assert.match(news.msg, /BREAKING HOOD NEWS/);
});

test("ORIGINAL_DEFAULTS fields and buildOverridesExportPayload align with TestToolsPanel OverridesTab", () => {
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.general.rush_hustle_fee));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.general.crew_hire_base));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.general.plasma_boost_cost));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.facilities[0].base_cost_dirty));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.boutique_catalog[0].price));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.strains[0].price));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.craftable_weapons[0].dur));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.robberies[0].reward));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.assassin_contracts[0].cost_dirty));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.music_tracks[0].payout));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.music_tracks[0].dur));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.heists[0].reward));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.luxury_tiers[1]));
  assert.ok(Number.isFinite(ORIGINAL_DEFAULTS.luxury_tiers[7]));

  const payload = buildOverridesExportPayload({ rush_hustle_fee: 2500 }, true);
  assert.equal(payload.active, true);
  assert.equal(payload.total_changes, 1);
  assert.equal(payload.changed_values[0].key, "rush_hustle_fee");
});

test("Debug panel state health checks detect anomalies and telemetry ring buffer tracks actions & errors", () => {
  const p = makePlayer();
  const d = E.calcDerived(p, NOW);
  const cleanReport = E.runStateHealthChecks(p, d, NOW);
  assert.equal(cleanReport.failCount, 0);
  assert.equal(cleanReport.ledger.ok, true);

  p.front_assign = { chop_bar: "ghost_missing_crew_id" };
  p.enemy_hp = { rival_1: -10, rival_dead: 0 };
  const dirtyReport = E.runStateHealthChecks(p, d, NOW);
  assert.ok(dirtyReport.warnCount >= 1);
  assert.ok(dirtyReport.failCount >= 1);
  assert.equal(dirtyReport.checks.find((c) => c.id === "crew_refs")?.status, "warn");
  assert.equal(dirtyReport.checks.find((c) => c.id === "enemy_hp")?.status, "fail");

  E.clearDebugActions();
  E.clearDebugErrors();
  E.recordDebugAction({ action: "tap", ok: true, durationMs: 1.45, payload: { x: 1 } });
  E.recordDebugAction({ action: "hit_rival", ok: false, durationMs: 2.3, error: "Cooldown" });
  E.recordDebugError({ source: "manual", message: "Test failure" });

  const acts = E.getDebugActions();
  const errs = E.getDebugErrors();
  assert.equal(acts.length, 2);
  assert.equal(acts[0].action, "hit_rival");
  assert.equal(acts[0].ok, false);
  assert.equal(errs.length, 1);
  assert.equal(errs[0].message, "Test failure");
});

test("finish_timers completes X-Studio stages, jollof_brews, plot builds, and facility sites", () => {
  const p = makePlayer();
  p.side_businesses = {
    xstudio: { stages: [{ filmId: "f1", start: NOW, end: NOW + 600 }], up: {} },
    church: { sanctuaries: [{ serviceId: "s1", start: NOW, end: NOW + 600 }], up: {} },
  };
  p.jollof_brews = [{ slot: 0, tonicId: "jollof_herb_tonic", started: NOW, end: NOW + 180, qty: 1 }];
  p.hq_forge_slots = [{ slot: 0, upgradeId: "forge_steel_barrel", started: NOW, end: NOW + 180, qty: 1 }];
  p.player_plots[0].building = { hid: "okada", end: NOW + 120 };
  p.facility_sites = {
    methlab: { hq_syndicate_lab: { benches: [{ productId: "crystal", start: NOW, end: NOW + 300, yield: 1 }], stash: {}, up: {} } },
    workshop: { strap_forge: { benches: [{ weaponId: "machete", start: NOW, end: NOW + 300, yield: 1 }], stash: {}, up: {} } },
  };

  runTestTool(p, "finish_timers", {}, NOW);
  assert.equal(p.side_businesses.xstudio.stages[0].end, NOW - 1);
  assert.equal(p.side_businesses.church.sanctuaries[0].end, NOW - 1);
  assert.equal(p.jollof_brews[0].end, NOW - 1);
  assert.equal(p.hq_forge_slots[0].end, NOW - 1);
  assert.equal(p.player_plots[0].building.end, NOW - 1);
  assert.equal(p.facility_sites.methlab.hq_syndicate_lab.benches[0].end, NOW - 1);
  assert.equal(p.facility_sites.workshop.strap_forge.benches[0].end, NOW - 1);
});

test("heist_repeat, reset_heist_limit, and land cleanup keep state and ledger consistent", () => {
  const p = makePlayer();
  const hid = E.DATA.HEISTS[0].id;
  const rep = runTestTool(p, "heist_repeat", { heistId: hid, count: 1 }, NOW);
  assert.equal(rep.runsToday, 1);
  assert.equal(rep.durMult, 1.5);
  assert.equal(rep.heatMult, 2);

  runTestTool(p, "reset_heist_limit", {}, NOW + 1);
  assert.deepEqual(p.heist_daily_runs.counts, {});
  assert.equal(p.heist_day.count, 0);

  p.player_plots[0].isUnlocked = true;
  p.player_plots[0].frontID = "chopbar";
  p.fronts = { chopbar: 2 };
  p.front_assign = { chopbar: "c1" };
  p.plot_hustle_managers = { [p.player_plots[0].plotID]: ["c1"] };
  runTestTool(p, "land", { idx: 0, action: "clear" }, NOW + 2);
  assert.equal(p.player_plots[0].frontID, null);
  assert.equal(p.fronts.chopbar, undefined);
  assert.equal(p.front_assign.chopbar, undefined);
  assert.equal(p.plot_hustle_managers[p.player_plots[0].plotID], undefined);

  assertLedgerReconciles(p);
});

test("crew_xp, crew_perk, combat_xp (street vs Dojo 0 XP), site_facility, side_biz, world_atmo, heat_log, and repair_save work", () => {
  const p = makePlayer();
  if (!p.crew.length) {
    runTestTool(p, "add_crew", { count: 1, lvl: 1, arch: "enforcer" }, NOW);
  }
  const c = p.crew[0];
  c.lvl = 1;
  c.xp = 0;

  const dojoRes = runTestTool(p, "combat_xp", { cid: c.id, won: true, enemyPower: 250, roundsPlayed: 4, isDojo: true }, NOW + 1);
  assert.equal(dojoRes.xpGained, 0);
  assert.equal(c.xp, 0);

  const fightRes = runTestTool(p, "combat_xp", { cid: c.id, won: true, enemyPower: 250, roundsPlayed: 4, isDojo: false }, NOW + 2);
  assert.ok(fightRes.xpGained > 0);
  assert.ok(c.lvl >= 2);

  const perkRes = runTestTool(p, "crew_perk", { cid: c.id, unlock_all: true }, NOW + 3);
  assert.equal(perkRes.perks.length, 3);

  const labRes = runTestTool(p, "site_facility", { kind: "methlab", siteKey: "hq_syndicate_lab", action: "add_bench" }, NOW + 4);
  assert.equal(labRes.maxBenches, 4);
  assert.equal(labRes.benches, 1);

  const strapRes = runTestTool(p, "site_facility", { kind: "workshop", siteKey: "strap_forge", action: "add_bench" }, NOW + 5);
  assert.equal(strapRes.maxBenches, 1);
  assert.equal(strapRes.benches, 1);

  runTestTool(p, "side_biz", { bizKey: "burner_den", action: "upgrade_max" }, NOW + 6);
  assert.equal(p.side_businesses.burner_den.up.vpn_uplink, 5);

  const atmo = runTestTool(p, "world_atmo", { hour: 23, weather: "fog" }, NOW + 7);
  assert.equal(atmo.phase, "night");
  assert.equal(atmo.weather, "fog");
  assert.equal(atmo.heistOddsDeltaPct, 8);

  const heatRes = runTestTool(p, "heat_log", { action: "seed", delta: 20, charge: "Audit Test Spike" }, NOW + 8);
  assert.ok(heatRes.count >= 1);
  assert.equal(heatRes.latest.charge, "Audit Test Spike");

  const repRes = runTestTool(p, "repair_save", {}, NOW + 9);
  assert.equal(typeof repRes.repairedCount, "number");
  assertLedgerReconciles(p);
});


