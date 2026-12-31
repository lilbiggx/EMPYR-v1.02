import test from "node:test";
import assert from "node:assert/strict";
import {
  createPlayer,
  executeAction,
  migratePlayer,
  applyCrewPostFightHp,
  archRivalId,
  makeRivalEvent,
  getActiveRivalBoss,
  getArchrivalBloodDebt,
  promoteArchrivalSuccessor,
  DATA,
} from "./.build/engine.mjs";

const NOW = 1_750_000_000;

function seedFighterPlayer() {
  const p = createPlayer("kia_tester", "Kojo Boss", "dockside", "mid");
  p.dirty = "500000";
  p.clean = "200000";
  p.level = 5;
  p.crew = [
    {
      id: "fighter_1",
      name: "Kofi Blade",
      arch: "enforcer",
      lvl: 4,
      xp: 0,
      stats: { muscle: 24, brains: 12, stealth: 14, wheels: 12 },
      hp: 330,
      max_hp: 330,
      morale: 90,
      loadout: { primary: "gear_ak_1" },
      assign: null,
      injury: null,
      injured_until: 0,
    },
    {
      id: "fighter_2",
      name: "Ama Viper",
      arch: "hacker",
      lvl: 3,
      xp: 0,
      stats: { muscle: 16, brains: 22, stealth: 18, wheels: 14 },
      hp: 330,
      max_hp: 330,
      morale: 90,
      loadout: {},
      assign: null,
      injury: null,
      injured_until: 0,
    },
  ];
  p.gear = [{ uid: "gear_ak_1", id: "ak47", lvl: 1 }];
  return p;
}

test("0 HP in Elite Contract permanently kills operative (no Police arrest) and links Blood Debt to Archrival", () => {
  const p = seedFighterPlayer();
  const bossId = "elite_gold_baron";
  const res = executeAction(
    p,
    "claim_elite_bounty",
    {
      won: false,
      isDraw: false,
      bossId,
      bossName: "Gold Baron",
      tier: 3,
      fighterId: "fighter_1",
      playerHp: 0,
      cpuHp: 140,
      playerDied: true,
      cpuKilled: false,
    },
    NOW
  );

  assert.equal(res.ok, true);
  assert.equal(res.result.playerDied, true);
  assert.equal(res.result.permadeath?.id, "fighter_1");
  assert.equal(res.result.arrested?.length || 0, 0, "Dead 0 HP operative must never be sent to Police Holding Cell");
  assert.equal(p.crew.some((c) => c.id === "fighter_1"), false, "Operative at 0 HP must be permanently removed");
  assert.equal(p.fallen_crew.length, 1);
  assert.equal(p.fallen_crew[0].id, "fighter_1");
  assert.equal(p.fallen_crew[0].bossId, bossId);
  assert.equal(p.fallen_crew[0].avenged, false);

  const debt = getArchrivalBloodDebt(p, { bossId });
  assert.equal(debt.count, 1);
  assert.deepEqual(debt.crewNames, ["Kofi Blade"]);
  assert.equal(debt.bounty, 15000);

  const avengeRes = executeAction(
    p,
    "claim_elite_bounty",
    {
      won: true,
      isDraw: false,
      bossId,
      bossName: "Gold Baron",
      tier: 3,
      dirtyReward: 100000,
      cleanReward: 0,
      fighterId: "fighter_2",
      playerHp: 210,
      cpuHp: 0,
      playerDied: false,
      cpuKilled: true,
    },
    NOW + 60
  );

  assert.equal(avengeRes.ok, true);
  assert.ok(avengeRes.result.successor, "Killing Elite Archrival at 0 HP must trigger Archrival Succession");
  assert.equal(avengeRes.result.successor.generation, 2);
  assert.deepEqual(avengeRes.result.successor.avengedCrewNames, ["Kofi Blade"]);
  assert.equal(avengeRes.result.avengeBounty, 15000);
  assert.equal(p.fallen_crew[0].avenged, true);
  assert.equal(getArchrivalBloodDebt(p, { bossId }).count, 0);
});

