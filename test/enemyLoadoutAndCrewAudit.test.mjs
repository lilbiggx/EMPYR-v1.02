import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "./.build/engine.mjs";

const ALL_SLOTS = ["hat", "top", "bottom", "shoes", "melee", "primary", "secondary"];

test("buildEnemyProfile generates crew-matched stats and full 7-slot loadouts across power 18..666", () => {
  const low = E.buildEnemyProfile({ id: "rival_low", power: 18, tier: 1, role: "Recruit" });
  const mid = E.buildEnemyProfile({ id: "rival_mid", power: 340, tier: 5, role: "Driver Smuggler" });
  const high = E.buildEnemyProfile({ id: "rival_high", power: 666, tier: 8, role: "Syndicate Leader", isBoss: true });

  for (const prof of [low, mid, high]) {
    for (const k of ["muscle", "brains", "wheels", "stealth"]) {
      assert.ok(Number.isFinite(prof.stats[k]) && prof.stats[k] >= 1 && prof.stats[k] <= 99, `${k} out of range: ${prof.stats[k]}`);
    }
    for (const slot of ALL_SLOTS) {
      assert.ok(prof.loadout[slot]?.id, `missing slot ${slot}`);
      assert.equal(prof.loadout[slot].slot, slot, `slot mismatch for ${slot}`);
    }
  }

  assert.ok(high.stats.muscle > low.stats.muscle);
  assert.ok(high.stats.brains > low.stats.brains);
  assert.ok(high.gearPower > low.gearPower);
});

test("every elite contract boss receives crew-like stats, 7-slot loadout, and preserves signature weapon", () => {
  const p = E.createPlayer("u_elite_test", "Boss", "dockside", "mid");
  for (const baseBoss of E.ELITE_ARCHRIVAL_BOSSES) {
    const active = E.getActiveEliteBountyBoss(p, baseBoss);
    assert.ok(active.stats, `missing stats for ${baseBoss.id}`);
    for (const k of ["muscle", "brains", "wheels", "stealth"]) {
      assert.ok(active.stats[k] >= 1 && active.stats[k] <= 99, `invalid ${k} for ${baseBoss.id}`);
    }
    for (const slot of ALL_SLOTS) {
      assert.ok(active.loadout[slot]?.id, `missing ${slot} for ${baseBoss.id}`);
    }
    const sigDef = E.getAnyGearDef(baseBoss.weaponId);
    assert.ok(sigDef, `signature weapon missing from GEAR_MAP: ${baseBoss.weaponId}`);
    assert.equal(active.loadout[sigDef.slot]?.id, baseBoss.weaponId, `signature weapon not equipped on ${baseBoss.id}`);
  }
});

test("pickCorpseLootItem enforces strict 20% drop chance and picks 1 worn item", () => {
  const prof = E.buildEnemyProfile({ id: "corpse_test", power: 400, tier: 6, role: "Enforcer" });
  const wornIds = new Set(Object.values(prof.loadout).map((g) => g.id));

  assert.equal(E.CORPSE_LOOT_CHANCE, 0.2);
  assert.equal(E.pickCorpseLootItem(prof.loadout, 0.2, 0.1), null);
  assert.equal(E.pickCorpseLootItem(prof.loadout, 0.55, 0.1), null);
  assert.equal(E.pickCorpseLootItem(prof.loadout, 0.99, 0.1), null);

  const dropped = E.pickCorpseLootItem(prof.loadout, 0.199, 0.5);
  assert.ok(dropped, "expected item drop when roll < 0.20");
  assert.ok(wornIds.has(dropped.id), `dropped item ${dropped.id} was not worn by enemy`);
});

