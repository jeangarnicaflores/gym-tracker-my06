export interface Profile {
  id: string;
  user_id: string;
  email: string;
  rut: string | null;
  nombre: string | null;
  edad: number | null;
  sexo: string | null;
  peso_kg: number | null;
  altura_cm: number | null;
  created_at: string;
}

export interface Usuario {
  id: string;
  rut: string;
  password_hash: string;
  email: string | null;
  nombre: string | null;
  edad: number | null;
  sexo: string | null;
  peso_kg: number | null;
  altura_cm: number | null;
  created_at: string;
}

export interface Rutina {
  id: string;
  user_id: string;
  nombre: string;
  descripcion: string;
  orden: number;
  created_at: string;
}

export interface Ejercicio {
  id: string;
  rutina_id: string;
  nombre: string;
  imagen_url: string;
  series: number;
  reps: string;
  orden: number;
  created_at: string;
}

export interface EntrenamientoRealizado {
  id: string;
  user_id: string;
  rutina_id: string;
  fecha: string;
  completado: boolean;
  created_at: string;
}

export interface SerieRealizada {
  serie: number;
  reps: string | null;
  peso_kg: number | null;
}

export interface EjercicioRealizado {
  id: string;
  entrenamiento_id: string;
  ejercicio_id: string;
  peso_kg: number | null;
  series_realizadas: SerieRealizada[] | null;
  created_at: string;
}
