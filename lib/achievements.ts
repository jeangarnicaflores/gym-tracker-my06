import type { ImageSourcePropType } from 'react-native';
import {
  EXERCISES_BY_ID,
  findCatalogExerciseByName,
  normalizeExerciseName,
  type ExerciseGroupId,
} from '@/lib/exerciseCatalog';
import { getSeriesFromRecord } from '@/lib/workoutTracking';
import type { SerieRealizada } from '@/types/database.types';

export type MedalTierId = 'bronce' | 'plata' | 'oro' | 'platino' | 'diamante';

export type MedalTier = {
  id: MedalTierId;
  label: string;
  /** Que significa el nivel segun Strength Level. */
  description: string;
};

// Niveles de Strength Level (Beginner -> Elite). El porcentaje indica a cuantos
// levantadores de la comunidad supera quien alcanza ese nivel.
export const MEDAL_TIERS: readonly MedalTier[] = [
  { id: 'bronce', label: 'Bronce', description: 'Principiante: más fuerte que el 5% de quienes entrenan.' },
  { id: 'plata', label: 'Plata', description: 'Novato: más fuerte que el 20%. ~6 meses de entrenamiento constante.' },
  { id: 'oro', label: 'Oro', description: 'Intermedio: más fuerte que el 50%. ~2 años de entrenamiento.' },
  { id: 'platino', label: 'Platino', description: 'Avanzado: más fuerte que el 80%. Más de 5 años de progreso.' },
  { id: 'diamante', label: 'Diamante', description: 'Élite: más fuerte que el 95% de quienes entrenan.' },
];

export type StandardsSex = 'hombre' | 'mujer';

type Thresholds = readonly [number, number, number, number, number];

export type ExerciseAchievement = {
  /** Id del ejercicio en EXERCISE_CATALOG. */
  exerciseId: string;
  /** Nombre corto que se muestra en la coleccion. */
  name: string;
  groupId: ExerciseGroupId;
  /** 1RM (kg) necesario para cada nivel, en el orden de MEDAL_TIERS. */
  thresholdsKg: Record<StandardsSex, Thresholds>;
};

/*
  Estandares de fuerza de Strength Level (strengthlevel.com/strength-standards,
  tabla "Entire Community", consultada en diciembre de 2026). Son 1RM en kg
  para un levantador de peso promedio. Ejercicio de referencia en el sitio:

  press-pecho-maquina -> chest-press            jalon-pecho -> lat-pulldown
  pec-fly -> machine-chest-fly                  remo-maquina-palanca -> machine-row
  press-hombros-maquina -> machine-shoulder-press  face-pull -> face-pull
  press-superior-barra -> incline-bench-press   curl-biceps-maquina -> machine-bicep-curl
  triceps-polea -> tricep-pushdown              curl-martillo-polea -> cable-hammer-curl
  prensa-piernas -> sled-leg-press              curl-femoral-sentado -> seated-leg-curl
  extension-cuadriceps -> leg-extension         elevacion-talones-sentado -> seated-calf-raise
  abductores-maquina -> hip-abduction
*/
export const EXERCISE_ACHIEVEMENTS: readonly ExerciseAchievement[] = [
  { exerciseId: 'press-pecho-maquina', name: 'Press de pecho en máquina', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [34, 56, 86, 121, 161], mujer: [11, 22, 37, 57, 79] } },
  { exerciseId: 'pec-fly', name: 'Pec Fly (Mariposa)', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [37, 58, 85, 118, 154], mujer: [13, 24, 40, 59, 80] } },
  { exerciseId: 'press-hombros-maquina', name: 'Press de hombros en máquina', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [25, 45, 73, 108, 148], mujer: [8, 18, 31, 49, 70] } },
  { exerciseId: 'press-superior-barra', name: 'Press superior con barra', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [43, 63, 86, 114, 144], mujer: [15, 27, 43, 63, 85] } },
  { exerciseId: 'triceps-polea', name: 'Tríceps en polea', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [19, 34, 54, 79, 107], mujer: [9, 18, 30, 45, 62] } },
  { exerciseId: 'jalon-pecho', name: 'Jalón al pecho', groupId: 'back-biceps', thresholdsKg: { hombre: [42, 60, 82, 107, 134], mujer: [23, 34, 47, 63, 80] } },
  { exerciseId: 'remo-maquina-palanca', name: 'Remo en máquina con palanca', groupId: 'back-biceps', thresholdsKg: { hombre: [41, 67, 100, 141, 186], mujer: [21, 35, 53, 75, 100] } },
  { exerciseId: 'face-pull', name: 'Face Pull', groupId: 'back-biceps', thresholdsKg: { hombre: [14, 27, 45, 68, 95], mujer: [11, 20, 33, 49, 68] } },
  { exerciseId: 'curl-biceps-maquina', name: 'Curl de bíceps en máquina', groupId: 'back-biceps', thresholdsKg: { hombre: [22, 37, 55, 78, 103], mujer: [9, 17, 27, 40, 55] } },
  { exerciseId: 'curl-martillo-polea', name: 'Curl martillo en polea', groupId: 'back-biceps', thresholdsKg: { hombre: [14, 25, 41, 61, 84], mujer: [9, 16, 26, 38, 51] } },
  { exerciseId: 'prensa-piernas', name: 'Prensa de piernas', groupId: 'legs', thresholdsKg: { hombre: [96, 153, 227, 316, 414], mujer: [52, 94, 151, 222, 302] } },
  { exerciseId: 'extension-cuadriceps', name: 'Extensión de cuádriceps', groupId: 'legs', thresholdsKg: { hombre: [43, 68, 99, 137, 179], mujer: [23, 39, 61, 88, 119] } },
  { exerciseId: 'curl-femoral-sentado', name: 'Curl femoral sentado', groupId: 'legs', thresholdsKg: { hombre: [35, 55, 80, 110, 143], mujer: [20, 32, 49, 69, 92] } },
  { exerciseId: 'elevacion-talones-sentado', name: 'Elevación de talones sentado', groupId: 'legs', thresholdsKg: { hombre: [28, 54, 91, 137, 190], mujer: [15, 35, 66, 106, 154] } },
  { exerciseId: 'abductores-maquina', name: 'Abductores en máquina', groupId: 'legs', thresholdsKg: { hombre: [34, 59, 92, 132, 178], mujer: [27, 46, 71, 102, 136] } },
];

