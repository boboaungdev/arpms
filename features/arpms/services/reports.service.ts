import { getPortfolioDataset } from "@/features/arpms/repositories"
import type {
  MonthlyReportModel,
  MonthlyReportRow,
  TaxYear,
  YearEndSummaryGroup,
  YearEndSummaryModel,
} from "@/features/arpms/types"
import { formatMonthYear } from "@/lib/format/date"
import {
  buildUnitSnapshotFromData,
  getActiveTenancyForUnit,
  roundPct,
} from "./ledger-math.service"

export async function buildMonthlyReport(
  taxYear: TaxYear,
  yearMonth: string,
  allowedUnitIds?: string[]
): Promise<MonthlyReportModel> {
  const dataset = await getPortfolioDataset(taxYear.id)
  const scopedSet = allowedUnitIds ? new Set(allowedUnitIds) : null
  const units = dataset.units.filter((u) => !scopedSet || scopedSet.has(u.id))
  const propMap = new Map(dataset.properties.map((p) => [p.id, p]))
  const tenancyMap = new Map(dataset.tenancies.map((t) => [t.id, t]))

  const rows: MonthlyReportRow[] = units.map((unit) => {
    const property = propMap.get(unit.propertyId)!
    const monthCharges = dataset.weeklyCharges.filter(
      (c) =>
        c.taxYearId === taxYear.id &&
        c.unitId === unit.id &&
        c.weekCommencing.startsWith(yearMonth)
    )
    const monthPayments = dataset.rentPayments.filter(
      (p) =>
        p.taxYearId === taxYear.id &&
        p.unitId === unit.id &&
        p.weekCommencing.startsWith(yearMonth)
    )

    const occupiedExpectedMinorGbp = monthCharges
      .filter((c) => !c.isVoid && c.tenancyId !== null)
      .reduce((s, c) => s + c.expectedRentMinorGbp, 0)
    const voidExpectedMinorGbp = monthCharges
      .filter((c) => c.isVoid || c.tenancyId === null)
      .reduce((s, c) => s + c.expectedRentMinorGbp, 0)
    const collectedMinorGbp = monthPayments.reduce(
      (s, p) => s + p.amountMinorGbp,
      0
    )

    const latestOccupiedCharge = [...monthCharges]
      .reverse()
      .find((c) => c.tenancyId !== null)
    const activeTenancy = getActiveTenancyForUnit(dataset.tenancies, unit.id)
    const tenantDisplay = latestOccupiedCharge?.tenancyId
      ? tenancyMap.get(latestOccupiedCharge.tenancyId)?.displayName ?? "Tenant"
      : monthCharges.length > 0
        ? "Empty"
        : activeTenancy?.displayName ?? "Empty"

    const isVacantInMonth =
      monthCharges.length > 0
        ? monthCharges.every((c) => c.isVoid || c.tenancyId === null)
        : !activeTenancy

    return {
      unit,
      property,
      tenantDisplay,
      isVacantInMonth,
      weeklyRentMinorGbp: unit.weeklyRentMinorGbp,
      weeksInMonth: monthCharges.length,
      occupiedExpectedMinorGbp,
      voidExpectedMinorGbp,
      collectedMinorGbp,
      rentDiffMinorGbp: collectedMinorGbp - occupiedExpectedMinorGbp,
    }
  })

  const occupiedExpectedMinorGbp = rows.reduce(
    (s, r) => s + r.occupiedExpectedMinorGbp,
    0
  )
  const voidExpectedMinorGbp = rows.reduce(
    (s, r) => s + r.voidExpectedMinorGbp,
    0
  )
  const totalBenchmarkMinorGbp = occupiedExpectedMinorGbp + voidExpectedMinorGbp
  const collectedMinorGbp = rows.reduce((s, r) => s + r.collectedMinorGbp, 0)

  return {
    taxYear,
    yearMonth,
    monthLabel: formatMonthYear(yearMonth),
    rows,
    totals: {
      unitCount: rows.length,
      occupiedExpectedMinorGbp,
      voidExpectedMinorGbp,
      totalBenchmarkMinorGbp,
      collectedMinorGbp,
      rentDiffMinorGbp: collectedMinorGbp - occupiedExpectedMinorGbp,
      collectionRatePct: roundPct(collectedMinorGbp, totalBenchmarkMinorGbp),
    },
  }
}

