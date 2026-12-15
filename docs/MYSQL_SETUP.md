# MySQL 8.0+ Setup Guide (Docker & Non-Docker)

FINVERSE uses **MySQL 8.0+ exclusively**. Do not substitute PostgreSQL or SQLite.

## Option 1: Docker Compose (Recommended)

```bash
docker compose up -d
```

This starts a persistent `mysql:8.4` container with a health check and automatically creates both `finverse` and `finverse_test` databases via `docker/mysql/init/01-init-test-db.sql`.

Configure `.env`:
```env
DATABASE_URL="mysql://finverse_user:finverse_dev_pass@localhost:3306/finverse"
TEST_DATABASE_URL="mysql://finverse_user:finverse_dev_pass@localhost:3306/finverse_test"
```

## Option 2: Local Windows / macOS / Linux MySQL 8.0+

On Windows (PowerShell):
```powershell
winget install Oracle.MySQL
```

Create databases and a dedicated local user (run once):
```sql
CREATE DATABASE IF NOT EXISTS finverse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS finverse_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'finverse_user'@'localhost' IDENTIFIED BY 'change_me_local_password';
GRANT ALL PRIVILEGES ON finverse.* TO 'finverse_user'@'localhost';
GRANT ALL PRIVILEGES ON finverse_test.* TO 'finverse_user'@'localhost';
FLUSH PRIVILEGES;
```

## Applying Migrations & Seeding

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

Verify connectivity anytime at `GET /api/health`.
