import express from "express";
import crypto from "node:crypto";
import { guardSave, profileChanged, MAX_SAVE_BYTES, FIRST_SAVE_STAT_CAP } from "./saveGuard.mjs";
import {generateGauntletMap, GAUNTLET_RELICS, GAUNTLET_WEAPONS, GAUNTLET_COOLDOWN_MS, ACT_NAMES, getDailySeed, createSeededRng,} from "../src/lib/gauntletData.ts";
export const RENT_MAX_PRICE = 5_000_000;
export const RENT_MAX_HOURS = 72;
export const PVP_COOLDOWN_MS = 2 * 3600 * 1000;
export const SHIELD_MS = 2 * 3600 * 1000;
export const RENTS_PER_OWNER_PER_DAY = 20;
export const MAX_MARKET_LISTINGS_PER_OWNER = 12;
export const RANKED_COOLDOWN_MS = 45_000;
export const RANKED_MAX_AWARD = 430;
function rateLimiter(max, windowMs) {
  const hits = new Map();
  return (key) => {
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
    arr.push(now); hits.set(key, arr);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > windowMs) hits.delete(k);
    return arr.length <= max;
  };
}
const parseSave = (doc) => { try { return typeof doc?.gameSave === "string" ? JSON.parse(doc.gameSave) : doc?.gameSave || null; } catch { return null; } };
const toMs = (v) => { const n = Number(v || 0); return n > 0 && n < 1e11 ? n * 1000 : n; };
const safeBig = (v) => { try { const s = String(v ?? "0").trim().split(".")[0]; return /^-?\d+$/.test(s) ? BigInt(s) : 0n; } catch { return 0n; } };
const VALID_DOC_ID = /^[a-zA-Z0-9_-]{1,128}$/;
const RESERVED_DOC_IDS = new Set(["__proto__", "constructor", "prototype", "toString", "valueOf", "hasOwnProperty"]);
const isValidDocId = (v) => typeof v === "string" && VALID_DOC_ID.test(v) && !RESERVED_DOC_IDS.has(v);
export function createApi({ storage, engine, isDevRequest = () => false, now = () => Date.now(), random = Math.random, healthCacheMs = 5 * 60_000 }) {
  const r = express.Router();
  r.use(express.json({ limit: "1mb" }));
  const limit = rateLimiter(30, 60_000);
  const readLimit = rateLimiter(120, 60_000);
  const sseClients = new Set();
  const MAX_SSE_PER_UID = 4;
  const MAX_SSE_TOTAL = 500;
  const emitEvent = (type, payload = {}, targetUid = null, devScope = null) => {
    if (!sseClients.size) return;
    const msg = `data: ${JSON.stringify({ type, ...payload, at: now() })}\n\n`;
    for (const client of sseClients) {
      if (targetUid && client.uid !== targetUid) continue;
      if (devScope !== null && client.dev !== devScope) continue;
      try { client.res.write(msg); } catch { client.close?.(); sseClients.delete(client); }
    }
  };
  const stripUndef = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
  const CACHE_TTL_MS = 30 * 60_000;
  const onlinePresence = new Map();
  const savedProfiles = new Map();
  const chatCaches = new Map();
  let lastProfileBroadcastAt = 0;
  const normalizeProfile = (u, fallbackUid) => {
    const uid = String(u?.uid || u?.id || fallbackUid || "");
    const liveTs = onlinePresence.get(uid) || 0;
    return {
      uid,
      name: u?.name || u?.displayName || "Accra Boss",
      displayName: u?.displayName || u?.name || "Accra Boss",
      district: u?.district || "dockside",
      level: Number(u?.level || 1),
      power: Number(u?.power || 50),
      defence: Number(u?.defence || 50),
      vaultCap: Number(u?.vaultCap || 5000),
      dirty: String(u?.dirty ?? "0"),
      nw_score: Number(u?.nw_score || 0),
      season_points: Number(u?.season_points || 0),
      prestige_count: Number(u?.prestige_count || 0),
      shieldUntil: Number(u?.shieldUntil || 0),
      lastActive: Math.max(Number(u?.lastActive || 0), liveTs),
    };
  };
  const createMapCache = (orderByField, limitCount, acceptRow) => {
    const caches = new Map();
    const get = (col) => {
      let b = caches.get(col);
      if (!b) { b = { loadedAt: 0, byId: new Map(), inflight: null }; caches.set(col, b); }
      return b;
    };
    const ensure = async (col) => {
      const bucket = get(col);
      if (bucket.loadedAt > 0 && now() - bucket.loadedAt < CACHE_TTL_MS) return bucket;
      if (bucket.inflight) return bucket.inflight;
      bucket.inflight = (async () => {
        if (storage?.list) {
          const rows = await storage.list(col, { orderByField, desc: true, limitCount });
          bucket.byId.clear();
          for (const row of rows) acceptRow(bucket.byId, row);
        }
        bucket.loadedAt = now();
        return bucket;
      })().finally(() => { bucket.inflight = null; });
      return bucket.inflight;
    };
    return { caches, get, ensure };
  };
  const profileCacheStore = createMapCache("lastActive", 100, (m, u) => { const id = String(u?.uid || u?.id || ""); if (id) m.set(id, normalizeProfile(u, id)); });
  const profileCaches = profileCacheStore.caches;
  const ensureProfilesLoaded = (col) => profileCacheStore.ensure(col);
  const upsertCachedProfile = (col, uid, patch) => {
    const cacheKey = `${col}:${uid}`;
    const prevSaved = savedProfiles.get(cacheKey) || profileCaches.get(col)?.byId.get(uid) || {};
    const merged = normalizeProfile({ ...prevSaved, ...patch, uid }, uid);
    savedProfiles.set(cacheKey, merged);
    if (savedProfiles.size > 500) {const oldestKey = savedProfiles.keys().next().value; if (oldestKey) savedProfiles.delete(oldestKey);}
    const bucket = profileCaches.get(col);
    if (!bucket || bucket.loadedAt === 0) return;
    bucket.byId.set(uid, merged);
  };
  const marketCacheStore = createMapCache("createdAt", 60, (m, l) => { if (l?.id && l.status !== "cancelled") m.set(l.id, l); });
  const getMarketBucket = (col = "crew_market") => marketCacheStore.get(col);
  const ensureMarketLoaded = (col = "crew_market") => marketCacheStore.ensure(col);
  const getChatBucket = (col = "chats") => {
    let b = chatCaches.get(col);
    if (!b) {b = { loadedAt: 0, messages: [], inflight: null }; chatCaches.set(col, b);}
    return b;
  };
  const ensureChatsLoaded = async (col = "chats") => {
    const bucket = getChatBucket(col);
    if (bucket.loadedAt > 0 && now() - bucket.loadedAt < CACHE_TTL_MS) return bucket;
    if (bucket.inflight) return bucket.inflight;
    bucket.inflight = (async () => {
      if (storage?.list) {const rows = await storage.list(col, { orderByField: "createdAt", desc: true, limitCount: 40 }); bucket.messages = rows.reverse();}
      bucket.loadedAt = now();
      return bucket;
    })().finally(() => { bucket.inflight = null; });
    return bucket.inflight;
  };
  const synCacheStore = createMapCache("warPoints", 40, (m, s) => { if (s?.id && !s.disbanded) m.set(s.id, s); });
  const ensureSyndicatesLoaded = (col = "syndicates") => synCacheStore.ensure(col);
  const tradeCacheStore = createMapCache("createdAt", 60, (m, tr) => { if (tr?.id && tr.status === "open") m.set(tr.id, tr); });
  const ensureTradesLoaded = (col = "player_trades") => tradeCacheStore.ensure(col);
  const emitProfileUpdateThrottled = (uid, devScope = null) => {
    const tNow = now();
    if (tNow - lastProfileBroadcastAt < 15_000) return;
    lastProfileBroadcastAt = tNow;
    emitEvent("profile", { uid }, null, devScope);
  };
  let dbCheck = { at: 0, ok: null };
  r.get("/health", async (req, res) => {
    if (storage?.ping && now() - dbCheck.at > healthCacheMs) {
      dbCheck = { at: now(), ok: null };
      try { await storage.ping(); dbCheck.ok = true; }
      catch (e) { dbCheck.ok = false; console.error("[health] database check failed:", e?.message || e); }
    }
    res.set("Cache-Control", "no-store").json({ ok: true, storage: storage?.name || "not-configured", durable: !!storage?.durable, database: storage?.ping ? (dbCheck.ok === null ? "checking" : dbCheck.ok ? "reachable" : "error") : "n/a", ...(storage?.quota ? { writes: storage.quota().exceeded ? `quota-exceeded until ${storage.quota().until}` : "ok" } : {}), time: new Date(now()).toISOString() });
  });
  r.use(async (req, res, next) => {
    if (!storage || !storage.verifyIdToken) return res.status(503).json({ error: "Multiplayer server isn't connected to the database yet (Firebase service account missing)." });
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
    if (!m) return res.status(401).json({ error: "Sign in first" });
    try {
      const tok = await storage.verifyIdToken(m[1]);
      const uid = String(tok?.uid || "");
      if (!isValidDocId(uid)) return res.status(401).json({ error: "Your session expired. Sign in again." });
      req.uid = uid; req.isGuest = tok.firebase?.sign_in_provider === "anonymous";
    } catch { return res.status(401).json({ error: "Your session expired. Sign in again." }); }
    const isRead = req.method === "GET" || req.path === "/presence";
    if (!(isRead ? readLimit(req.uid) : limit(req.uid))) return res.status(429).json({ error: "Slow down a bit and try again." });
    const dev = await isDevRequest(req);
    req.isDev = dev;
    req.col = dev ? "dev_users" : "users";
    req.stateCol = dev ? "dev_server_state" : "server_state";
    req.profileCol = dev ? "dev_profiles" : "profiles";
    req.marketCol = dev ? "dev_crew_market" : "crew_market";
    req.chatCol = dev ? "dev_chats" : "chats";
    req.synCol = dev ? "dev_syndicates" : "syndicates";
    req.tradeCol = dev ? "dev_player_trades" : "player_trades";
    next();
  });
  r.get("/events", (req, res) => {
    if (sseClients.size >= MAX_SSE_TOTAL) {return res.status(503).json({ error: "Event stream busy. Please reconnect shortly." });}
    const mine = [];
    for (const c of sseClients) if (c.uid === req.uid) mine.push(c);
    while (mine.length >= MAX_SSE_PER_UID) {const oldest = mine.shift(); if (oldest) {oldest.close?.(); sseClients.delete(oldest);}}
    res.set({"Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no",});
    res.flushHeaders?.();
    res.write(`retry: 3000\ndata: ${JSON.stringify({ type: "connected", at: now() })}\n\n`);
    let keepalive = null;
    const client = {uid: req.uid, dev: !!req.isDev, res, close: () => {if (keepalive) { clearInterval(keepalive); keepalive = null; } try { res.end(); } catch {}},};
    sseClients.add(client);
    keepalive = setInterval(() => {try { res.write(": keepalive\n\n"); } catch { client.close(); sseClients.delete(client); }}, 25_000);
    req.on("close", () => {if (keepalive) { clearInterval(keepalive); keepalive = null; } sseClients.delete(client);});
  });
  r.get("/save", async (req, res) => {
    try {
      const me = await storage.get(req.col, req.uid);
      if (!me) return res.json({ ok: true, gameSave: null });
      res.set("Cache-Control", "no-store").json({
        ok: true,
        gameSave: me.gameSave || null,
        lastRaid: me.lastRaid || null,
        shieldUntil: Number(me.shieldUntil || 0),
        pendingRentEarnings: Number(me.pendingRentEarnings || 0),
        lastRentNotice: me.lastRentNotice || null,
        lastActive: Number(me.lastActive || 0),
      });
    } catch (e) {console.error("[save:get]", e?.message || e); res.status(500).json({ error: "Could not load cloud save" });}
  });
  r.post("/presence", (req, res) => {
    const tNow = now();
    onlinePresence.set(req.uid, tNow);
    if (onlinePresence.size > 2000) {const cutoff = tNow - 10 * 60_000; for (const [uid, ts] of onlinePresence) if (ts < cutoff) onlinePresence.delete(uid);}
    res.json({ ok: true, at: tNow });
  });
  r.get("/profiles", async (req, res) => {
    try {
      const bucket = await ensureProfilesLoaded(req.profileCol);
      const profiles = Array.from(bucket.byId.values()) .map((u) => {const liveTs = onlinePresence.get(u.uid) || 0; return liveTs > u.lastActive ? { ...u, lastActive: liveTs } : u;})
        .sort((a, b) => b.lastActive - a.lastActive);
      res.set("Cache-Control", "no-store").json({ ok: true, profiles });
    } catch (e) {console.error("[profiles:get]", e?.message || e); res.status(500).json({ error: "Could not load rival profiles" });}
  });
  r.get("/market/listings", async (req, res) => {
    try {
      const marketBucket = await ensureMarketLoaded(req.marketCol);
      const tNow = now();
      const listings = Array.from(marketBucket.byId.values()) .filter((l) => l && l.status !== "cancelled")
        .map((item) => {
          if (item.status === "rented" && item.expiresAt && Number(item.expiresAt) <= tNow) {
            return { ...item, status: "available", rentedBy: undefined, rentedByName: undefined, rentedAt: undefined, expiresAt: undefined };
          }
          return item;
        })
        .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
        .slice(0, 60);
      res.set("Cache-Control", "no-store").json({ ok: true, listings });
    } catch (e) {console.error("[market:listings]", e?.message || e); res.status(500).json({ error: "Could not load market listings" });}
  });
  r.post("/market/publish", async (req, res) => {
    const crew = req.body?.crew;
    if (!crew || typeof crew !== "object" || !crew.id || !crew.name) {return res.status(400).json({ error: "Invalid crew member data" });}
    const price = Math.max(100, Math.min(RENT_MAX_PRICE, Math.floor(Number(req.body?.price) || 0)));
    const hours = Math.max(1, Math.min(RENT_MAX_HOURS, Math.floor(Number(req.body?.hours) || 1)));
    const ownerName = String(req.body?.ownerName || "Syndicate Boss").slice(0, 40);
    const requestedId = String(req.body?.listingId || "");
    const safeCrewId = String(crew.id).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 24) || "crew";
    const listingId = requestedId && requestedId.length <= 120 && isValidDocId(requestedId) ? requestedId : `listing_${req.uid}_${safeCrewId}_${now()}`;
    try {
      const tNow = now();
      const safeStats = (raw) => {
        const out = {};
        if (raw && typeof raw === "object" && !Array.isArray(raw)) {
          for (const k of ["brains", "wheels", "muscle", "stealth"]) {if (Number.isFinite(Number(raw[k]))) out[k] = Math.max(0, Math.min(9999, Math.floor(Number(raw[k]))));}
        }
        return out;
      };
      const safeLoadout = (raw) => {
        const out = {};
        if (raw && typeof raw === "object" && !Array.isArray(raw)) {
          for (const slot of ["weapon", "armor", "gadget", "vehicle", "melee", "primary", "secondary"]) {if (typeof raw[slot] === "string" && raw[slot].length <= 80) out[slot] = raw[slot];}
        }
        return out;
      };
      const safeLook = (raw) => {
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
        const out = {};
        for (const [k, v] of Object.entries(raw).slice(0, 24)) {
          if (typeof v === "string") out[String(k).slice(0, 24)] = v.slice(0, 40); else if (typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v))) out[String(k).slice(0, 24)] = v;
        }
        return out;
      };
      const cleanLook = safeLook(crew.look);
      const cleanCrew = stripUndef({
        id: String(crew.id).slice(0, 80),
        name: String(crew.name).slice(0, 40),
        arch: String(crew.arch || "enforcer").slice(0, 24),
        lvl: Math.max(1, Math.min(1000, Math.floor(Number(crew.lvl) || 1))),
        stats: safeStats(crew.stats),
        base_stats: safeStats(crew.base_stats),
        traits: Array.isArray(crew.traits) ? crew.traits.slice(0, 10).map((t) => String(t).slice(0, 40)) : [],
        strength: String(crew.strength || "Tenacious").slice(0, 40),
        flaw: String(crew.flaw || "Greedy").slice(0, 40),
        gender: String(crew.gender || crew.look?.gender || "Mercenary").slice(0, 24),
        morale: Math.max(0, Math.min(100, Math.floor(Number(crew.morale ?? 95)))),
        owner_name: ownerName,
        ...(cleanLook !== undefined ? { look: cleanLook } : {}),
        ...(Number.isFinite(Number(crew.daily_rate)) ? { daily_rate: Math.max(0, Math.min(10_000_000, Math.floor(Number(crew.daily_rate)))) } : {}),
        ...(Number.isFinite(Number(crew.xp)) ? { xp: Math.max(0, Math.min(100_000_000, Math.floor(Number(crew.xp)))) } : {}),
        ...(crew.front_trait ? { front_trait: String(crew.front_trait).slice(0, 40) } : {}),
        ...(crew.rarity ? { rarity: String(crew.rarity).slice(0, 20) } : {}),
        ...(crew.loadout && typeof crew.loadout === "object" && !Array.isArray(crew.loadout) ? { loadout: safeLoadout(crew.loadout) } : {}),
        ...(Array.isArray(crew.initial_gear)
          ? {
              initial_gear: crew.initial_gear .slice(0, 10) .filter((g) => g && typeof g === "object" && g.uid && g.id)
                .map((g) => stripUndef({
                  uid: String(g.uid).slice(0, 60),
                  id: String(g.id).slice(0, 60),
                  lvl: Number.isFinite(Number(g.lvl)) ? Math.max(0, Math.min(100, Math.floor(Number(g.lvl)))) : 0,
                  source: g.source ? String(g.source).slice(0, 40) : undefined,
                  tier2: g.tier2 ? String(g.tier2).slice(0, 40) : undefined,
                })),
            }
          : {}),
      });
      const listingData = {id: listingId, ownerId: req.uid, ownerName, crew: cleanCrew, price, hours, status: "available", createdAt: tNow,};
      const marketBucket = getMarketBucket(req.marketCol);
      const txRes = await storage.tx(async (t) => {
        const current = await t.get(req.marketCol, listingId);
        if (current && current.ownerId !== req.uid) {return { error: "Listing ID belongs to another boss", code: 403 };}
        if (current && current.status === "rented" && Number(current.expiresAt || 0) > tNow) {return { error: "Crew member is currently rented out", code: 409 };}
        if (!current || current.status === "cancelled") {
          const st = (await t.get(req.stateCol, req.uid)) || {};
          const activeIds = Array.isArray(st.activeMarketListings) ? st.activeMarketListings.filter((lid) => typeof lid === "string" && lid !== listingId) : [];
          if (activeIds.length >= MAX_MARKET_LISTINGS_PER_OWNER) {
            return { error: `Maximum ${MAX_MARKET_LISTINGS_PER_OWNER} active mercenary listings allowed`, code: 400 };
          }
          await t.set(req.stateCol, req.uid, { activeMarketListings: [...activeIds, listingId] }, { merge: true });
        }
        await t.set(req.marketCol, listingId, listingData);
        return { ok: true };
      });
      if (txRes?.error) return res.status(txRes.code || 400).json({ error: txRes.error });
      if (marketBucket.loadedAt > 0) {
        marketBucket.byId.set(listingId, listingData);
        if (marketBucket.byId.size > 200) {const oldestKey = marketBucket.byId.keys().next().value; if (oldestKey && oldestKey !== listingId) marketBucket.byId.delete(oldestKey);}
      }
      emitEvent("market", { action: "publish", listingId, listing: listingData }, null, !!req.isDev);
      res.json({ ok: true, listingId, listing: listingData });
    } catch (e) {
      if (e?.code === "QUOTA") return res.status(503).json({ error: "Market paused for today (database free limit)." });
      console.error("[market:publish]", e?.message || e);
      res.status(500).json({ error: "Could not publish listing to market" });
    }
  });
  r.post("/market/cancel", async (req, res) => {
    const id = String(req.body?.listingId || "");
    if (!isValidDocId(id)) return res.status(400).json({ error: "Invalid listing" });
    try {
      const tNow = now();
      const marketBucket = getMarketBucket(req.marketCol);
      const out = await storage.tx(async (t) => {
        const existing = await t.get(req.marketCol, id);
        if (!existing || existing.status === "cancelled") return { ok: true };
        if (existing.ownerId !== req.uid) return { error: "Not your listing", code: 403 };
        if (existing.status === "rented" && Number(existing.expiresAt || 0) > tNow) {return { error: "Cannot cancel while hired on an active contract", code: 409 };}
        await t.set(req.marketCol, id, { ...existing, status: "cancelled", cancelledAt: tNow });
        const st = (await t.get(req.stateCol, req.uid)) || {};
        if (Array.isArray(st.activeMarketListings)) {
          await t.set(req.stateCol, req.uid, { activeMarketListings: st.activeMarketListings.filter((lid) => lid !== id) }, { merge: true });
        }
        return { ok: true };
      });
      if (out?.error) return res.status(out.code || 400).json({ error: out.error });
      marketBucket.byId.delete(id);
      emitEvent("market", { action: "cancel", listingId: id }, null, !!req.isDev);
      res.json({ ok: true });
    } catch (e) {
      if (e?.code === "QUOTA") return res.status(503).json({ error: "Market paused for today (database free limit)." });
      console.error("[market:cancel]", e?.message || e);
      res.status(500).json({ error: "Could not cancel listing" });
    }
  });
  r.get("/chats", async (req, res) => {
    try {const chatBucket = await ensureChatsLoaded(req.chatCol); res.set("Cache-Control", "no-store").json({ ok: true, messages: chatBucket.messages });} catch (e) {console.error("[chats:get]", e?.message || e); res.status(500).json({ error: "Could not load street wire" });}
  });
  r.post("/chats", async (req, res) => {
    const rawText = String(req.body?.text || "").trim().slice(0, 300);
    if (!rawText) return res.status(400).json({ error: "Message cannot be empty" });
    const type = req.body?.type === "crew_request" ? "crew_request" : "chat";
    const senderName = String(req.body?.senderName || "Accra Boss").slice(0, 40);
    const senderDistrict = String(req.body?.senderDistrict || "Dockside").slice(0, 30);
    const senderLevel = Math.max(1, Math.min(1000, Math.floor(Number(req.body?.senderLevel) || 1)));
    const roleRequested = type === "crew_request" && req.body?.roleRequested ? String(req.body.roleRequested).slice(0, 30) : undefined;
    const tNow = now();
    const chatId = `msg_${tNow}_${crypto.randomBytes(3).toString("hex")}`;
    const payload = stripUndef({id: chatId, senderId: req.uid, senderName, senderDistrict, senderLevel, text: rawText, type, roleRequested, createdAt: tNow,});
    try {
      const chatBucket = getChatBucket(req.chatCol);
      await storage.add(req.chatCol, chatId, payload);
      if (chatBucket.loadedAt > 0) {chatBucket.messages = [...chatBucket.messages.slice(-39), payload];}
      emitEvent("chat", { message: payload }, null, !!req.isDev);
      res.json({ ok: true, message: payload });
    } catch (e) {
      if (e?.code === "QUOTA") return res.status(503).json({ error: "Street wire paused for today (database free limit)." });
      console.error("[chats:post]", e?.message || e);
      res.status(500).json({ error: "Could not send message" });
    }
  });
  r.post("/save", async (req, res) => {
    const raw = req.body?.save;
    const text = typeof raw === "string" ? raw : JSON.stringify(raw ?? null);
    if (!text || text === "null") return res.status(400).json({ error: "Missing save" });
    if (text.length > MAX_SAVE_BYTES) return res.status(413).json({ error: "Save is too large" });
    let incoming; try { incoming = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { return res.status(400).json({ error: "Bad save" }); }
    try {
      const tNow = now();
      const cachedProf = savedProfiles.get(`${req.profileCol}:${req.uid}`) || profileCaches.get(req.profileCol)?.byId.get(req.uid) || null;
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid);
        const prof = cachedProf || (await t.get(req.profileCol, req.uid));
        const g = guardSave(engine, incoming, st, tNow, req.uid);
        const profChanged = profileChanged(prof, g.profile, tNow);
        await t.set(req.col, req.uid, { uid: req.uid, email: "", displayName: g.profile.displayName, gameSave: JSON.stringify(g.save), lastActive: tNow, updatedAt: new Date(tNow).toISOString(), guest: !!req.isGuest }, { merge: true });
        await t.set(req.stateCol, req.uid, g.state);
        if (profChanged) await t.set(req.profileCol, req.uid, g.profile);
        return { ...g, profChanged };
      });
      onlinePresence.set(req.uid, tNow);
      upsertCachedProfile(req.profileCol, req.uid, out.profile);
      if (out.profChanged) emitProfileUpdateThrottled(req.uid, !!req.isDev);
      res.json({ ok: true, adjusted: out.adjusted, notes: out.notes, verified: { power: out.state.verifiedPower, defence: out.state.verifiedDefence }, ...(out.adjusted ? { save: out.save } : {}) });
    } catch (e) {
      if (e?.code === 400) return res.status(400).json({ error: e.message });
      if (e?.code === "QUOTA") return res.status(503).json({ error: "Cloud saves are paused for today (database free limit). Your game keeps saving on this device." });
      console.error("[save]", e?.message || e); res.status(500).json({ error: "Could not save right now" });
    }
  });
  r.post("/ranked/clash", async (req, res) => {
    const rivalName = String(req.body?.rivalName || "Rival Syndicate").slice(0, 48);
    const asked = Math.max(0, Math.floor(Number(req.body?.rivalPower) || 0));
    try {
      const tNow = now();
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid);
        if (!st?.verifiedPower) return { error: "Save your game online first", code: 400 };
        if (Number(st.rankedNextAt || 0) > tNow) return { error: `Crew regrouping for ranked clash (${Math.ceil((st.rankedNextAt - tNow) / 1000)}s left)`, code: 429 };
        const myPow = Math.max(10, Math.floor(st.verifiedPower));
        const rivalPower = Math.max(10, Math.floor(Math.max(myPow * (0.95 + random() * 0.2), Math.min(myPow * 1.15, asked))));
        const won = myPow * (0.88 + random() * 0.28) >= rivalPower * (0.88 + random() * 0.24);
        await t.set(req.stateCol, req.uid, { rankedNextAt: tNow + RANKED_COOLDOWN_MS, seasonAllowance: Number(st.seasonAllowance || 0) + (won ? RANKED_MAX_AWARD : 0), rankedWins: Number(st.rankedWins || 0) + (won ? 1 : 0), rankedLosses: Number(st.rankedLosses || 0) + (won ? 0 : 1) }, { merge: true });
        return { won, my_power: myPow, rival_power: rivalPower, rival_name: rivalName, at: tNow };
      });
      if (out.error) return res.status(out.code).json({ error: out.error });
      res.json(out);
    } catch (e) { console.error("[ranked]", e?.message || e); res.status(500).json({ error: "Ranked clash failed on the server" }); }
  });
  r.post("/rent/claim", async (req, res) => {
    try {
      const out = await storage.tx(async (t) => {
        const me = await t.get(req.col, req.uid);
        const amount = Math.max(0, Math.min(engine.MAX_RENT_CLAIM, Math.floor(Number(me?.pendingRentEarnings) || 0)));
        if (amount > 0) await t.set(req.col, req.uid, { pendingRentEarnings: 0, lastRentNotice: null }, { merge: true });
        return { amount, notice: amount > 0 ? me?.lastRentNotice || null : null };
      });
      res.json(out);
    } catch (e) { res.status(500).json({ error: "Could not claim rent right now" }); }
  });
  r.post("/market/rent", async (req, res) => {
    const id = String(req.body?.listingId || "");
    const renterName = String(req.body?.renterName || "Rival Syndicate").slice(0, 40);
    if (!isValidDocId(id)) return res.status(400).json({ error: "Invalid listing" });
    try {
      const marketBucket = getMarketBucket(req.marketCol);
      const out = await storage.tx(async (t) => {
        const l = await t.get(req.marketCol, id);
        if (!l || l.status === "cancelled") return { error: "That listing is gone", code: 404 };
        if (l.ownerId === req.uid) return { error: "You can't rent your own crew", code: 400 };
        const tNow = now();
        if (l.status === "rented" && Number(l.expiresAt || 0) > tNow) return { error: "This crew member is already on a contract until it ends", code: 409 };
        const me = await t.get(req.col, req.uid);
        const myState = (await t.get(req.stateCol, req.uid)) || {};
        const owner = l.ownerId ? await t.get(req.col, l.ownerId) : null;
        const ownerState = l.ownerId ? (await t.get(req.stateCol, l.ownerId)) || {} : null;
        const price = Math.max(0, Math.min(RENT_MAX_PRICE, Math.floor(Number(l.price) || 0)));
        const hours = Math.max(1, Math.min(RENT_MAX_HOURS, Math.floor(Number(l.hours) || 1)));
        const save = parseSave(me);
        if (!save) return { error: "Save your game online first", code: 400 };
        const day = new Date(tNow).toISOString().slice(0, 10);
        if (ownerState && ownerState.rentDay === day && Number(ownerState.rentCount || 0) >= RENTS_PER_OWNER_PER_DAY) return { error: "This owner has hit today's rental limit. Try again tomorrow.", code: 429 };
        let dirty = safeBig(save.dirty), clean = safeBig(save.clean);
        if (dirty < 0n) dirty = 0n;
        if (clean < 0n) clean = 0n;
        if (dirty + clean < BigInt(price)) return { error: `Not enough cash to rent this mercenary (requires GH₵${price.toLocaleString()})`, code: 402 };
        const fromDirty = dirty >= BigInt(price) ? BigInt(price) : dirty;
        const fromClean = BigInt(price) - fromDirty;
        dirty -= fromDirty; clean -= fromClean; if (clean < 0n) clean = 0n;
        const rentalId = `rent_${id.slice(0, 40)}_${tNow}`;
        save.dirty = String(dirty); save.clean = String(clean);
        (save.server_applied ||= []).push(rentalId);
        await t.set(req.marketCol, id, { status: "rented", rentedBy: req.uid, rentedByName: renterName, rentedAt: tNow, expiresAt: tNow + hours * 3600_000, returnedAt: null }, { merge: true });
        await t.set(req.col, req.uid, { gameSave: JSON.stringify(save), updatedAt: new Date(tNow).toISOString() }, { merge: true });
        const ledger = [...(Array.isArray(myState.ledger) ? myState.ledger : []), { id: rentalId, kind: "rent", dirty: -Number(fromDirty), clean: -Number(fromClean), at: tNow }].slice(-60);
        const crewStatSum = Object.values(l.crew?.stats || {}).reduce((a, b) => a + Math.min(100, Math.max(0, Number(b) || 0)), 0);
        const rentAllowance = Math.min(600, Math.max(80, Math.floor(Number(l.crew?.lvl || 1) * 6 + crewStatSum * 3)));
        await t.set(req.stateCol, req.uid, { ledger, rentAllowance: Math.min(1200, Number(myState.rentAllowance || 0) + rentAllowance) }, { merge: true });
        if (l.ownerId && price > 0) {
          const pending = Math.min(engine.MAX_RENT_CLAIM, Math.floor(Number(owner?.pendingRentEarnings) || 0) + price);
          await t.set(req.col, l.ownerId, { pendingRentEarnings: pending, lastRentNotice: `${renterName} recruited ${String(l.crew?.name || "your crew").slice(0, 40)} for ${hours}h (+GH₵${price.toLocaleString()})` }, { merge: true });
          await t.set(req.stateCol, l.ownerId, { rentDay: day, rentCount: (ownerState?.rentDay === day ? Number(ownerState.rentCount || 0) : 0) + 1 }, { merge: true });
        }
        return { price, hours, rentalId, paidDirty: Number(fromDirty), paidClean: Number(fromClean), ownerId: l.ownerId || null, rentedAt: tNow, expiresAt: tNow + hours * 3600_000 };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error });
      const { ownerId, rentedAt, expiresAt, ...rentResult } = out;
      if (marketBucket.loadedAt > 0 && marketBucket.byId.has(id)) {
        marketBucket.byId.set(id, {...marketBucket.byId.get(id), status: "rented", rentedBy: req.uid, rentedByName: renterName, rentedAt, expiresAt, returnedAt: null,});
      }
      emitEvent("market", { action: "rent", listingId: id, ownerId, rentedBy: req.uid, rentedByName: renterName, rentedAt, expiresAt }, null, !!req.isDev);
      res.json(rentResult);
    } catch (e) { if (e?.code === "QUOTA") return res.status(503).json({ error: "The market is paused for today (database free limit)." }); console.error("[rent]", e?.message || e); res.status(500).json({ error: "Could not rent right now" }); }
  });
  r.post("/market/return", async (req, res) => {
    const id = String(req.body?.listingId || "");
    if (!isValidDocId(id)) return res.status(400).json({ error: "Invalid listing" });
    try {
      const marketBucket = getMarketBucket(req.marketCol);
      const out = await storage.tx(async (t) => {
        const l = await t.get(req.marketCol, id);
        if (!l) return { ok: true };
        if (l.status === "cancelled") return { error: "Listing was cancelled", code: 409 };
        if (l.status !== "rented") return { ok: true, reopened: false };
        const tNow = now();
        const expired = Number(l.expiresAt || 0) <= tNow;
        if (expired) { await t.set(req.marketCol, id, { status: "available", rentedBy: null, rentedByName: null, rentedAt: null, expiresAt: null, returnedAt: null }, { merge: true }); return { ok: true, reopened: true }; }
        if (l.rentedBy !== req.uid && l.ownerId !== req.uid) return { error: "Not your rental", code: 403 };
        if (l.rentedBy === req.uid && !l.returnedAt) await t.set(req.marketCol, id, { returnedAt: tNow }, { merge: true });
        return { ok: true, reopened: false, availableAt: Number(l.expiresAt) };
      });
      if (out.error) return res.status(out.code).json({ error: out.error });
      if (out.reopened && marketBucket.loadedAt > 0 && marketBucket.byId.has(id)) {
        marketBucket.byId.set(id, {...marketBucket.byId.get(id), status: "available", rentedBy: undefined, rentedByName: undefined, rentedAt: undefined, expiresAt: undefined, returnedAt: undefined,});
      }
      emitEvent("market", { action: "return", listingId: id, reopened: !!out.reopened }, null, !!req.isDev);
      res.json(out);
    } catch { res.status(500).json({ error: "Could not return right now" }); }
  });
  r.post("/raid/seen", async (req, res) => {
    const id = String(req.body?.id || "");
    if (!isValidDocId(id)) return res.status(400).json({ error: "Invalid raid" });
    try {
      await storage.tx(async (t) => {
        const me = await t.get(req.col, req.uid);
        if (me?.lastRaid?.id === id && !me.lastRaid.seen) await t.set(req.col, req.uid, { lastRaid: { ...me.lastRaid, seen: true } }, { merge: true });
      });
      res.json({ ok: true });
    } catch { res.status(500).json({ error: "Could not update" }); }
  });
  r.post("/pvp/raid", async (req, res) => {
    const targetUid = String(req.body?.targetUid || "");
    const attackerName = String(req.body?.attackerName || "Rival Boss").slice(0, 40);
    if (!isValidDocId(targetUid) || targetUid === req.uid) return res.status(400).json({ error: "Pick another boss to raid" });
    try {
      const out = await storage.tx(async (t) => {
        const attState = await t.get(req.stateCol, req.uid);
        if (!attState?.verifiedPower) return { error: "Save your game online first", code: 400 };
        const tNow = now();
        if (Number(attState.pvpUntil || 0) > tNow) return { error: "Raid cooldown still running", code: 429 };
        const attackPower = Math.max(10, Number(attState.verifiedPower));
        const isSimTarget = targetUid.startsWith("sim_pvp_") && typeof engine.buildSimPvpTarget === "function";
        const simTarget = isSimTarget ? engine.buildSimPvpTarget(targetUid, tNow) : null;
        if (isSimTarget) {
          if (!simTarget) return { error: "That boss is gone", code: 404 };
          const raidedSims = attState.raidedSims && typeof attState.raidedSims === "object" ? { ...attState.raidedSims } : {};
          if (Number(raidedSims[targetUid] || 0) > tNow) return { error: "That boss has an active defence shield", code: 409 };
          const defence = Math.max(10, Number(simTarget.defence || 50));
          if (defence < attackPower * 0.5 || defence > attackPower * 2.5) return { error: "PvP is only against bosses your size", code: 400 };
          const dirty = Math.max(0, Number(simTarget.dirtyCash || 0));
          const vault = Math.max(5000, Number(simTarget.vaultCap || 5000));
          const unprotected = Math.max(0, dirty - vault);
          const vaultProtected = Math.min(dirty, vault);
          const attackRoll = attackPower * (0.8 + random() * 0.4);
          const defenseRoll = defence * (0.85 + random() * 0.35);
          const won = attackRoll >= defenseRoll;
          let loot = 0;
          const raidId = `raid_${tNow}_${req.uid.slice(0, 6)}_${crypto.randomBytes(3).toString("hex")}`;
          const shield = tNow + SHIELD_MS;
          if (won) {
            if (unprotected > 0) loot = Math.min(unprotected, engine.PVP_LOOT_CAP, Math.max(1, Math.floor(unprotected * (0.2 + random() * 0.1))));
            raidedSims[targetUid] = shield;
            for (const k of Object.keys(raidedSims)) {if (Number(raidedSims[k] || 0) <= tNow) delete raidedSims[k];}
          }
          await t.set(req.stateCol, req.uid, { pvpUntil: tNow + PVP_COOLDOWN_MS, raidedSims }, { merge: true });
          await t.set(req.col === "users" ? "raids" : "dev_raids", raidId, {
            id: raidId,
            attackerId: req.uid,
            attackerName,
            defenderId: targetUid,
            defenderName: simTarget.name.slice(0, 40),
            won,
            loot,
            vaultProtected,
            attackPower: Math.round(attackRoll),
            defensePower: Math.round(defenseRoll),
            createdAt: tNow,
            guest: !!req.isGuest,
            simulated: true,
          });
          const message = won
            ? loot > 0
              ? `Victory! Breached ${simTarget.name} and stole GH₵${loot.toLocaleString()} unprotected dirty cash (Vault held GH₵${vaultProtected.toLocaleString()}).`
              : `You broke into ${simTarget.name}, but all GH₵${vaultProtected.toLocaleString()} was locked in their Vault.`
            : `Repelled! ${simTarget.name}'s enforcers drove your crew back.`;
          return { won, loot, vaultProtected, message, cooldownUntil: tNow + PVP_COOLDOWN_MS, shieldUntil: won ? shield : 0, raidId, simulated: true };
        }
        const def = await t.get(req.col, targetUid);
        const defState = (await t.get(req.stateCol, targetUid)) || {};
        if (!def) return { error: "That boss is gone", code: 404 };
        const defSave = parseSave(def);
        if (toMs(def.shieldUntil) > tNow || toMs(defSave?.shield_until) > tNow) return { error: "That boss has an active defence shield", code: 409 };
        const rawDef = defSave ? engine.calcDefence(defSave) : Number(def.defence || 50);
        const defence = Math.max(10, Number(defState.verifiedDefence) || Math.min(rawDef, 1500));
        if (defence < attackPower * 0.5 || defence > attackPower * 2.5) return { error: "PvP is only against bosses your size", code: 400 };
        const dirtyNum = Number(safeBig(defSave?.dirty));
        const dirty = Number.isFinite(dirtyNum) ? Math.max(0, dirtyNum) : 0;
        const vault = Math.max(5000, defSave ? engine.vaultCap(defSave) : 5000);
        const unprotected = Math.max(0, dirty - vault);
        const vaultProtected = Math.min(dirty, vault);
        const attackRoll = attackPower * (0.8 + random() * 0.4);
        const defenseRoll = defence * (0.85 + random() * 0.35);
        const won = attackRoll >= defenseRoll;
        let loot = 0;
        const raidId = `raid_${tNow}_${req.uid.slice(0, 6)}_${crypto.randomBytes(3).toString("hex")}`;
        if (won) {
          if (unprotected > 0) loot = Math.min(unprotected, engine.PVP_LOOT_CAP, Math.max(1, Math.floor(unprotected * (0.2 + random() * 0.1))));
          const newDirty = Math.max(0, dirty - loot);
          const shield = tNow + SHIELD_MS;
          const patch = {
            shieldUntil: shield, updatedAt: new Date(tNow).toISOString(),
            lastRaid: {
              id: raidId,
              attackerId: req.uid,
              attackerName,
              loot,
              vaultProtected,
              attackPower: Math.round(attackRoll),
              defensePower: Math.round(defenseRoll),
              previousDirty: String(dirty),
              newDirty: String(newDirty),
              timestamp: tNow,
              seen: false,
            },
            lastRaidNotification: loot > 0 ? `Raided by ${attackerName}! -GH₵${loot.toLocaleString()} unprotected dirty cash (Vault protected GH₵${vaultProtected.toLocaleString()}).` : `Raided by ${attackerName}! Your Vault protected all GH₵${vaultProtected.toLocaleString()}.`,
          };
          if (defSave) {
            defSave.dirty = String(newDirty); defSave.shield_until = Math.floor(shield / 1000);
            if (loot > 0) (defSave.server_applied ||= []).push(raidId);
            defSave.last_raid_alert = {id: raidId, attackerName, loot, vaultProtected, attackPower: Math.round(attackRoll), defensePower: Math.round(defenseRoll), timestamp: tNow, won: false, seen: false, kind: "pvp",};
            (defSave.raid_log ||= []).unshift({ t: Math.floor(tNow / 1000), rival: `${attackerName} (Player Raid)`, defence: Math.round(defence), attack: Math.round(attackPower), won: false, amount: String(loot) });
            (defSave.log ||= []).unshift({ t: Math.floor(tNow / 1000), msg: patch.lastRaidNotification, kind: "bad" });
            patch.gameSave = JSON.stringify(defSave);
          }
          await t.set(req.col, targetUid, patch, { merge: true });
          if (loot > 0) await t.set(req.stateCol, targetUid, { ledger: [...(Array.isArray(defState.ledger) ? defState.ledger : []), { id: raidId, kind: "pvp", dirty: -loot, at: tNow }].slice(-60) }, { merge: true });
          await t.set(req.profileCol, targetUid, { dirty: String(newDirty), shieldUntil: shield }, { merge: true });
        }
        await t.set(req.stateCol, req.uid, { pvpUntil: tNow + PVP_COOLDOWN_MS }, { merge: true });
        await t.set(req.col === "users" ? "raids" : "dev_raids", raidId, { id: raidId, attackerId: req.uid, attackerName, defenderId: targetUid, defenderName: String(def.displayName || defSave?.name || "Boss").slice(0, 40), won, loot, vaultProtected, attackPower: Math.round(attackRoll), defensePower: Math.round(defenseRoll), createdAt: tNow, guest: !!req.isGuest });
        const message = won
          ? loot > 0 ? `Victory! You stole GH₵${loot.toLocaleString()} unprotected dirty cash. (2h raid cooldown)` : `You broke in, but all GH₵${vaultProtected.toLocaleString()} was locked in their Vault. (2h raid cooldown)`
          : `Repelled! Their enforcers drove your crew back. (2h raid cooldown)`;
        return { won, loot, vaultProtected, message, cooldownUntil: tNow + PVP_COOLDOWN_MS, raidId, defenderDirty: won ? String(Math.max(0, dirty - loot)) : undefined, defenderShield: won ? tNow + SHIELD_MS : undefined };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error });
      const { defenderDirty, defenderShield, ...raidResponse } = out;
      if (out.won && !out.simulated) {
        upsertCachedProfile(req.profileCol, targetUid, { dirty: defenderDirty, shieldUntil: defenderShield });
        emitEvent("raid", { raidId: out.raidId, targetUid }, targetUid, !!req.isDev);
        emitProfileUpdateThrottled(targetUid, !!req.isDev);
      }
      res.json(raidResponse);
    } catch (e) { if (e?.code === "QUOTA") return res.status(503).json({ error: "PvP is paused for today (database free limit)." }); console.error("[pvp]", e?.message || e); res.status(500).json({ error: "Raid failed on the server" }); }
  });
  r.get("/gauntlet/status", async (req, res) => {
    try {
      const st = await storage.get(req.stateCol, req.uid) || {};
      res.json({
        ok: true,
        activeGauntletRun: st.activeGauntletRun || null,
        gauntletHistory: st.gauntletHistory || [],
        lastDailyGauntletSeed: st.lastDailyGauntletSeed || null,
        underworldRep: Number(st.underworldRep || 0),
        gauntletCooldownUntil: Number(st.gauntletCooldownUntil || 0),
      });
    } catch (e) {res.status(500).json({ error: "Could not load gauntlet status" });}
  });
  r.post("/gauntlet/start", async (req, res) => {
    const rawSquad = Array.isArray(req.body?.squad) ? req.body.squad.slice(0, 3).map((id) => String(id).slice(0, 80)) : [];
    const rawMembers = Array.isArray(req.body?.squadMembers) ? req.body.squadMembers.slice(0, 3) : [];
    const weaponId = typeof req.body?.weapon === "string" && GAUNTLET_WEAPONS.some((w) => w.id === req.body.weapon) ? req.body.weapon : "gold_ak";
    const isDaily = !!req.body?.isDaily;
    try {
      const tNow = now();
      const todaySeed = getDailySeed();
      const out = await storage.tx(async (t) => {
        const me = await t.get(req.col, req.uid);
        const st = await t.get(req.stateCol, req.uid) || {};
        if (st.activeGauntletRun && !st.activeGauntletRun.completed) {return {error: "You already have an active Midnight Gauntlet run in progress.", activeGauntletRun: st.activeGauntletRun, code: 400,};}
        const cooldownUntil = Number(st.gauntletCooldownUntil || 0);
        if (cooldownUntil > tNow) {return {error: "Midnight Gauntlet is on an 8-hour cooldown. Recover and try again later.", gauntletCooldownUntil: cooldownUntil, code: 400,};}
        if (isDaily && st.lastDailyGauntletSeed === todaySeed) {return { error: "Daily Free Gauntlet already played today. Unlocks tomorrow!", code: 400 };}
        const save = parseSave(me);
        if (!save) return { error: "Save your game online first", code: 400 };
        const dirty = safeBig(save.dirty);
        const isFirstFree = !st.gauntletHistory || st.gauntletHistory.length === 0;
        const entryFee = isDaily || isFirstFree ? 0n : 25_000n;
        if (dirty < entryFee && !isDaily && !isFirstFree) {return { error: `Need GH₵25,000 dirty cash entry fee for Midnight Gauntlet.`, code: 400 };}
        const savedCrew = Array.isArray(save.crew) ? save.crew : [];
        const requestedIds = rawSquad.length > 0 ? rawSquad : rawMembers.map((m) => String(m?.id || "").slice(0, 80)).filter(Boolean);
        const squadMembers = requestedIds.slice(0, 3).map((cid, idx) => {
          const real = savedCrew.find((c) => c && c.id === cid);
          if (real) {
            const statSum = Object.values(real.stats || {}).reduce((a, b) => a + Math.max(0, Math.min(200, Number(b) || 0)), 0);
            const verifiedPow = Math.max(24, Math.min(180, Math.floor(statSum * 0.6 + (Number(real.lvl) || 1) * 2)));
            return {
              id: String(real.id).slice(0, 80),
              name: String(real.name || "Operative").slice(0, 40),
              arch: String(real.arch || "enforcer").slice(0, 24),
              lvl: Math.max(1, Math.min(100, Math.floor(Number(real.lvl) || 1))),
              power: verifiedPow,
            };
          }
          const m = rawMembers[idx] || {};
          return {
            id: cid || `op_${idx}`,
            name: String(m?.name || "Operative").slice(0, 40),
            arch: String(m?.arch || "enforcer").slice(0, 24),
            lvl: Math.max(1, Math.min(20, Math.floor(Number(m?.lvl) || 1))),
            power: Math.max(24, Math.min(100, Math.floor(Number(m?.power) || 28))),
          };
        });
        const rep = Number(st.underworldRep || 0);
        const bonusHp = Math.min(50, Math.floor(rep / 50) * 10);
        const runSeed = isDaily ? todaySeed : `run_${tNow}_${crypto.randomBytes(4).toString("hex")}`;
        const mapActs = generateGauntletMap(runSeed);
        const newDirty = dirty - entryFee;
        save.dirty = String(newDirty);
        const txId = entryFee > 0n ? `g_fee_${tNow}_${crypto.randomBytes(3).toString("hex")}` : null;
        if (txId) (save.server_applied ||= []).push(txId);
        const activeGauntletRun = {
          runSeed,
          isDaily,
          startTime: tNow,
          squad: requestedIds.slice(0, 3),
          squadMembers,
          weapon: weaponId,
          hp: 100 + bonusHp,
          maxHp: 100 + bonusHp,
          act: 1,
          currentNodeId: mapActs[0].nodes[0].id,
          maps: mapActs,
          relics: [],
          lootedCash: 0,
          wildcardBadge: null,
          completed: false,
          won: false,
        };
        const statePatch = { activeGauntletRun };
        if (isDaily) statePatch.lastDailyGauntletSeed = todaySeed;
        if (txId) {statePatch.ledger = [...(Array.isArray(st.ledger) ? st.ledger : []), { id: txId, kind: "gauntlet_fee", dirty: -Number(entryFee), at: tNow }].slice(-60);}
        await t.set(req.col, req.uid, { gameSave: JSON.stringify(save), dirty: String(newDirty) }, { merge: true });
        await t.set(req.stateCol, req.uid, statePatch, { merge: true });
        return {ok: true, activeGauntletRun, lastDailyGauntletSeed: statePatch.lastDailyGauntletSeed || st.lastDailyGauntletSeed || null, underworldRep: rep,};
      });
      if (out.error) {return res.status(out.code).json({error: out.error, activeGauntletRun: out.activeGauntletRun, gauntletCooldownUntil: out.gauntletCooldownUntil,});}
      res.json(out);
    } catch (e) {console.error("[gauntlet:start]", e); res.status(500).json({ error: "Could not start gauntlet run" });}
  });
  r.post("/gauntlet/node/:nodeId/resolve", async (req, res) => {
    const nodeId = String(req.params?.nodeId || "");
    if (!isValidDocId(nodeId)) return res.status(400).json({ error: "Invalid node" });
    const choice = typeof req.body?.choice === "string" ? req.body.choice.slice(0, 40) : "engage";
    try {
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid) || {};
        const run = st.activeGauntletRun;
        if (!run || run.completed) return { error: "No active gauntlet run", code: 400 };
        if (nodeId !== run.currentNodeId) return { error: "Must resolve the current station in order", code: 400 };
        const actObj = Array.isArray(run.maps) ? run.maps[Number(run.act || 1) - 1] : null;
        const targetNode = actObj?.nodes?.find((x) => x.id === nodeId) || null;
        if (!targetNode || targetNode.resolved) return { error: "Invalid or already resolved node", code: 400 };
        const rng = createSeededRng(`${run.runSeed}_${nodeId}`);
        const weaponObj = GAUNTLET_WEAPONS.find((w) => w.id === run.weapon) || GAUNTLET_WEAPONS[0];
        const members = Array.isArray(run.squadMembers) ? run.squadMembers : [];
        const crewPowerSum = members.length > 0 ? members.reduce((sum, m) => sum + Math.max(24, Number(m.power || 28) + Number(m.lvl || 1) * 3), 0) : Math.max(1, (run.squad || []).length) * 28;
        const hasDriver = members.some((m) => String(m.arch || "").toLowerCase() === "driver");
        const hasInfiltrator = members.some((m) => String(m.arch || "").toLowerCase() === "infiltrator");
        const hasHacker = members.some((m) => String(m.arch || "").toLowerCase() === "hacker");
        const hasEnforcer = members.some((m) => String(m.arch || "").toLowerCase() === "enforcer");
        const relics = Array.isArray(run.relics) ? run.relics : [];
        const squadPower = 50 + crewPowerSum + (weaponObj?.power || 18) + relics.reduce((acc, r) => acc + (r.effect?.powerBonus || 0), 0);
        const evasionBonus = (weaponObj?.evasion || 0) + (hasDriver ? 0.18 : 0) + relics.reduce((acc, r) => acc + (r.effect?.evasionBonus || 0), 0);
        const lootMult = 1 + (weaponObj?.lootMult || 0) + relics.reduce((acc, r) => acc + (r.effect?.lootMult || 0), 0);
        const healOnWin = relics.reduce((acc, r) => acc + (r.effect?.healOnWin || 0), 0);
        let rep = Number(st.underworldRep || 0);
        let resultMsg = "";
        let hpDelta = 0;
        let cashGain = 0;
        let isWin = true;
        if (targetNode.type === "skirmish" || targetNode.type === "boss") {
          const enemyPower = Math.round(targetNode.act * 38 + targetNode.col * 22 + (targetNode.type === "boss" ? 72 : 0));
          const roll = squadPower * (0.85 + rng() * 0.4);
          isWin = roll >= enemyPower * (0.82 + rng() * 0.28) || rng() < evasionBonus;
          if (isWin) {
            cashGain = Math.round(targetNode.reward * lootMult);
            hpDelta = healOnWin > 0 ? healOnWin : -Math.round(5 + rng() * 10);
            if (run.hp <= 28) {
              cashGain = Math.round(cashGain * 1.45);
              run.wildcardBadge = "Last-HP Counterattack";
              resultMsg = `WILDCARD: Last-HP Counterattack! Defeated ${targetNode.title} for GH₵${cashGain.toLocaleString()}!`;
            } else {resultMsg = `Victory! Defeated ${targetNode.title}. Gained GH₵${cashGain.toLocaleString()} run loot.`;}
          } else {
            hpDelta = -Math.round(22 + rng() * 20);
            cashGain = Math.round(targetNode.reward * 0.25);
            resultMsg = `Heavy clash! Squad took damage (-${Math.abs(hpDelta)} HP) but salvaged GH₵${cashGain.toLocaleString()}.`;
          }
        } else if (targetNode.type === "event") {
          if (choice === "bypass") {
            hpDelta = hasInfiltrator ? 0 : -5;
            cashGain = hasInfiltrator ? Math.round(targetNode.reward * 0.45) : 0;
            resultMsg = hasInfiltrator ? `Infiltrator operative ghosted the checkpoint unseen (+GH₵${cashGain.toLocaleString()}, 0 HP lost)!` : `Bypassed street hustle checkpoint with minor fatigue (-5 HP).`;
          } else if (choice === "hacker") {
            if (!hasHacker) return { error: "Requires a Hacker operative in your squad", code: 400 };
            cashGain = Math.round(targetNode.reward * 1.35 * lootMult);
            hpDelta = 0;
            isWin = true;
            run.wildcardBadge = run.wildcardBadge || "Susu Jackpot Stash";
            resultMsg = `Zero-Day Siphon! Hacker operative drained rival mobile money vault for GH₵${cashGain.toLocaleString()} with zero damage!`;
          } else if (choice === "driver") {
            if (!hasDriver) return { error: "Requires a Driver operative in your squad", code: 400 };
            cashGain = Math.round(targetNode.reward * 1.28 * lootMult);
            hpDelta = 0;
            isWin = true;
            resultMsg = `Getaway Driver drifted past the roadblock with the contraband (+GH₵${cashGain.toLocaleString()}, 0 HP lost)!`;
          } else if (choice === "enforcer" && !hasEnforcer) {return { error: "Requires an Enforcer operative in your squad", code: 400 };} else {
            const success = rng() > 0.26 - evasionBonus;
            isWin = success;
            if (success) {
              const mult = choice === "enforcer" ? 1.5 : 1.2;
              cashGain = Math.round(targetNode.reward * mult * lootMult);
              hpDelta = -5;
              if (rng() > 0.72) {
                cashGain = Math.round(cashGain * 1.35);
                run.wildcardBadge = "Susu Jackpot Stash";
                resultMsg = `WILDCARD: Susu Jackpot Stash! Secured GH₵${cashGain.toLocaleString()} dirty cash!`;
              } else {resultMsg = `Successful shakedown! Secured GH₵${cashGain.toLocaleString()} dirty cash.`;}
            } else {
              hpDelta = -22;
              cashGain = Math.round(targetNode.reward * 0.25);
              run.wildcardBadge = "Double-Crossed by Informant";
              resultMsg = `WILDCARD: Double-Crossed by Informant! Ambush cost -22 HP, salvaged GH₵${cashGain.toLocaleString()}.`;
            }
          }
        } else if (targetNode.type === "safehouse") {
          if (choice === "heal") {
            hpDelta = 50;
            cashGain = 0;
            resultMsg = `Rested at Safehouse: Restored +50 Squad HP.`;
          } else if (choice === "upgrade") {
            hpDelta = 20;
            if (relics.length > 0) {
              const firstRelic = { ...relics[0] };
              firstRelic.name = `${firstRelic.name}+`;
              firstRelic.effect = {...(firstRelic.effect || {}), powerBonus: (firstRelic.effect?.powerBonus || 10) + 20, lootMult: (firstRelic.effect?.lootMult || 0.1) + 0.25,};
              relics[0] = firstRelic;
              run.relics = relics;
              resultMsg = `Upgraded Relic ${firstRelic.name} (+20 Power, +25% Loot) and restored +20 HP!`;
            } else {
              const bonusRelic = GAUNTLET_RELICS[0];
              run.relics = [bonusRelic];
              resultMsg = `Safehouse Quartermaster armed you with ${bonusRelic.name} and +20 HP!`;
            }
          } else {
            run.completed = true;
            run.won = true;
            targetNode.resolved = true;
            const finalCash = Math.max(0, Math.round(Number(run.lootedCash || 0)));
            run.lootedCash = finalCash;
            rep += 20;
            const cooldownUntil = now() + GAUNTLET_COOLDOWN_MS;
            run.cooldownUntil = cooldownUntil;
            const tNow = now();
            const me = await t.get(req.col, req.uid);
            const save = parseSave(me);
            const payoutId = finalCash > 0 ? `g_safe_${tNow}_${crypto.randomBytes(3).toString("hex")}` : null;
            if (save) {
              const dirty = safeBig(save.dirty) + BigInt(finalCash);
              save.dirty = String(dirty);
              if (payoutId) (save.server_applied ||= []).push(payoutId);
              await t.set(req.col, req.uid, { gameSave: JSON.stringify(save), dirty: String(dirty) }, { merge: true });
            }
            const ledger = payoutId ? [...(Array.isArray(st.ledger) ? st.ledger : []), { id: payoutId, kind: "gauntlet", dirty: finalCash, at: tNow }].slice(-60) : st.ledger;
            const history = [...(st.gauntletHistory || []), { runSeed: run.runSeed, won: true, loot: finalCash, at: tNow }].slice(-20);
            await t.set(req.stateCol, req.uid, { activeGauntletRun: null, gauntletHistory: history, underworldRep: rep, gauntletCooldownUntil: cooldownUntil, ...(ledger ? { ledger } : {}) }, { merge: true });
            return {
              ok: true,
              run,
              isWin: true,
              payout: finalCash,
              underworldRep: rep,
              gauntletCooldownUntil: cooldownUntil,
              resultMsg: `Safehouse Extraction! Banked GH₵${finalCash.toLocaleString()} run loot (+20 Underworld Rep).`,
            };
          }
        } else if (targetNode.type === "stash") {
          const chosenRelic = GAUNTLET_RELICS.find((rl) => rl.id === choice) || GAUNTLET_RELICS[Math.floor(rng() * GAUNTLET_RELICS.length)];
          if (chosenRelic && !relics.some((rl) => rl.id === chosenRelic.id)) {relics.push(chosenRelic); run.relics = relics;}
          cashGain = Math.round(targetNode.reward * 0.5);
          resultMsg = `Equipped Relic: ${chosenRelic.name} (+GH₵${cashGain.toLocaleString()} stash cash)!`;
        }
        targetNode.resolved = true;
        run.hp = Math.max(0, Math.min(run.maxHp, run.hp + hpDelta));
        run.lootedCash = Number(run.lootedCash || 0) + cashGain;
        if (run.hp <= 0) {
          run.completed = true;
          run.won = false;
          rep += 10;
          const cooldownUntil = now() + GAUNTLET_COOLDOWN_MS;
          run.cooldownUntil = cooldownUntil;
          resultMsg = `Squad Wiped! Gauntlet run ended. Deployed crew placed on brief recovery (+10 Underworld Rep earned).`;
          const history = [...(st.gauntletHistory || []), { runSeed: run.runSeed, won: false, loot: 0, at: now() }].slice(-20);
          await t.set(req.stateCol, req.uid, { activeGauntletRun: null, gauntletHistory: history, underworldRep: rep, gauntletCooldownUntil: cooldownUntil }, { merge: true });
          return { ok: true, run, resultMsg, isWin: false, underworldRep: rep, gauntletCooldownUntil: cooldownUntil };
        } else {
          const actNodes = actObj.nodes;
          const nextIdx = actNodes.findIndex((x) => x.id === nodeId) + 1;
          if (nextIdx < actNodes.length) {run.currentNodeId = actNodes[nextIdx].id;} else if (run.act < 3) {
            run.act += 1;
            run.currentNodeId = run.maps[run.act - 1].nodes[0].id;
            const actTitle = ACT_NAMES[run.act - 1]?.name || `Act ${run.act}`;
            resultMsg += ` Advanced to Act ${run.act}: ${actTitle}!`;
          } else {
            run.completed = true;
            run.won = true;
            const finalCash = Math.max(0, Math.round(run.lootedCash * 2));
            run.lootedCash = finalCash;
            rep += 45;
            const tNow = now();
            const cooldownUntil = tNow + GAUNTLET_COOLDOWN_MS;
            run.cooldownUntil = cooldownUntil;
            const me = await t.get(req.col, req.uid);
            const save = parseSave(me);
            const payoutId = finalCash > 0 ? `g_win_${tNow}_${crypto.randomBytes(3).toString("hex")}` : null;
            if (save) {
              const clean = safeBig(save.clean) + BigInt(finalCash);
              save.clean = String(clean);
              if (payoutId) (save.server_applied ||= []).push(payoutId);
              await t.set(req.col, req.uid, { gameSave: JSON.stringify(save), clean: String(clean) }, { merge: true });
            }
            const ledger = payoutId ? [...(Array.isArray(st.ledger) ? st.ledger : []), { id: payoutId, kind: "gauntlet", clean: finalCash, at: tNow }].slice(-60) : st.ledger;
            const history = [...(st.gauntletHistory || []), { runSeed: run.runSeed, won: true, loot: finalCash, at: tNow }].slice(-20);
            await t.set(req.stateCol, req.uid, { activeGauntletRun: null, gauntletHistory: history, underworldRep: rep, gauntletCooldownUntil: cooldownUntil, ...(ledger ? { ledger } : {}) }, { merge: true });
            resultMsg = `MIDNIGHT GAUNTLET CONQUERED! Extracted GH₵${finalCash.toLocaleString()} clean cash (+45 Underworld Rep)!`;
            return { ok: true, run, resultMsg, isWin: true, payout: finalCash, underworldRep: rep, gauntletCooldownUntil: cooldownUntil };
          }
        }
        await t.set(req.stateCol, req.uid, { activeGauntletRun: run }, { merge: true });
        return { ok: true, run, resultMsg, isWin, underworldRep: rep };
      });
      if (out.error) return res.status(out.code).json({ error: out.error });
      res.json(out);
    } catch (e) {console.error("[gauntlet:node]", e); res.status(500).json({ error: "Could not resolve gauntlet node" });}
  });
  r.post("/gauntlet/draft", async (req, res) => {
    const relicId = String(req.body?.relicId || "");
    const nodeId = String(req.body?.nodeId || "");
    if (!isValidDocId(relicId) || !isValidDocId(nodeId)) return res.status(400).json({ error: "Missing relicId or nodeId" });
    try {
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid) || {};
        const run = st.activeGauntletRun;
        if (!run || run.completed) return { error: "No active gauntlet run", code: 400 };
        if (nodeId !== run.currentNodeId) return { error: "Must draft from the current stash station", code: 400 };
        const relic = GAUNTLET_RELICS.find((rl) => rl.id === relicId);
        if (!relic) return { error: "Invalid relic", code: 400 };
        const actObj = Array.isArray(run.maps) ? run.maps[Number(run.act || 1) - 1] : null;
        const targetNode = actObj?.nodes?.find((x) => x.id === nodeId) || null;
        if (!targetNode || targetNode.resolved || targetNode.type !== "stash") {return { error: "Invalid, resolved, or non-stash node", code: 400 };}
        run.relics = Array.isArray(run.relics) ? run.relics : [];
        if (!run.relics.some((rl) => rl.id === relic.id)) {run.relics.push(relic);}
        targetNode.resolved = true;
        run.lootedCash = Number(run.lootedCash || 0) + Math.round((targetNode.reward || 0) * 0.5);
        const actNodes = actObj.nodes || [];
        const curIdx = actNodes.findIndex((x) => x.id === nodeId);
        if (curIdx >= 0 && curIdx + 1 < actNodes.length) {run.currentNodeId = actNodes[curIdx + 1].id;} else if (run.act < 3) {run.act += 1; run.currentNodeId = run.maps[run.act - 1].nodes[0].id;}
        await t.set(req.stateCol, req.uid, { activeGauntletRun: run }, { merge: true });
        return { ok: true, run };
      });
      if (out.error) return res.status(out.code).json({ error: out.error });
      res.json(out);
    } catch (e) {res.status(500).json({ error: "Could not draft relic" });}
  });
  r.post("/gauntlet/extract", async (req, res) => {
    try {
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid) || {};
        const run = st.activeGauntletRun;
        if (!run || run.completed) return { error: "No active run", code: 400 };
        const resolvedCount = (run.maps || []).reduce((sum, act) => sum + (act.nodes || []).filter((n) => n.resolved).length, 0);
        if (resolvedCount < 1) {return { error: "Resolve at least one station before extracting", code: 400 };}
        run.completed = true;
        const payout = Math.max(0, Math.round(Number(run.lootedCash || 0) * 0.75));
        const rep = Number(st.underworldRep || 0) + 10;
        const tNow = now();
        const cooldownUntil = tNow + GAUNTLET_COOLDOWN_MS;
        const me = await t.get(req.col, req.uid);
        const save = parseSave(me);
        const payoutId = payout > 0 ? `g_ext_${tNow}_${crypto.randomBytes(3).toString("hex")}` : null;
        if (save) {
          const dirty = safeBig(save.dirty) + BigInt(payout);
          save.dirty = String(dirty);
          if (payoutId) (save.server_applied ||= []).push(payoutId);
          await t.set(req.col, req.uid, { gameSave: JSON.stringify(save), dirty: String(dirty) }, { merge: true });
        }
        const ledger = payoutId ? [...(Array.isArray(st.ledger) ? st.ledger : []), { id: payoutId, kind: "gauntlet", dirty: payout, at: tNow }].slice(-60) : st.ledger;
        const history = [...(st.gauntletHistory || []), { runSeed: run.runSeed, won: true, loot: payout, at: tNow }].slice(-20);
        await t.set(req.stateCol, req.uid, { activeGauntletRun: null, gauntletHistory: history, underworldRep: rep, gauntletCooldownUntil: cooldownUntil, ...(ledger ? { ledger } : {}) }, { merge: true });
        return { ok: true, payout, won: true, underworldRep: rep, gauntletCooldownUntil: cooldownUntil };
      });
      if (out.error) return res.status(out.code).json({ error: out.error });
      res.json(out);
    } catch (e) {res.status(500).json({ error: "Could not extract" });}
  });
  const SYNDICATE_WAR_CD_MS = 10 * 60 * 1000;
  const MAX_TRADE_PENDING = 50_000_000;
  const ALLOWED_TRADE_ITEMS = new Set([
    "gold_ore", "raw_herbs", "synth_pack", "timeskip", "medkit", "tonic_vigor",
    "armor_plate", "ammo_crate", "bribe_dossier", "intel_drive",
  ]);
  const syndicateLevelFor = (treasury) => Math.max(1, Math.min(25, 1 + Math.floor(Math.sqrt(Math.max(0, Number(treasury || 0)) / 50_000))));
  r.get("/syndicates", async (req, res) => {
    try {
      const synBucket = await ensureSyndicatesLoaded(req.synCol);
      const st = await storage.get(req.stateCol, req.uid) || {};
      const list = Array.from(synBucket.byId.values())
        .filter((s) => s && !s.disbanded)
        .sort((a, b) => Number(b.warPoints || 0) - Number(a.warPoints || 0))
        .slice(0, 40);
      res.set("Cache-Control", "no-store").json({
        ok: true,
        syndicates: list,
        mySyndicateId: st.syndicateId || null,
        warCooldownUntil: Number(st.syndicateWarUntil || 0),
      });
    } catch (e) {console.error("[syndicates:list]", e?.message || e); res.status(500).json({ error: "Could not load syndicates" });}
  });
  r.post("/syndicates/create", async (req, res) => {
    const name = String(req.body?.name || "").replace(/\s+/g, " ").trim().slice(0, 32);
    const tag = String(req.body?.tag || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
    const motto = String(req.body?.motto || "Run Obuasi, own the night.").trim().slice(0, 80);
    const bossName = String(req.body?.bossName || "Obuasi Boss").trim().slice(0, 40) || "Obuasi Boss";
    if (name.length < 3) return res.status(400).json({ error: "Syndicate name must be 3-32 characters" });
    if (tag.length < 2) return res.status(400).json({ error: "Syndicate tag must be 2-5 letters/numbers" });
    try {
      const synBucket = await ensureSyndicatesLoaded(req.synCol);
      const tNow = now();
      const synId = `syn_${tNow}_${crypto.randomBytes(3).toString("hex")}`;
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid) || {};
        if (st.syndicateId) {
          const existing = await t.get(req.synCol, st.syndicateId);
          if (existing && !existing.disbanded && Array.isArray(existing.members) && existing.members.some((m) => m.uid === req.uid)) {
            return { error: "Leave your current syndicate before founding a new one", code: 400 };
          }
        }
        const doc = {
          id: synId,
          name,
          tag,
          motto,
          bossId: req.uid,
          bossName,
          treasury: 0,
          level: 1,
          warPoints: 100,
          warWins: 0,
          warLosses: 0,
          members: [{ uid: req.uid, name: bossName, role: "boss", contributed: 0, warPoints: 0, joinedAt: tNow }],
          warLog: [],
          createdAt: tNow,
          disbanded: false,
        };
        await t.set(req.synCol, synId, doc);
        await t.set(req.stateCol, req.uid, { syndicateId: synId }, { merge: true });
        return { ok: true, syndicate: doc };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error });
      synBucket.byId.set(out.syndicate.id, out.syndicate);
      emitEvent("syndicate", { action: "create", syndicate: out.syndicate }, null, !!req.isDev);
      res.json(out);
    } catch (e) {console.error("[syndicates:create]", e?.message || e); res.status(500).json({ error: "Could not create syndicate" });}
  });
  r.post("/syndicates/join", async (req, res) => {
    const syndicateId = String(req.body?.syndicateId || "");
    const memberName = String(req.body?.memberName || "Obuasi Boss").trim().slice(0, 40) || "Obuasi Boss";
    if (!isValidDocId(syndicateId)) return res.status(400).json({ error: "Invalid syndicate ID" });
    try {
      const synBucket = await ensureSyndicatesLoaded(req.synCol);
      const tNow = now();
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid) || {};
        if (st.syndicateId && st.syndicateId !== syndicateId) {
          const prev = await t.get(req.synCol, st.syndicateId);
          if (prev && !prev.disbanded && Array.isArray(prev.members) && prev.members.some((m) => m.uid === req.uid)) {
            return { error: "Leave your current syndicate first", code: 400 };
          }
        }
        const syn = await t.get(req.synCol, syndicateId);
        if (!syn || syn.disbanded) return { error: "Syndicate not found", code: 404 };
        const members = Array.isArray(syn.members) ? [...syn.members] : [];
        if (members.some((m) => m.uid === req.uid)) {
          await t.set(req.stateCol, req.uid, { syndicateId }, { merge: true });
          return { ok: true, syndicate: syn };
        }
        if (members.length >= 20) return { error: "Syndicate roster is full (20/20)", code: 400 };
        members.push({ uid: req.uid, name: memberName, role: "member", contributed: 0, warPoints: 0, joinedAt: tNow });
        const updated = { ...syn, members };
        await t.set(req.synCol, syndicateId, updated);
        await t.set(req.stateCol, req.uid, { syndicateId }, { merge: true });
        return { ok: true, syndicate: updated };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error });
      synBucket.byId.set(out.syndicate.id, out.syndicate);
      emitEvent("syndicate", { action: "update", syndicate: out.syndicate }, null, !!req.isDev);
      res.json(out);
    } catch (e) {console.error("[syndicates:join]", e?.message || e); res.status(500).json({ error: "Could not join syndicate" });}
  });
  r.post("/syndicates/leave", async (req, res) => {
    try {
      const synBucket = await ensureSyndicatesLoaded(req.synCol);
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid) || {};
        if (!st.syndicateId) return { error: "You are not in a syndicate", code: 400 };
        const syn = await t.get(req.synCol, st.syndicateId);
        await t.set(req.stateCol, req.uid, { syndicateId: null }, { merge: true });
        if (!syn || syn.disbanded) return { ok: true, disbanded: true, syndicateId: st.syndicateId };
        const remaining = (Array.isArray(syn.members) ? syn.members : []).filter((m) => m.uid !== req.uid);
        if (remaining.length === 0) {
          const closed = { ...syn, members: [], disbanded: true };
          await t.set(req.synCol, syn.id, closed);
          return { ok: true, disbanded: true, syndicateId: syn.id };
        }
        let bossId = syn.bossId;
        let bossName = syn.bossName;
        if (bossId === req.uid) {
          remaining[0] = { ...remaining[0], role: "boss" };
          bossId = remaining[0].uid;
          bossName = remaining[0].name;
        }
        const updated = { ...syn, members: remaining, bossId, bossName };
        await t.set(req.synCol, syn.id, updated);
        return { ok: true, disbanded: false, syndicate: updated };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error });
      if (out.disbanded && out.syndicateId) synBucket.byId.delete(out.syndicateId);
      else if (out.syndicate) synBucket.byId.set(out.syndicate.id, out.syndicate);
      emitEvent("syndicate", { action: out.disbanded ? "disband" : "update", syndicateId: out.syndicateId || out.syndicate?.id, syndicate: out.syndicate }, null, !!req.isDev);
      res.json(out);
    } catch (e) {console.error("[syndicates:leave]", e?.message || e); res.status(500).json({ error: "Could not leave syndicate" });}
  });
  r.post("/syndicates/donate", async (req, res) => {
    const amount = Math.max(1000, Math.min(5_000_000, Math.floor(Number(req.body?.amount) || 0)));
    const donorName = String(req.body?.donorName || "Obuasi Boss").trim().slice(0, 40) || "Obuasi Boss";
    if (!Number.isFinite(amount) || amount < 1000) return res.status(400).json({ error: "Minimum donation is GH₵1,000" });
    try {
      const synBucket = await ensureSyndicatesLoaded(req.synCol);
      const tNow = now();
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid) || {};
        if (!st.syndicateId) return { error: "Join a syndicate first", code: 400 };
        const syn = await t.get(req.synCol, st.syndicateId);
        if (!syn || syn.disbanded) return { error: "Syndicate not found", code: 404 };
        if (!Array.isArray(syn.members) || !syn.members.some((m) => m.uid === req.uid)) {
          return { error: "You are not a member of this syndicate", code: 403 };
        }
        const me = await t.get(req.col, req.uid);
        const save = parseSave(me);
        if (!save) return { error: "Save your game online first", code: 400 };
        let dirty = safeBig(save.dirty);
        if (dirty < 0n) dirty = 0n;
        if (dirty < BigInt(amount)) {
          return { error: `Not enough dirty cash to donate GH₵${amount.toLocaleString()}`, code: 402 };
        }
        dirty -= BigInt(amount);
        const donationId = `sdon_${tNow}_${crypto.randomBytes(3).toString("hex")}`;
        save.dirty = String(dirty);
        (save.server_applied ||= []).push(donationId);
        const ledger = [...(Array.isArray(st.ledger) ? st.ledger : []), { id: donationId, kind: "syndicate_donate", dirty: -amount, at: tNow }].slice(-60);
        const members = syn.members.map((m) =>
          m.uid === req.uid ? { ...m, name: donorName, contributed: Number(m.contributed || 0) + amount } : m
        );
        const treasury = Number(syn.treasury || 0) + amount;
        const level = syndicateLevelFor(treasury);
        const warBonusPts = Math.max(5, Math.min(250, Math.floor(amount / 5000)));
        const updated = {
          ...syn,
          treasury,
          level,
          warPoints: Number(syn.warPoints || 0) + warBonusPts,
          members,
          warLog: [{ id: `don_${tNow}`, t: tNow, msg: `${donorName} funded GH₵${amount.toLocaleString()} (+${warBonusPts} War Pts)` }, ...(Array.isArray(syn.warLog) ? syn.warLog : [])].slice(0, 20),
        };
        await t.set(req.col, req.uid, { gameSave: JSON.stringify(save), dirty: String(dirty), updatedAt: new Date(tNow).toISOString() }, { merge: true });
        await t.set(req.stateCol, req.uid, { ledger }, { merge: true });
        await t.set(req.synCol, syn.id, updated);
        return { ok: true, syndicate: updated, donated: amount, amount, warBonusPts, donationId };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error });
      synBucket.byId.set(out.syndicate.id, out.syndicate);
      emitEvent("syndicate", { action: "update", syndicate: out.syndicate }, null, !!req.isDev);
      res.json(out);
    } catch (e) {console.error("[syndicates:donate]", e?.message || e); res.status(500).json({ error: "Could not process donation" });}
  });
  r.post("/syndicates/war-strike", async (req, res) => {
    const targetId = String(req.body?.targetId || "");
    const attackerName = String(req.body?.attackerName || "Obuasi Boss").trim().slice(0, 40) || "Obuasi Boss";
    if (!isValidDocId(targetId)) return res.status(400).json({ error: "Invalid target syndicate" });
    try {
      const synBucket = await ensureSyndicatesLoaded(req.synCol);
      const tNow = now();
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid) || {};
        if (!st.syndicateId) return { error: "Join or found a syndicate to launch War Strikes", code: 400 };
        if (st.syndicateId === targetId) return { error: "Cannot strike your own syndicate", code: 400 };
        if (!st.verifiedPower) return { error: "Save your game online first", code: 400 };
        if (Number(st.syndicateWarUntil || 0) > tNow) {
          return { error: "War Strike on 10-minute cooldown", code: 429, warCooldownUntil: Number(st.syndicateWarUntil) };
        }
        const mySyn = await t.get(req.synCol, st.syndicateId);
        if (!mySyn || mySyn.disbanded) return { error: "Your syndicate no longer exists", code: 404 };
        if (!Array.isArray(mySyn.members) || !mySyn.members.some((m) => m.uid === req.uid)) {
          return { error: "You are not a member of this syndicate", code: 403 };
        }
        const isNpcFront = targetId === "npc_front";
        const targetSyn = isNpcFront ? null : await t.get(req.synCol, targetId);
        if (!isNpcFront && (!targetSyn || targetSyn.disbanded)) {
          return { error: "Target syndicate not found", code: 404 };
        }
        const verifiedPower = Math.max(10, Math.floor(Number(st.verifiedPower)));
        const synMult = 1 + (Number(mySyn.level || 1) - 1) * 0.06;
        const atkRoll = verifiedPower * synMult * (0.86 + random() * 0.34);
        const defBase = targetSyn
          ? Math.max(45, (Number(targetSyn.level || 1) * 42 + (targetSyn.members?.length || 1) * 18) * (0.85 + random() * 0.3))
          : Math.max(45, verifiedPower * (0.82 + random() * 0.32));
        const won = atkRoll >= defBase;
        const ptsDelta = won ? Math.max(35, Math.min(120, Math.round(45 + Number(mySyn.level || 1) * 5))) : 10;
        const dirtyBounty = won ? Math.max(12_000, Math.min(120_000, Math.round(15_000 + verifiedPower * 45 + Number(mySyn.level || 1) * 4000))) : 2500;
        const targetLabel = targetSyn?.name || "Ashanti Cartel Supply Column";
        const updatedMembers = (Array.isArray(mySyn.members) ? mySyn.members : []).map((m) =>
          m.uid === req.uid ? { ...m, name: attackerName, warPoints: Number(m.warPoints || 0) + ptsDelta } : m
        );
        const logMsg = won
          ? `${attackerName} crushed ${targetLabel} in a War Strike (+${ptsDelta} War Pts, GH₵${dirtyBounty.toLocaleString()})`
          : `${attackerName} probed ${targetLabel} defenses (+${ptsDelta} War Pts)`;
        const updatedMySyn = {
          ...mySyn,
          warPoints: Number(mySyn.warPoints || 0) + ptsDelta,
          warWins: Number(mySyn.warWins || 0) + (won ? 1 : 0),
          warLosses: Number(mySyn.warLosses || 0) + (won ? 0 : 1),
          members: updatedMembers,
          warLog: [{ id: `war_${tNow}`, t: tNow, msg: logMsg }, ...(Array.isArray(mySyn.warLog) ? mySyn.warLog : [])].slice(0, 20),
        };
        await t.set(req.synCol, mySyn.id, updatedMySyn);
        let updatedTarget = null;
        if (targetSyn && !targetSyn.disbanded) {
          const lossPts = won ? Math.min(Number(targetSyn.warPoints || 0), Math.round(ptsDelta * 0.4)) : 0;
          updatedTarget = {
            ...targetSyn,
            warPoints: Math.max(0, Number(targetSyn.warPoints || 0) - lossPts),
            warLosses: Number(targetSyn.warLosses || 0) + (won ? 1 : 0),
            warWins: Number(targetSyn.warWins || 0) + (won ? 0 : 1),
            warLog: [{ id: `wardef_${tNow}`, t: tNow, msg: `${mySyn.name} struck your turf (${won ? `-${lossPts} War Pts` : "Repelled"})` }, ...(Array.isArray(targetSyn.warLog) ? targetSyn.warLog : [])].slice(0, 20),
          };
          await t.set(req.synCol, targetSyn.id, updatedTarget);
        }
        const cooldownUntil = tNow + SYNDICATE_WAR_CD_MS;
        await t.set(req.stateCol, req.uid, { syndicateWarUntil: cooldownUntil }, { merge: true });
        return {
          ok: true,
          won,
          ptsDelta,
          points: ptsDelta,
          dirtyBounty,
          bounty: dirtyBounty,
          targetLabel,
          targetName: targetLabel,
          verifiedPower,
          syndicate: updatedMySyn,
          targetSyndicate: updatedTarget,
          warCooldownUntil: cooldownUntil,
          cooldownUntil,
        };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error, warCooldownUntil: out.warCooldownUntil });
      synBucket.byId.set(out.syndicate.id, out.syndicate);
      if (out.targetSyndicate) synBucket.byId.set(out.targetSyndicate.id, out.targetSyndicate);
      emitEvent("syndicate", { action: "war", syndicate: out.syndicate, targetSyndicate: out.targetSyndicate }, null, !!req.isDev);
      res.json(out);
    } catch (e) {console.error("[syndicates:war-strike]", e?.message || e); res.status(500).json({ error: "War strike failed" });}
  });
  r.get("/trade/offers", async (req, res) => {
    try {
      const tradeBucket = await ensureTradesLoaded(req.tradeCol);
      const st = await storage.get(req.stateCol, req.uid) || {};
      const offers = Array.from(tradeBucket.byId.values())
        .filter((o) => o && o.status === "open")
        .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
        .slice(0, 50);
      res.set("Cache-Control", "no-store").json({
        ok: true,
        offers,
        pendingTradeDirty: Number(st.pendingTradeDirty || 0),
        pendingTradeClean: Number(st.pendingTradeClean || 0),
      });
    } catch (e) {console.error("[trade:list]", e?.message || e); res.status(500).json({ error: "Could not load exchange offers" });}
  });
  r.post("/trade/post", async (req, res) => {
    const itemId = String(req.body?.itemId || "").trim();
    const itemLabel = String(req.body?.itemLabel || itemId).trim().slice(0, 48);
    const qty = Math.max(1, Math.min(999, Math.floor(Number(req.body?.qty) || 1)));
    const price = Math.max(500, Math.min(25_000_000, Math.floor(Number(req.body?.price) || 0)));
    const currency = req.body?.currency === "clean" ? "clean" : "dirty";
    const sellerName = String(req.body?.sellerName || "Obuasi Boss").trim().slice(0, 40) || "Obuasi Boss";
    if (!ALLOWED_TRADE_ITEMS.has(itemId)) return res.status(400).json({ error: "Unsupported trade item" });
    try {
      const tradeBucket = await ensureTradesLoaded(req.tradeCol);
      const tNow = now();
      const offerId = `tr_${tNow}_${crypto.randomBytes(3).toString("hex")}`;
      const out = await storage.tx(async (t) => {
        const me = await t.get(req.col, req.uid);
        const save = parseSave(me);
        if (!save) return { error: "Save your game online first", code: 400 };
        const st = (await t.get(req.stateCol, req.uid)) || {};
        const activeIds = Array.isArray(st.activeTradeOffers) ? st.activeTradeOffers.filter((oid) => typeof oid === "string" && oid !== offerId) : [];
        if (activeIds.length >= 6) return { error: "Maximum 6 active exchange listings allowed", code: 400 };
        const offer = {
          id: offerId,
          sellerId: req.uid,
          sellerName,
          itemId,
          itemLabel,
          qty,
          price,
          currency,
          status: "open",
          createdAt: tNow,
        };
        await t.set(req.tradeCol, offerId, offer);
        await t.set(req.stateCol, req.uid, { activeTradeOffers: [...activeIds, offerId] }, { merge: true });
        return { ok: true, offer };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error });
      tradeBucket.byId.set(offerId, out.offer);
      emitEvent("trade", { action: "post", offer: out.offer }, null, !!req.isDev);
      res.json(out);
    } catch (e) {console.error("[trade:post]", e?.message || e); res.status(500).json({ error: "Could not post trade offer" });}
  });
  r.post("/trade/accept", async (req, res) => {
    const offerId = String(req.body?.offerId || "");
    const buyerName = String(req.body?.buyerName || "Obuasi Boss").trim().slice(0, 40) || "Obuasi Boss";
    if (!isValidDocId(offerId)) return res.status(400).json({ error: "Invalid offer ID" });
    try {
      const tradeBucket = await ensureTradesLoaded(req.tradeCol);
      const tNow = now();
      const out = await storage.tx(async (t) => {
        const offer = await t.get(req.tradeCol, offerId);
        if (!offer || offer.status !== "open") return { error: "Offer is no longer available", code: 409 };
        if (offer.sellerId === req.uid) return { error: "You cannot buy your own listing", code: 400 };
        const price = Math.max(500, Math.min(25_000_000, Math.floor(Number(offer.price) || 0)));
        const currency = offer.currency === "clean" ? "clean" : "dirty";
        const buyerDoc = await t.get(req.col, req.uid);
        const buyerSave = parseSave(buyerDoc);
        if (!buyerSave) return { error: "Save your game online first", code: 400 };
        const buyerState = await t.get(req.stateCol, req.uid) || {};
        let bal = safeBig(buyerSave[currency]);
        if (bal < 0n) bal = 0n;
        if (bal < BigInt(price)) {
          return { error: `Not enough ${currency} cash for this trade (requires GH₵${price.toLocaleString()})`, code: 402 };
        }
        bal -= BigInt(price);
        const tradeId = `trbuy_${offerId.slice(0, 32)}_${tNow}`;
        buyerSave[currency] = String(bal);
        (buyerSave.server_applied ||= []).push(tradeId);
        const buyerLedger = [
          ...(Array.isArray(buyerState.ledger) ? buyerState.ledger : []),
          { id: tradeId, kind: "trade_buy", [currency]: -price, at: tNow },
        ].slice(-60);
        const netSeller = Math.max(1, Math.floor(price * 0.95));
        const sellerState = await t.get(req.stateCol, offer.sellerId) || {};
        const sellerActive = Array.isArray(sellerState.activeTradeOffers) ? sellerState.activeTradeOffers.filter((oid) => oid !== offerId) : undefined;
        const patch = {
          ...(currency === "clean"
            ? { pendingTradeClean: Math.min(MAX_TRADE_PENDING, Math.floor(Number(sellerState.pendingTradeClean || 0)) + netSeller) }
            : { pendingTradeDirty: Math.min(MAX_TRADE_PENDING, Math.floor(Number(sellerState.pendingTradeDirty || 0)) + netSeller) }),
          ...(sellerActive ? { activeTradeOffers: sellerActive } : {}),
        };
        await t.set(req.col, req.uid, { gameSave: JSON.stringify(buyerSave), [currency]: String(bal), updatedAt: new Date(tNow).toISOString() }, { merge: true });
        await t.set(req.stateCol, req.uid, { ledger: buyerLedger }, { merge: true });
        await t.set(req.stateCol, offer.sellerId, patch, { merge: true });
        const filled = { ...offer, status: "filled", buyerId: req.uid, buyerName, filledAt: tNow };
        await t.set(req.tradeCol, offerId, filled);
        return { ok: true, offer: filled, netSeller, tradeId };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error });
      tradeBucket.byId.delete(offerId);
      emitEvent("trade", { action: "fill", offerId }, null, !!req.isDev);
      emitEvent("trade_sold", { offerId, itemLabel: out.offer.itemLabel, qty: out.offer.qty, netSeller: out.netSeller, currency: out.offer.currency }, out.offer.sellerId, !!req.isDev);
      res.json(out);
    } catch (e) {console.error("[trade:accept]", e?.message || e); res.status(500).json({ error: "Could not complete trade" });}
  });
  r.post("/trade/cancel", async (req, res) => {
    const offerId = String(req.body?.offerId || "");
    if (!isValidDocId(offerId)) return res.status(400).json({ error: "Invalid offer ID" });
    try {
      const tradeBucket = await ensureTradesLoaded(req.tradeCol);
      const out = await storage.tx(async (t) => {
        const offer = await t.get(req.tradeCol, offerId);
        if (!offer || offer.status !== "open") return { error: "Offer not found or already closed", code: 404 };
        if (offer.sellerId !== req.uid) return { error: "Only the seller can cancel this offer", code: 403 };
        const cancelled = { ...offer, status: "cancelled", cancelledAt: now() };
        await t.set(req.tradeCol, offerId, cancelled);
        const st = (await t.get(req.stateCol, req.uid)) || {};
        if (Array.isArray(st.activeTradeOffers)) {
          await t.set(req.stateCol, req.uid, { activeTradeOffers: st.activeTradeOffers.filter((oid) => oid !== offerId) }, { merge: true });
        }
        return { ok: true, offer: cancelled };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error });
      tradeBucket.byId.delete(offerId);
      emitEvent("trade", { action: "cancel", offerId }, null, !!req.isDev);
      res.json(out);
    } catch (e) {console.error("[trade:cancel]", e?.message || e); res.status(500).json({ error: "Could not cancel offer" });}
  });
  r.post("/trade/claim", async (req, res) => {
    try {
      const out = await storage.tx(async (t) => {
        const st = await t.get(req.stateCol, req.uid) || {};
        const dirty = Math.max(0, Math.min(MAX_TRADE_PENDING, Math.floor(Number(st.pendingTradeDirty || 0))));
        const clean = Math.max(0, Math.min(MAX_TRADE_PENDING, Math.floor(Number(st.pendingTradeClean || 0))));
        if (dirty <= 0 && clean <= 0) return { ok: true, dirty: 0, clean: 0 };
        await t.set(req.stateCol, req.uid, { pendingTradeDirty: 0, pendingTradeClean: 0 }, { merge: true });
        return { ok: true, dirty, clean };
      });
      res.json(out);
    } catch (e) {console.error("[trade:claim]", e?.message || e); res.status(500).json({ error: "Could not claim trade earnings" });}
  });
  // --- V3 Async Online Endpoints (Authenticated, Validated, Rate-Limited) ---
  const UTC_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const isValidUtcDate = (str) => {
    if (!UTC_DATE_RE.test(str)) return false;
    const year = Number(str.slice(0, 4));
    if (year < 2025 || year > 2030) return false;
    const d = new Date(`${str}T00:00:00Z`);
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === str;
  };
  const V3_ONLINE_GRACE_MS = 5 * 60_000;
  const V3_PVP_LOOT_PCT = 0.15;
  const V3_PVP_LOOT_CAP = 150_000;
  const V3_COOP_BOSS_MAX_HP = 1_000_000;
  const V3_COOP_STRIKE_COOLDOWN_MS = 60_000;
  const V3_COOP_MAX_STRIKE_DMG = 25_000;
  const V3_MAX_DAILY_ENTRIES = 200;
  const V3_MAX_COOP_CONTRIBUTORS = 200;
  const v3HashSeed = (str) => {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  };
  const v3SanitizeName = (raw, fallback = "Accra Boss") =>
    String(raw || fallback).replace(/[<>"'`\r\n\t]/g, "").trim().slice(0, 36) || fallback;
  const v3IsoWeekKey = (ms) => {
    const d = new Date(ms);
    const day = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - day + 3);
    const firstThu = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
    const week = 1 + Math.round(((d.getTime() - firstThu.getTime()) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
    return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
  };

  r.post("/pvp/snapshot", async (req, res) => {
    if (!limit(`v3_pvp_snap:${req.uid}`)) return res.status(429).json({ error: "Too many snapshot syncs" });
    try {
      const tNow = now();
      const body = req.body || {};
      const reqPower = Math.max(10, Math.min(FIRST_SAVE_STAT_CAP, Math.floor(Number(body.power) || 50)));
      const reqDefence = Math.max(10, Math.min(FIRST_SAVE_STAT_CAP, Math.floor(Number(body.defence) || 50)));
      const reqVaultCap = Math.max(0, Math.min(1_000_000, Math.floor(Number(body.vaultCap) || 5000)));
      const reqDirtyCash = Math.max(0, Math.min(1_000_000, Math.floor(Number(body.dirtyCash) || 0)));
      const bossName = v3SanitizeName(body.bossName || body.name, "Accra Boss");
      const district = v3SanitizeName(body.district || "dockside", "dockside").slice(0, 24);
      const colName = req.isDev ? "dev_v3_pvp_snapshots" : "v3_pvp_snapshots";
      const snapshot = await storage.tx(async (t) => {
        const [existing, st, me] = await Promise.all([
          t.get(colName, req.uid),
          t.get(req.stateCol, req.uid),
          t.get(req.col, req.uid),
        ]);
        const save = parseSave(me);
        const power = st?.verifiedPower
          ? Math.max(10, Math.floor(Number(st.verifiedPower)))
          : reqPower;
        const defence = st?.verifiedDefence
          ? Math.max(10, Math.floor(Number(st.verifiedDefence)))
          : reqDefence;
        const vaultCap = save
          ? Math.max(5000, Math.floor(Number(engine.vaultCap(save)) || 5000))
          : reqVaultCap;
        const dirtyCash = save
          ? Math.max(0, Math.min(10_000_000_000, Number(safeBig(save.dirty))))
          : reqDirtyCash;
        const exposedPocketCash = Math.max(0, dirtyCash - vaultCap);
        const nextSnap = {
          uid: req.uid,
          bossName,
          district,
          power,
          defence,
          vaultCap,
          dirtyCash,
          exposedPocketCash,
          peaceShieldUntil: Math.max(Number(existing?.peaceShieldUntil || 0), 0),
          updatedAt: tNow,
        };
        await t.set(colName, req.uid, nextSnap, { merge: true });
        return nextSnap;
      });
      onlinePresence.set(req.uid, tNow);
      upsertCachedProfile(req.profileCol, req.uid, {
        name: bossName,
        displayName: bossName,
        district,
        power: snapshot.power,
        defence: snapshot.defence,
        vaultCap: snapshot.vaultCap,
        dirty: String(snapshot.dirtyCash),
        lastActive: tNow,
      });
      res.json({ ok: true, snapshot });
    } catch (e) {
      console.error("[v3:pvp:snapshot]", e?.message || e);
      res.status(500).json({ error: "Could not save PvP compound snapshot" });
    }
  });

  r.get("/pvp/targets", async (req, res) => {
    if (!readLimit(`v3_pvp_targets:${req.uid}`)) return res.status(429).json({ error: "Rate limited" });
    try {
      const tNow = now();
      const bucket = await ensureProfilesLoaded(req.profileCol);
      const targets = [];
      for (const prof of bucket.byId.values()) {
        if (!prof?.uid || prof.uid === req.uid) continue;
        const lastActive = Math.max(Number(prof.lastActive || 0), Number(onlinePresence.get(prof.uid) || 0));
        if (tNow - lastActive < V3_ONLINE_GRACE_MS) continue;
        const shieldUntil = Number(prof.shieldUntil || 0);
        if (shieldUntil > tNow) continue;
        const dirtyNum = Math.max(0, Number(safeBig(prof.dirty)));
        const vCap = Math.max(0, Number(prof.vaultCap || 5000));
        const exposedPocket = Math.max(0, dirtyNum - vCap);
        const estimatedLoot = Math.min(V3_PVP_LOOT_CAP, Math.floor(exposedPocket * V3_PVP_LOOT_PCT));
        targets.push({
          uid: prof.uid,
          bossName: prof.name || prof.displayName || "Accra Boss",
          district: prof.district || "dockside",
          level: Math.max(1, Number(prof.level || 1)),
          power: Math.max(10, Number(prof.power || 50)),
          defence: Math.max(10, Number(prof.defence || 50)),
          exposedPocketCash: exposedPocket,
          estimatedMaxLoot: estimatedLoot,
          lastActive,
        });
      }
      targets.sort((a, b) => b.estimatedMaxLoot - a.estimatedMaxLoot || b.defence - a.defence);
      res.json({
        ok: true,
        rules: {
          onlineGraceSec: Math.floor(V3_ONLINE_GRACE_MS / 1000),
          peaceShieldSec: Math.floor(SHIELD_MS / 1000),
          lootPct: V3_PVP_LOOT_PCT,
          lootCap: V3_PVP_LOOT_CAP,
        },
        targets: targets.slice(0, 20),
      });
    } catch (e) {
      console.error("[v3:pvp:targets]", e?.message || e);
      res.status(500).json({ error: "Could not load async PvP targets" });
    }
  });

  r.get("/daily-run/:utcDate", async (req, res) => {
    if (!readLimit(`v3_daily_get:${req.uid}`)) return res.status(429).json({ error: "Rate limited" });
    const utcDate = String(req.params?.utcDate || "").trim();
    if (!isValidUtcDate(utcDate)) return res.status(400).json({ error: "Invalid UTC date format (expected valid YYYY-MM-DD)" });
    try {
      const colName = req.isDev ? "dev_v3_daily_runs" : "v3_daily_runs";
      const doc = (await storage.get(colName, utcDate)) || { utcDate, entries: {} };
      const entriesMap = doc.entries && typeof doc.entries === "object" ? doc.entries : {};
      const leaderboard = Object.values(entriesMap)
        .filter((e) => e && typeof e === "object")
        .sort((a, b) => Number(b.score || 0) - Number(a.score || 0) || Number(a.submittedAt || 0) - Number(b.submittedAt || 0))
        .slice(0, 25);
      res.json({
        ok: true,
        utcDate,
        seed: v3HashSeed(`SYNDICATE_DAILY_${utcDate}`),
        leaderboard,
        myBest: Object.hasOwn(entriesMap, req.uid) ? entriesMap[req.uid] : null,
      });
    } catch (e) {
      console.error("[v3:daily:get]", e?.message || e);
      res.status(500).json({ error: "Could not load daily seeded run board" });
    }
  });

  r.post("/daily-run/:utcDate/submit", async (req, res) => {
    if (!limit(`v3_daily_submit:${req.uid}`)) return res.status(429).json({ error: "Too many daily score submissions" });
    const utcDate = String(req.params?.utcDate || "").trim();
    if (!isValidUtcDate(utcDate)) return res.status(400).json({ error: "Invalid UTC date format (expected valid YYYY-MM-DD)" });
    const body = req.body || {};
    const score = Math.max(0, Math.min(5_000_000, Math.floor(Number(body.score) || 0)));
    const nodesCleared = Math.max(0, Math.min(5, Math.floor(Number(body.nodesCleared) || 0)));
    if (score > 0 && nodesCleared < 1) {
      return res.status(400).json({ error: "Must clear at least one node to submit a daily score" });
    }
    const bossName = v3SanitizeName(body.bossName, "Accra Boss");
    const colName = req.isDev ? "dev_v3_daily_runs" : "v3_daily_runs";
    try {
      const tNow = now();
      const out = await storage.tx(async (t) => {
        const doc = (await t.get(colName, utcDate)) || { utcDate, entries: {} };
        const entries = { ...(doc.entries && typeof doc.entries === "object" ? doc.entries : {}) };
        const prev = Object.hasOwn(entries, req.uid) ? entries[req.uid] : null;
        const nextEntry = {
          uid: req.uid,
          bossName,
          score: prev ? Math.max(Number(prev.score || 0), score) : score,
          nodesCleared: prev ? Math.max(Number(prev.nodesCleared || 0), nodesCleared) : nodesCleared,
          submittedAt: tNow,
        };
        entries[req.uid] = nextEntry;
        const sortedAll = Object.values(entries)
          .filter((e) => e && typeof e === "object" && typeof e.uid === "string")
          .sort((a, b) => Number(b.score || 0) - Number(a.score || 0) || Number(a.submittedAt || 0) - Number(b.submittedAt || 0));
        const prunedEntries = {};
        for (const item of sortedAll.slice(0, V3_MAX_DAILY_ENTRIES)) {
          prunedEntries[item.uid] = item;
        }
        await t.set(colName, utcDate, { utcDate, seed: v3HashSeed(`SYNDICATE_DAILY_${utcDate}`), entries: prunedEntries, updatedAt: tNow });
        const leaderboard = sortedAll.slice(0, 25);
        return { ok: true, entry: nextEntry, leaderboard };
      });
      res.json(out);
    } catch (e) {
      console.error("[v3:daily:submit]", e?.message || e);
      res.status(500).json({ error: "Could not submit daily run score" });
    }
  });

  r.get("/syndicate/coop-progress", async (req, res) => {
    if (!readLimit(`v3_coop_get:${req.uid}`)) return res.status(429).json({ error: "Rate limited" });
    try {
      const tNow = now();
      const weekKey = v3IsoWeekKey(tNow);
      const colName = req.isDev ? "dev_v3_coop_boss" : "v3_coop_boss";
      const doc = (await storage.get(colName, weekKey)) || {
        weekKey,
        bossName: "Inspector-General Ironclad Convoy",
        maxHp: V3_COOP_BOSS_MAX_HP,
        currentHp: V3_COOP_BOSS_MAX_HP,
        totalDamage: 0,
        contributors: {},
        lastStrikeAt: {},
      };
      const contributors = Object.values(doc.contributors || {})
        .sort((a, b) => Number(b.damage || 0) - Number(a.damage || 0))
        .slice(0, 20);
      const lastStrikeMap = doc.lastStrikeAt && typeof doc.lastStrikeAt === "object" ? doc.lastStrikeAt : {};
      const lastStrike = Object.hasOwn(lastStrikeMap, req.uid) ? Number(lastStrikeMap[req.uid] || 0) : 0;
      const cooldownUntil = lastStrike + V3_COOP_STRIKE_COOLDOWN_MS;
      res.json({
        ok: true,
        weekKey,
        bossName: doc.bossName || "Inspector-General Ironclad Convoy",
        maxHp: Number(doc.maxHp || V3_COOP_BOSS_MAX_HP),
        currentHp: Math.max(0, Number(doc.currentHp ?? V3_COOP_BOSS_MAX_HP)),
        totalDamage: Math.max(0, Number(doc.totalDamage || 0)),
        defeated: Number(doc.currentHp ?? V3_COOP_BOSS_MAX_HP) <= 0,
        cooldownUntil: cooldownUntil > tNow ? cooldownUntil : 0,
        contributors,
      });
    } catch (e) {
      console.error("[v3:coop:get]", e?.message || e);
      res.status(500).json({ error: "Could not load syndicate co-op boss progress" });
    }
  });

  r.post("/syndicate/coop-progress", async (req, res) => {
    if (!limit(`v3_coop_strike:${req.uid}`)) return res.status(429).json({ error: "Too many strikes" });
    const body = req.body || {};
    const requestedDamage = Math.max(1, Math.min(V3_COOP_MAX_STRIKE_DMG, Math.floor(Number(body.damage) || 0)));
    const bossName = v3SanitizeName(body.bossName, "Accra Boss");
    const tNow = now();
    const weekKey = v3IsoWeekKey(tNow);
    const colName = req.isDev ? "dev_v3_coop_boss" : "v3_coop_boss";
    try {
      const out = await storage.tx(async (t) => {
        const [rawDoc, st] = await Promise.all([
          t.get(colName, weekKey),
          t.get(req.stateCol, req.uid),
        ]);
        const doc = rawDoc || {
          weekKey,
          bossName: "Inspector-General Ironclad Convoy",
          maxHp: V3_COOP_BOSS_MAX_HP,
          currentHp: V3_COOP_BOSS_MAX_HP,
          totalDamage: 0,
          contributors: {},
          lastStrikeAt: {},
        };
        const rawLastStrike = doc.lastStrikeAt && typeof doc.lastStrikeAt === "object" ? doc.lastStrikeAt : {};
        const lastAt = Object.hasOwn(rawLastStrike, req.uid) ? Number(rawLastStrike[req.uid] || 0) : 0;
        if (tNow - lastAt < V3_COOP_STRIKE_COOLDOWN_MS) {
          return { error: "Strike cooldown active — wait 60s between convoy hits", code: 429, cooldownUntil: lastAt + V3_COOP_STRIKE_COOLDOWN_MS };
        }
        const maxDamageForPlayer = st?.verifiedPower
          ? Math.max(2500, Math.min(V3_COOP_MAX_STRIKE_DMG, Math.round(Number(st.verifiedPower) * 45)))
          : V3_COOP_MAX_STRIKE_DMG;
        const damage = Math.max(1, Math.min(requestedDamage, maxDamageForPlayer));
        const curHp = Math.max(0, Number(doc.currentHp ?? V3_COOP_BOSS_MAX_HP));
        const applied = Math.min(curHp, damage);
        const nextHp = Math.max(0, curHp - applied);
        const contributors = { ...(doc.contributors || {}) };
        const prev = Object.hasOwn(contributors, req.uid) ? contributors[req.uid] : { uid: req.uid, bossName, damage: 0, strikes: 0 };
        contributors[req.uid] = {
          uid: req.uid,
          bossName,
          damage: Number(prev.damage || 0) + applied,
          strikes: Number(prev.strikes || 0) + 1,
          lastAt: tNow,
        };
        const sortedContribs = Object.values(contributors)
          .filter((c) => c && typeof c === "object" && typeof c.uid === "string")
          .sort((a, b) => Number(b.damage || 0) - Number(a.damage || 0));
        const prunedContributors = {};
        for (const item of sortedContribs.slice(0, V3_MAX_COOP_CONTRIBUTORS)) {
          prunedContributors[item.uid] = item;
        }
        const lastStrikeAt = {};
        for (const [k, ts] of Object.entries(rawLastStrike)) {
          if (tNow - Number(ts || 0) < V3_COOP_STRIKE_COOLDOWN_MS * 2) lastStrikeAt[k] = Number(ts);
        }
        lastStrikeAt[req.uid] = tNow;
        const updated = {
          ...doc,
          weekKey,
          currentHp: nextHp,
          totalDamage: Number(doc.totalDamage || 0) + applied,
          contributors: prunedContributors,
          lastStrikeAt,
          updatedAt: tNow,
        };
        await t.set(colName, weekKey, updated);
        return {
          ok: true,
          weekKey,
          bossName: updated.bossName || "Inspector-General Ironclad Convoy",
          appliedDamage: applied,
          currentHp: nextHp,
          maxHp: Number(updated.maxHp || V3_COOP_BOSS_MAX_HP),
          totalDamage: updated.totalDamage,
          defeated: nextHp <= 0,
          cooldownUntil: tNow + V3_COOP_STRIKE_COOLDOWN_MS,
          contributors: sortedContribs.slice(0, 20),
        };
      });
      if (out.error) return res.status(out.code || 400).json(out);
      res.json(out);
    } catch (e) {
      console.error("[v3:coop:post]", e?.message || e);
      res.status(500).json({ error: "Could not record syndicate co-op strike" });
    }
  });

  r.get("/mercs", async (req, res) => {
    if (!readLimit(`v3_mercs_get:${req.uid}`)) return res.status(429).json({ error: "Rate limited" });
    try {
      const bucket = await ensureMarketLoaded(req.marketCol);
      const tNow = now();
      const mercs = [...bucket.byId.values()]
        .filter((l) => l && (l.status === "available" || l.status === "open") && (!l.expiresAt || Number(l.expiresAt) > tNow))
        .slice(0, 40);
      res.json({ ok: true, mercs, maxRentHours: 24 });
    } catch (e) {
      console.error("[v3:mercs:get]", e?.message || e);
      res.status(500).json({ error: "Could not load mercenary guild contracts" });
    }
  });

  r.post("/mercs", async (req, res) => {
    if (!limit(`v3_mercs_post:${req.uid}`)) return res.status(429).json({ error: "Too many mercenary requests" });
    const body = req.body || {};
    const listingId = String(body.listingId || "").trim();
    const renterName = v3SanitizeName(body.renterName || body.bossName, "Rival Syndicate");
    const hours = Math.max(1, Math.min(24, Math.floor(Number(body.hours) || 4)));
    if (!isValidDocId(listingId)) return res.status(400).json({ error: "Invalid mercenary listing ID" });
    try {
      const marketBucket = getMarketBucket(req.marketCol);
      const tNow = now();
      const out = await storage.tx(async (t) => {
        const listing = await t.get(req.marketCol, listingId);
        if (!listing || listing.status === "cancelled") return { error: "Mercenary listing unavailable", code: 404 };
        if (listing.ownerId === req.uid) return { error: "Cannot rent your own operative", code: 400 };
        if (listing.status === "rented" && Number(listing.expiresAt || 0) > tNow) {
          return { error: "This operative is already contracted until expiry", code: 409 };
        }
        if (listing.status !== "available" && listing.status !== "open" && !(listing.status === "rented" && Number(listing.expiresAt || 0) <= tNow)) {
          return { error: "Mercenary listing unavailable", code: 404 };
        }
        const me = await t.get(req.col, req.uid);
        const myState = (await t.get(req.stateCol, req.uid)) || {};
        const save = parseSave(me);
        if (!save) return { error: "Save your game online first", code: 400 };
        const owner = listing.ownerId ? await t.get(req.col, listing.ownerId) : null;
        const ownerState = listing.ownerId ? (await t.get(req.stateCol, listing.ownerId)) || {} : null;
        const day = new Date(tNow).toISOString().slice(0, 10);
        if (ownerState && ownerState.rentDay === day && Number(ownerState.rentCount || 0) >= RENTS_PER_OWNER_PER_DAY) {
          return { error: "This owner has hit today's rental limit. Try again tomorrow.", code: 429 };
        }
        const hourlyRate = Math.max(500, Math.min(RENT_MAX_PRICE, Math.floor(Number(listing.pricePerHour || listing.price || 5000))));
        const totalFee = Math.min(RENT_MAX_PRICE, hourlyRate * hours);
        let dirty = safeBig(save.dirty);
        let clean = safeBig(save.clean);
        if (dirty < 0n) dirty = 0n;
        if (clean < 0n) clean = 0n;
        if (dirty + clean < BigInt(totalFee)) {
          return { error: `Not enough cash to contract this mercenary (requires GH₵${totalFee.toLocaleString()})`, code: 402 };
        }
        const fromDirty = dirty >= BigInt(totalFee) ? BigInt(totalFee) : dirty;
        const fromClean = BigInt(totalFee) - fromDirty;
        dirty -= fromDirty;
        clean -= fromClean;
        if (clean < 0n) clean = 0n;
        const rentalId = `merc_${listingId.slice(0, 40)}_${tNow}`;
        const expiresAt = tNow + hours * 3600 * 1000;
        save.dirty = String(dirty);
        save.clean = String(clean);
        (save.server_applied ||= []).push(rentalId);
        await t.set(req.marketCol, listingId, { status: "rented", rentedBy: req.uid, rentedByName: renterName, rentedAt: tNow, expiresAt, returnedAt: null }, { merge: true });
        await t.set(req.col, req.uid, { gameSave: JSON.stringify(save), updatedAt: new Date(tNow).toISOString() }, { merge: true });
        const ledger = [...(Array.isArray(myState.ledger) ? myState.ledger : []), { id: rentalId, kind: "rent", dirty: -Number(fromDirty), clean: -Number(fromClean), at: tNow }].slice(-60);
        await t.set(req.stateCol, req.uid, { ledger }, { merge: true });
        if (listing.ownerId && totalFee > 0) {
          const pending = Math.min(engine.MAX_RENT_CLAIM, Math.floor(Number(owner?.pendingRentEarnings) || 0) + totalFee);
          await t.set(req.col, listing.ownerId, { pendingRentEarnings: pending, lastRentNotice: `${renterName} contracted ${v3SanitizeName(listing.crew?.name || listing.crewName || listing.name, "your crew")} for ${hours}h (+GH₵${totalFee.toLocaleString()})` }, { merge: true });
          await t.set(req.stateCol, listing.ownerId, { rentDay: day, rentCount: (ownerState?.rentDay === day ? Number(ownerState.rentCount || 0) : 0) + 1 }, { merge: true });
        }
        return {
          ok: true,
          ownerId: listing.ownerId || null,
          rentedAt: tNow,
          contract: {
            listingId,
            rentalId,
            operativeName: v3SanitizeName(listing.crew?.name || listing.crewName || listing.name, "Hired Gun"),
            hours,
            totalFee,
            expiresAt,
          },
        };
      });
      if (out.error) return res.status(out.code || 400).json({ error: out.error });
      if (marketBucket.loadedAt > 0 && marketBucket.byId.has(listingId)) {
        marketBucket.byId.set(listingId, {
          ...marketBucket.byId.get(listingId),
          status: "rented",
          rentedBy: req.uid,
          rentedByName: renterName,
          rentedAt: out.rentedAt,
          expiresAt: out.contract.expiresAt,
          returnedAt: null,
        });
      }
      emitEvent("market", { action: "rent", listingId, ownerId: out.ownerId, rentedBy: req.uid, rentedByName: renterName, rentedAt: out.rentedAt, expiresAt: out.contract.expiresAt }, null, !!req.isDev);
      res.json({ ok: true, contract: out.contract });
    } catch (e) {
      console.error("[v3:mercs:post]", e?.message || e);
      res.status(500).json({ error: "Could not contract mercenary" });
    }
  });

  r.use((_req, res) => {res.status(404).json({ error: "Endpoint not found" });});
  return r;
}
