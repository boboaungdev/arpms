import {
  findAllComplianceRecords,
  findAllOperationalEntries,
} from "@/features/arpms/repositories/compliance.repository"
import {
  findAllProperties,
  findAllUnits,
} from "@/features/arpms/repositories/properties.repository"
import type {
  ComplianceView,
  OperationalEntryView,
} from "@/features/arpms/types/compliance"
import type {
  ComplianceRecord,
  OperationalEntry,
  Property,
  RentalUnit,
  TaxYear,
} from "@/features/arpms/types/domain"
import { daysUntilDate, getReferenceTodayIso } from "@/lib/format/date"

function getComplianceReferenceIso(): string {
  return getReferenceTodayIso()
}

export function buildComplianceViewsFromData(params: {
  taxYear: TaxYear
  properties: Property[]
  units: RentalUnit[]
  complianceRecords: ComplianceRecord[]
  allowedUnitIds?: string[]
}): ComplianceView[] {
  const refIso = getComplianceReferenceIso()
  const unitSet = params.allowedUnitIds ? new Set(params.allowedUnitIds) : null
  const allowedPropIds = unitSet
    ? new Set(
        params.units.filter((u) => unitSet.has(u.id)).map((u) => u.propertyId)
      )
    : null
  const propMap = new Map(params.properties.map((p) => [p.id, p]))
  const unitMap = new Map(params.units.map((u) => [u.id, u]))

  return params.complianceRecords
    .filter((rec) => {
      if (rec.unitId && unitSet && !unitSet.has(rec.unitId)) return false
      if (allowedPropIds && !allowedPropIds.has(rec.propertyId)) return false
      return true
    })
    .map((record) => {
      const property = propMap.get(record.propertyId)!
      const unit = record.unitId ? unitMap.get(record.unitId) : undefined
      const daysRemaining = daysUntilDate(record.expiryDate, refIso)

      let status: ComplianceView["status"] = "valid"
      if (record.actionRequired) {
        status = "action_required"
      } else if (daysRemaining < 0) {
        status = "expired"
      } else if (daysRemaining <= 45) {
        status = "expiring_soon"
      }

      return {
        record,
        property,
        unit,
        status,
        daysRemaining,
      }
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
}

export function buildOperationalEntryViewsFromData(params: {
  properties: Property[]
  units: RentalUnit[]
  operationalEntries: OperationalEntry[]
  allowedUnitIds?: string[]
}): OperationalEntryView[] {
  const unitSet = params.allowedUnitIds ? new Set(params.allowedUnitIds) : null
  const allowedPropIds = unitSet
    ? new Set(
        params.units.filter((u) => unitSet.has(u.id)).map((u) => u.propertyId)
      )
    : null
  const propMap = new Map(params.properties.map((p) => [p.id, p]))
  const unitMap = new Map(params.units.map((u) => [u.id, u]))

  return params.operationalEntries
    .filter((entry) => {
      if (entry.unitId && unitSet && !unitSet.has(entry.unitId)) return false
      if (
        allowedPropIds &&
        (!entry.propertyId || !allowedPropIds.has(entry.propertyId))
      ) {
        return false
      }
      return true
    })
    .map((entry) => ({
      entry,
      property: entry.propertyId ? propMap.get(entry.propertyId) : undefined,
      unit: entry.unitId ? unitMap.get(entry.unitId) : undefined,
    }))
    .sort((a, b) => b.entry.entryDate.localeCompare(a.entry.entryDate))
}

export async function listComplianceViews(
  taxYear: TaxYear,
  allowedUnitIds?: string[]
): Promise<ComplianceView[]> {
  const [properties, units, complianceRecords] = await Promise.all([
    findAllProperties(),
    findAllUnits(),
    findAllComplianceRecords(),
  ])
  return buildComplianceViewsFromData({
    taxYear,
    properties,
    units,
    complianceRecords,
    allowedUnitIds,
  })
}

export async function listOperationalEntryViews(
  allowedUnitIds?: string[]
): Promise<OperationalEntryView[]> {
  const [properties, units, operationalEntries] = await Promise.all([
    findAllProperties(),
    findAllUnits(),
    findAllOperationalEntries(),
  ])
  return buildOperationalEntryViewsFromData({
    properties,
    units,
    operationalEntries,
    allowedUnitIds,
  })
}
