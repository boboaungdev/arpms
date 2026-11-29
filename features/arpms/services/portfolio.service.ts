import { getPortfolioDataset } from "@/features/arpms/repositories"
import type {
  CurrencyCode,
  FxRates,
  PortfolioOverviewModel,
  PropertyRollupView,
  PropertyTreeNode,
  ResolvedScopeContext,
  TaxYear,
} from "@/features/arpms/types"
import {
  buildComplianceViewsFromData,
  buildOperationalEntryViewsFromData,
} from "./compliance.service"
import { buildUnitSnapshotFromData, roundPct } from "./ledger-math.service"

export async function getPropertyTree(
  taxYearId?: string
): Promise<PropertyTreeNode[]> {
  const dataset = await getPortfolioDataset(taxYearId)
  const taxYear = dataset.activeTaxYear
  if (!taxYear) return []

  return dataset.properties.map((property) => {
    const propUnits = dataset.units.filter((u) => u.propertyId === property.id)
    return {
      property,
      units: propUnits.map((unit) => {
        const snap = buildUnitSnapshotFromData({
          unit,
          property,
          taxYear,
          tenancies: dataset.tenancies,
          weeklyCharges: dataset.weeklyCharges,
          rentPayments: dataset.rentPayments,
          complianceRecords: dataset.complianceRecords,
          operationalEntries: dataset.operationalEntries,
        })
        return {
          unit,
          occupancyStatus: snap.occupancyStatus,
          currentTenantDisplay: snap.currentTenantDisplay,
          activeArrearsMinorGbp: snap.activeArrearsMinorGbp,
        }
      }),
    }
  })
}

