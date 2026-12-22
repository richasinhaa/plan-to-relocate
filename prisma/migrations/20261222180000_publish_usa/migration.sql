-- One-off (owner request, December 22, 2026): the USA is the site's main country. Its country page and city
-- guides were imported after the bulk publish, so they stayed drafts. Publish those that have their guide written.
-- Runs once; unpublishing them later in admin is not undone.
UPDATE "Country"
SET "status" = 'PUBLISHED', "lastSubstantiveAt" = NOW(), "reviewBy" = NOW() + INTERVAL '3 months'
WHERE "slug" = 'united-states' AND "status" = 'DRAFT' AND COALESCE(TRIM("overview"), '') <> '';

UPDATE "City"
SET "status" = 'PUBLISHED', "lastSubstantiveAt" = NOW(), "reviewBy" = NOW() + INTERVAL '6 months'
WHERE "status" = 'DRAFT' AND "guide" IS NOT NULL
  AND "countryId" = (SELECT "id" FROM "Country" WHERE "slug" = 'united-states');
