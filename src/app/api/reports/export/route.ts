import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { escapeCsvCell, toMoneyString } from "@/lib/money";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const reportType = searchParams.get("type") || "transactions";

    let headers: string[] = [];
    let rows: string[][] = [];

    if (reportType === "accounts") {
      const accounts = await prisma.account.findMany({
        where: { userId: user.id },
        orderBy: { name: "asc" },
      });
      headers = ["Name", "Type", "Institution", "Currency", "Balance", "Interest Rate", "Archived"];
      rows = accounts.map((a) => [
        a.name,
        a.type,
        a.institution ?? "",
        a.currency,
        toMoneyString(a.balance),
        a.interestRate ? String(a.interestRate) : "",
        String(a.isArchived),
      ]);
    } else if (reportType === "investments") {
      const investments = await prisma.investment.findMany({
        where: { userId: user.id },
        orderBy: { symbol: "asc" },
      });
      headers = [
        "Symbol",
        "Name",
        "Type",
        "Quantity",
        "Average Cost",
        "Current Price",
        "Simulated Data",
      ];
      rows = investments.map((i) => [
        i.symbol,
        i.name,
        i.assetType,
        String(i.quantity),
        toMoneyString(i.averageCost),
        toMoneyString(i.currentPrice),
        String(i.isSimulatedData),
      ]);
    } else if (reportType === "debts") {
      const debts = await prisma.debt.findMany({
        where: { userId: user.id },
        orderBy: [{ isPaidOff: "asc" }, { interestRate: "desc" }],
      });
      headers = [
        "Name",
        "Lender",
        "Type",
        "Original Balance",
        "Current Balance",
        "Interest Rate",
        "Minimum Payment",
        "Paid Off",
      ];
      rows = debts.map((d) => [
        d.name,
        d.lender ?? "",
        d.type,
        toMoneyString(d.originalBalance),
        toMoneyString(d.currentBalance),
        String(d.interestRate),
        toMoneyString(d.minimumPayment),
        String(d.isPaidOff),
      ]);
    } else {
      const transactions = await prisma.transaction.findMany({
        where: { userId: user.id },
        include: { account: { select: { name: true } }, category: { select: { name: true } } },
        orderBy: { date: "desc" },
        take: 2000,
      });
      headers = [
        "Date",
        "Type",
        "Description",
        "Merchant",
        "Category",
        "Account",
        "Currency",
        "Amount",
      ];
      rows = transactions.map((t) => [
        t.date.toISOString().slice(0, 10),
        t.type,
        t.description,
        t.merchant ?? "",
        t.category?.name ?? "Uncategorized",
        t.account.name,
        t.currency,
        toMoneyString(t.amount),
      ]);
    }

    const csv = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((r) => r.map(escapeCsvCell).join(",")),
    ].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="finverse-${reportType}-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
