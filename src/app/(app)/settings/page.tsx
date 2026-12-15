"use client";

import * as React from "react";
import Link from "next/link";
import { User, Shield, Download, Palette } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  const handleSaveTheme = async (nextTheme: "dark" | "light" | "system") => {
    setTheme(nextTheme);
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "preferences",
        data: { theme: nextTheme.toUpperCase() },
      }),
    });
    toast.success("Theme preference saved");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile, security, appearance, notifications, and data exports
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><User className="h-4 w-4 text-cyan-400" /> Profile &amp; Currency</CardTitle>
            <CardDescription>Update your display name, base currency, and income target</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline"><Link href="/settings/profile">Open Profile Settings</Link></Button>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Shield className="h-4 w-4 text-emerald-400" /> Security &amp; Sessions</CardTitle>
            <CardDescription>Change password, review active sessions, or delete account</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline"><Link href="/settings/security">Open Security Settings</Link></Button>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Palette className="h-4 w-4 text-violet-400" /> Theme</CardTitle>
            <CardDescription>Switch between futuristic dark and clean light modes</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            {(["dark", "light", "system"] as const).map((t) => (
              <Button
                key={t}
                size="sm"
                variant={theme === t ? "default" : "outline"}
                onClick={() => handleSaveTheme(t)}
                className="capitalize"
              >
                {t}
              </Button>
            ))}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Download className="h-4 w-4 text-amber-400" /> Data Export</CardTitle>
            <CardDescription>Download your complete financial ledger as CSV</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild>
              <a href="/api/reports/export?type=transactions">Export Transactions CSV</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
