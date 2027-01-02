import { APP_CONSTANTS } from "@/constants/app"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { CATEGORY_LABELS } from "@/features/arpms/types/categories"
import type {
  OperationalCategory,
  OperationalEntryKind,
  Property,
  RentalUnit,
  TaxYear,
} from "@/features/arpms/types/domain"
import type {
  BusinessLedgerRow,
  BusinessPnlSummary,
  PnlCategorySummary,
  PnlMonthSeriesPoint,
  PropertyPnlRow,
  ResolvedScopeContext,
} from "@/features/arpms/types/portfolio"
import {
  formatMonthYear,
  getUkTaxYearMonths,
  listYearMonthsInRange,
  type ResolvedPeriodRange,
} from "@/lib/format/date"
import { buildUnitSnapshotFromData, roundPct } from "./ledger-math.service"

export function buildAllBusinessLedgerRows(params: {
  properties: Property[]
  units: RentalUnit[]
  tenancies: Array<{ id: string; displayName: string }>
  rentPayments: Array<{
    id: string
    unitId: string
    tenancyId: string | null
    paymentDate: string
    amountMinorGbp: number
    commissionMinorGbp?: number
    netMinorGbp?: number
    paymentMethod: BusinessLedgerRow["paymentMethod"]
    payerType?: BusinessLedgerRow["payerType"]
    referenceNo: string
    notes: string
    createdBy?: string
    updatedBy?: string
    createdAt: string
    updatedAt?: string
  }>
  operationalEntries: Array<{
    id: string
    propertyId?: string
    unitId?: string
    entryDate: string
    kind: OperationalEntryKind
    category: OperationalCategory
    title: string
    amountMinorGbp: number
    paymentMethod: BusinessLedgerRow["paymentMethod"]
    referenceNo?: string
    holderOrVendor?: string
    notes: string
    createdBy?: string
    updatedBy?: string
    createdAt: string
    updatedAt?: string
  }>
  allowedUnitIds?: string[]
}): BusinessLedgerRow[] {
  const unitSet = params.allowedUnitIds ? new Set(params.allowedUnitIds) : null
  const allowedPropIds = unitSet
    ? new Set(
        params.units.filter((u) => unitSet.has(u.id)).map((u) => u.propertyId)
      )
    : null

  const propMap = new Map(params.properties.map((p) => [p.id, p]))
  const unitMap = new Map(params.units.map((u) => [u.id, u]))
  const tenancyMap = new Map(params.tenancies.map((t) => [t.id, t]))

  const rows: BusinessLedgerRow[] = []

  for (const pay of params.rentPayments) {
    if (unitSet && !unitSet.has(pay.unitId)) continue
    const unit = unitMap.get(pay.unitId)
    if (!unit) continue
    const prop = propMap.get(unit.propertyId)
    if (!prop) continue
    const tenantName = pay.tenancyId
      ? tenancyMap.get(pay.tenancyId)?.displayName
      : undefined

    rows.push({
      id: pay.id,
      sourceTable: "rent_payment",
      entryDate: pay.paymentDate,
      kind: "income",
      category: "rent",
      title: `Rent — ${unit.displayName}`,
      propertyId: prop.id,
      propertyName: prop.name,
      unitId: unit.id,
      unitLabel: unit.unitLabel,
      paymentMethod: pay.paymentMethod,
      payerType: pay.payerType,
      referenceNo: pay.referenceNo,
      party: tenantName ?? "Tenant",
      notes: pay.notes,
      amountMinorGbp: pay.amountMinorGbp,
      commissionMinorGbp: pay.commissionMinorGbp ?? 0,
      netMinorGbp:
        pay.netMinorGbp ??
        Math.max(0, pay.amountMinorGbp - (pay.commissionMinorGbp ?? 0)),
      createdBy: pay.createdBy ?? "system",
      updatedBy: pay.updatedBy,
      createdAt: pay.createdAt,
      updatedAt: pay.updatedAt,
    })
  }

  for (const entry of params.operationalEntries) {
    if (entry.unitId && unitSet && !unitSet.has(entry.unitId)) continue
    if (
      !entry.unitId &&
      allowedPropIds &&
      (!entry.propertyId || !allowedPropIds.has(entry.propertyId))
    ) {
      continue
    }
    const prop = entry.propertyId ? propMap.get(entry.propertyId) : undefined
    if (entry.propertyId && !prop) continue
    const unit = entry.unitId ? unitMap.get(entry.unitId) : undefined

    rows.push({
      id: entry.id,
      sourceTable: "operational_entry",
      entryDate: entry.entryDate,
      kind: entry.kind,
      category: entry.category,
      title: entry.title,
      propertyId: prop?.id ?? "",
      propertyName: prop?.name ?? APP_CONSTANTS.NON_PROPERTY_LABEL,
      unitId: unit?.id,
      unitLabel: unit?.unitLabel ?? (prop ? undefined : "Misc / Business"),
      paymentMethod: entry.paymentMethod,
      referenceNo: entry.referenceNo ?? "",
      party: entry.holderOrVendor ?? "",
      notes: entry.notes,
      amountMinorGbp: entry.amountMinorGbp,
      createdBy: entry.createdBy ?? "system",
      updatedBy: entry.updatedBy,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    })
  }

  return rows.sort((a, b) => {
    const byDate = b.entryDate.localeCompare(a.entryDate)
    if (byDate !== 0) return byDate
    return b.createdAt.localeCompare(a.createdAt)
  })
}

