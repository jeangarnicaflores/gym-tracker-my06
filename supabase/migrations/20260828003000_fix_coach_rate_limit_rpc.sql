/*
  Keep Coach Myss rate limiting server-only.

  The Edge Function authenticates the request first and then invokes this RPC
  with the verified user id through the service-role client. This avoids
  depending on auth.uid() propagation during the nested RPC request while
  preserving an atomic per-user counter.
*/

CREATE OR REPLACE FUNCTION public.consume_coach_rate_limit(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_time timestamptz := clock_timestamp();
  bucket public.coach_rate_limits%ROWTYPE;
  minute_limit constant integer := 10;
  daily_limit constant integer := 100;
  retry_after integer;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'User id is required' USING ERRCODE = '22004';
  END IF;

  INSERT INTO public.coach_rate_limits (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT *
  INTO bucket
  FROM public.coach_rate_limits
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

  UPDATE public.coach_rate_limits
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

REVOKE ALL ON FUNCTION public.consume_coach_rate_limit()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_coach_rate_limit()
  TO service_role;
