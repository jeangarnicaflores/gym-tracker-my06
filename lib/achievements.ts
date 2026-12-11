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

  Catalogo ampliado (consultado en diciembre de 2026):
  press-banca-plano-barra -> bench-press        remo-bajo-polea -> seated-cable-row
  cruce-poleas -> cable-fly                     pullover-polea-alta -> straight-arm-pulldown
  press-inclinado-mancuernas -> incline-dumbbell-bench-press
  aperturas-mancuernas-plano -> dumbbell-fly    remo-unilateral-mancuerna -> dumbbell-row
  elevaciones-laterales-polea -> cable-lateral-raise
  pajaros-maquina -> machine-reverse-fly        remo-barra-inclinado -> bent-over-row
  press-militar-sentado-mancuernas -> seated-dumbbell-shoulder-press
  elevaciones-laterales-mancuernas -> dumbbell-lateral-raise
  extension-triceps-cabeza-polea -> cable-overhead-tricep-extension
  fondos-maquina -> seated-dip-machine          curl-biceps-polea-baja -> cable-bicep-curl
  extension-triceps-maquina -> machine-tricep-extension
  press-frances-barra-z -> skull-crusher        curl-polea-alta -> overhead-cable-curl
  copa-triceps-mancuerna -> seated-dumbbell-tricep-extension
  curl-barra-z -> ez-bar-curl                   curl-alterno-mancuernas -> dumbbell-curl
  curl-muneca-supino -> dumbbell-wrist-curl     extension-muneca-prono -> dumbbell-reverse-wrist-curl
  curl-invertido-barra-z -> reverse-barbell-curl
  sentadilla-smith -> smith-machine-squat       curl-femoral-acostado -> lying-leg-curl
  aductores-maquina -> hip-adduction            sentadilla-bulgara -> dumbbell-bulgarian-split-squat
  peso-muerto-rumano -> romanian-deadlift       estocadas-mancuernas -> dumbbell-lunge
  crunch-polea-cuerda -> cable-crunch

  Sin version exacta en el sitio; se usa el movimiento mas parecido:
  press-inclinado-maquina -> chest-press        press-declinado-maquina -> decline-bench-press
  elevaciones-frontales-polea -> front-raise    curl-muneca-polea -> wrist-curl
  curl-invertido-polea -> reverse-curl

  Los ejercicios con mancuerna usan el peso de UNA mancuerna, como en el sitio.
  Sin medalla (por tiempo, peso corporal o sin estandar publicado): plancha,
  abdominales bicicleta, elevacion de piernas, giros rusos, paseo del
  granjero, crunch en maquina, curl de muneca lateral y extension de triceps
  unilateral en polea.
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
  // Catalogo ampliado: pecho
  { exerciseId: 'press-banca-plano-barra', name: 'Press de banca con barra', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [49, 70, 96, 127, 160], mujer: [19, 33, 51, 72, 97] } },
  { exerciseId: 'press-inclinado-maquina', name: 'Press inclinado en máquina', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [34, 56, 86, 121, 161], mujer: [11, 22, 37, 57, 79] } },
  { exerciseId: 'cruce-poleas', name: 'Cruce de poleas', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [7, 18, 35, 57, 84], mujer: [4, 10, 19, 31, 45] } },
  { exerciseId: 'press-declinado-maquina', name: 'Press declinado en máquina', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [52, 76, 105, 140, 178], mujer: [20, 35, 54, 79, 106] } },
  { exerciseId: 'press-inclinado-mancuernas', name: 'Press inclinado con mancuernas', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [19, 27, 38, 50, 64], mujer: [8, 13, 20, 28, 38] } },
  { exerciseId: 'aperturas-mancuernas-plano', name: 'Aperturas con mancuernas', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [7, 14, 23, 34, 48], mujer: [4, 7, 12, 18, 24] } },
  // Hombros
  { exerciseId: 'elevaciones-laterales-polea', name: 'Elevaciones laterales en polea', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [3, 8, 15, 26, 39], mujer: [2, 6, 11, 18, 26] } },
  { exerciseId: 'pajaros-maquina', name: 'Pájaros en máquina', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [25, 42, 64, 90, 120], mujer: [11, 19, 30, 44, 59] } },
  { exerciseId: 'elevaciones-frontales-polea', name: 'Elevaciones frontales en polea', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [4, 9, 17, 27, 39], mujer: [3, 6, 9, 14, 20] } },
  { exerciseId: 'press-militar-sentado-mancuernas', name: 'Press militar con mancuernas', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [15, 23, 32, 43, 55], mujer: [8, 12, 17, 23, 30] } },
  { exerciseId: 'elevaciones-laterales-mancuernas', name: 'Elevaciones laterales con mancuernas', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [4, 9, 16, 24, 34], mujer: [3, 6, 9, 13, 18] } },
  // Triceps
  { exerciseId: 'extension-triceps-cabeza-polea', name: 'Extensión sobre la cabeza en polea', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [12, 24, 41, 62, 86], mujer: [6, 12, 22, 34, 47] } },
  { exerciseId: 'fondos-maquina', name: 'Fondos en máquina', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [50, 76, 109, 148, 190], mujer: [26, 41, 60, 82, 107] } },
  { exerciseId: 'extension-triceps-maquina', name: 'Extensión de tríceps en máquina', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [29, 47, 71, 101, 134], mujer: [15, 26, 41, 60, 81] } },
  { exerciseId: 'press-frances-barra-z', name: 'Press francés con barra Z', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [17, 28, 42, 59, 78], mujer: [7, 13, 21, 31, 42] } },
  { exerciseId: 'copa-triceps-mancuerna', name: 'Copa de tríceps con mancuerna', groupId: 'chest-shoulders-triceps', thresholdsKg: { hombre: [11, 20, 31, 45, 60], mujer: [6, 10, 16, 23, 30] } },
  // Espalda
  { exerciseId: 'remo-bajo-polea', name: 'Remo bajo en polea', groupId: 'back-biceps', thresholdsKg: { hombre: [41, 60, 84, 112, 142], mujer: [22, 33, 48, 65, 84] } },
  { exerciseId: 'pullover-polea-alta', name: 'Pull-over en polea alta', groupId: 'back-biceps', thresholdsKg: { hombre: [18, 32, 52, 77, 105], mujer: [11, 19, 31, 45, 60] } },
  { exerciseId: 'remo-unilateral-mancuerna', name: 'Remo con mancuerna (serrucho)', groupId: 'back-biceps', thresholdsKg: { hombre: [17, 27, 42, 59, 78], mujer: [9, 14, 22, 30, 40] } },
  { exerciseId: 'remo-barra-inclinado', name: 'Remo con barra', groupId: 'back-biceps', thresholdsKg: { hombre: [43, 62, 87, 116, 147], mujer: [18, 30, 44, 62, 82] } },
  // Biceps
  { exerciseId: 'curl-biceps-polea-baja', name: 'Curl de bíceps en polea baja', groupId: 'back-biceps', thresholdsKg: { hombre: [17, 31, 49, 71, 97], mujer: [8, 15, 25, 38, 53] } },
  { exerciseId: 'curl-polea-alta', name: 'Curl en polea alta', groupId: 'back-biceps', thresholdsKg: { hombre: [7, 18, 35, 57, 83], mujer: [2, 8, 19, 35, 53] } },
  { exerciseId: 'curl-barra-z', name: 'Curl con barra Z', groupId: 'back-biceps', thresholdsKg: { hombre: [22, 33, 45, 60, 76], mujer: [11, 18, 27, 37, 49] } },
  { exerciseId: 'curl-alterno-mancuernas', name: 'Curl alterno con mancuernas', groupId: 'back-biceps', thresholdsKg: { hombre: [7, 13, 21, 31, 42], mujer: [4, 7, 12, 18, 25] } },
  // Antebrazo
  { exerciseId: 'curl-muneca-supino', name: 'Curl de muñeca (supino)', groupId: 'forearms', thresholdsKg: { hombre: [6, 14, 25, 40, 57], mujer: [3, 8, 15, 25, 37] } },
  { exerciseId: 'extension-muneca-prono', name: 'Extensión de muñeca (prono)', groupId: 'forearms', thresholdsKg: { hombre: [2, 7, 16, 28, 42], mujer: [2, 5, 11, 18, 27] } },
  { exerciseId: 'curl-muneca-polea', name: 'Curl de muñeca en polea', groupId: 'forearms', thresholdsKg: { hombre: [6, 19, 41, 71, 109], mujer: [1, 9, 24, 46, 74] } },
  { exerciseId: 'curl-invertido-polea', name: 'Curl invertido en polea', groupId: 'forearms', thresholdsKg: { hombre: [13, 24, 38, 56, 77], mujer: [7, 13, 22, 32, 44] } },
  { exerciseId: 'curl-invertido-barra-z', name: 'Curl invertido con barra Z', groupId: 'forearms', thresholdsKg: { hombre: [13, 24, 38, 56, 77], mujer: [7, 13, 22, 32, 44] } },
  // Piernas
  { exerciseId: 'sentadilla-smith', name: 'Sentadilla en Smith', groupId: 'legs', thresholdsKg: { hombre: [48, 76, 112, 154, 202], mujer: [22, 39, 62, 90, 122] } },
  { exerciseId: 'curl-femoral-acostado', name: 'Curl femoral acostado', groupId: 'legs', thresholdsKg: { hombre: [26, 43, 63, 89, 116], mujer: [15, 25, 37, 53, 70] } },
  { exerciseId: 'aductores-maquina', name: 'Aductores en máquina', groupId: 'legs', thresholdsKg: { hombre: [38, 64, 99, 142, 190], mujer: [23, 42, 67, 98, 133] } },
  { exerciseId: 'sentadilla-bulgara', name: 'Sentadilla búlgara', groupId: 'legs', thresholdsKg: { hombre: [11, 20, 31, 46, 62], mujer: [7, 13, 20, 30, 41] } },
  { exerciseId: 'peso-muerto-rumano', name: 'Peso muerto rumano', groupId: 'legs', thresholdsKg: { hombre: [58, 87, 122, 164, 210], mujer: [31, 48, 68, 93, 120] } },
  { exerciseId: 'estocadas-mancuernas', name: 'Estocadas con mancuernas', groupId: 'legs', thresholdsKg: { hombre: [8, 17, 28, 44, 61], mujer: [6, 11, 19, 28, 39] } },
  // Abdomen
  { exerciseId: 'crunch-polea-cuerda', name: 'Crunch en polea con cuerda', groupId: 'core', thresholdsKg: { hombre: [23, 41, 65, 95, 128], mujer: [16, 29, 48, 72, 98] } },
];

