import { isLiveMarketDataConfigured } from "@/lib/env";
import { toNumber } from "@/lib/money";

export type MarketDataSource = "LIVE" | "SIMULATED";

export interface MarketQuote {
  symbol: string;
  price: number;
  source: MarketDataSource;
  disclaimer: string;
  asOf: string;
}

const SIMULATED_SEED_PRICES: Record<string, number> = {
  AAPL: 214.5,
  MSFT: 438.2,
  VOO: 518.4,
  QQQ: 486.9,
  BTC: 88400,
  ETH: 3250,
  BND: 73.1,
};

/**
 * Resolves a deterministic simulated quote or reports live API configuration status.
 */
export function getMarketQuoteDisclosure(
  symbol: string,
  fallbackPrice = 100
): MarketQuote {
  const normalized = symbol.trim().toUpperCase();
  const liveConfigured = isLiveMarketDataConfigured();

  if (liveConfigured) {
    return {
      symbol: normalized,
      price: toNumber(fallbackPrice),
      source: "LIVE",
      disclaimer: "Live market data key configured; using latest synced holding valuation.",
      asOf: new Date().toISOString(),
    };
  }

  const simulatedPrice = SIMULATED_SEED_PRICES[normalized] ?? toNumber(fallbackPrice);
  return {
    symbol: normalized,
    price: simulatedPrice,
    source: "SIMULATED",
    disclaimer:
      "Simulated reference quote: no live MARKET_DATA_API_KEY is configured.",
    asOf: new Date().toISOString(),
  };
}
