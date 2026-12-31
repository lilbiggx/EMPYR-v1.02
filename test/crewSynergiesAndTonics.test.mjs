import test from "node:test";
import assert from "node:assert/strict";
import * as E from "./.build/engine.mjs";

const NOW = 1_800_000_000;

function makeCrewMember(id, arch, overrides = {}) {
  const c = E.genCrew(arch, 12, false);
  c.id = id;
  c.arch = arch;
  c.assign = null;
  c.injury = null;
  c.injured_until = 0;
  c.morale = 90;
  c.merc = false;
  return Object.assign(c, overrides);
}

function makePlayer() {
  const p = E.createPlayer("u_syn_tonic", "SynergyBoss", "dockside", "mid");
  p.level = 15;
  p.clean = "500000";
  p.dirty = "500000";
  p.crew = [];
  p.farm = {
    stash: { wee: 10, kush: 10, herb_ginger: 4, herb_hibiscus: 3 },
    plots: [{ idx: 0, strain: null, planted: 0, end: 0, yield: 0 }],
  };
  E.executeAction(p, "tick", {}, NOW);
  return p;
}

test("Crew Synergies: evaluates empty, pair, full syndicate stack, and excludes injured or low-morale crew", () => {
  const empty = E.evaluateCrewSynergies([], NOW);
  assert.equal(empty.active.length, 0);
  assert.equal(empty.totals.attackPct, 0);
  assert.equal(empty.totals.defensePct, 0);

  const enf = makeCrewMember("c_enf", "enforcer");
  const drv = makeCrewMember("c_drv", "driver");
  const pair = E.evaluateCrewSynergies([enf, drv], NOW);
  assert.deepEqual(
    pair.active.map((s) => s.id),
    ["blitz_extraction"]
  );
  assert.equal(pair.totals.attackPct, 0.1);
  assert.equal(pair.totals.heistHeatReducePct, 0.12);

  const hck = makeCrewMember("c_hck", "hacker");
  const inf = makeCrewMember("c_inf", "infiltrator");
  const full = E.evaluateCrewSynergies([enf, drv, hck, inf], NOW);
  assert.equal(full.active.length, 5);
  assert.equal(full.nextUnlock, null);
  assert.equal(full.totals.attackPct, 0.33);
  assert.equal(full.totals.defensePct, 0.35);
  assert.equal(full.totals.heistPayoutPct, 0.27);
  assert.equal(full.totals.heatReducePct, 0.3);
  assert.equal(full.totals.healSpeedPct, 0.25);

  const injuredHck = makeCrewMember("c_hck_inj", "hacker", {
    injury: { kind: "injured", name: "Broken Ribs", until: NOW + 1800 },
    injured_until: NOW + 1800,
  });
  const demoralizedInf = makeCrewMember("c_inf_low", "infiltrator", { morale: 20 });
  const degraded = E.evaluateCrewSynergies([enf, drv, injuredHck, demoralizedInf], NOW);
  assert.deepEqual(
    degraded.active.map((s) => s.id),
    ["blitz_extraction"]
  );
  assert.equal(degraded.fitCrewCount, 2);
});

test("Crew Synergies: integrate into derived power, defence, and synergy readout", () => {
  const p = makePlayer();
  const enf = makeCrewMember("c_enf", "enforcer");
  const drv = makeCrewMember("c_drv", "driver");
  const hck = makeCrewMember("c_hck", "hacker");
  const inf = makeCrewMember("c_inf", "infiltrator");

  p.crew = [enf];
  const baseDerived = E.calcDerived(p, NOW);
  assert.equal(baseDerived.crew_synergies.active.length, 0);

  p.crew = [enf, drv, hck, inf];
  const fullDerived = E.calcDerived(p, NOW);
  assert.equal(fullDerived.crew_synergies.active.length, 5);
  assert.ok(fullDerived.power > baseDerived.power);
  assert.ok(fullDerived.defence > baseDerived.defence);
});

