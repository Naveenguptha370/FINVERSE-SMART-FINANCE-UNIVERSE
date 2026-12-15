import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { transactionSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { addMoney, mulMoney, roundMoney, subMoney, toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const type = searchParams.get("type");
    const accountId = searchParams.get("accountId");
    const categoryId = searchParams.get("categoryId");
    const sortBy = searchParams.get("sortBy") || "date";
    const sortDir = searchParams.get("sortDir") === "asc" ? "asc" : "desc";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") || 25)));

    const where: Prisma.TransactionWhereInput = { userId: user.id };
    if (type && ["INCOME", "EXPENSE", "TRANSFER"].includes(type)) {
      where.type = type as "INCOME" | "EXPENSE" | "TRANSFER";
    }
    if (accountId) where.accountId = accountId;
    if (categoryId) where.categoryId = categoryId;
    if (search) {
      where.OR = [
        { description: { contains: search } },
        { merchant: { contains: search } },
        { notes: { contains: search } },
      ];
    }

    const orderBy: Prisma.TransactionOrderByWithRelationInput =
      sortBy === "amount" ? { amount: sortDir } : { date: sortDir };

    const [total, items] = await Promise.all([
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({
        where,
        include: {
          account: { select: { id: true, name: true, color: true, type: true } },
          transferAccount: { select: { id: true, name: true, color: true } },
          category: { select: { id: true, name: true, color: true, icon: true } },
        },
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return NextResponse.json({
      transactions: items.map((t) => ({
        ...t,
        amount: toNumber(t.amount),
        exchangeRate: toNumber(t.exchangeRate, 6),
        baseAmount: toNumber(t.baseAmount),
      })),
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const body = await request.json();
    const data = transactionSchema.parse(body);

    const sourceAccount = await prisma.account.findFirst({
      where: { id: data.accountId, userId: user.id },
    });
    if (!sourceAccount) {
      throw new AppError("Source account not found or unauthorized.", 404, "ACCOUNT_NOT_FOUND");
    }

    if (data.type === "TRANSFER" && data.transferAccountId) {
      const destAccount = await prisma.account.findFirst({
        where: { id: data.transferAccountId, userId: user.id },
      });
      if (!destAccount) {
        throw new AppError("Destination account not found or unauthorized.", 404, "ACCOUNT_NOT_FOUND");
      }
    }

    const baseAmount = roundMoney(mulMoney(data.amount, data.exchangeRate), 4);

    // Atomic database transaction ensuring ledger and account balances stay strictly consistent
    const created = await prisma.$transaction(async (tx) => {
      const record = await tx.transaction.create({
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
        include: { account: true, category: true, transferAccount: true },
      });

      if (data.type === "INCOME") {
        const nextBalance = addMoney(sourceAccount.balance, data.amount);
        await tx.account.update({
          where: { id: sourceAccount.id },
          data: { balance: nextBalance.toNumber() },
        });
      } else if (data.type === "EXPENSE") {
        const nextBalance = subMoney(sourceAccount.balance, data.amount);
        await tx.account.update({
          where: { id: sourceAccount.id },
          data: { balance: nextBalance.toNumber() },
        });
      } else if (data.type === "TRANSFER" && data.transferAccountId) {
        const dest = await tx.account.findUniqueOrThrow({ where: { id: data.transferAccountId } });
        await tx.account.update({
          where: { id: sourceAccount.id },
          data: { balance: subMoney(sourceAccount.balance, data.amount).toNumber() },
        });
        await tx.account.update({
          where: { id: dest.id },
          data: { balance: addMoney(dest.balance, baseAmount).toNumber() },
        });
      }

      return record;
    });

    return NextResponse.json(
      {
        transaction: {
          ...created,
          amount: toNumber(created.amount),
          baseAmount: toNumber(created.baseAmount),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
