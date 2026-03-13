/**
 * Persistent timer notifications that update in the notification tray
 * so users can see remaining time without opening the app.
 * Uses a fixed tag per timer type so the notification updates in place.
 */

const EXERCISE_TAG = "leantrack-exercise-timer";
const FASTING_TAG = "leantrack-fasting-timer";

let exerciseInterval: number | null = null;
let fastingInterval: number | null = null;

const formatTimeShort = (totalSeconds: number): string => {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${h}h ${m}m ${s}s`;
  }
  return `${m}m ${s}s`;
};

const showTimerNotification = async (
  title: string,
  body: string,
  tag: string
) => {
  if (Notification.permission !== "granted") return;

  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg) {
      await reg.showNotification(title, {
        body,
        icon: "/pwa-192x192.png",
        tag, // same tag = replaces previous notification
        silent: true, // don't play sound on every update
        requireInteraction: true,
      } as NotificationOptions);
    }
  } catch (e) {
    console.log("[TimerNotif] Could not show notification:", e);
  }
};

const clearTimerNotification = async (tag: string) => {
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg) {
      const notifications = await reg.getNotifications({ tag });
      notifications.forEach((n) => n.close());
    }
  } catch (e) {
    console.log("[TimerNotif] Could not clear notification:", e);
  }
};

// ===== EXERCISE TIMER =====

export const startExerciseTimerNotification = (
  exerciseName: string,
  getTimeLeft: () => number // returns seconds remaining
) => {
  stopExerciseTimerNotification();

  const update = () => {
    const timeLeft = getTimeLeft();
    if (timeLeft <= 0) {
      clearTimerNotification(EXERCISE_TAG);
      stopExerciseTimerNotification();
      return;
    }
    showTimerNotification(
      `🏋️ ${exerciseName}`,
      `${formatTimeShort(timeLeft)} remaining`,
      EXERCISE_TAG
    );
  };

  update(); // show immediately
  exerciseInterval = window.setInterval(update, 30000); // update every 30s
};

export const stopExerciseTimerNotification = () => {
  if (exerciseInterval) {
    window.clearInterval(exerciseInterval);
    exerciseInterval = null;
  }
  clearTimerNotification(EXERCISE_TAG);
};

// ===== FASTING TIMER =====

export const startFastingTimerNotification = (
  protocolName: string,
  getRemaining: () => { remaining: number; percentage: number } | null
) => {
  stopFastingTimerNotification();

  const update = () => {
    const data = getRemaining();
    if (!data || data.remaining <= 0) {
      clearTimerNotification(FASTING_TAG);
      stopFastingTimerNotification();
      return;
    }
    const pct = Math.round(data.percentage);
    showTimerNotification(
      `🔥 ${protocolName} Fast — ${pct}%`,
      `${formatTimeShort(data.remaining)} remaining`,
      FASTING_TAG
    );
  };

  update();
  fastingInterval = window.setInterval(update, 60000); // update every 60s
};

export const stopFastingTimerNotification = () => {
  if (fastingInterval) {
    window.clearInterval(fastingInterval);
    fastingInterval = null;
  }
  clearTimerNotification(FASTING_TAG);
};
