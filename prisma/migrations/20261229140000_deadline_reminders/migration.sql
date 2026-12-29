-- AlterTable
ALTER TABLE "Player" ADD COLUMN     "wantsReminders" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Gameweek" ADD COLUMN     "remindersSentAt" TIMESTAMP(3);
