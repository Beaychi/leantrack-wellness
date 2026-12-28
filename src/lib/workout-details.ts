/**
 * Route, kilometre times and heart rate of finished workouts.
 *
 * Kept apart from the main data so that stays small and quick to read. Keyed by the
 * workout's `completedAt`. Never leaves the device.
 */
import type { HeartSample } from "./heart-rate";
import { computeSplits, tidyRoute, type Route, type Split } from "./route";
import { getStoredData, saveStoredData } from "./storage";

export interface WorkoutDetails {
  route: Route;
  splits: Split[];
  heart: HeartSample[];
}

const KEY = "leantrack_workout_details";
/** Older ones keep their time, distance and calories; only the route and charts go. */
const KEEP = 150;
const MAX_HEART_SAMPLES = 180;

const readAll = (): Record<string, WorkoutDetails> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
};

export const getWorkoutDetails = (id: string): WorkoutDetails | null => readAll()[id] ?? null;

/** Averages neighbouring samples until there are few enough to store and draw. */
export const thinHeart = (samples: HeartSample[], max = MAX_HEART_SAMPLES): HeartSample[] => {
  if (samples.length <= max) return samples;
  const size = Math.ceil(samples.length / max);
  return Array.from({ length: Math.ceil(samples.length / size) }, (_, i) => {
    const group = samples.slice(i * size, (i + 1) * size);
    return [group[0][0], Math.round(group.reduce((sum, [, bpm]) => sum + bpm, 0) / group.length)];
  });
};

export const saveWorkoutDetails = (id: string, route: Route, heart: HeartSample[]) => {
  const details = { route: tidyRoute(route), splits: computeSplits(route), heart: thinHeart(heart) };
  if (details.route.length === 0 && heart.length === 0) return;
  const all = { ...readAll(), [id]: details };
  const oldestFirst = Object.keys(all).sort();
  while (oldestFirst.length > KEEP) delete all[oldestFirst.shift()];
  // Storage full: make room by letting go of the oldest routes.
  while (oldestFirst.length > 0) {
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
      return;
    } catch {
      delete all[oldestFirst.shift()];
    }
  }
};

export const deleteWorkout = (id: string) => {
  const all = readAll();
  delete all[id];
  localStorage.setItem(KEY, JSON.stringify(all));
  saveStoredData({ exerciseLogs: (getStoredData()?.exerciseLogs ?? []).filter((log) => log.completedAt !== id) });
};
