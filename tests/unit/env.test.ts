import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getEnv, getSessionSecret, isLiveMarketDataConfigured, resetEnvCache } from "@/lib/env";

describe("FINVERSE environment validation", () => {
  beforeEach(() => {
    resetEnvCache();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("validates required DATABASE_URL and applies sensible defaults", () => {
    vi.stubEnv("DATABASE_URL", "file:./dev.db");
    const env = getEnv();
    expect(env.DATABASE_URL).toBe("file:./dev.db");
    expect(env.SESSION_TTL_DAYS).toBe(7);

    resetEnvCache();
    vi.stubEnv("DATABASE_URL", "");
    expect(() => getEnv()).toThrow(/Invalid environment configuration/);
  });

  it("enforces strong SESSION_SECRET in production and checks market API key", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "short");
    expect(() => getSessionSecret()).toThrow(/at least 32 characters/);

    vi.stubEnv("SESSION_SECRET", "a-very-secure-production-secret-key-at-least-32-chars");
    expect(getSessionSecret()).toHaveLength(53);

    vi.stubEnv("MARKET_DATA_API_KEY", "");
    expect(isLiveMarketDataConfigured()).toBe(false);
    vi.stubEnv("MARKET_DATA_API_KEY", "live_key_123");
    expect(isLiveMarketDataConfigured()).toBe(true);
  });
});