export const TOTAL_MEDALS = EXERCISE_ACHIEVEMENTS.length * MEDAL_TIERS.length;

/** Tabla a usar segun el sexo del perfil; sin dato se usa la de hombres. */
export const getStandardsSex = (sexo?: string | null): StandardsSex =>
  sexo?.trim().toLowerCase() === 'mujer' ? 'mujer' : 'hombre';

/**
 * Imagenes propias de cada medalla. Mientras una no este aqui se dibuja la
 * medalla vectorial del nivel. Para usar un diseño propio, agrega un PNG con
 * fondo transparente (cuadrado, ~256x256) en assets/badges/ y registralo:
 *
 *   'press-pecho-maquina:oro': require('@/assets/badges/press-pecho-maquina-oro.png'),
 */
export const MEDAL_IMAGES: Partial<Record<`${string}:${MedalTierId}`, ImageSourcePropType>> = {};

export const getMedalImage = (exerciseId: string, tierId: MedalTierId) =>
  MEDAL_IMAGES[`${exerciseId}:${tierId}`];

/*
  1RM estimado con la formula de Epley: peso x (1 + reps / 30).
  Sobre 12 repeticiones la formula sobreestima, asi que se limita a 12
  (estimacion conservadora). Una serie sin repeticiones cuenta como 1RM.
*/
const MAX_REPS_FOR_ESTIMATE = 12;

export const parseReps = (reps: string | null | undefined) => {
  const match = reps?.match(/\d+/);
  const value = match ? Number(match[0]) : NaN;
  return Number.isFinite(value) && value > 0 ? value : null;
};

export const estimateOneRepMax = (pesoKg: number, reps: number | null) => {
  if (reps === null || reps <= 1) return pesoKg;
  const cappedReps = Math.min(reps, MAX_REPS_FOR_ESTIMATE);
  return Math.round(pesoKg * (1 + cappedReps / 30) * 10) / 10;
};

/** Peso aproximado para lograr cierto 1RM haciendo `reps` repeticiones. */
export const weightForOneRepMax = (oneRepMax: number, reps: number) =>
  Math.round(oneRepMax / (1 + Math.min(reps, MAX_REPS_FOR_ESTIMATE) / 30));

export type BestSet = {
  pesoKg: number;
  reps: number | null;
  oneRepMax: number;
};

const getBestSet = (
  pesoResumen: number | null,
  series: SerieRealizada[] | null
): BestSet | null => {
  let best: BestSet | null = null;

  for (const set of getSeriesFromRecord(series)) {
    if (set.peso_kg === null || set.peso_kg <= 0) continue;
    const reps = parseReps(set.reps);
    const oneRepMax = estimateOneRepMax(set.peso_kg, reps);
    if (!best || oneRepMax > best.oneRepMax) {
      best = { pesoKg: set.peso_kg, reps, oneRepMax };
    }
  }

  // Registros antiguos que solo guardaban el peso resumen.
  if (!best && pesoResumen !== null && pesoResumen > 0) {
    best = { pesoKg: pesoResumen, reps: null, oneRepMax: pesoResumen };
  }

  return best;
};

export type ExerciseLogForAchievements = {
  peso_kg: number | null;
  series_realizadas: SerieRealizada[] | null;
  created_at: string | null;
  ejercicios: { nombre: string | null; catalog_key: string | null } | null;
};

export type ExerciseProgress = {
  achievement: ExerciseAchievement;
  /** Umbrales (1RM kg) que aplican a este usuario. */
  thresholds: Thresholds;
  /** Mejor serie registrada, medida por 1RM estimado; null si no hay. */
  best: BestSet | null;
  /** Cantidad de niveles desbloqueados (0 a 5). */
  unlockedCount: number;
  /** Fecha del primer registro que alcanzo cada nivel (null si no se alcanzo). */
  unlockedAt: (string | null)[];
};

