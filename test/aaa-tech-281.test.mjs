import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { AAA, calcDerived, collectGlobalReadyOps, createPlayer } from "./.build/engine.mjs";

test("AAA Catalog registers all 281 technologies across 17 sections with unique IDs", () => {
  assert.equal(AAA.AAA_TECH_CATALOG.length, 281);
  assert.equal(AAA.AAA_SECTIONS.length, 17);
  const ids = new Set(AAA.AAA_TECH_CATALOG.map((t) => t.id));
  assert.equal(ids.size, 281);

  // Verify default preset is Ultra and every switch starts enabled
  const store = AAA.useAAAQualityStore.getState();
  store.setPreset("ultra");
  assert.equal(AAA.useAAAQualityStore.getState().preset, "ultra");
  for (const spec of AAA.AAA_TECH_CATALOG) {
    assert.equal(AAA.useAAAQualityStore.getState().switches[spec.id], true, `Expected ${spec.id} enabled on Ultra`);
  }
});

test("AAA Quality Level table matches exact Low/Medium/High/Ultra specification", () => {
  const P = AAA.QUALITY_LEVEL_PARAMS;
  assert.deepEqual(
    [P.low.ddgiRaysPerProbe, P.medium.ddgiRaysPerProbe, P.high.ddgiRaysPerProbe, P.ultra.ddgiRaysPerProbe],
    [32, 48, 64, 128]
  );
  assert.deepEqual(
    [P.low.ssgiExtraRays, P.medium.ssgiExtraRays, P.high.ssgiExtraRays, P.ultra.ssgiExtraRays],
    [0, 1, 2, 4]
  );
  assert.deepEqual(
    [P.low.csmAtlasSize, P.medium.csmAtlasSize, P.high.csmAtlasSize, P.ultra.csmAtlasSize],
    [1024, 2048, 4096, 8192]
  );
  assert.deepEqual(
    [P.low.pcssFilterTaps, P.medium.pcssFilterTaps, P.high.pcssFilterTaps, P.ultra.pcssFilterTaps],
    [14, 20, 26, 32]
  );
  assert.deepEqual(
    [P.low.aoQualityStep, P.medium.aoQualityStep, P.high.aoQualityStep, P.ultra.aoQualityStep],
    [0, 1, 2, 3]
  );
  assert.deepEqual([P.low.ssrSteps, P.medium.ssrSteps, P.high.ssrSteps, P.ultra.ssrSteps], [16, 32, 48, 64]);
  assert.deepEqual([P.low.pomLayers, P.medium.pomLayers, P.high.pomLayers, P.ultra.pomLayers], [-1, 0, 2, 4]);
  assert.deepEqual(
    [P.low.tessellationFactor, P.medium.tessellationFactor, P.high.tessellationFactor, P.ultra.tessellationFactor],
    [8, 16, 32, 64]
  );
  assert.deepEqual(
    [P.low.grassDistanceStep, P.medium.grassDistanceStep, P.high.grassDistanceStep, P.ultra.grassDistanceStep],
    [0, 1, 2, 4]
  );
  assert.deepEqual(
    [P.low.droppedTextureMips, P.medium.droppedTextureMips, P.high.droppedTextureMips, P.ultra.droppedTextureMips],
    [2, 1, 0, 0]
  );
  assert.deepEqual(
    [P.low.volumetricFogSteps, P.medium.volumetricFogSteps, P.high.volumetricFogSteps, P.ultra.volumetricFogSteps],
    [12, 22, 32, 52]
  );
  assert.deepEqual(
    [P.low.volumetricCloudSteps, P.medium.volumetricCloudSteps, P.high.volumetricCloudSteps, P.ultra.volumetricCloudSteps],
    [16, 28, 40, 64]
  );
  assert.deepEqual(
    [P.low.fftOceanSize, P.medium.fftOceanSize, P.high.fftOceanSize, P.ultra.fftOceanSize],
    [128, 128, 256, 256]
  );
  assert.deepEqual(
    [P.low.grassDensity, P.medium.grassDensity, P.high.grassDensity, P.ultra.grassDensity],
    [0.3, 0.55, 1.0, 1.0]
  );
  assert.deepEqual([P.low.dofSamples, P.medium.dofSamples, P.high.dofSamples, P.ultra.dofSamples], [28, 42, 56, 84]);
});

