import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required and must point to a MySQL 8.0+ database.")
    .refine(
      (val) => val.startsWith("mysql://") || val.startsWith("mysqls://"),
      "Invalid DATABASE_URL: FINVERSE strictly requires MySQL (mysql:// or mysqls://). PostgreSQL and SQLite are not permitted."
    ),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET must be at least 32 characters long.")
    .optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(10).max(5000).default(120),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60_000),
  MARKET_DATA_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Validates server environment variables without ever falling back to SQLite or PostgreSQL.
 */
export function getEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    SESSION_SECRET: process.env.SESSION_SECRET,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    SESSION_TTL_DAYS: process.env.SESSION_TTL_DAYS || 7,
    RATE_LIMIT_MAX_REQUESTS: process.env.RATE_LIMIT_MAX_REQUESTS || 120,
    RATE_LIMIT_WINDOW_MS: process.env.RATE_LIMIT_WINDOW_MS || 60_000,
    MARKET_DATA_API_KEY: process.env.MARKET_DATA_API_KEY || undefined,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY || undefined,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `[FINVERSE] Invalid environment configuration:\n${details}\nSee .env.example and docs/MYSQL_SETUP.md.`
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "[FINVERSE] SESSION_SECRET must be set to a random string of at least 32 characters in production."
    );
  }
  // Ephemeral development-only fallback (never used in production)
  return "finverse-local-development-secret-key-do-not-use-in-prod-2026";
}

export function isLiveMarketDataConfigured(): boolean {
  return Boolean(process.env.MARKET_DATA_API_KEY && process.env.MARKET_DATA_API_KEY.trim().length > 0);
}
