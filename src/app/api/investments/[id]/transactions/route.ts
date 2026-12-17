import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { investmentTxSchema } from "@/lib/validation";
import { AppError, handleApiError } from "@/lib/errors";
import { addMoney, divMoney, mulMoney, subMoney, toDecimal, toNumber } from "@/lib/money";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const body = await request.json();
    const data = investmentTxSchema.parse(body);

    const investment = await prisma.investment.findFirst({ where: { id, userId: user.id } });
    if (!investment) throw new AppError("Investment holding not found.", 404, "NOT_FOUND");

    if (data.type === "SELL" && toDecimal(data.quantity).gt(toDecimal(investment.quantity))) {
      throw new AppError(
        "Sell quantity cannot exceed your current holding quantity.",
        400,
        "INSUFFICIENT_HOLDINGS"
      );
    }

    const totalAmount = addMoney(mulMoney(data.quantity, data.price), data.fees);

    const result = await prisma.$transaction(async (tx) => {
      const txRecord = await tx.investmentTransaction.create({
        data: {
          investmentId: investment.id,
          type: data.type,
          quantity: data.quantity,
          price: data.price,
          fees: data.fees,
          totalAmount: totalAmount.toNumber(),
          date: data.date,
          notes: data.notes || null,
        },
      });

      if (data.type === "BUY") {
        const oldCost = mulMoney(investment.quantity, investment.averageCost);
        const newQty = addMoney(investment.quantity, data.quantity);
        const newAvgCost = divMoney(addMoney(oldCost, totalAmount), newQty);
        await tx.investment.update({
          where: { id: investment.id },
          data: {
            quantity: newQty.toNumber(),
            averageCost: newAvgCost.toNumber(),
            currentPrice: data.price,
            lastPriceUpdate: new Date(),
          },
        });
      } else if (data.type === "SELL") {
        const newQty = subMoney(investment.quantity, data.quantity);
        await tx.investment.update({
          where: { id: investment.id },
          data: {
            quantity: Math.max(0, newQty.toNumber()),
            currentPrice: data.price,
            lastPriceUpdate: new Date(),
          },
        });
      }

      return txRecord;
    });

    return NextResponse.json(
      { transaction: { ...result, totalAmount: toNumber(result.totalAmount) } },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
