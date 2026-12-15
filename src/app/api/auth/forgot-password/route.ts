import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateOpaqueToken, hashToken } from "@/lib/auth";
import { forgotPasswordSchema } from "@/lib/validation";
import { enforceRateLimit, enforceSameOrigin } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    enforceRateLimit(request, "auth:forgot", { maxRequests: 10, windowMs: 60_000 });

    const body = await request.json();
    const { email } = forgotPasswordSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { email } });
    let resetTokenDev: string | undefined;

    if (user) {
      const rawToken = generateOpaqueToken(32);
      const tokenHash = hashToken(rawToken);
      const expiry = new Date(Date.now() + 60 * 60 * 1000);

      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordResetToken: tokenHash,
          passwordResetExpiry: expiry,
        },
      });

      if (process.env.NODE_ENV === "development") {
        resetTokenDev = rawToken;
      }
    }

    // Always return generic success to avoid email enumeration
    return NextResponse.json({
      message: "If an account exists for that email, a password reset link has been generated.",
      resetTokenDev,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