/*
  Nombres equivalentes: ejercicios guardados con otro nombre (rutinas antiguas
  o creadas a mano) que son el mismo movimiento del catalogo y deben sumar a
  sus medallas. La comparacion ignora mayusculas, tildes y simbolos, asi que
  "Jalon al Pecho" ya coincide con "Jalón al pecho" sin estar aqui.

  Quedan fuera a proposito los ejercicios con barra libre o mancuerna que no
  tienen equivalente en el catalogo (press de banca, curl con barra Z, peso
  muerto, etc.): sus estandares de fuerza son distintos.
*/
const EXERCISE_NAME_ALIASES: Record<string, string> = {
  // Pecho / hombro / triceps
  'Aperturas en Peck Deck': 'pec-fly',
  'Peck Deck': 'pec-fly',
  'Pec Deck': 'pec-fly',
  'Mariposa': 'pec-fly',
  'Press Militar (Mancuerna o Máquina)': 'press-hombros-maquina',
  'Press Militar en Máquina': 'press-hombros-maquina',
  'Press Superior (Mancuerna o Máquina)': 'press-superior-barra',
  'Press de Banca Inclinado': 'press-superior-barra',
  'Press Inclinado con Barra': 'press-superior-barra',
  'Tríceps en Polea Alta': 'triceps-polea',
  'Extensión de Tríceps en Polea': 'triceps-polea',
  // Espalda / biceps
  'Remo en Máquina o Polea Baja': 'remo-maquina-palanca',
  'Remo en Máquina': 'remo-maquina-palanca',
  'Jalón al Pecho en Polea': 'jalon-pecho',
  'Curl Martillo': 'curl-martillo-polea',
  // Piernas
  'Prensa de Piernas 45': 'prensa-piernas',
  'Prensa de Piernas 45°': 'prensa-piernas',
  'Curl Femoral': 'curl-femoral-sentado',
  'Puntillas en Máquina': 'elevacion-talones-sentado',
  'Elevación de Pantorrillas': 'elevacion-talones-sentado',
  'Elevación de Talones': 'elevacion-talones-sentado',
  'Abducción de Cadera': 'abductores-maquina',
};

const ALIAS_BY_NORMALIZED_NAME = new Map(
  Object.entries(EXERCISE_NAME_ALIASES).map(([name, exerciseId]) => [
    normalizeExerciseName(name),
    exerciseId,
  ])
);

const resolveExerciseId = (
  log: ExerciseLogForAchievements
): string | null => {
  const catalogKey = log.ejercicios?.catalog_key;
  if (catalogKey && EXERCISES_BY_ID.has(catalogKey)) return catalogKey;

  const name = log.ejercicios?.nombre;
  if (!name) return null;

  return (
    findCatalogExerciseByName(name)?.id ??
    ALIAS_BY_NORMALIZED_NAME.get(normalizeExerciseName(name)) ??
    null
  );
};

export const computeAchievementProgress = (
  logs: ExerciseLogForAchievements[],
  sex: StandardsSex
): ExerciseProgress[] => {
  // Registros ordenados por fecha para saber cuando se gano cada nivel.
  const sortedLogs = [...logs].sort((a, b) =>
    (a.created_at ?? '').localeCompare(b.created_at ?? '')
  );

  const bestByExercise = new Map<string, BestSet>();
  const unlockedAtByExercise = new Map<string, (string | null)[]>();

  for (const log of sortedLogs) {
    const exerciseId = resolveExerciseId(log);
    if (!exerciseId) continue;

    const achievement = EXERCISE_ACHIEVEMENTS.find(
      (item) => item.exerciseId === exerciseId
    );
    if (!achievement) continue;

    const best = getBestSet(log.peso_kg, log.series_realizadas);
    if (!best) continue;

    const previous = bestByExercise.get(exerciseId);
    if (!previous || best.oneRepMax > previous.oneRepMax) {
      bestByExercise.set(exerciseId, best);
    }

    const unlockedAt =
      unlockedAtByExercise.get(exerciseId) ?? MEDAL_TIERS.map(() => null);
    achievement.thresholdsKg[sex].forEach((threshold, index) => {
      if (unlockedAt[index] === null && best.oneRepMax >= threshold) {
        unlockedAt[index] = log.created_at;
      }
    });
    unlockedAtByExercise.set(exerciseId, unlockedAt);
  }

  return EXERCISE_ACHIEVEMENTS.map((achievement) => {
    const thresholds = achievement.thresholdsKg[sex];
    const best = bestByExercise.get(achievement.exerciseId) ?? null;
    return {
      achievement,
      thresholds,
      best,
      unlockedCount: best
        ? thresholds.filter((threshold) => best.oneRepMax >= threshold).length
        : 0,
      unlockedAt:
        unlockedAtByExercise.get(achievement.exerciseId) ??
        MEDAL_TIERS.map(() => null),
    };
  });
};
