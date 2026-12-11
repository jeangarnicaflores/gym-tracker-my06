import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { supabase } from '@/lib/supabase';
import {
  clearSessionActivity,
  isSessionExpiredByInactivity,
  markSessionActive,
} from '@/lib/sessionInactivity';

type ProfileRow = {
  email: string;
  rut: string | null;
  nombre: string | null;
  edad: number | null;
  sexo: string | null;
  peso_kg: number | null;
  altura_cm: number | null;
};

type SessionUser = {
  id: string;
  email?: string | null;
  new_email?: string | null;
  user_metadata?: Record<string, unknown> | null;
};

export type SignUpInput = {
  email: string;
  password: string;
  nombre: string;
  rut: string;
  edad: number | null;
  sexo: string | null;
  peso_kg: number | null;
  altura_cm: number | null;
};

type ProfileFields = Omit<ProfileRow, 'email'>;

const PROFILE_FIELDS: (keyof ProfileFields)[] = [
  'rut',
  'nombre',
  'edad',
  'sexo',
  'peso_kg',
  'altura_cm',
];

// Datos de perfil guardados en user_metadata al registrarse. Se usan para
// completar `profiles` cuando la cuenta requiere confirmar el correo y no hubo
// sesion en el momento del registro.
const getProfileFromMetadata = (
  metadata?: Record<string, unknown> | null
): Partial<ProfileFields> => {
  if (!metadata) return {};

  const result: Partial<ProfileFields> = {};
  for (const field of PROFILE_FIELDS) {
    const value = metadata[field];
    if (typeof value === 'string' || typeof value === 'number') {
      (result as Record<string, unknown>)[field] = value;
    }
  }
  return result;
};

export type LocalUser = {
  id: string;
  email?: string | null;
  pending_email?: string | null;
  rut?: string | null;
  nombre?: string | null;
  edad?: number | null;
  sexo?: string | null;
  peso_kg?: number | null;
  altura_cm?: number | null;
};

interface AuthContextType {
  user: LocalUser | null;
  loading: boolean;
  signIn: (identifier: string, password: string) => Promise<{ error: any }>;
  signUp: (
    input: SignUpInput
  ) => Promise<{ error: any; needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const enableDevSignup = process.env.EXPO_PUBLIC_ENABLE_DEV_SIGNUP === 'true';

const normalizeValue = (value: string) =>
  value.trim().toLowerCase().replace(/\./g, '').replace(/-/g, '');

const isEmailIdentifier = (value: string) => value.includes('@');

const rutToEmail = (rut: string) => `${normalizeValue(rut)}@gym.local`;

const getRutFromLocalEmail = (email?: string | null) => {
  if (!email) {
    return null;
  }

  const normalizedEmail = normalizeValue(email);

  if (!normalizedEmail.endsWith('@gymlocal')) {
    return null;
  }

  return normalizedEmail.split('@')[0] ?? null;
};

const buildLocalUser = (
  sessionUser: SessionUser,
  profile: ProfileRow | null,
  fallbackRut?: string | null
): LocalUser => ({
  id: sessionUser.id,
  email: sessionUser.email ?? profile?.email ?? null,
  pending_email: sessionUser.new_email ?? null,
  rut: profile?.rut ?? fallbackRut ?? getRutFromLocalEmail(sessionUser.email),
  nombre: profile?.nombre ?? null,
  edad: profile?.edad ?? null,
  sexo: profile?.sexo ?? null,
  peso_kg: profile?.peso_kg ?? null,
  altura_cm: profile?.altura_cm ?? null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [loading, setLoading] = useState(true);

  const syncUserFromSession = async (
    sessionUser?: SessionUser | null,
    fallbackRut?: string | null
  ) => {
    if (!sessionUser?.id) {
      setUser(null);
      return;
    }

    const { data: profileData } = await supabase
      .from('profiles')
      .select('email, rut, nombre, edad, sexo, peso_kg, altura_cm')
      .eq('user_id', sessionUser.id)
      .maybeSingle();

    const storedProfile = (profileData as ProfileRow | null) ?? null;

    // Completa solo los campos vacios con lo que el usuario ingreso al
    // registrarse; nunca pisa datos que ya existen en `profiles`.
    const metadataProfile = getProfileFromMetadata(sessionUser.user_metadata);
    const missingFromProfile: Partial<ProfileFields> = {};
    for (const field of PROFILE_FIELDS) {
      const value = metadataProfile[field];
      if (value !== undefined && (storedProfile?.[field] ?? null) === null) {
        (missingFromProfile as Record<string, unknown>)[field] = value;
      }
    }

    const profile: ProfileRow | null =
      storedProfile || Object.keys(missingFromProfile).length > 0
        ? ({
            email: storedProfile?.email ?? sessionUser.email ?? '',
            rut: null,
            nombre: null,
            edad: null,
            sexo: null,
            peso_kg: null,
            altura_cm: null,
            ...storedProfile,
            ...missingFromProfile,
          } as ProfileRow)
        : null;

    const nextUser = buildLocalUser(sessionUser, profile, fallbackRut);
    const profileEmail =
      nextUser.email ??
      profile?.email ??
      (nextUser.rut ? rutToEmail(nextUser.rut) : `${sessionUser.id}@gym.local`);

    await supabase.from('profiles').upsert(
      {
        user_id: sessionUser.id,
        email: profileEmail,
        rut: nextUser.rut ?? null,
        ...missingFromProfile,
      },
      { onConflict: 'user_id' }
    );

    setUser(nextUser);
  };

  const refreshUser = async () => {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      // Sesion guardada invalida (p. ej. refresh token revocado o de otro
      // proyecto): se limpia solo en el dispositivo y se vuelve al login.
      await supabase.auth.signOut({ scope: 'local' });
      await syncUserFromSession(null);
      return;
    }

    await syncUserFromSession(data.session?.user ?? null);
  };

  useEffect(() => {
    const init = async () => {
      try {
        if (await isSessionExpiredByInactivity()) {
          await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
          await clearSessionActivity();
        }
        await refreshUser();
        await markSessionActive();
      } catch {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    void init();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        await syncUserFromSession(session?.user ?? null);
      }
    );

    // Cada vez que se vuelve a la app cuenta como actividad.
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void markSessionActive();
    });

    return () => {
      authListener.subscription.unsubscribe();
      appStateSubscription.remove();
    };
  }, []);

