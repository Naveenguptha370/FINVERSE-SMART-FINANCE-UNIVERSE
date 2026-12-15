"use client";

import { useUIStore } from "@/store/ui-store";
import { formatCurrency, type DecimalInput } from "@/lib/money";

export function MoneyText({
  amount,
  currency = "USD",
  className,
  signed = false,
}: {
  amount: DecimalInput;
  currency?: string;
  className?: string;
  signed?: boolean;
}) {
  const hideBalances = useUIStore((s) => s.hideBalances);
  if (hideBalances) {
    return <span className={className}>••••••</span>;
  }
  const num = Number(amount ?? 0);
  const formatted = formatCurrency(Math.abs(num), currency);
  const prefix = signed ? (num > 0 ? "+" : num < 0 ? "−" : "") : num < 0 ? "−" : "";
  return (
    <span className={className}>
      {prefix}
      {formatted}
    </span>
  );
}
