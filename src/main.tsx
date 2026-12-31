import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import { ThemeProvider } from "./components/ThemeProvider";
if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => {
    const msg = String(event?.message || "");
    if (msg.includes("ResizeObserver loop") || msg.includes("Script error")) {event.preventDefault(); return;}
    console.error("Global error intercepted:", event.error || msg);
  });
  window.addEventListener("unhandledrejection", (event) => {
    const msg = String((event?.reason as any)?.message || event?.reason || "");
    if (msg.includes("ResizeObserver") || msg.includes("AbortError") || msg.includes("WebSocket")) {event.preventDefault(); return;}
    console.error("Unhandled rejection intercepted:", event.reason);
  });
}
ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode> <ThemeProvider> <App /> </ThemeProvider> </React.StrictMode>);
if (typeof window !== "undefined" && "serviceWorker" in navigator && import.meta.env.BASE_URL === "/") {
  if (import.meta.env.DEV && "caches" in window) {caches .keys() .then((keys) => Promise.all(keys.filter((k) => k !== "uw-shell-v6").map((k) => caches.delete(k)))) .catch(() => {});}
  window.addEventListener("load", () => {
    navigator.serviceWorker .register("/sw.js", { scope: "/" }) .then((reg) => {reg.update().catch(() => {});}) .catch((err) => console.warn("Service worker registration failed:", err));
  });
}
