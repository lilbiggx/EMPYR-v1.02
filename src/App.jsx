import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import { useTheme } from "./components/ThemeProvider";
import { isChunkLoadFailure, lazyWithRetry } from "./lib/lazyWithRetry";

const AppContent = lazyWithRetry(() => import("./components/AppContent"));

const Loading = () => (
  <div className="flex h-viewport-full items-center justify-center bg-ink" data-testid="app-loading">
    <div className="font-display text-2xl uppercase tracking-widest text-gold">Loading turf...</div>
  </div>
);

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : String(error || "Unexpected error"),
    };
  }
  componentDidCatch(error) {
    console.error("AppErrorBoundary caught error:", error);
    if (typeof window !== "undefined" && isChunkLoadFailure(error)) {
      try {
        const key = "ge_app_chunk_reload_at";
        const last = Number(sessionStorage.getItem(key) || 0);
        const now = Date.now();
        if (!last || now - last > 5000) {
          sessionStorage.setItem(key, String(now));
          window.location.reload();
        }
      } catch {}
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-viewport-full flex-col items-center justify-center gap-4 bg-ink p-6 text-center text-zinc-100">
          <div className="font-display text-xl uppercase tracking-wider text-gold">Recovered Safely</div>
          <p className="max-w-sm text-xs text-zinc-400">
            A display hiccup was intercepted before it could affect your syndicate save. Resume or reload below.
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="btn-press border border-gold/60 bg-gold/15 px-4 py-2.5 font-display text-sm uppercase tracking-wider text-gold"
            >
              Resume Game
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-press bg-gold px-5 py-2.5 font-display text-sm uppercase tracking-wider text-ink"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return (
    <AppErrorBoundary>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || undefined}>
        <Toaster
          theme={isDark ? "dark" : "light"}
          position="top-center"
          offset="calc(env(safe-area-inset-top, 0px) + 104px)"
          style={{ zIndex: 200 }}
          toastOptions={{
            style: {
              borderRadius: "6px",
              background: isDark ? "#1C150F" : "#FEFAF2",
              border: isDark ? "1px solid #3D2E21" : "1px solid #CCB896",
              boxShadow: "none",
              color: isDark ? "#F5ECDC" : "#1D150F",
              fontFamily: '"Manrope", system-ui, sans-serif',
              fontWeight: 700,
            },
          }}
        />
        <Suspense fallback={<Loading />}>
          <AppContent />
        </Suspense>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
