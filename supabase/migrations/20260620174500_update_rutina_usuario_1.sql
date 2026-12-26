/*
  # Actualizacion de rutinas de la cuenta 1

  Migracion historica. Cargaba rutinas iniciales para una cuenta especifica
  cuando las rutinas todavia no se podian crear desde la app.

  Se vacio para no publicar datos personales en el repositorio: ya se
  aplico en la base de datos y las rutinas ahora viven en las tablas
  `rutinas` y `ejercicios` de cada usuario, editables desde la app.
  Se conserva el archivo para mantener la secuencia de migraciones.
*/

SELECT 1;
