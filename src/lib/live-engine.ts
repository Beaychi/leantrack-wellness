/**
 * Runs live activities for the whole app, whichever page is open.
 *
 * Started once from App.tsx. Watches the workout store and the fasting session and
 * keeps everything in step: tray notification, lock-screen card, GPS, milestones,
 * and saving the result exactly once at the end.
 */
import { TIMER_STORAGE_KEY, getElapsed, getRemaining, useTimerStore, type Workout } from "@/store/timerStore";
import { useLivePrefs } from "@/store/liveStore";
import { endFastingSession, getFastingProgress, getFastingState } from "./fasting";
import { checkFastingNotifications, notifyFastComplete } from "./fasting-notifications";
import { startGeoTracking, stopGeoTracking, type Step } from "./geo-tracker";
import { averageHeart } from "./heart-rate";
import { startLockScreen, stopLockScreen, updateLockScreen } from "./lock-screen";
import { canNotify, requestNotificationPermission, updatesInPlace } from "./notifications";
import { computeSplits } from "./route";
import { playSound, speak } from "./sounds";
import { getStoredData, logExerciseCompletion } from "./storage";
import {
  clearFastingNotification,
  clearWorkoutNotification,
  describeForLockScreen,
  showFastingNotification,
  showWorkoutDone,
  showWorkoutNotification,
  workoutCalories,
} from "./timer-notifications";
import { useWatch } from "./watch";
import { saveWorkoutDetails } from "./workout-details";
import { spokenTime, tracksDistance } from "./workout-metrics";

/** Below this, a stopped workout was a mis-tap rather than exercise. */
export const MIN_SAVED_SECONDS = 30;

/** Swiped-away notifications stay away until something changes. */
let workoutDismissed = false;
let fastingDismissed = "";
let lastFastingUpdate = 0;
let halfwayBuzzedFor = "";
let lastHeartAt = 0;
let lastLockScreenAt = 0;
const LOCK_SCREEN_EVERY_MS = 4500;
/** Every 5th tick. Just under 5 s, because ticks can come a few milliseconds early. */
const HEART_EVERY_MS = 4500;

const buzz = (pattern: number[]) => navigator.vibrate?.(pattern);

// ─── Workout ─────────────────────────────────────────────────────────────────

export const startWorkout = (exercise: { id: string; name: string }, minutes: number) => {
  // Ask while we still have the tap, but don't hold the workout up for the answer.
  if (!canNotify()) {
    requestNotificationPermission().then((ok) => {
      const { timer } = useTimerStore.getState();
      if (ok && timer) showWorkoutNotification(timer, false);
    });
  }
  useTimerStore.getState().start({
    exerciseId: exercise.id,
    name: exercise.name,
    tracksDistance: tracksDistance(exercise.id),
    totalDuration: Math.round(minutes * 60),
  });
};

export const pauseWorkout = () => useTimerStore.getState().pause();
export const resumeWorkout = () => useTimerStore.getState().resume();

/** Another tab may have ended this workout already; storage is what they share. */
const stillRunning = (id: string): boolean => {
  try {
    return JSON.parse(localStorage.getItem(TIMER_STORAGE_KEY) || "{}")?.state?.timer?.id === id;
  } catch {
    return false;
  }
};

export const discardWorkout = () => {
  useTimerStore.getState().clear();
  clearWorkoutNotification();
};

/** Ends the workout and saves what was done. Returns false if it was too short to save. */
export const finishWorkout = (): boolean => {
  const { timer, clear, setSummary } = useTimerStore.getState();
  if (!timer) return false;
  if (!stillRunning(timer.id)) {
    clear();
    return false;
  }
  const seconds = getElapsed(timer);
  const reachedGoal = timer.totalDuration > 0 && seconds >= timer.totalDuration;
  if (seconds < MIN_SAVED_SECONDS && !reachedGoal) {
    discardWorkout();
    return false;
  }
  // If the phone slept past the end, record when it really finished.
  const finishedAt = reachedGoal && !timer.paused
    ? timer.startedAt + (timer.totalDuration - timer.elapsedBefore) * 1000
    : Date.now();
  const completedAt = new Date(finishedAt).toISOString();
  const calories = workoutCalories(timer, seconds);
  const avgHeart = averageHeart(timer.heart);
  saveWorkoutDetails(completedAt, timer.route, timer.heart);
  clear();
  logExerciseCompletion(timer.exerciseId, timer.name, Math.max(1, Math.round(seconds / 60)), {
    completedAt,
    calories,
    ...(timer.distanceM > 0 ? { distanceM: Math.round(timer.distanceM) } : {}),
    ...(avgHeart ? { avgHeart, maxHeart: Math.max(...timer.heart.map(([, bpm]) => bpm)) } : {}),
  });
  const summary = { id: timer.id, exerciseId: timer.exerciseId, name: timer.name, seconds, distanceM: timer.distanceM, calories, reachedGoal, finishedAt, avgHeart };
  setSummary(summary);
  showWorkoutDone(summary);
  if (reachedGoal) {
    buzz([200, 100, 200, 100, 400]);
    playSound(getStoredData()?.soundSettings.exercise);
  }
  return true;
};

const onStep = ({ metres, starts }: Step, lat: number, lon: number) => {
  const { timer, addStep } = useTimerStore.getState();
  if (!timer) return;
  addStep(metres, starts, useLivePrefs.getState().saveRoute ? [lat, lon] : undefined);
  const km = Math.floor((timer.distanceM + metres) / 1000);
  if (km > Math.floor(timer.distanceM / 1000)) onKilometre(km);
};

