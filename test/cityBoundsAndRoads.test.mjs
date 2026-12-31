// Automated validation suite for Whole-Model Asset Boundaries, Road/Rail Clearance,
// Traffic Lights, Streetlamps, and Procedural Buildings. Run: npm test
import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_LAYOUT_SEED,
  EW_ROAD_DEFS,
  NS_ROAD_DEFS,
  buildCityLayout,
  normalizeZoneBounds,
  pointInZoneBounds,
  boxesOverlap,
  getValidRoadJunctions,
  isPointInWater,
  buildStreetlampData,
  computeCleanRoadSpans,
  segmentIntersectsAABB,
  routeIntersectsObstacles,
} from "../src/components/three/cityLayout.js";

const TEST_SEEDS = [DEFAULT_LAYOUT_SEED, 1, 42, 1337, 9999];

test("Every landmark in allLandmarkZones has valid whole-model bounding boxes (minX < maxX, minZ < maxZ)", () => {
  for (const seed of TEST_SEEDS) {
    const layout = buildCityLayout(seed);
    assert.ok(layout.allLandmarkZones && layout.allLandmarkZones.length > 0);
    for (const z of layout.allLandmarkZones) {
      const b = normalizeZoneBounds(z);
      assert.ok(b.minX < b.maxX, `Zone ${z.id || z.name} invalid X: minX=${b.minX}, maxX=${b.maxX}`);
      assert.ok(b.minZ < b.maxZ, `Zone ${z.id || z.name} invalid Z: minZ=${b.minZ}, maxZ=${b.maxZ}`);
      assert.ok(b.hw > 0 && b.hd > 0, `Zone ${z.id || z.name} has zero or negative half extents`);
    }
  }
});

test("Kotoka Airport Complex whole-model AABB is cleanly bounded and cuts overlapping roads", () => {
  for (const seed of TEST_SEEDS) {
    const layout = buildCityLayout(seed);
    const apZone = layout.allLandmarkZones.find((z) => z.id === "airport");
    assert.ok(apZone, `Missing airport zone in seed ${seed}`);
    const b = normalizeZoneBounds(apZone);
    assert.equal(apZone.cutRoads, true, "Airport must cut intersecting roads");
    // Runway threshold must sit safely between EW -120 and EW -88
    assert.ok(b.minZ > -120.0, `Airport runway threshold ${b.minZ} encroaches on EW -120`);
    assert.ok(b.maxZ < -88.0, `Airport terminal entrance ${b.maxZ} encroaches on EW -88`);
    // Runway width spans full runway and terminal
    assert.ok(b.maxX - b.minX >= 60.0, `Airport whole-model span should cover >=60m runway and apron`);
  }
});

test("Legon University whole-model AABB sits strictly inside block [52..70] x [-88..-74] with clearance on all 4 sides", () => {
  for (const seed of TEST_SEEDS) {
    const layout = buildCityLayout(seed);
    const unZone = layout.allLandmarkZones.find((z) => z.id === "university");
    assert.ok(unZone, `Missing university zone in seed ${seed}`);
    const b = normalizeZoneBounds(unZone);
    assert.equal(unZone.cutRoads, true, "University must cut intersecting roads");
    // Must sit with clearance from surrounding roads (NS 52, NS 70, EW -88, EW -74)
    assert.ok(b.minX > 52.0 + 1.5, `University West flank ${b.minX} too close to NS 52`);
    assert.ok(b.maxX < 70.0 - 1.5, `University East flank ${b.maxX} too close to NS 70`);
    assert.ok(b.minZ > -88.0 + 1.5, `University North flank ${b.minZ} too close to EW -88`);
    assert.ok(b.maxZ < -74.0 + 1.5, `University South courtyard ${b.maxZ} too close to EW -74`);
  }
});

