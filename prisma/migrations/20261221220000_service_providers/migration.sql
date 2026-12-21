-- CreateEnum
CREATE TYPE "ServiceCategory" AS ENUM ('MOVERS', 'RELOCATION_COMPANIES', 'HEALTH_INSURANCE', 'MONEY_TRANSFER', 'BANKING', 'IMMIGRATION_ADVICE', 'TAX_ADVICE', 'RENTAL_AGENTS', 'TEMPORARY_HOUSING', 'PET_RELOCATION', 'OTHER');

-- CreateTable
CREATE TABLE "ServiceProvider" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "ServiceCategory" NOT NULL,
    "countries" TEXT[],
    "summary" TEXT NOT NULL,
    "website" TEXT NOT NULL,
    "affiliateUrl" TEXT,
    "sponsored" BOOLEAN NOT NULL DEFAULT false,
    "verification" TEXT,
    "verifiedOn" TIMESTAMP(3),
    "published" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceProvider_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ServiceProvider_slug_key" ON "ServiceProvider"("slug");

-- CreateIndex
CREATE INDEX "ServiceProvider_published_category_idx" ON "ServiceProvider"("published", "category");

