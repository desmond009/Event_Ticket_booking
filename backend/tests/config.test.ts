import { loadConfig } from "../src/config";

describe("loadConfig", () => {
  it("provides sensible development defaults", () => {
    const config = loadConfig({});

    expect(config).toMatchObject({
      port: 4000,
      databaseFile: "./data/events.db",
      jwtExpiresIn: "12h",
      corsOrigin: "http://localhost:5173",
    });
    expect(config.jwtSecret).toEqual(expect.any(String));
  });

  it("reads values from the environment", () => {
    const config = loadConfig({
      PORT: "8080",
      DATABASE_FILE: "/tmp/x.db",
      JWT_SECRET: "a-very-long-production-secret-value",
      JWT_EXPIRES_IN: "1h",
      CORS_ORIGIN: "https://tickets.example.com",
    });

    expect(config).toEqual({
      port: 8080,
      databaseFile: "/tmp/x.db",
      jwtSecret: "a-very-long-production-secret-value",
      jwtExpiresIn: "1h",
      corsOrigin: "https://tickets.example.com",
    });
  });

  it("refuses to start in production without an explicit JWT secret", () => {
    expect(() => loadConfig({ NODE_ENV: "production" })).toThrow(/JWT_SECRET/);
  });

  it("rejects a non-numeric port", () => {
    expect(() => loadConfig({ PORT: "abc" })).toThrow(/PORT/);
  });
});
