// Local storage utilities for LeanTrack app
import { dateKey, daysBetween, shiftKey, todayKey } from './date';
import { resetsStreak } from './violations';

export interface AlternativeMeal {
  mealId: string;
  foodName: string;
  foodType: string;
  portion?: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  notes?: string;
  timestamp: string;
  photoUrl?: string;
}

export interface CheatLog {
  cheatType: string;
  description: string;
  notes?: string;
  timestamp: string;
  resetStreak: boolean;
}

export interface ExerciseLog {
  exerciseId: string;
  exerciseName: string;
  durationMinutes: number;
  completedAt: string;
  /** Metres, when GPS was used */
  distanceM?: number;
  /** Estimated */
  calories?: number;
  /** Beats per minute, when a watch was connected */
  avgHeart?: number;
  maxHeart?: number;
}

export interface WaterLog {
  glasses: number;
  date: string;
}

export interface WeightLog {
  weight: number;
  date: string;
  unit: 'kg' | 'lbs';
}

export interface SoundSettings {
  breakfast: string;
  lunch: string;
  dinner: string;
  bedtime: string;
  wakeup: string;
  movement: string;
  exercise: string;
}

export interface CalorieGoal {
  dailyCalories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface MeasurementLog {
  value: number;
  date: string;
  unit: 'cm' | 'in';
}

export interface BodyMeasurements {
  waist: MeasurementLog[];
  hips: MeasurementLog[];
  thighs: MeasurementLog[];
  arms: MeasurementLog[];
  chest: MeasurementLog[];
}

export interface UserProgress {
  startDate: string;
  completedMeals: Record<string, string[]>; // date -> meal ids
  alternativeMeals: Record<string, AlternativeMeal[]>; // date -> alternative meals
  cheatLogs: CheatLog[];
  exerciseLogs: ExerciseLog[];
  waterLogs: Record<string, number>; // date -> glasses count
  weightLogs: WeightLog[];
  goalWeight: number | null;
  goalWeightUnit: 'kg' | 'lbs';
  bedtime: string;
  wakeupTime: string;
  notificationsEnabled: boolean;
  mealReminders: { breakfast: string; lunch: string; dinner: string };
  movementReminders: boolean;
  movementInterval: number; // minutes between reminders
  onboardingCompleted: boolean;
  streakDays: number;
  lastActiveDate: string;
  soundSettings: SoundSettings;
  calorieGoal?: CalorieGoal;
  bodyMeasurements?: BodyMeasurements;
}

const STORAGE_KEY = 'leantrack_data';

export const getStoredData = (): UserProgress | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    // Fill in anything an older version of the app didn't save yet.
    const defaults = getDefaultData();
    const data = JSON.parse(raw);
    return {
      ...defaults,
      ...data,
      mealReminders: { ...defaults.mealReminders, ...data.mealReminders },
      soundSettings: { ...defaults.soundSettings, ...data.soundSettings },
    };
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return null;
  }
};

export const saveStoredData = (data: Partial<UserProgress>): boolean => {
  try {
    const existing = getStoredData() || getDefaultData();
    const updated = { ...existing, ...data };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('dataUpdated'));
    return true;
  } catch (error) {
    console.error('Error saving to localStorage:', error);
    return false;
  }
};

export const getDefaultData = (): UserProgress => ({
  startDate: todayKey(),
  completedMeals: {},
  alternativeMeals: {},
  cheatLogs: [],
  exerciseLogs: [],
  waterLogs: {},
  weightLogs: [],
  goalWeight: null,
  goalWeightUnit: 'kg',
  bedtime: '22:00',
  wakeupTime: '06:00',
  notificationsEnabled: false,
  mealReminders: {
    breakfast: '08:00',
    lunch: '13:00',
    dinner: '19:00',
  },
  movementReminders: true,
  movementInterval: 45,
  onboardingCompleted: false,
  streakDays: 0,
  lastActiveDate: todayKey(),
  soundSettings: {
    breakfast: 'chime',
    lunch: 'chime',
    dinner: 'chime',
    bedtime: 'gentle',
    wakeup: 'alarm',
    movement: 'bell',
    exercise: 'energetic',
  },
});

