import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { NextRequest } from "next/server";
import { POST as ordersCron } from "@/app/api/cron/orders/route";
import { POST as refreshViewsCron } from "@/app/api/cron/refresh-views/route";
import { POST as analyticsCron } from "@/app/api/cron/analytics-insight/route";

describe("Cron Routes Bearer Token Authorization Tests", () => {
  const originalSecret = process.env.CRON_SECRET;

  beforeAll(() => {
    process.env.CRON_SECRET = "test-cron-secret-123";
  });

  afterAll(() => {
    process.env.CRON_SECRET = originalSecret;
  });

  it("should REJECT /api/cron/orders missing Authorization header (HTTP 401)", async () => {
    const req = new NextRequest("http://localhost:3000/api/cron/orders", { method: "POST" });
    const res = await ordersCron(req);
    expect(res.status).toBe(401);

    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("should REJECT /api/cron/refresh-views with invalid Bearer token (HTTP 401)", async () => {
    const req = new NextRequest("http://localhost:3000/api/cron/refresh-views", {
      method: "POST",
      headers: { authorization: "Bearer invalid-token" },
    });
    const res = await refreshViewsCron(req);
    expect(res.status).toBe(401);
  });

  it("should REJECT /api/cron/analytics-insight missing Authorization header (HTTP 401)", async () => {
    const req = new NextRequest("http://localhost:3000/api/cron/analytics-insight", { method: "POST" });
    const res = await analyticsCron(req);
    expect(res.status).toBe(401);
  });

  it("should FAIL CLOSED if CRON_SECRET is not configured on server (HTTP 401)", async () => {
    delete process.env.CRON_SECRET;
    const req = new NextRequest("http://localhost:3000/api/cron/orders", {
      method: "POST",
      headers: { authorization: "Bearer test-cron-secret-123" },
    });
    const res = await ordersCron(req);
    expect(res.status).toBe(401);
    process.env.CRON_SECRET = "test-cron-secret-123";
  });
});
