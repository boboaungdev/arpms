import { boolean, doublePrecision, integer, pgTable, text } from "drizzle-orm/pg-core"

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
  lastRunAt: text("last_run_at"),
})

export const fxRates = pgTable("fx_rates", {
  code: text("code").primaryKey(), // "GBP" | "USD" | "THB" | "EUR"
  ratePerGbp: doublePrecision("rate_per_gbp").notNull(),
})
