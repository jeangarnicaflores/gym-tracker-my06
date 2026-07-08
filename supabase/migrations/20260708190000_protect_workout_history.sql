/*
  # Protect workout history

  - Allows users to delete their own workouts so same-day replacements can be
    cleaned up by the app.
  - Removes duplicate workouts for the same user/routine/date, keeping the row
    with the most saved exercise details and then the newest row.
  - Enforces one workout per user/routine/date.
  - Prevents exercise cleanup from cascading into saved workout history.
*/

DROP POLICY IF EXISTS "Users can delete own entrenamientos" ON entrenamientos_realizados;

CREATE POLICY "Users can delete own entrenamientos"
  ON entrenamientos_realizados FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

WITH detail_counts AS (
  SELECT
    entrenamiento_id,
    count(*) AS detail_count
  FROM ejercicios_realizados
  GROUP BY entrenamiento_id
),
ranked_workouts AS (
  SELECT
    er.id,
    row_number() OVER (
      PARTITION BY er.user_id, er.rutina_id, er.fecha
      ORDER BY
        coalesce(dc.detail_count, 0) DESC,
        er.created_at DESC,
        er.id DESC
    ) AS duplicate_rank
  FROM entrenamientos_realizados er
  LEFT JOIN detail_counts dc
    ON dc.entrenamiento_id = er.id
)
DELETE FROM entrenamientos_realizados er
USING ranked_workouts rw
WHERE er.id = rw.id
  AND rw.duplicate_rank > 1;

CREATE UNIQUE INDEX IF NOT EXISTS entrenamientos_realizados_user_rutina_fecha_key
  ON entrenamientos_realizados(user_id, rutina_id, fecha);

ALTER TABLE ejercicios_realizados
  DROP CONSTRAINT IF EXISTS ejercicios_realizados_ejercicio_id_fkey;

ALTER TABLE ejercicios_realizados
  ADD CONSTRAINT ejercicios_realizados_ejercicio_id_fkey
  FOREIGN KEY (ejercicio_id)
  REFERENCES ejercicios(id)
  ON DELETE RESTRICT;
