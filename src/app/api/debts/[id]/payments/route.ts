import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { debtPaymentSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { divMoney, mulMoney, roundMoney, subMoney, toDecimal, toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json();
    const data = debtPaymentSchema.parse(body);

    const debt = await prisma.debt.findFirst({ where: { id, userId: user.id } });
    if (!debt) throw new AppError("Debt record not found.", 404, "NOT_FOUND");
    if (debt.isPaidOff || toDecimal(debt.currentBalance).lte(0)) {
      throw new AppError("This debt is already paid off.", 400, "DEBT_ALREADY_PAID");
    }

    if (data.accountId) {
      const account = await prisma.account.findFirst({
        where: { id: data.accountId, userId: user.id },
      });
      if (!account) throw new AppError("Account not found.", 404, "NOT_FOUND");
    }

    const monthlyRate = divMoney(divMoney(debt.interestRate, 100), 12);
    const interestPart = roundMoney(mulMoney(debt.currentBalance, monthlyRate), 2);
    const paymentDec = toDecimal(data.amount);
    const principalPart = paymentDec.gt(interestPart)
      ? roundMoney(subMoney(paymentDec, interestPart), 2)
      : toDecimal(0);
    const nextBalance = subMoney(debt.currentBalance, principalPart);

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.debtPayment.create({
        data: {
          debtId: debt.id,
          accountId: data.accountId || null,
          amount: data.amount,
          principal: principalPart.toNumber(),
          interest: interestPart.toNumber(),
          date: data.date || new Date(),
          notes: data.notes || null,
        },
      });

      const updatedDebt = await tx.debt.update({
        where: { id: debt.id },
        data: {
          currentBalance: Math.max(0, nextBalance.toNumber()),
          isPaidOff: nextBalance.lte(0),
        },
      });

      if (data.accountId) {
        const account = await tx.account.findUniqueOrThrow({ where: { id: data.accountId } });
        await tx.account.update({
          where: { id: data.accountId },
          data: { balance: subMoney(account.balance, data.amount).toNumber() },
        });
      }

      return { payment, updatedDebt };
    });

    return NextResponse.json({
      payment: {
        ...result.payment,
        amount: toNumber(result.payment.amount),
        principal: toNumber(result.payment.principal),
        interest: toNumber(result.payment.interest),
      },
      debt: {
        ...result.updatedDebt,
        currentBalance: toNumber(result.updatedDebt.currentBalance),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
