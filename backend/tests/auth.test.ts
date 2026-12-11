import request from "supertest";
import { bearer, buildTestContext, type TestContext } from "./helpers";

describe("Auth API", () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = buildTestContext();
  });

  const validUser = { name: "Ananya Iyer", email: "ananya@example.com", password: "s3cretpass" };

  describe("POST /api/auth/register", () => {
    it("creates a user and returns a token without leaking the password hash", async () => {
      const res = await request(ctx.app).post("/api/auth/register").send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: "Ananya Iyer",
        email: "ananya@example.com",
        role: "user",
      });
      expect(JSON.stringify(res.body)).not.toContain("password");
    });

    it("normalises the email so registration is case-insensitive", async () => {
      await request(ctx.app).post("/api/auth/register").send(validUser).expect(201);

      const res = await request(ctx.app)
        .post("/api/auth/register")
        .send({ ...validUser, email: "ANANYA@Example.com" });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("EMAIL_TAKEN");
    });

    it("never lets a client register itself as an admin", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/register")
        .send({ ...validUser, role: "admin" });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("user");
    });

    it.each([
      [{ ...validUser, email: "not-an-email" }, "email"],
      [{ ...validUser, password: "short" }, "password"],
      [{ ...validUser, password: "          " }, "password"],
      [{ ...validUser, name: "" }, "name"],
      [{}, "name"],
    ])("rejects invalid input %#", async (body, field) => {
      const res = await request(ctx.app).post("/api/auth/register").send(body);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expect(res.body.error.details.map((d: { field: string }) => d.field)).toContain(field);
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      await request(ctx.app).post("/api/auth/register").send(validUser).expect(201);
    });

    it("returns a token and the user for valid credentials", async () => {
      const res = await request(ctx.app)
        .post("/api/auth/login")
        .send({ email: validUser.email, password: validUser.password });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe(validUser.email);
    });

    it.each([
      ["wrong password", { email: validUser.email, password: "wrong-password" }],
      ["unknown email", { email: "nobody@example.com", password: validUser.password }],
    ])("rejects %s with the same generic error", async (_label, body) => {
      const res = await request(ctx.app).post("/api/auth/login").send(body);

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
    });
  });

  describe("GET /api/auth/me", () => {
    it("returns the current user for a valid token", async () => {
      const reg = await request(ctx.app).post("/api/auth/register").send(validUser);

      const res = await request(ctx.app).get("/api/auth/me").set(bearer(reg.body.token));

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe(validUser.email);
    });

    it("rejects requests without a token", async () => {
      const res = await request(ctx.app).get("/api/auth/me");

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHENTICATED");
    });

    it("rejects a tampered token", async () => {
      const res = await request(ctx.app).get("/api/auth/me").set(bearer("not.a.jwt"));

      expect(res.status).toBe(401);
    });
  });

  it("returns a JSON 404 for unknown routes", async () => {
    const res = await request(ctx.app).get("/api/nope");

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
