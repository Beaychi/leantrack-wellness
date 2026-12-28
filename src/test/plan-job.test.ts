import { beforeEach, describe, expect, it, vi } from "vitest";
import { getMealPlan } from "@/lib/meal-plan";
import { cancelPlanJob, resumePlanJob, startPlanJob, usePlanJob } from "@/lib/plan-job";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

const preferences = { dietPreference: "balanced", budgetLevel: "medium", cookingSkill: "basic", foodSource: "local", prepTime: "30" };
const week = Array.from({ length: 7 }, (_, i) => ({ day: i + 1, meals: [{ type: "lunch", name: `AI meal ${i + 1}` }] }));
const refused = { data: null, error: new Error("offline") };
const screen = (state: "visible" | "hidden") => {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
};
const done = () => vi.waitFor(() => expect(usePlanJob.getState().job).toBeNull());

beforeEach(async () => {
  cancelPlanJob();
  await new Promise((resolve) => setTimeout(resolve, 2));
  localStorage.clear();
  invoke.mockReset();
  usePlanJob.setState({ job: null, result: null });
  screen("visible");
});

describe("making a plan", () => {
  it("saves the AI plan without any page being open", async () => {
    invoke.mockResolvedValue({ data: { plan: week }, error: null });
    startPlanJob(preferences, ["lunch"]);
    await done();
    expect(getMealPlan()).toMatchObject({ source: "ai" });
    expect(usePlanJob.getState().result).toEqual({ ok: true, text: "Your meal plan is ready!" });
  });

  it("uses the built-in recipes straight away when the AI is down", async () => {
    invoke.mockResolvedValue(refused);
    startPlanJob(preferences, ["lunch"]);
    await done();
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(getMealPlan()).toMatchObject({ source: "builtin" });
  });

  it("asks again on return when leaving the app cut it off", async () => {
    let fail: (value: unknown) => void;
    invoke.mockReturnValueOnce(new Promise((resolve) => (fail = resolve))).mockResolvedValue({ data: { plan: week }, error: null });
    startPlanJob(preferences, ["lunch"]);
    screen("hidden");
    fail(refused);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(getMealPlan()).toBeNull();
    expect(invoke).toHaveBeenCalledTimes(1);
    screen("visible");
    await done();
    expect(getMealPlan()).toMatchObject({ source: "ai" });
  });

  it("gives up on the AI after three interrupted tries", async () => {
    usePlanJob.setState({ job: { id: "p_1", preferences, mealTypes: ["lunch"], tries: 3 } });
    resumePlanJob();
    await done();
    expect(invoke).not.toHaveBeenCalled();
    expect(getMealPlan()).toMatchObject({ source: "builtin" });
  });

  it("keeps the old plan when cancelled", async () => {
    let answer: (value: unknown) => void;
    invoke.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    startPlanJob(preferences, ["lunch"]);
    cancelPlanJob();
    answer({ data: { plan: week }, error: null });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(getMealPlan()).toBeNull();
    expect(usePlanJob.getState().result).toBeNull();
  });
});
