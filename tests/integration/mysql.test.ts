import { describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";

const testDbUrl = process.env.TEST_DATABASE_URL;
const isMySqlTestConfigured = Boolean(testDbUrl && testDbUrl.startsWith("mysql"));

describe("MySQL integration verification (strictly MySQL, zero SQLite fallback)", () => {
  it.skipIf(!isMySqlTestConfigured)("connects to dedicated MySQL test database", async () => {
    const prisma = new PrismaClient({
      datasources: { db: { url: testDbUrl! } },
    });
    try {
      const result = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
      expect(Number(result[0]?.ok)).toBe(1);
    } finally {
      await prisma.$disconnect();
    }
  });
});
