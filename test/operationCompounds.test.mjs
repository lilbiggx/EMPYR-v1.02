import test from "node:test";
import assert from "node:assert/strict";
import {
  ALL_OPERATION_COMPOUND_KEYS,
  buildFrontCompoundSpec,
  buildLandPlotCompoundSpec,
  findCompoundPath,
  getOperationCompoundSpec,
  getRoomAtPoint,
  hasOperationCompoundSpec,
} from "./.build/engine.mjs";

const EXPECTED_CORE_OPS = [
  "vault",
  "medical",
  "musicstudio",
  "streaming",
  "xstudio",
  "church",
  "cyberfraud",
  "robbery",
  "statement",
  "commodities",
  "betting",
  "areadon",
  "luxury",
  "shop",
  "locker",
  "skills",
  "bigman",
  "mercs",
  "crew",
  "market",
  "rivalevents",
  "encyclopedia",
];

test("heists uses classic UI and does not have a 3D compound blueprint", () => {
  assert.equal(hasOperationCompoundSpec("heists"), false, "Heists must use the classic UI, not a 3D compound");
});

test("every non-bespoke Empire operation has a complete 3D compound blueprint", () => {
  for (const opKey of EXPECTED_CORE_OPS) {
    assert.equal(hasOperationCompoundSpec(opKey), true, `Missing 3D compound blueprint for ${opKey}`);
    const spec = getOperationCompoundSpec(opKey);
    assert.ok(spec.rooms.length >= 2, `${opKey} should have at least 2 rooms`);
    assert.ok(spec.stations.length >= 2, `${opKey} should have at least 2 interactive stations`);
    assert.ok(spec.staff.length >= 1, `${opKey} should have at least 1 staff NPC`);
    assert.ok(spec.walls.length >= 4, `${opKey} should have exterior + interior walls`);

    // Verify grid has walkable cells and A* path connects all stations
    let walkableCount = 0;
    for (let i = 0; i < spec.grid.walkable.length; i++) {
      if (spec.grid.walkable[i] === 1) walkableCount++;
    }
    assert.ok(walkableCount > 30, `${opKey} nav grid must have walkable cells`);

    const s0 = spec.stations[0];
    assert.ok(getRoomAtPoint(spec, s0.standX, s0.standZ), `${opKey} station stand point must lie in a room`);
    for (let i = 1; i < spec.stations.length; i++) {
      const si = spec.stations[i];
      const path = findCompoundPath(spec, s0.standX, s0.standZ, si.standX, si.standZ);
      assert.ok(path.length >= 1, `${opKey} A* pathfinding must connect stations ${s0.id} -> ${si.id}`);
      assert.ok(getRoomAtPoint(spec, si.standX, si.standZ), `${opKey} station ${si.id} stand point must lie in a room`);
    }

    // Verify rich operation-specific room dressing props sit inside their room bounds
    assert.ok((spec.decorProps?.length || 0) >= 8, `${opKey} should have at least 8 thematic decor props`);
    assert.ok((spec.wallDecor?.length || 0) >= 2, `${opKey} should have at least 2 wall decor pieces`);
    assert.ok((spec.rugs?.length || 0) >= 1, `${opKey} should have at least 1 rug/floor marking`);
    for (const dp of spec.decorProps || []) {
      const room = spec.rooms.find((r) => r.id === dp.roomId);
      assert.ok(room, `${opKey} decor ${dp.id} must reference valid room ${dp.roomId}`);
      assert.ok(
        dp.x >= room.x1 && dp.x <= room.x2 && dp.z >= room.z1 && dp.z <= room.z2,
        `${opKey} decor ${dp.id} must sit inside room ${dp.roomId}`
      );
    }
  }
  assert.equal(ALL_OPERATION_COMPOUND_KEYS.length, EXPECTED_CORE_OPS.length);
});

