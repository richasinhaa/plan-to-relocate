-- Opt-in prompt wording that leads with what visitors get. Live text changes only if nobody has edited it in Settings.
ALTER TABLE "PushConfig" ALTER COLUMN "promptTitle" SET DEFAULT 'Moving abroad? Get one useful guide a day';
ALTER TABLE "PushConfig" ALTER COLUMN "promptText" SET DEFAULT 'Visa steps, real costs and checklists, checked against official sources. One a day at most, and you can switch off anytime.';
ALTER TABLE "PushConfig" ALTER COLUMN "allowText" SET DEFAULT 'Yes, send them';
ALTER TABLE "PushConfig" ALTER COLUMN "laterText" SET DEFAULT 'Maybe later';
UPDATE "PushConfig" SET "promptTitle" = 'Moving abroad? Get one useful guide a day' WHERE "promptTitle" = 'Get new relocation guides first';
UPDATE "PushConfig" SET "promptText" = 'Visa steps, real costs and checklists, checked against official sources. One a day at most, and you can switch off anytime.' WHERE "promptText" = 'A short note when there''s a new guide, at most once a day. You can turn it off anytime.';
UPDATE "PushConfig" SET "allowText" = 'Yes, send them' WHERE "allowText" = 'Allow';
UPDATE "PushConfig" SET "laterText" = 'Maybe later' WHERE "laterText" = 'Not now';
