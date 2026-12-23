-- My move plan requests and step-by-step journey email courses
ALTER TYPE "LeadKind" ADD VALUE 'PLAN';
ALTER TYPE "LeadKind" ADD VALUE 'COURSE';

CREATE TABLE "CourseEnrollment" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "email" TEXT NOT NULL,
    "journey" TEXT NOT NULL,
    "sent" INTEGER NOT NULL DEFAULT 0,
    "nextSendAt" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "finishedAt" TIMESTAMP(3),
    "lastError" TEXT,

    CONSTRAINT "CourseEnrollment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CourseEnrollment_email_journey_key" ON "CourseEnrollment"("email", "journey");
CREATE INDEX "CourseEnrollment_active_nextSendAt_idx" ON "CourseEnrollment"("active", "nextSendAt");
