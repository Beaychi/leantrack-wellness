import { getStoredData, getWeightLogs, WeightLog } from "./storage";
import { format } from "date-fns";
import { dateKey } from "./date";
import { getFastingState, getProtocolName } from "./fasting";
import { getJournal } from "./food-journal";

export interface ExportData {
  weight: WeightLog[];
  meals: { date: string; mealsCompleted: number }[];
  exercises: { date: string; name: string; duration: number }[];
  water: { date: string; glasses: number }[];
}

/** Also sent with an email report, so distance and heart rate are only in the CSV below. */
export const gatherExportData = (): ExportData => {
  const data = getStoredData();
  if (!data) {
    return { weight: [], meals: [], exercises: [], water: [] };
  }

  // Weight logs
  const weight = getWeightLogs();

  // Meals data
  const meals = Object.entries(data.completedMeals || {}).map(([date, mealIds]) => ({
    date,
    mealsCompleted: mealIds.length,
  }));

  // Exercise logs
  const exercises = (data.exerciseLogs || []).map((log) => ({
    date: dateKey(new Date(log.completedAt)),
    name: log.exerciseName,
    duration: log.durationMinutes,
  }));

  // Water logs
  const water = Object.entries(data.waterLogs || {}).map(([date, glasses]) => ({
    date,
    glasses,
  }));

  return { weight, meals, exercises, water };
};

/** Quote text cells, and stop a leading = + - @ from running as a spreadsheet formula. */
const cell = (value: unknown): string => {
  const text = String(value ?? "");
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

export const exportToCSV = (): string => {
  const data = gatherExportData();
  const lines: string[] = [];

  // Header
  lines.push("LeanTrack Progress Report");
  lines.push(`Generated: ${format(new Date(), "yyyy-MM-dd HH:mm")}`);
  lines.push("");

  // Weight section
  lines.push("=== WEIGHT TRACKING ===");
  lines.push("Date,Weight,Unit");
  data.weight.forEach((w) => {
    lines.push(`${w.date},${w.weight},${w.unit}`);
  });
  lines.push("");

  // Meals section
  lines.push("=== MEALS COMPLETED ===");
  lines.push("Date,Meals Completed");
  data.meals.forEach((m) => {
    lines.push(`${m.date},${m.mealsCompleted}`);
  });
  lines.push("");

  // Exercises section
  lines.push("=== EXERCISES ===");
  lines.push("Date,Exercise,Duration (min),Distance (km),Average heart rate");
  (getStoredData()?.exerciseLogs ?? []).forEach((e) => {
    lines.push(`${dateKey(new Date(e.completedAt))},${cell(e.exerciseName)},${e.durationMinutes},${e.distanceM ? (e.distanceM / 1000).toFixed(2) : ""},${e.avgHeart ?? ""}`);
  });
  lines.push("");

  // Water section
  lines.push("=== WATER INTAKE ===");
  lines.push("Date,Glasses");
  data.water.forEach((w) => {
    lines.push(`${w.date},${w.glasses}`);
  });

  lines.push("");

  lines.push("=== FASTING ===");
  lines.push("Started,Protocol,Target (h),Completed");
  getFastingState().completedSessions.forEach((f) => {
    lines.push(`${dateKey(new Date(f.startTime))},${cell(getProtocolName(f.protocolId))},${f.targetDurationHours},${f.completed ? "yes" : "no"}`);
  });
  lines.push("");

  lines.push("=== BODY MEASUREMENTS ===");
  lines.push("Date,Part,Value,Unit");
  Object.entries(getStoredData()?.bodyMeasurements ?? {}).forEach(([part, logs]) => {
    (logs ?? []).forEach((m: { date: string; value: number; unit: string }) => lines.push(`${m.date},${part},${m.value},${m.unit}`));
  });
  lines.push("");

  lines.push("=== FOOD JOURNAL ===");
  lines.push("Date,Food,Portion,Calories,Protein (g),Carbs (g),Fats (g)");
  getJournal().forEach((e) => {
    lines.push(`${dateKey(new Date(e.createdAt))},${cell(e.foodName)},${cell(e.portion)},${e.calories},${e.protein},${e.carbs},${e.fats}`);
  });

  return lines.join("\n");
};

export const downloadCSV = () => {
  const csv = exportToCSV();
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", `leantrack-report-${format(new Date(), "yyyy-MM-dd")}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
