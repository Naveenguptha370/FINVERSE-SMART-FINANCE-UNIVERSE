import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { investmentUpdateSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { isLiveMarketDataConfigured } from "@/lib/env";
import { calculatePercentage, mulMoney, subMoney, toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const investment = await prisma.investment.findFirst({
      where: { id, userId: user.id },
      include: { transactions: { orderBy: { date: "desc" } } },
    });
    if (!investment) throw new AppError("Investment holding not found.", 404, "NOT_FOUND");

    const marketValue = mulMoney(investment.quantity, investment.currentPrice);
    const costBasis = mulMoney(investment.quantity, investment.averageCost);
    const gainLoss = subMoney(marketValue, costBasis);
    return NextResponse.json({
      investment: {
        ...investment,
        quantity: toNumber(investment.quantity, 6),
        averageCost: toNumber(investment.averageCost),
        currentPrice: toNumber(investment.currentPrice),
        marketValue: toNumber(marketValue),
        costBasis: toNumber(costBasis),
        gainLoss: toNumber(gainLoss),
        gainLossPct: calculatePercentage(gainLoss, costBasis),
        transactions: investment.transactions.map((transaction) => ({
          ...transaction,
          quantity: toNumber(transaction.quantity, 6),
          price: toNumber(transaction.price),
          fees: toNumber(transaction.fees),
          totalAmount: toNumber(transaction.totalAmount),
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
    const data = investmentUpdateSchema.parse(await request.json());
    const existing = await prisma.investment.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Investment holding not found.", 404, "NOT_FOUND");

    const currentPriceChanged = data.currentPrice !== undefined;
    const investment = await prisma.investment.update({
      where: { id },
      data: {
        symbol: data.symbol,
        name: data.name,
        assetType: data.assetType,
        currentPrice: data.currentPrice,
        currency: data.currency,
        notes: data.notes,
        isSimulatedData: isLiveMarketDataConfigured() ? undefined : true,
        lastPriceUpdate: currentPriceChanged ? new Date() : undefined,
      },
    });

    return NextResponse.json({
      investment: {
        ...investment,
        quantity: toNumber(investment.quantity, 6),
        averageCost: toNumber(investment.averageCost),
        currentPrice: toNumber(investment.currentPrice),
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
    const existing = await prisma.investment.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new AppError("Investment holding not found.", 404, "NOT_FOUND");

    await prisma.investment.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
