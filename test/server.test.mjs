// v2 server tests: memory storage + a fake token checker. Covers rent pricing from the listing, the atomic claim,
// PvP computed on the server with cooldown, guests getting the same checks, 503 when not configured, and /dev guard.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createServer, createCompressedStaticMiddleware } from "../server/index.mjs";
import { createMemoryStorage } from "../server/storage/memory.mjs";
import { createFileStorage } from "../server/storage/file.mjs";
import { hashPassword } from "../server/devAuth.mjs";

const engine = await import("../server/dist/engine.mjs");

async function boot({ storage, env = {} } = {}) {
  const { app } = await createServer({ storage, engine, env });
  const srv = app.listen(0);
  await new Promise((r) => srv.once("listening", r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  return { base, close: () => new Promise((r) => srv.close(r)) };
}
function mem() {
  const s = createMemoryStorage();
  // token "uid:<id>" or "guest:<id>"
  s.verifyIdToken = async (tok) => {
    const [kind, uid] = String(tok).split(":");
    if (!uid) throw new Error("bad");
    return { uid, firebase: { sign_in_provider: kind === "guest" ? "anonymous" : "google.com" } };
  };
  return s;
}
const call = (base, path, token, body = {}, headers = {}) =>
  fetch(base + path, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: JSON.stringify(body) })
    .then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));

function save(over = {}) {
  const p = engine.createPlayer("T");
  return Object.assign(p, over);
}

test("API answers 503 with a clear message when the database isn't connected", async () => {
  const s = await boot({ storage: null });
  try {
    const h = await fetch(s.base + "/api/health").then((r) => r.json());
    assert.equal(h.storage, "not-configured");
    const r = await call(s.base, "/api/rent/claim", "uid:a");
    assert.equal(r.status, 503);
  } finally { await s.close(); }
});

test("API rejects missing or bad tokens", async () => {
  const s = await boot({ storage: mem() });
  try {
    assert.equal((await call(s.base, "/api/rent/claim", null)).status, 401);
    assert.equal((await call(s.base, "/api/rent/claim", "nonsense")).status, 401);
  } finally { await s.close(); }
});

test("renting charges the listing's own price, never the client's, and the owner claims it once", async () => {
  const st = mem();
  await st.add("crew_market", "L1", { id: "L1", ownerId: "owner", price: 2500, hours: 4, status: "available", crew: { name: "Kofi" } });
  await st.add("users", "owner", { uid: "owner" });
  await st.add("users", "renter", { uid: "renter", gameSave: JSON.stringify(save({ dirty: "10000", clean: "0" })) });
  const s = await boot({ storage: st });
  try {
    const r = await call(s.base, "/api/market/rent", "guest:renter", { listingId: "L1", price: 1e12, amount: 1e12 });
    assert.equal(r.status, 200); assert.equal(r.body.price, 2500);
    const renter = JSON.parse((await st.get("users", "renter")).gameSave);
    assert.equal(renter.dirty, "7500", "the renter really pays, on the server");
    await st.add("users", "other", { uid: "other", gameSave: JSON.stringify(save({ dirty: "999999" })) });
    const again = await call(s.base, "/api/market/rent", "uid:other", { listingId: "L1" });
    assert.equal(again.status, 409, "already rented");
    const own = await call(s.base, "/api/rent/claim", "uid:owner");
    assert.equal(own.body.amount, 2500);
    const twice = await call(s.base, "/api/rent/claim", "uid:owner");
    assert.equal(twice.body.amount, 0, "atomic: second claim pays nothing");
  } finally { await s.close(); }
});

test("owners can't rent their own crew", async () => {
  const st = mem();
  await st.add("crew_market", "L2", { id: "L2", ownerId: "me", price: 100, hours: 1, status: "available" });
  const s = await boot({ storage: st });
  try { assert.equal((await call(s.base, "/api/market/rent", "uid:me", { listingId: "L2" })).status, 400); } finally { await s.close(); }
});

test("PvP raid is computed on the server, vault-protected, loot-capped, and has a 2h cooldown (guests too)", async () => {
  const st = mem();
  const att = save({ dirty: "0" });
  const def = save({ dirty: "90000000" });
  await st.add("users", "def", { uid: "def", displayName: "Def", gameSave: JSON.stringify(def), dirty: "90000000" });
  const s = await boot({ storage: st });
  try {
    assert.equal((await call(s.base, "/api/pvp/raid", "guest:att", { targetUid: "def" })).status, 400, "must save online first");
    assert.equal((await call(s.base, "/api/save", "guest:att", { save: att })).status, 200);
    const r = await call(s.base, "/api/pvp/raid", "guest:att", { targetUid: "def", loot: 1e12, won: true });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.ok(r.body.loot <= engine.PVP_LOOT_CAP, `loot ${r.body.loot}`);
    const d = JSON.parse((await st.get("users", "def")).gameSave);
    if (r.body.won) {
      assert.equal(Number(d.dirty), 90000000 - r.body.loot);
      assert.ok(Number(d.dirty) >= engine.vaultCap(def), "vault cash is never taken");
    }
    const again = await call(s.base, "/api/pvp/raid", "guest:att", { targetUid: "def" });
    assert.equal(again.status, 429, "2h cooldown");
    await st.add("users", "def2", { uid: "def2", gameSave: JSON.stringify(save({ dirty: "1" })) });
    await st.add("server_state", "def2", { verifiedDefence: 75, verifiedAt: Date.now() });
    assert.equal((await call(s.base, "/api/pvp/raid", "guest:att", { targetUid: "def2" })).status, 429, "cooldown");
    assert.equal((await call(s.base, "/api/pvp/raid", "uid:att", { targetUid: "att" })).status, 400, "can't raid yourself");
  } finally { await s.close(); }
});

test("/dev is locked until a tester signs in; bad passwords are refused; testers get in", async () => {
  const env = { DEV_TESTERS: `kwaku:${hashPassword("correct horse battery")}`, DEV_SESSION_SECRET: "x".repeat(32) };
  const s = await boot({ storage: null, env });
  try {
    const g = await fetch(s.base + "/dev/", { redirect: "manual" });
    assert.equal(g.status, 302); assert.match(g.headers.get("location"), /\/dev\/login/);
    const bad = await fetch(s.base + "/dev/login", { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "user=kwaku&password=nope" });
    assert.equal(bad.status, 401);
    const ok = await fetch(s.base + "/dev/login", { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "user=kwaku&password=correct%20horse%20battery" });
    assert.equal(ok.status, 303);
    const cookie = ok.headers.get("set-cookie").split(";")[0];
    assert.match(ok.headers.get("set-cookie"), /HttpOnly/);
    const inside = await fetch(s.base + "/dev/", { redirect: "manual", headers: { cookie } });
    assert.notEqual(inside.status, 302);
    const forged = await fetch(s.base + "/dev/", { redirect: "manual", headers: { cookie: cookie.replace(/.$/, (c) => (c === "A" ? "B" : "A")) } });
    assert.equal(forged.status, 302, "tampered cookie rejected");
  } finally { await s.close(); }
});

test("/dev login is not available when testers aren't configured", async () => {
  const s = await boot({ storage: null, env: {} });
  try {
    const r = await fetch(s.base + "/dev/login", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "user=a&password=b" });
    assert.equal(r.status, 503);
  } finally { await s.close(); }
});

