import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { enforceRateLimit, enforceSameOrigin, getClientIp } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import { AppError, handleApiError } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    enforceRateLimit(request, "auth:login", { maxRequests: 20, windowMs: 60_000 });

    const body = await request.json();
    const data = loginSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) {
      throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      await logAudit({
        userId: user.id,
        action: "AUTH_LOGIN_FAILED",
        entity: "User",
        entityId: user.id,
        ipAddress: getClientIp(request),
        userAgent: request.headers.get("user-agent"),
      });
      throw new AppError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
    }

    await createSession(user.id, {
      userAgent: request.headers.get("user-agent"),
      ipAddress: getClientIp(request),
    });

    await logAudit({
      userId: user.id,
      action: "AUTH_LOGIN",
      entity: "User",
      entityId: user.id,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        baseCurrency: user.baseCurrency,
        emailVerified: user.emailVerified,
        onboardingCompleted: user.onboardingCompleted,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
