import {
  findAllProperties,
  findAllTaxYears,
  findAllUnits,
  insertProperty,
  insertTenancy,
  insertUnit,
  updateUnitFields,
} from "@/features/arpms/repositories"
import type {
  ParsedDirectoryRow,
  Property,
  RentalUnit,
} from "@/features/arpms/types"
import { getReferenceTodayIso } from "@/lib/format/date"
import { createId } from "@/lib/utils"

export async function importParsedDirectoryRows(
  rows: ParsedDirectoryRow[],
  taxYearId: string
): Promise<{
  createdProperties: number
  createdUnits: number
  updatedUnits: number
}> {
  const [existingProps, existingUnits, taxYears] = await Promise.all([
    findAllProperties(),
    findAllUnits(),
    findAllTaxYears(),
  ])

  const propList = [...existingProps]
  const unitList = [...existingUnits]
  const taxYear = taxYears.find((y) => y.id === taxYearId)

  let createdProperties = 0
  let createdUnits = 0
  let updatedUnits = 0

  for (const row of rows) {
    let property: Property | undefined = propList.find(
      (p) =>
        p.name.toLowerCase().startsWith(row.propertyName.toLowerCase()) ||
        row.propertyName
          .toLowerCase()
          .startsWith(p.name.toLowerCase().replace(/ (rd|st|cres)$/i, ""))
    )

    if (!property) {
      property = await insertProperty({
        id: createId("prop"),
        code: `PROP-${String(propList.length + 1).padStart(2, "0")}`,
        name: row.propertyName,
        street: row.propertyName,
        city: "UK Portfolio",
        postcode: "TBD",
        notes: "Imported via CSV",
      })
      propList.push(property)
      createdProperties += 1
    }

    let unit: RentalUnit | undefined = unitList.find(
      (u) =>
        u.displayName.toLowerCase() === row.addressUnit.toLowerCase() ||
        (u.propertyId === property!.id &&
          u.unitLabel.toLowerCase() === row.unitLabel.toLowerCase())
    )

    if (!unit) {
      unit = await insertUnit({
        id: createId("unit"),
        propertyId: property.id,
        unitLabel: row.unitLabel,
        displayName: row.addressUnit,
        unitType: row.unitLabel.toLowerCase().includes("shop") ? "shop" : "flat",
        floor: "Standard",
        weeklyRentMinorGbp: row.weeklyRentMinorGbp,
        notes: row.notes,
      })
      unitList.push(unit)
      createdUnits += 1

      if (!row.isVacant) {
        await insertTenancy({
          id: createId("ten"),
          unitId: unit.id,
          tenantNames: row.tenantName.split("&").map((s) => s.trim()),
          displayName: row.tenantName,
          status: "active",
          startDate: taxYear?.startDate ?? getReferenceTodayIso(),
          weeklyRentMinorGbp: row.weeklyRentMinorGbp,
          billingCadence: "weekly",
          openingBalanceMinorGbp: 0,
          depositMinorGbp: 0,
          depositHolder: "None recorded",
          paymentSource: "tenant",
          notes: row.notes,
        })
      }
    } else {
      await updateUnitFields(unit.id, {
        weeklyRentMinorGbp: row.weeklyRentMinorGbp,
        notes: row.notes || undefined,
      })
      updatedUnits += 1
    }
  }

  return { createdProperties, createdUnits, updatedUnits }
}
