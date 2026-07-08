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
- Historial por ejercicio
- Proteccion contra duplicados del mismo dia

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
