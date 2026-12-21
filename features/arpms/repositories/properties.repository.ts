import { and, asc, eq, inArray, sql } from "drizzle-orm"

import type { DeleteBlockerCounts } from "@/features/arpms/services/delete-guard"
import type { Property, RentalUnit } from "@/features/arpms/types/domain"
import { getDb } from "@/lib/db/client"
import {
  complianceRecords,
  operationalEntries,
} from "@/lib/db/schemas/compliance"
import { properties, rentalUnits } from "@/lib/db/schemas/properties"
import { rentPayments } from "@/lib/db/schemas/rent-ledger"
import { tenancies } from "@/lib/db/schemas/tenancies"

function toIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : String(val)
}

function mapDbProperty(row: typeof properties.$inferSelect): Property {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    street: row.street,
    city: row.city,
    postcode: row.postcode,
    mortgageLender: row.mortgageLender,
    mortgageAmountMinorGbp: row.mortgageAmountMinorGbp,
    mortgageTerm: row.mortgageTerm,
    sortOrder: row.sortOrder,
    notes: row.notes,
    createdBy: row.createdBy,
    updatedBy: row.updatedBy ?? undefined,
    updatedAt: toIso(row.updatedAt),
  }
}

function mapDbUnit(row: typeof rentalUnits.$inferSelect): RentalUnit {
  return {
    id: row.id,
    propertyId: row.propertyId,
    unitLabel: row.unitLabel,
    displayName: row.displayName,
    unitType: row.unitType,
    floor: row.floor,
    weeklyRentMinorGbp: row.weeklyRentMinorGbp,
    sortOrder: row.sortOrder,
    notes: row.notes,
    createdBy: row.createdBy,
    updatedBy: row.updatedBy ?? undefined,
    updatedAt: toIso(row.updatedAt),
  }
}

export async function findAllProperties(): Promise<Property[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(properties)
    .orderBy(
      asc(properties.sortOrder),
      asc(properties.code),
      asc(properties.name)
    )
  return rows.map(mapDbProperty)
}

export async function findPropertyById(id: string): Promise<Property | null> {
  const db = getDb()
  const [row] = await db.select().from(properties).where(eq(properties.id, id))
  return row ? mapDbProperty(row) : null
}

export async function insertProperty(prop: Property): Promise<Property> {
  const db = getDb()
  const [inserted] = await db
    .insert(properties)
    .values({
      id: prop.id,
      code: prop.code,
      name: prop.name,
      street: prop.street,
      city: prop.city,
      postcode: prop.postcode,
      mortgageLender: prop.mortgageLender ?? "",
      mortgageAmountMinorGbp: prop.mortgageAmountMinorGbp ?? 0,
      mortgageTerm: prop.mortgageTerm ?? "",
      sortOrder: prop.sortOrder ?? 0,
      notes: prop.notes,
      createdBy: prop.createdBy ?? "system",
      updatedBy: prop.updatedBy ?? prop.createdBy ?? "system",
    })
    .returning()
  return mapDbProperty(inserted)
}

export async function updatePropertyFields(
  propertyId: string,
  patch: Partial<Omit<Property, "id">>
): Promise<Property | null> {
  const db = getDb()
  const updateData: Partial<typeof properties.$inferInsert> = {}
  if (patch.code !== undefined) updateData.code = patch.code
  if (patch.name !== undefined) updateData.name = patch.name
  if (patch.street !== undefined) updateData.street = patch.street
  if (patch.city !== undefined) updateData.city = patch.city
  if (patch.postcode !== undefined) updateData.postcode = patch.postcode
  if (patch.mortgageLender !== undefined) {
    updateData.mortgageLender = patch.mortgageLender
  }
  if (patch.mortgageAmountMinorGbp !== undefined) {
    updateData.mortgageAmountMinorGbp = patch.mortgageAmountMinorGbp
  }
  if (patch.mortgageTerm !== undefined) {
    updateData.mortgageTerm = patch.mortgageTerm
  }
  if (patch.sortOrder !== undefined) updateData.sortOrder = patch.sortOrder
  if (patch.notes !== undefined) updateData.notes = patch.notes
  if (patch.updatedBy !== undefined) updateData.updatedBy = patch.updatedBy
  if (Object.keys(updateData).length === 0) return null

  const [updated] = await db
    .update(properties)
    .set(updateData)
    .where(eq(properties.id, propertyId))
    .returning()
  return updated ? mapDbProperty(updated) : null
}

export async function deletePropertyById(propertyId: string): Promise<boolean> {
  const db = getDb()
  const deleted = await db
    .delete(properties)
    .where(eq(properties.id, propertyId))
    .returning({ id: properties.id })
  return deleted.length > 0
}

export async function findAllUnits(): Promise<RentalUnit[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(rentalUnits)
    .orderBy(asc(rentalUnits.sortOrder), asc(rentalUnits.displayName))
  return rows.map(mapDbUnit)
}

export async function findUnitById(id: string): Promise<RentalUnit | null> {
  const db = getDb()
  const [row] = await db
    .select()
    .from(rentalUnits)
    .where(eq(rentalUnits.id, id))
  return row ? mapDbUnit(row) : null
}

