import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  createPlayer,
  executeAction,
  getCrewBusyReason,
  isCrewFreeForTacticalPvE,
  DATA,
} from "./.build/engine.mjs";

test("hit_rival honors authoritative _arenaManaged win, loss, and draw without leaking rewards", () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const targetRivalId = DATA.RIVALS[0].id;

  // 1) Arena Loss must never leak loot, gear drops, or hits_won even if player power is huge
  const pLoss = createPlayer("BossLoss", "osu", "enforcer");
  pLoss.level = 50;
  pLoss.stats = { muscle: 200, brains: 200, wheels: 200, stealth: 200 };
  const initialDirtyLoss = BigInt(pLoss.dirty);
  const initialGearCountLoss = (pLoss.gear || []).length;
  const initialHitsWonLoss = Number(pLoss.bests?.hits_won || 0);

  const lossRes = executeAction(
    pLoss,
    "hit_rival",
    { rival: targetRivalId, _arenaManaged: true, _arenaWon: false, _arenaDraw: false, _arenaEnemyPower: 42 },
    nowSec
  );
  assert.equal(lossRes.ok, true, lossRes.error);
  assert.equal(lossRes.result.won, false);
  assert.equal(lossRes.result.isDraw, false);
  assert.equal(BigInt(pLoss.dirty), initialDirtyLoss);
  assert.equal((pLoss.gear || []).length, initialGearCountLoss);
  assert.equal(Number(pLoss.bests?.hits_won || 0), initialHitsWonLoss);

  // 2) Arena Draw must set isDraw: true and never leak rewards
  const pDraw = createPlayer("BossDraw", "osu", "enforcer");
  pDraw.level = 50;
  pDraw.stats = { muscle: 200, brains: 200, wheels: 200, stealth: 200 };
  const initialDirtyDraw = BigInt(pDraw.dirty);
  const drawRes = executeAction(
    pDraw,
    "hit_rival",
    { rival: targetRivalId, _arenaManaged: true, _arenaWon: false, _arenaDraw: true, _arenaEnemyPower: 55 },
    nowSec
  );
  assert.equal(drawRes.ok, true, drawRes.error);
  assert.equal(drawRes.result.won, false);
  assert.equal(drawRes.result.isDraw, true);
  assert.equal(BigInt(pDraw.dirty), initialDirtyDraw);

  // 3) Arena Win must grant full victory loot, hits_won, and season points even at low player power
  const pWin = createPlayer("BossWin", "osu", "enforcer");
  pWin.level = 1;
  const initialDirtyWin = BigInt(pWin.dirty);
  const initialSeasonPts = Number(pWin.season?.points || 0);
  const winRes = executeAction(
    pWin,
    "hit_rival",
    { rival: targetRivalId, _arenaManaged: true, _arenaWon: true, _arenaDraw: false, _arenaEnemyPower: 64 },
    nowSec
  );
  assert.equal(winRes.ok, true, winRes.error);
  assert.equal(winRes.result.won, true);
  assert.ok(winRes.result.loot > 0);
  assert.ok(BigInt(pWin.dirty) > initialDirtyWin);
  assert.equal(Number(pWin.bests?.hits_won || 0), 1);
  assert.ok(Number(pWin.season?.points || 0) > initialSeasonPts);
});

test("getCrewBusyReason blocks prison_nsawam, kia, and expired mercenary contracts", () => {
  const nowSec = 1_750_000_000;
  const p = createPlayer("BossCrew", "osu", "enforcer");
  const imprisoned = { id: "c_prison", name: "Kofi", arch: "enforcer", lvl: 3, status: "prison_nsawam", stats: { muscle: 10, brains: 10, wheels: 10, stealth: 10 }, loadout: {} };
  const kia = { id: "c_kia", name: "Kwasi", arch: "enforcer", lvl: 3, status: "kia", stats: { muscle: 10, brains: 10, wheels: 10, stealth: 10 }, loadout: {} };
  const expiredMerc = { id: "c_exp", name: "Merc", arch: "enforcer", lvl: 3, merc: true, merc_until: nowSec - 10, stats: { muscle: 10, brains: 10, wheels: 10, stealth: 10 }, loadout: {} };
  const activeMerc = { id: "c_act", name: "ActiveMerc", arch: "enforcer", lvl: 3, merc: true, merc_until: nowSec + 3600, stats: { muscle: 10, brains: 10, wheels: 10, stealth: 10 }, loadout: {} };
  p.crew = [imprisoned, kia, expiredMerc, activeMerc];

  assert.equal(getCrewBusyReason(imprisoned, p, nowSec), "Prison");
  assert.equal(getCrewBusyReason(kia, p, nowSec), "KIA");
  assert.equal(getCrewBusyReason(expiredMerc, p, nowSec), "Expired");
  assert.equal(getCrewBusyReason(activeMerc, p, nowSec), null);

  assert.equal(isCrewFreeForTacticalPvE(imprisoned, p, nowSec), false);
  assert.equal(isCrewFreeForTacticalPvE(kia, p, nowSec), false);
  assert.equal(isCrewFreeForTacticalPvE(expiredMerc, p, nowSec), false);
  assert.equal(isCrewFreeForTacticalPvE(activeMerc, p, nowSec), true);
});

test("Rivals, PreFightLoadoutDrawer, and FightScene regression checks", () => {
  const root = process.cwd();
  const preFightSrc = fs.readFileSync(path.join(root, "src/components/game/PreFightLoadoutDrawer.jsx"), "utf8");
  assert.equal(preFightSrc.includes('{ id: "armor"'), false, "Nonexistent armor slot must be removed");
  assert.equal(preFightSrc.includes('{ id: "top"'), true, "Clothing top slot must be present");
  assert.equal(preFightSrc.includes("isBossOfWeek"), true, "PreFight must forward isBossOfWeek");

  const rivalsSrc = fs.readFileSync(path.join(root, "src/pages/tabs/more/Rivals.jsx"), "utf8");
  assert.equal(rivalsSrc.includes("{winOdds}%"), true, "PvP win odds percentage must render");

  const fightSrc = fs.readFileSync(path.join(root, "src/components/game/FightScene.jsx"), "utf8");
  assert.equal(fightSrc.includes("CompoundAAANatureProps"), false, "Occluded nature props should not mount behind FightScene buildings");
  assert.equal(fightSrc.includes("comboStreakRef.current = { side: null, count: 0 }"), true, "Approach beat must reset combo streak");
});
