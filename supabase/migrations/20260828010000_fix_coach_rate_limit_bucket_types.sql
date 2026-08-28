/*
  Some pre-existing projects created the original rate-limit window columns as
  timetz. Use a new server-only bucket with explicit timestamptz columns so
  minute and daily interval arithmetic behaves consistently.
*/

CREATE TABLE IF NOT EXISTS public.coach_rate_limit_buckets (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  minute_window_started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  minute_count integer NOT NULL DEFAULT 0 CHECK (minute_count >= 0),
  daily_window_started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  daily_count integer NOT NULL DEFAULT 0 CHECK (daily_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

ALTER TABLE public.coach_rate_limit_buckets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.coach_rate_limit_buckets FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.coach_rate_limit_buckets TO service_role;

CREATE OR REPLACE FUNCTION public.consume_coach_rate_limit(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_time timestamptz := clock_timestamp();
  bucket public.coach_rate_limit_buckets%ROWTYPE;
  minute_limit constant integer := 10;
  daily_limit constant integer := 100;
  retry_after integer;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'User id is required' USING ERRCODE = '22004';
  END IF;

  INSERT INTO public.coach_rate_limit_buckets (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT *
  INTO bucket
  FROM public.coach_rate_limit_buckets
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF current_time - bucket.minute_window_started_at >= interval '1 minute' THEN
    bucket.minute_window_started_at := current_time;
    bucket.minute_count := 0;
  END IF;

  IF current_time - bucket.daily_window_started_at >= interval '24 hours' THEN
    bucket.daily_window_started_at := current_time;
    bucket.daily_count := 0;
  END IF;

  IF bucket.minute_count >= minute_limit THEN
    retry_after := GREATEST(
      1,
      CEIL(EXTRACT(epoch FROM (
        bucket.minute_window_started_at + interval '1 minute' - current_time
      )))::integer
    );

    RETURN jsonb_build_object(
      'allowed', false,
      'limit', 'minute',
      'retryAfterSeconds', retry_after
    );
  END IF;

  IF bucket.daily_count >= daily_limit THEN
    retry_after := GREATEST(
      1,
      CEIL(EXTRACT(epoch FROM (
        bucket.daily_window_started_at + interval '24 hours' - current_time
      )))::integer
    );

    RETURN jsonb_build_object(
      'allowed', false,
      'limit', 'day',
      'retryAfterSeconds', retry_after
    );
  END IF;

  UPDATE public.coach_rate_limit_buckets
  SET
    minute_window_started_at = bucket.minute_window_started_at,
    minute_count = bucket.minute_count + 1,
    daily_window_started_at = bucket.daily_window_started_at,
    daily_count = bucket.daily_count + 1,
    updated_at = current_time
  WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'allowed', true,
    'minuteRemaining', minute_limit - bucket.minute_count - 1,
    'dailyRemaining', daily_limit - bucket.daily_count - 1
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_coach_rate_limit(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_coach_rate_limit(uuid)
  TO service_role;
