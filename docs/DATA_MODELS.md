# FINVERSE Data Models Reference

All 17 Prisma models in `prisma/schema.prisma` cascade-delete user-owned records cleanly when a `User` is deleted (with optional foreign links such as `AuditLog.userId` or `Transaction.categoryId` set to `SetNull`).

## Core Identity & Preferences

- **`User`**: `id`, `email` (unique), `name`, `passwordHash`, `avatarUrl`, `role` (`USER | ADMIN`), `baseCurrency`, `emailVerified`, `emailVerifiedAt`, `onboardingCompleted`, `monthlyIncomeTarget`, `passwordResetToken`, `passwordResetExpiry`, `emailVerifyToken`, `emailVerifyExpiry`.
- **`Session`**: `id`, `userId`, `tokenHash` (unique), `userAgent`, `ipAddress`, `expiresAt`, `lastSeenAt`.
- **`UserPreference`**: `userId` (unique), `theme` (`DARK | LIGHT | SYSTEM`), `currency`, `locale`, `dateFormat`, `fiscalMonthStart`, `emailNotifications`, `budgetAlerts`, `billReminders`, `goalMilestones`, `enable3DVisuals`, `hideBalances`.
- **`AuditLog`**: `userId`, `action`, `entity`, `entityId`, `ipAddress`, `userAgent`, `metadata`.

## Banking, Ledger & Budgets

- **`Account`**: `userId`, `name`, `type` (`CASH | CHECKING | SAVINGS | CREDIT_CARD | INVESTMENT`), `institution`, `accountMask`, `currency`, `balance`, `creditLimit`, `interestRate`, `color`, `icon`, `includeInTotal`, `isArchived`.
- **`Category`**: `userId`, `name`, `slug`, `type` (`INCOME | EXPENSE | BOTH`), `color`, `icon`, `isSystem` (unique on `[userId, slug]`).
- **`Transaction`**: `userId`, `accountId`, `transferAccountId`, `categoryId`, `type` (`INCOME | EXPENSE | TRANSFER`), `amount`, `currency`, `exchangeRate`, `baseAmount`, `description`, `merchant`, `notes`, `date`, `tags`, `isRecurring`, `recurringId`, `isReconciled`.
- **`RecurringTransaction`**: `userId`, `accountId`, `categoryId`, `type`, `amount`, `currency`, `description`, `merchant`, `frequency` (`DAILY | WEEKLY | BIWEEKLY | MONTHLY | QUARTERLY | YEARLY`), `startDate`, `nextDueDate`, `endDate`, `isActive`, `autoPost`.
- **`Budget`**: `userId`, `name`, `month`, `year`, `totalLimit`, `currency`, `notes` (unique on `[userId, month, year]`).
- **`BudgetCategory`**: `budgetId`, `categoryId`, `limitAmount`, `alertThreshold` (unique on `[budgetId, categoryId]`).

## Goals, Investments, Debts & Alerts

- **`FinancialGoal`**: `userId`, `name`, `description`, `targetAmount`, `currentAmount`, `currency`, `targetDate`, `category`, `color`, `icon`, `priority`, `status` (`ACTIVE | COMPLETED | PAUSED | CANCELLED`).
- **`GoalContribution`**: `goalId`, `accountId`, `amount`, `note`, `date`.
- **`Investment`**: `userId`, `symbol`, `name`, `assetType` (`STOCK | ETF | CRYPTO | BOND | MUTUAL_FUND | REAL_ESTATE | CASH | OTHER`), `quantity`, `averageCost`, `currentPrice`, `currency`, `isSimulatedData`, `lastPriceUpdate`, `notes` (unique on `[userId, symbol, assetType]`).
- **`InvestmentTransaction`**: `investmentId`, `type` (`BUY | SELL | DIVIDEND | SPLIT | FEE`), `quantity`, `price`, `fees`, `totalAmount`, `date`, `notes`.
- **`Debt`**: `userId`, `name`, `lender`, `type` (`CREDIT_CARD | MORTGAGE | AUTO_LOAN | STUDENT_LOAN | PERSONAL_LOAN | MEDICAL | OTHER`), `originalBalance`, `currentBalance`, `interestRate`, `minimumPayment`, `dueDay`, `startDate`, `targetPayoffDate`, `currency`, `isPaidOff`, `notes`.
- **`DebtPayment`**: `debtId`, `accountId`, `amount`, `principal`, `interest`, `date`, `notes`.
- **`Notification`**: `userId`, `type` (`BUDGET_ALERT | BILL_REMINDER | GOAL_MILESTONE | DEBT_REMINDER | SECURITY_ALERT | SYSTEM`), `title`, `message`, `link`, `isRead`, `readAt`, `metadata`.
