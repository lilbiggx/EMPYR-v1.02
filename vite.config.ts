import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// v2 builds:
//   npm run build:game  -> dist/      public game, mode "production": __GE_TEST_TOOLS__ = false, so Test Tools, presets,
//                                    value overrides and the clock warp are dead code and tree-shaken out.
//   npm run build:dev   -> dist-dev/  tester app served at /dev behind the server's tester login: Test Tools ON.
// No localStorage flag or URL parameter can turn Test Tools on in the public game.
export default defineConfig(({ mode, command }) => {
  const devApp = mode === "devapp";
  const testTools = devApp || mode === "development" || mode === "test";
  if (command === "build" && process.env.NODE_ENV !== "production") {
    process.env.NODE_ENV = "production";
  }
  return {
    base: devApp ? "/dev/" : "/",
    define: {
      __GE_TEST_TOOLS__: JSON.stringify(testTools),
      ...(command === "build" ? { "process.env.NODE_ENV": JSON.stringify("production") } : {}),
    },
    plugins: [react()],
    resolve: {
      alias: { "@": path.resolve(__dirname, "./src") },
      dedupe: ["react", "react-dom", "three"],
    },
    optimizeDeps: {
      entries: [],
      noDiscovery: true,
      holdUntilCrawlEnd: false,
      esbuildOptions: {
        sourcemap: false,
      },
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "react-router-dom",
        "zustand",
        "zustand/middleware",
        "zustand/react/shallow",
        "lucide-react",
        "sonner",
        "clsx",
        "tailwind-merge",
        "firebase/app",
        "firebase/auth",
        "firebase/firestore/lite",
        "@radix-ui/react-dialog",
        "three",
        "three/addons/utils/BufferGeometryUtils.js",
        "three/examples/jsm/controls/MapControls.js",
        "three/examples/jsm/environments/RoomEnvironment.js",
        "three/examples/jsm/utils/BufferGeometryUtils.js",
        "@react-three/fiber",
        "d3",
      ],
    },
    esbuild: {
      drop: devApp ? [] : ["console", "debugger"],
      legalComments: "none",
    },
    build: {
      outDir: devApp ? "dist-dev" : "dist",
      emptyOutDir: true,
      target: "es2020",
      minify: "esbuild",
      cssMinify: true,
      modulePreload: { polyfill: false },
      reportCompressedSize: false,
      chunkSizeWarningLimit: 1600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (id.includes("three") || id.includes("@react-three")) {
                return "vendor-three";
              }
              if (id.includes("firebase")) {
                return "vendor-firebase";
              }
              if (id.includes("/d3-") || id.includes("/d3/")) {
                return "vendor-charts";
              }
              if (id.includes("lucide-react")) {
                return "vendor-icons";
              }
              if (id.includes("react-dom") || id.includes("react-router") || id.includes("/react/") || id.includes("scheduler") || id.includes("zustand")) {
                return "vendor-react";
              }
              return;
            }
            if (id.includes("/src/engine/gameEngine.ts") || id.includes("/src/data/gameData.ts")) {
              return "game-engine";
            }
          },
        },
      },
    },
    server: { host: "0.0.0.0", port: 3000, allowedHosts: true, hmr: false, ws: false },
    preview: { host: "0.0.0.0", port: 3000, allowedHosts: true },
  };
});
