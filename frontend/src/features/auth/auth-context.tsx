"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { changePassword, login as apiLogin, logout as apiLogout, me, signup as apiSignup, type User } from "@/lib/api/auth";

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<User>;
  signup: (payload: Record<string, string>) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  updatePassword: (payload: { current_password?: string; new_password: string }) => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const u = await me();
      setUser(u);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      refresh,
      async login(loginId, password) {
        const res = await apiLogin(loginId, password);
        setUser(res.user);
        return res.user;
      },
      async signup(payload) {
        const res = await apiSignup(payload);
        setUser(res.user);
        return res.user;
      },
      async logout() {
        await apiLogout();
        setUser(null);
      },
      async updatePassword(payload) {
        await changePassword(payload);
        await refresh();
      },
    }),
    [user, loading, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
