import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const BUNDLE_OUT = path.join(ROOT, "test", ".build", "rival-generals.mjs");

execFileSync(
  "npx",
  [
    "esbuild",
    "src/components/compound/rivalBaseData.ts",
    "--bundle",
    "--platform=node",
    "--format=esm",
    `--outfile=${BUNDLE_OUT}`,
    "--packages=external",
    '--define:import.meta.env={"BASE_URL":"/"}',
    "--log-level=warning",
  ],
  { cwd: ROOT, stdio: "inherit" }
);

const mod = await import(`${BUNDLE_OUT}?t=${Date.now()}`);
const {
  RIVAL_GENERAL_MIN_POWER,
  RIVAL_GENERAL_MAX_MAX,
  RIVAL_GENERAL_RANKS_COUNT,
  RIVAL_TIER_BANDS,
  RIVAL_TIER_ROSTER_COUNTS,
  getRivalGenerals,
  getRivalGeneralPowerStats,
  getSyncedRivalGenerals,
} = mod;

test("All 11 rivals populate all 8 tiers (1-3 members per tier, 1 leader) within 16-220 rating bands", () => {
  assert.equal(RIVAL_GENERAL_MIN_POWER, 16);
  assert.equal(RIVAL_GENERAL_MAX_MAX, 220);
  assert.equal(RIVAL_GENERAL_RANKS_COUNT, 8);
  assert.equal(RIVAL_TIER_BANDS.length, 8);

  const bandByNum = new Map(RIVAL_TIER_BANDS.map((b) => [b.rankNumber, b]));
  assert.equal(bandByNum.get(1).minPower, 16);
  assert.equal(bandByNum.get(1).maxPower, 30);
  assert.equal(bandByNum.get(8).maxPower, 220);

  const rivalIds = [
    "kpakpa",
    "coastal",
    "lions",
    "nima",
    "silk",
    "cantonments",
    "kings",
    "ashanti",
    "circle",
    "spintex",
    "tema",
  ];

  const uniqueRosterSizes = new Set();
  for (const rid of rivalIds) {
    const roster = getSyncedRivalGenerals(null, rid);
    uniqueRosterSizes.add(roster.length);
    const seenIds = new Set();
    const seenNames = new Set();
    const countsByTier = new Map();

    for (const member of roster) {
      assert.equal(seenIds.has(member.id), false, `duplicate member id ${member.id}`);
      seenIds.add(member.id);
      assert.equal(seenNames.has(member.name.toLowerCase()), false, `duplicate member name ${member.name} on ${rid}`);
      seenNames.add(member.name.toLowerCase());

      const band = bandByNum.get(member.rankNumber);
      assert.ok(band, `missing tier band for ${member.rankNumber}`);
      assert.ok(
        member.stats.power >= band.minPower && member.stats.power <= band.maxPower,
        `${rid} ${member.id} (${member.stats.power} PWR) outside T${band.rankNumber} band ${band.minPower}-${band.maxPower}`
      );
      countsByTier.set(member.rankNumber, (countsByTier.get(member.rankNumber) || 0) + 1);
    }

    for (let t = 1; t <= 8; t += 1) {
      const cnt = countsByTier.get(t) || 0;
      if (t === 8) {
        assert.equal(cnt, 1, `${rid} must have exactly 1 Tier 8 Leader`);
      } else {
        assert.ok(cnt >= 1 && cnt <= 3, `${rid} Tier ${t} must have 1-3 members (got ${cnt})`);
      }
    }
  }

  assert.ok(uniqueRosterSizes.size >= 3, "rivals should vary in squad size across tiers");

  const kpakpa = getSyncedRivalGenerals(null, "kpakpa");
  assert.equal(kpakpa[kpakpa.length - 1].stats.power, 16, "lowest kpakpa Recruit must start at 16 PWR");
  assert.equal(kpakpa[0].rankNumber, 8);
  assert.equal(kpakpa[0].badgeCode, "BOSS");

  const tema = getSyncedRivalGenerals(null, "tema");
  assert.equal(tema[0].stats.power, 220, "apex tema Leader must cap at 220 PWR");
});

test("Compound and general page share identical synced 8-tier roster including succession", () => {
  const playerWithSuccession = {
    archrival_succession: {
      rivals: {
        kpakpa: {
          bossGeneration: 1,
          currentBossName: "Nii Odartey II",
          currentBossTitle: "Archrival Successor · Gen II",
          currentBossGender: "male",
          currentBossLook: { gender: "male", skin: "#472a1c", hair: "locs" },
          predecessorName: "Nii Kpakpa",
          killedBosses: ["Nii Kpakpa"],
          generalGenerations: {
            kpakpa_t1_1: {
              generation: 1,
              name: "Kofi Lookout",
              gender: "male",
              predecessorName: "Nii Armah",
              killedAt: 1760000000,
              look: { gender: "male", skin: "#5a351e", hair: "fade" },
            },
          },
        },
      },
    },
  };

  const syncedA = getSyncedRivalGenerals(playerWithSuccession, "kpakpa");
  const syncedB = getSyncedRivalGenerals(playerWithSuccession, "kpakpa");
  assert.deepEqual(syncedA, syncedB);

  const boss = syncedA[0];
  assert.equal(boss.name, "Nii Odartey II");
  assert.equal(boss.isSuccessor, true);
  assert.equal(boss.look.hair, "locs");
  assert.equal(boss.stats.power, getRivalGeneralPowerStats("kpakpa", boss, syncedA).power);

  const recruit = syncedA.find((g) => g.id === "kpakpa_t1_1");
  assert.equal(recruit.name, "Kofi Lookout");
  assert.equal(recruit.stats.power, 23, "16 base + 7 gen-II succession bonus = 23");

  const rivalBaseViewSrc = fs.readFileSync(
    path.join(ROOT, "src/components/compound/RivalBaseView.tsx"),
    "utf8"
  );
  const rivalsPageSrc = fs.readFileSync(
    path.join(ROOT, "src/pages/tabs/more/Rivals.jsx"),
    "utf8"
  );
  const city3DSrc = fs.readFileSync(
    path.join(ROOT, "src/components/three/City3D.jsx"),
    "utf8"
  );

  assert.ok(rivalBaseViewSrc.includes("getSyncedRivalGenerals"));
  assert.ok(!rivalBaseViewSrc.includes("ATK ~{Math.max(12"), "legacy mismatched compound card formula must be removed");
  assert.ok(rivalsPageSrc.includes("getSyncedRivalGenerals"));
  assert.ok(city3DSrc.includes("getSyncedRivalGenerals"));
  assert.equal(getRivalGenerals("kpakpa").length, 10);
});
