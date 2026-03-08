-- 🐘 PostgreSQL Initialization Script
-- Creating isolated databases for each Microservice (Database Per Service Pattern)

SELECT 'CREATE DATABASE auth_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'auth_db')\gexec
SELECT 'CREATE DATABASE user_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'user_db')\gexec
SELECT 'CREATE DATABASE chat_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'chat_db')\gexec
SELECT 'CREATE DATABASE notification_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'notification_db')\gexec
SELECT 'CREATE DATABASE search_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'search_db')\gexec
SELECT 'CREATE DATABASE storage_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'storage_db')\gexec

-- Granting permissions (in production, we use specific users for each DB, but for local let's use admin)
-- Simulating isolation
DO $$
BEGIN
   RAISE NOTICE 'Databases successfully initialized for 6 microservices.';
END$$;