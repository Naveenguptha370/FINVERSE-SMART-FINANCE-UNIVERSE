"use client";

import * as React from "react";
import { Download, Plus, Search, Trash2, ArrowLeftRight, Repeat } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { formatShortDate } from "@/lib/utils";

interface TxItem {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: number;
  currency: string;
  description: string;
  merchant: string | null;
  date: string;
  account: { id: string; name: string };
  transferAccount: { id: string; name: string } | null;
  category: { id: string; name: string; color: string } | null;
}

interface OptionItem {
  id: string;
  name: string;
  type?: string;
}

export default function TransactionsPage() {
  const [items, setItems] = React.useState<TxItem[]>([]);
  const [accounts, setAccounts] = React.useState<OptionItem[]>([]);
  const [categories, setCategories] = React.useState<OptionItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("");
  const [open, setOpen] = React.useState(false);

  // Form
  const [txType, setTxType] = React.useState<"INCOME" | "EXPENSE" | "TRANSFER">("EXPENSE");
  const [accountId, setAccountId] = React.useState("");
  const [transferAccountId, setTransferAccountId] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [merchant, setMerchant] = React.useState("");
  const [date, setDate] = React.useState(() => new Date().toISOString().slice(0, 10));

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (typeFilter) qs.set("type", typeFilter);
      const [txRes, accRes, catRes] = await Promise.all([
        fetch(`/api/transactions?${qs.toString()}`),
        fetch("/api/accounts"),
        fetch("/api/categories"),
      ]);
      const [txJson, accJson, catJson] = await Promise.all([
        txRes.json(),
        accRes.json(),
        catRes.json(),
      ]);
      if (txRes.ok) setItems(txJson.transactions || []);
      if (accRes.ok) {
        setAccounts(accJson.accounts || []);
        if (!accountId && accJson.accounts?.[0]) setAccountId(accJson.accounts[0].id);
      }
      if (catRes.ok) setCategories(catJson.categories || []);
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, accountId]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: txType,
        accountId,
        transferAccountId: txType === "TRANSFER" ? transferAccountId : null,
        categoryId: categoryId || null,
        amount: Number(amount),
        description,
        merchant: merchant || null,
        date,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Could not create transaction");
      return;
    }
    toast.success("Transaction recorded atomically");
    setOpen(false);
    setAmount("");
    setDescription("");
    setMerchant("");
    loadData();
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Transaction deleted and balance restored");
      loadData();
    } else {
      toast.error("Failed to delete transaction");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Transactions</h1>
          <p className="text-sm text-muted-foreground">
            Income, expenses, and atomic inter-account transfers backed by SQLite transactions
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <a href="/api/reports/export?type=transactions">
              <Download className="h-4 w-4" /> Export CSV
            </a>
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" /> New Transaction
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Record Transaction</DialogTitle>
                <DialogDescription>Account balances update atomically inside SQLite.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {(["EXPENSE", "INCOME", "TRANSFER"] as const).map((t) => (
                    <Button
                      key={t}
                      type="button"
                      size="sm"
                      variant={txType === t ? "default" : "outline"}
                      onClick={() => setTxType(t)}
                    >
                      {t}
                    </Button>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>{txType === "TRANSFER" ? "From Account" : "Account"}</Label>
                    <SelectNative required value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </SelectNative>
                  </div>
                  {txType === "TRANSFER" ? (
                    <div className="space-y-1.5">
                      <Label>To Account</Label>
                      <SelectNative
                        required
                        value={transferAccountId}
                        onChange={(e) => setTransferAccountId(e.target.value)}
                      >
                        <option value="">Select destination</option>
                        {accounts
                          .filter((a) => a.id !== accountId)
                          .map((a) => (
                            <option key={a.id} value={a.id}>{a.name}</option>
                          ))}
                      </SelectNative>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Label>Category</Label>
                      <SelectNative value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                        <option value="">Uncategorized</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </SelectNative>
                    </div>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Amount</Label>
                    <Input required type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Date</Label>
                    <Input required type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Input required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Monthly grocery run" />
                </div>
                <div className="space-y-1.5">
                  <Label>Merchant (optional)</Label>
                  <Input value={merchant} onChange={(e) => setMerchant(e.target.value)} placeholder="FreshMart" />
                </div>
                <Button type="submit" className="w-full">Save Transaction</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <Card className="glass-card">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search description, merchant, or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <SelectNative
            className="sm:w-44"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All Types</option>
            <option value="INCOME">Income</option>
            <option value="EXPENSE">Expense</option>
            <option value="TRANSFER">Transfer</option>
          </SelectNative>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Repeat className="h-4 w-4 text-cyan-400" /> Ledger Entries ({items.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<ArrowLeftRight className="h-6 w-6" />}
              title="No transactions found"
              description="Record your first transaction or adjust your search filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Description</th>
                    <th className="py-3 pr-4">Account</th>
                    <th className="py-3 pr-4">Category</th>
                    <th className="py-3 pr-4 text-right">Amount</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {items.map((tx) => (
                    <tr key={tx.id} className="hover:bg-secondary/30">
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-muted-foreground">
                        {formatShortDate(tx.date)}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium">{tx.description}</p>
                        {tx.merchant && <p className="text-xs text-muted-foreground">{tx.merchant}</p>}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {tx.account.name}
                        {tx.transferAccount ? ` → ${tx.transferAccount.name}` : ""}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={tx.type === "INCOME" ? "emerald" : tx.type === "TRANSFER" ? "cyan" : "outline"}>
                          {tx.category?.name || tx.type}
                        </Badge>
                      </td>
                      <td
                        className={`whitespace-nowrap py-3 pr-4 text-right font-mono font-semibold ${
                          tx.type === "INCOME"
                            ? "text-emerald-400"
                            : tx.type === "EXPENSE"
                              ? "text-rose-400"
                              : "text-cyan-400"
                        }`}
                      >
                        <MoneyText
                          amount={tx.type === "EXPENSE" ? -tx.amount : tx.amount}
                          currency={tx.currency}
                          signed={tx.type !== "TRANSFER"}
                        />
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(tx.id)}
                          aria-label="Delete transaction"
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
