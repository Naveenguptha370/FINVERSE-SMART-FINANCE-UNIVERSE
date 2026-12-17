// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, findFirstMock, transactionMock } = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  findFirstMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    transaction: { findFirst: findFirstMock },
    $transaction: transactionMock,
  },
}));

import { DELETE } from "@/app/api/transactions/[id]/route";

describe("DELETE /api/transactions/[id]", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    findFirstMock.mockReset();
    transactionMock.mockReset();
  });

  it("returns 404 when transaction is missing or not owned", async () => {
    findFirstMock.mockResolvedValueOnce(null);
    const res = await DELETE(
      new NextRequest("http://localhost:3000/api/transactions/tx_missing", { method: "DELETE" }),
      { params: Promise.resolve({ id: "tx_missing" }) }
    );
    expect(res.status).toBe(404);
  });

  it("atomically reverses transfer balances on delete", async () => {
    findFirstMock.mockResolvedValueOnce({
      id: "tx_transfer",
      userId: "user_1",
      type: "TRANSFER",
      accountId: "acc_src",
      transferAccountId: "acc_dst",
      amount: "200",
      baseAmount: "200",
      account: { id: "acc_src", balance: "800" },
      transferAccount: { id: "acc_dst", balance: "500" },
    });

    const accUpdate = vi.fn().mockResolvedValue({});
    const txDelete = vi.fn().mockResolvedValue({});
    transactionMock.mockImplementationOnce(async (fn) =>
      fn({
        account: { update: accUpdate },
        transaction: { delete: txDelete },
      })
    );

    const res = await DELETE(
      new NextRequest("http://localhost:3000/api/transactions/tx_transfer", { method: "DELETE" }),
      { params: Promise.resolve({ id: "tx_transfer" }) }
    );

    expect(res.status).toBe(200);
    expect(accUpdate).toHaveBeenNthCalledWith(1, {
      where: { id: "acc_src" },
      data: { balance: 1000 },
    });
    expect(accUpdate).toHaveBeenNthCalledWith(2, {
      where: { id: "acc_dst" },
      data: { balance: 300 },
    });
    expect(txDelete).toHaveBeenCalledWith({ where: { id: "tx_transfer" } });
  });
});
