/**
 * Food journal, stored on this device.
 *
 * It used to depend on a cloud table and a public photo bucket. Entries now stay
 * on the phone, so the journal works offline and photos are private.
 */

export interface JournalEntry {
  id: string;
  foodName: string;
  portion?: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  description?: string;
  notes?: string;
  /** Small JPEG data URL */
  photo?: string;
  createdAt: string;
}

const KEY = "leantrack_food_journal";
/** Photos are the only heavy part; older entries keep their numbers and drop the picture. */
const MAX_PHOTOS = 60;

export const getJournal = (): JournalEntry[] => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const write = (entries: JournalEntry[]): boolean => {
  const trimmed = entries.map((e, i) => (i >= MAX_PHOTOS && e.photo ? { ...e, photo: undefined } : e));
  try {
    localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    // Storage is full: keep the food data and let go of the pictures.
    try {
      localStorage.setItem(KEY, JSON.stringify(trimmed.map((e) => ({ ...e, photo: undefined }))));
    } catch {
      return false;
    }
  }
  window.dispatchEvent(new CustomEvent("foodEntryAdded"));
  return true;
};

export const addJournalEntry = (entry: Omit<JournalEntry, "id" | "createdAt">): boolean =>
  write([{ ...entry, id: `food_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, createdAt: new Date().toISOString() }, ...getJournal()]);

export const deleteJournalEntry = (id: string): boolean => write(getJournal().filter((e) => e.id !== id));
