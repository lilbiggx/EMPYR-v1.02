import React, { Suspense, useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";
import { toast } from "sonner";
import { useGame } from "../store/game";
import { ConfirmProvider } from "./game/ConfirmContext";
import { getTestToolsEnabled, syncTestToolEngineBinding, useTestToolsEnabled } from "../lib/devMode";
import { lazyWithRetry } from "../lib/lazyWithRetry";

syncTestToolEngineBinding(getTestToolsEnabled());

const DevBanner = () => {
  const testToolsOn = useTestToolsEnabled();
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!testToolsOn || import.meta.env.BASE_URL === "/") return null;
  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    const r = await fetch("/dev/account/delete", { method: "POST", credentials: "same-origin" })
      .then((x) => x.json())
      .catch(() => ({}));
    if (r?.ok) window.location.href = "/dev/phone";
    else {
      setConfirmDelete(false);
      toast.error(r?.error || "Couldn't delete the account");
    }
  };
  return (
    <div
      className="fixed left-0 right-0 top-0 z-[200] flex items-center justify-center gap-3 bg-blood px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white"
      data-testid="dev-banner"
    >
      Tester app · Test Tools on · saves go to dev_users{" "}
      <a href="/dev/logout" className="underline" data-testid="dev-logout">
        Sign out
      </a>
      <button
        type="button"
        className="underline"
        data-testid="dev-delete-account"
        onClick={handleDelete}
      >
        {confirmDelete ? "Confirm delete?" : "Delete account"}
      </button>
      {confirmDelete && (
        <button type="button" className="underline opacity-80" onClick={() => setConfirmDelete(false)}>
          Cancel
        </button>
      )}
    </div>
  );
};

const Game = lazyWithRetry(() => import("../pages/Game"));
const Onboarding = lazyWithRetry(() => import("../pages/Onboarding"));

const Loading = () => (
  <div className="flex h-viewport-full items-center justify-center bg-ink" data-testid="app-loading">
    <div className="font-display text-2xl uppercase tracking-widest text-gold">Loading turf...</div>
  </div>
);

function Home() {
  const hasPlayer = useGame((s) => Boolean(s.player));
  const loaded = useGame((s) => s.loaded);
  const load = useGame((s) => s.load);
  const authChecked = useGame((s) => s.authChecked);
  const cloudSyncing = useGame((s) => s.cloudSyncing);
  useEffect(() => {
    if (!loaded) load();
  }, [loaded, load]);
  if (!loaded || !authChecked || cloudSyncing) return <Loading />;
  if (!hasPlayer) {
    return (
      <Suspense fallback={<Loading />}>
        <Onboarding />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={<Loading />}>
      <Game />
    </Suspense>
  );
}

function RequireGoogleAuth({ children }) {
  const loaded = useGame((s) => s.loaded);
  const load = useGame((s) => s.load);
  const authChecked = useGame((s) => s.authChecked);
  const cloudSyncing = useGame((s) => s.cloudSyncing);
  useEffect(() => {
    if (!loaded) load();
  }, [loaded, load]);
  if (!loaded || !authChecked || cloudSyncing) return <Loading />;
  return children;
}

export default function AppContent() {
  useEffect(() => {
    let cleanup;
    let cancelled = false;
    import("../lib/sound")
      .then((m) => {
        if (!cancelled) cleanup = m.initSoundEngine();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (typeof cleanup === "function") cleanup();
    };
  }, []);

  return (
    <ConfirmProvider>
      <DevBanner />
      <div className="w-full max-w-[100vw] min-h-viewport-full flex flex-col items-stretch justify-start bg-ink overflow-x-hidden">
        <div className="w-full min-h-viewport-full flex flex-col relative">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route
              path="/onboarding"
              element={
                <RequireGoogleAuth>
                  <Suspense fallback={<Loading />}>
                    <Onboarding />
                  </Suspense>
                </RequireGoogleAuth>
              }
            />
            <Route
              path="/game"
              element={
                <RequireGoogleAuth>
                  <Suspense fallback={<Loading />}>
                    <Game />
                  </Suspense>
                </RequireGoogleAuth>
              }
            />
            <Route path="*" element={<Home />} />
          </Routes>
        </div>
      </div>
    </ConfirmProvider>
  );
}
