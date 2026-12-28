import { beforeEach, describe, expect, it } from "vitest";
import { buildLocalPlan, findBlocked } from "@/lib/local-plan";
import { normalizePlan } from "@/lib/meal-plan";
import { CUSTOM_CHEAT_ITEMS_KEY, detectViolation } from "@/lib/violations";

beforeEach(() => localStorage.clear());

const ALL = ["breakfast", "lunch", "dinner"];

describe("cheat detection", () => {
  it.each(["Ginger tea", "Kale salad", "Chicken drumstick", "Rice cakes", "Non-alcoholic wine", "Sugar-free soda", "Original jollof", ""])("allows %s", (food) => {
    expect(detectViolation(food)).toBeNull();
  });
  it.each([["Glass of red wine", "alcohol"], ["2 beers", "alcohol"], ["Gin", "alcohol"], ["Groundnuts", "peanuts"], ["Indomie noodles", "pasta"], ["Meat pizza", "pizza"], ["Chocolate cake", "junk-food"]])("catches %s", (food, id) => {
    expect(detectViolation(food)?.id).toBe(id);
  });
  it("knows the user's own items", () => {
    localStorage.setItem(CUSTOM_CHEAT_ITEMS_KEY, '["Puff puff", "C++ (snack)"]');
    expect(detectViolation("two puff puffs")?.id).toBe("custom-puff-puff");
    expect(detectViolation("puffed rice")).toBeNull();
  });
});

describe("built-in plan", () => {
  it("has 7 days with only the chosen meals, at the user's times", () => {
    const plan = buildLocalPlan({ mealTypes: ["lunch", "dinner"], avoid: [], times: { lunch: "12:15" } });
    expect(plan).toHaveLength(7);
    expect(plan[0].meals.map((m) => m.type)).toEqual(["lunch", "dinner"]);
    expect(plan[0].meals[0].time).toBe("12:15");
    expect(new Set(plan.flatMap((d) => d.meals.map((m) => m.id))).size).toBe(14);
  });
  it.each([["fish"], ["egg"], ["beans"], ["egg", "fish", "chicken"]])("never contains %s", (...avoid) => {
    const plan = buildLocalPlan({ mealTypes: ALL, avoid });
    for (const meal of plan.flatMap((d) => d.meals)) expect(findBlocked(meal, avoid), meal.name).toEqual([]);
  });
  it("keeps to a vegan diet", () => {
    const plan = buildLocalPlan({ mealTypes: ALL, avoid: [], dietPreference: "vegan" });
    for (const meal of plan.flatMap((d) => d.meals)) expect(findBlocked(meal, ["chicken", "fish", "beef", "egg", "milk"]), meal.name).toEqual([]);
  });
  it("doesn't mistake garden eggs for eggs", () => {
    expect(findBlocked({ name: "Garden egg sauce", description: "", ingredients: ["3 garden eggs"] }, ["egg"])).toEqual([]);
  });
  it("makes no plan rather than an unsafe one", () => {
    expect(buildLocalPlan({ mealTypes: ALL, avoid: ["e", "a", "o", "i"] })).toBeNull();
  });
});

describe("AI plan", () => {
  const day = (n: number) => ({ day: n, meals: [{ id: "same", type: "lunch", name: "Rice" }, { id: "same", type: "lunch", name: "Yam", nutritionalInfo: { calories: "410.6" } }] });
  it("is repaired when fields are missing or ids repeat", () => {
    const plan = normalizePlan([1, 2, 3, 4, 5, 6, 7].map(day));
    expect(new Set(plan.flatMap((d) => d.meals.map((m) => m.id))).size).toBe(14);
    expect(plan[0].meals[0].ingredients).toEqual([]);
    expect(plan[0].meals[1].nutritionalInfo.calories).toBe(411);
  });
  it.each([[null], [[]], [[day(1)]], [{ plan: 1 }], [[1, 2, 3, 4, 5, 6, 7].map((n) => ({ day: n, meals: [] }))]])("is refused when unusable (%#)", (raw) => {
    expect(normalizePlan(raw)).toBeNull();
  });
});
