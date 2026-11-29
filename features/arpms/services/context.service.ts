import {
  findAllProperties,
  findAllTaxYears,
  findAllUnits,
} from "@/features/arpms/repositories"
import type {
  CurrencyCode,
  FxRates,
  Property,
  RentalUnit,
  ResolvedScopeContext,
  TaxYear,
} from "@/features/arpms/types"
import { getCurrencyContext } from "@/features/currency/repositories/currency.repository"
import { getUkTaxYearMonths } from "@/lib/format/date"

export interface ArpmsSearchParams {
  fy?: string | string[]
  scope?: string | string[]
  month?: string | string[]
  currency?: string | string[]
  q?: string | string[]
  tab?: string | string[]
  template?: string | string[]
  unit?: string | string[]
  preparedBy?: string | string[]
  approvedBy?: string | string[]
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
    const flatIds = units
      .filter((u) => u.unitType === "flat")
      .map((u) => u.id)
    return {
      scopeKey: "type:flat",
      scopeType: "unit_type",
      scopeLabel: "Residential Flats Only",
      scopeSubtitle: `${flatIds.length} residential flats across portfolio`,
      unitIds: flatIds,
    }
  }

  if (rawScope === "type:shop") {
    const shopIds = units
      .filter((u) => u.unitType === "shop")
      .map((u) => u.id)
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
  scope: ResolvedScopeContext
  currency: CurrencyCode
  fxRates: FxRates
}> {
  const [taxYears, properties, units, currencyCtx] = await Promise.all([
    findAllTaxYears(),
    findAllProperties(),
    findAllUnits(),
    getCurrencyContext(pickParam(rawSearchParams.currency)),
  ])

  const rawFy = pickParam(rawSearchParams.fy)
  const taxYear =
    (rawFy ? taxYears.find((y) => y.id === rawFy) : undefined) ?? taxYears[0]
  const month = resolveMonthForTaxYear(
    pickParam(rawSearchParams.month),
    taxYear
  )
  const scope = resolveScopeContextFromLists(
    properties,
    units,
    options?.forcedScopeKey ?? pickParam(rawSearchParams.scope)
  )

  return {
    taxYear,
    taxYears,
    month,
    scope,
    currency: currencyCtx.activeCurrency,
    fxRates: currencyCtx.fxRates,
  }
}
