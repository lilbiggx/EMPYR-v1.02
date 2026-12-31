import test from "node:test";
import assert from "node:assert/strict";
import { buildObuasiRoadGraph, getCachedObuasiRoadGraph, getObuasiChaseLoops, getObuasiCheckpointSpots, OBUASI_MAP, OBUASI_SPATIAL } from "./.build/engine.mjs";

const {
  PRIMARY_HIGHWAYS,
  SECONDARY_ROADS,
  SUBROADS,
  DIRT_ROADS,
  RAILWAY_PATH,
  RAW_MEGA_TERRAINS,
  WETLAND_PONDS,
  GREEN_PITCHES,
  getObuasiTerrainHeight,
  getRailSurfaceHeight,
  getRoadSurfaceHeight,
  getWalkableSurfaceHeight,
  getStreamWaterSurfaceY,
  getStreamCrossings,
  getStreamBridgeDist,
  getNearestRoadDist,
  getSubRoadDist,
  getRailDist,
  getStreamDist,
  getCoastSignedDist,
  getRailwayCrossings,
  BUILDING_ACCESS_TRAILS,
  BUILDING_DRIVEWAY_APRONS,
  EMPIRE_BUILDINGS_LIST,
} = OBUASI_MAP;

const ALL_ROADS = [...PRIMARY_HIGHWAYS, ...SECONDARY_ROADS, ...SUBROADS, ...DIRT_ROADS];

function hitMega(x, z, mt, pad) {
  return (
    x >= mt.x - mt.width / 2 - pad &&
    x <= mt.x + mt.width / 2 + pad &&
    z >= mt.z - mt.depth / 2 - pad &&
    z <= mt.z + mt.depth / 2 + pad
  );
}

test("Obuasi road graph forms a single connected network with zero junctions on rails or in streams", () => {
  const graph = buildObuasiRoadGraph();
  assert.ok(graph.nodes.length >= 40, "Expected full road graph");

  const visited = new Set();
  const queue = [0];
  visited.add(0);
  while (queue.length > 0) {
    const u = queue.shift();
    for (const ref of graph.nodes[u].edges) {
      const e = graph.edges[ref.edgeIdx];
      const v = e.nodeA === u ? e.nodeB : e.nodeA;
      if (!visited.has(v)) {
        visited.add(v);
        queue.push(v);
      }
    }
  }
  assert.equal(
    visited.size,
    graph.nodes.length,
    `Road network must be 1 connected component (reached ${visited.size}/${graph.nodes.length} nodes)`
  );

  for (const node of graph.nodes) {
    if (node.edges.length < 3) continue;
    const rd = getRailDist(node.x, node.z);
    const sd = getStreamDist(node.x, node.z);
    assert.ok(
      rd >= 4.0,
      `Road junction (${node.edges.length}-way) at (${node.x.toFixed(1)}, ${node.z.toFixed(1)}) sits on railway (d=${rd.toFixed(1)}m)`
    );
    assert.ok(
      sd >= 2.2,
      `Road junction (${node.edges.length}-way) at (${node.x.toFixed(1)}, ${node.z.toFixed(1)}) sits in stream (d=${sd.toFixed(1)}m)`
    );
  }
});

