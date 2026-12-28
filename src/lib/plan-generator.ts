import { supabase } from "@/integrations/supabase/client";
import { buildLocalPlan } from "./local-plan";
import { getAllergyKeywords, normalizePlan, saveMealPlan, type DynamicDayPlan, type MealPlanData } from "./meal-plan";
import { getRegistration } from "./registration";
import { getDefaultData, getStoredData } from "./storage";

export interface MealPreferences {
  dietPreference: string;
  budgetLevel: string;
  cookingSkill: string;
  foodSource: string;
  prepTime: string;
}

export type PlanResult = "ai" | "builtin" | "none";

const AI_TIMEOUT_MS = 60_000;

const askAI = async (country: string, allergies: string[], mealTypes: string[], preferences: MealPreferences): Promise<DynamicDayPlan[] | null> => {
  try {
    const { data, error } = await Promise.race([
      supabase.functions.invoke("generate-meal-plan", {
        body: { country, allergies, schedule: getRegistration()?.schedule, mealTypes, preferences },
      }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), AI_TIMEOUT_MS)),
    ]);
    return error ? null : normalizePlan(data?.plan);
  } catch {
    return null;
  }
};

const emailPlan = (plan: MealPlanData) => {
  const registration = getRegistration();
  if (!registration?.email) return;
  supabase.functions
    .invoke("send-meal-plan-email", {
      body: { email: registration.email, firstName: registration.firstName || "there", country: plan.country, plan: plan.plan },
    })
    .catch(() => undefined); // The plan is saved on the device either way.
};

/**
 * Makes and saves a 7-day plan. Falls back to the app's own Nigerian recipes when
 * the AI planner can't be used. "none" means every built-in recipe clashes with the
 * user's allergies, and the old plan is left alone.
 */
export const createMealPlan = async (preferences: MealPreferences, mealTypes: string[], useAI: boolean): Promise<PlanResult> => {
  const country = getRegistration()?.country || "Nigeria";
  const allergies = getAllergyKeywords();
  const generatedAt = new Date().toISOString();

  const aiPlan = useAI ? await askAI(country, allergies, mealTypes, preferences) : null;
  if (aiPlan) {
    const saved: MealPlanData = { country, allergies, plan: aiPlan, generatedAt, source: "ai" };
    saveMealPlan(saved);
    emailPlan(saved);
    return "ai";
  }

  const times = (getStoredData() ?? getDefaultData()).mealReminders;
  const plan = buildLocalPlan({ mealTypes, avoid: allergies, dietPreference: preferences.dietPreference, times });
  if (!plan) return "none";
  saveMealPlan({ country: "Nigeria", allergies, plan, generatedAt, source: "builtin" });
  return "builtin";
};
