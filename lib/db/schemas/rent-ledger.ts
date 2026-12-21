import { relations } from "drizzle-orm"
import {
  boolean,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { paymentMethodEnum, paymentPayerTypeEnum } from "./enums"
import { rentalUnits } from "./properties"
import { tenancies } from "./tenancies"

export const taxYears = pgTable("tax_years", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  shortCode: text("short_code").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
}).enableRLS()

export const weeklyRentCharges = pgTable(
  "weekly_rent_charges",
  {
    id: text("id").primaryKey(),
    taxYearId: text("tax_year_id")
      .notNull()
      .references(() => taxYears.id, { onDelete: "cascade" }),
    unitId: text("unit_id")
      .notNull()
      .references(() => rentalUnits.id, { onDelete: "cascade" }),
    tenancyId: text("tenancy_id").references(() => tenancies.id, {
      onDelete: "set null",
    }),
    weekNumber: integer("week_number").notNull(),
    weekCommencing: text("week_commencing").notNull(),
    expectedRentMinorGbp: integer("expected_rent_minor_gbp").notNull(),
    isVoid: boolean("is_void").notNull().default(false),
    legacyVoidCarryMinorGbp: integer("legacy_void_carry_minor_gbp"),
  },
  (table) => [
    uniqueIndex("weekly_charges_year_unit_week_idx").on(
      table.taxYearId,
      table.unitId,
      table.weekNumber
    ),
  ]
).enableRLS()

export const rentPayments = pgTable("rent_payments", {
  id: text("id").primaryKey(),
  taxYearId: text("tax_year_id")
    .notNull()
    .references(() => taxYears.id, { onDelete: "cascade" }),
  unitId: text("unit_id")
    .notNull()
    .references(() => rentalUnits.id, { onDelete: "cascade" }),
  tenancyId: text("tenancy_id").references(() => tenancies.id, {
    onDelete: "set null",
  }),
  weekCommencing: text("week_commencing").notNull(),
  paymentDate: text("payment_date").notNull(),
  amountMinorGbp: integer("amount_minor_gbp").notNull(),
  commissionMinorGbp: integer("commission_minor_gbp").notNull().default(0),
  netMinorGbp: integer("net_minor_gbp").notNull().default(0),
  paymentMethod: paymentMethodEnum("payment_method")
    .notNull()
    .default("bank_transfer"),
  payerType: paymentPayerTypeEnum("payer_type").notNull().default("tenant"),
  referenceNo: text("reference_no").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdBy: text("created_by").notNull().default("system"),
  updatedBy: text("updated_by"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at"),
}).enableRLS()

export const weeklyRentChargesRelations = relations(
  weeklyRentCharges,
  ({ one }) => ({
    taxYear: one(taxYears, {
      fields: [weeklyRentCharges.taxYearId],
      references: [taxYears.id],
    }),
    unit: one(rentalUnits, {
      fields: [weeklyRentCharges.unitId],
      references: [rentalUnits.id],
    }),
    tenancy: one(tenancies, {
      fields: [weeklyRentCharges.tenancyId],
      references: [tenancies.id],
    }),
  })
)

export const rentPaymentsRelations = relations(rentPayments, ({ one }) => ({
  taxYear: one(taxYears, {
    fields: [rentPayments.taxYearId],
    references: [taxYears.id],
  }),
  unit: one(rentalUnits, {
    fields: [rentPayments.unitId],
    references: [rentalUnits.id],
  }),
  tenancy: one(tenancies, {
    fields: [rentPayments.tenancyId],
    references: [tenancies.id],
  }),
}))
