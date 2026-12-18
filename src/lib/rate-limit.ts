import { NextRequest } from "next/server";
import { AppError } from "@/lib/errors";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitBucket>();

/**
 * Clears all in-memory rate-limit buckets (intended for isolated test runs).
 */
export function resetRateLimitBuckets(): void {
  buckets.clear();
}

// Periodic cleanup to avoid unbounded memory growth
if (typeof setInterval !== "undefined") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets.entries()) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }, 60_000);
  if (typeof timer.unref === "function") timer.unref();
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(
  key: string,
  options?: { maxRequests?: number; windowMs?: number }
): { allowed: boolean; remaining: number; resetAt: number } {
  const maxRequests = options?.maxRequests ?? Number(process.env.RATE_LIMIT_MAX_REQUESTS || 120);
  const windowMs = options?.windowMs ?? Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000);
  const now = Date.now();

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: maxRequests - 1, resetAt };
  }

  existing.count += 1;
  if (existing.count > maxRequests) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }
  return { allowed: true, remaining: maxRequests - existing.count, resetAt: existing.resetAt };
}

export function enforceRateLimit(
  request: NextRequest,
  bucketName: string,
  options?: { maxRequests?: number; windowMs?: number }
): void {
  const ip = getClientIp(request);
  const result = checkRateLimit(`${bucketName}:${ip}`, options);
  if (!result.allowed) {
    throw new AppError("Too many requests. Please slow down and try again.", 429, "RATE_LIMITED");
  }
}

/**
 * Validates Origin/Host header for state-changing requests (CSRF defense-in-depth).
 */
export function enforceSameOrigin(request: NextRequest): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;

  const origin = request.headers.get("origin");
  if (!origin) return;

  const host = request.headers.get("host");
  if (!host) return;

  try {
    const originUrl = new URL(origin);
    if (originUrl.host !== host) {
      throw new AppError("Cross-origin request rejected.", 403, "CSRF_REJECTED");
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError("Invalid request origin.", 403, "CSRF_REJECTED");
  }
}
