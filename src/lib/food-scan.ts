import { supabase } from "@/integrations/supabase/client";

export interface FoodAnalysis {
  food_name: string;
  portion_size: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  description: string;
  confidence: string;
}

const num = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));

/** Returns null when the AI service can't be used, so callers can offer manual entry. */
export const analyzeFood = async (imageBase64: string): Promise<FoodAnalysis | null> => {
  try {
    const { data, error } = await supabase.functions.invoke("analyze-food", { body: { imageBase64 } });
    if (error || !data || data.error || !data.food_name) return null;
    return {
      food_name: String(data.food_name),
      portion_size: String(data.portion_size ?? ""),
      calories: num(data.calories),
      protein: num(data.protein),
      carbs: num(data.carbs),
      fats: num(data.fats),
      description: String(data.description ?? ""),
      confidence: String(data.confidence ?? "low"),
    };
  } catch {
    return null;
  }
};
