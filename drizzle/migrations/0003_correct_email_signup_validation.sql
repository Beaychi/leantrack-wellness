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
     OR p_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' THEN
    RAISE EXCEPTION 'invalid email' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.email_subscriptions (email, weekly_reports, monthly_reports)
  VALUES (p_email, coalesce(p_weekly_reports, true), coalesce(p_monthly_reports, true));
END;
$$;

REVOKE ALL ON FUNCTION public.save_email_subscription(text, boolean, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_email_subscription(text, boolean, boolean) TO anon, authenticated, service_role;