-- Figure register: numbers in articles that can go out of date, with their next check date.
CREATE TYPE "FigureCadence" AS ENUM ('SCHEDULED', 'IRREGULAR', 'MARKET', 'STABLE');

CREATE TABLE "TrackedFigure" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "quote" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "asOf" TIMESTAMP(3) NOT NULL,
    "sourceUrl" TEXT,
    "cadence" "FigureCadence" NOT NULL,
    "nextCheck" TIMESTAMP(3) NOT NULL,
    "why" TEXT NOT NULL,
    CONSTRAINT "TrackedFigure_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TrackedFigure_nextCheck_idx" ON "TrackedFigure"("nextCheck");
CREATE INDEX "TrackedFigure_articleId_idx" ON "TrackedFigure"("articleId");

ALTER TABLE "TrackedFigure" ADD CONSTRAINT "TrackedFigure_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;