  const signIn = async (identifier: string, password: string) => {
    const normalizedIdentifier = normalizeValue(identifier);
    const email = isEmailIdentifier(identifier)
      ? identifier.trim().toLowerCase()
      : rutToEmail(normalizedIdentifier);

    const fallbackRut = isEmailIdentifier(identifier)
      ? null
      : normalizedIdentifier;

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!error) {
      await syncUserFromSession(data.user ?? null, fallbackRut);
      return { error: null };
    }

    if (!enableDevSignup || isEmailIdentifier(identifier)) {
      return { error };
    }

    const shouldTrySignup =
      error.message.toLowerCase().includes('invalid login credentials') ||
      error.message.toLowerCase().includes('email not confirmed') ||
      error.message.toLowerCase().includes('user not found');

    if (!shouldTrySignup) {
      return { error };
    }

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (signUpError) {
      return { error: signUpError };
    }

    const signedUser = signUpData.user ?? data.user ?? null;

    await syncUserFromSession(signedUser, fallbackRut);

    if (!signUpData.session) {
      const retrySignIn = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (retrySignIn.error) {
        return { error: retrySignIn.error };
      }

      await syncUserFromSession(retrySignIn.data.user ?? null, fallbackRut);
    }

    return { error: null };
  };

  const signUp = async (input: SignUpInput) => {
    const email = input.email.trim().toLowerCase();
    const profileData: ProfileFields = {
      rut: normalizeValue(input.rut),
      nombre: input.nombre.trim(),
      edad: input.edad,
      sexo: input.sexo,
      peso_kg: input.peso_kg,
      altura_cm: input.altura_cm,
    };

    const { data, error } = await supabase.auth.signUp({
      email,
      password: input.password,
      options: { data: profileData },
    });

    if (error) {
      return { error, needsConfirmation: false };
    }

    // Supabase responde sin error y sin identidades cuando el correo ya esta
    // registrado (para no revelar cuentas existentes).
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      return {
        error: new Error('User already registered'),
        needsConfirmation: false,
      };
    }

    if (!data.session) {
      return { error: null, needsConfirmation: true };
    }

    await syncUserFromSession(data.user ?? null);
    return { error: null, needsConfirmation: false };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signUp, signOut, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