export async function insertUnit(unit: RentalUnit): Promise<RentalUnit> {
  const db = getDb()
  const [inserted] = await db
    .insert(rentalUnits)
    .values({
      id: unit.id,
      propertyId: unit.propertyId,
      unitLabel: unit.unitLabel,
      displayName: unit.displayName,
      unitType: unit.unitType,
      floor: unit.floor,
      weeklyRentMinorGbp: unit.weeklyRentMinorGbp,
      sortOrder: unit.sortOrder ?? 0,
      notes: unit.notes,
      createdBy: unit.createdBy ?? "system",
      updatedBy: unit.updatedBy ?? unit.createdBy ?? "system",
    })
    .returning()
  return mapDbUnit(inserted)
}

export async function updateUnitFields(
  unitId: string,
  patch: Partial<Omit<RentalUnit, "id">>
): Promise<RentalUnit | null> {
  const db = getDb()
  const updateData: Partial<typeof rentalUnits.$inferInsert> = {}
  if (patch.propertyId !== undefined) updateData.propertyId = patch.propertyId
  if (patch.unitLabel !== undefined) updateData.unitLabel = patch.unitLabel
  if (patch.displayName !== undefined)
    updateData.displayName = patch.displayName
  if (patch.unitType !== undefined) updateData.unitType = patch.unitType
  if (patch.floor !== undefined) updateData.floor = patch.floor
  if (patch.weeklyRentMinorGbp !== undefined) {
    updateData.weeklyRentMinorGbp = patch.weeklyRentMinorGbp
  }
  if (patch.sortOrder !== undefined) updateData.sortOrder = patch.sortOrder
  if (patch.notes !== undefined) updateData.notes = patch.notes
  if (patch.updatedBy !== undefined) updateData.updatedBy = patch.updatedBy
  if (Object.keys(updateData).length === 0) return null

  const [updated] = await db
    .update(rentalUnits)
    .set(updateData)
    .where(eq(rentalUnits.id, unitId))
    .returning()
  return updated ? mapDbUnit(updated) : null
}

export async function deleteUnitById(unitId: string): Promise<boolean> {
  const db = getDb()
  const deleted = await db
    .delete(rentalUnits)
    .where(eq(rentalUnits.id, unitId))
    .returning({ id: rentalUnits.id })
  return deleted.length > 0
}

export async function reorderPropertiesTx(
  orderedIds: string[],
  updatedBy: string
): Promise<void> {
  const db = getDb()
  await db.transaction(async (tx) => {
    for (const [idx, id] of orderedIds.entries()) {
      await tx
        .update(properties)
        .set({ sortOrder: idx + 1, updatedBy })
        .where(eq(properties.id, id))
    }
  })
}

export async function reorderUnitsInPropertyTx(
  propertyId: string,
  orderedUnitIds: string[],
  updatedBy: string
): Promise<void> {
  const db = getDb()
  await db.transaction(async (tx) => {
    for (const [idx, id] of orderedUnitIds.entries()) {
      await tx
        .update(rentalUnits)
        .set({ sortOrder: idx + 1, updatedBy })
        .where(
          and(eq(rentalUnits.id, id), eq(rentalUnits.propertyId, propertyId))
        )
    }
  })
}

export async function getPropertyDeleteBlockers(
  propertyId: string
): Promise<DeleteBlockerCounts> {
  const db = getDb()
  const unitRows = await db
    .select({ id: rentalUnits.id })
    .from(rentalUnits)
    .where(eq(rentalUnits.propertyId, propertyId))
  const unitIds = unitRows.map((u) => u.id)

  const [
    tenanciesCountRow,
    incomeCountRow,
    [{ cnt: expensesCount }],
    [{ cnt: complianceCount }],
  ] = await Promise.all([
    unitIds.length > 0
      ? db
          .select({ cnt: sql<number>`count(*)::int` })
          .from(tenancies)
          .where(inArray(tenancies.unitId, unitIds))
      : Promise.resolve([{ cnt: 0 }]),
    unitIds.length > 0
      ? db
          .select({ cnt: sql<number>`count(*)::int` })
          .from(rentPayments)
          .where(inArray(rentPayments.unitId, unitIds))
      : Promise.resolve([{ cnt: 0 }]),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(operationalEntries)
      .where(eq(operationalEntries.propertyId, propertyId)),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(complianceRecords)
      .where(eq(complianceRecords.propertyId, propertyId)),
  ])

  return {
    unitsCount: unitIds.length,
    tenanciesCount: tenanciesCountRow[0]?.cnt ?? 0,
    incomeCount: incomeCountRow[0]?.cnt ?? 0,
    expensesCount,
    complianceCount,
  }
}

export async function getUnitDeleteBlockers(
  unitId: string
): Promise<DeleteBlockerCounts> {
  const db = getDb()
  const [
    [{ cnt: tenanciesCount }],
    [{ cnt: incomeCount }],
    [{ cnt: expensesCount }],
    [{ cnt: complianceCount }],
  ] = await Promise.all([
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(tenancies)
      .where(eq(tenancies.unitId, unitId)),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(rentPayments)
      .where(eq(rentPayments.unitId, unitId)),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(operationalEntries)
      .where(eq(operationalEntries.unitId, unitId)),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(complianceRecords)
      .where(eq(complianceRecords.unitId, unitId)),
  ])

  return {
    tenanciesCount,
    incomeCount,
    expensesCount,
    complianceCount,
  }
}
