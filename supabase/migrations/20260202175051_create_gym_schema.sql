/*
  # Gym App Schema Creation

  ## New Tables
  
  ### `profiles`
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users)
  - `email` (text)
  - `created_at` (timestamptz)
  
  ### `rutinas`
  - `id` (uuid, primary key)
  - `nombre` (text) - A, B, or C
  - `descripcion` (text)
  - `orden` (integer) - 1, 2, or 3
  - `created_at` (timestamptz)
  
  ### `ejercicios`
  - `id` (uuid, primary key)
  - `rutina_id` (uuid, references rutinas)
  - `nombre` (text) - Exercise name
  - `imagen_url` (text) - Image URL from Pexels
  - `series` (integer) - Number of sets
  - `reps` (text) - Number of repetitions (can be range like "8-12")
  - `orden` (integer) - Order in routine
  - `created_at` (timestamptz)
  
  ### `entrenamientos_realizados`
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users)
  - `rutina_id` (uuid, references rutinas)
  - `fecha` (date) - Workout date
  - `completado` (boolean) - Completion status
  - `created_at` (timestamptz)

  ## Security
  
  All tables have RLS enabled with policies for authenticated users to:
  - Profiles: Users can read/update their own profile
  - Rutinas: All authenticated users can read
  - Ejercicios: All authenticated users can read
  - Entrenamientos_realizados: Users can read/insert/update their own workouts
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  email text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create rutinas table
CREATE TABLE IF NOT EXISTS rutinas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL UNIQUE,
  descripcion text DEFAULT '',
  orden integer NOT NULL UNIQUE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE rutinas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read rutinas"
  ON rutinas FOR SELECT
  TO authenticated
  USING (true);

-- Create ejercicios table
CREATE TABLE IF NOT EXISTS ejercicios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rutina_id uuid REFERENCES rutinas(id) ON DELETE CASCADE NOT NULL,
  nombre text NOT NULL,
  imagen_url text DEFAULT '',
  series integer DEFAULT 3,
  reps text DEFAULT '10-12',
  orden integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ejercicios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read ejercicios"
  ON ejercicios FOR SELECT
  TO authenticated
  USING (true);

-- Create entrenamientos_realizados table
CREATE TABLE IF NOT EXISTS entrenamientos_realizados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  rutina_id uuid REFERENCES rutinas(id) ON DELETE CASCADE NOT NULL,
  fecha date DEFAULT CURRENT_DATE NOT NULL,
  completado boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE entrenamientos_realizados ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own entrenamientos"
  ON entrenamientos_realizados FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own entrenamientos"
  ON entrenamientos_realizados FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own entrenamientos"
  ON entrenamientos_realizados FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_entrenamientos_user_fecha ON entrenamientos_realizados(user_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_ejercicios_rutina ON ejercicios(rutina_id, orden);