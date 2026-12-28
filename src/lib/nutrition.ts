import { dateKey, todayKey } from "./date";
import { getJournal } from "./food-journal";
import { getMealPlan } from "./meal-plan";
import { getStoredData, type CalorieGoal } from "./storage";

export const DEFAULT_GOAL: CalorieGoal = { dailyCalories: 1500, protein: 80, carbs: 150, fats: 50 };

export interface Nutrition {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export const getCalorieGoal = (): CalorieGoal => getStoredData()?.calorieGoal ?? DEFAULT_GOAL;

/** Everything eaten today: planned meals ticked off, swaps, and journal entries. */
export const getTodayNutrition = (): Nutrition => {
  const total: Nutrition = { calories: 0, protein: 0, carbs: 0, fats: 0 };
  const add = (n: Partial<Record<keyof Nutrition, number | string>>) => {
    (Object.keys(total) as (keyof Nutrition)[]).forEach((k) => {
      total[k] += Math.round(parseFloat(String(n[k] ?? 0)) || 0);
    });
  };

  const today = todayKey();
  const data = getStoredData();
  const planned = getMealPlan()?.plan.flatMap((d) => d.meals) ?? [];
  const swaps = data?.alternativeMeals[today] ?? [];

  (data?.completedMeals[today] ?? []).forEach((id) => {
    const swap = swaps.find((s) => s.mealId === id);
    const meal = planned.find((m) => m.id === id);
    if (swap) add(swap);
    else if (meal) add(meal.nutritionalInfo);
  });

  getJournal()
    .filter((e) => dateKey(new Date(e.createdAt)) === today)
    .forEach((e) => add({ calories: e.calories, protein: e.protein, carbs: e.carbs, fats: e.fats }));

  return total;
};
