-- News stories: short, dated articles about official announcements.
ALTER TABLE "Article" ADD COLUMN "isNews" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "Article_isNews_status_publishedAt_idx" ON "Article"("isNews", "status", "publishedAt");