test("Runtime switches toggle cleanly and Frame Budget guard steps down most expensive tier", () => {
  const s = AAA.useAAAQualityStore.getState();
  s.setPreset("ultra");
  s.toggleTech("agx");
  assert.equal(AAA.useAAAQualityStore.getState().switches.agx, false);
  s.toggleTech("agx");
  assert.equal(AAA.useAAAQualityStore.getState().switches.agx, true);

  const lowered = AAA.useAAAQualityStore.getState().downgradeMostExpensiveParam();
  assert.ok(lowered, "Expected a parameterized tier to downgrade from Ultra to High");
  assert.equal(AAA.useAAAQualityStore.getState().paramLevels[lowered], "high");
  AAA.useAAAQualityStore.getState().setPreset("ultra");
});

test("AAA Core Solvers (FFT Ocean, SAH BVH/TLAS, DDGI SH, CSM, IK, Cloth, Fluid, Audio) work deterministically", () => {
  AAA.useAAAQualityStore.getState().setPreset("ultra");

  // 1. FFT Ocean 2D Radix-2 solver
  const ocean = new AAA.FFTOceanSolver(32, 64, 9.0);
  ocean.step(1.25);
  const h = ocean.sampleHeight(12.5, 18.2);
  assert.ok(Number.isFinite(h));
  ocean.dispose();

  // 2. SAH BVH (BLAS + TLAS) ray hit
  const box = new THREE.BoxGeometry(4, 4, 4);
  const blas = AAA.BLASAccelerator.fromBufferGeometry(box, 1);
  const tlas = new AAA.TLASAccelerator();
  tlas.upsertInstance("crate", blas, new THREE.Matrix4().makeTranslation(0, 2, 0));
  const hit = tlas.traceRay(new THREE.Ray(new THREE.Vector3(0, 2, 10), new THREE.Vector3(0, 0, -1)));
  assert.equal(hit.hit, true);
  assert.ok(Math.abs(hit.distance - 8) < 0.05);
  box.dispose();

  // 3. DDGI + L2 SH + CSM 4 cascades
  const ddgi = new AAA.DDGIProbeVolume([3, 2, 3]);
  ddgi.updateSkySphericalHarmonics(
    new THREE.Color(0.3, 0.5, 0.9),
    new THREE.Color(0.7, 0.8, 0.9),
    new THREE.Color(0.2, 0.18, 0.14),
    new THREE.Vector3(0.4, 0.8, 0.4).normalize(),
    new THREE.Color(1, 0.95, 0.85)
  );
  ddgi.stepUpdate(
    new THREE.Vector3(0.4, 0.8, 0.4).normalize(),
    new THREE.Color(1, 0.95, 0.85),
    new THREE.Color(0.4, 0.6, 0.9),
    new THREE.Color(0.3, 0.25, 0.2),
    0
  );
  const irr = ddgi.sampleIrradiance(new THREE.Vector3(0, 3, 0), new THREE.Vector3(0, 1, 0));
  assert.ok(irr.r > 0 && irr.g > 0 && irr.b > 0);
  const splits = AAA.computeCSMCascadeSplits(0.5, 400, 4, 0.8);
  assert.equal(splits.length, 4);
  assert.ok(splits[0].far < splits[1].far && splits[2].far < splits[3].far);

  // 4. Animation IK, FABRIK, Verlet Cloth, Stable Fluids, Doppler, World Partition
  const ik = AAA.solveTwoBoneIK(
    new THREE.Vector3(0, 1.5, 0),
    new THREE.Vector3(0, 0.5, 0.6),
    new THREE.Vector3(0, 1, 1),
    0.65,
    0.65
  );
  assert.equal(ik.reached, true);
  const cloth = new AAA.VerletClothSimulator(6, 6, 0.1);
  cloth.step(0.016, 1.2, 0.4, 2);
  assert.ok(Number.isFinite(cloth.pos[cloth.pos.length - 1]));

  const fluid = new AAA.StableFluid2DSolver(16);
  fluid.addSource(8, 2, 1.0, 0.2, 2.0);
  fluid.step(0.016, 6);
  assert.ok(fluid.density.some((v) => v > 0));

  const doppler = AAA.LIVE_AAA_AUDIO.computeDopplerPitch(
    new THREE.Vector3(10, 0, 0),
    new THREE.Vector3(-20, 0, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, 0)
  );
  assert.ok(doppler > 1.0 && doppler <= 2.0);

  const part = AAA.LIVE_WORLD_PARTITION.updateAroundCamera(new THREE.Vector3(0, 10, 0));
  assert.ok(part.loadedCells > 0);
});

