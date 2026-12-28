import { getHeightCm } from "./profile";
import { getStoredData } from "./storage";
import { convertWeight } from "./weight";

/** Energy cost per exercise (MET), from the Compendium of Physical Activities; the lower value where it lists a range. */
const MET: Record<string, number> = {
  walking: 4.3,
  jogging: 7,
  skipping: 8.8,
  stairs: 4,
  cycling: 6.8,
  planks: 2.8,
  "bodyweight-squats": 5,
  lunges: 3.8,
  "desk-stretch": 2.3,
  "chair-sit-stand": 2.8,
};

const DISTANCE_EXERCISES = new Set(["walking", "jogging", "cycling"]);
export const tracksDistance = (exerciseId: string) => DISTANCE_EXERCISES.has(exerciseId);

const DEFAULT_WEIGHT_KG = 70;
const DEFAULT_HEIGHT_CM = 165;

export const getBodyWeightKg = (): number => {
  const latest = getStoredData()?.weightLogs?.at(-1);
  if (!latest) return DEFAULT_WEIGHT_KG;
  return convertWeight(latest.weight, latest.unit, "kg");
};

/** Estimate: MET x body weight x hours. */
export const estimateCalories = (exerciseId: string, seconds: number, weightKg = getBodyWeightKg()): number =>
  Math.round((MET[exerciseId] ?? 3.5) * weightKg * (seconds / 3600));

/** Walking only: average step length is about 41% of height. */
export const estimateSteps = (distanceM: number, heightCm = getHeightCm() ?? DEFAULT_HEIGHT_CM): number =>
  Math.round(distanceM / ((heightCm * 0.414) / 100));

const pad = (n: number) => String(n).padStart(2, "0");

export const formatClock = (totalSeconds: number): string => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
};

export const formatHours = (totalSeconds: number): string => {
  const minutes = Math.max(0, Math.round(totalSeconds / 60));
  const h = Math.floor(minutes / 60);
  return h > 0 ? `${h}h ${pad(minutes % 60)}m` : `${minutes}m`;
};

export const spokenTime = (totalSeconds: number): string => {
  const s = Math.round(totalSeconds);
  const parts = [[Math.floor(s / 3600), "hour"], [Math.floor((s % 3600) / 60), "minute"], [s % 60, "second"]] as const;
  return parts.filter(([n]) => n > 0).map(([n, unit]) => `${n} ${unit}${n === 1 ? "" : "s"}`).join(" ");
};

export const formatDistance = (metres: number): string =>
  metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(2)} km`;

/** Pace for walking/jogging, speed for cycling. Too noisy to mean anything under 50 m. */
export const formatPace = (exerciseId: string, metres: number, seconds: number): string | null => {
  if (metres < 50 || seconds < 10) return null;
  if (exerciseId === "cycling") return `${((metres / seconds) * 3.6).toFixed(1)} km/h`;
  const perKm = seconds / (metres / 1000);
  return perKm > 3600 ? null : `${Math.floor(perKm / 60)}:${pad(Math.floor(perKm % 60))} /km`;
};

export const formatTimeOfDay = (ms: number): string =>
  new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
