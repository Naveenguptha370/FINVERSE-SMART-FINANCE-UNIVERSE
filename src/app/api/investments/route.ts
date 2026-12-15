import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { investmentSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/errors";
import { isLiveMarketDataConfigured } from "@/lib/env";
import { calculatePercentage, mulMoney, subMoney, sumMoney, toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function GET() {
  try {
    const user = await requireUser();
    const investments = await prisma.investment.findMany({
      where: { userId: user.id },
      include: {
        transactions: { orderBy: { date: "desc" }, take: 5 },
      },
      orderBy: { createdAt: "desc" },
    });

    const enriched = investments.map((inv) => {
      const marketValue = mulMoney(inv.quantity, inv.currentPrice);
      const costBasis = mulMoney(inv.quantity, inv.averageCost);
      const gainLoss = subMoney(marketValue, costBasis);
      return {
        ...inv,
        quantity: toNumber(inv.quantity, 6),
        averageCost: toNumber(inv.averageCost),
        currentPrice: toNumber(inv.currentPrice),
        marketValue: toNumber(marketValue),
        costBasis: toNumber(costBasis),
        gainLoss: toNumber(gainLoss),
        gainLossPct: calculatePercentage(gainLoss, costBasis),
        transactions: inv.transactions.map((t) => ({
          ...t,
          quantity: toNumber(t.quantity, 6),
          price: toNumber(t.price),
          fees: toNumber(t.fees),
          totalAmount: toNumber(t.totalAmount),
        })),
      };
    });

    const totalValue = toNumber(sumMoney(enriched.map((i) => i.marketValue)));
    const totalCost = toNumber(sumMoney(enriched.map((i) => i.costBasis)));
    const totalGain = toNumber(subMoney(totalValue, totalCost));

    // Asset allocation breakdown
    const allocMap = new Map<string, number>();
    for (const inv of enriched) {
      allocMap.set(inv.assetType, (allocMap.get(inv.assetType) ?? 0) + inv.marketValue);
    }

    return NextResponse.json({
      currency: user.baseCurrency,
      liveMarketDataConfigured: isLiveMarketDataConfigured(),
      summary: {
        totalValue,
        totalCost,
        totalGain,
        totalGainPct: calculatePercentage(totalGain, totalCost),
        holdingsCount: enriched.length,
      },
      allocation: Array.from(allocMap.entries()).map(([assetType, value]) => ({
        assetType,
        value: toNumber(value),
        percentage: calculatePercentage(value, totalValue),
      })),
      investments: enriched,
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
    const data = investmentSchema.parse(body);

    const investment = await prisma.investment.create({
      data: {
        userId: user.id,
        symbol: data.symbol,
        name: data.name,
        assetType: data.assetType,
        quantity: data.quantity,
        averageCost: data.averageCost,
        currentPrice: data.currentPrice,
        currency: data.currency,
        isSimulatedData: !isLiveMarketDataConfigured(),
        notes: data.notes || null,
      },
    });

    return NextResponse.json(
      {
        investment: {
          ...investment,
          quantity: toNumber(investment.quantity, 6),
          averageCost: toNumber(investment.averageCost),
          currentPrice: toNumber(investment.currentPrice),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