test("Medicinal Herbs & Tonics: grow herbs with 0 heat, strictly exclude weed/contraband from tonics, and craft from medicinal herbs only", () => {
  const p = makePlayer();
  p.heat = 0;
  p.farm.stash = { wee: 25, kush: 25, coca: 10 };
  p.clean = "10000";

  const onlyWeedHerbs = E.getAvailableFarmHerbs(p);
  assert.equal(onlyWeedHerbs.total, 0, "weed and contraband must never count as medicinal herbs");
  assert.equal(onlyWeedHerbs.premiumTotal, 0);

  const failWithWeed = E.executeAction(p, "craft_recovery_tonic", { tonic_id: "jollof_herb_tonic", qty: 1 }, NOW);
  assert.equal(failWithWeed.ok, false, "weed cannot be used to craft herbal tonics");

  const failElixirWithWeed = E.executeAction(p, "craft_recovery_tonic", { tonic_id: "sobolo_trauma_elixir", qty: 1 }, NOW);
  assert.equal(failElixirWithWeed.ok, false, "weed/contraband cannot be used to craft sobolo elixirs");

  p.clean = "100";
  p.dirty = "500000";
  const plantShortClean = E.executeAction(p, "farm_plant", { plot: 0, strain: "herb_ginger" }, NOW);
  assert.equal(plantShortClean.ok, false, "medicinal herbs require clean cash even when dirty cash is abundant");

  p.clean = "20000";
  const dirtyBeforePlant = BigInt(p.dirty);
  const plantRes = E.executeAction(p, "farm_plant", { plot: 0, strain: "herb_ginger" }, NOW);
  assert.equal(plantRes.ok, true, plantRes.error);
  const gingerSeed = E.DATA.STRAIN_MAP.herb_ginger.seed;
  assert.equal(BigInt(p.clean), BigInt(20000 - gingerSeed), `Akwapim Ginger costs ${gingerSeed} clean cash`);
  assert.equal(BigInt(p.dirty), dirtyBeforePlant, "medicinal herbs must not consume dirty cash");
  const harvestEnd = p.farm.plots[0].end;
  const harvestRes = E.executeAction(p, "farm_harvest", { plot: 0 }, harvestEnd + 1);
  assert.equal(harvestRes.ok, true, harvestRes.error);
  assert.equal(p.heat, 0, "harvesting medicinal herbs must generate 0 police heat");
  assert.ok((p.farm.stash.herb_ginger || 0) >= 5);

  const smuggleHerb = E.executeAction(
    p,
    "farm_sell",
    { strain: "herb_ginger", amount: 1, smuggled: true, heatLevel: 1 },
    harvestEnd + 2
  );
  assert.equal(smuggleHerb.ok, false, "medicinal herbs cannot be smuggled as street contraband");

  p.farm.stash = { wee: 25, kush: 25, herb_ginger: 2, herb_moringa: 2, herb_hibiscus: 2 };
  const cleanBeforeCraft = BigInt(p.clean);
  const craft1 = E.executeAction(p, "craft_recovery_tonic", { tonic_id: "jollof_herb_tonic", qty: 1 }, harvestEnd + 5);
  assert.equal(craft1.ok, true, craft1.error);
  assert.equal(craft1.result.slot, 0);
  assert.equal(craft1.result.brewSec, 180);
  assert.equal(p.inv.jollof_herb_tonic || 0, 0, "tonic must brew over time before entering stash");
  assert.equal(p.farm.stash.wee, 25, "weed stash must remain completely untouched");
  assert.equal(p.farm.stash.kush, 25, "kush stash must remain completely untouched");
  assert.equal(p.farm.stash.herb_ginger, undefined, "ginger consumed first");
  assert.equal(p.farm.stash.herb_moringa, 1, "remaining 1 herb drawn from moringa");
  assert.ok(BigInt(p.clean) < cleanBeforeCraft);

  const earlyCollect = E.executeAction(p, "collect_recovery_tonic", { slot: 0 }, harvestEnd + 30);
  assert.equal(earlyCollect.ok, false, "cannot bottle tonic before brew timer completes");

  const craftElixir = E.executeAction(p, "craft_recovery_tonic", { tonic_id: "sobolo_trauma_elixir", qty: 1 }, harvestEnd + 6);
  assert.equal(craftElixir.ok, true, craftElixir.error);
  assert.equal(craftElixir.result.slot, 1);
  assert.equal(craftElixir.result.brewSec, 420);
  assert.equal(p.inv.sobolo_trauma_elixir || 0, 0, "elixir must simmer before bottling");
  assert.equal(p.farm.stash.herb_hibiscus, undefined, "sobolo petals consumed for elixir");
  assert.equal(p.farm.stash.herb_moringa, 1, "standard herbs not consumed by premium elixir");

  const collect1 = E.executeAction(p, "collect_recovery_tonic", { slot: 0 }, craft1.result.end + 1);
  assert.equal(collect1.ok, true, collect1.error);
  assert.equal(p.inv.jollof_herb_tonic, 1, "herbal tonic added to stash after bottling");

  const collectAll = E.executeAction(p, "collect_recovery_tonic", { all: true }, craftElixir.result.end + 1);
  assert.equal(collectAll.ok, true, collectAll.error);
  assert.equal(p.inv.sobolo_trauma_elixir, 1, "sobolo elixir bottled via collect all");
});

