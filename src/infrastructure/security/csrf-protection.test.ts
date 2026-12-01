import { describe, it, expect, beforeAll } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";

describe("CSRF Protection Middleware Tests", () => {
  beforeAll(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://mock.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "mock-anon-key-12345678901234567890";
  });

  it("should REJECT state-changing POST /api/orders with forged Origin header (HTTP 403)", async () => {
    const req = new NextRequest("http://localhost:3000/api/orders", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://attacker.com",
      },
    });

    const res = await middleware(req);
    expect(res.status).toBe(403);

    const body = await res.json();
    expect(body.error.code).toBe("CSRF_FORBIDDEN");
    expect(body.error.message).toMatch(/cross-site request forgery/i);
  });

  it("should REJECT state-changing POST /api/orders missing Origin/Referer headers (HTTP 403)", async () => {
    const req = new NextRequest("http://localhost:3000/api/orders", {
      method: "POST",
      headers: {
        host: "localhost:3000",
      },
    });

    const res = await middleware(req);
    expect(res.status).toBe(403);

    const body = await res.json();
    expect(body.error.code).toBe("CSRF_FORBIDDEN");
  });

  it("should REJECT state-changing DELETE /api/cart/items/123 with mismatched Referer header (HTTP 403)", async () => {
    const req = new NextRequest("http://localhost:3000/api/cart/items/123", {
      method: "DELETE",
      headers: {
        host: "localhost:3000",
        referer: "https://malicious-site.org/attack",
      },
    });

    const res = await middleware(req);
    expect(res.status).toBe(403);
  });

  it("should ALLOW legitimate same-origin POST /api/orders request matching host (HTTP != 403 CSRF)", async () => {
    const req = new NextRequest("http://localhost:3000/api/orders", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
    });

    const res = await middleware(req);
    expect(res.status).not.toBe(403);
  });

  it("should ALLOW external webhook POST /api/webhooks/razorpay without Origin header", async () => {
    const req = new NextRequest("http://localhost:3000/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        host: "localhost:3000",
      },
    });

    const res = await middleware(req);
    expect(res.status).not.toBe(403);
  });
});
