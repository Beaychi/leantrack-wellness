export type WeightUnit = "kg" | "lbs";

export const LB_TO_KG = 0.453592;

export const convertWeight = (value: number, from: WeightUnit, to: WeightUnit): number =>
  from === to ? value : to === "kg" ? value * LB_TO_KG : value / LB_TO_KG;

export const isRealisticWeight = (value: number, unit: WeightUnit): boolean => {
  const kg = convertWeight(value, unit, "kg");
  return kg >= 25 && kg <= 350;
};

/** Works for losing and for gaining. Values in the same unit. */
export const goalProgress = (start: number, current: number, goal: number): { percent: number; reached: boolean } => {
  const total = goal - start;
  if (Math.abs(total) < 0.05) return { percent: Math.abs(current - goal) < 0.05 ? 100 : 0, reached: Math.abs(current - goal) < 0.05 };
  const fraction = (current - start) / total;
  return { percent: Math.round(Math.max(0, Math.min(1, fraction)) * 100), reached: fraction >= 0.9999 };
};