test("Recovery Tonics: administering slashes clinic timers, instant-discharges short stays/elixirs, boosts morale, and blocks police lockup", () => {
  const p = makePlayer();
  const longPatient = makeCrewMember("c_long", "enforcer", {
    morale: 40,
    injury: { need: 3600, done: 0, src: "Ambush Wound" },
    injured_until: NOW + 3600,
    combat_recovery: { status: "CLINIC", releaseTimestamp: NOW + 3600, bailOrClinicCostCleanCedi: 0 },
  });
  const shortPatient = makeCrewMember("c_short", "driver", {
    morale: 50,
    injury: { need: 250, done: 0, src: "Bruised Ribs" },
    injured_until: NOW + 250,
    combat_recovery: { status: "CLINIC", releaseTimestamp: NOW + 250, bailOrClinicCostCleanCedi: 0 },
  });
  const elixirPatient = makeCrewMember("c_elixir", "hacker", {
    morale: 35,
    injury: { need: 7200, done: 0, src: "Concussion" },
    injured_until: NOW + 7200,
    combat_recovery: { status: "CLINIC", releaseTimestamp: NOW + 7200, bailOrClinicCostCleanCedi: 0 },
  });
  const jailedCrew = makeCrewMember("c_jailed", "infiltrator", {
    morale: 50,
    injury: { need: 3600, done: 0, src: "Police Lockup" },
    injured_until: NOW + 3600,
    combat_recovery: { status: "LOCKUP", releaseTimestamp: NOW + 3600, bailOrClinicCostCleanCedi: 5000 },
  });
  p.crew = [longPatient, shortPatient, elixirPatient, jailedCrew];
  p.inv = { jollof_herb_tonic: 3, sobolo_trauma_elixir: 1 };

  const medBefore = E.medicalInfo(p, NOW);
  const longBefore = medBefore.patients.find((x) => x.id === "c_long");
  assert.ok(longBefore && longBefore.left > 1200);

  const resLong = E.executeAction(
    p,
    "use_recovery_tonic",
    { crew_id: "c_long", tonic_id: "jollof_herb_tonic" },
    NOW
  );
  assert.equal(resLong.ok, true, resLong.error);
  assert.equal(resLong.result.discharged, false);
  assert.equal(longPatient.injury.done, 1800, "50% of 3600 clinic work slashed");
  assert.ok(resLong.result.remSecAfter <= Math.ceil(longBefore.left * 0.5) + 1);
  assert.equal(longPatient.morale, 65);
  assert.equal(p.inv.jollof_herb_tonic, 2);

  const resShort = E.executeAction(
    p,
    "use_recovery_tonic",
    { crew_id: "c_short", tonic_id: "jollof_herb_tonic" },
    NOW
  );
  assert.equal(resShort.ok, true, resShort.error);
  assert.equal(resShort.result.discharged, true);
  assert.equal(shortPatient.injury, null);
  assert.equal(shortPatient.morale, 75);

  const resElixir = E.executeAction(
    p,
    "use_recovery_tonic",
    { crew_id: "c_elixir", tonic_id: "sobolo_trauma_elixir" },
    NOW
  );
  assert.equal(resElixir.ok, true, resElixir.error);
  assert.equal(resElixir.result.discharged, true);
  assert.equal(elixirPatient.injury, null);
  assert.equal(elixirPatient.morale, 75);
  assert.equal(p.inv.sobolo_trauma_elixir, 0);

  const resJailed = E.executeAction(
    p,
    "use_recovery_tonic",
    { crew_id: "c_jailed", tonic_id: "jollof_herb_tonic" },
    NOW
  );
  assert.equal(resJailed.ok, false, "recovery tonics must not discharge Police Lockup operatives");
});

