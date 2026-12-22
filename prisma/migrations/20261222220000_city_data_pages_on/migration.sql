-- City cost-of-living pages: switch on for every city. A page still only appears once the city has enough
-- verified figures (15 across 5 categories), so cities open one by one as their data is checked.
UPDATE "City" SET "dataPagePublished" = true WHERE "dataPagePublished" = false;
