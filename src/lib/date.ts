/**
 * Calendar-day helpers.
 *
 * Days are always the user's LOCAL day. `toISOString()` gives the UTC day, which
 * in Lagos is still "yesterday" until 01:00 and made new days start late.
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar day as YYYY-MM-DD. */
export const dateKey = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayKey = (): string => dateKey();

/** Parse YYYY-MM-DD as local midnight (`new Date(key)` would parse it as UTC). */
export const parseKey = (key: string): Date => {
  const [y, m, d] = key.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const shiftKey = (key: string, days: number): string => {
  const d = parseKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
};

/** Whole days from one key to another. Rounded, so clock changes don't lose a day. */
export const daysBetween = (fromKey: string, toKey: string): number =>
  Math.round((parseKey(toKey).getTime() - parseKey(fromKey).getTime()) / 86_400_000);

/** The last `n` day keys, oldest first, ending today. */
export const lastDays = (n: number): string[] => {
  const today = todayKey();
  return Array.from({ length: n }, (_, i) => shiftKey(today, i - n + 1));
};
