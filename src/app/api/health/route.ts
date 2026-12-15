import { NextResponse } from "next/server";
import { prisma, formatDatabaseError } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      database: "mysql",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        database: "mysql",
        message: formatDatabaseError(error),
      },
      { status: 503 }
    );
  }
}
