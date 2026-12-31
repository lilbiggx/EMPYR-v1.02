import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildSync } from "esbuild";

const outDir = path.resolve("test/.build/story_elite");
buildSync({
  entryPoints: [
    path.resolve("src/store/slices/storyTragedyData.ts"),
    path.resolve("src/data/eliteBountyData.ts"),
    path.resolve("src/data/gameData.ts"),
    path.resolve("src/data/heistsData.ts"),
    path.resolve("src/store/slices/storyChapterObjectives.ts"),
    path.resolve("src/components/three/heistMapLocations.ts"),
  ],
  bundle: true,
  platform: "node",
  format: "esm",
  outdir: outDir,
  define: {
    "import.meta.env.BASE_URL": '"/"',
    "import.meta.env": "{}",
  },
  logLevel: "warning",
});

const { STORY_TRAGEDY_CHAPTERS } = await import(
  pathToFileURL(path.join(outDir, "store/slices/storyTragedyData.js")).href
);
const {
  getDailyEliteBosses,
  getCurrentDailyContractKey,
  getEliteContractZoneMap,
  getEliteContractPlotNumber,
  isEliteContractTurfUnlocked,
} = await import(
  pathToFileURL(path.join(outDir, "data/eliteBountyData.js")).href
);
const { TURF_PLOT_ZONE_IDS } = await import(
  pathToFileURL(path.join(outDir, "data/gameData.js")).href
);
const { ALL_66_HEISTS } = await import(
  pathToFileURL(path.join(outDir, "data/heistsData.js")).href
);
const { CHAPTER_FIVE_OBJECTIVES_BLUEPRINT } = await import(
  pathToFileURL(path.join(outDir, "store/slices/storyChapterObjectives.js")).href
);
const {
  resolveHeistBuildingLocation,
  getActivePeriodHeistMarkers,
  getCachedCityLayout,
  getOpenTurfZoneIds,
} = await import(
  pathToFileURL(path.join(outDir, "components/three/heistMapLocations.js")).href
);

test("all 34 story chapters have expanded multi-beat chats and 2-beat cliffhanger closings", () => {
  const keys = Object.keys(STORY_TRAGEDY_CHAPTERS);
  assert.equal(keys.length, 34);

  let protagonistLines = 0;
  for (let i = 1; i <= 34; i++) {
    const ch = STORY_TRAGEDY_CHAPTERS[i];
    assert.ok(ch, `missing chapter ${i}`);
    assert.ok(
      Array.isArray(ch.openingScene) && ch.openingScene.length >= 5,
      `ch ${i} openingScene has fewer than 5 lines (${ch.openingScene?.length})`
    );
    assert.ok(
      Array.isArray(ch.closingScene) && ch.closingScene.length >= 2,
      `ch ${i} closingScene has fewer than 2 lines (${ch.closingScene?.length})`
    );
    for (const line of ch.openingScene) {
      assert.ok(line.text && line.text.trim().length > 10);
      if (line.speaker === "protagonist") protagonistLines++;
    }
    assert.ok(ch.choice && Array.isArray(ch.choice.options) && ch.choice.options.length >= 2);
  }
  assert.ok(protagonistLines >= 25, `expected protagonist dialogue across campaign, got ${protagonistLines}`);
});

test("daily elite contracts spread deterministically onto 4 distinct turfs across the map", () => {
  const daySamples = [
    1734566400,
    1734652800,
    1734739200,
    1734825600,
    1734912000,
  ];
  const uniqueTurfsSeen = new Set();

  for (const nowSec of daySamples) {
    const dayKey = getCurrentDailyContractKey(nowSec);
    const bosses = getDailyEliteBosses(nowSec);
    assert.equal(bosses.length, 4);

    const mapA = getEliteContractZoneMap(bosses, dayKey);
    const mapB = getEliteContractZoneMap(bosses, dayKey);
    assert.deepEqual(mapA, mapB);

    const assignedZones = bosses.map((b) => mapA[b.id]);
    assert.equal(new Set(assignedZones).size, 4, `day ${dayKey} placed two elite contracts on same turf`);
    for (const zid of assignedZones) {
      assert.ok(TURF_PLOT_ZONE_IDS.includes(zid), `invalid zone ${zid}`);
      uniqueTurfsSeen.add(zid);
    }
  }

  assert.ok(uniqueTurfsSeen.size >= 10, `expected wide map spread across 5 days, got ${uniqueTurfsSeen.size} turfs`);
});

