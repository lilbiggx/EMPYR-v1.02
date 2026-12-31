const CACHE = "empyr-shell-v7"; // v2: /dev and Vite dev modules are never cached
const SHELL = ["/", "/manifest.json", "/assets/aistudio/1798216917019_3a66121e.jpg"];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

// In-memory queue of scheduled offline notifications
let scheduledAlarms = [];
let alarmTimers = new Map();

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (
    req.method !== "GET" ||
    url.pathname.startsWith("/api") ||
    url.pathname.startsWith("/dev") ||
    url.pathname.startsWith("/node_modules/") ||
    url.pathname.startsWith("/src/") ||
    url.pathname.startsWith("/@") ||
    url.pathname.includes("hot-update") ||
    url.pathname.startsWith("/ws") ||
    url.pathname.startsWith("/sockjs")
  ) {
    return;
  }
  const cacheable = url.origin === self.location.origin || FONT_HOSTS.includes(url.hostname);
  if (!cacheable) return;

  // Network first, cached copy when offline
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || (req.mode === "navigate" ? caches.match("/") : Response.error())))
  );
});

function sanitizeRelativeUrl(raw) {
  if (typeof raw !== "string") return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) return "/";
  return trimmed.slice(0, 200);
}

// Helper: Show rich game notification with sound, vibration, and actions
async function dispatchNotification(title, options = {}) {
  const defaultOptions = {
    icon: "/assets/aistudio/1798216917019_3a66121e.jpg",
    badge: "/assets/aistudio/1798216917019_3a66121e.jpg",
    vibrate: [200, 100, 200, 100, 300],
    tag: options.tag || "uw_alert",
    renotify: true,
    data: { url: sanitizeRelativeUrl(options.data?.url) },
  };

  const finalOptions = { ...defaultOptions, ...options, data: { ...(options.data || {}), url: sanitizeRelativeUrl(options.data?.url) } };
  return self.registration.showNotification(title, finalOptions);
}

// Check and trigger any overdue alarms
function checkPendingAlarms() {
  const now = Date.now();
  const remaining = [];

  for (const alarm of scheduledAlarms) {
    if (alarm.triggerAtMs <= now + 500) {
      const pendingTimer = alarmTimers.get(alarm.id);
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        alarmTimers.delete(alarm.id);
      }
      dispatchNotification(alarm.title, {
        body: alarm.body,
        tag: alarm.tag || "uw_event",
        data: alarm.data || { url: "/" },
      }).catch((err) => console.warn("[SW] Notification dispatch failed:", err));
    } else {
      remaining.push(alarm);
    }
  }

  scheduledAlarms = remaining;
}

// Set up setTimeout for upcoming events (fires while worker stays active)
function scheduleTimers(events) {
  for (const [, timerId] of alarmTimers.entries()) {
    clearTimeout(timerId);
  }
  alarmTimers.clear();

  const now = Date.now();
  const seenIds = new Set();
  const deduped = [];
  for (const ev of Array.isArray(events) ? events : []) {
    if (!ev || !ev.id || seenIds.has(ev.id)) continue;
    seenIds.add(ev.id);
    deduped.push(ev);
  }
  scheduledAlarms = deduped;

  const hasShowTrigger =
    typeof Notification !== "undefined" &&
    Notification.prototype &&
    "showTrigger" in Notification.prototype &&
    typeof TimestampTrigger !== "undefined";

  for (const ev of scheduledAlarms) {
    const delay = Math.max(0, ev.triggerAtMs - now);

    if (hasShowTrigger) {
      try {
        self.registration.showNotification(ev.title, {
          body: ev.body,
          icon: "/assets/aistudio/1798216917019_3a66121e.jpg",
          badge: "/assets/aistudio/1798216917019_3a66121e.jpg",
          tag: ev.tag || "uw_scheduled",
          renotify: true,
          data: ev.data || { url: "/" },
          showTrigger: new TimestampTrigger(ev.triggerAtMs),
        });
        continue;
      } catch (err) {
        // Fallback to in-worker timer
      }
    }

    if (delay <= 24 * 3600 * 1000) {
      const timerId = setTimeout(() => {
        alarmTimers.delete(ev.id);
        scheduledAlarms = scheduledAlarms.filter((item) => item.id !== ev.id);
        dispatchNotification(ev.title, {
          body: ev.body,
          tag: ev.tag || "uw_scheduled",
          data: ev.data || { url: "/" },
        }).catch(() => {});
      }, delay);
      alarmTimers.set(ev.id, timerId);
    }
  }
}

// Background push notification event from server/push provider
self.addEventListener("push", (e) => {
  let data = {
    title: "EMPYR",
    body: "Action on your turf! Check your operations, boss.",
    tag: "uw_push",
    url: "/",
  };

  if (e.data) {
    try {
      const json = e.data.json();
      data = { ...data, ...json };
    } catch (err) {
      try {
        data.body = e.data.text() || data.body;
      } catch (e2) {}
    }
  }

  e.waitUntil(
    dispatchNotification(data.title, {
      body: data.body,
      tag: data.tag,
      icon: data.icon || "/assets/aistudio/1798216917019_3a66121e.jpg",
      badge: "/assets/aistudio/1798216917019_3a66121e.jpg",
      data: { url: data.url || "/" },
    })
  );
});

// Periodic background sync (if browser supports periodicSync API)
self.addEventListener("periodicsync", (e) => {
  if (e.tag === "uw-offline-check") {
    e.waitUntil(Promise.resolve(checkPendingAlarms()));
  }
});

// Communication with client pages (schedule offline events, cancel, or run test)
self.addEventListener("message", (e) => {
  const msg = e.data;
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "SCHEDULE_OFFLINE_NOTIFICATIONS") {
    scheduleTimers(msg.events || []);
  } else if (msg.type === "TEST_NOTIFICATION") {
    const delay = msg.delayMs || 5000;
    setTimeout(() => {
      dispatchNotification(msg.title || "Accra Street Ping!", {
        body: msg.body || "Turf alert confirmed! Push notifications are working while you are away.",
        tag: "uw_test_alert",
        data: { url: "/?tab=more&moreTab=settings" },
      }).catch((err) => console.warn("[SW] Test notification error:", err));
    }, delay);
  } else if (msg.type === "CANCEL_NOTIFICATIONS") {
    for (const [, timerId] of alarmTimers.entries()) {
      clearTimeout(timerId);
    }
    alarmTimers.clear();
    scheduledAlarms = [];
  }
});

// Notification click handler: opens or focuses the game window and navigates to the target tab
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const targetUrl = sanitizeRelativeUrl(e.notification.data?.url);

  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // If a window is already open, focus it and tell it to navigate
      for (const client of clientList) {
        if ("focus" in client) {
          client.postMessage({ type: "NAVIGATE_TO", url: targetUrl });
          return client.focus();
        }
      }
      // If no window is currently open, open a new one with the target URL
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
