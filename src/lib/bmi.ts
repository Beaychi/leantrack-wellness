/** Edges of the four bands. The bar draws every band equally wide, so position is worked out per band. */
const EDGES = [15, 18.5, 25, 30, 40];

export const calculateBmi = (weightKg: number, heightCm: number): { bmi: number; band: 0 | 1 | 2 | 3 } => {
  const bmi = weightKg / (heightCm / 100) ** 2;
  return { bmi, band: bmi < 18.5 ? 0 : bmi < 25 ? 1 : bmi < 30 ? 2 : 3 };
};

/** 0 to 1 along the bar. */
export const bmiPosition = (bmi: number): number => {
  const clamped = Math.max(EDGES[0], Math.min(EDGES[4], bmi));
  const band = Math.min(3, EDGES.findIndex((_, i) => clamped < EDGES[i + 1] || i === 3));
  return (band + (clamped - EDGES[band]) / (EDGES[band + 1] - EDGES[band])) / 4;
};
