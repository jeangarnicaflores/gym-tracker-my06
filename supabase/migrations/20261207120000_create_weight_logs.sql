/*
  # Control de peso quincenal

  1. `profiles.weight_goal`: objetivo del usuario ('lose' | 'maintain' | 'gain').
  2. `weight_logs`: un registro por pesaje (peso, fecha y nota opcional).
     - Peso entre 20 y 350 kg, con un decimal.
     - Cada usuario solo puede ver, crear y borrar sus propios pesajes.
  3. Trigger que mantiene `profiles.peso_kg` igual al pesaje mas reciente,
     para que "Mi cuenta" y el resto de la app usen siempre el peso actual.
*/

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS weight_goal text;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_weight_goal_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_weight_goal_check
  CHECK (weight_goal IS NULL OR weight_goal IN ('lose', 'maintain', 'gain'));

CREATE TABLE IF NOT EXISTS public.weight_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid()
    REFERENCES auth.users(id) ON DELETE CASCADE,
  weight_kg numeric(5, 1) NOT NULL,
  recorded_at date NOT NULL DEFAULT current_date,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT weight_logs_weight_kg_range CHECK (weight_kg > 20 AND weight_kg < 350),
  CONSTRAINT weight_logs_note_length CHECK (note IS NULL OR char_length(note) <= 60),
  -- Margen de un dia por diferencias de zona horaria entre el telefono y el servidor.
  CONSTRAINT weight_logs_not_in_future CHECK (recorded_at <= current_date + 1)
);

CREATE INDEX IF NOT EXISTS idx_weight_logs_user_recorded
  ON public.weight_logs (user_id, recorded_at DESC, created_at DESC);

ALTER TABLE public.weight_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own weight logs" ON public.weight_logs;
DROP POLICY IF EXISTS "Users can insert own weight logs" ON public.weight_logs;
DROP POLICY IF EXISTS "Users can delete own weight logs" ON public.weight_logs;

CREATE POLICY "Users can read own weight logs"
  ON public.weight_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own weight logs"
  ON public.weight_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own weight logs"
  ON public.weight_logs FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.sync_profile_weight_from_logs()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_user uuid := COALESCE(NEW.user_id, OLD.user_id);
  latest_weight numeric;
BEGIN
  SELECT weight_kg
  INTO latest_weight
  FROM public.weight_logs
  WHERE user_id = target_user
  ORDER BY recorded_at DESC, created_at DESC
  LIMIT 1;

  -- Si se borraron todos los pesajes se conserva el ultimo peso conocido.
  IF latest_weight IS NOT NULL THEN
    UPDATE public.profiles
    SET peso_kg = latest_weight
    WHERE user_id = target_user;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS weight_logs_sync_profile ON public.weight_logs;

CREATE TRIGGER weight_logs_sync_profile
  AFTER INSERT OR DELETE ON public.weight_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_weight_from_logs();
