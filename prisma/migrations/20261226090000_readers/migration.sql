ALTER TYPE "LeadKind" ADD VALUE 'ACCOUNT';
ALTER TYPE "LeadKind" ADD VALUE 'QUIZ';
ALTER TYPE "LeadKind" ADD VALUE 'VISA';

CREATE TABLE "Reader" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "plan" TEXT,
    "done" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "quiz" JSONB,
    "visa" JSONB,
    "sessionVersion" INTEGER NOT NULL DEFAULT 1,
    "updatesConsent" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Reader_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Reader_email_key" ON "Reader"("email");

CREATE TABLE "ReaderToken" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "next" TEXT,
    "done" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    CONSTRAINT "ReaderToken_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ReaderToken_tokenHash_key" ON "ReaderToken"("tokenHash");
CREATE INDEX "ReaderToken_email_createdAt_idx" ON "ReaderToken"("email", "createdAt");