test("Central Train Station whole-model AABB covers the passenger entrance / headhouse and platform tracks", () => {
  for (const seed of TEST_SEEDS) {
    const layout = buildCityLayout(seed);
    const tsZone = layout.allLandmarkZones.find((z) => z.id === "train_station" || z.id === "trainStation");
    assert.ok(tsZone, `Missing train station zone in seed ${seed}`);
    const b = normalizeZoneBounds(tsZone);
    assert.equal(tsZone.cutRoads, true, "Train station must cut intersecting roads");
    // Station headhouse extends south of rail line
    assert.ok(b.maxZ >= tsZone.z + 2.5, `Train station south entrance ${b.maxZ} must encompass passenger headhouse`);
    assert.ok(b.minZ <= tsZone.z - 2.0, `Train station north platforms ${b.minZ} must encompass rail sidings`);
    assert.ok(b.maxX - b.minX >= 14.0, `Train station width must cover concourse`);
  }
});

test("Royal Accra Golf Course & Obuasi Apex Mine whole-model footprints cover their bounds and cut roads", () => {
  for (const seed of TEST_SEEDS) {
    const layout = buildCityLayout(seed);
    const gfZone = layout.allLandmarkZones.find((z) => z.id === "golf");
    const mnZone = layout.allLandmarkZones.find((z) => z.id === "obuasi_apex_mine");
    assert.ok(gfZone && mnZone, `Missing golf or obuasi_apex_mine zones in seed ${seed}`);
    const gfBox = normalizeZoneBounds(gfZone);
    const mnBox = normalizeZoneBounds(mnZone);
    assert.equal(gfZone.cutRoads, true);
    assert.equal(mnZone.cutRoads, true);
    assert.ok(gfBox.maxX - gfBox.minX >= 12.0, "Golf whole-model width should cover >=12m");
    assert.ok(gfBox.maxZ - gfBox.minZ >= 10.0, "Golf whole-model depth should cover >=10m");
    assert.ok(mnBox.maxX - mnBox.minX >= 30.0, "Mine whole-model width should cover >=30m");
    assert.ok(mnBox.maxZ - mnBox.minZ >= 25.0, "Mine whole-model depth should cover >=25m");
  }
});

test("All road junctions in getValidRoadJunctions strictly avoid cutRoads landmarks and water", () => {
  for (const seed of TEST_SEEDS) {
    const layout = buildCityLayout(seed);
    const junctions = getValidRoadJunctions(layout, NS_ROAD_DEFS, EW_ROAD_DEFS);
    assert.ok(junctions.length > 50, `Expected >50 valid junctions, got ${junctions.length}`);

    const cutZones = layout.allLandmarkZones.filter((z) => z.cutRoads);
    for (const j of junctions) {
      assert.equal(isPointInWater(j.ix, j.iz), false, `Junction at (${j.ix}, ${j.iz}) is in water`);
      for (const cz of cutZones) {
        const b = normalizeZoneBounds(cz, 0.4);
        const inside = j.ix >= b.minX && j.ix <= b.maxX && j.iz >= b.minZ && j.iz <= b.maxZ;
        assert.equal(
          inside,
          false,
          `Junction at (${j.ix}, ${j.iz}) placed inside cutRoads landmark ${cz.id || cz.name}`
        );
      }
      for (const pl of layout.allPlayerPlotCoords) {
        const insidePlot = Math.abs(j.ix - pl.x) < 2.25 && Math.abs(j.iz - pl.z) < 2.15;
        assert.equal(insidePlot, false, `Junction at (${j.ix}, ${j.iz}) placed inside player plot ${pl.id}`);
      }
    }
  }
});

test("Dynamic streetlamps in buildStreetlampData strictly avoid whole-model landmarks, plots, and water", () => {
  for (const seed of TEST_SEEDS) {
    const layout = buildCityLayout(seed);
    const lamps = buildStreetlampData(layout);
    assert.ok(lamps.length > 100, `Expected >100 streetlamps, got ${lamps.length}`);

    for (const lamp of lamps) {
      assert.equal(
        isPointInWater(lamp.x, lamp.z),
        false,
        `Streetlamp at (${lamp.x}, ${lamp.z}) placed in water`
      );
      for (const z of layout.allLandmarkZones) {
        const b = normalizeZoneBounds(z, 0.3);
        const inside = lamp.x >= b.minX && lamp.x <= b.maxX && lamp.z >= b.minZ && lamp.z <= b.maxZ;
        assert.equal(
          inside,
          false,
          `Streetlamp at (${lamp.x}, ${lamp.z}) placed inside whole-model landmark ${z.id || z.name}`
        );
      }
      for (const pl of layout.allPlayerPlotCoords) {
        const insidePlot = Math.abs(lamp.x - pl.x) < 2.25 && Math.abs(lamp.z - pl.z) < 2.15;
        assert.equal(
          insidePlot,
          false,
          `Streetlamp at (${lamp.x}, ${lamp.z}) placed inside player plot ${pl.id}`
        );
      }
    }
  }
});