// ---- /dev access code -> tester sign-up -> sign-in ----
const form = (o) => new URLSearchParams(o).toString();
const post = (base, path, body, headers = {}) => fetch(base + path, { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", ...headers }, body: form(body) });
const DEV_ENV = { DEV_SESSION_SECRET: "y".repeat(32), DEV_ACCESS_CODE: "727", DEV_TESTERS: `kwaku:${hashPassword("env tester password")}` };

test("/dev sign-up is off when DEV_ACCESS_CODE is unset", async () => {
  const s = await boot({ storage: mem(), env: { DEV_SESSION_SECRET: "y".repeat(32) } });
  try {
    assert.equal((await fetch(s.base + "/dev/signup")).status, 404);
    assert.equal((await post(s.base, "/dev/signup", { code: "727", user: "abc", password: "0123456789", confirm: "0123456789" })).status, 404);
  } finally { await s.close(); }
});

test("/dev: access code, create account (hash stored server-side), then sign in; env login still works", async () => {
  const st = mem();
  const s = await boot({ storage: st, env: DEV_ENV });
  try {
    assert.equal((await fetch(s.base + "/dev/signup")).status, 200);
    assert.equal((await post(s.base, "/dev/signup", { code: "000", user: "ama", password: "long enough pw", confirm: "long enough pw" })).status, 401, "wrong code");
    assert.equal((await post(s.base, "/dev/signup", { code: "727", user: "ama", password: "short", confirm: "short" })).status, 400, "short password");
    assert.equal((await post(s.base, "/dev/signup", { code: "727", user: "ama", password: "long enough pw", confirm: "different pw!" })).status, 400, "mismatch");
    assert.equal((await post(s.base, "/dev/signup", { code: "727", user: "kwaku", password: "long enough pw", confirm: "long enough pw" })).status, 409, "env name taken");
    const ok = await post(s.base, "/dev/signup", { code: "727", user: "Ama", password: "long enough pw", confirm: "long enough pw" });
    assert.equal(ok.status, 303);
    const stored = await st.get("dev_testers", "ama");
    assert.ok(stored && stored.hash.startsWith("scrypt$") && !JSON.stringify(stored).includes("long enough pw"), "only the scrypt hash is stored");
    const c1 = ok.headers.get("set-cookie").split(";")[0];
    assert.notEqual((await fetch(s.base + "/dev/", { redirect: "manual", headers: { cookie: c1 } })).status, 302, "signed in after sign-up");
    assert.equal((await post(s.base, "/dev/signup", { code: "727", user: "ama", password: "another long pw", confirm: "another long pw" })).status, 409, "duplicate");
    assert.equal((await post(s.base, "/dev/login", { user: "ama", password: "wrong password" })).status, 401);
    const login = await post(s.base, "/dev/login", { user: "ama", password: "long enough pw" });
    assert.equal(login.status, 303);
    const c2 = login.headers.get("set-cookie").split(";")[0];
    const envLogin = await post(s.base, "/dev/login", { user: "kwaku", password: "env tester password" });
    assert.equal(envLogin.status, 303, "DEV_TESTERS login still works");
    // delete own account -> session stops working, login fails
    const del = await fetch(s.base + "/dev/account/delete", { method: "POST", headers: { cookie: c2 } });
    assert.equal(del.status, 200);
    assert.equal(await st.get("dev_testers", "ama"), null);
    assert.equal((await fetch(s.base + "/dev/", { redirect: "manual", headers: { cookie: c2 } })).status, 302, "deleted account loses access");
  } finally { await s.close(); }
});

test("/dev: 5 wrong codes or passwords per IP lock out for 15 minutes", async () => {
  const s = await boot({ storage: mem(), env: DEV_ENV });
  try {
    for (let i = 0; i < 3; i++) assert.equal((await post(s.base, "/dev/signup", { code: "1", user: "zed", password: "long enough pw" })).status, 401);
    for (let i = 0; i < 2; i++) assert.equal((await post(s.base, "/dev/login", { user: "kwaku", password: "nope nope nope" })).status, 401);
    assert.equal((await post(s.base, "/dev/login", { user: "kwaku", password: "env tester password" })).status, 429, "locked even with the right password");
    assert.equal((await post(s.base, "/dev/signup", { code: "727", user: "zed", password: "long enough pw", confirm: "long enough pw" })).status, 429, "locked even with the right code");
  } finally { await s.close(); }
});

// ---- Wakiki retest fixes ----
const firstCrew = (p) => p.crew?.[0];

test("rent loop is closed: an early return does not reopen the listing, and a broke renter can't rent", async () => {
  const st = mem();
  await st.add("crew_market", "LL", { id: "LL", ownerId: "owner", price: 5_000_000, hours: 1, status: "available", crew: { name: "Ama" } });
  await st.add("users", "alt", { uid: "alt", gameSave: JSON.stringify(save({ dirty: "6000000", clean: "0" })) });
  await st.add("users", "broke", { uid: "broke", gameSave: JSON.stringify(save({ dirty: "10", clean: "0" })) });
  const s = await boot({ storage: st });
  try {
    assert.equal((await call(s.base, "/api/market/rent", "uid:broke", { listingId: "LL" })).status, 402, "not enough server-side cash");
    assert.equal((await call(s.base, "/api/market/rent", "guest:nosave", { listingId: "LL" })).status, 400, "no server save, no rental");
    const r = await call(s.base, "/api/market/rent", "uid:alt", { listingId: "LL" });
    assert.equal(r.status, 200);
    const ret = await call(s.base, "/api/market/return", "uid:alt", { listingId: "LL" });
    assert.equal(ret.status, 200); assert.equal(ret.body.reopened, false);
    assert.equal((await call(s.base, "/api/market/rent", "uid:alt", { listingId: "LL" })).status, 409, "can't re-rent before the contract ends");
    assert.equal((await st.get("crew_market", "LL")).status, "rented");
    const alt = JSON.parse((await st.get("users", "alt")).gameSave);
    assert.equal(alt.dirty, "1000000", "5M actually left the renter");
  } finally { await s.close(); }
});

test("one owner can be paid rent at most RENTS_PER_OWNER_PER_DAY times a day", async () => {
  const st = mem();
  const { RENTS_PER_OWNER_PER_DAY } = await import("../server/api.mjs");
  await st.add("server_state", "owner", { rentDay: new Date().toISOString().slice(0, 10), rentCount: RENTS_PER_OWNER_PER_DAY });
  await st.add("crew_market", "LC", { id: "LC", ownerId: "owner", price: 100, hours: 1, status: "available", crew: { name: "K" } });
  await st.add("users", "r1", { uid: "r1", gameSave: JSON.stringify(save({ dirty: "5000" })) });
  const s = await boot({ storage: st });
  try { assert.equal((await call(s.base, "/api/market/rent", "uid:r1", { listingId: "LC" })).status, 429); } finally { await s.close(); }
});

test("a save that skips a server charge is charged on the server; a save that applied it is not charged twice", async () => {
  const st = mem();
  await st.add("crew_market", "LS", { id: "LS", ownerId: "owner", price: 3000, hours: 1, status: "available", crew: { name: "K" } });
  const s = await boot({ storage: st });
  try {
    const p = save({ dirty: "10000", clean: "0" });
    assert.equal((await call(s.base, "/api/save", "uid:r", { save: p })).status, 200);
    const rent = await call(s.base, "/api/market/rent", "uid:r", { listingId: "LS" });
    assert.equal(rent.status, 200);
    // a cheating client keeps its old local save (still 10000) and uploads it
    const cheat = await call(s.base, "/api/save", "uid:r", { save: save({ dirty: "10000", clean: "0" }) });
    assert.equal(cheat.body.adjusted, true);
    assert.equal(cheat.body.save.dirty, "7000", "the owed 3000 is taken");
    // an honest client applied it locally (dirty 7000 + server_applied) and is not charged again
    const honest = await call(s.base, "/api/save", "uid:r", { save: save({ dirty: "7000", clean: "0", server_applied: [rent.body.rentalId] }) });
    assert.equal(honest.body.adjusted, false);
    assert.equal(JSON.parse((await st.get("users", "r")).gameSave).dirty, "7000");
  } finally { await s.close(); }
});

test("forged crew stats can't buy PvP power: verified power is capped and grows slowly", async () => {
  const st = mem();
  const s = await boot({ storage: st });
  try {
    const p = save({});
    for (const c of p.crew || []) for (const k of Object.keys(c.stats || {})) c.stats[k] = 1e9;
    p.boss_stats = Object.fromEntries(Object.keys(p.boss_stats || { str: 1 }).map((k) => [k, 1e9]));
    const r = await call(s.base, "/api/save", "uid:forger", { save: p });
    assert.equal(r.status, 200);
    const { FIRST_SAVE_STAT_CAP } = await import("../server/saveGuard.mjs");
    assert.ok(r.body.verified.power <= FIRST_SAVE_STAT_CAP, `verified ${r.body.verified.power}`);
    assert.ok(r.body.verified.defence <= FIRST_SAVE_STAT_CAP);
    const again = await call(s.base, "/api/save", "uid:forger", { save: p });
    assert.ok(again.body.verified.power <= FIRST_SAVE_STAT_CAP + 60, "a second save seconds later barely grows it");
    const prof = await st.get("profiles", "forger");
    assert.equal(prof.power, again.body.verified.power, "the public profile shows the verified value");
    assert.equal(prof.gameSave, undefined, "profiles never carry the save");
  } finally { await s.close(); }
});

test("growth cap: verified power may grow 25%/h + 150/h, at most 48 h worth", async () => {
  const { growCap } = await import("../server/saveGuard.mjs");
  assert.equal(growCap(1000, 0), 1050);
  assert.equal(growCap(1000, 1), 1000 * 1.25 + 150 + 50);
  assert.equal(growCap(1000, 100), growCap(1000, 48));
});

test("season points from outside ranked are rate limited per hour", async () => {
  const st = mem();
  const s = await boot({ storage: st });
  try {
    const p = save({});
    await call(s.base, "/api/save", "uid:sp", { save: p });
    const forged = save({}); forged.season = { ...p.season, points: 999999 };
    const r = await call(s.base, "/api/save", "uid:sp", { save: forged });
    assert.equal(r.body.adjusted, true);
    assert.ok(r.body.save.season.points <= p.season.points + 101, `points ${r.body.save.season.points}`);
  } finally { await s.close(); }
});

test("ranked clash is resolved on the server from verified power, with a server cooldown", async () => {
  const st = mem();
  const s = await boot({ storage: st });
  try {
    assert.equal((await call(s.base, "/api/ranked/clash", "uid:rk", { rivalPower: 1 })).status, 400, "save first");
    await call(s.base, "/api/save", "uid:rk", { save: save({}) });
    const r = await call(s.base, "/api/ranked/clash", "uid:rk", { rivalPower: 1, rivalName: "X" });
    assert.equal(r.status, 200);
    assert.ok(r.body.rival_power >= Math.floor(r.body.my_power * 0.95), "a forged tiny rival is lifted to the 95% floor");
    assert.equal(typeof r.body.won, "boolean");
    assert.equal((await call(s.base, "/api/ranked/clash", "uid:rk", { rivalPower: 1 })).status, 429, "45 s server cooldown");
    // the engine applies the server's result instead of rolling its own
    const p = save({}); engine.migratePlayer(p, Math.floor(Date.now() / 1000));
    const { executeAction } = await import("../test/.build/engine.mjs");
    const out = executeAction(p, "ranked_clash", { rival_name: "X", server: { won: false, rival_power: 123 } }, Math.floor(Date.now() / 1000));
    assert.equal(out.result.won, false); assert.equal(out.result.rival_power, 123);
  } finally { await s.close(); }
});

test("PvP refuses targets far outside your verified size band", async () => {
  const st = mem();
  await st.add("users", "tiny", { uid: "tiny", gameSave: JSON.stringify(save({ dirty: "90000000" })) });
  await st.add("server_state", "tiny", { verifiedDefence: 10, verifiedAt: Date.now() });
  await st.add("server_state", "big", { verifiedPower: 1000, verifiedAt: Date.now() });
  const s = await boot({ storage: st });
  try { assert.equal((await call(s.base, "/api/pvp/raid", "uid:big", { targetUid: "tiny" })).status, 400); } finally { await s.close(); }
});

// ---- /dev phone sign-in (access code -> phone -> one-time code) ----
const devCodeOf = (html) => (/your code is <b>(\d{6})<\/b>/.exec(html) || [])[1];
test("phone numbers normalise to +233 and bad ones are refused", async () => {
  const { normalizePhone } = await import("../server/devAuth.mjs");
  assert.equal(normalizePhone("024 123 4567"), "+233241234567");
  assert.equal(normalizePhone("+233 24 123 4567"), "+233241234567");
  assert.equal(normalizePhone("233241234567"), "+233241234567");
  assert.equal(normalizePhone("12345"), null);
  assert.equal(normalizePhone("0612345678"), null);
});

test("phone sign-in: code gate, one-time code (dev echo), account auto-created once, logout, back in, delete", async () => {
  const st = mem();
  const s = await boot({ storage: st, env: DEV_ENV });
  try {
    assert.equal((await fetch(s.base + "/dev/", { redirect: "manual" })).headers.get("location"), "/dev/phone");
    assert.equal((await post(s.base, "/dev/phone/request", { code: "000", phone: "0241234567" })).status, 401, "wrong access code");
    const r1 = await post(s.base, "/dev/phone/request", { code: "727", phone: "0241234567" });
    assert.equal(r1.status, 200);
    const code = devCodeOf(await r1.text());
    assert.match(code, /^\d{6}$/);
    assert.equal((await post(s.base, "/dev/phone/verify", { phone: "0241234567", otp: code === "000000" ? "111111" : "000000" })).status, 401, "wrong code");
    const v = await post(s.base, "/dev/phone/verify", { phone: "+233241234567", otp: code });
    assert.equal(v.status, 303);
    const cookie = v.headers.get("set-cookie").split(";")[0];
    const accounts = [...st._data.keys()].filter((k) => k.startsWith("dev_phone_testers/"));
    assert.equal(accounts.length, 1, "account created on first sign-in");
    assert.ok(!JSON.stringify([...st._data.values()]).includes("241234567"), "the full number is not stored");
    assert.notEqual((await fetch(s.base + "/dev/", { redirect: "manual", headers: { cookie } })).status, 302);
    assert.equal((await post(s.base, "/dev/phone/verify", { phone: "0241234567", otp: code })).status, 401, "a code works once");
    // logout, then back in with a new code (after the 30 s resend wait) -> same account
    const out = await fetch(s.base + "/dev/logout", { redirect: "manual", headers: { cookie } });
    assert.match(out.headers.get("set-cookie"), /Max-Age=0/);
    const r2 = await post(s.base, "/dev/phone/request", { code: "727", phone: "024-123-4567" });
    assert.equal(r2.status, 200);
    assert.equal((await post(s.base, "/dev/phone/request", { code: "727", phone: "0241234567" })).status, 429, "30 s resend wait");
    const back = await post(s.base, "/dev/phone/verify", { phone: "0241234567", otp: devCodeOf(await r2.text()) });
    assert.equal(back.status, 303, "back in");
    assert.equal([...st._data.keys()].filter((k) => k.startsWith("dev_phone_testers/")).length, 1, "same account, not a second one");
    const idOf = (c) => decodeURIComponent(c.split(";")[0].split("=")[1]).split(".")[1];
    assert.equal(idOf(back.headers.get("set-cookie")), idOf(cookie), "same account id");
    // env tester accounts still work
    const envLogin = await post(s.base, "/dev/login", { user: "kwaku", password: "env tester password" });
    assert.equal(envLogin.status, 303);
    const del = await fetch(s.base + "/dev/account/delete", { method: "POST", headers: { cookie } });
    assert.equal(del.status, 200);
    assert.equal([...st._data.keys()].filter((k) => k.startsWith("dev_phone_testers/")).length, 0, "deleted");
  } finally { await s.close(); }
});

test("phone codes expire after 5 minutes and lock after 5 wrong tries", async () => {
  const { createDevAuth } = await import("../server/devAuth.mjs");
  let t = 1_000_000;
  const st = mem();
  const dev = createDevAuth(DEV_ENV, st, { now: () => t });
  const fake = () => { const r = { code: 200, headers: {}, body: "", status(c) { this.code = c; return this; }, type() { return this; }, send(b) { this.body = b; return this; }, set() { return this; }, setHeader(k, v) { this.headers[k] = v; }, redirect(c, l) { this.code = c; this.loc = l; } }; return r; };
  const req = (body, ip) => ({ body, ip, headers: {} });
  let res = fake(); await dev.phoneRequest(req({ code: "727", phone: "0201234567" }, "1.1.1.1"), res);
  const code = devCodeOf(res.body);
  t += 5 * 60_000 + 1;
  res = fake(); await dev.phoneVerify(req({ phone: "0201234567", otp: code }, "1.1.1.1"), res);
  assert.equal(res.code, 401); assert.match(res.body, /expired/);
  res = fake(); await dev.phoneRequest(req({ code: "727", phone: "0201234567" }, "2.2.2.2"), res);
  const code2 = devCodeOf(res.body);
  const wrong = code2 === "999999" ? "888888" : "999999";
  for (let i = 0; i < 5; i++) { res = fake(); await dev.phoneVerify(req({ phone: "0201234567", otp: wrong }, `9.9.9.${i}`), res); }
  res = fake(); await dev.phoneVerify(req({ phone: "0201234567", otp: code2 }, "3.3.3.3"), res);
  assert.equal(res.code, 401, "locked after 5 wrong tries, even with the right code");
  assert.match(res.body, /Too many wrong tries/);
});

test("multiplayer server endpoints: profiles, cloud load, market publish/cancel, chats, and presence", async () => {
  const st = mem();
  let t = 1_700_000_000_000;
  const s = await boot({ storage: st });
  try {
    const p1 = save({ name: "Kwame Boss", dirty: "25000", clean: "5000" });
    const p2 = save({ name: "Ama Boss", dirty: "12000", clean: "3000" });
    assert.equal((await call(s.base, "/api/save", "guest:g1", { save: p1 })).status, 200);
    assert.equal((await call(s.base, "/api/save", "uid:u2", { save: p2 })).status, 200);

    // GET /api/save loads save cleanly for both guests and signed-in users
    const loaded = await fetch(s.base + "/api/save", { headers: { authorization: "Bearer guest:g1" } }).then((r) => r.json());
    assert.equal(loaded.ok, true);
    assert.equal(JSON.parse(loaded.gameSave).name, "Kwame Boss");

    // GET /api/profiles lists both players without exposing gameSave
    const profRes = await fetch(s.base + "/api/profiles", { headers: { authorization: "Bearer uid:u2" } }).then((r) => r.json());
    assert.equal(profRes.ok, true);
    assert.equal(profRes.profiles.length, 2);
    assert.ok(profRes.profiles.every((x) => x.gameSave === undefined), "profiles never leak saves");

    // Publish + list + cancel + rent protection on market
    const pub = await call(s.base, "/api/market/publish", "guest:g1", {
      crew: { id: "c1", name: "Kofi Blade", arch: "enforcer", lvl: 3 },
      price: 4000,
      hours: 4,
      ownerName: "Kwame Boss",
      listingId: "listing_g1_c1",
    });
    assert.equal(pub.status, 200);
    const list1 = await fetch(s.base + "/api/market/listings", { headers: { authorization: "Bearer uid:u2" } }).then((r) => r.json());
    assert.equal(list1.listings.length, 1);
    assert.equal(list1.listings[0].id, "listing_g1_c1");

    // Non-owner cannot cancel
    assert.equal((await call(s.base, "/api/market/cancel", "uid:u2", { listingId: "listing_g1_c1" })).status, 403);
    // Rent it by u2, then owner cannot cancel mid-contract
    assert.equal((await call(s.base, "/api/market/rent", "uid:u2", { listingId: "listing_g1_c1", renterName: "Ama Boss" })).status, 200);
    assert.equal((await call(s.base, "/api/market/cancel", "guest:g1", { listingId: "listing_g1_c1" })).status, 409);

    // Street chat (without roleRequested -> no undefined crash) & crew_request
    assert.equal((await call(s.base, "/api/chats", "guest:g1", { text: "   " })).status, 400);
    const c1 = await call(s.base, "/api/chats", "guest:g1", { senderName: "Kwame Boss", text: "Need drivers in Dockside", type: "chat" });
    assert.equal(c1.status, 200);
    assert.equal(Object.hasOwn(c1.body.message, "roleRequested"), false);
    const c2 = await call(s.base, "/api/chats", "uid:u2", { senderName: "Ama Boss", text: "Looking for hacker", type: "crew_request", roleRequested: "hacker" });
    assert.equal(c2.status, 200);
    const chats = await fetch(s.base + "/api/chats", { headers: { authorization: "Bearer guest:g1" } }).then((r) => r.json());
    assert.equal(chats.messages.length, 2);
    assert.equal(chats.messages[0].senderId, "g1");
    assert.equal(chats.messages[1].roleRequested, "hacker");

    // Presence ping works cleanly
    const pres = await call(s.base, "/api/presence", "guest:g1", {});
    assert.equal(pres.status, 200);
    assert.equal(pres.body.ok, true);
  } finally {
    await s.close();
  }
});

test("renting other players crew preserves look/daily_rate, blocks cancelled listings, and syncs engine + server", async () => {
  const st = mem();
  const s = await boot({ storage: st });
  try {
    const ownerSave = save({ name: "Owner Boss", dirty: "5000", clean: "0" });
    const renterSave = save({ name: "Renter Boss", dirty: "15000", clean: "0" });
    assert.equal((await call(s.base, "/api/save", "uid:owner1", { save: ownerSave })).status, 200);
    assert.equal((await call(s.base, "/api/save", "uid:renter1", { save: renterSave })).status, 200);

    const lookObj = { gender: "female", skin: "#8d5524", hair: "braids" };
    const pub1 = await call(s.base, "/api/market/publish", "uid:owner1", {
      crew: { id: "c1", name: "Efua Shadow", arch: "infiltrator", lvl: 5, look: lookObj, daily_rate: 420, xp: 80, front_trait: "quiet", rarity: "rare" },
      price: 5000,
      hours: 6,
      ownerName: "Owner Boss",
      listingId: "listing_owner1_c1",
    });
    assert.equal(pub1.status, 200);
    assert.deepEqual(pub1.body.listing.crew.look, lookObj);
    assert.equal(pub1.body.listing.crew.daily_rate, 420);
    assert.equal(pub1.body.listing.crew.rarity, "rare");

    const pubCancelled = await call(s.base, "/api/market/publish", "uid:owner1", {
      crew: { id: "c2", name: "Cancelled Guy", arch: "enforcer", lvl: 2 },
      price: 1000,
      hours: 2,
      ownerName: "Owner Boss",
      listingId: "listing_owner1_cancelled",
    });
    assert.equal(pubCancelled.status, 200);
    assert.equal((await call(s.base, "/api/market/cancel", "uid:owner1", { listingId: "listing_owner1_cancelled" })).status, 200);
    assert.equal((await call(s.base, "/api/market/rent", "uid:renter1", { listingId: "listing_owner1_cancelled", renterName: "Renter Boss" })).status, 404);

    const listings = await fetch(s.base + "/api/market/listings", { headers: { authorization: "Bearer uid:renter1" } }).then((r) => r.json());
    assert.equal(listings.listings.length, 1);
    const l = listings.listings[0];
    assert.deepEqual(l.crew.look, lookObj);

    const rentRes = await call(s.base, "/api/market/rent", "uid:renter1", { listingId: l.id, renterName: "Renter Boss" });
    assert.equal(rentRes.status, 200);
    assert.equal(rentRes.body.price, 5000);

    const { executeAction } = await import("../test/.build/engine.mjs");
    const nowSec = Math.floor(Date.now() / 1000);
    engine.migratePlayer(renterSave, nowSec);
    const engOut = executeAction(renterSave, "rent_mercenary", { listing_id: l.id, listing: l, server_charge_id: rentRes.body.rentalId }, nowSec);
    assert.equal(engOut.ok, true);
    const hired = renterSave.crew.find((c) => c.listing_id === l.id);
    assert.ok(hired);
    assert.deepEqual(hired.look, lookObj);
    assert.equal(hired.daily_rate, 420);
    assert.equal(hired.owner_id, "uid:owner1".replace("uid:", ""));

    // Saving the updated renter save does NOT double-charge
    const afterSave = await call(s.base, "/api/save", "uid:renter1", { save: renterSave });
    assert.equal(afterSave.status, 200);
    assert.equal(afterSave.body.adjusted, false);
    assert.equal(JSON.parse((await st.get("users", "renter1")).gameSave).dirty, "10000");

    // Owner claims payout once
    const claim = await call(s.base, "/api/rent/claim", "uid:owner1");
    assert.equal(claim.status, 200);
    assert.equal(claim.body.amount, 5000);
  } finally {
    await s.close();
  }
});

test("file storage persists player save across server restarts so returning players resume gameplay", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ge-save-resume-"));
  const filePath = path.join(dir, "store.json");
  const withTokenVerifier = (st) => {
    st.verifyIdToken = async (tok) => {
      const [kind, uid] = String(tok).split(":");
      if (!uid) throw new Error("bad");
      return { uid, firebase: { sign_in_provider: kind === "guest" ? "anonymous" : "google.com" } };
    };
    return st;
  };

  try {
    const st1 = withTokenVerifier(createFileStorage(filePath));
    const s1 = await boot({ storage: st1 });
    try {
      const savedPlayer = save({
        user_id: "returningBoss",
        name: "Nana Kingpin",
        district: "osu",
        level: 7,
        dirty: "88400",
        clean: "19250",
        xp: 1250,
      });
      const res = await call(s1.base, "/api/save", "uid:returningBoss", { save: savedPlayer });
      assert.equal(res.status, 200);
      await st1.flush();
    } finally {
      await s1.close();
    }

    // Boot a brand-new storage & server instance pointing at the same file (simulates server restart / relogin)
    const st2 = withTokenVerifier(createFileStorage(filePath));
    const s2 = await boot({ storage: st2 });
    try {
      const h = await fetch(s2.base + "/api/health").then((r) => r.json());
      assert.equal(h.storage, "file");
      assert.equal(h.durable, true);

      const loaded = await fetch(s2.base + "/api/save", {
        headers: { authorization: "Bearer uid:returningBoss" },
      }).then((r) => r.json());
      assert.equal(loaded.ok, true);
      const parsed = JSON.parse(loaded.gameSave);
      assert.equal(parsed.name, "Nana Kingpin");
      assert.equal(parsed.district, "osu");
      assert.equal(parsed.level, 7);
      assert.equal(parsed.dirty, "88400");
      assert.equal(parsed.clean, "19250");
    } finally {
      await s2.close();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("matched syndicate PvP raid enforces server authority, vault protection, cooldown, and target shield", async () => {
  const st = mem();
  const att = save({ dirty: "1000", clean: "5000" });
  const s = await boot({ storage: st });
  try {
    assert.equal((await call(s.base, "/api/save", "uid:raider1", { save: att })).status, 200);
    const verifiedPow = (await st.get("server_state", "raider1")).verifiedPower;
    const targets = engine.getSimPvpTargetsForPower(verifiedPow, 6, Date.now());
    assert.equal(targets.length, 6);
    const t = targets[0];
    assert.ok(t.uid.startsWith("sim_pvp_"));
    assert.ok(t.dirtyCash > t.vaultCap);

    const raidRes = await call(s.base, "/api/pvp/raid", "uid:raider1", { targetUid: t.uid, attackerName: "Raider One" });
    assert.equal(raidRes.status, 200, JSON.stringify(raidRes.body));
    assert.equal(raidRes.body.simulated, true);
    assert.ok(raidRes.body.vaultProtected >= t.vaultCap || raidRes.body.won === false);
    assert.ok(raidRes.body.loot <= engine.PVP_LOOT_CAP);
    if (raidRes.body.won) {
      assert.ok(raidRes.body.loot <= t.unprotectedCash);
      assert.ok(raidRes.body.shieldUntil > Date.now());
    }

    // Immediate second raid triggers 2h cooldown
    const again = await call(s.base, "/api/pvp/raid", "uid:raider1", { targetUid: targets[1].uid });
    assert.equal(again.status, 429);

    // Out-of-band simulated target rejected
    const attState = await st.get("server_state", "raider1");
    await st.add("server_state", "raider1", { ...attState, pvpUntil: 0 });
    const huge = await call(s.base, "/api/pvp/raid", "uid:raider1", { targetUid: "sim_pvp_999_5" });
    assert.equal(huge.status, 400);
  } finally {
    await s.close();
  }
});

test("hired crew and vault upgrades survive presence pings and server restarts", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ge-crew-persist-"));
  const filePath = path.join(dir, "store.json");
  const attachAuth = (st) => {
    st.verifyIdToken = async (tok) => {
      const [, uid] = String(tok).split(":");
      return { uid, firebase: { sign_in_provider: "google.com" } };
    };
    return st;
  };
  try {
    const st1 = attachAuth(createFileStorage(filePath));
    const s1 = await boot({ storage: st1 });
    try {
      const p = save({
        user_id: "bossCrew",
        crew: [
          { id: "c_perm_1", name: "Kofi Blade", arch: "enforcer", lvl: 3, stats: { brains: 6, wheels: 6, muscle: 10, stealth: 6 }, morale: 90, xp: 10, traits: [] },
        ],
        upgrades: { vault: 2, walls: 0, safehouse: 0, studio: 0, okada: 0, trotro: 0, quarters: 0, cruiser: 0 },
      });
      assert.equal((await call(s1.base, "/api/save", "uid:bossCrew", { save: p })).status, 200);
      assert.equal((await call(s1.base, "/api/presence", "uid:bossCrew", {})).status, 200);
      await st1.flush();
    } finally {
      await s1.close();
    }

    const st2 = attachAuth(createFileStorage(filePath));
    const s2 = await boot({ storage: st2 });
    try {
      const loaded = await fetch(s2.base + "/api/save", {
        headers: { authorization: "Bearer uid:bossCrew" },
      }).then((r) => r.json());
      assert.equal(loaded.ok, true);
      const parsed = JSON.parse(loaded.gameSave);
      assert.equal(parsed.crew.length, 1);
      assert.equal(parsed.crew[0].id, "c_perm_1");
      assert.equal(parsed.crew[0].name, "Kofi Blade");
      assert.equal(engine.vaultCap(parsed), 15000);
    } finally {
      await s2.close();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("default memory/file token verifier rejects forged JWTs, public guest_ IDs, bare strings, and uid: prefixes while deriving isolated UIDs from secret guest tokens", async () => {
  const st = createMemoryStorage();
  const s = await boot({ storage: st });
  try {
    const hdr = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const pay = Buffer.from(JSON.stringify({ sub: "victim_uid", user_id: "victim_uid" })).toString("base64url");
    const forgedJwt = `${hdr}.${pay}.fakesig`;

    assert.equal((await call(s.base, "/api/rent/claim", "victim_uid")).status, 401);
    assert.equal((await call(s.base, "/api/rent/claim", "uid:victim_uid")).status, 401);
    assert.equal((await call(s.base, "/api/rent/claim", "guest:victim_uid")).status, 401);
    assert.equal((await call(s.base, "/api/rent/claim", "guest:guest_ab12cd34")).status, 401);
    assert.equal((await call(s.base, "/api/rent/claim", forgedJwt)).status, 401);

    const secretToken = "guest:gs_0123456789abcdef0123456789abcdef";
    const saveRes = await call(s.base, "/api/save", secretToken, { save: save({ name: "Guest Boss", dirty: "5000" }) });
    assert.equal(saveRes.status, 200);

    const profRes = await fetch(s.base + "/api/profiles", { headers: { authorization: `Bearer ${secretToken}` } }).then((r) => r.json());
    assert.equal(profRes.profiles.length, 1);
    const publicUid = profRes.profiles[0].uid;
    assert.match(publicUid, /^guest_[a-f0-9]{14}$/);

    // Replaying the guest's public UID as a bearer token must fail (prevents impersonation)
    assert.equal((await call(s.base, "/api/rent/claim", `guest:${publicUid}`)).status, 401);
  } finally {
    await s.close();
  }
});

test("Midnight Gauntlet enforces station order, stash single-draft, min-1 extraction, and clamps squad power", async () => {
  const st = mem();
  const s = await boot({ storage: st });
  try {
    const p = save({ dirty: "100000", clean: "0" });
    assert.equal((await call(s.base, "/api/save", "uid:gtester", { save: p })).status, 200);

    // Start gauntlet with forged extreme stats for unknown crew IDs
    const startRes = await call(s.base, "/api/gauntlet/start", "uid:gtester", {
      squad: ["fake_op_1"],
      squadMembers: [{ id: "fake_op_1", name: "Hacker", arch: "enforcer", lvl: 999, power: 999999 }],
      weapon: "gold_ak",
      isDaily: true,
    });
    assert.equal(startRes.status, 200);
    const run = startRes.body.activeGauntletRun;
    assert.equal(run.squadMembers[0].lvl, 20);
    assert.equal(run.squadMembers[0].power, 100);

    // Cannot extract before resolving at least 1 station
    const earlyExtract = await call(s.base, "/api/gauntlet/extract", "uid:gtester", {});
    assert.equal(earlyExtract.status, 400);

    // Cannot skip ahead to node 2 out of order
    const act1Nodes = run.maps[0].nodes;
    const skippedRes = await call(s.base, `/api/gauntlet/node/${act1Nodes[1].id}/resolve`, "uid:gtester", { choice: "engage" });
    assert.equal(skippedRes.status, 400);

    // Cannot draft from a non-stash current node (or invalid relic on stash)
    const badDraft = await call(s.base, "/api/gauntlet/draft", "uid:gtester", {
      nodeId: act1Nodes[0].id,
      relicId: act1Nodes[0].type === "stash" ? "nonexistent_relic" : "tro_tro_getaway",
    });
    assert.equal(badDraft.status, 400);

    // Resolving current node works and then allows extraction
    const step1Choice = act1Nodes[0].type === "safehouse" ? "heal" : "engage";
    const step1 = await call(s.base, `/api/gauntlet/node/${act1Nodes[0].id}/resolve`, "uid:gtester", { choice: step1Choice });
    assert.equal(step1.status, 200);
    const extractOk = await call(s.base, "/api/gauntlet/extract", "uid:gtester", {});
    assert.equal(extractOk.status, 200);
    assert.equal(extractOk.body.won, true);
  } finally {
    await s.close();
  }
});

test("market publish sanitizes crew stats, loadout, and look fields", async () => {
  const st = mem();
  const s = await boot({ storage: st });
  try {
    const pub = await call(s.base, "/api/market/publish", "uid:seller1", {
      crew: {
        id: "c_1",
        name: "Abena",
        arch: "hacker",
        lvl: 5000,
        stats: { brains: 999999, hack: 123, nested: { bad: true } },
        loadout: { weapon: "ak47", evil: "payload" },
        look: { hair: "afro", nested: { evil: true } },
      },
      price: 2000,
      hours: 2,
      ownerName: "Seller",
      listingId: "listing_seller1_san",
    });
    assert.equal(pub.status, 200);
    const crew = pub.body.listing.crew;
    assert.equal(crew.lvl, 1000);
    assert.equal(crew.stats.brains, 9999);
    assert.equal(crew.stats.nested, undefined);
    assert.equal(crew.loadout.weapon, "ak47");
    assert.equal(crew.loadout.evil, undefined);
    assert.equal(crew.look.hair, "afro");
    assert.equal(crew.look.nested, undefined);
  } finally {
    await s.close();
  }
});

test("Firestore credential loader reads secret JSON file via fs.readFileSync and supports env fallbacks", async () => {
  const { loadServiceAccountJson, DEFAULT_FIREBASE_SECRET_FILE } = await import("../server/storage/firestore.mjs");
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");

  assert.equal(DEFAULT_FIREBASE_SECRET_FILE, "/etc/secrets/firebase-service-account.json");

  const tmpFile = path.join(os.tmpdir(), `ge_sa_test_${process.pid}_${Date.now()}.json`);
  const sample = { type: "service_account", project_id: "demo-project", client_email: "svc@demo-project.iam.gserviceaccount.com" };
  fs.writeFileSync(tmpFile, JSON.stringify(sample), "utf8");
  try {
    const fromFile = loadServiceAccountJson({ FIREBASE_SERVICE_ACCOUNT_FILE: tmpFile });
    assert.equal(fromFile.project_id, "demo-project");

    const fromB64 = loadServiceAccountJson({
      FIREBASE_SERVICE_ACCOUNT_B64: Buffer.from(JSON.stringify({ project_id: "b64-proj" })).toString("base64"),
      FIREBASE_SERVICE_ACCOUNT_FILE: tmpFile,
    });
    assert.equal(fromB64.project_id, "b64-proj");

    const fromRaw = loadServiceAccountJson({
      FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: "raw-proj" }),
      FIREBASE_SERVICE_ACCOUNT_FILE: tmpFile,
    });
    assert.equal(fromRaw.project_id, "raw-proj");
  } finally {
    try { fs.unlinkSync(tmpFile); } catch {}
  }
});

test("multiplayer read caches absorb repeat requests with zero extra storage reads while staying write-through consistent", async () => {
  const base = mem();
  const counts = { list: {}, get: {}, tx: 0 };
  const counted = {
    ...base,
    async get(col, id) {
      counts.get[col] = (counts.get[col] || 0) + 1;
      return base.get(col, id);
    },
    async list(col, opts) {
      counts.list[col] = (counts.list[col] || 0) + 1;
      return base.list(col, opts);
    },
    async tx(fn) {
      counts.tx += 1;
      return base.tx(fn);
    },
  };

  const s = await boot({ storage: counted });
  try {
    // Seed 2 players via save
    const save1 = await call(s.base, "/api/save", "uid:p1", {
      save: save({ user_id: "p1", name: "Boss One", level: 5, xp: 100, clean: "5000", dirty: "1200" }),
    });
    assert.equal(save1.status, 200);
    const save2 = await call(s.base, "/api/save", "uid:p2", {
      save: save({ user_id: "p2", name: "Boss Two", level: 7, xp: 300, clean: "9000", dirty: "2500" }),
    });
    assert.equal(save2.status, 200);

    // 10 repeated GET /api/profiles calls should only read profiles collection ONCE
    for (let i = 0; i < 10; i++) {
      const res = await fetch(`${s.base}/api/profiles`, { headers: { Authorization: "Bearer uid:p1" } });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.profiles.length, 2);
    }
    assert.equal(counts.list.profiles, 1);

    // Presence heartbeat uses RAM only (0 storage reads, 0 tx) and updates lastActive on GET /api/profiles
    const txBeforePresence = counts.tx;
    const getsBeforePresence = { ...counts.get };
    const pres = await call(s.base, "/api/presence", "uid:p1", {});
    assert.equal(pres.status, 200);
    assert.equal(counts.tx, txBeforePresence);
    assert.deepEqual(counts.get, getsBeforePresence);
    const afterPres = await (await fetch(`${s.base}/api/profiles`, { headers: { Authorization: "Bearer uid:p2" } })).json();
    const p1Row = afterPres.profiles.find((p) => p.uid === "p1");
    assert.ok(p1Row && p1Row.lastActive >= pres.body.at);
    assert.equal(counts.list.profiles, 1);

    // 10 repeated GET /api/market/listings + publish + GET should only list crew_market ONCE
    for (let i = 0; i < 5; i++) {
      const r = await fetch(`${s.base}/api/market/listings`, { headers: { Authorization: "Bearer uid:p1" } });
      assert.equal(r.status, 200);
    }
    assert.equal(counts.list.crew_market, 1);
    const pub = await call(s.base, "/api/market/publish", "uid:p1", {
      crew: { id: "c_fast", name: "Kofi", arch: "enforcer", lvl: 4 },
      price: 1500,
      hours: 2,
      ownerName: "Boss One",
      listingId: "listing_p1_fast",
    });
    assert.equal(pub.status, 200);
    const listingsAfterPub = await (await fetch(`${s.base}/api/market/listings`, { headers: { Authorization: "Bearer uid:p2" } })).json();
    assert.equal(listingsAfterPub.listings.some((l) => l.id === "listing_p1_fast"), true);
    assert.equal(counts.list.crew_market, 1);

    // 5 repeated GET /api/chats + POST /api/chats + GET should only list chats ONCE
    for (let i = 0; i < 5; i++) {
      const r = await fetch(`${s.base}/api/chats`, { headers: { Authorization: "Bearer uid:p1" } });
      assert.equal(r.status, 200);
    }
    assert.equal(counts.list.chats, 1);
    const chatPost = await call(s.base, "/api/chats", "uid:p1", { name: "Boss One", text: "Accra is ours" });
    assert.equal(chatPost.status, 200);
    const chatsAfterPost = await (await fetch(`${s.base}/api/chats`, { headers: { Authorization: "Bearer uid:p2" } })).json();
    assert.equal(chatsAfterPost.messages.some((m) => m.text === "Accra is ours"), true);
    assert.equal(counts.list.chats, 1);
  } finally {
    await s.close();
  }
});

test("repeat /api/save skips redundant profile read and SSE enforces per-user connection cap", async () => {
  const base = mem();
  const txGets = [];
  const tracked = {
    ...base,
    async tx(fn) {
      return base.tx(async (t) =>
        fn({
          ...t,
          async get(col, id) {
            txGets.push(col);
            return t.get(col, id);
          },
        })
      );
    },
  };
  const s = await boot({ storage: tracked });
  try {
    // First save reads server_state + profiles (2 reads)
    const r1 = await call(s.base, "/api/save", "uid:saver1", {
      save: save({ user_id: "saver1", name: "Accra Don", level: 3, clean: "1000", dirty: "500" }),
    });
    assert.equal(r1.status, 200);
    assert.equal(txGets.filter((c) => c === "profiles").length, 1);

    // Second save reuses savedProfiles RAM entry -> 0 extra profile reads (1 tx read total)
    txGets.length = 0;
    const r2 = await call(s.base, "/api/save", "uid:saver1", {
      save: save({ user_id: "saver1", name: "Accra Don", level: 3, clean: "1100", dirty: "500" }),
    });
    assert.equal(r2.status, 200);
    assert.equal(txGets.length, 1);
    assert.equal(txGets[0], "server_state");

    // Opening 5 SSE streams for the same user closes the oldest stream cleanly
    const controllers = [];
    const readers = [];
    try {
      for (let i = 0; i < 5; i++) {
        const ctrl = new AbortController();
        controllers.push(ctrl);
        const res = await fetch(`${s.base}/api/events`, {
          headers: { Authorization: "Bearer uid:saver1" },
          signal: ctrl.signal,
        });
        assert.equal(res.status, 200);
        const reader = res.body.getReader();
        readers.push(reader);
        const first = await reader.read();
        assert.equal(first.done, false);
      }
      // First stream should now be ended by the server's per-user cap (max 4)
      const closedCheck = await readers[0].read();
      assert.equal(closedCheck.done, true);
    } finally {
      controllers.forEach((c) => c.abort());
    }
  } finally {
    await s.close();
  }
});

test("security hardening: malformed cookies do not crash, CSRF blocked on /dev, doc IDs validated, /api/health hides raw DB errors, and Gauntlet enforces archetypes", async () => {
  const st = mem();
  st.ping = async () => { throw new Error("INTERNAL_DB_SECRET_DETAIL"); };
  const s = await boot({ storage: st, env: DEV_ENV });
  try {
    // 1. /api/health hides internal error details while reporting status
    const health = await fetch(s.base + "/api/health").then((r) => r.json());
    assert.equal(health.database, "error");
    assert.equal(health.databaseError, undefined);

    // 2. Malformed percent-encoded cookie does not crash /api/* or /dev/*
    const malformedApi = await call(s.base, "/api/presence", "uid:safe1", {}, { cookie: "bad=%E0%A4%A; ge_dev=%ZZ" });
    assert.equal(malformedApi.status, 200);
    const malformedDev = await fetch(s.base + "/dev/", { redirect: "manual", headers: { cookie: "ge_dev=%E0%A4%A" } });
    assert.equal(malformedDev.status, 302);

    // 3. Cross-site CSRF checks on /dev/account/delete and /dev/logout
    const crossDel = await fetch(s.base + "/dev/account/delete", {
      method: "POST",
      headers: { "sec-fetch-site": "cross-site" },
    });
    assert.equal(crossDel.status, 403);
    const crossLogout = await fetch(s.base + "/dev/logout", {
      redirect: "manual",
      headers: { referer: "https://evil.example/page" },
    });
    assert.equal(crossLogout.status, 403);

    // 4. Document ID path traversal / invalid characters rejected
    assert.equal((await call(s.base, "/api/pvp/raid", "uid:safe1", { targetUid: "../other/doc" })).status, 400);
    assert.equal((await call(s.base, "/api/market/rent", "uid:safe1", { listingId: "foo/bar" })).status, 400);
    assert.equal((await call(s.base, "/api/market/cancel", "uid:safe1", { listingId: "foo/bar" })).status, 400);
    assert.equal((await call(s.base, "/api/market/return", "uid:safe1", { listingId: "../x" })).status, 400);
    assert.equal((await call(s.base, "/api/raid/seen", "uid:safe1", { id: "a/b" })).status, 400);
    assert.equal((await call(s.base, "/api/gauntlet/draft", "uid:safe1", { nodeId: "a/b", relicId: "tro_tro_getaway" })).status, 400);

    // 5. Gauntlet event nodes require matching operative archetypes
    const p = save({ dirty: "100000", clean: "0" });
    assert.equal((await call(s.base, "/api/save", "uid:gauntlet_sec", { save: p })).status, 200);
    const startRes = await call(s.base, "/api/gauntlet/start", "uid:gauntlet_sec", {
      squad: ["op_only_infiltrator"],
      squadMembers: [{ id: "op_only_infiltrator", name: "Ghost", arch: "infiltrator", lvl: 3, power: 40 }],
      weapon: "gold_ak",
      isDaily: true,
    });
    assert.equal(startRes.status, 200);
    const runState = await st.get("server_state", "gauntlet_sec");
    const firstNode = runState.activeGauntletRun.maps[0].nodes[0];
    firstNode.type = "event";
    await st.add("server_state", "gauntlet_sec", runState);

    const noHacker = await call(s.base, `/api/gauntlet/node/${firstNode.id}/resolve`, "uid:gauntlet_sec", { choice: "hacker" });
    assert.equal(noHacker.status, 400);
    const noDriver = await call(s.base, `/api/gauntlet/node/${firstNode.id}/resolve`, "uid:gauntlet_sec", { choice: "driver" });
    assert.equal(noDriver.status, 400);
    const noEnforcer = await call(s.base, `/api/gauntlet/node/${firstNode.id}/resolve`, "uid:gauntlet_sec", { choice: "enforcer" });
    assert.equal(noEnforcer.status, 400);
    const validBypass = await call(s.base, `/api/gauntlet/node/${firstNode.id}/resolve`, "uid:gauntlet_sec", { choice: "bypass" });
    assert.equal(validBypass.status, 200);

    // 6. Malformed or negative cash balances in /api/market/rent return 402 cleanly instead of 500
    await st.add("crew_market", "L_MALFORMED", { status: "active", ownerId: "owner_m", price: 5000, hours: 1, crew: { name: "Guard", lvl: 2, stats: {} } });
    await st.add("users", "malformed_renter", { gameSave: JSON.stringify({ dirty: "NaN", clean: "abc", crew: [] }) });
    const badBalRes = await call(s.base, "/api/market/rent", "uid:malformed_renter", { listingId: "L_MALFORMED" });
    assert.equal(badBalRes.status, 402);
    await st.add("users", "neg_renter", { gameSave: JSON.stringify({ dirty: "-50000", clean: "4000", crew: [] }) });
    const negBalRes = await call(s.base, "/api/market/rent", "uid:neg_renter", { listingId: "L_MALFORMED" });
    assert.equal(negBalRes.status, 402);
  } finally {
    await s.close();
  }
});

test("security audit: syndicate donation escrow, war-strike verifiedPower, P2P trade escrow, dev/prod isolation, and production OTP echo default", async () => {
  const st = mem();
  const s = await boot({ storage: st, env: DEV_ENV });
  try {
    const synRes = await call(s.base, "/api/syndicates/create", "uid:donor1", {
      name: "Osu Iron",
      tag: "OSU",
      bossName: "Nana",
    });
    assert.equal(synRes.status, 200);
    const synId = synRes.body.syndicate.id;

    const noSaveDon = await call(s.base, "/api/syndicates/donate", "uid:donor1", { amount: 10000, donorName: "Nana" });
    assert.equal(noSaveDon.status, 400);

    assert.equal((await call(s.base, "/api/save", "uid:donor1", { save: save({ dirty: "2000", clean: "0" }) })).status, 200);
    const brokeDon = await call(s.base, "/api/syndicates/donate", "uid:donor1", { amount: 10000, donorName: "Nana" });
    assert.equal(brokeDon.status, 402);

    await st.add("users", "donor1", { uid: "donor1", gameSave: JSON.stringify(save({ dirty: "50000", clean: "0" })), dirty: "50000" });
    const prevDonorSt = (await st.get("server_state", "donor1")) || {};
    await st.add("server_state", "donor1", { ...prevDonorSt, lastDirty: "50000", lastAt: Date.now() - 60_000 });
    const okDon = await call(s.base, "/api/syndicates/donate", "uid:donor1", { amount: 20000, donorName: "Nana" });
    assert.equal(okDon.status, 200);
    assert.ok(okDon.body.donationId);
    assert.equal(okDon.body.syndicate.treasury, 20000);
    assert.equal(JSON.parse((await st.get("users", "donor1")).gameSave).dirty, "30000");

    const staleReSave = await call(s.base, "/api/save", "uid:donor1", { save: save({ dirty: "50000", clean: "0" }) });
    assert.equal(staleReSave.status, 200);
    assert.equal(staleReSave.body.adjusted, true);
    assert.equal(staleReSave.body.save?.dirty, "30000");

    const honestSave = save({ dirty: "30000", clean: "0", server_applied: [okDon.body.donationId] });
    const honestRes = await call(s.base, "/api/save", "uid:donor1", { save: honestSave });
    assert.equal(honestRes.status, 200);
    assert.equal(JSON.parse((await st.get("users", "donor1")).gameSave).dirty, "30000");

    const syn2Res = await call(s.base, "/api/syndicates/create", "uid:striker_nosave", {
      name: "Tema Dockers",
      tag: "TMA",
      bossName: "Kojo",
    });
    assert.equal(syn2Res.status, 200);
    const noPowerStrike = await call(s.base, "/api/syndicates/war-strike", "uid:striker_nosave", {
      targetId: synId,
      attackerPower: 250000,
    });
    assert.equal(noPowerStrike.status, 400);

    assert.equal((await call(s.base, "/api/save", "uid:striker_nosave", { save: save({ dirty: "5000" }) })).status, 200);
    const serverStateStriker = await st.get("server_state", "striker_nosave");
    const forgedStrike = await call(s.base, "/api/syndicates/war-strike", "uid:striker_nosave", {
      targetId: synId,
      attackerPower: 250000,
    });
    assert.equal(forgedStrike.status, 200);
    assert.equal(forgedStrike.body.verifiedPower, Math.max(10, Math.floor(Number(serverStateStriker.verifiedPower))));
    assert.ok(forgedStrike.body.verifiedPower < 1000);

    const postNoSave = await call(s.base, "/api/trade/post", "uid:seller_nosave", {
      itemId: "ammo_crate",
      itemLabel: "Ammo Crate",
      qty: 5,
      price: 10000,
      currency: "dirty",
    });
    assert.equal(postNoSave.status, 400);

    assert.equal((await call(s.base, "/api/save", "uid:seller1", { save: save({ dirty: "15000" }) })).status, 200);
    const postOk = await call(s.base, "/api/trade/post", "uid:seller1", {
      itemId: "ammo_crate",
      itemLabel: "Ammo Crate",
      qty: 5,
      price: 10000,
      currency: "dirty",
      sellerName: "SellerBoss",
    });
    assert.equal(postOk.status, 200);
    const offerId = postOk.body.offer.id;

    assert.equal((await call(s.base, "/api/save", "uid:buyer_broke", { save: save({ dirty: "1000" }) })).status, 200);
    const brokeBuy = await call(s.base, "/api/trade/accept", "uid:buyer_broke", { offerId, buyerName: "Broke" });
    assert.equal(brokeBuy.status, 402);

    await st.add("users", "buyer_rich", { uid: "buyer_rich", gameSave: JSON.stringify(save({ dirty: "25000", clean: "0" })), dirty: "25000" });
    const richBuy = await call(s.base, "/api/trade/accept", "uid:buyer_rich", { offerId, buyerName: "Rich" });
    assert.equal(richBuy.status, 200);
    assert.ok(richBuy.body.tradeId);
    assert.equal(richBuy.body.netSeller, 9500);
    assert.equal(JSON.parse((await st.get("users", "buyer_rich")).gameSave).dirty, "15000");

    const claim1 = await call(s.base, "/api/trade/claim", "uid:seller1", {});
    assert.equal(claim1.status, 200);
    assert.equal(claim1.body.dirty, 9500);
    const claim2 = await call(s.base, "/api/trade/claim", "uid:seller1", {});
    assert.equal(claim2.status, 200);
    assert.equal(claim2.body.dirty, 0);

    const devLogin = await post(s.base, "/dev/login", { user: "kwaku", password: "env tester password" });
    assert.equal(devLogin.status, 303);
    const devCookie = devLogin.headers.get("set-cookie").split(";")[0];

    const devSyn = await call(s.base, "/api/syndicates/create", "uid:dev_tester", { name: "Dev Sandbox", tag: "DEV", bossName: "Kwaku" }, { cookie: devCookie });
    assert.equal(devSyn.status, 200);
    assert.equal((await call(s.base, "/api/save", "uid:dev_tester", { save: save({ dirty: "50000" }) }, { cookie: devCookie })).status, 200);
    const devTrade = await call(s.base, "/api/trade/post", "uid:dev_tester", { itemId: "gold_ore", qty: 1, price: 2000, currency: "dirty" }, { cookie: devCookie });
    assert.equal(devTrade.status, 200);

    const prodSyns = await fetch(s.base + "/api/syndicates", { headers: { authorization: "Bearer uid:donor1" } }).then((r) => r.json());
    assert.ok(!prodSyns.syndicates.some((x) => x.name === "Dev Sandbox"), "dev syndicate must not leak into production list");
    const prodTrades = await fetch(s.base + "/api/trade/offers", { headers: { authorization: "Bearer uid:donor1" } }).then((r) => r.json());
    assert.ok(!prodTrades.offers.some((x) => x.id === devTrade.body.offer.id), "dev trade must not leak into production exchange");
  } finally {
    await s.close();
  }

  const prodSt = mem();
  const prodSrv = await boot({ storage: prodSt, env: { ...DEV_ENV, NODE_ENV: "production" } });
  try {
    const r = await post(prodSrv.base, "/dev/phone/request", { code: "727", phone: "0241234567" });
    assert.equal(r.status, 200);
    const html = await r.text();
    assert.equal(devCodeOf(html), undefined, "OTP code must not be echoed in HTML when NODE_ENV=production and DEV_OTP_ECHO is unset");
  } finally {
    await prodSrv.close();
  }
});

test("security audit: dev/prod isolation on crew_market & chats, atomic market cancel, and per-owner listing cap", async () => {
  const st = mem();
  const s = await boot({ storage: st, env: DEV_ENV });
  try {
    const devLogin = await post(s.base, "/dev/login", { user: "kwaku", password: "env tester password" });
    assert.equal(devLogin.status, 303);
    const devCookie = devLogin.headers.get("set-cookie").split(";")[0];

    // 1. /dev market publish & chat post stay isolated from production collections
    const devPub = await call(s.base, "/api/market/publish", "uid:dev_mkt", {
      crew: { id: "c_dev", name: "Dev Merc", arch: "enforcer", lvl: 50 },
      price: 5000,
      hours: 2,
      ownerName: "DevBoss",
      listingId: "listing_dev_only",
    }, { cookie: devCookie });
    assert.equal(devPub.status, 200);

    const devChat = await call(s.base, "/api/chats", "uid:dev_mkt", {
      senderName: "DevBoss",
      text: "Dev sandbox wire message",
      type: "chat",
    }, { cookie: devCookie });
    assert.equal(devChat.status, 200);

    const prodListings = await fetch(s.base + "/api/market/listings", { headers: { authorization: "Bearer uid:prod_viewer" } }).then((r) => r.json());
    assert.ok(!prodListings.listings.some((x) => x.id === "listing_dev_only"), "dev market listing must not leak into production");
    const prodChats = await fetch(s.base + "/api/chats", { headers: { authorization: "Bearer uid:prod_viewer" } }).then((r) => r.json());
    assert.ok(!prodChats.messages.some((x) => x.text === "Dev sandbox wire message"), "dev chat must not leak into production");

    const devListings = await fetch(s.base + "/api/market/listings", { headers: { authorization: "Bearer uid:dev_mkt", cookie: devCookie } }).then((r) => r.json());
    assert.ok(devListings.listings.some((x) => x.id === "listing_dev_only"), "dev listing visible inside dev sandbox");
    const devChats = await fetch(s.base + "/api/chats", { headers: { authorization: "Bearer uid:dev_mkt", cookie: devCookie } }).then((r) => r.json());
    assert.ok(devChats.messages.some((x) => x.text === "Dev sandbox wire message"), "dev chat visible inside dev sandbox");

    // 2. Per-owner active listing cap (12) blocks spam, allows updating existing listing, and frees slot on cancel
    for (let i = 1; i <= 12; i++) {
      const r = await call(s.base, "/api/market/publish", "uid:spammer", {
        crew: { id: `c_${i}`, name: `Merc ${i}`, arch: "enforcer", lvl: 2 },
        price: 1000,
        hours: 2,
        ownerName: "Spammer",
        listingId: `listing_spam_${i}`,
      });
      assert.equal(r.status, 200, `listing ${i} should succeed`);
    }
    const thirteenth = await call(s.base, "/api/market/publish", "uid:spammer", {
      crew: { id: "c_13", name: "Merc 13", arch: "enforcer", lvl: 2 },
      price: 1000,
      hours: 2,
      ownerName: "Spammer",
      listingId: "listing_spam_13",
    });
    assert.equal(thirteenth.status, 400, "13th active listing must be rejected");

    // Updating an existing listing ID still works at cap
    const updateExisting = await call(s.base, "/api/market/publish", "uid:spammer", {
      crew: { id: "c_1", name: "Merc 1 Updated", arch: "enforcer", lvl: 3 },
      price: 1500,
      hours: 3,
      ownerName: "Spammer",
      listingId: "listing_spam_1",
    });
    assert.equal(updateExisting.status, 200);

    // Atomic cancel frees a slot and prevents renting the cancelled listing
    const cancelRes = await call(s.base, "/api/market/cancel", "uid:spammer", { listingId: "listing_spam_1" });
    assert.equal(cancelRes.status, 200);
    const afterCancel = await call(s.base, "/api/market/publish", "uid:spammer", {
      crew: { id: "c_13", name: "Merc 13", arch: "enforcer", lvl: 2 },
      price: 1000,
      hours: 2,
      ownerName: "Spammer",
      listingId: "listing_spam_13",
    });
    assert.equal(afterCancel.status, 200, "cancelling a listing frees its slot");
  } finally {
    await s.close();
  }
});

test("security audit: cancelled market listings cannot be reopened via /market/return, saveGuard strips prototype pollution, trade offer cap is atomic, and NaN defender cash is safe", async () => {
  const st = mem();
  const s = await boot({ storage: st, env: DEV_ENV });
  try {
    // 1. Cancelled listing cannot be reopened by calling /api/market/return
    assert.equal((await call(s.base, "/api/save", "uid:own_c", { save: save({ dirty: "10000" }) })).status, 200);
    assert.equal((await call(s.base, "/api/save", "uid:atk_c", { save: save({ dirty: "50000" }) })).status, 200);
    const pub = await call(s.base, "/api/market/publish", "uid:own_c", {
      crew: { id: "c_cancel", name: "Delisted Merc", arch: "enforcer", lvl: 4 },
      price: 2000,
      hours: 2,
      ownerName: "Owner",
      listingId: "listing_cancel_guard",
    });
    assert.equal(pub.status, 200);
    assert.equal((await call(s.base, "/api/market/cancel", "uid:own_c", { listingId: "listing_cancel_guard" })).status, 200);
    const retAttempt = await call(s.base, "/api/market/return", "uid:atk_c", { listingId: "listing_cancel_guard" });
    assert.equal(retAttempt.status, 409, "cancelled listing must not be reopened");
    assert.equal((await st.get("crew_market", "listing_cancel_guard")).status, "cancelled");
    assert.equal((await call(s.base, "/api/market/rent", "uid:atk_c", { listingId: "listing_cancel_guard" })).status, 404);

    // 2. Prototype pollution keys in /api/save are stripped and never pollute Object.prototype
    const rawSaveJson = JSON.stringify(save({ name: "ProtoSafe", dirty: "1000" })).replace(
      /\}$/,
      ',"__proto__":{"polluted":true},"constructor":{"prototype":{"evil":1}}}'
    );
    const protoRes = await call(s.base, "/api/save", "uid:proto_u", { save: rawSaveJson });
    assert.equal(protoRes.status, 200);
    assert.equal(({}).polluted, undefined);
    const savedRaw = (await st.get("users", "proto_u")).gameSave;
    assert.ok(!savedRaw.includes('"__proto__"'), "stored save must not retain __proto__ key");

    // 3. Atomic 6-offer cap in /api/trade/post + slot release on cancel
    assert.equal((await call(s.base, "/api/save", "uid:tr_cap", { save: save({ dirty: "20000" }) })).status, 200);
    const postedIds = [];
    for (let i = 0; i < 6; i++) {
      const r = await call(s.base, "/api/trade/post", "uid:tr_cap", { itemId: "gold_ore", qty: 1, price: 1000, currency: "dirty" });
      assert.equal(r.status, 200);
      postedIds.push(r.body.offer.id);
    }
    const seventh = await call(s.base, "/api/trade/post", "uid:tr_cap", { itemId: "gold_ore", qty: 1, price: 1000, currency: "dirty" });
    assert.equal(seventh.status, 400, "7th active trade offer must be blocked atomically");
    assert.equal((await call(s.base, "/api/trade/cancel", "uid:tr_cap", { offerId: postedIds[0] })).status, 200);
    const afterSlotFree = await call(s.base, "/api/trade/post", "uid:tr_cap", { itemId: "gold_ore", qty: 1, price: 1000, currency: "dirty" });
    assert.equal(afterSlotFree.status, 200, "cancelling frees a trade slot");

    // 4. Malformed NaN dirty cash in defender save does not produce NaN loot in /api/pvp/raid
    assert.equal((await call(s.base, "/api/save", "uid:att_nan", { save: save({ dirty: "1000" }) })).status, 200);
    await st.add("users", "def_nan", { uid: "def_nan", displayName: "BrokenDef", gameSave: JSON.stringify(save({ dirty: "NaN" })) });
    await st.add("server_state", "def_nan", { verifiedDefence: (await st.get("server_state", "att_nan")).verifiedPower, verifiedAt: Date.now() });
    const raidRes = await call(s.base, "/api/pvp/raid", "uid:att_nan", { targetUid: "def_nan" });
    assert.equal(raidRes.status, 200);
    assert.equal(Number.isFinite(raidRes.body.loot), true);
    assert.equal(Number.isFinite(raidRes.body.vaultProtected), true);
  } finally {
    await s.close();
  }
});

test("security audit v3: shield_until clamp, PvP snapshot server verification, war-strike target check, daily run calendar/node guard, co-op verified damage cap, atomic /api/mercs, and 0600 file store", async () => {
  const st = mem();
  const s = await boot({ storage: st, env: DEV_ENV });
  try {
    // 1. Far-future forged shield_until in /api/save is clamped to max 4h (+5m skew)
    const nowSec = Math.floor(Date.now() / 1000);
    const shieldCheat = await call(s.base, "/api/save", "uid:shield_cheater", {
      save: save({ name: "ShieldCheater", shield_until: 9_999_999_999, dirty: "50000" }),
    });
    assert.equal(shieldCheat.status, 200);
    assert.equal(shieldCheat.body.adjusted, true);
    assert.ok(shieldCheat.body.notes.includes("shield"));
    assert.ok(shieldCheat.body.save.shield_until <= nowSec + 4 * 3600 + 305);

    // 2. POST /api/pvp/snapshot uses server-verified power/defence/dirty/vaultCap for saved players
    const snapForge = await call(s.base, "/api/pvp/snapshot", "uid:shield_cheater", {
      bossName: "ForgedBoss",
      power: 5_000_000,
      defence: 5_000_000,
      vaultCap: 999_999_999,
      dirtyCash: 9_999_999_999,
    });
    assert.equal(snapForge.status, 200);
    const verifiedSt = await st.get("server_state", "shield_cheater");
    assert.equal(snapForge.body.snapshot.power, verifiedSt.verifiedPower);
    assert.equal(snapForge.body.snapshot.defence, verifiedSt.verifiedDefence);
    assert.equal(snapForge.body.snapshot.dirtyCash, 50_000);

    // 3. POST /api/syndicates/war-strike rejects nonexistent target syndicates (allows only real syndicates or npc_front)
    assert.equal((await call(s.base, "/api/syndicates/create", "uid:shield_cheater", { name: "Audit Syndicate", tag: "AUD", bossName: "Boss" })).status, 200);
    const fakeWar = await call(s.base, "/api/syndicates/war-strike", "uid:shield_cheater", {
      targetId: "nonexistent_fake_syn",
      targetName: "<script>alert(1)</script>",
    });
    assert.equal(fakeWar.status, 404);
    const npcWar = await call(s.base, "/api/syndicates/war-strike", "uid:shield_cheater", {
      targetId: "npc_front",
      targetName: "Spoofed Name",
    });
    assert.equal(npcWar.status, 200);
    assert.equal(npcWar.body.targetLabel, "Ashanti Cartel Supply Column");

    // 4. Daily Seeded Run rejects impossible calendar dates and zero-node non-zero scores
    assert.equal((await fetch(s.base + "/api/daily-run/2026-02-31", { headers: { authorization: "Bearer uid:shield_cheater" } })).status, 400);
    assert.equal((await fetch(s.base + "/api/daily-run/9999-12-31", { headers: { authorization: "Bearer uid:shield_cheater" } })).status, 400);
    assert.equal((await call(s.base, "/api/daily-run/2026-05-10/submit", "uid:shield_cheater", { score: 50000, nodesCleared: 0 })).status, 400);

    // 5. Co-Op Convoy strike caps forged damage against saved player's verifiedPower
    const coopHit = await call(s.base, "/api/syndicate/coop-progress", "uid:shield_cheater", {
      damage: 25_000,
      bossName: "Audit Boss",
    });
    assert.equal(coopHit.status, 200);
    const expectedCap = Math.max(2500, Math.min(25_000, Math.round(verifiedSt.verifiedPower * 45)));
    assert.ok(coopHit.body.appliedDamage <= expectedCap);
    assert.ok(Array.isArray(coopHit.body.contributors));

    // 6. POST /api/mercs enforces atomic payment, listing lock, and owner payout
    await st.add("crew_market", "M_AUDIT", {
      id: "M_AUDIT",
      ownerId: "merc_owner",
      price: 2000,
      pricePerHour: 2000,
      hours: 2,
      status: "available",
      crew: { name: "Kofi Gunner", lvl: 3 },
    });
    await st.add("users", "merc_owner", { uid: "merc_owner" });
    assert.equal((await call(s.base, "/api/save", "uid:merc_broke", { save: save({ dirty: "500", clean: "0" }) })).status, 200);
    assert.equal((await call(s.base, "/api/mercs", "uid:merc_broke", { listingId: "M_AUDIT", hours: 2 })).status, 402);

    assert.equal((await call(s.base, "/api/save", "uid:merc_rich", { save: save({ dirty: "10000", clean: "0" }) })).status, 200);
    const mercOk = await call(s.base, "/api/mercs", "uid:merc_rich", { listingId: "M_AUDIT", hours: 2 });
    assert.equal(mercOk.status, 200);
    assert.equal(mercOk.body.contract.totalFee, 4000);
    assert.equal(JSON.parse((await st.get("users", "merc_rich")).gameSave).dirty, "6000");
    assert.equal((await st.get("crew_market", "M_AUDIT")).status, "rented");
    assert.equal((await st.get("users", "merc_owner")).pendingRentEarnings, 4000);
    // Double-hiring an already rented operative returns 409
    assert.equal((await call(s.base, "/api/mercs", "uid:merc_rich", { listingId: "M_AUDIT", hours: 1 })).status, 409);
  } finally {
    await s.close();
  }

  // 7. File storage creates store files with restrictive owner-only 0600 permissions
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ge-perm-audit-"));
  const filePath = path.join(dir, "store.json");
  try {
    const fStore = createFileStorage(filePath);
    await fStore.add("users", "perm_u", { uid: "perm_u" });
    const mode = fs.statSync(filePath).mode & 0o777;
    assert.equal(mode, 0o600);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("security audit regressions: static path/symlink confinement, PvP PII isolation, and prototype-key IDs", async () => {
  // 1. Compressed static middleware blocks sibling-prefix traversal, null bytes, and escaping symlinks
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ge-static-audit-"));
  const distDir = path.join(tmpRoot, "dist");
  const siblingDir = path.join(tmpRoot, "dist-dev");
  fs.mkdirSync(distDir, { recursive: true });
  fs.mkdirSync(siblingDir, { recursive: true });
  fs.writeFileSync(path.join(distDir, "ok.txt"), "O".repeat(2048));
  fs.writeFileSync(path.join(siblingDir, "secret.txt"), "S".repeat(2048));
  fs.symlinkSync(path.join(siblingDir, "secret.txt"), path.join(distDir, "escape.txt"));

  try {
    const mw = createCompressedStaticMiddleware(distDir, true);
    const runMw = (reqPath) => {
      let calledNext = false;
      let statusCode = null;
      const headers = {};
      let body = null;
      const req = { method: "GET", path: reqPath, headers: { "accept-encoding": "gzip" } };
      const res = {
        setHeader(k, v) { headers[k.toLowerCase()] = v; },
        status(code) { statusCode = code; return this; },
        end(data) { body = data; },
      };
      mw(req, res, () => { calledNext = true; });
      return { calledNext, statusCode, headers, body };
    };

    // Valid in-root file is served compressed with 200
    const ok = runMw("/ok.txt");
    assert.equal(ok.calledNext, false);
    assert.equal(ok.statusCode, 200);
    assert.equal(ok.headers["content-encoding"], "gzip");

    // Sibling-prefix traversal, encoded traversal, null byte, and escaping symlink are all blocked (fall through)
    for (const badPath of [
      "/../dist-dev/secret.txt",
      "/%2e%2e/dist-dev/secret.txt",
      "/ok.txt%00.js",
      "/..\\dist-dev\\secret.txt",
      "/escape.txt",
    ]) {
      const r = runMw(badPath);
      assert.equal(r.calledNext, true, `expected ${badPath} to be blocked`);
      assert.equal(r.statusCode, null, `expected ${badPath} not to return 200`);
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  // 2. GET /api/pvp/targets queries strictly the public profiles collection, never private users
  const st = mem();
  const listedCols = [];
  const origList = st.list.bind(st);
  st.list = async (col, ...rest) => {
    listedCols.push(col);
    return origList(col, ...rest);
  };
  await st.add("users", "private_only", { uid: "private_only", email: "secret@example.com", name: "Hidden", isPublic: true });
  await st.add("profiles", "public_target", { uid: "public_target", name: "Public Boss", isPublic: true, rep: 500, heat: 10 });

  const s = await boot({ storage: st });
  try {
    const tRes = await fetch(s.base + "/api/pvp/targets", { headers: { authorization: "Bearer uid:attacker1" } });
    assert.equal(tRes.status, 200);
    const tBody = await tRes.json();
    assert.deepEqual(listedCols, ["profiles"]);
    assert.equal(tBody.targets.some((t) => t.uid === "private_only"), false);
    assert.equal(tBody.targets.some((t) => t.uid === "public_target"), true);

    // 3. Prototype-chain reserved keys are rejected with 400 across ID-accepting endpoints
    for (const badId of ["__proto__", "constructor", "prototype"]) {
      assert.equal((await call(s.base, "/api/pvp/raid", "uid:attacker1", { defenderId: badId })).status, 400);
      assert.equal((await call(s.base, "/api/market/cancel", "uid:attacker1", { listingId: badId })).status, 400);
      assert.equal((await call(s.base, "/api/trade/accept", "uid:attacker1", { tradeId: badId })).status, 400);
      assert.equal((await call(s.base, "/api/syndicates/join", "uid:attacker1", { syndicateId: badId })).status, 400);
      assert.equal((await call(s.base, "/api/mercs", "uid:attacker1", { listingId: badId, hours: 1 })).status, 400);
    }
  } finally {
    await s.close();
  }
});





