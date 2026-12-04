
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/db';

interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  university: string;
  campus: string;
  city: string;
  degree: string;
  semester: number;
}

interface AuthContextValue {
  profile: Profile | null;
  loading: boolean;
  register: (input: RegisterInput) => Promise<{ ok: boolean; error?: string }>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (!error) setProfile(data);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        (async () => {
          await loadProfile(data.session!.user.id);
          setLoading(false);
        })();
      } else {
        setLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      (async () => {
        if (session?.user) {
          await loadProfile(session.user.id);
        } else {
          setProfile(null);
        }
        setLoading(false);
      })();
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const register = async (input: RegisterInput) => {
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: {
          full_name: input.fullName.trim(),
          university: input.university.trim(),
          campus: input.campus.trim(),
          city: input.city.trim(),
          degree: input.degree.trim(),
          semester: input.semester,
        },
      },
    });

    if (error) return { ok: false, error: error.message };

    if (!data.session) {
      return {
        ok: false,
        error: 'Account created but confirmation is required. Please check your email to verify your account.',
      };
    }

    await loadProfile(data.user!.id);
    return { ok: true };
  };

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) return { ok: false, error: error.message };

    await loadProfile(data.user.id);
    return { ok: true };
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());

    if (error) return { ok: false, error: error.message };

    return { ok: true };
  };

  const updatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) return { ok: false, error: error.message };

    return { ok: true };
  };

  const refreshProfile = async () => {
    const { data: session } = await supabase.auth.getSession();

    if (session.session?.user) {
      await loadProfile(session.session.user.id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        profile,
        loading,
        register,
        login,
        logout,
        resetPassword,
        updatePassword,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return ctx;
}
