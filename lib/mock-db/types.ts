export type CurrencyCode = "GBP" | "USD" | "THB" | "EUR"

export type EntryKind = "income" | "expense" | "note"

export type BusinessStatus = "active" | "pre_launch" | "paused"

export type PolicyType = "fire_insurance" | "gov_permit" | "public_liability"

export type NoteTag =
  | "daily_summary"
  | "inspection"
  | "landlord_memo"
  | "incident"
  | "staff_notice"

export interface Address {
  id: string
  label: string
  street: string
  city: string
  postcode: string
  country: string
}

export interface Building {
  id: string
  addressId: string
  name: string
  code: string
  floors: number
}

export interface Room {
  id: string
  buildingId: string
  roomNumber: string
  floor: string
  areaSqm: number
  monthlyRentMinorGbp: number
}

export interface Business {
  id: string
  roomId: string
  code: string
  name: string
  category: string
  openDate: string // YYYY-MM-DD
  status: BusinessStatus
  baseCurrency: CurrencyCode
  taxRateBps: number // e.g., 2000 = 20.00%
  managerName: string
  description: string
}

export interface Category {
  id: string
  entryKind: EntryKind
  slug: string
  name: string
  isSystem: boolean
  behaviorKey?:
    | "salary"
    | "rent"
    | "utilities"
    | "tax"
    | "fire_insurance"
    | "supplies"
    | "maintenance"
    | "marketing"
    | "general"
}

export interface LedgerEntryMetadata {
  staffName?: string
  staffRole?: string
  periodStart?: string
  periodEnd?: string
  paymentMethod?: "cash" | "card" | "bank_transfer" | "direct_debit"
  referenceNo?: string
  vendorOrSource?: string
  policyNumber?: string
  providerName?: string
  expiryDate?: string
  coverageMinorGbp?: number
  noteTag?: NoteTag
}

export interface LedgerEntry {
  id: string
  businessId: string
  entryDate: string // YYYY-MM-DD
  entryKind: EntryKind
  categoryId: string
  title: string
  amountMinorGbp: number // Always non-negative integer pence (0 for notes)
  noteText: string
  metadata: LedgerEntryMetadata
  createdAt: string
}

export interface StaffMember {
  id: string
  businessId: string
  fullName: string
  role: string
  monthlyBaseMinorGbp: number
  startDate: string
  active: boolean
}

export interface InsurancePolicy {
  id: string
  businessId: string
  roomId: string
  policyType: PolicyType
  title: string
  providerName: string
  policyNumber: string
  startDate: string
  expiryDate: string
  premiumMinorGbp: number
  coverageMinorGbp: number
  notes: string
}

export type FxRates = Record<CurrencyCode, number>

export interface MockDatabaseState {
  addresses: Address[]
  buildings: Building[]
  rooms: Room[]
  businesses: Business[]
  categories: Category[]
  ledgerEntries: LedgerEntry[]
  staffMembers: StaffMember[]
  insurancePolicies: InsurancePolicy[]
  fxRates: FxRates
  lastMutatedAt: string
}
