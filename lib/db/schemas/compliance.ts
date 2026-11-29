import { relations } from "drizzle-orm"
import { boolean, integer, pgTable, text } from "drizzle-orm/pg-core"

import {
  complianceCertTypeEnum,
  operationalCategoryEnum,
  operationalEntryKindEnum,
} from "./enums"
import { properties, rentalUnits } from "./properties"
import { tenancies } from "./tenancies"

export const complianceRecords = pgTable("compliance_records", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  unitId: text("unit_id").references(() => rentalUnits.id, {
    onDelete: "set null",
  }),
  certType: complianceCertTypeEnum("cert_type").notNull(),
  title: text("title").notNull(),
  providerName: text("provider_name").notNull(),
  referenceNumber: text("reference_number").notNull(),
  issueDate: text("issue_date").notNull(),
  expiryDate: text("expiry_date").notNull(),
  actionRequired: boolean("action_required").notNull().default(false),
  costMinorGbp: integer("cost_minor_gbp").notNull().default(0),
  notes: text("notes").notNull().default(""),
})

export const operationalEntries = pgTable("operational_entries", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  unitId: text("unit_id").references(() => rentalUnits.id, {
    onDelete: "set null",
  }),
  tenancyId: text("tenancy_id").references(() => tenancies.id, {
    onDelete: "set null",
  }),
  entryDate: text("entry_date").notNull(),
  kind: operationalEntryKindEnum("kind").notNull(),
  category: operationalCategoryEnum("category").notNull(),
  title: text("title").notNull(),
  amountMinorGbp: integer("amount_minor_gbp").notNull().default(0),
  referenceNo: text("reference_no"),
  holderOrVendor: text("holder_or_vendor"),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
})

export const complianceRecordsRelations = relations(
  complianceRecords,
  ({ one }) => ({
    property: one(properties, {
      fields: [complianceRecords.propertyId],
      references: [properties.id],
    }),
    unit: one(rentalUnits, {
      fields: [complianceRecords.unitId],
      references: [rentalUnits.id],
    }),
  })
)

export const operationalEntriesRelations = relations(
  operationalEntries,
  ({ one }) => ({
    property: one(properties, {
      fields: [operationalEntries.propertyId],
      references: [properties.id],
    }),
    unit: one(rentalUnits, {
      fields: [operationalEntries.unitId],
      references: [rentalUnits.id],
    }),
    tenancy: one(tenancies, {
      fields: [operationalEntries.tenancyId],
      references: [tenancies.id],
    }),
  })
)
