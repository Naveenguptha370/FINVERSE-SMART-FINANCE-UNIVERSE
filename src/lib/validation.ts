import { z } from "zod";

export const currencySchema = z.string().length(3).transform((v) => v.toUpperCase());

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255).toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[a-z]/, "Password must include at least one lowercase letter")
    .regex(/[0-9]/, "Password must include at least one number"),
  baseCurrency: currencySchema.default("USD"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, "Invalid reset token"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[a-z]/, "Password must include at least one lowercase letter")
    .regex(/[0-9]/, "Password must include at least one number"),
});

export const accountSchema = z.object({
  name: z.string().trim().min(1, "Account name is required").max(120),
  type: z.enum(["CASH", "CHECKING", "SAVINGS", "CREDIT_CARD", "INVESTMENT"]),
  institution: z.string().trim().max(120).optional().nullable(),
  accountMask: z.string().trim().max(12).optional().nullable(),
  currency: currencySchema.default("USD"),
  balance: z.coerce.number().finite(),
  creditLimit: z.coerce.number().finite().nonnegative().optional().nullable(),
  interestRate: z.coerce.number().finite().min(0).max(100).optional().nullable(),
  color: z.string().trim().max(24).default("#3b82f6"),
  icon: z.string().trim().max(40).default("wallet"),
  includeInTotal: z.boolean().default(true),
});

export const transactionSchema = z
  .object({
    accountId: z.string().min(1, "Source account is required"),
    transferAccountId: z.string().optional().nullable(),
    categoryId: z.string().optional().nullable(),
    type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]),
    amount: z.coerce.number().positive("Amount must be greater than zero").finite(),
    currency: currencySchema.default("USD"),
    exchangeRate: z.coerce.number().positive().finite().default(1),
    description: z.string().trim().min(1, "Description is required").max(255),
    merchant: z.string().trim().max(120).optional().nullable(),
    notes: z.string().trim().max(2000).optional().nullable(),
    date: z.coerce.date(),
    tags: z.string().trim().max(255).optional().nullable(),
  })
  .refine(
    (data) => data.type !== "TRANSFER" || Boolean(data.transferAccountId),
    { message: "Destination account is required for transfers", path: ["transferAccountId"] }
  )
  .refine(
    (data) => data.type !== "TRANSFER" || data.accountId !== data.transferAccountId,
    { message: "Cannot transfer to the same account", path: ["transferAccountId"] }
  );

export const recurringSchema = z.object({
  accountId: z.string().min(1, "Account is required"),
  categoryId: z.string().optional().nullable(),
  type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]).default("EXPENSE"),
  amount: z.coerce.number().positive("Amount must be greater than zero").finite(),
  currency: currencySchema.default("USD"),
  description: z.string().trim().min(1, "Description is required").max(255),
  merchant: z.string().trim().max(120).optional().nullable(),
  frequency: z.enum(["DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"]),
  startDate: z.coerce.date(),
  nextDueDate: z.coerce.date(),
  endDate: z.coerce.date().optional().nullable(),
  autoPost: z.boolean().default(false),
});

export const budgetSchema = z.object({
  name: z.string().trim().min(1, "Budget name is required").max(120),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
  totalLimit: z.coerce.number().positive("Total budget limit must be positive").finite(),
  currency: currencySchema.default("USD"),
  notes: z.string().trim().max(1000).optional().nullable(),
  categories: z
    .array(
      z.object({
        categoryId: z.string().min(1),
        limitAmount: z.coerce.number().nonnegative().finite(),
        alertThreshold: z.coerce.number().int().min(10).max(100).default(80),
      })
    )
    .optional()
    .refine(
      (categories) =>
        !categories || new Set(categories.map((category) => category.categoryId)).size === categories.length,
      "A category can only be assigned once per budget"
    ),
});

export const budgetUpdateSchema = budgetSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: "Provide at least one field to update",
});

export const goalSchema = z.object({
  name: z.string().trim().min(1, "Goal name is required").max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  targetAmount: z.coerce.number().positive("Target amount must be positive").finite(),
  currentAmount: z.coerce.number().nonnegative().finite().default(0),
  currency: currencySchema.default("USD"),
  targetDate: z.coerce.date().optional().nullable(),
  category: z.string().trim().max(60).default("Savings"),
  color: z.string().trim().max(24).default("#10b981"),
  icon: z.string().trim().max(40).default("target"),
  priority: z.coerce.number().int().min(1).max(3).default(2),
});

