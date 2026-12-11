import request from "supertest";
import { bearer, buildTestContext, createEvent, loginAsAdmin, registerUser, type TestContext } from "./helpers";

describe("GET /api/events/search", () => {
  let ctx: TestContext;
  let token: string;
  let ids: Record<string, number>;

  beforeEach(async () => {
    ctx = buildTestContext();
    const admin = (await loginAsAdmin(ctx)).token;
    token = (await registerUser(ctx.app)).token;

    const jazz = await createEvent(ctx.app, admin, {
      code: "GHAZAL",
      name: "Midnight Ghazal Session",
      venue: "Blue Frog Lounge, Mumbai",
      category: "concert",
      startsAt: "2030-01-10T21:00:00.000Z",
      price: 300,
    });
    const devcon = await createEvent(ctx.app, admin, {
      code: "DEVCON",
      name: "DevCon India 2030",
      venue: "India Expo Centre, Greater Noida",
      category: "conference",
      startsAt: "2030-02-15T09:00:00.000Z",
      price: 2500,
    });
    const derby = await createEvent(ctx.app, admin, {
      code: "DERBY",
      name: "Kolkata Derby",
      venue: "Salt Lake Stadium, Kolkata",
      category: "sports",
      startsAt: "2030-03-20T15:00:00.000Z",
      price: 800,
    });
    const hamlet = await createEvent(ctx.app, admin, {
      code: "TUGHLAQ",
      name: "Tughlaq",
      venue: "India Expo Centre Theatre, Greater Noida",
      category: "theatre",
      startsAt: "2030-01-02T19:00:00.000Z",
      price: 555.5,
    });
    ids = { jazz: jazz.id, devcon: devcon.id, derby: derby.id, hamlet: hamlet.id };
  });

  const search = (query: Record<string, string | number>) =>
    request(ctx.app).get("/api/events/search").query(query).set(bearer(token));

  const idsOf = (res: request.Response) => res.body.events.map((e: { id: number }) => e.id);

  it("requires authentication", async () => {
    await request(ctx.app).get("/api/events/search").expect(401);
  });

  it("returns every upcoming event, soonest first, when no filters are given", async () => {
    const res = await search({});

    expect(res.status).toBe(200);
    expect(idsOf(res)).toEqual([ids.hamlet, ids.jazz, ids.devcon, ids.derby]);
  });

  it("matches name case-insensitively and partially", async () => {
    expect(idsOf(await search({ name: "ghazal" }))).toEqual([ids.jazz]);
  });

  it("matches venue partially", async () => {
    expect(idsOf(await search({ venue: "expo" }))).toEqual([ids.hamlet, ids.devcon]);
  });

  it("filters by exact category", async () => {
    expect(idsOf(await search({ category: "sports" }))).toEqual([ids.derby]);
  });

  it("matches a free-text query against name, venue or code", async () => {
    expect(idsOf(await search({ q: "stadium" }))).toEqual([ids.derby]);
    expect(idsOf(await search({ q: "devcon" }))).toEqual([ids.devcon]);
  });

  it("filters by an inclusive date range", async () => {
    const res = await search({ from: "2030-01-10T21:00:00.000Z", to: "2030-02-15T09:00:00.000Z" });

    expect(idsOf(res)).toEqual([ids.jazz, ids.devcon]);
  });

  it("filters by an inclusive price range", async () => {
    expect(idsOf(await search({ minPrice: 300, maxPrice: 800 }))).toEqual([
      ids.hamlet,
      ids.jazz,
      ids.derby,
    ]);
  });

  it("combines filters with AND semantics", async () => {
    expect(idsOf(await search({ venue: "expo", maxPrice: 1000 }))).toEqual([ids.hamlet]);
  });

  it("excludes events that have already started unless an earlier 'from' is requested", async () => {
    ctx.clock.set(new Date("2030-01-05T00:00:00.000Z")); // Tughlaq is now in the past

    expect(idsOf(await search({}))).not.toContain(ids.hamlet);
    expect(idsOf(await search({ from: "2030-01-01T00:00:00.000Z" }))).toContain(ids.hamlet);
  });

  it("treats LIKE wildcards in search text literally", async () => {
    expect(idsOf(await search({ name: "%" }))).toEqual([]);
  });

  it.each([
    [{ category: "opera" }, "category"],
    [{ from: "yesterday" }, "from"],
    [{ minPrice: -5 }, "minPrice"],
    [{ minPrice: 100, maxPrice: 10 }, "maxPrice"],
    [{ from: "2030-03-01T00:00:00Z", to: "2030-02-01T00:00:00Z" }, "to"],
  ])("rejects invalid filters %#", async (query, field) => {
    const res = await search(query);

    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { field: string }) => d.field)).toContain(field);
  });
});
