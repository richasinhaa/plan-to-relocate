ALTER TABLE "Author" ADD COLUMN "isTeam" BOOLEAN NOT NULL DEFAULT false;
UPDATE "Author" SET "isTeam" = true WHERE "slug" = 'plantorelocate-editorial-team';
