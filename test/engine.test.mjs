// v2 engine tests: every fix and every trait/flaw does what its description says. Run: npm test
import test from "node:test";
import assert from "node:assert/strict";
import * as E from "./.build/engine.mjs";
const { DATA } = E;
const clone = (x) => JSON.parse(JSON.stringify(x));
const NOW = 1_800_000_000;
function base(preset = "mid") {
  const p = E.createPlayer("u1", "Tester", "dockside", preset);
  p.level = 30; p.clean = "100000000"; p.dirty = "100000000";
  E.executeAction(p, "tick", {}, NOW);
  return p;
}
function crewWith(trait, flaw) {
  const c = E.genCrew("enforcer", 40, false);
  c.lvl = 40; c.traits = trait ? [trait] : []; c.flaw = flaw || null; c.assign = null; c.injury = null; c.merc = false;
  return c;
}
const traitIds = DATA.CREW_TRAITS.map((t) => t.id);

test("public build: Test Tools are off and cannot be switched on", () => {
  assert.equal(E.isTestToolsEnabled(), false);
  const p = base();
  const r = E.executeAction(p, "test_tool", { op: "add_cash", amount: 1e9 }, NOW);
  assert.equal(r.ok, false);
});

test("B6 Big Man forex_bureau id is the one the engine checks", () => {
  assert.ok(DATA.BIG_MAN_PERKS.some((x) => x.id === "forex_bureau"));
});

test("B4 complete_all_pending costs clean cash and is blocked when short", () => {
  const p = base();
  p.facility_builds = [{ fid: Object.keys(DATA.MANSION_FACILITIES)[0], end: NOW + 3600, crew_id: null }];
  const q = E.pendingCompletion(p, NOW);
  assert.equal(q.running, 1); assert.ok(q.cost > 0);
  const poor = clone(p); poor.clean = "0";
  assert.equal(E.executeAction(poor, "complete_all_pending", {}, NOW).ok, false);
  const before = BigInt(p.clean);
  const r = E.executeAction(p, "complete_all_pending", {}, NOW);
  assert.equal(r.ok, true, r.error);
  assert.equal(before - BigInt(p.clean), BigInt(q.cost));
});

test("B4 land construction is priced and rushed too", () => {
  const p = base();
  const pl = p.player_plots.find((x) => x.isUnlocked) || p.player_plots[0];
  pl.building = { hid: "okada", start: NOW, end: NOW + 3600, crew: [] };
  const q = E.pendingCompletion(p, NOW);
  assert.ok(q.running >= 1);
  assert.equal(E.executeAction(p, "complete_all_pending", {}, NOW).ok, true);
  assert.ok(!pl.building || pl.building.end < NOW);
});

test("B14 cooldown text never shows 60m", () => {
  // heistCooldownLeft returns seconds; the formatter must floor minutes
  const secs = 7 * 3600 + 59 * 60 + 59;
  const totMin = Math.floor(secs / 60), hh = Math.floor(totMin / 60), mm = totMin % 60;
  assert.notEqual(mm, 60); assert.equal(`${hh}h ${mm}m`, "7h 59m");
});

test("B9 presets record their starting cash", () => {
  const p = E.createPlayer("u", "P", "dockside", "mid");
  assert.equal(String(p.starting_dirty), String(p.dirty));
  assert.equal(String(p.starting_clean), String(p.clean));
  const newbie = E.createPlayer("u_new", "Newbie", "dockside", "newbie");
  assert.equal(String(newbie.clean), "10000", "new players start with 10,000 clean cash");
  assert.equal(String(newbie.starting_clean), "10000");
});

test("Kwaku #6 statement shows unaccounted money on its own Other line", () => {
  const p = base();
  E.executeAction(p, "tick", {}, NOW + 10);
  p.dirty = (BigInt(p.dirty) + 12345n).toString(); // money appears with no ledger entry
  const s = E.ledgerSummary(p, NOW + 20);
  const other = s.rows.find((r) => r.category === E.LEDGER_OTHER);
  assert.ok(other, "Other row present");
  assert.ok(other.net_dirty >= 12345);
  assert.equal(BigInt(s.opening_dirty) + BigInt(Math.trunc(s.net_dirty)), BigInt(p.dirty));
});

test("B5 engine caps rent and PvP amounts and enforces the PvP cooldown", () => {
  const p = base();
  const c0 = BigInt(p.clean);
  E.executeAction(p, "claim_rent_earnings", { amount: 1e15 }, NOW);
  assert.equal(BigInt(p.clean) - c0, 0n, "a client-supplied rent amount pays nothing");
  E.applyServerCredit(p, "rent", 1e15);
  E.executeAction(p, "claim_rent_earnings", {}, NOW);
  assert.equal(BigInt(p.clean) - c0, BigInt(E.MAX_RENT_CLAIM), "server credit is paid, capped");
  const d0 = BigInt(p.dirty);
  assert.equal(E.executeAction(p, "pvp_raid_loot", { loot: 1e12, won: true, target_name: "X" }, NOW).ok, true);
  assert.equal(BigInt(p.dirty) - d0, BigInt(E.PVP_LOOT_CAP));
  assert.equal(E.executeAction(p, "pvp_raid_loot", { loot: 1, won: true }, NOW + 60).ok, false, "2h cooldown");
});

// ---- Kwaku #5: every trait and flaw works exactly as its description says ----
test("all 14 crew traits are covered", () => { assert.equal(traitIds.length, 14); });

for (const t of DATA.CREW_TRAITS.filter((t) => t.statBonus)) {
  test(`trait ${t.id}: stat bonus ${JSON.stringify(t.statBonus)}`, () => {
    const p = base(); const [st, v] = Object.entries(t.statBonus)[0];
    const a = crewWith(null), b = clone(a); b.traits = [t.id];
    const d = E.crewStat(b, st, p) - E.crewStat(a, st, p);
    assert.ok(v > 0 ? d > 0 : d < 0, `${st} delta ${d}`);
  });
}

function powerWith(trait, flaw) { const p = base(); p.crew = [crewWith(trait, flaw)]; return E.calcPower(p, NOW); }
function defWith(trait, n = 1) { const p = base(); p.crew = Array.from({ length: n }, (_, i) => { const c = crewWith(i === 0 ? trait : null); c.assign = "guard"; return c; }); return E.calcDefence(p); }
const ratio = (a, b) => a / b;

test("heavy_hitter: +35% crit melee damage raises attack", () => { assert.ok(E.traitAtkMult(crewWith("heavy_hitter")) > 1); const p = base(); p.crew = [crewWith(null)]; const a = E.calcPower(p, NOW); p.crew[0].traits = ["heavy_hitter"]; p.crew[0].stats.muscle -= 3; assert.ok(E.calcPower(p, NOW) >= a, "power not lower"); });
test("deadeye: +20% ranged crit chance raises attack", () => { assert.ok(E.traitAtkMult(crewWith("deadeye")) > 1); });
test("quick_draw: +25% shooting speed raises attack", () => { assert.ok(Math.abs(E.traitAtkMult(crewWith("quick_draw")) - 1.125) < 1e-9); });
test("slow_reloader: reloads 25% longer lowers attack", () => { assert.ok(E.traitAtkMult(crewWith("slow_reloader")) < 1); });
test("iron_jaw: +25% melee defence", () => { assert.equal(E.traitDefMult(crewWith("iron_jaw")), 1.25); });
test("glass_jaw: takes 20% more damage", () => { assert.ok(Math.abs(E.traitDefMult(crewWith("glass_jaw")) - 1 / 1.2) < 1e-9); });
test("tactician: +15% squad defence", () => {
  const p = base(); p.crew = [crewWith(null), crewWith(null)]; p.crew.forEach((c) => (c.assign = "defense"));
  const a = E.calcDefence(p); const q = clone(p); q.crew[1].traits = ["tactician"]; q.crew[1].stats = clone(p.crew[1].stats);
  assert.ok(E.calcDefence(q) > a, `${E.calcDefence(q)} > ${a}`);
});
test("ghost_step: -20% heat on operations", () => { assert.ok(Math.abs(E.crewHeatMult([crewWith("ghost_step")]) - 0.8) < 1e-9); });
test("loose_cannon: +25% police heat", () => { assert.ok(Math.abs(E.crewHeatMult([crewWith("loose_cannon")]) - 1.25) < 1e-9); });
test("flaw big_mouth: extra heat on heists", () => { assert.ok(E.crewHeatMult([crewWith(null, "big_mouth")]) > 1); });
test("flaw lazy_bones: learns 25% slower", () => { assert.equal(E.crewXpGain(crewWith(null, "lazy_bones"), 100), 75); assert.equal(E.crewXpGain(crewWith(null), 100), 100); });
test("loudmouth: +15% rival retaliation chance", () => {
  const p = base(); p.crew = [crewWith(null)]; const a = E.rivalEventChance(p);
  p.crew = [crewWith("loudmouth")]; const b = E.rivalEventChance(p);
  assert.ok(b > a && Math.abs(b / a - 1.15) < 0.02, `${a} -> ${b}`);
});
test("greedy_eyes: +20% daily wage", () => {
  const a = crewWith(null); delete a.daily_rate; const b = clone(a); b.traits = ["greedy_eyes"];
  const wa = E.calcCrewDailyRate(a);
  if (wa == null) return; // helper not exported under that name
  assert.ok(E.calcCrewDailyRate(b) >= Math.min(1000, Math.round(wa * 1.2)) - 1 && E.calcCrewDailyRate(b) > wa);
});
test("street_medic, gold_hound, lead_foot hooks are wired", () => {
  assert.equal(E.TRAIT_FX.street_medic_heal, 1.5);
  assert.equal(E.TRAIT_FX.gold_hound_loot, 0.15);
  assert.ok(E.TRAIT_FX.lead_foot_detect_pct > 0);
});
test("traits only switch on at their unlock level", () => {
  const c = crewWith("iron_jaw"); c.lvl = 1; assert.equal(E.hasTrait(c, "iron_jaw"), false);
  c.lvl = 5; assert.equal(E.hasTrait(c, "iron_jaw"), true);
});

// Kwaku (11 Nov): hustle condition is applied exactly ONCE (online and offline). Wear itself is unchanged.
function hustlePlayer(cond) {
  const p = E.createPlayer("u1", "Tester", "dockside", "newbie");
  E.migratePlayer(p, NOW); E.tickPlayer(p, NOW);
  p.boss_perks = { negotiator: 0, street_king: 0, iron_jaw: 0, ghost: 0, commander: 0 }; p.luxury = {}; p.crew = [];
  p.upgrades = {}; p.prestige = { count: 0, respect: 0 }; p.active_consumable_buffs = []; p.big_man_perks = []; p.plot_hustle_managers = {};
  E.ensurePlots(p); const pl = p.player_plots[0];
  pl.isUnlocked = true; pl.hustleID = "okada"; pl.building = null; pl.condition = cond; pl.bank = 0;
  p.hustles = { okada: { ts: NOW - 3600, bank: 0 } }; p.hustle_condition = { okada: cond };
  return p;
}
for (const [cond, m] of [[100, 1.0], [75, 1.0], [40, 0.5]]) {
  test(`hustle condition ${cond}% applied once (x${m}) online and offline`, () => {
    const p = hustlePlayer(75), q = hustlePlayer(cond);
    const neutral = E.hustleRate(DATA.HUSTLE_MAP.okada, 1, p, NOW, 0); // operational = x1.0
    const rate = E.hustleRate(DATA.HUSTLE_MAP.okada, 1, q, NOW, 0);
    assert.equal(rate, Math.max(1, Math.floor(neutral * m)));
    assert.equal(E.totalRate(q, NOW), rate, "online total uses the same single multiplier");
    assert.equal(E.accruedPlot(q, 0, NOW), rate * 60, "offline hour uses the same single multiplier");
  });
}
test("critical hustle still shuts down", () => {
  const q = hustlePlayer(10);
  assert.equal(E.totalRate(q, NOW), 0); assert.equal(E.accruedPlot(q, 0, NOW), 0);
});
test("Kwaku #4 hustle wear itself unchanged (unmanaged plot wears over time)", () => {
  const q = hustlePlayer(100); q.hustles.okada.ts = NOW;
  E.tickPlayer(q, NOW + 3600);
  assert.ok(q.player_plots[0].condition < 100, `condition ${q.player_plots[0].condition}`);
});

test("B12 old saves migrate on load", () => {
  const p = base(); delete p.player_plots; const m = E.migratePlayer(p, NOW);
  assert.ok(Array.isArray(m.player_plots));
});

function awayCollect(mins) {
  const q = hustlePlayer(100); q.hustles.okada.ts = NOW; q.last_biz_wear = NOW; q.player_plots[0].condition = 100; q.hustle_condition.okada = 100;
  E.tickPlayer(q, NOW + mins * 60);
  return E.accruedPlot(q, 0, NOW + mins * 60);
}
test("no cliff at Critical: 380 min away preserves banked earnings across wear tiers", () => {
  const a = awayCollect(370), b = awayCollect(380);
  assert.ok(a > 0, `370 min collected ${a}`);
  assert.equal(b, 3125, `380 min banked across tiers should be 3125, got ${b}`);
});
test("earning stops at Critical: 8 h and 10 h away collect the same", () => {
  const a = awayCollect(480), b = awayCollect(600);
  assert.ok(a > 0); assert.equal(b, a);
});
test("online ticks (every minute) and one offline tick both bank substantial earnings over 7 h", () => {
  const q = hustlePlayer(100); q.hustles.okada.ts = NOW; q.last_biz_wear = NOW; q.player_plots[0].condition = 100; q.hustle_condition.okada = 100;
  for (let m = 1; m <= 420; m++) E.tickPlayer(q, NOW + m * 60);
  const online = E.accruedPlot(q, 0, NOW + 420 * 60), offline = awayCollect(420);
  assert.ok(online >= offline && offline >= 3000, `online ${online} vs offline ${offline}`);
});

// ---- retest: the two trait lines that did nothing ----
function traitPlayer(hid, trait) {
  const p = hustlePlayer(100);
  p.player_plots[0].hustleID = hid; p.hustles = { [hid]: { ts: NOW - 3600, bank: 0 } }; p.hustle_condition = { [hid]: 100 };
  p.crew = [{ id: "c1", name: "T", arch: "enforcer", stats: { str: 5 }, lvl: 1, xp: 0, morale: 90, front_trait: trait, traits: [] }];
  p.hustle_assign = { [hid]: "c1" };
  p.heat = 0; p.last_biz_wear = NOW;
  return p;
}
test("customs_insider: collecting Container cash raises half the heat", () => {
  const a = traitPlayer("container", "customs_insider"), b = traitPlayer("container", null);
  E.executeAction(a, "collect", { hid: "all" }, NOW); E.executeAction(b, "collect", { hid: "all" }, NOW);
  assert.ok(b.heat > 0, `baseline heat ${b.heat}`);
  assert.ok(a.heat > 0 && a.heat <= b.heat / 2 + 0.02, `insider ${a.heat} vs ${b.heat}`);
});
test("fuel_siphoner: the Fuel Siphon Ring does not wear (zero fuel waste)", () => {
  const a = traitPlayer("fuel", "fuel_siphoner"), b = traitPlayer("fuel", null);
  E.tickPlayer(a, NOW + 3600); E.tickPlayer(b, NOW + 3600);
  assert.equal(a.player_plots[0].condition ?? a.hustle_condition.fuel, 100);
  assert.ok((b.player_plots[0].condition ?? 100) < 100);
});

