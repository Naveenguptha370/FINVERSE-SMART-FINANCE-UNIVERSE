import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const dbUrl = process.env.DATABASE_URL;
  if (dbUrl && !dbUrl.startsWith("mysql://") && !dbUrl.startsWith("mysqls://")) {
    throw new Error(
      "[FINVERSE] Unsupported database protocol in DATABASE_URL. MySQL 8.0+ is required exclusively."
    );
  }

  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Provides clear, actionable error messages when MySQL cannot be reached.
 * Never falls back to SQLite, PostgreSQL, or in-memory storage.
 */
export function formatDatabaseError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("Environment variable not found: DATABASE_URL") || message.includes("DATABASE_URL")) {
    return "DATABASE_URL is missing or invalid. Copy .env.example to .env and configure your MySQL 8.0+ connection string. See docs/MYSQL_SETUP.md.";
  }
  if (message.includes("Can't reach database server") || message.includes("ECONNREFUSED")) {
    return "Cannot connect to MySQL database on port 3306. Ensure local MySQL 8.0+ is installed and running. See docs/MYSQL_SETUP.md.";
  }
  if (message.includes("Access denied")) {
    return "MySQL authentication failed. Verify the username and password in DATABASE_URL inside your local .env file.";
  }
  if (message.includes("Unknown database")) {
    return "The MySQL database specified in DATABASE_URL does not exist yet. Create it and run `npm run db:migrate`.";
  }
  if (message.includes("does not exist in the current database") || message.includes("P2021")) {
    return "Database tables are missing. Run `npm run db:migrate` (and optionally `npm run db:seed`) against your MySQL database.";
  }
  return "A MySQL database error occurred. Please check server logs and verify database connectivity.";
}
