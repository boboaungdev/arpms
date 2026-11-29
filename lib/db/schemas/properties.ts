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
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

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
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const propertiesRelations = relations(properties, ({ many }) => ({
  units: many(rentalUnits),
}))

export const rentalUnitsRelations = relations(rentalUnits, ({ one }) => ({
  property: one(properties, {
    fields: [rentalUnits.propertyId],
    references: [properties.id],
  }),
}))
