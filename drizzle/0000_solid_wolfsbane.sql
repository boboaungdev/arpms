CREATE TYPE "public"."billing_cadence" AS ENUM('weekly', 'four_weekly', 'pcm');--> statement-breakpoint
CREATE TYPE "public"."compliance_cert_type" AS ENUM('epc', 'gas_safety', 'eicr', 'fire_insurance', 'buildings_insurance', 'deposit_protection', 'hmo_license');--> statement-breakpoint
CREATE TYPE "public"."operational_category" AS ENUM('repairs', 'compliance', 'insurance', 'utilities', 'management_fee', 'legal_police', 'handover_note', 'general');--> statement-breakpoint
CREATE TYPE "public"."operational_entry_kind" AS ENUM('expense', 'note', 'claim');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('bank_transfer', 'standing_order', 'housing_benefit', 'cash', 'card', 'agency');--> statement-breakpoint
CREATE TYPE "public"."payment_payer_type" AS ENUM('tenant', 'benefit_authority', 'agent');--> statement-breakpoint
CREATE TYPE "public"."payment_source" AS ENUM('tenant', 'housing_benefit', 'mixed');--> statement-breakpoint
CREATE TYPE "public"."tenancy_status" AS ENUM('active', 'notice_given', 'ended');--> statement-breakpoint
CREATE TYPE "public"."unit_type" AS ENUM('flat', 'shop');--> statement-breakpoint
CREATE TABLE "properties" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"street" text NOT NULL,
	"city" text NOT NULL,
	"postcode" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rental_units" (
	"id" text PRIMARY KEY NOT NULL,
	"property_id" text NOT NULL,
	"unit_label" text NOT NULL,
	"display_name" text NOT NULL,
	"unit_type" "unit_type" DEFAULT 'flat' NOT NULL,
	"floor" text DEFAULT 'Ground' NOT NULL,
	"weekly_rent_minor_gbp" integer NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenancies" (
	"id" text PRIMARY KEY NOT NULL,
	"unit_id" text NOT NULL,
	"tenant_names" jsonb NOT NULL,
	"display_name" text NOT NULL,
	"status" "tenancy_status" DEFAULT 'active' NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text,
	"notice_leave_date" text,
	"weekly_rent_minor_gbp" integer NOT NULL,
	"billing_cadence" "billing_cadence" DEFAULT 'pcm' NOT NULL,
	"agreed_pcm_minor_gbp" integer,
	"opening_balance_minor_gbp" integer DEFAULT 0 NOT NULL,
	"deposit_minor_gbp" integer DEFAULT 0 NOT NULL,
	"deposit_holder" text DEFAULT 'None recorded' NOT NULL,
	"payment_source" "payment_source" DEFAULT 'tenant' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rent_payments" (
	"id" text PRIMARY KEY NOT NULL,
	"tax_year_id" text NOT NULL,
	"unit_id" text NOT NULL,
	"tenancy_id" text,
	"week_commencing" text NOT NULL,
	"payment_date" text NOT NULL,
	"amount_minor_gbp" integer NOT NULL,
	"payment_method" "payment_method" DEFAULT 'bank_transfer' NOT NULL,
	"payer_type" "payment_payer_type" DEFAULT 'tenant' NOT NULL,
	"reference_no" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tax_years" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"short_code" text NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weekly_rent_charges" (
	"id" text PRIMARY KEY NOT NULL,
	"tax_year_id" text NOT NULL,
	"unit_id" text NOT NULL,
	"tenancy_id" text,
	"week_number" integer NOT NULL,
	"week_commencing" text NOT NULL,
	"expected_rent_minor_gbp" integer NOT NULL,
	"is_void" boolean DEFAULT false NOT NULL,
	"legacy_void_carry_minor_gbp" integer
);
--> statement-breakpoint
CREATE TABLE "compliance_records" (
	"id" text PRIMARY KEY NOT NULL,
	"property_id" text NOT NULL,
	"unit_id" text,
	"cert_type" "compliance_cert_type" NOT NULL,
	"title" text NOT NULL,
	"provider_name" text NOT NULL,
	"reference_number" text NOT NULL,
	"issue_date" text NOT NULL,
	"expiry_date" text NOT NULL,
	"action_required" boolean DEFAULT false NOT NULL,
	"cost_minor_gbp" integer DEFAULT 0 NOT NULL,
	"notes" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "operational_entries" (
	"id" text PRIMARY KEY NOT NULL,
	"property_id" text NOT NULL,
	"unit_id" text,
	"tenancy_id" text,
	"entry_date" text NOT NULL,
	"kind" "operational_entry_kind" NOT NULL,
	"category" "operational_category" NOT NULL,
	"title" text NOT NULL,
	"amount_minor_gbp" integer DEFAULT 0 NOT NULL,
	"reference_no" text,
	"holder_or_vendor" text,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "automation_rules" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"schedule_day" text DEFAULT 'Thursday' NOT NULL,
	"arrears_alert_threshold_weeks" integer DEFAULT 2 NOT NULL,
	"auto_separate_void_loss" boolean DEFAULT true NOT NULL,
	"last_run_at" text
);
--> statement-breakpoint
CREATE TABLE "fx_rates" (
	"code" text PRIMARY KEY NOT NULL,
	"rate_per_gbp" double precision NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rental_units" ADD CONSTRAINT "rental_units_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenancies" ADD CONSTRAINT "tenancies_unit_id_rental_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."rental_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rent_payments" ADD CONSTRAINT "rent_payments_tax_year_id_tax_years_id_fk" FOREIGN KEY ("tax_year_id") REFERENCES "public"."tax_years"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rent_payments" ADD CONSTRAINT "rent_payments_unit_id_rental_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."rental_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rent_payments" ADD CONSTRAINT "rent_payments_tenancy_id_tenancies_id_fk" FOREIGN KEY ("tenancy_id") REFERENCES "public"."tenancies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_rent_charges" ADD CONSTRAINT "weekly_rent_charges_tax_year_id_tax_years_id_fk" FOREIGN KEY ("tax_year_id") REFERENCES "public"."tax_years"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_rent_charges" ADD CONSTRAINT "weekly_rent_charges_unit_id_rental_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."rental_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_rent_charges" ADD CONSTRAINT "weekly_rent_charges_tenancy_id_tenancies_id_fk" FOREIGN KEY ("tenancy_id") REFERENCES "public"."tenancies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compliance_records" ADD CONSTRAINT "compliance_records_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compliance_records" ADD CONSTRAINT "compliance_records_unit_id_rental_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."rental_units"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operational_entries" ADD CONSTRAINT "operational_entries_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operational_entries" ADD CONSTRAINT "operational_entries_unit_id_rental_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."rental_units"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operational_entries" ADD CONSTRAINT "operational_entries_tenancy_id_tenancies_id_fk" FOREIGN KEY ("tenancy_id") REFERENCES "public"."tenancies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "weekly_charges_year_unit_week_idx" ON "weekly_rent_charges" USING btree ("tax_year_id","unit_id","week_number");