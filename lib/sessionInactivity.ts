import AsyncStorage from '@react-native-async-storage/async-storage';

/*
  Cierre de sesion por inactividad.
  Si la app no se abre en INACTIVITY_LIMIT_MS, la sesion guardada se borra
  del dispositivo al volver a abrirla y hay que iniciar sesion de nuevo.
  Asi un telefono perdido no queda con la cuenta abierta indefinidamente.
*/

const STORAGE_KEY = 'auth:last_active_at';
export const INACTIVITY_LIMIT_MS = 30 * 24 * 60 * 60 * 1000;

export const markSessionActive = async () => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // Sin almacenamiento disponible no se aplica el limite.
  }
};

export const clearSessionActivity = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nada que limpiar.
  }
};

/** true si hubo actividad registrada y ya paso el limite. */
export const isSessionExpiredByInactivity = async () => {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (!stored) return false;
    const lastActiveAt = Number(stored);
    return Number.isFinite(lastActiveAt) && Date.now() - lastActiveAt > INACTIVITY_LIMIT_MS;
  } catch {
    return false;
  }
};
