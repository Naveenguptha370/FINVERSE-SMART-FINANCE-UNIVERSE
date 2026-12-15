"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  Orbit,
  PieChart,
  Target,
  TrendingUp,
  Wallet,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Progress, Skeleton } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoneyText } from "@/components/money-text";
import { useUIStore } from "@/store/ui-store";
import { formatCurrency } from "@/lib/money";
import { formatShortDate } from "@/lib/utils";

const FinanceUniverse3D = dynamic(
  () => import("@/components/finance-universe-3d").then((m) => m.FinanceUniverse3D),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[280px] w-full rounded-xl" />,
  }
);

interface DashboardData {
  currency: string;
  summary: {
    totalBalance: number;
    totalIncome: number;
    totalExpenses: number;
    netCashFlow: number;
    savingsRate: number;
    netWorth: number;
    totalDebt: number;
    budgetLimit: number;
    budgetUsagePct: number;
    portfolioValue: number;
    portfolioGain: number;
    portfolioGainPct: number;
    hasSimulatedInvestments: boolean;
  };
  cashFlowSeries: Array<{ month: string; income: number; expenses: number }>;
  recentTransactions: Array<{
    id: string;
    description: string;
    type: string;
    amount: number;
    date: string;
    account: { name: string; color: string };
    category: { name: string; color: string } | null;
  }>;
  upcomingBills: Array<{
    id: string;
    description: string;
    amount: number;
    nextDueDate: string;
    frequency: string;
  }>;
  goals: Array<{
    id: string;
    name: string;
    currentAmount: number;
    targetAmount: number;
    progress: number;
    color: string;
  }>;
}

