import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { User } from "../api/types";
import { AuthContext, type AuthContextValue } from "../auth/AuthContext";

export const regularUser: User = { id: 1, name: "Aarav", email: "aarav@example.com", role: "user" };
export const adminUser: User = { id: 2, name: "Priya", email: "priya@example.com", role: "admin" };

export function authValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: null,
    status: "anonymous",
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  };
}

/** Renders `routes` inside a router at `path`, with a probe route for each redirect target. */
export function renderAt(path: string, routes: ReactNode, auth: AuthContextValue) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          {routes}
          <Route path="/login" element={<p>login page</p>} />
          <Route path="/" element={<p>home page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}
