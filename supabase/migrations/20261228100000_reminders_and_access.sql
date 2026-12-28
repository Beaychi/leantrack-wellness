-- Reminders that arrive while the app is closed, and tighter access.
-- The app has no sign-in, so a device proves a subscription is its own with the
-- `auth` secret its browser made for it.

-- 1. Saving and removing a device ---------------------------------------------
-- Browsers could insert a row but not read it back, so saving settings always failed.

CREATE OR REPLACE FUNCTION public.save_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text, p_user_agent text, p_settings jsonb
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  sub_id uuid;
  k text;
BEGIN
  IF p_endpoint IS NULL OR p_endpoint !~ '^https://' OR length(p_endpoint) > 1000
     OR coalesce(length(p_p256dh), 0) NOT BETWEEN 1 AND 200
     OR coalesce(length(p_auth), 0) NOT BETWEEN 1 AND 100
     OR jsonb_typeof(p_settings) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'invalid subscription' USING ERRCODE = '22023';
  END IF;
  FOREACH k IN ARRAY ARRAY['breakfast_time', 'lunch_time', 'dinner_time', 'bedtime', 'wakeup_time'] LOOP
    IF coalesce(p_settings ->> k, '') !~ '^([01]\d|2[0-3]):[0-5]\d$' THEN
      RAISE EXCEPTION 'invalid time' USING ERRCODE = '22023';
    END IF;
  END LOOP;

  INSERT INTO push_subscriptions AS s (endpoint, p256dh, auth, user_agent)
  VALUES (p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  ON CONFLICT (endpoint) DO UPDATE
    SET p256dh = excluded.p256dh, user_agent = excluded.user_agent
    WHERE s.auth = excluded.auth
  RETURNING id INTO sub_id;

  IF sub_id IS NULL THEN
    RAISE EXCEPTION 'not your subscription' USING ERRCODE = '42501';
  END IF;

  INSERT INTO notification_settings AS n (
    subscription_id, notifications_enabled, breakfast_time, lunch_time, dinner_time, bedtime, wakeup_time,
    movement_enabled, movement_interval, timezone_offset
  ) VALUES (
    sub_id,
    coalesce((p_settings ->> 'notifications_enabled')::boolean, true),
    p_settings ->> 'breakfast_time', p_settings ->> 'lunch_time', p_settings ->> 'dinner_time',
    p_settings ->> 'bedtime', p_settings ->> 'wakeup_time',
    coalesce((p_settings ->> 'movement_enabled')::boolean, false),
    least(240, greatest(15, coalesce((p_settings ->> 'movement_interval')::int, 45))),
    least(840, greatest(-840, coalesce((p_settings ->> 'timezone_offset')::int, 0)))
  )
  ON CONFLICT (subscription_id) DO UPDATE SET
    notifications_enabled = excluded.notifications_enabled,
    breakfast_time = excluded.breakfast_time,
    lunch_time = excluded.lunch_time,
    dinner_time = excluded.dinner_time,
    bedtime = excluded.bedtime,
    wakeup_time = excluded.wakeup_time,
    movement_enabled = excluded.movement_enabled,
    movement_interval = excluded.movement_interval,
    timezone_offset = excluded.timezone_offset;
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_push_subscription(p_endpoint text, p_auth text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  DELETE FROM push_subscriptions WHERE endpoint = p_endpoint AND auth = p_auth;
$$;

REVOKE ALL ON FUNCTION public.save_push_subscription(text, text, text, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.remove_push_subscription(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_push_subscription(text, text, text, text, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.remove_push_subscription(text, text) TO anon, authenticated, service_role;

-- The two functions above are now the only way in from the app.
DROP POLICY IF EXISTS "Public can subscribe" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Insert notification settings with valid subscription" ON public.notification_settings;
DROP POLICY IF EXISTS "Update own notification settings" ON public.notification_settings;
DROP POLICY IF EXISTS "Delete own notification settings" ON public.notification_settings;

-- 2. Each reminder is sent once -----------------------------------------------

CREATE TABLE IF NOT EXISTS public.sent_notifications (
  subscription_id uuid NOT NULL REFERENCES public.push_subscriptions(id) ON DELETE CASCADE,
  key text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (subscription_id, key)
);
ALTER TABLE public.sent_notifications ENABLE ROW LEVEL SECURITY; -- no policies: server only

-- 3. Each email report is sent once per period --------------------------------
-- New subscribers count as just emailed, so the first report comes after a full period.

ALTER TABLE public.email_subscriptions
  ADD COLUMN IF NOT EXISTS last_weekly_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS last_monthly_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS last_on_demand_at timestamptz;

-- 4. Food photos now stay on the user's device --------------------------------

DROP POLICY IF EXISTS "Allow upload food photos" ON storage.objects;

-- 5. The schedule --------------------------------------------------------------
-- pg_cron and pg_net come with the project. Every run uses some of the free monthly
-- allowance, so reminders are checked every 5 minutes (the function accepts reminders up
-- to 9 minutes late) and not at all while nobody has them on. The functions decide who is
-- due and never send twice, so the calls need no secret. If the project ever moves to a
-- new Supabase project, change the address here.

DO $$
DECLARE
  base text := 'https://sdryoloddrtsteebydia.supabase.co/functions/v1/';
  call text := 'SELECT net.http_post(url := %L, body := %L::jsonb)';
BEGIN
  IF to_regprocedure('cron.schedule(text, text, text)') IS NULL OR to_regnamespace('net') IS NULL THEN
    RAISE NOTICE 'pg_cron or pg_net is not enabled: reminders will not be scheduled';
    RETURN;
  END IF;
  PERFORM cron.schedule('leantrack-reminders', '*/5 * * * *', format(call, base || 'send-scheduled-notifications', '{}')
    || ' WHERE EXISTS (SELECT 1 FROM public.notification_settings WHERE notifications_enabled)');
  PERFORM cron.schedule('leantrack-weekly-report', '0 8 * * 1', format(call, base || 'send-scheduled-reports', '{"reportType":"weekly"}'));
  PERFORM cron.schedule('leantrack-monthly-report', '0 8 1 * *', format(call, base || 'send-scheduled-reports', '{"reportType":"monthly"}'));
END;
$$;