const onKilometre = (km: number) => {
  buzz([300]);
  if (!useLivePrefs.getState().voice) return;
  const { timer } = useTimerStore.getState();
  const last = computeSplits(timer.route).find((s) => s.km === km && s.distanceKm === 1);
  speak(
    `${km} ${km === 1 ? "kilometre" : "kilometres"} in ${spokenTime(getElapsed(timer))}.` +
      (last && km > 1 ? ` Last kilometre, ${spokenTime(last.seconds)}.` : ""),
  );
};

const syncDevice = (timer: Workout | null) => {
  const prefs = useLivePrefs.getState();
  if (timer && prefs.lockScreenCard) {
    startLockScreen({ onPause: pauseWorkout, onResume: resumeWorkout, onFinish: finishWorkout });
  } else {
    stopLockScreen();
  }
  if (timer?.tracksDistance && !timer.paused && prefs.gps) {
    startGeoTracking(timer.exerciseId, onStep);
  } else {
    stopGeoTracking();
  }
};

const refreshLockScreen = (timer: Workout) => {
  lastLockScreenAt = Date.now();
  updateLockScreen({
    ...describeForLockScreen(timer),
    duration: timer.totalDuration,
    position: getElapsed(timer),
    paused: timer.paused,
  });
};

const tickWorkout = () => {
  const { timer } = useTimerStore.getState();
  if (!timer) return;
  const remaining = getRemaining(timer);
  if (remaining !== null && remaining <= 0) {
    finishWorkout();
    return;
  }
  if (timer.paused) return;
  const { bpm } = useWatch.getState();
  if (bpm && Date.now() - lastHeartAt >= HEART_EVERY_MS) {
    lastHeartAt = Date.now();
    useTimerStore.getState().addHeart(bpm);
  }
  if (!workoutDismissed) showWorkoutNotification(timer);
  // The phone runs the lock-screen clock itself; the numbers beside it need a nudge.
  if (Date.now() - lastLockScreenAt >= LOCK_SCREEN_EVERY_MS) refreshLockScreen(timer);
  if (remaining !== null && timer.totalDuration >= 240 && halfwayBuzzedFor !== timer.id && remaining <= timer.totalDuration / 2) {
    halfwayBuzzedFor = timer.id;
    buzz([120, 80, 120]);
  }
};

// ─── Fasting ─────────────────────────────────────────────────────────────────

export const endFastEarly = () => {
  endFastingSession(false, "Ended early");
  clearFastingNotification();
};

const tickFasting = () => {
  const { currentSession } = getFastingState();
  const progress = getFastingProgress();
  if (!currentSession || !progress) {
    checkFastingNotifications(null, 0);
    return;
  }
  if (progress.remaining <= 0) {
    endFastingSession(true, undefined, new Date(currentSession.endTime));
    clearFastingNotification();
    notifyFastComplete(currentSession);
    window.dispatchEvent(new CustomEvent("fastCompleted"));
    return;
  }
  checkFastingNotifications(currentSession, progress.percentage);
  if (fastingDismissed !== currentSession.id && Date.now() - lastFastingUpdate >= 60_000) {
    lastFastingUpdate = Date.now();
    showFastingNotification();
  }
};

// ─── Wiring ──────────────────────────────────────────────────────────────────

const tick = () => {
  tickWorkout();
  tickFasting();
};

const onWorkerMessage = ({ data }: MessageEvent) => {
  if (data?.type === "LIVE_ACTION") {
    if (data.action === "pause") pauseWorkout();
    if (data.action === "resume") resumeWorkout();
    if (data.action === "finish") finishWorkout();
  }
  if (data?.type === "LIVE_DISMISSED") {
    if (data.kind === "workout") workoutDismissed = true;
    if (data.kind === "fasting") fastingDismissed = getFastingState().currentSession?.id ?? "";
  }
};

const onStorage = (e: StorageEvent) => {
  if (e.key === TIMER_STORAGE_KEY) useTimerStore.persist.rehydrate();
};

const onFastingChanged = () => {
  lastFastingUpdate = 0;
  tickFasting();
};

export const startLiveEngine = (): (() => void) => {
  const stopWatching = useTimerStore.subscribe(({ timer }, { timer: before }) => {
    if (timer?.id === before?.id && timer?.paused === before?.paused) return;
    workoutDismissed = false;
    syncDevice(timer);
    if (timer) {
      showWorkoutNotification(timer);
      refreshLockScreen(timer);
    }
  });
  const stopPrefs = useLivePrefs.subscribe(() => {
    const { timer } = useTimerStore.getState();
    syncDevice(timer);
    if (timer) refreshLockScreen(timer);
  });

  // Pick up a workout that was running before a reload.
  const { timer } = useTimerStore.getState();
  if (timer) {
    syncDevice(timer);
    refreshLockScreen(timer);
  }
  // Versions before 29 December 2026 left piles of these on iPhones.
  if (!updatesInPlace()) {
    clearWorkoutNotification();
    clearFastingNotification();
  }
  tick();

  const interval = window.setInterval(tick, 1000);
  const onVisible = () => document.visibilityState === "visible" && tick();
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("storage", onStorage);
  window.addEventListener("fastingUpdated", onFastingChanged);
  navigator.serviceWorker?.addEventListener("message", onWorkerMessage);

  return () => {
    stopWatching();
    stopPrefs();
    window.clearInterval(interval);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("fastingUpdated", onFastingChanged);
    navigator.serviceWorker?.removeEventListener("message", onWorkerMessage);
    stopGeoTracking();
    stopLockScreen();
  };
};
