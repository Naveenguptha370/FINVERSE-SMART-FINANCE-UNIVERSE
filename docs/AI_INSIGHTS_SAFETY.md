# FINVERSE AI Insights & Safety Guardrails

FINVERSE's AI Insights engine (`src/lib/insights.ts` and `src/app/api/insights/route.ts`) is deterministic, read-only, and strictly grounded in the authenticated user's authorized snapshot.

## 1. Grounded Snapshot Aggregation (`buildUserSnapshot`)

`GET /api/insights` and `POST /api/insights` compute a real-time `FinancialSnapshot` scoped strictly by `user.id`:

- `totalBalance` (non-archived accounts with `includeInTotal: true`)
- `monthlyIncome` and `monthlyExpenses` (current calendar month)
- `totalDebt` (unpaid debts) and `totalInvestments` (`quantity * currentPrice`)
- `topCategories` (top 5 expense categories for the month)
- `budgetUtilization` and `goalsProgress` / `activeGoalsCount`

## 2. Insight Generation (`generateFinancialInsights`)

Produces typed `GeneratedInsight` cards (`cash_flow`, `spending`, `budget`, `debt`, `portfolio`, `savings`) with `positive`, `info`, or `warning` severities based on:

- 20% savings rate benchmark and cash-flow deficits
- Category concentration (>40% expense share warning)
- Budget utilization thresholds (80% / 95%)
- Debt-to-assets ratio, tracked portfolio disclosure, and active goal progress

## 3. Strict Safety Guardrails (`answerFinancialQuestion`)

1. **Never executes transactions:** Requests containing `transfer`, `buy`, `sell`, `execute`, or `pay` (excluding `payoff`) immediately return a refusal directing the user to manual UI workflows.
2. **Never fabricates data:** Responses only cite values present in `FinancialSnapshot`.
3. **Never guarantees returns:** Portfolio replies explicitly state FINVERSE cannot guarantee or predict future returns and disclose simulated market prices when no live API key is configured.
