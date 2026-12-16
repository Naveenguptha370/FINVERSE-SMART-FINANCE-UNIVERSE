# SQLite Setup Guide

FINVERSE uses SQLite through Prisma. Local development requires no separate database server.

## Local development

1. Copy `.env.example` to `.env` and keep `DATABASE_URL="file:./dev.db"`.
2. Generate the Prisma client and create/update the database:

   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

Prisma resolves `file:./dev.db` relative to the Prisma schema, so the default database file is `prisma/dev.db`.

## Tests

Use a different file to keep test data separate from development data:

```bash
TEST_DATABASE_URL="file:./test.db" npm run test:integration
```

## Production

SQLite requires a durable, writable filesystem. The hosting environment must persist the database file across deploys and restarts and coordinate concurrent writes. Do not use an ephemeral serverless filesystem for production data. Set `DATABASE_URL` to the path supported by the host's persistent volume.
