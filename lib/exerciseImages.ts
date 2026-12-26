import type { ImageSourcePropType } from 'react-native';

const LOCAL_IMAGES: Record<string, ImageSourcePropType> = {
  'assets/images/rutinas/Press de pecho en máquina.png': require('../assets/images/rutinas/Press de pecho en máquina.png'),
  'assets/images/rutinas/Pec Fly (Mariposa).png': require('../assets/images/rutinas/Pec Fly (Mariposa).png'),
  'assets/images/rutinas/Press de hombros en máquina.png': require('../assets/images/rutinas/Press de hombros en máquina.png'),
  'assets/images/rutinas/Press superior con barra.png': require('../assets/images/rutinas/Press superior con barra.png'),
  'assets/images/rutinas/Tríceps en polea.png': require('../assets/images/rutinas/Tríceps en polea.png'),
  'assets/images/rutinas/Jalón al pecho.png': require('../assets/images/rutinas/Jalón al pecho.png'),
  'assets/images/rutinas/Remo en máquina con palanca.png': require('../assets/images/rutinas/Remo en máquina con palanca.png'),
  'assets/images/rutinas/Face Pull.png': require('../assets/images/rutinas/Face Pull.png'),
  'assets/images/rutinas/Curl de bíceps en máquina.png': require('../assets/images/rutinas/Curl de bíceps en máquina.png'),
  'assets/images/rutinas/Curl martillo en polea.png': require('../assets/images/rutinas/Curl martillo en polea.png'),
  'assets/images/rutinas/Prensa de piernas.png': require('../assets/images/rutinas/Prensa de piernas.png'),
  'assets/images/rutinas/Extensión de cuádriceps.png': require('../assets/images/rutinas/Extensión de cuádriceps.png'),
  'assets/images/rutinas/Curl femoral sentado.webp': require('../assets/images/rutinas/Curl femoral sentado.webp'),
  'assets/images/rutinas/Elevación de Talones Sentado en Máquina.png': require('../assets/images/rutinas/Elevación de Talones Sentado en Máquina.png'),
  'assets/images/rutinas/Abductores en maquina.png': require('../assets/images/rutinas/Abductores en maquina.png'),
  // Imagenes de rutinas creadas antes del catalogo (siguen en uso en rutinas guardadas).
  'assets/images/rutinas/Abdominales Crunch en polea.png': require('../assets/images/rutinas/Abdominales Crunch en polea.png'),
  'assets/images/rutinas/Abductores en máquina.png': require('../assets/images/rutinas/Abductores en máquina.png'),
  'assets/images/rutinas/Aperturas en Peck Deck (Máquina).png': require('../assets/images/rutinas/Aperturas en Peck Deck (Máquina).png'),
  'assets/images/rutinas/Crunch abdominal en máquina.png': require('../assets/images/rutinas/Crunch abdominal en máquina.png'),
  'assets/images/rutinas/Crunch en polea alta de pie.png': require('../assets/images/rutinas/Crunch en polea alta de pie.png'),
  'assets/images/rutinas/Curl de Bíceps (Barra Z o Mancuerna).png': require('../assets/images/rutinas/Curl de Bíceps (Barra Z o Mancuerna).png'),
  'assets/images/rutinas/Elevaciones Laterales (Mancuernas).png': require('../assets/images/rutinas/Elevaciones Laterales (Mancuernas).png'),
  'assets/images/rutinas/Elevación de piernas colgado.png': require('../assets/images/rutinas/Elevación de piernas colgado.png'),
  'assets/images/rutinas/Peck Deck (Máquina).png': require('../assets/images/rutinas/Peck Deck (Máquina).png'),
  'assets/images/rutinas/Peso Muerto Rumano (Mancuerna).png': require('../assets/images/rutinas/Peso Muerto Rumano (Mancuerna).png'),
  'assets/images/rutinas/Plancha Abdominal (Plank).png': require('../assets/images/rutinas/Plancha Abdominal (Plank).png'),
  'assets/images/rutinas/Prensa de Piernas 45.png': require('../assets/images/rutinas/Prensa de Piernas 45.png'),
  'assets/images/rutinas/Press Militar (Mancuerna o Máquina).png': require('../assets/images/rutinas/Press Militar (Mancuerna o Máquina).png'),
  'assets/images/rutinas/Press Superior (Mancuerna o Máquina).png': require('../assets/images/rutinas/Press Superior (Mancuerna o Máquina).png'),
  'assets/images/rutinas/Press de Banca (Mancuerna o Barra).png': require('../assets/images/rutinas/Press de Banca (Mancuerna o Barra).png'),
  'assets/images/rutinas/Puntillas en Máquina o Prensa.png': require('../assets/images/rutinas/Puntillas en Máquina o Prensa.png'),
  'assets/images/rutinas/Remo a una mano con mancuerna.png': require('../assets/images/rutinas/Remo a una mano con mancuerna.png'),
  'assets/images/rutinas/Remo en Máquina o Polea Baja.png': require('../assets/images/rutinas/Remo en Máquina o Polea Baja.png'),
  'assets/images/rutinas/Tríceps en Polea Alta.png': require('../assets/images/rutinas/Tríceps en Polea Alta.png'),
  'assets/images/rutinas/Zancadas (Lunges).png': require('../assets/images/rutinas/Zancadas (Lunges).png'),
  // Catalogo ampliado: free-exercise-db (dominio publico, Unlicense).
  'assets/images/ejercicios/abdominales-bicicleta.jpg': require('../assets/images/ejercicios/abdominales-bicicleta.jpg'),
  'assets/images/ejercicios/aductores-maquina.jpg': require('../assets/images/ejercicios/aductores-maquina.jpg'),
  'assets/images/ejercicios/aperturas-mancuernas-plano.jpg': require('../assets/images/ejercicios/aperturas-mancuernas-plano.jpg'),
  'assets/images/ejercicios/copa-triceps-mancuerna.jpg': require('../assets/images/ejercicios/copa-triceps-mancuerna.jpg'),
  'assets/images/ejercicios/cruce-poleas.jpg': require('../assets/images/ejercicios/cruce-poleas.jpg'),
  'assets/images/ejercicios/crunch-maquina.jpg': require('../assets/images/ejercicios/crunch-maquina.jpg'),
  'assets/images/ejercicios/crunch-polea-cuerda.jpg': require('../assets/images/ejercicios/crunch-polea-cuerda.jpg'),
  'assets/images/ejercicios/curl-alterno-mancuernas.jpg': require('../assets/images/ejercicios/curl-alterno-mancuernas.jpg'),
  'assets/images/ejercicios/curl-barra-z.jpg': require('../assets/images/ejercicios/curl-barra-z.jpg'),
  'assets/images/ejercicios/curl-biceps-polea-baja.jpg': require('../assets/images/ejercicios/curl-biceps-polea-baja.jpg'),
  'assets/images/ejercicios/curl-femoral-acostado.jpg': require('../assets/images/ejercicios/curl-femoral-acostado.jpg'),
  'assets/images/ejercicios/curl-invertido-barra-z.jpg': require('../assets/images/ejercicios/curl-invertido-barra-z.jpg'),
  'assets/images/ejercicios/curl-invertido-polea.jpg': require('../assets/images/ejercicios/curl-invertido-polea.jpg'),
  'assets/images/ejercicios/curl-muneca-polea.jpg': require('../assets/images/ejercicios/curl-muneca-polea.jpg'),
  'assets/images/ejercicios/curl-muneca-supino.jpg': require('../assets/images/ejercicios/curl-muneca-supino.jpg'),
  'assets/images/ejercicios/curl-polea-alta.jpg': require('../assets/images/ejercicios/curl-polea-alta.jpg'),
  'assets/images/ejercicios/elevacion-piernas-silla-romana.jpg': require('../assets/images/ejercicios/elevacion-piernas-silla-romana.jpg'),
  'assets/images/ejercicios/elevaciones-frontales-polea.jpg': require('../assets/images/ejercicios/elevaciones-frontales-polea.jpg'),
  'assets/images/ejercicios/elevaciones-laterales-mancuernas.jpg': require('../assets/images/ejercicios/elevaciones-laterales-mancuernas.jpg'),
  'assets/images/ejercicios/elevaciones-laterales-polea.jpg': require('../assets/images/ejercicios/elevaciones-laterales-polea.jpg'),
  'assets/images/ejercicios/estocadas-mancuernas.jpg': require('../assets/images/ejercicios/estocadas-mancuernas.jpg'),
  'assets/images/ejercicios/extension-muneca-prono.jpg': require('../assets/images/ejercicios/extension-muneca-prono.jpg'),
  'assets/images/ejercicios/extension-triceps-cabeza-polea.jpg': require('../assets/images/ejercicios/extension-triceps-cabeza-polea.jpg'),
  'assets/images/ejercicios/extension-triceps-maquina.jpg': require('../assets/images/ejercicios/extension-triceps-maquina.jpg'),
  'assets/images/ejercicios/extension-triceps-unilateral-polea.jpg': require('../assets/images/ejercicios/extension-triceps-unilateral-polea.jpg'),
  'assets/images/ejercicios/fondos-maquina.jpg': require('../assets/images/ejercicios/fondos-maquina.jpg'),
  'assets/images/ejercicios/giros-rusos.jpg': require('../assets/images/ejercicios/giros-rusos.jpg'),
  'assets/images/ejercicios/pajaros-maquina.jpg': require('../assets/images/ejercicios/pajaros-maquina.jpg'),
  'assets/images/ejercicios/paseo-granjero.jpg': require('../assets/images/ejercicios/paseo-granjero.jpg'),
  'assets/images/ejercicios/peso-muerto-rumano.jpg': require('../assets/images/ejercicios/peso-muerto-rumano.jpg'),
  'assets/images/ejercicios/plancha.jpg': require('../assets/images/ejercicios/plancha.jpg'),
  'assets/images/ejercicios/press-banca-plano-barra.jpg': require('../assets/images/ejercicios/press-banca-plano-barra.jpg'),
  'assets/images/ejercicios/press-declinado-maquina.jpg': require('../assets/images/ejercicios/press-declinado-maquina.jpg'),
  'assets/images/ejercicios/press-frances-barra-z.jpg': require('../assets/images/ejercicios/press-frances-barra-z.jpg'),
  'assets/images/ejercicios/press-inclinado-mancuernas.jpg': require('../assets/images/ejercicios/press-inclinado-mancuernas.jpg'),
  'assets/images/ejercicios/press-inclinado-maquina.jpg': require('../assets/images/ejercicios/press-inclinado-maquina.jpg'),
  'assets/images/ejercicios/press-militar-sentado-mancuernas.jpg': require('../assets/images/ejercicios/press-militar-sentado-mancuernas.jpg'),
  'assets/images/ejercicios/pullover-polea-alta.jpg': require('../assets/images/ejercicios/pullover-polea-alta.jpg'),
  'assets/images/ejercicios/remo-bajo-polea.jpg': require('../assets/images/ejercicios/remo-bajo-polea.jpg'),
  'assets/images/ejercicios/remo-barra-inclinado.jpg': require('../assets/images/ejercicios/remo-barra-inclinado.jpg'),
  'assets/images/ejercicios/remo-unilateral-mancuerna.jpg': require('../assets/images/ejercicios/remo-unilateral-mancuerna.jpg'),
  'assets/images/ejercicios/sentadilla-bulgara.jpg': require('../assets/images/ejercicios/sentadilla-bulgara.jpg'),
  'assets/images/ejercicios/sentadilla-smith.jpg': require('../assets/images/ejercicios/sentadilla-smith.jpg'),
};

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '');

