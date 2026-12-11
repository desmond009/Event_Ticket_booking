import { resolve } from "node:path";
import express, { type Express } from "express";
import cors from "cors";
import type { Database } from "../db/database";
import type { Clock } from "../domain/clock";
import { BookingRepository } from "../repositories/bookingRepository";
import { EventRepository } from "../repositories/eventRepository";
import { UserRepository } from "../repositories/userRepository";
import { AuthService } from "../services/authService";
import { BookingService } from "../services/bookingService";
import { EventService } from "../services/eventService";
import { TokenService, type TokenConfig } from "../services/tokenService";
import { authenticate } from "./middleware/authenticate";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { authRoutes } from "./routes/authRoutes";
import { bookingRoutes } from "./routes/bookingRoutes";
import { eventRoutes } from "./routes/eventRoutes";

export interface AppDependencies {
  db: Database;
  clock: Clock;
  auth: TokenConfig;
  corsOrigin?: string;
  /** Built SPA directory. When set, the API also serves the frontend (single-service deploy). */
  staticDir?: string;
}

/**
 * Composition root: wires repositories, services and routes together.
 * Everything is injected so tests can supply an isolated DB and a fixed clock.
 */
export function createApp({ db, clock, auth, corsOrigin, staticDir }: AppDependencies): Express {
  const tokens = new TokenService(auth);
  const users = new UserRepository(db);
  const authService = new AuthService(users, tokens);
  const eventRepository = new EventRepository(db);
  const eventService = new EventService(eventRepository, clock);
  const bookingService = new BookingService(db, eventRepository, new BookingRepository(db), clock);
  const requireAuth = authenticate(tokens);

  const app = express();
  app.use(cors({ origin: corsOrigin ?? true }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api/auth", authRoutes(authService, requireAuth));
  app.use("/api/events", requireAuth, eventRoutes(eventService, bookingService));
  app.use("/api/bookings", requireAuth, bookingRoutes(bookingService));

  if (staticDir) {
    const root = resolve(staticDir);
    app.use(express.static(root));
    // Client-side routes (/bookings, /admin, …) all load the SPA shell; /api stays JSON.
    app.get(/^(?!\/api(\/|$)).*/, (_req, res) => {
      res.sendFile("index.html", { root });
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
