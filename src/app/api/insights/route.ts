import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { addMoney, calculatePercentage, mulMoney, sumMoney, toNumber } from "@/lib/money";
import {
  answerFinancialQuestion,
  generateFinancialInsights,
  type FinancialSnapshot,
} from "@/lib/insights";

async function buildUserSnapshot(userId: string, currency: string): Promise<FinancialSnapshot> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [accounts, monthTx, debts, investments, budget, goals] = await Promise.all([
    prisma.account.findMany({ where: { userId, isArchived: false } }),
    prisma.transaction.findMany({
      where: { userId, date: { gte: monthStart } },
      include: { category: true },
    }),
    prisma.debt.findMany({ where: { userId, isPaidOff: false } }),
    prisma.investment.findMany({ where: { userId } }),
    prisma.budget.findUnique({
      where: { userId_month_year: { userId, month: now.getMonth() + 1, year: now.getFullYear() } },
    }),
    prisma.financialGoal.findMany({ where: { userId, status: "ACTIVE" } }),
  ]);

  const totalBalance = toNumber(
    sumMoney(accounts.filter((a) => a.includeInTotal).map((a) => a.balance))
  );
  const monthlyIncome = toNumber(
    sumMoney(monthTx.filter((t) => t.type === "INCOME").map((t) => t.baseAmount))
  );
  const monthlyExpenses = toNumber(
    sumMoney(monthTx.filter((t) => t.type === "EXPENSE").map((t) => t.baseAmount))
  );
  const totalDebt = toNumber(sumMoney(debts.map((d) => d.currentBalance)));
  const totalInvestments = toNumber(
    sumMoney(investments.map((i) => mulMoney(i.quantity, i.currentPrice)))
  );

  const catTotals = new Map<string, number>();
  for (const tx of monthTx) {
    if (tx.type !== "EXPENSE") continue;
    const name = tx.category?.name || "Uncategorized";
    catTotals.set(name, toNumber(addMoney(catTotals.get(name) ?? 0, tx.baseAmount)));
  }

  const topCategories = Array.from(catTotals.entries())
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const goalsProgress =
    goals.length > 0
      ? goals.reduce((acc, g) => acc + calculatePercentage(g.currentAmount, g.targetAmount), 0) /
        goals.length
      : 0;

  return {
    currency,
    totalBalance,
    monthlyIncome,
    monthlyExpenses,
    totalDebt,
    totalInvestments,
    topCategories,
    budgetUtilization: budget ? calculatePercentage(monthlyExpenses, budget.totalLimit) : 0,
    goalsProgress,
    activeGoalsCount: goals.length,
  };
}

export async function GET() {
  try {
    const user = await requireUser();
    const snapshot = await buildUserSnapshot(user.id, user.baseCurrency);
    const insights = generateFinancialInsights(snapshot);
    return NextResponse.json({
      aiGenerated: true,
      disclaimer:
        "AI-generated financial insights derived strictly from your authorized SQLite records. Informational only — never guarantees investment returns or executes transactions.",
      snapshot,
      insights,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

const askSchema = z.object({
  question: z.string().trim().min(2).max(500),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const { question } = askSchema.parse(body);

    const snapshot = await buildUserSnapshot(user.id, user.baseCurrency);
    const answer = answerFinancialQuestion(question, snapshot);

    return NextResponse.json({
      aiGenerated: true,
      question,
      answer,
      disclaimer:
        "Grounded strictly in your current FINVERSE SQLite data. Informational only.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
