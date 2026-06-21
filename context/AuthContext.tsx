import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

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

    const profile = (profileData as ProfileRow | null) ?? null;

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
      },
      { onConflict: 'user_id' }
    );

    setUser(nextUser);
  };

  const refreshUser = async () => {
    const { data } = await supabase.auth.getSession();
    await syncUserFromSession(data.session?.user ?? null);
  };

  useEffect(() => {
    const init = async () => {
      await refreshUser();
      setLoading(false);
    };

    void init();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        await syncUserFromSession(session?.user ?? null);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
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

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signOut, refreshUser }}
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
