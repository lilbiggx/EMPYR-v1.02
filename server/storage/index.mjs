import fs from "node:fs";
import { createFirestoreStorage, DEFAULT_FIREBASE_SECRET_FILE } from "./firestore.mjs";
import { createMemoryStorage } from "./memory.mjs";
import { createFileStorage } from "./file.mjs";
export async function createStorage(env = process.env) {
  const kind = (env.STORAGE_ADAPTER || "").toLowerCase();
  if (kind === "memory") return createMemoryStorage();
  if (kind === "none" || kind === "null") return null;
  if (kind === "file") return createFileStorage(env.FILE_STORAGE_PATH);
  const secretFile = env.FIREBASE_SERVICE_ACCOUNT_FILE || DEFAULT_FIREBASE_SECRET_FILE;
  const hasSecretFile = Boolean(secretFile && fs.existsSync(secretFile));
  if (
    env.FIREBASE_SERVICE_ACCOUNT || env.FIREBASE_SERVICE_ACCOUNT_B64 || env.GOOGLE_APPLICATION_CREDENTIALS || hasSecretFile
  ) {try { return await createFirestoreStorage(env); } catch (e) { console.error("[storage] Firestore admin failed to start:", e?.message || e); }}
  return createFileStorage(env.FILE_STORAGE_PATH);
}
