/*
  # Update custom routine exercises for user usuario1

  - Rutina A:
    - Removes "Crunch abdominal en máquina"
    - Removes "Elevaciones laterales en máquina"
    - Adds "Crunch en polea alta de pie"
    - Adds "Press superior con barra"
  - Rutina C:
    - Removes "Press de hombros en máquina"
    - Removes "Remo al menton en polea"
    - Adds "Elevación de Talones Sentado en Máquina"
    - Adds "Abductores en maquina"

  Existing exercise rows are preserved here because they may already be
  referenced by workout history. Missing catalog rows are added without using
  DELETE; later application synchronization can ignore obsolete definitions.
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
    RAISE NOTICE 'No existe usuario con email %, se omite la actualización por ahora.', 'usuario1@gym.local';
    RETURN;
  END IF;

  WITH target_rutinas AS (
    UPDATE rutinas
    SET
      descripcion = CASE nombre
        WHEN 'A' THEN 'Dia A - Pecho/Hombro/Triceps'
        WHEN 'B' THEN 'Dia B - Espalda/Biceps'
        WHEN 'C' THEN 'Dia C - Piernas'
        ELSE descripcion
      END,
      orden = CASE nombre
        WHEN 'A' THEN 1
        WHEN 'B' THEN 2
        WHEN 'C' THEN 3
        ELSE orden
      END
    WHERE user_id = v_user
      AND nombre IN ('A', 'B', 'C')
    RETURNING id, nombre
  )
  INSERT INTO ejercicios (rutina_id, nombre, imagen_url, series, reps, orden)
  SELECT
    r.id,
    e.nombre,
    e.imagen_url,
    e.series,
    e.reps,
    e.orden
  FROM target_rutinas r
  JOIN (
    VALUES
      ('A', 1, 'Press de pecho en máquina', 'assets/images/Rutina A usuario1/Press de pecho en máquina.png', 4, '10-12'),
      ('A', 2, 'Pec Fly (Mariposa)', 'assets/images/Rutina A usuario1/Pec Fly (Mariposa).png', 3, '12-15'),
      ('A', 3, 'Press de hombros en máquina', 'assets/images/Rutina A usuario1/Press de hombros en máquina.png', 4, '10-12'),
      ('A', 4, 'Press superior con barra', 'assets/images/Rutina A usuario1/Press superior con barra.png', 3, '10-12'),
      ('A', 5, 'Tríceps en polea', 'assets/images/Rutina A usuario1/Tríceps en polea.png', 3, '12-15'),
      ('A', 6, 'Crunch en polea alta de pie', 'assets/images/Rutina A usuario1/Crunch en polea alta de pie.png', 3, '12-15'),
      ('B', 1, 'Jalón al pecho', 'assets/images/Rutina B usuario1/Jalón al pecho.png', 4, '10-12'),
      ('B', 2, 'Remo en máquina con palanca', 'assets/images/Rutina B usuario1/Remo en máquina con palanca.png', 4, '10-12'),
      ('B', 3, 'Face Pull', 'assets/images/Rutina B usuario1/Face Pull.png', 3, '12-15'),
      ('B', 4, 'Curl de bíceps en máquina', 'assets/images/Rutina B usuario1/Curl de bíceps en máquina.png', 3, '10-12'),
      ('B', 5, 'Curl martillo en polea', 'assets/images/Rutina B usuario1/Curl martillo en polea.png', 3, '10-12'),
      ('B', 6, 'Crunch abdominal en máquina', 'assets/images/Rutina B usuario1/Crunch abdominal en máquina.png', 3, '12-15'),
      ('C', 1, 'Prensa de piernas', 'assets/images/Rutina C usuario1/Prensa de piernas.png', 4, '10-15'),
      ('C', 2, 'Extensión de cuádriceps', 'assets/images/Rutina C usuario1/Extensión de cuádriceps.png', 3, '12-15'),
      ('C', 3, 'Curl femoral sentado', 'assets/images/Rutina C usuario1/Curl femoral sentado.webp', 3, '12-15'),
      ('C', 4, 'Elevación de Talones Sentado en Máquina', 'assets/images/Rutina C usuario1/Elevación de Talones Sentado en Máquina.png', 4, '15-20'),
      ('C', 5, 'Abductores en maquina', 'assets/images/Rutina C usuario1/Abductores en maquina.png', 3, '12-15')
  ) AS e(rutina, orden, nombre, imagen_url, series, reps)
    ON r.nombre = e.rutina
  WHERE NOT EXISTS (
    SELECT 1
    FROM ejercicios existing_exercise
    WHERE existing_exercise.rutina_id = r.id
      AND existing_exercise.nombre = e.nombre
  );
END $$;
