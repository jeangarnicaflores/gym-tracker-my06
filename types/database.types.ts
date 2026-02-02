export interface Profile {
  id: string;
  user_id: string;
  email: string;
  created_at: string;
}

export interface Rutina {
  id: string;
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
