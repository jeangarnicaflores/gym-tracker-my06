/*
  # Make workout history append-only

  - Every save creates a new workout session, including multiple saves for the
    same routine and date.
  - Historical rows carry routine and exercise snapshots so later catalog
    changes cannot rewrite their meaning.
  - Authenticated clients can read their history but can only write through the
    transactional registrar_entrenamiento RPC.
  - Routine, workout and exercise foreign keys restrict destructive cascades.
  - Superseded catalog exercises are archived and active names are unique per
    routine, preventing concurrent syncs from creating duplicates.
*/

ALTER TABLE public.entrenamientos_realizados
  ADD COLUMN IF NOT EXISTS rutina_nombre text,
  ADD COLUMN IF NOT EXISTS rutina_descripcion text,
  ADD COLUMN IF NOT EXISTS client_request_id uuid,
  ADD COLUMN IF NOT EXISTS client_request_fingerprint text;

ALTER TABLE public.ejercicios
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;

WITH ranked_active_exercises AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY rutina_id, nombre
      ORDER BY created_at ASC NULLS LAST, id ASC
    ) AS duplicate_position
  FROM public.ejercicios
  WHERE archived_at IS NULL
)
UPDATE public.ejercicios AS ejercicio
SET archived_at = clock_timestamp()
FROM ranked_active_exercises AS ranked
WHERE ejercicio.id = ranked.id
  AND ranked.duplicate_position > 1;

CREATE INDEX IF NOT EXISTS idx_ejercicios_rutina_activos
  ON public.ejercicios(rutina_id, orden)
  WHERE archived_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ejercicios_rutina_nombre_activo_key
  ON public.ejercicios(rutina_id, nombre)
  WHERE archived_at IS NULL;

DROP POLICY IF EXISTS "Users can delete own ejercicios"
  ON public.ejercicios;

REVOKE DELETE
  ON TABLE public.ejercicios
  FROM anon, authenticated, service_role;

UPDATE public.entrenamientos_realizados AS entrenamiento
SET
  rutina_nombre = rutina.nombre,
  rutina_descripcion = coalesce(rutina.descripcion, ''),
  client_request_id = coalesce(
    entrenamiento.client_request_id,
    gen_random_uuid()
  ),
  client_request_fingerprint = coalesce(
    entrenamiento.client_request_fingerprint,
    md5(entrenamiento.id::text)
  )
FROM public.rutinas AS rutina
WHERE rutina.id = entrenamiento.rutina_id
  AND (
    entrenamiento.rutina_nombre IS NULL
    OR entrenamiento.rutina_descripcion IS NULL
    OR entrenamiento.client_request_id IS NULL
    OR entrenamiento.client_request_fingerprint IS NULL
  );

ALTER TABLE public.entrenamientos_realizados
  ALTER COLUMN rutina_nombre SET NOT NULL,
  ALTER COLUMN rutina_descripcion SET NOT NULL,
  ALTER COLUMN client_request_id SET NOT NULL,
  ALTER COLUMN client_request_fingerprint SET NOT NULL;

ALTER TABLE public.ejercicios_realizados
  ADD COLUMN IF NOT EXISTS ejercicio_nombre text,
  ADD COLUMN IF NOT EXISTS ejercicio_series integer,
  ADD COLUMN IF NOT EXISTS ejercicio_reps text;

UPDATE public.ejercicios_realizados AS detalle
SET
  ejercicio_nombre = ejercicio.nombre,
  ejercicio_series = coalesce(ejercicio.series, 0),
  ejercicio_reps = coalesce(ejercicio.reps, '')
FROM public.ejercicios AS ejercicio
WHERE ejercicio.id = detalle.ejercicio_id
  AND (
    detalle.ejercicio_nombre IS NULL
    OR detalle.ejercicio_series IS NULL
    OR detalle.ejercicio_reps IS NULL
  );

ALTER TABLE public.ejercicios_realizados
  ALTER COLUMN ejercicio_nombre SET NOT NULL,
  ALTER COLUMN ejercicio_series SET NOT NULL,
  ALTER COLUMN ejercicio_reps SET NOT NULL;

ALTER TABLE public.ejercicios_realizados
  DROP CONSTRAINT IF EXISTS ejercicios_realizados_ejercicio_series_snapshot_check;

ALTER TABLE public.ejercicios_realizados
  ADD CONSTRAINT ejercicios_realizados_ejercicio_series_snapshot_check
  CHECK (ejercicio_series >= 0);

