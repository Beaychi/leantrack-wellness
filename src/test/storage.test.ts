import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dateKey, daysBetween, lastDays, shiftKey } from "@/lib/date";
import { getActiveMinutes, getCurrentDayNumber, getStoredData, getStreak, logCheat, logExerciseCompletion, markMealComplete, resetCycle, saveStoredData, unmarkMealComplete } from "@/lib/storage";

const at = (iso: string) => vi.setSystemTime(new Date(iso));

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  at("2026-03-10T12:00:00+01:00");
});
afterEach(() => vi.useRealTimers());

describe("days", () => {
  it("uses the local day, not the UTC day", () => {
    at("2026-12-29T00:30:00+01:00"); // still the 28th in UTC
    expect(dateKey()).toBe("2026-12-29");
  });
  it("counts across months and leap days", () => {
    expect(shiftKey("2028-02-28", 1)).toBe("2028-02-29");
    expect(shiftKey("2027-01-01", -1)).toBe("2026-12-31");
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(lastDays(3)).toEqual(["2026-03-08", "2026-03-09", "2026-03-10"]);
  });
  it("goes round the 7-day cycle", () => {
    expect(getCurrentDayNumber("2026-03-10")).toBe(1);
    expect(getCurrentDayNumber("2026-03-04")).toBe(7);
    expect(getCurrentDayNumber("2026-03-03")).toBe(1);
    expect(getCurrentDayNumber("2026-03-11")).toBe(7); // clock moved back: still 1 to 7
  });
});

describe("streak", () => {
  it("starts at 1 with the first meal and grows once a day", () => {
    markMealComplete("a");
    markMealComplete("b");
    expect(getStreak()).toBe(1);
    at("2026-03-11T09:00:00+01:00");
    markMealComplete("a");
    expect(getStreak()).toBe(2);
  });
  it("lasts through today, ends after a missed day, then restarts at 1", () => {
    saveStoredData({ streakDays: 12, lastActiveDate: "2026-03-09" });
    expect(getStreak()).toBe(12);
    at("2026-03-11T09:00:00+01:00");
    expect(getStreak()).toBe(0);
    markMealComplete("a");
    expect(getStreak()).toBe(1);
  });
  it("resets for a rule or a custom item, not for a small slip", () => {
    localStorage.setItem("leantrack_custom_cheat_items", '["Puff puff"]');
    const cheat = (cheatType: string) => logCheat({ cheatType, description: "x", timestamp: "" });
    saveStoredData({ streakDays: 5, lastActiveDate: "2026-03-10" });
    expect(cheat("late-eating")).toBe(false);
    expect(getStreak()).toBe(5);
    expect(cheat("custom-puff-puff")).toBe(true);
    expect(getStreak()).toBe(0);
  });
});

describe("history", () => {
  it("survives a new cycle", () => {
    markMealComplete("a");
    logExerciseCompletion("walking", "Walking", 20);
    resetCycle();
    expect(getStoredData().completedMeals["2026-03-10"]).toEqual(["a"]);
    expect(getActiveMinutes()).toBe(20);
    expect(getStoredData().streakDays).toBe(0);
  });
  it("lets a meal be undone", () => {
    markMealComplete("a");
    unmarkMealComplete("a");
    expect(getStoredData().completedMeals["2026-03-10"]).toEqual([]);
  });
  it("opens data saved by an older version", () => {
    localStorage.setItem("leantrack_data", JSON.stringify({ streakDays: 2, mealReminders: { lunch: "12:00" } }));
    const data = getStoredData();
    expect(data.mealReminders).toEqual({ breakfast: "08:00", lunch: "12:00", dinner: "19:00" });
    expect(data.exerciseLogs).toEqual([]);
  });
  it("doesn't crash on damaged data or a full disk", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    localStorage.setItem("leantrack_data", "{oops");
    expect(getStoredData()).toBeNull();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
    expect(saveStoredData({ streakDays: 1 })).toBe(false);
  });
});