test("elite contract turf unlock check allows starter zone_21 and gates locked turfs", () => {
  const lv1Player = {
    player_plots: [{ plotID: 0, isUnlocked: true, turfZoneId: "zone_21" }],
  };
  assert.equal(isEliteContractTurfUnlocked(lv1Player, "zone_21"), true);
  assert.equal(isEliteContractTurfUnlocked(lv1Player, "zone_6"), false);
  assert.equal(getEliteContractPlotNumber("zone_21"), 1);
  assert.equal(getEliteContractPlotNumber("zone_6"), 27);

  const unlockedPlayer = {
    player_plots: [
      { plotID: 0, isUnlocked: true, turfZoneId: "zone_21" },
      { plotID: 26, isUnlocked: true, turfZoneId: "zone_6" },
    ],
  };
  assert.equal(isEliteContractTurfUnlocked(unlockedPlayer, "zone_6"), true);
});

test("objective-required heists always resolve onto an open turf and restore canonical turf once unlocked", () => {
  const layout = getCachedCityLayout(1);
  const onlyStarterPlots = [{ plotID: 0, isUnlocked: true, turfZoneId: "zone_21" }];
  const openStarter = getOpenTurfZoneIds(onlyStarterPlots);
  assert.deepEqual(openStarter, ["zone_21"]);

  let checkedHeistCount = 0;
  for (let ch = 1; ch <= 34; ch++) {
    const specs = CHAPTER_FIVE_OBJECTIVES_BLUEPRINT[ch] || [];
    for (const spec of specs) {
      if (spec.kind !== "heist") continue;
      const heist = ALL_66_HEISTS.find((h) => h.id === spec.heistId);
      assert.ok(heist, `missing heist ${spec.heistId} for chapter ${ch}`);
      const loc = resolveHeistBuildingLocation(heist, layout, {
        playerPlots: onlyStarterPlots,
        requireOpenTurf: true,
      });
      assert.ok(
        openStarter.includes(loc.zoneId),
        `Ch ${ch} heist ${spec.heistId} resolved to locked turf ${loc.zoneId}`
      );
      checkedHeistCount++;
    }
  }
  assert.ok(checkedHeistCount >= 25, `expected at least 25 story heist objectives, checked ${checkedHeistCount}`);

  const surge = ALL_66_HEISTS.find((h) => h.id === "market_surge_intercept");
  const twoOpenPlots = [
    { plotID: 0, isUnlocked: true, turfZoneId: "zone_21" },
    { plotID: 1, isUnlocked: true, turfZoneId: "zone_20" },
  ];
  const locOnTwoOpen = resolveHeistBuildingLocation(surge, layout, {
    playerPlots: twoOpenPlots,
    requireOpenTurf: true,
  });
  assert.ok(["zone_21", "zone_20"].includes(locOnTwoOpen.zoneId), `expected open turf, got ${locOnTwoOpen.zoneId}`);

  const threeOpenPlots = [
    ...twoOpenPlots,
    { plotID: 2, isUnlocked: true, turfZoneId: "zone_19" },
  ];
  const locOnThreeOpen = resolveHeistBuildingLocation(surge, layout, {
    playerPlots: threeOpenPlots,
    requireOpenTurf: true,
  });
  assert.equal(locOnThreeOpen.zoneId, "zone_19");

  const mockPlayer = {
    level: 5,
    player_plots: onlyStarterPlots,
    heists: [],
    completed_heist_ids: [],
    heist_day: { day: "2026-12-21", count: 0 },
    crew: [],
    daily: {
      contracts: [{ idx: 0, type: "heist", target: 1, progress: 0, claimed: false }],
    },
  };
  const ch3Progress = { currentChapterIndex: 2, completedChapterIds: ["ch1", "ch2"], completedStepsByChapter: {} };
  const markers = getActivePeriodHeistMarkers(mockPlayer, {}, 1797854400, layout, ch3Progress, {});
  const storyMarker = markers.find((m) => m.isStoryTarget);
  assert.ok(storyMarker, "expected active story heist marker for Chapter 3");
  assert.equal(storyMarker.heist.id, "market_surge_intercept");
  assert.equal(storyMarker.zoneId, "zone_21");
  assert.equal(storyMarker.status, "available");
  assert.ok(
    markers.some((m) => !m.isStoryTarget && openStarter.includes(m.zoneId)),
    "expected at least one daily heist on an open turf when a heist contract is active"
  );
  for (const m of markers) {
    assert.ok(
      openStarter.includes(m.zoneId),
      `locked-turf heist ${m.heist.id} (${m.zoneId}) should not appear when only starter turf is unlocked`
    );
  }
});

