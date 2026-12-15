import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { budgetSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { addMoney, calculatePercentage, sumMoney, toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const now = new Date();
    const month = Number(searchParams.get("month") || now.getMonth() + 1);
    const year = Number(searchParams.get("year") || now.getFullYear());

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);

    const [budget, expenses, historyBudgets, categories] = await Promise.all([
      prisma.budget.findUnique({
        where: { userId_month_year: { userId: user.id, month, year } },
        include: { categories: { include: { category: true } } },
      }),
      prisma.transaction.findMany({
        where: { userId: user.id, type: "EXPENSE", date: { gte: start, lte: end } },
      }),
      prisma.budget.findMany({
        where: { userId: user.id },
        orderBy: [{ year: "desc" }, { month: "desc" }],
        take: 6,
      }),
      prisma.category.findMany({
        where: { userId: user.id, type: { in: ["EXPENSE", "BOTH"] } },
        orderBy: { name: "asc" },
      }),
    ]);

    const spentByCategory = new Map<string, number>();
    for (const tx of expenses) {
      if (!tx.categoryId) continue;
      const prev = spentByCategory.get(tx.categoryId) ?? 0;
      spentByCategory.set(tx.categoryId, toNumber(addMoney(prev, tx.baseAmount)));
    }

    const totalSpent = toNumber(sumMoney(expenses.map((e) => e.baseAmount)));

    return NextResponse.json({
      month,
      year,
      totalSpent,
      currency: user.baseCurrency,
      budget: budget
        ? {
            ...budget,
            totalLimit: toNumber(budget.totalLimit),
            utilization: calculatePercentage(totalSpent, budget.totalLimit),
            categories: budget.categories.map((bc) => {
              const spent = spentByCategory.get(bc.categoryId) ?? 0;
              const limit = toNumber(bc.limitAmount);
              return {
                ...bc,
                limitAmount: limit,
                spent,
                utilization: calculatePercentage(spent, limit),
                isAlert: limit > 0 && calculatePercentage(spent, limit) >= bc.alertThreshold,
                isOver: limit > 0 && spent > limit,
              };
            }),
          }
        : null,
      history: historyBudgets.map((b) => ({
        id: b.id,
        name: b.name,
        month: b.month,
        year: b.year,
        totalLimit: toNumber(b.totalLimit),
      })),
      availableCategories: categories,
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
    const data = budgetSchema.parse(body);

    if (data.categories?.length) {
      const categoryIds = data.categories.map((category) => category.categoryId);
      const ownedCategories = await prisma.category.count({
        where: { id: { in: categoryIds }, userId: user.id },
      });
      if (ownedCategories !== categoryIds.length) {
        throw new AppError("One or more categories were not found.", 404, "CATEGORY_NOT_FOUND");
      }
    }

    const saved = await prisma.$transaction(async (tx) => {
      const budget = await tx.budget.upsert({
        where: {
          userId_month_year: { userId: user.id, month: data.month, year: data.year },
        },
        update: {
          name: data.name,
          totalLimit: data.totalLimit,
          currency: data.currency,
          notes: data.notes || null,
        },
        create: {
          userId: user.id,
          name: data.name,
          month: data.month,
          year: data.year,
          totalLimit: data.totalLimit,
          currency: data.currency,
          notes: data.notes || null,
        },
      });

      if (data.categories) {
        await tx.budgetCategory.deleteMany({ where: { budgetId: budget.id } });
        if (data.categories.length > 0) {
          await tx.budgetCategory.createMany({
            data: data.categories.map((c) => ({
              budgetId: budget.id,
              categoryId: c.categoryId,
              limitAmount: c.limitAmount,
              alertThreshold: c.alertThreshold,
            })),
          });
        }
      }

      return budget;
    });

    return NextResponse.json(
      { budget: { ...saved, totalLimit: toNumber(saved.totalLimit) } },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
