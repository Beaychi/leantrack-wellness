/**
 * Making a meal plan, independent of any page.
 *
 * The AI can take a minute, and people don't sit and watch. The request is kept here
 * and saved on the device: it carries on while other pages are open, starts again
 * if the phone froze or closed the app halfway, and says so when the plan is ready.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { askAI, saveAiPlan, saveBuiltInPlan, type MealPreferences } from "./plan-generator";

interface PlanJob {
  id: string;
  preferences: MealPreferences;
  mealTypes: string[];
  /** Times the AI has been asked */
  tries: number;
}

export interface PlanResult {
  ok: boolean;
  text: string;
}

const STORAGE_KEY = "leantrack_plan_job";
/** Leaving the app cuts the request off. After this many, use the built-in recipes. */
const MAX_TRIES = 3;

export const usePlanJob = create<{ job: PlanJob | null; result: PlanResult | null }>()(
  persist(() => ({ job: null as PlanJob | null, result: null as PlanResult | null }), {
    name: STORAGE_KEY,
    partialize: ({ job }) => ({ job, result: null }),
  }),
);

/** Cancelled, replaced by a newer request, or finished by another tab. */
const isCurrent = (id: string): boolean => {
  try {
    return usePlanJob.getState().job?.id === id && JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")?.state?.job?.id === id;
  } catch {
    return false;
  }
};

const untilOnScreen = () =>
  new Promise<void>((resolve) => {
    const check = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", check);
      resolve();
    };
    document.addEventListener("visibilitychange", check);
    check();
  });

const builtInResult = (preferences: MealPreferences, mealTypes: string[], aiFailed: boolean): PlanResult => {
  if (!saveBuiltInPlan(preferences, mealTypes)) {
    return { ok: false, text: "Every built-in meal contains something you avoid, so no plan was made. Check your allergies in Profile." };
  }
  if (!aiFailed) return { ok: true, text: "Your plan is ready!" };
  const keto = preferences.dietPreference === "keto" ? " They aren't low-carb meals." : "";
  return { ok: true, text: `The AI planner can't be reached right now, so this plan uses the built-in Nigerian recipes.${keto}` };
};

let workingOn = "";

const run = async () => {
  const id = usePlanJob.getState().job?.id;
  if (!id || workingOn === id) return;
  workingOn = id;
  while (isCurrent(id)) {
    const { job } = usePlanJob.getState();
    const { preferences, mealTypes } = job;
    if (job.tries >= MAX_TRIES) {
      usePlanJob.setState({ job: null, result: builtInResult(preferences, mealTypes, true) });
      break;
    }
    usePlanJob.setState({ job: { ...job, tries: job.tries + 1 } });

    let leftApp = document.visibilityState !== "visible";
    const onLeave = () => (leftApp = true);
    document.addEventListener("visibilitychange", onLeave);
    const plan = await askAI(preferences, mealTypes);
    document.removeEventListener("visibilitychange", onLeave);

    if (!isCurrent(id)) break;
    if (plan) {
      saveAiPlan(plan);
      usePlanJob.setState({ job: null, result: { ok: true, text: "Your meal plan is ready!" } });
    } else if (leftApp && job.tries + 1 < MAX_TRIES) {
      await untilOnScreen(); // cut off by leaving, not refused: ask again
    } else {
      usePlanJob.setState({ job: null, result: builtInResult(preferences, mealTypes, true) });
    }
  }
  if (workingOn === id) workingOn = "";
};

export const startPlanJob = (preferences: MealPreferences, mealTypes: string[]) => {
  usePlanJob.setState({ job: { id: `p_${Date.now()}`, preferences, mealTypes, tries: 0 }, result: null });
  run();
};

/** The ready-made plan needs no waiting. */
export const makeBuiltInPlan = (preferences: MealPreferences, mealTypes: string[]) =>
  usePlanJob.setState({ job: null, result: builtInResult(preferences, mealTypes, false) });

export const cancelPlanJob = () => usePlanJob.setState({ job: null });

/** Called when the app opens, to pick up a request it was closed on. */
export const resumePlanJob = () => {
  run();
};
