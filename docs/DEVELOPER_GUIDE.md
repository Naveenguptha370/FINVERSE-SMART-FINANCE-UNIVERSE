# FINVERSE Developer & Architecture Guide

## Directory Layout

- `src/app/` — Next.js App Router pages and API route handlers
  - `src/app/(app)/` — Authenticated workspace pages (`dashboard`, `accounts`, `transactions`, `budgets`, `goals`, `investments`, `debts`, `analytics`, `reports`, `insights`, `notifications`, `settings`)
  - `src/app/api/` — REST API route handlers backed by Prisma
  - `src/middleware.ts` — Redirects unauthenticated visitors without `finverse_session` from protected routes to `/login`
- `src/components/` — Reusable UI primitives (`src/components/ui/`), `AppShell`, `MoneyText`, and `FinanceUniverse3D`
- `src/lib/` — Core domain and security utilities:
  - `auth.ts` — `bcryptjs` hashing, SHA-256 opaque token hashing, HS256 JWT session signing/verification (`jose`)
  - `money.ts` — `decimal.js` arithmetic (`precision: 28`, `ROUND_HALF_UP`), amortization schedule generator, and `CWE-1236` CSV formula escaping
  - `insights.ts` — Deterministic, read-only financial snapshot analyzer and Q&A engine
  - `validation.ts` — Zod schemas shared across API endpoints
  - `rate-limit.ts` — Sliding-window rate limiter and `enforceSameOrigin` CSRF guard
  - `errors.ts` — `AppError` and `handleApiError` HTTP mapping
  - `env.ts` — Zod-validated environment configuration (`getEnv`, `getSessionSecret`)
- `src/store/` — Zustand client UI state (`useUIStore`)
- `prisma/` — Prisma schema (`schema.prisma`) and database seed script (`seed.ts`)
- `tests/` — Vitest unit/integration tests and Playwright E2E specs

## Engineering Conventions

1. **Decimal-Safe Financial Math:** Never use native JS floating-point math for account balances, transfers, debt splits, or CSV totals. Use `addMoney`, `subMoney`, `mulMoney`, `divMoney`, `sumMoney`, and `roundMoney` from `src/lib/money.ts`.
2. **Atomic Balance Mutations:** Multi-step balance updates (transactions, transfers, goal contributions, debt payments) must execute inside `prisma.$transaction(...)`.
3. **Strict User Scoping:** Every authenticated query and mutation filters by `userId` obtained from `requireUser()`.
4. **Read-Only AI Guardrails:** `src/lib/insights.ts` only reads the user's grounded snapshot, refuses transaction execution requests, and never guarantees investment returns.

## Verification Commands

```bash
npm run typecheck      # Strict TypeScript check (tsc --noEmit)
npm run lint           # ESLint (next/core-web-vitals + typescript)
npm run format:check   # Prettier formatting check
npm test               # Vitest unit tests (integration tests require TEST_DATABASE_URL)
npm run build          # Prisma generate + Next.js production build
```
