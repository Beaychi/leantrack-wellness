CREATE OR REPLACE FUNCTION public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent text,
  p_settings jsonb
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

  INSERT INTO public.push_subscriptions AS s (endpoint, p256dh, auth, user_agent)
  VALUES (p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  ON CONFLICT (endpoint) DO UPDATE
    SET p256dh = excluded.p256dh, user_agent = excluded.user_agent
    WHERE s.auth = excluded.auth
  RETURNING id INTO sub_id;

  IF sub_id IS NULL THEN
    RAISE EXCEPTION 'not your subscription' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.notification_settings AS n (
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

CREATE OR REPLACE FUNCTION public.remove_push_subscription(p_endpoint text, p_auth text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.push_subscriptions
  WHERE endpoint = p_endpoint AND auth = p_auth;
$$;

CREATE OR REPLACE FUNCTION public.save_email_subscription(
  p_email text,
  p_weekly_reports boolean,
  p_monthly_reports boolean
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_email IS NULL
     OR length(p_email) > 254
     OR p_email <> btrim(p_email)
     OR p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\\.[^[:space:]@]+$' THEN
    RAISE EXCEPTION 'invalid email' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.email_subscriptions (email, weekly_reports, monthly_reports)
  VALUES (p_email, coalesce(p_weekly_reports, true), coalesce(p_monthly_reports, true));
END;
$$;

REVOKE ALL ON FUNCTION public.save_push_subscription(text, text, text, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.remove_push_subscription(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_email_subscription(text, boolean, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_push_subscription(text, text, text, text, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.remove_push_subscription(text, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.save_email_subscription(text, boolean, boolean) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Public can subscribe" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Public can subscribe" ON public.email_subscriptions;
DROP POLICY IF EXISTS "Public read food photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow upload food photos" ON storage.objects;