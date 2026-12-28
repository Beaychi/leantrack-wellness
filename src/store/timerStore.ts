/**
 * The running workout.
 *
 * Time is always derived from timestamps, never from counting ticks, so it stays
 * right when the phone sleeps, the tab is throttled or the page is reloaded:
 *   elapsed = elapsedBefore + (paused ? 0 : now - startedAt)
 *
 * This store only holds state. src/lib/live-engine.ts reacts to it (notification,
 * lock-screen card, GPS, saving the finished workout).
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { HeartSample } from "@/lib/heart-rate";
import type { Route } from "@/lib/route";

export interface Workout {
  id: string;
  exerciseId: string;
  name: string;
  /** Uses GPS for distance and pace */
  tracksDistance: boolean;
  /** ms timestamp: when the current running segment began */
  startedAt: number;
  /** Goal in seconds; 0 = no time limit */
  totalDuration: number;
  /** Seconds elapsed before the current running segment */
  elapsedBefore: number;
  paused: boolean;
  distanceM: number;
  /** Empty unless the user keeps routes */
  route: Route;
  /** From a connected watch */
  heart: HeartSample[];
}

export interface WorkoutSummary {
  id: string;
  exerciseId: string;
  name: string;
  seconds: number;
  distanceM: number;
  calories: number;
  reachedGoal: boolean;
  finishedAt: number;
  /** Average beats per minute, when a watch was connected */
  avgHeart: number | null;
}

interface TimerStore {
  timer: Workout | null;
  /** The last finished workout, until the user dismisses it */
  summary: WorkoutSummary | null;
  start: (w: Pick<Workout, "exerciseId" | "name" | "tracksDistance" | "totalDuration">) => void;
  pause: () => void;
  resume: () => void;
  /** A step on the ground; `point` is left out when routes aren't kept */
  addStep: (metres: number, starts: boolean, point?: [lat: number, lon: number]) => void;
  addHeart: (bpm: number) => void;
  setSummary: (summary: WorkoutSummary | null) => void;
  clear: () => void;
}

export const getElapsed = (w: Workout, now = Date.now()): number => {
  const elapsed = w.elapsedBefore + (w.paused ? 0 : Math.max(0, now - w.startedAt) / 1000);
  return w.totalDuration > 0 ? Math.min(elapsed, w.totalDuration) : elapsed;
};

/** null when there is no time limit. */
export const getRemaining = (w: Workout, now = Date.now()): number | null =>
  w.totalDuration > 0 ? w.totalDuration - getElapsed(w, now) : null;

export const TIMER_STORAGE_KEY = "leantrack_active_timer";

export const useTimerStore = create<TimerStore>()(
  persist(
    (set, get) => ({
      timer: null,
      summary: null,

      start: (w) =>
        set({
          timer: { ...w, id: `w_${Date.now()}`, startedAt: Date.now(), elapsedBefore: 0, paused: false, distanceM: 0, route: [], heart: [] },
          summary: null,
        }),

      pause: () => {
        const { timer } = get();
        if (!timer || timer.paused) return;
        set({ timer: { ...timer, elapsedBefore: getElapsed(timer), paused: true } });
      },

      resume: () => {
        const { timer } = get();
        if (!timer?.paused) return;
        set({ timer: { ...timer, startedAt: Date.now(), paused: false } });
      },

      addStep: (metres, starts, point) => {
        const { timer } = get();
        if (!timer || timer.paused) return;
        let { route } = timer;
        if (point) {
          const at: Route[number][number] = [...point, Math.round(getElapsed(timer))];
          route = starts || route.length === 0 ? [...route, [at]] : [...route.slice(0, -1), [...route.at(-1), at]];
        }
        set({ timer: { ...timer, distanceM: timer.distanceM + metres, route } });
      },

      addHeart: (bpm) => {
        const { timer } = get();
        if (timer && !timer.paused) set({ timer: { ...timer, heart: [...timer.heart, [Math.round(getElapsed(timer)), bpm]] } });
      },

      setSummary: (summary) => set({ summary }),
      clear: () => set({ timer: null }),
    }),
    {
      name: TIMER_STORAGE_KEY,
      version: 2,
      // Version 1 stored a different shape that was never actually filled in.
      migrate: () => ({ timer: null, summary: null }),
      partialize: ({ timer, summary }) => ({ timer, summary }),
    },
  ),
);
