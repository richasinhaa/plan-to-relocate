-- Web push notifications.
CREATE TABLE "PushSubscriber" (
    "id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "browser" TEXT,
    "os" TEXT,
    "device" TEXT,
    "country" TEXT,
    "language" TEXT,
    "sourcePath" TEXT,
    "isTester" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "failures" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unsubscribedAt" TIMESTAMP(3),
    CONSTRAINT "PushSubscriber_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PushSubscriber_endpoint_key" ON "PushSubscriber"("endpoint");
CREATE INDEX "PushSubscriber_active_createdAt_idx" ON "PushSubscriber"("active", "createdAt");

CREATE TABLE "PushCampaign" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "icon" TEXT,
    "image" TEXT,
    "buttons" JSONB,
    "target" JSONB,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "source" TEXT NOT NULL DEFAULT 'manual',
    "articleId" TEXT,
    "token" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "cursor" TEXT,
    "total" INTEGER NOT NULL DEFAULT 0,
    "sent" INTEGER NOT NULL DEFAULT 0,
    "failed" INTEGER NOT NULL DEFAULT 0,
    "delivered" INTEGER NOT NULL DEFAULT 0,
    "clicked" INTEGER NOT NULL DEFAULT 0,
    "closed" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PushCampaign_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PushCampaign_status_scheduledAt_idx" ON "PushCampaign"("status", "scheduledAt");
CREATE INDEX "PushCampaign_articleId_idx" ON "PushCampaign"("articleId");

CREATE TABLE "PushConfig" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "vapidPublic" TEXT NOT NULL,
    "vapidPrivate" TEXT NOT NULL,
    "promptEnabled" BOOLEAN NOT NULL DEFAULT true,
    "promptDelaySec" INTEGER NOT NULL DEFAULT 10,
    "promptTitle" TEXT NOT NULL DEFAULT 'Get new relocation guides first',
    "promptText" TEXT NOT NULL DEFAULT 'A short note when there''s a new guide, at most once a day. You can turn it off anytime.',
    "allowText" TEXT NOT NULL DEFAULT 'Allow',
    "laterText" TEXT NOT NULL DEFAULT 'Not now',
    "laterDays" INTEGER NOT NULL DEFAULT 3,
    "dailyAuto" BOOLEAN NOT NULL DEFAULT true,
    "dailyAtMinute" INTEGER NOT NULL DEFAULT 270,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PushConfig_pkey" PRIMARY KEY ("id")
);
