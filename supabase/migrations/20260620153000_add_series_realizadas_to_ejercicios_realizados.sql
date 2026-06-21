/*
  # Store per-set details for completed exercises

  - Adds `series_realizadas` as a JSON array on `ejercicios_realizados`
  - Keeps `peso_kg` as a summary field for quick stats and compatibility
*/

ALTER TABLE ejercicios_realizados
  ADD COLUMN IF NOT EXISTS series_realizadas jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE ejercicios_realizados
  DROP CONSTRAINT IF EXISTS ejercicios_realizados_series_realizadas_is_array;

ALTER TABLE ejercicios_realizados
  ADD CONSTRAINT ejercicios_realizados_series_realizadas_is_array
  CHECK (jsonb_typeof(series_realizadas) = 'array');
