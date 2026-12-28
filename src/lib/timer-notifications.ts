/**
 * What a running activity looks like in words and numbers, and its live notification.
 *
 * One notification per activity, replaced in place. The text always includes the
 * end time, so it is still right if the phone pauses the app between updates.
 * iPhones can't replace a notification, so there the lock-screen card does this job.
 */
import { getFastingPhase, getFastingProgress, getFastingState, getProtocolName } from "./fasting";
import { averageHeart, caloriesFromHeart } from "./heart-rate";
import { closeNotification, showAppNotification, updatesInPlace } from "./notifications";
import { drawTrack } from "./lock-screen";
import { useWatch } from "./watch";
import { estimateCalories, formatClock, formatDistance, formatHours, formatPace, formatTimeOfDay } from "./workout-metrics";
import { getElapsed, getRemaining, type Workout, type WorkoutSummary } from "@/store/timerStore";

export const WORKOUT_TAG = "leantrack-exercise-timer";
export const FASTING_TAG = "leantrack-fasting-timer";

let icon = "";
let iconKey = "";

const trackIcon = (exerciseId: string, lap: number) => {
  const key = `${exerciseId}|${Math.round(lap * 50)}`;
  if (key !== iconKey) {
    iconKey = key;
    icon = drawTrack(exerciseId, lap, 192);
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
  return { elapsed, remaining, stats, ends: remaining === null || w.paused ? null : formatTimeOfDay(now + remaining * 1000) };
};

/** Without a goal, a lap takes ten minutes. */
const LAP_SECONDS = 600;

/** For a locked phone: never a running time (see lock-screen.ts). */
export const describeForLockScreen = (w: Workout, now = Date.now()) => {
  const elapsed = getElapsed(w, now);
  const { bpm } = useWatch.getState();
  const lap = w.totalDuration > 0 ? elapsed / w.totalDuration : (elapsed % LAP_SECONDS) / LAP_SECONDS;
  return {
    title: [w.paused ? `${w.name} paused` : w.name, w.tracksDistance && formatDistance(w.distanceM)].filter(Boolean).join(" · "),
    subtitle: [
      formatPace(w.exerciseId, w.distanceM, elapsed),
      `${workoutCalories(w, elapsed)} kcal`,
      bpm && !w.paused && `${bpm} bpm`,
      w.totalDuration > 0 && `${Math.floor(lap * 100)}% done`,
    ].filter(Boolean).join(" · "),
    exerciseId: w.exerciseId,
    lap,
  };
};

/** Like a stopwatch: 0:05 rather than 00:05 */
const stopwatch = (seconds: number) => formatClock(seconds).replace(/^0(?=\d:\d\d$)/, "");

export const showWorkoutNotification = async (w: Workout, silent = true) => {
  if (!updatesInPlace()) return;
  const { ends, elapsed, remaining } = describeWorkout(w);
  const { title, subtitle, lap } = describeForLockScreen(w);
  return showAppNotification({
    title: `${stopwatch(elapsed)} · ${title}`,
    body: ends ? `${subtitle}\n${stopwatch(remaining)} left, ends at ${ends}` : subtitle,
    tag: WORKOUT_TAG,
    kind: "workout",
    url: "/live",
    silent,
    sticky: true,
    icon: trackIcon(w.exerciseId, lap),
    // Android shows at most two buttons.
    actions: [
      w.paused ? { action: "resume", title: "Resume" } : { action: "pause", title: "Pause" },
      { action: "finish", title: "Finish" },
    ],
  });
};

export const showWorkoutDone = async (s: WorkoutSummary) => {
  // Nothing to replace there, and whoever pressed Finish already knows.
  if (!updatesInPlace() && !s.reachedGoal) return;
  return showAppNotification({
    title: s.reachedGoal ? `${s.name} complete! 💪` : `${s.name} saved`,
    body: [formatHours(s.seconds), s.distanceM > 0 && formatDistance(s.distanceM), `~${s.calories} kcal`].filter(Boolean).join(" · "),
    tag: WORKOUT_TAG,
    url: "/live",
    // Quiet when the user pressed Finish themselves
    silent: !s.reachedGoal,
  });
};

export const showFastingNotification = async (silent = true) => {
  if (!updatesInPlace()) return;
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
