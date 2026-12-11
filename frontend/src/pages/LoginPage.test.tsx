import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route } from "react-router-dom";
import { ApiError } from "../api/client";
import { authValue, renderAt } from "../test/renderWithAuth";
import { LoginPage } from "./LoginPage";

const loginRoute = <Route path="/signin" element={<LoginPage />} />;

describe("LoginPage", () => {
  it("logs in with the entered credentials and goes to the events page", async () => {
    const login = vi.fn().mockResolvedValue(undefined);
    renderAt("/signin", loginRoute, authValue({ login }));

    await userEvent.type(screen.getByLabelText(/email/i), "aarav@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "s3cretpass");
    await userEvent.click(screen.getByRole("button", { name: /log in/i }));

    expect(login).toHaveBeenCalledWith("aarav@example.com", "s3cretpass");
    expect(await screen.findByText("home page")).toBeInTheDocument();
  });

  it("shows the server's error when credentials are wrong", async () => {
    const login = vi
      .fn()
      .mockRejectedValue(new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password"));
    renderAt("/signin", loginRoute, authValue({ login }));

    await userEvent.type(screen.getByLabelText(/email/i), "aarav@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "nope-nope");
    await userEvent.click(screen.getByRole("button", { name: /log in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });
});
