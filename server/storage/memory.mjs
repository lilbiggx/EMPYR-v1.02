import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let cachedProjectId = null;
function resolveProjectId() {
  if (cachedProjectId !== null) return cachedProjectId;
  if (process.env.FIREBASE_PROJECT_ID) {cachedProjectId = String(process.env.FIREBASE_PROJECT_ID).trim(); return cachedProjectId;}
  try {
    const cfgPath = path.join(ROOT, "firebase-applet-config.json");
    if (fs.existsSync(cfgPath)) {const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8")); if (cfg?.projectId) {cachedProjectId = String(cfg.projectId).trim(); return cachedProjectId;}}
  } catch {}
  cachedProjectId = "";
  return cachedProjectId;
}
let cachedAuthVerifier = null;
async function getFirebaseTokenVerifier() {
  if (cachedAuthVerifier !== null) return cachedAuthVerifier;
  const projectId = resolveProjectId();
  if (!projectId) {cachedAuthVerifier = false; return null;}
  try {
    const { initializeApp, getApps } = await import("firebase-admin/app");
    const { getAuth } = await import("firebase-admin/auth");
    const existing = getApps().find((a) => a.name === "ge-token-verifier");
    const app = existing || initializeApp({ projectId }, "ge-token-verifier");
    const auth = getAuth(app);
    cachedAuthVerifier = (tok) => auth.verifyIdToken(tok, false);
    return cachedAuthVerifier;
  } catch {cachedAuthVerifier = false; return null;}
}
export function deriveGuestUidFromSecret(secret) {return "guest_" + crypto.createHash("sha256").update(String(secret)).digest("hex").slice(0, 14);}
export function createMemoryStorage() {
  const data = new Map();
  const key = (c, i) => `${c}/${i}`;
  const clone = (x) => (x == null ? null : JSON.parse(JSON.stringify(x)));
  let lock = Promise.resolve();
  const api = {
    name: "memory", durable: false,
    async verifyIdToken(tok) {
      if (!tok || typeof tok !== "string") throw new Error("Missing token");
      const str = tok.trim();
      if (!str || str.length > 8192) throw new Error("Invalid token");
      const guestSecretMatch = /^guest:(gs_[a-f0-9]{24,64})$/.exec(str);
      if (guestSecretMatch) {return { uid: deriveGuestUidFromSecret(guestSecretMatch[1]), firebase: { sign_in_provider: "anonymous" } };}
      if (str.split(".").length === 3) {
        const verify = await getFirebaseTokenVerifier();
        if (!verify) throw new Error("Token verifier not configured");
        return await verify(str);
      }
      throw new Error("Invalid token");
    },
    async get(c, i) { return clone(data.get(key(c, i))); },
    async list(c, { orderByField, desc = false, limitCount = 60 } = {}) {
      const prefix = `${c}/`;
      const rows = [];
      for (const [k, v] of data.entries()) {if (k.startsWith(prefix) && v != null) {rows.push({ id: k.slice(prefix.length), ...clone(v) });}}
      if (orderByField) {rows.sort((a, b) => desc ? Number(b[orderByField] || 0) - Number(a[orderByField] || 0) : Number(a[orderByField] || 0) - Number(b[orderByField] || 0));}
      return rows.slice(0, Math.max(1, Math.min(200, Number(limitCount) || 60)));
    },
    async add(c, i, d) { data.set(key(c, i), clone(d)); },
    async create(c, i, d) { if (data.has(key(c, i))) return false; data.set(key(c, i), clone(d)); return true; },
    async del(c, i) { data.delete(key(c, i)); },
    async tx(fn) {
      const run = lock.then(async () => {
        const t = {
          get: async (c, i) => clone(data.get(key(c, i))),
          set: async (c, i, d, o = {}) => data.set(key(c, i), o.merge ? { ...(data.get(key(c, i)) || {}), ...clone(d) } : clone(d)),
          update: async (c, i, d) => data.set(key(c, i), { ...(data.get(key(c, i)) || {}), ...clone(d) }),
        };
        return fn(t);
      });
      lock = run.catch(() => {});
      return run;
    },
    _data: data,
  };
  return api;
}
