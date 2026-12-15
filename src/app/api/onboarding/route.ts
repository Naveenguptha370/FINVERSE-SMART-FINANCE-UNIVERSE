import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { currencySchema } from "@/lib/validation";
import { handleApiError } from "@/lib/errors";

const onboardingSchema = z.object({
  baseCurrency: currencySchema.default("USD"),
  monthlyIncomeTarget: z.coerce.number().nonnegative().finite().default(0),
  accountName: z.string().trim().min(1).max(120).optional(),
  accountType: z.enum(["CASH", "CHECKING", "SAVINGS", "CREDIT_CARD", "INVESTMENT"]).default("CHECKING"),
  initialBalance: z.coerce.number().finite().default(0),
  goalName: z.string().trim().max(120).optional(),
  goalTarget: z.coerce.number().positive().finite().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const data = onboardingSchema.parse(body);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          baseCurrency: data.baseCurrency,
          monthlyIncomeTarget: data.monthlyIncomeTarget,
          onboardingCompleted: true,
        },
      });

      await tx.userPreference.upsert({
        where: { userId: user.id },
        update: { currency: data.baseCurrency },
        create: { userId: user.id, currency: data.baseCurrency },
      });

      if (data.accountName) {
        await tx.account.create({
          data: {
            userId: user.id,
            name: data.accountName,
            type: data.accountType,
            currency: data.baseCurrency,
            balance: data.initialBalance,
          },
        });
      }

      if (data.goalName && data.goalTarget) {
        await tx.financialGoal.create({
          data: {
            userId: user.id,
            name: data.goalName,
            targetAmount: data.goalTarget,
            currency: data.baseCurrency,
            category: "Savings",
          },
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
