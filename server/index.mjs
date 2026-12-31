import express from "express";
import path from "node:path";
import fs from "node:fs";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { createApi } from "./api.mjs";
import { createDevAuth } from "./devAuth.mjs";
import { createStorage } from "./storage/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = path.join(ROOT, "dist");
const DEV_DIR = path.join(ROOT, "dist-dev");

const COMPRESSIBLE_EXT = new Set([".js", ".mjs", ".css", ".html", ".json", ".svg", ".txt", ".xml"]);
const CONTENT_TYPES = {
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};
const COMPRESSED_CACHE = new Map();
const MAX_CACHE_ENTRIES = 128;

export function createCompressedStaticMiddleware(baseDir, immutableAssets = true) {
  const resolvedBase = path.resolve(baseDir);
  return (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    let rawPath;
    try {
      rawPath = decodeURIComponent((req.path || "/").split("?")[0]);
    } catch {
      return next();
    }
    if (!rawPath || rawPath.includes("\0") || rawPath.includes("\\")) return next();
    const ext = path.extname(rawPath).toLowerCase();
    if (!COMPRESSIBLE_EXT.has(ext)) return next();

    const ae = String(req.headers["accept-encoding"] || "");
    const enc = ae.includes("br") ? "br" : ae.includes("gzip") ? "gzip" : null;
    if (!enc) return next();

    const safeRel = path.posix.normalize(rawPath).replace(/^(\.\.\/)+/, "").replace(/^\/+/, "");
    if (!safeRel || safeRel === "." || safeRel.startsWith("..") || safeRel.includes("/../")) return next();
    const fullPath = path.resolve(resolvedBase, safeRel);
    if (!fullPath.startsWith(resolvedBase + path.sep)) return next();

    let stat;
    let realPath;
    try {
      const realBase = fs.realpathSync(resolvedBase);
      realPath = fs.realpathSync(fullPath);
      if (!realPath.startsWith(realBase + path.sep)) return next();
      stat = fs.statSync(realPath);
      if (!stat.isFile() || stat.size < 1024) return next();
    } catch {
      return next();
    }

    const cacheKey = `${realPath}:${stat.mtimeMs}:${enc}`;
    let payload = COMPRESSED_CACHE.get(cacheKey);
    if (!payload) {
      const raw = fs.readFileSync(realPath);
      payload =
        enc === "br"
          ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } })
          : zlib.gzipSync(raw, { level: 9 });
      if (COMPRESSED_CACHE.size >= MAX_CACHE_ENTRIES) {
        const firstKey = COMPRESSED_CACHE.keys().next().value;
        if (firstKey) COMPRESSED_CACHE.delete(firstKey);
      }
      COMPRESSED_CACHE.set(cacheKey, payload);
    }

    res.setHeader("Content-Encoding", enc);
    res.setHeader("Vary", "Accept-Encoding");
    res.setHeader("Content-Type", CONTENT_TYPES[ext] || "application/octet-stream");
    res.setHeader("Content-Length", String(payload.length));
    if (immutableAssets && realPath.includes(`${path.sep}assets${path.sep}`)) {
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    } else {
      res.setHeader("Cache-Control", "no-cache");
    }
    res.status(200).end(req.method === "HEAD" ? undefined : payload);
  };
}

export async function createServer({ storage, engine, env = process.env, serveStatic = true } = {}) {
  engine = engine || (await import("./dist/engine.mjs"));
  if (storage === undefined) storage = await createStorage(env);
  const dev = createDevAuth(env, storage);
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use((req, res, next) => {res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Permissions-Policy": "camera=(), microphone=(), geolocation=()", "X-Permitted-Cross-Domain-Policies": "none", "Cross-Origin-Opener-Policy": "same-origin-allow-popups" }); next();});
  app.use("/api", createApi({ storage, engine, isDevRequest: async (req) => !!(await dev.sessionUser(req)) }));
  app.get("/dev/login", dev.loginPage);
  app.post("/dev/login", express.urlencoded({ extended: false, limit: "4kb" }), dev.login);
  app.post("/dev/logout", dev.logout);
  app.get("/dev/logout", dev.logout);
  app.get("/dev/signup", dev.signupPage);
  app.post("/dev/signup", express.urlencoded({ extended: false, limit: "4kb" }), dev.signup);
  app.get("/dev/phone", dev.phonePage);
  app.post("/dev/phone/request", express.urlencoded({ extended: false, limit: "4kb" }), dev.phoneRequest);
  app.post("/dev/phone/verify", express.urlencoded({ extended: false, limit: "4kb" }), dev.phoneVerify);
  app.post("/dev/account/delete", dev.deleteAccount);
  app.use("/dev", dev.guard, (req, res, next) => { res.set("Cache-Control", "no-store").set("X-Robots-Tag", "noindex, nofollow"); next(); },
    createCompressedStaticMiddleware(DEV_DIR, false),
    express.static(DEV_DIR, { index: false, fallthrough: true }),
    (req, res) => { const f = path.join(DEV_DIR, "index.html"); fs.existsSync(f) ? res.sendFile(f) : res.status(404).send("Tester app not built"); });
  if (serveStatic) {
    app.use(createCompressedStaticMiddleware(PUBLIC_DIR, true));
    app.use(express.static(PUBLIC_DIR, {
      index: false,
      setHeaders: (res, file) => { if (file.includes(`${path.sep}assets${path.sep}`)) res.set("Cache-Control", "public, max-age=31536000, immutable"); else res.set("Cache-Control", "no-cache"); },
    }));
    app.get("*", (req, res) => { res.set("Cache-Control", "no-cache"); res.sendFile(path.join(PUBLIC_DIR, "index.html")); });
  }
  return { app, storage, dev };
}
function isMainModule() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}
if (isMainModule()) {
  createServer()
    .then(({ app, storage, dev }) => {
      const port = Number(process.env.PORT) || 3000;
      app.listen(port, "0.0.0.0", () =>
        console.log(`[ge-v2] listening on ${port} · storage=${storage?.name || "not-configured"} · dev=${dev.configured ? "on" : "not-configured"}`)
      );
    })
    .catch((err) => {
      console.error("[ge-v2] standalone server start error:", err);
      process.exit(1);
    });
}

