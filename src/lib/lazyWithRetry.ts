import React, { lazy } from "react";

export function isChunkLoadFailure(err: unknown): boolean {
  const msg = String((err as any)?.message || err || "");
  return (
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("Outdated Optimize Dep")
  );
}

export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  { reloadOnFailure = true }: { reloadOnFailure?: boolean } = {}
): React.LazyExoticComponent<T> {
  return lazy(() =>
    factory().catch(
      (firstErr) =>
        new Promise<{ default: T }>((resolve, reject) => {
          setTimeout(() => {
            factory().then(resolve, (secondErr) => {
              if (reloadOnFailure && typeof window !== "undefined" && isChunkLoadFailure(secondErr || firstErr)) {
                try {
                  const key = "ge_app_chunk_reload_at";
                  const last = Number(sessionStorage.getItem(key) || 0);
                  const now = Date.now();
                  if (!last || now - last > 8000) {
                    sessionStorage.setItem(key, String(now));
                    window.location.reload();
                    return;
                  }
                } catch {}
              }
              reject(secondErr);
            });
          }, 400);
        })
    )
  );
}