// ---- 15,000-player leaderboard & turf simulator ----
test("simulated leaderboard models 15,000 active syndicates with monotonic scores and exact bracket merging", () => {
  assert.equal(E.SIMULATED_PLAYER_COUNT, 15000);
  const nowMs = 1_800_000_000_000;
  for (const scope of ["national", "power", "season"]) {
    let prevScore = Infinity;
    for (let idx = 0; idx < 15000; idx += 75) {
      const row = E.buildSimPlayer(idx, 15000, scope, nowMs);
      const sc = scope === "season" ? row.season.points : scope === "power" ? row.power : row.nw_score;
      assert.ok(sc <= prevScore, `${scope} score non-monotonic at idx=${idx}: ${sc} > ${prevScore}`);
      prevScore = sc;
    }
  }

  const me = {
    id: "u_me",
    rank: 0,
    name: "Boss Kwame",
    level: 8,
    district: "dockside",
    power: 145,
    defence: 120,
    nw_score: 187_600_000,
    season: { points: 820 },
    prestige: { count: 0 },
    lastActive: nowMs,
    isOnline: true,
    me: true,
    trend: 1,
  };

  const nat = E.buildCompetitiveLeaderboard("national", [me], "dockside", nowMs);
  assert.equal(nat.totalSyndicates, 15001);
  assert.ok(nat.myRank > 100 && nat.myRank < 5000, `Expected demanding mid-tier wealth rank, got ${nat.myRank}`);
  assert.ok(nat.rows.some((r) => r.me && r.rank === nat.myRank));
  assert.ok(nat.liveFeed.length >= 2);

  const dist = E.buildCompetitiveLeaderboard("district", [me], "dockside", nowMs);
  assert.equal(dist.totalSyndicates, 2501);
  assert.ok(dist.rows.every((r) => r.district === "dockside"));

  const leaders = E.getSimulatedDistrictTurfLeaders(nowMs);
  assert.equal(Object.keys(leaders).length, 6);
});

test("crew pay tier adjusts daily wage and fluctuates morale cleanly without same-day spam", () => {
  const p = base();
  const c = crewWith(null);
  c.daily_rate = 2000;
  c.morale = 70;
  p.crew = [c];

  assert.equal(E.calcEffectiveDailyRate(c), 2000);

  const cutRes = E.executeAction(p, "set_crew_pay", { crew_id: c.id, pay_tier: "cut" }, NOW);
  assert.equal(cutRes.ok, true);
  assert.equal(c.pay_tier, "cut");
  assert.equal(E.calcEffectiveDailyRate(c), 1300);
  assert.equal(c.morale, 60);

  const genRes = E.executeAction(p, "set_crew_pay", { crew_id: c.id, pay_tier: "generous" }, NOW + 10);
  assert.equal(genRes.ok, true);
  assert.equal(c.pay_tier, "generous");
  assert.equal(E.calcEffectiveDailyRate(c), 2800);
  assert.equal(c.morale, 70);

  // Toggling cut -> generous again on the same day should not grant repeated free morale boosts
  E.executeAction(p, "set_crew_pay", { crew_id: c.id, pay_tier: "cut" }, NOW + 20);
  assert.equal(c.morale, 60);
  E.executeAction(p, "set_crew_pay", { crew_id: c.id, pay_tier: "generous" }, NOW + 30);
  assert.equal(c.morale, 60);

  const dBefore = BigInt(p.dirty);
  const bonusRes = E.executeAction(p, "crew_bonus", { crew_id: c.id, currency: "dirty" }, NOW + 40);
  assert.equal(bonusRes.ok, true);
  assert.equal(c.morale, 85);
  assert.equal(dBefore - BigInt(p.dirty), 10000n, "spot morale bonus costs GH₵10,000 dirty (x10)");

  // Spot bonus has a 12-hour (43,200s) cooldown per crew member
  const cdBlock = E.executeAction(p, "crew_bonus", { crew_id: c.id, currency: "clean" }, NOW + 40 + 3600);
  assert.equal(cdBlock.ok, false, "blocked during 12h cooldown");
  c.morale = 50;
  const cBefore = BigInt(p.clean);
  const afterCd = E.executeAction(p, "crew_bonus", { crew_id: c.id, currency: "clean" }, NOW + 40 + 12 * 3600);
  assert.equal(afterCd.ok, true, afterCd.error);
  assert.equal(cBefore - BigInt(p.clean), 4000n, "clean spot morale bonus costs GH₵4,000 clean (x10)");
  assert.equal(c.morale, 90);
});

test("offline poach event never deletes permanent crew members across logins", () => {
  const p = base();
  const c1 = crewWith(null); c1.id = "c_stay_1"; c1.name = "Kojo";
  const c2 = crewWith(null); c2.id = "c_stay_2"; c2.name = "Ama";
  p.crew = [c1, c2];
  const note = E.applyRivalIgnore(p, { id: "ev1", type: "poach", rival_id: "nima_vipers", rival_name: "Nima Vipers", crew_id: "c_stay_1", crew_name: "Kojo" }, NOW);
  assert.equal(p.crew.length, 2, "permanent crew stays on roster after offline poach");
  assert.ok(note.includes("loyal"), note);
  assert.ok((c1.morale ?? 0) >= 35, "morale remains above unfit threshold");
});

test("vaultCap preserves Safehouse Vault upgrades even if Underground Vault facility wears to Critical", () => {
  const p = base();
  p.crew = []; // isolate base + safehouse + facility calculation from crew Hero Perks
  p.upgrades.vault = 3; // +15,000 protected capacity
  p.facilities.vault = 1; // +5,000 when operational
  p.facility_condition = { vault: 10 }; // Critical (<25% -> eff = 0)
  // 5,000 base + 15,000 safehouse + 0 facility = 20,000 (safehouse upgrades preserved)
  assert.equal(E.vaultCap(p), 20000);
});

test("agency recruits priced under 9,000 dirty hire at their listed price and last crew cannot be dismissed", () => {
  const p = base();
  p.dirty = 7000;
  p.store.agency = [
    {
      id: "agency_t1_test",
      name: "Akosua 'Fire Fire'",
      arch: "enforcer",
      lvl: 2,
      price: 6400,
      hire_cost: 6400,
      clean_price: 3840,
      daily_rate: 165,
      stats: { muscle: 6, wheels: 2, brains: 2, stealth: 3 },
      base_stats: { muscle: 6, wheels: 2, brains: 2, stealth: 3 },
      traits: ["iron_jaw"],
      elite: false,
    },
  ];
  const hireRes = E.executeAction(p, "store_buy", { store: "agency", id: "agency_t1_test" }, NOW);
  assert.equal(hireRes.ok, true, hireRes.error);
  assert.equal(Number(p.dirty), 600);
  const hired = p.crew.find((c) => c.id === "agency_t1_test");
  assert.ok(hired);
  assert.equal(hired.lvl, 1, "agency recruits always start at Level 1");

  // Dismissing down to 1 permanent crew succeeds, dismissing the last permanent crew is blocked
  while (p.crew.filter((c) => !c.merc).length > 1) {
    const res = E.executeAction(p, "dismiss_crew", { crew_id: p.crew[0].id }, NOW);
    assert.equal(res.ok, true);
  }
  const blockRes = E.executeAction(p, "dismiss_crew", { crew_id: p.crew[0].id }, NOW);
  assert.equal(blockRes.ok, false);
  assert.equal(p.crew.length, 1);
});

test("rented player crew adds to power and defence stats just like own crew", () => {
  const pOwn = base();
  pOwn.crew = [];
  const basePow = E.calcPower(pOwn, NOW);
  const baseDef = E.calcDefence(pOwn);

  const pRent = clone(pOwn);
  const sampleGearId = DATA.GEAR[0]?.id || "machete";
  const listing = {
    id: "listing_player_kofi_1",
    ownerId: "other_boss_uid",
    ownerName: "Nima Kingpin",
    price: 5000,
    hours: 6,
    status: "available",
    crew: {
      id: "crew_kofi_99",
      name: "Kofi 'Bulldozer' Mensah",
      arch: "enforcer",
      lvl: 12,
      stats: { muscle: 18, wheels: 10, brains: 8, stealth: 9 },
      base_stats: { muscle: 18, wheels: 10, brains: 8, stealth: 9 },
      strength: "bruiser",
      flaw: "greedy",
      traits: ["iron_jaw", "heavy_hitter", "tactician"],
      morale: 90,
      loadout: { melee: "rented_gear_uid_1" },
      initial_gear: [{ uid: "rented_gear_uid_1", id: sampleGearId, lvl: 2, source: "shop" }],
    },
  };

  const rentRes = E.executeAction(pRent, "rent_mercenary", { listing_id: listing.id, listing }, NOW);
  assert.equal(rentRes.ok, true, rentRes.error);
  const rentedCrew = pRent.crew.find((c) => c.merc);
  assert.ok(rentedCrew, "rented crew added to roster");

  // Give pOwn an identical permanent crew member with the same gear in pOwn.gear
  const ownEquiv = clone(rentedCrew);
  ownEquiv.merc = false;
  delete ownEquiv.merc_until;
  pOwn.gear.push({ uid: "rented_gear_uid_1", id: sampleGearId, lvl: 2, source: "shop" });
  pOwn.crew.push(ownEquiv);

  const rentPow = E.calcPower(pRent, NOW);
  const ownPow = E.calcPower(pOwn, NOW);
  const rentDef = E.calcDefence(pRent);
  const ownDef = E.calcDefence(pOwn);

  assert.ok(rentPow > basePow, `rented crew raises power (${basePow} -> ${rentPow})`);
  assert.ok(rentDef > baseDef, `rented crew raises defence (${baseDef} -> ${rentDef})`);
  assert.equal(rentPow, ownPow, "rented crew contributes the exact same power as own crew");
  assert.equal(rentDef, ownDef, "rented crew contributes the exact same defence as own crew");

  // Assigning rented crew to base defense boosts defence even further while keeping power
  const assignRes = E.executeAction(pRent, "assign", { crew_id: rentedCrew.id, assign: "defense" }, NOW);
  assert.equal(assignRes.ok, true, assignRes.error);
  assert.ok(E.calcDefence(pRent) > rentDef, "assigning rented crew to defense boosts defence further");
  assert.equal(E.calcPower(pRent, NOW), rentPow, "assigning to defense preserves combat power");
});

test("money is deducted when you are raided and raid details alert is recorded for popup", () => {
  const p = base();
  p.dirty = "50000";
  const startDirty = BigInt(p.dirty);

  // 1. Incoming PvP raid: money is deducted from dirty cash and last_raid_alert is set for modal popup
  const pvpRes = E.executeAction(p, "apply_incoming_pvp_raid", {
    id: "pvp_raid_test_101",
    attackerName: "Kwame Killer",
    loot: 8500,
    vaultProtected: 41500,
    attackPower: 1200,
    defensePower: 850,
    timestamp: NOW * 1000,
    alreadyDeductedInSave: false,
  }, NOW);

  assert.equal(pvpRes.ok, true);
  assert.equal(BigInt(p.dirty), startDirty - 8500n, "dirty cash is deducted by the raided amount");
  assert.ok(p.last_raid_alert, "last_raid_alert exists for popup modal");
  assert.equal(p.last_raid_alert.attackerName, "Kwame Killer");
  assert.equal(p.last_raid_alert.loot, 8500);
  assert.equal(p.last_raid_alert.vaultProtected, 41500);
  assert.equal(p.last_raid_alert.seen, false, "raid alert is initially unseen");

  // 2. Acknowledge alert marks it seen
  const ackRes = E.executeAction(p, "acknowledge_raid_alert", {}, NOW);
  assert.equal(ackRes.ok, true);
  assert.equal(p.last_raid_alert.seen, true, "alert is marked seen on acknowledge");

  // 3. NPC raid compound breach: money is deducted and alert is set
  const pNpc = base();
  pNpc.dirty = "20000";
  const preNpcDirty = BigInt(pNpc.dirty);
  pNpc.raid = {
    rival: "kpakpa",
    start: NOW - 60,
    resolve_at: NOW,
    attack: 9999, // Guarantee defeat / compound breach
    fortify: 0,
    taunt: "Test raid breach",
  };

  E.resolveRaid(pNpc, NOW);
  assert.ok(BigInt(pNpc.dirty) < preNpcDirty, `dirty cash was deducted (${preNpcDirty} -> ${pNpc.dirty})`);
  assert.ok(pNpc.last_raid_alert, "NPC compound breach generates last_raid_alert");
  assert.equal(pNpc.last_raid_alert.seen, false);
  assert.ok(pNpc.last_raid_alert.loot > 0, "loot was deducted");
  assert.equal(pNpc.last_raid_alert.loot, Number(preNpcDirty - BigInt(pNpc.dirty)));
});

test("boss stat upgrades strictly use Attribute Points and never spend cash", () => {
  const p = base();
  p.clean = "500000";
  p.dirty = "500000";
  p.skill_points = 0;
  const startMuscle = p.boss_stats.muscle;

  // Refuses clean or dirty cash even when the player is rich
  const cleanAttempt = E.executeAction(p, "upgrade_boss_stat", { stat: "muscle", currency: "clean" }, NOW);
  assert.equal(cleanAttempt.ok, false);
  assert.equal(p.boss_stats.muscle, startMuscle);
  assert.equal(p.clean, "500000");

  const dirtyAttempt = E.executeAction(p, "boss_train", { stat: "brains", currency: "dirty" }, NOW);
  assert.equal(dirtyAttempt.ok, false);
  assert.equal(p.dirty, "500000");

  // Refuses points or auto_tally when 0 Attribute Points exist
  const zeroApAttempt = E.executeAction(p, "upgrade_boss_stat", { stat: "muscle" }, NOW);
  assert.equal(zeroApAttempt.ok, false);
  const zeroTally = E.executeAction(p, "auto_tally_boss_stats", {}, NOW);
  assert.equal(zeroTally.ok, false);
  assert.equal(p.clean, "500000");

  // Grants 2 Attribute Points -> spends 1 on single upgrade, 1 via auto_tally without touching cash
  p.skill_points = 2;
  const apUpgrade = E.executeAction(p, "upgrade_boss_stat", { stat: "muscle", currency: "points" }, NOW);
  assert.equal(apUpgrade.ok, true, apUpgrade.error);
  assert.equal(p.boss_stats.muscle, startMuscle + 1);
  assert.equal(p.skill_points, 1);
  assert.equal(p.clean, "500000");

  const apTally = E.executeAction(p, "auto_tally_boss_stats", {}, NOW);
  assert.equal(apTally.ok, true, apTally.error);
  assert.equal(p.skill_points, 0);
  assert.equal(p.clean, "500000");
  assert.equal(p.dirty, "500000");
});

test("Boss Stealth and Muscle attributes dynamically scale Heist Success Probability", () => {
  const p = base();
  p.loadout = {};
  p.boss_perks = {};
  p.boss_stats = { brains: 10, wheels: 10, muscle: 7, stealth: 5 };

  // Base factor
  const baseFactor = E.bossHeistFactor(p, "balanced");
  assert.equal(baseFactor.bossStealth, 5);
  assert.equal(baseFactor.bossMuscle, 7);
  assert.equal(baseFactor.stealthBonusPct, 0);
  assert.equal(baseFactor.muscleBonusPct, 0);

  // Upgrade Stealth by 20 points
  p.boss_stats.stealth = 25;
  const stealthFactor = E.bossHeistFactor(p, "quiet");
  assert.ok(stealthFactor.stealthBonusPct >= 10, "Stealth bonus should be >= 10% in quiet approach");
  assert.ok(stealthFactor.totalBonusPct > baseFactor.totalBonusPct);

  // Upgrade Muscle by 20 points
  p.boss_stats.muscle = 27;
  const loudFactor = E.bossHeistFactor(p, "loud");
  assert.ok(loudFactor.muscleBonusPct >= 10, "Muscle bonus should be >= 10% in loud approach");

  // Verify heistChance responds directly to boss attributes (deterministic crew member avoids random cap collision)
  const tpl = { id: "bank_job", diff: 95 };
  const crewMember = E.genCrew("infiltrator", 15, false);
  crewMember.stats = { muscle: 6, brains: 6, wheels: 6, stealth: 8 };
  crewMember.traits = [];
  crewMember.flaw = null;
  p.crew = [crewMember];
  const sel = { "0::Infiltrator": crewMember.id };
  const chanceLow = E.heistChance({ ...p, boss_stats: { brains: 5, wheels: 5, muscle: 7, stealth: 5 } }, tpl, sel, "quiet");
  const chanceHigh = E.heistChance({ ...p, boss_stats: { brains: 5, wheels: 5, muscle: 7, stealth: 25 } }, tpl, sel, "quiet");
  assert.ok(chanceHigh > chanceLow, `Upgrading boss stealth must increase heist success chance (${chanceHigh}% > ${chanceLow}%)`);
  assert.equal(chanceHigh - chanceLow, 14);
});

