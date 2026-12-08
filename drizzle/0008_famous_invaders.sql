ALTER TYPE "public"."compliance_cert_type" ADD VALUE 'property_report';--> statement-breakpoint
ALTER TYPE "public"."compliance_cert_type" ADD VALUE 'emergency_lighting';--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "mortgage_lender" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "mortgage_amount_minor_gbp" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "mortgage_term" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "rent_payments" ADD COLUMN "commission_minor_gbp" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "rent_payments" ADD COLUMN "net_minor_gbp" integer DEFAULT 0 NOT NULL;