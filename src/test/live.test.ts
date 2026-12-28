import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bmiPosition, calculateBmi } from "@/lib/bmi";
import { endFastingSession, getFastingPhase, getFastingState, startFastingSession } from "@/lib/fasting";
import { createDistanceFilter } from "@/lib/geo-tracker";
import { finishWorkout } from "@/lib/live-engine";
import { getStoredData } from "@/lib/storage";
import { describeForLockScreen, describeWorkout } from "@/lib/timer-notifications";
import { goalProgress } from "@/lib/weight";
import { estimateCalories, formatClock, formatHours, formatPace } from "@/lib/workout-metrics";
import { getElapsed, getRemaining, useTimerStore } from "@/store/timerStore";

const START = new Date("2026-03-10T10:00:00+01:00").getTime();
const after = (seconds: number) => vi.setSystemTime(START + seconds * 1000);
const timer = () => useTimerStore.getState().timer;
const start = (minutes = 30, exerciseId = "walking") =>
  useTimerStore.getState().start({ exerciseId, name: "Walking", tracksDistance: true, totalDuration: minutes * 60 });

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  after(0);
  useTimerStore.setState({ timer: null, summary: null });
});
afterEach(() => vi.useRealTimers());

describe("workout clock", () => {
  it("counts real time and leaves pauses out", () => {
    start();
    after(100);
    useTimerStore.getState().pause();
    after(500);
    expect(getElapsed(timer())).toBe(100);
    useTimerStore.getState().resume();
    after(560);
    expect(getElapsed(timer())).toBe(160);
    expect(getRemaining(timer())).toBe(1640);
  });
  it("never runs past the goal, and has no end without one", () => {
    start(1);
    after(4000);
    expect(getElapsed(timer())).toBe(60);
    start(0);
    after(4100);
    expect(getRemaining(timer())).toBeNull();
    expect(getElapsed(timer())).toBe(100);
  });
  it("ignores distance while paused", () => {
    start();
    useTimerStore.getState().pause();
    useTimerStore.getState().addStep(50, false);
    expect(timer().distanceM).toBe(0);
  });
});

describe("finishing", () => {
  it("saves what was really done when stopped early", () => {
    start();
    useTimerStore.getState().addStep(800, false);
    after(600);
    expect(finishWorkout()).toBe(true);
    expect(getStoredData().exerciseLogs).toMatchObject([{ exerciseId: "walking", durationMinutes: 10, distanceM: 800 }]);
    expect(finishWorkout()).toBe(false);
    expect(getStoredData().exerciseLogs).toHaveLength(1);
  });
  it("records the real end when the phone slept past it", () => {
    start(10);
    after(5400);
    finishWorkout();
    expect(getStoredData().exerciseLogs[0]).toMatchObject({ durationMinutes: 10, completedAt: new Date(START + 600_000).toISOString() });
  });
  it("doesn't save a mis-tap", () => {
    start();
    after(12);
    expect(finishWorkout()).toBe(false);
    expect(getStoredData()?.exerciseLogs ?? []).toEqual([]);
  });
});

it("live text has the stats and end time", () => {
  start();
  useTimerStore.getState().addStep(1000, false);
  after(600);
  expect(describeWorkout(timer())).toMatchObject({ remaining: 1200, stats: "1.00 km · 10:00 /km · ~50 kcal", ends: expect.stringMatching(/10:30/) });
  useTimerStore.getState().pause();
  expect(describeWorkout(timer()).ends).toBeNull();
});

