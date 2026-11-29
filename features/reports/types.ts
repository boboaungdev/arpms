import type { BusinessPerformance, ExpenseCategorySubtotal } from "@/features/businesses/types"
import type { PolicyComplianceView, StaffMemberView } from "@/features/compliance/types"
import type { BuildingRollup, ResolvedScopeContext } from "@/features/dashboard/types"
import type { LedgerEntryView } from "@/features/ledger/types"
import type { AddressTreeNode } from "@/features/locations/types"
import type { ResolvedDateRange } from "@/lib/format/date"
import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"

export type ReportTemplateId =
  | "pnl"
  | "consolidated"
  | "locations"
  | "ledger"
  | "payroll"
  | "compliance"
  | "executive"

export interface ReportTemplateMeta {
  id: ReportTemplateId
  title: string
  shortLabel: string
  description: string
}

export const REPORT_TEMPLATES: ReportTemplateMeta[] = [
  {
    id: "pnl",
    title: "Profit & Loss (P&L) Statement",
    shortLabel: "P&L Statement",
    description:
      "Formal income (+), categorized expenses (-), operating profit, tax, and net profit.",
  },
  {
    id: "consolidated",
    title: "Multi-Business Consolidated Comparison",
    shortLabel: "Consolidated Portfolio",
    description:
      "Side-by-side financial comparison across businesses and grouped by Address & Building.",
  },
  {
    id: "locations",
    title: "Address, Building & Room Cost Sheet",
    shortLabel: "Locations & Rent",
    description:
      "Physical premises occupancy, room rent benchmarks, and logged premises costs.",
  },
  {
    id: "ledger",
    title: "Chronological Dated Ledger & Notes",
    shortLabel: "Dated Ledger & Notes",
    description:
      "Every manually recorded income, expense, and manager note inside the date range.",
  },
  {
    id: "payroll",
    title: "Staff Salary & Payroll Register",
    shortLabel: "Payroll Register",
    description:
      "Staff salary payouts logged during the selected duration plus roster baseline.",
  },
  {
    id: "compliance",
    title: "Tax & Fire Insurance Compliance Report",
    shortLabel: "Fire Insurance & Tax",
    description:
      "Active fire insurance policies, government permits, expiry status, and tax filings.",
  },
  {
    id: "executive",
    title: "Executive Operational Brief",
    shortLabel: "Executive Brief",
    description:
      "KPI overview, visual revenue vs. expense breakdown, and manager notes summary.",
  },
]

export interface IncomeCategoryLine {
  categoryId: string
  categoryName: string
  totalMinorGbp: number
  entryCount: number
  shareOfIncomePct: number
}

export interface ReportBundle {
  template: ReportTemplateId
  templateMeta: ReportTemplateMeta
  reportCode: string
  generatedAtIso: string
  preparedBy: string
  approvedBy: string
  scope: ResolvedScopeContext
  dateRange: ResolvedDateRange
  currency: CurrencyCode
  fxRates: FxRates
  totals: {
    incomeMinorGbp: number
    expenseMinorGbp: number
    operatingExpenseMinorGbp: number
    taxExpenseMinorGbp: number
    operatingProfitMinorGbp: number
    netProfitMinorGbp: number
    netMarginPct: number
    payrollTotalMinorGbp: number
    rentAndUtilitiesMinorGbp: number
    fireInsuranceMinorGbp: number
  }
  incomeBreakdown: IncomeCategoryLine[]
  expenseBreakdown: ExpenseCategorySubtotal[]
  businesses: BusinessPerformance[]
  buildingRollups: BuildingRollup[]
  locationTree: AddressTreeNode[]
  chronologicalEntries: LedgerEntryView[]
  payrollEntries: LedgerEntryView[]
  noteEntries: LedgerEntryView[]
  staffRoster: StaffMemberView[]
  policies: PolicyComplianceView[]
}
