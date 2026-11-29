import type {
  OperationalEntry,
  RentPayment,
  Tenancy,
} from "./domain"

export interface WeeklyLedgerRow {
  chargeId: string
  weekNumber: number
  weekCommencing: string
  tenancyId: string | null
  tenantDisplay: string
  isVoid: boolean
  expectedRentMinorGbp: number
  rentPaidMinorGbp: number
  weeklyDiffMinorGbp: number
  tenancyBalanceMinorGbp: number | null
  voidRunningMinorGbp: number | null
  payments: RentPayment[]
}

export interface TenancyLedgerSummary {
  tenancy: Tenancy
  openingBalanceMinorGbp: number
  chargedMinorGbp: number
  paidMinorGbp: number
  closingBalanceMinorGbp: number
  weeksCharged: number
  weeksInArrearsApprox: number
}

export interface MonthlyReportRow {
  unit: import("./domain").RentalUnit
  property: import("./domain").Property
  tenantDisplay: string
  isVacantInMonth: boolean
  weeklyRentMinorGbp: number
  weeksInMonth: number
  occupiedExpectedMinorGbp: number
  voidExpectedMinorGbp: number
  collectedMinorGbp: number
  rentDiffMinorGbp: number
}

export interface MonthlyReportModel {
  taxYear: import("./domain").TaxYear
  yearMonth: string
  monthLabel: string
  rows: MonthlyReportRow[]
  totals: {
    unitCount: number
    occupiedExpectedMinorGbp: number
    voidExpectedMinorGbp: number
    totalBenchmarkMinorGbp: number
    collectedMinorGbp: number
    rentDiffMinorGbp: number
    collectionRatePct: number
  }
}

export interface YearEndSummaryGroup {
  groupKey: string
  groupLabel: string
  rows: import("./portfolio").UnitSnapshotView[]
  occupiedExpectedMinorGbp: number
  voidExpectedMinorGbp: number
  totalScheduledMinorGbp: number
  collectedMinorGbp: number
  activeArrearsMinorGbp: number
  voidLossMinorGbp: number
  collectionRatePct: number
}

export interface YearEndSummaryModel {
  taxYear: import("./domain").TaxYear
  groups: YearEndSummaryGroup[]
  totals: {
    occupiedExpectedMinorGbp: number
    voidExpectedMinorGbp: number
    totalScheduledMinorGbp: number
    collectedMinorGbp: number
    activeArrearsMinorGbp: number
    voidLossMinorGbp: number
    collectionRatePct: number
  }
}

export type OperationalFeedEntry = OperationalEntry
