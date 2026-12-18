import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimitBuckets } from "@/lib/rate-limit";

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
});
