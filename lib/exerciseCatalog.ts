export type ExerciseGroupId =
  | 'chest-shoulders-triceps'
  | 'back-biceps'
  | 'legs'
  | 'forearms'
  | 'core';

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

type BaseExercise = {
  id: string;
  groupId: ExerciseGroupId;
  name: string;
  suggestedSets: number;
  reps: string;
  imageUrl: string;
  /** Si no se indica, se deduce del nombre. */
  equipmentType?: string;
  /** Si no se indica, se usa una descripcion general segun el nombre. */
  technique?: string;
};

type BaseGroup = {
  id: ExerciseGroupId;
  title: string;
  color: string;
  exercises: BaseExercise[];
};

/*
  Imagenes de assets/images/ejercicios: free-exercise-db
  (github.com/yuhonas/free-exercise-db), dominio publico (Unlicense).
*/
const EXTRA_IMAGES = 'assets/images/ejercicios';

const extra = (
  groupId: ExerciseGroupId,
  id: string,
  name: string,
  suggestedSets: number,
  reps: string,
  options: { image?: boolean; equipmentType?: string; technique: string }
): BaseExercise => ({
  id,
  groupId,
  name,
  suggestedSets,
  reps,
  imageUrl: options.image === false ? '' : `${EXTRA_IMAGES}/${id}.jpg`,
  equipmentType: options.equipmentType,
  technique: options.technique,
});

