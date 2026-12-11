import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

/**
 * For /login and /register. Once the visitor is signed in they are sent to the
 * page that originally bounced them to login (set by RequireAuth), or home.
 */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status !== "authenticated") return <>{children}</>;
  const from = (location.state as { from?: string } | null)?.from;
  return <Navigate to={from ?? "/"} replace />;
}
