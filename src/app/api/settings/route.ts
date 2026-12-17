import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import {
  changePasswordSchema,
  preferencesUpdateSchema,
  profileUpdateSchema,
} from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { toNumber } from "@/lib/money";
import { logAudit } from "@/lib/audit";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function GET() {
  try {
    const authUser = await requireUser();
    const [user, sessions] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: authUser.id },
        select: {
          id: true,
          name: true,
          email: true,
          baseCurrency: true,
          emailVerified: true,
          monthlyIncomeTarget: true,
          createdAt: true,
          preference: true,
        },
      }),
      prisma.session.findMany({
        where: { userId: authUser.id, expiresAt: { gt: new Date() } },
        select: { id: true, userAgent: true, ipAddress: true, lastSeenAt: true, createdAt: true },
        orderBy: { lastSeenAt: "desc" },
      }),
    ]);

    return NextResponse.json({
      user: { ...user, monthlyIncomeTarget: toNumber(user.monthlyIncomeTarget) },
      sessions,
      currentSessionId: authUser.sessionId,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const body = await request.json();

    if (body.section === "profile") {
      const data = profileUpdateSchema.parse(body.data);
      await prisma.user.update({
        where: { id: user.id },
        data: {
          name: data.name,
          baseCurrency: data.baseCurrency,
          monthlyIncomeTarget: data.monthlyIncomeTarget,
        },
      });
      await logAudit({
        userId: user.id,
        action: "PROFILE_UPDATE",
        entity: "User",
        entityId: user.id,
      });
      return NextResponse.json({ success: true });
    }

    if (body.section === "preferences") {
      const data = preferencesUpdateSchema.parse(body.data);
      await prisma.userPreference.upsert({
        where: { userId: user.id },
        update: data,
        create: { userId: user.id, ...data },
      });
      return NextResponse.json({ success: true });
    }

    if (body.section === "password") {
      const data = changePasswordSchema.parse(body.data);
      const record = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
      const valid = await verifyPassword(data.currentPassword, record.passwordHash);
      if (!valid) throw new AppError("Current password is incorrect.", 400, "INVALID_PASSWORD");
      const newHash = await hashPassword(data.newPassword);
      await prisma.$transaction([
        prisma.user.update({ where: { id: user.id }, data: { passwordHash: newHash } }),
        prisma.session.deleteMany({ where: { userId: user.id, id: { not: user.sessionId } } }),
      ]);
      await logAudit({
        userId: user.id,
        action: "PASSWORD_CHANGE",
        entity: "User",
        entityId: user.id,
      });
      return NextResponse.json({ success: true });
    }

    throw new AppError("Unknown settings section.", 400, "INVALID_SECTION");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    await prisma.user.delete({ where: { id: user.id } });
    await destroySession();
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