const CHEST_SHOULDERS_TRICEPS_EXTRA: BaseExercise[] = [
  // Pecho
  extra('chest-shoulders-triceps', 'press-banca-plano-barra', 'Press de banca plano con barra', 4, '8-12', {
    technique: 'Escápulas juntas y pies firmes en el suelo. Baja la barra controlada hasta la parte media del pecho y empuja sin despegar los glúteos del banco.',
  }),
  extra('chest-shoulders-triceps', 'press-inclinado-maquina', 'Press de pecho inclinado en máquina', 4, '10-12', {
    technique: 'Ajusta el asiento para que los mangos queden a la altura de la parte alta del pecho. Empuja sin bloquear los codos y regresa lento.',
  }),
  extra('chest-shoulders-triceps', 'cruce-poleas', 'Cruce de poleas (Cable Fly)', 3, '12-15', {
    equipmentType: 'Polea',
    technique: 'Codos levemente flexionados y fijos. Junta las manos frente al pecho en un arco amplio, aprieta un segundo y abre controlando el estiramiento.',
  }),
  extra('chest-shoulders-triceps', 'press-declinado-maquina', 'Press de pecho declinado en máquina (o fondos asistidos)', 3, '10-12', {
    equipmentType: 'Máquina',
    technique: 'Empuja hacia abajo y al frente enfocando la parte baja del pecho. Mantén los hombros atrás y controla la vuelta.',
  }),
  extra('chest-shoulders-triceps', 'press-inclinado-mancuernas', 'Press inclinado con mancuernas', 4, '10-12', {
    technique: 'Banco a 30-45°. Baja las mancuernas a los lados del pecho con los codos a unos 45° del torso y súbelas juntándolas arriba sin chocarlas.',
  }),
  extra('chest-shoulders-triceps', 'aperturas-mancuernas-plano', 'Aperturas con mancuernas en banco plano', 3, '12-15', {
    technique: 'Codos semiflexionados durante todo el recorrido. Abre hasta sentir estiramiento en el pecho, sin bajar de la línea de los hombros, y cierra en arco.',
  }),
  // Hombros
  extra('chest-shoulders-triceps', 'elevaciones-laterales-polea', 'Elevaciones laterales en polea', 3, '12-15', {
    technique: 'Sube el brazo hacia el lado hasta la altura del hombro con el codo levemente flexionado. Evita inclinar el torso y baja lento.',
  }),
  extra('chest-shoulders-triceps', 'pajaros-maquina', 'Pájaros en máquina (Peck Deck invertido)', 3, '12-15', {
    technique: 'Pecho apoyado en el respaldo y brazos a la altura de los hombros. Abre hacia atrás juntando las escápulas, sin encoger el cuello.',
  }),
  extra('chest-shoulders-triceps', 'elevaciones-frontales-polea', 'Elevaciones frontales en polea baja', 3, '12-15', {
    technique: 'De espaldas a la polea o de frente, sube el agarre al frente hasta la altura de los ojos sin balancear el cuerpo. Baja controlado.',
  }),
  extra('chest-shoulders-triceps', 'press-militar-sentado-mancuernas', 'Press militar sentado con mancuernas', 4, '10-12', {
    technique: 'Espalda apoyada en el respaldo vertical. Empuja las mancuernas desde la altura de las orejas hasta arriba sin arquear la zona lumbar.',
  }),
  extra('chest-shoulders-triceps', 'elevaciones-laterales-mancuernas', 'Elevaciones laterales con mancuernas', 4, '12-15', {
    technique: 'Sube las mancuernas hacia los lados hasta la altura de los hombros, guiando con los codos. Sin impulso y bajando en 2-3 segundos.',
  }),
  // Triceps
  extra('chest-shoulders-triceps', 'extension-triceps-unilateral-polea', 'Extensión de tríceps unilateral en polea', 3, '12-15', {
    equipmentType: 'Polea',
    technique: 'Codo pegado al costado y quieto. Extiende el brazo por completo, aprieta el tríceps abajo y vuelve sin dejar que el codo se adelante.',
  }),
  extra('chest-shoulders-triceps', 'extension-triceps-cabeza-polea', 'Extensión de tríceps sobre la cabeza en polea', 3, '10-12', {
    equipmentType: 'Polea',
    technique: 'De espaldas a la polea, codos apuntando al frente y cerca de la cabeza. Extiende los brazos hacia adelante y arriba, y vuelve estirando el tríceps.',
  }),
  extra('chest-shoulders-triceps', 'fondos-maquina', 'Fondos en máquina (Triceps Dip)', 3, '10-12', {
    technique: 'Torso erguido y codos hacia atrás, cerca del cuerpo. Empuja hacia abajo hasta extender los brazos sin encoger los hombros.',
  }),
  extra('chest-shoulders-triceps', 'extension-triceps-maquina', 'Extensión de tríceps sentado en máquina', 3, '12-15', {
    technique: 'Apoya los codos en el cojín alineados con el eje de la máquina. Extiende por completo y regresa controlando el peso.',
  }),
  extra('chest-shoulders-triceps', 'press-frances-barra-z', 'Press francés con barra Z (rompecráneos)', 3, '10-12', {
    equipmentType: 'Barra',
    technique: 'Acostado, brazos verticales. Flexiona solo los codos bajando la barra hacia la frente o detrás de la cabeza, y extiende sin abrir los codos.',
  }),
  extra('chest-shoulders-triceps', 'copa-triceps-mancuerna', 'Copa de tríceps con mancuerna (sobre la cabeza)', 3, '12-15', {
    technique: 'Sujeta una mancuerna con ambas manos detrás de la cabeza. Codos apuntando arriba, extiende los brazos y baja controlado sin arquear la espalda.',
  }),
];