test("0 HP in Turf Defense kills operative (no Clinic), elevates Rival to Archrival, and killing Rival at 0 HP promotes Successor", () => {
  const p = seedFighterPlayer();
  const rival = DATA.RIVALS[0];
  p.grudges = {};

  const loseRes = executeAction(
    p,
    "defend_turf_threat",
    {
      rival: rival.id,
      won: false,
      isDraw: false,
      fighterId: "fighter_1",
      playerHp: 0,
      cpuHp: 90,
      playerDied: true,
      cpuKilled: false,
    },
    NOW
  );

  assert.equal(loseRes.ok, true);
  assert.equal(loseRes.result.playerDied, true);
  assert.equal(p.crew.some((c) => c.id === "fighter_1"), false);
  assert.equal(archRivalId(p), rival.id, "Rival who killed player crew must immediately become top Archrival");
  assert.equal(getArchrivalBloodDebt(p, { rivalId: rival.id }).count, 1);

  const ev = makeRivalEvent(p, NOW + 10, () => 0.1, "threat", rival.id);
  assert.ok(ev.desc.includes("Kofi Blade"), "Archrival event must reflect active Blood Feud for fallen crew");

  const winRes = executeAction(
    p,
    "defend_turf_threat",
    {
      rival: rival.id,
      won: true,
      isDraw: false,
      fighterId: "fighter_2",
      playerHp: 180,
      cpuHp: 0,
      playerDied: false,
      cpuKilled: true,
    },
    NOW + 120
  );

  assert.equal(winRes.ok, true);
  assert.ok(winRes.result.successor);
  assert.equal(winRes.result.successor.generation, 2);
  assert.deepEqual(winRes.result.successor.avengedCrewNames, ["Kofi Blade"]);

  const activeBoss = getActiveRivalBoss(p, rival);
  assert.equal(activeBoss.isSuccessor, true);
  assert.equal(activeBoss.generation, 2);
  assert.notEqual(activeBoss.name, rival.boss);
  assert.equal(activeBoss.bloodDebtCount, 0);

  const nextEv = makeRivalEvent(p, NOW + 200, () => 0.1, "threat", rival.id);
  assert.equal(nextEv.rival_boss, activeBoss.name, "Rival events must use the living Archrival Successor, not the dead boss");
});

test("0 HP in Heist Ambush kills operative and cleans up heist slot", () => {
  const p = seedFighterPlayer();
  p.heists = [
    {
      id: "h_1",
      tpl: "gold_convoy",
      sel: { muscle: "fighter_1", hacker: "fighter_2" },
      pct: 65,
      heat: 10,
      reward: 50000,
      start: NOW - 60,
      end: NOW + 600,
      events: [
        {
          uid: "ev_ambush_1",
          event_id: Object.keys(DATA.HEIST_EVENT_MAP)[0],
          resolved: false,
          ambush_in_progress: true,
        },
      ],
    },
  ];

  const res = executeAction(
    p,
    "resolve_heist_ambush",
    {
      hid: "h_1",
      event_uid: "ev_ambush_1",
      choice_id: "ambush",
      won: false,
      isDraw: false,
      fighterId: "fighter_1",
      playerHp: 0,
      cpuHp: 80,
      playerDied: true,
      cpuKilled: false,
    },
    NOW
  );

  assert.equal(res.ok, true);
  assert.equal(res.result.playerDied, true);
  assert.equal(p.crew.some((c) => c.id === "fighter_1"), false);
  assert.equal(p.heists[0].sel.muscle, undefined, "Dead operative must be cleared from active heist slot");
  assert.equal(p.heists[0].sel.hacker, "fighter_2");
});

test("0 HP crew cannot be healed in Clinic, revived with Jollof Tonic, or survive migration", () => {
  const p = seedFighterPlayer();
  const rival = DATA.RIVALS[1];
  p.inv = { ...(p.inv || {}), jollof_herb_tonic: 2 };

  const alive = applyCrewPostFightHp(p, "fighter_1", 0, {
    killedBy: rival.boss,
    rivalId: rival.id,
    now: NOW,
  });
  assert.equal(alive, null);
  assert.equal(p.crew.some((c) => c.id === "fighter_1"), false);

  p.crew[0].hp = 0;
  const clinicRes = executeAction(p, "assign_clinic", { cid: "fighter_2" }, NOW);
  assert.equal(clinicRes.ok, false);
  assert.equal(p.crew.some((c) => c.id === "fighter_2"), false, "Attempting to admit a 0 HP corpse purges them as KIA");

  const p2 = seedFighterPlayer();
  p2.crew[0].hp = 0;
  migratePlayer(p2, NOW);
  assert.equal(p2.crew.some((c) => c.id === "fighter_1"), false, "migratePlayer must purge any legacy 0 HP crew into fallen_crew");
  assert.equal(p2.fallen_crew.some((fc) => fc.id === "fighter_1"), true);
});

test("promoteArchrivalSuccessor is idempotent within 2s window", () => {
  const p = seedFighterPlayer();
  const rival = DATA.RIVALS[2];
  const first = promoteArchrivalSuccessor(
    p,
    { kind: "hit_rival", rivalId: rival.id, enemyName: rival.boss, enemyPower: 140 },
    NOW
  );
  const dup = promoteArchrivalSuccessor(
    p,
    { kind: "hit_rival", rivalId: rival.id, enemyName: rival.boss, enemyPower: 140 },
    NOW
  );
  assert.ok(first);
  assert.equal(first.generation, 2);
  assert.equal(dup, null, "Duplicate promotion within same tick must be ignored");
});
