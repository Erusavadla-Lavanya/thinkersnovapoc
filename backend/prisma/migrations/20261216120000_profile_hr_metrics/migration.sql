-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN     "assets" JSONB,
ADD COLUMN     "learningProgress" INTEGER,
ADD COLUMN     "performanceScore" DOUBLE PRECISION,
ADD COLUMN     "yearlyLeaveDays" INTEGER;