const BACK_BICEPS_EXTRA: BaseExercise[] = [
  // Espalda
  extra('back-biceps', 'remo-bajo-polea', 'Remo bajo en polea (Remo sentado)', 4, '10-12', {
    technique: 'Espalda recta y pecho arriba. Tira del agarre hacia el abdomen llevando los codos atrás y junta las escápulas. Sin balancear el torso.',
  }),
  extra('back-biceps', 'pullover-polea-alta', 'Pull-over en polea alta (con barra o cuerda)', 3, '12-15', {
    equipmentType: 'Polea',
    technique: 'Brazos casi rectos. Lleva la barra o cuerda desde arriba hasta los muslos en arco, sintiendo el dorsal, y sube lento.',
  }),
  extra('back-biceps', 'remo-unilateral-mancuerna', 'Remo unilateral con mancuerna (serrucho)', 4, '10-12 por brazo', {
    technique: 'Mano y rodilla apoyadas en el banco, espalda plana. Tira la mancuerna hacia la cadera con el codo pegado al cuerpo.',
  }),
  extra('back-biceps', 'remo-barra-inclinado', 'Remo con barra inclinado', 4, '8-12', {
    technique: 'Torso inclinado unos 45° con la espalda neutra y rodillas flexionadas. Tira la barra hacia el ombligo y bájala controlada.',
  }),
  // Biceps
  extra('back-biceps', 'curl-biceps-polea-baja', 'Curl de bíceps en polea baja (barra recta o Z)', 3, '10-12', {
    equipmentType: 'Polea',
    technique: 'Codos pegados al cuerpo. Sube la barra hasta contraer el bíceps y baja hasta extender casi por completo, con tensión constante.',
  }),
  extra('back-biceps', 'curl-polea-alta', 'Curl en polea alta (doble bíceps)', 3, '12-15', {
    technique: 'Entre dos poleas altas con los brazos en cruz. Flexiona los codos llevando las manos hacia las orejas sin bajar los brazos.',
  }),
  extra('back-biceps', 'curl-barra-z', 'Curl de bíceps con barra Z (de pie)', 3, '10-12', {
    technique: 'De pie, codos fijos a los costados. Sube la barra sin balancear la espalda y baja en 2-3 segundos.',
  }),
  extra('back-biceps', 'curl-alterno-mancuernas', 'Curl alterno con mancuernas', 3, '10-12', {
    technique: 'Alterna los brazos girando la palma hacia arriba al subir. Mantén el codo quieto y evita el impulso del cuerpo.',
  }),
];

const LEGS_EXTRA: BaseExercise[] = [
  extra('legs', 'sentadilla-smith', 'Sentadilla en máquina Smith', 4, '8-12', {
    technique: 'Pies un poco adelante de la barra al ancho de hombros. Baja con la espalda recta hasta que los muslos queden paralelos y sube empujando con los talones.',
  }),
  extra('legs', 'curl-femoral-acostado', 'Curl femoral acostado en máquina', 3, '12-15', {
    technique: 'Rodillas justo fuera del cojín y cadera pegada al banco. Flexiona llevando los talones a los glúteos y baja sin soltar la tensión.',
  }),
  extra('legs', 'aductores-maquina', 'Aductores en máquina', 3, '12-15', {
    technique: 'Espalda apoyada. Cierra las piernas con control, aprieta un segundo y abre lento hasta un estiramiento cómodo.',
  }),
  extra('legs', 'sentadilla-bulgara', 'Sentadilla búlgara con mancuernas', 3, '10-12 por pierna', {
    technique: 'Pie trasero apoyado en un banco. Baja la rodilla trasera hacia el suelo con el torso erguido y empuja con el talón delantero.',
  }),
  extra('legs', 'peso-muerto-rumano', 'Peso muerto rumano con barra o mancuernas', 4, '10-12', {
    equipmentType: 'Barra',
    technique: 'Rodillas levemente flexionadas. Lleva la cadera atrás bajando el peso pegado a las piernas hasta sentir los isquios, con la espalda neutra, y sube apretando glúteos.',
  }),
  extra('legs', 'estocadas-mancuernas', 'Estocadas (zancadas) con mancuernas', 3, '12 por pierna', {
    technique: 'Da un paso largo y baja hasta que ambas rodillas formen 90°. La rodilla delantera no debe pasar mucho de la punta del pie.',
  }),
];

