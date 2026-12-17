import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/errors";
import { enforceRateLimit, enforceSameOrigin } from "@/lib/rate-limit";
import { z } from "zod";

const verifySchema = z.object({ token: z.string().min(16) });

export async function POST(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    enforceRateLimit(request, "auth:verify", { maxRequests: 15, windowMs: 60_000 });
    const body = await request.json();
    const { token } = verifySchema.parse(body);
    const tokenHash = hashToken(token);

    const user = await prisma.user.findFirst({
      where: {
        emailVerifyToken: tokenHash,
        emailVerifyExpiry: { gt: new Date() },
      },
    });

    if (!user) {
      throw new AppError("Invalid or expired verification token.", 400, "INVALID_TOKEN");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailVerifiedAt: new Date(),
        emailVerifyToken: null,
        emailVerifyExpiry: null,
      },
    });

    return NextResponse.json({ message: "Email verified successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