const NORMALIZED_IMAGES = Object.fromEntries(
  Object.entries(LOCAL_IMAGES).map(([key, source]) => [normalize(key), source])
);

const basename = (path: string) => path.split('/').pop() ?? path;

/*
  Busqueda por nombre de archivo: las rutinas guardadas antes de reorganizar
  las carpetas tienen rutas antiguas (por ejemplo "assets/images/Rutina A .../
  Face Pull.png"); con el nombre del archivo se encuentra la imagen nueva.
*/
const IMAGES_BY_FILE_NAME = Object.fromEntries(
  Object.entries(LOCAL_IMAGES).map(([key, source]) => [
    normalize(basename(key)),
    source,
  ])
);

const routineImage = (fileName: string) =>
  LOCAL_IMAGES[`assets/images/rutinas/${fileName}`];

/** Nombres de ejercicio guardados en rutinas antiguas -> su imagen. */
const IMAGES_BY_EXERCISE_NAME: Record<string, ImageSourcePropType | undefined> = {
  'Abdominales: Crunch en Polea': routineImage('Abdominales Crunch en polea.png'),
  'Aperturas en Peck Deck': routineImage('Aperturas en Peck Deck (Máquina).png'),
  'Curl Femoral': routineImage('Curl femoral sentado.webp'),
  'Elevaciones Laterales': routineImage('Elevaciones Laterales (Mancuernas).png'),
  'Jalon al pecho (polea alta)': routineImage('Jalón al pecho.png'),
  'Peso Muerto Rumano': routineImage('Peso Muerto Rumano (Mancuerna).png'),
  'Plancha Abdominal': routineImage('Plancha Abdominal (Plank).png'),
  'Puntillas en Máquina': routineImage('Puntillas en Máquina o Prensa.png'),
  // Nombres guardados con tildes dañadas ("?") en datos antiguos.
  'Abductores en m?quina': routineImage('Abductores en maquina.png'),
  'Elevaci?n de Piernas Colgado': routineImage('Elevación de piernas colgado.png'),
  'Puntillas en M?quina': routineImage('Puntillas en Máquina o Prensa.png'),
};

