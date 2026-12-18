import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const SENSITIVE_AUDIT_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "secret",
  "jwt",
  "authorization",
  "cookie",
]);

/**
 * Redacts sensitive credential keys before storing metadata in AuditLog.
 */
export function sanitizeAuditMetadata(
  metadata: Record<string, unknown> | undefined
): Prisma.InputJsonValue | undefined {
  if (!metadata) return undefined;
  const cleaned: Record<string, Prisma.InputJsonValue> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (SENSITIVE_AUDIT_KEYS.has(key.toLowerCase())) {
      cleaned[key] = "[REDACTED]";
    } else if (value !== undefined) {
      cleaned[key] = value as Prisma.InputJsonValue;
    }
  }
  return cleaned;
}

export async function logAudit(params: {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId ?? null,
        ipAddress: params.ipAddress?.slice(0, 64) ?? null,
        userAgent: params.userAgent?.slice(0, 500) ?? null,
        metadata:
          params.metadata && typeof params.metadata === "object" && !Array.isArray(params.metadata)
            ? sanitizeAuditMetadata(params.metadata as Record<string, unknown>)
            : params.metadata,
      },
    });
  } catch (err) {
    // Audit log failure should never crash a primary financial transaction
    console.error("[FINVERSE AuditLog] Failed to record audit event:", err);
  }
}
