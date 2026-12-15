import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { accountSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/errors";
import { toNumber } from "@/lib/money";
import { logAudit } from "@/lib/audit";
import { enforceSameOrigin } from "@/lib/rate-limit";

export async function GET() {
  try {
    const user = await requireUser();
    const accounts = await prisma.account.findMany({
      where: { userId: user.id, isArchived: false },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      accounts: accounts.map((a) => ({
        ...a,
        balance: toNumber(a.balance),
        creditLimit: a.creditLimit ? toNumber(a.creditLimit) : null,
        interestRate: a.interestRate ? toNumber(a.interestRate) : null,
      })),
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
    const data = accountSchema.parse(body);

    const account = await prisma.account.create({
      data: {
        userId: user.id,
        name: data.name,
        type: data.type,
        institution: data.institution || null,
        accountMask: data.accountMask || null,
        currency: data.currency,
        balance: data.balance,
        creditLimit: data.creditLimit ?? null,
        interestRate: data.interestRate ?? null,
        color: data.color,
        icon: data.icon,
        includeInTotal: data.includeInTotal,
      },
    });

    await logAudit({
      userId: user.id,
      action: "ACCOUNT_CREATE",
      entity: "Account",
      entityId: account.id,
    });

    return NextResponse.json(
      { account: { ...account, balance: toNumber(account.balance) } },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
