import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { goalUpdateSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const goal = await prisma.financialGoal.findFirst({
      where: { id, userId: user.id },
      include: {
        contributions: {
          orderBy: { date: "desc" },
          include: { account: { select: { name: true } } },
        },
      },
    });

    if (!goal) throw new AppError("Goal not found.", 404, "NOT_FOUND");

    return NextResponse.json({
      goal: {
        ...goal,
        targetAmount: toNumber(goal.targetAmount),
        currentAmount: toNumber(goal.currentAmount),
        contributions: goal.contributions.map((contribution) => ({
          ...contribution,
          amount: toNumber(contribution.amount),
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
    const data = goalUpdateSchema.parse(await request.json());
    const existing = await prisma.financialGoal.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Goal not found.", 404, "NOT_FOUND");

    const targetAmount = data.targetAmount ?? toNumber(existing.targetAmount);
    const reachedTarget = toNumber(existing.currentAmount) >= targetAmount;
    const goal = await prisma.financialGoal.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        targetAmount: data.targetAmount,
        currency: data.currency,
        targetDate: data.targetDate,
        category: data.category,
        color: data.color,
        icon: data.icon,
        priority: data.priority,
        status: reachedTarget ? "COMPLETED" : data.status,
      },
    });

    return NextResponse.json({
      goal: {
        ...goal,
        targetAmount: toNumber(goal.targetAmount),
        currentAmount: toNumber(goal.currentAmount),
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
    const existing = await prisma.financialGoal.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Goal not found.", 404, "NOT_FOUND");

    await prisma.financialGoal.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
