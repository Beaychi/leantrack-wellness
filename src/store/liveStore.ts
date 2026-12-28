import { create } from "zustand";
import { persist } from "zustand/middleware";

interface LivePrefs {
  /** Media-style card on the lock screen. Takes audio focus, so it pauses other music. */
  lockScreenCard: boolean;
  /** GPS distance and pace for walking, jogging and cycling */
  gps: boolean;
  /** Remember where the workout went, on this device */
  saveRoute: boolean;
  /** Say the time out loud at every kilometre */
  voice: boolean;
  /** Keep the screen on while the live screen is open */
  keepAwake: boolean;
  set: (prefs: Partial<Omit<LivePrefs, "set">>) => void;
}

export const useLivePrefs = create<LivePrefs>()(
  persist((set) => ({ lockScreenCard: true, gps: true, saveRoute: true, voice: false, keepAwake: true, set: (prefs) => set(prefs) }), {
    name: "leantrack_live_prefs",
  }),
);

export type GpsStatus = "off" | "searching" | "on" | "denied" | "unavailable";

/** What the phone is currently giving us. Not persisted. */
export const useLiveStatus = create<{ gps: GpsStatus; lockScreen: "off" | "on" | "blocked" }>()(() => ({
  gps: "off",
  lockScreen: "off",
}));