test("Obuasi roads and railway have smooth geometry (no hairpin turns >58 deg) and avoid mega landmarks, ponds, pitches, and ocean", () => {
  for (const road of ALL_ROADS) {
    for (let i = 1; i < road.points.length - 1; i++) {
      const [x0, z0] = road.points[i - 1];
      const [x1, z1] = road.points[i];
      const [x2, z2] = road.points[i + 1];
      const v1x = x1 - x0;
      const v1z = z1 - z0;
      const v2x = x2 - x1;
      const v2z = z2 - z1;
      const l1 = Math.hypot(v1x, v1z);
      const l2 = Math.hypot(v2x, v2z);
      if (l1 < 0.1 || l2 < 0.1) continue;
      const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1z * v2z) / (l1 * l2)));
      const deg = (Math.acos(dot) * 180) / Math.PI;
      assert.ok(deg <= 58, `Road ${road.id}[${i}] has sharp kink ${deg.toFixed(1)} deg`);
    }

    let maxConsecRail = 0;
    let curConsecRail = 0;
    for (let i = 0; i < road.points.length - 1; i++) {
      const [x1, z1] = road.points[i];
      const [x2, z2] = road.points[i + 1];
      const steps = Math.max(3, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 3));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const x = x1 + (x2 - x1) * t;
        const z = z1 + (z2 - z1) * t;
        if (getRailDist(x, z) < 3.5) {
          curConsecRail++;
          if (curConsecRail > maxConsecRail) maxConsecRail = curConsecRail;
        } else {
          curConsecRail = 0;
        }
        for (const mt of RAW_MEGA_TERRAINS) {
          assert.equal(
            hitMega(x, z, mt, -0.5),
            false,
            `Road ${road.id} cuts through mega landmark ${mt.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`
          );
        }
        for (const pond of WETLAND_PONDS) {
          const dx = (x - pond.x) / pond.rx;
          const dz = (z - pond.z) / pond.rz;
          assert.ok(
            dx * dx + dz * dz >= 0.92,
            `Road ${road.id} cuts through pond ${pond.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`
          );
        }
        for (const gp of GREEN_PITCHES) {
          const inPitch = Math.abs(x - gp.x) < gp.w / 2 - 0.5 && Math.abs(z - gp.z) < gp.d / 2 - 0.5;
          assert.equal(
            inPitch,
            false,
            `Road ${road.id} cuts through sports pitch ${gp.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`
          );
        }
        assert.ok(
          getCoastSignedDist(x, z) <= -2.0,
          `Road ${road.id} enters ocean at (${x.toFixed(1)}, ${z.toFixed(1)})`
        );
      }
    }
    assert.ok(
      maxConsecRail <= 6,
      `Road ${road.id} runs along railway tracks (${maxConsecRail} consecutive samples)`
    );
  }
});

test("Obuasi railway stays elevated above water, avoids all mega landmarks/ponds, aligns with Central Rail Terminal, and has crisp level crossings", () => {
  const rail = RAILWAY_PATH.points;
  let minRailY = Infinity;
  for (let i = 0; i < rail.length - 1; i++) {
    const [x1, z1] = rail[i];
    const [x2, z2] = rail[i + 1];
    const steps = Math.max(4, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 3));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = x1 + (x2 - x1) * t;
      const z = z1 + (z2 - z1) * t;
      const y = getRailSurfaceHeight(x, z);
      if (y < minRailY) minRailY = y;
      for (const mt of RAW_MEGA_TERRAINS) {
        assert.equal(
          hitMega(x, z, mt, 0.8),
          false,
          `Railway clips mega landmark ${mt.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`
        );
      }
      for (const pond of WETLAND_PONDS) {
        const dx = (x - pond.x) / pond.rx;
        const dz = (z - pond.z) / pond.rz;
        assert.ok(
          dx * dx + dz * dz >= 1.0,
          `Railway enters pond ${pond.id} at (${x.toFixed(1)}, ${z.toFixed(1)})`
        );
      }
      assert.ok(getCoastSignedDist(x, z) <= -2.0, `Railway enters ocean at (${x.toFixed(1)}, ${z.toFixed(1)})`);
    }
  }
  assert.ok(minRailY >= 0.35, `Railway dipped too low (minY=${minRailY.toFixed(2)})`);

  // Central Train Station sits directly on the west straight at (-81.5, -8.0) with rotY=1.39
  const stationSignedDist = getRailDist(-81.5, -8.0);
  assert.ok(
    Math.abs(stationSignedDist + RAILWAY_PATH.width * 0.5) < 0.15,
    `Central Train Station misaligned from railway centerline (signedDist=${stationSignedDist.toFixed(3)})`
  );

  // All exact level crossings must cross at a clean, non-grazing angle (>= 42 deg)
  const crossings = getRailwayCrossings();
  assert.ok(crossings.length >= 6, `Expected >= 6 level crossings, got ${crossings.length}`);
  for (const c of crossings) {
    const angDeg = (Math.asin(Math.min(1, Math.abs(Math.sin(c.roadYaw - c.yaw)))) * 180) / Math.PI;
    assert.ok(
      angDeg >= 42,
      `Level crossing for ${c.roadId} at (${c.x.toFixed(1)}, ${c.z.toFixed(1)}) has grazing angle ${angDeg.toFixed(1)} deg`
    );
  }
});

