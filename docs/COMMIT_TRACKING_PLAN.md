# FINVERSE – 106+ Commit Tracking Plan

Every commit uses **Conventional Commits** (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`, `ci:`) and represents a real, meaningful change. No empty commits are permitted.

## Grouping by Phase

| Phase | Target Commits | Scope |
|---|---|---|
| 1. Foundation & Setup | 10 | Workspace, Tailwind, ESLint/Prettier, Docker MySQL, env validation, Prisma MySQL schema, seed, money utils, UI primitives, docs skeleton |
| 2. Auth & Onboarding | 10 | Password/session utilities, auth APIs, reset/verify, rate limit/CSRF/audit, auth pages, middleware, onboarding |
| 3. Dashboard | 10 | App shell, Zustand store, dashboard API, KPI cards, cash-flow chart, widgets, 3D Finance Universe, states |
| 4. Accounts & Transactions | 10 | Accounts API/UI, categories, transactions API with atomic transfers, search/filter/sort, CSV import/export, recurring |
| 5. Budgets & Recurring | 10 | Budgets API, category allocations, utilization math, alert triggers, `/budgets` UI, historical comparison |
| 6. Savings & Goals | 10 | Goals API, atomic contributions, milestones, `/goals` UI, pace calculator, tests |
| 7. Investments | 10 | Investments API, tx history, P&L calculator, market-data adapter, `/investments` UI, allocation chart, tests |
| 8. Debts & Loans | 10 | Debts API, atomic payments, amortization, avalanche/snowball, `/debts` UI, payoff chart, tests |
| 9. Analytics & Reporting | 10 | Analytics API, net worth history, `/analytics` UI, CSV/PDF reports, injection escaping, tests |
| 10. AI Insights & Notifications | 10 | Insights engine, Q&A API, guardrails, `/insights` UI, notifications API/UI, settings pages |
| 11. Security, Testing & Deploy | 10 | Auth/ownership audit, headers, Vitest, MySQL integration tests, Playwright, GitHub Actions, Vercel, docs, build |

Total planned meaningful commits: **110** (exceeds the minimum target of **106**).

## Post-v1.0.0 Hardening & Coverage Expansion

- Modularized domain math engines (`debt-strategy`, `goals-math`, `budget-math`, `recurring-math`, `portfolio-math`, `market-data`, `analytics-math`, `accounts-math`, `transaction-math`, `notifications`, `csv-export`).
- Added comprehensive Vitest unit and React Testing Library component test suites covering financial math, security helpers, validation schemas, middleware, store actions, and UI primitives.
