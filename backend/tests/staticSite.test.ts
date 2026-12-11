import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { loadConfig } from "../src/config";
import { openDatabase } from "../src/db/database";
import { FixedClock } from "../src/domain/clock";
import { createApp } from "../src/http/app";
import { TEST_NOW } from "./helpers";

/** In production one service serves both the API and the built React SPA. */
function buildAppServing(staticDir?: string) {
  return createApp({
    db: openDatabase(":memory:"),
    clock: new FixedClock(TEST_NOW),
    auth: { jwtSecret: "test-secret", jwtExpiresIn: "1h" },
    staticDir,
  });
}

function makeBuiltSite(): string {
  const dir = mkdtempSync(join(tmpdir(), "ticketstub-site-"));
  writeFileSync(join(dir, "index.html"), "<!doctype html><title>TicketStub</title>");
  writeFileSync(join(dir, "app.js"), "console.log('hi')");
  return dir;
}

describe("serving the built frontend", () => {
  it("serves static assets from the static directory", async () => {
    const app = buildAppServing(makeBuiltSite());

    const res = await request(app).get("/app.js").expect(200);

    expect(res.text).toContain("console.log");
  });

  it("falls back to index.html for client-side routes", async () => {
    const app = buildAppServing(makeBuiltSite());

    const res = await request(app).get("/bookings").expect(200);

    expect(res.headers["content-type"]).toMatch(/html/);
    expect(res.text).toContain("<title>TicketStub</title>");
  });

  it("still returns the JSON 404 envelope for unknown API routes", async () => {
    const app = buildAppServing(makeBuiltSite());

    const res = await request(app).get("/api/does-not-exist").expect(404);

    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("does not serve a site when no static directory is configured", async () => {
    const app = buildAppServing();

    await request(app).get("/bookings").expect(404);
  });
});

describe("loadConfig static directory", () => {
  it("reads STATIC_DIR from the environment", () => {
    expect(loadConfig({ STATIC_DIR: "../frontend/dist" }).staticDir).toBe("../frontend/dist");
  });

  it("leaves it unset by default", () => {
    expect(loadConfig({}).staticDir).toBeUndefined();
  });
});
