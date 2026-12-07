export type ExerciseGroupId =
  | 'chest-shoulders-triceps'
  | 'back-biceps'
  | 'legs';

export interface ExerciseCatalogItem {
  id: string;
  groupId: ExerciseGroupId;
  name: string;
  suggestedSets: number;
  reps: string;
  imageUrl: string;
  detailImageUrl: string;
  muscleGroup: string;
  equipmentType: string;
  technique: string;
}

export interface ExerciseCatalogGroup {
  id: ExerciseGroupId;
  title: string;
  color: string;
  exercises: readonly ExerciseCatalogItem[];
}

const BASE_EXERCISE_CATALOG = [
  {
    id: 'chest-shoulders-triceps',
    title: 'Pecho / Hombro / Tríceps',
    color: '#3b82f6',
    exercises: [
      {
        id: 'press-pecho-maquina',
        groupId: 'chest-shoulders-triceps',
        name: 'Press de pecho en máquina',
        suggestedSets: 4,
        reps: '10-12',
        imageUrl:
          'assets/images/Rutina A usuario1/Press de pecho en máquina.png',
      },
      {
        id: 'pec-fly',
        groupId: 'chest-shoulders-triceps',
        name: 'Pec Fly (Mariposa)',
        suggestedSets: 3,
        reps: '12-15',
        imageUrl: 'assets/images/Rutina A usuario1/Pec Fly (Mariposa).png',
      },
      {
        id: 'press-hombros-maquina',
        groupId: 'chest-shoulders-triceps',
        name: 'Press de hombros en máquina',
        suggestedSets: 4,
        reps: '10-12',
        imageUrl:
          'assets/images/Rutina A usuario1/Press de hombros en máquina.png',
      },
      {
        id: 'press-superior-barra',
        groupId: 'chest-shoulders-triceps',
        name: 'Press superior con barra',
        suggestedSets: 3,
        reps: '10-12',
        imageUrl:
          'assets/images/Rutina A usuario1/Press superior con barra.png',
      },
      {
        id: 'triceps-polea',
        groupId: 'chest-shoulders-triceps',
        name: 'Tríceps en polea',
        suggestedSets: 3,
        reps: '12-15',
        imageUrl: 'assets/images/Rutina A usuario1/Tríceps en polea.png',
      },
    ],
  },
  {
    id: 'back-biceps',
    title: 'Espalda / Bíceps',
    color: '#10b981',
    exercises: [
      {
        id: 'jalon-pecho',
        groupId: 'back-biceps',
        name: 'Jalón al pecho',
        suggestedSets: 4,
        reps: '10-12',
        imageUrl: 'assets/images/Rutina B usuario1/Jalón al pecho.png',
      },
      {
        id: 'remo-maquina-palanca',
        groupId: 'back-biceps',
        name: 'Remo en máquina con palanca',
        suggestedSets: 4,
        reps: '10-12',
        imageUrl:
          'assets/images/Rutina B usuario1/Remo en máquina con palanca.png',
      },
      {
        id: 'face-pull',
        groupId: 'back-biceps',
        name: 'Face Pull',
        suggestedSets: 3,
        reps: '12-15',
        imageUrl: 'assets/images/Rutina B usuario1/Face Pull.png',
      },
      {
        id: 'curl-biceps-maquina',
        groupId: 'back-biceps',
        name: 'Curl de bíceps en máquina',
        suggestedSets: 3,
        reps: '10-12',
        imageUrl:
          'assets/images/Rutina B usuario1/Curl de bíceps en máquina.png',
      },
      {
        id: 'curl-martillo-polea',
        groupId: 'back-biceps',
        name: 'Curl martillo en polea',
        suggestedSets: 3,
        reps: '10-12',
        imageUrl:
          'assets/images/Rutina B usuario1/Curl martillo en polea.png',
      },
    ],
  },
  {
    id: 'legs',
    title: 'Piernas',
    color: '#f59e0b',
    exercises: [
      {
        id: 'prensa-piernas',
        groupId: 'legs',
        name: 'Prensa de piernas',
        suggestedSets: 4,
        reps: '10-15',
        imageUrl: 'assets/images/Rutina C usuario1/Prensa de piernas.png',
      },
      {
        id: 'extension-cuadriceps',
        groupId: 'legs',
        name: 'Extensión de cuádriceps',
        suggestedSets: 3,
        reps: '12-15',
        imageUrl:
          'assets/images/Rutina C usuario1/Extensión de cuádriceps.png',
      },
      {
        id: 'curl-femoral-sentado',
        groupId: 'legs',
        name: 'Curl femoral sentado',
        suggestedSets: 3,
        reps: '12-15',
        imageUrl:
          'assets/images/Rutina C usuario1/Curl femoral sentado.webp',
      },
      {
        id: 'elevacion-talones-sentado',
        groupId: 'legs',
        name: 'Elevación de Talones Sentado en Máquina',
        suggestedSets: 4,
        reps: '15-20',
        imageUrl:
          'assets/images/Rutina C usuario1/Elevación de Talones Sentado en Máquina.png',
      },
      {
        id: 'abductores-maquina',
        groupId: 'legs',
        name: 'Abductores en maquina',
        suggestedSets: 3,
        reps: '12-15',
        imageUrl: 'assets/images/Rutina C usuario1/Abductores en maquina.png',
      },
    ],
  },
] as const;

