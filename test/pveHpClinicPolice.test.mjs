import test from "node:test";
import assert from "node:assert/strict";
import * as E from "./.build/engine.mjs";

const NOW = 1_760_000_000;

function makeCrew(id, name, stats) {
  const c = {
    id,
    name,
    arch: "enforcer",
    stats: { muscle: 8, brains: 6, stealth: 6, wheels: 6, ...stats },
    strength: "heavy_hitter",
    flaw: "hothead",
    front_trait: "bouncer",
    traits: ["iron_jaw", "hot_tempered", "street_medic"],
    unlocked_traits: [],
    morale: 85,
    xp: 0,
    lvl: 3,
    assign: null,
    look: { gender: "male" },
    loadout: {},
  };
  E.syncCrewProgression(c);
  return c;
}

function makePlayer() {
  const p = E.createPlayer("pve_hp_test", "Nii Tetteh", NOW);
  p.clean = "500000";
  p.dirty = "100000";
  p.facilities.infirmary = 2;
  p.crew = [
    makeCrew("c_low", "Kwesi Rook", { muscle: 4, brains: 4, stealth: 4, wheels: 4 }),
    makeCrew("c_mid", "Kofi Steel", { muscle: 14, brains: 10, stealth: 10, wheels: 10 }),
    makeCrew("c_max", "Yaw Titan", { muscle: 25, brains: 25, stealth: 25, wheels: 25 }),
  ];
  return p;
}

test("Crew HP starts at 330 base, scales gently with stats, and strictly caps at 350", () => {
  const p = makePlayer();
  const low = p.crew.find((c) => c.id === "c_low");
  const mid = p.crew.find((c) => c.id === "c_mid");
  const max = p.crew.find((c) => c.id === "c_max");

  assert.equal(E.calcCrewMaxHp(low), 330);
  assert.equal(low.hp, 330);
  assert.equal(low.max_hp, 330);

  const midMax = E.calcCrewMaxHp(mid);
  assert.ok(midMax > 330 && midMax < 350, `expected mid-stat crew max HP between 331..349, got ${midMax}`);
  assert.equal(mid.hp, midMax);

  assert.equal(E.calcCrewMaxHp(max), 350);
  assert.equal(max.hp, 350);
  assert.equal(max.max_hp, 350);

  const extreme = makeCrew("c_ext", "Overcap", { muscle: 99, brains: 99, stealth: 99, wheels: 99 });
  assert.equal(E.calcCrewMaxHp(extreme), 350);
});

test("Post-fight HP carries over with zero passive regen outside Clinic, and Clinic gradually heals to max HP", () => {
  const p = makePlayer();
  const fighter = p.crew.find((c) => c.id === "c_mid");
  const maxHp = fighter.max_hp;

  E.applyCrewPostFightHp(p, fighter.id, 60);
  assert.equal(fighter.hp, 60);

  E.tickPlayer(p, NOW + 3600);
  assert.equal(fighter.hp, 60, "HP must NOT regenerate passively outside the Clinic");

  const medBefore = E.medicalInfo(p, NOW + 3600);
  assert.ok(medBefore.wounded_ready.some((w) => w.id === fighter.id && w.hp === 60));

  const assignRes = E.executeAction(p, "assign_clinic", { cid: fighter.id }, NOW + 3600);
  assert.equal(assignRes.ok, true, assignRes.error);
  assert.equal(fighter.combat_recovery?.status, "CLINIC");

  E.tickPlayer(p, NOW + 3600 + 120);
  assert.ok(fighter.hp > 60 && fighter.hp < maxHp, `expected gradual HP increment, got ${fighter.hp}/${maxHp}`);

  E.tickPlayer(p, NOW + 3600 + 3600);
  assert.equal(fighter.hp, maxHp, "Clinic should restore crew to full max HP");
  assert.equal(fighter.combat_recovery?.status, "READY");
  assert.equal(fighter.injury, null);
});

test("Jollof Room Recovery Tonics heal wounded crew HP immediately (in or out of Clinic) but cannot affect Police Lockup", () => {
  const p = makePlayer();
  const c = p.crew.find((x) => x.id === "c_mid");
  const maxHp = c.max_hp;
  E.applyCrewPostFightHp(p, c.id, 60);

  p.inv.jollof_herb_tonic = 1;
  p.inv.sobolo_trauma_elixir = 1;

  const herbRes = E.executeAction(p, "use_recovery_tonic", { tonicId: "jollof_herb_tonic", cid: c.id }, NOW);
  assert.equal(herbRes.ok, true, herbRes.error);
  assert.ok(c.hp > 60 && c.hp < maxHp, `expected partial instant HP heal, got ${c.hp}`);
  assert.ok(herbRes.result.hpRestored >= 110);

  const soboloRes = E.executeAction(p, "use_recovery_tonic", { tonicId: "sobolo_trauma_elixir", cid: c.id }, NOW + 5);
  assert.equal(soboloRes.ok, true, soboloRes.error);
  assert.equal(c.hp, maxHp);

  assert.equal(E.calcTonicHealAmount("jollof_herb_tonic", 87, 330), 122);
  assert.equal(E.calcTonicHealAmount("sobolo_trauma_elixir", 87, 330), 243);
  assert.equal(E.calcTonicHealAmount("jollof_herb_tonic", 230, 330), 100);

  E.applyCrewPostFightHp(p, c.id, 87);
  E.executeAction(p, "assign_clinic", { cid: c.id }, NOW + 10);
  p.inv.jollof_herb_tonic = 1;
  p.inv.sobolo_trauma_elixir = 1;
  const clinicT1 = E.executeAction(p, "use_recovery_tonic", { tonicId: "jollof_herb_tonic", cid: c.id }, NOW + 11);
  assert.equal(clinicT1.ok, true, clinicT1.error);
  assert.ok(clinicT1.result.hpRestored >= 110 && c.hp < maxHp);
  assert.equal(clinicT1.result.discharged, false);
  const clinicT2 = E.executeAction(p, "use_recovery_tonic", { tonicId: "sobolo_trauma_elixir", cid: c.id }, NOW + 12);
  assert.equal(clinicT2.ok, true, clinicT2.error);
  assert.equal(c.hp, maxHp);
  assert.equal(clinicT2.result.discharged, true);
  assert.equal(c.combat_recovery?.status, "READY");
});