test("Obuasi chase loops and checkpoints contain only defined finite coordinates", () => {
  const loops = getObuasiChaseLoops();
  assert.ok(loops.length >= 3, `Expected >= 3 chase loops, got ${loops.length}`);
  for (let li = 0; li < loops.length; li++) {
    const loop = loops[li];
    assert.ok(loop.length >= 4, `Loop ${li} has too few waypoints (${loop.length})`);
    for (let pi = 0; pi < loop.length; pi++) {
      const pt = loop[pi];
      assert.ok(Array.isArray(pt) && pt.length === 2, `Loop ${li}[${pi}] is invalid`);
      assert.ok(Number.isFinite(pt[0]) && Number.isFinite(pt[1]), `Loop ${li}[${pi}] has non-finite coords`);
    }
  }
  const spots = getObuasiCheckpointSpots();
  assert.ok(spots.length >= 4, `Expected >= 4 checkpoints, got ${spots.length}`);
  for (let si = 0; si < spots.length; si++) {
    const s = spots[si];
    assert.ok(
      Number.isFinite(s.x) && Number.isFinite(s.z) && Number.isFinite(s.rot),
      `Checkpoint ${si} has non-finite fields`
    );
  }
});

test("Cached road graph returns singleton connected graph and buildings connect logically via curb-cut driveways without crossing rails or water", () => {
  const g1 = getCachedObuasiRoadGraph();
  const g2 = getCachedObuasiRoadGraph();
  assert.strictEqual(g1, g2, "getCachedObuasiRoadGraph must return cached singleton instance");
  assert.ok(g1.nodes.length >= 40, "Cached road graph should contain all road nodes");

  assert.ok(BUILDING_ACCESS_TRAILS.length >= 45, `Expected >= 45 building access trails, got ${BUILDING_ACCESS_TRAILS.length}`);
  assert.ok(BUILDING_DRIVEWAY_APRONS.length >= 50, `Expected >= 50 curb-cut driveway aprons, got ${BUILDING_DRIVEWAY_APRONS.length}`);

  // Tier 1 downtown buildings must now be logically connected (either access trail or curb-cut apron)
  const downtownBlds = EMPIRE_BUILDINGS_LIST.filter((b) => b.source === "downtown");
  assert.ok(downtownBlds.length >= 8, "Expected downtown buildings");
  const trailIds = new Set(BUILDING_ACCESS_TRAILS.map((t) => t.id));
  const apronIds = new Set(BUILDING_DRIVEWAY_APRONS.map((a) => a.id));
  let downtownConnected = 0;
  for (const b of downtownBlds) {
    const tid = `acc_bld_${b.key}`;
    if (trailIds.has(tid) || apronIds.has(`apron_${tid}`)) downtownConnected++;
  }
  assert.ok(
    downtownConnected >= downtownBlds.length - 1,
    `Expected almost all downtown buildings connected logically (${downtownConnected}/${downtownBlds.length})`
  );

  // Zero access trails may cut through railway tracks or enter the ocean
  for (const t of BUILDING_ACCESS_TRAILS) {
    assert.ok(t.points.length >= 2, `Access trail ${t.id} needs >= 2 points`);
    for (let i = 0; i < t.points.length - 1; i++) {
      const [ax, az] = t.points[i];
      const [bx, bz] = t.points[i + 1];
      const steps = Math.max(3, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5));
      for (let s = 1; s < steps; s++) {
        const f = s / steps;
        const mx = ax + (bx - ax) * f;
        const mz = az + (bz - az) * f;
        assert.ok(
          getRailDist(mx, mz) >= 1.4,
          `Access trail ${t.id} crosses railway at (${mx.toFixed(1)}, ${mz.toFixed(1)})`
        );
        assert.ok(
          getCoastSignedDist(mx, mz) <= -0.9,
          `Access trail ${t.id} enters ocean at (${mx.toFixed(1)}, ${mz.toFixed(1)})`
        );
      }
    }
  }

  // Every driveway apron sits on finite dry land away from rails
  for (const a of BUILDING_DRIVEWAY_APRONS) {
    assert.ok(Number.isFinite(a.x) && Number.isFinite(a.z) && Number.isFinite(a.yaw), `Apron ${a.id} has non-finite values`);
    assert.ok(getRailDist(a.x, a.z) >= 1.5, `Apron ${a.id} sits on railway`);
    assert.ok(getCoastSignedDist(a.x, a.z) <= -1.0, `Apron ${a.id} sits in ocean`);
  }
});

