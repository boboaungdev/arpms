ALTER TABLE "properties" ADD COLUMN "sort_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "rental_units" ADD COLUMN "sort_order" integer DEFAULT 0 NOT NULL;