test("Jollof Brew Crash Resilience: corrupted saves, NaN qty, decimal cash, and sub-second progress never throw", () => {
  const p = makePlayer();
  p.clean = "12500.75";
  p.dirty = "NaN";
  p.jollof_brews = [
    null,
    { slot: 1, tonicId: "unknown_id", started: "bad", end: "bad", qty: -5 },
    { slot: 2, tonicId: "jollof_herb_tonic", started: NOW, end: NOW + 180, qty: 1 },
  ];
  E.migratePlayer(p, NOW);
  assert.equal(p.clean, "12500");
  assert.equal(p.dirty, "0");

  const midState = E.getJollofBrewState(p, NOW + 45.5);
  assert.equal(midState.pots[0].status, "empty");
  assert.equal(midState.pots[1].status, "empty");
  assert.equal(midState.pots[2].status, "brewing");
  assert.ok(midState.pots[2].progress > 0.25 && midState.pots[2].progress < 0.26, "sub-second progress stays smooth and exact");

  const nanNowState = E.getJollofBrewState(p, Number.NaN);
  assert.ok(Array.isArray(nanNowState.pots) && nanNowState.pots.every((pot) => Number.isFinite(pot.progress) && Number.isFinite(pot.pct)));

  const nanQtyCraft = E.executeAction(p, "craft_recovery_tonic", { tonic_id: "jollof_herb_tonic", qty: "not-a-number", slot: 0 }, NOW);
  assert.equal(nanQtyCraft.ok, true, nanQtyCraft.error);
  assert.equal(nanQtyCraft.result.qty, 1);
});

