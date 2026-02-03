/*
  # Unique rutinas per user

  - Removes global unique constraints on rutinas nombre/orden
  - Adds unique indexes per user
*/

ALTER TABLE rutinas DROP CONSTRAINT IF EXISTS rutinas_nombre_key;
ALTER TABLE rutinas DROP CONSTRAINT IF EXISTS rutinas_orden_key;

CREATE UNIQUE INDEX IF NOT EXISTS rutinas_user_nombre_key
  ON rutinas(user_id, nombre);

CREATE UNIQUE INDEX IF NOT EXISTS rutinas_user_orden_key
  ON rutinas(user_id, orden);
