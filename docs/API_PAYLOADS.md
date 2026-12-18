# FINVERSE REST API Payloads & Query Parameters

All endpoints under `/api/*` (except `/api/health` and `/api/auth/*`) require an authenticated `finverse_session` HttpOnly cookie and enforce per-user ownership (`userId`). State-changing requests (`POST`, `PATCH`, `DELETE`) also validate same-origin headers via `enforceSameOrigin`.

## 1. Authentication (`/api/auth/*`)

### `POST /api/auth/register`

- **Body:**
  ```json
  {
    "name": "Alex Mercer",
    "email": "alex@example.com",
    "password": "Password123",
    "baseCurrency": "USD"
  }
  ```
- **Password rules:** Minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, and 1 digit.
- **Response (`201`):** Returns `{ user, verifyTokenDev? }`, sets `finverse_session` cookie, seeds default categories (`DEFAULT_CATEGORIES`), and creates a welcome notification.

### `POST /api/auth/login`

- **Body:** `{ "email": "demo@finverse.app", "password": "Finverse123!" }`
- **Rate limit:** 20 requests per 60s per client IP (`auth:login`).
- **Response (`200`):** `{ user }` + sets `finverse_session` cookie.

### `POST /api/auth/forgot-password` & `POST /api/auth/reset-password`

- `forgot-password` accepts `{ "email": "..." }` (rate-limited: 10/60s) and always returns a generic `200` message to prevent email enumeration.
- `reset-password` accepts `{ "token": "...", "password": "..." }` (rate-limited: 10/60s), updates `passwordHash`, clears reset tokens, and revokes all active `Session` records for the user.

---

## 2. Accounts & Categories

### `GET /api/accounts` & `POST /api/accounts`

- **Create body (`accountSchema`):**
  ```json
  {
    "name": "Primary Checking",
    "type": "CHECKING",
    "institution": "FinBank",
    "accountMask": "4821",
    "currency": "USD",
    "balance": 5400.25,
    "creditLimit": null,
    "interestRate": 0.5,
    "color": "#3b82f6",
    "icon": "wallet",
    "includeInTotal": true
  }
  ```
- **Allowed `type` values:** `CASH`, `CHECKING`, `SAVINGS`, `CREDIT_CARD`, `INVESTMENT`.

### `GET /api/categories` & `POST /api/categories`

- **Create body:** `{ "name": "Coffee", "type": "EXPENSE", "color": "#06b6d4", "icon": "tag" }`
- **Allowed `type` values:** `INCOME`, `EXPENSE`, `BOTH`.

---

## 3. Transactions & Recurring

### `GET /api/transactions`

- **Query params:**
  - `search` — matches `description`, `merchant`, or `notes`
  - `type` — `INCOME` | `EXPENSE` | `TRANSFER`
  - `accountId`, `categoryId`
  - `sortBy` — `date` (default) | `amount`
  - `sortDir` — `desc` (default) | `asc`
  - `page` (default `1`), `pageSize` (default `25`, max `100`)
- **Response (`200`):** `{ transactions, pagination: { page, pageSize, total, totalPages } }`.

### `POST /api/transactions`

- **Create body (`transactionSchema`):**
  ```json
  {
    "accountId": "acc_1",
    "transferAccountId": null,
    "categoryId": "cat_groceries",
    "type": "EXPENSE",
    "amount": 84.5,
    "currency": "USD",
    "exchangeRate": 1,
    "description": "Weekly groceries",
    "merchant": "FreshMart",
    "date": "2026-04-12"
  }
  ```
- **Transfer rules:** `type === "TRANSFER"` requires `transferAccountId` and rejects `accountId === transferAccountId`. Account balances are updated atomically inside `prisma.$transaction`.

### `DELETE /api/transactions/[id]`

- Atomically reverses the balance impact on `accountId` (and `transferAccountId` for transfers) before deleting the record.

---

## 4. Budgets, Goals, Investments & Debts

- **`GET /api/budgets?month=4&year=2026`** — Returns monthly spending, utilization percentage, per-category spend vs. limit, and up to 6 recent historical budgets.
- **`POST /api/budgets`** — Upserts a monthly budget for `(userId, month, year)` and optionally replaces `categories` (`[{ categoryId, limitAmount, alertThreshold }]`).
- **`POST /api/goals/[id]/contributions`** — Atomically increments `currentAmount`, optionally deducts `accountId`, marks `COMPLETED` when target is reached, and creates `GOAL_MILESTONE` notifications at `25%`, `50%`, `75%`, and `100%`.
- **`POST /api/investments/[id]/transactions`** — Records `BUY`, `SELL`, `DIVIDEND`, `SPLIT`, or `FEE` and recalculates weighted `averageCost` on `BUY`.
- **`POST /api/debts/[id]/payments`** — Splits payment into monthly `interest` and `principal` using `decimal.js`, updates `currentBalance` / `isPaidOff`, and optionally deducts `accountId`.

---

## 5. Analytics, Reports, Insights & Settings

- **`GET /api/analytics?months=6`** — Clamps `months` to `3..12`; returns `currentNetWorth`, `totalAssets`, `totalLiabilities`, `monthly`, `netWorthHistory`, and `categoryBreakdown`.
- **`GET /api/reports/export?type=transactions|accounts|investments`** — Streams formula-safe CSV (`CWE-1236` escaped via `escapeCsvCell`).
- **`GET /api/insights` & `POST /api/insights`** — Deterministic, strictly grounded insights and read-only financial Q&A (`{ question }`).
- **`PATCH /api/settings`** — Dispatches by `section`: `"profile"`, `"preferences"`, or `"password"`.
