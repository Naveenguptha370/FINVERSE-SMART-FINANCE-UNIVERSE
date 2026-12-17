// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireUserMock,
  findManyMock,
  createMock,
  findFirstMock,
  updateMock,
  deleteMock,
  logAuditMock,
} = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  findManyMock: vi.fn(),
  createMock: vi.fn(),
  findFirstMock: vi.fn(),
  updateMock: vi.fn(),
  deleteMock: vi.fn(),
  logAuditMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/audit", () => ({
  logAudit: logAuditMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    account: {
      findMany: findManyMock,
      create: createMock,
      findFirst: findFirstMock,
      update: updateMock,
      delete: deleteMock,
    },
  },
}));

import { GET, POST } from "@/app/api/accounts/route";
import { DELETE, PATCH } from "@/app/api/accounts/[id]/route";

describe("Accounts API routes (/api/accounts & /api/accounts/[id])", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    findManyMock.mockReset();
    createMock.mockReset();
    findFirstMock.mockReset();
    updateMock.mockReset();
    deleteMock.mockReset();
    logAuditMock.mockReset();
  });

  it("lists accounts with numeric Decimal conversion and creates new account with audit log", async () => {
    findManyMock.mockResolvedValueOnce([
      {
        id: "acc_1",
        name: "Checking",
        balance: "1500.25",
        creditLimit: null,
        interestRate: "0.50",
      },
    ]);

    const getRes = await GET();
    const getBody = await getRes.json();
    expect(getRes.status).toBe(200);
    expect(getBody.accounts[0].balance).toBe(1500.25);
    expect(getBody.accounts[0].interestRate).toBe(0.5);

    createMock.mockResolvedValueOnce({
      id: "acc_2",
      name: "Emergency Savings",
      type: "SAVINGS",
      balance: "5000",
    });

    const postRes = await POST(
      new NextRequest("http://localhost:3000/api/accounts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Emergency Savings",
          type: "SAVINGS",
          balance: 5000,
        }),
      })
    );
    expect(postRes.status).toBe(201);
    expect(logAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user_1", action: "ACCOUNT_CREATE", entityId: "acc_2" })
    );
  });

  it("enforces ownership on PATCH and DELETE /api/accounts/[id]", async () => {
    findFirstMock.mockResolvedValueOnce(null);
    const notFoundPatch = await PATCH(
      new NextRequest("http://localhost:3000/api/accounts/acc_missing", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Renamed" }),
      }),
      { params: Promise.resolve({ id: "acc_missing" }) }
    );
    expect(notFoundPatch.status).toBe(404);

    findFirstMock.mockResolvedValueOnce({ id: "acc_1", userId: "user_1" });
    updateMock.mockResolvedValueOnce({ id: "acc_1", name: "Renamed", balance: "200" });
    const okPatch = await PATCH(
      new NextRequest("http://localhost:3000/api/accounts/acc_1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Renamed" }),
      }),
      { params: Promise.resolve({ id: "acc_1" }) }
    );
    expect(okPatch.status).toBe(200);

    findFirstMock.mockResolvedValueOnce({ id: "acc_1", userId: "user_1" });
    deleteMock.mockResolvedValueOnce({ id: "acc_1" });
    const okDelete = await DELETE(
      new NextRequest("http://localhost:3000/api/accounts/acc_1", { method: "DELETE" }),
      { params: Promise.resolve({ id: "acc_1" }) }
    );
    expect(okDelete.status).toBe(200);
  });
});
