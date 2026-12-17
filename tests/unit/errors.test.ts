import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AppError, handleApiError } from "@/lib/errors";
import { formatDatabaseError } from "@/lib/prisma";

describe("FINVERSE API error handling and database error formatting", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("serializes AppError with custom statusCode and code", async () => {
    const err = new AppError("Authentication required.", 401, "UNAUTHORIZED");
    const res = handleApiError(err);
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body).toEqual({
      error: "Authentication required.",
      code: "UNAUTHORIZED",
    });
  });

  it("serializes ZodError into 400 VALIDATION_ERROR with issue paths", async () => {
    const schema = z.object({
      amount: z.number().positive("Amount must be positive"),
      name: z.string().min(2),
    });
    const parsed = schema.safeParse({ amount: -5, name: "A" });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    const res = handleApiError(parsed.error);
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.code).toBe("VALIDATION_ERROR");
    expect(body.error).toBe("Validation failed");
    expect(body.issues).toHaveLength(2);
    expect(body.issues[0]).toHaveProperty("path");
    expect(body.issues[0]).toHaveProperty("message");
  });

  it("maps Prisma unique, not-found, and initialization errors to proper HTTP statuses", async () => {
    const conflictRes = handleApiError({ code: "P2002" });
    expect(conflictRes.status).toBe(409);
    expect(await conflictRes.json()).toMatchObject({ code: "CONFLICT" });

    const notFoundRes = handleApiError({ code: "P2025" });
    expect(notFoundRes.status).toBe(404);
    expect(await notFoundRes.json()).toMatchObject({ code: "NOT_FOUND" });

    const dbUnavailableRes = handleApiError({
      name: "PrismaClientInitializationError",
      message: "Environment variable not found: DATABASE_URL",
    });
    expect(dbUnavailableRes.status).toBe(503);
    expect(await dbUnavailableRes.json()).toMatchObject({ code: "DATABASE_UNAVAILABLE" });
  });

  it("returns 500 INTERNAL_ERROR for unexpected exceptions", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = handleApiError(new Error("Unexpected failure"));
    const body = await res.json();

    expect(spy).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(500);
    expect(body).toEqual({
      error: "An unexpected server error occurred.",
      code: "INTERNAL_ERROR",
    });
  });

  it("formats actionable database setup hints in formatDatabaseError", () => {
    expect(
      formatDatabaseError(new Error("Environment variable not found: DATABASE_URL"))
    ).toContain("DATABASE_URL");
    expect(formatDatabaseError(new Error("Error P2021: table does not exist"))).toContain(
      "db:push"
    );
    expect(formatDatabaseError(new Error("Unknown connection reset"))).toContain("database error");
  });
});