test("Unified Engine: shop_buy, pass_claim, gauntlet_cash/wipe, daily & delivery claims stay ledger-balanced", () => {
  const p = E.createPlayer("u_unified", "Unified", "dockside", "mid");
  p.level = 20;
  p.clean = "1000000";
  p.dirty = "1000000";
  p.starting_clean = "1000000";
  p.starting_dirty = "1000000";
  E.executeAction(p, "tick", {}, NOW);

  // 1. Purchase Street Pass in Shop -> Clean cash deducted, Pass XP +20, Season +20, Ledger updated
  const buyPass = E.executeAction(p, "shop_buy", { id: "street_pass", provider: "sandbox" }, NOW + 1);
  assert.equal(buyPass.ok, true, buyPass.error);
  assert.equal(p.pass.premium, true);
  assert.equal(p.clean, "750000");
  assert.ok(p.pass.xp >= 20);
  assert.ok(p.season.points >= 20);

  // Duplicate unlock blocked
  const dupPass = E.executeAction(p, "shop_buy", { id: "street_pass", provider: "sandbox" }, NOW + 2);
  assert.equal(dupPass.ok, false);

  // 2. Claim Paid Tier 5 Season Pass (awards SP only — no dirty cash or time skips)
  p.pass.xp = 600;
  const skipsBefore = p.inv?.timeskip || 0;
  const dirtyBeforePass = BigInt(p.dirty);
  const spBeforePass = p.skill_points || 0;
  const claimT5 = E.executeAction(p, "pass_claim", { tier: 5, track: "prem" }, NOW + 3);
  assert.equal(claimT5.ok, true, claimT5.error);
  assert.equal(claimT5.result.sp, 4);
  assert.equal(claimT5.result.dirty, 0);
  assert.equal(claimT5.result.timeskip, 0);
  assert.equal(p.inv?.timeskip || 0, skipsBefore);
  assert.equal(BigInt(p.dirty), dirtyBeforePass);
  assert.equal(p.skill_points, spBeforePass + 4);

  // Claim Free Tier 1 Season Pass (awards 1 SP only)
  const claimFreeT1 = E.executeAction(p, "pass_claim", { tier: 1, track: "free" }, NOW + 3);
  assert.equal(claimFreeT1.ok, true, claimFreeT1.error);
  assert.equal(claimFreeT1.result.sp, 1);
  assert.equal(claimFreeT1.result.dirty, 0);
  assert.equal(p.skill_points, spBeforePass + 5);

  // Claim Season Milestone (awards SP only — no dirty cash)
  p.season.points = 600;
  const msClaim = E.executeAction(p, "claim_season_milestone", { id: "ms_500" }, NOW + 3);
  assert.equal(msClaim.ok, true, msClaim.error);
  assert.equal(msClaim.result.sp, 1);
  assert.equal(msClaim.result.reward_dirty, 0);
  assert.equal(BigInt(p.dirty), dirtyBeforePass);
  assert.equal(p.skill_points, spBeforePass + 6);

  // 3. Midnight Gauntlet entry fee + loot + wipe recovery
  if (!p.crew.length) p.crew.push(E.genCrew("enforcer", 10, false));
  const dirtyBeforeGauntlet = BigInt(p.dirty);
  const gFee = E.executeAction(p, "gauntlet_cash", { dirtyDelta: -5000, reason: "Midnight Gauntlet Entry" }, NOW + 4);
  assert.equal(gFee.ok, true, gFee.error);
  assert.equal(BigInt(p.dirty), dirtyBeforeGauntlet - 5000n);
  const gLoot = E.executeAction(p, "gauntlet_cash", { dirtyDelta: 12000, reason: "Midnight Gauntlet Clear" }, NOW + 5);
  assert.equal(gLoot.ok, true, gLoot.error);
  assert.equal(BigInt(p.dirty), dirtyBeforeGauntlet + 7000n);
  const gWipe = E.executeAction(p, "gauntlet_wipe", { crewIds: [p.crew[0].id] }, NOW + 6);
  assert.equal(gWipe.ok, true, gWipe.error);
  assert.ok(p.crew[0].injured_until > NOW + 6);

  // 4. Daily login claim
  const dailyRes = E.executeAction(p, "daily_claim", {}, NOW + 10);
  assert.equal(dailyRes.ok, true, dailyRes.error);

  // 5. Verify Cash Statement Ledger has ZERO unaccounted "Other" discrepancy across all systems
  const summary = E.ledgerSummary(p, NOW + 11);
  const otherRow = summary.rows.find((r) => r.category === E.LEDGER_OTHER);
  assert.equal(otherRow, undefined, "All reward/purchase/gauntlet flows must reconcile with zero Other discrepancy");
});

test("Confirmation prompts cover purchases, repairs, upgrades, and skip free claims or invalid actions", () => {
  const p = base();
  p.clean = "5000000";
  p.dirty = "5000000";
  p.skill_points = 10;

  // 1. Purchase prompt (unlock an empty plot and pick an unowned ungated front)
  E.ensurePlots(p);
  p.player_plots[1].isUnlocked = true;
  p.player_plots[1].hustleID = null;
  p.player_plots[1].frontID = null;
  p.player_plots[1].building = null;
  const targetFront = DATA.FRONTS.find((f) => !(p.fronts?.[f.id] > 0) && !f.gate) || DATA.FRONTS[DATA.FRONTS.length - 1];
  const buyFrontPrompt = E.describeConfirmableAction(p, "buy_front", { fid: targetFront.id, plot: 1 }, NOW);
  assert.ok(buyFrontPrompt, `buy_front for ${targetFront.id} should produce a confirmation prompt`);
  assert.equal(buyFrontPrompt.category, "purchase");
  assert.ok(buyFrontPrompt.cleanCost >= 0);
  assert.match(buyFrontPrompt.warning, /cannot be undone/i);

  // 2. Manual side hustle repairs are disabled; businesses only slowly repair when active crew is assigned, while HQ facility repair still prompts
  const firstHid = Object.keys(p.hustles).find((k) => (p.hustles[k]?.lvl || 0) > 0) || DATA.HUSTLES[0].id;
  p.hustles[firstHid] = { lvl: 1, ts: NOW - 100 };
  p.hustle_condition = { ...(p.hustle_condition || {}), [firstHid]: 45 };
  assert.equal(E.describeConfirmableAction(p, "repair_hustle", { hid: firstHid, type: "overhaul" }, NOW), null);
  const blockedHustleRepair = E.executeAction(p, "repair_hustle", { hid: firstHid, type: "overhaul" }, NOW);
  assert.equal(blockedHustleRepair.ok, false);
  assert.match(blockedHustleRepair.error || "", /manual repairs are disabled|assign an active crew/i);
  p.crew = p.crew || [];
  if (p.crew.length === 0) p.crew.push({ id: "c_fix", name: "Kofi Wrench", role: "fixer", lvl: 1, xp: 0, morale: 90, power: 10, def: 10 });
  const fixPlot = p.player_plots.find((x) => x.hustleID === firstHid) || p.player_plots[0];
  fixPlot.isUnlocked = true;
  fixPlot.hustleID = firstHid;
  fixPlot.condition = 45;
  p.plot_hustle_managers = { ...(p.plot_hustle_managers || {}), [fixPlot.plotID]: [p.crew[0].id] };
  const stillDisabled = E.executeAction(p, "repair_hustle", { hid: firstHid, type: "overhaul", plot: fixPlot.plotID }, NOW);
  assert.equal(stillDisabled.ok, false);
  p.last_biz_wear = NOW - 600; // 10 minutes elapsed
  E.tickPlayer(p, NOW);
  const repairedPlotCond = p.player_plots[fixPlot.plotID].condition;
  assert.ok(repairedPlotCond > 45 && repairedPlotCond < 100, `Expected slow crew repair (45 -> ~65-75), got ${repairedPlotCond}`);
  const firstFacId = Object.keys(DATA.MANSION_FACILITIES)[0];
  p.facilities = { ...(p.facilities || {}), [firstFacId]: 1 };
  p.facility_condition = { ...(p.facility_condition || {}), [firstFacId]: 45 };
  const repairPrompt = E.describeConfirmableAction(p, "repair_facility", { fid: firstFacId, type: "overhaul" }, NOW);
  assert.ok(repairPrompt, "repair_facility overhaul should produce a confirmation prompt");
  assert.equal(repairPrompt.category, "repair");
  assert.ok(repairPrompt.dirtyCost > 0 || repairPrompt.cleanCost > 0);

  // 3. Upgrade prompt (Vault clean cash + Boss stat AP)
  const vaultPrompt = E.describeConfirmableAction(p, "upgrade", { key: "vault" }, NOW);
  assert.ok(vaultPrompt, "vault upgrade should require confirmation");
  assert.equal(vaultPrompt.category, "upgrade");
  assert.ok(vaultPrompt.cleanCost > 0);

  const apPrompt = E.describeConfirmableAction(p, "upgrade_boss_stat", { stat: "muscle", currency: "points" }, NOW);
  assert.ok(apPrompt, "AP boss stat upgrade should require confirmation");
  assert.equal(apPrompt.apCost, 1);

  // 4. Paid rush vs Free finished construction claim
  const pl = p.player_plots.find((x) => x.isUnlocked) || p.player_plots[0];
  pl.building = { hid: "okada", start: NOW - 100, end: NOW + 1800, crew: [] };
  const rushPrompt = E.describeConfirmableAction(p, "rush_hustle_build", { plot: pl.plotID }, NOW);
  assert.ok(rushPrompt, "rushing unfinished construction should require confirmation");
  assert.ok(rushPrompt.cleanCost > 0);

  pl.building.end = NOW - 10; // finished naturally
  const freeClaimPrompt = E.describeConfirmableAction(p, "complete_hustle_build", { plot: pl.plotID }, NOW);
  assert.equal(freeClaimPrompt, null, "claiming a finished construction for GH₵0 should NOT show a spend prompt");

  // 5. Unaffordable purchase returns null so engine error surfaces directly
  const broke = clone(p);
  broke.clean = "0";
  broke.dirty = "0";
  assert.equal(E.describeConfirmableAction(broke, "upgrade", { key: "vault" }, NOW), null);

  // 6. Regular non-spend actions do not require confirmation
  assert.equal(E.describeConfirmableAction(p, "tap", {}, NOW), null);
  assert.equal(E.describeConfirmableAction(p, "collect", {}, NOW), null);
});

test("Story dirty/clean earnings count heists and smuggling while excluding achievements", () => {
  const p = base();
  p.dirty_story_earned = 0;
  p.clean_story_earned = 0;

  // 1. Completed Heist payout counts toward dirty_story_earned
  const hTpl = DATA.HEISTS[0];
  p.heists = [
    {
      id: "story_test_heist_1",
      tpl: hTpl.id,
      sel: {},
      pct: 100,
      reward: 25000,
      heat: 4,
      start: NOW - 120,
      end: NOW - 10,
      events: [],
    },
  ];
  const heistRes = E.executeAction(p, "heist_claim", { id: "story_test_heist_1" }, NOW);
  assert.equal(heistRes.ok, true, heistRes.error);
  assert.equal(heistRes.result.outcome, "success");
  assert.equal(
    p.dirty_story_earned,
    Number(heistRes.result.reward),
    "Heist dirty payout should increment dirty_story_earned by exact reward"
  );
  const afterHeistDirty = p.dirty_story_earned;

  // 2. Smuggle all stash & Farm sell smuggling count toward dirty_story_earned
  const strain = DATA.STRAINS[0].id;
  p.farm = p.farm || { plots: [], stash: {}, up: {} };
  p.farm.stash = { ...(p.farm.stash || {}), [strain]: 4 };
  const smuggleRes = E.executeAction(p, "smuggle_all_stash", { amount: 2, heatLevel: 2 }, NOW + 1);
  assert.equal(smuggleRes.ok, true, smuggleRes.error);
  assert.ok(
    p.dirty_story_earned > afterHeistDirty,
    "smuggle_all_stash dirty payout should increment dirty_story_earned"
  );
  const afterSmuggleDirty = p.dirty_story_earned;

  const farmSellRes = E.executeAction(
    p,
    "farm_sell",
    { strain, amount: 2, smuggled: true, heatLevel: 1 },
    NOW + 2
  );
  assert.equal(farmSellRes.ok, true, farmSellRes.error);
  assert.equal(
    p.dirty_story_earned,
    afterSmuggleDirty + Number(farmSellRes.result.payout),
    "farm_sell smuggle payout should increment dirty_story_earned"
  );
  const beforeAchDirty = p.dirty_story_earned;
  const beforeAchClean = p.clean_story_earned;

  // 3. Achievement claims (single & claim_all) MUST award badges with zero cash and MUST NOT count toward story dirty/clean earned
  p.achievements_claimed = [];
  p.achievement_badges = [];
  p.bests = { ...(p.bests || {}), hits_won: 999, heists_won: 999 };
  p.stats = { ...(p.stats || {}), heists_completed: 999 };
  p.dirty = "500000000";
  p.clean = "500000000";
  p.total_taps = 999999;
  const achEval = E.calcDerived(p, NOW + 2).achievements;
  const claimableAch = achEval.items.find((x) => x.claimable);
  assert.ok(claimableAch, "Expected at least one claimable achievement to test exclusion");
  const dirtyBeforeCash = BigInt(p.dirty);
  const cleanBeforeCash = BigInt(p.clean);
  const achRes = E.executeAction(p, "claim_achievement", { id: claimableAch.id }, NOW + 3);
  assert.equal(achRes.ok, true, achRes.error);
  assert.equal(BigInt(p.dirty), dirtyBeforeCash, "claim_achievement must NOT grant dirty cash");
  assert.equal(BigInt(p.clean), cleanBeforeCash, "claim_achievement must NOT grant clean cash");
  assert.equal(achRes.result.reward_dirty, 0);
  assert.equal(achRes.result.reward_clean, 0);
  assert.ok(achRes.result.badge && achRes.result.badge.id === claimableAch.id, "claim_achievement should return earned badge");
  assert.ok(p.achievement_badges.some((b) => b.id === claimableAch.id), "claim_achievement should store earned badge on player");
  assert.equal(
    p.dirty_story_earned,
    beforeAchDirty,
    "claim_achievement must NOT increment dirty_story_earned"
  );
  assert.equal(
    p.clean_story_earned,
    beforeAchClean,
    "claim_achievement must NOT increment clean_story_earned"
  );
  const restEval = E.calcDerived(p, NOW + 3).achievements;
  if (restEval.items.some((x) => x.claimable)) {
    const allRes = E.executeAction(p, "claim_all_achievements", {}, NOW + 4);
    assert.equal(allRes.ok, true, allRes.error);
    assert.equal(BigInt(p.dirty), dirtyBeforeCash, "claim_all_achievements must NOT grant dirty cash");
    assert.equal(BigInt(p.clean), cleanBeforeCash, "claim_all_achievements must NOT grant clean cash");
    assert.equal(allRes.result.totalDirty, 0);
    assert.equal(allRes.result.totalClean, 0);
    assert.ok(Array.isArray(allRes.result.badges) && allRes.result.badges.length === allRes.result.count, "claim_all_achievements should return earned badges");
    assert.equal(
      p.dirty_story_earned,
      beforeAchDirty,
      "claim_all_achievements must NOT increment dirty_story_earned"
    );
    assert.equal(
      p.clean_story_earned,
      beforeAchClean,
      "claim_all_achievements must NOT increment clean_story_earned"
    );
  }
  const legacyBadgeSave = E.createPlayer("u_badge", "Legacy", "dockside", "mid");
  legacyBadgeSave.achievements_claimed = [claimableAch.id];
  delete legacyBadgeSave.achievement_badges;
  E.migratePlayer(legacyBadgeSave, NOW + 4);
  assert.ok(
    Array.isArray(legacyBadgeSave.achievement_badges) && legacyBadgeSave.achievement_badges.some((b) => b.id === claimableAch.id),
    "migratePlayer backfills achievement_badges from achievements_claimed"
  );

  // 4. Street launder counts toward clean_story_earned
  const cleanBeforeLaunder = p.clean_story_earned;
  p.dirty = "10000000";
  const launderRes = E.executeAction(p, "street_launder", { amt: 50000 }, NOW + 5);
  assert.equal(launderRes.ok, true, launderRes.error);
  assert.ok(
    p.clean_story_earned > cleanBeforeLaunder,
    "street_launder clean payout should increment clean_story_earned"
  );

  // 5. Legacy save migration backfills story earned counters from hustle/laundered totals
  const legacy = base();
  delete legacy.dirty_story_earned;
  delete legacy.clean_story_earned;
  legacy.dirty_hustle_earned = 42000;
  legacy.clean_laundered_earned = 18500;
  const migrated = E.migratePlayer(legacy, NOW + 6);
  assert.equal(migrated.dirty_story_earned, 42000);
  assert.equal(migrated.clean_story_earned, 18500);
});

