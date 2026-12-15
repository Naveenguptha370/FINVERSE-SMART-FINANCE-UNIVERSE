"use client";

import * as React from "react";
import { ResponsiveContainer, PieChart as RePieChart, Pie, Cell, Tooltip } from "recharts";
import { Plus, TrendingUp, Info } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Skeleton } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input, Label, SelectNative } from "@/components/ui/input";
import { MoneyText } from "@/components/money-text";

const COLORS = ["#06b6d4", "#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#f43f5e"];

interface InvestmentsResponse {
  currency: string;
  liveMarketDataConfigured: boolean;
  summary: {
    totalValue: number;
    totalCost: number;
    totalGain: number;
    totalGainPct: number;
    holdingsCount: number;
  };
  allocation: Array<{ assetType: string; value: number; percentage: number }>;
  investments: Array<{
    id: string;
    symbol: string;
    name: string;
    assetType: string;
    quantity: number;
    averageCost: number;
    currentPrice: number;
    marketValue: number;
    gainLoss: number;
    gainLossPct: number;
    isSimulatedData: boolean;
  }>;
}

export default function InvestmentsPage() {
  const [data, setData] = React.useState<InvestmentsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);

  const [symbol, setSymbol] = React.useState("");
  const [name, setName] = React.useState("");
  const [assetType, setAssetType] = React.useState("STOCK");
  const [quantity, setQuantity] = React.useState("");
  const [averageCost, setAverageCost] = React.useState("");
  const [currentPrice, setCurrentPrice] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/investments");
      const json = await res.json();
      if (res.ok) setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/investments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        symbol,
        name,
        assetType,
        quantity: Number(quantity),
        averageCost: Number(averageCost),
        currentPrice: Number(currentPrice),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Could not add holding");
      return;
    }
    toast.success("Holding added");
    setOpen(false);
    setSymbol("");
    setName("");
    setQuantity("");
    setAverageCost("");
    setCurrentPrice("");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Investments</h1>
          <p className="text-sm text-muted-foreground">
            Manual portfolio valuation, asset allocation, and profit/loss tracking
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> Add Holding
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Investment Holding</DialogTitle>
              <DialogDescription>Track stocks, ETFs, crypto, bonds, and more.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Symbol</Label>
                  <Input required value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="VTI" />
                </div>
                <div className="space-y-1.5">
                  <Label>Asset Type</Label>
                  <SelectNative value={assetType} onChange={(e) => setAssetType(e.target.value)}>
                    <option value="STOCK">Stock</option>
                    <option value="ETF">ETF</option>
                    <option value="CRYPTO">Crypto</option>
                    <option value="BOND">Bond</option>
                    <option value="MUTUAL_FUND">Mutual Fund</option>
                    <option value="REAL_ESTATE">Real Estate</option>
                    <option value="CASH">Cash</option>
                  </SelectNative>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Asset Name</Label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Vanguard Total Stock Market" />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Quantity</Label>
                  <Input required type="number" step="0.0001" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Avg Cost</Label>
                  <Input required type="number" step="0.01" value={averageCost} onChange={(e) => setAverageCost(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Current Price</Label>
                  <Input required type="number" step="0.01" value={currentPrice} onChange={(e) => setCurrentPrice(e.target.value)} />
                </div>
              </div>
              <Button type="submit" className="w-full">Save Holding</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {!data?.liveMarketDataConfigured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            <strong>Simulated Market Data Notice:</strong> No live market-data API key is
            configured. Asset prices shown below are manually entered or simulated for planning.
            FINVERSE never guarantees investment returns.
          </p>
        </div>
      )}

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : !data || data.investments.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" />}
          title="No investments tracked"
          description="Add your first holding to visualize asset allocation and profit/loss."
        />
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="glass-card lg:col-span-2">
              <CardHeader>
                <CardTitle>Portfolio Summary</CardTitle>
                <CardDescription>{data.summary.holdingsCount} tracked positions</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-muted-foreground">Market Value</p>
                  <p className="mt-1 text-2xl font-bold">
                    <MoneyText amount={data.summary.totalValue} currency={data.currency} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Cost Basis</p>
                  <p className="mt-1 text-2xl font-bold">
                    <MoneyText amount={data.summary.totalCost} currency={data.currency} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Unrealized P&amp;L</p>
                  <p className={`mt-1 text-2xl font-bold ${data.summary.totalGain >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    <MoneyText amount={data.summary.totalGain} currency={data.currency} signed />
                  </p>
                  <Badge variant={data.summary.totalGain >= 0 ? "emerald" : "rose"} className="mt-1">
                    {data.summary.totalGainPct.toFixed(2)}%
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Asset Allocation</CardTitle>
              </CardHeader>
              <CardContent className="h-[190px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Pie data={data.allocation} dataKey="value" nameKey="assetType" innerRadius={48} outerRadius={72} paddingAngle={3}>
                      {data.allocation.map((entry, idx) => (
                        <Cell key={entry.assetType} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0a1226", borderColor: "#1e293b", borderRadius: "8px", fontSize: "12px" }}
                    />
                  </RePieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Holdings</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3 pr-4">Symbol</th>
                    <th className="py-3 pr-4">Type</th>
                    <th className="py-3 pr-4 text-right">Qty</th>
                    <th className="py-3 pr-4 text-right">Price</th>
                    <th className="py-3 pr-4 text-right">Value</th>
                    <th className="py-3 text-right">P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {data.investments.map((inv) => (
                    <tr key={inv.id} className="hover:bg-secondary/30">
                      <td className="py-3 pr-4">
                        <p className="font-semibold">{inv.symbol}</p>
                        <p className="text-xs text-muted-foreground">{inv.name}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="violet">{inv.assetType}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono">{inv.quantity}</td>
                      <td className="py-3 pr-4 text-right font-mono">
                        <MoneyText amount={inv.currentPrice} currency={data.currency} />
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-semibold">
                        <MoneyText amount={inv.marketValue} currency={data.currency} />
                      </td>
                      <td className={`py-3 text-right font-mono ${inv.gainLoss >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                        <MoneyText amount={inv.gainLoss} currency={data.currency} signed /> ({inv.gainLossPct.toFixed(1)}%)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
