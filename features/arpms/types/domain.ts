export type UnitType = "flat" | "shop"

export type BillingCadence = "weekly" | "four_weekly" | "pcm"

export type TenancyStatus = "active" | "notice_given" | "ended"

export type PaymentMethod =
  | "bank_transfer"
  | "standing_order"
  | "housing_benefit"
  | "cash"
  | "card"
  | "agency"

export type PaymentPayerType = "tenant" | "benefit_authority" | "agent"

export type ComplianceCertType =
  | "epc"
  | "gas_safety"
  | "eicr"
  | "fire_insurance"
  | "buildings_insurance"
  | "deposit_protection"
  | "hmo_license"
  | "property_report"
  | "fire_cert"
  | "emergency_lighting"

export type OperationalEntryKind =
  "income" | "expense" | "tax" | "note" | "claim"

export type OperationalCategory =
  | "rent"
  | "service_charge"
  | "parking_storage"
  | "deposit_retained"
  | "other_income"
  | "directors_loan"
  | "utility_in"
  | "misc_income"
  | "repairs"
  | "maintenance"
  | "cleaning_gardening"
  | "furnishings"
  | "compliance"
  | "insurance"
  | "utilities"
  | "mortgage_finance"
  | "management_fee"
  | "accounting_admin"
  | "legal_police"
  | "business_tax"
  | "bank_expenses"
  | "misc_expenses"
  | "directors_loan_repaid"
  | "corporation_tax"
  | "income_tax"
  | "council_tax"
  | "property_tax"
  | "vat"
  | "other_tax"
  | "handover_note"
  | "general"

export interface Property {
  id: string
  code: string
  name: string
  street: string
  city: string
  postcode: string
  mortgageLender?: string
  mortgageAmountMinorGbp?: number
  mortgageTerm?: string
  sortOrder?: number
  notes: string
  createdBy?: string
  updatedBy?: string
  updatedAt?: string
}

export interface RentalUnit {
  id: string
  propertyId: string
  unitLabel: string
  displayName: string
  unitType: UnitType
  floor: string
  weeklyRentMinorGbp: number
  sortOrder?: number
  notes: string
  createdBy?: string
  updatedBy?: string
  updatedAt?: string
}

export interface Tenancy {
  id: string
  unitId: string
  tenantNames: string[]
  displayName: string
  status: TenancyStatus
  startDate: string // YYYY-MM-DD
  endDate?: string // YYYY-MM-DD
  noticeLeaveDate?: string // YYYY-MM-DD
  weeklyRentMinorGbp: number
  billingCadence: BillingCadence
  agreedPcmMinorGbp?: number
  /**
   * Signed integer pence carried into the start of the tenancy's ledger tracking:
   * negative = opening arrears owed by tenant, positive = opening credit.
   */
  openingBalanceMinorGbp: number
  depositMinorGbp: number
  depositHolder: string
  paymentSource: "tenant" | "housing_benefit" | "mixed"
  notes: string
  createdBy?: string
  updatedBy?: string
  updatedAt?: string
}

export interface TaxYear {
  id: string // e.g., "fy-2026-27"
  label: string // e.g., "FY 2026–27"
  shortCode: string // e.g., "26-27"
  startDate: string // First Thursday W.COMM YYYY-MM-DD
  endDate: string // Last Thursday W.COMM YYYY-MM-DD
}

export interface WeeklyRentCharge {
  id: string
  taxYearId: string
  unitId: string
  tenancyId: string | null // null = vacant/void week
  weekNumber: number // 1..52
  weekCommencing: string // YYYY-MM-DD (Thursday)
  expectedRentMinorGbp: number // weekly rate benchmark in pence
  isVoid: boolean
  /**
   * Optional historical void balance carried from legacy spreadsheet before Week 1
   */
  legacyVoidCarryMinorGbp?: number
}

export interface RentPayment {
  id: string
  taxYearId: string
  unitId: string
  tenancyId: string | null
  weekCommencing: string // YYYY-MM-DD Thursday bucket
  paymentDate: string // YYYY-MM-DD actual date received
  amountMinorGbp: number // Always non-negative integer pence
  commissionMinorGbp?: number // Optional commission/fee in pence
  netMinorGbp?: number // Nett amount (amount - commission) in pence
  paymentMethod: PaymentMethod
  payerType: PaymentPayerType
  referenceNo: string
  notes: string
  createdBy?: string
  updatedBy?: string
  createdAt: string
  updatedAt?: string
}

export interface ComplianceRecord {
  id: string
  propertyId: string
  unitId?: string
  certType: ComplianceCertType
  title: string
  providerName: string
  referenceNumber: string
  issueDate: string
  expiryDate: string
  actionRequired?: boolean
  costMinorGbp: number
  notes: string
  createdBy?: string
  updatedBy?: string
  updatedAt?: string
}

export interface OperationalEntry {
  id: string
  propertyId?: string
  unitId?: string
  tenancyId?: string
  entryDate: string // YYYY-MM-DD
  kind: OperationalEntryKind
  category: OperationalCategory
  title: string
  amountMinorGbp: number
  paymentMethod: PaymentMethod
  referenceNo?: string
  holderOrVendor?: string
  notes: string
  createdBy?: string
  updatedBy?: string
  createdAt: string
  updatedAt?: string
}

export interface AutomationRule {
  id: string
  name: string
  description: string
  enabled: boolean
  scheduleDay: "Thursday"
  arrearsAlertThresholdWeeks: number
  autoSeparateVoidLoss: boolean
  taxRateBps: number
  lastRunAt?: string
}

export interface CompanyProfile {
  id: string
  companyName: string
  shortCode: string
  tagline: string
  registrationNumber: string
  addressLine: string
  phone: string
  email: string
  defaultApprovedBy: string
  defaultCommissionBps: number
  updatedBy?: string
  updatedAt?: string
}