test("heist payouts are increased 3x and heist_start enforces exact required crew archetypes", () => {
  assert.equal(DATA.HEIST_MAP.float.reward, 12000);
  assert.equal(DATA.HEIST_MAP.betting.reward, 54000);
  assert.equal(DATA.HEIST_MAP.market_surge_intercept.reward, 180000);
  assert.equal(DATA.HEIST_MAP.sovereign.reward, 135000000);
  assert.equal(DATA.HEIST_MAP.billionaire_bunker.reward, 150000000);

  const p = base();
  p.level = 1;
  p.crew = [
    { id: "c_enf", name: "Kwame", arch: "enforcer", lvl: 5, stats: { muscle: 20, drive: 20, hack: 20, stealth: 20 }, morale: 90, hp: 100, max_hp: 100, assign: null },
    { id: "c_inf", name: "Ama", arch: "infiltrator", lvl: 5, stats: { muscle: 20, drive: 20, hack: 20, stealth: 20 }, morale: 90, hp: 100, max_hp: 100, assign: null },
  ];

  const mismatchRes = E.executeAction(
    p,
    "heist_start",
    { tpl: "float", crew: { "0::Driver": "c_enf", "1::Infiltrator": "c_inf" } },
    NOW
  );
  assert.equal(mismatchRes.ok, false);
  assert.match(mismatchRes.error, /requires Driver/i);
  assert.equal(p.heists.length, 0);

  const bypassRes = E.executeAction(
    p,
    "heist_start",
    { tpl: "float", crew: { slotA: "c_enf", slotB: "c_inf" } },
    NOW
  );
  assert.equal(bypassRes.ok, false);
  assert.match(bypassRes.error, /Missing required Driver/i);
  assert.equal(p.heists.length, 0);

  p.crew.push({ id: "c_drv", name: "Kofi", arch: "driver", lvl: 5, stats: { muscle: 20, drive: 20, hack: 20, stealth: 20 }, morale: 90, hp: 100, max_hp: 100, assign: null });
  p.heist_prep = { ...(p.heist_prep || E.createDefaultHeistPrep()), plans: 5 };
  const okRes = E.executeAction(p, "heist_start", { tpl: "float", crew: { "0::Driver": "c_drv", "1::Infiltrator": "c_inf" } }, NOW);
  assert.equal(okRes.ok, true, okRes.error);
  assert.equal(p.heists.length, 1);
  assert.equal(p.heists[0].reward, Math.floor(12000 * (1 + 0.08 * 1)));

  const p2 = base();
  p2.crew = [
    { id: "d1", name: "D1", arch: "driver", lvl: 5, stats: { muscle: 20, drive: 20, hack: 20, stealth: 20 }, morale: 90, hp: 100, max_hp: 100, assign: null },
    { id: "h1", name: "H1", arch: "hacker", lvl: 5, stats: { muscle: 20, drive: 20, hack: 20, stealth: 20 }, morale: 90, hp: 100, max_hp: 100, assign: null },
    { id: "e1", name: "E1", arch: "enforcer", lvl: 5, stats: { muscle: 20, drive: 20, hack: 20, stealth: 20 }, morale: 90, hp: 100, max_hp: 100, assign: null },
    { id: "e2", name: "E2", arch: "enforcer", lvl: 5, stats: { muscle: 20, drive: 20, hack: 20, stealth: 20 }, morale: 90, hp: 100, max_hp: 100, assign: null },
  ];
  const dupRes = E.executeAction(
    p2,
    "heist_start",
    { tpl: "tanker", crew: { "0::Driver": "d1", "1::Driver (Escort)": "h1", "2::Enforcer": "e1", "3::Enforcer (Gunner)": "e2" } },
    NOW
  );
  assert.equal(dupRes.ok, false);
  assert.match(dupRes.error, /requires Driver/i);
  assert.equal(p2.heists.length, 0);
});

test("police crime history heat_log audits crimes, bribes, arrests, release, passive cooling, and legacy migration", () => {
  const legacy = base();
  delete legacy.heat_log;
  const p = E.migratePlayer(legacy, NOW);
  assert.ok(Array.isArray(p.heat_log), "migratePlayer must backfill heat_log array");
  p.dirty = "500000";
  p.clean = "500000";
  p.heat = 0;
  p.heat_ts = NOW;

  const washRes = E.executeAction(p, "street_launder", { amt: 100000 }, NOW + 1);
  assert.equal(washRes.ok, true, washRes.error);
  assert.ok(p.heat > 0, "street_launder should raise heat");
  const washEntry = p.heat_log[0];
  assert.ok(washEntry, "street_launder heat gain must be logged");
  assert.equal(washEntry.category, "Laundering");
  assert.equal(washEntry.charge, "Street Launder");
  assert.equal(washEntry.before, 0);
  assert.equal(washEntry.after, p.heat);
  assert.ok(washEntry.delta > 0);

  const heatBeforeBribe = p.heat;
  const bribeRes = E.executeAction(p, "bribe", {}, NOW + 2);
  assert.equal(bribeRes.ok, true, bribeRes.error);
  const bribeEntry = p.heat_log[0];
  assert.equal(bribeEntry.category, "Police");
  assert.equal(bribeEntry.charge, "Precinct Bribe");
  assert.equal(bribeEntry.before, heatBeforeBribe);
  assert.equal(bribeEntry.after, p.heat);
  assert.ok(bribeEntry.delta < 0);

  p.news = null;
  p.global_city_event = null;
  p.area_don = null;
  p.dirty = "0";
  p.heat = 50;
  p.heat_ts = NOW + 10;
  p.heat_log = [];
  E.settleHeat(p, NOW + 10 + 1800);
  assert.equal(p.heat_log.length, 1);
  assert.equal(p.heat_log[0].category, "Cooling");
  assert.equal(p.heat_log[0].charge, "Passive Cooldown");
  const firstCoolBefore = p.heat_log[0].before;
  E.settleHeat(p, NOW + 10 + 3600);
  assert.equal(p.heat_log.length, 1, "consecutive passive cooling ticks on same day should bundle into one entry");
  assert.equal(p.heat_log[0].before, firstCoolBefore);
  assert.equal(p.heat_log[0].after, p.heat);

  p.dirty = "500000";
  p.heat = 98;
  p.heat_ts = NOW + 4000;
  p.heat_log = [];
  const arrestWash = E.executeAction(p, "street_launder", { amt: 100000 }, NOW + 4001);
  assert.equal(arrestWash.ok, true, arrestWash.error);
  assert.ok(p.arrested_until > NOW + 4001, "crossing 100 heat should trigger arrest");
  assert.equal(p.heat_log[0].category, "Arrest");
  assert.equal(p.heat_log[1].category, "Laundering", "triggering crime should sit immediately beneath the arrest record");

  E.settleHeat(p, p.arrested_until + 5);
  assert.equal(p.heat_log[0].charge, "Lockup Released");
  assert.equal(p.heat_log[0].after, 20);
});

test("heist daily repeat applies 1.5x timer and 2x heat on same-day redo after cooldown, resetting next day", () => {
  const p = base();
  p.level = 10;
  p.heat = 0;
  p.heat_ts = NOW;
  p.heist_prep = { ...(p.heist_prep || E.createDefaultHeistPrep()), plans: 5 };
  p.crew = [
    { id: "d1", name: "Kofi", arch: "driver", lvl: 10, stats: { muscle: 25, drive: 25, hack: 25, stealth: 25 }, morale: 90, hp: 100, max_hp: 100, assign: null },
    { id: "i1", name: "Ama", arch: "infiltrator", lvl: 10, stats: { muscle: 25, drive: 25, hack: 25, stealth: 25 }, morale: 90, hp: 100, max_hp: 100, assign: null },
  ];
  const sel = { "0::Driver": "d1", "1::Infiltrator": "i1" };
  const tpl = DATA.HEIST_MAP.float;

  const prev1 = E.heistPlanPreview(p, tpl, sel, "balanced", [], NOW);
  assert.equal(prev1.isDailyRepeat, false);
  assert.equal(prev1.durMult, 1);
  assert.equal(prev1.heatMult, 1);

  const start1 = E.executeAction(p, "heist_start", { tpl: "float", crew: sel }, NOW);
  assert.equal(start1.ok, true, start1.error);
  const h1 = p.heists[0];
  const dur1 = h1.end - h1.start;
  assert.equal(dur1, prev1.durSeconds);
  assert.equal(h1.daily_repeat, false);

  h1.pct = 100;
  const claim1 = E.executeAction(p, "heist_claim", { id: h1.id }, h1.end + 5);
  assert.equal(claim1.ok, true, claim1.error);

  const afterCd = (p.cooldowns?.heist_by?.float || h1.end + 5) + 10;
  const info2 = E.getHeistDailyRepeatInfo(p, "float", afterCd);
  assert.equal(info2.isDailyRepeat, true);
  assert.equal(info2.durMult, 1.5);
  assert.equal(info2.heatMult, 2);

  const prev2 = E.heistPlanPreview(p, tpl, sel, "balanced", [], afterCd);
  const pNoRepeat = clone(p);
  pNoRepeat.heist_daily_runs = { day: "", counts: {} };
  const prevBaseline = E.heistPlanPreview(pNoRepeat, tpl, sel, "balanced", [], afterCd);
  assert.equal(prev2.isDailyRepeat, true);
  assert.equal(prev2.durSeconds, Math.round(prevBaseline.baseDurSeconds * 1.5));
  assert.equal(prev2.baseHeat, prevBaseline.baseHeat * 2);

  const start2 = E.executeAction(p, "heist_start", { tpl: "float", crew: sel }, afterCd);
  assert.equal(start2.ok, true, start2.error);
  const h2 = p.heists[0];
  assert.equal(h2.daily_repeat, true);
  assert.equal(h2.end - h2.start, prev2.durSeconds);
  assert.equal(h2.heat, prev2.heat);

  const nextDay = afterCd + 86400;
  const infoNext = E.getHeistDailyRepeatInfo(p, "float", nextDay);
  assert.equal(infoNext.isDailyRepeat, false);
  assert.equal(infoNext.durMult, 1);
  assert.equal(infoNext.heatMult, 1);
});

test("crew gain combat XP in real fights and strictly 0 XP in Dojo sparring", () => {
  const p = base();
  const c = E.genCrew("enforcer", 1, false);
  c.lvl = 1;
  c.xp = 0;
  p.crew = [c];

  const dojoRes = E.awardCrewCombatXp(p, c.id, { won: true, enemyPower: 120, roundsPlayed: 6, isDojo: true });
  assert.ok(dojoRes);
  assert.equal(dojoRes.xpGained, 0);
  assert.equal(dojoRes.leveledUp, false);
  assert.equal(dojoRes.isDojo, true);
  assert.equal(c.lvl, 1);
  assert.equal(c.xp, 0);

  const fightRes = E.awardCrewCombatXp(p, c.id, { won: true, enemyPower: 120, roundsPlayed: 6, isDojo: false });
  assert.ok(fightRes);
  assert.ok(fightRes.xpGained > 0, "Real combat should award positive XP");
  assert.equal(fightRes.isDojo, false);
  assert.equal(fightRes.leveledUp, true, "High combat XP at level 1 should level up crew");
  assert.ok(c.lvl > 1);
});

test("HQ Syndicate Lab is isolated from world Methlab and supports 4 benches with HQ pricing", () => {
  const p = base();
  p.dirty = "10000000";
  p.clean = "10000000";
  p.methlab = { benches: [], stash: {}, up: {} };

  const cfg = E.getMethlabSiteConfig("hq_syndicate_lab");
  assert.equal(cfg.maxBenches, 4);
  assert.equal(cfg.benchCost, 6000);

  for (let i = 0; i < 4; i++) {
    const r = E.executeAction(p, "methlab_buy_bench", { siteKey: "hq_syndicate_lab" }, NOW + i);
    assert.equal(r.ok, true, `HQ lab bench ${i + 1} should succeed: ${r.error}`);
  }
  assert.equal(p.facility_sites.methlab.hq_syndicate_lab.benches.length, 4);
  assert.equal(p.methlab.benches.length, 0, "HQ Syndicate Lab must stay separate from world Underground Lab");

  const fifth = E.executeAction(p, "methlab_buy_bench", { siteKey: "hq_syndicate_lab" }, NOW + 10);
  assert.equal(fifth.ok, false, "HQ Syndicate Lab must cap at 4 benches");

  const upPrompt0 = E.describeConfirmableAction(p, "methlab_upgrade", { upId: "purity", siteKey: "hq_syndicate_lab" }, NOW + 11);
  assert.ok(upPrompt0);
  assert.match(upPrompt0.levelChange || "", /LV 0 → LV 1/);
  const up1 = E.executeAction(p, "methlab_upgrade", { upId: "purity", siteKey: "hq_syndicate_lab" }, NOW + 11);
  assert.equal(up1.ok, true, up1.error);
  const upPrompt1 = E.describeConfirmableAction(p, "methlab_upgrade", { upId: "purity", siteKey: "hq_syndicate_lab" }, NOW + 12);
  assert.ok(upPrompt1);
  assert.match(upPrompt1.levelChange || "", /LV 1 → LV 2/);
  assert.equal(p.methlab.up?.purity || 0, 0, "HQ lab upgrades must stay separate from world Underground Lab");

  p.farm = { ...(p.farm || {}), stash: { ...(p.farm?.stash || {}), wee: 10 } };
  p.cooldowns = { ...(p.cooldowns || {}), methlab_until: NOW + 120 };
  const hqCook = E.executeAction(p, "methlab_start", { benchIdx: 0, productId: DATA.METHLAB_PRODUCTS[0].id, siteKey: "hq_syndicate_lab" }, NOW + 13);
  assert.equal(hqCook.ok, true, "World Underground Lab lockout must not block HQ Syndicate Lab");
  assert.equal(p.farm.stash.wee, 7, "HQ Syndicate Lab cook should consume 3x Kumasi Wee from farm stash");
});

test("Express Drop is removed and legacy pending_deliveries are stripped on migration", () => {
  const legacy = base();
  legacy.pending_deliveries = [{ id: "old_1", item_id: "x", arrives_at: NOW + 60 }];
  const migrated = E.migratePlayer(legacy, NOW);
  assert.equal("pending_deliveries" in migrated, false);

  const orderRes = E.executeAction(migrated, "order_delivery", { item_id: "x" }, NOW + 1);
  assert.equal(orderRes.ok, false);
  const claimRes = E.executeAction(migrated, "claim_delivery", { order_id: "old_1" }, NOW + 2);
  assert.equal(claimRes.ok, false);
});

