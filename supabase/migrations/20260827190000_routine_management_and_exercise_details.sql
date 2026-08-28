/*
  # Routine management and exercise visual metadata

  Routine deletion is implemented as archival. Workout history keeps referencing
  the same routine/exercise IDs and already stores immutable snapshots.
*/

ALTER TABLE public.rutinas
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;

ALTER TABLE public.ejercicios
  ADD COLUMN IF NOT EXISTS catalog_key text,
  ADD COLUMN IF NOT EXISTS grupo_muscular text,
  ADD COLUMN IF NOT EXISTS tipo_equipo text,
  ADD COLUMN IF NOT EXISTS imagen_detalle_url text,
  ADD COLUMN IF NOT EXISTS descripcion_tecnica text;

UPDATE public.ejercicios
SET
  grupo_muscular = coalesce(nullif(grupo_muscular, ''), 'General'),
  tipo_equipo = coalesce(nullif(tipo_equipo, ''), 'Equipamiento'),
  imagen_detalle_url = coalesce(nullif(imagen_detalle_url, ''), imagen_url, ''),
  descripcion_tecnica = coalesce(
    nullif(descripcion_tecnica, ''),
    'Usa un rango comodo y controla cada repeticion manteniendo una postura estable.'
  );

ALTER TABLE public.ejercicios
  ALTER COLUMN grupo_muscular SET DEFAULT 'General',
  ALTER COLUMN grupo_muscular SET NOT NULL,
  ALTER COLUMN tipo_equipo SET DEFAULT 'Equipamiento',
  ALTER COLUMN tipo_equipo SET NOT NULL,
  ALTER COLUMN imagen_detalle_url SET DEFAULT '',
  ALTER COLUMN imagen_detalle_url SET NOT NULL,
  ALTER COLUMN descripcion_tecnica SET DEFAULT
    'Usa un rango comodo y controla cada repeticion manteniendo una postura estable.',
  ALTER COLUMN descripcion_tecnica SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_rutinas_user_activas
  ON public.rutinas(user_id, orden)
  WHERE archived_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_ejercicios_catalog_key
  ON public.ejercicios(catalog_key)
  WHERE archived_at IS NULL;

