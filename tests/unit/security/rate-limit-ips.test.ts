// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit, enforceSameOrigin, getClientIp } from "@/lib/rate-limit";

describe("Rate limiting window resets and origin edge cases", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("resets sliding window quota after windowMs elapses", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-01T00:00:00.000Z"));
    const key = `window-reset-${Math.random()}`;

    expect(checkRateLimit(key, { maxRequests: 1, windowMs: 1000 }).allowed).toBe(true);
    expect(checkRateLimit(key, { maxRequests: 1, windowMs: 1000 }).allowed).toBe(false);

    vi.advanceTimersByTime(1001);
    expect(checkRateLimit(key, { maxRequests: 1, windowMs: 1000 }).allowed).toBe(true);
  });

  it("handles multi-hop x-forwarded-for and missing origin/host headers", () => {
    const req = new NextRequest("http://localhost:3000/api/test", {
      headers: { "x-forwarded-for": " 198.51.100.7 , 10.0.0.2 " },
    });
    expect(getClientIp(req)).toBe("198.51.100.7");

    const noOriginPost = new NextRequest("http://localhost:3000/api/test", { method: "POST" });
    expect(() => enforceSameOrigin(noOriginPost)).not.toThrow();
  });
});