test("Zero clean road spans pass through Golf Course, Airport, Harbour, or any landmark/building across all seeds", () => {
  for (const seed of TEST_SEEDS) {
    const layout = buildCityLayout(seed);

    // Universal invariant: NO clean E-W or N-S road span overlaps ANY non-tunnel landmark zone AABB
    for (const r of EW_ROAD_DEFS) {
      const segs = computeCleanRoadSpans("ew", r.z, r.w, r.xMin, r.xMax, NS_ROAD_DEFS, layout, 0.2);
      for (const [x0, x1] of segs) {
        for (const z of layout.allLandmarkZones) {
          if (z.tunnelThrough) continue;
          const b = normalizeZoneBounds(z, 0.0);
          const hits = segmentIntersectsAABB(x0, r.z, x1, r.z, b.minX, b.maxX, b.minZ, b.maxZ);
          assert.equal(
            hits,
            false,
            `Seed ${seed}: E-W road z=${r.z} span [${x0}, ${x1}] passes through landmark ${z.id || z.name}`
          );
        }
      }
    }

    for (const r of NS_ROAD_DEFS) {
      const segs = computeCleanRoadSpans("ns", r.x, r.w, r.zMin, r.zMax, EW_ROAD_DEFS, layout, 0.2);
      for (const [z0, z1] of segs) {
        for (const z of layout.allLandmarkZones) {
          if (z.tunnelThrough) continue;
          const b = normalizeZoneBounds(z, 0.0);
          const hits = segmentIntersectsAABB(r.x, z0, r.x, z1, b.minX, b.maxX, b.minZ, b.maxZ);
          assert.equal(
            hits,
            false,
            `Seed ${seed}: N-S road x=${r.x} span [${z0}, ${z1}] passes through landmark ${z.id || z.name}`
          );
        }
      }
    }
  }
});

test("routeIntersectsObstacles strictly blocks routes through Race Course, Golf Course, Airport, and Harbour while permitting perimeter loops", () => {
  const LANE = 0.44;
  const cw = (x1, z1, x2, z2) => [
    [x1 + LANE, z2 - LANE],
    [x1 + LANE, z1 + LANE],
    [x2 - LANE, z1 + LANE],
    [x2 - LANE, z2 - LANE],
  ];

  for (const seed of TEST_SEEDS) {
    const layout = buildCityLayout(seed);
    // Routes that previously cut through Race Course & Golf Course (z=-28.5) MUST be rejected
    assert.equal(
      routeIntersectsObstacles(cw(-35.0, -28.5, 35.0, 22.8), true, layout, 0.45),
      true,
      `Seed ${seed}: Loop along z=-28.5 must be flagged as colliding with Race/Golf Course`
    );
    // Route cutting through Kotoka Airport (z=-104) MUST be rejected
    assert.equal(
      routeIntersectsObstacles(cw(-35.0, -104.0, 52.0, -88.0), true, layout, 0.45),
      true,
      `Seed ${seed}: Loop along z=-104 must be flagged as colliding with Kotoka Airport`
    );
    // Clean perimeter loop AROUND Race Course & Golf Course ([-35, -42, 35, -16.8]) MUST be accepted
    assert.equal(
      routeIntersectsObstacles(cw(-35.0, -42.0, 35.0, -16.8), true, layout, 0.45),
      false,
      `Seed ${seed}: Clean perimeter loop around Race/Golf Course should be obstacle-free`
    );
    // Clean downtown ring MUST be accepted
    assert.equal(
      routeIntersectsObstacles(cw(-19.2, -12.6, 22.0, 22.8), true, layout, 0.45),
      false,
      `Seed ${seed}: Downtown core ring should be obstacle-free`
    );
  }
});

