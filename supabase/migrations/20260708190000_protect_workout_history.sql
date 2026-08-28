/*
  # Protect workout references (legacy migration)

  This migration used to delete same-day duplicates and grant DELETE to the
  client. Historical sessions are now append-only, so the destructive steps
  are intentionally absent. The later 20260815180000 migration installs the
  transactional writer and the complete permission/FK hardening.
*/

DROP POLICY IF EXISTS "Users can delete own entrenamientos" ON entrenamientos_realizados;

DROP INDEX IF EXISTS entrenamientos_realizados_user_rutina_fecha_key;

ALTER TABLE ejercicios_realizados
  DROP CONSTRAINT IF EXISTS ejercicios_realizados_ejercicio_id_fkey;

ALTER TABLE ejercicios_realizados
  ADD CONSTRAINT ejercicios_realizados_ejercicio_id_fkey
  FOREIGN KEY (ejercicio_id)
  REFERENCES ejercicios(id)
  ON DELETE RESTRICT;
