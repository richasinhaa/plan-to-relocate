-- Which image was pinned: the guide's photo pin or its infographic.
ALTER TABLE "PinterestPin" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'guide';
