import test from "node:test";
import assert from "node:assert/strict";
import * as E from "./.build/engine.mjs";

const { DATA } = E;
const NOW = 1_760_000_000;

function makeDefensePlayer() {
  const p = E.createPlayer("u_def", "Armor Boss", "dockside", "mid");
  p.clean = "2500000";
  p.dirty = "1000000";
  p.level = 10;
  p.last_seen = NOW;
  p.shield_until = NOW + 86400;
  p.lie_low_until = NOW + 86400;
  p.last_raid_at = NOW + 86400;
  p.next_rival_attack_at = NOW + 86400;
  p.area_don = null;
  p.area_don_cooldown_until = NOW + 86400;

  p.crew = [
    {
      id: "enf_1",
      name: "Kwame 'Anvil' Boateng",
      arch: "enforcer",
      lvl: 8,
      xp: 0,
      stats: { muscle: 75, nerve: 60, brains: 30, wheels: 35, stealth: 25 },
      loyalty: 85,
      loadout: {},
    },
  ];
  return p;
}

test("Equipped weapons sum to loadoutPower while equipped clothing sums to loadoutDefense and boosts calcDefence", () => {
  const p = makeDefensePlayer();
  const enf = p.crew[0];

  p.gear = [
    { uid: "w_smg", id: "w_smg", lvl: 1, tier: 1 },
    { uid: "w_9mm", id: "w_9mm", lvl: 1, tier: 1 },
    { uid: "w_machete", id: "w_machete", lvl: 1, tier: 1 },
    { uid: "c_kufi", id: "c_kufi", lvl: 1, tier: 1 },
    { uid: "c_undervest", id: "c_undervest", lvl: 1, tier: 1 },
    { uid: "c_tactical", id: "c_tactical", lvl: 1, tier: 1 },
    { uid: "c_loafers", id: "c_loafers", lvl: 1, tier: 1 },
  ];

  const basePower = E.loadoutPower(p, enf.loadout, enf);
  const baseDef = E.loadoutDefense(p, enf.loadout, enf);
  const baseCalcDef = E.calcDefence(p, NOW);
  assert.equal(basePower, 0);
  assert.equal(baseDef, 0);

  // Equip weapons only: power sums up, clothing defense stays 0
  enf.loadout = { primary: "w_smg", secondary: "w_9mm", melee: "w_machete" };
  const weaponOnlyPower = E.loadoutPower(p, enf.loadout, enf);
  const weaponOnlyDef = E.loadoutDefense(p, enf.loadout, enf);
  const expectedWeaponSum =
    E.gearItemPower(DATA.GEAR_MAP.w_smg, p.gear[0]) +
    E.gearItemPower(DATA.GEAR_MAP.w_9mm, p.gear[1]) +
    E.gearItemPower(DATA.GEAR_MAP.w_machete, p.gear[2]);
  assert.equal(weaponOnlyPower, expectedWeaponSum, "Weapons must sum into loadoutPower");
  assert.equal(weaponOnlyDef, 0, "Weapons must not inflate clothing loadoutDefense");

  // Equip all 4 clothing slots: defense sums up, weapon power stays unchanged
  enf.loadout = {
    ...enf.loadout,
    hat: "c_kufi",
    top: "c_undervest",
    bottom: "c_tactical",
    shoes: "c_loafers",
  };
  const expectedClothingSum =
    E.gearItemDefense(DATA.GEAR_MAP.c_kufi, p.gear[3]) +
    E.gearItemDefense(DATA.GEAR_MAP.c_undervest, p.gear[4]) +
    E.gearItemDefense(DATA.GEAR_MAP.c_tactical, p.gear[5]) +
    E.gearItemDefense(DATA.GEAR_MAP.c_loafers, p.gear[6]);

  const fullPower = E.loadoutPower(p, enf.loadout, enf);
  const fullDef = E.loadoutDefense(p, enf.loadout, enf);
  assert.equal(fullPower, weaponOnlyPower, "Clothing should not inflate weapon power");
  assert.equal(fullDef, expectedClothingSum, "Equipped clothing must sum exact defense values across hat/top/bottom/shoes");

  // Overall empire defense increases with equipped clothing
  const armedCalcDef = E.calcDefence(p, NOW);
  assert.ok(armedCalcDef > baseCalcDef, "calcDefence must increase when crew equips defensive clothing");

  // Boss clothing defense also surfaces in calcDerived().boss_defense
  p.loadout = { hat: "c_kufi", top: "c_undervest", bottom: "c_tactical", shoes: "c_loafers" };
  const derived = E.calcDerived(p, NOW);
  assert.equal(derived.boss_defense, expectedClothingSum);

  // Boutique catalog clothing items also carry positive defense values
  const boutiqueTop = DATA.BOUTIQUE_CATALOG.find((item) => item.slot === "top");
  assert.ok(boutiqueTop && boutiqueTop.defense > 0, "Boutique clothing must have positive defense");
});
