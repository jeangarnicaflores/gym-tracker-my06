# GYM-Tracker-my06

Aplicacion movil para seguimiento de rutinas de gimnasio con Expo, React Native
y Supabase.

## Descarga

No se deja un enlace de build publico en el repositorio para no exponer datos
del proyecto. Genera o comparte el build desde Expo/EAS solo por canales
privados.

## Stack

- Frontend: Expo + React Native
- Navegacion: Expo Router
- Backend: Supabase
- Base de datos: PostgreSQL
- Auth: Supabase Auth

## Caracteristicas

- Rutinas por usuario
- Ejercicios con imagenes locales o remotas
- Registro de entrenamientos por fecha
- Registro de series, reps y peso por ejercicio
- Seguimiento semanal
- Historial permanente y append-only por ejercicio
- Coach Myss con contexto del historial completo

## Instalacion

```bash
npm install
npm run dev
```

## Variables de entorno

Copia `.env.example` o `.env.local.example` a `.env.local` y completa los
valores localmente. No subas `.env.local` al repositorio.

```env
EXPO_PUBLIC_SUPABASE_URL=pegar_url_de_supabase
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=pegar_publishable_key
EXPO_PUBLIC_SUPABASE_ANON_KEY=pegar_anon_key
EXPO_PUBLIC_ENABLE_DEV_SIGNUP=false
```

Para Supabase local, los valores esperados son de este estilo:

```env
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_ANON_KEY=pegar_anon_key_local
EXPO_PUBLIC_ENABLE_DEV_SIGNUP=true
```

## Desarrollo local con Supabase

1. Instala y abre Docker Desktop.
2. Levanta Supabase local con `npm run supabase:start`.
3. Copia `.env.local.example` a `.env.local`.
4. Ejecuta `npm run supabase:status`.
5. Copia la `anon key` local que entregue ese comando dentro de `.env.local`.
6. Inicia la app con `npm run dev`.

Notas:

- La CLI de Supabase usa la carpeta `supabase/` del repo.
- `EXPO_PUBLIC_ENABLE_DEV_SIGNUP=true` permite crear usuarios automaticamente en local desde la pantalla de login.
- Aplica las migraciones de `supabase/migrations/` antes de probar cambios de base de datos.
- Si `npm run supabase:start` falla, revisa que Docker Desktop este instalado y abierto.

## Coach Myss (backend)

Coach Myss se ejecuta en la Edge Function autenticada `coach-myss`. La app solo
envia el JWT de la sesion; la clave de Gemini nunca forma parte del bundle de
Expo. La funcion consulta el historial completo mediante RLS, guarda ambos
mensajes en Supabase y llama a Gemini API con `store: false`.

Para desarrollo local:

1. Aplica las migraciones, incluida
   `20260815183000_create_coach_myss.sql`.
2. Copia `supabase/functions/.env.example` como
   `supabase/functions/.env.local` y reemplaza solo el placeholder de
   `GEMINI_API_KEY`.
3. Inicia la funcion:

```bash
npx supabase functions serve coach-myss --env-file supabase/functions/.env.local
```

Para publicar el backend en un proyecto que ya esta vinculado con la CLI de
Supabase, ejecuta en este orden. Usa un archivo local no versionado y no pegues
claves en el codigo, `app.json`, `eas.json` ni variables `EXPO_PUBLIC_*`:

```bash
npx supabase db push
npx supabase secrets set --env-file supabase/functions/.env.local
npx supabase functions deploy coach-myss
```

Antes del primer `db push` en produccion, crea un backup. La migracion nueva
impide perdidas futuras, pero no puede reconstruir filas que una migracion
anterior ya haya eliminado; esas solo se recuperan mediante backup/PITR.

Variables admitidas:

- `GEMINI_API_KEY`: obligatoria y solo de servidor.
- `GEMINI_MODEL`: opcional; por defecto `gemini-3.5-flash-lite`.
- `COACH_MAX_OUTPUT_TOKENS`: opcional; por defecto `600`.
- `COACH_HISTORY_MAX_CHARS`: opcional; por defecto `70000`.
- `COACH_PROVIDER_TIMEOUT_MS`: opcional; por defecto `30000`.
- `COACH_PENDING_LEASE_MS`: opcional; expira respuestas interrumpidas despues
  de `90000` ms para permitir un reintento con un nuevo UUID.
- `COACH_ALLOWED_ORIGINS`: dominios web permitidos, separados por comas.

La funcion acepta `POST` con
`{ message, conversationId?, requestId? }`. El `requestId` UUID permite reintentos
idempotentes. Una respuesta correcta contiene
`{ conversation, userMessage, assistantMessage }`. El gateway mantiene
`verify_jwt = true`, y las tablas no permiten que el cliente escriba mensajes
ni conversaciones: para usuarios autenticados son de solo lectura y todas las
escrituras pasan por la Edge Function, su rate limit e idempotencia.

## Scripts utiles

```bash
npm run dev
npm run typecheck
npm run build:web
npm run lint
npm run supabase:start
npm run supabase:status
npm run supabase:stop
```

## Seguridad

- No subir `.env.local`, keys reales, tokens, passwords ni enlaces privados de builds.
- Usar placeholders en documentacion y ejemplos.
- Mantener las credenciales reales solo en el entorno local, Expo/EAS o Supabase.
- Configurar variables de produccion en Expo/EAS, no dentro de `eas.json`.
- La app no puede actualizar ni borrar rutinas/detalles historicos. La relacion
  con `auth.users` conserva `ON DELETE CASCADE` como excepcion de privacidad;
  si se agrega eliminacion de cuenta, debe existir un flujo administrativo
  explicito y probado de borrado o anonimizacion.
