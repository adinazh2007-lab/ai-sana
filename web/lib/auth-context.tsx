"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, ApiError } from "./api";
import type { LoginInput, RegisterInput, UpdateProfileInput, UserProfile } from "./types";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<UserProfile>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const me = await api.me();
      setUser(me);
    } catch {
      setUser(null);
    }
  }, []);

  // Проверка текущей сессии при монтировании (httpOnly-кука недоступна скрипту
  // напрямую) - легитимный запрос данных на маунте, но линтер set-state-in-effect
  // не умеет отличать его от антипаттерна "setState в эффекте".
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const login = useCallback(
    async (input: LoginInput) => {
      await api.login(input);
      await refresh();
    },
    [refresh],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      await api.register(input);
      await refresh();
    },
    [refresh],
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (input: UpdateProfileInput) => {
    const updated = await api.updateMe(input);
    setUser(updated);
    return updated;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth должен использоваться внутри AuthProvider");
  return ctx;
}

export { ApiError };