export const goalContributionSchema = z.object({
  amount: z.coerce.number().positive("Contribution must be greater than zero").finite(),
  accountId: z.string().optional().nullable(),
  note: z.string().trim().max(255).optional().nullable(),
  date: z.coerce.date().optional(),
});

export const investmentSchema = z.object({
  symbol: z.string().trim().min(1, "Ticker symbol is required").max(20).toUpperCase(),
  name: z.string().trim().min(1, "Asset name is required").max(120),
  assetType: z.enum([
    "STOCK",
    "ETF",
    "CRYPTO",
    "BOND",
    "MUTUAL_FUND",
    "REAL_ESTATE",
    "CASH",
    "OTHER",
  ]),
  quantity: z.coerce.number().nonnegative().finite(),
  averageCost: z.coerce.number().nonnegative().finite(),
  currentPrice: z.coerce.number().nonnegative().finite(),
  currency: currencySchema.default("USD"),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const investmentTxSchema = z.object({
  type: z.enum(["BUY", "SELL", "DIVIDEND", "SPLIT", "FEE"]),
  quantity: z.coerce.number().positive().finite(),
  price: z.coerce.number().nonnegative().finite(),
  fees: z.coerce.number().nonnegative().finite().default(0),
  date: z.coerce.date(),
  notes: z.string().trim().max(255).optional().nullable(),
});

export const debtSchema = z.object({
  name: z.string().trim().min(1, "Debt name is required").max(120),
  lender: z.string().trim().max(120).optional().nullable(),
  type: z.enum([
    "CREDIT_CARD",
    "MORTGAGE",
    "AUTO_LOAN",
    "STUDENT_LOAN",
    "PERSONAL_LOAN",
    "MEDICAL",
    "OTHER",
  ]),
  originalBalance: z.coerce.number().positive().finite(),
  currentBalance: z.coerce.number().nonnegative().finite(),
  interestRate: z.coerce.number().min(0).max(100).finite(),
  minimumPayment: z.coerce.number().nonnegative().finite(),
  dueDay: z.coerce.number().int().min(1).max(31).default(1),
  currency: currencySchema.default("USD"),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const debtUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    lender: z.string().trim().max(120).nullable().optional(),
    type: z
      .enum([
        "CREDIT_CARD",
        "MORTGAGE",
        "AUTO_LOAN",
        "STUDENT_LOAN",
        "PERSONAL_LOAN",
        "MEDICAL",
        "OTHER",
      ])
      .optional(),
    originalBalance: z.coerce.number().positive().finite().optional(),
    interestRate: z.coerce.number().min(0).max(100).finite().optional(),
    minimumPayment: z.coerce.number().nonnegative().finite().optional(),
    dueDay: z.coerce.number().int().min(1).max(31).optional(),
    currency: currencySchema.optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const debtPaymentSchema = z.object({
  amount: z.coerce.number().positive("Payment amount must be positive").finite(),
  accountId: z.string().optional().nullable(),
  date: z.coerce.date().optional(),
  notes: z.string().trim().max(255).optional().nullable(),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  baseCurrency: currencySchema,
  monthlyIncomeTarget: z.coerce.number().nonnegative().finite().default(0),
});

export const preferencesUpdateSchema = z.object({
  theme: z.enum(["DARK", "LIGHT", "SYSTEM"]).optional(),
  currency: currencySchema.optional(),
  locale: z.string().trim().min(2).max(16).optional(),
  dateFormat: z.string().trim().min(4).max(24).optional(),
  fiscalMonthStart: z.coerce.number().int().min(1).max(28).optional(),
  emailNotifications: z.boolean().optional(),
  budgetAlerts: z.boolean().optional(),
  billReminders: z.boolean().optional(),
  goalMilestones: z.boolean().optional(),
  enable3DVisuals: z.boolean().optional(),
  hideBalances: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[a-z]/, "Password must include at least one lowercase letter")
    .regex(/[0-9]/, "Password must include at least one number"),
});
