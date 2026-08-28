import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export const MAX_CUSTOM_TIMER_PRESETS = 3;
export const MAX_TIMER_PRESET_SECONDS = 23 * 3_600 + 59 * 60 + 59;

export type TimerPreset = {
  id: string;
  name: string;
  durationSeconds: number;
};

const getStorageKey = (userId: string) => {
  const safeUserId = userId.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `tracker_myss.timer_presets.v1.${safeUserId}`;
};

const sanitizePreset = (value: unknown): TimerPreset | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Partial<TimerPreset>;
  const id = typeof candidate.id === 'string' ? candidate.id.trim() : '';
  const name = typeof candidate.name === 'string' ? candidate.name.trim() : '';
  const durationSeconds = Number(candidate.durationSeconds);

  if (
    !id ||
    !name ||
    !Number.isInteger(durationSeconds) ||
    durationSeconds <= 0 ||
    durationSeconds > MAX_TIMER_PRESET_SECONDS
  ) {
    return null;
  }

  return {
    id,
    name: name.slice(0, 20),
    durationSeconds,
  };
};

const sanitizePresets = (values: unknown): TimerPreset[] => {
  if (!Array.isArray(values)) {
    return [];
  }

  const seenIds = new Set<string>();

  return values
    .map(sanitizePreset)
    .filter((preset): preset is TimerPreset => {
      if (!preset || seenIds.has(preset.id)) {
        return false;
      }

      seenIds.add(preset.id);
      return true;
    })
    .slice(0, MAX_CUSTOM_TIMER_PRESETS);
};

const readValue = async (key: string) => {
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    return localStorage.getItem(key);
  }

  return SecureStore.getItemAsync(key);
};

const writeValue = async (key: string, value: string) => {
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') {
      throw new Error('Local storage is not available.');
    }

    localStorage.setItem(key, value);
    return;
  }

  await SecureStore.setItemAsync(key, value);
};

export const loadTimerPresets = async (userId: string) => {
  try {
    const storedValue = await readValue(getStorageKey(userId));

    if (!storedValue) {
      return [];
    }

    return sanitizePresets(JSON.parse(storedValue));
  } catch (error) {
    console.warn('No se pudieron cargar los tiempos personalizados:', error);
    return [];
  }
};

export const saveTimerPresets = async (
  userId: string,
  presets: TimerPreset[]
) => {
  const safePresets = sanitizePresets(presets);
  await writeValue(getStorageKey(userId), JSON.stringify(safePresets));
  return safePresets;
};
