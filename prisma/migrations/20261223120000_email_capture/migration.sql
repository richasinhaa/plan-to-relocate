-- Free checklist downloads and emailed calculator results
ALTER TYPE "LeadKind" ADD VALUE 'DOWNLOAD';
ALTER TYPE "LeadKind" ADD VALUE 'RESULTS';
ALTER TABLE "Lead" ADD COLUMN "magnet" TEXT;
ALTER TABLE "Lead" ADD COLUMN "emailedAt" TIMESTAMP(3);
