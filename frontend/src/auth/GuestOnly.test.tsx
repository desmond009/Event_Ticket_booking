import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthContext } from "./AuthContext";
import { GuestOnly } from "./GuestOnly";
import { authValue, regularUser } from "../test/renderWithAuth";

const renderLogin = (state: unknown, auth = authValue()) =>
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[{ pathname: "/login", state }]}>
        <Routes>
          <Route path="/login" element={<GuestOnly><p>login form</p></GuestOnly>} />
          <Route path="/" element={<p>home page</p>} />
          <Route path="/bookings" element={<p>bookings page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );

describe("GuestOnly", () => {
  it("shows the page to anonymous visitors", () => {
    renderLogin(null);
    expect(screen.getByText("login form")).toBeInTheDocument();
  });

  it("sends a signed-in user back to the page they originally wanted", () => {
    renderLogin({ from: "/bookings" }, authValue({ status: "authenticated", user: regularUser }));
    expect(screen.getByText("bookings page")).toBeInTheDocument();
  });

  it("falls back to the home page", () => {
    renderLogin(null, authValue({ status: "authenticated", user: regularUser }));
    expect(screen.getByText("home page")).toBeInTheDocument();
  });
});
