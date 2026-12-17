import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const createAuditMock = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    auditLog: {
      create: createAuditMock,
    },
  },
}));

describe("FINVERSE environment validation and audit logging", () => {
  beforeEach(() => {
    vi.resetModules();
    createAuditMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("validates environment config via getEnv and reports missing DATABASE_URL", async () => {
    vi.stubEnv("DATABASE_URL", "");
    const { getEnv } = await import("@/lib/env");
    expect(() => getEnv()).toThrow(/Invalid environment configuration/);

    vi.resetModules();
    vi.stubEnv("DATABASE_URL", "file:./dev.db");
    vi.stubEnv("SESSION_TTL_DAYS", "14");
    const envMod = await import("@/lib/env");
    const env = envMod.getEnv();
    expect(env.DATABASE_URL).toBe("file:./dev.db");
    expect(env.SESSION_TTL_DAYS).toBe(14);
  });

  it("enforces SESSION_SECRET in production and provides dev fallback locally", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("SESSION_SECRET", "");
    const { getSessionSecret, isLiveMarketDataConfigured } = await import("@/lib/env");
    expect(getSessionSecret().length).toBeGreaterThanOrEqual(32);

    vi.stubEnv("SESSION_SECRET", "a".repeat(40));
    expect(getSessionSecret()).toBe("a".repeat(40));

    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "short");
    expect(() => getSessionSecret()).toThrow(/at least 32 characters/);

    vi.stubEnv("MARKET_DATA_API_KEY", "   ");
    expect(isLiveMarketDataConfigured()).toBe(false);
    vi.stubEnv("MARKET_DATA_API_KEY", "live_key_123");
    expect(isLiveMarketDataConfigured()).toBe(true);
  });

  it("records audit events with field truncation and never throws on DB errors", async () => {
    createAuditMock.mockResolvedValue({ id: "audit_1" });
    const { logAudit } = await import("@/lib/audit");

    await logAudit({
      userId: "user_1",
      action: "AUTH_LOGIN",
      entity: "User",
      entityId: "user_1",
      ipAddress: "1".repeat(100),
      userAgent: "Mozilla/".repeat(100),
    });

    expect(createAuditMock).toHaveBeenCalledTimes(1);
    const payload = createAuditMock.mock.calls[0][0].data;
    expect(payload.ipAddress).toHaveLength(64);
    expect(payload.userAgent).toHaveLength(500);

    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    createAuditMock.mockRejectedValueOnce(new Error("DB down"));
    await expect(
      logAudit({ action: "AUTH_LOGIN_FAILED", entity: "User" })
    ).resolves.toBeUndefined();
    expect(errSpy).toHaveBeenCalledTimes(1);
  });
});
