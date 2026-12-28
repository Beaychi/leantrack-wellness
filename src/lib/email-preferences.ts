import { supabase } from "@/integrations/supabase/client";

/**
 * Email preferences are saved through a validated server-side action; direct
 * table inserts are blocked. Existing subscriptions are replaced only after
 * the unsubscribe action succeeds.
 */
export const saveEmailPreferences = async (email: string, weekly: boolean, monthly: boolean): Promise<boolean> => {
  const save = () =>
    supabase.rpc("save_email_subscription", {
      p_email: email.trim(),
      p_weekly_reports: weekly,
      p_monthly_reports: monthly,
    });
  try {
    let { error } = await save();
    if (error?.code === "23505") {
      if (!(await unsubscribeEmail(email.trim()))) return false;
      ({ error } = await save());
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
