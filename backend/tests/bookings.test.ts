import request from "supertest";
import { bearer, buildTestContext, createEvent, loginAsAdmin, registerUser, type TestContext } from "./helpers";

describe("Bookings API", () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;
  let event: { id: number; seatsAvailable: number; price: number };

  beforeEach(async () => {
    ctx = buildTestContext();
    adminToken = (await loginAsAdmin(ctx)).token;
    userToken = (await registerUser(ctx.app)).token;
    event = await createEvent(ctx.app, adminToken, {
      price: 250.5,
      seatsAvailable: 10,
      startsAt: "2030-01-20T18:00:00.000Z",
    });
  });

  const book = (eventId: number, body: unknown, token = userToken) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set(bearer(token)).send(body as object);

  const seatsLeft = async (eventId = event.id) =>
    (await request(ctx.app).get(`/api/events/${eventId}`).set(bearer(adminToken))).body.event
      .seatsAvailable;

  describe("POST /api/events/:id/book", () => {
    it("creates a confirmed booking and decreases seats by the ticket count", async () => {
      const res = await book(event.id, { tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        id: expect.any(Number),
        eventId: event.id,
        tickets: 3,
        unitPrice: 250.5,
        totalPrice: 751.5,
        status: "confirmed",
        bookedAt: "2030-01-01T10:00:00.000Z",
        cancelledAt: null,
        canCancel: true,
      });
      expect(await seatsLeft()).toBe(7);
    });

    it("allows booking exactly the remaining seats", async () => {
      await book(event.id, { tickets: 10 }).expect(201);

      expect(await seatsLeft()).toBe(0);
    });

    it("locks in the ticket price at the time of booking", async () => {
      const res = await book(event.id, { tickets: 2 });
      await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ price: 9999 })
        .expect(200);

      const mine = await request(ctx.app).get("/api/bookings/me").set(bearer(userToken));

      expect(mine.body.bookings[0]).toMatchObject({ id: res.body.booking.id, totalPrice: 501 });
    });

    it.each([
      ["zero", { tickets: 0 }],
      ["negative", { tickets: -2 }],
      ["fractional", { tickets: 1.5 }],
      ["a string", { tickets: "2" }],
      ["missing", {}],
    ])("rejects a %s ticket count and leaves seats untouched", async (_label, body) => {
      const res = await book(event.id, body);

      expect(res.status).toBe(400);
      expect(res.body.error.details[0].field).toBe("tickets");
      expect(await seatsLeft()).toBe(10);
    });

    it("rejects more tickets than seats available and leaves seats untouched", async () => {
      const res = await book(event.id, { tickets: 11 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("INSUFFICIENT_SEATS");
      expect(res.body.error.message).toMatch(/10/);
      expect(await seatsLeft()).toBe(10);
    });

    it("rejects booking a sold-out event", async () => {
      await book(event.id, { tickets: 10 }).expect(201);

      const res = await book(event.id, { tickets: 1 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("INSUFFICIENT_SEATS");
    });

    it.each([
      ["at the exact start time", "2030-01-20T18:00:00.000Z"],
      ["after it started", "2030-01-21T00:00:00.000Z"],
    ])("rejects booking an event %s", async (_label, now) => {
      ctx.clock.set(new Date(now));

      const res = await book(event.id, { tickets: 1 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("EVENT_ALREADY_STARTED");
      expect(await seatsLeft()).toBe(10);
    });

    it("returns 404 for an unknown event and 401 when anonymous", async () => {
      await book(9999, { tickets: 1 }).expect(404);
      await request(ctx.app).post(`/api/events/${event.id}/book`).send({ tickets: 1 }).expect(401);
    });
  });

  describe("POST /api/events/:id/add-seats", () => {
    const addSeats = (body: unknown, token = adminToken, id = event.id) =>
      request(ctx.app).post(`/api/events/${id}/add-seats`).set(bearer(token)).send(body as object);

    it("lets an admin add seats to an event", async () => {
      const res = await addSeats({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(60);
    });

    it("re-opens a sold-out event for booking", async () => {
      await book(event.id, { tickets: 10 }).expect(201);
      await addSeats({ seats: 2 }).expect(200);

      await book(event.id, { tickets: 2 }).expect(201);
    });

    it.each([{ seats: 0 }, { seats: -5 }, { seats: 2.5 }, {}])(
      "rejects an invalid seat count %#",
      async (body) => {
        const res = await addSeats(body);

        expect(res.status).toBe(400);
        expect(await seatsLeft()).toBe(10);
      },
    );

    it("is admin only and 404s for unknown events", async () => {
      await addSeats({ seats: 5 }, userToken).expect(403);
      await addSeats({ seats: 5 }, adminToken, 9999).expect(404);
    });
  });

  describe("GET /api/bookings/me", () => {
    it("lists only the caller's bookings, newest first, with event details", async () => {
      const other = await registerUser(ctx.app);
      await book(event.id, { tickets: 1 }, other.token).expect(201);
      const first = await book(event.id, { tickets: 1 });
      ctx.clock.set(new Date("2030-01-02T10:00:00.000Z"));
      const second = await book(event.id, { tickets: 2 });

      const res = await request(ctx.app).get("/api/bookings/me").set(bearer(userToken));

      expect(res.status).toBe(200);
      expect(res.body.bookings.map((b: { id: number }) => b.id)).toEqual([
        second.body.booking.id,
        first.body.booking.id,
      ]);
      expect(res.body.bookings[0].event).toMatchObject({
        id: event.id,
        name: expect.any(String),
        venue: "NSCI Dome, Mumbai",
        startsAt: "2030-01-20T18:00:00.000Z",
      });
    });

    it("requires authentication", async () => {
      await request(ctx.app).get("/api/bookings/me").expect(401);
    });
  });

  describe("POST /api/bookings/:id/cancel", () => {
    let bookingId: number;

    beforeEach(async () => {
      bookingId = (await book(event.id, { tickets: 4 })).body.booking.id;
    });

    const cancel = (token = userToken, id = bookingId) =>
      request(ctx.app).post(`/api/bookings/${id}/cancel`).set(bearer(token));

    it("cancels the booking and returns its tickets to the event", async () => {
      ctx.clock.set(new Date("2030-01-05T08:00:00.000Z"));

      const res = await cancel();

      expect(res.status).toBe(200);
      expect(res.body.booking).toMatchObject({
        id: bookingId,
        status: "cancelled",
        cancelledAt: "2030-01-05T08:00:00.000Z",
        canCancel: false,
      });
      expect(await seatsLeft()).toBe(10);
    });

    it("cannot be cancelled twice", async () => {
      await cancel().expect(200);

      const res = await cancel();

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("BOOKING_ALREADY_CANCELLED");
      expect(await seatsLeft()).toBe(10);
    });

    it("only the user who made the booking may cancel it — not other users, not admins", async () => {
      const stranger = await registerUser(ctx.app);

      await cancel(stranger.token).expect(403);
      await cancel(adminToken).expect(403);
      expect(await seatsLeft()).toBe(6);
    });

    it("cannot be cancelled once the event has started", async () => {
      ctx.clock.set(new Date("2030-01-20T18:00:00.000Z"));

      const res = await cancel();

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("EVENT_ALREADY_STARTED");
      expect(await seatsLeft()).toBe(6);
    });

    it("reports canCancel=false in the listing once the event has started", async () => {
      ctx.clock.set(new Date("2030-01-21T00:00:00.000Z"));

      const res = await request(ctx.app).get("/api/bookings/me").set(bearer(userToken));

      expect(res.body.bookings[0]).toMatchObject({ status: "confirmed", canCancel: false });
    });

    it.each(["9999", "abc"])("returns 404 for unknown booking %s", async (id) => {
      await request(ctx.app).post(`/api/bookings/${id}/cancel`).set(bearer(userToken)).expect(404);
    });
  });

  it("removes an event's bookings when the event is deleted", async () => {
    await book(event.id, { tickets: 1 }).expect(201);
    await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(adminToken)).expect(204);

    const res = await request(ctx.app).get("/api/bookings/me").set(bearer(userToken));

    expect(res.body.bookings).toEqual([]);
  });
});
