import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  generateOpaqueToken,
  hashPassword,
  hashToken,
} from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { DEFAULT_CATEGORIES } from "@/lib/default-categories";
import { enforceRateLimit, enforceSameOrigin, getClientIp } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import { AppError, handleApiError } from "@/lib/errors";

export async function POST(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    enforceRateLimit(request, "auth:register", { maxRequests: 15, windowMs: 60_000 });

    const body = await request.json();
    const data = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new AppError("An account with this email already exists.", 409, "EMAIL_EXISTS");
    }

    const passwordHash = await hashPassword(data.password);
    const verifyToken = generateOpaqueToken(32);
    const verifyTokenHash = hashToken(verifyToken);
    const verifyExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash,
          baseCurrency: data.baseCurrency,
          emailVerifyToken: verifyTokenHash,
          emailVerifyExpiry: verifyExpiry,
          preference: {
            create: {
              currency: data.baseCurrency,
              theme: "DARK",
            },
          },
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          baseCurrency: true,
          emailVerified: true,
          onboardingCompleted: true,
        },
      });

      await tx.category.createMany({
        data: DEFAULT_CATEGORIES.map((cat) => ({
          userId: created.id,
          name: cat.name,
          slug: cat.slug,
          type: cat.type,
          color: cat.color,
          icon: cat.icon,
          isSystem: true,
        })),
      });

      await tx.notification.create({
        data: {
          userId: created.id,
          type: "SYSTEM",
          title: "Welcome to FINVERSE!",
          message: "Complete onboarding to set up your first account and financial goal.",
          link: "/onboarding",
        },
      });

      return created;
    });

    await createSession(user.id, {
      userAgent: request.headers.get("user-agent"),
      ipAddress: getClientIp(request),
    });

    await logAudit({
      userId: user.id,
      action: "AUTH_REGISTER",
      entity: "User",
      entityId: user.id,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    return NextResponse.json(
      {
        user,
        verificationTokenDev: process.env.NODE_ENV === "development" ? verifyToken : undefined,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