test("crew audit fixes: listed crew locks gear/bonus, unfit facility assign preserves incumbent, rehab guards flaw, dismiss returns merc", () => {
  const now = Math.floor(Date.now() / 1000);
  const p = E.createPlayer("u_crew_audit", "Boss", "dockside", "mid");
  p.clean = "500000";
  p.dirty = "500000";
  p.facilities = { ...(p.facilities || {}), barracks: 1 };
  const c1 = E.genCrew("enforcer", 5, true);
  c1.id = "c_audit_1";
  c1.flaw = "hothead";
  const c2 = E.genCrew("driver", 5, true);
  c2.id = "c_audit_2";
  c2.injury = { name: "Fractured Rib", sev: 2 };
  c2.injured_until = now + 3600;
  p.crew.push(c1, c2);

  const gear = E.grantGear(p, "w_cutlass", "shop");
  const gear2 = E.grantGear(p, "w_9mm", "shop");
  c1.loadout = { melee: gear.uid };

  let res = E.executeAction(p, "assign_facility_crew", { facility_id: "barracks", crew_id: c1.id }, now);
  assert.equal(res.ok, true);
  assert.equal(c1.assign, "facility:barracks");

  res = E.executeAction(p, "assign_facility_crew", { facility_id: "barracks", crew_id: c2.id }, now);
  assert.equal(res.ok, false);
  assert.equal(c1.assign, "facility:barracks", "failed unfit assign must not unassign incumbent");

  res = E.executeAction(p, "unassign_facility_crew", { facility_id: "barracks", crew_id: c1.id }, now);
  assert.equal(res.ok, true);
  res = E.executeAction(p, "rent_crew", { crew_id: c1.id, hours: 4, price: 5000, listing_id: "listing_test_1" }, now);
  assert.equal(res.ok, true);
  assert.equal(c1.assign, "listed");

  assert.equal(E.executeAction(p, "equip_gear", { target: c1.id, slot: "secondary", uid: gear2.uid }, now).ok, false);
  assert.equal(E.executeAction(p, "equip_gear", { target: "boss", slot: "melee", uid: gear.uid }, now).ok, false);
  assert.equal(E.executeAction(p, "crew_bonus", { crew_id: c1.id, currency: "clean" }, now).ok, false);
  assert.equal(E.executeAction(p, "crew_rehab", { crew_id: c1.id }, now).ok, false);

  c1.assign = null;
  const rehabOk = E.executeAction(p, "crew_rehab", { crew_id: c1.id }, now);
  assert.equal(rehabOk.ok, true);
  assert.equal(c1.flaw, "none");
  assert.equal(E.executeAction(p, "crew_rehab", { crew_id: c1.id }, now).ok, false);

  const merc = E.genCrew("hacker", 4, false);
  merc.id = "merc_sys_audit";
  merc.merc = true;
  merc.owner_id = "system_npc";
  merc.listing_id = "sys_listing_audit";
  merc.assign = null;
  p.crew.push(merc);
  const dismissRes = E.executeAction(p, "crew_dismiss", { crew_id: merc.id }, now);
  assert.equal(dismissRes.ok, true);
  assert.equal(dismissRes.result.returned_to_merchant, true);
  assert.ok(p.market_listings.some((l) => l.id === "sys_listing_audit"));
});

test("surviving enemies always reset to full HP while killed 0 HP enemies stay permanently dead", () => {
  const p = E.createPlayer("u_enemy_hp", "Boss", "dockside", "mid");
  const key = E.getEnemyHpKey({ actionType: "hit_rival", rivalId: "nima", generalId: "nima_gen_1", enemyName: "Razak Blade" });
  const successorKey = E.getEnemyHpKey({ actionType: "hit_rival", rivalId: "nima", generalId: "nima_gen_1", enemyName: "Kofi Heir" });
  assert.equal(key, "general:nima_gen_1:razak_blade");
  assert.notEqual(key, successorKey, "successor must use a distinct key from the dead enemy");
  assert.equal(E.getStoredEnemyHp(p, key, 330), 330);

  E.setStoredEnemyHp(p, key, 127, 330);
  assert.equal(E.getStoredEnemyHp(p, key, 330), 330, "surviving enemy must reset to full HP");
  assert.equal(E.isEnemyDead(p, key), false);

  E.setEnemyDead(p, key);
  assert.equal(E.isEnemyDead(p, key), true);
  assert.equal(E.getStoredEnemyHp(p, key, 330), 0, "dead enemy must remain at 0 HP");

  E.setStoredEnemyHp(p, key, 330, 330);
  E.resetSurvivingEnemyHp(p, key);
  E.clearStoredEnemyHp(p, key);
  assert.equal(E.getStoredEnemyHp(p, key, 330), 0, "dead enemy HP must never reset back to full");
  assert.equal(E.getStoredEnemyHp(p, successorKey, 330), 330, "new successor starts fresh at full HP");
});

