ALTER TYPE "public"."operational_category" ADD VALUE 'rent' BEFORE 'repairs';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'service_charge' BEFORE 'repairs';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'deposit_retained' BEFORE 'repairs';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'other_income' BEFORE 'repairs';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'maintenance' BEFORE 'compliance';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'income_tax' BEFORE 'handover_note';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'council_tax' BEFORE 'handover_note';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'property_tax' BEFORE 'handover_note';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'vat' BEFORE 'handover_note';--> statement-breakpoint
ALTER TYPE "public"."operational_category" ADD VALUE 'other_tax' BEFORE 'handover_note';--> statement-breakpoint
ALTER TYPE "public"."operational_entry_kind" ADD VALUE 'income' BEFORE 'expense';--> statement-breakpoint
ALTER TYPE "public"."operational_entry_kind" ADD VALUE 'tax' BEFORE 'note';--> statement-breakpoint
ALTER TABLE "operational_entries" ADD COLUMN "payment_method" "payment_method" DEFAULT 'bank_transfer' NOT NULL;--> statement-breakpoint
ALTER TABLE "operational_entries" ADD COLUMN "updated_by" text;--> statement-breakpoint
ALTER TABLE "operational_entries" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "automation_rules" ADD COLUMN "tax_rate_bps" integer DEFAULT 0 NOT NULL;