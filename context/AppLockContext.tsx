import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '@/context/AuthContext';
import { AppLockScreen } from '@/components/AppLockScreen';

/*
  Bloqueo de la app con huella, rostro o el PIN del telefono.

  - Se activa por dispositivo desde "Mi cuenta" (queda en SecureStore).
  - Pide desbloqueo al abrir la app y al volver despues de mas de
    LOCK_AFTER_MS en segundo plano, para no molestar en salidas cortas
    (cambiar de cancion, contestar un mensaje).
  - Si falla, siempre se puede cerrar sesion desde la pantalla de bloqueo.
*/

const STORAGE_KEY = 'app_lock_enabled';
const LOCK_AFTER_MS = 60_000;

type AppLockContextValue = {
  enabled: boolean;
  /** Activa o desactiva el bloqueo; al activar pide confirmar identidad. */
  setEnabled: (next: boolean) => Promise<{ ok: boolean; message?: string }>;
};

const AppLockContext = createContext<AppLockContextValue | null>(null);

export const authenticateDevice = async (promptMessage: string) => {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Cancelar',
    // Permite el PIN/patron del telefono si la huella no funciona.
    disableDeviceFallback: false,
  });
  return result.success;
};

export function AppLockProvider({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const [enabled, setEnabledState] = useState(false);
  const [loaded, setLoaded] = useState(Platform.OS === 'web');
  const [locked, setLocked] = useState(false);
  const backgroundAtRef = useRef<number | null>(null);
  const authenticatingRef = useRef(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void SecureStore.getItemAsync(STORAGE_KEY)
      .then((value) => {
        const isEnabled = value === 'true';
        setEnabledState(isEnabled);
        // Arranque en frio: si estaba activado, se parte bloqueado.
        setLocked(isEnabled);
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const subscription = AppState.addEventListener('change', (state) => {
      // El dialogo de huella puede cambiar el estado de la app: se ignora.
      if (authenticatingRef.current) return;

      if (state === 'background') {
        backgroundAtRef.current = Date.now();
      } else if (state === 'active' && backgroundAtRef.current !== null) {
        const awayMs = Date.now() - backgroundAtRef.current;
        backgroundAtRef.current = null;
        if (awayMs >= LOCK_AFTER_MS) setLocked(true);
      }
    });

    return () => subscription.remove();
  }, [enabled]);

  const unlock = useCallback(async () => {
    if (authenticatingRef.current) return;
    authenticatingRef.current = true;
    try {
      if (await authenticateDevice('Desbloquear Tracker-Myss')) {
        setLocked(false);
      }
    } finally {
      // Pequena espera para que el cambio de estado del dialogo no cuente
      // como "volver a la app".
      setTimeout(() => {
        authenticatingRef.current = false;
      }, 500);
    }
  }, []);

  const setEnabled = useCallback(async (next: boolean) => {
    if (Platform.OS === 'web') {
      return { ok: false, message: 'No disponible en la versión web.' };
    }

    if (next) {
      const securityLevel = await LocalAuthentication.getEnrolledLevelAsync();
      if (securityLevel === LocalAuthentication.SecurityLevel.NONE) {
        return {
          ok: false,
          message:
            'Primero configura una huella, rostro o PIN en los ajustes del teléfono.',
        };
      }

      authenticatingRef.current = true;
      try {
        const confirmed = await authenticateDevice('Confirma para activar el bloqueo');
        if (!confirmed) return { ok: false };
      } finally {
        setTimeout(() => {
          authenticatingRef.current = false;
        }, 500);
      }
    }

    await SecureStore.setItemAsync(STORAGE_KEY, next ? 'true' : 'false');
    setEnabledState(next);
    if (!next) setLocked(false);
    return { ok: true };
  }, []);

  const handleSignOut = useCallback(async () => {
    await SecureStore.setItemAsync(STORAGE_KEY, 'false').catch(() => undefined);
    setEnabledState(false);
    setLocked(false);
    await signOut();
  }, [signOut]);

  // Sin sesion no hay nada que proteger (el login ya es la barrera).
  const showLock = loaded && enabled && locked && !!user;

  return (
    <AppLockContext.Provider value={{ enabled, setEnabled }}>
      {children}
      {showLock ? (
        <AppLockScreen onUnlock={unlock} onSignOut={handleSignOut} />
      ) : null}
    </AppLockContext.Provider>
  );
}

export const useAppLock = () => {
  const context = useContext(AppLockContext);
  if (!context) throw new Error('useAppLock debe usarse dentro de AppLockProvider');
  return context;
};