export default function DashboardPage() {
  const [data, setData] = React.useState<DashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const { show3DUniverse, setShow3DUniverse, hideBalances } = useUIStore();

  React.useEffect(() => {
    let active = true;
    fetch("/api/dashboard")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load dashboard");
        return json;
      })
      .then((json) => {
        if (active) setData(json);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-[340px] w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-rose-500/30 bg-rose-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-400">
            <AlertTriangle className="h-5 w-5" /> Unable to load financial overview
          </CardTitle>
          <CardDescription>{error || "Check MySQL database connectivity."}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const { summary, currency } = data;
  const kpis = [
    {
      label: "Total Balance",
      value: summary.totalBalance,
      sub: `Net worth ${hideBalances ? "••••" : formatCurrency(summary.netWorth, currency)}`,
      icon: Wallet,
      color: "text-cyan-400",
    },
    {
      label: "Monthly Income",
      value: summary.totalIncome,
      sub: "Recorded this month",
      icon: ArrowUpRight,
      color: "text-emerald-400",
    },
    {
      label: "Monthly Expenses",
      value: summary.totalExpenses,
      sub: `${summary.budgetUsagePct.toFixed(1)}% of budget used`,
      icon: ArrowDownRight,
      color: "text-rose-400",
    },
    {
      label: "Net Cash Flow",
      value: summary.netCashFlow,
      sub: `Savings rate ${summary.savingsRate.toFixed(1)}%`,
      icon: TrendingUp,
      color: summary.netCashFlow >= 0 ? "text-emerald-400" : "text-rose-400",
      signed: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Command Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Real-time snapshot across your accounts, cash flow, budgets, goals, and investments
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShow3DUniverse(!show3DUniverse)}
          >
            <Orbit className="h-4 w-4 text-cyan-400" />
            {show3DUniverse ? "Hide 3D Universe" : "Show 3D Universe"}
          </Button>
          <Button size="sm" asChild>
            <Link href="/transactions">
              <Plus className="h-4 w-4" /> Add Transaction
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className="glass-card h-full hover:border-cyan-500/35">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">{kpi.label}</span>
                    <Icon className={`h-4 w-4 ${kpi.color}`} />
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight">
                    <MoneyText amount={kpi.value} currency={currency} signed={kpi.signed} />
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Chart + 3D Universe */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className={`glass-card ${show3DUniverse ? "lg:col-span-2" : "lg:col-span-3"}`}>
          <CardHeader>
            <CardTitle>Cash Flow Trajectory (6 Months)</CardTitle>
            <CardDescription>Monthly income vs expenses from your MySQL ledger</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.cashFlowSeries}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0a1226",
                    borderColor: "#1e293b",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fill="url(#incomeGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#f43f5e"
                  strokeWidth={2}
                  fill="url(#expenseGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {show3DUniverse && (
          <FinanceUniverse3D
            className="h-[348px] w-full"
            netWorthLabel={
              hideBalances ? "••••••" : formatCurrency(summary.netWorth, currency)
            }
          />
        )}
      </div>

      {/* Budget + Investments + Goals */}
      <div className="grid gap-5 md:grid-cols-3">
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-4 w-4 text-cyan-400" /> Monthly Budget
              </CardTitle>
              <CardDescription>Current utilization</CardDescription>
            </div>
            <Link href="/budgets" className="text-xs text-cyan-400 hover:underline">
              Manage
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold">{summary.budgetUsagePct.toFixed(1)}%</span>
              <span className="text-xs text-muted-foreground">
                <MoneyText amount={summary.totalExpenses} currency={currency} /> /{" "}
                <MoneyText amount={summary.budgetLimit} currency={currency} />
              </span>
            </div>
            <Progress value={summary.budgetUsagePct} />
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-violet-400" /> Investment Portfolio
              </CardTitle>
              <CardDescription>
                {summary.hasSimulatedInvestments ? "Includes simulated prices" : "Manual valuation"}
              </CardDescription>
            </div>
            <Link href="/investments" className="text-xs text-cyan-400 hover:underline">
              View
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-2xl font-bold">
              <MoneyText amount={summary.portfolioValue} currency={currency} />
            </p>
            <Badge variant={summary.portfolioGain >= 0 ? "emerald" : "rose"}>
              <MoneyText amount={summary.portfolioGain} currency={currency} signed /> (
              {summary.portfolioGainPct.toFixed(2)}%)
            </Badge>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-4 w-4 text-emerald-400" /> Savings Goals
              </CardTitle>
              <CardDescription>{data.goals.length} active targets</CardDescription>
            </div>
            <Link href="/goals" className="text-xs text-cyan-400 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.goals.length === 0 ? (
              <p className="text-xs text-muted-foreground">No active goals yet.</p>
            ) : (
              data.goals.slice(0, 2).map((g) => (
                <div key={g.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium truncate">{g.name}</span>
                    <span className="text-muted-foreground">{g.progress.toFixed(0)}%</span>
                  </div>
                  <Progress value={g.progress} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions & Upcoming Bills */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="glass-card lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest activity across your accounts</CardDescription>
            </div>
            <Link href="/transactions" className="text-xs text-cyan-400 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentTransactions.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No transactions yet. Add your first income or expense.
              </p>
            ) : (
              <div className="divide-y divide-border/50">
                {data.recentTransactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{tx.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {tx.account.name} · {tx.category?.name || tx.type} · {formatShortDate(tx.date)}
                      </p>
                    </div>
                    <span
                      className={`ml-3 shrink-0 font-mono text-sm font-semibold ${
                        tx.type === "INCOME"
                          ? "text-emerald-400"
                          : tx.type === "EXPENSE"
                            ? "text-rose-400"
                            : "text-cyan-400"
                      }`}
                    >
                      <MoneyText
                        amount={tx.type === "EXPENSE" ? -tx.amount : tx.amount}
                        currency={currency}
                        signed={tx.type !== "TRANSFER"}
                      />
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-amber-400" /> Upcoming Bills
            </CardTitle>
            <CardDescription>Scheduled recurring expenses</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.upcomingBills.length === 0 ? (
              <p className="text-xs text-muted-foreground">No upcoming bills scheduled.</p>
            ) : (
              data.upcomingBills.map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center justify-between rounded-lg border border-border/60 bg-secondary/30 p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{bill.description}</p>
                    <p className="text-xs text-muted-foreground">
                      Due {formatShortDate(bill.nextDueDate)}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-amber-400">
                    <MoneyText amount={bill.amount} currency={currency} />
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
