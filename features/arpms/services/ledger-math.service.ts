import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import type {
  ComplianceRecord,
  OperationalEntry,
  Property,
  RentalUnit,
  RentPayment,
  TaxYear,
  Tenancy,
  WeeklyRentCharge,
} from "@/features/arpms/types/domain"
import type {
  TenancyLedgerSummary,
  WeeklyLedgerRow,
} from "@/features/arpms/types/ledger"
import type { UnitSnapshotView } from "@/features/arpms/types/portfolio"
import { getReferenceTodayIso } from "@/lib/format/date"
import { buildComplianceViewsFromData } from "./compliance.service"

export function getActiveTenancyForUnit(
  tenancies: Tenancy[],
  unitId: string
): Tenancy | null {
  return (
    tenancies.find(
      (t) =>
        t.unitId === unitId &&
        (t.status === "active" || t.status === "notice_given")
    ) ?? null
  )
}

export function roundPct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0
  return Math.round((numerator / denominator) * 1000) / 10
}

export function buildUnitSnapshotFromData(params: {
  unit: RentalUnit
  property: Property
  taxYear: TaxYear
  tenancies: Tenancy[]
  weeklyCharges: WeeklyRentCharge[]
  rentPayments: RentPayment[]
  complianceRecords: ComplianceRecord[]
  operationalEntries: OperationalEntry[]
}): UnitSnapshotView {
  const {
    unit,
    property,
    taxYear,
    tenancies,
    weeklyCharges,
    rentPayments,
    complianceRecords,
    operationalEntries,
  } = params

  const unitTenancies = tenancies.filter((t) => t.unitId === unit.id)
  const tenancyMap = new Map(unitTenancies.map((t) => [t.id, t]))

  const todayIso = getReferenceTodayIso()
  const dueCutoffIso = taxYear.endDate < todayIso ? taxYear.endDate : todayIso

  const charges = weeklyCharges
    .filter(
      (c) =>
        c.taxYearId === taxYear.id &&
        c.unitId === unit.id &&
        c.weekCommencing <= dueCutoffIso
    )
    .sort((a, b) => a.weekNumber - b.weekNumber)

  const unitPayments = rentPayments
    .filter((p) => p.taxYearId === taxYear.id && p.unitId === unit.id)
    .sort((a, b) => a.paymentDate.localeCompare(b.paymentDate))

  const paymentsByWeek = new Map<string, RentPayment[]>()
  for (const p of unitPayments) {
    const bucket = paymentsByWeek.get(p.weekCommencing) ?? []
    bucket.push(p)
    paymentsByWeek.set(p.weekCommencing, bucket)
  }

  const tenancyRunningBalance = new Map<string, number>()
  const tenancyCharged = new Map<string, number>()
  const tenancyPaid = new Map<string, number>()
  const tenancyWeeks = new Map<string, number>()

  let voidRunning: number | null = null
  let occupiedExpectedMinorGbp = 0
  let voidExpectedMinorGbp = 0
  let collectedMinorGbp = 0
  let occupiedWeeksCount = 0
  let voidWeeksCount = 0

  const weeklyRows: WeeklyLedgerRow[] = charges.map((chg) => {
    const weekPayments = paymentsByWeek.get(chg.weekCommencing) ?? []
    const rentPaidMinorGbp = weekPayments.reduce(
      (sum, p) => sum + p.amountMinorGbp,
      0
    )
    const weeklyDiffMinorGbp = rentPaidMinorGbp - chg.expectedRentMinorGbp
    collectedMinorGbp += rentPaidMinorGbp

    if (chg.isVoid || !chg.tenancyId) {
      voidWeeksCount += 1
      voidExpectedMinorGbp += chg.expectedRentMinorGbp
      const baseVoid =
        voidRunning === null ? (chg.legacyVoidCarryMinorGbp ?? 0) : voidRunning
      voidRunning = baseVoid + weeklyDiffMinorGbp

      return {
        chargeId: chg.id,
        weekNumber: chg.weekNumber,
        weekCommencing: chg.weekCommencing,
        tenancyId: null,
        tenantDisplay: "Empty (Void)",
        isVoid: true,
        expectedRentMinorGbp: chg.expectedRentMinorGbp,
        rentPaidMinorGbp,
        weeklyDiffMinorGbp,
        tenancyBalanceMinorGbp: null,
        voidRunningMinorGbp: voidRunning,
        payments: weekPayments,
      }
    }

    voidRunning = null
    occupiedWeeksCount += 1
    occupiedExpectedMinorGbp += chg.expectedRentMinorGbp

    const tenancy = tenancyMap.get(chg.tenancyId)
    if (!tenancyRunningBalance.has(chg.tenancyId)) {
      tenancyRunningBalance.set(
        chg.tenancyId,
        tenancy?.openingBalanceMinorGbp ?? 0
      )
    }

    const prevBal = tenancyRunningBalance.get(chg.tenancyId) ?? 0
    const nextBal = prevBal + weeklyDiffMinorGbp
    tenancyRunningBalance.set(chg.tenancyId, nextBal)
    tenancyCharged.set(
      chg.tenancyId,
      (tenancyCharged.get(chg.tenancyId) ?? 0) + chg.expectedRentMinorGbp
    )
    tenancyPaid.set(
      chg.tenancyId,
      (tenancyPaid.get(chg.tenancyId) ?? 0) + rentPaidMinorGbp
    )
    tenancyWeeks.set(chg.tenancyId, (tenancyWeeks.get(chg.tenancyId) ?? 0) + 1)

    return {
      chargeId: chg.id,
      weekNumber: chg.weekNumber,
      weekCommencing: chg.weekCommencing,
      tenancyId: chg.tenancyId,
      tenantDisplay: tenancy?.displayName ?? "Tenant",
      isVoid: false,
      expectedRentMinorGbp: chg.expectedRentMinorGbp,
      rentPaidMinorGbp,
      weeklyDiffMinorGbp,
      tenancyBalanceMinorGbp: nextBal,
      voidRunningMinorGbp: null,
      payments: weekPayments,
    }
  })

  const chargedWeeks = new Set(charges.map((c) => c.weekCommencing))
  for (const p of unitPayments) {
    if (!chargedWeeks.has(p.weekCommencing)) {
      collectedMinorGbp += p.amountMinorGbp
      if (p.tenancyId) {
        const cur =
          tenancyRunningBalance.get(p.tenancyId) ??
          tenancyMap.get(p.tenancyId)?.openingBalanceMinorGbp ??
          0
        tenancyRunningBalance.set(p.tenancyId, cur + p.amountMinorGbp)
        tenancyPaid.set(
          p.tenancyId,
          (tenancyPaid.get(p.tenancyId) ?? 0) + p.amountMinorGbp
        )
      }
    }
  }

  const activeTenancy = getActiveTenancyForUnit(tenancies, unit.id)
  const latestCharge = charges.at(-1)
  const latestChargeTenancy = latestCharge?.tenancyId
    ? (tenancyMap.get(latestCharge.tenancyId) ?? null)
    : null

  let occupancyStatus: UnitSnapshotView["occupancyStatus"] = "vacant"
  if (activeTenancy) {
    occupancyStatus =
      activeTenancy.status === "notice_given" ? "notice_given" : "occupied"
  }

  const currentTenantDisplay = activeTenancy
    ? activeTenancy.displayName
    : "Empty (Vacant)"

  const activeBalanceMinorGbp = activeTenancy
    ? (tenancyRunningBalance.get(activeTenancy.id) ??
      activeTenancy.openingBalanceMinorGbp)
    : 0

  const activeArrearsMinorGbp =
    activeBalanceMinorGbp < 0 ? Math.abs(activeBalanceMinorGbp) : 0
  const activeCreditMinorGbp =
    activeBalanceMinorGbp > 0 ? activeBalanceMinorGbp : 0

  const voidLossMinorGbp = Math.max(0, voidExpectedMinorGbp)
  const totalScheduledExpectedMinorGbp =
    occupiedExpectedMinorGbp + voidExpectedMinorGbp

  const lastPayment = unitPayments.at(-1)

  const tenancySummaries: TenancyLedgerSummary[] = unitTenancies.map((t) => {
    const closing = tenancyRunningBalance.get(t.id) ?? t.openingBalanceMinorGbp
    const weeksApprox =
      t.weeklyRentMinorGbp > 0 && closing < 0
        ? Math.round((Math.abs(closing) / t.weeklyRentMinorGbp) * 10) / 10
        : 0
    return {
      tenancy: t,
      openingBalanceMinorGbp: t.openingBalanceMinorGbp,
      chargedMinorGbp: tenancyCharged.get(t.id) ?? 0,
      paidMinorGbp: tenancyPaid.get(t.id) ?? 0,
      closingBalanceMinorGbp: closing,
      weeksCharged: tenancyWeeks.get(t.id) ?? 0,
      weeksInArrearsApprox: weeksApprox,
    }
  })

  const complianceAlerts = buildComplianceViewsFromData({
    taxYear,
    properties: [property],
    units: [unit],
    complianceRecords,
    allowedUnitIds: [unit.id],
  }).filter((c) => c.status !== "valid").length

  const recentNotesCount = operationalEntries.filter(
    (e) => e.unitId === unit.id
  ).length

  return {
    unit,
    property,
    activeTenancy,
    latestChargeTenancy,
    currentTenantDisplay,
    occupancyStatus,
    latestWeekCommencing: latestCharge?.weekCommencing ?? null,
    latestWeekNumber: latestCharge?.weekNumber ?? 0,
    lastPaymentDate: lastPayment?.paymentDate ?? null,
    lastPaymentMinorGbp: lastPayment?.amountMinorGbp ?? 0,
    occupiedExpectedMinorGbp,
    voidExpectedMinorGbp,
    totalScheduledExpectedMinorGbp,
    collectedMinorGbp,
    collectionRatePct: roundPct(
      collectedMinorGbp,
      totalScheduledExpectedMinorGbp
    ),
    activeBalanceMinorGbp,
    activeArrearsMinorGbp,
    activeCreditMinorGbp,
    voidLossMinorGbp,
    weeksGenerated: charges.length,
    occupiedWeeksCount,
    voidWeeksCount,
    tenancySummaries,
    weeklyRows,
    complianceAlertsCount: complianceAlerts,
    recentNotesCount,
  }
}

export async function getUnitSnapshotById(
  unitId: string,
  taxYearId?: string
): Promise<UnitSnapshotView | null> {
  const dataset = await getPortfolioDataset(taxYearId)
  const unit = dataset.units.find((u) => u.id === unitId)
  if (!unit || !dataset.activeTaxYear) return null
  const property = dataset.properties.find((p) => p.id === unit.propertyId)
  if (!property) return null

  return buildUnitSnapshotFromData({
    unit,
    property,
    taxYear: dataset.activeTaxYear,
    tenancies: dataset.tenancies,
    weeklyCharges: dataset.weeklyCharges,
    rentPayments: dataset.rentPayments,
    complianceRecords: dataset.complianceRecords,
    operationalEntries: dataset.operationalEntries,
  })
}
