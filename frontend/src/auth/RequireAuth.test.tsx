import { screen } from "@testing-library/react";
import { Route } from "react-router-dom";
import { adminUser, authValue, regularUser, renderAt } from "../test/renderWithAuth";
import { RequireAuth } from "./RequireAuth";

const guarded = (adminOnly = false) => (
  <Route
    path="/secret"
    element={
      <RequireAuth adminOnly={adminOnly}>
        <p>secret content</p>
      </RequireAuth>
    }
  />
);

describe("RequireAuth", () => {
  it("redirects anonymous visitors to the login page", () => {
    renderAt("/secret", guarded(), authValue());

    expect(screen.getByText("login page")).toBeInTheDocument();
  });

  it("shows a loader while the session is being restored", () => {
    renderAt("/secret", guarded(), authValue({ status: "loading" }));

    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("renders the page for logged-in users", () => {
    renderAt("/secret", guarded(), authValue({ status: "authenticated", user: regularUser }));

    expect(screen.getByText("secret content")).toBeInTheDocument();
  });

  it("sends non-admins away from admin-only pages", () => {
    renderAt("/secret", guarded(true), authValue({ status: "authenticated", user: regularUser }));

    expect(screen.getByText("home page")).toBeInTheDocument();
  });

  it("lets admins into admin-only pages", () => {
    renderAt("/secret", guarded(true), authValue({ status: "authenticated", user: adminUser }));

    expect(screen.getByText("secret content")).toBeInTheDocument();
  });
});
