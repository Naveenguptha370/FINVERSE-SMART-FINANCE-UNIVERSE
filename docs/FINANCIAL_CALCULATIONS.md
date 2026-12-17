# FINVERSE Financial Calculations & Precision Rules

All monetary and portfolio math lives in `src/lib/money.ts` and uses `decimal.js` configured globally with:

- `precision: 28`
- `rounding: Decimal.ROUND_HALF_UP`

## 1. Core Arithmetic Helpers

- `toDecimal(value)`: Safely normalizes `Decimal`, `string`, `number`, Prisma `Decimal`-like objects, `null`, `undefined`, or `""` into a `Decimal` (defaulting invalid inputs to `0`).
- `addMoney`, `subMoney`, `mulMoney`, `divMoney`, `sumMoney`: Perform exact decimal operations; `divMoney` guards against division by zero by returning `0`.
- `roundMoney(value, scale = 2)`, `toMoneyString(value, scale = 2)`, `toNumber(value, scale = 2)`: Round deterministically using `ROUND_HALF_UP`.

## 2. Ratios & Savings Rate

- `calculatePercentage(part, total)`: Returns `(part / total) * 100` rounded to 2 decimal places (`0` when `total` is `0`).
- `calculateSavingsRate(income, expenses)`: Returns `((income - expenses) / income) * 100` rounded to 2 decimal places (`0` when `income <= 0`).

## 3. Loan Amortization (`calculateAmortizationSchedule`)

Given `{ principal, annualInterestRate, monthlyPayment, maxMonths = 360 }`:

1. Computes monthly rate `annualInterestRate / 100 / 12`.
2. Each month calculates `interest = round(balance * monthlyRate, 2)`.
3. If the monthly payment does not cover month-1 interest (`actualPayment <= interest`), stops immediately and returns `monthsToPayoff: Infinity` to avoid unbounded loops.
4. Clamps final-month `principalPaid` to remaining `balance` so `remainingBalance` reaches `0` cleanly.

## 4. Debt Payment Split (`POST /api/debts/[id]/payments`)

- Calculates `interestPart = round(currentBalance * (APR / 100 / 12), 2)`.
- Applies `principalPart = max(0, payment - interestPart)` and updates `isPaidOff = nextBalance <= 0`.

## 5. CSV Formula-Injection Escaping (`escapeCsvCell`)

To mitigate spreadsheet formula injection (`CWE-1236`), any cell value starting with `=`, `+`, `-`, `@`, `\t`, or `\r` is prefixed with a leading single quote (`'`) before standard RFC-4180 double-quote wrapping.
