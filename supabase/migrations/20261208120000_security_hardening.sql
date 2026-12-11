/*
  # Endurecimiento de seguridad

  1. Limite de consultas en `check_signup_availability`.
     Sin limite, cualquiera podia preguntar miles de veces "este RUT o correo
     usa la app?". Ahora se permiten 20 consultas por hora por direccion IP;
     despues la funcion responde `rateLimited: true` sin revelar nada.

  2. Datos de identidad del perfil protegidos.
     Un usuario ya no puede cambiar desde la API:
       - su `user_id`,
       - su RUT una vez guardado,
       - su correo, salvo para igualarlo al correo real de su cuenta.
     Los cambios hechos desde el SQL Editor o con la service role
     (sin usuario en la sesion) siguen permitidos para soporte.
*/

-- 1. Limite de consultas del registro ---------------------------------------

CREATE TABLE IF NOT EXISTS public.signup_check_attempts (
  client_key text NOT NULL,
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  PRIMARY KEY (client_key, window_start)
);

ALTER TABLE public.signup_check_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.signup_check_attempts FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.signup_check_attempts TO service_role;

CREATE OR REPLACE FUNCTION public.check_signup_availability(
  p_email text DEFAULT NULL,
  p_rut text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  max_attempts constant integer := 20;
  headers jsonb := COALESCE(
    NULLIF(current_setting('request.headers', true), '')::jsonb,
    '{}'::jsonb
  );
  client_key text := COALESCE(
    NULLIF(trim(headers ->> 'cf-connecting-ip'), ''),
    NULLIF(trim(split_part(headers ->> 'x-forwarded-for', ',', 1)), ''),
    NULLIF(trim(headers ->> 'x-real-ip'), ''),
    'unknown'
  );
  current_window timestamptz := date_trunc('hour', now());
  used_attempts integer;
  normalized_email text := NULLIF(lower(trim(coalesce(p_email, ''))), '');
  normalized_rut text := public.normalize_rut(p_rut);
  email_taken boolean := false;
  rut_taken boolean := false;
BEGIN
  INSERT INTO public.signup_check_attempts AS a (client_key, window_start, attempts)
  VALUES (client_key, current_window, 1)
  ON CONFLICT (client_key, window_start)
  DO UPDATE SET attempts = a.attempts + 1
  RETURNING a.attempts INTO used_attempts;

  -- Limpieza oportunista de ventanas antiguas.
  IF random() < 0.05 THEN
    DELETE FROM public.signup_check_attempts
    WHERE window_start < now() - interval '1 day';
  END IF;

  IF used_attempts > max_attempts THEN
    RETURN jsonb_build_object(
      'emailTaken', false,
      'rutTaken', false,
      'rateLimited', true
    );
  END IF;

  IF normalized_email IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM auth.users WHERE lower(email) = normalized_email
    ) OR EXISTS (
      SELECT 1 FROM public.profiles WHERE lower(email) = normalized_email
    )
    INTO email_taken;
  END IF;

  IF normalized_rut IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE public.normalize_rut(rut) = normalized_rut
    ) OR EXISTS (
      SELECT 1 FROM auth.users
      WHERE public.normalize_rut(raw_user_meta_data ->> 'rut') = normalized_rut
    )
    INTO rut_taken;
  END IF;

  RETURN jsonb_build_object(
    'emailTaken', email_taken,
    'rutTaken', rut_taken,
    'rateLimited', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_signup_availability(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_signup_availability(text, text)
  TO anon, authenticated;

-- 2. Identidad del perfil protegida ------------------------------------------

CREATE OR REPLACE FUNCTION public.protect_profile_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  account_email text;
BEGIN
  -- Sin usuario en la sesion: SQL Editor, service role o funciones internas.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'No se puede cambiar el dueño del perfil.'
      USING ERRCODE = '42501';
  END IF;

  IF NULLIF(trim(coalesce(OLD.rut, '')), '') IS NOT NULL
     AND public.normalize_rut(NEW.rut) IS DISTINCT FROM public.normalize_rut(OLD.rut) THEN
    RAISE EXCEPTION 'El RUT no se puede modificar.'
      USING ERRCODE = '42501';
  END IF;

  IF lower(NEW.email) IS DISTINCT FROM lower(OLD.email) THEN
    SELECT email INTO account_email FROM auth.users WHERE id = OLD.user_id;
    IF account_email IS NULL OR lower(NEW.email) <> lower(account_email) THEN
      RAISE EXCEPTION 'El correo del perfil no se puede modificar.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_profile_identity() FROM PUBLIC;

DROP TRIGGER IF EXISTS profiles_protect_identity ON public.profiles;

CREATE TRIGGER profiles_protect_identity
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_identity();
