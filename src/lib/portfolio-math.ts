import {
  calculatePercentage,
  mulMoney,
  subMoney,
  sumMoney,
  toDecimal,
  toNumber,
  type DecimalInput,
} from "@/lib/money";

export interface HoldingInput {
  assetType: string;
  quantity: DecimalInput;
  averageCost: DecimalInput;
  currentPrice: DecimalInput;
}

export interface HoldingValuation {
  quantity: number;
  averageCost: number;
  currentPrice: number;
  marketValue: number;
  costBasis: number;
  unrealizedGainLoss: number;
  unrealizedGainLossPct: number;
}

/**
 * Evaluates market value, cost basis, and unrealized P&L for a single holding.
 */
export function evaluateHolding(holding: HoldingInput): HoldingValuation {
  const marketValue = mulMoney(holding.quantity, holding.currentPrice);
  const costBasis = mulMoney(holding.quantity, holding.averageCost);
  const unrealizedGainLoss = subMoney(marketValue, costBasis);

  return {
    quantity: toNumber(holding.quantity, 6),
    averageCost: toNumber(holding.averageCost),
    currentPrice: toNumber(holding.currentPrice),
    marketValue: toNumber(marketValue),
    costBasis: toNumber(costBasis),
    unrealizedGainLoss: toNumber(unrealizedGainLoss),
    unrealizedGainLossPct: calculatePercentage(unrealizedGainLoss, costBasis),
  };
}

/**
 * Computes portfolio-wide valuation totals across all holdings.
 */
export function summarizePortfolio(holdings: HoldingInput[]): {
  totalValue: number;
  totalCost: number;
  totalGain: number;
  totalGainPct: number;
  holdingsCount: number;
} {
  const evaluated = holdings.map(evaluateHolding);
  const totalValue = toNumber(sumMoney(evaluated.map((h) => h.marketValue)));
  const totalCost = toNumber(sumMoney(evaluated.map((h) => h.costBasis)));
  const totalGain = toNumber(subMoney(totalValue, totalCost));

  return {
    totalValue,
    totalCost,
    totalGain,
    totalGainPct: calculatePercentage(totalGain, totalCost),
    holdingsCount: holdings.length,
  };
}

/**
 * Aggregates market value and portfolio weight percentage by asset class.
 */
export function computeAssetAllocation(
  holdings: HoldingInput[]
): { assetType: string; value: number; percentage: number }[] {
  const allocMap = new Map<string, number>();
  let totalValue = 0;

  for (const h of holdings) {
    const val = toNumber(mulMoney(h.quantity, h.currentPrice));
    totalValue = toNumber(totalValue + val);
    allocMap.set(h.assetType, toNumber((allocMap.get(h.assetType) ?? 0) + val));
  }

  return Array.from(allocMap.entries())
    .map(([assetType, value]) => ({
      assetType,
      value,
      percentage: calculatePercentage(value, totalValue),
    }))
    .sort((a, b) => b.value - a.value);
}

/**
 * Updates position quantity, weighted average cost, and realized P&L for BUY or SELL trades.
 */
export function applyInvestmentTrade(params: {
  currentQuantity: DecimalInput;
  currentAverageCost: DecimalInput;
  action: "BUY" | "SELL";
  tradeQuantity: DecimalInput;
  tradePrice: DecimalInput;
  fees?: DecimalInput;
}): { nextQuantity: number; nextAverageCost: number; realizedGainLoss: number } {
  const curQty = toDecimal(params.currentQuantity);
  const curAvg = toDecimal(params.currentAverageCost);
  const qty = toDecimal(params.tradeQuantity);
  const price = toDecimal(params.tradePrice);
  const fees = toDecimal(params.fees ?? 0);

  if (params.action === "BUY") {
    const prevCost = curQty.times(curAvg);
    const addedCost = qty.times(price).plus(fees);
    const nextQty = curQty.plus(qty);
    const nextAvg = nextQty.gt(0) ? prevCost.plus(addedCost).dividedBy(nextQty) : curAvg;
    return {
      nextQuantity: toNumber(nextQty, 6),
      nextAverageCost: toNumber(nextAvg, 2),
      realizedGainLoss: 0,
    };
  }

  const soldQty = qty.gt(curQty) ? curQty : qty;
  const nextQty = curQty.minus(soldQty);
  const proceeds = soldQty.times(price).minus(fees);
  const cost = soldQty.times(curAvg);
  return {
    nextQuantity: toNumber(nextQty, 6),
    nextAverageCost: nextQty.gt(0) ? toNumber(curAvg, 2) : 0,
    realizedGainLoss: toNumber(proceeds.minus(cost), 2),
  };
}
