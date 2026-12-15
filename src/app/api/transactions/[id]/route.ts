import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/errors";
import { addMoney, subMoney } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;

    const existing = await prisma.transaction.findFirst({
      where: { id, userId: user.id },
      include: { account: true, transferAccount: true },
    });
    if (!existing) throw new AppError("Transaction not found.", 404, "NOT_FOUND");

    await prisma.$transaction(async (tx) => {
      if (existing.type === "INCOME") {
        await tx.account.update({
          where: { id: existing.accountId },
          data: { balance: subMoney(existing.account.balance, existing.amount).toNumber() },
        });
      } else if (existing.type === "EXPENSE") {
        await tx.account.update({
          where: { id: existing.accountId },
          data: { balance: addMoney(existing.account.balance, existing.amount).toNumber() },
        });
      } else if (existing.type === "TRANSFER" && existing.transferAccountId && existing.transferAccount) {
        await tx.account.update({
          where: { id: existing.accountId },
          data: { balance: addMoney(existing.account.balance, existing.amount).toNumber() },
        });
        await tx.account.update({
          where: { id: existing.transferAccountId },
          data: {
            balance: subMoney(existing.transferAccount.balance, existing.baseAmount).toNumber(),
          },
        });
      }

      await tx.transaction.delete({ where: { id } });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