test("4-Herb Tonic Variations: enforce exact per-herb blends, drop heat, and apply timed syndicate buffs", () => {
  const p = makePlayer();
  const enf = makeCrewMember("c_enf_buff", "enforcer");
  p.crew = [enf];
  p.heat = 40;
  p.clean = "100000";

  p.farm.stash = { herb_ginger: 10, herb_moringa: 0, herb_hibiscus: 0, herb_prekese: 0 };
  const missingMoringa = E.executeAction(p, "craft_recovery_tonic", { tonicId: "ginger_fire_brew", slot: 0 }, NOW);
  assert.equal(missingMoringa.ok, false, "Ginger Fire Brew must reject when Moringa is missing");

  const missingPrekese = E.executeAction(p, "craft_recovery_tonic", { tonicId: "prekese_kingpin_elixir", slot: 0 }, NOW);
  assert.equal(missingPrekese.ok, false, "Kingpin Elixir must require all 4 herbs");

  p.farm.stash = { herb_ginger: 4, herb_moringa: 4, herb_hibiscus: 3, herb_prekese: 3 };
  const b1 = E.executeAction(p, "craft_recovery_tonic", { tonicId: "ginger_fire_brew", slot: 0 }, NOW);
  assert.equal(b1.ok, true, b1.error);
  const b2 = E.executeAction(p, "craft_recovery_tonic", { tonicId: "moringa_iron_broth", slot: 1 }, NOW);
  assert.equal(b2.ok, true, b2.error);
  const b3 = E.executeAction(p, "craft_recovery_tonic", { tonicId: "crimson_sobolo_cool", slot: 2 }, NOW);
  assert.equal(b3.ok, true, b3.error);
  const b4 = E.executeAction(p, "craft_recovery_tonic", { tonicId: "prekese_kingpin_elixir", slot: 3 }, NOW);
  assert.equal(b4.ok, true, b4.error);

  assert.equal(p.farm.stash.herb_ginger || 0, 0, "all 4 ginger consumed across exact blends");
  assert.equal(p.farm.stash.herb_moringa || 0, 0, "all 4 moringa consumed across exact blends");
  assert.equal(p.farm.stash.herb_hibiscus || 0, 0, "all 3 sobolo petals consumed");
  assert.equal(p.farm.stash.herb_prekese || 0, 0, "all 3 prekese consumed");

  const collectAll = E.executeAction(p, "collect_recovery_tonic", { all: true }, NOW + 1000);
  assert.equal(collectAll.ok, true, collectAll.error);
  assert.equal(collectAll.result.totalQty, 4);
  assert.equal(p.inv.ginger_fire_brew, 1);
  assert.equal(p.inv.moringa_iron_broth, 1);
  assert.equal(p.inv.crimson_sobolo_cool, 1);
  assert.equal(p.inv.prekese_kingpin_elixir, 1);

  const baseDerived = E.calcDerived(p, NOW + 1010);

  const heatBeforeCool = p.heat;
  const coolUse = E.executeAction(p, "use_recovery_tonic", { tonicId: "crimson_sobolo_cool", boss_self: true }, NOW + 1010);
  assert.equal(coolUse.ok, true, coolUse.error);
  assert.equal(coolUse.result.heatDropped, 12);
  assert.ok(p.heat <= heatBeforeCool - 12 && p.heat >= heatBeforeCool - 13, "Crimson Sobolo drops heat by 12");
  assert.ok(coolUse.result.buffApplied, "Crimson Sobolo applies timed launder/heat buff");

  const ironUse = E.executeAction(p, "use_recovery_tonic", { tonicId: "moringa_iron_broth", boss_self: true }, NOW + 1011);
  assert.equal(ironUse.ok, true, ironUse.error);
  const afterIron = E.calcDerived(p, NOW + 1012);
  assert.ok(afterIron.defence > baseDerived.defence, "Moringa Iron Broth raises defence");

  const fireUse = E.executeAction(p, "use_recovery_tonic", { tonicId: "ginger_fire_brew", boss_self: true }, NOW + 1012);
  assert.equal(fireUse.ok, true, fireUse.error);
  const afterFire = E.calcDerived(p, NOW + 1013);
  assert.ok(afterFire.power > baseDerived.power, "Ginger Fire Brew raises combat power");

  const kingUse = E.executeAction(p, "use_recovery_tonic", { tonicId: "prekese_kingpin_elixir", boss_self: true }, NOW + 1013);
  assert.equal(kingUse.ok, true, kingUse.error);
  const afterKing = E.calcDerived(p, NOW + 1014);
  assert.ok(afterKing.power > afterFire.power, "Prekese Kingpin Elixir stacks additional combat power");
});

