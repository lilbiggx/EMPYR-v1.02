import test from "node:test";
import assert from "node:assert/strict";
import {
  createPlayer,
  DOJO_MIN_FREE_CREW,
  getCrewBusyReason,
  isCrewFreeForTacticalPvE,
  getFreeTacticalPvECrew,
  isCrewFreeForDojo,
  getFreeDojoCrew,
  canStartDojoSpar,
  buildDojoArenaPayload,
  resolveDojoOutcome,
} from "./.build/engine.mjs";

function makeCrew(id, name, overrides = {}) {
  return {
    id,
    name,
    arch: "enforcer",
    lvl: 3,
    hp: 330,
    stats: { muscle: 14, brains: 10, wheels: 11, stealth: 9 },
    loadout: {},
    look: { gender: "male" },
    ...overrides,
  };
}

test("Scrap Gym PvE Dojo requires at least 2 free crew and excludes assigned, injured, or kidnapped crew", () => {
  const nowSec = 1_700_000_000;
  const p = createPlayer("Boss", "osu", "enforcer");
  const c1 = makeCrew("c_free_1", "Dzifa");
  const c2 = makeCrew("c_busy", "Naa", { assign: "defense" });
  const c3 = makeCrew("c_injured", "Ama", { injury: { sev: 1 }, injured_until: nowSec + 600 });
  const c4 = makeCrew("c_kidnapped", "Efua", { status: "kidnapped" });
  const c5 = makeCrew("c_front", "Kojo");
  const c6 = makeCrew("c_heist", "Kwame");

  p.crew = [c1, c2, c3, c4, c5, c6];
  p.front_assign = { front_1: c5.id };
  p.heists = [{ id: "h1", crew: [c6.id], end: nowSec + 300 }];

  assert.equal(DOJO_MIN_FREE_CREW, 2);
  assert.equal(isCrewFreeForDojo(c1, p, nowSec), true);
  assert.equal(isCrewFreeForDojo(c2, p, nowSec), false);
  assert.equal(isCrewFreeForDojo(c3, p, nowSec), false);
  assert.equal(isCrewFreeForDojo(c4, p, nowSec), false);
  assert.equal(isCrewFreeForDojo(c5, p, nowSec), false);
  assert.equal(isCrewFreeForDojo(c6, p, nowSec), false);

  assert.equal(getFreeDojoCrew(p, nowSec).length, 1);
  assert.equal(canStartDojoSpar(p, nowSec), false);
  assert.equal(buildDojoArenaPayload(p, c1.id, c1.id, nowSec), null);
  assert.equal(buildDojoArenaPayload(p, c1.id, c2.id, nowSec), null);

  const c7 = makeCrew("c_free_2", "Yaw", { lvl: 5, stats: { muscle: 18, brains: 12, wheels: 12, stealth: 10 } });
  p.crew.push(c7);

  assert.equal(getFreeDojoCrew(p, nowSec).length, 2);
  assert.equal(canStartDojoSpar(p, nowSec), true);

  const payload = buildDojoArenaPayload(p, c1.id, c7.id, nowSec);
  assert.ok(payload);
  assert.equal(payload.kind, "dojo_spar");
  assert.equal(payload.actionType, "dojo_spar");
  assert.equal(payload.preselectedCrewId, c1.id);
  assert.equal(payload.opponentCrewId, c7.id);
  assert.equal(payload.enemyName, "Yaw");
  assert.ok(payload.enemyPower >= 15);
});

