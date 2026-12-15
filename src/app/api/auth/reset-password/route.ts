import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, hashToken } from "@/lib/auth";
import { resetPasswordSchema } from "@/lib/validation";
import { enforceRateLimit, enforceSameOrigin, getClientIp } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import { AppError, handleApiError } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    enforceRateLimit(request, "auth:reset", { maxRequests: 10, windowMs: 60_000 });

    const body = await request.json();
    const { token, password } = resetPasswordSchema.parse(body);

    const tokenHash = hashToken(token);
    const user = await prisma.user.findFirst({
      where: {
        passwordResetToken: tokenHash,
        passwordResetExpiry: { gt: new Date() },
      },
    });

    if (!user) {
      throw new AppError("Invalid or expired password reset token.", 400, "INVALID_TOKEN");
    }

    const passwordHash = await hashPassword(password);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          passwordResetToken: null,
          passwordResetExpiry: null,
        },
      }),
      // Revoke all existing sessions on password reset
      prisma.session.deleteMany({ where: { userId: user.id } }),
    ]);

    await logAudit({
      userId: user.id,
      action: "AUTH_PASSWORD_RESET",
      entity: "User",
      entityId: user.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ message: "Password updated. Please sign in with your new password." });
  } catch (error) {
    return handleApiError(error);
  }
}
