import { NextRequest, NextResponse } from "next/server";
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

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const monthsCount = Math.min(12, Math.max(3, Number(searchParams.get("months") || 6)));

    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - (monthsCount - 1), 1);

    const [transactions, accounts, investments, debts] = await Promise.all([
      prisma.transaction.findMany({
        where: { userId: user.id, date: { gte: start } },
        include: { category: true },
        orderBy: { date: "asc" },
      }),
      prisma.account.findMany({ where: { userId: user.id, isArchived: false } }),
      prisma.investment.findMany({ where: { userId: user.id } }),
      prisma.debt.findMany({ where: { userId: user.id, isPaidOff: false } }),
    ]);

    const liquidAssets = sumMoney(accounts.filter((a) => a.includeInTotal).map((a) => a.balance));
    const investmentTotal = sumMoney(
      investments.map((i) => mulMoney(i.quantity, i.currentPrice))
    );
    const debtTotal = sumMoney(debts.map((d) => d.currentBalance));
    const currentNetWorth = subMoney(addMoney(liquidAssets, investmentTotal), debtTotal);

    const monthlyMap = new Map<
      string,
      { label: string; income: number; expenses: number; net: number; savingsRate: number }
    >();

    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyMap.set(key, {
        label: d.toLocaleString("en-US", { month: "short", year: "2-digit" }),
        income: 0,
        expenses: 0,
        net: 0,
        savingsRate: 0,
      });
    }

    const categoryTotals = new Map<string, { name: string; color: string; amount: number }>();

    for (const tx of transactions) {
      const key = `${tx.date.getFullYear()}-${String(tx.date.getMonth() + 1).padStart(2, "0")}`;
      const bucket = monthlyMap.get(key);
      if (bucket) {
        if (tx.type === "INCOME") bucket.income = toNumber(addMoney(bucket.income, tx.baseAmount));
        if (tx.type === "EXPENSE") {
          bucket.expenses = toNumber(addMoney(bucket.expenses, tx.baseAmount));
        }
      }

      if (tx.type === "EXPENSE") {
        const catName = tx.category?.name || "Uncategorized";
        const catColor = tx.category?.color || "#64748b";
        const existing = categoryTotals.get(catName) ?? { name: catName, color: catColor, amount: 0 };
        existing.amount = toNumber(addMoney(existing.amount, tx.baseAmount));
        categoryTotals.set(catName, existing);
      }
    }

    const monthly = Array.from(monthlyMap.values()).map((m) => ({
      ...m,
      net: toNumber(subMoney(m.income, m.expenses)),
      savingsRate: calculateSavingsRate(m.income, m.expenses),
    }));

    // Reconstruct net worth history backwards from current net worth
    let runningNW = toNumber(currentNetWorth);
    const netWorthHistory = [...monthly]
      .reverse()
      .map((m) => {
        const point = { label: m.label, netWorth: toNumber(runningNW) };
        runningNW = toNumber(subMoney(runningNW, m.net));
        return point;
      })
      .reverse();

    const totalExpenses = toNumber(
      sumMoney(Array.from(categoryTotals.values()).map((c) => c.amount))
    );
    const categoryBreakdown = Array.from(categoryTotals.values())
      .sort((a, b) => b.amount - a.amount)
      .map((c) => ({ ...c, percentage: calculatePercentage(c.amount, totalExpenses) }));

    return NextResponse.json({
      currency: user.baseCurrency,
      months: monthsCount,
      currentNetWorth: toNumber(currentNetWorth),
      totalAssets: toNumber(addMoney(liquidAssets, investmentTotal)),
      totalLiabilities: toNumber(debtTotal),
      monthly,
      netWorthHistory,
      categoryBreakdown,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
