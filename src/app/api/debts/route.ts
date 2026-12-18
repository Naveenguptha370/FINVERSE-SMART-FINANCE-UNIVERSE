import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { debtSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/errors";
import { calculateAmortizationSchedule, sumMoney, toNumber } from "@/lib/money";
import {
  calculateWeightedApr,
  comparePayoffStrategies,
  computeDebtPaidPercentage,
} from "@/lib/debt-strategy";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function GET() {
  try {
    const user = await requireUser();
    const debts = await prisma.debt.findMany({
      where: { userId: user.id },
      include: {
        payments: {
          orderBy: { date: "desc" },
          take: 6,
          include: { account: { select: { name: true } } },
        },
      },
      orderBy: [{ isPaidOff: "asc" }, { interestRate: "desc" }],
    });

    const active = debts.filter((d) => !d.isPaidOff);
    const totalDebt = toNumber(sumMoney(active.map((d) => d.currentBalance)));
    const totalMinPayment = toNumber(sumMoney(active.map((d) => d.minimumPayment)));
    const weightedApr = calculateWeightedApr(debts);
    const strategyComparison = comparePayoffStrategies(debts);

    return NextResponse.json({
      currency: user.baseCurrency,
      summary: {
        totalDebt,
        totalMinPayment,
        weightedApr,
        activeCount: active.length,
        strategyComparison,
      },
      debts: debts.map((d) => {
        const current = toNumber(d.currentBalance);
        const original = toNumber(d.originalBalance);
        const rate = toNumber(d.interestRate);
        const minPay = toNumber(d.minimumPayment);
        const paidPct = computeDebtPaidPercentage(original, current);
        const amortization = calculateAmortizationSchedule({
          principal: current,
          annualInterestRate: rate,
          monthlyPayment: minPay,
        });
        return {
          ...d,
          originalBalance: original,
          currentBalance: current,
          interestRate: rate,
          minimumPayment: minPay,
          paidPct,
          monthsToPayoff: Number.isFinite(amortization.monthsToPayoff)
            ? amortization.monthsToPayoff
            : null,
          projectedInterest: amortization.totalInterest,
          payments: d.payments.map((p) => ({
            ...p,
            amount: toNumber(p.amount),
            principal: toNumber(p.principal),
            interest: toNumber(p.interest),
          })),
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
    const data = debtSchema.parse(body);

    const debt = await prisma.debt.create({
      data: {
        userId: user.id,
        name: data.name,
        lender: data.lender || null,
        type: data.type,
        originalBalance: data.originalBalance,
        currentBalance: data.currentBalance,
        interestRate: data.interestRate,
        minimumPayment: data.minimumPayment,
        dueDay: data.dueDay,
        currency: data.currency,
        isPaidOff: data.currentBalance <= 0,
        notes: data.notes || null,
      },
    });

    return NextResponse.json(
      {
        debt: {
          ...debt,
          originalBalance: toNumber(debt.originalBalance),
          currentBalance: toNumber(debt.currentBalance),
          interestRate: toNumber(debt.interestRate),
          minimumPayment: toNumber(debt.minimumPayment),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
