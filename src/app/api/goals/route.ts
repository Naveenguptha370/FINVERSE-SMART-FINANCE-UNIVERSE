import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { goalSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/errors";
import { calculatePercentage, divMoney, subMoney, toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function GET() {
  try {
    const user = await requireUser();
    const goals = await prisma.financialGoal.findMany({
      where: { userId: user.id },
      include: {
        contributions: {
          orderBy: { date: "desc" },
          take: 10,
          include: { account: { select: { name: true } } },
        },
      },
      orderBy: [{ status: "asc" }, { priority: "asc" }, { createdAt: "desc" }],
    });

    const now = new Date();
    return NextResponse.json({
      currency: user.baseCurrency,
      goals: goals.map((g) => {
        const remaining = subMoney(g.targetAmount, g.currentAmount);
        let monthlyPaceRequired = 0;
        if (g.targetDate && remaining.gt(0)) {
          const months = Math.max(
            1,
            (g.targetDate.getFullYear() - now.getFullYear()) * 12 +
              (g.targetDate.getMonth() - now.getMonth())
          );
          monthlyPaceRequired = toNumber(divMoney(remaining, months));
        }

        return {
          ...g,
          targetAmount: toNumber(g.targetAmount),
          currentAmount: toNumber(g.currentAmount),
          remaining: Math.max(0, toNumber(remaining)),
          progress: calculatePercentage(g.currentAmount, g.targetAmount),
          monthlyPaceRequired,
          contributions: g.contributions.map((c) => ({ ...c, amount: toNumber(c.amount) })),
        };
      }),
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
    const data = goalSchema.parse(body);

    const status = data.currentAmount >= data.targetAmount ? "COMPLETED" : "ACTIVE";
    const goal = await prisma.financialGoal.create({
      data: {
        userId: user.id,
        name: data.name,
        description: data.description || null,
        targetAmount: data.targetAmount,
        currentAmount: data.currentAmount,
        currency: data.currency,
        targetDate: data.targetDate || null,
        category: data.category,
        color: data.color,
        icon: data.icon,
        priority: data.priority,
        status,
      },
    });

    return NextResponse.json(
      {
        goal: {
          ...goal,
          targetAmount: toNumber(goal.targetAmount),
          currentAmount: toNumber(goal.currentAmount),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
