import type { ImageSourcePropType } from 'react-native';

const LOCAL_IMAGES: Record<string, ImageSourcePropType> = {
  'assets/images/Rutina A usuario1/Press de pecho en máquina.png': require('../assets/images/Rutina A usuario1/Press de pecho en máquina.png'),
  'assets/images/Rutina A usuario1/Pec Fly (Mariposa).png': require('../assets/images/Rutina A usuario1/Pec Fly (Mariposa).png'),
  'assets/images/Rutina A usuario1/Press de hombros en máquina.png': require('../assets/images/Rutina A usuario1/Press de hombros en máquina.png'),
  'assets/images/Rutina A usuario1/Press superior con barra.png': require('../assets/images/Rutina A usuario1/Press superior con barra.png'),
  'assets/images/Rutina A usuario1/Tríceps en polea.png': require('../assets/images/Rutina A usuario1/Tríceps en polea.png'),
  'assets/images/Rutina B usuario1/Jalón al pecho.png': require('../assets/images/Rutina B usuario1/Jalón al pecho.png'),
  'assets/images/Rutina B usuario1/Remo en máquina con palanca.png': require('../assets/images/Rutina B usuario1/Remo en máquina con palanca.png'),
  'assets/images/Rutina B usuario1/Face Pull.png': require('../assets/images/Rutina B usuario1/Face Pull.png'),
  'assets/images/Rutina B usuario1/Curl de bíceps en máquina.png': require('../assets/images/Rutina B usuario1/Curl de bíceps en máquina.png'),
  'assets/images/Rutina B usuario1/Curl martillo en polea.png': require('../assets/images/Rutina B usuario1/Curl martillo en polea.png'),
  'assets/images/Rutina C usuario1/Prensa de piernas.png': require('../assets/images/Rutina C usuario1/Prensa de piernas.png'),
  'assets/images/Rutina C usuario1/Extensión de cuádriceps.png': require('../assets/images/Rutina C usuario1/Extensión de cuádriceps.png'),
  'assets/images/Rutina C usuario1/Curl femoral sentado.webp': require('../assets/images/Rutina C usuario1/Curl femoral sentado.webp'),
  'assets/images/Rutina C usuario1/Elevación de Talones Sentado en Máquina.png': require('../assets/images/Rutina C usuario1/Elevación de Talones Sentado en Máquina.png'),
  'assets/images/Rutina C usuario1/Abductores en maquina.png': require('../assets/images/Rutina C usuario1/Abductores en maquina.png'),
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

  return LOCAL_IMAGES[imageUrl] ?? NORMALIZED_IMAGES[normalize(imageUrl)] ?? null;
};