const FOREARMS_EXTRA: BaseExercise[] = [
  extra('forearms', 'curl-muneca-supino', 'Curl de muñeca con mancuerna (supino)', 3, '15-20', {
    technique: 'Antebrazo apoyado en el muslo o banco con la palma arriba. Flexiona solo la muñeca y baja hasta estirar, sin mover el antebrazo.',
  }),
  extra('forearms', 'extension-muneca-prono', 'Extensión de muñeca con mancuerna (prono)', 3, '15-20', {
    technique: 'Antebrazo apoyado con la palma abajo. Sube el dorso de la mano extendiendo la muñeca y baja lento. Usa poco peso.',
  }),
  extra('forearms', 'curl-muneca-lateral', 'Curl de muñeca lateral (desviación radial)', 3, '15-20', {
    image: false,
    technique: 'De pie, brazo al costado sujetando la mancuerna por un extremo con el pulgar arriba. Inclina la muñeca subiendo la punta de la mancuerna sin mover el brazo.',
  }),
  extra('forearms', 'curl-muneca-polea', 'Curl de muñeca en polea baja (con barra recta)', 3, '15-20', {
    equipmentType: 'Polea',
    technique: 'Antebrazos apoyados en los muslos con las palmas arriba. Flexiona las muñecas contra la polea y deja que la barra ruede a los dedos al bajar.',
  }),
  extra('forearms', 'curl-invertido-polea', 'Curl invertido (prono) en polea baja', 3, '12-15', {
    technique: 'Agarre con las palmas hacia abajo y codos pegados al cuerpo. Sube la barra manteniendo las muñecas rectas.',
  }),
  extra('forearms', 'curl-invertido-barra-z', 'Curl invertido con barra Z', 3, '12-15', {
    technique: 'Agarre prono en la barra Z. Sube con los codos fijos y muñecas alineadas con el antebrazo; baja controlado.',
  }),
  extra('forearms', 'paseo-granjero', 'Paseo del granjero con mancuernas pesadas', 3, '30-45 seg', {
    technique: 'Mancuernas pesadas a los costados, hombros atrás y abdomen firme. Camina con pasos cortos y agarre fuerte sin dejar que se inclinen.',
  }),
];

const CORE_EXTRA: BaseExercise[] = [
  extra('core', 'crunch-maquina', 'Crunch abdominal en máquina', 4, '15-20', {
    technique: 'Flexiona el tronco acercando las costillas a la cadera, sin tirar con los brazos. Pausa abajo y vuelve controlado.',
  }),
  extra('core', 'crunch-polea-cuerda', 'Crunch en polea alta con cuerda (arrodillado)', 4, '12-15', {
    equipmentType: 'Polea',
    technique: 'De rodillas con la cuerda junto a la cabeza. Enrolla el tronco llevando los codos hacia los muslos; la cadera no se mueve.',
  }),
  extra('core', 'elevacion-piernas-silla-romana', 'Elevación de piernas en silla romana (o colgado)', 3, '12-15', {
    equipmentType: 'Peso corporal',
    technique: 'Espalda apoyada y antebrazos firmes. Sube las rodillas (o piernas rectas) hacia el pecho sin balancearte y baja lento.',
  }),
  extra('core', 'plancha', 'Plancha abdominal (Plank)', 3, '45-60 seg', {
    technique: 'Antebrazos bajo los hombros y cuerpo en línea recta de cabeza a talones. Aprieta abdomen y glúteos sin hundir la cadera.',
  }),
  extra('core', 'giros-rusos', 'Giros rusos con disco o mancuerna (Russian Twist)', 3, '20', {
    equipmentType: 'Disco o mancuerna',
    technique: 'Sentado con el torso inclinado atrás y pies elevados o apoyados. Gira el tronco llevando el peso de lado a lado con control.',
  }),
  extra('core', 'abdominales-bicicleta', 'Abdominales bicicleta en colchoneta', 3, '20', {
    technique: 'Acostado, manos junto a la cabeza. Lleva el codo hacia la rodilla contraria mientras extiendes la otra pierna, alternando sin tirar del cuello.',
  }),
];

const BASE_EXERCISE_CATALOG: BaseGroup[] = [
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
      ...CHEST_SHOULDERS_TRICEPS_EXTRA,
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
      ...BACK_BICEPS_EXTRA,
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
      ...LEGS_EXTRA,
    ],
  },
  {
    id: 'forearms',
    title: 'Antebrazo',
    color: '#8b5cf6',
    exercises: FOREARMS_EXTRA,
  },
  {
    id: 'core',
    title: 'Abdomen',
    color: '#ef4444',
    exercises: CORE_EXTRA,
  },
];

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
      equipmentType: exercise.equipmentType ?? getEquipmentType(exercise.name),
      technique: exercise.technique ?? getTechniqueDescription(exercise.name),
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
