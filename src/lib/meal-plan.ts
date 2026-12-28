// Dynamic meal plan types and storage
import { getRegistration, COMMON_ALLERGIES } from './registration';

export interface DynamicMeal {
  id: string;
  type: 'breakfast' | 'lunch' | 'dinner';
  name: string;
  description: string;
  time: string;
  ingredients: string[];
  instructions: string[];
  nutritionalInfo: {
    calories: number;
    protein: string;
    carbs: string;
    fats: string;
  };
}

export interface DynamicDayPlan {
  day: number;
  meals: DynamicMeal[];
  waterIntake: string;
  notes: string;
}

export interface MealPlanData {
  country: string;
  allergies: string[];
  plan: DynamicDayPlan[];
  generatedAt: string;
  /** Plans saved before this field existed came from the AI planner */
  source?: 'ai' | 'builtin';
}

const MEAL_PLAN_KEY = 'leantrack_meal_plan';

export const getMealPlan = (): MealPlanData | null => {
  try {
    const data = localStorage.getItem(MEAL_PLAN_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

/** The AI occasionally drops fields or repeats ids; make its answer safe to render. */
export const normalizePlan = (raw: unknown): DynamicDayPlan[] | null => {
  if (!Array.isArray(raw)) return null;
  const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
  const days = raw.map((d, i): DynamicDayPlan => {
    const day = Number(d?.day) || i + 1;
    const seen = new Set<string>();
    const meals = (Array.isArray(d?.meals) ? d.meals : [])
      .filter((m: { name?: unknown }) => m?.name)
      .map((m: Record<string, unknown>): DynamicMeal => {
        const type = (['breakfast', 'lunch', 'dinner'].includes(String(m.type)) ? m.type : 'lunch') as DynamicMeal['type'];
        let id = `d${day}-${type}`;
        while (seen.has(id)) id += 'x';
        seen.add(id);
        const n = (m.nutritionalInfo ?? {}) as Record<string, unknown>;
        return {
          id, type,
          name: String(m.name),
          description: String(m.description ?? ''),
          time: String(m.time ?? ''),
          ingredients: list(m.ingredients),
          instructions: list(m.instructions),
          nutritionalInfo: {
            calories: Math.round(Number(n.calories) || 0),
            protein: String(n.protein ?? '0g'),
            carbs: String(n.carbs ?? '0g'),
            fats: String(n.fats ?? '0g'),
          },
        };
      });
    return { day, meals, waterIntake: String(d?.waterIntake ?? '2-3 liters'), notes: String(d?.notes ?? '') };
  });
  return days.length === 7 && days.every((d) => d.meals.length > 0) ? days : null;
};

export const saveMealPlan = (plan: MealPlanData) => {
  localStorage.setItem(MEAL_PLAN_KEY, JSON.stringify(plan));
  window.dispatchEvent(new CustomEvent('mealPlanUpdated'));
};

export const clearMealPlan = () => {
  localStorage.removeItem(MEAL_PLAN_KEY);
};

export const getAllergyKeywords = (): string[] => {
  const registration = getRegistration();
  if (!registration) return [];
  
  const keywords: string[] = [];
  
  registration.allergies.forEach(allergyId => {
    const allergy = COMMON_ALLERGIES.find(a => a.id === allergyId);
    if (allergy) {
      keywords.push(...allergy.keywords);
    }
  });
  
  keywords.push(...registration.customAllergies.map(a => a.toLowerCase()));
  
  return [...new Set(keywords)];
};

export const getDynamicDayPlan = (dayNumber: number): DynamicDayPlan | null => {
  const mealPlan = getMealPlan();
  if (!mealPlan) return null;
  return mealPlan.plan.find(d => d.day === dayNumber) || null;
};

export const getDynamicTodaysMeals = (dayNumber: number): DynamicMeal[] => {
  const dayPlan = getDynamicDayPlan(dayNumber);
  return dayPlan?.meals || [];
};
