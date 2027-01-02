import type { OperationalCategory, OperationalEntryKind } from "./domain"

export const CATEGORY_LABELS: Record<OperationalCategory, string> = {
  rent: "Monthly Rent (PCM)",
  service_charge: "Service Charge",
  parking_storage: "Parking, Garage & Storage",
  deposit_retained: "Retained Deposit",
  other_income: "Other Property Income",
  directors_loan: "Director's Loan",
  utility_in: "Utility In",
  misc_income: "Misc Income",
  repairs: "Repairs & Callouts",
  maintenance: "Planned Maintenance",
  cleaning_gardening: "Cleaning & Grounds",
  furnishings: "Appliances & Furnishings",
  compliance: "Safety Certificates (EPC / CP12 / EICR)",
  insurance: "Building & Landlord Insurance",
  utilities: "Utilities (Gas, Electric & Water)",
  mortgage_finance: "Mortgage & Finance Interest",
  management_fee: "Letting & Management Fee",
  accounting_admin: "Accountant & Office Costs",
  legal_police: "Legal, Eviction & Notice Costs",
  business_tax: "Tax (Business)",
  bank_expenses: "Bank Expenses",
  misc_expenses: "Misc Expenses",
  directors_loan_repaid: "Director's Loan Repaid",
  corporation_tax: "Corporation Tax",
  income_tax: "Income / Self-Assessment Tax",
  council_tax: "Council Tax (Vacant / Landlord)",
  property_tax: "Property & Land Tax",
  vat: "Value Added Tax (VAT)",
  other_tax: "Other Government Tax",
  handover_note: "Handover / Inspection Note",
  general: "General Expense / Entry",
}

export const CATEGORY_OPTIONS_BY_KIND: Record<
  OperationalEntryKind,
  Array<{ value: OperationalCategory; label: string }>
> = {
  income: [
    { value: "directors_loan", label: "Director's Loan" },
    { value: "utility_in", label: "Utility In" },
    { value: "misc_income", label: "Misc Income" },
    { value: "rent", label: "Monthly Rent (PCM) / Additional Rent" },
    { value: "service_charge", label: "Service Charge" },
    { value: "parking_storage", label: "Parking, Garage & Storage" },
    { value: "deposit_retained", label: "Retained Deposit" },
    { value: "other_income", label: "Other Property Income" },
  ],
  expense: [
    { value: "business_tax", label: "Tax (Business)" },
    { value: "bank_expenses", label: "Bank Expenses" },
    { value: "misc_expenses", label: "Misc Expenses" },
    { value: "directors_loan_repaid", label: "Director's Loan Repaid" },
    { value: "repairs", label: "Repairs & Callouts" },
    { value: "maintenance", label: "Planned Maintenance" },
    { value: "cleaning_gardening", label: "Cleaning & Grounds" },
    { value: "utilities", label: "Utilities (Gas, Electric & Water)" },
    { value: "insurance", label: "Building & Landlord Insurance" },
    { value: "compliance", label: "Safety Certificates (EPC / CP12 / EICR)" },
    { value: "furnishings", label: "Appliances & Furnishings" },
    { value: "mortgage_finance", label: "Mortgage & Finance Interest" },
    { value: "management_fee", label: "Letting & Management Fee" },
    { value: "accounting_admin", label: "Accountant & Office Costs" },
    { value: "legal_police", label: "Legal, Eviction & Notice Costs" },
    { value: "general", label: "General Property Expense" },
  ],
  tax: [
    { value: "corporation_tax", label: "Corporation Tax" },
    { value: "income_tax", label: "Income / Self-Assessment Tax" },
    { value: "vat", label: "Value Added Tax (VAT)" },
    { value: "council_tax", label: "Council Tax (Vacant / Landlord)" },
    { value: "property_tax", label: "Property & Land Tax" },
    { value: "other_tax", label: "Other Government Tax" },
  ],
  claim: [
    { value: "management_fee", label: "Agent / Deposit Claim" },
    { value: "repairs", label: "Property Damage Claim" },
    { value: "insurance", label: "Insurance Claim" },
    { value: "general", label: "Other Claim" },
  ],
  note: [
    { value: "handover_note", label: "Handover / Inspection Note" },
    { value: "general", label: "General Property Note" },
  ],
}

