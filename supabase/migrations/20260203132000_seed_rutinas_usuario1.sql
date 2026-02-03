/*
  # Seed custom routines for user usuario1

  - Upserts rutinas A/B/C for the user
  - Replaces ejercicios for those rutinas
*/

DO $$
DECLARE
  v_user uuid;
BEGIN
  SELECT id
  INTO v_user
  FROM auth.users
  WHERE email = 'usuario1@gym.local'
  LIMIT 1;

  IF v_user IS NULL THEN
    RAISE EXCEPTION 'No existe usuario con email %', 'usuario1@gym.local';
  END IF;

  WITH upsert_rutinas AS (
    INSERT INTO rutinas (user_id, nombre, descripcion, orden)
    VALUES
      (
        v_user,
        'A',
        'Día A — Empuje (pecho/hombro/tríceps) + core',
        1
      ),
      (
        v_user,
        'B',
        'Día B — Tirón (espalda/bíceps) + core',
        2
      ),
      (
        v_user,
        'C',
        'Día C — Piernas "regular" + extra hombro/core',
        3
      )
    ON CONFLICT (user_id, nombre)
      DO UPDATE SET
        descripcion = EXCLUDED.descripcion,
        orden = EXCLUDED.orden
    RETURNING id, nombre
  ),
  removed AS (
    DELETE FROM ejercicios e
    USING upsert_rutinas r
    WHERE e.rutina_id = r.id
    RETURNING e.id
  )
  INSERT INTO ejercicios (rutina_id, nombre, imagen_url, series, reps, orden)
  SELECT
    r.id,
    e.nombre,
    '',
    e.series,
    e.reps,
    e.orden
  FROM upsert_rutinas r
  JOIN (
    VALUES
      ('A', 1, 'Press de pecho en máquina', 4, '8-12'),
      ('A', 2, 'Press inclinado con mancuernas', 3, '8-12'),
      ('A', 3, 'Peck deck (aperturas en máquina)', 3, '12-15'),
      ('A', 4, 'Press militar sentado con mancuernas', 3, '8-12'),
      ('A', 5, 'Elevaciones laterales', 3, '12-20'),
      ('A', 6, 'Tríceps en polea con cuerda (pushdown)', 3, '10-15'),
      ('A', 7, 'Plancha', 3, '20-40s'),
      ('A', 8, 'Crunch en polea', 3, '10-15'),
      ('B', 1, 'Jalón al pecho (polea alta)', 4, '8-12'),
      ('B', 2, 'Remo sentado en polea baja', 3, '8-12'),
      ('B', 3, 'Face pull (polea alta)', 3, '12-15'),
      ('B', 4, 'Curl alterno con mancuernas', 3, '10-12'),
      (
        'B',
        5,
        'Curl alterno (más controlado) o repite el mismo',
        2,
        '10-12'
      ),
      ('B', 6, 'Crunch en polea', 3, '10-15'),
      ('C', 1, 'Prensa de piernas', 4, '10-15'),
      ('C', 2, 'Sentadilla goblet', 3, '8-12'),
      ('C', 3, 'Peso muerto rumano con mancuernas', 3, '8-12'),
      ('C', 4, 'Curl femoral acostado (máquina)', 3, '10-15'),
      ('C', 5, 'Gemelos en prensa', 4, '12-20'),
      ('C', 6, 'Elevaciones laterales', 2, '15-20'),
      ('C', 7, 'Plancha', 3, '20-40s')
  ) AS e(rutina, orden, nombre, series, reps)
    ON r.nombre = e.rutina;
END $$;
