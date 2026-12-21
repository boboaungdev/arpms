import { relations } from "drizzle-orm"
import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import { unitTypeEnum } from "./enums"

export const properties = pgTable("properties", {
  id: text("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  street: text("street").notNull(),
  city: text("city").notNull(),
  postcode: text("postcode").notNull(),
  mortgageLender: text("mortgage_lender").notNull().default(""),
  mortgageAmountMinorGbp: integer("mortgage_amount_minor_gbp")
    .notNull()
    .default(0),
  mortgageTerm: text("mortgage_term").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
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

export const rentalUnits = pgTable("rental_units", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  unitLabel: text("unit_label").notNull(),
  displayName: text("display_name").notNull(),
  unitType: unitTypeEnum("unit_type").notNull().default("flat"),
  floor: text("floor").notNull().default("Ground"),
  weeklyRentMinorGbp: integer("weekly_rent_minor_gbp").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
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

export const propertiesRelations = relations(properties, ({ many }) => ({
  units: many(rentalUnits),
}))

export const rentalUnitsRelations = relations(rentalUnits, ({ one }) => ({
  property: one(properties, {
    fields: [rentalUnits.propertyId],
    references: [properties.id],
  }),
}))
