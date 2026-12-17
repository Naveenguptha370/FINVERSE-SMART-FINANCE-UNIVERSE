import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { checkRateLimit, enforceRateLimit, enforceSameOrigin, getClientIp } from "@/lib/rate-limit";

describe("FINVERSE rate limiting and CSRF origin checks", () => {
  it("extracts client IP from x-forwarded-for, x-real-ip, or falls back to unknown", () => {
    const reqForwarded = new NextRequest("http://localhost:3000/api/test", {
      headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
    });
    expect(getClientIp(reqForwarded)).toBe("203.0.113.10");

    const reqRealIp = new NextRequest("http://localhost:3000/api/test", {
      headers: { "x-real-ip": "198.51.100.42" },
    });
    expect(getClientIp(reqRealIp)).toBe("198.51.100.42");

    const reqNone = new NextRequest("http://localhost:3000/api/test");
    expect(getClientIp(reqNone)).toBe("unknown");
  });

  it("tracks remaining quota and enforces rate limits per bucket", () => {
    const key = `bucket:${Date.now()}:${Math.random()}`;
    const first = checkRateLimit(key, { maxRequests: 2, windowMs: 10_000 });
    const second = checkRateLimit(key, { maxRequests: 2, windowMs: 10_000 });
    const third = checkRateLimit(key, { maxRequests: 2, windowMs: 10_000 });

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });

  it("throws 429 AppError when enforceRateLimit exceeds maxRequests", () => {
    const bucket = `auth-test-${Date.now()}-${Math.random()}`;
    const req = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "x-real-ip": "192.0.2.5" },
    });

    enforceRateLimit(req, bucket, { maxRequests: 1, windowMs: 10_000 });
    expect(() => enforceRateLimit(req, bucket, { maxRequests: 1, windowMs: 10_000 })).toThrowError(
      AppError
    );

    try {
      enforceRateLimit(req, bucket, { maxRequests: 1, windowMs: 10_000 });
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(429);
      expect((err as AppError).code).toBe("RATE_LIMITED");
    }
  });

  it("allows safe methods and matching origins while rejecting cross-origin mutations", () => {
    const getReq = new NextRequest("http://localhost:3000/api/accounts", {
      method: "GET",
      headers: { origin: "https://evil.example", host: "localhost:3000" },
    });
    expect(() => enforceSameOrigin(getReq)).not.toThrow();

    const sameOriginPost = new NextRequest("http://localhost:3000/api/accounts", {
      method: "POST",
      headers: { origin: "http://localhost:3000", host: "localhost:3000" },
    });
    expect(() => enforceSameOrigin(sameOriginPost)).not.toThrow();

    const crossOriginPost = new NextRequest("http://localhost:3000/api/accounts", {
      method: "POST",
      headers: { origin: "https://attacker.example", host: "localhost:3000" },
    });
    expect(() => enforceSameOrigin(crossOriginPost)).toThrowError(AppError);

    const malformedOriginPost = new NextRequest("http://localhost:3000/api/accounts", {
      method: "DELETE",
      headers: { origin: "not-a-valid-url", host: "localhost:3000" },
    });
    expect(() => enforceSameOrigin(malformedOriginPost)).toThrowError(AppError);
  });
});
