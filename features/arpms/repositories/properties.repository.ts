import { eq } from "drizzle-orm"

import { getDb } from "@/lib/db"
import { properties, rentalUnits } from "@/lib/db/schemas"
import { getMockDb, mutateMockDb } from "@/lib/mock-db/store"
import type { Property, RentalUnit } from "@/features/arpms/types"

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
  if (!db) return [...getMockDb().properties]
  const rows = await db.select().from(properties)
  return rows.map(mapDbProperty)
}

export async function findPropertyById(id: string): Promise<Property | null> {
  const db = getDb()
  if (!db) return getMockDb().properties.find((p) => p.id === id) ?? null
  const [row] = await db.select().from(properties).where(eq(properties.id, id))
  return row ? mapDbProperty(row) : null
}

export async function insertProperty(prop: Property): Promise<Property> {
  const db = getDb()
  if (!db) {
    mutateMockDb((mock) => {
      mock.properties.push(prop)
    })
    return prop
  }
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
  if (!db) return [...getMockDb().units]
  const rows = await db.select().from(rentalUnits)
  return rows.map(mapDbUnit)
}

export async function findUnitById(id: string): Promise<RentalUnit | null> {
  const db = getDb()
  if (!db) return getMockDb().units.find((u) => u.id === id) ?? null
  const [row] = await db
    .select()
    .from(rentalUnits)
    .where(eq(rentalUnits.id, id))
  return row ? mapDbUnit(row) : null
}

export async function insertUnit(unit: RentalUnit): Promise<RentalUnit> {
  const db = getDb()
  if (!db) {
    mutateMockDb((mock) => {
      mock.units.push(unit)
    })
    return unit
  }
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
  if (!db) {
    mutateMockDb((mock) => {
      const unit = mock.units.find((u) => u.id === unitId)
      if (!unit) return
      if (patch.weeklyRentMinorGbp !== undefined) {
        unit.weeklyRentMinorGbp = patch.weeklyRentMinorGbp
      }
      if (patch.notes !== undefined) {
        unit.notes = patch.notes
      }
    })
    return
  }

  const updateData: Partial<typeof rentalUnits.$inferInsert> = {}
  if (patch.weeklyRentMinorGbp !== undefined) {
    updateData.weeklyRentMinorGbp = patch.weeklyRentMinorGbp
  }
  if (patch.notes !== undefined) {
    updateData.notes = patch.notes
  }
  if (Object.keys(updateData).length > 0) {
    await db
      .update(rentalUnits)
      .set(updateData)
      .where(eq(rentalUnits.id, unitId))
  }
}
