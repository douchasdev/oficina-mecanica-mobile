import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as authRepository from '../database/repositories/authRepository';
import type { RegisterInput } from '../database/repositories/authRepository';
import { saveSession, loadSession, clearSession } from '../storage/session';
import type { User } from '../types';

/**
 * Gerenciamento de estado global de autenticação (RT3 / RF1).
 * Combina SQLite (persistência) + AsyncStorage (sessão).
 */

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restaura sessão ao abrir o app.
  useEffect(() => {
    (async () => {
      try {
        const userId = await loadSession();
        if (userId) {
          const restored = await authRepository.findById(userId);
          if (restored) setUser(restored);
          else await clearSession();
        }
      } catch {
        // falha silenciosa: segue como deslogado
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const logged = await authRepository.login(email, password);
    await saveSession(logged.id);
    setUser(logged);
  }, []);

  const signUp = useCallback(async (input: RegisterInput) => {
    const created = await authRepository.register(input);
    await saveSession(created.id);
    setUser(created);
  }, []);

  const signOut = useCallback(async () => {
    await clearSession();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return ctx;
}