CREATE OR REPLACE FUNCTION public.guardar_plantilla_rutina(
  p_rutina_id uuid,
  p_descripcion text,
  p_ejercicios jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  authenticated_user_id uuid := auth.uid();
  routine_record public.rutinas%ROWTYPE;
  exercise_item jsonb;
  exercise_id uuid;
  exercise_count integer;
  expected_existing_count integer;
  matched_existing_count integer;
BEGIN
  IF authenticated_user_id IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesion para editar una rutina.'
      USING ERRCODE = '42501';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(authenticated_user_id::text, 0)
  );

  SELECT * INTO routine_record
  FROM public.rutinas AS routine
  WHERE routine.id = p_rutina_id
    AND routine.user_id = authenticated_user_id
    AND routine.archived_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La rutina no existe, esta archivada o no te pertenece.'
      USING ERRCODE = '42501';
  END IF;

  IF p_descripcion IS NULL OR char_length(btrim(p_descripcion)) < 1
    OR char_length(btrim(p_descripcion)) > 80
  THEN
    RAISE EXCEPTION 'El nombre de la rutina debe tener entre 1 y 80 caracteres.'
      USING ERRCODE = '22023';
  END IF;

  IF p_ejercicios IS NULL OR jsonb_typeof(p_ejercicios) <> 'array' THEN
    RAISE EXCEPTION 'Los ejercicios deben enviarse como un arreglo.'
      USING ERRCODE = '22023';
  END IF;

  exercise_count := jsonb_array_length(p_ejercicios);
  IF exercise_count < 1 OR exercise_count > 50 THEN
    RAISE EXCEPTION 'La rutina debe tener al menos 1 ejercicio y un maximo de 50.'
      USING ERRCODE = '22023';
  END IF;

  IF octet_length(p_ejercicios::text) > 200000 THEN
    RAISE EXCEPTION 'La plantilla supera el tamano permitido.'
      USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_ejercicios) AS payload(item)
    WHERE jsonb_typeof(payload.item) <> 'object'
      OR coalesce(char_length(btrim(payload.item ->> 'nombre')), 0) NOT BETWEEN 1 AND 120
      OR CASE
        WHEN coalesce((payload.item ->> 'series') ~ '^[1-9][0-9]?$', false)
          THEN (payload.item ->> 'series')::integer NOT BETWEEN 1 AND 20
        ELSE true
      END
      OR CASE
        WHEN coalesce((payload.item ->> 'orden') ~ '^[1-9][0-9]?$', false)
          THEN (payload.item ->> 'orden')::integer NOT BETWEEN 1 AND 50
        ELSE true
      END
      OR coalesce(char_length(payload.item ->> 'reps'), 0) NOT BETWEEN 1 AND 30
      OR char_length(coalesce(payload.item ->> 'imagen_url', '')) > 1000
      OR char_length(coalesce(payload.item ->> 'imagen_detalle_url', '')) > 1000
      OR char_length(coalesce(payload.item ->> 'grupo_muscular', '')) > 80
      OR char_length(coalesce(payload.item ->> 'tipo_equipo', '')) > 80
      OR char_length(coalesce(payload.item ->> 'descripcion_tecnica', '')) > 600
  ) THEN
    RAISE EXCEPTION 'Uno de los ejercicios contiene datos invalidos.'
      USING ERRCODE = '22023';
  END IF;

  IF (
    SELECT count(DISTINCT lower(btrim(payload.item ->> 'nombre')))
    FROM jsonb_array_elements(p_ejercicios) AS payload(item)
  ) <> exercise_count THEN
    RAISE EXCEPTION 'No se permiten ejercicios duplicados en una rutina.'
      USING ERRCODE = '22023';
  END IF;

  expected_existing_count := (
    SELECT count(*)
    FROM jsonb_array_elements(p_ejercicios) AS payload(item)
    WHERE nullif(payload.item ->> 'id', '') IS NOT NULL
  );

  SELECT count(*) INTO matched_existing_count
  FROM public.ejercicios AS exercise
  WHERE exercise.rutina_id = p_rutina_id
    AND exercise.id IN (
      SELECT (payload.item ->> 'id')::uuid
      FROM jsonb_array_elements(p_ejercicios) AS payload(item)
      WHERE nullif(payload.item ->> 'id', '') IS NOT NULL
        AND (payload.item ->> 'id') ~* '^[0-9a-f-]{36}$'
    );

  IF matched_existing_count <> expected_existing_count THEN
    RAISE EXCEPTION 'Uno de los ejercicios existentes no pertenece a la rutina.'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.rutinas
  SET descripcion = btrim(p_descripcion)
  WHERE id = p_rutina_id;

  UPDATE public.ejercicios
  SET archived_at = clock_timestamp()
  WHERE rutina_id = p_rutina_id
    AND archived_at IS NULL;

  FOR exercise_item IN
    SELECT payload.item
    FROM jsonb_array_elements(p_ejercicios) WITH ORDINALITY AS payload(item, position)
    ORDER BY payload.position
  LOOP
    exercise_id := nullif(exercise_item ->> 'id', '')::uuid;

    IF exercise_id IS NOT NULL THEN
      UPDATE public.ejercicios
      SET
        nombre = btrim(exercise_item ->> 'nombre'),
        imagen_url = coalesce(exercise_item ->> 'imagen_url', ''),
        series = (exercise_item ->> 'series')::integer,
        reps = exercise_item ->> 'reps',
        orden = (exercise_item ->> 'orden')::integer,
        archived_at = NULL,
        catalog_key = nullif(exercise_item ->> 'catalog_key', ''),
        grupo_muscular = coalesce(nullif(exercise_item ->> 'grupo_muscular', ''), 'General'),
        tipo_equipo = coalesce(nullif(exercise_item ->> 'tipo_equipo', ''), 'Equipamiento'),
        imagen_detalle_url = coalesce(
          nullif(exercise_item ->> 'imagen_detalle_url', ''),
          exercise_item ->> 'imagen_url',
          ''
        ),
        descripcion_tecnica = coalesce(
          nullif(exercise_item ->> 'descripcion_tecnica', ''),
          'Usa un rango comodo y controla cada repeticion manteniendo una postura estable.'
        )
      WHERE id = exercise_id
        AND rutina_id = p_rutina_id;
    ELSE
      INSERT INTO public.ejercicios (
        rutina_id,
        nombre,
        imagen_url,
        series,
        reps,
        orden,
        catalog_key,
        grupo_muscular,
        tipo_equipo,
        imagen_detalle_url,
        descripcion_tecnica
      ) VALUES (
        p_rutina_id,
        btrim(exercise_item ->> 'nombre'),
        coalesce(exercise_item ->> 'imagen_url', ''),
        (exercise_item ->> 'series')::integer,
        exercise_item ->> 'reps',
        (exercise_item ->> 'orden')::integer,
        nullif(exercise_item ->> 'catalog_key', ''),
        coalesce(nullif(exercise_item ->> 'grupo_muscular', ''), 'General'),
        coalesce(nullif(exercise_item ->> 'tipo_equipo', ''), 'Equipamiento'),
        coalesce(
          nullif(exercise_item ->> 'imagen_detalle_url', ''),
          exercise_item ->> 'imagen_url',
          ''
        ),
        coalesce(
          nullif(exercise_item ->> 'descripcion_tecnica', ''),
          'Usa un rango comodo y controla cada repeticion manteniendo una postura estable.'
        )
      );
    END IF;
  END LOOP;
