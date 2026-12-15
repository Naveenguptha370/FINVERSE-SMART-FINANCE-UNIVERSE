# Testing Documentation

FINVERSE uses:
- **Vitest** (`npm test`) for unit tests and MySQL-gated integration tests.
- **Playwright** (`npm run test:e2e`) for end-to-end browser verification.
- **TypeScript strict mode** (`npm run typecheck`).
- **ESLint & Prettier** (`npm run lint`, `npm run format:check`).

## Running MySQL Integration Tests

Set `TEST_DATABASE_URL` to a dedicated **MySQL 8.0+** test database (never SQLite):

```bash
TEST_DATABASE_URL="mysql://finverse_user:finverse_dev_pass@localhost:3306/finverse_test" npm run test:integration
```