test("mutual KO kills both fighters at 0 HP and adds/deducts zero rewards across elite bounty and turf defense", () => {
  const now = Math.floor(Date.now() / 1000);
  const p = E.createPlayer("u_mutual_ko", "Boss", "dockside", "mid");
  p.dirty = "100000";
  p.clean = "50000";
  p.heat = 22;

  const boss = E.ELITE_ARCHRIVAL_BOSSES[0];
  const victim = E.genCrew("enforcer", 5, true);
  victim.id = "c_victim_1";
  const fighter = E.genCrew("enforcer", 5, true);
  fighter.id = "c_fighter_1";
  p.crew.push(victim, fighter);

  E.applyCrewPermadeath(p, victim.id, boss.name, now, E.unassignEverywhere, { bossId: boss.id, reason: "Prior test kill" });
  const preDirty = p.dirty;
  const preClean = p.clean;
  const preHeat = p.heat;

  const res = E.executeAction(
    p,
    "claim_elite_bounty",
    {
      bossId: boss.id,
      bossName: boss.name,
      tier: boss.tier || 1,
      weaponId: boss.weaponId,
      dirtyReward: 250000,
      cleanReward: 60000,
      won: false,
      isDraw: true,
      playerHp: 0,
      cpuHp: 0,
      playerDied: true,
      cpuKilled: true,
      fighterId: fighter.id,
      fighterName: fighter.name,
    },
    now + 10
  );

  assert.equal(res.ok, true);
  assert.equal(res.result.isDraw, true);
  assert.equal(res.result.playerDied, true);
  assert.ok(res.result.permadeath, "player crew should die at 0 HP");
  assert.ok(res.result.successor, "enemy boss should die and promote successor at 0 HP");
  assert.equal(p.crew.some((c) => c.id === fighter.id), false);
  assert.equal(p.dirty, preDirty, "no dirty cash added or deducted on mutual KO");
  assert.equal(p.clean, preClean, "no clean cash added or deducted on mutual KO");
  assert.ok(p.heat <= preHeat, `no heat added on mutual KO (got ${p.heat} > ${preHeat})`);
  assert.equal(res.result.loot, 0);
  assert.equal(res.result.cleanLoot, 0);
  assert.equal(res.result.lost, 0);
  assert.equal(res.result.avengeBounty, 0);
  assert.equal(res.result.corpseLoot, undefined);

  const turfFighter = E.genCrew("enforcer", 5, true);
  turfFighter.id = "c_turf_draw";
  p.crew.push(turfFighter);
  const turfRes = E.executeAction(
    p,
    "defend_turf_threat",
    {
      rival: "nima",
      won: false,
      isDraw: true,
      playerHp: 112,
      cpuHp: 112,
      playerDied: false,
      cpuKilled: false,
      fighterId: turfFighter.id,
      fighterName: turfFighter.name,
    },
    now + 20
  );
  assert.equal(turfRes.ok, true);
  assert.equal(turfRes.result.isDraw, true);
  assert.equal(turfRes.result.playerDied, false);
  assert.equal(turfRes.result.successor, undefined);
  assert.equal(turfRes.result.loot, 0);
  assert.equal(turfRes.result.lost, 0);
  assert.equal(turfRes.result.avengeBounty, 0);
  assert.equal(p.dirty, preDirty);
  assert.equal(p.clean, preClean);
  assert.ok(p.heat <= preHeat, `expected no heat added on draw (got ${p.heat} > ${preHeat})`);
  assert.equal(turfFighter.hp, 112, "surviving draw fighter must keep exact remaining HP");
});

