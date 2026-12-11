import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { tokenStore } from "../api/client";
import { authApi } from "../api/endpoints";
import type { AuthResponse, User } from "../api/types";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

export interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

/** Restores the session from a stored token on load and exposes login/register/logout. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() => (tokenStore.get() ? "loading" : "anonymous"));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus("anonymous");
  }, []);

  useEffect(() => {
    if (tokenStore.get()) {
      authApi
        .me()
        .then((me) => {
          setUser(me);
          setStatus("authenticated");
        })
        .catch(logout);
    }
    // If any request is rejected as unauthenticated (e.g. expired token), drop the session.
    return tokenStore.onUnauthorized(logout);
  }, [logout]);

  const startSession = useCallback(({ token, user }: AuthResponse) => {
    tokenStore.set(token);
    setUser(user);
    setStatus("authenticated");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      login: async (email, password) => startSession(await authApi.login({ email, password })),
      register: async (name, email, password) => startSession(await authApi.register({ name, email, password })),
      logout,
    }),
    [user, status, startSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
