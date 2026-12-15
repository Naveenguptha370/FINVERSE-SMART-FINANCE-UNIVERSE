"use client";

import * as React from "react";
import { Plus, Target, Coins } from "lucide-react";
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
import { formatShortDate } from "@/lib/utils";

interface GoalItem {
  id: string;
  name: string;
  description: string | null;
  targetAmount: number;
  currentAmount: number;
  remaining: number;
  progress: number;
  monthlyPaceRequired: number;
  currency: string;
  targetDate: string | null;
  category: string;
  status: string;
}

export default function GoalsPage() {
  const [goals, setGoals] = React.useState<GoalItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [contribGoal, setContribGoal] = React.useState<GoalItem | null>(null);
  const [contribAmount, setContribAmount] = React.useState("");

  const [name, setName] = React.useState("");
  const [targetAmount, setTargetAmount] = React.useState("");
  const [currentAmount, setCurrentAmount] = React.useState("0");
  const [targetDate, setTargetDate] = React.useState("");
  const [category, setCategory] = React.useState("Savings");

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/goals");
      const json = await res.json();
      if (res.ok) setGoals(json.goals || []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        targetAmount: Number(targetAmount),
        currentAmount: Number(currentAmount) || 0,
        targetDate: targetDate || null,
        category,
      }),
    });
    if (!res.ok) {
      toast.error("Failed to create goal");
      return;
    }
    toast.success("Savings goal created");
    setOpen(false);
    setName("");
    setTargetAmount("");
    setCurrentAmount("0");
    load();
  };

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    const res = await fetch(`/api/goals/${contribGoal.id}/contributions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(contribAmount) }),
    });
    if (!res.ok) {
      toast.error("Contribution failed");
      return;
    }
    toast.success("Contribution added!");
    setContribGoal(null);
    setContribAmount("");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Savings Goals</h1>
          <p className="text-sm text-muted-foreground">
            Track milestones, contributions, and monthly pace required
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> New Goal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Savings Goal</DialogTitle>
              <DialogDescription>Milestone alerts fire automatically at 25%, 50%, 75%, and 100%.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Goal Name</Label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Emergency Reserve" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Target Amount</Label>
                  <Input required type="number" step="0.01" min="1" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Already Saved</Label>
                  <Input type="number" step="0.01" min="0" value={currentAmount} onChange={(e) => setCurrentAmount(e.target.value)} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Target Date</Label>
                  <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Input value={category} onChange={(e) => setCategory(e.target.value)} />
                </div>
              </div>
              <Button type="submit" className="w-full">Create Goal</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="No savings goals yet"
          description="Set a target for an emergency fund, travel, or major purchase."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => (
            <Card key={g.id} className="glass-card flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{g.name}</CardTitle>
                    <CardDescription>{g.category}</CardDescription>
                  </div>
                  <Badge variant={g.status === "COMPLETED" ? "emerald" : "cyan"}>
                    {g.progress.toFixed(0)}%
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-2xl font-bold">
                    <MoneyText amount={g.currentAmount} currency={g.currency} />
                  </p>
                  <p className="text-xs text-muted-foreground">
                    of <MoneyText amount={g.targetAmount} currency={g.currency} /> target
                  </p>
                </div>
                <Progress value={g.progress} />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{g.targetDate ? `Due ${formatShortDate(g.targetDate)}` : "No deadline"}</span>
                  {g.monthlyPaceRequired > 0 && (
                    <span>Pace: <MoneyText amount={g.monthlyPaceRequired} currency={g.currency} />/mo</span>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => setContribGoal(g)}
                >
                  <Coins className="h-4 w-4 text-emerald-400" /> Add Contribution
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(contribGoal)} onOpenChange={(o) => !o && setContribGoal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Contribute to {contribGoal?.name}</DialogTitle>
            <DialogDescription>Progress and milestone alerts update atomically.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleContribute} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Amount</Label>
              <Input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={contribAmount}
                onChange={(e) => setContribAmount(e.target.value)}
                placeholder="250.00"
              />
            </div>
            <Button type="submit" className="w-full">Record Contribution</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
