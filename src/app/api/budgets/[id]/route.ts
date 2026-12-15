import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { budgetUpdateSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const budget = await prisma.budget.findFirst({
      where: { id, userId: user.id },
      include: { categories: { include: { category: true } } },
    });
    if (!budget) throw new AppError("Budget not found.", 404, "NOT_FOUND");

    return NextResponse.json({
      budget: {
        ...budget,
        totalLimit: toNumber(budget.totalLimit),
        categories: budget.categories.map((item) => ({
          ...item,
          limitAmount: toNumber(item.limitAmount),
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
    const data = budgetUpdateSchema.parse(await request.json());
    const existing = await prisma.budget.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Budget not found.", 404, "NOT_FOUND");

    if (data.categories?.length) {
      const categoryIds = data.categories.map((category) => category.categoryId);
      const ownedCategories = await prisma.category.count({
        where: { id: { in: categoryIds }, userId: user.id },
      });
      if (ownedCategories !== categoryIds.length) {
        throw new AppError("One or more categories were not found.", 404, "CATEGORY_NOT_FOUND");
      }
    }

    const budget = await prisma.$transaction(async (tx) => {
      const updated = await tx.budget.update({
        where: { id },
        data: {
          name: data.name,
          month: data.month,
          year: data.year,
          totalLimit: data.totalLimit,
          currency: data.currency,
          notes: data.notes,
        },
      });

      if (data.categories) {
        await tx.budgetCategory.deleteMany({ where: { budgetId: id } });
        if (data.categories.length > 0) {
          await tx.budgetCategory.createMany({
            data: data.categories.map((category) => ({
              budgetId: id,
              categoryId: category.categoryId,
              limitAmount: category.limitAmount,
              alertThreshold: category.alertThreshold,
            })),
          });
        }
      }
      return updated;
    });

    return NextResponse.json({ budget: { ...budget, totalLimit: toNumber(budget.totalLimit) } });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const existing = await prisma.budget.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Budget not found.", 404, "NOT_FOUND");

    await prisma.budget.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
