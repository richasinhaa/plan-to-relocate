-- AlterTable
ALTER TABLE "Media" ADD COLUMN     "data" BYTEA,
ADD COLUMN     "mimeType" TEXT NOT NULL DEFAULT 'image/webp',
ADD COLUMN     "size" INTEGER NOT NULL DEFAULT 0;
