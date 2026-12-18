import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { recurringSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function GET() {
  try {
    const user = await requireUser();
    const items = await prisma.recurringTransaction.findMany({
      where: { userId: user.id },
      include: {
        account: { select: { name: true } },
        category: { select: { name: true, color: true } },
      },
      orderBy: { nextDueDate: "asc" },
    });
    return NextResponse.json({
      recurring: items.map((r) => ({ ...r, amount: toNumber(r.amount) })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const body = await request.json();
    const data = recurringSchema.parse(body);
    if (data.nextDueDate < data.startDate) {
      throw new AppError("Next due date cannot be before start date.", 400, "INVALID_DATE_RANGE");
    }
    if (data.endDate && data.endDate < data.startDate) {
      throw new AppError("End date cannot be before start date.", 400, "INVALID_DATE_RANGE");
    }

    const account = await prisma.account.findFirst({
      where: { id: data.accountId, userId: user.id },
    });
    if (!account) throw new AppError("Account not found.", 404, "NOT_FOUND");

    const created = await prisma.recurringTransaction.create({
      data: {
        userId: user.id,
        accountId: data.accountId,
        categoryId: data.categoryId || null,
        type: data.type,
        amount: data.amount,
        currency: data.currency,
        description: data.description,
        merchant: data.merchant || null,
        frequency: data.frequency,
        startDate: data.startDate,
        nextDueDate: data.nextDueDate,
        endDate: data.endDate || null,
        autoPost: data.autoPost,
      },
    });
    return NextResponse.json(
      { recurring: { ...created, amount: toNumber(created.amount) } },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