test("Command HQ Weapon Forge: smelts 4 mined ores on timed bays, fits mods onto weapons, and boosts combat power and stats", () => {
  const p = makePlayer();
  const enf = makeCrewMember("c_enf_forge", "enforcer");
  p.crew = [enf];
  p.dirty = "250000";
  p.mining = {
    stash: { iron: 5, bauxite: 4, gold_dust: 1, rough_diamond: 1 },
    rigs: [],
  };
  p.facility_sites = {
    mining: {
      site_2: { stash: { pit_gold: 2 } },
    },
  };

  const primaryDef = E.DATA.GEAR.find((g) => g.slot === "primary");
  const hatDef = E.DATA.GEAR.find((g) => g.slot === "hat");
  assert.ok(primaryDef && hatDef);

  const wUid = "u_test_rifle_1";
  const hUid = "u_test_hat_1";
  p.gear = [
    { uid: wUid, id: primaryDef.id, lvl: 0, source: "shop" },
    { uid: hUid, id: hatDef.id, lvl: 0, source: "shop" },
  ];
  enf.loadout = { primary: wUid };

  const metalsBefore = E.getAvailableMineMetals(p);
  assert.equal(metalsBefore.byMetal.iron, 5);
  assert.equal(metalsBefore.byMetal.bauxite, 4);
  assert.equal(metalsBefore.byMetal.gold, 3, "combines gold_dust and pit_gold across mine sites");
  assert.equal(metalsBefore.byMetal.rough_diamond, 1);

  const badStart = E.executeAction(p, "craft_weapon_upgrade", { upgradeId: "forge_diamond_core", slot: 0, qty: 2 }, NOW);
  assert.equal(badStart.ok, false, "rejects when rough_diamond stock is insufficient for qty 2");

  const startSteel = E.executeAction(p, "craft_weapon_upgrade", { upgradeId: "forge_steel_barrel", slot: 0 }, NOW);
  assert.equal(startSteel.ok, true, startSteel.error);
  assert.equal(startSteel.result.slot, 0);

  const startMaster = E.executeAction(p, "craft_weapon_upgrade", { upgradeId: "forge_ashanti_masterwork", slot: 1 }, NOW);
  assert.equal(startMaster.ok, true, startMaster.error);
  assert.equal(startMaster.result.slot, 1);

  const metalsAfter = E.getAvailableMineMetals(p);
  assert.equal(metalsAfter.byMetal.iron, 0, "3 + 2 iron consumed");
  assert.equal(metalsAfter.byMetal.bauxite, 2, "2 bauxite consumed for masterwork");
  assert.equal(metalsAfter.byMetal.gold, 1, "1 gold_dust + 1 pit_gold consumed across sites");
  assert.equal(metalsAfter.byMetal.rough_diamond, 0, "1 rough_diamond consumed");

  const earlyClaim = E.executeAction(p, "collect_weapon_upgrade", { slot: 0 }, NOW + 30);
  assert.equal(earlyClaim.ok, false, "cannot claim weapon upgrade before timer finishes");

  const midForge = E.getHqForgeState(p, NOW + 90);
  assert.equal(midForge.activeCount, 2);
  assert.equal(midForge.slots[0].status, "forging");
  assert.ok(midForge.slots[0].progress >= 0.49 && midForge.slots[0].progress <= 0.51);

  const claimAll = E.executeAction(p, "collect_weapon_upgrade", { all: true }, NOW + 1000);
  assert.equal(claimAll.ok, true, claimAll.error);
  assert.equal(claimAll.result.totalQty, 2);
  assert.equal(p.inv.forge_steel_barrel, 1);
  assert.equal(p.inv.forge_ashanti_masterwork, 1);

  const badTarget = E.executeAction(p, "apply_weapon_upgrade", { upgradeId: "forge_steel_barrel", uid: hUid }, NOW + 1001);
  assert.equal(badTarget.ok, false, "weapon upgrade kits must reject non-weapon hat gear");

  const musBefore = E.crewStat(enf, "muscle", p);
  const brnBefore = E.crewStat(enf, "brains", p);
  const pwrBefore = E.calcDerived(p, NOW + 1001).power;

  const fitMaster = E.executeAction(p, "apply_weapon_upgrade", { upgradeId: "forge_ashanti_masterwork", uid: wUid }, NOW + 1002);
  assert.equal(fitMaster.ok, true, fitMaster.error);
  assert.equal(fitMaster.result.lvl, 3);
  assert.equal(fitMaster.result.forge_mod.bonusPower, 48);
  assert.equal(p.inv.forge_ashanti_masterwork, 0);

  const musAfter = E.crewStat(enf, "muscle", p);
  const brnAfter = E.crewStat(enf, "brains", p);
  const pwrAfter = E.calcDerived(p, NOW + 1002).power;
  assert.ok(musAfter >= musBefore + 5, "Masterwork mod + weapon level boosts Muscle by at least +5");
  assert.ok(brnAfter >= brnBefore + 4, "Masterwork mod adds at least +4 Brains to weapon holder");
  assert.ok(pwrAfter > pwrBefore + 48, "Masterwork mod +3 Lv and +48 Power raises syndicate combat power");

  p.hq_forge_slots = [null, { slot: 1, upgradeId: "unknown_kit", started: "bad", end: "bad", qty: -3 }];
  E.migratePlayer(p, NOW + 1006);
  const cleanState = E.getHqForgeState(p, NOW + 1006);
  assert.ok(cleanState.slots.length >= 2 && cleanState.slots.every((s) => s.status === "empty"));
});

