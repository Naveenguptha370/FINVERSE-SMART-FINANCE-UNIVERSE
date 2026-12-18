# Changelog

## v1.1.0 (2026-12-18)
- Extracted pure, decimal-safe domain math libraries across `src/lib/` (`debt-strategy`, `goals-math`, `budget-math`, `recurring-math`, `portfolio-math`, `market-data`, `analytics-math`, `csv-export`, `transaction-math`, `accounts-math`, `notifications`, `query-params`, `health`).
- Fixed compact currency formatting digit range in `formatCurrency` and underscore normalization in `slugify`.
- Hardened API security & resilience: audit metadata credential redaction (`sanitizeAuditMetadata`), `INVALID_JSON` 400 error mapping, shared `passwordPolicySchema`, and `isSessionExpired` boundary helper.
- Added reusable `StatCard` and `SkeletonCard` UI primitives plus `setHideBalances` / `resetUiPreferences` store actions.
- Expanded Vitest unit and React Testing Library component test coverage across all domain libraries, validation schemas, middleware, auth/CSRF/rate-limiting, and UI components.

## v1.0.0 (2026-12-15)
- Complete FINVERSE – Smart Finance Universe application built on Next.js App Router, TypeScript strict mode, Tailwind CSS, Prisma ORM, and **MySQL 8.0+ exclusively**.
- 17-model relational Prisma schema with `Decimal` financial precision, Docker Compose MySQL 8.4 setup, and idempotent seed script.
- Full authentication, session management, security headers, rate limiting, CSRF checks, and audit logging.
- All 14 application modules implemented (`/dashboard`, `/accounts`, `/transactions`, `/budgets`, `/goals`, `/investments`, `/debts`, `/analytics`, `/reports`, `/insights`, `/notifications`, `/settings`, `/settings/profile`, `/settings/security`).
- Optional Three.js / React Three Fiber 3D Financial Universe visualization.
- Vitest unit/integration tests, Playwright E2E tests, GitHub Actions CI with MySQL 8.4 service container, Vercel config, and complete documentation suite.