// Goal weight functions
export const setGoalWeight = (weight: number, unit: 'kg' | 'lbs') => {
  const data = getStoredData() || getDefaultData();
  data.goalWeight = weight;
  data.goalWeightUnit = unit;
  saveStoredData(data);
  window.dispatchEvent(new CustomEvent('goalWeightUpdated'));
};

export const getGoalWeight = (): { weight: number | null; unit: 'kg' | 'lbs' } => {
  const data = getStoredData();
  return {
    weight: data?.goalWeight ?? null,
    unit: data?.goalWeightUnit ?? 'kg',
  };
};

// Weight tracking functions
export const logWeight = (weight: number, unit: 'kg' | 'lbs' = 'kg') => {
  const data = getStoredData() || getDefaultData();
  const today = todayKey();
  
  if (!data.weightLogs) {
    data.weightLogs = [];
  }
  
  // Remove existing entry for today if exists
  data.weightLogs = data.weightLogs.filter(log => log.date !== today);
  
  data.weightLogs.push({ weight, date: today, unit });
  data.weightLogs.sort((a, b) => a.date.localeCompare(b.date));
  
  saveStoredData(data);
  window.dispatchEvent(new CustomEvent('weightUpdated'));
};

export const getWeightLogs = (): WeightLog[] => {
  const data = getStoredData();
  return data?.weightLogs || [];
};

// Water tracking functions
export const getWaterIntakeToday = (): number => {
  const data = getStoredData();
  if (!data || !data.waterLogs) return 0;
  const today = todayKey();
  return data.waterLogs[today] || 0;
};

export const logWaterIntake = (glasses: number) => {
  const data = getStoredData() || getDefaultData();
  const today = todayKey();
  
  if (!data.waterLogs) {
    data.waterLogs = {};
  }
  
  data.waterLogs[today] = glasses;
  saveStoredData(data);
  
  // Dispatch custom event for real-time updates
  window.dispatchEvent(new CustomEvent('waterUpdated'));
};

export const logExerciseCompletion = (
  exerciseId: string,
  exerciseName: string,
  durationMinutes: number,
  extra: Partial<Pick<ExerciseLog, 'completedAt' | 'distanceM' | 'calories' | 'avgHeart' | 'maxHeart'>> = {},
) => {
  const data = getStoredData() || getDefaultData();
  data.exerciseLogs.push({
    exerciseId,
    exerciseName,
    durationMinutes,
    completedAt: new Date().toISOString(),
    ...extra,
  });
  saveStoredData(data);
  window.dispatchEvent(new CustomEvent('exerciseCompleted'));
};

/** Exercise minutes on a given local day. */
export const getActiveMinutes = (key: string = todayKey()): number =>
  (getStoredData()?.exerciseLogs ?? [])
    .filter((log) => dateKey(new Date(log.completedAt)) === key)
    .reduce((sum, log) => sum + log.durationMinutes, 0);

export const getExerciseStats = () => {
  const data = getStoredData();
  if (!data || !data.exerciseLogs) return { totalExercises: 0, totalMinutes: 0, exerciseBreakdown: [] };
  
  const exerciseBreakdown = data.exerciseLogs.reduce((acc, log) => {
    const existing = acc.find(e => e.exerciseId === log.exerciseId);
    if (existing) {
      existing.count += 1;
      existing.totalMinutes += log.durationMinutes;
    } else {
      acc.push({
        exerciseId: log.exerciseId,
        exerciseName: log.exerciseName,
        count: 1,
        totalMinutes: log.durationMinutes,
      });
    }
    return acc;
  }, [] as { exerciseId: string; exerciseName: string; count: number; totalMinutes: number }[]);
  
  return {
    totalExercises: data.exerciseLogs.length,
    totalMinutes: data.exerciseLogs.reduce((sum, log) => sum + log.durationMinutes, 0),
    exerciseBreakdown,
  };
};

/** Position in the 7-day cycle, 1-7. */
export const getCurrentDayNumber = (startDate: string): number => {
  const days = daysBetween(startDate, todayKey());
  return (((days % 7) + 7) % 7) + 1;
};

/** Go back to Day 1. Meal, exercise, water and weight history is kept. */
export const resetCycle = () => {
  saveStoredData({ startDate: todayKey(), streakDays: 0, lastActiveDate: todayKey() });
  window.dispatchEvent(new CustomEvent('dataUpdated'));
};