const getEquipmentType = (name: string) => {
  const normalized = name.toLowerCase();
  if (normalized.includes('mancuerna')) return 'Mancuerna';
  if (normalized.includes('barra')) return 'Barra';
  if (normalized.includes('polea') || normalized.includes('jalón')) return 'Polea';
  if (normalized.includes('máquina') || normalized.includes('maquina')) return 'Máquina';
  return 'Peso corporal';
};

const getTechniqueDescription = (name: string) => {
  const normalized = name.toLowerCase();

  if (normalized.includes('press')) {
    return 'Mantén el torso estable y los hombros abajo. Empuja con control, sin bloquear bruscamente los codos, y vuelve lento a la posición inicial.';
  }
  if (normalized.includes('remo') || normalized.includes('jalón')) {
    return 'Inicia el movimiento llevando los hombros atrás y abajo. Tira sin balancear el torso y controla completamente el regreso.';
  }
  if (normalized.includes('curl')) {
    return 'Mantén los codos estables y evita usar impulso. Flexiona con control, aprieta al final y baja lentamente.';
  }
  if (normalized.includes('prensa') || normalized.includes('extensión')) {
    return 'Apoya bien la espalda, alinea rodillas y pies y usa un rango cómodo. Evita rebotar o bloquear las rodillas.';
  }
  if (normalized.includes('talones')) {
    return 'Eleva los talones hasta contraer las pantorrillas, pausa arriba y desciende lentamente hasta un estiramiento cómodo.';
  }

  return 'Usa un rango de movimiento cómodo, mantén el tronco estable y realiza cada repetición de forma lenta y controlada.';
};

export const EXERCISE_CATALOG: readonly ExerciseCatalogGroup[] =
  BASE_EXERCISE_CATALOG.map((group) => ({
    ...group,
    exercises: group.exercises.map((exercise) => ({
      ...exercise,
      detailImageUrl: exercise.imageUrl,
      muscleGroup: group.title,
      equipmentType: getEquipmentType(exercise.name),
      technique: getTechniqueDescription(exercise.name),
    })),
  }));

export const EXERCISES_BY_ID: ReadonlyMap<string, ExerciseCatalogItem> = new Map(
  EXERCISE_CATALOG.flatMap((group) => group.exercises).map((exercise) => [
    exercise.id,
    exercise,
  ])
);

export const normalizeExerciseName = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const findCatalogExerciseByName = (name: string) => {
  const normalizedName = normalizeExerciseName(name);
  return EXERCISE_CATALOG.flatMap((group) => group.exercises).find(
    (exercise) => normalizeExerciseName(exercise.name) === normalizedName
  );
};
