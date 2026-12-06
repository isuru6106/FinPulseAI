-- CreateEnum
CREATE TYPE "IncomeType" AS ENUM ('DIVIDEND', 'INTEREST', 'COUPON', 'RENTAL', 'FUND_DISTRIBUTION', 'OTHER');

-- CreateEnum
CREATE TYPE "RiskTolerance" AS ENUM ('VERY_LOW', 'LOW', 'MODERATE', 'HIGH', 'VERY_HIGH');

-- CreateEnum
CREATE TYPE "InvestmentHorizon" AS ENUM ('LESS_THAN_1_YEAR', 'ONE_TO_3_YEARS', 'THREE_TO_5_YEARS', 'FIVE_TO_10_YEARS', 'MORE_THAN_10_YEARS');

-- CreateEnum
CREATE TYPE "InvestmentExperience" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'EXPERIENCED');

-- CreateTable
CREATE TABLE "RiskProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "riskTolerance" "RiskTolerance" NOT NULL,
    "investmentHorizon" "InvestmentHorizon" NOT NULL,
    "experience" "InvestmentExperience" NOT NULL,
    "objectives" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "preferredCurrency" TEXT NOT NULL DEFAULT 'USD',
    "preferredRegions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "annualInvestmentBudget" DECIMAL(30,8),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RiskProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IncomeRecord" (
    "id" TEXT NOT NULL,
    "holdingId" TEXT NOT NULL,
    "type" "IncomeType" NOT NULL,
    "amount" DECIMAL(30,12) NOT NULL,
    "currency" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "source" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IncomeRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RiskProfile_userId_key" ON "RiskProfile"("userId");

-- CreateIndex
CREATE INDEX "IncomeRecord_holdingId_idx" ON "IncomeRecord"("holdingId");

-- CreateIndex
CREATE INDEX "IncomeRecord_receivedAt_idx" ON "IncomeRecord"("receivedAt");

-- CreateIndex
CREATE INDEX "IncomeRecord_type_receivedAt_idx" ON "IncomeRecord"("type", "receivedAt");

-- AddForeignKey
ALTER TABLE "RiskProfile" ADD CONSTRAINT "RiskProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IncomeRecord" ADD CONSTRAINT "IncomeRecord_holdingId_fkey" FOREIGN KEY ("holdingId") REFERENCES "Holding"("id") ON DELETE CASCADE ON UPDATE CASCADE;
