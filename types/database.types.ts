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
  weight_goal?: 'lose' | 'maintain' | 'gain' | null;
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
  archived_at: string | null;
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
  archived_at: string | null;
  catalog_key: string | null;
  grupo_muscular: string | null;
  tipo_equipo: string | null;
  imagen_detalle_url: string | null;
  descripcion_tecnica: string | null;
  created_at: string;
}

export interface EntrenamientoRealizado {
  id: string;
  user_id: string;
  rutina_id: string;
  fecha: string;
  completado: boolean;
  rutina_nombre: string;
  rutina_descripcion: string;
  client_request_id: string;
  client_request_fingerprint: string;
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
  ejercicio_nombre: string;
  ejercicio_series: number;
  ejercicio_reps: string;
  created_at: string;
}

export interface CoachConversation {
  id: string;
  user_id: string;
  title: string;
  context_summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  last_message_at: string;
}

export type CoachMessageRole = 'user' | 'assistant';
export type CoachMessageStatus = 'pending' | 'completed' | 'failed';

export interface CoachMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: CoachMessageRole;
  content: string;
  status: CoachMessageStatus;
  request_id: string;
  reply_to_message_id: string | null;
  model: string | null;
  provider_response_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  completed_at: string | null;
}

export interface WeightLogRow {
  id: string;
  user_id: string;
  weight_kg: number;
  recorded_at: string;
  note: string | null;
  created_at: string;
}