test("Failed Elite Contract arrests fighter into Police Holding Cell with unskippable timer and preserves exact post-fight HP on release", () => {
  const p = makePlayer();
  const c = p.crew.find((x) => x.id === "c_mid");
  const maxHp = c.max_hp;

  const lossRes = E.executeAction(
    p,
    "claim_elite_bounty",
    {
      won: false,
      isDraw: false,
      bossName: "Don Obuasi",
      tier: 2,
      fighterId: c.id,
      playerHp: 45,
    },
    NOW
  );
  assert.equal(lossRes.ok, true, lossRes.error);
  assert.equal(lossRes.result.arrested.length, 1);
  assert.equal(lossRes.result.arrested[0].unskippable, true);
  assert.match(lossRes.result.arrested[0].cell_id, /^cell_[1-9]$/);
  assert.equal(c.hp, 45);
  assert.equal(c.combat_recovery?.status, "LOCKUP");
  assert.equal(c.combat_recovery?.unskippable, true);
  assert.equal(c.combat_recovery?.cellId, lossRes.result.arrested[0].cell_id);

  assert.equal(E.fastHealCost(c, NOW), 0);

  const bailRes = E.executeAction(p, "heal_crew", { cid: c.id }, NOW + 60);
  assert.equal(bailRes.ok, false);
  assert.match(bailRes.error, /unskippable/i);

  p.inv.sobolo_trauma_elixir = 1;
  const tonicRes = E.executeAction(p, "use_recovery_tonic", { tonicId: "sobolo_trauma_elixir", cid: c.id }, NOW + 60);
  assert.equal(tonicRes.ok, false);

  const assignRes = E.executeAction(p, "assign_clinic", { cid: c.id }, NOW + 60);
  assert.equal(assignRes.ok, false);

  const releaseAt = c.combat_recovery.releaseTimestamp;
  E.tickPlayer(p, releaseAt + 5);
  assert.equal(c.combat_recovery?.status, "READY");
  assert.equal(c.injury, null);
  assert.equal(c.hp, 45, "HP must remain unchanged upon police release until healed by Clinic or Jollof Tonic");
  assert.ok(c.hp < maxHp);
});

test("Failed Heist arrests ALL participating crew into distinct Police Holding Cells with unskippable timers", () => {
  const p = makePlayer();
  const c1 = p.crew[0];
  const c2 = p.crew[1];
  E.applyCrewPostFightHp(p, c1.id, 120);
  E.applyCrewPostFightHp(p, c2.id, 210);

  p.heists = [
    {
      id: "h_fail_arrest_1",
      tpl: "corner_store_job",
      approach: "loud",
      pct: 0,
      heat: 10,
      reward: 15000,
      start: NOW - 300,
      end: NOW - 10,
      sel: { Muscle: c1.id, Lookout: c2.id },
      events: [],
    },
  ];
  c1.assign = "heist:h_fail_arrest_1";
  c2.assign = "heist:h_fail_arrest_1";

  const claimRes = E.executeAction(p, "heist_claim", { id: "h_fail_arrest_1" }, NOW);
  assert.equal(claimRes.ok, true, claimRes.error);
  assert.equal(claimRes.result.outcome, "botched");
  assert.equal(claimRes.result.arrested.length, 2);

  assert.equal(c1.combat_recovery?.status, "LOCKUP");
  assert.equal(c2.combat_recovery?.status, "LOCKUP");
  assert.equal(c1.combat_recovery?.unskippable, true);
  assert.equal(c2.combat_recovery?.unskippable, true);
  assert.notEqual(c1.combat_recovery?.cellId, c2.combat_recovery?.cellId, "each arrested crew gets their own holding cell");
  assert.equal(c1.hp, 120);
  assert.equal(c2.hp, 210);

  const bailAll = E.executeAction(p, "heal_crew", { all: true }, NOW + 60);
  assert.equal(bailAll.ok, false);

  const releaseAt = Math.max(c1.combat_recovery.releaseTimestamp, c2.combat_recovery.releaseTimestamp);
  E.tickPlayer(p, releaseAt + 5);
  assert.equal(c1.combat_recovery?.status, "READY");
  assert.equal(c2.combat_recovery?.status, "READY");
  assert.equal(c1.hp, 120, "HP preserved after failed heist release");
  assert.equal(c2.hp, 210, "HP preserved after failed heist release");
});
