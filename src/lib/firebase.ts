import type { User } from "firebase/auth";
import { isTestToolsEnabled } from "../engine/gameEngine";

const IS_DEV_TESTER_APP = typeof import.meta !== "undefined" && Boolean(import.meta.env?.BASE_URL?.startsWith("/dev"));
export const USERS_COL = IS_DEV_TESTER_APP ? "dev_users" : "users";
export const PROFILES_COL = IS_DEV_TESTER_APP ? "dev_profiles" : "profiles";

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
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

type FirebaseImplModule = typeof import("./firebaseImpl");
let _impl: FirebaseImplModule | null = null;
let _implPromise: Promise<FirebaseImplModule> | null = null;
let _pendingServerSaveListener: ((fixed: any) => void) | null = null;

function loadImpl(): Promise<FirebaseImplModule> {
  if (_impl) return Promise.resolve(_impl);
  if (!_implPromise) {
    _implPromise = import("./firebaseImpl").then((m) => {
      _impl = m;
      if (_pendingServerSaveListener) {
        m.setServerSaveListener(_pendingServerSaveListener);
      }
      return m;
    });
  }
  return _implPromise;
}

export const auth: { currentUser: User | null } = {
  get currentUser() {
    return _impl?.auth?.currentUser ?? null;
  },
};

export function subscribeAuthState(
  onNext: (user: User | null) => void,
  onError?: (err: unknown) => void
): () => void {
  let active = true;
  let unsub: (() => void) | null = null;
  loadImpl()
    .then((m) => {
      if (!active) return;
      unsub = m.subscribeAuthState(onNext, onError);
    })
    .catch((err) => {
      if (active) onError?.(err);
    });
  return () => {
    active = false;
    try {
      unsub?.();
    } catch {}
  };
}

const LEGACY_TESTER_KEYS = ["ge_tester_session_v1", "ge_debug_mode"];
export function purgeLegacyTesterData(): void {
  try {
    if (typeof window === "undefined") return;
    LEGACY_TESTER_KEYS.forEach((k) => localStorage.removeItem(k));
    Object.keys(localStorage)
      .filter((k) => k.startsWith("ge_tester_cred_"))
      .forEach((k) => localStorage.removeItem(k));
  } catch {}
}

export function isTesterUser(_user?: any | null): boolean {
  return isTestToolsEnabled();
}

export function getSaveTimestampMs(save: any): number {
  if (!save || typeof save !== "object") return 0;
  return Math.max(Number(save._cloudSavedAt || 0), Number(save.last_seen || 0) * 1000);
}

export function isFirestoreQuotaExceeded(): boolean {
  return _impl ? _impl.isFirestoreQuotaExceeded() : false;
}

export function notifyQuotaExceeded(): void {
  _impl?.notifyQuotaExceeded();
}

export function resetCloudSyncState(): void {
  _impl?.resetCloudSyncState();
}

export function setServerSaveListener(fn: ((fixed: any) => void) | null): void {
  _pendingServerSaveListener = fn;
  _impl?.setServerSaveListener(fn);
}

export function savePlayerToCloudDebounced(user: any, player: any): void {
  if (_impl) {
    _impl.savePlayerToCloudDebounced(user, player);
    return;
  }
  loadImpl().then((m) => m.savePlayerToCloudDebounced(user, player)).catch(() => {});
}

export function subscribeToUserRaidAlerts(
  uid: string,
  onRaid: (raidData: any) => void
): () => void {
  let active = true;
  let unsub: (() => void) | null = null;
  loadImpl()
    .then((m) => {
      if (!active) return;
      unsub = m.subscribeToUserRaidAlerts(uid, onRaid);
    })
    .catch(() => {});
  return () => {
    active = false;
    try {
      unsub?.();
    } catch {}
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  if (_impl) return _impl.handleFirestoreError(error, operationType as any, path);
  throw error instanceof Error ? error : new Error(String(error));
}

export const loginWithGoogle = (): Promise<User> => loadImpl().then((m) => m.loginWithGoogle());
export const signUpWithEmail = (email: string, password: string, bossName?: string): Promise<User> =>
  loadImpl().then((m) => m.signUpWithEmail(email, password, bossName));
export const signInWithEmail = (email: string, password: string): Promise<User> =>
  loadImpl().then((m) => m.signInWithEmail(email, password));
export const signInAsGuest = (): Promise<User> => loadImpl().then((m) => m.signInAsGuest());
export const linkGuestToGoogle = (): Promise<User> => loadImpl().then((m) => m.linkGuestToGoogle());
export const linkGuestToEmail = (email: string, password: string): Promise<User> =>
  loadImpl().then((m) => m.linkGuestToEmail(email, password));
export const sendPasswordReset = (email: string): Promise<void> =>
  loadImpl().then((m) => m.sendPasswordReset(email));
export const getIdToken = (): Promise<string | null> => loadImpl().then((m) => m.getIdToken());
export const logoutGoogle = (): Promise<void> => loadImpl().then((m) => m.logoutGoogle());
export const flushPendingCloudSave = (
  user: any,
  player: any,
  opts?: { keepalive?: boolean }
): Promise<boolean> => loadImpl().then((m) => m.flushPendingCloudSave(user, player, opts));
export const pingServerPresence = (): Promise<void> => loadImpl().then((m) => m.pingServerPresence());
export const savePlayerToCloud = (user: any, player: any, opts?: any): Promise<any> =>
  loadImpl().then((m) => m.savePlayerToCloud(user, player, opts));
export const acknowledgePlayerRaid = (uid: string, lastRaid: any): Promise<void> =>
  loadImpl().then((m) => m.acknowledgePlayerRaid(uid, lastRaid));
export const loadPlayerFromCloud = (user: any): Promise<any | null> =>
  loadImpl().then((m) => m.loadPlayerFromCloud(user));
