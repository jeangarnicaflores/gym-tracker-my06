# GYM-Tracker-my06

Aplicacion movil de seguimiento de rutinas de gimnasio con Expo y Supabase.

## Descarga
https://expo.dev/accounts/mayisus6/projects/bolt-expo-nativewind/builds/3f1ecb4b-d823-4cd7-8420-67f1aaae298a

## Stack
- Frontend: Expo + React Native
- Backend: Supabase
- Base de datos: PostgreSQL
- Auth: Supabase Auth

## Caracteristicas
- Rutinas por usuario
- Ejercicios con imagenes
- Registro de entrenamientos
- Seguimiento semanal
- Historial por ejercicio
- Registro de series, reps y peso

## Instalacion
```bash
npm install
npm run dev
```

## Desarrollo local con Supabase
1. Instala y abre Docker Desktop.
2. Levanta Supabase local con `npm run supabase:start`.
3. Copia `.env.local.example` a `.env.local`.
4. Ejecuta `npm run supabase:status`.
5. Copia la `anon key` que entregue ese comando dentro de `.env.local`.
6. Inicia la app con `npm run dev`.

Variables locales esperadas:
```env
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_ANON_KEY=pegar_anon_key_aqui
EXPO_PUBLIC_ENABLE_DEV_SIGNUP=true
```

Notas:
- La CLI de Supabase usa la carpeta `supabase/` del repo.
- `EXPO_PUBLIC_ENABLE_DEV_SIGNUP=true` permite crear usuarios automaticamente en local desde la pantalla de login.
- Si `npm run supabase:start` falla, revisa que Docker Desktop este instalado y abierto.

## Scripts utiles
```bash
npm run dev
npm run supabase:start
npm run supabase:status
npm run supabase:stop
```
