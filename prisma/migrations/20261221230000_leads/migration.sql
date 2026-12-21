-- CreateEnum
CREATE TYPE "LeadKind" AS ENUM ('MOVE_HELP', 'UPDATES');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'CONTACTED', 'REFERRED', 'CLOSED', 'SPAM');

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "kind" "LeadKind" NOT NULL,
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "name" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "fromCountry" TEXT,
    "toCountry" TEXT,
    "toCity" TEXT,
    "moveWindow" TEXT,
    "household" TEXT,
    "services" TEXT[],
    "notes" TEXT,
    "shareConsent" BOOLEAN NOT NULL DEFAULT false,
    "updatesConsent" BOOLEAN NOT NULL DEFAULT false,
    "sourcePath" TEXT,
    "ipHash" TEXT,
    "adminNote" TEXT,
    "referredTo" TEXT,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Lead_status_createdAt_idx" ON "Lead"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Lead_kind_createdAt_idx" ON "Lead"("kind", "createdAt");

-- CreateIndex
CREATE INDEX "Lead_email_idx" ON "Lead"("email");

-- CreateIndex
CREATE INDEX "Lead_ipHash_createdAt_idx" ON "Lead"("ipHash", "createdAt");