DROP INDEX IF EXISTS public.entrenamientos_realizados_user_rutina_fecha_key;

CREATE INDEX IF NOT EXISTS idx_entrenamientos_user_rutina_fecha
  ON public.entrenamientos_realizados(user_id, rutina_id, fecha DESC);

CREATE UNIQUE INDEX IF NOT EXISTS entrenamientos_user_client_request_key
  ON public.entrenamientos_realizados(user_id, client_request_id);

ALTER TABLE public.entrenamientos_realizados
  DROP CONSTRAINT IF EXISTS entrenamientos_realizados_rutina_id_fkey;

ALTER TABLE public.entrenamientos_realizados
  ADD CONSTRAINT entrenamientos_realizados_rutina_id_fkey
  FOREIGN KEY (rutina_id)
  REFERENCES public.rutinas(id)
  ON DELETE RESTRICT;

ALTER TABLE public.ejercicios_realizados
  DROP CONSTRAINT IF EXISTS ejercicios_realizados_entrenamiento_id_fkey;

ALTER TABLE public.ejercicios_realizados
  ADD CONSTRAINT ejercicios_realizados_entrenamiento_id_fkey
  FOREIGN KEY (entrenamiento_id)
  REFERENCES public.entrenamientos_realizados(id)
  ON DELETE RESTRICT;

ALTER TABLE public.ejercicios_realizados
  DROP CONSTRAINT IF EXISTS ejercicios_realizados_ejercicio_id_fkey;

ALTER TABLE public.ejercicios_realizados
  ADD CONSTRAINT ejercicios_realizados_ejercicio_id_fkey
  FOREIGN KEY (ejercicio_id)
  REFERENCES public.ejercicios(id)
  ON DELETE RESTRICT;

ALTER TABLE public.entrenamientos_realizados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ejercicios_realizados ENABLE ROW LEVEL SECURITY;

DO $policies$
DECLARE
  policy_record record;
BEGIN
  FOR policy_record IN
    SELECT tablename, policyname
    FROM pg_catalog.pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'entrenamientos_realizados',
        'ejercicios_realizados'
      )
      AND cmd <> 'SELECT'
  LOOP
    EXECUTE format(
      'DROP POLICY %I ON public.%I',
      policy_record.policyname,
      policy_record.tablename
    );
  END LOOP;
END;
$policies$;

DROP POLICY IF EXISTS "Users can read own entrenamientos"
  ON public.entrenamientos_realizados;

CREATE POLICY "Users can read own entrenamientos"
  ON public.entrenamientos_realizados FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can read own ejercicios realizados"
  ON public.ejercicios_realizados;

CREATE POLICY "Users can read own ejercicios realizados"
  ON public.ejercicios_realizados FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.entrenamientos_realizados AS entrenamiento
      WHERE entrenamiento.id = ejercicios_realizados.entrenamiento_id
        AND entrenamiento.user_id = (SELECT auth.uid())
    )
  );

REVOKE INSERT, UPDATE, DELETE
  ON TABLE public.entrenamientos_realizados
  FROM anon, authenticated, service_role;

REVOKE INSERT, UPDATE, DELETE
  ON TABLE public.ejercicios_realizados
  FROM anon, authenticated, service_role;

GRANT SELECT
  ON TABLE public.entrenamientos_realizados
  TO authenticated;

GRANT SELECT
  ON TABLE public.ejercicios_realizados
  TO authenticated;

