import fs from "node:fs";
import path from "node:path";
import { createMemoryStorage } from "./memory.mjs";
export function createFileStorage(filePath = path.resolve(process.cwd(), ".data", "ge-store.json")) {
  const mem = createMemoryStorage();
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {for (const [k, v] of Object.entries(parsed)) {mem._data.set(k, v);}}
    }
  } catch (e) {console.warn("[storage:file] Could not read existing store file, starting fresh:", e?.message || e);}
  let flushTimer = null;
  let writing = false;
  let dirty = false;
  const flushSync = () => {
    if (flushTimer) {clearTimeout(flushTimer); flushTimer = null;}
    if (!dirty && writing) return;
    writing = true;
    try {
      const obj = Object.fromEntries(mem._data.entries());
      const tmp = `${filePath}.${process.pid}.tmp`;
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      fs.writeFileSync(tmp, JSON.stringify(obj), { encoding: "utf8", mode: 0o600 });
      fs.renameSync(tmp, filePath);
      try { fs.chmodSync(filePath, 0o600); } catch {}
      dirty = false;
    } catch (e) {console.error("[storage:file] Failed to persist store:", e?.message || e);} finally {writing = false;}
  };
  const scheduleFlush = () => {
    dirty = true;
    if (flushTimer) return;
    flushTimer = setTimeout(() => {flushTimer = null; flushSync();}, 150);
  };
  if (typeof process !== "undefined" && process.once) {process.once("beforeExit", flushSync);}
  return {
    name: "file",
    durable: true,
    verifyIdToken: mem.verifyIdToken,
    get: mem.get,
    list: mem.list,
    async add(c, i, d) {await mem.add(c, i, d); flushSync();},
    async create(c, i, d) {
      const ok = await mem.create(c, i, d);
      if (ok) flushSync();
      return ok;
    },
    async del(c, i) {await mem.del(c, i); flushSync();},
    async tx(fn) {
      const res = await mem.tx(fn);
      scheduleFlush();
      return res;
    },
    flush: flushSync,
    _data: mem._data,
  };
}
