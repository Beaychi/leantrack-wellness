/**
 * Reminders while the app is closed.
 *
 * This needs the project's Supabase server. When it can't be reached the app's own
 * reminders (notifications.ts) still work while it is open or in the background.
 */
import { supabase } from "@/integrations/supabase/client";
import { todayKey } from "./date";
import { canNotify, getRegistration } from "./notifications";
import { getStoredData } from "./storage";

// These database RPCs are not included in the generated table type snapshot.
type PushSubscriptionRpc = {
  (
    name: "save_push_subscription",
    args: {
      p_endpoint: string;
      p_p256dh: string | undefined;
      p_auth: string | undefined;
      p_user_agent: string;
      p_settings: {
        notifications_enabled: boolean;
        breakfast_time: string;
        lunch_time: string;
        dinner_time: string;
        bedtime: string;
        wakeup_time: string;
        movement_enabled: boolean;
        movement_interval: number;
        timezone_offset: number;
      };
    },
  ): Promise<{ data: unknown; error: unknown | null }>;
  (
    name: "remove_push_subscription",
    args: { p_endpoint: string; p_auth: string | undefined },
  ): Promise<{ data: unknown; error: unknown | null }>;
};
const pushSubscriptionRpc = supabase.rpc as unknown as PushSubscriptionRpc;

const VAPID_PUBLIC_KEY = "BGZK9HEnXRrnHK__JHZ2NtSa253MP_m_wMg_N8BgS0Z5gzI2BXtsIPJ3eClVVAWeVTcYjrcDsS4ckOdqhJDhYPc";

/** Holds the day the server last confirmed this device. Missing = no reminders while closed. */
const SYNCED_KEY = "leantrack_push_synced";

export const isPushActive = () => localStorage.getItem(SYNCED_KEY) !== null;

const decodeKey = (key: string): Uint8Array =>
  Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(key.length / 4) * 4, "=")), (c) => c.charCodeAt(0));

const sameKey = (current: ArrayBuffer | null, wanted: Uint8Array) =>
  !!current && new Uint8Array(current).every((byte, i) => byte === wanted[i]);

const getSubscription = async (): Promise<PushSubscription | null> => {
  const registration = "PushManager" in window ? await getRegistration() : null;
  if (!registration) return null;
  const key = decodeKey(VAPID_PUBLIC_KEY);
  const existing = await registration.pushManager.getSubscription();
  if (existing && sameKey(existing.options.applicationServerKey, key)) return existing;
  await existing?.unsubscribe();
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key as BufferSource });
};

/** Tells the server this device's current reminder settings. Returns whether it accepted them. */
export const syncPush = async (): Promise<boolean> => {
  const data = getStoredData();
  if (!data?.notificationsEnabled || !canNotify()) return false;
  try {
    const subscription = await getSubscription();
    if (!subscription) return false;
    const { p256dh, auth } = subscription.toJSON().keys;
    const { error } = await pushSubscriptionRpc("save_push_subscription", {
      p_endpoint: subscription.endpoint,
      p_p256dh: p256dh,
      p_auth: auth,
      p_user_agent: navigator.userAgent,
      p_settings: {
        notifications_enabled: true,
        breakfast_time: data.mealReminders.breakfast,
        lunch_time: data.mealReminders.lunch,
        dinner_time: data.mealReminders.dinner,
        bedtime: data.bedtime,
        wakeup_time: data.wakeupTime,
        movement_enabled: data.movementReminders,
        movement_interval: data.movementInterval,
        // Minutes ahead of UTC, e.g. 60 in Lagos
        timezone_offset: -new Date().getTimezoneOffset(),
      },
    });
    if (error) throw error;
    localStorage.setItem(SYNCED_KEY, todayKey());
    return true;
  } catch {
    localStorage.removeItem(SYNCED_KEY);
    return false;
  }
};

/** Once a day: keeps the time zone right, and recovers by itself once the server is back. */
export const syncPushDaily = () => {
  const LAST_TRY_KEY = "leantrack_push_tried";
  if (localStorage.getItem(LAST_TRY_KEY) === todayKey()) return;
  if (!getStoredData()?.notificationsEnabled || !canNotify()) return;
  localStorage.setItem(LAST_TRY_KEY, todayKey());
  syncPush();
};

export const disablePush = async () => {
  localStorage.removeItem(SYNCED_KEY);
  try {
    const registration = "PushManager" in window ? await getRegistration() : null;
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription) return;
    const { endpoint } = subscription;
    const auth = subscription.toJSON().keys?.auth;
    // Ending it on the device is what stops the reminders; telling the server is tidying up.
    await subscription.unsubscribe();
    await pushSubscriptionRpc("remove_push_subscription", { p_endpoint: endpoint, p_auth: auth });
  } catch {
    // Already unsubscribed on this device, or the server is unreachable.
  }
};