CREATE OR REPLACE FUNCTION public.registrar_entrenamiento(
  p_rutina_id uuid,
  p_fecha date,
  p_client_request_id uuid,
  p_ejercicios jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  authenticated_user_id uuid := auth.uid();
  workout_id uuid;
  routine_name text;
  routine_description text;
  exercise_count integer;
  inserted_exercise_count integer;
  request_fingerprint text;
  existing_routine_id uuid;
  existing_date date;
  existing_fingerprint text;
BEGIN
  IF authenticated_user_id IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesion para registrar un entrenamiento.'
      USING ERRCODE = '42501';
  END IF;

  IF p_rutina_id IS NULL OR p_fecha IS NULL OR p_client_request_id IS NULL THEN
    RAISE EXCEPTION 'La rutina, la fecha y el identificador de solicitud son obligatorios.'
      USING ERRCODE = '22023';
  END IF;

  SELECT rutina.nombre, coalesce(rutina.descripcion, '')
  INTO routine_name, routine_description
  FROM public.rutinas AS rutina
  WHERE rutina.id = p_rutina_id
    AND rutina.user_id = authenticated_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La rutina no existe o no pertenece al usuario.'
      USING ERRCODE = '42501';
  END IF;

  IF p_ejercicios IS NULL OR jsonb_typeof(p_ejercicios) <> 'array' THEN
    RAISE EXCEPTION 'Los ejercicios deben enviarse como un arreglo JSON.'
      USING ERRCODE = '22023';
  END IF;

  IF octet_length(p_ejercicios::text) > 200000 THEN
    RAISE EXCEPTION 'El detalle del entrenamiento supera el tamano permitido.'
      USING ERRCODE = '22023';
  END IF;

  exercise_count := jsonb_array_length(p_ejercicios);

  IF exercise_count < 1 OR exercise_count > 50 THEN
    RAISE EXCEPTION 'Un entrenamiento debe incluir entre 1 y 50 ejercicios.'
      USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_ejercicios) AS payload(item)
    WHERE jsonb_typeof(payload.item) <> 'object'
      OR NOT (payload.item ? 'ejercicio_id')
      OR jsonb_typeof(payload.item -> 'ejercicio_id') <> 'string'
      OR (payload.item ->> 'ejercicio_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ) THEN
    RAISE EXCEPTION 'Cada ejercicio debe incluir un ejercicio_id UUID valido.'
      USING ERRCODE = '22023';
  END IF;

  IF (
    SELECT count(DISTINCT (payload.item ->> 'ejercicio_id')::uuid)
    FROM jsonb_array_elements(p_ejercicios) AS payload(item)
  ) <> exercise_count THEN
    RAISE EXCEPTION 'No se permiten ejercicios duplicados en un entrenamiento.'
      USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_ejercicios) AS payload(item)
    LEFT JOIN public.ejercicios AS ejercicio
      ON ejercicio.id = (payload.item ->> 'ejercicio_id')::uuid
      AND ejercicio.rutina_id = p_rutina_id
    WHERE ejercicio.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Todos los ejercicios deben pertenecer a la rutina indicada.'
      USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_ejercicios) AS payload(item)
    WHERE NOT (payload.item ? 'series_realizadas')
      OR jsonb_typeof(payload.item -> 'series_realizadas') <> 'array'
      OR CASE
        WHEN jsonb_typeof(payload.item -> 'series_realizadas') = 'array'
          THEN jsonb_array_length(payload.item -> 'series_realizadas') > 20
        ELSE false
      END
  ) THEN
    RAISE EXCEPTION 'Las series realizadas deben ser un arreglo de hasta 20 elementos.'
      USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_ejercicios) AS payload(item)
    WHERE CASE
      WHEN NOT (payload.item ? 'peso_kg')
        OR payload.item -> 'peso_kg' = 'null'::jsonb
        THEN false
      WHEN jsonb_typeof(payload.item -> 'peso_kg') <> 'number'
        THEN true
      ELSE
        (payload.item ->> 'peso_kg')::numeric < 0
        OR (payload.item ->> 'peso_kg')::numeric > 9999.99
    END
  ) THEN
    RAISE EXCEPTION 'El peso resumido debe estar entre 0 y 9999.99 kg o ser nulo.'
      USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_ejercicios) AS payload(item)
    CROSS JOIN LATERAL jsonb_array_elements(
      payload.item -> 'series_realizadas'
    ) AS performed_set(item)
    WHERE jsonb_typeof(performed_set.item) <> 'object'
      OR NOT (performed_set.item ? 'serie')
      OR jsonb_typeof(performed_set.item -> 'serie') <> 'number'
      OR CASE
        WHEN jsonb_typeof(performed_set.item -> 'serie') = 'number'
          THEN
            (performed_set.item ->> 'serie')::numeric < 1
            OR (performed_set.item ->> 'serie')::numeric > 20
            OR (performed_set.item ->> 'serie')::numeric
              <> trunc((performed_set.item ->> 'serie')::numeric)
        ELSE false
      END
      OR NOT (performed_set.item ? 'reps')
      OR CASE
        WHEN performed_set.item -> 'reps' = 'null'::jsonb THEN false
        WHEN jsonb_typeof(performed_set.item -> 'reps') <> 'string' THEN true
        ELSE char_length(performed_set.item ->> 'reps') > 20
      END
      OR NOT (performed_set.item ? 'peso_kg')
      OR CASE
        WHEN performed_set.item -> 'peso_kg' = 'null'::jsonb
          THEN false
        WHEN jsonb_typeof(performed_set.item -> 'peso_kg') <> 'number'
          THEN true
        ELSE
          (performed_set.item ->> 'peso_kg')::numeric < 0
          OR (performed_set.item ->> 'peso_kg')::numeric > 9999.99
      END
  ) THEN
    RAISE EXCEPTION 'Cada serie debe incluir numero, reps y un peso valido.'
      USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_ejercicios) AS payload(item)
    WHERE (
      SELECT count(DISTINCT performed_set.item ->> 'serie')
      FROM jsonb_array_elements(
        payload.item -> 'series_realizadas'
      ) AS performed_set(item)
    ) <> jsonb_array_length(payload.item -> 'series_realizadas')
  ) THEN
    RAISE EXCEPTION 'No se permiten numeros de serie duplicados.'
      USING ERRCODE = '22023';
  END IF;

  request_fingerprint := md5(
    p_rutina_id::text
    || '|'
    || p_fecha::text
    || '|'
    || p_ejercicios::text
  );

  INSERT INTO public.entrenamientos_realizados (
    user_id,
    rutina_id,
    fecha,
    completado,
    rutina_nombre,
    rutina_descripcion,
    client_request_id,
    client_request_fingerprint
  )
  VALUES (
    authenticated_user_id,
    p_rutina_id,
    p_fecha,
    true,
    routine_name,
    routine_description,
    p_client_request_id,
    request_fingerprint
  )
  ON CONFLICT (user_id, client_request_id) DO NOTHING
  RETURNING id INTO workout_id;

  IF workout_id IS NULL THEN
    SELECT
      entrenamiento.id,
      entrenamiento.rutina_id,
      entrenamiento.fecha,
      entrenamiento.client_request_fingerprint
    INTO
      workout_id,
      existing_routine_id,
      existing_date,
      existing_fingerprint
    FROM public.entrenamientos_realizados AS entrenamiento
    WHERE entrenamiento.user_id = authenticated_user_id
      AND entrenamiento.client_request_id = p_client_request_id;

    IF workout_id IS NULL THEN
      RAISE EXCEPTION 'No se pudo recuperar el entrenamiento ya registrado.';
    END IF;

    IF existing_routine_id <> p_rutina_id
      OR existing_date <> p_fecha
      OR existing_fingerprint <> request_fingerprint
    THEN
      RAISE EXCEPTION 'El identificador de solicitud ya fue usado con otros datos.'
        USING ERRCODE = '22023';
    END IF;

    RETURN workout_id;
  END IF;

  INSERT INTO public.ejercicios_realizados (
    entrenamiento_id,
    ejercicio_id,
    peso_kg,
    series_realizadas,
    ejercicio_nombre,
    ejercicio_series,
    ejercicio_reps
  )
  SELECT
    workout_id,
    ejercicio.id,
    CASE
      WHEN NOT (payload.item ? 'peso_kg')
        OR payload.item -> 'peso_kg' = 'null'::jsonb
        THEN NULL
      ELSE (payload.item ->> 'peso_kg')::numeric
    END,
    payload.item -> 'series_realizadas',
    ejercicio.nombre,
    coalesce(ejercicio.series, 0),
    coalesce(ejercicio.reps, '')
  FROM jsonb_array_elements(p_ejercicios) AS payload(item)
  JOIN public.ejercicios AS ejercicio
    ON ejercicio.id = (payload.item ->> 'ejercicio_id')::uuid
    AND ejercicio.rutina_id = p_rutina_id;

  GET DIAGNOSTICS inserted_exercise_count = ROW_COUNT;

  IF inserted_exercise_count <> exercise_count THEN
    RAISE EXCEPTION 'No se pudieron guardar todos los ejercicios del entrenamiento.';
  END IF;

  RETURN workout_id;
END;
$function$;

REVOKE ALL
  ON FUNCTION public.registrar_entrenamiento(uuid, date, uuid, jsonb)
  FROM PUBLIC;

REVOKE ALL
  ON FUNCTION public.registrar_entrenamiento(uuid, date, uuid, jsonb)
  FROM anon;

GRANT EXECUTE
  ON FUNCTION public.registrar_entrenamiento(uuid, date, uuid, jsonb)
  TO authenticated;
