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
      (v_user, 'A', 'Dia A - Pecho/Hombro/Triceps', 1),
      (v_user, 'B', 'Dia B - Espalda/Biceps', 2),
      (v_user, 'C', 'Dia C - Piernas/Hombro', 3)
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
    e.imagen_url,
    e.series,
    e.reps,
    e.orden
  FROM upsert_rutinas r
  JOIN (
    VALUES
      ('A', 1, 'Press de pecho en máquina', 'assets/images/Rutina A usuario1/Press de pecho en máquina.png', 4, '10-12'),
      ('A', 2, 'Pec Fly (Mariposa)', 'assets/images/Rutina A usuario1/Pec Fly (Mariposa).png', 3, '12-15'),
      ('A', 3, 'Press de hombros en máquina', 'assets/images/Rutina A usuario1/Press de hombros en máquina.png', 4, '10-12'),
      ('A', 4, 'Elevaciones laterales en máquina', 'assets/images/Rutina A usuario1/Elevaciones laterales en máquina.png', 3, '12-15'),
      ('A', 5, 'Tríceps en polea', 'assets/images/Rutina A usuario1/Tríceps en polea.png', 3, '12-15'),
      ('A', 6, 'Crunch abdominal en máquina', 'assets/images/Rutina A usuario1/Crunch abdominal en máquina.png', 3, '12-15'),
      ('B', 1, 'Jalón al pecho', 'assets/images/Rutina B usuario1/Jalón al pecho.png', 4, '10-12'),
      ('B', 2, 'Remo en máquina con palanca', 'assets/images/Rutina B usuario1/Remo en máquina con palanca.png', 4, '10-12'),
      ('B', 3, 'Face Pull', 'assets/images/Rutina B usuario1/Face Pull.png', 3, '12-15'),
      ('B', 4, 'Curl de bíceps en máquina', 'assets/images/Rutina B usuario1/Curl de bíceps en máquina.png', 3, '10-12'),
      ('B', 5, 'Curl martillo en polea', 'assets/images/Rutina B usuario1/Curl martillo en polea.png', 3, '10-12'),
      ('B', 6, 'Crunch abdominal en máquina', 'assets/images/Rutina B usuario1/Crunch abdominal en máquina.png', 3, '12-15'),
      ('C', 1, 'Prensa de piernas', 'assets/images/Rutina C usuario1/Prensa de piernas.png', 4, '10-15'),
      ('C', 2, 'Extensión de cuádriceps', 'assets/images/Rutina C usuario1/Extensión de cuádriceps.png', 3, '12-15'),
      ('C', 3, 'Curl femoral sentado', 'assets/images/Rutina C usuario1/Curl femoral sentado.webp', 3, '12-15'),
      ('C', 4, 'Press de hombros en máquina', 'assets/images/Rutina C usuario1/Press de hombros en máquina.png', 3, '10-12'),
      ('C', 5, 'Remo al menton en polea', 'assets/images/Rutina C usuario1/Remo al menton en polea.png', 3, '12-15')
  ) AS e(rutina, orden, nombre, imagen_url, series, reps)
    ON r.nombre = e.rutina;
END $$;
