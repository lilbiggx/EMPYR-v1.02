import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
export const DEFAULT_FIREBASE_SECRET_FILE = "/etc/secrets/firebase-service-account.json";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
function readAppletConfig() {
  try {
    const cfgPath = path.join(ROOT, "firebase-applet-config.json");
    if (!fs.existsSync(cfgPath)) return null;
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    if (!cfg || cfg.projectId === "remixed-project-id") return null;
    return cfg;
  } catch {return null;}
}
export function loadServiceAccountJson(env = process.env) {
  if (env.FIREBASE_SERVICE_ACCOUNT) {return JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);}
  if (env.FIREBASE_SERVICE_ACCOUNT_B64) {return JSON.parse(Buffer.from(env.FIREBASE_SERVICE_ACCOUNT_B64, "base64").toString("utf8"));}
  if (env.FIREBASE_SERVICE_ACCOUNT_FILE && fs.existsSync(env.FIREBASE_SERVICE_ACCOUNT_FILE)) {return JSON.parse(fs.readFileSync(env.FIREBASE_SERVICE_ACCOUNT_FILE, "utf8"));}
  const useDefaultSecretFile = !env.GOOGLE_APPLICATION_CREDENTIALS || env.GOOGLE_APPLICATION_CREDENTIALS === DEFAULT_FIREBASE_SECRET_FILE;
  if (useDefaultSecretFile && fs.existsSync(DEFAULT_FIREBASE_SECRET_FILE)) {return JSON.parse(fs.readFileSync(DEFAULT_FIREBASE_SECRET_FILE, "utf8"));}
  return null;
}
export async function createFirestoreStorage(env = process.env) {
  const { initializeApp, getApps, getApp, cert, applicationDefault } = await import("firebase-admin/app");
  const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
  const { getAuth } = await import("firebase-admin/auth");
  const serviceAccount = loadServiceAccountJson(env);
  const credential = serviceAccount ? cert(serviceAccount) : applicationDefault();
  const appletCfg = readAppletConfig();
  const projectId = env.FIREBASE_PROJECT_ID || serviceAccount?.project_id || appletCfg?.projectId || undefined;
  const app = getApps().some((a) => a.name === "[DEFAULT]") ? getApp() : initializeApp({ credential, projectId });
  const envDbId = env.FIRESTORE_DATABASE_ID ? String(env.FIRESTORE_DATABASE_ID).trim() : "";
  const cfgDbId =
    appletCfg?.firestoreDatabaseId && appletCfg.firestoreDatabaseId !== "(default)" && appletCfg.firestoreDatabaseId !== "remixed-firestore-database-id" && (!projectId || projectId === appletCfg.projectId)
      ? String(appletCfg.firestoreDatabaseId).trim()
      : "";
  const databaseId = envDbId && envDbId !== "(default)" ? envDbId : cfgDbId;
  const db = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
  try { db.settings({ preferRest: true }); } catch (e) { console.warn("[storage] preferRest not applied:", e?.message || e); }
  const TIMEOUT_MS = Number(env.STORAGE_TIMEOUT_MS) || 15000;
  let quotaUntil = 0;
  const isQuota = (e) => e?.code === 8 || /quota/i.test(String(e?.message || e));
  const nextReset = () => { const d = new Date(); d.setUTCHours(8, 0, 0, 0); if (d.getTime() <= Date.now()) d.setUTCDate(d.getUTCDate() + 1); return d.getTime(); };
  const noteError = (e) => { if (isQuota(e) && Date.now() > quotaUntil) { quotaUntil = nextReset(); console.error(`[storage] Firestore daily write quota exceeded; writes blocked until ${new Date(quotaUntil).toISOString()}`); } };
  const quotaErr = () => Object.assign(new Error(`Firestore free daily write quota used up; writes resume after ${new Date(quotaUntil).toISOString()}`), { code: "QUOTA", until: quotaUntil });
  const guardWrite = () => { if (Date.now() < quotaUntil) throw quotaErr(); };
  const withTimeout = (pr, what) => new Promise((resolve, reject) => {
    let late = false;
    const t = setTimeout(() => { late = true; reject(new Error(`Firestore ${what} timed out after ${TIMEOUT_MS} ms`)); }, TIMEOUT_MS);
    pr.then((v) => { clearTimeout(t); if (late) console.warn(`[storage] ${what} finished late`); resolve(v); },
      (e) => { clearTimeout(t); noteError(e); if (late) console.error(`[storage] ${what} failed late:`, e?.code, String(e?.message || e).slice(0, 300)); reject(isQuota(e) ? quotaErr() : e); });
  });
  const auth = getAuth(app);
  const ref = (c, i) => db.collection(c).doc(i);
  setTimeout(() => {
    const t0 = Date.now();
    db.runTransaction(async (tr) => { await tr.get(ref("_health", "tx")); }, { maxAttempts: 1, readOnly: true }) .then(() => console.log(`[storage] transaction self-check ok in ${Date.now() - t0} ms`))
      .catch((e) => { noteError(e); console.error(`[storage] transaction self-check FAILED after ${Date.now() - t0} ms:`, e?.code, String(e?.message || e).slice(0, 400)); });
  }, 2000);
  return {
    name: "firestore", durable: true, FieldValue,
    verifyIdToken: (tok) => auth.verifyIdToken(tok, false),
    async get(c, i) { const s = await withTimeout(ref(c, i).get(), "read"); return s.exists ? s.data() : null; },
    async list(c, { orderByField, desc = false, limitCount = 60 } = {}) {
      let q = db.collection(c);
      if (orderByField) q = q.orderBy(orderByField, desc ? "desc" : "asc");
      q = q.limit(Math.max(1, Math.min(200, Number(limitCount) || 60)));
      const snap = await withTimeout(q.get(), "list");
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    quota: () => (Date.now() < quotaUntil ? { exceeded: true, until: new Date(quotaUntil).toISOString() } : { exceeded: false }),
    async add(c, i, d) { guardWrite(); await withTimeout(ref(c, i).set(d), "write"); },
    async create(c, i, d) {
      guardWrite();
      try { await withTimeout(ref(c, i).create(d), "create"); return true; }
      catch (e) { if (e?.code === 6 || /ALREADY_EXISTS/i.test(String(e?.message))) return false; if (Date.now() < quotaUntil) throw quotaErr(); throw e; }
    },
    async del(c, i) { guardWrite(); await withTimeout(ref(c, i).delete(), "delete"); },
    async ping() { await withTimeout(db.collection("_health").doc("ping").get(), "ping"); return true; },
    async tx(fn) {
      guardWrite();
      return withTimeout(db.runTransaction(async (tr) => fn({
        get: async (c, i) => { const s = await tr.get(ref(c, i)); return s.exists ? s.data() : null; },
        set: async (c, i, d, o = {}) => tr.set(ref(c, i), d, o.merge ? { merge: true } : {}),
        update: async (c, i, d) => tr.update(ref(c, i), d),
      }), { maxAttempts: 3 }), "transaction");
    },
  };
}
