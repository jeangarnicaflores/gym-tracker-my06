/*
  # Coach Myss

  - Stores conversations and immutable chat messages per authenticated user.
  - Keeps every chat write server-only while allowing users to read their data.
  - Exposes a paginated, RLS-scoped workout-history RPC for the Edge Function.
  - Provides an atomic per-user rate-limit bucket for AI requests.
*/

CREATE TABLE IF NOT EXISTS public.coach_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Coach Myss',
  context_summary text NOT NULL DEFAULT '',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT coach_conversations_title_length_check
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 80),
  CONSTRAINT coach_conversations_summary_length_check
    CHECK (char_length(context_summary) <= 12000),
  CONSTRAINT coach_conversations_metadata_object_check
    CHECK (jsonb_typeof(metadata) = 'object')
);

CREATE TABLE IF NOT EXISTS public.coach_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL
    REFERENCES public.coach_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL,
  content text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'completed',
  request_id uuid NOT NULL,
  reply_to_message_id uuid REFERENCES public.coach_messages(id) ON DELETE RESTRICT,
  model text,
  provider_response_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CONSTRAINT coach_messages_role_check
    CHECK (role IN ('user', 'assistant')),
  CONSTRAINT coach_messages_status_check
    CHECK (status IN ('pending', 'completed', 'failed')),
  CONSTRAINT coach_messages_content_length_check
    CHECK (
      char_length(content) <= 12000
      AND (
        char_length(btrim(content)) > 0
        OR (role = 'assistant' AND status IN ('pending', 'failed'))
      )
    ),
  CONSTRAINT coach_messages_metadata_object_check
    CHECK (jsonb_typeof(metadata) = 'object'),
  CONSTRAINT coach_messages_role_fields_check
    CHECK (
      (
        role = 'user'
        AND status = 'completed'
        AND reply_to_message_id IS NULL
        AND model IS NULL
        AND provider_response_id IS NULL
        AND completed_at IS NOT NULL
      )
      OR role = 'assistant'
    ),
  CONSTRAINT coach_messages_assistant_reply_check
    CHECK (role <> 'assistant' OR reply_to_message_id IS NOT NULL),
  CONSTRAINT coach_messages_completion_check
    CHECK (
      (status = 'pending' AND completed_at IS NULL)
      OR (status IN ('completed', 'failed') AND completed_at IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS coach_messages_user_request_role_key
  ON public.coach_messages(user_id, request_id, role);

CREATE UNIQUE INDEX IF NOT EXISTS coach_messages_reply_key
  ON public.coach_messages(reply_to_message_id)
  WHERE reply_to_message_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_coach_conversations_user_updated
  ON public.coach_conversations(user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_coach_messages_conversation_created
  ON public.coach_messages(conversation_id, created_at, id);

CREATE INDEX IF NOT EXISTS idx_coach_messages_user_created
  ON public.coach_messages(user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.coach_validate_message_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  conversation_owner uuid;
BEGIN
  SELECT conversation.user_id
  INTO conversation_owner
  FROM public.coach_conversations AS conversation
  WHERE conversation.id = NEW.conversation_id;

  IF conversation_owner IS NULL OR conversation_owner <> NEW.user_id THEN
    RAISE EXCEPTION 'Coach message owner does not match conversation owner';
  END IF;

  IF NEW.role = 'assistant' AND NOT EXISTS (
    SELECT 1
    FROM public.coach_messages AS parent_message
    WHERE parent_message.id = NEW.reply_to_message_id
      AND parent_message.conversation_id = NEW.conversation_id
      AND parent_message.user_id = NEW.user_id
      AND parent_message.request_id = NEW.request_id
      AND parent_message.role = 'user'
  ) THEN
    RAISE EXCEPTION 'Assistant message must reply to its matching user message';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS coach_messages_validate_owner
  ON public.coach_messages;

CREATE TRIGGER coach_messages_validate_owner
  BEFORE INSERT OR UPDATE ON public.coach_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.coach_validate_message_owner();

CREATE OR REPLACE FUNCTION public.coach_touch_conversation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.coach_conversations
  SET
    updated_at = now(),
    last_message_at = GREATEST(last_message_at, NEW.created_at)
  WHERE id = NEW.conversation_id
    AND user_id = NEW.user_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS coach_messages_touch_conversation
  ON public.coach_messages;

CREATE TRIGGER coach_messages_touch_conversation
  AFTER INSERT OR UPDATE OF content, status, completed_at
  ON public.coach_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.coach_touch_conversation();

ALTER TABLE public.coach_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coach_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own coach conversations"
  ON public.coach_conversations;
DROP POLICY IF EXISTS "Users can create own coach conversations"
  ON public.coach_conversations;
DROP POLICY IF EXISTS "Users can read own coach messages"
  ON public.coach_messages;
DROP POLICY IF EXISTS "Users can create own coach user messages"
  ON public.coach_messages;

CREATE POLICY "Users can read own coach conversations"
  ON public.coach_conversations
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can read own coach messages"
  ON public.coach_messages
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON TABLE public.coach_conversations FROM anon, authenticated;
REVOKE ALL ON TABLE public.coach_messages FROM anon, authenticated;
GRANT SELECT ON TABLE public.coach_conversations TO authenticated;
GRANT SELECT ON TABLE public.coach_messages TO authenticated;
GRANT ALL ON TABLE public.coach_conversations TO service_role;
GRANT ALL ON TABLE public.coach_messages TO service_role;

REVOKE ALL ON FUNCTION public.coach_validate_message_owner() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.coach_touch_conversation() FROM PUBLIC;

DROP FUNCTION IF EXISTS public.get_coach_workout_history(integer, bigint);

CREATE OR REPLACE FUNCTION public.get_coach_workout_history(
  p_limit integer DEFAULT 100,
  p_offset bigint DEFAULT 0,
  p_snapshot_at timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH parameters AS (
    SELECT
      LEAST(GREATEST(COALESCE(p_limit, 100), 1), 200)::integer AS page_limit,
      GREATEST(COALESCE(p_offset, 0), 0)::bigint AS page_offset,
      COALESCE(p_snapshot_at, statement_timestamp()) AS snapshot_at
  ),
  candidate_workouts AS (
    SELECT workout.*
    FROM public.entrenamientos_realizados AS workout
    WHERE workout.user_id = (SELECT auth.uid())
      AND workout.created_at <= (SELECT snapshot_at FROM parameters)
    ORDER BY workout.fecha DESC, workout.created_at DESC, workout.id DESC
    LIMIT (SELECT page_limit + 1 FROM parameters)
    OFFSET (SELECT page_offset FROM parameters)
  ),
  page_workouts AS (
    SELECT candidate.*
    FROM candidate_workouts AS candidate
    ORDER BY candidate.fecha DESC, candidate.created_at DESC, candidate.id DESC
    LIMIT (SELECT page_limit FROM parameters)
  ),
  page_metadata AS (
    SELECT
      (SELECT count(*) FROM candidate_workouts) AS candidate_count,
      parameters.page_limit,
      parameters.page_offset,
      parameters.snapshot_at
    FROM parameters
  )
  SELECT jsonb_build_object(
    'items', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', workout.id,
          'date', workout.fecha,
          'completed', workout.completado,
          'createdAt', workout.created_at,
          'routine', jsonb_build_object(
            'id', workout.rutina_id,
            'name', COALESCE(
              NULLIF(btrim(to_jsonb(workout) ->> 'rutina_nombre'), ''),
              routine.nombre,
              'Rutina'
            ),
            'description', COALESCE(
              to_jsonb(workout) ->> 'rutina_descripcion',
              routine.descripcion,
              ''
            )
          ),
          'exercises', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', exercise_log.id,
                'exerciseId', exercise_log.ejercicio_id,
                'name', COALESCE(
                  NULLIF(btrim(to_jsonb(exercise_log) ->> 'ejercicio_nombre'), ''),
                  exercise.nombre,
                  'Ejercicio'
                ),
                'weightKg', exercise_log.peso_kg,
                'sets', exercise_log.series_realizadas,
                'suggestedSets', COALESCE(
                  NULLIF(to_jsonb(exercise_log) ->> 'ejercicio_series', '')::integer,
                  exercise.series
                ),
                'suggestedReps', COALESCE(
                  to_jsonb(exercise_log) ->> 'ejercicio_reps',
                  exercise.reps,
                  ''
                ),
                'createdAt', exercise_log.created_at
              )
              ORDER BY exercise_log.created_at, exercise_log.id
            )
            FROM public.ejercicios_realizados AS exercise_log
            LEFT JOIN public.ejercicios AS exercise
              ON exercise.id = exercise_log.ejercicio_id
            WHERE exercise_log.entrenamiento_id = workout.id
          ), '[]'::jsonb)
        )
        ORDER BY workout.fecha DESC, workout.created_at DESC, workout.id DESC
      )
      FROM page_workouts AS workout
      LEFT JOIN public.rutinas AS routine
        ON routine.id = workout.rutina_id
    ), '[]'::jsonb),
    'snapshotAt', (SELECT snapshot_at FROM page_metadata),
    'hasMore', (SELECT candidate_count > page_limit FROM page_metadata),
    'nextOffset', (
      SELECT CASE
        WHEN candidate_count > page_limit THEN page_offset + page_limit
        ELSE NULL
      END
      FROM page_metadata
    )
  );