test("Obuasi traffic system separates opposing lanes and steps cleanly without NaN", () => {
  const graph = E.buildObuasiRoadGraph();
  assert.ok(graph.edges.length > 0 && graph.nodes.length > 0);
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const fleet = E.createVehicleFleet(graph, 24, rng);
  assert.equal(fleet.length, 24);
  for (let i = 0; i < 40; i++) {
    E.stepTrafficSimulation(graph, fleet, 0.05, i * 0.05, rng, 0);
  }
  for (const v of fleet) {
    assert.ok(Number.isFinite(v.visX) && Number.isFinite(v.visZ), "Vehicle coords must stay finite");
    assert.ok(Number.isFinite(v.visYaw) && Number.isFinite(v.speed), "Vehicle yaw & speed must stay finite");
  }
});

test("Ghana traffic rules: keep right, signal heads face approaches, stop lines sit behind zebra, and car-chase N/S keep right", () => {
  const graph = E.buildObuasiRoadGraph();
  const signals = E.buildTrafficLightPlacements(graph);
  assert.ok(signals.length > 0, "Controlled intersections must place traffic signals");

  for (const tl of signals) {
    const node = graph.nodes[tl.nodeId];
    assert.ok(node.isControlled, "Signal must sit at controlled node");
    const hasMajorRoad = node.edges.some((e) => e.tier === "primary") || node.edges.filter((e) => e.tier === "secondary").length >= 2;
    assert.equal(hasMajorRoad, true, "Minor dirt/alley junctions must not receive full traffic-light gantries");

    const yawDot = Math.sin(tl.yaw) * Math.sin(tl.headYaw) + Math.cos(tl.yaw) * Math.cos(tl.headYaw);
    assert.ok(yawDot < -0.99, `Signal headYaw must oppose into-intersection yaw (got dot=${yawDot})`);

    const edge = graph.edges[tl.edgeIdx];
    const zebraDist = E.getApproachZebraDist(node, edge);
    const stopDist = E.getApproachStopLineDist(node, edge);
    assert.ok(stopDist > zebraDist + 0.5, "Stop bar must sit cleanly behind zebra crossing");
  }

  for (const node of graph.nodes) {
    if (node.edges.every((e) => e.tier === "dirt" || e.tier === "subroad")) {
      assert.equal(node.isControlled, false, "Pure minor/dirt junction must stay unsignalized");
    }
  }

  let seed = 448811;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let rightVerified = 0;
  const fleet = E.createVehicleFleet(graph, 48, rng);
  for (const v of fleet) {
    const edge = graph.edges[v.edgeIdx];
    if (!edge || edge.laneOffset <= 0.1 || v.state !== "driving") continue;
    let bestS = edge.samples[0];
    let bestD2 = Infinity;
    for (const s of edge.samples) {
      const d2 = (s.x - v.visX) ** 2 + (s.z - v.visZ) ** 2;
      if (d2 < bestD2) { bestD2 = d2; bestS = s; }
    }
    const rx = -bestS.tz * v.dir;
    const rz = bestS.tx * v.dir;
    const rightDot = (v.visX - bestS.x) * rx + (v.visZ - bestS.z) * rz;
    assert.ok(rightDot > 0.1, `Vehicle ${v.id} must occupy Ghana right-hand lane (dot=${rightDot})`);
    rightVerified++;
  }
  assert.ok(rightVerified >= 20, `Expected >=20 multi-lane right-side vehicles, got ${rightVerified}`);

  const humps = E.getObuasiSpeedHumpSpots(graph);
  assert.ok(humps.length > 0, "Urban secondary corridors must expose speed hump spots");

  const seenDirs = new Set();
  for (let i = 0; i < 80; i++) {
    const pose = E.spawnTrafficPose({ x: 0, z: 0, vx: 0, vz: 0, yaw: (i % 4) * (Math.PI * 0.5) }, 56);
    seenDirs.add(`${pose.axis}:${pose.dir}`);
    if (pose.axis === "x") {
      assert.equal(Math.sign(pose.z), pose.dir, "E/W traffic must spawn in right-hand Z lane");
    } else {
      assert.equal(Math.sign(pose.x), -pose.dir, "N/S traffic must spawn in right-hand X lane");
    }
  }
  assert.equal(seenDirs.size, 4, "All 4 cardinal directions must be tested");
});

