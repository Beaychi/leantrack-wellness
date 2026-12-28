import { beforeEach, describe, expect, it, vi } from "vitest";
import { averageHeart, caloriesFromHeart, heartZone, maxHeartRate, parseHeartRate, zoneShares, type HeartSample } from "@/lib/heart-rate";
import { computeSplits, metresBetween, simplify, tidyRoute, toGpx, type Route, type RoutePoint } from "@/lib/route";
import { getStoredData, logExerciseCompletion } from "@/lib/storage";
import { deleteWorkout, getWorkoutDetails, saveWorkoutDetails, thinHeart } from "@/lib/workout-details";
import { spokenTime } from "@/lib/workout-metrics";

beforeEach(() => localStorage.clear());

const bytes = (...b: number[]) => new DataView(new Uint8Array(b).buffer);
/** A straight walk north: one point every `step` metres and `pace` seconds per km. */
const walk = (metres: number, pace = 720, step = 10, startAt = 0): RoutePoint[] =>
  Array.from({ length: metres / step + 1 }, (_, i) => [6.5 + (i * step) / 111_194.9, 3.35, startAt + (i * step * pace) / 1000]);

describe("watch signal", () => {
  it("reads short and long values", () => {
    expect(parseHeartRate(bytes(0b00000, 72))).toBe(72);
    expect(parseHeartRate(bytes(0b10001, 150, 0, 9, 9))).toBe(150);
  });
  it("ignores a watch that's off the wrist, or has no pulse yet", () => {
    expect(parseHeartRate(bytes(0b100, 80))).toBeNull();
    expect(parseHeartRate(bytes(0b110, 80))).toBe(80);
    expect(parseHeartRate(bytes(0, 0))).toBeNull();
  });
});

describe("heart rate", () => {
  it("puts beats into zones", () => {
    expect(maxHeartRate(40)).toBe(180);
    expect([80, 108, 126, 144, 162, 200].map((bpm) => heartZone(bpm, 180))).toEqual([0, 1, 2, 3, 4, 4]);
    expect(zoneShares([[0, 80], [5, 130], [10, 130], [15, 170]], 180)).toEqual([0.25, 0, 0.5, 0, 0.25]);
  });
  it("estimates calories only where the formula holds", () => {
    expect(caloriesFromHeart(130, 1800, "Male", 30, 75)).toBe(343);
    expect(caloriesFromHeart(130, 1800, "Female", 30, 65)).toBe(228);
    expect(caloriesFromHeart(80, 1800, "Male", 30, 75)).toBeNull();
    expect(caloriesFromHeart(130, 1800, "", 30, 75)).toBeNull();
  });
  it("averages, and thins long recordings without losing the shape", () => {
    expect(averageHeart([])).toBeNull();
    const long: HeartSample[] = Array.from({ length: 1000 }, (_, i) => [i * 5, i < 500 ? 100 : 160]);
    const thin = thinHeart(long, 100);
    expect(thin).toHaveLength(100);
    expect([thin[0], thin.at(-1)[1]]).toEqual([[0, 100], 160]);
  });
});

describe("splits", () => {
  it("times each kilometre and the rest", () => {
    expect(computeSplits([walk(2500)])).toEqual([
      { km: 1, distanceKm: 1, seconds: 720 },
      { km: 2, distanceKm: 1, seconds: 720 },
      { km: 3, distanceKm: expect.closeTo(0.5, 2), seconds: 360 },
    ]);
  });
  it("splits a long straight step that crosses several kilometres", () => {
    const [a, , , b] = walk(3000, 600, 1000);
    expect(computeSplits([[a, b]]).map((s) => s.seconds).slice(0, 2)).toEqual([600, 600]);
  });
  it("leaves out pauses", () => {
    const second = walk(500, 720, 10, 360);
    expect(computeSplits([walk(500), second])[0].seconds).toBe(720);
  });
  it("is empty for no route", () => expect(computeSplits([])).toEqual([]));
});

