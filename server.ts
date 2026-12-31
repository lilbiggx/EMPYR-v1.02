import path from "node:path";
import fs from "node:fs";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { createServer as createGameServer } from "./server/index.mjs";
import { createStorage } from "./server/storage/index.mjs";
const FIREBASE_SECRET_FILE = "/etc/secrets/firebase-service-account.json";
function resolveServerEnv(baseEnv: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  if (
    !baseEnv.FIREBASE_SERVICE_ACCOUNT && !baseEnv.FIREBASE_SERVICE_ACCOUNT_B64
  ) {
    const secretPath = baseEnv.FIREBASE_SERVICE_ACCOUNT_FILE || FIREBASE_SECRET_FILE;
    if (secretPath && fs.existsSync(secretPath)) {
      try {const raw = fs.readFileSync(secretPath, "utf8").trim(); if (raw) {return { ...baseEnv, FIREBASE_SERVICE_ACCOUNT: raw };}} catch (e: any) {console.error("[ge-v2] failed to read Firebase secret file:", e?.message || e);}
    }
  }
  return baseEnv;
}
function resolvePort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith("--port=")) {
      const n = Number(a.slice("--port=".length));
      if (Number.isFinite(n) && n > 0) return n;
    } else if ((a === "--port" || a === "-p") && args[i + 1]) {
      const n = Number(args[i + 1]);
      if (Number.isFinite(n) && n > 0) return n;
    } else if (/^\d{4,5}$/.test(a)) {
      const n = Number(a);
      if (n >= 1024 && n <= 65535) return n;
    }
  }
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  if (Number.isFinite(nginxPort) && nginxPort > 0 && envPort === nginxPort) {
    return Number(process.env.DEFAULT_APP_PORT) || 3000;
  }
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = resolvePort();
const isProd = process.env.NODE_ENV === "production";
function isDistEngineFresh(distPath: string): boolean {
  if (!fs.existsSync(distPath)) return false;
  try {
    const distMtime = fs.statSync(distPath).mtimeMs;
    const sources = [
      path.join(__dirname, "server", "engine-entry.ts"),
      path.join(__dirname, "src", "engine", "gameEngine.ts"),
      path.join(__dirname, "src", "engine", "rivalEventCatalog.ts"),
      path.join(__dirname, "src", "data", "gameData.ts"),
    ];
    return sources.every((src) => !fs.existsSync(src) || fs.statSync(src).mtimeMs <= distMtime);
  } catch {
    return false;
  }
}
export async function startServer() {
  let activeApp: any = null;
  let activeVite: any = null;
  let initPromise: Promise<any> | null = null;
  const ensureInit = () => {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      const serverEnv = resolveServerEnv(process.env);
      const distEnginePath = path.join(__dirname, "server", "dist", "engine.mjs");
      const useDistEngine = isProd ? fs.existsSync(distEnginePath) : isDistEngineFresh(distEnginePath);
      const [storage, engine, vite] = await Promise.all([
        createStorage(serverEnv),
        useDistEngine ? import("./server/dist/engine.mjs") : import("./server/engine-entry.ts"),
        !isProd
          ? import("vite").then(({ createServer: createViteServer }) =>
              createViteServer({ server: { middlewareMode: true, allowedHosts: true, hmr: false, ws: false }, appType: "spa" })
            )
          : Promise.resolve(null),
      ]);
      activeVite = vite;
      const { app, dev } = await createGameServer({ storage, engine, env: serverEnv, serveStatic: isProd });
      if (!isProd && vite) {
        app.use(vite.middlewares);
        app.use("*", async (req, res, next) => {
          if (req.originalUrl.startsWith("/api/")) {
            return res.status(404).json({ error: "Endpoint not found" });
          }
          try {
            const url = req.originalUrl;
            let template = fs.readFileSync(path.resolve(__dirname, "index.html"), "utf-8");
            template = await vite.transformIndexHtml(url, template);
            res.status(200).set({ "Content-Type": "text/html" }).end(template);
          } catch (e) {
            if (e instanceof Error) vite.ssrFixStacktrace(e);
            next(e);
          }
        });
        app.use((err: any, _req: any, res: any, next: any) => {
          if (res.headersSent) return next(err);
          const status = typeof err?.status === "number" ? err.status : 500;
          console.error("[ge-v2] dev request error:", err?.message || err);
          res.status(status).json({ error: err?.message || "Internal dev server error" });
        });
      }
      activeApp = app;
      console.log(`[ge-v2] ready on ${PORT} · storage=${storage?.name || "memory"} · dev=${dev?.configured ? "on" : "not-configured"} · mode=${isProd ? "production" : "development"}`);
      return app;
    })();
    return initPromise;
  };
  const srv = http.createServer(async (req, res) => {
    const pathname = (req.url || "/").split("?")[0];
    if (!activeApp && pathname === "/api/health") {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ok: true, booting: true, time: new Date().toISOString() }));
      return;
    }
    if (!activeApp && req.method === "HEAD" && (pathname === "/" || pathname === "/index.html")) {
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/html");
      res.end();
      return;
    }
    try {
      const app = activeApp || (await ensureInit());
      app(req, res);
    } catch (err: any) {
      console.error("[ge-v2] startup handler error:", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "Server initialization failed" }));
      }
    }
  });
  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
      await activeVite?.close?.();
    } catch {}
    srv.closeAllConnections?.();
    srv.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
  srv.on("error", (err) => {
    console.error("[ge-v2] HTTP server error:", err);
    process.exit(1);
  });
  await new Promise<void>((resolve) => {
    srv.listen(PORT, "0.0.0.0", () => {
      console.log(`[ge-v2] listening on ${PORT}`);
      resolve();
    });
  });
  await ensureInit();
  return srv;
}
function isMainEntry(): boolean {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}
if (isMainEntry()) {
  startServer().catch((err) => {
    console.error("Server start error:", err);
    process.exit(1);
  });
}

