import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { accountSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json();
    const data = accountSchema.partial().parse(body);

    const existing = await prisma.account.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Account not found.", 404, "NOT_FOUND");

    const updated = await prisma.account.update({
      where: { id },
      data: {
        name: data.name,
        type: data.type,
        institution: data.institution,
        accountMask: data.accountMask,
        currency: data.currency,
        balance: data.balance,
        creditLimit: data.creditLimit,
        interestRate: data.interestRate,
        color: data.color,
        includeInTotal: data.includeInTotal,
      },
    });

    return NextResponse.json({ account: { ...updated, balance: toNumber(updated.balance) } });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;

    const existing = await prisma.account.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Account not found.", 404, "NOT_FOUND");

    await prisma.account.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
