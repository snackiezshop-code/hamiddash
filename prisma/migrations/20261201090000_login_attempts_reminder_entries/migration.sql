-- AlterTable
ALTER TABLE "Reminder" ADD COLUMN     "lastExpenseId" TEXT,
ADD COLUMN     "lastIncomeId" TEXT;

-- CreateTable
CREATE TABLE "LoginAttempt" (
    "key" TEXT NOT NULL,
    "failures" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoginAttempt_pkey" PRIMARY KEY ("key")
);
