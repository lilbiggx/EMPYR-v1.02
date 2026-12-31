import test from "node:test";
import assert from "node:assert/strict";
import {
  createPlayer,
  executeAction,
  calcDerived,
  tickPlayer,
  crewCapLimit,
  apartmentCrewBonus,
  genCrew,
  getApartmentCompoundSpec,
  DATA,
  OBUASI_MAP,
} from "./.build/engine.mjs";

test("8 tiered apartments exist across turf tiers 1-4 giving +1 to +5 crew cap", () => {
  assert.equal(DATA.APARTMENTS.length, 8);
  const tiers = new Map();
  let totalBonus = 0;
  for (const apt of DATA.APARTMENTS) {
    assert.ok(apt.tier >= 1 && apt.tier <= 4, `unexpected tier ${apt.tier} for ${apt.id}`);
    assert.ok(apt.crewBonus >= 1 && apt.crewBonus <= 5, `unexpected bonus ${apt.crewBonus} for ${apt.id}`);
    tiers.set(apt.tier, (tiers.get(apt.tier) || 0) + 1);
    totalBonus += apt.crewBonus;
    const turf = OBUASI_MAP.EMPIRE_TURF_BY_ID[apt.turfId];
    assert.ok(turf, `turf ${apt.turfId} missing for ${apt.id}`);
    assert.equal(turf.tier, apt.tier, `${apt.id} tier should match ${apt.turfId} tier`);
  }
  assert.equal(tiers.get(1), 2);
  assert.equal(tiers.get(2), 2);
  assert.equal(tiers.get(3), 2);
  assert.equal(tiers.get(4), 2);
  assert.equal(totalBonus, 21);
});

test("all 8 apartment map sites sit inside matching turf bounds and are spread across the map", () => {
  assert.equal(OBUASI_MAP.APARTMENT_MAP_SITES.length, 8);
  const sites = OBUASI_MAP.APARTMENT_MAP_SITES;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const site of sites) {
    const turf = OBUASI_MAP.EMPIRE_TURF_BY_ID[site.turfId];
    assert.ok(turf, `missing turf ${site.turfId}`);
    const [xMin, xMax, zMin, zMax] = turf.box;
    assert.ok(
      site.x >= xMin && site.x <= xMax && site.z >= zMin && site.z <= zMax,
      `${site.apartmentId} (${site.x}, ${site.z}) outside ${site.turfId} bounds [${xMin}..${xMax}, ${zMin}..${zMax}]`
    );
    minX = Math.min(minX, site.x);
    maxX = Math.max(maxX, site.x);
    minZ = Math.min(minZ, site.z);
    maxZ = Math.max(maxZ, site.z);
  }
  // Verify wide map spread across both axes (> 300 units wide & deep)
  assert.ok(maxX - minX >= 300, `expected horizontal spread >= 300, got ${maxX - minX}`);
  assert.ok(maxZ - minZ >= 300, `expected vertical spread >= 300, got ${maxZ - minZ}`);
  // Minimum pairwise distance > 60 units so compounds never cluster together
  for (let i = 0; i < sites.length; i++) {
    for (let j = i + 1; j < sites.length; j++) {
      const dist = Math.hypot(sites[i].x - sites[j].x, sites[i].z - sites[j].z);
      assert.ok(dist >= 60, `${sites[i].apartmentId} and ${sites[j].apartmentId} are too close (${dist.toFixed(1)})`);
    }
  }
});

test("each of the 8 apartments builds a valid dedicated 3D compound spec", () => {
  for (const apt of DATA.APARTMENTS) {
    const spec = getApartmentCompoundSpec(apt.id);
    assert.equal(spec.opKey, "apartments");
    assert.equal(spec.tier, apt.tier);
    assert.equal(spec.lotMode, "compound");
    assert.ok(spec.rooms.length >= 3, `${apt.id} should have at least 3 compound rooms`);
    assert.ok(spec.stations.length >= 3, `${apt.id} should have interactive stations`);
    assert.ok(spec.walls.length >= 4, `${apt.id} should have exterior walls`);
    assert.ok(spec.grid.cols > 0 && spec.grid.rows > 0, `${apt.id} should have walkable nav grid`);
    assert.ok(spec.stations.some((s) => s.id === "apt_caretaker"), `${apt.id} missing caretaker bench station`);
  }
});

