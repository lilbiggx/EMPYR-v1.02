import test from "node:test";
import assert from "node:assert/strict";
import * as E from "./.build/engine.mjs";

const { DATA } = E;
const NOW = 1_800_000_000;

function makePlayer() {
  const p = E.createPlayer("u_polish", "BossTester", "dockside", "mid");
  p.level = 20;
  p.clean = "50000000";
  p.dirty = "50000000";
  E.executeAction(p, "tick", {}, NOW);
  const c1 = E.genCrew("enforcer", 18, false);
  c1.id = "c_enf_1";
  c1.name = "Kojo Striker";
  c1.assign = null;
  c1.injury = null;
  c1.merc = false;
  p.crew.push(c1);
  return p;
}

test("Territory Wars: timed truces cancel raids, protect turf, and break with betrayal grudge on hit", () => {
  const p = makePlayer();
  const rival = DATA.RIVALS[0];
  assert.ok(rival, "expected rival");
  p.grudges[rival.id] = 65;
  p.raid = { rival: rival.id, attack: 120, resolve_at: NOW + 600 };

  const giftRes = E.executeAction(p, "truce_rival", { rival: rival.id, kind: "gift" }, NOW);
  assert.equal(giftRes.ok, true, giftRes.error);
  assert.equal(p.raid, null);
  assert.equal(E.isRivalTruced(p, rival.id, NOW + 3600), true);
  assert.equal(E.isRivalTruced(p, rival.id, NOW + 13 * 3600), false);

  const p2 = makePlayer();
  p2.grudges[rival.id] = 70;
  p2.syndicate = p2.syndicate || { day: "", rivals: {}, seized: {} };
  p2.syndicate.seized = { "front:front_1": rival.id };
  p2.raid = { rival: rival.ally_id || rival.id, attack: 140, resolve_at: NOW + 600 };

  const treatyRes = E.executeAction(p2, "truce_rival", { rival: rival.id, kind: "treaty" }, NOW);
  assert.equal(treatyRes.ok, true, treatyRes.error);
  assert.equal(E.isRivalTruced(p2, rival.id, NOW + 23 * 3600), true);
  if (rival.ally_id) {
    assert.equal(E.isRivalTruced(p2, rival.ally_id, NOW + 11 * 3600), true);
  }
  assert.equal(p2.raid, null);
  assert.equal(p2.syndicate.seized["front:front_1"], undefined);

  const alertsBeforeHit = E.deriveTerritoryAlerts(p2, NOW + 60);
  assert.ok(alertsBeforeHit.active_truces.some((t) => t.rivalId === rival.id));

  const grudgeBeforeHit = p2.grudges[rival.id] || 0;
  const hitRes = E.executeAction(p2, "hit_rival", { rival: rival.id }, NOW + 120);
  assert.equal(hitRes.ok, true, hitRes.error);
  assert.equal(E.isRivalTruced(p2, rival.id, NOW + 120), false);
  assert.ok((p2.grudges[rival.id] || 0) >= grudgeBeforeHit + 15);
});

test("Territory Defense: deriveTerritoryAlerts and defend_turf_threat reclaim turf or apply balanced clinic injury", () => {
  const p = makePlayer();
  const rival = DATA.RIVALS[0];
  p.grudges[rival.id] = 60;
  p.syndicate = p.syndicate || { day: "", rivals: {}, seized: {} };
  p.syndicate.seized = { "hustle:okada": rival.id };

  const alerts = E.deriveTerritoryAlerts(p, NOW);
  assert.equal(alerts.seized_assets.length, 1);
  assert.ok(alerts.urgent_count >= 1);

  const d = E.calcDerived(p, NOW);
  const ready = E.collectGlobalReadyOps(p, d, NOW);
  assert.ok(ready.items.some((it) => it.id === "alert_seized_okada" && it.label.includes("Seized Turf")));
  assert.ok(ready.items.some((it) => it.id === `alert_threat_${rival.id}` && it.action.power > 0));

  const winRes = E.executeAction(p, "defend_turf_threat", { rival: rival.id, won: true }, NOW);
  assert.equal(winRes.ok, true, winRes.error);
  assert.equal(winRes.result.won, true);
  assert.ok(winRes.result.loot > 0);
  assert.equal(p.syndicate.seized["hustle:okada"], undefined);

  const pLoss = makePlayer();
  pLoss.heat = 10;
  const crewCountBefore = pLoss.crew.length;
  const lossRes = E.executeAction(
    pLoss,
    "defend_turf_threat",
    { rival: rival.id, won: false, isDraw: false, playerHp: 70, fighterId: "c_enf_1" },
    NOW
  );
  assert.equal(lossRes.ok, true, lossRes.error);
  assert.equal(pLoss.crew.length, crewCountBefore, "balanced risk must not permadeath crew");
  assert.ok(pLoss.heat > 10, "loss spikes heat");
  const injured = pLoss.crew.find((c) => c.id === "c_enf_1");
  assert.ok(injured?.injury || (injured?.injured_until || 0) > NOW, "fighter sent to clinic");
});