describe("lock-screen text", () => {
  const text = (seconds: number) => {
    after(seconds);
    const { title, subtitle, lap } = describeForLockScreen(timer());
    return [title, subtitle, Math.round(lap * 100)];
  };
  it("shows distance, pace, calories and how far round the track", () => {
    start();
    expect(text(5)).toEqual(["Walking · 0 m", "0 kcal · 0% done", 0]);
    useTimerStore.getState().addStep(1240, false);
    expect(text(754)).toEqual(["Walking · 1.24 km", "10:08 /km · 63 kcal · 41% done", 42]);
    useTimerStore.getState().pause();
    expect(text(900)[0]).toBe("Walking paused · 1.24 km");
  });
  it("starts a new lap every ten minutes without a goal", () => {
    start(0);
    expect(text(300)).toEqual(["Walking · 0 m", "25 kcal", 50]);
    expect(text(660)[2]).toBe(10);
  });
  it("leaves distance out when there is none", () => {
    useTimerStore.getState().start({ exerciseId: "planks", name: "Planks", tracksDistance: false, totalDuration: 120 });
    expect(text(60)).toEqual(["Planks", "3 kcal · 50% done", 50]);
  });
});

describe("GPS", () => {
  const fix = (metresNorth: number, seconds: number, accuracy = 5) => ({ lat: 6.5 + metresNorth / 111_195, lon: 3.35, accuracy, time: seconds * 1000 });
  const total = (fixes: ReturnType<typeof fix>[]) => {
    const add = createDistanceFilter(10);
    return Math.round(fixes.reduce((sum, f) => sum + (add(f)?.metres ?? 0), 0));
  };
  it("adds up a steady walk", () => expect(total(Array.from({ length: 61 }, (_, i) => fix(i * 1.4, i)))).toBeGreaterThan(78));
  it("ignores wobble while standing still", () => expect(total([0, 2, -2, 3, 1, -3, 2].map((m, i) => fix(m, i)))).toBe(0));
  it("ignores one wild jump", () => expect(total([fix(0, 0), fix(10, 5), fix(4000, 6), fix(20, 10)])).toBe(20));
  it("recovers when the first fix was the wrong one", () => expect(total([fix(5000, 0), fix(0, 1), fix(1, 2), fix(2, 3), fix(12, 8)])).toBe(10));
  it("ignores inaccurate fixes", () => expect(total([fix(0, 0), fix(60, 20, 200)])).toBe(0));
});

describe("fasting", () => {
  it("records a fast that ended while the app was closed at its planned end", () => {
    const fast = startFastingSession("16-8", 16);
    after(30 * 3600);
    endFastingSession(true, undefined, new Date(fast.endTime));
    expect(getFastingState()).toMatchObject({ currentSession: null, totalFastingHours: 16, longestFast: 16, currentStreak: 1 });
  });
  it("ending early breaks the run", () => {
    startFastingSession("16-8", 16);
    after(3 * 3600);
    endFastingSession(false);
    expect(getFastingState().completedSessions[0].completed).toBe(false);
    expect(getFastingState().currentStreak).toBe(0);
  });
  it("names the phase", () => expect([0, 4, 11.9, 12, 40].map((h) => getFastingPhase(h).name)).toEqual(["Fed State", "Early Fasting", "Fasting State", "Ketosis Zone", "Deep Ketosis"]));
});

describe("numbers", () => {
  it("formats time", () => {
    expect([formatClock(65), formatClock(3661), formatClock(-5)]).toEqual(["01:05", "1:01:01", "00:00"]);
    expect([formatHours(59), formatHours(57_599)]).toEqual(["1m", "16h 00m"]);
  });
  it("shows no pace until there is one", () => {
    expect(formatPace("walking", 20, 60)).toBeNull();
    expect(formatPace("cycling", 5000, 900)).toBe("20.0 km/h");
  });
  it("estimates calories from body weight", () => expect(estimateCalories("walking", 3600, 80)).toBe(344));
  it("puts BMI on the right part of the bar", () => {
    expect(calculateBmi(70, 175).band).toBe(1);
    expect([bmiPosition(10), bmiPosition(18.5), bmiPosition(25), bmiPosition(30), bmiPosition(60)]).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });
  it("tracks goals in both directions", () => {
    expect(goalProgress(80, 75, 70)).toEqual({ percent: 50, reached: false });
    expect(goalProgress(50, 55, 55)).toEqual({ percent: 100, reached: true });
    expect(goalProgress(70, 70, 70)).toEqual({ percent: 100, reached: true });
    expect(goalProgress(80, 85, 70).percent).toBe(0);
  });
});