test("Nature Showcase Generators produce valid displacement cliffs, fractal trees, alpha foliage, PBR wood/bark/moss, flow map, and mist sprites", () => {
  const rock = AAA.createCrackedRockDisplacementPBR(64);
  const wood = AAA.createProceduralWoodGrainPBR(64);
  const bark = AAA.createProceduralBarkPBR(64);
  const moss = AAA.createProceduralMossPBR(64);
  const foliage = AAA.createAlphaMaskedFoliageTextures(64);
  const flowMap = AAA.createWaterfallFlowMapTexture(64);
  const mist = AAA.createMistParticleTexture(64);

  assert.equal(rock.map.colorSpace, THREE.SRGBColorSpace);
  assert.equal(wood.map.colorSpace, THREE.SRGBColorSpace);
  assert.equal(bark.map.colorSpace, THREE.SRGBColorSpace);
  assert.equal(moss.map.colorSpace, THREE.SRGBColorSpace);
  assert.ok(rock.displacementMap.image.data.length === 64 * 64 * 4);
  assert.ok(flowMap.image.data.length === 64 * 64 * 4);
  assert.ok(mist.image.data.length === 64 * 64 * 4);

  const cliffGeo = AAA.createDisplacedCrackedCliffGeometry(6, 5, 3, 12, 10, 4109, 0.55);
  assert.ok(cliffGeo.attributes.position.count > 200);
  assert.ok(cliffGeo.attributes.uv2);
  assert.ok(cliffGeo.attributes.color);

  const boulderGeo = AAA.createMossyBoulderGeometry(1.0, 2, 5509);
  assert.ok(boulderGeo.attributes.position.count > 50);

  const tree = AAA.createFractalTreeGeometry(1337, { maxDepth: 3 });
  assert.ok(tree.trunkGeometry.attributes.position.count > 300);
  assert.ok(tree.leafAnchors.length >= 12);

  const fernGeo = AAA.createCrossedFernCardGeometry();
  const vineGeo = AAA.createHangingVineCardGeometry();
  assert.ok(fernGeo.attributes.position.count > 20);
  assert.ok(vineGeo.attributes.position.count > 10);

  rock.dispose();
  wood.dispose();
  bark.dispose();
  moss.dispose();
  foliage.dispose();
  flowMap.dispose();
  mist.dispose();
  cliffGeo.dispose();
  boulderGeo.dispose();
  tree.trunkGeometry.dispose();
  fernGeo.dispose();
  vineGeo.dispose();
});

test("Vanilla AAA Pipeline configures PCSS shadows and builds/updates/disposes procedural decor bundle", () => {
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
  AAA.configureVanillaPCSSLight(dirLight, { isSoftwareGl: false, mapSize: 1024, orthoExtent: 30 });
  assert.equal(dirLight.castShadow, true);
  assert.equal(dirLight.shadow.mapSize.x, 1024);
  assert.ok(dirLight.shadow.radius >= 2.2);

  const bundle = AAA.createVanillaAAADecorBundle({
    treeSpots: [[-8, 0, -10, 1.2]],
    boulderSpots: [[8, 0, -12, 1.0]],
    lanternSpots: [[7, 0, -6]],
    beamSpots: [[-4, 4, -12, 2.0, 8.0]],
    mistBounds: [0, 0.3, -10, 8, 4, 12],
    isSoftwareGl: false,
  });
  assert.ok(bundle.group.children.length >= 4);
  bundle.update(1.25, 0.016, 0.8);
  bundle.dispose();
});