export async function buildPortfolioOverview(params: {
  taxYear: TaxYear
  scope: ResolvedScopeContext
  currency: CurrencyCode
  fxRates: FxRates
}): Promise<PortfolioOverviewModel> {
  const dataset = await getPortfolioDataset(params.taxYear.id)
  const propMap = new Map(dataset.properties.map((p) => [p.id, p]))
  const scopedSet = new Set(params.scope.unitIds)
  const scopedUnits = dataset.units.filter((u) => scopedSet.has(u.id))

  const unitSnapshots = scopedUnits.map((unit) =>
    buildUnitSnapshotFromData({
      unit,
      property: propMap.get(unit.propertyId)!,
      taxYear: params.taxYear,
      tenancies: dataset.tenancies,
      weeklyCharges: dataset.weeklyCharges,
      rentPayments: dataset.rentPayments,
      complianceRecords: dataset.complianceRecords,
      operationalEntries: dataset.operationalEntries,
    })
  )

  const propertyRollups: PropertyRollupView[] = dataset.properties
    .map((property) => {
      const units = unitSnapshots.filter((s) => s.property.id === property.id)
      if (units.length === 0) return null
      const occupiedCount = units.filter(
        (u) => u.occupancyStatus !== "vacant"
      ).length
      const vacantCount = units.length - occupiedCount
      const occupiedExpectedMinorGbp = units.reduce(
        (s, u) => s + u.occupiedExpectedMinorGbp,
        0
      )
      const voidExpectedMinorGbp = units.reduce(
        (s, u) => s + u.voidExpectedMinorGbp,
        0
      )
      const collectedMinorGbp = units.reduce(
        (s, u) => s + u.collectedMinorGbp,
        0
      )
      const totalScheduled = occupiedExpectedMinorGbp + voidExpectedMinorGbp
      return {
        property,
        units,
        unitCount: units.length,
        occupiedCount,
        vacantCount,
        occupiedExpectedMinorGbp,
        voidExpectedMinorGbp,
        collectedMinorGbp,
        collectionRatePct: roundPct(collectedMinorGbp, totalScheduled),
        activeArrearsMinorGbp: units.reduce(
          (s, u) => s + u.activeArrearsMinorGbp,
          0
        ),
        voidLossMinorGbp: units.reduce((s, u) => s + u.voidLossMinorGbp, 0),
      }
    })
    .filter((x): x is PropertyRollupView => x !== null)

  const occupiedUnitCount = unitSnapshots.filter(
    (u) => u.occupancyStatus !== "vacant"
  ).length
  const noticeUnitCount = unitSnapshots.filter(
    (u) => u.occupancyStatus === "notice_given"
  ).length
  const vacantUnitCount = unitSnapshots.length - occupiedUnitCount
  const occupiedExpectedMinorGbp = unitSnapshots.reduce(
    (s, u) => s + u.occupiedExpectedMinorGbp,
    0
  )
  const voidExpectedMinorGbp = unitSnapshots.reduce(
    (s, u) => s + u.voidExpectedMinorGbp,
    0
  )
  const totalScheduledMinorGbp =
    occupiedExpectedMinorGbp + voidExpectedMinorGbp
  const collectedMinorGbp = unitSnapshots.reduce(
    (s, u) => s + u.collectedMinorGbp,
    0
  )

  const operationalEntries = buildOperationalEntryViewsFromData({
    properties: dataset.properties,
    units: dataset.units,
    operationalEntries: dataset.operationalEntries,
    allowedUnitIds: params.scope.unitIds,
  })
  const expensesMinorGbp = operationalEntries
    .filter((o) => o.entry.kind === "expense")
    .reduce((s, o) => s + o.entry.amountMinorGbp, 0)
  const heldClaimsMinorGbp = operationalEntries
    .filter((o) => o.entry.kind === "claim")
    .reduce((s, o) => s + o.entry.amountMinorGbp, 0)

  const maxWeeksGenerated = Math.max(
    0,
    ...unitSnapshots.map((u) => u.weeksGenerated)
  )
  const unitsBehindWeek52 = unitSnapshots.filter(
    (u) => u.weeksGenerated < 52
  ).length

  const arrearsWatchlist = [...unitSnapshots]
    .filter((u) => u.activeArrearsMinorGbp > 0)
    .sort((a, b) => b.activeArrearsMinorGbp - a.activeArrearsMinorGbp)

  const complianceAlerts = buildComplianceViewsFromData({
    taxYear: params.taxYear,
    properties: dataset.properties,
    units: dataset.units,
    complianceRecords: dataset.complianceRecords,
    allowedUnitIds: params.scope.unitIds,
  }).filter((c) => c.status !== "valid")

  const unitMap = new Map(dataset.units.map((u) => [u.id, u]))
  const tenancyMap = new Map(dataset.tenancies.map((t) => [t.id, t]))

  const recentPayments = dataset.rentPayments
    .filter((p) => scopedSet.has(p.unitId))
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
    .slice(0, 12)
    .map((payment) => {
      const unit = unitMap.get(payment.unitId)!
      const property = propMap.get(unit.propertyId)!
      const tenancy = payment.tenancyId
        ? tenancyMap.get(payment.tenancyId)
        : undefined
      return {
        payment,
        unit,
        property,
        tenantDisplay: tenancy?.displayName ?? "Unknown / Direct",
      }
    })

  return {
    taxYear: params.taxYear,
    taxYears: dataset.taxYears,
    scope: params.scope,
    currency: params.currency,
    fxRates: params.fxRates,
    automationRule: dataset.automationRule,
    storageMode: dataset.storageMode,
    propertyRollups,
    unitSnapshots,
    totals: {
      unitCount: unitSnapshots.length,
      occupiedUnitCount,
      vacantUnitCount,
      noticeUnitCount,
      occupancyRatePct: roundPct(occupiedUnitCount, unitSnapshots.length),
      occupiedExpectedMinorGbp,
      voidExpectedMinorGbp,
      totalScheduledMinorGbp,
      collectedMinorGbp,
      collectionRatePct: roundPct(collectedMinorGbp, totalScheduledMinorGbp),
      activeArrearsMinorGbp: unitSnapshots.reduce(
        (s, u) => s + u.activeArrearsMinorGbp,
        0
      ),
      activeCreditMinorGbp: unitSnapshots.reduce(
        (s, u) => s + u.activeCreditMinorGbp,
        0
      ),
      voidLossMinorGbp: unitSnapshots.reduce(
        (s, u) => s + u.voidLossMinorGbp,
        0
      ),
      expensesMinorGbp,
      heldClaimsMinorGbp,
      maxWeeksGenerated,
      unitsBehindWeek52,
    },
    arrearsWatchlist,
    complianceAlerts,
    recentPayments,
    recentNotes: operationalEntries.slice(0, 8),
  }
}
