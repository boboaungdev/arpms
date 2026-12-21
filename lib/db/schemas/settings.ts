import { boolean, integer, pgTable, text } from "drizzle-orm/pg-core"

export const automationRules = pgTable("automation_rules", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  scheduleDay: text("schedule_day").notNull().default("Thursday"),
  arrearsAlertThresholdWeeks: integer("arrears_alert_threshold_weeks")
    .notNull()
    .default(2),
  autoSeparateVoidLoss: boolean("auto_separate_void_loss")
    .notNull()
    .default(true),
  taxRateBps: integer("tax_rate_bps").notNull().default(0),
  lastRunAt: text("last_run_at"),
}).enableRLS()

export const companyProfiles = pgTable("company_profiles", {
  id: text("id").primaryKey(),
  companyName: text("company_name").notNull().default("21 Century Co., Ltd"),
  shortCode: text("short_code").notNull().default("21C"),
  tagline: text("tagline").notNull().default("Property Management & Accounts"),
  registrationNumber: text("registration_number").notNull().default(""),
  addressLine: text("address_line").notNull().default(""),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default("info@21stcenturygroup.org"),
  defaultApprovedBy: text("default_approved_by").notNull().default("Director"),
  defaultCommissionBps: integer("default_commission_bps")
    .notNull()
    .default(1000),
  updatedBy: text("updated_by"),
  updatedAt: text("updated_at"),
}).enableRLS()
