"use client";

import * as React from "react";
import { Download, Printer, FileSpreadsheet, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const EXPORTS = [
  {
    type: "transactions",
    title: "Transactions Ledger (CSV)",
    desc: "Full history of income, expenses, transfers, merchants, and categories.",
  },
  {
    type: "accounts",
    title: "Accounts Summary (CSV)",
    desc: "Snapshot of all cash, checking, savings, credit card, and investment accounts.",
  },
  {
    type: "investments",
    title: "Investment Portfolio (CSV)",
    desc: "Tracked positions, quantities, cost basis, prices, and data-source flags.",
  },
];

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Reports &amp; Exports</h1>
          <p className="text-sm text-muted-foreground">
            Export formula-safe CSV files or print a clean PDF statement directly from your browser
          </p>
        </div>
        <Button className="no-print" variant="outline" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print / Save as PDF
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {EXPORTS.map((item) => (
          <Card key={item.type} className="glass-card flex flex-col justify-between">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <CardTitle>{item.title}</CardTitle>
              <CardDescription>{item.desc}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="no-print w-full" asChild>
                <a href={`/api/reports/export?type=${item.type}`}>
                  <Download className="h-4 w-4" /> Download CSV
                </a>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="glass-card">
        <CardContent className="flex items-start gap-3 p-5 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <p>
            All CSV exports are generated strictly from your authenticated SQLite records and apply
            spreadsheet formula-injection escaping (`CWE-1236`) so they are safe to open in Excel,
            Numbers, or Google Sheets.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
