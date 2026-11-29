import { asc, eq } from "drizzle-orm"

import type { Property, RentalUnit } from "@/features/arpms/types"
import { getDb } from "@/lib/db"
import { properties, rentalUnits } from "@/lib/db/schemas"

function mapDbProperty(row: typeof properties.$inferSelect): Property {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    street: row.street,
    city: row.city,
    postcode: row.postcode,
    notes: row.notes,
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
    notes: row.notes,
  }
}

export async function findAllProperties(): Promise<Property[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(properties)
    .orderBy(asc(properties.code), asc(properties.name))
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
      notes: prop.notes,
    })
    .returning()
  return mapDbProperty(inserted)
}

export async function findAllUnits(): Promise<RentalUnit[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(rentalUnits)
    .orderBy(asc(rentalUnits.displayName))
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
      notes: unit.notes,
    })
    .returning()
  return mapDbUnit(inserted)
}

export async function updateUnitFields(
  unitId: string,
  patch: { weeklyRentMinorGbp?: number; notes?: string }
): Promise<void> {
  const db = getDb()
  const updateData: Partial<typeof rentalUnits.$inferInsert> = {}
  if (patch.weeklyRentMinorGbp !== undefined) {
    updateData.weeklyRentMinorGbp = patch.weeklyRentMinorGbp
  }
  if (patch.notes !== undefined) {
    updateData.notes = patch.notes
  }
  if (Object.keys(updateData).length === 0) return

  await db
    .update(rentalUnits)
    .set(updateData)
    .where(eq(rentalUnits.id, unitId))
}