export const TOTAL_MEDALS = EXERCISE_ACHIEVEMENTS.length * MEDAL_TIERS.length;

export type AchievementAlbumId =
  | 'pecho'
  | 'hombros'
  | 'triceps'
  | 'espalda'
  | 'biceps'
  | 'antebrazo'
  | 'piernas'
  | 'abdomen';

export type AchievementAlbum = {
  id: AchievementAlbumId;
  title: string;
  color: string;
  exerciseIds: readonly string[];
};

/** Albumes de la coleccion: una pagina por grupo muscular. */
export const ACHIEVEMENT_ALBUMS: readonly AchievementAlbum[] = [
  {
    id: 'pecho',
    title: 'Pecho',
    color: '#3b82f6',
    exerciseIds: [
      'press-pecho-maquina', 'pec-fly', 'press-superior-barra',
      'press-banca-plano-barra', 'press-inclinado-maquina', 'cruce-poleas',
      'press-declinado-maquina', 'press-inclinado-mancuernas',
      'aperturas-mancuernas-plano',
    ],
  },
  {
    id: 'hombros',
    title: 'Hombros',
    color: '#0ea5e9',
    exerciseIds: [
      'press-hombros-maquina', 'elevaciones-laterales-polea', 'pajaros-maquina',
      'elevaciones-frontales-polea', 'press-militar-sentado-mancuernas',
      'elevaciones-laterales-mancuernas',
    ],
  },
  {
    id: 'triceps',
    title: 'Tríceps',
    color: '#6366f1',
    exerciseIds: [
      'triceps-polea', 'extension-triceps-cabeza-polea', 'fondos-maquina',
      'extension-triceps-maquina', 'press-frances-barra-z',
      'copa-triceps-mancuerna',
    ],
  },
  {
    id: 'espalda',
    title: 'Espalda',
    color: '#10b981',
    exerciseIds: [
      'jalon-pecho', 'remo-maquina-palanca', 'face-pull', 'remo-bajo-polea',
      'pullover-polea-alta', 'remo-unilateral-mancuerna', 'remo-barra-inclinado',
    ],
  },
  {
    id: 'biceps',
    title: 'Bíceps',
    color: '#14b8a6',
    exerciseIds: [
      'curl-biceps-maquina', 'curl-martillo-polea', 'curl-biceps-polea-baja',
      'curl-polea-alta', 'curl-barra-z', 'curl-alterno-mancuernas',
    ],
  },
  {
    id: 'antebrazo',
    title: 'Antebrazo',
    color: '#8b5cf6',
    exerciseIds: [
      'curl-muneca-supino', 'extension-muneca-prono', 'curl-muneca-polea',
      'curl-invertido-polea', 'curl-invertido-barra-z',
    ],
  },
  {
    id: 'piernas',
    title: 'Piernas',
    color: '#f59e0b',
    exerciseIds: [
      'prensa-piernas', 'extension-cuadriceps', 'curl-femoral-sentado',
      'elevacion-talones-sentado', 'abductores-maquina', 'sentadilla-smith',
      'curl-femoral-acostado', 'aductores-maquina', 'sentadilla-bulgara',
      'peso-muerto-rumano', 'estocadas-mancuernas',
    ],
  },
  {
    id: 'abdomen',
    title: 'Abdomen',
    color: '#ef4444',
    exerciseIds: ['crunch-polea-cuerda'],
  },
];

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

  Quedan fuera a proposito los movimientos ambiguos ("Curl de Bíceps",
  "Sentadillas", "Peso Muerto" convencional): no se sabe con que equipo se
  hicieron y sus estandares de fuerza son distintos.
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
  // Catalogo ampliado
  'Press de Banca': 'press-banca-plano-barra',
  'Press de Banca Plano': 'press-banca-plano-barra',
  'Press de Banca (Mancuerna o Barra)': 'press-banca-plano-barra',
  'Cruce de Poleas': 'cruce-poleas',
  'Cable Fly': 'cruce-poleas',
  'Elevaciones Laterales': 'elevaciones-laterales-mancuernas',
  'Press Militar con Mancuernas': 'press-militar-sentado-mancuernas',
  'Press Francés': 'press-frances-barra-z',
  'Rompecráneos': 'press-frances-barra-z',
  'Remo Bajo': 'remo-bajo-polea',
  'Remo Sentado en Polea': 'remo-bajo-polea',
  'Remo con Barra': 'remo-barra-inclinado',
  'Remo con Mancuerna': 'remo-unilateral-mancuerna',
  'Serrucho': 'remo-unilateral-mancuerna',
  'Curl con Barra Z': 'curl-barra-z',
  'Curl Alterno': 'curl-alterno-mancuernas',
  'Peso Muerto Rumano': 'peso-muerto-rumano',
  'Sentadilla Búlgara': 'sentadilla-bulgara',
  'Estocadas': 'estocadas-mancuernas',
  'Zancadas': 'estocadas-mancuernas',
  'Curl Femoral Acostado': 'curl-femoral-acostado',
  'Aductores': 'aductores-maquina',
  'Aducción de Cadera': 'aductores-maquina',
  'Crunch en Polea': 'crunch-polea-cuerda',
  'Abdominales Crunch en polea': 'crunch-polea-cuerda',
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
