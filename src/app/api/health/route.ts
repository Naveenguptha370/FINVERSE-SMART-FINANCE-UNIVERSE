import { NextResponse } from "next/server";
import { prisma, formatDatabaseError } from "@/lib/prisma";
import { buildHealthPayload } from "@/lib/health";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(buildHealthPayload({ ok: true, database: "sqlite" }));
  } catch (error) {
    return NextResponse.json(
      buildHealthPayload({
        ok: false,
        database: "sqlite",
        message: formatDatabaseError(error),
      }),
      { status: 503 }
    );
  }
}
