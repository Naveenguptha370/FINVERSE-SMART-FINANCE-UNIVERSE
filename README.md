# FINVERSE – Smart Finance Universe

A production-quality, futuristic personal finance management platform built with **Next.js App Router**, **TypeScript (strict mode)**, **Tailwind CSS**, **Framer Motion**, **Recharts**, **Three.js / React Three Fiber**, **Zustand**, **Zod**, **Prisma ORM**, and **MySQL 8.0+ exclusively**.

> **Strict Database Rule:** FINVERSE uses **MySQL 8.0+ exclusively** in development, testing, and production. PostgreSQL and SQLite are never configured or used as fallbacks.

## Key Features

- **Command Dashboard**: Total balance, net worth, income, expenses, net cash flow, savings rate, budget usage, upcoming bills, goals progress, investment overview, and optional **3D Financial Universe** (Three.js / R3F).
- **Accounts**: Cash, checking, savings, credit card, and brokerage accounts with decimal-safe balances.
- **Transactions**: Income, expenses, atomic inter-account transfers (`prisma.$transaction`), search, filters, sorting, recurring bills, and formula-safe CSV export.
- **Budgets**: Monthly caps, category-level budgets, utilization calculations, and overspend alerts.
- **Savings Goals**: Target amounts, atomic contributions, target dates, required monthly pace, and automatic 25/50/75/100% milestone notifications.
- **Investments**: Manual portfolio valuation, asset allocation donut chart, unrealized P&L, transaction history, and explicit simulated-data disclosure.
- **Debts & Loans**: Balance tracking, weighted APR, principal/interest payment splits, and decimal-safe amortization schedules.
- **Analytics & Reports**: 3M/6M/12M cash-flow charts, net worth history, category breakdowns, formula-safe CSV exports, and printable PDF reports.
- **AI Insights**: Deterministic, strictly grounded insights and read-only financial Q&A with explicit safety guardrails.
- **Security & Auth**: Registration, login, logout, password reset, email verification, bcrypt password hashing, DB-backed HttpOnly sessions, rate limiting, CSRF origin validation, security headers, and audit logs.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install --legacy-peer-deps
   ```
2. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Set `DATABASE_URL` to your local MySQL 8.0+ instance (see [docs/MYSQL_SETUP.md](docs/MYSQL_SETUP.md)).
3. **Ensure local MySQL 8.0+ is running**
   Create `finverse` and `finverse_test` databases (see [docs/MYSQL_SETUP.md](docs/MYSQL_SETUP.md)).
4. **Generate Prisma Client, migrate, and seed**
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```
5. **Run the app**
   ```bash
   npm run dev
   ```
   Demo login: `demo@finverse.app` / `Finverse123!`

## Verification Commands

- `npm run test:unit` — Run Vitest unit & UI component suites
- `npm run typecheck` — Run strict TypeScript type checking
- `npm run lint` — Run Next.js ESLint checks
- `npm run build` — Generate Prisma Client and build Next.js production bundle

## Documentation

- [MySQL Setup Guide](docs/MYSQL_SETUP.md)
- [Database Architecture](docs/DATABASE_ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Testing Guide](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Security Guide](docs/SECURITY.md)
- [110-PR Roadmap](docs/ROADMAP_110_PRS.md)
- [106-Commit Plan](docs/COMMIT_TRACKING_PLAN.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
