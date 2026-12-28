import { supabase } from "@/integrations/supabase/client";

/**
 * The email table only accepts inserts from the app (reading and updating are
 * blocked), so an `upsert` is always refused. To change preferences, the old row
 * is removed through the unsubscribe function and a new one is inserted.
 */
export const saveEmailPreferences = async (email: string, weekly: boolean, monthly: boolean): Promise<boolean> => {
  const insert = () =>
    supabase.from("email_subscriptions").insert({ email, weekly_reports: weekly, monthly_reports: monthly });
  try {
    let { error } = await insert();
    if (error?.code === "23505") {
      if (!(await unsubscribeEmail(email))) return false;
      ({ error } = await insert());
    }
    return !error;
  } catch {
    return false;
  }
};

export const unsubscribeEmail = async (email: string): Promise<boolean> => {
  try {
    const { error } = await supabase.functions.invoke("unsubscribe-email", { body: { email } });
    return !error;
  } catch {
    return false;
  }
};

export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
