import express, { type Express } from "express";
import cors from "cors";
import type { Database } from "../db/database";
import type { Clock } from "../domain/clock";
import { UserRepository } from "../repositories/userRepository";
import { AuthService } from "../services/authService";
import { TokenService, type TokenConfig } from "../services/tokenService";
import { authenticate } from "./middleware/authenticate";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { authRoutes } from "./routes/authRoutes";

export interface AppDependencies {
  db: Database;
  clock: Clock;
  auth: TokenConfig;
  corsOrigin?: string;
}

/**
 * Composition root: wires repositories, services and routes together.
 * Everything is injected so tests can supply an isolated DB and a fixed clock.
 */
export function createApp({ db, auth, corsOrigin }: AppDependencies): Express {
  const tokens = new TokenService(auth);
  const users = new UserRepository(db);
  const authService = new AuthService(users, tokens);
  const requireAuth = authenticate(tokens);

  const app = express();
  app.use(cors({ origin: corsOrigin ?? true }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api/auth", authRoutes(authService, requireAuth));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
