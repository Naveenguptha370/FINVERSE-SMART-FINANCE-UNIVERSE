# Testing Documentation

FINVERSE uses:
- **Vitest** (`npm test` / `npm run test:unit`) for unit tests and MySQL-gated integration tests.
- **React Testing Library** (`tests/unit/components/*`) for UI primitive and privacy-mask component tests.
- **Playwright** (`npm run test:e2e`) for end-to-end browser verification.
- **TypeScript strict mode** (`npm run typecheck`).
- **ESLint & Prettier** (`npm run lint`, `npm run format:check`).

## Unit Test Coverage Areas

- Financial math (`money.test.ts`), accounts (`accounts.test.ts`), transactions (`transactions.test.ts`)
- Debt amortization & Avalanche/Snowball strategies (`debts.test.ts`), goals (`goals.test.ts`), budgets (`budgets.test.ts`), recurring bills (`recurring.test.ts`)
- Portfolio valuation & market-data disclosure (`investments.test.ts`), analytics (`analytics.test.ts`), CSV safety (`csv-export.test.ts`)
- Grounded AI insights & guardrails (`insights.test.ts`), auth & JWTs (`auth.test.ts`), rate limiting & CSRF (`rate-limit.test.ts`), middleware (`middleware.test.ts`), audit redaction (`audit.test.ts`), Zod schemas (`validation.test.ts`)
- Zustand UI store (`ui-store.test.ts`) and UI components (`tests/unit/components/*.test.tsx`)

## Running MySQL Integration Tests

Set `TEST_DATABASE_URL` to a dedicated **MySQL 8.0+** test database (never SQLite):

```bash
TEST_DATABASE_URL="mysql://finverse_user:finverse_dev_pass@localhost:3306/finverse_test" npm run test:integration
```
