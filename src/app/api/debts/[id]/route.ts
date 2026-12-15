import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { debtUpdateSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const debt = await prisma.debt.findFirst({
      where: { id, userId: user.id },
      include: {
        payments: {
          orderBy: { date: "desc" },
          include: { account: { select: { name: true } } },
        },
      },
    });
    if (!debt) throw new AppError("Debt record not found.", 404, "NOT_FOUND");

    return NextResponse.json({
      debt: {
        ...debt,
        originalBalance: toNumber(debt.originalBalance),
        currentBalance: toNumber(debt.currentBalance),
        interestRate: toNumber(debt.interestRate),
        minimumPayment: toNumber(debt.minimumPayment),
        payments: debt.payments.map((payment) => ({
          ...payment,
          amount: toNumber(payment.amount),
          principal: toNumber(payment.principal),
          interest: toNumber(payment.interest),
        })),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const data = debtUpdateSchema.parse(await request.json());
    const existing = await prisma.debt.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Debt record not found.", 404, "NOT_FOUND");

    const originalBalance = data.originalBalance ?? toNumber(existing.originalBalance);
    if (originalBalance < toNumber(existing.currentBalance)) {
      throw new AppError(
        "Original balance cannot be lower than the current balance.",
        400,
        "INVALID_BALANCE"
      );
    }

    const debt = await prisma.debt.update({
      where: { id },
      data: {
        name: data.name,
        lender: data.lender,
        type: data.type,
        originalBalance: data.originalBalance,
        interestRate: data.interestRate,
        minimumPayment: data.minimumPayment,
        dueDay: data.dueDay,
        currency: data.currency,
        notes: data.notes,
      },
    });

    return NextResponse.json({
      debt: {
        ...debt,
        originalBalance: toNumber(debt.originalBalance),
        currentBalance: toNumber(debt.currentBalance),
        interestRate: toNumber(debt.interestRate),
        minimumPayment: toNumber(debt.minimumPayment),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const existing = await prisma.debt.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Debt record not found.", 404, "NOT_FOUND");

    await prisma.debt.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
