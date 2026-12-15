"use client";

import * as React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/badge";
import { MoneyText } from "@/components/money-text";

interface AnalyticsData {
  currency: string;
  currentNetWorth: number;
  totalAssets: number;
  totalLiabilities: number;
  monthly: Array<{ label: string; income: number; expenses: number; net: number; savingsRate: number }>;
  netWorthHistory: Array<{ label: string; netWorth: number }>;
  categoryBreakdown: Array<{ name: string; color: string; amount: number; percentage: number }>;
}

export default function AnalyticsPage() {
  const [months, setMonths] = React.useState(6);
  const [data, setData] = React.useState<AnalyticsData | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?months=${months}`)
      .then((r) => r.json())
      .then((j) => setData(j))
      .finally(() => setLoading(false));
  }, [months]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Financial Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Cash-flow trends, net worth history, savings rate, and category breakdowns
          </p>
        </div>
        <div className="flex gap-2">
          {[3, 6, 12].map((m) => (
            <Button
              key={m}
              size="sm"
              variant={months === m ? "default" : "outline"}
              onClick={() => setMonths(m)}
            >
              {m}M
            </Button>
          ))}
        </div>
      </div>

      {loading || !data ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="glass-card"><CardContent className="p-5"><p className="text-xs text-muted-foreground">Net Worth</p><p className="mt-1 text-2xl font-bold gradient-text"><MoneyText amount={data.currentNetWorth} currency={data.currency} /></p></CardContent></Card>
            <Card className="glass-card"><CardContent className="p-5"><p className="text-xs text-muted-foreground">Total Assets</p><p className="mt-1 text-2xl font-bold text-emerald-400"><MoneyText amount={data.totalAssets} currency={data.currency} /></p></CardContent></Card>
            <Card className="glass-card"><CardContent className="p-5"><p className="text-xs text-muted-foreground">Total Liabilities</p><p className="mt-1 text-2xl font-bold text-rose-400"><MoneyText amount={data.totalLiabilities} currency={data.currency} /></p></CardContent></Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Income vs Expenses</CardTitle>
                <CardDescription>Monthly breakdown across {months} months</CardDescription>
              </CardHeader>
              <CardContent className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: "#0a1226", borderColor: "#1e293b", borderRadius: "8px", fontSize: "12px" }} />
                    <Bar dataKey="income" name="Income" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Net Worth Trajectory</CardTitle>
                <CardDescription>Estimated historical balance sheet</CardDescription>
              </CardHeader>
              <CardContent className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.netWorthHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: "#0a1226", borderColor: "#1e293b", borderRadius: "8px", fontSize: "12px" }} />
                    <Line type="monotone" dataKey="netWorth" name="Net Worth" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Expense Breakdown by Category</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.categoryBreakdown.length === 0 ? (
                <p className="text-sm text-muted-foreground">No expenses recorded in this period.</p>
              ) : (
                data.categoryBreakdown.map((c) => (
                  <div key={c.name} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                        {c.name}
                      </span>
                      <span className="font-mono">
                        <MoneyText amount={c.amount} currency={data.currency} /> ({c.percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-secondary">
                      <div className="h-full rounded-full" style={{ width: `${c.percentage}%`, backgroundColor: c.color }} />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