test("TIER_STAT_CAPS clamps enemy stats by tier and getEnemyTierCombatRating scales monotonically", () => {
  const t1 = E.buildEnemyProfile({ id: "cap_t1", power: 30, tier: 1, role: "Recruit" });
  const t4 = E.buildEnemyProfile({ id: "cap_t4", power: 90, tier: 4, role: "Gate Captain" });
  const t8 = E.buildEnemyProfile({ id: "cap_t8", power: 220, tier: 8, role: "Syndicate Leader", isBoss: true });

  for (const [tier, prof] of [[1, t1], [4, t4], [8, t8]]) {
    const cap = E.TIER_STAT_CAPS[tier];
    assert.ok(Number.isFinite(cap) && cap >= 1 && cap <= 45, `invalid cap for tier ${tier}`);
    for (const k of ["muscle", "brains", "wheels", "stealth"]) {
      assert.ok(prof.stats[k] >= 1 && prof.stats[k] <= cap, `tier ${tier} ${k}=${prof.stats[k]} exceeds cap ${cap}`);
    }
  }

  let prevPower = 0;
  let prevMult = 0;
  for (const pwr of [16, 31, 49, 69, 91, 116, 146, 176, 220]) {
    const rating = E.getEnemyTierCombatRating(pwr);
    assert.ok(rating.tierNumber >= 1 && rating.tierNumber <= 8);
    assert.ok(rating.recommendedPlayerPower >= prevPower, `recommendedPlayerPower dropped at ${pwr}`);
    assert.ok(rating.threatMultiplier >= prevMult, `threatMultiplier dropped at ${pwr}`);
    prevPower = rating.recommendedPlayerPower;
    prevMult = rating.threatMultiplier;
  }
});

test("rival syndicate aggression helpers enforce cooldowns, smooth escalation, and cap", () => {
  assert.equal(E.RIVAL_RAID_GRACE_SECONDS, 300);
  assert.equal(E.RIVAL_SOLIDARITY_MIN_COOLDOWN, 180);

  const lock0 = E.computeLockupRaidChance(0);
  const lock100 = E.computeLockupRaidChance(100);
  assert.ok(lock0 > 0 && lock100 > lock0 && lock100 <= 0.05);

  assert.equal(E.computeSolidarityRaidChance(0, false), 0);
  assert.equal(E.computeSolidarityRaidChance(49, false), 0);
  const sol50 = E.computeSolidarityRaidChance(50, false);
  const sol100 = E.computeSolidarityRaidChance(100, false);
  const solSnitch = E.computeSolidarityRaidChance(100, true);
  assert.ok(Math.abs(sol50 - 0.35) < 1e-6);
  assert.ok(Math.abs(sol100 - 0.75) < 1e-6);
  assert.equal(solSnitch, 0.9);

  const p = E.createPlayer("u_aggro_cap", "Boss", "dockside", "mid");
  p.heat = 100;
  p.respect = 10000;
  const maxEv = E.rivalEventChance(p, "nima");
  assert.ok(maxEv <= 0.3, `expected base rivalEventChance <= 0.3, got ${maxEv}`);
});

test("weighted pickCorpseLootItem favors unowned items while preserving strict 20% kill-only cap", () => {
  const prof = E.buildEnemyProfile({ id: "corpse_weight", power: 480, tier: 7, role: "War General" });
  const items = Object.values(prof.loadout);
  const unownedItem = items[0];
  const ownedIds = new Set(items.slice(1).map((g) => g.id));

  let unownedHits = 0;
  let baselineHits = 0;
  const allOwnedIds = new Set(items.map((g) => g.id));
  const samples = 100;
  for (let i = 0; i < samples; i++) {
    const pickRoll = (i + 0.5) / samples;
    const picked = E.pickCorpseLootItem(prof.loadout, 0.05, pickRoll, { ownedIds });
    const basePicked = E.pickCorpseLootItem(prof.loadout, 0.05, pickRoll, { ownedIds: allOwnedIds });
    assert.ok(picked, "expected drop when rngRoll < 0.2");
    if (picked.id === unownedItem.id) unownedHits++;
    if (basePicked && basePicked.id === unownedItem.id) baselineHits++;
    assert.equal(E.pickCorpseLootItem(prof.loadout, 0.2, pickRoll, { ownedIds }), null);
  }
  assert.ok(unownedHits > baselineHits, `expected unowned weight boost (${unownedHits} > ${baselineHits})`);
});

