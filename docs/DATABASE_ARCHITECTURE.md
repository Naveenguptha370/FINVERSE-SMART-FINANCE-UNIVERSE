# Database Architecture

FINVERSE uses **Prisma ORM** with `provider = "sqlite"`. The default local database is `prisma/dev.db`.

## Precision Rules
- Monetary amounts: `DECIMAL(19, 4)`
- Investment quantities & FX rates: `DECIMAL(19, 8)`
- Interest rates / APR: `DECIMAL(7, 4)`
- All arithmetic in application code uses `decimal.js` (`src/lib/money.ts`).

## Models (17 Core Tables)
1. `User` – Account identity, base currency, onboarding & verification tokens.
2. `Session` – DB-backed session tokens with expiry, IP, and user agent.
3. `Account` – Cash, checking, savings, credit card, and investment accounts.
4. `Category` – Income/expense classification categories scoped per user.
5. `Transaction` – Ledger entries with atomic balance updates (`INCOME`, `EXPENSE`, `TRANSFER`).
6. `Budget` – Monthly spending ceiling unique per `(userId, month, year)`.
7. `BudgetCategory` – Per-category limits and alert thresholds.
8. `FinancialGoal` – Savings targets, status, priority, and target dates.
9. `GoalContribution` – Contribution ledger linked optionally to a source account.
10. `Investment` – Portfolio holdings with simulated-data disclosure flag.
11. `InvestmentTransaction` – Buy, sell, dividend, split, and fee history.
12. `Debt` – Loans and credit balances with APR and minimum payments.
13. `DebtPayment` – Payment records splitting principal and interest.
14. `RecurringTransaction` – Scheduled bills and recurring income rules.
15. `Notification` – Budget alerts, bill reminders, goal milestones, and system notices.
16. `UserPreference` – Theme, locale, currency, and UI preferences.
17. `AuditLog` – Security and financial action audit trail.