test("Mid-Heist Ambush: engage_heist_ambush extends timers and resolve_heist_ambush updates odds, loot, heat, and clinic", () => {
  const p = makePlayer();
  const ambushEvent = Object.values(DATA.HEIST_EVENT_MAP).find((ev) =>
    ev.choices.some((c) => c.launches_ambush)
  );
  assert.ok(ambushEvent, "expected heist event with launches_ambush choice");
  const ambushChoice = ambushEvent.choices.find((c) => c.launches_ambush);

  p.heists = [
    {
      id: "h_ambush_1",
      tpl: "corner_store_job",
      approach: "loud",
      pct: 55,
      heat: 10,
      reward: 10000,
      start: NOW - 60,
      end: NOW + 40,
      sel: { Muscle: "c_enf_1" },
      events: [
        {
          uid: "ev_amb_1",
          event_id: ambushEvent.id,
          trigger_at: NOW - 10,
          expires_at: NOW + 25,
          resolved: false,
        },
      ],
    },
  ];

  const engageRes = E.executeAction(
    p,
    "engage_heist_ambush",
    { hid: "h_ambush_1", event_uid: "ev_amb_1" },
    NOW
  );
  assert.equal(engageRes.ok, true, engageRes.error);
  assert.equal(p.heists[0].events[0].ambush_in_progress, true);
  assert.ok(p.heists[0].events[0].expires_at >= NOW + 180);

  const tickRes = E.executeAction(p, "tick", {}, NOW + 150);
  assert.equal(tickRes.ok, true);
  assert.equal(p.heists[0].events[0].resolved, false, "ambush_in_progress prevents auto-expiration");

  const winRes = E.executeAction(
    p,
    "resolve_heist_ambush",
    {
      hid: "h_ambush_1",
      event_uid: "ev_amb_1",
      choice_id: ambushChoice.id,
      won: true,
      isDraw: false,
      playerHp: 140,
      fighterId: "c_enf_1",
    },
    NOW + 160
  );
  assert.equal(winRes.ok, true, winRes.error);
  assert.equal(p.heists[0].events[0].resolved, true);
  assert.ok(p.heists[0].pct > 55);
  assert.ok(p.heists[0].reward > 10000);

  const pLoss = makePlayer();
  pLoss.heat = 15;
  pLoss.heists = [
    {
      id: "h_ambush_2",
      tpl: "corner_store_job",
      approach: "loud",
      pct: 60,
      heat: 10,
      reward: 10000,
      start: NOW - 60,
      end: NOW + 180,
      sel: { Muscle: "c_enf_1" },
      events: [
        {
          uid: "ev_amb_2",
          event_id: ambushEvent.id,
          trigger_at: NOW - 10,
          expires_at: NOW + 60,
          resolved: false,
        },
      ],
    },
  ];
  const lossRes = E.executeAction(
    pLoss,
    "resolve_heist_ambush",
    {
      hid: "h_ambush_2",
      event_uid: "ev_amb_2",
      choice_id: ambushChoice.id,
      won: false,
      isDraw: false,
      playerHp: 55,
      fighterId: "c_enf_1",
    },
    NOW
  );
  assert.equal(lossRes.ok, true, lossRes.error);
  assert.equal(pLoss.heists[0].pct, 42);
  assert.ok(pLoss.heat > 15);
  assert.ok(pLoss.crew.some((c) => c.id === "c_enf_1"), "non-zero HP ambush defeat sends survivor to clinic");
  const injured = pLoss.crew.find((c) => c.id === "c_enf_1");
  assert.ok(injured?.injury || (injured?.injured_until || 0) > NOW);
});

test("Ready Ops aggregation reports urgent alerts, daily claims, and ready operations", () => {
  const p = makePlayer();
  p.daily.login_claimed = false;
  p.daily.contracts[0].progress = p.daily.contracts[0].target;
  p.daily.contracts[0].claimed = false;
  p.raid = { rival: DATA.RIVALS[0].id, attack: 100, resolve_at: NOW + 400 };
  p.batches = [{ id: "b_ready_1", dirty: 1000, clean: 850, end: NOW - 10 }];

  const derived = E.calcDerived(p, NOW);
  const summary = E.collectGlobalReadyOps(p, derived, NOW);

  assert.ok(summary.counts.alerts >= 1);
  assert.ok(summary.counts.daily >= 2);
  assert.ok(summary.counts.ops >= 1);
  assert.ok(summary.items.some((it) => it.id === "alert_incoming_raid"));
  assert.ok(summary.items.some((it) => it.id === "daily_login_claim"));
  assert.ok(summary.items.some((it) => it.id === "ops_ready_batches"));
});
