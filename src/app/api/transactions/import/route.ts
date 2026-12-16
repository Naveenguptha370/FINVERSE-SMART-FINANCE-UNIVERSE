import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { transactionSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { addMoney, mulMoney, roundMoney, subMoney, toDecimal } from "@/lib/money";
import { parseCsv } from "@/lib/csv";
import { enforceSameOrigin } from "@/lib/rate-limit";

const MAX_CSV_BYTES = 5 * 1024 * 1024;
const MAX_IMPORT_ROWS = 1000;
const REQUIRED_COLUMNS = ["account id", "type", "amount", "description", "date"];

function normalizeHeader(value: string) {
  return value.trim().toLowerCase().replace(/[_-]+/g, " ");
}

function optionalCell(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export async function POST(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > MAX_CSV_BYTES) {
      throw new AppError("CSV file exceeds the 5 MB import limit.", 413, "FILE_TOO_LARGE");
    }

    const csvText = await request.text();
    if (new TextEncoder().encode(csvText).byteLength > MAX_CSV_BYTES) {
      throw new AppError("CSV file exceeds the 5 MB import limit.", 413, "FILE_TOO_LARGE");
    }

    let rows: string[][];
    try {
      rows = parseCsv(csvText);
    } catch (error) {
      throw new AppError(error instanceof Error ? error.message : "Invalid CSV format.", 400, "INVALID_CSV");
    }
    if (rows.length < 2) throw new AppError("CSV must contain a header and at least one data row.", 400);

    const headers = rows[0].map(normalizeHeader);
    if (new Set(headers).size !== headers.length) {
      throw new AppError("CSV contains duplicate column names.", 400, "DUPLICATE_COLUMNS");
    }
    const missingColumns = REQUIRED_COLUMNS.filter((header) => !headers.includes(header));
    if (missingColumns.length) {
      throw new AppError(`CSV is missing required columns: ${missingColumns.join(", ")}.`, 400, "MISSING_COLUMNS");
    }

    const sourceRows = rows.slice(1);
    if (sourceRows.length > MAX_IMPORT_ROWS) {
      throw new AppError(`CSV cannot contain more than ${MAX_IMPORT_ROWS} transactions.`, 413, "TOO_MANY_ROWS");
    }

    const parsedRows: Array<{ rowNumber: number; data: ReturnType<typeof transactionSchema.parse> }> = [];
    const rowErrors: Array<{ row: number; errors: string[] }> = [];
    for (const [index, cells] of sourceRows.entries()) {
      const values = Object.fromEntries(headers.map((header, column) => [header, cells[column] ?? ""]));
      const result = transactionSchema.safeParse({
        accountId: values["account id"],
        transferAccountId: optionalCell(values["transfer account id"]),
        categoryId: optionalCell(values["category id"]),
        type: values.type?.trim().toUpperCase(),
        amount: values.amount,
        currency: optionalCell(values.currency),
        exchangeRate: optionalCell(values["exchange rate"]),
        description: values.description,
        merchant: optionalCell(values.merchant),
        notes: optionalCell(values.notes),
        date: values.date,
        tags: optionalCell(values.tags),
      });
      if (!result.success) {
        rowErrors.push({
          row: index + 2,
          errors: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
        });
      } else {
        parsedRows.push({ rowNumber: index + 2, data: result.data });
      }
    }
    if (rowErrors.length) {
      return NextResponse.json(
        { error: "CSV contains invalid transaction rows.", code: "INVALID_ROWS", rows: rowErrors.slice(0, 100) },
        { status: 400 }
      );
    }

    const accountIds = new Set<string>();
    const categoryIds = new Set<string>();
    for (const { data } of parsedRows) {
      accountIds.add(data.accountId);
      if (data.transferAccountId) accountIds.add(data.transferAccountId);
      if (data.categoryId) categoryIds.add(data.categoryId);
    }

    const [accounts, categories] = await Promise.all([
      prisma.account.findMany({ where: { userId: user.id, id: { in: [...accountIds] } } }),
      categoryIds.size
        ? prisma.category.findMany({ where: { userId: user.id, id: { in: [...categoryIds] } } })
        : Promise.resolve([]),
    ]);
    const accountMap = new Map(accounts.map((account) => [account.id, account]));
    const categoryMap = new Map(categories.map((category) => [category.id, category]));
    for (const { rowNumber, data } of parsedRows) {
      if (!accountMap.has(data.accountId)) {
        rowErrors.push({ row: rowNumber, errors: ["accountId: Source account not found."] });
      }
      if (data.transferAccountId && !accountMap.has(data.transferAccountId)) {
        rowErrors.push({ row: rowNumber, errors: ["transferAccountId: Destination account not found."] });
      }
      if (data.categoryId && !categoryMap.has(data.categoryId)) {
        rowErrors.push({ row: rowNumber, errors: ["categoryId: Category not found."] });
      }
    }
    if (rowErrors.length) {
      return NextResponse.json(
        { error: "CSV contains records that do not belong to this user.", code: "INVALID_REFERENCES", rows: rowErrors.slice(0, 100) },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const balances = new Map(accounts.map((account) => [account.id, toDecimal(account.balance)]));
      for (const { data } of parsedRows) {
        const baseAmount = roundMoney(mulMoney(data.amount, data.exchangeRate), 4);
        await tx.transaction.create({
          data: {
            userId: user.id,
            accountId: data.accountId,
            transferAccountId: data.type === "TRANSFER" ? data.transferAccountId : null,
            categoryId: data.categoryId || null,
            type: data.type,
            amount: data.amount,
            currency: data.currency,
            exchangeRate: data.exchangeRate,
            baseAmount: baseAmount.toNumber(),
            description: data.description,
            merchant: data.merchant || null,
            notes: data.notes || null,
            date: data.date,
            tags: data.tags || null,
          },
        });

        const sourceBalance = balances.get(data.accountId)!;
        if (data.type === "INCOME") {
          const nextBalance = addMoney(sourceBalance, data.amount);
          balances.set(data.accountId, nextBalance);
          await tx.account.update({ where: { id: data.accountId }, data: { balance: nextBalance.toNumber() } });
        } else if (data.type === "EXPENSE" || data.type === "TRANSFER") {
          const nextBalance = subMoney(sourceBalance, data.amount);
          balances.set(data.accountId, nextBalance);
          await tx.account.update({ where: { id: data.accountId }, data: { balance: nextBalance.toNumber() } });

          if (data.type === "TRANSFER" && data.transferAccountId) {
            const destinationBalance = balances.get(data.transferAccountId)!;
            const nextDestinationBalance = addMoney(destinationBalance, baseAmount);
            balances.set(data.transferAccountId, nextDestinationBalance);
            await tx.account.update({
              where: { id: data.transferAccountId },
              data: { balance: nextDestinationBalance.toNumber() },
            });
          }
        }
      }
    });

    return NextResponse.json({ imported: parsedRows.length }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
