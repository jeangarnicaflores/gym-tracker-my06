/*
  # Imagenes de rutinas en una carpeta comun

  Las fotos de los ejercicios se movieron de carpetas por cuenta
  ("assets/images/Rutina A <cuenta>/...") a "assets/images/rutinas/...".
  Esta migracion actualiza las rutas guardadas en `ejercicios`.

  La app ya encuentra las imagenes por el nombre del archivo aunque la ruta
  sea la antigua, asi que esto solo deja los datos ordenados. Se puede
  ejecutar mas de una vez sin efectos adicionales.
*/

UPDATE public.ejercicios
SET
  imagen_url = regexp_replace(
    imagen_url,
    '^assets/images/Rutina [A-Z] [0-9]+/',
    'assets/images/rutinas/'
  ),
  imagen_detalle_url = regexp_replace(
    imagen_detalle_url,
    '^assets/images/Rutina [A-Z] [0-9]+/',
    'assets/images/rutinas/'
  )
WHERE imagen_url ~ '^assets/images/Rutina [A-Z] [0-9]+/'
   OR imagen_detalle_url ~ '^assets/images/Rutina [A-Z] [0-9]+/';