export async function buildYearEndSummary(
  taxYear: TaxYear,
  allowedUnitIds?: string[]
): Promise<YearEndSummaryModel> {
  const dataset = await getPortfolioDataset(taxYear.id)
  const propMap = new Map(dataset.properties.map((p) => [p.id, p]))
  const scopedSet = allowedUnitIds ? new Set(allowedUnitIds) : null
  const units = dataset.units.filter((u) => !scopedSet || scopedSet.has(u.id))

  const snapshots = units.map((unit) =>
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

  const groups: YearEndSummaryGroup[] = []

  for (const prop of dataset.properties) {
    const propFlats = snapshots.filter(
      (s) => s.property.id === prop.id && s.unit.unitType === "flat"
    )
    if (propFlats.length > 0) {
      const occ = propFlats.reduce((s, r) => s + r.occupiedExpectedMinorGbp, 0)
      const voidExp = propFlats.reduce((s, r) => s + r.voidExpectedMinorGbp, 0)
      const totalSched = occ + voidExp
      const coll = propFlats.reduce((s, r) => s + r.collectedMinorGbp, 0)
      groups.push({
        groupKey: prop.id,
        groupLabel: prop.name.toUpperCase(),
        rows: propFlats,
        occupiedExpectedMinorGbp: occ,
        voidExpectedMinorGbp: voidExp,
        totalScheduledMinorGbp: totalSched,
        collectedMinorGbp: coll,
        activeArrearsMinorGbp: propFlats.reduce(
          (s, r) => s + r.activeArrearsMinorGbp,
          0
        ),
        voidLossMinorGbp: propFlats.reduce((s, r) => s + r.voidLossMinorGbp, 0),
        collectionRatePct: roundPct(coll, totalSched),
      })
    }

    if (prop.id === "prop-church-175") {
      const shopRows = snapshots.filter((s) => s.unit.unitType === "shop")
      if (shopRows.length > 0) {
        const occ = shopRows.reduce(
          (s, r) => s + r.occupiedExpectedMinorGbp,
          0
        )
        const voidExp = shopRows.reduce(
          (s, r) => s + r.voidExpectedMinorGbp,
          0
        )
        const totalSched = occ + voidExp
        const coll = shopRows.reduce((s, r) => s + r.collectedMinorGbp, 0)
        groups.push({
          groupKey: "commercial-shops",
          groupLabel: "COMMERCIAL SHOPS (173 & 175 CHURCH)",
          rows: shopRows,
          occupiedExpectedMinorGbp: occ,
          voidExpectedMinorGbp: voidExp,
          totalScheduledMinorGbp: totalSched,
          collectedMinorGbp: coll,
          activeArrearsMinorGbp: shopRows.reduce(
            (s, r) => s + r.activeArrearsMinorGbp,
            0
          ),
          voidLossMinorGbp: shopRows.reduce((s, r) => s + r.voidLossMinorGbp, 0),
          collectionRatePct: roundPct(coll, totalSched),
        })
      }
    }
  }

  const occupiedExpectedMinorGbp = groups.reduce(
    (s, g) => s + g.occupiedExpectedMinorGbp,
    0
  )
  const voidExpectedMinorGbp = groups.reduce(
    (s, g) => s + g.voidExpectedMinorGbp,
    0
  )
  const totalScheduledMinorGbp = occupiedExpectedMinorGbp + voidExpectedMinorGbp
  const collectedMinorGbp = groups.reduce((s, g) => s + g.collectedMinorGbp, 0)

  return {
    taxYear,
    groups,
    totals: {
      occupiedExpectedMinorGbp,
      voidExpectedMinorGbp,
      totalScheduledMinorGbp,
      collectedMinorGbp,
      activeArrearsMinorGbp: groups.reduce(
        (s, g) => s + g.activeArrearsMinorGbp,
        0
      ),
      voidLossMinorGbp: groups.reduce((s, g) => s + g.voidLossMinorGbp, 0),
      collectionRatePct: roundPct(collectedMinorGbp, totalScheduledMinorGbp),
    },
  }
}