test("core operation compounds vary widely in room counts and architectural layouts", () => {
  const signatures = new Set();
  const roomCounts = new Set();
  for (const opKey of EXPECTED_CORE_OPS) {
    const spec = getOperationCompoundSpec(opKey);
    roomCounts.add(spec.rooms.length);
    const sig = `${spec.rooms.length}:${spec.bounds.maxX - spec.bounds.minX}x${spec.bounds.maxZ - spec.bounds.minZ}:${spec.rooms
      .map((r) => `${(r.x2 - r.x1).toFixed(1)}x${(r.z2 - r.z1).toFixed(1)}`)
      .join(",")}`;
    signatures.add(sig);
  }
  assert.ok(roomCounts.has(3), "Must include 3-room compounds");
  assert.ok(roomCounts.has(4), "Must include 4-room compounds");
  assert.ok(roomCounts.has(5), "Must include 5-room compounds");
  assert.ok(
    signatures.size >= EXPECTED_CORE_OPS.length,
    `Expected all ${EXPECTED_CORE_OPS.length} core operations to have unique room layouts, got ${signatures.size}`
  );
});

test("empty and construction plots render open bare lots with zero compound walls or fake staff", () => {
  const emptyUnlocked = buildLandPlotCompoundSpec({
    plotId: 2,
    streetName: "Adansi Road",
    isUnlocked: true,
  });
  assert.equal(emptyUnlocked.lotMode, "empty_lot");
  assert.equal(emptyUnlocked.walls.length, 0);
  assert.equal(emptyUnlocked.stations.length, 0);
  assert.equal(emptyUnlocked.staff.length, 0);
  assert.equal(emptyUnlocked.neonSign, "");
  assert.equal(emptyUnlocked.decorProps?.length || 0, 0);

  const lockedPlot = buildLandPlotCompoundSpec({
    plotId: 5,
    streetName: "Wawase Strip",
    isUnlocked: false,
  });
  assert.equal(lockedPlot.lotMode, "empty_lot");
  assert.equal(lockedPlot.walls.length, 0);
  assert.equal(lockedPlot.stations.length, 0);
  assert.equal(lockedPlot.staff.length, 0);

  const constructionPlot = buildLandPlotCompoundSpec({
    plotId: 3,
    streetName: "Obuasi Market Lane",
    isUnlocked: true,
    buildingName: "Chop Bar",
  });
  assert.equal(constructionPlot.lotMode, "construction_lot");
  assert.equal(constructionPlot.walls.length, 0);
  assert.equal(constructionPlot.stations.length, 1);
  assert.equal(constructionPlot.staff.length, 0);
});

test("dynamic Street Hustle plot and Laundering Front 3D compounds build valid walkable layouts with thematic props", () => {
  const landSpec = buildLandPlotCompoundSpec({
    plotId: 4,
    streetName: "Tutuka Corner",
    businessName: "Chop Bar Express",
    hustleId: "chopbar",
    isUnlocked: true,
    level: 3,
    condition: 82,
  });
  assert.equal(landSpec.lotMode, "compound");
  assert.equal(landSpec.rooms.length, 2);
  assert.equal(landSpec.stations.length, 2);
  assert.equal(landSpec.stations[0].quickActions[0].kind, "plot_collect");
  assert.ok((landSpec.decorProps?.length || 0) >= 5, "Chop Bar plot should have thematic props");
  assert.ok(landSpec.decorProps?.some((d) => d.kind === "jollof_pot"), "Chop Bar plot should include jollof pot prop");
  const landPath = findCompoundPath(
    landSpec,
    landSpec.stations[0].standX,
    landSpec.stations[0].standZ,
    landSpec.stations[1].standX,
    landSpec.stations[1].standZ
  );
  assert.ok(landPath.length >= 1, "Land plot compound must have valid A* navigation between front & backroom");

  const frontSpec = buildFrontCompoundSpec({
    frontId: "carwash",
    frontName: "Obuasi Sparkle Carwash",
    level: 2,
    condition: 94,
  });
  assert.equal(frontSpec.rooms.length, 2);
  assert.equal(frontSpec.stations.length, 2);
  assert.equal(frontSpec.stations[0].quickActions[0].kind, "front_collect_batch");
  assert.ok((frontSpec.decorProps?.length || 0) >= 5, "Carwash front should have thematic props");
  assert.ok(frontSpec.decorProps?.some((d) => d.kind === "carwash_hose"), "Carwash front should include hose prop");
  const frontPath = findCompoundPath(
    frontSpec,
    frontSpec.stations[0].standX,
    frontSpec.stations[0].standZ,
    frontSpec.stations[1].standX,
    frontSpec.stations[1].standZ
  );
  assert.ok(frontPath.length >= 1, "Laundering front compound must have valid A* navigation");
});
