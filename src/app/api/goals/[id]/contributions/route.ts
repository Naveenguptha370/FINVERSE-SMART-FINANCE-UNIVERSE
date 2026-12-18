import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { goalContributionSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { addMoney, calculatePercentage, subMoney, toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json();
    const data = goalContributionSchema.parse(body);

    const goal = await prisma.financialGoal.findFirst({ where: { id, userId: user.id } });
    if (!goal) throw new AppError("Goal not found.", 404, "NOT_FOUND");
    if (goal.status === "CANCELLED") {
      throw new AppError("Cannot contribute to a cancelled goal.", 400, "GOAL_CANCELLED");
    }

    if (data.accountId) {
      const account = await prisma.account.findFirst({
        where: { id: data.accountId, userId: user.id },
      });
      if (!account) throw new AppError("Account not found.", 404, "NOT_FOUND");
    }

    const result = await prisma.$transaction(async (tx) => {
      const nextAmount = addMoney(goal.currentAmount, data.amount);
      const prevPct = calculatePercentage(goal.currentAmount, goal.targetAmount);
      const nextPct = calculatePercentage(nextAmount, goal.targetAmount);

      const contribution = await tx.goalContribution.create({
        data: {
          goalId: goal.id,
          accountId: data.accountId || null,
          amount: data.amount,
          note: data.note || null,
          date: data.date || new Date(),
        },
      });

      const updatedGoal = await tx.financialGoal.update({
        where: { id: goal.id },
        data: {
          currentAmount: nextAmount.toNumber(),
          status: nextAmount.gte(goal.targetAmount) ? "COMPLETED" : goal.status,
        },
      });

      if (data.accountId) {
        const account = await tx.account.findUniqueOrThrow({ where: { id: data.accountId } });
        await tx.account.update({
          where: { id: data.accountId },
          data: { balance: subMoney(account.balance, data.amount).toNumber() },
        });
      }

      // Milestone notification check (25%, 50%, 75%, 100%)
      for (const milestone of [25, 50, 75, 100]) {
        if (prevPct < milestone && nextPct >= milestone) {
          await tx.notification.create({
            data: {
              userId: user.id,
              type: "GOAL_MILESTONE",
              title:
                milestone === 100
                  ? `Goal Completed: ${goal.name}!`
                  : `${goal.name} reached ${milestone}%`,
              message:
                milestone === 100
                  ? `Congratulations! You reached your target for ${goal.name}.`
                  : `Great momentum! Your goal "${goal.name}" just crossed the ${milestone}% milestone.`,
              link: "/goals",
            },
          });
        }
      }

      return { contribution, updatedGoal };
    });

    return NextResponse.json({
      contribution: { ...result.contribution, amount: toNumber(result.contribution.amount) },
      goal: {
        ...result.updatedGoal,
        currentAmount: toNumber(result.updatedGoal.currentAmount),
        targetAmount: toNumber(result.updatedGoal.targetAmount),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