describe("route", () => {
  it("measures distance", () => expect(metresBetween(6.5, 3.35, 6.5 + 1 / 111.1949, 3.35)).toBeCloseTo(1000, 0));
  it("keeps corners and drops points on a straight line", () => {
    const north = walk(500);
    const corner = north.at(-1);
    const east: RoutePoint[] = Array.from({ length: 30 }, (_, i) => [corner[0], corner[1] + (i + 1) * 0.0001, 360 + i * 8]);
    expect(simplify([...north, ...east])).toEqual([north[0], corner, east.at(-1)]);
  });
  it("copes with thousands of points", () => {
    const wobble: RoutePoint[] = Array.from({ length: 6000 }, (_, i) => [6.5 + i * 0.00005, 3.35 + Math.sin(i / 40) * 0.001, i]);
    const size = simplify(wobble).length;
    expect(size).toBeGreaterThan(50);
    expect(size).toBeLessThan(1500);
  });
  it("stays one line on a long straight road, however few points are left", () => {
    const saved = tidyRoute([walk(1500)]);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toHaveLength(2);
  });
  it("marks where the screen was off, even when that was the whole walk", () => {
    const [start, end] = [walk(300), walk(300, 720, 10, 900).map(([lat, lon, s]): RoutePoint => [lat + 0.01, lon, s])];
    expect(tidyRoute([[...start, ...end]])).toHaveLength(2);
    expect(tidyRoute([[start[0], end[0]]])).toEqual([[expect.anything()], [expect.anything()]]);
  });
  it("drops stray single points", () => expect(tidyRoute([[[6.5, 3.3, 0]], walk(100)])).toHaveLength(1));
  it("writes a GPX file other apps can read", () => {
    const xml = toGpx([walk(20)], "Walk <3 & more", Date.UTC(2026, 0, 1));
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.querySelectorAll("trkpt")).toHaveLength(3);
    expect(doc.querySelector("trkpt time").textContent).toBe("2026-01-01T00:00:00.000Z");
  });
});

describe("saved details", () => {
  const route: Route = [walk(1200)];
  it("are saved small, and deleted with the workout", () => {
    logExerciseCompletion("walking", "Walking", 14, { completedAt: "2026-01-01T10:00:00.000Z" });
    saveWorkoutDetails("2026-01-01T10:00:00.000Z", route, [[0, 120]]);
    expect(getWorkoutDetails("2026-01-01T10:00:00.000Z").splits).toHaveLength(2);
    expect(localStorage.getItem("leantrack_workout_details").length).toBeLessThan(400);
    deleteWorkout("2026-01-01T10:00:00.000Z");
    expect(getWorkoutDetails("2026-01-01T10:00:00.000Z")).toBeNull();
    expect(getStoredData().exerciseLogs).toEqual([]);
  });
  it("aren't written when there's nothing to keep", () => {
    saveWorkoutDetails("x", [], []);
    expect(localStorage.getItem("leantrack_workout_details")).toBeNull();
  });
  it("make room by dropping the oldest when storage is full", () => {
    saveWorkoutDetails("2026-01-01", route, []);
    saveWorkoutDetails("2026-01-02", route, []);
    const real = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (key: string, value: string) {
      if (value.includes("2026-01-01")) throw new Error("full");
      real.call(this, key, value);
    });
    saveWorkoutDetails("2026-01-03", route, []);
    expect(getWorkoutDetails("2026-01-01")).toBeNull();
    expect(getWorkoutDetails("2026-01-02")).not.toBeNull();
    expect(getWorkoutDetails("2026-01-03")).not.toBeNull();
  });
});

it("says times the way people do", () => {
  expect([spokenTime(61), spokenTime(3600), spokenTime(725)]).toEqual(["1 minute 1 second", "1 hour", "12 minutes 5 seconds"]);
});