test("buy, turf-gate, passive wear, bonus suspension, manual repair blocked, and crew-only repair", () => {
  const now = 1_700_000_000;
  const p = createPlayer("AptBoss", "osu", "enforcer");
  p.dirty = "500000";
  p.clean = "5000000";
  p.last_biz_wear = now;

  // Base crew cap starts at 9 (0 quarters, 0 apartments)
  assert.equal(crewCapLimit(p), 9);

  // Tier 4 apartment in locked turf (zone_5) must fail
  const lockedRes = executeAction(p, "buy_apartment", { id: "apt_8" }, now);
  assert.equal(lockedRes.ok, false);
  assert.match(String(lockedRes.error || ""), /Unlock/i);

  // Tier 1 apartment in starting turf (zone_21) can be bought right away
  const buyRes = executeAction(p, "buy_apartment", { id: "apt_1" }, now);
  assert.equal(buyRes.ok, true, buyRes.error);
  assert.equal(apartmentCrewBonus(p), 1);
  assert.equal(crewCapLimit(p), 10);

  // Unlock Tier 4 zone_5 and buy Sanso Canopy Penthouse (+5 crew cap)
  p.pacified_turfs = { ...(p.pacified_turfs || {}), zone_5: now };
  const buy8 = executeAction(p, "buy_apartment", { id: "apt_8" }, now);
  assert.equal(buy8.ok, true, buy8.error);
  assert.equal(apartmentCrewBonus(p), 6);
  assert.equal(crewCapLimit(p), 15);

  const d = calcDerived(p, now);
  assert.equal(d.crew_cap, 15);
  assert.equal(d.apartment_crew_bonus, 6);
  assert.equal(d.apartments.length, 8);

  // Passive wear after 100 minutes without caretaker drops condition by ~20%
  p.last_biz_wear = now;
  tickPlayer(p, now + 100 * 60);
  const condAfter100m = p.apartment_condition.apt_1;
  assert.ok(condAfter100m < 100 && condAfter100m >= 75, `expected wear around 80%, got ${condAfter100m}`);
  assert.equal(apartmentCrewBonus(p), 6, "bonus stays active above 25% condition");

  // Drop below 25% worn threshold -> bonus suspends until repaired by crew
  p.apartment_condition.apt_1 = 20;
  assert.equal(apartmentCrewBonus(p), 5, "worn apartment below 25% suspends +1 bonus");
  assert.equal(crewCapLimit(p), 14);

  // Manual cash repair MUST be disabled just like front & side businesses
  const manualMaintRes = executeAction(p, "maintain_apartment", { id: "apt_1" }, now + 100 * 60);
  assert.equal(manualMaintRes.ok, false);
  assert.match(String(manualMaintRes.error || ""), /Manual repairs are disabled/i);
  assert.equal(p.apartment_condition.apt_1, 20, "condition must stay unchanged after blocked manual repair");

  // Assign active crew caretaker -> passively repairs condition and restores +1 bonus above 25%
  p.last_biz_wear = now + 200 * 60;
  const caretaker = genCrew("enforcer", 1);
  caretaker.assign = null;
  p.crew.push(caretaker);
  const assignRes = executeAction(p, "assign_apartment_crew", { id: "apt_1", cid: caretaker.id }, now + 200 * 60);
  assert.equal(assignRes.ok, true, assignRes.error);
  assert.equal(caretaker.assign, "apartment:apt_1");

  tickPlayer(p, now + 210 * 60); // +10 mins -> +20% condition (20 -> 40)
  assert.ok(p.apartment_condition.apt_1 >= 39, `expected caretaker repair to ~40%, got ${p.apartment_condition.apt_1}`);
  assert.equal(apartmentCrewBonus(p), 6, "bonus re-enables once crew repairs above 25%");
});
