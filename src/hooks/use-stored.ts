import { useEffect, useRef, useState } from "react";
import { todayKey } from "@/lib/date";

const EVENTS = [
  "dataUpdated",
  "mealCompleted",
  "waterUpdated",
  "exerciseCompleted",
  "weightUpdated",
  "goalWeightUpdated",
  "measurementsUpdated",
  "foodEntryAdded",
  "mealPlanUpdated",
  "fastingUpdated",
  "profileUpdated",
];

/**
 * Reads saved data and reads it again whenever something is saved (here or in
 * another tab), when the app comes back to the screen, and when a new day starts.
 *
 *   const data = useStored(getStoredData);
 */
export const useStored = <T,>(read: () => T): T => {
  const [value, setValue] = useState<T>(read);
  const latest = useRef(read);
  latest.current = read;

  useEffect(() => {
    const refresh = () => setValue(() => latest.current());
    let day = todayKey();
    const checkDay = () => {
      if (todayKey() === day) return;
      day = todayKey();
      refresh();
    };
    EVENTS.forEach((e) => window.addEventListener(e, refresh));
    window.addEventListener("storage", refresh);
    document.addEventListener("visibilitychange", checkDay);
    const interval = window.setInterval(checkDay, 30_000);
    return () => {
      EVENTS.forEach((e) => window.removeEventListener(e, refresh));
      window.removeEventListener("storage", refresh);
      document.removeEventListener("visibilitychange", checkDay);
      window.clearInterval(interval);
    };
  }, []);

  return value;
};
