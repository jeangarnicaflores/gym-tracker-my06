/*
  # Validaciones de registro: correo y RUT unicos

  1. `public.normalize_rut(text)`: deja el RUT solo con digitos y k minuscula
     (12.345.678-K -> 12345678k), igual que la app.
  2. Indice unico sobre el RUT normalizado de `profiles`, para que nunca existan
     dos perfiles con el mismo RUT aunque se guarde con otro formato.
     Si ya hay RUT duplicados, no se crea el indice y se avisa con un NOTICE:
     hay que resolver los duplicados y volver a ejecutar este bloque.
  3. `public.check_signup_availability(email, rut)`: usada por la pantalla de
     registro antes de crear la cuenta. Solo responde si cada valor esta
     ocupado (true/false); no devuelve ningun dato del usuario.
*/

CREATE OR REPLACE FUNCTION public.normalize_rut(p_rut text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT NULLIF(lower(regexp_replace(coalesce(p_rut, ''), '[^0-9kK]', '', 'g')), '');
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT public.normalize_rut(rut)
    FROM public.profiles
    WHERE public.normalize_rut(rut) IS NOT NULL
    GROUP BY public.normalize_rut(rut)
    HAVING count(*) > 1
  ) THEN
    RAISE NOTICE 'profiles tiene RUT duplicados: no se creo profiles_rut_normalized_key. Resuelve los duplicados y vuelve a crear el indice.';
  ELSE
    CREATE UNIQUE INDEX IF NOT EXISTS profiles_rut_normalized_key
      ON public.profiles (public.normalize_rut(rut))
      WHERE public.normalize_rut(rut) IS NOT NULL;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.check_signup_availability(
  p_email text DEFAULT NULL,
  p_rut text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  normalized_email text := NULLIF(lower(trim(coalesce(p_email, ''))), '');
  normalized_rut text := public.normalize_rut(p_rut);
  email_taken boolean := false;
  rut_taken boolean := false;
BEGIN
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
      -- Cuentas creadas que aun no confirman el correo: su RUT vive en
      -- user_metadata hasta el primer inicio de sesion.
      SELECT 1 FROM auth.users
      WHERE public.normalize_rut(raw_user_meta_data ->> 'rut') = normalized_rut
    )
    INTO rut_taken;
  END IF;

  RETURN jsonb_build_object('emailTaken', email_taken, 'rutTaken', rut_taken);
END;
$$;

REVOKE ALL ON FUNCTION public.check_signup_availability(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_signup_availability(text, text)
  TO anon, authenticated;