test("Obuasi engineered stream bridges clear rivers and procedural buildings obey road, rail, stream, and bridge setbacks", () => {
  const crossings = getStreamCrossings();
  assert.ok(crossings.length >= 20, `Expected >= 20 engineered stream crossings, got ${crossings.length}`);
  for (const c of crossings) {
    const waterY = getStreamWaterSurfaceY(c.x, c.z);
    const bedY = getObuasiTerrainHeight(c.x, c.z);
    assert.ok(
      c.deckY >= waterY + 0.45,
      `Bridge ${c.id} (${c.kind}) deckY=${c.deckY.toFixed(2)} too close to waterY=${waterY.toFixed(2)}`
    );
    assert.ok(
      bedY <= waterY + 0.35,
      `Bridge ${c.id} (${c.kind}) riverbed bedY=${bedY.toFixed(2)} sits above waterY=${waterY.toFixed(2)}`
    );
    const surfY =
      c.kind === "rail"
        ? getRailSurfaceHeight(c.x, c.z)
        : c.kind === "trail" || c.kind === "access"
          ? getWalkableSurfaceHeight(c.x, c.z)
          : getRoadSurfaceHeight(c.x, c.z);
    assert.ok(
      Math.abs(surfY - c.deckY) <= 0.25,
      `Bridge ${c.id} (${c.kind}) surface=${surfY.toFixed(2)} mismatches deckY=${c.deckY.toFixed(2)}`
    );
  }

  const buildings = OBUASI_SPATIAL.getProceduralUrbanBuildings();
  assert.ok(buildings.length >= 500, `Expected >= 500 procedural urban buildings, got ${buildings.length}`);
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    const halfDiag = Math.hypot(b.w * 0.5, b.d * 0.5);
    assert.ok(getNearestRoadDist(b.x, b.z).dist >= halfDiag + 0.5, `Procedural building #${i} encroaches paved road`);
    assert.ok(getSubRoadDist(b.x, b.z) >= halfDiag + 0.3, `Procedural building #${i} encroaches subroad`);
    assert.ok(getStreamDist(b.x, b.z) >= halfDiag + 0.4, `Procedural building #${i} encroaches stream`);
    assert.ok(getStreamBridgeDist(b.x, b.z) >= halfDiag + 0.4, `Procedural building #${i} encroaches bridge`);
    assert.ok(getRailDist(b.x, b.z) >= halfDiag + 0.5, `Procedural building #${i} encroaches railway`);
  }
});