/** The streak as of today: a missed day ends it, even before the next meal is logged. */
export const getStreak = (data: UserProgress | null = getStoredData()): number => {
  if (!data) return 0;
  return daysBetween(data.lastActiveDate, todayKey()) <= 1 ? data.streakDays : 0;
};

export const unmarkMealComplete = (mealId: string) => {
  const data = getStoredData();
  if (!data) return;
  const today = todayKey();
  data.completedMeals[today] = (data.completedMeals[today] || []).filter((id) => id !== mealId);
  data.alternativeMeals[today] = (data.alternativeMeals[today] || []).filter((m) => m.mealId !== mealId);
  saveStoredData(data);
  window.dispatchEvent(new CustomEvent('mealCompleted'));
};

export const markMealComplete = (mealId: string) => {
  const data = getStoredData() || getDefaultData();
  const today = todayKey();
  
  if (!data.completedMeals[today]) {
    data.completedMeals[today] = [];
  }
  
  if (!data.completedMeals[today].includes(mealId)) {
    data.completedMeals[today].push(mealId);
  }
  
  // The first meal of a day extends the streak, or starts a new one at 1.
  if (data.lastActiveDate !== today || data.streakDays === 0) {
    const continues = data.lastActiveDate === shiftKey(today, -1);
    data.streakDays = continues ? data.streakDays + 1 : 1;
    data.lastActiveDate = today;
  }
  
  saveStoredData(data);
  
  // Dispatch event for real-time updates
  window.dispatchEvent(new CustomEvent('mealCompleted'));
  window.dispatchEvent(new CustomEvent('dataUpdated'));
  
  // Check if every meal planned for today is complete
  try {
    const plan = JSON.parse(localStorage.getItem('leantrack_meal_plan') || 'null');
    const dayNumber = getCurrentDayNumber(data.startDate);
    const meals: { id: string }[] = plan?.plan?.find((d: { day: number }) => d.day === dayNumber)?.meals ?? [];
    if (meals.length > 0 && meals.every((m) => data.completedMeals[today].includes(m.id))) {
      window.dispatchEvent(new CustomEvent('allMealsCompleted'));
    }
  } catch {
    // No readable plan, so nothing to celebrate yet.
  }
};

export const isMealComplete = (mealId: string): boolean => {
  const data = getStoredData();
  if (!data) return false;
  
  const today = todayKey();
  return data.completedMeals[today]?.includes(mealId) || false;
};

export const logAlternativeMeal = (meal: AlternativeMeal) => {
  const data = getStoredData() || getDefaultData();
  const today = todayKey();
  
  if (!data.alternativeMeals[today]) {
    data.alternativeMeals[today] = [];
  }
  
  // Remove any existing alternative for this meal today (replace it)
  data.alternativeMeals[today] = data.alternativeMeals[today].filter(m => m.mealId !== meal.mealId);
  data.alternativeMeals[today].push(meal);
  saveStoredData(data);
  
  // Dispatch event for real-time updates
  window.dispatchEvent(new CustomEvent('mealCompleted'));
  window.dispatchEvent(new CustomEvent('dataUpdated'));
};

export const getAlternativeMealForToday = (mealId: string): AlternativeMeal | null => {
  const data = getStoredData();
  if (!data || !data.alternativeMeals) return null;
  
  const today = todayKey();
  const todayMeals = data.alternativeMeals[today];
  if (!todayMeals) return null;
  
  return todayMeals.find(m => m.mealId === mealId) || null;
};

export const logCheat = (cheat: Omit<CheatLog, 'resetStreak'>): boolean => {
  const data = getStoredData() || getDefaultData();
  const shouldReset = resetsStreak(cheat.cheatType);
  
  const cheatLog: CheatLog = {
    ...cheat,
    resetStreak: shouldReset
  };

  data.cheatLogs.push(cheatLog);

  if (shouldReset) {
    // Back to Day 1. Past meals stay in the history.
    data.streakDays = 0;
    data.startDate = todayKey();
  }

  saveStoredData(data);
  
  // Dispatch event for real-time updates
  window.dispatchEvent(new CustomEvent('dataUpdated'));
  
  return shouldReset;
};
