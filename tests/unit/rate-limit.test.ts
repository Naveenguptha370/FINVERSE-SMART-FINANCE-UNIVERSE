import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  enforceRateLimit,
  enforceSameOrigin,
  getClientIp,
  resetRateLimitBuckets,
} from "@/lib/rate-limit";

describe("FINVERSE rate limiting and CSRF checks", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("tracks remaining quota and blocks once maxRequests is exceeded", () => {
    const first = checkRateLimit("login:1.2.3.4", { maxRequests: 2, windowMs: 60_000 });
    const second = checkRateLimit("login:1.2.3.4", { maxRequests: 2, windowMs: 60_000 });
    const third = checkRateLimit("login:1.2.3.4", { maxRequests: 2, windowMs: 60_000 });

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });

  it("extracts client IP and enforces rate limits and same-origin CSRF checks", () => {
    const req = new NextRequest("https://finverse.local/api/accounts", {
      method: "POST",
      headers: {
        "x-forwarded-for": "203.0.113.5, 10.0.0.1",
        host: "finverse.local",
        origin: "https://finverse.local",
      },
    });
    expect(getClientIp(req)).toBe("203.0.113.5");
    expect(() => enforceSameOrigin(req)).not.toThrow();
    expect(() => enforceRateLimit(req, "test-bucket", { maxRequests: 1 })).not.toThrow();
    expect(() => enforceRateLimit(req, "test-bucket", { maxRequests: 1 })).toThrow(
      /Too many requests/
    );

    const crossOrigin = new NextRequest("https://finverse.local/api/accounts", {
      method: "POST",
      headers: { host: "finverse.local", origin: "https://evil.example" },
    });
    expect(() => enforceSameOrigin(crossOrigin)).toThrow(/Cross-origin/);

    const safeGet = new NextRequest("https://finverse.local/api/accounts", {
      method: "GET",
      headers: { host: "finverse.local", origin: "https://evil.example" },
    });
    expect(() => enforceSameOrigin(safeGet)).not.toThrow();
  });
});
