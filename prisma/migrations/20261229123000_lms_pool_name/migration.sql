-- AlterTable
ALTER TABLE "PoolConfig" ALTER COLUMN "poolName" SET DEFAULT 'Premier League LMS';

-- Rename the pool too, unless the organiser has given it a name of their own
UPDATE "PoolConfig" SET "poolName" = 'Premier League LMS' WHERE "poolName" = 'Premier League Pick''em';
