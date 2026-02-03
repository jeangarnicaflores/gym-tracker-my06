import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type LocalUser = {
  id: string;
  email?: string | null;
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
  signIn: (rut: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getSession();
      setUser(mapSessionUser(data.session?.user));
      setLoading(false);
    };

    init();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(mapSessionUser(session?.user));
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const normalizeRut = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/\./g, '')
      .replace(/-/g, '');

  const rutToEmail = (rut: string) => `${normalizeRut(rut)}@gym.local`;

  const mapSessionUser = (sessionUser?: { id: string; email?: string | null }) =>
    sessionUser
      ? {
          id: sessionUser.id,
          email: sessionUser.email ?? null,
          rut: sessionUser.email ? sessionUser.email.split('@')[0] : null,
        }
      : null;

  const signIn = async (rut: string, password: string) => {
    const email = rutToEmail(rut);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { error };
    }

    setUser(mapSessionUser(data.user ?? undefined));
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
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