test("all 8 domain enemy builders produce unified crew-mirror stats, 7-slot loadouts, traits, and deterministic looks", () => {
  const profiles = [
    E.buildAreaDonProfile({ id: "don_obuasi", name: "Nana Steel", defense: 185, defeatedCount: 2, archetypeName: "Fortress", tacticName: "Ambush" }),
    E.buildRacketEnemyProfile({ id: "r_1", targetPlotId: "p_1", targetPlotName: "Central Market", stage: 2 }, { defeatedCount: 1 }),
    E.buildAssassinContractEnemyProfile({ id: "contract_judge", name: "High-Court Fixer", tier: 3, specialty: "Stealth" }, 12),
    E.buildDailyContractEnemyProfile({ idx: 2, type: "heist", label: "Armored Van" }, 10),
    E.buildHeistSecurityEnemyProfile({ id: "h_gold", name: "Gold Vault", tier: 4, roles: ["enforcer", "hacker"] }, 11),
    E.buildRoguelikeNodeEnemyProfile({ seedLabel: "2026-12-30", runHeat: 35, mode: "heist" }, { id: "n3", index: 2, title: "Server Room", recommendedArch: "hacker" }),
    E.buildRaidEnemyProfile({ rival: "nima", attack: 110, generalRank: "Warden" }, { id: "nima", name: "Nima Syndicate" }, { id: "gen_1", name: "Musah Blade", role: "enforcer", stats: { power: 140 } }),
    E.buildOfflineTargetEnemyProfile({ uid: "off_42", name: "Kumasi Ghost", defence: 160, level: 18, district: "Adansi" }),
  ];

  for (const prof of profiles) {
    assert.ok(prof.id && prof.name && prof.archetype, `missing identity fields for ${prof.id}`);
    assert.ok(Number.isFinite(prof.level) && prof.level >= 1, `invalid level for ${prof.id}`);
    assert.ok(Number.isFinite(prof.attack) && prof.attack > 0, `invalid attack for ${prof.id}`);
    assert.ok(Number.isFinite(prof.defense) && prof.defense > 0, `invalid defense for ${prof.id}`);
    assert.ok(Number.isFinite(prof.maxHp) && prof.maxHp > 0, `invalid maxHp for ${prof.id}`);
    assert.ok(Number.isFinite(prof.atkMult) && prof.atkMult > 0, `invalid atkMult for ${prof.id}`);
    assert.ok(Number.isFinite(prof.defMult) && prof.defMult > 0, `invalid defMult for ${prof.id}`);
    assert.ok(Array.isArray(prof.combatTraits), `missing combatTraits array for ${prof.id}`);
    assert.ok(prof.look && typeof prof.look === "object", `missing deterministic look for ${prof.id}`);
    for (const k of ["muscle", "brains", "wheels", "stealth"]) {
      assert.ok(Number.isFinite(prof.baseStats?.[k]) && prof.baseStats[k] >= 1, `invalid baseStats.${k} for ${prof.id}`);
      assert.ok(Number.isFinite(prof.stats?.[k]) && prof.stats[k] >= 1, `invalid stats.${k} for ${prof.id}`);
    }
    for (const slot of ALL_SLOTS) {
      assert.ok(prof.loadout?.[slot]?.id, `missing slot ${slot} on ${prof.id}`);
      assert.equal(prof.loadout[slot].slot, slot, `slot mismatch on ${prof.id}.${slot}`);
    }
  }

  // Verify deterministic look generation
  const a = E.buildAreaDonProfile({ id: "don_obuasi", name: "Nana Steel", defense: 185, defeatedCount: 2 });
  const b = E.buildAreaDonProfile({ id: "don_obuasi", name: "Nana Steel", defense: 185, defeatedCount: 2 });
  assert.deepEqual(a.look, b.look);
  assert.deepEqual(a.stats, b.stats);
});

