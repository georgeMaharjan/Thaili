// Local notifications: daily check-in and money alerts. No cloud registration or remote push.
import { Capacitor } from "@capacitor/core";
import { BILL_ALERTS, BUDGET_ALERT, WEEKLY_ALERT, type MoneyAlert } from "./money-alerts";

// Keep capture permission, and cancel the retired weekly reminder on upgrades.
export async function captureNotifications(on: boolean, ask = false): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  await LocalNotifications.cancel({ notifications: [{ id: 7 }] });
  if (!on || !ask) return;
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== "granted") await LocalNotifications.requestPermissions();
}

const DAILY_REVIEW_ID = 9;

/** Schedules a local daily check-in at 9:00 in the device's local time. */
export async function syncDailyReviewReminder(on: boolean, ask = false, lang: "EN" | "NP" = "EN"): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  await LocalNotifications.cancel({ notifications: [{ id: DAILY_REVIEW_ID }] });
  if (!on) return;

  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== "granted" && ask) permission = await LocalNotifications.requestPermissions();
  if (permission.display !== "granted") return;

  await LocalNotifications.schedule({ notifications: [{
    id: DAILY_REVIEW_ID,
    title: lang === "NP" ? "आजको खर्च समीक्षा" : "Daily money check-in",
    body: lang === "NP" ? "विश्लेषण हेर्नुहोस् र वर्गीकरण नभएका कारोबार मिलाउनुहोस्।" : "Review your insights and sort uncategorized transactions.",
    schedule: { on: { hour: 9, minute: 0 }, repeats: true },
    isExactNotification: false,
    extra: { open: "daily-review" }
  }] });
}

const SENT_KEY = "thaili-alerts-sent";

/** Replaces the pending budget, weekly and bill notifications with the current plan (money-alerts.ts). */
export async function syncMoneyAlerts(on: boolean, alerts: MoneyAlert[]): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  await LocalNotifications.cancel({ notifications: [BUDGET_ALERT, WEEKLY_ALERT, ...BILL_ALERTS].map(id => ({ id })) });
  if (!on || (await LocalNotifications.checkPermissions()).display !== "granted") return;

  let sent: string[] = [];
  try { sent = JSON.parse(localStorage.getItem(SENT_KEY) || "[]"); } catch { /* unreadable: treat as none sent */ }
  const due = alerts.filter(a => !a.once || !sent.includes(a.once));
  if (!due.length) return;
  await LocalNotifications.schedule({ notifications: due.map(a => ({
    id: a.id, title: a.title, body: a.body, extra: { open: a.open },
    isExactNotification: false, // exact timing would make Android ask for the Alarms & reminders permission
    schedule: a.weekly ? { on: { weekday: 7, hour: 18, minute: 0 }, repeats: true } : a.at ? { at: a.at } : undefined,
  })) });
  const posted = due.flatMap(a => a.once ? [a.once] : []);
  if (posted.length) try { localStorage.setItem(SENT_KEY, JSON.stringify([...sent, ...posted].slice(-24))); } catch { /* private mode */ }
}
