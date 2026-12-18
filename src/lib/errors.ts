import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { formatDatabaseError } from "@/lib/prisma";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = "BAD_REQUEST") {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function notFoundError(resource = "Resource"): AppError {
  return new AppError(`${resource} was not found.`, 404, "NOT_FOUND");
}

export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { error: "Malformed JSON request body.", code: "INVALID_JSON" },
      { status: 400 }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        code: "VALIDATION_ERROR",
        issues: error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const errObj = error as { code?: string; name?: string; message?: string };
  if (errObj?.code === "P2002") {
    return NextResponse.json(
      { error: "A record with this unique value already exists.", code: "CONFLICT" },
      { status: 409 }
    );
  }
  if (errObj?.code === "P2025") {
    return NextResponse.json(
      { error: "The requested record was not found.", code: "NOT_FOUND" },
      { status: 404 }
    );
  }
  if (errObj?.name === "PrismaClientInitializationError") {
    return NextResponse.json(
      { error: formatDatabaseError(error), code: "DATABASE_UNAVAILABLE" },
      { status: 503 }
    );
  }

  console.error("[FINVERSE API Error]", error);
  return NextResponse.json(
    { error: "An unexpected server error occurred.", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}
