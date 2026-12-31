import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Linter } from "eslint";

const BROWSER_GLOBALS = {
  window: "readonly",
  document: "readonly",
  navigator: "readonly",
  location: "readonly",
  history: "readonly",
  localStorage: "readonly",
  sessionStorage: "readonly",
  console: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  setInterval: "readonly",
  clearInterval: "readonly",
  requestAnimationFrame: "readonly",
  cancelAnimationFrame: "readonly",
  queueMicrotask: "readonly",
  performance: "readonly",
  fetch: "readonly",
  Request: "readonly",
  Response: "readonly",
  Headers: "readonly",
  URL: "readonly",
  URLSearchParams: "readonly",
  FormData: "readonly",
  Blob: "readonly",
  File: "readonly",
  FileReader: "readonly",
  AbortController: "readonly",
  AbortSignal: "readonly",
  Event: "readonly",
  CustomEvent: "readonly",
  EventTarget: "readonly",
  EventSource: "readonly",
  WebSocket: "readonly",
  Audio: "readonly",
  AudioContext: "readonly",
  webkitAudioContext: "readonly",
  Image: "readonly",
  HTMLCanvasElement: "readonly",
  HTMLElement: "readonly",
  ResizeObserver: "readonly",
  IntersectionObserver: "readonly",
  MutationObserver: "readonly",
  MediaQueryList: "readonly",
  Notification: "readonly",
  Worker: "readonly",
  DOMParser: "readonly",
  XMLSerializer: "readonly",
  TextEncoder: "readonly",
  TextDecoder: "readonly",
  atob: "readonly",
  btoa: "readonly",
  crypto: "readonly",
  structuredClone: "readonly",
  alert: "readonly",
  confirm: "readonly",
  prompt: "readonly",
  getComputedStyle: "readonly",
  matchMedia: "readonly",
  devicePixelRatio: "readonly",
  innerWidth: "readonly",
  innerHeight: "readonly",
  screen: "readonly",
  Intl: "readonly",
  process: "readonly",
  __GE_TEST_TOOLS__: "readonly",
  React: "readonly",
};

function walkJsFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".build") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJsFiles(full, out);
    else if (/\.(jsx|js)$/.test(entry.name)) out.push(full);
  }
  return out;
}

export function findUndefinedRefErrors(rootDir = process.cwd()) {
  const linter = new Linter({ configType: "flat" });
  const files = walkJsFiles(path.join(rootDir, "src"));
  const errors = [];

  const config = [
    {
      files: ["**/*.js", "**/*.jsx"],
      linterOptions: {
        noInlineConfig: true,
      },
      languageOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        parserOptions: {
          ecmaFeatures: { jsx: true },
        },
        globals: BROWSER_GLOBALS,
      },
      rules: {
        "no-undef": "error",
      },
    },
  ];

  for (const file of files) {
    const code = fs.readFileSync(file, "utf8");
    const messages = linter.verify(code, config, { filename: file });
    for (const msg of messages) {
      if (msg.severity === 2) {
        const rel = path.relative(rootDir, file);
        errors.push(`${rel}:${msg.line}:${msg.column} [${msg.ruleId || "syntax"}] ${msg.message}`);
      }
    }
  }

  return errors;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const errors = findUndefinedRefErrors();
  if (errors.length > 0) {
    for (const err of errors) console.error(err);
    process.exit(1);
  }
}