export async function buildBusinessPnlSummary(params: {
  taxYear: TaxYear
  period: ResolvedPeriodRange
  scope: ResolvedScopeContext
}): Promise<BusinessPnlSummary> {
  const dataset = await getPortfolioDataset(params.taxYear.id)
  const { period, scope, taxYear } = params

  const scopedRowsAllDates = buildAllBusinessLedgerRows({
    properties: dataset.properties,
    units: dataset.units,
    tenancies: dataset.tenancies,
    rentPayments: dataset.allRentPayments,
    operationalEntries: dataset.operationalEntries,
    allowedUnitIds: scope.unitIds,
  })

  const transactions =
    period.mode === "all"
      ? scopedRowsAllDates
      : scopedRowsAllDates.filter(
          (row) =>
            row.entryDate >= period.startDate && row.entryDate <= period.endDate
        )

  let rentIncomeMinorGbp = 0
  let otherIncomeMinorGbp = 0
  let expenseMinorGbp = 0
  let loggedTaxMinorGbp = 0
  let claimsMinorGbp = 0
  let notesCount = 0

  const catTotals = new Map<
    string,
    {
      category: OperationalCategory
      kind: "income" | "expense" | "tax"
      total: number
      count: number
    }
  >()

  for (const row of transactions) {
    if (row.kind === "income") {
      if (row.category === "rent") {
        rentIncomeMinorGbp += row.amountMinorGbp
      } else {
        otherIncomeMinorGbp += row.amountMinorGbp
      }
    } else if (row.kind === "expense") {
      expenseMinorGbp += row.amountMinorGbp
    } else if (row.kind === "tax") {
      loggedTaxMinorGbp += row.amountMinorGbp
    } else if (row.kind === "claim") {
      claimsMinorGbp += row.amountMinorGbp
    } else if (row.kind === "note") {
      notesCount += 1
    }

    if (row.kind === "income" || row.kind === "expense" || row.kind === "tax") {
      const key = `${row.kind}:${row.category}`
      const cur = catTotals.get(key) ?? {
        category: row.category,
        kind: row.kind,
        total: 0,
        count: 0,
      }
      cur.total += row.amountMinorGbp
      cur.count += 1
      catTotals.set(key, cur)
    }
  }

  const grossIncomeMinorGbp = rentIncomeMinorGbp + otherIncomeMinorGbp
  const netBeforeTaxMinorGbp = grossIncomeMinorGbp - expenseMinorGbp
  const taxRateBps = dataset.automationRule.taxRateBps ?? 0
  const estimatedTaxMinorGbp =
    taxRateBps > 0 && netBeforeTaxMinorGbp > 0
      ? Math.round((netBeforeTaxMinorGbp * taxRateBps) / 10000)
      : 0
  const effectiveTaxMinorGbp =
    loggedTaxMinorGbp > 0 ? loggedTaxMinorGbp : estimatedTaxMinorGbp
  const netProfitMinorGbp =
    grossIncomeMinorGbp - expenseMinorGbp - effectiveTaxMinorGbp

  const categoryBreakdown: PnlCategorySummary[] = Array.from(catTotals.values())
    .map((c) => ({
      category: c.category,
      label: CATEGORY_LABELS[c.category] ?? c.category,
      kind: c.kind,
      totalMinorGbp: c.total,
      count: c.count,
    }))
    .sort((a, b) => b.totalMinorGbp - a.totalMinorGbp)

  // Monthly P&L series for charts
  const allDatesSpan =
    period.mode === "all" && scopedRowsAllDates.length > 0
      ? {
          minDate: scopedRowsAllDates[scopedRowsAllDates.length - 1]!.entryDate,
          maxDate: scopedRowsAllDates[0]!.entryDate,
        }
      : null

  const seriesBuckets =
    period.mode === "yearly" || period.mode === "custom"
      ? listYearMonthsInRange(period.startDate, period.endDate, 12)
      : allDatesSpan &&
          allDatesSpan.minDate.slice(0, 7) !== allDatesSpan.maxDate.slice(0, 7)
        ? listYearMonthsInRange(allDatesSpan.minDate, allDatesSpan.maxDate, 12)
        : getUkTaxYearMonths(
            period.yearMonth
              ? `${Number(period.yearMonth.slice(5, 7)) >= 4 ? period.yearMonth.slice(0, 4) : Number(period.yearMonth.slice(0, 4)) - 1}-04-01`
              : taxYear.startDate
          ).map((m) => ({
            yearMonth: m.yearMonth,
            shortLabel: `${m.monthName.slice(0, 3)} ${String(m.year).slice(-2)}`,
            label: formatMonthYear(m.yearMonth),
          }))

  const monthlySeries: PnlMonthSeriesPoint[] = seriesBuckets.map((bucket) => {
    let inc = 0
    let exp = 0
    let tx = 0
    for (const row of scopedRowsAllDates) {
      if (!row.entryDate.startsWith(bucket.yearMonth)) continue
      if (row.kind === "income") inc += row.amountMinorGbp
      else if (row.kind === "expense") exp += row.amountMinorGbp
      else if (row.kind === "tax") tx += row.amountMinorGbp
    }
    return {
      yearMonth: bucket.yearMonth,
      label: bucket.label,
      shortLabel: bucket.shortLabel,
      incomeMinorGbp: inc,
      expenseMinorGbp: exp,
      taxMinorGbp: tx,
      netProfitMinorGbp: inc - exp - tx,
    }
  })

  // Property P&L Rollup across visible properties in scope
  const scopedUnitSet = new Set(scope.unitIds)
  const propMap = new Map(dataset.properties.map((p) => [p.id, p]))
  const propertyPnl: PropertyPnlRow[] = dataset.properties
    .map((property) => {
      const propUnits = dataset.units.filter(
        (u) => u.propertyId === property.id && scopedUnitSet.has(u.id)
      )
      if (propUnits.length === 0) return null

      let inc = 0
      let exp = 0
      let tx = 0
      for (const row of transactions) {
        if (row.propertyId !== property.id) continue
        if (row.kind === "income") inc += row.amountMinorGbp
        else if (row.kind === "expense") exp += row.amountMinorGbp
        else if (row.kind === "tax") tx += row.amountMinorGbp
      }

      const snaps = propUnits.map((unit) =>
        buildUnitSnapshotFromData({
          unit,
          property: propMap.get(unit.propertyId)!,
          taxYear,
          tenancies: dataset.tenancies,
          weeklyCharges: dataset.weeklyCharges,
          rentPayments: dataset.rentPayments,
          complianceRecords: dataset.complianceRecords,
          operationalEntries: dataset.operationalEntries,
        })
      )
      const occupiedCount = snaps.filter(
        (s) => s.occupancyStatus !== "vacant"
      ).length
      const activeArrearsMinorGbp = snaps.reduce(
        (s, r) => s + r.activeArrearsMinorGbp,
        0
      )

      const propTax =
        tx > 0
          ? tx
          : taxRateBps > 0 && inc - exp > 0
            ? Math.round(((inc - exp) * taxRateBps) / 10000)
            : 0
      const net = inc - exp - propTax

      return {
        property,
        unitCount: propUnits.length,
        occupiedCount,
        incomeMinorGbp: inc,
        expenseMinorGbp: exp,
        taxMinorGbp: propTax,
        netProfitMinorGbp: net,
        marginPct: inc > 0 ? roundPct(net, inc) : 0,
        activeArrearsMinorGbp,
      }
    })
    .filter((item): item is PropertyPnlRow => item !== null)

  return {
    period,
    taxRateBps,
    totals: {
      rentIncomeMinorGbp,
      otherIncomeMinorGbp,
      grossIncomeMinorGbp,
      expenseMinorGbp,
      loggedTaxMinorGbp,
      estimatedTaxMinorGbp,
      effectiveTaxMinorGbp,
      netBeforeTaxMinorGbp,
      netProfitMinorGbp,
      netMarginPct:
        grossIncomeMinorGbp > 0
          ? roundPct(netProfitMinorGbp, grossIncomeMinorGbp)
          : 0,
      notesCount,
      claimsMinorGbp,
    },
    monthlySeries,
    propertyPnl,
    categoryBreakdown,
    transactions,
  }
}
