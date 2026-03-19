/*
  # Track exercise weights per workout

  - Adds `ejercicios_realizados` to store each exercise completed inside a workout
  - Stores `peso_kg` so users can compare progress by date
  - Protects rows with RLS based on workout ownership
*/

CREATE TABLE IF NOT EXISTS ejercicios_realizados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entrenamiento_id uuid REFERENCES entrenamientos_realizados(id) ON DELETE CASCADE NOT NULL,
  ejercicio_id uuid REFERENCES ejercicios(id) ON DELETE CASCADE NOT NULL,
  peso_kg numeric(6,2),
  created_at timestamptz DEFAULT now(),
  CONSTRAINT ejercicios_realizados_entrenamiento_ejercicio_key UNIQUE (entrenamiento_id, ejercicio_id),
  CONSTRAINT ejercicios_realizados_peso_kg_check CHECK (peso_kg IS NULL OR peso_kg >= 0)
);

CREATE INDEX IF NOT EXISTS idx_ejercicios_realizados_entrenamiento
  ON ejercicios_realizados(entrenamiento_id);

CREATE INDEX IF NOT EXISTS idx_ejercicios_realizados_ejercicio
  ON ejercicios_realizados(ejercicio_id);

ALTER TABLE ejercicios_realizados ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own ejercicios realizados" ON ejercicios_realizados;
DROP POLICY IF EXISTS "Users can insert own ejercicios realizados" ON ejercicios_realizados;
DROP POLICY IF EXISTS "Users can update own ejercicios realizados" ON ejercicios_realizados;
DROP POLICY IF EXISTS "Users can delete own ejercicios realizados" ON ejercicios_realizados;

CREATE POLICY "Users can read own ejercicios realizados"
  ON ejercicios_realizados FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM entrenamientos_realizados er
      WHERE er.id = ejercicios_realizados.entrenamiento_id
        AND er.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own ejercicios realizados"
  ON ejercicios_realizados FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM entrenamientos_realizados er
      WHERE er.id = ejercicios_realizados.entrenamiento_id
        AND er.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own ejercicios realizados"
  ON ejercicios_realizados FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM entrenamientos_realizados er
      WHERE er.id = ejercicios_realizados.entrenamiento_id
        AND er.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM entrenamientos_realizados er
      WHERE er.id = ejercicios_realizados.entrenamiento_id
        AND er.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own ejercicios realizados"
  ON ejercicios_realizados FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM entrenamientos_realizados er
      WHERE er.id = ejercicios_realizados.entrenamiento_id
        AND er.user_id = auth.uid()
    )
  );
