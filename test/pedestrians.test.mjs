// Automated water-safety & road/sidewalk compliance tests for pedestrians & WorldSim agents. Run: npm test
import test from "node:test";
import assert from "node:assert/strict";
import {
  EW_ROAD_DEFS,
  NS_ROAD_DEFS,
  RIVER_BRIDGES,
  VOLTA_RIVER_BRIDGES,
  isOnThamesBridge,
  isOnVoltaBridge,
  isPointInWater,
  segmentCrossesWater,
} from "../src/components/three/cityLayout.js";
import * as E from "./.build/engine.mjs";

test("All 17 Volta River bridges align with EW_ROAD_DEFS Z coordinates", () => {
  const ewZs = new Set(EW_ROAD_DEFS.map((r) => r.z));
  assert.equal(VOLTA_RIVER_BRIDGES.length, 17);
  for (const b of VOLTA_RIVER_BRIDGES) {
    assert.ok(ewZs.has(b.z), `Volta bridge z=${b.z} missing from EW_ROAD_DEFS`);
  }
  const nsXs = new Set(NS_ROAD_DEFS.map((r) => r.x));
  for (const b of RIVER_BRIDGES) {
    assert.ok(nsXs.has(b.x), `Thames bridge x=${b.x} missing from NS_ROAD_DEFS`);
  }
});

test("WorldSim runners, okadas, rival patrols, and police cruisers travel strictly along dry roads & bridges", () => {
  // Verify every pair of districts produces a water-free road+bridge polyline
  for (const originId of E.DISTRICT_ORDER) {
    for (const destId of E.DISTRICT_ORDER) {
      for (const offset of [0, 0.55, -0.55]) {
        const route = E.buildRoadBridgeRoute(originId, destId, () => 0.42, offset);
        assert.ok(route.length >= 2);
        for (let k = 0; k < route.length - 1; k++) {
          const [x1, z1] = route[k];
          const [x2, z2] = route[k + 1];
          assert.equal(
            segmentCrossesWater(x1, z1, x2, z2),
            false,
            `WorldSim route ${originId}->${destId} off=${offset} crosses water: (${x1},${z1})->(${x2},${z2})`
          );
        }
      }
    }

    // Verify all patrol segments inside each district stay off water
    const patrols = E.DISTRICT_PATROL_ROADS[originId];
    for (const [x1, z1, x2, z2] of patrols) {
      assert.equal(
        segmentCrossesWater(x1, z1, x2, z2),
        false,
        `District patrol ${originId} crosses water: (${x1},${z1})->(${x2},${z2})`
      );
    }
  }

  // Verify bridge predicates recognize crossings
  assert.ok(isOnThamesBridge(4.6, 16.3), "High St Thames bridge recognized");
  assert.ok(isOnVoltaBridge(-43.5, 2.8), "Volta 2.8 bridge recognized");

  // Run live WorldSim ticks + 60 FPS lerps and assert zero live agents ever touch water
  const p = E.createPlayer("ped_ws_u1", "Accra Boss", "dockside", "mid");
  p.level = 15;
  p.worldSim = E.createInitialWorldSim(p, 1_800_000_000);
  for (const id of E.DISTRICT_ORDER) p.worldSim.districts[id].heat = 72;
  const store = new E.AgentMutableStore();

  for (let tick = 1; tick <= 60; tick++) {
    E.stepWorldSimTick(p.worldSim, p, 1_800_000_000 + tick, { dtSec: 1, agents: store });
    for (let f = 0; f < 10; f++) {
      store.stepVisualLerp(0.1);
      for (let i = 0; i < E.AGENT_CAPACITY; i++) {
        const off = i * E.AGENT_STRIDE;
        if (store.data[off] !== 1) continue;
        const x = store.data[off + 2];
        const z = store.data[off + 3];
        assert.equal(
          isPointInWater(x, z),
          false,
          `WorldSim agent kind=${store.data[off + 1]} stepped on water at (${x.toFixed(2)}, ${z.toFixed(2)})`
        );
      }
    }
  }
});
