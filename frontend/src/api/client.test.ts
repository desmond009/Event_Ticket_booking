import { ApiError, apiRequest, tokenStore } from "./client";

const jsonResponse = (status: number, body: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("apiRequest", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("sends JSON and the stored bearer token", async () => {
    tokenStore.set("abc.def.ghi");
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));

    const result = await apiRequest<{ ok: boolean }>("/events", { method: "POST", body: { a: 1 } });

    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/events");
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"a":1}');
    expect(init.headers).toMatchObject({
      "Content-Type": "application/json",
      Authorization: "Bearer abc.def.ghi",
    });
  });

  it("omits the Authorization header when logged out", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await apiRequest("/events");

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it("serialises query parameters, skipping empty values", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await apiRequest("/events/search", { query: { q: "jazz", category: "", minPrice: 10, to: undefined } });

    expect(fetchMock.mock.calls[0][0]).toBe("/api/events/search?q=jazz&minPrice=10");
  });

  it("resolves to undefined for 204 No Content", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(apiRequest("/events/1", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("turns the API error envelope into an ApiError", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, { error: { code: "INSUFFICIENT_SEATS", message: "Only 2 seat(s) available" } }),
    );

    const error = await apiRequest("/events/1/book").catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: "INSUFFICIENT_SEATS", message: "Only 2 seat(s) available" });
  });

  it("exposes field-level validation details", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, {
        error: { code: "VALIDATION_ERROR", message: "bad", details: [{ field: "email", message: "Invalid" }] },
      }),
    );

    const error = (await apiRequest("/auth/register").catch((e) => e)) as ApiError;

    expect(error.fieldErrors).toEqual({ email: "Invalid" });
  });

  it("reports network failures with a friendly message", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(apiRequest("/events")).rejects.toMatchObject({ code: "NETWORK_ERROR" });
  });

  it("clears the token and notifies listeners on 401", async () => {
    tokenStore.set("expired");
    const onUnauthorized = vi.fn();
    const unsubscribe = tokenStore.onUnauthorized(onUnauthorized);
    fetchMock.mockResolvedValue(jsonResponse(401, { error: { code: "UNAUTHENTICATED", message: "x" } }));

    await apiRequest("/bookings/me").catch(() => {});

    expect(tokenStore.get()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalled();
    unsubscribe();
  });
});
