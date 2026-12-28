import { getProfile } from "./profile";
import { getBodyWeightKg } from "./workout-metrics";

/** [seconds into the workout, beats per minute] */
export type HeartSample = [number, number];

/**
 * The standard Bluetooth "Heart Rate Measurement". Null when the watch says it isn't
 * touching skin, or hasn't found a pulse yet.
 */
export const parseHeartRate = (data: DataView): number | null => {
  const flags = data.getUint8(0);
  const reportsContact = (flags & 0b100) !== 0;
  const hasContact = (flags & 0b10) !== 0;
  if (reportsContact && !hasContact) return null;
  const bpm = flags & 1 ? data.getUint16(1, true) : data.getUint8(1);
  return bpm >= 30 && bpm <= 240 ? bpm : null;
};

export const ZONES = [
  { name: "Warm-up", from: 0 },
  { name: "Fat burn", from: 0.6 },
  { name: "Cardio", from: 0.7 },
  { name: "Hard", from: 0.8 },
  { name: "Peak", from: 0.9 },
];

const DEFAULT_AGE = 30;
const getAge = () => {
  const age = Number(getProfile().age);
  return age >= 10 && age <= 120 ? age : DEFAULT_AGE;
};

/** Tanaka's estimate; closer than the old "220 minus age" for most adults. */
export const maxHeartRate = (age = getAge()) => 208 - 0.7 * age;

export const heartZone = (bpm: number, max = maxHeartRate()): number =>
  ZONES.reduce((zone, { from }, i) => (bpm / max >= from ? i : zone), 0);

export const averageHeart = (samples: HeartSample[]): number | null =>
  samples.length === 0 ? null : Math.round(samples.reduce((sum, [, bpm]) => sum + bpm, 0) / samples.length);

/** Share of the samples in each zone, 0 to 1. */
export const zoneShares = (samples: HeartSample[], max = maxHeartRate()): number[] => {
  const counts = ZONES.map(() => 0);
  samples.forEach(([, bpm]) => counts[heartZone(bpm, max)]++);
  return counts.map((n) => (samples.length ? n / samples.length : 0));
};

/**
 * Calories from heart rate (Keytel et al., 2005). Null outside what the formula was
 * made for: gentle movement under 90 bpm, or when we don't know male or female.
 */
export const caloriesFromHeart = (bpm: number, seconds: number, gender = getProfile().gender, age = getAge(), weightKg = getBodyWeightKg()): number | null => {
  if (bpm < 90) return null;
  const perMinute =
    gender.toLowerCase() === "male" ? -55.0969 + 0.6309 * bpm + 0.1988 * weightKg + 0.2017 * age
    : gender.toLowerCase() === "female" ? -20.4022 + 0.4472 * bpm - 0.1263 * weightKg + 0.074 * age
    : null;
  return perMinute === null || perMinute <= 0 ? null : Math.round((perMinute / 4.184) * (seconds / 60));
};
