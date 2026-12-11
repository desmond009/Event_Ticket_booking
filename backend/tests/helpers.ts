import request from "supertest";
import type { Express } from "express";
import { createApp } from "../src/http/app";
import { openDatabase, type Database } from "../src/db/database";
import { FixedClock } from "../src/domain/clock";
import { UserRepository } from "../src/repositories/userRepository";
import { hashPassword } from "../src/services/passwordHasher";

/** "Now" for every test unless a test moves the clock explicitly. */
export const TEST_NOW = new Date("2030-01-01T10:00:00.000Z");

export interface TestContext {
  app: Express;
  db: Database;
  clock: FixedClock;
}

/** Builds a fully wired app backed by a fresh, isolated SQLite database. */
export function buildTestContext(now: Date = TEST_NOW): TestContext {
  const db = openDatabase(":memory:");
  const clock = new FixedClock(now);
  const app = createApp({
    db,
    clock,
    auth: { jwtSecret: "test-secret", jwtExpiresIn: "1h" },
  });
  return { app, db, clock };
}

let userCounter = 0;

/** Registers a regular user through the public API and returns its token. */
export async function registerUser(
  app: Express,
  overrides: Partial<{ name: string; email: string; password: string }> = {},
): Promise<{ token: string; userId: number; email: string }> {
  userCounter += 1;
  const body = {
    name: overrides.name ?? `User ${userCounter}`,
    email: overrides.email ?? `user${userCounter}@example.com`,
    password: overrides.password ?? "password123",
  };
  const res = await request(app).post("/api/auth/register").send(body).expect(201);
  return { token: res.body.token, userId: res.body.user.id, email: body.email };
}

/** Admins cannot self-register, so they are inserted directly, then log in via the API. */
export async function loginAsAdmin(ctx: TestContext): Promise<{ token: string }> {
  userCounter += 1;
  const email = `admin${userCounter}@example.com`;
  new UserRepository(ctx.db).create({
    name: "Admin",
    email,
    passwordHash: await hashPassword("adminpass123"),
    role: "admin",
  });
  const res = await request(ctx.app)
    .post("/api/auth/login")
    .send({ email, password: "adminpass123" })
    .expect(200);
  return { token: res.body.token };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

let eventCounter = 0;

/** A valid event payload one month after TEST_NOW; override any field per test. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  eventCounter += 1;
  return {
    code: `EVT-${eventCounter}`,
    name: `Test Event ${eventCounter}`,
    venue: "NSCI Dome, Mumbai",
    category: "concert",
    startsAt: "2030-02-01T19:30:00.000Z",
    price: 499,
    seatsAvailable: 100,
    description: "Ek yaadgaar shaam",
    ...overrides,
  };
}

/** Creates an event as the given admin and returns the API representation. */
export async function createEvent(
  app: Express,
  adminToken: string,
  overrides: Record<string, unknown> = {},
) {
  const res = await request(app)
    .post("/api/events")
    .set(bearer(adminToken))
    .send(eventPayload(overrides))
    .expect(201);
  return res.body.event;
}
