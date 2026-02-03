/*
  # Per-user routines and exercises

  - Adds user_id to rutinas
  - Updates RLS policies so each user only sees their routines and exercises
  - Tightens workouts policies to ensure rutina belongs to the user
*/

ALTER TABLE rutinas
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_rutinas_user_orden ON rutinas(user_id, orden);

ALTER TABLE rutinas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read rutinas" ON rutinas;
DROP POLICY IF EXISTS "Users can read own rutinas" ON rutinas;
DROP POLICY IF EXISTS "Users can insert own rutinas" ON rutinas;
DROP POLICY IF EXISTS "Users can update own rutinas" ON rutinas;
DROP POLICY IF EXISTS "Users can delete own rutinas" ON rutinas;

CREATE POLICY "Users can read own rutinas"
  ON rutinas FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own rutinas"
  ON rutinas FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own rutinas"
  ON rutinas FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own rutinas"
  ON rutinas FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

ALTER TABLE ejercicios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read ejercicios" ON ejercicios;
DROP POLICY IF EXISTS "Users can read own ejercicios" ON ejercicios;
DROP POLICY IF EXISTS "Users can insert own ejercicios" ON ejercicios;
DROP POLICY IF EXISTS "Users can update own ejercicios" ON ejercicios;
DROP POLICY IF EXISTS "Users can delete own ejercicios" ON ejercicios;

CREATE POLICY "Users can read own ejercicios"
  ON ejercicios FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM rutinas r
      WHERE r.id = ejercicios.rutina_id
        AND r.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own ejercicios"
  ON ejercicios FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM rutinas r
      WHERE r.id = ejercicios.rutina_id
        AND r.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own ejercicios"
  ON ejercicios FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM rutinas r
      WHERE r.id = ejercicios.rutina_id
        AND r.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM rutinas r
      WHERE r.id = ejercicios.rutina_id
        AND r.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own ejercicios"
  ON ejercicios FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM rutinas r
      WHERE r.id = ejercicios.rutina_id
        AND r.user_id = auth.uid()
    )
  );

ALTER TABLE entrenamientos_realizados ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own entrenamientos" ON entrenamientos_realizados;
DROP POLICY IF EXISTS "Users can insert own entrenamientos" ON entrenamientos_realizados;
DROP POLICY IF EXISTS "Users can update own entrenamientos" ON entrenamientos_realizados;

CREATE POLICY "Users can read own entrenamientos"
  ON entrenamientos_realizados FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own entrenamientos"
  ON entrenamientos_realizados FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM rutinas r
      WHERE r.id = entrenamientos_realizados.rutina_id
        AND r.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own entrenamientos"
  ON entrenamientos_realizados FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM rutinas r
      WHERE r.id = entrenamientos_realizados.rutina_id
        AND r.user_id = auth.uid()
    )
  );