$$;

REVOKE ALL ON FUNCTION public.get_coach_workout_history(integer, bigint, timestamptz)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_coach_workout_history(integer, bigint, timestamptz)
  TO authenticated;

CREATE TABLE IF NOT EXISTS public.coach_rate_limits (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  minute_window_started_at timestamptz NOT NULL DEFAULT now(),
  minute_count integer NOT NULL DEFAULT 0 CHECK (minute_count >= 0),
  daily_window_started_at timestamptz NOT NULL DEFAULT now(),
  daily_count integer NOT NULL DEFAULT 0 CHECK (daily_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coach_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.coach_rate_limits FROM anon, authenticated;
GRANT ALL ON TABLE public.coach_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.consume_coach_rate_limit()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  current_time timestamptz := clock_timestamp();
  bucket public.coach_rate_limits%ROWTYPE;
  minute_limit constant integer := 10;
  daily_limit constant integer := 100;
  retry_after integer;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;

  INSERT INTO public.coach_rate_limits (user_id)
  VALUES (current_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT *
  INTO bucket
  FROM public.coach_rate_limits
  WHERE user_id = current_user_id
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
  WHERE user_id = current_user_id;

  RETURN jsonb_build_object(
    'allowed', true,
    'minuteRemaining', minute_limit - bucket.minute_count - 1,
    'dailyRemaining', daily_limit - bucket.daily_count - 1
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_coach_rate_limit() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_coach_rate_limit() TO authenticated;
