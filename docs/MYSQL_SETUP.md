# MySQL 8.0+ Setup Guide (Local, Without Docker)

FINVERSE uses **MySQL 8.0+ exclusively**. Do not substitute PostgreSQL or SQLite.

## 1. Install Local MySQL 8.0+

### Windows (PowerShell)
```powershell
winget install Oracle.MySQL
```
Or download **MySQL Community Server 8.4 LTS** from https://dev.mysql.com/downloads/mysql/.

### macOS
```bash
brew install mysql
brew services start mysql
```

### Linux (Ubuntu/Debian)
```bash
sudo apt update && sudo apt install -y mysql-server
sudo systemctl enable --now mysql
```

## 2. Create Databases & Local User (Run Once)

Open MySQL as root (`mysql -u root -p`) and run:

```sql
CREATE DATABASE IF NOT EXISTS finverse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS finverse_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'finverse_user'@'localhost' IDENTIFIED BY 'finverse_dev_pass';
GRANT ALL PRIVILEGES ON finverse.* TO 'finverse_user'@'localhost';
GRANT ALL PRIVILEGES ON finverse_test.* TO 'finverse_user'@'localhost';
FLUSH PRIVILEGES;
```

## 3. Configure `.env`

Copy `.env.example` to `.env` (already done if you ran setup) and verify:

```env
DATABASE_URL="mysql://finverse_user:finverse_dev_pass@localhost:3306/finverse"
TEST_DATABASE_URL="mysql://finverse_user:finverse_dev_pass@localhost:3306/finverse_test"
```

*(Alternative on a trusted local dev machine with passwordless root: `DATABASE_URL="mysql://root:@localhost:3306/finverse"`.)*

## 4. Run Migrations, Seed & Start

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Verify live connectivity at `http://localhost:3000/api/health`.
