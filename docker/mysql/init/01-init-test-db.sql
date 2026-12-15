-- Automatically executed on first MySQL container initialization.
-- Ensures the dedicated test database exists with matching privileges.
CREATE DATABASE IF NOT EXISTS `finverse_test`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON `finverse_test`.* TO 'finverse_user'@'%';
FLUSH PRIVILEGES;
