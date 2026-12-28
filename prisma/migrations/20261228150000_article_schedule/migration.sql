-- Scheduled publishing for articles.
ALTER TABLE "Article" ADD COLUMN "scheduledAt" TIMESTAMP(3);
ALTER TABLE "Article" ADD COLUMN "scheduledById" TEXT;
ALTER TABLE "Article" ADD COLUMN "scheduleError" TEXT;
CREATE INDEX "Article_scheduledAt_idx" ON "Article"("scheduledAt");
