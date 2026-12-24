-- Pinning guides to Pinterest from the admin: the connected account and a record of each pin
CREATE TABLE "PinterestConnection" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "refreshExpiresAt" TIMESTAMP(3),
    "username" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PinterestConnection_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PinterestPin" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "articleId" TEXT NOT NULL,
    "via" TEXT NOT NULL,
    "board" TEXT,
    "pinId" TEXT,

    CONSTRAINT "PinterestPin_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PinterestPin_articleId_idx" ON "PinterestPin"("articleId");
ALTER TABLE "PinterestPin" ADD CONSTRAINT "PinterestPin_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;
