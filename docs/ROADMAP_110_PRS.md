# FINVERSE – 110 Pull Request Roadmap

All 11 phases strictly use **MySQL 8.0+** with Prisma ORM. No PostgreSQL or SQLite is permitted in any environment.

## Phase 1: Foundation and Project Setup (PR 001–010)
- **PR 001**: Initialize Next.js App Router workspace with TypeScript strict mode
- **PR 002**: Configure Tailwind CSS, design tokens, and futuristic dark/light theme system
- **PR 003**: Configure ESLint, Prettier, and repository conventions
- **PR 004**: Add Docker Compose MySQL 8.4 setup and `.env.example` template
- **PR 005**: Add startup environment variable validator (`src/lib/env.ts`)
- **PR 006**: Configure Prisma MySQL datasource and complete 17-model financial schema
- **PR 007**: Create initial MySQL migration SQL and seed script (`prisma/seed.ts`)
- **PR 008**: Add decimal-safe financial math library (`src/lib/money.ts`) using `decimal.js`
- **PR 009**: Add shared UI primitives (shadcn/ui components: Button, Card, Input, Dialog, Badge, etc.)
- **PR 010**: Add core documentation skeleton (`README.md`, `CONTRIBUTING.md`, `LICENSE`, MySQL setup guide)

## Phase 2: Authentication and Onboarding (PR 011–020)
- **PR 011**: Implement password hashing (`bcryptjs`) and token utilities
- **PR 012**: Implement database-backed Session management with signed HttpOnly cookies
- **PR 013**: Build registration API (`POST /api/auth/register`) with Zod validation & default categories
- **PR 014**: Build login/logout APIs (`POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`)
- **PR 015**: Build password reset flow APIs (`/api/auth/forgot-password`, `/api/auth/reset-password`)
- **PR 016**: Build email verification flow API (`/api/auth/verify-email`)
- **PR 017**: Add rate limiting middleware, CSRF/origin checks, and audit logging helper
- **PR 018**: Build auth UI pages (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`)
- **PR 019**: Build route protection middleware for authenticated app pages
- **PR 020**: Build interactive `/onboarding` wizard (currency, initial account, primary goal)

## Phase 3: Dashboard (PR 021–030)
- **PR 021**: Build futuristic responsive app shell (sidebar, topbar, mobile drawer, theme toggle)
- **PR 022**: Add Zustand UI store for sidebar, command state, and currency display
- **PR 023**: Build dashboard summary API (`GET /api/dashboard`) with aggregated MySQL queries
- **PR 024**: Build KPI summary cards (Total Balance, Income, Expenses, Net Cash Flow, Savings Rate)
- **PR 025**: Build cash-flow interactive chart using Recharts
- **PR 026**: Build recent transactions & upcoming bills widgets
- **PR 027**: Build budget usage & savings goals progress widgets
- **PR 028**: Build investment overview widget with simulated-data disclosure badge
- **PR 029**: Build optional 3D Financial Universe visualization (`Three.js` / React Three Fiber / Drei)
- **PR 030**: Add dashboard loading skeletons, empty states, and error boundaries

## Phase 4: Accounts and Transactions (PR 031–040)
- **PR 031**: Build accounts REST APIs (`GET/POST /api/accounts`, `GET/PATCH/DELETE /api/accounts/[id]`)
- **PR 032**: Build `/accounts` page with cash, checking, savings, credit card, and investment cards
- **PR 033**: Build account creation/edit dialogs with React Hook Form + Zod
- **PR 034**: Build categories REST API (`GET/POST/DELETE /api/categories`)
- **PR 035**: Build transactions REST API with atomic balance updates via `prisma.$transaction`
- **PR 036**: Build atomic inter-account transfer support in transactions API
- **PR 037**: Build `/transactions` page with search, filters, sorting, and pagination
- **PR 038**: Build CSV import and export endpoints for transactions
- **PR 039**: Build recurring transactions API (`/api/recurring`)
- **PR 040**: Build recurring bills management UI within `/transactions`

## Phase 5: Budgets and Recurring Payments (PR 041–050)
- **PR 041**: Build budgets REST API (`GET/POST /api/budgets`, `PATCH/DELETE /api/budgets/[id]`)
- **PR 042**: Add category budget allocation (`BudgetCategory`) management
- **PR 043**: Implement budget utilization calculation engine using `decimal.js`
- **PR 044**: Add automatic budget threshold alert notification triggers
- **PR 045**: Build `/budgets` page with monthly selector and overall utilization ring
- **PR 046**: Build per-category budget progress bars and status badges
- **PR 047**: Build budget creation and editing dialog with live totals
- **PR 048**: Build historical month-over-month budget comparison chart
- **PR 049**: Add recurring bill due-date reminder calculation
- **PR 050**: Add budgets loading, empty, and error states

## Phase 6: Savings and Financial Goals (PR 051–060)
- **PR 051**: Build goals REST API (`GET/POST /api/goals`, `GET/PATCH/DELETE /api/goals/[id]`)
- **PR 052**: Build atomic goal contribution API (`POST /api/goals/[id]/contributions`)
- **PR 053**: Implement milestone calculation (25%, 50%, 75%, 100%) and notifications
- **PR 054**: Build `/goals` page with visual progress cards and target date countdown
- **PR 055**: Build goal creation/editing dialog with category icons and color accents
- **PR 056**: Build add-contribution modal with optional source account deduction
- **PR 057**: Build contribution history drawer/timeline per goal
- **PR 058**: Add goal projection calculator (monthly pace required)
- **PR 059**: Add unit tests for goal milestone and pace math
- **PR 060**: Add goals responsive grid and empty states

## Phase 7: Investments and Portfolio (PR 061–070)
- **PR 061**: Build investments REST API (`GET/POST /api/investments`, `PATCH/DELETE /api/investments/[id]`)
- **PR 062**: Build investment transactions API (`POST /api/investments/[id]/transactions`)
- **PR 063**: Implement portfolio valuation, cost basis, and profit/loss calculator
- **PR 064**: Add market-data adapter distinguishing live API vs simulated data
- **PR 065**: Build `/investments` page with portfolio value, P&L, and data-source disclosure banner
- **PR 066**: Build asset allocation donut chart (stocks, ETFs, crypto, bonds, real estate, cash)
- **PR 067**: Build holdings table with gain/loss badges and sortable columns
- **PR 068**: Build add holding and record buy/sell/dividend transaction dialogs
- **PR 069**: Build investment transaction history view
- **PR 070**: Add unit tests for portfolio valuation and realized/unrealized P&L

## Phase 8: Debt and Loan Management (PR 071–080)
- **PR 071**: Build debts REST API (`GET/POST /api/debts`, `PATCH/DELETE /api/debts/[id]`)
- **PR 072**: Build atomic debt payment API (`POST /api/debts/[id]/payments`)
- **PR 073**: Implement loan amortization schedule generator (`decimal.js`)
- **PR 074**: Implement avalanche vs snowball payoff strategy calculator
- **PR 075**: Build `/debts` page with total debt, weighted APR, and payoff summary cards
- **PR 076**: Build debt cards with balance progress bars and minimum payment reminders
- **PR 077**: Build add debt and record payment dialogs
- **PR 078**: Build interactive amortization schedule & payoff comparison chart
- **PR 079**: Add unit tests for amortization math and payoff strategies
- **PR 080**: Add debt analytics empty, loading, and error states

## Phase 9: Analytics and Reporting (PR 081–090)
- **PR 081**: Build analytics API (`GET /api/analytics`) for multi-period aggregates
- **PR 082**: Build net worth history computation (assets minus liabilities)
- **PR 083**: Build `/analytics` page with timeframe selector (3M, 6M, 12M)
- **PR 084**: Build income vs expense breakdown charts
- **PR 085**: Build category spending analytics horizontal bar/pie views
- **PR 086**: Build savings rate trend area chart
- **PR 087**: Build reports API (`GET /api/reports/export`) supporting CSV downloads
- **PR 088**: Build `/reports` page with report builder and printable PDF financial statement view
- **PR 089**: Add CSV formula-injection escaping for safe exports
- **PR 090**: Add unit tests for analytics aggregations and CSV export escaping

## Phase 10: AI Insights and Notifications (PR 091–100)
- **PR 091**: Build deterministic grounded financial insights engine (`src/lib/insights.ts`)
- **PR 092**: Build AI insights API (`GET /api/insights`, `POST /api/insights/ask`) scoped to user data
- **PR 093**: Add strict AI safety guardrails (no fabrication, no return guarantees, no tx execution)
- **PR 094**: Build `/insights` page with AI-generated disclaimer, summaries, and budget tips
- **PR 095**: Build interactive financial data Q&A chat panel
- **PR 096**: Build notifications REST API (`GET /api/notifications`, `PATCH /api/notifications/[id]`)
- **PR 097**: Build `/notifications` page with category filters and mark-all-read
- **PR 098**: Build settings & preferences APIs (`/api/settings/profile`, `/api/settings/preferences`)
- **PR 099**: Build `/settings`, `/settings/profile`, and `/settings/security` pages
- **PR 100**: Build account export & safe account deletion workflow

## Phase 11: Security, Testing, and Deployment (PR 101–110)
- **PR 101**: Audit all API routes for strict ownership checks and Zod validation
- **PR 102**: Add security headers, CSP, and rate limiting verification
- **PR 103**: Build Vitest unit test suite (money, auth, analytics, amortization, CSV, insights)
- **PR 104**: Build MySQL integration test suite gated on `TEST_DATABASE_URL`
- **PR 105**: Add Playwright E2E configuration and auth/dashboard/CRUD test specs
- **PR 106**: Add GitHub Actions CI/CD workflow with MySQL 8.4 service container
- **PR 107**: Add Vercel deployment configuration (`vercel.json`)
- **PR 108**: Complete documentation suite (API, DB architecture, testing, deployment, security)
- **PR 109**: Final ESLint, Prettier, TypeScript strict check, and production build audit
- **PR 110**: Release v1.0.0 with changelog and final verification report
