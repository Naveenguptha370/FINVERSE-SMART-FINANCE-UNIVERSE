"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Orbit, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, SelectNative } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function OnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [baseCurrency, setBaseCurrency] = React.useState("USD");
  const [monthlyIncomeTarget, setMonthlyIncomeTarget] = React.useState("5000");
  const [accountName, setAccountName] = React.useState("Primary Checking");
  const [accountType, setAccountType] = React.useState("CHECKING");
  const [initialBalance, setInitialBalance] = React.useState("2500");
  const [goalName, setGoalName] = React.useState("Emergency Fund");
  const [goalTarget, setGoalTarget] = React.useState("10000");

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseCurrency,
          monthlyIncomeTarget: Number(monthlyIncomeTarget) || 0,
          accountName: accountName.trim() || undefined,
          accountType,
          initialBalance: Number(initialBalance) || 0,
          goalName: goalName.trim() || undefined,
          goalTarget: Number(goalTarget) > 0 ? Number(goalTarget) : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not complete onboarding");
        return;
      }
      toast.success("FINVERSE workspace initialized!");
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background bg-finverse-gradient p-4">
      <Card className="glass-card w-full max-w-xl finverse-glow">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-cyan-400 to-violet-600 text-white">
            <Orbit className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-bold">Configure Your Finance Universe</CardTitle>
          <CardDescription>Set your base currency, starter account, and first savings goal</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleComplete} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Base Currency</Label>
                <SelectNative value={baseCurrency} onChange={(e) => setBaseCurrency(e.target.value)}>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="CAD">CAD ($)</option>
                </SelectNative>
              </div>
              <div className="space-y-1.5">
                <Label>Monthly Income Target</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={monthlyIncomeTarget}
                  onChange={(e) => setMonthlyIncomeTarget(e.target.value)}
                />
              </div>
            </div>

            <div className="rounded-xl border border-border/70 bg-secondary/30 p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                First Account
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1 sm:col-span-1">
                  <Label>Account Name</Label>
                  <Input value={accountName} onChange={(e) => setAccountName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Type</Label>
                  <SelectNative value={accountType} onChange={(e) => setAccountType(e.target.value)}>
                    <option value="CHECKING">Checking</option>
                    <option value="SAVINGS">Savings</option>
                    <option value="CASH">Cash</option>
                    <option value="CREDIT_CARD">Credit Card</option>
                    <option value="INVESTMENT">Investment</option>
                  </SelectNative>
                </div>
                <div className="space-y-1">
                  <Label>Opening Balance</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border/70 bg-secondary/30 p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-violet-400">
                First Savings Goal (Optional)
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Goal Name</Label>
                  <Input value={goalName} onChange={(e) => setGoalName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Target Amount</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Launch Dashboard <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
