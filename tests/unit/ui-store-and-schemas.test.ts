import { beforeEach, describe, expect, it } from "vitest";
import { useUIStore } from "@/store/ui-store";
import {
  accountSchema,
  budgetSchema,
  changePasswordSchema,
  debtSchema,
  goalSchema,
  investmentSchema,
  preferencesUpdateSchema,
} from "@/lib/validation";

describe("FINVERSE UI store and extended Zod schemas", () => {
  beforeEach(() => {
    useUIStore.setState({
      sidebarCollapsed: false,
      mobileNavOpen: false,
      hideBalances: false,
      show3DUniverse: true,
    });
  });

  it("toggles and updates UI store flags deterministically", () => {
    const store = useUIStore.getState();
    expect(store.sidebarCollapsed).toBe(false);
    expect(store.hideBalances).toBe(false);
    expect(store.show3DUniverse).toBe(true);

    store.toggleSidebar();
    store.toggleHideBalances();
    store.setMobileNavOpen(true);
    store.setShow3DUniverse(false);

    const updated = useUIStore.getState();
    expect(updated.sidebarCollapsed).toBe(true);
    expect(updated.hideBalances).toBe(true);
    expect(updated.mobileNavOpen).toBe(true);
    expect(updated.show3DUniverse).toBe(false);
  });

  it("validates account, budget, goal, investment, and debt schemas", () => {
    const acc = accountSchema.parse({
      name: "Main Checking",
      type: "CHECKING",
      currency: "eur",
      balance: "1250.50",
    });
    expect(acc.currency).toBe("EUR");
    expect(acc.balance).toBe(1250.5);
    expect(acc.includeInTotal).toBe(true);

    expect(
      budgetSchema.safeParse({
        name: "April Budget",
        month: 13,
        year: 2026,
        totalLimit: 3000,
      }).success
    ).toBe(false);

    expect(
      goalSchema.safeParse({
        name: "Emergency Fund",
        targetAmount: 10000,
        priority: 1,
      }).success
    ).toBe(true);

    const inv = investmentSchema.parse({
      symbol: "vti",
      name: "Vanguard Total Stock Market ETF",
      assetType: "ETF",
      quantity: 10,
      averageCost: 250,
      currentPrice: 280,
    });
    expect(inv.symbol).toBe("VTI");

    expect(
      debtSchema.safeParse({
        name: "Auto Loan",
        type: "AUTO_LOAN",
        originalBalance: 20000,
        currentBalance: 15000,
        interestRate: 5.25,
        minimumPayment: 350,
      }).success
    ).toBe(true);
  });

  it("validates changePasswordSchema and preferencesUpdateSchema", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPass123",
        newPassword: "weak",
      }).success
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPass123",
        newPassword: "NewStrongPass1",
      }).success
    ).toBe(true);

    const prefs = preferencesUpdateSchema.parse({
      theme: "LIGHT",
      currency: "gbp",
      fiscalMonthStart: 15,
      hideBalances: true,
    });
    expect(prefs.currency).toBe("GBP");
    expect(prefs.theme).toBe("LIGHT");
  });
});