END;
$function$;

CREATE OR REPLACE FUNCTION public.duplicar_rutina(p_rutina_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  authenticated_user_id uuid := auth.uid();
  source_routine public.rutinas%ROWTYPE;
  new_routine_id uuid;
  new_letter text;
  new_order integer;
BEGIN
  IF authenticated_user_id IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesion para duplicar una rutina.'
      USING ERRCODE = '42501';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(authenticated_user_id::text, 0)
  );

  SELECT * INTO source_routine
  FROM public.rutinas AS routine
  WHERE routine.id = p_rutina_id
    AND routine.user_id = authenticated_user_id
    AND routine.archived_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La rutina no existe o no te pertenece.'
      USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.ejercicios
    WHERE rutina_id = source_routine.id
      AND archived_at IS NULL
  ) THEN
    RAISE EXCEPTION 'No se puede duplicar una rutina sin ejercicios.'
      USING ERRCODE = '22023';
  END IF;

  SELECT letter INTO new_letter
  FROM unnest(string_to_array('ABCDEFGHIJKLMNOPQRSTUVWXYZ', NULL)) WITH ORDINALITY AS candidate(letter, position)
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.rutinas AS existing
    WHERE existing.user_id = authenticated_user_id
      AND existing.nombre = candidate.letter
  )
  ORDER BY candidate.position
  LIMIT 1;

  IF new_letter IS NULL THEN
    RAISE EXCEPTION 'No hay letras disponibles para duplicar la rutina.'
      USING ERRCODE = '22023';
  END IF;

  SELECT coalesce(max(orden), 0) + 1 INTO new_order
  FROM public.rutinas
  WHERE user_id = authenticated_user_id;

  INSERT INTO public.rutinas (user_id, nombre, descripcion, orden)
  VALUES (
    authenticated_user_id,
    new_letter,
    left(coalesce(nullif(source_routine.descripcion, ''), 'Rutina ' || source_routine.nombre) || ' (copia)', 80),
    new_order
  )
  RETURNING id INTO new_routine_id;

  INSERT INTO public.ejercicios (
    rutina_id, nombre, imagen_url, series, reps, orden, catalog_key,
    grupo_muscular, tipo_equipo, imagen_detalle_url, descripcion_tecnica
  )
  SELECT
    new_routine_id, nombre, imagen_url, series, reps, orden, catalog_key,
    grupo_muscular, tipo_equipo, imagen_detalle_url, descripcion_tecnica
  FROM public.ejercicios
  WHERE rutina_id = source_routine.id
    AND archived_at IS NULL
  ORDER BY orden;

  RETURN new_routine_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.archivar_rutina(p_rutina_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  authenticated_user_id uuid := auth.uid();
  active_routine_count integer;
BEGIN
  IF authenticated_user_id IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesion para eliminar una rutina.'
      USING ERRCODE = '42501';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(authenticated_user_id::text, 0)
  );

  PERFORM 1
  FROM public.rutinas AS routine
  WHERE routine.id = p_rutina_id
    AND routine.user_id = authenticated_user_id
    AND routine.archived_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La rutina no existe o no te pertenece.'
      USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO active_routine_count
  FROM public.rutinas
  WHERE user_id = authenticated_user_id
    AND archived_at IS NULL;

  IF active_routine_count <= 1 THEN
    RAISE EXCEPTION 'Debes conservar al menos una rutina disponible.'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.ejercicios
  SET archived_at = coalesce(archived_at, clock_timestamp())
  WHERE rutina_id = p_rutina_id;

  UPDATE public.rutinas
  SET archived_at = clock_timestamp()
  WHERE id = p_rutina_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.guardar_plantilla_rutina(uuid, text, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.duplicar_rutina(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.archivar_rutina(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.guardar_plantilla_rutina(uuid, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.duplicar_rutina(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.archivar_rutina(uuid) TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'exercise-images',
  'exercise-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
