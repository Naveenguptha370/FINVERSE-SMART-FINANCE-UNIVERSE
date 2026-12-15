# Testing Documentation

FINVERSE uses:
- **Vitest** (`npm test`) for unit tests and SQLite integration tests.
- **Playwright** (`npm run test:e2e`) for end-to-end browser verification.
- **TypeScript strict mode** (`npm run typecheck`).
- **ESLint & Prettier** (`npm run lint`, `npm run format:check`).

## Running SQLite Integration Tests

Set `TEST_DATABASE_URL` to a separate SQLite database file:

```bash
TEST_DATABASE_URL="file:./test.db" npm run test:integration
```