const NORMALIZED_IMAGES_BY_EXERCISE_NAME = Object.fromEntries(
  Object.entries(IMAGES_BY_EXERCISE_NAME).map(([name, source]) => [
    normalize(name),
    source,
  ])
);

/** Imagen por nombre del ejercicio (coincide con el nombre de su archivo). */
export const resolveExerciseImageByName = (
  name?: string | null
): ImageSourcePropType | null => {
  if (!name) return null;
  const key = normalize(name);
  return (
    NORMALIZED_IMAGES_BY_EXERCISE_NAME[key] ??
    IMAGES_BY_FILE_NAME[`${key}png`] ??
    IMAGES_BY_FILE_NAME[`${key}webp`] ??
    IMAGES_BY_FILE_NAME[`${key}jpg`] ??
    null
  );
};

const getThumbnailCdnUrl = (url: string) => {
  if (!url.includes('/storage/v1/object/public/')) return url;

  const transformed = url.replace(
    '/storage/v1/object/public/',
    '/storage/v1/render/image/public/'
  );
  const separator = transformed.includes('?') ? '&' : '?';
  return `${transformed}${separator}width=104&height=104&resize=cover&quality=65`;
};

export const resolveExerciseImageSource = (
  imageUrl?: string | null,
  options?: { thumbnail?: boolean }
): ImageSourcePropType | null => {
  if (!imageUrl) return null;

  if (/^https?:\/\//i.test(imageUrl)) {
    return {
      uri: options?.thumbnail ? getThumbnailCdnUrl(imageUrl) : imageUrl,
      cache: 'force-cache',
    };
  }

  return (
    LOCAL_IMAGES[imageUrl] ??
    NORMALIZED_IMAGES[normalize(imageUrl)] ??
    IMAGES_BY_FILE_NAME[normalize(basename(imageUrl))] ??
    null
  );
};
