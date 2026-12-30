-- When each admin last looked at Push notifications: newer subscribers count on the bell icon.
ALTER TABLE "User" ADD COLUMN "pushSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
