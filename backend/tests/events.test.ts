import request from "supertest";
import {
  bearer,
  buildTestContext,
  createEvent,
  eventPayload,
  loginAsAdmin,
  registerUser,
  type TestContext,
} from "./helpers";

describe("Events API", () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = buildTestContext();
    adminToken = (await loginAsAdmin(ctx)).token;
    userToken = (await registerUser(ctx.app)).token;
  });

  describe("POST /api/events", () => {
    it("lets an admin create an event with every required attribute", async () => {
      const payload = eventPayload({ code: "rock-2030" });

      const res = await request(ctx.app).post("/api/events").set(bearer(adminToken)).send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toEqual({
        id: expect.any(Number),
        code: "ROCK-2030",
        name: payload.name,
        venue: "NSCI Dome, Mumbai",
        category: "concert",
        startsAt: "2030-02-01T19:30:00.000Z",
        price: 499,
        seatsAvailable: 100,
        description: "Ek yaadgaar shaam",
      });
    });

    it("rejects regular users with 403", async () => {
      const res = await request(ctx.app).post("/api/events").set(bearer(userToken)).send(eventPayload());

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("rejects anonymous requests with 401", async () => {
      await request(ctx.app).post("/api/events").send(eventPayload()).expect(401);
    });

    it("rejects a duplicate event code, ignoring case", async () => {
      await createEvent(ctx.app, adminToken, { code: "DUP-1" });

      const res = await request(ctx.app)
        .post("/api/events")
        .set(bearer(adminToken))
        .send(eventPayload({ code: "dup-1" }));

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("DUPLICATE_EVENT_CODE");
      expect(res.body.error.message).toMatch(/DUP-1/);
    });

    it.each([
      ["unknown category", { category: "opera-on-ice" }, "category"],
      ["negative price", { price: -1 }, "price"],
      ["price with more than 2 decimals", { price: 10.999 }, "price"],
      ["fractional seats", { seatsAvailable: 2.5 }, "seatsAvailable"],
      ["negative seats", { seatsAvailable: -3 }, "seatsAvailable"],
      ["invalid date", { startsAt: "next tuesday" }, "startsAt"],
      ["missing name", { name: undefined }, "name"],
      ["blank code", { code: "  " }, "code"],
    ])("rejects %s", async (_label, overrides, field) => {
      const res = await request(ctx.app)
        .post("/api/events")
        .set(bearer(adminToken))
        .send(eventPayload(overrides));

      expect(res.status).toBe(400);
      expect(res.body.error.details.map((d: { field: string }) => d.field)).toContain(field);
    });

    it("rejects an event scheduled in the past", async () => {
      const res = await request(ctx.app)
        .post("/api/events")
        .set(bearer(adminToken))
        .send(eventPayload({ startsAt: "2029-12-31T10:00:00.000Z" }));

      expect(res.status).toBe(400);
      expect(res.body.error.details[0].field).toBe("startsAt");
    });
  });

  describe("GET /api/events", () => {
    it("requires authentication", async () => {
      await request(ctx.app).get("/api/events").expect(401);
    });

    it("lists only upcoming events, soonest first", async () => {
      const later = await createEvent(ctx.app, adminToken, { startsAt: "2030-03-01T10:00:00.000Z" });
      const sooner = await createEvent(ctx.app, adminToken, { startsAt: "2030-01-15T10:00:00.000Z" });
      const startsInAnHour = await createEvent(ctx.app, adminToken, {
        startsAt: "2030-01-01T11:00:00.000Z",
      });

      ctx.clock.set(new Date("2030-01-01T12:00:00.000Z")); // startsInAnHour has now begun

      const res = await request(ctx.app).get("/api/events").set(bearer(userToken));

      expect(res.status).toBe(200);
      expect(res.body.events.map((e: { id: number }) => e.id)).toEqual([sooner.id, later.id]);
      expect(res.body.events.map((e: { id: number }) => e.id)).not.toContain(startsInAnHour.id);
    });
  });

  describe("GET /api/events/:id", () => {
    it("returns a single event", async () => {
      const event = await createEvent(ctx.app, adminToken);

      const res = await request(ctx.app).get(`/api/events/${event.id}`).set(bearer(userToken));

      expect(res.status).toBe(200);
      expect(res.body.event).toEqual(event);
    });

    it.each(["9999", "abc"])("returns 404 for unknown id %s", async (id) => {
      const res = await request(ctx.app).get(`/api/events/${id}`).set(bearer(userToken));

      expect(res.status).toBe(404);
    });
  });

  describe("PUT /api/events/:id", () => {
    it("updates only the supplied fields", async () => {
      const event = await createEvent(ctx.app, adminToken);

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ name: "Renamed", price: 750 });

      expect(res.status).toBe(200);
      expect(res.body.event).toEqual({ ...event, name: "Renamed", price: 750 });
    });

    it("allows an event to keep its own code", async () => {
      const event = await createEvent(ctx.app, adminToken, { code: "KEEP-ME" });

      await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ code: "keep-me", venue: "Shanmukhananda Hall, Mumbai" })
        .expect(200);
    });

    it("rejects changing to a code owned by another event", async () => {
      await createEvent(ctx.app, adminToken, { code: "TAKEN" });
      const event = await createEvent(ctx.app, adminToken, { code: "MINE" });

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ code: "TAKEN" });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("DUPLICATE_EVENT_CODE");
    });

    it("rejects an empty update", async () => {
      const event = await createEvent(ctx.app, adminToken);

      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({});

      expect(res.status).toBe(400);
    });

    it("does not allow seats to be edited directly (use add-seats)", async () => {
      const event = await createEvent(ctx.app, adminToken);

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ seatsAvailable: 5000 });

      expect(res.status).toBe(400);
    });

    it("returns 404 for an unknown event and 403 for non-admins", async () => {
      const event = await createEvent(ctx.app, adminToken);

      await request(ctx.app).put("/api/events/9999").set(bearer(adminToken)).send({ name: "x" }).expect(404);
      await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(userToken)).send({ name: "x" }).expect(403);
    });
  });

  describe("DELETE /api/events/:id", () => {
    it("deletes an event", async () => {
      const event = await createEvent(ctx.app, adminToken);

      await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(adminToken)).expect(204);
      await request(ctx.app).get(`/api/events/${event.id}`).set(bearer(adminToken)).expect(404);
    });

    it("returns 404 for an unknown event and 403 for non-admins", async () => {
      const event = await createEvent(ctx.app, adminToken);

      await request(ctx.app).delete("/api/events/9999").set(bearer(adminToken)).expect(404);
      await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(userToken)).expect(403);
    });
  });
});
