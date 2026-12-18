import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AppError, handleApiError, isAppError, notFoundError } from "@/lib/errors";

describe("FINVERSE API error handling", () => {
  it("identifies AppError instances and builds notFoundError payloads", () => {
    const err = notFoundError("Account");
    expect(isAppError(err)).toBe(true);
    expect(isAppError(new Error("plain"))).toBe(false);
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe("NOT_FOUND");
  });

  it("serializes AppError and ZodError responses with proper HTTP statuses", async () => {
    const appRes = handleApiError(new AppError("Forbidden", 403, "FORBIDDEN"));
    expect(appRes.status).toBe(403);
    expect(await appRes.json()).toEqual({ error: "Forbidden", code: "FORBIDDEN" });

    const jsonRes = handleApiError(new SyntaxError("Unexpected token"));
    expect(jsonRes.status).toBe(400);
    expect(await jsonRes.json()).toEqual({
      error: "Malformed JSON request body.",
      code: "INVALID_JSON",
    });

    const parsed = z.object({ amount: z.number().positive() }).safeParse({ amount: -5 });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const zodRes = handleApiError(parsed.error);
      expect(zodRes.status).toBe(400);
      const body = await zodRes.json();
      expect(body.code).toBe("VALIDATION_ERROR");
      expect(body.issues[0]?.path).toBe("amount");
    }
  });

  it("maps Prisma unique/not-found/init errors and unknown errors safely", async () => {
    expect(handleApiError({ code: "P2002" }).status).toBe(409);
    expect(handleApiError({ code: "P2025" }).status).toBe(404);
    expect(handleApiError({ name: "PrismaClientInitializationError", message: "down" }).status).toBe(
      503
    );

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const unknownRes = handleApiError(new Error("unexpected"));
    expect(unknownRes.status).toBe(500);
    expect(await unknownRes.json()).toEqual({
      error: "An unexpected server error occurred.",
      code: "INTERNAL_ERROR",
    });
    spy.mockRestore();
  });
});
