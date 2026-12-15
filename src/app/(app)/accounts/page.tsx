"use client";

import * as React from "react";
import { Plus, Trash2, Wallet, Landmark, PiggyBank, CreditCard, TrendingUp } from "lucide-react";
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

interface AccountItem {
  id: string;
  name: string;
  type: "CASH" | "CHECKING" | "SAVINGS" | "CREDIT_CARD" | "INVESTMENT";
  institution: string | null;
  accountMask: string | null;
  currency: string;
  balance: number;
  creditLimit: number | null;
  interestRate: number | null;
  color: string;
}

const TYPE_ICONS = {
  CASH: Wallet,
  CHECKING: Landmark,
  SAVINGS: PiggyBank,
  CREDIT_CARD: CreditCard,
  INVESTMENT: TrendingUp,
};

export default function AccountsPage() {
  const [accounts, setAccounts] = React.useState<AccountItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);

  const [name, setName] = React.useState("");
  const [type, setType] = React.useState<AccountItem["type"]>("CHECKING");
  const [institution, setInstitution] = React.useState("");
  const [balance, setBalance] = React.useState("0");
  const [currency, setCurrency] = React.useState("USD");

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/accounts");
      const json = await res.json();
      if (res.ok) setAccounts(json.accounts || []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        type,
        institution: institution || null,
        balance: Number(balance),
        currency,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Failed to add account");
      return;
    }
    toast.success("Account added");
    setOpen(false);
    setName("");
    setInstitution("");
    setBalance("0");
    load();
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/accounts/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Account removed");
      load();
    } else {
      toast.error("Could not delete account");
    }
  };

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Accounts</h1>
          <p className="text-sm text-muted-foreground">
            Manage cash, checking, savings, credit cards, and brokerage accounts
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> Add Account
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Financial Account</DialogTitle>
              <DialogDescription>Never enter raw card numbers or bank passwords.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Account Name</Label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Primary Checking" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <SelectNative value={type} onChange={(e) => setType(e.target.value as AccountItem["type"])}>
                    <option value="CHECKING">Checking</option>
                    <option value="SAVINGS">Savings</option>
                    <option value="CASH">Cash</option>
                    <option value="CREDIT_CARD">Credit Card</option>
                    <option value="INVESTMENT">Investment</option>
                  </SelectNative>
                </div>
                <div className="space-y-1.5">
                  <Label>Currency</Label>
                  <SelectNative value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="INR">INR</option>
                  </SelectNative>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Institution (optional)</Label>
                  <Input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Horizon Bank" />
                </div>
                <div className="space-y-1.5">
                  <Label>Current Balance</Label>
                  <Input required type="number" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} />
                </div>
              </div>
              <Button type="submit" className="w-full">Save Account</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="glass-card">
        <CardContent className="flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Combined Account Balance</p>
            <p className="mt-1 text-3xl font-bold">
              <MoneyText amount={totalBalance} />
            </p>
          </div>
          <Badge variant="cyan">{accounts.length} active accounts</Badge>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-36 w-full" />)}
        </div>
      ) : accounts.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-6 w-6" />}
          title="No accounts yet"
          description="Add your first checking, savings, cash, credit card, or investment account."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => {
            const Icon = TYPE_ICONS[acc.type] || Wallet;
            return (
              <Card key={acc.id} className="glass-card hover:border-cyan-500/35">
                <CardHeader className="flex flex-row items-start justify-between pb-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: acc.color || "#3b82f6" }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{acc.name}</CardTitle>
                      <CardDescription>
                        {acc.institution || acc.type.replace("_", " ")}
                        {acc.accountMask ? ` •••• ${acc.accountMask}` : ""}
                      </CardDescription>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(acc.id)}
                    aria-label={`Delete ${acc.name}`}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className={`text-2xl font-bold ${acc.balance < 0 ? "text-rose-400" : ""}`}>
                    <MoneyText amount={acc.balance} currency={acc.currency} />
                  </p>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{acc.type.replace("_", " ")}</Badge>
                    {acc.interestRate ? (
                      <Badge variant="emerald">{acc.interestRate}% APR</Badge>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
