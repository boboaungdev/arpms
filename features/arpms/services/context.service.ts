import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import type {
  Property,
  RentalUnit,
  TaxYear,
} from "@/features/arpms/types/domain"
import type { ResolvedScopeContext } from "@/features/arpms/types/portfolio"
import {
  getUkTaxYearMonths,
  pickActiveTaxYear,
  resolvePeriodRange,
  type ResolvedPeriodRange,
} from "@/lib/format/date"

export interface ArpmsSearchParams {
  fy?: string | string[]
  scope?: string | string[]
  mode?: string | string[]
  month?: string | string[]
  week?: string | string[]
  year?: string | string[]
  from?: string | string[]
  to?: string | string[]
  kind?: string | string[]
  cat?: string | string[]
  by?: string | string[]
  q?: string | string[]
  tab?: string | string[]
  template?: string | string[]
  unit?: string | string[]
  inc?: string | string[]
  exp?: string | string[]
  tax?: string | string[]
  cats?: string | string[]
  props?: string | string[]
  items?: string | string[]
  notes?: string | string[]
  meta?: string | string[]
  orient?: string | string[]
  preparedBy?: string | string[]
  approvedBy?: string | string[]
  new?: string | string[]
  edit?: string | string[]
  add?: string | string[]
  editProperty?: string | string[]
  editUnit?: string | string[]
  editTenant?: string | string[]
  propertyId?: string | string[]
  unitId?: string | string[]
}

export function pickParam(value?: string | string[]): string | undefined {
  if (Array.isArray(value)) return value[0]
  return value
}

export function resolveMonthForTaxYear(
  rawMonth: string | undefined,
  taxYear: TaxYear
): string {
  const months = getUkTaxYearMonths(taxYear.startDate)
  if (rawMonth && months.some((m) => m.yearMonth === rawMonth)) {
    return rawMonth
  }
  return months[8]?.yearMonth ?? months[0].yearMonth
}

export function resolveScopeContextFromLists(
  properties: Property[],
  units: RentalUnit[],
  rawScope?: string
): ResolvedScopeContext {
  const allUnitIds = units.map((u) => u.id)

  if (!rawScope || rawScope === "all") {
    return {
      scopeKey: "all",
      scopeType: "all",
      scopeLabel: "All Rental Properties (Portfolio)",
      scopeSubtitle: `${units.length} units across ${properties.length} properties`,
      unitIds: allUnitIds,
    }
  }

  if (rawScope === "type:flat") {
    const flatIds = units.filter((u) => u.unitType === "flat").map((u) => u.id)
    return {
      scopeKey: "type:flat",
      scopeType: "unit_type",
      scopeLabel: "Residential Flats Only",
      scopeSubtitle: `${flatIds.length} residential flats across portfolio`,
      unitIds: flatIds,
    }
  }

  if (rawScope === "type:shop") {
    const shopIds = units.filter((u) => u.unitType === "shop").map((u) => u.id)
    return {
      scopeKey: "type:shop",
      scopeType: "unit_type",
      scopeLabel: "Commercial Shops Only",
      scopeSubtitle: `${shopIds.length} commercial shop units`,
      unitIds: shopIds,
    }
  }

  if (rawScope.startsWith("property:")) {
    const propId = rawScope.slice("property:".length)
    const property = properties.find((p) => p.id === propId)
    if (property) {
      const unitIds = units
        .filter((u) => u.propertyId === propId)
        .map((u) => u.id)
      return {
        scopeKey: rawScope,
        scopeType: "property",
        scopeLabel: property.name,
        scopeSubtitle: `${property.code} · ${property.city} ${property.postcode} · ${unitIds.length} unit(s)`,
        unitIds,
      }
    }
  }

  if (rawScope.startsWith("unit:")) {
    const unitId = rawScope.slice("unit:".length)
    const unit = units.find((u) => u.id === unitId)
    if (unit) {
      const property = properties.find((p) => p.id === unit.propertyId)
      return {
        scopeKey: rawScope,
        scopeType: "unit",
        scopeLabel: unit.displayName,
        scopeSubtitle: `${property?.name ?? ""} · ${
          unit.unitType === "shop" ? "Commercial Shop" : "Residential Flat"
        }`,
        unitIds: [unit.id],
      }
    }
  }

  return {
    scopeKey: "all",
    scopeType: "all",
    scopeLabel: "All Rental Properties (Portfolio)",
    scopeSubtitle: `${units.length} units across ${properties.length} properties`,
    unitIds: allUnitIds,
  }
}

export async function resolveArpmsContext(
  rawSearchParams: ArpmsSearchParams,
  options?: { forcedScopeKey?: string }
): Promise<{
  taxYear: TaxYear
  taxYears: TaxYear[]
  month: string
  period: ResolvedPeriodRange
  scope: ResolvedScopeContext
}> {
  const rawFy = pickParam(rawSearchParams.fy)
  const rawMonth = pickParam(rawSearchParams.month)
  const rawWeek = pickParam(rawSearchParams.week)
  const rawFrom = pickParam(rawSearchParams.from)
  const { taxYears, properties, units } = await getPortfolioDataset(rawFy)

  const refDateForFy =
    rawMonth && /^\d{4}-\d{2}$/.test(rawMonth)
      ? `${rawMonth}-15`
      : rawWeek || rawFrom || undefined

  const taxYear =
    (rawFy ? taxYears.find((y) => y.id === rawFy) : undefined) ??
    pickActiveTaxYear(taxYears, refDateForFy) ??
    taxYears[0]

  const rawYear = pickParam(rawSearchParams.year)
  const matchedYearFy = rawYear
    ? taxYears.find((y) => y.id === rawYear)
    : undefined

  const period = resolvePeriodRange({
    mode: pickParam(rawSearchParams.mode),
    month: rawMonth,
    week: rawWeek,
    year: rawYear,
    from: rawFrom,
    to: pickParam(rawSearchParams.to),
    fallbackTaxYear: matchedYearFy ?? taxYear,
  })

  const month = period.yearMonth
  const scope = resolveScopeContextFromLists(
    properties,
    units,
    options?.forcedScopeKey ?? pickParam(rawSearchParams.scope)
  )

  return {
    taxYear,
    taxYears,
    month,
    period,
    scope,
  }
}
