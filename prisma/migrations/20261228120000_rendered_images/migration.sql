-- Drawn Pinterest and infographic images, kept so a restart doesn't make the server draw them all again.
CREATE TABLE "RenderedImage" (
    "id" TEXT NOT NULL,
    "body" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RenderedImage_pkey" PRIMARY KEY ("id")
);
