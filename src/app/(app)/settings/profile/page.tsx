"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, SelectNative } from "@/components/ui/input";

export default function ProfileSettingsPage() {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [baseCurrency, setBaseCurrency] = React.useState("USD");
  const [monthlyIncomeTarget, setMonthlyIncomeTarget] = React.useState("0");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((j) => {
        if (j.user) {
          setName(j.user.name || "");
          setEmail(j.user.email || "");
          setBaseCurrency(j.user.baseCurrency || "USD");
          setMonthlyIncomeTarget(String(j.user.monthlyIncomeTarget ?? 0));
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "profile",
          data: {
            name,
            baseCurrency,
            monthlyIncomeTarget: Number(monthlyIncomeTarget) || 0,
          },
        }),
      });
      if (!res.ok) {
        toast.error("Failed to update profile");
        return;
      }
      toast.success("Profile updated");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/settings" className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Settings
      </Link>
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Profile Settings</CardTitle>
          <CardDescription>Manage your identity and default currency settings</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Email (read-only)</Label>
              <Input disabled value={email} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Base Currency</Label>
                <SelectNative value={baseCurrency} onChange={(e) => setBaseCurrency(e.target.value)}>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                  <option value="CAD">CAD</option>
                </SelectNative>
              </div>
              <div className="space-y-1.5">
                <Label>Monthly Income Target</Label>
                <Input type="number" step="0.01" value={monthlyIncomeTarget} onChange={(e) => setMonthlyIncomeTarget(e.target.value)} />
              </div>
            </div>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
