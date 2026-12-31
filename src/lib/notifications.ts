export interface NotificationPreferences {
  enabled: boolean;
  rival_raids: boolean;
  laundering: boolean;
  heists: boolean;
  production: boolean;
  heat: boolean;
  city_events: boolean;
  energy: boolean;
  daily: boolean;
}
export type NotificationCategory = keyof Omit<NotificationPreferences, "enabled">;
const PREFS_STORAGE_KEY = "uw_notification_preferences_v1";
export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {enabled: true, rival_raids: true, laundering: true, heists: true, production: true, heat: true, city_events: true, energy: true, daily: true,};
let lastScheduledSignature = "";
let heatWarningAnchorMs: number | null = null;
let dailyReminderAnchorMs: number | null = null;
let dailyReminderDayKey = "";
async function getSwRegistration(timeoutMs = 800): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing) return existing;
    const reg = await Promise.race<ServiceWorkerRegistration | null>([navigator.serviceWorker.ready, new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),]);
    return reg || null;
  } catch {return null;}
}
export function getNotificationPrefs(): NotificationPreferences {
  if (typeof window === "undefined") return DEFAULT_NOTIFICATION_PREFS;
  try {const raw = localStorage.getItem(PREFS_STORAGE_KEY); if (raw) {return { ...DEFAULT_NOTIFICATION_PREFS, ...JSON.parse(raw) };}} catch (e) {console.warn("Failed to load notification preferences:", e);}
  return DEFAULT_NOTIFICATION_PREFS;
}
export function saveNotificationPrefs(
  prefs: Partial<NotificationPreferences>
): NotificationPreferences {
  const current = getNotificationPrefs();
  const updated = { ...current, ...prefs };
  if (typeof window !== "undefined") {try {localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(updated));} catch (e) {console.warn("Failed to save notification preferences:", e);}}
  if (!updated.enabled) {cancelScheduledNotifications();}
  return updated;
}
export function isPushSupported(): boolean {if (typeof window === "undefined") return false; return "Notification" in window;}
export function getNotificationStatus(): "granted" | "denied" | "default" | "unsupported" {if (typeof window === "undefined" || !("Notification" in window)) {return "unsupported";} return Notification.permission;}
export async function requestNotificationPermission(): Promise< "granted" | "denied" | "default" | "unsupported" > {
  if (!isPushSupported()) return "unsupported";
  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const prefs = getNotificationPrefs();
      if (!prefs.enabled) {saveNotificationPrefs({ enabled: true });}
      sendNotification("Alerts Enabled: Underworld Accra", {
        body: "Chale, your enforcers will ping your device whenever rivals raid, batches finish, or city events hit!",
        tag: "uw_welcome",
        data: { url: "/?tab=empire" },
      });
      getSwRegistration(1500) .then((reg: any) => {if (reg && "periodicSync" in reg) {reg.periodicSync .register("uw-offline-check", { minInterval: 15 * 60 * 1000 }) .catch(() => {});}}) .catch(() => {});
    }
    return permission;
  } catch (e) {console.error("Failed to request notification permission:", e); return getNotificationStatus();}
}
function sanitizeRelativeUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\") || /[\r\n\0]/.test(trimmed)) {
    return null;
  }
  return trimmed.slice(0, 200);
}
export async function sendNotification(
  title: string,
  options: NotificationOptions = {},
  category?: NotificationCategory
) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  const prefs = getNotificationPrefs();
  if (!prefs.enabled) return;
  if (category && prefs[category] === false) return;
  const safeUrl = sanitizeRelativeUrl((options.data as any)?.url);
  const safeData = options.data && typeof options.data === "object"
    ? { ...(options.data as Record<string, any>), url: safeUrl || "/" }
    : options.data;
  const defaultOptions: NotificationOptions = {icon: "/assets/aistudio/1798216917019_3a66121e.jpg", badge: "/assets/aistudio/1798216917019_3a66121e.jpg", ...options, ...(safeData !== undefined ? { data: safeData } : {}),};
  try {
    const reg = await getSwRegistration(650);
    if (reg && reg.showNotification) {return await reg.showNotification(title, defaultOptions);}
    const n = new Notification(title, defaultOptions);
    n.onclick = () => {
      window.focus();
      n.close();
      if (safeUrl && typeof window !== "undefined") {window.location.href = safeUrl;}
    };
  } catch (e) {console.warn("Could not dispatch notification directly:", e);}
}
export function cancelScheduledNotifications() {
  lastScheduledSignature = "";
  heatWarningAnchorMs = null;
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  getSwRegistration(500) .then((reg) => {if (reg?.active) {reg.active.postMessage({ type: "CANCEL_NOTIFICATIONS" });}}) .catch(() => {});
}
export interface ScheduledOfflineEvent {
  id: string;
  title: string;
  body: string;
  triggerAtMs: number;
  tag: string;
  data: { url: string; [key: string]: any };
}
function readAssassinSchoolCells(player: any): Array<{ contractId?: string; end?: number }> {
  const cells = player?.side_businesses?.assassins_school?.cells;
  return Array.isArray(cells) ? cells : [];
}
function readStreamingStudios(player: any): Array<{ formatId?: string; end?: number }> {
  const studios = player?.side_businesses?.streaming?.studios;
  return Array.isArray(studios) ? studios : [];
}
function readChurchSanctuaries(player: any): Array<{ serviceId?: string; end?: number }> {
  const sanctuaries = player?.side_businesses?.church?.sanctuaries;
  return Array.isArray(sanctuaries) ? sanctuaries : [];
}
export function scheduleOfflineNotifications(
  player: any,
  opts: { force?: boolean } = {}
) {
  if (!isPushSupported() || Notification.permission !== "granted") return;
  const prefs = getNotificationPrefs();
  if (!prefs.enabled) {cancelScheduledNotifications(); return;}
  if (!player) return;
  const nowSec = Date.now() / 1000;
  const events: ScheduledOfflineEvent[] = [];
  if (prefs.laundering && Array.isArray(player.batches)) {
    for (const b of player.batches) {
      if (b?.end && b.end > nowSec) {
        const cleanAmt = Math.round(b.clean || b.out || b.amount || 0);
        events.push({
          id: `batch_${b.id}`,
          title: "Laundering Complete!",
          body: `GH₵${cleanAmt.toLocaleString()} clean cash is washed and ready at your front!`,
          triggerAtMs: Math.round(b.end * 1000),
          tag: `launder_${b.id}`,
          data: { url: "/?tab=empire&focus=fronts" },
        });
      }
    }
  }
  if (prefs.production) {
    if (Array.isArray(player.methlab?.benches)) {
      player.methlab.benches.forEach((bench: any, idx: number) => {
        if (bench?.productId && bench.end && bench.end > nowSec) {
          events.push({
            id: `methlab_${idx}`,
            title: "Lab Batch Finished!",
            body: `Lab bench #${idx + 1} finished cooking. Claim your batch from the stash.`,
            triggerAtMs: Math.round(bench.end * 1000),
            tag: `methlab_${idx}`,
            data: { url: "/?tab=methlab" },
          });
        }
      });
    }
    if (Array.isArray(player.music_studio?.booths)) {
      player.music_studio.booths.forEach((booth: any, idx: number) => {
        if (booth?.trackId && booth.end && booth.end > nowSec) {
          events.push({
            id: `musicstudio_${idx}`,
            title: "Master Track Recorded!",
            body: `Studio booth #${idx + 1} finished mixing. Claim your single & royalties!`,
            triggerAtMs: Math.round(booth.end * 1000),
            tag: `musicstudio_${idx}`,
            data: { url: "/?tab=musicstudio" },
          });
        }
      });
    }
    if (Array.isArray(player.workshop?.benches)) {
      player.workshop.benches.forEach((bench: any, idx: number) => {
        const itemId = bench?.productId || bench?.weaponId;
        if (itemId && bench.end && bench.end > nowSec) {
          events.push({
            id: `workshop_${idx}`,
            title: "Workshop Craft Complete!",
            body: `Forge bench #${idx + 1} finished crafting. Collect your gear from the workshop.`,
            triggerAtMs: Math.round(bench.end * 1000),
            tag: `workshop_${idx}`,
            data: { url: "/?tab=workshop" },
          });
        }
      });
    }
    if (Array.isArray(player.farm?.plots)) {
      player.farm.plots.forEach((plot: any, idx: number) => {
        if (plot?.strain && plot.end && plot.end > nowSec) {
          events.push({
            id: `farm_${idx}`,
            title: "Farm Harvest Ready!",
            body: `Farm plot #${idx + 1} crops are cured and ready to harvest.`,
            triggerAtMs: Math.round(plot.end * 1000),
            tag: `farm_${idx}`,
            data: { url: "/?tab=farm" },
          });
        }
      });
    }
    if (Array.isArray(player.mining?.rigs)) {
      player.mining.rigs.forEach((rig: any, idx: number) => {
        if (rig?.mineralId && rig.end && rig.end > nowSec) {
          events.push({
            id: `mining_${idx}`,
            title: "Mining Extraction Complete!",
            body: `Mining rig #${idx + 1} completed extraction. Collect your ore yield.`,
            triggerAtMs: Math.round(rig.end * 1000),
            tag: `mining_${idx}`,
            data: { url: "/?tab=mining" },
          });
        }
      });
    }
    if (Array.isArray(player.player_plots)) {
      player.player_plots.forEach((pl: any, idx: number) => {
        const b = pl?.building;
        if (b && b.end && b.end > nowSec) {
          const plotNo = (pl.plotID ?? idx) + 1;
          const isFront = Boolean(b.fid || b.kind === "front");
          events.push({
            id: `plot_build_${pl.plotID ?? idx}`,
            title: isFront ? "Front Build Complete!" : "Hustle Build Complete!",
            body: `Plot #${plotNo} finished construction and is ready to open.`,
            triggerAtMs: Math.round(b.end * 1000),
            tag: `plot_build_${pl.plotID ?? idx}`,
            data: { url: "/?tab=hustle_plots" },
          });
        }
      });
    }
    if (Array.isArray(player.facility_builds)) {
      player.facility_builds.forEach((fb: any, idx: number) => {
        if (fb?.end && fb.end > nowSec) {
          events.push({
            id: `facility_build_${fb.fid || idx}`,
            title: "Compound Facility Ready!",
            body: "Your compound facility construction is complete and ready to activate.",
            triggerAtMs: Math.round(fb.end * 1000),
            tag: `facility_build_${fb.fid || idx}`,
            data: { url: "/?tab=mansion" },
          });
        }
      });
    }
    if (Array.isArray(player.smuggler_shipments)) {
      player.smuggler_shipments.forEach((s: any, idx: number) => {
        if (s?.status === "active" && s.end && s.end > nowSec) {
          events.push({
            id: `smuggle_${s.id || idx}`,
            title: "Smuggler Shipment Arrived!",
            body: "Your contraband convoy reached drop-off. Claim your shipment payout!",
            triggerAtMs: Math.round(s.end * 1000),
            tag: `smuggle_${s.id || idx}`,
            data: { url: "/?tab=empire" },
          });
        }
      });
    }
    const streamingStudios = readStreamingStudios(player);
    streamingStudios.forEach((studio: any, idx: number) => {
      if (studio?.formatId && studio.end && studio.end > nowSec) {
        events.push({
          id: `streaming_${idx}_${studio.end}`,
          title: "Broadcast Wrapped!",
          body: `Studio #${idx + 1} finished live streaming. Collect your ad & sub payout!`,
          triggerAtMs: Math.round(studio.end * 1000),
          tag: `streaming_${idx}`,
          data: { url: "/?tab=streaming" },
        });
      }
    });
    const churchSanctuaries = readChurchSanctuaries(player);
    churchSanctuaries.forEach((sanctuary: any, idx: number) => {
      if (sanctuary?.serviceId && sanctuary.end && sanctuary.end > nowSec) {
        events.push({
          id: `church_${idx}_${sanctuary.end}`,
          title: "Church Service Complete!",
          body: `Sanctuary #${idx + 1} finished service. Collect your offerings & tithes!`,
          triggerAtMs: Math.round(sanctuary.end * 1000),
          tag: `church_${idx}`,
          data: { url: "/?tab=church" },
        });
      }
    });
  }
  if (prefs.heists) {
    if (Array.isArray(player.heists)) {
      player.heists.forEach((h: any, idx: number) => {
        if (h?.end && h.end > nowSec) {
          events.push({
            id: `heist_${h.id || idx}`,
            title: "Heist Crew Ready!",
            body: "Your heist crew finished their assignment. Collect the score!",
            triggerAtMs: Math.round(h.end * 1000),
            tag: `heist_${h.id || idx}`,
            data: { url: "/?tab=heists" },
          });
        }
        if (Array.isArray(h?.events)) {
          h.events.forEach((ev: any) => {
            if (!ev?.resolved && ev?.trigger_at && ev.trigger_at > nowSec) {
              events.push({
                id: `heist_event_${ev.uid}`,
                title: "Mid-Heist Call Required!",
                body: "Your heist crew hit a snag and needs an executive decision right now.",
                triggerAtMs: Math.round(ev.trigger_at * 1000),
                tag: `heist_event_${ev.uid}`,
                data: { url: "/?tab=heists" },
              });
            }
          });
        }
      });
    }
    if (Array.isArray(player.robberies)) {
      player.robberies.forEach((r: any, idx: number) => {
        if (r?.status === "active" && r.end && r.end > nowSec) {
          events.push({
            id: `robbery_${r.id || idx}`,
            title: "Operation Executed!",
            body: "Your street operation finished. Claim your dirty cash payout!",
            triggerAtMs: Math.round(r.end * 1000),
            tag: `robbery_${r.id || idx}`,
            data: { url: "/?tab=assassins" },
          });
        }
      });
    }
    const assassinCells = readAssassinSchoolCells(player);
    assassinCells.forEach((cell: any, idx: number) => {
      if (cell?.contractId && cell.end && cell.end > nowSec) {
        events.push({
          id: `assassin_cell_${idx}_${cell.end}`,
          title: "Assassin Contract Complete!",
          body: `Assassins School Cell #${idx + 1} completed its contract. Claim the verdict & dirty bounty.`,
          triggerAtMs: Math.round(cell.end * 1000),
          tag: `assassin_cell_${idx}`,
          data: { url: "/?tab=assassins" },
        });
      }
    });
  }
  if (prefs.rival_raids && player.raid && player.raid.resolve_at > nowSec) {
    events.push({
      id: `raid_${player.raid.rival}_${Math.round(player.raid.resolve_at)}`,
      title: "RIVAL RAID HAPPENING!",
      body: `${player.raid.rival} is hitting your turf right now! Defend your stash or lose dirty cash!`,
      triggerAtMs: Math.round(player.raid.resolve_at * 1000),
      tag: "raid_alert",
      data: { url: "/?tab=empire" },
    });
  }
  if (prefs.heat) {
    if (player.heat >= 80) {
      if (!heatWarningAnchorMs || Date.now() - heatWarningAnchorMs > 15 * 60 * 1000) {heatWarningAnchorMs = Date.now() + 60 * 1000;}
      events.push({
        id: "heat_critical",
        title: "Police Heat Warning!",
        body: `Your heat is at ${Math.round(player.heat)}%! Police are mobilizing a raid on your business.`,
        triggerAtMs: heatWarningAnchorMs,
        tag: "heat_alert",
        data: { url: "/?tab=more&moreTab=heat" },
      });
    } else {heatWarningAnchorMs = null;}
    if (player.arrested_until && player.arrested_until > nowSec) {
      events.push({
        id: `arrest_release_${Math.round(player.arrested_until)}`,
        title: "Released from Custody!",
        body: "Your jail time is served. Return to Accra streets and rebuild your syndicate.",
        triggerAtMs: Math.round(player.arrested_until * 1000),
        tag: "arrest_release",
        data: { url: "/?tab=empire" },
      });
    }
  }
  if (prefs.daily && player.daily && !player.daily.login_claimed) {
    const dayKey = String(player.daily.day || "today");
    if (!dailyReminderAnchorMs || dailyReminderDayKey !== dayKey) {dailyReminderDayKey = dayKey; dailyReminderAnchorMs = Date.now() + 3 * 3600 * 1000;}
    events.push({
      id: `daily_reward_${dayKey}`,
      title: "Daily Syndicate Bonus Waiting!",
      body: `Boss ${player.name}, your daily cash & reputation reward is ready to collect.`,
      triggerAtMs: dailyReminderAnchorMs,
      tag: "daily_reward",
      data: { url: "/?tab=more&moreTab=daily" },
    });
  } else {dailyReminderAnchorMs = null;}
  events.sort((a, b) => a.triggerAtMs - b.triggerAtMs);
  const signature = JSON.stringify(events.map((e) => [e.id, e.triggerAtMs]));
  if (!opts.force && signature === lastScheduledSignature) {return;}
  lastScheduledSignature = signature;
  getSwRegistration(500) .then((reg) => {if (reg?.active) {reg.active.postMessage({type: "SCHEDULE_OFFLINE_NOTIFICATIONS", events,});}}) .catch(() => {});
}
export function testOfflineNotification(delaySeconds: number = 5): boolean {
  if (!isPushSupported()) return false;
  if (Notification.permission !== "granted") return false;
  const prefs = getNotificationPrefs();
  if (!prefs.enabled) return false;
  getSwRegistration(500)
    .then((reg) => {
      if (reg?.active) {
        reg.active.postMessage({
          type: "TEST_NOTIFICATION",
          delayMs: delaySeconds * 1000,
          title: "Accra Turf Alert (Test Ping)",
          body: "Push notification arrived! Your syndicate alerts are armed for raids, batches, and city events.",
        });
      } else {
        setTimeout(() => {
          sendNotification("Accra Turf Alert (Test Ping)", {
            body: "Push notification arrived! Your syndicate alerts are armed for raids, batches, and city events.",
            tag: "uw_test_alert",
            data: { url: "/?tab=more&moreTab=settings" },
          });
        }, delaySeconds * 1000);
      }
    })
    .catch(() => {});
  return true;
}
