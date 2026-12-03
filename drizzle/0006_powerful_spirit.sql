ALTER TYPE "public"."operational_category" ADD VALUE 'parking_storage' BEFORE 'deposit_retained';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'cleaning_gardening' BEFORE 'compliance';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'furnishings' BEFORE 'compliance';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'mortgage_finance' BEFORE 'management_fee';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'accounting_admin' BEFORE 'legal_police';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'corporation_tax' BEFORE 'income_tax';--> statement-breakpoint
CREATE TABLE "company_profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"company_name" text DEFAULT '21 Century Co., Ltd' NOT NULL,
	"short_code" text DEFAULT '21C' NOT NULL,
	"tagline" text DEFAULT 'Property Management & Accounts' NOT NULL,
	"registration_number" text DEFAULT '' NOT NULL,
	"address_line" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"default_approved_by" text DEFAULT 'Director' NOT NULL,
	"updated_by" text,
	"updated_at" text
);
--> statement-breakpoint
ALTER TABLE "rent_payments" ADD COLUMN "updated_by" text;--> statement-breakpoint
ALTER TABLE "rent_payments" ADD COLUMN "updated_at" text;