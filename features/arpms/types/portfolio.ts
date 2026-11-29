import type {
  AutomationRule,
  CurrencyCode,
  FxRates,
  Property,
  RentalUnit,
  RentPayment,
  TaxYear,
  Tenancy,
} from "./domain"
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
  currency: CurrencyCode
  fxRates: FxRates
  automationRule: AutomationRule
  storageMode: "supabase_postgres" | "in_memory_fallback"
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