test("1-Bench Strap Room Workshop (strap_forge): produces Weapon Upgrade Kits from mined ores, rejects arms-smuggling goods, and fits onto weapons", () => {
  const p = makePlayer();
  const enf = makeCrewMember("c_enf_strap", "enforcer");
  p.crew = [enf];
  p.clean = "500000";
  p.dirty = "250000";
  p.mining = {
    stash: { iron: 5, bauxite: 2, gold_dust: 2, rough_diamond: 1 },
    rigs: [],
  };
  const primaryDef = E.DATA.GEAR.find((g) => g.slot === "primary");
  assert.ok(primaryDef);
  const wUid = "u_strap_rifle_1";
  p.gear = [{ uid: wUid, id: primaryDef.id, lvl: 0, source: "shop" }];
  enf.loadout = { primary: wUid };

  const buy1 = E.executeAction(p, "workshop_buy_bench", { siteKey: "strap_forge" }, NOW);
  assert.equal(buy1.ok, true, buy1.error);
  assert.equal(p.facility_sites.workshop.strap_forge.benches.length, 1);

  const buy2 = E.executeAction(p, "workshop_buy_bench", { siteKey: "strap_forge" }, NOW + 1);
  assert.equal(buy2.ok, false, "strap_forge stays capped at 1 bench");

  const rejectSmuggle = E.executeAction(p, "workshop_start", { siteKey: "strap_forge", benchIdx: 0, productId: "zip_gun" }, NOW + 2);
  assert.equal(rejectSmuggle.ok, false, "strap_forge must reject old arms-smuggling products");

  const upSpeed = E.executeAction(p, "workshop_upgrade", { siteKey: "strap_forge", upId: "forge_speed" }, NOW + 3);
  assert.equal(upSpeed.ok, true, upSpeed.error);

  const startKit = E.executeAction(p, "workshop_start", { siteKey: "strap_forge", benchIdx: 0, productId: "forge_steel_barrel" }, NOW + 4);
  assert.equal(startKit.ok, true, startKit.error);
  assert.equal(startKit.result.upgradeId, "forge_steel_barrel");
  assert.equal(startKit.result.forgeSec, 162, "forge_speed LV1 trims 180s to 162s");
  assert.equal(E.getAvailableMineMetals(p).byMetal.iron, 2, "3x Iron Ore consumed");

  const earlyClaim = E.executeAction(p, "workshop_claim", { siteKey: "strap_forge", benchIdx: 0 }, NOW + 50);
  assert.equal(earlyClaim.ok, false, "cannot claim before forge finishes");

  const claimKit = E.executeAction(p, "workshop_claim", { siteKey: "strap_forge", benchIdx: 0 }, startKit.result.end + 1);
  assert.equal(claimKit.ok, true, claimKit.error);
  assert.equal(p.inv.forge_steel_barrel, 1, "claimed weapon upgrade kit deposited into p.inv");
  assert.equal(p.facility_sites.workshop.strap_forge.stash?.forge_steel_barrel || 0, 0, "weapon upgrade kits never enter smuggling stash");

  const pwrBefore = E.calcDerived(p, startKit.result.end + 2).power;
  const fit = E.executeAction(p, "apply_weapon_upgrade", { upgradeId: "forge_steel_barrel", uid: wUid }, startKit.result.end + 2);
  assert.equal(fit.ok, true, fit.error);
  assert.equal(fit.result.lvl, 1);
  assert.equal(fit.result.forge_mod.bonusPower, 8);
  assert.equal(p.inv.forge_steel_barrel, 0);
  assert.ok(E.calcDerived(p, startKit.result.end + 2).power > pwrBefore + 8);
});


