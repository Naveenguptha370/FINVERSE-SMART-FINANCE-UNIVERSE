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
