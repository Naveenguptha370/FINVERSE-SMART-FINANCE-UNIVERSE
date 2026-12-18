import { describe, expect, it } from "vitest";
import { buildHealthPayload } from "@/lib/health";

describe("FINVERSE health check payload", () => {
  it("builds healthy ok payload with ISO timestamp", () => {
    const payload = buildHealthPayload({ ok: true, database: "sqlite" });
    expect(payload.status).toBe("ok");
    expect(payload.database).toBe("sqlite");
    expect(Number.isNaN(Date.parse(payload.timestamp))).toBe(false);
    expect(payload.message).toBeUndefined();
  });

  it("builds error payload with fallback or explicit failure message", () => {
    const fallback = buildHealthPayload({ ok: false });
    expect(fallback.status).toBe("error");
    expect(fallback.message).toContain("Database connectivity");

    const custom = buildHealthPayload({ ok: false, message: "Timeout" });
    expect(custom.message).toBe("Timeout");
  });
});
