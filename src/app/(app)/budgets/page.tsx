"use client";

import * as React from "react";
import { PieChart, Plus, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Progress, Skeleton } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { MoneyText } from "@/components/money-text";
import { getMonthName } from "@/lib/utils";

interface BudgetResponse {
  month: number;
  year: number;
  totalSpent: number;
  currency: string;
  budget: {
    id: string;
    name: string;
    totalLimit: number;
    utilization: number;
    categories: Array<{
      id: string;
      categoryId: string;
      limitAmount: number;
      spent: number;
      utilization: number;
      isAlert: boolean;
      isOver: boolean;
      category: { name: string; color: string };
    }>;
  } | null;
}

export default function BudgetsPage() {
  const [data, setData] = React.useState<BudgetResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("Core Monthly Plan");
  const [totalLimit, setTotalLimit] = React.useState("4000");

  const now = new Date();
  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/budgets?month=${now.getMonth() + 1}&year=${now.getFullYear()}`);
      const json = await res.json();
      if (res.ok) setData(json);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/budgets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        totalLimit: Number(totalLimit),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Could not save budget");
      return;
    }
    toast.success("Monthly budget updated");
    setOpen(false);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Budgets</h1>
          <p className="text-sm text-muted-foreground">
            {getMonthName(now.getMonth() + 1)} {now.getFullYear()} spending caps and category alerts
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> Set Monthly Budget
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Configure Monthly Budget</DialogTitle>
              <DialogDescription>Set your overall spending ceiling for this month.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Budget Name</Label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Total Monthly Limit</Label>
                <Input required type="number" min="1" step="0.01" value={totalLimit} onChange={(e) => setTotalLimit(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">Save Budget</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : !data?.budget ? (
        <EmptyState
          icon={<PieChart className="h-6 w-6" />}
          title="No budget set for this month"
          description="Create a monthly spending limit to track utilization and receive category alerts."
        />
      ) : (
        <>
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>{data.budget.name}</CardTitle>
                <CardDescription>Overall monthly spending progress</CardDescription>
              </div>
              <Badge variant={data.budget.utilization >= 95 ? "rose" : data.budget.utilization >= 80 ? "amber" : "emerald"}>
                {data.budget.utilization.toFixed(1)}% Used
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold">
                  <MoneyText amount={data.totalSpent} currency={data.currency} />
                </span>
                <span className="text-sm text-muted-foreground">
                  of <MoneyText amount={data.budget.totalLimit} currency={data.currency} />
                </span>
              </div>
              <Progress
                value={data.budget.utilization}
                indicatorClassName={
                  data.budget.utilization >= 100
                    ? "bg-rose-500"
                    : data.budget.utilization >= 80
                      ? "bg-amber-500"
                      : undefined
                }
              />
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            {data.budget.categories.map((cat) => (
              <Card key={cat.id} className="glass-card">
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: cat.category.color }}
                      />
                      <span className="font-semibold">{cat.category.name}</span>
                    </div>
                    {cat.isOver ? (
                      <Badge variant="rose"><AlertTriangle className="h-3 w-3" /> Over</Badge>
                    ) : cat.isAlert ? (
                      <Badge variant="amber">Near Limit</Badge>
                    ) : (
                      <Badge variant="emerald">On Track</Badge>
                    )}
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span><MoneyText amount={cat.spent} currency={data.currency} /> spent</span>
                    <span><MoneyText amount={cat.limitAmount} currency={data.currency} /> limit</span>
                  </div>
                  <Progress value={cat.utilization} />
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
