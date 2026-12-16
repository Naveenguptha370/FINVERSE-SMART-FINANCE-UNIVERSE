import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { DEFAULT_CATEGORIES } from "../src/lib/default-categories";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding FINVERSE SQLite database...");

  const demoEmail = "demo@finverse.app";
  const passwordHash = await bcrypt.hash("Finverse123!", 12);

  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      email: demoEmail,
      name: "Alex Mercer",
      passwordHash,
      role: "USER",
      baseCurrency: "USD",
      emailVerified: true,
      emailVerifiedAt: new Date(),
      onboardingCompleted: true,
      monthlyIncomeTarget: 8500,
    },
  });

  // Preferences
  await prisma.userPreference.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      theme: "DARK",
      currency: "USD",
      locale: "en-US",
      enable3DVisuals: true,
    },
  });

  // Categories
  const categoryMap = new Map<string, string>();
  for (const cat of DEFAULT_CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { userId_slug: { userId: user.id, slug: cat.slug } },
      update: {},
      create: {
        userId: user.id,
        name: cat.name,
        slug: cat.slug,
        type: cat.type,
        color: cat.color,
        icon: cat.icon,
        isSystem: true,
      },
    });
    categoryMap.set(cat.slug, saved.id);
  }

  // Only seed sample financial records if user has none yet (idempotent)
  const existingAccounts = await prisma.account.count({ where: { userId: user.id } });
  if (existingAccounts > 0) {
    console.log("Demo account already populated. Skipping duplicate seed rows.");
    return;
  }

  const checking = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Primary Checking",
      type: "CHECKING",
      institution: "Horizon Bank",
      accountMask: "4821",
      currency: "USD",
      balance: 14850.45,
      color: "#3b82f6",
      icon: "landmark",
    },
  });

  const savings = await prisma.account.create({
    data: {
      userId: user.id,
      name: "High-Yield Vault",
      type: "SAVINGS",
      institution: "Horizon Bank",
      accountMask: "9902",
      currency: "USD",
      balance: 32400.0,
      interestRate: 4.65,
      color: "#10b981",
      icon: "piggy-bank",
    },
  });

  const credit = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Nova Sapphire Card",
      type: "CREDIT_CARD",
      institution: "Apex Card",
      accountMask: "3104",
      currency: "USD",
      balance: -1840.25,
      creditLimit: 15000,
      interestRate: 21.99,
      color: "#f43f5e",
      icon: "credit-card",
    },
  });

  const cash = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Wallet Cash",
      type: "CASH",
      currency: "USD",
      balance: 420.0,
      color: "#f59e0b",
      icon: "wallet",
    },
  });

  const investmentAcc = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Brokerage Core",
      type: "INVESTMENT",
      institution: "Quantum Trade",
      accountMask: "7741",
      currency: "USD",
      balance: 8750.0,
      color: "#8b5cf6",
      icon: "trending-up",
    },
  });

  // Seed 6 months of realistic transactions
  const now = new Date();
  const txRows: Array<{
    userId: string;
    accountId: string;
    categoryId: string | null;
    type: "INCOME" | "EXPENSE";
    amount: number;
    baseAmount: number;
    description: string;
    merchant: string;
    date: Date;
  }> = [];

  for (let m = 0; m < 6; m++) {
    const baseDate = new Date(now.getFullYear(), now.getMonth() - m, 1);
    txRows.push(
      {
        userId: user.id,
        accountId: checking.id,
        categoryId: categoryMap.get("salary") ?? null,
        type: "INCOME",
        amount: 6800,
        baseAmount: 6800,
        description: "Monthly Salary Deposit",
        merchant: "Orbital Systems Inc.",
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), 1),
      },
      {
        userId: user.id,
        accountId: checking.id,
        categoryId: categoryMap.get("freelance") ?? null,
        type: "INCOME",
        amount: m % 2 === 0 ? 1450 : 900,
        baseAmount: m % 2 === 0 ? 1450 : 900,
        description: "Product Advisory Retainer",
        merchant: "Client Studio",
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), 12),
      },
      {
        userId: user.id,
        accountId: checking.id,
        categoryId: categoryMap.get("housing") ?? null,
        type: "EXPENSE",
        amount: 2150,
        baseAmount: 2150,
        description: "Apartment Rent",
        merchant: "Skyline Residences",
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), 2),
      },
      {
        userId: user.id,
        accountId: credit.id,
        categoryId: categoryMap.get("groceries") ?? null,
        type: "EXPENSE",
        amount: 540 + m * 15,
        baseAmount: 540 + m * 15,
        description: "Weekly Market & Groceries",
        merchant: "FreshMart",
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), 6),
      },
      {
        userId: user.id,
        accountId: credit.id,
        categoryId: categoryMap.get("food-dining") ?? null,
        type: "EXPENSE",
        amount: 320 + (m % 3) * 45,
        baseAmount: 320 + (m % 3) * 45,
        description: "Dining & Coffee",
        merchant: "Lumen Bistro",
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), 9),
      },
      {
        userId: user.id,
        accountId: checking.id,
        categoryId: categoryMap.get("utilities") ?? null,
        type: "EXPENSE",
        amount: 185,
        baseAmount: 185,
        description: "Electricity & Fiber Internet",
        merchant: "Metro Utility",
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), 14),
      },
      {
        userId: user.id,
        accountId: credit.id,
        categoryId: categoryMap.get("transportation") ?? null,
        type: "EXPENSE",
        amount: 210,
        baseAmount: 210,
        description: "EV Charging & Transit",
        merchant: "VoltCharge",
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), 16),
      },
      {
        userId: user.id,
        accountId: credit.id,
        categoryId: categoryMap.get("subscriptions") ?? null,
        type: "EXPENSE",
        amount: 89,
        baseAmount: 89,
        description: "Cloud & Streaming Bundle",
        merchant: "DigitalSuite",
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), 18),
      },
      {
        userId: user.id,
        accountId: cash.id,
        categoryId: categoryMap.get("entertainment") ?? null,
        type: "EXPENSE",
        amount: 145,
        baseAmount: 145,
        description: "Concerts & Weekend Events",
        merchant: "City Events",
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), 20),
      }
    );
  }

  await prisma.transaction.createMany({ data: txRows });

  // Current month Budget
  const budget = await prisma.budget.create({
    data: {
      userId: user.id,
      name: "Core Monthly Plan",
      month: now.getMonth() + 1,
      year: now.getFullYear(),
      totalLimit: 4800,
      currency: "USD",
      notes: "Balanced 50/30/20 allocation target.",
    },
  });

  const budgetAllocations = [
    { slug: "housing", limit: 2200, threshold: 90 },
    { slug: "groceries", limit: 650, threshold: 80 },
    { slug: "food-dining", limit: 450, threshold: 80 },
    { slug: "utilities", limit: 250, threshold: 85 },
    { slug: "transportation", limit: 300, threshold: 80 },
    { slug: "subscriptions", limit: 120, threshold: 80 },
    { slug: "entertainment", limit: 250, threshold: 75 },
  ];

  for (const alloc of budgetAllocations) {
    const catId = categoryMap.get(alloc.slug);
    if (catId) {
      await prisma.budgetCategory.create({
        data: {
          budgetId: budget.id,
          categoryId: catId,
          limitAmount: alloc.limit,
          alertThreshold: alloc.threshold,
        },
      });
    }
  }

  // Recurring transactions
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  await prisma.recurringTransaction.createMany({
    data: [
      {
        userId: user.id,
        accountId: checking.id,
        categoryId: categoryMap.get("housing") ?? null,
        type: "EXPENSE",
        amount: 2150,
        description: "Apartment Rent",
        merchant: "Skyline Residences",
        frequency: "MONTHLY",
        startDate: new Date(now.getFullYear(), 0, 2),
        nextDueDate: new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 2),
      },
      {
        userId: user.id,
        accountId: credit.id,
        categoryId: categoryMap.get("subscriptions") ?? null,
        type: "EXPENSE",
        amount: 89,
        description: "Cloud & Streaming Bundle",
        merchant: "DigitalSuite",
        frequency: "MONTHLY",
        startDate: new Date(now.getFullYear(), 0, 18),
        nextDueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4),
      },
      {
        userId: user.id,
        accountId: checking.id,
        categoryId: categoryMap.get("salary") ?? null,
        type: "INCOME",
        amount: 6800,
        description: "Monthly Salary Deposit",
        merchant: "Orbital Systems Inc.",
        frequency: "MONTHLY",
        startDate: new Date(now.getFullYear(), 0, 1),
        nextDueDate: new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 1),
      },
    ],
  });

  // Financial Goals
  const emergencyGoal = await prisma.financialGoal.create({
    data: {
      userId: user.id,
      name: "Emergency Reserve (6 Months)",
      description: "Liquid safety buffer in high-yield vault.",
      targetAmount: 25000,
      currentAmount: 18500,
      targetDate: new Date(now.getFullYear() + 1, 5, 1),
      category: "Security",
      color: "#10b981",
      icon: "shield",
      priority: 1,
    },
  });

  await prisma.goalContribution.create({
    data: {
      goalId: emergencyGoal.id,
      accountId: savings.id,
      amount: 1500,
      note: "Monthly automated transfer",
      date: now,
    },
  });

  await prisma.financialGoal.create({
    data: {
      userId: user.id,
      name: "Tokyo Autumn Trip",
      description: "Flights, hotels, and rail pass.",
      targetAmount: 6500,
      currentAmount: 3250,
      targetDate: new Date(now.getFullYear() + 1, 9, 15),
      category: "Travel",
      color: "#06b6d4",
      icon: "plane",
      priority: 2,
    },
  });

  await prisma.financialGoal.create({
    data: {
      userId: user.id,
      name: "Home Down Payment",
      description: "Target 20% equity reserve.",
      targetAmount: 80000,
      currentAmount: 22400,
      targetDate: new Date(now.getFullYear() + 3, 0, 1),
      category: "Property",
      color: "#8b5cf6",
      icon: "home",
      priority: 1,
    },
  });

  // Investments (clearly labeled simulated data)
  const vti = await prisma.investment.create({
    data: {
      userId: user.id,
      symbol: "VTI",
      name: "Vanguard Total Stock Market ETF",
      assetType: "ETF",
      quantity: 85,
      averageCost: 238.5,
      currentPrice: 279.4,
      isSimulatedData: true,
    },
  });

  await prisma.investmentTransaction.create({
    data: {
      investmentId: vti.id,
      type: "BUY",
      quantity: 85,
      price: 238.5,
      fees: 0,
      totalAmount: 20272.5,
      date: new Date(now.getFullYear() - 1, 3, 15),
      notes: "Core index allocation",
    },
  });

  await prisma.investment.createMany({
    data: [
      {
        userId: user.id,
        symbol: "AAPL",
        name: "Apple Inc.",
        assetType: "STOCK",
        quantity: 42,
        averageCost: 174.2,
        currentPrice: 218.6,
        isSimulatedData: true,
      },
      {
        userId: user.id,
        symbol: "MSFT",
        name: "Microsoft Corporation",
        assetType: "STOCK",
        quantity: 20,
        averageCost: 365.0,
        currentPrice: 432.8,
        isSimulatedData: true,
      },
      {
        userId: user.id,
        symbol: "BTC",
        name: "Bitcoin",
        assetType: "CRYPTO",
        quantity: 0.12,
        averageCost: 58000,
        currentPrice: 82400,
        isSimulatedData: true,
      },
      {
        userId: user.id,
        symbol: "BND",
        name: "Vanguard Total Bond Market ETF",
        assetType: "BOND",
        quantity: 120,
        averageCost: 72.1,
        currentPrice: 73.85,
        isSimulatedData: true,
      },
    ],
  });

  // Debts
  const autoLoan = await prisma.debt.create({
    data: {
      userId: user.id,
      name: "EV Auto Loan",
      lender: "Meridian Credit Union",
      type: "AUTO_LOAN",
      originalBalance: 32000,
      currentBalance: 19450,
      interestRate: 5.49,
      minimumPayment: 612,
      dueDay: 15,
    },
  });

  await prisma.debtPayment.create({
    data: {
      debtId: autoLoan.id,
      accountId: checking.id,
      amount: 612,
      principal: 523.02,
      interest: 88.98,
      date: now,
      notes: "Scheduled auto-debit",
    },
  });

  await prisma.debt.create({
    data: {
      userId: user.id,
      name: "Student Loan Group A",
      lender: "EduFinance",
      type: "STUDENT_LOAN",
      originalBalance: 24000,
      currentBalance: 11200,
      interestRate: 4.25,
      minimumPayment: 280,
      dueDay: 22,
    },
  });

  // Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: user.id,
        type: "GOAL_MILESTONE",
        title: "Emergency Reserve reached 74%",
        message: "You are $6,500 away from completing your 6-month Emergency Reserve goal.",
        link: "/goals",
      },
      {
        userId: user.id,
        type: "BILL_REMINDER",
        title: "Upcoming Bill: Cloud & Streaming Bundle",
        message: "A recurring charge of $89.00 is due in 4 days.",
        link: "/transactions",
      },
      {
        userId: user.id,
        type: "BUDGET_ALERT",
        title: "Housing Budget at 97%",
        message: "Your Housing category has used $2,150.00 of its $2,200.00 monthly limit.",
        link: "/budgets",
      },
      {
        userId: user.id,
        type: "SYSTEM",
        title: "Welcome to FINVERSE",
        message: `Connected ${investmentAcc.name} and demo workspace with SQLite persistence.`,
        link: "/dashboard",
      },
    ],
  });

  console.log("FINVERSE seed complete! Demo login: demo@finverse.app / Finverse123!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
