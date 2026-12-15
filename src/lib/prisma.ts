import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export function formatDatabaseError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("Environment variable not found: DATABASE_URL")) {
    return "DATABASE_URL is missing. Set DATABASE_URL=\"file:./dev.db\" in .env.";
  }
  if (message.includes("does not exist in the current database") || message.includes("P2021")) {
    return "Database tables are missing. Run `npm run db:push` and `npm run db:seed`.";
  }
  return "A database error occurred. Please check server logs.";
}
