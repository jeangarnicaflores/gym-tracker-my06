/*
  # Seed custom routines for user usuario2

  - Upserts rutinas A/B/C/D for the user
  - Replaces ejercicios for those rutinas
*/

DO $$
DECLARE
  v_user uuid;
BEGIN
  SELECT id
  INTO v_user
  FROM auth.users
  WHERE email = 'usuario2@gym.local'
  LIMIT 1;

  IF v_user IS NULL THEN
    RAISE NOTICE 'No existe usuario con email %, se omite el seed por ahora.', 'usuario2@gym.local';
    RETURN;
  END IF;

  WITH upsert_rutinas AS (
    INSERT INTO rutinas (user_id, nombre, descripcion, orden)
    VALUES
      (v_user, 'A', 'Lunes - Pecho, Espalda, Hombros, Tríceps', 1),
      (v_user, 'B', 'Martes - Piernas y Abdomen', 2),
      (v_user, 'C', 'Miércoles - Espalda, Pecho Superior, Hombros, Bíceps', 3),
      (v_user, 'D', 'Jueves - Piernas y Core', 4)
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
      ('A', 1, 'Press de Banca (Mancuerna o Barra)', 'assets/images/Rutina A usuario2/Press de Banca (Mancuerna o Barra).png', 3, '8-10'),
      ('A', 2, 'Remo en Máquina o Polea Baja', 'assets/images/Rutina A usuario2/Remo en Máquina o Polea Baja.png', 3, '10-12'),
      ('A', 3, 'Press Militar (Mancuerna o Máquina)', 'assets/images/Rutina A usuario2/Press Militar (Mancuerna o Máquina).png', 3, '10'),
      ('A', 4, 'Aperturas en Peck Deck', 'assets/images/Rutina A usuario2/Aperturas en Peck Deck (Máquina).png', 3, '12-15'),
      ('A', 5, 'Tríceps en Polea Alta', 'assets/images/Rutina A usuario2/Tríceps en Polea Alta.png', 3, '12-15'),
      ('B', 1, 'Prensa de Piernas 45', 'assets/images/Rutina B usuario2/Prensa de Piernas 45.png', 3, '10-12'),
      ('B', 2, 'Extensión de Cuádriceps', 'assets/images/Rutina B usuario2/Extensión de cuádriceps.png', 3, '12-15'),
      ('B', 3, 'Curl Femoral', 'assets/images/Rutina B usuario2/Curl femoral sentado.webp', 3, '12'),
      ('B', 4, 'Puntillas en Máquina', 'assets/images/Rutina B usuario2/Puntillas en Máquina o Prensa.png', 4, '15'),
      ('B', 5, 'Abdominales: Crunch en Polea', 'assets/images/Rutina B usuario2/Abdominales Crunch en polea.png', 3, '15'),
      ('C', 1, 'Jalón al Pecho', 'assets/images/Rutina C usuario2/Jalón al pecho.png', 3, '10-12'),
      ('C', 2, 'Press Superior (Mancuerna o Máquina)', 'assets/images/Rutina C usuario2/Press Superior (Mancuerna o Máquina).png', 3, '10-12'),
      ('C', 3, 'Remo a Una Mano con Mancuerna', 'assets/images/Rutina C usuario2/Remo a una mano con mancuerna.png', 3, '10 por lado'),
      ('C', 4, 'Elevaciones Laterales', 'assets/images/Rutina C usuario2/Elevaciones Laterales (Mancuernas).png', 4, '15'),
      ('C', 5, 'Curl de Bíceps (Barra Z o Mancuerna)', 'assets/images/Rutina C usuario2/Curl de Bíceps (Barra Z o Mancuerna).png', 3, '12'),
      ('D', 1, 'Peso Muerto Rumano', 'assets/images/Rutina D usuario2/Peso Muerto Rumano (Mancuerna).png', 3, '10-12'),
      ('D', 2, 'Zancadas (Lunges)', 'assets/images/Rutina D usuario2/Zancadas (Lunges).png', 3, '10 por pierna'),
      ('D', 3, 'Abductores en Máquina', 'assets/images/Rutina D usuario2/Abductores en máquina.png', 3, '15'),
      ('D', 4, 'Elevación de Piernas Colgado', 'assets/images/Rutina D usuario2/Elevación de piernas colgado.png', 3, 'Fallo'),
      ('D', 5, 'Plancha Abdominal', 'assets/images/Rutina D usuario2/Plancha Abdominal (Plank).png', 3, '45-60s')
  ) AS e(rutina, orden, nombre, imagen_url, series, reps)
    ON r.nombre = e.rutina;
END $$;
