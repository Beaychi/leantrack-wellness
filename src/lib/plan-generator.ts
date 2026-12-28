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

/** Seconds on screen before giving up on the AI. */
const AI_PATIENCE = 60;

/**
 * A phone freezes an app you leave, and its connection usually dies with it. Time
 * away doesn't count as the AI being slow, but after a freeze there's little point
 * in waiting long for an answer that was probably lost.
 */
const waitForAI = <T,>(answer: Promise<T>): Promise<T> => {
  let timer: number;
  const patience = new Promise<never>((_, reject) => {
    let left = AI_PATIENCE;
    let last = Date.now();
    timer = window.setInterval(() => {
      if (Date.now() - last > 5000) left = Math.min(left, 10);
      last = Date.now();
      if (document.visibilityState === "visible" && --left <= 0) reject(new Error("timeout"));
    }, 1000);
  });
  return Promise.race([answer, patience]).finally(() => window.clearInterval(timer));
};

const planCountry = () => getRegistration()?.country || "Nigeria";

/** null when the AI planner can't be used. */
export const askAI = async (preferences: MealPreferences, mealTypes: string[]): Promise<DynamicDayPlan[] | null> => {
  try {
    const { data, error } = await waitForAI(
      supabase.functions.invoke("generate-meal-plan", {
        body: { country: planCountry(), allergies: getAllergyKeywords(), schedule: getRegistration()?.schedule, mealTypes, preferences },
      }),
    );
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

export const saveAiPlan = (plan: DynamicDayPlan[]) => {
  const saved: MealPlanData = { country: planCountry(), allergies: getAllergyKeywords(), plan, generatedAt: new Date().toISOString(), source: "ai" };
  saveMealPlan(saved);
  emailPlan(saved);
};

/**
 * The app's own Nigerian recipes. False means every one of them clashes with the
 * user's allergies, and the old plan is left alone.
 */
export const saveBuiltInPlan = (preferences: MealPreferences, mealTypes: string[]): boolean => {
  const allergies = getAllergyKeywords();
  const times = (getStoredData() ?? getDefaultData()).mealReminders;
  const plan = buildLocalPlan({ mealTypes, avoid: allergies, dietPreference: preferences.dietPreference, times });
  if (!plan) return false;
  saveMealPlan({ country: "Nigeria", allergies, plan, generatedAt: new Date().toISOString(), source: "builtin" });
  return true;
};
