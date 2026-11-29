import type { BusinessPerformance, ExpenseCategorySubtotal } from "@/features/businesses/types"
import type { PolicyComplianceView } from "@/features/compliance/types"
import type { CurrencyCode, FxRates } from "@/features/currency/types"
import type { LedgerEntryView } from "@/features/ledger/types"
import type { ResolvedDateRange } from "@/lib/format/date"
import type { Address, Building } from "@/lib/mock-db/types"

export interface ResolvedScopeContext {
  scopeKey: string // 'all' | 'address:id' | 'building:id' | 'business:id'
  scopeType: "all" | "address" | "building" | "business"
  scopeLabel: string
  scopeSubtitle: string
  businessIds: string[]
}

export interface BuildingRollup {
  address: Address
  building: Building
  businesses: BusinessPerformance[]
  totalRentBudgetMinorGbp: number
  incomeMinorGbp: number
  expenseMinorGbp: number
  netProfitMinorGbp: number
}

export interface PortfolioOverviewModel {
  scope: ResolvedScopeContext
  dateRange: ResolvedDateRange
  currency: CurrencyCode
  fxRates: FxRates
  totals: {
    incomeMinorGbp: number
    expenseMinorGbp: number
    taxExpenseMinorGbp: number
    operatingExpenseMinorGbp: number
    operatingProfitMinorGbp: number
    netProfitMinorGbp: number
    netMarginPct: number
    entryCount: number
    noteCount: number
    activeBusinessCount: number
  }
  businesses: BusinessPerformance[]
  expenseDistribution: ExpenseCategorySubtotal[]
  buildingRollups: BuildingRollup[]
  recentEntries: LedgerEntryView[]
  complianceAlerts: PolicyComplianceView[]
}
