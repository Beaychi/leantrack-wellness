/**
 * Free, offline 7-day plan built from the app's own Nigerian recipes.
 * Used when the AI planner can't be reached or has no credits.
 */
import { dietPlan } from "./dietPlan";
import type { DynamicDayPlan, DynamicMeal } from "./meal-plan";

type MealType = DynamicMeal["type"];
type Recipe = Omit<DynamicMeal, "id" | "type" | "time">;

const recipe = (
  name: string, description: string, ingredients: string[], instructions: string[],
  calories: number, protein: string, carbs: string, fats: string,
): Recipe => ({ name, description, ingredients, instructions, nutritionalInfo: { calories, protein, carbs, fats } });

const BREAKFASTS: Recipe[] = [
  recipe("Oats with Banana", "Small bowl of oats, half a banana", ["1/2 cup oats", "1 cup water", "1/2 banana (sliced)", "Pinch of cinnamon"], ["Simmer the oats in water for 5 minutes", "Stir in the cinnamon", "Top with banana"], 230, "7g", "44g", "4g"),
  recipe("Vegetable Omelette with Watermelon", "2-egg omelette, watermelon on the side", ["2 eggs", "Handful of spinach", "1 tomato (diced)", "1 tsp vegetable oil", "1 cup watermelon"], ["Whisk the eggs", "Soften the spinach and tomato in the oil", "Add the eggs and cook until set", "Serve with watermelon"], 270, "15g", "17g", "15g"),
  recipe("Moi Moi with Pap", "1 wrap moi moi, small cup of unsweetened pap", ["1 cup blended beans", "Onion", "1 tsp vegetable oil", "3 tbsp corn pap (ogi)"], ["Season the blended beans with onion and oil", "Steam in wraps for 40 minutes", "Stir hot water into the pap until thick", "Serve without sugar"], 320, "16g", "50g", "7g"),
  recipe("Pawpaw, Boiled Egg & Cucumber", "2 boiled eggs with fresh pawpaw", ["2 eggs", "1 cup pawpaw (cubed)", "1/2 cucumber (sliced)"], ["Boil the eggs for 9 minutes", "Slice the fruit and cucumber", "Serve together"], 220, "13g", "19g", "10g"),
  recipe("Boiled Plantain with Garden Egg Sauce", "Half a plantain, vegetable sauce", ["1/2 unripe plantain", "3 garden eggs (chopped)", "1 tomato", "Onion", "1 tsp palm oil"], ["Boil the plantain until tender", "Cook the garden eggs, tomato and onion in the oil", "Serve the sauce over the plantain"], 260, "4g", "52g", "5g"),
  recipe("Sweet Potato with Spinach", "1 small sweet potato, steamed spinach", ["1 small sweet potato", "2 cups spinach", "Onion", "1 tsp vegetable oil"], ["Boil the sweet potato", "Steam the spinach with onion and oil", "Serve together"], 210, "5g", "38g", "5g"),
  recipe("Fruit Bowl with Oats", "Pawpaw, watermelon and pineapple with toasted oats", ["1/2 cup pawpaw", "1/2 cup watermelon", "1/2 cup pineapple", "1/4 cup oats (toasted)"], ["Cube the fruit", "Toast the oats in a dry pan", "Sprinkle over the fruit"], 200, "5g", "42g", "2g"),
];

const fromDietPlan = (type: "meal1" | "meal2"): Recipe[] =>
  dietPlan.flatMap((d) => d.meals.filter((m) => m.type === type)).map(({ name, description, ingredients, instructions, nutritionalInfo }) =>
    ({ name, description, ingredients, instructions, nutritionalInfo }));

const POOLS: Record<MealType, Recipe[]> = {
  breakfast: BREAKFASTS,
  lunch: fromDietPlan("meal1"),
  dinner: fromDietPlan("meal2"),
};

const MEAT = ["chicken", "beef", "meat", "fish", "turkey", "goat", "pork"];
const DIET_BLOCKS: Record<string, string[]> = {
  vegetarian: MEAT,
  vegan: [...MEAT, "egg", "milk", "cheese", "yogurt", "butter", "honey"],
};

/** "garden egg" is a vegetable, not an egg. */
const recipeText = (r: Pick<Recipe, "name" | "description" | "ingredients">) =>
  [r.name, r.description, ...r.ingredients].join(" ").toLowerCase().replace(/garden eggs?/g, "aubergine");

export const findBlocked = (r: Pick<Recipe, "name" | "description" | "ingredients">, keywords: string[]): string[] => {
  const text = recipeText(r);
  return [...new Set(keywords.map((k) => k.trim().toLowerCase()).filter((k) => k && text.includes(k)))];
};

export interface LocalPlanOptions {
  mealTypes: string[];
  /** Allergy keywords: anything containing one is left out */
  avoid: string[];
  dietPreference?: string;
  times?: Partial<Record<MealType, string>>;
}

const DEFAULT_TIMES: Record<MealType, string> = { breakfast: "07:30", lunch: "13:00", dinner: "19:00" };

/** Returns null when every built-in recipe conflicts with the user's restrictions. */
export const buildLocalPlan = ({ mealTypes, avoid, dietPreference, times }: LocalPlanOptions): DynamicDayPlan[] | null => {
  const blocked = [...avoid, ...(DIET_BLOCKS[dietPreference ?? ""] ?? [])];
  const allowed = (r: Recipe) => findBlocked(r, blocked).length === 0;
  const anySafe = Object.values(POOLS).flat().filter(allowed);
  if (anySafe.length === 0) return null;

  const types = (["breakfast", "lunch", "dinner"] as const).filter((t) => mealTypes.includes(t));
  const pools = Object.fromEntries(
    types.map((t) => {
      const own = POOLS[t].filter(allowed);
      return [t, own.length > 0 ? own : anySafe];
    }),
  ) as Record<MealType, Recipe[]>;

  return Array.from({ length: 7 }, (_, i) => ({
    day: i + 1,
    waterIntake: dietPlan[i]?.waterIntake ?? "2-3 liters",
    notes: dietPlan[i]?.notes ?? "",
    meals: types.map((type) => ({
      ...pools[type][i % pools[type].length],
      id: `d${i + 1}-${type}`,
      type,
      time: times?.[type] || DEFAULT_TIMES[type],
    })),
  }));
};