test("Scrap Gym PvE Dojo resets both fighters to full HP after every match and nobody can die", () => {
  const playerZero = resolveDojoOutcome({
    playerHp: 0,
    playerMaxHp: 350,
    cpuHp: 140,
    cpuMaxHp: 370,
    roundsPlayed: 4,
  });
  assert.equal(playerZero.playerDied, false);
  assert.equal(playerZero.cpuKilled, false);
  assert.equal(playerZero.won, false);
  assert.equal(playerZero.isPlayerLoser, true);
  assert.equal(playerZero.resultBadgeText, "DEFEAT");
  assert.equal(playerZero.playerHpReset, 350);
  assert.equal(playerZero.cpuHpReset, 370);

  const cpuZero = resolveDojoOutcome({
    playerHp: 210,
    playerMaxHp: 350,
    cpuHp: 0,
    cpuMaxHp: 370,
    roundsPlayed: 3,
  });
  assert.equal(cpuZero.playerDied, false);
  assert.equal(cpuZero.cpuKilled, false);
  assert.equal(cpuZero.won, true);
  assert.equal(cpuZero.resultBadgeText, "KO");
  assert.equal(cpuZero.playerHpReset, 350);
  assert.equal(cpuZero.cpuHpReset, 370);

  const doubleZero = resolveDojoOutcome({
    playerHp: 0,
    playerMaxHp: 330,
    cpuHp: 0,
    cpuMaxHp: 330,
    roundsPlayed: 6,
  });
  assert.equal(doubleZero.playerDied, false);
  assert.equal(doubleZero.cpuKilled, false);
  assert.equal(doubleZero.isDraw, true);
  assert.equal(doubleZero.resultBadgeText, "DRAW");
  assert.equal(doubleZero.playerHpReset, 330);
  assert.equal(doubleZero.cpuHpReset, 330);
});

test("Only free crew can initiate tactical PvE matches and busy crew report unavailable reasons", () => {
  const nowSec = 1_700_000_000;
  const p = createPlayer("Boss", "osu", "enforcer");
  const free = makeCrew("c_free", "Dzifa");
  const def = makeCrew("c_def", "Naa", { assign: "defense" });
  const front = makeCrew("c_front", "Ama", { assign: "front:chop_bar" });
  const hustle = makeCrew("c_hustle", "Efua", { assign: "hustle:plot_0" });
  const facility = makeCrew("c_fac", "Kojo", { assign: "facility:clinic" });
  const build = makeCrew("c_build", "Yaw", { assign: "build:plot_1" });
  const smuggle = makeCrew("c_smug", "Kofi", { assign: "trafficking:route_1" });
  const market = makeCrew("c_mkt", "Abena", { assign: "listed:123" });
  const heist = makeCrew("c_heist", "Kwame", { assign: "heist:h_ambush" });
  const clinic = makeCrew("c_clinic", "Esi", { injury: { sev: 1 }, combat_recovery: { status: "CLINIC" } });
  const lockup = makeCrew("c_lock", "Tetteh", { injury: { sev: 1 }, combat_recovery: { status: "LOCKUP" } });
  const kidnapped = makeCrew("c_kid", "Mensah", { status: "kidnapped" });

  p.crew = [free, def, front, hustle, facility, build, smuggle, market, heist, clinic, lockup, kidnapped];
  p.heists = [{ id: "h_ambush", crew: [heist.id], end: nowSec + 300 }];

  assert.equal(isCrewFreeForTacticalPvE(free, p, nowSec), true);
  assert.equal(getCrewBusyReason(free, p, nowSec), null);

  assert.equal(getCrewBusyReason(def, p, nowSec), "Defending");
  assert.equal(getCrewBusyReason(front, p, nowSec), "Front");
  assert.equal(getCrewBusyReason(hustle, p, nowSec), "Hustle");
  assert.equal(getCrewBusyReason(facility, p, nowSec), "Facility");
  assert.equal(getCrewBusyReason(build, p, nowSec), "Building");
  assert.equal(getCrewBusyReason(smuggle, p, nowSec), "Smuggling");
  assert.equal(getCrewBusyReason(market, p, nowSec), "Market");
  assert.equal(getCrewBusyReason(heist, p, nowSec), "Heist");
  assert.equal(getCrewBusyReason(clinic, p, nowSec), "Clinic");
  assert.equal(getCrewBusyReason(lockup, p, nowSec), "Lockup");
  assert.equal(getCrewBusyReason(kidnapped, p, nowSec), "Kidnapped");

  assert.deepEqual(getFreeTacticalPvECrew(p, nowSec).map((c) => c.id), ["c_free"]);
  assert.equal(isCrewFreeForTacticalPvE(heist, p, nowSec, { allowHeistId: "h_ambush" }), true);
  assert.equal(isCrewFreeForTacticalPvE(def, p, nowSec, { allowHeistId: "h_ambush" }), false);
});

