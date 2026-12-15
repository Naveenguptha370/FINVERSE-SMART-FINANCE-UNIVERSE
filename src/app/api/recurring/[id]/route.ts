import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { recurringUpdateSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const item = await prisma.recurringTransaction.findFirst({
      where: { id, userId: user.id },
      include: {
        account: { select: { name: true } },
        category: { select: { name: true, color: true } },
      },
    });
    if (!item) throw new AppError("Recurring transaction not found.", 404, "NOT_FOUND");
    return NextResponse.json({ recurring: { ...item, amount: toNumber(item.amount) } });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const data = recurringUpdateSchema.parse(await request.json());
    const existing = await prisma.recurringTransaction.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Recurring transaction not found.", 404, "NOT_FOUND");

    if (data.accountId) {
      const account = await prisma.account.findFirst({ where: { id: data.accountId, userId: user.id } });
      if (!account) throw new AppError("Account not found.", 404, "NOT_FOUND");
    }
    if (data.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: data.categoryId, userId: user.id },
      });
      if (!category) throw new AppError("Category not found.", 404, "NOT_FOUND");
    }

    const item = await prisma.recurringTransaction.update({
      where: { id },
      data: {
        accountId: data.accountId,
        categoryId: data.categoryId,
        type: data.type,
        amount: data.amount,
        currency: data.currency,
        description: data.description,
        merchant: data.merchant,
        frequency: data.frequency,
        startDate: data.startDate,
        nextDueDate: data.nextDueDate,
        endDate: data.endDate,
        isActive: data.isActive,
        autoPost: data.autoPost,
      },
      include: {
        account: { select: { name: true } },
        category: { select: { name: true, color: true } },
      },
    });
    return NextResponse.json({ recurring: { ...item, amount: toNumber(item.amount) } });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const existing = await prisma.recurringTransaction.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Recurring transaction not found.", 404, "NOT_FOUND");

    await prisma.recurringTransaction.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