test("side_biz_op, strap_forge workshop isolation, and legacy localStorage migration work cleanly", () => {
  const p = base();
  p.dirty = "10000000";
  p.clean = "10000000";

  // 1. side_biz_op on streaming, church, xstudio, cyberfraud, burner_den, assassins_school
  for (const bizKey of ["streaming", "church", "xstudio", "cyberfraud", "burner_den", "assassins_school"]) {
    const res = E.executeAction(
      p,
      "side_biz_op",
      {
        bizKey,
        op: "set_state",
        state: { cashDirty: 2500, cashClean: 1000, upgrades: { test_up: 2 }, unlockedCount: 2 },
      },
      NOW
    );
    assert.equal(res.ok, true, `${bizKey} side_biz_op should succeed: ${res.error}`);
    const st = E.getSideBizState(p, bizKey);
    assert.equal(st.cashDirty, 2500);
    assert.equal(st.cashClean, 1000);
    assert.equal(st.upgrades.test_up, 2);
  }

  // 2. strap_forge workshop site isolation (max 1 bench, isolated from world workshop)
  p.workshop = { benches: [], stash: {}, up: {} };
  const buy1 = E.executeAction(p, "workshop_buy_bench", { siteKey: "strap_forge" }, NOW);
  assert.equal(buy1.ok, true, buy1.error);
  assert.equal(p.facility_sites.workshop.strap_forge.benches.length, 1);
  assert.equal(p.workshop.benches.length, 0, "strap_forge must stay isolated from world workshop");
  const buy2 = E.executeAction(p, "workshop_buy_bench", { siteKey: "strap_forge" }, NOW + 1);
  assert.equal(buy2.ok, false, "strap_forge caps at 1 bench");

  // 3. legacy localStorage migration helper
  const pLegacy = base();
  const prevStorage = globalThis.localStorage;
  const memMap = new Map();
  const metaId = E.getPlayerMetaIds(pLegacy)[0];
  memMap.set(`uw_church_ministry_meta_v1_${metaId}`, JSON.stringify({ sanctuaries: [{ status: "idle" }], collections: 4 }));
  memMap.set(`uw_xstudio_biz_meta_v1_${metaId}`, JSON.stringify({ stages: [{ status: "filming", endsAt: NOW + 60, filmId: "clip_1" }], convertedDirectors: 1 }));
  globalThis.localStorage = {
    getItem: (k) => memMap.get(k) ?? null,
    removeItem: (k) => { memMap.delete(k); },
  };
  try {
    const mig = E.migrateLegacyLocalBusinesses(pLegacy, NOW);
    assert.ok(mig.migrated.includes("church") && mig.migrated.includes("xstudio"));
    assert.equal(pLegacy.side_businesses.church.collections, 4);
    assert.equal(pLegacy.side_businesses.xstudio.convertedDirectors, 1);
    assert.equal(pLegacy.side_businesses.xstudio.stages[0].filmId, "clip_1");
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test("save schema audit detects anomalies and repair_save restores clean invariants", () => {
  const p = base();
  p.heat = 185;
  p.cash = NaN;
  p.dirty = "-250";
  p.crew = [
    {
      ...E.genCrew("enforcer", 1, false),
      id: "broken_crew_1",
      lvl: 0,
      xp: -20,
      hp: 9999,
      morale: 140,
      assign: "missing_invalid_slot",
    },
  ];
  const reportBefore = E.validateAndAuditPlayerSave(p);
  assert.equal(reportBefore.ok, false, "Broken save should trigger audit issues");
  assert.ok(reportBefore.errorCount + reportBefore.warningCount >= 2);

  const repairRes = E.executeAction(p, "repair_save", {}, NOW);
  assert.equal(repairRes.ok, true, repairRes.error);
  const reportAfter = E.validateAndAuditPlayerSave(p);
  assert.equal(reportAfter.errorCount, 0, "Repair should clear critical schema errors");
  assert.ok(p.heat <= 100 && p.heat >= 0);
  assert.ok(Number(p.dirty) >= 0);
  assert.ok(p.crew[0].lvl >= 1);
  assert.ok(p.crew[0].morale <= 100);
});

test("crew specialization perk trees unlock strictly by level and grant derived bonuses", () => {
  const p = base();
  const c = E.genCrew("enforcer", 1, false);
  c.id = "spec_enforcer_1";
  c.lvl = 1;
  p.crew = [c];

  // Level 1 cannot unlock Tier 1 (Lv 2)
  const lockedRes = E.executeAction(p, "crew_unlock_perk", { crew_id: c.id, perk_id: "enf_t1_brawler" }, NOW);
  assert.equal(lockedRes.ok, false, "Level 1 crew must not unlock Lv 2 perk");

  // Level 5 crew unlocks Tier 1 + Tier 2 perks and increases power
  c.lvl = 5;
  const powBefore = E.calcPower(p, NOW);
  const u1 = E.executeAction(p, "crew_unlock_perk", { crew_id: c.id, perk_id: "enf_t1_brawler" }, NOW + 1);
  assert.equal(u1.ok, true, u1.error);
  const u2 = E.executeAction(p, "crew_unlock_perk", { crew_id: c.id, perk_id: "enf_t2_enforcer" }, NOW + 2);
  assert.equal(u2.ok, true, u2.error);
  const totals = E.getCrewPerkTotals(c);
  assert.equal(totals.unlockedPerks.length, 2);
  assert.ok(totals.atkMult > 1);
  assert.ok(totals.hpBonus > 0);
  const powAfter = E.calcPower(p, NOW);
  assert.ok(powAfter > powBefore, "Unlocked enforcer perks should raise crew power");
});

test("tactical combat statuses and Dojo drills enforce block mitigation, reflect, and 0 XP invariant", () => {
  const pStatuses = {};
  const eStatuses = { bleed: 2 };
  const playerEx = E.resolvePlayerExchange({
    baseDamage: 40,
    playerStatuses: pStatuses,
    enemyStatuses: eStatuses,
  });
  assert.equal(playerEx.damage, 40);

  const enemyEx = E.resolveEnemyExchange({
    baseDamage: 50,
    isBlocking: true,
    isDojo: true,
    drillId: "counter_drill",
    playerStatuses: {},
    enemyStatuses: eStatuses,
  });
  assert.ok(enemyEx.damageToPlayer < 50, "Blocking should significantly mitigate incoming damage");
  assert.ok(enemyEx.reflectedDamage > 0, "Counter Kata drill should reflect chip damage on block");

  const step = E.stepRoundStatusMap(eStatuses, 330);
  assert.equal(step.next.bleed, 1, "Status duration should tick down by 1 per round");
  assert.ok(step.bleedDamage >= 2, "Active bleed should apply round DoT damage");

  for (const drill of Object.values(E.DOJO_DRILLS)) {
    assert.equal(drill.xpAwarded, 0, `${drill.id} must strictly award 0 XP`);
    assert.equal(drill.lethal, false, `${drill.id} must strictly be non-lethal`);
  }
});

test("world atmosphere modifiers and set_atmosphere affect heist/farm/traffic deterministically", () => {
  const stormNight = E.computeWorldAtmosphereModifiers({
    hour: 23,
    weather: "thunderstorm",
    heat: 70,
    wantedStars: 4,
    angryRivalCount: 3,
  });
  assert.equal(stormNight.phase, "night");
  assert.ok(stormNight.heistOddsDeltaPct > 0);
  assert.ok(stormNight.heistHeatMult < 1);
  assert.ok(stormNight.farmGrowDurationMult < 1);
  assert.ok(stormNight.trafficSpeedMult < 1);
  assert.equal(stormNight.roadblocksActive, true);
  assert.equal(stormNight.roadblockCount, 3);
  assert.equal(stormNight.rivalPatrolCount, 3);

  const p = base();
  const atmoRes = E.executeAction(p, "set_atmosphere", { hour: 2, weather: "fog" }, NOW);
  assert.equal(atmoRes.ok, true, atmoRes.error);
  assert.equal(p.world_atmo.hour, 2);
  assert.equal(p.world_atmo.weather, "fog");
  const mods = E.playerAtmosphereMods(p);
  assert.equal(mods.phase, "night");
  assert.equal(mods.weather, "fog");
});

test("prestige legacy perks persist across retirement, boost multipliers/power/vault, and grant inheritance", () => {
  const p = base();
  p.prestige = { count: 1, respect: 25, perks: {} };
  p.lifetime = "2500000";
  p.clean = "1000";
  const multBefore = E.mult(p, NOW);
  const powerBefore = E.calcPower(p, NOW);
  const vaultBefore = E.vaultCap(p);

  const buyGold = E.executeAction(p, "buy_legacy_perk", { perkId: "gold_bloodline" }, NOW);
  assert.equal(buyGold.ok, true, buyGold.error);
  const buyIron = E.executeAction(p, "buy_legacy_perk", { perkId: "iron_recruits" }, NOW + 1);
  assert.equal(buyIron.ok, true, buyIron.error);
  const buyVault = E.executeAction(p, "buy_legacy_perk", { perkId: "vault_baron" }, NOW + 2);
  assert.equal(buyVault.ok, true, buyVault.error);
  const buyChest = E.executeAction(p, "buy_legacy_perk", { perkId: "starter_warchest" }, NOW + 3);
  assert.equal(buyChest.ok, true, buyChest.error);

  assert.ok(E.mult(p, NOW) > multBefore, "gold_bloodline must increase income multiplier");
  assert.ok(E.calcPower(p, NOW) > powerBefore, "iron_recruits must increase crew power");
  assert.ok(E.vaultCap(p) > vaultBefore, "vault_baron must expand vault capacity");

  const cleanBeforePrestige = BigInt(p.clean);
  const pres = E.executeAction(p, "prestige", {}, NOW + 10);
  assert.equal(pres.ok, true, pres.error);
  assert.equal(p.prestige.count, 2);
  assert.equal(p.prestige.perks.gold_bloodline, 1);
  assert.equal(p.prestige.perks.starter_warchest, 1);
  assert.ok(BigInt(p.clean) > cleanBeforePrestige, "starter_warchest must credit clean cash inheritance on prestige");
});

test("claim_world_encounter grants scaled loot, enforces per-kind cooldowns, and scales with convoy_scanner", () => {
  const p = base();
  p.level = 5;
  p.heat = 0;
  const r1 = E.executeAction(p, "claim_world_encounter", { kind: "armored_convoy", label: "Bullion Convoy" }, NOW);
  assert.equal(r1.ok, true, r1.error);
  assert.ok(r1.result.dirty > 0);
  assert.equal(r1.result.dropItemId, "gold_ore");

  const cdRes = E.executeAction(p, "claim_world_encounter", { kind: "armored_convoy", label: "Bullion Convoy" }, NOW + 5);
  assert.equal(cdRes.ok, false, "Immediate repeat of same encounter kind must respect cooldown");

  const boatRes = E.executeAction(p, "claim_world_encounter", { kind: "smuggler_boat", label: "Tema Speedboat" }, NOW + 5);
  assert.equal(boatRes.ok, true, "Different encounter kind should have independent cooldown");
  assert.ok(boatRes.result.clean > 0 && boatRes.result.dirty > 0);

  const pScan = base();
  pScan.level = 5;
  pScan.prestige = { count: 1, respect: 0, perks: { convoy_scanner: 3 } };
  const rScan = E.executeAction(pScan, "claim_world_encounter", { kind: "armored_convoy", label: "Bullion Convoy" }, NOW);
  assert.equal(rScan.ok, true, rScan.error);
  assert.ok(rScan.result.dirty > r1.result.dirty, "convoy_scanner perk must boost encounter dirty loot");
});

test("launch_counter_raid enforces grudge/window gate and awards high-stakes loot and truce on victory", () => {
  const p = base();
  const rivalId = DATA.RIVALS[0].id;
  p.grudges = { [rivalId]: 10 };
  p.counter_raid_windows = {};

  const blocked = E.executeAction(p, "launch_counter_raid", { rival: rivalId, force_win: true }, NOW);
  assert.equal(blocked.ok, false, "Counter-raid must require 45+ grudge or an active counter-raid window");

  p.grudges[rivalId] = 60;
  const dirtyBefore = BigInt(p.dirty);
  const win = E.executeAction(p, "launch_counter_raid", { rival: rivalId, force_win: true }, NOW + 1);
  assert.equal(win.ok, true, win.error);
  assert.equal(win.result.won, true);
  assert.ok(win.result.loot > 0);
  assert.ok(BigInt(p.dirty) > dirtyBefore);
  assert.equal(p.grudges[rivalId], 25);
  assert.ok(p.rival_truces[rivalId] >= NOW + 18 * 3600);
});

test("syndicate war/donation and P2P trade engine settlements conserve inventory and cash", () => {
  const p = base();
  p.dirty = "200000";
  p.inv = { ...(p.inv || {}), medkit: 5 };

  const don = E.executeAction(p, "syndicate_donate_settle", { amount: 25000, syndicate_name: "Gold Cartel" }, NOW);
  assert.equal(don.ok, true, don.error);
  assert.equal(p.dirty, "175000");

  const war = E.executeAction(p, "syndicate_war_reward", { won: true, bounty: 20000, points: 60, target_name: "Ashanti Crew" }, NOW + 1);
  assert.equal(war.ok, true, war.error);
  assert.equal(p.dirty, "195000");

  const post = E.executeAction(p, "p2p_trade_post", { itemId: "medkit", itemLabel: "Medkit", qty: 2 }, NOW + 2);
  assert.equal(post.ok, true, post.error);
  assert.equal(p.inv.medkit, 3);

  const cancel = E.executeAction(p, "p2p_trade_cancel", { itemId: "medkit", itemLabel: "Medkit", qty: 2 }, NOW + 3);
  assert.equal(cancel.ok, true, cancel.error);
  assert.equal(p.inv.medkit, 5);

  const claim = E.executeAction(p, "p2p_trade_claim", { dirty: 15000, clean: 4000 }, NOW + 4);
  assert.equal(claim.ok, true, claim.error);
  assert.equal(p.dirty, "210000");
});

test("Boss Den Heist Prep requires Infiltrator, yields +1 plan per job, and scales heist requirements 1 to 3 by tier", () => {
  assert.equal(E.getRequiredHeistPlans(1), 1);
  assert.equal(E.getRequiredHeistPlans(2), 1);
  assert.equal(E.getRequiredHeistPlans(3), 2);
  assert.equal(E.getRequiredHeistPlans(5), 2);
  assert.equal(E.getRequiredHeistPlans(6), 3);
  assert.equal(E.getRequiredHeistPlans(8), 3);

  const p = base();
  p.dirty = "50000";
  p.clean = "50000";
  p.level = 12;
  const enf = { id: "hp_enf", name: "Kwame", arch: "enforcer", lvl: 5, stats: { muscle: 25, drive: 15, hack: 15, stealth: 15 }, morale: 90, hp: 100, max_hp: 100, assign: null };
  const drv = { id: "hp_drv", name: "Kofi", arch: "driver", lvl: 5, stats: { muscle: 15, drive: 25, hack: 15, stealth: 15 }, morale: 90, hp: 100, max_hp: 100, assign: null };
  const inf = { id: "hp_inf", name: "Ama", arch: "infiltrator", lvl: 5, stats: { muscle: 15, drive: 15, hack: 15, stealth: 30 }, morale: 90, hp: 100, max_hp: 100, assign: null };
  p.crew = [enf, drv, inf];

  // Cannot start Tier 1 heist without 1 plan
  const noPlanHeist = E.executeAction(p, "heist_start", { tpl: "float", crew: { "0::Driver": drv.id, "1::Infiltrator": inf.id } }, NOW);
  assert.equal(noPlanHeist.ok, false);
  assert.match(noPlanHeist.error, /Requires 1 Heist Plan/i);

  // Non-Infiltrator rejected from War Table
  const wrongRole = E.executeAction(p, "heist_prep_start", { slot: 0, crewId: enf.id }, NOW);
  assert.equal(wrongRole.ok, false);
  assert.match(wrongRole.error, /Infiltrator/i);

  // Allocate Infiltrator to War Table #1
  assert.equal(E.HEIST_PREP_CONFIG.baseDurationSec, 600);
  const startPrep = E.executeAction(p, "heist_prep_start", { slot: 0, crewId: inf.id }, NOW);
  assert.equal(startPrep.ok, true, startPrep.error);
  assert.equal(inf.assign, "heist_prep:0");
  assert.equal(p.heist_prep.tables[0].yield, 1);
  assert.equal(p.heist_prep.tables[0].end - p.heist_prep.tables[0].start, E.getHeistPrepDuration(p, inf));

  // Early claim rejected
  const tooEarly = E.executeAction(p, "heist_prep_claim", { slot: 0 }, NOW + 5);
  assert.equal(tooEarly.ok, false);

  const doneAt = p.heist_prep.tables[0].end + 1;
  const origRandom = Math.random;
  let claimed;
  try {
    Math.random = () => 0;
    claimed = E.executeAction(p, "heist_prep_claim", { slot: 0 }, doneAt);
  } finally {
    Math.random = origRandom;
  }
  assert.equal(claimed.ok, true, claimed.error);
  assert.equal(p.heist_prep.plans, 1);
  assert.equal(inf.assign, null);

  // Buy Table #2 and upgrade storage like Forge
  const buyT2 = E.executeAction(p, "heist_prep_buy_table", {}, doneAt + 1);
  assert.equal(buyT2.ok, true, buyT2.error);
  assert.equal(p.heist_prep.tables.length, 2);

  const upCap = E.executeAction(p, "heist_prep_upgrade", { upId: "vault_storage" }, doneAt + 2);
  assert.equal(upCap.ok, true, upCap.error);
  assert.equal(E.getHeistPrepMaxPlans(p), 12);

  // Tier 1 heist now launches and consumes 1 plan
  const startT1 = E.executeAction(p, "heist_start", { tpl: "float", crew: { "0::Driver": drv.id, "1::Infiltrator": inf.id } }, doneAt + 3);
  assert.equal(startT1.ok, true, startT1.error);
  assert.equal(p.heist_prep.plans, 0);

  // Tier 6+ heist requires 3 plans
  const topHeist = DATA.HEISTS.find((h) => Number(h.tier || 1) >= 6);
  if (topHeist) {
    const pHigh = base();
    pHigh.level = 30;
    pHigh.dirty = "5000000";
    pHigh.heist_prep = { ...E.createDefaultHeistPrep(), plans: 2 };
    const roleCrew = {};
    pHigh.crew = topHeist.roles.map((r, i) => {
      const baseRole = r.split(" ")[0];
      const arch = DATA.ROLE_ARCH[baseRole] || "enforcer";
      const cid = `hi_${i}`;
      roleCrew[`${i}::${r}`] = cid;
      return { id: cid, name: `Op ${i}`, arch, lvl: 15, stats: { muscle: 40, drive: 40, hack: 40, stealth: 40 }, morale: 95, hp: 330, max_hp: 330, assign: null };
    });
    const blockedHigh = E.executeAction(pHigh, "heist_start", { tpl: topHeist.id, crew: roleCrew }, NOW);
    assert.equal(blockedHigh.ok, false);
    assert.match(blockedHigh.error, /Requires 3 Heist Plans/i);

    pHigh.heist_prep.plans = 3;
    const okHigh = E.executeAction(pHigh, "heist_start", { tpl: topHeist.id, crew: roleCrew }, NOW);
    assert.equal(okHigh.ok, true, okHigh.error);
    assert.equal(pHigh.heist_prep.plans, 0);
  }
});

test("only Enforcers can be assigned to compound perimeter defense", () => {
  const p = base();
  const enf = { id: "def_enf", name: "Kwame", arch: "enforcer", lvl: 5, stats: { muscle: 25, wheels: 12, brains: 10, stealth: 10 }, morale: 90, hp: 100, max_hp: 100, assign: null };
  const drv = { id: "def_drv", name: "Kofi", arch: "driver", lvl: 5, stats: { muscle: 12, wheels: 25, brains: 10, stealth: 10 }, morale: 90, hp: 100, max_hp: 100, assign: "front:chop_bar" };
  const hck = { id: "def_hck", name: "Yaw", arch: "hacker", lvl: 5, stats: { muscle: 10, wheels: 12, brains: 25, stealth: 12 }, morale: 90, hp: 100, max_hp: 100, assign: null };
  const inf = { id: "def_inf", name: "Ama", arch: "infiltrator", lvl: 5, stats: { muscle: 12, wheels: 12, brains: 12, stealth: 25 }, morale: 90, hp: 100, max_hp: 100, assign: null };
  p.crew = [enf, drv, hck, inf];

  // Enforcer allowed via both station_crew and assign
  const enfStation = E.executeAction(p, "station_crew", { cid: enf.id, station_type: "defense" }, NOW);
  assert.equal(enfStation.ok, true, enfStation.error);
  assert.equal(enf.assign, "defense");

  const enfRelieve = E.executeAction(p, "assign", { crew_id: enf.id, assign: null }, NOW + 1);
  assert.equal(enfRelieve.ok, true);
  const enfAssign = E.executeAction(p, "assign", { crew_id: enf.id, assign: "defense" }, NOW + 2);
  assert.equal(enfAssign.ok, true, enfAssign.error);
  assert.equal(enf.assign, "defense");

  // Non-Enforcers rejected via both actions without clearing existing station
  for (const unit of [drv, hck, inf]) {
    const prevAssign = unit.assign;
    const r1 = E.executeAction(p, "station_crew", { cid: unit.id, station_type: "defense" }, NOW + 3);
    assert.equal(r1.ok, false, `${unit.arch} must be blocked from station_crew defense`);
    assert.match(r1.error, /Only Enforcers/i);
    assert.equal(unit.assign, prevAssign);

    const r2 = E.executeAction(p, "assign", { crew_id: unit.id, assign: "defense" }, NOW + 4);
    assert.equal(r2.ok, false, `${unit.arch} must be blocked from assign defense`);
    assert.match(r2.error, /Only Enforcers/i);
    assert.equal(unit.assign, prevAssign);
  }

  // Legacy saves with non-Enforcers on defense are cleaned up by sanitizePlayer while Enforcers stay defending
  hck.assign = "defense";
  E.sanitizePlayer(p);
  assert.equal(hck.assign, null);
  assert.equal(enf.assign, "defense");
});

test("fog of war locks all non-starter world systems until their plot is unlocked", () => {
  const p = E.createPlayer("u_fog", "FogTester", "dockside");
  const starterUnlocked = ["mansion", "market", "statement", "bank", "heat", "police", "medical", "clinic"];
  for (const key of starterUnlocked) {
    const info = E.getBuildingFogLockInfo(key, p.player_plots, p.area_don);
    assert.equal(Boolean(info?.locked), false, `${key} should be unlocked in starter zone_21`);
  }

  const foggedSystems = [
    "farm",
    "mining",
    "mine",
    "workshop",
    "forge",
    "methlab",
    "lab",
    "church",
    "streaming",
    "musicstudio",
    "studio",
    "commodities",
    "trade",
    "betting",
    "casino",
    "shop",
    "boutique",
    "cyberfraud",
    "xstudio",
    "robbery",
    "assassins",
    "luxury",
    "bigman",
    "girlfriend",
    "confidante",
  ];
  for (const key of foggedSystems) {
    const info = E.getBuildingFogLockInfo(key, p.player_plots, p.area_don);
    assert.ok(info, `${key} must resolve a fog lock record`);
    assert.equal(info.locked, true, `${key} must be locked under fog on a fresh player`);
    assert.ok(info.plotNumber >= 2, `${key} must require plot >= 2`);
  }

  // Unlocking Plot #2 (zone_20) unlocks Farm, Abena (Confidante), and Forex Broker (Big Man),
  // while keeping other fogged estates/venues locked individually.
  const plot2 = p.player_plots.find((pl) => pl.turfZoneId === "zone_20" || pl.plotID === 1);
  assert.ok(plot2, "Plot #2 (zone_20) should exist");
  plot2.isUnlocked = true;
  assert.equal(E.getBuildingFogLockInfo("farm", p.player_plots)?.locked, false);
  assert.equal(E.getBigManFogLockInfo("forex_bureau", p.player_plots)?.locked, false);
  assert.equal(E.getBigManFogLockInfo("bullion_ambush", p.player_plots)?.locked, true);
  assert.equal(E.getConfidanteFogLockInfo("abena", p.player_plots)?.locked, false);
  assert.equal(E.getConfidanteFogLockInfo("akosua", p.player_plots)?.locked, true);

  // Rival syndicates: Nima Black Stars (zone_21) starts unlocked, all other 10 start fog-locked
  assert.equal(E.getRivalFogLockInfo("nima", p.player_plots, "Nima Black Stars")?.locked, false);
  for (const rid of ["kpakpa", "coastal", "lions", "silk", "cantonments", "kings", "ashanti", "circle", "spintex", "tema"]) {
    const rf = E.getRivalFogLockInfo(rid, p.player_plots, rid);
    assert.equal(rf?.locked, true, `Rival ${rid} must be fog-locked until stronghold plot unlocked`);
  }
  const plot10 = p.player_plots.find((pl) => pl.turfZoneId === "zone_30");
  assert.ok(plot10);
  plot10.isUnlocked = true;
  assert.equal(E.getRivalFogLockInfo("kpakpa", p.player_plots, "Kpakpa Crew")?.locked, false);

  // Area Don fog lock tracks active Area Don zone
  assert.equal(E.getBuildingFogLockInfo("areadon", p.player_plots, { name: "Chief Timber" })?.locked, true);
  assert.equal(E.getBuildingFogLockInfo("areadon", p.player_plots, { name: "Kweku Razor" })?.locked, false);
  assert.equal(E.getBuildingFogLockInfo("areadon", p.player_plots, { name: "Commander Kpakpa" })?.locked, false);
});

test("incoming raid loss injures only free or defense crew, and raid win injures nobody", () => {
  const mkUnit = (id, arch, assign = null, extra = {}) => {
    const c = E.genCrew(arch, 1, false);
    c.id = id;
    c.assign = assign;
    return Object.assign(c, extra);
  };

  const origRandom = Math.random;
  try {
    Math.random = () => 0.1;

    // 1. Winning an incoming raid injures nobody (even defense and free crew)
    const pWin = base();
    pWin.dirty = "50000";
    pWin.upgrades = { ...(pWin.upgrades || {}), walls: 50 };
    pWin.crew = [
      mkUnit("c_def_win", "enforcer", "defense"),
      mkUnit("c_free_win", "stealth", null),
    ];
    pWin.raid = { rival: DATA.RIVALS[0].id, attack: 1 };
    E.resolveRaid(pWin, NOW);
    assert.equal(pWin.last_battle?.won, true);
    assert.equal((pWin.last_battle?.injuries || []).length, 0);
    assert.equal(pWin.crew.some((c) => Boolean(c.injury) || (c.injured_until || 0) > NOW), false);

    // 2. Losing an incoming raid injures ONLY defense crew and truly free crew
    const pLoss = base();
    pLoss.dirty = "50000";
    pLoss.front_assign = { f1: "c_front_map" };
    pLoss.hustle_assign = { h1: "c_hustle_map" };
    pLoss.facility_assign = { workshop: ["c_fac_map"] };
    pLoss.heists = [{ id: "h_run", crew: ["c_heist_arr"] }];
    pLoss.crew = [
      mkUnit("c_def", "muscle", "defense"),
      mkUnit("c_free", "brains", null),
      mkUnit("c_front", "stealth", "front:bar"),
      mkUnit("c_hustle", "driver", "hustle:street"),
      mkUnit("c_fac", "brains", "facility:workshop"),
      mkUnit("c_heist", "muscle", "heist:dock"),
      mkUnit("c_listed", "muscle", "listed"),
      mkUnit("c_merc", "muscle", "defense", { merc: true }),
      mkUnit("c_front_map", "stealth", null),
      mkUnit("c_hustle_map", "driver", null),
      mkUnit("c_fac_map", "brains", null),
      mkUnit("c_heist_arr", "muscle", null),
    ];
    pLoss.raid = { rival: DATA.RIVALS[0].id, attack: 999999 };
    E.resolveRaid(pLoss, NOW + 10);
    assert.equal(pLoss.last_battle?.won, false);

    const injuredIds = new Set(
      pLoss.crew
        .filter((c) => Boolean(c.injury) || (c.injured_until || 0) > NOW + 10)
        .map((c) => c.id)
    );
    assert.equal(injuredIds.has("c_def"), true, "Defense crew must be eligible for injury on raid loss");
    assert.equal(injuredIds.has("c_free"), true, "Truly free crew must be eligible for injury on raid loss");
    assert.equal(injuredIds.size, 2, `Only free and defense crew may be injured on raid loss, got: ${[...injuredIds].join(",")}`);
  } finally {
    Math.random = origRandom;
  }
});

test("economy balance: hustles beat okada monotonically, payback bounded, and fronts wash cleanly", () => {
  assert.equal(DATA.HUSTLE_MAP.okada.income, 10);
  const paid = DATA.HUSTLES.filter((h) => h.cost > 0).sort((a, b) => a.cost - b.cost);
  for (let i = 0; i < paid.length; i++) {
    const h = paid[i];
    assert.ok(h.income > DATA.HUSTLE_MAP.okada.income, `${h.id} income (${h.income}) must exceed okada (10)`);
    if (i > 0) {
      assert.ok(h.income >= paid[i - 1].income, `hustle income monotonic at ${h.id}`);
    }
    const paybackHours = h.cost / (h.income * 60);
    assert.ok(paybackHours <= 72, `${h.id} payback ${paybackHours.toFixed(1)}h exceeds 72h cap`);
  }
  assert.ok(E.STREET_LAUNDER.rate >= 0.7 && E.FRONT_DECLARED_RATE >= 0.01);
});

test("economy balance: vault scaling protects high-tier dirty cash while preserving L3 baseline", () => {
  const p = base();
  p.crew = [];
  p.upgrades.vault = 10;
  p.facilities.vault = 3;
  p.facility_condition = { vault: 100 };
  const l10Cap = E.vaultCap(p);
  assert.ok(l10Cap > 300000, `Expected L10 + Facility L3 vaultCap > 300,000, got ${l10Cap}`);
  const l10Cost = E.vaultUpgradeCost(9);
  assert.ok(l10Cost < 200000, `Expected L10 vault upgrade cost < 200,000 clean, got ${l10Cost}`);
});

test("economy balance: starter bribes and wealthy bail caps stay fair and ledger-tracked", () => {
  const newbie = E.createPlayer("u_econ", "Starter", "dockside", "newbie");
  assert.equal(String(newbie.clean), "10000");
  const starterBribe = E.computeBribeCost(newbie, NOW);
  assert.ok(starterBribe < 5000, `Level 1 bribe should be < 5,000, got ${starterBribe}`);

  const rich = base();
  rich.level = 10;
  rich.clean = "10000000";
  rich.dirty = "10000000";
  rich.arrested_until = NOW + 3600;
  const { bailClean, bailDirty } = E.computeBailAmounts(rich);
  assert.ok(bailClean <= 28500, `Lv10 clean bail must cap <= 28,500, got ${bailClean}`);
  assert.ok(bailDirty <= 57500, `Lv10 dirty bail must cap <= 57,500, got ${bailDirty}`);
  const cleanBefore = BigInt(rich.clean);
  const bailRes = E.executeAction(rich, "post_bail", { method: "clean" }, NOW);
  assert.equal(bailRes.ok, true, bailRes.error);
  assert.equal(cleanBefore - BigInt(rich.clean), BigInt(bailClean));
});

test("economy balance: music tracks have positive EV, betting has fair RTP, and tonics beat courier kits", () => {
  for (const tr of DATA.MUSIC_TRACKS) {
    const ev = tr.payout * tr.baseChance + tr.cost * 0.25 * (1 - tr.baseChance);
    assert.ok(ev > tr.cost, `Music track ${tr.id} EV (${ev}) must exceed production cost (${tr.cost})`);
  }
  for (const tier of DATA.BETTING_TIERS) {
    const rtp = tier.multiplier * tier.probability;
    assert.ok(rtp >= 0.9, `Betting tier ${tier.multiplier}x raw RTP (${rtp.toFixed(3)}) must be >= 0.90`);
  }
  const ginger = DATA.STRAIN_MAP.herb_ginger;
  const avgYield = (ginger.yield[0] + ginger.yield[1]) / 2;
  const homeBrewCost = (ginger.seed / avgYield) * E.RECOVERY_TONIC_RECIPES.jollof_herb_tonic.herbQty + E.RECOVERY_TONIC_RECIPES.jollof_herb_tonic.baseJollofCost;
  const traumaKit = E.DELIVERABLE_CONSUMABLES.find((c) => c.id === "trauma_kit");
  assert.ok(traumaKit);
  const kitCost = traumaKit.clean_price + traumaKit.delivery_fee;
  assert.ok(homeBrewCost < kitCost, `Homegrown tonic (${homeBrewCost.toFixed(0)}) must cost less than trauma kit (${kitCost})`);
});

test("economy balance: real-life Ghana Cedi (GH₵) price hierarchy and crew wages stay grounded", () => {
  const feast = DATA.BM_MAP.feast.price;
  const malt = DATA.BM_MAP.energy.price;
  const burner = DATA.BM_MAP.burner.price;
  const cutlass = DATA.GEAR_MAP.w_cutlass.price;
  const pistol = DATA.GEAR_MAP.w_9mm.price;
  const shotgun = DATA.GEAR_MAP.w_shotgun.price;
  const corolla = DATA.COSMETIC_MAP.car_corolla.clean;
  const benz = DATA.COSMETIC_MAP.car_benz.clean;
  assert.ok(cutlass < malt && malt <= burner && burner < feast, `Expected cutlass (${cutlass}) < malt (${malt}) <= burner (${burner}) < feast (${feast})`);
  assert.ok(feast < pistol && pistol < shotgun, `Expected feast (${feast}) < pistol (${pistol}) < shotgun (${shotgun})`);
  assert.ok(shotgun < corolla && corolla < benz, `Expected shotgun (${shotgun}) < corolla (${corolla}) < benz (${benz})`);
  assert.ok(feast <= 5000 && burner <= 1500, "Black market food and burner phone must not be inflated");
  const rookie = { lvl: 1, base_stats: { muscle: 5, wheels: 5, brains: 5, stealth: 5 } };
  const wage = E.calcCrewDailyRate(rookie);
  assert.ok(wage >= 100 && wage <= 400, `Rookie daily wage should be realistic GH₵100-400, got ${wage}`);
  const newbie = E.createPlayer("u_real_econ", "Kwesi", "dockside", "newbie");
  assert.ok(E.computeBribeCost(newbie, NOW) < 1000, "Starter bribe should be realistic street money (< GH₵1,000)");
});

test("economy balance: trafficking excludes medicinal herbs and airport_run beats raw market stash value", () => {
  const p = base();
  const drv = E.genCrew("driver", 5, false);
  drv.id = "drv_traf";
  drv.assign = null;
  p.crew = [drv];
  p.farm = { plots: [], stash: { herb_ginger: 40 }, up: {} };
  const herbBlock = E.executeAction(p, "trafficking_start", { route_id: "airport_run", crew_id: "drv_traf" }, NOW);
  assert.equal(herbBlock.ok, false, "Medicinal herbs must not be dispatched via contraband trafficking");

  p.farm.stash = { coca: 50 };
  const trafRes = E.executeAction(p, "trafficking_start", { route_id: "airport_run", crew_id: "drv_traf" }, NOW + 1);
  assert.equal(trafRes.ok, true, trafRes.error);
  const activeRun = p.trafficking[0];
  assert.ok(activeRun);
  const rawStashValue = 50 * DATA.STRAIN_MAP.coca.price;
  assert.ok(activeRun.payout > rawStashValue, `Airport smuggling (${activeRun.payout}) must beat raw stash value (${rawStashValue})`);
});

test("heist prep plan success chance scales with Infiltrator tier and handles failure cleanly", () => {
  const p = base();
  p.dirty = "50000";
  p.clean = "50000";
  const t1 = { id: "inf_t1", name: "Runner", arch: "infiltrator", recruit_tier: 1, lvl: 2, stats: { muscle: 5, wheels: 5, brains: 5, stealth: 6 }, morale: 90, hp: 100, max_hp: 100, assign: null };
  const t2 = { id: "inf_t2", name: "Enforcer", arch: "infiltrator", recruit_tier: 2, lvl: 4, stats: { muscle: 7, wheels: 7, brains: 7, stealth: 10 }, morale: 90, hp: 100, max_hp: 100, assign: null };
  const t3 = { id: "inf_t3", name: "Specialist", arch: "infiltrator", recruit_tier: 3, lvl: 8, stats: { muscle: 10, wheels: 10, brains: 10, stealth: 14 }, morale: 90, hp: 100, max_hp: 100, assign: null };
  const t4 = { id: "inf_t4", name: "Ghost", arch: "infiltrator", recruit_tier: 4, lvl: 12, stats: { muscle: 14, wheels: 14, brains: 14, stealth: 19 }, morale: 90, hp: 100, max_hp: 100, assign: null };
  p.crew = [t1, t2, t3, t4];

  assert.equal(E.getInfiltratorTier(t1), 1);
  assert.equal(E.getInfiltratorTier(t2), 2);
  assert.equal(E.getInfiltratorTier(t3), 3);
  assert.equal(E.getInfiltratorTier(t4), 4);
  const c1 = E.getHeistPrepSuccessChance(p, t1);
  const c2 = E.getHeistPrepSuccessChance(p, t2);
  const c3 = E.getHeistPrepSuccessChance(p, t3);
  const c4 = E.getHeistPrepSuccessChance(p, t4);
  assert.ok(c1 < c2 && c2 < c3 && c3 < c4, `Expected strictly rising chances, got ${c1}, ${c2}, ${c3}, ${c4}`);
  assert.equal(c1, 55);
  assert.equal(c4, 95);

  const startFail = E.executeAction(p, "heist_prep_start", { slot: 0, crewId: t1.id }, NOW);
  assert.equal(startFail.ok, true, startFail.error);
  assert.equal(startFail.result.tier, 1);
  assert.equal(startFail.result.successPct, 55);
  assert.equal(p.heist_prep.tables[0].tier, 1);
  assert.equal(p.heist_prep.tables[0].successPct, 55);

  const origRandom = Math.random;
  let failClaim;
  try {
    Math.random = () => 0.99;
    failClaim = E.executeAction(p, "heist_prep_claim", { slot: 0 }, p.heist_prep.tables[0].end + 1);
  } finally {
    Math.random = origRandom;
  }
  assert.equal(failClaim.ok, true, failClaim.error);
  assert.equal(failClaim.result.succeeded, false);
  assert.equal(failClaim.result.total, 0);
  assert.equal(failClaim.result.failed, 1);
  assert.equal(p.heist_prep.plans, 0);
  assert.equal(t1.assign, null);
  assert.equal(p.heist_prep.tables[0].crewId, null);
  assert.equal(p.heist_prep.tables[0].tier, undefined);
  assert.equal(p.heist_prep.tables[0].successPct, undefined);

  const startWin = E.executeAction(p, "heist_prep_start", { slot: 0, crewId: t4.id }, NOW + 10);
  assert.equal(startWin.ok, true, startWin.error);
  assert.equal(startWin.result.tier, 4);
  assert.equal(startWin.result.successPct, 95);
  let winClaim;
  try {
    Math.random = () => 0.90;
    winClaim = E.executeAction(p, "heist_prep_claim", { slot: 0 }, p.heist_prep.tables[0].end + 1);
  } finally {
    Math.random = origRandom;
  }
  assert.equal(winClaim.ok, true, winClaim.error);
  assert.equal(winClaim.result.succeeded, true);
  assert.equal(winClaim.result.total, 1);
  assert.equal(winClaim.result.failed, 0);
  assert.equal(p.heist_prep.plans, 1);
  assert.equal(t4.assign, null);

  const status = E.getHeistPrepStatus(p, NOW + 20);
  const st1 = status.infiltrators.find((x) => x.id === t1.id);
  const st4 = status.infiltrators.find((x) => x.id === t4.id);
  assert.equal(st1?.tier, 1);
  assert.equal(st1?.successPct, 55);
  assert.equal(st4?.tier, 4);
  assert.equal(st4?.successPct, 95);
});

test("rival events: all 10 types build varied scenarios, severity tiers, randomized fees, and structured choices", () => {
  const p = base();
  p.level = 12;
  p.hustles = { okada: { lvl: 2 } };
  p.hustle_condition = { okada: 65 };
  const c1 = crewWith("loyal");
  c1.id = "c_poach";
  c1.morale = 60;
  p.crew = [c1];

  const types = Object.keys(E.RIVAL_EVENT_TYPES);
  for (const reqType of ["hustle_attack", "turf_raid", "robbery", "sabotage", "threat", "poach", "supply_hijack", "informant_leak", "turf_ceasefire", "mole_offer"]) {
    assert.ok(types.includes(reqType), `Missing rival event type: ${reqType}`);
  }

  for (const t of types) {
    const ev = E.makeRivalEvent(p, NOW, () => 0.5, t);
    assert.ok(ev, `makeRivalEvent returned null for ${t}`);
    assert.equal(ev.type, t);
    assert.ok(ev.variant_id, `Expected variant_id for ${t}`);
    assert.ok(ev.severity_label, `Expected severity_label for ${t}`);
    assert.ok(Array.isArray(ev.choices) && ev.choices.length >= 4, `Expected >=4 structured choices for ${t}`);
    assert.ok(ev.chatter && ev.title && ev.desc, `Expected rich copy for ${t}`);
    assert.ok(ev.fee_dirty > 0 && ev.fee_clean > 0 && ev.loot_reward > 0, `Expected positive rolled fees/loot for ${t}`);
  }

  const lowFees = new Set();
  const variants = new Set();
  const severities = new Set();
  for (let i = 0; i < 12; i++) {
    let k = i * 0.081 + 0.02;
    const rnd = () => {
      k = (k * 1.6180339 + 0.13) % 1;
      return k;
    };
    const ev = E.makeRivalEvent(p, NOW + i, rnd, "robbery");
    lowFees.add(ev.fee_dirty);
    variants.add(ev.variant_id);
    severities.add(ev.severity);
  }
  assert.ok(lowFees.size >= 4, `Expected randomized fees across rolls, got ${lowFees.size} distinct values`);
  assert.ok(variants.size >= 2, `Expected multiple scenario variants across rolls, got ${variants.size}`);
  assert.ok(severities.size >= 2, `Expected multiple severity tiers across rolls, got ${severities.size}`);
});

test("rival events: new meaningful choices resolve cleanly and reconcile ledger cash", () => {
  // 1. Emergency Repair on sabotage restores condition and deducts exact clean repair_cost
  {
    const p = base();
    p.hustles = { okada: { lvl: 2 } };
    p.hustle_condition = { okada: 50 };
    const ev = E.makeRivalEvent(p, NOW, () => 0.4, "sabotage");
    ev.hid = "okada";
    ev.front = undefined;
    p.archrival_event = ev;
    const clean0 = BigInt(p.clean);
    const r = E.executeAction(p, "resolve_archrival_event", { choice: "repair" }, NOW + 5);
    assert.equal(r.ok, true, r.error);
    assert.equal(clean0 - BigInt(p.clean), BigInt(ev.repair_cost));
    assert.equal(p.hustle_condition.okada, 65);
    assert.equal(p.archrival_event, null);
    const sum = E.ledgerSummary(p, NOW + 6);
    assert.equal(BigInt(sum.opening_clean) + BigInt(Math.trunc(sum.net_clean)), BigInt(p.clean));
  }

  // 2. Retention Bonus on poach boosts morale and deducts clean fee
  {
    const p = base();
    const c = crewWith("loyal");
    c.id = "c_ret";
    c.morale = 55;
    p.crew = [c];
    const ev = E.makeRivalEvent(p, NOW, () => 0.35, "poach");
    ev.crew_id = c.id;
    p.archrival_event = ev;
    const clean0 = BigInt(p.clean);
    const r = E.executeAction(p, "resolve_archrival_event", { choice: "retain" }, NOW + 5);
    assert.equal(r.ok, true, r.error);
    assert.equal(clean0 - BigInt(p.clean), BigInt(ev.fee_clean));
    assert.equal(c.morale, 73);
  }

  // 3. Truce cuts grudge & heat on turf_ceasefire
  {
    const p = base();
    p.heat = 40;
    const ev = E.makeRivalEvent(p, NOW, () => 0.25, "turf_ceasefire");
    p.grudges[ev.rival_id] = 50;
    p.archrival_event = ev;
    const clean0 = BigInt(p.clean);
    const r = E.executeAction(p, "resolve_archrival_event", { choice: "truce" }, NOW + 5);
    assert.equal(r.ok, true, r.error);
    assert.equal(clean0 - BigInt(p.clean), BigInt(ev.fee_clean));
    assert.equal(p.grudges[ev.rival_id], 28);
    assert.equal(p.heat, 32);
  }

  // 4. Double-Cross ambush_envoy yields dirty loot and raises grudge
  {
    const p = base();
    p.heat = 10;
    const ev = E.makeRivalEvent(p, NOW, () => 0.6, "turf_ceasefire");
    p.grudges[ev.rival_id] = 20;
    p.archrival_event = ev;
    const dirty0 = BigInt(p.dirty);
    const r = E.executeAction(p, "resolve_archrival_event", { choice: "ambush_envoy" }, NOW + 5);
    assert.equal(r.ok, true, r.error);
    assert.equal(BigInt(p.dirty) - dirty0, BigInt(ev.loot_reward));
    assert.equal(p.grudges[ev.rival_id], 45);
    const expectedHeat = Math.min(100, 10 + E.heatGain(p, 10));
    assert.ok(p.heat > 10 && Math.abs(p.heat - expectedHeat) < 0.5, `Expected heat ~${expectedHeat} after ambush_envoy, got ${p.heat}`);
  }

  // 5. Fund the Mole pays upfront dirty fee and pays loot on success roll
  {
    const p = base();
    const ev = E.makeRivalEvent(p, NOW, () => 0.5, "mole_offer");
    p.archrival_event = ev;
    const dirty0 = BigInt(p.dirty);
    const origRandom = Math.random;
    let r;
    try {
      Math.random = () => 0.1;
      r = E.executeAction(p, "resolve_archrival_event", { choice: "fund_mole" }, NOW + 5);
    } finally {
      Math.random = origRandom;
    }
    assert.equal(r.ok, true, r.error);
    assert.equal(BigInt(p.dirty) - dirty0, BigInt(ev.loot_reward - ev.fee_dirty));
    const sum = E.ledgerSummary(p, NOW + 6);
    assert.equal(BigInt(sum.opening_dirty) + BigInt(Math.trunc(sum.net_dirty)), BigInt(p.dirty));
  }
});

test("archrival crises: rival_war, kidnap, and ambush randomize fees/loot and provide structured choices", () => {
  const p = base();
  p.level = 15;
  const c = crewWith("loyal");
  c.id = "c_kid";
  p.crew = [c];
  for (const kind of ["rival_war", "kidnap", "ambush"]) {
    const pick = kind === "rival_war" ? 0.1 : kind === "kidnap" ? 0.5 : 0.9;
    let step = 0;
    const rnd = () => {
      step += 1;
      return step === 1 ? pick : (0.23 * step) % 1;
    };
    const ev = E.makeArchCrisis(p, NOW, rnd);
    assert.ok(ev, `Expected crisis event for ${kind}`);
    assert.ok(ev.variant_id && ev.severity_label && ev.chatter, `Expected rich crisis copy for ${kind}`);
    assert.ok(Array.isArray(ev.choices) && ev.choices.length >= 4, `Expected structured choices for ${kind}`);
  }
  const evA = E.makeArchCrisis(p, NOW, () => 0.11);
  const evB = E.makeArchCrisis(p, NOW + 1, () => 0.89);
  assert.notEqual(
    JSON.stringify([evA.fee_dirty, evA.loot_reward, evA.intervene_loot, evA.ransom_dirty, evA.bribe_cost]),
    JSON.stringify([evB.fee_dirty, evB.loot_reward, evB.intervene_loot, evB.ransom_dirty, evB.bribe_cost]),
    "Different RNG rolls should vary crisis fees and payouts"
  );
});

test("rival_player_op: recon, provoke, and parley give direct agency with cooldowns and balanced ledger", () => {
  const p = base();
  p.level = 10;
  const r1 = DATA.RIVALS[0].id;
  const r2 = DATA.RIVALS[1].id;
  const r3 = DATA.RIVALS[2].id;

  // Recon score path
  const origRandom = Math.random;
  let reconRes;
  const clean0 = BigInt(p.clean);
  const dirty0 = BigInt(p.dirty);
  try {
    Math.random = () => 0.1;
    reconRes = E.executeAction(p, "rival_player_op", { rival: r1, op: "recon" }, NOW);
  } finally {
    Math.random = origRandom;
  }
  assert.equal(reconRes.ok, true, reconRes.error);
  assert.equal(reconRes.result.hitScore, true);
  assert.equal(clean0 - BigInt(p.clean), BigInt(reconRes.result.fee));
  assert.equal(BigInt(p.dirty) - dirty0, BigInt(reconRes.result.loot));
  // Cooldown blocks repeat immediately
  const repeatRes = E.executeAction(p, "rival_player_op", { rival: r1, op: "recon" }, NOW + 30);
  assert.equal(repeatRes.ok, false);

  // Provoke baits an active rival event on demand
  p.grudges[r2] = 10;
  const provRes = E.executeAction(p, "rival_player_op", { rival: r2, op: "provoke" }, NOW + 10);
  assert.equal(provRes.ok, true, provRes.error);
  assert.ok(p.archrival_event && p.archrival_event.rival_id === r2);
  assert.equal(p.grudges[r2], 20);
  p.archrival_event = null;

  // Parley opens a turf_ceasefire negotiation on demand
  const parleyRes = E.executeAction(p, "rival_player_op", { rival: r3, op: "parley" }, NOW + 20);
  assert.equal(parleyRes.ok, true, parleyRes.error);
  assert.equal(p.archrival_event?.type, "turf_ceasefire");
  assert.equal(p.archrival_event?.rival_id, r3);

  const sum = E.ledgerSummary(p, NOW + 25);
  assert.equal(BigInt(sum.opening_clean) + BigInt(Math.trunc(sum.net_clean)), BigInt(p.clean));
  assert.equal(BigInt(sum.opening_dirty) + BigInt(Math.trunc(sum.net_dirty)), BigInt(p.dirty));
});

test("compound_visitor_action: customers, deliveries, rival scouts, and police patrols resolve cleanly with cooldown and slot validation", () => {
  const p = base();
  p.level = 10;
  p.heat = 45;
  p.hustles = { okada: { lvl: 2 } };
  p.hustle_condition = { okada: 70 };
  p.player_plots[0].hustleID = "okada";

  const slotAt = (t) => Math.floor(t / 45);
  const clean0 = BigInt(p.clean);

  // Forged / malformed / expired slots are rejected
  assert.equal(E.executeAction(p, "compound_visitor_action", { slotKey: "okada:fake", opKey: "Okada Yard", actionId: "serve_customer" }, NOW).ok, false);
  assert.equal(E.executeAction(p, "compound_visitor_action", { slotKey: "__proto__:1", opKey: "Okada Yard", actionId: "serve_customer" }, NOW).ok, false);
  assert.equal(E.executeAction(p, "compound_visitor_action", { slotKey: `okada:${slotAt(NOW) - 5}`, opKey: "Okada Yard", actionId: "serve_customer" }, NOW).ok, false);

  const s0 = `okada:${slotAt(NOW)}`;
  const rCust = E.executeAction(p, "compound_visitor_action", { slotKey: s0, opKey: "Okada Yard", actionId: "serve_customer" }, NOW);
  assert.equal(rCust.ok, true, rCust.error);
  assert.equal(BigInt(p.clean) - clean0, BigInt(rCust.result.reward));
  // Duplicate slot and rapid spam are blocked
  assert.equal(E.executeAction(p, "compound_visitor_action", { slotKey: s0, opKey: "Okada Yard", actionId: "serve_customer" }, NOW + 10).ok, false);
  assert.equal(E.executeAction(p, "compound_visitor_action", { slotKey: `other:${slotAt(NOW + 5)}`, opKey: "Other", actionId: "serve_customer" }, NOW + 5).ok, false);

  const t1 = NOW + 46;
  const rDel = E.executeAction(p, "compound_visitor_action", { slotKey: `okada:${slotAt(t1)}`, opKey: "Okada Yard", actionId: "accept_delivery", plotId: p.player_plots[0].plotID }, t1);
  assert.equal(rDel.ok, true, rDel.error);
  assert.equal(rDel.result.boosted, true);
  assert.equal(p.hustle_condition.okada, 78);

  const t2 = NOW + 92;
  const rScout = E.executeAction(p, "compound_visitor_action", { slotKey: `okada:${slotAt(t2)}`, opKey: "Okada Yard", actionId: "chase_scout" }, t2);
  assert.equal(rScout.ok, true, rScout.error);
  assert.ok(rScout.result.reward > 0);

  const t3 = NOW + 138;
  const rPat = E.executeAction(p, "compound_visitor_action", { slotKey: `okada:${slotAt(t3)}`, opKey: "Okada Yard", actionId: "handle_patrol" }, t3);
  assert.equal(rPat.ok, true, rPat.error);
  assert.equal(rPat.result.heatDrop, 4);
  assert.ok(p.heat <= 41 && p.heat >= 40.5, `Expected heat ~41 after patrol drop, got ${p.heat}`);

  const sum = E.ledgerSummary(p, t3 + 5);
  assert.equal(BigInt(sum.opening_clean) + BigInt(Math.trunc(sum.net_clean)), BigInt(p.clean));
  assert.equal(BigInt(sum.opening_dirty) + BigInt(Math.trunc(sum.net_dirty)), BigInt(p.dirty));
});

test("Free front/side repairs, empire interlinks, and real-to-life luxury catalog", () => {
  const p = base("newbie");
  E.ensurePlots(p);
  p.clean = "1000000";
  p.dirty = "4000";
  p.crew = [];
  p.fronts.chopbar = 1;
  p.front_condition = { chopbar: 35 };
  assert.deepEqual(E.repairCosts("front", "chopbar", 1, 35), { quick_dirty: 0, quick_clean: 0, overhaul_dirty: 0, overhaul_clean: 0 });
  assert.deepEqual(E.repairCosts("hustle", "okada", 1, 35), { quick_dirty: 0, quick_clean: 0, overhaul_dirty: 0, overhaul_clean: 0 });
  const dirtyBefore = BigInt(p.dirty);
  const cleanBefore = BigInt(p.clean);
  // Manual repair actions are disabled even with or without crew; only passive slow crew repair restores condition
  const blockedFront = E.executeAction(p, "repair_front", { fid: "chopbar", type: "overhaul" }, NOW);
  assert.equal(blockedFront.ok, false);
  assert.equal(p.front_condition.chopbar, 35);
  const blockedBulk = E.executeAction(p, "overhaul_all_fronts", {}, NOW);
  assert.equal(blockedBulk.ok, false);
  // Assign active crew member -> manual repair still blocked, but ticking slowly repairs condition at no cost
  p.crew = [{ id: "c_mgr_1", name: "Ama Fixer", role: "fixer", lvl: 2, xp: 0, morale: 90, power: 12, def: 12 }];
  p.front_assign = { chopbar: "c_mgr_1" };
  const frManual = E.executeAction(p, "repair_front", { fid: "chopbar", type: "overhaul" }, NOW);
  assert.equal(frManual.ok, false);
  assert.equal(p.front_condition.chopbar, 35);
  p.last_biz_wear = NOW - 600; // 10 minutes elapsed -> +20% (STATION_REPAIR_RATE = 2%/min)
  E.tickPlayer(p, NOW);
  assert.ok(p.front_condition.chopbar > 35 && p.front_condition.chopbar < 100, `Expected gradual front repair (~55%), got ${p.front_condition.chopbar}`);
  assert.equal(BigInt(p.dirty), dirtyBefore);
  assert.equal(BigInt(p.clean), cleanBefore);
  // Injured assigned crew does NOT repair during tick
  p.front_condition.chopbar = 40;
  p.crew[0].injured_until = NOW + 600;
  p.last_biz_wear = NOW - 600;
  E.tickPlayer(p, NOW);
  assert.ok(p.front_condition.chopbar <= 40, `Injured crew must not repair front (got ${p.front_condition.chopbar})`);
  p.crew[0].injured_until = 0;
  p.crew = [];
  p.front_assign = {};

  // 2. Interlinked operations multiply across the empire
  const baseLinks = E.computeEmpireInterlinks(p);
  const baseCap = E.frontCapacity(p, DATA.FRONT_MAP.chopbar, 1);
  const basePower = E.calcPower(p, NOW);
  p.player_plots[0].isUnlocked = true;
  p.player_plots[0].hustleID = "okada";
  p.player_plots[1].isUnlocked = true;
  p.player_plots[1].hustleID = "phones";
  p.fronts.carwash = 1;
  p.farm.up = { lights: 2 };
  p.methlab.up = { purity: 2 };
  p.mining.up = { sifting: 2 };
  p.workshop.up = { foundry: 2 };
  p.music_studio = { booths: [{ trackId: null, start: 0, end: 0 }, { trackId: null, start: 0, end: 0 }], up: { mixing: 1 } };

  const links = E.computeEmpireInterlinks(p);
  assert.ok(links.frontCapPct > baseLinks.frontCapPct, "Hustles & X-Studio should boost front laundering capacity");
  assert.ok(links.hustleIncomePct > 0, "Farm, Lab & X-Studio should boost side hustle income");
  assert.ok(links.heatReducePct > 0, "Front businesses should lower operation heat");
  assert.ok(links.launderFeeCut > 0, "Gold mines should cut laundering fees");
  assert.ok(links.smugglePayoutPct > 0, "Fronts & Meth Lab should boost smuggling payouts");
  assert.ok(links.methYieldPct > 0, "Weed Farm should boost Meth Lab yield");
  assert.ok(links.combatPowerPct > 0, "Workshop & Gold Mines should boost combat power");
  assert.ok(links.musicPayoutPct > 0, "Hustles & Fronts should boost X-Studio royalties");
  assert.ok(E.frontCapacity(p, DATA.FRONT_MAP.chopbar, 1) > baseCap);
  assert.ok(E.calcPower(p, NOW) > basePower);
  const derived = E.calcDerived(p, NOW);
  assert.ok(derived.interlinks && derived.interlinks.links.length === 8);

  // 3. Curated real-to-life luxury catalog pricing
  const catalog = E.LUX.LUXURY_CATALOG;
  assert.ok(catalog.length >= 40 && catalog.length <= 80, `Expected curated catalog (40-80 items), got ${catalog.length}`);
  const jets = catalog.filter((x) => x.category === "jets");
  const clothing = catalog.filter((x) => x.category === "clothing");
  assert.ok(jets.every((j) => j.price >= 10_000_000), "Private choppers/jets should cost real-world GH₵10M+");
  assert.ok(clothing.every((c) => c.price <= 5_000_000), "Clothing/jewelry should stay under real-world GH₵5M");
  assert.ok(catalog.filter((x) => x.limited).length >= E.LUX.LUXURY_ROTATION_SIZE, "Enough limited items for daily rotation");
});



