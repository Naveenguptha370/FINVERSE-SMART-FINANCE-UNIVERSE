import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import {
  addMoney,
  calculatePercentage,
  calculateSavingsRate,
  mulMoney,
  subMoney,
  sumMoney,
  toNumber,
} from "@/lib/money";

export async function GET() {
  try {
    const user = await requireUser();
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      accounts,
      recentTransactions,
      monthTransactions,
      sixMonthTransactions,
      upcomingBills,
      goals,
      investments,
      debts,
      budget,
    ] = await Promise.all([
      prisma.account.findMany({ where: { userId: user.id, isArchived: false } }),
      prisma.transaction.findMany({
        where: { userId: user.id },
        include: { account: { select: { name: true, color: true } }, category: true },
        orderBy: { date: "desc" },
        take: 8,
      }),
      prisma.transaction.findMany({
        where: { userId: user.id, date: { gte: monthStart, lte: monthEnd } },
      }),
      prisma.transaction.findMany({
        where: { userId: user.id, date: { gte: sixMonthsAgo, lte: monthEnd } },
        orderBy: { date: "asc" },
      }),
      prisma.recurringTransaction.findMany({
        where: { userId: user.id, isActive: true, type: "EXPENSE" },
        include: { account: { select: { name: true } }, category: true },
        orderBy: { nextDueDate: "asc" },
        take: 5,
      }),
      prisma.financialGoal.findMany({
        where: { userId: user.id, status: "ACTIVE" },
        orderBy: { priority: "asc" },
        take: 4,
      }),
      prisma.investment.findMany({ where: { userId: user.id } }),
      prisma.debt.findMany({ where: { userId: user.id, isPaidOff: false } }),
      prisma.budget.findUnique({
        where: {
          userId_month_year: {
            userId: user.id,
            month: now.getMonth() + 1,
            year: now.getFullYear(),
          },
        },
        include: { categories: { include: { category: true } } },
      }),
    ]);

    const totalBalance = sumMoney(
      accounts.filter((a) => a.includeInTotal).map((a) => a.balance)
    );
    const totalIncome = sumMoney(
      monthTransactions.filter((t) => t.type === "INCOME").map((t) => t.baseAmount)
    );
    const totalExpenses = sumMoney(
      monthTransactions.filter((t) => t.type === "EXPENSE").map((t) => t.baseAmount)
    );
    const netCashFlow = subMoney(totalIncome, totalExpenses);
    const savingsRate = calculateSavingsRate(totalIncome, totalExpenses);

    const portfolioValue = sumMoney(
      investments.map((inv) => mulMoney(inv.quantity, inv.currentPrice))
    );
    const portfolioCost = sumMoney(
      investments.map((inv) => mulMoney(inv.quantity, inv.averageCost))
    );
    const portfolioGain = subMoney(portfolioValue, portfolioCost);
    const totalDebt = sumMoney(debts.map((d) => d.currentBalance));
    const netWorth = subMoney(addMoney(totalBalance, portfolioValue), totalDebt);

    const budgetLimit = budget ? toNumber(budget.totalLimit) : 0;
    const budgetUsagePct = budgetLimit > 0 ? calculatePercentage(totalExpenses, budgetLimit) : 0;

    // 6-month cashflow series
    const monthBuckets = new Map<string, { month: string; income: number; expenses: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleString("en-US", { month: "short" });
      monthBuckets.set(key, { month: label, income: 0, expenses: 0 });
    }
    for (const tx of sixMonthTransactions) {
      const key = `${tx.date.getFullYear()}-${String(tx.date.getMonth() + 1).padStart(2, "0")}`;
      const bucket = monthBuckets.get(key);
      if (!bucket) continue;
      if (tx.type === "INCOME") bucket.income = toNumber(addMoney(bucket.income, tx.baseAmount));
      if (tx.type === "EXPENSE") bucket.expenses = toNumber(addMoney(bucket.expenses, tx.baseAmount));
    }

    return NextResponse.json({
      currency: user.baseCurrency,
      summary: {
        totalBalance: toNumber(totalBalance),
        totalIncome: toNumber(totalIncome),
        totalExpenses: toNumber(totalExpenses),
        netCashFlow: toNumber(netCashFlow),
        savingsRate,
        netWorth: toNumber(netWorth),
        totalDebt: toNumber(totalDebt),
        budgetLimit,
        budgetUsagePct,
        portfolioValue: toNumber(portfolioValue),
        portfolioGain: toNumber(portfolioGain),
        portfolioGainPct: calculatePercentage(portfolioGain, portfolioCost),
        hasSimulatedInvestments: investments.some((i) => i.isSimulatedData),
      },
      cashFlowSeries: Array.from(monthBuckets.values()),
      recentTransactions: recentTransactions.map((tx) => ({
        ...tx,
        amount: toNumber(tx.amount),
        baseAmount: toNumber(tx.baseAmount),
      })),
      upcomingBills: upcomingBills.map((b) => ({
        ...b,
        amount: toNumber(b.amount),
      })),
      goals: goals.map((g) => ({
        ...g,
        targetAmount: toNumber(g.targetAmount),
        currentAmount: toNumber(g.currentAmount),
        progress: calculatePercentage(g.currentAmount, g.targetAmount),
      })),
      investmentsCount: investments.length,
      accountsCount: accounts.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
