import { recordAuditLog } from "@/features/audit/services/audit.service"
import {
  findAllProperties,
  findAllUnits,
  insertProperty,
  insertUnit,
  updateUnitFields,
} from "@/features/arpms/repositories/properties.repository"
import { findAllTaxYears } from "@/features/arpms/repositories/rent-ledger.repository"
import { insertTenancy } from "@/features/arpms/repositories/tenancies.repository"
import type { ParsedDirectoryRow } from "@/features/arpms/types/actions"
import type { Property, RentalUnit } from "@/features/arpms/types/domain"
import type { AuthUserDto } from "@/features/auth/types/auth.types"
import { getReferenceTodayIso } from "@/lib/format/date"
import { createId } from "@/lib/utils"

export async function importParsedDirectoryRows(
  rows: ParsedDirectoryRow[],
  taxYearId: string,
  actor: AuthUserDto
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
        createdBy: actor.username,
        updatedBy: actor.username,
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
        unitType: row.unitLabel.toLowerCase().includes("shop")
          ? "shop"
          : "flat",
        floor: "Standard",
        weeklyRentMinorGbp: row.weeklyRentMinorGbp,
        notes: row.notes,
        createdBy: actor.username,
        updatedBy: actor.username,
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
          createdBy: actor.username,
          updatedBy: actor.username,
        })
      }
    } else {
      await updateUnitFields(unit.id, {
        weeklyRentMinorGbp: row.weeklyRentMinorGbp,
        notes: row.notes || undefined,
        updatedBy: actor.username,
      })
      updatedUnits += 1
    }
  }

  await recordAuditLog({
    actor,
    action: "csv_import",
    entityType: "property",
    entityId: taxYearId,
    entityLabel: `${rows.length} CSV rows`,
    summary: `Imported CSV directory (${createdProperties} new properties, ${createdUnits} new units, ${updatedUnits} updated)`,
    metadata: { createdProperties, createdUnits, updatedUnits },
  })

  return { createdProperties, createdUnits, updatedUnits }
}