export const CATEGORY_PLACEHOLDERS: Partial<
  Record<OperationalCategory, { title: string; party: string }>
> = {
  rent: {
    title: "e.g. Monthly Rent (PCM) — Flat 1",
    party: "Tenant / Letting Agent",
  },
  service_charge: {
    title: "e.g. Quarterly Communal Service Charge",
    party: "Tenant / Leaseholder",
  },
  parking_storage: {
    title: "e.g. Monthly Parking Bay / Garage Rent",
    party: "Tenant / Licensee",
  },
  deposit_retained: {
    title: "e.g. End-of-Tenancy Cleaning Deduction",
    party: "Deposit Scheme (DPS / TDS)",
  },
  directors_loan: {
    title: "e.g. Director's Loan Received",
    party: "Director",
  },
  utility_in: {
    title: "e.g. Utility Refund / Contribution",
    party: "Utility Supplier / Tenant",
  },
  misc_income: {
    title: "e.g. Misc Business Income",
    party: "Payer",
  },
  business_tax: {
    title: "e.g. Business Tax Payment",
    party: "HMRC / Tax",
  },
  bank_expenses: {
    title: "e.g. Monthly Bank Fee / Charges",
    party: "Bank",
  },
  misc_expenses: {
    title: "e.g. Shared cost — Properties 115 & 93",
    party: "Supplier / Vendor",
  },
  directors_loan_repaid: {
    title: "e.g. Director's Loan Repayment",
    party: "Director",
  },
  repairs: {
    title: "e.g. Emergency Plumbing / Boiler Callout",
    party: "Plumber / Heating Engineer",
  },
  maintenance: {
    title: "e.g. Roof Gutter Clearance & Painting",
    party: "Maintenance Contractor",
  },
  cleaning_gardening: {
    title: "e.g. Communal Hallway Cleaning",
    party: "Cleaning / Grounds Service",
  },
  furnishings: {
    title: "e.g. Replacement Washing Machine",
    party: "Appliance Supplier",
  },
  compliance: {
    title: "e.g. Annual Gas Safety Certificate (CP12)",
    party: "Gas Safe / NICEIC Assessor",
  },
  insurance: {
    title: "e.g. Annual Landlord Building Insurance",
    party: "Insurance Provider / Broker",
  },
  utilities: {
    title: "e.g. Communal Electricity / Water Bill",
    party: "Utility Supplier",
  },
  mortgage_finance: {
    title: "e.g. Monthly Buy-to-Let Mortgage Interest",
    party: "Lender / Bank",
  },
  management_fee: {
    title: "e.g. Monthly Letting Management Commission",
    party: "Letting Agency",
  },
  accounting_admin: {
    title: "e.g. Annual Company Accounts & Tax Filing",
    party: "Accountant / Bookkeeper",
  },
  legal_police: {
    title: "e.g. Tenancy Agreement / Legal Notice Fee",
    party: "Solicitor / Legal Service",
  },
  corporation_tax: {
    title: "e.g. Corporation Tax Payment — FY 2026–27",
    party: "HMRC / Tax Authority",
  },
  income_tax: {
    title: "e.g. Self-Assessment Income Tax Balancing Payment",
    party: "HMRC / Tax Authority",
  },
  vat: {
    title: "e.g. Quarterly Value Added Tax (VAT) Return",
    party: "HMRC / Tax Authority",
  },
  council_tax: {
    title: "e.g. Vacant Period Council Tax Bill",
    party: "Local Council",
  },
  property_tax: {
    title: "e.g. Annual Property / Land Tax",
    party: "Tax Authority",
  },
}
