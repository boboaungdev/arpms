import { relations } from "drizzle-orm"
import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import {
  billingCadenceEnum,
  paymentSourceEnum,
  tenancyStatusEnum,
} from "./enums"
import { rentalUnits } from "./properties"

export const tenancies = pgTable("tenancies", {
  id: text("id").primaryKey(),
  unitId: text("unit_id")
    .notNull()
    .references(() => rentalUnits.id, { onDelete: "cascade" }),
  tenantNames: jsonb("tenant_names").$type<string[]>().notNull(),
  displayName: text("display_name").notNull(),
  status: tenancyStatusEnum("status").notNull().default("active"),
  startDate: text("start_date").notNull(),
  endDate: text("end_date"),
  noticeLeaveDate: text("notice_leave_date"),
  weeklyRentMinorGbp: integer("weekly_rent_minor_gbp").notNull(),
  billingCadence: billingCadenceEnum("billing_cadence")
    .notNull()
    .default("pcm"),
  agreedPcmMinorGbp: integer("agreed_pcm_minor_gbp"),
  openingBalanceMinorGbp: integer("opening_balance_minor_gbp")
    .notNull()
    .default(0),
  depositMinorGbp: integer("deposit_minor_gbp").notNull().default(0),
  depositHolder: text("deposit_holder").notNull().default("None recorded"),
  paymentSource: paymentSourceEnum("payment_source")
    .notNull()
    .default("tenant"),
  notes: text("notes").notNull().default(""),
  createdBy: text("created_by").notNull().default("system"),
  updatedBy: text("updated_by"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
}).enableRLS()

export const tenanciesRelations = relations(tenancies, ({ one }) => ({
  unit: one(rentalUnits, {
    fields: [tenancies.unitId],
    references: [rentalUnits.id],
  }),
}))
