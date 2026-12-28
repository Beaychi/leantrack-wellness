import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PUSH_SYNCED_KEY, checkReminders, updatesInPlace } from "@/lib/notifications";
import { getDefaultData } from "@/lib/storage";
import { showFastingNotification, showWorkoutDone, showWorkoutNotification } from "@/lib/timer-notifications";
import { startFastingSession } from "@/lib/fasting";
import { useTimerStore, type WorkoutSummary } from "@/store/timerStore";

const shown = vi.fn();
const phone = (vendor: string) => Object.defineProperty(navigator, "vendor", { value: vendor, configurable: true });
const IPHONE = "Apple Computer, Inc.";
const ANDROID = "Google Inc.";
const at = (time: string) => new Date(`2026-03-10T${time}:00`);
const settled = () => new Promise((resolve) => setTimeout(resolve, 5));

beforeEach(() => {
  localStorage.clear();
  shown.mockReset();
  vi.stubGlobal("Notification", { permission: "granted" });
  Object.defineProperty(navigator, "serviceWorker", {
    value: { ready: Promise.resolve({ showNotification: async (title: string) => shown(title), getNotifications: async () => [] }) },
    configurable: true,
  });
  localStorage.setItem("leantrack_data", JSON.stringify({ ...getDefaultData(), notificationsEnabled: true }));
  useTimerStore.setState({ timer: null, summary: null });
});
afterEach(() => vi.unstubAllGlobals());

describe("live notifications", () => {
  const begin = () => {
    useTimerStore.getState().start({ exerciseId: "walking", name: "Walking", tracksDistance: true, totalDuration: 600 });
    return useTimerStore.getState().timer;
  };
  const summary = (reachedGoal: boolean) => ({ name: "Walking", seconds: 600, distanceM: 0, calories: 40, reachedGoal }) as WorkoutSummary;

  it("are updated on Android", async () => {
    phone(ANDROID);
    expect(updatesInPlace()).toBe(true);
    await showWorkoutNotification(begin());
    expect(shown).toHaveBeenCalledTimes(1);
  });
  it("never pile up on an iPhone", async () => {
    phone(IPHONE);
    const timer = begin();
    startFastingSession("16-8", 16);
    for (let i = 0; i < 20; i++) {
      await showWorkoutNotification(timer);
      await showFastingNotification();
    }
    await showWorkoutDone(summary(false));
    expect(shown).not.toHaveBeenCalled();
    await showWorkoutDone(summary(true));
    expect(shown).toHaveBeenCalledTimes(1);
  });
});

describe("reminders the server also sends", () => {
  const lunch = async (time: string) => {
    checkReminders(at(time));
    await settled();
    return shown.mock.calls.length;
  };
  it("come from the app on time when the server doesn't know this phone", async () => {
    phone(IPHONE);
    expect(await lunch("13:00")).toBe(1);
    expect(await lunch("13:05")).toBe(1);
  });
  it("give the server a head start on an iPhone, then fill in", async () => {
    phone(IPHONE);
    localStorage.setItem(PUSH_SYNCED_KEY, "2026-03-10");
    expect(await lunch("13:00")).toBe(0);
    expect(await lunch("13:05")).toBe(0);
    expect(await lunch("13:06")).toBe(1);
    expect(await lunch("13:07")).toBe(1);
  });
  it("don't wait on Android, where the second replaces the first", async () => {
    phone(ANDROID);
    localStorage.setItem(PUSH_SYNCED_KEY, "2026-03-10");
    expect(await lunch("13:00")).toBe(1);
  });
});