test("Adaptive60FpsGovernor scales down under 24ms load and recovers quality cleanly under 10ms load", () => {
  const store = AAA.useAAAQualityStore.getState();
  store.setPreset("ultra");
  store.setAutoBudgetScale(true);

  const gov = new AAA.Adaptive60FpsGovernor();
  gov.reset();

  // Sustained 24ms frames (> 16.67ms budget) should lower renderScale, raise autoScaleTier/reflectorFrameSkip, and step down a param
  let snap = gov.getSnapshot();
  for (let i = 0; i < 200; i++) {
    snap = gov.update(0.024, 16.67);
  }
  assert.ok(snap.renderScale <= 0.8, `Expected renderScale <= 0.8, got ${snap.renderScale}`);
  assert.ok(snap.autoScaleTier >= 1, `Expected autoScaleTier >= 1, got ${snap.autoScaleTier}`);
  assert.ok(snap.reflectorFrameSkip >= 2, `Expected reflectorFrameSkip >= 2, got ${snap.reflectorFrameSkip}`);
  assert.equal(AAA.LIVE_AAA_PERF.reflectorFrameSkip, snap.reflectorFrameSkip);

  const downgradedLevels = Object.values(AAA.useAAAQualityStore.getState().paramLevels).filter(
    (lvl) => lvl !== "ultra"
  );
  assert.ok(downgradedLevels.length >= 1, "Expected at least one expensive param downgraded under load");

  // Sustained 10ms frames should recover renderScale back to 1.0, autoScaleTier back to 0, and restore params toward preset
  for (let i = 0; i < 1600; i++) {
    snap = gov.update(0.010, 16.67);
  }
  assert.equal(snap.renderScale, 1.0);
  assert.equal(snap.autoScaleTier, 0);
  assert.equal(snap.reflectorFrameSkip, 1);

  const remainingDowngraded = Object.values(AAA.useAAAQualityStore.getState().paramLevels).filter(
    (lvl) => lvl !== "ultra"
  );
  assert.equal(remainingDowngraded.length, 0, "Expected all downgraded params to recover back to Ultra");

  // Reset store cleanly
  AAA.useAAAQualityStore.getState().setPreset("ultra");
});

test("Early-game Ready Ops surface Free Turf Plot #1 first, then 1st Boss Specialist hire", () => {
  const NOW = 1_800_000_000;
  const fresh = createPlayer("u_starter", "TestBoss", "dockside", "mid");
  fresh.first_business_claimed = false;
  fresh.clean = "10000";

  const opsFresh = collectGlobalReadyOps(fresh, calcDerived(fresh, NOW), NOW);
  assert.ok(
    opsFresh.items.some((op) => op.id === "starter_free_plot"),
    "Expected fresh player to see starter_free_plot urgent action"
  );
  assert.ok(
    !opsFresh.items.some((op) => op.id === "starter_first_specialist"),
    "Did not expect starter_first_specialist before free plot is claimed"
  );

  // After claiming the free plot with empty skill tree and >= 3,600 clean cash, surface 1st Boss Specialist CTA
  const afterClaim = {
    ...fresh,
    first_business_claimed: true,
    clean: "10000",
    v3_skill_tree: {
      ...(fresh.v3_skill_tree || {}),
      branches: {},
    },
  };
  const opsAfterClaim = collectGlobalReadyOps(afterClaim, calcDerived(afterClaim, NOW), NOW);
  assert.ok(
    !opsAfterClaim.items.some((op) => op.id === "starter_free_plot"),
    "starter_free_plot should clear after claim"
  );
  assert.ok(
    opsAfterClaim.items.some((op) => op.id === "starter_first_specialist"),
    "Expected player with empty skill tree & 10,000 cedis to see starter_first_specialist"
  );
});



