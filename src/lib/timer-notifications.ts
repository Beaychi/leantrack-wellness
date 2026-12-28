/**
 * Live notifications in the notification tray.
 *
 * One notification per activity, replaced in place. The text always includes the
 * end time, so it is still right if the phone pauses the app between updates.
 */
import { getFastingPhase, getFastingProgress, getFastingState, getProtocolName } from "./fasting";
import { averageHeart, caloriesFromHeart } from "./heart-rate";
import { closeNotification, showAppNotification } from "./notifications";
import { drawRing } from "./lock-screen";
import { useWatch } from "./watch";
import { estimateCalories, formatClock, formatDistance, formatHours, formatPace, formatTimeOfDay } from "./workout-metrics";
import { getElapsed, getRemaining, type Workout, type WorkoutSummary } from "@/store/timerStore";

export const WORKOUT_TAG = "leantrack-exercise-timer";
export const FASTING_TAG = "leantrack-fasting-timer";

let icon = "";
let iconKey = "";

const ringIcon = (fraction: number, label: string, caption: string) => {
  const key = `${Math.round(fraction * 50)}|${label}|${caption}`;
  if (key !== iconKey) {
    iconKey = key;
    icon = drawRing(fraction, label, caption, 192);
  }
  return icon;
};

/** From heart rate when the watch covered most of the workout, otherwise from the activity. */
export const workoutCalories = (w: Workout, seconds: number): number => {
  const covered = w.heart.length * 5 >= seconds * 0.5;
  const fromHeart = covered && w.heart.length > 0 ? caloriesFromHeart(averageHeart(w.heart), seconds) : null;
  return fromHeart ?? estimateCalories(w.exerciseId, seconds);
};

export const describeWorkout = (w: Workout, now = Date.now()) => {
  const elapsed = getElapsed(w, now);
  const remaining = getRemaining(w, now);
  const { bpm } = useWatch.getState();
  const stats = [
    w.distanceM > 0 && formatDistance(w.distanceM),
    formatPace(w.exerciseId, w.distanceM, elapsed),
    `~${workoutCalories(w, elapsed)} kcal`,
    bpm && !w.paused && `${bpm} bpm`,
  ].filter(Boolean).join(" · ");
  const time = formatClock(remaining ?? elapsed);
  return {
    elapsed,
    remaining,
    stats,
    title: w.paused ? `${w.name} paused · ${time}` : `${w.name} · ${time}${remaining === null ? "" : " left"}`,
    ends: remaining === null || w.paused ? null : formatTimeOfDay(now + remaining * 1000),
  };
};

export const showWorkoutNotification = (w: Workout, silent = true) => {
  const { title, stats, ends, elapsed, remaining } = describeWorkout(w);
  const minutes = String(Math.ceil((remaining ?? elapsed) / 60));
  return showAppNotification({
    title,
    body: ends ? `${stats}\nEnds at ${ends}` : stats,
    tag: WORKOUT_TAG,
    kind: "workout",
    url: "/live",
    silent,
    sticky: true,
    icon: ringIcon(w.totalDuration ? elapsed / w.totalDuration : 0, minutes, remaining === null ? "min" : "min left"),
    // Android shows at most two buttons.
    actions: [
      w.paused ? { action: "resume", title: "Resume" } : { action: "pause", title: "Pause" },
      { action: "finish", title: "Finish" },
    ],
  });
};

export const showWorkoutDone = (s: WorkoutSummary) =>
  showAppNotification({
    title: s.reachedGoal ? `${s.name} complete! 💪` : `${s.name} saved`,
    body: [formatHours(s.seconds), s.distanceM > 0 && formatDistance(s.distanceM), `~${s.calories} kcal`].filter(Boolean).join(" · "),
    tag: WORKOUT_TAG,
    url: "/live",
    // Quiet when the user pressed Finish themselves
    silent: !s.reachedGoal,
  });

export const showFastingNotification = (silent = true) => {
  const { currentSession } = getFastingState();
  const progress = getFastingProgress();
  if (!currentSession || !progress) return;
  const phase = getFastingPhase(progress.elapsed / 3_600_000);
  return showAppNotification({
    title: `${getProtocolName(currentSession.protocolId)} fast · ${formatHours(progress.remaining / 1000)} left`,
    body: `${phase.name} · ${Math.floor(progress.percentage)}% done\nEnds at ${formatTimeOfDay(new Date(currentSession.endTime).getTime())}`,
    tag: FASTING_TAG,
    kind: "fasting",
    url: "/live",
    silent,
    sticky: true,
    actions: [{ action: "open", title: "View" }],
  });
};

export const clearWorkoutNotification = () => closeNotification(WORKOUT_TAG);
export const clearFastingNotification = () => closeNotification(FASTING_TAG);
