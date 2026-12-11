import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { errorHandler } from "../src/http/middleware/errorHandler";
import { bearer, buildTestContext } from "./helpers";

describe("API robustness", () => {
  it("answers malformed JSON with a 400 instead of crashing", async () => {
    const { app } = buildTestContext();

    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });

  it("hides internal error details behind a generic 500", async () => {
    const app = express();
    app.get("/boom", () => {
      throw new Error("database password is hunter2");
    });
    app.use(errorHandler);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await request(app).get("/boom");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
    spy.mockRestore();
  });

  it("rejects an expired token", async () => {
    const { app } = buildTestContext();
    const expired = jwt.sign({ role: "user" }, "test-secret", { subject: "1", expiresIn: -10 });

    const res = await request(app).get("/api/auth/me").set(bearer(expired));

    expect(res.status).toBe(401);
  });

  it("rejects a token signed with a different secret", async () => {
    const { app } = buildTestContext();
    const forged = jwt.sign({ role: "admin" }, "attacker-secret", { subject: "1" });

    const res = await request(app).get("/api/events").set(bearer(forged));

    expect(res.status).toBe(401);
  });

  it("rejects a token for a user that no longer exists", async () => {
    const { app } = buildTestContext();
    const orphan = jwt.sign({ role: "user" }, "test-secret", { subject: "424242" });

    await request(app).get("/api/auth/me").set(bearer(orphan)).expect(401);
  });

  it("exposes a health check", async () => {
    const { app } = buildTestContext();

    await request(app).get("/api/health").expect(200, { status: "ok" });
  });
});
