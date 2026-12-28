/** Device notifications and the daily reminders (meals, bedtime, movement). */
import { todayKey } from "./date";
import { isAppleBrowser } from "./install";
import { getMealPlan } from "./meal-plan";
import { playSound } from "./sounds";
import { getCurrentDayNumber, getStoredData } from "./storage";
import { useTimerStore } from "@/store/timerStore";

export interface AppNotification {
  title: string;
  body: string;
  /** Same tag = replaces the previous one */
  tag: string;
  url?: string;
  kind?: string;
  /** true = update quietly, false = sound and vibration */
  silent?: boolean;
  /** Stay until dismissed */
  sticky?: boolean;
  icon?: string;
  actions?: { action: string; title: string }[];
}

/** iPhone browsers have no Notification API until the app is on the Home Screen. */
export const notificationsSupported = () => "Notification" in window;
export const canNotify = () => notificationsSupported() && Notification.permission === "granted";

/**
 * Whether a new notification replaces the one with the same tag. iPhones ignore tags
 * (webkit.org/b/258922): every update piles up as one more alert. So never send
 * anything there that repeats or changes over time.
 */
export const updatesInPlace = () => !isAppleBrowser();

/** `serviceWorker.ready` never settles if registration failed, so don't wait forever. */
export const getRegistration = async (): Promise<ServiceWorkerRegistration | null> => {
  if (!("serviceWorker" in navigator)) return null;
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000)),
  ]);
};

export const showAppNotification = async (n: AppNotification): Promise<boolean> => {
  if (!canNotify()) return false;
  const options = {
    body: n.body,
    tag: n.tag,
    icon: n.icon || "/pwa-192x192.png",
    badge: "/badge-96x96.png",
    silent: !!n.silent,
    renotify: !n.silent,
    requireInteraction: !!n.sticky,
    data: { url: n.url ?? "/", kind: n.kind },
    actions: n.actions ?? [],
    ...(n.silent ? {} : { vibrate: [200, 100, 200] }),
  };
  try {
    const reg = await getRegistration();
    if (reg) {
      // Android refuses `new Notification()`; it has to go through the service worker.
      await reg.showNotification(n.title, options);
      return true;
    }
    new Notification(n.title, { body: n.body, tag: n.tag, icon: options.icon });
    return true;
  } catch (error) {
    console.error("Could not show notification:", error);
    return false;
  }
};

export const closeNotification = async (tag: string) => {
  const reg = await getRegistration();
  (await reg?.getNotifications({ tag }))?.forEach((n) => n.close());
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!notificationsSupported()) return false;
  if (Notification.permission === "default") await Notification.requestPermission();
  return Notification.permission === "granted";
};

// ─── Daily reminders ─────────────────────────────────────────────────────────

const minutesOf = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

/** A phone that was asleep at the exact minute still gets its reminder. */
const LATE_BY_MINUTES = 10;

const sentToday = (key: string) => localStorage.getItem(`notification_${key}`) === todayKey();
const markSent = (key: string) => localStorage.setItem(`notification_${key}`, todayKey());

/** Holds the day the server last confirmed this device. Missing = no reminders while closed. */
export const PUSH_SYNCED_KEY = "leantrack_push_synced";
export const isPushActive = () => localStorage.getItem(PUSH_SYNCED_KEY) !== null;

/**
 * Where a second copy can't replace the first, the server goes first and the app only
 * fills in if nothing came. The server checks every 5 minutes.
 */
const minutesForServer = () => (!updatesInPlace() && isPushActive() ? 6 : 0);

const MESSAGES = {
  wakeup: { title: "Good Morning!", body: "Time to wake up and start your day right. Remember to hydrate." },
  breakfast: { title: "Breakfast Time!", body: "Time for your healthy breakfast." },
  lunch: { title: "Lunch Time!", body: "Time to refuel with your healthy lunch." },
  dinner: { title: "Dinner Time!", body: "Your evening meal is ready. Keep up the great work!" },
  bedtime: { title: "Bedtime Reminder", body: "Time to wind down for a good night's rest." },
} as const;

let lastMovementAt = Date.now();

export const checkReminders = (now = new Date()) => {
  const data = getStoredData();
  if (!data?.notificationsEnabled || !canNotify()) return;

  const wait = minutesForServer();
  const current = now.getHours() * 60 + now.getMinutes();
  const todaysMeals = getMealPlan()?.plan.find((d) => d.day === getCurrentDayNumber(data.startDate))?.meals ?? [];
  const done = data.completedMeals[todayKey()] ?? [];
  const times = { wakeup: data.wakeupTime, ...data.mealReminders, bedtime: data.bedtime };

  (Object.keys(MESSAGES) as (keyof typeof MESSAGES)[]).forEach((key) => {
    const late = current - minutesOf(times[key]);
    if (late < wait || late > LATE_BY_MINUTES || sentToday(key)) return;
    markSent(key);
    const meal = todaysMeals.find((m) => m.type === key);
    if (meal && done.includes(meal.id)) return; // already eaten
    showAppNotification({
      title: MESSAGES[key].title,
      body: meal ? `${meal.name} · ${meal.nutritionalInfo.calories} kcal` : MESSAGES[key].body,
      tag: `leantrack-${key}`,
      url: meal ? "/meals" : "/",
      sticky: true,
    });
    playSound(data.soundSettings[key]);
  });

  if (!data.movementReminders || useTimerStore.getState().timer) return;
  const hour = now.getHours();
  if (hour >= 9 && hour < 18 && now.getTime() - lastMovementAt >= (data.movementInterval + wait) * 60_000) {
    lastMovementAt = now.getTime();
    showAppNotification({
      title: "Move Your Body!",
      body: "Time for a 2-minute movement break. Stand up, stretch, or walk around!",
      tag: "leantrack-movement",
      url: "/exercises",
    });
    playSound(data.soundSettings.movement);
  }
};

/** The server got there first, so the app shouldn't say it again. */
const onPushShown = ({ data }: MessageEvent) => {
  if (data?.type !== "PUSH_SHOWN") return;
  const key = String(data.tag).replace("leantrack-", "");
  if (key in MESSAGES) markSent(key);
  if (key === "movement") lastMovementAt = Date.now();
};

let reminderInterval: number | null = null;

/** Reads the saved settings on every check, so changes apply without a restart. */
export const startNotificationService = () => {
  if (reminderInterval !== null) return;
  navigator.serviceWorker?.addEventListener("message", onPushShown);
  reminderInterval = window.setInterval(() => checkReminders(), 30_000);
  checkReminders();
};
