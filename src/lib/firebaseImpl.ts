import { initializeApp } from "firebase/app";
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signInAnonymously,
  linkWithPopup,
  linkWithCredential,
  EmailAuthProvider,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { getFirestore, initializeFirestore, setLogLevel, doc, getDoc, setDoc } from "firebase/firestore/lite";
import firebaseConfig from "../../firebase-applet-config.json";
import { isTestToolsEnabled } from "../engine/gameEngine";
import { getServerStorageMode, serverCall, serverGet, subscribeServerEvents } from "./server";
const IS_DEV_TESTER_APP = typeof import.meta !== "undefined" && Boolean(import.meta.env?.BASE_URL?.startsWith("/dev"));
export const USERS_COL = IS_DEV_TESTER_APP ? "dev_users" : "users";
export const PROFILES_COL = IS_DEV_TESTER_APP ? "dev_profiles" : "profiles";
import { calcPower, calcDefence, vaultCap } from "../engine/gameEngine";
export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}
export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {userId?: string | null; email?: string | null; emailVerified?: boolean | null; isAnonymous?: boolean | null; tenantId?: string | null; providerInfo?: {providerId?: string | null; email?: string | null;}[];};
}
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({providerId: provider.providerId, email: provider.email,})) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
try {setLogLevel("silent");} catch {}
if (typeof window !== "undefined" && !(window as any).__geFirestoreConsolePatched) {
  (window as any).__geFirestoreConsolePatched = true;
  const origError = console.error.bind(console);
  console.error = (...args: any[]) => {
    const first = String(args[0] ?? "");
    if (first.includes("@firebase/firestore") && (first.includes("resource-exhausted") || first.includes("Quota limit exceeded") || first.includes("Using maximum backoff delay"))) {notifyQuotaExceeded(); return;}
    origError(...args);
  };
}
if (typeof window !== "undefined" && !(window as any).__geAuthRejectionGuardInstalled) {
  (window as any).__geAuthRejectionGuardInstalled = true;
  window.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) => {
    const reason: any = event?.reason;
    const code = String(reason?.code || "");
    const message = String(reason?.message || "");
    const stack = String(reason?.stack || "");
    if (
      code === "auth/network-request-failed" || (message.includes("auth/network-request-failed") && (reason?.name === "FirebaseError" || stack.includes("firebase_auth") || stack.includes("@firebase/auth")))
    ) {event.preventDefault(); console.warn("Firebase Auth network request failed cleanly (offline or restricted iframe):", code || message);}
  });
}
const app = initializeApp(firebaseConfig);
export const auth = (() => {try {return initializeAuth(app, {persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence,],});} catch {return getAuth(app);}})();
export function subscribeAuthState(onNext: (user: User | null) => void, onError?: (err: unknown) => void): () => void {
  return onAuthStateChanged(auth, onNext, onError as any);
}
export const db = (() => {
  try {return initializeFirestore(app, { ignoreUndefinedProperties: true }, firebaseConfig.firestoreDatabaseId);} catch {return getFirestore(app, firebaseConfig.firestoreDatabaseId);}
})();
try {setLogLevel("silent");} catch {}
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
export async function loginWithGoogle(): Promise<User> {
  try {const cred = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver); return cred.user;} catch (error: any) {console.warn("Google login failed:", error?.code || error?.message || error); throw friendlyAuthError(error);}
}
const LEGACY_TESTER_KEYS = ["ge_tester_session_v1", "ge_debug_mode"];
export function purgeLegacyTesterData(): void {
  try {
    if (typeof window === "undefined") return;
    LEGACY_TESTER_KEYS.forEach((k) => localStorage.removeItem(k));
    Object.keys(localStorage).filter((k) => k.startsWith("ge_tester_cred_")).forEach((k) => localStorage.removeItem(k));
  } catch {}
}
export function isTesterUser(_user?: any | null): boolean { return isTestToolsEnabled(); }
function friendlyAuthError(e: any): Error {
  const code = String(e?.code || "");
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  const map: Record<string, string> = {
    "auth/email-already-in-use": "That email already has an account. Sign in instead, or reset your password.",
    "auth/credential-already-in-use": "That account is already linked to another boss. Sign in with it instead.",
    "auth/provider-already-linked": "This boss is already linked to that sign-in method.",
    "auth/invalid-email": "That email address doesn't look right.",
    "auth/weak-password": "Use a password with at least 8 characters.",
    "auth/invalid-credential": "Wrong email or password.",
    "auth/wrong-password": "Wrong email or password.",
    "auth/user-not-found": "Wrong email or password.",
    "auth/too-many-requests": "Too many tries. Wait a few minutes and try again.",
    "auth/operation-not-allowed": "This sign-in method isn't switched on for the game yet.",
    "auth/admin-restricted-operation": "Guest play isn't switched on for the game yet.",
    "auth/unauthorized-domain": `Domain "${host || "this site"}" is not authorized for Google Sign-In yet. Please use Email/Guest sign-in or authorize it in Firebase Auth settings.`,
    "auth/popup-blocked": "Pop-up was blocked by your browser. Allow pop-ups for this site and try again.",
    "auth/cancelled-popup-request": "Sign-in request was cancelled. Please try again.",
    "auth/account-exists-with-different-credential": "An account already exists with this email using another sign-in method.",
    "auth/popup-closed-by-user": "Sign-in window closed before finishing.",
    "auth/network-request-failed": "No connection. Check your internet and try again.",
  };
  return new Error(map[code] || e?.message || "Sign-in failed");
}
export async function signUpWithEmail(email: string, password: string, bossName?: string): Promise<User> {
  if (!password || password.length < 8) throw new Error("Use a password with at least 8 characters.");
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    if (bossName) await updateProfile(cred.user, { displayName: bossName.slice(0, 24) }).catch(() => {});
    await sendEmailVerification(cred.user).catch(() => {});
    return cred.user;
  } catch (e) { throw friendlyAuthError(e); }
}
export async function signInWithEmail(email: string, password: string): Promise<User> {
  try { return (await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password)).user; }
  catch (e) { throw friendlyAuthError(e); }
}
const GUEST_SECRET_RE = /^gs_[a-f0-9]{24,64}$/;
function generateGuestSecret(): string {
  if (typeof crypto === "undefined" || typeof crypto.getRandomValues !== "function") {
    throw new Error("Secure random generator unavailable in this browser.");
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return "gs_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function sha256HexFallback(input: string): string {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const padLen = ((bytes.length + 9 + 63) & ~63);
  const buf = new Uint8Array(padLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padLen - 4, bitLen >>> 0, false);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let i = 0; i < padLen; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = view.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j++) {
      const s0 = ((w[j - 15] >>> 7) | (w[j - 15] << 25)) ^ ((w[j - 15] >>> 18) | (w[j - 15] << 14)) ^ (w[j - 15] >>> 3);
      const s1 = ((w[j - 2] >>> 17) | (w[j - 2] << 15)) ^ ((w[j - 2] >>> 19) | (w[j - 2] << 13)) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let j = 0; j < 64; j++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((n) => n.toString(16).padStart(8, "0")).join("");
}
async function deriveGuestUid(secret: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    try {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
      const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
      return "guest_" + hex.slice(0, 14);
    } catch {}
  }
  return "guest_" + sha256HexFallback(secret).slice(0, 14);
}
export async function signInAsGuest(): Promise<User> {
  try {return (await signInAnonymously(auth)).user;} catch (e: any) {
    const code = e?.code || "";
    if (
      code === "auth/admin-restricted-operation" || code === "auth/operation-not-allowed" || code === "auth/network-request-failed" || code === "auth/internal-error"
    ) {
      console.warn("Firebase Anonymous Auth not enabled in console, using local guest player session:", e?.message);
      let guestSecret = typeof window !== "undefined" ? localStorage.getItem("ge_guest_secret") : null;
      if (!guestSecret || !GUEST_SECRET_RE.test(guestSecret)) {guestSecret = generateGuestSecret(); if (typeof window !== "undefined") localStorage.setItem("ge_guest_secret", guestSecret);}
      const guestUid = await deriveGuestUid(guestSecret);
      if (typeof window !== "undefined") localStorage.setItem("ge_guest_uid", guestUid);
      const tokenValue = `guest:${guestSecret}`;
      const localUser: any = {uid: guestUid, isAnonymous: true, displayName: "Guest Boss", email: null, emailVerified: false, providerData: [], getIdToken: async () => tokenValue,};
      return localUser;
    }
    throw friendlyAuthError(e);
  }
}
export async function linkGuestToGoogle(): Promise<User> {
  if (!auth.currentUser) throw new Error("Sign in first");
  try { return (await linkWithPopup(auth.currentUser, googleProvider, browserPopupRedirectResolver)).user; } catch (e) { throw friendlyAuthError(e); }
}
export async function linkGuestToEmail(email: string, password: string): Promise<User> {
  if (!auth.currentUser) throw new Error("Sign in first");
  if (!password || password.length < 8) throw new Error("Use a password with at least 8 characters.");
  try {
    const cred = EmailAuthProvider.credential(email.trim().toLowerCase(), password);
    const u = (await linkWithCredential(auth.currentUser, cred)).user;
    await sendEmailVerification(u).catch(() => {});
    return u;
  } catch (e) { throw friendlyAuthError(e); }
}
export async function sendPasswordReset(email: string): Promise<void> {try { await sendPasswordResetEmail(auth, email.trim().toLowerCase()); } catch (e) { throw friendlyAuthError(e); }}
export async function getIdToken(): Promise<string | null> {
  try {
    if (auth.currentUser) return await auth.currentUser.getIdToken();
    const guestSecret = typeof window !== "undefined" ? localStorage.getItem("ge_guest_secret") : null;
    if (guestSecret && GUEST_SECRET_RE.test(guestSecret)) return `guest:${guestSecret}`;
    return null;
  } catch { return null; }
}
export async function logoutGoogle(): Promise<void> {
  purgeLegacyTesterData();
  try {if (typeof window !== "undefined") {localStorage.removeItem("ge_guest_uid"); localStorage.removeItem("ge_guest_secret");}} catch {}
  try { await signOut(auth); } catch {}
}
const QUOTA_STORAGE_KEY = "ge_firestore_quota_until";
function getNextUtcResetTime(): number {
  const d = new Date();
  const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8, 5, 0);
  return t > d.getTime() ? t : t + 86400_000;
}
export function isFirestoreQuotaExceeded(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(QUOTA_STORAGE_KEY);
    if (raw) {
      const until = Number(raw);
      if (Date.now() < until) return true;
      localStorage.removeItem(QUOTA_STORAGE_KEY);
    }
  } catch {}
  return false;
}
export function notifyQuotaExceeded() {
  if (typeof window === "undefined") return;
  try {
    const resetTime = getNextUtcResetTime();
    localStorage.setItem(QUOTA_STORAGE_KEY, String(resetTime));
  } catch {}
}
let cloudSaveTimer: any = null;
let lastCloudSaveTime = 0;
let lastSavedFingerprint = "";
let lastPresencePingTime = 0;
const CLOUD_SAVE_DEBOUNCE_MS = 60_000;
export function resetCloudSyncState(): void {
  if (cloudSaveTimer) {clearTimeout(cloudSaveTimer); cloudSaveTimer = null;}
  lastCloudSaveTime = 0;
  lastSavedFingerprint = "";
  lastPresencePingTime = 0;
}
function saveFingerprint(player: any): string {return JSON.stringify(player).replace(/"(last_tick|last_seen|ts|t|updated_at|last_biz_wear|_cloudSavedAt)":[0-9.]+/g, "");}
export function getSaveTimestampMs(save: any): number {if (!save || typeof save !== "object") return 0; return Math.max(Number(save._cloudSavedAt || 0), Number(save.last_seen || 0) * 1000);}
export function savePlayerToCloudDebounced(user: any, player: any): void {
  if (!user || !player || isFirestoreQuotaExceeded()) return;
  const now = Date.now();
  if (now - lastCloudSaveTime >= CLOUD_SAVE_DEBOUNCE_MS) {
    if (cloudSaveTimer) {clearTimeout(cloudSaveTimer); cloudSaveTimer = null;}
    lastCloudSaveTime = now;
    savePlayerToCloud(user, player).catch(() => {});
  } else if (!cloudSaveTimer) {
    const delay = Math.max(1000, CLOUD_SAVE_DEBOUNCE_MS - (now - lastCloudSaveTime));
    cloudSaveTimer = setTimeout(() => {
      cloudSaveTimer = null;
      lastCloudSaveTime = Date.now();
      savePlayerToCloud(user, player).catch(() => {});
    }, delay);
  }
}
export function flushPendingCloudSave(user: any, player: any, { keepalive = false }: { keepalive?: boolean } = {}): Promise<boolean> {
  if (!user || !player || isFirestoreQuotaExceeded()) return Promise.resolve(false);
  if (cloudSaveTimer) {clearTimeout(cloudSaveTimer); cloudSaveTimer = null;}
  try {const fp = saveFingerprint(player); if (fp === lastSavedFingerprint) return Promise.resolve(true);} catch {return Promise.resolve(false);}
  return savePlayerToCloud(user, player, { force: true, keepalive });
}
export async function pingServerPresence(): Promise<void> {
  if (isFirestoreQuotaExceeded()) return;
  const now = Date.now();
  if (now - lastPresencePingTime < 110_000) return;
  lastPresencePingTime = now;
  await serverCall("/api/presence", {}).catch(() => {});
}
type SaveListener = (fixed: any) => void;
let onServerFixedSave: SaveListener | null = null;
export function setServerSaveListener(fn: SaveListener | null) { onServerFixedSave = fn; }
function cleanSaveCopyForCloud(player: any): string {
  const copy = { ...player };
  delete (copy as any)._cloudSavedAt;
  delete (copy as any)._pendingRaidAlert;
  return JSON.stringify(copy);
}
async function mirrorSaveToFirestore(player: any, serialized: string): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser || isFirestoreQuotaExceeded()) return false;
  if (!serialized || serialized.length < 2 || serialized.length > 750000) return false;
  const nowMs = Date.now();
  const dirtyBig = (() => { try { return BigInt(String(player.dirty ?? "0").split(".")[0] || "0"); } catch { return 0n; } })();
  const cleanBig = (() => { try { return BigInt(String(player.clean ?? "0").split(".")[0] || "0"); } catch { return 0n; } })();
  const lvl = Math.max(1, Math.min(1000, Math.floor(Number(player.level) || 1)));
  const pwr = Math.max(0, Math.min(10_000_000, Math.floor(Number(calcPower(player)) || 0)));
  const def = Math.max(0, Math.min(10_000_000, Math.floor(Number(calcDefence(player)) || 0)));
  const shieldSec = Math.floor(Number(player.shield_until) || 0);
  const shieldMs = shieldSec > 0 ? shieldSec * 1000 : 0;
  const dispName = String(player.name || fbUser.displayName || "Accra Boss").trim().slice(0, 60) || "Accra Boss";
  const district = String(player.district || "dockside").trim().slice(0, 40) || "dockside";
  const nwScore = Math.max(0, Number(dirtyBig + cleanBig) + lvl * 2500);
  const seasonPts = Math.max(0, Math.floor(Number(player.season?.points || 0)));
  const userDocPayload: Record<string, any> = {
    uid: fbUser.uid,
    email: String(fbUser.email || "").slice(0, 160),
    displayName: dispName,
    name: dispName,
    district,
    level: lvl,
    power: pwr,
    defence: def,
    dirty: String(dirtyBig).slice(0, 40),
    clean: String(cleanBig).slice(0, 40),
    nw_score: nwScore,
    season_points: seasonPts,
    lastActive: nowMs,
    shieldUntil: shieldMs,
    gameSave: serialized,
    updatedAt: new Date(nowMs).toISOString().slice(0, 64),
    guest: !!fbUser.isAnonymous,
  };
  const profilePayload: Record<string, any> = {
    uid: fbUser.uid,
    isPublic: true,
    name: dispName,
    displayName: dispName,
    district,
    level: lvl,
    power: pwr,
    defence: def,
    vaultCap: Math.max(5000, Math.floor(Number(vaultCap(player)) || 5000)),
    dirty: String(dirtyBig).slice(0, 40),
    nw_score: nwScore,
    season_points: seasonPts,
    prestige_count: Math.max(0, Math.floor(Number(player.prestige?.count || 0))),
    shieldUntil: shieldMs,
    lastActive: nowMs,
  };
  try {
    const profileWrite = setDoc(doc(db, PROFILES_COL, fbUser.uid), profilePayload, { merge: true }).catch((err: any) => {
      if (String(err?.code || "").includes("permission") || String(err?.message || "").includes("insufficient permissions")) {
        try {handleFirestoreError(err, OperationType.WRITE, `${PROFILES_COL}/${fbUser.uid}`);} catch {
          // Structured error logged cleanly
        }
      }
    });
    const writePromise = Promise.all([setDoc(doc(db, USERS_COL, fbUser.uid), userDocPayload, { merge: true }), profileWrite,]);
    await Promise.race([writePromise, new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error("Firestore write quota backoff timeout"), { code: "resource-exhausted" })), 6000)),]);
    return true;
  } catch (err: any) {
    if (err?.code === "resource-exhausted" || String(err?.message || "").includes("Quota") || String(err?.message || "").includes("quota")) {notifyQuotaExceeded();} else if (String(err?.code || "").includes("permission") || String(err?.message || "").includes("insufficient permissions")) {
      try {handleFirestoreError(err, OperationType.WRITE, `${USERS_COL}/${fbUser.uid}`);} catch {
        // Logged structured FirestoreErrorInfo cleanly
      }
    } else {console.warn("Firestore save mirror failed:", err?.message || err);}
    return false;
  }
}
export async function savePlayerToCloud(
  user: any,
  player: any,
  { force = false, keepalive = false }: { force?: boolean; keepalive?: boolean } = {}
): Promise<boolean> {
  if (!user || !player || isFirestoreQuotaExceeded()) return false;
  try {
    if (force && cloudSaveTimer) {clearTimeout(cloudSaveTimer); cloudSaveTimer = null;}
    const text = cleanSaveCopyForCloud(player);
    const fp = saveFingerprint(player);
    const presenceStale = Date.now() - lastPresencePingTime >= 75_000;
    if (!force && fp === lastSavedFingerprint) {if (presenceStale && !keepalive) {pingServerPresence().catch(() => {});} return true;}
    const token = await getIdToken();
    const serverMode = keepalive ? "unknown" : await getServerStorageMode();
    let serverOk = false;
    let savedText = text;
    if (token) {
      try {
        const r = await fetch("/api/save", {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
          credentials: "same-origin",
          keepalive: !!keepalive,
          body: JSON.stringify({ save: text }),
        });
        const j: any = await r.json().catch(() => ({}));
        if (r.status === 503) {if (String(j?.error || "").toLowerCase().includes("quota")) {notifyQuotaExceeded(); return false;}} else if (r.ok) {serverOk = true; if (j?.adjusted && j?.save) {savedText = cleanSaveCopyForCloud(j.save); if (onServerFixedSave) onServerFixedSave(j.save);}} else {console.warn("Cloud save refused:", j?.error || r.status);}
      } catch (e: any) {console.warn("Server /api/save unreachable:", e?.message || e);}
    }
    let fsOk = false;
    const shouldWriteToClientFirestore = !keepalive && Boolean(auth.currentUser && auth.currentUser.uid === user.uid) && serverMode !== "firestore" && !isFirestoreQuotaExceeded();
    if (shouldWriteToClientFirestore) {fsOk = await mirrorSaveToFirestore(player, savedText);}
    if (serverOk || fsOk) {
      lastSavedFingerprint = savedText === text ? fp : saveFingerprint(JSON.parse(savedText));
      lastCloudSaveTime = Date.now();
      lastPresencePingTime = lastCloudSaveTime;
      return true;
    }
    return false;
  } catch (e: any) {console.warn("Failed to save to cloud:", e); return false;}
}
export async function acknowledgePlayerRaid(uid: string, lastRaid: any): Promise<void> {
  if (!uid || !lastRaid?.id) return;
  try {
    const token = await getIdToken();
    if (!token) return;
    await fetch("/api/raid/seen", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ id: lastRaid.id }) });
  } catch (e) {console.warn("Failed to acknowledge player raid:", e);}
}
export function subscribeToUserRaidAlerts(
  uid: string,
  onRaidAlert: (lastRaid: any, docData: any) => void
): () => void {
  if (!uid) return () => {};
  let cancelled = false;
  const checkServerSave = async () => {const res = await serverGet("/api/save"); if (!cancelled && res?.ok && res?.lastRaid && !res.lastRaid.seen) {onRaidAlert(res.lastRaid, res);}};
  const unsubSse = subscribeServerEvents(["raid"], () => {checkServerSave().catch(() => {});});
  return () => {cancelled = true; unsubSse();};
}
function hydrateLoadedSave(data: any): any | null {
  if (!data?.gameSave) return null;
  try {
    const parsed = typeof data.gameSave === "string" ? JSON.parse(data.gameSave) : data.gameSave;
    if (!parsed || typeof parsed !== "object") return null;
    if (data.lastRaid && !data.lastRaid.seen) {(parsed as any)._pendingRaidAlert = data.lastRaid;}
    if (data.shieldUntil && Number(data.shieldUntil) > Date.now()) {const shieldSec = Math.floor(Number(data.shieldUntil) / 1000); if ((parsed.shield_until || 0) < shieldSec) {parsed.shield_until = shieldSec;}}
    const saveTs = Math.max(Date.parse(String(data.updatedAt || "")) || 0, Number(parsed.last_seen || 0) * 1000);
    const cloudTs = saveTs > 0 ? saveTs : Number(data.lastActive || 0);
    (parsed as any)._cloudSavedAt = cloudTs;
    return parsed;
  } catch {return null;}
}
export async function loadPlayerFromCloud(user: any): Promise<any | null> {
  if (!user?.uid) return null;
  const canReadFirestore = Boolean(auth.currentUser && auth.currentUser.uid === user.uid);
  try {const res = await serverGet("/api/save"); if (res?.ok && res.gameSave) {return hydrateLoadedSave(res);}} catch (e) {console.warn("Failed to load from server:", e);}
  if (!canReadFirestore || isFirestoreQuotaExceeded()) return null;
  try {const snap = await getDoc(doc(db, USERS_COL, user.uid)); if (snap.exists()) {return hydrateLoadedSave(snap.data());}} catch (e: any) {
    if (String(e?.code || "").includes("permission") || String(e?.message || "").includes("insufficient permissions")) {
      try {handleFirestoreError(e, OperationType.GET, `${USERS_COL}/${user.uid}`);} catch {
        // Logged structured FirestoreErrorInfo cleanly
      }
    } else {console.warn("Firestore cloud load unavailable:", e?.message || e);}
  }
  return null;
}
