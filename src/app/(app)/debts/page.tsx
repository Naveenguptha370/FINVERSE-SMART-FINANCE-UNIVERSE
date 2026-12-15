"use client";

import * as React from "react";
import { CreditCard, Plus, DollarSign } from "lucide-react";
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
import { Input, Label, SelectNative } from "@/components/ui/input";
import { MoneyText } from "@/components/money-text";

interface DebtItem {
  id: string;
  name: string;
  lender: string | null;
  type: string;
  originalBalance: number;
  currentBalance: number;
  interestRate: number;
  minimumPayment: number;
  paidPct: number;
  monthsToPayoff: number | null;
  projectedInterest: number;
  isPaidOff: boolean;
}

export default function DebtsPage() {
  const [debts, setDebts] = React.useState<DebtItem[]>([]);
  const [summary, setSummary] = React.useState({ totalDebt: 0, totalMinPayment: 0, weightedApr: 0 });
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [payDebt, setPayDebt] = React.useState<DebtItem | null>(null);
  const [payAmount, setPayAmount] = React.useState("");

  const [name, setName] = React.useState("");
  const [lender, setLender] = React.useState("");
  const [type, setType] = React.useState("AUTO_LOAN");
  const [originalBalance, setOriginalBalance] = React.useState("");
  const [currentBalance, setCurrentBalance] = React.useState("");
  const [interestRate, setInterestRate] = React.useState("5.5");
  const [minimumPayment, setMinimumPayment] = React.useState("300");

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/debts");
      const json = await res.json();
      if (res.ok) {
        setDebts(json.debts || []);
        if (json.summary) setSummary(json.summary);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/debts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        lender: lender || null,
        type,
        originalBalance: Number(originalBalance),
        currentBalance: Number(currentBalance),
        interestRate: Number(interestRate),
        minimumPayment: Number(minimumPayment),
      }),
    });
    if (!res.ok) {
      toast.error("Could not add debt");
      return;
    }
    toast.success("Debt account added");
    setOpen(false);
    setName("");
    setOriginalBalance("");
    setCurrentBalance("");
    load();
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payDebt) return;
    const res = await fetch(`/api/debts/${payDebt.id}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(payAmount) }),
    });
    if (!res.ok) {
      toast.error("Payment failed");
      return;
    }
    toast.success("Debt payment recorded atomically");
    setPayDebt(null);
    setPayAmount("");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Debts &amp; Loans</h1>
          <p className="text-sm text-muted-foreground">
            Track balances, APRs, principal/interest payments, and payoff projections
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> Add Debt
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Track a Loan or Credit Balance</DialogTitle>
              <DialogDescription>Decimal-safe amortization calculates payoff timelines.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Name</Label>
                  <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Auto Loan" />
                </div>
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <SelectNative value={type} onChange={(e) => setType(e.target.value)}>
                    <option value="AUTO_LOAN">Auto Loan</option>
                    <option value="STUDENT_LOAN">Student Loan</option>
                    <option value="MORTGAGE">Mortgage</option>
                    <option value="CREDIT_CARD">Credit Card</option>
                    <option value="PERSONAL_LOAN">Personal Loan</option>
                    <option value="OTHER">Other</option>
                  </SelectNative>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Lender (optional)</Label>
                <Input value={lender} onChange={(e) => setLender(e.target.value)} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Original Balance</Label>
                  <Input required type="number" step="0.01" value={originalBalance} onChange={(e) => setOriginalBalance(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Current Balance</Label>
                  <Input required type="number" step="0.01" value={currentBalance} onChange={(e) => setCurrentBalance(e.target.value)} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>APR (%)</Label>
                  <Input required type="number" step="0.01" value={interestRate} onChange={(e) => setInterestRate(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Minimum Monthly Payment</Label>
                  <Input required type="number" step="0.01" value={minimumPayment} onChange={(e) => setMinimumPayment(e.target.value)} />
                </div>
              </div>
              <Button type="submit" className="w-full">Save Debt</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="glass-card"><CardContent className="p-5"><p className="text-xs text-muted-foreground">Total Debt</p><p className="mt-1 text-2xl font-bold text-rose-400"><MoneyText amount={summary.totalDebt} /></p></CardContent></Card>
        <Card className="glass-card"><CardContent className="p-5"><p className="text-xs text-muted-foreground">Monthly Minimums</p><p className="mt-1 text-2xl font-bold"><MoneyText amount={summary.totalMinPayment} /></p></CardContent></Card>
        <Card className="glass-card"><CardContent className="p-5"><p className="text-xs text-muted-foreground">Weighted Avg APR</p><p className="mt-1 text-2xl font-bold text-amber-400">{summary.weightedApr}%</p></CardContent></Card>
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : debts.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-6 w-6" />}
          title="No debts tracked"
          description="You're debt-free in FINVERSE, or add a loan to model payoff timelines."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {debts.map((d) => (
            <Card key={d.id} className="glass-card">
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle>{d.name}</CardTitle>
                  <CardDescription>{d.lender || d.type.replace("_", " ")}</CardDescription>
                </div>
                <Badge variant={d.isPaidOff ? "emerald" : "rose"}>{d.interestRate}% APR</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold"><MoneyText amount={d.currentBalance} /></span>
                  <span className="text-xs text-muted-foreground">of <MoneyText amount={d.originalBalance} /></span>
                </div>
                <Progress value={d.paidPct} />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{d.monthsToPayoff ? `~${d.monthsToPayoff} mo remaining` : "Check min payment"}</span>
                  <span>Est. interest: <MoneyText amount={d.projectedInterest} /></span>
                </div>
                {!d.isPaidOff && (
                  <Button size="sm" variant="outline" className="w-full" onClick={() => setPayDebt(d)}>
                    <DollarSign className="h-4 w-4 text-emerald-400" /> Record Payment
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(payDebt)} onOpenChange={(o) => !o && setPayDebt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment – {payDebt?.name}</DialogTitle>
            <DialogDescription>Automatically splits principal and monthly interest.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePay} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Payment Amount</Label>
              <Input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder={String(payDebt?.minimumPayment || 100)}
              />
            </div>
            <Button type="submit" className="w-full">Apply Payment</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
