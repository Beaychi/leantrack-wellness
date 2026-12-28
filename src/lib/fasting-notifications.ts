import { FASTING_PROTOCOLS, type FastingSession } from "./fasting";
import { showAppNotification } from "./notifications";
import { formatTimeOfDay } from "./workout-metrics";

/** Halfway and eating-window alerts. Each fires once per fast. */

const KEY = "leantrack_fasting_notifications";

interface State {
  sessionId?: string;
  halfwayNotified?: boolean;
  /** Set when a fast completes: when its eating window closes */
  eatingWindowEndsAt?: number;
}

const read = (): State => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
};
const write = (state: State) => localStorage.setItem(KEY, JSON.stringify(state));

export const notifyFastComplete = (session: FastingSession) => {
  const endedAt = new Date(session.endTime).getTime();
  const eatingHours = FASTING_PROTOCOLS.find((p) => p.id === session.protocolId)?.eatingHours ?? 0;
  const closesAt = endedAt + eatingHours * 3_600_000;
  write(eatingHours > 0 ? { eatingWindowEndsAt: closesAt } : {});
  if (closesAt < Date.now() && eatingHours > 0) return; // opened long after; no longer useful
  showAppNotification({
    title: "Fast complete! 🎉",
    body: eatingHours > 0 ? `Your eating window is open until ${formatTimeOfDay(closesAt)}.` : "Time to refuel with nutritious food.",
    tag: "leantrack-fasting-complete",
    sticky: true,
  });
};

export const checkFastingNotifications = (session: FastingSession | null, percentage: number) => {
  const state = read();
  if (session) {
    if (state.sessionId !== session.id) write({ sessionId: session.id, halfwayNotified: percentage >= 50 });
    else if (percentage >= 50 && !state.halfwayNotified) {
      write({ ...state, halfwayNotified: true });
      showAppNotification({
        title: "Halfway there!",
        body: "You're 50% through your fast. Keep going!",
        tag: "leantrack-fasting-halfway",
        url: "/live",
      });
    }
    return;
  }
  if (!state.eatingWindowEndsAt) return;
  const left = state.eatingWindowEndsAt - Date.now();
  if (left > 30 * 60_000) return;
  write({});
  if (left > 0) {
    showAppNotification({
      title: "Eating window closing soon",
      body: `It closes at ${formatTimeOfDay(state.eatingWindowEndsAt)}. Finish your last meal.`,
      tag: "leantrack-fasting-eating-close",
      sticky: true,
    });
  }
};
