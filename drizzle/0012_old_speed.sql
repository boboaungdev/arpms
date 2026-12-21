ALTER TABLE "company_profiles" ALTER COLUMN "email" SET DEFAULT 'info@21stcenturygroup.org';--> statement-breakpoint
UPDATE "company_profiles" SET "email" = 'info@21stcenturygroup.org' WHERE "id" = 'default' AND ("email" IS NULL OR "email" = '');
