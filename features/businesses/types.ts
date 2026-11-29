import type {
  Address,
  Building,
  Business,
  BusinessStatus,
  Room,
} from "@/lib/mock-db/types"

export type { Business, BusinessStatus }

export interface BusinessWithLocation {
  business: Business
  room: Room
  building: Building
  address: Address
  locationPath: string
}

export interface ExpenseCategorySubtotal {
  categoryId: string
  categoryName: string
  behaviorKey: string
  totalMinorGbp: number
  entryCount: number
  shareOfExpensePct: number
}

export interface BusinessPerformance {
  business: Business
  location: {
    room: Room
    building: Building
    address: Address
    locationPath: string
  }
  incomeMinorGbp: number
  expenseMinorGbp: number
  taxExpenseMinorGbp: number
  operatingExpenseMinorGbp: number
  operatingProfitMinorGbp: number
  netProfitMinorGbp: number
  netMarginPct: number
  noteCount: number
  entryCount: number
  daysInRange: number
  totalDaysSinceOpen: number
  openedDuringOrAfterRange: boolean
  expenseBreakdown: ExpenseCategorySubtotal[]
  expiringPoliciesCount: number
  expiredPoliciesCount: number
  staffCount: number
}
