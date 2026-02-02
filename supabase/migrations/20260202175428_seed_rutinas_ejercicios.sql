/*
  # Seed Gym Routines and Exercises

  ## Summary
  This migration seeds the database with initial workout routines and exercises.

  ## New Data
  
  ### Rutinas (3 routines)
  - Rutina A: Upper body focus
  - Rutina B: Lower body focus
  - Rutina C: Full body workout
  
  ### Ejercicios (6-7 exercises per routine)
  Each exercise includes:
  - Name
  - Image URL from Pexels
  - Sets and reps
  - Order in routine
  
  ## Notes
  - Uses high-quality stock photos from Pexels for exercise demonstrations
  - Exercises are ordered logically within each routine
  - Reps are specified as ranges (e.g., "8-12") for flexibility
*/

-- Insert Rutinas
INSERT INTO rutinas (nombre, descripcion, orden) VALUES
  ('A', 'Entrenamiento de tren superior', 1),
  ('B', 'Entrenamiento de tren inferior', 2),
  ('C', 'Entrenamiento de cuerpo completo', 3)
ON CONFLICT (nombre) DO NOTHING;

-- Insert Ejercicios for Rutina A (Upper Body)
INSERT INTO ejercicios (rutina_id, nombre, imagen_url, series, reps, orden)
SELECT 
  r.id,
  e.nombre,
  e.imagen_url,
  e.series,
  e.reps,
  e.orden
FROM rutinas r
CROSS JOIN (
  VALUES
    ('Press de Banca', 'https://images.pexels.com/photos/3837757/pexels-photo-3837757.jpeg', 4, '8-12', 1),
    ('Remo con Barra', 'https://images.pexels.com/photos/1552106/pexels-photo-1552106.jpeg', 4, '8-12', 2),
    ('Press Militar', 'https://images.pexels.com/photos/1431282/pexels-photo-1431282.jpeg', 3, '10-12', 3),
    ('Curl de Bíceps', 'https://images.pexels.com/photos/3490348/pexels-photo-3490348.jpeg', 3, '12-15', 4),
    ('Extensión de Tríceps', 'https://images.pexels.com/photos/4162449/pexels-photo-4162449.jpeg', 3, '12-15', 5),
    ('Elevaciones Laterales', 'https://images.pexels.com/photos/3757376/pexels-photo-3757376.jpeg', 3, '12-15', 6),
    ('Encogimientos', 'https://images.pexels.com/photos/4162487/pexels-photo-4162487.jpeg', 3, '15-20', 7)
) AS e(nombre, imagen_url, series, reps, orden)
WHERE r.nombre = 'A'
ON CONFLICT DO NOTHING;

-- Insert Ejercicios for Rutina B (Lower Body)
INSERT INTO ejercicios (rutina_id, nombre, imagen_url, series, reps, orden)
SELECT 
  r.id,
  e.nombre,
  e.imagen_url,
  e.series,
  e.reps,
  e.orden
FROM rutinas r
CROSS JOIN (
  VALUES
    ('Sentadillas', 'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg', 4, '8-12', 1),
    ('Peso Muerto', 'https://images.pexels.com/photos/3490383/pexels-photo-3490383.jpeg', 4, '6-10', 2),
    ('Prensa de Piernas', 'https://images.pexels.com/photos/4164761/pexels-photo-4164761.jpeg', 3, '10-15', 3),
    ('Curl Femoral', 'https://images.pexels.com/photos/4162451/pexels-photo-4162451.jpeg', 3, '12-15', 4),
    ('Extensión de Cuádriceps', 'https://images.pexels.com/photos/4162485/pexels-photo-4162485.jpeg', 3, '12-15', 5),
    ('Elevación de Pantorrillas', 'https://images.pexels.com/photos/4162452/pexels-photo-4162452.jpeg', 4, '15-20', 6)
) AS e(nombre, imagen_url, series, reps, orden)
WHERE r.nombre = 'B'
ON CONFLICT DO NOTHING;

-- Insert Ejercicios for Rutina C (Full Body)
INSERT INTO ejercicios (rutina_id, nombre, imagen_url, series, reps, orden)
SELECT 
  r.id,
  e.nombre,
  e.imagen_url,
  e.series,
  e.reps,
  e.orden
FROM rutinas r
CROSS JOIN (
  VALUES
    ('Sentadilla con Barra', 'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg', 3, '10-12', 1),
    ('Press de Banca Inclinado', 'https://images.pexels.com/photos/3837757/pexels-photo-3837757.jpeg', 3, '10-12', 2),
    ('Dominadas', 'https://images.pexels.com/photos/1552249/pexels-photo-1552249.jpeg', 3, '8-12', 3),
    ('Peso Muerto Rumano', 'https://images.pexels.com/photos/3490383/pexels-photo-3490383.jpeg', 3, '10-12', 4),
    ('Press Arnold', 'https://images.pexels.com/photos/1431282/pexels-photo-1431282.jpeg', 3, '10-12', 5),
    ('Fondos en Paralelas', 'https://images.pexels.com/photos/4162449/pexels-photo-4162449.jpeg', 3, '10-15', 6),
    ('Plancha', 'https://images.pexels.com/photos/4162487/pexels-photo-4162487.jpeg', 3, '30-60s', 7)
) AS e(nombre, imagen_url, series, reps, orden)
WHERE r.nombre = 'C'
ON CONFLICT DO NOTHING;