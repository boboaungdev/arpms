import type {
  AutomationRule,
  OperationalCategory,
  OperationalEntryKind,
  PaymentMethod,
  Property,
  RentalUnit,
  RentPayment,
  TaxYear,
  Tenancy,
} from "./domain"
import type { ResolvedPeriodRange } from "@/lib/format/date"
import type { ComplianceView, OperationalEntryView } from "./compliance"
import type { TenancyLedgerSummary, WeeklyLedgerRow } from "./ledger"

export interface UnitSnapshotView {
  unit: RentalUnit
  property: Property
  activeTenancy: Tenancy | null
  latestChargeTenancy: Tenancy | null
  currentTenantDisplay: string
  occupancyStatus: "occupied" | "notice_given" | "vacant"
  latestWeekCommencing: string | null
  latestWeekNumber: number
  lastPaymentDate: string | null
  lastPaymentMinorGbp: number
  occupiedExpectedMinorGbp: number
  voidExpectedMinorGbp: number
  totalScheduledExpectedMinorGbp: number
  collectedMinorGbp: number
  collectionRatePct: number
  activeBalanceMinorGbp: number
  activeArrearsMinorGbp: number
  activeCreditMinorGbp: number
  voidLossMinorGbp: number
  weeksGenerated: number
  occupiedWeeksCount: number
  voidWeeksCount: number
  tenancySummaries: TenancyLedgerSummary[]
  weeklyRows: WeeklyLedgerRow[]
  complianceAlertsCount: number
  recentNotesCount: number
}

export interface PropertyRollupView {
  property: Property
  units: UnitSnapshotView[]
  unitCount: number
  occupiedCount: number
  vacantCount: number
  occupiedExpectedMinorGbp: number
  voidExpectedMinorGbp: number
  collectedMinorGbp: number
  collectionRatePct: number
  activeArrearsMinorGbp: number
  voidLossMinorGbp: number
}

export interface PropertyTreeNode {
  property: Property
  units: Array<{
    unit: RentalUnit
    occupancyStatus: "occupied" | "notice_given" | "vacant"
    currentTenantDisplay: string
    activeArrearsMinorGbp: number
  }>
}

export interface ResolvedScopeContext {
  scopeKey: string
  scopeType: "all" | "unit_type" | "property" | "unit"
  scopeLabel: string
  scopeSubtitle: string
  unitIds: string[]
}

export interface PortfolioOverviewModel {
  taxYear: TaxYear
  taxYears: TaxYear[]
  scope: ResolvedScopeContext
  automationRule: AutomationRule
  propertyRollups: PropertyRollupView[]
  unitSnapshots: UnitSnapshotView[]
  totals: {
    unitCount: number
    occupiedUnitCount: number
    vacantUnitCount: number
    noticeUnitCount: number
    occupancyRatePct: number
    occupiedExpectedMinorGbp: number
    voidExpectedMinorGbp: number
    totalScheduledMinorGbp: number
    collectedMinorGbp: number
    collectionRatePct: number
    activeArrearsMinorGbp: number
    activeCreditMinorGbp: number
    voidLossMinorGbp: number
    expensesMinorGbp: number
    heldClaimsMinorGbp: number
    maxWeeksGenerated: number
    unitsBehindWeek52: number
  }
  arrearsWatchlist: UnitSnapshotView[]
  complianceAlerts: ComplianceView[]
  recentPayments: Array<{
    payment: RentPayment
    unit: RentalUnit
    property: Property
    tenantDisplay: string
  }>
  recentNotes: OperationalEntryView[]
}

export interface BusinessLedgerRow {
  id: string
  sourceTable: "rent_payment" | "operational_entry"
  entryDate: string
  kind: OperationalEntryKind
  category: OperationalCategory
  title: string
  propertyId: string
  propertyName: string
  unitId?: string
  unitLabel?: string
  paymentMethod: PaymentMethod
  payerType?: RentPayment["payerType"]
  referenceNo: string
  party: string
  notes: string
  amountMinorGbp: number
  commissionMinorGbp?: number
  netMinorGbp?: number
  createdBy: string
  updatedBy?: string
  createdAt: string
  updatedAt?: string
}

export interface PnlCategorySummary {
  category: OperationalCategory
  label: string
  kind: "income" | "expense" | "tax"
  totalMinorGbp: number
  count: number
}

export interface PnlMonthSeriesPoint {
  yearMonth: string
  label: string
  shortLabel: string
  incomeMinorGbp: number
  expenseMinorGbp: number
  taxMinorGbp: number
  netProfitMinorGbp: number
}

export interface PropertyPnlRow {
  property: Property
  unitCount: number
  occupiedCount: number
  incomeMinorGbp: number
  expenseMinorGbp: number
  taxMinorGbp: number
  netProfitMinorGbp: number
  marginPct: number
  activeArrearsMinorGbp: number
}

export interface BusinessPnlSummary {
  period: ResolvedPeriodRange
  taxRateBps: number
  totals: {
    rentIncomeMinorGbp: number
    otherIncomeMinorGbp: number
    grossIncomeMinorGbp: number
    expenseMinorGbp: number
    loggedTaxMinorGbp: number
    estimatedTaxMinorGbp: number
    effectiveTaxMinorGbp: number
    netBeforeTaxMinorGbp: number
    netProfitMinorGbp: number
    netMarginPct: number
    notesCount: number
    claimsMinorGbp: number
  }
  monthlySeries: PnlMonthSeriesPoint[]
  propertyPnl: PropertyPnlRow[]
  categoryBreakdown: PnlCategorySummary[]
  transactions: BusinessLedgerRow[]
}
