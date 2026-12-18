import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { investmentSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/errors";
import { isLiveMarketDataConfigured } from "@/lib/env";
import { toNumber } from "@/lib/money";
import {
  computeAssetAllocation,
  evaluateHolding,
  summarizePortfolio,
} from "@/lib/portfolio-math";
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
      const valuation = evaluateHolding(inv);
      return {
        ...inv,
        quantity: valuation.quantity,
        averageCost: valuation.averageCost,
        currentPrice: valuation.currentPrice,
        marketValue: valuation.marketValue,
        costBasis: valuation.costBasis,
        gainLoss: valuation.unrealizedGainLoss,
        gainLossPct: valuation.unrealizedGainLossPct,
        transactions: inv.transactions.map((t) => ({
          ...t,
          quantity: toNumber(t.quantity, 6),
          price: toNumber(t.price),
          fees: toNumber(t.fees),
          totalAmount: toNumber(t.totalAmount),
        })),
      };
    });

    const summary = summarizePortfolio(investments);
    const allocation = computeAssetAllocation(investments);

    return NextResponse.json({
      currency: user.baseCurrency,
      liveMarketDataConfigured: isLiveMarketDataConfigured(),
      summary,
      allocation,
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
